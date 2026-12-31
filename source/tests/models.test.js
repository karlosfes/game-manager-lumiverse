import test from "node:test";
import assert from "node:assert/strict";
import { ACTIVE, GROUPS, MODELS, choiceFor, legacyChoices, validateChoices, planGeneration,
    resolveModel, summaries, restrictPrompt, mergeReplies } from "../host/models.js";

const profiles = summaries([
    {id:"main", name:"A", model:"my-model", provider:"custom", is_default:true, metadata:{}, api_key:"secret", api_url:"secret"},
    {id:"side", name:"B", kind:"llm"}, {id:"third", name:"C"}, {id:"img", kind:"image"}
]);

test("all picker keys are unique, reach the active connection, and allow pinning", () => {
    assert.equal(MODELS.size, GROUPS.flatMap(g => g[2]).length);
    assert.equal(MODELS.size, 60);
    assert.equal(profiles.length,3);
    assert.deepEqual(Object.keys(profiles[0]).sort(),["id","is_default","model","name","provider"]);
    const tags = new Set();
    for (const [key, {parent, tags:owned}] of MODELS) {
        if (parent) assert.ok(MODELS.has(parent));
        assert.equal(choiceFor(key, {}), ACTIVE);
        assert.equal(resolveModel(key, {}, profiles, "side").id,"side");
        assert.equal(resolveModel(key, {}, profiles).id,"main");
        assert.equal(resolveModel(key, {default:"third", [key]:"side"}, profiles, "main").id,"side");
        assert.equal(resolveModel(key, {default:"side", [key]:ACTIVE}, profiles, "third").id,"third");
        assert.equal(resolveModel(key, {[key]:"missing"}, profiles, "main"),undefined);
        for (const t of owned || []) {
            assert.ok(!tags.has(parent+t),t);
            tags.add(parent+t);
        }
    }
});

test("prior settings carry over, with nearest parent and explicit active overrides", () => {
    const old = legacyChoices({connection_profile:"main",premaster_profile:"side",dice_profile:"third",
        wizard_profile:"wizard",combat_profile:"combat",enemy_creation_profile:"foe",unused:"other"});
    assert.deepEqual(old,{default:"main",router:"side",dice:"third",wizard:"wizard",combat:"combat",enemy:"foe"});
    for (const [key,id] of Object.entries({manual:"main",warnings:"main",rewrite:"side",character:"wizard",
        skillsRefine:"wizard",spawnEnemy:"foe",enemyAI:"combat",challengeOracle:"third"})) {
        assert.equal(choiceFor(key,old),id);
    }
    assert.throws(()=>validateChoices({dice:"unknown"}, {}, profiles),/available saved/);
    assert.throws(()=>validateChoices({invalid:"side"}, {}, profiles),/Invalid/);
    assert.deepEqual(validateChoices({dice:"old",skills:"",manual:ACTIVE},{dice:"old"},profiles),{dice:"old",manual:ACTIVE});
});

test("split only enabled tasks, group by connection, and isolate tracker tool results", () => {
    const enabled = {inventory:true, warnings:true, clock:true, death:false};
    const choices = {inventory:"side", warnings:"side", clock:"third", death:"lost"};
    assert.equal(planGeneration("tracker",enabled,{},profiles).length,1);
    assert.equal(planGeneration("tracker",enabled,{clock:"main"},profiles).length,1);
    const plan = planGeneration("tracker",enabled,choices,profiles);
    assert.deepEqual(plan.map(p=>p.id),["main","side","third"]);
    assert.deepEqual(plan[1].include,["add_items","remove_items","warnings"]);
    const messages = [{role:"system", content:"Rules"}, {role:"user",content:"My intent"}];
    const narrowed = restrictPrompt(messages,plan[1]);
    assert.match(narrowed[0].content,/<add_items>/);
    assert.deepEqual(narrowed[1], messages[1]);
    assert.equal(messages[0].content,"Rules");
    const answer = mergeReplies("tracker",plan,[
        '<warnings>wrong</warnings><chrono>wrong</chrono><change_values>correct</change_values>',
        '<warnings>correct</warnings><add_items>correct</add_items><change_values>wrong</change_values>',
        '<chrono>correct</chrono><warnings>wrong</warnings>'
    ]);
    assert.doesNotMatch(answer,/wrong/);
    assert.equal(answer.match(/correct/g).length,4);
    assert.throws(()=>planGeneration("tracker",{...enabled,death:true},choices,profiles),/Permadeath/);
    assert.equal(planGeneration("manual",enabled,{...choices,manual:"side"},profiles).length,2);
});

test("router specialists cannot duplicate a roll or leave a conflicting nothing marker", () => {
    const calls=planGeneration("router",{rewrite:true},{rewrite:"side"},profiles);
    const out=mergeReplies("router",calls,[
        '<nothing/><rewrite text="wrong"/>',
        '<rewrite text="Turn west"/><roll needed="true"/>'
    ]);
    assert.equal(out,'<rewrite text="Turn west"/>');
    assert.equal(mergeReplies("router",calls,["<nothing/>","<nothing/>"]),"<nothing/>");
    assert.equal(mergeReplies("router",[calls[0]],["Unmodified"]),"Unmodified");
});
