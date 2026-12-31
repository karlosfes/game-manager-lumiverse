import test from "node:test";
import assert from "node:assert/strict";
import { bind } from "../host/context.js";
import { defaultSettings } from "../settings/settingsManager.js";
import { stateManager } from "../core/stateManager.js";
import { applyProposal, parseSetupXml, sanitizeProposal } from "../core/setupWizard.js";
import { runTransaction } from "../core/transactions.js";
import { statusBubble } from "../ui/statusBubble.js";
import { handlePostTurn, manualRun } from "../inject/postTurn.js";
import { restoreSnapshot, restoreSwipeState } from "../core/snapshots.js";

// Run the real tracking, parser, state and rollback code without the panel.
globalThis.$ = () => ({ toggleClass() {}, css() {} });
const story = { id:"story", swipe_id:0, name:"Narrator", mes:"a".repeat(100) };
function fixture(reply, settings = {}) {
    const calls = [];
    const prefs = { ...structuredClone(defaultSettings), notify_attach:false, notify_enabled:false, ...settings };
    const data = { characters:[{ id:"p", name:"Elowen", resources:[{name:"Energy",value:8,min:0,max:10}] }] };
    const st = bind({
        chatId:"game", activeConnection:()=>"local", changed() {}, alive:()=>true,
        loaded:{ settings:{data:prefs}, game:{data:{manager:{data}}}, portraits:[], personas:[],
            info:{chat:[{id:"action", is_user:true, mes:"Read the map", name:"Player"},{...story}]} },
        async call(method, req) {
            if (method === "generate") {
                calls.push(req.feature);
                return reply(req.feature,req.messages);
            }
            throw new Error("Unexpected host call " + method);
        }
    });
    stateManager.init();
    return {st, calls, prefs};
}

test("fresh games track a 100-character reply once and manual reruns use its baseline", async () => {
    const {calls,prefs} = fixture(() => '<change_values><char>Elowen</char><resource name="Energy" delta="-1"/></change_values>');
    assert.equal(prefs.enabled && prefs.pre_pass && prefs.auto_update, true);
    await handlePostTurn(1);
    assert.deepEqual(calls, ["tracker"]);
    assert.equal(stateManager.getCharacters()[0].resources[0].value, 7);
    await manualRun();
    assert.deepEqual(calls, ["tracker","manual"]);
    assert.equal(stateManager.getCharacters()[0].resources[0].value, 7);
});

test("skip greetings, user/system messages, quick rounds, short replies and disabled tracking", async () => {
    const {st,calls,prefs} = fixture(() => "<nothing/>");
    for (const change of [{is_user:true}, {is_system:true}, {gm_quick:{swipe:0}}, {mes:"  "+"x".repeat(99)+" "}] ) {
        st.chat[1] = {...story,...change};
        await handlePostTurn(1);
    }
    st.chat[1] = {...story};
    for (const option of ["enabled","auto_update"]) {
        prefs[option] = false;
        await handlePostTurn(1);
        prefs[option] = true;
    }
    st.chat.shift();
    await handlePostTurn(0);
    assert.deepEqual(calls, []);
});

test("two enemy tags share one automatic sheet, included when navigating back to the swipe", async () => {
    const {calls} = fixture(async (feature,messages) => {
        if (feature === "tracker") return '<enemies><enemy action="add" name="Wolf"/></enemies><new_characters><char name="Wolf" kind="enemy" details="Scout in the fog" level="3"/></new_characters>';
        assert.match(messages.at(-1).content, /Scout in the fog/);
        await new Promise(resolve => setTimeout(resolve, 20));
        return '<setup><party><char name="Scout"><resource name="Health" value="22" min="0" max="30"/></char></party></setup>';
    }, {dynamic_enemy_creation:true});
    await handlePostTurn(1);
    assert.deepEqual(calls, ["tracker","autoEnemy"]);
    const enemies = () => stateManager.getData().enemies.map(e => [e.name,e.resources[0].value]);
    assert.deepEqual(enemies(), [["Wolf",22]]);
    restoreSnapshot(1);
    assert.deepEqual(enemies(), []);
    restoreSwipeState(1,0);
    assert.deepEqual(enemies(), [["Wolf",22]]);
});

test("one post-pass fills sheet, inventory, XP, time, schedule, plan, relationship and warnings", async () => {
    const {calls} = fixture(() => `
        <change_values><char>Elowen</char><resource name="Energy" delta="-1"/></change_values>
        <set_attributes><char>Elowen</char><attribute name="Insight" value="7"/></set_attributes>
        <set_traits><char>Elowen</char><trait name="Mood" value="Focused"/></set_traits>
        <add_items><char>Elowen</char><item name="Rope" qty="2"/></add_items>
        <remove_items><char>Elowen</char><item name="Compass" qty="1"/></remove_items>
        <set_statuses><char>Elowen</char><status name="Dazed" effect="Clumsy"/></set_statuses>
        <use_skills><char>Elowen</char><skill name="Pathfinding"/></use_skills>
        <grant_exp><char>Elowen</char><exp amount="25"/></grant_exp>
        <update_custom><entry name="Route" value="North"/></update_custom>
        <warnings><warning name="Wind" text="Strong wind"/></warnings>
        <threads><thread name="Trip" text="Cross the pass" ref="route"/></threads>
        <chrono><clock_update days="0" hours="0" minutes="30"/>
        <new_schedule owner="Player" date="03/17/2030">09:30 Watch the bridge
        10:30 Meet the guide</new_schedule>
        <plan_new title="Market" date="03/17/2030" time="11:00">Buy rope</plan_new></chrono>
        <bonds><bond_thread char="Mara" name="Ally" effect="Trust +4">Shared supplies</bond_thread></bonds>`,
        {feature_chrono:true,feature_bonds:true});
    applyProposal(sanitizeProposal(parseSetupXml(`<setup name="The Lost Atlas"><party>
        <char name="Elowen"><resource name="Energy" value="8" min="0" max="10"/>
        <attribute name="Insight" value="4"/><trait name="Mood" value="Calm"/>
        <skill name="Pathfinding" cooldown="3"/><item name="Compass" qty="1"/></char>
        <char name="Mara"><resource name="Health" value="40" min="0" max="40"/></char></party>
        <custom name="Route" value="Unknown"/><progression enabled="true" exp_base="100" exp_growth="1.1" max_level="99" skill_points="1"/>
        <bonds><bar name="Trust" start="20"/></bonds><clock date="03/17/2030" time="09:00"/></setup>`)));
    await handlePostTurn(1);
    const d = stateManager.getData();
    const [hero,ally] = d.characters;
    assert.deepEqual(calls, ["tracker"]);
    assert.equal(hero.resources[0].value, 7);
    assert.equal(hero.attributes[0].value, 7);
    assert.equal(hero.traits[0].value, "Focused");
    assert.deepEqual(hero.inventory.map(i => [i.name,i.qty]), [["Rope",2]]);
    assert.equal(hero.statuses[0].name,"Dazed");
    assert.equal(hero.skills[0].cooldown_left,3);
    assert.equal(hero.progression.exp,25);
    assert.equal(d.custom[0].value,"North");
    assert.equal(d.warnings[0].name,"Wind");
    assert.equal(d.threads[0].name,"Trip");
    assert.equal(d.chrono.clock.time,"09:30");
    assert.equal(d.chrono.schedules.player["03/17/2030"][1].activity,"Meet the guide");
    assert.equal(d.chrono.plans[0].title,"Market");
    assert.deepEqual(Object.values(ally.bond.values),[24]);
});

test("the router's known payment skips the accountant and a missing amount invokes it", async t => {
    const {calls} = fixture(() => '<transaction applies="true" amount="-4" comparison="Guide fee"/>');
    t.mock.method(statusBubble,"result",()=>{});
    const coins = {name:"Coins",qty:80};
    stateManager.getData().sharedResources.push(coins);
    assert.ok(await runTransaction(coins,"Spend three Coins",0,{delta:-3}));
    assert.equal(coins.qty,77);
    assert.deepEqual(calls,[]);
    assert.ok(await runTransaction(coins,"Pay the guide",0,{delta:0}));
    assert.equal(coins.qty,73);
    assert.deepEqual(calls,["transactions"]);
});

test("a narrated rest can restore stamina through tracking once, up to its cap", async () => {
    const {st,calls} = fixture(() => '<change_values><char>Elowen</char><resource name="Stamina" delta="7"/></change_values>');
    const resource = stateManager.getCharacters()[0].resources[0];
    resource.name = "Stamina";
    st.chat[0].mes = "I sleep at the inn.";
    st.chat[1].mes = "Elowen sleeps soundly through the night. When morning comes, she wakes refreshed and ready for the next leg of the journey.";
    await handlePostTurn(1);
    assert.deepEqual(calls,["tracker"]);
    assert.equal(resource.value,10);
});
