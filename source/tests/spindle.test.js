import { MODELS } from "../host/models.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";

const code = readFileSync(new URL("../../dist/backend.js", import.meta.url),"utf8");
const ctx = { userId:"user", chatId:"main", frontendSessionId:"tab", generationType:"normal", dryRun:false };

function fixture(timers = {}) {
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
    f.host = spindle;
    runInNewContext(code,{spindle,crypto:webcrypto,setTimeout:(...args)=>setTimeout(...args).unref(),clearTimeout,...timers});
    f.turn = async (result,extra={}) => {
        const pending = f.prepare({...ctx,...extra});
        const {chatId,turnId} = f.sent.at(-1).msg;
        await f.receive({chatId,turnId,ack:true},"user","tab");
        await f.receive({chatId,turnId,result},"user","tab");
        return pending;
    };
    return f;
}

test("only a live, acknowledged turn may start router work, even if the browser stalls", async () => {
    const timers = new Set();
    const f = fixture({
        setTimeout(fn,ms) { const task = {fn,ms}; timers.add(task); return task; },
        clearTimeout(task) { timers.delete(task); }
    });
    const pending = f.prepare({...ctx, connectionId:"default"});
    const {turnId,chatId,type} = f.sent.at(-1).msg;
    assert.equal(type,"ready");
    const ack = {turnId,chatId,ack:true};
    const initial = [...timers][0];
    assert.ok(initial.ms > 3500);
    await f.receive(ack,"user","other-tab");
    assert.equal(f.sent.length,1);
    await f.receive(ack,"user","tab");
    await f.receive(ack,"user","tab");
    assert.equal(f.sent.length,2);
    assert.equal(f.sent.at(-1).msg.type,"prepare");
    assert.equal(f.sent.at(-1).msg.connectionId,"default");
    assert.equal(timers.size,1);
    const running = [...timers][0];
    assert.ok(!timers.has(initial) && running.ms + initial.ms < 120000);
    running.fn();
    await pending;
    assert.equal(f.sent.at(-1).msg.type,"cancel");
    await f.receive({type:"delivered",ticket:f.sent.at(-1).msg.ticket},"user","tab");
    const expired = f.prepare(ctx);
    const late = f.sent.at(-1).msg;
    const before = f.sent.length;
    [...timers][0].fn();
    assert.equal(await expired,ctx);
    await f.receive({...late,ack:true},"user","tab");
    assert.equal(f.sent.length,before);
});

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
    await f.receive({type:"delivered",ticket:f.sent.at(-1).msg.ticket},"user","tab");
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

test("per-user model configuration reaches quiet and streaming generation for each feature", async () => {
    const f = fixture(), seen = [];
    let rows = [...MODELS.keys()].map(key => ({id:"id-"+key, name:key, model:key, api_key:"private"}));
    f.host.connections = {list:async uid => uid==="user" ? rows : []};
    f.host.generate = {
        quiet:async input => { seen.push(input); return {content:"ok"}; },
        quietStream:async function*(input) {seen.push(input); yield {type:"token",token:"ok"};}
    };
    async function rpc(method, data={}, user="user") {
        await f.receive({method,id:"test",...data},user,"tab");
        return f.sent.at(-1).msg;
    }
    f.files.set("usersettings.json", JSON.stringify({version:8,data:{dice_profile:"id-dice"}}));
    const listed = await rpc("models");
    assert.equal(listed.value.data.dice,"id-dice");
    assert.ok(!JSON.stringify(listed).includes("private"));
    const values = Object.fromEntries(rows.map(p=>[p.name,p.id]));
    assert.equal((await rpc("saveModels",{values,version:0})).value.version,1);
    assert.match((await rpc("saveModels",{values:{},version:0})).error,/another tab/);
    assert.equal((await rpc("models",{},"other")).value.data.dice,undefined);
    assert.equal(seen.length,0);
    const generate = (feature,parts,stream) => rpc("generate", {feature,parts,stream,activeId:"id-default",
        chatId:"main", messages:[{role:"system",content:"test"}]});
    for (const [key,task] of MODELS) {
        seen.length=0;
        const {value,error} = task.tags ? await generate(task.parent,{[key]:true},false) : await generate(key,{},true);
        assert.equal(error,undefined,key);
        assert.equal(seen.at(-1).connection_id,"id-"+key);
        assert.equal(seen.at(-1).userId,"user");
        if (!task.tags) {
            assert.equal(f.sent.at(-2).msg.chunk,"ok");
            assert.equal(value,"ok");
        }
    }
    f.host.generate.quiet = async input => input.connection_id === "id-warnings"
        ? {content:"",finish_reason:"content_filter"} : {content:"<nothing/>"};
    assert.match((await generate("tracker",{warnings:true})).error,/refused/);
    f.host.generate.quietStream = async function*() {
        yield {type:"token",token:"I can’t "};
        yield {type:"token",token:"help with this."};
    };
    assert.match((await generate("dice",{},true)).error,/refused/);
    rows = rows.filter(p=>p.name!=="warnings");
    seen.length=0;
    assert.match((await generate("tracker",{warnings:true})).error,/Story warnings/);
    assert.equal(seen.length,0);
});

test("connections beyond the first page are rechecked with the authenticated user",async () => {
    const f=fixture();
    f.host.connections={
        list:async ()=>Array.from({length:100},(_,i)=>({id:"p"+i})),
        get:async (id,user)=>user==="user" && id==="valid" ? {id} : null
    };
    await f.receive({id:"a",method:"models",profileIds:["p1","bad","valid","valid"]},"user","tab");
    const profiles=f.sent.at(-1).msg.value.profiles;
    assert.equal(profiles.length,101);
    assert.equal(profiles.at(-1).id,"valid");
});

test("party lore uses prompt-local ordering without changing saved books or sticky identity",async () => {
    const f = fixture();
    const e={book_source:"character", id:"a", comment:"Kael", key:[], content:"Archer",
        position:0,depth:0,selective_logic:0,group_weight:1,sticky:0,cooldown:0,delay:0,probability:32, priority:30, order_value:50};
    const entries = [e,{...e,id:"b",sticky:2},{...e,id:"c",disabled:true}];
    await f.turn({party:[{name:"Kael"}]});
    assert.deepEqual([...f.lore({...ctx,entries}).forced],["a","b"]);
    f.host.host = {capabilities:{"world-info-additional-entries-v1":1}};
    assert.equal(f.lore({...ctx,entries,purpose:"query"}),undefined);
    const result = f.lore({...ctx,entries});
    assert.deepEqual([...result.disabled],["a"]);
    assert.deepEqual([...result.forced],["gm-party-a","b"]);
    assert.equal(result.additionalEntries.length,1);
    const [local] = result.additionalEntries;
    assert.equal(local.exclude_greeting,false);
    assert.equal(local.priority,130);
    assert.equal(local.order_value,150);
    assert.equal(local.probability,100);
    assert.equal(e.order_value,50);
});

test("chat setup and tracking use the selected persona even before the first message", async () => {
    const f = fixture();
    f.host.chats.get = async id => ({id, metadata:{active_persona_id:"chat-player"}});
    f.host.characters = {list:async () => ({data:[]})};
    f.host.personas = {
        list:async () => ({data:[]}),
        get:async (id,user) => {
            assert.equal(user,"user");
            return id === "deleted" ? null : {name:id,description:"an archer"};
        },
        getActive:async () => ({name:"global"})
    };
    const call = async (method,personaId) => {
        await f.receive({id:"pick",chatId:"main",method,personaId},"user","tab");
        const msg = f.sent.at(-1).msg;
        assert.equal(msg.error,undefined);
        return msg.value;
    };
    assert.equal((await call("load","global")).info.persona.name,"chat-player");
    assert.equal((await call("scene")).persona.description,"an archer");
    assert.equal((await call("scene","turn")).persona.name,"turn");
    assert.equal((await call("persona","second")).name,"second");
    assert.equal((await call("persona","deleted")).name,"global");
});

test("portrait library loads every Spindle page including legacy avatars without an image ID",async()=>{
    const f = fixture();
    const pages = [];
    f.host.characters = {list: async ({userId,limit,offset})=>{
        pages.push([userId,limit,offset]);
        return {total:202,data:Array.from({length:Math.min(202-offset,limit)},(_,i)=>({id:"card"+(offset+i),name:"Actor",description:"private"}))};
    }};
    f.host.personas = {list:async()=>({data:[{name:"Kai",id:"player"}],total:1})};
    await f.receive({id:"pics",chatId:"main",method:"portraits"},"user","tab");
    const {value}=f.sent.at(-1).msg;
    assert.deepEqual(pages,[["user",200,0],["user",200,200]]);
    assert.equal(value.portraits.at(-1).id,"card201");
    assert.equal(value.portraits[0].description,undefined);
    assert.equal(value.personas[0].id,"player");
});

test("reconnection replays the original model response only to the requesting account and document",async()=>{
    const f=fixture();
    const job=Promise.withResolvers();
    let calls=0;
    f.host.connections={list:async()=>[{id:"local"}]};
    f.host.generate={quiet:async()=>{calls++;return job.promise;}};
    const msg={chatId:"main",id:"action-1",method:"generate",feature:"useSkill",messages:[],activeId:"local",recoverable:true};
    const sync={type:"resume",ids:[msg.id],chatId:"main"};
    const pending=f.receive(msg,"user","tab");
    await f.receive(msg,"user","tab");
    await f.receive(sync,"user","tab");
    assert.equal(f.sent.length,0);
    f.events.FRONTEND_SESSION_CLOSED({frontendSessionId:"tab"});
    job.resolve({content:"Skill resolved"});
    await pending;
    assert.equal(f.sent.at(-1).msg.value,"Skill resolved");
    for (const [account,tab] of [["other","tab"],["user","other"]]) {
        await f.receive(sync,account,tab);
        assert.equal(f.sent.at(-1).msg.type,"missing");
        assert.equal(f.sent.at(-1).msg.value,undefined);
    }
    await f.receive(sync,"user","tab");
    assert.equal(f.sent.at(-1).msg.value,"Skill resolved");
    const count=f.sent.length;
    await f.receive({type:"delivered",id:msg.id},"user","tab");
    await f.receive(sync,"user","tab");
    await f.receive(msg,"user","tab");
    assert.equal(f.sent.length,count);
    assert.equal(calls,1);
});

test("a missed story completion is kept until its own document acknowledges it",async()=>{
    const f=fixture();
    f.events.GENERATION_ENDED({...ctx,messageId:"reply",generationId:"g1"},"user");
    const msg=f.sent.at(-1).msg;
    assert.equal(msg.type,"post");
    assert.ok(msg.ticket);
    const sync={type:"resume",ids:[],chatId:"main"};
    await f.receive({type:"delivered",ticket:msg.ticket},"user","other");
    await f.receive(sync,"other","tab");
    assert.equal(f.sent.length,1);
    await f.receive(sync,"user","tab");
    assert.equal(f.sent[1].msg.ticket,msg.ticket);
    await f.receive({type:"delivered",ticket:msg.ticket},"user","tab");
    await f.receive(sync,"user","tab");
    assert.equal(f.sent.length,2);
});

test("an acknowledged pre-pass survives reconnect within its existing deadline and rejects stale writes",async()=>{
    const f=fixture();
    const task=f.prepare(ctx);
    const {turnId,chatId}=f.sent.at(-1).msg;
    await f.receive({turnId,chatId,ack:true},"user","tab");
    f.events.FRONTEND_SESSION_CLOSED({frontendSessionId:"tab"});
    await f.receive({type:"resume",chatId},"user","tab");
    assert.deepEqual(f.sent.map(s=>s.msg.type),["ready","prepare","prepare"]);
    assert.equal(f.sent.at(-1).msg.turnId,turnId);
    await f.receive({turnId,chatId,result:{low:"Stamina 7"}},"user","tab");
    await task;
    assert.equal(f.macros["gamemaster-low-priority"](ctx),"Stamina 7");
    await f.receive({id:"late",preTurnId:turnId,chatId,recoverable:true,method:"save",data:{},version:0},"user","tab");
    assert.match(f.sent.at(-1).msg.error,/Preparation ended/);
    assert.equal(f.files.size,0);
});
