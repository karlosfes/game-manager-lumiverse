import test from "node:test";
import assert from "node:assert/strict";
import { encodeCampaign, decodeCampaign } from "../host/transfer.js";
import { forTurn } from "../host/turns.js";
import { forceParty } from "../inject/wiOrdering.js";
import { setClock, advanceClock } from "../core/chrono.js";
import { makeRng, rollDie } from "../core/contest/rng.js";
import { d20Key } from "../core/contest/modules/dice/d20.js";

const campaign = { data: { characters: [{name:"Nia", skills:[]}], sharedResources: [{name:"Coins", value:7}] }, features: {use_clock:true} };

test("read a SillyTavern JSONL header without interpreting the transcript", () => {
    const file = JSON.stringify({chat_metadata: {game_manager: campaign}}) + '\r\n{"mes":"ignored"}\n';
    assert.deepEqual(decodeCampaign(file), campaign);
    assert.deepEqual(decodeCampaign(JSON.stringify(campaign)), campaign);
});

test("a portable save excludes local paths, history, settings and unsafe keys", () => {
    const game = structuredClone(campaign);
    game.data.characters[0].avatarFile = "local";
    game.snapshots = {"1":{}};
    game.settings = {profile:"local"};
    const json = encodeCampaign(game);
    assert.deepEqual(decodeCampaign(json), campaign);
    assert.doesNotMatch(json, /local|snapshots/);
    const unsafe = '{"data":{"characters":[],"__proto__":{"bad":true},"constructor":42}}';
    assert.deepEqual(decodeCampaign(unsafe).data, {characters:[]});
});

test("bad or incompatible saves are rejected before replacement", () => {
    for (const s of ["{}", "garbage", '{"format":"lumiverse-game-manager","version":99,"data":{"characters":[]}}',
        '{"data":{"characters":[null]}}', '{"data":{"characters":[{"aliases":{}}]}}',
        '{"data":{"characters":[],"warnings":"?"}}']) assert.throws(() => decodeCampaign(s));
});

test("omit only the newly staged assistant row of a normal turn", () => {
    const user = {is_user:true, mes:"Climb"};
    const messages = [user, {content:"", swipe_id:0}];
    assert.deepEqual(forTurn(messages, "normal"), [user]);
    for (const type of ["continue","regenerate","swipe"]) assert.equal(forTurn(messages,type), messages);
    for (const last of [{mes:"Reply"}, {is_system:true}, {swipe_id:1}, {is_user:true}])
        assert.equal(forTurn([user,last],"normal").at(-1), last);
});

test("party lore respects scope, aliases, ambiguity, disabled entries and regex keys", () => {
    const party = [{name:"Nía West", aliases:["Scout"]}, {name:"Kira West"}];
    const entries = [
        {id:"1", comment:"Nia"}, {id:"2", key:["Scout"], book_source:"global"},
        {id:"3", comment:"West"}, {id:"4", comment:"Nia", disabled:true},
        {id:"5", comment:"Nia", book_source:"persona"}, {id:"6", key:["/Scout/i"]},
        {id:"7", key:["Kira"]}
    ].map(e => ({book_source:"character", ...e}));
    assert.deepEqual(forceParty(entries,party), ["1","2"]);
});

test("the game clock crosses midnight and cannot run backwards", () => {
    const data = {};
    setClock(data, "12/31/2026", "23:50");
    assert.deepEqual(advanceClock(data,20).to, {date:"01/01/2027",time:"00:10"});
    assert.equal(advanceClock(data,-5), null);
    assert.equal(data.chrono.clock.time,"00:10");
});

test("contest rolls can be reproduced, including d20 edge cases", () => {
    const run = seed => { const rng = makeRng(seed); return Array.from({length:40}, () => rollDie(rng,20)); };
    assert.deepEqual(run(42), run(42));
    assert.notDeepEqual(run(41), run(42));
    assert.equal(d20Key(20,20,22,2,true),"miss");
    assert.equal(d20Key(20,20,22,2,false),"crit");
    assert.equal(d20Key(1,16,15,2,false),"fumble");
    assert.equal(d20Key(11,13,15,2,false),"graze");
});
