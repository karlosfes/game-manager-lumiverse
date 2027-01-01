import test from "node:test";
import assert from "node:assert/strict";
import { automationHost } from "../host/automation.js";

const turn={userId:"u",chatId:"campaign",frontendSessionId:"doc",generationType:"normal"};
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function setup(t,execute) {
    t.mock.timers.enable({apis:["setTimeout","Date"],now:1});
    let i=0;
    const writes=[],out=[];
    const host=automationHost({
        send:msg=>out.push(msg),publish:msg=>out.push(msg),
        uuid:()=>String(++i),execute,
        load:async()=>({game:{version:writes.length},settings:{data:{}}}),
        save:async(user,chatId,version,data)=>{
            assert.equal(user,"u");
            assert.equal(chatId,"campaign");
            assert.equal(writes.length,version);
            return writes.push(data);
        }
    });
    host.receive({type:"gameSession",chatId:"campaign",activeId:"connection"},"u","doc");
    return {host,out,writes};
}

test("a sleeping phone cannot keep a pre-pass waiting beyond the Spindle deadline",async t=>{
    const late=Promise.withResolvers();
    const {host,writes,out}=setup(t,()=>late.promise);
    const pending=host.run(turn);
    await tick();
    const flush=out.at(-1);
    assert.equal(flush.kind,"flush");
    // Another tab or user cannot answer a flush for this turn.
    host.receive({...flush,value:{skip:true}},"u","wrong");
    host.receive({...flush,value:{skip:true}},"wrong","doc");
    host.disconnected("u","doc");
    await tick();
    assert.equal(out.some(m=>m.type==="processed"),false);
    t.mock.timers.tick(112000);
    assert.equal(await pending,null);
    assert.match(out.at(-1).notice.text,/time limit/);
    late.resolve({data:"stale"});
    await tick();
    assert.deepEqual(writes,[]);
    assert.equal(out.filter(e=>e.type==="processed").length,1);
});

test("a new message waits for an unfinished tracker on the same chat",async t=>{
    const tracker=Promise.withResolvers(),order=[];
    const {host,writes}=setup(t,async (env,e)=>{
        order.push(e.type);
        if (e.type==="post") await tracker.promise;
        return {data:e.type,result:{low:"updated"}};
    });
    host.disconnected("u","doc");
    const post=host.run({...turn,type:"post"});
    const pre=host.run({...turn,type:"pre"});
    await tick();
    assert.deepEqual(order,["post"]);
    tracker.resolve();
    await post;
    assert.equal((await pre).low,"updated");
    assert.deepEqual(writes,["post","pre"]);
});

test("a suspended combat choice uses the configured default once, even with a late tap",async t=>{
    const {host,out,writes}=setup(t,async env=>({data:await env.ask({auto:"guard"},20000)}));
    host.disconnected("u","doc");
    const result=host.run(turn);
    await tick();
    const choice=out.find(m=>m.kind==="choice");
    assert.ok(choice);
    t.mock.timers.tick(20000);
    await result;
    host.receive({...choice,value:"attack"},"u","doc");
    assert.deepEqual(writes,["guard"]);
});

test("a disconnected document cannot claim a later headless turn",t=>{
    const {host}=setup(t);
    host.disconnected("u","doc");
    t.mock.timers.tick(5100);
    host.disconnected("u","doc");
    assert.equal(host.origin({...turn,frontendSessionId:undefined}),undefined);
    t.mock.timers.tick(600000);
    assert.equal(host.route("u","doc","campaign"),null);
});
