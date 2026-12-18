# Game Manager for Lumiverse

A Spindle extension for Lumiverse 1.2.5 and 1.3.0 staging. Run a campaign in a chat with a party, roster, inventory, shared resources, progression, skill trees, bonds, a world clock and contests. You can edit sheets by hand or have a model set up and track the game.

**Automatic tracking starts off.** The setup wizard and other manual generation buttons make model calls when you use them. With tracking on, one story reply can trigger several additional requests. Review **Profiles** and your provider's pricing before enabling it.

## Version 0.1.1

This release fixes the blocked frontend UUID error during Spindle installation. The frontend uses Lumiverse’s UUID helper when available. Older hosts use browser random values that work over plain HTTP on a LAN. No new permissions or save migration are required.

If 0.1.0 failed to install, retry from the `main` branch. If it is already listed, update the existing Git installation and reload the browser tab.

## Install from GitHub

The prebuilt extension is at the repository root. No build or changes to Lumiverse core are needed.

1. If this repository is private, the Lumiverse server needs authenticated Git read access. If you only have access in your browser, use the local installation below.
2. As the server owner, open **Spindle → Extensions → Add Extension → Install from Source**. Enter `https://github.com/karlosfes/game-manager-lumiverse.git` and select `main`.
3. Review and grant the requested permissions, enable **Game Manager**, and reload your browser tab.

## Install locally

[Download the tested installation ZIP](https://github.com/karlosfes/game-manager-lumiverse/raw/refs/heads/main/downloads/Game-Manager-Lumiverse.zip) while signed in to GitHub.

1. Locate the Lumiverse server's data folder. The default is `data` under its working directory. If you set `DATA_DIR` or use a container, use that configured folder or mounted data volume.
2. Choose one of the following downloads and check the resulting path against the tree below.
   - **Game-Manager-Lumiverse.zip** from [downloads/](downloads/) contains the complete directory structure. Extract it into the **extensions** subfolder. This tested local build has automatic Git updates disabled.
   - **Code → Download ZIP** on GitHub contains the repository files. Create `extensions/game_manager/repo/` and copy the contents of the extracted `game-manager-lumiverse-main` folder into it. For updates, replace the files manually or use the Git installation above.

   ```text
   <DATA_DIR>/extensions/game_manager/repo/
       spindle.json
       dist/backend.js
       dist/frontend.js
       source/
       README.md
       LICENSE
   ```
3. Sign in as the server owner. In **Spindle → Extensions**, select **Import Local**. Review and grant the requested permissions and enable **Game Manager**. Reload the browser tab and open a chat.

## First campaign

Open a chat and select the dice icon beside the message box or choose **Game Manager** from the chat Extras menu. Use the gear for settings. You can also open **Settings → Extensions → Game Manager** while a chat is active.

- In your active Lumiverse preset, add the two macros below once each to enabled prompt blocks. Save the preset.
- Choose a connection in Lumiverse. Under **Game Manager settings → Profiles**, you can assign different connections to the tracker, pre-master, wizard, dice, enemy creation and ally/enemy AI. Empty slots fall back through the corresponding profile chain to your active connection. Recheck them after deleting a profile.
- Open the panel and select the pencil to enter edit mode. Choose **Setup Scenario**, describe the setting and party, then **Generate Setup**. Review the proposal before applying it. You can also choose **Add Character** and edit resources manually.
- Use the sliders for this chat's features. Turn on **Enabled** or use the power button when ready. This switch applies across your chats. Keep the active chat open until tracking finishes.
- Try an action in the chat. The hotbar puts a skill or item into the composer for you to review before sending. To check persistent context, star a resource and inspect the next prompt preview. A preview will leave the current roll field empty.

| Preset macro | Suggested position | What it supplies |
| --- | --- | --- |
| `{{gamemaster-low-priority}}` | Before chat history | Persistent context including warnings, selected resources and enabled clock details |
| `{{gamemaster-high-priority}}` | Near the final instructions | Results for this turn, including rolls and transaction checks |

Either macro can expand to an empty string. When enabled, bond annotations are added alongside the relevant history messages. Regenerating an answer reuses the stored action result. Swiping between answers can restore their saved game states.

## Bring a game over from SillyTavern

1. Export the original chat in **JSONL** format with its metadata. The first line must contain `chat_metadata.game_manager.data`. A plain text transcript lacks the game data.
2. Open the target Lumiverse chat. Use the gear and **Export save** to keep a backup of any existing campaign.
3. Choose **Import save**, select the JSONL or a Game Manager JSON backup, verify the party count and confirm. Check the party sheet and per-chat rules afterward.

Import replaces this chat's current game, annotations and rollback history. It leaves the conversation unchanged. To transfer the conversation as well, import it separately in Lumiverse first. Portable saves carry campaign data and per-chat features. Message history, old swipe snapshots, local portrait files, unfinished setup drafts and global settings including profile choices stay behind.

## Data and permissions

The backend checks chat access and uses Spindle's per-user storage. Settings are in `settings.json`, campaigns in `chats/<chat-id>.json` and uploaded portraits in `portraits/` within the extension's user directory. Back up the server data folder for a full restore. A chat transcript alone cannot restore this extension's state. A stale save from a second tab is rejected. Reopen that chat to pick up the saved version.

| Permission | Use |
| --- | --- |
| `chats`, `characters`, `personas` | Read the open chat, card, persona and portrait references |
| `world_books` | Read activated lore and optionally force matching party entries for one generation |
| `generation` | Run requested model calls through Lumiverse connections |
| `context_handler`, `interceptor` | Prepare the current turn before prompt assembly and place bond annotations |
| `chat_mutation` | Append the local round summary when Quick Battle replaces a narration |

Model requests can include recent messages and game data. Depending on the action and deep context settings, they may also include the card, persona, author's note and activated lore. Consider which providers can see those details. The extension uses Lumiverse's connection service and stores no provider credentials.

## Compatibility and limits

- The game engine runs in the main browser document selected by Lumiverse. Keep that tab active. Headless generations, a suspended mobile browser, or changing chats during processing can skip tracking. The pre-turn hook has a two-minute time limit. A timeout can allow narration to proceed without that turn's results.
- Book filters use Lumiverse world book names. Lore activation uses the saved conversation. Additional wizard text does not independently trigger more books. The optional party rule requests matching global and character entries within the host's budget. It does not edit books or apply SillyTavern's numeric ordering boost.
- Profiles are selected per request. Recreate any SillyTavern connection choices and check host-specific macros in custom instructions. Some interface features use Lumiverse 1.2.5's chat markup, especially the hotbar and inline cards.
- Tested with a local Lumiverse server, Chromium and a deterministic OpenAI-compatible test provider. Checks covered setup, a tracked turn, macro contents, preview, reload, regeneration, swipe, deletion rollback, hotbar insertion and save transfer. Real-provider output quality, group chats, every contest variant and full Quick Battle play remain unverified.

## Build and test

From the `source/` folder with Node.js 22 or later and npm, run the following commands. The test command rebuilds both entry points.

```sh
npm ci
npm test
```

Use `npm run build` for a build alone. The bundles in `dist/` include the runtime dependencies. The host bridge lives in `source/frontend.js`, `source/backend.js` and `source/host/`. Rules, prompts and interface modules are under `source/core/`, `source/inject/`, `source/settings/`, `source/ui/` and `source/util/`. The tests include a mock Spindle host that loads the bundled backend.

When changing the source, commit the rebuilt entry points in `dist/` alongside the source changes. Keep the license, source and notices available to users of your modified version.

## Source and license

Original [Game Manager for SillyTavern](https://github.com/closuretxt/game-manager-st/tree/b29e92009445129840712eab5b5b44c13c4fda81), copyright © 2026 closuretxt. Distributed under the GNU Affero General Public License version 3. See [LICENSE](LICENSE).

This independent 0.1.0 port was modified on 2026-12-15 for [Lumiverse 1.2.5](https://github.com/prolix-oc/Lumiverse/tree/d60addb2f0064b358bff7edf51d1c8bfc815908e). Changes cover the Spindle frontend and backend, UI integration, generation hooks, prompt macros, lore and profiles, per-user saves, campaign transfer, packaging and tests. The corresponding source is included. If serving a modified build to others, offer them the matching source under the AGPL.

Bundled dependencies include [jQuery 3.7.1](JQUERY-LICENSE.txt) and [Font Awesome Free 6.7.2](FONT-AWESOME-LICENSE.txt). Font Awesome icons and font © Fonticons, Inc.
