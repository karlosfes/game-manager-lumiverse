// This is the shared contract for the model picker and the Spindle worker.
// Parents only supply defaults. A child can pin its own saved LLM connection.
export const ACTIVE = "@active";
export const GROUPS = [
    ["turn", "Turns", [
        ["default", "Game Manager default", "", "All features inherit this unless you choose a different connection.", "connection_profile"],
        ["router", "Pre-pass router", "default", "Reads actions, suggests skills and rewrites, and chooses rolls and transactions.", "premaster_profile"],
        ["tracker", "Post-pass tracker", "default", "Updates sheets, resources, warnings, roster, bonds, progression and time."],
        ["useSkill", "Use a skill", "default", "Resolves a skill in Actions without sending a chat message."],
        ["useItem", "Use an item", "default", "Resolves an item in Actions without sending a chat message."],
        ["manual", "Rerun tracker", "tracker", "Rechecks the last reply from the panel."],
        ["dice", "Dice rolls", "router", "Proposes outcomes for a skill or chance check.", "dice_profile"],
        ["transactions", "Transactions", "router", "Decides costs and gains, including the accountant fallback.", null, "transaction"]
    ]],
    ["action", "Router details", [
        ["rewrite", "Action rewrite", "router", "Clarifies the player’s intent.", null, "rewrite"],
        ["suggest", "Skill suggestions", "router", "Matches the action to a tracked skill.", null, "skill"],
        ["allyPlan", "Contest ally actions", "router", "Chooses actions for allies outside legacy combat.", null, "act"],
        ["rollPlan", "Roll decision", "router", "Decides whether a check is needed.", null, "roll"],
        ["battlePlan", "Combat detection", "router", "Identifies fights and reactive defenses.", null, "combat"],
        ["contestPlan", "Contest detection", "router", "Starts, pauses or ends other competitions.", null, "contest contest_end"],
        ["preWarnings", "Action warnings", "router", "Raises or clears warnings before narration.", null, "warning"],
        ["relevance", "Relevant context", "router", "Chooses relevant resources for the story.", null, "relevant"],
        ["notes", "Story notes", "router", "Passes contextual remarks to the narrator.", null, "note"]
    ]],
    ["tracking", "Tracker details", [
        ["resources", "Resource changes", "tracker", "Updates character and shared values.", null, "change_values"],
        ["attributes", "Attributes", "tracker", "Adjusts attributes.", null, "set_attributes"],
        ["traits", "Traits", "tracker", "Updates descriptive traits.", null, "set_traits"],
        ["inventory", "Inventory", "tracker", "Adds or removes items.", null, "add_items remove_items"],
        ["transfers", "Changes of allegiance", "tracker", "Moves characters between enemies and the party.", null, "transfer"],
        ["statuses", "Statuses", "tracker", "Applies or clears conditions.", null, "set_statuses clear_statuses"],
        ["useSkills", "Skill use", "tracker", "Tracks skills and cooldowns.", null, "use_skills"],
        ["progression", "Experience", "tracker", "Awards experience for progression.", null, "grant_exp"],
        ["custom", "Custom fields", "tracker", "Updates custom tracked entries.", null, "update_custom"],
        ["warnings", "Story warnings", "tracker", "Follows warnings after narration.", null, "warnings"],
        ["threads", "Story threads", "tracker", "Follows open story threads.", null, "threads"],
        ["enemies", "Enemy tracking", "tracker", "Follows enemy arrivals and departures.", null, "enemies"],
        ["recruits", "New character detection", "tracker", "Creates briefs for spawn review.", null, "new_characters"],
        ["renames", "Name changes", "tracker", "Tracks character identity changes.", null, "renames"],
        ["rotation", "Roster rotation", "tracker", "Tracks who joins or leaves the scene.", null, "scene_cast"],
        ["death", "Permadeath", "tracker", "Tracks character deaths.", null, "deaths"],
        ["knockout", "Knockouts", "tracker", "Tracks incapacitation and recovery.", null, "knockouts"],
        ["bonds", "Bonds", "tracker", "Tracks relationship changes and stages.", null, "bonds"],
        ["clock", "Clock, schedules and plans", "tracker", "Tracks time and plans in the world.", null, "chrono"],
        ["heat", "Router heat", "tracker", "Wakes or pauses the router.", null, "router"]
    ]],
    ["setup", "Scenario & sheets", [
        ["wizard", "Scenario wizard", "router", "Creates the initial campaign and its party.", "wizard_profile"],
        ["wizardRefine", "Refine scenario", "wizard", "Revises the setup using your feedback."],
        ["character", "Create character", "wizard", "Builds a new party member."],
        ["characterRefine", "Refine character", "character", "Revises a party member’s proposed sheet."],
        ["buildSheet", "Complete a sheet", "character", "Fills in an existing character marked for generation."],
        ["spawnParty", "Review a new ally", "character", "Generates a sheet from a tracker brief."],
        ["enemy", "Create enemy", "wizard", "Builds an enemy from the character creator.", "enemy_creation_profile"],
        ["enemyRefine", "Refine enemy", "enemy", "Revises an enemy’s proposed sheet."],
        ["spawnEnemy", "Review a new enemy", "enemy", "Prepares a proposed enemy for review."],
        ["randomEnemy", "Random enemy", "enemy", "Builds a new opponent on demand or for a random encounter."],
        ["autoEnemy", "Dynamic enemy creation", "enemy", "Builds an enemy immediately without review."],
        ["skills", "Generate skill tree", "wizard", "Creates or extends a six-tier segment."],
        ["skillsRefine", "Refine skill tree", "skills", "Revises the latest segment."]
    ]],
    ["combat", "Combat", [
        ["combat", "Combat AI default", "router", "Shared default for combatants and rival decisions.", "combat_profile"],
        ["allyAI", "Ally actions", "combat", "Chooses allied actions in legacy combat."],
        ["enemyAI", "Enemy actions", "combat", "Chooses enemy actions in fights, including Quick Battle."],
        ["clashes", "Legacy clash resolver", "dice", "Adjudicates exchanges in the legacy combat system."],
        ["clashOracle", "Fight oracle", "dice", "Judges fight rounds, including Quick Battle."]
    ]],
    ["contests", "Other contests", [
        ["raceOpposition", "Race rivals", "combat", "Chooses actions for rivals during a race."],
        ["raceOracle", "Race oracle", "dice", "Judges race outcomes."],
        ["scoresOpposition", "Score rivals", "combat", "Chooses moves in scored competitions."],
        ["scoresOracle", "Score oracle", "dice", "Judges scored rounds."],
        ["challengeOracle", "Challenge oracle", "dice", "Judges challenges and obstacles."]
    ]]
];
export const MODELS = new Map(GROUPS.flatMap(([, , rows]) => rows.map(([key,label,parent,hint,legacy,tags]) =>
    [key, { key, label, parent, hint, legacy, tags: tags?.split(" ") }])));
export function legacyChoices(settings) {
    const values = {};
    for (const {key,legacy} of MODELS.values()) {
        if (legacy && typeof settings[legacy] === "string" && settings[legacy]) values[key] = settings[legacy];
    }
    return values;
}
export function summaries(rows) {
    return rows.filter(p => p.id && (!p.kind || p.kind === "llm")).map(p => ({
        id:p.id, name:p.name || p.model || p.id, model:p.model || "", provider:p.provider || "", is_default:!!p.is_default
    }));
}
export function choiceFor(feature, values) {
    if (!MODELS.has(feature)) throw new Error("Unknown Game Manager model assignment.");
    for (let k = feature; k; k = MODELS.get(k).parent) {
        if (values[k]) return values[k];
    }
    return ACTIVE;
}
export function resolveModel(feature, values, profiles, active) {
    const selected = choiceFor(feature, values);
    if (selected === ACTIVE) {
        if (active) return profiles.find(p => p.id === active);
        return profiles.find(p => p.is_default);
    }
    return profiles.find(p => p.id === selected);
}
export function validateChoices(values, previous, profiles) {
    if (!values || typeof values !== "object" || Array.isArray(values)) throw new Error("Invalid model selections.");
    const clean = {};
    for (const [key, value] of Object.entries(values)) {
        if (!MODELS.has(key) || typeof value !== "string") throw new Error("Invalid model selection.");
        if (!value) continue;
        if (value !== ACTIVE && value !== previous[key] && !profiles.some(p => p.id === value))
            throw new Error(MODELS.get(key).label + " needs an available saved connection. Refresh the list.");
        clean[key] = value;
    }
    return clean;
}

// Preserve the original single pre/post call by default. Only explicit overrides
// for enabled features split a pass, once per distinct saved connection.
export function planGeneration(feature, parts, values, profiles, active) {
    function target(key) {
        const profile = resolveModel(key, values, profiles, active);
        if (!profile) {
            throw new Error(MODELS.get(key).label + " needs a saved connection. Open Game Manager → Models to choose one.");
        }
        return profile.id;
    }
    const main = { id: target(feature), exclude: [] };
    const calls = new Map([[main.id, main]]);
    const pass = feature === "manual" ? "tracker" : feature;
    if (pass === "router" || pass === "tracker") {
        for (const {key, parent, tags} of MODELS.values()) {
            if (!tags || parent !== pass || !parts?.[key] || !values[key]) continue;
            const id = target(key);
            if (id === main.id) continue;
            if (!calls.has(id)) calls.set(id, { id, include: [] });
            calls.get(id).include.push(...tags);
            main.exclude.push(...tags);
        }
    }
    return [...calls.values()];
}

export function restrictPrompt(messages, call) {
    const names = (call.include || call.exclude).map(t => "<" + t + ">").join(", ");
    const instruction = call.include
        ? "Your only assignment for this pass is to return these top-level tools when appropriate: " + names + ". Use the original tool format. Omit all other tools. If none apply, return <nothing/>."
        : "Another specialist handles the following top-level tools. Omit them from this pass: " + names + ".";
    return messages.map((m, i) => i ? m : { ...m, content: m.content + "\n\n" + instruction });
}

// Restrict each reply to the owning model's tool blocks. This also prevents
// an over-eager specialist from awarding XP or spending a resource twice.
export function mergeReplies(feature, calls, replies) {
    if (calls.length === 1) return replies[0];
    const regex = tags => new RegExp("<(" + tags.join("|") + ")\\b[^>]*?(?:\\/>|>[\\s\\S]*?<\\/\\1\\s*>)", "gi");
    let base = String(replies[0] || "").replace(regex(calls[0].exclude), "");
    const extra = calls.slice(1).flatMap((call,i) => String(replies[i+1] || "").match(regex(call.include)) || []);
    if (feature === "router" && extra.length) base = base.replace(/<nothing\b[^>]*>/gi, "");
    return [base, ...extra].join("\n").trim() || "<nothing/>";
}
