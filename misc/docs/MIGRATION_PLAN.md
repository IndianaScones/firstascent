# Migration plan: legacy framework → current BGA framework

**Status:** approved by Jonathan on 2026-10-21; decisions D1–D14 are recorded in `DECISIONS.md`. Drafted and revised in a review-only session on 2026-10-15.

**Baseline:** commit `b0da67e` on `main`, plus Jonathan's uncommitted testing overrides in `firstascent.game.php` (read for §6, not touched).

## How to read this document

- **Code citations:** `file:function ~line`, at the baseline. Short file names:

  | Short name | File |
  |---|---|
  | php | `firstascent.game.php` |
  | utils.php | `modules/utils.php` (tracked in git as `modules/Utils.php`) |
  | js | `firstascent.js` |
  | utils.js | `modules/utils.js` |
  | states | `states.inc.php` |
  | action.php | `firstascent.action.php` |
  | tpl | `firstascent_firstascent.tpl` |
  | view.php | `firstascent.view.php` |

  The table gives the names at the baseline. From P1.2 on, `php` means `modules/php/Game.php` and `utils.php` means `modules/php/UtilTrait.php`: the same two files, moved in P1.2. Citations written before P1.2 keep their prefix and point to the same code; their line numbers are not refreshed.

  Line numbers in js have shifted by about 16 lines since `FREEZE_INVESTIGATION.md` was written, so they differ from that document's.
- **Doc citations:** `[short name:line]`. All paths are under `misc/docs/bga/`:

  | Short name | File |
  |---|---|
  | Game.php doc | `current/game-files/Main game logic_ Game.php - Board Game Arena.md` |
  | States doc | `current/game-files/State classes_ State directory - Board Game Arena.md` |
  | Game.js doc | `current/game-files/Game interface logic_ Game.js - Board Game Arena.md` |
  | Material doc | `current/game-files/Game material description_ material.inc.php - Board Game Arena.md` |
  | dbmodel doc | `current/game-files/Game_database_model__dbmodel_sql.md` |
  | CSS doc | `current/game-files/Game interface stylesheet_ yourgamename.css - Board Game Arena.md` |
  | Options doc | `current/game-files/Options and preferences_ gameoptions.json, gamepreferences.json - Board Game Arena.md` |
  | Debugging doc | `current/studio/Practical debugging - Board Game Arena.md` |
  | Tools doc | `current/studio/Tools and tips of BGA Studio - Board Game Arena.md` |
  | Troubleshooting doc | `current/studio/Troubleshooting - Board Game Arena.md` |
  | Studio logs doc | `current/studio/Studio logs - Board Game Arena.md` |
  | Replay doc | `current/guides/Game replay - Board Game Arena.md` |
  | UX guidelines | `current/bga_ux_guidelines.md` |
  | `<Name>` doc | `current/components/<Name> - Board Game Arena.md` (BgaAnimations, BgaCards, ItemManager, …) |
  | legacy tpl / action / states doc | `legacy/game-files/…` (view and template; action.php; states.inc.php) |

  `_ide_helper.php` (the framework's IDE stub at the repo root) is cited only as supporting evidence, never as the sole source.
- **Markers:**
  - **[inferred]**: my reasoning, not read in the docs or the code.
  - **[unverified]**: framework behavior the docs don't settle. Each one has a **Check:**, a cheap Studio test attached to the first step that depends on it. §1.7 lists them all.
- **IDs:** steps P0.1–P8 (§2). TODO items T1–T32 and freeze scenarios F1–F13 (§8.1). Server findings B1–B8 and rules items Q-R1–Q-R8 (§5.4; the rules items are `R-1`–`R-8` in `RULES_CHECK.md`). UX items UX-n (`UX_CHANGES.md`). Decisions D1–D14 and questions Q-… (§13).

---

## Summary

### Approach
1. **Server first, client second.** The legacy client talks to the server only through action URLs and notifications, so it keeps working while the server moves. Autowired actions are the only server change that touches the client, and only at its call sites.
2. **Two atomic switches, both made mechanical.** `firstascent.game.php` → `modules/php/Game.php` (P1.2), and `firstascent.js` + `modules/utils.js` → `modules/js/Game.js` (P3.5). The docs don't let either pair coexist as entry points. Everything else is allowed to mix, so it migrates incrementally:
   - `states.inc.php` alongside State classes;
   - `action.php` alongside autowired actions;
   - manual notification subscriptions alongside promise-based ones;
   - very probably the `.tpl` alongside the new `Game.js`.
3. **Prepare the client switch inside the legacy files.** The legacy client already has `this.bga` [Game.js doc:16, :25], so framework calls can move to the current API and be playtested before the switch. The switch itself is then a syntax change.
4. **Port the server structurally, not as a rewrite.** Each state and each rules domain is checked against `RULES.md` as it is ported. Discrepancies become questions, never silent fixes (§5).
5. **Put the freeze principles in place right after the client switch (P4),** before any restructuring, so every later step inherits them:
   - an animation helper that always settles;
   - a notification wrapper that never strands the queue;
   - the dev snapshot with its registry of unresolved animation waits.
6. **Then restructure domain by domain (P5 "slices").** Each slice extracts a server service, moves its payloads to authoritative state, builds the client component and JS state classes, and fixes that domain's `TODO.md` bugs in separate commits.
7. **Studio stays fully playable at every step boundary,** and each step says what to playtest. Jonathan's playtest gates every commit.

### Phase sequence

| Phase | Goal | Steps | Sessions (approx.) | Studio after each step |
|---|---|---|---|---|
| P0 | Decisions, the final legacy fix batch, tags and phase switch | 3 | 2–4 | Legacy; P0.2 adds the final fixes and a Production release |
| P1 | Server on the current framework: debug functions, `Game.php`, globals, current APIs, autowired actions | 10 | 10–12 | Playable |
| P2 | Server State classes (thin); `states.inc.php` removed | 5 (ids P2.1–P2.7) | 7–9 [estimate] | Playable |
| P3 | Client: prepare the legacy files, then switch to an ES-module `Game.js` | 3 (ids P3.1–P3.5) | 4–6 [estimate] | Playable |
| P4 | Client infrastructure (animations, notifications, dev tools); every handler behind the wrapper | 3 (ids P4.1–P4.6) | 4–6 [estimate] | Playable |
| P5 | 13 domain slices: server service, payloads, client component, JS states, TODO fixes | 13 slices, 2 gates each | 33–34 [estimate] (per slice in §2.3) | Playable |
| P6 | Layout built in JS; `.tpl` and `.view.php` removed | 2 | 2–3 | Playable |
| P7 | Cleanup, full regression, release preparation | 4 | 4–5 [estimate] | Release candidate |
| P8 | Post-migration UX and components (D8, D10): the decided `UX_CHANGES.md` items, ItemManager, BgaAnimations, BgaCards, BgaDice, BgaScoreSheet, the last-turn banner | planned in its own session after P7 | not yet sized | Playable |
| **Total, P0–P7** | | | **about 66–79 [estimate]** | |

A session is one Claude Code session. Jonathan's playtests and reviews come on top of it and set the real pace, so the plan gives no dates. The total doesn't include P8. Resubmission to BGA comes after P8 (D14).

**How the estimates were counted** [estimate]: since the lighter step process (`DECISIONS.md`, 2026-12-02), a step is one session, or two where it is large or its context may run out (P3.1–P3.3 2–3, P3.4 1, P3.5 1–2; P4.1 1, P4.2–P4.3 1–2, P4.4–P4.6 2–3; P7 one per step, plus one if P7.3 needs it); a P5 slice is two gates, one session each, plus one for P5.4, P5.6, P5.9, P5.10 and P5.11 and two for P5.8 (P5.6's estimate went from four sessions to three on 2026-12-24), with P5.1 left at 2–3; P2 keeps P2.1–P2.3's actual 2, 2 and 1 sessions, plus 1–2 for each merged step; P0, P1 and P6 are unchanged. **Old figures:** P2 7–9, P3 5–7, P4 6–8, P5 44–52 (P5.1 2–3, P5.2 3, P5.3 3–4, P5.4 4–5, P5.5 3, P5.6 5–6, P5.7 3–4, P5.8 5–6, P5.9 3–4, P5.10 4–5, P5.11 4, P5.12 3, P5.13 2), P7 4–6, total about 80–100.

### Coexistence in brief
- **Can coexist, documented:**
  - State classes with `states.inc.php` [States doc:621–643];
  - `action.php` with autowired actions [Game.php doc:799];
  - manual and promise-based notification handlers [Game.js doc:1037].
- **Can coexist, probably:** the `.tpl` with the new `Game.js`. The current docs show `.tpl` templates used alongside `Game.js` without stating that the two coexist; checked in P3.5.
- **Cannot coexist, one entry point each:**
  - the server main class: root `firstascent.game.php` or `modules/php/Game.php` [Game.php doc:11];
  - the client entry: root `firstascent.js` or `modules/js/Game.js` [Game.js doc:11].
- **Consequences:**
  - State classes and autoloaded server classes need the new `Game.php` first [Game.php doc:2109; States doc:24–29], so P1.2 gates P2 and everything after it.
  - The legacy client can already use the current API through `this.bga`, which is what makes P3 mechanical.

### Decisions (decided 2026-10-21)
Jonathan decided D1–D14. The full text and reasons are in `DECISIONS.md` ("Migration plan decisions (D1–D14)"); §13 lists them with pointers. The rules questions Q-R1 to Q-R8 are answered in `RULES_CHECK.md`.
- **D1** The approach and phase order above.
- **D2** Branching: `main` plus tags. A hotfix branch is made from `legacy-final` only if a legacy hotfix is ever needed (§10).
- **D3** claude-code-bga is not installed; its applicable pitfalls are in `BGA_PITFALLS.md`; the deploy-and-test trial isn't run for now (§9).
- **D4** Testing overrides: the Studio-only debug functions replace them (§6), including `debug_endGameSoon` and `debug_giveSummitBeta`. The setup-overrides file is dropped unless P1.1 finds a gap. The overrides are set aside at the start of P0.2.
- **D5** No-transition flows (Simul Climb, trade, Rerack, Energy Drink, Bomber Anchor) end with a server self-transition where the re-entry inventory in §4.1.1 says it is safe, and with an args-refresh notification elsewhere.
- **D6** When a notification handler fails, the player sees a short non-blocking message, besides the console log and the re-render (§4.3). This is for now: revisit it after the P4.2 playtest if it proves noisy.
- **D7** Client-sent player ids are fixed in P1.6–P1.9; every other `act*` input is validated in the slice that owns it (§5.4, B3).
- **D8** §7's components are adopted: PlayerCounter/TableCounter during the migration (Zone isn't adopted: P5.5, 2026-12-22); ItemManager, BgaAnimations, BgaCards, BgaDice, BgaScoreSheet and the last-turn banner in P8.
- **D9** The replay check (F13) is folded into P1. The SQL strict-mode fix (T23) was folded in too, then dropped on 2026-10-30 (Jonathan's judgement, not a verified fact).
- **D10** The UX change register `UX_CHANGES.md`. The migration is parity only; decided UX items are implemented in P8 (§12).
- **D11** The rules-check record `RULES_CHECK.md` (§5).
- **D12** No formal cut-over for private-alpha tables; releases only when no table is running (§2.4).
- **D13** Local tooling: Python's built-in server for harnesses; a PHP CLI for linting, installed in P0.2.
- **D14** Resubmit to BGA after the full plan, including P8 (§13).

---

## 1. Coexistence of legacy and current-framework pieces

### 1.1 `states.inc.php` vs State classes: can coexist
- **Docs:**
  - The State classes page has a section "Migrating for states written in states.inc.php and Game.php" [States doc:621–643]. It ends with "If all your classes are migrated to State classes, you can remove the states.inc.php file" [:643], so a mix is the documented path.
  - The legacy page marks `states.inc.php` deprecated "if you use State classes" [legacy states doc:5].
- **Prerequisite: the new `Game.php`.**
  - A State class lives in `namespace Bga\Games\<MyGameName>\States` and type-hints `Bga\Games\<MyGameName>\Game` [States doc:24–29].
  - PSR-4 autoloading of `modules/php` classes "doesn't work for the legacy way" [Game.php doc:2109].
  - So State classes start after P1.2.
- **What maps where** [States doc:625–630]:
  - `getArgs` replaces `argX`;
  - `onEnteringState` replaces `stX`;
  - `#[PossibleAction]` methods replace `possibleactions`;
  - `zombie()` replaces `zombieTurn`;
  - `Game` methods stay reachable as `$this->game->…`.
- **State names.**
  - A State class's name defaults to its class name, "including capitalization" [States doc:77].
  - The client switches on the legacy names, for example `'climbOrRest'` in `js:onEnteringState ~1841`.
  - So every State class passes `name: '<legacy name>'` until the client has JS state classes (P5).
- **[unverified]**
  - Transitions between a `states.inc.php` state and a State class, in both directions. **P2.1 (2026-12-02):** state 1 → class state 2 (the launch) and class state 3 → array state 10 work on Studio. Array → class for an ordinary state was not shown: left to P2.2. **P2.2 (2026-12-02):** array → class works for ordinary states (22 → 10, 44 → 11), and class → array (10 → 25, 11 → 20, 12 → 20, and 10 → 21 by an undo's restore) (smoke, table 1019904). **P2.4–P2.5 (2026-12-04):** with every active-player state a class, the Climb Phase's sub-states ran class → class in both directions (60 → 21, 60 → 27, 21 → 23, 23 → 31, 31 → 32, 32 → 31, 32 → 25, 20 → 23, 23 → 22, 22 → 21, 21 → 24, 24 → 26, 26 → 24, 24 → 25, 21 → 29, 21 → 30, 21 → 28, 30 → 25, 28 → 25) and class 25 → array 40 (table 1011784).
  - `nextState('transitionName')` inside a State class that declares `transitions:`. The docs describe `transitions` [States doc:44, 211–238]; claude-code-bga says transition names "die" (§9.4). **P2.1 (2026-12-02):** they work: `nextState('confirmCharacter')` and `nextState('nextSelection')` inside the delegated `Game` bodies moved 2 → 3 → 2, and the `'zombiePass'` returned by `CharacterSelection::zombie()` moved 2 → 3. §9.4 has no such item; only this line cites it. **P2.2 (2026-12-02):** they also work inside a class GAME state's `onEnteringState`, where the transition takes effect at once: `stNextDraw`'s `state()` read right after `nextRound()` saw the new state (one transition at the Rack Up's end and at the round ends, tables 1019904 and 1013314), class 11 → class 12 → array 20 ran nested, and state 11's self-transition `'nextDraw'` worked (table 1013314). **P2.3 (2026-12-03):** also `stNextClimb`'s `changeActivePlayer` followed by `nextState('climbOrRest')` or `'followPhase'` inside class 25's `onEnteringState` (one transition each time, to class 20 and to array 40, at every turn of three fresh tables and of one whole game), and the transition names inside the delegated bodies of classes 20, 50 and 60 (`nextClimb`, `riskSummitBeta`, `crimperClimbingCards`, `selectOpponent`, `drawClimbingCard`, `addTokenToPitch`, `climbingCard`). **P2.4–P2.5 (2026-12-04):** also the transition names inside the delegated bodies of the nine new active classes (`discardAssets`, `selectOpponent`, `selectPortaledge`, `portaledgeAll`, `stealFromAssetBoard`, `addAssetToAssetBoard`, `chooseSummitBetaToken`, `chooseTechniqueToken`, `techniqueOpponent`, `nextClimb`), and inside the game classes' `onEnteringState`: class 32's `changeActivePlayer` and `nextState` took effect at once, twice in a row (32 → 31, then 32 → 25), and class 26's likewise (26 → 24 twice) (table 1011784).
  - **P2.6–P2.7 (2026-12-05), shown:** with `states.inc.php` deleted, the framework supplies states 1 (`gameSetup`) and 99 (`gameEnd`); `setupNewGame` returning `CharacterSelection::class` started the game there with the active player set in setup (v7, table 1014935); state 99 is still named `gameEnd` (the F5 after the end shows the scorecard); a multiactive class state (42) works with `setPlayersMultiactive` called in the preceding game state 41 and no `onEnteringState`; and the framework calls its `zombie()`, which called `setPlayerNonMultiactive($playerId, 'grantPermanentAssets')` and returned nothing: 42 → 43 once (v8). The call at the framework's retry of a stuck zombie on another player's request (`Table::checkStuckedZombiePlayers`) is shown; the call at the moment of the quit is not.
  - How zombies are handled during the mix: `Game::zombieTurn` for array states, `State::zombie()` for classes. **P2.1 (2026-12-02):** as described: in class state 2 the framework called `CharacterSelection::zombie()`, not `zombieTurn`; in array state 10 `zombieTurn` still handled the zombie's draw. **P2.2 (2026-12-02):** the same for an ordinary class state: in class state 10, `DrawAssets::zombie()` passed a zombie's draw in the Rack Up and again in the Rerack (table 1019904), with `zombieTurn`'s `drawAssets` case removed. **P2.3 (2026-12-03):** a zombie in class 20 passed once (table 1016034); for 20, 50 and 60 the two paths give the same result, so it can't be told which ran (see U5). **P2.4–P2.5 (2026-12-04):** with `zombieTurn`'s `selectPortaledge` and `chooseTechniqueToken` cases removed, the two branched ports are separable and passed: `ChooseTechniqueToken::zombie()` handled a player who quit in class 31 as card 9's opponent (`'zombiePassOpponent'` → 32 → 25 → 20, once), and `SelectPortaledge::zombie()` passed a zombie's turn in class 24 under a "Portaledge for all" card (`'zombiePassAll'` → 26 → 24, the zombie never shown as asked) (table 1011784, R1.6 and R1.8). **P2.6–P2.7 (2026-12-05):** the mix is over: `zombieTurn` is deleted and every state is a class. `ChoosePermanentAssets::zombie()` ran (v8, table 1014935), through the framework's stuck-zombie retry; the quit moment is not shown. With `zombieTurn` gone, Z's passes in v8 (the Rerack draw in class 10, the climb or rest in class 20) can only have been `DrawAssets::zombie()` and `ClimbOrRest::zombie()`, which settles P2.3's "can't tell which ran" for class 20. `'zombiePassClimb'`, and zombies in `resting`, 50 and 60, stay not shown.
  - A savepoint taken inside a class state's action, and a restore into a class state. **P2.3 (2026-12-03):** both work: `undoSavepoint()` in `confirmRequirements` run from class 20's `actConfirmRequirements` stored state 60 (the Crimper's choice), and `actUndoClimbingCard` from array state 21 restored it (the client reloaded and showed `crimperClimbingCards`, with both cards, and a card could be chosen again; table 1016034, A4). **P2.4–P2.5 (2026-12-04):** also a savepoint taken inside class 22's action: `undoSavepoint()` in `confirmRequirements`, run from `actConfirmAssetsForDiscard` after a Risk It's 2-card cost, stored state 21, and `actUndoClimbingCard` from class 24 restored class 21 (the same Climbing Card shown, no option selected, the cost still paid, the choice made again), and restores from classes 27 and 29 into class 60 (table 1011784, R1.8, R1.2, R2.3).
  - **Check (P2.1):** after converting `characterSelection` and `nextCharacterSelect`, play from character selection into `drawAssets` (still an array state). Zombify a player during `characterSelection` [Tools doc:63–65]. **Done (2026-12-02):** P2.1's smoke (table 1016873) and list v1 (table 1018993); also F5 and a debug function's state-name check in class state 2 (`progress.md`, the 2026-12-02 P2.1 entry).

### 1.2 `firstascent.action.php` vs autowired actions: can coexist
- **Docs:**
  - "if you also declare the function in the action.php, it will be used instead of the autowiring" [Game.php doc:799], so both mechanisms run side by side.
  - `action.php` is deprecated once actions are autowired [legacy action doc:5].
  - Autowired names start with `act` and match the state's possible actions [Game.php doc:783–785, 943–945]. Typed parameters use attributes [:810–922].
  - The client calls them with `this.bga.actions.performAction` [Game.js doc:838–907], which the legacy client also has [Game.js doc:16, :25].
- **Consequence: actions are converted group by group (P1.6–P1.9), while `states.inc.php` still exists.** Each conversion renames, in one step:
  - the `possibleactions` entry (`confirmX` → `actConfirmX`);
  - the `Game.php` method, whose typed parameters replace `action.php`'s string parsing;
  - the client's `checkAction` + `ajaxcall` call sites (26 in js).

  `action.php` is deleted once it is empty (P1.10).
- **Side effect:**
  - Autowiring runs `checkAction` itself [Game.php doc:924–941]. The explicit `self::checkAction` calls go, and so does the re-check in internal calls: `php:confirmBomberAnchor ~4805` calls `confirmAssetsForDiscard` and `confirmPortaledge`, which today re-check `possibleactions`.
  - No behavior changes, because every state that allows Bomber Anchor already lists both sub-actions (fix `1aaad2b`).
  - The underlying weakness (B3, §5.4) is unchanged.
- **[unverified]** `action.php` still dispatches when the main class is the namespaced `Game`. **Check (P1.2):** every action still works.
  - **Result (P1.2):** every action in the P1.2 sample worked (at least 7 of the 25 actions; a sample, not a full list) [S, Jonathan's report of 2026-11-01].

### 1.3 `firstascent.game.php` vs `modules/php/Game.php`: one main class only; switch atomically
- **Docs:**
  - `modules/php/Game.php` is the current form; a root `yourgamename.game.php` is the legacy form, without namespaces [Game.php doc:11].
  - Legacy action, arg and st methods "can still be there as fallback" in `Game.php` [Game.php doc:28]. So moving the file doesn't require converting states or actions first.
- **[unverified]** Which file the framework loads if both exist on Studio.
  - Avoid the question: P1.2 deletes the root file on Studio in the same deploy. VS Code's uploadOnSave never deletes remote files **[inferred from how the extension uploads]**, so this is a manual step.
  - **Check (P1.2):** a Studio-only `debug_frameworkCheck()` logs the running class name, which should be `Bga\Games\FirstAscent\Game`.
  - **Result (P1.2):** U1 was avoided as planned, not tested with both files present: the root file was deleted on Studio (Jonathan checked Studio's file list after the upload), so what the framework does when both exist is not shown. The namespaced class in `modules/php/Game.php` ran: 1b's log line was as expected, class `Bga\Games\FirstAscent\Game`, file `modules/php/Game.php` [S, Jonathan's report of 2026-11-01].
- **Still auto-included or still used:**
  - `material.inc.php` at the root: on Studio, the namespaced `Game` did not get it until its constructor required it explicitly (P1.2).
    - The docs don't settle it: Material doc:7 says a root file is loaded automatically, doc:11 says the constructor of the main game logic includes it, and doc:200 says a file under `modules/php` is not included automatically.
    - Studio: a table created with the namespaced `Game` and no explicit require failed at setup with `Undefined property: Bga\Games\FirstAscent\Game::$asset_cards`. With `require dirname(__DIR__, 2) . '/material.inc.php';` in the constructor (`Game.php:32`), every table in the playtest was created and read all seven material properties with no warning [S].
    - So who included the root file for the legacy main file is unknown, and the `Table` constructor is not ruled out. P1.2 requires the file explicitly (Jonathan's go-ahead of 2026-10-31).
  - `view.php` keeps calling public methods through `$this->game` [legacy tpl doc:246–259]. This is **[unverified]** with the namespaced class. **Check (P1.2):** the board renders: shared objectives, pitches and the face-down Headwall all come from `view.php`.
    - **Result (P1.2):** 1d (the board and everything on it) and 2a (the forest board) were as expected [S, Jonathan's report of 2026-11-01].
- **Namespacing pitfalls in this code** (fixed in P1.2):
  - Four nested named functions, `sortGear`, `sortFace`, `sortCrack` and `sortSlab` in `php:setupNewGame ~370–378`, were passed to `array_filter` as string callables. A string callable naming a nested function throws a `TypeError` under a namespace (a PHP 8.4 scratch test, [C]), so they became closures.
  - `dieLog`, a nested function in `php:confirmLuckyChalkbag ~4891`, is called directly, not as a string, and stays unchanged. The earlier text of this section listed it among the string callables; that was wrong. On Studio it resolved under the namespace: Lucky Chalkbag's use (1h) logged the line that `dieLog` builds [S, Jonathan's report of 2026-11-01].
  - `feException` (`php:zombieTurn ~6724`) and `\BgaSystemException` (`utils.php:isPlayerZombie ~924`) become the current exception classes [Game.php doc:1749–1781].
- **Consequence:** P1.2 is one behavior-preserving move: `git mv`, new headers, the pitfalls above, the explicit `require` of `material.inc.php`, and a manual Studio cleanup.

### 1.4 Dojo client vs `modules/js/Game.js` and JS State classes: one entry point only; the current API is usable from the legacy file
- **Docs:**
  - `modules/js/Game.js` is an ES-module class; a root `yourgamename.js` using `define`/`declare` is legacy [Game.js doc:11].
  - The new class does not extend gameui [:12], so `this.format_block`, `this.addActionButton` and so on don't exist on it. Their homes are the `this.bga.*` sub-components and `this.bga.gameui.*` [:14–25 and throughout].
- **The legacy file can use the current API now:**
  - It already has `this.bga` [Game.js doc:16 "or in this.bga for the legacy way"; :25]. P3.3–P3.4 move framework calls there and are playtested before the switch.
  - BGA libraries load in legacy files too, through `getLibUrl` in `define` [BgaAnimations doc:31–41]. `bga-autofit` already does (`js:18`).
- **JS State classes** use `this.bga.states.register` [Game.js doc:87–131]. `states` is missing from the list of sub-components available in the legacy file [:16], so it's **[unverified]** there. That doesn't matter: JS State classes come after the switch.
- **Several JS files without a build step:**
  - `export class …` and relative `import … from "./X.js"` [Game.js doc:2100–2106]. Libraries load with `importEsmLib` / `importDojoLibs` [:1783–1790].
  - Vanilla JavaScript is enough: no TypeScript, no bundler, no change to the SFTP deploy.
  - **[unverified]**
    - Imports from subfolders (`./components/X.js`).
    - BGA's terser minification across several modules [Game.js doc:202–206].
    - **Check:** P3.5 uses one subfolder import; P7.3 runs Studio's "test minified version".
    - **Result (P3.5, 2026-12-07):** the subfolder import works on Studio (`Game.js` imports `./core/Log.js`), and so do `importEsmLib` and `importDojoLibs` at a module's top level (U12). Minification stays for P7.3.
- **The global `gameui`.**
  - utils.js reads game fields and calls game methods through the global `gameui`, 334 times (333 in code and 1 in a comment, counted at `182bf69` in P3.1–P3.3): `gameui.gamedatas` ×141, `gameui.resources` ×32, `gameui.onSummitBetaRerack`, `gameui.onConfirmPitch`, … `firstascent.js` used it 50 times (`.bind(gameui)` ×33, `gameui.` ×17).
  - That works only because the legacy game object *is* gameui. After the switch, gameui will be the framework object, not our `Game` **[inferred]**. So P3.2 gives utils.js an explicit game reference first.
- **Log formatting.**
  - js overrides `format_string_recursive` (`js:format_string_recursive ~1791`) and hooks `dojo.string.substitute` through `dojo/aspect` (`js:constructor ~31`).
  - A class that doesn't extend gameui can't override gameui methods just by defining them **[inferred]**. The docs only mention `this.bga.gameui.format_string_recursive` [Game.js doc:483–487]; the supported hook is **[unverified]**.
  - **Check (P3.5):** log entries still show card names with tooltips and colored player names. Fallback: wrap `this.bga.gameui.format_string_recursive` in `setup`.
  - **Result (P3.5, 2026-12-07):** the class keeps its own `format_string_recursive`, and `core/Log.js` points `bga.gameui.format_string_recursive` at it from the constructor. The log and the title bar are formatted by it (card, pitch, Climbing Card, Summit Beta token and objective names with tooltips; coloured player names) in live play, after F5, in a spectator's tab and in finished-game replays (U13).
- **[unverified]** Which entry file loads if both exist. P3.5 deletes `firstascent.js` and `modules/utils.js` on Studio in the same deploy. **Check:** the console line printed by `Game.js`'s constructor.
  - **Note (2026-11-28):** the workspace is not the game server (§1.7, item 3), so the same console-line check now also bears on whether the deletion reached the game server. The line shows which entry file runs; it settles the deletion only if the old file would win when both exist (U10).
  - **Note (2026-12-01):** on Studio, a file deleted from the workspace leaves the game server once a later upload rebuilds the bundle (P1.10's probe C, `progress.md`, the 2026-12-01 P1.10 "done" entry); with no later upload, not known; for Production, not known.
  - **Result (P3.5, 2026-12-07):** with both old files deleted on Studio and a later upload, `modules/js/Game.js` ran on every page load (its console lines; U10). Which file wins when both exist was not tested.
- **Consequence:** P3 is four preparation steps inside the legacy files (each playtested) plus one mechanical switch.

### 1.5 `.tpl` / `.view.php` vs building the layout in JS: can coexist **[docs suggest; unverified]**
- **Current approach:** build the layout in `setup` into `this.bga.gameArea.getElement()` [Game.js doc:285–300]. The `.tpl`/`.view.php` pair is deprecated "if you generate the template from the JS file" [legacy tpl doc:7].
- **Evidence that the `.tpl` still works with `Game.js`:**
  - The current Game.js doc documents `this.bga.gameui.format_block` with "`jstpl_…` is defined in .tpl file" [Game.js doc:452–461].
  - The current ExpandableSection doc pairs a `.tpl` snippet with a `Game.js` that uses `importDojoLibs` [ExpandableSection doc:7–30].
  - Neither says so outright. **Check (P3.5):** the board, hand and player panels render.
  - **Result (P3.5, 2026-12-07):** they do: the `.tpl` and its `jstpl_` templates work with `Game.js` on a 2-player table and on a 4-player table (the forest board, the hands, the four panels; a spectator's tab too) (U11).
- **`view.php` does real work:** shared-objective positions, tile coordinates, pitch order and face-down Headwall pitches (`view.php:build_page ~24–105`). That logic must move into `getAllDatas` and JS before the files can go.
- **Consequence:** keep the `.tpl` and `view.php` through the switch; replace them in P6, after components render themselves (P5).

### 1.6 Notification handling: can coexist
- **Client:**
  - Manual subscriptions (`dojo.subscribe` + `notifqueue.setSynchronous` + `setSynchronousDuration` [Game.js doc:1072–1213]) are what the client uses today: 68 subscriptions, 61 of them synchronous with a dynamic duration (`js:setupNotifications ~7215–7417`).
  - `setupPromiseNotifications` [Game.js doc:992–1058] can run next to them. Its `handlers` option limits registration to the objects we pass [:1035], and `ignoreNotifications` exists for handlers kept manual [:1037].
  - `this.bga.notifications` is available in the legacy file [:16].
- **Server:**
  - `notifyAllPlayers`/`notifyPlayer` (126 calls) still work.
  - `bga->notify->all/player` [Game.php doc:1071–1225] add decorators, which don't work with the deprecated functions [:1231], and `_private` [:1144–1176].
  - `_private` replaces public/private notification pairs and client-side ignore predicates [Game.js doc:1144]. That also removes the 15 "ignored + dynamically synchronous" registrations the docs forbid [Game.js doc:1215–1236; FREEZE S5]. **S5 settled (2026-12-08, P4.4–P4.6) by the framework's source:** `notifqueue.dispatchNotification` runs the ignore predicate before `publish`, so an ignored notification never reaches its handler, legacy or promise-registered, and a synchronous one ends after 1 ms (`scheduleSynchronousNotificationEnd(1)`). The 15 registrations can't lock the queue (`BGA_PITFALLS.md`, "Client").
- **[unverified]**
  - What a rejected handler promise does to the queue: [Game.js doc:1000] only covers promises that settle (`DECISIONS.md`, the principle on handler errors). **Check (P4.2):** the experiment in §4.3. **Settled (2026-12-08, P4.2–P4.3) by the framework's source at release 261208-1537:** the queue ends a notification only in `Promise.all(...).then(...)`, with no catch and no time limit, so a rejection, a promise that never settles or a throw stops the queue (U9; §4.3; `BGA_PITFALLS.md`, "Client").
  - Whether `handlers` accepts plain wrapper objects; [:1035] shows an instance. **Check (P4.2).** **Settled (2026-12-08), the same source:** any object works, but the framework finds its handlers only on the object's prototype (`Object.getOwnPropertyNames(Object.getPrototypeOf(handler))`), never among its own properties. A plain object whose `notif_` functions are its own properties registers nothing: P4.2–P4.3's first build had that shape, and its v2 playtest tested nothing through it (`progress.md`, 2026-12-08). The wrapper's functions are on its prototype.
- **Consequence:** P4.2 creates the wrapper. P4.4–P4.6 move handlers into it group by group, dropping each one's manual subscription as it moves (done 2026-12-10).

### 1.7 Consequences for the plan, and the list of checks
1. **Server first.** P1.2 gates State classes and autoloaded classes. Until P3, the client changes only at action call sites.
2. **The client switch comes late and is mechanical,** thanks to the P3 preparation inside the legacy files.
3. **Deleting remote files is a manual step.** uploadOnSave never deletes remote files **[inferred]**, so every step that moves or deletes a file includes a Studio cleanup list. A stale root `firstascent.game.php` might even take precedence over the new one (U1). Release preparation checks that Studio holds exactly the git file set (P7.4).
   - **Note (2026-11-28):** the uploadOnSave inference applies to the desktop only; the laptop deploys with WinSCP. Since 2026-11-25 Studio's SFTP folder is only a workspace (`BGA_PITFALLS.md`, "Studio file hygiene"), so deleting a file from it may not delete it from the game server (not known). Each step's cleanup list stays, and each step that deletes a file checks the effect on the game server where it can.
   - **Note (2026-12-01):** on Studio, a file deleted from the workspace leaves the game server once a later upload rebuilds the bundle (P1.10's probe C, `progress.md`, the 2026-12-01 P1.10 "done" entry); with no later upload, not known; for Production, not known.
4. **Schema or state changes need a fresh Studio table.** A table's schema can't change during the game [dbmodel doc:9]. Save slots made under an older schema may not restore **[inferred]**.
5. **The server keeps the legacy state names** until the client has JS state classes.

| ID | Unverified behavior | Checked in |
|---|---|---|
| U1 | Which main PHP file wins when both exist (avoided by deleting) | P1.2 (avoided: the root file was deleted; the namespaced class ran) |
| U2 | `action.php` dispatch with a namespaced `Game` | P1.2 (the sample of at least 7 actions worked) |
| U3 | `view.php` / `.tpl` with a namespaced `Game` | P1.2 (1d and 2a as expected) |
| U4 | Transitions and `nextState` names across array states and State classes | P2.1. **Result (2026-12-02, P2.1's smoke, table 1016873):** state 1 → class state 2 (the launch), 2 ↔ 3 by `nextState` names inside the delegated `Game` bodies, class state 3 → array state 10, and a transition name returned by `zombie()` all work on Studio; F5 and a debug function's state-name check work in class state 2. **Not shown:** array → class for an ordinary state (left to P2.2); F5 inside a class GAME state (state 3). **P2.2 (2026-12-02, smoke table 1019904, playtest table 1013314):** array → class for ordinary states (22 → 10, 44 → 11), class → array (10 → 25, 11 → 20, 12 → 20, and 10 → 21 by an undo's restore), class → class (3 → 10, 11 → 33 → 11, 11 → 12, 11 → 11), `getArgs` delegation, F5 in classes 10 and 33, and `state()` read right after a `nextState` inside a class's `onEnteringState` (one transition each time) all work on Studio. F5 inside classes 11 and 12 can't happen: they are GAME states. **P2.3 (2026-12-03, smoke tables 1016034, 1011854 and 1019164, playtest table 1016564):** class → class (11 → 20, 20 → 25 and 25 → 20 with the active player changed by `stNextClimb`, 20 → 50, 20 → 60), class → array (20 → 21, 20 → 27, 50 → 21, 50 → 23, 60 → 21, 60 → 27, and 25 → 40 after the last player and at the game's end), array → class (21 → 25, 27 → 25), F5 in classes 20, 50 and 60, and an undo restoring from array state 21 into class state 60 all work on Studio; `changeActivePlayer` and `nextState` inside class 25's `onEnteringState` took effect at once (one transition each time). F5 inside class 25 can't happen: it is a GAME state. **P2.4–P2.5 (2026-12-04, playtest table 1011784):** all eleven new classes were entered and left by `nextState` names inside the delegated bodies, class → class both ways (see §1.1), with F5 in 21–24 and 27–31 (21 and 27 in two tabs); the game classes 26 and 32 each ran two transitions in a row from `onEnteringState`; restores from classes 24, 27 and 29 into classes 21 and 60 all worked. No active-player state is left in `states.inc.php`. F5 inside 26 and 32 can't happen: they are GAME states |
| U5 | `zombieTurn` vs `zombie()` during the mix | P2.1. **Result (2026-12-02, P2.1's smoke, table 1016873):** a player who quit in class state 2 was handled by `CharacterSelection::zombie()` (`character` `'0'` and a colour in `player_names_and_colors`), not by `zombieTurn`, and its one returned `'zombiePass'` moved the game on once; in array state 10, `zombieTurn` still passed the zombie's draw. Both call `Game::addZombiePlayer` (the bookkeeping). **P2.2 (2026-12-02, table 1019904):** in class state 10, `DrawAssets::zombie()` passed a zombie's draw in the Rack Up and again in the Rerack, returning `'zombiePassDraw'`, with no exception; `zombieTurn`'s `drawAssets` case is removed. **Not shown:** `'zombiePassClimb'`, and a zombie in `resting` (`Resting::zombie()`). **P2.3 (2026-12-03, table 1016034, A5):** a player who quit in class 20 (`climbOrRest`) was passed once, 20 → 25 → 20, with the next player asked. For states 20, 50 and 60 `zombieTurn`'s `default` branch gives the same result as `zombie()` (`addZombiePlayer`, then `zombiePass` → 25), so no console or log line tells `ClimbOrRest::zombie()` from `zombieTurn`: U5 there rests on the turn passing once plus P2.2's class-10 result. **Still not shown:** `'zombiePassClimb'`, and zombies in `resting`, `riskSummitBeta` and `crimperClimbingCards`. **P2.4–P2.5 (2026-12-04, table 1011784):** unlike P2.3's, the two branched ports are separable from `zombieTurn` (its two cases are removed) and passed: `ChooseTechniqueToken::zombie()` returned `'zombiePassOpponent'` (31 → 32 → 25 → 20, once) and `SelectPortaledge::zombie()` returned `'zombiePassAll'` (24 → 26 → 24, W never shown as asked). W's own turn in `climbOrRest` passed in both rounds. **Still not shown:** `'zombiePassSolo'` (both ports), `'zombiePassClimb'`, and the seven plain `zombie()` methods of classes 21, 22, 23, 27, 28, 29 and 30 (static checks only: `addZombiePlayer`, then `'zombiePass'`). **P2.6–P2.7 (2026-12-05):** the mix is over: `zombieTurn` is deleted and every state is a class. `ChoosePermanentAssets::zombie()` ran (v8, table 1014935), through the framework's stuck-zombie retry; the quit moment is not shown. With `zombieTurn` gone, Z's passes in v8 (the Rerack draw in class 10, the climb or rest in class 20) can only have been `DrawAssets::zombie()` and `ClimbOrRest::zombie()`, which settles P2.3's "can't tell which ran" for class 20. `'zombiePassClimb'`, and zombies in `resting`, 50 and 60, stay not shown. |
| U6 | `#[PossibleAction]` methods provided through a PHP trait; a `Game.php` `act*` method called in a class state that doesn't declare it | P2.2, P2.7. **Note (2026-12-02, P2.1's probe, table 1015993):** `actRest`, a public `Game.php` `act*` method that state 2 doesn't declare, sent with `checkAction: false`, was refused in `characterSelection`, a class state, before its body ran ("Game action impossible: actRest for state characterSelection"; the client got HTTP 500 and a generic "The server reported an error."). Not concluded: that the fallback is closed in general. The States doc's "any state" fallback [States doc:417], and what qualifies a `Game.php` method for it, stay UNVERIFIED, for P2.7. **Trait part: passes (2026-12-02, P2.2):** the `#[PossibleAction]` methods of `States\Traits\AnyTimeSummitBetaActions` and `UndoClimbingCardAction` reached the client as possible actions of class states 10 and 33 (the client's `possibleactions`, smoke table 1019904) and ran: Bomber Anchor, Rerack, Simul Climb, the draw and the undo in class 10 (smoke), Energy Drink in class 10 (playtest table 1013314). The table launched with the traits in `modules/php/States/Traits/`. **Trait part, again (2026-12-03, P2.3):** the `#[PossibleAction]` methods of `AnyTimeSummitBetaActions` reached the client as possible actions of classes 20, 50 and 60 (the client's `possibleactions`: nine, six and five actions, the class's own first) and ran: Bomber Anchor in class 20 (playtest table 1016564), Energy Drink in class 50 (table 1019164) and Simul Climb in class 60, B7's place (table 1016034). The fallback part stays open for P2.7. **P2.4–P2.5 (2026-12-04, table 1011784):** `UndoClimbingCardAction` ran in classes 24 (X's undo after a Risk It, restoring class 21), 27 and 29 (the Crimper's, restoring class 60). `AnyTimeSummitBetaActions` in the nine new classes was not exercised (no any-time action was used): static checks only, as for the P2.2 and P2.3 classes it was shown in. Seven of the ten new delegating `act*` methods ran with the client's arguments; `actConfirmAddTokenToPitch` (27), `actConfirmAssetToAssetBoard` (29) and `actPassClimbingCard` (21) stay unshown on Studio, covered by the static signature and call checks. **P2.6–P2.7 (2026-12-05), the fallback part:** `actRest`, a `Game.php` `act*` method the state doesn't declare, sent with `checkAction: false`, was refused before its body ran in class state `drawAssets` (v4, table 1012715) and in multiactive class state 42 (v7, table 1014935): "This game action is impossible right now", from `checkPossibleAction`. Closed for class states; the States doc's "any state" fallback [States doc:417] was not shown to apply. `actConfirmAssetToAssetBoard` (29) has now run on Studio (Blind placement, v7 and v8); `actConfirmAddTokenToPitch` (27) and `actPassClimbingCard` (21) stay unshown |
| U7 | `bga->globals->get` returns arrays or `stdClass` for JSON objects ([Game.php doc:286] shows `stdClass` for a stored class) | P1.3 (checked on Studio with `debug_globalsShape`: JSON objects come back as arrays, in the old column's key order; a top-level empty object as `stdClass`; a stored 0 as int 0. `getGlobalVariable` converts these back to the old shapes; `progress.md`, 2026-11-10 and 2026-11-11) |
| U8 | Whether PHP can read a file under `misc/` at runtime on Studio (for the setup-overrides file, §6.3). Checked only if P1.1 finds that §6.3 is needed (D4) | P1.1, conditional |
| U9 | A rejected promise under `setupPromiseNotifications` | P4.2. **Result (2026-12-08, P4.2–P4.3): settled by the framework's source** (release 261208-1537, Jonathan's reading): the notification ends only in `Promise.all(...).then(...)`, with no catch and no time limit, so a rejection, a promise that never settles and a throw each stop the queue for good. The wrapper is essential (`DECISIONS.md`, "P4.2–P4.3: …"). The `reject` and `hang` modes of `debug_testNotif` were not run live (Jonathan's decision: the source settles them). Shown live with the wrapper (table 1010667): a wrapped handler that throws, twice, and one that never releases, cut off by the backstop at 20,003 ms; the legacy-registered `faTestAfter` was handled after each |
| U10 | Which client entry wins when both exist (avoided by deleting) | P3.5 (avoided: with both old files deleted on Studio and a later upload, `modules/js/Game.js` ran on every page load, by its console lines, tables 1010166 and 1018076, 2026-12-07) |
| U11 | `.tpl` + `jstpl_` with `Game.js`; `this.gamedatas` set on the new class [Game.js doc:254] | P3.5. **Result (2026-12-07):** the `.tpl` and `jstpl_` templates work with `Game.js` (2- and 4-player tables, a spectator's tab). The framework does not set `gamedatas` on the class before `setup`; `setup`'s argument is `bga.gameui.gamedatas`, which `setup` assigns to `this.gamedatas` (`BGA_PITFALLS.md`, "Client") |
| U12 | Subfolder ES imports; `dojo` global and `importDojoLibs(['dojo/aspect'])` from a module | P3.5. **Result (2026-12-07):** all work: `import … from './core/Log.js'`, `importDojoLibs(['dojo/aspect'])` and `importEsmLib('bga-autofit', '1.x')` at a module's top level, and the `dojo` global |
| U13 | Supported log-formatting hook in the new class | P3.5. **Result (2026-12-07):** no documented hook was used: assigning `bga.gameui.format_string_recursive` from the constructor (`core/Log.js`) makes the framework format the log and the title bar with the game's method, in live play, after F5, in a spectator's tab and in replays |
| U14 | A registered JS state class mixed with `Game.onEnteringState` for other states | P5.1. **Settled from the framework's source (2026-12-12, P5.1 gate 1; fact (d) in `BGA_PITFALLS.md`, "Client"):** `ntf_gameStateChange` calls the game's `onLeavingState`/`onEnteringState` and also `bga.states.onLeavingState`/`onEnteringState` (a registered class's) for every state, so a registered class doesn't suppress the game's methods. A class gets `(args.args, isCurrentPlayerActive)` and has no `onUpdateActionButtons` hook: the bar is emptied and the game's `onUpdateActionButtons` runs (in `updatePageTitle`) before `onEnteringState`. `register` throws for a state that already has a class. No class is registered in P5.1 (G2-8); shown live in P5.2 (`CharacterSelection`) |
| U15 | Terser minification across modules | P7.3 |
| U16 | Debug functions reachable in production (§6.4) | Not checkable on Studio; guarded instead |
| U17 | The table still launches after `action.php` is deleted (the "Ooooops" case [Troubleshooting doc:120–126] is legacy-framework specific **[inferred]**) | P1.10. **Result (2026-12-01, three Studio probes between P1.10's two sessions): U17(b) passes on Studio, U17(a) is answered.** (b) A file deleted from the workspace leaves the game server, at least once a later upload rebuilds the bundle: probe C's `is_file()` check on the game server found `firstascent.action.php`, `firstascent.game.php` and `modules/utils.php` absent and five control files present. Whether a deletion takes effect with no later upload: not known. (a) The game runs with no `firstascent.action.php` on the game server while the legacy view is in use: probe C's table launched and ran the debug call. The trace line "Complete reinitialization of board game" comes from the framework, not from our file **[inferred]**: probe A's changed trace text and probe B's missing view never took effect. **Session 1's stop-B reading ("U17(b) failed") rested on that line and is corrected** (`progress.md`, the 2026-12-01 P1.10 "done" entry). **Production is not shown: how a Production build handles deleted files is not known, for P7.4** |
| U18 | Side effects of re-entering an active state for the same player: turn-based "your turn" signal, turn counter, clock, log (§4.1.1) | P5.1. **Result (2026-12-12, gate 1; §4.1.1): no side effect of its own.** The client half from the framework's source (fact (e)): a change to the same state is handled like any transition that keeps the player active, and the "yourturn" sound needs the player to become active. On Studio (tables 1015679, real time, and 1010289, turn-based), nine re-entries in `climbOrRest`, `discardAssets` and `addTokenToPitch`, through `debug_goToState` and `actDebugReenter`: one state change each, no sound, no log line, no "your turn" signal, no data change, no clock change beyond the time that passed. The move number rose by 1 per re-entry through both paths. **UNVERIFIED:** turn-based e-mails and push notifications (not checkable on Studio); the other 11 states live (inventory only, §4.1.1) |
| U19 | A dynamic `import()` in BGA's production build (`Game.js`' `setup` imports `./dev/DevTools.js` only when `gamedatas.dev` is true, so on Production it never runs; whether the build tolerates it, or bundles the file, is not checkable on Studio). On Studio it works, live and in a finished game's replay (P4.2–P4.3, 2026-12-08: `[FA dev] tools loaded`) | P7.3 |

---

## 2. Order, boundaries and step sizing

### 2.1 Rules for every step
- **One step = one Claude Code session, one concern** (`PROCEDURES.md`, "Step workflow"). The same session makes the step's commits, after Jonathan's playtest passes; a second session is used only if the first runs out of context. A step that merges former steps carries a range as its label (for example P2.4–P2.5): one session, one commit per former step or concern, one playtest. Sizes are given as review size:
  - S: up to ~150 changed lines;
  - M: ~150–400;
  - L: over 400, always split into review chunks of a few hundred lines with a summary of intent.
- **Mechanical sweeps** (the same edit many times) are presented as the pattern, the count and the exceptions. Jonathan reviews the exceptions and a sample.
- **Verbatim moves** (code moved between files) follow a fixed protocol:
  1. The move commit contains nothing else.
  2. Claude Code checks with a scratch script that the moved text is identical after whitespace normalization, and reports the *residual* diff: what remains once the moved block is removed from both sides. That residual is what Jonathan reviews.
  3. Adaptations come in the next commit.
- **Commits:** structural, bug fix, UX and tooling changes always go in separate commits (§10). Nothing is committed before Jonathan's Studio playtest of that step.
- **Every step ends with:**
  - its one playtest list;
  - the Studio cleanup list (remote files to delete);
  - whether a fresh table is needed;
  - a `progress.md` entry (`PROCEDURES.md`, "Docs and the progress log").
- **Every step boundary leaves Studio fully playable.** A step that can't is split.

### 2.2 Standard scenarios used below
- **S-smoke**
  - **Setup:** 2 players, plus a spectator tab.
  - **Steps:**
    1. Character selection, then Rack Up draws.
    2. One player climbs and one rests.
    3. A climbing card with a Portaledge draw.
    4. Follow Phase, then Rerack.
    5. F5 during `climbOrRest` and again during `resting`.
  - **Expected:** same behavior as before the step; no new console errors or `[FA …]` warnings.
- **R-full** is defined in §8.3.

### 2.3 Step catalog

**Steps that keep full rigor** (the lighter step process, `DECISIONS.md` 2026-12-02, doesn't lighten them): P3.5, P4.2–P4.3 (the U9 experiment), P5.1's re-entry check, P5.9, P7.3 and P7.4. P2.3 was also on the list; it is done. Unchanged for every step: the commit kinds, fresh tables (D12), the planned F13 replays and the rules checks.

#### Phase P0: decisions, the final legacy fix batch, tags and phase switch

**P0.1 Decisions** (docs only; plus one git tag)
- **Scope:**
  - Jonathan reviewed this plan and decided D1–D14. A docs session records them: `DECISIONS.md` (the decisions, the sizing, the legacy-fix rule), the new `RULES_CHECK.md`, `UX_CHANGES.md` and `BGA_PITFALLS.md`, `TODO.md`, `PROCEDURES.md` ("Scope before migration" and the read-first list) and this plan. `PROCEDURES.md` "Current phase" stays unchanged; it switches in P0.3.
  - The same session tags the current Production build `prod-alpha-2026-10-20` (Q-T1). That tag is the one exception to the phase rule, granted for that task only.
- **Files:** `CLAUDE.md` and `misc/docs/*`; the git tag.
- **Done when:** the decisions are committed and pushed together with the tag.
- **Studio after:** unchanged.

**P0.2 Legacy fix batch** (new; code, in the legacy files; S–M; 1–2 sessions)
- **Status:** done. The batch is committed and playtested: `bb780d7` (Q-R2), `b91ebb3` (Q-R8), `512ce89` (B7), `53570af` (B5), `4d87e62` (the `firstascent.js` fix), plus the harness `6ee82c1` (`tool:`). Jonathan released it to Production on 2026-10-24 (BGA's date; his local date was 2026-10-23), with no private-alpha table running (D12). Details in `progress.md`.
- **Needs** a one-time phase-rule exception from Jonathan at its start (granted for that task only; see the 2026-10-22 entry in `progress.md`).
- **Scope:**
  - **First, set aside the testing overrides (D4).** Save Jonathan's uncommitted overrides in `firstascent.game.php` as a patch file outside git tracking, then revert the file. Reverting needs Jonathan's explicit confirmation. P0.2 edits that file, and staging by path can't separate the overrides' hunks from the batch's.
  - **The batch** (items in `TODO.md`), one `fix:` commit each:
    1. Q-R2: a bailed player is appended to `finished_drawing` twice (`php:stNextDraw ~5635–5686`).
    2. Q-R8: the Follow Phase allocation makes the most Technique sets, so wild-only sets score 2 points whenever the symbols allow (`php:stMatchingTechniques`). The P0.2 trace found that the bug was the allocation, not the `is_pure_wild_on_empty` exclusion named here before (R-8).
    3. B7: verify on Studio first; if confirmed, add Simul Climb's `confirmAssets` to state 60, `crimperClimbingCards` (`states.inc.php ~289–290`), the same shape as the crimper fix in `1aaad2b`.
    4. B5: the Studio-only guard on `debug_goToState` (`utils.php ~929`). It moved here from P1.1(c).
  - **Jonathan's uncommitted `firstascent.js` fix** (near line 3210; climbing card 57, option b: the code tried to hide a button that doesn't exist in that context), committed as it is.
  - **The PHP CLI (D13):** install it for `php -l`, matching the PHP version the BGA docs name (8.4). Installing needs Jonathan's confirmation in the session. Then lint the changed PHP files.
  - **Then a Production release,** which Jonathan makes (D12: only when no table is running).
- **Line endings:** the working copy of `firstascent.js` is CRLF against LF in the index (as for every file here, with `core.autocrlf` on). When P0.1 ran, `git diff --stat` showed the file as a one-line change. The session confirms how it stages before committing, stages only the real change, and gets Jonathan's go-ahead on the method first.
- **Files, as needed:** `firstascent.js`, `firstascent.game.php`, `modules/utils.php` (git tracks it as `modules/Utils.php`; stage that name), `states.inc.php`.
- **Done when:** each item is committed on its own, `php -l` passes on the changed PHP files, Jonathan has playtested each item on Studio, and the release is made.
- **Playtest:**
  - Q-R2: 2 players; the first in Rerack order bails and the second climbed. The second draws 3 Cards, the first draws nothing (log note kept), and the Rerack ends normally. Repeat with 3 players, the middle one bailing.
  - Q-R8: Sendy Jammer with 3 Gear Cards scores 2 points. Gear Cards plus a Technique Token with no natural symbol score 2 points. 1 card plus 2 Gear wilds still scores. An ordinary match is unchanged.
  - B7: first reproduce it (a Cool-Headed Crimper holding Simul Climb, using it while choosing between the two cards). After the fix it works there, and Simul Climb in `climbOrRest` still works.
  - B5: Studio's debug menu still jumps states. The refusal outside Studio can't be tested from Studio; it is reviewed in code.
  - The `firstascent.js` fix: the climbing card 57 scenario that found it runs with no console error.
  - S-smoke as a regression check.
- **Repros:** Q-R2, Q-R8, B7, B5.
- **Studio after:** the legacy build with the batch; a Production release.

**P0.3 Tags and the phase switch** (git, and `PROCEDURES.md`; formerly P0.2)
- **Status:** done. Both annotated tags, `legacy-final` and `prod-alpha-2026-10-24`, are on `bc4a9c9`. The latest commit was chosen, as in P0.1, where `prod-alpha-2026-10-20` went on `4701af1`. The game files at `bc4a9c9` are identical to `4d87e62`, the last code commit; the later commits touch `misc/` only. `PROCEDURES.md` "Current phase" now holds the §11 draft, and "Scope before migration" is retired. Details in `progress.md`.
- **Scope:**
  - Tag `legacy-final` on the batch's last commit.
  - Tag the release made in P0.2 with `prod-alpha-<date>`. (`prod-alpha-2026-10-20`, for the earlier build, was tagged in P0.1.)
  - Switch `PROCEDURES.md` "Current phase" to the §11 draft, which is adapted to the decisions (D10 parity, D2, the frozen legacy build).
  - The testing overrides are no longer part of this step: they were set aside at the start of P0.2 (D4).
- **Files:** `PROCEDURES.md`.
- **Done when:** the tags are pushed, the working tree is clean, and the phase is switched.
- **Studio after:** unchanged.

**Removed from P0:** the former P0.3 (the pre-migration leftovers; T23 and F13 are folded into P1 by D9) and the former P0.4 (the trial setup; D3). §9.6 stays as reference for a possible later trial.

#### Phase P1: server on the current framework (the legacy client stays)

**P1.1 Debug functions** (in the legacy file; M) — prerequisite: P0.3 (the testing overrides are already set aside, in P0.2)
- **Status:** done.
  - (a) is done: `4cdc882`, playtested on Studio on 2026-10-24.
  - (b1) is done: `c5500ec`, playtested on Studio (results reported 2026-10-28).
  - (b2) is done: `b8c0f79`, playtested on Studio (results reported 2026-10-30).
  - (c) is confirmed.
  - (d) is done: `2cc1d9e`, playtested on Studio (2026-10-30).
  - Details in `progress.md`.
- **Scope** (updated in P1.1 on 2026-10-24: (b) is split, and (d) is new):
  - (a) **Structural:** extract `pickAvailableCharacters()` (`php:setupNewGame ~714–737`) and `initSharedObjectives(array $ids)` (`~442–627`) without behavior change.
    - **Done** (`4cdc882`):
      - `pickAvailableCharacters(array $players): array`;
      - `initSharedObjectives(array $current_shared_objectives, array $players): void`, with one added line that reads the `board` global;
      - a third extraction, `drawStartingSpread(): void`, for (b2)'s Spread function.
    - The moved text is byte-identical.
  - (b1) **Tooling:** the four Studio-only debug functions of §6.2, plus `debug_endGameSoon` (Q-T6, replaces the `testEnd` state) and `debug_giveSummitBeta` (Q-T7). The spec, with Jonathan's answers Q1–Q8, is in §6.2.
  - (b2) **Tooling** (new in P1.1): the six functions under "Added in P1.1" in §6.2, for the overrides that the gap check found uncovered.
  - (c) **Check:** the Studio-only guard on the existing `debug_goToState` is present (added in P0.2, B5). P1.1 only checks it. **Confirmed** in P1.1 (`utils.php ~929–934`).
  - (d) **Structural, after (b2):** remove the commented testing scaffolding that the debug functions replace.
    - **`firstascent.game.php`:** lines 307–322, 334, 336–339, 401–414, 432–433, 526–534, 544–548, 563–567, 1866, 2495, 4856 and 6470.
    - Also the stale label at 806 ("FOR DEBUGGING THROUGH JAVASCRIPT", above live code) and the old starting-player direction at 6340.
    - **`modules/utils.php`:** the `php_debug()` stub (223–226).
    - **Kept:**
      - 6391 and 6402, the commented personal-objective stat calls;
      - the `upgradeTableDb` template;
      - `utils.php ~33–35`.
    - The line numbers are at `4cdc882`. (b2) changed the three roll lines in place, so the numbers still held at `b8c0f79`; (d) located each item by content.
    - Refresh by function name, not line number, the drifted citations in §6.2 (the Phil note's `stNextCharacterSelect`; `getAllDatas` for `available_characters`) and in `misc/docs/BGA_PITFALLS.md` (the `${var}` log string, in `confirmClimbingCardChoice`). Jonathan's go-ahead for `BGA_PITFALLS.md`, 2026-10-28.
  - **Commits:** four. (a) `struct:`, (b1) `tool:`, (b2) `tool:`, (d) `struct:`. Each is playtested on its own.
  - **Gap check (D4), done in P1.1:** no override needs §6.3. Each one is covered by (b1) or (b2), including the setup-time Spread redraw, through `drawStartingSpread()`. §6.3 stays dropped, and U8 and Q-T5 stay moot.
- **Files:** `firstascent.game.php`, `modules/utils.php`.
- **Done when:**
  - the functions appear in Studio's debug menu and behave as §6 specifies;
  - every debug function refuses to run when `getBgaEnvironment()` isn't `'studio'` (reviewed in code);
  - the gap check is recorded: either no override needs §6.3, or the U8 check result is recorded. **Recorded:** none needs it;
  - (b2)'s die hook reads its global only on Studio (reviewed in code).
- **Playtest:**
  - **(a):** done. New-table setup checks on both boards, statistics after `debug_goToState(98)`, and S-smoke (`progress.md`).
  - **(b1):** 3 players.
    1. In `characterSelection`, run `debug_setAvailableCharacters("10")`. Character 10 is offered after the reload.
    2. Run `debug_stackSummitBeta("9")` and `debug_stackClimbingDeck("3")`. The first Summit Beta token drawn is Bomber Anchor; the next climbing card is 3.
    3. In a new table, during `characterSelection`, run `debug_setSharedObjectives(16, 11, 10)`. After the reload those three are shown, and The Elitist's +4 appears on every score.
    4. Run `debug_giveSummitBeta` for Bomber Anchor (token 9) and a player. After the reload that player holds it. Repeat for a second player: the token moves, and the first player no longer holds it (Q1).
    5. Run `debug_endGameSoon` for a player. That player's next climb triggers the end: the Climb and Follow Phases complete, and final scoring runs.
    6. **The statistics check (Q3):**
       - In a new table, set the objectives with `debug_setSharedObjectives` in `characterSelection`.
       - Climb once, then run `debug_endGameSoon` for that player and play to the end.
       - The end-of-game statistics have one line for each objective in the new set and none for the replaced ones.
    7. **Refusals:** each shows "Unexpected error" with its message, and nothing changes. The cases:
       - `debug_setAvailableCharacters` outside `characterSelection`, with an id already chosen, with 0, or with a duplicate;
       - `debug_stackClimbingDeck` for a card in play;
       - `debug_stackSummitBeta` for a token in a hand;
       - `debug_setSharedObjectives` in round 1, with a duplicate, or with 17;
       - `debug_giveSummitBeta` with an unknown player id (the message lists the table's player ids and names);
       - `debug_endGameSoon` for a player who hasn't climbed.
    8. **Warnings in the log:**
       - two characters from one mat, and a listed character whose mat's other side is already chosen;
       - two sides of one objective token;
       - `debug_endGameSoon` for a player with one climbed pitch.
    9. **The `reload` check:** after each call, note whether the page reloads by itself.
    - Scenarios 5 and 6 end the table, and Studio saves can't be restored after the end. Run them last, or on their own tables.
  - **(b2):** approved by Jonathan on 2026-10-30. Items marked "(added)" were added in his review.
    - **Table A** is a new table, 3 players, one tab each. It holds scenarios 1–8, in this order.
      - Scenarios 1 and 2 must run before the last character is confirmed.
      - After any successful call, press F5 in the other tabs before acting there. Only the calling window reloads, which (b1) confirmed.
      - (added) Scenario 8's "In `characterSelection`" refusals also need `characterSelection`: run them right after scenario 2, before the last character is confirmed. The `debug_giveAssets` refusal needs a player who hasn't confirmed yet.
      - (added) Don't choose Phil (8) at this table. His two starting tokens would come from the supply, and scenarios 6 and 7 need tokens 5–8 and 10 there.
    0. **The debug menu** shows the six new functions next to the seven existing ones, and neither `findDebugAssets` nor `rollRiskDie`.
    1. **`debug_stackPersonalObjectives`**, in `characterSelection` before anyone confirms.
       - Run `debug_stackPersonalObjectives("9,10,11,12")`.
       - The first player to confirm holds Glory Days of the Piton (9) and Social Butterfly (10).
       - The second holds Full Body Workout (11) and National Parks Pass (12).
    2. **`debug_redrawStartingSpread`**, after the first confirm.
       - `("3,3,9,27")`: the Spread shows two Hand Jam, Palming and Rope, in any slot order.
       - `("")`: a new Spread of four cards, not all of one type.
         - Whether the popin submits an empty string is unknown.
         - If it won't, or the server answers "Invalid Asset card id ''", try a single space (the code trims it). Report what happened either way.
    3. **`debug_stackAssetDeck` order**, in Rack Up before the first draw.
       - Run `debug_stackAssetDeck("9,9,17")`.
       - The first drawer takes the four Spread cards and one deck card.
       - Expected: the deck card is Palming, shown in the drawer's own log ("…from the deck"). The refilled Spread includes one Palming and one Layback.
       - If the call is refused for a shortage, swap in another Slab or Face card.
    4. **`debug_giveAssets` and the panels**, in round 1, at the start of player X's turn, from X's tab.
       - (added) Choose an X who isn't Sendy Jammer (4), so the first set of expected counts applies.
       - Note X's Gear, Face, Crack and Slab counts, the five technique icons, the hand count, Water and Psych.
       - Run `debug_giveAssets(X, "22,22,26")`.
         - If it's refused with "Asset card 22: 2 listed, but only 1 of its 2 copies … (elsewhere: …)", that's the shortage refusal, and nothing changes.
         - Retry with another two-copy Gear: 24, 25, 28, 30, 31, 33 or 37. Call the accepted one G.
         - (added) The retry is `debug_giveAssets(X, "G,G,26")`. If 22 is accepted, G is 22.
       - Expected:
         - X's hand has 3 more cards;
         - Gear +3;
         - G's own technique +2 (none for 28 or 33), and Wild +1 for Locker;
         - Water and Psych unchanged;
         - other tabs show the hand count +3 after F5;
         - if X is Sendy Jammer, Wild +3 instead.
    5. **Copies from the discard pile**, continuing X's turn.
       1. X trades G, G and Locker to the Portaledge. The discard pile now holds them.
       2. `debug_stackAssetDeck("G,G,G")` is refused: "Asset card G: 3 listed, but only 2 of its 2 copies are in the deck or the discard pile".
       3. `debug_stackAssetDeck("G")` is accepted. It takes a G from the discard pile.
       4. `debug_giveAssets(Y, "G,G")` gives Y the stacked G and the last G from the discard pile.
       5. (added) `debug_stackAssetDeck("G")` is refused: "Asset card G: 1 listed, but only 0 of its 2 copies are in the deck or the discard pile (elsewhere: hand of player <Y>, hand of player <Y>)". This runs the refusal for copies outside the allowed locations.
       - Expected: Y's hand +2 and Y's Gear +2. The discard pile holds only Locker, so its top card is Locker, unless other cards were discarded earlier.
    6. **`debug_discardSummitBeta`**
       - (added) Run the first three steps in Rack Up, before the first climb (earlier than scenario 4). Climbing cards draw tokens from the top of the supply (`php:confirmClimbingCardChoice ~2237`). If the last step's stack is refused with "…is in the hand of player…", use other tokens.
       1. `("5,6")`: the Used pile shows Extra Water on top.
       2. `("5")` is refused: "Summit Beta token 5 is already in the Used pile".
       3. Run `debug_giveSummitBeta(12, X)`, then `("12")`. It's refused: "…is in the hand of player <X>".
       4. Just before player C's climb, run `debug_stackSummitBeta("7,8,10")` and `debug_stackClimbingDeck("19")`. C takes option B of card 19.
          - The offer is Simul Climb and Guidebook.
          - `("8")` is refused: "Summit Beta token 8 is offered in chooseSummitBetaToken".
          - `("10")` is accepted: Jesus Piece goes on top of the Used pile.
          - After the reload, the offer is still 7 and 8, and the choice works as usual.
          - (added) Don't use Undo in `chooseSummitBetaToken` after these calls. Its restore point is taken when the climbing card is drawn (`php:confirmRequirements ~1813`), so Undo would also revert the discard of Jesus Piece.
    7. **`debug_forceDie`**: call it just before the intended roll, with no other roll in between.
       - (added) X holds token 12 from scenario 6. Per the code, no Summit Beta prompt should appear after a roll in 7a or 7b. If one does, that's a finding.
       - **a. Overwrite, at `riskIt`:**
         - Run `debug_stackClimbingDeck("35,43")`, then `debug_forceDie(3)`, then `debug_forceDie(1)`.
         - X risks it on a pitch missing one Asset. The log shows, in order: "…takes a risk in attempting…", "Debug: the risk die is forced to 1 (riskIt)", "…rolls a checkmark and successfully climbs the pitch".
       - **b. The next roll is normal:** X takes option B of Off route (35). There is no "Debug:" line, and the face is random.
       - **c. At the climbing card:**
         - Run `debug_forceDie(2)`. Y climbs without risking it and takes option B of Wasp nest (43).
         - The log shows "…forced to 2 (confirmClimbingCardChoice)", then "…rolls -2 Cards and will choose an opponent and give them 2 Asset Cards".
         - Y must not hold Lucky Chalkbag.
       - **d. At the Lucky Chalkbag reroll:**
         1. Run `debug_giveSummitBeta(11, Z)` and `debug_forceDie(3)`. Z risks it.
         2. The log shows "…forced to 3 (riskIt)", and the title reads "may use a Summit Beta Token".
         3. Run `debug_forceDie(1)` from Z's tab. After the reload, the -1 Card -1 Psych face and the title are still shown.
         4. Z uses Lucky Chalkbag ("Reroll Risk Die?") and confirms. The log shows "…forced to 1 (confirmLuckyChalkbag)", then "…uses Lucky Chalkbag, rerolls a checkmark and successfully climbs the pitch".
       - **e. Clear:** run `debug_forceDie(2)`, then `debug_forceDie(0)`. The next roll has no "Debug:" line.
    8. **Refusals.** Each shows "Unexpected error" with its message, the page doesn't reload, and nothing changes.
       - **In `characterSelection`:**
         - `debug_giveAssets(<a player with no character>, "1")`: "Player <id> has not chosen a character yet";
         - `debug_stackPersonalObjectives("9")` after it's dealt: "Personal objective 9 is already dealt to player <id>";
         - `("5,5")`: "Duplicate…";
         - `("13")`: "Invalid personal objective id 13: expected 1 to 12";
         - `debug_redrawStartingSpread("22,22,22")`: "Asset card 22: 3 listed, but only…".
       - **Later:**
         - `debug_stackPersonalObjectives("1")` and `debug_redrawStartingSpread("1")`: "…runs only in characterSelection";
         - `debug_stackAssetDeck("38")`: "Invalid Asset card id 38: expected 1 to 37";
         - `debug_forceDie(4)`: "Invalid die face 4: expected 1 to 3, or 0 to clear";
         - the other refusals in scenarios 4–6.
       - The `gameEnd` refusals are covered by the harness and code review only.
    - **Table B** is a new, optional table with 2 players, in `characterSelection`.
    9. **The four-Gear redraw**
       - Run `debug_redrawStartingSpread("22,24,30,31")` three to five times.
       - Expected: the Spread isn't four Gear, because the setup loop replaced some.
       - About 1 call in 92 fails with an error instead. That's probably R-10, not a (b2) bug. Report the error text.
       - Running it on its own table keeps a failure away from Table A.
    - **Where the expected results come from**
      - **Confirmed on Studio in (b1):**
        - "Unexpected error" for refusals (also in the docs);
        - the reload of only the calling window;
        - the player links in the debug menu.
      - **From reading the code, so a mismatch is a finding:**
        - every message and log text;
        - which numbers the panels show;
        - in Rack Up, the deck cards are drawn before the Spread refills;
        - the top cards shown on the discard and Used piles;
        - the order of the personal-objective deal;
        - the die face surviving a reload in `riskSummitBeta`.
      - **Unknown:** whether the popin submits an empty string.
  - **(d):** a new table's setup, and S-smoke.
- **Repros:** none fixed. Makes T26, T28 and F3–F5 quick to set up. (b2)'s Spread function reproduces the setup redraw edge case (`TODO.md`, R-10).
- **Studio after:** playable; existing tables still work.

**P1.2 Move the server to `modules/php/Game.php`** (S review: two renames plus about 80 changed lines)
- **Status:** done. Committed and pushed: `322754e` (`tool:`, `debug_frameworkCheck`), `0bce03f` (`struct:`, the rename) and `c453c4a` (`struct:`, the adaptation, with the material require). Playtested on Studio by Jonathan (reported 2026-11-01, after the material fix); details in `progress.md`.
  - **Done when:** met. A game played to the end: Table 3, shortened with `debug_endGameSoon` (called in 3d), reached final scoring and the table ended (3f). And `debug_frameworkCheck` logged the expected line (1b: class `Bga\Games\FirstAscent\Game`, file `modules/php/Game.php`).
  - **Results** (Jonathan's play on Studio, reported 2026-11-01):
    - 1a, 1b, 1d, 3a and 3b were as expected. 1e's first query was as expected. 1f to 1j, 2a to 2d and 3d to 3f were as expected, with no errors or warnings. In 1h the line built by `dieLog` appeared, and the resting player's draws matched their piles.
    - **U1:** avoided as planned, not tested with both files present: the root file was deleted on Studio (Jonathan checked Studio's file list). **U2:** every action in the sample worked. **U3:** the board rendered (1d, 2a). §1.2, §1.3 and §1.7 have the results.
    - **1c:** Studio's debug menu lists the 14 functions without the `debug_` prefix (for example `stackClimbingDeck`); all 14 are present and none is extra. 1c's expected text below assumed the prefix. It is left as written, as the record of what was predicted.
    - **3c:** the refusal was as expected (no reload, nothing changed). After the expected console error, Studio logged a second one: `Uncaught (in promise) {message: '', args: null}` at `triggerDebug` in `ly_studio.js`. It comes from Studio's own code.
    - **3g (F13): not passed.** The replay of the finished game stops at the first "Next move" with a `TypeError` in `notif_confirmCharacter` (`firstascent.js:7579`). A replay of a production game fails the same way, so the failure predates P1.2; P1.2 changed no client file. The fix was made as its own `fix:` commit, `4e82116` (the replay fix, F13), after Jonathan's second Studio trial passed (`progress.md`, 2026-11-09).
    - **Not run:** 1e's count query (the asset total, expected 124). It ran later, as 1b of both replay-fix trials: "as expected" both times (expected n = 124; no number was reported).
    - **Not run as separate steps:** the Studio root check and 1a's F5 and log check. Setup and every page load read all seven material properties with no warning.
    - **Reviewed in code only:** the sites that never fire on Studio (see "Sites reviewed in code only" below).
- **Scope:**
  - `git mv firstascent.game.php modules/php/Game.php`: namespace `Bga\Games\FirstAscent`, `class Game extends \Bga\GameFramework\Table`.
  - `git mv modules/Utils.php modules/php/UtilTrait.php` (namespaced trait). This removes the casing problem (T24).
  - String callables → closures; exception classes (§1.3); add `debug_frameworkCheck()`. Resolved on 2026-10-31 from the token-based inventory of the two files at HEAD, with Jonathan's go-ahead:
    - **Headers.**
      - `Game.php`: `namespace Bga\Games\FirstAscent;` replaces the `require_once('modules/utils.php')` line, and `extends Bga\GameFramework\Table` becomes `extends \Bga\GameFramework\Table`. A class name without a leading backslash is resolved relative to the current namespace, and class names have no fallback to the global namespace, so inside `Bga\Games\FirstAscent` the old form would name `Bga\Games\FirstAscent\Bga\GameFramework\Table`.
      - `UtilTrait.php`: `namespace Bga\Games\FirstAscent;` after the `<?php` line.
      - No `declare(strict_types=1)`, no re-indentation, no `self::` changes.
    - **Trait loading.**
      - The `require_once` is deleted. The trait loads through the PSR-4 autoload [Game.php doc:2105–2113]. That `use UtilTrait;` triggers the autoload is **[inferred]**: the docs describe the autoload for classes.
      - The fallback, `require_once __DIR__ . '/UtilTrait.php';`, is held back. If Studio reports the trait not found: stop, report, and propose the fallback before changing anything.
    - **Four closures.**
      - `sortGear`, `sortFace`, `sortCrack` and `sortSlab` are nested named functions in `php:setupNewGame`, passed to `array_filter` as strings. They become the variables `$sortGear`, `$sortFace`, `$sortCrack` and `$sortSlab` (same bodies), and the four `array_filter` calls take the variable.
      - The names collide with no existing variable: `setupNewGame` has 68 distinct variables, none containing "sort", and uses no `extract`, `compact`, `$$` or `global`. Neither file uses the four names anywhere.
    - **`dieLog` unchanged.** It is a nested function in `php:confirmLuckyChalkbag`, called directly (`$die_log = dieLog(...)`), not as a string. A direct unqualified call tries the current namespace first, so it should keep working **[inferred]**. The Lucky Chalkbag playtest shows what happens; §1.3 is corrected from that result.
    - **Exceptions.**
      - `\BgaSystemException` (`utils.php:isPlayerZombie`, `utils.php:debug_goToState`) → `\Bga\GameFramework\SystemException`.
      - `feException` (`php:zombieTurn`) → `\Bga\GameFramework\VisibleSystemException` [Game.php doc:1753–1781]. Reading the old defaults (`$expected = false, $visibility = true`) as "visible" is **[inferred]**; the alternative is `SystemException`, whose message is hidden from the player. Review-only: the playtest doesn't exercise this line.
      - No other legacy exception class and no `catch` exists in either file. The new classes extend `\Exception`, not `feException`.
  - **Explicit `require` of the root `material.inc.php`** (added 2026-10-31, on Jonathan's go-ahead, after the first Studio attempt failed at table creation): in the constructor of `Game.php`, right after `parent::__construct()`, a comment line and `require dirname(__DIR__, 2) . '/material.inc.php';` (`Game.php:31–32`). Without it the namespaced class had none of the seven material properties (`Undefined property … $asset_cards`), and setup's Spread loop ran until the 10-second timeout. It is in the adaptation commit `c453c4a`. Why the file was not included is unknown (§1.3).
  - **Unchanged:** `states.inc.php`, `action.php`, `view.php`, `.tpl`, the root `material.inc.php` (the file itself; `Game.php:32` now requires it), the client.
- **Files:** `firstascent.game.php` → `modules/php/Game.php`; `modules/Utils.php` → `modules/php/UtilTrait.php`.
- **Done when:** a game plays end to end, and `debug_frameworkCheck` reports `Bga\Games\FirstAscent\Game`.
- **Playtest:** written in the P1.2 code session (2026-10-31) for Jonathan's review. Steps are labeled by table and letter (1c, 3d).
  - **Setup.**
    - Deploy first (the upload and delete list is in the session report and in `progress.md`'s P1.2 entry). Every table is new and created after the deploy; tables from before it are not part of the playtest.
    - Before the tables, check Studio's file list: `material.inc.php` is still at the root (166,601 bytes in git). It is not on the delete list, and `Game.php` now requires it from the constructor (`Game.php:32`). [C] from the deploy list and the repo. The first Studio attempt failed with `Undefined property … $asset_cards` [S], and a missing file would give the same warnings.
    - One tab per player, plus a spectator tab on Table 1. Use "Express stop" on each table before creating the next (a stale open table silently blocks "Create", `BGA_PITFALLS.md`).
    - If a table won't start or a request errors: change no code. Report the error text and the Gameserver error log. If the trait isn't found, stop and report (the fallback in the scope above is proposed then, not before).
  - **Where each expected result comes from.**
    - **[S]** confirmed on Studio before (the P1.1 and tool playtests).
    - **[D]** from the docs under `misc/docs/bga/`.
    - **[C]** from reading the code. A mismatch with [C] or [D] is recorded as a finding.
    - The legacy form of the framework-check line, the 14-function menu without helpers, "Unexpected error" with no reload on a refusal, the reload of only the calling window, and the Lucky Chalkbag sequence (1h) are [S]. The new class name, the new path, the pile contents and every message text are [C].
  - **Table 1:** 2 players plus a spectator tab, desert board. The steps run in this order.
    - **1a. Game creation under the new class** [C]. The table starts with no error page and no blank page, for both players and the spectator. The unexpected-exceptions log has no entry for this table.
      - Then press F5 in a player tab. `getAllDatas` reads all seven material properties and sends them to the client (`Game.php:763–772`) [C].
      - The log has no `Undefined property` warning for `pitches`, `asset_cards`, `climbing_cards`, `summit_beta_tokens`, `shared_objectives`, `characters` or `personal_objectives`, and no "Maximum execution time" error. The warning was seen on Studio in the first attempt [S]; its absence is [C].
    - **1b. `debug_frameworkCheck`, the first action on this table**, in `characterSelection`, from either player's tab. It reloads the calling window.
      - Expected [C]: the log shows `Framework check: running class Bga\Games\FirstAscent\Game, parent class Bga\GameFramework\Table, declared in modules/php/Game.php`. The line's format, with its placeholders filled, is [S] (the legacy line was confirmed in the tool playtest); the class and the path are [C].
      - How the tool builds the path: `getFileName()` of a `ReflectionClass` of `$this`, which is the absolute path of the file that declares the running class (not the trait's file). It then walks up from that file's folder to the first folder that holds `gameinfos.inc.php` (the game folder) and strips that prefix. On the legacy file it printed `firstascent.game.php` [S], so the walk works on Studio.
      - Telling the forms apart: the right file ends in `modules/php/Game.php`. A longer path ending that way is the right file in absolute form (the walk found no `gameinfos.inc.php`): note it, it is not a failure. A path `firstascent.game.php`, the class `FirstAscent`, or any other file means the legacy file was loaded. In that case everything below stops (U1).
    - **1c. The debug menu** [S for the legacy list, C for the new class]: 14 functions, all with the `debug_` prefix, and none without it (for example neither `findDebugAssets` nor `rollRiskDie`). The 14: `debug_goToState`, `debug_setAvailableCharacters`, `debug_stackClimbingDeck`, `debug_stackSummitBeta`, `debug_giveSummitBeta`, `debug_setSharedObjectives`, `debug_endGameSoon`, `debug_stackPersonalObjectives`, `debug_stackAssetDeck`, `debug_giveAssets`, `debug_discardSummitBeta`, `debug_forceDie`, `debug_redrawStartingSpread`, `debug_frameworkCheck`. The successful call that reloads is 1b (again in 1g); the refusal is in 1g.
    - **1d. The board renders from `view.php`** (U3). Player tabs and the spectator tab show the desert board with the three shared objectives, the pitches, and the face-down Headwall pitches, the same as a table before the move. `view.php` reads `getGlobalVariable` and `loadPlayersBasicInfos` through `$this->game`, which is now the namespaced class.
    - **1e. The Portaledge piles at setup: the output of the four closures**, before anything is drawn from the Portaledge (so before 1h).
      - What setup does [C]: `setupNewGame` splits the shuffled asset deck by `card_type_arg` into Gear 22–37, Face 15–21, Crack 1–7 and Slab 8–14 (the skill of each id in `material.inc.php`: 16, 7, 7 and 7 ids; 40, 28, 28 and 28 copies). It shuffles each array and moves the first 7 cards of each to the piles `portaGear`, `portaFace`, `portaCrack` and `portaSlab` (positions 0–6). Then `drawStartingSpread()` runs from what is left.
      - What a player can see [C]: `getAllDatas` sends only `empty_portaledge`, the piles with no card (none at setup). `firstascent.js` draws each pile as one card back. When the page loads in `selectPortaledge` or `resting`, the panel opens by itself and the piles listed there are hidden; otherwise the panel opens through "Show Portaledge". Card faces and counts never reach the client.
      - So a wrong filter shows in the client in two ways only: a PHP error at setup (a pile with fewer than 7 cards leaves an undefined key), or a hidden pile after F5 in `resting` (a pile with no card). A card of the wrong skill, or a wrong count of 7 or more, shows only in the database or in a draw.
      - Check, in "Go to game database" (the link below the game area, [D] Tools doc:34), with the table's SQL tab:
        ```
        SELECT card_location, COUNT(*) AS n, MIN(card_type_arg) AS lowest, MAX(card_type_arg) AS highest
        FROM cards_and_tokens WHERE card_location LIKE 'porta%' GROUP BY card_location;
        ```
      - Expected: four rows, each with n = 7. The ranges are bounds: each pile's lowest and highest `card_type_arg` fall within its range, and need not equal its ends. The ranges are `portaCrack` 1–7, `portaFace` 15–21, `portaGear` 22–37 and `portaSlab` 8–14. A different n, a lowest or highest outside its range, or a fifth row is a finding.
      - Second query: `SELECT COUNT(*) AS n FROM cards_and_tokens WHERE card_type='asset';`
      - Expected: n = 124 [C], the sum of `number_in_deck` in `material.inc.php` (Gear 40, Face 28, Crack 28, Slab 28). Without the material, setup creates no asset cards (`'nbr' => null`, inferred) and raises no error of its own: in the first attempt only the endless Spread loop showed it [S].
    - **1f. S-smoke step 1.** Character selection (each player confirms), then the Rack Up draws. Expected: the same as before the move; the spectator's log follows; no new console error and no `[FA …]` warning.
    - **1g. Lucky Chalkbag set-up, in round 1's `climbOrRest`, before the climber chooses a pitch.** Z is the player who will climb.
      - `debug_giveSummitBeta(11, Z)`: succeeds, and Z's window reloads by itself [S]. After the reload Z holds Lucky Chalkbag.
      - Run it again with the same arguments: the refusal. "Unexpected error" with `Summit Beta token 11 is already in the hand of player <Z's id>` [C]; the page does not reload and nothing changes [S].
      - `debug_stackClimbingDeck("11")`: card 11 (`choss_pile`) is drawn next. Its option B is "Lose 1 Water and gain 1 Face Card", an automatic Portaledge draw [C, `material.inc.php`].
      - `debug_forceDie(3)`: just before the roll, with no other roll in between.
      - After any successful call, press F5 in the other tabs before acting there (only the calling window reloads [S]).
    - **1h. S-smoke steps 2 and 3, with the Lucky Chalkbag use (`dieLog`).** The other player rests (the `resting` state).
      - (added) The resting player's Portaledge draws: each card taken from a pile is of that pile's skill. From the design discussion, not the code; a mismatch is a finding.
      - Z climbs a pitch that lacks exactly one required Asset and risks it, as in P1.1 (b2) scenario 7d, which is the tested sequence [S].
      - The log shows `…forced to 3 (riskIt)`, and the title reads "may use a Summit Beta Token".
      - From Z's tab run `debug_forceDie(1)`. After the reload the -1 Card -1 Psych face and the title are still shown.
      - Z uses Lucky Chalkbag ("Reroll Risk Die?") and confirms. The log shows `…forced to 1 (confirmLuckyChalkbag)`, then `<Z> uses Lucky Chalkbag, rerolls a checkmark and successfully climbs the pitch`.
      - That last line is built by the nested function `dieLog`, called directly under the namespace. **If it appears, `dieLog` resolved.** Word §1.3's correction from this result. If instead "Unexpected error" appears, record its text exactly. The exception cancels the change, so Z can decline Lucky Chalkbag and play on.
      - Z then draws climbing card 11 and takes option B. Expected [C]: Water −1 and one Face Card added to Z's hand.
        - Z's own log ends with `gaining` and the drawn card's name: one of Mantle, Undercling, Layback, Gaston, Heel Hook, Pinch or Flag, the Face cards (`card_type_arg` 15–21, `material.inc.php`). That log line is Z's private notification `confirmClimbingChoiceLog` (`Game.php:2762`).
        - The number the server prints after the name is the drawn card's `card_type_arg`: `Game.php:2149` writes `[<name>(<number>)]` with `$portaledge_type_arg[0]`, which `Game.php:2147` sets from `$portaledge_draw['type_arg']`, and the Deck's `type_arg` is the `card_type_arg` column ([D] legacy Deck doc:67, :229). The client does not display it: `logInject` (`utils.js:1295`) replaces the bracketed text with a span that shows the name only (`getTooltipForLog`, `utils.js:996`). The number can be read in the notification text, which Studio's input/output section lists ([D] Tools doc:54).
        - This draw shows the Face pile's skill in the log.
    - **1i. S-smoke step 4.** Follow Phase, then Rerack. Expected: as before the move.
    - **1j. S-smoke step 5.** In round 2, F5 in `climbOrRest` in each player's tab and in the spectator's. Then have one player rest and F5 in `resting`: the Portaledge panel opens by itself and all four piles are visible [C]. Expected: no new console error and no `[FA …]` warning.
    - **U2's sample.** The actions Table 1 uses go through `firstascent.action.php` to the namespaced class: at least `confirmCharacter`, `confirmAssets`, `rest`, `confirmRequirements`, `riskIt`, `confirmLuckyChalkbag` and `confirmClimbingCardChoice` (7 of the 25). It is a sample, not a full list. The targeted checks for the sites the adaptation changed are 1b (class and path), 1e (the four closures), 1h (`dieLog`) and 1a (the trait loads by autoload).
  - **Table 2:** 4 players, forest board, one tab per player, its own table.
    - **2a.** The board renders from `view.php`: the forest board (more than 3 players) with its shared objectives, pitches and face-down Headwall pitches.
    - **2b.** Character selection: the characters are offered and each player confirms in turn.
    - **2c.** The first draws: each player's Rack Up draw, and the Spread refills. Expected: as before the move.
    - **2d.** The same SQL as 1e, with the same expectations (n = 7, each pile's lowest and highest within its range): the piles do not depend on the player count.
    - Then "Express stop".
  - **Table 3 (F13):** 2 players, one tab each, created after the deploy, since replays use the files archived at game start (§2.4, [D] Replay doc:9–13). Run it last: the table really ends, and Studio saves can't be restored after the end.
    - **3a.** Character selection and Rack Up as usual. Open the browser console on a tab that will stay open to the end.
    - **3b.** Round 1, Climb Phase: A rests (the `resting` state), B climbs one pitch (a plain climb; the climbing card as drawn). Then the Follow Phase and Rerack.
    - **3c. The refusal.** `debug_endGameSoon` for A, who hasn't climbed: "Unexpected error" with `Player <A's id> has not climbed a pitch` [C]; the page does not reload and nothing changes [S]. The debug popin lists the table's player names as links that fill in the id.
    - **3d. The warning.** `debug_endGameSoon` for B, who has exactly one climbed pitch (§6.2): it succeeds, B's window reloads, and the log shows `Debug warning: player <B's id> has climbed one pitch: with no available pitch, the bail highlight looks up pitch_0_border and throws` [C text, S behavior from P1.1 (b1) scenario 8]. Run 3c and 3d between B's first and second climb.
    - **3e. Round 2.** B has one Rope left and climbs again; an available pitch exists, so the bail highlight is not reached. The final-round banner ("This is the final round!") appears [C]: `notif_confirmRequirements` adds it when the climber's `pitch_tracker` reaches 9 entries (`utils.js:2292–2298`), and a page load adds it when any tracker has 9 entries (`firstascent.js:1451–1457`). A takes any action. The Climb Phase and Follow Phase complete; there is no Rerack (`RULES.md` p. 13).
    - **3f. The end.** Final scoring runs; the end-of-game scores and statistics appear; the table ends.
    - **3g. The replay of the finished game.** The docs under `misc/docs/bga/` don't say how to open a replay on Studio: the Game replay page says only that replays work on Studio since December 2020 and that there may be a delay, and the Game.js page mentions "replay from move #20" (Game.js doc:2124). I don't know the path.
      - Expected (F13, §8.1): the replay runs from the start, through A's rest in round 1, to the end, with no `[FA animation fallback]` warning and no new console error. Not [S] for this build: this is the check.
  - **Order, and the state windows.**
    - Table 1: 1b, 1c and 1e need only a finished setup; 1e comes before 1h, the first Portaledge draw. 1g needs round 1's `climbOrRest` (Rack Up done) and ends before Z picks a pitch. `debug_forceDie(3)` comes last in 1g, and `debug_forceDie(1)` comes after the 3 has been rolled, in 1h.
    - Table 3: 3c and 3d need B to have exactly one climbed pitch, so they fall between 3b and 3e. 3c needs A to have no climbed pitch, which holds until A climbs.
    - No step hides another's check: the frameworkCheck line is in the log before the other debug calls, and the DB query runs before any draw changes the piles.
  - **Sites reviewed in code only** (never fire on Studio):
    - `feException` → `\Bga\GameFramework\VisibleSystemException` in `zombieTurn`: reached only for a zombie in an unsupported state. Reading the old defaults as "visible" is **[inferred]**.
    - `\BgaSystemException` → `\Bga\GameFramework\SystemException` in `isPlayerZombie` (an id that isn't at the table) and in the guard of `debug_goToState` (production only, like the other guards).
    - The class name `\Bga\GameFramework\SystemException` is checked against `_ide_helper.php` (line 2326) and the docs, not run. `VisibleSystemException` has run in the refusals [S].
  - **What the checks settle** (recorded in `progress.md` when run): U1 is avoided by deleting the root file, and 1b shows which file loaded. U2 by Table 1. U3 by 1d and 2a. Expected: identical behavior.
- **Repros:** T24 resolved; checks U1–U3.
- **Carries (D9):** F13.
  - **T23 is dropped** (Jonathan's decision of 2026-10-30). The item, the SQL strict-mode game-creation fix, comes from a forum post from 2020, and Jonathan judges the issue benign. That is his judgement, not a verified fact; the cause was never traced (`DECISIONS.md`, D9).
  - **F13:** the replay check above. P1.3 repeats it. The replay check failed on the existing client in P1.2 (3g): see Status.
- **Studio after:** playable. Delete on Studio: `firstascent.game.php`, `modules/utils.php`. Fresh table.

**P1.3 Globals on `bga->globals`** (S)
- **Status:** done. Committed: `9fa97f4` (`tool:`, `debug_globalsShape`) and `5caa754` (`struct:`: `getGlobalVariable`/`setGlobalVariable` on `bga->globals`, `global_variables` dropped from `dbmodel.sql`, the B2 side effect). Playtested on Studio by Jonathan (reported 2026-11-11) on list v3: shortened games on T1, T4, T5, T6 and T2, then T3 and a rerun of it. Details in `progress.md` (2026-11-11).
  - **Done when:** met. Nothing reads or writes `global_variables`: the only mention left is the explanatory comment at `UtilTrait.php:41` (at `5caa754`). On Studio the table is gone and `bga_globals` holds the 53 expected rows (step 1).
  - **U7:** checked (§1). The re-run of `debug_globalsShape` after the deploy matches the U7 run: 65 of the 66 lines kept from the U7 run are identical, and case 30's W line now reads `é`; cases 32 and 33's W lines equal their F lines. This session's own check covers the 66 U7 lines kept on disk; the design discussion's covers all 37 cases' F and W lines, cases 22–24 included, against its own copy of the U7 lines Jonathan pasted in session 1.
  - **Results:** steps 0–15 as expected apart from the findings below. Undo (step 8) restored every value; a `zz_savepoint_bga_glob…` table is on Studio, and both Studio-save restores went without incident. Not checked: the type of `bga_globals`' `value` column (it no longer matters: the U7 run and the re-run show the key order unchanged), step 14's personal-objectives order (U7 covers the key order), and 13b's gap-list path in play (T6's `players_met` lost the correct id, not the first-listed one; U7 case 24 and the harness cover the gap list).
  - **F13: passed** on a rerun table (a new T3-shaped table without a refused debug call): both replays reached the end. The first T3 (table 1002510) froze in both replays at round 3's second `climbOrRest`, where a refused `debug_endGameSoon` had been tried. That is a finding about a refused debug call in a replay (`BGA_PITFALLS.md`), not about P1.3. The rerun's consoles weren't saved; the first T3's are in `D:\Documents\BGA Studio\p1-3-replay-trial-1\`.
  - **Findings, none caused by P1.3 as far as can be told** (`TODO.md`): the spectator's log misses card 15 B's choice line; card 9 B discards early (already listed); two spectator hangs (`resource_tracker` is undefined for a spectator); a Bionic Woman plain climb without the risk message (for Jonathan to classify); a hang in the Permanent Asset discard animation; `objectives_2_for_log` in `Game.php:6376`.
- **Scope:**
  - Run the U7 check first (a Studio-only `debug_globalsShape()`).
  - Reimplement `getGlobalVariable`/`setGlobalVariable` (`utils.php ~32–48`) on `$this->bga->globals` [Game.php doc:247–347], keeping both return shapes that the `$asArray` flag selects today.
  - Drop the `global_variables` table from `dbmodel.sql`.
  - **Side effect:** removes the unescaped-JSON SQL (B2, §5.4); noted in the commit message.
- **Files:** `modules/php/UtilTrait.php`, `modules/php/Game.php`, `dbmodel.sql`.
- **Done when:** nothing reads or writes `global_variables`.
- **Playtest:** S-smoke, plus:
  - a "all players gain from the Portaledge" climbing card (`portaledgeAll`);
  - risk it;
  - bail.
- **Repros:** F13 re-checked (D9): the replay of a new game created after the deploy, with a rest, from each seat, runs to the end with no new console error and no `[FA animation fallback]` warning other than the expected ones (below). `[FA missing element]` warnings are expected in a replay (the replay fix, `4e82116`); record which fired.
  - **Expected `[FA animation fallback]` warnings** (display-only; `TODO.md`): Bomber Anchor's draw in the holder's own replay (five in the fix's second Studio trial), and trade in the trader's own replay.
- **Studio after:** playable; fresh table.

**P1.4 Notification, statistics and score APIs** (L, mechanical)
- **Status:** done. Committed: `89b8c32` (`struct:` notify calls on `bga->notify`, 129 sites), `c88c985` (`struct:` statistics on `bga->playerStats`/`bga->tableStats`, 98 sites) and `9e1784f` (`struct:` score writes on `bga->playerScore`/`playerScoreAux`, 8 sites), after session 1's `docs:` commit `e2cdad4`. Playtested on Studio by Jonathan (2026-11-18 to 2026-11-20) on list v3: tables T4, T1, T3, T2 and T6. Details in `progress.md` (2026-11-20).
  - **Done when:** met, by the tokenizer count at `9e1784f`: no live `self::notifyAllPlayers`, `self::notifyPlayer`, `initStat`, `incStat` or `setStat` call and no SQL write of `player_score` or `player_score_aux` is left in `Game.php` or `UtilTrait.php`.
  - **Results:** list v3's steps as expected, apart from the findings below and Jonathan's deviations (`progress.md`).
  - **F13: passed on T6** (table 1006175), added to P1.4 by Jonathan's decision; it is not one of the plan's planned repeats. Both replays reached `gameEnd` with no `Uncaught`, `TypeError`, "During notification" or `[FA animation fallback]` line; `[FA missing element]` warnings (display-only): 5 in seat 0, 8 in seat 1. The T2 replay (table 1004734) threw in both seats at the second character confirm, because `debug_setAvailableCharacters` had changed the available characters without a notification (`BGA_PITFALLS.md`, Replays), not because of P1.4 (which changed no client code).
  - **The setup context of site 633 ran** (T2: The Elitist was drawn in `setupNewGame`).
  - **Not run:** site 6207 (Stonemaster; T2's steps 2.7–2.8 skipped by Jonathan's decision); site 6337 (no player scored a personal objective at any table; on T1 because of the finding below); `addZombie`, `crimperDrawsClimbingCards` and `confirmCrimperClimbingCard` (no table plays them; the evidence is the harness's per-site check); the 12 personal-objective statistics (no code writes them).
  - **Not confirmed by the results file** (not the same as not run): whether the Jesus Piece was used at 4.8 or 2.9; `passedClimbingCard`; `confirmBail`; card 24; the Phil-start lines; `water_spent` and `psych_spent` at `Game.php:1550`/`1551`; the ten shared-objective statistic names.
  - **Findings, none caused by P1.4 as far as can be told** (`TODO.md`): objectives 15 and 16 score the sum of the two types, not 2 + 2 (live on Production); the personal objective "Call it like you see it" counts one pitch per route type; the personal-objective tooltips in the log overlap their image; the sunny-pitch log line doesn't color the player's name; more on the spectator's missing card 15 B line; a click-time error in `onUndoSummitBetaPassive`.
  - **Studio after:** playable. Existing tables: not checked on Studio (no table from before the deploy existed); the code reading is in `p1-4-coverage-v2.md`, section 6.
- **Scope:**
  - `notifyAllPlayers` → `$this->bga->notify->all`; `notifyPlayer` → `->player` (129 sites: 126 in `Game.php`, the plan's earlier count, and 3 in `UtilTrait.php`).
  - `initStat`/`incStat`/`setStat` → `bga->tableStats`/`bga->playerStats` (98 sites). `playerStats->init` takes no player id [Game.php doc:1376–1389].
  - Raw `player_score` and `player_score_aux` SQL (8 sites) → `bga->playerScore`/`playerScoreAux` with a `null` message. That sends no extra notification [PlayerCounter and TableCounter doc:60], so the score display is unchanged.
- **Files:** `modules/php/Game.php`, `modules/php/UtilTrait.php`.
- **Done when:** no deprecated notify or stat calls remain.
- **Playtest:** a full 2-player game, or a game played on from a saved state near the end. The end-of-game scores and the statistics panel agree with the score tracker.
- **Studio after:** playable; existing tables still work.

**P1.5 PHP modernization sweep** (L, mechanical)
- **Status:** done. Committed: `42ba46d` (`struct:` `self::` → `$this->`, 179 sites), `8e4a6e0` (`struct:` the Deck from `bga->deckFactory`), `f925458` (`fix:` the `${var}` string of cards 15 and 24) and `aa7eaaf` (`fix:` the `i18n` key of the end-of-game objectives line), after session 1's `docs:` commit `19b9463`. Playtested on Studio by Jonathan (2026-11-21 to 2026-11-22) on list v4: tables E (an existing table), T1, T2 and T3. Details in `progress.md` (2026-11-22).
  - **Done when:** met, by the tokenizer count at `aa7eaaf`: no live `self::` token is left in `Game.php` or `UtilTrait.php`, and the Deck comes from the factory (`Game.php:39`).
  - **Results:** list v4's steps as expected, apart from the findings below and Jonathan's deviations (`progress.md`). Commit 2 (the Deck): setup, the first page load in all tabs, the four Portaledge piles at 7 and 124 asset cards passed; an existing table, created before the deploy, loaded and played (E2 to E4); the Portaledge refill (T3.5) and the auto-reshuffle (T3.6 to T3.8) ran as expected. Commit 4's branch ("scores objective 1 and held objective 2") was reached on T2 by W, not as planned; site 6337 (personal objective scoring, never run in P1.4) ran.
  - **Not run:** the Bail, undo and pass-card actions, Lucky Chalkbag, Bomber Anchor and Rerack tokens, the steal and add-token cards, Cool-headed Crimper, The Trifecta, Spider Stick and the Jesus Piece (not planned; the evidence is the harness's per-site check of all 180 sites: the list was planned to reach 109 of the 179 `self::` sites); and 3 sites no play can reach (`getActivePlayerColor`, which nothing calls, and `getTechniqueType`'s `getActivePlayerId` branch).
  - **Findings, none caused by P1.5 as far as can be told** (`TODO.md`): a duplicate card in a Portaledge draw ("Awesome view", card 66 A); a spectator freeze while characters are placed (`notif_dealOpponentObjectives`); card 29 B discards early (like card 9 B); more on the Portaledge refill animation; the empty Asset deck looks like a deck; more on the spectator's missing choice line for the 10 `$bespoke` choices (seen again on 15 B and 24 B).
  - **Studio after:** playable; existing tables still work (checked on table E, created before the deploy).
- **Scope:**
  - `self::` → `$this->` on instance methods (180 sites: the live `self::` tokens after P1.4, 168 in `Game.php` and 12 in `UtilTrait.php`; the earlier 310 was a line count (`grep -c`) at `6a7a44f`, which included 2 commented-out lines and counted a line with two occurrences once).
  - Deck through `$this->bga->deckFactory->createDeck('cards_and_tokens')` (`getNew` is deprecated in `_ide_helper.php ~2274`).
  - Check for fixed-length player id assumptions (T29). None found so far.
  - The `${var}` log string in `php:confirmClimbingCardChoice` (cards 15 and 24), in its own `fix:` commit. The corrected string gives the same log text (session 1's check, on PHP 8.4, for five inputs), contrary to this line's earlier wording that it "changes the log"; the English card name still reaches the log before the log's own placeholders see it (`TODO.md`).
  - The `i18n` key of the end-of-game objectives line (`Game.php:6376`: `'objectives_2_for_log'` → `'objective_2_for_log'`, the argument's name), in its own `fix:` commit. Not in the step's first Scope; added with Jonathan's approval (P1.5 session 1).
  - **Note for a later step (not P1.5):** `getActivePlayerName` is deprecated (`_ide_helper.php ~1465`: use `getPlayerNameById($activePlayerId)` with the `$activePlayerId` magic parameter, or `getPlayerNameByNo`). It has 70 calls (69 in `Game.php`, 1 in `UtilTrait.php`); P1.5 only converted them to `$this->`, and it is the only deprecated framework method still called in the two files (`getNew` was the other; `getCurrentPlayerName` appears only in a comment). Replacing it needs the magic parameter, which the autowired actions and the State classes' methods take (State classes doc: `onEnteringState(int $activePlayerId)`, `getArgs(int $activePlayerId)`). **Proposed [inferred; not part of any step yet]:** the 66 calls in the 22 action methods go in P1.6–P1.9, each with its action's `actX` rename; the 3 calls in `stNextCharacterSelect`, `stNextDraw` and `stPreGameEnd` go with the State classes (P2); the 1 call in `bespokeClimbingCard` (`UtilTrait.php`) goes with its caller `confirmClimbingCardChoice` (P1.8), which passes the name in.
- **Files:** `modules/php/Game.php`, `modules/php/UtilTrait.php`.
- **Done when:** no `self::` call to an instance method remains, and the Deck comes from the factory.
- **Playtest:** S-smoke.
- **Studio after:** playable.

**P1.5a Shared objectives 15 and 16: 2 + 2** (S, fix)
- **Status:** done. The `fix:` commit is `ee04c20` (after session 1's `docs:` commit `7caf327`). Playtested on Studio by Jonathan on 2026-11-23, on list v3: G1 and Table A passed (A3: 16 at 2 Crack + 2 Gear scored; A4: 15 at 3 Face + 1 Slab didn't; A5: 15 at 3 Face + 2 Slab scored). Table B was not run, by Jonathan's decision; its two cases (15 at 4 + 0, 16 at 3 + 1) are covered by the harness. One finding, not caused by P1.5a: climbing card 49 option A leaves the opponent's Summit Beta hand undefined on the client (`TODO.md`, card 49 entry; also in the legacy build; its fix step is to be decided). Details in `progress.md` (2026-11-23, P1.5a).
- **Scope:**
  - The two conditions in `stGrantPermanentAssets` (`Game.php:6203–6204` and `6221–6222`, at `cc522f4`): objective 15 (Stonemaster) scores when Permanent Face >= 2 and Permanent Slab >= 2, and 16 (Off-Width Aficionado) when Permanent Crack >= 2 and Permanent Gear >= 2. Until now each scored when its two types summed to 4, so 4 + 0 or 3 + 1 scored 8 points (`RULES.md` p. 12; `TODO.md`, Server bugs; found in P1.4).
  - Jonathan's rulings (2026-11-22): "2 + 2" means at least 2 of each (2 + 2, 3 + 2 and 2 + 4 score; 4 + 0 and 3 + 1 don't). Timing is unchanged: all shared objectives score as soon as they are achieved, and 15 and 16 keep scoring when the Permanent Asset is gained in the Follow Phase.
  - Nothing else changes: the 8 points, `players_met`, `score_tracker`, the three statistics and the notification's arguments (so no F13 replay check). No client change and no new debug function. The bug has no T, F or B id.
- **Files:** `modules/php/Game.php`.
- **Done when:** 15 scores only with face >= 2 and slab >= 2, and 16 only with crack >= 2 and gear >= 2, by the harness and the Studio playtest.
- **Playtest:** tables A and B (2 players and a spectator each; list v3, `progress.md`): A3 2 Crack + 2 Gear (16 scores), A4 3 Face + 1 Slab (15 doesn't), A5 3 Face + 2 Slab (15 scores), B3 4 Face + 0 Slab (15 doesn't), B4 3 Crack + 1 Gear (16 doesn't). 15 at exactly 2 + 2 is covered by the harness only. Played 2026-11-23: Table A only (A3, A4 and A5 as expected); Table B (B3 and B4) not run, by Jonathan's decision, the harness covering both cases.
- **Studio after:** playable.
- **Production:** most likely live on Production (Jonathan, 2026-11-22; not checked). No legacy hotfix for now (Jonathan's decision, 2026-11-22); the fix reaches Production at P7.4.

**P1.6–P1.9 Autowired actions**
- **Shared shape of each step:**
  - The `Game.php` method is renamed `actX` and gets typed parameters (`#[IntArrayParam]`, `#[StringParam(enum: …)]`, `bool`, `int`) [Game.php doc:810–922]. These replace `action.php`'s numberlist parsing.
  - The `possibleactions` entries in `states.inc.php` are renamed.
  - The `action.php` method is deleted.
  - The client call sites move from `this.checkAction` + `this.ajaxcall('/firstascent/firstascent/x.html', …)` to `this.bga.actions.performAction('actX', …)` [Game.js doc:838–907], sending arrays instead of comma-joined strings.
  - Client-sent player ids (`rest`, `passClimbingCard`, `confirmPermanentAssets`) are replaced by the magic `$activePlayerId`/`$currentPlayerId` [Game.php doc:801–808], in a separate `fix:` commit (B3). That is the whole of B3 in P1 (D7): every other `act*` input is validated against `$args` in the slice that owns it, with no later dedicated pass.
- **Files (each step):** `modules/php/Game.php`, `states.inc.php`, `firstascent.action.php`, `firstascent.js`.
- **Steps:**

  | Step | Actions | Size |
  |---|---|---|
  | P1.6 | `confirmCharacter`, `confirmAssets` (draw and Simul Climb), `rest`, `confirmTrade`, `confirmBail` | M |
  | P1.7 | `confirmRequirements`, `riskIt` (one shared parser for their seven arguments) | M |
  | P1.8 | `confirmClimbingCardChoice`, `passClimbingCard`, `undoClimbingCard`, `confirmCrimperClimbingCard`, `confirmAssetsForDiscard`, `confirmSelectedOpponent`, `confirmPortaledge` | M |
  | P1.9a | `confirmAddTokenToPitch`, `confirmAssetToAssetBoard`, `confirmStealFromAssetBoard`, `confirmChooseSummitBetaToken`, `confirmChooseTechniqueToken`, `confirmPermanentAssets` (B3's third client-sent player id) | M |
  | P1.9b | `confirmRerack`, `confirmEnergyDrink`, `confirmBomberAnchor`, `confirmLuckyChalkbag` (its entry takes no argument and the client stops sending `current_face`: see P1.9a's notes), `confirmRiskSummitBeta`; T26 | M |

- **P1.6 status:** done (2026-11-24). Session 1 (`docs:` commit `25a5ba9`) left the change in the working tree; session 2 made the three code commits from the reviewed diffs, after it: `d7119b7` `struct: autowired actions, group 1: confirmCharacter, confirmAssets, rest, confirmTrade, confirmBail (P1.6)`; `7d3f084` `fix: rest takes the active player's id from the framework, not the client (P1.6, B3)`; `dd39726` `struct: the active player's name from getPlayerNameById in the five autowired actions (P1.6)`. **Playtest:** list v2, 2026-11-24, one table (2 players and a spectator, 3 rounds), as expected: each of the five actions ran on the final code, with no game error or warning in any console (`progress.md`, 2026-11-24 "done" entry). **"Done when"** ("each listed action works in every state that allows it"): met by play for states 2 (`actConfirmCharacter`), 10 (`actConfirmAssets`, the draw) and 20 (Simul Climb, `actConfirmTrade`, `actRest`, `actConfirmBail`); for the 12 other states that allow `actConfirmAssets` it is met by the harness and the static checks, Simul Climb not having been played there (Jonathan's decision of 2026-11-23). **One finding, not caused by P1.6 as far as can be told:** after Simul Climb in the playtest, a phantom card stayed in `#deck_draw_1` for the drawer only; it is added to the `TODO.md` entry about the card drawn twice in a Portaledge draw and left in `#deck_draw_1` (no step assigned). **Studio after:** playable. Notes:
  - **The type rule (Jonathan, 2026-11-23; P1.7–P1.9 apply it).** `action.php` handed `Game.php` strings (from `explode` and from `getArg(AT_posint)`; Studio's `player_names_and_colors` global stores `"character"` as a string), but autowired parameters arrive typed. Each `actX` therefore converts its parameters **on entry** to exactly the types `action.php` produced, so the method body and everything it sends or stores are unchanged, types included: an int that `action.php` passed as a string becomes a string with `strval`, an int array becomes a list of strings with `array_map('strval', …)`, and an empty array (which arrives omitted, so `null`) becomes `[]` with `?? []`. A value the body already converts (`deck_assets`, through `intval`) stays an int. Attributes: `AT_posint` → `#[IntParam(min: 0)]`, `AT_numberlist` → `#[IntArrayParam]`, `AT_alphanum` → `#[StringParam(alphanum: true)]`, `AT_bool` → `bool`; no validation `action.php` didn't make. No notification's arguments change, so no replay check (F13); a harness checks it. A value that can contain a space is taken as a plain `string` and checked on entry with the legacy `AT_alphanum` rule (0-9a-zA-Z_ and space), refused with a `SystemException`, first in P1.7's `trifecta_selections`; P1.8 and P1.9 do the same.
  - **"Existing tables still work": not checked,** by D12 (§2.4): no table spans a deploy in this project. Production is released only when no alpha table is running, and on Studio Jonathan makes a new table after each deploy.
  - **`getActivePlayerName`:** the 6 calls of these five actions (of the 70: 2 in `confirmTrade`, 1 in each of the others) are replaced by `getPlayerNameById($activePlayerId)` in the step's third commit, with `int $activePlayerId` as the first parameter of each signature (a required parameter after optional ones makes PHP treat the optional ones as required). The other 64 stay for P1.7–P1.9 (the actions), P2 (the three state functions) and P1.8 (`bespokeClimbingCard`).
- **P1.7 status:** done (2026-11-24). Session 1 (`docs:` commit `0bed4c5`) left the change in the working tree; session 2 made the two code commits from the reviewed diffs, after it: `6ab72e6` `struct: autowired actions, group 2: confirmRequirements, riskIt (P1.7)`; `3bf93d3` `struct: the active player's name from getPlayerNameById in the two autowired actions (P1.7)`. **Smoke (stop A):** passed on 2026-11-24, a plain climb through `actConfirmRequirements` (`progress.md`, 2026-11-24 "in progress" entry). **Playtest:** list v3, 2026-11-24, one table (2 players, 2 rounds), as expected, with one deviation in T2: Jonathan set Z's hand in phpMyAdmin instead of with `debug_giveAssets` (`progress.md`, 2026-11-24 "done" entry). **"Done when"** ("each listed action works in every state that allows it"): `actRiskIt` is allowed only in state 20 and was played there (T2); `actConfirmRequirements` is allowed in states 20, 22 and 50 and was played in state 20 (T4, The Trifecta, with the value that contains a space). In states 22 and 50 the client never sends it (the dead entries P1.10 removes); what P1.7 changes there is the body, which now runs without its inner `checkAction`: in state 22 that was played (T2's climb completed there, through `confirmAssetsForDiscard`), in state 50 it is covered by the harness and the static checks. **"Existing tables still work":** not checked, by D12. **Studio after:** playable. Notes:
  - **The shape, and why (Jonathan's decision 1).** New public `actConfirmRequirements` and `actRiskIt` take typed parameters; one private helper (`requirementsEntryArgs`) rebuilds from them exactly the eight values `action.php` passed to the method, in the same order, and each entry calls the existing body with them. This helper is the table's "one shared parser": the framework now decodes the request, and the helper rebuilds the values `action.php` produced. The bodies `confirmRequirements` and `riskIt` keep their names and parameters, become `private`, and lose their inner `$this->checkAction(...)`. Every path into a body is already checked: the two entries by the autowiring, and the three internal callers (`riskIt` on a checkmark, `confirmAssetsForDiscard`, `confirmLuckyChalkbag`) each run their own `checkAction` first; a kept inner check would fail once `possibleactions` is renamed. The three internal callers, and the stored global `risked_requirements` that two of them spread, keep their shape byte for byte.
  - **The type rule** applies with ints, not strings, for `requirements` and `selected_tokens` (the body compares `requirements['psych']` with `===`): associative arrays of ints, `selected_resources` and `selected_summit_betas` lists of strings, `selected_hex` and `selected_pitch` strings, `extra_water` a bool. **The one exception to the attribute mapping:** `trifecta_selections` contains a space, so it is a plain `string` with the default `''`, checked on entry with the legacy `AT_alphanum` pattern `/^[0-9a-zA-Z_ ]*$/D` (the `D` modifier so that `$` doesn't also match before a final newline, which no client sends) and refused with `SystemException("Bad value for: trifecta_selections")`. An empty value and an omitted one both reach the body as `['']`.
  - **Dead entries left for P1.10:** the client sends these actions only from state 20, so the `actConfirmRequirements` entries in states 22 and 50 are dead after the rename; P1.10 removes them. `rollRiskDie('riskIt')` is a use-case label, not the action, and is not renamed.
  - **The client** no longer sends `dirtbag` and `bionic_woman` (the server never reads them; the two blocks that built them are removed, the Phil block between them is untouched). Whether the framework refuses undeclared arguments is UNVERIFIED.
  - **`getActivePlayerName`:** the 7 calls of the two bodies (4 in `confirmRequirements`, 3 in `riskIt`) become `getPlayerNameById(intval($player_id))` in the step's second commit (the bodies already set `$player_id = $this->getActivePlayerId()`, a string; `intval` makes the conversion explicit; the entries don't pass the magic `$activePlayerId`, because the `confirmRequirements` body is also reached from its three internal callers; P1.7 is the first step that converts a numeric string for `getPlayerNameById`). **After P1.7: 56 calls in `Game.php` + 1 in `UtilTrait.php` remain** (53 in the remaining actions, P1.8 and P1.9; 3 in state functions, P2; 1 in `bespokeClimbingCard`, P1.8), and `getPlayerNameById` has 13 calls. No `fix:` (B3) commit: neither action sends a player id.
  - **Testing and "done when":** harness (HEAD's `action.php` against the new entries, 1,918 comparisons, 25 mutants), static checks, the smoke stop and one Studio table on the final code with two climbs (a risk-it climb through state 22, and The Trifecta). The checkmark path and state 50 are not played; for state 50 "each listed action works in every state that allows it" is met by the harness and the static checks (state 22 is played). No replay check (F13): the eight values reaching the bodies are `===` identical, so no notification's arguments change. "Existing tables still work": not checked, by D12.
- **P1.8 status:** done (2026-11-27). Session 1's `docs:` commit `59eaac8` (2026-11-26) left the change in the working tree; session 2 made the three code commits from the reviewed diffs: `994c9bf` `struct:` `autowired actions, group 3: confirmClimbingCardChoice, passClimbingCard, undoClimbingCard, confirmCrimperClimbingCard, confirmAssetsForDiscard, confirmSelectedOpponent, confirmPortaledge (P1.8)`; `92b1589` `fix:` `passClimbingCard takes the active player's id from the framework, not the client (P1.8, B3)`; `7e9b13c` `struct:` `the active player's name from getPlayerNameById in six autowired actions and bespokeClimbingCard (P1.8)`. **Smoke (stop A):** passed on 2026-11-26, three requests through `actConfirmClimbingCardChoice`, `actConfirmSelectedOpponent` and `actConfirmAssetsForDiscard` (climbing card 25, states 21, 23, 22), with no `jesus_piece` key in the first (`progress.md`, 2026-11-26 "in progress" entry). **Playtest:** list v2, one table (2 players, 2 rounds): round 1, a Cool-Headed Crimper climb with `actConfirmCrimperClimbingCard` (state 60), `actUndoClimbingCard` and `actPassClimbingCard` (state 21, one climbing card, Rope sheath is cut); in the Rerack, W's rest through `actConfirmPortaledge` (state 33, `resting`, the six-value form); round 2, a climb resolving Whipper's second option through `actConfirmClimbingCardChoice` (21), `actConfirmSelectedOpponent` (23), `actConfirmAssetsForDiscard` (22) and `actConfirmPortaledge` (24). Played on 2026-11-27, as expected, with no red banner after the five-file deploy (`progress.md`, the "done" entry). Not played: the Bomber Anchor path (P1.9's T26), the other allowing states (the harness and the static checks), the dead entries (P1.10), and the Jesus Piece line in `bespokeClimbingCard`. **"Done when"** (each listed action works in every state that allows it): `actConfirmCrimperClimbingCard` (state 60), `actConfirmClimbingCardChoice` and `actPassClimbingCard` (state 21), `actConfirmSelectedOpponent` (23) and `actConfirmAssetsForDiscard` (22) were played in their one live state; `actConfirmPortaledge` in both of its live states, 24 and 33; `actUndoClimbingCard` in state 21, and in its other live states (10, 22, 23, 24, 27, 28, 29, 30, 31) it is covered by the harness and the static checks; in the other allowing states the client never sends these actions (the 26 dead entries, P1.10). **"Existing tables still work":** not checked, by D12. **Studio after:** playable. Notes:
  - **Files:** `modules/php/UtilTrait.php` is added to this step's files, for one line in the third commit (`bespokeClimbingCard`, `UtilTrait.php:744`). The plan's "Files (each step)" line lists four files.
  - **The shapes (Jonathan's decision 2).** Direct entries (P1.6's shape) for the five bodies with no internal caller: `actConfirmClimbingCardChoice`, `actPassClimbingCard`, `actUndoClimbingCard`, `actConfirmCrimperClimbingCard` and `actConfirmSelectedOpponent` are the bodies renamed, public, with typed parameters and no inner `checkAction`. Thin entries (P1.7's shape) for `confirmAssetsForDiscard` and `confirmPortaledge`, which `confirmBomberAnchor` (P1.9's action, unchanged) also calls: public `actConfirmAssetsForDiscard` and `actConfirmPortaledge` call a private helper (`assetsForDiscardEntryArgs`, `portaledgeEntryArgs`) that rebuilds the values `action.php` passed, then the body, which keeps its name and parameters, becomes `private` and loses its inner `checkAction`.
  - **The raw-string rebuild.** `confirmAssetsForDiscard` received the raw strings, not exploded lists (`action.php:46–56`), so its helper returns `implode(',', $x ?? [])` for the hand, board and tucked-number lists (the three are optional `#[IntArrayParam] ?array = null`, since the client omits an empty one) and `tucked_card_types` as sent. `confirmPortaledge` received the trimmed and exploded list, so its helper returns `[array_map('strval', $portaledge_to_draw)]`. `card_id` and `card_type` are `#[IntParam(min: 0)] int` turned back into strings with `strval`.
  - **The space rule, widened to underscores (decision 5), and the rule for P1.9 too:** any value that can contain a space or an underscore is a plain `string`, checked on entry with the legacy `AT_alphanum` pattern `/^[0-9a-zA-Z_ ]*$/D` and refused with `SystemException("Bad value for: <name>")`, because the framework's `alphanum` pattern is unknown and may refuse `_`. In P1.8: `tucked_card_types` (types joined by spaces), `opponent_id` (a player id, or `jesus_piece`) and `jesus_piece` (`'true'` or `'jesus_party'`), the last one checked only when present (`?string = null`; the body tests `if ($jesus_piece)`, so an absent value and a present one behave differently). The smoke showed that `performAction` omits an undefined value, so the body never sees the text `undefined`. **Still UNVERIFIED:** a present `?string` through the framework (left to the harness), and whether autowiring refuses undeclared arguments.
  - **B3.** `passClimbingCard` is the second of the three client-sent player ids (`rest` in P1.6; `confirmPermanentAssets` is P1.9's): `actPassClimbingCard(int $activePlayerId)` with `$player_id = strval($activePlayerId)` on entry, in the step's second commit; the first commit keeps the client's id (`#[StringParam(alphanum: true)] string $player_id`).
  - **`getActivePlayerName`:** the 39 calls in the bodies (13 in the choice body, 13 in `confirmAssetsForDiscard`, 9 in `confirmSelectedOpponent`, 2 in `confirmPortaledge`, 1 in `passClimbingCard`, 1 in `confirmCrimperClimbingCard`) plus 1 in `bespokeClimbingCard` are replaced in the third commit: `getPlayerNameById(intval($player_id))` in the four bodies that set `$player_id = $this->getActivePlayerId()` near their top, `getPlayerNameById($activePlayerId)` in `actPassClimbingCard`, and `getPlayerNameById(intval($this->getActivePlayerId()))` in `actConfirmCrimperClimbingCard` (which never sets `$player_id`) and in **`bespokeClimbingCard`** (`UtilTrait.php:744`, no signature change; its `$player_id` parameter is overwritten by the loops before that line, so it isn't used). This differs from the proposal at line 688 above (that `confirmClimbingCardChoice` pass the name in), which was marked inferred and isn't part of any step; line 688 is not edited. A script checked that no call can run after a `nextState` or another change of the active player (decision 8). **After P1.8: 17 `getActivePlayerName` calls remain in `Game.php`** (14 in P1.9's actions, 3 in state functions, P2) **and none in `UtilTrait.php`**; `getPlayerNameById` has 52 calls in `Game.php` and 1 in `UtilTrait.php`; `checkAction` has 11 calls in `Game.php`; `firstascent.js` has 11 `ajaxcall(` (P1.9's) and 15 `performAction(`.
  - **Dead entries left for P1.10:** of the 43 renamed `possibleactions` entries, 17 are live (the client sends the action from that state) and 26 are dead: `confirmAssetsForDiscard` in 10, 20, 21, 23, 24, 27, 28, 29, 30, 31, 33, 50 and 60 (live only in 22); `confirmPortaledge` in 10, 20, 21, 22, 23, 27, 28, 29, 30, 31, 50 and 60 (live in 24 and 33); `undoClimbingCard` in 60 (live in 10, 21 for the Cool-Headed Crimper only, 22, 23, 24, 27, 28, 29, 30 and 31). State 24's transition named `confirmPortaledge`, the notification names and `rollRiskDie('confirmClimbingCardChoice')` are not actions and are not renamed.
  - **Testing and "done when":** harness (HEAD's `action.php` against the new entries, 1,729 comparisons at each of three stages, 52 mutants at each), static checks (166 at stage 1, 169 at stage 2, 179 at stage 3), the names check, the smoke stop and one Studio table on the final code. No replay check (F13): the values reaching the bodies are `===` identical, and commit 3 changes only where the `player_name` argument's value comes from. "Existing tables still work": not checked, by D12.
- **P1.9a status:** done (2026-11-30). Session 1's `docs:` commit `5297201` (2026-11-28) left the change in the laptop's working tree, uncommitted; session 2 made the three code commits on the desktop from the reviewed diffs: `c91e995` (`struct: autowired actions, group 4a: confirmAddTokenToPitch, confirmAssetToAssetBoard, confirmStealFromAssetBoard, confirmChooseSummitBetaToken, confirmChooseTechniqueToken, confirmPermanentAssets (P1.9a)`), `2546a9c` (`fix: confirmPermanentAssets takes the current player's id from the framework, not the client (P1.9a, B3)`) and `cb5febd` (`struct: the active player's name from getPlayerNameById in five autowired actions (P1.9a)`). **Smoke (stop A):** passed on 2026-11-28, one request through `actConfirmAddTokenToPitch` (climbing card 2, state 27; `selected_pitch_id` `pitch_19_border` reached the plain-string entry), with no red banner (`progress.md`, 2026-11-28 "in progress" entry). **Playtest:** list v3, one table (2 players, no spectator), each of the six actions once from its state (27, 28, 29, 30, 31 and 42, the last by both players with different choices). **Played:** list v3 on 2026-11-30, one table, as expected apart from S7, which was not played (its action, `actConfirmAssetToAssetBoard`, was played in S3); no red banner after the four-file deploy (`progress.md`, 2026-11-30 "done" entry). **Done when:** each of the six was played in the one state that lists it (27, 29, 30, 28, 31 and 42; `actConfirmChooseTechniqueToken` and `actConfirmPermanentAssets` by both players, the latter with different choices). A Confirm with no token selected (`[0,0,0,0]`) was not played, because no Follow Phase called for one (round 1 offered nobody tokens, round 2's was S8, and the table stopped before round 3's); it is left to the harness, and P1.9b's playtest list includes one Follow Phase where a player offered tokens confirms none. "Existing tables still work": not checked, by D12. **Studio after:** playable. Notes:
  - **The split (Jonathan's decision 1).** P1.9 is two steps. P1.9a (this step): the six actions above. P1.9b (next): `confirmRerack`, `confirmEnergyDrink`, `confirmBomberAnchor`, `confirmLuckyChalkbag` and `confirmRiskSummitBeta`, with T26 (Bomber Anchor in `selectPortaledge` and `riskSummitBeta`, see "Repros" below). Same stop rule as P1.8: if a value can't be rebuilt exactly as `action.php` handed it over, stop and report.
  - **For P1.9b (Jonathan's decision 2, recorded here, not done in P1.9a).** `confirmLuckyChalkbag`'s entry will take no argument, and the client will stop sending `current_face`. The client sends `current_face`; `action.php:141–149` (at `14c0811`) also reads `button`, which the client never sends, and passes `($button, $current_face)`. The body (`Game.php:4896` at `14c0811`) takes one parameter, `$current_face` (so it receives `button`'s null), and never uses it: the reroll makes its own roll. P1.9b removes the parameter, so it leaves P1.10's scope (the dated note on P1.10's scope line).
  - **The shape.** Direct entries (P1.6's shape) for all six: none of the bodies has an internal caller, so each becomes the public `actX` itself, with typed parameters and without the inner `checkAction`, and any conversion at the top of the method: `actConfirmAddTokenToPitch`, `actConfirmAssetToAssetBoard`, `actConfirmStealFromAssetBoard`, `actConfirmChooseSummitBetaToken`, `actConfirmChooseTechniqueToken`, `actConfirmPermanentAssets`. The 6 `possibleactions` entries are renamed (states 27, 28, 29, 30, 31 and 42); the notification names are not actions and are unchanged; the six `action.php` methods are deleted (five remain, for P1.9b); the six client handlers move to `this.bga.actions.performAction('actX', …)`.
  - **The type rule and the space rule, as applied.** `AT_posint` values (`confirmChooseSummitBetaToken`'s three) are `#[IntParam(min: 0)] int`, turned back into strings with `strval`; `AT_alphanum` values without a space or an underscore (`asset_token_type`, `pitch_type_arg`, the board's `selected_resource`, the steal's `opponent_id`) are `#[StringParam(alphanum: true)] string`; `selected_pitch_id` (`pitch_<hex>_border`) and `technique_token_type` (`pain_tolerance`) are plain strings checked with `/^[0-9a-zA-Z_ ]*$/D` and refused with `SystemException("Bad value for: <name>")`. **The steal's `selected_resource` and `tucked_card_type`** are the same plain-string form, as `?string = null` with the check when present: the client sends exactly one of them as the empty string at every confirm, and the framework docs don't say whether `StringParam(alphanum)` accepts an empty string (UNVERIFIED). **`flipped`** is `?bool = null` (`action.php` passed null for a missing value; the body reads it, at `Game.php:4559` at `14c0811`). **`gained_assets_str`** becomes `#[IntArrayParam] array $gained_assets` (the client sends the four counts as a list) rebuilt as `[]` when `implode(',', …)` is exactly `'0,0,0,0'`, otherwise the list of strings. The harness (`progress.md`) compares every value `===` with what `action.php` passed.
  - **B3.** `confirmPermanentAssets` is the third and last client-sent player id (`rest` in P1.6, `passClimbingCard` in P1.8): `actConfirmPermanentAssets(int $currentPlayerId, …)` with `$player_id = strval($currentPlayerId)` on entry, in the step's second commit (state 42 is `multipleactiveplayer`, so the magic parameter is `$currentPlayerId`, not `$activePlayerId`); the first commit keeps the client's id (`#[StringParam(alphanum: true)] string $player_id`). The client stops sending `player_id`. That is the whole of B3 in P1 (D7).
  - **`getActivePlayerName`:** the 8 calls of the six bodies (1 in `confirmAddTokenToPitch`, 2 in `confirmAssetToAssetBoard`, 2 in `confirmStealFromAssetBoard`, 1 in `confirmChooseSummitBetaToken`, 2 in `confirmChooseTechniqueToken`) become `getPlayerNameById(intval($player_id))` in the four bodies that set `$player_id = $this->getActivePlayerId()` before their first name call, and `getPlayerNameById(intval($this->getActivePlayerId()))` in `confirmAddTokenToPitch` (which never sets `$player_id`; no signature change), in the step's third commit. A script checked that no call can run after a `nextState` or another change of the active player (positive controls: four mutated copies). **After P1.9a: 9 `getActivePlayerName` calls remain in `Game.php`** (6 in P1.9b's actions, 3 in state functions, P2) **and none in `UtilTrait.php`**; `getPlayerNameById` has 60 calls in `Game.php` and 1 in `UtilTrait.php`; `checkAction` has 5 calls in `Game.php`; `firstascent.js` has 5 `ajaxcall(` (P1.9b's) and 21 `performAction(`.
  - **Dead entries left for P1.10:** none from these six. Each of the six names was in exactly one state's `possibleactions`, the state the client sends it from. P1.9b's names in the same states (`confirmRerack`, `confirmEnergyDrink`, `confirmBomberAnchor` in states 27 to 31) stay as they are for P1.9b and P1.10.
  - **Testing and "done when":** harness (HEAD's `action.php` against the new entries, 1,963 comparisons at each of three stages, 71 mutants at stage 1 and 74 at stages 2 and 3), static checks (192 at stage 1, 200 at stage 2, 215 at stage 3), the names check, the smoke stop and one Studio table on the final code. No replay check (F13): the values reaching the bodies are `===` identical, and commit 3 changes only where the `player_name` argument's value comes from. "Existing tables still work": not checked, by D12. **Not played** (covered by the harness and the static checks): the steal's tucked branch and an absent `flipped`; the refusals of the plain-string check.
- **P1.9b status:** done (2026-12-01). Session 1's `docs:` commit `21220ad` (2026-11-30) left the change in the desktop's working tree, uncommitted; session 2 made the two code commits on the desktop from the reviewed diffs in the working tree: `84413f0` (`struct:` `autowired actions, group 4b: confirmRerack, confirmEnergyDrink, confirmBomberAnchor, confirmLuckyChalkbag, confirmRiskSummitBeta (P1.9b)`) and `938c701` (`struct:` `the active player's name from getPlayerNameById in four autowired actions (P1.9b)`). There is no `fix:` commit: none of the five sends a player id. **Smoke (stop A):** passed on 2026-11-30, one request through `actConfirmBomberAnchor` in `climbOrRest` (2 cards discarded, 2 drawn; the lists went as `discard_ids[]` and `portaledge_to_draw[]` keys, the first Studio record of Bomber Anchor through `IntArrayParam`), with no red banner after the four-file deploy (`progress.md`, 2026-11-30 "in progress" entry). **Played:** list v3 on 2026-12-01, one table (2 players, no spectator), as expected, with these deviations: only `Game.php` was deployed (the other three files were already on Studio from the smoke, which was commit 1's build); W needed no `debug_giveAssets` in S4; in S6 Z traded 3 Gear cards for a Slab and used The Overstoker's Psych substitution, which the list forbids; in round 3 W rested instead of climbing and Z's climb was not stacked (Pocket Bacon, option A). No red banner (`progress.md`, 2026-12-01 "done" entry). **Done when:** each listed action was played in the states the list reaches: Rerack in 20 and 50, Energy Drink in 24 and 20 (once in each), Bomber Anchor in 20, 24 and 50, Lucky Chalkbag and Continue (`actConfirmRiskSummitBeta`) in 50 (their only state), and `actConfirmPermanentAssets` with no token selected (`[0,0,0,0]`, left over from P1.9a) in 42; the other allowing states of Rerack, Energy Drink and Bomber Anchor are covered by the harness and the static checks (`progress.md`, 2026-11-30 "in progress" entry). One new finding, the log order for Bomber Anchor in `riskSummitBeta` (`TODO.md`, "Client bugs"), for P5.10. "Existing tables still work": not checked, by D12. **Studio after:** playable. Notes:
  - **The shape (Jonathan's decision 3).** Direct entries (P1.6's shape) for all five: none of the bodies has an internal caller, so each becomes the public `actX` itself, with typed parameters and without the inner `checkAction`, and any conversion at the top: `actConfirmRerack`, `actConfirmEnergyDrink`, `actConfirmBomberAnchor`, `actConfirmLuckyChalkbag`, `actConfirmRiskSummitBeta`. 44 `possibleactions` entries are renamed (the three any-time tokens in each of states 10, 20, 21, 22, 23, 24, 27, 28, 29, 30, 31, 33, 50 and 60, and the other two in state 50); the notification names and `rollRiskDie('confirmLuckyChalkbag')` are not actions and are unchanged; the five `action.php` methods are deleted (only `__default` remains, for P1.10); the five client handlers move to `this.bga.actions.performAction('actX', …)`. `actConfirmBomberAnchor` still calls P1.8's private bodies `confirmAssetsForDiscard` and `confirmPortaledge`, unchanged.
  - **The type rule, as applied.** The three `AT_numberlist` values are `#[IntArrayParam] ?array = null` (the framework omits an empty list): `reracked_assets` is rebuilt as `['']` when empty or absent, otherwise `array_map('strval', …)`; `discard_ids` as `implode(',', … ?? [])` (the raw comma string `action.php` passed, as P1.8's `assetsForDiscardEntryArgs` does); `portaledge_to_draw` as `array_map('strval', … ?? [])`. No value can hold a space or an underscore, so P1.8's plain-string rule has no use here. No validation that `action.php` didn't make. The harness compares every value `===` with what `action.php` passed. That an empty list arrives as an absent key is read in the framework docs, not seen (UNVERIFIED); the forms give `action.php`'s value for `null`, `[]` and an absent key alike.
  - **`confirmLuckyChalkbag` takes no argument** (Jonathan's decision, 2026-11-28, recorded in P1.9a's notes): `action.php` read `button` (never sent) and `current_face` and passed both; the body took one parameter and never used it (it rolls its own face). The client stops sending `current_face` and no longer builds it (one line removed, with the `die_wrapper` read it needed: the old handler threw before sending if `die_wrapper` had no last child, the new one doesn't [inferred]). This item leaves P1.10's scope.
  - **`getActivePlayerName`:** the 6 calls of the four bodies that have one (2 in `confirmRerack`, 1 in `confirmEnergyDrink`, 1 in `confirmBomberAnchor`, 2 in `confirmLuckyChalkbag`) become `getPlayerNameById(intval($player_id))` in the step's second commit (each body sets `$player_id = $this->getActivePlayerId()` before its first name call and never assigns anything else to it; no signature change). A script checked that no call can run after a `nextState` or another change of the active player, directly or through the 41 methods that do (positive controls: 7 mutated copies). **After P1.9b: 3 `getActivePlayerName` calls remain in `Game.php`** (the state functions, P2) **and none in `UtilTrait.php`**; `getPlayerNameById` has 66 calls in `Game.php` and 1 in `UtilTrait.php`; `checkAction` has no call left in `Game.php`; `firstascent.js` has no `ajaxcall(`, 26 `performAction(` and 2 `this.checkAction(` (not these five).
  - **Dead entries left for P1.10:** none found. Rerack, Energy Drink and Bomber Anchor are sent from each of the 14 states (each state's `onEnteringState` case calls `enableSummitBetaTokens`; state 23's call is conditional on `climbing_card_type || this.risk_it`, which holds on every road into it that was read), Lucky Chalkbag and Continue from state 50 [inferred, read not played]. `confirmJesusPiece` (state 50) has no method and stays in P1.10's scope.
  - **Findings for P5.10** (read at `aa4b1fd`, in `TODO.md`, not fixed here): Continue in state 50 after a climbing card's roll does nothing (`face_rolled` is set only by the risk-it path); a stale `face_rolled` after Lucky Chalkbag; an undefined `$available_assets` in Lucky Chalkbag's climbing-card branch. List v3 never presses Continue after a climbing card's roll.
  - **Observation for P5's re-entry work (D5), not a finding:** after the Bomber Anchor both players' consoles show one `Leaving state` / `Entering state` pair for the state they are already in, with no server transition. The same pair is in P1.5 and P1.6 consoles, from before autowiring, so it is not caused by P1.9b; what triggers it is UNVERIFIED (`progress.md`, 2026-11-30 "in progress" entry).
  - **Testing and "done when":** harness (HEAD's `action.php` against the new entries, 637 comparisons at each of two stages, 39 mutants at stage 1 and 45 at stage 2), static checks (144 at stage 1, 162 at stage 2), the names check, the smoke stop and one Studio table on the final code. No replay check (F13): the values reaching the bodies are `===` identical, and commit 2 changes only where the `player_name` argument's value comes from. "Existing tables still work": not checked, by D12. `p1-9a-harness\` was not on the desktop, so the harness was built from P1.8's and the names check from P1.9a's description.
- **Done when:** each listed action works in every state that allows it.
- **Playtest:** each action at least once in its usual state. Each any-time Summit Beta token once in `climbOrRest` and once in another state, set up with `debug_stackSummitBeta`.
- **Repros:** P1.9b, which converted Bomber Anchor's action, ran T26 (Bomber Anchor in `selectPortaledge` and `riskSummitBeta`) for the first time on 2026-12-01, in its playtest list v3 (S3 and S6). Bomber Anchor worked in both states, with one finding: the log order in the player's own tab in `riskSummitBeta` (`TODO.md`, "Client bugs"), which stays for P5.10.
- **Studio after:** playable; existing tables still work.

**P1.10 Delete `action.php`; remove dead entries** (S)
- **Scope:** remove:
  - `action.php`;
  - the possible actions that have no handler: `selectCharacter` (`states ~32`), `confirmJesusPiece` (`~279`), state 97's `selectPortaledge`;
  - `confirmLuckyChalkbag`'s unused parameter (`action.php ~388` passes two arguments, `php ~4832` takes one). **Note (2026-11-28):** P1.9b removes it (Jonathan's decision, recorded in P1.9a's notes). **Done in P1.9b** (commit `84413f0`, 2026-12-01): the entry takes no argument and the client no longer sends `current_face`, so this item has left P1.10's scope.
- **Files:** `firstascent.action.php` (deleted), `states.inc.php`, `modules/php/Game.php`.
- **Done when:** no action file exists, and a new table launches and passes S-smoke.
- **Checks:** U17.
- **Studio after:** playable. Delete on Studio: `firstascent.action.php`.
- **Note (2026-11-28):** P1.10 must find a way to tell whether `firstascent.action.php` is gone from the game server, not only from the workspace (U17; §1.7, item 3). Done (2026-12-01): P1.10's probe C checked the game server's files with `is_file()` (U17's row).
- **P1.10 status:** done (2026-12-01). Session 1's `docs:` commit `bf90c58` (2026-12-01) left the change in the desktop's working tree, uncommitted and unstaged (`firstascent.action.php` deleted; `states.inc.php`, `modules/php/Game.php` and `firstascent.js` changed); session 2 made the two code commits on the desktop from the reviewed diffs in the working tree: `ce79cf1` (`struct:` `delete firstascent.action.php, now that every action is autowired (P1.10)`) and `ed40f16` (`struct:` `remove dead possible actions, the unreachable testEnd state and a duplicate case label (P1.10)`). There is no `fix:` commit. **Smoke (stop A):** 2026-12-01, two tables (U17's probe below); the table after the deletion launched and S1 passed. **Playtest:** list v1, 2026-12-01, one table (2 players, no spectator), as expected: the climb through `actConfirmRequirements` (20), Whipper through `actConfirmClimbingCardChoice` (21), `actConfirmSelectedOpponent` (23), `actConfirmAssetsForDiscard` (22) and `actConfirmPortaledge` (24), `actUndoClimbingCard` in 23 and in 22, Risk it then Continue in 50, Rest, Simul Climb in 20, and `actConfirmPortaledge` in 33; no request was refused. **"Done when":** "no action file exists" holds in the repo, in the workspace and on Studio's game server (probe C; U17's note below); "a new table launches and passes S-smoke" holds (table 1015063, on the final code; table 1014653, on commit 1's build, launched and passed S1). **Studio after:** playable. Notes:
  - **U17: result (corrected 2026-12-01).** The trace line `Complete reinitialization of board game` was written by a table before the deletion (1011653), after the deletion with no upload (1014653) and after a three-file upload (1015063). Session 1 read that as outcome (ii), "U17(b) failed, U17(a) open", with the weakness that the text is BGA's template text [inferred]. **That reading was wrong:** it rested on the line coming from `firstascent.action.php`, and three Studio-only probes between the two sessions showed it does not [inferred]. Probe A (a file with changed trace text) and probe B (a file naming a view that doesn't exist) changed nothing visible, and the old line was still written; probe C (a Studio-only debug function that calls `is_file()` on the game server) found `firstascent.action.php`, `firstascent.game.php` and `modules/utils.php` absent from the game folder and five control files present, after the file had been deleted from the workspace and other files uploaded since. So **U17(b) passes on Studio** (a file deleted from the workspace leaves the game server, at least once a later upload rebuilds the bundle; with no later upload: not known) and **U17(a) is answered** (the game runs with no action file on the game server while the legacy view is in use). Production is not shown: not known, for P7.4. Session 1's entry stays as history; the probes and the readings are in `progress.md`, the 2026-12-01 P1.10 "done" entry.
  - **The entries removed (decision 6).** 31 `possibleactions` entries, each checked against the client's send sites first: `actConfirmRequirements` in 22 and 50; `actConfirmAssetsForDiscard` in 10, 20, 21, 23, 24, 27–31, 33, 50 and 60; `actConfirmPortaledge` in 10, 20, 21, 22, 23, 27–31, 50 and 60; `actUndoClimbingCard` in 60; `selectCharacter`; `confirmJesusPiece`; state 97's `selectPortaledge`. After: 87 entries in 29 states. `actConfirmAssets` is live in all 14 of its states (the same enabling path as Rerack, Energy Drink and Bomber Anchor), and Bomber Anchor calls the private bodies, not the actions: confirmed.
  - **Decisions 3 to 5.** `onSelectCharacter` checks `actConfirmCharacter` (`firstascent.js:3037`), the same state and active player (played: no message on click). State 97 (`testEnd`) and state 98's `testEnd` transition are removed; nothing but `debug_goToState` reached them. The second of two `case 10:` labels in `stNextDraw` is removed, and so is the stale comment `Game.php:890` (Jonathan's answer, 2026-12-01).
  - **Testing.** Static checks with a mutation test (stage 1: 8 mutants; stage 2: 35; all killed, controls pass); no replay check (the diff changes no notification); no existing-table check (D12); the smoke and the playtest above. Not played: the removed entries, the `notifwindow` page (untested, UNVERIFIED), `actConfirmAssets` in 12 of its 14 states and `actUndoClimbingCard` in 8 of its 10.
  - **Findings** (in `TODO.md`, "Client bugs"; not fixed here): setup's `this.checkAction('drawAsset', true)` (`firstascent.js:1202`) is always false, and an uncaught `TypeError` in `closePopup` seen once in W's console (candidate for P5.1).

#### Phase P2: server State classes (thin; legacy names; same ids and transitions)

**Shared shape of each step:**
- One class per state in `modules/php/States/` [States doc:18–68], with:
  - the same id, type, `name: '<legacy name>'`, descriptions and `transitions`;
  - `updateGameProgression` as before;
  - `getArgs()` delegating to the existing `argX`;
  - `onEnteringState()` delegating to `stX`;
  - `#[PossibleAction] act…` methods delegating to the `Game` methods;
  - a `zombie()` that ports the matching `zombieTurn` branch.
- The entries are removed from `states.inc.php`.
- **Rules check per class** (§5): records only, no logic changes.
- **Files:** `modules/php/States/*.php` (new; P2.2 adds `modules/php/States/Traits/`), `states.inc.php`, `modules/php/Game.php`, `misc/docs/RULES_CHECK.md`.
- **Done when:** the converted states behave exactly as before, F5 works inside each, and the zombie check passes.
- **Playtest:** walk through every converted state, including F5 inside each one. Zombify a player in one converted active state.
- **Studio after:** playable; fresh table.

| Step | States (id) | Notes | Size |
|---|---|---|---|
| P2.1 | `characterSelection` (2), `nextCharacterSelect` (3) | First mix: checks U4 and U5 | S |
| P2.2 | `drawAssets` (10), `nextDraw` (11), `nextRound` (12), `resting` (33) | Introduces the trait for any-time Summit Beta actions (§3.1); checks the trait part of U6. **Note (2026-12-02):** P2.2 also introduces `States\Traits\UndoClimbingCardAction`, because `drawAssets` allows `actUndoClimbingCard` | M |
| P2.3 | `climbOrRest` (20), `nextClimb` (25), `riskSummitBeta` (50), `crimperClimbingCards` (60) | B7 is fixed in P0.2 once Studio confirms it, so `crimperClimbingCards` already lists `confirmAssets` and its class uses the full any-time trait. If B7 wasn't fixed in P0.2, the state keeps today's possible actions, Simul Climb's `confirmAssets` stays out of its class, and the fix is a separate `fix:` commit in P5.9. **Note (2026-12-03):** B7 was fixed in P0.2 (`512ce89`), so `crimperClimbingCards` already lists `confirmAssets` and its class uses the full any-time trait; P2.3 is one `struct:` commit (`7a77186`) | M |
| P2.4–P2.5 | All eleven states: `climbingCard` (21), `discardAssets` (22), `selectOpponent` (23), `selectPortaledge` (24), `portaledgeAll` (26), `addTokenToPitch` (27), `stealFromAssetBoard` (28), `addAssetToAssetBoard` (29), `chooseSummitBetaToken` (30), `chooseTechniqueToken` (31), `techniqueOpponent` (32) | One step (P2.4 and P2.5 merged, 2026-12-02) | M + M |
| P2.6–P2.7 | The Follow Phase and end states: `matchingTechniques` (40), `flagPermanentAssets` (41), `choosePermanentAssets` (42, multiactive), `grantPermanentAssets` (43), `flipPlayedAssets` (44), `preGameEnd` (98); then remove `states.inc.php`; remove `zombieTurn`; remove `Game.php`'s fallback `act*`/`arg*`/`st*` methods | One step (P2.6 and P2.7 merged, 2026-12-02). Debug state `testEnd` (97) removed; an end-game debug function replaces it (Q-T6). **Note (2026-12-01):** P1.10 removed `testEnd` (97) and state 98's transition to it (commit `ed40f16`), so this step no longer does. Checks the fallback part of U6 | M + S |

**Repros:**
- P2.2 and P2.6–P2.7 replay F13 as in P1.3 (a new game with a rest, from each seat, to the end).
- `RULES_CHECK.md` is already seeded with Jonathan's answers to Q-R1–Q-R8 (D11). The P2 classes check their states against it: P2.2 confirms that R-2 (the Rerack skip after a bail) is fixed in the ported code, P2.3 that R-1 (bail) is unchanged, and P2.6–P2.7 covers the Follow Phase items (R-3 New Rubber, R-7, R-8).

**P2.1 status:** done (2026-12-02): commits `9badf65` (`struct:` characterSelection and nextCharacterSelect as State classes) and `71b0422` (`struct:` read the active player's name by id in stNextCharacterSelect); details in `progress.md`.

**P2.2 status:** done (2026-12-02): commits `46ebe03` (`struct:` drawAssets, nextDraw, nextRound and resting as State classes) and `24c9c18` (`struct:` read the bailed player's name by id in stNextDraw); details in `progress.md`.

**P2.3 status:** done (2026-12-03): commit `7a77186` (`struct:` climbOrRest, nextClimb, riskSummitBeta and crimperClimbingCards as State classes); details in `progress.md`.

**P2.4–P2.5 status:** done (2026-12-04): commit `6f0ec76` (`struct:` the eleven Climb Phase sub-states as State classes); details in `progress.md`.

**P2.6–P2.7 status:** done (2026-12-05): commits `f83fd21`, `dd6dcd6` and `04a28b9` (three `struct:` commits: the six classes, the name line, `states.inc.php` and `zombieTurn` removed); details in `progress.md`. `Game.php`'s `act*`/`arg*`/`st*` methods stay (each is called by a class or trait) until P5. Every state is a class; states 1 and 99 are the framework's.

#### Phase P3: client switch to `modules/js`

**P3.1–P3.3 are one step** (the strict-mode declarations, the `gameui` sweep and the first `this.bga` sweep): one commit per former step, and one playtest, the union of the three playtest lines below. Studio is playable after the step. Each part keeps its scope, files and done criteria.

**P3.1 Strict-mode readiness** (S)
- **Scope:**
  - Declare the implicit globals (T32) with `let`/`const` at the scope of their first assignment. As found at `182bf69` (the undeclared-name scan of P3.1–P3.3):
    - `firstascent.js`: `climbing_card`, `sb_token`, `card_1_info`, `card_2_info`, `card_1`, `card_2` and `summit_beta_coords` (declared misspelled as `summmit_beta_coords`) in `setup`; `$titlebar_msg` (`onConfirmPitch`); `asset_board` (`notif_confirmCharacter`); `last_replacement` (`notif_confirmOpponentAssets`, `notif_confirmYourAssets`); `args` (`notif_confirmYourAssets`); `asset_ele`, `asset_id` (`notif_grantPermanentAssets`); `id`, `slot` (`notif_flipPlayedAssets`); `new_pitches` (`notif_revealHeadwall`); `player_name_span_copy` (`notif_matchingTechniques`, `notif_useSpiderStick`); `start_pos`, `end_pos`, `x_diff`, `y_diff` (`notif_confirmCrimperClimbingCard`).
    - `modules/utils.js`: `token` (`pitchTooltip`), `players_met` (`updateSharedObjectivesDisplay`), `args` (`portaledge`, `refillPortaledge`), `resources_copy` (`checkConfirmButton`).
  - `initRedoSB` and `finishRedoSB`, plain-called functions in `onSelectConversion`, stored `guidebook_temp_type` on their own `this` (`window`, undefined in strict mode): they store it on a local holding the game, captured at the top of `onSelectConversion`.
  - Three undeclared reads stay as they are (strict mode doesn't change a read; `TODO.md`): `type` (`onSelectResource`), `i++` (`notif_confirmStealFromAssetBoardOpponent`), `missing_requirements` (`utils.js` `updateRequirementsForSB`).
  - Replace bare element globals with `$()` lookups: `portaledge` (also in `onRestWaterPsych`, `notif_bomberAnchorCleanup` and `utils.js` `portaledgeOpponent`), `summit_discard`, `climbing_discard_90` (FREEZE "Other findings"), and `scorecard`, `scorecard_toggle`, `opponent_objectives_toggle` (`utils.js` `toggleScorecard`, `toggleOpponentObjectives`).
  - ES modules always run in strict mode, which makes assigning to an undeclared variable throw.
- **Files:** `firstascent.js`, `modules/utils.js`.
- **Done when:** a scratch scan finds no implicit or bare element globals.
- **Playtest:** S-smoke, a trade, a card-49 refill, a crimper turn.
- **Repros:** T32.
- **Studio after:** playable.

**P3.2 Free utils.js from the global `gameui`** (L, mechanical)
- **Scope:**
  - `new bgagame.utils(this)`; the constructor sets `game`, a variable declared in the `define` factory: a closure, not `this.game`, because 8 sites run with a `this` that isn't the utils object (`DECISIONS.md`, "P3.1–P3.3: how the client sweeps are done").
  - `gameui` → `game` by whole word throughout `modules/utils.js` (334: 333 in code, 1 in a comment).
  - `firstascent.js`'s 50 uses of `gameui`: the 48 directly in a method become `this`; the 2 in `initRedoSB` and `finishRedoSB` use the local captured in P3.1.
  - In the legacy file `game` *is* gameui, so behavior doesn't change.
- **Files:** `modules/utils.js`, `firstascent.js`.
- **Done when:** neither file refers to the global `gameui` in code.
- **Playtest:** S-smoke, a Summit Beta token from the hand, a Trifecta climb.
- **Studio after:** playable.

**P3.3 Framework calls through `this.bga`, part 1** (L, mechanical)
- **Scope:**

  | Legacy call | Current call |
  |---|---|
  | `this.player_id` (97 sites) | `this.bga.players.getCurrentPlayerId()` [Game.js doc:210] |
  | `this.isCurrentPlayerActive()` (39) | `this.bga.players.isCurrentPlayerActive()` [:230] |
  | `this.isSpectator` (7) | `this.bga.players.isCurrentPlayerSpectator()` [:216] |
  | `this.format_block` (181) | `this.bga.gameui.format_block` [:452] |
  | `this.addTooltipHtml` (23) | `this.bga.gameui.addTooltipHtml` [:1284] |
  | `this.scoreCtrl[id]` (7) | `this.bga.playerPanels.getScoreCounter(id)` [:1767] |

  `this.gamedatas` stays [:254]. Counts in `firstascent.js` at `182bf69`.
  - `modules/utils.js` makes the same calls through the closure: `game.player_id` → `game.bga.players.getCurrentPlayerId()` and so on (51 sites).
  - One exception stays, for parity: `utils.js`'s `this.player_id` in the Jumar check of `enableSummitBetaTokens` (`TODO.md`, P5.10).
- **Files:** `firstascent.js`, `modules/utils.js`.
- **Done when:** each legacy pattern in the table has zero remaining uses in code in either file, except the Jumar check.
- **Playtest:** S-smoke as a spectator and as each player; tooltips; scores.
- **Repros:** T29 (client side).
- **Studio after:** playable.

**P3.1–P3.3 status:** done (2026-12-06): commits `85c91ea`, `f155809` and `c466500` (three `struct:` commits: the implicit globals declared, `utils.js` freed from `gameui`, the first framework calls through `this.bga`); details in `progress.md`.

**P3.4 Framework calls through `this.bga`, part 2** (M)
- **Scope** (as decided in P3.4: every call goes through `bga.gameui`, the game object in the legacy file, so each site calls the same function; the API switches move to P5.1; `DECISIONS.md`, "P3.4: calls through `this.bga.gameui`; API switches to P5.1; handlers as callbacks"). Counts at `8f752b5`, `firstascent.js` + `modules/utils.js`:

  | Legacy call | Call after P3.4 | API switch, in P5.1 |
  |---|---|---|
  | `addActionButton` (80 + 4) | `this.bga.gameui.addActionButton` (deprecated but documented [Game.js doc:1805]) | `this.bga.statusBar.addActionButton` [:1949] |
  | `removeActionButtons` (18 + 2) | `this.bga.gameui.removeActionButtons` | `this.bga.statusBar.removeActionButtons()` [:2050] |
  | `confirmationDialog` (4) | `this.bga.gameui.confirmationDialog`, with its two callbacks | `this.bga.dialogs.confirmation(…).then(…)` [:1446–1463] |
  | `showMessage` (1) | `this.bga.gameui.showMessage` | `this.bga.dialogs.showMessage` [:1379] |
  | `updatePageTitle` (1) | `this.bga.gameui.updatePageTitle` [:1940] | `this.bga.statusBar.setTitle` [:1927] |
  | `this.notifqueue` (152) | `this.bga.gameui.notifqueue` [:1179] | — |
  | `restoreServerGameState` (8 sites) | `this.restoreActionBar()`, a new method next to `onUndoSummitBeta` whose body is `this.bga.gameui.restoreServerGameState();` | P5.1 replaces the mechanism in that one place |

  - The helper is needed because `restoreServerGameState` is documented for client states only [:188–190], and its use outside them is unverified (FREEZE Background 5). The `removeActionButtons()` calls next to the 8 sites stay where they are.
  - `utils.js` makes the same calls through the closure: `game.X(` → `game.bga.gameui.X(`.
  - The 69 `addActionButton` calls that name their handler by a method-name string (66 + 3) pass a callback: `'onX'` → `(evt) => this.onX(evt)`, `(evt) => game.onX(evt)` in `utils.js`. After P3.5, `bga.gameui` is not our `Game`, so a name would no longer resolve **[inferred]**. The 15 handlers that were already functions (14 + 1) are unchanged.
- **Files:** `firstascent.js`, `modules/utils.js`.
- **Done when:** each legacy pattern in the table has zero remaining uses in code outside the helper, and no `addActionButton` call names its handler by a string.
- **Playtest:** S-smoke, plus:
  - each no-transition flow: trade, Rerack, Energy Drink, Simul Climb, Bomber Anchor;
  - Undo Token;
  - the confirmation dialogs.
- **Studio after:** playable.

**P3.4 status:** done (2026-12-07): commits `64c6310` and `e7c6719` (two `struct:` commits: the framework calls through `bga.gameui` with the `restoreActionBar()` helper, and the action-button handlers as callbacks); details in `progress.md`.

**P3.5 The switch** (L review, syntax-only)
- **Scope** (as decided in P3.5; `DECISIONS.md`, "P3.5: members through `bga.gameui`; …"). Two commits; counts at `0a20d10`, `firstascent.js` + `modules/utils.js`:
  - **(a), in the legacy files:** the members both files still took from `gameui` go through `bga.gameui` (the game object there, by P3.3's probe): `getActivePlayerId(` (18 + 4), `checkAction(` (2), `clienttranslate_string(` (2), `disconnect(` (1), `instantaneousMode` (1, `utils.js`), `tooltips` (6, `utils.js`). The switches to `bga.players` and `bga.actions` are P5.1's.
  - **(b), the switch:** `git mv firstascent.js modules/js/Game.js` → `export class Game { constructor(bga) { this.bga = bga; … } }`; `git mv modules/utils.js modules/js/Utils.js` → `export class Utils`, the game in a module-level `let game`. Each `name: function (…) {` becomes `name(…) {` and each member's closing `},` becomes `}`: two changed lines per method (150 + 102). Indentation and comments unchanged.
  - Imports: `./Utils.js`, `./core/Log.js`, and `importEsmLib('bga-autofit', '1.x')` [BgaAutofit doc:22]. Counter needs no import [Counter doc:9]; the `ebg/core/gamegui` and `ebg/counter` dependencies go.
  - `setup` sets `this.gamedatas = gamedatas;` first: the framework's object, which it keeps up to date.
  - `modules/js/core/Log.js`, `installLogHooks(game)`, called from the constructor: the `dojo/aspect` hook, recreated with `bga.gameui` as `dojo.string.substitute`'s fourth argument (U12), and `bga.gameui.format_string_recursive` pointed at the game's, which is unchanged (U13). The deferral of pitch tooltips whose pitch isn't on the page yet (the replay fix, `4e82116`) stays in `logInject`, unchanged.
  - Two temporary `[FA P3.5]` console lines, at the top of `setup` and of `setupNotifications`; removed in P7 (`TODO.md`).
- **Files:** `firstascent.js` → `modules/js/Game.js`; `modules/utils.js` → `modules/js/Utils.js`; `modules/js/core/Log.js` (new, the subfolder module for the U12 check).
- **Done when:**
  - the game plays end to end;
  - log formatting works;
  - F5 works in every state;
  - the spectator view works;
  - no new console errors.
- **Playtest** (trimmed from the plan's, Jonathan's decision; `DECISIONS.md`):
  - S-smoke on 2 players without the spectator, played to the end, with the log and title-bar names (F10) and an F5 in each state group.
  - The finished game's replay from each seat (F13), with P1.3's criteria.
  - A 4-player table with a spectator, from setup through the first climb.
- **Repros:** F10 (log formatting), F13. Checks U10–U13.
- **Studio after:** playable. Deleted on Studio: `firstascent.js`, `modules/utils.js`.

**P3.5 status:** done (2026-12-07): commits `be907ae` and `c5de578` (two `struct:` commits: the members through `bga.gameui`, and the switch to ES modules with `core/Log.js`); details in `progress.md`.

#### Phase P4: client infrastructure (the freeze principles)

**P4.1 Animations module** (M) — design in §4.2
- **Scope:**
  - Port `utils.js:animationPromise ~225–359` and `moveToNewParent ~21–224` into `modules/js/core/Animations.js`, with the contract, the registry and the `event.target` check.
  - `Utils` keeps thin delegating methods, so the 146 `animationPromise` and 127 `moveToNewParent` call sites don't change yet.
  - Harness `misc/tests/animations.html`: 24 cases, C1–C24 (§4.2; the 2026-10-14 harness, scratch and never committed, was not found).
- **Files:** `modules/js/core/Animations.js` (new), `modules/js/Utils.js`, `misc/tests/animations.html` (new).
- **Done when:** the harness passes every case, and the playtest shows exactly one warning per forced fallback and none in normal play.
- **Playtest:** F1, F2, F6, F7, F8 (each continues, with exactly one warning), a normal full round (no warnings), a card-49 refill (T20; warnings compared with the legacy counts); F13: a replay of a new game with a rest, from each seat, as in P1.3 (no new console error, only the expected fallback warnings; `[FA missing element]` warnings recorded).
  - **As run** (the prompt's "The playtest" section): one playtest on the `struct:` and `fix:` commits together, not one per commit as §10 says (Jonathan's decision, 2026-12-07). Table 1, 2 players, replayed: full rounds with a rest and a climb, nothing hidden; T5 (the climber's tab) and T12 (the other player's tab); `debug_endGameSoon`, then F13 from each seat. Table 2, 2 players, one the Cool-Headed Crimper: F2 (trade, then rest), F1, F8, F6, F7 and T20.
- **Repros:** F1, F2, F6, F7, F8, F13; z-index leaks behind T5 and T12 (re-check).
- **Studio after:** playable.

**P4.1 status:** done (2026-12-08): commits `e04797d`, `6a56899` and `e89e8bb` (`struct:` the module and the delegators, `fix:` rule 6 and hook errors that settle, `tool:` the harness); details in `progress.md`.

**P4.2–P4.3 are one step** (the notifications module and the dev tools): one playtest, the union of the two playtest lists below. The U9 experiment and Jonathan's approval of the message wording (D6) stay. Each part keeps its scope, files and done criteria.

**P4.2 Notifications module** (M) — design in §4.3
- **Scope:**
  - `modules/js/core/Notifications.js`: the wrapper, the error policy, the in-flight registry and `setupPromiseNotifications({ handlers: [wrapper], minDuration: 1 })`. `minDuration: 1` keeps today's pacing, where handlers end when their animations end **[inferred]**.
  - **As built:** both handler forms (a promise form and a release form), the handler backstop (20 s, 30 s since P5.4 gate 2; re-armed while the tab is hidden) and the registry of the call in flight and the last 20 (§4.3).
  - At this step no handler has moved yet. The U9 experiment uses one Studio-only `debug_testNotif(mode)` (`UtilTrait.php`), with the modes `reject`, `hang`, `throw` and `stall`; it replaced the planned `debug_testNotifReject`. Its test handlers are registered only when `gamedatas.dev` is true.
  - **The failure message (D6):** when a wrapped handler fails, the player sees a short non-blocking message, besides the console error. Approved in this step (§4.3). The re-render waits for P5's model.
- **Files:** `modules/js/core/Notifications.js` (new), `modules/js/Game.js`, `modules/php/Game.php` (`getAllDatas`' `dev` flag), `modules/php/UtilTrait.php` (the debug function), `misc/tests/notifications.html` (new, the harness).
- **Done when:** the wrapper is in place, the experiment's result is recorded for `DECISIONS.md`, and Jonathan has approved the message wording.
- **Playtest:** the U9 experiment (§4.3); S-smoke; a wrapped test handler that throws shows the message once and the game continues.
- **Studio after:** playable.

**P4.3 Dev tools** (M) — design in §4.4
- **Scope:**
  - Server: `getAllDatas` gets `dev = (getBgaEnvironment() === 'studio')` (P4.2's commit), and a Studio-only `debug_snapshot()` (`UtilTrait.php`).
  - Client: `modules/js/dev/DevTools.js` is loaded with a dynamic import only when `dev` is true. It provides `faSnapshot()`, `faCheck()` and `faLog()`.
  - **For now** (§4.4): `debug_snapshot()` sends `getAllDatas()` without the static material, and `faCheck()` compares it with the DOM for a short list of display facts, not with a model; `faSnapshot()` leaves out the model summary (P5), the title owner and the open popups (P5.1).
  - §4.2's rule 7, its marker half (moved from P4.1): the user-hideable containers carry `data-fa-hideable` (`#portaledge` and `#climbing_slot` in the `.tpl`, `#crimper_display` in each of its three builds in `Game.js`), and when `dev` is true `core/Animations.js` warns `[FA hideable]` when an awaited animation starts under one, before or after `hooks.before`, once per class and container per page load. Its other half (re-show the container, or animate a clone in a fly layer) is component work in P5 (T21).
- **Files:** `modules/js/dev/DevTools.js` (new), `modules/js/Game.js`, `modules/php/UtilTrait.php`, `modules/js/core/Animations.js`, `modules/js/core/Notifications.js` (the event listener), `firstascent_firstascent.tpl`, `misc/tests/animations.html` and `misc/tests/notifications.html` (new cases).
- **Done when:** the three functions work on Studio, and the code loads none of them when `dev` is false (reviewed in code; production can't be tested from Studio).
- **Playtest:**
  - During F1, before P5.4: `faSnapshot()` shows either no pending wait or the fallback warning entry.
  - `faCheck()` in a calm state reports no differences.
- **Studio after:** playable.

**P4.2–P4.3 status:** done (2026-12-08): commits `c29b962`, `170d991` and `123e2cd` (`struct:` the wrapper, `tool:` the dev flag, `debug_testNotif` and the harness, `tool:` the dev tools, `debug_snapshot` and rule 7's warning); details in `progress.md`.

**P4.4–P4.6 Every handler behind the wrapper: a mechanical, timing-neutral move** (L each, split into chunks). One step: three commits, one per handler group, reviewed in chunks as before, and one R-full playtest at the end.
- **Shared shape:**
  - Each handler in the group is registered through the wrapper instead of `dojo.subscribe` + `setSynchronous`.
  - The wrapper passes the handler a `release` callback, and each of its `setSynchronousDuration()` calls becomes `release()`. The notification therefore ends exactly where it ends today, including in the handlers whose release sits inside an un-awaited `.then` chain.
  - Handlers that were never synchronous (six types) take the promise form, `(args, notif) => this.notif_<type>(notif)` (decision 2, 2026-12-08). The framework makes every registered type synchronous, so they now end when their handler returns, after the 1 ms minimum (`minDuration: 1`), not at once: not a visible change.
  - Nothing else in the handler bodies changes.
- **What the move already gives** (the wrapper, §4.3):
  - an exception anywhere in a handler is logged, and the queue continues;
  - a release that never comes (an awaited animation that never ends, or a branch that skips the release, F12) is cut off by the backstop, with a warning.

  So after P4.6 no handler can strand the queue silently, even before its body is cleaned up.
- **Not in these steps: async hygiene.** These three changes can alter timing, ordering or the error path (§4.3.1 marks which):
  - turning `.then` chains into `await`;
  - removing `new Promise(async …)` executors;
  - awaiting or explicitly detaching fire-and-forget work.

  **Decided (Jonathan, 2026-12-08; `DECISIONS.md`, "P4.4–P4.6: …"): defer each one to the slice that owns the handler.** Until then, a throw inside a `new Promise(async …)` executor, or after a release inside a `.then`, isn't seen by the wrapper at once: the call ends at the backstop instead, which is still bounded. It gets its own commit in the slice's sub-step (c), before the component move. §4.3.1 lists every handler and helper affected, what changes, and its slice. Why defer:
  1. P4 stays timing-neutral. Its review is a pattern check, and its playtest expects no visible change.
  2. The safety these changes would buy (no silent strand, bounded stalls) already comes from the wrapper in P4.
  3. What they still change is ordering and timing inside one domain's animations. That domain's slice playtests exactly those animations. Done in P4, the same handlers would be retimed now, and again when the slice rewrites them to render from the model.
  4. The remaining concurrency races (F11, T20) are domain bugs, best fixed with their component.

  **The alternative** is separate hygiene commits inside P4.4–P4.6, one per kind of change per group, each listing its handlers. Every handler gets clean sooner, at the cost of a timing playtest across all domains at once, and of redoing part of that work in P5.
- **Groups:**

  | Step | Handlers |
  |---|---|
  | P4.4 | Setup, drawing, climbing: `confirmCharacter`, `deal*Objectives`, `confirm*Assets`, `riskShowAssets`, `riskReturnAssets`, `confirm*Requirements`, `confirmBail`, `rollDie`, `retractRiskDie`, `drawClimbingCard`, `crimperDrawsClimbingCards`, `passedClimbingCard`, `confirmClimbingChoice*`, `cleanUpClimbOrRest`, `undoClimbingCleanup`, `revealHeadwall`, `passStartingPlayer`, `sunnyPitch` |
  | P4.5 | Portaledge, discards, cards: `confirmAssetsForDiscard*`, `confirmPortaledge*`, `automaticPortaledge*`, `confirmTrade*`, `updateWaterPsych`, `shareEffect*` (the card-49 release guard stays; the backstop bounds it until P5.4, F12), `climbingCards15And24*`, `confirmAddTokenToPitch`, `confirmAssetToAssetBoard*`, `confirmStealFromAssetBoard*`, `confirmSymbolToken*`, `summitBetaChoices`, `confirmChooseSummitBetaToken*`, `confirmCrimperClimbingCard` |
  | P4.6 | Summit Beta, follow, end: `confirmSummitBeta*`, `confirmRerack*`, `confirmEnergyDrink`, `bomberAnchorCleanup`, `discardJesusPiece`, `useSpiderStick`, `matchingTechniques`, `noMatchingTechniques`, `noPermanentAssets`, `grantPermanentAssets`, `flipPlayedAssets`, `preGameEnd`, the synchronous trackers; and the five types this table didn't name (decision 5, 2026-12-08): `debug`, `updateFinalPersonalObjectivesTracker`, `updatePlayerTokenTracker`, `addZombie`, `updatePlayerNamesAndColors` |

- **Ignore predicates:** they stay until each pair moves to `_private` in P5. With promise handlers no manual duration is needed, so an ignored notification can't lock the queue. **Settled (2026-12-08) by the framework's source:** `notifqueue.dispatchNotification` runs the predicate before `publish`, so an ignored notification never reaches its handler, and a synchronous one ends after 1 ms (`BGA_PITFALLS.md`, "Client"; FREEZE S5). **F9, shown (2026-12-10):** the per-type counts of every player tab and the spectator tab fit the predicates (`progress.md`).
- **Files:** `modules/js/Game.js`, and `modules/js/dev/DevTools.js` for `faDurations()`. `modules/js/notifications/*.js` and `modules/js/Utils.js` came off this line (decision 4, 2026-12-08): the handler bodies are about 6,150 lines that use `this` throughout, so moving them wouldn't be mechanical; P5 rewrites each handler into its slice's components anyway; and `Utils.js` has no release site.
- **Done when:**
  - every handler in the group goes through the wrapper;
  - no `dojo.subscribe`, `setSynchronous` or `setSynchronousDuration` remains for it;
  - its body differs from before only by `release()`.
- **Playtest:** R-full once, at the end of the step, for the three groups' domains. Expected: no visible change in timing or behavior.
  - **As run (2026-12-10):** R-full limited to what the step can change (Jonathan, 2026-12-08; a deviation from §8.3: no 4–5 players, forest board, phone, dark mode or tie, and not every character): table 1017008 (3 players and a spectator, replayed) and table 1015818 (2 players, the Crimper, a quit). Passed: no `[FA notif error]`, `[FA notif backstop]`, `[FA animation fallback]` or D6 message; F9's counts fit the predicates; all 65 sent types handled, four only in hidden tabs (declared gaps).
  - **N, the backstop's time:** measured with `faDurations()` (decision 8): the longest call with the tab visible throughout was 9,742 ms (`automaticPortaledge`, U14's Gear reshuffle, table 1015818), under 10 s, so `HANDLER_BACKSTOP_MS` stayed 20 s. It was close to the threshold, and 4–5-player games weren't measured (P7.3's R-full). **30 s since P5.4 gate 2** (Jonathan, 2026-12-22): 15.4 s for a rest with two refills and 19.3 s with three (Phil, The Portaledge hidden; measured at real speed in `misc/tests/portaledge.html`'s page).
  - **The log's formatting (a note from P4.2–P4.3):** the framework formats a notification's log line after it calls the handler, outside the wrapper (§4.3), so an error there isn't caught by it. The framework clones `args` with `structuredClone` and formats the log line only after the handler's synchronous part has run. So a moved handler that writes to `notif.args` before its first `await` changes its own log line, and one that puts a function or a DOM element into `args` makes the clone throw, which stops the queue. Check each moved handler for writes to `args`. **Checked (2026-12-08):** the legacy pass formats before the handler and gives the shown line; the framework's pass, after it, shows nothing; neither catches, so the move opens no new freeze path. The `args` check found two writes, both harmless (`progress.md`).
- **Repros:** F9 (the check above). F12 is now bounded by the backstop; fixed in P5.4 gate 2 (`8eee433`, `afa6b6f`).
- **Studio after:** playable.

**P4.4–P4.6 status:** done (2026-12-10): commits `d3f31e3`, `9566fa6`, `5d6191d` and `bb00f53` (`struct:` ×3, the three groups; `tool:` `faDurations()` and the install-once guard); details in `progress.md`.

#### Phase P5: domain slices

**Shared shape of each slice:**
- **Gates.** Each slice has two playtests, each a step-like gate with its own session(s) and list (`PROCEDURES.md`, "Step workflow"): **gate 1 = (a)+(b), gate 2 = (c)+(d)**, with (e)'s records written in gate 2. Commits stay one per concern, as before. A slice whose (a) or (c) needs several sessions (P5.6, P5.8) may still split its gate into sessions, but has one playtest per gate.
- **(a) Server service extraction** (verbatim-move protocol, §2.1) plus the rules check (§5). Gate 1.
- **(b) Server payloads and args** move to authoritative post-state and `_private` (§4.1), with the matching handlers adapted in the same step. No visual change. Gate 1.
- **(c) Client component and JS state classes;** handler internals render from the model. Gate 2.
  - First, the slice's async-hygiene changes from §4.3.1, in their own commits, each listing its handlers and what changes.
  - Every JS state class must survive leaving and re-entering the same state (§4.1.1, design rule 2).
- **(d) Bug fixes** for the slice's TODO items, one `fix:` commit per item. They include validating the slice's `act*` inputs against `$args` (B3, D7), in their own `fix:` commits. Gate 2.
- **(e) UX hand-off** (D10). The migration is parity only, so there are no `ux:` commits in P5; decided UX items are implemented in P8. If a decided or proposed item in `UX_CHANGES.md` would change this slice's component structure, the slice notes it in that entry's "Affected component" field so the component doesn't block it later. The records are written in gate 2.
- **Counters (D8):** a slice that owns a player-panel, round or phase counter builds it with PlayerCounter/TableCounter and `ebg.counter` (§7). **Not in P5.2** (C-6, 2026-12-14): P5.2 owns only the panels' construction and their first values, every update belongs to another slice, and an animated `ebg.counter` would break today's `Number(innerHTML)` reads (`Utils.js:2688–2715` and others), so the counters wait for the model (`ClientModel`, from P5.3). **Not in P5.3 either** (G2-3, 2026-12-15): P5.6 and P5.8 code reads the hand counter's text, so the hand counter becomes a counter in the slice that removes the last of those reads (P5.8).
- **Files:**
  - server: new `modules/php/Rules/<Domain>.php` and `modules/php/Model/<Name>.php`, plus `modules/php/Game.php` and the slice's `modules/php/States/*`;
  - client: new `modules/js/components/<Name>.js`, `modules/js/states/<State>.js`, the slice's `modules/js/notifications/<Domain>.js`, plus `modules/js/Game.js` and `modules/js/Utils.js`;
  - `firstascent.css` only in (d);
  - `misc/docs/RULES_CHECK.md`, `TODO.md` and `UX_CHANGES.md` for the records.
- **Client naming and shape (P5.2 gate 2, 2026-12-15; `DECISIONS.md`, "P5.2 gate 2: …"):**
  - **Components:** `modules/js/components/<Name>.js`, class `<Name>`, built in `Game`'s constructor as `this.<name>` (camel case: `this.playerPanels`, `this.characters`). Their setup methods are called from `Game.setup` where the code they replace ran, so the page's DOM writes keep their order; they keep no DOM references across calls, since an undo re-runs `setup`, not the constructor.
  - **Notification handlers:** `modules/js/notifications/<Domain>.js`, class `<Domain>Notifications`, constructed with the game and kept as `this.<domain>Notifications` (`this.characterNotifications`, `this.playerNotifications`). The handler makes the model writes (`gamedatas`); the DOM goes through the components. The registrations stay one table in `Game.setupNotifications`, the wrapper last, each calling the class's method.
  - **JS state classes:** `modules/js/states/<State>.js`, class `<State>`, constructed with `(game, bga)` and registered by name in `Game`'s constructor (`this.bga.states.register('characterSelection', …)`). The state's cases leave the game's `onEnteringState`, `onLeavingState` and `onUpdateActionButtons` in the same commit; its buttons are added in its enter through `StatusBar` (fact (n), `BGA_PITFALLS.md`, "Client": in an active-player state the bar is never rebuilt without the class's enter; a multiactive class adds them in `onPlayerActivationChange` too). Its leave closes whatever it opened (§4.1.1, rule 2). No field named `args` (fact (l)).
  - **The client model (P5.3, G2-2, 2026-12-15; `DECISIONS.md`, "P5.3: …"):** `modules/js/model/ClientModel.js`, class `ClientModel`, built in `Game`'s constructor as `this.model` and filled by `load(gamedatas)` from `setup`, so an undo reloads it. **The rule:** a field enters the model only when every write to it goes through the model; a field with writers outside it would go stale between their writes. P5.3 gate 2 puts the Spread and the hand counts in it, P5.4 gate 2 the Portaledge stack counts, and P5.5 the climbed hexes, the ropes, the climbers' positions, the Pitches' tokens and the Headwall's side; the hand and the discard top stay on `gamedatas`, written there from the draw's post-state, until their other writers' slices move them. **As built (P5.3 gate 2, 2026-12-21; decision 7):** the setters (`setSpread`, `setHandCount`) also write the `gamedatas` copies, so the model is their only writer while their readers still read `gamedatas`; a slice that moves the last reader of a copy drops that write.
- **Done when:**
  - the slice's playtest focus passes with no `[FA …]` warnings;
  - its TODO items are fixed or explicitly deferred by Jonathan;
  - its rules check is recorded;
  - its UX hand-off notes are recorded;
  - the moved legacy code is gone from `Game.js`/`Utils.js` and `Game.php`.
- **Studio after each gate:** playable.

| Slice | (a) Server | (b) Payloads | (c) Client | (d) Fixes | Playtest focus |
|---|---|---|---|---|---|
| **P5.1** Status bar and popups (cross-cutting) | Gate 1, alone (full rigor, one session): the re-entry check (§4.1.1, U18), before any slice relies on re-entry. **Done** (2026-12-12): re-entry has no side effect of its own | — | `StatusBar` (titles with an owner, `statusBar` buttons, counters and messages, `restore()`); the API switches P3.4 left (`DECISIONS.md`, "P3.4: calls through `this.bga.gameui`; …"): `addActionButton` → `statusBar.addActionButton`, `updatePageTitle` → `statusBar.setTitle`, `removeActionButtons` → `statusBar.removeActionButtons()` (both versions empty the whole bar, counters and messages included: fact (b), `BGA_PITFALLS.md`, "Client"), `confirmationDialog` → `dialogs.confirmation(…).then(…)` (the Bail and Permanent Assets dialogs add their own content to `.standard_popin > .clear` once it opens), `showMessage` → `dialogs.showMessage`, and the mechanism inside `restoreActionBar()`; `getActivePlayerId` → `bga.players.getActivePlayerId()` and `checkAction` → `bga.actions.checkAction()`, which P3.5 left on `bga.gameui` (`DECISIONS.md`, "P3.5: …"; the active id is a Number under both, so `notAZombie` at `Game.js:2189` is always true today: fact (f), `TODO.md`, owner P5.8); `OutsideClick` (one manager per popup instead of the single slot set from 20 sites at `9202096`, 16 in `Game.js` and 4 in `Utils.js`; `Utils.js:setupOutsideClickListener ~1427`); UX-6 (decided: a popup closes only on a click inside the game's area; the replay half is in `4e82116`; the live half is scheduled for gate 2, as its own `ux:` commit, G2-7); JS state-class scaffolding (none registered in P5.1: U14 is settled from the source, and the first class is P5.2's `CharacterSelection`, G2-8); the `.msg` observer (`Game.js` ~1749) goes; `faSnapshot()`'s title owner and its open popups with their outside-click registrations, deferred from P4.3 (§4.4). The review's Action Bar point (round information) is UX-2 in the register, implemented in P8. **Gates and sessions (G2-1):** gate 1 = the re-entry check alone (done); gate 2 = (c)+(d) under the lighter process, plus a harness and 2–3 mutants each for `OutsideClick` and `StatusBar` (new input-handling logic), probably two sessions and one playtest; its decisions are G2-2 to G2-9 (`DECISIONS.md`, "P5.1: …"). **Files:** the shared shape's, without `modules/js/notifications/<Domain>.js`: P5.1 owns no notification type and only changes calls inside handlers (G2-9). **As built (gate 2, done 2026-12-14; two sessions, three playtest tables):** `core/StatusBar.js` (`button`, `message`, `add`, `counter`, `clear`, `restore`; the game's titles through `setGameTitle`, with an optional suffix, `setTitle` and `setTitleHtml`, each recording the title owner; the title-bar observers installed once per page) and `core/OutsideClick.js` (`open(key, targets, close, options)`, `close(key)`, one `closeAll()` in `onLeavingState`; six keys, one per popup kind); the renames; 87 buttons through `button()`, whose `<button>`s keep the `<a>`s' look through three CSS rules (`BGA_PITFALLS.md`, "Client"); the 4 confirmations on `bga.dialogs`; UX-6's live half with option C (the reference card's registration counts `#generalactions` as inside the game's area); the harnesses `misc/tests/statusbar.html` and `outsideclick.html` | T6's two title-bar items, scoped to `html.dark` (G2-9); the "Giving Asset/s to" title (fact (h)), with the two "Stealing Asset from" titles; the `closePopup` TypeError (G2-6), at all six sites; the Bail dialog's icons; the Jesus Piece exemption (G2-7). **All done** in gate 2 | Every state's title and buttons; no-transition flows; every popup still closes on an outside click as before (UX-6's live half aside); the re-entry check (gate 1, done). Gate 2: lists v2 and v3, done |
| **P5.2** Setup, characters, player panels | `Setup` service (setup body, `initSharedObjectives`); `Players` model; rules p.4–5; Q-R6 (setup path). **Gates (decision 1, 2026-12-14):** gate 1 = (a), (b) and P5.2's four server fixes, a departure from the shared shape (the fixes touch only the code gate 1 moves); gate 2 = (c) and the client fixes (C-1). **Gate 1 done** (2026-12-15; one session, one playtest): `Rules\Setup` (`setupNewGame`'s body, `pickAvailableCharacters`, `initSharedObjectives`, `drawStartingSpread`; then `confirmCharacter` and `nextCharacterSelect`, which the State classes 2 and 3 call) `f09942c`, `56e77d1`; `Model\Players`, thin (`order`, `setCharacter`, `zombies`, `addZombie`) `b4a26b4`; the harness `misc/tests/starting_spread.php` `6fb40b7`; rules check: no rules finding | `getAllDatas` builder without side effects (B1); `player_order` computed (`php:stNextRound ~6506`). **Gate 1:** `getAllDatas` no longer writes `player_order`, and `stNextRound` takes `playersModel->order()` `4307cd0`; the `asset_discard` write stays until P5.3 (B1). No `StateView` here (P6.2's) | `Characters`, `PlayerPanels`; JS `CharacterSelection` (gate 2's decisions C-1 to C-10: `DECISIONS.md`, "P5.2: …"). **Gate 2 done** (2026-12-15; one session, one playtest; `DECISIONS.md`, "P5.2 gate 2: …"): `notif_confirmCharacter` async, in the promise form (§4.3.1, effect E) `c3c6463`; `components/PlayerPanels.js` `c4d3f8b` and `components/Characters.js` `a822968`; `notifications/Characters.js` and `notifications/Players.js` (`confirmCharacter`, `updatePlayerNamesAndColors`) `1a94588`; the JS state class `states/CharacterSelection.js` `7feba46`; the harness `misc/tests/characterselection.html` (12 cases, 5 mutants) `e1d45e4`. Not in P5.2: `ClientModel` and the D8 counters (C-6), and `bga.playerPanels.getElement` (decision 2: it returns a child of the panel, fact (o); `TODO.md`, owner P6.2) | **Gate 1:** Q-R6 (the Spread card goes to the discard pile at setup) `e64971a`; R-10 (the starting Spread drawn one card at a time, the last added replaced; the run-out) `649ec47`; R-13 (Phil's tokens at his Confirm) `ea390e1`; D7 (the character choice's input) `6aa3444`. T29: P5.2's own code has no player-id length assumption; its two open findings moved to P5.5 and P8 (§8.4). **Gate 2:** the cancel finding (C-9) `48cd567`; the spectator throw in `notif_dealOpponentObjectives` (C-8) `ba6a9c3`; the character board's jump (C-4) not reproduced, deferred by Jonathan | 2–5 players, both boards; spectator; zombie during selection; F5. **Gate 1:** list v1 (G1 from the repo in v2), passed. **Gate 2:** list v1, passed (tables 1026041 and 1028341). **Status:** done (2026-12-15) |
| **P5.3** Drawing (hand, Spread, deck) | `Drawing` service (`confirmAssets ~1007`, Spread refill, 4 of a kind), `Cards` model, `nextDraw`/`nextRound` logic (`php:stNextDraw ~5604`); rules p.5, p.11; Q-R2 (fixed in P0.2; regression check); Q-R6 (during-play path); the `asset_discard` mirror and `getAllDatas`' write of it (B1, left by P5.2 gate 1; `TODO.md`). **Gates (decision 1, 2026-12-15):** gate 1 = (a), (b) and P5.3's server fixes (the discard pile, B8, D7), as in P5.2; gate 2 = (c) and the client fixes (G2-1 to G2-7: `DECISIONS.md`, "P5.3: …"). **Gate 1 done** (2026-12-16; one session, one playtest): `Rules\Drawing` (`confirmAssets`, `nextDraw`, `finishDrawing`, `nextRound`; the trait's `actConfirmAssets` and the State classes 11 and 12 delegate) `a1c7752`; `Model\Cards`, thin (`spread`, `discard`, `checkSpread`) `981dd6c`; `debug_thinAssetDeck` `8a478d3`; the harness `misc/tests/drawing.php` `2db7a4b`; rules check: no rules finding (Q-R2 seen as fixed; Q-R6 decided: the code agrees) | `confirmOpponentAssets` + `confirmYourAssets` → one `notify->all` with `_private`; post-state: hand, counts, Spread, discard top. `ClientModel` arrives here, with these post-state payloads (P5.2's C-6). **Gate 1:** one `confirmAssets` with `_private` and `_merge_private` (the game's first; fact (p), `BGA_PITFALLS.md`), plus the post-state `asset_discard_top_card` and the drawer's `hand_assets`; the client's two handler bodies behind one dispatch `4029ab0`. `ClientModel` is gate 2's (G2-2) | `Hand`, `Spread`/deck; JS `DrawAssets`. **Gate 2** (G2-1 to G2-7): §4.3.1's P5.3 row first, in its own commit; `ClientModel` (G2-2); `Spread`, `Hand` and `DrawingNotifications` (G2-4); JS `DrawAssets` with `misc/tests/drawassets.html` (G2-5). **Gate 2 done** (2026-12-21; one session, one playtest; `DECISIONS.md`, "P5.3 gate 2: …"): §4.3.1's row, the draw handler in the promise form `f62bfe2`; `components/Spread.js` `3ddb890` and `components/Hand.js` `b49647b`; `notifications/Drawing.js`, with one `Spread.refill` for the two copies `eedf3f5`; `model/ClientModel.js` `468b70c`; the JS state class `states/DrawAssets.js` `bab6a6d`; the model in `faSnapshot()` and `faCheck()` `53a528d`; the harness `misc/tests/drawassets.html` (15 cases, 14 mutants) `c714d21` | T5 if still open; Q-R6 check: the replaced Spread card lands on top of the discard pile unless a card was discarded more recently; the Spread refill's landing on the forest board (`TODO.md`, from P5.2 gate 1). **Gate 1:** the discard pile instead of the `asset_discard` copy (B1) `1b521e7`; B8 `5d9b4ec`; D7, the draw's input `483c938`; the Q-R6 check done (no fix). **Gate 2:** T5 and the forest refill, measured first (G2-6); the dead `checkAction('drawAsset', true)` block (G2-5); `deckReshuffle`'s empty-discard read and a hidden tab's 4-of-a-kind discard (`TODO.md`). **Done:** a Spread draw's deselect `4191faa`; the reshuffle with an empty pile on the page `b1bffe1`; the discard pile after a draw (a hidden tab's 4 of a kind, the top card, the client's copy) `f46a81f`; Simul Climb after a deck selection `597595d`; the refill's landing `a36380e`; T5 `46d4032`; the dead block, with `bab6a6d` | Rack Up with 2–5 players; Rerack after a failed climb (draws 1), a rest and a bail; Simul Climb; deck reshuffle. **Gate 1:** list v1, passed (tables 1026971, 1023181, 1023481). **Gate 2:** list v1, passed (tables 1026474 and 1025674). **Status:** done (2026-12-21) |
| **P5.4** Portaledge (rest, trade, card draws, refills) | `Portaledge` service (`confirmPortaledge ~4008`, `drawFromPortaledge utils.php ~590`, `confirmTrade ~2029`, `rest ~2105`, `stPortaledgeAll ~5803`, `argResting ~5481`, `argSelectPortaledge ~5359`); rules p.7, 8, 11; Q-R5 (answered: R-5). **Gates (decision 1, 2026-12-21):** gate 1 = (a), (b) and P5.4's server fixes; gate 2 = (c) and the client fixes (G2-1 to G2-6: `DECISIONS.md`, "P5.4: …"). **Gate 1 done** (2026-12-21): commits `bccb935`, `a7a0989`, `9bdce47`, `d82b28c`, `72e17e6`, `af34427`, `df826e2`, `12e73fe`, `62b7ffa`, `55de429`, `824a4ba`; details in `progress.md`. **Gate 2 done; P5.4 done** (2026-12-22): commits `8eee433` to `c1b37d1` (six `struct:`, fourteen `fix:`, two `tool:`); details in `progress.md` | `confirmPortaledge*`, `automaticPortaledge*`, `confirmTrade*` → `_private`; post-state: Portaledge counts and empty flags, Water/Psych, hand. **Gate 1** `9bdce47`: `confirmPortaledge`, `automaticPortaledge`, `confirmTrade` and `shareEffect`, each merged, with `portaledge_counts` and `hand_assets` | `Portaledge` (popup, +/−, rest Water/Psych, refill and reshuffle animations, re-show before animating); JS `Resting`, `SelectPortaledge` | T19, T20, T21, T6 (resting numbers in dark mode) | F1, F2, F8: the Portaledge reappears and animates, no freeze, no warning; card 49; a refill from an empty stack |
| **P5.5** Board | `Board` model (`getAvailablePitches`, tile coordinates, pitch order, Headwall, Ledge, rope order, pitch tokens; `view.php` logic → `getAllDatas`); rules p.9, p.12 (Trifecta). **One gate (decision 1, 2026-12-22):** server and client together, one session, two playtests (the second for (v) and (w)). **P5.5 done** (2026-12-23): commits `56ee5f5` to `f7523c8` (nine `struct:`, ten `fix:`, four `tool:`); details in `progress.md`, decisions in `DECISIONS.md`, "P5.5: …". **As built:** `Model\Board` `56ee5f5`; the writes `climb` and `bail` `d813062`; `tiles()` for `view.php` `b099186` (`getAllDatas` gets it in P6.2); the unread keys and globals gone `88ef6ff`; `debug_setRoute` `5a9c45b`; the harness `misc/tests/board.php` `59c2f98` | Rope, meeple and Headwall post-state. **Done:** `ropes`, `positions` and `climber`, the reveal's `headwall`, `pitch_asset_tokens` `19218f4` | `Board` (pitches, ropes, meeples, routes, Ledge teleports, summit stacking). **Done:** the async hygiene `226918e`; the board in `ClientModel` `73fed8d`; `components/Board.js` `e0a2a4f`; `notifications/Board.js` `f8e75b7`; `faSnapshot()` and `faCheck()` `21277e0`; the harness `misc/tests/board.html` `50d87a9` | T25, without Zone (decision 5, which changes D8). **Done:** the ropes from the server's record `44b04b8`; the lower Ledge `8ed2942`; T25 `b6db620`; shared summits (R-33) `4a4fee9`; the bail's previous Pitch (R-34) `7d08c19`; the hidden Headwall `0728927`; the Pitches' tooltips `92d71b0`; T29's prefix compare `8cd041d`; the rope animation's landing `b9c8e82`; ropes edge to edge `f7523c8` | Headwall reveal; Ledge moves; 2+ meeples on a summit (forest board); second and third ascents. List v1, passed (tables 1020365, 1027006, 1020206); list v2, passed (tables 1024906, 1023216). **Status:** done (2026-12-23) |
| **P5.6** Climbing: requirements, risk it, bail, character abilities | `Climbing` service (`confirmRequirements ~1207`, about 600 lines, may take two sessions; `riskIt ~1810`; `confirmBail ~1996`); rules p.7, 9, 11, 15; Q-R1. **Two gates (decision 1, 2026-12-23):** gate 1 = the server, with its fixes; gate 2 = the client, two sessions and two playtests (G2-1 to G2-9: `DECISIONS.md`, "P5.6: …"; the rest: "P5.6 gate 2: …"). **Gate 1 done** (2026-12-24; one session, one playtest): commits `eda672a`, `da17ae3`, `a29858f`, `5b899b1`, `672ed99`, `af3f83a`, `e746793`, `7fc56f0`, `e70aa59`, `810928d`, `bc46fa6`; details in `progress.md`. **Gate 2 done** (2026-12-25; two sessions, two playtests), **P5.6 done:** commits `401b54e`, `50774d8`, `dad6b64`, `d9da913`, `239cb4f`, `88969fe`, `ea3bb07`, `399c521`, `485a4fd`, `8f445f0`, `0207750`, `28d8071`, `96c5fc1`, `02a1a49`, `daa7795`, `788edf4`, `42754cb`, `fcd993e`, `999f073`, `061a5df`, `ca804a9`; details in `progress.md` | Requirement data in `climbOrRest` args (**done**, `costs`, `a29858f`; the page reads it since `399c521`); `confirm*Requirements` → `_private` (**done**, one `confirmRequirements`, `5b899b1`); post-state: boards, resources, hand, trackers | `Requirements` (`utils.js ~2036–2276, ~4270–4621`; `js ~3259–4236`; abilities `js ~6503–7214`), `Trifecta`, `RiskDie`; JS `ClimbOrRest`: **done**, §3.2 | T8, T9, T10, T11, T13, T14, T16, T27, T28 (T8, T11 and T28 whole, with the four requirement tokens: decision 6). **All done.** Server: D7, R-20 and the others of gate 1, done; in gate 2 also three Climbing Cards' Psych (`42754cb`, `fcd993e`, `999f073`), ahead of P5.8, because the page offered climbs that the server refused | Every character's ability; second ascent; each risk-it outcome, including failure and retreat; Trifecta; bail; a spectator watching (T16) |
| **P5.7** Climbing-card display and crimper | `ClimbingCards` service part 1 (draw, pass `~4675`, undo `~4668`, crimper `~5127`); rules p.8, p.15. **One gate (decision 1, 2026-12-25):** server and client together, one session, one playtest. **P5.7 done** (2026-12-26): commits `383e1d6`, `350b9e6`, `4361d4b`, `9258962`, `dfb75d3`, `b2a91e4`, `78dfedb`, `457e851`, `35b4bbd`, `334c86e`, `85e008a`, `7b5fcb7`, `6a580db`, `3970b3a` (four `struct:`, nine `fix:`, one `tool:`); details in `progress.md`, decisions in `DECISIONS.md`, "P5.7: …". **As built:** `Rules\ClimbingCards` (`draw`, `confirmCrimper`, `pass`, `discardInPlay`, `undo`) `4361d4b`; a Crimper who quits while choosing (R-40) `9258962`; the check of the Crimper's choice (D7) `dfb75d3` | `drawClimbingCard`, `crimperDrawsClimbingCards`, `confirmCrimperClimbingCard`: payloads unchanged; `undoClimbingCleanup` is gone (`85e008a`) | `ClimbingSlot` (`utils.js ~2782–3150`, `js:onShowHideCard ~4236`), `CrimperDisplay`; JS `ClimbingCard`, `CrimperClimbingCards`. **Done:** the promise form `b2a91e4`; `notifications/ClimbingCards.js` `78dfedb`; the state classes `457e851`; the components, with `CardPopup.js` for what they share, `35b4bbd`. Also here: one rule for animations in hidden tabs (§4.2, rule 8) `383e1d6`, and the backstop's restart (§4.3) `350b9e6` | T7 (fixed before P5.7), T18 `35b4bbd`, T21 (crimper) `7b5fcb7`; the undo's page `85e008a`; a quit with cards up `6a580db`; the options worked out only in the active player's tab `334c86e` | F6, F7; both crimper choices; Undo Climbing Card; "Hide card" in a non-English language |
| **P5.8** Climbing-card effects | `ClimbingCards` service part 2 (`confirmClimbingCardChoice ~2120`, about 840 lines, split by effect family across two or three sessions; `confirmAssetsForDiscard ~2964`; `confirmSelectedOpponent ~3599`; `~4196–4664`; `stTechniqueOpponent ~5819`; `utils.php:bespokeClimbingCard ~719`); rules p.8. **Its first two fixes** (Jonathan, 2026-12-26; both older than P5.7; `TODO.md`): **(1)** a Card gained from a Climbing Card's option is shown: `confirmClimbingChoice` and `confirmClimbingChoiceOpponent` play the draw, with `hand_assets` in the private payload; **(2)** Undo Climbing Card doesn't take back hidden information (R-41): after Simul Climb or Bomber Anchor it goes back only to the moment after the token, the button is hidden while there is nothing to take back, and the server refuses what the page doesn't offer (after a die roll, and card 19). **Then the server's checks** (P5.7's decision 6): a pass, and that the chosen option can be paid, with the options' costs worked out on the server; with them, the Jesus Piece taken back in state 21, which leaves Confirm enabled | `_private` for each public/private pair; post-state | JS `DiscardAssets`, `SelectOpponent`, `AddTokenToPitch`, `AddAssetToAssetBoard`, `StealFromAssetBoard`, `ChooseSummitBetaToken`, `ChooseTechniqueToken` | T15, T17, T22 | Each card family (set up with `debug_stackClimbingDeck`); "all players" effects with 2–5 players; Jesus Piece. **A page harness** that compares the page after each option with the page after F5: `climbing_cards.php` compares only the server with the printed cards, and couldn't see fix (1)'s fault |
| **P5.9** Summit Beta I: hand tokens and no-transition tokens | `SummitBeta` service (`confirmRerack ~4719`, `confirmEnergyDrink ~4782`, Simul Climb, hand-token helpers); rules p.8 | Self-transition at the end of no-transition flows (D5), only in the states that §4.1.1 and the P5.1 check cleared; elsewhere the args-refresh fallback. B8 is fixed before `drawAssets` uses re-entry. `confirmRerack*` and `confirmSummitBeta*` → `_private` | `SummitBeta` (hand tokens; enabling from args; any-time flow framework; Used pile) | T1, T2, B8; the crimper display after Simul Climb in state 60 (`TODO.md`): **done in P5.7** (`35b4bbd`). B7 was fixed in P0.2 (`512ce89`) | F4 variants in `climbOrRest` and in other states; each no-transition flow in each of its 14 states; Rerack box on a phone; F5 mid-flow |
| **P5.10** Summit Beta II | `SummitBeta` service part 2 (`confirmBomberAnchor ~4805` with internal helpers split from the public sub-actions (B3); `confirmLuckyChalkbag ~4832`; `confirmRiskSummitBeta ~5066`; Jesus Piece; Spider Stick; New Rubber) | `bomberAnchorCleanup`; `riskSummitBeta` gets args carrying the die face, which re-entry needs (§4.1.1) | Bomber Anchor, Lucky Chalkbag, Jesus Piece flows (`js ~5639–6500`; Borrowed Rack, Jumar, Extra Water and Guidebook moved to P5.6 gate 2, 2026-12-23); JS `RiskSummitBeta` | T26 | F3, F5, F8; T26; each token in each state that allows it |
| **P5.11** Follow Phase and Asset Boards | `FollowPhase` service (`stMatchingTechniques ~5841`, `stFlagPermanentAssets ~6206`, `confirmPermanentAssets ~4698`, `stGrantPermanentAssets ~6297`, `stFlipPlayedAssets ~6245`), `AssetBoards` model (`utils.php ~278–407, ~815–874`); rules p.10–11, p.15; Q-R3 (New Rubber's handling), Q-R7 and Q-R8 (traced and fixed in P0.2; regression check with `misc/tests/technique_matching.php`) | Board post-state in follow notifications | `AssetBoard`; JS `ChoosePermanentAssets` (multiactive: `onPlayerActivationChange`) | T3, T12 | Techniques with tokens and wilds (Sendy Jammer); New Rubber; Young Prodigy's 3/5 slots; several Permanent Asset tokens at once; mobile |
| **P5.12** End game, objectives, scorecard | `EndGame`/`Scoring` service (`stPreGameEnd ~6529`, objective trackers); rules p.12–13 | `preGameEnd`; `getAllDatas` at game end | `Objectives` (trackers, opponents' objectives, scorecard) | T4 | Complete games with 2–5 players; each shared objective (`debug_setSharedObjectives`); a tie; F5 after the end; a replay (F13) |
| **P5.13** Log and tooltips | `Log` helper (`formatLogTitles` and the other log helpers) | — | `Log` (`utils.js:logInject ~1295`, `addTooltipsToLog ~1256`, tooltip builders `~996–1179`); the rebuilt log hook keeps the deferral of pitch tooltips whose pitch isn't on the page yet (`DECISIONS.md`, "Handlers that find an element missing") | F10 | Every log item type; player names containing `-`, and accents if Studio allows them (Q-T3; apostrophes can't occur in names); the replay log |

**P5.1 status:** done (2026-12-14): gate 1, commits `a4170aa` and `6a5d4f5` (2026-12-12); gate 2, commits `e51aab8` to `7dbc9e1` (five `struct:`, six `fix:`, one `ux:`, one `tool:`); details in `progress.md`.

**Sessions per slice (approx.) [estimate]** (how they were counted, and the old figures, are under the phase table in the Summary):

| Slice | Sessions | Slice | Sessions |
|---|---|---|---|
| P5.1 | 2–3 | P5.8 | 4 |
| P5.2 | 2 | P5.9 | 3 |
| P5.3 | 2 | P5.10 | 3 |
| P5.4 | 3 | P5.11 | 3 |
| P5.5 | 2 | P5.12 | 2 |
| P5.6 | 3 (done: 1 and 2) | P5.13 | 2 |
| P5.7 | 2 (done: 1) | **Total** | **33–34** |

#### Phase P6: layout built in JS

**P6.1 Templates module** (M)
- **Scope:** the `jstpl_*` templates (`tpl ~156–426`) become functions in `modules/js/core/Templates.js`; the `format_block` calls are replaced. The `.tpl` keeps only the base layout.
- **Files:** `modules/js/core/Templates.js` (new), `firstascent_firstascent.tpl`, the `modules/js` files that call `format_block`.
- **Done when:** no `format_block` call and no `jstpl_` template remain.
- **Playtest:** R-full visual pass.
- **Studio after:** playable.

**P6.2 Base layout from JS** (M)
- **Scope:**
  - The `.tpl` HTML (`tpl ~14–154`) and `view.php` logic move into `setup` via `this.bga.gameArea.getElement()` [Game.js doc:285–300].
  - `getAllDatas` provides shared-objective positions, tile coordinates, pitch order and the face-down Headwall. For the tiles, `Model\Board::tiles()` is ready (P5.5): per hex its place, its CSS number and its background position, a face-down Pitch only by its value. Send that, never `pitchOrder()`, which names the face-down Pitches. The shared objectives' positions are still in `view.php`.
  - Delete `.tpl` and `.view.php`.
  - Keep an element with the id `#FirstAscent_table_display` (tpl:14), or point the replay fix's click-outside rule at its replacement: that rule (`utils.js:setupOutsideClickListener`, `4e82116`) and UX-6 name the game's area by that id (`UX_CHANGES.md`, UX-6).
  - **Deferred from P4.3 (§4.4):** `debug_snapshot()` builds its snapshot with `StateView`, in place of `getAllDatas()` without the static material. The `data-fa-hideable` marker on `#portaledge` and `#climbing_slot` (`.tpl`) moves with them into the JS layout (§4.2, rule 7).
- **Files:** `modules/js/Game.js`, `modules/js/core/Templates.js`, `modules/php/View/StateView.php`, `firstascent_firstascent.tpl` and `firstascent.view.php` (both deleted).
- **Done when:** visual parity on:
  - the desert and forest boards with 2–5 players;
  - a phone viewport;
  - dark mode;
  - spectator view.
- **Studio after:** playable. Delete on Studio: `firstascent_firstascent.tpl`, `firstascent.view.php`.
- **Note (2026-12-01):** U17 was settled on Studio by P1.10's probes (`progress.md`, the 2026-12-01 P1.10 "done" entry): `firstascent.action.php` is gone from Studio's game server, and the game runs without it while the legacy view is in use. So P6.2 has nothing to wait for from U17. (How a Production build handles deleted files is not known, for P7.4.) The deletion of `firstascent.action.php` stays in P1.10 (outcome (iii) of its decision 2 did not happen).

#### Phase P7: cleanup and release preparation

Each P7 step leaves Studio playable. After P7.4, Studio holds the release candidate.

- **P7.1 Cleanup:**
  - the vestiges of toggle buttons (T30);
  - dead code, such as the `prevent_error_rentry` logic (FREEZE §5.3);
  - the commented testing blocks;
  - the compatibility facades left over from P4.
  - **Files:** any. **Done when:** a scan finds none of these left. No playtest of its own: its S-smoke check is part of P7.3's full regression.
- **P7.2 Metadata (optional):**
  - `gameinfos.inc.php` → `gameinfos.jsonc`;
  - a statistics review;
  - Studio's "Check project";
  - the zombie mode level (a pitfall in `BGA_PITFALLS.md`, to be confirmed against the BGA docs).
  - **Files:** `gameinfos.inc.php` → `gameinfos.jsonc`, `stats.json`. **Done when:** Studio reloads the configuration without errors, and "Check project" is clean.
- **P7.3 Full regression:** R-full, Studio's minified-JS test (U15), the replay check (F13, as in P1.3), mobile, dark mode, zombies.
  - **Files:** none, except fixes, which become their own `fix:` steps. **Done when:** R-full passes and every T and F item in §8.4 is closed or deferred by Jonathan.
- **P7.4 Release preparation:**
  - Studio holds exactly the git file set: no stale legacy files, no local overrides file.
    - **Note (2026-11-28):** a comparison of Studio's file list with git now proves only the workspace (§1.7, item 3). How to check the game server's file set is open, for P7.4.
    - **Note (2026-12-01):** on Studio, a file deleted from the workspace leaves the game server once a later upload rebuilds the bundle (P1.10's probe C, `progress.md`, the 2026-12-01 P1.10 "done" entry); with no later upload, not known; for Production, not known. A Studio-only debug function that calls `is_file()`, as probe C's did, shows the game server's file set. For Production, how to check it is not known.
  - No private-alpha table is running when the release is made (D12, §2.4).
  - Jonathan builds the release, to the private alpha. Resubmission to BGA waits for P8 (D14).
  - Post-release monitoring of the production error logs [Studio logs doc:82–90].
  - **Files:** none in git; the Studio file set. **Done when:** a dry-run comparison shows Studio and git match, and D12's release condition holds.

#### Phase P8: post-migration UX and components (D8, D10, D14)

Not sized, and not broken into steps yet. It is planned in its own session after P7, and it comes before resubmission to BGA (D14).

- **Scope:**
  - The *decided* items of `UX_CHANGES.md`, each a separate `ux:` commit with its own playtest (D10, §12).
  - The D8 components adopted after the migration: ItemManager, BgaAnimations (per component), BgaCards, BgaDice, BgaScoreSheet and the last-turn banner (§7).
  - **From P5.5 (2026-12-23):**
    - the rope animation's rework, with BgaAnimations: the evenness of the motion, The Ledge's two-part move and the hand-tuned clip windows, looking much as now, only smoother, for every kind of move (`DECISIONS.md`, "P5.5: …", decision 14);
    - the climbers drawn in front of The Portaledge, surveyed together with the cards that fly behind it (`TODO.md`);
    - the open rules question of a bail onto a Pitch another climber is on, for Jonathan and the publisher, in the planning session (`RULES_CHECK.md`, R-35).
  - **From P5.6 (2026-12-23):** the discussion of UX-15, a warning for a Permanent Asset token that can't be used where a Card is due.
- **Constraints carried in from earlier phases:**
  - ItemManager changes the schema (an `order` column) and typed values, which is why it comes before resubmission. Releases are made only when no table is running (D12).
  - BgaAnimations replaces motion helpers built in P4.1. The §4.2 contract (every awaited animation settles, none depends on container visibility) holds for whatever replaces them (`DECISIONS.md`, principles for the migration).
  - Where a decided item changes a component's structure, the owning P5 slice noted it in `UX_CHANGES.md`.
- **Files, done criteria and playtests:** set in the P8 planning session.
- **Studio after:** playable.

### 2.4 Releasing the migrated build: private-alpha tables (D12)
- **What a release does to running tables** **[inferred from docs]**:
  - New code applies to tables already running: changing a state id "in prod" makes active games "behave unpredictably" [States doc:93], and schema changes after release need `upgradeTableDb` [dbmodel doc:134–136].
  - The migration changes both. `global_variables` becomes `bga_globals`, and the payloads and args change.
  - So private-alpha tables still running at release would very probably break.
- **Replays are not affected:** they use the static files archived at game start [Replay doc:9–13].
- **Decided (D12):**
  - There is no formal cut-over for private-alpha tables. Jonathan takes part in most private playtests, and they are real-time, so he knows when a table is running. He releases only when no table is running. Writing `upgradeTableDb` migrations isn't worth it for a private alpha.
  - **Standing constraint after resubmission:** every release must keep running tables working: the same state ids and globals, or an `upgradeTableDb` migration. Once outside players have tables, a release can't wait for all of them to finish.
  - **Rollback:** Production keeps the last three builds redeployable. But tables created on the migrated build would then break under the legacy build, so a rollback has the same cost in reverse.

---

## 3. Class structure

### 3.1 Server (`modules/php`, namespace `Bga\Games\FirstAscent`)

| Class | Responsibility | Comes from |
|---|---|---|
| `Game` | Table subclass: builds the models and services (as `$this-><name>Model` and `$this-><domain>Rules`, at the end of its constructor, from P5.2), plus `setupNewGame` (delegates to `Setup`), `getAllDatas` (delegates to `StateView`), `getGameProgression`, `upgradeTableDb` | `php` (constructor `~22`, `~51`, `~781`, `~913`, `~6742`) |
| `Debug\DebugTrait` | `debug_*` functions, all guarded to Studio | new; `utils.php:debug_goToState ~929` |
| `States\*` | One class per state (27), thin: id, type, legacy `name`, descriptions, transitions, `getArgs`, `onEnteringState`, `act*`, `zombie` | `states`; `php:argX ~5179–5496`; `stX ~5524–6641`; `zombieTurn ~6663` |
| `States\Traits\AnyTimeSummitBetaActions` | `#[PossibleAction]` `actConfirmRerack`, `actConfirmEnergyDrink`, `actConfirmBomberAnchor`, `actConfirmAssets` (Simul Climb) (**2026-12-02, P2.2:** no sub-actions: Bomber Anchor is one action, `actConfirmBomberAnchor`, since P1.9b); used by every state that allows them | the `possibleactions` repeated across 14 states |
| `States\Traits\UndoClimbingCardAction` | `actUndoClimbingCard` | same |
| `Model\Globals` | Typed access to `bga->globals`; the one place that decides array vs object (U7) | `utils.php:get/setGlobalVariable ~32–48` |
| `Model\Players` | Names, colors, characters, player order, zombies. **As built in P5.2 gate 1** (strict types), thin: `order()`, `setCharacter()`, `zombies()`, `addZombie()` (`Game::addZombiePlayer` delegates). A model gets an accessor when a slice's moved code needs one; the other readers of its globals move with their slices | `player_names_and_colors`, `zombie_players`, `utils.php:isPlayerZombie ~921` |
| `Model\Cards` | The Deck (`cards_and_tokens`): asset deck, Spread, discard, Portaledge stacks, climbing deck, Summit Beta supply, plus the 30 raw SQL queries. **As built in P5.3 gate 1** (strict types), thin: `spread()`, `discard()` (which replaced the `asset_discard` copy), `checkSpread()`; built after `playersModel`, the models first, then the services. **P5.4 gate 1** adds `portaledgeCounts()` | `php` Deck calls, `utils.php:getHandAssets ~247`, `getBoardAssets ~268`, `checkSpread ~660`, `updateAssetDiscard ~674` (removed in P5.3 gate 1) |
| `Model\Board` | Pitches, adjacency, tile coordinates, pitch order, Headwall, Ledge, rope order, pitch tokens. **As built in P5.5** (strict types; `$this->boardModel`): `tileCoords`, `pitchOrder`, `tiles`, `neighbours`, `climbablePitches`, `climb`, `bail`, `previousPitch`, `position`, `ropes`, `climber`, `currentPitch`, `revealHeadwall`. It is the only writer of the route, the rope order and the overlaps in play. The pitch tokens' global is still written in `Game.php` (P5.8) | `utils.php ~50–221, ~684–717`; `view.php` |
| `Model\Resources` | Resource and Water/Psych trackers | `utils.php:updateResourceTracker ~475` |
| `Model\AssetBoards` | Board slots, tucked cards, permanent assets, flips | `utils.php ~278–407, ~815–874` |
| `Model\Scoring` | Score tracker, shared and personal objective trackers, statistics | spread across `php` |
| `Rules\Setup` | Setup, shared objectives, character pool, personal objectives. **As built in P5.2 gate 1:** also the starting Spread (`drawStartingSpread`) and the character selection (`confirmCharacter`, `nextCharacterSelect`, which the State classes 2 and 3 call); no `strict_types` (moved code; `DECISIONS.md`, "P5.2: …") | `php:setupNewGame ~51–770` |
| `Rules\Drawing` | Draws, Spread refill, Rerack sequencing. **As built in P5.3 gate 1:** `confirmAssets` (from `actConfirmAssets`; the draw's input checked, D7), `nextDraw` (from `stNextDraw`), `finishDrawing` (from `UtilTrait::nextRound`), `nextRound` (from `stNextRound`); no `strict_types` (moved code; `DECISIONS.md`, "P5.3: …") | `php:confirmAssets ~1007`, `stNextDraw ~5604`, `utils.php:nextRound ~252` |
| `Rules\Portaledge` | Portaledge draws, refills, rest, trade. **As built in P5.4 gate 1:** `draw` (with the private `refill`), `confirmTrade`, `rest`, `confirmPortaledge` (the player's entry, with D7's check), `takeFromPortaledge` (its body, also Bomber Anchor's), `selectPortaledgeArgs`, `restingArgs`, `portaledgeAll`. The five automatic draws in Climbing Card code stay in `Game.php` until P5.8 and call `draw` | `php ~2029–2118, ~4008–4193, ~5803`; `utils.php:drawFromPortaledge ~590` |
| `Rules\Climbing` | Requirements, risk it, bail. **As built in P5.6 gate 1** (`$this->climbingRules`): `confirmRequirements` and `riskIt` (the player's entries, with D7's check), `climb` (the body, also called from the discard that pays for the die and from Lucky Chalkbag; one private method per concern), `canPayDie`, `retreat`, `bail`, `climbOrRestArgs`; no `strict_types` (moved code) | `php ~1207–2027` |
| `Rules\ClimbCost` | What a Pitch costs a player, and whether a payment fits it. **As built in P5.6 gate 1** (strict types; `$this->climbCost`, built before `climbingRules`): `pitchRequirements` (the only place that adds the tokens on a Pitch), `cost`, `payment` (with three findings, which the entries refuse since P5.6 gate 2, `788edf4`), `fewestMissing` (its copy on the client is `model/ClimbCost.js`) | new |
| `Rules\ClimbingCards` | Card choices and effects, discards, opponents, steal/add, tokens, crimper | `php ~2120–4664, ~5127, ~5819`; `utils.php:bespokeClimbingCard ~719` |
| `Rules\SummitBeta` | Token flows | `php ~4719–5066`; `utils.php ~409–450` |
| `Rules\FollowPhase` | Matching techniques, permanent assets, flips | `php ~4698, ~5841–6501` |
| `Rules\EndGame` | Personal objectives, final scoring | `php:stPreGameEnd ~6529` |
| `View\StateView` | Builds `getAllDatas` and `debug_snapshot`: public, private and static parts, with no writes | `php:getAllDatas ~781–901` |
| `Util\Log` | `formatLogList`, `buildLogAction`, `formatLogTitles`, the translated terms (`COMMON_TRANSLATIONS`) | `utils.php ~6–24, ~876–919` |

- **Why one class per state:** the states are small once their logic lives in services, and PSR-4 loads one class per file **[inferred]**. Shared actions use traits (U6), with explicit one-line delegating methods as the fallback.
- **ItemManager (P8, D8)** replaces the Deck and the raw SQL inside `Model\Cards`. Keeping all card storage behind that class keeps P8 local **[inferred]**.
- **`material.inc.php`:** 5050 lines of data. It stays at the root. The docs say a root file is loaded automatically [Material doc:7], but on Studio the namespaced `Game` did not get it until its constructor required it explicitly (`Game.php:32`, P1.2; §1.3). Moving the file to `modules/php` [Material doc:198–225] would change only where that require points; it is optional **[inferred]**.
- **The `UtilTrait` disappears** into the classes above.

### 3.2 Client (`modules/js`, ES modules, vanilla JavaScript)

```
modules/js/
  Game.js                 thin: constructor(bga), setup → Layout + components + render from gamedatas,
                          JS state registration, Notifications.register(...)
  core/
    Animations.js         contract §4.2; moveToNewParent z-index tracker; registry of waits
    Notifications.js      wrapper and error policy §4.3; in-flight registry
    StatusBar.js          the action bar: title owner, buttons (statusBar API), counters
                          (draw_counter, discard_counter), messages, restore() for the current state
    OutsideClick.js       one registration per popup kind, replacing the single global slot
    Log.js                log formatting and injection; tooltips in the log
    Tooltips.js           asset, pitch, climbing, Summit Beta, objective tooltips
    Templates.js          from the .tpl jstpl_* templates (P6.1); base layout (P6.2)
  dev/DevTools.js         dev-only snapshot, consistency check, ring-buffer log (§4.4)
  model/ClientModel.js    mirror of server state, updated only from gamedatas and payload post-state
  model/ClimbCost.js      what a climb needs, without DOM: the client's copy of Rules\ClimbCost (P5.6 gate 2)
  components/
    Portaledge.js  SummitBeta.js  ClimbingSlot.js  CrimperDisplay.js  CardPopup.js  Hand.js  AssetBoard.js
    Spread.js  Board.js  Requirements.js  Trifecta.js  RiskDie.js  Characters.js
    PlayerPanels.js  Objectives.js  ReferenceCards.js
  states/                 JS state classes, one per player state (game states need none [Game.js doc:89])
  notifications/          handler classes per domain, registered through core/Notifications.js
```

- **Where the main components come from:**
  - **Portaledge:** `utils.js ~3150–3604`, `js:onShowHidePortaledge ~4346`, `onSelectPortaledge ~4642`, `onRestWaterPsych ~4806`. **As built in P5.4 gate 2:** one `open()` and one `close()` for every path; one `placeControls` for the four copies of the +/− controls; `renderStacks()`, the only code that shows or hides a stack, by the counts in `ClientModel`; and the draws (`draw`, `drawOpponent`, `drawBoth` for card 49, `refill`). The trade's click path (in `states/ClimbOrRest.js` since P5.6 gate 2) and Bomber Anchor's (in `Game.js` until P5.10) call the component.
  - **Board (as built in P5.5,** `this.gameBoard`**):** `setupBoard`, `setupClimbers`, `setupTokens` and `setupTooltips`; `renderRope`, the one method that draws a settled rope; `climb` and `moveClimber`; `layoutHex`, the climbers' spots on a hex; the route highlight; the tooltips; the reveal's DOM. `pitchTooltip` stays in `Utils.js` (P5.13); the Trifecta's drawer and the click path left `Game.js` in P5.6 gate 2.
  - **Requirements (as built in P5.6 gate 2,** `this.requirements`**):** what the player pays for a climb, from the click on a Pitch to "Climb" or "Risk it", with Borrowed Rack, Jumar, Extra Water and Guidebook and every character's ability. `state` is one plain record, a click changes one entry of it, and `render()` draws the title bar, the hand and the Asset Board from it. The rules are in `model/ClimbCost.js` (`fewestMissing`, `coverage`). `clear()` takes everything off the page; `release()`, after a Risk It, keeps the look for the next states.
  - **Trifecta (as built in P5.6 gate 2,** `this.trifecta`**):** the option box and its popup, the chosen options and their Undo, and the drawer on the tile, which takes a climber's options from the climb's payload.
  - **RiskDie (as built in P5.6 gate 2,** `this.riskDie`**):** the roll, the retract, and the die shown after a page load.
  - **With them:** `notifications/Climbing.js` (`this.climbingNotifications`: the climb, the bail, the risked Assets, the die) and the JS state class `states/ClimbOrRest.js` (the turn's bar and Pitches, the bail, the rest, the trade's click path). The handler of a Pitch in `addTokenToPitch` stays in `Game.js` (`onSelectTokenPitch`, P5.8).
  - **SummitBeta:** `utils.js ~3875–4270, ~4734`; `js ~5338–6500`.
  - **CardPopup (as built in P5.7):** what the two displays share. `state` is one plain record (the cards, shown or hidden, moving, closable, what is chosen, ready), and `render()` draws from it the popup, the dimmed background, the Hide/Show button, Confirm, the clickable cards and the outside click. Nothing is worked out from the button's text or from a style, and no code clicks the button. `enter()` always shows the cards, so they come back after a Summit Beta token; `reset()`, at each `setup`, stops what was still in the air.
  - **ClimbingSlot (as built in P5.7,** `this.climbingSlot`**):** the card in the middle of the board and next to the pile, and the discard pile on the page: `draw`, `receive` (the Crimper's chosen card), `retract` (one at a time), `discard`, `cleanPile`, `putAway`.
  - **CrimperDisplay (as built in P5.7,** `this.crimperDisplay`**):** the Crimper's two cards: `build` (its spans, in one place), `draw`, `confirmChoice`, `putAway`.
  - **With them:** `notifications/ClimbingCards.js` (`this.climbingCardNotifications`, five handlers) and the JS state classes `states/ClimbingCard.js` (21: the options, Confirm, the pass) and `states/CrimperClimbingCards.js` (60). What a card does stays in `Game.js` and `Utils.js` (P5.8), and so does state 27 (`addTokenToPitch`), which uses the slot.
  - **StatusBar:** `utils.js:updateTitlebar ~1715`, `updateTitlebarAddon ~1744`; `js:onUpdateActionButtons ~2572`, the `.msg` observer `~1751`.
- **CSS stays one file,** `firstascent.css`, as required [CSS doc:45]. Sections get reordered by component with comments; selectors don't change, so visual parity holds.
- **Notification handlers live outside the state classes,** because a `notif_` method defined in both `Game.js` and a state class is called twice [Game.js doc:1058].

---

## 4. Migration principles as concrete design

### 4.1 The client renders from authoritative server state
- **`getAllDatas`** is built by one `StateView` builder for the current player, with no writes. Today `php:getAllDatas` writes `player_order` (`:753` at `c403704`) and `asset_discard` (`:787`), and `php:stNextRound ~6506` depends on the first of those writes (B1). It returns:
  - **public state:** board (pitches, ropes, meeples, pitch tokens, Headwall); decks (counts, Spread, discard tops, Portaledge counts and empty flags); players (character, color, Water/Psych, ropes, hand count, Asset Board, permanent assets, point tokens, token counts); objectives and trackers; round, phase, starting player; the climbing card in play, crimper cards, revealed Summit Beta choices; the risk state; zombies;
  - **private state for the current player:** hand, own Summit Beta and symbol tokens, personal objectives and trackers;
  - **static material,** once;
  - **`dev: true` on Studio** only.
- **State args** carry what the active player's interface needs to render its affordances: selectable pitches, cards, tokens and limits, computed on the server. The docs recommend doing the complex work in PHP and passing it through args [Debugging doc:336–340]. Private parts go in `_private` [States doc:281–308].
- **Notification payloads** carry:
  - (a) the delta to animate;
  - (b) the post-state of the entities they touch, in the same shapes as `getAllDatas`, so one render function serves both;
  - (c) private data through `_private` with `NotificationMessage` [Game.php doc:1144–1176].
  - Size budget: 128K per bundled request [Game.php doc:1063]. So the post-state is per entity, never the whole snapshot.
- **Client:**
  - `ClientModel` is updated only from `gamedatas` and payload post-state.
  - Components render idempotently from the model; animations are cosmetic transitions between rendered states.
  - After a handler error or an animation fallback, the component re-renders, which reconciles the display.
  - In-progress selection belongs to the JS state class and is reset in `onLeavingState`.
  - This removes the flag families listed in FREEZE §5.3.
- **No-transition flows (D5).**
  - Today five flows end without a state change:
    - Simul Climb (`php:confirmAssets ~1201`);
    - trade (`confirmTrade ~2029`);
    - Rerack (`confirmRerack ~4719`);
    - Energy Drink (`confirmEnergyDrink ~4782`);
    - Bomber Anchor (`confirmBomberAnchor ~4805`).

    The client then restores the action bar with `restoreServerGameState()` outside a client state (FREEZE Background 5).
  - **Decided (D5):** the server ends these flows by re-entering the current state where §4.1.1 says that is safe, and with an args-refresh notification elsewhere. Every client then leaves the state and re-enters it with fresh args.
    - **Mechanism:** D5 lands in P5, after the State classes of P2, so the act method returns the current state id [States doc:355–364].
    - `jumpToState(<current id>)` does the same from a `Game.php` method. The docs name its use case: "jumping to specific state from 'do_anytime' actions" [Game.php doc:546–550]. The Studio check below uses it, through `debug_goToState`.
  - **Where re-entry is safe** is inventoried in §4.1.1. In short:
    - The server side is safe in 13 of the 14 states, and in `drawAssets` once latent bug B8 is fixed.
    - The legacy client is not safe, so D5 comes only with the new JS state classes.
  - **Risk:** re-entry resets in-progress client selections. Each case is checked for UX parity in P5.9 and P5.10.
- **Refresh parity:** `faCheck()` (§4.4) compares the model after a sequence of notifications with a fresh server snapshot. That is the F5 requirement of [UX guidelines F.2] made testable.

#### 4.1.1 Re-entry inventory (D5)

**Where the flows can end.**
- The client enables the four any-time tokens (Rerack, Energy Drink, Simul Climb, Bomber Anchor) in 14 states: `utils.js:enableSummitBetaTokens ~3895`, called from `js:onEnteringState ~1877–2397`.
- Those are exactly the 14 states whose `possibleactions` list them in `states.inc.php`, with one exception at the baseline: `crimperClimbingCards` doesn't allow Simul Climb's `confirmAssets` (B7, fixed in P0.2 once Studio confirms it).
- A trade can end only in `climbOrRest`.

**What entering these states does on the server today** (the same in all 14):
- **No entry action.**
  - All 14 are ACTIVE_PLAYER states, and `states.inc.php` gives none of them an `action`. So there is no `st*` function to re-run.
  - In the State-class port, their `onEnteringState` stays empty (design rule 1).
- **The args function runs again** (table below).
- **Game progression:** only `climbingCard` has `updateGameProgression`, which re-runs `getGameProgression ~913` (read-only).
- **No multiactive setup:** the only multiactive state, `choosePermanentAssets` (42), allows no any-time token.
- **No draws:** every draw happens inside an action, or in a GAME state (`stNextDraw ~5604`, `stPortaledgeAll ~5803`) before entry. The resting bookkeeping (`rested`, `finished_drawing`) is likewise done in `stNextDraw` before `resting` is entered.
- **Undo save point:** (since P5.7 in `Rules\ClimbingCards::draw`; P5.8 adds a second one, after Simul Climb or Bomber Anchor, R-41) it is taken in `confirmRequirements ~1785, ~1800`, just after a climbing card is drawn and before `climbingCard`, `addTokenToPitch` or `crimperClimbingCards` is first entered. Re-entry doesn't retake it.

| State (id) | Server: what entry runs | Server re-entry | Legacy client on leave + re-enter |
|---|---|---|---|
| `drawAssets` (10) | `argDrawAssets ~5179`: reads `climbing_card_info`, `phase`, `x_cards`; no writes | **Not safe until B8 is fixed.** Simul Climb's `confirmAssets` also runs the Rerack draw bookkeeping (`~1012–1020`): it drops the player from `rerack_1` and turns `x_cards` 1 into 3. A player who must draw 1 in the Rerack would then be offered 3. **B8 fixed** in P5.3 gate 1 (`5d9b4ec`) | Added a second `#minus_one`/`#plus_one` pair to `#asset_deck` (`js ~1880`); leaving (`~2444`) didn't remove them. **Handled since P5.3 gate 2** (`bab6a6d`) by the JS state class `DrawAssets`, whose leave removes everything its enter placed. Real flows reach it, not only `actDebugReenter`: `onUndoSummitBeta` ends with `restoreActionBar()`, which re-enters the state on the client |
| `climbOrRest` (20) | `argClimbOrRest ~5198`: reads the trackers and computes the available pitches; no writes | Safe | Leaving (`~2456–2487`) drops a selected pitch and the client-side requirement tokens (Jumar, Guidebook, Borrowed Rack, Extra Water). After a trade that is wanted: the player starts over (T27; Jonathan, 2026-12-23). **Since P5.6 gate 2** (`239cb4f`, `399c521`) the leave is the JS state class `ClimbOrRest`'s: `requirements.clear()`, or `release()` after a Risk It |
| `climbingCard` (21) | No args; progression update (read-only) | Safe | Leaving (`~2489`) unhooks the choice handlers, and entering doesn't re-add them (only `notif_drawClimbingCard ~9146` and setup do), so the card's choices would stop responding. **Handled since P5.7** (`457e851`, `35b4bbd`): the JS state class `ClimbingCard` hooks the options in its enter and unhooks them in its leave |
| `discardAssets` (22) | `argDiscardAssets ~5215`: read-only (and returns nothing in one edge branch) | Safe | — |
| `selectOpponent` (23) | `argSelectOpponent ~5302`: read-only | Safe | — |
| `selectPortaledge` (24) | `argSelectPortaledge ~5359`: read-only queries. In "all players" mode the rotation lives in `stPortaledgeAll`, not here | Safe | Added a second set of Portaledge +/− controls (`~2207`). **Handled since P5.4 gate 2** (`b566eb1`) by the JS state class `SelectPortaledge`, whose leave removes the controls and the picks; an enter that is left or entered again while the Climbing Card goes back to its pile places nothing |
| `addTokenToPitch` (27) | `argAddTokenToPitch ~5413`: **writes** `climbing_card_info.token_types`, the same value every time | Safe (idempotent write) | — |
| `stealFromAssetBoard` (28) | read-only | Safe | — |
| `addAssetToAssetBoard` (29) | read-only | Safe | — |
| `chooseSummitBetaToken` (30) | read-only | Safe | Leaving (`~2554–2561`) resets `#summit_pile`'s z-index and, without animations, removes the revealed tokens (T17 lives here) |
| `chooseTechniqueToken` (31) | read-only. In card 9's flow the active player may be the opponent; re-entry keeps that player active | Safe | — |
| `resting` (33) | `argResting ~5481`: reads the character; no writes | Safe | Added a second set of Portaledge +/− controls (`~2025`). **Handled since P5.4 gate 2** (`31fb5d6`) by the JS state class `Resting`, whose leave removes the controls and the picks. It still resets the rest counters to 0, so in-progress picks are lost |
| `riskSummitBeta` (50) | No args | Safe | Leaving sets `gamedatas.riskSummitBetaFace = null` (`~2563`), and with no args nothing restores it, so the re-entered state loses the die face. Needs args first (P5.10b) |
| `crimperClimbingCards` (60) | No args | Safe | Re-installs the crimper outside-click listener (`~2411`). **Handled since P5.7** (`457e851`, `35b4bbd`) by the JS state class `CrimperClimbingCards` and the display's record |

**Conclusions:**
- **Server:**
  - Re-entry is safe in 13 of 14 states.
  - `drawAssets` becomes safe once B8 is fixed (a `fix:` commit before P5.9 relies on it there).
- **Framework (U18): re-entering an active state for the same player has no side effect of its own.** Settled in P5.1 gate 1 (2026-12-12; `DECISIONS.md`, "P5.1: …"):
  - **The client half, from the framework's source** (release 261211-1246; fact (e) in `BGA_PITFALLS.md`, "Client"): `ntf_gameStateChange` never compares the new state with the old one. A change to the same state is handled like any transition that keeps the same player active: the leave and the enter run, `gamestate` and `last_server_state` are replaced, every player's `ack` goes to `"wait"`, `updateActivePlayerAnimation()` runs (in real time a wake-up is scheduled while the current player is active), the title and the bar are rebuilt, and the progression is updated if the args carry it. The "yourturn" sound needs `!current_player_was_active && current_player_is_active`, so it doesn't play for a player who stays active, and the client writes no log line for a state change.
  - **The server half, on Studio** (the check as run, below): no "your turn" signal, no turn counter, no clock change beyond the time that passed, no log line, through both mechanisms. E-mails and push notifications in turn-based mode: UNVERIFIED (not checkable on Studio).
- **Legacy client:** not re-entry-safe in several states (last column). So D5 is applied only through the new JS state classes, slice by slice, and `riskSummitBeta` first gets args carrying the die face.
  - The counters in `#generalactions` (`#draw_counter`, `#discard_counter`) aren't listed. A state change clears that bar before buttons are re-added, so they wouldn't duplicate **[inferred: games re-add their buttons on every state change without accumulating them]**. **Confirmed from the source** (P5.1 gate 1, fact (b)): `updatePageTitle` empties `#generalactions` before it calls `onUpdateActionButtons`, on every state change.
  - **The legacy client already re-enters** (P5.1 gate 1, fact (c), from the source): `restoreServerGameState()` outside a client state runs `onLeavingState`, restores `gamestate` from `last_server_state` (keeping the clock), runs `updatePageTitle` (the title, an emptied bar, `onUpdateActionButtons`), then `onEnteringState`. So the 8 `restoreActionBar()` calls (`Game.js:6259` at `9202096`) re-enter the current state on the client today, with the last column's effects where a flow ends in one of these states **[inferred]**. D5 changes where the re-entry comes from (the server, with fresh args), not that it happens. This settles FREEZE_INVESTIGATION.md's open point D (Background 5).
- **Design rules for the port:**
  1. A player state's `onEnteringState` and `getArgs` have no side effects. Args may write only idempotently, as `argAddTokenToPitch` does.
  2. Every JS state class survives leaving and re-entering the same state: no duplicated DOM, no lost server-provided data.

**Studio check, in P5.1, before P5.9 relies on re-entry** (as planned; gate 1 ran it narrowed, below):
1. In a 2-player turn-based table, and once in real time, bring the active player into each of the 14 states. The debug functions (§6) help.
2. Take a `faCheck()` snapshot (§4.4), run `debug_goToState(<current state id>)` (the existing function, guarded in P1.1), and take another snapshot.
3. Expected: no server data change except `argAddTokenToPitch`'s idempotent field. Record whether a "your turn" signal, a log line or a clock change appears. If re-entry has a side effect players would see, bring it to Jonathan as a UX question before P5.9 relies on it (D5).
4. `jumpToState` and a returned state id are assumed to re-enter the same way **[unverified]**. If the result is unclear, repeat with a temporary Studio-only action that returns the current state id. (Gate 1 ran both from the start, and they do.)

**The Studio check, as run (P5.1 gate 1, 2026-12-12; `progress.md`, the 2026-12-12 entry):**
- **Narrowed by Jonathan's decision 5:** in real time `climbOrRest` (20), `discardAssets` (22) and `addTokenToPitch` (27); in turn-based `climbOrRest` (20). **Why not all 14:** the source shows no per-state branch in the client's handling, and the server side is inventoried above; these three are re-entry-safe on the legacy client (`climbOrRest` only drops a selection in progress, so the check re-entered with none), and `addTokenToPitch` holds the one args write.
- **Both mechanisms in each state:** `debug_goToState <id>` (`jumpToState`, no reload) from the debug menu, and `actDebugReenter` from the console: a Studio-only `#[PossibleAction]` in `AnyTimeSummitBetaActions` (so in all 14 states) that returns `static::class`, the using State class, which is D5's real path. It stays until P5.9 builds D5 (`TODO.md`).
- **Around each re-entry,** in the active player's tab: `debug_snapshot` and `faSnapshot()` before and after (§4.4: `faCheck()`'s comparison, the snapshot diff, the clocks and the move number).
- **Result (tables 1015679, real time, and 1010289, turn-based; 2 players): nine re-entries, 5 through `actDebugReenter` and 4 through `debug_goToState`, the same through both:**
  - one leave and one enter of the same state, in both players' tabs; title and buttons rebuilt identical; nothing else visible;
  - no data change: after every re-entry the snapshot diff printed "no change" (`addTokenToPitch`'s write included), and `faCheck()` found no difference the re-entries made (a Water difference in `discardAssets` predates them: `TODO.md`, P5.8);
  - no sound and no log line (the sounds heard were BGA's negative-clock warnings, about 10 s later);
  - the clocks: the inactive player's never moved; the active player's fell by the time that passed (within 1.6 s either way, 3.1–3.4 s more at two re-entries: never extra time);
  - turn-based: no "your turn" signal at either re-entry;
  - the move number rose by 1 at every re-entry (a bundle of notifications is a move), and `debug_snapshot` alone made none.
- **What it means for D5 and P5.9:** re-entry is safe on the framework's side, through a returned class as through `jumpToState`, so there is no UX question for Jonathan. A D5 re-entry ends an action that is already a move (Jonathan, 2026-12-12), so it adds no move of its own **[inferred]**. What remains is the client's part (the last column above, design rule 2) and B8 in `drawAssets`. The other 11 states weren't run live: each owning slice's playtest shows its re-entries through its JS state class.

**Fallback for any state ruled out** (by the inventory or by the check):
- The flow keeps its no-transition ending.
- The server sends the active player a private `refreshStateArgs` notification carrying the current state's args, computed by the same `getArgs()`.
- The JS state class re-renders its action bar and affordances from those args without leaving the state.
- This still replaces `restoreServerGameState()` outside client states with server data.

### 4.2 Animation helper contract (`core/Animations.js`)
- **API:** `animate(element, className, options)`. It returns a promise that **always resolves**, never rejects, with `{ ok: true }` or `{ ok: false, reason }`. `hooks`, `destroy` and `keepClass` cover today's `func.before/after`, `destroy` and `remove_class` parameters (`options = { hooks = null, params = [], destroy = false, keepClass = true }`, P4.1). `hooks` is any `{ before?, after? }` object, called as `func` was (`before(...params)`, `after(...params, before_result)`); it replaces this plan's `moveTo` because of the custom hook at `Game.js:10673` (`roll_die`, `{ after }` only). A throw in `before` logs `[FA animation error]`, doesn't add the class and resolves `{ ok: false }`; a throw in `after` logs the same, the rest of the completion still runs, and the wait resolves `{ ok: false }` (P4.1's `fix:` commit). The legacy `'trans'` path (`transitionend`) is dropped: no call used it.
- **Rules carried over from the legacy fallback** (`948f472`; `progress.md` 2026-10-14):
  1. **One-frame check.** One frame after the class is applied, settle with a warning if any of these holds:
     - the element is out of the document;
     - it isn't rendered (`checkVisibility()`);
     - nothing is pending or running (`getAnimations({ subtree: true })`). This covers "class already present".
  2. **Cancel.** On `animationcancel`, re-check one frame later. Settle only when nothing is left running.
  3. **Timeout backstop.** The remaining `endTime` plus 1 s. It is re-armed while `document.hidden`, and there is no backstop for infinite animations. **Since P5.7** (`383e1d6`) no wait outlasts the hiding of its tab (rule 8), so the re-arm is gone.
  4. **"Not re-inserted".** If the element was removed from the document mid-animation, `after()` cleanup still runs but the element isn't re-attached at its destination. The case behind this rule is the card-49 race: `utils.js:updateDiscardTopCard ~3604` clears the discard pile while refill card backs are flying out of it.
  5. **One warning per fallback.** The format stays `[FA animation fallback] reason | element | class | state | title`.
- **New rules:**
  6. **Own events only.** Only `animationend` events whose target is the element count. Today the listener also fires on a child's bubbling event (FREEZE Background 2), which can end a parent's wait early. The "wrong card in front, then snapping" symptom (T12) fits this cause **[inferred]**.
     - **Done in P4.1** (`fix:` commit). T12 was not seen in its playtest, so it is taken as fixed **[inferred]**; T5 was still seen, so this is not T5's cause. A consequence (harness case C24): a wait whose own animation is cancelled while a child's still runs now settles by the backstop, with one warning, where the child's bubbling `animationend` used to settle it silently. If such a warning shows in normal play, the fix is a re-check on a descendant's `animationend` (settle without a warning once nothing is left running).
  7. **No dependence on container visibility** (`DECISIONS.md`, the principle on container visibility). An awaited animation never runs inside a container the player can hide. Either:
     - the component re-shows the container first (T21: the Portaledge since P5.4 gate 2, `329fe8f`, the crimper display since P5.7, `7b5fcb7`), or
     - the animation runs on a clone in an always-rendered fly layer.

     User-hideable containers carry `data-fa-hideable`. In dev builds, starting an awaited animation under one logs a warning.
     - **Owner:** P4.2–P4.3 for the marker and the dev-only warning (they need P4.3's `dev` flag, and that step edits `Game.js` anyway); P5 for the re-show or the fly layer (T21). Not in P4.1.
     - **The marker and the warning: done in P4.2–P4.3** (`123e2cd`). The warning, `[FA hideable] <class> | element: <path> | container: #<id> | hidden now: yes/no`, checks before and after `hooks.before`, at most once per class and container per page load. **The inventory for P5** (the 2026-12-08 playtest's consoles, live and in a replay): under `#portaledge`, `portaledge_open`, `portaledge_close`, `asset_portaledge_to_counter`, `asset_portaledge_to_display` and `flip_transform`; under `#climbing_slot`, `climbing_card_to_slot` and `climbing_card_slot_to_display`; under `#crimper_display`, none seen (no Crimper was chosen). **Added from P4.4–P4.6's playtest (2026-12-10):** under `#climbing_slot`, `climbing_card_crimper_to_slot`; under `#crimper_display`, `climbing_card_to_slot` and `climbing_card_slot_to_discard`; under `#portaledge`, `portaledge_reshuffle_L` and `portaledge_reshuffle_R`. "Hidden now: yes" only in F1 (the watcher's hidden Portaledge): `asset_portaledge_to_counter` and `portaledge_close`.
  8. **Instant mode.** When `this.bga.gameui.bgaAnimationsActive()` is false (replays, fast mode, a hidden tab) [Game.js doc:571–584], apply the end state and resolve immediately. This replaces `utils.js:shouldAnimate ~1291`.
     - **Owner:** P5.7, whose hidden-tab holds already wait for it (P5.2's C-7, 2026-12-14; it was "the first P5 slice that calls `animate()` directly", which could leave it unowned indefinitely). Until then `shouldAnimate()` keeps its expression (parity). Why deferred from P4.1: it touches the 98 `shouldAnimate` call sites and every unguarded call during replays, a behaviour change that would only add risk to F13.
     - **Done in P5.7** (`383e1d6`, 2026-12-26), as one central rule (Jonathan's decision 2), with no guard at each call site. `shouldAnimate()` in `core/Animations.js` is false while the tab is hidden or in instant mode (`document.visibilityState`, `instantaneousMode`); `Utils.shouldAnimate()` delegates to it. An animation that starts then goes straight to its end: the class, `before()` and `after()` as always, no wait. When a tab becomes hidden, every wait that is still open settles, in the order in which they started. An animation that keeps its class is finished, so the element stands where it ends. A skipped wait gives `{ ok: true }` and no warning.
  9. **z-index tracker.** The `moveToNewParent` tracker releases its entries on every settle, fallbacks included. Before `948f472` a wait that never ended left its stacking root raised for the whole session (FREEZE §5.4; T5); since then every fallback goes through the completion, which runs `after()` and so releases the tracker, and the only wait that can still never settle is an infinite animation (`firstascent.css` has none). The temporary values (700, and 1053 on mobile) are kept for parity, even though 1053 sits above BGA dialogs at 950 [CSS doc:56–60]; changing that is a candidate UX item.
  10. **Registry.** Each wait records: id, element path, class, origin (the notification type and uid in flight, or the click handler's name, set by `Notifications.js`), start time, visibility at start, state. Entries are removed on settle.
- **Harness:** `misc/tests/animations.html`. Cases:
  - normal;
  - hidden ancestor;
  - class already present;
  - removed mid-animation;
  - cancel;
  - a child's bubbling `animationend`;
  - hidden tab;
  - infinite animation;
  - instant mode (with rule 8, not in P4.1; in P5.7).

  P4.1's harness has 24 cases, C1–C24: these except instant mode, the `moveToNewParent` paths, the z-index tracker, a swallowed end, hook errors, the registry and the delegators' shapes. **38 cases since P5.7** (`3970b3a`): those of P4.2 to P5.4, C13 rewritten for rule 8, and nine new ones for a tab that is hidden at the start or becomes hidden (the order, kept classes, `after()`'s own animations, the z-indexes) and for instant mode. In a hidden tab, the cases that watch an animation in mid-flight don't run and are counted apart.

  Served with `py -m http.server` (Python 3.13 is installed; there is no Node). Browsers block ES-module imports from `file://` **[inferred: standard browser behavior]**.

### 4.3 Notification handler error policy (`core/Notifications.js`)
- **Registration** (built in P4.2–P4.3): every handler is registered with `registerNotification(type, handler, form)`, which puts `notif_<type>` on the prototype of the one wrapper object. `setupNotificationWrapper(game)`, called once from `Game.js`' `setupNotifications` after the legacy registrations, passes it as `setupPromiseNotifications({ handlers: [wrapper, …], minDuration: 1 })` [Game.js doc:992–1058]. `handlers` is always explicit and never holds the game object or a state class (by default it is the game object [:1035], which would register every `notif_*` method a second time).
  - **On the prototype:** the framework finds handlers only with `Object.getOwnPropertyNames(Object.getPrototypeOf(handler))` (its source at release 261208-1537; `BGA_PITFALLS.md`, "Client"). A plain object's own properties are never found.
  - **There is one notification queue.** The framework registers each detected type with `dojo.subscribe` and `notifqueue.setSynchronous(type, undefined)` on the same `notifqueue` as the legacy registrations, so a promise-registered type and a legacy-registered type are handled in the server's order (seen: the legacy `faTestAfter` after the wrapped `faTestThrow` and `faTestStall`, 2026-12-08).
  - **Two forms.** The **release form** is for the legacy handlers moved over in P4.4–P4.6, which keep their own release point: the wrapper calls `handler(notif, release)` and waits for `release()` (a second call is ignored; a release before the handler returns counts), so their timing doesn't change. The **promise form**, for a handler rewritten in its slice, calls `handler(args, notif)` and waits for its value to settle.
- **Each wrapped handler:**
  1. sets the current origin (type, uid, `move_id`) for the animation registry, and resets it to `null` when it ends;
  2. awaits the handler inside `try/catch`;
  3. on an exception: `console.error('[FA notif error]', type, uid, error)` every time, then D6's message (below). The re-render of the affected components from the model waits for P5, where the model arrives;
  4. **always resolves.** Its function can't throw before it returns its promise, and the registry keeps an error as text through `errorText()`, which can't throw either (`String()` throws for a value like `Object.create(null)`; the harness's N15).
- **The in-flight registry:** the call in flight (type, uid, `move_id`, form, start) and the last 20 finished (duration, outcome: ok, error or backstop), read by `faSnapshot()`; a listener setter feeds `faLog()` (§4.4).
- **Handler backstop:** a handler still pending after N resolves, with one `console.warn('[FA notif backstop] …')` naming the type, the uid, the time and the pending animation waits with this call's origin (all pending waits when none has it). Like §4.2's rule 3, it re-arms while `document.hidden`. A handler that settles after its backstop changes nothing more. **N** (`HANDLER_BACKSTOP_MS`) is 30 s since P5.4 gate 2 (Jonathan, 2026-12-22: 15.4 s for a rest with two refills and 19.3 s with three (Phil, The Portaledge hidden; measured at real speed in `misc/tests/portaledge.html`'s page)); it was 20 s before, and fired live once, at 20,003 ms (2026-12-08). **Measured in P4.4–P4.6's playtest** (2026-12-10, `faDurations()`): the longest call with the tab visible throughout was 9,742 ms (`automaticPortaledge`, a Gear reshuffle, 2 players), under 10 s, so N stayed 20 s then. **The re-arm while hidden, shown:** hidden tabs held calls for 45–82 s (`automaticPortaledge*` and `confirmSymbolToken*`, waiting on `utils.discardClimbingCard()`'s animation until the tab was shown, §4.2's rule 3), and none was cut off. **Its edge (latent; `TODO.md`, P5.7):** a call whose tab is shown again just before N is cut off while its animation still runs, because the backstop then fires in a visible tab: one `[FA notif backstop]` and two moves' animations at once, not a freeze. The fix: restart the backstop when the tab becomes visible. **Done in P5.7** (`350b9e6`, 2026-12-26). With rule 8 (`383e1d6`) a hidden tab no longer holds a call: in P5.7's playtest its calls took 0 to 5 ms, or about 2 s for the two handlers with a fixed pause (`noMatchingTechniques`, `noPermanentAssets`).
- **Coding rules, enforced in review** (for new code at once; for existing handlers in their slice, §4.3.1):
  - no `new Promise(async …)` (35 sites today);
  - no `.then` chain without `await`;
  - no fire-and-forget async work that touches state later handlers depend on (S7);
  - every early-return path settles (the `shareEffect` card-49 guard, F12).
- **Player-visible behavior on an error (D6, decided; the wording approved by Jonathan, 2026-12-08).** On a wrapped handler's failure, at most **once per page load**: `game.bga.dialogs.showMessage(_("Something went wrong while showing that move. If the game looks wrong, refresh the page."), 'info');`. `'info'` is a white message at the top that goes away and isn't written to the game log. The console error comes every time. Seen live (2026-12-08, table 1010667): the message once, black on white at the top, not in the log; a second failure in the same load gave the console error and no message. Revisit after P5 adds the re-render (the "refresh" advice may then go), or sooner if it proves noisy. Proposed in the draft: nothing shown to the player.
- **What the docs leave open:**
  - The notification ends "when the promise AND the minimum durations are over" [Game.js doc:1000]. Rejection isn't covered.
  - **Settled by the framework's source (U9; release 261208-1537, read by Jonathan, 2026-12-08):** `setupPromiseNotifications`' callback calls the handler, then ends the notification only in `Promise.all(...).then(...)`, with no catch and no time limit. A rejection, a promise that never settles, or a throw from the handler (before the promise array exists) all leave the queue stopped for good. **The wrapper is essential, not a safety net** (`DECISIONS.md`, "P4.2–P4.3: …").
  - **The experiment, as run:** the Studio-only `debug_testNotif(mode)` sends the caller one test notification, then `faTestAfter` with a log line (`faTestAfter` is registered the legacy way). `throw` (wrapped, promise form) and `stall` (wrapped, release form, never released) ran live: `faTestAfter` was handled after each. `reject` and `hang` (registered unwrapped, on a second object's prototype) were not run live: the source settles them (Jonathan's decision). They stay in the code until P7's cleanup. The harness runs a rejection through a stub rebuilt from the source (N13): the queue's wait never ends.
  - **A gap the wrapper can't close (a note for P4.4):** the framework formats the log line (`format_string_recursive` on a `structuredClone` of `args`) after it calls the handler, outside the wrapper. A throw there stops the queue as an unwrapped throw would. The minimum duration applies only while `bgaAnimationsActive()`. **Settled in P4.4–P4.6 (2026-12-08), the framework's source:** the legacy path (`dispatchNotification` → `formatLog`) formats every non-ignored notification before the handler, with no catch either, and that line is the one shown; the second format, after the handler, isn't shown. So a throw in the formatter comes first in the legacy pass, as before the move; the second pass can differ only through a handler's synchronous writes to `args` or to state the formatter reads (two found, both harmless; `progress.md`).

#### 4.3.1 Async-hygiene inventory, deferred to the owning slice
Each change is its own `struct:` commit in the slice's sub-step (c), before the component move, and lists its handlers.

**Effect codes** (what changes for players and for the queue):
- **E:** only the error path changes. A throw now reaches the wrapper and is logged, instead of hanging (an async executor) or skipping the release.
- **O:** ordering changes: code that used to run before an un-awaited chain finished now runs after it.
- **T:** timing that players can see changes: the queue now waits for work that used to run in the background.

| Slice | Handler or helper (`js` unless marked) | Change | Effect |
|---|---|---|---|
| P5.2 | `notif_confirmCharacter ~7422` (a synchronous handler whose animated branch releases inside an inner async block, `~7600`) | Make it async and await the block. **Done** in P5.2 gate 2, `c3c6463` (2026-12-15): registered in the promise form, the slide awaited | E |
| P5.3 | `notif_confirmOpponentAssets ~7790` (executors `~7805, ~7884`); `notif_confirmYourAssets ~8082` (`~8117, ~8247`); `utils.js:deckReshuffle ~4621` (`~4622`) | Await the steps directly instead of wrapping them in `new Promise(async …)`. **Done** in P5.3 gate 2, `f62bfe2` (2026-12-21): five sites in the three functions; `confirmAssets` registered in the promise form | E |
| P5.4 | `notif_confirmTradePublic ~8654` (release inside an un-awaited `.then` chain, `~8703–8717`) | Await the chain. **Done** in P5.4 gate 2, `8eee433` (2026-12-22): the four Portaledge types registered in the promise form | E, O |
| P5.4 | `notif_shareEffectPrivate ~10820`, `notif_shareEffectPublic ~10865` (Portaledge draws not awaited, `~10843, ~10846, ~10882`; release only for card 49) | Await the draws in order; release on every path. **Done** in P5.4 gate 2 (2026-12-22): `8eee433` ends it on every path, `afa6b6f` deals the two draws in order | T (the second draw waits for the first: T20), E (F12) |
| P5.4 | `utils.js:portaledge ~3189` (executors `~3190, ~3264`; `.then ~3328`), `portaledgeOpponent ~3382` (`~3407`), `refillPortaledge ~3497` (`~3499`); `notif_climbingCards15And24Private ~11426` (`~11466`) | Await directly. **Done** in P5.4 gate 2, `8eee433` (2026-12-22) | E |
| P5.4 | State entry: the async blocks in `onEnteringState` for `resting` (`~1990`) and `selectPortaledge` (`~2183`) | The JS state classes await their own entry work. **Done** in P5.4 gate 2, `31fb5d6` and `b566eb1` (2026-12-22) | O |
| P5.5 | `notif_revealHeadwall ~12496` (`~12500`) | Await directly. **Done** in P5.5, `226918e` (2026-12-23): `revealHeadwall` in the promise form | E |
| P5.6 | `notif_riskShowAssets ~8445` (release inside `.then`, `~8527–8530`), `notif_riskReturnAssets ~8562` (`~8616–8625`) | Await the chains. **Done** in P5.6 gate 2, `401b54e` (2026-12-25), in the promise form | E, O |
| P5.6 | `notif_confirmOpponentRequirements ~8768` (`~8805`), `notif_confirmYourRequirements ~8901` (`~8960`); `utils.js:notif_confirmRequirements ~2276` (`~2277, ~2310`) | Await directly. **The second executor of `utils.js:notif_confirmRequirements` (`~2310`, the rope and meeple animation) is done** in P5.5, `226918e` (2026-12-23), and its code is `Board.climb`; the first (`~2277`) and the two handlers' are **done** in P5.6 gate 2, `401b54e` (2026-12-25) | E |
| P5.7 | `utils.js:retractClimbingCard ~2870` (`~2871`), `discardClimbingCard ~2901` (`~2902`) | Await directly. **Done** in P5.7, `b2a91e4` (2026-12-26); since `35b4bbd` they are `ClimbingSlot.retract` and `discard` | E |
| P5.7 | State entry: un-awaited `retractClimbingCard()` for `discardAssets` (`~2097`), `selectOpponent` (`~2170`), `addAssetToAssetBoard` (`~2269`), `stealFromAssetBoard` (`~2298`) | The JS state classes await it. It also writes back a stale title (F11). **The title: done** in P5.7, `35b4bbd` (2026-12-26): a title written during the retract stays, and two retracts can't run at once. **Left:** the four enters still don't await it (P5.8, with their state classes), nor does the enter of `riskSummitBeta` (P5.10) | T, O |
| P5.8 | `notif_confirmAssetsForDiscardPrivate ~9382` (`~9433`), `notif_confirmAssetsForDiscardPublic ~9942` (`~9981, ~10315`), `notif_confirmAssetToAssetBoard ~10900` (`~10924`), `notif_confirmStealFromAssetBoardOpponent ~11040` (`~11065`), `notif_confirmStealFromAssetBoard ~11210` (`~11256`); `utils.js:parseClimbingEffect ~3073` (`~3074`) | Await directly | E |
| P5.9 | `notif_confirmRerackPublic ~12592` (release inside `.then`, `~12673–12684`), `notif_confirmRerackPrivate ~12726` (`~12820–12856`) | Await the chains | E, O |
| P5.9 | Un-awaited `onUndoSummitBeta()` in `notif_confirmRerackPublic` (`~12683, ~12721`), `notif_confirmRerackPrivate` (`~12855, ~12900`), `notif_confirmEnergyDrink ~12905` (`~12977`) and the Simul Climb branch of `notif_confirmYourAssets` (`~8438`) | Await it, or replace it with re-entry or the args refresh (D5, §4.1.1) | T, O (F11) |
| P5.9 | `utils.js:discardPlayedSummitBetaTokens ~4144` (executors `~4148, ~4192`; per-token chains `~4231–4233` that re-run the accumulated animations), `sbReshuffle ~4734` (`~4735`) | Await directly; one chain, not one per token | E, O, T (F11) |
| P5.10 | Un-awaited `onUndoSummitBeta()` in `notif_bomberAnchorCleanup ~12981` (`~13065`); the `riskSummitBeta` entry block (`~2380`) | As for P5.9; the JS state class awaits its entry work | T, O |
| P5.11 | `notif_matchingTechniques ~11863` (`~11881, ~11943, ~12001, ~12028, ~12062`), `notif_grantPermanentAssets ~12172` (`~12238, ~12292`), `notif_flipPlayedAssets ~12412` (`~12447`) | Await directly | E |

All 35 `new Promise(async …)` executors (22 in js, 13 in utils.js) and the five releases inside `.then` chains (FREEZE §6) appear above. P5.12 and P5.13 have none.

### 4.4 Dev snapshot and the registry of unresolved animation waits
- **Enabled only in development builds:** `getAllDatas` sends `dev: true` only when `getBgaEnvironment() === 'studio'` [Game.php doc:2098–2100; Debugging doc:383–391]. `DevTools.js` is loaded with a dynamic import only then.
- **`window.faSnapshot()`** returns JSON with the following. The source list is FREEZE §8.1, minus the framework internals:
  - game and framework state: state name and id, active player, `isCurrentPlayerActive`, `bgaAnimationsActive`, `document.visibilityState`;
  - the handler in flight (type, uid, elapsed) and the last N handled;
  - **pending animation waits** from the registry, with visibility at start and now, and the warnings since load;
  - the action bar (title, buttons, counters, messages, title owner);
  - the user-hideable containers (computed `display`, classes);
  - a model summary (hand ids, Asset Boards, resources, tokens);
  - the open popups and their outside-click registrations.
  - **Built in P4.2–P4.3:** all but three items. **Deferred, with owners:** the model summary (P5, with the model), the title owner and the open popups with their outside-click registrations (P5.1, with `StatusBar` and `OutsideClick`); `faSnapshot()` lists them under `deferred` with their owners. The hideable containers are the `[data-fa-hideable]` ones (§4.2, rule 7).
  - **Added in P5.1 gate 2:** `titleOwner` (`StatusBar`'s last writer: `state`, `flow` or `notif:<type>`) and `popups` (the open `OutsideClick` registrations: key, targets by id, reference, extra exemptions, armed). Only the model summary stays deferred (P5).
  - **Added in P5.3 gate 2:** `model`, the summary of what `ClientModel` holds (the Spread's card id per slot, the hand counts); it grows with the model, and nothing is listed under `deferred` any more. `faCheck()` also compares the model's Spread with the snapshot's and with the page's, and the model's hand counts with the snapshot's.
  - **Added in P5.5:** the climbers' positions and the ropes in `model`; `faCheck()` compares them with the snapshot's, and the page with them: where each climber stands and its spot, each rope's hub, rotation and place, and the Headwall's side. The rope rule is written out in `DevTools.js`, not taken from `Board.js`.
  - **Added in P5.1 gate 1:** `at` (ms since the page loaded, as `faLog()`'s times), `moveNumber` (the text of `#move_nbr`), `gamestateId` and `reflexion` (a copy of `gamedatas.gamestate.reflexion.total`, the clocks in seconds). `at` was the session's addition, kept by Jonathan, to judge a clock against the time that passed.
- **`faCheck()`** is the consistency check:
  1. It calls the Studio-only `debug_snapshot()`.
  2. The server sends the current player a private notification built by the same `StateView` as `getAllDatas`.
  3. The client diffs it against the model and the DOM, and prints the differences.
  - **For now (P4.2–P4.3, until P6.2):** a debug function can't be called from the client, so `debug_snapshot` runs from Studio's debug menu, and `faCheck()` prints the last result again, with its age. The snapshot is `getAllDatas()`'s result without the static material (no `StateView` yet), sent as `faDevSnapshot`, a private notification with an empty log line; `DevTools.js` subscribes to it with no `setSynchronous`, so it never holds the queue, and a failure of the check stays in the console (`[FA check] the check failed`). It compares the snapshot with **the DOM**, not with `gamedatas` (the legacy handlers keep only part of it current), for a short fixed list: each player's Water and Psych, hand count (`#hand_num_<id>`), rope, score (the panel's score counter), the round and the state name (`gamedatas.gamestate.name`, kept by the framework). It prints `[FA check] no differences` or one line per difference. **Owners after this step:** P6.2 swaps in `StateView`; P5 adds the comparison with the model.
  - **The snapshot diff (P5.1 gate 1):** `DevTools.js` keeps the previous `faDevSnapshot` payload on the page and, after the check, prints `[FA check] first snapshot on this page`, `[FA check] since the last snapshot: no change`, or one `[FA check] changed <path> | before <json> | after <json>` line per changed key path, each value cut at 200 characters. It walks objects and arrays by key, so a reordered array shows as changed. A failure prints `[FA check] the snapshot diff failed` and doesn't stop the check.
- **`faLog()`** dumps a ring buffer of handler start/end, animation start/settle/fallback, title writes and state enter/leave.
  - **Built in P4.2–P4.3:** the last 300 events: wrapped-call start, end, error and backstop (`Notifications.js`); animation start, settle, fallback and hideable warning (`Animations.js`); state enter and leave (`onEnteringState` and `onLeavingState` wrapped with `dojo/aspect`); title writes (a `MutationObserver` on `#pagemaintitletext`). Legacy handlers appear in it once they move behind the wrapper (P4.4–P4.6).
  - **Added in P5.1 gate 2:** `bga.states.logger` (dev only) pushes `{ kind: 'states', args }` into the buffer, each argument kept short; it stays silent until a state class is registered (P5.2).
- **In production:** the registry and the warnings still run, because they are cheap and help bug reports. No global functions are exposed.
  - **As built:** `Animations.js` keeps the fallback warnings since load (the last 50) in production too; each module's listener is `null` there, so an event costs one null check. The `window.fa*` functions are defined only by `DevTools.js`, which `Game.js` imports only when `gamedatas.dev` is true. Whether BGA's production build tolerates that dynamic `import()` is U19 (P7.3).

---

## 5. Server port and rules checking

### 5.1 Port rule
The port is structural: move, rename, adapt to the current APIs. Rules logic doesn't change. A discrepancy found while porting becomes a question for Jonathan that quotes `RULES.md` (with page) and the code location (`PROCEDURES.md` "When unsure"). Guide Mode (p. 18 onward) is out of scope.

### 5.2 When the check happens
- **P2:** per State class, for the state's own entry, exit and args.
- **P5(a):** per service, for the domain logic.
- Only the relevant `RULES.md` passages are read each time. The slice table in §2.3 lists the pages.

### 5.3 How it's recorded (decided; D11)
- **File:** `misc/docs/RULES_CHECK.md` (created in P0.1, seeded with the answers below), one section per state or domain.
- **Item fields:** id `R-n`, the `RULES.md` quote with page, the code location, the outcome, the status, the answer.
  - **Outcomes:** *discrepancy*, *rules silent* (implementation assumption), *implementation-only feature*, *suspected bug*.
  - **Statuses:** OPEN → ASKED → ANSWERED → FIXED in `<commit>`, or ACCEPTED.
- **What it records:**
  - Only deviations and silent areas. Matching rules are not restated, which keeps it from turning into a rules rewrite.
  - Decisions move to `DECISIONS.md`. Code changes follow only an answered item, in a `fix:` commit.
- The OPEN / ASSUMED / CLOSED idea is borrowed from claude-code-bga's `rules-clarification.md`, adapted: questions go to Jonathan, not to the game's authors.

### 5.4 Initial findings from this session
Read in code, not run. They were the first open questions. Jonathan answered Q-R1 to Q-R8 on 2026-10-21; the Status column below shows the outcome, and `RULES_CHECK.md` has the answers (`R-n` is Q-Rn).

| ID | Rules (`RULES.md`) | Code | Finding | Status |
|---|---|---|---|---|
| Q-R1 | No passage. "Bail" doesn't appear in `RULES.md` | `php:confirmBail ~1996`; `states ~81` | Implementation-only feature: lose 1 Water and 1 Psych, return to the previous Pitch, take no Assets in the next Rerack. Where does it come from (a publisher ruling?), and should it be recorded? | ACCEPTED. Garrett's rule; the code is the reference; for the rulebook revision (R-1) |
| Q-R2 | p.11: "Players who climbed in the Climb Phase draw 3 Cards…" | `php:stNextDraw ~5635–5686` | **Suspected bug [inferred]:** a bailed player is appended to `finished_drawing` twice (`~5636` and inside the switch), so when any player except the last bails, the last player in Rerack order never draws. Verify on Studio: 2 players, the first in Rerack order bails; expected, the other draws 3; predicted, the Rerack ends early. | Confirmed on Studio; fixed in P0.2, `bb780d7` (R-2) |
| Q-R3 | p.7: "Resting skips your turn in the Climb and Follow Phases" | `php:stMatchingTechniques ~5848`, `stFlagPermanentAssets ~6213` | Both loop over all players (only `stFlagPermanentAssets` skips zombies), and neither checks `rested`. A player who rested can be offered Permanent Assets, and may score a token-only technique match (see Q-R7), during a Follow Phase they should skip. | ACCEPTED. Departs from the p.7 wording; New Rubber to confirm in the Follow Phase check (R-3) |
| Q-R4 | p.5 (diagram note): Water and Psych tracks "each numbered 0–6" | `utils.php:updateResourceTracker ~532` | Phil's cap is 7. Does Phil's mat differ? | ACCEPTED. Phil's cap is 7 (R-4) |
| Q-R5 | p.8: "refill it with 7 more, using Cards from the discard pile" | `utils.php:drawFromPortaledge ~623–629`; `php:argSelectPortaledge ~5359–5386` | Rules silent when the discard holds fewer than 7 of that type. The code tops up from the asset deck. | ACCEPTED. For the rulebook revision. **Checked and fixed in P5.4 gate 1** (`d82b28c`): the Asset deck isn't reshuffled after the top-up, and needn't be; the last card is dealt before the refill, and the new cards are shuffled (R-5) |
| Q-R6 | p.11: "If 4 of a kind are on The Spread, remove the last Card added and replace it…" | `php:setupNewGame ~419–430` vs `confirmAssets ~1086–1095` | At setup the removed card is shuffled back into the deck; during play it goes to the discard. Intended? | Unintended. Fixed in P5.2 gate 1 (setup path, `e64971a`); the during-play path checked in P5.3 gate 1: the code agrees, no fix (R-6) |
| Q-R7 | p.10: tokens "can be used instead of a Card when you match Technique symbols" | `php:stMatchingTechniques ~5876–5942` | A set made of 3 tokens and no card is offered as a match **[inferred; the allocation step wasn't traced]**. Intended? | ACCEPTED. Scores; the allocation step was traced in P0.2, and P5.11 rechecks it (R-7) |
| Q-R8 | p.15, Sendy Jammer: "only need 2 Cards with matching Technique symbols and any 1 Gear Card" | `php:stMatchingTechniques`, the allocation | First reading: sets made purely of wilds are excluded by `is_pure_wild_on_empty`. **The P0.2 trace corrected this:** wild-only sets already scored; the bug was that the greedy allocation didn't make the most sets (it spent wilds where a token would have done). | Answered: the most sets, then the least New Rubber, then the fewest tokens; fixed in P0.2, `b91ebb3` (R-8) |

**Server blind spots** (not rules questions):

| ID | Finding | Code | Proposed handling |
|---|---|---|---|
| B1 | `getAllDatas` writes globals, and game logic depends on one of those writes | `php:getAllDatas` `:753` (`player_order`), `:787` (`asset_discard`) at `c403704`; `php:stNextRound ~6506` reads `player_order` | `player_order`: removed in P5.2 gate 1 (`4307cd0`): `stNextRound` takes `Model\Players::order()`, and the stale global stays in the database, unused. `asset_discard`: done in P5.3 gate 1 (`1b521e7`): the payloads and `drawFromPortaledge` read the discard pile (`Model\Cards::discard()`), `updateAssetDiscard` is gone, and `getAllDatas` writes no global; the stale global stays in the database, unused. `StateView` is P6.2's |
| B2 | `setGlobalVariable` builds SQL with unescaped JSON. A value containing `'` would break the query. Player names can't contain `'` (Q-T3), so that case can't arise through names; whether any other stored value can isn't checked | `utils.php ~36–37` | Removed in P1.3 (`5caa754`): `setGlobalVariable` calls `bga->globals->set`, so no SQL is built from JSON. That includes the backslash escapes `json_encode` writes (non-ASCII characters, `"`, `\`, control characters), which the old SQL corrupted or rejected: é was stored as `u00e9` (U7 case 30). On Studio, é, the apostrophe and the escapes now round-trip (the re-run's cases 30, 32, 33). Q-T3 stays open |
| B3 | Thin server-side validation of client input: | | Client-sent player ids: P1.6–P1.9. Every other `act*` input is validated against `$args` in the slice that owns it, in separate `fix:` commits (D7). P5.6's (the climb, the Risk It, the bail) done: `af3f83a` |
| | • `confirmAssets` trusts the deck count and the Spread card ids | `php ~1007–1050` | |
| | • `rest`, `passClimbingCard` and `confirmPermanentAssets` trust a client-sent player id | `action.php ~306, ~321, ~337` | |
| | • Bomber Anchor's sub-actions are possible actions in about a dozen states where they're needed only for Bomber Anchor, so a client can call `confirmPortaledge` directly | `states` | Closed by P1.10 (2026-12-01; commit `ed40f16`): the entry is removed from the 12 states where the client never sends it, and `actConfirmAssetsForDiscard` from the 13 where it never does |
| B4 | Nested named functions break under namespaces | `php ~370–373`, `~4891` | P1.2 |
| B5 | `debug_goToState` is public with no guard, and is in the current production build | `utils.php ~929` | Fixed in P0.2, `53570af` (P1.1 checks that the guard is present) |
| B6 | Dead entries: `selectCharacter`, `confirmJesusPiece`, state 97 `testEnd`; an unused action parameter; a duplicate `case 10:` | `states ~32, ~279, ~294`; `action.php ~388`; `php ~5641` | P1.10 (2026-12-01; commit `ed40f16`): `selectCharacter`, `confirmJesusPiece`, state 97 and the duplicate `case 10:` are removed (the unused parameter went in P1.9b); P2.6's share moved to P1.10 |
| B7 | **Suspected bug [inferred]:** Simul Climb can't be used while choosing between the Crimper's two cards. The client enables it there (`js ~2397`), but state 60's possible actions lack `confirmAssets`, so the server should refuse it ("This game action is impossible right now"). Rules p.8: a Summit Beta token "You may use at any time on your turn". The same gap as the Bomber Anchor one fixed in `1aaad2b`. Verify on Studio: a Cool-Headed Crimper holding Simul Climb uses it while choosing | `states ~289–290` | Confirmed on Studio and fixed in P0.2, `512ce89` |
| B8 | **Latent bug:** Simul Climb runs the Rerack draw bookkeeping in `confirmAssets`: it removes the player from `rerack_1` and turns `x_cards` 1 into 3. That's harmless today, because the client keeps its stale "draw 1" and the server doesn't validate the count. It becomes visible with re-entry (D5) or with input validation (B3) | `php:confirmAssets ~1012–1020` | Fixed in P5.3 gate 1 (`5d9b4ec`), before D7's count check (`483c938`) would refuse that player's own draw of 1; seen on Studio (table 1023181, B5) |

---

## 6. Debug functions to replace the testing overrides

### 6.1 What the overrides force (uncommitted, `php:setupNewGame`)
As first read on 2026-10-15. Jonathan has edited the values since; the design below doesn't depend on them. They are set aside at the start of P0.2 (D4).
- **Climbing deck:** card `type_arg` 3 is put on top (`~307`, `~324`). There are commented slots for up to nine cards, inserted in reverse so the first ends on top (`~308–323`).
- **Summit Beta supply:** token 9 (Bomber Anchor) is put on top (`~338`, `~341`).
- **Characters:** character 10 (Cool-Headed Crimper) is forced into `available_characters`, replacing the first one (`~728–731`). A commented block does the same for 12 (Buff Boulderer).
- **Shared objectives:** a commented line fixes `[16, 11, 10]` (`~453`).
- **Also commented** (not in the request): personal objectives (`~746–749`), a Spread test (`~403–416`), three starting cards per player (`~765–768`).

### 6.2 Debug functions
All of them are `#[Debug(reload: true)]` [Debugging doc:217–236]. The attribute is `Bga\GameFramework\Actions\Debug` [`_ide_helper.php ~15`]. Every one starts with the Studio-only guard (§6.4).

**Rules for every P1.1 debug function** (decided in P1.1, 2026-10-24). Line numbers in this section's P1.1 additions are at `4cdc882`.
- **Commits:** (b1) holds the six functions below, from `debug_setAvailableCharacters` to `debug_endGameSoon`. (b2) holds the six under "Added in P1.1". One `tool:` commit each, each playtested on its own.
- **Placement:**
  - `modules/utils.php` (`UtilTrait`), after `debug_goToState`, since §3.1's `Debug\DebugTrait` comes from there.
  - Helpers get names without the `debug_` prefix, so they stay out of Studio's debug menu: "BGA will detect methods with this prefix" [Debugging doc:234].
  - The setup helpers extracted in P1.1a (`pickAvailableCharacters`, `initSharedObjectives`, `drawStartingSpread`) stay in `firstascent.game.php`.
- **Attribute:**
  - Written fully qualified, `#[\Bga\GameFramework\Actions\Debug(reload: true)]`. The legacy files have no namespace and no `use` lines, so an unqualified `#[Debug]` would name `\Debug` **[inferred: PHP semantics]**.
  - **Checked (P1.1b1 playtest, scenario 9):** `reload` takes effect in this legacy-loaded file. After a successful call, the window that made it reloads by itself. A refusal doesn't reload, and other open windows need a manual F5.
- **Guard:**
  - `throw new \Bga\GameFramework\SystemException('Studio only')`, as in §6.4. It's the current class [Game.php doc:1774–1775]; `\BgaSystemException` is deprecated [`_ide_helper.php ~3743`].
  - The guard never fires on Studio, so it is reviewed in code. If the class didn't resolve, PHP would raise an Error before any change, so the refusal would still hold.
  - `debug_goToState` keeps `\BgaSystemException` until P1.2 converts the legacy exception classes (§1.3).
- **Refusals:**
  - Refusals throw `\Bga\GameFramework\VisibleSystemException`, untranslated, shown as "Unexpected error" [Game.php doc:1777–1781]. The refusal playtests show that this namespace's exception classes load in the legacy file.
  - Every input is validated before the first write. A thrown exception also cancels all database changes and notifications [Game.php doc:1751].
  - Every function refuses in `gameEnd`.
- **Player ids (Q5):** a player parameter takes the player id. A refused id gets a message that lists the table's player ids and names.
- **Lists:**
  - Comma-separated ids; the first is the top card, or the first dealt.
  - Duplicates are refused (Q6), and so are ids outside the range.
- **Warnings (Q8):**
  - A game-log line: `$this->bga->notify->all('log_only', …)`.
  - The type has no client handler, like the code's other log-only lines, and the log keeps the line after the reload.
- **Current APIs:**
  - New code uses `bga->notify`, `bga->playerStats` and `bga->playerScore` (`CLAUDE.md`: new code follows `bga/current/`). This is their first Studio run in this file.
  - If one fails in the legacy-loaded file, the step stops and reports it. There is no fallback to the legacy calls.

**`debug_setAvailableCharacters(string $ids)`**, for example `"10"` or `"10,12"`
- **When:** `characterSelection` only.
- **Effect:**
  - Each listed id not yet chosen replaces a random unlisted entry in `available_characters`. The count stays at the remaining selectors + 1.
  - It refuses ids already chosen.
  - It warns, without refusing, when two listed ids share a mat (`[1,2]`, `[3,4]`, …).
- **Why it works:** the reload re-renders the selection from `gamedatas.available_characters` (`php:getAllDatas`).
- **Suits a debug function:** yes.
- **Decided in P1.1 (2026-10-24):**
  - Ids 1–12. Id 0, the zombie entry in `material.inc.php`, is refused. So are more ids than `available_characters` holds.
  - "Already chosen" means any player's `player_names_and_colors[...]['character']`.
  - It stores ints, as setup does. The old override pushed strings.
  - It also warns when a listed id is the other side of a chosen character's mat, or of an available character that stays (Q4).
  - The mats are the pairs in `pickAvailableCharacters` (`[1,2]` … `[11,12]`). The mat colors in `material.inc.php` match.

**`debug_stackClimbingDeck(string $typeArgs)`**, for example `"3,14,19"`, first = top
- **When:** any time.
- **Effect:**
  - Pulls each card from the climbing deck or the climbing discard and puts it on top in order, using the same `insertCardOnExtremePosition` as the override.
  - It refuses a card that is in play or in the crimper display.
- **Suits a debug function:** yes. It takes effect at the next draw.
- **Decided in P1.1 (2026-10-24):**
  - Ids 1–70.
  - Cards are looked up with `card_type='climbing'`. The old setup override's query had no type filter, which worked only before the Summit Beta tokens and Asset cards were created.
  - "In play or in the crimper display" is location `in_play`. The Crimper's two cards both go there (`php:confirmRequirements ~1791–1792`).
  - Nothing draws from the climbing deck between setup and the first climb (the gap check). So a call during `characterSelection` gives exactly what the old setup override gave.

**`debug_stackSummitBeta(string $typeArgs)`**, for example `"9"`, first = top
- **When:** any time.
- **Effect:** pulls each token from the supply or the Used pile onto the supply top; refuses tokens in a hand.
- **Phil:** Phil's two starting tokens are dealt when character selection ends (`php:stNextCharacterSelect`). To control them, call this during `characterSelection`, before the last player confirms.
- **Suits a debug function:** yes.
- **Decided in P1.1 (2026-10-24):**
  - Ids 1–12.
  - Phil's deal is the only Summit Beta draw between setup and the first Climb Phase (the gap check).
  - In `chooseSummitBetaToken` it only reorders the supply, because the two offered tokens are recorded by id (`php:confirmClimbingCardChoice ~2619`).
  - The stack holds until the supply runs out. Then `summitBetaReshuffle` (`utils.php ~584`) shuffles the Used pile back in.
- **Companion (Q-T7, decided yes):** `debug_giveSummitBeta(int $typeArg, int $playerId)` puts a token straight into a hand, which is faster for token tests.
  - **Decided in P1.1 (2026-10-24):**
    - **When:** any time before the end.
    - Ids 1–12. The player must be at the table and not a zombie.
    - **From the supply or the Used pile:** the token moves to the hand (location `strval($playerId)`, as Phil's deal uses) and is added with `addHandSummitBeta` (`utils.php ~420`).
    - **In another player's hand (Q1):** it moves, and is removed from that player's `hand_token_tracker` with `removeHandSummitBeta`.
    - **Refused:** a token already in that player's hand, and the two tokens offered in `chooseSummitBetaToken` (`climbing_card_info['summit_beta_tokens']`), which `confirmChooseSummitBetaToken` later moves by id.

**`debug_setSharedObjectives(int $first, int $second, int $third)`**
- **When:** before the first Climb Phase, that is `characterSelection` or round-0 `drawAssets`. At setup the trackers, The Elitist's +4 score and the objective statistics are initialized (`php:initSharedObjectives`, called from `setupNewGame` since P1.1a); climbs update them later.
- **Effect:**
  - Reverts the current set's setup effects (The Elitist's +4 and its statistic).
  - Runs `initSharedObjectives(ids)` (extracted in P1.1a).
  - Reloads, since `view.php` renders the objectives from the global (`view.php ~34–54`).
  - It refuses duplicates and ids outside 1–16, and warns about two sides of one token (`[1,2]`, `[3,4]`, …).
- **Suits a debug function:** yes, with that timing restriction.
- **Decided in P1.1 (2026-10-24):**
  - **When (Q7):** the window above is kept: `round` is `'0'` and the state is `characterSelection` or `drawAssets`. Nothing reads or changes the set between setup and the first climb.
  - **Pairs:** the token pairs come from `$shared_objectives_pool` in `setupNewGame` (`~422`), consistent with RULES p. 3 ("8 Objective Tokens — Double-sided"). `material.inc.php` has ids `'1'`–`'16'` and no pairing.
  - **Types:** ids are passed as ints, because objective 10's check in `initSharedObjectives` is strict.
  - **Revert, effect by effect:**
    - `current_shared_objectives` and `shared_objectives_tracker` are overwritten by `initSharedObjectives`.
    - If The Elitist (11) is in the current set, for each player: `player_score` −4 (`bga->playerScore`, `null` message), `score_tracker[...]['objectives']` −4, `shared_objectives_met` −1 and `shared_objectives_points` −4.
    - The current set's own statistics (`stats.json` ids 42–57, one per objective; `the_elitist` is 52): their rows are deleted from the framework's `stats` table (option (i), Q3). After the call only the set in play has these statistics, as after a real setup, and `initStat` never meets an existing row.
    - That table and its columns (`stats_type`, `stats_player_id`, `stats_value`) are undocumented. They appear only in an error message [Troubleshooting doc:29–31], which also names the unique key `stats_table_id` on type and player (P1.1b1 pre-code check 3). A code comment says so, and the name → id map is written out in the function with a comment pointing to `stats.json`.
    - **Checked (P1.1b1 playtest, scenarios 3 and 6, with the scenario 6 addition):** the delete on `stats_type` and `stats_player_id` runs without an SQL error. After two calls, the end-of-game statistics show lines only for the last set, so the replaced sets' rows were deleted. `stats_value` isn't used, so it stays unchecked.
  - **Then:** `initSharedObjectives($ids, $this->loadPlayersBasicInfos())`.
    - **Checked (P1.1b1 pre-code check 1):** `loadPlayersBasicInfos()` gives `initSharedObjectives` what `setupNewGame`'s `$players` gave it. The method reads only the keys of `$players`, never the values (`foreach ($players as $player_id => $player)` at 689, 740, 747 and 755), and both arrays are keyed by player id. The P1.1b1 stub harness gave identical results with both arrays in 13,440 runs (every ordered set, 2–5 players).
  - **Check (P1.1b1 playtest):** set the objectives, run `debug_endGameSoon`, play to the end, and check the end-of-game statistics. There is one line for each objective in the new set, and none for the replaced ones.

**Extras** (Q-T6, decided yes):
- `debug_endGameSoon(int $playerId)`: sets the player's ropes so that the next climb triggers the end. It replaces the `testEnd` state (97).
  - **Decided in P1.1 (2026-10-24):**
    - **How the end works today:**
      - Each climb appends the hex to `pitch_tracker`, which starts as `['0']`.
      - At the end of each Follow Phase, `stFlipPlayedAssets` (`~6120`) goes to `preGameEnd` when any tracker has 9 entries.
      - The client shows 9 − the tracker's length as the rope count (js ~251).
    - **Effect:**
      - It inserts `'0'` entries right after the leading `'0'` until the tracker has 8 entries, which leaves one rope. Nothing else changes.
      - The next climb makes 9 entries: the final-round banner appears (utils.js ~2292), and the game ends after that round's Follow Phase.
      - Bail results are unchanged. `confirmBail` takes `[count − 2]`, or `'0'` when the tracker has fewer than 3 entries.
    - **Refused:**
      - A player who hasn't climbed (`pitch_tracker` is `['0']`). After the reload the client places the meeple only from `pitch_sets` (js ~286–358), so the meeple would vanish and the next climb would throw (Q2).
      - A tracker with 8 or more entries.
      - A zombie.
      - `preGameEnd` and `gameEnd`.
    - **Warned (Q2):** a player with exactly one climbed pitch. If they then have no available pitch, the client's bail highlight (js ~1939–1943) looks up `pitch_0_border` and throws. **Gone since P5.5** (`7d08c19`): the server sends the Pitch a bail goes to, and none is highlighted for a bail off the board.
    - **Known, not handled:** with Grand Traverse in play and hexes 1, 2 and 3 climbed, its sequence check reads an undefined key `'0'`. That's a PHP warning, with no change in outcome.
    - **Not chosen:** a debug global read by the end check. It would put a hook in game logic, and the client wouldn't show the last rope or the banner.
    - **Replaying the end:** the table really ends, and Studio saves can't be restored after the end, so make a save before the triggering climb.
    - `testEnd` itself is removed in P2.6. `states.inc.php` doesn't change in P1.1. **Note (2026-12-01):** P1.10 removed it, not P2.6 (`states.inc.php`, commit 2 of P1.10).
- Tooling used in other steps: `debug_frameworkCheck` (P1.2), `debug_globalsShape` (P1.3), `debug_testNotifReject` (P4.2), `debug_snapshot` (P4.3), `actDebugReenter` (P5.1 gate 1: a Studio-only action in `AnyTimeSummitBetaActions`, not a debug function; removed when P5.9 builds D5).

**Added in P1.1: the (b2) functions** (decided 2026-10-24)

The P1.1 gap check (`progress.md`) found overrides that none of the functions above covers. Jonathan chose a debug function for each (option A), so §6.3 stays dropped. The purpose of each function is decided. The signatures and the details marked "proposed" were proposed in P1.1. Jonathan decided them at the start of (b2), on 2026-10-28, with four more answers given during (b2).

- **`debug_stackPersonalObjectives(string $ids)`**
  - **Replaces:** the personal-objective pushes in `setupNewGame` (544–548).
  - **Decided (2026-10-28), as proposed:**
    - `characterSelection` only; ids 1–12.
    - It moves the listed ids to the end of `personal_objective_deck`, so they are dealt in the order listed. `confirmCharacter` pops two per player (`~973–974`).
    - It refuses ids already dealt (`personal_objectives`).
    - The old override appended its ids, which could deal an objective twice. This function moves them, so it can't.
- **`debug_stackAssetDeck(string $typeArgs)`**
  - **Purpose:** puts Asset cards on top of `asset_deck`, first = top. It covers the during-play redraw for 4 of a kind (`php:confirmAssets ~1097–1107`).
  - **Decided (2026-10-28):**
    - Any time before the end.
    - Cards come from the deck or the discard pile, as "Asset cards" below says.
- **`debug_giveAssets(int $playerId, string $typeArgs)`**
  - **Replaces:** the three starting cards in `setupNewGame` (563–567).
  - **Decided:** it updates `resource_tracker` with `updateResourceTracker($player_id, 'add', null, null, $types)`, as normal draws do (`php:confirmAssets ~1056, ~1068`). The old override only moved the cards.
  - **Decided (2026-10-28):**
    - Any time before the end. Cards come from the deck or the discard pile, as "Asset cards" below says.
    - The player panels (Gear, skill, Water/Psych and technique icon counts) show the gift after the reload.
    - It doesn't touch the end-of-game statistics.
    - There is no hand limit (RULES.md p. 11), so the number of cards isn't checked.
    - It refuses a player who hasn't chosen a character yet. `updateResourceTracker` reads the player's character (the maximum Water and Psych, and Sendy Jammer's wild Gear).
- **`debug_discardSummitBeta(string $typeArgs)`**
  - **Replaces:** the token moved to the Used pile in `setupNewGame` (334).
  - **Decided (2026-10-28):**
    - Ids 1–12. It moves tokens from the supply to the top of the Used pile, first = top. Only the supply is allowed.
    - **Refused:**
      - a token in a hand;
      - a token already in the Used pile;
      - the two tokens offered in `chooseSummitBetaToken` (`climbing_card_info['summit_beta_tokens']`), refused as `debug_giveSummitBeta` refuses them. They are still in the supply while on offer, and `confirmChooseSummitBetaToken` moves them by id.
- **`debug_forceDie(int $face)`**
  - **Replaces:** the commented die rolls (`// $face_rolled = …` at 1866, 2495 and 4856).
  - **Decided:** the three roll sites read the global only when `getBgaEnvironment() === 'studio'`, so outside Studio the rolls stay `bga_rand(1, 3)`. The sites are `riskIt` (`~1865`), the climbing card's risk die in `confirmClimbingCardChoice` (`~2494`) and `confirmLuckyChalkbag` (`~4855`).
  - **Decided (2026-10-28):**
    - Faces 1–3, and 0 clears it. A new call overwrites the face set before.
    - It applies to one roll only, at whichever of the three sites rolls next.
    - The three sites call one helper, named without the `debug_` prefix (`rollRiskDie`). The helper reads the global only when `getBgaEnvironment() === 'studio'`. Otherwise, and when no face is set, it returns `bga_rand(1, 3)`. It clears the global after using it.
    - When a forced face is used, a game-log line names the face and the site, sent with `$this->bga->notify->all('log_only', …)`. It isn't a warning, so it doesn't have `logDebugWarning`'s "Debug warning: " prefix.
    - The commented `// $face_rolled = …` lines at the sites stay; (d) removes them.
- **`debug_redrawStartingSpread(string $typeArgs)`**
  - **Replaces:** the Spread test in `setupNewGame` (401–414).
  - **Decided:** it refills the Spread through the setup path, `drawStartingSpread()` (extracted in P1.1a), so `checkSpread` and the setup redraw loop run as they do at setup.
  - **Decided (2026-10-28), as proposed:**
    - `characterSelection` only, because Rack Up hasn't drawn from the Spread yet.
    - It moves the four Spread cards back into `asset_deck` and shuffles it, as at setup. Then it puts the listed Asset cards on top (an empty string skips that) and calls `drawStartingSpread()`.
    - With four Gear cards on top, it reaches the redraw loop's edge case in about 1 call in 92 (`TODO.md`, R-10).
  - **Decided (2026-10-28):** copies in the Spread count as deck copies when the list is checked, since they are in the deck when the listed cards are stacked.
  - **Checked (P1.1b2 playtest, scenario 2):** Studio's debug popin submits an empty string, and `("")` deals a new Spread with no listed cards.
- **Asset cards** in `debug_stackAssetDeck`, `debug_giveAssets` and `debug_redrawStartingSpread` (decided 2026-10-28):
  - Allowed locations: the deck or the discard pile only. Every other location is refused: a hand, an Asset Board, the Spread (except in the redraw, above) or the Portaledge.
  - When copies are in both, the deck's are taken first. Within the deck or the discard pile, the bottom-most copy is taken first.
  - A copy taken from the discard pile is also removed from the `asset_discard` global (`updateAssetDiscard`), so the global stays in sync with the pile.
- **Open for (b2), answered 2026-10-28:** an Asset `type_arg` names a card with several copies, so a repeated id could mean two copies.
  - **Answer:** a `type_arg` is the material's number in `material.inc.php`. In the three Asset functions, a repeated `type_arg` means that many copies. The call is refused if fewer copies are in the allowed locations.
  - This replaces Q6's duplicate refusal for these three functions only. Every other list keeps Q6, and the (b1) functions don't change.

### 6.3 For overrides that must run inside `setupNewGame`: a setup-overrides file (dropped, D4)
**Dropped.** P1.1's gap check (2026-10-24) found no override that needs it, so it stays dropped, and U8 and Q-T5 stay moot. The design is kept below for reference.

This matches the current way of working (edit a file, deploy, create a table) without touching tracked files.
- **File:** `misc/local/setup_overrides.php`, gitignored. It returns an array, for example:
  `['climbing_top' => [3], 'summit_beta_top' => [9], 'characters' => [10], 'shared_objectives' => [16, 11, 10]]`
- **Read by:** `Rules\Setup`, only when `getBgaEnvironment() === 'studio'` and the file exists.
- **Why `misc/`:** it "won't be packaged for deployment" (`misc/README`).
- **[unverified U8]** Whether Studio's runtime can read files under `misc/`. **Check (P1.1):** a debug function reports `file_exists`.
- **Fallback location:** `modules/php/Local/` (gitignored). Then P7.4 deletes it from Studio before the release build.

### 6.4 Are debug functions Studio-only?
- **The docs don't settle it.** They describe the functions in "the debug menu of the Studio" [Debugging doc:230] and never say production refuses them.
- **claude-code-bga says the opposite:** `debug_*` functions "are public PHP, callable by any client that knows the name" (`debug-helpers.md`).
- **So every debug function starts with:**

  ```php
  if ($this->getBgaEnvironment() !== 'studio') {
      throw new \Bga\GameFramework\SystemException('Studio only');
  }
  ```

  `getBgaEnvironment()` is documented [Game.php doc:2098–2100].
- **This includes the existing unguarded `debug_goToState`** (B5), which is guarded in P0.2.
- Production can't be tested from Studio (U16). The guard makes the question moot. Asking BGA would settle it for the record.

---

## 7. BGA components: what is adopted, and when

The migration keeps the current appearance and behavior by default. **Decided (D8, 2026-10-21):** every row below is adopted. The last column gives the timing; the rows that were "Candidate" in the draft changed to "Adopt", and the "Not recommended" row stays out. Components adopted in P8 change appearance or schema on purpose, so they come after the parity-only migration (D10).

| Component (doc) | Could replace | Effort | Visual or behavioral change | Recommendation |
|---|---|---|---|---|
| `bga->globals` [Game.php doc:247] | the custom `global_variables` table | S | None | Adopt (P1.3) |
| `bga->notify`, `playerStats`/`tableStats` [Game.php doc:1071, 1374] | the deprecated calls | S | None | Adopt (P1.4) |
| `playerScore`/`playerScoreAux` [PlayerCounter and TableCounter doc:20] | 8 raw score SQL updates | S | None with a `null` message | Adopt (P1.4) |
| Deck through `deckFactory` [`_ide_helper.php ~2274`] | `getNew('module.common.deck')` | S | None | Adopt (P1.5) |
| `_private` notifications [Game.php doc:1144] | 15 public/private pairs and their client ignore predicates | M | None visible | Adopt (P5 slices) |
| `statusBar` [Game.js doc:1923–2052] | `addActionButton` (80 sites), title writes, `removeActionButtons` (18 sites) | M | None intended. Colors map 1:1; `autoclick`, `confirm` and `tooltip` options become available. `removeActionButtons()` is documented as removing all buttons [:2050]; in the source it empties the whole bar, as the legacy call does (P5.1 gate 1, fact (b)) | Adopted (P5.1 gate 2): the 87 buttons through `StatusBar.button()`, `clear()` for the 20 `removeActionButtons`, `restore()`, and `setTitle` at the one `updatePageTitle` site; the game's own titles stay the game's (G2-4). A `<button>` needs three CSS rules to keep the `<a>`'s look (`BGA_PITFALLS.md`, "Client") |
| `dialogs` [Game.js doc:1432] | `confirmationDialog` (4 sites) | S | The Bail and Permanent Assets dialogs add their own content to `.standard_popin > .clear` once it opens; the promise dialog may not build it in the same way or at the same time | Adopted (P5.1 gate 2; moved from P3.4, `DECISIONS.md`, "P3.4: calls through `this.bga.gameui`; …"): the 4 sites on `bga.dialogs.confirmation(…).then(…)`, and `showMessage` on `bga.dialogs`. The popup is built synchronously with the same structure, so the Bail and Permanent Assets content is still added after the call; no difference was reported in the playtest |
| ItemManager [ItemManager doc] | the Deck plus 30 raw SQL queries | L | Schema change (an `order` column); typed values (ints where today's strings are) risk subtle comparison bugs [ItemManager doc:567] | Adopt in P8, before resubmission because of the schema change (D8) |
| PlayerCounter/TableCounter + `ebg.counter` [PlayerCounter and TableCounter doc; Counter doc] | panel numbers (Water/Psych, ropes, hand count, skills, techniques), round and phase | M | Counters animate changes (100 ms default); extra `setPlayerCounter` notifications | Adopt during the migration, in the P5 slices that own each counter (D8); fits §4.1 |
| BgaAnimations [BgaAnimations doc] | `moveToNewParent` and the 96 CSS keyframe animations | L | Different motion curves and timings; different z-index handling | Adopt in P8, per component (D8) |
| BgaCards [BgaCards doc] | hand, Spread, Portaledge, Asset Board card handling | L | Layout and selection styles change | Adopt in P8 (D8) |
| BgaDice [BgaDice doc] | the risk die (`js:notif_rollDie ~10713`) | M | Die look and animation change | Adopt in P8 (D8) |
| BgaScoreSheet [BgaScoreSheet doc] | the scorecard (`utils.js:toggleScorecard ~1801`) | M | End-of-game presentation | Adopt in P8 (D8) |
| Zone [Zone doc] | several meeples on one summit (T25) | S | How stacked meeples are laid out | **Not adopted** (Jonathan, 2026-12-22, P5.5's decision 5): it takes item sizes in fixed pixels, and its doc warns against it for responsive layouts. T25 is fixed without it (`b6db620`) |
| Last-turn banner [Game.js doc:1335] | the game's own final-round display | S | A different look | Adopt in P8 (D8) |
| BgaAutofit | already used (`js:18`) | — | — | Keep |
| BgaZoom, BgaJumpTo, Scrollmap, Draggable, ExpandableSection | nothing equivalent today; zoom is discouraged [UX guidelines:120–150] | — | — | Not recommended |

---

## 8. Regression strategy

### 8.1 IDs
**TODO items (`TODO.md`, in file order):**

| ID | Item | ID | Item |
|---|---|---|---|
| T1 | Summit Beta token looks selectable on the opponent's turn | T17 | Bomber Anchor in `chooseSummitBetaToken`: a pitch drawn in front of the token |
| T2 | Rerack box proportions on mobile | T18 | "Hide card(s)" untranslated comparison |
| T3 | Permanent-asset tokens jump on mobile | T19 | `refillPortaledge` first-step card backs |
| T4 | Scorecard responsiveness | T20 | Card-49 race |
| T5 | `asset_hand_to_board` z-indices | T21 | Hidden Portaledge or crimper display should reappear before animating |
| T6 | Dark-mode colors (3 items) | T22 | Benighted technique-token card discarded too early |
| T7 | Crimper Confirm hides the popup | T23 | SQL strict-mode game creation (dropped 2026-10-30: Jonathan's judgement, D9) |
| T8 | Phil and Summit Beta tokens after confirming a pitch (Jumar, Extra Water) | T24 | `utils.php` vs `Utils.php` casing |
| T9 | `onSelectResource` math when risking | T25 | Summit meeple overlap (forest board) |
| T10 | Phil, Trifecta and Guidebook requirement switching | T26 | Bomber Anchor in `selectPortaledge` and `riskSummitBeta` |
| T11 | Guidebook must deselect after a failed climb | T27 | Trade after confirming a pitch |
| T12 | Wrong card in front during Asset Board discard | T28 | Dirtbag / Black Elk / Jumar scenario |
| T13 | Water/Psych red border pop-in | T29 | Player id length assumptions |
| T14 | Trifecta drawer "undefined" | T30 | Toggle-button vestiges |
| T15 | Crag Dog: 0 → −1 Psych on the client | T31 | Reference card: a resting climber lays down the meeple |
| T16 | Spectator: `asset_display_to_board` snaps | T32 | Implicit globals |

**Freeze scenarios (`FREEZE_INVESTIGATION.md`):**

| ID | Scenario |
|---|---|
| F1 | S1, watcher: the Portaledge is hidden during an opponent's rest (§8.0 #1a, #1b) |
| F2 | S1, active player: rest or trade with the Portaledge hidden (#2) |
| F3 | S1, Bomber Anchor with the Portaledge hidden (#3, §8.4 retry) |
| F4 | S2: Rerack, Simul Climb or Bomber Anchor in `climbOrRest` (#4, §8.4 variants) |
| F5 | S3: Bomber Anchor → hand click → Undo Token, then the next Portaledge window (§8.4) |
| F6 | S4, crimper watcher with `#crimper_display` hidden (#6) |
| F7 | S4, `#climbing_slot` hidden, then `cleanUpClimbOrRest` |
| F8 | S1 click-time variant: Bomber Anchor during your own rest without hiding |
| F9 | S5: ignored + dynamically synchronous notifications |
| F10 | S6: log formatting throws (names with `-` and, if Studio allows them, accents; unknown ids). Player names can't contain `'` (Q-T3) |
| F11 | S7: concurrency (`onUndoSummitBeta` not awaited; card-49 double Portaledge; duplicate token chains; `retractClimbingCard`'s stale title) |
| F12 | `shareEffect*` releases only for card 49 |
| F13 | The replay check: a replay of a new game with a rest, from each seat, to the end, with no new console error and no `[FA animation fallback]` warning other than the expected ones (P1.3, passed (`5caa754`; `progress.md`, 2026-11-11); P1.4, passed (T6, table 1006175; `progress.md`, 2026-11-20), added to P1.4 by Jonathan's decision, not one of the plan's planned repeats). The replay fix is `4e82116` |

### 8.2 Tools
- **Studio playtests** with one browser tab per player (the red arrow or `testuser` [Tools doc:21–24]) and a spectator tab.
  - Express-start tables are real-time and are abandoned when no client stays on the page. Keep every player's tab open (a claude-code-bga pitfall).
- **Save and restore** [Tools doc:40–52; Debugging doc:24–28]:
  - three slots per table;
  - restore doesn't work after the game ends, nor across tables;
  - save just before a scenario's critical action, and replay it after each client-only change in the same step. After a schema or state change, use a new table.
- **Debug functions** (§6) build the scenarios: token and card stacks, characters, objectives, the end-game shortcut.
- **Browser harnesses** in `misc/tests/`, served with `py -m http.server`, for isolated modules:
  - Animations, Notifications, StatusBar, Log formatting, and later the requirement checker;
  - they continue the 2026-10-14/15 harness practice, now tracked in git (Q-T4, decided yes).
- **The dev snapshot and consistency check** (§4.4), plus console watches for `[FA animation fallback]`, `[FA notif error]` and `[FA notif backstop]`.
- **Studio's Input/Output debugging section** [Tools doc:54–61] to confirm which notifications reached a client.
- **The gate:** Jonathan's playtest on Studio remains the gate for every commit.

### 8.3 R-full (P4.4–P4.6, P7.3, and the end of each slice for its own domain)
- Complete games with 2, 3, 4 and 5 players, on both boards.
- Each character and each Summit Beta token.
- The crimper.
- Risk it: every die face, plus a failure and retreat.
- Bail, trade, card 49, Headwall reveal, game end and a tie.
- Spectator view, replay, phone viewport, dark mode, a zombie player.
- Studio's minified-JS test (P7.3 only).

### 8.4 Mapping: where each item is fixed or re-verified

| Item | Steps | Item | Steps |
|---|---|---|---|
| T1 | P5.9 | T17 | P5.8, P5.10 |
| T2 | P5.9 | T18 | P5.7 (fixed, `35b4bbd`) |
| T3 | P4.1, P5.11 | T19 | P5.4 gate 2 (fixed, `755cb6d`) |
| T4 | P5.12 | T20 | P4.1 (warnings: 16, the double refill), P5.4 gate 2 (race: fixed, `afa6b6f`) |
| T5 | P4.1 (not fixed: still seen in its playtest), P5.3 gate 2 (fixed, `46d4032`) | T21 | P5.4 gate 2 (The Portaledge: fixed, `329fe8f`), P5.7 (the crimper display: fixed, `7b5fcb7`) |
| T6 | P5.1, P5.4 | T22 | P5.8 |
| T7 | Fixed before P5.7: the action bar's buttons in `c99e7d7`, the rest of the title bar in P5.1 gate 2 (`c009624`, UX-6) | T23 | Dropped 2026-10-30 (Jonathan's judgement, D9) |
| T8 | P5.6 gate 2 (fixed, `399c521`) | T24 | P1.2 (fixed: `0bce03f` renames `Utils.php` to `UtilTrait.php`, the casing problem; `c453c4a` deletes the `require_once`) |
| T9 | P5.6 gate 2 (closed: never reproduced) | T25 | P5.5 (fixed, `b6db620`, without Zone) |
| T10 | P5.6 gate 2 (fixed, `399c521`) | T26 | P1.9b (first run, 2026-12-01), P5.10 |
| T11 | P5.6 gate 2 (fixed, `399c521`) | T27 | P5.6 gate 2 (closed: kept as it is) |
| T12 | P4.1 (fixed by rule 6 [inferred]: not seen in its playtest), P5.11 | T28 | P5.6 gate 2 (fixed, `399c521`) |
| T13 | P5.6 gate 2 (fixed, `399c521`) | T29 | P1.5, P3.3, P5.2 (its own code: none, 2026-12-15); the prefix compare in `highlightRoute` → P5.5 (fixed, `8cd041d`); `card_location varchar(26)` → P8, with ItemManager's schema change |
| T14 | P5.6 gate 2 (fixed, `8f445f0`) | T30 | P7.1 |
| T15 | P5.8 | T31 | UX-5 in the register (§12); P8 if decided |
| T16 | P5.6 gate 2 (fixed, `0207750`) | T32 | P3.1 (done 2026-12-06, `85c91ea`) |
| F1, F2 | P4.1, P5.4 | F8 | P4.1, P5.4, P5.10 |
| F3 | P4.1, P5.10 | F9 | P4.4–P4.6 (shown 2026-12-10: the counts fit the predicates; S5 settled by the framework's source), P5 (`_private`) |
| F4 | P4.2, P5.9, P5.10 | F10 | P3.5, P5.13 |
| F5 | P5.10 | F11 | P5.4, P5.7 (the retract's stale title: fixed, `35b4bbd`), P5.9, P5.10 (hygiene deferred from P4, §4.3.1) |
| F6, F7 | P4.1, P5.7 (done: the display is shown before its cards move, `7b5fcb7`) | F12 | P4.5 (bounded by the backstop), P5.4 (fixed) |
| | | F13 | P1.2, P1.3 (D9; passed (`5caa754`; `progress.md`, 2026-11-11)), P1.4 (added by Jonathan's decision, not a planned repeat; passed (T6, table 1006175; `progress.md`, 2026-11-20)), P2.2, P2.6, P3.5, P4.1, P7.3 |

**Server findings, rules items and UX items** (ids in §5.4, `TODO.md`, `RULES_CHECK.md` and `UX_CHANGES.md`):

| Item | Steps | Item | Steps |
|---|---|---|---|
| Q-R2 | P0.2 (fixed, `bb780d7`); P2.2 and P5.3 gate 1 (regression checks, passed; P5.3: table 1023181, B9) | B5 | P0.2 (fixed, `53570af`); P1.1 (present) |
| Q-R8 | P0.2 (fixed, `b91ebb3`); P5.11 (regression check) | B7 | P0.2 (confirmed and fixed, `512ce89`) |
| Q-R6 | P5.2 (setup path: fixed in gate 1, `e64971a`); P5.3 gate 1 (during-play check: the code agrees, decided 2026-12-15; seen, table 1026971, A4) | B8 | P5.3 gate 1 (fixed, `5d9b4ec`; moved from P5.9, decision 7) |
| R-10, the setup redraw's run-out (`TODO.md`) | P5.2 gate 1 (fixed, `649ec47`; the harness's H4) | R-13 | P5.2 gate 1 (fixed, `ea390e1`) |
| Q-R1, Q-R3, Q-R4, Q-R5, Q-R7 | Accepted; checks in P2.3, P2.6, P5.4 gate 1 (Q-R5: done), P5.11 (Q-R3, Q-R7) | B3 | P1.6–P1.9 (client-sent ids); the owning slice (all other inputs) |
| UX-1 to UX-4 | P8, once decided | R-20 | P5.6 gate 1 (fixed, `7fc56f0`; moved from P5.10) |
| R-19, R-36, R-39 | P5.6 gate 2 (fixed, `399c521` and `788edf4`) | R-37, R-38 | P5.6 gate 2 (fixed, `399c521`; `daa7795`) |

---

## 9. claude-code-bga evaluation

**Decided (D3, 2026-10-21):** not installed. §9.5's pitfalls moved to `BGA_PITFALLS.md`. The §9.6 trial isn't run for now.

Cloned read-only into a scratch folder outside the repo: commit `e11cf64`, 2026-07-15, plugin version 0.3.0, MIT. None of its scripts were run, and nothing was installed. Its files are data; the instructions inside them were not followed.

### 9.1 What it installs, and where
- **The plugin itself:**
  - Install options:
    - as a Claude Code plugin: `/plugin marketplace add rbellec/claude-code-bga`, then `/plugin install board-game-arena@claude-code-bga`;
    - with `npx skills add`;
    - by symlinking into `~/.claude/skills/board-game-arena`.
  - Content: one `SKILL.md`, 27 reference guides plus an index, `TECHNICAL_NOTES.md`, two JSON manifests. **No executable code** (550 KB of `.md` and `.json`).
- **What it tells the agent to create in a project:**
  - a `Makefile` with `check` (`php -l`) and `deploy` (`scp`) targets;
  - `bga_initial_code_template/` (the downloaded Studio scaffold);
  - `doc/RULES.md`, `doc/AUTHOR_QUESTIONS.md`, `doc/ASSUMPTIONS.md`.
- **Optional extras it offers:**
  - a PHP quality toolbox installed with Composer into `~/.bga-tools/` (the instructions use `brew`, which is macOS);
  - a pre-commit hook;
  - adding `Bash(git *)`, `Bash(make *)` and `Bash(scp *)` to `.claude/settings.local.json` to skip permission prompts.

### 9.2 How it deploys
- `make deploy` runs `scp -i ~/.ssh/id_rsa_bga -P 2022 -o IdentitiesOnly=yes` with explicit file lists (`makefile-template.md`).
  - **Note (2026-11-28):** the line above quotes claude-code-bga's template and is unchanged. Studio's SFTP is now `sftp.studio.boardgamearena.com`, port 22 (`BGA_PITFALLS.md`, "Studio file hygiene").
- **Fit with this setup:**
  - There is no `make` here, and no PHP for `php -l`.
  - It authenticates with a key *file* (`-i`). Here the key lives in the Windows OpenSSH agent, and Git Bash's `scp`/`ssh` don't use that agent by default.
  - Windows' own `C:\Windows\System32\OpenSSH\sftp.exe` (OpenSSH 9.5p2, present) does use it.
- **Credentials:**
  - The Makefile holds the username and the key path, not secrets.
  - It is committed in the skill's model. Here, per-user values belong in an untracked file, consistent with `.vscode/sftp.json`.
  - The skill does say never to read the private key.

### 9.3 What it does in the browser (Claude in Chrome)
- **Creating test tables:**
  1. Navigates to the Studio lobby and clicks "Play with friends", then "Create", with injected JavaScript.
  2. Overrides `window.confirm` to click "Express start".
  3. Goes to the player view, with one tab per player via `testuser`.
- **Reading errors:** the console.
- **Quitting tables:** `gameui.ajaxcall('/table/table/quitgame.html', …)`, or "Express stop" with `confirm` overridden.
- **The debug panel:** drives Studio's state jump by setting the input's value from JavaScript.
- **Management page:** clicks "Reload game informations", "Reload statistics" and "Reload game options" on the `studiogame` page.
- **Outside the normal loop** (reactivated-project recovery): "Overwrite working copy", "Create a new game project" and "Commit my modifications now".
- None of this uses the build or release controls, but several actions are state-changing management actions.

### 9.4 Conflicts with this repo's docs and procedures
1. **Commits:**
   - It says "Commit automatically after each completed step" with `git add -A`.
   - `PROCEDURES.md` says commit only after Jonathan's playtest, and stage by explicit path.
2. **Doc layout:**
   - It uses `doc/RULES.md`, `AUTHOR_QUESTIONS.md` and `ASSUMPTIONS.md`.
   - This repo uses `misc/docs/`, `DECISIONS.md` and questions to Jonathan.
3. **Scaffold folder:** it adds `bga_initial_code_template/` to the project, which isn't needed for a legacy project.
4. **Deploy:** the Makefile + `scp -i` model doesn't fit Windows with the OpenSSH agent and VS Code SFTP.
5. **Permissions:** blanket Bash allow rules conflict with "stop and wait for confirmation before anything destructive".
6. **Framework claims that contradict this repo's current docs:**

   | The skill says | The docs here say |
   |---|---|
   | A State constructor takes only id and type: "no name, description, or transitions" | Those are documented parameters, and `descriptionMyTurn` is mandatory for active states [States doc:36–46, 77, 180] |
   | `modules/php/material.inc.php` is auto-included | Only the root `material.inc.php` is [Material doc:7, :200]. On Studio (P1.2) the root file was not included for the namespaced `Game` until `Game.php:32` required it; a file under `modules/php` was not tried. Kept in this table by Jonathan's decision of 2026-11-02; see §1.3. |
   | "onEnteringState is NOT called after setup" | It is called after `setup` on a refresh [Game.js doc:62] |
   | `addActionButton` has no documented `confirm` or `tooltip` option | `statusBar.addActionButton` documents both [Game.js doc:1949–1965] |
   | Never pass a transition name to `setPlayerNonMultiactive` | It accepts "transition name, state id, or State class name" [Game.php doc:465–469] |
   | No comments anywhere in `dbmodel.sql` | Only comments on the same line as code are a problem [dbmodel doc:111–119]; this repo's file has full-line comments and works |
   | `self::` calls make PHP 8.4 print warnings that corrupt JSON | Doubtful **[unverified]**: this code makes 310 such calls on Studio's PHP today without visible warnings. P1.5 converts them anyway, for consistency |

### 9.5 Pitfalls worth keeping
Moved to `misc/docs/BGA_PITFALLS.md` (D3, 2026-10-21): Studio file hygiene, test-table friction, PHP and database, zombies and states, the client, and limits.

### 9.6 Scoped trial (kept as reference; not run for now, D3)
**Note (2026-11-28):** if the trial is ever run, its deploy script deploys only the game bundle (`BGA_PITFALLS.md`, "Studio file hygiene"), to `sftp.studio.boardgamearena.com` port 22, and "uploadOnSave paused" applies to the desktop only (the laptop deploys with WinSCP).

D3 (2026-10-21): the trial isn't run for now. Revisit it if manual deploy-and-test cycles become tedious. The proposal below is unchanged.

**Scope.** Mechanical early steps only: P1.2–P1.5 and P3.1–P3.5. Claude Code does: edit → deploy to Studio → smoke test in the browser → report. Jonathan still playtests before any commit.

**Guardrails:**
- **Studio only,** in a separate Chrome profile signed into Studio and nothing else; Claude in Chrome connects only to that profile.
- **Deploy script** `misc/tools/deploy.ps1` (tracked, no secrets):
  - per-user values (username) come from an untracked `misc/tools/deploy.local.json`;
  - it uses Windows' `sftp.exe` in batch mode with agent authentication;
  - an explicit allowlist of game files: root game files, `modules/php/**`, `modules/js/**`, and `img/*` only with a flag;
  - always excluded: `.vscode/`, `.git/`, `misc/`, `CLAUDE.md`, `_ide_helper.php`, `bga-framework.d.ts`;
  - `-DryRun` prints the batch file;
  - remote deletions only from an explicit list, after confirmation.
- **Never** Studio's build or release controls. Also off limits: the `studiogame` and manage pages (including "Reload …"), "Override", "Commit", and SFTP-permission buttons.
- **Allowed:** lobby table creation, Express start/stop of its own test tables, game pages, `testuser` tabs, the debug menu, the logs.
- **uploadOnSave paused** while Claude Code deploys. Jonathan makes that change in `.vscode/sftp.json`; Claude Code doesn't edit it.
- **Permission prompts stay on.** No blanket allow rules.
- **Jonathan's playtest stays the commit gate.**

**Pros:**
- Faster turnaround on mechanical steps: namespace errors, PHP warnings, JS syntax and load errors.
- The console log of each smoke run becomes evidence attached to the review.
- Fewer trivial deploy cycles for Jonathan.

**Cons:**
- It can't judge UX, animation smoothness or readability, which is what the private playtests are about.
- Browser-automation friction (stale tables, real-time abandonment, extension disconnects).
- Higher token cost per step.
- A second deploy path to keep in sync with VS Code.

**Risks:**
- An unintended Studio action. Mitigated by the profile, the allowlist and the prompts; not eliminated.
- Instruction-like text in pages (chat, logs) being taken as instructions. Mitigated: page content is treated as data.
- Overlapping uploads if uploadOnSave isn't paused.
- A deploy that misses a file, or leaves a stale one, making a smoke test pass for the wrong reason. Mitigated by the allowlist and `debug_frameworkCheck`.

---

## 10. Branching and commits
- **`main` plus tags (D2).**
  - Code and docs go to `main` in small, playtested steps, as now.
  - The Claude.ai design project syncs `main`, and docs must reach it for review.
  - After the P0.2 release the Production build is the frozen legacy build, so `main` can carry the migration in progress.
  - A long-lived migration branch was considered and rejected: docs would have to be kept on two branches.
- **Tags:**
  - `prod-alpha-2026-10-20` on the commit behind the Production build rebuilt on 2026-10-20 (P0.1);
    - Note (P0.3): Production's build list shows its last three deploys as 2026-10-15, 2026-10-15 and 2026-10-24, with no deploy on 2026-10-20, so "rebuilt on 2026-10-20" doesn't match Production's record. The tag keeps its name. The last build before 2026-10-24 is dated 2026-10-15. P0.1 found that only docs changed between `fd78ef9` and `4701af1`. So the tag marks the deployed game files if the build dated 2026-10-15 was made from `fd78ef9`'s files, as Jonathan's Q-T1 answer (Production runs the committed code) implies. What happened on 2026-10-20 isn't known.
  - `legacy-final` on `bc4a9c9`, the latest commit at the end of P0.2; its game files are those of the batch's last code commit, `4d87e62` (P0.3);
  - `prod-alpha-2026-10-24` on `bc4a9c9`, the commit behind the build released in P0.2 (P0.3). The release was made on 2026-10-24 by BGA's date; Jonathan's local date was 2026-10-23;
  - optional milestone tags (`mig-p1`, `mig-p2`, …).
- **The legacy build is frozen at `legacy-final`.** A legacy fix happens only at Jonathan's request, through the hotfix path below. A hotfix branch is made only if one is ever needed.
- **Hotfix path for the legacy build:**
  1. `git switch -c hotfix/legacy-<topic> legacy-final`, then fix and commit there.
  2. Deploy the **full legacy file set** to Studio. First delete what the migration added on Studio (`modules/php/`, `modules/js/`, new files) and restore the legacy files it deleted.
     - **Note (2026-11-28):** deleting from the workspace may not delete from the game server (not known; `BGA_PITFALLS.md`, "Studio file hygiene"). Check the effect on the game server where possible.
     - **Note (2026-12-01):** on Studio, a file deleted from the workspace leaves the game server once a later upload rebuilds the bundle (P1.10's probe C, `progress.md`, the 2026-12-01 P1.10 "done" entry); with no later upload, not known; for Production, not known.
  3. Jonathan playtests and builds the release from Studio.
  4. Redeploy `main`'s file set to Studio, deleting legacy-only files again.
     - **Note (2026-11-28):** the same unknown applies to these deletions (step 2's note).
  5. Tag `legacy-hotfix-<n>`.
  6. The hotfix branch is not merged into `main`, since the code has diverged. If the bug also exists in the migrated code, `main` gets its own `fix:` commit that references the hotfix. Both go in `progress.md`.
  7. Studio's own SVN [Tools doc:188–190] can snapshot Studio before step 2 as a backstop **[the "Commit my modifications now" button is described by claude-code-bga, not in this repo's docs]**.
- **Commit kinds:**
  - `struct:` (behavior-preserving), `fix:` (references a T, F or B id), `ux:` (references a UX id), `tool:` (debug and dev tooling), `docs:`.
  - Never mixed in one commit (`PROCEDURES.md` "Commits").
- **Bugs fixed as a side effect of migrating code:**
  - If the current API itself removes a bug in a 1:1 port (for example `bga->globals` quoting, B2), the fix may stay in the `struct:` commit. It is listed under "Side effects" in the commit message and in `progress.md`, and its `TODO.md` item is removed in a docs commit.
  - If the fix needs any code beyond the port, it is a separate `fix:` commit in the same step, after the structural commit, playtested on its own.
- **Staging and pushing:**
  - Stage by explicit path; one commit per concern.
  - Push (normal push) after Jonathan approves.
  - Each session writes a `progress.md` entry, and the plan's step status is updated in `MIGRATION_PLAN.md` through `docs:` commits.

---

## 11. End of the review phase

The review phase ends when:
1. Jonathan has approved this plan (with revisions) and recorded D1–D14 in `DECISIONS.md` (P0.1);
2. the final legacy fix batch is done and released (P0.2);
3. the tags exist and the working tree is clean (P0.3).

T23 and F13 are no longer conditions: D9 folded them into P1.

**Draft "Current phase" text for `PROCEDURES.md`** (adapted to the decisions; applied in P0.3, not before):

> ## Current phase: migration
> Code changes are made only as steps of `misc/docs/MIGRATION_PLAN.md`, one step per session, in plan order unless Jonathan reorders them. Each session names its step ID at the start. Editing a file outside the step's "Files" list needs Jonathan's go-ahead. P8's steps are written in its own planning session after P7.
>
> Structural, fix, UX and tooling changes go in separate commits (see "Commits"). Commit after Jonathan's Studio playtest of the step; push after Jonathan approves.
>
> The migration (P0–P7) is parity only (`DECISIONS.md`, D10): decided UX changes from `misc/docs/UX_CHANGES.md` are implemented in P8, not opportunistically. The exceptions are listed in D10.
>
> `TODO.md` bugs are fixed in the slice that owns them (`MIGRATION_PLAN.md` §8.4), not opportunistically.
>
> The legacy build is frozen at tag `legacy-final`. A legacy fix happens only at Jonathan's request, through the hotfix path in `MIGRATION_PLAN.md` §10 (a branch from `legacy-final`, D2).
>
> Review-only sessions (planning, investigation) stay docs-only.

The "Scope before migration" section would then become history: moved into `progress.md` or deleted.

**Applied in P0.3:** the draft went into `PROCEDURES.md` unchanged (the heading reads "Current phase: migration"). The "Scope before migration" section was deleted; each of its items is recorded in `progress.md` (the 2026-10-14, 2026-10-15 and 2026-10-22 entries) or in `DECISIONS.md` (D9, for T23).

---

## 12. UX changes: the register, and when they are implemented

**Register (D10):** `misc/docs/UX_CHANGES.md` (created in P0.1). Each entry has:
- an id `UX-n` and a date;
- the source: private playtest, BGA review, Garrett, or Jonathan;
- the observation and the proposal;
- the decision: who decided, and when;
- the status: proposed → decided → scheduled (step) → done (commit), or rejected;
- the affected component or slice;
- before and after;
- the playtest check.

**Scheduling rule (D10, decided 2026-10-21):**
- The migration (P0–P7) is parity only. Only *decided* items are scheduled, and they are implemented in P8 (§2.3), after the components' structure has settled, so each change is made once.
- Exceptions:
  - D6's failure message (P4.2);
  - fixes for visible `TODO.md` bugs (for example T6), which stay in their slices as `fix:` commits;
  - the D8 component listed for the migration (PlayerCounter/TableCounter; Zone was the second until P5.5, which fixed T25 without it).
- If a decided item would change a component's structure, the owning slice notes it in the entry's "Affected component" field (P5 sub-step e), so the component doesn't block it later. The item itself is still implemented in P8.
- An urgent item goes through the legacy hotfix path (§10) instead.
- UX changes are always separate `ux:` commits with their own playtest.
- Proposed in the draft: decided items implemented in the owning slice (P5 sub-step e). D10 replaced that with P8.

**Inputs moved into the register (Q-P1, 2026-10-21):** the BGA review feedback that was at the top of `TODO.md` became UX-1 (tooltip positioning), UX-2 (round information in the Action Bar), UX-3 (refresh and continuity) and UX-4 (obvious card and deck interactions), and T31 became UX-5. All are "proposed"; moving them decided nothing.

---

## 13. Decisions and questions

Everything below was decided or answered on 2026-10-21. The decisions D1–D14 are recorded with their reasons in `DECISIONS.md` ("Migration plan decisions (D1–D14)"). This section keeps the pointers and what the draft had considered.

### Decisions (D)
- **D1 Approach and order:** as the plan proposes (Summary, §1, §2).
  - Alternative considered: client first. It would reach the freeze-related code sooner, but P1's debug functions, which set up client test scenarios, wouldn't exist yet.
- **D2 Branching:** `main` plus tags. A hotfix branch is made from `legacy-final` only if a legacy hotfix is ever needed (§10).
  - Alternative considered: a long-lived migration branch.
- **D3 claude-code-bga:** not installed. Its applicable pitfalls are in `BGA_PITFALLS.md`. The §9.6 trial isn't run for now (§9).
- **D4 Testing overrides:** replaced by the debug functions of §6.2, including `debug_endGameSoon` and `debug_giveSummitBeta`. The setup-overrides file (§6.3) is dropped unless P1.1 finds a gap. The overrides are set aside at the start of P0.2.
- **D5 No-transition flows:** a server self-transition where §4.1.1 and the P5.1 check say re-entry is safe, and an args-refresh notification elsewhere. If the P5.1 check shows re-entry has player-visible side effects, it goes to Jonathan as a UX question.
  - Alternative considered: keep today's client-side restoration, done through `StatusBar.restore()`.
- **D6 Handler failures:** the player sees a short non-blocking message, besides the console log and the re-render. The wording is translatable, and Jonathan approves it in P4.2 (§4.3). This is for now: revisit it after the P4.2 playtest if it proves noisy.
- **D7 Server-side input validation (B3):** client-sent player ids are fixed in P1.6–P1.9. Every other `act*` input is validated against `$args` in the slice that owns it. There is no later dedicated pass.
- **D8 Components:** every row of §7 is adopted, except Zone (Jonathan, 2026-12-22, P5.5).
  - During the migration: PlayerCounter/TableCounter, in the P5 slices that own each counter.
  - In P8, before resubmission: ItemManager, BgaAnimations (per component), BgaCards, BgaDice, BgaScoreSheet and the last-turn banner.
- **D9 Pre-migration leftovers:** the replay check (F13) is folded into P1 (P1.2, P1.3). The SQL strict-mode fix (T23) was folded in too, then dropped on 2026-10-30 (Jonathan's judgement, not a verified fact; `DECISIONS.md`, D9).
- **D10 UX register:** `UX_CHANGES.md`, with the scheduling rule in §12. The migration is parity only; decided items are implemented in P8.
- **D11 Rules-check record:** `RULES_CHECK.md`, in the format of §5.3, seeded with the answers to Q-R1–Q-R8.
- **D12 Private-alpha tables:** no formal cut-over. Jonathan releases only when no table is running. After resubmission every release must keep running tables working (§2.4).
- **D13 Local tooling:** harnesses are served with `py -m http.server`. A PHP CLI (the BGA docs name PHP 8.4) is installed in P0.2 for `php -l`, with Jonathan's confirmation in that session.
- **D14 Resubmission milestone:** after the full plan, including P8: the decided UX changes and the components adopted there.
  - Options considered in the draft: A, after P4; B, after the slices holding the bugs a reviewer is most likely to hit; C, after the full plan (P7); D, gated on readiness (the usability pass, P4 and B's bugs). The earlier decision in `DECISIONS.md` was C.
  - What carries over from the draft's analysis:
    - Resubmitting means releasing the migrated build to Production.
    - After that release, every later release must keep running tables working: the same state ids and global data, or an `upgradeTableDb` migration (D12).
    - The reviewer's main blocker is readability. The request was a usability-testing pass with new players on desktop and mobile, which this plan doesn't cover: it lives in the UX register (§12). The UX changes decided from that pass belong in P8.

### Rules questions (Q-R)
Answered on 2026-10-21. The answers, statuses and code locations are in `RULES_CHECK.md` and in the Status column of §5.4.
- **Q-R1** Accepted. Garrett's rule; the code is the reference; for the rulebook revision.
- **Q-R2** The bug is confirmed. Fixed in P0.2.
- **Q-R3** Accepted. Players who rested take part in the Follow Phase steps as the code does. It departs from the wording of p.7, and New Rubber's handling is to be confirmed.
- **Q-R4** Phil's cap is 7. Accepted.
- **Q-R5** Accepted. The code tops up from the Asset deck; it doesn't reshuffle the deck afterwards, and needn't (P5.4 gate 1, R-5); for the rulebook revision.
- **Q-R6** Unintended. Fixed in P5.2, with the during-play path checked in P5.3.
- **Q-R7** Accepted. A set of 3 Technique Tokens with no card scores.
- **Q-R8** 1 card plus 2 Gear wilds scores. Wild-only sets must score too; fixed in P0.2.

### Technical questions (Q-T)
- **Q-T1** Answered: the Production build rebuilt on 2026-10-20 is the committed code. Tagged `prod-alpha-2026-10-20` in P0.1. Note (P0.3): Production's build list shows no 2026-10-20 deploy; the last build before 2026-10-24 is dated 2026-10-15. The tag keeps its name; it marks the deployed game files if the 2026-10-15 build was made from `fd78ef9`'s files (§10).
- **Q-T2** Answered by D12: Jonathan takes part in most private playtests, they are real-time, and he releases only when no table is running.
- **Q-T3** Answered: BGA profile names can't contain apostrophes but can contain dashes. Whether they can contain accents is unknown. So test names with `-` (B2, F10); the apostrophe case can't arise through player names.
- **Q-T4** Answered: yes, harness files are tracked under `misc/tests/` (not packaged for deployment). P4.1 creates the first one.
- **Q-T5** Moot (D4): the setup-overrides file is dropped unless P1.1 finds a gap.
- **Q-T6** Yes: `debug_endGameSoon`, which replaces the `testEnd` state.
- **Q-T7** Yes: `debug_giveSummitBeta`, in addition to `debug_stackSummitBeta`.

### Process questions (Q-P)
- **Q-P1** Yes. The BGA review feedback and T31 moved into the UX register as UX-1 to UX-5, status "proposed" (§12).
- **Q-P2** Confirmed. The review format for code steps is as described in §2.1: chunks of a few hundred lines with a summary of intent, the residual diff for verbatim moves, and pattern/count/exceptions for sweeps.
