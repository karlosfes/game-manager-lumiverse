// Each open chat has its own instance of this module and the game engine.
let context;
export const extension_settings = {};
export function getContext() { return context; }
export function saveSettingsDebounced() { context.changed("settings"); }
export function substituteParams(text, { name2Override } = {}) {
    return text.replace(/{{user}}/gi, () => context.name1)
        .replace(/{{char}}/gi, () => name2Override || context.name2);
}

export function bind(host) {
    extension_settings.GameManager = host.loaded.settings.data;
    context = {
        ...host,
        chatMetadata: { game_manager: host.loaded.game.data.manager || {} },
        portraits: host.loaded.portraits, personas: host.loaded.personas,
        chat: [], getCurrentChatId: () => host.chatId,
        saveChat: () => host.changed("save"),
        saveMetadata: () => host.changed("save"),
        saveMetadataDebounced: () => host.changed("save"),
    };
    updateContext(host.loaded.info, host.loaded.game.data.records);
    return context;
}

export function updateContext(info, records = {}) {
    const existing = new Map(context.chat.map(m => [m.id, m]));
    const { persona, card, profiles, note } = info;
    const active = context.activeConnection();
    Object.assign(context, {
        persona, profiles, name1: persona?.name || "Player", name2: card?.name || "Narrator",
        characters: card ? [card] : [], characterId: 0,
        connectionId: active || profiles.find(p => p.is_default)?.id || "",
        // Preserve object identity for delete/rollback comparisons.
        chat: info.chat.map(m => Object.assign(existing.get(m.id) || {}, records[m.id] || {}, m))
    });
    context.chatMetadata.note_prompt = note;
}

export function snapshot(kind) {
    if (kind === "settings") return extension_settings.GameManager;
    const records = Object.create(null);
    for (const message of context.chat) {
        const entries = Object.entries(message).filter(([k]) => k.startsWith("gm_"));
        if (entries.length) records[message.id] = Object.fromEntries(entries);
    }
    return { manager: context.chatMetadata.game_manager, records };
}
