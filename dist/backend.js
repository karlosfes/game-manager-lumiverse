// host/models.js
var ACTIVE = "@active";
var GROUPS = [
  ["turn", "Turns", [
    ["default", "Game Manager default", "", "All features inherit this unless you choose a different connection.", "connection_profile"],
    ["router", "Pre-pass router", "default", "Reads actions, suggests skills and rewrites, and chooses rolls and transactions.", "premaster_profile"],
    ["tracker", "Post-pass tracker", "default", "Updates sheets, resources, warnings, roster, bonds, progression and time."],
    ["useSkill", "Use a skill", "default", "Resolves a skill in Actions without sending a chat message."],
    ["useItem", "Use an item", "default", "Resolves an item in Actions without sending a chat message."],
    ["manual", "Rerun tracker", "tracker", "Rechecks the last reply from the panel."],
    ["dice", "Dice rolls", "router", "Proposes outcomes for a skill or chance check.", "dice_profile"],
    ["transactions", "Transactions", "router", "Decides costs and gains, including the accountant fallback.", null, "transaction"]
  ]],
  ["action", "Router details", [
    ["rewrite", "Action rewrite", "router", "Clarifies the player’s intent.", null, "rewrite"],
    ["suggest", "Skill suggestions", "router", "Matches the action to a tracked skill.", null, "skill"],
    ["allyPlan", "Contest ally actions", "router", "Chooses actions for allies outside legacy combat.", null, "act"],
    ["rollPlan", "Roll decision", "router", "Decides whether a check is needed.", null, "roll"],
    ["battlePlan", "Combat detection", "router", "Identifies fights and reactive defenses.", null, "combat"],
    ["contestPlan", "Contest detection", "router", "Starts, pauses or ends other competitions.", null, "contest contest_end"],
    ["preWarnings", "Action warnings", "router", "Raises or clears warnings before narration.", null, "warning"],
    ["relevance", "Relevant context", "router", "Chooses relevant resources for the story.", null, "relevant"],
    ["notes", "Story notes", "router", "Passes contextual remarks to the narrator.", null, "note"]
  ]],
  ["tracking", "Tracker details", [
    ["resources", "Resource changes", "tracker", "Updates character and shared values.", null, "change_values"],
    ["attributes", "Attributes", "tracker", "Adjusts attributes.", null, "set_attributes"],
    ["traits", "Traits", "tracker", "Updates descriptive traits.", null, "set_traits"],
    ["inventory", "Inventory", "tracker", "Adds or removes items.", null, "add_items remove_items"],
    ["transfers", "Changes of allegiance", "tracker", "Moves characters between enemies and the party.", null, "transfer"],
    ["statuses", "Statuses", "tracker", "Applies or clears conditions.", null, "set_statuses clear_statuses"],
    ["useSkills", "Skill use", "tracker", "Tracks skills and cooldowns.", null, "use_skills"],
    ["progression", "Experience", "tracker", "Awards experience for progression.", null, "grant_exp"],
    ["custom", "Custom fields", "tracker", "Updates custom tracked entries.", null, "update_custom"],
    ["warnings", "Story warnings", "tracker", "Follows warnings after narration.", null, "warnings"],
    ["threads", "Story threads", "tracker", "Follows open story threads.", null, "threads"],
    ["enemies", "Enemy tracking", "tracker", "Follows enemy arrivals and departures.", null, "enemies"],
    ["recruits", "New character detection", "tracker", "Creates briefs for spawn review.", null, "new_characters"],
    ["renames", "Name changes", "tracker", "Tracks character identity changes.", null, "renames"],
    ["rotation", "Roster rotation", "tracker", "Tracks who joins or leaves the scene.", null, "scene_cast"],
    ["death", "Permadeath", "tracker", "Tracks character deaths.", null, "deaths"],
    ["knockout", "Knockouts", "tracker", "Tracks incapacitation and recovery.", null, "knockouts"],
    ["bonds", "Bonds", "tracker", "Tracks relationship changes and stages.", null, "bonds"],
    ["clock", "Clock, schedules and plans", "tracker", "Tracks time and plans in the world.", null, "chrono"],
    ["heat", "Router heat", "tracker", "Wakes or pauses the router.", null, "router"]
  ]],
  ["setup", "Scenario & sheets", [
    ["wizard", "Scenario wizard", "router", "Creates the initial campaign and its party.", "wizard_profile"],
    ["wizardRefine", "Refine scenario", "wizard", "Revises the setup using your feedback."],
    ["character", "Create character", "wizard", "Builds a new party member."],
    ["characterRefine", "Refine character", "character", "Revises a party member’s proposed sheet."],
    ["buildSheet", "Complete a sheet", "character", "Fills in an existing character marked for generation."],
    ["spawnParty", "Review a new ally", "character", "Generates a sheet from a tracker brief."],
    ["enemy", "Create enemy", "wizard", "Builds an enemy from the character creator.", "enemy_creation_profile"],
    ["enemyRefine", "Refine enemy", "enemy", "Revises an enemy’s proposed sheet."],
    ["spawnEnemy", "Review a new enemy", "enemy", "Prepares a proposed enemy for review."],
    ["randomEnemy", "Random enemy", "enemy", "Builds a new opponent on demand or for a random encounter."],
    ["autoEnemy", "Dynamic enemy creation", "enemy", "Builds an enemy immediately without review."],
    ["skills", "Generate skill tree", "wizard", "Creates or extends a six-tier segment."],
    ["skillsRefine", "Refine skill tree", "skills", "Revises the latest segment."]
  ]],
  ["combat", "Combat", [
    ["combat", "Combat AI default", "router", "Shared default for combatants and rival decisions.", "combat_profile"],
    ["allyAI", "Ally actions", "combat", "Chooses allied actions in legacy combat."],
    ["enemyAI", "Enemy actions", "combat", "Chooses enemy actions in fights, including Quick Battle."],
    ["clashes", "Legacy clash resolver", "dice", "Adjudicates exchanges in the legacy combat system."],
    ["clashOracle", "Fight oracle", "dice", "Judges fight rounds, including Quick Battle."]
  ]],
  ["contests", "Other contests", [
    ["raceOpposition", "Race rivals", "combat", "Chooses actions for rivals during a race."],
    ["raceOracle", "Race oracle", "dice", "Judges race outcomes."],
    ["scoresOpposition", "Score rivals", "combat", "Chooses moves in scored competitions."],
    ["scoresOracle", "Score oracle", "dice", "Judges scored rounds."],
    ["challengeOracle", "Challenge oracle", "dice", "Judges challenges and obstacles."]
  ]]
];
var MODELS = new Map(GROUPS.flatMap(([, , rows]) => rows.map(([key2, label, parent, hint, legacy, tags]) => [key2, { key: key2, label, parent, hint, legacy, tags: tags?.split(" ") }])));
function legacyChoices(settings) {
  const values = {};
  for (const { key: key2, legacy } of MODELS.values()) {
    if (legacy && typeof settings[legacy] === "string" && settings[legacy]) values[key2] = settings[legacy];
  }
  return values;
}
function summaries(rows) {
  return rows.filter((p) => p.id && (!p.kind || p.kind === "llm")).map((p) => ({
    id: p.id,
    name: p.name || p.model || p.id,
    model: p.model || "",
    provider: p.provider || "",
    is_default: !!p.is_default
  }));
}
function choiceFor(feature, values) {
  if (!MODELS.has(feature)) throw new Error("Unknown Game Manager model assignment.");
  for (let k = feature; k; k = MODELS.get(k).parent) {
    if (values[k]) return values[k];
  }
  return ACTIVE;
}
function resolveModel(feature, values, profiles, active) {
  const selected = choiceFor(feature, values);
  if (selected === ACTIVE) {
    if (active) return profiles.find((p) => p.id === active);
    return profiles.find((p) => p.is_default);
  }
  return profiles.find((p) => p.id === selected);
}
function validateChoices(values, previous, profiles) {
  if (!values || typeof values !== "object" || Array.isArray(values)) throw new Error("Invalid model selections.");
  const clean = {};
  for (const [key2, value] of Object.entries(values)) {
    if (!MODELS.has(key2) || typeof value !== "string") throw new Error("Invalid model selection.");
    if (!value) continue;
    if (value !== ACTIVE && value !== previous[key2] && !profiles.some((p) => p.id === value))
      throw new Error(MODELS.get(key2).label + " needs an available saved connection. Refresh the list.");
    clean[key2] = value;
  }
  return clean;
}
function planGeneration(feature, parts, values, profiles, active) {
  function target(key2) {
    const profile = resolveModel(key2, values, profiles, active);
    if (!profile) {
      throw new Error(MODELS.get(key2).label + " needs a saved connection. Open Game Manager → Models to choose one.");
    }
    return profile.id;
  }
  const main = { id: target(feature), exclude: [] };
  const calls = /* @__PURE__ */ new Map([[main.id, main]]);
  const pass = feature === "manual" ? "tracker" : feature;
  if (pass === "router" || pass === "tracker") {
    for (const { key: key2, parent, tags } of MODELS.values()) {
      if (!tags || parent !== pass || !parts?.[key2] || !values[key2]) continue;
      const id = target(key2);
      if (id === main.id) continue;
      if (!calls.has(id)) calls.set(id, { id, include: [] });
      calls.get(id).include.push(...tags);
      main.exclude.push(...tags);
    }
  }
  return [...calls.values()];
}
function restrictPrompt(messages, call) {
  const names = (call.include || call.exclude).map((t) => "<" + t + ">").join(", ");
  const instruction = call.include ? "Your only assignment for this pass is to return these top-level tools when appropriate: " + names + ". Use the original tool format. Omit all other tools. If none apply, return <nothing/>." : "Another specialist handles the following top-level tools. Omit them from this pass: " + names + ".";
  return messages.map((m, i) => i ? m : { ...m, content: m.content + "\n\n" + instruction });
}
function mergeReplies(feature, calls, replies) {
  if (calls.length === 1) return replies[0];
  const regex = (tags) => new RegExp("<(" + tags.join("|") + ")\\b[^>]*?(?:\\/>|>[\\s\\S]*?<\\/\\1\\s*>)", "gi");
  let base = String(replies[0] || "").replace(regex(calls[0].exclude), "");
  const extra = calls.slice(1).flatMap((call, i) => String(replies[i + 1] || "").match(regex(call.include)) || []);
  if (feature === "router" && extra.length) base = base.replace(/<nothing\b[^>]*>/gi, "");
  return [base, ...extra].join("\n").trim() || "<nothing/>";
}

// host/delivery.js
var RECOVERY_MS = 10 * 6e4;
var key = (user, document, id) => JSON.stringify([user, document, id]);
function deliveryStore(send2, instance) {
  const receipts = /* @__PURE__ */ new Map();
  const events = /* @__PURE__ */ new Map();
  function remember(map, id, entry) {
    map.set(id, entry);
    const timer = setTimeout(() => {
      if (map.get(id) === entry) map.delete(id);
    }, RECOVERY_MS);
    timer?.unref?.();
    entry.timer = timer;
  }
  function deliver(entry) {
    if (entry.reply) send2(entry.reply, entry.user, entry.session);
  }
  function release(map, id) {
    const entry = map.get(id);
    if (!entry) return;
    clearTimeout(entry.timer);
    map.delete(id);
  }
  function bounded(map, entry) {
    let count = 0;
    for (const item of map.values()) {
      if (item.user === entry.user && item.session === entry.session && item.reply && !item.expired) count++;
    }
    if (count < 32) return;
    for (const [id, item] of map) {
      if (item.user !== entry.user || item.session !== entry.session || !item.reply || item.expired) continue;
      if (map === events) release(map, id);
      else {
        item.expired = true;
        item.reply = { id: item.reply.id, error: "Result expired. Check your sheet before trying again.", instance };
      }
      break;
    }
  }
  return {
    async run(msg, user, session, execute) {
      const id = key(user, session, msg.id);
      const existing = receipts.get(id);
      if (existing) return deliver(existing);
      const entry = { user, session };
      receipts.set(id, entry);
      let result;
      try {
        result = { value: await execute() };
      } catch (error) {
        result = { error: String(error.message || error) };
      }
      bounded(receipts, entry);
      entry.reply = { id: msg.id, instance, ...result };
      remember(receipts, id, entry);
      deliver(entry);
    },
    // A completed story can arrive while its document is asleep. Its
    // notification is tiny. The client still checks the current chat tail.
    event(payload, user, session, ticket) {
      const entry = { user, session, reply: { ...payload, ticket } };
      bounded(events, entry);
      remember(events, key(user, session, ticket), entry);
      deliver(entry);
    },
    ack(msg, user, session) {
      if (msg.ticket) release(events, key(user, session, msg.ticket));
      if (msg.id) {
        const id = key(user, session, msg.id);
        const entry = receipts.get(id);
        if (entry?.reply) {
          entry.reply = null;
          entry.done = true;
        }
      }
    },
    resume(msg, user, session) {
      for (const event of events.values()) {
        if (event.user === user && event.session === session) deliver(event);
      }
      if (!Array.isArray(msg.ids)) return;
      for (const id of msg.ids.slice(0, 128)) {
        const entry = receipts.get(key(user, session, id));
        if (!entry) send2({ type: "missing", id, instance }, user, session);
        else if (!entry.done) deliver(entry);
      }
    }
  };
}

// host/reply.js
function checkModelReply(response) {
  const text = typeof response === "string" ? response : response?.content;
  const declined = response?.refusal || /^(content_filter|safety|refusal)$/i.test(response?.finish_reason);
  const prefix = /^\s*(?:(?:I[’']m sorry|I apologize|Sorry)[,.! ]+(?:but )?)?I (?:can(?:not|[’']t)|won[’']t|am unable to) (?:assist|help|comply|fulfi[l]+|provide|generate|respond|continue|process|write|complete|create)\b/i;
  if (declined || prefix.test(text)) {
    const detail = String(response?.refusal || text || "").trim().slice(0, 1200);
    throw new Error("Model refused the request." + (detail ? " " + detail : ""));
  }
  return text;
}

// host/prompt.js
function insertContext(messages, turn, generationType) {
  const bonds = new Map(turn.bonds || []);
  const out = [], breakdown = [];
  const has = (text) => messages.some((m) => {
    const parts = Array.isArray(m.content) ? m.content : [m.content];
    return parts.some((p) => String(p?.text ?? p ?? "").includes(text.trim()));
  });
  const missing = (text) => turn.autoInject && text?.trim() && !has(text);
  const low = missing(turn.low);
  const high = missing(turn.high);
  let first = messages.findIndex((m) => m.sourceMessageId || m.role === "user");
  if (first < 0) first = messages.length;
  let last = messages.length;
  if (["user", "assistant"].includes(messages.at(-1)?.role)) last--;
  first = Math.min(first, last);
  const add = (name, content) => {
    breakdown.push({ messageIndex: out.length, name });
    out.push({ role: "system", content });
  };
  for (let i = 0; i <= messages.length; i++) {
    if (low && i === first) add("Game Manager · Context", turn.low);
    if (high && i === last) add("Game Manager · Turn", turn.high);
    if (i === messages.length) break;
    const msg = messages[i];
    out.push(msg);
    const line = bonds.get(msg.sourceMessageId);
    if (line && !(generationType === "continue" && msg.sourceMessageId === turn.lastId)) add("Bonds", line);
  }
  return breakdown.length ? { messages: out, breakdown } : messages;
}

// host/turns.js
function forTurn(messages, generationType) {
  const tail = messages.at(-1);
  if (generationType === "normal" && tail && !tail.is_user && !tail.is_system && !tail.content && !tail.mes && !tail.swipe_id && messages.at(-2)?.is_user) {
    return messages.slice(0, -1);
  }
  return messages;
}

// inject/wiOrdering.js
function partyActivation(entries, party, canAdd) {
  const matches = new Set(forceParty(entries, party));
  const forced = [], disabled = [], additionalEntries = [];
  for (const entry of entries) {
    if (!matches.has(entry.id)) continue;
    if (!canAdd || entry.sticky || entry.cooldown || entry.delay || entry.automation_id) {
      forced.push(entry.id);
      continue;
    }
    const local = localCandidate(entry);
    if (!local) {
      forced.push(entry.id);
      continue;
    }
    disabled.push(entry.id);
    additionalEntries.push(local);
    forced.push(local.id);
  }
  return additionalEntries.length ? { forced, disabled, additionalEntries } : { forced };
}
function localCandidate(entry) {
  if (typeof entry.content !== "string" || !Array.isArray(entry.key)) return null;
  const out = {
    ...entry,
    id: "gm-party-" + entry.id,
    constant: true,
    probability: 100,
    priority: entry.priority + 100,
    order_value: entry.order_value + 100,
    role: entry.role ?? null,
    scan_depth: entry.scan_depth ?? null,
    comment: entry.comment ?? "",
    group_name: entry.group_name ?? "",
    keysecondary: entry.keysecondary ?? [],
    disabled: false,
    use_probability: false
  };
  for (const flag of [
    "selective",
    "group_override",
    "match_whole_words",
    "case_sensitive",
    "use_regex",
    "prevent_recursion",
    "exclude_recursion",
    "delay_until_recursion",
    "exclude_greeting"
  ]) {
    out[flag] = !!out[flag];
  }
  for (const prop of [
    "position",
    "depth",
    "priority",
    "selective_logic",
    "group_weight",
    "order_value",
    "sticky",
    "cooldown",
    "delay"
  ]) {
    if (!Number.isFinite(out[prop])) return null;
  }
  if (![null, "system", "user", "assistant"].includes(out.role) || out.scan_depth !== null && (!Number.isFinite(out.scan_depth) || out.scan_depth < 0) || out.outlet_name != null && typeof out.outlet_name !== "string" || typeof out.comment !== "string" || typeof out.group_name !== "string" || !Array.isArray(out.keysecondary) || [...out.key, ...out.keysecondary].some((k) => typeof k !== "string")) return null;
  return out;
}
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
var deliveries = deliveryStore(send, crypto.randomUUID());
var publish = (payload, user, session) => deliveries.event(payload, user, session, crypto.randomUUID());
var store = api.userStorage;
var pathFor = (id) => "chats/" + id + ".json";
async function read(path, userId) {
  if (!await store.exists(path, userId)) return { version: 0, data: {} };
  return JSON.parse(await store.read(path, userId));
}
async function save(path, userId, version, data) {
  const key2 = userId + "/" + path;
  const task = (writes.get(key2) || Promise.resolve()).catch(() => {
  }).then(async () => {
    const previous = await read(path, userId);
    if (previous.version !== version) throw new Error(path === "models.json" ? "Model choices changed in another tab. Reopen Models by feature before editing." : "Save changed in another tab. Reopen this chat before editing.");
    const next = { version: version + 1, data };
    await store.setJson(path + ".tmp", next, { userId });
    await store.move(path + ".tmp", path, userId);
    return next.version;
  });
  writes.set(key2, task);
  try {
    return await task;
  } finally {
    if (writes.get(key2) === task) writes.delete(key2);
  }
}
async function owned(chatId, userId) {
  if (!userId || !safeId(chatId)) throw new Error("Invalid chat");
  const chat = await api.chats.get(chatId, userId);
  if (!chat || chat.id !== chatId) throw new Error("Chat unavailable");
  return chat;
}
async function readPersona(chat, userId, personaId) {
  const id = personaId || chat.metadata?.active_persona_id;
  const selected = safeId(id) ? await api.personas.get(id, userId) : null;
  const p = selected || await api.personas.getActive(userId);
  return p && { id: p.id, updated_at: p.updated_at, name: p.name, description: p.description, image_id: p.image_id };
}
async function portraitIndex(collection, userId) {
  const rows = [];
  for (let offset = 0; ; ) {
    const { data, total } = await collection.list({ userId, limit: 200, offset });
    for (const { id, name, image_id, updated_at } of data) rows.push({ id, name, image_id, updated_at });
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
    card: card && { id: card.id, updated_at: card.updated_at, name: card.name, description: card.description, scenario: card.scenario, image_id: card.image_id },
    persona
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
    result.push({ outlet: entry.outlet_name?.trim() || "", book: books.get(id) || hit.bookSource || "Lore", content });
  }
  return result;
}
async function modelOptions(userId, req) {
  const [profiles, saved] = await Promise.all([
    api.connections.list(userId),
    read("models.json", userId)
  ]);
  if (!saved.version) saved.data = legacyChoices((await read("settings.json", userId)).data);
  if (profiles.length >= 100 && api.connections.get) {
    const visible = new Set(profiles.map((p) => p.id));
    const ids = /* @__PURE__ */ new Set([...Object.values(saved.data), req.activeId, ...Array.isArray(req.profileIds) ? req.profileIds : []]);
    for (const id of ids) {
      if (!safeId(id) || visible.has(id)) continue;
      const match = await api.connections.get(id, userId);
      if (match?.id === id) profiles.push(match);
    }
  }
  return { profiles: summaries(profiles), ...saved };
}
async function generate(req, userId, session) {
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
    const replies = await Promise.all(calls.map(async (call) => checkModelReply(await api.generate.quiet({
      ...input,
      connection_id: call.id,
      messages: restrictPrompt(messages, call)
    }))));
    return mergeReplies(req.feature, calls, replies);
  }
  if (!req.stream) return checkModelReply(await api.generate.quiet(input));
  let text = "";
  for await (const chunk of api.generate.quietStream(input)) {
    if (chunk.refusal || chunk.finish_reason) checkModelReply(chunk);
    if (chunk.type === "token") {
      text += chunk.token;
      send({ chunk: chunk.token, id: req.id }, userId, session);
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
        read("settings.json", userId),
        read(pathFor(chat.id), userId)
      ]);
      return { info, settings, game };
    }
    case "portraits": {
      const [portraits, personas] = await Promise.all([
        portraitIndex(api.characters, userId),
        portraitIndex(api.personas, userId)
      ]);
      return { portraits, personas };
    }
    case "scene":
      return scene(chat, userId, req.personaId);
    case "persona":
      return readPersona(chat, userId, req.personaId);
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
  if (msg.type === "delivered") return deliveries.ack(msg, userId, session);
  if (msg.type === "resume") {
    deliveries.resume(msg, userId, session);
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
        if (item.started) send({ type: "prepared", turnId: msg.turnId }, userId, session);
      }
    }
    return;
  }
  if (!msg.id || !msg.method) return;
  if (msg.recoverable === true) {
    return deliveries.run(msg, userId, session, () => {
      if (msg.preTurnId) {
        const turn = pending.get(msg.preTurnId);
        if (!turn?.started || turn.userId !== userId || turn.session !== session || turn.chatId !== msg.chatId) {
          throw new Error("Preparation ended before the app reconnected.");
        }
      }
      return request(msg, userId, session);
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
  return new Promise((resolve) => {
    const finish = (value) => {
      if (!pending.delete(turnId)) return;
      clearTimeout(timer);
      signal?.removeEventListener("abort", stop);
      resolve(value);
    };
    const stop = () => {
      finish(null);
      publish({ type: "cancel", turnId, chatId }, userId, session);
    };
    let started = false;
    let timer = setTimeout(() => finish(null), 8e3);
    const resend = () => send(started ? { type: "prepare", turnId, chatId, generationType, dryRun, personaId, connectionId } : { type: "ready", turnId, chatId }, userId, session);
    const ack = () => {
      if (started) return;
      started = true;
      clearTimeout(timer);
      timer = setTimeout(stop, 109e3);
      resend();
    };
    pending.set(turnId, { userId, session, chatId, finish, ack, resend, get started() {
      return started;
    } });
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) return stop();
    resend();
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
      publish({ type: "quick", chatId: chat.id, id, text, round }, ctx.userId, ctx.frontendSessionId);
      return { ...ctx, cancelGeneration: true };
    }
  }
  const entry = { ...result, dryRun: !!ctx.dryRun };
  const key2 = turnKey(ctx.chatId, entry.dryRun);
  turns.set(key2, entry);
  setTimeout(() => {
    if (turns.get(key2) === entry) turns.delete(key2);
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
  if (ctx.purpose === "query") return;
  const party = (turns.get(turnKey(ctx.chatId, false)) || turns.get(turnKey(ctx.chatId, true)))?.party;
  if (party?.length) return partyActivation(
    ctx.entries,
    party,
    api.host?.capabilities?.["world-info-additional-entries-v1"] >= 1
  );
});
api.registerInterceptor(async (messages, ctx) => {
  const key2 = turnKey(ctx.chatId, ctx.dryRun);
  const turn = turns.get(key2);
  if (!turn) return messages;
  turns.delete(key2);
  return insertContext(messages, turn, ctx.generationType);
}, 50);
api.on("FRONTEND_SESSION_CLOSED", ({ frontendSessionId }, userId) => {
  for (const item of pending.values()) {
    if ((!userId || item.userId === userId) && item.session === frontendSessionId && !item.started) item.finish(null);
  }
});
api.on("GENERATION_ENDED", (event, userId) => {
  if (!userId || !event.frontendSessionId || !supported.has(event.generationType) || !event.messageId || event.error) return;
  const { generationId, chatId, messageId, generationType } = event;
  publish({ type: "post", generationId, chatId, messageId, generationType }, userId, event.frontendSessionId);
});
