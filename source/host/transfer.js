// A portable save contains one campaign. Old message indices, local file
// paths, connection choices and unfinished wizard drafts are host-specific.
const object = v => !!v && typeof v === "object" && !Array.isArray(v);
function safeField(key, value) {
    if (["__proto__", "constructor", "prototype", "avatarFile"].includes(key)) return undefined;
    return value;
}
export function encodeCampaign(manager) {
    return JSON.stringify({
        format: "lumiverse-game-manager", version: 1,
        game_manager: { data: manager.data, features: manager.features }
    }, safeField, 2);
}
export function decodeCampaign(text) {
    const input = text.trimStart();
    let doc;
    try { doc = JSON.parse(input, safeField); }
    catch { doc = JSON.parse(input.split("\n", 1)[0], safeField); }
    if (doc?.format === "lumiverse-game-manager" && doc.version !== 1)
        throw new Error("Unsupported Game Manager save version.");
    const game = doc?.chat_metadata?.game_manager ?? doc?.game_manager ?? doc;
    const data = game?.data;
    if (!object(data) || !Array.isArray(data.characters))
        throw new Error("No game_manager.data found. Choose a Game Manager save or a SillyTavern JSONL chat with Game Manager metadata.");
    for (const key of ["characters", "enemies", "roster", "enemyArchive", "sharedResources", "custom", "warnings", "threads"]) {
        if (data[key] == null) continue;
        if (!Array.isArray(data[key]) || !data[key].every(item => object(item) && (item.name == null || typeof item.name === "string")))
            throw new Error("Invalid campaign section — " + key);
    }
    const sheets = [...data.characters, ...(data.enemies || []), ...(data.enemyArchive || []),
        ...(data.roster || []).map(r => r.sheet).filter(Boolean)];
    for (const c of sheets) {
        if (!object(c)) throw new Error("Invalid character sheet.");
        for (const k of ["skills", "attributes", "resources", "passives", "traits", "inventory", "statuses", "aliases"]) {
            if (c[k] == null) continue;
            if (!Array.isArray(c[k]) || !c[k].every(k === "aliases" ? v => typeof v === "string" : object))
                throw new Error("Invalid character field — " + k);
        }
    }
    return { data, features: object(game.features) ? game.features : undefined };
}
