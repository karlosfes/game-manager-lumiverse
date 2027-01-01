import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { requestId } from "../host/requestId.js";

test("Spindle supplies the request ID on hosts with frontend UUID support", () => {
    const ctx = {
        host: { capabilities: { "frontend-uuid-v1": 1 } },
        uuid: { v4: () => "from-spindle" }
    };
    assert.equal(requestId(ctx), "from-spindle");
    ctx.uuid.v4 = () => { throw new Error("inactive context"); };
    assert.throws(() => requestId(ctx), /inactive context/);
});

test("legacy hosts can correlate requests over HTTP without a UUID helper", () => {
    const ids = new Set();
    for (const ctx of [{}, {host:{capabilities:{"frontend-uuid-v1":1}}}, {host:{capabilities:{"uuid-v1":1}}}]) {
        for (let i=0; i<8; i++) {
            const id = requestId(ctx);
            assert.match(id, /^[a-f0-9]{32}$/);
            ids.add(id);
        }
    }
    assert.equal(ids.size, 24);
});

test("the shipped frontend, including dependencies, avoids the blocked browser UUID API", () => {
    const bundle = readFileSync(new URL("../../dist/frontend.js", import.meta.url), "utf8");
    assert.doesNotMatch(bundle, /\brandomUUID\b/);
    assert.match(bundle, /\.uuid\.v4\(\)/);
});

test("portraits prioritize the selected persona and chat card, then aliases and the library",async()=>{
    const {portraitCandidates}=await import("../util/avatars.js");
    const ctx={chatId:"abc",persona:{id:"p",name:"Snow"},characters:[{id:"c",name:"Lily"}]};
    const list={portraits:[{name:"Snow",id:"wrong"},{name:"Talon Moss",id:"scout",image_id:"original"}]};
    const get=(name,aliases)=>portraitCandidates({name,aliases},ctx,list,["Skye","Snow"]);
    assert.match(get("Snow")[0].url,/personas\/p\/avatar\?size=sm&chat_id=abc/);
    assert.match(get("Skye")[0].url,/personas\/p/);
    assert.match(get("{{user}}")[0].url,/personas\/p/);
    assert.match(get("{{char}}")[0].url,/characters\/c/);
    assert.match(get("Lily")[0].fullUrl,/characters\/c\/avatar\?size=lg/);
    assert.match(get("The scout",["Talon"])[0].url,/characters\/scout/);
    assert.equal(get("The scout",["Talon"])[1].url,"/api/v1/images/original");
    assert.deepEqual(get("Unrelated"),[]);
});

test("compact feedback explains failures and bounds long text", async () => {
    const {summary}=await import("../ui/feedback.js");
    const {roundSummary}=await import("../ui/compactBubble.js");
    assert.equal(summary("HTTP 429: "+"trace ".repeat(900)), "Rate limit reached. Try again later.");
    assert.equal(summary("Model refused the request."),"The model declined this request.");
    assert.ok(summary("x".repeat(700)).length<=110);
    assert.equal(roundSummary({groups:[{who:"Skye",result:"Success"},{},{}]}),"Skye · Success · +2 more");
});

test("the floating launcher has no second button beside Send",()=>{
    const bundle=readFileSync(new URL("../../dist/frontend.js",import.meta.url),"utf8");
    assert.doesNotMatch(bundle,/chat_input_tools_right|\bgm_toggle\b/);
    assert.match(bundle,/gm_bubble_btn/);
    assert.match(bundle,/gm_tools_anchor/);
});
