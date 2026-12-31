import test from "node:test";
import assert from "node:assert/strict";
import { bind } from "../host/context.js";
import { defaultSettings } from "../settings/settingsManager.js";
import { stateManager } from "../core/stateManager.js";
import { skillTree } from "../core/skillTree.js";
import { progression } from "../core/progression.js";
import { useAction, passTurn, canUndo, undoAction } from "../core/actions.js";
import { automation, configureAutomation } from "../core/features.js";
import { checkEncounter, rollEnemy } from "../core/encounters.js";
import { insertContext } from "../host/prompt.js";
import { captureSwipeState, restoreSnapshot, restoreSwipeState } from "../core/snapshots.js";

const health = {id:"h",name:"Health",value:12,min:0,max:20};
const enemy = '<setup><party><char name="Marsh cat"><resource name="Health" value="40" min="0" max="40"/><skill name="Claw"/></char></party></setup>';
const item = {kind:"item",actorId:"p",targetId:"p",entryId:"tonic"};
const skill = {kind:"skill",actorId:"p",targetId:"e",entryId:"ice"};
function game(reply) {
    const calls = [];
    const data = {
        characters:[{id:"p",name:"Nia",resources:[{...health},{id:"m",name:"Mana",value:6,min:0,max:10}],
            skills:[{id:"ice",name:"Ice",cost:"3 Mana",description:"Chill",cooldown:2}],
            attributes:[{id:"x",name:"Aim",value:2}],inventory:[{id:"tonic",name:"Tonic",qty:2}]}],
        enemies:[{id:"e",name:"Spider",resources:[{...health}]}]
    };
    const st = bind({chatId:"game",activeConnection:()=>"active",changed(){},alive:()=>true,
        loaded:{settings:{data:{...structuredClone(defaultSettings),deep_context:false}},
            game:{data:{manager:{data}}},portraits:[],personas:[],info:{chat:[
                {id:"u",is_user:true,mes:"Walk forward"},{id:"r",swipe_id:0,mes:"The trail forks."}
            ]}},
        async call(method,req) {
            assert.equal(method,"generate");
            calls.push(req.feature);
            return reply(req,calls.length);
        }
    });
    stateManager.init();
    return {st, calls, data, hero:data.characters[0]};
}
function segment(start=1,prefix="") {
    return "<skilltree>" + Array.from({length:6},(_,i) => {
        const type = ["active","stat","passive","upgrade","upgrade","passive"][i];
        const desc = i===0 ? "Costs 2 Mana. Cooldown: 3 turns" : i===1 ? "Aim +2" : "More accurate";
        return '<node id="n'+i+'" name="'+prefix+'Node '+i+'" tier="'+(start+i)+'" requires="'+(i ? "n"+(i-1):"")+'" type="'+type+'" target="Ice" cost="1" description="'+desc+'"/>';
    }).join("")+"</skilltree>";
}

test("level up, unlock rewards, respect dependencies, extend a frontier with reused IDs and reset",async()=>{
    const {hero}=game((_,i)=>segment(i===1?1:7));
    assert.equal(progression.grantExp("p",100).levels,1);
    assert.equal(hero.progression.skill_points,1);
    const nodes=await skillTree.generateSegment("p");
    assert.equal(nodes.length,6);
    assert.equal(skillTree.unlock("p","n1").ok,false);
    assert.ok(skillTree.unlock("p","n0").ok);
    assert.equal(hero.skills[1].cooldown,3);
    assert.equal(hero.skills[1].cost,"2 Mana");
    assert.equal(skillTree.unlock("p","n1").ok,false);
    progression.refundPoints("p",5);
    for (const n of nodes.slice(1)) assert.ok(skillTree.unlock("p",n.id).ok);
    assert.equal(hero.attributes[0].value,4);
    assert.equal(hero.passives.length,2);
    assert.match(hero.skills[0].description,/Node 3.*\n.*Node 4/);
    assert.equal(skillTree.refund("p","n0"),false);
    assert.ok(skillTree.shouldExtend("p"));
    const more=await skillTree.generateSegment("p");
    assert.equal(more[1].requires[0],more[0].id);
    assert.equal(new Set(hero.skillTree.nodes.map(n=>n.id)).size,12);
    assert.equal(skillTree.shouldExtend("p"),false);
    assert.ok(skillTree.resetTree("p"));
    assert.equal(hero.progression.skill_points,6);
    assert.equal(hero.skills.length,1);
    assert.equal(hero.skills[0].description,"Chill");
    assert.equal(hero.attributes[0].value,2);
    assert.equal(hero.passives.length,0);
    assert.equal(skillTree.resetTree("p"),false);
});

test("incomplete output retries once, failed regeneration preserves points, nodes and skills",async()=>{
    const {hero,calls}=game((_,n)=>n===2?segment():"<skilltree/>");
    progression.refundPoints("p",3);
    await skillTree.generateSegment("p");
    assert.ok(skillTree.unlock("p","n0").ok);
    const before=structuredClone(hero);
    assert.equal(await skillTree.generateSegment("p","",null,true),null);
    assert.deepEqual(hero,before);
    assert.equal(calls.length,4);
});

test("refinement replaces only the most recent segment and keeps earlier unlocks",async()=>{
    const {hero,calls}=game((_,n)=>segment(n===1?1:7,n===3?"New ":""));
    await skillTree.generateSegment("p");
    progression.refundPoints("p");
    skillTree.unlock("p","n0");
    const latest=await skillTree.generateSegment("p");
    await skillTree.generateSegment("p","Refine",latest);
    assert.equal(hero.skillTree.nodes.length,12);
    assert.ok(hero.skillTree.nodes[0].unlocked);
    assert.equal(hero.skillTree.nodes[6].name,"New Node 0");
    assert.deepEqual(calls,["skills","skills","skillsRefine"]);
});

test("off-chat uses charge once, clamp effects, enforce cooldowns and undo without touching messages",async()=>{
    const {st,data,hero,calls}=game(req=>req.feature==="useSkill" ?
        '{"summary":"Hit","effects":[{"resource":"Health","delta":-9}],"apply":[{"name":"Frost","effect":"Slow"}]}' :
        '{"summary":"Restored","effects":[{"resource":"Health","delta":12}]}');
    const original=structuredClone(st.chat);
    await useAction(skill);
    assert.equal(hero.resources[1].value,3);
    assert.equal(data.enemies[0].resources[0].value,3);
    assert.equal(data.enemies[0].statuses[0].name,"Frost");
    assert.equal(hero.skills[0].cooldown_left,2);
    await assert.rejects(useAction(skill),/Ready in/);
    await useAction(item);
    assert.equal(hero.inventory[0].qty,1);
    assert.equal(hero.resources[0].value,20);
    assert.equal(hero.skills[0].cooldown_left,1);
    assert.ok(canUndo());
    undoAction();
    const restored=stateManager.getCharacters()[0];
    assert.equal(restored.inventory[0].qty,2);
    assert.equal(restored.skills[0].cooldown_left,2);
    passTurn();
    await useAction({...item,local:true,consume:false,resource:"Health",delta:1});
    assert.equal(restored.inventory[0].qty,2);
    assert.equal(restored.resources[0].value,13);
    assert.equal(restored.skills[0].cooldown_left,0);
    assert.deepEqual(st.chat,original);
    assert.deepEqual(calls,["useSkill","useItem"]);
});

test("invalid model responses, unknown targets and unmet costs do not spend resources",async()=>{
    const {hero,calls,data}=game(()=>'{ "summary":"No", "effects":[{"resource":"Gold","delta":50}] }');
    const before=structuredClone(data);
    await assert.rejects(useAction(skill),/invalid action/);
    await assert.rejects(useAction({...skill,targetId:"missing"}),/target/);
    assert.deepEqual(data,before);
    hero.resources[1].value=1;
    await assert.rejects(useAction(skill),/Needs 3 Mana/);
    assert.equal(calls.length,1);
});

test("random enemies use their own connection, only on eligible new turns, and survive swipe navigation",async()=>{
    const {calls,st}=game(()=>enemy);
    const check=type=>checkEncounter(1,type,"<nothing/>");
    assert.equal(automation().encounters,false);
    await check("normal");
    configureAutomation({encounters:true,chance:100,limit:2});
    for(const type of ["continue","regenerate","swipe","manual"]) await check(type);
    await checkEncounter(1,"normal",'<enemies><enemy action="add" name="Cat"/></enemies>');
    assert.deepEqual(calls,[]);
    await check("normal");
    assert.equal(stateManager.getEnemies()[1].name,"Marsh cat");
    await check("normal");
    await assert.rejects(rollEnemy(),/limit/);
    assert.deepEqual(calls,["randomEnemy"]);
    assert.ok(captureSwipeState(1,0));
    restoreSnapshot(1);
    assert.ok(captureSwipeState(1,1));
    assert.ok(restoreSwipeState(1,0));
    assert.equal(stateManager.getEnemies()[1].name,"Marsh cat");
    assert.ok(restoreSwipeState(1,1));
    assert.equal(stateManager.getEnemies().length,1);
    await check("manual");
    assert.equal(stateManager.getEnemies().length,2);
    assert.deepEqual(calls,["randomEnemy"]);
    assert.equal(st.chat.length,2);
});

test("prompt placement handles missing, partial, both, disabled and continuation without mutating preset messages",()=>{
    const turn={low:"<context/>",high:"<turn/>",autoInject:true};
    const messages=[{role:"system",content:"Base"},{role:"user",content:"Try",sourceMessageId:"u"}];
    const out=insertContext(messages,turn,"normal");
    assert.deepEqual(out.messages.map(m=>m.content),["Base","<context/>","<turn/>","Try"]);
    assert.equal(messages.length,2);
    assert.equal(insertContext(out.messages,turn,"normal"),out.messages);
    messages[0].content+=" <turn/>";
    assert.deepEqual(insertContext(messages,turn,"normal").breakdown.map(r=>r.messageIndex),[1]);
    assert.equal(insertContext(messages,{...turn,autoInject:false},"normal"),messages);
    const prefill={role:"assistant",content:"Then",sourceMessageId:"r"};
    const more=insertContext([...messages,prefill],{...turn,lastId:"r",bonds:[["r","bond"]]},"continue");
    assert.equal(more.messages.at(-1),prefill);
    assert.ok(!more.messages.some(m=>m.content==="bond"));
});

test("cost and cooldown upgrades affect actual uses and refund in either branch order",async()=>{
    const upgraded = segment().replace('<skilltree>', '<skilltree>'
        + '<node id="a" tier="1" type="upgrade" target="Ice" name="Focus" use_cost="2 Mana" cooldown="1"/>'
        + '<node id="b" tier="1" type="upgrade" target="Ice" name="Mastery" use_cost="1 Mana" cooldown="0"/>');
    const {hero}=game(()=>upgraded);
    await skillTree.generateSegment("p");
    progression.refundPoints("p",2);
    assert.ok(skillTree.unlock("p","a").ok);
    assert.ok(skillTree.unlock("p","b").ok);
    assert.ok(skillTree.refund("p","a"));
    await useAction({...skill,local:true});
    assert.equal(hero.resources[1].value,5);
    assert.equal(hero.skills[0].cooldown_left,0);
    assert.ok(skillTree.refund("p","b"));
    assert.equal(hero.skills[0].cost,"3 Mana");
    assert.equal(hero.skills[0].cooldown,2);
    assert.equal(hero.skills[0].description,"Chill");
});

test("recruitment and defection keep the entire sheet, progression, tree and portrait",async()=>{
    const {hero}=game(()=>segment());
    await skillTree.generateSegment(hero.id);
    progression.refundPoints(hero.id,2);
    assert.ok(skillTree.unlock(hero.id,"n0").ok);
    hero.aliases=["Scout"];
    Object.assign(hero.progression,{level:7,exp:44,attr_points:3});
    stateManager.setCharacterAvatarFile(hero.id,"gm-00000000-0000-0000-0000-000000000001");
    stateManager.setCharacterBannerY(hero.id,35);
    const before=structuredClone(hero);
    const {parseToolBlocks, applyToolBlocks}=await import("../core/toolParser.js");
    for (const side of ["enemy","party"]) {
        const result = applyToolBlocks(parseToolBlocks('<transfer><move name="Nia" to="'+side+'"/></transfer>'));
        assert.ok(result);
        assert.deepEqual(stateManager.getSheet(hero.id),before);
    }
    const enemy = stateManager.characterToEnemy(hero.id);
    const benched = stateManager.enemyToRoster(enemy.id);
    const returned = stateManager.rosterToEnemy(benched.id);
    assert.deepEqual(returned,before);
    const entry=stateManager.enemyToRoster(returned.id);
    assert.deepEqual(stateManager.promoteRosterEntry(entry.id),before);
    assert.deepEqual(stateManager.enemyToCharacter(stateManager.characterToEnemy(hero.id).id),before);
});

test("stamina costs, waiting, capped recovery and undo remain local",async()=>{
    const {hero,calls}=game(()=>assert.fail("local action requested a model"));
    hero.resources[1].name="Stamina";
    hero.skills[0].cost="4 Stamina";
    await useAction({...skill,local:true});
    assert.equal(hero.resources[1].value,2);
    passTurn();
    assert.equal(hero.resources[1].value,2);
    await useAction({...item,local:true,resource:"Stamina",delta:10});
    assert.equal(hero.resources[1].value,10);
    assert.equal(hero.inventory[0].qty,1);
    undoAction();
    assert.equal(stateManager.getCharacter("p").resources[1].value,2);
    assert.deepEqual(calls,[]);
});

test("a refusal never spends items, mana or cooldown turns",async()=>{
    const {hero,calls}=game(()=>"I'm sorry, but I cannot assist with that request.");
    const before=structuredClone(hero);
    await assert.rejects(useAction(skill), /refused/);
    await assert.rejects(useAction(item), /refused/);
    assert.deepEqual(hero,before);
    assert.deepEqual(calls,["useSkill","useItem"]);
});
