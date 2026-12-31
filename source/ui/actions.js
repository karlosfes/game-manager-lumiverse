import { getContext } from "../host/context.js";
import { gmSettings, containerEnabled, automation, configureAutomation } from "../core/features.js";
import { stateManager, playerNames } from "../core/stateManager.js";
import { prepareAction, targets, useAction, passTurn, canUndo, undoAction } from "../core/actions.js";
import { encounterAvailable, rollEnemy } from "../core/encounters.js";
import { gmNotify } from "../core/debug.js";

const button = (label,icon,id) => $('<button type="button">').attr("id",id).addClass("menu_button")
    .append($("<i>").addClass("fa-solid fa-" + icon),document.createTextNode(" " + label));
const help = text => $("<div>").addClass("gm_act_hint").text(text);
const box = () => $("<section>").addClass("gm_act_box");
const field = (label,input) => $("<label>").addClass("gm_act_field").append($("<span>").text(label),input);
const line = (...elements) => $("<div>").addClass("gm_act_row").append(...elements);
const select = (id,rows,value,onChange) => {
    const el = $("<select>").attr("id",id);
    for (const [key,name] of rows) el.append($("<option>").val(key).text(name));
    if (value != null) el.val(value);
    return el.on("change",() => onChange(el.val()));
};

let draft = {kind:"skill",local:false}, pending = "";
export function chooseAction(actor,entry,kind) {
    draft = {actorId:actor.id,kind,entryId:entry.id,local:draft.local};
}
async function run(label,fn,refresh) {
    if (pending) return;
    pending = label;
    refresh();
    try {
        await getContext().perform(fn);
        draft.intent = "";
        if (getContext().alive()) requestAnimationFrame(() => {
            const view = $("#gm_tab_content")[0], record = $(".gm_act_record")[0];
            if (!view || !record || !getContext().alive()) return;
            const below = record.getBoundingClientRect().bottom - view.getBoundingClientRect().bottom;
            if (below > 0) view.scrollTop += below + 12;
        });
    } catch (err) {
        if (!err.reported && getContext().alive()) gmNotify(err.message,"warning");
    } finally {
        pending = "";
        if (getContext().alive()) refresh();
    }
}

export function renderActions(content,refresh) {
    const data = stateManager.getData();
    const panel = $("<div>").addClass("gm_actions").appendTo(content);
    const update = patch => { Object.assign(draft,patch); refresh(); };
    const actors = data.characters;
    const actor = actors.find(c => c.id === draft.actorId)
        || playerNames().map(name => stateManager.getCharacter(name)).find(Boolean)
        || actors[0];
    const kinds = [["skill","Skills","skills"],["item","Items","inventory"]].filter(k => containerEnabled(k[2]));
    const top = box().append(line($("<b>").text("Actions"),help("Game Manager only")));
    panel.append(top);
    if (!actor || !kinds.length || !gmSettings().enabled) {
        top.append(help(!gmSettings().enabled ? "Game Manager is off." : !actor ? "No party members." : "Skills and Inventory are disabled."));
    } else {
        if (!kinds.some(k => k[0] === draft.kind)) draft.kind = kinds[0][0];
        draft.actorId = actor.id;
        top.append(line(field("Actor",select("gm_act_actor",actors.map(c=>[c.id,c.name]),actor.id,id =>
            update({actorId:id,entryId:null,targetId:null,consume:undefined,intent:""}))),
            field("Action",select("gm_act_kind",kinds,draft.kind,kind =>
                update({kind,entryId:null,targetId:null,consume:undefined,intent:""})))));
        const skill = draft.kind === "skill";
        const entries = actor[skill ? "skills" : "inventory"];
        const entry = entries.find(e => e.id === draft.entryId) || entries[0];
        if (!entry) {
            top.append(help(skill ? "No skills." : "No items."));
        } else {
            if (draft.entryId !== entry.id) Object.assign(draft,{entryId:entry.id,consume:undefined,targetId:null});
            const options = entries.map(e => [e.id, e.name + (skill ? (e.cooldown_left ? " · Wait " + e.cooldown_left : e.cost ? " · " + e.cost : "") : " ×" + e.qty)]);
            const candidates = targets(data);
            const target = candidates.find(c=>c.id === draft.targetId) ||
                (/\b(damage|attack|strike|harm|hit)\b/i.test(entry.description) && candidates.find(c=>data.enemies.includes(c))) ||
                candidates.find(c=>c === actor) || candidates[0];
            draft.targetId = target?.id;
            top.append(field(skill ? "Skill" : "Item", select("gm_act_entry",options,entry.id,id =>
                update({entryId:id,targetId:null,consume:undefined,intent:""}))));
            const description = $("<div>").addClass("gm_act_description").text(entry.description || "No description.");
            top.append(description);
            if (!skill) {
                draft.consume ??= !/\b(reusable|permanent|not consumed|unlimited)\b/i.test(entry.description);
                const use = $('<input type="checkbox" id="gm_act_consume">').prop("checked",draft.consume)
                    .on("change",()=>{ draft.consume = use.prop("checked"); });
                top.append($("<label>").addClass("gm_act_check").append(use," Consume one from inventory"));
            }
            top.append(line(field("Target",select("gm_act_target",candidates.map(c => [c.id,
                c.name + (c === actor ? " · Self" : data.enemies.includes(c) ? " · Enemy" : "")]),target?.id,id => update({targetId:id}))),
                field("Resolve with",select("gm_act_mode",[["model","Saved model"],["local","Local rules"]],draft.local ? "local":"model",
                    value=>update({local:value === "local"})))));
            if (target?.resources.length) top.append(help(target.resources.map(r => r.name + " " + r.value).join("  ·  ")));
            const resource = select("gm_act_resource",[["","No effect"],...(target?.resources || []).map(r=>[r.name,r.name])],"",()=>{});
            const delta = $('<input type="number" id="gm_act_delta" min="-1000000" max="1000000" value="0" step="1">');
            if (draft.local) {
                top.append(line(field("Target resource",resource),field("Change (+/−)",delta)));
            } else {
                const goal = $('<input id="gm_act_intent" maxlength="300" placeholder="Optional intent">').val(draft.intent || "");
                top.append(goal.on("input",()=>{draft.intent=goal.val();}));
            }
            let reason;
            try {
                const {costs} = prepareAction(data,draft);
                const notes = costs.map(c => "Spend " + c.amount + " " + c.resource.name);
                if (skill && Number(entry.cooldown)) notes.push("Cooldown " + entry.cooldown + (Number(entry.cooldown) === 1 ? " turn" : " turns"));
                if (notes.length) top.append(help(notes.join(" · ")));
            } catch (e) { reason = e.message; }
            if (reason) top.append(help(reason).addClass("gm_act_error"));
            const submit = button(pending || (skill ? "Use skill" : "Use item"),skill ? "bolt" : "box-open","gm_act_use")
                .addClass("gm_act_primary").prop("disabled",!!reason || !!pending).on("click",()=>{
                    const req = {...draft,resource:resource.val(),delta:Number(delta.val())};
                    run("Resolving…",()=>useAction(req),refresh);
                });
            top.append(submit);
        }
    }
    const log = box().append(line($("<b>").text("Action log"),
        button("Wait","hourglass-half","gm_act_wait").attr("title","Advance all cooldowns one turn without spending a resource")
            .prop("disabled",!gmSettings().enabled || !targets(data).some(c=>c.skills.some(s=>s.cooldown_left>0)))
            .on("click",()=>run("Waiting…",passTurn,refresh)),
        button("Undo","rotate-left","gm_act_undo").prop("disabled",!canUndo()).on("click",()=>run("Undoing…",undoAction,refresh))));
    const history = Array.isArray(data.actions) ? data.actions : [];
    if (!history.length) log.append(help("No actions yet."));
    for (const a of history) {
        if (!a?.name) continue;
        const row = $("<div>").addClass("gm_act_record");
        row.append($("<strong>").text([a.actor,a.name,a.target].filter(Boolean).join(" → ")),
            $("<div>").text(String(a.summary || "")));
        if (Array.isArray(a.changes)) row.append(help(a.changes.join(" · ")));
        log.append(row);
    }
    panel.append(log);
    if (pending) panel.find("input,button,select").prop("disabled",true);
}

let showEncounters;
export function renderEncounters(content,refresh) {
    const cfg = automation();
    const card = box().addClass("gm_encounters");
    const roll = button(pending || "Random enemy","dice","gm_enemy_roll").addClass("gm_act_primary")
        .prop("disabled",!encounterAvailable() || !!pending)
        .on("click",()=>run("Generating…",()=>rollEnemy(),refresh));
    const settings = $("<div>").attr("id","gm_encounter_options");
    const status = help("");
    const chevron = $("<i>").addClass("fa-solid");
    const heading = $('<button type="button" aria-controls="gm_encounter_options">')
        .addClass("gm_encounter_toggle").append(chevron,$("<b>").text("Encounters"),status);
    const display = () => {
        const open = showEncounters ?? !window.matchMedia("(max-width:768px),(pointer:coarse) and (max-width:1100px)").matches;
        settings.prop("hidden",!open);
        heading.attr("aria-expanded",String(open));
        chevron.toggleClass("fa-chevron-down",open).toggleClass("fa-chevron-right",!open);
        const opts = automation();
        status.text(stateManager.getEnemies().length + "/" + opts.limit + " active · " +
            (opts.encounters ? opts.chance + "% auto" : "Auto off"));
    };
    heading.on("click",()=>{ showEncounters = settings.prop("hidden"); display(); });
    const toggle = $('<input id="gm_auto_enemy" type="checkbox">').prop("checked",cfg.encounters)
        .on("change",()=>{ configureAutomation({encounters:toggle.prop("checked")}); display(); });
    const number = (key,max) => {
        const input = $('<input type="number" min="1" step="1">').attr({id:"gm_enemy_"+key,max}).val(cfg[key]);
        return input.on("change",()=> {
            configureAutomation({[key]:Number(input.val())});
            input.val(automation()[key]);
            display();
            roll.prop("disabled", !encounterAvailable() || !!pending);
        });
    };
    const theme = $('<input maxlength="200" id="gm_enemy_theme" placeholder="Optional theme, e.g. forest spirits">').val(cfg.theme)
        .on("input",()=>configureAutomation({theme:theme.val()}));
    settings.append(theme,
        line(field("Chance per turn (%)",number("chance",100)),field("Active enemy limit",number("limit",12))),
        $("<label>").addClass("gm_act_check").append(toggle," Roll automatically after tracked turns"));
    display();
    card.append(heading,roll,settings);
    content.append(card);
}
