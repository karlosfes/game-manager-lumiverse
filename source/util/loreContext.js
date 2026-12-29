// Lumiverse activates world books against the saved conversation.
import { getContext, extension_settings } from "../host/context.js";
import { extensionName } from "../core/constants.js";
import { logDebug } from "../core/debug.js";

const MAX_CARD_FIELD = 5000;
const MAX_NOTE = 6000;
const MAX_WI_CHARS = 40000;

async function getPersonaDescription() {
    return getContext().persona?.description || "";
}

async function activateWorldInfo(byBook) {
    try {
        const entries = await getContext().call("lore");
        const groups = Object.create(null);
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

// Original outlet rules or the world book filter used by existing installations.
export async function buildDeepContext(_extraText = "", opts = {}) {
    const st = getContext();
    const parts = [];

    // Character card — same access pattern as the reference implementation
    // (setup/AnotherExtensionIndex.js runPass): st.characters[st.characterId].
    const char = st.characters?.[st.characterId];
    logDebug(`loreContext: character lookup — characterId=${st.characterId}, found=${!!char}, `
        + `name=${char?.name || "(none)"}, description=${char?.description ? `${String(char.description).length} chars` : "empty"}`);
    if (char) {
        const cardLines = [
            char.name ? `<name>${char.name}</name>` : "",
            char.description ? `<description>${String(char.description).slice(0, MAX_CARD_FIELD)}</description>` : "",
            char.scenario ? `<scenario>${String(char.scenario).slice(0, MAX_NOTE)}</scenario>` : "",
        ].filter(Boolean);
        if (cardLines.length) parts.push(`CHARACTER CARD:\n${cardLines.join("\n")}`);
    }

    // User persona — name plus description (when set).
    if (st?.name1) {
        const personaLines = [`USER PERSONA: ${st.name1}`];
        const personaDesc = await getPersonaDescription();
        if (personaDesc) personaLines.push(personaDesc.slice(0, MAX_NOTE));
        parts.push(personaLines.join("\n"));
    }

    // Author's note.
    const note = st?.chatMetadata?.note_prompt;
    if (note) parts.push(`AUTHOR'S NOTE: ${String(note).slice(0, MAX_NOTE)}`);

    // World Info — gated by deep_context_outlet_mode: "off" skips activation
    // entirely (no lorebooks, no outlets). Outlets (named WI entry groups) are
    // filtered by the comma-separated deep_context_outlet_list — whitelist
    // keeps only listed names, blacklist drops listed names (empty = all).
    const s = extension_settings[extensionName] || {};
    const outletMode = String(s.deep_context_outlet_mode || "blacklist");
    // Wizard calls bypass the outlet filter when deep_context_wizard_show_all
    // is on — scenario / character / enemy generation sees ALL the lore.
    const showAll = !!opts.showAll && !!s.deep_context_wizard_show_all;
    let wi = "";
    let outletsText = "";
    if (outletMode !== "off" || showAll) {
        const result = await activateWorldInfo(s.deep_context_filter_by === "book");
        wi = result.wiText;

        const list = String(s.deep_context_outlet_list || "")
            .split(",").map(t => t.trim().toLowerCase()).filter(Boolean);
        const kept = [];
        for (const [name, contents] of Object.entries(result.outletEntries)) {
            const listed = list.includes(String(name).trim().toLowerCase());
            if (!showAll && (outletMode === "whitelist" ? !listed : listed)) {
                logDebug(`loreContext: outlet '${name}' dropped by ${outletMode} filter.`);
                continue;
            }
            const text = Array.isArray(contents) ? contents.join("\n") : String(contents || "");
            if (text.trim()) kept.push(`<outlet name="${name}">\n${text}\n</outlet>`);
        }
        outletsText = kept.join("\n\n").slice(0, MAX_WI_CHARS);
    }
    if (wi || outletsText) {
        parts.push(["WORLD INFO (activated):", wi, outletsText].filter(Boolean).join("\n"));
    }

    logDebug(`loreContext: deep context parts — card=${parts.some(p => p.startsWith("CHARACTER CARD"))}, `
        + `persona=${parts.some(p => p.startsWith("USER PERSONA"))}, `
        + `note=${parts.some(p => p.startsWith("AUTHOR'S NOTE"))}, `
        + `worldInfo=${wi ? `${wi.length} chars` : "none"}, `
        + `outlets=${outletsText ? "injected" : "none"} (mode=${outletMode}${showAll ? ", showAll" : ""}) `
        + `(characterId=${st?.characterId}, name1=${st?.name1 || "(none)"})`);
    return parts.join("\n\n");
}
