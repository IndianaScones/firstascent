Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio.
P5.3 gate 1: the Drawing service, the Cards model, the merged draw notification, the discard pile, B8 and D7
You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. This is a new session. It runs gate 1 of slice P5.3 in `misc/docs/MIGRATION_PLAN.md` ("Phase P5": the shared shape at `:1033`, P5.3's row at `:1064`, both at `4232d16`). Gate 1 is (a) and (b), plus P5.3's server fixes (decision 1). Gate 2 (the client: (c) and the client fixes) is a later session with its own prompt; this session records its decisions (decision 11) but doesn't implement them.
For context, read `misc/docs/progress.md`'s top two entries (P5.2 gate 2 and gate 1), and the two `DECISIONS.md` entries "P5.2: …" (`:281`) and "P5.2 gate 2: …" (`:317`): this gate follows their patterns (a service and a model, reverse maps, a PHP harness with mutants, the naming pattern).
It runs under the lighter process (`DECISIONS.md`, "A lighter step process"; P5.3 isn't on the full-rigor list), plus a PHP harness with mutants for the logic the fixes change (decision 9). Follow `misc/docs/PROCEDURES.md`: "Step workflow", "Session conventions", "Playtest lists" and "Docs and the progress log". This session runs the whole gate, from the start check to the push. If the context runs out, a second session picks up from the working tree and your notes in the work folder. Use `p5-3-g1-` for work-folder names.
This gate may change code in these files only:

* new: `modules/php/Rules/Drawing.php` and `modules/php/Model/Cards.php`;
* `modules/php/Game.php` and `modules/php/UtilTrait.php`;
* `modules/php/Rules/Setup.php`: only its two `checkSpread` calls (`:681`, `:685`);
* `modules/php/States/NextDraw.php`, `States/NextRound.php` and `States/Traits/AnyTimeSummitBetaActions.php`: only their delegations;
* `modules/js/Game.js`: only the draw notification's registration and its dispatch (decision 5);
* `misc/tests/starting_spread.php`: only what decision 3's move needs (its fake `Game` answering `cardsModel`); it must still pass 12/12;
* new harness: `misc/tests/drawing.php` (not deployed).

Read only: everything else, including the rest of the client. If the reading finds a reason to change any other file, or to change anything a player sees beyond the `fix:` commits below, stop and ask.
Docs you may edit:

* `progress.md`, `MIGRATION_PLAN.md` and `DECISIONS.md`;
* `RULES_CHECK.md`, `TODO.md` and `BGA_PITFALLS.md` (framework facts only);
* `CLAUDE.md` (the "Now:" line and the file table);
* the new `misc/prompts/p5-3-gate-1.md` (this prompt).

No deploy and no Studio file operations (I do both). Nothing on Production. No installs.
Why this gate matters: every turn ends in a draw, and every draw goes through the code it moves. It sends the game's first `_private` notification, which replaces two notifications the client handles today. It also replaces the `asset_discard` global, a copy of the discard pile that drifts, with the discard pile itself (decision 6), and it starts checking what a client sends with a draw (D7), which first needs B8 fixed. Apart from the `fix:` commits, players must see no change.
Start check
HEAD is `4232d16` (`docs: P5.2 gate 2 done …; P5.2 done`), level with `origin/main`. If anything differs, stop and report.
Input from me, in the work folder
`p5-3-probe.txt`: every framework function whose source mentions `_private` (2026-12-15, a Studio table in `drawAssets`, front-end release 261215-1856). It found three: `ntf_gameStateChange` (a state's private args), `ntf_gameStateChangePrivateArgs`, and `notifqueue.onNotification`. The docs commit records fact (p) from it in `BGA_PITFALLS.md` ("Client"), with a short quote. If the file says otherwise, stop and report.

* (p) A private notification reaches its recipient on the player's own channel; the client merges nothing. For a table-channel packet, `notifqueue.onNotification` reads `args._notified_privately`; when it lists the current player, the client turns that copy into `type="dummyTableNotif"` with an empty log and `args=[]`, then deletes `_notified_privately` from every copy. No client code reads `_private` in a notification or merges it into `args`, so the replacing log and `_merge_private` are applied on the server [inferred]. The drawer gets one `confirmAssets`, from the player channel, as they get one `confirmYourAssets` today; every other tab, spectators included, gets the public one.

Read first

* `MIGRATION_PLAN.md`:
   * "Phase P5": the shared shape (`:1033`, including "Client naming and shape" and "Counters (D8)"), P5.3's row (`:1064`);
   * §2.1 (the verbatim-move protocol);
   * §3.1's rows for `Game`, `Model\Cards`, `Rules\Drawing` and `View\StateView` (`:1171`);
   * §4.1 (`:1241`), §4.1.1's `drawAssets` row and its conclusions (B8);
   * §4.3.1's P5.3 row (`:1425`), for gate 2;
   * §5.4: the Q-R2 (`:1497`), Q-R6 (`:1501`), B1 (`:1509`), B3 (`:1511`) and B8 (`:1519`) rows; §8.4 (`:1833`; the Q-R2, Q-R6, B8 and T5 rows).
* `DECISIONS.md`: "A lighter step process"; the two P5.2 entries; "P4.2–P4.3: …" (the wrapper and both handler forms).
* `RULES_CHECK.md`: R-2 (`:28`), R-6 (`:36`), R-10. `RULES.md` p. 5 ("Set Up: Player Area", step 15, the Rack Up) and p. 11 ("Rerack Phase").
* `TODO.md`: T5 (`:11`), the `checkAction('drawAsset', true)` item (`:77`), the forest Spread refill (`:115`), Q-R6 (`:123`), the `asset_discard` mirror (`:125`).
* `BGA_PITFALLS.md`: "Client" (facts (a)–(o)), "Replays".
* `modules/php/Game.php` at `4232d16`:
   * the property declarations and the constructor (`:26–52`: the Deck's auto-reshuffle `:47–50`, the model and service built last);
   * `getAllDatas` (`:77`): the Spread (`:118`), the discard and the `asset_discard` write (`:119–124`), `hand_count` (`:145`), `asset_discard_top_card` (`:170`);
   * `actConfirmAssets` (`:233–441`): the Rerack bookkeeping (`:246–254`, B8), the Spread refill and its 4-of-a-kind loop (`:303–330`), the two notifications (`:382–425`), the transitions (`:429–440`);
   * `actConfirmTrade` (`:1318`; the mirror at `:1329`, `:1370`, `:1388`), `actConfirmRerack` (`:4083`; `moveCards` out of the discard at `:4088`, with no mirror update);
   * `argDrawAssets` (`:4539`), `stNextDraw` (`:4884–5041`), `stNextRound` (`:5600`);
   * the other mirror sites: the reads at `:1979`, `:2022`, `:2087`, `:2107`, `:2539`, `:2566`, `:2593`, `:2782`, `:2798`, `:2851`, `:2865`, `:3176`, `:3200`, `:3222`, `:3466`, `:3489`, `:5585`; the `updateAssetDiscard` calls at `:1329`, `:2313`, `:2355`, `:2374`, `:5459`, `:5475`.
* `modules/php/UtilTrait.php`: `getHandAssets` (`:246`), `nextRound` (`:251`), `deckAutoReshuffle` (`:579`), `drawFromPortaledge` (`:589`; the mirror read and its `playCard` at `:637–643`; `updateAssetDiscard` at `:651`), `checkSpread` (`:659`), `updateAssetDiscard` (`:673`), `getHandSummitBetaTokens` (`:408`), the debug functions `debug_giveSummitBeta` (`:1036`), `debug_endGameSoon` (`:1137`), `debug_stackAssetDeck` (`:1194`), `debug_giveAssets` (`:1211`), `debug_forceDie` (`:1270`), `debug_redrawStartingSpread` (`:1286`), `findDebugAssets` (`:1587`); the mirror updates in debug functions at `:1205`, `:1226`, `:1301`.
* `modules/php/Rules/Setup.php` (`drawStartingSpread`, its `checkSpread` calls at `:681`, `:685`) and `modules/php/Model/Players.php` (the model's shape and comment style).
* `modules/php/States/DrawAssets.php`, `NextDraw.php`, `NextRound.php`, `Traits/AnyTimeSummitBetaActions.php` (`actConfirmAssets`, `:15–23`).
* `modules/js/Game.js` (read only, apart from decision 5): `setupNotifications`' draw registrations and ignore check (`:6611–6613`), `notif_confirmOpponentAssets` (`:6917`) and `notif_confirmYourAssets` (`:7209`): every `notif.args` key each reads. `modules/js/core/Notifications.js` (the release form).
* `_ide_helper.php`: `notify->all` and `notify->player` (`:347–369`, including `alwaysMergePrivate`), `NotificationMessage` (`:1191`), and the visibility and parameter types of every framework method the moved code calls.
* `misc/docs/bga/current/game-files/Main game logic_ Game.php - Board Game Arena.md` `:1144–1176` ("Sending private data to some players").
* The harness patterns: `misc/tests/starting_spread.php`; the P2 move scripts (`p2-6-p2-7-harness\p2-6-p2-7-methods.php`, `p2-6-p2-7-checks.php`, `p2-2-harness\methcount.php`) and P5.2 gate 1's reverse-map scripts in `p5-2-g1-harness\`. Copy them; don't change those folders.

Decisions

1. Gates, sessions, rigor (mine, 2026-12-15). Gate 1 is this session: (a) and (b), P5.3's server fixes (the discard pile, B8, D7), a debug function, one playtest. Gate 2 is (c) and the client fixes, later, in its own session. Why: the shared shape puts (b)'s payloads in gate 1 with "the matching handlers adapted in the same step", and the server fixes touch only the code this gate moves or reads, as in P5.2 gate 1. The client doesn't need to accept both notification forms: server and client deploy together, and replays use the files archived at game start (§2.4).
2. Commit (a1), `struct:` the Drawing service. Move into `modules/php/Rules/Drawing.php` (namespace `Bga\Games\FirstAscent\Rules`, class `Drawing`, constructed with the `Game`):
   * `actConfirmAssets`' body, as `confirmAssets`, with the same signature, the Simul Climb branch included (P5.9 takes that branch out later). `Game::actConfirmAssets` goes: the trait's `actConfirmAssets` calls `$this->game->drawingRules->confirmAssets(…)`;
   * `stNextDraw` as `nextDraw`; `NextDraw` calls the service;
   * `UtilTrait::nextRound` as `finishDrawing` (renamed, declared: the name `nextRound` is taken by the next item); its 15 calls in `stNextDraw` follow;
   * `stNextRound` as `nextRound`; `NextRound` calls the service.
§2.1's protocol: the move commit contains nothing else. The allowed residual is `$this->` → `$this->game->` for `Game`'s members, `$this->` kept for calls between moved methods, and the renames. Check it with a reverse map by script (map back, normalise whitespace, every moved line equal to its original at `4232d16`); report the residual.
   * No `declare(strict_types=1)` in `Drawing.php`, for the reason recorded for `Setup.php` (moved code passes database strings to typed framework methods). List those calls in the entry.
   * The property: `public Rules\Drawing $drawingRules`, built last in `Game`'s constructor. Check `_ide_helper.php` for a member that clashes; if one does, stop and report.
3. Commit (a2), `struct:` `Model\Cards`, thin (as `Model\Players`: an accessor only for what moved code needs). Strict types; check every call it makes against the callee's declared types.
   * `spread()`: `getAllDatas`' Spread query (`:118`), the same SQL, so the same keys, order and value types. `getAllDatas` and `confirmAssets`' `$new_spread` query (the same SQL) call it.
   * `discard()`: `getAllDatas`' discard query (`:119`), the same SQL (`getCollectionFromDB(…, true)`, card id → type arg), so the same order a page load gives today. `getAllDatas` calls it. Decision 6 gives it its other readers.
   * `checkSpread()`, moved verbatim from `UtilTrait.php:659`; `confirmAssets`' two calls and `Setup.php:681`, `:685` follow. If a moved line passes a value against a declared type under strict types, stop and report. `misc/tests/starting_spread.php` changes only so that its fake `Game` answers `cardsModel` with the real model; it still passes 12/12.
   * `Game` builds it as `public Model\Cards $cardsModel`, after `playersModel` and before the services (the same clash check). Record the order: models, then services.
   * Reverse-map `checkSpread`, and compare the two queries' SQL with `getAllDatas`' by script.
4. Commit (b), `struct:` the merged draw notification, with post-state (P5.3's row; §4.1). `confirmAssets` sends one `notify->all('confirmAssets', '${opponent_log_msg}', …)` in place of `confirmOpponentAssets` and `confirmYourAssets`:
   * The public args are today's `confirmOpponentAssets` args, unchanged, plus `asset_discard_top_card` (`getCardOnTop('discard')`, after the refill and any 4-of-a-kind replacement).
   * `'_private' => [$player_id => new NotificationMessage('${player_log_msg}', [...])]`, whose args are today's `confirmYourAssets` args, unchanged, plus `hand_assets` (the drawer's hand after the draw, `getHandAssets`) and `asset_discard_top_card`. Every key the drawer's body reads is in the private args, so the body doesn't depend on whether the server also gives the private recipient the public args.
   * `'_merge_private' => true`, so the private args arrive in `args`, under the names the drawer's body reads today. Not `alwaysMergePrivate()`: this is the game's first `_private`, and the flag keeps it local. Each args array keeps its own `i18n` (the public `['opponent_log_msg']`, the private `['player_log_msg']`) and `preserve` as today.
   * What the new post-state is for: the client reads none of `hand_assets` and `asset_discard_top_card` in this gate; gate 2's handler writes them (decision 11). `new_spread` and `hand_count` are already post-state.
   * The `deck_reshuffle` flag, the transitions and everything else in `confirmAssets` stay as they are.
5. Commit (b), the client half, in the same commit. In `Game.js`' `setupNotifications`, the two registrations and the `confirmOpponentAssets` ignore check (`:6611–6613`) become one: `registerNotification('confirmAssets', (notif, release) => this.notif_confirmAssets(notif, release), 'release')`. A new `notif_confirmAssets(notif, release)` returns `this.notif_confirmYourAssets(notif, release)` when `notif.args.player_id == this.bga.players.getCurrentPlayerId()` (today's ignore check's own condition) and `this.notif_confirmOpponentAssets(notif, release)` otherwise. The two bodies don't change. The registration count drops by one; the ignore checks by one.
   * Show by a key list that every `notif.args` key each body reads is present in its args (decision 4), with the same value as today.
6. Commit (d1), `fix:` the discard pile instead of the `asset_discard` mirror (B1's last write; `TODO.md:125`).
   * Today: four paths change the discard pile without the global: `confirmAssets`' 4-of-a-kind replacement (`:322–324`), the deck's auto-reshuffle (`deckAutoReshuffle` only sets a flag), setup (never initialises it, and gate 1 of P5.2 added a discard there), and the Rerack token (`actConfirmRerack` moves two cards out of the discard, `:4088`). 19 payloads send the global as `asset_discard`, and `getAllDatas` re-syncs it on every page load.
   * A worse case, by reading [inferred]: when a Portaledge refill takes the discard's top card, `drawFromPortaledge` (`:637–643`) calls `playCard` on the first id in the global that isn't being refilled. If the global is stale (a card the Rerack token took into a hand, or one the reshuffle put back into the deck and someone drew), that card leaves the hand or the deck for the discard, and the server's `resource_tracker` no longer matches. It needs no page load since the drift.
   * The fix: every read of the global (the 19 payloads and `drawFromPortaledge`) becomes `$this->cardsModel->discard()` (`$this->game->cardsModel->discard()` where the code is in a service); every `updateAssetDiscard` call (6 in `Game.php`, 4 in `UtilTrait.php`, 3 of them in debug functions) and the function go; `getAllDatas` stops writing the global (B1 done; drop its comment). The global stays in the database, unused, as `player_order` does.
   * What changes for players: after a drift, clients receive the real discard pile, which is what they get after an F5 today, and the refill's `playCard` takes a card that is in the discard. With no drift, nothing changes.
   * Show by a script count, base → end: reads of the global 20 → 0, `updateAssetDiscard` 11 → 0 (10 calls and the definition), writes 1 → 0.
7. Commit (d2), `fix:` B8 (§5.4). The Rerack bookkeeping at the top of `confirmAssets` (removing the player from `rerack_1` and turning `x_cards` 1 into 3) runs only when `$simul_climb` is false. Why now: with D7's check (decision 8), a player who must draw 1 in the Rerack and uses Simul Climb in `drawAssets` would otherwise be refused their own draw (the client keeps "draw 1" while the server's `x_cards` became 3). §8.4's B8 row moves from P5.9 to P5.3.
8. Commit (d3), `fix:` the draw's input (D7, B3). `confirmAssets` refuses a draw, before any read of the cards' data and before any write (B8's bookkeeping included), with `throw new \Bga\GameFramework\SystemException("Bad value for: <name>")` as the other validations do, when:
   * `$simul_climb` is false and the current state isn't `drawAssets`;
   * `$deck_assets + count($spread_assets)` isn't `argDrawAssets()`'s `x_cards` (or 3 with `$simul_climb`);
   * `argDrawAssets()`'s `spread_draw` is true and `$deck_assets` isn't 0;
   * the Spread ids repeat, or one isn't in `the_spread`;
   * `$spread_slots` doesn't have one slot per Spread id, each equal to that card's `card_location_arg`;
   * `$simul_climb` is true and the player holds no Simul Climb (type 7, `getHandSummitBetaTokens`).
Compare with the types the values really have (after the P1.6 `strval` mapping at the top of the method). Read the client's two senders (`onConfirmAssets` and `onConfirmSummitBetaSimulClimbAssets` in `Game.js`) and show that every draw they can send passes. Stop and report if one can't.
9. The harness, `misc/tests/drawing.php` (PHP, run with `php`; its own `tool:` commit after the fixes), on `starting_spread.php`'s pattern (a fake Deck with ordered locations; a fake `Game` limited to the real file's method set; the real `UtilTrait` methods it needs; the real `Model\Cards` and `Rules\Drawing`). At least:
   * H1: valid draws pass: deck only, Spread only, mixed, a Rack Up count (8), `spread_draw` (1 from the Spread), Simul Climb (3, from a state other than `drawAssets`);
   * H2: each refusal in decision 8, before any write (the Deck's moves and the globals unchanged);
   * H3: B8: in `drawAssets` with `x_cards` 1 and the player in `rerack_1`, Simul Climb leaves both as they were; the player's draw of 1 then passes and runs the bookkeeping;
   * H4: the 4-of-a-kind loop, unchanged by this gate: one pass and three passes, the last removed card on top of the discard;
   * H5: `drawFromPortaledge`, when the discard's top card goes to the Portaledge, puts a card that is in the discard on top, never one from a hand or the deck (the case decision 6 describes);
   * H6: `discard()` equals the discard location after a 4-of-a-kind replacement, a Rerack token take and an auto-reshuffle.
Mutants (each must turn at least one case red; don't commit them): drop each check of decision 8 in turn; B8's guard removed; `drawFromPortaledge` back on the global. Record every summary line and each mutant's red line.
10. Commit (t), `tool:` `debug_thinAssetDeck(int $left)`, Studio-only and guarded as the other debug functions (not after `gameEnd`): moves every card of `asset_deck` except the top `$left` to the discard pile, so the next draw of more than `$left` cards triggers the auto-reshuffle. Why: nothing else can force a reshuffle (`debug_stackAssetDeck` only stacks the top), and only `confirmAssets` draws from the deck. Say in the entry whether it reloads (it changes no displayed element besides the discard's top card; decide by reading what a page shows of the discard).
11. Gate 2's decisions, to record now (mine, 2026-12-15). Record them in the `DECISIONS.md` entry with their reasons as given here, and in `MIGRATION_PLAN.md` and `TODO.md` where noted. Don't implement any of them.
   * G2-1, gate 2's shape: (c) and the client fixes, under the lighter process, plus a browser harness with mutants for the JS state class; one session (a second only if the context runs out); one playtest. First, §4.3.1's P5.3 row in its own `struct:` commit (the three `new Promise(async …)` executors, awaited directly; the draw handler to the promise form).
   * G2-2, `ClientModel` (`modules/js/model/ClientModel.js`, class `ClientModel`, built in `Game`'s constructor, filled by `load(gamedatas)` from `setup`, so an undo reloads it). The rule: a field enters the model only when every write to it goes through the model. In P5.3 it holds the Spread (only setup and the draw change it) and the hand counts (every write already goes through `utils.handCount`, which writes the model too). The hand and the discard top stay on `gamedatas` (their writers are in five or more other slices); the draw handler writes them there from the post-state. No `Number(innerHTML)` read switches to the model now: they're all in P5.6 and P5.8 code. `faSnapshot()` gets its deferred model summary (§4.4) and `faCheck()` compares the model's Spread and hand counts with the snapshot. Why the rule: a model field with writers outside it goes stale between draws. Record it in the shared shape, next to the client naming.
   * G2-3, D8 counters: not in P5.3. P5.6 and P5.8 code reads the hand counter's text. The hand counter becomes a counter in the slice that removes the last of those reads (P5.8). Record it under the shared shape's "Counters (D8)".
   * G2-4, the components: `Spread` (`components/Spread.js`: setup's deck, discard and Spread placement, one `refill` for the two copies in the draw handlers, which differ only by a repeated `gamedatas.spread` line and whitespace (show it by diff, as `buildAssetBoard` was shown), and `deckReshuffle`) and `Hand` (`components/Hand.js`: setup's hand block, and `resizeHand`, with `Utils.resizeHand` delegating as `Utils` delegates to `core/Animations.js`). The notification class `notifications/Drawing.js` (`DrawingNotifications.confirmAssets`). No other deduplication.
   * G2-5, the JS state class `DrawAssets`: the three `drawAssets` cases, `onSelectAsset` and `onConfirmAssets`; Confirm and Undo Climbing Card through `statusBar` in its enter. Its leave removes what its enter placed (the +/− buttons, `#draw_num`, the selection, the deck's classes): design rule 2, declared in the `struct:` commit as in P5.2, since no real flow reaches it [inferred]: a token click clears the draw first (`resetStateOnSummitBeta`), and an undo re-runs `setup`. The dead `checkAction('drawAsset', true)` block in `setup` goes (`TODO.md:77`). What Simul Climb shares with it (`asset_handlers`, the DOM conventions) stays on the game for P5.9. Its harness, `misc/tests/drawassets.html`, on `characterselection.html`'s pattern, includes the full path select → Confirm → the notification → the leave (the C12 lesson), re-entry, a spectator, `spread_draw` and the Undo button, with mutants.
   * G2-6, T5 and the forest Spread refill: measured first, with console probes the gate-2 session writes (the hand cards' z-index after a draw against after F5; where `moveToNewParent`'s `adjust === 1` sends a card against its slot, on each board). A fix only with a shown cause; otherwise I defer it.
   * G2-7, gate 2's playtest: 4 players and a spectator on the forest board (the draw animations in each tab, both probes); 2 players on the desert board (`actDebugReenter` in `drawAssets` with and without a selection open, F5 with a selection open, a climbing card's Spread draw with Undo Climbing Card, Simul Climb in `drawAssets`, the refill probe).
   * The naming: `this.drawingRules` and `this.cardsModel` on the server (decisions 2–3); on the client `this.model`, `this.spread`, `this.hand`, `this.drawingNotifications`.
12. Rules check (§5): pp. 5 and 11 against the Drawing service. The Rack Up's counts (5, 5, 6, 7, 8 by seat) and the refill after each player's draw; the Rerack: climbers draw 3, a failed climb or a passed Climbing Card draws 1, a bailed player draws nothing (R-2, regression check), resters go to the Portaledge; 4 of a kind on the Spread (R-6's during-play path); the first player passed counterclockwise. Q-R6, recorded as decided (mine, 2026-12-15): the code agrees with R-6's answer (the card removed last ends on top). Its loop re-inserts `$last_drawn_asset` on every pass, which reorders only the cards below the top after three or more passes; nothing reads the discard by pile order. No rules question, no fix. New `RULES_CHECK.md` items from R-32, deviations and silent areas only, status OPEN, each with your view. If nothing disagrees, write "no rules finding" with the pages checked.

Static checks

* Commits: a script check that each commit changes exactly its files, and that the commits equal the reviewed diffs (`cmp`).
* PHP: `php -l` on every changed and new file at each commit; `php misc/tests/technique_matching.php modules/php/Game.php` and `php misc/tests/starting_spread.php` at the end.
* The moves (a1)–(a2): the reverse maps with their residuals; the SQL comparison (decision 3).
* "Static checks for any step that deletes code" (`PROCEDURES.md`): the tokenizer's method sets of `Game.php` and `UtilTrait.php` against the base lose exactly the moved and removed methods (`actConfirmAssets`, `stNextDraw`, `stNextRound`; `nextRound`, `checkSpread`, `updateAssetDiscard`) and gain only `debug_thinAssetDeck`; `Drawing` and `Cards` hold exactly what was moved or added; every `$this->game->X()` in `modules/php/Rules/`, `Model/`, `States/` and `States/Traits/` resolves to a public method of `Game.php`, its trait or `Table`; every `$this->game->prop` is public. No code (PHP or `misc/tests/`) still calls a moved or removed method.
* The client: `node --check` on a `.mjs` copy of `Game.js` at (b); `registerNotification(` 66 → 65 and `setIgnoreNotificationCheck(` 15 → 14, on code only; decision 5's key lists.
* Types: in `Cards.php` (strict), each call against its callee's declared types. In `Drawing.php`, the calls to typed framework methods that pass strings today.
* The harness: all cases pass at its commit; each mutant turns its cases red. I re-run it, and my runs are the reference.
* T29: no fixed-length assumption on a player id in `Drawing.php` or `Cards.php`.
* The production path: by reading, nothing new runs outside the draw, the two game states 11 and 12, the payloads that read the discard, `drawFromPortaledge` and `getAllDatas`, apart from the delegations.

The playtest (one list)
Apply "Playtest lists" as it stands. Read each flow's code path before prescribing it, simulate every setup against the code (`debug_*` in `UtilTrait.php`, card data in `material.inc.php`: Asset types from `:15`; Crack 1–7, Slab 8–14, Face 15–21, Gear 22–37; Summit Beta tokens ~`:883`), and check it against `RULES.md`. Fresh tables only. Real time. Tabs only. Before the list goes out, write a coverage table in the work folder mapping each item below to its step.

* Deploy (G1), from the repo: the new `modules/php/Rules/Drawing.php` and `modules/php/Model/Cards.php`; `modules/php/Game.php`, `UtilTrait.php`, `Rules/Setup.php`, `States/NextDraw.php`, `States/NextRound.php`, `States/Traits/AnyTimeSummitBetaActions.php`, and `modules/js/Game.js`. Nothing to delete.
* Table A: 5 players and a spectator (the forest board).
   * The Rack Up: each seat draws its count (5, 5, 6, 7, 8), from the deck and the Spread mixed, and the Spread refills after each draw. Watch the drawer's tab for one draw and the spectator's for another.
   * The logs: in the drawer's tab the drawn deck cards are named; in another player's tab and in the spectator's the deck part reads as a count. Say exactly what to compare.
   * A 4 of a kind during play, forced with `debug_stackAssetDeck` before a draw, with three passes if the Spread allows it: the removed cards go to the discard, the last on top, in every tab after F5.
   * Up to the end of round 1's Rerack: nothing out of the ordinary until someone is asked to act.
* Table B: 2 players (the desert board).
   * Rerack after a failed climb (draws 1), forced with `debug_forceDie`; a rest; a bail (Q-R2: the bailed player draws nothing). Give every phase's instructions, the Rerack included.
   * B8: the player who must draw 1 holds Simul Climb (`debug_giveSummitBeta`) and uses it in `drawAssets` (draws 3), then draws 1.
   * Simul Climb in `climbOrRest` too.
   * A deck reshuffle: `debug_thinAssetDeck` with a small number, then a draw of more cards: the reshuffle animation, then the draw; the discard's top card afterwards in both tabs, before and after F5.
   * D7 from the console, in the active player's tab in `drawAssets`: a `gameui.bga.actions.performAction('actConfirmAssets', …)` with a wrong count, and one with a card that isn't on the Spread. Expected: refused, nothing changes. Write down each message shown.
   * The end and the replay (F13): `debug_endGameSoon`, play to the end, then the replay from each seat to the end: the draws' log lines (named in the drawer's own replay, a count in the other's) and no error. No refused debug call on this table (`BGA_PITFALLS.md`, "Replays").
* Expected on every table: no visible change but the fixes; no `[FA notif error]`, no `[FA notif backstop]`, no D6 message; only the known `[FA animation fallback]` and `[FA hideable]` lines; no new console error; no red banner. The forest board's Spread refill landing left of its slot is known (`TODO.md:115`) and not a finding. Hidden tabs don't animate: name the tab to watch for everything visual.
* For every console command, say exactly what to write down, or "nothing to write down: it is in the saved console". Debug arguments go without quotes.

Send the list with the diffs, the commit messages, the static checks (the reverse maps' residuals, the method sets, the counts, decision 5's key lists) and the harness and mutant lines, and wait for my results. On any outcome outside your expectations, or an error, stop and report; I decide. If a table regresses, say so before theorising: deploying a prefix of the commits separates them.
Commits and docs
After my results pass:

* `MIGRATION_PLAN.md`:
   * P5.3's row: the gates (decision 1), gate 1 done with the commits, a one-line status;
   * B1's row done (decision 6); B8's row and §8.4's B8 row (decision 7); §8.4's Q-R2 and Q-R6 rows (decision 12);
   * §3.1's rows for `Model\Cards` and `Rules\Drawing` as built;
   * the shared shape: G2-2's rule and G2-3's counter line.
* `DECISIONS.md`: one entry, "P5.3: gates; the Drawing service and the Cards model; the merged draw notification; the discard pile instead of the mirror; B8 and D7; gate 2's decisions (2026-12-15)", recording decisions 1–12 and G2-1 to G2-7 with their reasons, and anything I decide during the gate.
* `BGA_PITFALLS.md`: fact (p), with its quote from `p5-3-probe.txt`, and what the playtest shows of a `_private` notification (the drawer's log and args, the replay).
* `RULES_CHECK.md`: R-2 and R-6 notes; the new items, if any.
* `TODO.md`: the mirror item done, with the commit, naming the Rerack token's path and the refill's `playCard`; B8; T5, the forest refill and the `checkAction('drawAsset', true)` item: owner P5.3 gate 2; new findings only besides.
* `CLAUDE.md`: the "Now:" line; file-table rows for `Rules/Drawing.php`, `Model/Cards.php` and the harness.
* `progress.md`: the entry, in the format of "Docs and the progress log", including the reverse maps' residuals, the counts, the harness and mutant lines, the coverage with any gaps, and the rules check.

Show me the commit messages and the docs diff together. On my approval:

* the code commits in the order (a1), (a2), (b), (d1), (d2), (d3), then the `tool:` commits (t) and the harness, each staged by explicit path from its reviewed diff;
* then the `docs:` commit (including `misc/prompts/p5-3-gate-1.md`);
* then the push.

Model and effort: Opus 5.5, High; record them in the entry.
Finally, make sure `misc/docs/progress.md` holds this session's entry at the top, so the next session can pick up from it.
