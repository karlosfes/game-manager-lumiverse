import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";

const code = readFileSync(new URL("../../dist/backend.js", import.meta.url),"utf8");
const ctx = { userId:"user", chatId:"main", frontendSessionId:"tab", generationType:"normal", dryRun:false };

function fixture() {
    const f = { macros:{}, events:{}, sent:[], appended:[], files:new Map() };
    const spindle = {
        registerContextHandler(fn) { f.prepare = fn; },
        registerInterceptor(fn) { f.inject = fn; },
        registerWorldInfoInterceptor(fn) { f.lore = fn; },
        registerMacro(def) { f.macros[def.name] = def.handler; },
        on(event,fn) { f.events[event] = fn; },
        onFrontendMessage(fn) { f.receive = fn; },
        sendToFrontend(msg,user,{frontendSessionId}) { f.sent.push({msg,user,tab:frontendSessionId}); },
        chats:{get:async (id,user) => (id==="main" && user==="user") ? {id} : null},
        chat:{
            getMessages:async () => [{id:"action",is_user:true,content:"Try"}, {id:"pending",is_user:false,content:""}],
            appendMessage:async (id,row) => { f.appended.push({id,row}); return {id:"round"}; }
        },
        userStorage: {
            exists:async (p,u)=>f.files.has(u+p), read:async (p,u)=>f.files.get(u+p),
            setJson:async (p,value,{userId})=>f.files.set(userId+p,JSON.stringify(value)),
            move:async (p,q,u)=>{ f.files.set(u+q,f.files.get(u+p)); f.files.delete(u+p); }
        }
    };
    runInNewContext(code,{spindle,crypto:webcrypto,setTimeout:(...args)=>setTimeout(...args).unref(),clearTimeout});
    f.turn = async (result,extra={}) => {
        const pending = f.prepare({...ctx,...extra});
        const {chatId,turnId} = f.sent.at(-1).msg;
        await f.receive({chatId,turnId,result},"user","tab");
        return pending;
    };
    return f;
}

test("turn results are bound to user, tab and chat, with separate prompt previews", async () => {
    const f = fixture();
    const pending = f.prepare(ctx);
    const {turnId} = f.sent.at(-1).msg;
    const msg = {turnId,chatId:"main",result:{low:"wrong"}};
    await f.receive(msg,"user","other");
    await f.receive(msg,"other","tab");
    await f.receive({...msg,chatId:"other"},"user","tab");
    await f.receive({...msg,result:{low:"coins",high:"roll",bonds:[["a","trust"]]}},"user","tab");
    await pending;
    await f.turn({low:"preview"}, {dryRun:true});
    const low = f.macros["gamemaster-low-priority"], high = f.macros["gamemaster-high-priority"];
    assert.equal(low({...ctx,commit:false}),"preview");
    assert.equal(low({...ctx,commit:true}),"coins");
    assert.equal(high(ctx),"roll");
    assert.equal(high({...ctx,chatId:"other"}),"");
    await f.inject([],{...ctx,dryRun:true});
    assert.equal(high(ctx),"roll");
    const output = await f.inject([{sourceMessageId:"a"},{sourceMessageId:"b"}],ctx);
    assert.equal(output.messages[1].content,"trust");
    assert.equal(output.breakdown[0].messageIndex,1);
    assert.equal(high(ctx),"");
});

test("only a live Quick Battle response to the current action can replace narration", async () => {
    const f = fixture(), quick = {actionId:"action",text:"Resolved",round:2};
    assert.ok(!(await f.turn({quick},{dryRun:true})).cancelGeneration);
    assert.ok(!(await f.turn({quick:{...quick,actionId:"stale"}})).cancelGeneration);
    assert.equal(f.appended.length,0);
    assert.equal((await f.turn({quick})).cancelGeneration,true);
    assert.equal(f.appended.length,1);
    assert.equal(f.appended[0].row.metadata.game_manager_round,2);
    assert.equal(f.sent.at(-1).msg.id,"round");
});

test("close, cancellation and generation errors cannot trigger tracking", async () => {
    const f = fixture();
    const pending = f.prepare(ctx);
    f.events.FRONTEND_SESSION_CLOSED(ctx);
    assert.equal(await pending,ctx);
    const abort = new AbortController();
    const next = f.prepare(ctx,abort.signal);
    abort.abort();
    assert.equal(await next,ctx);
    assert.equal(f.sent.at(-1).msg.type,"cancel");
    const end = f.events.GENERATION_ENDED, event = {...ctx,messageId:"reply",generationId:"gen"};
    const count = f.sent.length;
    end({...event,error:"cancelled"},"user");
    end({...event,generationType:"impersonate"},"user");
    assert.equal(f.sent.length,count);
    end(event,"user");
    const {msg,user,tab} = f.sent.at(-1);
    assert.deepEqual([msg.type,msg.messageId,user,tab],["post","reply","user","tab"]);
});

test("concurrent saves reject stale versions and check chat ownership", async () => {
    const f = fixture();
    const req = {method:"save",id:"first",chatId:"main",version:0,data:{coins:10}};
    await Promise.all([f.receive(req,"user","tab"),f.receive({...req,id:"second",data:{coins:9}},"user","tab2")]);
    assert.equal(f.sent.find(e=>e.msg.id==="first").msg.value,1);
    assert.match(f.sent.find(e=>e.msg.id==="second").msg.error,/another tab/);
    assert.equal(JSON.parse(f.files.get("userchats/main.json")).data.coins,10);
    await f.receive(req,"stranger","tab");
    assert.match(f.sent.at(-1).msg.error,/unavailable/);
    assert.equal(f.files.size,1);
});
