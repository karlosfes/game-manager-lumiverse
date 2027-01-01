// Only these presentation methods may be invoked by a worker pass.
import { statusBubble } from "../ui/statusBubble.js";
import { diceBubble } from "../ui/diceBubble.js";
import { combatBubble } from "../ui/combatBubble.js";
import { characterSpawner } from "../core/characterSpawner.js";
import { playRoll, playTierResult } from "../core/soundFx.js";
import { gmNotify } from "../core/debug.js";

const effects = new Map([
    ["status",[statusBubble,"show update result notify done close"]],
    ["dice",[diceBubble,"show addTier startRoll resolve resolveNoRoll close"]],
    ["combat",[combatBubble,"show showActions addEnemyActions update syncGroups setNotes resolveGroup startGroupRoll done close"]],
    ["sound",[{playRoll,playTierResult},"playRoll playTierResult"]]
]);
// Pace only playback. Saving the actual roll never depends on a browser timer.
let timer, playing;
const queued=[];
function drain(skipDelay=false) {
    clearTimeout(timer);
    timer=null;
    while (queued.length) {
        const {target,method,args,taskId}=queued.shift();
        const row=effects.get(target);
        if (target === "sound" && (skipDelay || document.hidden)) continue;
        row[0][method](...args);
        if (method === "playRoll") {
            playing=taskId;
            timer=setTimeout(drain,Math.min(10000,Math.max(0,Number(args[0]) || 0)));
            break;
        }
    }
}
export function effect({target,method,args,taskId}) {
    if (target === "notice") return gmNotify(args[0],method);
    const row=effects.get(target);
    if (!row || !row[1].split(" ").includes(method)) return;
    if (target === "status") return row[0][method](...args);
    if (timer && playing !== taskId) drain(true);
    queued.push({target,method,args,taskId});
    if (!timer) drain();
}
export function finished(msg,chat,idle) {
    if (msg.briefs) for (const brief of msg.briefs) characterSpawner.queueBrief(brief,true);
    const missed=msg.replayed || msg.missed;
    if (idle && (missed || !msg.version)) {
        drain(true);
        if (statusBubble.el && !statusBubble.el.is(".gm_status_done,.gm_note_only")) statusBubble.close(true);
        for (const bubble of [diceBubble,combatBubble]) {
            if (bubble.el && !bubble.el.hasClass("gm_dice_resolved")) bubble.close(true);
        }
    }
    if (!missed) return;
    if (msg.notice) gmNotify(msg.notice.text,msg.notice.method);
    const last=chat.at(-1);
    if (!idle || !msg.post || !msg.version || last?.id !== msg.messageId) return;
    const lines=last.gm_log?.[String(last.swipe_id ?? 0)];
    if (!Array.isArray(lines) || !lines.length || !Array.isArray(lines[0])) return;
    const title=lines[0].map(t=>t?.t || "").join("");
    statusBubble.notify(title+(lines.length>1 ? " · +"+(lines.length-1)+" more" : ""),4500,false);
}
export function choose(question,ms) {
    drain(true);
    return combatBubble.ask(question,ms);
}
export function stopEffects() {
    clearTimeout(timer);
    timer=null;
    queued.length=0;
    for (const [bubble] of effects.values()) bubble.close?.(true);
}
