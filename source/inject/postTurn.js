import { extension_settings, getContext } from "../host/context.js";
import { extensionName } from "../core/constants.js";
import { logDebug } from "../core/debug.js";
import { runAgentPass } from "../core/agentRunner.js";
import { restoreSnapshot } from "../core/snapshots.js";

// Tiny replies ("...", "Ok.", short emotes) carry nothing worth tracking —
// skip the tracker instead of paying a full LLM call for them.
const MIN_REPLY_CHARS = 100;

function updatesEnabled() {
    const s = extension_settings[extensionName];
    return !!(s.enabled && s.auto_update);
}

// Manual run: reruns the tracker on the last AI message. The state is rolled
// back to that message's pre-message baseline first (if one exists), so the
// re-run starts clean instead of stacking on top of the previous tracker
// changes; runAgentPass then captures a fresh baseline before applying.
export async function manualRun() {
    const st = getContext();
    if (!updatesEnabled()) {
        logDebug("manual run skipped — agentic updates disabled");
        return 0;
    }
    const mesId = st.chat.length - 1;
    const msg = st.chat[mesId];
    if (!msg || msg.is_user) {
        logDebug("manual run skipped — no AI message found");
        return 0;
    }
    if (restoreSnapshot(mesId)) {
        logDebug(`manual run: state rolled back to pre-message baseline of ${mesId}`);
    }
    return runAgentPass("manual", mesId);
}

// Only the selected document receives a completed generation. Ignore a
// greeting, a short acknowledgement or a quick battle already accounted for.
export async function handlePostTurn(id, generationType = "normal") {
    const { chat } = getContext();
    const msg = chat[id];
    if (!updatesEnabled() || chat.length < 2 || !msg || msg.is_user || msg.is_system) return;
    if (msg.gm_quick && Number(msg.swipe_id ?? 0) === Number(msg.gm_quick.swipe ?? 0)) return;
    if (String(msg.mes ?? "").trim().length >= MIN_REPLY_CHARS) await runAgentPass("post_pass", id, generationType);
}
