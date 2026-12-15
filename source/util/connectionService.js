// Lumiverse per-request routing. An empty ID uses the active connection.
import { getContext } from "../host/context.js";
import { logDebug } from "../core/debug.js";

export function getConnectionProfiles(st = getContext()) {
    return st.profiles;
}

export function hasConnectionProfile(st, profileId) {
    if (!profileId) return true;
    return getConnectionProfiles(st).some(p => p.id === profileId);
}

export function getProfileNameById(st, profileId) {
    if (!profileId) return null;
    const profile = getConnectionProfiles(st).find(p => p.id === profileId);
    return profile ? profile.name : null;
}

// Resolves which profile id to use: the preferred one if valid, otherwise the
// currently selected profile, otherwise "" (same as current connection).
export function resolveConnectionProfile(st, preferredProfileId = "") {
    const selected = st.connectionId || "";

    if (preferredProfileId && hasConnectionProfile(st, preferredProfileId)) {
        return preferredProfileId;
    }
    if (preferredProfileId) {
        logDebug(`Requested profile '${preferredProfileId}' not found. Falling back to current profile.`);
    }
    if (selected && hasConnectionProfile(st, selected)) {
        return selected;
    }
    return "";
}

// Resolves which profile id to use for PRE-MASTER calls (dice/transactions):
// its own setting, falling back to the agentic profile, then selected/current.
export function resolvePremasterProfile(st, premasterProfileId = "", agenticProfileId = "") {
    const agentic = resolveConnectionProfile(st, agenticProfileId);
    if (!premasterProfileId || !hasConnectionProfile(st, premasterProfileId)) {
        return agentic;
    }
    return premasterProfileId;
}

// Resolves which profile id to use for the scenario build wizard (a less
// agentic, one-shot JSON call): its own setting, falling back to the
// pre-master chain.
export function resolveWizardProfile(st, wizardProfileId = "", premasterProfileId = "", agenticProfileId = "") {
    if (wizardProfileId && hasConnectionProfile(st, wizardProfileId)) {
        return wizardProfileId;
    }
    return resolvePremasterProfile(st, premasterProfileId, agenticProfileId);
}

// Resolves which profile id to use for the COMBAT AI passes (ally/enemy
// actions): its own setting, falling back to the pre-master chain.
export function resolveCombatProfile(st, combatProfileId = "", premasterProfileId = "", agenticProfileId = "") {
    if (combatProfileId && hasConnectionProfile(st, combatProfileId)) {
        return combatProfileId;
    }
    return resolvePremasterProfile(st, premasterProfileId, agenticProfileId);
}

//

// Resolves which profile id to use for DICE/CHANCE calls: its own setting,
// falling back to the pre-master chain.
export function resolveDiceProfile(st, diceProfileId = "", premasterProfileId = "", agenticProfileId = "") {
    if (diceProfileId && hasConnectionProfile(st, diceProfileId)) {
        return diceProfileId;
    }
    return resolvePremasterProfile(st, premasterProfileId, agenticProfileId);
}

// Resolves which profile id to use for AUTOMATIC ENEMY GENERATION (the
// spawn-review popup flow): its own setting, falling back to the wizard chain.
export function resolveEnemyCreationProfile(st, enemyProfileId = "", wizardProfileId = "", premasterProfileId = "", agenticProfileId = "") {
    if (enemyProfileId && hasConnectionProfile(st, enemyProfileId)) {
        return enemyProfileId;
    }
    return resolveWizardProfile(st, wizardProfileId, premasterProfileId, agenticProfileId);
}

export function sendRequestViaProfile(profileId, messages, { stream = false, onChunk } = {}) {
    return getContext().call("generate", { profileId, messages, stream }, onChunk);
}
