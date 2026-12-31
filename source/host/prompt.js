// Place only missing blocks in the in-memory story request. Leave the preset,
// chat, quiet model calls and any existing macro positions alone.
export function insertContext(messages, turn, generationType) {
    const bonds = new Map(turn.bonds || []);
    const out = [], breakdown = [];
    const has = text => messages.some(m => {
        const parts = Array.isArray(m.content) ? m.content : [m.content];
        return parts.some(p => String(p?.text ?? p ?? "").includes(text.trim()));
    });
    const missing = text => turn.autoInject && text?.trim() && !has(text);
    const low = missing(turn.low);
    const high = missing(turn.high);
    let first = messages.findIndex(m => m.sourceMessageId || m.role === "user");
    if (first < 0) first = messages.length;
    // Preserve the last user message or assistant prefill at the end.
    let last = messages.length;
    if (["user","assistant"].includes(messages.at(-1)?.role)) last--;
    first = Math.min(first, last);
    const add = (name,content) => {
        breakdown.push({ messageIndex:out.length, name });
        out.push({role:"system",content});
    };
    for (let i = 0; i <= messages.length; i++) {
        if (low && i === first) add("Game Manager · Context",turn.low);
        if (high && i === last) add("Game Manager · Turn",turn.high);
        if (i === messages.length) break;
        const msg = messages[i];
        out.push(msg);
        const line = bonds.get(msg.sourceMessageId);
        if (line && !(generationType === "continue" && msg.sourceMessageId === turn.lastId)) add("Bonds",line);
    }
    return breakdown.length ? { messages:out, breakdown } : messages;
}
