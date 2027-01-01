// The rules engine can run without a screen. UI effects are one-way except
// for timed combat choices, which have the same default as the live panel.
import { getContext } from "./context.js";

function channel(target,methods) {
    const out = {};
    for (const name of methods.split(" ")) out[name] = (...args) => {
        getContext().effect(target,name,args);
        return out;
    };
    return out;
}

export const statusBubble = channel("status","show update result notify done close");
export const diceBubble = channel("dice","show addTier startRoll resolve resolveNoRoll close");
export const combatBubble = channel("combat","show showActions addEnemyActions update syncGroups setNotes resolveGroup startGroupRoll done close");
combatBubble.ask = (question,ms) => getContext().ask(question,ms);
export const playRoll = ms => getContext().effect("sound","playRoll",[ms]);
export const playTierResult = name => getContext().effect("sound","playTierResult",[name]);

// Attachments are restored by the normal UI from the saved gm_* records.
export function onMessageRendered() {}
export function registerAttachmentRestorer() {}
export function attachRollToMessage() {}
export function attachCombatToMessage() {}
export function attachContestToMessage() {}
