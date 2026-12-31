import test from "node:test";
import assert from "node:assert/strict";
import { transport } from "../host/transport.js";
import { deliveryStore, RECOVERY_MS } from "../host/delivery.js";

function client(t) {
    t.mock.timers.enable({apis:["setTimeout","Date"],now:1000});
    const page = new EventTarget(),view = new EventTarget(),out=[];
    let connect;
    const channel=transport({
        sendToBackend:msg=>out.push(msg),
        events:{on(name,fn){assert.equal(name,"CONNECTED");connect=fn; return ()=>{connect=null;};}}
    },()=>"main",page,view);
    t.after(()=>channel.destroy());
    return {channel,page,view,out,connected:()=>connect({userId:"u"})};
}

test("a frozen document can recover generation and save receipts after their normal deadlines",async t=>{
    const {channel,page,out,connected}=client(t);
    const model=channel.call("main","generate",{feature:"useItem"});
    const save=channel.call("main","save",{version:4});
    const [a,b]=out;
    page.dispatchEvent(new Event("freeze"));
    t.mock.timers.tick(240_000);
    assert.equal(out.length,2);
    page.dispatchEvent(new Event("resume"));
    connected();
    assert.deepEqual(out.at(-1),{type:"resume",ids:[a.id,b.id],chatId:"main"});
    channel.receive({id:a.id,instance:"worker",value:"Restored"});
    channel.receive({id:b.id,instance:"worker",value:5});
    assert.deepEqual(await Promise.all([model,save]),["Restored",5]);
    connected();
    assert.deepEqual(out.at(-1).ids,[]);
    assert.equal(out.filter(m=>m.method==="generate").length,1);
});

test("restart or expiry cannot automatically repeat paid calls",async t=>{
    const {channel,out}=client(t);
    const init=channel.call("main","load");
    channel.receive({id:out[0].id,instance:"worker",value:{}});
    await init;
    const call=channel.call("main","generate",{feature:"useSkill"});
    const req=out.at(-1);
    channel.receive({type:"missing",id:req.id,instance:"worker"});
    assert.equal(out.at(-1),req);
    channel.receive({type:"missing",id:req.id,instance:"new-worker"});
    await assert.rejects(call,/confirm the result/);
    const old=channel.call("main","generate",{feature:"useItem"});
    const id=out.at(-1).id;
    t.mock.timers.setTime(RECOVERY_MS+5000);
    channel.receive({type:"missing",id,instance:"worker"});
    await assert.rejects(old,/confirm the result/);
    assert.equal(out.filter(m=>m.id===id).length,1);
});

test("expired worker replies are forgotten, including unanswered story notifications",async t=>{
    t.mock.timers.enable({apis:["setTimeout"]});
    const sent=[];
    const worker=deliveryStore(msg=>sent.push(msg),"instance");
    await worker.run({id:"x"},"u","tab",async()=>"reply");
    worker.event({type:"post"},"u","tab","ticket");
    t.mock.timers.tick(RECOVERY_MS+1);
    worker.resume({ids:["x"]},"u","tab");
    assert.equal(sent.length,3);
    assert.equal(sent.at(-1).type,"missing");
});

test("streaming progress resets the inactivity timer, genuine stalls still time out",async t=>{
    const {channel,out}=client(t);
    const call=channel.call("main","generate");
    const id=out[0].id;
    t.mock.timers.tick(160000);
    channel.receive({id,chunk:"Still streaming"});
    t.mock.timers.tick(160000);
    assert.equal(out.length,1);
    t.mock.timers.tick(20000);
    assert.deepEqual(out.at(-1).ids,[id]);
    t.mock.timers.tick(6000);
    await assert.rejects(call,/timed out/);
});

test("hiding a dice animation releases preparation without waiting on a suspended timer", async t=>{
    const {visualDelay}=await import("../host/visualDelay.js");
    t.mock.timers.enable({apis:["setTimeout"]});
    const page=new EventTarget();
    const roll=visualDelay(1600,page);
    page.hidden=true;
    page.dispatchEvent(new Event("visibilitychange"));
    await roll;
    await visualDelay(900,page);
});
