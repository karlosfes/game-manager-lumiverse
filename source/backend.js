import { executeGame } from "worker-rules";
import { automationHost } from "./host/automation.js";
// Spindle runs this file in Bun. Chat state lives outside chat transcripts.
// Every request for a transcript first checks the authenticated chat owner.
import { summaries, legacyChoices, validateChoices, planGeneration, mergeReplies, restrictPrompt } from "./host/models.js";
import { deliveryStore } from "./host/delivery.js";
import { checkModelReply } from "./host/reply.js";
import { insertContext } from "./host/prompt.js";
import { forTurn } from "./host/turns.js";
import { partyActivation } from "./inject/wiOrdering.js";

const api = spindle;
const pending = new Map();
const turns = new Map();
const writes = new Map();
// A token-count preview may overlap the actual assembly for the same chat.
const turnKey = (id, preview) => (preview ? "preview:" : "live:") + id;
const supported = new Set(["normal", "continue", "regenerate", "swipe"]);
const safeId = id => typeof id === "string" && /^[a-zA-Z0-9_-]{1,150}$/.test(id);
const send = (payload, userId, frontendSessionId) =>
    api.sendToFrontend(payload, userId, { frontendSessionId });
const deliveries = deliveryStore(send,crypto.randomUUID());
const publish = (payload,user,session) => deliveries.event(payload,user,session,crypto.randomUUID());
const store = api.userStorage;
const pathFor = id => "chats/" + id + ".json";

async function read(path, userId) {
    // A parse error should surface, never silently replace an unreadable save.
    if (!(await store.exists(path, userId))) return { version: 0, data: {} };
    return JSON.parse(await store.read(path, userId));
}

async function save(path, userId, version, data, live) {
    const key = userId + "/" + path;
    const task = (writes.get(key) || Promise.resolve()).catch(() => {}).then(async () => {
        const previous = await read(path, userId);
        if (previous.version !== version) throw new Error(path === "models.json"
            ? "Model choices changed in another tab. Reopen Models by feature before editing."
            : "Save changed in another tab. Reopen this chat before editing.");
        const next = { version: version + 1, data };
        await store.setJson(path + ".tmp", next, { userId });
        if (live && !live()) throw new Error("Turn stopped.");
        await store.move(path + ".tmp", path, userId);
        return next.version;
    });
    writes.set(key, task);
    try { return await task; } finally { if (writes.get(key) === task) writes.delete(key); }
}

async function owned(chatId, userId) {
    if (!userId || !safeId(chatId)) throw new Error("Invalid chat");
    const chat = await api.chats.get(chatId, userId);
    if (!chat || chat.id !== chatId) throw new Error("Chat unavailable");
    return chat;
}

// Before generation, a chat can already have a persona distinct from the
// user's global selection. Keep lookups scoped to the requesting user.
async function readPersona(chat, userId, personaId) {
    const id = personaId || chat.metadata?.active_persona_id;
    const selected = safeId(id) ? await api.personas.get(id, userId) : null;
    const p = selected || await api.personas.getActive(userId);
    return p && { id: p.id, updated_at:p.updated_at, name: p.name, description: p.description, image_id: p.image_id };
}

// Spindle caps each page at 200. Legacy portraits and persona add-ons
// can exist without an image_id, so retain the host identity as well.
async function portraitIndex(collection, userId) {
    const rows = [];
    for (let offset = 0;;) {
        const { data, total } = await collection.list({ userId, limit:200, offset });
        for (const {id, name, image_id, updated_at} of data) rows.push({id,name,image_id,updated_at});
        offset += data.length;
        if (!data.length || offset >= total || !Number.isFinite(total)) return rows;
    }
}

async function scene(chat, userId, personaId) {
    const [messages, persona, card] = await Promise.all([
        api.chat.getMessages(chat.id),
        readPersona(chat, userId, personaId),
        chat.character_id ? api.characters.get(chat.character_id, userId) : null
    ]);
    // The engine indexes from zero. Retain IDs even for very old messages.
    return {
        chat: messages.map(m => ({
            id: m.id, name: m.name, is_user: m.is_user, is_system: m.role === "system",
            swipe_id: m.swipe_id, mes: m.content, send_date: m.send_date
        })),
        note: chat.metadata?.authors_note?.content || chat.metadata?.note_prompt || "",
        card: card && { id: card.id, updated_at:card.updated_at, name: card.name, description: card.description, scenario: card.scenario, image_id: card.image_id },
        persona
    };
}

async function activated(chatId, userId) {
    const hits = await api.world_books.getActivated(chatId, userId);
    const books = new Map();
    const result = [];
    let remaining = 40000;
    for (const hit of hits) {
        if (remaining <= 0) break;
        const entry = await api.world_books.entries.get(hit.id, userId);
        if (!entry?.content || entry.disabled) continue;
        const id = hit.bookId || entry.world_book_id;
        if (id && !books.has(id)) books.set(id, (await api.world_books.get(id, userId))?.name);
        const content = entry.content.slice(0, remaining);
        remaining -= content.length;
        result.push({ outlet: entry.outlet_name?.trim() || "", book: books.get(id) || hit.bookSource || "Lore", content });
    }
    return result;
}

// Settings can be edited even before a chat is open. They are stored
// separately from the game so a rollback or a stale tab cannot rewrite them.
async function modelOptions(userId, req) {
    const [profiles, saved] = await Promise.all([
        api.connections.list(userId), read("models.json", userId)
    ]);
    if (!saved.version) saved.data = legacyChoices((await read("settings.json", userId)).data);
    if (profiles.length >= 100 && api.connections.get) {
        const visible = new Set(profiles.map(p => p.id));
        const ids = new Set([...Object.values(saved.data), req.activeId, ...(Array.isArray(req.profileIds) ? req.profileIds : [])]);
        for (const id of ids) {
            if (!safeId(id) || visible.has(id)) continue;
            const match = await api.connections.get(id, userId);
            if (match?.id === id) profiles.push(match);
        }
    }
    return { profiles: summaries(profiles), ...saved };
}

async function generate(req, userId, session, onChunk) {
    const { profiles, data } = await modelOptions(userId, req);
    const calls = planGeneration(req.feature, req.parts, data, profiles, req.activeId);

    const messages = [];
    for (const m of req.messages) {
        let content = m.content;
        if (m.role === "system" && content.includes("{{")) {
            const resolved = await api.macros.resolve(content, { chatId: req.chatId, commit: false, userId });
            content = resolved.text;
        }
        messages.push({ role: m.role, content });
    }
    const input = { messages, userId, connection_id: calls[0].id };
    if (calls.length > 1) {
        // Resolve and validate ALL targets before the first provider receives data.
        const replies = await Promise.all(calls.map(async call => checkModelReply(await api.generate.quiet({
            ...input, connection_id: call.id, messages: restrictPrompt(messages, call)
        }))));
        return mergeReplies(req.feature, calls, replies);
    }
    if (!req.stream) return checkModelReply(await api.generate.quiet(input));
    let text = "";
    for await (const chunk of api.generate.quietStream(input)) {
        if (chunk.refusal || chunk.finish_reason) checkModelReply(chunk);
        if (chunk.type === "token") {
            text += chunk.token;
            if (onChunk) onChunk(text);
            else if (req.id) send({ chunk: chunk.token, id: req.id }, userId, session);
        }
        if (chunk.type === "error") throw new Error(chunk.error || "Streaming failed");
    }
    return checkModelReply(text);
}

async function request(req, userId, session) {
    if (req.method === "models") return modelOptions(userId, req);
    if (req.method === "saveModels") {
        const { profiles, data } = await modelOptions(userId, req);
        const choices = validateChoices(req.values, data, profiles);
        const version = await save("models.json", userId, req.version, choices);
        return { version, profiles, data: choices };
    }
    const chat = await owned(req.chatId, userId);
    switch (req.method) {
        case "load": {
            const [info, settings, game] = await Promise.all([
                scene(chat, userId, chat.metadata?.active_persona_id || req.personaId),
                read("settings.json", userId), read(pathFor(chat.id), userId)
            ]);
            return { info, settings, game };
        }
        case "portraits": {
            const [portraits, personas] = await Promise.all([
                portraitIndex(api.characters,userId), portraitIndex(api.personas,userId)
            ]);
            return { portraits, personas };
        }
        case "scene": return scene(chat, userId, req.personaId);
        case "persona": return readPersona(chat, userId, req.personaId);
        case "save": return save(pathFor(chat.id), userId, req.version, req.data);
        case "settings": return save("settings.json", userId, req.version, req.data);
        case "generate": return generate(req, userId, session);
        case "lore": return activated(chat.id, userId);
        case "portraitSave": {
            if (typeof req.data !== "string" || req.data.length > 2000000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(req.data)) {
                throw new Error("Invalid portrait");
            }
            const file = "gm-" + crypto.randomUUID();
            await store.write("portraits/" + file, req.data, userId);
            return file;
        }
        case "portraitRead":
        case "portraitDelete": {
            if (!/^gm-[a-f0-9-]{36}$/.test(req.file)) throw new Error("Invalid portrait ID");
            const path = "portraits/" + req.file;
            if (!(await store.exists(path, userId))) return null;
            if (req.method === "portraitDelete") return store.delete(path, userId);
            return store.read(path, userId);
        }
        default: throw new Error("Unknown Game Manager request");
    }
}

const automated = automationHost({
    send, publish, execute:executeGame, uuid:()=>crypto.randomUUID(),
    load:(userId,chatId,personaId)=>request({method:"load",chatId,personaId},userId),
    save:(userId,chatId,version,data,live)=>save(pathFor(chatId),userId,version,data,live),
    call(method,data,onChunk,userId,session,chatId) {
        if (method === "generate") return generate({...data,chatId},userId,session,onChunk);
        if (method === "lore") return activated(chatId,userId);
        throw new Error("Unknown turn operation");
    }
});
api.onFrontendMessage(async (msg, userId, session) => {
    if (!msg || !userId || !session) return;
    if (automated.receive(msg,userId,session)) return;
    if (msg.type === "delivered") return deliveries.ack(msg,userId,session);
    if (msg.type === "resume") {
        deliveries.resume(msg,userId,session);
        for (const item of pending.values()) {
            if (item.userId === userId && item.session === session && item.chatId === msg.chatId) item.resend();
        }
        return;
    }
    if (msg.turnId) {
        const item = pending.get(msg.turnId);
        if (item && item.userId === userId && item.session === session && item.chatId === msg.chatId) {
            if (msg.ack) item.ack();
            else {
                item.finish(msg.result);
                if (item.started) send({type:"prepared",turnId:msg.turnId},userId,session);
            }
        }
        return;
    }
    if (!msg.id || !msg.method) return;
    if (msg.recoverable === true) {
        return deliveries.run(msg,userId,session,() => {
            if (msg.preTurnId) {
                const turn = pending.get(msg.preTurnId);
                if (!turn?.started || turn.userId !== userId || turn.session !== session || turn.chatId !== msg.chatId) {
                    throw new Error("Preparation ended before the app reconnected.");
                }
            }
            return request(msg,userId,session);
        });
    }
    try {
        const value = await request(msg, userId, session);
        send({ id: msg.id, value }, userId, session);
    } catch (err) {
        send({ id: msg.id, error: String(err.message || err) }, userId, session);
    }
});

function prepare(ctx, signal) {
    const { userId, frontendSessionId: session, chatId, generationType, dryRun, personaId, connectionId } = ctx;
    const turnId = crypto.randomUUID();
    return new Promise(resolve => {
        const finish = value => {
            if (!pending.delete(turnId)) return;
            clearTimeout(timer);
            signal?.removeEventListener("abort", stop);
            resolve(value);
        };
        const stop = () => {
            finish(null);
            publish({ type: "cancel", turnId, chatId }, userId, session);
        };
        // A busy or resuming WebView can take several seconds to reply.
        // Ask for readiness first. Only a still-live turn may start paid work.
        let started = false;
        let timer = setTimeout(() => finish(null), 8000);
        const resend = () => send(started
            ? { type: "prepare", turnId, chatId, generationType, dryRun, personaId, connectionId }
            : { type: "ready", turnId, chatId }, userId, session);
        const ack = () => {
            if (started) return;
            started = true;
            clearTimeout(timer);
            // Keep both waits together inside Spindle's 120s hook budget.
            timer = setTimeout(stop, 109000);
            resend();
        };
        pending.set(turnId, { userId, session, chatId, finish, ack, resend, get started() { return started; } });
        signal?.addEventListener("abort", stop, { once: true });
        if (signal?.aborted) return stop();
        resend();
    });
}

// The host selects one main document per generation. Never broadcast a turn
// to other accounts, tabs or widget pop-outs. Previews carry no side effects.
api.registerContextHandler(async (ctx, signal) => {
    if (!ctx.chatId || !ctx.userId || !supported.has(ctx.generationType)) return ctx;
    const session = automated.origin(ctx);
    if (!session) return ctx;
    const worker = !ctx.dryRun && automated.route(ctx.userId,session,ctx.chatId);
    const result = worker ? await automated.run({...ctx,frontendSessionId:session},signal) : await prepare(ctx,signal);
    if (!result || signal?.aborted) return ctx;
    if (result.quick && !ctx.dryRun) {
        const { actionId, text, round } = result.quick;
        const chat = await owned(ctx.chatId, ctx.userId);
        const last = forTurn(await api.chat.getMessages(chat.id), ctx.generationType).at(-1);
        if (last?.is_user && last.id === actionId && text && !signal?.aborted) {
            const { id } = await api.chat.appendMessage(chat.id, {
                role: "assistant", content: text, metadata: { game_manager_round: round }
            });
            publish({ type: "quick", chatId: chat.id, id, text, round }, ctx.userId, session);
            return { ...ctx, cancelGeneration: true };
        }
    }
    const entry = { ...result, dryRun: !!ctx.dryRun };
    const key = turnKey(ctx.chatId, entry.dryRun);
    turns.set(key, entry);
    setTimeout(() => { if (turns.get(key) === entry) turns.delete(key); }, 60000);
    return ctx;
}, 50, { timeoutMs: 120000 });

for (const level of ["low", "high"]) {
    api.registerMacro({
        name: "gamemaster-" + level + "-priority", category: "extension:game_manager",
        description: level === "low" ? "Persistent Game Manager context" : "Current Game Manager results",
        volatile: true, returnType: "string",
        handler(ctx) {
            const id = ctx.chatId ?? ctx.env?.chat?.id;
            const turn = turns.get(turnKey(id, ctx.commit === false)) ||
                (ctx.commit !== false && turns.get(turnKey(id, true)));
            if (!turn) return "";
            return turn[level] || "";
        }
    });
}

api.registerWorldInfoInterceptor(ctx => {
    if (ctx.purpose === "query") return;
    const party = (turns.get(turnKey(ctx.chatId, false)) || turns.get(turnKey(ctx.chatId, true)))?.party;
    if (party?.length) return partyActivation(ctx.entries, party,
        api.host?.capabilities?.["world-info-additional-entries-v1"] >= 1);
});

api.registerInterceptor(async (messages, ctx) => {
    const key = turnKey(ctx.chatId, ctx.dryRun);
    const turn = turns.get(key);
    if (!turn) return messages;
    turns.delete(key);
    return insertContext(messages, turn, ctx.generationType);
}, 50);

api.on("FRONTEND_SESSION_CLOSED", ({ frontendSessionId }, userId) => {
    automated.disconnected(userId,frontendSessionId);
    // The host also emits this for a transient transport loss. Once the
    // frontend has started a turn, let it reconnect within the original
    // deadline. Never start work for an unacknowledged, closed document.
    for (const item of pending.values()) {
        if ((!userId || item.userId === userId) && item.session === frontendSessionId && !item.started) item.finish(null);
    }
});
api.on("GENERATION_ENDED", (event, userId) => {
    if (!userId || !supported.has(event.generationType)) return;
    const session = automated.finishOrigin(event,userId);
    if (!session || !event.messageId || event.error) return;
    event = {...event,frontendSessionId:session};
    if (automated.post(event,userId)) return;
    const { generationId, chatId, messageId, generationType } = event;
    publish({ type: "post", generationId, chatId, messageId, generationType }, userId, event.frontendSessionId);
});
