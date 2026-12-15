// Only affect this activation. Spindle supports forcing entries, not numeric order boosts.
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

