Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio.
P5.4 gate 2: the Portaledge's client (the Portaledge component, PortaledgeNotifications, the JS state classes Resting and SelectPortaledge) and the client fixes
You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. This is a new session. It runs gate 2 of slice P5.4 in `misc/docs/MIGRATION_PLAN.md` ("Phase P5", `:1031`; P5.4's row `:1066`). Gate 2 is (c), the client half, plus P5.4's client fixes. Gate 1 is done: the `Portaledge` service, the stack counts, four merged notifications with `_private`, the refill, the token trackers and D7.
This task permits code changes, in the files listed below only. For context, read `misc/docs/progress.md`'s top entry (P5.4 gate 1) and `DECISIONS.md`, "P5.4: …" (`:419`). Gate 2's design is already decided there as G2-1 to G2-6. This prompt adds what I decided on 2026-12-22 (decisions 1–7 below), the commit plan, the boundaries, the fix designs, the harness, the checks and the playtest. Where it differs from G2-1, G2-4 or G2-5, this prompt wins, and the entry records the change.
It runs under the lighter process (`DECISIONS.md`, `:54`), plus a browser harness with mutants for the component and the two state classes. Follow `misc/docs/PROCEDURES.md`: "Step workflow", "Session conventions", "Playtest lists", "Docs and the progress log". This session runs the whole gate, from the start check to the push. One stop: the review point, where you send everything with the playtest list. If the context runs out, a second session picks up from the working tree and your notes in the work folder. Use `p5-4-g2-` for work-folder names.
This gate may change code in these files only:

* `modules/js/Game.js`, `modules/js/Utils.js`;
* new: `modules/js/components/Portaledge.js`, `modules/js/notifications/Portaledge.js`, `modules/js/states/Resting.js`, `modules/js/states/SelectPortaledge.js`;
* `modules/js/model/ClientModel.js` (the stack counts);
* `modules/js/dev/DevTools.js`: only `faSnapshot` and `faCheck`;
* `firstascent.css`: only `@keyframes asset_to_portaledge` (`:695`) and a dark-mode rule for the resting numbers;
* `modules/php/Rules/Drawing.php`: only the removal of one public key (commit (o));
* `misc/tests/drawassets.html`: only its public payload's `player_resources`, to match (o);
* new harness: `misc/tests/portaledge.html` (not deployed).

Everything else is read only, including `modules/js/core/*`, the `.tpl` and the rest of the PHP. If the reading finds a reason to change another file, or to change anything a player sees beyond the `fix:` commits below, stop and ask.
Docs you may edit: `progress.md`, `MIGRATION_PLAN.md`, `DECISIONS.md`, `TODO.md`, `UX_CHANGES.md`, `BGA_PITFALLS.md` (framework facts only), `CLAUDE.md` (the "Now:" line and the file table), and the new `misc/prompts/p5-4-gate-2.md` (this prompt).
No deploy and no Studio file operations (I do both). Nothing on Production. No installs. `dbmodel.sql` must never be checked out, restored or reset. Leave `stash@{0}` alone.
Why this gate matters: every rest, trade and Portaledge draw runs through the code this gate moves. The same popup, the same +/− controls and the same picks are shared by two states, the trade and Bomber Anchor, and the last two stay in `Game.js`. Apart from the `fix:` commits, players must see no change. Work from scripts and site lists; don't read `Game.js` whole (11,735 lines).
Start check
HEAD is `c01dc5d` (`docs: P5.4 gate 1 done …`), level with `origin/main`. Every line number here is at `c01dc5d`. If anything differs, stop and report.
Read first

* `DECISIONS.md`: "P5.4: …" (`:419`), "P5.3 gate 2: …" (`:387`; the client model, the component, notification-class and state-class pattern, the reverse maps, the harness), "P5.2 gate 2: …" (`:317`), "A lighter step process" (`:54`).
* `progress.md`: the top two entries.
* `BGA_PITFALLS.md`: "Client" (`:77`), facts (a)–(p), above all (c), (d), (i)–(n); "Replays" (`:129`), with the interface-lock item.
* `MIGRATION_PLAN.md`: the shared shape (from `:1033`), "Client naming and shape" (`:1048`) with the client-model rule; §3.2 (`:1204`); §4.1.1 (`:1278`), rows `selectPortaledge` (`:1302`) and `resting` (`:1308`) and design rule 2; §4.3.1 (`:1415`), P5.4's rows (`:1427–1430`, old line numbers); §4.4 (`:1445`); §10 (`:1987`).
* `TODO.md`: `:18` (T6), `:53` (the refill), `:54` (card 49), `:56–57` (a hidden Portaledge), `:58` (`portaledge_open`), `:62` and `:63` (Bomber Anchor's draw and the trade in the player's own replay), `:73` (the duplicate card), `:94` (the missing tooltip), `:101` (the trade's snap), `:123–126`, `:128–130`, `:204`.
* `UX_CHANGES.md`: UX-3, UX-4, UX-13 and UX-14, for (e)'s hand-off.
* `modules/js/Game.js`:
   * the constructor (`:29`); `setup`: `rest_resources` (`:92`), `bomber_anchor` (`:99`), the two handler lists (`:111–112`), the Portaledge block and its refresh (`:749–771`);
   * `onEnteringState` (`:1344`): `resting` (`:1431–1515`), `selectPortaledge` (`:1618–1687`); `onLeavingState` (`:1854`): `resting` (`:1903–1919`), `selectPortaledge` (`:1935–1946`); `onUpdateActionButtons` (`:1977`): `selectPortaledge` (`:2057–2068`), `resting` (`:2070–2073`);
   * the trade: `onConfirmTradeResources` (`:2936`; Undo Trade inside), `onConfirmTrade` (`:3040`);
   * `onShowHidePortaledge` (`:3467`), `onSelectPortaledge` (`:3750`), `onConfirmPortaledge` (`:3883`), `onRestWaterPsych` (`:3912`);
   * Bomber Anchor: `onConfirmSummitBetaBomberAnchor` (`:4738`), `onSelectBomberAnchorDiscard` (`:4816`), `onConfirmSummitBetaBomberAnchorAssets` (`:4880`), its part of `onUndoSummitBeta` (`:5332`), `notif_bomberAnchorCleanup` (`:11164`);
   * the registrations (`:6303`, `:6333`, `:6335`, `:6345`; `cleanUpClimbOrRest` `:6403`);
   * the handlers: `confirmTrade` (`:6804–6921`), `confirmClimbingChoiceOpponent` (`:7486`) and `confirmClimbingChoice` (`:7511`), `automaticPortaledge` (`:8681–8709`), `confirmPortaledge` (`:8712–8793`), `shareEffect` (`:8992–9075`), `climbingCards15And24Public` (`:9538`) and `…Private` (`:9605`), `cleanUpClimbOrRest` (`:11566`).
* `modules/js/Utils.js`: `parseClimbingEffect` (`:2468`, its `autoPortaledge` case `:2518`), `updateWaterPsych` (`:2545`), `portaledge` (`:2584`), `portaledgeOpponent` (`:2777`), `refillPortaledge` (`:2892`), `updateDiscardTopCard` (`:2999`), `discardClimbingCard` (`:2298`), `updatePlayerResources` (`:926`), `resetStateOnSummitBeta` (`:3456`; its Portaledge case `:3508`).
* `modules/js/core/Animations.js`, `core/OutsideClick.js`, `core/StatusBar.js`, `core/Notifications.js`, `dev/DevTools.js`.
* The pattern files: `components/Spread.js`, `notifications/Drawing.js`, `states/DrawAssets.js`, `model/ClientModel.js`, `misc/tests/drawassets.html`.
* `modules/php/Rules/Portaledge.php` (the payloads and the refill record), `modules/php/Game.php`: `shareEffect`'s sender (`:2788–2960`), cards 15 and 24 (`:1625–1730`), `stNextClimb` (`:4364`).
* Node: none is installed. Use VS Code's bundled Node and headless Edge as the earlier harness folders do. Copy scripts from `p5-3-g2-harness\` and `p5-4-g1-harness\`; don't change those folders.

My decisions of 2026-12-22

1. No probe stop (changes G2-1 and G2-5). I had the real client modules and CSS measured in a local browser, and two of G2-5's three items showed a cause. Fix those two in this gate; the playtest is their check in the real page.
   * The refill's oversized first step: `@keyframes asset_to_portaledge` ends at `width: 200.14%; height: 191.905%; top: -60%; left: 46%`, sizes for an older, smaller Asset deck. Today the deck, the discard pile and a stack are the same size (6.2% of the board's width). Measured at the end of the flight: 186 × 272 px on a 93 × 142 px stack, its centre about 90 px off. With only the transform kept: 0.0 px off and ratio 1.000, from both piles, to the Gear and Slab stacks.
   * The duplicate card in `#asset_deck_draw`: `portaledge()` removes `#asset_deck_draw .flip_card` on a fixed timer (200 + 800 ms after the last card starts), while a flight takes 750 ms. A card whose `animationend` arrives later is still under its stack at the sweep, then lands in the display and stays there. With the animation slowed to 1.3 s, exactly the last two cards stayed, as in the two-Slab case. A tab switched away from in mid-draw would do the same [inferred]: timers run on, animation events wait.
   * The trade's discard snap didn't reproduce there. It leaves this gate: owner P5.6, which takes over the trade's click path. No probe and no playtest step for it.
2. The refill's cards fly in front of The Portaledge (a visible change, decided). Today `refillPortaledge` sets `#board`'s z-index to 2 against The Portaledge's 20, so they fly behind it and show mainly because they're oversized; at the right size they'd disappear behind the panel.
3. Card 49, option a: The Portaledge opens once, deals the climber's card, then the opponent's, with any refill after the draw that caused it, then closes. It takes a few seconds longer than today.
4. Cards 66 a and 29 b (replaces G2-4's "discards only on the last draw"): `confirmPortaledge` doesn't discard the Climbing Card of a card for all players. `stNextClimb` sends `cleanUpClimbOrRest` to every tab right after the last draw, also when the remaining players have quit, and its handler closes The Portaledge and discards the card. So no tab works out who draws last.
5. Cards 15 b and 24 b with 4 or more players (new, by reading): in `climbingCards15And24Private`, the loop over `other_opponents` (`Game.js:9671`) uses the outer `player_id` instead of its own `player`, so the last other opponent's hand count rises once per opponent and the others' don't. Fix it here.
6. Tooltips: cards placed by `portaledge()` and by `climbingCards15And24Private` never get `assetTooltip` (`TODO.md:94`). Fix it here.
7. The trade in the trader's own replay (`TODO.md:63`): the traded cards stay in the hand, because only the live click moves them. Fix it here. Bomber Anchor's own-replay item (`:62`) should go away with commit (g); check it.

The commits
Moves first, so each reverse map runs against clean code; then the fixes; the tools last. One concern per commit.
`struct:`
(a) The async hygiene (§4.3.1's P5.4 rows, effect E and O). Await these directly, in the same order and with the same waits:

* `Utils.js`: the five `new Promise(async …)` in `portaledge` (`:2585`, `:2659`), `portaledgeOpponent` (`:2779`, `:2802`) and `refillPortaledge` (`:2894`), and the un-awaited `Promise.all(…).then` in `portaledge` (`:2722`);
* `Game.js`: the executor in `climbingCards15And24Private` (`:9645`) and `confirmTradePublic`'s `.then` chain (from `:6856`).

Animations that aren't awaited today stay un-awaited. `confirmTrade`, `confirmPortaledge`, `automaticPortaledge` and `shareEffect` move to the promise form, and their bodies drop `release`; `shareEffect` then ends on every path (F12). The two un-awaited draws of `shareEffect` stay as they are here; commit (i) changes them. `parseClimbingEffect`'s own executor stays (P5.8).
(b) `components/Portaledge.js`, class `Portaledge`, `this.portaledge` (G2-2):

* `setup(gamedatas)`: the block at `:749–771`;
* the popup: `showHide` (`onShowHidePortaledge`) and one method for the repeated `closePopup` and `outsideClick.open('portaledge', …)` (six copies; targets as a parameter for Bomber Anchor). Show by diff that the copies differ in nothing else;
* the +/− controls: one `placeControls` for the four copies (`resting`, `selectPortaledge`, the trade, Bomber Anchor). Show by diff what differs: the type filter, Bomber Anchor's hidden +, and the trade's copy, which lacks the styling for an empty stack. The trade gains that styling; declare it (a stack whose only cards left are the three just traded can be picked, and the server allows it);
* `onSelect` (`onSelectPortaledge`), `onRestWaterPsych`, `onConfirm` (`onConfirmPortaledge`), and one method each to read the picks, clear them and remove the controls, for the copies of those;
* the draws: `draw` (`portaledge`), `drawOpponent` (`portaledgeOpponent`), `refill` (`refillPortaledge`).
* Fields that move to it: `portaledge_num`, `portaledge_selection_handlers`, `rest_resources`, `resting_selection_handlers`. `bomber_anchor` stays on the game (P5.10). The DOM conventions stay (the stacks' `draw` and number classes, `.draw_num`).
* No delegates: the trade and Bomber Anchor code in `Game.js` and the handlers call the component. `Utils`' three methods go. `resetStateOnSummitBeta` keeps its Portaledge case.

(c) `notifications/Portaledge.js`, class `PortaledgeNotifications`, `this.portaledgeNotifications`: the four dispatches and their eight bodies. The `autoPortaledge` case leaves `parseClimbingEffect`, whose only callers for it are these handlers; they call the component. Each recipient's `gamedatas.hand_assets` is replaced from the payload where today's incremental write is (as P5.3 did for the draw); show that every private copy carries `hand_assets`. Not moved: the handlers of cards 15 and 24, `confirmClimbingChoice*` (P5.8) and `cleanUpClimbOrRest`.
(d) `ClientModel`: the stack counts (G2-3): `portaledge_counts`, loaded in `load`, written by every handler whose payload carries it: the four types, `confirmClimbingChoice`, `confirmClimbingChoiceOpponent`, `climbingCards15And24Public` and `…Private`. The setter also writes the `gamedatas` copy.

* A stack is shown if it holds cards. One method, `renderStacks()`, reads the model. It runs in `setup` (in every state, not only the two at `:756`; `empty_portaledge` is no longer read) and at the end of each draw, not in the setter: `confirmClimbingChoice` carries counts from after the climber's half of card 49, before that draw has been shown.
* Today `portaledgeOpponent` shows every stack again after each card, so an emptied stack stays visible in other tabs. Declare that change.
* A stack with no cards can still be picked if cards of its type have since reached the discard pile, so its +/− controls stay usable, as today.

(e) `states/Resting.js`, class `Resting` and (f) `states/SelectPortaledge.js`, class `SelectPortaledge`, on `DrawAssets`' pattern, registered by name in `Game`'s constructor. In each commit the state's three cases leave the game's switches.

* The enter adds the bar first, then runs the case's body in its order. The bar's children keep today's order.
* The leave removes what the enter placed (design rule 2): the handlers, the +/− controls, the numbers, the picks and, for `Resting`, the Water and Psych panel's state. It doesn't close the popup: the notification or `cleanUpClimbOrRest` does. List every way out of each state and what closes the popup there.
* Real flows re-enter both states: Undo Token (`onUndoSummitBeta` ends with `restoreActionBar()`), Bomber Anchor's end, and the Rerack, Simul Climb and Energy Drink tokens' handlers. Check them all.
* `SelectPortaledge`'s enter awaits `retractClimbingCard()` before it places anything. A leave or a re-entry during that wait must not leave controls behind or place them twice. Handle it in the class and declare it.
* `notAZombie`'s always-true check moves as it is (P5.8).
* No field named `args` (fact (l)).

`fix:`
(g) Opening and closing the popup. One `open()` and one `close()` in the component, used by every path, cards 15 and 24 and `cleanUpClimbOrRest` included.

* `open()`: if The Portaledge is shown, nothing; if it's hidden or closed, it opens, animated when the tab animates, and `#show_portaledge` goes. Every draw calls it before a card moves, so a hidden Portaledge reappears (T21's Portaledge half) and Bomber Anchor's own replay gets its popup.
* `close()`: removes `portaledge_open`, the inline margin and display, the controls and the picks, so the picks left in a second window (`TODO.md:128`) go too. In a tab that doesn't animate, both work without an animation. `cleanUpClimbOrRest` clears the picks even if the popup isn't shown.
* The user's hide keeps the picks, as today.
* Report, don't change: what happens today if the player clicks outside or on the x while a draw is playing.

(h) The refill.

* Size: `@keyframes asset_to_portaledge` keeps only its transform.
* In front (decision 2): `refill` no longer lowers `#board`. Show that nothing else needs the 2.
* The number of cards: the record is `[from the discard pile, the draw's number, from the Asset deck]`. The client ignores the third and always shows seven. Show what the record says, 1 to 7, with the temporary ids unique across both loops. The shuffle's waits must end for any number: today they end on `i === 6`.
* When: the draw's number runs across types, and so does `last_card`. `portaledgeOpponent` compares both with a counter per type, so in other tabs a refill in a draw of several types is skipped or plays at the wrong card. Use the running number for both.
* A stack that was already empty has a record for that draw's number and no `last_card` for it: refill first, then deal (`TODO.md:129`).

(i) Card 49 (decision 3), in all tabs: open; the climber's card; the refill if `refill_draw` is 1; the opponent's card; the refill if it's 2; close; then a player's own card goes from the display to the hand. Both cards have the draw number 1 in the record, so `refill_draw` decides, not the number. With `refill_draw` 2 and no `last_card`, the refill comes before the opponent's card. Both Psych changes are awaited. Split the draw into steps as needed, with no change for the other callers. The 20 s backstop: work out the longest path from the timers. Mine is about 12 s with a refill.
(j) The duplicate card (decision 1): the sweep waits for the cards' own animations as well as the timer.
(k) A tab that doesn't animate: the draw updates the player's own Water and Psych (`updateWaterPsych`, as `portaledgeOpponent` does) and takes the resources from the payload. Today a local constant hides the `player_resources` parameter.
(l) Cards 66 a and 29 b (decision 4): neither `confirmPortaledge` body discards the Climbing Card when `climbing_card_info` has `portaledge_all`, and the four `finished_portaledge.length+1 ==` branches in the draws go. Between two players' draws the popup behaves as today. `cleanUpClimbOrRest`'s discard of a card in `#climbing_discard_straightened` runs without an animation in a tab that doesn't animate, so a hidden tab doesn't start to hold the queue there; the pile is cleaned as `discardClimbingCard` does.
(m) The trade in the trader's own replay (decision 7): any card of `discard_arr` still in the hand goes to the discard pile, in `discard_arr`'s order, before the hand is laid out. Live, none is.
(n) Small client fixes, one commit each:

* (n1) cards 15 b and 24 b's hand counts (decision 5);
* (n2) tooltips on the drawn cards (decision 6);
* (n3) `automaticPortaledge`'s two bodies write `gamedatas.asset_discard_top_card`, not `this.asset_discard_top_card` (`TODO.md:123`; the other two writers are P5.8's);
* (n4) T6: `.rest_draw_num` readable in `html.dark`, on the panel's white background, with light mode's colour. I judge it in the playtest.

(o) `Rules/Drawing.php`: `player_resources` leaves `confirmAssets`' public args (`:218`); the private copy (`:243`) keeps it. Show that only `confirmYourAssets` reads it.
`tool:`
(p) `faSnapshot` shows the model's stack counts. `faCheck` compares them with the snapshot's `portaledge_counts`, and each stack's visibility with its count.
(q) The harness, `misc/tests/portaledge.html`, on `drawassets.html`'s pattern: the framework's own state calls in the framework's order; the served `.tpl` and `firstascent.css`; a DOM summary, not raw HTML; the summary in `document.title` and `<pre id="summary">`; no unexpected console line. Real modules: `core/*`, `ClientModel`, `Hand`, `Portaledge`, `PortaledgeNotifications`, `Resting`, `SelectPortaledge` and `Utils`; stubs only for unrelated calls. Animated cases use short `--anim-*` values. Under 40 s.
Cases, at least:

* `Resting`: enter active, inactive and as a spectator; Water, Psych and cards up to 5 and to 6 (Phil and the Free Soloist); Confirm's args; leave with picks open, then re-enter; enter and leave twice.
* `SelectPortaledge`: with a number and a type filter; Undo Climbing Card; the leave and the re-entry during the retract.
* The full path: select, Confirm, the notification, the leave, for a rest and for a card draw: the hand, the counts, `hand_assets`, nothing left of the picks, one click reaching one handler.
* The shared controls: the trade with Undo Trade, then a rest; Bomber Anchor in `resting`, with its undo; Undo Token.
* The popup: a hidden Portaledge reopens before a draw; `portaledge_open` is gone after a close; `#show_portaledge` too; picks left in a second window.
* The refill: 7 cards, 3 cards, 1 card, from both piles; a draw of several types with a refill in the second type, in the drawer's tab and in another; a stack already empty; the end size and position, and the card in front of The Portaledge.
* Card 49: the three kinds of tab × `refill_draw` null, 1 and 2; the order of the steps; one open and one close.
* The sweep with a flight longer than the timer.
* No animation: each of the four types: the page equals the payload, Water and Psych included.
* Cards 66 a and 29 b: the Climbing Card stays until `cleanUpClimbOrRest`.
* The trader's replay; cards 15 b's counts with 4 players; the tooltips.
* `ClientModel.load` twice.

Mutants (each must turn a case red; not committed): at least one per `fix:` commit, plus: the leave keeps the controls; the leave keeps the picks; `renderStacks` called from the setter; the per-type counter; the third number of the record ignored; the retract guard removed. Run the harness on the code at (f) too: the fixes' cases must be red there. Record each summary line and each mutant's red case.
The UX hand-off (no code)
For UX-3, UX-4, UX-13 and UX-14, note in "Affected component" whether anything built here blocks the item. Decide nothing about them.
Static checks

* Commits: each changes exactly its files and equals its reviewed diff (`cmp`).
* Parsing: `node --check` on a `.mjs` copy of every changed or new JS file at each commit; `php -l` on `Drawing.php` at (o); `php misc/tests/drawing.php` 27/27, `portaledge.php` 38/38, `starting_spread.php` 12/12, `technique_matching.php`; `drawassets.html` and `characterselection.html` still pass at the end.
* The reverse maps for (b)–(f), with their residuals. Every residual is declared.
* Site counts at the base and at the end, on code only (comments, strings and regex literals blanked): none left in `Game.js` of the moved methods, the two states' cases, `portaledge_num`, `portaledge_selection_handlers`, `rest_resources`, `resting_selection_handlers`; none left in `Utils.js` of the three draws; `new Promise(async` in the moved code 6 → 0; `registerNotification(` 61 → 61, four of them now in the promise form; `setIgnoreNotificationCheck(` 10 → 10; writers of `gamedatas.portaledge_counts` only in the model.
* Names: every `this.game.X` in the new files resolves to a member of `Game`; the registered names match states 33 and 24. My ESLint run in review is the reference.
* The production path, by reading: what runs with `dev` false that didn't before.
* The longest notification by the timers, for a rest with one and with two refills, and card 49. If a rest with two refills comes above 15 s, tell me; don't change `HANDLER_BACKSTOP_MS`.
* T29: no player-id length assumption in the new files (the `slice(-3)` reads of card ids move unchanged).

The playtest (one list)
Apply "Playtest lists" as it stands: Markdown task-list steps, tabs, real time, debug arguments without quotes, and for every command exactly what to write down. Read each flow's code before prescribing it, simulate every setup against the code, and check it against `RULES.md`. Fresh tables only. Write the coverage table first. `debug_thinPortaledge(type, left)` sends no notification: every other tab needs F5 after it.

* Deploy (G1), from the repo: the changed and new files above, without the harnesses. Nothing to delete.
* Table A: 4 players and a spectator (keep the Cool-Headed Crimper out: the known spectator freeze):
   * a rest that draws several types with a refill in the second type: name the tab to watch, the rester's or another player's;
   * The Portaledge hidden in a watching tab before a rest's Confirm: it reappears before the cards move;
   * a tab switched away from in mid-draw, then back: no extra card in the display, and none at that player's next deck draw;
   * card 49 a twice, with a refill after the climber's card (one Gear left) and after the opponent's (two left), watched in different tabs;
   * card 66 a or 29 b: the Climbing Card is discarded after the last draw;
   * card 15 b or 24 b: every hand count in a non-climber's tab;
   * a tooltip on a card drawn in a rest and on card 49's;
   * the resting numbers in dark mode; `faCheck()` in two tabs.
* Table B: 2 players:
   * `actDebugReenter` in `resting` and in `selectPortaledge`, with picks open; F5 with picks open; an any-time token and Undo Token in both;
   * the trade: Undo Trade, then a rest; a trade that empties a stack;
   * Bomber Anchor in `resting`: its undo, then its draw;
   * a card's Portaledge draw with a type limit, Undo Climbing Card, then the draw;
   * a rest in a hidden tab that takes Water or Psych: that tab's numbers against the other's.
* Table C: 2 players, a whole game with no debug call except `debug_endGameSoon`, with at least one rest and one trade by each player. Then the replay from each seat to the end: the trader's hand after a trade; how many times each logs `Try to lock interface while it is already locked !` and where (gate 1's logged it five times each), and whether next move had to be pressed again. Bomber Anchor only if it comes up.
* Expected on every table: no visible change but the fixes; no `[FA notif error]`, no `[FA notif backstop]`, no D6 message, no red banner; only the known `[FA hideable]` lines; no `[FA animation fallback]` from The Portaledge in live play. Hidden tabs don't animate: name the tab to watch for everything visual. `faDurations()` once per table, at its end.

The review point: send the list and its coverage table, the diffs, the commit messages, the static checks, the harness and mutant lines, and the files to deploy with their sizes, then wait for my results. On any outcome outside your expectations, stop and report; I decide.
Commits and docs
After my results pass:

* `MIGRATION_PLAN.md`: P5.4's row (gate 2 done, with the commits; P5.4 done); §3.2 if the layout as built differs; §4.1.1's two rows; §4.3.1's P5.4 rows.
* `DECISIONS.md`: one entry, "P5.4 gate 2: …": decisions 1–7 with their reasons and what they change in G2-1, G2-4 and G2-5, the measured causes, and what I decide during the gate.
* `TODO.md`: every item under "Read first": done with its commit, or its new owner (the trade's snap: P5.6). New findings only besides.
* `UX_CHANGES.md`: the hand-off notes. `BGA_PITFALLS.md`: what the replays show about the lock message.
* `CLAUDE.md`: the "Now:" line; file-table rows for the new files and the harness.
* `progress.md`: the entry, in the format of "Docs and the progress log".

Show me the commit messages and the docs diff together. On my approval: the code commits in the order (a) to (q), each staged by explicit path from its reviewed diff; then the `docs:` commit, with `misc/prompts/p5-4-gate-2.md`; then the push.
Model and effort: Opus 5.6, High; record them in the entry.
Finally, update `misc/docs/progress.md` with this session's entry at the top, so the next session can pick up from it.
