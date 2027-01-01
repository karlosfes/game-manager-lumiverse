import { bind, snapshot } from "./context.js";
import { defaultSettings } from "../settings/settingsManager.js";
import { stateManager } from "../core/stateManager.js";
import { gmSettings } from "../core/features.js";
import { handlePreTurn } from "../core/triggerWatcher.js";
import { handlePostTurn } from "../inject/postTurn.js";
import { setQuickAction } from "../core/contest/quick.js";
import { takeQuickReply } from "../inject/quickBattle.js";
import { bondLines } from "../inject/bondLine.js";
import { buildLowPriority, consumeHigh, injectionRecord, restoreInjectionRecord } from "../core/injection.js";
import { notifications } from "../ui/notifications.js";
import { forTurn } from "./turns.js";

// A fresh module instance isolates the state manager, RNG and notification
// listeners for every pass. The host commits only a completed pass.
export async function execute(host, event) {
    const post = event.type === "post";
    const settings = host.loaded.settings.data;
    settings.deep_context_filter_by ??= settings.deep_context_outlet_mode ? "book" : "outlet";
    for (const [key,value] of Object.entries(defaultSettings)) {
        if (settings[key] === undefined) settings[key] = structuredClone(value);
    }
    if (!settings.enabled) return {};
    if (!post) host.loaded.info.chat = forTurn(host.loaded.info.chat, event.generationType);
    const st = bind(host);
    const last = st.chat.at(-1);
    if (post && (!settings.auto_update || !last || last.id !== event.messageId || last.is_user || last.is_system)) return {};
    stateManager.loadForChat();
    notifications.init();
    restoreInjectionRecord(st.chatMetadata.game_manager.lastInjection);
    if (post) {
        await handlePostTurn(st.chat.length-1,event.generationType);
    } else {
        st.turnConnection = event.connectionId;
        for (const intent of event.quickActions || []) setQuickAction(intent);
        if (event.generationType !== "normal" || last?.is_user) await handlePreTurn(event.generationType);
    }
    const result = post ? null : {
        autoInject: !!(settings.auto_inject && settings.feature_injection),
        party: gmSettings().feature_wi_ordering ? stateManager.getCharacters()
            .filter(c=>c.name && c.state?.mode !== "dead").map(({name,aliases})=>({name,aliases})) : [],
        lastId:last?.id, bonds:bondLines(), quick:takeQuickReply(event.generationType),
        low:buildLowPriority(), high:consumeHigh()
    };
    if (!post) st.chatMetadata.game_manager.lastInjection = injectionRecord();
    return {data:snapshot("save"), result};
}
