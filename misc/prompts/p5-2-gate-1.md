Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio.
P5.2 gate 1: the Setup service, the Players model, B1, and the setup fixes
You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. This session runs gate 1 of slice P5.2 in `misc/docs/MIGRATION_PLAN.md` ("Phase P5": the shared shape at `:1033` and P5.2's row at `:1059`, both at `a64e27d`). Gate 1 is (a) and (b), plus P5.2's four server fixes. Moving the fixes is my decision, and a departure from the shared shape, which puts (d) in gate 2 (decision 1). Gate 2 (the client: (c) and the client fixes) is a later session with its own prompt.
It runs under the lighter process (`DECISIONS.md`, "A lighter step process"; P5.2 isn't on the full-rigor list), plus a PHP harness with mutants for the logic the fixes change (decision 8). Follow `misc/docs/PROCEDURES.md`: "Step workflow", "Session conventions", "Playtest lists" and "Docs and the progress log". This is the whole gate, from the start check to the push. If the context runs out, a second session picks up from the working tree and your notes in the work folder. Use `p5-2-g1-` for work-folder names.
This gate may change code in these files only:

* new: `modules/php/Rules/Setup.php` and `modules/php/Model/Players.php`;
* `modules/php/Game.php`;
* `modules/php/UtilTrait.php`: only the calls to moved methods (`debug_setSharedObjectives` `:1126`, `debug_redrawStartingSpread` `:1304`);
* `modules/php/States/CharacterSelection.php` and `modules/php/States/NextCharacterSelect.php`: only their delegations;
* new harness: `misc/tests/starting_spread.php` (not deployed).

Read only: everything else, including all client code. Gate 1 changes nothing on the client. If the reading finds a reason to change any other file, or to change anything a player sees beyond the `fix:` commits below, stop and ask.
Docs you may edit:

* `progress.md`, `MIGRATION_PLAN.md` and `DECISIONS.md`;
* `RULES_CHECK.md`, `TODO.md` and `BGA_PITFALLS.md` (framework facts only);
* `CLAUDE.md` (the "Now:" line and the file table);
* the new `misc/prompts/p5-2-gate-1.md` (this prompt).

No deploy and no Studio file operations (I do both). Nothing on Production. No installs.
Why this gate matters: it is the first real server extraction of P5. Every game starts through the code it moves. `setupNewGame` (~460 lines), the character pool, the shared objectives, the starting Spread and the character choice all leave `Game.php` for a `Rules\Setup` service, and the first model, `Model\Players`, takes the player order. That model removes the game's dependence on a write inside `getAllDatas` (B1): today the round rotation only works because some page load wrote `player_order` first. Four fixes go in on top: the starting Spread's 4-of-a-kind rule (R-6, R-10), Phil's tokens (R-13) and the character choice's input check (D7). Apart from those fixes, players must see no change.
Start check
HEAD is `a64e27d` (`docs: P5.1 gate 2 done …`), parent `7dbc9e1`, level with `origin/main`. If anything differs, stop and report.
Input from me, in the work folder
`p5-2-framework-source.txt`: the framework's `bga.states` class and every `gameui` method that calls into it, printed from the game frame's console on Studio (2026-12-14, in `climbOrRest`; the front-end release wasn't noted). Gate 1 implements nothing from it. Its docs commit records facts (i)–(m) below in `BGA_PITFALLS.md` ("Client"), each with a short quote from the file. If the file says otherwise for any of them, stop and report: gate 2's design rests on them.

* (i) A class's `onEnteringState` runs on page load. `realCompleteSetup` runs the game's `setup`, then `checkRegisteredStates`, `updatePageTitle(null)`, the game's `onEnteringState`, then `this.bga.states.onEnteringState(name, args)` (and `onPlayerActivationChange` in a multiactive state): the same order as `ntf_gameStateChange` (fact (d)). So an F5, and an undo that re-runs `setup`, re-enter a registered class.
* (j) `restoreServerGameState` and `setClientState` call the class's leave and enter, after the game's. A client-side re-entry (fact (c)) reaches state classes too.
* (k) A class's leave gets the args it was entered with and `isCurrentPlayerActive()`. In `ntf_gameStateChange` that is read before `gamestate` is replaced, so it is still the old state's active player.
* (l) The framework writes `cls.args` on every enter and activation change, so a class must not keep its own data in a field named `args`.
* (m) `register` takes a name or an id (an id is resolved to its name). After `setup`, `checkRegisteredStates` logs `console.error` for a registered name that matches no state (names containing "client" are exempt). `bga.states.logger` is called only for states that have a class.

Read first

* `MIGRATION_PLAN.md`:
   * "Phase P5": the shared shape (`:1033`), P5.2's row (`:1059`) and P5.3's row (`:1060`);
   * §2.1 (the verbatim-move protocol);
   * §3.1's class table (`Game`, `Model\Players`, `Rules\Setup`, `View\StateView`);
   * §4.1 (`getAllDatas`, `:1238`) and §4.2's rule 8 (its "Owner" line, `:1368`);
   * §5; the B1 (`:1505`) and Q-R6 (`:1497`) rows; §8.4's T29 row (`:1845`);
   * P6.2 (`:1095`: `StateView` and `debug_snapshot` stay its own).
* `DECISIONS.md`: "A lighter step process"; the P5.1 entries (G2-8, the state-class pattern; "P5.1 gate 2: …").
* `RULES_CHECK.md`: R-6, R-10, R-11 to R-15 (the character selection's answers), and R-13. `RULES.md` pp. 4–5 ("Set Up: Main Board", "Set Up: Player Area"), p. 11 (the 4-of-a-kind rule), p. 15 (Phil).
* `TODO.md`: the Q-R6 item (`:119`), the run-out item (`:120`), R-13 (`:142`), T29 (`:170`), and the spectator throw in `notif_dealOpponentObjectives` (`:73`).
* `modules/php/Game.php` at `a64e27d`:
   * the constructor (`:26`), `setupNewGame` (`:56`), `pickAvailableCharacters` (`:517`), `initSharedObjectives` (`:531`), `drawStartingSpread` (`:709`);
   * `getAllDatas` (`:740`): the `player_order` write (`:753`) and the `asset_discard` write (`:787`);
   * `actConfirmCharacter` (`:896`), `confirmAssets`' Spread replacement (`:1050–1061`);
   * `stNextCharacterSelect` (`:5617`, Phil's block `:5626–5687`), `stNextRound` (`:6413`, its `player_order` read `:6416`), `addZombiePlayer` (`:6558`).
* `modules/php/UtilTrait.php`: `deckAutoReshuffle` (`:579`), `drawFromPortaledge`'s read of the `asset_discard` mirror (`:637`), `checkSpread` (`:659`), `updateAssetDiscard` (`:673`), `debug_setSharedObjectives` (`:1071`), `debug_redrawStartingSpread` (`:1286`), `parseDebugIds` (`:1542`), `findDebugAssets` (`:1587`).
* `modules/php/States/CharacterSelection.php` and `NextCharacterSelect.php`.
* `modules/js/Game.js` (read only): `notif_confirmSummitBetaOpponent` (`:10131`) and `notif_confirmSummitBeta` (`:10169`), for decision 6; `onSelectCharacter` (`:2981`, the writes to `gamedatas.board_assets` at `:3008` and `:3017`) and its `closePopup` (`:3046`), for decision 9's playtest item.
* `_ide_helper.php`: the visibility and the parameter types of every framework method the moved code calls (`Table`, `GameStateMachine`).
* The P2 harness scripts for PHP moves (`p2-6-p2-7-harness\p2-6-p2-7-methods.php` and `p2-6-p2-7-checks.php`, `p2-2-harness\methcount.php`). Copy them; don't change those folders.

Decisions

1. Gates, sessions, rigor. Gate 1 is this session: (a) and (b), then the four server `fix:` commits, one playtest. Gate 2 is (c) and the client fixes, later. Why: the fixes touch only the code this gate moves, and its playtest already runs setup and selection at several player counts, so gate 2 stays client-only.
2. Commit (a1), `struct:` the Setup service. Move into `modules/php/Rules/Setup.php` (namespace `Bga\Games\FirstAscent\Rules`, class `Setup`, constructed with the `Game`):
   * the body of `setupNewGame`. `Game::setupNewGame` stays (the framework calls it) and becomes a one-line delegation that returns what the service returns;
   * `pickAvailableCharacters`, `initSharedObjectives` and `drawStartingSpread`, which leave `Game.php`;
   * the two debug calls in `UtilTrait.php` (`:1126`, `:1304`) go through the service.
§2.1's protocol: the move commit contains nothing else. The only allowed residual is `$this->` → `$this->game->` for `Game`'s members (methods, `gamestate`, `bga`, `cards_and_tokens`, the material arrays), and `$this->` kept for calls between moved methods. Check it with a reverse map by script: map the service's text back, and after whitespace normalization every moved line must equal its original; report the residual.
   * No `declare(strict_types=1)` in `Setup.php`. The moved code comes from a file without it and passes database strings to typed framework methods (`changeActivePlayer($last_player)`, for one). Under strict types those calls would throw. Record this as an exception to "Session conventions", for the moved code only, with that reason.
   * The property: `Game`'s constructor builds the service last, as `public Rules\Setup $setupRules`. Check `_ide_helper.php` for a member that clashes with the name; if one does, stop and report.
3. Commit (a2), `struct:` the character selection's bodies. `actConfirmCharacter` and `stNextCharacterSelect` move into `Setup` (`confirmCharacter`, `nextCharacterSelect`), with the same signatures and their `nextState` calls unchanged. The two State classes call the service instead of `Game`. The same reverse map applies. Why: §3.1 gives `Rules\Setup` the character pool and the personal objectives, and the State classes stay thin.
4. Commit (a3), `struct:` `Model\Players`, thin. New code, with `declare(strict_types=1)`. Check every call it makes against the callee's declared types. `Game` builds it as `public Model\Players $playersModel` (the same clash check).
   * `order()`: player number → player id, from `SELECT player_no, player_id FROM player` (the query `getAllDatas` runs today, so the same keys and value types: check them).
   * `setCharacter(...)`: the character and colour write of the character choice (the `UPDATE player`, `reloadPlayersBasicInfos()`, and the `player_names_and_colors` entry), moved out of `Setup::confirmCharacter`.
   * `zombies()` and `addZombie(int $playerId)`: `Setup`'s reads of `zombie_players` go through `zombies()`; `addZombiePlayer`'s body moves into `addZombie`, and `Game::addZombiePlayer` becomes a one-line delegation (its 16 callers in `States/` don't change).
   * Every other reader of these globals (about 48 sites of `player_names_and_colors` alone) stays as it is, and moves in its own slice. Record that as the pattern for models: a model gets an accessor when a slice's moved code needs one.
   * Check by a reverse map that each body moved unchanged apart from the delegations.
5. Commit (b), `struct:` B1 (`getAllDatas` without the `player_order` write).
   * `getAllDatas` no longer writes `player_order` (`:753`); `stNextRound` (`:6416`) takes `$this->playersModel->order()`. The stale `player_order` global stays in the database, unused.
   * The `asset_discard` write (`:787`) stays, with a comment naming its owner, P5.3. Why: the global is a mirror of the discard pile that drifts. `confirmAssets`' Spread replacement (`:1055–1057`) and the deck's auto-reshuffle (`deckAutoReshuffle`, `:579`, which only sets a flag) both bypass `updateAssetDiscard`, and setup never initialises it. About 20 payloads and `drawFromPortaledge` (`:637`) read it. Today each page load re-syncs it, so removing the write alone would change what clients receive after a drift. P5.3 owns the discard pile and that Spread path. File it in `TODO.md` as a finding with owner P5.3.
   * No `StateView` in P5.2. P6.2 owns it (its files line, and `debug_snapshot`'s use of it). `debug_snapshot` keeps calling `getAllDatas()`.
   * Update B1's row: `player_order` removed in P5.2 gate 1 (with the commit); `asset_discard`'s write stays until P5.3.
6. Commit (d1), `fix:` Q-R6 (R-6). At setup the card removed for 4 of a kind goes to the top of the discard pile (`insertCardOnExtremePosition(…, 'discard', true)`), not back into the deck with a shuffle. Nothing else is discarded at setup, so "on top" holds. The `asset_discard` mirror needs no update here: decision 5's re-sync runs on the first page load, as for every other path into the discard today. Say in the entry that you checked nothing reads the mirror between setup and the first `getAllDatas`.
7. Commit (d2), `fix:` R-10 (confirmed by me, 2026-12-14), following my answers of 2026-10-24 (`RULES_CHECK.md`, R-10):
   * the four starting cards are drawn one at a time into slots 1–4 (`pickCardForLocation('asset_deck', 'the_spread', $slot)`, as `confirmAssets` draws), so slot 4's card is the last added;
   * while the Spread is 4 of a kind, the card added last (slot 4's on the first pass, then each replacement) goes to the top of the discard pile, and its replacement is drawn into the same slot;
   * the loop reads no list made before it starts, so it can't run out of cards to remove (`TODO.md:120`, which this closes);
   * the slots are the draw slots: drop the slot renumbering by an unordered query after the loop, or show why it must stay.
With this fix, add the §8.4 row that `TODO.md:120` promised once the fix was confirmed. Check that `debug_redrawStartingSpread` still works with the new loop, and whether a second call on one table can find a card that the first call left in the discard (`findDebugAssets` looks in `asset_deck` and `the_spread` only). If it can't, the playtest uses one call per table; don't change the debug function.
8. The harness, `misc/tests/starting_spread.php` (PHP, run with `php`; committed in its own `tool:` commit after the fixes). It drives `Setup::drawStartingSpread` and the validation (decision 10) through stubs (a fake Deck with ordered locations, a fake `Game` built from the real file's method set, as P2's harnesses did). At least these cases:
   * H1: a polychrome start: no discard, slots 1–4 in draw order;
   * H2: one pass: slot 4's card on top of the discard, its replacement in slot 4;
   * H3: three passes (6 Gear, then a Face on top of the deck): the Spread holds the first 3 Gear and the Face in slot 4; the discard holds the 4th, 5th and 6th Gear, the 6th on top;
   * H4: the deck order exhausted of a second type for several passes, so the old loop would have run out: no warning, four cards on the Spread;
   * H5: the validation: an offered id passes; an id not offered, an id already chosen and an id outside 1–12 are refused before any write.
Mutants (each must turn at least one case red; don't commit them):
   * remove the first-added card instead of the last;
   * send the removed card back into the deck;
   * drop the validation.
Record every summary line and each mutant's red line.
9. Commit (d3), `fix:` R-13 (Phil's tokens). Phil (character 8) gets his 2 Summit Beta tokens in `Setup::confirmCharacter`, right after the personal objectives (after the `dealPersonalObjectives` notification, before `nextState`), not in `nextCharacterSelect`'s last pass. The block's own code (the picks, `hand_token_tracker`, the four notifications and their arguments) moves unchanged, for the chooser only. The loop over players and its zombie skip go (a chooser is never a zombie).
   * This changes when the legacy client gets these notifications: during `characterSelection`, before the other players choose. Before the commit, read `notif_confirmSummitBetaOpponent` and `notif_confirmSummitBeta` (`Game.js:10131`, `:10169`) for anything that assumes a later state (the hand, the Summit Beta pile, `discardClimbingCard`, `cleanClimbingDiscardPile`, the title). Stop and report if a branch these four notifications take would break during selection.
10. Commit (d4), `fix:` the character choice's input (D7, B3). `confirmCharacter` refuses a character that `available_characters` doesn't hold, before any read of `$this->characters` and before any write: `throw new \Bga\GameFramework\SystemException("Bad value for: character")`, as the other validations do. Compare with the types the global really holds (check them). The state has no args, so the global is what it offers.
11. Rules check (§5): pp. 4–5 against the `Setup` service. Confirm that R-6, R-10 and R-13 behave as answered after the fixes, and that R-11, R-12, R-14 and R-15 are unchanged in the moved code. Add new `RULES_CHECK.md` items from R-32, with deviations and silent areas only, status OPEN, each with your view in the report. If nothing disagrees, write "no rules finding" with the pages checked.
12. Decisions for gate 2, to record now (my decisions of 2026-12-14). Record them in the `DECISIONS.md` entry, with their reasons as given here, and in `MIGRATION_PLAN.md` and `TODO.md` where noted. Don't implement any of them in this session.
   * C-1, gate 2's shape: (c) and the client fixes, under the lighter process, plus a harness (`misc/tests/characterselection.html`) and 2–3 mutants for the first JS state class; reverse maps for the component moves; one session (a second only if the context runs out); one playtest. Why: the state class is input handling, and the first, so its harness sets the pattern for every slice.
   * C-2, the first JS state class: `CharacterSelection` (`modules/js/states/CharacterSelection.js`), for state 2 only (3 is a game state). Registered by name in `Game`'s constructor; the three `characterSelection` cases leave `Game`'s switches in the same commit (G2-8).
      * Entering: if the player is active, the cards become selectable, and Confirm is added through `statusBar.button`.
      * Leaving: it closes an open selection itself (the card back to its slot, the preview board removed, the dimmer off): the game's `onLeavingState` runs first and its `outsideClick.closeAll()` only unregisters. It also removes the handlers, the cursors and the leftover card.
      * Why: re-entering today with a selection open would leave the card in the display, with no Cancel, and the other cards unclickable [inferred]. Today's guard against double handlers (`Game.js:1814`, `'#character selection .character'`) is a typo that finds nothing, harmless because the handlers are assigned with `onclick =`.
      * F5 needs nothing of its own (fact (i)). No field named `args` (fact (l)).
      * Re-entry on Studio: `debug_goToState 2`, with a selection open and without one. `actDebugReenter` isn't there: `CharacterSelection` doesn't use `AnyTimeSummitBetaActions`.
      * The harness checks that enter, leave and re-enter give the same DOM: one handler per card, one Confirm, nothing for an inactive player.
   * C-3, async hygiene: `notif_confirmCharacter` becomes async, awaits its animation, and is registered in the promise form, in its own `struct:` commit before the component move (§4.3.1, effect E).
   * C-4, the character board's jump (`TODO.md:101`): gate 2 measures it with `faLog()` in the chooser's visible tab (did `select_character` run about 1.5 s, or settle at once?). It is fixed only if a cause is shown; otherwise I defer it explicitly.
   * C-5, where handler bodies go (the pattern): the bodies move to `modules/js/notifications/<Domain>.js`, as a class constructed with the game whose methods call the component. The registrations stay one table in `setupNotifications`, with the wrapper last. P5.2 moves `confirmCharacter` and `updatePlayerNamesAndColors`; `dealPersonalObjectives` and `dealOpponentObjectives` stay for P5.12 (Objectives). The two `[FA missing element]` guards in `notif_confirmCharacter` stay: checking a change there needs an F13 replay, which P5.2 doesn't plan; revisit in P5.12.
   * C-6, components, the model and the counters: `Characters` and `PlayerPanels` read `gamedatas` as today. No `ClientModel` in P5.2: it arrives with P5.3's post-state payloads (note it in P5.3's row). No D8 counters in P5.2: P5.2 owns only the panels' construction and their first values; every update belongs to another slice, and an animated `ebg.counter` would break today's `Number(innerHTML)` reads (`Utils.js:2688–2715` and others), so the counters wait for the model (note it under the shared shape's "Counters (D8)"). `PlayerPanels` uses `bga.playerPanels.getElement(id)` in place of `$('player_board_' + id)`.
   * C-7, rule 8 (instant mode): not P5.2's. The board's slide stays on `animationPromise` with its `shouldAnimate()` guard. Change §4.2 rule 8's owner line to P5.7, whose hidden-tab holds already wait for it. Why: "the first slice that calls `animate()` directly" could leave it unowned indefinitely.
   * C-8, UX hand-off and owners: no `UX_CHANGES.md` entry names `Characters`, `PlayerPanels` or character selection; gate 2 records that. The spectator throw in `notif_dealOpponentObjectives` (`TODO.md:73`): owner P5.2 gate 2, if its spectator tab shows it; otherwise it stays unassigned.
   * C-9, the cancel finding: if this gate's playtest confirms it (table 3), gate 2 fixes it in its own `fix:` commit (the click no longer changes `gamedatas`; the confirm does).
   * C-10, gate 2's playtest: a 4-player table with a spectator (the panels and characters on the forest board), and a 2-player table for re-entry and F5 with a selection open.
   * T29: P5.2 checks its own moved and new code for player-id length assumptions (static checks). The two open findings get new owners: the prefix compare in `highlightRoute` → P5.5 (Board); `card_location varchar(26)` → P8, with ItemManager's schema change. Update §8.4's T29 row and the `TODO.md` item.
   * The naming pattern: `Game` builds services as `$this-><domain>Rules` and models as `$this-><name>Model`.

Static checks

* Commits: a script check that each commit changes exactly its files, and that the commits equal the reviewed diffs (`cmp`).
* PHP: `php -l` on every changed and new file at each commit; `php misc/tests/technique_matching.php modules/php/Game.php` at the end.
* The moves (a1)–(a3): the reverse maps (decisions 2–4) with their residuals.
* "Static checks for any step that deletes code" (`PROCEDURES.md`): the tokenizer's method set of `Game.php` against the base loses exactly the moved methods and gains nothing; `Setup` and `Players` hold exactly what was moved or added; every `$this->game->X()` in `modules/php/Rules/`, `modules/php/Model/`, `modules/php/States/` and `States/Traits/` resolves to a public method of `Game.php`, its trait or `Table` (`_ide_helper.php`); every `$this->game->prop` is public. No code (PHP or `misc/tests/`) still calls a moved `Game` method.
* Types: in `Players.php` (strict), each call against its callee's declared types. In `Setup.php`, list the calls to typed framework methods that pass strings today (they work as before without strict types).
* The harness: all cases pass at its commit; each mutant turns its cases red.
* T29: no fixed-length assumption on a player id in `Setup.php` or `Players.php` (the searches P1.5 ran).
* The production path: by reading, nothing new runs outside setup, the character choice, `stNextCharacterSelect` and `stNextRound`, apart from the two delegations.

The playtest (one list)
Apply "Playtest lists" as it stands. Read each flow's code path before prescribing it, simulate every setup against the code (`debug_*` in `UtilTrait.php`, card data in `material.inc.php`), and check it against `RULES.md`. Fresh tables only. Real time. Before the list goes out, write a coverage table in the work folder mapping each item below to its step.

* Deploy (G1): the new `modules/php/Rules/Setup.php` and `modules/php/Model/Players.php` (two new folders on Studio), and `modules/php/Game.php`, `UtilTrait.php`, `States/CharacterSelection.php` and `States/NextCharacterSelect.php`, with the folder they come from named. Nothing to delete. No client file changes.
* Table 1: 5 players (the forest board).
   * The launch: the first chooser is the one the code predicts; six characters offered (one more than the players), never both sides of a mat.
   * Phil offered (`debug_setAvailableCharacters`) and chosen by the first chooser: his 2 tokens arrive at his Confirm (decision 9), in his hand and in the other tabs' view of him. Name the tab to watch.
   * A player quits for real during selection, while active (R-14): the selection goes on and ends as the code says.
   * The Rack Up starts; nothing out of the ordinary until someone is asked to act.
* Table 2: 3 players and a spectator (the desert board).
   * F5 during selection in the active tab and in another tab.
   * Play to the start of round 2: its first player is the one `stNextRound` predicts from the player order (decision 5). Give every phase's instructions, the Rerack included.
   * The spectator tab follows throughout. Say whether the throw in `notif_dealOpponentObjectives` (`TODO.md:73`) appears.
* Table 3: 2 players, the debug items, all during selection:
   * `debug_redrawStartingSpread` with a stack that needs three passes (H3's shape, with real type args): the Spread's four cards by slot, and the discard pile's top card, in each tab after F5.
   * The input check (decision 10): from the active tab's console, `gameui.bga.actions.performAction('actConfirmCharacter', { character: <an id not offered> })`. Expected: refused, nothing changes. Write down the message shown.
   * The cancel finding (C-9; `[inferred]` so far): offer `2,3,8` with `debug_setAvailableCharacters` (the Free Soloist, The Dirtbag, Phil). The active player selects the Free Soloist, cancels, then chooses The Dirtbag. Then in that tab, `gameui.gamedatas.board_assets[<that player's id>].gear`: write down what it prints.
* Expected on every table: no visible change but the fixes; no `[FA notif error]`, no `[FA notif backstop]`, no D6 message; only the known `[FA animation fallback]` and `[FA hideable]` lines; no new console error; no red banner.
* For every console command, say exactly what to write down, or "nothing to write down: it is in the saved console". Name the tab to watch for everything visual. Debug arguments go without quotes.

Send the list with the diffs, the commit messages, the static checks (the reverse maps' residuals and the method sets) and the harness and mutant lines, and wait for my results. On any outcome outside your expectations, or an error, stop and report; I decide. If a table regresses, say so before theorising: deploying a prefix of the commits separates them.
Commits and docs
After my results pass:

* `MIGRATION_PLAN.md`:
   * P5.2's row: the gates (decision 1; gate 1 done, with the commits), T29 moved (C-6's T29 line), and a one-line status;
   * B1's row (decision 5); §8.4: T29, and the new row for the run-out fix (decision 7);
   * §4.2 rule 8's owner (C-7); P5.3's row (`ClientModel`, `asset_discard`); the shared shape's "Counters (D8)" (C-6);
   * §3.1's rows for `Rules\Setup` and `Model\Players` if what was built differs from them.
* `DECISIONS.md`: one entry, "P5.2: gates and rigor; the Setup service and the Players model; B1 and the `asset_discard` mirror; the setup fixes; gate 2's decisions (2026-12-14)", recording decisions 1–11 and C-1 to C-10 with their reasons, the T29 and naming lines, the `strict_types` exception, and anything I decide during the gate.
* `BGA_PITFALLS.md`: facts (i)–(m), each with its quote; anything the playtest shows about the framework.
* `RULES_CHECK.md`: R-6, R-10 and R-13 FIXED in their commits; the new items.
* `TODO.md`: Q-R6, the run-out item and R-13 done, with their commits; T29's new owners; the `asset_discard` mirror (owner P5.3); C-8's owner on `:73`; the cancel finding with the playtest's result (owner P5.2 gate 2 if confirmed); new findings only besides.
* `CLAUDE.md`: the "Now:" line; file-table rows for `Rules/Setup.php`, `Model/Players.php` and the harness.
* `progress.md`: the entry, in the format of "Docs and the progress log", including the reverse maps' residuals, the harness and mutant lines, the coverage with any gaps, and the rules check.

Show me the commit messages and the docs diff together. On my approval:

* the code commits in the order (a1), (a2), (a3), (b), (d1), (d2), (d3), (d4), then the `tool:` commit with the harness, each staged by explicit path from its reviewed diff;
* then the `docs:` commit (including `misc/prompts/p5-2-gate-1.md`);
* then the push.

Model and effort: Opus 5.5, High; record them in the entry.
Finally, make sure `misc/docs/progress.md` holds this session's entry at the top, so the next session can pick up from it.
