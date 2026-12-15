# Decisions



The reasoning behind key project decisions. Update this file when a decision changes.



## People and ownership

Jonathan (BGA: IndianaScones) develops First Ascent for BGA; Garrett is the game's publisher. BGA's reviewer (Ian) judged the game not ready for Alpha, mainly for overall UX readability, and requested usability testing with new players. UX and usability decisions belong to Jonathan and Garrett. Claude helps discuss and implement them.



## Migrate to the current BGA framework

The codebase uses the legacy framework (partly deprecated) and has no class structure. Migration and the class restructure are one effort: the current framework's class-based structure provides most of the restructuring. The plan is `MIGRATION_PLAN.md`; its decisions are D1–D14 in the next section.

Resubmission to BGA waits until the full plan is done, including P8 (post-migration UX and components; D14). Sizing: about 67–80 Claude Code sessions for P0–P7 [estimate, revised under "A lighter step process" below; it was 80–100], plus P8 (not yet sized). There are no dates: Jonathan's playtests and reviews set the pace.



## Migration plan decisions (D1–D14)

Decided by Jonathan on 2026-10-21, after reviewing `MIGRATION_PLAN.md`. The plan is no longer a draft. Each entry gives the decision, the reason, and where the plan describes it.

- **D1 Approach and order:** as the plan proposes. Server first; legacy-file preparation; two atomic switches (`Game.php`, `Game.js`); infrastructure (P4) before restructuring (P5); then domain slices. Reason: the legacy client talks to the server only through actions and notifications, so the server can move first, and the docs allow neither entry-point pair to coexist, so each switch is atomic and kept mechanical. Plan: Summary, §1, §2.
- **D2 Branching:** `main` plus tags. A hotfix branch is made from `legacy-final` only if a legacy hotfix is ever needed. Reason: docs must reach `main` for the Claude.ai design project's sync, and a long-lived migration branch would put them on two branches. Plan: §10.
- **D3 claude-code-bga:** not installed. Its applicable pitfalls moved from the plan (§9.5) into `BGA_PITFALLS.md`. The deploy-and-test trial (§9.6) isn't run for now; revisit it if manual deploy-and-test cycles become tedious. Reason: its commit, deploy and permission conventions conflict with `PROCEDURES.md` and this Windows/SFTP setup, but its pitfalls are worth keeping. Plan: §9.
- **D4 Testing overrides:** replaced by the Studio-only debug functions of §6.2, including `debug_endGameSoon` (Q-T6; replaces the `testEnd` state) and `debug_giveSummitBeta` (Q-T7). The setup-overrides file (§6.3) is dropped unless P1.1 finds an override the debug functions can't do; U8 and Q-T5 are then moot. Jonathan's uncommitted overrides in `firstascent.game.php` are set aside at the start of P0.2 (saved as a patch outside git; reverting the file needs his explicit confirmation). The first draft said P0.3; it moved because P0.2 edits the same file. Reason: edited tracked files mix test hunks with real changes and risk shipping them. Plan: §6, P0.2.
- **D5 No-transition flows:** as proposed in §4.1.1. A server self-transition where re-entry is safe, and an args-refresh notification elsewhere. If the U18 check in P5.1 shows that re-entry has player-visible side effects, it goes to Jonathan as a UX question. Reason: it replaces `restoreServerGameState()` outside client states with server data, and the inventory shows where re-entry is safe. Plan: §4.1.1.
- **D6 Handler failures:** when a notification handler fails, the player sees a short non-blocking message, in addition to the console log and the re-render. The wording is translatable, and Jonathan approves it at P4.2. This is for now: revisit it after the P4.2 playtest if it proves noisy. Reason: a failure should be visible to players and testers, not silent. Plan: §4.3. **Approved (Jonathan, 2026-12-08, P4.2–P4.3):** `_("Something went wrong while showing that move. If the game looks wrong, refresh the page.")`, shown with `bga.dialogs.showMessage(…, 'info')` (a white message at the top that goes away and isn't written to the game log), at most once per page load; the console error comes every time. Seen live once per load, as designed. Revisit after P5 adds the re-render (the "refresh" advice may then go), or sooner if it proves noisy.
- **D7 Input validation:** client-sent player ids are fixed in P1.6–P1.9. Every other `act*` input is validated against `$args` in the slice that owns it. There is no later dedicated pass. Reason: autowired actions replace the client-sent ids anyway, and the rest is easiest to validate where the slice rebuilds its args. Plan: §5.4 (B3), §2.3.
- **D8 BGA components:** the "Adopt" rows as planned. All "Candidate" rows are adopted, with this timing. Reason: the first two serve fixes inside the P5 slices, and the rest change appearance or schema, so they stay out of the parity-only migration. Plan: §7.
  - **During the migration:** PlayerCounter/TableCounter with `ebg.counter`, in the P5 slices that own each counter; Zone in the slice that fixes T25, as its fix.
  - **After the migration, in P8, before resubmission:** ItemManager, BgaAnimations (per component), BgaCards, BgaDice, BgaScoreSheet, and the last-turn banner. ItemManager must come before resubmission because of its schema change.
  - The "Not recommended" row stays out.
- **D9 Pre-migration leftovers:** the SQL strict-mode fix (T23) and the replay check (F13) are folded into P1. Reason: P1.2 and P1.3 re-check game creation anyway, so no separate legacy task is needed. Plan: §2.3 (P1.2, P1.3).
  - **Amendment (decided 2026-10-30, recorded 2026-11-02):** T23 is dropped. The item comes from a forum post from 2020, and Jonathan judges the issue benign. That is his judgement, not a verified fact: the cause was never traced. F13 stays folded into P1 (P1.2, P1.3).
- **D10 UX register:** `UX_CHANGES.md`, in the format of §12, with a changed scheduling rule. Reason: UX changes made once, after the structure settles, avoid doing them twice in code that P5 restructures, and a parity-only migration stays reviewable. Plan: §12.
  - The migration (P0–P7) is parity only. Decided UX items are implemented in P8.
  - Exceptions: D6's message (P4.2); fixes for visible `TODO.md` bugs (for example T6), which stay in their slices as `fix:` commits; the two D8 components listed for the migration.
  - If a decided item would change a component's structure, the owning slice notes it so the component doesn't block it later. The item itself is still implemented in P8.
  - Urgent items use the hotfix path (§10).
- **D11 Rules-check record:** `RULES_CHECK.md`, in the format of §5.3, seeded with Jonathan's answers to Q-R1–Q-R8. Reason: it keeps deviations and silent areas in one place without restating the rules. Plan: §5.3–5.4.
- **D12 Private-alpha tables:** no formal cut-over. Jonathan takes part in most private playtests, they are real-time, and he releases only when no table is running. Standing constraint after resubmission: every release must keep running tables working (same state ids and globals, or an `upgradeTableDb` migration). Reason: the private-alpha group is small and known; once outside players have tables, nothing can end them. Plan: §2.4.
- **D13 Local tooling:** harnesses are served with `py -m http.server`. A PHP CLI is installed for `php -l` in P0.2, matching the PHP version the BGA docs name (8.4; `bga/current/studio/Studio FAQ - Board Game Arena.md:9`). Installing it needs Jonathan's confirmation in that session. Reason: a lint pass catches syntax and namespace errors before a Studio deploy. Plan: §13.
- **D14 Resubmission:** after the full plan, including P8: the decided UX changes and the components adopted there. Reason: the reviewer's blocker is readability, and the UX changes and P8 components should be in before BGA looks again. Plan: §13.

**Q-P2:** the review format for code steps is confirmed as described in the plan: chunks of a few hundred lines with a summary of intent, the residual diff for verbatim moves, and pattern/count/exceptions for sweeps (§2.1).



## A lighter step process (2026-12-02)

Recorded 2026-12-03, from Jonathan's decision to speed up the migration.

- **The decision:**
  - One session and one playtest per step. The same session makes the step's commits, after the playtest passes; a second session is used only if the first runs out of context (`PROCEDURES.md`, "Step workflow").
  - Mutation tests only for steps that change input handling or logic. Verbatim moves and thin delegation get a script comparison against the old code.
  - The standing technical conventions that prompts used to repeat are in `PROCEDURES.md` ("Session conventions").
  - `progress.md` entries are short (about 80 lines at most). Prompts are saved as `misc/prompts/<step>.md`, not quoted in the entry. Entries before 2026-12-02 moved to `misc/docs/archive/`.
  - Merged steps (ids kept; the label is a range): P2.4–P2.5, P2.6–P2.7, P3.1–P3.3, P4.2–P4.3, P4.4–P4.6. Each P5 slice has two playtests, one per gate: gate 1 = (a)+(b), gate 2 = (c)+(d). P7.1's playtest is dropped; its check is part of P7.3's full regression.
  - The session estimates are revised (`MIGRATION_PLAN.md`, Summary): about 67–80 sessions for P0–P7, from 80–100.
- **The reason:** by Jonathan's reading of the track record P1.3–P2.3, almost no step broke anything after deploy, while each step cost two Claude Code sessions, two Studio playtests, a very long prompt and about 1,000 lines of log. The safeguards that matter stay; the ceremony around them goes.
- **Steps that keep full rigor:** P3.5, P4.2–P4.3 (the U9 experiment), P5.1's re-entry check, P5.9, P7.3 and P7.4. P2.3 was also on the list; it is done.
- **Unchanged:** the commit kinds, fresh tables (D12), the planned F13 replays and the rules checks.



## A zombie is not a valid opponent (2026-12-03)

Jonathan's decision of 2026-12-03, at P2.4–P2.5 (decision 8 of its prompt).

- **The decision:** a player who has left the game (a zombie) must not be selectable as an opponent, except when all of the player's opponents are zombies: not by the client's buttons or board selections, and not by the server, which takes an `opponent_id` today without looking at `zombie_players`.
- **The reason (Jonathan's words):** "if it was, another player could gain an advantage by targeting the zombie to provide benefits to instead of another active opponent."
- **Not implemented in P2.4–P2.5:** the migration is parity (D10). Every place that offers or accepts an opponent today is listed in `TODO.md`, "Server bugs"; the owning slice is P5.8. P2.4–P2.5's playtest never picks a zombie as an opponent.
- **Related:** `RULES_CHECK.md` R-26.


## P3.1–P3.3: how the client sweeps are done (2026-12-05)

Jonathan's decisions 1–5 of P3.1–P3.3's prompt (`misc/prompts/p3-1-p3-3.md`), recorded 2026-12-06.

- **Implicit globals (P3.1):** each name assigned without a declaration is declared with `let`/`const` (or `for (const x of …)`) at the scope of its first assignment; the misspelled `summmit_beta_coords` declaration is corrected.
  - **Why:** every method that uses one writes it before reading it, and no method reads a value another method left, so a local declaration keeps behaviour. Strict mode (the ES module, P3.5) makes the assignment throw.
  - Bare element globals become `$('…')` lookups. Strict mode doesn't need it; the plan asks for it.
  - `initRedoSB` and `finishRedoSB`, called plainly, store `guidebook_temp_type` on a local holding the game, captured in `onSelectConversion`: their own `this` is `window` today and undefined in strict mode.
  - Three undeclared *reads* (`type`, `i++`, `missing_requirements`) stay as they are: strict mode doesn't change a read (`TODO.md`).
  - Stop rule: a name not on the list, or one shared between methods, is reported before it is declared.
- **How `utils.js` reaches the game (P3.2): a closure variable, not `this.game`.** `let game;` in the `define` factory, set by the constructor (`new bgagame.utils(this)`), and `gameui` → `game` by whole word. It departs from the plan's wording.
  - **Why:** 8 sites run with a `this` that isn't the utils object: plain callbacks in `displayRequirements` and `updateWaterPsych`, and methods called with a foreign `this` (`highlightRoute` as an event listener, `checkTitlebarSize` as a MutationObserver callback, `animationPromise` bound with `null` at 51 sites). `this.game` would break them.
- **`firstascent.js`'s 50 uses of `gameui` (P3.2):** the 48 directly in a method become `this`, the 2 in `initRedoSB` and `finishRedoSB` the captured local. A callback's own `this` is never changed.
  - **Why:** after the switch, `gameui` is the framework object, so `.bind(gameui)` would bind handlers to it **[inferred]**.
- **Framework calls (P3.3), in both files:** the plan's table (`player_id`, `isCurrentPlayerActive()`, `isSpectator`, `format_block`, `addTooltipHtml`, `scoreCtrl[id]` → their `bga` calls), through `this` in `firstascent.js` and the closure's `game` in `utils.js`. `gamedatas` stays.
  - **Why:** both files call the same legacy members, and both must be off them before P3.5.
- **The Jumar check keeps `this.player_id`:** in `enableSummitBetaTokens`, `this` is the utils object, which has no `player_id`. The bug can't show **[inferred]**; it is filed for P5.10.
  - **Why:** P3 is behaviour-neutral (parity, D10).
- **Shown in the playtest** (table 1011585 and the replay of 1014935): the legacy and current values agree in a player's tab, a spectator's tab and a replay (`BGA_PITFALLS.md`, "Client").


## P3.4: calls through `this.bga.gameui`; API switches to P5.1; handlers as callbacks (2026-12-06)

Jonathan's decisions 1–3 of P3.4's prompt (`misc/prompts/p3-4.md`), recorded 2026-12-07. They depart from the plan's P3.4 table on purpose.

- **Every call goes through `bga.gameui` in P3.4:** `this.X(` → `this.bga.gameui.X(` for `addActionButton`, `removeActionButtons`, `confirmationDialog`, `showMessage` and `updatePageTitle`, and `this.notifqueue` → `this.bga.gameui.notifqueue`; in `utils.js`, `game.X(` → `game.bga.gameui.X(`. Arguments are unchanged; `confirmationDialog` keeps its two callbacks.
  - **Why:** `bga.gameui` is the game object in the legacy file (P3.3's probe), so each site calls the same function on the same object. The plan's other targets are different functions with unknown differences: `statusBar.removeActionButtons()` is documented as removing "all buttons", while the game also puts counters, requirement icons, messages and checkboxes in `#generalactions`; and two confirmations (Bail, Permanent Assets) add their own content to `.standard_popin > .clear` right after the dialog opens, which the promise dialog may not build in the same way or at the same time.
  - **The API switches move to P5.1:** `removeActionButtons` → `statusBar.removeActionButtons()`, `confirmationDialog` → `dialogs.confirmation(…).then(…)`, `showMessage` → `dialogs.showMessage`, with `addActionButton` → `statusBar.addActionButton` and `updatePageTitle` → `statusBar.setTitle` (`MIGRATION_PLAN.md`, P5.1 and the adoption table).
- **One `restoreActionBar()` method** wraps `this.bga.gameui.restoreServerGameState()`, next to `onUndoSummitBeta`; the 8 sites call it, and the `removeActionButtons()` calls beside them stay.
  - **Why:** a pure wrapper lets P5.1 replace the mechanism in one place. Not `bga.states.restoreServerGameState()`: the doc doesn't list `states` among the sub-components a legacy file gets, and it is documented for client states only, while the game uses it outside them (unverified, FREEZE Background 5).
- **The 69 method-name handlers become callbacks** (a gap in the plan): `'onX'` → `(evt) => this.onX(evt)`, and `(evt) => game.onX(evt)` in `utils.js`.
  - **Why:** `addActionButton` resolves a name on the object it is called on, and after P3.5 `bga.gameui` is not our `Game` **[inferred]**, so a name would do nothing or throw. Converting now keeps P3.5 syntax-only and is playtested in the legacy file. It is equivalent there **[inferred]**: the legacy call connects the click through `dojo.connect` with the game as scope, resolving the name on the game when clicked and passing the event, as the callback does.
  - **The parameter stays `evt`** (Jonathan, 2026-12-06): it adds 30 ESLint `no-shadow` hits in 13 methods whose own parameter is `evt`. Each callback passes on its own click's event, as the string handler did, so no rename.
- **Shown in the playtest** (table 1016946): the buttons, the confirmations, the restores after Undo Token, Undo Trade and Undo Pitch, and the no-transition flows behave as before.


## P3.5: members through `bga.gameui`; `gamedatas` and the log hooks; `core/Log.js`; a trimmed playtest (2026-12-07)

Jonathan's decisions 1–9 of P3.5's prompt (`misc/prompts/p3-5.md`), recorded 2026-12-07.

- **Commit (a): the members the files still took from `gameui` go through `bga.gameui`, in the legacy files:** `getActivePlayerId(`, `checkAction(`, `clienttranslate_string(` and `disconnect(` on `this`; `getActivePlayerId(`, `instantaneousMode` and `tooltips` on `game` in `utils.js`. Arguments unchanged.
  - **Why:** in the legacy file each is the same member of the same object (P3.3's probe); after the switch each is the same framework member on the framework's object, so the value doesn't change. Not `bga.players.getActivePlayerId()` or `bga.actions.checkAction()` now: they may be different implementations, and one site passes the active id to `notAZombie`, whose `includes` compares strictly. Those switches go to P5.1, with P3.4's.
- **`gamedatas`: `setup` assigns `this.gamedatas = gamedatas;` first** (commit (b)).
  - **Why:** the code uses `gamedatas.gamestate` 23 times (21 reads of `.name`, and the `descriptionmyturn` the title bar shows), which the framework keeps up to date on its own object, so the class's `gamedatas` must be that object. Not a getter: if the framework assigned `gamedatas` on the class, a getter without a setter would throw in strict mode.
- **Log formatting (U13): the game's `format_string_recursive` stays, and the framework's is pointed at it:** `gameui.format_string_recursive = (log, args) => game.format_string_recursive(log, args)`.
  - **Why:** the class isn't `gameui`, so defining the method doesn't reach the framework **[inferred]**. Not `bgaFormatText`: it only pre-processes the log and its args, while `logInject` works on the formatted string. That rewrite is P5.13's.
- **The `dojo/aspect` hook is recreated with `bga.gameui` as `dojo.string.substitute`'s fourth argument,** not the `Game`.
  - **Why:** it passed the game object, which was `gameui`. No template uses a `${key:format}`, so the argument only binds transforms the framework passes in. Whether to drop the hook is in `TODO.md` (P5.13).
- **`modules/js/core/Log.js` holds only that glue:** the `dojo/aspect` import and `installLogHooks(game)`, which the constructor calls where it installed the hook.
  - **Why:** it starts §3.2's `core/Log.js`, and its import makes the subfolder check (U12) real.
- **Two `struct:` commits, (a) then (b), and no rename-only commit.** (b) holds both `git mv`s with the syntax change: `define`/`declare` → `export class Game` / `export class Utils`, each `name: function (…) {` → `name(…) {` (`async` in front), each closing `},` → `}`, `constructor(bga)`, the imports, the `gamedatas` line, the log hooks and `new Utils(this)`. Indentation and comments unchanged.
  - **Why:** Git detects both renames with the change in one commit, and a rename-only commit would leave a state that can't be deployed.
- **Imports:** `./Utils.js`, `./core/Log.js`, and `bga-autofit` through `importEsmLib`. The `ebg/core/gamegui` and `ebg/counter` dependencies go: neither file uses `ebg.` beyond the `declare` line. `dojo`, `$`, `_` stay globals.
- **`Utils` keeps the game in a module-level `let game`,** set by its constructor: the 334 `game.` sites don't change, and one module holds one instance, so the closure means what it did.
- **Two temporary `[FA P3.5]` console lines,** at the top of `setup` and of `setupNotifications`: they show which entry file runs (U10), whether `setup`'s argument is the framework's object (a stop rule if not), and whether the framework also calls `setupNotifications` (every handler would run twice). Removed in P7 (`TODO.md`).
- **A trimmed playtest** (a deviation from the plan's): S-smoke on 2 players, played to the end and replayed from each seat; a 4-player table with a spectator through setup and the first climb only.
  - **Why:** the switch doesn't depend on the player count except in setup code.
- **Shown in the playtest** (tables 1010166 and 1018076, 2026-12-07): the new entry file runs; `setup`'s argument is `bga.gameui.gamedatas`, and the class has none before; `bga.gameui` is defined in the constructor; the framework doesn't call `setupNotifications`; the log redirect, the subfolder import and the 4-player layout work (`BGA_PITFALLS.md`, "Client").


## P4.1: the Animations module; rule 6 and errors as a fix; rules 7 and 8 moved; one playtest (2026-12-07)

Jonathan's decisions 1–8 of P4.1's prompt (`misc/prompts/p4-1.md`) and its "The playtest" section, recorded 2026-12-08. (The prompt asked for decisions 1–8 and "10"; there is no decision 10: it means "The playtest" section, Jonathan, 2026-12-07.)

- **Commit (a), `struct:`: `moveToNewParent`, `getStackingContextRoot` and `animationPromise`'s `'anim'` path move to `modules/js/core/Animations.js`, verbatim apart from the names:** the z-index tracker is a module-level `active_zIndex_map`; the game comes from a module-level `let game`, set by `initAnimations(game)`, which `Utils`' constructor calls; `$`, `dojo` and `CSSAnimation` stay globals; the module imports nothing.
  - **Why:** a verbatim port can be checked by a reverse map, and a module that imports nothing loads alone in the harness.
- **The API is `animate(element, className, { hooks, params, destroy, keepClass })`,** `hooks` being any `{ before?, after? }`, called exactly as `func` was. §4.2 said `moveTo`.
  - **Why:** `Game.js:10673` (`roll_die`) passes a custom `{ after }` hook, which a `moveTo` option couldn't express.
- **It resolves `{ ok: true }`, or `{ ok: false, reason }` on a fallback** (it resolved `undefined`), **and keeps a registry** (rule 10): one entry per wait, `{ id, path, className, origin, start, visibleAtStart, state }`, from the class being applied to the settle, with `setAnimationOrigin()` and `pendingAnimationWaits()` (copies).
  - **Why:** P4.2–P4.3 read both (the in-flight registry, `faSnapshot()`), and neither changes what a player sees: no caller reads the value (checked by script: every call is awaited, pushed, bound, passed to `Promise.all` or a bare statement; the one assignment, `card_anim`, is only awaited).
- **`'trans'` is dropped.** No call passes it; `animationPromise`'s delegator rejects any type other than `'anim'`, as an unknown type did.
- **`Utils` keeps two thin delegators** (`moveToNewParent`, `animationPromise`), so none of the 203 `animationPromise` sites and 127 `moveToNewParent` calls changes. `animationPromise`'s uses no `this`.
  - **Why:** 51 sites call it through `.bind(null, …)`, so any `this.` read there would throw. The call sites move in the P5 slices.
- **Rules 1–5 and 9 are a straight port:** they were already in the legacy body (`948f472`); rule 9 too, since every fallback goes through the completion, which runs `after()`.
- **Commit (b), `fix:`: rule 6 and hook errors that settle** (T12; T5 [inferred]). The `animationend` listener ignores events whose target isn't the element. A throw in `hooks.before` logs `[FA animation error]`, doesn't add the class and resolves `{ ok: false }` (it rejected); a throw in `hooks.after` logs the same, the rest of the completion still runs, and the wait resolves `{ ok: false }` (it stayed pending).
  - **Why a separate commit:** §10 keeps fixes out of `struct:` commits.
  - **A consequence, accepted** (Jonathan, 2026-12-07; harness case C24): a wait whose own animation is cancelled while a child's still runs now settles by the backstop, with one warning, where the child's bubbling `animationend` used to settle it silently. If such a warning shows in normal play, the fix is a re-check on a descendant's `animationend` (settle without a warning once nothing is left running). Not added now.
- **Rule 7 moves to P4.2–P4.3** (the `data-fa-hideable` marker and the dev-only warning), **and to P5 for its component half** (re-show the container, or a fly layer; T21).
  - **Why:** the warning needs P4.3's `dev` flag, and that step edits `Game.js` anyway.
- **Rule 8 (instant mode) is deferred to the first P5 slice that calls `animate()` directly;** `shouldAnimate()` keeps its expression until then.
  - **Why:** it touches the 98 `shouldAnimate` call sites and every unguarded call during replays, a behaviour change that would only add risk to F13.
- **The harness, `misc/tests/animations.html`:** 24 cases, served from the repo root with `py -m http.server`. At (a) C15, C16, C18, C19 and C24 fail, which shows they detect the fix; at (b) all pass. No mutation test. It is committed last (`tool:`), because it needs the module.
- **Three commits, `struct:`, `fix:`, `tool:`, each staged from its reviewed diff.**
- **One playtest on (a)+(b),** not one per commit as §10 says (Jonathan's decision, 2026-12-07). If anything had regressed, deploying (a) alone would have separated the two.
- **The playtest** (the prompt's "The playtest" section): table 1, 2 players, replayed: full rounds with a rest and a climb, nothing hidden; T5 and T12, each with the tab to watch named; `debug_endGameSoon`, then F13 from each seat; only debug calls that change nothing the client shows without a notification and that the game can't refuse. Table 2, 2 players, one the Cool-Headed Crimper: F1, F2 (trade and rest), F8, F6, F7, and T20 (reached in about 6 extra actions).
- **Shown in the playtest** (tables 1010237 and 1017337, 2026-12-08): no fallback and no error in normal play or in either replay; one warning per forced fallback where the tab was visible (F2's trade 3 and F6 1; F2's rest 8 where 9 were expected, unexplained); T12 not seen (taken as fixed, [inferred]); T5 still seen, so rule 6 is not its cause. **A tab that is hidden when a notification arrives runs no animation** (`shouldAnimate()`), so three zero counts tested nothing; `PROCEDURES.md`, "Playtest lists", now asks for two windows side by side when the other player's side is checked.

## P4.2–P4.3: the wrapper and both handler forms; the U9 result; D6's wording; the dev tools' scope for now; rule 7's marker (2026-12-08)

Jonathan's decisions 1–12 of P4.2–P4.3's prompt (`misc/prompts/p4-2-p4-3.md`) and his later corrections, recorded 2026-12-08.

- **Commit (a), `struct:`: `modules/js/core/Notifications.js`, the one registration point.** `registerNotification(type, handler, form)` puts `notif_<type>` on the prototype of one wrapper object; `setupNotificationWrapper(game)`, called once at the end of `Game.js`' `setupNotifications`, after the legacy registrations (byte for byte as they were), calls `setupPromiseNotifications({ handlers: [wrapper, …], minDuration: 1 })`. `handlers` is always explicit and never holds the game object or a state class.
  - **Why explicit:** by default `handlers` is the game object, and every `notif_*` method would be registered a second time, so every notification would run twice.
  - **Corrected (decision 1's shape):** the prompt asked for a plain wrapper whose `notif_` functions are its own properties. That was wrong (Jonathan's error, from an undocumented guess): the framework finds handlers only on an object's prototype (its source at release 261208-1537). The first harness's stub encoded the same guess, so the harness couldn't catch it; v2's live run did (U3, U5–U7 tested nothing: the `debug_testNotif` notifications found no handler and passed straight through). **The fix:** the prototype shape; the harness's stub now does what the framework's source does; a mutant with the own-property wrapper turns every case red (FAIL 13/13).
- **Two handler forms, both built now** so that P4.4–P4.6 are a mechanical move: the **promise form** (`handler(args, notif)`, ending when its value settles) and the **release form** (`handler(notif, release)`, for the legacy `setSynchronousDuration()` pattern; a second `release()` is ignored, a release before the handler returns counts).
- **Each wrapped call** sets the animation origin and resets it to `null` when it ends, runs the handler inside `try/catch`, and **always resolves.** On a throw or a rejection: `console.error('[FA notif error]', type, uid, error)` every time, then D6's message once per page load. No re-render until P5's model.
  - **`errorText()`** (added after the rework's review, Jonathan): the registry's text for an error comes from a `String()` that can't throw. `String(Object.create(null))` throws, and it used to leave the call unresolved (harness case N15: FAIL 1/14 without it). ESLint's one new `no-unused-vars` warning (the unused catch binding `e`) is accepted as is, so `main` stays equal to what Studio runs.
- **The handler backstop:** a call still pending after `HANDLER_BACKSTOP_MS` (20 s) resolves with one `[FA notif backstop]` warning naming the pending animation waits; it re-arms while the tab is hidden; a late settle changes nothing. **N is a starting value:** P4.4–P4.6 measure the longest legitimate handler from `faLog()`'s durations. Its one live firing: 20,003 ms.
- **The in-flight registry:** the call in flight and the last 20 finished, read through exported functions by `faSnapshot()`.
- **Commit (b), `tool:`: the dev flag and the U9/D6 test path.** `getAllDatas` sends `dev = (getBgaEnvironment() === 'studio')`. One Studio-only `debug_testNotif(string $mode)` in `UtilTrait.php` (it replaces the plan's `debug_testNotifReject`; no `#[Debug]` attribute, so no reload) validates the mode, then sends the calling player one test notification and `faTestAfter`. `throw` and `stall` are wrapped (promise and release form); `reject` and `hang` are registered unwrapped, on a second object's prototype; `faTestAfter` is registered the legacy way. The test handlers exist only when `gamedatas.dev` is true, and stay until P7's cleanup.
  - **The harness, `misc/tests/notifications.html`:** a stub game whose `setupPromiseNotifications` is rebuilt from the framework's source (release 261208-1537): one call per page, detection on the prototype, `handler[prefix + type](args, notif)`, `setSynchronous(type, undefined)`, the queue's wait ended only in `Promise.all(...).then(...)`. Every case's notification goes through it. 15 cases at (c) (N1–N15).
- **U9's conclusion: the wrapper is essential.** The framework's source (release 261208-1537) ends a notification only in `Promise.all(...).then(...)`, with no catch and no time limit, so a rejection, a promise that never settles or a throw stops the queue for good. Without the wrapper, any failing handler would freeze the client until a refresh, which is the freeze this project's top priority is about.
  - **`reject` and `hang` were not run live** (Jonathan's decision: the source settles them). `throw` (twice) and `stall` ran live with the wrapper, and the legacy `faTestAfter` was handled after each.
- **No game handler is wrapped in this step** (decision 5): the 66 `dojo.subscribe`, 60 `setSynchronous`, 76 `setSynchronousDuration` and 15 `setIgnoreNotificationCheck` sites are byte for byte as they were. In production the wrapper has no function, so (a) changes nothing a player sees.
- **D6's wording, type and once-per-load rule** (decision 6): above, under D6.
- **Commit (c), `tool:`: the dev tools (P4.3).** `setup` imports `./dev/DevTools.js` (not awaited) only when `gamedatas.dev` is true; on failure it logs and goes on. `DevTools.js` observes and never changes the game: `onEnteringState`/`onLeavingState` wrapped with `dojo/aspect`, a `MutationObserver` on the title, the `faDevSnapshot` subscription (no `setSynchronous`; a failure of the check is caught and logged, so a dev tool can never fail the page), and the modules' exported state.
  - **`debug_snapshot()` and `faCheck()`, for now:** the snapshot is `getAllDatas()` without the static material, compared with the DOM (not with `gamedatas`, which the legacy handlers keep only partly current) for Water, Psych, hand count, rope, score, the round and the state name. P6.2 swaps in `StateView`; P5 adds the model.
  - **`faSnapshot()` and `faLog()`, for now:** everything in §4.4 except the model summary (P5), the title owner and the open popups (P5.1). `faLog()` keeps the last 300 events.
  - **Rule 7's marker and the dev-only warning** (from P4.1): `data-fa-hideable` on `#portaledge`, `#climbing_slot` and each of the three `#crimper_display` builds; `setAnimationDevChecks(true)` from `setup` when `dev` is true; one `[FA hideable]` per class and container per page load, checked before and after `hooks.before` (T21's cards start inside the hidden container). With dev checks off, `animate()` is P4.1's.
- **Three code commits, `struct:`, `tool:`, `tool:`, each staged from its reviewed diff.**
- **The playtest, as run:** three tables over two runs (lists v2 and v3; v1 was reviewed, not played), not one playtest as planned; v3 re-ran only the wrapped tests, after the prototype fix. `PROCEDURES.md`, "Playtest lists", gained four rules from it (Jonathan): tabs, not side-by-side windows (replacing P4.1's two windows); what to write down after every command; counts spelled out in full; debug-menu arguments without quotes.


## P4.4–P4.6: every handler behind the wrapper; the never-synchronous types in the promise form; hygiene deferred; the bodies stay in Game.js; R-full scoped; N (2026-12-10)

Jonathan's decisions 1–9 of P4.4–P4.6's prompt (`misc/prompts/p4-4-p4-6.md`) and his additions, recorded 2026-12-10.

- **The lighter process** (decision 1): one session and one playtest, with scripted static checks (the registration table, the reverse map of every handler body, the `args` check). No new harness cases and no mutants.
  - **Why:** the handler bodies don't change, both wrapper forms are already covered by `misc/tests/notifications.html` (N1, N7, N8), and Jonathan's two Studio inputs (the framework's source and an undo check) replace an experiment.
- **The move, per type** (decision 2): the 60 types with `setSynchronous` take the release form, `registerNotification('<type>', (notif, release) => this.notif_<type>(notif, release), 'release');`, in place of their `dojo.subscribe` line, with the `setSynchronous` line gone, `(notif)` → `(notif, release)` and each `setSynchronousDuration();` → `release();`. One explicit line per type, so each can be grepped and reverse-mapped. The import gains `registerNotification` in (a).
  - **The six never-synchronous types take the promise form,** `(args, notif) => this.notif_<type>(notif)`, with no body change. The framework makes every registered type synchronous, so they end when their handler returns, after the 1 ms minimum: not a visible change. `debug` moves too (P7's cleanup may drop it).
  - **The 15 ignore lines stay byte for byte,** before `setupNotificationWrapper(this)`. **Why it holds:** the framework applies the predicate in `dispatchNotification`, before `publish`, so an ignored notification still never reaches the handler (input (1)(a); it also settles FREEZE S5).
- **Async hygiene is deferred to each owning slice** (decision 3; Jonathan confirmed it on 2026-12-08), as §4.3.1 recommended.
  - **Why:** P4 stays timing-neutral, so its review is a pattern check and its playtest expects no visible change; the wrapper already gives the safety; each slice playtests its own animations. Until then a throw in a `new Promise(async …)` executor or after a release in a `.then` ends at the backstop, which is bounded.
- **The handler bodies stay in `Game.js`** (decision 4): `modules/js/notifications/*.js` and `modules/js/Utils.js` came off P4.4–P4.6's files line.
  - **Why:** the bodies are about 6,150 lines that use `this` throughout, so moving them wouldn't be mechanical; P5 rewrites each handler into its slice's components anyway; `Utils.js` has no release site.
- **The five types the plan's table didn't name** (`debug`, `updateFinalPersonalObjectivesTracker`, `updatePlayerTokenTracker`, `addZombie`, `updatePlayerNamesAndColors`) went in P4.6's group (decision 5).
- **Four commits, in order:** (a) `struct:` P4.4's group and the import; (b) `struct:` P4.5's; (c) `struct:` P4.6's; (d) `tool:` `faDurations()` (decision 6). Kinds aren't mixed, each prefix leaves the game playable, one playtest on all four. **Why:** if table 1 had regressed, deploying a prefix of the commits would have separated the groups.
- **`faDurations()`, dev builds only** (decision 7): per type since the page loaded, kept in `sessionStorage` per table and live or replay, printed as a header and one line per type (no `console.table`, so the saved `.log` files carry it). It observes only.
  - **Jonathan's additions:** `faLog()` prints one `console.log` per event too (a saved `.log` cut its single message in input (2)); `installDevTools()` runs once per page. **Why:** an undo re-runs `setup` on the same game object, and with it the dev tools' import, which hooked the state methods, the title observer and the `faDevSnapshot` subscription twice (P4.3's double install).
- **N, the backstop's time** (decision 8): from `faDurations()`, the longest call with the tab visible throughout, across all tabs; under 10 s, N stays 20 s; 10 s or more, twice it rounded up to 5 s, Jonathan deciding. **Measured:** 9,742 ms (`automaticPortaledge`, table 1015818, U14's Gear reshuffle), so **N stays 20 s.** It is close to the threshold; 4–5-player games weren't measured.
- **F9 by counts** (decision 9): the per-type counts of every player tab and the spectator tab must fit the ignore predicates, with the expected counts written before the list went out. **Shown:** every count fits; each difference from the expected counts came from a deviation or a slip in the derivation.
- **R-full, limited to what this step can change** (Jonathan, 2026-12-08; a deviation from §8.3): no 4–5 players, no forest board, not every character, no phone or dark mode, no tie. **Why:** those differ only inside handler code this step doesn't touch, and P7.3's R-full covers them.
- **The two `args` hits are harmless** (Jonathan, 2026-12-08): `updatePlayerResources`' in-place caps (numbers in a nested object the formatter doesn't read) and `notif_confirmCharacter`'s `.color` write (read only into the coloured name's style). Neither is a `TODO.md` finding.
- **Declared gaps** (Jonathan, 2026-12-10): `confirmSummitBeta`, `automaticPortaledgeOpponent`, `confirmAssetToAssetBoard` and `addZombie` were handled only in hidden tabs. Each ran through the wrapper and ended ok; only their animated branches went unseen, which this step doesn't change.
- **The hidden-tab holds and the backstop's edge go to P5.7** (Jonathan, 2026-12-10; `TODO.md`), with rule 8: `discardClimbingCard()` has 31 call sites.

## P5.1: gates and rigor; the re-entry check and its result; the framework's source; gate 2's decisions (2026-12-12)

Jonathan's decisions 1–5 of P5.1 gate 1's prompt (`misc/prompts/p5-1-gate-1.md`), the result, and his decisions G2-1 to G2-9 for gate 2 (decided 2026-12-12, not implemented in gate 1), recorded 2026-12-12.

- **The framework's source, as the design's basis** (input (1): the client source at front-end release 261211-1246, printed from the game frame's console on Studio; the facts and their quotes are in `BGA_PITFALLS.md`, "Client"): (a) four `gameui` methods only call their `bga` names; (b) both `removeActionButtons` empty the whole bar; (c) `restoreServerGameState` outside a client state re-enters the current state on the client, so the 8 `restoreActionBar()` calls already re-enter (FREEZE's open point D settled); (d) U14: a registered state class doesn't suppress the game's state methods; (e) U18's client half; (f) the active player's id is a Number; (g) dark mode's class and `data-theme` on `<html>`; (h) `#gameaction_status_wrap` hidden on every state change. All held.
- **Gate 1, full rigor** (decision 1): the expected outcome of every observation written before the list went out (`p5-1-g1-expected.md`, work folder); a stop on any outcome outside it; the two `tool:` commits as dev aids, with static checks, no harness and no mutants.
- **`actDebugReenter`** (decision 2, commit (a)): a Studio-only `#[PossibleAction]` in `AnyTimeSummitBetaActions` that returns `static::class`, the using State class, so the action re-enters the current state as D5's act methods will. Outside Studio it throws `SystemException('Studio only')` before anything else. It stays until P5.9 builds D5 (`TODO.md`).
- **The snapshot diff and `faSnapshot()`'s new fields** (decision 3, commit (b); dev builds only, observing only): the diff against the previous `faDevSnapshot`; `moveNumber`, `gamestateId` and `reflexion`. **The session added `at`** beyond decision 3, so a clock can be judged against the time that passed; Jonathan kept it (2026-12-12, after the list went out).
- **Two commits, (a) then (b), each staged from its reviewed diff, then the `docs:` commit** (decision 4).
- **The experiment** (decision 5): §4.1.1's Studio check, narrowed to `climbOrRest`, `discardAssets` and `addTokenToPitch` in real time and `climbOrRest` in turn-based, each through `debug_goToState` and `actDebugReenter`. **Why not all 14 states:** the source shows no per-state branch in the client's handling, and §4.1.1 inventoried the server side; these three are re-entry-safe on the legacy client, and `addTokenToPitch` holds the one args write (idempotent).
- **The result: re-entry has no player-visible side effect of its own, so there is no UX question (D5).** Nine re-entries (re-entry 2 ran twice; Jonathan: count it as two), in tables 1015679 and 1010289: one state change each, title and buttons rebuilt identical, no data change, no sound, no log line, no "your turn" signal in turn-based, the inactive clock unchanged and the active one down by the time that passed. Details: `MIGRATION_PLAN.md` §4.1.1 and `progress.md`.
  - **The move number rose by 1 at every re-entry, through both paths** (the prediction covered only `actDebugReenter`). The two paths behave the same. **Jonathan: record that in D5 the re-entry rides on an action that is already a move,** so it adds no move of its own.
  - **The clock fell 3.1–3.4 s more than the time that passed at re-entries 5 and 7** (the expected tolerance was 2 s): not extra time (Jonathan).
  - **The `discardAssets` Water difference** (`faCheck()`: page 3, server 4) was there before re-entry 3 and unchanged after re-entry 4, so it isn't from the re-entries (Jonathan). Its cause is confirmed in the code and filed (`TODO.md`, P5.8).
  - **The `AbortError` from the framework's sound playback** (at turn changes, not at a re-entry) was seen before (P1.8's playtest, 2026-11-27), so it isn't filed. The "Sending move to server" flash with `actDebugReenter` is the interface lock every action shows.
- **G2-1, gates and rigor:** gate 1 is this check. Gate 2 is (c)+(d) under the lighter process, plus a harness and 2–3 mutants each for `OutsideClick` and `StatusBar`, which are new input-handling logic; probably two sessions, one playtest. **Why:** gate 1 is a small server-side experiment; gate 2 is large but mostly mechanical.
- **G2-2, the renames:** `getActivePlayerId` (22 sites), `checkAction` (2), `showMessage` (1), `removeActionButtons` (20) and the call inside `restoreActionBar()` move to their `bga.players`, `bga.actions`, `bga.dialogs`, `bga.statusBar` and `bga.states` names in one mechanical `struct:` commit, checked by a reverse map. **Why:** facts (a) and (b): the same function, or the same effect.
- **G2-3, the bar:** a `StatusBar` component (`modules/js/components/StatusBar.js`) owns:
  - buttons: a thin method that hands off to `bga.statusBar.addActionButton`, for all 84 sites; `blue` and `white` map to `primary`, `red` to `alert` (the legacy call already made `white` blue); the game keeps handling its own `disabled` class;
  - messages: the ~15 `.msg` sites go through it, and it keeps them last, so the `.msg` observer (`Game.js` ~1749) goes;
  - counters; `clear()`;
  - `restore()`: `bga.states.restoreServerGameState()`, the same code as today. Replacing the client-side re-entry itself is D5's work, in P5.9 and P5.10;
  - the title-bar size observers, installed once (an undo re-runs `setup` and installs them again today).
  - Requirement icons and checkboxes stay where they are (their slices own them). The button is a `<button>`, not an `<a>`: no CSS or JS selector in the game depends on the tag, and every state's buttons are in gate 2's playtest.
- **G2-4, titles:** `Utils.updateTitlebar`'s 99 sites stay, delegating to `StatusBar`. **Why not `bga.statusBar.setTitle`:** it needs `${you}` placeholders (about 99 changed translatable strings) and colours "You" differently.
  - The title owner is the last writer: `state` (the framework), a click flow, or `notif:<type>` from the wrapper's call in flight. It is recorded for `faSnapshot()` and not enforced, so handlers that write titles mid-notification behave as today.
  - The one `updatePageTitle` site (`Game.js:5097`) becomes `setTitle` after a check that its branch of `onUpdateActionButtons` has no side effect it needs.
- **G2-5, dialogs:** the 4 `confirmationDialog` sites move to `bga.dialogs.confirmation(…).then(…)`. **Why it holds:** the popup is built synchronously with the same popindialog structure, so the Bail and Permanent Assets content can still be added right after the call.
  - The Bail icons' `fix:` puts the icons in the text's own flow and keeps the message where it is, below the buttons. Moving it above the buttons would be a visible change (P8 if wanted).
- **G2-6, `OutsideClick`:** one registration per popup, with per-popup exemptions. Today's exemptions stay: the popup, `#generalactions` (not for the reference popup) and the replay rule.
  - Gate 2 lists every pair of popups that can be open together and what a player would see differently now that a new registration no longer drops the old one. If anything visible changes, it stops and asks.
  - The `closePopup` TypeError's `fix:`: with no Show/Hide button, the close does nothing visible and unregisters. The card stays shown, as players see it now, without the repeated throw.
- **G2-7, exemptions** (Jonathan's and Garrett's call, decided by Jonathan):
  - UX-6's live half lands in gate 2 as its own `ux:` commit (`UX_CHANGES.md`, UX-6's status).
  - While the Climbing Card is shown, a click on a Summit Beta token in the hand doesn't close it. That fixes the Jesus Piece item, as a `fix:` in gate 2 (`TODO.md`). T7 stays with P5.7.
- **G2-8, state-class scaffolding:** no class is registered in P5.1; fact (d) settles U14 from the source.
  - The pattern, recorded: register in the constructor (an undo re-runs `setup`, not the constructor, and `register` throws on a duplicate); the state's code leaves `Game`'s switch in the same commit; the class adds its buttons in `onEnteringState`.
  - Gate 2 adds `DevTools` feeding `bga.states.logger` into `faLog()`.
  - The first class is P5.2's `CharacterSelection`, whose playtest shows U14 live.
- **G2-9, findings and owners:**
  - New `TODO.md` item: the missing-translation `showMessage` (`Game.js:1806`) shows twice, because each notification's log is formatted twice (`BGA_PITFALLS.md`, "Client"). Owner P5.13 (it rewrites `format_string_recursive`); P5.1 only renames the call.
  - New `TODO.md` item: fact (f), `notAZombie` at `Game.js:2189` always true. Owner P5.8, with the zombie items.
  - The "Giving Asset/s to" item gains its cause, fact (h): the name span is placed in `$('gameaction_status').parentElement`, which the framework hides. Fixed in gate 2.
  - T6's two title-bar items: two `fix:` commits in gate 2, scoped to `html.dark` (fact (g)), the names following the framework's `getPlayerNameTextShadowStyle`. Jonathan judges them in dark mode.
  - Rule 8 (instant mode) isn't P5.1's: nothing in it calls `animate()`.
  - P5.1's files line has no `modules/js/notifications/<Domain>.js`: P5.1 owns no notification type and only changes calls inside handlers.

## P5.1 gate 2: the components' place; the commit plan; the stops' answers; the buttons' look; the title suffix (2026-12-14)

Jonathan's decisions 1–11 of P5.1 gate 2's prompt (`misc/prompts/p5-1-gate-2.md`), and what he decided during the gate (2026-12-12 to 2026-12-14), recorded 2026-12-14. G2-1 to G2-9 are in the entry above.

- **Decision 1, the components' place:** `modules/js/core/StatusBar.js` and `modules/js/core/OutsideClick.js`, as `MIGRATION_PLAN.md` §3.2 lays out. **Correction:** G2-3 (above) names `modules/js/components/StatusBar.js`; that was the design partner's slip, not a decision. Both are plain ES module classes, constructed once in `Game`'s constructor and kept as `this.statusBar` and `this.outsideClick`; what touches the DOM waits for `setup`, through an install that runs once per page (an undo re-runs `setup`, not the constructor).
- **Decisions 2–5, the four `struct:` commits:** (a) the renames, (b) `StatusBar` with every caller but the buttons, (c) the buttons, (d) the dialogs, each checked by a reverse map. **Why mechanical and separate:** facts (a) and (b) (`BGA_PITFALLS.md`, "Client") make each rename the same function or effect, and a reverse map can only prove a change that does one thing.
- **Decision 6, `OutsideClick`:** one registration per popup kind under a key, today's exemptions per registration, the same mechanics (one capture-phase listener, bound a tick after the opening click; a close unregisters before its callback), and a list of the popups that can be open together. **Jonathan accepted its one visible pair** (2026-12-13): a popup opened while another's registration is pending (in practice the reference card during The Portaledge's opening) now closes with it on a board click; before, it stayed open on outside clicks.
- **Decision 7, the `fix:` commits (D10), one per `TODO.md` item.** Jonathan widened two (2026-12-12): (f) covers the two "Stealing Asset from" titles too, and (g) all six `closePopup`s that click `#show_hide_card_button`.
- **Decision 8, UX-6's live half as the gate's only `ux:` commit.** **(l): option C** (Jonathan, 2026-12-13): for the reference card's registration only, `#generalactions` counts as inside the game's area, so an action-bar click still closes it; clicks on the title text, the title bar's toggles and anywhere else outside `#FirstAscent_table_display` leave every popup open. The plain `#generalactions` exemption stays, though the game-area rule covers it in today's layout, because P6.2 may move the layout.
- **Decisions 9–11, the `tool:` commit, the harnesses and mutants, the review points:** as planned; (m) stayed last.
- **Session 1's stop (decision 3), answered** (2026-12-12): `chooseSummitBetaToken`'s `updatePageTitle()` becomes `setTitle()`, keeping the `descriptionmyturn` assignment. The game's three direct writes to `#pagemaintitletext` go through `StatusBar.setTitleHtml()`, so the title owner sees them.
- **(j) extended** (2026-12-13): the "You" span of `setGameTitle` and the "Awarding 2-Point Token/s to" names get the class `title_player_name` (not `name_span`, which (f) looks up), and the outline takes the framework's values (`getPlayerNameTextShadowStyle`: the white shadow variable, the black one around the yellow).
- **The buttons' look, in (c)** (2026-12-14, after list v2 found the token buttons squashed): a `<button>` doesn't render like the `<a>` it replaces (`BGA_PITFALLS.md`, "Client"), so (c) carries three CSS rules that keep the `<a>`'s look, measured against BGA's CSS. **The font rule covers every button in the bar,** not only the token buttons, because every button's font changed and (c) must change nothing visible.
- **The title suffix, in (f)** (2026-12-14): `setGameTitle(message, suffixHtml)` and `Utils.updateTitlebar(message, suffixHtml)` append the suffix to both title elements after the "You" handling; the five titles pass the coloured name there. **Why not inside the message:** the "You" handling moves the first "You" of the message to the front, so a name such as "Youngster" would be cut. **Why both elements:** during a notification the title shown is `#gameaction_status`, and a span placed beside `#pagemaintitletext` survived the framework's next title write (list v2).
- **Findings and owners decided in the gate:** `refillSpread`'s no-animation `TypeError` (P5.9, with rule 8); the Jesus Piece's undo (P5.9); the Summit Beta border in dark mode (P5.9); Jonathan's S6 note on "token" and "card" capitalised both ways, added as a sighting to `TODO.md`'s wording survey (P8), which already covers it. Two proposed items were checked and not filed: (f)'s "leftover" (the title backup is in `retractClimbingCard`, which no steal path runs after the title) and the "You" span lost from `#gameaction_status` (its `innerHTML +=` re-parses the element, which keeps its own copy; run in Edge).

## P5.2: gates and rigor; the Setup service and the Players model; B1 and the `asset_discard` mirror; the setup fixes; gate 2's decisions (2026-12-14)

Jonathan's decisions 1–12 of P5.2 gate 1's prompt (`misc/prompts/p5-2-gate-1.md`, 2026-12-14), including C-1 to C-10 for gate 2 (decided 2026-12-14, not implemented in gate 1), and what he decided during the gate, recorded 2026-12-15.

- **Decision 1, gates and rigor:** gate 1 = (a), (b) and P5.2's four server fixes, one session and one playtest; gate 2 = (c) and the client fixes, with its own prompt. A departure from the shared shape, which puts (d) in gate 2. **Why:** the fixes touch only the code gate 1 moves, and its playtest already runs setup and selection at several player counts, so gate 2 stays client-only. Gate 1 runs under the lighter process, plus a PHP harness with mutants for the logic the fixes change (decision 8).
- **Decisions 2–3, the Setup service** (`modules/php/Rules/Setup.php`, `Bga\Games\FirstAscent\Rules\Setup`, constructed with the `Game`): `setupNewGame`'s body (`Game::setupNewGame` stays, as the framework calls it, and delegates), `pickAvailableCharacters`, `initSharedObjectives` and `drawStartingSpread`; then `actConfirmCharacter` and `stNextCharacterSelect`, as `confirmCharacter` and `nextCharacterSelect`, with the same signatures and their `nextState` calls unchanged. The State classes 2 and 3 and the two debug calls in `UtilTrait.php` go through the service. **Why the selection too:** §3.1 gives `Rules\Setup` the character pool and the personal objectives, and the State classes stay thin. Moved under §2.1's protocol, each move commit holding nothing else, checked by a reverse map.
  - **The `strict_types` exception:** `Setup.php` has no `declare(strict_types=1)`, an exception to "Session conventions" (`PROCEDURES.md`) for moved code only. **Why:** the moved code comes from a file without it and passes database strings to typed framework methods (`changeActivePlayer($last_player)`, for one), which would throw under strict types. New code keeps the convention: `Players.php` is strict.
- **Decision 4, the Players model** (`modules/php/Model/Players.php`, strict): `order()`, `setCharacter()` (moved out of `confirmCharacter`), `zombies()` and `addZombie()` (`addZombiePlayer`'s body; `Game::addZombiePlayer` delegates, so its 16 callers in `States/` don't change). **The pattern for models:** thin; a model gets an accessor when a slice's moved code needs one, and every other reader of its globals (about 48 sites of `player_names_and_colors` alone) moves in its own slice.
- **The naming pattern:** `Game` builds services as `$this-><domain>Rules` and models as `$this-><name>Model` (`setupRules`, `playersModel`), at the end of its constructor.
- **Decision 5, B1:** `getAllDatas` no longer writes `player_order`; `stNextRound` takes `playersModel->order()`; the stale global stays in the database, unused. **The `asset_discard` write stays,** with a comment naming its owner, P5.3. **Why:** the global mirrors the discard pile and drifts (`confirmAssets`' Spread replacement and the deck's auto-reshuffle bypass `updateAssetDiscard`, and setup never initialises it). About 20 payloads and `drawFromPortaledge` read it, and each page load re-syncs it, so removing the write alone would change what clients receive after a drift. P5.3 owns the discard pile and that Spread path (`TODO.md`). **No `StateView` in P5.2:** P6.2 owns it, and `debug_snapshot` keeps calling `getAllDatas()`.
- **Decisions 6–7, the starting Spread** (R-6; R-10, the fix confirmed by Jonathan 2026-12-14, following his answers of 2026-10-24): the removed card goes to the top of the discard pile, not back into the deck with a shuffle; the four cards are drawn one at a time into slots 1–4, so slot 4's is the last added; while the Spread is 4 of a kind, the card added last goes to the discard pile and its replacement is drawn into the same slot; the loop reads no list made before it starts, so it can't run out (`TODO.md`'s run-out item, closed); the slots are the draw slots, so the renumbering goes. The `asset_discard` mirror isn't updated at setup: nothing reads it before the first `getAllDatas`, which re-syncs it.
- **Decision 8, the harness** (`misc/tests/starting_spread.php`, in its own `tool:` commit after the fixes): the Spread's cases (no discard; one, three and many passes; the old run-out shape) and the character check, driven through stubs, with mutants that each turn a case red.
- **Decision 9, Phil's tokens** (R-13): dealt in `confirmCharacter`, right after the personal objectives and before `nextState`, for the chooser only; the block's code (the picks, `hand_token_tracker`, the four notifications and their arguments) unchanged; the loop over players and its zombie skip go (a chooser is never a zombie). The legacy client then gets these notifications during `characterSelection`; its two handlers were read first, and no branch they take needs a later state.
- **Decision 10, the character choice's input** (D7, B3): `confirmCharacter` refuses a character that `available_characters` doesn't hold (the state has no args, so the global is what it offers), before any read of the characters and before any write, with `SystemException("Bad value for: character")`, as the other validations do. The global holds ints.
- **Decision 11, the rules check:** pp. 4–5 (and p. 11, p. 15) against the Setup service: R-6, R-10 and R-13 behave as answered after the fixes, and R-11, R-12, R-14 and R-15 are unchanged in the moved code. No rules finding.
- **C-1, gate 2's shape:** (c) and the client fixes, under the lighter process, plus a harness (`misc/tests/characterselection.html`) and 2–3 mutants for the first JS state class; reverse maps for the component moves; one session (a second only if the context runs out); one playtest. **Why:** the state class is input handling, and the first, so its harness sets the pattern for every slice.
- **C-2, the first JS state class:** `CharacterSelection` (`modules/js/states/CharacterSelection.js`), for state 2 only (3 is a game state). Registered by name in `Game`'s constructor; the three `characterSelection` cases leave `Game`'s switches in the same commit (G2-8).
  - Entering: if the player is active, the cards become selectable, and Confirm is added through `statusBar.button`.
  - Leaving: it closes an open selection itself (the card back to its slot, the preview board removed, the dimmer off), because the game's `onLeavingState` runs first and its `outsideClick.closeAll()` only unregisters. It also removes the handlers, the cursors and the leftover card.
  - **Why:** re-entering today with a selection open would leave the card in the display, with no Cancel, and the other cards unclickable **[inferred]**. Today's guard against double handlers (`Game.js:1814`, `'#character selection .character'`) is a typo that finds nothing, harmless because the handlers are assigned with `onclick =`.
  - F5 needs nothing of its own (fact (i), `BGA_PITFALLS.md`, "Client"). No field named `args` (fact (l)).
  - Re-entry on Studio: `debug_goToState 2`, with a selection open and without one. `actDebugReenter` isn't there: `CharacterSelection` doesn't use `AnyTimeSummitBetaActions`.
  - The harness checks that enter, leave and re-enter give the same DOM: one handler per card, one Confirm, nothing for an inactive player.
- **C-3, async hygiene:** `notif_confirmCharacter` becomes async, awaits its animation, and is registered in the promise form, in its own `struct:` commit before the component move (§4.3.1, effect E).
- **C-4, the character board's jump** (`TODO.md`): gate 2 measures it with `faLog()` in the chooser's visible tab (did `select_character` run about 1.5 s, or settle at once?). It is fixed only if a cause is shown; otherwise Jonathan defers it explicitly.
- **C-5, where handler bodies go (the pattern):** the bodies move to `modules/js/notifications/<Domain>.js`, as a class constructed with the game whose methods call the component. The registrations stay one table in `setupNotifications`, with the wrapper last. P5.2 moves `confirmCharacter` and `updatePlayerNamesAndColors`; `dealPersonalObjectives` and `dealOpponentObjectives` stay for P5.12 (Objectives). The two `[FA missing element]` guards in `notif_confirmCharacter` stay: checking a change there needs an F13 replay, which P5.2 doesn't plan; revisit in P5.12.
- **C-6, components, the model and the counters:** `Characters` and `PlayerPanels` read `gamedatas` as today. No `ClientModel` in P5.2: it arrives with P5.3's post-state payloads. No D8 counters in P5.2: P5.2 owns only the panels' construction and their first values, every update belongs to another slice, and an animated `ebg.counter` would break today's `Number(innerHTML)` reads (`Utils.js:2688–2715` and others), so the counters wait for the model. `PlayerPanels` uses `bga.playerPanels.getElement(id)` in place of `$('player_board_' + id)`.
- **C-7, rule 8 (instant mode):** not P5.2's. The board's slide stays on `animationPromise` with its `shouldAnimate()` guard. §4.2 rule 8's owner becomes P5.7, whose hidden-tab holds already wait for it. **Why:** "the first slice that calls `animate()` directly" could leave it unowned indefinitely.
- **C-8, UX hand-off and owners:** no `UX_CHANGES.md` entry names `Characters`, `PlayerPanels` or character selection; gate 2 records that. The spectator throw in `notif_dealOpponentObjectives` (`TODO.md`): owner P5.2 gate 2 if its spectator tab showed it, which gate 1's T2.3 did (below).
- **C-9, the cancel finding:** if gate 1's playtest confirmed it, gate 2 fixes it in its own `fix:` commit (the click no longer changes `gamedatas`; the confirm does). Confirmed (below).
- **C-10, gate 2's playtest:** a 4-player table with a spectator (the panels and characters on the forest board), and a 2-player table for re-entry and F5 with a selection open.
- **T29:** P5.2 checks its own moved and new code for player-id length assumptions (static checks: none in `Setup.php` or `Players.php`). The two open findings get new owners: the prefix compare in `highlightRoute` → P5.5 (Board); `card_location varchar(26)` → P8, with ItemManager's schema change.
- **Decided during the gate:**
  - **The files a list deploys are in the repo** (2026-12-15, after list v1 went out): in the repo's working tree before the list goes out, uncommitted and byte for byte the reviewed commits, and G1 names the repo folder; a scratch clone still builds the commits and diffs; a step with a reason to deploy from elsewhere asks first. **Why:** "for the sake of parity" (Jonathan). Recorded in `PROCEDURES.md`, "Playtest lists" (Jonathan's go-ahead, 2026-12-15, though `PROCEDURES.md` wasn't on the prompt's list). List v2 used it.
  - **The results** (2026-12-15, Jonathan with the design partner): gate 1 passes, T3.3 in its rerun. C-9's finding is confirmed (W's `gear` was `undefined` until F5): gate 2 fixes it. C-8's throw showed in T2.3, caught by the wrapper with D6's message and no freeze: owner P5.2 gate 2. The forest board's Spread refill landing (T1.5): filed for P5.3, not caused by this gate. The two Studio facts ("Update needed!" after a front-end release; a `SystemException`'s message shown on Studio) go in `BGA_PITFALLS.md`. List v1's rest count (5; Phil and the Free Soloist take 6) is corrected in v3, in the work folder.

## Most bugs are deferred to the migration

Client-side visual and interaction bugs live in code being rebuilt, so fixing them in legacy code is wasted effort. Detailed reproduction steps in TODO.md serve as regression tests for the migrated code. Before migrating, only two things are done in legacy code: the freeze investigation with its two targeted fixes, and one final legacy fix batch (see "The legacy build gets one final fix batch, then it is frozen"). The SQL strict-mode game creation fix was folded into P1 (D9) and then dropped on 2026-10-30, as Jonathan's judgement (D9's amendment).



## The freezes are the top priority

The game intermittently freezes just before or after animations, at very common points that work more than 90% of the time. Usually there are no console errors, and a refresh always fixes it (server state fine, client stuck). In Jonathan's experience, similar bugs in this codebase have almost always been latent client state: something earlier leaves state behind that a later, ordinary action trips over, so the cause is likely unrelated to where the freeze appears. Timing, input, and browser behavior are possible but much less likely.



Conclusions (October 2026, from a review-only investigation plus targeted playtests; details in FREEZE_INVESTIGATION.md). There are two classes of freeze, and each strands one client's notification queue:
- **Silent:** a notification handler awaits an animation that can never end, so it never releases the queue and the console stays clean. The animation can't end because its element or a container is hidden, the animation class is already on the element, or the element has been removed. One ordinary click hides the portaledge or the crimper display. Confirmed for a hidden portaledge (watcher and active player; rest and trade) and a hidden crimper display.
- **Loud:** an exception before the handler's release call, which prints `Uncaught (in promise)`. Confirmed for `$('trade_button')` being null after a Summit Beta token is used in the Climb Phase.

The suspicion of latent client state was right, but the state lives in the DOM (container visibility, leftover animation classes) that a handler waits on. It is not a flag gating the queue.



Decisions:
- **The freeze investigation is closed for the legacy code.** The migration replaces this code, so hunting for more instances has diminishing returns. The class-level understanding is what the migration needs.
- **Step-2 diagnostic tooling (snapshot, framework wrappers, throwaway branch) is dropped for the legacy code,** for the same reason. Its useful ideas, a dev-build state snapshot and a registry of unresolved animation waits, move into the migrated code.
- **Two targeted fixes go into the legacy code anyway,** because other people will playtest the legacy build before the migration ships. Both are relatively simple:
  - a fallback in `animationPromise` that settles any animation wait that can't complete and logs a warning each time. It closes the whole silent class, including instances not yet found;
  - null guards at the three confirmed `trade_button` sites.
- **Every other bug found stays deferred to the migration,** except the final legacy fix batch (next section). That includes the rest of TODO.md.



Principles for the migration:
- The client renders from authoritative server state rather than accumulating step-by-step changes.
- A state snapshot/consistency check stays permanently available in development builds. It includes a registry of unresolved animation waits.
- Every awaited animation must settle. Animation helpers resolve, with a warning visible to developers, when the element isn't rendered, the animation never starts, or it is cancelled. They also have a timeout backstop.
- A notification handler error must never strand the notification queue silently. In the current framework, `setupPromiseNotifications` removes the manual release call. But the notification still ends only "when the promise AND the minimum durations are over" (Game.js doc, `setupPromiseNotifications`, `bga/current/game-files/Game interface logic_ Game.js - Board Game Arena.md`:1000). So a handler promise that never settles still blocks the queue, and whether a rejected one ends it isn't documented. Handlers must be written so they always settle.
- Awaited animations must never depend on whether a container is currently visible. Whether the player can hide containers such as the portaledge is a UX decision (Jonathan's and Garrett's); the code must work either way.



## Handlers that find an element missing (the replay fix, F13)

Recorded 2026-11-09. Decided by Jonathan in the replay fix's design discussions: session 1's prompt of 2026-11-03 (§4, decisions 2 and 3) and his stop A2 reply of 2026-11-06 (decision 5). The code is in the legacy files, as the `fix:` commit `4e82116` (Studio only; nothing went to the Production site). Later steps rebuild this code (P3.5 and P4, and P5.13 for the log), so the reasoning is kept here. The full record is the 2026-11-09 entry in `progress.md`.

The situation: a replay never clicks, and a second window of the same player doesn't click either. So a notification handler can find missing an element that only a click on that client creates (the asset board, `.selected_pitch`, `#discard_box`, the Bomber Anchor counter). A replay's page also holds the whole game's log from the start, so a log item can name a pitch that isn't on the board yet.

- **A guard that fires writes a console warning with one fixed prefix, and players see nothing** (session 1's decision 2). The text is `[FA missing element] <where> | no <what> | <outcome>`, from `warnMissingElement` and `queryOrWarn` in `utils.js`. The caller then skips the step, or builds what the click would have built, and the handler goes on.
  - Reason: a missing element in a replay is expected, and the player can't act on it, so it isn't a failure to show (D6's message is for handler failures) **[inferred]**. The prefix and the pipes follow `[FA animation fallback]` (`utils.js:287`), so a trial can record which guards fired and a search finds them.
  - Where the element is only a click's leftover (the placeholder, `.selected_pitch`, `#bomber_anchor_counter`), the step is skipped; where a later step needs what the click built (the asset board, the climbing card in the discard), the handler builds or retracts it.
- **A log item that names a pitch not yet on the page is deferred, not dropped** (session 1's decision 3). `addTooltipsToLog` skips the item without marking it `tt_processed`, so a later sweep completes its tooltip once the pitch exists. It warns once per item (the class `tt_deferred`), naming the item's id, the pitch type and its container (the nearest ancestor with an id).
  - Reason: the hook marked an item processed before the lookup that threw, so each missing item threw once. In a production replay the throw most likely ended that notification's dispatch before its handler ran (the character didn't appear on the board; an inference, seen on production).
  - What the trials showed: the deferral stopped the throw in both Studio trials, and a later sweep processed the deferred items (trial 2's query at move 30: the deferred items carry `tt_deferred` and `tt_processed`). Jonathan, in table 995807's replay: "when a player climbed a Headwall pitch, the tooltip in the log shows the correct pitch". That concerns the visible log lines, which are separate elements (`log_N` in the log panel, `dockedlog_N` in the docked log) that get their tooltips normally; the retry's evidence is the query.
  - In live play the deferral never fires: every pitch item in a live log names a pitch the player chose on the board, and the Headwall is revealed before anyone can choose one (read in code, session 1's stop A).
  - The recreated log hook keeps the deferral (P3.5, U13; P5.13's `Log`).
- **No general missing-element fallback in `animationPromise`** (session 2's decision 5). A guard at the site instead. Jonathan: "No general missing-element fallback in animationPromise, as your §3 recommends."
  - Reason: a check in `animationPromise` would have to come before `func.before`, and even then the new throw's site (`discardClimbingCard`) goes on to the card's `classList` and hangs the same way. The replay would also keep a wrong board: the card would stay in `#climbing_slot`, and the next card drawn would join it. In live play there are about 200 call sites, where a null element today is a bug that stops one client loudly; a fallback would turn it into a warning and a board out of step, or the same throw one line later.
  - The migration plans the principled version: P4's wrapper logs `[FA notif error]` and re-renders from the model (`MIGRATION_PLAN.md` §4.3), and P5.7 removes `discardClimbingCard`'s async executor (§4.3.1).
  - This entry holds all three because they are one subject, how the client handles missing elements. Jonathan on whether decision 5 belongs: "I don't know about decision 5. Your inclination is fine." Session 2's other decisions are scoped to this fix and stay in `progress.md`; the popup rule is UX-6 in `UX_CHANGES.md`.

The fix's click-outside rule (in a replay, a click outside the game's own area leaves a popup open) depends on `#FirstAscent_table_display` (tpl:14), the root of the game's template. P6.2 may change it when it builds the layout in JS and deletes the `.tpl`; the rule would then need the id of whatever replaces it (Jonathan's decision 2, stop A2 reply; UX-6 for the rule itself).



## The legacy build gets one final fix batch, then it is frozen

Decided by Jonathan on 2026-10-21. It replaces the earlier rule, which allowed only simple regressions from the Portaledge refactor. Outside playtesters use the legacy build until the migration ships, so the known server bugs and a few leftovers are fixed once, together:
- **There is one final legacy fix batch (P0.2).** The list is in `TODO.md` (Q-R2, Q-R8, B7 after it is verified on Studio, B5) and in `MIGRATION_PLAN.md` P0.2, which also commits Jonathan's `firstascent.js` fix (climbing card 57) and installs the PHP CLI (D13).
- **After the tag `legacy-final`, the legacy build is frozen.** A legacy fix happens only at Jonathan's request, through the hotfix path in `MIGRATION_PLAN.md` §10 (a branch from `legacy-final`).
- Everything else in `TODO.md` stays deferred to the migration, as before.

Already fixed under the earlier rule: the Bomber Anchor click-time errors, in one task (`#draw_counter` and `#available_sb_message` are cleared when a Summit Beta token is used; `bomber_anchor` survived Undo Token).



## Guide Mode is not implemented

Guide Mode (the simplified rules in RULES.md p. 18 onward) will not be implemented; there are no plans for it. Reason: publisher decision. The implementation follows the standard rules only, so a difference from Guide Mode is never a bug.



## Workflow

A Claude.ai design project handles architecture, strategy, bug priorities, evaluation of Claude Code's output, and writing prompts for Claude Code. It has read-only access to the repo via GitHub sync. Claude Code works in the repo. The repo is the single source of truth: decisions made in design discussions are written into repo docs through Claude Code. Model guidance: Opus for investigation, architecture, and migration planning; Sonnet for carrying out well-specified steps.



## Evaluated before migration begins

claude-code-bga, a community Claude Code skill (MIT, not BGA-affiliated) for the current framework, linked from the BGA wiki page "Using AI for BGA game development." It offers migration experience, a documented list of BGA pitfalls, and an automated deploy-and-test loop via Claude in Chrome.

**Resolved by D3 (2026-10-21):** reviewed (`MIGRATION_PLAN.md` §9), not installed. Its applicable pitfalls are in `BGA_PITFALLS.md`. The deploy-and-test trial isn't run for now. If it is ever run, keep SFTP credentials out of git.

