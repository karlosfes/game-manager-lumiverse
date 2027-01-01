# Game Manager 1.75 on Spindle

The [original README](https://github.com/closuretxt/game-manager-st/blob/b29e92009445129840712eab5b5b44c13c4fda81/README.md) shows the party, sheet, skill tree, combat, dice and notifications. Those six screenshots guided the layout. The port uses the 1.75 rules and styles, so controls introduced after a screenshot can still appear. The gear and sliders open settings and per-chat options in Lumiverse.

## Where to find things

| In Game Manager | What you can do |
| --- | --- |
| Party, pencil on | Set up a scenario, refine a proposal, edit the brief, add a character, configure the standard card or adjust progression |
| Party or enemy sheet | Edit resources, attributes, inventory, skills, passives, statuses and traits. Upload a portrait and adjust its crop on the party row |
| Skills → Skill Tree | Generate a six-tier segment, inspect prerequisites, unlock and refund nodes. Edit mode adds refinement, revert and regeneration controls |
| Roster and Enemies | Promote or bench allies, review proposed sheets, keep enemies in the archive, and restore them later |
| Resource Manager and Custom | Track shared resources and campaign fields. Star values for persistent prompt context |
| Chat mode sliders | Choose feature settings for this chat, including bonds, time, death, party lore and contest rules |
| Actions | Resolve a skill or item using a saved connection or a local resource change. Costs, inventory and cooldowns apply to the selected character. The log holds the latest 30 actions. Undo covers the latest unchanged result in this session |
| Floating dice bubble | Open the panel even while tracking is off. Hold and drag to move the bubble |
| Panel footer | Toggle Auto-inject, open Models, and use the optional Quick Battle and Router Heat buttons |
| Message cards | Inspect odds, rolls and applied round effects. Quick Battle writes a plain-language result for later context and displays the round card in the chat |

## Model assignments

Choose a saved LLM connection at any level in **Models by feature**. Selections apply to the current Lumiverse account. The extension stores connection IDs. Keys and provider configuration remain in Lumiverse.

| Picker tab | Tasks |
| --- | --- |
| Turns | Default connection, pre-pass router, post-pass tracker, manual rerun, dice, transactions, item use and skill use |
| Router details | Action rewrite, skill suggestions, ally actions, roll decision, combat detection, other contest detection, warnings, relevant resources and story notes |
| Tracker details | Resource changes, attributes, traits, inventory, allegiance, statuses, skill use, XP, custom fields, warnings, threads, enemies, recruits, name changes, roster, death, knockout, bonds, clock and router heat |
| Scenario & sheets | Generate and refine scenarios, party members, enemies and skill trees. Complete a sheet, prepare an ally or enemy for review, automatically create enemy sheets or roll a random encounter |
| Combat | Combat default, legacy allies, enemy actions, legacy clash resolution and fight oracle |
| Other contests | Rivals and oracle for races and scored rounds, plus the challenge oracle |

A model assignment takes effect when that task runs. It does not turn on a disabled feature. A router or tracker override applies to its top-level XML tools. Clock updates, schedules and plans share the clock tool. A manual rerun uses its own primary connection and keeps any explicit tracker detail overrides. Rule-based dice sampling, arithmetic, cooldowns, XP calculations and scripted opponents run locally.

The original [agent guide](https://github.com/closuretxt/game-manager-st/blob/b29e92009445129840712eab5b5b44c13c4fda81/docs/AGENTIC.md) and [tool reference](https://github.com/closuretxt/game-manager-st/blob/b29e92009445129840712eab5b5b44c13c4fda81/docs/TOOL_TAGS.md) describe the game logic. Follow this repository's [installation and preset instructions](../README.md) for Lumiverse.

## World books

The optional party rule matches enabled global and character entries by name or alias for the current generation. On hosts supporting prompt-local entries, ordinary matches get a temporary +100 priority and order boost. The original stays in the book and is excluded from that prompt to prevent duplicates. Entries with sticky timing, cooldowns, delays or automation retain their original IDs and use forced activation alone. Older hosts also use forced activation alone. Lumiverse controls the final budget and ordering.

For deep context, the named-outlet filter applies to entries with an outlet name. Ordinary activated lore passes through in this mode. The world-book option filters entire books. Choose **Off** to skip all lore, and leave **Show all to Wizard** unchecked to keep the same restriction during setup and character generation.

## Testing a configuration

1. Start with a spare chat. Check the Auto-inject switch in the panel. Save a default and a different dice connection, then reopen the picker to confirm them.
2. Enable Game Manager and apply a scenario. Star one shared resource and open a prompt preview. It should show persistent context without charging for a roll.
3. Try an uncertain action. Compare the displayed roll to the high-priority result in the story prompt. Check your provider logs to confirm the assigned connections.
4. Regenerate the answer. The same action result should carry over. Navigate back to the first swipe to check its saved state.
5. Export the campaign before trying a different save or switching between installation methods.
