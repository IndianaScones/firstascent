Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio.
P5.3 gate 2: the drawing client (ClientModel, the Spread and Hand components, DrawingNotifications, the JS state class DrawAssets) and the client fixes
You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. This is a new session. It runs gate 2 of slice P5.3 in `misc/docs/MIGRATION_PLAN.md` ("Phase P5": the shared shape at `:1033`, P5.3's row at `:1065`, both at `441a217`). Gate 2 is (c), the client half, plus P5.3's client fixes. Gate 1 is done: the `Drawing` service, the `Cards` model, the merged `confirmAssets` notification with `_private`, the discard pile instead of the `asset_discard` copy, B8 and D7.
For context, read `misc/docs/progress.md`'s top entry (2026-12-16, P5.3 gate 1) and the `DECISIONS.md` entry "P5.3: …" (`:344`). Gate 2's design is already decided there as G2-1 to G2-7. This prompt adds the commit plan, the boundaries, the fix designs, the probes, the harness, the checks and the playtest. It also adds decisions I made on 2026-12-16, numbered below; one of them corrects G2-5's reasoning (decision 9).
It runs under the lighter process (`DECISIONS.md`, "A lighter step process"), plus a browser harness with mutants for the JS state class (G2-1). Follow `misc/docs/PROCEDURES.md`: "Step workflow", "Session conventions", "Playtest lists" and "Docs and the progress log". This session runs the whole gate, from the start check to the push. If the context runs out, a second session picks up from the working tree and your notes in the work folder. Use `p5-3-g2-` for work-folder names.
This gate may change code in these files only:

* `modules/js/Game.js` and `modules/js/Utils.js`;
* new: `modules/js/model/ClientModel.js`, `modules/js/components/Spread.js`, `modules/js/components/Hand.js`, `modules/js/notifications/Drawing.js` and `modules/js/states/DrawAssets.js`;
* `modules/js/dev/DevTools.js`: only `faSnapshot` and `faCheck` (decision 16);
* `modules/php/Rules/Drawing.php`: only the one payload key of decision 12;
* `modules/js/core/Animations.js`: only its `adjust === 1` branch, and only if I decide on a refill fix after the probes (decision 15);
* new harness: `misc/tests/drawassets.html` (not deployed).

Read only: everything else, including the rest of `modules/js/core/*`, `firstascent.css`, the `.tpl` and the rest of the PHP. If the reading finds a reason to change any other file, or to change anything a player sees beyond the `fix:` commits below, stop and ask.
Docs you may edit:

* `progress.md`, `MIGRATION_PLAN.md` and `DECISIONS.md`;
* `TODO.md`, `UX_CHANGES.md` and `BGA_PITFALLS.md` (framework facts only);
* `CLAUDE.md` (the "Now:" line and the file table);
* the new `misc/prompts/p5-3-gate-2.md` (this prompt).

No deploy and no Studio file operations (I do both). Nothing on Production. No installs.
Why this gate matters: every turn ends in a draw, and every draw runs through the code this gate moves: the draw handlers, the Spread's refill, the hand's layout and the draw's selection. It brings in the client model, the first piece of client state that only the model writes. Several fixes change what a page shows after a draw: a hidden tab's 4 of a kind, the client's copy of the discard pile, a reshuffle with an empty pile on the page, and two selection bugs. Apart from those fixes (and the T5 or refill fix, if I decide on one), players must see no change. Work from scripts and site lists; don't read `Game.js` whole (12,692 lines).
Start check
HEAD is `441a217` (`docs: P5.3 gate 1 done …`), level with `origin/main`. Every line number in this prompt is at `441a217`. If anything differs, stop and report.
Read first

* `DECISIONS.md`:
   * the P5.3 entry (`:344`): G2-1 to G2-7 and the naming;
   * "P5.2 gate 2: …" (`:317`): the component, notification-class and state-class pattern, the reverse maps, the harness and its C12 lesson;
   * "P5.2: …" (`:281`);
   * "A lighter step process" (`:54`).
* `progress.md`: the top two entries.
* `BGA_PITFALLS.md`, "Client" (`:77`): facts (a)–(p). Fact (j) matters for decision 9; (d), (i), (k), (l), (n) for the state class.
* `MIGRATION_PLAN.md`:
   * "Phase P5": the shared shape (`:1033`), including "Counters (D8)" (`:1042`), "Client naming and shape" (`:1048`) and its client-model rule; P5.3's row (`:1065`);
   * §3.2, the client layout (`:1204`);
   * §4.1.1 (`:1278`): `drawAssets`' row and design rule 2;
   * §4.3.1 (`:1415`): the P5.3 row (`:1426`, old line numbers);
   * §4.4 (`:1445`), for `faSnapshot`'s model summary;
   * §10 (`:1986`), the commit kinds.
* `TODO.md`: T5 (`:11`), the `checkAction('drawAsset', true)` block (`:77`), the forest refill (`:115`), `deckReshuffle`'s empty discard (`:116`), the hidden tab's 4 of a kind (`:117`).
* `UX_CHANGES.md`: UX-3 (`:48`), UX-4 (`:58`), UX-7 (`:101`), UX-8 (`:112`), UX-12 (`:154`), for (e)'s hand-off.
* `modules/js/Game.js` at `441a217`:
   * imports (`:15–25`), the constructor (`:29`; the components, notification classes and state-class registration at `:40–46`), `setup` (`:62`): `this.cards_to_draw = 0` (`:73`), `this.asset_handlers = []` (`:97`);
   * the Spread block (`:605–674`): the deck, the discard pile and its top card, `this.asset_discard = gamedatas.asset_discard` (`:634`), the Spread slots and cards;
   * the hand block (`:676–746`): the hand cards, the Summit Beta and symbol tokens, `resizeHand`, `window.onload`, and the spectator's `$('hand_ratio').remove()`;
   * the dead `checkAction('drawAsset', true)` block (`:875–882`);
   * the state's cases: `onEnteringState` (`:1473`; the case at `:1484–1523`), `onLeavingState` (`:2024`; the case at `:2031–2040`), `onUpdateActionButtons` (`:2159`; the case at `:2168–2176`, and the `climbing_card_info = []` write above the switch);
   * `onSelectAsset` (`:2616`; the deselect branch at `:2678`), `onConfirmAssets` (`:2712`);
   * the Simul Climb flow: `onSummitBetaSimulClimb` (`:4884`), `onConfirmSummitBetaSimulClimb` (`:4913`), `onSelectSimulClimb` (`:4943`), `onConfirmSummitBetaSimulClimbAssets` (`:4993`); `onUndoSummitBeta` (`:5645`; `restoreActionBar()` at `:5699`); `onUndoClimbingCard` (`:4630`);
   * the Rerack token's box: `onConfirmSummitBetaRerack` (`:4758`; `this.asset_discard` at `:4770`), `onSelectRerack` (`:4789`);
   * `setupNotifications` (the registration at `:6611`; the wrapper at `:6731`);
   * `notif_confirmAssets` (`:6916`), `notif_confirmOpponentAssets` (`:6921–7212`), `notif_confirmYourAssets` (`:7213–7574`): the executors at `:6936`, `:7015`, `:7248`, `:7378`; the refill copies at `:7014–7169` and `:7377–7534`; the no-animation 4-of-a-kind branches at `:7143` and `:7508`; the hand writes at `:7263`, `:7271`; the `gamedatas.spread` writes at `:6933`, `:7228`, `:7388`.
* `modules/js/Utils.js`: `resizeHand` (`:239–447`), `handCount` (`:629`), `shouldAnimate` (`:946`), `resetStateOnSummitBeta` (`:3660`), `deckReshuffle` (`:4216–4327`, its executor at `:4217`); the readers `:2578` (`gamedatas.hand_count`) and `:3207` (`gamedatas.asset_discard_top_card`). Utils' members reach the game through the module's `game` variable.
* `modules/js/core/Animations.js` (`moveToNewParent`, the `adjust === 1` branch at `:206–208`), `core/StatusBar.js`, `core/OutsideClick.js`, `core/Notifications.js` (the registration forms), `dev/DevTools.js` (`faSnapshot` `:178`, `faCheck` `:215`).
* The P5.2 client files as the pattern: `components/Characters.js`, `notifications/Characters.js`, `states/CharacterSelection.js`.
* `modules/php/Rules/Drawing.php`: `confirmAssets`' notification (`:204–255`); `modules/php/Game.php`: `argDrawAssets` (`:4321`; `spread_draw` gives `x_cards` 1), `actConfirmRerack` (`:3865`, no check of where the cards are). `modules/php/UtilTrait.php`: the `debug_*` functions (`debug_stackClimbingDeck` `:939`, `debug_giveSummitBeta` `:992`, `debug_thinAssetDeck` `:1170`, `debug_giveAssets` `:1190`); `States/Traits/AnyTimeSummitBetaActions.php` (`actDebugReenter`, `:46`).
* The harness pattern: `misc/tests/characterselection.html` (served and run as P5.2 gate 2 did it). Node: none is installed. Use VS Code's bundled Node through `p3-5-harness\node.sh`, and run the harnesses with headless Edge as `p4-2-p4-3-harness\cdp-run.js` does. Copy the stripper and reverse-map scripts from earlier harness folders (`p5-2-g2-harness\`); don't change those folders.

Decisions

1. Gate, sessions, rigor (G2-1). This session runs commits (a)–(f), the `fix:` commits, the `tool:` commits and one playtest, under the lighter process. Reverse maps for the moves; the harness and mutants for the state class. Two stops: the probes (decision 15), then the review point, where you send everything with the playtest list.
2. The commit plan (mine, 2026-12-16). Moves first, so each reverse map runs against clean code; fixes after them; the tools last, so the harness tests the end state. Each commit holds one concern.
   * `struct:` (a) the async hygiene (decision 3); (b) `Spread` (decision 4); (c) `Hand` (decision 5); (d) `DrawingNotifications` (decision 6); (e) `ClientModel` and the post-state writes (decision 7); (f) the JS state class `DrawAssets` (decisions 8–9);
   * `fix:` (g) deselecting in a `spread_draw` (decision 10); (h) `deckReshuffle` with an empty discard (decision 11); (i) the discard pile after a draw (decision 12); (j) Simul Climb after a deck selection (decision 13); (k) T5 or the refill, only if I decide on one (decision 15);
   * `tool:` (l) `faSnapshot` and `faCheck` (decision 16); (m) the harness (decision 17).
3. Commit (a), `struct:` the async hygiene (§4.3.1's P5.3 row, effect E). There are five sites in three functions, not three (G2-1's "three executors" counted functions): `notif_confirmOpponentAssets` `:6936`, `:7015`; `notif_confirmYourAssets` `:7248`, `:7378`; `Utils.deckReshuffle` `:4217`.
   * Each `new Promise(async (resolve) => …)` goes; its steps are awaited directly, and each `.then` chain inside it becomes a sequence of awaits in the same order, each `resolve()` becoming the end of that sequence.
   * Fire-and-forget animations inside them stay un-awaited (the Spread refill's `flip_transform` in the 4-of-a-kind loop, the reshuffle's `deck_reshuffle_L`/`_R`), so the timing doesn't change.
   * The draw handler moves to the promise form: `registerNotification('confirmAssets', (args, notif) => this.notif_confirmAssets(notif), 'promise')`; `notif_confirmAssets` becomes `async` and returns the awaited body; both bodies drop `release` and their final `release()`. Show that no other `release` call or early return is left in them.
   * Not here: the drawer's un-awaited `this.onUndoSummitBeta()` in its Simul Climb branch (§4.3.1, P5.9), and the opponent's `this.restoreActionBar()`.
   * List the five sites and the handler in the message, with the effect.
4. Commit (b), `struct:` `components/Spread.js`, class `Spread`, `this.spread` (G2-4).
   * `setup(gamedatas)`: the Spread block (`:605–674`) without `:634`. `this.asset_discard = gamedatas.asset_discard` stays in `Game.js`, right after the call: it is the game's own data, written by the 19 payload handlers of other slices. That is (b)'s one declared residual besides the call and the module boilerplate.
   * `deckReshuffle()`: `Utils.deckReshuffle`'s body. Its only callers are the two draw handlers, so it leaves `Utils.js` with no delegate, and the handlers call `this.spread.deckReshuffle()` (in (d), from the notification class).
   * Reverse map (as in P5.2): `this.game.` → `this.`, `this.game.utils.` back to `this.utils.`/`this.` as at the source, every moved line equal to its original after whitespace normalisation. Report the residual.
5. Commit (c), `struct:` `components/Hand.js`, class `Hand`, `this.hand` (G2-4).
   * `setup(gamedatas)`: the whole hand block (`:676–746`): the hand cards, the Summit Beta and symbol tokens, the `resizeHand` call, `window.onload`, and the spectator's `$('hand_ratio').remove()`. P5.2 left that last line in `Game.js` only because the hand was P5.3's.
   * `resize(asset_or_token = '', added_to_hand = [])`: `resizeHand`'s body. `Utils.resizeHand(...)` becomes a one-line delegation, `return game.hand.resize(asset_or_token, added_to_hand);`, as `moveToNewParent` delegates to `core/Animations.js`, so its 48 call sites (47 in `Game.js`, 1 in `Utils.js`) don't change. Count them by script at the base and the end.
   * Declared residual: `game.` → `this.game.`; `this.getAssetType` and `this.getHandSummitBetaTokens` → `this.game.utils.…`. Reverse-map both methods.
6. Commit (d), `struct:` `notifications/Drawing.js`, class `DrawingNotifications`, `this.drawingNotifications` (G2-4).
   * `confirmAssets(notif)`: today's dispatch (`:6917`, the same condition); `confirmYourAssets(notif)` and `confirmOpponentAssets(notif)`: the two bodies. The registration calls `this.drawingNotifications.confirmAssets(notif)` in the promise form; the three `notif_` methods leave `Game.js`.
   * `Spread.refill(notif)`, one method for the two refill copies (`:7014–7169`, `:7377–7534`). Show by diff that they differ only by the drawer's repeated `this.gamedatas.spread = notif.args.new_spread;` (`:7388`, a second write of what `:7228` already wrote), whitespace, one comment and `(card)` in place of `card`. The repeated line goes; declare it. Both handlers call `this.game.spread.refill(notif)`.
   * Model writes stay in the handler; DOM goes through the components (the pattern). The drawing animations (deck to display, display to hand or counter) stay in the handler: no other deduplication.
   * Reverse-map both bodies and `refill`.
7. Commit (e), `struct:` `model/ClientModel.js`, class `ClientModel`, `this.model` (G2-2). Built in `Game`'s constructor; `load(gamedatas)` from `setup`, before the components' setup, so an undo reloads it.
   * It holds the Spread (`spread`, the shape of `gamedatas.spread`) and the hand counts (`hand_count`, by player id), behind setters (`setSpread`, `setHandCount`) and getters.
   * The setters also write the `gamedatas` copies (`gamedatas.spread`, `gamedatas.hand_count`), so the model is their only writer and no reader changes in P5.3: `Utils.js:2578` reads `gamedatas.hand_count` (P5.6 code), and whether an undo hands `setup` fresh data or the same object isn't recorded. Record this in the entry.
   * `utils.handCount` writes the DOM and calls `game.model.setHandCount`. Show by script that nothing else writes `gamedatas.hand_count` or `#hand_num_<id>`, and nothing else writes `gamedatas.spread` (after (d), only the handlers' one line each, now `this.game.model.setSpread(notif.args.new_spread)`).
   * The drawer's hand: `this.game.gamedatas.hand_assets = notif.args.hand_assets;` at the point of today's first incremental write, and the two incremental writes (`:7263`, `:7271`) go. Nothing visible changes (the queue holds, clicks are off). The one difference: a `gamedatas.hand_assets` already wrong from another slice's bug is corrected at the next draw. Declare it.
   * No `Number(innerHTML)` read switches (G2-2), no D8 counter (G2-3).
8. Commit (f), `struct:` the JS state class `states/DrawAssets.js`, class `DrawAssets` (G2-5), registered by name (`'drawAssets'`) in `Game`'s constructor. The three `drawAssets` cases leave the game's switches in the same commit.
   * Its enter (`onEnteringState(args, isCurrentPlayerActive)`, `args` being the state's args, fact (d)): for the active player, Confirm (disabled) and, when `climbing_card_info` isn't empty, Undo Climbing Card, both through `this.game.statusBar.button` as the `onUpdateActionButtons` case adds them today, with the case's `gamedatas.climbing_card_info` write; then the `onEnteringState` case's body in its order (the sprite preloader, the phase addon for everyone; then for the active player the tokens, the +/− buttons unless `spread_draw`, the Spread cards, `cards_to_draw`, the counter). The bar's children keep today's order (Confirm, Undo, then what the tokens and the counter add): show it in the harness. Show that moving the `climbing_card_info` write from `onUpdateActionButtons` to the class's enter, which runs after the game's `onEnteringState`, changes nothing any reader sees.
   * `onSelectAsset` and `onConfirmAssets` become the class's methods; `cards_to_draw` its field (`setup`'s `:73` goes; show nothing else reads it). `asset_handlers` stays on the game (`this.game.asset_handlers`): the drawer's Simul Climb branch clears it (G2-5, P5.9). The DOM conventions Simul Climb reads (the deck's `draw`/number classes, `#draw_num`, `.selected_asset`) stay as they are. `onUndoClimbingCard` stays on the game. No field named `args` (fact (l)).
   * Its leave removes what its enter placed: the handlers (`this.game.asset_handlers`), the cursors (as today), the deck's `draw` and number classes (as today), and, new (design rule 2): the +/− buttons, `#draw_num`, the deck's `selectable`, and the Spread cards' `selectable` and `selected_asset`. Declared in the commit's message.
   * The dead `checkAction('drawAsset', true)` block (`:875–882`) goes in this commit (`TODO.md:77`), with the line that names it.
   * The rest is reverse-mapped, with the residual reported.
9. G2-5's reasoning, corrected (mine, 2026-12-16). G2-5 says no real flow reaches the class's leave and re-enter [inferred]. Two do: `onUndoSummitBeta` (`:5645`) always ends with `this.restoreActionBar()` (`:5699`), which re-enters the current state on the client, the class's leave and enter included (facts (c) and (j)). So an Undo Token after any any-time token click in `drawAssets`, and the drawer's own Simul Climb draw in `drawAssets` (its branch calls `onUndoSummitBeta`), both run the leave and the enter. The design stands: by then the token code has removed the buttons and the selection (`resetStateOnSummitBeta`, and `onUndoSummitBeta`'s own removals), so the new parts of the leave find nothing. But the leave is production behaviour, not only a debug path: the harness drives it (decision 17, D6), the playtest shows it, and the entry records the correction.
10. Commit (g), `fix:` deselecting a Spread card in a `spread_draw` (by reading). In a `spread_draw` (card 57, option b: `x_cards` 1, no +/− buttons), the deselect branch of `onSelectAsset` (`:2678`) runs `$('plus_one').style.display = ''` without the guard the select branch has (`if ($('plus_one'))`), so it throws. After the throw the counter stays at 1/1, Confirm stays enabled, the other Spread cards stay unclickable, and a Confirm with nothing selected is refused by D7. The fix: the same guard. Show the throw in the harness before the fix (D7's red line at (f)).
11. Commit (h), `fix:` `deckReshuffle` with an empty discard pile on the page (`TODO.md:116`). After (a), the throw at the animated branch's `discard_top.id` would reach the wrapper and stop the draw handler halfway (the page wrong until F5) instead of hanging until the backstop. The fix: the animated branch runs only when the page's pile has a top card; otherwise the no-animation branch runs (it empties the pile). Nothing changes where it works today.
12. Commit (i), `fix:` the discard pile after a draw (`TODO.md:117`, and a new finding).
   * A tab that doesn't animate, 4 of a kind: the no-animation branch (`:7143`, `:7508`, one branch after (d)) appends only the first removed card. It now appends every removed card in the order the animated branch moves them (the first removed card, then each replacement but the last), and places the last replacement in the slot, so both branches end with the same page. The harness checks the pile's top against the payload's `asset_discard_top_card`.
   * `gamedatas.asset_discard_top_card`: the handler writes it from the payload. Today it stays stale after a 4 of a kind, and the Portaledge refill reads it (`Utils.js:3207`).
   * The client's copy of the discard pile, `this.asset_discard` (new, by reading): the 19 other payloads carry `asset_discard` and their handlers write it, but the draw doesn't. The Rerack token's box lists it (`:4770`), so after a draw that reshuffles it would offer cards that are back in the deck, and `actConfirmRerack` (`Game.php:3865`) doesn't check where the cards are, so the player would take them from the deck [inferred]; after a 4 of a kind the removed cards would be missing from the box. The fix: `'asset_discard' => $this->game->cardsModel->discard()` in `confirmAssets`' public args and in the private args (both, as gate 1 did for `asset_discard_top_card`, so the drawer's body doesn't depend on the merge), and the handler writes `this.game.asset_discard` from it. `actConfirmRerack`'s own input check stays P5.9's. After the change: `php -l`, `php misc/tests/drawing.php` (still 27/27), `php misc/tests/technique_matching.php modules/php/Game.php`.
13. Commit (j), `fix:` Simul Climb after a deck selection in `drawAssets` (by reading). A Simul Climb click runs `resetStateOnSummitBeta` (`Utils.js:3660`), which removes `#draw_num` and the +/− buttons and the deck's `selectable`, but not the deck's `draw` and number classes. `onConfirmSummitBetaSimulClimb` then re-adds `selectable` last, so `onSelectSimulClimb`'s + takes the `else` branch, removes `selectable` and throws on `$('draw_num')` (`Game.js:4955–4959`). The fix: `resetStateOnSummitBeta` removes the deck's `draw` class and its number, as the leave does. Show the throw in the harness before the fix.
14. Not changed: the `adjust === 1` branch and the hand's z-indexes, unless decision 15 leads to a fix; the Simul Climb flow beyond decision 13 (P5.9); rule 8 (P5.7).
15. G2-6, T5 and the forest refill: the probes first, at a stop (mine, 2026-12-16). Before any code change, write two console probes in `p5-3-g2-probes.md` (each `copy(...)`-ing its output, run from the game frame's console, with a state line in the output) and a short list for one Studio table on the current build: Studio holds `441a217`'s code, whose hand and refill code this gate only moves. One table: 4 players (the forest board), the first Rack Up draw, both probes in the drawer's tab and in one other tab, then F5 and the T5 probe again. Send them and stop; I run them and send the output.
   * T5 probe: each hand slot's id, its inline and computed `z-index`, and the card in it, after a draw and after F5. My reading [inferred]: setup's hand slots have no z-index, while the slots `resizeHand` adds get `z-index: i`, so after a draw a card in an old slot passes under the new ones; F5 rebuilds them without one.
   * Refill probe: where `moveToNewParent`'s `adjust === 1` sends a card against its slot's rectangle, on each board (the desert table comes in the playtest). My reading [inferred]: only the refill uses `adjust === 1` (four sites); its `--dy` adds a fixed `.27vw` that seems to offset the desert deck's position (`[-0.3, 90.6]` against the Spread's `90.43`), while on the forest board the deck and the Spread share a column (`89.85` against `89.86`).
   * With the output, report the cause if one shows, with a proposed fix. I decide; a fix lands as commit (k) in this gate (for the refill, only in `adjust === 1`'s branch, or by what the refill passes), otherwise I defer it. The playtest runs both probes again either way (G2-7).
16. Commit (l), `tool:` `faSnapshot` and `faCheck` (G2-2, §4.4). `faSnapshot()` gets its deferred model summary (the model's Spread and hand counts; drop the `deferred: { modelSummary: 'P5' }` placeholder). `faCheck()` compares the model's Spread (card id per slot) with the snapshot's `spread` and with the page's `#spread_slot1–4`, and the model's hand counts with the snapshot's `hand_count`. Dev only, loaded as today.
17. Commit (m), `tool:` the harness `misc/tests/drawassets.html` (G2-5), on `characterselection.html`'s pattern: the framework's own `register`, `onEnteringState` and `onLeavingState` (copied from `p5-2-framework-source.txt`, work folder), driven in the framework's order; the real templates fetched from the served `.tpl`; a DOM summary compared, not raw HTML; a summary line in `document.title` and `<pre id="summary">`; under 15 s; no unexpected console line.
   * Real modules: `core/StatusBar.js`, `core/OutsideClick.js`, `model/ClientModel.js`, `components/Spread.js`, `components/Hand.js`, `notifications/Drawing.js`, `states/DrawAssets.js`, and the real `Utils` for `handCount`, `resizeHand` and `resetStateOnSummitBeta` if it loads with a fake game (otherwise copy those three by script and say so). Stubs only for the unrelated calls (token enabling, clicks off and on, titles, tooltips, `updatePlayerResources`, `tradeEnabled`, `discardClimbingCard`), with `shouldAnimate` false.
   * Cases, at least:
      * D1: enter as the active player: the +/− buttons (− hidden), the deck and four Spread cards selectable, one disabled Confirm, the counter 0/N, the bar's order; Undo Climbing Card only with `climbing_card_info`.
      * D2: enter inactive, and as a spectator: nothing placed.
      * D3: selecting: deck +/−, Spread cards, the counter, Confirm enabled at N, the other cards unselectable at N.
      * D4: the full path (the C12 lesson): select, Confirm (`performAction('actConfirmAssets', …)` once, with the args today's `onConfirmAssets` sends), the drawer's `confirmAssets` with no animation, then the leave in the framework's order: the cards in the hand, the model's Spread equal to the page's and to `new_spread`, the hand count, `gamedatas.hand_assets` equal to the payload's, nothing left of the selection.
      * D5: leave with a selection open, then re-enter: equal to D1; one click reaches one handler.
      * D6: decision 9's flow: select, a Simul Climb click (`resetStateOnSummitBeta('7')`), Undo Token's removals and the re-entry: one +/− pair, counter 0/N, no selection, the deck without `draw`.
      * D7: `spread_draw`: no +/−; select, deselect, reselect (decision 10); Confirm sends one Spread card and no deck card.
      * D8: Undo Climbing Card calls the game's `onUndoClimbingCard` once.
      * D9: another player's tab: `confirmOpponentAssets` with no animation: the Spread, the model, the hand count.
      * D10: 4 of a kind, three passes, no animation, in both handlers: the pile's order, its top equal to `asset_discard_top_card`; `gamedatas.asset_discard_top_card` and `this.asset_discard` written.
      * D11: a reshuffle with an empty pile on the page resolves (and with a top card, empties the pile).
      * D12: Simul Climb after a deck selection (decision 13): no throw, the deck's classes clean.
      * D13: enter and leave twice, with and without a selection: no duplicates.
      * D14: `ClientModel.load` twice (an undo re-runs `setup`): the same model.
   * Mutants (each must turn at least one case red; don't commit them): the leave doesn't remove the +/− buttons or `#draw_num`; handlers added with `addEventListener`; Confirm added twice (class and `onUpdateActionButtons`); the handler doesn't write the model's Spread; `hand_assets` not replaced; each fix's guard or change removed (decisions 10–13). Run the harness on the code at (f) too: the fixes' cases must be red there. Record every summary line and each mutant's red line.
18. (e), the UX hand-off (no code). For UX-3, UX-4, UX-7, UX-8 and UX-12, check against `UX_CHANGES.md` whether `Spread`, `Hand`, `DrawingNotifications` or `DrawAssets` would block the item, and note it in the entry's "Affected component" line (UX-12 names `Spread`). Decide nothing about them.

Static checks

* Commits: a script check that each commit changes exactly its files, and that the commits equal the reviewed diffs (`cmp`).
* Parsing: `node --check` on a `.mjs` copy of every changed or new JS file at each commit; `php -l` on `Drawing.php` at (i).
* The reverse maps for (b)–(f), with their residuals (decisions 4–8), and the refill diff (decision 6).
* Site counts at the base and at the end, on code only (comments, strings and regex literals blanked), as count, exceptions and reasons:
   * in `Game.js`, none left of `notif_confirmAssets`, `notif_confirmOpponentAssets`, `notif_confirmYourAssets`, `onSelectAsset`, `onConfirmAssets`, `cards_to_draw`, `checkAction('drawAsset'`, or a `'drawAssets'` case;
   * `new Promise(async` in the moved code: 5 → 0; `deckReshuffle` in `Utils.js`: 1 → 0;
   * `resizeHand(` call sites unchanged (48);
   * writers of `gamedatas.spread`, `gamedatas.hand_count` and `#hand_num_<id>`: only through the model (decision 7);
   * `registerNotification(` 65 → 65, `confirmAssets` release → promise; `setIgnoreNotificationCheck(` 14 → 14.
* Names: every `this.game.X` in the new files resolves to a member of `Game` (or `this.game.bga`, `utils`, `statusBar`, `outsideClick`, `gamedatas`, `model`, `spread`, `hand`, `drawingNotifications`); the registered name matches state 10's. Your scope walk on every changed file: only the known globals. I run ESLint (`sourceType: "module"`), base against each state, in review.
* The production path: by reading, list what runs when `dev` is false that didn't before: the new modules' imports, the constructors, `model.load`, the state-class registration and its enter and leave; anything else is a finding.
* The harness: all cases pass at (m); the fixes' cases red at (f); each mutant red. I re-run it in Chromium in review; my runs are the reference.
* T29: no fixed-length player-id assumption in the new files (the `slice(-3)` reads of card ids move unchanged).

The playtest (one list)
Apply "Playtest lists" as it stands. Read each flow's code path before prescribing it, simulate every setup against the code (`debug_*` in `UtilTrait.php`; card data in `material.inc.php`: Asset types from `:15`, Crack 1–7, Slab 8–14, Face 15–21, Gear 22–37; Summit Beta tokens ~`:883`, Rerack at `:886`; Climbing cards ~`:1892`, card 57's `spread_draw` at `:3976`), and check it against `RULES.md`. Fresh tables only. Real time. Tabs only. Before the list goes out, write a coverage table in the work folder mapping each item below to its step.

* Deploy (G1), from the repo: `modules/js/Game.js`, `modules/js/Utils.js`, `modules/js/dev/DevTools.js`, `modules/php/Rules/Drawing.php`; the new `modules/js/model/ClientModel.js` (a new folder on Studio, `modules/js/model/`), `components/Spread.js`, `components/Hand.js`, `notifications/Drawing.js`, `states/DrawAssets.js`; `core/Animations.js` only with commit (k). Nothing to delete.
* Table A: 4 players and a spectator (the forest board):
   * the Rack Up's draws: the draw animations in each tab (name the tab to watch for each draw: the drawer's, another player's, the spectator's);
   * both probes (decision 15) again;
   * a 4 of a kind during play, forced with `debug_stackAssetDeck` (gate 1's recipe: `progress.md`, A4), with one player's tab hidden and not reloaded: that tab's discard top afterwards, against a reloaded tab's (decision 12);
   * `faCheck()` in one player's tab after a draw: say exactly what to write down;
   * up to the end of round 1's Rerack: nothing out of the ordinary until someone is asked to act.
* Table B: 2 players (the desert board):
   * `actDebugReenter` in `drawAssets`, with a selection open and without one: one +/− pair, the counter 0/N, every Spread card selectable, one Confirm;
   * F5 with a selection open;
   * decision 9's flow: select cards, click a token, Undo Token;
   * Simul Climb in `drawAssets` after picking a deck card (decision 13): + and −, then the draw; then the draw of the turn's own count;
   * card 57, option b (`debug_stackClimbingDeck`, the climber holding a Gear): select, deselect and reselect a Spread card (decision 10); Undo Climbing Card; then the Spread draw;
   * a reshuffle (`debug_thinAssetDeck`; the other tab presses F5 before the draw, as in gate 1), then the Rerack token's box in a later Rerack (`debug_giveSummitBeta`): it lists the real discard pile (decision 12);
   * the refill probe.
* Expected on every table: no visible change but the fixes; no `[FA notif error]`, no `[FA notif backstop]`, no D6 message; only the known `[FA animation fallback]` and `[FA hideable]` lines; no new console error; no red banner. The forest refill landing is known unless commit (k) fixes it. Hidden tabs don't animate: name the tab to watch for everything visual.
* For every console command, say exactly what to write down, or "nothing to write down: it is in the saved console". Debug arguments go without quotes.

Send the list with the diffs, the commit messages, the static checks (the reverse maps' residuals, the refill diff, the site counts), the harness and mutant lines, and the probes' result, and wait for my results. On any outcome outside your expectations, or an error, stop and report; I decide. If a table regresses, say so before theorising: deploying a prefix of the commits separates them.
Commits and docs
After my results pass:

* `MIGRATION_PLAN.md`:
   * P5.3's row: gate 2 done, with the commits; P5.3 done;
   * §3.2 if the client layout as built differs from it (`model/`);
   * §4.3.1's P5.3 row done (five sites);
   * §4.1.1's `drawAssets` row: the legacy-client column as now handled by `DrawAssets`;
   * the shared shape: the client model's setters writing the `gamedatas` copies (decision 7).
* `DECISIONS.md`: one entry, "P5.3 gate 2: …", recording decisions 1–18 with their reasons, G2-5's correction (decision 9), the probes' result and my decision on T5 and the refill, and anything I decide during the gate.
* `BGA_PITFALLS.md`: anything the playtest shows about the framework (none expected).
* `TODO.md`: T5, the forest refill, the `checkAction('drawAsset')` block, `deckReshuffle`'s empty discard and the hidden tab's 4 of a kind: done with their commits, or deferred by me; the two new selection findings and the client's discard copy, done with their commits; `actConfirmRerack`'s missing check (owner P5.9) if not already filed; new findings only besides.
* `UX_CHANGES.md`: decision 18's notes.
* `CLAUDE.md`: the "Now:" line; file-table rows for the five new files and the harness.
* `progress.md`: the entry, in the format of "Docs and the progress log", including the reverse maps' residuals, the site counts, the harness and mutant lines, the probes' result, and the coverage with any gaps.

Show me the commit messages and the docs diff together. On my approval:

* the code commits in the order (a)–(k) (those that exist), then the `tool:` commits (l) and (m), each staged by explicit path from its reviewed diff;
* then the `docs:` commit (including `misc/prompts/p5-3-gate-2.md`);
* then the push.

Model and effort: Opus 5.5, High; record them in the entry.
Finally, make sure `misc/docs/progress.md` holds this session's entry at the top, so the next session can pick up from it.
