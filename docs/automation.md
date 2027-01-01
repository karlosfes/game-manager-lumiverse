# What runs automatically

The power button controls Game Manager across chats. New installations start with **Enabled**, **Pre-pass router** and **Agentic updates** on. Updates preserve a saved off switch. To resume an older game, switch on all three. **Auto-inject** supplies [missing prompt blocks](../README.md#first-campaign) by default. The preset remains unchanged.

Choose saved connections in **Settings → Extensions → Game Manager → Models by feature** before your first message. If you leave everything inherited, the active connection handles the work. The router and tracker can each make a request on top of the story. Dice, combat and generated sheets can add calls. Assigning parts of a pass to other connections adds one call per distinct additional connection in that pass.

## When you send a message

| Trigger | What happens |
| --- | --- |
| New action | Before narration, the router checks for rolls, payments, skill use, contests, ally actions, warnings, relevant facts, rewrites and story notes. An unrecognized router reply can fall back to matching a tracked skill or resource. |
| Uncertain action | The dice model proposes possible outcomes. The game rolls locally and gives the result to the narrator. |
| Payment | A known amount changes the balance once. If the amount is missing, the Transactions model can estimate it. |
| Story reply of at least 100 characters after trimming | The tracker reads the exchange and updates the enabled parts of the game. This can include resources, attributes, traits, items, statuses, skills, cooldowns, XP, custom fields, warnings and threads. |
| Changes to the cast | The tracker can rename someone, change sides, archive an enemy, record a knockout, clear it or record death. Roster rotation can bench and return allies. |
| Bonds or time enabled | The tracker can add or resolve relationship threads, advance the clock, maintain schedules and create or resolve plans. These features and roster rotation are opt-in. |
| Random encounters enabled | Eligible tracked turns have a configurable chance of generating a new enemy. The defaults are 15% and a limit of three active enemies. The roll skips active contests, turns with reported arrivals, regenerations and manual reruns. This option starts off. |
| A fight or other contest | Enabled rules determine which models run. These can include enemy or rival actions, an oracle for the current contest, or ally actions and a clash resolver in legacy combat. Quick Battle can replace the story with a local round summary. |
| Router Heat enabled | The tracker can put the router to sleep. A quiet action skips routing. A new enemy, a named skill or resource, or a fight or trade action can wake it. |
| Greeting, short reply or completed Quick Battle summary | No automatic post-pass tracker call. A short reply can still have a pre-pass on the player action. |

## Switching apps during a turn

Starting in 0.4.0, Spindle runs automatic checks for the open chat on the server. It uses the selected connections and the last saved sheet if the screen cannot answer. It can finish tracking and save the result while the screen is locked. Tap the change log under the reply to inspect saved updates when notifications and message attachments are enabled.

If the connection drops just as you send a message, Lumiverse may start the request without a document ID. Game Manager checks for a single recently disconnected document for that account and chat within five seconds. It skips ambiguous requests and previews. This interval applies to identifying the sender, not to the length of the generation.

The pre-story check has a 112-second budget within Lumiverse's two-minute limit. Expired choices use their default. Switching chats, closing the WebView, a stopped server or a provider timeout can still interrupt work. Manually generated proposals need the same document to recover the reply and still require review before application.

## When the game waits for you

- **New ally or enemy** — With Spawn review on, the tracker creates a review chip. Opening it requests the sheet. Review, refine and apply it, or dismiss it. With Spawn review off, the enemy tracker can add a minimal enemy directly.
- **Automatic enemy sheets** — Enable **Dyn Enemy Creation** alongside **Spawn review**, **Enemies**, the character creator and agentic updates. A detected enemy then gets a generated sheet without an approval step. This option starts off, matching SillyTavern. Allies still use review.
- **Setup and Auto Build** — Start Setup Scenario to get a proposed party and campaign. Promoting a lightweight roster ally can leave a Needs build banner. Choose **Auto Build** to generate the missing sheet from the ally's note and review it before applying.
- **Skill trees** — Open **Skills → Skill Tree** to generate a segment. The optional per-chat Auto-extend setting generates six more tiers after the first unlock on the last tier. An incomplete segment can trigger one retry. Edit mode also provides refinement and revert.
- **Rerun** — The button rechecks the last answer from its baseline. It can use its own model. Normal tracking runs without pressing it.

## Browser comparison

The comparison used [Game Manager 1.75](https://github.com/closuretxt/game-manager-st/tree/b29e92009445129840712eab5b5b44c13c4fda81) installed unchanged in [SillyTavern 1.20.2](https://github.com/SillyTavern/SillyTavern/tree/ee4bd4fd7bcafc58e35bbad0df2af8b8498859e4) and this port in [Lumiverse 1.3.0](https://github.com/prolix-oc/Lumiverse/tree/57367c590015564b4ad4808558ca81c54846b33a). Chromium drove the running apps. The tests used chat input, game controls and host generation, swipe and delete operations. Local OpenAI-compatible endpoints returned scripted XML and narration. The comparison checked the requests, prompt contents and saved game data. Random results, identifiers and message indices vary.

| Check | Observed result |
| --- | --- |
| Refine a setup, pay three coins and read a map | Both went from 80 to 77 coins and 8 to 7 energy. The sheet had 7 Insight, Focused mood, two ropes, Dazed status and 25 XP. Trust rose from 20 to 24. The clock advanced from 09:00 to 09:30. |
| Follow-up turns | Both cleared a status, warning and story thread, recorded a plan as kept, updated the player's schedule, advanced a day, moved an ally to and from the roster and changed sides twice. |
| Threshold and switches | Both skipped tracking at 99 characters and ran it at 100. Turning off Agentic updates left routing active. Turning off Enabled left only narration. |
| Creation and review | Both generated and refined a proposed ally, dismissed an enemy proposal, created a full enemy with dynamic creation enabled, and added a minimal enemy with review off. Auto Build waited for a click. Skill-tree generation, refinement and revert restored the original nodes. |
| Contests | The runs covered combat, legacy combat, Quick Battle, a race, a scored event and a challenge. A party member was excluded as a rival. An outside competitor triggered the rival model in both race and scoring. |
| Saved connections | A second Lumiverse run pinned separate profiles for routing, payments, dice, tracker details, wizard, Auto Build, recruits, enemies, combat and rivals. Request logs confirmed the selected profiles. A split tracker still applied the item and XP changes once. |
| Regenerate, continue, rerun and delete | A second answer used the original baseline. Continuing and rerunning invoked tracking. Deleting an answer restored energy. Deleting the preceding player action refunded its three coins. |
| Slow browser | With Chromium held for 3.5 seconds, Lumiverse finished routing and dice before narration. Both preset macros supplied their expected context. |

### Differences observed

- In the original, an amount-free payment raised a missing `getContext` error. A sleeping router also encountered a status-bubble error when waking during a notification. Lumiverse completed the accountant call and the named-skill wake-up in those cases.
- SillyTavern saved energy values of 5 and 6 for two swipes. Navigating back left the displayed state at 6 in the tested version. Lumiverse restored 5 and then 6 without repeating the payment or making another model request.
- The original could save a swipe before a dynamic enemy sheet arrived. Lumiverse waits for the sheet and coalesces duplicate reports for the same enemy within the turn.

Additional Lumiverse checks for 0.3.0 covered per-chat persona selection, six tiers expanding to twelve, item and skill use with an unsent draft, undo, random enemies, distinct saved connections and prompt injection with zero, one and two preset macros. The model responses were scripted.

Mobile checks for 0.3.1 used the frontend and server from [the Android nightly](https://github.com/prolix-oc/Lumiverse-AndroidApp/releases/tag/android-v0.3.5-nightly.20261230.96) with touch input in Chromium. The tests covered widths of 320, 360 and 740 pixels, saved character and persona images, uploading and removing an override, and moving an enemy into the party and back. Two declined requests shared one notice and left the sheet and chat unchanged. Seven saved rolls and a seven-action contest each collapsed to a single row. The Android emulator failed during system startup, before a native WebView test could run.

For 0.3.2, a browser freeze closed the Spindle connection while a local model was answering. With 0.3.1 the model finished but the skill stayed on "Resolving…". With 0.3.2 the same document recovered the response, applied damage once and allowed Undo. Separate interruptions during preparation, narration and tracking each produced one call per stage. A simulated four-minute pause tested recovery of a model result and a save acknowledgement. These tests used the APK's server and frontend under Chromium. A complete Android shutdown or a new document loses the original session.

For 0.4.0, touch Chromium ran the Android nightly’s frontend and server with scripted model responses. Freezing right after Send for 0.8, 1, 9 and 10 seconds produced one router, story and tracker call per turn. During the longer freezes the saved Health value changed before resume. A payment and random encounter survived two freezes during one turn. The balance fell by two once and one enemy joined through the selected Random enemy connection. Generate and Generate Setup each returned a review from a single request. Separate tests checked cancellation, late results, repeated disconnects, unchanged drafts, portraits, Undo and the floating launcher while tracking was off.

The [regression tests](../source/tests/automation.test.js) can be run with `npm test` from `source/`. The browser comparison exercises the integrations with controlled replies. It does not establish model quality, physical Android behavior, group chat behavior or parity for every rules combination. Keep the active chat open while the models work.
