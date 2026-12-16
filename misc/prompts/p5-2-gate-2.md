Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio.
P5.2 gate 2: the Characters and PlayerPanels components, the first JS state class, and the client fixes
You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. This is a new session. This session runs gate 2 of slice P5.2 in `misc/docs/MIGRATION_PLAN.md` ("Phase P5": the shared shape at `:1031`, P5.2's row at `:1059`, both at `0f251fc`). Gate 2 is (c), the client half, plus P5.2's client fixes. Gate 1 (the server: the `Setup` service, the `Players` model, B1 and four fixes) is done.
For context, read `misc/docs/progress.md`'s top entry (2026-12-15, P5.2 gate 1) and the `DECISIONS.md` entry "P5.2: gates and rigor; …; gate 2's decisions (2026-12-14)" (`:281`). Gate 2's design is already decided there as C-1 to C-10. This prompt adds the commit plan, the component boundaries, the fix designs, the harness, the checks and the playtest. It also adds decisions I made on 2026-12-15, numbered below; one of them changes C-6 (decision 2).
It runs under the lighter process (`DECISIONS.md`, "A lighter step process"), plus a browser harness with mutants for the first JS state class (C-1). Follow `misc/docs/PROCEDURES.md`: "Step workflow", "Session conventions", "Playtest lists" and "Docs and the progress log". This session runs the whole gate, from the start check to the push. If the context runs out, a second session picks up from the working tree and your notes in the work folder. Use `p5-2-g2-` for work-folder names.
This gate may change code in these files only:

* `modules/js/Game.js`;
* new: `modules/js/components/Characters.js`, `modules/js/components/PlayerPanels.js`, `modules/js/states/CharacterSelection.js`, `modules/js/notifications/Characters.js` and `modules/js/notifications/Players.js`;
* new harness: `misc/tests/characterselection.html` (not deployed).

Read only: everything else, including `modules/js/Utils.js`, `modules/js/core/*`, `modules/js/dev/DevTools.js`, `firstascent.css`, the `.tpl` and all PHP. If the reading finds a reason to change any other file, or to change anything a player sees beyond the two `fix:` commits below, stop and ask.
Docs you may edit:

* `progress.md`, `MIGRATION_PLAN.md` and `DECISIONS.md`;
* `TODO.md`, `UX_CHANGES.md` and `BGA_PITFALLS.md` (framework facts only);
* `CLAUDE.md` (the "Now:" line and the file table);
* the new `misc/prompts/p5-2-gate-2.md` (this prompt).

No deploy and no Studio file operations (I do both). Nothing on Production. No installs.
Why this gate matters: every game starts through the code it moves. Every player sees the player panels and the characters all game long. It is P5's first client extraction into components, the first JS state class, and the first notification handlers moved out of `Game.js`, so it sets the pattern every later slice follows. Two visible bugs get fixed: cancelling a character selection corrupts the chooser's client data (and can lock the selection, below), and a spectator's tab throws when another player's objectives are dealt. Apart from those fixes, players must see no change. Work from scripts and site lists; don't read `Game.js` whole (13,349 lines).
Start check
HEAD is `0f251fc` (`docs: P5.2 gate 1 done …`), level with `origin/main`. Gate 1 changed no client file, so every client line number in this prompt holds at `0f251fc`. If anything differs, stop and report.
Input from me, in the work folder

* `p5-2-framework-source.txt`: the framework's `bga.states` class and every `gameui` method that calls into it (2026-12-14). Facts (i)–(m) in `BGA_PITFALLS.md` ("Client") quote it. The harness uses its `register`, `onEnteringState` and `onLeavingState` (decision 11).
* `p5-2-g2-probe.txt`: a console probe from a Studio table in `characterSelection` (2026-12-15, front-end release 261215-1856). It printed `bga.playerPanels.getElement`, compared it with `#player_board_<id>` for both players, and listed every framework method that calls `updatePageTitle` or `onUpdateActionButtons`. The docs commit records two facts from it in `BGA_PITFALLS.md` ("Client"), each with a short quote. If the file says otherwise for either, stop and report.
   * (n) Which framework paths rebuild the action bar. `updatePageTitle` empties `#generalactions` and calls the game's `onUpdateActionButtons`. Its callers are `realCompleteSetup`, `ntf_gameStateChange`, `ntf_newPrivateState`, `bga.states.setClientState` and `bga.states.restoreServerGameState`, each followed by the class's enter. The one exception is `ntf_gameStateMultipleActiveUpdate`. In a multiactive state it calls `updatePageTitle` and then only `onPlayerActivationChange`, and only when the current player's own activation changed. With `updatePageTitleOnOtherPlayerActivationChange` set, it rebuilds the bar with no class call at all, and it calls a class's leave without an enter when it drops a private state. So in an active-player state like 2, a Confirm added in the class's enter is never lost; a multiactive class (P5.11's `ChoosePermanentAssets`) must add its buttons in `onPlayerActivationChange` too.
   * (o) `bga.playerPanels.getElement(id)` is not `#player_board_<id>`. It returns `#player_board_<id> .player-board-game-specific-content`, a child of the panel (`same false` for a string and a Number id, both players).

Read first

* `DECISIONS.md`: the P5.2 entry (`:281`; C-1 to C-10, and gate 1's decisions for the naming pattern); "A lighter step process" (`:54`); the P5.1 gate 2 entry (G2-8, the state-class pattern; `StatusBar`, `OutsideClick`).
* `progress.md`: the top entry.
* `BGA_PITFALLS.md`, "Client" (`:77`): facts (a)–(m).
* `MIGRATION_PLAN.md`:
   * "Phase P5": the shared shape (`:1031`, including design rule 2 at `:1039` and "Counters (D8)" at `:1042`), P5.2's row (`:1059`);
   * §3.2, the client layout (`:1199`);
   * §4.1.1's design rules (`:1317`; rule 2: a JS state class survives leaving and re-entering);
   * §4.3.1's P5.2 row (`:1420`: `notif_confirmCharacter`);
   * P6.2 (`:1095`), for decision 2's owner;
   * §10 (commit kinds).
* `TODO.md`: the spectator throw (`:73`), the character board's jump (`:101`), the cancel finding (`:112`).
* `UX_CHANGES.md`: every entry's "Affected component" line (decision 12).
* `modules/js/Game.js` at `0f251fc`:
   * imports (`:15–20`), the constructor (`:24`; `this.character_handlers = []` at `:85`), `setup` (`:50`);
   * player panels: setup's loop (`:209–375`), the starting-player token (`:417–428`), the `.player_table_status` move (`:430–434`);
   * the spectator's `$('hand_ratio').remove()` (`:803`, in the `else` of `:736`);
   * characters: the character area wrappers (`:808–839`), the selection display (`:841–892`), my character (`:894–976`), the opponents' characters (`:978–1067`), the asset cards on the boards (`:1069–1137`, stays), the colour loop (`:1139–1153`);
   * the state's cases: `onEnteringState` (`:1802`; the case at `:1813`, with the typo guard `'#character selection .character'` at `:1814`), `onLeavingState` (`:2368`; the case at `:2375`), `onUpdateActionButtons` (`:2519`; `:2528–2529`);
   * `onSelectCharacter` (`:2981`; the `gamedatas.board_assets` writes at `:3008`, Free Soloist, and `:3017`, Young Prodigy), its `closePopup` (`:3043–3068`), `onConfirmCharacter` (`:3070`);
   * `setupNotifications` (`:7052`; the registrations at `:7069`, `:7071`, `:7187`; the wrapper at `:7196`);
   * `notif_confirmCharacter` (`:7203`; the dead `closeCharacterPopup` at `:7207` and `handleOutsideClick` at `:7365`; `addAssetBoard` at `:7319`; the branches at `:7358–7377`; `animateCharacter` at `:7381`), `notif_dealPersonalObjectives` (`:7398`), `notif_dealOpponentObjectives` (`:7516`), `notif_updatePlayerNamesAndColors` (`:13177`).
* `modules/js/Utils.js` (read only): `updatePlayerResources` (`:1130`; `:1144`), `getCurrentPitch` (`:1198`; `:1200`), the `animationPromise` and `moveToNewParent` delegations (`:22–27`, into `core/Animations.js`).
* `modules/js/core/StatusBar.js`, `core/OutsideClick.js`, `core/Notifications.js` (the registration forms), `dev/DevTools.js` (`faLog()`'s states logger).
* `modules/php/Rules/Setup.php` (read only): `confirmCharacter` (`:689`; the Young Prodigy's board shape at `:726–736`, the notifications from `:738`), `nextCharacterSelect` (`updatePlayerNamesAndColors`, `:825`). `modules/php/UtilTrait.php`: `debug_goToState` (`:928`, no reload) and `debug_setAvailableCharacters` (`:938`, reloads the caller's tab).
* The harness pattern: `misc/tests/statusbar.html` and `outsideclick.html`. Node: none is installed. Use VS Code's bundled Node through `p3-5-harness\node.sh`, and run the harnesses with headless Edge as `p4-2-p4-3-harness\cdp-run.js` does. Copy the stripper and reverse-map scripts from earlier harness folders; don't change those folders.

Decisions

1. Gate, sessions, rigor (C-1). This session runs commits (a)–(h) and one playtest under the lighter process. It writes reverse maps for the moves, plus the harness and mutants for the state class. One review point: you send everything with the playtest list.
2. Component boundaries and names (my decisions of 2026-12-15, by reading the code).
   * `components/PlayerPanels.js`, class `PlayerPanels`, gets:
      * the panel parts of setup's loop (`:209–375`): the skills and techniques in my own panel, the `updatePlayerResources` call, the Water/Psych block (placed at index 8 of the panel, `:241`) with its first values and the opponent class, the rope counter, the hand counter;
      * the starting-player token (`:417–428`) and the `.player_table_status` move (`:430–434`);
      * methods for the handler's panel writes: the name colour (`#player_name_<id>`'s first child), the first Water/Psych values and the rope counter.
The meeples and ropes in the same loop are the Board's (P5.5): they stay in `Game.js`'s loop. So the loop splits in two, the panel half first. That is the one declared residual of commit (b). Show that the per-player DOM is unchanged: inside `<id>_water_and_psych` the order stays rope counter, hand counter, meeple. Stop and report if a variable crosses the two halves.
   * `getElement` stays out of P5.2. This changes C-6. `PlayerPanels` keeps `$(`player_board_${player_id}`)`, because fact (o) shows that `getElement` returns a child of the panel. Moving the content into that child changes the panel's structure: index 8 at `:241` would mean something else. It would also break `getCurrentPitch` (`Utils.js:1200`), whose parent check would return `""` instead of `'0'` for a player on the ground. File it in `TODO.md` with owner P6.2 (layout): whoever switches moves the content, compares the look and fixes that check. `Utils.js:1144` and `:1200` stay as they are, with their owners.
   * `components/Characters.js`, class `Characters`, gets:
      * setup's character blocks: the area wrappers (`:808–839`), the selection display (`:841–892`), my character (`:894–976`), the opponents' characters (`:978–1067`);
      * the colour loop (`:1139–1153`), whose `#player_name_<id>` line becomes a call to `PlayerPanels`' name-colour method (declared; one method only if setup's write and the handler's are the same operation, otherwise each moves as it is);
      * methods for the handler: the character area wrappers, the slide, and the asset-board build, `buildAssetBoard(…)`, shared by the click preview (commit (e)) and the notification (commit (d)). Show by reading that the two builds were the same apart from the parent, which is the same element: the click's `character_ele` is `character_${character_num}`.
   * Stays in `Game.js`: the asset cards, Permanent Asset tokens and point tokens on the boards (`:1069–1137`, P5.11's `AssetBoard`), the personal objectives (P5.12) and `hand_ratio` (`:803`). The Crimper's spans move with their blocks, unchanged; P5.7 (`CrimperDisplay`) takes them out later.
   * No deduplication besides `buildAssetBoard`. The Phil markers (3 copies), the asset-board build in setup (2), the rope counter (2) and the Crimper's spans (3) move as they are. List them in `TODO.md` for P7.
   * Names: `Game`'s constructor builds `this.playerPanels = new PlayerPanels(this)` and `this.characters = new Characters(this)` (no clash today: check again). It builds the notification classes as `this.characterNotifications` and `this.playerNotifications` (decision 6). Their setup methods are called from `Game.setup` at the same points as the code they replace, so the order of DOM writes across the page doesn't change apart from the loop split. They keep no DOM references across calls: an undo re-runs `setup`, not the constructor.
3. Commit (a), `struct:` C-3. `notif_confirmCharacter` becomes `async` and awaits its animation (`animateCharacter`'s body, awaited, with `clicksOn()` after it). It drops its `release` parameter and is registered in the promise form: `registerNotification('confirmCharacter', (args, notif) => this.notif_confirmCharacter(notif), 'promise')`. That's §4.3.1's effect E. The wrapper's `minDuration` is 1, so nothing waits longer when the tab doesn't animate.
   * The same commit drops two dead blocks in the handler: the `closeCharacterPopup` call (`:7207–7209`) and the `handleOutsideClick` removal in the chooser's branch (`:7365–7368`). Show by search that nothing in `modules/js/` defines `closeCharacterPopup` or sets `handleOutsideClick` to a function, so neither block can ever do anything. Name them in the message.
   * Everything else in the handler is unchanged.
4. Commit (b), `struct:` `PlayerPanels` (decision 2). A reverse map by script: map the component's text back (`this.game.` → `this.`; the component's own method calls back to the inline code they replace), and after whitespace normalization every moved line must equal its original at `0f251fc`. Report the residual: only the loop split, the calls and the module boilerplate.
5. Commit (c), `struct:` `Characters` (decision 2), with the same reverse map. The declared residual: the name-colour call and the module boilerplate.
6. Commit (d), `struct:` the notification classes (C-5).
   * `notifications/Characters.js`, class `CharacterNotifications`, constructed with the game. Its `confirmCharacter(notif)` holds `notif_confirmCharacter`'s body. The handler keeps the model writes (`gamedatas.players`, `player_names_and_colors`, `water_psych_tracker`, `this.game.character_id`, the board shape inside its `addAssetBoard`). The DOM goes through the components: the character wrappers, the panel writes, `buildAssetBoard`, the slide.
      * These stay in the handler's body, unchanged, for their own slices: the meeple placed in the panel (P5.5), the `.playername` and `.name_span` colours, the Crimper's spans (P5.7), and the two `[FA missing element]` guards (C-5; P5.12).
   * `notifications/Players.js`, class `PlayerNotifications`, with `updatePlayerNamesAndColors(notif)`. It mirrors `Model\Players`, which owns `player_names_and_colors`.
   * The registrations stay one table in `setupNotifications`, wrapper last, each now calling the class's method in the same form as before. `notif_confirmCharacter` and `notif_updatePlayerNamesAndColors` leave `Game.js`.
   * Not moved: `dealPersonalObjectives` and `dealOpponentObjectives` (P5.12).
   * Reverse-map both bodies.
   * Pattern, to record: handler bodies in `modules/js/notifications/<Domain>.js`, class `<Domain>Notifications`, kept on the game as `this.<domain>Notifications`; model writes in the handler, DOM in the component.
7. Commit (e), `struct:` the JS state class `CharacterSelection` (C-2, G2-8).
   * Where: `modules/js/states/CharacterSelection.js`, registered by name (`'characterSelection'`) in `Game`'s constructor with `this.bga.states.register`. Use the constructor signature `p5-2-framework-source.txt` shows. The three `characterSelection` cases leave `onEnteringState`, `onLeavingState` and `onUpdateActionButtons` in the same commit, and `this.character_handlers` (`:85`) becomes the class's own field. Not named `args` (fact (l)).
   * It moves:
      * the entering case;
      * `onSelectCharacter`, with its `closePopup` as a class method (the Cancel);
      * `onConfirmCharacter`;
      * the leaving case, including the leftover-card removal (`#character_selection > *` against 1 + zombies), which runs in every tab;
      * Confirm: `onUpdateActionButtons`' Confirm becomes `this.game.statusBar.button(…)` in the class's enter, for the active player only, disabled as today.
Fact (n) shows the bar is never rebuilt in state 2 without the class's enter. The click keeps its `board_assets` writes in this commit; commit (f) removes them.
   * The one non-mechanical part, declared in the message (design rule 2): the class's leave closes an open selection itself, before removing the handlers and cursors. The card goes back to its placeholder, the preview board is removed, the dimmer goes off, and the `'character'` registration is closed. The game's `onLeavingState` runs first, and its `outsideClick.closeAll()` only unregisters.
      * After a Confirm the notification has already put the card in its area (it holds the queue until the slide ends), so the leave finds nothing open.
      * No real flow re-enters state 2 with a selection open; `debug_goToState 2` does.
   * The typo guard at `:1814` goes: it never finds anything. The leave now removes the handlers, so the enter always starts clean. Say so in the message.
   * F5: nothing of its own (fact (i)).
   * The rest is reverse-mapped, with the residual reported.
8. Commit (f), `fix:` the cancel finding (C-9; `TODO.md:112`, confirmed in gate 1's playtest). The click no longer changes `gamedatas`; the Confirm does.
   * Today:
      * The click in the chooser's tab deletes the Free Soloist's `gear` (`:3008`), or rewrites the Young Prodigy's slots (`:3017`). Cancel doesn't undo either.
      * At the Confirm, the chooser's tab skips `addAssetBoard` (the board exists), so it skips the writes too.
      * Every other tab runs `addAssetBoard`, which builds the board and does the same writes.
   * A worse case, by reading [inferred]: Free Soloist, Cancel, then Young Prodigy. The second click writes `gear[5]` on the deleted `gear` and throws a `TypeError`. That happens after the preview board is placed and every card has been given `pointer-events: none`, but before the card moves, so the chooser can't choose until F5. The two are on different mats, so both can be offered together.
   * The fix:
      * The click builds the preview through `buildAssetBoard` and writes nothing to `gamedatas`.
      * In `CharacterNotifications.confirmCharacter`, the board-shape writes leave `addAssetBoard` and become one function. It runs once in every branch: the chooser's tab with its board, the chooser's tab without one (the F13 guard), and every other tab. The build stays conditional on the board's absence.
      * Other tabs see exactly what they see today. In the chooser's tab, the writes move from the click to the Confirm.
      * The writes themselves stay as they are, including the Free Soloist's `gear` deletion, which the server doesn't make (`Setup.php` keeps `gear`).
   * File it with owner P5.11: after a live choice, the client's Free Soloist has no `gear` until a full `board_assets` replacement, and `Game.js:2773` and `:5111` read the current player's `gear.permanent`. Whether a full replacement always comes first is not traced [inferred].
9. Commit (g), `fix:` the spectator throw (C-8; `TODO.md:73`).
   * The cause: in `notif_dealOpponentObjectives`' animated branch, the card backs are placed into `personal_objective_1_wrap` to measure them, and a spectator has no such element: setup removes `#hand_ratio` for spectators (`:803`, in the `else` of `:736`).
   * The fix: the animated branch is taken only when the current player isn't a spectator. A spectator releases at once, as after F5 (no objective area) and as a hidden tab does. Guard on `this.bga.players.isCurrentPlayerSpectator()`, the same condition that removes the element, not on the element's absence, so a future missing element isn't silently skipped.
   * The handler stays in `Game.js` (P5.12).
   * Showing spectators the deal animation would be a visible addition, not this fix: it's for me and Garrett, so record it as a possible UX item, undecided.
10. C-4, the character board's jump (`TODO.md:101`): measure only. In the playtest, the chooser's own tab is in front at a Confirm, and `faLog()` shows whether the `select_character` call ran its time (about 1.5 s) or settled at once; add a `faDurations()` read if it helps. If a cause is shown, report it and propose a fix; I decide. Otherwise I defer it explicitly. No commit for C-4 in this plan.
11. Commit (h), `tool:` the harness `misc/tests/characterselection.html` (C-1). It is served and run as `misc/tests/statusbar.html` is: a summary line in `document.title` and `<pre id="summary">`, under 15 s, no unexpected console line.
   * Its parts:
      * a stub `bga` whose `states` uses the framework's own `register`, `onEnteringState` and `onLeavingState`, copied from `p5-2-framework-source.txt`, driven in the framework's order: the game's leave, then the class's leave; the game's enter, then the class's;
      * the real `core/StatusBar.js`, `core/OutsideClick.js`, `components/Characters.js`, `states/CharacterSelection.js` and `notifications/Characters.js`;
      * the real `jstpl_*` templates, fetched from the served `firstascent_firstascent.tpl` and extracted, not copied;
      * a small hand-built fixture for the display, the selection area, the dimmer and `#generalactions`.
   * It compares a DOM summary, not raw HTML: parents, classes, `onclick` present, inline pointer-events, the dimmer, the bar's buttons. Today, after a Cancel, the card keeps `z-index: 1` and an empty `style` attribute. That's parity: don't fix it, and say so in the harness.
   * Cases, at least:
      * C1: enter as the active player: every card selectable (cursor, `onclick`), one Confirm, disabled.
      * C2: enter inactive, and as a spectator: no handler, no cursor, no Confirm.
      * C3: select: the card in `#selected_character`, a placeholder, the preview board, the dimmer on, Confirm enabled, Cancel present, `'character'` registered. `gamedatas` deep-equal to before.
      * C4: Cancel: the summary equals C1's, and `gamedatas` is unchanged.
      * C5: leave with a selection open, in the framework's order (the game's `closeAll()` first): the selection is closed, and the handlers and cursors are gone.
      * C6: re-enter after C5: the summary equals C1's; one card click opens one selection (a spy counts the calls); one Confirm.
      * C7: leave and enter twice, with and without a selection: no duplicates.
      * C8: the leftover card: removed when 1 + zombies remain, kept otherwise.
      * C9: Confirm calls `performAction('actConfirmCharacter', …)` once with the selected id, and closes the registration.
      * C10: Free Soloist, Cancel, Young Prodigy: no throw, a selection open, `gamedatas` unchanged.
      * C11: `CharacterNotifications`' shape writes run once in each branch (the chooser with a board, the chooser without one, another player), giving the same `board_assets` in all three, for the Free Soloist and the Young Prodigy.
   * Mutants (each must turn at least one case red; don't commit them):
      * the leave doesn't close the selection;
      * handlers added with `addEventListener` and never removed;
      * Confirm added twice (in the class and in `onUpdateActionButtons`);
      * the click writes `gamedatas` again (C-9).
Record every summary line and each mutant's red line.
12. Records (no code).
   * C-6: no `ClientModel`, no D8 counters; the `getElement` change (decision 2).
   * C-7: rule 8 is not touched; the slide stays on `animationPromise` with `shouldAnimate()`.
   * C-8's hand-off: no `UX_CHANGES.md` entry names `Characters`, `PlayerPanels` or character selection. UX-3 and UX-4 are general, and nothing in the components' or the class's shape blocks them; check this against the file and record it in the entry. The spectator's deal animation goes in as a possible item (decision 9).
   * Facts (n) and (o) in `BGA_PITFALLS.md`.

Static checks

* Commits: a script check that each commit changes exactly its files, and that the commits equal the reviewed diffs (`cmp`).
* Parsing: `node --check` on a `.mjs` copy of every changed or new JS file at each commit.
* The reverse maps for (b)–(e), with their residuals (decisions 4–7).
* Site counts at the base and at the end, on code only (comments, strings and regex literals blanked), as count, exceptions and reasons:
   * in `Game.js`, none left of `onSelectCharacter`, `onConfirmCharacter`, `character_handlers`, `notif_confirmCharacter`, `notif_updatePlayerNamesAndColors`, `closeCharacterPopup`, `handleOutsideClick`, or a `'characterSelection'` case;
   * `player_board_`: 1 in `Game.js` at the base, 1 in `PlayerPanels.js` at the end, 2 in `Utils.js` throughout;
   * `registerNotification(`: the same count at both ends, with the forms as decided.
* Names: every `this.game.X` in the new files resolves to a member of `Game` (or `this.game.bga`, `utils`, `statusBar`, `outsideClick`, `gamedatas`, `characters`, `playerPanels`). Your scope walk on every changed file: only the known globals. I run ESLint (`sourceType: "module"`), base against each state, in review.
* The production path: by reading, list what runs when `dev` is false that didn't before: the new modules' imports, the constructors, the state-class registration and its enter/leave. Anything else is a finding.
* The harness: all cases pass at (h); each mutant turns its cases red. I re-run it in Chromium in review; my runs are the reference.
* T29: no fixed-length player-id assumption in the new files.

The playtest (one list)
Apply "Playtest lists" as it stands. Read each flow's code path before prescribing it, and simulate every setup against the code (`debug_*` in `UtilTrait.php`, card data in `material.inc.php`: characters from about `:4805`). Fresh tables only. Real time. Tabs only. Before the list goes out, write a coverage table in the work folder mapping each item below to its step.

* Deploy (G1): `modules/js/Game.js` and the five new files, in three new folders on Studio (`modules/js/components/`, `modules/js/states/`, `modules/js/notifications/`), with the folder they come from named. Nothing to delete. No server file changes.
* Table A: 4 players and a spectator (the forest board).
   * During selection, `debug_setAvailableCharacters 2,6,8,3,9`: the Free Soloist, the Young Prodigy, Phil, The Dirtbag and Crag Mama, on five different mats. Leave the Crimper out because of the known spectator freeze. The call reloads only the caller's tab: say what the others do.
   * The selection display in every tab, including Phil's 7-Water marker.
   * The first chooser: Free Soloist, Cancel, Young Prodigy (decision 8's crash path: no error, and the selection opens), Cancel, Free Soloist, Confirm. Their own tab is in front at the Confirm, for C-4's `faLog()` measurement.
   * The second chooser confirms the Young Prodigy with the spectator's tab in front (C-8: no throw). Then compare `board_assets` for that player in the chooser's tab and in one other tab: the slot keys of each type, and whether `gear` exists. Say exactly what to type and write down.
   * The third chooser confirms Phil.
   * The last chooser quits while asked (a real quit): the leftover-card removal with a zombie, in every tab including the spectator's.
   * F5 in one player's tab and in the spectator's tab after the selection: the panels (names in character colours, Water/Psych, rope, meeple, hand counter, the first-player token) and the characters match what they showed before.
   * Up to the start of the Rack Up: nothing out of the ordinary until someone is asked to act.
* Table B: 2 players (the desert board).
   * The active player selects a card, then `debug_goToState 2` from their tab (it doesn't reload): the selection closes, the card is back in its slot, one disabled Confirm, every card clickable, and one click opens one selection.
   * `debug_goToState 2` again with no selection open: the same.
   * With a selection open, F5: nothing open, cards clickable, one Confirm.
   * Both players choose; the Rack Up starts.
   * U14 live: `faLog()`'s state-class lines (enter and leave of `characterSelection`) after each of these. Nothing to write down: it is in the saved console.
* Expected on every table: no visible change but the two fixes; no `[FA notif error]`, no `[FA notif backstop]`, no D6 message; only the known `[FA animation fallback]` and `[FA hideable]` lines; no new console error; no red banner. The known forest-board Spread refill offset (P5.3) is not a finding. Hidden tabs don't animate: name the tab to watch for everything visual.
* For every console command, say exactly what to write down, or "nothing to write down: it is in the saved console". Debug arguments go without quotes.

Send the list with the diffs, the commit messages, the static checks (the reverse maps' residuals and the site counts), the harness and mutant lines, and the C-4 plan, and wait for my results. On any outcome outside your expectations, or an error, stop and report; I decide. If a table regresses, say so before theorising: deploying a prefix of the commits separates them.
Commits and docs
After my results pass:

* `MIGRATION_PLAN.md`:
   * P5.2's row: gate 2 done, with the commits; P5.2 done;
   * §3.2 if the client layout as built differs from it (the `states/` and `notifications/` folders);
   * §4.3.1's P5.2 row done;
   * the shared shape: the notification-class pattern (decision 6) and the component naming (decision 2).
* `DECISIONS.md`: one entry, "P5.2 gate 2: …", recording decisions 1–12 with their reasons, the change to C-6, and anything I decide during the gate.
* `BGA_PITFALLS.md`: facts (n) and (o), each with its quote from `p5-2-g2-probe.txt`; anything the playtest shows about the framework.
* `TODO.md`: the cancel finding and the spectator throw done, with their commits; C-4's result (fixed, or deferred by me); the `getElement` item (owner P6.2); the Free Soloist's `gear` item (owner P5.11); the P7 duplicates list; new findings only besides.
* `UX_CHANGES.md`: C-8's record; the spectator's deal animation as a proposed item.
* `CLAUDE.md`: the "Now:" line; file-table rows for the five new files and the harness.
* `progress.md`: the entry, in the format of "Docs and the progress log", including the reverse maps' residuals, the site counts, the harness and mutant lines, C-4's measurement, and the coverage with any gaps.

Show me the commit messages and the docs diff together. On my approval:

* the code commits in the order (a)–(g), then the `tool:` commit (h), each staged by explicit path from its reviewed diff;
* then the `docs:` commit (including `misc/prompts/p5-2-gate-2.md`);
* then the push.

Model and effort: Opus 5.5, High; record them in the entry.
Finally, make sure `misc/docs/progress.md` holds this session's entry at the top, so the next session can pick up from it.
