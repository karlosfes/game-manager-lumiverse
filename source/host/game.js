// Live UI, manual actions, previews and compatibility with older workers.
import { effect, choose, finished, stopEffects } from "./liveEffects.js";
import { takeQuickActions } from "../core/contest/quick.js";
import { restoreInjectionRecord } from "../core/injection.js";
import { forTurn } from "./turns.js";
import { bindSaves } from "./saveUI.js";
import template from "../index.html";
import { bind, updateContext, snapshot, extension_settings } from "./context.js";
import { loadSettings, initSettingsListeners } from "../settings/settingsManager.js";
import { stateManager } from "../core/stateManager.js";
import { gmSettings } from "../core/features.js";
import { noteChat, restoreLastDeleted, restoreSwipeState } from "../core/snapshots.js";
import { mainPanel } from "../ui/mainPanel.js";
import { bubbleButton } from "../ui/bubbleButton.js";
import { hotbar } from "../ui/hotbar.js";
import { settingsUI } from "../ui/settingsUI.js";
import { notifications } from "../ui/notifications.js";
import { handlePreTurn } from "../core/triggerWatcher.js";
import { handlePostTurn } from "../inject/postTurn.js";
import { initBondLines, bondLines } from "../inject/bondLine.js";
import { initQuickBattle, takeQuickReply, recordQuickReply } from "../inject/quickBattle.js";
import { initRouterHeat } from "../inject/routerHeat.js";
import { initAttachmentRestore, cleanupAttachments, restore } from "../util/messageDom.js";
import { buildLowPriority, consumeHigh } from "../core/injection.js";
import { composerAnchor } from "./composer.js";

export async function start(host) {
    const st = bind(host);
    restoreInjectionRecord(st.chatMetadata.game_manager.lastInjection);
    const root = $("#gm_host").html(template);
    const panel = $("#gm_settings_block");
    const shell = $('<section id="gm_settings_shell" role="dialog" aria-label="Game Manager settings">').hide();
    const close = $('<button type="button" class="gm_close_settings" aria-label="Close settings">×</button>');
    root.append(shell.append(close, panel));
    close.on("click", () => shell.hide());
    panel.find(".inline-drawer > .inline-drawer-toggle").attr({role:"button", tabindex:0, "aria-expanded":"false"})
        .on("click", function () {
            const drawer = $(this).parent().toggleClass("gm_expanded");
            $(this).attr("aria-expanded", String(drawer.hasClass("gm_expanded")));
        }).on("keydown", function(e) {
            if (["Enter"," "].includes(e.key)) { e.preventDefault(); $(this).trigger("click"); }
        });
    panel.children(".inline-drawer").addClass("gm_expanded").children(".inline-drawer-toggle").attr("aria-expanded","true");
    function settings() {
        shell.show();
        close.trigger("focus");
    }
    $("#gm_settings_open").on("click", settings);
    $("#gm_choose_models, #gm_panel_models").on("click", host.showModels);
    await loadSettings();
    initSettingsListeners();
    settingsUI.init();
    bindSaves(host);
    notifications.init();
    mainPanel.init();
    bubbleButton.init();
    hotbar.init((actor,entry,kind)=>mainPanel.showAction(actor,entry,kind));
    initBondLines();
    initQuickBattle();
    initRouterHeat();
    initAttachmentRestore();
    noteChat();

    const settingsData = extension_settings.GameManager;
    const injectionSwitch = () => {
        $("#gm_auto_inject").prop("checked", settingsData.auto_inject && settingsData.feature_injection);
        $("#gm_setting_auto_inject").prop("checked", settingsData.auto_inject && settingsData.feature_injection);
    };
    $("#gm_auto_inject").on("change", function () {
        $("#gm_setting_auto_inject").prop("checked", this.checked).trigger("change");
    });
    $("#gm_setting_auto_inject").on("change", function () {
        if (this.checked && !settingsData.feature_injection) $("#gm_setting_feat_injection").prop("checked",true).trigger("change");
        injectionSwitch();
    });
    $("#gm_setting_feat_injection").on("change", injectionSwitch);
    injectionSwitch();
    const power = () => {
        bubbleButton.refresh();
        $("#gm_off_notice").toggle(!settingsData.enabled);
        mainPanel._refreshPowerButton();
    };
    $("#gm_window_header").after($('<button id="gm_off_notice" type="button">Tracking is off · Choose models and enable</button>').on("click", settings));
    $("#gm_setting_enabled").on("change", power);
    power();
    let anchor;
    const position = () => {
        const next = composerAnchor();
        if (anchor === next) return;
        anchor = next;
        hotbar._resizeObserver.disconnect();
        if (anchor) hotbar._resizeObserver.observe(anchor);
        hotbar._position();
    };
    const observer = new MutationObserver(position);
    observer.observe(document.body, { childList: true, subtree: true });
    position();

    async function refresh(personaId, type) {
        const next = await st.call("scene", { personaId });
        if (!host.alive()) throw new Error("Chat closed");
        next.chat = forTurn(next.chat, type);
        const ids = new Set(next.chat.map(m => m.id));
        const removed = st.chat.some(m => !ids.has(m.id));
        updateContext(next);
        if (removed) {
            restoreLastDeleted();
            st.saveChat();
        }
        noteChat();
        restore();
    }

    return {
        snapshot, settings, toggle: () => mainPanel.toggle(),
        effect, choose, takeQuickActions,
        finished: (msg,idle) => finished(msg,st.chat,idle),
        paused: () => !settingsData.enabled,
        processing(busy) {
            $("#gm_floating_window").toggleClass("gm_agent_busy",busy);
            $("#gm_agent_busy").css("display",busy ? "flex" : "none");
        },
        adopt(loaded) {
            st.chatMetadata.game_manager = loaded.game.data.manager || {};
            st.chat = [];
            updateContext(loaded.info,loaded.game.data.records);
            restoreInjectionRecord(st.chatMetadata.game_manager.lastInjection);
            stateManager.loadForChat();
            noteChat();
            restore();
        },
        async changePersona(personaId) {
            const persona = await st.call("persona", { personaId });
            if (host.alive()) Object.assign(st, { persona, name1: persona?.name || "Player" });
        },
        async prepare(req) {
            if (!settingsData.enabled) return {};
            if (!req.dryRun) {
                await refresh(req.personaId, req.generationType);
                const last = st.chat.at(-1);
                if (req.generationType !== "normal" || last?.is_user) {
                    st.turnConnection = req.connectionId;
                    try { await handlePreTurn(req.generationType); }
                    finally { st.turnConnection = null; }
                }
            }
            const party = gmSettings().feature_wi_ordering ? stateManager.getCharacters()
                .filter(c => c.name && c.state?.mode !== "dead")
                .map(({ name, aliases }) => ({ name, aliases })) : [];
            return {
                autoInject: !!(settingsData.auto_inject && settingsData.feature_injection),
                party, lastId: st.chat.at(-1)?.id, bonds: bondLines(),
                quick: req.dryRun ? null : takeQuickReply(req.generationType),
                low: buildLowPriority(), high: req.dryRun ? "" : consumeHigh()
            };
        },
        async post(event) {
            if (!settingsData.enabled) return;
            await refresh();
            const i = st.chat.findIndex(m => m.id === event.messageId);
            if (i < 0 || i !== st.chat.length - 1 || st.chat[i].is_system) return;
            await handlePostTurn(i, event.generationType);
            restore();
        },
        quick(event) {
            const { id, text, round } = event;
            if (!st.chat.some(m => m.id === id)) {
                recordQuickReply({ id, name: st.name2, is_user: false, swipe_id: 0, mes: text }, round);
                noteChat();
            }
            restore();
        },
        async reconcile(event) {
            if (event.type === "MESSAGE_SWIPED" && event.action === "deleted") {
                const i = st.chat.findIndex(m => m.id === event.messageId || m.id === event.message?.id);
                const quick = st.chat[i]?.gm_quick;
                if (quick && quick.swipe === event.swipeId) delete st.chat[i].gm_quick;
                else if (quick && quick.swipe > event.swipeId) quick.swipe--;
                const encounter = st.chat[i]?.gm_encounter;
                if (encounter?.swipe === event.swipeId) delete st.chat[i].gm_encounter;
                else if (encounter && encounter.swipe > event.swipeId) encounter.swipe--;
                const versions = st.chatMetadata.game_manager.snapshots?.[i]?.versions;
                for (const record of [versions, st.chat[i]?.gm_bond, st.chat[i]?.gm_log]) {
                    if (!record) continue;
                    for (const key of Object.keys(record).map(Number).sort((a,b) => a-b)) {
                        if (key > event.swipeId) record[key-1] = record[key];
                        if (key >= event.swipeId) delete record[key];
                    }
                }
                st.saveChat();
            }
            await refresh();
            if (event.type === "MESSAGE_SWIPED" && ["deleted", "navigated"].includes(event.action)) {
                const i = st.chat.findIndex(m => m.id === (event.messageId || event.message?.id));
                if (i >= 0 && !st.chat[i].is_user) restoreSwipeState(i, st.chat[i].swipe_id);
            }
        },
        destroy() {
            stopEffects();
            observer.disconnect();
            clearTimeout(mainPanel._resizeTimer);
            mainPanel._resizeObserver?.disconnect();
            hotbar._resizeObserver?.disconnect();
            cleanupAttachments();
            for (const obj of [document, window, window.visualViewport]) {
                if (obj) $(obj).off(".gmtools .gmbubble .gmbdrag .gmdrag .gmclamp .gmhotbar .gm_prompt .gm_confirm .gm_pop");
            }
            root.empty();
        }
    };
}
