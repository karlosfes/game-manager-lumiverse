import { requestId } from "./host/requestId.js";
import { modelPicker } from "./ui/modelPicker.js";
import jq from "jquery";
import { createGame } from "game-factory";
import css from "game-styles";

function toast(message, level = "info") {
    const entry = document.createElement("div");
    entry.className = "gm_notice gm_" + level;
    entry.role = "status";
    entry.textContent = String(message);
    const notices = document.getElementById("gm_notices");
    if (notices?.lastChild?.textContent === entry.textContent) notices.lastChild.remove();
    notices?.append(entry);
    setTimeout(() => entry.remove(), level === "error" ? 10000 : 4500);
}
function report(err) {
    console.error("[Game Manager]", err);
    toast(err.message || err, "error");
}

export function setup(ctx) {
    const cleanups = [];
    const requests = new Map();
    const received = new Set();
    const tools = jq('<span id="gm_tools"><button type="button" id="gm_toggle" title="Game Manager" aria-label="Game Manager"><i class="fa-solid fa-dice-d20"></i></button><span id="gm_tools_anchor"></span></span>');
    const root = jq('<div id="gm_host"></div>').appendTo(document.body);
    const notices = jq('<div id="gm_notices"></div>').appendTo(document.body);
    cleanups.push(ctx.dom.addStyle(css, { scope: "global" }));
    const mount = ctx.ui.mount("chat_input_tools_right");
    mount.append(tools[0]);
    const toggle = ctx.ui.registerInputBarAction({ id: "gm_panel", label: "Game Manager" });
    const configure = ctx.ui.registerInputBarAction({ id: "gm_settings", label: "Game Manager settings" });
    let current, closing = false, switching = Promise.resolve();

    function rpc(chatId, method, data, onChunk) {
        const id = requestId(ctx);
        // The worker list is paged at 100. Send only IDs of other profiles
        // visible in this session. The worker rechecks every ID with Spindle.
        if (method === "models" || method === "saveModels") {
            const list = ctx.state.get("connections.profiles");
            if (Array.isArray(list)) data = { ...data, profileIds: list.map(p => p.id) };
        }
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                requests.delete(id);
                reject(new Error("Game Manager timed out waiting for " + method + ". Check Spindle permissions and connection."));
            }, method === "generate" ? 180000 : 25000);
            requests.set(id, { resolve, reject, timer, onChunk, text: "" });
            ctx.sendToBackend({ id, method, chatId, ...data });
        });
    }

    const activeConnection = () => ctx.connections?.getActive?.()?.activeProfileId ?? ctx.state.get("connections.active")?.activeProfileId;
    const models = modelPicker(jq, rpc, activeConnection, toast);
    cleanups.push(models.destroy);
    const modelAction = ctx.ui.registerInputBarAction({ id: "gm_models", label: "Game Manager models" });
    cleanups.push(modelAction.onClick(models.open));
    function session(chatId) {
        const dirty = new Set();
        let busy = false;
        let game, timer, saving = Promise.resolve(), actions = Promise.resolve(), active = true;
        const host = {
            chatId, dom: ctx.dom, alive: () => active,
            activeConnection, showModels: models.open,
            perform: fn => controller.run(() => fn()),
            composer: ctx.host?.capabilities?.["composer-v1"] >= 1 ? ctx.composer : null,
            call(method, data, onChunk) {
                if (!active) throw new Error("Chat closed");
                if (method === "load" || method === "scene") {
                    data = { ...data, personaId: data?.personaId || ctx.state.get("persona.activeId") };
                }
                return rpc(chatId, method, data, onChunk);
            },
            async replace(manager) {
                if (busy) throw new Error("Wait until the current turn finishes.");
                await flush();
                if (!active) return;
                await rpc(chatId, "save", { data: { manager, records: {} }, version: host.loaded.game.version });
                if (active) {
                    select(chatId, true);
                    await switching;
                    toast("Game imported.", "success");
                }
            },
            changed(kind) {
                if (!active || !game) return;
                dirty.add(kind);
                clearTimeout(timer);
                if (!busy) timer = setTimeout(() => flush().catch(report), 180);
            }
        };
        function flush() {
            clearTimeout(timer);
            if (!dirty.size || !game) return saving;
            const updates = [...dirty].map(kind => [kind, structuredClone(game.snapshot(kind))]);
            dirty.clear();
            saving = saving.catch(() => {}).then(async () => {
                for (const [method, data] of updates) {
                    const state = method === "save" ? host.loaded.game : host.loaded.settings;
                    try {
                        state.version = await rpc(chatId, method, { data, version: state.version });
                    } catch (error) {
                        for (const [kind] of updates) dirty.add(kind);
                        throw error;
                    }
                }
            });
            return saving;
        }
        const controller = {
            chatId,
            async start() {
                host.loaded = await host.call("load");
                if (!active) return;
                // Prevent delayed game callbacks from accessing the next chat's panel.
                const $ = (...args) => active ? jq(...args) : jq();
                game = await createGame(host, $, toast);
            },
            run(fn) {
                const next = actions.then(async () => {
                    if (!game || !active) return;
                    await flush();
                    if (!active) return;
                    busy = true;
                    try {
                        return await fn(game);
                    } finally {
                        busy = false;
                        if (active) await flush();
                    }
                });
                actions = next.catch(() => {});
                return next;
            },
            stop(discard = false) {
                const done = discard ? Promise.resolve() : flush();
                clearTimeout(timer);
                game?.destroy();
                active = false;
                tools.children("#gm_quick_battle, #gm_router_heat").remove();
                return done;
            }
        };
        return controller;
    }

    function select(chatId, discard = false) {
        if (closing) return;
        const old = current;
        current = chatId ? session(chatId) : null;
        const selected = current;
        const stopped = Promise.all([switching, old?.stop(discard)]);
        switching = Promise.resolve(stopped).catch(report).then(async () => {
            if (closing || !selected || selected !== current) return;
            try { await selected.start(); }
            catch (err) {
                if (selected === current) {
                    current = null;
                    selected.stop(true);
                    report(err);
                }
            }
        });
    }

    async function open(settings) {
        const id = ctx.getActiveChat().chatId;
        if (!id) return toast("Open a chat to use Game Manager.");
        if (current?.chatId !== id) select(id);
        await switching;
        await current?.run(g => settings ? g.settings() : g.toggle());
    }
    const card = jq(`<section id="gm_extension_settings">
        <strong>Game Manager</strong>
        <div>Automatic tracking makes extra model requests and may incur charges.</div>
        <button type="button" id="gm_spindle_models">Models by feature</button>
        <button type="button" id="gm_spindle_settings">Game Manager settings</button>
    </section>`);
    card.find("#gm_spindle_models").on("click", models.open);
    card.find("#gm_spindle_settings").on("click", () => open(true).catch(report));
    ctx.ui.mount("settings_extensions").append(card[0]);
    cleanups.push(() => card.remove());
    tools.find("#gm_toggle").on("click", () => open(false).catch(report));
    cleanups.push(toggle.onClick(() => open(false).catch(report)), configure.onClick(() => open(true).catch(report)));

    async function handle(msg) {
        if (msg.type === "ready") {
            const ack = !closing && current?.chatId === msg.chatId;
            ctx.sendToBackend({ turnId: msg.turnId, chatId: msg.chatId, ack });
            return;
        }
        if (msg.type === "prepare") {
            let result = null;
            try {
                if (current?.chatId === msg.chatId) {
                    await switching;
                    if (current?.chatId === msg.chatId) result = await current.run(g => g.prepare(msg));
                }
            } finally {
                if (!closing) ctx.sendToBackend({ turnId: msg.turnId, chatId: msg.chatId, result });
            }
            return;
        }
        if (msg.type === "cancel" && current?.chatId === msg.chatId) {
            select(msg.chatId, true);
            return;
        }
        if (msg.type === "post" || msg.type === "quick") {
            if (msg.chatId !== current?.chatId) return;
            if (msg.generationId) {
                if (received.has(msg.generationId)) return;
                received.add(msg.generationId);
                if (received.size > 100) received.delete(received.values().next().value);
            }
            await switching;
            if (msg.chatId === current?.chatId) await current.run(g => g[msg.type](msg));
            return;
        }
        const req = requests.get(msg.id);
        if (!req) return;
        if (msg.chunk != null) {
            req.text += msg.chunk;
            req.onChunk?.(req.text);
            return;
        }
        requests.delete(msg.id);
        clearTimeout(req.timer);
        if (msg.error) req.reject(new Error(msg.error));
        else req.resolve(msg.value);
    }

    cleanups.push(ctx.onBackendMessage(msg => { if (msg) handle(msg).catch(report); }));
    cleanups.push(ctx.state.subscribe("chat.active", ({ chatId }) => {
        if (current?.chatId !== chatId) select(chatId);
    }));
    cleanups.push(ctx.state.subscribe("persona.activeId", personaId => {
        const target = current;
        if (!target) return;
        switching.then(() => {
            if (target === current && ctx.state.get("persona.activeId") === personaId) {
                return target.run(g => g.changePersona(personaId));
            }
        }).catch(report);
    }));
    cleanups.push(ctx.state.subscribe("connections.active", models.refresh));
    cleanups.push(ctx.state.subscribe("connections.profiles", models.refresh));
    for (const type of ["MESSAGE_DELETED", "MESSAGE_SWIPED", "SWIPE_EDITED", "MESSAGE_EDITED"]) {
        cleanups.push(ctx.events.on(type, event => {
            if (event.chatId === current?.chatId) current.run(g => g.reconcile({ ...event, type })).catch(report);
        }));
    }
    select(ctx.getActiveChat().chatId);
    return () => {
        closing = true;
        current?.stop().catch(console.warn);
        for (const dispose of cleanups) dispose?.();
        modelAction.destroy();
        toggle.destroy();
        configure.destroy();
        tools.remove();
        root.remove();
        notices.remove();
        for (const req of requests.values()) {
            clearTimeout(req.timer);
            req.reject(new Error("Game Manager unloaded"));
        }
        requests.clear();
    };
}
