import { requestId } from "./requestId.js";
import { RECOVERY_MS } from "./delivery.js";

const reads = new Set(["scene","load","persona","portraits","portraitRead","lore","models"]);

// Spindle routes replies to a WebView over its socket. The host can suspend
// that socket on freeze even when the Bun worker and provider stay alive.
export function transport(ctx, activeChat, page = document, view = window) {
    const requests = new Map();
    const cleanup = [];
    const send = msg => ctx.sendToBackend(msg);
    let instance, paused = page.hidden, closed = false, pendingWake;
    const sync = () => {
        if (!closed) send({type:"resume",ids:[...requests.keys()],chatId:activeChat()});
    };
    function reset(req) {
        clearTimeout(req.timer);
        if (paused) return;
        req.timer = setTimeout(() => {
            // A wake event can arrive just after an overdue browser timer.
            // Give the authenticated socket another chance to deliver first.
            if (page.hidden) return pause();
            sync();
            req.timer = setTimeout(() => {
                if (!requests.delete(req.packet.id)) return;
                req.reject(new Error("Game Manager timed out waiting for " + req.packet.method + ". Check your connection."));
            },6000);
        },req.packet.method === "generate" ? 180000 : 25000);
    }
    function pause() {
        paused = true;
        clearTimeout(pendingWake);
        for (const req of requests.values()) clearTimeout(req.timer);
    }
    function resume() {
        if (closed || page.hidden) return;
        if (paused) {
            paused = false;
            for (const req of requests.values()) reset(req);
        }
        clearTimeout(pendingWake);
        pendingWake = setTimeout(sync,150);
    }
    function listen(target,type,fn) {
        target.addEventListener(type,fn);
        cleanup.push(()=>target.removeEventListener(type,fn));
    }
    listen(page,"visibilitychange",()=>page.hidden ? pause() : resume());
    listen(page,"freeze",pause);
    listen(page,"resume",resume);
    listen(view,"pagehide",pause);
    for (const type of ["pageshow","focus","online"]) listen(view,type,resume);
    listen(view,"lumiverse:android-app-state",e=>{
        if (e.detail?.state === "background") pause();
        if (e.detail?.state === "active") resume();
    });
    cleanup.push(ctx.events.on("CONNECTED",event=>{
        // The first CONNECTED precedes socket authentication.
        if (event?.userId) { clearTimeout(pendingWake); sync(); }
    }));
    return {
        call(chatId,method,data,onChunk,preTurnId) {
            if (closed) return Promise.reject(new Error("Game Manager unloaded"));
            const id = requestId(ctx);
            const packet = {...data,id,method,chatId,preTurnId,recoverable:true};
            return new Promise((resolve,reject)=>{
                const req = {resolve,reject,packet,onChunk,text:"",instance,created:Date.now()};
                requests.set(id,req);
                reset(req);
                try { send(packet); }
                catch (error) {
                    requests.delete(id);
                    clearTimeout(req.timer);
                    reject(error);
                }
            });
        },
        receive(msg) {
            const req = requests.get(msg.id);
            if (!req) return;
            if (msg.type === "missing") {
                // The outgoing frame may itself have been lost. Re-submit a
                // write or paid request only if the original worker confirms
                // it never received this ID within its deduplication window.
                const age = Date.now()-req.created;
                const active = req.packet.method !== "generate" || req.packet.chatId === activeChat();
                if (reads.has(req.packet.method) || (active && req.instance && req.instance === msg.instance
                    && age >= 0 && age < RECOVERY_MS - 30_000 && !req.text)) {
                    send(req.packet);
                    return;
                }
                msg = {id:msg.id,error:"Connection lost. Couldn’t confirm the result. Check your sheet before trying again."};
            }
            if (msg.chunk != null) {
                reset(req);
                req.text += msg.chunk;
                req.onChunk?.(req.text);
                return;
            }
            if (msg.instance) instance = msg.instance;
            requests.delete(msg.id);
            clearTimeout(req.timer);
            if (msg.error) req.reject(new Error(msg.error));
            else req.resolve(msg.value);
            if (msg.instance) send({type:"delivered",id:msg.id});
        },
        destroy() {
            closed = true;
            clearTimeout(pendingWake);
            for (const dispose of cleanup) dispose?.();
            for (const req of requests.values()) {
                clearTimeout(req.timer);
                req.reject(new Error("Game Manager unloaded"));
            }
            requests.clear();
        }
    };
}
