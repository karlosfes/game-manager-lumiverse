# Game Manager for Lumiverse

Game Manager 0.4.0 ports [Game Manager 1.75 for SillyTavern](https://github.com/closuretxt/game-manager-st/tree/b29e92009445129840712eab5b5b44c13c4fda81) to Lumiverse with Spindle. Run a campaign with a party, roster, inventory, shared resources, progression, skill trees, bonds, a world clock and contests. Import a campaign or start one in a chat.

**Upgrading** — Use **Update** on the existing Git installation in Spindle, then reload the browser tab. Local ZIP users can replace the files inside `extensions/game_manager/repo/` and restart Lumiverse. Keep your extension data. Existing saves and model selections carry over. If the frontend UUID check prevented installation, retry the Git URL below.

**On phones**, the floating dice bubble opens Game Manager even when tracking is paused. Hold and drag it to reposition it. Version 0.4.0 enables the bubble once on upgrade and removes the duplicate button beside Send. You can hide the bubble in settings. Quick Battle and Router Heat are in the panel footer when enabled.

Tap a roll, combat round or error to expand the details. Tap **Encounters** to adjust the automatic roll chance and enemy limit. The pencil exposes the camera button for party and enemy portraits. Recruiting an enemy keeps their portrait, level, experience and skill tree.

**Automatic tracking is on for new installations**, as in SillyTavern. Check **Models by feature** before sending a message. A normal turn can make extra paid calls before and after narration. If an older installation saved tracking as off, the update preserves it. Use the panel power button to turn it on and check **Agentic updates** in settings.

Read [What runs automatically](docs/automation.md) for the behavior of each feature and the results of testing both apps.

## Install from GitHub

The prebuilt extension is at the repository root. No build or changes to Lumiverse core are needed.

1. If this repository is private, the Lumiverse server needs authenticated Git read access. If you only have access in your browser, use the local installation below.
2. As the server owner, open **Spindle → Extensions → Add Extension → Install from Source**. Enter `https://github.com/karlosfes/game-manager-lumiverse.git` and select `main`.
3. Review and grant the requested permissions, enable **Game Manager**, and reload your browser tab.

## Android installation help

If **Install from Source** says `could not read Username` and `terminal prompts disabled`, check that the URL above points to a public repository. Android’s bundled Git client cannot prompt for sign-in. Logging in with the phone's browser will let you download a file, but the Git client runs separately. Avoid embedding a GitHub token in the URL because Git can store it on disk.

**Use this device** users with a debuggable Android build can [download the Android installation kit](https://github.com/karlosfes/game-manager-lumiverse/raw/refs/heads/main/downloads/Game-Manager-Android.zip). [Follow the USB instructions](docs/android-install.md) on a trusted computer with Python and Android Platform-Tools. The [installer source](downloads/install-android.py) copies the verified 0.4.0 package only for a first install. Then use **Spindle → Extensions → Add Extension → Import Local**. This button scans the server's app directory, so selecting an archive in the phone's Downloads folder is insufficient.

If your app connects to a separate Lumiverse server, use the following steps on that server. For a public repository, Install from Source can clone without GitHub credentials.

## Install locally

[Download the tested installation ZIP](https://github.com/karlosfes/game-manager-lumiverse/raw/refs/heads/main/downloads/Game-Manager-Lumiverse.zip).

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

## Choose models

1. Save the desired model in each Lumiverse LLM connection. You can save several connections with the same provider and different models.
2. Open **Settings → Extensions → Game Manager → Models by feature**. This also works before starting a chat. In a chat, use **Models** at the bottom of the Game Manager panel.
3. Set **Game Manager default** or leave it on **Active connection**. Then pick any overrides, such as a different model for **Generate skill tree**, **Story warnings** or **Fight oracle**. Search across all six tabs. Choose **Save choices**.

![The Models by feature panel with example local connections](docs/models.png)

The 60 choices apply across your chats. Each selector lists the connection name, model and provider. The default for a child feature follows its parent. **Active connection** explicitly follows Lumiverse even if the parent uses a pinned model. Ordinary narration keeps using the chat connection. Selecting a model never changes the active chat profile.

**Request costs and privacy** — The original router and tracker each make a shared call by default. Splitting details across models can add one request per additional distinct connection in that pass. For example, choosing the same second connection for inventory and warnings adds one tracker request when both are enabled. Each participating provider receives the full context for that pass. The worker filters returned tool blocks by assignment. Dedicated calls such as dice, character generation and oracles remain separate.

Use **Refresh connections** after adding or editing profiles. If a pinned connection disappears, the affected model request stops and displays an error. Choose a replacement or restore inheritance. Game rules may still use their local fallback behavior.

See [Feature and compatibility notes](docs/features.md) for the mapping to the original extension.

## First campaign

Open a chat and tap the floating dice bubble or choose **Game Manager** from the chat Extras menu. Use the gear for settings. You can also open **Settings → Extensions → Game Manager** while a chat is active.

- **Auto-inject** is on by default. It adds missing Game Manager context to the outgoing story request without editing your preset. The switch at the bottom of the panel applies across chats. Turning it off leaves any manually placed macros active. The **Injection** setting controls both methods.
- Review **Models by feature**. Use the sliders for per-chat features. If tracking is paused, use **Enabled** or the power button. This switch applies across your chats. You can switch apps while the server works. Return to the same chat to see the result.
- Open the panel and select the pencil to enter edit mode. Choose **Setup Scenario**, describe the setting and party, then **Generate Setup**. Review the proposal before applying it. You can also choose **Add Character** and edit resources manually.
- The hotbar and sheet **Use** buttons open **Actions**. Item and skill results stay in the game log. They can change the sheet that informs later prompts. Your draft and chat messages stay untouched.

| Optional preset macro | Suggested position | What it supplies |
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

The backend checks chat access and uses Spindle's per-user storage. Settings are in `settings.json`, model assignments in `models.json`, campaigns in `chats/<chat-id>.json` and uploaded portraits in `portraits/` within the extension's user directory. Back up the server data folder for a full restore. A chat transcript alone cannot restore this extension's state. A stale save from a second tab is rejected. Reopen that chat to pick up the saved version.

| Permission | Use |
| --- | --- |
| `chats`, `characters`, `personas` | Read the open chat, card, persona and portrait references |
| `world_books` | Read activated lore and optionally force matching party entries for one generation |
| `generation` | Run requested model calls through Lumiverse connections |
| `context_handler`, `interceptor` | Prepare the current turn before prompt assembly and place bond annotations |
| `chat_mutation` | Append the local round summary when Quick Battle replaces a narration |

Model requests can include recent messages and game data. Depending on the action and deep context settings, they may also include the card, persona, author's note and activated lore. Consider which providers can see those details. The extension uses Lumiverse's connection service and stores no provider credentials.

## Compatibility and limits

- **Switching apps** can disconnect the phone screen while Lumiverse continues generating. Return to the same chat and let it reconnect. For an open chat, the Spindle worker now runs the automatic checks, applies changes and saves the turn. The screen handles display, manual review and timed combat choices. A choice that expires while you are away takes its configured default. Manual requests such as Generate Setup can recover their result in the same document without repeating the model call. The Spindle worker keeps up to 32 unacknowledged replies and 32 events per document in memory for up to ten minutes after completion. An acknowledgement releases the reply contents.
- **Before narration**, Lumiverse allows up to two minutes for the context handler. Game Manager releases the story at 112 seconds if its pre-story work is still unfinished. A late answer for that pass cannot apply another change. Switching chats, closing or reloading the page, an Android process restart, or restarting the worker can interrupt recovery. Headless generations can skip tracking. Provider timeouts still apply.
- **Deep context** filters named outlets by default. Users upgrading from 0.1.x keep filtering by book name until they choose outlets in Custom instructions. Lore activation uses the saved conversation. Additional wizard text alone cannot trigger a book. See the [party lore behavior](docs/features.md#world-books) for ordering differences between host versions.
- Lumiverse connections and macros belong to its own server. Recreate any SillyTavern profile selections, then review custom prompt instructions. The Fight shortcut can still prepare a narrated contest move in the composer.
- The automated suite runs the tracker, game rules and a mock Spindle host. [Browser checks](docs/automation.md) used SillyTavern 1.20.2, Lumiverse 1.3.0, Chromium and local OpenAI-compatible test providers. They covered model selection, setup, separate router and tracker calls, dice, skill-tree generation, a Quick Battle round, macros, lore, prompt preview, reload, regeneration, swipe, deletion rollback, hotbar insertion and save transfer. Real-provider output quality, group chats and every combination of contest rules remain unverified.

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

This independent port was updated on 2026-12-31 for [Lumiverse 1.3.0](https://github.com/prolix-oc/Lumiverse/tree/57367c590015564b4ad4808558ca81c54846b33a) with compatibility for [Lumiverse 1.2.5](https://github.com/prolix-oc/Lumiverse/tree/d60addb2f0064b358bff7edf51d1c8bfc815908e). Changes cover the Spindle frontend and backend, UI integration, generation hooks, prompt macros, lore and profiles, per-user saves, campaign transfer, packaging and tests. The corresponding source is included. If serving a modified build to others, offer them the matching source under the AGPL.

Bundled dependencies include [jQuery 3.7.1](JQUERY-LICENSE.txt) and [Font Awesome Free 6.7.2](FONT-AWESOME-LICENSE.txt). Font Awesome icons and font © Fonticons, Inc.
