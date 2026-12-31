import { automation, gmSettings } from "./features.js";
import { stateManager } from "./stateManager.js";
import { progression } from "./progression.js";
import { generateCharacterProposal } from "./characterGenerator.js";
import { getContext } from "../host/context.js";
import { captureSnapshot, captureSwipeState } from "./snapshots.js";
import { gmNotify } from "./debug.js";

const tactics = ["ambusher", "duelist", "swarm leader", "disruptor", "ranged hunter", "guardian", "trapper", "berserker"];
const motives = ["defending a boundary", "looking for something lost", "stalking prey", "avenging a defeat", "guarding a secret", "desperate for supplies"];
const pick = list => list[Math.floor(Math.random() * list.length)];
const key = name => String(name || "").trim().toLowerCase();
let rolling = false;

export function encounterAvailable() {
    const s = gmSettings();
    return s.enabled && s.feature_enemies && !rolling && stateManager.getEnemies().length < automation().limit;
}

export function occupiedNames(data) {
    return new Set([data.characters, data.enemies, data.enemyArchive, data.roster].flatMap(group =>
        (group || []).flatMap(c => [c.name, ...(c.aliases || [])]).map(key)));
}

export async function rollEnemy(automatic = false) {
    if (!encounterAvailable()) throw new Error("Check tracking, the enemy limit and any pending roll.");
    const st = getContext(), data = stateManager.getData();
    const level = progression.isEnabled() ? Math.min(progression.getConfig().max_level || 99,
        Math.max(1, progression.partyLevel() + pick([-1,0,0,1]))) : null;
    const {theme} = automation();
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
        sheet = await generateCharacterProposal({name:"",details,level,kind:"enemy",feature:"randomEnemy",chatMessages:8});
    } finally { rolling = false; }
    if (!st.alive() || stateManager.getData() !== data || !encounterAvailable() ||
        (automatic && (!automation().encounters || !gmSettings().auto_update || data.contest?.active))) return null;
    const name = String(sheet?.name || "").trim();
    if (!name || !sheet.resources?.some(r => Number(r.value) > 0)) throw new Error("The encounter model returned an incomplete sheet. Check the Random enemy model.");
    if (occupiedNames(data).has(key(name))) throw new Error("That name is already in this campaign. Roll again for a new enemy.");
    const enemy = stateManager.addEnemy(name,sheet);
    if (level) enemy.progression = { ...progression.trackOf(enemy), level };
    stateManager.emitChange("random_enemy");
    if (!automatic) saveCurrentSwipe();
    gmNotify(name + " entered the scene.", "success");
    return enemy;
}

export function saveCurrentSwipe() {
    const chat = getContext().chat;
    const last = chat.at(-1);
    if (last && !last.is_user && !last.is_system) captureSwipeState(chat.length - 1,last.swipe_id);
}

// One chance per new exchange. A rerun restores the already rolled sheet
// instead of charging for another encounter or rolling away an existing one.
export async function checkEncounter(id, generationType, reply) {
    const st = getContext(), message = st.chat[id], data = stateManager.getData();
    if (!message || !st.alive() || !gmSettings().feature_enemies) return;
    if (generationType === "manual") {
        const saved = message.gm_encounter;
        if (saved?.enemy && saved.swipe === (message.swipe_id ?? 0) && !occupiedNames(data).has(key(saved.enemy.name))) {
            data.enemies.push(structuredClone(saved.enemy));
            stateManager.emitChange("encounter_restored");
        }
        return;
    }
    const config = automation();
    if (generationType !== "normal" || !config.encounters || message.gm_encounter || !st.chat[id-1]?.is_user ||
        data.contest?.active || !encounterAvailable() || !gmSettings().auto_update ||
        !/<[a-z_]+\b/i.test(String(reply || "")) || /<(?:enemies|new_characters)\b/i.test(reply)) return;
    const record = message.gm_encounter = { swipe:message.swipe_id ?? 0 };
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
