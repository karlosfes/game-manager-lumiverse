// Skill trees — per-character node graphs generated in 6-tier segments.
// The LLM only PROPOSES structure (names, costs, requirements); the code owns
// all the math: point spending, requirement checks and reward syncing into
// the sheet. Same contract as progression (LLMs never compute anything).
//
// A tree grows lazily: the first segment (tiers 1-6) is generated on demand,
// and whenever an unlocked node reaches the frontier the next 6 tiers can be
// generated. Unlocked rewards are synced into the sheet as normal entries
// tagged with from_tree, so they surface everywhere (injection, lists) for
// free — the tree structure itself is NEVER injected into the story prompt.

import { getContext } from "../host/context.js";
import { gmSettings } from "./features.js";
import { logDebug } from "./debug.js";
import { stateManager } from "./stateManager.js";
import { progression } from "./progression.js";
import { genId } from "./schemas.js";
import { skillGuidelines } from "./skillGuidelines.js";
import { skillXml, passiveXml } from "./sheetXml.js";
import { generateFor } from "../util/connectionService.js";
import { buildDeepContext } from "../util/loreContext.js";
import { scenarioBriefBlock } from "./scenarioBrief.js";

// Tiers generated per LLM call (passives make long segments work fine).
const SEGMENT_TIERS = 6;
const generating = new Set();
const NODE_TYPES = ["active", "passive", "stat", "upgrade"];

function settings() {
    return gmSettings();
}

function escAttr(v) {
    return String(v ?? "")
        .replace(/&/g, "&" + "amp;")
        .replace(/</g, "&" + "lt;")
        .replace(/>/g, "&" + "gt;")
        .replace(/"/g, "&" + "quot;");
}

// Compact sheet summary for the generation prompt (no tree dump) — skills and
// passives render with their FULL descriptions: the generator must know what
// each skill currently reads like before proposing an upgrade to it.
function charSummary(char) {
    const track = progression.trackOf(char);
    const lines = [
        `<char name="${escAttr(char.name)}" level="${track.level}" skill_points="${track.skill_points}">`,
        `<resources>${(char.resources || []).map(r => escAttr(r.name)).join(", ") || "none"}</resources>`,
        `<attributes>${(char.attributes || []).map(a => `${a.name} ${a.value}`).join(", ")}</attributes>`,
        `<skills>${(char.skills || []).map(s => skillXml(s)).join("") || "none"}</skills>`,
        `<passives>${(char.passives || []).map(p => passiveXml(p)).join("") || "none"}</passives>`,
    ];
    lines.push("</char>");
    return lines.join("\n");
}

export const skillTree = {
    SEGMENT_TIERS,

    // Master switch: global feature flag AND progression being on (trees
    // spend the points progression awards).
    isEnabled() {
        return !!settings().feature_skill_tree && progression.isEnabled();
    },

    // Lazily creates the empty tree on a party character. Returns it or null.
    ensureTree(charId) {
        const char = stateManager.getCharacter(charId);
        if (!char) return null;
        if (!char.skillTree || typeof char.skillTree !== "object") {
            char.skillTree = { generated_tiers: 0, nodes: [] };
        }
        return char.skillTree;
    },

    // ---------- generation ----------

    // Generates the next six-tier segment. Returns
    // the new nodes or null on failure. `userWish` is the player's optional
    // "want anything in specific?" input (also used as refine feedback).
    busy(charId) { return generating.has(charId); },

    async generateSegment(charId, userWish = "", previousSegment = null, replace = false) {
        if (!this.isEnabled() || !settings().enabled || this.busy(charId)) return null;
        const char = stateManager.getCharacter(charId);
        const live = this.ensureTree(charId);
        if (!char || !live) return null;
        generating.add(charId);
        try {
            // The live tree and points stay intact until a replacement validates.
            const before = JSON.stringify(live);
            const base = replace ? 0 : live.generated_tiers - (previousSegment ? SEGMENT_TIERS : 0);
            if (base < 0 || (previousSegment && live.nodes.some(n => n.tier > base && n.unlocked))) return null;
            const tree = { generated_tiers:base, nodes:replace ? [] : live.nodes.filter(n => n.tier <= base) };
            const nodes = await this._requestSegment(char, tree, userWish, previousSegment);
            if (!nodes || !getContext().alive() || !settings().enabled || !this.isEnabled() ||
                stateManager.getCharacter(charId)?.skillTree !== live || JSON.stringify(live) !== before) return null;
            if (replace) this.resetTree(charId);
            live.nodes = tree.nodes.concat(nodes);
            live.generated_tiers = base + SEGMENT_TIERS;
            stateManager.emitChange("skill_tree_generated");
            return nodes;
        } catch (e) {
            console.error("[Game Manager] skill tree generation failed:", e);
            return null;
        } finally {
            generating.delete(charId);
        }
    },

    async _requestSegment(char, tree, userWish, previousSegment) {
        const cfg = progression.getConfig();
        const frontier = tree.nodes.filter(n => Math.trunc(Number(n.tier) || 0) === tree.generated_tiers);
        // Refine pass: the segment being replaced is fed back so the LLM
        // improves it instead of inventing a fresh one.
        const refining = Array.isArray(previousSegment) && previousSegment.length > 0;
        const systemPrompt = [
            refining
                ? "You are the skill-tree architect for a tabletop-style roleplay manager. REFINE the existing segment of a character's skill tree listed in CURRENT SEGMENT below."
                : "You are the skill-tree architect for a tabletop-style roleplay manager. Design the NEXT segment of a character's skill tree.",
            "",
            ...(refining ? [
                "REFINEMENT PASS — the current segment is listed below. Improve it, don't mindlessly rebuild it:",
                "- Keep surviving nodes' ids, tiers and tree position stable so the structure stays anchored.",
                "- Follow the player's feedback — and when it asks for a better design, you may rebalance, reword, repurpose, drop or add nodes freely; ids and tiers may shift only for nodes you actually change.",
                "- Emphasis on DETAIL: sharper branch identities, real trade-offs and signature moments over generic bonuses.",
                "",
            ] : []),
            "Output ONLY a <skilltree> block, one <node/> per skill tree node:",
            '<skilltree><node id="n1" tier="4" cost="1" requires="n0" type="upgrade" target="Fireball" name="Greater Fireball" use_cost="3 Mana" description="+1 target, now costs 3 Mana."/></skilltree>',
            "",
            "Rules:",
            '- type is one of: "upgrade" (improves an EXISTING skill — set target="<exact skill name>"; description states exactly what changes and how the skill reads after the upgrade), "active" (brand-new skill the character deliberately uses in play), "passive" (permanent effect, no activation needed), "stat" (raises an attribute — description MUST read like "Strength +1").',
            "- PRIORITIZE UPGRADES: the tree's backbone deepens what the character already does. Introduce a brand-new active skill ONLY when the character has few (2 or fewer) — new actives are rare milestones, never filler.",
            "- BUILDS MUST MATTER: give each branch a clear identity (burst vs sustain, offense vs defense, mobility vs control...), offer competing paths inside a tier so two players pick differently, and prefer trade-offs and signature moments over generic small bonuses.",
            "- FORK, DON'T CHAIN: open 2-4 distinct branch roots in the segment's first tier and fork branches again deeper down (a node may have several descendants) — the tree must WIDEN as it deepens, never run as single-file chains.",
            "- LEVEL BALANCE: the sheet header states the character's level — a tier N node is roughly for a level N+2 character. Calibrate power to that: at level 1 (base Health 100, attributes around 5) skills typically deal 5-15 damage or an equivalent effect, scaling up gradually with level and tier. A node should feel meaningful where it unlocks, never game-breaking. Respect the world's max_level (stated in EXP CURVE): calibrate the deepest tiers toward the cap's tier anchors, never past the cap's implied power.",
            "- tier: integers continuing from the frontier given below. Produce exactly 6 tiers, 3-5 nodes per tier.",
            "- cost: skill points, integer >= 1, set by the node's POWER (not its position): incremental or utility effects cost 1-2, solid build-defining effects 3-4, powerful signature effects 5-6, and only truly transformative capstones go higher.",
            "- requires: space-separated node ids that must be unlocked first (frontier nodes and/or same-segment nodes). Segment-entry nodes should chain from the frontier when it makes sense; every deeper node must depend on at least one earlier node, and no single node may be the sole gateway to an entire tier.",
            '- For active skills set use_cost="3 Mana" (an integer followed by an exact resource name from the sheet, or "Free") and cooldown="2" (turns). For upgrades include these attributes ONLY when changing that value. Supply the new absolute value. Keep cost for the skill point price.',
            "- ACTIVE SKILL USAGE: an active node's description must read like a usable skill — what the character does, the concrete effect, and any resource cost — and MUST end with \"Cooldown: N turns\" (1 turn = 1 player message). N is never below 2 and scales with strength: minor or utility effects 2, solid combat effects 3, powerful effects 4, transformative capstones 5 or more. Never omit the cooldown and never phrase it differently.",
            "- Descriptions have no length limit, but state exact numbers (damage, targets, duration, bonuses) — never vague quantifiers like \"some\", \"a bit\" or \"chance to\".",
            "- Respect the character's sheet, world and the user's wish. Keep names short.",
            "- Never repeat nodes that already exist in the tree, be creative and unique.",
            "",
            skillGuidelines(),
        ].join("\n");

        const userParts = [];
        const s = settings();
        const brief = scenarioBriefBlock();
        if (brief) userParts.push(brief);
        if (s.deep_context) {
            const deep = await buildDeepContext(String(userWish || ""));
            if (deep) userParts.push("<deep_context>", deep, "</deep_context>");
        }
        userParts.push(`CHARACTER SHEET:\n${charSummary(char)}`);
        const cap = Math.max(1, Math.trunc(Number(cfg.max_level) || 99));
        const tierAnchors = String(cfg.exp_guidelines || "").trim();
        userParts.push(`EXP CURVE: exp_base=${cfg.exp_base}, exp_growth=${cfg.exp_growth}, max_level=${cap}, skill_points_per_level=${cfg.skill_points_per_level}, bonus_every=${cfg.bonus_every}`);
        if (tierAnchors) userParts.push(`TIER ANCHORS (world seniority ladder): ${tierAnchors}`);
        userParts.push(tree.generated_tiers > 0
            ? `FRONTIER (last generated tier ${tree.generated_tiers}); new tiers are ${tree.generated_tiers + 1}-${tree.generated_tiers + SEGMENT_TIERS}:\n${frontier.map(n => `<node id="${escAttr(n.id)}" tier="${n.tier}" type="${escAttr(n.type)}" name="${escAttr(n.name)}" unlocked="${!!n.unlocked}">${escAttr(n.description)}</node>`).join("\n")}`
            : `This is the FIRST segment: tiers 1-${SEGMENT_TIERS}. Tier 1 nodes have no requirements.`);

        // Refine pass: show the segment being replaced so the LLM edits it.
        if (refining) {
            userParts.push(`CURRENT SEGMENT (tiers ${tree.generated_tiers + 1}-${tree.generated_tiers + SEGMENT_TIERS}) — improve these nodes, don't replace them:\n${previousSegment.map(n => `<node id="${escAttr(n.id)}" tier="${n.tier}" cost="${n.cost}" type="${escAttr(n.type)}"${n.target ? ` target="${escAttr(n.target)}"` : ""} name="${escAttr(n.name)}"${(n.requires || []).length ? ` requires="${escAttr(n.requires.join(" "))}"` : ""}>${escAttr(n.description)}</node>`).join("\n")}`);
        }
        const wish = String(userWish || "").trim();
        if (wish) {
            userParts.push(`${refining ? "REFINEMENT FEEDBACK" : "PLAYER WISH"}:\n${wish}`);
        } else if (refining) {
            // Empty refine box: general creative pass instead of a bare prompt.
            userParts.push("REFINEMENT FEEDBACK:\n(none — general improvement pass: make the segment more creative and detailed. Sharpen each branch's identity, add trade-offs and signature moments, and make every description concrete and numeric. Keep the overall shape — rebuild only what genuinely gets better.)");
        }
        // Closing recency anchor at the VERY bottom of the full prompt.
        userParts.push("Reminder: whatever else you write, deliver the nodes inside <skilltree>...</skilltree> — that block is what the system reads.");

        const messages = [
            { role: "system", content: systemPrompt },
            { role: "user", content: userParts.join("\n\n") },
        ];
        for (let attempt = 0; attempt < 2; attempt++) {
            const reply = await generateFor(refining ? "skillsRefine" : "skills", messages);
            if (!getContext().alive() || !reply) return null;
            const nodes = this._parseTreeXml(String(reply), tree, char);
            if (new Set(nodes.map(n => n.tier)).size === SEGMENT_TIERS) return nodes;
            messages.push({ role:"assistant", content:String(reply).slice(0, 16000) },
                { role:"user", content:`The tree is incomplete. Return the complete XML with named nodes for every tier from ${tree.generated_tiers + 1} through ${tree.generated_tiers + SEGMENT_TIERS}. Use unique IDs and only earlier tiers as prerequisites.` });
        }
        return null;
    },

    _parseTreeXml(reply, tree, char) {
        const blockMatch = /<skilltree>([\s\S]*?)<\/skilltree>/i.exec(reply);
        const body = blockMatch ? blockMatch[1] : reply;
        const existing = new Set(tree.nodes.map(n => n.id));
        const baseTier = tree.generated_tiers;
        const out = [];
        const idMap = new Map(); // LLM id -> sanitized id (for requires remapping)

        const nodeRe = /<node\b([^>]*?)(?:\/>|>([\s\S]*?)<\/node>)/gi;
        let m;
        while ((m = nodeRe.exec(body)) !== null) {
            const attrs = {};
            const attrRe = /([a-zA-Z_]+)\s*=\s*(["'])(.*?)\2/gs;
            let a;
            while ((a = attrRe.exec(m[1] || "")) !== null) attrs[a[1].toLowerCase()] = a[3].replace(/&quot;/g, '"').replace(/&amp;/g, "&");
            const bodyText = String(m[2] ?? "").trim();

            const rawType = String(attrs.type || "").toLowerCase();
            let type = rawType === "skill" ? "active" : NODE_TYPES.includes(rawType) ? rawType : "passive";
            // Upgrades must target an existing skill; otherwise they degrade
            // to a plain passive so the tree never references ghosts.
            let target = String(attrs.target || "").trim();
            if (type === "upgrade") {
                const known = (char?.skills || []).some(sk => String(sk.name).toLowerCase() === target.toLowerCase());
                if (!known) {
                    type = "passive";
                    target = "";
                }
            } else {
                target = "";
            }
            let tier = Math.trunc(Number(attrs.tier));
            if (!Number.isFinite(tier)) tier = baseTier + out.length + 1; // fallback: fill sequentially
            if (tier <= baseTier || tier > baseTier + SEGMENT_TIERS || !attrs.name?.trim()) continue;
            if (out.filter(n => n.tier === tier).length >= 6) continue;
            const cost = Math.min(999, Math.max(1, Math.trunc(Number(attrs.cost) || 1)));
            const name = attrs.name.trim();
            const description = String(attrs.description || bodyText).trim();
            const rawId = String(attrs.id || "").trim();
            const id = !rawId || existing.has(rawId) ? genId() : rawId;
            if (rawId && !idMap.has(rawId)) idMap.set(rawId,id);
            existing.add(id);
            const node = { id, name, tier, cost, requiresRaw:String(attrs.requires || ""), type, target, description, unlocked:false };
            if (type === "active" || type === "upgrade") {
                if (attrs.use_cost?.trim()) node.useCost = attrs.use_cost.trim();
                if (/^\d{1,3}$/.test(attrs.cooldown)) node.cooldown = Number(attrs.cooldown);
            }
            out.push(node);
        }

        // Some models restart node IDs at each frontier. Resolve local parents
        // first, then older nodes, and never accept a cycle or forward edge.
        const byId = new Map([...tree.nodes, ...out].map(n => [n.id,n]));
        for (const node of out) {
            const parents = node.requiresRaw.split(/[\s,]+/).filter(Boolean).map(id => {
                const local = byId.get(idMap.get(id));
                return local?.tier < node.tier ? local : byId.get(id);
            }).filter(parent => parent?.tier < node.tier);
            node.requires = [...new Set(parents.map(n => n.id))];
            delete node.requiresRaw;
            if (!node.requires.length && node.tier > baseTier + 1) {
                const previous = out.filter(n => n.tier === node.tier - 1);
                const branch = out.filter(n => n.tier === node.tier).indexOf(node);
                if (previous.length) node.requires.push(previous[branch % previous.length].id);
            }
        }
        return out;
    },

    // ---------- unlocking ----------

    // Unlocks a node: checks points and requirements, spends the points and
    // syncs the reward into the sheet. Returns { ok, reason }.
    unlock(charId, nodeId) {
        if (!this.isEnabled()) return { ok: false, reason: "Skill trees are disabled." };
        if (this.busy(charId)) return { ok:false, reason:"Wait for the new tiers to finish." };
        const char = stateManager.getCharacter(charId);
        const tree = char?.skillTree;
        const node = tree?.nodes?.find(n => n.id === nodeId);
        if (!node) return { ok: false, reason: "Unknown node." };
        if (node.unlocked) return { ok: false, reason: "Already unlocked." };

        const track = progression.trackOf(char);
        const cost = Math.max(1, Math.trunc(Number(node.cost) || 1));
        if (track.skill_points < cost) {
            return { ok: false, reason: `Needs ${cost} skill point(s) — you have ${track.skill_points}.` };
        }
        for (const rid of node.requires || []) {
            const req = tree.nodes.find(n => n.id === rid);
            if (!req?.unlocked) {
                return { ok: false, reason: `Requires "${req?.name || rid}" first.` };
            }
        }
        if (!progression.spendPoints(charId, cost)) {
            return { ok: false, reason: "Could not spend skill points." };
        }

        // Reward helpers can emit intermediate UI updates. Publish the
        // unlock only after the reward is complete so auto-extension reads
        // a stable frontier and doesn't mistake that reward for a later edit.
        this._syncReward(char, node);
        node.unlocked = true;
        stateManager.emitChange("skill_tree_unlock");
        return { ok: true };
    },

    // Syncs an unlocked node's reward into the sheet as a normal entry
    // (tagged from_tree so resetTree can find and remove it again).
    _syncReward(char, node) {
        const tag = { from_tree: node.id };
        if (node.type === "active") {
            // The generation rules require the description to end with
            // "Cooldown: N turns" — parse it here so the code-controlled
            // cooldown engine actually enforces it (minimum 2 turns).
            const cdMatch = /cooldown:\s*(\d+)/i.exec(String(node.description || ""));
            const cooldown = Math.max(2, node.cooldown ?? (Number(cdMatch?.[1]) || 0));
            const cost = node.useCost || /\b(?:costs?|spends?)[: ]+([0-9]+\s+[\p{L}]+(?: [\p{L}]+)?)(?=[.,;\n]|$)/iu.exec(node.description)?.[1] || "";
            const entry = stateManager.addEntry(char.id, "skill", { name: node.name, description: node.description, cooldown, cost, ...tag });
            node.applied = { kind: "entry", type: "skill", entryId: entry?.id };
        } else if (node.type === "passive") {
            const entry = stateManager.addEntry(char.id, "passive", { name: node.name, ptype: "special", description: node.description, silent: true, ...tag });
            node.applied = { kind: "entry", type: "passive", entryId: entry?.id };
        } else if (node.type === "upgrade") {
            // Improves an EXISTING skill: the upgrade note is appended to the
            // skill's description (original kept on the node for refunds).
            const skill = (char.skills || []).find(sk => String(sk.name).toLowerCase() === String(node.target || "").toLowerCase());
            if (skill) {
                node.applied = { kind: "upgrade", entryId: skill.id, previousDescription: skill.description ?? "" };
                // Keep concrete costs and cooldowns in sync with the upgrade.
                // Independent branches can modify the same field in any order.
                const applied = node.applied;
                applied.order = 1 + Math.max(0,...char.skillTree.nodes.map(n => n.applied?.order || 0));
                for (const [key, value] of [["cost",node.useCost],["cooldown",node.cooldown]]) {
                    if (value == null) continue;
                    applied[key] = { before:skill[key] ?? (key === "cost" ? "" : 0), value };
                    skill[key] = value;
                }
                skill.description = [String(skill.description || "").trim(), `[${node.name}] ${node.description}`.trim()].filter(Boolean).join("\n");
            } else {
                // Target vanished since generation — grant it as its own skill.
                const entry = stateManager.addEntry(char.id, "skill", { name: node.name, description: node.description, silent: true, ...tag });
                node.applied = { kind: "entry", type: "skill", entryId: entry?.id };
            }
        } else if (node.type === "stat") {
            // Description reads like "Strength +1" — apply to the attribute,
            // creating it when missing.
            const m = /^(.+?)\s*([+-]?\d+)$/.exec(String(node.description || "").trim());
            const attrName = (m ? m[1] : node.description || node.name).trim();
            const delta = m ? Math.trunc(Number(m[2]) || 0) : 1;
            if (delta !== 0 && stateManager.applyDelta(char.id, "attribute", attrName, { delta, silent: true })) {
                node.applied = { kind: "delta", attrName, delta };
            } else {
                const entry = stateManager.addEntry(char.id, "attribute", {
                    name: attrName, value: Math.max(0, delta),
                    description: `Granted by skill tree node "${node.name}"`, ...tag,
                });
                node.applied = { kind: "entry", type: "attribute", entryId: entry?.id };
            }
        }
    },

    // Removes the reward a node granted (edit mode refunds).
    _unsyncReward(char, node) {
        const applied = node.applied;
        if (!applied) return;
        if (applied.kind === "entry" && applied.entryId) {
            // Only remove while the entry is still the tree's own (the user
            // may have edited it since — then it stays).
            const container = { skill: "skills", passive: "passives", attribute: "attributes" }[applied.type];
            const entry = (char[container] || []).find(e => e.id === applied.entryId);
            if (entry && entry.from_tree === node.id) {
                stateManager.removeEntry(char.id, applied.type, applied.entryId);
            }
        } else if (applied.kind === "upgrade" && applied.entryId) {
            // Restore the skill's pre-upgrade description — unless the entry
            // is the tree's own fallback skill, which is removed outright.
            const skill = (char.skills || []).find(e => e.id === applied.entryId);
            if (skill) {
                if (skill.from_tree === node.id) {
                    stateManager.removeEntry(char.id, "skill", skill.id);
                } else {
                    for (const key of ["cost","cooldown"]) {
                        if (!applied[key]) continue;
                        const next = char.skillTree.nodes.map(n=>n.applied)
                            .filter(a=>a?.entryId === skill.id && a[key] && a.order > applied.order)
                            .sort((a,b)=>a.order-b.order)[0];
                        if (next) {
                            if (next[key].before === applied[key].value) next[key].before = applied[key].before;
                        } else if (skill[key] === applied[key].value) skill[key] = applied[key].before;
                    }
                    const note = `[${node.name}] ${node.description}`.trim();
                    const text = String(skill.description || "");
                    if (text.includes(note)) skill.description = text.replace(note, "").replace(/\n\n/g, "\n").trim();
                }
            }
        } else if (applied.kind === "delta") {
            stateManager.applyDelta(char.id, "attribute", applied.attrName, { delta: -applied.delta });
        }
        delete node.applied;
    },

    // Edit mode: give the points back and unmark the node (structure kept).
    refund(charId, nodeId) {
        const char = stateManager.getCharacter(charId);
        const tree = char?.skillTree;
        const node = tree?.nodes?.find(n => n.id === nodeId);
        if (!node || !node.unlocked) return false;
        if (tree.nodes.some(n => n.unlocked && n.requires?.includes(nodeId))) return false;
        this._unsyncReward(char, node);
        node.unlocked = false;
        progression.refundPoints(charId, Math.max(1, Math.trunc(Number(node.cost) || 1)));
        stateManager.emitChange("skill_tree_refund");
        return true;
    },

    // Edit mode: refund every unlocked node, keep the structure.
    resetTree(charId) {
        const char = stateManager.getCharacter(charId);
        const tree = char?.skillTree;
        if (!char || !tree) return false;
        let total = 0;
        for (const node of [...tree.nodes].sort((a,b) => b.tier - a.tier)) {
            if (!node.unlocked) continue;
            this._unsyncReward(char, node);
            node.unlocked = false;
            total += Math.max(1, Math.trunc(Number(node.cost) || 1));
        }
        if (total > 0) progression.refundPoints(charId, total);
        stateManager.emitChange("skill_tree_reset");
        return total > 0;
    },

    // True when any unlocked node sits in the last generated tier — the
    // player reached the frontier and the next segment can be generated.
    shouldExtend(charId) {
        const char = stateManager.getCharacter(charId);
        const tree = char?.skillTree;
        if (!tree || !tree.generated_tiers || !tree.nodes?.length) return false;
        const frontier = tree.nodes.reduce((max,n) => Math.max(max, Number(n.tier) || 0), 0);
        return tree.nodes.some(n => n.unlocked && Number(n.tier) === frontier);
    },
};
