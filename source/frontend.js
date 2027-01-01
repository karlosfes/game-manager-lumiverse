import { bindViewport } from "./host/viewport.js";
import { transport } from "./host/transport.js";
import { modelPicker } from "./ui/modelPicker.js";
import jq from "jquery";
import { createGame } from "game-factory";
import css from "game-styles";

import { makeToasts } from "./ui/feedback.js";

export function setup(ctx) {
    const cleanups = [];
    const preparations = new Map();
    const received = new Set();
    const root = jq('<div id="gm_host"></div>').appendTo(document.body);
    const notices = jq('<div id="gm_notices"></div>').appendTo(document.body);
    const {notify:toast,clear} = makeToasts(notices[0]);
    function report(err) {
        console.error("[Game Manager]", err);
        toast(err.message || err,"error");
    }
    cleanups.push(clear);
    cleanups.push(ctx.dom.addStyle(css, { scope: "global" }));
    const toggle = ctx.ui.registerInputBarAction({ id: "gm_panel", label: "Game Manager" });
    const configure = ctx.ui.registerInputBarAction({ id: "gm_settings", label: "Game Manager settings" });
    let current, closing = false, switching = Promise.resolve();

    const channel = transport(ctx,()=>current?.chatId);
    function rpc(chatId, method, data, onChunk, preTurnId) {
        // The worker list is paged at 100. Send only IDs of other profiles
        // visible in this session. The worker rechecks every ID with Spindle.
        if (method === "models" || method === "saveModels") {
            const list = ctx.state.get("connections.profiles");
            if (Array.isArray(list)) data = { ...data, profileIds: list.map(p => p.id) };
        }
        return channel.call(chatId,method,data,onChunk,preTurnId);
    }

    const activeConnection = () => ctx.connections?.getActive?.()?.activeProfileId ?? ctx.state.get("connections.active")?.activeProfileId;
    const models = modelPicker(jq, rpc, activeConnection, toast);
    cleanups.push(models.destroy, bindViewport(root[0],notices[0],document.getElementById("gm_models")));
    const modelAction = ctx.ui.registerInputBarAction({ id: "gm_models", label: "Game Manager models" });
    cleanups.push(modelAction.onClick(models.open));
    function session(chatId) {
        const dirty = new Set();
        let busy = false, preparing, adopting = false;
        const processing = new Set(), completions = new Map();
        let game, timer, saving = Promise.resolve(), actions = Promise.resolve(), active = true;
        const host = {
            chatId, dom: ctx.dom, alive: () => active,
            activeConnection, showModels: models.open,
            perform: fn => controller.run(() => fn()),
            composer: ctx.host?.capabilities?.["composer-v1"] >= 1 ? ctx.composer : null,
            call(method, data, onChunk) {
                if (!active) throw new Error("Chat closed");
                if (method === "load" || method === "scene") {
                    data = { ...data, personaId: data?.personaId || ctx.state.get("persona.activeId") };
                }
                return rpc(chatId, method, data, onChunk,preparing);
            },
            async replace(manager) {
                if (busy) throw new Error("Wait until the current turn finishes.");
                await flush();
                if (!active) return;
                await rpc(chatId, "save", { data: { manager, records: {} }, version: host.loaded.game.version });
                if (active) {
                    select(chatId, true);
                    await switching;
                    toast("Game imported.", "success");
                }
            },
            changed(kind) {
                if (!active || !game || adopting) return;
                dirty.add(kind);
                clearTimeout(timer);
                if (!busy) timer = setTimeout(() => flush().catch(report), 180);
            }
        };
        function flush(preTurnId) {
            clearTimeout(timer);
            if (!dirty.size || !game) return saving;
            const updates = [...dirty].map(kind => [kind, structuredClone(game.snapshot(kind))]);
            dirty.clear();
            saving = saving.catch(() => {}).then(async () => {
                for (const [method, data] of updates) {
                    const state = method === "save" ? host.loaded.game : host.loaded.settings;
                    try {
                        state.version = await rpc(chatId, method, { data, version: state.version },undefined,preTurnId);
                    } catch (error) {
                        for (const [kind] of updates) dirty.add(kind);
                        throw error;
                    }
                }
            });
            return saving;
        }
        const controller = {
            chatId,
            async start() {
                host.loaded = await host.call("load");
                if (!active) return;
                // Prevent delayed game callbacks from accessing the next chat's panel.
                const $ = (...args) => active ? jq(...args) : jq();
                game = await createGame(host, $, toast);
                controller.announce();
            },
            announce() {
                if (game && active && !closing) ctx.sendToBackend({type:"gameSession",chatId,
                    activeId:activeConnection(),personaId:ctx.state.get("persona.activeId")});
            },
            effect(msg) { if (active) game?.effect(msg); },
            async input(msg) {
                if (!game || !active) return {skip:true};
                if (msg.kind === "choice") return game.choose(msg.options,msg.timeout);
                return controller.run(g=>({
                    activeId:activeConnection(),personaId:ctx.state.get("persona.activeId"),
                    skip:g.paused(),quickActions:!msg.options?.post && msg.options?.generationType === "normal" ? g.takeQuickActions() : []
                }));
            },
            processing(msg) {
                if (msg.type === "processing") processing.add(msg.taskId);
                else processing.delete(msg.taskId);
                game?.processing(processing.size > 0);
            },
            completed(msg) {
                if (!completions.has(msg.taskId)) {
                    const result = controller.update(msg.version).then(() => {
                        if (active) game?.finished(msg,processing.size === 0);
                    }).catch(error => {
                        completions.delete(msg.taskId);
                        throw error;
                    });
                    completions.set(msg.taskId,result);
                    if (completions.size > 100) completions.delete(completions.keys().next().value);
                }
                return completions.get(msg.taskId);
            },
            async update(version) {
                if (!version || !active || !game) return;
                return controller.run(async g=>{
                    if (version <= host.loaded.game.version) return;
                    const loaded = await host.call("load");
                    if (!active || loaded.game.version <= host.loaded.game.version) return;
                    if (dirty.has("save")) throw new Error("Sheet edited during tracking. Reopen the chat to refresh.");
                    host.loaded.game = loaded.game;
                    adopting = true;
                    try { g.adopt(loaded); } finally { adopting = false; }
                });
            },
            run(fn,preTurnId) {
                const next = actions.then(async () => {
                    if (!game || !active) return;
                    await flush();
                    if (!active) return;
                    busy = true;
                    preparing = preTurnId;
                    try {
                        return await fn(game);
                    } finally {
                        busy = false;
                        preparing = undefined;
                        if (active) await flush(preTurnId);
                    }
                });
                actions = next.catch(() => {});
                return next;
            },
            stop(discard = false) {
                const done = discard ? Promise.resolve() : flush();
                clearTimeout(timer);
                game?.destroy();
                active = false;
                return done;
            }
        };
        return controller;
    }

    function select(chatId, discard = false) {
        if (closing) return;
        clear();
        const old = current;
        if (old) ctx.sendToBackend({type:"gameSession",chatId:null});
        // Never retain an old chat or re-run its preparation after switching.
        for (const turn of preparations.values()) {
            if (turn.owner === old) {
                turn.owner = null;
                turn.run = Promise.resolve(null);
            }
        }
        current = chatId ? session(chatId) : null;
        const selected = current;
        const stopped = Promise.all([switching, old?.stop(discard)]);
        switching = Promise.resolve(stopped).catch(report).then(async () => {
            if (closing || !selected || selected !== current) return;
            try { await selected.start(); }
            catch (err) {
                if (selected === current) {
                    current = null;
                    selected.stop(true);
                    report(err);
                }
            }
        });
    }

    async function open(settings) {
        const id = ctx.getActiveChat().chatId;
        if (!id) return toast("Open a chat to use Game Manager.");
        if (current?.chatId !== id) select(id);
        await switching;
        await current?.run(g => settings ? g.settings() : g.toggle());
    }
    const card = jq(`<section id="gm_extension_settings">
        <strong>Game Manager</strong>
        <div>Automatic tracking makes extra model requests and may incur charges.</div>
        <button type="button" id="gm_spindle_models">Models by feature</button>
        <button type="button" id="gm_spindle_settings">Game Manager settings</button>
    </section>`);
    card.find("#gm_spindle_models").on("click", models.open);
    card.find("#gm_spindle_settings").on("click", () => open(true).catch(report));
    ctx.ui.mount("settings_extensions").append(card[0]);
    cleanups.push(() => card.remove());
    cleanups.push(toggle.onClick(() => open(false).catch(report)), configure.onClick(() => open(true).catch(report)));

    async function handle(msg) {
        const ack = () => { if (!closing && msg.ticket) ctx.sendToBackend({type:"delivered",ticket:msg.ticket}); };
        if (msg.type !== "processed") ack();
        if (msg.type === "effect" || msg.type === "gameInput" || msg.type === "processing" || msg.type === "processed") {
            const target = current;
            if (target?.chatId !== msg.chatId) return ack();
            await switching;
            if (target !== current) return ack();
            if (msg.type === "effect") return target.effect(msg);
            if (msg.type === "gameInput") {
                let value = {skip:true};
                try { value = await target.input(msg); }
                finally { if (!closing) ctx.sendToBackend({type:"gameInput",token:msg.token,chatId:msg.chatId,value}); }
                return;
            }
            target.processing(msg);
            if (msg.type === "processed") {
                await target.completed(msg);
                ack();
            }
            return;
        }
        if (msg.type === "ready") {
            const ack = !closing && current?.chatId === msg.chatId;
            ctx.sendToBackend({ turnId: msg.turnId, chatId: msg.chatId, ack });
            return;
        }
        if (msg.type === "prepared") {
            preparations.delete(msg.turnId);
            return;
        }
        if (msg.type === "prepare") {
            // A resume can also mean the worker missed our answer. A replay
            // must use the same outcome, never a second roll or model call.
            let turn = preparations.get(msg.turnId);
            if (!turn) {
                const owner = current;
                const run = switching.then(() => {
                    if (owner && owner === current && owner.chatId === msg.chatId) {
                        return owner.run(g=>g.prepare(msg),msg.turnId);
                    }
                }).catch(err=>{ if (owner === current) report(err); return null; });
                turn = {owner,run};
                preparations.set(msg.turnId,turn);
                if (preparations.size > 12) preparations.delete(preparations.keys().next().value);
            }
            const result = await turn.run;
            if (!closing && preparations.has(msg.turnId)) ctx.sendToBackend({
                turnId:msg.turnId, chatId:msg.chatId, result:current === turn.owner ? result : null
            });
            return;
        }
        if (msg.type === "cancel") {
            const turn = preparations.get(msg.turnId);
            preparations.delete(msg.turnId);
            if (turn && turn.owner === current && current?.chatId === msg.chatId) select(msg.chatId,true);
            return;
        }
        if (msg.type === "post" || msg.type === "quick") {
            if (msg.chatId !== current?.chatId) return;
            const eventId = msg.generationId || msg.ticket;
            if (eventId) {
                if (received.has(eventId)) return;
                received.add(eventId);
                if (received.size > 100) received.delete(received.values().next().value);
            }
            await switching;
            if (msg.chatId === current?.chatId) await current.run(g => g[msg.type](msg));
            return;
        }
        channel.receive(msg);
    }

    cleanups.push(ctx.onBackendMessage(msg => { if (msg) handle(msg).catch(report); }));
    cleanups.push(ctx.events.on("CONNECTED",event=>{ if (event?.userId) current?.announce(); }));
    cleanups.push(ctx.state.subscribe("chat.active", ({ chatId }) => {
        if (current?.chatId !== chatId) select(chatId);
    }));
    cleanups.push(ctx.state.subscribe("persona.activeId", personaId => {
        const target = current;
        if (!target) return;
        switching.then(() => {
            if (target === current && ctx.state.get("persona.activeId") === personaId) {
                return target.run(g => g.changePersona(personaId));
            }
        }).catch(report);
    }));
    cleanups.push(ctx.state.subscribe("connections.active", models.refresh));
    cleanups.push(ctx.state.subscribe("connections.profiles", models.refresh));
    for (const type of ["MESSAGE_DELETED", "MESSAGE_SWIPED", "SWIPE_EDITED", "MESSAGE_EDITED"]) {
        cleanups.push(ctx.events.on(type, event => {
            if (event.chatId === current?.chatId) current.run(g => g.reconcile({ ...event, type })).catch(report);
        }));
    }
    select(ctx.getActiveChat().chatId);
    return () => {
        if (current) ctx.sendToBackend({type:"gameSession",chatId:null});
        closing = true;
        current?.stop().catch(console.warn);
        for (const dispose of cleanups) dispose?.();
        modelAction.destroy();
        toggle.destroy();
        configure.destroy();
        root.remove();
        notices.remove();
        preparations.clear();
        channel.destroy();
    };
}
