// Never edit saved books. Preserve the source ID if the host cannot
// add prompt-local candidates or an entry has persistent activation state.
export function partyActivation(entries, party, canAdd) {
    const matches = new Set(forceParty(entries, party));
    const forced = [], disabled = [], additionalEntries = [];
    for (const entry of entries) {
        if (!matches.has(entry.id)) continue;
        if (!canAdd || entry.sticky || entry.cooldown || entry.delay || entry.automation_id) {
            forced.push(entry.id);
            continue;
        }
        // Some releases omit optional defaults (notably exclude_greeting)
        // in the read DTO but require a fully populated additional entry.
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
        ...entry, id: "gm-party-" + entry.id, constant: true, probability: 100,
        priority: entry.priority + 100, order_value: entry.order_value + 100,
        role: entry.role ?? null, scan_depth: entry.scan_depth ?? null,
        comment: entry.comment ?? "", group_name: entry.group_name ?? "", keysecondary: entry.keysecondary ?? [],
        disabled: false, use_probability: false
    };
    for (const flag of ["selective", "group_override", "match_whole_words", "case_sensitive", "use_regex",
        "prevent_recursion", "exclude_recursion", "delay_until_recursion", "exclude_greeting"]) {
        out[flag] = !!out[flag];
    }
    for (const prop of ["position", "depth", "priority", "selective_logic", "group_weight", "order_value",
        "sticky", "cooldown", "delay"]) {
        if (!Number.isFinite(out[prop])) return null;
    }
    if (![null,"system","user","assistant"].includes(out.role) ||
        (out.scan_depth !== null && (!Number.isFinite(out.scan_depth) || out.scan_depth < 0)) ||
        (out.outlet_name != null && typeof out.outlet_name !== "string") ||
        typeof out.comment !== "string" || typeof out.group_name !== "string" ||
        !Array.isArray(out.keysecondary) || [...out.key,...out.keysecondary].some(k => typeof k !== "string")) return null;
    return out;
}

export function forceParty(entries, party) {
    return entries.filter(e => !e.disabled && ["global", "character"].includes(e.book_source)
        && wiSheetForEntry(e, party)).map(e => e.id);
}

function wiNorm(v) {
    return String(v ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

// Party sheet a WI entry is about, or null. Title first, then keys.
function wiSheetForEntry(entry, party) {
    const cands = [entry?.comment, ...(Array.isArray(entry?.key) ? entry.key : [])];
    for (const [i, cand] of cands.entries()) {
        const raw = String(cand ?? "").trim();
        // Regex keys (/.../flags) aren't names.
        if (!raw || /^\/.+\/[a-z]*$/i.test(raw)) continue;
        const n = wiNorm(raw);
        if (!n) continue;
        const exact = party.filter(c => wiNamesOf(c).some(x => wiNorm(x) === n));
        if (exact.length === 1) return exact[0];
        if (exact.length > 1) continue;
        // First or last name alone ("Lyra" for "Lyra Moonwhisper"): the TITLE
        // only, single words of 3+ letters. Keys are often loose words, and a
        // location key like "forest" must not claim "Forest Guardian".
        if (i > 0 || n.includes(" ") || n.length < 3) continue;
        const part = party.filter(c => wiNamesOf(c).some(x => {
            const w = wiNorm(x).split(" ");
            return w.length > 1 && (w[0] === n || w[w.length - 1] === n);
        }));
        if (part.length === 1) return part[0];
    }
    return null;
}

function wiNamesOf(c) {
    return [c.name, ...(Array.isArray(c.aliases) ? c.aliases : [])];
}

