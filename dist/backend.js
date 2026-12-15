// host/turns.js
function forTurn(messages, generationType) {
  const tail = messages.at(-1);
  if (generationType === "normal" && tail && !tail.is_user && !tail.is_system && !tail.content && !tail.mes && !tail.swipe_id && messages.at(-2)?.is_user) {
    return messages.slice(0, -1);
  }
  return messages;
}

// inject/wiOrdering.js
function forceParty(entries, party) {
  return entries.filter((e) => !e.disabled && ["global", "character"].includes(e.book_source) && wiSheetForEntry(e, party)).map((e) => e.id);
}
function wiNorm(v) {
  return String(v ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
function wiSheetForEntry(entry, party) {
  const cands = [entry?.comment, ...Array.isArray(entry?.key) ? entry.key : []];
  for (const [i, cand] of cands.entries()) {
    const raw = String(cand ?? "").trim();
    if (!raw || /^\/.+\/[a-z]*$/i.test(raw)) continue;
    const n = wiNorm(raw);
    if (!n) continue;
    const exact = party.filter((c) => wiNamesOf(c).some((x) => wiNorm(x) === n));
    if (exact.length === 1) return exact[0];
    if (exact.length > 1) continue;
    if (i > 0 || n.includes(" ") || n.length < 3) continue;
    const part = party.filter((c) => wiNamesOf(c).some((x) => {
      const w = wiNorm(x).split(" ");
      return w.length > 1 && (w[0] === n || w[w.length - 1] === n);
    }));
    if (part.length === 1) return part[0];
  }
  return null;
}
function wiNamesOf(c) {
  return [c.name, ...Array.isArray(c.aliases) ? c.aliases : []];
}

// backend.js
var api = spindle;
var pending = /* @__PURE__ */ new Map();
var turns = /* @__PURE__ */ new Map();
var writes = /* @__PURE__ */ new Map();
var turnKey = (id, preview) => (preview ? "preview:" : "live:") + id;
var supported = /* @__PURE__ */ new Set(["normal", "continue", "regenerate", "swipe"]);
var safeId = (id) => typeof id === "string" && /^[a-zA-Z0-9_-]{1,150}$/.test(id);
var send = (payload, userId, frontendSessionId) => api.sendToFrontend(payload, userId, { frontendSessionId });
var store = api.userStorage;
var pathFor = (id) => "chats/" + id + ".json";
async function read(path, userId) {
  if (!await store.exists(path, userId)) return { version: 0, data: {} };
  return JSON.parse(await store.read(path, userId));
}
async function save(path, userId, version, data) {
  const key = userId + "/" + path;
  const task = (writes.get(key) || Promise.resolve()).catch(() => {
  }).then(async () => {
    const previous = await read(path, userId);
    if (previous.version !== version) throw new Error("Save changed in another tab. Reopen this chat before editing.");
    const next = { version: version + 1, data };
    await store.setJson(path + ".tmp", next, { userId });
    await store.move(path + ".tmp", path, userId);
    return next.version;
  });
  writes.set(key, task);
  try {
    return await task;
  } finally {
    if (writes.get(key) === task) writes.delete(key);
  }
}
async function owned(chatId, userId) {
  if (!userId || !safeId(chatId)) throw new Error("Invalid chat");
  const chat = await api.chats.get(chatId, userId);
  if (!chat || chat.id !== chatId) throw new Error("Chat unavailable");
  return chat;
}
async function scene(chat, userId, personaId) {
  const [messages, persona, card, profiles] = await Promise.all([
    api.chat.getMessages(chat.id),
    personaId ? api.personas.get(personaId, userId) : api.personas.getActive(userId),
    chat.character_id ? api.characters.get(chat.character_id, userId) : null,
    api.connections.list(userId)
  ]);
  return {
    chat: messages.map((m) => ({
      id: m.id,
      name: m.name,
      is_user: m.is_user,
      is_system: m.role === "system",
      swipe_id: m.swipe_id,
      mes: m.content,
      send_date: m.send_date
    })),
    note: chat.metadata?.authors_note?.content || chat.metadata?.note_prompt || "",
    card: card && { id: card.id, name: card.name, description: card.description, scenario: card.scenario, image_id: card.image_id },
    persona: persona && { name: persona.name, description: persona.description, image_id: persona.image_id },
    profiles: profiles.map(({ id, name, is_default }) => ({ id, name, is_default }))
  };
}
async function activated(chatId, userId) {
  const hits = await api.world_books.getActivated(chatId, userId);
  const books = /* @__PURE__ */ new Map();
  const result = [];
  let remaining = 4e4;
  for (const hit of hits) {
    if (remaining <= 0) break;
    const entry = await api.world_books.entries.get(hit.id, userId);
    if (!entry?.content || entry.disabled) continue;
    const id = hit.bookId || entry.world_book_id;
    if (id && !books.has(id)) books.set(id, (await api.world_books.get(id, userId))?.name);
    const content = entry.content.slice(0, remaining);
    remaining -= content.length;
    result.push({ book: books.get(id) || hit.bookSource || "Lore", content });
  }
  return result;
}
async function generate(req, userId, session) {
  const messages = [];
  for (const m of req.messages) {
    let content = m.content;
    if (m.role === "system" && content.includes("{{")) {
      const resolved = await api.macros.resolve(content, { chatId: req.chatId, commit: false, userId });
      content = resolved.text;
    }
    messages.push({ role: m.role, content });
  }
  const input = { messages, userId, connection_id: req.profileId || void 0 };
  if (!req.stream) return (await api.generate.quiet(input)).content;
  let text = "";
  for await (const chunk of api.generate.quietStream(input)) {
    if (chunk.type === "token") {
      text += chunk.token;
      send({ chunk: chunk.token, id: req.id }, userId, session);
    }
    if (chunk.type === "error") throw new Error(chunk.error || "Streaming failed");
  }
  return text;
}
async function request(req, userId, session) {
  const chat = await owned(req.chatId, userId);
  switch (req.method) {
    case "load": {
      const [info, settings, game, cards, people] = await Promise.all([
        scene(chat, userId),
        read("settings.json", userId),
        read(pathFor(chat.id), userId),
        api.characters.list({ limit: 250, userId }),
        api.personas.list({ limit: 250, userId })
      ]);
      const images = (list) => list.data.filter((c) => c.image_id).map(({ name, image_id }) => ({ name, image_id }));
      return { info, settings, game, portraits: images(cards), personas: images(people) };
    }
    case "scene":
      return scene(chat, userId, req.personaId);
    case "save":
      return save(pathFor(chat.id), userId, req.version, req.data);
    case "settings":
      return save("settings.json", userId, req.version, req.data);
    case "generate":
      return generate(req, userId, session);
    case "lore":
      return activated(chat.id, userId);
    case "portraitSave": {
      if (typeof req.data !== "string" || req.data.length > 2e6 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(req.data)) {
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
      if (!await store.exists(path, userId)) return null;
      if (req.method === "portraitDelete") return store.delete(path, userId);
      return store.read(path, userId);
    }
    default:
      throw new Error("Unknown Game Manager request");
  }
}
api.onFrontendMessage(async (msg, userId, session) => {
  if (!msg || !userId || !session) return;
  if (msg.turnId) {
    const item = pending.get(msg.turnId);
    if (item && item.userId === userId && item.session === session && item.chatId === msg.chatId) {
      if (msg.ack) item.ack();
      else item.finish(msg.result);
    }
    return;
  }
  if (!msg.id || !msg.method) return;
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
  return new Promise((resolve) => {
    const finish = (value) => {
      if (!pending.delete(turnId)) return;
      clearTimeout(timer);
      signal?.removeEventListener("abort", stop);
      resolve(value);
    };
    const stop = () => {
      finish(null);
      send({ type: "cancel", turnId, chatId }, userId, session);
    };
    let timer = setTimeout(() => finish(null), 2200);
    const ack = () => {
      clearTimeout(timer);
      timer = setTimeout(stop, 114e3);
    };
    pending.set(turnId, { userId, session, chatId, finish, ack });
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) return stop();
    send({ type: "prepare", turnId, chatId, generationType, dryRun, personaId, connectionId }, userId, session);
  });
}
api.registerContextHandler(async (ctx, signal) => {
  if (!ctx.chatId || !ctx.userId || !ctx.frontendSessionId || !supported.has(ctx.generationType)) return ctx;
  const result = await prepare(ctx, signal);
  if (!result || signal?.aborted) return ctx;
  if (result.quick && !ctx.dryRun) {
    const { actionId, text, round } = result.quick;
    const chat = await owned(ctx.chatId, ctx.userId);
    const last = forTurn(await api.chat.getMessages(chat.id), ctx.generationType).at(-1);
    if (last?.is_user && last.id === actionId && text && !signal?.aborted) {
      const { id } = await api.chat.appendMessage(chat.id, {
        role: "assistant",
        content: text,
        metadata: { game_manager_round: round }
      });
      send({ type: "quick", chatId: chat.id, id, text, round }, ctx.userId, ctx.frontendSessionId);
      return { ...ctx, cancelGeneration: true };
    }
  }
  const entry = { ...result, dryRun: !!ctx.dryRun };
  const key = turnKey(ctx.chatId, entry.dryRun);
  turns.set(key, entry);
  setTimeout(() => {
    if (turns.get(key) === entry) turns.delete(key);
  }, 6e4);
  return ctx;
}, 50, { timeoutMs: 12e4 });
for (const level of ["low", "high"]) {
  api.registerMacro({
    name: "gamemaster-" + level + "-priority",
    category: "extension:game_manager",
    description: level === "low" ? "Persistent Game Manager context" : "Current Game Manager results",
    volatile: true,
    returnType: "string",
    handler(ctx) {
      const id = ctx.chatId ?? ctx.env?.chat?.id;
      const turn = turns.get(turnKey(id, ctx.commit === false)) || ctx.commit !== false && turns.get(turnKey(id, true));
      if (!turn) return "";
      return turn[level] || "";
    }
  });
}
api.registerWorldInfoInterceptor((ctx) => {
  const party = (turns.get(turnKey(ctx.chatId, false)) || turns.get(turnKey(ctx.chatId, true)))?.party;
  if (party?.length) return { forced: forceParty(ctx.entries, party) };
});
api.registerInterceptor(async (messages, ctx) => {
  const key = turnKey(ctx.chatId, ctx.dryRun);
  const turn = turns.get(key);
  if (!turn) return messages;
  turns.delete(key);
  if (!turn.bonds?.length) return messages;
  const bonds = new Map(turn.bonds);
  const out = [], breakdown = [];
  for (const msg of messages) {
    out.push(msg);
    const line = bonds.get(msg.sourceMessageId);
    if (!line || ctx.generationType === "continue" && msg.sourceMessageId === turn.lastId) continue;
    breakdown.push({ messageIndex: out.length, name: "Bonds" });
    out.push({ role: "system", content: line });
  }
  return { messages: out, breakdown };
}, 50);
api.on("FRONTEND_SESSION_CLOSED", ({ frontendSessionId }) => {
  for (const item of pending.values()) if (item.session === frontendSessionId) item.finish(null);
});
api.on("GENERATION_ENDED", (event, userId) => {
  if (!userId || !event.frontendSessionId || !supported.has(event.generationType) || !event.messageId || event.error) return;
  const { generationId, chatId, messageId } = event;
  send({ type: "post", generationId, chatId, messageId }, userId, event.frontendSessionId);
});
