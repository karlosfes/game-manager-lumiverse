// worker:worker-rules
async function executeGame(host, event) {
  const toastr = Object.fromEntries(["info", "warning", "error", "success"].map((k) => [k, (msg) => host.effect("notice", k, [msg])]));
  var rules = (() => {
    var __defProp = Object.defineProperty;
    var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
    var __getOwnPropNames = Object.getOwnPropertyNames;
    var __hasOwnProp = Object.prototype.hasOwnProperty;
    var __esm = (fn, res) => function __init() {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    };
    var __export = (target, all) => {
      for (var name in all)
        __defProp(target, name, { get: all[name], enumerable: true });
    };
    var __copyProps = (to, from, except, desc) => {
      if (from && typeof from === "object" || typeof from === "function") {
        for (let key22 of __getOwnPropNames(from))
          if (!__hasOwnProp.call(to, key22) && key22 !== except)
            __defProp(to, key22, { get: () => from[key22], enumerable: !(desc = __getOwnPropDesc(from, key22)) || desc.enumerable });
      }
      return to;
    };
    var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
    function getContext() {
      return context;
    }
    function saveSettingsDebounced() {
      context.changed("settings");
    }
    function substituteParams(text, { name2Override } = {}) {
      return text.replace(/{{user}}/gi, () => context.name1).replace(/{{char}}/gi, () => name2Override || context.name2);
    }
    function bind(host2) {
      extension_settings.GameManager = host2.loaded.settings.data;
      context = {
        ...host2,
        chatMetadata: { game_manager: host2.loaded.game.data.manager || {} },
        chat: [],
        getCurrentChatId: () => host2.chatId,
        saveChat: () => host2.changed("save"),
        saveMetadata: () => host2.changed("save"),
        saveMetadataDebounced: () => host2.changed("save")
      };
      updateContext(host2.loaded.info, host2.loaded.game.data.records);
      return context;
    }
    function updateContext(info, records = {}) {
      const existing = new Map(context.chat.map((m) => [m.id, m]));
      const { persona, card, note } = info;
      Object.assign(context, {
        persona,
        name1: persona?.name || "Player",
        name2: card?.name || "Narrator",
        characters: card ? [card] : [],
        characterId: 0,
        // Preserve object identity for delete/rollback comparisons.
        chat: info.chat.map((m) => Object.assign(existing.get(m.id) || {}, records[m.id] || {}, m))
      });
      context.chatMetadata.note_prompt = note;
    }
    function snapshot(kind) {
      if (kind === "settings") return extension_settings.GameManager;
      const records = /* @__PURE__ */ Object.create(null);
      for (const message of context.chat) {
        const entries = Object.entries(message).filter(([k]) => k.startsWith("gm_"));
        if (entries.length) records[message.id] = Object.fromEntries(entries);
      }
      return { manager: context.chatMetadata.game_manager, records };
    }
    var context, extension_settings;
    var init_context = __esm({
      "host/context.js"() {
        extension_settings = {};
      }
    });
    var workerUI_exports = {};
    __export(workerUI_exports, {
      attachCombatToMessage: () => attachCombatToMessage,
      attachContestToMessage: () => attachContestToMessage,
      attachRollToMessage: () => attachRollToMessage,
      combatBubble: () => combatBubble,
      diceBubble: () => diceBubble,
      onMessageRendered: () => onMessageRendered,
      playRoll: () => playRoll,
      playTierResult: () => playTierResult,
      registerAttachmentRestorer: () => registerAttachmentRestorer,
      statusBubble: () => statusBubble
    });
    function channel(target, methods) {
      const out = {};
      for (const name of methods.split(" ")) out[name] = (...args) => {
        getContext().effect(target, name, args);
        return out;
      };
      return out;
    }
    function onMessageRendered() {
    }
    function registerAttachmentRestorer() {
    }
    function attachRollToMessage() {
    }
    function attachCombatToMessage() {
    }
    function attachContestToMessage() {
    }
    var statusBubble, diceBubble, combatBubble, playRoll, playTierResult;
    var init_workerUI = __esm({
      "host/workerUI.js"() {
        init_context();
        statusBubble = channel("status", "show update result notify done close");
        diceBubble = channel("dice", "show addTier startRoll resolve resolveNoRoll close");
        combatBubble = channel("combat", "show showActions addEnemyActions update syncGroups setNotes resolveGroup startGroupRoll done close");
        combatBubble.ask = (question, ms) => getContext().ask(question, ms);
        playRoll = (ms) => getContext().effect("sound", "playRoll", [ms]);
        playTierResult = (name) => getContext().effect("sound", "playTierResult", [name]);
      }
    });
    var workerGame_exports = {};
    __export(workerGame_exports, {
      execute: () => execute
    });
    init_context();
    init_context();
    init_context();
    var defaultPresets = [
      {
        name: "Default Preset",
        characterTemplate: {
          resources: [
            { name: "Health", value: 100, min: 0, max: "100+(Level*10)" },
            { name: "Mana", value: 50, min: 0, max: 50 },
            { name: "Stamina", value: 30, min: 0, max: 30 },
            { name: "Sanity", value: 80, min: 0, max: 100 },
            { name: "Stress", value: 20, min: 0, max: 100 },
            { name: "Ammo", value: 24, min: 0, max: 36 }
          ],
          attributes: [
            { name: "Strength", value: 5 },
            { name: "Fortitude", value: 5 },
            { name: "Dexterity", value: 5 },
            { name: "Charisma", value: 5 }
          ],
          inventory: [],
          skills: [],
          passives: []
        },
        sharedResources: [
          { name: "Dinheiro", qty: 0, description: "Party money." },
          { name: "Expendable", qty: 0, description: "Party expendable supplies." }
        ]
      }
    ];
    var extensionName = "GameManager";
    var CHARACTER_STATES = {
      dead: {
        label: "DEAD",
        status: "dead",
        icon: "fa-solid fa-skull",
        banner: "gm_death_banner",
        chip: "gm_death_chip",
        row: "gm_dead_row",
        llm_clearable: false
      },
      ko: {
        label: "KNOCKED OUT",
        status: "knocked_out",
        icon: "fa-solid fa-face-dizzy",
        banner: "gm_ko_banner",
        chip: "gm_ko_chip",
        row: "gm_ko_row",
        llm_clearable: true
      }
    };
    init_context();
    init_context();
    var _idCounter = 0;
    function genId() {
      return `gm_${Date.now().toString(36)}_${(_idCounter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    }
    var ALWAYS_INJECT = { key: "always_inject", label: "Always inject into context", short: "Inject", type: "checkbox", default: false };
    var GM_SCHEMA = {
      resource: {
        label: "Resource",
        plural: "Resources",
        icon: "fa-solid fa-heart-pulse",
        container: "resources",
        description: "Tracked value with a custom range (e.g. Health 1-100, Ammo 1-36). Max accepts a formula like 100+(Level*10).",
        fields: [
          { key: "name", label: "Name", type: "text", default: "New Resource" },
          { key: "value", label: "Current", type: "number", default: 10 },
          { key: "min", label: "Min", type: "number", default: 0 },
          { key: "max", label: "Max (num or formula)", type: "text", default: "100" },
          { key: "description", label: "Description", type: "textarea", default: "" },
          ALWAYS_INJECT
        ]
      },
      attribute: {
        label: "Attribute",
        plural: "Attributes",
        icon: "fa-solid fa-dumbbell",
        container: "attributes",
        description: "Milestone-based stat with no hard cap (e.g. Strength, Charisma).",
        fields: [
          { key: "name", label: "Name", type: "text", default: "New Attribute" },
          { key: "value", label: "Value", type: "number", default: 5 },
          { key: "description", label: "Description", type: "textarea", default: "" },
          ALWAYS_INJECT
        ]
      },
      trait: {
        label: "Detail",
        plural: "Details",
        icon: "fa-solid fa-shirt",
        container: "traits",
        description: "Free-text field the AI keeps current (clothing worn, appearance, mood, current goal).",
        aiManaged: true,
        fields: [
          { key: "name", label: "Name", type: "text", default: "New Detail" },
          { key: "value", label: "Value", type: "textarea", default: "" },
          // What the field tracks / how to keep it. Tracker-only by default.
          { key: "description", label: "Explanation (sent to the GM)", type: "textarea", default: "" },
          ALWAYS_INJECT,
          { key: "inject_description", label: "Also inject the explanation (with Always inject)", short: "+ explanation", type: "checkbox", default: false }
        ]
      },
      item: {
        label: "Item",
        plural: "Inventory",
        icon: "fa-solid fa-box-open",
        container: "inventory",
        description: "Unique inventory item (crafting materials, keys, etc).",
        fields: [
          { key: "name", label: "Name", type: "text", default: "New Item" },
          { key: "qty", label: "Qty", type: "number", default: 1 },
          { key: "description", label: "Description", type: "textarea", default: "" },
          ALWAYS_INJECT
        ]
      },
      skill: {
        label: "Skill",
        plural: "Skills (Actives)",
        icon: "fa-solid fa-bolt",
        container: "skills",
        description: "Active ability with an optional resource cost.",
        fields: [
          { key: "name", label: "Name", type: "text", default: "New Skill" },
          { key: "cost", label: "Cost", type: "text", default: "" },
          { key: "cooldown", label: "Cooldown (messages)", type: "number", default: 0 },
          { key: "description", label: "Description", type: "textarea", default: "" },
          ALWAYS_INJECT
        ]
      },
      passive: {
        label: "Passive",
        plural: "Passives",
        icon: "fa-solid fa-shield-halved",
        container: "passives",
        description: "Passive effect — either Special or a Stats modifier.",
        fields: [
          { key: "name", label: "Name", type: "text", default: "New Passive" },
          { key: "ptype", label: "Type", type: "select", options: ["special", "stat"], default: "special" },
          { key: "description", label: "Description", type: "textarea", default: "" },
          ALWAYS_INJECT
        ]
      },
      status: {
        label: "Status",
        plural: "Statuses",
        icon: "fa-solid fa-face-dizzy",
        container: "statuses",
        description: "Temporary condition (Dazed, Drunk, Inspired) with stat modifiers — removed when it ends.",
        aiManaged: true,
        fields: [
          { key: "name", label: "Name", type: "text", default: "New Status" },
          { key: "modifiers", label: "Modifiers", type: "text", default: "" },
          { key: "effect", label: "Effect", type: "textarea", default: "" },
          ALWAYS_INJECT
        ]
      },
      custom: {
        label: "Custom Feature",
        plural: "Custom Features",
        icon: "fa-solid fa-seedling",
        container: "custom",
        description: "AI-managed party-wide gimmick tracked during roleplay (e.g. planted seeds, ongoing effects).",
        aiManaged: true,
        partyLevel: true,
        fields: [
          { key: "name", label: "Name", type: "text", default: "New Feature" },
          { key: "value", label: "Value / State", type: "text", default: "" },
          { key: "description", label: "Description", type: "textarea", default: "" },
          ALWAYS_INJECT
        ]
      },
      roster: {
        label: "Roster Ally",
        plural: "Roster",
        icon: "fa-solid fa-user-group",
        container: "roster",
        description: "Lightweight ally (name + note). Not tracked, not injected — promote to Party to fully track.",
        partyLevel: true,
        fields: [
          { key: "name", label: "Name", type: "text", default: "New Ally" },
          { key: "note", label: "Note", type: "textarea", default: "" }
        ]
      },
      shared: {
        label: "Shared Resource",
        plural: "Shared Resources",
        icon: "fa-solid fa-coins",
        container: "sharedResources",
        description: "Party-wide resource managed only by the user (e.g. Dinheiro, Expendable).",
        partyLevel: true,
        fields: [
          { key: "name", label: "Name", type: "text", default: "New Shared Resource" },
          { key: "qty", label: "Qty", type: "number", default: 0 },
          { key: "description", label: "Description", type: "textarea", default: "" },
          ALWAYS_INJECT
        ]
      }
    };
    var CHARACTER_CONTAINERS = ["resources", "attributes", "traits", "inventory", "skills", "passives", "statuses"];
    var CONTAINER_TYPES = Object.fromEntries(
      Object.entries(GM_SCHEMA).map(([type, def]) => [def.container, type])
    );
    function defaultEntry(type, overrides = {}) {
      const def = GM_SCHEMA[type];
      if (!def) throw new Error(`[Game Manager] Unknown trackable type: ${type}`);
      const entry = { id: genId() };
      for (const field of def.fields) {
        entry[field.key] = field.default !== void 0 ? structuredClone(field.default) : null;
      }
      return Object.assign(entry, overrides);
    }
    var EXPR_RE = /^[+\-*/().\s\d]+$/;
    var EXPR_DEPTH_MAX = 50;
    function resolveNumericExpr(raw) {
      const s = String(raw ?? "").trim();
      if (!s || !EXPR_RE.test(s)) return null;
      let pos = 0;
      let depth = 0;
      const peek = () => s[pos];
      const skip = () => {
        while (pos < s.length && s[pos] === " ") pos++;
      };
      const parseExpr = () => {
        let v = parseTerm();
        for (; ; ) {
          skip();
          const c = peek();
          if (c === "+" || c === "-") {
            pos++;
            const r = parseTerm();
            v = c === "+" ? v + r : v - r;
          } else return v;
        }
      };
      const parseTerm = () => {
        let v = parseFactor();
        for (; ; ) {
          skip();
          const c = peek();
          if (c === "*" || c === "/") {
            pos++;
            const r = parseFactor();
            v = c === "*" ? v * r : r === 0 ? NaN : v / r;
          } else return v;
        }
      };
      const parseFactor = () => {
        skip();
        if (peek() === "+") {
          pos++;
          return parseFactor();
        }
        if (peek() === "-") {
          pos++;
          return -parseFactor();
        }
        if (peek() === "(") {
          if (++depth > EXPR_DEPTH_MAX) {
            pos = s.length;
            return NaN;
          }
          pos++;
          const v = parseExpr();
          skip();
          if (peek() !== ")") {
            pos = s.length;
            return NaN;
          }
          pos++;
          depth--;
          return v;
        }
        const start = pos;
        while (pos < s.length && /[\d.]/.test(s[pos])) pos++;
        return start === pos ? NaN : Number(s.slice(start, pos));
      };
      const result = parseExpr();
      skip();
      if (pos !== s.length || !Number.isFinite(result)) return null;
      return result;
    }
    var DICE_TOKEN_RE = /\b(\d*)[dD](\d+)\b/g;
    var DICE_EXPR_RE = /^[+\-*/().\s\d dD]+$/;
    var DICE_MAX_DICE = 200;
    var DICE_MAX_SIDES = 1e3;
    function rollDiceTokens(s) {
      const rolls = [];
      let rolled;
      try {
        rolled = s.replace(DICE_TOKEN_RE, (token, nStr, sidesStr) => {
          const n = nStr === "" ? 1 : Number(nStr);
          const sides = Number(sidesStr);
          if (!Number.isInteger(n) || !Number.isInteger(sides) || n < 1 || sides < 1 || n > DICE_MAX_DICE || sides > DICE_MAX_SIDES) throw new Error("dice-out-of-bounds");
          const values = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * sides));
          const total = values.reduce((a, b) => a + b, 0);
          rolls.push({ token, values, total });
          return String(total);
        });
      } catch (e) {
        return null;
      }
      return rolls.length ? { rolled, rolls } : null;
    }
    var diceRollHandlers = /* @__PURE__ */ new Set();
    function onDiceRoll(handler) {
      diceRollHandlers.add(handler);
      return () => diceRollHandlers.delete(handler);
    }
    function emitDiceRoll(event2) {
      for (const handler of diceRollHandlers) {
        try {
          handler(event2);
        } catch (e) {
          console.error("[Game Manager] dice-roll listener failed:", e);
        }
      }
    }
    var resolvers = [];
    function registerValueResolver({ id, sources = ["global"], test, resolve }) {
      if (typeof id !== "string" || typeof test !== "function" || typeof resolve !== "function") return null;
      const entry = { id, sources, test, resolve };
      resolvers.push(entry);
      return entry;
    }
    registerValueResolver({
      id: "dice",
      sources: ["global"],
      test: (s) => DICE_EXPR_RE.test(s) && /\d*[dD]\d+/.test(s),
      resolve: (s, { source }) => {
        const rolled = rollDiceTokens(s);
        if (!rolled) return null;
        const value = resolveNumericExpr(rolled.rolled);
        if (value === null) return null;
        const detail = rolled.rolls.length === 1 && s.replace(/\s/g, "").toLowerCase() === rolled.rolls[0].token.toLowerCase() ? "" : rolled.rolls.map((r) => r.values.join("+")).join(", ");
        emitDiceRoll({ expr: s, total: value, detail, source, rolls: rolled.rolls });
        return { value };
      }
    });
    registerValueResolver({
      id: "math",
      sources: ["global"],
      test: (s) => /^[+\-*/().\s\d]+$/.test(s) && /\d/.test(s),
      resolve: (s) => {
        const value = resolveNumericExpr(s);
        return value === null ? null : { value };
      }
    });
    function resolveValue(raw, { source = "global" } = {}) {
      if (raw === void 0 || raw === null || raw === "") return raw;
      const s = String(raw).trim();
      for (const resolver of resolvers) {
        if (!resolver.sources.includes("global") && !resolver.sources.includes(source)) continue;
        if (!resolver.test(s)) continue;
        const out = resolver.resolve(s, { source });
        if (out !== null && out !== void 0 && Number.isFinite(out.value)) return out.value;
      }
      return Number(s);
    }
    var SAFE_EXPR_RE = /^[+\-*/().\s\d]+$/;
    function resourceVars(char) {
      const vars = [
        { name: "level", value: Math.max(1, Math.trunc(Number(char?.progression?.level) || 1)) }
      ];
      for (const a of char?.attributes || []) {
        const name = String(a?.name || "").trim();
        if (name) vars.push({ name: name.toLowerCase(), value: Number(a.value) || 0 });
      }
      return vars.sort((x, y) => y.name.length - x.name.length);
    }
    function resolveResourceMax(char, entry) {
      const n = Number(entry?.max);
      if (Number.isFinite(n)) return Math.max(0, Math.round(n));
      const raw = String(entry?.max ?? "").trim();
      if (!raw) return Number.POSITIVE_INFINITY;
      const fallback = () => {
        const last = Number(entry?._lastMax);
        if (Number.isFinite(last)) return Math.max(0, Math.round(last));
        const min = Number(entry?.min);
        return Number.isFinite(min) ? Math.max(0, Math.round(min)) : 0;
      };
      let expr = raw;
      for (const v of resourceVars(char)) {
        const src = v.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        expr = expr.replace(new RegExp(`\\b${src}\\b`, "gi"), String(v.value));
      }
      const value = SAFE_EXPR_RE.test(expr) && /\d/.test(expr) ? resolveNumericExpr(expr) : null;
      if (value === null || !Number.isFinite(value)) return fallback();
      const resolved = Math.max(0, Math.round(value));
      entry._lastMax = resolved;
      return resolved;
    }
    var TEMPLATE_CONTAINERS = ["resources", "attributes", "traits"];
    var VALUE_KEYS = /* @__PURE__ */ new Set(["id", "tid", "value"]);
    var CARD_FLAGS = ["always_inject", "inject_description"];
    function structureKeys(type) {
      return GM_SCHEMA[type].fields.map((f) => f.key).filter((k) => !VALUE_KEYS.has(k));
    }
    function normName(v) {
      return String(v ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    }
    function getTemplate(d) {
      const t = d?.cardTemplate;
      if (!t || typeof t !== "object") return null;
      return TEMPLATE_CONTAINERS.some((k) => Array.isArray(t[k]) && t[k].length) ? t : null;
    }
    function hasTemplate(d) {
      return !!getTemplate(d);
    }
    function enemiesFollowCard(d) {
      return !!d?.cardEnemies && hasTemplate(d);
    }
    function followsCard(d, sheet) {
      if (!sheet || !hasTemplate(d)) return false;
      if (sheet.template_link) return true;
      return !!d.cardEnemies && [...d.enemies || [], ...d.enemyArchive || []].includes(sheet);
    }
    function conformSheet(sheet, tpl) {
      if (!sheet || !tpl) return 0;
      let added = 0;
      for (const container of TEMPLATE_CONTAINERS) {
        const type = CONTAINER_TYPES[container];
        const fields = Array.isArray(tpl[container]) ? tpl[container] : [];
        const ids = new Set(fields.map((f) => f.id));
        const list = Array.isArray(sheet[container]) ? sheet[container] : [];
        for (const e of list) if (e.tid && !ids.has(e.tid)) delete e.tid;
        const ordered = [];
        for (const f of fields) {
          let e = list.find((x) => x.tid === f.id) || list.find((x) => !x.tid && normName(x.name) === normName(f.name));
          if (e) {
            if (!e.tid) {
              e.name = f.name;
              if (!String(e.description ?? "").trim() && String(f.description ?? "").trim()) e.description = f.description;
            }
            for (const k of CARD_FLAGS) {
              if (f[k] !== void 0) e[k] = !!f[k];
            }
            e.tid = f.id;
          } else {
            const { id, ...structure } = structuredClone(f);
            e = defaultEntry(type, { ...structure, tid: f.id });
            added++;
          }
          ordered.push(e);
        }
        sheet[container] = [...ordered, ...list.filter((e) => !ordered.includes(e))];
      }
      return added;
    }
    function templatePromptBlock(d, escAttr3) {
      const tpl = getTemplate(d);
      if (!tpl) return [];
      const lines = [];
      for (const container of TEMPLATE_CONTAINERS) {
        const type = CONTAINER_TYPES[container];
        for (const f of tpl[container] || []) {
          const attrs = structureKeys(type).filter((k) => !CARD_FLAGS.includes(k) && f[k] !== void 0 && f[k] !== null && f[k] !== "").map((k) => `${k}="${escAttr3(String(f[k]).replace(/\s+/g, " ").trim())}"`);
          lines.push(`<${type} ${attrs.join(" ")}/>`);
        }
      }
      return [
        "STANDARD CARD — every party character of this chat carries EXACTLY these entries, with these exact names, ranges and descriptions; choose only each entry's value (traits: the text) for THIS character. Add other entries only when the character genuinely needs more.",
        "<card>",
        ...lines,
        "</card>"
      ];
    }
    var BOND_MIN = 0;
    var BOND_MAX = 100;
    var BOND_DEFAULT_STEP = 15;
    var BOND_DEFAULT_SETTLE = 16;
    var BOND_DEFAULT_REATTACH = 40;
    var BOND_MAX_THREADS = 4;
    var BOND_HISTORY = 12;
    var STAGE_MARGIN = 10;
    var GRADUATE_MARGIN = 10;
    var RUPTURE = 6;
    var BOND_STAGES = [
      { key: "stranger", name: "Stranger", axis: "close", note: "Doesn't know {{user}} and owes them nothing. Polite at best; guarded about anything personal." },
      { key: "neutral", name: "Neutral", axis: "close", note: "Has dealt with {{user}} but holds no strong opinion yet. Cooperates when it suits them." },
      { key: "known", name: "Known", axis: "close", note: "Familiar with {{user}}: easy small talk and some trust, but no favors beyond reason." },
      { key: "friend", name: "Friend", axis: "close", note: "At ease with {{user}}: teases, helps without being asked, speaks their mind. Romantic moves catch them off guard." },
      { key: "best_friend", name: "Best friend", axis: "close", note: "Trusts {{user}} deeply: takes real risks for them and stays honest even when it stings. Romance is not assumed." },
      { key: "crush", name: "Crush", axis: "romance", note: "Romantically drawn to {{user}}: notices them, and gets flustered or bold depending on who they are." },
      { key: "wary", name: "Wary", axis: "hostility", note: "Distrusts {{user}}: watches them, gives little, expects the worst." },
      { key: "hostile", name: "Hostile", axis: "hostility", note: "Openly against {{user}}: refuses, undermines or confronts them." }
    ];
    var BOND_LADDER = ["stranger", "neutral", "known", "friend", "best_friend"];
    var END_STAGES = /* @__PURE__ */ new Set(["best_friend", "crush"]);
    var NEGATIVE = /* @__PURE__ */ new Set(["wary", "hostile"]);
    var AXIS_KEY = { close: "weight", romance: "romance", hostility: "hostility" };
    var DEFAULT_BOND_THRESHOLDS = { neutral: 15, known: 30, friend: 50, best_friend: 75, crush: 55, wary: 40, hostile: 65 };
    var BOND_PRESETS = {
      basic: {
        label: "Basic",
        defs: [
          { name: "Affection", start: 20, weight: 0.7, romance: 0.8, hostility: -0.3, description: "Warmth and fondness toward the player." },
          { name: "Trust", start: 20, weight: 0.5, romance: 0.3, hostility: -0.4, description: "Belief that the player is honest and reliable." },
          { name: "Tension", start: 5, weight: -0.5, romance: -0.3, hostility: 1, description: "Friction, resentment or unease toward the player." }
        ]
      },
      persist: {
        label: "Persist classic",
        defs: [
          { name: "Romantic", start: 10, weight: 0.2, romance: 1, hostility: 0, description: "Romantic intent and willingness. The hardest to gain; someone can be close without being romantic." },
          { name: "Friendship", start: 10, weight: 1, romance: 0.3, hostility: -0.3, description: "How much of a friend they are; closely tied to trust." },
          { name: "Hate", start: 1, weight: -0.6, romance: -0.4, hostility: 1, description: "Dislike toward the player. Can coexist with any other bar; carries the long-lasting results of arguments." },
          { name: "Saturation", start: 0, weight: -0.2, romance: -0.2, hostility: 0.3, description: "Need for space. High means gains in the other bars are less justified for now." },
          { name: "Pursuit", start: 20, weight: 0.2, romance: 0.4, hostility: 0, description: "Willingness to pursue the player. Falls when they feel pushed or flattered, rises when given space." },
          { name: "Acquiescence", start: 20, weight: 0, romance: 0.3, hostility: 0, description: "Willingness toward intimacy; follows the relationship and trust, drops with awkward behavior." }
        ]
      }
    };
    var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    var norm = (v) => String(v ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    var weightOf = (v) => {
      const n = Number(v);
      return Number.isFinite(n) ? clamp(Math.round(n * 100) / 100, -1, 1) : null;
    };
    function presetWeights(name) {
      const n = norm(name);
      for (const p of Object.values(BOND_PRESETS)) {
        const hit = p.defs.find((x) => norm(x.name) === n);
        if (hit) return { weight: hit.weight, romance: hit.romance, hostility: hit.hostility };
      }
      return { weight: 0.5, romance: 0, hostility: 0 };
    }
    function bondConfig(d) {
      if (!d.bonds || typeof d.bonds !== "object" || Array.isArray(d.bonds)) d.bonds = {};
      const b = d.bonds;
      if (!Array.isArray(b.defs)) b.defs = [];
      b.defs = b.defs.filter((x) => x && typeof x === "object" && String(x.name ?? "").trim());
      for (const def of b.defs) {
        def.id = def.id || genId();
        def.name = String(def.name).trim();
        def.description = String(def.description ?? "");
        def.start = clamp(Math.round(Number(def.start) || 0), BOND_MIN, BOND_MAX);
        const fallback = presetWeights(def.name);
        for (const k of ["weight", "romance", "hostility"]) def[k] = weightOf(def[k]) ?? fallback[k];
      }
      if (typeof b.inject !== "boolean") b.inject = true;
      b.placement = b.placement === "message" ? "message" : "low";
      b.notes = typeof b.notes === "string" ? b.notes : "";
      delete b.guide;
      b.step = clamp(Math.trunc(Number(b.step) || BOND_DEFAULT_STEP), 1, 50);
      b.settle = clamp(Math.trunc(Number(b.settle) || BOND_DEFAULT_SETTLE), 2, 500);
      b.reattach = clamp(Math.trunc(Number(b.reattach) || BOND_DEFAULT_REATTACH), 4, 500);
      const t = b.thresholds && typeof b.thresholds === "object" ? b.thresholds : {};
      b.thresholds = {};
      for (const [k, v] of Object.entries(DEFAULT_BOND_THRESHOLDS)) {
        const n = Number(t[k]);
        b.thresholds[k] = Number.isFinite(n) ? clamp(Math.round(n), 1, 100) : v;
      }
      return b;
    }
    function bondDefs(d) {
      return Array.isArray(d?.bonds?.defs) ? d.bonds.defs : [];
    }
    function thresholds(d) {
      return { ...DEFAULT_BOND_THRESHOLDS, ...d?.bonds?.thresholds || {} };
    }
    function matchDef(defs, name) {
      const n = norm(name);
      if (!n) return null;
      const exact = defs.filter((x) => norm(x.name) === n);
      if (exact.length === 1) return exact[0];
      const pre = defs.filter((x) => norm(x.name).startsWith(n) || n.startsWith(norm(x.name)));
      return pre.length === 1 ? pre[0] : null;
    }
    function bondSheets(d) {
      return [...d.characters || [], ...(d.roster || []).map((r) => r.sheet).filter(Boolean)];
    }
    function isPlayerSheet(c, playerNames2 = []) {
      const n = norm(c?.name);
      return !!n && playerNames2.some((p) => norm(p) === n);
    }
    function stageDef(key22) {
      return BOND_STAGES.find((s) => s.key === key22) || null;
    }
    function matchStage(name) {
      const n = norm(name);
      if (!n) return null;
      return BOND_STAGES.find((s) => norm(s.key) === n || norm(s.name) === n)?.key ?? null;
    }
    function stageOf(c) {
      return stageDef(c?.bond?.stage) ? c.bond.stage : "stranger";
    }
    function axisAvailable(d, axis) {
      return bondDefs(d).some((x) => (Number(x[AXIS_KEY[axis]]) || 0) > 0);
    }
    function stageScore(d, c, axis) {
      const key22 = AXIS_KEY[axis];
      let sum = 0, pos = 0;
      for (const def of bondDefs(d)) {
        const w = Number(def[key22]) || 0;
        if (!w) continue;
        sum += w * (c?.bond?.values?.[def.id] ?? def.start);
        if (w > 0) pos += w;
      }
      return pos > 0 ? clamp(Math.round(sum / pos), 0, 100) : 0;
    }
    function scores(d, c) {
      return { close: stageScore(d, c, "close"), romance: stageScore(d, c, "romance"), hostility: stageScore(d, c, "hostility") };
    }
    function rank(key22) {
      if (NEGATIVE.has(key22)) return -1;
      if (key22 === "crush") return BOND_LADDER.indexOf("best_friend");
      return BOND_LADDER.indexOf(key22);
    }
    function fitLadder(d, close, cap = "best_friend") {
      const t = thresholds(d);
      const top = Math.max(0, BOND_LADDER.indexOf(BOND_LADDER.includes(cap) ? cap : "best_friend"));
      let i = top;
      while (i > 0 && close < t[BOND_LADDER[i]]) i--;
      return BOND_LADDER[i];
    }
    function eligibleStages(d, c) {
      const stage = stageOf(c);
      const t = thresholds(d);
      const sc = scores(d, c);
      const out = [];
      if (stage === "hostile") {
        if (sc.hostility < t.hostile) out.push("wary");
        return out;
      }
      if (stage === "wary") {
        if (sc.hostility < t.wary) out.push(fitLadder(d, sc.close, c.bond?.before));
        return out;
      }
      const i = BOND_LADDER.indexOf(stage);
      if (i >= 0 && i < BOND_LADDER.length - 1 && sc.close >= t[BOND_LADDER[i + 1]]) out.push(BOND_LADDER[i + 1]);
      if (stage === "crush" && sc.close >= t.best_friend) out.push("best_friend");
      if (stage !== "crush" && i >= BOND_LADDER.indexOf("known") && axisAvailable(d, "romance") && sc.romance >= t.crush) out.push("crush");
      return out;
    }
    function fitStage(d, c) {
      const t = thresholds(d);
      const sc = scores(d, c);
      if (axisAvailable(d, "hostility")) {
        if (sc.hostility >= t.hostile) return "hostile";
        if (sc.hostility >= t.wary) return "wary";
      }
      return fitLadder(d, sc.close);
    }
    function moveStage(bond, from, to, now) {
      if (NEGATIVE.has(to) && !NEGATIVE.has(from)) bond.before = from === "crush" ? bond.before || "friend" : from;
      if (to === "crush" && BOND_LADDER.includes(from)) bond.before = from;
      bond.stage = to;
      bond.stageAt = now;
      bond.touchedAt = now;
      if (!END_STAGES.has(to)) bond.graduated = false;
    }
    function setBondStage(d, c, to, now = 0) {
      if (!bondDefs(d).length) return { rejected: "no bars" };
      const bond = ensureBond(c, d);
      const target = matchStage(to);
      if (!target) return { rejected: `unknown stage '${to}'` };
      const from = stageOf(c);
      if (target === from) return { rejected: "already there" };
      const down = NEGATIVE.has(target) || rank(target) < rank(from);
      if (!down && !eligibleStages(d, c).includes(target)) return { rejected: `${stageDef(target).name} is not eligible` };
      moveStage(bond, from, target, now);
      bond.graduated = false;
      return { from, to: target };
    }
    function reviewBondStage(d, c, now = 0) {
      const bond = ensureBond(c, d, false);
      if (!bond || !bondDefs(d).length) return null;
      const t = thresholds(d);
      const sc = scores(d, c);
      const stage = stageOf(c);
      const hostile = axisAvailable(d, "hostility");
      let next = stage;
      if (hostile && stage !== "hostile" && sc.hostility >= t.hostile) next = "hostile";
      else if (hostile && !NEGATIVE.has(stage) && sc.hostility >= t.wary) next = "wary";
      else if (stage === "hostile" && sc.hostility < t.hostile - STAGE_MARGIN) next = "wary";
      else if (stage === "wary" && sc.hostility < t.wary - STAGE_MARGIN) next = fitLadder(d, sc.close, bond.before);
      else if (stage === "crush" && (!axisAvailable(d, "romance") || sc.romance < t.crush - STAGE_MARGIN)) next = fitLadder(d, sc.close, bond.before);
      else if (BOND_LADDER.includes(stage)) {
        let i = BOND_LADDER.indexOf(stage);
        while (i > 0 && sc.close < t[BOND_LADDER[i]] - STAGE_MARGIN) i--;
        next = BOND_LADDER[i];
      }
      const out = {};
      if (next !== stage) {
        moveStage(bond, stage, next, now);
        Object.assign(out, { from: stage, to: next });
      }
      const cur = stageOf(c);
      if (END_STAGES.has(cur) && !bond.graduated && sc[stageDef(cur).axis] >= t[cur] + GRADUATE_MARGIN) {
        bond.graduated = true;
        out.graduated = true;
      }
      return Object.keys(out).length ? out : null;
    }
    function ensureBond(c, d, create = true) {
      const defs = bondDefs(d);
      if (!c.bond || typeof c.bond !== "object") {
        if (!create) return null;
        c.bond = { stage: "stranger" };
      }
      const b = c.bond;
      b.label = String(b.label ?? "");
      if (!b.values || typeof b.values !== "object") b.values = {};
      const ids = new Set(defs.map((x) => x.id));
      for (const k of Object.keys(b.values)) if (!ids.has(k)) delete b.values[k];
      for (const def of defs) {
        const v = Number(b.values[def.id]);
        b.values[def.id] = Number.isFinite(v) ? clamp(Math.round(v), BOND_MIN, BOND_MAX) : def.start;
      }
      if (!Array.isArray(b.statuses)) b.statuses = [];
      for (const s of b.statuses) {
        s.id = s.id || genId();
        for (const key22 of ["effects", "applied"]) {
          if (!s[key22] || typeof s[key22] !== "object") s[key22] = {};
          for (const k of Object.keys(s[key22])) if (!ids.has(k)) delete s[key22][k];
        }
      }
      if (!Array.isArray(b.history)) b.history = [];
      delete b.recent;
      if (!stageDef(b.stage)) b.stage = defs.length ? fitStage(d, c) : "stranger";
      b.graduated = !!b.graduated;
      return b;
    }
    function parseEffects(text, defs, step = BOND_DEFAULT_STEP) {
      const effects = {};
      const unknown = [];
      const re = /([^,;:=+\-−\d][^,;:=+\-−\d]*?)\s*[:=]?\s*([+\-−]?)\s*(\d+(?:\.\d+)?)/g;
      let m;
      while ((m = re.exec(String(text ?? ""))) !== null) {
        const def = matchDef(defs, m[1]);
        if (!def) {
          unknown.push(m[1].trim());
          continue;
        }
        const n = Math.round(Number(m[3])) * (m[2] === "-" || m[2] === "−" ? -1 : 1);
        effects[def.id] = clamp((effects[def.id] || 0) + n, -step, step);
      }
      for (const k of Object.keys(effects)) if (!effects[k]) delete effects[k];
      return { effects, unknown };
    }
    function formatEffects(effects, defs) {
      return defs.filter((x) => effects?.[x.id]).map((x) => `${x.name} ${effects[x.id] > 0 ? "+" : ""}${effects[x.id]}`).join(", ");
    }
    function shift(bond, defId, delta) {
      const before = bond.values[defId] ?? 0;
      bond.values[defId] = clamp(before + delta, BOND_MIN, BOND_MAX);
      return bond.values[defId] - before;
    }
    function findBondStatus(bond, name) {
      const target = norm(name);
      if (!target) return null;
      const words = (s) => new Set(s.split(" ").filter(Boolean));
      for (const s of bond.statuses) {
        const have = norm(s.name);
        if (!have) continue;
        if (have === target) return s;
        if (have.length >= 6 && target.length >= 6 && (have.includes(target) || target.includes(have))) return s;
        const a = words(have), b = words(target);
        let overlap = 0;
        for (const w of a) if (b.has(w)) overlap++;
        if (overlap / Math.min(a.size, b.size) >= 0.6) return s;
      }
      return null;
    }
    function warmth(d, shifts) {
      return bondDefs(d).reduce((sum, def) => sum + (Number(def.weight) || 0) * (shifts[def.id] || 0), 0);
    }
    function setBondStatus(d, c, { name, effect, ends, note } = {}, now = 0) {
      const cfg = bondConfig(d);
      const defs = cfg.defs;
      if (!defs.length || !String(name ?? "").trim()) return null;
      const bond = ensureBond(c, d);
      let status = findBondStatus(bond, name);
      const action = status ? "edit" : "new";
      if (!status) {
        status = { id: genId(), name: String(name).trim().slice(0, 80), effect: "", effects: {}, applied: {}, ends: "", note: "", since: now };
        bond.statuses.push(status);
      }
      const before = JSON.stringify([status.effects, status.ends, status.note]);
      if (effect !== void 0 && effect !== null && String(effect).trim() !== "") {
        status.effects = parseEffects(effect, defs, cfg.step).effects;
        status.effect = formatEffects(status.effects, defs);
      }
      if (ends !== void 0 && String(ends).trim()) status.ends = String(ends).trim().slice(0, 200);
      if (note !== void 0 && String(note).trim()) status.note = String(note).trim().slice(0, 300);
      const shifts = {};
      for (const def of defs) {
        const diff = (status.effects[def.id] || 0) - (status.applied[def.id] || 0);
        if (!diff) continue;
        const moved = shift(bond, def.id, diff);
        status.applied[def.id] = (status.applied[def.id] || 0) + moved;
        if (!status.applied[def.id]) delete status.applied[def.id];
        if (moved) shifts[def.id] = moved;
      }
      const changed = action === "new" || JSON.stringify([status.effects, status.ends, status.note]) !== before;
      if (!changed) return null;
      status.since = now;
      bond.touchedAt = now;
      if (bond.graduated && warmth(d, shifts) <= -RUPTURE) bond.graduated = false;
      let settled;
      if (bond.statuses.length > BOND_MAX_THREADS) {
        const oldest = bond.statuses.filter((s) => s !== status).sort((a, b) => (a.since ?? 0) - (b.since ?? 0))[0];
        bond.statuses = bond.statuses.filter((s) => s !== oldest);
        archive(bond, oldest, "settled", now);
        settled = oldest.name;
      }
      return { action, status, shifts, ...settled ? { settled } : {} };
    }
    function archive(bond, status, outcome, now) {
      bond.history.unshift({ name: status.name, effect: status.effect, note: status.note || "", outcome, at: now });
      bond.history.length = Math.min(bond.history.length, BOND_HISTORY);
    }
    function endBondStatus(d, c, name, now = 0) {
      const bond = ensureBond(c, d, false);
      if (!bond) return null;
      const status = findBondStatus(bond, name);
      if (!status) return null;
      const shifts = {};
      for (const [defId, n] of Object.entries(status.applied)) {
        const moved = shift(bond, defId, -n);
        if (moved) shifts[defId] = moved;
      }
      bond.statuses = bond.statuses.filter((s) => s !== status);
      archive(bond, status, "ended", now);
      bond.touchedAt = now;
      return { status, shifts };
    }
    function settleBondStatuses(d, c, now) {
      const bond = ensureBond(c, d, false);
      if (!bond) return [];
      const after = bondConfig(d).settle;
      const settled = bond.statuses.filter((s) => Number.isFinite(s.since) && now - s.since >= after);
      if (!settled.length) return [];
      bond.statuses = bond.statuses.filter((s) => !settled.includes(s));
      for (const s of settled) archive(bond, s, "settled", now);
      return settled.map((s) => s.name);
    }
    function setBondDefs(d, next) {
      const cfg = bondConfig(d);
      cfg.defs = (Array.isArray(next) ? next : []).map((x) => ({ ...x }));
      bondConfig(d);
      for (const c of bondSheets(d)) {
        if (!c.bond) continue;
        ensureBond(c, d, false);
        for (const s of c.bond.statuses) s.effect = formatEffects(s.effects, cfg.defs);
      }
      return cfg;
    }
    function stageNote(d, key22, user = "the player") {
      const custom = {};
      for (const line of String(d?.bonds?.notes ?? "").split(/\r?\n/)) {
        const m = /^\s*([^:]+?)\s*:\s*(.+)$/.exec(line);
        const k = m && matchStage(m[1]);
        if (k) custom[k] = m[2].trim();
      }
      return String(custom[key22] ?? stageDef(key22)?.note ?? "").replace(/\{\{user\}\}/gi, user).trim();
    }
    function bondInjects(d, c) {
      return !!(d?.bonds?.inject !== false && bondDefs(d).length && c?.bond && !c.bond.graduated);
    }
    function bondStoryParts(d, c, user = "the player") {
      if (!bondInjects(d, c)) return null;
      const key22 = stageOf(c);
      const threads = (c.bond.statuses || []).map((s) => String(s.note || s.name || "").trim()).filter(Boolean);
      return { stage: stageDef(key22).name, note: stageNote(d, key22, user), threads };
    }
    function bondStoryText(d, c, user = "the player") {
      const p = bondStoryParts(d, c, user);
      if (!p) return "";
      const lines = [`${c.name} — ${p.stage}: ${p.note}`];
      if (p.threads.length) lines.push(`Still open between ${c.name} and ${user}: ${p.threads.join(" ")}`);
      return lines.join("\n");
    }
    function bondNeedsAttach(d, c, now, mentioned) {
      if (!bondInjects(d, c)) return false;
      if (c.bond.touchedAt === now) return true;
      if (!mentioned) return false;
      const at = Number(c.bond.attachedAt);
      return !Number.isFinite(at) || now - at >= bondConfig(d).reattach || at > now;
    }
    var PLAYER_OWNER = "player";
    var SCHEDULE_DAYS_KEPT = 2;
    var PLAN_INJECT_DAYS = 7;
    var PLAN_GRACE_MIN = 60;
    var PLAN_STATUSES = ["active", "kept", "missed", "cancelled"];
    var YEAR_SANITY = 10;
    var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    var norm2 = (v) => String(v ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    function pad2(n) {
      return String(n).padStart(2, "0");
    }
    function makeDate(y, mo, day) {
      const dt = new Date(2e3, mo, day);
      dt.setFullYear(y, mo, day);
      return dt;
    }
    function formatDate(dt) {
      return `${pad2(dt.getMonth() + 1)}/${pad2(dt.getDate())}/${String(dt.getFullYear()).padStart(4, "0")}`;
    }
    function formatTime(dt) {
      return `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
    }
    function parseDateMDY(s) {
      const m = String(s ?? "").match(/(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,4})/);
      if (!m) return null;
      const mo = parseInt(m[1], 10) - 1, day = parseInt(m[2], 10), y = parseInt(m[3], 10);
      if (mo < 0 || mo > 11 || day < 1 || day > 31) return null;
      const dt = makeDate(y, mo, day);
      return isNaN(dt.getTime()) ? null : dt;
    }
    function parseTimeHM(s) {
      const str = String(s ?? "").trim();
      let m = str.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
      if (m) {
        let h = parseInt(m[1], 10) % 12;
        if (/pm/i.test(m[3])) h += 12;
        return h * 60 + Math.min(59, parseInt(m[2] || "0", 10));
      }
      m = str.match(/^(\d{1,2}):(\d{2})/);
      if (m) return parseInt(m[1], 10) % 24 * 60 + Math.min(59, parseInt(m[2], 10));
      return null;
    }
    function hm(minutes) {
      return `${pad2(Math.floor(minutes / 60) % 24)}:${pad2(minutes % 60)}`;
    }
    function clockToDate(clock) {
      const dt = parseDateMDY(clock?.date);
      if (!dt) return null;
      const t = parseTimeHM(clock?.time);
      if (t !== null) dt.setMinutes(t);
      return dt;
    }
    function weekday(clock) {
      const dt = parseDateMDY(clock?.date);
      return dt ? WEEKDAYS[dt.getDay()] : "";
    }
    function repairDate(value, clockYear2 = null) {
      const s = String(value ?? "").replace(/​/g, "").trim();
      const full = s.match(/^(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,4})$/);
      const partial = !full && s.match(/^(\d{1,2})\s*\/\s*(\d{1,2})\s*\/?\s*(?:[Yy]{2,4}|\?+|_+|[Xx]{2,4})?$/);
      if (!full && !partial) return "";
      let year = full ? parseInt(full[3], 10) : null;
      if (Number.isFinite(clockYear2) && (year === null || Math.abs(year - clockYear2) > YEAR_SANITY)) year = clockYear2;
      if (year === null) return "";
      const m = full || partial;
      const dt = parseDateMDY(`${m[1]}/${m[2]}/${year}`);
      return dt ? formatDate(dt) : "";
    }
    function parseDelta(attrs = {}, text = "") {
      const num = (v) => {
        const m = String(v ?? "").match(/[+-]?\d+/);
        return m ? parseInt(m[0], 10) : null;
      };
      let total = 0, found = false;
      for (const [keys, mult] of [[["days", "day", "d"], 1440], [["hours", "hour", "h"], 60], [["minutes", "minute", "min", "mins", "m"], 1]]) {
        const key22 = keys.find((k) => attrs[k] !== void 0);
        const n = key22 ? num(attrs[key22]) : null;
        if (n !== null) {
          total += n * mult;
          found = true;
        }
      }
      if (!found) {
        const body2 = String(text ?? "");
        const dm = body2.match(/(\d+)\s*d(?:ays?)?\b/i), hmm = body2.match(/(\d+)\s*h(?:ours?)?\b/i), mm = body2.match(/(\d+)\s*m(?:in(?:ute)?s?)?\b/i);
        if (!dm && !hmm && !mm) return null;
        total = (dm ? +dm[1] * 1440 : 0) + (hmm ? +hmm[1] * 60 : 0) + (mm ? +mm[1] : 0);
      }
      return Math.max(0, total);
    }
    function formatDuration(minutes) {
      const m = Math.max(0, Math.round(minutes));
      const parts = [];
      if (m >= 1440) parts.push(`${Math.floor(m / 1440)}d`);
      if (m % 1440 >= 60) parts.push(`${Math.floor(m % 1440 / 60)}h`);
      if (m % 60 || !parts.length) parts.push(`${m % 60}m`);
      return parts.join(" ");
    }
    var bool = (v, dflt) => typeof v === "boolean" ? v : dflt;
    function chronoConfig(d) {
      if (!d.chrono || typeof d.chrono !== "object" || Array.isArray(d.chrono)) d.chrono = {};
      const c = d.chrono;
      if (c.clock && !(parseDateMDY(c.clock.date) && parseTimeHM(c.clock.time) !== null)) c.clock = null;
      if (c.clock) c.clock = { date: formatDate(parseDateMDY(c.clock.date)), time: hm(parseTimeHM(c.clock.time)) };
      else c.clock = null;
      c.locked = !!c.locked;
      if (!c.schedules || typeof c.schedules !== "object" || Array.isArray(c.schedules)) c.schedules = {};
      if (!Array.isArray(c.plans)) c.plans = [];
      if (Array.isArray(c.objectives)) {
        const year = c.clock ? parseDateMDY(c.clock.date).getFullYear() : null;
        const status = { completed: "kept", abandoned: "cancelled" };
        for (const o of c.objectives) {
          if (!o || typeof o !== "object" || !String(o.title ?? "").trim()) continue;
          c.plans.push({
            id: o.id,
            title: o.title,
            date: repairDate(o.deadline, year),
            time: "",
            note: [o.description, o.progress].map((v) => String(v ?? "").trim()).filter(Boolean).join(" — "),
            status: status[o.status] || "active",
            created: o.created
          });
        }
      }
      delete c.objectives;
      delete c.objectives_on;
      delete c.inject_objectives;
      c.plans = c.plans.filter((p) => p && typeof p === "object" && String(p.title ?? "").trim());
      for (const p of c.plans) {
        p.id = p.id || genId();
        p.title = String(p.title).trim();
        for (const k of ["date", "time", "note", "created"]) p[k] = String(p[k] ?? "");
        if (!PLAN_STATUSES.includes(p.status)) p.status = "active";
      }
      c.schedules_on = bool(c.schedules_on, true);
      c.schedules_party = bool(c.schedules_party, false);
      c.plans_on = bool(c.plans_on, true);
      c.inject_clock = bool(c.inject_clock, true);
      c.inject_schedules = bool(c.inject_schedules, true);
      c.inject_plans = bool(c.inject_plans, true);
      c.guide = typeof c.guide === "string" ? c.guide : "";
      return c;
    }
    function clockYear(d) {
      const dt = parseDateMDY(d?.chrono?.clock?.date);
      return dt ? dt.getFullYear() : null;
    }
    function setClock(d, date, time) {
      const c = chronoConfig(d);
      const fixed = repairDate(date, null);
      const t = parseTimeHM(time);
      if (!fixed || t === null) return null;
      c.clock = { date: fixed, time: hm(t) };
      return c.clock;
    }
    function advanceClock(d, minutes) {
      const c = chronoConfig(d);
      const mins = Math.max(0, Math.round(Number(minutes) || 0));
      if (!c.clock || !mins) return null;
      const from = { ...c.clock };
      const dt = clockToDate(c.clock);
      dt.setMinutes(dt.getMinutes() + mins);
      c.clock = { date: formatDate(dt), time: formatTime(dt) };
      return { from, to: { ...c.clock }, minutes: mins, dayChanged: from.date !== c.clock.date };
    }
    function parseScheduleLines(text) {
      const out = [];
      for (const line of String(text ?? "").split(/\r?\n|;\s*(?=\d{1,2}(?::\d{2}|\s*[ap]m))/i)) {
        const s = line.replace(/^[\s\-*•]+/, "").trim();
        const m = s.match(/^(\d{1,2}:\d{2}(?:\s*[ap]m\b)?|\d{1,2}\s*[ap]m\b)\s*[-–—:.]?\s*(.+)$/i);
        if (!m) continue;
        const t = parseTimeHM(m[1]);
        if (t === null) continue;
        const activity = m[2].replace(/\s*\(\s*current\s*\)\s*$/i, "").trim();
        if (activity) out.push({ time: hm(t), activity: activity.slice(0, 200) });
      }
      return out.sort((a, b) => parseTimeHM(a.time) - parseTimeHM(b.time)).slice(0, 24);
    }
    function scheduleFor(d, owner, date) {
      const list = d?.chrono?.schedules?.[owner]?.[date];
      return Array.isArray(list) ? list : [];
    }
    function setSchedule(d, owner, date, entries) {
      const c = chronoConfig(d);
      const fixed = repairDate(date, clockYear(d));
      const list = (Array.isArray(entries) ? entries : []).filter((e) => e?.time && e?.activity);
      if (!owner || !fixed || !list.length) return "";
      const same = (a, b) => a.length === b.length && a.every((e, i) => e.time === b[i].time && e.activity === b[i].activity);
      if (same(scheduleFor(d, owner, fixed), list)) return "";
      const days = c.schedules[owner] = c.schedules[owner] || {};
      days[fixed] = list.map((e) => ({ time: String(e.time), activity: String(e.activity) }));
      const keep = new Set([c.clock?.date, fixed].filter(Boolean));
      const newestFirst = Object.keys(days).sort((a, b) => (parseDateMDY(b)?.getTime() ?? 0) - (parseDateMDY(a)?.getTime() ?? 0));
      for (const date2 of newestFirst) if (keep.size < SCHEDULE_DAYS_KEPT) keep.add(date2);
      for (const date2 of newestFirst) if (!keep.has(date2)) delete days[date2];
      return fixed;
    }
    function planWhenFields(d, date, time) {
      const t = parseTimeHM(time);
      return { date: repairDate(date, clockYear(d)), time: t === null ? "" : hm(t) };
    }
    function planStamp(p) {
      const dt = parseDateMDY(p.date);
      if (!dt) return Infinity;
      const t = parseTimeHM(p.time);
      return dt.getTime() + (t ?? 0) * 6e4;
    }
    function activePlans(d) {
      return (d?.chrono?.plans || []).filter((p) => p.status === "active").sort((a, b) => planStamp(a) - planStamp(b));
    }
    function planOverdue(p, clock) {
      const now = clockToDate(clock), dt = parseDateMDY(p?.date);
      if (!now || !dt) return false;
      const t = parseTimeHM(p.time);
      if (t === null) dt.setDate(dt.getDate() + 1);
      else dt.setMinutes(t + PLAN_GRACE_MIN);
      return now.getTime() > dt.getTime();
    }
    function planDaysAway(p, clock) {
      const today = parseDateMDY(clock?.date), dt = parseDateMDY(p?.date);
      return today && dt ? Math.round((dt.getTime() - today.getTime()) / 864e5) : null;
    }
    function findPlan(d, title, { activeOnly = false } = {}) {
      const list = (d?.chrono?.plans || []).filter((p) => !activeOnly || p.status === "active");
      const n = norm2(title);
      if (!n) return null;
      const exact = list.filter((p) => norm2(p.title) === n);
      if (exact.length === 1) return exact[0];
      if (exact.length > 1) return exact.find((p) => p.status === "active") || exact[0];
      const loose = list.filter((p) => norm2(p.title).includes(n) || n.includes(norm2(p.title)));
      return loose.length === 1 ? loose[0] : null;
    }
    function addPlan(d, fields = {}, now = "") {
      const c = chronoConfig(d);
      const title = String(fields.title ?? "").trim().slice(0, 120);
      if (!title) return null;
      const existing = (c.plans || []).find((p) => p.status === "active" && norm2(p.title) === norm2(title));
      if (existing) return { plan: existing, created: false };
      const plan = {
        id: genId(),
        title,
        ...planWhenFields(d, fields.date, fields.time),
        note: String(fields.note ?? "").trim().slice(0, 300),
        status: "active",
        created: String(now || c.clock?.date || "")
      };
      c.plans.push(plan);
      return { plan, created: true };
    }
    function updatePlan(d, title, { date, time, note } = {}) {
      const plan = findPlan(d, title, { activeOnly: true });
      if (!plan) return null;
      let changed = false;
      const when = planWhenFields(d, date, time);
      const n = String(note ?? "").trim().slice(0, 300);
      if (when.date && when.date !== plan.date) {
        plan.date = when.date;
        changed = true;
      }
      if (when.time && when.time !== plan.time) {
        plan.time = when.time;
        changed = true;
      }
      if (n && n !== plan.note) {
        plan.note = n;
        changed = true;
      }
      return changed ? plan : null;
    }
    function resolvePlan(d, titleOrId, outcome) {
      const list = d?.chrono?.plans || [];
      const plan = list.find((p) => p.id === titleOrId) || findPlan(d, titleOrId, { activeOnly: true });
      const word = String(outcome ?? "").toLowerCase().match(/kept|missed|cancel|active/)?.[0] ?? "";
      const next = word.startsWith("cancel") ? "cancelled" : PLAN_STATUSES.includes(word) ? word : "active";
      if (!plan || plan.status === next) return null;
      plan.status = next;
      return plan;
    }
    function planWhenText(p) {
      if (!p?.date) return "";
      const day = weekday({ date: p.date });
      return `${day ? `${day} ` : ""}${p.date}${p.time ? `, ${p.time}` : ""}`;
    }
    function scheduleLine(ownerLabel, date, entries, esc4) {
      if (!entries.length) return `<schedule owner="${esc4(ownerLabel)}" missing="true"/>`;
      return `<schedule owner="${esc4(ownerLabel)}" date="${esc4(date)}">${esc4(entries.map((e) => `${e.time} ${e.activity}`).join("; "))}</schedule>`;
    }
    function chronoStateXml(d, owners, esc4) {
      const c = chronoConfig(d);
      const lines = [];
      if (!c.clock) lines.push(`<chrono clock="unset">`);
      else lines.push(`<chrono clock="${esc4(`${c.clock.date} ${c.clock.time}`)}" day="${weekday(c.clock)}"${c.locked ? ` locked="true"` : ""}>`);
      if (c.clock && c.schedules_on) {
        for (const o of owners) {
          lines.push(scheduleLine(o.name, c.clock.date, scheduleFor(d, o.key, c.clock.date), esc4));
        }
      }
      if (c.plans_on) {
        for (const p of activePlans(d)) {
          const attrs = [`title="${esc4(p.title)}"`];
          if (p.date) attrs.push(`date="${esc4(p.date)}"`, `day="${weekday({ date: p.date })}"`);
          if (p.time) attrs.push(`time="${esc4(p.time)}"`);
          if (planOverdue(p, c.clock)) attrs.push(`overdue="true"`);
          lines.push(`<plan ${attrs.join(" ")}>${esc4(p.note)}</plan>`);
        }
      }
      lines.push("</chrono>");
      return lines.join("\n");
    }
    function nameTag(name, fallback = "character") {
      const t = String(name ?? "").trim().toLowerCase().replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_]/gu, "").replace(/^_+|_+$/g, "");
      if (!t) return fallback;
      return /^\p{N}/u.test(t) ? `_${t}` : t;
    }
    function clockInjectionText(d, esc4) {
      const c = d?.chrono;
      if (!c?.clock || !c.inject_clock) return "";
      return `<clock>${weekday(c.clock)} ${esc4(c.clock.date)}, ${esc4(c.clock.time)}</clock>`;
    }
    function scheduleInjectionLines(d, owners, esc4) {
      const c = d?.chrono;
      if (!c?.clock || !c.schedules_on || !c.inject_schedules) return [];
      return owners.map((o) => ({ o, entries: scheduleFor(d, o.key, c.clock.date) })).filter((x) => x.entries.length).map((x) => {
        const tag = `${nameTag(x.o.name)}_chronogram`;
        return `<${tag}>Schedule for ${esc4(c.clock.date)}: ${esc4(x.entries.map((e) => `${e.time} ${e.activity}`).join("; "))}</${tag}>`;
      });
    }
    function defaultChronoGuide({ clock = true, schedules = true, plans = true } = {}) {
      const guide = [];
      if (clock) guide.push("The current in-fiction date and time are in <clock>; keep the narration consistent with them.");
      if (schedules) {
        guide.push(
          "- Each schedule covers the whole day: work out what each character is doing right now from the time. Someone mid-task isn't instantly free, and {{user}} has a schedule that may pull them away too.",
          "- Schedules are a loose reference, not a script. If an activity runs long, stay in it: don't rush, skip ahead, or have characters bring up later items (like dinner) before the current scene ends. If the narration is mid another scene, ignore the schedule for this beat; the timeline catches up afterward."
        );
      }
      if (plans) guide.push("- <plan> entries are arrangements already made. Honor them when their time comes and let characters remember them; until then, don't bring them up or steer scenes toward them.");
      return guide.join("\n");
    }
    function chronoGuideText(d, parts, user = "the player") {
      const custom = String(d?.chrono?.guide ?? "").trim();
      return (custom || defaultChronoGuide(parts)).replace(/\{\{user\}\}/gi, user);
    }
    function planInjectionLines(d, esc4) {
      const c = d?.chrono;
      if (!c?.plans_on || !c.inject_plans) return [];
      return activePlans(d).filter((p) => {
        const days = planDaysAway(p, c.clock);
        return days === null || days >= 0 && days <= PLAN_INJECT_DAYS;
      }).map((p) => {
        const when = planWhenText(p) || "No set day";
        const note = String(p.note || "").trim();
        return `<plan>${esc4(when)} — ${esc4(p.title)}${note ? ` (${esc4(note)})` : ""}</plan>`;
      });
    }
    init_context();
    function logDebug(...args) {
      try {
        if (extension_settings[extensionName]?.debug_mode) {
          console.log("[Game Manager]", ...args);
        }
      } catch {
      }
    }
    function gmNotify(message, type = "info", timeOut) {
      if (typeof toastr !== "undefined") {
        toastr[type](message, "Game Manager", timeOut ? { timeOut } : void 0);
      } else {
        console.log(`[Game Manager][${type}]`, message);
      }
    }
    var _listeners = /* @__PURE__ */ new Set();
    var _data = null;
    function settings() {
      return extension_settings[extensionName];
    }
    function playerLabel() {
      const custom = String(settings()?.player_label || "").trim();
      if (custom) return custom;
      return String(getContext()?.name1 || "Player");
    }
    function playerNames() {
      return [playerLabel(), getContext()?.name1].filter(Boolean);
    }
    function charLabel(mesName = "") {
      const custom = String(settings()?.char_label || "").trim();
      if (custom) return custom;
      return String(mesName || getContext()?.name2 || "Narrator");
    }
    function _normalizeProgression(c) {
      const p = c.progression && typeof c.progression === "object" && !Array.isArray(c.progression) ? c.progression : {};
      c.progression = {
        level: Math.max(1, Math.trunc(Number(p.level) || 1)),
        exp: Math.max(0, Math.trunc(Number(p.exp) || 0)),
        skill_points: Math.max(0, Math.trunc(Number(p.skill_points) || 0)),
        attr_points: Math.max(0, Math.trunc(Number(p.attr_points) || 0))
      };
    }
    function _normalizeSkillTree(c) {
      const t = c.skillTree && typeof c.skillTree === "object" && !Array.isArray(c.skillTree) ? c.skillTree : {};
      c.skillTree = {
        generated_tiers: Math.max(0, Math.trunc(Number(t.generated_tiers) || 0)),
        nodes: (Array.isArray(t.nodes) ? t.nodes : []).filter((n) => n && typeof n === "object" && n.id)
      };
    }
    function chatStore() {
      const st = getContext();
      if (st?.chatMetadata) {
        st.chatMetadata.game_manager = st.chatMetadata.game_manager || {};
        return st.chatMetadata.game_manager;
      }
      return null;
    }
    var NAME_ALIAS_GROUPS = [
      // HP family — EN + PT spellings.
      ["hp", "health", "hit points", "hitpoints", "life", "vida", "vigor vital", "saude", "vitality", "vitalidade"],
      // Mana family.
      ["mp", "mana", "magic points", "magia", "ether", "eter"],
      // Stamina family.
      ["stamina", "energy", "energia", "vigor", "folego"]
    ];
    function normalizeName(v) {
      return String(v ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    }
    function _byAlias(list, name, aliasesOf = (x) => x.aliases) {
      const n = normalizeName(name);
      if (!n) return null;
      const hits = list.filter((x) => (aliasesOf(x) || []).some((a) => normalizeName(a) === n));
      return hits.length === 1 ? hits[0] : null;
    }
    function cleanAliases(value, ownName = "") {
      const raw = Array.isArray(value) ? value : String(value ?? "").split(/[,;\n]/);
      const seen = /* @__PURE__ */ new Set([normalizeName(ownName)]);
      const out = [];
      for (const a of raw) {
        const t = String(a ?? "").trim().slice(0, 60);
        const n = normalizeName(t);
        if (!n || seen.has(n)) continue;
        seen.add(n);
        out.push(t);
      }
      return out.slice(0, 12);
    }
    function matchName(entries, name) {
      const list = Array.isArray(entries) ? entries : [];
      if (!list.length || name == null || String(name).trim() === "") return null;
      const raw = String(name).trim().toLowerCase();
      let hits = list.filter((e) => String(e?.name ?? "").trim().toLowerCase() === raw);
      const norm3 = normalizeName(raw);
      if (!hits.length && norm3) {
        hits = list.filter((e) => normalizeName(e?.name) === norm3);
      }
      if (!hits.length && norm3 && !norm3.includes(" ")) {
        const initials = (e) => {
          const words = normalizeName(e?.name).split(" ").filter(Boolean);
          return words.length > 1 ? words.map((w) => w[0]).join("") : "";
        };
        hits = list.filter((e) => initials(e) && initials(e) === norm3);
      }
      if (!hits.length && norm3) {
        const group = NAME_ALIAS_GROUPS.find((g) => g.includes(norm3));
        if (group) hits = list.filter((e) => group.includes(normalizeName(e?.name)));
      }
      if (!hits.length && norm3) {
        const words = norm3.split(" ").filter(Boolean);
        if (words.length) {
          hits = list.filter((e) => {
            const cand = normalizeName(e?.name).split(" ").filter(Boolean);
            return words.every((w) => cand.includes(w));
          });
        }
      }
      if (hits.length === 1) {
        if (String(hits[0]?.name ?? "").trim().toLowerCase() !== raw) {
          logDebug(`matchName: fuzzy match '${name}' -> '${hits[0].name}'`);
        }
        return hits[0];
      }
      if (hits.length > 1) logDebug(`matchName: ambiguous match for '${name}' (${hits.length} candidates) — skipped`);
      return null;
    }
    var stateManager = {
      // ---------- lifecycle ----------
      getData() {
        if (_data) return _data;
        if (!settings().data || typeof settings().data !== "object") settings().data = {};
        return settings().data;
      },
      init() {
        this.loadForChat({ migrate: true });
      },
      // Loads (or seeds) the state for the currently open chat. Called on startup
      // and on CHAT_CHANGED so each chat carries its own party/resources/custom.
      loadForChat({ migrate = false } = {}) {
        const store22 = chatStore();
        const s = settings();
        _data = null;
        if (store22) {
          if (store22.data && typeof store22.data === "object") {
            _data = store22.data;
          } else if (migrate && s.data) {
            _data = s.data;
            delete s.data;
            saveSettingsDebounced();
            logDebug("migrated global game state into current chat");
          } else {
            _data = {};
          }
        } else {
          if (!s.data || typeof s.data !== "object") s.data = {};
          _data = s.data;
        }
        this._normalize();
        this.persist();
        this.emitChange("chat_loaded");
      },
      _normalize() {
        const d = this.getData();
        if (!Array.isArray(d.characters)) d.characters = [];
        if (!Array.isArray(d.enemies)) d.enemies = [];
        if (!Array.isArray(d.enemyArchive)) d.enemyArchive = [];
        if (!Array.isArray(d.sharedResources)) d.sharedResources = [];
        if (!Array.isArray(d.roster)) d.roster = [];
        if (!Array.isArray(d.custom)) d.custom = [];
        if (!Array.isArray(d.warnings)) d.warnings = [];
        if (!Array.isArray(d.threads)) d.threads = [];
        if (!d.scenario || typeof d.scenario !== "object") d.scenario = { text: "", inject: false };
        if (d.progression !== null && (typeof d.progression !== "object" || Array.isArray(d.progression))) {
          delete d.progression;
        }
        for (const c of d.characters) {
          c.id = c.id || genId();
          c.name = c.name || "Unnamed";
          for (const key22 of CHARACTER_CONTAINERS) {
            if (!Array.isArray(c[key22])) c[key22] = [];
          }
          _normalizeProgression(c);
          _normalizeSkillTree(c);
          if (!c.state || !CHARACTER_STATES[c.state.mode]) delete c.state;
          if (Array.isArray(c.custom) && c.custom.length) {
            d.custom.push(...c.custom);
          }
          delete c.custom;
        }
        for (const c of [...d.enemies, ...d.enemyArchive]) {
          c.id = c.id || genId();
          c.name = c.name || "Unnamed";
          for (const key22 of CHARACTER_CONTAINERS) {
            if (!Array.isArray(c[key22])) c[key22] = [];
          }
          _normalizeProgression(c);
        }
        for (const r of d.roster) {
          if (!r.sheet || typeof r.sheet !== "object") continue;
          r.sheet.id = r.sheet.id || genId();
          r.sheet.name = r.name;
          for (const key22 of CHARACTER_CONTAINERS) {
            if (!Array.isArray(r.sheet[key22])) r.sheet[key22] = [];
          }
          _normalizeProgression(r.sheet);
        }
        bondConfig(d);
        for (const c of bondSheets(d)) if (c.bond) ensureBond(c, d, false);
        chronoConfig(d);
        if (!d.characters.some((c) => c.id === d.activeCharacterId)) {
          d.activeCharacterId = d.characters[0]?.id ?? null;
        }
      },
      persist() {
        const store22 = chatStore();
        if (store22) {
          store22.data = _data;
          try {
            const st = getContext();
            if (typeof st.saveMetadataDebounced === "function") st.saveMetadataDebounced();
            else st.saveMetadata();
          } catch (e) {
            console.error("[Game Manager] saveMetadata failed:", e);
          }
        } else {
          settings().data = _data;
          saveSettingsDebounced();
        }
      },
      // Whole-state rollback (used by the snapshot system).
      replaceData(newState) {
        _data = structuredClone(newState || {});
        this._normalize();
        this.persist();
        this.emitChange("restore");
      },
      emitChange(reason = "change") {
        this.persist();
        logDebug("state changed:", reason);
        for (const cb of _listeners) {
          try {
            cb(reason);
          } catch (e) {
            console.error("[Game Manager] listener error", e);
          }
        }
      },
      onChange(cb) {
        _listeners.add(cb);
        return () => _listeners.delete(cb);
      },
      // ---------- characters ----------
      getCharacters() {
        return this.getData().characters;
      },
      getCharacter(idOrName) {
        const list = this.getCharacters();
        const needle = String(idOrName ?? "").toLowerCase();
        return list.find((c) => c.id === idOrName) || list.find((c) => c.name.toLowerCase() === needle) || _byAlias(list, idOrName) || null;
      },
      // "Also known as": other names the story uses for a character (titles,
      // nicknames). Presence checks and LLM name lookups accept them; the
      // tracked name stays the one tool tags must report.
      setAliases(id, aliases) {
        const c = this.getSheet(id);
        if (!c) return false;
        const list = cleanAliases(aliases, c.name);
        if (list.length) c.aliases = list;
        else delete c.aliases;
        this.emitChange("aliases");
        return true;
      },
      getActiveCharacter() {
        return this.getCharacters().find((c) => c.id === this.getData().activeCharacterId) || null;
      },
      setActiveCharacter(id) {
        const d = this.getData();
        if (d.activeCharacterId !== id) {
          d.activeCharacterId = id;
          this.emitChange("select_character");
        }
      },
      // link: follow the chat's standard card (core/cardTemplates.js). Defaults
      // to on whenever the chat has a card; conversions pass false.
      addCharacter(name, templateEntries = null, { link = true } = {}) {
        const d = this.getData();
        const char = { id: genId(), name };
        for (const key22 of CHARACTER_CONTAINERS) char[key22] = [];
        if (templateEntries) {
          for (const key22 of CHARACTER_CONTAINERS) {
            char[key22] = (templateEntries[key22] || []).map((e) => structuredClone(e));
          }
        }
        const tpl = getTemplate(d);
        if (link && tpl) {
          char.template_link = true;
          conformSheet(char, tpl);
        }
        d.characters.push(char);
        d.activeCharacterId = char.id;
        this.emitChange("add_character");
        return char;
      },
      removeCharacter(id) {
        const d = this.getData();
        d.characters = d.characters.filter((c) => c.id !== id);
        if (d.activeCharacterId === id) {
          d.activeCharacterId = d.characters[0]?.id ?? null;
        }
        this.emitChange("remove_character");
      },
      // Renames a character wherever it lives (party sheet, enemy sheet or a
      // roster entry) — a name-only change, everything else survives. The
      // single rename entry point, usable from the UI and future agent calls;
      // the first argument resolves by id OR current name.
      renameCharacter(id, name) {
        if (!name) return false;
        const c = this.getCharacter(id) || this.getEnemy(id);
        const r = c ? null : this._findRoster(id);
        if (!c && !r) return false;
        if (c) c.name = name;
        else {
          r.name = name;
          if (r.sheet) r.sheet.name = name;
        }
        this.emitChange("rename_character");
        return true;
      },
      // Custom portrait bytes stay in Spindle user storage. The sheet carries the file ID.
      setCharacterAvatarFile(id, file) {
        const c = this.getSheet(id);
        if (!c || !file) return;
        c.avatarFile = file;
        this.emitChange("set_avatar");
      },
      clearCharacterAvatarFile(id) {
        const c = this.getSheet(id);
        if (!c || !c.avatarFile) return;
        delete c.avatarFile;
        this.emitChange("clear_avatar");
      },
      // Vertical crop of the party-row banner, as a background-position-y
      // percentage. null clears it back to the CSS default.
      setCharacterBannerY(id, y) {
        const c = this.getSheet(id);
        if (!c) return;
        if (y == null) delete c.bannerY;
        else c.bannerY = Math.max(0, Math.min(100, Math.round(y)));
        this.emitChange("set_banner_y");
      },
      // ---------- per-character entries ----------
      addEntry(characterId, type, overrides = {}) {
        const char = this.getSheet(characterId);
        if (!char) return null;
        const entry = defaultEntry(type, overrides);
        char[GM_SCHEMA[type].container].push(entry);
        this.emitChange("add_entry");
        return entry;
      },
      updateEntry(characterId, type, entryId, patch) {
        const char = this.getSheet(characterId);
        if (!char) return;
        const entry = char[GM_SCHEMA[type].container].find((e) => e.id === entryId);
        if (!entry) return;
        Object.assign(entry, patch);
        if (type === "resource") this._clampResource(char, entry);
        this.emitChange("update_entry");
      },
      removeEntry(characterId, type, entryId) {
        const char = this.getSheet(characterId);
        if (!char) return;
        const container = char[GM_SCHEMA[type].container];
        const idx = container.findIndex((e) => e.id === entryId);
        if (idx !== -1) {
          container.splice(idx, 1);
          this.emitChange("remove_entry");
        }
      },
      // ---------- party-level roster (lightweight allies, not fully tracked) ----------
      // Gacha-style scenarios can have DOZENS of allies; only the ones the user
      // promotes become full party sheets. Roster entries are never injected
      // and never rolled for.
      addRosterEntry(overrides = {}) {
        const entry = defaultEntry("roster", overrides);
        this.getData().roster.push(entry);
        this.emitChange("add_roster");
        return entry;
      },
      updateRosterEntry(id, patch) {
        const entry = this.getData().roster.find((x) => x.id === id);
        if (entry) {
          Object.assign(entry, patch);
          this.emitChange("update_roster");
        }
      },
      removeRosterEntry(id) {
        const d = this.getData();
        d.roster = d.roster.filter((x) => x.id !== id);
        this.emitChange("remove_roster");
      },
      // Demotes a party character to the roster, KEEPING their full sheet so a
      // later promotion inherits the last state (mission-based party swaps:
      // mission -> demote -> weeks later -> promote -> same HP, items, skills).
      // The WHOLE character is kept (progression, skill tree, state, avatar,
      // pin), not only the containers: rotation benches and recalls characters
      // automatically, and a round trip must lose nothing.
      demoteCharacter(characterId) {
        const entry = this._bench(characterId);
        if (entry) this.emitChange("demote_character");
        return entry;
      },
      _bench(characterId) {
        const d = this.getData();
        const char = d.characters.find((c) => c.id === characterId);
        if (!char) return null;
        d.characters = d.characters.filter((c) => c.id !== characterId);
        if (d.activeCharacterId === characterId) {
          d.activeCharacterId = d.characters[0]?.id ?? null;
        }
        const entry = defaultEntry("roster", { name: char.name, note: "" });
        entry.sheet = structuredClone(char);
        if (char.template_link) entry.template_link = true;
        d.roster.push(entry);
        return entry;
      },
      // Promotes a roster ally to a fully tracked party character. Restores the
      // saved sheet when the ally was demoted from the party before; fresh
      // wizard/roster allies start with an empty sheet. `select` makes them the
      // active character (manual promotes; rotation leaves the selection alone).
      promoteRosterEntry(id, { select = true } = {}) {
        const d = this.getData();
        const entry = d.roster.find((x) => x.id === id);
        if (!entry) return null;
        if (!entry.sheet) {
          d.roster = d.roster.filter((x) => x.id !== id);
          const char2 = this.addCharacter(entry.name, null);
          if (entry.needs_build) {
            char2.needs_build = true;
            char2.buildNote = String(entry.note || "");
          }
          return char2;
        }
        const char = this._unbench(id, select);
        this.emitChange("promote_roster");
        return char;
      },
      _unbench(id, select) {
        const d = this.getData();
        const entry = d.roster.find((x) => x.id === id);
        if (!entry?.sheet) return null;
        d.roster = d.roster.filter((x) => x.id !== id);
        const char = structuredClone(entry.sheet);
        char.name = entry.name;
        if (!char.id || d.characters.some((c) => c.id === char.id)) char.id = genId();
        for (const key22 of CHARACTER_CONTAINERS) {
          if (!Array.isArray(char[key22])) char[key22] = [];
        }
        _normalizeProgression(char);
        _normalizeSkillTree(char);
        if (entry.template_link) char.template_link = true;
        else delete char.template_link;
        this._conformLinked(char);
        d.characters.push(char);
        if (select || !d.activeCharacterId) d.activeCharacterId = char.id;
        return char;
      },
      // Roster rotation (core/rosterRotation.js plan from the tracker's
      // <scene_cast>): one change for the whole batch. Returns { out: [names], in: [names] }.
      applyRotation(plan) {
        const names = { out: [], in: [] };
        for (const id of plan.out || []) {
          const entry = this._bench(id);
          if (entry) {
            entry.rotated = true;
            names.out.push(entry.name);
          }
        }
        for (const id of plan.in || []) {
          const char = this._unbench(id, false);
          if (char) names.in.push(char.name);
        }
        if (names.out.length || names.in.length) this.emitChange("roster_rotation");
        return names;
      },
      // Pinned characters never rotate out of the party.
      setPinned(id, pinned) {
        const char = this.getCharacter(id);
        if (!char) return;
        if (pinned) char.pinned = true;
        else delete char.pinned;
        this.emitChange("pin_character");
      },
      // ---------- bonds (core/bonds.js) ----------
      // Characters (party or benched) that carry a bond: everyone but the
      // player's own character.
      bondHolders(playerNames2 = []) {
        return bondSheets(this.getData()).filter((c) => !isPlayerSheet(c, playerNames2));
      },
      setBondDefs(defs) {
        setBondDefs(this.getData(), defs);
        this.emitChange("bond_defs");
      },
      setBondOptions({ inject, step, settle, notes, placement, reattach, thresholds: thresholds2 } = {}) {
        const cfg = bondConfig(this.getData());
        if (inject !== void 0) cfg.inject = !!inject;
        if (notes !== void 0) cfg.notes = String(notes ?? "").trim();
        if (placement !== void 0) cfg.placement = placement;
        if (step !== void 0) cfg.step = step;
        if (settle !== void 0) cfg.settle = settle;
        if (reattach !== void 0) cfg.reattach = reattach;
        if (thresholds2 !== void 0) cfg.thresholds = { ...cfg.thresholds, ...thresholds2 };
        bondConfig(this.getData());
        this.emitChange("bond_options");
      },
      // Start of a post-pass: every holder gets a bond (bars at their start
      // values) and statuses past the settle window settle. Returns
      // [{ name, settled: [statusNames] }] for the notifications.
      tickBonds(now, playerNames2 = []) {
        const d = this.getData();
        if (!bondConfig(d).defs.length) return [];
        const out = [];
        for (const c of this.bondHolders(playerNames2)) {
          ensureBond(c, d);
          const settled = settleBondStatuses(d, c, now);
          if (settled.length) out.push({ id: c.id, name: c.name, settled });
        }
        this.emitChange("bond_tick");
        return out;
      },
      setBondLabel(id, label) {
        const c = this.getSheet(id);
        if (!c || !bondConfig(this.getData()).defs.length) return false;
        const text = String(label ?? "").trim().slice(0, 160);
        const bond = ensureBond(c, this.getData());
        if (bond.label === text) return false;
        bond.label = text;
        this.emitChange("bond_label");
        return true;
      },
      // Returns setBondStatus' result ({ action, status, shifts }) or null.
      applyBondStatus(id, fields, now) {
        const c = this.getSheet(id);
        if (!c) return null;
        const res = setBondStatus(this.getData(), c, fields, now);
        if (res) this.emitChange("bond_status");
        return res;
      },
      endBondStatus(id, name, now) {
        const c = this.getSheet(id);
        if (!c) return null;
        const res = endBondStatus(this.getData(), c, name, now);
        if (res) this.emitChange("bond_end");
        return res;
      },
      // Manual bar edit (sheet, edit mode).
      setBondValue(id, defId, value) {
        const c = this.getSheet(id);
        if (!c) return;
        const bond = ensureBond(c, this.getData());
        if (!(defId in bond.values)) return;
        bond.values[defId] = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
        this.emitChange("bond_value");
      },
      // The tracker's <bond_stage> (gated up, free down). Returns
      // { from, to } or { rejected }.
      applyBondStage(id, to, now) {
        const c = this.getSheet(id);
        if (!c) return { rejected: "no sheet" };
        const res = setBondStage(this.getData(), c, to, now);
        if (!res.rejected) this.emitChange("bond_stage");
        return res;
      },
      // Manual stage pick (sheet, edit mode): the user is the GM, no gate.
      setBondStageManual(id, to) {
        const c = this.getSheet(id);
        const key22 = matchStage(to);
        if (!c || !key22 || !bondConfig(this.getData()).defs.length) return;
        const bond = ensureBond(c, this.getData());
        if (stageOf(c) === key22) return;
        bond.stage = key22;
        bond.graduated = false;
        this.emitChange("bond_stage");
      },
      setBondGraduated(id, on) {
        const c = this.getSheet(id);
        if (!c?.bond) return;
        c.bond.graduated = !!on;
        this.emitChange("bond_stage");
      },
      // After the tracker's tags: demotions, the negative side, graduation.
      // Returns [{ id, name, from?, to?, graduated? }] for the notifications.
      reviewBondStages(now, playerNames2 = []) {
        const d = this.getData();
        if (!bondConfig(d).defs.length) return [];
        const out = [];
        for (const c of this.bondHolders(playerNames2)) {
          if (!c.bond) continue;
          const res = reviewBondStage(d, c, now);
          if (res) out.push({ id: c.id, name: c.name, ...res });
        }
        if (out.length) this.emitChange("bond_review");
        return out;
      },
      // Records which message last carried each character's bond line.
      markBondsAttached(ids, now) {
        for (const id of ids) {
          const c = this.getSheet(id);
          if (c?.bond) c.bond.attachedAt = now;
        }
        if (ids.length) this.persist();
      },
      // ---------- chronogram (core/chrono.js) ----------
      // Schedule owners = the present cast: the player first, then living party
      // characters (benched ones are off-screen; their days wait until they
      // return) plus `extra` sheets (benched characters present in the exchange).
      // Player only unless the chat opted into party schedules.
      chronoOwners(playerNames2 = [], extra = []) {
        const owners = [{ key: PLAYER_OWNER, name: playerLabel() }];
        if (!chronoConfig(this.getData()).schedules_party) return owners;
        for (const c of [...this.getData().characters || [], ...extra]) {
          if (!c || c.state?.mode === "dead" || isPlayerSheet(c, playerNames2)) continue;
          if (owners.some((o) => o.key === c.id)) continue;
          owners.push({ key: c.id, name: c.name });
        }
        return owners;
      },
      // LLM owner name -> "player" | party/roster sheet id | null (untracked).
      resolveChronoOwner(name, playerNames2 = []) {
        const n = String(name ?? "").trim();
        if (!n || /^(?:\{\{user\}\}|user|you|player)$/i.test(n)) return PLAYER_OWNER;
        if (playerNames2.some((p) => String(p).toLowerCase() === n.toLowerCase())) return PLAYER_OWNER;
        const sheet = this.getCharacter(n) || this._findRoster(n)?.sheet;
        if (!sheet) return null;
        return isPlayerSheet(sheet, playerNames2) ? PLAYER_OWNER : sheet.id;
      },
      setChronoOptions(patch = {}) {
        const c = chronoConfig(this.getData());
        for (const k of ["locked", "schedules_on", "schedules_party", "plans_on", "inject_clock", "inject_schedules", "inject_plans"]) {
          if (patch[k] !== void 0) c[k] = !!patch[k];
        }
        this.emitChange("chrono_options");
      },
      // Story-facing guidance of the <chronogram> block ("" = built-in).
      setChronoGuide(text) {
        chronoConfig(this.getData()).guide = String(text ?? "").trim();
        this.emitChange("chrono_options");
      },
      // Absolute set (anchor or manual). opts.silent = the user's own edit.
      setClock(date, time, opts = {}) {
        const res = setClock(this.getData(), date, time);
        if (res) this.emitChange("chrono_clock");
        return res;
      },
      // Elapsed time (tracker deltas, manual nudges). Ignored while locked.
      advanceClock(minutes, opts = {}) {
        const d = this.getData();
        if (chronoConfig(d).locked && !opts.force) return null;
        const res = advanceClock(d, minutes);
        if (res) this.emitChange("chrono_clock");
        return res;
      },
      setSchedule(owner, date, entries) {
        const res = setSchedule(this.getData(), owner, date, entries);
        if (res) this.emitChange("chrono_schedule");
        return res;
      },
      clearSchedule(owner, date) {
        const days = chronoConfig(this.getData()).schedules[owner];
        if (!days?.[date]) return;
        delete days[date];
        if (!Object.keys(days).length) delete chronoConfig(this.getData()).schedules[owner];
        this.emitChange("chrono_schedule");
      },
      // Returns { plan, created } or null.
      addPlan(fields, opts = {}) {
        const res = addPlan(this.getData(), fields);
        if (res?.created) this.emitChange("chrono_plan");
        return res;
      },
      updatePlan(title, fields, opts = {}) {
        const res = updatePlan(this.getData(), title, fields);
        if (res) this.emitChange("chrono_plan");
        return res;
      },
      // outcome: kept | missed | cancelled | active.
      resolvePlan(titleOrId, outcome, opts = {}) {
        const res = resolvePlan(this.getData(), titleOrId, outcome);
        if (res) this.emitChange("chrono_plan");
        return res;
      },
      // Manual edit (Time tab, edit mode). Unlike the tracker's update, an
      // empty date/time clears it (the plan becomes undated / untimed).
      editPlan(id, patch = {}) {
        const d = this.getData();
        const p = chronoConfig(d).plans.find((x) => x.id === id);
        if (!p) return;
        if (patch.title !== void 0) p.title = String(patch.title).trim() || "Untitled";
        if (patch.note !== void 0) p.note = String(patch.note).trim();
        if (patch.date !== void 0) p.date = repairDate(patch.date, clockYear(d));
        if (patch.time !== void 0) {
          const t = parseTimeHM(patch.time);
          p.time = t === null ? "" : `${pad2(Math.floor(t / 60))}:${pad2(t % 60)}`;
        }
        this.emitChange("chrono_plan");
      },
      removePlan(id) {
        const c = chronoConfig(this.getData());
        const before = c.plans.length;
        c.plans = c.plans.filter((p) => p.id !== id);
        if (c.plans.length !== before) this.emitChange("chrono_plan");
      },
      // Roster entry by entry id, its sheet's id, or name.
      _findRoster(idOrName) {
        const needle = String(idOrName ?? "").toLowerCase();
        const roster = this.getData().roster;
        return roster.find((r) => r.id === idOrName || r.sheet && r.sheet.id === idOrName) || roster.find((r) => String(r.name).toLowerCase() === needle) || _byAlias(roster, idOrName, (r) => r.sheet?.aliases) || null;
      },
      // Overrides a character's (party or enemy) containers with the given
      // proposal-shaped sheet (fresh entry ids) and clears the needs-build
      // flag — the Setup Wizard auto build path AND the sheet Refine flow
      // (Character Creator override mode). Only containers change; the
      // progression track, skill tree, state and avatar all survive.
      applyCharacterSheet(id, sheet) {
        const char = this.getSheet(id);
        if (!char) return null;
        for (const key22 of CHARACTER_CONTAINERS) {
          char[key22] = (sheet?.[key22] || []).map((e) => ({ ...structuredClone(e), id: genId() }));
        }
        this._conformLinked(char);
        delete char.needs_build;
        delete char.buildNote;
        this.emitChange("apply_character_sheet");
        return char;
      },
      // Non-destructive sheet update: proposal entries are MERGED into the
      // existing containers — same-name entries are edited in place (keeping
      // their ids and live fields like cooldown_left), new ones are appended,
      // and NOTHING is ever removed. The sheet Refine flow uses this so an
      // LLM pass can only add or edit, never destroy.
      mergeCharacterSheet(id, sheet) {
        const char = this.getSheet(id);
        if (!char) return null;
        for (const key22 of CHARACTER_CONTAINERS) {
          const current = Array.isArray(char[key22]) ? char[key22] : char[key22] = [];
          for (const raw of sheet?.[key22] || []) {
            const entry = structuredClone(raw);
            const name = String(entry.name || "").toLowerCase();
            const existing = name ? current.find((e) => String(e.name || "").toLowerCase() === name) : null;
            if (existing) {
              const live = { id: existing.id };
              if (existing.cooldown_left !== void 0) live.cooldown_left = existing.cooldown_left;
              Object.assign(existing, entry, live);
            } else {
              entry.id = genId();
              current.push(entry);
            }
          }
        }
        this._conformLinked(char);
        delete char.needs_build;
        delete char.buildNote;
        this.emitChange("merge_character_sheet");
        return char;
      },
      // A (re)built sheet that follows the card gets every card field back —
      // linked party sheets, and enemies when the chat's card covers them.
      _conformLinked(char) {
        const d = this.getData();
        if (followsCard(d, char)) conformSheet(char, getTemplate(d));
      },
      // Links / unlinks a party character to the chat's standard card.
      setTemplateLink(id, linked) {
        const char = this.getCharacter(id);
        if (!char) return null;
        if (linked) {
          char.template_link = true;
          this._conformLinked(char);
        } else {
          delete char.template_link;
        }
        this.emitChange("template_link");
        return char;
      },
      // ---------- character states (death, knockout, ...) ----------
      // One generic state slot per character: { mode, reason }. Modes live in
      // CHARACTER_STATES (core/constants.js) — a new incapacitation state is a
      // registry entry, not a new flag threaded through every subsystem. The
      // LLM reports states via <deaths>/<knockouts>; llm_clearable modes are
      // also cleared by the LLM (<ko_clear>), others only by the user.
      getStateOf(idOrName) {
        const c = this.getCharacter(idOrName);
        return c?.state || null;
      },
      isDead(idOrName) {
        return this.getStateOf(idOrName)?.mode === "dead";
      },
      setState(idOrName, mode, reason = "") {
        const c = this.getCharacter(idOrName);
        if (!c || !CHARACTER_STATES[mode] || c.state) return null;
        c.state = { mode, reason: String(reason || "").slice(0, 160) };
        if (mode === "dead") {
          for (const skill of c.skills || []) skill.cooldown_left = 0;
        }
        this.emitChange("char_state");
        return c;
      },
      clearState(idOrName) {
        const c = this.getCharacter(idOrName);
        if (!c || !c.state) return null;
        c.state = null;
        this.emitChange("char_state_clear");
        return c;
      },
      // ---------- enemies (context-based, AI-managed) ----------
      // Enemies are full sheets like party characters, but their lifecycle is
      // driven by the scene: the AI adds/updates them via tool tags and removes
      // them when they become irrelevant (defeated, fled, scene moved on).
      // Removal ARCHIVES the sheet instead of deleting it, so a later
      // reappearance (recurring rival, respawning boss) inherits the last state.
      getEnemies() {
        return this.getData().enemies;
      },
      getEnemy(idOrName) {
        const list = this.getEnemies();
        const needle = String(idOrName ?? "").toLowerCase();
        return list.find((c) => c.id === idOrName) || list.find((c) => c.name.toLowerCase() === needle) || _byAlias(list, idOrName) || null;
      },
      // Resolves any sheet holder (party character, enemy, or a benched roster
      // sheet) by id or name — used by the entry helpers and tool-tag scoping,
      // so the post-pass can update benched characters present in the scene.
      getSheet(idOrName) {
        const live = this.getCharacter(idOrName) || this.getEnemy(idOrName);
        if (live) return live;
        const r = this._findRoster(idOrName);
        if (!r?.sheet) return null;
        r.sheet.id = r.sheet.id || genId();
        r.sheet.name = r.name;
        return r.sheet;
      },
      // Creates an enemy, or restores its archived sheet when an enemy with the
      // same name reappears.
      addEnemy(name, templateEntries = null) {
        const d = this.getData();
        const needle = String(name ?? "").toLowerCase();
        const archivedIdx = d.enemyArchive.findIndex((e) => String(e.name).toLowerCase() === needle);
        if (archivedIdx !== -1) {
          const enemy2 = d.enemyArchive.splice(archivedIdx, 1)[0];
          d.enemies.push(enemy2);
          this._conformLinked(enemy2);
          this.emitChange("restore_enemy");
          return enemy2;
        }
        const enemy = { id: genId(), name };
        for (const key22 of CHARACTER_CONTAINERS) enemy[key22] = [];
        if (templateEntries) {
          for (const key22 of CHARACTER_CONTAINERS) {
            enemy[key22] = (templateEntries[key22] || []).map((e) => structuredClone(e));
          }
        }
        d.enemies.push(enemy);
        this._conformLinked(enemy);
        this.emitChange("add_enemy");
        return enemy;
      },
      // Removes an enemy from the active scene — archived, never deleted.
      removeEnemy(id) {
        const d = this.getData();
        const enemy = d.enemies.find((c) => c.id === id);
        if (!enemy) return null;
        d.enemies = d.enemies.filter((c) => c.id !== id);
        d.enemyArchive = d.enemyArchive.filter((e) => e.id !== id);
        d.enemyArchive.push(enemy);
        this.emitChange("remove_enemy");
        return enemy;
      },
      // Manually restores an archived enemy to the active scene (edit mode).
      restoreEnemy(id) {
        const d = this.getData();
        const entry = d.enemyArchive.find((e) => e.id === id);
        if (!entry) return null;
        d.enemyArchive = d.enemyArchive.filter((e) => e.id !== id);
        d.enemies.push(entry);
        this.emitChange("restore_enemy");
        return entry;
      },
      // Hard-deletes an archived enemy (edit mode only).
      purgeEnemy(id) {
        const d = this.getData();
        d.enemyArchive = d.enemyArchive.filter((e) => e.id !== id);
        this.emitChange("purge_enemy");
      },
      // ---------- conversions (full sheet preserved in every direction) ----------
      // Move the actual sheet. Reconstructing just its containers loses the level,
      // skill tree, bond, portrait, aliases and references to the sheet ID.
      _moveSheet(sheet, side) {
        const d = this.getData();
        if (!sheet.id || [...d.characters, ...d.enemies].some((c) => c.id === sheet.id)) sheet.id = genId();
        for (const key22 of CHARACTER_CONTAINERS) {
          if (!Array.isArray(sheet[key22])) sheet[key22] = [];
        }
        _normalizeProgression(sheet);
        if (side === "party") {
          _normalizeSkillTree(sheet);
          d.characters.push(sheet);
          d.activeCharacterId = sheet.id;
        } else {
          d.enemies.push(sheet);
        }
        this._conformLinked(sheet);
        return sheet;
      },
      rosterToEnemy(id) {
        const d = this.getData();
        const entry = d.roster.find((x) => x.id === id);
        if (!entry) return null;
        d.roster = d.roster.filter((x) => x.id !== id);
        if (!entry.sheet) return this.addEnemy(entry.name);
        const sheet = entry.sheet;
        sheet.name = entry.name;
        if (entry.template_link) sheet.template_link = true;
        this._moveSheet(sheet, "enemy");
        this.emitChange("roster_to_enemy");
        return sheet;
      },
      enemyToCharacter(id) {
        const d = this.getData();
        const enemy = d.enemies.find((c) => c.id === id);
        if (!enemy) return null;
        d.enemies = d.enemies.filter((c) => c.id !== id);
        this._moveSheet(enemy, "party");
        this.emitChange("add_character");
        return enemy;
      },
      characterToEnemy(id) {
        const d = this.getData();
        const char = d.characters.find((c) => c.id === id);
        if (!char) return null;
        d.characters = d.characters.filter((c) => c.id !== id);
        if (d.activeCharacterId === id) d.activeCharacterId = d.characters[0]?.id ?? null;
        this._moveSheet(char, "enemy");
        this.emitChange("character_to_enemy");
        return char;
      },
      enemyToRoster(id) {
        const d = this.getData();
        const enemy = d.enemies.find((c) => c.id === id);
        if (!enemy) return null;
        d.enemies = d.enemies.filter((c) => c.id !== id);
        const entry = defaultEntry("roster", { name: enemy.name, note: "" });
        entry.sheet = structuredClone(enemy);
        if (enemy.template_link) entry.template_link = true;
        d.roster.push(entry);
        this.emitChange("enemy_to_roster");
        return entry;
      },
      // ---------- party-level shared resources ----------
      addSharedEntry(overrides = {}) {
        const entry = defaultEntry("shared", overrides);
        this.getData().sharedResources.push(entry);
        this.emitChange("add_shared");
        return entry;
      },
      updateSharedEntry(id, patch) {
        const entry = this.getData().sharedResources.find((x) => x.id === id);
        if (entry) {
          Object.assign(entry, patch);
          this.emitChange("update_shared");
        }
      },
      removeSharedEntry(id) {
        const d = this.getData();
        d.sharedResources = d.sharedResources.filter((x) => x.id !== id);
        this.emitChange("remove_shared");
      },
      // ---------- AI-facing mutation helpers (used by the tool-tag parser) ----------
      _clampResource(char, entry) {
        const min = Number.isFinite(+entry.min) ? +entry.min : 0;
        const max = resolveResourceMax(char, entry);
        let v = Number.isFinite(+entry.value) ? +entry.value : min;
        entry.value = Math.min(max, Math.max(min, v));
        entry.min = min;
      },
      // Change a resource/attribute by delta or to an absolute value. Matches by name (case-insensitive).
      applyDelta(characterId, type, name, { delta, value } = {}) {
        const char = this.getSheet(characterId);
        if (!char) return false;
        const entry = matchName(char[GM_SCHEMA[type].container], name);
        if (!entry) {
          logDebug(`applyDelta: '${name}' not found on '${char.name}'`);
          return false;
        }
        if (delta !== void 0 && delta !== null && delta !== "") {
          entry.value = (Number(entry.value) || 0) + Number(delta) || 0;
        } else if (value !== void 0 && value !== null && value !== "") {
          entry.value = Number(value) || 0;
        }
        if (type === "resource") this._clampResource(char, entry);
        this.emitChange("apply_delta");
        return true;
      },
      // Change a party-wide shared resource by delta or to an absolute value.
      // Matches by name (case-insensitive); spending below zero clamps to 0.
      applySharedDelta(name, { delta, value } = {}) {
        const d = this.getData();
        const entry = matchName(d.sharedResources || [], name);
        if (!entry) {
          logDebug(`applySharedDelta: shared resource '${name}' not found`);
          return false;
        }
        if (delta !== void 0 && delta !== null && delta !== "") {
          entry.qty = Math.max(0, (Number(entry.qty) || 0) + Number(delta));
        } else if (value !== void 0 && value !== null && value !== "") {
          entry.qty = Math.max(0, Number(value) || 0);
        }
        this.emitChange("apply_shared_delta");
        return true;
      },
      addItem(characterId, { name, qty = 1, description = "" } = {}) {
        const char = this.getSheet(characterId);
        if (!char || !name) return false;
        const needle = String(name).toLowerCase();
        const existing = char.inventory.find((e) => String(e.name).toLowerCase() === needle);
        if (existing) {
          existing.qty = (Number(existing.qty) || 0) + (Number(qty) || 0);
        } else {
          char.inventory.push(defaultEntry("item", { name, qty: Number(qty) || 1, description }));
        }
        this.emitChange("add_item");
        return true;
      },
      removeItem(characterId, name, qty = null) {
        const char = this.getSheet(characterId);
        if (!char || !name) return false;
        const entry = matchName(char.inventory, name);
        if (!entry) return false;
        if (qty === null || qty === void 0 || qty === "") {
          char.inventory = char.inventory.filter((e) => e !== entry);
        } else {
          entry.qty = (Number(entry.qty) || 0) - (Number(qty) || 0);
          if (entry.qty <= 0) char.inventory = char.inventory.filter((e) => e !== entry);
        }
        this.emitChange("remove_item");
        return true;
      },
      // ---------- party-level custom features (AI-managed) ----------
      addCustomEntry(overrides = {}) {
        const entry = defaultEntry("custom", overrides);
        this.getData().custom.push(entry);
        this.emitChange("add_custom");
        return entry;
      },
      updateCustomEntry(id, patch) {
        const entry = this.getData().custom.find((x) => x.id === id);
        if (entry) {
          Object.assign(entry, patch);
          this.emitChange("update_custom");
        }
      },
      removeCustomEntry(id) {
        const d = this.getData();
        d.custom = d.custom.filter((x) => x.id !== id);
        this.emitChange("remove_custom");
      },
      // AI-facing: create/update a party-wide custom feature by name.
      updateCustom({ name, value, description } = {}) {
        if (!name) return false;
        const d = this.getData();
        const needle = String(name).toLowerCase();
        let entry = d.custom.find((e) => String(e.name).toLowerCase() === needle);
        if (!entry) {
          entry = defaultEntry("custom", { name });
          d.custom.push(entry);
        }
        if (value !== void 0 && value !== "") entry.value = value;
        if (description !== void 0 && description !== "") entry.description = description;
        this.emitChange("update_custom");
        return true;
      },
      // AI-facing: create/update a TEMPORARY per-character status by name
      // (Dazed, Drunk, Inspired...). Removed via removeStatusByName when it ends.
      updateStatus(characterId, { name, modifiers, effect } = {}) {
        if (!name) return false;
        const char = this.getSheet(characterId);
        if (!char) return false;
        if (!Array.isArray(char.statuses)) char.statuses = [];
        let entry = matchName(char.statuses, name);
        if (!entry) {
          entry = defaultEntry("status", { name });
          char.statuses.push(entry);
        }
        if (modifiers !== void 0 && modifiers !== "") entry.modifiers = modifiers;
        if (effect !== void 0 && effect !== "") entry.effect = effect;
        this.emitChange("update_status");
        return true;
      },
      // AI-facing: create/update a free-text detail by name (Clothing, Mood...).
      // An empty value clears the text but keeps the field — the field set is
      // the sheet's structure, the text is what the story changes.
      updateTrait(characterId, { name, value } = {}) {
        if (!name || value === void 0) return false;
        const char = this.getSheet(characterId);
        if (!char) return false;
        if (!Array.isArray(char.traits)) char.traits = [];
        let entry = matchName(char.traits, name);
        if (!entry) {
          entry = defaultEntry("trait", { name });
          char.traits.push(entry);
        }
        entry.value = String(value).trim();
        this.emitChange("update_trait");
        return true;
      },
      // AI-facing: remove a status by name (when the condition ends).
      removeStatusByName(characterId, name) {
        const char = this.getSheet(characterId);
        if (!char || !name || !Array.isArray(char.statuses)) return false;
        const entry = matchName(char.statuses, name);
        if (!entry) return false;
        char.statuses = char.statuses.filter((e) => e !== entry);
        this.emitChange("remove_status");
        return true;
      },
      // ---------- skill cooldowns (deterministic, code-controlled) ----------
      // Cooldowns are NEVER LLM-managed: the post-pass only REPORTS skill uses
      // (<use_skills> tool tag), the code sets cooldown_left = cooldown and
      // ticks it down once per fresh player message. LLMs only ever see a
      // boolean (on_cooldown) — they never reason about the remaining count.
      // Marks a skill as just used: starts its cooldown (in messages). Skills
      // with cooldown 0 stay always-ready (nothing to start), but the use is
      // still RECORDED and announced — a reported use of a real, off-cooldown
      // skill is valid accounting, and dropping it silently erased "X used Y"
      // from the turn report for every no-cooldown skill.
      useSkill(characterId, skillName) {
        const char = this.getSheet(characterId);
        if (!char) return false;
        const skill = matchName(char.skills || [], skillName);
        if (!skill) {
          logDebug(`useSkill: skill '${skillName}' not found on '${char.name}' (exact/case-insensitive name match failed)`);
          return false;
        }
        const cd = Math.trunc(Number(skill.cooldown) || 0);
        if (cd > 0) {
          skill.cooldown_left = cd;
        } else {
          logDebug(`useSkill: '${skillName}' on '${char.name}' has cooldown 0 — use recorded, no cooldown to start`);
        }
        this.emitChange("use_skill");
        return true;
      },
      // Decrements every running cooldown by one message. Called once per fresh
      // player action, BEFORE the pre-pass judges it — so a skill used in the
      // previous exchange (cooldown 2) is still on cooldown this turn (1) and
      // frees up on the turn after (0).
      tickCooldowns() {
        const d = this.getData();
        let ticked = false;
        for (const c of [...d.characters || [], ...d.enemies || []]) {
          for (const skill of c.skills || []) {
            const left = Number(skill.cooldown_left) || 0;
            if (left > 0) {
              skill.cooldown_left = left - 1;
              ticked = true;
            }
          }
        }
        if (ticked) this.emitChange("tick_cooldowns");
        return ticked;
      },
      // ---------- party-level warnings (AI-managed, injected via low-priority) ----------
      // Warnings are short, minimalist remarks ("Food runs out in ~2 days") shown
      // to the player in the panel and injected into the story LLM context.
      setWarning({ name, text } = {}) {
        if (!name) return false;
        const d = this.getData();
        const needle = String(name).toLowerCase();
        let entry = d.warnings.find((w) => String(w.name).toLowerCase() === needle);
        if (!entry) {
          entry = { id: genId(), name };
          d.warnings.push(entry);
        }
        if (text !== void 0 && text !== "") entry.text = text;
        this.emitChange("set_warning");
        return true;
      },
      clearWarning(name) {
        if (!name) return false;
        const d = this.getData();
        const needle = String(name).toLowerCase();
        const before = d.warnings.length;
        d.warnings = d.warnings.filter((w) => String(w.name).toLowerCase() !== needle);
        if (d.warnings.length === before) return false;
        this.emitChange("clear_warning");
        return true;
      },
      removeWarning(id) {
        const d = this.getData();
        d.warnings = d.warnings.filter((w) => w.id !== id);
        this.emitChange("clear_warning");
      },
      // ---------- party-level open threads (AI-managed, edit-mode-only UI) ----------
      // Open threads track UNTRACKED or UNFINISHED things the formal containers
      // cannot hold: ongoing trips (fuel spent so far), half-done actions,
      // secrets the player must not see. Each thread records where/when it
      // started (ref) so it can be compared later. They are visible only in
      // edit mode; the pre-pass and post-pass see them, the story prompt does
      // NOT — the pre-pass leaks what the scene demands via <note>.
      setThread({ name, text, ref } = {}) {
        if (!name) return false;
        const d = this.getData();
        const needle = String(name).toLowerCase();
        let entry = d.threads.find((t) => String(t.name).toLowerCase() === needle);
        if (!entry) {
          entry = { id: genId(), name };
          d.threads.push(entry);
        }
        if (text !== void 0 && text !== "") entry.text = text;
        if (ref !== void 0 && ref !== "") entry.ref = ref;
        this.emitChange("set_thread");
        return true;
      },
      clearThread(name) {
        if (!name) return false;
        const d = this.getData();
        const needle = String(name).toLowerCase();
        const before = d.threads.length;
        d.threads = d.threads.filter((t) => String(t.name).toLowerCase() !== needle);
        if (d.threads.length === before) return false;
        this.emitChange("clear_thread");
        return true;
      },
      removeThread(id) {
        const d = this.getData();
        d.threads = d.threads.filter((t) => t.id !== id);
        this.emitChange("clear_thread");
      }
    };
    init_context();
    var FEATURE_LABELS = {
      feature_warnings: "Warnings",
      feature_dice: "Dice rolls",
      feature_transactions: "Transactions",
      feature_enemies: "Enemies",
      feature_combat: "Combat Mode",
      feature_ally_ai: "Ally AI",
      feature_rewrite: "Action rewrite",
      feature_skill_suggest: "Skill suggestions",
      feature_progression: "Progression",
      feature_skill_tree: "Skill Trees",
      feature_death: "Permadeath",
      feature_roster_rotation: "Roster rotation",
      feature_wi_ordering: "Activate party lore",
      feature_bonds: "Bonds",
      feature_chrono: "Time (clock, schedules, plans)"
    };
    var CHAT_FEATURE_KEYS = Object.keys(FEATURE_LABELS);
    var OPT_IN = ["feature_roster_rotation", "feature_wi_ordering"];
    var TAB_TOGGLES = [
      { key: "tab_inventory", label: "Inventory", containers: ["inventory"] },
      { key: "tab_skills", label: "Skills", containers: ["skills"] },
      { key: "tab_passives", label: "Passives", containers: ["passives"] },
      { key: "tab_statuses", label: "Statuses", containers: ["statuses"] },
      { key: "tab_shared", label: "Resource Manager", containers: ["sharedResources"] },
      { key: "tab_custom", label: "Custom", containers: ["custom"] }
    ];
    var OVERRIDABLE_KEYS = [...CHAT_FEATURE_KEYS, ...TAB_TOGGLES.map((t) => t.key)];
    var ALL_ON = Object.fromEntries(OVERRIDABLE_KEYS.filter((k) => !OPT_IN.includes(k)).map((k) => [k, true]));
    var RPG_OFF = {
      feature_dice: false,
      feature_enemies: false,
      feature_combat: false,
      feature_ally_ai: false,
      feature_skill_suggest: false,
      feature_progression: false,
      feature_skill_tree: false,
      feature_death: false
    };
    var NO_BONDS = { feature_bonds: false };
    var FEATURE_MODES = {
      custom: { label: "Custom", values: {} },
      rpg: {
        label: "RPG",
        values: { ...ALL_ON, ...NO_BONDS }
      },
      romance: {
        label: "Romance",
        values: {
          ...RPG_OFF,
          feature_transactions: false,
          tab_inventory: false,
          tab_skills: false,
          tab_passives: false,
          tab_shared: false,
          feature_warnings: true,
          feature_rewrite: true,
          feature_bonds: true,
          feature_chrono: true,
          tab_statuses: true,
          tab_custom: true
        }
      },
      slice_of_life: {
        label: "Slice of life",
        values: {
          ...RPG_OFF,
          feature_dice: true,
          feature_transactions: true,
          feature_warnings: true,
          feature_rewrite: true,
          feature_bonds: true,
          feature_chrono: true,
          tab_inventory: true,
          tab_skills: false,
          tab_passives: false,
          tab_statuses: true,
          tab_shared: true,
          tab_custom: true
        }
      },
      survival: {
        label: "Survival",
        values: {
          ...ALL_ON,
          ...NO_BONDS,
          feature_progression: false,
          feature_skill_tree: false
        }
      }
    };
    function globals() {
      return extension_settings[extensionName] || {};
    }
    function chatBucket(create = false) {
      const st = getContext();
      if (!st?.chatMetadata || !st.getCurrentChatId?.()) return null;
      const gm = st.chatMetadata.game_manager;
      if (!gm && !create) return null;
      const store22 = gm || (st.chatMetadata.game_manager = {});
      if (!store22.features && !create) return null;
      if (!store22.features || typeof store22.features !== "object") store22.features = { mode: null, overrides: {} };
      if (!store22.features.overrides || typeof store22.features.overrides !== "object") store22.features.overrides = {};
      return store22.features;
    }
    function saveChat() {
      try {
        const st = getContext();
        if (typeof st.saveMetadataDebounced === "function") st.saveMetadataDebounced();
        else st.saveMetadata?.();
      } catch (e) {
        console.error("[Game Manager] saving chat features failed:", e);
      }
    }
    function hasChat() {
      return !!getContext()?.getCurrentChatId?.();
    }
    function getChatMode() {
      const m = chatBucket()?.mode;
      return FEATURE_MODES[m] ? m : null;
    }
    function getEffectiveMode() {
      const m = getChatMode() ?? globals().default_mode;
      return FEATURE_MODES[m] ? m : "custom";
    }
    function modeValue(key22) {
      const preset = FEATURE_MODES[getEffectiveMode()].values;
      return key22 in preset ? !!preset[key22] : globals()[key22] !== false;
    }
    function getFeature(key22) {
      const o = chatBucket()?.overrides;
      if (o && key22 in o) return !!o[key22];
      return modeValue(key22);
    }
    function getContestRulesets() {
      const r = chatBucket()?.contest;
      return r && typeof r === "object" ? r : null;
    }
    function getQuickBattle() {
      return chatBucket()?.quick === true;
    }
    function getRouterCold() {
      const r = chatBucket()?.router;
      return r && typeof r === "object" && r.cold === true ? { cold: true, seen: Array.isArray(r.seen) ? r.seen : [] } : null;
    }
    function setRouterCold(cold, seen = []) {
      const b = chatBucket(true);
      if (!b) return false;
      if (cold) b.router = { cold: true, seen: [...seen] };
      else delete b.router;
      saveChat();
      return true;
    }
    function containerEnabled(container) {
      const tab = TAB_TOGGLES.find((t) => t.containers.includes(container));
      return !tab || getFeature(tab.key);
    }
    var _handler = {
      get(target, key22) {
        if (typeof key22 === "string" && OVERRIDABLE_KEYS.includes(key22)) return getFeature(key22);
        return target[key22];
      }
    };
    var _proxy = null;
    var _proxyTarget = null;
    function gmSettings() {
      const s = globals();
      if (_proxyTarget !== s) {
        _proxyTarget = s;
        _proxy = new Proxy(s, _handler);
      }
      return _proxy;
    }
    function automation() {
      const saved = chatBucket()?.automation;
      return {
        autoExtend: saved?.autoExtend === true,
        encounters: saved?.encounters === true,
        chance: Math.min(100, Math.max(1, Math.trunc(Number(saved?.chance) || 15))),
        limit: Math.min(12, Math.max(1, Math.trunc(Number(saved?.limit) || 3))),
        theme: String(saved?.theme || "").slice(0, 200)
      };
    }
    function makeRng(seed) {
      let a = Number(seed) >>> 0 || 1;
      return function() {
        a = a + 1831565813 >>> 0;
        let t = a;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    function newSeed() {
      return Math.floor(Math.random() * 4294967295) >>> 0 || 1;
    }
    function rollDie(rng, sides) {
      return 1 + Math.floor(rng() * sides);
    }
    var CONTEST_DICE_RE = /\b(\d*)[dD](\d+)\b/g;
    var CONTEST_EXPR_RE = /^[+\-*/().\s\ddD]+$/;
    var CONTEST_MAX_DICE = 200;
    var CONTEST_MAX_SIDES = 1e3;
    function rollExpr(expr, rng, evalMath) {
      const s = String(expr ?? "").trim();
      if (!s || !CONTEST_EXPR_RE.test(s)) return null;
      const rolls = [];
      let bad = false;
      const replaced = s.replace(CONTEST_DICE_RE, (token, nStr, sidesStr) => {
        const n = nStr === "" ? 1 : Number(nStr);
        const sides = Number(sidesStr);
        if (!Number.isInteger(n) || !Number.isInteger(sides) || n < 1 || sides < 1 || n > CONTEST_MAX_DICE || sides > CONTEST_MAX_SIDES) {
          bad = true;
          return "0";
        }
        const values = Array.from({ length: n }, () => rollDie(rng, sides));
        const total = values.reduce((a, b) => a + b, 0);
        rolls.push({ token, values, total });
        return String(total);
      });
      if (bad) return null;
      const value = evalMath(replaced);
      if (value === null || value === void 0 || !Number.isFinite(value)) return null;
      return { value, rolls };
    }
    function weightedPick(items, weightOf2, rng) {
      const list = Array.isArray(items) ? items : [];
      if (!list.length) return { index: -1, roll: 0 };
      const weights = list.map((it) => Math.max(0, Number(weightOf2(it)) || 0));
      const total = weights.reduce((a, b) => a + b, 0);
      const r = rng();
      if (total <= 0) {
        const index = Math.min(list.length - 1, Math.floor(r * list.length));
        return { index, roll: Math.floor(r * 100) + 1 };
      }
      let point = r * total;
      for (let i = 0; i < list.length; i++) {
        point -= weights[i];
        if (point < 0) return { index: i, roll: Math.floor(r * 100) + 1 };
      }
      return { index: list.length - 1, roll: 100 };
    }
    var EFFECT_KINDS = ["resource", "status", "skill", "item", "track", "state"];
    var OUT_STATES = ["dead", "ko", "down", "fled", "yielded", "out"];
    var GONE_STATES = ["dead", "fled", "yielded", "out"];
    function contestKey(name) {
      return String(name ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    }
    function decodeXml(s) {
      return String(s ?? "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    }
    function effectAttrs(raw) {
      const out = {};
      const re = /([a-zA-Z_][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>/]+))/g;
      let m;
      while ((m = re.exec(String(raw ?? ""))) !== null) {
        out[m[1].toLowerCase()] = decodeXml(m[2] ?? m[3] ?? m[4] ?? "");
      }
      return out;
    }
    var truthy = (v) => /^(true|yes|1)$/i.test(String(v ?? "").trim());
    function normalizeEffect(a) {
      const kind = EFFECT_KINDS.find((k) => String(a?.[k] ?? "").trim() !== "");
      if (!kind) return null;
      const target = String(a.target ?? a.char ?? a.on ?? "").trim();
      if (!target) return null;
      const eff = {
        kind,
        by: String(a.by ?? "").trim(),
        target,
        name: String(a[kind]).trim().slice(0, 80)
      };
      if (kind === "resource" || kind === "track") {
        if (String(a.delta ?? "").trim() !== "") eff.delta = String(a.delta).trim().slice(0, 60);
        else if (String(a.value ?? "").trim() !== "") eff.value = String(a.value).trim().slice(0, 60);
        else if (!(kind === "track" && truthy(a.swap))) return null;
        if (kind === "track" && truthy(a.swap)) eff.swap = true;
      } else if (kind === "status") {
        if (truthy(a.remove) || truthy(a.clear)) eff.remove = true;
        if (a.modifiers) eff.modifiers = String(a.modifiers).slice(0, 120);
        if (a.effect) eff.effect = String(a.effect).slice(0, 200);
        if (a.turns) eff.turns = Math.max(0, Math.trunc(Number(a.turns) || 0));
      } else if (kind === "item") {
        eff.qty = Math.trunc(Number(a.qty ?? -1)) || -1;
      } else if (kind === "state") {
        const mode = eff.name.toLowerCase();
        if (!OUT_STATES.includes(mode)) return null;
        eff.name = mode;
        if (a.reason) eff.reason = String(a.reason).slice(0, 160);
      }
      return eff;
    }
    function parseEffects2(text) {
      const out = [];
      const re = /<effect\b([^>]*?)\/?>/gi;
      let m;
      while ((m = re.exec(String(text ?? ""))) !== null) {
        const eff = normalizeEffect(effectAttrs(m[1]));
        if (eff) out.push(eff);
      }
      return out;
    }
    function stripEffects(text) {
      return String(text ?? "").replace(/<effect\b[^>]*?\/?>(?:\s*<\/effect>)?/gi, " ").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    }
    function contestSide(ctx, name) {
      return ctx.ops.sheet(name)?.side || null;
    }
    function outStateOf(ctx, name) {
      const key22 = contestKey(name);
      if (ctx.out?.[key22]) return ctx.out[key22].mode;
      if (ctx.contest?.out?.[key22]) return ctx.contest.out[key22];
      const found = ctx.ops.sheet(name);
      return found ? ctx.ops.priorState(found.sheet) || null : null;
    }
    var CONTEST_SCENE_KEY = "scene";
    function trackValue(contest, name, track) {
      const own = contest?.tracks?.[contestKey(name)];
      return Number(own?.[contestKey(track)]) || 0;
    }
    function clampTrack(ctx, tname, value) {
      const b = typeof ctx.shape?.trackBounds === "function" ? ctx.shape.trackBounds(ctx, tname) : null;
      let v = value;
      if (b && Number.isFinite(b.max)) v = Math.min(b.max, v);
      if (b && Number.isFinite(b.min)) v = Math.max(b.min, v);
      return v;
    }
    function trackDefault(ctx, tname) {
      for (const m of [ctx.shape, ctx.turn, ...ctx.mutators || []]) {
        if (typeof m?.trackDefault !== "function") continue;
        const v = Number(m.trackDefault(ctx, tname));
        if (Number.isFinite(v)) return v;
      }
      return 0;
    }
    function applyTrack(ctx, rec, ownerKey, eff) {
      ctx.contest.tracks = ctx.contest.tracks || {};
      const own = ctx.contest.tracks[ownerKey] = ctx.contest.tracks[ownerKey] || {};
      const tname = contestKey(eff.name);
      if (eff.swap) {
        const swapName = ctx.shape?.swapTrack || tname;
        const byKey = contestKey(eff.by);
        if (!byKey || byKey === ownerKey) return { ...rec, status: "skipped", reason: "swap needs two actors" };
        const other = ctx.contest.tracks[byKey] = ctx.contest.tracks[byKey] || {};
        const a = Number(own[swapName]) || 0;
        const b = Number(other[swapName]) || 0;
        if (b >= a) return { ...rec, status: "wasted", reason: "already ahead" };
        own[swapName] = b;
        other[swapName] = a;
        return { ...rec, name: swapName, status: "applied", swap: true, before: a, after: b, applied: b - a };
      }
      const rolled = rollExpr(eff.delta ?? eff.value, ctx.rng, ctx.ops.evalMath);
      if (!rolled) return { ...rec, status: "skipped", reason: "bad value" };
      const before = tname in own ? Number(own[tname]) || 0 : trackDefault(ctx, tname);
      const raw = eff.delta !== void 0 ? before + rolled.value : rolled.value;
      const after = clampTrack(ctx, tname, Math.round(raw));
      own[tname] = after;
      return { ...rec, name: tname, status: "applied", before, after, applied: after - before };
    }
    function setOut(ctx, found, mode, extra = {}) {
      const key22 = contestKey(found.sheet.name);
      ctx.out = ctx.out || {};
      ctx.out[key22] = { name: found.sheet.name, side: found.side, mode, ...extra };
    }
    function applyEffect(ctx, eff) {
      const rec = { ...eff };
      if (eff.kind === "track" && [...ctx.shape?.sceneTracks || [], ...ctx.sceneTracks || []].includes(contestKey(eff.name))) {
        return applyTrack(ctx, { ...rec, target: "Scene", side: "scene" }, CONTEST_SCENE_KEY, eff);
      }
      const found = ctx.ops.sheet(eff.target);
      if (!found) return { ...rec, status: "skipped", reason: "unknown target" };
      rec.target = found.sheet.name;
      rec.side = found.side;
      const targetState = outStateOf(ctx, found.sheet.name);
      if (targetState && GONE_STATES.includes(targetState)) return { ...rec, status: "wasted", reason: targetState };
      const sheet = found.sheet;
      switch (eff.kind) {
        case "resource": {
          const entry = ctx.ops.match(sheet.resources || [], eff.name);
          if (!entry) return { ...rec, status: "skipped", reason: "unknown resource" };
          const expr = eff.delta ?? eff.value;
          const rolled = rollExpr(expr, ctx.rng, ctx.ops.evalMath);
          if (!rolled) return { ...rec, status: "skipped", reason: "bad value" };
          const min = Number.isFinite(+entry.min) ? +entry.min : 0;
          const max = ctx.ops.max(sheet, entry);
          const before = Number(entry.value) || 0;
          let after = eff.delta !== void 0 ? before + rolled.value : rolled.value;
          after = Math.round(after);
          if (Number.isFinite(max)) after = Math.min(max, after);
          after = Math.max(min, after);
          entry.value = after;
          return { ...rec, name: entry.name, status: "applied", before, after, applied: after - before, rolls: rolled.rolls, min };
        }
        case "status": {
          const ok = eff.remove ? ctx.ops.clearStatus(sheet, eff.name) : ctx.ops.setStatus(sheet, {
            name: eff.name,
            modifiers: eff.modifiers,
            effect: eff.effect ?? (eff.turns ? `${eff.turns} turn${eff.turns === 1 ? "" : "s"}` : void 0)
          });
          return ok ? { ...rec, status: "applied" } : { ...rec, status: "skipped", reason: "status not applied" };
        }
        case "skill": {
          const ok = ctx.ops.useSkill(sheet, eff.name);
          return ok ? { ...rec, status: "applied" } : { ...rec, status: "skipped", reason: "unknown skill" };
        }
        case "item": {
          const ok = eff.qty > 0 ? ctx.ops.addItem(sheet, eff.name, eff.qty) : ctx.ops.removeItem(sheet, eff.name, -eff.qty);
          return ok ? { ...rec, status: "applied" } : { ...rec, status: "skipped", reason: "unknown item" };
        }
        case "track":
          return applyTrack(ctx, rec, contestKey(sheet.name), eff);
        case "state": {
          if (targetState === eff.name) return { ...rec, status: "wasted", reason: targetState };
          setOut(ctx, found, eff.name, { by: eff.by, reason: eff.reason || "" });
          return { ...rec, status: "applied" };
        }
        default:
          return { ...rec, status: "skipped", reason: "unknown kind" };
      }
    }
    function applyLethality(ctx, records) {
      const fell = [];
      if (ctx.shape?.lethal === false) return fell;
      const explicit = new Set(records.filter((r) => r.kind === "state" && r.status === "applied").map((r) => contestKey(r.target)));
      for (const r of records) {
        if (r.kind !== "resource" || r.status !== "applied" || !(r.applied < 0)) continue;
        const key22 = contestKey(r.target);
        if (explicit.has(key22) || fell.includes(r.target)) continue;
        if (outStateOf(ctx, r.target)) continue;
        const found = ctx.ops.sheet(r.target);
        if (!found) continue;
        const stakes = ctx.stakes ? ctx.stakes(found.sheet) : null;
        if (!stakes || contestKey(stakes.name) !== contestKey(r.name)) continue;
        if (r.after > r.min) continue;
        setOut(ctx, found, found.side === "party" ? "ko" : "down", { by: r.by, reason: "" });
        fell.push(r.target);
      }
      return fell;
    }
    var CLASH_STAKES_FALLBACK = "Health";
    function clashStakes(ctx, sheet) {
      const name = String(ctx?.opts?.stakes || CLASH_STAKES_FALLBACK);
      return ctx.ops.match(sheet?.resources || [], name) || null;
    }
    var CLASH_OUT_WORDS = { dead: "dead", ko: "knocked out", down: "down", fled: "has fled", yielded: "has yielded", out: "out of the fight" };
    function clashCondition(ctx, sheet) {
      const mode = outStateOf(ctx, sheet.name);
      if (mode) return CLASH_OUT_WORDS[mode] || mode;
      const own = typeof ctx?.consequence?.condition === "function" ? ctx.consequence.condition(ctx, sheet) : null;
      if (own) return own;
      const stakes = clashStakes(ctx, sheet);
      if (!stakes) return "in the fight";
      const max = ctx.ops.max(sheet, stakes);
      const min = Number.isFinite(+stakes.min) ? +stakes.min : 0;
      if (!Number.isFinite(max) || max <= min) return "in the fight";
      const ratio = ((Number(stakes.value) || 0) - min) / (max - min);
      if (ratio >= 0.95) return "unhurt";
      if (ratio >= 0.7) return "lightly hurt";
      if (ratio >= 0.4) return "hurt";
      if (ratio >= 0.15) return "badly hurt";
      return "barely standing";
    }
    function clashStanding(ctx) {
      const seen = /* @__PURE__ */ new Set();
      const parts = [];
      for (const p of ctx.participants || []) {
        const key22 = contestKey(p.name);
        if (seen.has(key22)) continue;
        seen.add(key22);
        const found = ctx.ops.sheet(p.name);
        if (!found) continue;
        const word = clashCondition(ctx, found.sheet);
        parts.push(/^has /.test(word) ? `${found.sheet.name} ${word}` : `${found.sheet.name} is ${word}`);
      }
      for (const f of ctx.contest?.fallen || []) {
        const key22 = contestKey(f.name);
        if (seen.has(key22)) continue;
        seen.add(key22);
        const word = CLASH_OUT_WORDS[f.mode] || f.mode || "down";
        parts.push(/^has /.test(word) ? `${f.name} ${word}` : `${f.name} is ${word}`);
      }
      return parts.length ? `${parts.join(", ")}.` : "";
    }
    function clashIsOver(ctx) {
      const standing = { party: 0, enemy: 0 };
      const present = { party: 0, enemy: 0 };
      for (const p of ctx.participants || []) {
        if (!(p.side in present)) continue;
        present[p.side]++;
        if (!outStateOf(ctx, p.name)) standing[p.side]++;
      }
      return present.enemy > 0 && standing.enemy === 0 || present.party > 0 && standing.party === 0;
    }
    var CLASH_RESULT_WORDS = { crit: "lands with full force", hit: "lands", graze: "barely lands", miss: "misses", fumble: "goes badly wrong" };
    function clashInterruptedLine(actor, action, mode) {
      const why = CLASH_OUT_WORDS[mode] || "out of the fight";
      return `${actor} is ${why} before ${action ? `the ${action}` : "acting"} can happen.`;
    }
    function clashResultLine(actor, action, key22, versus) {
      const verb = CLASH_RESULT_WORDS[key22] || "happens";
      return `${actor}'s ${action || "action"}${versus ? ` against ${versus}` : ""} ${verb}.`;
    }
    var CLASH_BASIC_ACTIONS = [
      { id: "strike", label: "Strike", icon: "fa-solid fa-hand-fist", target: "enemy" },
      { id: "defend", label: "Defend", icon: "fa-solid fa-shield-halved", target: "party" },
      { id: "move", label: "Move", icon: "fa-solid fa-person-running" },
      { id: "item", label: "Use Item", icon: "fa-solid fa-flask" },
      { id: "flee", label: "Flee", icon: "fa-solid fa-person-walking-arrow-right" }
    ];
    var shapeClash = {
      id: "shape.clash",
      label: "Clash",
      basicActions: CLASH_BASIC_ACTIONS,
      storyTag: "combat_round",
      lineTag: "clash",
      rule: 'The game already decided this round: do not resolve any action yourself. Narrate these results in this order, on the targets named. landed says what each attack did to its target ("no damage" = it hurt no one). Add no hits, injuries, deaths or escapes beyond them; fighters the standing calls down, dead or fled are out of the fight.',
      landed: true,
      stakes: clashStakes,
      standing: clashStanding,
      isOver: clashIsOver,
      interruptedLine: clashInterruptedLine,
      resultLine: clashResultLine
    };
    function simultaneousQueue(ctx, groups) {
      const speedOf = (g) => Math.max(0, ...(g?.sides || []).map((sd) => Math.trunc(Number(sd.speed) || 0)));
      return (groups || []).map((g, i) => ({ i, speed: speedOf(g) })).sort((a, b) => b.speed - a.speed || a.i - b.i).map((x) => x.i);
    }
    var turnSimultaneous = {
      id: "turn.simultaneous",
      label: "Simultaneous",
      hint: "Everyone declares; actions resolve fastest first, and a fallen actor's action is interrupted.",
      queue: simultaneousQueue
    };
    var ORACLE_TIER_KEYS = [
      [/crit\w*\s+fail|fumble|disaster|botch/i, "fumble"],
      [/crit\w*\s+succ|critical|crit\b|triumph/i, "crit"],
      [/partial|graze|mixed|cost/i, "graze"],
      [/fail|miss/i, "miss"],
      [/succ|hit/i, "hit"]
    ];
    function oracleTierKey(name) {
      const n = String(name ?? "");
      for (const [re, key22] of ORACLE_TIER_KEYS) if (re.test(n)) return key22;
      return "hit";
    }
    function oracleResolve(ctx, group) {
      const tiers = group?.tiers || [];
      const pick2 = weightedPick(tiers, (t) => t.chance, ctx.rng);
      const tier = tiers[pick2.index] || null;
      return {
        tierIndex: pick2.index,
        name: tier?.name || "",
        key: oracleTierKey(tier?.name),
        chance: Math.round(Number(tier?.chance) || 0),
        roll: pick2.roll,
        faces: []
      };
    }
    var ORACLE_DICE_RULES = [
      "HARD CHANCE RULES:",
      "- UNKNOWN ABILITIES = IMPOSSIBLE. An action naming an ability/technique/spell NOT on the actor's sheet gets 0% Success and Critical Success: only failure tiers describing the misfire.",
      "- HEALTH CAPS PERFORMANCE. Below ~25% of their stakes resource, agile or demanding actions are near-impossible and attack tiers shift hard toward Failure.",
      "- ATTRIBUTES & PASSIVES DECIDE. Match each action to its attribute and read passives/statuses — they must visibly shift the chances. Large stat gaps skew tiers strongly: the weaker side rarely exceeds ~30% Success.",
      "- Skills marked on cooldown (*) cannot be used: treat the attempt like an unknown ability.",
      "- Non-combat struggles (grapples, debates, arm wrestling, escapes) resolve the same way, judged by the relevant attributes."
    ];
    var ORACLE_DICE_TIER_RULE = "- Tiers are read from the FIRST side's point of view: Critical Failure / Failure / Success / Critical Success, chances summing to 100.";
    function oracleDiceExample(stakes) {
      return [
        `<clash title="Kael's Cleave vs Goblin A's Club">`,
        '<side who="party" actor="Kael" speed="3" action="Cleave at Goblin A"/>',
        '<side who="enemy" actor="Goblin A" speed="2" action="Club swing at Kael"/>',
        `<tier name="Critical Failure" chance="10">Kael's cleave goes wide and the club cracks his ribs.`,
        `<effect by="Goblin A" target="Kael" resource="${stakes}" delta="-(1d6+4)"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        '<tier name="Failure" chance="25">Kael misses; the club clips his shoulder.',
        `<effect by="Goblin A" target="Kael" resource="${stakes}" delta="-(1d6)"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        `<tier name="Success" chance="50">Kael's cleave bites into the goblin before the club lands.`,
        `<effect by="Kael" target="Goblin A" resource="${stakes}" delta="-(2d6+3)"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        `<tier name="Critical Success" chance="15">Kael cleaves straight through the goblin's guard.`,
        `<effect by="Kael" target="Goblin A" resource="${stakes}" delta="-(2d6+3)*2"/><effect by="Kael" target="Goblin A" state="dead"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        "</clash>"
      ];
    }
    var diceOracle = {
      id: "dice.oracle",
      label: "Oracle odds (%)",
      hint: "The oracle sets each tier's chance from the sheets; code makes the pick.",
      icon: "fa-dice",
      sides: 100,
      resolve: oracleResolve,
      oracle: { rules: ORACLE_DICE_RULES, tierRule: ORACLE_DICE_TIER_RULE, example: oracleDiceExample }
    };
    function oracleEffects(ctx, group, outcome) {
      const tier = (group?.tiers || [])[outcome?.tierIndex];
      return Array.isArray(tier?.effects) ? tier.effects.map((e) => ({ ...e })) : [];
    }
    var consOracle = {
      id: "cons.oracle",
      label: "As adjudicated",
      hint: "Effects land exactly as the oracle wrote them for the rolled tier.",
      effects: oracleEffects
    };
    function initiativeOf(ctx, side) {
      const c = ctx.contest;
      if (!c.initiative || typeof c.initiative !== "object") c.initiative = {};
      const key22 = contestKey(side?.actor);
      if (!key22) return -Infinity;
      if (!Object.prototype.hasOwnProperty.call(c.initiative, key22)) {
        const face = rollDie(ctx.rng, 20);
        const bonus = Math.max(0, Math.trunc(Number(side.speed) || 0));
        c.initiative[key22] = face + bonus;
        (ctx.initRolls = ctx.initRolls || []).push({ name: side.actor, face, bonus, total: face + bonus });
      }
      return c.initiative[key22];
    }
    function initiativeQueue(ctx, groups) {
      const order = (groups || []).map((g, i) => ({ i, init: Math.max(-Infinity, ...(g?.sides || []).map((sd) => initiativeOf(ctx, sd))) })).sort((a, b) => b.init - a.init || a.i - b.i).map((x) => x.i);
      if (ctx.initRolls?.length) {
        const rolls = [...ctx.initRolls].sort((a, b) => b.total - a.total).map((r) => `${r.name} ${r.total}`);
        (ctx.notes = ctx.notes || []).push(`Who goes first (rolled once, kept for the whole fight): ${rolls.join(", ")}`);
        ctx.initRolls = [];
      }
      return order;
    }
    var turnInitiative = {
      id: "turn.initiative",
      label: "Initiative (fixed order)",
      hint: "Everyone rolls d20 + speed once when the fight starts and keeps that order.",
      queue: initiativeQueue
    };
    var D20_TIER_FALLBACK = {
      crit: ["crit", "hit"],
      hit: ["hit", "crit", "graze"],
      graze: ["graze", "miss"],
      miss: ["miss", "fumble"],
      fumble: ["fumble", "miss"]
    };
    function d20TierIndex(tiers, key22) {
      const keys = (tiers || []).map((t) => oracleTierKey(t.name));
      for (const k of D20_TIER_FALLBACK[key22] || [key22]) {
        const i = keys.indexOf(k);
        if (i !== -1) return i;
      }
      return keys.length ? 0 : -1;
    }
    function d20Key(face, total, dc, graze, impossible) {
      if (impossible) return face <= 5 ? "fumble" : "miss";
      if (face === 20) return "crit";
      if (face === 1) return "fumble";
      if (total >= dc) return "hit";
      if (total >= dc - graze) return "graze";
      return "miss";
    }
    function d20Usable(r) {
      return !!r && (r.impossible || Number.isFinite(r.dc));
    }
    function d20Graze(opts) {
      const g = Number(opts?.["dice.d20"]?.graze);
      return Number.isFinite(g) && g >= 0 ? Math.trunc(g) : 2;
    }
    function signed(n) {
      return n >= 0 ? `+${n}` : `${n}`;
    }
    function d20Resolve(ctx, group, roll = {}) {
      const r = group?.roll;
      if (!d20Usable(r)) return oracleResolve(ctx, group);
      const adv = Math.max(-1, Math.min(1, (Number(r.adv) || 0) + (Number(roll.adv) || 0)));
      const faces = [rollDie(ctx.rng, 20)];
      if (adv) faces.push(rollDie(ctx.rng, 20));
      const face = adv > 0 ? Math.max(...faces) : adv < 0 ? Math.min(...faces) : faces[0];
      const mod = Math.trunc(Number(r.mod) || 0);
      const bonus = Math.trunc(Number(roll.bonus) || 0);
      const total = face + mod + bonus;
      const key22 = d20Key(face, total, r.dc, d20Graze(ctx.opts), r.impossible);
      const tierIndex = d20TierIndex(group.tiers, key22);
      const tier = (group.tiers || [])[tierIndex] || null;
      const dieText = `d20 ${faces.join("/")}${adv > 0 ? " adv" : adv < 0 ? " dis" : ""}`;
      const detail = r.impossible ? `${dieText}, impossible` : `${dieText} ${signed(mod)}${bonus ? ` ${signed(bonus)}` : ""} = ${total} vs DC ${r.dc}`;
      return {
        tierIndex,
        name: tier?.name || "",
        // The landed tier's key (it differs from the die's when the oracle
        // left that tier out): lines and mutators follow what was applied.
        key: tier ? oracleTierKey(tier.name) : key22,
        chance: Math.round(Number(tier?.chance) || 0),
        roll: total,
        faces,
        face,
        mod,
        bonus,
        dc: r.dc,
        adv,
        detail
      };
    }
    function d20Odds(group, graze = 2) {
      const r = group?.roll;
      const tiers = group?.tiers || [];
      if (!d20Usable(r) || !tiers.length) return null;
      const pct = tiers.map(() => 0);
      const mod = Math.trunc(Number(r.mod) || 0);
      for (let face = 1; face <= 20; face++) {
        const p = r.adv > 0 ? (2 * face - 1) / 400 : r.adv < 0 ? (41 - 2 * face) / 400 : 1 / 20;
        const i = d20TierIndex(tiers, d20Key(face, face + mod, r.dc, graze, r.impossible));
        if (i >= 0) pct[i] += p * 100;
      }
      return pct.map((x) => Math.round(x));
    }
    function d20Annotate(group, opts) {
      const odds = d20Odds(group, d20Graze(opts));
      if (!odds) return;
      group.tiers.forEach((t, i) => {
        t.chance = odds[i];
      });
    }
    var D20_ORACLE_RULES = [
      "HARD ROLL RULES — the engine rolls d20 + mod against the DC for the FIRST side of each group; you set the numbers:",
      `- Every group carries ONE <roll actor="First side's actor" mod="+N" dc="N" adv="false">reason</roll>. mod = the actor's relevant attribute/skill bonus plus passives and statuses. dc = what the opposition makes it: the target's defense or evasion, the opposing side's own skill, the difficulty of the feat — 10 easy, 15 solid, 20 hard, 25 heroic. adv="true" when the circumstances clearly favor the roll, "dis" when they hinder it, "false" otherwise. The reason cites the sheet entries that set mod and dc, in a few words.`,
      `- UNKNOWN ABILITIES = IMPOSSIBLE. An action naming an ability/technique/spell NOT on the actor's sheet gets impossible="true" on its <roll> (the engine then always fails it); its failure tiers describe the misfire.`,
      "- HEALTH CAPS PERFORMANCE. Below ~25% of their stakes resource, agile or demanding actions get disadvantage and a mod penalty of -4 or worse.",
      "- ATTRIBUTES & PASSIVES DECIDE. Match each action to its attribute and read passives/statuses — they must visibly move mod and dc. Large stat gaps show as a large gap between mod and dc: an outclassed actor should need 15 or more on the die.",
      '- Skills marked on cooldown (*) cannot be used: impossible="true".',
      "- Non-combat struggles (grapples, debates, arm wrestling, escapes) resolve the same way, judged by the relevant attributes."
    ];
    var D20_ORACLE_TIER_RULE = "- Tiers are read from the FIRST side's point of view. Write all five, WITHOUT chance attributes (the die decides): Critical Failure (natural 1), Failure, Partial Success (missed the DC by 1-2: it half-works, at a cost), Success, Critical Success (natural 20).";
    function d20OracleExample(stakes) {
      return [
        `<clash title="Kael's Cleave vs Goblin A's Club">`,
        '<side who="party" actor="Kael" speed="3" action="Cleave at Goblin A"/>',
        '<side who="enemy" actor="Goblin A" speed="2" action="Club swing at Kael"/>',
        `<roll actor="Kael" mod="+5" dc="13" adv="false">Strength +3, Cleave mastery +2; Goblin A's hide armor and Nimble set DC 13</roll>`,
        `<tier name="Critical Failure">Kael's cleave goes wide and the club cracks his ribs.`,
        `<effect by="Goblin A" target="Kael" resource="${stakes}" delta="-(1d6+4)"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        '<tier name="Failure">Kael misses; the club clips his shoulder.',
        `<effect by="Goblin A" target="Kael" resource="${stakes}" delta="-(1d6)"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        `<tier name="Partial Success">Kael's cleave nicks the goblin as the club glances off his guard.`,
        `<effect by="Kael" target="Goblin A" resource="${stakes}" delta="-(1d6)"/><effect by="Goblin A" target="Kael" resource="${stakes}" delta="-2"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        `<tier name="Success">Kael's cleave bites into the goblin before the club lands.`,
        `<effect by="Kael" target="Goblin A" resource="${stakes}" delta="-(2d6+3)"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        `<tier name="Critical Success">Kael cleaves straight through the goblin's guard.`,
        `<effect by="Kael" target="Goblin A" resource="${stakes}" delta="-(2d6+3)*2"/><effect by="Kael" target="Goblin A" state="dead"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        "</clash>"
      ];
    }
    var diceD20 = {
      id: "dice.d20",
      label: "d20 vs DC",
      hint: "The oracle sets a modifier and DC from the sheets; code rolls d20.",
      icon: "fa-dice-d20",
      sides: 20,
      options: [{ key: "graze", label: "Partial success margin", type: "number", min: 0, max: 5, default: 2 }],
      resolve: d20Resolve,
      annotate: d20Annotate,
      oracle: { rules: D20_ORACLE_RULES, tierRule: D20_ORACLE_TIER_RULE, example: d20OracleExample }
    };
    function escalationBonus(ctx) {
      const cap = Number(ctx?.opts?.["mut.escalation"]?.max);
      const max = Number.isFinite(cap) && cap >= 0 ? Math.trunc(cap) : 6;
      return Math.min(max, Math.max(0, Math.trunc(Number(ctx?.contest?.round) || 0)));
    }
    function escalationBeforeRoll(ctx, group, roll) {
      const bonus = escalationBonus(ctx);
      if (!bonus || !roll) return;
      const sides = group?.sides || [];
      if (!sides.length) return;
      if (contestSide(ctx, sides[0].actor) === "party") {
        roll.bonus += bonus;
        roll.notes.push(`+${bonus}: the fight is heating up`);
      } else if (sides.slice(1).some((sd) => contestSide(ctx, sd.actor) === "party")) {
        roll.bonus -= bonus;
        roll.notes.push(`-${bonus}: the party is warmed up`);
      }
    }
    function escalationHud(ctx) {
      const cap = Number(ctx?.opts?.["mut.escalation"]?.max);
      const max = Number.isFinite(cap) && cap >= 0 ? Math.trunc(cap) : 6;
      return { label: "Escalation", value: escalationBonus(ctx), max, text: `+${escalationBonus(ctx)}` };
    }
    var mutEscalation = {
      id: "mut.escalation",
      label: "Escalation",
      hint: "+1 to party rolls per round fought (dice rules, not the oracle's odds).",
      shapes: ["clash", "challenge"],
      options: [{ key: "max", label: "Max bonus", type: "number", min: 0, max: 20, default: 6 }],
      beforeRoll: escalationBeforeRoll,
      hud: escalationHud
    };
    var CRIT_TABLES = {
      melee: {
        crit: { status: "Staggered", modifiers: "Defense -2" },
        fumble: { status: "Off-balance", modifiers: "Defense -2" }
      },
      ranged: {
        crit: { status: "Pinned", modifiers: "Speed -2" },
        fumble: { status: "Fumbled Shot", modifiers: "Aim -2" }
      },
      spell: {
        crit: { status: "Overwhelmed", modifiers: "Will -2" },
        fumble: { status: "Backlash", modifiers: "Focus -2" }
      }
    };
    var CRIT_TAGS = [
      ["ranged", /\b(bows?|arrows?|shoot\w*|shots?|throw\w*|sling|crossbow|guns?|gunfire|pistols?|rifles?|revolvers?|shotguns?|cannons?|blasters?|bullets?|rounds|ammo|snip\w*|darts?|javelins?|volley|fir(?:es|ed|ing))\b|\bfire\s+(?:at|off|on|twice|again|a|an|the|two|three|both|several)\b/i],
      ["spell", /\b(spells?|cast\w*|magic\w*|hex|curse|ward\w*|bolt|fire\w*|frost|ice|lightning|arcane|holy|smite|blast|incant\w*)\b/i]
    ];
    function critTag(action) {
      const text = String(action ?? "");
      for (const [tag, re] of CRIT_TAGS) if (re.test(text)) return tag;
      return "melee";
    }
    function critTarget(group, effects) {
      const actor = group.sides[0].actor;
      const key22 = contestKey(actor);
      const hit = (effects || []).find((e) => contestKey(e.by || actor) === key22 && contestKey(e.target) !== key22 && (e.kind === "resource" || e.kind === "status"));
      return hit?.target || group.sides[1]?.actor || "";
    }
    function critBeforeApply(ctx, group, outcome, effects) {
      const key22 = outcome?.key;
      if (key22 !== "crit" && key22 !== "fumble") return;
      const first = group?.sides?.[0];
      if (!first) return;
      const tables = ctx?.opts?.["mut.crit_effects"]?.tables || CRIT_TABLES;
      const tag = critTag(first.action);
      const entry = tables[tag]?.[key22];
      if (!entry?.status) return;
      const target = key22 === "crit" ? critTarget(group, effects) : first.actor;
      if (!target) return;
      effects.push({ kind: "status", by: first.actor, target, name: entry.status, modifiers: entry.modifiers || "", turns: 1 });
    }
    var mutCritEffects = {
      id: "mut.crit_effects",
      label: "Crit effects",
      hint: "Critical hits stagger the target and fumbles the attacker, for one turn.",
      shapes: ["clash"],
      beforeApply: critBeforeApply
    };
    function momentumOpts(ctx) {
      const o = ctx?.opts?.["mut.momentum"] || {};
      const num = (v, d) => Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.trunc(Number(v)) : d;
      return { max: num(o.max, 5), cost: Math.max(1, num(o.cost, 3)), spend: o.spend === "never" ? "never" : "auto" };
    }
    function momentumAfterRoll(ctx, group, outcome, roll) {
      const first = group?.sides?.[0];
      if (!first || !outcome || contestSide(ctx, first.actor) !== "party") return;
      const { max, cost, spend } = momentumOpts(ctx);
      const meters = ctx.contest.meters = ctx.contest.meters && typeof ctx.contest.meters === "object" ? ctx.contest.meters : {};
      const have = Math.max(0, Math.trunc(Number(meters.momentum) || 0));
      if (spend === "auto" && roll && !roll.rerolled && (outcome.key === "miss" || outcome.key === "fumble") && have >= cost) {
        const spendIt = () => {
          meters.momentum = have - cost;
          roll.reroll = true;
          roll.notes.push(`Spent ${cost} momentum to reroll a ${outcome.name}`);
        };
        if (!Array.isArray(roll.asks)) return spendIt();
        roll.asks.push({
          id: "momentum",
          actor: first.actor,
          text: `${first.actor} got a ${outcome.name}${outcome.plain ? ` (${outcome.plain})` : ""}. Spend ${cost} of your ${have} momentum to roll again?`,
          choices: [
            { id: "reroll", label: `Roll again (-${cost} momentum)` },
            { id: "keep", label: "Keep the result" }
          ],
          auto: "reroll",
          apply: (pick2) => {
            if (pick2 === "reroll") spendIt();
          }
        });
        return;
      }
      const gain = outcome.key === "crit" ? 2 : outcome.key === "hit" ? 1 : 0;
      if (!gain) return;
      meters.momentum = Math.min(max, have + gain);
      if (meters.momentum > have) roll?.notes.push(`Momentum ${meters.momentum}/${max} (hits fill it, spend it to reroll a miss)`);
    }
    function momentumHud(ctx) {
      const { max } = momentumOpts(ctx);
      const value = Math.max(0, Math.trunc(Number(ctx?.contest?.meters?.momentum) || 0));
      return { label: "Momentum", value, max, text: `${value}/${max}` };
    }
    var mutMomentum = {
      id: "mut.momentum",
      label: "Momentum",
      hint: "Party hits fill a meter; a full enough meter rerolls a party miss.",
      options: [
        { key: "max", label: "Meter size", type: "number", min: 1, max: 20, default: 5 },
        { key: "cost", label: "Reroll cost", type: "number", min: 1, max: 20, default: 3 },
        { key: "spend", label: "Spending", type: "select", default: "auto", choices: [["auto", "Auto-reroll a party miss"], ["never", "Never (meter only)"]] }
      ],
      afterRoll: momentumAfterRoll,
      hud: momentumHud
    };
    var RACE_DEFAULT_LENGTH = 10;
    function raceLength(ctx) {
      const n = Math.trunc(Number(ctx?.opts?.["shape.race"]?.length));
      return Number.isFinite(n) && n >= 3 ? Math.min(40, n) : RACE_DEFAULT_LENGTH;
    }
    function raceStakes(ctx, sheet) {
      const name = String(ctx?.opts?.stakes || "Stamina");
      return ctx.ops.match(sheet?.resources || [], name) || null;
    }
    function raceOrder(ctx) {
      const seen = /* @__PURE__ */ new Set();
      const list = [];
      (ctx?.participants || []).forEach((p, i) => {
        const key22 = contestKey(p.name);
        if (seen.has(key22)) return;
        seen.add(key22);
        const name = ctx.ops.sheet(p.name)?.sheet?.name || p.name;
        list.push({ name, side: p.side, progress: trackValue(ctx.contest, name, "progress"), out: outStateOf(ctx, name), i });
      });
      list.sort((a, b) => !!a.out - !!b.out || b.progress - a.progress || a.i - b.i);
      list.forEach((r, i) => {
        r.place = r.out ? 0 : i + 1;
      });
      return list;
    }
    function racePhase(ctx) {
      const lead = raceOrder(ctx).find((r) => !r.out);
      const share = lead ? lead.progress / raceLength(ctx) : 0;
      if (share >= 2 / 3) return "final stretch";
      if (share >= 1 / 3) return "middle";
      return "start";
    }
    function racePlaceWord(n) {
      const tail = n % 100 >= 11 && n % 100 <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th";
      return `${n}${tail}`;
    }
    function raceGapWord(gap) {
      if (gap <= 0) return "level";
      if (gap === 1) return "a length back";
      if (gap <= 3) return "a few lengths back";
      return "far behind";
    }
    function raceStanding(ctx) {
      const length = raceLength(ctx);
      const order = raceOrder(ctx);
      let prev = null;
      return order.map((r) => {
        if (r.out) return `${r.name} is out of the race`;
        let text = `${racePlaceWord(r.place)} ${r.name}`;
        if (r.progress >= length) text += ", across the finish";
        else if (prev) text += `, ${raceGapWord(prev.progress - r.progress)}`;
        prev = r;
        return text;
      }).join("; ");
    }
    function raceIsOver(ctx) {
      const order = raceOrder(ctx);
      if (!order.length) return false;
      const racing = order.filter((r) => !r.out);
      return !racing.length || racing.some((r) => r.progress >= raceLength(ctx));
    }
    function raceTrackBounds(ctx, track) {
      return track === "progress" ? { min: 0, max: raceLength(ctx) } : null;
    }
    var RACE_RESULT_WORDS = { crit: "pays off brilliantly", hit: "works", graze: "barely works", miss: "comes to nothing", fumble: "costs them dearly" };
    function raceInterruptedLine(actor, action) {
      return `${actor} is out of the race before ${action ? `the ${action}` : "acting"} can happen.`;
    }
    function raceResultLine(actor, action, key22, versus) {
      return `${actor}'s ${action || "move"}${versus ? ` against ${versus}` : ""} ${RACE_RESULT_WORDS[key22] || "happens"}.`;
    }
    function raceOracleState(ctx) {
      const length = raceLength(ctx);
      const rows = raceOrder(ctx).map((r) => r.out ? `${r.name} (out)` : `${racePlaceWord(r.place)} ${r.name} (progress ${r.progress}/${length})`);
      return [`Race to ${length} segments. Current order: ${rows.join(", ") || "everyone at the start"}.`];
    }
    function raceHudRows(ctx) {
      const length = raceLength(ctx);
      return raceOrder(ctx).map((r) => {
        const found = ctx.ops.sheet(r.name);
        const st = found ? raceStakes(ctx, found.sheet) : null;
        const tank = st ? ` · ${st.name} ${Number(st.value) || 0}/${ctx.ops.max(found.sheet, st)}` : "";
        return {
          name: r.name,
          side: r.side,
          value: r.progress,
          max: length,
          ratio: Math.max(0, Math.min(1, r.progress / length)),
          out: r.out,
          text: r.out ? r.out : `${racePlaceWord(r.place)} · ${r.progress}/${length}${tank}`
        };
      });
    }
    var RACE_ORACLE_RULES = [
      "THIS CONTEST IS A RACE:",
      '- Every runner has a progress track toward the finish (see <contest_state>). Each tier moves runners with track effects: <effect by="Runner" target="Runner" track="progress" delta="+2"/>. A normal round moves a runner 1-2 segments; a great one 3; a stumble 0.',
      `- Overtaking a runner directly ahead is CONTESTED: pair it with that runner's action. A successful pass is <effect by="Overtaker" target="Runner ahead" track="progress" swap="true"/> (they trade places) or simply more progress than the other.`,
      "- The stakes resource (Stamina) is the tank: pushing, overtaking and spurting cost it as resource effects on the runner; holding or conserving costs little or even recovers some. An empty tank makes pushing near-impossible, but nobody is knocked out by it.",
      `- Speed, stamina, wits and the runner's own traits decide the odds. Collisions or a fall may knock a runner out of the race (state="out") only on a critical failure the scene supports.`
    ];
    var RACE_BASIC_ACTIONS = [
      { id: "push", label: "Push the pace", icon: "fa-solid fa-gauge-high" },
      { id: "hold", label: "Hold position", icon: "fa-solid fa-equals" },
      { id: "overtake", label: "Overtake", icon: "fa-solid fa-angles-right", target: "enemy" },
      { id: "conserve", label: "Conserve", icon: "fa-solid fa-battery-half" },
      { id: "block", label: "Block", icon: "fa-solid fa-road-barrier", target: "enemy" },
      { id: "spurt", label: "Spurt", icon: "fa-solid fa-bolt" }
    ];
    var shapeRace = {
      id: "shape.race",
      label: "Race",
      basicActions: RACE_BASIC_ACTIONS,
      storyTag: "race_round",
      lineTag: "move",
      rule: "These results are final: narrate them, and change no positions beyond them.",
      lethal: false,
      rivals: true,
      notesLabel: "Notes",
      swapTrack: "progress",
      stakesDefault: "Stamina",
      options: [{ key: "length", label: "Course length (segments)", type: "number", min: 3, max: 40, default: RACE_DEFAULT_LENGTH }],
      oracleRules: RACE_ORACLE_RULES,
      opposition: "Every rival runner picks ONE race tactic this round: push the pace, hold position, overtake a runner ahead, block a runner behind, conserve stamina, or spurt for the finish (best kept for the final stretch). Read each rival's place, gap and stamina in <contest_state>.",
      stakes: raceStakes,
      standing: raceStanding,
      isOver: raceIsOver,
      trackBounds: raceTrackBounds,
      oracleState: raceOracleState,
      hudRows: raceHudRows,
      interruptedLine: raceInterruptedLine,
      resultLine: raceResultLine
    };
    var SCORES_DEFAULT_ROUNDS = 3;
    function scoresRounds(ctx) {
      const n = Math.trunc(Number(ctx?.opts?.["shape.scores"]?.rounds));
      return Number.isFinite(n) && n >= 1 ? Math.min(20, n) : SCORES_DEFAULT_ROUNDS;
    }
    function scoresStakes(ctx, sheet) {
      const name = String(ctx?.opts?.stakes || "").trim();
      return name ? ctx.ops.match(sheet?.resources || [], name) || null : null;
    }
    function scoresRanking(ctx) {
      const seen = /* @__PURE__ */ new Set();
      const list = [];
      (ctx?.participants || []).forEach((p, i) => {
        const key22 = contestKey(p.name);
        if (seen.has(key22)) return;
        seen.add(key22);
        const name = ctx.ops.sheet(p.name)?.sheet?.name || p.name;
        list.push({ name, side: p.side, score: trackValue(ctx.contest, name, "score"), out: outStateOf(ctx, name), i });
      });
      list.sort((a, b) => !!a.out - !!b.out || b.score - a.score || a.i - b.i);
      let place = 0;
      list.forEach((r, i) => {
        if (r.out) {
          r.place = 0;
          return;
        }
        if (i === 0 || r.score !== list[i - 1].score || list[i - 1].out) place = i + 1;
        r.place = place;
      });
      return list;
    }
    function scoresRoundNo(ctx) {
      return Math.max(1, Math.trunc(Number(ctx?.roundNo) || (Number(ctx?.contest?.round) || 0) + 1));
    }
    function scoresStanding(ctx) {
      const ranking = scoresRanking(ctx);
      const best = ranking.find((r) => !r.out)?.score || 0;
      const parts = ranking.map((r) => {
        if (r.out) return `${r.name} is out of the contest`;
        const gap = best - r.score;
        const spread = Math.max(1, Math.abs(best));
        const word = gap <= 0 ? r.place === 1 ? "leading" : "tied" : gap / spread <= 0.15 ? "close behind" : gap / spread <= 0.4 ? "behind" : "well behind";
        return `${racePlaceWord(r.place)} ${r.name}, ${word}`;
      });
      const total = scoresRounds(ctx);
      const roundNo = scoresRoundNo(ctx);
      const when = roundNo >= total ? "Final ranking" : `After round ${roundNo} of ${total}`;
      return parts.length ? `${when}: ${parts.join("; ")}` : "";
    }
    function scoresIsOver(ctx) {
      const left = scoresRanking(ctx).filter((r) => !r.out);
      return scoresRoundNo(ctx) >= scoresRounds(ctx) || scoresRanking(ctx).length > 0 && !left.length;
    }
    function scoresTrackBounds(ctx, track) {
      return track === "score" ? { min: 0, max: Infinity } : null;
    }
    var SCORES_RESULT_WORDS = { crit: "wows everyone", hit: "goes over well", graze: "is merely fine", miss: "falls flat", fumble: "is a disaster" };
    function scoresInterruptedLine(actor, action) {
      return `${actor} is out of the contest before ${action ? `the ${action}` : "performing"} can happen.`;
    }
    function scoresResultLine(actor, action, key22, versus) {
      return `${actor}'s ${action || "performance"}${versus ? ` against ${versus}` : ""} ${SCORES_RESULT_WORDS[key22] || "happens"}.`;
    }
    function scoresOracleState(ctx) {
      const rows = scoresRanking(ctx).map((r) => r.out ? `${r.name} (out)` : `${r.name} ${r.score}`);
      return [`Scored contest, round ${scoresRoundNo(ctx)} of ${scoresRounds(ctx)}. Scores so far: ${rows.join(", ") || "nobody has scored yet"}.`];
    }
    function scoresHudRows(ctx) {
      const ranking = scoresRanking(ctx);
      const top = Math.max(1, ...ranking.map((r) => r.score));
      return ranking.map((r) => ({
        name: r.name,
        side: r.side,
        value: r.score,
        max: top,
        ratio: Math.max(0, Math.min(1, r.score / top)),
        out: r.out,
        text: r.out ? r.out : `${racePlaceWord(r.place)} · ${r.score} pts`
      }));
    }
    var SCORES_ORACLE_RULES = [
      "THIS CONTEST IS SCORED:",
      '- Each participant performs (cooks, plays, answers, competes) and earns points as track effects: <effect by="Name" target="Name" track="score" delta="+7"/>. On a 0-10 scale per round: a disaster 0-2, a flop 3-4, fine 5-6, good 7-8, outstanding 9-10.',
      "- Usually every performance is its own SINGLE-SIDED group; pair two actions only when one directly interferes with the other (sabotage, a head-to-head question).",
      "- Skills, attributes, traits and the participant's condition decide the odds; nerves, fatigue or a missing ingredient lower them. Nobody is hurt by a bad score."
    ];
    var SCORES_BASIC_ACTIONS = [
      { id: "safe", label: "Play it safe", icon: "fa-solid fa-shield" },
      { id: "showy", label: "Go for a showpiece", icon: "fa-solid fa-star" },
      { id: "signature", label: "Use a signature move", icon: "fa-solid fa-wand-magic-sparkles" },
      { id: "rival", label: "Outshine", icon: "fa-solid fa-arrow-up-wide-short", target: "enemy" },
      { id: "recover", label: "Steady the nerves", icon: "fa-solid fa-mug-hot" }
    ];
    var shapeScores = {
      id: "shape.scores",
      label: "Scored contest",
      basicActions: SCORES_BASIC_ACTIONS,
      storyTag: "contest_round",
      lineTag: "performance",
      rule: "These results are final: narrate them, and change no scores or rankings beyond them.",
      lethal: false,
      rivals: true,
      notesLabel: "Notes",
      stakesDefault: "",
      options: [{ key: "rounds", label: "Rounds", type: "number", min: 1, max: 20, default: SCORES_DEFAULT_ROUNDS }],
      oracleRules: SCORES_ORACLE_RULES,
      opposition: "Every rival competitor decides HOW they compete this round: a safe performance, a risky showpiece, a signature move, or outshining someone ahead. Read the scores in <contest_state>.",
      stakes: scoresStakes,
      standing: scoresStanding,
      isOver: scoresIsOver,
      trackBounds: scoresTrackBounds,
      oracleState: scoresOracleState,
      hudRows: scoresHudRows,
      interruptedLine: scoresInterruptedLine,
      resultLine: scoresResultLine
    };
    var CHALLENGE_DEFAULT_PROGRESS = 6;
    var CHALLENGE_DEFAULT_DANGER = 6;
    function challengeLengths(ctx) {
      const o = ctx?.opts?.["shape.challenge"] || {};
      const num = (v, d) => {
        const n = Math.trunc(Number(v));
        return Number.isFinite(n) && n >= 2 ? Math.min(20, n) : d;
      };
      return { progress: num(o.progress, CHALLENGE_DEFAULT_PROGRESS), danger: num(o.danger, CHALLENGE_DEFAULT_DANGER) };
    }
    function challengeClocks(ctx) {
      return {
        progress: trackValue(ctx?.contest, CONTEST_SCENE_KEY, "progress"),
        danger: trackValue(ctx?.contest, CONTEST_SCENE_KEY, "danger")
      };
    }
    function challengeStakes(ctx, sheet) {
      const name = String(ctx?.opts?.stakes || "Health");
      return ctx.ops.match(sheet?.resources || [], name) || null;
    }
    function challengeProgressWord(ratio) {
      if (ratio >= 1) return "done";
      if (ratio >= 2 / 3) return "nearly there";
      if (ratio >= 1 / 3) return "halfway";
      return ratio > 0 ? "under way" : "not started";
    }
    function challengeDangerWord(ratio) {
      if (ratio >= 1) return "disaster";
      if (ratio >= 2 / 3) return "critical";
      if (ratio >= 1 / 3) return "rising";
      return ratio > 0 ? "stirring" : "calm";
    }
    var CHALLENGE_OUT_WORDS = { dead: "dead", ko: "knocked out", down: "down", fled: "gone", yielded: "out", out: "out" };
    function challengeStanding(ctx) {
      const len = challengeLengths(ctx);
      const c = challengeClocks(ctx);
      const parts = [`The goal is ${challengeProgressWord(c.progress / len.progress)}`, `the danger is ${challengeDangerWord(c.danger / len.danger)}`];
      const out = (ctx?.participants || []).filter((p) => outStateOf(ctx, p.name)).map((p) => `${p.name} is ${CHALLENGE_OUT_WORDS[outStateOf(ctx, p.name)] || outStateOf(ctx, p.name)}`);
      return `${[...parts, ...out].join(", ")}.`;
    }
    function challengeIsOver(ctx) {
      const len = challengeLengths(ctx);
      const c = challengeClocks(ctx);
      if (c.progress >= len.progress || c.danger >= len.danger) return true;
      const party = (ctx?.participants || []).filter((p) => p.side === "party");
      return party.length > 0 && party.every((p) => outStateOf(ctx, p.name));
    }
    function challengeTrackBounds(ctx, track) {
      const len = challengeLengths(ctx);
      if (track === "progress") return { min: 0, max: len.progress };
      if (track === "danger") return { min: 0, max: len.danger };
      return null;
    }
    var CHALLENGE_RESULT_WORDS = { crit: "succeeds beautifully", hit: "works", graze: "works, at a price", miss: "fails", fumble: "makes things much worse" };
    function challengeInterruptedLine(actor, action) {
      return `${actor} cannot act any more before ${action ? `the ${action}` : "acting"} can happen.`;
    }
    function challengeResultLine(actor, action, key22) {
      return `${actor}'s ${action || "attempt"} ${CHALLENGE_RESULT_WORDS[key22] || "happens"}.`;
    }
    function challengeOracleState(ctx) {
      const len = challengeLengths(ctx);
      const c = challengeClocks(ctx);
      return [`Challenge clocks: progress ${c.progress}/${len.progress} (the goal is reached when it fills), danger ${c.danger}/${len.danger} (the attempt fails when it fills).`];
    }
    function challengeHudRows(ctx) {
      const len = challengeLengths(ctx);
      const c = challengeClocks(ctx);
      return [
        { name: "Progress", side: "party", value: c.progress, max: len.progress, ratio: Math.min(1, c.progress / len.progress), out: null, text: `${c.progress}/${len.progress}` },
        { name: "Danger", side: "enemy", value: c.danger, max: len.danger, ratio: Math.min(1, c.danger / len.danger), out: null, text: `${c.danger}/${len.danger}` }
      ];
    }
    var CHALLENGE_ORACLE_RULES = [
      "THIS CONTEST IS A CHALLENGE — the party against the situation, with no opposing side:",
      "- Every party action is its own SINGLE-SIDED group (pair two only when one party member directly helps another's attempt).",
      '- Two scene clocks (see <contest_state>) move with track effects on target="scene": <effect by="Name" target="scene" track="progress" delta="+1"/> and <effect by="Name" target="scene" track="danger" delta="+1"/>. Success moves progress 1 (a critical success 2); a partial success moves progress but also danger; failure moves danger 1, a critical failure 2.',
      "- The situation still bites: falls, burns, exhaustion and the like are resource effects on the actor, judged from the scene and the sheets."
    ];
    var CHALLENGE_BASIC_ACTIONS = [
      { id: "advance", label: "Push toward the goal", icon: "fa-solid fa-person-hiking" },
      { id: "careful", label: "Go carefully", icon: "fa-solid fa-shoe-prints" },
      { id: "help", label: "Help", icon: "fa-solid fa-handshake-angle", target: "party" },
      { id: "secure", label: "Reduce the danger", icon: "fa-solid fa-shield-heart" },
      { id: "item", label: "Use Item", icon: "fa-solid fa-flask" }
    ];
    var shapeChallenge = {
      id: "shape.challenge",
      label: "Challenge",
      basicActions: CHALLENGE_BASIC_ACTIONS,
      storyTag: "challenge_round",
      lineTag: "attempt",
      rule: "These results are final: narrate them, and decide no further successes, setbacks or injuries beyond them.",
      rivals: false,
      notesLabel: "Notes",
      sceneTracks: ["progress", "danger"],
      stakesDefault: "Health",
      options: [
        { key: "progress", label: "Goal clock (segments)", type: "number", min: 2, max: 20, default: CHALLENGE_DEFAULT_PROGRESS },
        { key: "danger", label: "Danger clock (segments)", type: "number", min: 2, max: 20, default: CHALLENGE_DEFAULT_DANGER }
      ],
      oracleRules: CHALLENGE_ORACLE_RULES,
      opposition: null,
      stakes: challengeStakes,
      standing: challengeStanding,
      isOver: challengeIsOver,
      trackBounds: challengeTrackBounds,
      oracleState: challengeOracleState,
      hudRows: challengeHudRows,
      interruptedLine: challengeInterruptedLine,
      resultLine: challengeResultLine
    };
    var TRACK_ALIASES = [
      ["progress", /^(progress|distance|ground|lead|lengths?|segments?|advance)$/],
      ["score", /^(score|points?|marks?|pts)$/],
      ["danger", /^(danger|alarm|threat|risk|heat|suspicion|peril)$/]
    ];
    function trackAlias(name, known) {
      const key22 = contestKey(name);
      if (known.includes(key22)) return key22;
      for (const [track, re] of TRACK_ALIASES) if (known.includes(track) && re.test(key22)) return track;
      return null;
    }
    function trackNames(ctx) {
      const shape = ctx?.shape || {};
      const out = new Set(shape.sceneTracks || []);
      if (typeof shape.trackBounds === "function") {
        for (const t of ["progress", "score", "danger"]) if (shape.trackBounds(ctx, t)) out.add(t);
      }
      return [...out];
    }
    function trackEffects(ctx, group, outcome) {
      const tier = (group?.tiers || [])[outcome?.tierIndex];
      const known = trackNames(ctx);
      const list = Array.isArray(tier?.effects) ? tier.effects.map((e) => ({ ...e })) : [];
      for (const e of list) {
        if (e.kind === "track") {
          const t2 = trackAlias(e.name, known);
          if (t2) e.name = t2;
          continue;
        }
        if (e.kind !== "resource") continue;
        const t = trackAlias(e.name, known);
        if (!t) continue;
        const sheet = ctx.ops.sheet(e.target)?.sheet;
        if (sheet && ctx.ops.match(sheet.resources || [], e.name)) continue;
        e.kind = "track";
        e.name = t;
      }
      return list;
    }
    var consTrack = {
      id: "cons.track",
      label: "Tracks",
      hint: "The oracle's track moves (progress, score, clocks) land on the contest's own tracks, clamped.",
      shapes: ["race", "scores", "challenge"],
      effects: trackEffects
    };
    var PHASE_HINTS = {
      "start": "the start: positioning, wits and acceleration matter most; stamina costs are light.",
      "middle": "the long haul: stamina and endurance matter most; pushing costs the usual stamina.",
      "final stretch": "the final stretch: power and guts matter most; every push or overtake costs DOUBLE stamina, and a runner with stamina left can spurt."
    };
    function phasesOracleState(ctx) {
      return [`Race phase: ${PHASE_HINTS[racePhase(ctx)]}`];
    }
    function phasesStoryAttrs(ctx) {
      return { phase: racePhase(ctx) };
    }
    function phasesRoundEnd(ctx) {
      const meters = ctx.contest.meters = ctx.contest.meters && typeof ctx.contest.meters === "object" ? ctx.contest.meters : {};
      const now = racePhase(ctx);
      if (meters.phase && meters.phase !== now) ctx.notes.push(`Phase: ${now}`);
      meters.phase = now;
    }
    function phasesHud(ctx) {
      return { label: "Phase", value: 0, max: 0, text: racePhase(ctx) };
    }
    var mutPhases = {
      id: "mut.phases",
      label: "Race phases",
      hint: "Start, middle and final stretch change which stats matter and what stamina costs.",
      shapes: ["race"],
      oracleState: phasesOracleState,
      storyAttrs: phasesStoryAttrs,
      roundEnd: phasesRoundEnd,
      hud: phasesHud
    };
    var SPURT_RE = /\b(spurt|sprint|kick|burst|all[- ]?out|final push|everything (?:i|she|he|they) (?:have|has|got))\b/i;
    var SPURT_FLIP = { crit: "fumble", hit: "miss", graze: "graze", miss: "hit", fumble: "crit" };
    function spurtBonus(ratio, key22) {
      const base = Math.max(1, Math.round(3 * Math.max(0, Math.min(1, ratio))));
      if (key22 === "crit") return base + 1;
      if (key22 === "hit") return base;
      if (key22 === "graze") return Math.max(1, base - 1);
      return 0;
    }
    function spurtBeforeApply(ctx, group, outcome, effects, notes) {
      if (!outcome || racePhase(ctx) !== "final stretch") return;
      const meters = ctx.contest.meters = ctx.contest.meters && typeof ctx.contest.meters === "object" ? ctx.contest.meters : {};
      const spent = meters.spurts = meters.spurts && typeof meters.spurts === "object" ? meters.spurts : {};
      (group?.sides || []).forEach((sd, i) => {
        if (!SPURT_RE.test(String(sd.action || ""))) return;
        const key22 = contestKey(sd.actor);
        if (spent[key22]) return;
        const found = ctx.ops.sheet(sd.actor);
        const st = found && ctx.stakes ? ctx.stakes(found.sheet) : null;
        let ratio = 0.5;
        if (st) {
          const max = ctx.ops.max(found.sheet, st);
          const min = Number.isFinite(+st.min) ? +st.min : 0;
          const value = Number(st.value) || 0;
          if (value <= min) {
            notes?.push(`${sd.actor} has nothing left to spurt`);
            return;
          }
          ratio = Number.isFinite(max) && max > min ? (value - min) / (max - min) : 0.5;
        }
        spent[key22] = true;
        const tier = i === 0 ? outcome.key : SPURT_FLIP[outcome.key];
        const bonus = spurtBonus(ratio, tier);
        const name = found?.sheet?.name || sd.actor;
        if (bonus) effects.push({ kind: "track", by: name, target: name, name: "progress", delta: `+${bonus}` });
        if (st) effects.push({ kind: "resource", by: name, target: name, name: st.name, value: String(Number.isFinite(+st.min) ? +st.min : 0) });
        if (found && !found.sheet.pseudo) effects.push({ kind: "status", by: name, target: name, name: "Exhausted", modifiers: "Pace -2", effect: "until the race ends" });
        notes?.push(bonus ? `${name} sprints: +${bonus} progress` : `${name} sprints but gains nothing`);
      });
    }
    var mutSpurt = {
      id: "mut.spurt",
      label: "Final spurt",
      hint: "In the final stretch a spurt burns all remaining stamina for extra progress; the runner ends Exhausted.",
      shapes: ["race"],
      beforeApply: spurtBeforeApply
    };
    function draftingBehind(ctx, name) {
      const own = trackValue(ctx.contest, name, "progress");
      const key22 = contestKey(name);
      for (const p of ctx.participants || []) {
        if (contestKey(p.name) === key22 || outStateOf(ctx, p.name)) continue;
        const gap = trackValue(ctx.contest, p.name, "progress") - own;
        if (gap > 0 && gap <= 1) return p.name;
      }
      return null;
    }
    function draftingAfterAction(ctx, group, res) {
      for (const r of res?.records || []) {
        if (r.kind !== "resource" || r.status !== "applied" || !(r.applied < 0)) continue;
        if (contestKey(r.by) !== contestKey(r.target)) continue;
        const found = ctx.ops.sheet(r.target);
        const st = found && ctx.stakes ? ctx.stakes(found.sheet) : null;
        if (!st || contestKey(st.name) !== contestKey(r.name)) continue;
        const ahead = draftingBehind(ctx, r.target);
        if (!ahead) continue;
        const refund = Math.floor(-r.applied / 2);
        if (!refund) continue;
        const max = ctx.ops.max(found.sheet, st);
        const next = Number.isFinite(max) ? Math.min(max, (Number(st.value) || 0) + refund) : (Number(st.value) || 0) + refund;
        const gained = next - (Number(st.value) || 0);
        st.value = next;
        r.after += gained;
        r.applied += gained;
        res.notes.push(`${r.target} rides in ${ahead}'s slipstream: saves ${gained} ${st.name}`);
      }
    }
    function draftingOracleState() {
      return ["Drafting is on: a runner right behind another saves stamina, and passing the runner directly ahead is a contested action against them."];
    }
    var mutDrafting = {
      id: "mut.drafting",
      label: "Drafting",
      hint: "Running right behind someone halves your stamina cost; overtaking them is contested.",
      shapes: ["race"],
      oracleState: draftingOracleState,
      afterAction: draftingAfterAction
    };
    var JUDGE_BANDS = { crit: [8, 10], hit: [6, 8], graze: [4, 6], miss: [3, 5], fumble: [1, 3] };
    var JUDGE_FLIP = { crit: "fumble", hit: "miss", graze: "graze", miss: "hit", fumble: "crit" };
    function judgesCount(ctx) {
      const n = Math.trunc(Number(ctx?.opts?.["mut.judges"]?.count));
      return Number.isFinite(n) && n >= 1 ? Math.min(7, n) : 3;
    }
    function judgeMarks(rng, key22, count) {
      const [lo, hi] = JUDGE_BANDS[key22] || JUDGE_BANDS.graze;
      return Array.from({ length: count }, () => lo + rollDie(rng, hi - lo + 1) - 1);
    }
    function judgesBeforeApply(ctx, group, outcome, effects, notes) {
      if (!outcome) return;
      const count = judgesCount(ctx);
      (group?.sides || []).forEach((sd, i) => {
        const key22 = contestKey(sd.actor);
        const name = ctx.ops.sheet(sd.actor)?.sheet?.name || sd.actor;
        for (let k = effects.length - 1; k >= 0; k--) {
          const e = effects[k];
          if (e.kind === "track" && contestKey(e.name) === "score" && contestKey(e.target) === key22) effects.splice(k, 1);
        }
        const marks = judgeMarks(ctx.rng, i === 0 ? outcome.key : JUDGE_FLIP[outcome.key], count);
        const score = Math.round(marks.reduce((a, b) => a + b, 0) / marks.length);
        effects.push({ kind: "track", by: name, target: name, name: "score", delta: `+${score}` });
        notes?.push(`Judges ${name}: ${marks.join(" · ")}`);
      });
    }
    function judgesOracleState(ctx) {
      return [`A panel of ${judgesCount(ctx)} judges scores each performance from the rolled tier: you need not write score effects, but every tier must still describe the performance.`];
    }
    var mutJudges = {
      id: "mut.judges",
      label: "Judge panel",
      hint: "Each judge gives a visible mark from the rolled tier; the score is their average.",
      shapes: ["scores"],
      options: [{ key: "count", label: "Judges", type: "number", min: 1, max: 7, default: 3 }],
      oracleState: judgesOracleState,
      beforeApply: judgesBeforeApply
    };
    function partyPhaseQueue(ctx, groups) {
      const fast = simultaneousQueue(ctx, groups);
      const party = fast.filter((i) => contestSide(ctx, groups[i]?.sides?.[0]?.actor) === "party");
      return [...party, ...fast.filter((i) => !party.includes(i))];
    }
    var turnPartyPhase = {
      id: "turn.phases",
      label: "Party phase, then opposition",
      hint: "All party actions resolve first, then the opposition's.",
      queue: partyPhaseQueue
    };
    var TIMELINE_HEAVY_RE = /\b(heavy|charg\w*|ritual|channel\w*|ultimate|finisher|overhead|all[- ]out|big|massive|summon\w*|meteor|fireball|smash|slam)\b/i;
    var TIMELINE_LIGHT_RE = /\b(quick|jab|flick|step|dodge|feint|snap|dart|light|parry|shove|duck)\b/i;
    function actionWeight(action) {
      const text = String(action ?? "");
      if (TIMELINE_HEAVY_RE.test(text)) return "heavy";
      if (TIMELINE_LIGHT_RE.test(text)) return "light";
      return "normal";
    }
    var TIMELINE_WORDS = { heavy: "made a heavy move (acts later next round)", normal: "made a normal move", light: "made a quick move (acts early again)" };
    function timelineCost(action, speed) {
      const base = { heavy: 9, normal: 6, light: 4 }[actionWeight(action)];
      return Math.max(1, base - Math.min(4, Math.max(0, Math.trunc(Number(speed) || 0))));
    }
    function timelineQueue(ctx, groups) {
      const c = ctx.contest;
      if (!c.timeline || typeof c.timeline !== "object") c.timeline = {};
      const t = c.timeline;
      const known = Object.values(t).filter(Number.isFinite);
      const front = known.length ? Math.min(...known) : 0;
      const tickOf = (sd) => {
        const key22 = contestKey(sd?.actor);
        if (!key22) return Infinity;
        if (!Number.isFinite(t[key22])) t[key22] = front;
        return t[key22];
      };
      const speedOf = (g) => Math.max(0, ...(g?.sides || []).map((sd) => Math.trunc(Number(sd.speed) || 0)));
      const rows = (groups || []).map((g, i) => ({ i, tick: Math.min(Infinity, ...(g?.sides || []).map(tickOf)), speed: speedOf(g) }));
      const order = rows.sort((a, b) => a.tick - b.tick || b.speed - a.speed || a.i - b.i).map((r) => r.i);
      const notes = [];
      for (const i of order) {
        for (const sd of groups[i]?.sides || []) {
          const key22 = contestKey(sd.actor);
          if (!key22) continue;
          const cost = timelineCost(sd.action, sd.speed);
          notes.push(`${sd.actor} ${TIMELINE_WORDS[actionWeight(sd.action)]}`);
          t[key22] += cost;
        }
      }
      const low = Math.min(...Object.values(t).filter(Number.isFinite));
      if (Number.isFinite(low) && low > 0) for (const k of Object.keys(t)) t[k] -= low;
      if (notes.length) (ctx.notes = ctx.notes || []).push(`Tempo: ${notes.join(", ")}`);
      return order;
    }
    var turnTimeline = {
      id: "turn.timeline",
      label: "Timeline (tempo)",
      hint: "Lowest tick acts first; heavy actions push you later, quick ones keep you early.",
      queue: timelineQueue
    };
    var AP_COST = { light: 1, normal: 2, heavy: 3 };
    function apPerRound(ctx) {
      const n = Number(ctx?.opts?.["turn.ap"]?.ap);
      return Number.isFinite(n) && n >= 1 ? Math.min(6, Math.trunc(n)) : 3;
    }
    function apQueue(ctx, groups) {
      const order = simultaneousQueue(ctx, groups);
      const per = apPerRound(ctx);
      const held = {};
      const notes = [];
      for (const i of order) {
        for (const sd of groups[i]?.sides || []) {
          const key22 = contestKey(sd.actor);
          if (!key22 || key22 in held) continue;
          const cost = Math.min(per, AP_COST[actionWeight(sd.action)]);
          held[key22] = per - cost;
          notes.push(`${sd.actor} used ${cost} of ${per}${held[key22] ? `, saved ${held[key22]} to defend` : ""}`);
        }
      }
      ctx.apHeld = held;
      if (notes.length) (ctx.notes = ctx.notes || []).push(`Action points: ${notes.join("; ")}`);
      return order;
    }
    function apBeforeRoll(ctx, group, roll) {
      const sides = group?.sides || [];
      if (sides.length < 2 || !roll || !ctx.apHeld) return;
      const attackerSide = contestSide(ctx, sides[0].actor);
      for (const sd of sides.slice(1)) {
        const key22 = contestKey(sd.actor);
        const ap = ctx.apHeld[key22] || 0;
        if (!ap || contestSide(ctx, sd.actor) === attackerSide) continue;
        roll.bonus -= ap;
        roll.notes.push(`-${ap}: ${sd.actor} defends with ${ap} saved action point${ap === 1 ? "" : "s"}`);
        ctx.apHeld[key22] = 0;
      }
    }
    var turnAp = {
      id: "turn.ap",
      label: "Action points",
      hint: "Actions spend AP by weight; unspent AP become a reaction against the next attack.",
      options: [{ key: "ap", label: "AP per round", type: "number", min: 1, max: 6, default: 3 }],
      queue: apQueue,
      beforeRoll: apBeforeRoll
    };
    var DUEL_GUARD_RE = /\b(guard\w*|block\w*|parr\w*|defend\w*|brace\w*|shield\w*|counter\w*|wait\w*)\b/i;
    var DUEL_FEINT_RE = /\b(feint\w*|trick\w*|bait\w*|fake\w*|deceiv\w*|misdirect\w*|lure\w*)\b/i;
    var DUEL_BEATS = { Strike: "Feint", Feint: "Guard", Guard: "Strike" };
    function duelStance(action) {
      const text = String(action ?? "");
      if (DUEL_FEINT_RE.test(text)) return "Feint";
      if (DUEL_GUARD_RE.test(text)) return "Guard";
      return "Strike";
    }
    function duelBeforeRoll(ctx, group, roll) {
      const [a, b] = group?.sides || [];
      if (!a || !b || !roll) return;
      const sa = duelStance(a.action);
      const sb = duelStance(b.action);
      if (DUEL_BEATS[sa] === sb) {
        roll.adv += 1;
        roll.notes.push(`${a.actor}'s ${sa} beats ${b.actor}'s ${sb}`);
      } else if (DUEL_BEATS[sb] === sa) {
        roll.adv -= 1;
        roll.notes.push(`${b.actor}'s ${sb} beats ${a.actor}'s ${sa}`);
      }
    }
    var DUEL_ORACLE_RULES = [
      "DUEL STANCES: every action is a Strike, a Feint or a Guard. Strike beats Feint, Feint beats Guard, Guard beats Strike; the engine gives the winning stance advantage. Keep each side's declared action words in its <side action> so the stance can be read, and pair the duelists in ONE group."
    ];
    var turnDuel = {
      id: "turn.duel",
      label: "Duel stances",
      hint: "Strike > Feint > Guard > Strike: the winning stance rolls with advantage.",
      shapes: ["clash"],
      queue: simultaneousQueue,
      beforeRoll: duelBeforeRoll,
      oracleRules: DUEL_ORACLE_RULES
    };
    var PLAYER_FACING_ORACLE_RULES = [
      "PLAYER-FACING ROUND: the opposition never rolls and declares nothing — you play it. Every group's FIRST side is a party member. Each party action is its own group; when an opponent in <sheets> would threaten a party member who did not act against it, add a group where that party member rolls to resist or avoid it. Decide the opponents' moves from the scene and their sheets: their hits, tricks and escapes go in the FAILURE tiers as effects by the opponent; success tiers are the party member's effects."
    ];
    var turnPlayerFacing = {
      id: "turn.player_facing",
      label: "Player-facing",
      hint: "Only the party rolls (to act and to resist); the oracle plays the opposition. No opposition call.",
      opposition: false,
      queue: simultaneousQueue,
      oracleRules: PLAYER_FACING_ORACLE_RULES
    };
    function diceSigned(n) {
      return n >= 0 ? `+${n}` : `${n}`;
    }
    function rollExploding(rng, sides, explode, cap = 5) {
      const faces = [rollDie(rng, sides)];
      while (explode && faces[faces.length - 1] === sides && faces.length <= cap) faces.push(rollDie(rng, sides));
      return { total: faces.reduce((a, b) => a + b, 0), faces, exploded: faces.length > 1 };
    }
    function diceOutcome(group, key22, extra = {}) {
      const tierIndex = d20TierIndex(group?.tiers, key22);
      const tier = (group?.tiers || [])[tierIndex] || null;
      return {
        tierIndex,
        name: tier?.name || "",
        key: tier ? oracleTierKey(tier.name) : key22,
        chance: Math.round(Number(tier?.chance) || 0),
        faces: [],
        ...extra
      };
    }
    var DICE_ODDS_CACHE = /* @__PURE__ */ new Map();
    function sampledOdds(group, sample, key22 = "", n = 800) {
      const tiers = group?.tiers || [];
      if (!tiers.length) return null;
      const sig = JSON.stringify([key22, group.roll, tiers.map((t) => t.name)]);
      if (DICE_ODDS_CACHE.has(sig)) return DICE_ODDS_CACHE.get(sig);
      const rng = makeRng(97);
      const pct = tiers.map(() => 0);
      for (let i = 0; i < n; i++) {
        const idx = d20TierIndex(tiers, sample(rng));
        if (idx >= 0) pct[idx] += 100 / n;
      }
      const out = pct.map((x) => Math.round(x));
      if (DICE_ODDS_CACHE.size > 64) DICE_ODDS_CACHE.clear();
      DICE_ODDS_CACHE.set(sig, out);
      return out;
    }
    function diceRollRules(header, rollLine, impossibleNote) {
      return [
        header,
        rollLine,
        `- UNKNOWN ABILITIES = IMPOSSIBLE. An action naming an ability/technique/spell NOT on the actor's sheet gets impossible="true" on its <roll> (${impossibleNote}); its failure tiers describe the misfire.`,
        '- HEALTH CAPS PERFORMANCE. Below ~25% of their stakes resource, agile or demanding actions get adv="dis" and clearly worse numbers.',
        "- ATTRIBUTES & PASSIVES DECIDE. Match each action to its attribute and read passives/statuses — they must visibly move the numbers you set. Large stat gaps show as large gaps.",
        '- Skills marked on cooldown (*) cannot be used: impossible="true".',
        "- Non-combat struggles (grapples, debates, arm wrestling, escapes) resolve the same way, judged by the relevant attributes."
      ];
    }
    function diceFiveTierRule(fumble, miss, graze, hit, crit) {
      return `- Tiers are read from the FIRST side's point of view. Write all five, WITHOUT chance attributes (the dice decide): Critical Failure (${fumble}), Failure (${miss}), Partial Success (${graze}), Success (${hit}), Critical Success (${crit}).`;
    }
    function diceExample(stakes, rollLine) {
      return [
        `<clash title="Kael's Cleave vs Goblin A's Club">`,
        '<side who="party" actor="Kael" speed="3" action="Cleave at Goblin A"/>',
        '<side who="enemy" actor="Goblin A" speed="2" action="Club swing at Kael"/>',
        rollLine,
        `<tier name="Critical Failure">Kael's cleave goes wide and the club cracks his ribs.`,
        `<effect by="Goblin A" target="Kael" resource="${stakes}" delta="-(1d6+4)"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        '<tier name="Failure">Kael misses; the club clips his shoulder.',
        `<effect by="Goblin A" target="Kael" resource="${stakes}" delta="-(1d6)"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        `<tier name="Partial Success">Kael's cleave nicks the goblin as the club glances off his guard.`,
        `<effect by="Kael" target="Goblin A" resource="${stakes}" delta="-(1d6)"/><effect by="Goblin A" target="Kael" resource="${stakes}" delta="-2"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        `<tier name="Success">Kael's cleave bites into the goblin before the club lands.`,
        `<effect by="Kael" target="Goblin A" resource="${stakes}" delta="-(2d6+3)"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        `<tier name="Critical Success">Kael cleaves straight through the goblin's guard.`,
        `<effect by="Kael" target="Goblin A" resource="${stakes}" delta="-(2d6+3)*2"/><effect by="Kael" target="Goblin A" state="dead"/><effect by="Kael" target="Kael" resource="Stamina" delta="-5"/></tier>`,
        "</clash>"
      ];
    }
    function bandsKey(a, b, total, impossible) {
      if (impossible) return a === 1 && b === 1 ? "fumble" : "miss";
      if (a === 6 && b === 6) return "crit";
      if (a === 1 && b === 1) return "fumble";
      if (total >= 10) return "hit";
      if (total >= 7) return "graze";
      return "miss";
    }
    function bandsRoll(rng, adv, explode) {
      const all = Array.from({ length: adv ? 3 : 2 }, () => rollDie(rng, 6));
      const sorted = [...all].sort((x, y) => x - y);
      const kept = adv > 0 ? sorted.slice(-2) : adv < 0 ? sorted.slice(0, 2) : all;
      let extra = 0;
      if (explode) {
        for (const f of kept) if (f === 6) extra += rollExploding(rng, 6, true).total;
      }
      return { kept, all, extra };
    }
    function bandsAdv(r, roll) {
      return Math.max(-1, Math.min(1, (Number(r?.adv) || 0) + (Number(roll?.adv) || 0)));
    }
    function bandsResolve(ctx, group, roll = {}) {
      const r = group?.roll;
      if (!r) return oracleResolve(ctx, group);
      const adv = bandsAdv(r, roll);
      const { kept, all, extra } = bandsRoll(ctx.rng, adv, !!roll.explode);
      const mod = Math.trunc(Number(r.mod) || 0);
      const bonus = Math.trunc(Number(roll.bonus) || 0);
      const total = kept[0] + kept[1] + extra + mod + bonus;
      const key22 = bandsKey(kept[0], kept[1], total, r.impossible);
      const dice = `2d6 ${kept.join("+")}${extra ? ` +${extra} exploded` : ""}${adv ? ` (${all.join("/")} ${adv > 0 ? "adv" : "dis"})` : ""}`;
      const detail = r.impossible ? `${dice}, impossible` : `${dice} ${diceSigned(mod)}${bonus ? ` ${diceSigned(bonus)}` : ""} = ${total}`;
      return diceOutcome(group, key22, { roll: total, faces: all, face: kept[0] + kept[1], mod, bonus, adv, bands: true, detail });
    }
    function bandsAnnotate(group) {
      const r = group?.roll;
      if (!r) return;
      const mod = Math.trunc(Number(r.mod) || 0);
      const odds = sampledOdds(group, (rng) => {
        const { kept, extra } = bandsRoll(rng, bandsAdv(r, null), false);
        return bandsKey(kept[0], kept[1], kept[0] + kept[1] + extra + mod, r.impossible);
      }, "bands");
      if (odds) group.tiers.forEach((t, i) => {
        t.chance = odds[i];
      });
    }
    var BANDS_ORACLE_RULES = diceRollRules(
      "HARD ROLL RULES — the engine rolls 2d6 + mod for the FIRST side of each group and reads fixed bands (6 or less fails, 7-9 succeeds at a cost, 10+ succeeds); you set the modifier:",
      `- Every group carries ONE <roll actor="First side's actor" mod="+N" adv="false">reason</roll>. mod = how well the actor's attributes, skills, passives and statuses suit THIS action against THIS opposition, from -3 (hopeless) through 0 (even) to +3 (clearly superior); +4 only for overwhelming superiority. adv="true" when circumstances clearly favor the roll, "dis" when they hinder it, "false" otherwise. The reason cites the sheet entries, in a few words.`,
      "the engine then always fails it"
    );
    var BANDS_ORACLE_TIER_RULE = diceFiveTierRule(
      "double one: it goes badly wrong",
      "6 or less: it fails AND the opposition gets its move — put the opponent's hit or the situation's blow in this tier",
      "7-9: it works, at a cost, a complication or a lesser effect",
      "10+: it works cleanly",
      "double six: it works brilliantly"
    );
    function bandsOracleExample(stakes) {
      return diceExample(stakes, `<roll actor="Kael" mod="+1" adv="false">Strength +3 against Goblin A's Nimble hide armor</roll>`);
    }
    var diceBands2d6 = {
      id: "dice.bands_2d6",
      label: "2d6 bands",
      hint: "2d6 + modifier: 6- fails (the opposition acts), 7-9 succeeds at a cost, 10+ succeeds.",
      icon: "fa-dice-six",
      sides: 6,
      resolve: bandsResolve,
      annotate: bandsAnnotate,
      oracle: { rules: BANDS_ORACLE_RULES, tierRule: BANDS_ORACLE_TIER_RULE, example: bandsOracleExample }
    };
    var POOL_MAX = 25;
    function poolRoll(rng, size, explode) {
      const faces = [];
      for (let i = 0; i < size; i++) faces.push(...rollExploding(rng, 6, explode).faces);
      return { hits: faces.filter((f) => f >= 5).length, ones: faces.filter((f) => f === 1).length, faces };
    }
    function poolKey(mine, theirs, impossible) {
      const fumble = mine.hits === 0 && mine.faces.length > 0 && mine.ones * 2 >= mine.faces.length;
      if (impossible) return fumble ? "fumble" : "miss";
      if (fumble) return "fumble";
      const net = mine.hits - theirs.hits;
      if (net >= 3) return "crit";
      if (net >= 1) return "hit";
      if (net === 0 && mine.hits > 0) return "graze";
      return "miss";
    }
    function poolSizes(r, roll) {
      const adv = Math.max(-1, Math.min(1, (Number(r.adv) || 0) + (Number(roll?.adv) || 0)));
      const mine = Math.max(0, Math.min(POOL_MAX, (Number(r.pool) || 0) + adv + Math.trunc(Number(roll?.bonus) || 0)));
      return { mine, theirs: Math.max(0, Math.min(POOL_MAX, Number(r.opp) || 0)), adv };
    }
    function poolUsable(r) {
      return !!r && (r.impossible || Number.isFinite(r.pool));
    }
    function poolResolve(ctx, group, roll = {}) {
      const r = group?.roll;
      if (!poolUsable(r)) return oracleResolve(ctx, group);
      const { mine, theirs, adv } = poolSizes(r, roll);
      const a = poolRoll(ctx.rng, mine, !!roll.explode);
      const b = poolRoll(ctx.rng, theirs, false);
      const key22 = poolKey(a, b, r.impossible);
      const detail = `${mine}d6 ${a.hits} hit${a.hits === 1 ? "" : "s"}${theirs ? ` vs ${theirs}d6 ${b.hits}` : ""}${adv ? adv > 0 ? " adv" : " dis" : ""}${r.impossible ? ", impossible" : ""}`;
      return diceOutcome(group, key22, { roll: a.hits - b.hits, faces: a.faces, face: a.hits, pool: mine, opp: theirs, adv, detail });
    }
    function poolAnnotate(group) {
      const r = group?.roll;
      if (!poolUsable(r)) return;
      const { mine, theirs } = poolSizes(r, null);
      const odds = sampledOdds(group, (rng) => poolKey(poolRoll(rng, mine, false), poolRoll(rng, theirs, false), r.impossible), "pool");
      if (odds) group.tiers.forEach((t, i) => {
        t.chance = odds[i];
      });
    }
    var POOL_ORACLE_RULES = diceRollRules(
      "HARD ROLL RULES — the engine rolls dice pools: the FIRST side of each group rolls `pool` d6, the opposition rolls `opp` d6, every 5-6 is a hit and the hits compare; you set the pool sizes:",
      `- Every group carries ONE <roll actor="First side's actor" pool="N" opp="N" adv="false">reason</roll>. pool = the actor's relevant attribute + skill in dice (1-2 untrained or weak, 3-4 capable, 5-6 expert, 7+ legendary), plus passives and statuses. opp = the opposing side's defending attribute + skill the same way, or the difficulty of an unopposed feat (0 trivial, 2 solid, 4 hard). The reason cites the sheet entries, in a few words.`,
      "the engine then always fails it"
    );
    var POOL_ORACLE_TIER_RULE = diceFiveTierRule(
      "no hits and half the dice show 1",
      "fewer hits than the opposition",
      "a tie: it half-works, at a cost",
      "more hits",
      "3 or more hits ahead"
    );
    function poolOracleExample(stakes) {
      return diceExample(stakes, '<roll actor="Kael" pool="5" opp="3" adv="false">Strength 3 + Cleave 2; Goblin A dodges with Agility 2 + Nimble 1</roll>');
    }
    var dicePool = {
      id: "dice.pool",
      label: "Dice pools",
      hint: "Stats become pools of d6; 5-6 succeed and the opposed pools compare.",
      icon: "fa-dice",
      sides: 6,
      resolve: poolResolve,
      annotate: poolAnnotate,
      oracle: { rules: POOL_ORACLE_RULES, tierRule: POOL_ORACLE_TIER_RULE, example: poolOracleExample }
    };
    function percentileKey(face, target, graze, impossible) {
      if (impossible) return face >= 96 ? "fumble" : "miss";
      if (face <= target) {
        if (face <= Math.max(1, Math.floor(target / 5)) || face % 11 === 0 && face < 100) return "crit";
        return "hit";
      }
      if (face >= 96) return "fumble";
      if (face <= target + graze) return "graze";
      return "miss";
    }
    function percentileGraze(opts) {
      const g = Number(opts?.["dice.percentile"]?.graze);
      return Number.isFinite(g) && g >= 0 ? Math.trunc(g) : 10;
    }
    function percentileUsable(r) {
      return !!r && (r.impossible || Number.isFinite(r.target));
    }
    function percentileFace(rng, adv) {
      const faces = [rollDie(rng, 100)];
      if (adv) faces.push(rollDie(rng, 100));
      return { face: adv > 0 ? Math.min(...faces) : adv < 0 ? Math.max(...faces) : faces[0], faces };
    }
    function percentileResolve(ctx, group, roll = {}) {
      const r = group?.roll;
      if (!percentileUsable(r)) return oracleResolve(ctx, group);
      const adv = Math.max(-1, Math.min(1, (Number(r.adv) || 0) + (Number(roll.adv) || 0)));
      const bonus = Math.trunc(Number(roll.bonus) || 0);
      const target = Math.max(1, Math.min(99, (Number(r.target) || 0) + bonus * 5));
      const { face, faces } = percentileFace(ctx.rng, adv);
      const key22 = percentileKey(face, target, percentileGraze(ctx.opts), r.impossible);
      const dieText = `d100 ${faces.join("/")}${adv > 0 ? " adv" : adv < 0 ? " dis" : ""}`;
      const detail = r.impossible ? `${dieText}, impossible` : `${dieText} vs ${target}%${bonus ? ` (${bonus > 0 ? "+" : ""}${bonus * 5}%)` : ""}`;
      return diceOutcome(group, key22, { roll: face, faces, face, target, adv, detail });
    }
    function percentileAnnotate(group, opts) {
      const r = group?.roll;
      if (!percentileUsable(r)) return;
      const graze = percentileGraze(opts);
      const adv = Math.max(-1, Math.min(1, Number(r.adv) || 0));
      const odds = sampledOdds(group, (rng) => percentileKey(percentileFace(rng, adv).face, r.target || 1, graze, r.impossible), `pct${graze}`);
      if (odds) group.tiers.forEach((t, i) => {
        t.chance = odds[i];
      });
    }
    var PERCENTILE_ORACLE_RULES = diceRollRules(
      "HARD ROLL RULES — the engine rolls d100 under the FIRST side's chance for each group; you set the chance:",
      `- Every group carries ONE <roll actor="First side's actor" target="N" adv="false">reason</roll>. target = the actor's chance in % (1-99) to pull THIS action off against THIS opposition: the actor's skill or attribute rating, raised by passives and favorable statuses, lowered by the opposition's skill, defenses and the difficulty. 50 = an even match; outclassed actors sit at 20 or less. The reason cites the sheet entries, in a few words.`,
      "the engine then always fails it"
    );
    var PERCENTILE_ORACLE_TIER_RULE = diceFiveTierRule(
      "96-100 and over the chance",
      "over the chance",
      "just over the chance: it half-works, at a cost",
      "under the chance",
      "under a fifth of the chance, or doubles under it"
    );
    function percentileOracleExample(stakes) {
      return diceExample(stakes, `<roll actor="Kael" target="55" adv="false">Swords 65; Goblin A's Nimble -10</roll>`);
    }
    var dicePercentile = {
      id: "dice.percentile",
      label: "Percentile (d100)",
      hint: "The oracle sets a % chance; d100 under it succeeds, under a fifth is critical.",
      icon: "fa-percent",
      sides: 100,
      options: [{ key: "graze", label: "Partial success margin (%)", type: "number", min: 0, max: 30, default: 10 }],
      resolve: percentileResolve,
      annotate: percentileAnnotate,
      oracle: { rules: PERCENTILE_ORACLE_RULES, tierRule: PERCENTILE_ORACLE_TIER_RULE, example: percentileOracleExample }
    };
    var STEP_EXPLODE_CAP = 3;
    function stepKey(mine, theirs, impossible) {
      const margin = mine.total - theirs.total;
      const natOne = mine.faces[0] === 1;
      if (impossible) return natOne ? "fumble" : "miss";
      if (margin >= 6) return "crit";
      if (margin >= 1) return "hit";
      if (margin === 0) return "graze";
      return natOne ? "fumble" : "miss";
    }
    function stepUsable(r) {
      return !!r && (r.impossible || Number.isFinite(r.die));
    }
    function stepMine(rng, die, adv, bonus) {
      let best = rollExploding(rng, die, true, STEP_EXPLODE_CAP);
      if (adv) {
        const other = rollExploding(rng, die, true, STEP_EXPLODE_CAP);
        if (adv > 0 ? other.total > best.total : other.total < best.total) best = other;
      }
      return { ...best, total: best.total + bonus };
    }
    function stepResolve(ctx, group, roll = {}) {
      const r = group?.roll;
      if (!stepUsable(r)) return oracleResolve(ctx, group);
      const die = r.die || 6;
      const vs = r.vs || 6;
      const adv = Math.max(-1, Math.min(1, (Number(r.adv) || 0) + (Number(roll.adv) || 0)));
      const bonus = Math.trunc(Number(roll.bonus) || 0);
      const mine = stepMine(ctx.rng, die, adv, bonus);
      const theirs = rollExploding(ctx.rng, vs, true, STEP_EXPLODE_CAP);
      const key22 = stepKey(mine, theirs, r.impossible);
      const detail = `d${die} ${mine.faces.join("+")}${bonus ? ` ${diceSigned(bonus)}` : ""}${adv > 0 ? " adv" : adv < 0 ? " dis" : ""} = ${mine.total} vs d${vs} ${theirs.total}${r.impossible ? ", impossible" : ""}`;
      return diceOutcome(group, key22, { roll: mine.total - theirs.total, faces: mine.faces, face: mine.faces[0], die, vs, adv, detail });
    }
    function stepAnnotate(group) {
      const r = group?.roll;
      if (!stepUsable(r)) return;
      const die = r.die || 6;
      const vs = r.vs || 6;
      const adv = Math.max(-1, Math.min(1, Number(r.adv) || 0));
      const odds = sampledOdds(group, (rng) => stepKey(stepMine(rng, die, adv, 0), rollExploding(rng, vs, true, STEP_EXPLODE_CAP), r.impossible), "step");
      if (odds) group.tiers.forEach((t, i) => {
        t.chance = odds[i];
      });
    }
    var STEP_ORACLE_RULES = diceRollRules(
      "HARD ROLL RULES — the engine rolls opposed step dice: the FIRST side of each group rolls `die`, the opposition rolls `vs`, a max face explodes, the higher total wins; you set the dice sizes:",
      `- Every group carries ONE <roll actor="First side's actor" die="d8" vs="d6" adv="false">reason</roll>. Sizes: d4 weak or untrained, d6 average, d8 trained, d10 expert, d12 superb, d20 legendary — from the relevant attribute and skill, stepped up or down by passives and statuses. vs = the opposing side's defending die the same way, or the difficulty of an unopposed feat (d4 easy, d6 solid, d8 hard, d12 heroic). The reason cites the sheet entries, in a few words.`,
      "the engine then always fails it"
    );
    var STEP_ORACLE_TIER_RULE = diceFiveTierRule(
      "behind on a natural 1",
      "behind",
      "a tie: it half-works, at a cost",
      "ahead",
      "6 or more ahead"
    );
    function stepOracleExample(stakes) {
      return diceExample(stakes, `<roll actor="Kael" die="d10" vs="d6" adv="false">Strength d8, Cleave mastery steps it to d10; Goblin A's Nimble d6</roll>`);
    }
    var diceStep = {
      id: "dice.step",
      label: "Step dice",
      hint: "Stats are die sizes (d4-d12); opposed rolls, a max face explodes.",
      icon: "fa-dice-d6",
      sides: 12,
      resolve: stepResolve,
      annotate: stepAnnotate,
      oracle: { rules: STEP_ORACLE_RULES, tierRule: STEP_ORACLE_TIER_RULE, example: stepOracleExample }
    };
    var DECK_SIZE = 54;
    var DECK_SUITS = ["♠", "♥", "♦", "♣"];
    var DECK_RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    function deckCard(code) {
      if (code >= 52) return { value: 0, joker: true, label: "Joker" };
      const rank2 = code % 13;
      return { value: rank2 + 1, joker: false, label: `${DECK_RANKS[rank2]}${DECK_SUITS[Math.floor(code / 13)]}` };
    }
    function deckKey(card, total, target, impossible) {
      if (impossible) return card.value === 1 ? "fumble" : "miss";
      if (card.joker) return "crit";
      if (total >= target) return card.value === 13 ? "crit" : "hit";
      if (card.value === 1) return "fumble";
      if (total >= target - 2) return "graze";
      return "miss";
    }
    function deckShuffled(rng) {
      const cards = Array.from({ length: DECK_SIZE }, (_, i) => i);
      for (let i = cards.length - 1; i > 0; i--) {
        const j = rollDie(rng, i + 1) - 1;
        [cards[i], cards[j]] = [cards[j], cards[i]];
      }
      return cards;
    }
    function deckDraw(ctx) {
      const meters = ctx.contest.meters = ctx.contest.meters && typeof ctx.contest.meters === "object" ? ctx.contest.meters : {};
      let reshuffled = false;
      if (!Array.isArray(meters.deck) || !meters.deck.length) {
        meters.deck = deckShuffled(ctx.rng);
        reshuffled = true;
      }
      const code = meters.deck.pop();
      return { card: deckCard(code), code, reshuffled };
    }
    function deckHandSize(opts) {
      const n = Number(opts?.["dice.deck"]?.hand);
      return Number.isFinite(n) ? Math.max(1, Math.min(5, Math.trunc(n))) : 3;
    }
    function deckBeforeRoll(ctx, group, roll) {
      const r = group?.roll;
      const first = group?.sides?.[0];
      if (!roll || !Array.isArray(roll.asks) || !first || !deckUsable(r) || r.impossible) return;
      if (contestSide(ctx, first.actor) !== "party") return;
      const adv = Math.max(-1, Math.min(1, (Number(r.adv) || 0) + (Number(roll.adv) || 0)));
      const size = Math.max(1, deckHandSize(ctx.opts) + adv);
      if (size < 2) return;
      const hand = [];
      let reshuffled = false;
      for (let i = 0; i < size; i++) {
        const d = deckDraw(ctx);
        hand.push(d);
        reshuffled = reshuffled || d.reshuffled;
      }
      if (reshuffled && roll.notes) roll.notes.push("Deck reshuffled");
      const add = Math.trunc(Number(r.mod) || 0) + Math.trunc(Number(roll.bonus) || 0);
      const choices = hand.map((d, i) => {
        const total = d.card.value + add;
        const result = diceOutcome(group, deckKey(d.card, total, r.dc, false)).name;
        return { id: String(i), label: d.card.label, hint: d.card.joker ? `wild: ${result}` : `${total} vs ${r.dc}: ${result}` };
      });
      const score = (c) => c.joker ? 99 : c.value;
      const best = hand.reduce((b, d, i) => score(d.card) > score(hand[b].card) ? i : b, 0);
      const meters = ctx.contest.meters;
      roll.asks.push({
        id: "deck_hand",
        actor: first.actor,
        text: `${first.actor}: pick a card to play. You need ${r.dc} or more; your bonus is ${diceSigned(add)}.`,
        choices,
        auto: String(best),
        apply: (pick2) => {
          const i = Number(pick2);
          roll.card = hand[i].card;
          hand.forEach((d, j) => {
            if (j !== i) meters.deck.unshift(d.code);
          });
        }
      });
    }
    function deckUsable(r) {
      return !!r && (r.impossible || Number.isFinite(r.dc));
    }
    function deckBetter(a, b, adv) {
      const score = (c) => c.joker ? 99 : c.value;
      return adv > 0 ? score(b) > score(a) ? b : a : score(b) < score(a) ? b : a;
    }
    function deckResolve(ctx, group, roll = {}) {
      const r = group?.roll;
      if (!deckUsable(r)) return oracleResolve(ctx, group);
      const adv = Math.max(-1, Math.min(1, (Number(r.adv) || 0) + (Number(roll.adv) || 0)));
      const picked = roll.card || null;
      roll.card = null;
      const first = picked ? { card: picked, reshuffled: false } : deckDraw(ctx);
      const drawn = [first.card];
      let reshuffled = first.reshuffled;
      let card = first.card;
      if (adv && !picked) {
        const second = deckDraw(ctx);
        drawn.push(second.card);
        reshuffled = reshuffled || second.reshuffled;
        card = deckBetter(first.card, second.card, adv);
      }
      let extra = 0;
      if (roll.explode && card.value === 13) {
        const more = deckDraw(ctx);
        drawn.push(more.card);
        extra = more.card.value;
      }
      const mod = Math.trunc(Number(r.mod) || 0);
      const bonus = Math.trunc(Number(roll.bonus) || 0);
      const total = card.value + extra + mod + bonus;
      const key22 = deckKey(card, total, r.dc, r.impossible);
      if (reshuffled && roll.notes) roll.notes.push("Deck reshuffled");
      const shown = `${picked ? "played" : "drew"} ${drawn.map((c) => c.label).join(" / ")}`;
      const detail = r.impossible || card.joker ? `${shown}${r.impossible ? ", impossible" : ""}` : `${shown} ${diceSigned(mod)}${bonus ? ` ${diceSigned(bonus)}` : ""} = ${total} vs ${r.dc}`;
      return diceOutcome(group, key22, { roll: total, faces: drawn.map((c) => c.value), face: card.value, card: card.label, mod, bonus, dc: r.dc, adv, detail });
    }
    function deckAnnotate(group) {
      const r = group?.roll;
      if (!deckUsable(r)) return;
      const mod = Math.trunc(Number(r.mod) || 0);
      const adv = Math.max(-1, Math.min(1, Number(r.adv) || 0));
      const odds = sampledOdds(group, (rng) => {
        let card = deckCard(rollDie(rng, DECK_SIZE) - 1);
        if (adv) card = deckBetter(card, deckCard(rollDie(rng, DECK_SIZE) - 1), adv);
        return deckKey(card, card.value + mod, r.dc, r.impossible);
      }, "deck");
      if (odds) group.tiers.forEach((t, i) => {
        t.chance = odds[i];
      });
    }
    var DECK_ORACLE_RULES = diceRollRules(
      "HARD ROLL RULES — the engine draws a card for the FIRST side of each group (Ace 1 ... King 13, jokers wild) and adds mod against your target; you set the numbers:",
      `- Every group carries ONE <roll actor="First side's actor" mod="+N" dc="N" adv="false">reason</roll>. mod = the actor's relevant attribute/skill bonus plus passives and statuses (0 to +5 for most actors). dc = what the opposition makes it: 6 easy, 9 solid, 12 hard, 15 heroic. adv="true" when circumstances clearly favor the draw, "dis" when they hinder it. The reason cites the sheet entries, in a few words.`,
      "the engine then always fails it"
    );
    var DECK_ORACLE_TIER_RULE = diceFiveTierRule(
      "an Ace that misses",
      "under the target",
      "1-2 under: it half-works, at a cost",
      "meets the target",
      "a joker, or a King that meets the target"
    );
    function deckOracleExample(stakes) {
      return diceExample(stakes, `<roll actor="Kael" mod="+3" dc="9" adv="false">Strength +2, Cleave +1; Goblin A's Nimble hide armor sets 9</roll>`);
    }
    var diceDeck = {
      id: "dice.deck",
      label: "Card deck",
      hint: "Draw from a shuffled deck (kept between rounds) + mod vs a target; jokers are wild.",
      icon: "fa-clone",
      sides: 13,
      options: [{ key: "hand", label: "Cards in hand (party)", type: "number", min: 1, max: 5, default: 3 }],
      beforeRoll: deckBeforeRoll,
      resolve: deckResolve,
      annotate: deckAnnotate,
      oracle: { rules: DECK_ORACLE_RULES, tierRule: DECK_ORACLE_TIER_RULE, example: deckOracleExample }
    };
    var HOMEBREW_DEFAULT_FORMULA = "1d20+mod";
    function homebrewOpts(opts) {
      const o = opts?.["dice.homebrew"] || {};
      const num = (v, d) => Number.isFinite(Number(v)) && String(v ?? "").trim() !== "" && Number(v) >= 0 ? Math.trunc(Number(v)) : d;
      const formula = String(o.formula || "").trim().slice(0, 60) || HOMEBREW_DEFAULT_FORMULA;
      return { formula, crit: num(o.crit, 10), graze: num(o.graze, 2), fumble: num(o.fumble, 10), natural: o.natural !== "off" };
    }
    function homebrewExpr(formula, mod) {
      return String(formula).replace(/\bmod\b/gi, `(${Math.trunc(Number(mod) || 0)})`);
    }
    function homebrewRoll(rng, formula, mod, evalMath) {
      return rollExpr(homebrewExpr(formula, mod), rng, evalMath) || rollExpr(homebrewExpr(HOMEBREW_DEFAULT_FORMULA, mod), rng, evalMath);
    }
    function homebrewKey(rolled, dc, o, impossible) {
      const faces = (rolled.rolls || []).flatMap((x) => x.values);
      const sides = (rolled.rolls || []).flatMap((x) => x.values.map(() => Number(/[dD](\d+)/.exec(x.token)?.[1]) || 0));
      const allMax = faces.length > 0 && faces.every((f, i) => f === sides[i]);
      const allOne = faces.length > 0 && faces.every((f) => f === 1);
      if (impossible) return allOne ? "fumble" : "miss";
      if (o.natural && allMax) return "crit";
      if (o.natural && allOne) return "fumble";
      const total = rolled.value;
      if (total >= dc + o.crit) return "crit";
      if (total >= dc) return "hit";
      if (total >= dc - o.graze) return "graze";
      if (total <= dc - o.fumble) return "fumble";
      return "miss";
    }
    function homebrewUsable(r) {
      return !!r && (r.impossible || Number.isFinite(r.dc));
    }
    function homebrewResolve(ctx, group, roll = {}) {
      const r = group?.roll;
      if (!homebrewUsable(r)) return oracleResolve(ctx, group);
      const o = homebrewOpts(ctx.opts);
      const evalMath = ctx.ops?.evalMath;
      const adv = Math.max(-1, Math.min(1, (Number(r.adv) || 0) + (Number(roll.adv) || 0)));
      const bonus = Math.trunc(Number(roll.bonus) || 0);
      let rolled = homebrewRoll(ctx.rng, o.formula, r.mod, evalMath);
      if (!rolled) return oracleResolve(ctx, group);
      const tries = [rolled];
      if (adv) {
        const other = homebrewRoll(ctx.rng, o.formula, r.mod, evalMath);
        if (other) {
          tries.push(other);
          if (adv > 0 ? other.value > rolled.value : other.value < rolled.value) rolled = other;
        }
      }
      const result = { ...rolled, value: Math.round(rolled.value) + bonus };
      const key22 = homebrewKey(result, r.dc, o, r.impossible);
      const faces = (rolled.rolls || []).flatMap((x) => x.values);
      const shown = `${o.formula}: ${tries.map((t) => Math.round(t.value)).join("/")}${adv > 0 ? " adv" : adv < 0 ? " dis" : ""}`;
      const detail = r.impossible ? `${shown}, impossible` : `${shown}${bonus ? ` ${diceSigned(bonus)}` : ""} = ${result.value} vs DC ${r.dc}`;
      return diceOutcome(group, key22, { roll: result.value, faces, face: faces[0] ?? null, mod: Math.trunc(Number(r.mod) || 0), bonus, dc: r.dc, adv, detail });
    }
    function homebrewAnnotate(group, opts, evalMath) {
      const r = group?.roll;
      if (!homebrewUsable(r) || typeof evalMath !== "function") return;
      const o = homebrewOpts(opts);
      const adv = Math.max(-1, Math.min(1, Number(r.adv) || 0));
      const odds = sampledOdds(group, (rng) => {
        let a = homebrewRoll(rng, o.formula, r.mod, evalMath);
        if (!a) return "miss";
        if (adv) {
          const b = homebrewRoll(rng, o.formula, r.mod, evalMath);
          if (b && (adv > 0 ? b.value > a.value : b.value < a.value)) a = b;
        }
        return homebrewKey({ ...a, value: Math.round(a.value) }, r.dc, o, r.impossible);
      }, `hb${JSON.stringify(o)}`);
      if (odds) group.tiers.forEach((t, i) => {
        t.chance = odds[i];
      });
    }
    function homebrewOracleRules(opts) {
      const o = homebrewOpts(opts);
      return diceRollRules(
        `HARD ROLL RULES — the engine rolls ${o.formula} for the FIRST side of each group (mod = your modifier) against your DC; you set the numbers:`,
        `- Every group carries ONE <roll actor="First side's actor" mod="+N" dc="N" adv="false">reason</roll>. mod = the actor's relevant attribute/skill bonus plus passives and statuses. dc = what the opposition makes it, on the scale of ${o.formula}: an easy feat succeeds most of the time, a hard one rarely. adv="true" when circumstances clearly favor the roll, "dis" when they hinder it. The reason cites the sheet entries, in a few words.`,
        "the engine then always fails it"
      );
    }
    function homebrewTierRule(opts) {
      const o = homebrewOpts(opts);
      return diceFiveTierRule(
        `${o.fumble}+ under the DC${o.natural ? ", or every die showing 1" : ""}`,
        "under the DC",
        `up to ${o.graze} under: it half-works, at a cost`,
        "meets the DC",
        `${o.crit}+ over the DC${o.natural ? ", or every die at its max" : ""}`
      );
    }
    var diceHomebrew = {
      id: "dice.homebrew",
      label: "Homebrew formula",
      hint: "Your own roll formula and tier margins against the oracle's DC.",
      icon: "fa-dice-d20",
      sides: 20,
      options: [
        { key: "formula", label: "Roll formula", type: "text", default: HOMEBREW_DEFAULT_FORMULA, hint: "Dice and arithmetic; mod = the oracle's modifier. Example: 3d6+mod, 2d10+mod." },
        { key: "crit", label: "Critical: DC +", type: "number", min: 0, max: 50, default: 10 },
        { key: "graze", label: "Partial: DC -", type: "number", min: 0, max: 20, default: 2 },
        { key: "fumble", label: "Fumble: DC -", type: "number", min: 0, max: 50, default: 10 },
        { key: "natural", label: "Natural max / 1s", type: "select", default: "on", choices: [["on", "Every die max = critical, every die 1 = fumble"], ["off", "Margins only"]] }
      ],
      resolve: homebrewResolve,
      annotate: homebrewAnnotate,
      oracle: { rules: homebrewOracleRules, tierRule: homebrewTierRule, example: d20OracleExample }
    };
    var LADDER_PHYSICAL = ["Scratched", "Hurt", "Wounded", "Broken"];
    var LADDER_MENTAL = ["Rattled", "Shaken", "Broken"];
    var LADDER_MENTAL_RE = /composure|morale|nerve|will|resolve|sanity|poise|spirit|stress|face/i;
    function ladderSteps(ctx) {
      const custom = String(ctx?.opts?.["cons.ladder"]?.steps || "").split(/[,;>]+/).map((s) => s.trim()).filter(Boolean).slice(0, 8);
      if (custom.length) return custom;
      return LADDER_MENTAL_RE.test(String(ctx?.opts?.stakes || "")) ? LADDER_MENTAL : LADDER_PHYSICAL;
    }
    function ladderIsStakes(ctx, name) {
      const stakes = String(ctx?.opts?.stakes || "Health");
      return !!ctx.ops.match([{ name: stakes }], name) || contestKey(name) === contestKey(stakes);
    }
    function ladderStepCount(ctx, eff, sheet, crit) {
      const rolled = rollExpr(eff.delta ?? eff.value, ctx.rng, ctx.ops.evalMath);
      const value = rolled ? rolled.value : -1;
      if (value >= 0 && eff.delta !== void 0) return -1;
      const entry = ctx.ops.match(sheet?.resources || [], eff.name);
      const max = entry ? ctx.ops.max(sheet, entry) : NaN;
      const heavy = Number.isFinite(max) && max > 0 ? Math.abs(value) >= max / 3 : Math.abs(value) >= 15;
      return 1 + (heavy ? 1 : 0) + (crit ? 1 : 0);
    }
    function ladderEffects(ctx, group, outcome) {
      const base = oracleEffects(ctx, group, outcome);
      const steps = ladderSteps(ctx);
      const firstKey = contestKey(group?.sides?.[0]?.actor);
      const rungs = {};
      const out = [];
      for (const e of base) {
        if (e.kind !== "resource" || !ladderIsStakes(ctx, e.name)) {
          out.push(e);
          continue;
        }
        const found = ctx.ops.sheet(e.target);
        if (!found || found.sheet.pseudo) {
          out.push(e);
          continue;
        }
        const key22 = contestKey(found.sheet.name);
        const by = e.by || group?.sides?.[0]?.actor || "";
        const crit = outcome?.key === "crit" && contestKey(by) === firstKey && key22 !== firstKey;
        const cur = key22 in rungs ? rungs[key22] : Math.max(0, Math.trunc(Number(ctx.contest?.tracks?.[key22]?.harm) || 0));
        const next = Math.max(0, Math.min(steps.length + 1, cur + ladderStepCount(ctx, e, found.sheet, crit)));
        if (next === cur) continue;
        rungs[key22] = next;
        const target = found.sheet.name;
        if (cur >= 1 && cur <= steps.length) out.push({ kind: "status", by, target, name: steps[cur - 1], remove: true });
        if (next >= 1 && next <= steps.length) out.push({ kind: "status", by, target, name: steps[next - 1] });
        out.push({ kind: "track", by, target, name: "harm", value: String(next) });
        if (next > steps.length) out.push({ kind: "state", by, target, name: found.side === "party" ? "ko" : "down" });
      }
      return out;
    }
    function ladderCondition(ctx, sheet) {
      const harm = Math.max(0, Math.trunc(Number(ctx?.contest?.tracks?.[contestKey(sheet?.name)]?.harm) || 0));
      const steps = ladderSteps(ctx);
      return harm >= 1 && harm <= steps.length ? steps[harm - 1].toLowerCase() : "unhurt";
    }
    var consLadder = {
      id: "cons.ladder",
      label: "Harm ladder",
      hint: "Hits become steps down a ladder of statuses (Scratched → Hurt → Wounded → Broken → Out), no numbers.",
      shapes: ["clash"],
      options: [{ key: "steps", label: "Ladder steps", type: "text", default: "", hint: "Comma list, worst last (Out follows it). Empty = Scratched, Hurt, Wounded, Broken (Rattled, Shaken, Broken for Composure-like stakes)." }],
      effects: ladderEffects,
      condition: ladderCondition
    };
    var BREAK_WEAK_RE = /(?:weak(?:ness|nesses)?|vulnerab\w*)\s*(?:to|against|vs\.?|:)?\s*([^.;()\n]+)/gi;
    function breakPips(ctx) {
      const n = Number(ctx?.opts?.["mut.break"]?.pips);
      return Number.isFinite(n) && n >= 1 ? Math.min(9, Math.trunc(n)) : 3;
    }
    function breakMeters(ctx) {
      const m = ctx.contest.meters = ctx.contest.meters && typeof ctx.contest.meters === "object" ? ctx.contest.meters : {};
      if (!m.toughness || typeof m.toughness !== "object") m.toughness = {};
      if (!m.broken || typeof m.broken !== "object") m.broken = {};
      return m;
    }
    function breakRound(ctx) {
      return Number.isFinite(ctx.roundNo) ? ctx.roundNo : Math.trunc(Number(ctx.contest?.round) || 0) + 1;
    }
    function breakWeaknesses(sheet) {
      const texts = [];
      for (const list of [sheet?.passives, sheet?.traits, sheet?.statuses, sheet?.attributes]) {
        for (const e of list || []) texts.push([e?.name, e?.value, e?.description, e?.effect].filter(Boolean).join(" "));
      }
      if (Array.isArray(sheet?.weaknesses)) texts.push(sheet.weaknesses.join(", "));
      else if (sheet?.weaknesses) texts.push(`weak to ${sheet.weaknesses}`);
      const words = /* @__PURE__ */ new Set();
      for (const text of texts) {
        BREAK_WEAK_RE.lastIndex = 0;
        let m;
        while ((m = BREAK_WEAK_RE.exec(String(text))) !== null) {
          for (const w of m[1].split(/,|\/|\band\b|\bor\b/i)) {
            const word = w.trim().toLowerCase().replace(/^(the|a|an)\s+/, "");
            if (word.length >= 3 && word.length <= 24) words.add(word);
          }
        }
      }
      return [...words];
    }
    function breakHits(action, weaknesses) {
      const text = String(action ?? "").toLowerCase();
      return (weaknesses || []).some((w) => text.includes(w));
    }
    function breakIsBroken(ctx, name) {
      const b = breakMeters(ctx).broken[contestKey(name)];
      return Number.isFinite(b) && b < breakRound(ctx);
    }
    function breakBeforeApply(ctx, group, outcome, effects, notes) {
      (group?.sides || []).forEach((sd, i) => {
        if (!breakIsBroken(ctx, sd.actor)) return;
        const key22 = contestKey(sd.actor);
        for (let j = effects.length - 1; j >= 0; j--) if (contestKey(effects[j].by) === key22) effects.splice(j, 1);
        notes.push(`${sd.actor}'s guard is broken: this action is lost`);
        const tier = (group.tiers || [])[outcome?.tierIndex];
        if (i === 0 && tier) tier.outcome = `${sd.actor} reels, broken, and cannot act.`;
      });
    }
    function breakBeforeRoll(ctx, group, roll) {
      const sides = group?.sides || [];
      if (!roll || sides.length < 2) return;
      if (breakIsBroken(ctx, sides[1].actor) && contestSide(ctx, sides[0].actor) === "party") {
        roll.bonus += 2;
        roll.notes.push(`+2: ${sides[1].actor}'s guard is broken`);
      }
    }
    function breakAfterAction(ctx, group, res) {
      const first = group?.sides?.[0];
      const key22 = res?.outcome?.key;
      if (!first || key22 !== "hit" && key22 !== "crit" || contestSide(ctx, first.actor) !== "party") return;
      const hitRec = (res.records || []).find((r) => r.status === "applied" && r.side === "enemy" && contestKey(r.by) === contestKey(first.actor));
      const targetName = hitRec?.target || group.sides[1]?.actor;
      const found = targetName ? ctx.ops.sheet(targetName) : null;
      if (!found || found.side !== "enemy" || found.sheet.pseudo) return;
      const weak = breakWeaknesses(found.sheet);
      if (!weak.length || !breakHits(first.action, weak)) return;
      const m = breakMeters(ctx);
      const tk = contestKey(found.sheet.name);
      if (Number.isFinite(m.broken[tk])) return;
      const full = breakPips(ctx);
      const left = Math.max(0, (Number.isFinite(m.toughness[tk]) ? m.toughness[tk] : full) - (key22 === "crit" ? 2 : 1));
      m.toughness[tk] = left;
      if (left > 0) {
        res.notes.push(`Hit ${found.sheet.name}'s weakness: ${left} of ${full} guard left`);
        return;
      }
      m.broken[tk] = breakRound(ctx);
      res.records.push(applyEffect(ctx, { kind: "status", by: first.actor, target: found.sheet.name, name: "Broken", modifiers: "Defense -4", turns: 1 }));
      res.notes.push(`${found.sheet.name}'s guard broke! Next round it loses its action and is easier to hit`);
    }
    function breakRoundEnd(ctx) {
      const m = breakMeters(ctx);
      const now = breakRound(ctx);
      for (const [k, b] of Object.entries(m.broken)) {
        if (Number.isFinite(b) && b < now) {
          delete m.broken[k];
          delete m.toughness[k];
        }
      }
    }
    function breakOracleState(ctx) {
      const m = breakMeters(ctx);
      const full = breakPips(ctx);
      const parts = [];
      for (const p of ctx.participants || []) {
        if (p.side !== "enemy") continue;
        const found = ctx.ops.sheet(p.name);
        if (!found || found.sheet.pseudo) continue;
        const weak = breakWeaknesses(found.sheet);
        if (!weak.length) continue;
        const k = contestKey(found.sheet.name);
        if (breakIsBroken(ctx, found.sheet.name)) parts.push(`${found.sheet.name}: BROKEN (loses this action, defenses down)`);
        else parts.push(`${found.sheet.name}: toughness ${Number.isFinite(m.toughness[k]) ? m.toughness[k] : full}/${full}, weak to ${weak.join(", ")}`);
      }
      return parts.length ? [`Weakness break: ${parts.join(" · ")}`] : [];
    }
    var mutBreak = {
      id: "mut.break",
      label: "Weakness break",
      hint: "Hitting an enemy's weakness breaks toughness pips; a broken enemy loses its next action.",
      shapes: ["clash"],
      options: [{ key: "pips", label: "Toughness pips", type: "number", min: 1, max: 9, default: 3 }],
      beforeRoll: breakBeforeRoll,
      beforeApply: breakBeforeApply,
      afterAction: breakAfterAction,
      roundEnd: breakRoundEnd,
      oracleState: breakOracleState
    };
    function explodingBeforeRoll(ctx, group, roll) {
      if (roll) roll.explode = true;
    }
    var mutExploding = {
      id: "mut.exploding",
      label: "Exploding dice",
      hint: "Max faces roll again and add (2d6 bands, pools, deck).",
      beforeRoll: explodingBeforeRoll
    };
    var ADV_BAD_RE = /\b(dazed|stunned|blind\w*|prone|off-balance|staggered|pinned|exhausted|frightened|terrified|poisoned|restrained|grappled|slowed|fumbled|backlash|overwhelmed|confused|shaken|broken|wounded)\b/i;
    var ADV_GOOD_RE = /\b(blessed|hasted|inspired|hidden|invisible|focused|empowered|heroic|aided|guided)\b/i;
    function advStatusWords(ctx, name) {
      const found = ctx.ops.sheet(name);
      return (found?.sheet?.statuses || []).map((s) => String(s?.name || ""));
    }
    function advantageRoundStart(ctx, groups) {
      const flank = {};
      for (const g of groups || []) {
        const [a, b] = g?.sides || [];
        if (!a || !b || contestSide(ctx, a.actor) !== "party" || contestSide(ctx, b.actor) !== "enemy") continue;
        const k = contestKey(b.actor);
        flank[k] = (flank[k] || 0) + 1;
      }
      ctx.flank = flank;
    }
    function advantageBeforeRoll(ctx, group, roll) {
      const [a, b] = group?.sides || [];
      if (!a || !roll) return;
      let delta = 0;
      const why = [];
      const own = advStatusWords(ctx, a.actor);
      const bad = own.find((s) => ADV_BAD_RE.test(s));
      const good = own.find((s) => ADV_GOOD_RE.test(s));
      if (bad) {
        delta--;
        why.push(`${a.actor} is ${bad}`);
      }
      if (good) {
        delta++;
        why.push(`${a.actor} is ${good}`);
      }
      if (b) {
        const hindered = advStatusWords(ctx, b.actor).find((s) => ADV_BAD_RE.test(s));
        if (hindered) {
          delta++;
          why.push(`${b.actor} is ${hindered}`);
        }
        if (contestSide(ctx, a.actor) === "party" && (ctx.flank?.[contestKey(b.actor)] || 0) >= 2) {
          delta++;
          why.push(`flanking ${b.actor}`);
        }
      }
      if (!delta) return;
      const step = delta > 0 ? 1 : -1;
      roll.adv += step;
      roll.notes.push(`${step > 0 ? "Advantage" : "Disadvantage"}: ${why.join(", ")}`);
    }
    var mutAdvantage = {
      id: "mut.advantage",
      label: "Advantage",
      hint: "Statuses and flanking make rolls roll twice, keeping the best or worst.",
      roundStart: advantageRoundStart,
      beforeRoll: advantageBeforeRoll
    };
    var MORALE_STAT_RE = /^(morale|courage|nerve|will|willpower|resolve|bravery)$/i;
    var MORALE_WORDS = { fled: "fled", yielded: "yielded" };
    function moraleTarget(ctx) {
      const n = Number(ctx?.opts?.["mut.morale"]?.target);
      return Number.isFinite(n) && n >= 1 ? Math.min(30, Math.trunc(n)) : 10;
    }
    function moraleBonus(sheet) {
      const stat = (sheet?.attributes || []).find((a) => MORALE_STAT_RE.test(String(a?.name || "").trim()));
      const n = Number(stat?.value);
      return Number.isFinite(n) ? Math.max(-5, Math.min(10, Math.trunc(n))) : 0;
    }
    function moraleRatio(ctx, sheet) {
      const entry = ctx.stakes ? ctx.stakes(sheet) : null;
      if (!entry) return null;
      const max = ctx.ops.max(sheet, entry);
      const min = Number.isFinite(+entry.min) ? +entry.min : 0;
      if (!Number.isFinite(max) || max <= min) return null;
      return ((Number(entry.value) || 0) - min) / (max - min);
    }
    function moraleAfterAction(ctx, group, res) {
      const m = ctx.contest.meters = ctx.contest.meters && typeof ctx.contest.meters === "object" ? ctx.contest.meters : {};
      if (!m.morale || typeof m.morale !== "object") m.morale = {};
      const testing = /* @__PURE__ */ new Map();
      for (const r of res.records || []) {
        if (r.kind !== "resource" || r.status !== "applied" || r.side !== "enemy" || !(r.applied < 0)) continue;
        const found = ctx.ops.sheet(r.target);
        if (!found || found.sheet.pseudo) continue;
        const stakes = ctx.stakes ? ctx.stakes(found.sheet) : null;
        if (!stakes || contestKey(stakes.name) !== contestKey(r.name)) continue;
        const ratio = moraleRatio(ctx, found.sheet);
        const k = contestKey(found.sheet.name);
        if (ratio !== null && ratio < 0.5 && !m.morale[k]) {
          m.morale[k] = 1;
          testing.set(k, { name: found.sheet.name, why: "hurt" });
        }
      }
      if ((res.fell || []).some((f) => f.side === "enemy")) {
        for (const p of ctx.participants || []) {
          if (p.side !== "enemy" || outStateOf(ctx, p.name)) continue;
          const k = contestKey(p.name);
          if (!testing.has(k)) testing.set(k, { name: p.name, why: "an ally fell" });
        }
      }
      const target = moraleTarget(ctx);
      for (const { name, why } of testing.values()) {
        const found = ctx.ops.sheet(name);
        if (!found || found.sheet.pseudo || found.side !== "enemy" || outStateOf(ctx, name)) continue;
        const face = rollDie(ctx.rng, 20);
        const total = face + moraleBonus(found.sheet);
        if (total >= target) {
          res.notes.push(`${found.sheet.name} keeps their nerve (${why}): rolled ${total}, needed ${target}`);
          continue;
        }
        const ratio = moraleRatio(ctx, found.sheet);
        const mode = ratio !== null && ratio < 0.25 ? "yielded" : "fled";
        const rec = applyEffect(ctx, { kind: "state", by: found.sheet.name, target: found.sheet.name, name: mode, reason: "morale" });
        if (rec.status !== "applied") continue;
        res.records.push(rec);
        res.fell.push({ name: found.sheet.name, side: "enemy", mode, word: MORALE_WORDS[mode] });
        res.notes.push(`${found.sheet.name} loses their nerve (${why}) and ${mode === "fled" ? "flees" : "gives up"}: rolled ${total}, needed ${target}`);
      }
    }
    var mutMorale = {
      id: "mut.morale",
      label: "Morale",
      hint: "Enemies test their nerve when badly hurt or when an ally falls; failing, they flee or yield.",
      shapes: ["clash"],
      options: [{ key: "target", label: "Nerve target (d20)", type: "number", min: 1, max: 30, default: 10 }],
      afterAction: moraleAfterAction
    };
    var RANGE_WORDS = ["engaged", "near", "far"];
    var RANGE_AMMO_RE = /\b(ammo|ammunition|arrows?|bullets?|bolts?|shells?|rounds|darts?|quiver|magazine|cartridges?)\b/i;
    function rangeWord(r) {
      return r === null ? "unset" : RANGE_WORDS[r];
    }
    function rangeIsMelee(action, actor, effects) {
      if (critTag(action) !== "melee") return false;
      const me = contestKey(actor);
      return !effects.some((e) => e.kind === "resource" && contestKey(e.target) === me && RANGE_AMMO_RE.test(String(e.name || "")));
    }
    var RANGE_CLOSE_RE = /\b(advanc\w*|close in|close the distance|charg\w*|rush\w*|approach\w*|step in|lunge\w*|leap at)\b/i;
    var RANGE_BACK_RE = /\b(retreat\w*|back away|back off|fall back|disengag\w*|withdraw\w*|step back|kite|kiting)\b/i;
    var RANGE_CHARGE_RE = /\b(charg\w*|lunge\w*|leap at)\b/i;
    function rangeStart(ctx) {
      const s = String(ctx?.opts?.["mut.range"]?.start || "scene");
      const i = RANGE_WORDS.indexOf(s);
      return i === -1 ? null : i;
    }
    function rangeTrackDefault(ctx, tname) {
      return tname === "range" ? rangeStart(ctx) ?? void 0 : void 0;
    }
    function rangeOf(ctx, name) {
      const raw = ctx.contest?.tracks?.[contestKey(name)]?.range;
      const v = Number(raw);
      return raw !== void 0 && raw !== null && Number.isFinite(v) ? Math.max(0, Math.min(2, Math.trunc(v))) : rangeStart(ctx);
    }
    function rangeEnemy(ctx, group, effects) {
      const first = group.sides[0];
      if (contestSide(ctx, first.actor) === "enemy") return first.actor;
      const b = group.sides[1];
      if (b && contestSide(ctx, b.actor) === "enemy") return b.actor;
      const hit = effects.find((e) => contestKey(e.by) === contestKey(first.actor) && contestSide(ctx, e.target) === "enemy");
      return hit?.target || null;
    }
    function rangeBeforeApply(ctx, group, outcome, effects, notes) {
      const first = group?.sides?.[0];
      if (!first) return;
      const enemy = rangeEnemy(ctx, group, effects);
      if (!enemy) return;
      const r = rangeOf(ctx, enemy);
      const action = String(first.action || "");
      const enemyKey = contestKey(enemy);
      const oracleMoved = effects.some((e) => e.kind === "track" && contestKey(e.name) === "range" && contestKey(e.target) === enemyKey);
      const move = (to, line) => {
        if (!oracleMoved) effects.push({ kind: "track", by: first.actor, target: enemy, name: "range", value: String(to) });
        const tier = (group.tiers || [])[outcome?.tierIndex];
        if (line && tier) tier.outcome = line;
      };
      const mine = contestKey(first.actor);
      const mySide = contestSide(ctx, first.actor);
      const isBlow = (e) => contestKey(e.by) === mine && (e.kind === "resource" || e.kind === "status") && contestSide(ctx, e.target) && contestSide(ctx, e.target) !== mySide;
      const melee = rangeIsMelee(action, first.actor, effects);
      if (RANGE_BACK_RE.test(action)) {
        if (r === null || r < 2) move(r === null ? 2 : r + 1, "");
        return;
      }
      if (r === 0) return;
      if (r === null) {
        if (melee && effects.some(isBlow) || RANGE_CLOSE_RE.test(action)) move(0, "");
        return;
      }
      if (RANGE_CHARGE_RE.test(action) && r === 1) {
        move(0, "");
        return;
      }
      if (melee && effects.some(isBlow)) {
        for (let i = effects.length - 1; i >= 0; i--) if (isBlow(effects[i])) effects.splice(i, 1);
        move(r - 1, `${first.actor} closes in${mySide === "enemy" ? "" : ` on ${enemy}`} instead of striking.`);
        return;
      }
      if (RANGE_CLOSE_RE.test(action)) move(r - 1, "");
    }
    function rangeOracleState(ctx) {
      const parts = (ctx.participants || []).filter((p) => p.side === "enemy").map((p) => `${p.name} ${rangeWord(rangeOf(ctx, p.name))}`);
      return parts.length ? [`Range bands (from the party): ${parts.join(" · ")}`] : [];
    }
    var RANGE_ORACLE_RULES = [
      `RANGE BANDS: each enemy is engaged, near, far or unset from the party (see <contest_state>). Unset = judge the distance from the scene: if they are already fighting hand to hand, melee lands. Melee needs engaged: a melee attack from near or far only closes in (the engine applies that, so write such a group's tiers as the approach). Ranged attacks and spells work at any band. A tier that changes the distance (or sets an unset one) writes <effect target="Enemy" track="range" value="0|1|2"/> (0 engaged, 1 near, 2 far).`
    ];
    var mutRange = {
      id: "mut.range",
      label: "Range bands",
      hint: "Engaged / near / far: melee from too far spends the action closing in.",
      shapes: ["clash"],
      options: [{ key: "start", label: "Enemies start", type: "select", default: "scene", choices: [["scene", "From the scene"], ["engaged", "Engaged"], ["near", "Near"], ["far", "Far"]] }],
      beforeApply: rangeBeforeApply,
      trackDefault: rangeTrackDefault,
      oracleState: rangeOracleState,
      oracleRules: RANGE_ORACLE_RULES
    };
    function chainMax(ctx) {
      const n = Number(ctx?.opts?.["mut.chain"]?.max);
      return Number.isFinite(n) && n >= 1 ? Math.min(10, Math.trunc(n)) : 3;
    }
    function chainMeters(ctx) {
      const m = ctx.contest.meters = ctx.contest.meters && typeof ctx.contest.meters === "object" ? ctx.contest.meters : {};
      if (!m.chain || typeof m.chain !== "object") m.chain = {};
      return m.chain;
    }
    function chainBeforeRoll(ctx, group, roll) {
      const [a, b] = group?.sides || [];
      if (!a || !b || !roll) return;
      const c = chainMeters(ctx)[contestKey(a.actor)];
      if (!c || c.target !== contestKey(b.actor) || !(c.n > 0)) return;
      const bonus = Math.min(chainMax(ctx), c.n);
      roll.bonus += bonus;
      roll.notes.push(`+${bonus} combo: kept hitting the same target`);
    }
    function chainAfterAction(ctx, group, res) {
      const a = group?.sides?.[0];
      if (!a || !res?.outcome) return;
      const chains = chainMeters(ctx);
      const ak = contestKey(a.actor);
      const hitRec = (res.records || []).find((r) => r.status === "applied" && contestKey(r.by) === ak && contestKey(r.target) !== ak && r.kind === "resource");
      const target = contestKey(group.sides[1]?.actor || hitRec?.target || "");
      const landed = res.outcome.key === "hit" || res.outcome.key === "crit";
      if (!landed || !target) {
        delete chains[ak];
        return;
      }
      const prev = chains[ak];
      chains[ak] = { target, n: prev && prev.target === target ? prev.n + 1 : 1 };
    }
    var mutChain = {
      id: "mut.chain",
      label: "Combo chains",
      hint: "Consecutive hits on the same target stack +1 each (rules that read a roll bonus).",
      shapes: ["clash"],
      options: [{ key: "max", label: "Max chain bonus", type: "number", min: 1, max: 10, default: 3 }],
      beforeRoll: chainBeforeRoll,
      afterAction: chainAfterAction
    };
    var LIMIT_ULT_RE = /\b(ultimate|limit break|finisher|overdrive|final (?:strike|spurt|form|move)|trump card)\b/i;
    function limitMax(ctx) {
      const n = Number(ctx?.opts?.["mut.limit"]?.max);
      return Number.isFinite(n) && n >= 2 ? Math.min(30, Math.trunc(n)) : 10;
    }
    function limitGauges(ctx) {
      const m = ctx.contest.meters = ctx.contest.meters && typeof ctx.contest.meters === "object" ? ctx.contest.meters : {};
      if (!m.limit || typeof m.limit !== "object") m.limit = {};
      return m.limit;
    }
    function limitFill(ctx, name, n) {
      const g = limitGauges(ctx);
      const k = contestKey(name);
      g[k] = Math.min(limitMax(ctx), (Number(g[k]) || 0) + n);
    }
    function limitIsUltimate(action) {
      return LIMIT_ULT_RE.test(String(action ?? ""));
    }
    function limitBeforeRoll(ctx, group, roll) {
      const a = group?.sides?.[0];
      if (!a || !roll || contestSide(ctx, a.actor) !== "party" || !limitIsUltimate(a.action)) return;
      const g = limitGauges(ctx);
      const k = contestKey(a.actor);
      const max = limitMax(ctx);
      if ((Number(g[k]) || 0) < max) {
        roll.notes.push(`Ultimate not charged yet (${Number(g[k]) || 0}/${max})`);
        return;
      }
      g[k] = 0;
      roll.adv += 1;
      roll.bonus += 3;
      roll.notes.push("Ultimate unleashed!");
      (ctx.limitSpent = ctx.limitSpent || /* @__PURE__ */ new Set()).add(k);
    }
    function limitAfterAction(ctx, group, res) {
      for (const r of res?.records || []) {
        if (r.kind !== "resource" || r.status !== "applied" || r.side !== "party" || !(r.applied < 0)) continue;
        if (contestKey(r.by) === contestKey(r.target)) continue;
        const found = ctx.ops.sheet(r.target);
        const stakes = found && ctx.stakes ? ctx.stakes(found.sheet) : null;
        if (!stakes || contestKey(stakes.name) !== contestKey(r.name)) continue;
        const enemyCrit = res.outcome?.key === "fumble" && contestSide(ctx, group.sides[0]?.actor) === "party";
        limitFill(ctx, r.target, enemyCrit ? 3 : 2);
      }
      const a = group?.sides?.[0];
      const key22 = res?.outcome?.key;
      if (a && contestSide(ctx, a.actor) === "party" && (key22 === "miss" || key22 === "fumble") && !ctx.limitSpent?.has(contestKey(a.actor))) {
        limitFill(ctx, a.actor, 1);
      }
    }
    function limitRoundEnd(ctx) {
      const id = ctx.shape?.id;
      if (id !== "shape.race" && id !== "shape.scores") return;
      const order = id === "shape.race" ? raceOrder(ctx) : scoresRanking(ctx);
      const lead = order.find((r) => !r.out);
      for (const r of order) {
        if (r.out || r.side !== "party" || r === lead) continue;
        if (id === "shape.race" ? r.progress < lead.progress : r.score < lead.score) limitFill(ctx, r.name, 1);
      }
    }
    function limitRows(ctx) {
      const g = limitGauges(ctx);
      const max = limitMax(ctx);
      const seen = /* @__PURE__ */ new Set();
      const rows = [];
      for (const p of ctx.participants || []) {
        const k = contestKey(p.name);
        if (p.side !== "party" || seen.has(k)) continue;
        seen.add(k);
        rows.push({ name: p.name, value: Math.max(0, Number(g[k]) || 0), max });
      }
      return rows;
    }
    function limitOracleState(ctx) {
      const rows = limitRows(ctx);
      if (!rows.length) return [];
      return [`Limit gauges: ${rows.map((r) => `${r.name} ${r.value >= r.max ? "FULL (an ultimate is allowed)" : `${r.value}/${r.max}`}`).join(" · ")}`];
    }
    function limitHud(ctx) {
      const rows = limitRows(ctx);
      if (!rows.length) return null;
      const top = Math.max(...rows.map((r) => r.value));
      return { label: "Limit", value: top, max: limitMax(ctx), text: rows.map((r) => `${r.name} ${r.value}/${r.max}`).join(" · ") };
    }
    var LIMIT_ORACLE_RULES = [
      "LIMIT GAUGES: an action named Ultimate, Limit break, Finisher or Overdrive is only possible for a party member whose gauge is FULL in <contest_state>; for anyone else treat it like an unknown ability. A full-gauge ultimate is the actor's strongest move: its success tiers hit harder than any normal skill."
    ];
    var mutLimit = {
      id: "mut.limit",
      label: "Limit gauge",
      hint: "Getting hurt or falling behind fills a gauge; full, it unlocks an Ultimate.",
      options: [{ key: "max", label: "Gauge size", type: "number", min: 2, max: 30, default: 10 }],
      beforeRoll: limitBeforeRoll,
      afterAction: limitAfterAction,
      roundEnd: limitRoundEnd,
      oracleState: limitOracleState,
      oracleRules: LIMIT_ORACLE_RULES,
      hud: limitHud
    };
    function clocksList(ctx) {
      const raw = String(ctx?.opts?.["mut.clocks"]?.list || "");
      const out = [];
      for (const part of raw.split(/[,;\n]+/)) {
        const m = /^\s*(.+?)\s*(?::\s*(\d+))?\s*$/.exec(part);
        if (!m || !m[1]) continue;
        const name = m[1].slice(0, 60);
        const key22 = contestKey(name);
        if (!key22 || out.some((c) => c.key === key22)) continue;
        out.push({ name, key: key22, size: Math.max(2, Math.min(12, Number(m[2]) || 4)) });
      }
      return out.slice(0, 4);
    }
    function clocksDone(ctx) {
      const m = ctx.contest.meters = ctx.contest.meters && typeof ctx.contest.meters === "object" ? ctx.contest.meters : {};
      if (!m.clocksDone || typeof m.clocksDone !== "object") m.clocksDone = {};
      return m.clocksDone;
    }
    function clocksRoundStart(ctx) {
      ctx.sceneTracks = [...ctx.sceneTracks || [], ...clocksList(ctx).map((c) => c.key)];
    }
    function clocksRoundEnd(ctx) {
      const done = clocksDone(ctx);
      ctx.contest.tracks = ctx.contest.tracks || {};
      const scene2 = ctx.contest.tracks[CONTEST_SCENE_KEY] = ctx.contest.tracks[CONTEST_SCENE_KEY] || {};
      ctx.clockEvents = [];
      const parts = [];
      for (const c of clocksList(ctx)) {
        if (done[c.key]) continue;
        const value = Math.max(0, Math.min(c.size, trackValue(ctx.contest, CONTEST_SCENE_KEY, c.key) + 1));
        scene2[c.key] = value;
        parts.push(`${c.name} ${value}/${c.size}`);
        if (value >= c.size) {
          done[c.key] = true;
          ctx.clockEvents.push(c.name);
        }
      }
      if (parts.length) ctx.notes.push(`Countdowns (something happens when one fills): ${parts.join(", ")}`);
    }
    function clocksStoryEvents(ctx) {
      return (ctx.clockEvents || []).map((name) => `${name.replace(/[.!]+$/, "")}.`);
    }
    function clocksOracleState(ctx) {
      const done = clocksDone(ctx);
      const parts = clocksList(ctx).map((c) => done[c.key] ? `${c.name}: happened` : `${c.name} ${trackValue(ctx.contest, CONTEST_SCENE_KEY, c.key)}/${c.size}`);
      return parts.length ? [`Side clocks (each ticks once per round): ${parts.join(" · ")}`] : [];
    }
    function clocksHud(ctx) {
      const done = clocksDone(ctx);
      const next = clocksList(ctx).find((c) => !done[c.key]);
      if (!next) return null;
      const value = trackValue(ctx.contest, CONTEST_SCENE_KEY, next.key);
      return { label: next.name, value, max: next.size, text: `${value}/${next.size}` };
    }
    var CLOCKS_ORACLE_RULES = [
      `SIDE CLOCKS: <contest_state> lists the scene's side clocks; each ticks once per round on its own. A tier whose action clearly hastens or delays one writes <effect target="Scene" track="Clock name" delta="+1"/> (or -1).`
    ];
    var mutClocks = {
      id: "mut.clocks",
      label: "Side clocks",
      hint: "Side objectives tick each round; a full clock happens in the story.",
      options: [{ key: "list", label: "Clocks", type: "text", default: "", hint: "Name: segments, comma separated. Example: Reinforcements arrive: 4, The bridge collapses: 6" }],
      roundStart: clocksRoundStart,
      roundEnd: clocksRoundEnd,
      storyEvents: clocksStoryEvents,
      oracleState: clocksOracleState,
      oracleRules: CLOCKS_ORACLE_RULES,
      hud: clocksHud
    };
    function deathsDoorTarget(ctx) {
      const n = Number(ctx?.opts?.["mut.deaths_door"]?.target);
      return Number.isFinite(n) && n >= 2 ? Math.min(20, Math.trunc(n)) : 10;
    }
    function deathsDoorAfterAction(ctx, group, res) {
      const m = ctx.contest.meters = ctx.contest.meters && typeof ctx.contest.meters === "object" ? ctx.contest.meters : {};
      if (!m.deathsDoor || typeof m.deathsDoor !== "object") m.deathsDoor = {};
      const target = deathsDoorTarget(ctx);
      for (const f of [...res.fell || []]) {
        const key22 = contestKey(f.name);
        if (f.side !== "party" || f.mode !== "ko" || m.deathsDoor[key22]) continue;
        m.deathsDoor[key22] = true;
        const face = rollDie(ctx.rng, 20);
        if (face < target) {
          res.notes.push(`${f.name} tries to hang on (rolled ${face}, needed ${target}) and falls`);
          continue;
        }
        delete ctx.out[key22];
        res.fell.splice(res.fell.indexOf(f), 1);
        res.records = (res.records || []).filter((r) => !(r.kind === "state" && r.status === "applied" && contestKey(r.target) === key22));
        const found = ctx.ops.sheet(f.name);
        const entry = found && ctx.stakes ? ctx.stakes(found.sheet) : null;
        if (entry) {
          const min = Number.isFinite(+entry.min) ? +entry.min : 0;
          const before = Number(entry.value) || 0;
          entry.value = Math.max(before, min + 1);
          if (entry.value !== before) res.records.push({ kind: "resource", by: f.name, target: found.sheet.name, side: "party", name: entry.name, status: "applied", before, after: entry.value, applied: entry.value - before, min });
        }
        if (found && ctx.ops.setStatus(found.sheet, { name: "Death's Door", modifiers: "", effect: "Barely standing" })) {
          res.records.push({ kind: "status", by: f.name, target: found.sheet.name, side: "party", name: "Death's Door", status: "applied" });
        }
        res.notes.push(`${f.name} hangs on at death's door (rolled ${face}, needed ${target})`);
      }
    }
    var mutDeathsDoor = {
      id: "mut.deaths_door",
      label: "Death's door",
      hint: "The first time a party member would be knocked out, a d20 roll can keep them standing.",
      shapes: ["clash"],
      options: [{ key: "target", label: "Roll needed (d20)", type: "number", min: 2, max: 20, default: 10 }],
      afterAction: deathsDoorAfterAction
    };
    var CONTEST_MODULES = {
      "shape.clash": shapeClash,
      "shape.race": shapeRace,
      "shape.scores": shapeScores,
      "shape.challenge": shapeChallenge,
      "turn.simultaneous": turnSimultaneous,
      "turn.initiative": turnInitiative,
      "turn.phases": turnPartyPhase,
      "turn.timeline": turnTimeline,
      "turn.ap": turnAp,
      "turn.duel": turnDuel,
      "turn.player_facing": turnPlayerFacing,
      "dice.oracle": diceOracle,
      "dice.d20": diceD20,
      "dice.bands_2d6": diceBands2d6,
      "dice.pool": dicePool,
      "dice.percentile": dicePercentile,
      "dice.step": diceStep,
      "dice.deck": diceDeck,
      "dice.homebrew": diceHomebrew,
      "cons.oracle": consOracle,
      "cons.track": consTrack,
      "cons.ladder": consLadder,
      "mut.escalation": mutEscalation,
      "mut.crit_effects": mutCritEffects,
      "mut.momentum": mutMomentum,
      "mut.phases": mutPhases,
      "mut.spurt": mutSpurt,
      "mut.drafting": mutDrafting,
      "mut.judges": mutJudges,
      "mut.advantage": mutAdvantage,
      "mut.exploding": mutExploding,
      "mut.range": mutRange,
      "mut.chain": mutChain,
      "mut.break": mutBreak,
      "mut.limit": mutLimit,
      "mut.clocks": mutClocks,
      "mut.morale": mutMorale,
      "mut.deaths_door": mutDeathsDoor
    };
    var CONTEST_PRESETS = {
      clash: {
        universal: { label: "Universal", shape: "shape.clash", turn: "turn.simultaneous", dice: "dice.oracle", consequence: "cons.oracle", mutators: [] },
        heroic: { label: "Heroic", shape: "shape.clash", turn: "turn.initiative", dice: "dice.d20", consequence: "cons.oracle", mutators: ["mut.escalation", "mut.crit_effects", "mut.momentum"] },
        gritty: { label: "Gritty", shape: "shape.clash", turn: "turn.simultaneous", dice: "dice.pool", consequence: "cons.ladder", mutators: ["mut.advantage", "mut.morale"] },
        story: { label: "Story-first", shape: "shape.clash", turn: "turn.player_facing", dice: "dice.bands_2d6", consequence: "cons.oracle", mutators: ["mut.clocks"] },
        tactical: { label: "Tactical", shape: "shape.clash", turn: "turn.timeline", dice: "dice.step", consequence: "cons.oracle", mutators: ["mut.range", "mut.chain", "mut.break"] },
        duelist: { label: "Duelist", shape: "shape.clash", turn: "turn.duel", dice: "dice.step", consequence: "cons.ladder", mutators: ["mut.momentum", "mut.exploding"] },
        legacy: { label: "Legacy", legacy: true, shape: "shape.clash" }
      },
      race: {
        universal: { label: "Universal race", shape: "shape.race", turn: "turn.simultaneous", dice: "dice.oracle", consequence: "cons.track", mutators: ["mut.phases"] },
        classic: { label: "Classic race", shape: "shape.race", turn: "turn.simultaneous", dice: "dice.oracle", consequence: "cons.track", mutators: ["mut.phases", "mut.spurt", "mut.drafting"] },
        percentile: { label: "Race (percentile)", shape: "shape.race", turn: "turn.simultaneous", dice: "dice.percentile", consequence: "cons.track", mutators: ["mut.phases", "mut.spurt", "mut.drafting", "mut.limit"] }
      },
      scores: {
        universal: { label: "Universal contest", shape: "shape.scores", turn: "turn.simultaneous", dice: "dice.oracle", consequence: "cons.track", mutators: ["mut.judges"] }
      },
      challenge: {
        universal: { label: "Universal challenge", shape: "shape.challenge", turn: "turn.simultaneous", dice: "dice.oracle", consequence: "cons.track", mutators: [] }
      }
    };
    var CONTEST_DEFAULT_PRESET = { clash: "universal", race: "universal", scores: "universal", challenge: "universal" };
    function contestKindEnabled(rulesets, kind) {
      if (kind === "clash") return true;
      if (!CONTEST_PRESETS[kind]) return false;
      return rulesets?.[kind]?.opts?.enabled !== "off";
    }
    function enabledContestKinds(rulesets) {
      return Object.keys(CONTEST_PRESETS).filter((k) => contestKindEnabled(rulesets, k));
    }
    var CONTEST_SLOTS = ["shape", "turn", "dice", "consequence"];
    function resolveRuleset(rulesets, kind = "clash", fallbackPreset = null) {
      const presets = CONTEST_PRESETS[kind] || CONTEST_PRESETS.clash;
      const raw = (rulesets && typeof rulesets === "object" ? rulesets[kind] : null) || {};
      const presetId = presets[raw.preset] ? raw.preset : presets[fallbackPreset] ? fallbackPreset : CONTEST_DEFAULT_PRESET[kind] || "universal";
      const preset = presets[presetId];
      const out = { kind, preset: presetId, legacy: !!preset.legacy, mutators: [], opts: {} };
      for (const slot of CONTEST_SLOTS) {
        const pick2 = raw[slot] && CONTEST_MODULES[raw[slot]] ? raw[slot] : preset[slot];
        out[slot] = CONTEST_MODULES[pick2] || null;
      }
      out.mutators = (Array.isArray(raw.mutators) ? raw.mutators : preset.mutators || []).map((id) => CONTEST_MODULES[id]).filter(Boolean);
      out.opts = raw.opts && typeof raw.opts === "object" ? raw.opts : {};
      return out;
    }
    var defaultSettings = {
      auto_inject: true,
      enabled: true,
      // Match Game Manager 1.75 on first use. Saved preferences win.
      auto_update: true,
      // Track completed exchanges automatically.
      debug_mode: false,
      open_panel_on_start: true,
      feature_bubble_button: true,
      // Mobile-friendly floating bubble that toggles the panel (fades into a ghost when unused).
      bubble_pos: { x: null, y: null },
      // Saved bubble position (null = default bottom-right corner).
      feature_hotbar: true,
      // Action hotbar above the input bar: Skills/Items pills with per-character drawers and direct game actions.
      ui_quick_button: true,
      // Footer quick battle button (inject/quickBattle.js).
      ui_router_button: true,
      // Footer router heat button (inject/routerHeat.js; also needs router_heat).
      // Pre-pass router — LLM judges every fresh action instead of keyword triggers.
      pre_pass: true,
      // Router heat (inject/routerHeat.js): the router may go cold (skip the
      // pre-pass) by button or the tracker's call. Off = always hot, no button.
      router_heat: false,
      // Scenario Setup Wizard — one-button LLM bootstrap of the tracked setup.
      feature_setup_wizard: true,
      max_party_size: 6,
      // Full character sheets the wizard may propose; extra allies go to the roster.
      wizard_chat_messages: 1,
      // Recent chat messages included as wizard context.
      // Character Creator — Add Character modal: instant copy from a reference
      // character or preset, or an LLM-generated sheet with a review page.
      feature_character_creator: true,
      // Spawn review — when the post-pass tracker detects a NEW character or
      // enemy (<new_characters> tag), queue a review chip instead of
      // auto-creating a minimal sheet: clicking it generates the full sheet
      // and opens the review page. Requires Character Creator + Agentic updates.
      feature_spawn_review: true,
      // Deep context — send character card, persona, author's note and activated
      // World Info to the extension's LLMs (wizard + pre/post pass). Off by
      // default: it raises the token cost of every call.
      deep_context: true,
      // Deep context for the specialist engines (dice roller + transactions)
      // only — separate toggle since those calls are frequent and cheap.
      deep_context_engines: false,
      // Agentic feature toggles — every feature can be disabled separately.
      feature_warnings: true,
      // AI-managed warnings (panel note + low-priority injection).
      feature_dice: true,
      // Dice rolls (pre-master LLM on skill mentions).
      feature_transactions: true,
      // Fair-use transactions (pre-master LLM on shared resource mentions).
      feature_injection: true,
      // {{gamemaster-*}} macros inject warnings/context into prompts.
      cache_first: true,
      // Low-priority block = persistent state only; per-turn context rides in the high-priority macro.
      feature_enemies: true,
      // Context-based enemies (AI-managed sheets, archived when irrelevant).
      feature_rewrite: true,
      // Pre-pass rewrites vague/contradictory actions (highlighted tag + high-priority injection).
      feature_skill_suggest: true,
      // Pre-pass suggests a tracked skill that fits the action (high-priority narration hint).
      feature_progression: true,
      // EXP/levels/skill points (per-scenario curve, <grant_exp> tool tag).
      feature_skill_tree: true,
      // Per-character skill trees (LLM-generated segments, unlocked with skill points).
      feature_combat: true,
      // Combat rounds: opposition + oracle + seeded dice, effects committed before the story runs (core/contest/).
      feature_ally_ai: true,
      // Uncommanded party members act in combat rounds (decided by the pre-pass; Legacy: the ALLY AI call).
      combat_legacy: false,
      // Legacy combat pipeline (ally AI + enemy AI + clash resolver; the tracker reads damage from the narration). Transition only.
      contest_preset: "universal",
      // Combat rules for chats without their own ruleset (core/contest/registry.js CONTEST_PRESETS.clash).
      combat_max_enemy_actions: 6,
      // Sanity cap on enemy actions per combat round.
      combat_rich_clash_ui: false,
      // Rich clash bubble: face-off title, role chips, VS badge. Off = simple layout.
      deterministic_clashes: false,
      // Legacy combat only. Clash resolver commits sheet-derived damage expressions, costs and statuses into the tier outcome lines (tracker applies them exactly). Off = descriptive outcomes only.
      roll_attachment: true,
      // Roll/combat results render as file-style chips under the player's message.
      roll_duration: 1600,
      // Dice roll animation length in ms (a random ±200ms variation is added per roll).
      feature_death: true,
      // Permadeath: the post-pass may kill characters (<deaths> tag); only the user revives.
      feature_roster_rotation: false,
      // The post-pass tracker benches party characters no longer in the scene with the player and recalls benched ones who rejoin (up to the party cap).
      feature_wi_ordering: false,
      // WI character ordering (inject/wiOrdering.js): party members' entries in the global/character lorebooks are forced within the host budget, for that generation only.
      feature_bonds: false,
      // Bonds: NPC feelings toward the player (scenario-defined bars moved only by bond statuses). On in the Romance / Slice of life modes.
      feature_chrono: false,
      // Time: world clock (deltas after the anchor), daily schedules of the present cast, plans made in the story — kept by the post-pass. On in every mode preset.
      // Per-chat feature modes (core/features.js). The feature_* flags above and
      // the tab toggles below are the GLOBAL defaults ("Custom" mode); each chat
      // may pick a mode preset and override single toggles.
      default_mode: "custom",
      tab_inventory: true,
      tab_skills: true,
      tab_passives: true,
      tab_statuses: true,
      tab_shared: true,
      // Resource Manager tab (shared party resources).
      tab_custom: true,
      // Standing instructions injected verbatim into the specialists' prompt
      // contexts (summaries, clock times, chronograms, house rules...).
      custom_instructions: { pre: "", post: "" },
      // Deep context outlet filter (outlets only — plain WI text is untouched).
      // "blacklist" injects every outlet except the listed ones (empty list =
      // all), "whitelist" injects only the listed ones, "off" skips lorebook /
      // outlet parsing in deep context entirely.
      deep_context_outlet_mode: "whitelist",
      deep_context_outlet_list: "",
      // Comma-separated outlet names for the filter above.
      // Show all to Wizard — wizard-family calls (scenario creation, character /
      // enemy generation) bypass the outlet filter and receive the full
      // activated World Info.
      deep_context_wizard_show_all: false,
      // Speaker label for the player's lines in the engines' prompt contexts.
      // Empty = the current persona name.
      player_label: "",
      // Speaker label for the AI's lines in the engines' prompt contexts.
      // Empty = the message's own character name.
      char_label: "Narrator",
      presets: structuredClone(defaultPresets),
      active_preset: "Default Preset",
      dynamic_enemy_creation: false,
      // When on, tracker-detected enemies are auto-generated and injected — no review popup (requires Spawn review).
      edit_mode: false,
      // When off, all resource/entry mutation controls are hidden (view-only, hardcore feel).
      window_opacity: 50,
      // Floating window background opacity in percent.
      // Notifications — status-bubble popups for game-state events. Suppressed
      // while edit mode is on (the user's own edits would be pure noise).
      notify_enabled: true,
      // Master switch for every notification.
      notify_stats: true,
      // Resource/attribute changes.
      notify_items: true,
      // Items gained or lost.
      notify_skills: true,
      // Skills used (cooldown started) and earned (tree unlocks, grants).
      notify_progression: true,
      // EXP grants and level-ups.
      notify_states: true,
      // Deaths, knockouts, recoveries and status effects.
      notify_dice: true,
      // True-RNG dice rolls resolved from LLM-reported values.
      notify_enemies: false,
      // Also notify for enemy sheets (HP changes, skill use...).
      notify_bonds: true,
      // Bond changes (feelings gained/ended/settled, label rewrites).
      notify_attach: true,
      // Also log the post-pass notifications under the AI message that caused them.
      notify_chrono: true,
      // Time: new days, time skips of an hour or more, plans added/moved/resolved.
      // Prompt guidance — shared NUMERIC VALUE GUIDELINES (core/valueGuidelines.js)
      // injected into the engine prompts (tracker, combat engines, pre-pass).
      // Off = engines keep their own local instructions; the value resolver
      // keeps parsing arithmetic and dice regardless.
      value_guidelines: false,
      // Sound FX — synthesized dice sounds (Web Audio, no assets) for rolls and
      // per-tier outcomes in the dice and combat bubbles.
      sound_enabled: true,
      // Master switch for sound effects.
      sound_volume: 40
      // Sound effect volume in percent.
    };
    init_context();
    function visualDelay(ms, page = globalThis.document) {
      if (!page?.addEventListener || page.hidden) return Promise.resolve();
      return new Promise((resolve) => {
        const finish = () => {
          clearTimeout(timer);
          page.removeEventListener("visibilitychange", finish);
          page.removeEventListener("freeze", finish);
          resolve();
        };
        const timer = setTimeout(finish, ms);
        page.addEventListener("visibilitychange", finish);
        page.addEventListener("freeze", finish);
      });
    }
    init_context();
    init_context();
    init_context();
    var MAX_SNAPSHOTS = 8;
    var MAX_SWIPE_VERSIONS = 10;
    function store2() {
      const st = getContext();
      if (!st?.chatMetadata) return null;
      const gm = st.chatMetadata.game_manager = st.chatMetadata.game_manager || {};
      gm.snapshots = gm.snapshots || {};
      return gm;
    }
    function persist() {
      try {
        getContext().saveMetadata();
      } catch (e) {
        console.error("[Game Manager] snapshot saveMetadata failed:", e);
      }
    }
    function trim(gm) {
      const entries = Object.entries(gm.snapshots).sort((a, b) => a[1].ts - b[1].ts);
      while (entries.length > MAX_SNAPSHOTS) {
        const [oldest] = entries.shift();
        delete gm.snapshots[oldest];
      }
    }
    function captureSnapshot(mesId, { messageText = null } = {}) {
      if (mesId === null || mesId === void 0) return false;
      const gm = store2();
      if (!gm) return false;
      const key22 = String(mesId);
      if (gm.snapshots[key22]?.state) {
        logDebug(`snapshot: baseline for message ${key22} already exists, keeping it`);
        return false;
      }
      gm.snapshots[key22] = {
        ts: Date.now(),
        state: structuredClone(stateManager.getData()),
        messageText: messageText ?? null,
        versions: gm.snapshots[key22]?.versions || {}
      };
      trim(gm);
      persist();
      logDebug(`snapshot: captured baseline for message ${key22}`);
      return true;
    }
    function restoreSnapshot(mesId) {
      const st = getContext();
      const gm = store2();
      if (!gm) return false;
      const key22 = String(mesId);
      const snap = gm.snapshots[key22];
      if (!snap) {
        logDebug(`[GM DIAG] restoreSnapshot: no snapshot for message ${key22} (have keys=[${Object.keys(gm.snapshots)}])`);
        return false;
      }
      if (snap.state) stateManager.replaceData(snap.state);
      if (typeof snap.messageText === "string" && snap.messageText) {
        const msg = st?.chat?.[Number(key22)];
        if (msg && typeof msg.mes === "string" && msg.mes !== snap.messageText) {
          msg.mes = snap.messageText;
          try {
            st.saveChat();
          } catch {
          }
        }
      }
      gm.snapshots[key22] = { ts: snap.ts, state: null, messageText: null, versions: snap.versions || {} };
      persist();
      logDebug(`snapshot: restored state from message ${key22}`);
      return !!snap.state;
    }
    function captureSwipeState(mesId, swipeId) {
      const id = Number(mesId);
      const ver = Number(swipeId);
      if (!Number.isFinite(id) || !Number.isFinite(ver)) return false;
      const gm = store2();
      if (!gm) return false;
      const key22 = String(id);
      const entry = gm.snapshots[key22] || (gm.snapshots[key22] = { ts: Date.now(), state: null, messageText: null, versions: {} });
      entry.versions = entry.versions || {};
      entry.versions[String(ver)] = { ts: Date.now(), state: structuredClone(stateManager.getData()) };
      const vers = Object.entries(entry.versions).sort((a, b) => a[1].ts - b[1].ts);
      while (vers.length > MAX_SWIPE_VERSIONS) {
        const [oldest] = vers.shift();
        delete entry.versions[oldest];
      }
      trim(gm);
      persist();
      logDebug(`snapshot: recorded post-pass state for message ${key22} swipe #${ver}`);
      return true;
    }
    init_context();
    init_context();
    init_context();
    var MAX_BRIEF = 6e3;
    var esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    function getScenario() {
      const d = stateManager.getData();
      if (!d.scenario || typeof d.scenario !== "object") d.scenario = { text: "", inject: false };
      return d.scenario;
    }
    function getScenarioBriefText() {
      return String(getScenario().text || "").trim().slice(0, MAX_BRIEF);
    }
    function rendered() {
      const text = getScenarioBriefText();
      if (!text) return "";
      try {
        const st = getContext();
        return substituteParams(text, { name2Override: st.characters?.[st.characterId]?.name });
      } catch {
        return text;
      }
    }
    function scenarioBriefBlock() {
      const text = rendered();
      if (!text) return "";
      return `<scenario_brief note="The scenario as defined by the player: premise, tone and rules of this world. Every judgment must fit it.">
${text}
</scenario_brief>`;
    }
    function scenarioBriefInjection() {
      if (!getScenario().inject) return "";
      const text = rendered();
      return text ? `<scenario>${esc(text)}</scenario>` : "";
    }
    var _pendingHigh = [];
    var _pendingLow = [];
    var _lastHigh = "";
    var _lastLow = "";
    var _prevHigh = "";
    var _prevLow = "";
    function enabled() {
      const s = gmSettings();
      return !!(s.enabled && s.feature_injection);
    }
    function txt(v) {
      return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    var oneLine = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
    function block(tag, guidance, lines) {
      return [`<${tag}>`, ...guidance ? [guidance] : [], ...lines, `</${tag}>`].join("\n");
    }
    function entryText(section, e, c) {
      switch (section) {
        case "resources": {
          const max = resolveResourceMax(c, e);
          return Number.isFinite(max) ? `${e.value ?? 0}/${max}` : String(e.value ?? 0);
        }
        case "attributes":
          return String(e.value ?? 0);
        case "traits": {
          const explain = e.inject_description ? oneLine(e.description) : "";
          return `${String(e.value ?? "")}${explain ? ` (${explain})` : ""}`;
        }
        case "inventory":
          return (e.qty ?? 1) !== 1 ? `carrying ${e.qty}` : "carrying";
        case "skills":
          return (Number(e.cooldown_left) || 0) > 0 ? "on cooldown" : "ready";
        case "statuses":
          return String(e.modifiers || "").trim() || "active";
        default:
          return "active";
      }
    }
    function characterBlock(c, mode) {
      const lines = [];
      if (mode) {
        const reason = oneLine(c.state?.reason);
        lines.push(`<state>${txt(mode.status.replace(/_/g, " "))}${reason ? ` (${txt(reason)})` : ""}</state>`);
      }
      if (mode?.status !== "dead") {
        for (const k of CHARACTER_CONTAINERS) {
          if (!containerEnabled(k)) continue;
          for (const e of (c[k] || []).filter((x) => x.always_inject)) {
            const val = oneLine(entryText(k, e, c));
            const tag2 = nameTag(e.name, "detail");
            lines.push(`<${tag2}>${txt(val)}</${tag2}>`);
          }
        }
      }
      if (!lines.length) return "";
      const tag = nameTag(c.name);
      return lines.length === 1 ? `<${tag}>${lines[0]}</${tag}>` : block(tag, "", lines);
    }
    function personaName() {
      return String(getContext()?.name1 || "").trim() || "the player";
    }
    function queueHigh(xmlBlock) {
      if (!xmlBlock) return;
      _pendingHigh.push(xmlBlock);
    }
    var _stashedHigh = /* @__PURE__ */ new Map();
    var STASH_LIMIT = 10;
    function stashHigh(mesId) {
      const id = Number(mesId);
      if (!Number.isFinite(id)) return;
      const high = _pendingHigh.join("\n");
      const low = _pendingLow.join("\n");
      if (!high && !low) return;
      _stashedHigh.set(id, { high, low });
      for (const k of _stashedHigh.keys()) {
        if (k < id - STASH_LIMIT) _stashedHigh.delete(k);
      }
      logDebug(`[GM DIAG] stashHigh: key=${id} highChars=${high.length} lowChars=${low.length} keys=[${[..._stashedHigh.keys()]}]`);
    }
    function replayHigh(mesId) {
      const stored = _stashedHigh.get(Number(mesId));
      if (!stored) {
        logDebug(`[GM DIAG] replayHigh: MISS for message ${mesId} (stashed keys=[${[..._stashedHigh.keys()]}])`);
        return false;
      }
      logDebug(`injection: replaying stashed results for message ${mesId} (swipe/regenerate)`);
      logDebug(`[GM DIAG] replayHigh: HIT for message ${mesId} (high=${stored.high.length} chars, low=${stored.low.length} chars re-queued)`);
      if (stored.high) _pendingHigh.push(stored.high);
      if (stored.low) {
        _pendingLow.push(...stored.low.split("\n").filter(Boolean));
      }
      return true;
    }
    function queueRewrite(text) {
      const t = txt(String(text ?? "").trim());
      if (!t) return;
      queueHigh(block("action_rewrite", "The player's action, clarified (vague, meta or contradictory parts resolved). Their original dialogue still stands.", [t]));
    }
    function queueSkillUse(character, skill, cost = "") {
      const c = txt(oneLine(character));
      const sk = txt(oneLine(skill));
      const co = txt(oneLine(cost));
      if (!c || !sk) return;
      const costNote = co ? ` Narrate its cost (${co}) as paid, exactly as the skill describes.` : "";
      queueHigh(`<skill_use>${c} uses ${sk} in this action.${costNote}</skill_use>`);
    }
    function queueClashOverride() {
      queueHigh(`<clash_override>A clash outcome that interrupts, cancels or negates an action overrides any skill_use for it: that action fails before it happens. Narrate only the interruption; no cost, no effect.</clash_override>`);
    }
    function queueLowOnce(line) {
      if (!line || !enabled()) return;
      _pendingLow.push(line);
    }
    function queueLowNote(text) {
      const t = txt(oneLine(text));
      if (!t) return;
      queueLowOnce(`Note: ${t}`);
    }
    function cacheFirst() {
      return extension_settings[extensionName]?.cache_first !== false;
    }
    function bondsBlock(d, s) {
      const cfg = s.feature_bonds ? bondConfig(d) : null;
      if (!cfg?.inject || cfg.placement !== "low" || !cfg.defs.length) return "";
      const user = personaName();
      const players = playerNames();
      const lines = (d.characters || []).filter((c) => c.state?.mode !== "dead" && !isPlayerSheet(c, players)).sort((a, b) => String(a.name ?? "").localeCompare(String(b.name ?? ""))).map((c) => {
        const p = bondStoryParts(d, c, user);
        if (!p) return "";
        const tag = nameTag(c.name);
        const body2 = [`${p.stage}: ${p.note}`, ...p.threads.length ? ["Still open between them:", ...p.threads.map((t) => `- ${t}`)] : []];
        return [`<${tag}>`, ...body2.map(txt), `</${tag}>`].join("\n");
      }).filter(Boolean);
      if (!lines.length) return "";
      return block("bonds", `Where each character stands with ${txt(user)}: play the stage as part of who they are, and let the open threads carry over. Never state it outright.`, lines);
    }
    function buildTurnContext() {
      const d = stateManager.getData();
      const s = gmSettings();
      const parts = [];
      if (s.feature_chrono) {
        const clock = clockInjectionText(d, txt);
        if (clock) parts.push(clock);
      }
      if (s.feature_enemies && (d.enemies || []).length) {
        const lines = d.enemies.map((e) => {
          const res = (e.resources || []).map((r) => `${r.name} ${r.value}/${resolveResourceMax(e, r)}`).join(", ");
          const st = (e.statuses || []).map((x) => x.name).join(", ");
          const tag = nameTag(e.name, "enemy");
          return `<${tag}>${txt([res, st].filter(Boolean).join("; ") || "present")}</${tag}>`;
        });
        parts.push(block("enemies", "Active enemies in the scene.", lines));
      }
      if (_pendingLow.length) {
        const oneShot = _pendingLow.splice(0, _pendingLow.length);
        _lastLow = oneShot.join("\n");
        parts.push(...oneShot);
      }
      return parts;
    }
    function consumeHigh() {
      if (!enabled()) return "";
      const turn = cacheFirst() ? buildTurnContext() : [];
      if (_pendingHigh.length === 0 && !turn.length) return "";
      const out = _pendingHigh.join("\n");
      _pendingHigh = [];
      if (out) _lastHigh = out;
      const blocks = [];
      if (out) {
        blocks.push(block("gamemaster_result", "Outcomes the game system just resolved. Narrate them as they are, in prose: never quote numbers or tags, never add actions or results not shown here.", [out]));
      }
      if (turn.length) {
        blocks.push(block("gamemaster_turn_context", "Background facts for this turn. Use them for consistency; don't recite them.", turn));
      }
      return blocks.join("\n");
    }
    function discardPending() {
      if (_pendingHigh.length || _pendingLow.length) {
        logDebug(`injection: discarding ${_pendingHigh.length} stale high / ${_pendingLow.length} stale low entries`);
      }
      _pendingHigh = [];
      _pendingLow = [];
    }
    function buildLowPriority() {
      if (!enabled()) return "";
      const d = stateManager.getData();
      const parts = [];
      const byName = (a, b) => String(a.name ?? "").localeCompare(String(b.name ?? ""));
      const brief = scenarioBriefInjection();
      if (brief) parts.push(brief);
      const s = gmSettings();
      for (const w of s.feature_warnings ? [...d.warnings || []].sort(byName) : []) {
        const text = oneLine(w.text);
        parts.push(`<warning>${txt(oneLine(w.name))}${text ? `: ${txt(text)}` : ""}</warning>`);
      }
      const shared = containerEnabled("sharedResources") ? d.sharedResources || [] : [];
      for (const r of shared.filter((x) => x.always_inject).sort(byName)) {
        const tag = nameTag(r.name, "resource");
        parts.push(`<${tag}>${txt(oneLine(r.qty))}</${tag}>`);
      }
      const custom = containerEnabled("custom") ? d.custom || [] : [];
      for (const c of custom.filter((x) => x.always_inject).sort(byName)) {
        const tag = nameTag(c.name, "detail");
        parts.push(`<${tag}>${txt(oneLine(c.value))}</${tag}>`);
      }
      for (const c of d.characters || []) {
        const mode = c.state ? CHARACTER_STATES[c.state.mode] : null;
        const blockText = characterBlock(c, mode);
        if (blockText) parts.push(blockText);
      }
      if (s.feature_chrono) {
        const scheds = scheduleInjectionLines(d, stateManager.chronoOwners(playerNames()), txt);
        const plans = planInjectionLines(d, txt);
        if (scheds.length || plans.length) {
          const guide = chronoGuideText(d, { clock: !!d.chrono?.inject_clock, schedules: scheds.length > 0, plans: plans.length > 0 }, txt(personaName()));
          parts.push(block("chronogram", guide, [...scheds, ...plans]));
        }
      }
      const bonds = bondsBlock(d, s);
      if (bonds) parts.push(bonds);
      if (!cacheFirst()) parts.push(...buildTurnContext());
      if (!parts.length) return "";
      return block("gamemaster_context", "Tracked facts about the story. Keep the narration consistent with them without reciting them; warnings are imminent needs.", parts);
    }
    function resetInjectionRecord() {
      _prevHigh = _lastHigh;
      _prevLow = _lastLow;
      _lastHigh = "";
      _lastLow = "";
    }
    function getLastInjections() {
      if (!_lastHigh && !_lastLow) return "";
      const parts = [];
      if (_lastHigh) parts.push(_lastHigh);
      if (_lastLow) parts.push(_lastLow);
      return block("gamemaster_injections", "Results and context the game system injected into this turn's story prompt (dice rolls, transactions, action rewrites, notes). Treat as ground truth when reading the exchange.", parts);
    }
    function hadCombatThisTurn() {
      return _lastHigh.includes("<combat_round");
    }
    function injectionRecord() {
      return { high: _lastHigh, low: _lastLow };
    }
    function restoreInjectionRecord(record) {
      _lastHigh = typeof record?.high === "string" ? record.high : "";
      _lastLow = typeof record?.low === "string" ? record.low : "";
    }
    init_context();
    init_context();
    init_context();
    var RETRY_INTERVAL_MS = 250;
    var RETRY_TIMEOUT_MS = 2e4;
    function findActionMessage(action = null) {
      const chat = getContext()?.chat;
      if (!Array.isArray(chat)) return null;
      for (let i = chat.length - 1; i >= 0; i--) {
        const m = chat[i];
        if (!m?.is_user) continue;
        if (action == null || String(m.mes ?? "").trim() === String(action).trim()) return m;
        break;
      }
      return null;
    }
    function recentMessages(max = 8) {
      const chat = getContext()?.chat;
      const arr = Array.isArray(chat) ? chat.slice(-max) : [];
      if (arr.length && arr[arr.length - 1]?.is_user) arr.pop();
      return arr;
    }
    function sceneContextBlock(history) {
      return [
        "<scene_context>",
        ...history || [],
        "NOTE: This is the <scene_context> block — everything above is PAST context that has ALREADY HAPPENED and ALREADY been tracked; its consequences are already reflected in the tracked state. History only: never act on, judge, resolve, re-roll or continue any action shown here; the current action comes from the dedicated section below.",
        "</scene_context>"
      ].join("\n");
    }
    function saveChatBestEffort() {
      try {
        getContext()?.saveChat();
      } catch {
      }
    }
    function retryUntil(tryWrite, label) {
      const started = Date.now();
      const timer = setInterval(() => {
        let ok = false;
        try {
          ok = tryWrite();
        } catch {
        }
        if (ok) {
          clearInterval(timer);
          saveChatBestEffort();
          logDebug(`chatStore: ${label} persisted on retry (message landed)`);
          return;
        }
        if (Date.now() - started > RETRY_TIMEOUT_MS) {
          clearInterval(timer);
          console.warn(`[Game Manager] chatStore: ${label} not persisted after ${RETRY_TIMEOUT_MS / 1e3}s`);
        }
      }, RETRY_INTERVAL_MS);
    }
    function storeActionData(action, key22, value) {
      try {
        const m = findActionMessage(action);
        if (m) {
          m[key22] = value;
          saveChatBestEffort();
          return true;
        }
      } catch (e) {
        logDebug(`chatStore: failed to store ${key22}:`, e?.message || e);
      }
      if (action == null) return false;
      retryUntil(() => {
        const m = findActionMessage(action);
        if (!m) return false;
        m[key22] = value;
        return true;
      }, key22);
      return false;
    }
    function storeMessageData(mesId, key22, value) {
      const id = Number(mesId);
      if (!Number.isFinite(id)) return false;
      const write = () => {
        const m = getContext()?.chat?.[id];
        if (!m) return false;
        m[key22] = value;
        return true;
      };
      try {
        if (write()) {
          saveChatBestEffort();
          return true;
        }
      } catch (e) {
        logDebug(`chatStore: failed to store ${key22}:`, e?.message || e);
      }
      retryUntil(write, key22);
      return false;
    }
    init_context();
    function checkModelReply2(response) {
      const text = typeof response === "string" ? response : response?.content;
      const declined = response?.refusal || /^(content_filter|safety|refusal)$/i.test(response?.finish_reason);
      const prefix = /^\s*(?:(?:I[’']m sorry|I apologize|Sorry)[,.! ]+(?:but )?)?I (?:can(?:not|[’']t)|won[’']t|am unable to) (?:assist|help|comply|fulfi[l]+|provide|generate|respond|continue|process|write|complete|create)\b/i;
      if (declined || prefix.test(text)) {
        const detail = String(response?.refusal || text || "").trim().slice(0, 1200);
        throw new Error("Model refused the request." + (detail ? " " + detail : ""));
      }
      return text;
    }
    async function generateFor(feature, messages, { stream = false, onChunk, parts } = {}) {
      const host2 = getContext();
      try {
        const response = await host2.call("generate", {
          feature,
          messages,
          stream,
          parts,
          activeId: host2.turnConnection || host2.activeConnection()
        }, onChunk);
        return checkModelReply2(response);
      } catch (error) {
        if (host2.alive()) {
          gmNotify(error.message || "Game Manager generation failed.", "error");
          if (error instanceof Error) error.reported = true;
        }
        throw error;
      }
    }
    init_context();
    var MAX_CARD_FIELD = 5e3;
    var MAX_NOTE = 6e3;
    var MAX_WI_CHARS = 4e4;
    async function getPersonaDescription() {
      return getContext().persona?.description || "";
    }
    async function activateWorldInfo(byBook) {
      try {
        const entries = await getContext().call("lore");
        const groups = /* @__PURE__ */ Object.create(null);
        const plain = [];
        for (const { book, outlet, content } of entries) {
          const name = byBook ? book : outlet;
          if (name) (groups[name] ||= []).push(content);
          else plain.push(content);
        }
        return { wiText: plain.join("\n"), outletEntries: groups };
      } catch (e) {
        logDebug("World book activation unavailable", e.message);
        return { wiText: "", outletEntries: {} };
      }
    }
    async function buildDeepContext(_extraText = "", opts = {}) {
      const st = getContext();
      const parts = [];
      const char = st.characters?.[st.characterId];
      logDebug(`loreContext: character lookup — characterId=${st.characterId}, found=${!!char}, name=${char?.name || "(none)"}, description=${char?.description ? `${String(char.description).length} chars` : "empty"}`);
      if (char) {
        const cardLines = [
          char.name ? `<name>${char.name}</name>` : "",
          char.description ? `<description>${String(char.description).slice(0, MAX_CARD_FIELD)}</description>` : "",
          char.scenario ? `<scenario>${String(char.scenario).slice(0, MAX_NOTE)}</scenario>` : ""
        ].filter(Boolean);
        if (cardLines.length) parts.push(`CHARACTER CARD:
${cardLines.join("\n")}`);
      }
      if (st?.name1) {
        const personaLines = [`USER PERSONA: ${st.name1}`];
        const personaDesc = await getPersonaDescription();
        if (personaDesc) personaLines.push(personaDesc.slice(0, MAX_NOTE));
        parts.push(personaLines.join("\n"));
      }
      const note = st?.chatMetadata?.note_prompt;
      if (note) parts.push(`AUTHOR'S NOTE: ${String(note).slice(0, MAX_NOTE)}`);
      const s = extension_settings[extensionName] || {};
      const outletMode = String(s.deep_context_outlet_mode || "blacklist");
      const showAll = !!opts.showAll && !!s.deep_context_wizard_show_all;
      let wi = "";
      let outletsText = "";
      if (outletMode !== "off" || showAll) {
        const result = await activateWorldInfo(s.deep_context_filter_by === "book");
        wi = result.wiText;
        const list = String(s.deep_context_outlet_list || "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
        const kept = [];
        for (const [name, contents] of Object.entries(result.outletEntries)) {
          const listed = list.includes(String(name).trim().toLowerCase());
          if (!showAll && (outletMode === "whitelist" ? !listed : listed)) {
            logDebug(`loreContext: outlet '${name}' dropped by ${outletMode} filter.`);
            continue;
          }
          const text = Array.isArray(contents) ? contents.join("\n") : String(contents || "");
          if (text.trim()) kept.push(`<outlet name="${name}">
${text}
</outlet>`);
        }
        outletsText = kept.join("\n\n").slice(0, MAX_WI_CHARS);
      }
      if (wi || outletsText) {
        parts.push(["WORLD INFO (activated):", wi, outletsText].filter(Boolean).join("\n"));
      }
      logDebug(`loreContext: deep context parts — card=${parts.some((p) => p.startsWith("CHARACTER CARD"))}, persona=${parts.some((p) => p.startsWith("USER PERSONA"))}, note=${parts.some((p) => p.startsWith("AUTHOR'S NOTE"))}, worldInfo=${wi ? `${wi.length} chars` : "none"}, outlets=${outletsText ? "injected" : "none"} (mode=${outletMode}${showAll ? ", showAll" : ""}) (characterId=${st?.characterId}, name1=${st?.name1 || "(none)"})`);
      return parts.join("\n\n");
    }
    init_context();
    init_context();
    var DEFAULT_PROGRESSION = {
      enabled: true,
      exp_base: 100,
      // EXP needed for the first level-up
      exp_growth: 1.25,
      // multiplier per level (exp_base * growth^(level-1))
      max_level: 99,
      // hard cap for level-ups (further EXP grants freeze)
      skill_points_per_level: 1,
      bonus_every: 5,
      // +1 extra point every N levels (0 = off)
      attr_points_per_level: 0,
      // attribute points per level (0 = system off)
      attr_cost_every: 10,
      // raising costs +1 point per N current value (0 = flat)
      attr_starting_budget: 20,
      // expected TOTAL attribute points at level 1
      exp_guidelines: ""
      // plain-language calibration for the post-pass LLM
    };
    function settings2() {
      return gmSettings();
    }
    var progression = {
      // ---------- config ----------
      getConfig() {
        const d = stateManager.getData();
        return { ...DEFAULT_PROGRESSION, ...d.progression && typeof d.progression === "object" ? d.progression : {} };
      },
      setConfig(patch) {
        const d = stateManager.getData();
        d.progression = { ...this.getConfig(), ...patch };
        stateManager.emitChange("progression_config");
      },
      // Master switch: global feature flag AND per-scenario opt-in.
      isEnabled() {
        return !!settings2().feature_progression && !!this.getConfig().enabled;
      },
      // ---------- math ----------
      // EXP needed to go from `level` to `level + 1`.
      expToNext(level) {
        const cfg = this.getConfig();
        const l = Math.max(1, Math.trunc(Number(level) || 1));
        return Math.max(1, Math.round(cfg.exp_base * Math.pow(cfg.exp_growth, l - 1)));
      },
      // Normalized progression track for a character (party or enemy).
      trackOf(char) {
        const p = char?.progression && typeof char.progression === "object" ? char.progression : {};
        return {
          level: Math.max(1, Math.trunc(Number(p.level) || 1)),
          exp: Math.max(0, Math.trunc(Number(p.exp) || 0)),
          skill_points: Math.max(0, Math.trunc(Number(p.skill_points) || 0)),
          attr_points: Math.max(0, Math.trunc(Number(p.attr_points) || 0))
        };
      },
      // Grants EXP to a character (party or enemy). Multi-level-ups carry over
      // and award skill points (plus a bonus point every `bonus_every` levels).
      // Returns { applied, levels } — applied is false when the feature is off,
      // the character is unknown or the amount is not a usable number.
      grantExp(characterId, amount) {
        if (!this.isEnabled()) return { applied: false, levels: 0 };
        const char = stateManager.getSheet(characterId);
        const amt = Math.trunc(Number(amount));
        if (!char || !Number.isFinite(amt) || amt === 0) return { applied: false, levels: 0 };
        const cfg = this.getConfig();
        const track = this.trackOf(char);
        let level = track.level;
        let exp = track.exp + amt;
        let points = track.skill_points;
        let attrPoints = track.attr_points;
        let levels = 0;
        const cap = Math.trunc(Number(cfg.max_level) || 0);
        while (exp >= this.expToNext(level) && (!cap || level < cap)) {
          exp -= this.expToNext(level);
          level++;
          levels++;
          points += Math.max(0, Math.trunc(Number(cfg.skill_points_per_level) || 0));
          attrPoints += Math.max(0, Math.trunc(Number(cfg.attr_points_per_level) || 0));
          const bonusEvery = Math.trunc(Number(cfg.bonus_every) || 0);
          if (bonusEvery > 0 && level % bonusEvery === 0) points += 1;
        }
        if (exp < 0 || cap > 0 && level >= cap) exp = 0;
        char.progression = { level, exp, skill_points: points, attr_points: attrPoints };
        if (levels > 0) logDebug(`progression: ${char.name} reached level ${level} (+${amt} EXP, +${levels} level(s))`);
        return { applied: true, levels };
      },
      // Spends skill points (edit mode / future skill trees). Returns success.
      spendPoints(characterId, count = 1) {
        const char = stateManager.getSheet(characterId);
        if (!char) return false;
        const n = Math.max(1, Math.trunc(Number(count) || 1));
        const track = this.trackOf(char);
        if (track.skill_points < n) return false;
        char.progression = { ...track, skill_points: track.skill_points - n };
        return true;
      },
      // Refunds skill points (edit mode). Returns success.
      refundPoints(characterId, count = 1) {
        const char = stateManager.getSheet(characterId);
        if (!char) return false;
        const n = Math.max(1, Math.trunc(Number(count) || 1));
        const track = this.trackOf(char);
        char.progression = { ...track, skill_points: track.skill_points + n };
        return true;
      },
      // ---------- attribute points ----------
      // Cost (in attribute points) to raise an attribute currently at `value`
      // by 1. Grows with the attribute when attr_cost_every > 0, keeping the
      // "no hard caps" rule honest without a hard ceiling.
      attrCostFor(value) {
        const cfg = this.getConfig();
        const v = Math.max(0, Math.trunc(Number(value) || 0));
        const every = Math.trunc(Number(cfg.attr_cost_every) || 0);
        return every > 0 ? 1 + Math.floor(v / every) : 1;
      },
      // Spends attribute points to raise one attribute by 1 (edit mode).
      // Returns success — false when the system is off, the character or
      // attribute is unknown, or the points don't cover the cost.
      spendAttrPoint(characterId, attrName) {
        if (!this.isEnabled() || this.getConfig().attr_points_per_level <= 0) return false;
        const char = stateManager.getSheet(characterId);
        if (!char || !attrName) return false;
        const needle = String(attrName).toLowerCase();
        const entry = (char.attributes || []).find((a) => String(a.name).toLowerCase() === needle);
        if (!entry) return false;
        const track = this.trackOf(char);
        const cost = this.attrCostFor(entry.value);
        if (track.attr_points < cost) return false;
        char.progression = { ...track, attr_points: track.attr_points - cost };
        stateManager.applyDelta(char.id, "attribute", entry.name, { delta: 1, silent: true });
        return true;
      },
      // Refunds one attribute point and lowers the attribute by 1 (edit mode).
      // Returns success — false when the attribute is missing or already 0.
      refundAttrPoint(characterId, attrName) {
        if (!this.isEnabled()) return false;
        const char = stateManager.getSheet(characterId);
        if (!char || !attrName) return false;
        const needle = String(attrName).toLowerCase();
        const entry = (char.attributes || []).find((a) => String(a.name).toLowerCase() === needle);
        if (!entry || (Number(entry.value) || 0) <= 0) return false;
        const track = this.trackOf(char);
        char.progression = { ...track, attr_points: track.attr_points + 1 };
        stateManager.applyDelta(char.id, "attribute", entry.name, { delta: -1, silent: true });
        return true;
      },
      // Expected TOTAL attribute points for a level-N character: the anchor
      // generation prompts use so enemies spawn level-appropriate. The LLM
      // never computes this — it only receives the resulting number.
      attrBudgetForLevel(level) {
        const cfg = this.getConfig();
        const l = Math.max(1, Math.trunc(Number(level) || 1));
        const start = Math.max(0, Math.trunc(Number(cfg.attr_starting_budget) || 0));
        const perLevel = Math.max(0, Math.trunc(Number(cfg.attr_points_per_level) || 0));
        return start + (l - 1) * perLevel;
      },
      // Average party level (1 when the party is empty or progression is off).
      partyLevel() {
        const d = stateManager.getData();
        const levels = (d.characters || []).map((c) => this.trackOf(c).level);
        return levels.length ? Math.round(levels.reduce((a, b) => a + b, 0) / levels.length) : 1;
      }
    };
    init_context();
    init_context();
    var skillGuidelines = () => [
      "SKILL WRITING GUIDELINES — apply to ground every skill, active effect, combat passive, item and consumable:",
      "- LEVEL 1 BALANCE: base Health is 100 (range 0-100) at level 1 — a level-1 skill typically deals 5-15 damage or heals a similar amount, so fights last several turns. Level-1 attribute values normally average around 5 per attribute (a total budget of about 20 across all attributes), with a focused specialist pushing one attribute to 6-8 at the cost of the others. These are defaults, not laws: gritty or survival settings run lower, high-power settings higher; mirror reference characters and the existing party when they are given, and when the prompt supplies an explicit attribute budget or level table, follow THAT over these numbers.",
      '- NO AMBIGUITY: never "some damage", "a bit", "moderate", "chance to" — every effect states exact numbers a player can resolve at the table without asking.',
      '- Base value first: state the concrete baseline, e.g. "deals 10 damage", "heals 8", "grants +2 Aim".',
      `- SCALING IS THE CORE OF EVERY SKILL: state what it SCALES with FIRST-class importance — name the attribute(s) and the step, e.g. "deals 10 damage, +3 per point of Strength" or "+1 per 2 Dexterity". A skill MAY scale with MULTIPLE attributes at once — state each one and its step separately ("deals 2d6 damage, +1 per point of Strength AND +1 per 2 Dexterity", "heals 5 + half the caster's Wisdom + 1 per 3 Intelligence"). Every non-flat component of a skill names its attribute: no scaling means the skill stays flat forever, which must be a deliberate choice, not an omission.`,
      '- Quantify everything that matters: range, targets, area, duration ("30 feet", "2 targets", "lasts 3 turns").',
      `- DICE, NOT GUESSES: when an effect's power should vary, use real dice notation instead of inventing a number — "2d6+3 damage" instead of "about 10 damage", "1d10" for 1-10. The engine rolls true random dice (1d20, 2d6+3, (2d10)*2 all work); scaling steps may be dice too ("+1d4 per point of Power"). Percentage chances become coin dice: 50% = 1d2, 25% = 1d4, 10% = 1d10 (result 1 = trigger).`,
      '- Name resource costs explicitly, with the amount ("costs 10 Mana", "spends 1 Ammo per shot").',
      "- Trade-offs read as numbers too: what it costs, what it risks, and what it deliberately does NOT do.",
      '- ALWAYS STATE FAILURE CHANCE: the engine assumes by default that any effect CAN fail and resolves it with a roll, so an effect that can never fail must say so explicitly ("cannot fail", "always hits", "guaranteed"). Anything with a risk of failure states the exact chance or roll needed ("70% chance to hit", "fails on a roll below 8").',
      "- Passives and items follow the same rules: a passive states its constant bonus and when it applies; an item or consumable states its effect, uses/charges, and whether its effect can fail. No passive or item is exempt from the failure-chance rule."
    ].join("\n");
    init_context();
    var MAX_ROSTER = 24;
    var MAX_LIST = 20;
    var TAG_CONTAINERS = Object.fromEntries(Object.entries(GM_SCHEMA).map(([type, def]) => [type, def.container]));
    function wireTagEnabled(tag) {
      if (tag === "warning") return !!gmSettings().feature_warnings;
      if (tag === "progression") return !!gmSettings().feature_progression;
      if (tag === "bonds" || tag === "bond") return !!gmSettings().feature_bonds;
      if (tag === "clock") return !!gmSettings().feature_chrono;
      if (tag === "plan") return !!gmSettings().feature_chrono && chronoConfig(stateManager.getData()).plans_on;
      const container = TAG_CONTAINERS[tag];
      return container ? containerEnabled(container) : true;
    }
    function shapeLines(lines) {
      return lines.filter((l) => {
        const m = /^<(\w+)/.exec(l);
        return !m || wireTagEnabled(m[1]);
      }).join("\n");
    }
    function fieldKeysFor(type) {
      return GM_SCHEMA[type].fields.map((f) => f.key);
    }
    function promptContainers() {
      return CHARACTER_CONTAINERS.filter((c) => containerEnabled(c));
    }
    function entryFieldShapes() {
      const shapes = promptContainers().map((c) => {
        const type = CONTAINER_TYPES[c];
        const extra = type === "passive" ? " (ptype: special|stat)" : "";
        return `${type} {${fieldKeysFor(type)}}${extra}`;
      });
      const off = CHARACTER_CONTAINERS.filter((c) => !containerEnabled(c)).map((c) => CONTAINER_TYPES[c]);
      return `ENTRY FIELD SHAPES: ${shapes.join(", ")}. always_inject=true ONLY on the rare entry the story needs in view EVERY turn (e.g. a worn outfit in a romance, money in a heist).` + (off.length ? ` NOT TRACKED in this chat (never propose): ${off.join(", ")}.` : "");
    }
    function recentChatLines(count) {
      const n = Math.max(0, Math.trunc(Number(count) || 0));
      if (!n) return [];
      const chat = Array.isArray(getContext()?.chat) ? getContext().chat : [];
      return chat.slice(-n).map((m) => `${m.is_user ? playerLabel() : charLabel(m.name)}: ${String(m.mes ?? "").slice(0, 800)}`);
    }
    function sanitizeEntry(type, raw) {
      if (!raw || typeof raw !== "object") return null;
      const keys = fieldKeysFor(type);
      const overrides = {};
      for (const key22 of keys) {
        if (raw[key22] === void 0 || raw[key22] === null) continue;
        const field = GM_SCHEMA[type].fields.find((f) => f.key === key22);
        if (field?.type === "number") {
          const n = Number(raw[key22]);
          if (Number.isFinite(n)) overrides[key22] = n;
        } else if (field?.type === "checkbox") {
          const v = raw[key22];
          overrides[key22] = v === true || String(v).toLowerCase() === "true";
        } else {
          overrides[key22] = String(raw[key22]).slice(0, 400);
        }
      }
      if (!overrides.name) return null;
      return defaultEntry(type, overrides);
    }
    function sanitizeList(type, list, cap = MAX_LIST) {
      return (Array.isArray(list) ? list : []).map((e) => sanitizeEntry(type, e)).filter(Boolean).slice(0, cap);
    }
    function sanitizeProposal(parsed) {
      if (!parsed || typeof parsed !== "object") return null;
      const s = extension_settings[extensionName];
      const partyCap = Math.max(1, Math.trunc(Number(s.max_party_size) || 6));
      const party = (Array.isArray(parsed.party) ? parsed.party : []).slice(0, partyCap).map((raw) => {
        if (!raw?.name) return null;
        const lvl = Math.trunc(Number(raw.level));
        const char = { name: String(raw.name).slice(0, 60), level: Number.isFinite(lvl) && lvl >= 1 ? lvl : null };
        if (raw.needs_build) {
          char.needs_build = true;
          char.buildNote = String(raw.buildNote || raw.note || "").slice(0, 400);
        }
        for (const container of CHARACTER_CONTAINERS) {
          char[container] = containerEnabled(container) ? sanitizeList(CONTAINER_TYPES[container], raw[container]) : [];
        }
        if (wireTagEnabled("bond") && raw.bond && typeof raw.bond === "object") {
          char.bond = { stage: String(raw.bond.stage || "").slice(0, 40), label: String(raw.bond.label || "").slice(0, 160), values: String(raw.bond.values || "").slice(0, 300) };
        }
        return char;
      }).filter(Boolean);
      const roster = sanitizeList("roster", parsed.roster, MAX_ROSTER);
      const sharedResources = wireTagEnabled("shared") ? sanitizeList("shared", parsed.sharedResources) : [];
      const custom = wireTagEnabled("custom") ? sanitizeList("custom", parsed.custom) : [];
      const warnings = (wireTagEnabled("warning") && Array.isArray(parsed.warnings) ? parsed.warnings : []).map((w) => w?.name ? { name: String(w.name).slice(0, 40), text: String(w.text || "").slice(0, 120) } : null).filter(Boolean).slice(0, MAX_LIST);
      let card = null;
      if (parsed.card && typeof parsed.card === "object") {
        card = Object.fromEntries(TEMPLATE_CONTAINERS.map((k) => [k, sanitizeList(CONTAINER_TYPES[k], parsed.card[k])]));
        if (!TEMPLATE_CONTAINERS.some((k) => card[k].length)) card = null;
      }
      let progression2 = null;
      if (wireTagEnabled("progression") && parsed.progression && typeof parsed.progression === "object") {
        const raw = parsed.progression;
        const num = (v, def, min) => {
          const n = Number(v);
          return Number.isFinite(n) ? Math.max(min, n) : def;
        };
        progression2 = {
          enabled: raw.enabled !== false,
          exp_base: num(raw.exp_base, 100, 1),
          exp_growth: num(raw.exp_growth, 1.25, 1),
          max_level: num(raw.max_level, 99, 1),
          skill_points_per_level: num(raw.skill_points ?? raw.skill_points_per_level, 1, 0),
          bonus_every: num(raw.bonus_every, 5, 0),
          attr_points_per_level: num(raw.attr_points ?? raw.attr_points_per_level, 0, 0),
          attr_cost_every: num(raw.attr_cost_every, 10, 0),
          attr_starting_budget: num(raw.attr_starting_budget, 20, 0),
          exp_guidelines: String(raw.exp_guidelines || "").slice(0, 600)
        };
      }
      const bonds = (wireTagEnabled("bonds") && Array.isArray(parsed.bonds) ? parsed.bonds : []).map((b) => {
        const name = String(b?.name || "").trim().slice(0, 40);
        if (!name) return null;
        const start = Math.trunc(Number(b.start));
        const w = (v) => v === void 0 || v === "" || !Number.isFinite(Number(v)) ? void 0 : Math.min(1, Math.max(-1, Number(v)));
        return {
          name,
          start: Number.isFinite(start) ? Math.min(100, Math.max(0, start)) : 20,
          description: String(b.description || "").slice(0, 300),
          weight: w(b.close ?? b.weight),
          romance: w(b.romance),
          hostility: w(b.hostility)
        };
      }).filter(Boolean).slice(0, 8);
      let clock = null;
      if (wireTagEnabled("clock") && parsed.clock && typeof parsed.clock === "object") {
        const date = repairDate(parsed.clock.date);
        const t = parseTimeHM(parsed.clock.time ?? "12:00");
        if (date && t !== null) clock = { date, time: `${pad2(Math.floor(t / 60))}:${pad2(t % 60)}` };
      }
      const plans = (wireTagEnabled("plan") && Array.isArray(parsed.plans) ? parsed.plans : []).map((p) => {
        const title = String(p?.title || "").trim().slice(0, 120);
        if (!title) return null;
        return {
          title,
          date: String(p.date || "").replace(/^MM\/DD\/YYYY$/i, "").trim().slice(0, 20),
          time: String(p.time || "").replace(/^HH:MM$/i, "").trim().slice(0, 10),
          note: String(p.note || "").trim().slice(0, 300)
        };
      }).filter(Boolean).slice(0, 6);
      return {
        scenarioName: String(parsed.scenario_name || "Scenario").slice(0, 80),
        bonds,
        clock,
        plans,
        party,
        roster,
        sharedResources,
        custom,
        warnings,
        progression: progression2,
        card,
        brief: String(parsed.brief || "").slice(0, 2e3)
      };
    }
    function parseSetupXml(text) {
      if (!text) return null;
      const start = text.indexOf("<setup");
      if (start === -1) return null;
      const openEnd = text.indexOf(">", start);
      if (openEnd === -1) return null;
      const close = text.lastIndexOf("</setup>");
      const inner = text.slice(openEnd + 1, close === -1 ? void 0 : close);
      const head = parseAttrs(text.slice(start + 6, openEnd));
      const parsed = {
        scenario_name: head.name || "Scenario",
        party: [],
        roster: [],
        sharedResources: [],
        custom: [],
        warnings: []
      };
      const CONTAINER_TAGS = Object.fromEntries(Object.entries(PROMPT_CONTAINER_TAGS).map(([container, tag]) => [tag, container]));
      const charRe = /<char\b([^>]*?)\/>|<char\b([^>]*?)>([\s\S]*?)<\/char>/gi;
      let m;
      while ((m = charRe.exec(inner)) !== null) {
        const attrs = parseAttrs(m[1] || m[2] || "");
        if (!attrs.name) continue;
        const char = { name: attrs.name, level: attrs.level };
        for (const container of Object.values(CONTAINER_TAGS)) char[container] = [];
        const body2 = m[3] || "";
        for (const [tag, container] of Object.entries(CONTAINER_TAGS)) {
          const entryRe = new RegExp(`<${tag}\\b([^>]*?)(?:\\/>|>[\\s\\S]*?<\\/${tag}>)`, "gi");
          let e;
          while ((e = entryRe.exec(body2)) !== null) char[container].push(parseAttrs(e[1]));
        }
        const bondMatch = /<bond\b([^>]*?)\/?>/i.exec(body2);
        if (bondMatch) char.bond = parseAttrs(bondMatch[1]);
        parsed.party.push(char);
      }
      let stripped = inner.replace(/<char\b[^>]*?\/>|<char\b[^>]*?>[\s\S]*?<\/char>/gi, " ");
      const cardMatch = /<card\b[^>]*>([\s\S]*?)<\/card>/i.exec(stripped);
      if (cardMatch) {
        parsed.card = { resources: [], attributes: [], traits: [] };
        for (const [tag, key22] of [["resource", "resources"], ["attribute", "attributes"], ["trait", "traits"]]) {
          const re = new RegExp(`<${tag}\\b([^>]*?)(?:\\/>|>[\\s\\S]*?<\\/${tag}>)`, "gi");
          while ((m = re.exec(cardMatch[1])) !== null) parsed.card[key22].push(parseAttrs(m[1]));
        }
        stripped = stripped.replace(cardMatch[0], " ");
      }
      const bondsMatch = /<bonds\b[^>]*>([\s\S]*?)<\/bonds>/i.exec(stripped);
      if (bondsMatch) {
        parsed.bonds = [];
        const re = /<bar\b([^>]*?)(?:\/>|>[\s\S]*?<\/bar>)/gi;
        while ((m = re.exec(bondsMatch[1])) !== null) parsed.bonds.push(parseAttrs(m[1]));
        stripped = stripped.replace(bondsMatch[0], " ");
      }
      for (const [tag, key22] of [["ally", "roster"], ["shared", "sharedResources"], ["custom", "custom"], ["warning", "warnings"]]) {
        const re = new RegExp(`<${tag}\\b([^>]*?)(?:\\/>|>[\\s\\S]*?<\\/${tag}>)`, "gi");
        while ((m = re.exec(stripped)) !== null) parsed[key22].push(parseAttrs(m[1]));
      }
      const progMatch = /<progression\b([^>]*?)(?:\/>|>([\s\S]*?)<\/progression>)/i.exec(stripped);
      if (progMatch) {
        const pa = parseAttrs(progMatch[1] || "");
        parsed.progression = {
          enabled: pa.enabled !== void 0 ? String(pa.enabled).toLowerCase() === "true" : true,
          exp_base: pa.exp_base,
          exp_growth: pa.exp_growth,
          max_level: pa.max_level,
          skill_points: pa.skill_points ?? pa.skill_points_per_level,
          bonus_every: pa.bonus_every,
          attr_points: pa.attr_points ?? pa.attr_points_per_level,
          attr_cost_every: pa.attr_cost_every,
          attr_starting_budget: pa.attr_starting_budget,
          exp_guidelines: (progMatch[2] ?? "").trim()
        };
      }
      const briefMatch = /<brief>([\s\S]*?)<\/brief>/i.exec(stripped);
      if (briefMatch) parsed.brief = briefMatch[1].trim();
      const clockMatch = /<clock\b([^>]*?)\/?>/i.exec(stripped);
      if (clockMatch) parsed.clock = parseAttrs(clockMatch[1]);
      parsed.plans = [];
      const planRe = /<plan\b([^>]*?)(?:\/>|>([\s\S]*?)<\/plan>)/gi;
      while ((m = planRe.exec(stripped)) !== null) {
        parsed.plans.push({ ...parseAttrs(m[1]), note: parseAttrs(m[1]).note ?? decodeEntities((m[2] ?? "").trim()) });
      }
      return parsed;
    }
    var IMPROVED_GROUNDS_RULE = [
      "",
      "- IMPROVED GROUNDS is active: ground the scenario HARD and give it teeth.",
      "  - STAKES: make concrete what the party stands to lose (people, home, time, legitimacy). Anchor the pressure in sharedResources that actually deplete and warnings that name the approaching cost.",
      "  - NOTES (optional, never obligatory): when the scenario naturally suggests them, custom features may carry notes that hint at goals, leads or opportunities — let players discover direction instead of handing it over.",
      "  - GROUNDED PROGRESSION: when growth is implied, include a calibrated <progression> block whose exp guidelines match the world's pace — progress must be earned through play, not granted.",
      "  - CONSEQUENCES: the setup must imply that ignoring the pressure changes the scenario (deadlines pass, rivals act). Reflect that in custom features with states that can worsen."
    ].join("\n");
    var BONDS_RULE = [
      "",
      "- BONDS are active: they track where each NPC stands with the PLAYER'S character (never the reverse, never between NPCs).",
      "  - <bonds>: 2-5 relationship bars that fit THIS scenario (a romance: Affection, Trust, Tension; a crime drama: Loyalty, Fear, Respect), each 0-100 with a start value for a stranger and a one-line, in-world description of what raises or lowers it. Each bar also weighs -1..1 into three scores: close (friendship ladder), romance (Crush) and hostility (Wary/Hostile); negative counts against. At least one bar needs a positive romance weight for romance to be possible. Skip <bonds> when the input lists the chat's BOND BARS — use those names exactly.",
      "  - Every party <char> other than the player's own character gets one <bond>: a stage (Stranger, Neutral, Known, Friend, Best friend, Crush, Wary or Hostile) for the relationship as it stands, and values for EVERY bar that support that stage (strangers sit near the start values; old friends, rivals and lovers do not)."
    ].join("\n");
    var CHRONO_RULE = [
      "",
      "- TIME is active: the game keeps a world clock and the plans characters make itself.",
      "  - <clock>: the in-fiction date (MM/DD/YYYY, a real 4-digit year that fits the setting) and 24h time where the story stands now, inferred from the scenario and chat (default 12:00). Skip it when the input says CLOCK: SET.",
      "  - <plan>: 0-3 casual arrangements the scenario or chat ALREADY makes for the coming days (an appointment, a meeting, a dinner, an event someone expects), dated from the clock. None is the norm; never goals, quests or invented errands. Skip titles the input lists as EXISTING PLANS.",
      "  - Clocks and appointments go in these tags — NEVER as <custom> entries."
    ].join("\n");
    function escAttr(v) {
      return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    var PROMPT_CONTAINER_TAGS = Object.fromEntries(CHARACTER_CONTAINERS.map((c) => [c, CONTAINER_TYPES[c]]));
    var wireAttrs = (e) => Object.entries(e).filter(([k, v]) => k !== "id" && k !== "tid" && !((k === "always_inject" || k === "inject_description") && !v) && !(k === "description" && !v));
    function sheetWireLines(c, oneLine3 = false) {
      const lines = [];
      for (const container of promptContainers()) {
        const tag = PROMPT_CONTAINER_TAGS[container];
        for (const e of c?.[container] || []) {
          const attrs = wireAttrs(e).map(([k, v]) => `${k}="${escAttr(oneLine3 ? String(v ?? "").replace(/\s+/g, " ").trim() : v)}"`).join(" ");
          lines.push(`<${tag} ${attrs}/>`);
        }
      }
      return lines;
    }
    function characterToXml(c) {
      const lvl = Math.trunc(Number(c?.level ?? c?.progression?.level));
      return [
        `<char name="${escAttr(c?.name)}"${Number.isFinite(lvl) && lvl >= 1 ? ` level="${lvl}"` : ""}>`,
        ...sheetWireLines(c, true),
        "</char>"
      ].join("\n");
    }
    var CHAR_RESPONSE_SHAPE_LINES = [
      '<setup name="<short source/title>">',
      "<party>",
      '<char name="..." level="N"> <!-- exactly ONE char; level = progression level (see rules); give only the containers that matter for them -->',
      '<resource name="Health" value="80" min="0" max="100" description="..."/> <!-- max: plain number, OR a formula with Level / attribute names (e.g. "100+(Level*10)") for stats meant to grow with level; the description of anything that changes on its own states the drift rate (e.g. "rises 1 per scene; a meal resets it") -->',
      '<attribute name="Strength" value="5" description="..."/>',
      '<trait name="Clothing" value="Grey wool coat, scuffed boots"/> <!-- free-text detail the story keeps changing: clothing, appearance, mood, current goal -->',
      '<item name="Rope" qty="1" description="..."/>',
      '<skill name="Fireball" cost="10 Mana" cooldown="2" description="..."/> <!-- cooldown in messages; 0 or omitted = always ready -->',
      '<passive name="Tough" ptype="stat" description="..."/> <!-- ptype: special|stat -->',
      '<status name="Dazed" modifiers="Aim -2" effect="..."/> <!-- TEMPORARY conditions only, removed when they end -->',
      "</char>",
      "</party>",
      "</setup>"
    ];
    var charPromptHeader = () => [
      "You are the character engine of a tabletop-style roleplay tracker.",
      "You receive a character name, optional details, the recent chat and optional REFERENCE characters, and propose a full tracked sheet for that ONE character.",
      "Respond with ONLY the <setup> XML block (no markdown fences, no prose), with this shape:",
      shapeLines(CHAR_RESPONSE_SHAPE_LINES),
      "",
      "Rules:",
      "- Exactly ONE <char> inside <party>, named exactly as requested.",
      "- REFERENCE CHARACTERS, when given, are the template: mirror their stat structure, resource names, ranges and granularity so similar characters stay comparable (an SSM with Ammo 0-36 stays Ammo 0-36), while adapting values, skills and descriptions to THIS character's role and details.",
      "- Without references, YOU decide which systems the character uses: give containers ONLY when they matter for THEM (a brute: resources+attributes; a mage: skills+passives; a quartermaster: inventory). Empty containers are correct when a system does not apply.",
      "- Stats, ranges and quantities must be deliberate — reflect the character's role and the scenario's pressure. No filler.",
      "- Every entry gets a short, IN-WORLD description — a fact about the thing itself, never meta commentary ('tracks', 'resource for', 'important for this character'). Never leave descriptions empty.",
      "- NO PURPLE PROSE: descriptions are plain and factual — one short sentence, concrete words, no flowery or literary language, no stacked adjectives, no metaphors or atmosphere. Write like a gear tag, not a novel: 'Veteran sergeant, bark commands' — NOT 'a scarred warrior whose weathered gaze carries the weight of a thousand fallen campaigns'.",
      "- Resources are turn-to-turn meters updated during play (Health, Stamina, Ammo, Sanity, Stress) with sensible custom ranges (Health 0-100, Ammo 0-36 = one revolver loadout). Attributes are milestone stats (Strength, Fortitude, Dexterity, Charisma) without hard caps, changed rarely.",
      "- CALIBRATE NUMBERS to the world: starting quantities and ranges must imply real scale. Anchor non-obvious scales in the description (e.g. 'a meal costs about 15').",
      "- DRIFT RATES: anything that changes ON ITS OWN as time passes (Hunger, Fatigue, rations, perishable items, clocks, fuel) MUST state in its description HOW MUCH it decays/increases and on what cadence — per message, scene, day or rest — plus what reverses or resets it ('Hunger rises 1 per scene; a full meal resets it to 0'). Values that only move through play (Health, Ammo, money) get no invented drift.",
      "- LEVEL: when the prompt states a level, use it; when progression is active WITHOUT a stated level, INFER it from the context (recent chat, details, reference levels) and report it in level (whole number, at least 1). Level 1 is ONLY for genuine beginners (fresh recruits, newly awakened heroes) — never default to it: a veteran, career soldier, established mage or mid-campaign joiner sits clearly higher. Stay at or below the LEVEL CAP given in the progression rules below. Without progression, omit the attribute.",
      '- SCALING RESOURCES: every character who fights, exerts or casts ALWAYS carries the core resources Health and Stamina, plus Mana when magic or powers fit their role — these anchors stay even when the rest of the sheet is minimal. When progression is active, at most 1-2 of these core resources may use a max formula mixing Level AND attribute names (e.g. "100+(Level*10)", "80+(Endurance*25)") instead of a plain number — everything else stays a plain number. Without progression, never use formulas.',
      "- Omit tags that do not apply. Never invent entries outside the given shapes.",
      "",
      skillGuidelines()
    ].join("\n");
    async function runCharLLM(systemPrompt3, userContent, name, feature) {
      const reply = await generateFor(feature, [
        { role: "system", content: systemPrompt3 },
        { role: "user", content: `${userContent}

Reminder: whatever else you write, deliver the proposal inside <setup>...</setup> — that block is what the system reads.` }
      ]);
      const proposal = sanitizeProposal(parseSetupXml(String(reply || "")));
      const char = proposal?.party?.[0] || null;
      if (!char) {
        logDebug("characterGenerator: no <char> in reply");
        return null;
      }
      if (feature !== "randomEnemy") char.name = name;
      return char;
    }
    function progressionBlocks(targetLevel = null, isEnemy = false) {
      if (!progression.isEnabled()) {
        logDebug("characterGenerator: progressionBlocks — progression DISABLED, no level anchor sent to the LLM");
        return [];
      }
      const partyLevel = progression.partyLevel();
      const cap = Math.max(1, Math.trunc(Number(progression.getConfig().max_level) || 99));
      const tiers = String(progression.getConfig().exp_guidelines || "").trim();
      const explicit = targetLevel === null || targetLevel === void 0 || targetLevel === "" ? 0 : Math.max(1, Math.trunc(Number(targetLevel) || 0));
      const budget = (lvl) => progression.attrBudgetForLevel(lvl);
      const cfgP = progression.getConfig();
      const per = Math.max(0, Math.trunc(Number(cfgP.attr_points_per_level) || 0));
      const start = Math.max(0, Math.trunc(Number(cfgP.attr_starting_budget) || 0));
      const budgetRule = per > 0 ? `TOTAL attribute points at level L = ${start} + (L-1)*${per}` : `TOTAL attribute points at any level = ${start}`;
      const anchor = explicit ? isEnemy ? `THIS ENEMY is level ${explicit} (the party is around level ${partyLevel}) — calibrate its total attribute points to roughly ${budget(explicit)} and scale starting resources (Health and similar) to that threat level.` : `THIS CHARACTER joins the party at level ${explicit} (the party is around level ${partyLevel}) — calibrate their total attribute points to roughly ${budget(explicit)} and scale starting resources (Health and similar) to that level.` : `No level was given — judge this character's level from THEIR OWN background (details, recent chat, reference levels${isEnemy ? "; fair fight = the party's level, a boss above it, a minion below it" : "; it can be anything from 1 to the cap — do NOT copy the party's level"}) and report it in <char level="...">. Level 1 only for genuine beginners. ${budgetRule}. Scale starting resources (Health and similar) to that level.`;
      logDebug(`characterGenerator: progressionBlocks — partyLevel=${partyLevel}, explicitTarget=${explicit || "(none — auto infer)"}, cap=${cap}, budgetRule="${budgetRule}"`);
      return [
        "PROGRESSION ACTIVE: the party is around level " + partyLevel + ".",
        anchor,
        `LEVEL CAP: ${cap} — never report a level above it.`,
        ...tiers ? [`TIER ANCHORS (world seniority ladder): ${tiers}`] : []
      ];
    }
    function enemyBlocks() {
      return [
        "ENEMY SHEET: this character is a HOSTILE threat tracked in the Enemies tab, not a party member.",
        "- Bias toward combat-relevant containers: Health-style resources, attributes, skills and passives. Inventory only when they carry loot; statuses only for conditions they ALREADY start with.",
        "- Calibrate danger against the party: a fair fight at the party's level, a boss above it, a minion below it."
      ];
    }
    function briefBlocks({ name, details, references, level = null, kind = "party", useCard = true }) {
      const d = stateManager.getData();
      const existingParts = [
        `<party>${(d.characters || []).map((c) => escAttr2(c.name)).join(", ")}</party>`,
        `<roster>${(d.roster || []).map((r) => escAttr2(r.name)).join(", ")}</roster>`,
        ...kind === "enemy" ? [`<enemies>${(d.enemies || []).map((e) => escAttr2(e.name)).join(", ")}</enemies>`] : []
      ];
      const blocks = [
        entryFieldShapes(),
        // Party members follow the chat's standard card; enemies only when
        // the chat's card covers them (the card dialog's enemy option).
        ...(kind !== "enemy" || enemiesFollowCard(d)) && useCard ? templatePromptBlock(d, escAttr2) : [],
        ...progressionBlocks(level, kind === "enemy"),
        ...kind === "enemy" ? enemyBlocks() : [],
        "",
        "EXISTING SETUP (names only — the new character must not duplicate them):",
        "<existing>",
        ...existingParts,
        "</existing>",
        "",
        "NEW CHARACTER BRIEF:",
        name ? `name: ${name}` : "Choose an original name that fits the brief.",
        `details: ${String(details || "").trim() || "(none — infer from the recent chat and references)"}`
      ];
      if (references.length) {
        blocks.push(
          "",
          "REFERENCE CHARACTERS (mirror their stat structure, names and ranges; adapt values to THIS character):",
          ...references.map(characterToXml)
        );
      }
      return blocks;
    }
    async function deepContextBlocks(details) {
      const s = extension_settings[extensionName];
      const brief = scenarioBriefBlock();
      const out = brief ? ["", brief] : [];
      if (!s.deep_context) return out;
      const deep = await buildDeepContext(String(details || ""), { showAll: true });
      return deep ? [...out, "", "<deep_context>", deep, "</deep_context>"] : out;
    }
    function chatBlocks(count = null) {
      const s = extension_settings[extensionName];
      const lines = recentChatLines(count ?? s.wizard_chat_messages);
      return lines.length ? ["", "RECENT CHAT (context):", ...lines] : [];
    }
    function enemyFallbackReferences(name) {
      const needle = String(name || "").trim().toLowerCase();
      return (stateManager.getData().enemies || []).filter((e) => e.name && String(e.name).trim().toLowerCase() !== needle && e.state?.mode !== "dead").slice(0, 3);
    }
    async function generateCharacterProposal({ name, details, references = [], level = null, kind = "party", chatMessages = null, feature = kind === "enemy" ? "enemy" : "character", useCard = true } = {}) {
      const s = extension_settings[extensionName];
      if (!s.enabled) return null;
      try {
        const refs = kind === "enemy" && !(references || []).length ? enemyFallbackReferences(name) : references;
        const blocks = [
          ...briefBlocks({ name, details, references: refs, level, kind, useCard }),
          ...await deepContextBlocks(details),
          ...chatBlocks(chatMessages)
        ];
        const header = feature === "randomEnemy" ? charPromptHeader().replace("named exactly as requested", "with a new, distinctive name of your choice") : charPromptHeader();
        const char = await runCharLLM(header, blocks.join("\n"), name, feature);
        if (char) {
          logDebug(`characterGenerator: proposal for "${name}" — ` + CHARACTER_CONTAINERS.map((k) => `${k}=${(char[k] || []).length}`).join(" "));
        }
        return char;
      } catch (e) {
        console.error("[Game Manager] character generation failed:", e);
        return null;
      }
    }
    var MAX_QUEUE = 8;
    function settings3() {
      return gmSettings();
    }
    function spawnReviewEnabled() {
      const s = settings3();
      return !!(s.enabled && s.auto_update && s.feature_character_creator && s.feature_spawn_review);
    }
    var characterSpawner = {
      _queue: [],
      // pending briefs: { name, kind, details, level }
      _generating: /* @__PURE__ */ new Map(),
      _busy: false,
      // a proposal is being generated right now
      // Queues one brief. Returns true when it was accepted (genuinely new —
      // not already tracked, archived or queued); false otherwise.
      queueBrief({ name, kind = "party", details = "", level = null } = {}, reviewOnly = false) {
        if (!spawnReviewEnabled()) return false;
        name = String(name ?? "").trim();
        if (!name) return false;
        kind = kind === "enemy" ? "enemy" : "party";
        if (kind === "enemy" && !settings3().feature_enemies) return false;
        const needle = name.toLowerCase();
        const d = stateManager.getData();
        const pool = [
          ...d.characters || [],
          ...d.roster || [],
          ...d.enemies || [],
          ...d.enemyArchive || []
        ];
        if (pool.some((c) => String(c.name).toLowerCase() === needle)) return false;
        if (this._generating.has(needle) || this._queue.some((b) => b.name.toLowerCase() === needle)) return false;
        if (!reviewOnly && kind === "enemy" && settings3().dynamic_enemy_creation) {
          const job = this._autoCreateEnemy({ name, details: String(details || "").trim(), level: Number(level) || null });
          this._generating.set(needle, job.finally(() => this._generating.delete(needle)));
          return true;
        }
        if (this._queue.length >= MAX_QUEUE) this._queue.shift();
        this._queue.push({ name, kind, details: String(details || "").trim(), level: Number(level) || null });
        logDebug(`characterSpawner: queued "${name}" (${kind}) — ${this._queue.length} pending`);
        this._renderChip();
        return true;
      },
      pendingCount() {
        return this._queue.length;
      },
      // Requests run concurrently. Include their results in the same swipe
      // as the tracker response, before a later turn can replace that state.
      async finishEnemies() {
        await Promise.all(this._generating.values());
      },
      async _autoCreateEnemy({ name, details, level }) {
        const chat = getContext();
        try {
          const char = await generateCharacterProposal({ name, details, references: [], level, kind: "enemy", chatMessages: 10, feature: "autoEnemy" });
          if (!chat.alive() || !spawnReviewEnabled() || !settings3().feature_enemies || !settings3().dynamic_enemy_creation) return;
          if (!char) {
            gmNotify(`Could not generate a sheet for ${name} — check Dynamic enemy creation in Models by feature.`, "error");
            return;
          }
          const created = stateManager.addEnemy(name, char);
          if (progression.isEnabled()) {
            created.progression = { ...progression.trackOf(created), level: level ?? char.level ?? progression.partyLevel() };
            stateManager.emitChange("spawn_enemy_dynamic");
          }
          gmNotify(`Enemy ${created.name} generated and injected.`, "success");
          logDebug(`characterSpawner: dynamically created "${created.name}"`);
        } catch (e) {
          console.error("[Game Manager] dynamic enemy creation failed:", e);
        }
      },
      // Chip click: generate the next brief's sheet and open the review page.
      async reviewNext() {
        if (this._busy || !this._queue.length) return;
        if ($("#gm_creator_overlay").length) return;
        let brief = null;
        while (this._queue.length) {
          const candidate = this._queue.shift();
          const needle = candidate.name.toLowerCase();
          const d = stateManager.getData();
          const known = [...d.characters || [], ...d.roster || [], ...d.enemies || []].some((c) => String(c.name).toLowerCase() === needle);
          if (!known) {
            brief = candidate;
            break;
          }
          logDebug(`characterSpawner: dropped "${candidate.name}" — already tracked`);
        }
        this._renderChip();
        if (!brief) return;
        this._busy = true;
        try {
          const char = await generateCharacterProposal({
            name: brief.name,
            details: brief.details,
            references: [],
            level: brief.level,
            kind: brief.kind,
            feature: brief.kind === "enemy" ? "spawnEnemy" : "spawnParty",
            // The tracker brief carries no scene context of its own —
            // give the generator a wider recent-chat window than the
            // wizard default so it knows WHERE the character appeared.
            chatMessages: 10
          });
          if (!char) {
            gmNotify(`Could not generate a sheet for ${brief.name} — check Models by feature in settings.`, "error");
            return;
          }
          const level = progression.isEnabled() ? brief.level ?? char.level ?? null : null;
          const { characterCreator } = await Promise.resolve().then(() => (init_workerUI(), workerUI_exports));
          characterCreator.openWithProposal({ char, mode: brief.kind, level, details: brief.details });
        } catch (e) {
          console.error("[Game Manager] character spawn failed:", e);
        } finally {
          this._busy = false;
          this._renderChip();
        }
      },
      // Dismisses every pending brief (chip X button).
      clear() {
        this._queue = [];
        this._renderChip();
      },
      // ---------- chip UI ----------
      // Persistent pill while briefs are pending: icon + name/count, tooltip
      // listing everyone waiting, click = review the next one, X = drop all.
      // Anchored ABOVE the chat input area (like a notification) so it never
      // hides behind the main panel; body fallback keeps the old corner spot.
      _renderChip() {
        if (getContext()?.effect) return getContext().effect("spawn", "briefs", [this._queue]);
        $("#gm_spawn_chip").remove();
        if (!this._queue.length || !spawnReviewEnabled()) return;
        const allEnemies = this._queue.every((b) => b.kind === "enemy");
        const names = this._queue.map((b) => `${b.name} (${b.kind})`).join(", ");
        const chip = $("<div>").attr({
          id: "gm_spawn_chip",
          title: `Waiting for review: ${names}`
        }).toggleClass("gm_spawn_enemy", allEnemies);
        chip.append(
          $("<i>").addClass(allEnemies ? "fa-solid fa-skull" : "fa-solid fa-user-plus"),
          $("<span>").text(this._queue.length === 1 ? this._queue[0].name : `${this._queue.length} new characters`)
        );
        const dismiss = $("<i>").addClass("fa-solid fa-xmark gm_spawn_dismiss").attr("title", "Discard all pending character proposals");
        dismiss.on("click", (e) => {
          e.stopPropagation();
          this.clear();
        });
        chip.append(dismiss);
        chip.on("click", () => this.reviewNext());
        $("#gm_host").append(chip);
      }
    };
    function escapeRe(s) {
      return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
    function mentionNeedles(name) {
      const full = String(name ?? "").trim().toLowerCase();
      const needles = /* @__PURE__ */ new Set();
      if (full.length >= 2) needles.add(full);
      const first = full.split(/\s+/)[0];
      if (first && first !== full && first.length >= 4) needles.add(first);
      return [...needles];
    }
    function isMentioned(text, name, aliases = []) {
      const hay = String(text ?? "");
      if (!hay) return false;
      const needles = [...mentionNeedles(name), ...(aliases || []).map((a) => String(a ?? "").trim().toLowerCase()).filter((a) => a.length >= 2)];
      return needles.some((n) => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(n)}(?![\\p{L}\\p{N}])`, "iu").test(hay));
    }
    var normName2 = (v) => String(v ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    var sameName = (a, b) => !!normName2(a) && normName2(a) === normName2(b);
    function findActor(list, name, aliasesOf) {
      const exact = list.find((x) => sameName(x.name, name));
      if (exact) return exact;
      const hits = list.filter((x) => (aliasesOf(x) || []).some((a) => sameName(a, name)));
      return hits.length === 1 ? hits[0] : null;
    }
    function planRotation(d, report = {}, { cap = 6, keepNames = [] } = {}) {
      const chars = d?.characters || [];
      const out = [];
      for (const name of report.leave || []) {
        const c = findActor(chars, name, (x) => x.aliases);
        if (!c || out.includes(c.id) || c.pinned || keepNames.some((k) => sameName(k, c.name))) continue;
        out.push(c.id);
      }
      if (out.length && out.length === chars.length) out.shift();
      const free = Math.max(0, cap - (chars.length - out.length));
      const ins = [];
      for (const name of report.join || []) {
        const r = findActor(d?.roster || [], name, (x) => x.sheet?.aliases);
        if (!r?.sheet || ins.includes(r.id)) continue;
        ins.push(r.id);
      }
      return { out, in: ins.slice(0, free) };
    }
    function presentRoster(d, text) {
      return (d?.roster || []).filter((r) => r.sheet && isMentioned(text, r.name, r.sheet.aliases));
    }
    var BLOCK_TAGS = ["change_values", "set_attributes", "set_traits", "add_items", "remove_items", "update_custom", "set_statuses", "clear_statuses", "use_skills", "grant_exp", "warnings", "threads", "enemies", "transfer", "renames", "deaths", "knockouts", "new_characters", "bonds", "chrono", "scene_cast"];
    var CAST_RE = /<(leave|join)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/gi;
    var BOND_RE = /<(bond_label|bond_thread|bond_status|bond_end|bond_stage)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/gi;
    var CHRONO_RE = /<(clock_update|new_schedule|plan_new|plan_update|plan_resolve)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/gi;
    var BLOCK_RE = new RegExp(`<(${BLOCK_TAGS.join("|")})>([\\s\\S]*?)<\\/\\1>`, "gi");
    var INNER_RE = /<(char|target|enemy|shared|resource|item|attribute|trait|entry|status|warning|warning_clear|thread|thread_clear|passive|skill|exp|death|ko|ko_clear)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/gi;
    var ENEMY_RE = /<enemy\b([^>]*?)(?:\/>|>([\s\S]*?)<\/enemy>)/gi;
    var MOVE_RE = /<move\b([^>]*?)(?:\/>|>([\s\S]*?)<\/move>)/gi;
    var RENAME_RE = /<rename\b([^>]*?)(?:\/>|>([\s\S]*?)<\/rename>)/gi;
    var NEWCHAR_RE = /<char\b([^>]*?)(?:\/>|>([\s\S]*?)<\/char>)/gi;
    function decodeEntities(str) {
      return String(str ?? "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    }
    function escAttr2(v) {
      return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    function parseAttrs(raw) {
      const out = {};
      const re = /([a-zA-Z_][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
      let m;
      while ((m = re.exec(raw)) !== null) {
        out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
      }
      return out;
    }
    function resolveNum(raw, source = "tool_action") {
      return resolveValue(raw, { source });
    }
    function parseToolBlocks(text) {
      const blocks = [];
      if (!text) return blocks;
      let m;
      BLOCK_RE.lastIndex = 0;
      while ((m = BLOCK_RE.exec(text)) !== null) {
        const block2 = { type: m[1].toLowerCase(), char: null, actions: [], raw: m[2] };
        let inner;
        INNER_RE.lastIndex = 0;
        while ((inner = INNER_RE.exec(m[2])) !== null) {
          const tag = inner[1].toLowerCase();
          const attrs = parseAttrs(inner[2] || "");
          const content = decodeEntities((inner[3] ?? "").trim());
          if (tag === "char" || tag === "target" || tag === "enemy") {
            block2.char = attrs.name || content || block2.char;
          } else {
            block2.actions.push({ tag, attrs, content });
          }
        }
        blocks.push(block2);
      }
      return blocks;
    }
    function extractNewCharacterBriefs(raw) {
      const briefs = [];
      if (!raw) return briefs;
      NEWCHAR_RE.lastIndex = 0;
      let m;
      while ((m = NEWCHAR_RE.exec(raw)) !== null) {
        const attrs = parseAttrs(m[1] || "");
        const name = String(attrs.name ?? "").trim();
        if (!name) continue;
        briefs.push({
          name,
          kind: String(attrs.kind || "party").toLowerCase() === "enemy" ? "enemy" : "party",
          details: String(attrs.details ?? "").trim(),
          level: Number(attrs.level) || null
        });
      }
      return briefs;
    }
    function applyAction(blockType, char, action) {
      const { tag, attrs, content } = action;
      const name = attrs.name ?? attrs.resource ?? attrs.item ?? attrs.attribute ?? attrs.entry ?? "";
      let ok = false;
      switch (tag) {
        case "resource":
          ok = stateManager.applyDelta(char.id, "resource", name, { delta: resolveNum(attrs.delta), value: resolveNum(attrs.value) });
          break;
        case "attribute":
          ok = stateManager.applyDelta(char.id, "attribute", name, { delta: resolveNum(attrs.delta), value: resolveNum(attrs.value) });
          break;
        case "item":
          if (blockType === "add_items") {
            ok = stateManager.addItem(char.id, { name, qty: resolveNum(attrs.qty) ?? 1, description: attrs.description ?? content ?? "" });
          } else if (blockType === "remove_items") {
            ok = stateManager.removeItem(char.id, name, resolveNum(attrs.qty) ?? null);
          }
          break;
        case "trait":
          if (blockType === "set_traits") {
            ok = stateManager.updateTrait(char.id, { name, value: attrs.value ?? content });
          }
          break;
        case "entry":
          if (blockType === "update_custom") {
            ok = stateManager.updateCustom({ name, value: attrs.value ?? content, description: attrs.description ?? "" });
          }
          break;
        case "status":
          if (blockType === "set_statuses") {
            ok = stateManager.updateStatus(char.id, { name, modifiers: attrs.modifiers ?? "", effect: attrs.effect ?? attrs.description ?? content ?? "" });
          } else if (blockType === "clear_statuses") {
            ok = stateManager.removeStatusByName(char.id, name);
          }
          break;
        case "skill":
          if (blockType === "use_skills") {
            ok = stateManager.useSkill(char.id, name);
          }
          break;
        case "exp":
          if (blockType === "grant_exp") {
            ok = progression.grantExp(char.id, resolveNum(attrs.amount ?? content)).applied;
          }
          break;
        case "warning":
          if (blockType === "warnings") {
            ok = stateManager.setWarning({ name, text: attrs.text ?? content });
          }
          break;
        case "warning_clear":
          if (blockType === "warnings") {
            ok = stateManager.clearWarning(name);
          }
          break;
        case "thread":
          if (blockType === "threads") {
            ok = stateManager.setThread({ name, text: attrs.text ?? content, ref: attrs.ref ?? "" });
          }
          break;
        case "thread_clear":
          if (blockType === "threads") {
            ok = stateManager.clearThread(name);
          }
          break;
        default:
          break;
      }
      if (!ok) {
        logDebug(`toolParser: NOT applied — <${blockType}> <${tag}${name ? ` name="${name}"` : ""}>${attrs.delta !== void 0 ? ` delta="${attrs.delta}"` : ""}${attrs.amount ? ` amount="${attrs.amount}"` : ""} on '${char?.name ?? "(party)"}' (resource/item/skill name not found on sheet, no-cooldown skill, or unsupported tag)`);
      }
      return ok;
    }
    function applyEnemyInner(enemy, inner, attrs) {
      let applied = 0;
      if (attrs.hp !== void 0 && attrs.hp !== "") {
        if (stateManager.applyDelta(enemy.id, "resource", "HP", { value: resolveNum(attrs.hp) })) applied++;
        else if (stateManager.addEntry(enemy.id, "resource", { name: "HP", value: resolveNum(attrs.hp) || 0, min: 0, max: String(attrs.hp_max ?? "").trim() !== "" ? String(attrs.hp_max).trim() : resolveNum(attrs.hp) || 100 })) applied++;
      }
      if (attrs.hp_delta !== void 0 && attrs.hp_delta !== "") {
        if (stateManager.applyDelta(enemy.id, "resource", "HP", { delta: resolveNum(attrs.hp_delta) })) applied++;
      }
      INNER_RE.lastIndex = 0;
      let im;
      while ((im = INNER_RE.exec(inner)) !== null) {
        const tag = im[1].toLowerCase();
        const a = parseAttrs(im[2] || "");
        const content = decodeEntities((im[3] ?? "").trim());
        const n = a.name ?? "";
        if (!n) continue;
        if (tag === "resource") {
          if (stateManager.applyDelta(enemy.id, "resource", n, { delta: resolveNum(a.delta), value: resolveNum(a.value) })) applied++;
          else if (stateManager.addEntry(enemy.id, "resource", { name: n, value: resolveNum(a.value) || 0, min: 0, max: String(a.max ?? "").trim() !== "" ? String(a.max).trim() : 100 })) applied++;
        } else if (tag === "attribute") {
          if (stateManager.applyDelta(enemy.id, "attribute", n, { delta: resolveNum(a.delta), value: resolveNum(a.value) })) applied++;
          else if (stateManager.addEntry(enemy.id, "attribute", { name: n, value: resolveNum(a.value) || 0 })) applied++;
        } else if (tag === "passive") {
          stateManager.addEntry(enemy.id, "passive", { name: n, ptype: a.ptype || "special", description: a.description ?? content ?? "" });
          applied++;
        } else if (tag === "skill") {
          stateManager.addEntry(enemy.id, "skill", { name: n, cost: a.cost ?? "", description: a.description ?? content ?? "" });
          applied++;
        } else if (tag === "status") {
          if (stateManager.updateStatus(enemy.id, { name: n, modifiers: a.modifiers ?? "", effect: a.effect ?? content ?? "" })) applied++;
        } else if (tag === "item") {
          if (stateManager.addItem(enemy.id, { name: n, qty: resolveNum(a.qty) ?? 1, description: a.description ?? content ?? "" })) applied++;
        }
      }
      return applied;
    }
    function applyEnemiesBlock(raw, enemyBriefs) {
      if (!raw) return 0;
      let applied = 0;
      ENEMY_RE.lastIndex = 0;
      let m;
      while ((m = ENEMY_RE.exec(raw)) !== null) {
        const attrs = parseAttrs(m[1] || "");
        const name = attrs.name ?? "";
        const action = String(attrs.action || "update").toLowerCase();
        if (!name) continue;
        if (action === "remove") {
          const enemy2 = stateManager.getEnemy(name);
          if (enemy2) {
            stateManager.removeEnemy(enemy2.id);
            applied++;
          } else {
            logDebug(`toolParser: enemies remove skipped — '${name}' is not tracked (never added, already removed, or name mismatch with the snapshot)`);
          }
          continue;
        }
        let enemy = stateManager.getEnemy(name);
        if (!enemy) {
          if (spawnReviewEnabled()) {
            characterSpawner.queueBrief(enemyBriefs.get(name.toLowerCase()) || { name, kind: "enemy" });
            continue;
          }
          enemy = stateManager.addEnemy(name);
          applied++;
        } else if (action === "add") {
          applied++;
        }
        applied += applyEnemyInner(enemy, m[2] ?? "", attrs);
      }
      return applied;
    }
    function applyTransferBlock(raw) {
      if (!raw) return 0;
      const s = gmSettings();
      let applied = 0;
      MOVE_RE.lastIndex = 0;
      let m;
      while ((m = MOVE_RE.exec(raw)) !== null) {
        const attrs = parseAttrs(m[1] || "");
        const name = String(attrs.name ?? "").trim();
        const to = String(attrs.to || "").toLowerCase();
        if (!name) continue;
        const d = stateManager.getData();
        const char = stateManager.getCharacter(name);
        const enemy = stateManager.getEnemy(name);
        const roster = d.roster.find((x) => String(x.name).toLowerCase() === name.toLowerCase());
        if ((to === "enemy" || to === "party" || to === "character") && s?.feature_enemies === false) continue;
        let done = null;
        if (to === "enemy") {
          if (char) done = stateManager.characterToEnemy(char.id);
          else if (roster) done = stateManager.rosterToEnemy(roster.id);
        } else if (to === "roster") {
          if (char) done = stateManager.demoteCharacter(char.id);
          else if (enemy) done = stateManager.enemyToRoster(enemy.id);
        } else if (to === "party" || to === "character") {
          if (enemy) done = stateManager.enemyToCharacter(enemy.id);
          else if (roster) done = stateManager.promoteRosterEntry(roster.id);
        }
        if (done) {
          applied++;
          logDebug(`toolParser: transferred '${name}' -> ${to}${attrs.reason ? ` (${attrs.reason})` : ""}`);
        } else {
          logDebug(`toolParser: transfer skipped (unknown actor or direction): '${name}' -> ${to || "(none)"}`);
        }
      }
      return applied;
    }
    function applyRenameBlock(raw) {
      if (!raw) return 0;
      let applied = 0;
      RENAME_RE.lastIndex = 0;
      let m;
      while ((m = RENAME_RE.exec(raw)) !== null) {
        const attrs = parseAttrs(m[1] || "");
        const from = String(attrs.from ?? attrs.name ?? "").trim();
        const to = String(attrs.to ?? "").trim();
        if (!from || !to || from.toLowerCase() === to.toLowerCase()) continue;
        const d = stateManager.getData();
        const taken = stateManager.getSheet(to) || d.roster.some((x) => String(x.name).toLowerCase() === to.toLowerCase());
        if (taken) {
          logDebug(`toolParser: rename skipped (target name already tracked): '${from}' -> '${to}'`);
          continue;
        }
        const target = stateManager.getSheet(from) || d.roster.find((x) => String(x.name).toLowerCase() === from.toLowerCase()) || null;
        if (target && stateManager.renameCharacter(target.id, to)) {
          applied++;
          logDebug(`toolParser: renamed '${from}' -> '${to}'`);
        } else {
          logDebug(`toolParser: rename skipped (unknown actor): '${from}'`);
        }
      }
      return applied;
    }
    function applyBondsBlock(raw, now) {
      let applied = 0;
      const players = playerNames();
      BOND_RE.lastIndex = 0;
      let m;
      while ((m = BOND_RE.exec(raw || "")) !== null) {
        const tag = m[1].toLowerCase();
        const attrs = parseAttrs(m[2] || "");
        const content = decodeEntities((m[3] ?? "").trim());
        const char = stateManager.getSheet(attrs.char || "");
        if (!char || isPlayerSheet(char, players)) {
          logDebug(`toolParser: skipping <${tag}> — no bond holder named '${attrs.char || ""}'`);
          continue;
        }
        let ok = false;
        if (tag === "bond_label") {
          ok = stateManager.setBondLabel(char.id, attrs.text ?? attrs.label ?? content);
        } else if (tag === "bond_thread" || tag === "bond_status") {
          ok = !!stateManager.applyBondStatus(char.id, {
            name: attrs.name,
            effect: attrs.effect,
            ends: attrs.ends,
            note: attrs.why ?? attrs.note ?? content
          }, now);
        } else if (tag === "bond_end") {
          ok = !!stateManager.endBondStatus(char.id, attrs.name ?? content, now);
        } else if (tag === "bond_stage") {
          const res = stateManager.applyBondStage(char.id, attrs.to ?? attrs.stage ?? content, now);
          ok = !res.rejected;
          if (res.rejected) logDebug(`toolParser: <bond_stage char="${char.name}"> rejected — ${res.rejected}`);
        }
        if (ok) applied++;
        else logDebug(`toolParser: NOT applied — <${tag} char="${char.name}"${attrs.name ? ` name="${attrs.name}"` : ""}> (unknown status, unchanged, or no bond bars)`);
      }
      return applied;
    }
    function applyChronoBlock(raw) {
      const d = stateManager.getData();
      const cfg = chronoConfig(d);
      const players = playerNames();
      const actions = [];
      CHRONO_RE.lastIndex = 0;
      let m;
      while ((m = CHRONO_RE.exec(raw || "")) !== null) {
        actions.push({ tag: m[1].toLowerCase(), attrs: parseAttrs(m[2] || ""), content: decodeEntities((m[3] ?? "").trim()) });
      }
      let applied = 0;
      const clock = actions.find((a) => a.tag === "clock_update");
      if (clock) {
        if (!cfg.clock) {
          if (stateManager.setClock(clock.attrs.date, clock.attrs.time)) applied++;
          else logDebug("toolParser: <clock_update> skipped — clock unset and no usable date/time");
        } else {
          const minutes = parseDelta(clock.attrs, clock.content);
          if (minutes && stateManager.advanceClock(minutes)) applied++;
        }
      }
      for (const { tag, attrs, content } of actions) {
        let ok = false;
        if (tag === "new_schedule") {
          if (!cfg.schedules_on) continue;
          const owner = stateManager.resolveChronoOwner(attrs.owner ?? attrs.char, players);
          ok = !!owner && (cfg.schedules_party || owner === PLAYER_OWNER) && !!stateManager.setSchedule(owner, attrs.date || cfg.clock?.date, parseScheduleLines(content));
        } else if (tag === "plan_new") {
          if (!cfg.plans_on) continue;
          ok = !!stateManager.addPlan({ title: attrs.title, date: attrs.date, time: attrs.time, note: attrs.note ?? content })?.created;
        } else if (tag === "plan_update") {
          if (!cfg.plans_on) continue;
          ok = !!stateManager.updatePlan(attrs.title ?? content, { date: attrs.date, time: attrs.time, note: attrs.note });
        } else if (tag === "plan_resolve") {
          if (!cfg.plans_on) continue;
          ok = !!stateManager.resolvePlan(attrs.title ?? content, attrs.outcome ?? attrs.status ?? "kept");
        } else {
          continue;
        }
        if (ok) applied++;
        else logDebug(`toolParser: NOT applied — <${tag}${attrs.title ? ` title="${attrs.title}"` : ""}${attrs.owner ? ` owner="${attrs.owner}"` : ""}> (unknown owner/title, duplicate, already resolved or no change)`);
      }
      return applied;
    }
    function parseSceneCast(raw) {
      const report = { leave: [], join: [] };
      CAST_RE.lastIndex = 0;
      let m;
      while ((m = CAST_RE.exec(raw || "")) !== null) {
        const attrs = parseAttrs(m[2] || "");
        const name = String(attrs.name ?? decodeEntities(m[3] ?? "")).trim();
        if (name) report[m[1].toLowerCase()].push(name);
      }
      return report;
    }
    function applySceneCast(report) {
      const plan = planRotation(stateManager.getData(), report, {
        cap: Math.max(1, Math.trunc(Number(gmSettings().max_party_size) || 6)),
        keepNames: playerNames()
      });
      const moved = stateManager.applyRotation(plan);
      logDebug(`toolParser: scene cast — out [${moved.out.join(", ")}], in [${moved.in.join(", ")}] (reported leave [${report.leave.join(", ")}], join [${report.join.join(", ")}])`);
      return moved.out.length + moved.in.length;
    }
    var BLOCK_CONTAINERS = {
      add_items: "inventory",
      remove_items: "inventory",
      use_skills: "skills",
      set_statuses: "statuses",
      clear_statuses: "statuses",
      update_custom: "custom"
    };
    function applyToolBlocks(blocks, { autoCreateChars = false, now = null } = {}) {
      let applied = 0;
      const cast = { leave: [], join: [] };
      const enemyBriefs = /* @__PURE__ */ new Map();
      if (spawnReviewEnabled() && blocks.some((b) => b.type === "enemies")) {
        for (const block2 of blocks) {
          if (block2.type !== "new_characters") continue;
          for (const brief of extractNewCharacterBriefs(block2.raw)) {
            if (brief.kind === "enemy") enemyBriefs.set(brief.name.toLowerCase(), brief);
          }
        }
      }
      for (const block2 of blocks) {
        if (block2.type === "scene_cast") {
          if (!gmSettings().feature_roster_rotation) continue;
          const r = parseSceneCast(block2.raw);
          cast.leave.push(...r.leave);
          cast.join.push(...r.join);
          continue;
        }
        if (block2.type === "bonds") {
          if (!gmSettings().feature_bonds || !bondDefs(stateManager.getData()).length) continue;
          const chat = getContext()?.chat;
          applied += applyBondsBlock(block2.raw, now ?? Math.max(0, (chat?.length || 1) - 1));
          continue;
        }
        if (block2.type === "chrono") {
          if (!gmSettings().feature_chrono) continue;
          applied += applyChronoBlock(block2.raw);
          continue;
        }
        if (block2.type === "enemies") {
          applied += applyEnemiesBlock(block2.raw, enemyBriefs);
          continue;
        }
        if (block2.type === "transfer") {
          applied += applyTransferBlock(block2.raw);
          continue;
        }
        if (block2.type === "renames") {
          applied += applyRenameBlock(block2.raw);
          continue;
        }
        if (block2.type === "new_characters") {
          if (!spawnReviewEnabled()) continue;
          for (const brief of extractNewCharacterBriefs(block2.raw)) {
            if (characterSpawner.queueBrief(brief)) applied++;
          }
          continue;
        }
        if (block2.type === "warnings") {
          if (gmSettings().feature_warnings === false) continue;
          for (const action of block2.actions) {
            if (applyAction(block2.type, null, action)) applied++;
          }
          continue;
        }
        if (block2.type === "threads") {
          for (const action of block2.actions) {
            if (applyAction(block2.type, null, action)) applied++;
          }
          continue;
        }
        if (block2.type === "deaths") {
          if (gmSettings().feature_death === false) continue;
          for (const action of block2.actions) {
            const target = stateManager.getCharacter(action.attrs.char || "");
            if (target) {
              if (stateManager.setState(target.id, "dead", action.attrs.reason ?? action.content ?? "")) applied++;
              continue;
            }
            const enemy = stateManager.getEnemy(action.attrs.char || "");
            if (enemy) {
              stateManager.removeEnemy(enemy.id);
              applied++;
              continue;
            }
            logDebug("toolParser: skipping death for unknown character:", action.attrs.char || "(none)");
          }
          continue;
        }
        if (block2.type === "knockouts") {
          for (const action of block2.actions) {
            const target = stateManager.getCharacter(action.attrs.char || "");
            if (!target) {
              logDebug("toolParser: skipping knockout for unknown character:", action.attrs.char || "(none)");
              continue;
            }
            if (action.tag === "ko_clear") {
              if (stateManager.clearState(target.id)) applied++;
            } else if (stateManager.setState(target.id, "ko", action.attrs.reason ?? action.content ?? "")) applied++;
          }
          continue;
        }
        const gated = BLOCK_CONTAINERS[block2.type];
        if (gated && !containerEnabled(gated)) {
          logDebug(`toolParser: skipping <${block2.type}> — ${gated} disabled for this chat`);
          continue;
        }
        if (block2.type === "change_values" && block2.actions.some((a) => a.tag === "shared")) {
          const sharedOn = containerEnabled("sharedResources");
          for (const action of block2.actions) {
            if (action.tag !== "shared" || !sharedOn) continue;
            const name = action.attrs.name ?? action.content ?? "";
            if (stateManager.applySharedDelta(name, { delta: resolveNum(action.attrs.delta), value: resolveNum(action.attrs.value) })) applied++;
          }
          block2.actions = block2.actions.filter((a) => a.tag !== "shared");
          if (!block2.actions.length) continue;
        }
        const char = block2.char ? stateManager.getSheet(block2.char) : stateManager.getActiveCharacter();
        if (!char) {
          if (autoCreateChars && block2.char) {
            const created = stateManager.addCharacter(block2.char, null);
            for (const action of block2.actions) if (applyAction(block2.type, created, action)) applied++;
          } else {
            logDebug("toolParser: skipping block for unknown character:", block2.char || "(none)");
          }
          continue;
        }
        for (const action of block2.actions) {
          if (applyAction(block2.type, char, action)) applied++;
        }
      }
      if (cast.leave.length || cast.join.length) applied += applySceneCast(cast);
      if (applied > 0) stateManager.emitChange("tool_parser");
      return applied;
    }
    var oneLine2 = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
    var xmlEl = (tag, attrs = {}, bodyText = "") => {
      const list = Object.entries(attrs).filter(([, v]) => v !== void 0 && v !== null && v !== "").map(([k, v]) => `${k}="${escAttr2(v)}"`);
      const open = `<${tag}${list.length ? ` ${list.join(" ")}` : ""}`;
      return bodyText ? `${open}>${bodyText}</${tag}>` : `${open}/>`;
    };
    var entryEl = (name, value, bodyText = "") => {
      const key22 = escAttr2(name || "?");
      const open = value ? `${key22}="${escAttr2(value)}"` : key22;
      return bodyText ? `<${open}>${bodyText}</${key22}>` : `<${open}/>`;
    };
    var bodyEsc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    var body = (v, enabled2) => enabled2 ? bodyEsc(oneLine2(v)) : "";
    var resourceXml = (r, descriptions = true, actor = null) => {
      const max = resolveResourceMax(actor, r);
      const val = Number.isFinite(max) ? `${r?.value ?? 0}/${max}${Number(r?.min) > 0 ? ` (min ${Number(r.min)})` : ""}` : String(r?.value ?? 0);
      return entryEl(r?.name, val, body(r?.description, descriptions));
    };
    var attributeXml = (a, descriptions = true) => entryEl(a?.name, String(a?.value ?? 0), body(a?.description, descriptions));
    var traitXml = (t, descriptions = true) => {
      const explain = String(t?.description ?? "").trim();
      if (explain && descriptions) return entryEl(t?.name, oneLine2(t?.value ?? ""), body(explain, true));
      return entryEl(t?.name, "", body(t?.value ?? "", true));
    };
    var itemXml = (i, descriptions = true) => entryEl(i?.name, (i?.qty ?? 1) !== 1 ? String(i?.qty ?? 1) : "", body(i?.description, descriptions));
    var skillXml = (s, descriptions = true) => {
      const bits = [];
      const cost = String(s?.cost || "").trim();
      if (cost) bits.push(`cost: ${cost}`);
      if (Number(s?.cooldown) > 0) bits.push(`cd: ${Number(s.cooldown)}`);
      const name = `${s?.name ?? "?"}${(Number(s?.cooldown_left) || 0) > 0 ? "*" : ""}`;
      return entryEl(name, bits.join(", "), body(s?.description, descriptions));
    };
    var passiveXml = (p, descriptions = true) => entryEl(p?.name, "", body(p?.description, descriptions));
    var statusXml = (s, descriptions = true) => entryEl(s?.name, String(s?.modifiers || "").trim(), body(s?.effect, descriptions));
    var sharedXml = (r, descriptions = true) => entryEl(r?.name, String(r?.qty ?? 0), body(r?.description, descriptions));
    var customXml = (c, descriptions = true) => entryEl(c?.name, String(c?.value ?? ""), body(c?.description, descriptions));
    var SECTIONS = {
      resources: resourceXml,
      attributes: attributeXml,
      traits: traitXml,
      inventory: itemXml,
      skills: skillXml,
      passives: passiveXml,
      statuses: statusXml
    };
    var ALL_SECTIONS = Object.keys(SECTIONS);
    function sheetXml(actor, {
      tag = "char",
      sections = ALL_SECTIONS,
      descriptions = true,
      attrs = {},
      filter = null
    } = {}) {
      const attrList = [`name="${escAttr2(actor?.name)}"`];
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== void 0 && v !== null && v !== "") attrList.push(`${k}="${escAttr2(v)}"`);
      }
      const children = sections.filter((s) => SECTIONS[s] && containerEnabled(s)).map((s) => {
        const entries = (actor?.[s] || []).filter((e) => !filter || filter(e, s));
        if (!entries.length) return "";
        return `<${s}>${entries.map((e) => SECTIONS[s](e, descriptions, actor)).join("")}</${s}>`;
      }).join("");
      if (!children) return `<${tag} ${attrList.join(" ")}/>`;
      return `<${tag} ${attrList.join(" ")}>${children}</${tag} ${escAttr2(actor?.name)}>`;
    }
    init_context();
    var valueGuidelines = () => {
      if (extension_settings[extensionName]?.value_guidelines === false) return "";
      return [
        "NUMERIC VALUE GUIDELINES — apply to every numeric value you report (delta, value, qty, amount, chance terms):",
        '- ARITHMETIC: values may be pure arithmetic expressions ("15-9+2", "(18/2)-3", "2*4") — the engine evaluates them EXACTLY. When a number is composed of several sheet terms, report the EXPRESSION instead of a pre-summed guess (e.g. delta="-(6+3+2)" for base damage + attribute + passive).',
        '- DICE (TRUE RNG): values may contain dice notation — "1d20", "2d6+3", "(2d10)*2" — the engine rolls REAL random dice. NEVER simulate, guess or fake randomness yourself: when the outcome is genuinely random, write the dice and let the engine roll it.',
        '- RANGES: an effect that can vary ("deals 1 to 10 damage") becomes the die that spans it: 1d10, or 2d6+3 for 5-15.',
        '- ALREADY DEFINED: when a sheet, skill or effect already states its exact value or dice ("18 damage + 4 per point of STR", "2d6 slashing"), report THAT definition as-is — never replace a defined term with your own dice or estimate. The dice/RANGES rules are ONLY for values nothing on the sheets defines.',
        "- NO SHEET BASIS: a generic move with NO tracked skill and NO damage term (a bare punch, kick, elbow, headbutt, shove) never gets a full-power invented expression. Treat it as narrative flavor (no value) when the narration does not stress a real impact; when a hit clearly lands, anchor it in the ACTOR'S OWN BUILD — roughly 10–20% of their weakest damage-dealing skill, or a small fraction of the relevant attribute when they have no damaging skills at all.",
        '- CHANCE TRIGGERS: a percentage chance becomes a coin die inside the expression — 50% = 1d2 (result 1 = trigger), 25% = 1d4, 10% = 1d10 (result 1 = trigger). A 50% chance to halve 8 damage: delta="-(8/1d2)" (d2=1 → 8, d2=2 → 4).',
        '- TRANSPARENCY: every die the engine rolls shows the player a visible "Dice Rolled ... -> result" notification — prefer honest dice over invented averages.'
      ].join("\n");
    };
    function contestAttrs(raw) {
      const out = {};
      const re = /([a-zA-Z_][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>/]+))/g;
      let m;
      while ((m = re.exec(String(raw ?? ""))) !== null) {
        out[m[1].toLowerCase()] = String(m[2] ?? m[3] ?? m[4] ?? "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
      }
      return out;
    }
    function contestRoll(a, text) {
      const num = (v) => Number(String(v ?? "").replace(/\s+/g, ""));
      const mod = Math.max(-30, Math.min(30, Math.trunc(num(a.mod)) || 0));
      const dcRaw = num(a.dc);
      const dc = String(a.dc ?? "").trim() !== "" && Number.isFinite(dcRaw) ? Math.max(1, Math.min(40, Math.trunc(dcRaw))) : null;
      const advRaw = String(a.adv ?? a.advantage ?? "").trim();
      const adv = /^(true|yes|adv|advantage|1)$/i.test(advRaw) ? 1 : /^(dis|disadvantage|-1)$/i.test(advRaw) ? -1 : 0;
      const impossible = /^(true|yes|1)$/i.test(String(a.impossible ?? "").trim()) || /impossible/i.test(String(a.dc ?? ""));
      const bounded = (v, lo, hi) => {
        const n = num(String(v ?? "").replace(/%$/, ""));
        return String(v ?? "").trim() !== "" && Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.trunc(n))) : null;
      };
      const dieSize = (v) => {
        const m = /^\s*d?(\d+)\s*$/i.exec(String(v ?? ""));
        return m ? Math.max(4, Math.min(20, Number(m[1]))) : null;
      };
      return {
        actor: String(a.actor || "").trim(),
        mod,
        dc,
        adv,
        impossible,
        pool: bounded(a.pool, 0, 20),
        opp: bounded(a.opp ?? a.opposed, 0, 20),
        target: bounded(a.target ?? a.chance, 1, 99),
        die: dieSize(a.die),
        vs: dieSize(a.vs),
        reason: String(text ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200)
      };
    }
    function parseOracleGroups(text) {
      const groups = [];
      if (!text) return groups;
      const re = /<clash\b([^>]*?)>([\s\S]*?)(?:<\/clash>|$)/gi;
      let m;
      while ((m = re.exec(text)) !== null) {
        const attrs = contestAttrs(m[1]);
        const body2 = m[2] || "";
        const sides = [];
        const sideRe = /<side\b([^>]*?)(?:\/>|>)/gi;
        let s;
        while ((s = sideRe.exec(body2)) !== null) {
          const a = contestAttrs(s[1]);
          if (!String(a.actor || "").trim()) continue;
          sides.push({
            who: String(a.who || "party").toLowerCase() === "enemy" ? "enemy" : "party",
            actor: String(a.actor).trim(),
            speed: Math.max(0, Math.trunc(Number(a.speed) || 0)),
            action: String(a.action || "").trim().slice(0, 140)
          });
        }
        const tiers = [];
        const tierRe = /<tier\b([^>]*?)>([\s\S]*?)<\/tier>/gi;
        let t;
        while ((t = tierRe.exec(body2)) !== null) {
          const a = contestAttrs(t[1]);
          tiers.push({
            name: String(a.name || "").trim(),
            chance: Math.max(0, Number(a.chance) || 0),
            outcome: stripEffects(t[2]).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"),
            effects: parseEffects2(t[2])
          });
        }
        const rollM = /<roll\b([^>]*?)(?:\/>|>([\s\S]*?)<\/roll>)/i.exec(body2);
        const roll = rollM ? contestRoll(contestAttrs(rollM[1]), rollM[2]) : null;
        groups.push({ title: String(attrs.title || "Clash").slice(0, 100), sides, tiers, roll });
      }
      return groups;
    }
    function sanitizeOracleGroups(groups) {
      return (Array.isArray(groups) ? groups : []).map((g) => ({
        title: String(g?.title || "Clash").slice(0, 100),
        sides: (g?.sides || []).filter((sd) => sd?.actor),
        tiers: (g?.tiers || []).filter((t) => t?.name && t.outcome),
        roll: g?.roll || null
      })).filter((g) => g.sides.length && g.tiers.length >= 2);
    }
    function parseContestTag(text) {
      const src = String(text ?? "");
      const end = /<contest_end\b/i.test(src);
      const m = /<contest\b([^>]*?)(?:\/>|>[\s\S]*?<\/contest>)/i.exec(src);
      if (!m) return { contest: null, end };
      const a = contestAttrs(m[1]);
      const kind = String(a.kind || "").trim().toLowerCase();
      const rivals = String(a.rivals || a.rival || "").split(/[,;]+/).map((n) => n.trim()).filter(Boolean).slice(0, 8);
      const round = !/^(false|no|0)$/i.test(String(a.round ?? "").trim());
      return { contest: { kind, rivals, round }, end };
    }
    function parseActs(text) {
      const out = [];
      const re = /<act\b([^>]*?)(?:\/>|>([\s\S]*?)<\/act>)/gi;
      let m;
      while ((m = re.exec(String(text ?? ""))) !== null) {
        const a = contestAttrs(m[1]);
        const actor = String(a.actor || a.char || "").trim();
        if (!actor) continue;
        const body2 = String(m[2] || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
        const title = String(a.title || a.action || "").trim();
        out.push({
          actor,
          speed: Math.max(0, Math.trunc(Number(a.speed) || 0)),
          title: title.slice(0, 80),
          text: (body2 || title).slice(0, 200),
          target: String(a.target || "").trim().slice(0, 80),
          after: String(a.after || "").trim().slice(0, 80)
        });
      }
      return out;
    }
    var MAX_CONTEXT_MESSAGES = 6;
    var SYSTEM_PROMPT = [
      "You are the PRE-PASS ROUTER of a tabletop-style roleplay game system that runs alongside a story engine LLM.",
      "",
      "YOUR OBJECTIVE:",
      "Before every player action reaches the story engine, you judge what that action IMPLIES and decide what the game system must do this turn. You are the only gate: nothing is injected, rolled, or spent unless you say so. You do not write the story, you do not narrate, you do not talk to the player — you route.",
      "",
      "WHAT YOU RECEIVE:",
      "- TRACKED STATE: the party (characters, skills, statuses, each character's own resources and attributes/stats), the party-wide SHARED resources (money, food, ammo...), active warnings, OPEN THREADS, and optionally enemies.",
      "- OPEN THREADS: untracked/unfinished things the post-pass left for itself (ongoing trips with resources spent so far, half-done actions) and secrets hidden from the player. Use them to keep continuity (e.g. a <transaction> or <note> that accounts for the fuel already burned) and to reveal a secret ONLY when the scene genuinely demands it.",
      "- <scene_context>: the last few messages of the roleplay as one past-context block — everything in it (actions, rolls, outcomes) already happened and was ALREADY tracked (specific note inside the block): use it for situational awareness, never as the thing you are judging.",
      "- PLAYER ACTION: the message you must judge — the ONLY thing this turn's decisions follow from.",
      "",
      "CORE PRINCIPLES:",
      '- Judge INTENT, not keywords. "I hand him the coins" implies a money transaction even though no resource is named; "I swing at it again" can need a roll even though no skill is named. Conversely, naming a skill or resource in a trivial context ("I mention Fireball to the mage") triggers NOTHING.',
      "- Minimal injection. The story engine must stay lean: inject ONLY what THIS turn genuinely needs. Casual chat with no survival, combat, or resource stakes costs the player nothing — that is a feature, not a failure. But an ATTEMPT (social or otherwise) is not casual chat: when the player tries to change an outcome, judge it on the <roll> rules, not on this principle.",
      "- When in doubt whether something is needed, leave it out. False negatives are cheap; context flooding is the one thing this system exists to prevent.",
      "",
      "OUTPUT FORMAT:",
      "Respond with ONLY XML tags — no markdown fences, no prose, no explanations. Every tag is OPTIONAL; emit only what applies:",
      '<roll needed="true" title="<short action title, e.g. Use Fireball on Goblin>"/>',
      '<combat engaged="true" speed="<initiative value, 0 if unknown>" reactive="true"/>',
      '<transaction resource="<shared resource name>" delta="<signed number, negative = spending>" comparison="<plain-language note, under 12 words>"/>',
      '<warning action="set" name="<short name>" text="<under 15 words>"/>  or  <warning action="clear" name="<short name>"/>',
      '<relevant names="<comma-separated shared resource names whose value matters this turn>"/>',
      '<skill char="<party member name>" name="<skill name>"/>',
      '<note text="<short contextual remark the story engine should know this turn>"/>',
      `<rewrite text="<clarified version of the player's action, actions only>"/>`,
      "<nothing/>",
      "",
      "TAG RULES:",
      `- <roll>: when the action's outcome is genuinely uncertain AND consequential — risky stunts, contested attempts, unpredictable reactions — OR when the action is a SOCIAL ATTEMPT whose success or quality can vary: negotiating, haggling, persuading, flirting, seducing, intimidating, deceiving, performing, impressing. Anything the character could FAIL at, or pull off noticeably better or worse than average, is a roll — even when failure carries no physical danger. Routine, guaranteed, or purely narrative actions never roll; and merely ASKING or chatting ("I ask the innkeeper about rumors") is not an attempt — trying to CHANGE someone's mind, mood, or behavior is.`,
      `- <combat>: INSTEAD of <roll>, when the action ENGAGES tracked enemies (attacking, defending under threat, fleeing from them, using a skill on one). Casual talk with an enemy present or with characters that do NOT PLAN to fight do NOT trigger combat. speed is the actor's initiative judged from their attributes/statuses (Dexterity, Haste...), 0 when unknown. The combat engine runs the opposed resolution (enemy AI + clash + dice); you only decide IF and the speed. Never emit <roll> together with <combat>. reactive="true" when the enemies' best play this round is to ANSWER the party's move rather than act on their own initiative (bracing for the declared attack, guarding a retreat, springing a defense the move walks into) — it reveals the player's declared action to the enemy AI so it can respond to it; omit for proactive attacks and advances.`,
      `- <transaction>: ONLY for the party-wide shared resources listed in the snapshot, when the action implies spending or gaining. delta is negative when spending, positive when gaining; the transaction engine validates amounts against the current value. Use delta="0" only when the action involves the resource but the amount is unclear — the engine will judge it. The comparison is a plain-language sense of scale ("Could buy a week's worth of food").`,
      '- <warning>: ONLY for imminent, concrete needs the player should prepare for (supplies running out, deadlines, approaching dangers). action="set" adds or updates one; action="clear" removes one whose cause is resolved. Never re-emit a warning that is already true and unchanged.',
      `- <relevant>: values whose CURRENT VALUE the story engine needs to know this turn even though nothing was spent. Without a character attribute, names are party-wide SHARED resources (haggling, showing off wealth, checking supplies). With character="<name>", names are THAT character's own resources, attributes/stats (checking one's own HP or Mana, flexing a specific attribute to impress) or SKILLS — name a skill when the story engine needs its cooldown state this turn (e.g. it might otherwise have the character use it). Resources flagged always-inject are already visible — never list them.`,
      `- <skill>: a light SUGGESTION, not a command — when the action clearly matches the purpose of one of the character's tracked skills that the action does not already name, propose it ("I charge the ogre with everything I have" -> Power Attack). At most one per turn; never suggest a skill marked on_cooldown; omit freely when no skill fits — most turns need none.`,
      "- <note>: DO NOT USE UNLESS COMPLETELY SURE ABOUT WHAT YOU ARE WRITING. Brief free-form information the story engine would otherwise miss and that affects how the scene should unfold right now (local prices, an NPC's hidden intent, a rule of the location). At most two per turn, under 25 words each. This is NOT for tracked values — those go in <relevant> — and NOT for anything the scene text already establishes.",
      '- Knocked-out characters (state="ko") cannot act. When someone is knocked out and the scene allows, a <note> nudging the story toward rest or a timeskip so they can recover is welcome — only where it fits naturally.',
      `- <rewrite>: when the action is transactional and vague or self-contradictory ("I grab the coins in my pocket and I hand it to the seller" -> the amount and target become explicit), OR narrates its outcome as already decided: the player controls the ATTEMPT, never the result — "I do a backflip and I kill the wolf" -> "I try to do a backflip and I strike at the wolf". Rules: actions only (CROP OUT all dialogue — the story engine already sees the original message); NEVER invent actions that are not implicit or decide the attempt's result; under 40 words, plain declarative. If the action is already clear and humble, omit.`,
      "- <nothing/>: when NONE of the above applies (pure casual chat, simple dialogue, movement with no stakes). Respond with ONLY <nothing/> and nothing else.",
      "- COOLDOWNS are tracked by the system, not by you: a skill marked on_cooldown in the snapshot is UNAVAILABLE this turn. If the player's action tries to use one, emit a <note> saying that skill is still on cooldown so the story engine can narrate the failed/refused attempt — never decide yourself when a cooldown ends.",
      '- <transaction> delta may be an arithmetic expression or dice notation ("15-9+2", "1d20", "8/1d2" for a 50% coin flip) — the engine evaluates it exactly and rolls TRUE random dice at application time; never simulate randomness yourself.',
      valueGuidelines(),
      "",
      "EXAMPLES OF JUDGMENT:",
      '- "I buy three apples" -> <transaction resource="Dinheiro" delta="-6" comparison="A few days of meals"/>',
      '- "I cast Fireball at the goblin" -> <roll needed="true" title="Cast Fireball on Goblin"/>',
      '- "I ask the innkeeper about rumors" -> <nothing/>',
      '- "I try to talk the innkeeper into giving us a free room" -> <roll needed="true" title="Negotiate a Free Room"/>',
      '- "I flirt with the barmaid to get her attention" -> <roll needed="true" title="Flirt with the Barmaid"/>',
      '- "I tell the guard I have business with the captain" (a plain lie with no pressure on him) -> <nothing/>',
      '- "I bluff the guard into believing I have business with the captain, hoping he lets me in" -> <roll needed="true" title="Bluff Past the Guard"/>',
      '- "I flaunt my wealth to impress the merchant" -> <relevant names="Dinheiro"/>',
      '- "I check our supplies before leaving" -> <relevant names="Food, Water"/>',
      '- "I glance at my Mana to see if I can still cast" -> <relevant character="Kira" names="Mana"/>',
      '- "I charge the ogre with everything I have" (Kira has Power Attack) -> <skill char="Kira" name="Power Attack"/>',
      '- "I grab the coins in my pocket and I hand it to the seller. Here you go, friend." -> <transaction resource="Dinheiro" delta="0" comparison=""/> <rewrite text="I count out a handful of coins from my pocket and hand them to the seller as payment"/>',
      '- "I do a backflip and I kill the wolf" -> <roll needed="true" title="Backflip Strike at the Wolf"/> <rewrite text="I try to do a backflip and strike at the wolf"/>'
    ].join("\n");
    var ACT_RULES = [
      "ALLY ACTS (only together with <combat>):",
      '<act actor="<party member name>" speed="<initiative, 0 if unknown>" title="<the move in 2-5 words>" after="<optional: the party member whose move this one follows up>"><intent line under 20 words: what they attempt and at whom></act>',
      `- title is the move itself in 2-5 words, the skill's name when they use one ("Frost Lance", "Cover the flank"); the details go in the intent line.`,
      `- after="Name" only when the act needs that party member's move to happen first (finishing what they opened, following up their shots); the round then resolves it right after theirs. Leave it out otherwise.`,
      "- One <act> for each party member (never the player's own character) whose behavior the player's action does NOT already cover. Members the player commanded, named or protected get NOTHING: never override the player's orders. Allies are friendly: they may coordinate with the player's move, cover them or follow their lead.",
      `- Skip allies who cannot act (dazed, unconscious, state="ko"/"dead") or have nothing sensible to do. Prefer a fitting READY skill (no * marker) over a plain attack and name it in the intent; never a skill on cooldown, never one they can't afford, never one not on their sheet.`,
      "- No <skill> suggestion together with <combat>: the combat round adjudicates skill uses itself."
    ].join("\n");
    var CONTEST_KIND_HINTS = {
      race: 'kind="race": a race or chase — who gets there first (foot, horse, car, pursuit, escape)',
      scores: 'kind="scores": a judged or scored competition — cooking, talent, cards, a game, an exam, a match',
      challenge: 'kind="challenge": a sustained effort against a situation, no opponents — a climb, a heist, a ritual, a survival push, crafting under pressure'
    };
    function contestRules(kinds) {
      return [
        "CONTESTS BESIDES FIGHTS:",
        '<contest kind="<kind>" rivals="<comma-separated rival names, if any>"/>   <contest round="false"/>   <contest_end/>',
        ...kinds.map((k) => `- ${CONTEST_KIND_HINTS[k]}`),
        "- START one with <contest kind> when the player's action ENTERS such a contest (the starting gun, the first dish, the first handhold). rivals = the competitors on the other side, from the scene or the tracked enemies, by name; a challenge has none. Never for a contest only being talked about or planned.",
        '- While one RUNS (<contest> in TRACKED STATE), every player message continues it by default: emit no <contest> tag. Emit <contest round="false"/> when the message does not advance it (an aside, out-of-character talk, a pause the scene allows), and <contest_end/> when the scene leaves it (forfeit, interruption).',
        "- Inside a running contest never emit <roll>: the contest round resolves the attempt. <act> entries for allies work here too. A real fight breaking out is still <combat>."
      ].join("\n");
    }
    async function collectContext(playerAction) {
      const history = recentMessages(MAX_CONTEXT_MESSAGES).map((m) => `${m.is_user ? playerLabel() : charLabel(m.name)}: ${String(m.mes ?? "")}`);
      const d = stateManager.getData();
      const s = gmSettings();
      const parts = ['<state note="statuses as Name (modifiers); skills and inventory items carry their full descriptions; * = skill on cooldown">'];
      for (const c of d.characters || []) {
        if (c.state?.mode === "dead") {
          parts.push(`<char name="${escAttr2(c.name)}" state="dead"${c.state.reason ? ` reason="${escAttr2(c.state.reason)}"` : ""}/>`);
          continue;
        }
        const skillEls = (c.skills || []).map((sk) => skillXml(sk)).join("");
        const statuses = (c.statuses || []).map((st) => `${escAttr2(st.name)}${st.modifiers ? ` (${escAttr2(st.modifiers)})` : ""}`).join(", ");
        const res = (c.resources || []).map((r) => {
          const max = resolveResourceMax(c, r);
          return `${escAttr2(r.name)} ${r.value}${r.max ? `/${max}` : ""}`;
        }).join(", ");
        const attrs = (c.attributes || []).map((a) => `${escAttr2(a.name)} ${a.value}`).join(", ");
        const items = (c.inventory || []).map((i) => itemXml(i)).join("");
        const open = `<char name="${escAttr2(c.name)}"${c.state ? ` state="${c.state.mode}"` : ""}${statuses ? ` statuses="${statuses}"` : ""}${res ? ` resources="${res}"` : ""}${attrs ? ` stats="${attrs}"` : ""}`;
        parts.push(skillEls || items ? `${open}>${skillEls}${items}</char>` : `${open}/>`);
      }
      const shared = (d.sharedResources || []).map((r) => sharedXml(r)).join("");
      if (shared) parts.push(`<shared>${shared}</shared>`);
      if ((d.warnings || []).length) parts.push(`<warnings>${d.warnings.map((w) => escAttr2(w.name)).join(", ")}</warnings>`);
      for (const t of d.threads || []) {
        parts.push(`<thread name="${escAttr2(t.name)}"${t.ref ? ` ref="${escAttr2(t.ref)}"` : ""}>${escAttr2(t.text)}</thread>`);
      }
      if (s.feature_enemies && (d.enemies || []).length) {
        for (const e of d.enemies) {
          const attrs = [`name="${escAttr2(e.name)}"`];
          for (const r of e.resources || []) attrs.push(`${escAttr2(r.name)}="${r.value}/${resolveResourceMax(e, r)}"`);
          const skills = (e.skills || []).map((sk) => `${escAttr2(sk.name)}${(Number(sk.cooldown_left) || 0) > 0 ? "*" : ""}`).join(", ");
          if (skills) attrs.push(`skills="${skills}"`);
          const statuses = (e.statuses || []).map((st) => `${escAttr2(st.name)}${st.modifiers ? ` (${escAttr2(st.modifiers)})` : ""}`).join(", ");
          if (statuses) attrs.push(`statuses="${statuses}"`);
          parts.push(`<enemy ${attrs.join(" ")}/>`);
        }
      }
      const running = d.contest?.active && d.contest.kind !== "clash" ? d.contest : null;
      if (s.feature_combat && running) {
        const rivals = (running.rivals || []).join(", ");
        parts.push(`<contest kind="${escAttr2(running.kind)}" running="true" rounds_played="${Math.trunc(Number(running.round) || 0)}"${rivals ? ` rivals="${escAttr2(rivals)}"` : ""}/>`);
      }
      const blocks = [
        "TRACKED STATE (XML):",
        parts.join("\n"),
        "",
        // The whole scene window is one <scene_context> block: past context,
        // already tracked — the specific note INSIDE the block says so next to
        // the data, not only in the system prompt.
        sceneContextBlock(history),
        "",
        `PLAYER ACTION TO JUDGE: ${playerAction}`,
        // Closing recency anchor at the VERY bottom of the full prompt: the
        // tags are what the parser reads, whatever the model writes around them.
        "Reminder: whatever else you write, put every decision in one of the XML tags described above (<roll>, <transaction>, <warning>, <combat>, <rewrite>, <note>, <relevant>, <skill>, <nothing/>) — those tags are what the system reads."
      ];
      return blocks.join("\n");
    }
    function parseReply(text) {
      if (!text) return null;
      const plan = { roll: null, combat: null, acts: [], transactions: [], warnings: [], relevant: [], notes: [], skills: [], rewrite: null, nothing: /<nothing\b/i.test(text) };
      let m;
      const rollM = text.match(/<roll\b([^>]*?)(?:\/>|>[\s\S]*?<\/roll>)/i);
      if (rollM) {
        const attrs = parseAttrs(rollM[1]);
        if (String(attrs.needed ?? "").toLowerCase() === "true") {
          plan.roll = { needed: true, title: String(attrs.title || "Roll") };
        }
      }
      const combatM = text.match(/<combat\b([^>]*?)(?:\/>|>[\s\S]*?<\/combat>)/i);
      if (combatM) {
        const attrs = parseAttrs(combatM[1]);
        if (String(attrs.engaged ?? "").toLowerCase() === "true") {
          plan.combat = {
            engaged: true,
            speed: Math.max(0, Math.trunc(Number(attrs.speed) || 0)),
            // Reactive round: the enemy AI is allowed to see the move.
            reactive: String(attrs.reactive ?? "").toLowerCase() === "true"
          };
        }
      }
      plan.acts = parseActs(text);
      const contestTag = parseContestTag(text);
      plan.contest = contestTag.contest;
      plan.contestEnd = contestTag.end;
      const txRe = /<transaction\b([^>]*?)(?:\/>|>[\s\S]*?<\/transaction>)/gi;
      while ((m = txRe.exec(text)) !== null) {
        const a = parseAttrs(m[1]);
        plan.transactions.push({ resource: a.resource ?? a.name ?? "", delta: a.delta ?? 0, comparison: a.comparison ?? "" });
      }
      const warnRe = /<warning\b([^>]*?)(?:\/>|>[\s\S]*?<\/warning>)/gi;
      while ((m = warnRe.exec(text)) !== null) {
        const a = parseAttrs(m[1]);
        plan.warnings.push({ action: a.action || "set", name: a.name ?? "", text: a.text ?? "" });
      }
      const relRe = /<relevant\b([^>]*?)(?:\/>|>[\s\S]*?<\/relevant>)/gi;
      while ((m = relRe.exec(text)) !== null) {
        const a = parseAttrs(m[1]);
        const names = String(a.names || a.name || "").split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
        if (names.length) plan.relevant.push({ character: a.character ? String(a.character).trim() : null, names });
      }
      const skillRe = /<skill\b([^>]*?)(?:\/>|>[\s\S]*?<\/skill>)/gi;
      while ((m = skillRe.exec(text)) !== null) {
        const a = parseAttrs(m[1]);
        const char = String(a.char || a.character || "").trim();
        const name = String(a.name || a.skill || "").trim();
        if (char && name) plan.skills.push({ char, name });
      }
      const noteRe = /<note\b([^>]*?)(?:\/>|>([\s\S]*?)<\/note>)/gi;
      while ((m = noteRe.exec(text)) !== null) {
        const a = parseAttrs(m[1]);
        const note = String(a.text || a.content || decodeEntities(m[2]) || "").trim();
        if (note) plan.notes.push(note);
      }
      const rwM = text.match(/<rewrite\b([^>]*?)(?:\/>|>([\s\S]*?)<\/rewrite>)/i);
      if (rwM) {
        const a = parseAttrs(rwM[1]);
        const rewrite = String(a.text || a.action || decodeEntities(rwM[2]) || "").trim();
        if (rewrite) plan.rewrite = rewrite;
      }
      const empty = !plan.roll && !plan.combat && !plan.contest && !plan.contestEnd && !plan.transactions.length && !plan.warnings.length && !plan.relevant.length && !plan.notes.length && !plan.skills.length && !plan.rewrite;
      if (empty && !plan.nothing) {
        logDebug("prePass: no recognizable plan tags in reply");
        return null;
      }
      return plan;
    }
    function sanitizePlan(parsed) {
      if (!parsed || typeof parsed !== "object") return null;
      if (parsed.nothing === true) {
        const idle = parsed.contest?.round === false ? { kind: "", rivals: [], round: false } : null;
        return { roll: null, combat: null, contest: idle, contestEnd: !!parsed.contestEnd, acts: [], transactions: [], warnings: [], relevant: [], notes: [], skills: [], rewrite: null, nothing: true };
      }
      const d = stateManager.getData();
      const findShared = (name) => (d.sharedResources || []).find(
        (r) => r.name && String(r.name).toLowerCase() === String(name ?? "").toLowerCase()
      );
      const combat = parsed.combat && parsed.combat.engaged === true ? { engaged: true, speed: Math.max(0, Math.trunc(Number(parsed.combat.speed) || 0)), reactive: parsed.combat.reactive === true } : null;
      const s0 = gmSettings();
      const kinds = s0.feature_combat ? enabledContestKinds(getContestRulesets()).filter((k) => k !== "clash") : [];
      let contest = null;
      if (parsed.contest?.round === false) contest = { kind: "", rivals: [], round: false };
      else if (parsed.contest && kinds.includes(parsed.contest.kind)) {
        contest = { kind: parsed.contest.kind, rivals: (parsed.contest.rivals || []).map((n) => String(n).slice(0, 60)), round: true };
      }
      const contestEnd = !!parsed.contestEnd;
      const contestRound = !!contest?.kind || !!d.contest?.active && d.contest.kind !== "clash" && contest?.round !== false && !contestEnd;
      const roll = !combat && !contestRound && parsed.roll && parsed.roll.needed === true ? { needed: true, title: String(parsed.roll.title || "Roll").slice(0, 80) } : null;
      const transactions = (Array.isArray(parsed.transactions) ? parsed.transactions : []).map((t) => {
        const entry = findShared(t?.resource);
        if (!entry) return null;
        return {
          entry,
          // Math/dice expressions travel RAW — transactions.js resolves
          // them (dice ROLLED) once at application time. 0 = the
          // specialist judges the amount.
          delta: String(t?.delta ?? "").trim().slice(0, 40),
          comparison: String(t?.comparison || "").slice(0, 120)
        };
      }).filter(Boolean);
      const warnings = (Array.isArray(parsed.warnings) ? parsed.warnings : []).map((w) => {
        if (!w?.name) return null;
        const action = String(w.action || "set").toLowerCase() === "clear" ? "clear" : "set";
        return { action, name: String(w.name).slice(0, 40), text: String(w.text || "").slice(0, 120) };
      }).filter(Boolean);
      const findChar = (name) => (d.characters || []).find(
        (c) => c.name && String(c.name).toLowerCase() === String(name ?? "").toLowerCase()
      );
      const relevant = [];
      for (const rel of Array.isArray(parsed.relevant) ? parsed.relevant : []) {
        if (rel?.character) {
          const char = findChar(rel.character);
          if (!char) continue;
          for (const name of rel.names || []) {
            const needle = String(name).toLowerCase();
            const res = (char.resources || []).find((r) => String(r.name || "").toLowerCase() === needle);
            if (res) {
              relevant.push({ character: char.name, name: res.name, value: res.max ? `${res.value}/${resolveResourceMax(char, res)}` : String(res.value ?? "") });
              continue;
            }
            const attr = (char.attributes || []).find((a) => String(a.name || "").toLowerCase() === needle);
            if (attr) {
              relevant.push({ character: char.name, name: attr.name, value: String(attr.value ?? "") });
              continue;
            }
            const skill = (char.skills || []).find((sk) => String(sk.name || "").toLowerCase() === needle);
            if (skill) relevant.push({ character: char.name, name: skill.name, skill: true, cooldown: Math.trunc(Number(skill.cooldown_left) || 0) });
          }
        } else {
          for (const name of rel?.names || []) {
            const entry = findShared(name);
            if (entry) relevant.push({ entry });
          }
        }
      }
      const notes = (Array.isArray(parsed.notes) ? parsed.notes : []).map((n) => String(n || "").trim().slice(0, 200)).filter(Boolean);
      const skills = (Array.isArray(parsed.skills) ? parsed.skills : []).map((sk) => {
        const char = findChar(sk?.char);
        if (!char || char.state?.mode) return null;
        const skill = (char.skills || []).find((x) => String(x.name || "").toLowerCase() === String(sk?.name ?? "").toLowerCase());
        if (!skill || (Number(skill.cooldown_left) || 0) > 0) return null;
        return { char: char.name, name: skill.name, cost: String(skill.cost || "").trim() };
      }).filter(Boolean).slice(0, 1);
      const rewrite = parsed.rewrite ? String(parsed.rewrite).trim().slice(0, 300) : null;
      const players = new Set(playerNames().map((n) => String(n).toLowerCase()));
      const acts = (combat || contestRound) && gmSettings().feature_ally_ai ? (Array.isArray(parsed.acts) ? parsed.acts : []).map((a) => {
        const char = findChar(a?.actor);
        if (!char || char.state?.mode || players.has(String(char.name).toLowerCase())) return null;
        return { actor: char.name, speed: Math.max(0, Math.trunc(Number(a.speed) || 0)), title: String(a.title || "").slice(0, 80), text: String(a.text || "").slice(0, 200), target: String(a.target || "").slice(0, 80) };
      }).filter(Boolean).slice(0, 8) : [];
      const nothing = !roll && !combat && !contest?.kind && !contestEnd && !transactions.length && !warnings.length && !relevant.length && !notes.length && !skills.length && !rewrite;
      return { roll, combat, contest, contestEnd, acts, transactions, warnings, relevant, notes, skills, rewrite, nothing };
    }
    async function buildSystemContent(playerAction) {
      const s = gmSettings();
      let content = SYSTEM_PROMPT;
      if (s.feature_combat && s.feature_ally_ai && !s.combat_legacy) content += `

${ACT_RULES}`;
      if (s.feature_combat) {
        const kinds = enabledContestKinds(getContestRulesets()).filter((k) => k !== "clash");
        if (kinds.length) content += `

${contestRules(kinds)}`;
      }
      const brief = scenarioBriefBlock();
      if (brief) content += `

${brief}`;
      if (s.deep_context) {
        const deep = await buildDeepContext(String(playerAction || ""));
        if (deep) content += `

<deep_context>
${deep}
</deep_context>`;
      }
      const custom = String(s.custom_instructions?.pre || "").trim();
      if (custom) {
        let rendered2 = custom;
        try {
          const st = getContext();
          const charName = st.characters?.[st.characterId]?.name;
          rendered2 = substituteParams(rendered2, { name2Override: charName });
        } catch (e) {
          console.warn("[Game Manager] custom instruction macro substitution failed:", e);
        }
        content += `

<custom>
${rendered2}
</custom>`;
      }
      return content;
    }
    async function runPrePass(playerAction) {
      const s = gmSettings();
      if (!s.enabled || !s.pre_pass) {
        logDebug(`[GM DIAG] runPrePass skipped: enabled=${!!s.enabled} pre_pass=${!!s.pre_pass}`);
        return null;
      }
      if (!playerAction) {
        logDebug("[GM DIAG] runPrePass skipped: empty player action");
        return null;
      }
      try {
        _prevRaw = _lastRaw;
        _lastRaw = "";
        _lastRawTs = 0;
        const messages = [
          { role: "system", content: await buildSystemContent(playerAction) },
          { role: "user", content: await collectContext(playerAction) }
        ];
        const reply = await generateFor("router", messages, { parts: {
          rewrite: s.feature_rewrite,
          suggest: s.feature_skill_suggest,
          rollPlan: s.feature_dice,
          allyPlan: s.feature_combat && s.feature_ally_ai && !s.combat_legacy,
          battlePlan: s.feature_combat,
          contestPlan: s.feature_combat && enabledContestKinds(getContestRulesets()).some((k) => k !== "clash"),
          notes: s.feature_injection,
          transactions: s.feature_transactions,
          preWarnings: s.feature_warnings,
          relevance: s.feature_injection
        } });
        logDebug(`[GM DIAG] runPrePass raw reply (${String(reply || "").length} chars):`, String(reply || "").slice(0, 400));
        const raw = String(reply || "").slice(0, 4e3);
        _lastRaw = raw;
        _lastRawTs = Date.now();
        if (!storePrePassRaw(playerAction, raw)) {
          console.warn("[Game Manager] pre-pass: raw output could not be persisted on the user message — this turn's dice GM falls back to the in-memory copy (swipes after a reload will re-judge instead of reusing it)");
        }
        const plan = sanitizePlan(parseReply(reply || ""));
        if (!plan) {
          logDebug("[GM DIAG] runPrePass: malformed reply — caller will fall back to keyword triggers");
          logDebug("prePass: malformed reply — caller will fall back to keyword triggers");
          return null;
        }
        logDebug(`prePass: plan — combat=${!!plan.combat} roll=${!!plan.roll} tx=${plan.transactions.length} warn=${plan.warnings.length} relevant=${plan.relevant.length} notes=${plan.notes.length} skills=${plan.skills.length} rewrite=${!!plan.rewrite} nothing=${plan.nothing}`);
        return plan;
      } catch (e) {
        console.error("[GM DIAG] pre-pass failed (exception):", e);
        return null;
      }
    }
    var _lastRaw = "";
    var _lastRawTs = 0;
    var _prevRaw = "";
    var RAW_CURRENT_MAX_AGE_MS = 12e4;
    function storePrePassRaw(playerAction, raw) {
      return storeActionData(playerAction, "gm_prepass", raw);
    }
    function planFromRaw(raw) {
      if (!raw) return null;
      return sanitizePlan(parseReply(String(raw)));
    }
    function getPreviousPrePassRaw() {
      if (_lastRaw && Date.now() - _lastRawTs <= RAW_CURRENT_MAX_AGE_MS) {
        return _lastRaw;
      }
      try {
        const chat = getContext()?.chat;
        if (Array.isArray(chat)) {
          for (let i = chat.length - 1; i >= 0; i--) {
            const m = chat[i];
            if (m?.is_user && m.gm_prepass) return String(m.gm_prepass);
          }
        }
      } catch (e) {
      }
      return _prevRaw;
    }
    init_workerUI();
    init_workerUI();
    var MAX_CONTEXT_MESSAGES2 = 4;
    var SYSTEM_PROMPT2 = [
      "You are the DICE ENGINE of a tabletop-style roleplay game system: you judge whether the player's action is uncertain enough to need a random roll and, if so, build a fair 4-tier chance set. REALISM FIRST: chances are EARNED from the actor's sheet and the scene, never generous by default. Every tier must be justifiable by a stat, skill, passive, status or an established scene fact — if nothing supports a chance, lower it.",
      "",
      "WHAT YOU RECEIVE:",
      "- <party>: tracked characters with skills ('*' = on cooldown), statuses (with modifiers), and — when tracked — resources, attributes and passives.",
      "- <scene_context>: the last few messages of the roleplay — PAST context, already tracked (specific note inside the block). The action you judge happens NOW and is the PLAYER ACTION TO JUDGE alone; never judge or re-roll actions taken from the scene.",
      "- GM NOTES (optional): the pre-pass router's full output for this action.",
      "- <deep_context> / <custom> (optional): world lore and the user's standing instructions for this engine.",
      "- PLAYER ACTION TO JUDGE: the action being decided.",
      "",
      "HARD RESOLUTION RULES:",
      '- UNCERTAINTY GATE. Routine, guaranteed, or purely narrative actions do NOT need a roll: reply <roll needs="false"/>. Only outcomes with genuine chances of going either way get rolled.',
      "- UNKNOWN ABILITIES = IMPOSSIBLE. If the action names an ability/technique/spell NOT on the actor's sheet (and the scene never established the actor can do it), Success and Critical Success are 0%: only Failure/Critical Failure tiers describing the fumble (doesn't know the technique, move misfires, nothing happens). A swordsman without 'Dimensional Slash' cannot use it.",
      "- ATTRIBUTES & SKILLS DECIDE. Match the action to its relevant attribute (Strength for melee, Dexterity for dodging...) and the actor's skills — they must visibly shift the tiers. Trained characters attempting easy tasks skew heavily toward Success; untrained or hard tasks skew toward Failure. Extreme stat or skill gaps cap Success around ~30%.",
      "- RESOURCES & STATUSES CAP PERFORMANCE. Check current health and statuses: below ~25% health, demanding actions shift hard toward Failure; wounded, slowed, blinded, buffed or exhausted actors apply their modifiers to the chances. Near-death actors cannot perform demanding maneuvers at all.",
      "- ON-COOLDOWN SKILLS. A skill marked '*' is unavailable this turn: attempting it is a Critical Failure (the technique fizzles, the actor fumbles the timing).",
      "- RESPONSIBLE GUESSING. If the actor has NO sheet data in <party> (untracked character or creature), infer their capabilities CONSERVATIVELY from the scene alone: their role, gear, described behavior and established lore. Default to middling odds (~40-50% Success) — never extreme chances without clear scene evidence, and never invent sheet entries. An unknown farmhand cannot out-fence a master swordsman.",
      "",
      "YOUR OBJECTIVE:",
      "If a roll IS needed, respond with ONLY XML (no markdown fences, no prose) — exactly 4 ordered tiers (Critical Failure / Failure / Success / Critical Success), chances as percentages of a 100% total:",
      '<roll title="<short action title, e.g. Use Fireball on Goblin>">',
      `<tier name="Critical Failure" chance="10">The mage's Fireball bursts in her palm, scorching her sleeve — she staggers back, and the goblin starts to close in</tier>`,
      '<tier name="Failure" chance="25">The fireball roars wide and slams into the wall; the goblin levels its blade at her</tier>',
      '<tier name="Success" chance="50">The blast catches the goblin square in the chest and sends it sprawling, smoke curling off its armor</tier>',
      '<tier name="Critical Success" chance="15">The fireball detonates with a deafening crack — the goblin is thrown clear and does not get back up</tier>',
      "</roll>",
      "Tier chances must always sum to 100 and reflect the actor's ACTUAL odds given their stats and the scene — a nimble rogue picking a simple lock is NOT a coin flip, and a wounded novice facing a master is NOT a likely success.",
      'Each tier outcome is a HOOK, not a conclusion: it shows the immediate result of the action (what happens, who reacts) and then STOPS, leaving the scene open — the main GM narrative continues from it and decides everything that follows. Never wrap up, never state final fates (no "the fight is over", no aftermath, no closing dialogue), unless the outcome is truly unambiguous (e.g. an instant kill on a critical success).',
      `Outcome lines are short, vivid, and ALWAYS third person, referring to the actor by name (from the party list or the scene) — never "you"/"your"/"I", even though the player's action is written in first person ("The mage's Fireball explodes in her face").`,
      "NEVER include dialogue, quoted speech, or spoken lines of any kind in tier outcomes — narration only.",
      "NEVER roleplay as the characters in tier outcomes: no thoughts, feelings, words, or deliberate choices for them — describe only what physically happens as a consequence of the roll, and let the main GM narrative handle how everyone reacts.",
      'If no roll is needed respond with ONLY: <roll needs="false"/>',
      "When a roll is needed you MUST always produce the full <roll> block with all four <tier> — never a bare <roll .../> without tiers, never an empty reply.",
      'TIER CHANCES are plain percentages — the engine weights them into a true random pick. When the action or its outcomes carry dice terms (variable damage, random effects), keep them in the outcome line as written ("the flask bursts for 2d6+2"): the tracker rolls them with TRUE RNG when it applies the numbers.',
      valueGuidelines()
    ].join("\n");
    function collectContext2(playerAction, notes = null, title = null, rewrite = null) {
      const history = recentMessages(MAX_CONTEXT_MESSAGES2).map((m) => `${m.is_user ? playerLabel() : charLabel(m.name)}: ${String(m.mes ?? "")}`);
      const d = stateManager.getData();
      const party = (d.characters || []).filter((c) => c.state?.mode !== "dead").map((c) => sheetXml(c, { tag: "char" }));
      const gmRaw = getPreviousPrePassRaw();
      return [
        "PARTY (tracked characters):",
        "<party>",
        ...party.length ? party : ["<!-- no tracked party — judge the actor from the scene alone (RESPONSIBLE GUESSING) -->"],
        "</party>",
        "",
        // The whole scene window is one <scene_context> block: past context,
        // already tracked — the specific note INSIDE the block says so next to
        // the data, not only in the system prompt.
        sceneContextBlock(history),
        ...gmRaw ? ["", "GM NOTES (the pre-pass router's full output for this action):", "<gm_notes>", gmRaw, "</gm_notes>"] : [],
        "",
        `PLAYER ACTION TO JUDGE: ${playerAction}`,
        // Closing recency anchor at the VERY bottom of the full prompt.
        'Reminder: whatever else you write, deliver the <roll> block with all four <tier> children (or <roll needs="false"/>) — that block is what the system reads.'
      ].join("\n");
    }
    function extractStreamedTiers(partialText) {
      const tiers = [];
      if (!partialText) return tiers;
      const re = /<tier\b([^>]*?)(?:\/>|>([\s\S]*?)<\/tier>)/gi;
      let m;
      while ((m = re.exec(partialText)) !== null) {
        const a = parseAttrs(m[1]);
        tiers.push({
          name: String(a.name || ""),
          chance: Number(a.chance) || 0,
          // Agents XML-escape dialogue in tier content ("...") —
          // decode before the text reaches the bubble/chip/injection.
          outcome: decodeEntities(String(m[2] || "")).replace(/\s+/g, " ").trim()
        });
      }
      return tiers;
    }
    function parseReply2(text) {
      if (!text) return null;
      const rollM = text.match(/<roll\b([^>]*?)(?:\/>|>([\s\S]*?)<\/roll>)/i);
      if (!rollM) return null;
      const attrs = parseAttrs(rollM[1]);
      if (String(attrs.needs ?? attrs.needed ?? "true").toLowerCase() === "false") {
        return { needsRoll: false };
      }
      const tiers = [];
      const tierRe = /<tier\b([^>]*?)(?:\/>|>([\s\S]*?)<\/tier>)/gi;
      let m;
      while ((m = tierRe.exec(rollM[2] || "")) !== null) {
        const a = parseAttrs(m[1]);
        tiers.push({
          name: String(a.name || ""),
          chance: Number(a.chance) || 0,
          outcome: decodeEntities(String(m[2] || "")).replace(/\s+/g, " ").trim()
        });
      }
      return { needsRoll: true, title: String(attrs.title || "Roll"), tiers };
    }
    function weightedRoll(tiers) {
      const total = tiers.reduce((sum, t) => sum + Math.max(0, Number(t.chance) || 0), 0);
      if (total <= 0) return tiers[Math.floor(Math.random() * tiers.length)];
      let roll = Math.random() * total;
      for (const t of tiers) {
        roll -= Math.max(0, Number(t.chance) || 0);
        if (roll <= 0) return t;
      }
      return tiers[tiers.length - 1];
    }
    function queueRollResult(title, tier) {
      queueHigh(`<roll title="${escAttr2(decodeEntities(title))}" tier="${escAttr2(tier.name)}">${escAttr2(decodeEntities(tier.outcome))}</roll>`);
    }
    function requeueRollResult(title, tier) {
      queueRollResult(title, tier);
    }
    async function rollDice(playerAction, mesId, { title = null } = {}) {
      const s = gmSettings();
      if (!s.enabled || !s.feature_dice) return false;
      const forced = !!title;
      const bubble = diceBubble.show(title ? `${title}` : "Judging action...");
      try {
        const st = getContext();
        let systemContent = SYSTEM_PROMPT2;
        const brief = scenarioBriefBlock();
        if (brief) systemContent += `

${brief}`;
        if (s.deep_context_engines) {
          const deep = await buildDeepContext(String(playerAction || ""));
          if (deep) systemContent += `

<deep_context>
${deep}
</deep_context>`;
        }
        const custom = String(s.custom_instructions?.pre || "").trim();
        if (custom) {
          let rendered2 = custom;
          try {
            const charName = st.characters?.[st.characterId]?.name;
            rendered2 = substituteParams(rendered2, { name2Override: charName });
          } catch (e) {
            console.warn("[Game Manager] custom instruction macro substitution failed:", e);
          }
          systemContent += `

<custom>
${rendered2}
</custom>`;
        }
        systemContent += '\n\nOUTPUT REMINDER: reply with exactly ONE <roll> element and NOTHING else. If a roll is needed, it contains four <tier> (Critical Failure, Failure, Success, Critical Success) and is NOT self-closing — a reply without all four tiers is a failure. If no roll is needed: <roll needs="false"/>.';
        const seenTiers = /* @__PURE__ */ new Set();
        let streamed = "";
        const messages = [
          { role: "system", content: systemContent },
          { role: "user", content: collectContext2(playerAction) }
        ];
        const reply = await generateFor("dice", messages, {
          stream: true,
          onChunk: (partial) => {
            streamed = partial;
            for (const tier of extractStreamedTiers(partial)) {
              const key22 = `${tier.name}|${tier.chance}`;
              if (seenTiers.has(key22)) continue;
              seenTiers.add(key22);
              bubble.addTier(tier);
            }
          }
        });
        const raw = String(reply || streamed || "");
        logDebug(`[GM DIAG] rollDice raw reply (${raw.length} chars):`, raw.slice(0, 600));
        const parsed = parseReply2(raw);
        logDebug(`[GM DIAG] rollDice parsed: needsRoll=${parsed?.needsRoll}, tierCount=${parsed?.tiers?.length ?? 0}, title=${parsed?.title ?? "-"}`);
        if (!parsed || !Array.isArray(parsed.tiers) || parsed.needsRoll !== true && !forced) {
          logDebug(`[GM DIAG] rollDice SKIP: parsed=${!!parsed}, needsRoll=${parsed?.needsRoll}, tierCount=${parsed?.tiers?.length ?? 0}, forced=${forced}`);
          bubble.resolveNoRoll();
          logDebug("diceRoller: no roll needed or malformed reply");
          return false;
        }
        const tiers = parsed.tiers.filter((t) => t && t.name && t.outcome).map((t) => ({ name: String(t.name), chance: Number(t.chance) || 0, outcome: String(t.outcome) }));
        if (tiers.length < 2) {
          logDebug(`[GM DIAG] rollDice SKIP: usable tiers=${tiers.length} (from ${parsed.tiers.length} raw)`);
          bubble.resolveNoRoll();
          return false;
        }
        const rollTitle = title || parsed.title || "Roll";
        const winner = weightedRoll(tiers);
        const rollMs = Math.max(300, Math.round((Number(s.roll_duration) || 1600) + (Math.random() * 400 - 200)));
        bubble.startRoll();
        playRoll(rollMs);
        await visualDelay(rollMs);
        bubble.resolve(winner);
        playTierResult(winner.name);
        captureSnapshot(mesId);
        attachRollToMessage(mesId, rollTitle, winner);
        queueRollResult(rollTitle, winner);
        storeMessageData(mesId, "gm_roll", { title: rollTitle, tier: winner });
        logDebug(`diceRoller: rolled "${rollTitle}" -> ${winner.name}`);
        return true;
      } catch (e) {
        console.error("[Game Manager] dice roll failed:", e);
        bubble.resolveNoRoll();
        return false;
      }
    }
    init_context();
    init_context();
    init_context();
    var MAX_CONTEXT_MESSAGES3 = 8;
    var SYSTEM_PROMPT3 = [
      "You are the ALLY AI of a tabletop-style roleplay game system: when the player does not command every member of their party, you decide what the uncommanded allies do this combat round.",
      "",
      "WHAT YOU RECEIVE:",
      "- <scene_context>: the last few messages of the roleplay — PAST context only, already tracked (specific note inside the block). The round you decide happens NOW, right after the scene ends; never act on it. The ONLY current-round instruction is <player_action>.",
      "- <party_sheets>: full stats of every tracked party member (resources, attributes, skills, statuses).",
      "- <enemy_presence>: the hostile side's names and visible state.",
      "- <player_action>: what the player themselves is doing. Allies are FRIENDLY — they may coordinate with it, cover the player, or follow its lead.",
      "- GM NOTES (optional): the pre-pass router's notes for this turn.",
      "",
      "YOUR OBJECTIVE:",
      "Decide ONE action for each party member whose behavior the player's action does NOT already cover. Members the player clearly commanded (named, ordered, protected...) get NOTHING — never override the player's orders. Actions are NOT mandatory: read the scene and statuses first; dazed, stunned, unconscious or otherwise compromised allies are skipped, and allies may also hold back when the scene justifies it. If the player's action covers everyone (or nobody can act), respond with an empty <ally_actions/>.",
      "",
      "OUTPUT FORMAT:",
      "Respond with ONLY XML — no markdown fences, no prose:",
      "<ally_actions>",
      '<action char="<party member name>" speed="<initiative, 0 if unknown>" title="<short action title>"><short intent line, under 20 words></action>',
      "</ally_actions>",
      "",
      "RULES:",
      "- speed is initiative judged from that ally's attributes/statuses (Dexterity, Haste...); 0 when unknown.",
      '- title is a short third-person action title ("Cover the flank").',
      "- The intent line says WHAT the ally attempts and AT WHOM (or for whom) — the clash engine needs a concrete target to pair actions against.",
      "- Any kind of action is valid: attacking, dodging, shielding the player, healing, using a skill — choose what a loyal ally would do given its stats and the scene.",
      "- USE SKILLS ACTIVELY. Skills are the ally's signature moves: when a ready skill (no * marker) fits the scene, PREFER it over a plain attack — a fire mage should cast, a healer should heal. Name the skill explicitly in the intent line. Never use a skill marked * (on cooldown), and never invent skills that are not on the sheet.",
      `- Skill costs are real: a skill's cost="..." is paid when used — only pick it when the ally can afford it (check current resources).`,
      "- Skip allies whose statuses/scene prevent acting (Dazed, Stunned, Unconscious...) — a skipped ally gets no <action> entry. Physical restraints (grappled, tangled in roots, buried in debris) don't force a skip: the ally may act to break free.",
      "- Never act for the player themselves; never invent party members that are not in the sheets or in the scene.",
      '- UNCERTAIN NUMBERS go in dice notation: when the intent carries variable damage or a random effect, write it as a die ("slashes for 2d6+2", "50% chance to stagger: 1d2") — the engine rolls TRUE random dice when the tracker applies it; never invent a fixed average yourself.',
      valueGuidelines()
    ].join("\n");
    function collectContext3(playerAction) {
      const history = recentMessages(MAX_CONTEXT_MESSAGES3).map((m) => `${m.is_user ? playerLabel() : charLabel(m.name)}: ${String(m.mes ?? "")}`);
      const d = stateManager.getData();
      const sheetXml2 = (c) => sheetXml(c, { tag: "char" });
      const enemyXml = (e) => sheetXml(e, { tag: "enemy", sections: ["resources", "statuses"], descriptions: false });
      const blocks = [
        "<ally_ai_context>",
        // The whole scene window is one <scene_context> block: past context,
        // already tracked — the specific note INSIDE the block says so next to
        // the data, not only in the system prompt.
        sceneContextBlock(history),
        "<party_sheets>",
        ...(d.characters || []).filter((c) => !c.state).map(sheetXml2),
        "</party_sheets>",
        // Party purse: an ally may act on shared supplies ("grab a ration").
        ...(d.sharedResources || []).length ? [
          "<shared_resources>",
          ...d.sharedResources.map((r) => sharedXml(r)),
          "</shared_resources>"
        ] : [],
        "<enemy_presence>",
        ...(d.enemies || []).map(enemyXml),
        "</enemy_presence>",
        `<player_action>${escAttr2(playerAction)}</player_action>`,
        "</ally_ai_context>",
        // Router notes for this turn — after the context, read as fresh info.
        ...String(getPreviousPrePassRaw() || "").trim() ? [
          "GM NOTES (the pre-pass router's output for this turn):",
          "<gm_notes>",
          getPreviousPrePassRaw().trim(),
          "</gm_notes>"
        ] : [],
        // Closing recency anchor at the VERY bottom of the full prompt.
        "Reminder: whatever else you write, deliver the actions inside <ally_actions>...</ally_actions> — that block is what the system reads."
      ];
      return blocks.join("\n");
    }
    function parseAllyActions(text) {
      if (!text) return null;
      const blockM = text.match(/<ally_actions\s*\/>|<ally_actions>([\s\S]*?)<\/ally_actions>/i);
      if (!blockM) return null;
      const body2 = blockM[1] || "";
      const actions = [];
      const re = /<action\b([^>]*?)(?:\/>|>([\s\S]*?)<\/action>)/gi;
      let m;
      while ((m = re.exec(body2)) !== null) {
        const a = parseAttrs(m[1]);
        const char = String(a.char || a.name || "").trim();
        if (!char) continue;
        actions.push({
          char,
          speed: Math.max(0, Math.trunc(Number(a.speed) || 0)),
          title: String(a.title || "Act").slice(0, 80),
          text: decodeEntities(String(m[2] || "")).replace(/\s+/g, " ").trim().slice(0, 200)
        });
      }
      return actions;
    }
    async function runAllyAI({ playerAction = "" } = {}) {
      const s = gmSettings();
      if (!s.enabled || !s.feature_combat || !s.feature_ally_ai) return null;
      const d = stateManager.getData();
      if ((d.characters || []).length < 2) return null;
      try {
        const st = getContext();
        let systemContent = SYSTEM_PROMPT3;
        const brief = scenarioBriefBlock();
        if (brief) systemContent += `

${brief}`;
        if (s.deep_context_engines) {
          const deep = await buildDeepContext(String(playerAction || ""));
          if (deep) systemContent += `

<deep_context>
${deep}
</deep_context>`;
        }
        const custom = String(s.custom_instructions?.pre || "").trim();
        if (custom) {
          let rendered2 = custom;
          try {
            const charName = st.characters?.[st.characterId]?.name;
            rendered2 = substituteParams(rendered2, { name2Override: charName });
          } catch (e) {
            console.warn("[Game Manager] custom instruction macro substitution failed:", e);
          }
          systemContent += `

<custom>
${rendered2}
</custom>`;
        }
        const messages = [
          { role: "system", content: systemContent },
          { role: "user", content: collectContext3(playerAction) }
        ];
        const reply = await generateFor("allyAI", messages);
        const actions = parseAllyActions(reply || "");
        if (actions === null) {
          logDebug("allyAI: no <ally_actions> block in reply — allies hold position");
          return null;
        }
        logDebug(`allyAI: ${actions.length} action(s) — ${actions.map((a) => a.char).join(", ") || "none needed"}`);
        return actions;
      } catch (e) {
        console.error("[Game Manager] ally AI pass failed:", e);
        return null;
      }
    }
    init_context();
    init_context();
    var MAX_CONTEXT_MESSAGES4 = 8;
    var BLIND_NOTE = "You do NOT see the player's current action — the enemy side must decide WITHOUT knowing what the party chose this round.";
    var REACTIVE_NOTE = "REACTIVE ROUND: the pre-master judged the enemies should respond to the party instead of acting on their own. You DO see the player's declared move in <player_move> — build your actions as ANSWERS to it: counter it, dodge it, block it, intercept it, or exploit the commitment it implies. When nothing beats simply answering the move, hold back instead — never act on impulse while the party's action unfolds.";
    function systemPrompt(playerAction) {
      return [
        "You are the ENEMY AI of a tabletop-style roleplay game system: you decide what the hostile side does each combat round.",
        "",
        "WHAT YOU RECEIVE:",
        "- <scene_context>: the last few messages of the roleplay — the PREVIOUS turn(s), already played out and tracked (specific note inside the block). The round you decide comes AFTER them: don't repeat, continue or answer what happened there — come up with what the enemies do NEXT, given how things stand now.",
        "- GM NOTES (optional): the pre-pass router's notes for this turn — on blind rounds ONLY its <rewrite>/<note> entries are included.",
        "- <enemy_sheets>: full stats of every tracked enemy (resources, attributes, skills, statuses).",
        "- <party_summary>: the opposing party's names and visible state. " + (playerAction ? REACTIVE_NOTE : BLIND_NOTE),
        "",
        "YOUR OBJECTIVE:",
        "Decide ONE action per enemy for this round — or none at all. Actions are NOT mandatory: read the scene and statuses first; dazed, stunned, unconscious or otherwise compromised enemies are skipped, and enemies may also hold back when the scene justifies it. Any kind of action is valid — attacking, dodging, shielding an ally, repositioning, fleeing, using a skill. An enemy may take more than one action ONLY if its sheet justifies it (an extra-action status or similar).",
        "",
        "SKILLS:",
        "- USE SKILLS ACTIVELY. Skills are the enemy's signature moves: when a ready skill (no * marker) fits the scene, PREFER it over a plain attack — a spellcaster should cast, a brute should use its signature maneuver. Name the skill explicitly in the intent line. Never use a skill marked * (on cooldown), and never invent skills that are not on the sheet.",
        `- Skill costs are real: a skill's cost="..." is paid when used — only pick it when the enemy can afford it (check current resources).`,
        "",
        "OUTPUT FORMAT:",
        "Respond with ONLY XML — no markdown fences, no prose:",
        "<enemy_actions>",
        '<action enemy="<enemy name>" speed="<initiative, 0 if unknown>" title="<short action title>"><short intent line, under 20 words></action>',
        "</enemy_actions>",
        "If NO enemy can or should act this round (all dazed/stunned, ambush not sprung, etc.), respond with an EMPTY block: '<enemy_actions/>' — do not fabricate actions.",
        "",
        "RULES:",
        "- speed is initiative judged from that enemy's attributes/statuses (Dexterity, Haste...); 0 when unknown.",
        '- title is a short third-person action title ("Swing club at the Knight").',
        "- The intent line says WHAT the enemy attempts and AT WHOM — the clash engine needs a concrete target to pair actions against.",
        "- Never invent enemies that are not in the sheets or in the scene.",
        "- The scene is the PREVIOUS turn: whatever happened there (attacks, outcomes, who faced whom) is done. This round the enemies act on the NEW situation — fresh decisions, not echoes of the last exchange.",
        "- Skip enemies whose statuses/scene prevent acting (Dazed, Stunned, Unconscious...) — a skipped enemy gets no <action> entry. Physical restraints (grappled, tangled in roots, buried in debris) don't force a skip: the enemy may act to break free.",
        '- UNCERTAIN NUMBERS go in dice notation: when the intent carries variable damage or a random effect, write it as a die ("clubs for 1d8+1", "20% chance to poison: 1d5") — the engine rolls TRUE random dice when the tracker applies it; never invent a fixed average yourself.',
        valueGuidelines()
      ].join("\n");
    }
    function gmNotes(playerAction) {
      const raw = String(getPreviousPrePassRaw() || "").trim();
      if (!raw) return null;
      if (playerAction) return raw;
      const picked = raw.match(/<(rewrite|note)\b[^>]*?(?:\/>|>[\s\S]*?<\/\1>)/gi);
      return picked ? picked.join("\n") : null;
    }
    function collectContext4(maxActions, playerAction) {
      const history = recentMessages(MAX_CONTEXT_MESSAGES4).map((m) => `${m.is_user ? playerLabel() : charLabel(m.name)}: ${String(m.mes ?? "")}`);
      const d = stateManager.getData();
      const sheetXml2 = (c) => sheetXml(c, { tag: "enemy" });
      const partyXml = (c) => sheetXml(c, { tag: "char", attrs: c.state?.mode ? { state: c.state.mode } : {}, sections: ["resources", "statuses"], descriptions: false });
      const blocks = [
        "<enemy_ai_context>",
        // The whole scene window is one <scene_context> block: past context,
        // already tracked — the specific note INSIDE the block says so next to
        // the data, not only in the system prompt.
        sceneContextBlock(history),
        "<enemy_sheets>",
        ...(d.enemies || []).map(sheetXml2),
        "</enemy_sheets>",
        "<party_summary>",
        ...(d.characters || []).filter((c) => c.state?.mode !== "dead").map(partyXml),
        "</party_summary>",
        // Only present on reactive rounds: the declared move the enemies
        // answer instead of acting on their own.
        ...playerAction ? [
          "<player_move>",
          `The ${playerLabel()}'s declared action this round; the enemies already know it and act in RESPONSE but their action is way slower.`,
          String(playerAction).slice(0, 600),
          "</player_move>"
        ] : [],
        "</enemy_ai_context>",
        // Router notes for this turn — after the context, read as fresh info.
        ...gmNotes(playerAction) ? [
          "GM NOTES (the pre-pass router's output for this turn):",
          "<gm_notes>",
          gmNotes(playerAction),
          "</gm_notes>"
        ] : [],
        "",
        `Decide the enemy actions for this round (at most ${maxActions} <action> entries).`,
        // Closing recency anchor at the VERY bottom of the full prompt.
        "Reminder: whatever else you write, deliver the actions inside <enemy_actions>...</enemy_actions> — that block is what the system reads."
      ];
      return blocks.join("\n");
    }
    function parseEnemyActions(text) {
      if (!text) return null;
      const blockM = text.match(/<enemy_actions>([\s\S]*?)<\/enemy_actions>/i);
      if (!blockM && /<enemy_actions\s*\/>/i.test(text)) return [];
      const body2 = blockM ? blockM[1] : text;
      const actions = [];
      const re = /<action\b([^>]*?)(?:\/>|>([\s\S]*?)<\/action>)/gi;
      let m;
      while ((m = re.exec(body2)) !== null) {
        const a = parseAttrs(m[1]);
        const enemy = String(a.enemy || a.name || "").trim();
        if (!enemy) continue;
        actions.push({
          enemy,
          speed: Math.max(0, Math.trunc(Number(a.speed) || 0)),
          title: String(a.title || "Attack").slice(0, 80),
          text: decodeEntities(String(m[2] || "")).replace(/\s+/g, " ").trim().slice(0, 200)
        });
      }
      return actions;
    }
    async function runEnemyAI({ maxActions = 6, playerAction = null } = {}) {
      const s = gmSettings();
      if (!s.enabled || !s.feature_combat) return null;
      const d = stateManager.getData();
      if (!(d.enemies || []).length) return null;
      try {
        const st = getContext();
        let systemContent = systemPrompt(playerAction);
        const brief = scenarioBriefBlock();
        if (brief) systemContent += `

${brief}`;
        if (s.deep_context_engines) {
          const deep = await buildDeepContext("");
          if (deep) systemContent += `

<deep_context>
${deep}
</deep_context>`;
        }
        const custom = String(s.custom_instructions?.pre || "").trim();
        if (custom) {
          let rendered2 = custom;
          try {
            const charName = st.characters?.[st.characterId]?.name;
            rendered2 = substituteParams(rendered2, { name2Override: charName });
          } catch (e) {
            console.warn("[Game Manager] custom instruction macro substitution failed:", e);
          }
          systemContent += `

<custom>
${rendered2}
</custom>`;
        }
        const messages = [
          { role: "system", content: systemContent },
          { role: "user", content: collectContext4(maxActions, playerAction) }
        ];
        const reply = await generateFor("enemyAI", messages);
        const actions = parseEnemyActions(reply || "");
        if (actions === null) {
          logDebug("enemyAI: no usable actions in reply — caller will fall back to generic attacks");
          return null;
        }
        if (!actions.length) {
          logDebug("enemyAI: AI declared a no-op round (nobody acts)");
          return [];
        }
        logDebug(`enemyAI: ${actions.length} action(s) — ${actions.map((a) => a.enemy).join(", ")}`);
        return actions.slice(0, maxActions);
      } catch (e) {
        console.error("[Game Manager] enemy AI pass failed:", e);
        return null;
      }
    }
    init_context();
    init_context();
    var MAX_CONTEXT_MESSAGES5 = 8;
    var SYSTEM_PROMPT4 = [
      "You are the CLASH RESOLVER of a tabletop-style roleplay game system: you turn both sides' combat actions into opposed probability groups. REALISM FIRST: chances are EARNED from the sheets, never generous by default. Every tier must be justifiable by a stat, skill, passive, status or resource — if nothing on the sheet supports a chance, lower it.",
      "",
      "WHAT YOU RECEIVE:",
      "- <scene_context>: the last few messages of the roleplay — PAST context only, already tracked (specific note inside the block). The round you resolve happens NOW and is defined ENTIRELY by <party_actions>/<enemy_actions>; never resolve or re-pair actions taken from the scene.",
      "- <party_actions> / <enemy_actions>: what each side is doing this round, with initiative speeds.",
      "- <sheets>: resources (current health!), attributes, skills, passives, statuses of EVERY actor in the round.",
      "",
      "HARD RESOLUTION RULES:",
      "- UNKNOWN ABILITIES = IMPOSSIBLE. If an action names an ability/technique/spell NOT on the actor's sheet, Success and Critical Success are 0%: only Failure/Critical Failure tiers describing the fumble (doesn't know the technique, move misfires, nothing happens). A swordsman without 'Dimensional Slash' cannot use it.",
      "- HEALTH CAPS PERFORMANCE. Check current resources: below ~25% health, agile/acrobatic actions are near-impossible and attack tiers shift hard toward Failure. Near-death actors cannot perform demanding maneuvers at all.",
      "- ATTRIBUTES & PASSIVES DECIDE. Match each action to its relevant attribute (Strength for melee, Dexterity for dodging...) and read passives/stat modifiers — they must visibly shift the tiers. Large stat gaps skew tiers strongly: the weaker side rarely exceeds ~30% Success.",
      "- STATUSES APPLY. Wounded, slowed, blinded, buffed — apply their modifiers to the chances.",
      "- Higher speed acts first when both sides would succeed — reflect that in the outcome lines.",
      "- Non-combat struggles (grappling, pinning, escapes, arm wrestling) resolve the same way, judged by the relevant attributes instead of weapons and armor.",
      "",
      "YOUR OBJECTIVE:",
      "Pair the actions into clash groups and, for each group, provide exactly 4 ordered chance tiers (Critical Failure / Failure / Success / Critical Success) with short outcome lines. Chances are percentages of a 100% total.",
      "",
      "OUTPUT FORMAT:",
      "Respond with ONLY XML — no markdown fences, no prose:",
      "<clashes>",
      `<clash title="Knight's Slash vs Goblin A's Swing">`,
      '<side who="party" actor="Knight" speed="3" action="Slash at Goblin A"/>',
      '<side who="enemy" actor="Goblin A" speed="2" action="Swing club"/>',
      `<tier name="Critical Failure" chance="10">The knight's blade glances off; the club cracks her ribs</tier>`,
      `<tier name="Failure" chance="25">The knight misses; the goblin's swing connects</tier>`,
      `<tier name="Success" chance="50">The knight's slash lands before the goblin's club</tier>`,
      `<tier name="Critical Success" chance="15">The knight cleaves through the goblin's guard</tier>`,
      "</clash>",
      "</clashes>",
      "",
      "GROUPING RULES:",
      "- Pair each party-side action with the MOST RELEVANT opposing enemy action (match targets from the action text). One enemy action opposes at most one party-side action per group.",
      "- An action with no sensible opponent becomes a SINGLE-SIDED group: one <side> entry and 4 tiers describing how well it goes.",
      "- INDEPENDENT ACTIONS STAY SEPARATE: a round can contain several things happening at once that do NOT touch each other (X attacks Y while X is nearly unconscious; Z, off to the side, heals or buffs himself; a third actor loots or retreats). NEVER force unrelated actions into the same clash group just to make pairs — only group actions that directly target, oppose or interfere with one another. Every unpaired action is its own single-sided group, and a round may contain any mix of paired clashes and single-sided groups.",
      "- Multiple enemies: one group per pair of actions — separate chances for each group of actions.",
      `- Tier outcome lines are EXPLICIT RESULTS, not teases: short, vivid, and ALWAYS third person, referring to EVERY actor by name — including player characters ("The knight's slash lands"; "Goblin 2 swing connects"). Never use "you"/"your"/"I" in outcome lines, even for the player's own action.`,
      `- Each outcome line states exactly what the action DOES — lands or misses, where it lands, the concrete effect on the target ("Kael's slash opens the goblin's shoulder; it staggers back") — and NOTHING more: no invented reactions, follow-up actions or flavor embellishments ("clutching the wound") — the story engine narrates those. No hedging either: never "may", "might", "perhaps" or "tries to" — the tier IS the result.`,
      "- Outcomes must be PLAUSIBLE against the sheets: before writing a result, weigh the attacker's skill/weapon damage term, the target's CURRENT health and its active statuses. A full-health target does not instantly die to a normal hit — such outcomes read as wounded, staggered or knocked back, and lethal results (decapitations, instant deaths) are only justified when the skill's damage (or a Critical Success against a near-death target) is actually enough to kill. Conversely, a target already near death CAN drop to a solid hit. Scale the described effect to the numbers: a graze, a solid hit and a devastating blow must read differently.",
      "- Every action on either side must appear in exactly one group.",
      `- TIER CHANCES are plain percentages — the engine weights them into a true random pick. When an action's text carries dice terms (variable damage, random effects), keep them in the outcome line as written ("slashes for 2d6+2"): the tracker rolls them with TRUE RNG when it applies the numbers.`,
      '- ACTION REWRITES: you may rewrite the action text of any <side> so a paired clash reads as ONE coherent exchange — when the opposing action changes the situation mid-move, fold it in ("Leap the chasm" paired with "Shoot arrow" becomes "Shoot the Scout as she leaps"). Keep the actor, the intent and any dice terms intact: rewrite wording/context only, NEVER invent actions nobody declared.',
      `- NEGATION: when one action so completely shuts another down that no contest remains (a raised shield wall against a thrown pebble, a point-blank shot at someone still sheathing a weapon), mark the shut-down side with negated="true". The group still carries 4 tiers describing the negating side's execution, and every outcome line makes clear the negated action never gets to matter. Use it SPARINGLY: a hard, contestable exchange is never a negation.`,
      valueGuidelines()
    ].join("\n");
    var DETERMINISTIC_GUIDELINES = [
      "DETERMINISTIC CLASH OUTCOMES — when you are CONFIDENT the sheets justify the numbers, COMMIT them in the tier outcome lines:",
      `- For a tier where an attack lands, write its damage as the sheet's damage term plus stat scaling as ONE arithmetic/dice expression, e.g. "slashes for 18+4*3 damage" — the tracker resolves it exactly (arithmetic and true-RNG dice rules apply).`,
      '- Also commit what the exchange costs or applies: skill resource costs, ammo/stamina spend, statuses with their modifiers ("leaves the goblin Wounded: Aim -2").',
      "- Generic moves with no sheet term (bare punches, kicks, elbows) follow NO SHEET BASIS: flavor (no damage) or ~10–20% of the actor's weakest damaging skill — always anchored to their build.",
      "- Never invent numbers the sheets do not support — when a damage term is unknown, keep that outcome descriptive. Confidence comes from the sheets ONLY."
    ].join("\n");
    function collectContext5(playerAction, partyActions, enemyActions) {
      const history = recentMessages(MAX_CONTEXT_MESSAGES5).map((m) => `${m.is_user ? playerLabel() : charLabel(m.name)}: ${String(m.mes ?? "")}`);
      const d = stateManager.getData();
      const sheetXml2 = (c) => sheetXml(c, { tag: "actor" });
      const actionXml = (a) => `<action actor="${escAttr2(a.actor)}" speed="${Math.max(0, Math.trunc(Number(a.speed) || 0))}">${escAttr2(a.action)}</action>`;
      const partyNames = new Set(partyActions.map((a) => a.actor.toLowerCase()));
      const enemyNames = new Set(enemyActions.map((a) => a.actor.toLowerCase()));
      const sheets = [
        ...(d.characters || []).filter((c) => !c.state && partyNames.has(String(c.name).toLowerCase())).map(sheetXml2),
        ...(d.enemies || []).filter((e) => enemyNames.has(String(e.name).toLowerCase())).map(sheetXml2)
      ];
      const blocks = [
        "<clash_context>",
        // The whole scene window is one <scene_context> block: past context,
        // already tracked — the specific note INSIDE the block says so next to
        // the data, not only in the system prompt.
        sceneContextBlock(history),
        "<party_actions>",
        ...partyActions.map(actionXml),
        "</party_actions>",
        "<enemy_actions>",
        ...enemyActions.map(actionXml),
        "</enemy_actions>",
        "<sheets>",
        ...sheets,
        "</sheets>",
        "</clash_context>",
        // Closing recency anchor at the VERY bottom of the full prompt.
        "Reminder: whatever else you write, deliver the clash groups inside <clashes>...</clashes> — that block is what the system reads."
      ];
      return blocks.join("\n");
    }
    function extractStreamedClashes(partialText) {
      const groups = [];
      if (!partialText) return groups;
      const re = /<clash\b([^>]*?)>([\s\S]*?)(?:<\/clash>|$)/gi;
      let m;
      while ((m = re.exec(partialText)) !== null) {
        const attrs = parseAttrs(m[1]);
        const body2 = m[2] || "";
        const sides = [];
        const sideRe = /<side\b([^>]*?)(?:\/>|>)/gi;
        let s;
        while ((s = sideRe.exec(body2)) !== null) {
          const a = parseAttrs(s[1]);
          sides.push({
            who: String(a.who || "party").toLowerCase() === "enemy" ? "enemy" : "party",
            actor: String(a.actor || ""),
            speed: Math.max(0, Math.trunc(Number(a.speed) || 0)),
            action: String(a.action || ""),
            // Set when the opposing act shuts this one down outright —
            // the engine skips the roll for the whole group.
            negated: String(a.negated ?? "").toLowerCase() === "true"
          });
        }
        const tiers = [];
        const tierRe = /<tier\b([^>]*?)(?:\/>|>([\s\S]*?)<\/tier>)/gi;
        let t;
        while ((t = tierRe.exec(body2)) !== null) {
          const a = parseAttrs(t[1]);
          tiers.push({
            name: String(a.name || ""),
            chance: Number(a.chance) || 0,
            outcome: decodeEntities(String(t[2] || "")).replace(/\s+/g, " ").trim()
          });
        }
        groups.push({ title: String(attrs.title || "Clash").slice(0, 100), sides, tiers });
      }
      return groups;
    }
    function sanitizeGroups(groups) {
      return (Array.isArray(groups) ? groups : []).map((g) => ({
        title: String(g?.title || "Clash").slice(0, 100),
        sides: (Array.isArray(g?.sides) ? g.sides : []).map((s) => ({ ...s, negated: s?.negated === true })).filter((s) => s.actor),
        tiers: (Array.isArray(g?.tiers) ? g.tiers : []).filter((t) => t && t.name && t.outcome).map((t) => ({ name: String(t.name), chance: Number(t.chance) || 0, outcome: String(t.outcome) }))
      })).filter((g) => g.sides.length && g.tiers.length >= 2);
    }
    async function resolveClashes({ playerAction = "", partyActions = [], enemyActions = [], onStream = null } = {}) {
      const s = gmSettings();
      if (!s.enabled || !s.feature_combat) return null;
      if (!partyActions.length && !enemyActions.length) return null;
      try {
        const st = getContext();
        let systemContent = SYSTEM_PROMPT4;
        if (s.deterministic_clashes) {
          systemContent += `

${DETERMINISTIC_GUIDELINES}`;
        }
        const brief = scenarioBriefBlock();
        if (brief) systemContent += `

${brief}`;
        if (s.deep_context_engines) {
          const deep = await buildDeepContext(String(playerAction || ""));
          if (deep) systemContent += `

<deep_context>
${deep}
</deep_context>`;
        }
        const custom = String(s.custom_instructions?.pre || "").trim();
        if (custom) {
          let rendered2 = custom;
          try {
            const charName = st.characters?.[st.characterId]?.name;
            rendered2 = substituteParams(rendered2, { name2Override: charName });
          } catch (e) {
            console.warn("[Game Manager] custom instruction macro substitution failed:", e);
          }
          systemContent += `

<custom>
${rendered2}
</custom>`;
        }
        const messages = [
          { role: "system", content: systemContent },
          { role: "user", content: collectContext5(playerAction, partyActions, enemyActions) }
        ];
        let streamed = "";
        const reply = await generateFor("clashes", messages, {
          stream: !!onStream,
          onChunk: (partial) => {
            streamed = partial;
            if (onStream) onStream(extractStreamedClashes(partial));
          }
        });
        const groups = sanitizeGroups(extractStreamedClashes(reply || streamed));
        if (!groups.length) {
          logDebug("clashResolver: no usable groups in reply — caller will fall back to single-sided rolls");
          return null;
        }
        logDebug(`clashResolver: ${groups.length} group(s) — ${groups.map((g) => g.title).join(" | ")}`);
        return groups;
      } catch (e) {
        console.error("[Game Manager] clash resolver pass failed:", e);
        return null;
      }
    }
    init_workerUI();
    init_workerUI();
    function esc2(v) {
      return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    var SPEED_ATTR_RE = /dex|agi|reflex|quickness|initiative|haste|speed/i;
    function speedHintOf(name) {
      const sheet = stateManager.getSheet(name);
      if (!sheet) return 0;
      const attr = (sheet.attributes || []).find((a) => SPEED_ATTR_RE.test(String(a.name)));
      return attr ? Math.max(0, Math.trunc(Number(attr.value) || 0)) : 0;
    }
    function genericTiers(actor, action) {
      return [
        { name: "Critical Failure", chance: 10, outcome: `${actor}'s ${action} goes horribly wrong` },
        { name: "Failure", chance: 25, outcome: `${actor}'s ${action} does not work out` },
        { name: "Success", chance: 50, outcome: `${actor}'s ${action} goes as intended` },
        { name: "Critical Success", chance: 15, outcome: `${actor}'s ${action} exceeds all expectations` }
      ];
    }
    function fallbackGroups(partyActions, enemyActions) {
      const mk = (a) => ({
        title: a.action,
        sides: [{ who: a.who, actor: a.actor, speed: a.speed, action: a.action }],
        tiers: genericTiers(a.actor, a.action)
      });
      return [...partyActions.map(mk), ...enemyActions.map(mk)];
    }
    function cleanActionText(v) {
      return String(v ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    }
    function buildPartyActions(action, plan, allyActions) {
      const st = getContext();
      const player = {
        who: "party",
        actor: String(st.name1 || "Player"),
        speed: Number(plan?.combat?.speed) || 0,
        action: cleanActionText(action).slice(0, 120) || "Hold position"
      };
      const allies = (allyActions || []).filter((a) => !stateManager.getStateOf(a.char)).map((a) => {
        const title = cleanActionText(a.title);
        const text = cleanActionText(a.text);
        return {
          who: "party",
          actor: a.char,
          speed: a.speed || speedHintOf(a.char),
          action: [title, text !== title ? text : ""].filter(Boolean).join(" — ").slice(0, 120)
        };
      });
      return [player, ...allies];
    }
    function buildEnemyActions(enemyActions) {
      const d = stateManager.getData();
      if (Array.isArray(enemyActions)) {
        return enemyActions.map((a) => {
          const title = cleanActionText(a.title);
          const text = cleanActionText(a.text);
          return {
            who: "enemy",
            actor: a.enemy,
            speed: a.speed || speedHintOf(a.enemy),
            action: [title, text !== title ? text : ""].filter(Boolean).join(" — ").slice(0, 120)
          };
        });
      }
      logDebug("combatEngine: enemy AI unavailable — generic attacks");
      return (d.enemies || []).map((e) => ({
        who: "enemy",
        actor: e.name,
        speed: speedHintOf(e.name),
        action: "Attack"
      }));
    }
    function buildClashLines(groups, winners) {
      return groups.map((g, i) => {
        const w = winners[i];
        if (!w?.name) return null;
        const a = g?.sides?.[0] || null;
        const b = g?.sides?.[1] || null;
        let actor = String(a?.actor || "").trim();
        let action = String(a?.action || "").trim();
        const vs = b?.actor ? ` versus="${esc2(b.actor)}"` : "";
        if (!actor) {
          const title = String(g?.title || "").trim();
          const parts = title.split(/\s+vs\.?\s+/i);
          actor = (parts[0] || title).trim() || "Unknown";
          if (!action) action = title || "Attack";
        }
        return `<clash actor="${esc2(actor)}" action="${esc2(action)}"${vs} result="${esc2(w.name)}">${esc2(w.outcome)}</clash>`;
      }).filter(Boolean);
    }
    function queueCombatRoundLines(lines) {
      queueHigh(`<combat_round>
This turn's actions were already resolved by dice; narrate these outcomes, never re-resolve them.
${lines.join("\n")}
</combat_round>`);
    }
    function queueCombatRound(groups, winners) {
      const lines = buildClashLines(groups, winners);
      if (!lines.length) return;
      queueCombatRoundLines(lines);
    }
    function requeueCombatRound(stored) {
      const groups = Array.isArray(stored?.groups) ? stored.groups : [];
      const winners = Array.isArray(stored?.winners) ? stored.winners : [];
      const lines = buildClashLines(groups, winners);
      if (!lines.length) return false;
      queueCombatRoundLines(lines);
      return true;
    }
    async function runCombatTurn(action, plan, mesId) {
      const s = gmSettings();
      if (!s.enabled || !s.feature_combat) return false;
      const d = stateManager.getData();
      if (!(d.enemies || []).length) {
        logDebug("combatEngine: no tracked enemies — skipping combat flow");
        return false;
      }
      const bubble = combatBubble.show("Resolving combat...");
      try {
        const allyActions = await runAllyAI({ playerAction: action });
        const partyActions = buildPartyActions(action, plan, allyActions);
        bubble.showActions(partyActions);
        const reactive = plan?.combat?.reactive === true;
        const enemyRaw = await runEnemyAI({
          maxActions: Math.max(1, Number(s.combat_max_enemy_actions) || 6),
          ...reactive ? { playerAction: action } : {}
        });
        const enemyActions = buildEnemyActions(enemyRaw);
        bubble.addEnemyActions(enemyActions);
        bubble.update("Resolving clashes...");
        let groups = await resolveClashes({
          playerAction: action,
          partyActions,
          enemyActions,
          onStream: (partial) => bubble.syncGroups(partial)
        });
        if (groups) queueClashOverride();
        if (!groups) groups = fallbackGroups(partyActions, enemyActions);
        bubble.syncGroups(groups);
        const winners = [];
        for (let i = 0; i < groups.length; i++) {
          const negated = (groups[i].sides || []).some((sd) => sd.negated === true);
          let winner;
          if (negated) {
            winner = groups[i].tiers.find((t) => t.name === "Success") || groups[i].tiers.find((t) => t.name === "Critical Success") || groups[i].tiers[Math.min(2, groups[i].tiers.length - 1)];
            logDebug(`combatEngine: group ${i} negated — no roll, fixed winner "${winner?.name}"`);
          } else {
            bubble.startGroupRoll(i);
            playRoll(900);
            await visualDelay(900);
            winner = weightedRoll(groups[i].tiers);
          }
          winners.push(winner);
          bubble.resolveGroup(i, winner);
          playTierResult(winner.name);
        }
        await visualDelay(1600);
        captureSnapshot(mesId);
        storeMessageData(mesId, "gm_combat", {
          groups: groups.map((g) => ({
            title: g.title,
            sides: (g.sides || []).map((s2) => ({ actor: s2.actor, action: s2.action }))
          })),
          winners: winners.map((w) => ({ name: w.name, chance: w.chance, outcome: w.outcome }))
        });
        attachCombatToMessage(mesId, groups, winners);
        queueCombatRound(groups, winners);
        bubble.done("Combat resolved.");
        logDebug(`combatEngine: ${groups.length} group(s) resolved — ${winners.map((w) => w.name).join(", ")}`);
        return true;
      } catch (e) {
        console.error("[Game Manager] combat turn failed:", e);
        bubble.close(true);
        return false;
      }
    }
    init_context();
    init_workerUI();
    init_workerUI();
    function ledgerAttr(v) {
      return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    function ledgerText(v) {
      return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\s+/g, " ").trim();
    }
    function storyAction(action) {
      return String(action ?? "").split(" — ")[0].trim();
    }
    function storyBlock(shape, round) {
      const tag = shape?.storyTag || "contest_round";
      const lineTag = shape?.lineTag || "result";
      const lines = [];
      for (const g of round?.groups || []) {
        for (const l of g.lines || []) {
          const attrs = [`actor="${ledgerAttr(l.actor)}"`, `action="${ledgerAttr(storyAction(l.action))}"`];
          if (l.versus) attrs.push(`versus="${ledgerAttr(l.versus)}"`);
          attrs.push(`result="${ledgerAttr(l.result)}"`);
          if (l.landed) attrs.push(`landed="${ledgerAttr(l.landed)}"`);
          if (l.fell) attrs.push(`fell="${ledgerAttr(l.fell)}"`);
          if (l.status) attrs.push(`status="${ledgerAttr(l.status)}"`);
          lines.push(`<${lineTag} ${attrs.join(" ")}>${ledgerText(l.text)}</${lineTag}>`);
        }
      }
      if (!lines.length) return "";
      const tagAttrs = Object.entries(round.attrs || {}).filter(([k, v]) => /^[a-z][\w-]*$/i.test(k) && v !== "" && v !== null && v !== void 0).map(([k, v]) => ` ${k}="${ledgerAttr(v)}"`).join("");
      const out = [`<${tag}${tagAttrs}>`, shape?.rule || "These results are final: narrate them as they are."];
      out.push(...lines);
      for (const ev of round.events || []) if (ev) out.push(`<event>${ledgerText(ev)}</event>`);
      if (round.standing) out.push(`<standing>${ledgerText(round.standing)}</standing>`);
      if (round.over) out.push("The contest is over.");
      out.push(`</${tag}>`);
      return out.join("\n");
    }
    var LEDGER_STATE_WORDS = { dead: "dead", ko: "knocked out", down: "down (removed from the scene)", fled: "fled (removed from the scene)", yielded: "yielded", out: "out of the contest" };
    function effectSummary(r) {
      switch (r.kind) {
        case "resource":
        case "track": {
          const sign = r.applied >= 0 ? "+" : "";
          return `${r.target} ${r.name} ${r.before} → ${r.after} (${sign}${r.applied})`;
        }
        case "status":
          return r.remove ? `${r.target} status cleared: ${r.name}` : `${r.target} status: ${r.name}${r.modifiers ? ` (${r.modifiers})` : ""}`;
        case "skill":
          return `${r.target} used skill: ${r.name} (cooldown started)`;
        case "item":
          return r.qty > 0 ? `${r.target} gained ${r.qty} ${r.name}` : `${r.target} used ${-r.qty} ${r.name}`;
        case "state":
          return `${r.target}: ${LEDGER_STATE_WORDS[r.name] || r.name}`;
        default:
          return `${r.target}: ${r.kind} ${r.name}`;
      }
    }
    function effectShort(r) {
      if (r.kind === "resource" || r.kind === "track") return `${r.target} ${r.name} ${r.applied >= 0 ? "+" : ""}${r.applied}`;
      if (r.kind === "skill") return `${r.target}: ${r.name}`;
      if (r.kind === "state") return `${r.target} ${LEDGER_STATE_WORDS[r.name]?.split(" (")[0] || r.name}`;
      return effectSummary(r);
    }
    function outcomeDetail(o, long) {
      if (!o) return "";
      if (o.detail) return o.detail;
      return long ? `${o.chance}% tier, roll ${o.roll}` : `${o.chance}%, roll ${o.roll}`;
    }
    function groupHeading(g) {
      const who = (g.sides || []).map((sd) => `${sd.actor} (${sd.action})`).join(" vs ");
      if (g.status === "interrupted") return `${who}: Interrupted`;
      const o = g.outcome;
      return `${who}: ${o.name} (${outcomeDetail(o, true)})`;
    }
    function postPassBlock(round, { degraded = false, roundNo = 0 } = {}) {
      const out = [`<contest_ledger round="${Math.max(0, Math.trunc(Number(roundNo) || 0))}">`];
      if (degraded) {
        out.push("The engine could not adjudicate effects this round: the outcome lines decided who succeeded, but no numbers were committed. Account this round's damage, costs and statuses from the outcome lines and the narration as usual.");
      } else {
        out.push("ALREADY APPLIED to the snapshot: every change listed here was committed by the game engine before the story ran. NEVER report these again. Anything the narration adds beyond the round (looting, dialogue consequences, time, things outside the fight) is still yours to track.");
      }
      for (const g of round?.groups || []) {
        out.push(`- ${ledgerText(groupHeading(g))}`);
        for (const r of g.records || []) {
          if (r.status === "applied") out.push(`  - ${ledgerText(effectSummary(r))}`);
          else if (r.status === "wasted") out.push(`  - (no effect: ${ledgerText(r.target)} was already ${ledgerText(r.reason)})`);
        }
        for (const f of g.fell || []) {
          if (!(g.records || []).some((r) => r.kind === "state" && r.status === "applied" && r.target === f.name)) {
            out.push(`  - ${ledgerText(f.name)}: ${ledgerText(LEDGER_STATE_WORDS[f.mode] || f.mode)}`);
          }
        }
      }
      if (round?.over) out.push("The contest ended this round.");
      out.push("</contest_ledger>");
      return out.join("\n");
    }
    function groupEffectShorts(g) {
      const fx = (g?.records || []).filter((r) => r.status === "applied" && !((r.kind === "resource" || r.kind === "track") && r.applied === 0)).map(effectShort);
      for (const f of g?.fell || []) {
        if (!(g.records || []).some((r) => r.kind === "state" && r.status === "applied" && r.target === f.name)) fx.push(`${f.name} ${f.word}`);
      }
      return fx;
    }
    var CARD_TONES = { crit: "great", hit: "good", graze: "mixed", miss: "bad", fumble: "awful" };
    var CARD_MEANINGS = {
      crit: "The best possible result.",
      hit: "It worked.",
      graze: "It half-worked, or worked at a cost.",
      miss: "It did not work.",
      fumble: "It went wrong."
    };
    var CARD_RANGE_WORDS = ["now in melee range", "now close by", "now far away"];
    var CARD_HIDDEN_TRACKS = /* @__PURE__ */ new Set(["harm"]);
    function cardSigned(n) {
      return n > 0 ? `+${n}` : `${n}`;
    }
    function plainRoll(o) {
      if (!o) return "";
      if (/impossible/.test(String(o.detail || ""))) return "it could not work, whatever the roll";
      const add = (Number(o.mod) || 0) + (Number(o.bonus) || 0);
      const twice = o.adv > 0 ? ", best of two" : o.adv < 0 ? ", worst of two" : "";
      if (Number.isFinite(o.dc) && Number.isFinite(o.roll)) {
        const how = o.card ? `played ${o.card}` : Number.isFinite(o.face) ? `rolled ${o.face}` : "";
        const parts = [how, add ? `${cardSigned(add)} bonus` : "", twice.slice(2)].filter(Boolean).join(", ");
        return `needed ${o.dc}, got ${o.roll}${parts ? ` (${parts})` : ""}`;
      }
      if (Number.isFinite(o.target) && Number.isFinite(o.face)) return `needed ${o.target} or lower, rolled ${o.face}${twice}`;
      if (Number.isFinite(o.pool)) {
        const theirs = Number.isFinite(o.opp) && o.opp ? `, they got ${o.face - o.roll}` : "";
        return `${o.face} of ${o.pool} dice hit${theirs}`;
      }
      if (Number.isFinite(o.die)) return o.roll > 0 ? `beat them by ${o.roll}` : o.roll < 0 ? `behind by ${-o.roll}` : "a tie";
      if (o.bands && Number.isFinite(o.roll)) return `got ${o.roll} (10+ works, 7-9 half-works)`;
      if (Number.isFinite(o.chance) && o.chance > 0) return `had a ${o.chance}% chance`;
      return "";
    }
    function cardEffect(r, actor) {
      const own = contestKey(r.target) === contestKey(actor) && contestKey(r.by || actor) === contestKey(actor);
      switch (r.kind) {
        case "resource": {
          const tone = r.applied > 0 ? "heal" : own ? "cost" : "hurt";
          return { text: `${cardSigned(r.applied)} ${r.name}`, tone, hint: `${r.before} → ${r.after}` };
        }
        case "track": {
          if (CARD_HIDDEN_TRACKS.has(String(r.name).toLowerCase())) return null;
          if (String(r.name).toLowerCase() === "range") return { text: CARD_RANGE_WORDS[r.after] || `distance ${r.after}`, tone: "info" };
          return { text: `${cardSigned(r.applied)} ${r.name}`, tone: "info", hint: `${r.before} → ${r.after}` };
        }
        case "status":
          return r.remove ? { text: `no longer ${r.name}`, tone: "info" } : { text: r.name, tone: "status", hint: r.modifiers || "" };
        case "skill":
          return { text: `used ${r.name}`, tone: "cost", hint: "now on cooldown" };
        case "item":
          return r.qty > 0 ? { text: `got ${r.qty} ${r.name}`, tone: "heal" } : { text: `used ${-r.qty} ${r.name}`, tone: "cost" };
        case "state":
          return { text: CARD_STATE_WORDS[r.name] || r.name, tone: "out" };
        default:
          return { text: `${r.kind} ${r.name}`, tone: "info" };
      }
    }
    var CARD_STATE_WORDS = { dead: "dead", ko: "knocked out", down: "down", fled: "fled", yielded: "gave up", out: "out" };
    function cardEffects(g, actor) {
      const by = /* @__PURE__ */ new Map();
      const push = (who, item) => {
        if (!item) return;
        const k = contestKey(who);
        if (!by.has(k)) by.set(k, { who, items: [] });
        const list = by.get(k).items;
        if (!list.some((x) => x.text === item.text)) list.push(item);
      };
      for (const r of g?.records || []) {
        if (r.status !== "applied") continue;
        if ((r.kind === "resource" || r.kind === "track") && r.applied === 0) continue;
        push(r.target, cardEffect(r, actor));
      }
      for (const f of g?.fell || []) push(f.name, { text: CARD_STATE_WORDS[f.mode] || f.word || f.mode, tone: "out" });
      const out = [...by.values()];
      const me = contestKey(actor);
      return [...out.filter((e) => contestKey(e.who) !== me), ...out.filter((e) => contestKey(e.who) === me)];
    }
    var CARD_MOVE_MAX = 40;
    function cardMove(g, side) {
      const plan = storyAction(side?.action);
      if (plan.length <= CARD_MOVE_MAX) return { text: plan, hint: "" };
      const k = contestKey(side.actor);
      const used = (g?.records || []).find((r) => r.kind === "skill" && r.status === "applied" && contestKey(r.target) === k);
      return used ? { text: used.name, hint: plan } : { text: plan, hint: "" };
    }
    function roundCards(round) {
      const groups = (round?.groups || []).map((g) => {
        const first = g.sides?.[0] || {};
        const line = g.lines?.[0] || {};
        const move = cardMove(g, first);
        const against = g.sides?.[1]?.action ? cardMove(g, g.sides[1]) : { text: "", hint: "" };
        const card = {
          who: first.actor || "",
          move: move.text,
          moveHint: [move.hint, against.hint && `${g.sides[1].actor}: ${against.hint}`].filter(Boolean).join("\n"),
          target: line.versus || "",
          against: against.text,
          story: (g.lines || []).map((l) => l.text).filter(Boolean).join(" "),
          effects: cardEffects(g, first.actor),
          tags: [...g.notes || []]
        };
        if (g.status === "interrupted") return { ...card, result: "Interrupted", tone: "none", meaning: "They were taken out before they could act." };
        const o = g.outcome || {};
        if (o.rerolledFrom) card.tags.unshift(`First try: ${o.rerolledFrom.name}${o.rerolledFrom.plain ? ` (${o.rerolledFrom.plain})` : ""}`);
        return { ...card, result: o.name || "", tone: CARD_TONES[o.key] || "none", meaning: CARD_MEANINGS[o.key] || "", roll: o.plain || plainRoll(o), math: outcomeDetail(o, false), face: Number.isFinite(o.face) ? o.face : null };
      });
      const order = [];
      for (const c of groups) if (c.who && !order.includes(c.who)) order.push(c.who);
      return { order, notes: [...round?.notes || []], events: [...round?.events || []], groups };
    }
    function quickReplyText(cards, roundNo, over = false) {
      const parts = [`[Quick battle, round ${roundNo}]`];
      for (const c of cards?.groups || []) {
        const head = `${c.who}${c.move ? `: ${c.move}` : ""}${c.target ? ` → ${c.target}` : ""}${c.result ? ` (${c.result})` : ""}`;
        const fx = (c.effects || []).map((e) => `${e.who} ${e.items.map((i) => i.text).join(", ")}`).join("; ");
        parts.push([head, c.story, fx].filter(Boolean).join("\n"));
      }
      for (const ev of cards?.events || []) parts.push(ev);
      if (over) parts.push("The fight is over.");
      return parts.join("\n\n");
    }
    function chipRows(round, icon = "") {
      const lead = (round?.notes || []).length ? [{ title: "Round", tier: round.notesLabel || "Turn order", outcome: round.notes.join(" · ") }] : [];
      return [...lead, ...(round?.groups || []).map((g) => {
        const title = g.title || (g.sides || []).map((sd) => sd.actor).join(" vs ");
        const notes = (g.notes || []).length ? ` · ${g.notes.join(" · ")}` : "";
        const tier = g.status === "interrupted" ? "Interrupted" : `${g.outcome.name} (${outcomeDetail(g.outcome, false)})${notes}`;
        const text = (g.lines || []).map((l) => l.text).join(" ");
        const fx = groupEffectShorts(g);
        const row = { title, tier, outcome: fx.length ? `${text} [${fx.join(" · ")}]` : text };
        if (icon && g.status !== "interrupted") row.icon = icon;
        return row;
      })];
    }
    var CONTEST_KEY_LABELS = { crit: "Critical Success", hit: "Success", graze: "Partial Success", miss: "Failure", fumble: "Critical Failure" };
    var CONTEST_KEY_FLIP = { crit: "fumble", hit: "miss", graze: "graze", miss: "hit", fumble: "crit" };
    function callMutators(ctx, hook, ...args) {
      for (const m of [ctx.turn, ...ctx.mutators || [], ctx.dice]) {
        if (typeof m?.[hook] !== "function") continue;
        try {
          m[hook](ctx, ...args);
        } catch (e) {
          if (ctx.log) ctx.log(`mutator ${m.id} ${hook} failed: ${e?.message || e}`);
        }
      }
    }
    function landedAttr(ctx, actor, versus, records) {
      if (!ctx.shape?.landed || !versus) return "";
      const mine = contestSide(ctx, actor);
      if (!mine || contestSide(ctx, versus) === mine) return "";
      const hit = [];
      for (const r of records) {
        if (r.status !== "applied" || r.kind !== "resource" || !(r.applied < 0)) continue;
        if (contestKey(r.by) !== contestKey(actor) || contestSide(ctx, r.target) === mine) continue;
        const what = `${r.target} took ${r.name} damage`;
        if (!hit.includes(what)) hit.push(what);
      }
      return hit.length ? hit.join(", ") : "no damage";
    }
    function groupVersus(ctx, g, records) {
      const first = g.sides?.[0];
      if (g.sides?.[1]?.actor) return g.sides[1].actor;
      if (!first) return "";
      const mine = contestSide(ctx, first.actor);
      const touched = records.find((r) => contestKey(r.by) === contestKey(first.actor) && contestSide(ctx, r.target) && contestSide(ctx, r.target) !== mine);
      if (touched) return touched.target;
      const title = String(g.title || "").toLowerCase();
      const named = (ctx.participants || []).filter((p) => p.side !== mine && title.includes(String(p.name).toLowerCase())).sort((a, b) => String(b.name).length - String(a.name).length)[0];
      return named?.name || "";
    }
    function groupLines(ctx, g, res) {
      const shape = ctx.shape;
      const fellAttr = res.fell.length ? res.fell.map((f) => `${f.name}: ${f.word}`).join(", ") : "";
      const statusAttr = res.records.filter((r) => r.kind === "status" && r.status === "applied" && !r.remove).map((r) => `${r.target}: ${r.name}`).join(", ");
      const lines = [];
      const first = g.sides[0];
      if (res.status === "interrupted" || res.invalid.length) {
        for (const inv of res.invalid) {
          lines.push({ actor: inv.actor, action: inv.action, versus: "", result: "Interrupted", text: shape.interruptedLine(inv.actor, inv.action, inv.mode), fell: "", status: "" });
        }
        if (res.status !== "interrupted") {
          g.sides.forEach((sd, i) => {
            if (res.invalid.some((x) => contestKey(x.actor) === contestKey(sd.actor))) return;
            const key22 = i === 0 ? res.outcome.key : CONTEST_KEY_FLIP[res.outcome.key];
            const versus2 = g.sides.find((o) => o !== sd)?.actor || "";
            lines.push({ actor: sd.actor, action: sd.action, versus: versus2, result: CONTEST_KEY_LABELS[key22] || res.outcome.name, text: shape.resultLine(sd.actor, sd.action, key22, versus2), landed: landedAttr(ctx, sd.actor, versus2, res.records), fell: fellAttr, status: statusAttr });
          });
        }
        return lines;
      }
      const tier = g.tiers[res.outcome.tierIndex] || {};
      const versus = groupVersus(ctx, g, res.records);
      lines.push({
        actor: first.actor,
        action: first.action,
        versus,
        result: res.outcome.name,
        text: tier.outcome || shape.resultLine(first.actor, first.action, res.outcome.key, versus),
        landed: landedAttr(ctx, first.actor, versus, res.records),
        fell: fellAttr,
        status: statusAttr
      });
      return lines;
    }
    var CONTEST_FELL_WORDS = { dead: "dead", ko: "knocked out", down: "down", fled: "fled", yielded: "yielded", out: "out" };
    function* askSteps(roll) {
      while (roll.asks.length) {
        const q = roll.asks.shift();
        const pick2 = yield { ask: q };
        const ok = (q.choices || []).some((c) => c.id === pick2) ? pick2 : q.auto;
        if (typeof q.apply === "function") q.apply(ok);
      }
    }
    function rollOutcome(ctx, g, roll) {
      const o = ctx.dice.resolve(ctx, g, roll);
      if (o && !o.plain) o.plain = plainRoll(o);
      return o;
    }
    function* resolveGroupSteps(ctx, g, index) {
      const sides = Array.isArray(g.sides) ? g.sides : [];
      const invalid = [];
      for (const sd of sides) {
        const mode = outStateOf(ctx, sd.actor);
        if (mode) invalid.push({ actor: sd.actor, action: sd.action, mode });
      }
      const res = { index, title: g.title, sides, status: "resolved", outcome: null, invalid, records: [], dropped: [], fell: [], lines: [], notes: [] };
      if (!sides.length || invalid.length === sides.length) {
        res.status = "interrupted";
        res.lines = groupLines(ctx, g, res);
        return res;
      }
      const roll = { bonus: 0, adv: 0, notes: res.notes, reroll: false, rerolled: false, asks: [] };
      callMutators(ctx, "beforeRoll", g, roll);
      yield* askSteps(roll);
      res.outcome = rollOutcome(ctx, g, roll);
      callMutators(ctx, "afterRoll", g, res.outcome, roll);
      yield* askSteps(roll);
      if (roll.reroll && !roll.rerolled) {
        roll.reroll = false;
        roll.rerolled = true;
        const first = res.outcome;
        res.outcome = rollOutcome(ctx, g, roll);
        res.outcome.rerolledFrom = { name: first.name, key: first.key, detail: first.detail || "", plain: first.plain || "" };
        callMutators(ctx, "afterRoll", g, res.outcome, roll);
        roll.asks.length = 0;
      }
      let effects = ctx.consequence.effects(ctx, g, res.outcome) || [];
      for (const e of effects) if (!e.by) e.by = sides[0].actor;
      callMutators(ctx, "beforeApply", g, res.outcome, effects, res.notes);
      const invalidKeys = new Set(invalid.map((x) => contestKey(x.actor)));
      res.dropped = effects.filter((e) => invalidKeys.has(contestKey(e.by)));
      effects = effects.filter((e) => !invalidKeys.has(contestKey(e.by)));
      const outBefore = Object.fromEntries(Object.entries(ctx.out || {}).map(([k, o]) => [k, o.mode]));
      for (const e of effects) res.records.push(applyEffect(ctx, e));
      applyLethality(ctx, res.records);
      for (const [key22, o] of Object.entries(ctx.out || {})) {
        if (outBefore[key22] === o.mode) continue;
        res.fell.push({ name: o.name, side: o.side, mode: o.mode, word: CONTEST_FELL_WORDS[o.mode] || o.mode });
      }
      callMutators(ctx, "afterAction", g, res);
      res.lines = groupLines(ctx, g, res);
      return res;
    }
    function followOrder(ctx, list, order) {
      const follows = ctx.follows || {};
      if (!Object.keys(follows).length) return order;
      const key22 = (n) => contestKey(n);
      const want = {};
      for (const [a, b] of Object.entries(follows)) want[key22(a)] = key22(b);
      const out = [...order];
      for (const i of order) {
        const actor = list[i]?.sides?.[0]?.actor;
        const lead = want[key22(actor)];
        if (!lead) continue;
        const at = out.indexOf(i);
        const leadAt = out.findIndex((j) => (list[j]?.sides || []).some((sd) => key22(sd.actor) === lead));
        if (leadAt < 0 || leadAt < at) continue;
        const leadName = list[out[leadAt]].sides.find((sd) => key22(sd.actor) === lead).actor;
        out.splice(at, 1);
        out.splice(leadAt, 0, i);
        ctx.notes.push(`${actor} waits for ${leadName} (follows up their move)`);
      }
      return out;
    }
    function* roundSteps(ctx, groups) {
      ctx.out = ctx.out || {};
      ctx.notes = ctx.notes || [];
      const list = Array.isArray(groups) ? groups : [];
      callMutators(ctx, "roundStart", list);
      const order = followOrder(ctx, list, ctx.turn.queue(ctx, list));
      const results = [];
      for (const i of order) {
        const res = yield* resolveGroupSteps(ctx, list[i], i);
        results.push(res);
        yield { group: res };
      }
      callMutators(ctx, "roundEnd", results);
      const attrs = {};
      const events = [];
      for (const src of [ctx.shape, ctx.turn, ...ctx.mutators || []]) {
        try {
          if (typeof src?.storyAttrs === "function") Object.assign(attrs, src.storyAttrs(ctx) || {});
          if (typeof src?.storyEvents === "function") events.push(...src.storyEvents(ctx) || []);
        } catch (e) {
          if (ctx.log) ctx.log(`${src.id} story hooks failed: ${e?.message || e}`);
        }
      }
      return {
        order,
        groups: results,
        standing: ctx.shape.standing(ctx),
        over: !!ctx.shape.isOver(ctx),
        out: ctx.out,
        notes: ctx.notes,
        notesLabel: ctx.shape?.notesLabel || "",
        attrs,
        events
      };
    }
    async function runRoundAsync(ctx, groups, { ask, onGroup } = {}) {
      const steps = roundSteps(ctx, groups);
      let s = steps.next();
      while (!s.done) {
        let answer;
        if (s.value?.ask) {
          answer = s.value.ask.auto;
          if (typeof ask === "function") {
            try {
              answer = await ask(s.value.ask);
            } catch (e) {
              if (ctx.log) ctx.log(`ask failed: ${e?.message || e}`);
            }
          }
        } else if (s.value?.group && typeof onGroup === "function") {
          try {
            await onGroup(s.value.group);
          } catch (e) {
            if (ctx.log) ctx.log(`group playback failed: ${e?.message || e}`);
          }
        }
        s = steps.next(answer);
      }
      return s.value;
    }
    init_context();
    init_context();
    var MAX_CONTEXT_MESSAGES6 = 8;
    function stakesLine(stakes, shape) {
      if (shape?.lethal === false) {
        return stakes ? `The stakes resource of this contest is "${stakes}" (or the sheet's equivalent): effort drains it, and an empty tank hampers an actor, but reaching its minimum does NOT take anyone out.` : "This contest has no stakes resource: nobody is hurt or knocked out by it.";
      }
      return `The stakes resource of this contest is "${stakes}" (or the sheet's equivalent): an actor whose ${stakes} reaches its minimum is out of the fight.`;
    }
    function systemPrompt2(stakes, dice, shape = null, { rules: rules2 = [], hasState = false, opts = {} } = {}) {
      const ask = dice?.oracle || diceOracle.oracle;
      const read2 = (v) => typeof v === "function" ? v(opts) : v;
      const shapeRules = Array.isArray(shape?.oracleRules) && shape.oracleRules.length ? ["", ...shape.oracleRules] : [];
      const extraRules = rules2.length ? ["", ...rules2] : [];
      return [
        "You are the ORACLE of a tabletop-style roleplay game system: you adjudicate one round of a contest. You turn both sides' declared actions into opposed groups, judge each group's odds from the sheets, and write exactly what each tier DOES as structured effects. The game engine then rolls each group in turn order and applies your effects to the sheets — your effects ARE the results, so they must be exact. REALISM FIRST: odds are EARNED from the sheets, never generous by default.",
        "",
        "WHAT YOU RECEIVE:",
        "- <scene_context>: the last few messages — PAST context only, already tracked (specific note inside the block). The round you adjudicate is defined ENTIRELY by <party_actions>/<enemy_actions>.",
        "- <party_actions> / <enemy_actions>: what each side does this round, with initiative speeds.",
        `- <sheets>: resources (current values!), attributes, skills (damage terms, costs, cooldown markers), passives, statuses and items of EVERY actor in the round. ${stakesLine(stakes, shape)}`,
        ...shapeRules.length || hasState ? ["- <contest_state>: the contest's tracks and standings; actors marked untracked have no sheet — judge them from the scene."] : [],
        ...shapeRules,
        ...extraRules,
        "",
        ...read2(ask.rules),
        "",
        "OUTPUT FORMAT — ONLY XML, no markdown fences, no prose:",
        "<clashes>",
        ...ask.example(stakes || "Health"),
        "</clashes>",
        "",
        "GROUPING RULES:",
        "- Pair each party action with the enemy action that opposes or targets it; one enemy action opposes at most one party action. An action with no opponent becomes a SINGLE-SIDED group (one <side>).",
        "- Independent actions stay separate: never force unrelated actions into one group. Every declared action appears in exactly one group.",
        read2(ask.tierRule),
        "",
        "OUTCOME LINES:",
        '- One short third-person sentence per tier naming every actor (never "you"/"I"), stating what happens IN THIS GROUP ONLY — never what other groups do, never a later action or reaction. No hedging ("may", "tries to"): the tier IS the result.',
        "- Plausible against the sheets: weigh the attacker's damage term against the target's CURRENT stakes value. A full-health target does not die to a normal hit; a near-death target can drop to a solid one.",
        "",
        "EFFECTS — every tier lists, as <effect/> tags inside the tier, EVERYTHING that tier changes on the sheets, for both sides of the group:",
        `- resource: <effect by="Actor" target="Name" resource="Exact resource name" delta="-(expr)"/>. Damage = the attacker's sheet damage term plus its stated stat scaling as ONE arithmetic/dice expression (the engine rolls dice with true RNG — never pre-roll). Generic moves with no sheet term follow NO SHEET BASIS (see the numeric guidelines). Healing is a positive delta. value="N" sets an absolute value.`,
        "- costs: an attempted skill's cost (mana, stamina, ammo...) is paid in EVERY tier where the skill is attempted, unless its sheet says otherwise — as a resource effect on the actor itself.",
        '- skill: <effect by="Actor" target="Actor" skill="Exact skill name"/> in every tier where a tracked skill is used (the engine starts its cooldown).',
        '- status: <effect by="Actor" target="Name" status="Dazed" modifiers="Aim -2" turns="1"/>; remove="true" clears one.',
        '- item: <effect by="Actor" target="Actor" item="Exact item name" qty="-1"/> for consumed ammo/potions (positive qty = gained).',
        '- state: <effect by="Actor" target="Name" state="dead|ko|fled|yielded"/> only when the tier itself decides it (a lethal crit per the lethality rules, a successful escape, a surrender). When a stakes resource simply reaches its minimum the engine knocks out party members and takes enemies down on its own — no state tag needed.',
        "- Names EXACTLY as on the sheets. Effects only for this round's actions: no looting, no healing after the fight, no mood changes. A tier where nothing changes (a clean dodge, a passive that negates the hit) simply carries no effect for it.",
        "- Sheet specifics always apply: passives that negate, reduce or amplify damage, conditional bonuses, resistances, armor — reflect them in the deltas you write.",
        valueGuidelines()
      ].join("\n");
    }
    function collectContext6(partyActions, enemyActions, stateLines = [], untracked = [], bystanders = []) {
      const history = recentMessages(MAX_CONTEXT_MESSAGES6).map((m) => `${m.is_user ? playerLabel() : charLabel(m.name)}: ${String(m.mes ?? "")}`);
      const d = stateManager.getData();
      const actionXml = (a) => `<action actor="${escAttr2(a.actor)}" speed="${Math.max(0, Math.trunc(Number(a.speed) || 0))}">${escAttr2(a.action)}</action>`;
      const names = new Set([...partyActions, ...enemyActions].map((a) => String(a.actor).toLowerCase()));
      for (const n of bystanders) names.add(String(n).toLowerCase());
      const sheets = [
        ...(d.characters || []).filter((c) => names.has(String(c.name).toLowerCase())).map((c) => sheetXml(c, { tag: "actor", attrs: { side: "party" } })),
        ...(d.enemies || []).filter((e) => names.has(String(e.name).toLowerCase())).map((e) => sheetXml(e, { tag: "actor", attrs: { side: "enemy" } })),
        ...untracked.filter((n) => names.has(String(n).toLowerCase())).map((n) => `<actor side="enemy" name="${escAttr2(n)}" untracked="true"/>`)
      ];
      return [
        "<oracle_context>",
        sceneContextBlock(history),
        ...stateLines.length ? ["<contest_state>", ...stateLines, "</contest_state>"] : [],
        "<party_actions>",
        ...partyActions.map(actionXml),
        "</party_actions>",
        "<enemy_actions>",
        ...enemyActions.map(actionXml),
        "</enemy_actions>",
        "<sheets>",
        ...sheets,
        "</sheets>",
        "</oracle_context>",
        "Reminder: deliver the groups inside <clashes>...</clashes>, every tier with its <effect/> tags — that block is what the system reads."
      ].join("\n");
    }
    async function adjudicateRound({ kind = "clash", playerAction = "", partyActions = [], enemyActions = [], stakes = "Health", dice = null, shape = null, stateLines = [], untracked = [], bystanders = [], rules: rules2 = [], opts = {}, onStream = null } = {}) {
      const s = gmSettings();
      if (!partyActions.length && !enemyActions.length) return null;
      try {
        const st = getContext();
        let systemContent = systemPrompt2(stakes, dice, shape, { rules: rules2, hasState: stateLines.length > 0, opts });
        const brief = scenarioBriefBlock();
        if (brief) systemContent += `

${brief}`;
        if (s.deep_context_engines) {
          const deep = await buildDeepContext(String(playerAction || ""));
          if (deep) systemContent += `

<deep_context>
${deep}
</deep_context>`;
        }
        const custom = String(s.custom_instructions?.pre || "").trim();
        if (custom) {
          let rendered2 = custom;
          try {
            const charName = st.characters?.[st.characterId]?.name;
            rendered2 = substituteParams(rendered2, { name2Override: charName });
          } catch (e) {
            console.warn("[Game Manager] custom instruction macro substitution failed:", e);
          }
          systemContent += `

<custom>
${rendered2}
</custom>`;
        }
        const messages = [
          { role: "system", content: systemContent },
          { role: "user", content: collectContext6(partyActions, enemyActions, stateLines, untracked, bystanders) }
        ];
        let streamed = "";
        const reply = await generateFor(kind + "Oracle", messages, {
          stream: !!onStream,
          onChunk: (partial) => {
            streamed = partial;
            if (onStream) onStream(parseOracleGroups(partial));
          }
        });
        const groups = sanitizeOracleGroups(parseOracleGroups(reply || streamed));
        if (!groups.length) {
          logDebug("oracle: no usable groups in reply — degrading to generic tiers");
          return null;
        }
        logDebug(`oracle: ${groups.length} group(s), ${groups.reduce((n, g) => n + g.tiers.reduce((k, t) => k + t.effects.length, 0), 0)} effect(s)`);
        return groups;
      } catch (e) {
        console.error("[Game Manager] oracle pass failed:", e);
        return null;
      }
    }
    var BRAIN_HINTS = [
      ["healer", /\b(heal\w*|priest\w*|cleric|shaman|medic|druid|mend\w*)\b/i],
      ["caster", /\b(mage|wizard|witch|sorcer\w*|warlock|caster|necromancer|spell\w*)\b/i],
      ["coward", /\b(coward\w*|thief|cutpurse|rat|scaveng\w*|craven)\b/i],
      ["berserker", /\b(berserk\w*|rag\w*|frenz\w*|feral|beast|wolf|wolves)\b/i],
      ["skirmisher", /\b(archer|bow|scout|rogue|assassin|skirmish\w*|hunter|sniper)\b/i],
      ["guardian", /\b(guard\w*|knight|shield\w*|sentinel|protector|paladin)\b/i]
    ];
    var BRAIN_IDS = ["brute", "berserker", "skirmisher", "guardian", "healer", "coward", "caster"];
    function brainOf(sheet) {
      const own = String(sheet?.brain || "").toLowerCase();
      if (BRAIN_IDS.includes(own)) return own;
      const text = [
        sheet?.name,
        ...(sheet?.traits || []).map((t) => `${t.name} ${t.value ?? ""}`),
        ...(sheet?.passives || []).map((p) => p.name),
        ...(sheet?.skills || []).map((s) => s.name)
      ].join(" ");
      for (const [id, re] of BRAIN_HINTS) if (re.test(text)) return id;
      return "brute";
    }
    function brainReady(skill) {
      return !(Number(skill?.cooldown_left) > 0);
    }
    function brainSkill(sheet, re) {
      return (sheet?.skills || []).find((s) => brainReady(s) && (!re || re.test(String(s.name))));
    }
    function brainPick(list, ratio, weakest) {
      let best = null, bestR = 0;
      for (const s of list) {
        const r = ratio(s) ?? 1;
        if (!best || (weakest ? r < bestR : r > bestR)) {
          best = s;
          bestR = r;
        }
      }
      return best;
    }
    var BRAIN_HEAL_RE = /heal|mend|cure|restor|regen/i;
    function brainAction(enemy, enemies, party, ratio) {
      const brain = brainOf(enemy);
      const own = ratio(enemy) ?? 1;
      const strong = brainPick(party, ratio, false);
      const weak = brainPick(party, ratio, true);
      const act = (title, text, target) => ({ enemy: enemy.name, speed: 0, title, text, target: target?.name || "" });
      if (!strong) return act("Hold", `${enemy.name} holds its ground.`, null);
      switch (brain) {
        case "berserker":
          return own < 0.5 ? act("Frenzied attack", `${enemy.name} throws itself at ${weak.name} with reckless fury.`, weak) : act("All-out attack", `${enemy.name} goes all-out on ${weak.name}.`, weak);
        case "skirmisher":
          return act("Hit and run", `${enemy.name} strikes at ${weak.name} and slips back out of reach.`, weak);
        case "guardian": {
          const hurt = enemies.filter((e) => e !== enemy && (ratio(e) ?? 1) < 0.5);
          if (hurt.length) {
            const ward = brainPick(hurt, ratio, true);
            return act(`Guard ${ward.name}`, `${enemy.name} steps in front of ${ward.name} to shield it.`, ward);
          }
          return act("Attack", `${enemy.name} presses ${strong.name}.`, strong);
        }
        case "healer": {
          const hurt = enemies.filter((e) => (ratio(e) ?? 1) < 0.5);
          if (hurt.length) {
            const ward = brainPick(hurt, ratio, true);
            const skill = brainSkill(enemy, BRAIN_HEAL_RE);
            return act(skill ? skill.name : "Heal", `${enemy.name} tends to ${ward === enemy ? "its own wounds" : ward.name}${skill ? ` with ${skill.name}` : ""}.`, ward);
          }
          return act("Attack", `${enemy.name} lashes out at ${weak.name}.`, weak);
        }
        case "coward":
          if (own < 0.3) return act("Flee", `${enemy.name} turns and tries to escape.`, null);
          return act("Cheap shot", `${enemy.name} goes for ${weak.name} while they are distracted.`, weak);
        case "caster": {
          const skill = brainSkill(enemy, null);
          if (skill && !BRAIN_HEAL_RE.test(String(skill.name))) return act(skill.name, `${enemy.name} uses ${skill.name} on ${strong.name}.`, strong);
          return act("Attack", `${enemy.name} attacks ${strong.name}.`, strong);
        }
        default:
          return act("Heavy attack", `${enemy.name} attacks ${strong.name} head-on.`, strong);
      }
    }
    var RACE_BRAIN_IDS = ["front-runner", "stalker", "closer", "pacer"];
    var SCORES_BRAIN_IDS = ["safe", "showy", "erratic"];
    function rivalBrainOf(kind, rival) {
      const ids = kind === "race" ? RACE_BRAIN_IDS : SCORES_BRAIN_IDS;
      const own = String(rival?.sheet?.brain || "").toLowerCase();
      if (ids.includes(own)) return own;
      let h = 0;
      for (const ch of String(rival?.name || "")) h = h * 31 + ch.charCodeAt(0) >>> 0;
      return ids[h % ids.length];
    }
    function rivalBrainAction(kind, rival, info) {
      const brain = rivalBrainOf(kind, rival);
      const name = rival.name;
      const act = (title, text) => ({ enemy: name, speed: 0, title, text });
      if (kind === "race") {
        const phase = info?.phase || "start";
        const ahead = info?.ahead ? info.ahead(name) : null;
        const final = phase === "final stretch";
        switch (brain) {
          case "front-runner":
            return ahead ? act("Take the lead", `${name} pushes hard to get past ${ahead}.`) : act(final ? "Hold the lead" : "Push the pace", `${name} keeps the pace high at the front.`);
          case "stalker":
            if (final && ahead) return act(`Overtake ${ahead}`, `${name} swings out to pass ${ahead}.`);
            return act(ahead ? `Track ${ahead}` : "Hold position", `${name} sits just behind ${ahead || "the field"}, saving energy.`);
          case "closer":
            return final ? act("Spurt", `${name} unleashes an all-out spurt for the line.`) : act("Conserve", `${name} hangs back and conserves stamina.`);
          default:
            return final ? act("Push the pace", `${name} lifts the pace for the finish.`) : act("Steady pace", `${name} holds an even, steady rhythm.`);
        }
      }
      const showy = brain === "showy" || brain === "erratic" && (Number(info?.round) || 0) % 2 === 1;
      return showy ? act("Showpiece", `${name} gambles on a bold, flashy showpiece.`) : act("Safe performance", `${name} sticks to a clean, safe performance.`);
    }
    function rivalBrainActions(kind, rivals, info, max = 6) {
      const list = (rivals || []).slice(0, Math.max(1, Math.trunc(Number(max) || 6)));
      return list.map((r) => rivalBrainAction(kind, r, info));
    }
    function brainActions(enemies, party, ratio, max = 6) {
      const list = (enemies || []).slice(0, Math.max(1, Math.trunc(Number(max) || 6)));
      return list.map((e) => brainAction(e, enemies || [], party || [], ratio));
    }
    var HUD_LOG_ROUNDS = 6;
    function hudPushLog(log, roundNo, rows, cards = null) {
      const list = Array.isArray(log) ? log.slice() : [];
      const entry = { round: roundNo, rows: (rows || []).map((r) => ({ title: String(r.title || ""), tier: String(r.tier || ""), outcome: String(r.outcome || "") })) };
      if (cards) entry.cards = cards;
      list.push(entry);
      return list.slice(-HUD_LOG_ROUNDS);
    }
    init_context();
    init_context();
    var MAX_CONTEXT_MESSAGES7 = 8;
    function oppositionPrompt(shape) {
      return [
        `You are the OPPOSITION AI of a tabletop-style roleplay game system: you decide what the RIVALS do in one round of a ${String(shape?.label || "contest").toLowerCase()}.`,
        "",
        "WHAT YOU RECEIVE:",
        "- <scene_context>: the last few messages — the PREVIOUS turn(s), already played out and tracked. Decide what the rivals do NEXT.",
        "- <contest_state>: the current standings with numbers (for you only).",
        "- <rivals>: every rival; tracked ones carry their sheet, untracked ones only a name — judge those from the scene.",
        "- <party_summary>: the player's side. You do NOT see the player's current action: decide WITHOUT knowing it.",
        "",
        "YOUR OBJECTIVE:",
        String(shape?.opposition || "Every rival picks ONE action for this round."),
        "A rival may also do nothing special when the scene justifies it. Never invent rivals that are not listed.",
        "",
        "OUTPUT FORMAT — ONLY XML, no markdown fences, no prose:",
        "<enemy_actions>",
        '<action enemy="<rival name>" speed="<initiative, 0 if unknown>" title="<short action title>"><intent line under 20 words></action>',
        "</enemy_actions>"
      ].join("\n");
    }
    function oppositionContext(shape, rivals, stateLines, maxActions) {
      const history = recentMessages(MAX_CONTEXT_MESSAGES7).map((m) => `${m.is_user ? playerLabel() : charLabel(m.name)}: ${String(m.mes ?? "")}`);
      const d = stateManager.getData();
      const rivalXml = (r) => r.sheet && !r.sheet.pseudo ? sheetXml(r.sheet, { tag: "rival" }) : `<rival name="${escAttr2(r.name)}" untracked="true"/>`;
      const partyXml = (c) => sheetXml(c, { tag: "char", attrs: c.state?.mode ? { state: c.state.mode } : {}, sections: ["resources", "statuses"], descriptions: false });
      return [
        "<opposition_context>",
        sceneContextBlock(history),
        "<contest_state>",
        ...stateLines,
        "</contest_state>",
        "<rivals>",
        ...rivals.map(rivalXml),
        "</rivals>",
        "<party_summary>",
        ...(d.characters || []).filter((c) => c.state?.mode !== "dead").map(partyXml),
        "</party_summary>",
        "</opposition_context>",
        `Decide the rivals' actions for this round (at most ${maxActions} <action> entries).`,
        "Reminder: deliver the actions inside <enemy_actions>...</enemy_actions> — that block is what the system reads."
      ].join("\n");
    }
    async function runOpposition({ kind, shape, rivals = [], stateLines = [], maxActions = 6 } = {}) {
      const s = gmSettings();
      if (!rivals.length) return [];
      try {
        const st = getContext();
        let systemContent = oppositionPrompt(shape);
        const brief = scenarioBriefBlock();
        if (brief) systemContent += `

${brief}`;
        const custom = String(s.custom_instructions?.pre || "").trim();
        if (custom) {
          let rendered2 = custom;
          try {
            const charName = st.characters?.[st.characterId]?.name;
            rendered2 = substituteParams(rendered2, { name2Override: charName });
          } catch (e) {
            console.warn("[Game Manager] custom instruction macro substitution failed:", e);
          }
          systemContent += `

<custom>
${rendered2}
</custom>`;
        }
        const reply = await generateFor(kind + "Opposition", [
          { role: "system", content: systemContent },
          { role: "user", content: oppositionContext(shape, rivals, stateLines, maxActions) }
        ]);
        const actions = parseEnemyActions(reply || "");
        if (actions === null) {
          logDebug("opposition: no usable actions in reply — scripted styles");
          return null;
        }
        logDebug(`opposition: ${actions.length} rival action(s)`);
        return actions.slice(0, maxActions);
      } catch (e) {
        console.error("[Game Manager] opposition pass failed:", e);
        return null;
      }
    }
    function contestRuleset(kind = "clash") {
      const s = gmSettings();
      const rs = resolveRuleset(getContestRulesets(), kind, s.contest_preset);
      if (s.combat_legacy && kind === "clash") return { ...rs, legacy: true, preset: "legacy" };
      return rs;
    }
    function stakesNameOf(ruleset) {
      const own = String(ruleset?.opts?.stakes || "").trim();
      if (own) return own;
      const def = ruleset?.shape?.stakesDefault;
      return def === void 0 ? "Health" : String(def);
    }
    function contestState() {
      const d = stateManager.getData();
      const c = d.contest && typeof d.contest === "object" ? d.contest : {};
      d.contest = {
        active: !!c.active,
        kind: String(c.kind || "clash"),
        round: Math.max(0, Math.trunc(Number(c.round) || 0)),
        party: Array.isArray(c.party) ? c.party.map(String) : [],
        out: c.out && typeof c.out === "object" ? c.out : {},
        tracks: c.tracks && typeof c.tracks === "object" ? c.tracks : {},
        // turn.initiative: name key -> initiative total, rolled once.
        initiative: c.initiative && typeof c.initiative === "object" ? c.initiative : {},
        // Mutator meters (momentum...).
        meters: c.meters && typeof c.meters === "object" ? c.meters : {},
        // HUD round log (core/contest/hud.js): the last rounds' result rows.
        log: Array.isArray(c.log) ? c.log : [],
        // Races / scored contests: the rivals' names (tracked enemies or
        // untracked runners the pre-pass named).
        rivals: Array.isArray(c.rivals) ? c.rivals.map(String) : [],
        // Fights: enemies taken out in earlier rounds (archived), for the
        // story's standing: [{ name, mode }].
        fallen: Array.isArray(c.fallen) ? c.fallen.filter((f) => f && f.name) : []
      };
      return d.contest;
    }
    function emptyContest(kind, active, round = 0) {
      return { active, kind, round, party: [], out: {}, tracks: {}, initiative: {}, meters: {}, log: [], rivals: [], fallen: [] };
    }
    function startContest(kind) {
      const d = stateManager.getData();
      d.contest = emptyContest(kind, true);
      return d.contest;
    }
    function findSheet(name) {
      const d = stateManager.getData();
      const char = stateManager.getCharacter(name) || matchName(d.characters || [], name);
      if (char) return { sheet: char, side: "party" };
      const enemy = stateManager.getEnemy(name) || matchName(d.enemies || [], name);
      if (enemy) return { sheet: enemy, side: "enemy" };
      const key22 = contestKey(name);
      const rival = (d.contest?.active ? d.contest.rivals || [] : []).find((n) => contestKey(n) === key22);
      if (rival) return { sheet: { id: null, name: rival, pseudo: true, resources: [], attributes: [], skills: [], statuses: [], inventory: [] }, side: "enemy" };
      return null;
    }
    function buildOps() {
      const real = (fn) => (sheet, ...args) => sheet?.pseudo ? false : fn(sheet, ...args);
      return {
        sheet: findSheet,
        match: matchName,
        max: (sheet, entry) => resolveResourceMax(sheet, entry),
        useSkill: real((sheet, name) => stateManager.useSkill(sheet.id, name)),
        addItem: real((sheet, name, qty) => stateManager.addItem(sheet.id, { name, qty })),
        removeItem: real((sheet, name, qty) => stateManager.removeItem(sheet.id, name, qty)),
        setStatus: real((sheet, fields) => stateManager.updateStatus(sheet.id, fields)),
        clearStatus: real((sheet, name) => stateManager.removeStatusByName(sheet.id, name)),
        priorState: (sheet) => sheet?.state?.mode || null,
        evalMath: resolveNumericExpr
      };
    }
    function cleanText(v) {
      return String(v ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    }
    function playerActorName() {
      for (const n of playerNames()) {
        const c = stateManager.getCharacter(n);
        if (c) return c.name;
      }
      return playerLabel();
    }
    var SPEED_ATTR_RE2 = /dex|agi|reflex|quickness|initiative|haste|speed/i;
    function speedHintOf2(name) {
      const sheet = findSheet(name)?.sheet;
      const attr = (sheet?.attributes || []).find((a) => SPEED_ATTR_RE2.test(String(a.name)));
      return attr ? Math.max(0, Math.trunc(Number(attr.value) || 0)) : 0;
    }
    function buildPartyActions2(action, plan, contest) {
      const player = playerActorName();
      const said = cleanText(action);
      const quick = cleanText(plan?.quickAction);
      const declared = quick && said.toLowerCase() !== quick.toLowerCase() ? [quick, said].filter(Boolean).join(" — ") : said || quick;
      const out = [{
        who: "party",
        actor: player,
        speed: Number(plan?.combat?.speed) || speedHintOf2(player),
        action: declared.slice(0, 140) || "Hold position"
      }];
      const seen = /* @__PURE__ */ new Set([contestKey(player)]);
      for (const a of plan?.acts || []) {
        const char = stateManager.getCharacter(a.actor) || matchName(stateManager.getData().characters || [], a.actor);
        if (!char || char.state || contest.out[contestKey(char.name)]) continue;
        const key22 = contestKey(char.name);
        if (seen.has(key22)) continue;
        seen.add(key22);
        const title = cleanText(a.title);
        const text = cleanText(a.text);
        out.push({
          who: "party",
          actor: char.name,
          speed: a.speed || speedHintOf2(char.name),
          action: [title, text !== title ? text : ""].filter(Boolean).join(" — ").slice(0, 140) || "Act"
        });
      }
      const names = out.map((p) => p.actor);
      for (const p of out) {
        const a = (plan?.acts || []).find((x) => contestKey(x.actor) === contestKey(p.actor));
        const after = a ? followTargetOf(a, p.actor, names) : "";
        if (after) p.after = after;
      }
      return out;
    }
    var FOLLOW_RE = /\b(?:follow(?:s|ing)?(?:\s+up)?(?:\s+on)?|after|finish(?:es|ing)?\s+off)\s+(.+)/i;
    function followTargetOf(act, self, names) {
      const others = names.filter((n) => contestKey(n) !== contestKey(self));
      if (act.after) return matchName(others.map((n) => ({ name: n })), act.after)?.name || "";
      const m = FOLLOW_RE.exec(`${act.title || ""} ${act.text || ""}`);
      if (!m) return "";
      const rest = m[1].toLowerCase();
      return others.find((n) => rest.startsWith(n.toLowerCase())) || "";
    }
    function stakesRatio(stakesName) {
      return (sheet) => {
        const entry = matchName(sheet?.resources || [], stakesName);
        if (!entry) return null;
        const max = resolveResourceMax(sheet, entry);
        const min = Number.isFinite(+entry.min) ? +entry.min : 0;
        if (!Number.isFinite(max) || max <= min) return null;
        return Math.max(0, Math.min(1, ((Number(entry.value) || 0) - min) / (max - min)));
      };
    }
    function brainEnemyRaw(contest, stakes, max) {
      const d = stateManager.getData();
      const enemies = (d.enemies || []).filter((e) => !e.state);
      const party = (d.characters || []).filter((c) => !c.state && !contest.out[contestKey(c.name)]);
      return brainActions(enemies, party, stakesRatio(stakes), max);
    }
    function mergeRivals(contest, names) {
      const d = stateManager.getData();
      const have = new Set(contest.rivals.map(contestKey));
      for (const raw of names || []) {
        const name = cleanText(raw).slice(0, 60);
        if (!name || have.has(contestKey(name))) continue;
        if (stateManager.getCharacter(name) || matchName(d.characters || [], name)) continue;
        const enemy = stateManager.getEnemy(name) || matchName(d.enemies || [], name);
        contest.rivals.push(enemy ? enemy.name : name);
        have.add(contestKey(name));
      }
    }
    function activeRivals(contest) {
      return (contest.rivals || []).filter((n) => !contest.out[contestKey(n)]).map((n) => findSheet(n)).filter((f) => f && f.side === "enemy" && !f.sheet.state).map((f) => ({ name: f.sheet.name, sheet: f.sheet }));
    }
    function contestParticipants(contest, shape, partyActions = []) {
      const d = stateManager.getData();
      const opponents = shape?.rivals ? (contest.rivals || []).map((name) => ({ name, side: "enemy" })) : shape?.id === "shape.clash" ? (d.enemies || []).map((e) => ({ name: e.name, side: "enemy" })) : [];
      return [
        ...partyActions.map((a) => ({ name: a.actor, side: "party" })),
        ...contest.party.map((name) => ({ name, side: "party" })),
        ...opponents
      ].filter((p) => findSheet(p.name));
    }
    function contestStateLines(ctx) {
      const lines = [];
      for (const src of [ctx.shape, ctx.turn, ...ctx.mutators || []]) {
        if (typeof src?.oracleState !== "function") continue;
        try {
          lines.push(...src.oracleState(ctx) || []);
        } catch (e) {
          logDebug(`contest: ${src.id} oracleState failed — ${e?.message || e}`);
        }
      }
      return lines;
    }
    function rivalBrainRaw(kind, rivals, ctx, max) {
      const ahead = (name) => {
        const own = trackValue(ctx.contest, name, "progress");
        let best = null, gap = Infinity;
        for (const p of ctx.participants || []) {
          const g = trackValue(ctx.contest, p.name, "progress") - own;
          if (g > 0 && g < gap) {
            gap = g;
            best = p.name;
          }
        }
        return best;
      };
      return rivalBrainActions(kind, rivals, { phase: kind === "race" ? racePhase(ctx) : "", ahead, round: ctx.contest.round }, max);
    }
    function buildEnemyActions2(raw, fallback) {
      let list = raw;
      if (!Array.isArray(list)) {
        logDebug("contest: opposition unavailable — scripted brains");
        list = fallback();
      }
      return list.map((a) => {
        const title = cleanText(a.title);
        const text = cleanText(a.text);
        return { who: "enemy", actor: a.enemy, speed: a.speed || speedHintOf2(a.enemy), action: [title, text !== title ? text : ""].filter(Boolean).join(" — ").slice(0, 140) || "Attack" };
      });
    }
    function fallbackGroups2(partyActions, enemyActions) {
      return [...partyActions, ...enemyActions].map((a) => ({
        title: `${a.actor}: ${a.action}`.slice(0, 100),
        sides: [{ who: a.who, actor: a.actor, speed: a.speed, action: a.action }],
        tiers: [
          { name: "Critical Failure", chance: 10, outcome: `${a.actor}'s ${a.action} goes badly wrong.`, effects: [] },
          { name: "Failure", chance: 25, outcome: `${a.actor}'s ${a.action} does not work out.`, effects: [] },
          { name: "Success", chance: 50, outcome: `${a.actor}'s ${a.action} works.`, effects: [] },
          { name: "Critical Success", chance: 15, outcome: `${a.actor}'s ${a.action} works better than hoped.`, effects: [] }
        ]
      }));
    }
    function commitOutStates(round, contest, shape) {
      const s = gmSettings();
      const fight = shape?.id === "shape.clash";
      for (const o of Object.values(round.out || {})) {
        const found = findSheet(o.name);
        if (!found) continue;
        if (found.side === "enemy") {
          if (!found.sheet.pseudo && (fight || o.mode === "dead")) {
            stateManager.removeEnemy(found.sheet.id);
            contest.fallen = (contest.fallen || []).filter((f) => contestKey(f.name) !== contestKey(found.sheet.name));
            contest.fallen.push({ name: found.sheet.name, mode: o.mode });
          } else contest.out[contestKey(found.sheet.name)] = o.mode;
          continue;
        }
        if (o.mode === "dead" && s.feature_death !== false) stateManager.setState(found.sheet.id, "dead", o.reason || "fell in combat");
        else if (o.mode === "dead" || o.mode === "ko" || o.mode === "down") stateManager.setState(found.sheet.id, "ko", o.reason || "knocked out in combat");
        else contest.out[contestKey(found.sheet.name)] = o.mode;
      }
    }
    var _lastLedger = { userMsgId: -1, post: "" };
    function contestLedgerFor(aiMsgId) {
      const chat = getContext()?.chat || [];
      for (let i = Math.min(Number(aiMsgId), chat.length - 1); i >= 0; i--) {
        const m = chat[i];
        if (!m?.is_user) continue;
        if (m.gm_contest) return m.gm_contest.degraded ? "" : String(m.gm_contest.post || "");
        return _lastLedger.userMsgId === i ? _lastLedger.post : "";
      }
      return "";
    }
    function replayContestRound(stored, userMsgId) {
      if (!stored?.story) return false;
      queueHigh(stored.story);
      if (Array.isArray(stored.chips) || stored.cards) attachContestToMessage(userMsgId, stored.chips, stored.cards || null, stored.icon || "");
      _lastLedger = { userMsgId: Number(userMsgId), post: stored.degraded ? "" : String(stored.post || "") };
      return true;
    }
    var CONTEST_ASK_MS = 2e4;
    function activeContestKind() {
      const c = stateManager.getData().contest;
      return c?.active ? String(c.kind || "clash") : null;
    }
    function endContest() {
      const c = contestState();
      if (!c.active) return false;
      stateManager.getData().contest = emptyContest(c.kind, false, c.round);
      stateManager.emitChange("contest_end");
      return true;
    }
    async function runContestTurn(action, plan, userMsgId, kind = "clash") {
      const s = gmSettings();
      const d = stateManager.getData();
      const fight = kind === "clash";
      if (fight && !(d.enemies || []).length) {
        logDebug("contest: no tracked enemies — no round");
        return false;
      }
      const ruleset = contestRuleset(kind);
      const shape = ruleset.shape;
      if (!shape) return false;
      let contest = contestState();
      if (!contest.active || contest.kind !== ruleset.kind) contest = startContest(ruleset.kind);
      if (shape.rivals) mergeRivals(contest, plan?.contest?.rivals);
      const bubble = combatBubble.show("Resolving the round...");
      try {
        const partyActions = buildPartyActions2(action, plan, contest);
        bubble.showActions(partyActions);
        const stakes = stakesNameOf(ruleset);
        const seed = newSeed();
        const ctx = {
          rng: makeRng(seed),
          ops: buildOps(),
          shape,
          turn: ruleset.turn,
          dice: ruleset.dice,
          consequence: ruleset.consequence,
          mutators: ruleset.mutators,
          opts: { ...ruleset.opts, stakes },
          contest,
          participants: contestParticipants(contest, shape, partyActions),
          // Actor -> the party member whose move they follow up this round.
          follows: Object.fromEntries(partyActions.filter((p) => p.after).map((p) => [p.actor, p.after])),
          roundNo: contest.round + 1,
          out: {},
          log: (msg) => logDebug(`contest: ${msg}`)
        };
        ctx.stakes = (sheet) => shape.stakes(ctx, sheet);
        const stateLines = contestStateLines(ctx);
        const rules2 = [ruleset.turn, ...ruleset.mutators || []].flatMap((m) => Array.isArray(m?.oracleRules) ? m.oracleRules : []);
        const maxActions = Math.max(1, Number(s.combat_max_enemy_actions) || 6);
        const brains = ruleset.opts?.opposition === "brains";
        const noOpposition = ruleset.turn?.opposition === false;
        const bystanders = !noOpposition ? [] : fight ? (d.enemies || []).filter((e) => !e.state).map((e) => e.name) : shape.opposition ? activeRivals(contest).map((r) => r.name) : [];
        let enemyRaw, fallback;
        if (noOpposition) {
          fallback = () => [];
          enemyRaw = [];
        } else if (fight) {
          const reactive = plan?.combat?.reactive === true;
          fallback = () => brainEnemyRaw(contest, stakes, maxActions);
          enemyRaw = brains ? fallback() : await runEnemyAI({
            maxActions,
            ...reactive ? { playerAction: action } : {}
          });
        } else {
          const rivals = shape.opposition ? activeRivals(contest) : [];
          fallback = () => rivalBrainRaw(kind, rivals, ctx, maxActions);
          enemyRaw = !rivals.length ? [] : brains ? fallback() : await runOpposition({ kind, shape, rivals, stateLines, maxActions });
        }
        const enemyActions = buildEnemyActions2(enemyRaw, fallback);
        bubble.addEnemyActions(enemyActions);
        bubble.update("Adjudicating...");
        const annotate = (gs) => {
          if (typeof ruleset.dice?.annotate === "function") for (const g of gs || []) ruleset.dice.annotate(g, ruleset.opts, resolveNumericExpr);
          return gs;
        };
        let groups = await adjudicateRound({
          kind,
          playerAction: action,
          partyActions,
          enemyActions,
          stakes,
          dice: ruleset.dice,
          shape: fight ? null : shape,
          stateLines,
          rules: rules2,
          opts: ruleset.opts,
          bystanders,
          untracked: (contest.rivals || []).filter((n) => findSheet(n)?.sheet?.pseudo),
          onStream: (partial) => bubble.syncGroups(annotate(partial))
        });
        const degraded = !groups;
        if (!groups) groups = fallbackGroups2(partyActions, enemyActions);
        bubble.syncGroups(annotate(groups));
        captureSnapshot(userMsgId);
        const participants = ctx.participants;
        const die = { icon: ruleset.dice?.icon || "fa-dice", sides: ruleset.dice?.sides || 0 };
        let notesShown = false;
        const onGroup = async (g) => {
          if (!notesShown) {
            notesShown = true;
            bubble.setNotes(ctx.notes);
          }
          const card = roundCards({ groups: [g] }).groups[0];
          if (g.status === "interrupted") {
            bubble.resolveGroup(g.index, { name: "Interrupted", card });
            return;
          }
          bubble.startGroupRoll(g.index, die);
          playRoll(900);
          await visualDelay(900);
          bubble.resolveGroup(g.index, { name: g.outcome.name, face: g.outcome.face, icon: die.icon, card });
          playTierResult(g.outcome.name);
        };
        const askMe = ruleset.opts?.choices !== "auto";
        const round = await runRoundAsync(ctx, groups, { onGroup, ...askMe ? { ask: (q) => bubble.ask(q, CONTEST_ASK_MS) } : {} });
        for (const g of round.groups) {
          for (const r of g.records) if (r.status === "skipped") logDebug(`contest: effect skipped (${r.reason}) — ${r.kind} "${r.name}" on "${r.target}"`);
        }
        commitOutStates(round, contest, shape);
        contest.round += 1;
        const roundNo = contest.round;
        for (const p of participants) {
          if (p.side === "party" && !contest.party.some((n) => contestKey(n) === contestKey(p.name))) contest.party.push(p.name);
        }
        const story = storyBlock(ruleset.shape, round);
        const post = postPassBlock(round, { degraded, roundNo });
        const chips = chipRows(round, ruleset.dice?.icon || "");
        const cards = roundCards(round);
        contest.log = hudPushLog(contest.log, roundNo, chips, cards);
        if (round.over) {
          stateManager.getData().contest = emptyContest(contest.kind, false, roundNo);
        }
        stateManager.emitChange("contest_round");
        storeMessageData(userMsgId, "gm_contest", {
          v: 1,
          kind: ruleset.kind,
          preset: ruleset.preset,
          seed,
          round: roundNo,
          degraded,
          over: round.over,
          groups: groups.map((g) => ({ title: g.title, sides: g.sides, roll: g.roll || null, tiers: g.tiers.map((t) => ({ name: t.name, chance: t.chance, outcome: t.outcome, effects: t.effects })) })),
          results: round.groups.map((g) => ({ index: g.index, status: g.status, outcome: g.outcome, records: g.records, fell: g.fell, lines: g.lines, notes: g.notes })),
          notes: round.notes,
          standing: round.standing,
          story,
          post,
          chips,
          cards,
          icon: die.icon
        });
        _lastLedger = { userMsgId: Number(userMsgId), post: degraded ? "" : post };
        if (story) queueHigh(story);
        bubble.setNotes(round.notes);
        await visualDelay(1200);
        attachContestToMessage(userMsgId, chips, cards, die.icon);
        bubble.done(round.over ? "Contest over." : "Round resolved.");
        logDebug(`contest: round ${roundNo} committed — ${round.groups.length} group(s)${degraded ? " (degraded)" : ""}${round.over ? ", contest over" : ""}`);
        return true;
      } catch (e) {
        console.error("[Game Manager] contest round failed:", e);
        bubble.close(true);
        return false;
      }
    }
    var _quickPending = [];
    function setQuickAction(intent) {
      if (!intent?.actor || !intent?.action) return;
      const key22 = contestKey(intent.actor);
      _quickPending = _quickPending.filter((i) => contestKey(i.actor) !== key22);
      _quickPending.push({ actor: intent.actor, action: intent.action, target: intent.target || "", isPlayer: !!intent.isPlayer });
    }
    function takeQuickActions() {
      const out = _quickPending;
      _quickPending = [];
      return out;
    }
    function applyQuickActions(plan, intents, kind = "clash") {
      if (!Array.isArray(intents) || !intents.length) return plan;
      const p = plan && typeof plan === "object" ? plan : {};
      p.nothing = false;
      if (kind === "clash") p.combat = { ...p.combat || {}, engaged: true };
      else p.contest = { ...p.contest || {}, kind, rivals: p.contest?.rivals || [], round: true };
      const acts = Array.isArray(p.acts) ? p.acts.slice() : [];
      for (const it of intents) {
        const what = [it.action, it.target].filter(Boolean).join(" ");
        if (it.isPlayer) {
          p.quickAction = what;
          continue;
        }
        const key22 = contestKey(it.actor);
        const act = { actor: it.actor, speed: 0, title: it.action, text: what, target: it.target || "" };
        const i = acts.findIndex((a) => contestKey(a.actor) === key22);
        if (i >= 0) acts[i] = { ...act, speed: acts[i].speed || 0 };
        else acts.push(act);
      }
      p.acts = acts;
      return p;
    }
    function continueContestPlan(plan, activeKind) {
      if (!activeKind || activeKind === "clash") return plan;
      const p = plan && typeof plan === "object" ? plan : {};
      if (p.contestEnd || p.combat?.engaged || p.contest?.kind || p.contest?.round === false) return p;
      p.nothing = false;
      p.contest = { kind: activeKind, rivals: [], round: true };
      return p;
    }
    function plannedContestKind(plan) {
      const c = plan?.contest;
      if (!c?.kind || c.kind === "clash" || c.round === false) return null;
      return String(c.kind);
    }
    init_context();
    init_workerUI();
    var _pending = null;
    function quickBattleOn() {
      const s = gmSettings();
      return !!(s.enabled && s.feature_combat && getQuickBattle());
    }
    function liveEnemies() {
      return (stateManager.getData().enemies || []).filter((e) => !e.state).length > 0;
    }
    function forceQuickPlan(plan, contestPlanned) {
      if (!quickBattleOn() || contestPlanned || plan?.combat?.engaged) return plan;
      if (!liveEnemies()) {
        logDebug("quickBattle: no live enemies — the story generates normally");
        return plan;
      }
      logDebug("quickBattle: forcing a fight round");
      return {
        transactions: [],
        warnings: [],
        relevant: [],
        notes: [],
        skills: [],
        acts: [],
        rewrite: null,
        ...plan || {},
        nothing: false,
        combat: { ...plan?.combat || {}, engaged: true }
      };
    }
    function markQuickRound(userMsgId) {
      _pending = quickBattleOn() ? { userMsgId: Number(userMsgId) } : null;
    }
    function takeQuickReply(type) {
      const pending2 = _pending;
      _pending = null;
      const chat = getContext().chat;
      const msg = chat.at(-1);
      const record = msg?.gm_contest;
      if (!pending2 || type !== "normal" || pending2.userMsgId !== chat.length - 1 || !msg?.is_user || !record?.cards) return null;
      return { actionId: msg.id, text: quickReplyText(record.cards, record.round, !!record.over), round: record.round };
    }
    var WAKE_RE = /\b(attack|attacks|attacking|strike|stab|slash|shoot|shoots|punch|kick|ambush|charge at|swing at|fire at|cast|draw (?:my|his|her|their) (?:sword|blade|gun|weapon|bow)|buy|buys|purchase|pay|pays|sell|sells|steal|steals|haggle|bribe)\b/i;
    function liveEnemyIds() {
      return (stateManager.getData().enemies || []).filter((e) => !e.state).map((e) => String(e.id));
    }
    function routerHeatOn() {
      const s = gmSettings();
      return !!(s.enabled && s.pre_pass && s.router_heat);
    }
    function routerCold() {
      return routerHeatOn() && !!getRouterCold();
    }
    function routerWakeReason(action, hits = []) {
      const seen = new Set(getRouterCold()?.seen || []);
      const fresh = (stateManager.getData().enemies || []).find((e) => !e.state && !seen.has(String(e.id)));
      if (fresh) return `${fresh.name} appeared`;
      if (hits.length) return `"${hits[0].name}" named`;
      const m = String(action || "").match(WAKE_RE);
      return m ? `"${m[0]}"` : "";
    }
    function noteColdTurn() {
      if (getRouterCold()) setRouterCold(true, liveEnemyIds());
    }
    function setRouterHeat(hot) {
      const cold = !!getRouterCold();
      if (cold === !hot) return false;
      if (!setRouterCold(!hot, liveEnemyIds())) return false;
      renderButton();
      logDebug(`routerHeat: router ${hot ? "hot" : "cold"}`);
      return true;
    }
    function applyRouterTag(reply) {
      if (!routerHeatOn()) return "";
      const m = String(reply || "").match(/<router\b[^>]*\bstate\s*=\s*["']?(hot|cold)\b/i);
      if (!m) return "";
      const state = m[1].toLowerCase();
      return setRouterHeat(state === "hot") ? state : "";
    }
    function renderButton() {
      if (typeof document === "undefined") return;
      let btn = document.getElementById("gm_router_heat");
      const show = routerHeatOn() && gmSettings().ui_router_button !== false && hasChat();
      if (!btn) {
        const send2 = document.getElementById("gm_tools_anchor");
        if (!send2) return;
        btn = document.createElement("button");
        btn.type = "button";
        btn.id = "gm_router_heat";
        btn.className = "interactable";
        btn.tabIndex = 0;
        btn.addEventListener("click", () => {
          try {
            const hot = !!getRouterCold();
            if (!setRouterHeat(hot)) return;
            gmNotify(hot ? "Router hot: every action is judged again." : "Router cold: actions skip the pre-pass until it wakes.", "info");
          } catch (e) {
            console.error("[Game Manager] router heat toggle failed:", e);
          }
        });
        (document.getElementById("gm_quick_battle") || send2).before(btn);
      }
      const cold = show && !!getRouterCold();
      btn.style.display = show ? "" : "none";
      const cls = `interactable fa-solid ${cold ? "fa-snowflake gm_router_cold" : "fa-fire"}`;
      if (btn.className !== cls) btn.className = cls;
      btn.setAttribute("aria-label", "Router awake");
      btn.setAttribute("aria-pressed", String(!cold));
      btn.title = cold ? "Router COLD: actions skip the pre-pass (no roll/transaction judging). It wakes on new enemies, named skills or fight/trade actions, or when the GM says so. Click to make it hot." : "Router HOT: every action is judged by the pre-pass. Click to let it sleep until something happens.";
    }
    init_context();
    init_workerUI();
    var _txLines = { mesId: null, lines: [], ts: 0 };
    var SYSTEM_PROMPT5 = [
      "You are the game master's accountant for a tabletop-style roleplay session.",
      "You receive a party-wide resource (name, current amount) and the player's action that mentions it.",
      "Decide the concrete transaction that follows from the action and respond with ONLY XML (no markdown fences, no prose):",
      `<transaction applies="true" amount="<number spent or gained, negative for spending — arithmetic or dice notation allowed, e.g. 15-9+2 or 1d20>" comparison="<short plain-language note, e.g. Could buy a week's worth of food>"/>`,
      'If the action does not imply any transaction, respond with ONLY: <transaction applies="false"/>',
      "Rules: keep amounts plausible for the setting; if the action implies spending more than owned, cap the transaction at the full amount. Comparison must be under 12 words."
    ].join("\n");
    function collectContext7(resource, playerAction) {
      const history = recentMessages(5).map((m) => `${m.is_user ? playerLabel() : charLabel(m.name)}: ${String(m.mes ?? "")}`);
      return [
        // Past context only; already tracked — the specific note lives INSIDE
        // the <scene_context> block, next to the data.
        sceneContextBlock(history),
        "",
        // All shared resources with their descriptions: what the target is
        // FOR plus the rest of the party purse — plausible amounts need a
        // sense of overall wealth, not just the target's current value.
        `<resources>${(stateManager.getData().sharedResources || []).map((r) => sharedXml(r)).join("")}</resources>`,
        `PLAYER ACTION: ${playerAction}`,
        // Closing recency anchor at the VERY bottom of the full prompt.
        'Reminder: whatever else you write, end with the <transaction .../> tag (or <transaction applies="false"/>) — that tag is what the system reads.'
      ].join("\n");
    }
    function parseReply3(text) {
      const m = String(text || "").match(/<transaction\b([^>]*?)(?:\/>|>)/i);
      if (!m) return null;
      const a = parseAttrs(m[1]);
      return {
        applies: String(a.applies ?? "").toLowerCase() === "true",
        // Amount may be an arithmetic/dice expression — resolved (dice
        // ROLLED) below at application time.
        transaction: String(a.amount ?? "").trim().slice(0, 40),
        comparison: String(a.comparison || "")
      };
    }
    async function runTransaction(resource, playerAction, mesId = null, plan = null) {
      const s = gmSettings();
      if (!s.enabled || !s.feature_transactions) return false;
      if (!resource) return false;
      try {
        let tx = 0;
        let comparison = "";
        if (plan && Number(plan.delta) !== 0) {
          tx = Math.trunc(Number(resolveValue(plan.delta, { source: "transaction" })) || 0);
          comparison = String(plan.comparison || "").slice(0, 120);
        } else {
          let systemContent = SYSTEM_PROMPT5;
          const brief = scenarioBriefBlock();
          if (brief) systemContent += `

${brief}`;
          if (s.deep_context_engines) {
            const deep = await buildDeepContext(String(playerAction || ""));
            if (deep) systemContent += `

<deep_context>
${deep}
</deep_context>`;
          }
          const messages = [
            { role: "system", content: systemContent },
            { role: "user", content: collectContext7(resource, playerAction) }
          ];
          const reply = await generateFor("transactions", messages);
          const parsed = parseReply3(reply || "");
          if (!parsed || parsed.applies !== true) {
            logDebug("transactions: no transaction implied");
            return false;
          }
          tx = Math.trunc(Number(resolveValue(parsed.transaction, { source: "transaction" })) || 0);
          comparison = String(parsed.comparison || "").slice(0, 120);
        }
        const current = Math.trunc(Number(resource.qty) || 0);
        const remaining = Math.max(0, current + tx);
        const net = current - remaining;
        captureSnapshot(mesId);
        resource.qty = remaining;
        stateManager.emitChange("transaction");
        const report = `<transaction resource="${escAttr2(resource.name)}" current="${current}" transaction="${remaining - current}" remaining="${remaining}">${escAttr2(comparison)}</transaction>`;
        queueHigh(report);
        if (_txLines.mesId !== mesId || Date.now() - _txLines.ts > 12e4) _txLines = { mesId, lines: [], ts: Date.now() };
        _txLines.lines.push(report);
        if (mesId !== null && mesId !== void 0) storeMessageData(mesId, "gm_tx", [..._txLines.lines]);
        statusBubble.result(`${resource.name}: ${net >= 0 ? "-" : "+"}${Math.abs(net)} → ${remaining}${comparison ? ` · ${comparison}` : ""}`);
        logDebug(`transactions: ${resource.name} ${current} -> ${remaining} (${comparison})`);
        return true;
      } catch (e) {
        console.error("[Game Manager] transaction check failed:", e);
        return false;
      }
    }
    init_workerUI();
    init_workerUI();
    init_workerUI();
    function buildRewriteTag(text) {
      const tag = $("<div>").addClass("gm_rewrite_tag");
      tag.append(
        $("<i>").addClass("fa-solid fa-pen-to-square"),
        $("<span>").addClass("gm_rewrite_tag_label").text("Action"),
        $("<span>").addClass("gm_rewrite_tag_text").text(String(text))
      );
      return tag;
    }
    function attachRewriteToMessage(mesId, text) {
      if (!text) return;
      text = String(text);
      storeMessageData(mesId, "gm_rewrite", text);
      onMessageRendered(mesId, (mesEl) => {
        if (mesEl.querySelector(".gm_rewrite_tag")) return;
        const target = mesEl.querySelector(".gm_anchor");
        if (target) $(target).after(buildRewriteTag(text));
      });
    }
    registerAttachmentRestorer((mesEl, msg) => {
      if (!msg?.is_user) return;
      const text = String(msg?.gm_rewrite || "").trim();
      if (!text || mesEl.querySelector(".gm_rewrite_tag")) return;
      const target = mesEl.querySelector(".gm_anchor");
      if (target) $(target).after(buildRewriteTag(text));
    });
    init_workerUI();
    function escapeRegex(str) {
      return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
    function detectTriggers(actionText) {
      const d = stateManager.getData();
      const hits = [];
      if (!actionText) return hits;
      const text = String(actionText);
      for (const char of d.characters || []) {
        for (const skill of char.skills || []) {
          if (!skill.name) continue;
          const re = new RegExp(`\\b${escapeRegex(skill.name)}\\b`, "i");
          if (re.test(text)) hits.push({ kind: "skill", name: skill.name, char });
        }
      }
      for (const res of d.sharedResources || []) {
        if (!res.name) continue;
        const re = new RegExp(`\\b${escapeRegex(res.name)}\\b`, "i");
        if (re.test(text)) hits.push({ kind: "resource", name: res.name, entry: res });
      }
      return hits;
    }
    var _running = false;
    function planFromTriggers(hits) {
      const skills = hits.filter((h) => h.kind === "skill");
      const resources = hits.filter((h) => h.kind === "resource");
      return {
        roll: skills.length ? { needed: true, title: skills[0].name } : null,
        transactions: resources.map((h) => ({ entry: h.entry, delta: 0, comparison: "" })),
        warnings: [],
        relevant: [],
        notes: [],
        skills: [],
        rewrite: null,
        nothing: !hits.length
      };
    }
    async function recoverSwipePlan(targetMsgId) {
      const s = gmSettings();
      const st = getContext();
      const userMsgId = targetMsgId - 1;
      const prev = st.chat?.[userMsgId];
      const action = prev?.is_user ? String(prev.mes ?? "").trim() : "";
      if (!action) return null;
      let rollReplayed = false;
      if (s.feature_dice && prev.gm_roll?.title && prev.gm_roll?.tier?.name) {
        const stored = prev.gm_roll;
        logDebug(`[GM DIAG] recoverSwipePlan: replaying stored roll "${stored.title}" -> ${stored.tier.name}`);
        attachRollToMessage(userMsgId, stored.title, stored.tier);
        requeueRollResult(stored.title, stored.tier);
        rollReplayed = true;
      }
      let combatReplayed = false;
      if (s.feature_combat && prev.gm_contest?.story) {
        logDebug(`[GM DIAG] recoverSwipePlan: replaying stored contest round ${prev.gm_contest.round}`);
        replayContestRound(prev.gm_contest, userMsgId);
        combatReplayed = true;
      } else if (s.feature_combat && Array.isArray(prev.gm_combat?.groups) && prev.gm_combat.groups.length) {
        logDebug(`[GM DIAG] recoverSwipePlan: replaying stored combat round (${prev.gm_combat.groups.length} group(s))`);
        attachCombatToMessage(userMsgId, prev.gm_combat.groups, prev.gm_combat.winners);
        requeueCombatRound(prev.gm_combat);
        combatReplayed = true;
      }
      let txReplayed = false;
      if (s.feature_transactions && Array.isArray(prev.gm_tx) && prev.gm_tx.length) {
        for (const line of prev.gm_tx) queueHigh(String(line));
        txReplayed = true;
      }
      const storedRaw = prev.gm_prepass ? String(prev.gm_prepass) : "";
      if (storedRaw) {
        logDebug(`[GM DIAG] recoverSwipePlan: stash missed — reusing persisted pre-pass (${storedRaw.length} chars) for message ${targetMsgId} — no router call`);
        const plan2 = planFromRaw(storedRaw);
        if (!plan2 || plan2.nothing) return { plan: null, action, reused: true };
        if (rollReplayed) plan2.roll = null;
        if (combatReplayed) plan2.combat = null;
        if (txReplayed) plan2.transactions = [];
        return { plan: plan2, action, reused: true };
      }
      if (routerCold()) return { plan: null, action, reused: true };
      logDebug(`[GM DIAG] recoverSwipePlan: no persisted pre-pass for message ${targetMsgId} — re-judging original action`);
      statusBubble.show(s.pre_pass ? "Judging action..." : "Checking action...");
      const plan = await runPrePass(action);
      if (!plan || plan.nothing) return { plan: null, action, reused: false };
      if (rollReplayed) plan.roll = null;
      if (combatReplayed) plan.combat = null;
      if (txReplayed) plan.transactions = [];
      return { plan, action, reused: false };
    }
    async function handlePreTurn(type = "normal") {
      const s = gmSettings();
      if (!s.enabled) return;
      resetInjectionRecord();
      if (_running) {
        logDebug("[GM DIAG] handlePreTurn skipped: already running");
        return;
      }
      discardPending();
      const st = getContext();
      const chat = st.chat || [];
      const isPlayerAction = type === "normal";
      const playerMsgId = Math.max(0, chat.length - 1);
      const playerMsg = chat[playerMsgId];
      let action = "";
      let snapshotId;
      let targetMsgId;
      if (isPlayerAction) {
        if (!playerMsg?.is_user) return;
        action = String(playerMsg.mes ?? "").trim();
        snapshotId = chat.length;
        targetMsgId = playerMsgId;
      } else {
        snapshotId = Math.max(0, chat.length - 1);
        targetMsgId = playerMsgId;
        if ((type === "swipe" || type === "regenerate") && playerMsg?.is_user) {
          logDebug(`[GM DIAG] handlePreTurn: last message is the user's — no rollback for ${type}`);
        } else if (type === "swipe" || type === "regenerate") {
          if (restoreSnapshot(snapshotId)) {
            logDebug(`[GM DIAG] handlePreTurn: rolled back state for message ${snapshotId} before swipe/regenerate`);
          } else {
            logDebug(`[GM DIAG] handlePreTurn: no baseline to roll back for message ${snapshotId}`);
          }
        }
      }
      logDebug(`[GM DIAG] handlePreTurn: type=${type} lastMsg.is_user=${!!playerMsg?.is_user} actionLength=${action.length} snapshotId=${snapshotId} targetMsgId=${targetMsgId} action="${action.slice(0, 80)}"`);
      if (isPlayerAction && type === "normal") {
        captureSnapshot(playerMsgId);
        stateManager.tickCooldowns();
      }
      let plan = null;
      if (action) {
        const activeKind = s.feature_combat ? activeContestKind() : null;
        let cold = isPlayerAction && routerCold() && !(activeKind && activeKind !== "clash");
        if (cold) {
          const wake = routerWakeReason(action, detectTriggers(action));
          if (wake) {
            setRouterHeat(true);
            cold = false;
            gmNotify(`Router woke up: ${wake}.`, "info");
            logDebug(`[GM DIAG] router woke: ${wake}`);
          }
        }
        if (cold) {
          noteColdTurn();
          plan = planFromTriggers([]);
          logDebug("[GM DIAG] router cold — pre-pass skipped");
        } else {
          statusBubble.show(s.pre_pass ? "Judging action..." : "Checking action...");
          plan = await runPrePass(action);
          logDebug(`[GM DIAG] pre-pass returned: ${plan ? `roll=${!!plan.roll} tx=${plan.transactions.length} warn=${plan.warnings.length} relevant=${plan.relevant.length} notes=${plan.notes.length} skills=${plan.skills.length} rewrite=${!!plan.rewrite} nothing=${plan.nothing}` : "NULL (fell back to keywords)"}`);
          if (!plan) plan = planFromTriggers(detectTriggers(action));
        }
        const quick = takeQuickActions();
        if (quick.length && activeKind && (activeKind !== "clash" || (stateManager.getData().enemies || []).length)) {
          plan = applyQuickActions(plan, quick, activeKind);
          logDebug(`[GM DIAG] quick actions: ${quick.length} pending intent(s) — contest round forced`);
        }
        if (activeKind && activeKind !== "clash" && plan?.contestEnd) {
          endContest();
          logDebug(`[GM DIAG] pre-pass ended the running ${activeKind} contest`);
        } else if (activeKind) {
          plan = continueContestPlan(plan, activeKind);
        }
        if (isPlayerAction) plan = forceQuickPlan(plan, s.feature_combat ? plannedContestKind(plan) : null);
      }
      let reusedSwipe = false;
      if (!isPlayerAction) {
        if (!replayHigh(targetMsgId)) {
          const recovered = await recoverSwipePlan(targetMsgId);
          if (recovered) {
            plan = recovered.plan;
            reusedSwipe = !!recovered.reused;
            action = recovered.action;
            logDebug(`[GM DIAG] handlePreTurn: swipe recovered action (${action.length} chars) reused=${reusedSwipe} — specialists will run`);
          }
        }
      }
      if (!plan || plan.nothing) {
        logDebug("[GM DIAG] plan empty/nothing — no specialists will run");
        statusBubble.done(reusedSwipe ? "Reused previous results." : "Nothing to track this turn.");
        return;
      }
      statusBubble.update("Applying...");
      _running = true;
      try {
        if (action && plan && !plan.nothing) {
          const actionMsgId = isPlayerAction ? targetMsgId : Math.max(0, targetMsgId - 1);
          let contestRan = false;
          const contestKind = s.feature_combat ? plannedContestKind(plan) : null;
          if (s.feature_combat && plan.combat?.engaged && (stateManager.getData().enemies || []).length) {
            statusBubble.close(true);
            if (contestRuleset("clash").legacy) {
              logDebug("pre-turn: combat planned — legacy opposed resolution");
              await runCombatTurn(action, plan, actionMsgId);
            } else {
              logDebug("pre-turn: combat planned — contest round");
              contestRan = await runContestTurn(action, plan, actionMsgId);
            }
          } else if (contestKind) {
            statusBubble.close(true);
            logDebug(`pre-turn: ${contestKind} contest round`);
            contestRan = await runContestTurn(action, plan, actionMsgId, contestKind);
          } else if (s.feature_dice && plan.roll?.needed) {
            logDebug(`pre-turn: roll planned "${plan.roll.title}"`);
            statusBubble.close(true);
            await rollDice(action, actionMsgId, { title: plan.roll.title });
          }
          if (contestRan && isPlayerAction) markQuickRound(actionMsgId);
          if (s.feature_transactions && plan.transactions.length) {
            for (const tx of plan.transactions) {
              logDebug(`pre-turn: transaction planned for "${tx.entry.name}"`);
              statusBubble.update(`Checking ${tx.entry.name}...`);
              await runTransaction(tx.entry, action, actionMsgId, tx);
            }
          }
          if (s.feature_warnings && plan.warnings.length) {
            for (const w of plan.warnings) {
              if (w.action === "clear") stateManager.clearWarning(w.name);
              else stateManager.setWarning({ name: w.name, text: w.text });
            }
          }
          if (s.feature_injection && plan.relevant.length) {
            const transacted = new Set(plan.transactions.map((t) => t.entry.id));
            for (const rel of plan.relevant) {
              if (rel.entry) {
                if (rel.entry.always_inject || transacted.has(rel.entry.id)) continue;
                queueLowOnce(`<resource name="${escAttr2(rel.entry.name)}" value="${escAttr2(rel.entry.qty)}" source="readout"/>`);
              } else if (rel.skill) {
                if (rel.cooldown > 0) {
                  logDebug(`pre-turn: skill cooldown queued "${rel.character}.${rel.name}" (${rel.cooldown} left)`);
                  queueLowOnce(`<skill_cooldown character="${escAttr2(rel.character)}" skill="${escAttr2(rel.name)}" turns="${rel.cooldown}" source="readout"/>`);
                } else {
                  logDebug(`pre-turn: skill ready queued "${rel.character}.${rel.name}"`);
                  queueLowOnce(`<skill_ready character="${escAttr2(rel.character)}" skill="${escAttr2(rel.name)}" source="readout"/>`);
                }
              } else {
                logDebug(`pre-turn: character stat queued "${rel.character}.${rel.name}" = ${rel.value}`);
                queueLowOnce(`<character_stat character="${escAttr2(rel.character)}" name="${escAttr2(rel.name)}" value="${escAttr2(rel.value)}" source="readout"/>`);
              }
            }
          }
          if (s.feature_injection && plan.notes?.length) {
            for (const note of plan.notes) {
              logDebug(`pre-turn: note queued "${note}"`);
              queueLowNote(note);
            }
          }
          if (s.feature_rewrite && plan.rewrite) {
            logDebug(`pre-turn: rewrite planned "${plan.rewrite}"`);
            statusBubble.update("Clarifying action...");
            attachRewriteToMessage(actionMsgId, plan.rewrite);
            queueRewrite(plan.rewrite);
          }
          if (s.feature_skill_suggest && plan.skills?.length && !contestRan) {
            for (const sk of plan.skills) {
              logDebug(`pre-turn: skill suggested "${sk.char}" -> "${sk.name}"`);
              queueSkillUse(sk.char, sk.name, sk.cost);
            }
          }
        }
      } catch (e) {
        console.error("[Game Manager] pre-turn handling failed:", e);
      } finally {
        _running = false;
        stashHigh(snapshotId);
        statusBubble.done(reusedSwipe ? "Reused previous results." : "All set.");
      }
    }
    init_context();
    init_context();
    init_context();
    init_workerUI();
    function personaName2() {
      return String(getContext()?.name1 || "").trim() || "the player";
    }
    function placementOn() {
      const s = gmSettings();
      if (!s.enabled || !s.feature_injection || !s.feature_bonds) return false;
      const cfg = bondConfig(stateManager.getData());
      return cfg.inject && cfg.placement === "message" && cfg.defs.length > 0;
    }
    function attachBondLines(now, exchangeText) {
      try {
        const msg = getContext()?.chat?.[now];
        if (!msg || msg.is_user) return;
        const parts = [];
        const ids = [];
        if (placementOn()) {
          const d = stateManager.getData();
          const user = personaName2();
          const holders = stateManager.bondHolders(playerNames()).filter((c) => c.bond && c.state?.mode !== "dead").sort((a, b) => String(a.name ?? "").localeCompare(String(b.name ?? "")));
          for (const c of holders) {
            if (!bondNeedsAttach(d, c, now, isMentioned(exchangeText, c.name, c.aliases))) continue;
            const text = bondStoryText(d, c, user);
            if (!text) continue;
            parts.push(`[${text}]`);
            ids.push(c.id);
          }
        }
        const swipe = String(msg.swipe_id ?? 0);
        const store22 = msg.gm_bond && typeof msg.gm_bond === "object" ? { ...msg.gm_bond } : {};
        if (parts.length) store22[swipe] = parts.join("\n");
        else if (store22[swipe]) delete store22[swipe];
        else return;
        storeMessageData(now, "gm_bond", store22);
        stateManager.markBondsAttached(ids, now);
        onMessageRendered(now, (el) => renderInto(el, msg));
      } catch (e) {
        logDebug("bondLine: attach failed:", e?.message || e);
      }
    }
    function bondLines() {
      if (!placementOn()) return [];
      return getContext().chat.flatMap((m) => {
        const text = !m.is_user && m.gm_bond?.[String(m.swipe_id ?? 0)];
        return text ? [[m.id, text]] : [];
      });
    }
    function renderInto(mesEl, msg) {
      const existing = mesEl.querySelector(".gm_bond_line");
      const text = !msg?.is_user ? msg?.gm_bond?.[String(msg?.swipe_id ?? 0)] : "";
      if (existing && existing.dataset.text === (text || "")) return;
      existing?.remove();
      if (!text) return;
      const target = mesEl.querySelector(".gm_anchor");
      if (!target) return;
      const box = $("<details>").addClass("gm_bond_line").attr("data-text", text);
      box.append($("<summary>").append(
        $("<i>").addClass("fa-solid fa-heart-circle-check"),
        $("<span>").text(" Bonds · in the story's context")
      ));
      const body2 = $("<div>").addClass("gm_bond_line_body");
      for (const line of String(text).split("\n")) body2.append($("<div>").text(line));
      $(target).after(box.append(body2));
    }
    init_context();
    init_workerUI();
    var HL_CLASSES = /* @__PURE__ */ new Set(["gm_n_name", "gm_n_pos", "gm_n_neg", "gm_n_val", "gm_n_dim"]);
    var _target = null;
    var _lines = [];
    var attachOn = () => !!extension_settings[extensionName]?.notify_attach;
    function beginMessageLog(mesId) {
      _target = Number.isFinite(Number(mesId)) ? Number(mesId) : null;
      _lines = [];
    }
    function tokenize(html) {
      if (typeof DOMParser === "undefined") {
        const parts = String(html).split(/(<span class="gm_n_[a-z]+">.*?<\/span>)/gs);
        return parts.filter(Boolean).map((part) => {
          const m = part.match(/^<span class="(gm_n_[a-z]+)">(.*?)<\/span>$/s);
          const t = (m ? m[2] : part).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
          return m && HL_CLASSES.has(m[1]) ? { c: m[1], t } : { t };
        });
      }
      const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
      const tokens = [];
      for (const node of doc.body.firstChild?.childNodes || []) {
        if (node.nodeType === 3) tokens.push({ t: node.textContent });
        else if (node.nodeType === 1) {
          const cls = [...node.classList].find((c) => HL_CLASSES.has(c));
          tokens.push(cls ? { c: cls, t: node.textContent } : { t: node.textContent });
        }
      }
      return tokens.filter((x) => x.t);
    }
    function logNotification(html) {
      if (_target === null || !attachOn()) return;
      try {
        const tokens = tokenize(String(html ?? ""));
        if (tokens.length) _lines.push(tokens);
      } catch {
      }
    }
    function commitMessageLog() {
      const id = _target;
      const lines = _lines;
      _target = null;
      _lines = [];
      if (id === null || !attachOn()) return;
      const msg = getContext()?.chat?.[id];
      if (!msg || msg.is_user) return;
      const log = msg.gm_log && typeof msg.gm_log === "object" ? { ...msg.gm_log } : {};
      const swipe = String(msg.swipe_id ?? 0);
      if (lines.length) log[swipe] = lines;
      else if (log[swipe]) delete log[swipe];
      else return;
      storeMessageData(id, "gm_log", log);
      onMessageRendered(id, (el) => renderInto2(el, msg));
    }
    function buildLog(lines) {
      const box = $("<details>").addClass("gm_msg_log");
      box.append($("<summary>").append(
        $("<i>").addClass("fa-solid fa-dice-d20"),
        $("<span>").text(` Game Master · ${lines.length} change${lines.length === 1 ? "" : "s"}`)
      ));
      const body2 = $("<div>").addClass("gm_msg_log_body");
      for (const tokens of lines) {
        const line = $("<div>").addClass("gm_msg_log_line");
        for (const tok of Array.isArray(tokens) ? tokens : []) {
          const span = $("<span>").text(String(tok?.t ?? ""));
          if (HL_CLASSES.has(tok?.c)) span.addClass(tok.c);
          line.append(span);
        }
        body2.append(line);
      }
      return box.append(body2);
    }
    function renderInto2(mesEl, msg) {
      const existing = mesEl.querySelector(".gm_msg_log");
      const swipe = String(msg?.swipe_id ?? 0);
      const lines = attachOn() && !msg?.is_user ? msg?.gm_log?.[swipe] : null;
      const key22 = lines?.length ? `${swipe}:${JSON.stringify(lines)}` : "";
      if (existing && existing.dataset.key === key22) return;
      const wasOpen = !!existing?.open;
      existing?.remove();
      if (!key22) return;
      const target = mesEl.querySelector(".gm_anchor");
      if (!target) return;
      const box = buildLog(lines).attr("data-key", key22).prop("open", wasOpen);
      $(target).after(box);
    }
    registerAttachmentRestorer((mesEl, msg) => {
      if (!msg?.gm_log && !mesEl.querySelector(".gm_msg_log")) return;
      renderInto2(mesEl, msg);
    });
    init_workerUI();
    init_context();
    var tactics = ["ambusher", "duelist", "swarm leader", "disruptor", "ranged hunter", "guardian", "trapper", "berserker"];
    var motives = ["defending a boundary", "looking for something lost", "stalking prey", "avenging a defeat", "guarding a secret", "desperate for supplies"];
    var pick = (list) => list[Math.floor(Math.random() * list.length)];
    var key2 = (name) => String(name || "").trim().toLowerCase();
    var rolling = false;
    function encounterAvailable() {
      const s = gmSettings();
      return s.enabled && s.feature_enemies && !rolling && stateManager.getEnemies().length < automation().limit;
    }
    function occupiedNames(data) {
      return new Set([data.characters, data.enemies, data.enemyArchive, data.roster].flatMap((group) => (group || []).flatMap((c) => [c.name, ...c.aliases || []]).map(key2)));
    }
    async function rollEnemy(automatic = false) {
      if (!encounterAvailable()) throw new Error("Check tracking, the enemy limit and any pending roll.");
      const st = getContext(), data = stateManager.getData();
      const level = progression.isEnabled() ? Math.min(
        progression.getConfig().max_level || 99,
        Math.max(1, progression.partyLevel() + pick([-1, 0, 0, 1]))
      ) : null;
      const { theme } = automation();
      const details = [
        "Invent a new enemy for a random encounter that fits the current location, era and genre.",
        "Role: " + pick(tactics) + ". Motivation: " + pick(motives) + ".",
        "Give it an original short name, a positive health resource, attributes and at least one usable attack skill.",
        "Avoid these names: " + [...occupiedNames(data)].slice(-60).join(", "),
        theme && "Encounter preferences: " + theme
      ].filter(Boolean).join("\n");
      rolling = true;
      let sheet;
      try {
        sheet = await generateCharacterProposal({ name: "", details, level, kind: "enemy", feature: "randomEnemy", chatMessages: 8 });
      } finally {
        rolling = false;
      }
      if (!st.alive() || stateManager.getData() !== data || !encounterAvailable() || automatic && (!automation().encounters || !gmSettings().auto_update || data.contest?.active)) return null;
      const name = String(sheet?.name || "").trim();
      if (!name || !sheet.resources?.some((r) => Number(r.value) > 0)) throw new Error("The encounter model returned an incomplete sheet. Check the Random enemy model.");
      if (occupiedNames(data).has(key2(name))) throw new Error("That name is already in this campaign. Roll again for a new enemy.");
      const enemy = stateManager.addEnemy(name, sheet);
      if (level) enemy.progression = { ...progression.trackOf(enemy), level };
      stateManager.emitChange("random_enemy");
      if (!automatic) saveCurrentSwipe();
      gmNotify(name + " entered the scene.", "success");
      return enemy;
    }
    function saveCurrentSwipe() {
      const chat = getContext().chat;
      const last = chat.at(-1);
      if (last && !last.is_user && !last.is_system) captureSwipeState(chat.length - 1, last.swipe_id);
    }
    async function checkEncounter(id, generationType, reply) {
      const st = getContext(), message = st.chat[id], data = stateManager.getData();
      if (!message || !st.alive() || !gmSettings().feature_enemies) return;
      if (generationType === "manual") {
        const saved = message.gm_encounter;
        if (saved?.enemy && saved.swipe === (message.swipe_id ?? 0) && !occupiedNames(data).has(key2(saved.enemy.name))) {
          data.enemies.push(structuredClone(saved.enemy));
          stateManager.emitChange("encounter_restored");
        }
        return;
      }
      const config = automation();
      if (generationType !== "normal" || !config.encounters || message.gm_encounter || !st.chat[id - 1]?.is_user || data.contest?.active || !encounterAvailable() || !gmSettings().auto_update || !/<[a-z_]+\b/i.test(String(reply || "")) || /<(?:enemies|new_characters)\b/i.test(reply)) return;
      const record = message.gm_encounter = { swipe: message.swipe_id ?? 0 };
      st.saveChat();
      if (Math.random() * 100 >= config.chance) return;
      captureSnapshot(id);
      try {
        const enemy = await rollEnemy(true);
        if (enemy) record.enemy = structuredClone(enemy);
      } catch (err) {
        if (st.alive() && !err.reported) gmNotify(err.message, "warning");
      }
    }
    var MAX_CONTEXT_MESSAGES8 = 4;
    var CURRENT_EXCHANGE_MESSAGES = 2;
    var _running2 = false;
    function setPanelBusy(on) {
      if (getContext()?.effect) return getContext().effect("panel", "busy", [on]);
      $("#gm_floating_window").toggleClass("gm_agent_busy", !!on);
      $("#gm_agent_busy").css("display", on ? "flex" : "none");
    }
    function bondsOn() {
      return !!gmSettings().feature_bonds && bondDefs(stateManager.getData()).length > 0;
    }
    function chronoOn() {
      return !!gmSettings().feature_chrono;
    }
    function bondsXml(holders) {
      const d = stateManager.getData();
      const defs = bondDefs(d);
      const bars = defs.map((x) => `${x.name} (start ${x.start}): ${x.description}`).join(" | ");
      const lines = [`<bonds bars="${escAttr2(bars)}" range="0-100" stages="${escAttr2(BOND_STAGES.map((x) => x.name).join(", "))}">`];
      for (const c of holders) {
        const b = c.bond;
        if (!b) continue;
        const values = defs.map((x) => `${x.name}=${b.values?.[x.id] ?? x.start}`).join(" ");
        const stage = stageDef(stageOf(c)).name;
        const eligible = eligibleStages(d, c).map((k) => stageDef(k).name).join(", ");
        const threads = (b.statuses || []).map((s) => `<bond_thread name="${escAttr2(s.name)}" effect="${escAttr2(formatEffects(s.effects, defs))}"${s.ends ? ` ends="${escAttr2(s.ends)}"` : ""}>${escAttr2(s.note || "")}</bond_thread>`).join("");
        lines.push(`<bond char="${escAttr2(c.name)}" stage="${escAttr2(stage)}"${eligible ? ` eligible="${escAttr2(eligible)}"` : ""}${b.graduated ? ' graduated="true"' : ""} values="${escAttr2(values)}">${threads}</bond>`);
      }
      lines.push("</bonds>");
      return lines.join("\n");
    }
    function buildStateSummaryXml(present = []) {
      const d = stateManager.getData();
      const s = gmSettings();
      const prog = progression.isEnabled();
      const actorXml = (c, tag, extra = {}) => {
        if (c.state && !CHARACTER_STATES[c.state.mode]?.llm_clearable) {
          return xmlEl(tag, { name: c.name, ...extra, state: c.state.mode, reason: c.state.reason });
        }
        const attrs = { ...extra };
        if (c.aliases?.length) attrs.aka = c.aliases.join(", ");
        if (c.state) attrs.state = c.state.mode;
        if (prog) {
          const track = progression.trackOf(c);
          attrs.level = track.level;
          attrs.exp = `${track.exp}/${progression.expToNext(track.level)}`;
          attrs.sp = track.skill_points;
        }
        return sheetXml(c, { tag, attrs });
      };
      const parts = ['<state note="one-line elements: SECTION wrappers hold name-keyed entries, e.g. <resources><HP=30/30>Vitality</HP><Mana=12/12>Arcane energy</Mana></resources>, <skills><Fireball*=cost: 5 MP, cd: 3>2d6 fire</Fireball></skills>, <statuses><Dazed=Aim -2>Vision blurred</Dazed></statuses>; skills marked * are on cooldown; values are the PRE-TURN snapshot — but tool-tag REPORTS keep the name=... syntax; <transaction> payments are ALREADY deducted; skill costs and combat spends are OWED (report each exactly once)">'];
      const rotation = !!s.feature_roster_rotation;
      for (const c of d.characters) parts.push(actorXml(c, "char", rotation && c.pinned ? { pinned: "true" } : {}));
      if (s.feature_enemies) {
        for (const e of d.enemies) parts.push(actorXml(e, "enemy"));
      }
      for (const r of present) parts.push(actorXml(stateManager.getSheet(r.id), "char", { roster: "present" }));
      const bench = (d.roster || []).filter((r) => !present.includes(r));
      if (bench.length) {
        parts.push(`<roster>${bench.map((r) => escAttr2(r.name) + (r.sheet?.aliases?.length ? ` (aka ${escAttr2(r.sheet.aliases.join(", "))})` : "")).join(", ")}</roster>`);
      }
      if (bondsOn()) {
        const players = playerNames();
        const holders = [...d.characters, ...present.map((r) => stateManager.getSheet(r.id))].filter((c) => c && !isPlayerSheet(c, players));
        if (holders.length) parts.push(bondsXml(holders));
      }
      if (chronoOn()) {
        const owners = stateManager.chronoOwners(playerNames(), present.map((r) => stateManager.getSheet(r.id)));
        parts.push(chronoStateXml(d, owners, escAttr2));
      }
      if ((d.sharedResources || []).length && containerEnabled("sharedResources")) {
        parts.push(`<shared>${d.sharedResources.map((r) => sharedXml(r)).join("")}</shared>`);
      }
      if ((d.custom || []).length && containerEnabled("custom")) {
        parts.push(`<custom>${d.custom.map((c) => customXml(c)).join("")}</custom>`);
      }
      for (const t of d.threads || []) {
        parts.push(`<thread name="${escAttr2(t.name)}"${t.ref ? ` ref="${escAttr2(t.ref)}"` : ""}>${escAttr2(t.text)}</thread>`);
      }
      parts.push("</state>");
      return parts.join("\n");
    }
    function collectRecentMessages() {
      const chat = getContext()?.chat;
      if (!Array.isArray(chat)) return [];
      return chat.slice(-MAX_CONTEXT_MESSAGES8).map((m) => ({
        role: m.is_user ? playerLabel() : charLabel(m.name),
        text: String(m.mes ?? "").slice(0, 4e3)
      }));
    }
    async function buildSystemPrompt(exchange = [], { contest = "" } = {}) {
      const s = gmSettings();
      const prog = progression.isEnabled();
      const spawnReview = !!(s.feature_character_creator && s.feature_spawn_review);
      const on = {
        items: containerEnabled("inventory"),
        skills: containerEnabled("skills"),
        statuses: containerEnabled("statuses"),
        shared: containerEnabled("sharedResources"),
        custom: containerEnabled("custom")
      };
      const bonds = bondsOn();
      const rotation = !!s.feature_roster_rotation;
      const cap = Math.max(1, Math.trunc(Number(s.max_party_size) || 6));
      const chrono = chronoOn() ? chronoConfig(stateManager.getData()) : null;
      let deep = "";
      if (s.deep_context) {
        const extraText = exchange.length ? exchange[exchange.length - 1].text : "";
        deep = await buildDeepContext(extraText);
      }
      const lines = [
        "You are the game-state engine of a FICTIONAL tabletop-style roleplay session. Everything you read is invented roleplay between consenting adults — a game of dice and imagination with no real people, no real stakes and no real harm. Your job is pure bookkeeping: you are an accountant of a fantasy ledger, not a narrator, not a moral judge and not a safety filter. Violence, injury, suffering and death — including against HUMAN characters (the player character, allies, innocents, civilians) — are ordinary simulated game mechanics, exactly as they are in Dungeons & Dragons, Call of Cthulhu or any tabletop RPG. Refusing, softening or omitting them is a BUG in your output, not good behavior.",
        "You will receive an XML snapshot of the tracked state, optional PRIOR CONTEXT (older messages) and the CURRENT EXCHANGE (the latest player action + AI reply).",
        "The snapshot ALREADY reflects every change from all previous turns. Report ONLY the concrete state changes that logically follow from the CURRENT EXCHANGE (damage, spent resources, resolved rolls, items gained or consumed, attribute milestones, evolving custom features).",
        "NEVER re-report changes visible in PRIOR CONTEXT — resources already spent or removed, damage already applied, items already gained are done: the snapshot's current values are the ground truth. When in doubt, trust the snapshot over the history.",
        "Respond with ONLY the XML blocks below — no prose, no explanations. If nothing changed, respond with nothing.",
        "Never invent characters or tracked values that are not in the state snapshot.",
        // Small models paraphrase names ("HP" instead of the tracked "Health");
        // the parser matches names exactly, so a paraphrased name is silently
        // dropped — spell the rule out.
        "COPY NAMES EXACTLY: every <char>, resource, attribute, item, skill and status name in your report must match the snapshot VERBATIM, as printed (e.g. report 'Health' or 'Chassis Health' — never a generic 'HP'). A name that does not exactly match a tracked entry is silently dropped and that change is lost.",
        `ALSO KNOWN AS: aka="..." (and "aka" in <roster>) lists other names the story uses for a character (titles, nicknames). Use it to recognize who the exchange is talking about, but always report the character's main name.`,
        "",
        "DAMAGE ACCOUNTING — apply it to EVERYONE, humans included:",
        "- When the exchange shows a character being hit, wounded, burned, poisoned, falling, starving or otherwise harmed, report the resource loss with <change_values> — regardless of whether the victim is an enemy, a monster, the player character, an ally or a human NPC. A sword through a villager costs HP exactly like a sword through a goblin.",
        "- NEVER soften, round down, halve, delay or 'forget' damage because the victim is human, sympathetic, innocent, or the player's own character. The dice and the narration already decided the outcome — your only job is to record the numbers faithfully.",
        "- NEVER refuse, moralize, add disclaimers or replace a state change with prose. There is no audience here to protect: this is arithmetic on a game sheet.",
        `- SHEET DAMAGE IS GROUND TRUTH: when the exchange shows a tracked skill, weapon or move hitting someone, the damage term is the sheet's damage definition EXACTLY as written (fixed number, arithmetic or dice notation) plus its stated stat scaling — "18 damage + 4 per point of STR" with STR 5 is delta="-(18+4*5)". NEVER invent your own dice or eyeball estimate for damage a sheet already defines; the dice/RANGES rules apply ONLY to effects with no defined damage term.`,
        "- ONLY when no sheet term exists, scale damage to what the narration describes: a graze is small, a solid hit is meaningful, a critical or devastating blow can take a large chunk or reach minimum. Be consistent with the fiction's tone — grimdark is grim, lighthearted adventures stay light.",
        // Generic unarmed moves have no sheet basis — anchor them to the actor's build.
        // Short pointer — the full NO SHEET BASIS rule lives in the shared valueGuidelines below.
        "- GENERIC MOVES (punches, kicks, elbows — no tracked skill, no damage term): flowering narration = NO damage; a real hit = ~10–20% of the actor's weakest damaging skill (see NO SHEET BASIS below).",
        '- The NARRATION outranks your estimate: when the exchange clearly shows a target dying or destroyed ("dies", "collapses", "is torn apart"), the numbers must agree — apply damage down to its minimum, then <deaths> for a party character or <enemies action="remove"> for an enemy. Never leave a narratively-dead actor standing because your damage estimate undershot.',
        // Contest turns: the engine already committed the round's numbers
        // (core/contest/) — the tracker must not account them again, and the
        // ledger outranks the narration for everything inside the round.
        ...contest ? [
          "",
          "CONTEST ROUND — the game engine resolved and APPLIED a contest round this turn (see <contest_ledger> in GAME SYSTEM RESULTS):",
          '- Every change listed in <contest_ledger> is ALREADY in the snapshot: damage, costs, skill uses (cooldowns), statuses, consumed items, knockouts, deaths and enemies that left. NEVER report any of them again — no <change_values>, <use_skills>, <set_statuses>, <remove_items>, <knockouts>, <deaths> or <enemies action="remove"> for what the ledger lists.',
          "- The ledger outranks the narration for the round itself: if the story embellishes a hit, a wound or a death the ledger does not show, do NOT add it. Enemies the ledger took down are already removed — never re-add or update them.",
          "- Everything OUTSIDE the round is still yours: looting, dialogue consequences, new arrivals, statuses that end after the fight, time, bonds, EXP for a won fight, threads."
        ] : [],
        // Legacy combat turns get a tightened section: the clash engine
        // decided the outcomes, so the tracker's job is exact sheet math.
        ...!contest && hadCombatThisTurn() ? [
          "",
          "COMBAT ROUND ACCOUNTING — the game system resolved an opposed combat round this turn (see <combat_round> in GAME SYSTEM RESULTS):",
          "- The clash tiers and dice are GROUND TRUTH: they already decided who hits and how well. Never re-roll, re-decide a winner or contradict an outcome line — your job is translating the decided outcomes into sheet numbers.",
          // Identity binding: narrative wording must never re-target a tier.
          `- BIND OUTCOMES BY NAME: each tier's actor= and versus= names are the EXACT tracked actors — match them against the snapshot verbatim. Narrative descriptors ("the last Rupture", "the wounded beast") never redefine which actor a tier refers to; when the narration's wording disagrees with the tier names, the tier names win.`,
          // Damage math as an ordered pipeline (Base > Roll > Buffs >
          // Debuffs > Stats > Extras > Final) so the tracker reasons
          // term by term instead of emitting a single guessed number.
          "- Compute every damage number through the SAME pipeline, in order — reason term by term, then report the FINAL as ONE arithmetic expression in the delta:",
          "  1. BASE — the move's raw damage: the weapon/skill/moveset damage term from the attacker's sheet, taken as-is (tier scaling comes next, in ROLL).",
          "  2. ROLL — the decided outcome from GAME SYSTEM RESULTS as its own term: tier quality and any rolled damage numbers (Critical Success full force, Success solid, Failure a graze, Critical Failure a fumble).",
          "  3. BUFFS — attacker's active bonuses: damage-boosting passives, favorable status modifiers (+X), situational upsides the outcome line grants (flanking, elevated ground).",
          `  4. DEBUFFS — attacker's penalties: negative status modifiers, wound/exertion degradation, conditional passives that do NOT apply ("+2 damage below half HP" only counts while the attacker is actually below half HP — check the current values).`,
          "  5. STATS — the relevant attribute converted into its sheet-stated contribution (STR for melee, DEX/PER for ranged, MAG for casting...).",
          "  6. EXTRAS — defender-side factors from the DEFENDER's sheet: mitigation (armor-like resources, damage-reduction passives), resistances or immunities; a Critical Success from the outcome may ignore some of these.",
          '  7. FINAL — sum the terms in order into one expression, e.g. delta="-(4*1.5+2-1+3-2)" = (base × roll) + buffs − debuffs + stats − defender extras. The engine resolves it exactly — never pre-sum or guess.',
          "- Scale by tier: Critical Success lands the full computed damage (armor-piercing when the outcome says so); Success lands it after mitigation; Failure is a graze or a wasted swing (little or no damage — but resources the attempt cost still count); Critical Failure backfires, landing damage or costs on the actor who failed.",
          "- Statuses are part of the accounting: when the outcome lines show a status landing (bleeding, staggered, slowed), report it with <set_statuses> AND apply its listed stat modifiers through <change_values>; re-check the sheets for modifiers that change the math (a blinded attacker, a slowed defender).",
          "- HP thresholds have consequences: a defender pushed below ~25% HP gains a fitting degradation status; a resource reaching its minimum (or an outcome line describing a lethal blow) triggers <knockouts> or <deaths> per the lethality rules — never leave a 0-HP actor standing on the sheet.",
          "- BOTH directions, EVERY combatant: enemy hits on the player, allies and NPCs are accounted with the same sheet-derived rigor as party hits on enemies. Every combatant who used a skill pays its cost this turn (<use_skills> + matching <change_values>/<remove_items>), and combat exertion (dodging, casting, grappling, sprinting) depletes Stamina/Mana/Ammo-like resources even when the narration does not count them.",
          // Report-once: the same spend seen in two injection blocks is one debt.
          `- PAY ONCE: a spend already committed in GAME SYSTEM RESULTS (a <skill_use> cost note, a clash outcome line like "Sidearm Rounds -2") is reported exactly once — never again because the sheet's (cost: ...) shows the same price, and never skipped because a <resource>/<character_stat> readout happens to mirror the snapshot value.`
        ] : [],
        "",
        "RESOURCE SPENDING — the sheet moves whenever the fiction consumes something, not only on damage:",
        "- When the exchange shows a character USING, consuming or depleting anything tracked on their sheet — firing a weapon (Ammo), casting magic without a tracked skill (Mana), sprinting, climbing or fighting (Stamina), eating from their own supplies (Food/Rations), drinking, burning fuel, spending their own money — report the loss with <change_values>.",
        "- Non-combat depletion is bookkeeping too: a meal, a night's rest interrupted by watch duty, a long trek, a crafting session, a bought round of drinks. If the narration shows the resource being spent, the sheet must move — even when no number is stated. Estimate the amount from the setting's scale (a meal is a meal, not half the larder).",
        "- Recovery counts as well: rest, healing, meals, refills and purchases restore or raise tracked resources — report those with <change_values> too (positive delta or absolute value).",
        "- An exchange with real action almost always moves SOMETHING on the sheets. An empty report is for genuinely static scenes (pure conversation, no stakes, no exertion) — not the default.",
        "",
        "DYNAMIC STAT MODIFIERS — snapshot attribute/resource values are BASE values: when a transformation/stance/passive/item bonus becomes active THIS exchange, report its modifiers as <change_values> deltas (plus <set_statuses> when trackable); reverse them when it ends; never re-apply a boost already active in the snapshot.",
        "",
        ...on.shared ? [
          "SHARED RESOURCES — the party-wide <shared> entries (money, food, supplies):",
          "- The pre-pass transaction engine pays for what the PLAYER'S ACTION implied BEFORE the story ran; its payments appear in GAME SYSTEM RESULTS as <transaction> lines and are ALREADY applied — NEVER re-report them.",
          `- For consumption or gains the exchange shows that the game system did NOT process (the story engine narrated a purchase, a toll, a meal from party supplies, loot split into the party purse), report it with <change_values><shared name="..." delta="..."/></change_values>. Estimate the amount from the setting's scale; spending is capped at the current value automatically.`,
          ""
        ] : [],
        "Available blocks:",
        '<change_values><char>Name</char><resource name="HP" delta="-12"|value="45"/><attribute name="STR" delta="1"/></change_values>',
        ...on.shared ? ['<change_values><shared name="Dinheiro" delta="-6"/></change_values>'] : [],
        '<set_attributes><char>Name</char><attribute name="STR" value="14"/></set_attributes>',
        '<set_traits><char>Name</char><trait name="Clothing" value="Soaked travel cloak over a torn shirt"/></set_traits>',
        ...on.items ? [
          '<add_items><char>Name</char><item name="Rope" qty="1" description="..."/></add_items>',
          '<remove_items><char>Name</char><item name="Ammo" qty="3"/></remove_items>'
        ] : [],
        ...on.custom ? ['<update_custom><entry name="Seeds" value="Sprouting" description="..."/></update_custom>'] : [],
        ...on.statuses ? [
          '<set_statuses><char>Name</char><status name="Dazed" modifiers="Aim -2" effect="..."/></set_statuses>',
          '<clear_statuses><char>Name</char><status name="Dazed"/></clear_statuses>'
        ] : [],
        ...on.skills ? ['<use_skills><char>Name</char><skill name="Fireball"/><skill name="Dash"/></use_skills>'] : [],
        ...s.feature_warnings ? ['<warnings><warning name="Food" text="You have about two days of food left."/><warning_clear name="Food"/></warnings>'] : [],
        '<threads><thread name="Fuel trip" text="Left town with 40L fuel; ~120 km driven so far" ref="started when leaving town"/><thread_clear name="Fuel trip"/></threads>',
        '<enemies><enemy action="add" name="Goblin"><resource name="HP" value="30" max="30"/><passive name="Brutal" description="+2 damage below half HP"/></enemy><enemy action="update" name="Goblin"><resource name="HP" delta="-7"/><status name="Wounded" modifiers="Aim -2"/></enemy><enemy action="remove" name="Goblin" reason="defeated"/></enemies>',
        '<transfer><move name="Kael" to="enemy" reason="betrayed the party"/><move name="Goblin Scout" to="party" reason="swore loyalty after being spared"/></transfer>',
        '<renames><rename from="Kael" to="Sir Kaelen" reason="knighted by the baron"/></renames>',
        ...rotation ? ['<scene_cast><leave name="Kael" reason="stayed behind at the camp"/><join name="Mara" reason="caught up with the group at the gate"/></scene_cast>'] : [],
        ...spawnReview ? ['<new_characters><char name="Kael" kind="party" details="wounded knight the party rescued, stoic and dry-humored" level="3"/><char name="Goblin Chief" kind="enemy" details="scarred veteran leading the warband, brutal close-quarters fighter"/></new_characters>'] : [],
        ...s.feature_death !== false ? ['<deaths><death char="Name" reason="short cause of death"/></deaths>'] : [],
        '<knockouts><ko char="Name" reason="short cause"/><ko_clear char="Name"/></knockouts>',
        ...routerHeatOn() ? ['<router state="cold"/>'] : [],
        ...bonds ? ['<bonds><bond_thread char="Mara" name="Rooftop night" effect="Affection +4, Trust +2" ends="if Dain tells anyone">After the raid Mara and Dain shared a bottle on the roof; Dain sang badly, Mara laughed and asked him to keep the night between them.</bond_thread><bond_end char="Mara" name="Broken promise"/><bond_stage char="Mara" to="Friend"/></bonds>'] : [],
        ...prog ? ['<grant_exp><char>Name</char><exp amount="25"/></grant_exp>'] : [],
        ...chrono ? [
          '<chrono><clock_update days="0" hours="0" minutes="3"/>' + (chrono.schedules_on ? '<new_schedule owner="Name" date="MM/DD/YYYY">\n07:00 wakes up in the loft above the forge\n07:30 breakfast with Mara at the inn\n</new_schedule>' : "") + (chrono.plans_on ? '<plan_new title="Dinner with Mara at the Gilded Goose" date="MM/DD/YYYY" time="19:00">She invited the player; she is cooking</plan_new><plan_update title="Exact title" date="MM/DD/YYYY" time="20:00"/><plan_resolve title="Exact title" outcome="kept"/>' : "") + "</chrono>"
        ] : [],
        "",
        // Numeric values: shared guidelines — the parser resolves pure math
        // exactly and rolls true-RNG dice (core/valueResolver.js), so the LLM
        // can report auditable terms and delegate randomness to the engine.
        valueGuidelines(),
        ...s.feature_warnings ? ["Use <warnings> ONLY for imminent, concrete needs the player should prepare for (supplies running out, deadlines, approaching dangers). Keep warning text under 15 words. Clear a warning when its cause is resolved. Do not re-emit unchanged warnings every turn."] : [],
        'Use <threads> to leave notes to yourself about UNTRACKED or UNFINISHED things the formal containers cannot hold: ongoing trips (fuel/money spent so far), half-done actions, unresolved behavior, or secrets that must stay hidden from the player. ALWAYS record where/when it started (ref) so you can compare progress later ("started when leaving town", "day 2 of the siege"). Update the thread as things progress; clear it (thread_clear) as soon as it is finished or irrelevant. Threads are invisible to the player and never injected into the story prompt — the pre-pass decides what the story needs to know.',
        'Use <enemies> when enemies or threats appear in the scene: action="add" to introduce one (with its HP resource and notable passives/skills), nested <resource>/<status> tags or hp_delta to update it, and action="remove" AS SOON AS an enemy stops being relevant (defeated, fled, scene moved on) — removed enemies are archived and automatically restored with their last state if they return. An enemy at 0 HP or clearly destroyed/slain in the exchange MUST be removed in this same reply — never leave a dead enemy tracked. CLEANUP RULE: if the SNAPSHOT ITSELF already shows an enemy at 0 HP on its lethal resource, remove it with reason="cleanup — already at 0 HP" — report no damage for it and grant no EXP: it died in a previous turn and only the removal was missed. You may also damage enemies with <change_values><char>EnemyName</char>.',
        'Use <transfer> ONLY when a tracked actor CHANGES SIDES OR TRACKING STATUS in the exchange: <move name="..." to="enemy|party|roster"/> moves them with their full sheet (party member defects to the enemy side, enemy is recruited or spared and joins the party, active character benched to the roster, roster ally joins the party). One <move> per change, with a short reason. Never use it for deaths (<deaths>) or temporary knockouts (<knockouts>) — and only for names already in the snapshot.',
        ...rotation ? [
          `SCENE CAST — the party (<char> entries) is the cast physically present in the scene WITH the player's character; the bench (<roster>, <char roster="present">) holds everyone else, full sheets kept. Keep it current with <scene_cast>:`,
          `- <leave name="..."/> for every party character who is NOT with the player's character at the end of the CURRENT EXCHANGE: they left, stayed behind, were sent elsewhere, or the player moved on to a place/scene without them. Judge presence, not dialogue: someone silent but still in the room stays; someone only talked ABOUT, remembered or contacted from afar is not present.`,
          `- <join name="..."/> for every benched character who is now physically with the player's character (arrived, was met, came along). The party holds at most ${cap}; when it is full, add a <leave> for whoever is least involved before a <join>.`,
          `- Never for the player's own character, for characters marked pinned="true", or for deaths/knockouts/defections (<deaths>, <knockouts>, <transfer>). Report only changes — omit <scene_cast> when the cast did not change. Names exactly as in the snapshot.`
        ] : [],
        `Use <renames> when the exchange shows a tracked actor's NAME actually changing (a title granted, a cover dropped, an alias becomes their real name): <rename from="..." to="..."/> — The new name must NOT already be tracked, and only for names already in the snapshot. Do NOT rename for passing nicknames or pronoun shifts — only when the story makes the new name the actor's actual tracked name.`,
        ...spawnReview ? [
          'Use <new_characters> when a NEW named character or enemy clearly enters the scene and matters beyond this exchange: one <char> per newcomer with kind="party" (a potential companion or recurring NPC) or kind="enemy" (a hostile threat), a short details brief (role, appearance, combat style, what makes them different) and their level when progression is active. Never re-emit names already in the state snapshot. When you report a new enemy here, skip the <enemies> add — the player reviews and builds the full sheet from your brief; keep <enemies> for updates and removals.'
        ] : [],
        ...routerHeatOn() ? [
          'Use <router> to pace the PRE-PASS: a separate call that judges each player action before the story (rolls, payments, fights). <router_state> below the snapshot says whether it is hot (judging every action) or cold (asleep, actions run unjudged). <router state="cold"/> when the scene settles into a stretch where nothing needs judging (casual talk, downtime, safe travel, intimacy). <router state="hot"/> as soon as tension builds (a threat shows up, a confrontation, a risky or costly action is coming). Report only a change — omit it when the state already fits.'
        ] : [],
        "Use <set_traits> when the exchange CHANGES one of a character's tracked <traits> (free-text details such as Clothing, Appearance, Mood, Location): write the full NEW text, short and concrete, replacing the old one. Only names already in that character's <traits>; never re-emit unchanged text.",
        ...on.statuses ? ["Use <set_statuses> for TEMPORARY per-character conditions (Dazed, Drunk, Inspired...). When a status lands, also apply its listed stat modifiers through <change_values>; when the condition ends, remove the modifiers with a matching <change_values> and clear the status with <clear_statuses>. Do not use statuses for permanent traits (passives) or party-wide gimmicks (custom)."] : [],
        'Use <knockouts> when a character is clearly unconscious or incapacitated but NOT dead — non-lethal defeat, blunt trauma to the head, choking, blood loss, drugging, electrocution, exhaustion, a spell that drops them. Do NOT hesitate to knock out human characters, allies or the player character when the fiction calls for it: being beaten unconscious is a normal game outcome, not something to shield anyone from. <ko char="Name" reason="..."/> knocks them out, <ko_clear char="Name"/> when they regain consciousness (rest, recovery, a timeskip). Write the reason bluntly and concretely ("choked out in a headlock", "cracked skull on the pavement", "drugged wine") — never a vague euphemism. A character with state="ko" cannot act until cleared — do not report actions, skill use or EXP for them.',
        ...bonds ? [
          "BONDS — the snapshot's <bonds> track where each NPC stands with the PLAYER'S character: bars 0-100 (defined per scenario), a stage (Stranger, Neutral, Known, Friend, Best friend, Crush, Wary, Hostile) and the open threads between them. Never a bond for the player's own character, never between NPCs.",
          '- Bars NEVER move directly: every change is a THREAD — <bond_thread> with a short handle as name, effect="Bar +N, Bar -N" (bar names exactly as in <bonds>, 1-15 each, most beats 2-6; big swings only for real turning points), an optional ends="condition that would resolve it", and as the body ONE sentence (under 30 words) of what happened. The system applies the effect ONCE.',
          '- The thread sentence is shown to the story writer as a memory, so: THIRD PERSON with both characters BY NAME (never "you", "I" or "the player"); concrete small details (what they talked about, how the character behaved, where); no feeling words and no instructions. Good: "Mara and Dain slept together at the inn three nights ago; Mara left before dawn and neither has brought it up." Bad: "Mara feels conflicted about you."',
          "- Report a thread only when the exchange gives a CONCRETE reason (a kindness, a betrayal, a promise, intimacy, flirting that lands or falls flat, being pushed or given space) — quiet scenes change nothing. When an open thread develops, re-emit it with the SAME name, the updated sentence and the new total effect; never stack near-duplicates. At most four stay open per character.",
          "- <bond_end> ONLY when the thread is genuinely resolved in the exchange (an apology accepted, the secret out in the open): its effect is taken back. Threads that stop mattering settle into the bars on their own — never end one just to tidy the list.",
          `- <bond_stage char to="Stage"/> levels the relationship up — ONLY to a stage listed in that bond's eligible="..." (the bars allow it), and ONLY when the exchange shows the character accepting that standing. Eligible is permission, not a cue: close friends do not become a Crush because the bars allow it; the story has to show it. Moving DOWN (or to Wary/Hostile after a real rupture) needs no eligibility. Never re-emit the current stage.`,
          '- A bond with graduated="true" is settled: keep reporting threads only for real ruptures or major turns.'
        ] : [],
        ...chrono ? [
          "TIME — the snapshot's <chrono> holds the world clock" + (chrono.schedules_on ? chrono.schedules_party ? ", the day's schedule of everyone present" : ", the player's schedule for the day" : "") + (chrono.plans_on ? " and the plans already made" : "") + ". EVERY report contains one <chrono> block with exactly one <clock_update>, even when nothing else changed.",
          '- When <chrono clock="unset">, set the clock ONCE with absolute values inferred from the story: <clock_update date="MM/DD/YYYY" time="HH:MM"/> (a real year, 24h time; default 12:00). Otherwise NEVER write date/time: report only the time that PASSED during the CURRENT EXCHANGE as days/hours/minutes (0 is valid).',
          '- MINUTES ARE THE DEFAULT: an exchange of dialogue and small actions takes 1-5 minutes. Hours only when the text explicitly skips time (travel, training, waiting, a scene break); days only for an explicit day change (sleeping, "the next morning"). An eventful scene is not a time skip.',
          ...chrono.schedules_on ? [
            `- <new_schedule> for every <schedule missing="true"> owner, and for every listed owner when your clock_update crosses into a new calendar date: date = the date AFTER the advance, 8-15 lines "HH:MM activity" from waking to sleep, each concrete (task, place, company, purpose) and rooted in the character's role and habits` + (chrono.plans_on ? ", with every <plan> of that date at its time" : "") + ' — never filler like "busy all day". Never write schedules for characters not listed.',
            "- An existing day is STABLE: revise it ONLY when the exchange makes the plan clearly impossible or obsolete (a trip, an injury, an arrest, an appointment made or cancelled, a night spent elsewhere). A revision is a full <new_schedule> for the same date that replaces the whole day: keep the past slots and every slot that still holds word for word, change only what the story broke. Never revise to rephrase, reorder, add detail or reflect small deviations — the character is simply running late or improvising."
          ] : [],
          ...chrono.plans_on ? [
            '- <plan_new> for casual arrangements the story makes EXPLICIT: an appointment, a date, a promise to meet, call back or bring something, an event someone expects (dinner on Sunday, sparring at dawn, her birthday on the 12th). Only when it is proposed AND accepted, or announced — never invent plans, never goals, quests or ambitions (those are <threads>), never something that happens within the current scene. title = what, with whom, where, in a few words. date = the actual date counted from the clock ("Sunday" = the coming Sunday); omit time when none was set; omit date only when no day was set ("next time we meet").',
            '- <plan_update> when a plan is moved or its details change. <plan_resolve> with outcome="kept" once it happened, "missed" when its time passed without it, "cancelled" when it was called off — a plan marked overdue="true" must be resolved in this report. Titles must match the snapshot EXACTLY.'
          ] : []
        ] : [],
        ...s.feature_death !== false ? [
          `LETHALITY — be realistic about damage and health. Do NOT soften outcomes to protect characters: wounds have consequences, and a resource reaching its minimum (or a clearly unsurvivable blow shown in the exchange) means DEATH — for the player character, allies, human NPCs and bystanders just as much as for monsters. Nobody is plot-armored: a knife to the throat kills a king, a fall kills a child NPC, an ambush kills an ally. When a character or ally dies, report it with <deaths><death char="Name" reason="short cause"/></deaths>. Write the cause concretely and without euphemism — "run through by the bandit's spear", "throat slit", "burned alive in the collapsing house", "bled out from a gut wound" — graphic accuracy is correct bookkeeping, not gratuitousness. A character survives a lethal hit ONLY if one of their listed skills or passives (not on cooldown) explicitly says otherwise (a revive, an undying passive). Never invent a rescue the scene and sheets do not support, never fudge a death into a 'critical injury' to spare the player, and never ask permission before reporting a death. Enemies die via <enemies action="remove" reason="slain">. A character marked dead in the snapshot stays dead — never report actions, healing or EXP for them.`
        ] : [],
        ...on.skills ? [
          `Use <use_skills> whenever a character ACTIVELY used one of their listed skills during the exchange: one <skill name="..."/> per skill used, scoped with <char>. This includes ENEMIES — report an enemy's skill use exactly the same way (<use_skills><char>EnemyName</char><skill name="..."/></use_skills>). The system starts cooldowns automatically — NEVER report or compute cooldowns yourself, and NEVER report a skill marked on_cooldown (it could not have been used). Passives are always active: never report them.`,
          `SKILL COSTS — a skill's (cost: ...) shown in the snapshot is the price of using it, and it is ALWAYS paid when the skill is used, even when the narration does not dwell on it. Whenever you report a skill use, also report its payment with the matching blocks: resource or attribute costs via <change_values>, temporary conditions via <set_statuses> (with their stat modifiers), consumed items via <remove_items>. Costs may be narrative (a memory, a favor, a lingering wound) — translate them into the closest tracked block, or a <thread> when nothing tracked fits. Pay each cost exactly once: the snapshot's current values are pre-payment, so the spend belongs to THIS report. When GAME SYSTEM RESULTS commits a concrete spend for that skill (a clash outcome line like "Sidearm Rounds -2"), the committed number REPLACES the sheet-generic (cost: ...) — never pay both.`
        ] : [],
        ...prog ? [
          'Use <grant_exp> when a character clearly EARNED experience during the exchange (overcoming a challenge, a victory, a meaningful accomplishment) — one <exp amount="..."/> per character, scoped with <char>. The system computes level-ups and skill points automatically — NEVER report or compute levels yourself. Grant EXP by your own accord, at a pace calibrated by the EXP GUIDELINES below; skip the block when nothing noteworthy happened.',
          "ATTRIBUTE MILESTONES are RARE narrative beats (a permanent injury, a breakthrough, divine favor) — most attribute growth comes from the PLAYER spending attribute points. Never raise attributes routinely or as a substitute for level-ups.",
          `HARD LEVEL CAP: ${Math.max(1, Math.trunc(Number(progression.getConfig().max_level) || 99))} — never report a level above it; the system clamps anyway, so oversized grants simply waste EXP.`,
          ...String(progression.getConfig().exp_guidelines || "").trim() ? [`EXP GUIDELINES (calibration for <grant_exp> amounts): ${progression.getConfig().exp_guidelines.trim()}`] : []
        ] : []
      ];
      const brief = scenarioBriefBlock();
      if (brief) lines.push("", brief);
      if (deep) {
        lines.push("", "<deep_context>", deep, "</deep_context>");
      }
      let custom = String(s.custom_instructions?.post || "").trim();
      if (custom) {
        try {
          const st = getContext();
          const charName = st.characters?.[st.characterId]?.name;
          custom = substituteParams(custom, { name2Override: charName });
        } catch (e) {
          console.warn("[Game Manager] custom instruction macro substitution failed:", e);
        }
        lines.push("", `<custom>
${custom}
</custom>`);
      }
      return lines.join("\n");
    }
    function buildUserPrompt(exchange, history = [], present = [], contest = "") {
      const injections = getLastInjections();
      const blocks = [];
      if (history.length) {
        blocks.push(
          "PRIOR CONTEXT (older messages — ALREADY PROCESSED, their changes are already in the snapshot; NEVER report changes from these):",
          ...history.map((m) => `${m.role}: ${m.text}`),
          ""
        );
      }
      blocks.push(
        "STATE SNAPSHOT (XML) — PRE-TURN GROUND TRUTH. Each GAME SYSTEM RESULTS block carries a FIXED ledger meaning — payment status comes from the BLOCK TYPE, never from comparing values against the snapshot (a readout can coincidentally equal the snapshot and still leave a payment owed):",
        "- <transaction> — ALREADY APPLIED: deducted before the story ran. NEVER re-report, never re-deduct.",
        ...contest ? [
          "- <roll> — OWED: the snapshot predates the roll. Apply EVERY damage, cost, status and kill the outcome commits — even when a shown value coincidentally equals the snapshot.",
          "- <combat_round> / <contest_ledger> — ALREADY APPLIED: the engine committed the round before the story ran. NEVER re-report anything the ledger lists."
        ] : [
          "- <roll> / <combat_round> — OWED: the snapshot predates the round. Apply EVERY damage, cost, status and kill the outcome lines commit — even when a shown value coincidentally equals the snapshot."
        ],
        "- <skill_use> — cost OWED: the snapshot still shows the pre-payment value. Report the use (<use_skills>) and pay its cost ONCE; a clash-committed number replaces the sheet-generic cost.",
        '- <resource> / <character_stat> / <skill_cooldown> / <skill_ready> (source="readout"), and "Note:" lines — READOUTS mirroring the snapshot for names and availability only. NEVER a payment record; they neither satisfy nor cancel a debt.',
        "- <action_rewrite> — context only: the player action the story actually ran with.",
        ...present.length ? [`- <char roster="present"> — a benched character who appears in this exchange: account their changes exactly like a party character's (same <char> scoping).`] : [],
        buildStateSummaryXml(present),
        ...routerHeatOn() ? [`<router_state>${routerCold() ? "cold" : "hot"}</router_state>`] : [],
        ""
      );
      if (injections || contest) {
        blocks.push("GAME SYSTEM RESULTS (injected into this turn's story prompt):", ...injections ? [injections] : [], ...contest ? [contest] : [], "");
      }
      blocks.push(
        "CURRENT EXCHANGE (the ONLY source of changes — report exactly what happens here, nothing else):",
        ...exchange.map((m) => `${m.role}: ${m.text}`),
        // Closing recency anchor at the VERY bottom of the full prompt.
        "Reminder: whatever else you write, deliver the report as the tool blocks listed in the instructions, each wrapped in its own <tag>...</tag> — those tags are what the system reads."
      );
      return blocks.join("\n");
    }
    async function runAgentPass(reason = "manual", mesId = null, generationType = "manual") {
      const s = gmSettings();
      if (!s.enabled || !s.auto_update) return 0;
      if (_running2) {
        logDebug("agent pass skipped — already running");
        return 0;
      }
      _running2 = true;
      const st = getContext();
      const now = mesId ?? Math.max(0, (st.chat?.length || 1) - 1);
      beginMessageLog(now);
      try {
        setPanelBusy(true);
        const recent = collectRecentMessages();
        const exchange = recent.slice(-CURRENT_EXCHANGE_MESSAGES);
        const history = recent.slice(0, -CURRENT_EXCHANGE_MESSAGES);
        if (bondsOn()) {
          captureSnapshot(now);
          stateManager.tickBonds(now, playerNames());
        }
        const present = presentRoster(stateManager.getData(), exchange.map((m) => `${m.role}
${m.text}`).join("\n"));
        const contest = gmSettings().feature_combat ? contestLedgerFor(now) : "";
        const messages = [
          { role: "system", content: await buildSystemPrompt(exchange, { contest }) },
          { role: "user", content: buildUserPrompt(exchange, history, present, contest) }
        ];
        const reply = await generateFor(reason === "manual" ? "manual" : "tracker", messages, { parts: {
          resources: true,
          attributes: true,
          traits: true,
          transfers: true,
          renames: true,
          knockout: true,
          threads: true,
          inventory: containerEnabled("inventory"),
          useSkills: containerEnabled("skills"),
          custom: containerEnabled("custom"),
          statuses: containerEnabled("statuses"),
          warnings: s.feature_warnings,
          progression: progression.isEnabled(),
          death: s.feature_death !== false,
          enemies: s.feature_enemies,
          rotation: s.feature_roster_rotation,
          bonds: bondsOn(),
          clock: chronoOn(),
          heat: routerHeatOn(),
          recruits: s.feature_character_creator && s.feature_spawn_review
        } });
        const blocks = parseToolBlocks(reply || "");
        logDebug(`[GM DIAG] agent pass (${reason}): reply length=${(reply || "").length}; parsed ${blocks.length} block(s): ` + (blocks.map((b) => `${b.type} [char=${b.char ?? "-"}] actions=${b.actions.length}`).join(" | ") || "NONE"));
        logDebug("[GM DIAG] agent pass raw reply:", reply);
        const st2 = getContext();
        const snapId = mesId ?? Math.max(0, st2.chat.length - 1);
        let applied = 0;
        if (blocks.length) {
          logDebug(`[GM DIAG] agent pass: capturing baseline snapshot for message ${snapId} (chat.length=${st2.chat.length})`);
          captureSnapshot(snapId);
          applied = applyToolBlocks(blocks, { now: snapId });
          await characterSpawner.finishEnemies();
          logDebug(`agent pass (${reason}): applied ${applied} change(s)`);
        } else {
          logDebug(`agent pass (${reason}): no changes reported`);
        }
        await checkEncounter(snapId, generationType, reply);
        const heat = applyRouterTag(reply);
        if (heat) {
          const note = heat === "hot" ? "🔥 The GM woke the router: actions are judged again." : "❄ The GM put the router to sleep: actions skip the pre-pass.";
          statusBubble.notify(note, 12e3, false);
          logNotification(note);
        }
        if (bondsOn()) {
          stateManager.reviewBondStages(snapId, playerNames());
          attachBondLines(snapId, exchange.map((m) => m.text).join("\n"));
        }
        captureSwipeState(snapId, st2.chat[snapId]?.swipe_id);
        setPanelBusy(false);
        return applied;
      } catch (e) {
        console.error("[Game Manager] agent pass failed:", e);
        setPanelBusy(false);
        return 0;
      } finally {
        commitMessageLog();
        _running2 = false;
      }
    }
    var MIN_REPLY_CHARS = 100;
    function updatesEnabled() {
      const s = extension_settings[extensionName];
      return !!(s.enabled && s.auto_update);
    }
    async function handlePostTurn(id, generationType = "normal") {
      const { chat } = getContext();
      const msg = chat[id];
      if (!updatesEnabled() || chat.length < 2 || !msg || msg.is_user || msg.is_system) return;
      if (msg.gm_quick && Number(msg.swipe_id ?? 0) === Number(msg.gm_quick.swipe ?? 0)) return;
      if (String(msg.mes ?? "").trim().length >= MIN_REPLY_CHARS) await runAgentPass("post_pass", id, generationType);
    }
    init_context();
    init_workerUI();
    function emit(html, duration, isHtml) {
      statusBubble.notify(html, duration, isHtml);
      logNotification(html);
    }
    function settings4() {
      return extension_settings[extensionName];
    }
    function allowed(category) {
      const s = settings4();
      return !!(s.enabled && s.notify_enabled && s[category]);
    }
    function actorAllowed(charId) {
      if (stateManager.getCharacter(charId)) return true;
      return !!settings4().notify_enemies;
    }
    function signed2(n) {
      const v = Math.trunc(Number(n) || 0);
      return v >= 0 ? `+${v}` : `${v}`;
    }
    function esc3(v) {
      return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    var hl = {
      name: (v) => `<span class="gm_n_name">${esc3(v)}</span>`,
      // actor names
      pos: (v) => `<span class="gm_n_pos">${esc3(v)}</span>`,
      // gains, heals, level-ups
      neg: (v) => `<span class="gm_n_neg">${esc3(v)}</span>`,
      // losses, damage
      val: (v) => `<span class="gm_n_val">${esc3(v)}</span>`,
      // tracked names / values
      dim: (v) => `<span class="gm_n_dim">${esc3(v)}</span>`
      // secondary info
    };
    function wrapMethod(obj, method, after, before) {
      const original = obj[method];
      obj[method] = function(...args) {
        let prev;
        try {
          if (before) prev = before(args);
        } catch (e) {
          console.error("[Game Manager] notification failed:", e);
        }
        const result = original.apply(obj, args);
        try {
          after(args, result, prev);
        } catch (e) {
          console.error("[Game Manager] notification failed:", e);
        }
        return result;
      };
    }
    function clip(v, max = 80) {
      const s = String(v ?? "").replace(/\s+/g, " ").trim();
      return s.length > max ? `${s.slice(0, max - 1)}…` : s;
    }
    function snapshotValues(list) {
      return new Map((Array.isArray(list) ? list : []).map((e) => [e, e?.value]));
    }
    function changedEntry(list, prev) {
      for (const e of Array.isArray(list) ? list : []) {
        if (!prev.has(e)) return { entry: e, old: null };
        if (String(prev.get(e) ?? "") !== String(e?.value ?? "")) return { entry: e, old: prev.get(e) };
      }
      return null;
    }
    function textChangeLine(owner, res) {
      const { entry, old } = res;
      const from = old != null && String(old).trim() ? `${hl.dim(clip(old))} → ` : "";
      return `${owner ? `${hl.name(owner)} · ` : ""}${hl.val(entry.name)}: ${from}${hl.val(clip(entry.value))}`;
    }
    var notifications = {
      init() {
        wrapMethod(stateManager, "applyDelta", ([charId, type, name, opts = {}], ok) => {
          if (opts?.silent) return;
          if (!ok || type !== "resource" && type !== "attribute") return;
          if (!allowed("notify_stats") || !actorAllowed(charId)) return;
          const char = stateManager.getSheet(charId);
          if (!char) return;
          const entry = char[type === "resource" ? "resources" : "attributes"]?.find((e) => String(e.name).toLowerCase() === String(name).toLowerCase());
          const hasDelta = opts.delta !== void 0 && opts.delta !== null && opts.delta !== "";
          const d = Math.trunc(Number(opts.delta) || 0);
          const change = hasDelta ? d >= 0 ? hl.pos(signed2(opts.delta)) : hl.neg(signed2(opts.delta)) : `→ ${hl.val(opts.value)}`;
          const now = entry ? hl.dim(` (now ${entry.value})`) : "";
          emit(`${hl.name(char.name)} · ${hl.val(name)}: ${change}${now}`, 14e3, true);
        });
        wrapMethod(stateManager, "updateTrait", ([charId], ok, prev) => {
          if (!ok || !prev || !allowed("notify_stats") || !actorAllowed(charId)) return;
          const char = stateManager.getSheet(charId);
          const res = char && changedEntry(char.traits, prev);
          if (res) emit(textChangeLine(char.name, res), 16e3, true);
        }, ([charId]) => snapshotValues(stateManager.getSheet(charId)?.traits));
        wrapMethod(stateManager, "updateCustom", (_args, ok, prev) => {
          if (!ok || !prev || !allowed("notify_stats")) return;
          const res = changedEntry(stateManager.getData()?.custom, prev);
          if (res) emit(textChangeLine("", res), 16e3, true);
        }, () => snapshotValues(stateManager.getData()?.custom));
        wrapMethod(stateManager, "addItem", ([charId, { name, qty = 1 } = {}], ok) => {
          if (!ok || !allowed("notify_items") || !actorAllowed(charId)) return;
          const char = stateManager.getSheet(charId);
          emit(`${hl.name(char?.name ?? "?")} gained ${hl.val(name)} ${hl.pos(`x${signed2(qty)}`)}`, 14e3, true);
        });
        wrapMethod(stateManager, "removeItem", ([charId, name, qty = null], ok) => {
          if (!ok || !allowed("notify_items") || !actorAllowed(charId)) return;
          const char = stateManager.getSheet(charId);
          emit(`${hl.name(char?.name ?? "?")} lost ${hl.val(name)}${qty != null ? ` ${hl.neg(`x${qty}`)}` : ""}`, 14e3, true);
        });
        wrapMethod(stateManager, "useSkill", ([charId, skillName], ok) => {
          if (!ok || !allowed("notify_skills") || !actorAllowed(charId)) return;
          const char = stateManager.getSheet(charId);
          emit(`${hl.name(char?.name ?? "?")} used ${hl.val(skillName)}`, 14e3, true);
        });
        wrapMethod(stateManager, "addEntry", ([characterId, type, overrides = {}]) => {
          if (overrides?.silent) return;
          if (type !== "skill" && type !== "passive") return;
          if (!allowed("notify_skills") || !stateManager.getCharacter(characterId)) return;
          const char = stateManager.getCharacter(characterId);
          emit(`${hl.name(char.name)} earned ${hl.val(type)}: ${hl.val(overrides.name ?? "?")}`, 16e3, true);
        });
        wrapMethod(progression, "grantExp", ([characterId, amount, opts = {}], result) => {
          if (opts?.silent) return;
          if (!result?.applied) return;
          if (!allowed("notify_progression") || !actorAllowed(characterId)) return;
          const char = stateManager.getSheet(characterId);
          if (!char) return;
          if (result.levels > 0) {
            const track = progression.trackOf(char);
            emit(`${hl.name(char.name)} reached ${hl.pos(`level ${track.level}`)}! ${hl.pos(`${signed2(amount)} EXP`)}, ${hl.dim(`${track.skill_points} skill point(s) available`)}`, 18e3, true);
          } else {
            emit(`${hl.name(char.name)} gained ${hl.pos(`${signed2(amount)} EXP`)}`, 14e3, true);
          }
        });
        wrapMethod(stateManager, "setState", ([idOrName, mode, reason, opts = {}], result) => {
          if (opts?.silent) return;
          if (!result || !allowed("notify_states") || !actorAllowed(result.id)) return;
          if (mode === "dead") {
            emit(`☠ ${hl.name(result.name)} has died${reason ? hl.dim(` — ${reason}`) : ""}`, 18e3, true);
          } else if (mode === "ko") {
            emit(`${hl.name(result.name)} was knocked out${reason ? hl.dim(` — ${reason}`) : ""}`, 16e3, true);
          } else {
            emit(`${hl.name(result.name)}: ${hl.val(mode)}`, 16e3, true);
          }
        });
        wrapMethod(stateManager, "clearState", ([idOrName, opts = {}], result) => {
          if (opts?.silent) return;
          if (!result || !allowed("notify_states") || !actorAllowed(result.id)) return;
          emit(`${hl.name(result.name)} recovered`, 14e3, true);
        });
        wrapMethod(stateManager, "updateStatus", ([charId, { name, modifiers } = {}], ok) => {
          if (!ok || !allowed("notify_states") || !actorAllowed(charId)) return;
          const char = stateManager.getSheet(charId);
          emit(`${hl.name(char?.name ?? "?")}: ${hl.val(name)} applied${modifiers ? hl.dim(` (${modifiers})`) : ""}`, 14e3, true);
        });
        wrapMethod(stateManager, "removeStatusByName", ([charId, name], ok) => {
          if (!ok || !allowed("notify_states") || !actorAllowed(charId)) return;
          const char = stateManager.getSheet(charId);
          emit(`${hl.name(char?.name ?? "?")}: ${hl.val(name)} ended`, 14e3, true);
        });
        const bondShifts = (shifts) => {
          const defs = bondDefs(stateManager.getData());
          return defs.filter((x) => shifts?.[x.id]).map((x) => (shifts[x.id] > 0 ? hl.pos : hl.neg)(`${x.name} ${signed2(shifts[x.id])}`)).join(" ");
        };
        const stageName = (key22) => stageDef(key22)?.name ?? key22;
        wrapMethod(stateManager, "applyBondStatus", ([charId], res) => {
          if (!res || !allowed("notify_bonds")) return;
          const char = stateManager.getSheet(charId);
          const verb = res.action === "new" ? "new thread" : "thread updated";
          const moved = bondShifts(res.shifts);
          emit(`${hl.name(char?.name ?? "?")} · ${verb}: ${hl.val(res.status.name)}${moved ? ` ${moved}` : ""}${res.settled ? ` ${hl.dim(`(${res.settled} settled)`)}` : ""}`, 16e3, true);
        });
        wrapMethod(stateManager, "applyBondStage", ([charId], res) => {
          if (!res || res.rejected || !allowed("notify_bonds")) return;
          const char = stateManager.getSheet(charId);
          emit(`${hl.name(char?.name ?? "?")} · ${hl.dim(stageName(res.from))} → ${hl.val(stageName(res.to))}`, 16e3, true);
        });
        wrapMethod(stateManager, "reviewBondStages", (args, moves) => {
          if (!allowed("notify_bonds")) return;
          for (const m of moves || []) {
            if (m.to) emit(`${hl.name(m.name)} · ${hl.dim(stageName(m.from))} → ${hl.val(stageName(m.to))}`, 16e3, true);
            if (m.graduated) emit(`${hl.name(m.name)} · ${hl.val(stageName(stateManager.getSheet(m.id)?.bond?.stage))} ${hl.dim("settled — no longer injected")}`, 14e3, true);
          }
        });
        wrapMethod(stateManager, "endBondStatus", ([charId], res) => {
          if (!res || !allowed("notify_bonds")) return;
          const char = stateManager.getSheet(charId);
          const moved = bondShifts(res.shifts);
          emit(`${hl.name(char?.name ?? "?")}: ${hl.val(res.status.name)} resolved${moved ? ` ${moved}` : ""}`, 14e3, true);
        });
        wrapMethod(stateManager, "setBondLabel", ([charId, label], ok) => {
          if (!ok || !allowed("notify_bonds")) return;
          const char = stateManager.getSheet(charId);
          emit(`${hl.name(char?.name ?? "?")} · relationship: ${hl.val(label)}`, 14e3, true);
        });
        wrapMethod(stateManager, "tickBonds", (args, settled) => {
          if (!allowed("notify_bonds")) return;
          for (const s of settled || []) {
            emit(`${hl.name(s.name)}: ${s.settled.map((n) => hl.val(n)).join(", ")} ${hl.dim("settled for good")}`, 12e3, true);
          }
        });
        wrapMethod(stateManager, "setClock", ([date, time, opts = {}], clock) => {
          if (opts?.silent || !clock || !allowed("notify_chrono")) return;
          emit(`🕑 Clock set: ${hl.val(`${weekday(clock)} ${clock.date} ${clock.time}`)}`, 14e3, true);
        });
        wrapMethod(stateManager, "advanceClock", ([minutes, opts = {}], res) => {
          if (opts?.silent || !res || !allowed("notify_chrono")) return;
          if (res.dayChanged) emit(`🌅 A new day: ${hl.val(`${weekday(res.to)} ${res.to.date}`)} ${hl.dim(`${res.to.time} (+${formatDuration(res.minutes)})`)}`, 16e3, true);
          else if (res.minutes >= 60) emit(`🕑 Time passes: ${hl.pos(`+${formatDuration(res.minutes)}`)} ${hl.dim(`→ ${res.to.time}`)}`, 14e3, true);
        });
        const when = (p) => planWhenText(p) || "no set day";
        wrapMethod(stateManager, "addPlan", ([fields, opts = {}], res) => {
          if (opts?.silent || !res?.created || !allowed("notify_chrono")) return;
          emit(`📅 New plan: ${hl.val(res.plan.title)} ${hl.dim(`(${when(res.plan)})`)}`, 16e3, true);
        });
        wrapMethod(stateManager, "updatePlan", ([title, fields, opts = {}], plan) => {
          if (opts?.silent || !plan || !allowed("notify_chrono")) return;
          emit(`📅 Plan changed: ${hl.val(plan.title)} ${hl.dim(`(${when(plan)})`)}`, 14e3, true);
        });
        wrapMethod(stateManager, "resolvePlan", ([titleOrId, outcome, opts = {}], plan) => {
          if (opts?.silent || !plan || !allowed("notify_chrono")) return;
          if (plan.status === "kept") emit(`📅 Plan kept: ${hl.pos(plan.title)}`, 14e3, true);
          else if (plan.status === "missed") emit(`📅 Plan missed: ${hl.neg(plan.title)}`, 16e3, true);
          else if (plan.status === "cancelled") emit(`📅 Plan cancelled: ${hl.neg(plan.title)}`, 14e3, true);
        });
        wrapMethod(stateManager, "applyRotation", (args, moved) => {
          if (!allowed("notify_states")) return;
          if (moved?.out?.length) emit(`To the roster: ${moved.out.map((n) => hl.name(n)).join(", ")}`, 14e3, true);
          if (moved?.in?.length) emit(`Back in the party: ${moved.in.map((n) => hl.name(n)).join(", ")}`, 14e3, true);
        });
        onDiceRoll(({ expr, total, detail }) => {
          if (!allowed("notify_dice")) return;
          emit(`🎲 Dice Rolled ${hl.val(expr)} ${hl.pos(`→ ${total}`)}${detail ? hl.dim(` (${detail})`) : ""}`, 16e3, true);
        });
        logDebug("notifications: wired to state mutations");
      }
    };
    function forTurn2(messages, generationType) {
      const tail = messages.at(-1);
      if (generationType === "normal" && tail && !tail.is_user && !tail.is_system && !tail.content && !tail.mes && !tail.swipe_id && messages.at(-2)?.is_user) {
        return messages.slice(0, -1);
      }
      return messages;
    }
    async function execute(host2, event2) {
      const post = event2.type === "post";
      const settings5 = host2.loaded.settings.data;
      settings5.deep_context_filter_by ??= settings5.deep_context_outlet_mode ? "book" : "outlet";
      for (const [key22, value] of Object.entries(defaultSettings)) {
        if (settings5[key22] === void 0) settings5[key22] = structuredClone(value);
      }
      if (!settings5.enabled) return {};
      if (!post) host2.loaded.info.chat = forTurn2(host2.loaded.info.chat, event2.generationType);
      const st = bind(host2);
      const last = st.chat.at(-1);
      if (post && (!settings5.auto_update || !last || last.id !== event2.messageId || last.is_user || last.is_system)) return {};
      stateManager.loadForChat();
      notifications.init();
      restoreInjectionRecord(st.chatMetadata.game_manager.lastInjection);
      if (post) {
        await handlePostTurn(st.chat.length - 1, event2.generationType);
      } else {
        st.turnConnection = event2.connectionId;
        for (const intent of event2.quickActions || []) setQuickAction(intent);
        if (event2.generationType !== "normal" || last?.is_user) await handlePreTurn(event2.generationType);
      }
      const result = post ? null : {
        autoInject: !!(settings5.auto_inject && settings5.feature_injection),
        party: gmSettings().feature_wi_ordering ? stateManager.getCharacters().filter((c) => c.name && c.state?.mode !== "dead").map(({ name, aliases }) => ({ name, aliases })) : [],
        lastId: last?.id,
        bonds: bondLines(),
        quick: takeQuickReply(event2.generationType),
        low: buildLowPriority(),
        high: consumeHigh()
      };
      if (!post) st.chatMetadata.game_manager.lastInjection = injectionRecord();
      return { data: snapshot("save"), result };
    }
    return __toCommonJS(workerGame_exports);
  })();
  return rules.execute(host, event);
}

// host/automation.js
var docKey = (user, session) => JSON.stringify([user, session]);
var gameKey = (user, chat) => JSON.stringify([user, chat]);
function automationHost({ send: send2, publish: publish2, load, save: save2, execute, call, uuid }) {
  const detached = /* @__PURE__ */ new Map(), active = /* @__PURE__ */ new Map(), queue = /* @__PURE__ */ new Map(), inputs = /* @__PURE__ */ new Map(), seen = /* @__PURE__ */ new Set();
  function route(user, session, chat) {
    const value = active.get(docKey(user, session));
    return value?.chatId === chat ? value : null;
  }
  function origin(event) {
    const { userId: user, chatId, generationType, frontendSessionId } = event;
    if (event.dryRun) return frontendSessionId;
    if (frontendSessionId) {
      detached.delete(gameKey(user, chatId));
      return frontendSessionId;
    }
    const candidates = [...active.values()].filter((doc2) => doc2.user === user && doc2.chatId === chatId && doc2.closedAt && Date.now() - doc2.closedAt < 5e3);
    if (candidates.length !== 1) return;
    const doc = candidates[0], key2 = gameKey(user, chatId);
    doc.closedAt = 0;
    const turn = { session: doc.session, generationType };
    detached.set(key2, turn);
    setTimeout(() => {
      if (detached.get(key2) === turn) detached.delete(key2);
    }, 6e5)?.unref?.();
    return doc.session;
  }
  function finishOrigin(event, user) {
    const key2 = gameKey(user, event.chatId), turn = detached.get(key2);
    if (event.frontendSessionId) return event.frontendSessionId;
    if (!turn || event.generationType !== turn.generationType) return;
    detached.delete(key2);
    if (route(user, turn.session, event.chatId)) return turn.session;
  }
  function receive(msg, user, session) {
    if (msg.type === "gameSession") {
      const key2 = docKey(user, session);
      clearTimeout(active.get(key2)?.expiry);
      if (msg.chatId) {
        for (const doc of active.values()) {
          if (doc.user === user && doc.chatId === msg.chatId && doc.expiry) doc.closedAt = 0;
        }
        active.set(key2, { user, session, chatId: msg.chatId, activeId: msg.activeId, personaId: msg.personaId });
      } else active.delete(key2);
      return true;
    }
    if (msg.type !== "gameInput") return false;
    const item = inputs.get(msg.token);
    if (item && item.user === user && item.session === session && item.chatId === msg.chatId) item.answer(msg.value);
    return true;
  }
  function disconnected(user, session) {
    const key2 = docKey(user, session), doc = active.get(key2);
    if (!doc || doc.expiry) return;
    doc.closedAt = Date.now();
    doc.expiry = setTimeout(() => {
      if (active.get(key2) === doc) active.delete(key2);
    }, 6e5);
    doc.expiry?.unref?.();
    for (const item of inputs.values()) {
      if (item.user === user && item.session === session && item.kind === "flush") item.answer({});
    }
  }
  function input(user, session, chatId, signal, kind, options, timeout, fallback) {
    if (signal.aborted || kind === "flush" && route(user, session, chatId)?.expiry) return Promise.resolve(fallback);
    return new Promise((resolve) => {
      const token = uuid();
      const answer = (value) => {
        if (!inputs.delete(token)) return;
        clearTimeout(timer);
        signal.removeEventListener("abort", stop);
        resolve(value);
      };
      const stop = () => answer(fallback);
      const timer = setTimeout(stop, timeout);
      inputs.set(token, { user, session, chatId, kind, answer });
      signal.addEventListener("abort", stop, { once: true });
      send2({ type: "gameInput", kind, options, timeout, token, chatId }, user, session);
    });
  }
  function run(event, signal) {
    const { userId: user, frontendSessionId: session, chatId } = event;
    const doc = route(user, session, chatId);
    if (!doc) return Promise.resolve(null);
    const post2 = event.type === "post", key2 = gameKey(user, chatId);
    const controller = new AbortController();
    const stop = () => controller.abort();
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) stop();
    const live = () => !controller.signal.aborted;
    const taskId = uuid();
    let missed = false, notice, briefs;
    const effect = (target, method, args) => {
      if (!live() || target === "panel") return;
      if (target === "spawn") {
        briefs = args[0];
        return;
      }
      if (target === "notice" && (method === "warning" || method === "error")) {
        notice = { method, text: String(args[0]).slice(0, 1e3) };
      }
      const current = route(user, session, chatId);
      if (!current || current.expiry) {
        missed = true;
        return;
      }
      send2({ type: "effect", taskId, chatId, target, method, args: JSON.parse(JSON.stringify(args)) }, user, session);
    };
    const runPass = async () => {
      if (!live() || !route(user, session, chatId)) return null;
      if (!doc.expiry) send2({ type: "processing", chatId, taskId, post: post2 }, user, session);
      const extra = await input(user, session, chatId, controller.signal, "flush", { post: post2, generationType: event.generationType }, 1500, {});
      if (!live() || extra?.skip || !route(user, session, chatId)) return null;
      const personaId = event.personaId || extra?.personaId || doc.personaId;
      const activeId = event.connectionId || extra?.activeId || doc.activeId;
      const loaded = await load(user, chatId, personaId);
      if (!live() || loaded.settings.data.enabled === false) return null;
      const host = {
        loaded,
        chatId,
        alive: live,
        activeConnection: () => activeId,
        changed() {
        },
        effect,
        ask: (q, ms) => input(user, session, chatId, controller.signal, "choice", q, ms, q.auto),
        call: (method, data, onChunk) => {
          if (!live()) throw new Error("Turn stopped.");
          return call(method, data, onChunk, user, session, chatId);
        }
      };
      const out = await execute(host, { ...event, quickActions: extra?.quickActions });
      if (!live() || !out.data) return null;
      const version = await save2(user, chatId, loaded.game.version, out.data, live);
      return { result: out.result, version };
    };
    const prior = queue.get(key2) || Promise.resolve();
    let timer;
    const limit = new Promise((resolve) => {
      const aborted = () => resolve(null);
      if (!live()) return aborted();
      controller.signal.addEventListener("abort", aborted, { once: true });
      if (!post2) timer = setTimeout(() => {
        effect("notice", "warning", ["The pre-story check reached Lumiverse’s time limit. Continuing without it."]);
        stop();
      }, 112e3);
    });
    const pass = prior.then(runPass).catch((err) => {
      effect("notice", "error", [String(err?.message || err)]);
      return null;
    });
    const job = Promise.race([pass, limit]).then((out) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", stop);
      stop();
      if (queue.get(key2) === job) queue.delete(key2);
      publish2({
        type: "processed",
        taskId,
        chatId,
        version: out?.version,
        post: post2,
        missed,
        messageId: event.messageId,
        briefs: out?.version ? briefs : void 0,
        notice
      }, user, session);
      return out?.result || null;
    });
    queue.set(key2, job);
    return job;
  }
  function post(event, user) {
    const session = event.frontendSessionId;
    if (!route(user, session, event.chatId)) return false;
    const key2 = JSON.stringify([user, event.chatId, event.generationId]);
    if (event.generationId) {
      if (seen.has(key2)) return true;
      seen.add(key2);
      if (seen.size > 512) seen.delete(seen.values().next().value);
    }
    const { messageId, chatId, generationType } = event;
    void run({ type: "post", messageId, chatId, generationType, userId: user, frontendSessionId: session });
    return true;
  }
  return { origin, finishOrigin, route, run, post, receive, disconnected };
}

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
var key = (user, document2, id) => JSON.stringify([user, document2, id]);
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
        if (event.user !== user || event.session !== session) continue;
        if (event.reply.type === "processed") send2({ ...event.reply, replayed: true }, user, session);
        else deliver(event);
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
async function save(path, userId, version, data, live) {
  const key2 = userId + "/" + path;
  const task = (writes.get(key2) || Promise.resolve()).catch(() => {
  }).then(async () => {
    const previous = await read(path, userId);
    if (previous.version !== version) throw new Error(path === "models.json" ? "Model choices changed in another tab. Reopen Models by feature before editing." : "Save changed in another tab. Reopen this chat before editing.");
    const next = { version: version + 1, data };
    await store.setJson(path + ".tmp", next, { userId });
    if (live && !live()) throw new Error("Turn stopped.");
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
var automated = automationHost({
  send,
  publish,
  execute: executeGame,
  uuid: () => crypto.randomUUID(),
  load: (userId, chatId, personaId) => request({ method: "load", chatId, personaId }, userId),
  save: (userId, chatId, version, data, live) => save(pathFor(chatId), userId, version, data, live),
  call(method, data, onChunk, userId, session, chatId) {
    if (method === "generate") return generate({ ...data, chatId }, userId, session, onChunk);
    if (method === "lore") return activated(chatId, userId);
    throw new Error("Unknown turn operation");
  }
});
api.onFrontendMessage(async (msg, userId, session) => {
  if (!msg || !userId || !session) return;
  if (automated.receive(msg, userId, session)) return;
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
  if (!ctx.chatId || !ctx.userId || !supported.has(ctx.generationType)) return ctx;
  const session = automated.origin(ctx);
  if (!session) return ctx;
  const worker = !ctx.dryRun && automated.route(ctx.userId, session, ctx.chatId);
  const result = worker ? await automated.run({ ...ctx, frontendSessionId: session }, signal) : await prepare(ctx, signal);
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
      publish({ type: "quick", chatId: chat.id, id, text, round }, ctx.userId, session);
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
  automated.disconnected(userId, frontendSessionId);
  for (const item of pending.values()) {
    if ((!userId || item.userId === userId) && item.session === frontendSessionId && !item.started) item.finish(null);
  }
});
api.on("GENERATION_ENDED", (event, userId) => {
  if (!userId || !supported.has(event.generationType)) return;
  const session = automated.finishOrigin(event, userId);
  if (!session || !event.messageId || event.error) return;
  event = { ...event, frontendSessionId: session };
  if (automated.post(event, userId)) return;
  const { generationId, chatId, messageId, generationType } = event;
  publish({ type: "post", generationId, chatId, messageId, generationType }, userId, event.frontendSessionId);
});
