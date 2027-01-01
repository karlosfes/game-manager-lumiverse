// A Spindle document keeps the same session ID on a socket reconnect. Keep
// undelivered replies in this worker only, scoped to that account and document.
// Never retain the prompts, API credentials or individual streamed tokens here.
export const RECOVERY_MS = 10 * 60_000;
const key = (user, document, id) => JSON.stringify([user,document,id]);

export function deliveryStore(send, instance) {
    const receipts = new Map();
    const events = new Map();

    function remember(map, id, entry) {
        map.set(id,entry);
        const timer = setTimeout(() => {
            if (map.get(id) === entry) map.delete(id);
        },RECOVERY_MS);
        timer?.unref?.();
        entry.timer = timer;
    }
    function deliver(entry) {
        if (entry.reply) send(entry.reply,entry.user,entry.session);
    }
    function release(map, id) {
        const entry = map.get(id);
        if (!entry) return;
        clearTimeout(entry.timer);
        map.delete(id);
    }
    function bounded(map, entry) {
        // Only unacknowledged results hold a payload. Keep a small receipt if
        // it has to be discarded so a paid call can never run twice.
        let count = 0;
        for (const item of map.values()) {
            if (item.user === entry.user && item.session === entry.session && item.reply && !item.expired) count++;
        }
        if (count < 32) return;
        for (const [id,item] of map) {
            if (item.user !== entry.user || item.session !== entry.session || !item.reply || item.expired) continue;
            if (map === events) release(map,id);
            else {
                item.expired = true;
                item.reply = {id:item.reply.id, error:"Result expired. Check your sheet before trying again.",instance};
            }
            break;
        }
    }

    return {
        async run(msg, user, session, execute) {
            const id = key(user,session,msg.id);
            const existing = receipts.get(id);
            if (existing) return deliver(existing);
            const entry = {user,session};
            receipts.set(id,entry);
            let result;
            try { result = {value:await execute()}; }
            catch (error) { result = {error:String(error.message || error)}; }
            bounded(receipts,entry);
            entry.reply = {id:msg.id,instance,...result};
            remember(receipts,id,entry);
            deliver(entry);
        },
        // A completed story can arrive while its document is asleep. Its
        // notification is tiny. The client still checks the current chat tail.
        event(payload, user, session, ticket) {
            const entry = {user,session,reply:{...payload,ticket}};
            bounded(events,entry);
            remember(events,key(user,session,ticket),entry);
            deliver(entry);
        },
        ack(msg,user,session) {
            if (msg.ticket) release(events,key(user,session,msg.ticket));
            if (msg.id) {
                const id = key(user,session,msg.id);
                const entry = receipts.get(id);
                if (entry?.reply) {
                    // Do not hold a sheet, portrait or model text after delivery.
                    entry.reply = null;
                    entry.done = true;
                }
            }
        },
        resume(msg,user,session) {
            for (const event of events.values()) {
                if (event.user !== user || event.session !== session) continue;
                if (event.reply.type === "processed") send({...event.reply,replayed:true},user,session);
                else deliver(event);
            }
            if (!Array.isArray(msg.ids)) return;
            for (const id of msg.ids.slice(0,128)) {
                const entry = receipts.get(key(user,session,id));
                if (!entry) send({type:"missing",id,instance},user,session);
                else if (!entry.done) deliver(entry);
            }
        }
    };
}
