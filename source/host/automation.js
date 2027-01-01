// Automatic passes belong to the Spindle worker. The WebView can provide
// unsaved intents and display live effects, but a dropped socket must not
// turn a completed model response into a timeout.
const docKey = (user,session) => JSON.stringify([user,session]);
const gameKey = (user,chat) => JSON.stringify([user,chat]);

export function automationHost({send,publish,load,save,execute,call,uuid}) {
    const detached = new Map(), active = new Map(), queue = new Map(), inputs = new Map(), seen = new Set();
    function route(user,session,chat) {
        const value = active.get(docKey(user,session));
        return value?.chatId === chat ? value : null;
    }
    // The HTTP request can outlive the socket even before Lumiverse captures
    // its origin. Only claim that narrow race for one recently closed tab of
    // the same account and chat. Never guess between tabs or handle previews.
    function origin(event) {
        const {userId:user,chatId,generationType,frontendSessionId}=event;
        if (event.dryRun) return frontendSessionId;
        if (frontendSessionId) {
            detached.delete(gameKey(user,chatId));
            return frontendSessionId;
        }
        const candidates=[...active.values()].filter(doc=>doc.user === user && doc.chatId === chatId &&
            doc.closedAt && Date.now()-doc.closedAt < 5000);
        if (candidates.length !== 1) return;
        const doc=candidates[0], key=gameKey(user,chatId);
        doc.closedAt=0;
        const turn={session:doc.session,generationType};
        detached.set(key,turn);
        setTimeout(()=>{ if (detached.get(key) === turn) detached.delete(key); },600000)?.unref?.();
        return doc.session;
    }
    function finishOrigin(event,user) {
        const key=gameKey(user,event.chatId), turn=detached.get(key);
        if (event.frontendSessionId) return event.frontendSessionId;
        if (!turn || event.generationType !== turn.generationType) return;
        detached.delete(key);
        if (route(user,turn.session,event.chatId)) return turn.session;
    }
    function receive(msg,user,session) {
        if (msg.type === "gameSession") {
            const key = docKey(user,session);
            clearTimeout(active.get(key)?.expiry);
            if (msg.chatId) {
                // A newly opened document supersedes already closed copies.
                // They may still recover receipts but cannot claim a new turn.
                for (const doc of active.values()) {
                    if (doc.user === user && doc.chatId === msg.chatId && doc.expiry) doc.closedAt=0;
                }
                active.set(key,{user,session,chatId:msg.chatId,activeId:msg.activeId,personaId:msg.personaId});
            } else active.delete(key);
            return true;
        }
        if (msg.type !== "gameInput") return false;
        const item = inputs.get(msg.token);
        if (item && item.user === user && item.session === session && item.chatId === msg.chatId) item.answer(msg.value);
        return true;
    }
    function disconnected(user,session) {
        const key = docKey(user,session), doc = active.get(key);
        if (!doc || doc.expiry) return;
        // A socket close is also normal when the screen is locked. A full
        // reload gets a fresh document ID and cannot claim the old session.
        doc.closedAt=Date.now();
        doc.expiry=setTimeout(()=>{ if (active.get(key) === doc) active.delete(key); },600000);
        doc.expiry?.unref?.();
        for (const item of inputs.values()) {
            if (item.user === user && item.session === session && item.kind === "flush") item.answer({});
        }
    }
    function input(user,session,chatId,signal,kind,options,timeout,fallback) {
        if (signal.aborted || (kind === 'flush' && route(user,session,chatId)?.expiry)) return Promise.resolve(fallback);
        return new Promise(resolve=>{
            const token=uuid();
            const answer=value=>{
                if (!inputs.delete(token)) return;
                clearTimeout(timer);
                signal.removeEventListener("abort",stop);
                resolve(value);
            };
            const stop=()=>answer(fallback);
            const timer=setTimeout(stop,timeout);
            inputs.set(token,{user,session,chatId,kind,answer});
            signal.addEventListener("abort",stop,{once:true});
            send({type:"gameInput",kind,options,timeout,token,chatId},user,session);
        });
    }

    function run(event,signal) {
        const {userId:user,frontendSessionId:session,chatId}=event;
        const doc=route(user,session,chatId);
        if (!doc) return Promise.resolve(null);
        const post=event.type === "post", key=gameKey(user,chatId);
        const controller=new AbortController();
        const stop=()=>controller.abort();
        signal?.addEventListener("abort",stop,{once:true});
        if (signal?.aborted) stop();
        const live=()=>!controller.signal.aborted;
        const taskId=uuid();
        let missed=false, notice, briefs;
        const effect=(target,method,args)=>{
            if (!live() || target === "panel") return;
            // Keep actionable feedback with the completion receipt. Never
            // replay a stream of transient spinners, roll sounds or HTML.
            if (target === "spawn") { briefs=args[0]; return; }
            if (target === "notice" && (method === "warning" || method === "error")) {
                notice={method,text:String(args[0]).slice(0,1000)};
            }
            const current=route(user,session,chatId);
            if (!current || current.expiry) { missed=true; return; }
            send({type:"effect",taskId,chatId,target,method,args:JSON.parse(JSON.stringify(args))},user,session);
        };
        const runPass=async()=>{
            if (!live() || !route(user,session,chatId)) return null;
            if (!doc.expiry) send({type:"processing",chatId,taskId,post},user,session);
            // Give the document a brief chance to flush a just-edited sheet.
            // If the screen is suspended, use the last committed game.
            const extra=await input(user,session,chatId,controller.signal,"flush", {post,generationType:event.generationType},1500,{});
            if (!live() || extra?.skip || !route(user,session,chatId)) return null;
            const personaId=event.personaId || extra?.personaId || doc.personaId;
            const activeId=event.connectionId || extra?.activeId || doc.activeId;
            const loaded=await load(user,chatId,personaId);
            if (!live() || loaded.settings.data.enabled === false) return null;
            const host={
                loaded,chatId,alive:live,activeConnection:()=>activeId,changed(){},effect,
                ask:(q,ms)=>input(user,session,chatId,controller.signal,"choice",q,ms,q.auto),
                call:(method,data,onChunk)=>{
                    if (!live()) throw new Error("Turn stopped.");
                    return call(method,data,onChunk,user,session,chatId);
                }
            };
            const out=await execute(host,{...event,quickActions:extra?.quickActions});
            if (!live() || !out.data) return null;
            const version=await save(user,chatId,loaded.game.version,out.data,live);
            return {result:out.result,version};
        };
        // Serialize automatic passes per game, including a tracker that is
        // still running when the player sends the next message.
        const prior=queue.get(key) || Promise.resolve();
        let timer;
        const limit=new Promise(resolve=>{
            const aborted=()=>resolve(null);
            if (!live()) return aborted();
            controller.signal.addEventListener("abort",aborted,{once:true});
            if (!post) timer=setTimeout(()=>{
                effect("notice","warning",["The pre-story check reached Lumiverse’s time limit. Continuing without it."]);
                stop();
            },112000);
        });
        const pass=prior.then(runPass).catch(err=>{
            effect("notice","error",[String(err?.message || err)]);
            return null;
        });
        const job=Promise.race([pass,limit]).then(out=>{
            clearTimeout(timer);
            signal?.removeEventListener("abort",stop);
            stop();
            if (queue.get(key) === job) queue.delete(key);
            publish({type:"processed",taskId,chatId,version:out?.version,post,missed,
                messageId:event.messageId,briefs:out?.version ? briefs : undefined,notice},user,session);
            return out?.result || null;
        });
        queue.set(key,job);
        return job;
    }
    function post(event,user) {
        const session=event.frontendSessionId;
        if (!route(user,session,event.chatId)) return false;
        const key=JSON.stringify([user,event.chatId,event.generationId]);
        if (event.generationId) {
            if (seen.has(key)) return true;
            seen.add(key);
            if (seen.size>512) seen.delete(seen.values().next().value);
        }
        const {messageId,chatId,generationType}=event;
        void run({type:"post",messageId,chatId,generationType,userId:user,frontendSessionId:session});
        return true;
    }
    return {origin,finishOrigin,route,run,post,receive,disconnected};
}
