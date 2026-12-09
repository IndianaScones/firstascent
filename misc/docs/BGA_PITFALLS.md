# BGA pitfalls

Pitfalls to keep in mind when working on Studio files, test tables, PHP and database code, zombies and states, and the client. Consult this file before any step that touches those areas, and when a Studio symptom looks odd.

Moved from `MIGRATION_PLAN.md` §9.5 (decision D3, 2026-10-21). They come from the community skill claude-code-bga (commit `e11cf64`, 2026-07-15, MIT), which is not installed; the evaluation is in `MIGRATION_PLAN.md` §9. Items marked **[inferred]** are reasoning, not read in the BGA docs or the code. If an item contradicts the docs in `bga/current/`, the docs are the reference and this file gets corrected.

## Studio file hygiene
- **Studio's SFTP folder is only a workspace** (since 2026-11-25). The four bullets under this one are Jonathan's report from BGA's developer Discord, 2026-11-25; nobody working in this repo can check them.
  - **Address:** Studio's SFTP is now `sftp.studio.boardgamearena.com`, port 22, with the same keys and host keys. The old `1.studio.boardgamearena.com:2022` was temporary.
  - **The bundle:** only the game bundle reaches the game server, after a security scan. The bundle is:
    - at the root: `firstascent.js` and `firstascent.css`, `firstascent_firstascent.tpl`, `*.php`, `dbmodel.sql`, and the gameinfos, gameoptions, gamepreferences and stats `.json` and `.jsonc` files;
    - in `modules/`: `.php`, `.js` and `.css` files;
    - in `img/`, `sounds/` and `fonts/`: media only.
  - **The scan** refuses system commands, `eval`, file access, network calls and "hidden function calls". A refused file keeps its previous version on the server, and a red banner on the project page and on the game table names the file, the rule and the line.
  - **Not known:**
    - whether the scan re-checks files that weren't uploaded again.
  - **A file deleted from the workspace leaves the game server, on Studio, once a later upload rebuilds the bundle** (P1.10's probe C, 2026-12-01: `firstascent.action.php`, `firstascent.game.php` and `modules/utils.php` absent from the game folder, five control files present). With no later upload, and on Production: not known. Probe C's method, a Studio-only debug function calling `is_file()` on the game folder, shows what the game server holds; its copy of `UtilTrait.php` was never committed.
- **Studio's file sizes prove only the workspace copy.** Only the red banner, or behaviour in play, shows what the game server runs. A playtest list's G1 therefore asks for the sizes (the upload) and for the banner (the scan) (`PROCEDURES.md`, "Playtest lists").
- **What has passed the scan so far** (Jonathan's reports; the builds are in `progress.md`, 2026-11-26 and 2026-11-27): no red banner on the project page or on a table for either build.
  - P1.8's smoke build, 2026-11-25: `firstascent.action.php`, `firstascent.js`, `modules/php/Game.php` and `states.inc.php`.
  - P1.8's final build, 2026-11-27: the same four, plus `modules/php/UtilTrait.php`.
  - A file that wasn't uploaded in either build has no recorded scan result (see "Not known" above).
- **Stale remote files.**
  - Uploads never delete. Remove moved or deleted files from the workspace by hand. On Studio that also removes the file from the game server, once a later upload rebuilds the bundle, so upload at least one file after deleting before testing (the bullet above, P1.10's probe C).
  - Stale state files show up as "Invalid id for state class".
- **In-flight tables keep the old schema and state ids.** Start fresh tables after structural steps.

## Test-table friction
- **Express-start tables are real-time.** Keep one tab open per player, or the table is abandoned.
- **A stale open table silently blocks "Create".** Use "Express stop" on it.
- **The "BGA unexpected exceptions logs" view is account-wide,** not per game.
- **Hotseat players share `gamedatas`.** Test with separate tabs per player.
- **The debug menu fills in player ids.**
  - For a debug function's `int $playerId` parameter, Studio's popin lists the table's player names as links. Clicking one fills in that player's id, so there's no need to look the ids up first.
  - Seen on Studio in the P1.1b1 playtest (2026-10-28), not in claude-code-bga.
- **Studio's debug menu lists the debug functions without the `debug_` prefix.** Seen on Studio in P1.2 (1c, 2026-11-01): all 14 present, none extra.
- **A debug-menu argument arrives as typed, quotes included.** `debug_testNotif("throw")` sent the string `"throw"` with its quotes, and the function refused it (`Invalid mode "throw"`); `debug_testNotif(throw)` worked. Numbers in quotes fail too (Jonathan, who has been typing them without quotes for some time). Seen on Studio in P4.2–P4.3's playtest (2026-12-08, table 1014857). So a list writes arguments with no quotes, for numbers or text alike (`PROCEDURES.md`, "Playtest lists").
- **After a refused debug call, Studio's own code may log a second console error,** `Uncaught (in promise) {message: '', args: null}`, at `triggerDebug` in `ly_studio.js`. Seen on Studio in P1.2 (3c).
- **Studio forces a page refresh on a table left idle for a while.** Seen on Studio in the replay fix's trial 2 (table 995807), between 1g and 1h and between 1l and 1m, after Jonathan had been away from the keyboard.

## PHP and database
- **`getCollectionFromDb` keys by the first column.** Duplicate values silently overwrite rows.
- **Database values come back as strings.**
- **`playerStats->init` takes no player id** (P1.4).
- **`${var}` string interpolation is deprecated.** The last one, a log string in `php:confirmClimbingCardChoice` (cards 15 and 24), was found by `php -l` in P0.2 and fixed in P1.5 (`f925458`; the log text is unchanged): none remains in `Game.php` or `UtilTrait.php`, and `php -l` reports no warning on either. Write `{$var}`.
- **`define()` constants under a namespace.** Unqualified names fall back to the global namespace **[inferred: PHP semantics]**, so the risk is smaller than claude-code-bga says.
- **`bga->globals` against the old `global_variables` JSON column.** Seen on Studio in P1.3 (`debug_globalsShape`, 37 cases; DB 8.4.4-4, PHP 8.4.27; `progress.md`, 2026-11-10 and 2026-11-11).
  - `bga->globals->get` returns JSON objects as PHP arrays (nested ones too), with their keys in the order the old column returned them on MySQL 8.4: shorter keys first, then bytewise (`9` before `10`). A top-level empty object comes back as `stdClass`, and a stored `0` as int `0`. Lists, null, false, `""`, `"0"`, fractional floats and a missing key (null) come back as stored; a whole float is stored as an int (`2.0` reads `2`).
  - The old wrapper returned null for a top-level 0 because of its own truthiness test on the JSON text (`if ($json_obj)`, `UtilTrait.php:44` at `331e4d0`), not because of the column.
  - The old wrapper built its SQL from unescaped JSON: `é` was stored as `u00e9`, and the apostrophe, `"`, `\` and newline cases couldn't be run through it. `bga->globals->set` stores and returns all of them unchanged (the re-run's cases 30, 32, 33).
- **The undo savepoint covers `bga_globals`.** Seen on Studio in P1.3, step 8: after Undo of a climbing card, Jonathan reported "all values remained correct". phpMyAdmin's table tree for a post-deploy table (`ebd_firstascent_1005120`) lists a table whose name begins `zz_savepoint_bga_glob` (cut off in the tree) next to the other `zz_savepoint_` copies; read as `zz_savepoint_bga_globals` **[inferred]**. Two restores of Studio saves (the "Load Previous State" button, and a save loaded in T5) went without incident, which is light evidence that Studio saves cover it too.

## Zombies and states
- **Every active-player state must always offer a legal action.** Relevant to bail and to stuck positions.
- **Zombie delegation.**
  - `act*` methods take the magic `$activePlayerId`.
  - The multiactive `choosePermanentAssets` needs a helper with an explicit player id.
- **Without `states.inc.php`** (P2.6–P2.7, shown on Studio, table 1014935): the framework creates state 1 (`gameSetup`) and state 99 (`gameEnd`) itself, and the client's state list shows them as manager states. State 99 keeps the name `gameEnd`, so `getAllDatas`' `state()['name'] === 'gameEnd'` and the client's `current_state === 'gameEnd'` still hold after an F5 at the end. In the client's state list a class state has no `action` entry (41, 42 and 98 here, as 21 and 25 before), whether or not it defines `onEnteringState`.
- **The start state is `setupNewGame`'s return value** (`return \Bga\Games\FirstAscent\States\CharacterSelection::class;`). The active player set earlier in `setupNewGame` (`changeActivePlayer`) survived: the last seat was asked first.
- **A class `zombie()` in a multiactive state** (state 42): the framework calls it (`GamestateMachine::runStateClassZombie`), also from `Table::checkStuckedZombiePlayers`, which retries a zombie that is still in the multiactive list on a request from another player (an F5). `zombie()` that calls `setPlayerNonMultiactive($playerId, 'transitionName')` and returns nothing moved the state once (table 1014935, list v8). When the zombie code throws, the exceptions log says "Active player N is stuck in zombie mode, running the zombie code failed: …" and the game stays in the state. That the call also happens at the moment of the quit is **not shown** **[inferred]**: the first attempt in v7 was itself a retry from another player's request. The other tabs may not show the move until an F5.
- **The zombie mode level must be declared in the Game Metadata Manager before alpha.** Not in this repo's docs. Confirm with BGA before resubmission (P7.2).

## PHP traps
- **A stray `/*` swallows code and `php -l` passes.** When a deleted comment's `*/` was the one that closed an earlier `/*`, the earlier comment runs on to the next `*/` and silently removes the methods between (P2.6–P2.7: `addZombiePlayer`, "Call to undefined method" on Studio only). Check with the tokenizer's method set (`PROCEDURES.md`, "Session conventions").

## Client
- **`performAction` only from user events,** never from notification handlers or state methods.
- **In the legacy client, `this.bga` and the legacy members give the same values.** Shown by P3.1–P3.3's console probe (2026-12-06; table 1011585: a player's tab, the other player's tab and a spectator's tab; the replay of table 1014935):
  - `bga.players.getCurrentPlayerId()` returns the same number as `player_id`: the player's id, a spectator's own user id, and in a replay the id of the seat it is viewed from.
  - `bga.players.isCurrentPlayerSpectator()` equals `isSpectator`, and `bga.players.isCurrentPlayerActive()` equals `isCurrentPlayerActive()`.
  - `bga.gameui` is the game object itself (`gameui`), so `bga.gameui.format_block` and `bga.gameui.addTooltipHtml` are the same functions.
  - `bga.playerPanels.getScoreCounter(id)` returns the `scoreCtrl[id]` object for a text id and for a number id.
- **The ES-module client** (`modules/js/Game.js`, a class that doesn't extend `gameui`), shown by P3.5's playtest (2026-12-07; tables 1010166 and 1018076: 2-player, 4-player and spectator tabs, and two finished-game replays; every page load printed the console lines below once):
  - The framework doesn't set `gamedatas` on the class before `setup` (`this.gamedatas === gamedatas` was false on entry). `setup`'s argument is `bga.gameui.gamedatas` itself, so `this.gamedatas = gamedatas` shares the object the framework keeps up to date: a `descriptionmyturn` written on it reached the title bar through `updatePageTitle`.
  - `bga.gameui` is defined in the class's constructor.
  - The framework doesn't call the class's `setupNotifications`; `setup` calls it.
  - Assigning `bga.gameui.format_string_recursive` (from the constructor) makes the framework format the log and the title bar with the game's own method, in live play, after F5, in a spectator's tab and in replays.
  - A relative import from a subfolder (`./core/Log.js`) works, and so do `importEsmLib` and `importDojoLibs` at a module's top level, with `dojo` as a global.
  - A dynamic `import('./dev/DevTools.js')` from `setup` works on Studio, live and in a finished game's replay (P4.2–P4.3's playtest, 2026-12-08: `[FA dev] tools loaded` in every tab and in the replay). Not known for BGA's production build (U19, P7.3).
- **`setupPromiseNotifications`, from the framework's source at front-end release 261208-1537** (read by Jonathan, 2026-12-08; the docs don't say most of this):
  - **It finds handlers only on each handler object's prototype:** `Object.getOwnPropertyNames(Object.getPrototypeOf(handler))`, filtered by the prefix (`notif_`). A plain object's own properties are never found, so a plain object `{ notif_x() {} }` registers nothing; a class instance, or `Object.create(prototype)`, works. Seen: P4.2–P4.3's first build passed such a plain object, and its test notifications found no handler and went straight through (v2's playtest, table 1014857).
  - **It runs once per page** (a flag guards it); a second call does nothing.
  - **The default handler is `game.GameModule || game`**, so with no `handlers` it registers every `notif_*` method of the game object, next to any legacy `dojo.subscribe` of the same type.
  - **It calls `handler[prefix + type](args, notif)`,** and registers each type with `dojo.subscribe(type, game, …)` and `notifqueue.setSynchronous(type, undefined)`: the same queue as the legacy registrations. A legacy-registered notification sent after a promise-registered one was handled after it (`faTestAfter`, P4.2–P4.3's playtest, table 1010667).
  - **No catch and no time limit:** it ends the notification only in `Promise.all([handler's value, the minimum wait]).then(() => { onEnd; notifqueue.onSynchronousNotificationEnd(); })`. A rejection, a promise that never settles, or a throw from the handler stops the queue for good, until a refresh. A wrapper that always resolves is essential (`DECISIONS.md`, "P4.2–P4.3: …").
  - **The minimum duration** (`minDuration`, 500 ms by default; `minDurationNoText` for a notification with no log line) is added only while `bgaAnimationsActive()`.
  - **The log line is formatted after the handler is called,** outside any wrapper: `format_string_recursive(log, notifqueue.playerNameFilterGame(structuredClone(args)))`. A throw there stops the queue as an unwrapped handler's throw would. The clone throws for a function or a DOM element in `args`.
- **BGA's bottom bar makes the game area shorter** (front-end release 261207-1539, 2026-12-07; Jonathan's observation in P3.4's playtest). The game runs in a frame (the Console's context dropdown), and `vh`, `vmin` and `vmax` inside it follow that frame's size. So any layout that sizes one thing in `vmin` against another in `px`, or a box in `vmax` × `vmin`, changes shape when the bar shrinks the frame. Two were seen in P3.4's playtest, the Bail dialog's icons and the Rerack discard box (`TODO.md`); the bar as their cause is suspected, not shown.

## Replays
Seen in the replay fix (F13; `progress.md`, 2026-11-09). "Seen on production" means on the BGA Production site; [S] means on Studio.
- **A replay never clicks.** Elements that only a click on that client creates (the asset board, `.selected_pitch`, `#discard_box`, the Bomber Anchor counter) are missing in a replay, and in a second window of the same player, which doesn't click either **[inferred]**. Handlers must not assume them (`DECISIONS.md`, "Handlers that find an element missing").
- **A replay's page holds the whole game's log from the start,** in `replaylogs_move_N` containers (seen on production; [S] table 995807: 32 containers at move 30). A document-wide query or sweep reaches log entries from the future.
- **Each log line can be on the page three times in a replay:** the `replaylogs_move_N` copy from the start, `log_N` in the log panel, and `dockedlog_N` in the docked log. A document-wide sweep reaches all of them [S, table 995807].
- **Console queries in a replay needed the game's frame.** In the replays, console queries needed `frame.html` selected to reach the game's code. With the top frame, a query printed an empty table (seen on production) or "missing" for every id ([S] table 995807). The live tabs answered with `top` selected (trial 1) or `gamelframe` (trial 2). The two contexts were never compared directly, so what the top frame shows or hides is not established.
- **Debug functions that change state without a notification make a replay diverge,** because a replay plays only the notifications **[inferred]**. Seen: after `debug_endGameSoon`, the Rope totals in the player panels weren't updated in the replays (table 995807; predicted in advance).
- **A debug function that changes setup state without a notification can make a replay throw, not just diverge.** Seen on Studio in P1.4's T2 (table 1004734; `progress.md`, 2026-11-20): `debug_setAvailableCharacters` rewrote the `available_characters` global and sent no notification, so the game offered a character (Young Prodigy) that the replay's character display never had. Both replays threw at that character's confirm (`notif_confirmCharacter`, at `6a7a44f`): in the confirming player's own replay at `firstascent.js:7577` (`character_div` undefined), in the other seat's at `addAssetBoard` (7554, via 7594: `dojo.place` into the missing `character_6`). The first confirm, the other player's, ran in both replays with only display-only warnings. That character 6 was absent from the replay's display is inferred from the errors and the code, not seen in a log. A table meant for a replay check should use no debug call that changes the game without a notification, other than `debug_endGameSoon` (its stale Rope totals are known, above). T6 (table 1006175), with only `debug_endGameSoon`, reached `gameEnd` in both replays. **Seen again in P3.1–P3.3** (2026-12-05, the replay of table 1014935, whose list set the characters with `debug_setAvailableCharacters("5,1,3")`): the first confirm threw in `addAssetBoard`'s `dojo.place` (`reading 'ownerDocument'`), and this time the missing card was shown: the freshly loaded replay's `#character_selection` had no `character_5`.
- **A refused debug call in a game appears to freeze that game's replay at that point,** so a table meant for a replay check shouldn't include one. Seen on Studio in P1.3's first T3 (table 1002510; `progress.md`, 2026-11-11): `debug_endGameSoon` was refused for a player who hadn't climbed, in round 3's second `climbOrRest`. Both replays (one per seat) stopped at that `climbOrRest`; both consoles end with `Try to lock interface while it is already locked !` from `ly_studio.js` (`ntf_archivewaitingdelay`) and no error from the game's code. A rerun without the refusal (a new T3-shaped table) reached the end in both replays (consoles not saved). Not isolated: a refusal sends no notification and changes no state **[inferred]**, so why the replay stops there is not known.

## Limits
- **The notification payload limit is 128K** (`bga/current/game-files/Main game logic_ Game.php - Board Game Arena.md:1063`). It bounds the post-state design in `MIGRATION_PLAN.md` §4.1.
