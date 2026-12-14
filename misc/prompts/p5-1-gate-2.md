Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio\.
 
# P5.1 gate 2: the status bar, popups and the API switches
 
You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. This runs **gate 2 of slice P5.1** in `misc/docs/MIGRATION_PLAN.md`: (c) and (d) of P5.1's row (`:1058` at `35dbb53`), under the shared shape (`:1033`). Gate 1 (the re-entry check) is done.
 
The design is already decided. It is in `DECISIONS.md`, "P5.1: gates and rigor; the re-entry check and its result; the framework's source; gate 2's decisions (2026-12-12)": G2-1 to G2-9. The framework facts it rests on are in `BGA_PITFALLS.md`, "Client" (facts (a)–(h), from the framework's own source at release 261211-1246). This prompt adds the commit plan, the checks and the playtest.
 
It runs under the **lighter process**, plus a harness and mutants for the two new components (G2-1). Follow `misc/docs/PROCEDURES.md`: "Step workflow", "Session conventions", "Playtest lists" and "Docs and the progress log".
 
**Two sessions, one playtest:**
- **Session 1:** the start check, the reading, and commits (a)–(d), with `StatusBar`'s harness. It ends by sending me the diffs (decision 11).
- **Session 2:** picks up from the working tree and your notes after my review. It does (e)–(m), the playtest, the docs and the push.
 
Use `p5-1-g2-` for work-folder names. If the context runs out, the next session picks up from the working tree and the notes.
 
**This gate may change code in these files only:**
- `modules/js/Game.js` and `modules/js/Utils.js`;
- new: `modules/js/core/StatusBar.js` and `modules/js/core/OutsideClick.js` (decision 1);
- `modules/js/dev/DevTools.js` (decision 9);
- `firstascent.css` (the `fix:` commits only);
- new harnesses: `misc/tests/statusbar.html` and `misc/tests/outsideclick.html` (not deployed).
 
Read only: `modules/js/core/Notifications.js`, `modules/js/core/Animations.js`, `modules/js/core/Log.js` and all PHP. `StatusBar.js` may import the in-flight registry that `Notifications.js` already exports. If the reading finds a reason to change any other file, or to change anything a player sees beyond the `fix:` and `ux:` commits below, stop and ask.
 
Docs you may edit:
- `progress.md`, `MIGRATION_PLAN.md` and `DECISIONS.md`;
- `TODO.md` and `UX_CHANGES.md`;
- `BGA_PITFALLS.md` (framework facts only);
- `CLAUDE.md` (the "Now:" line and the file table);
- the new `misc/prompts/p5-1-gate-2.md` (this prompt).
 
No deploy and no Studio file operations (I do both). Nothing on Production. No installs.
 
**Why this gate matters:** every title, button and popup in the game goes through the code this gate rebuilds, and players use it on every turn. The deprecated `gameui` calls move to the current API. Two components take ownership of the action bar and the popups' outside-click closing, which today hang on a single global slot and a `MutationObserver`. Five visible bugs get fixed. Apart from those fixes and UX-6, players must see no change. Work from scripts and site lists; don't read `Game.js` whole (13,498 lines).
 
## Start check
 
HEAD is `35dbb53` (`docs: P5.1 gate 1 done …`), parent `6a5d4f5`, level with `origin/main`. If anything differs, stop and report.
 
## Read first
 
- `DECISIONS.md`: the P5.1 entry (G2-1 to G2-9); D10 (fixes only for visible `TODO.md` bugs, no other visible change); "P3.4: …" and "P3.5: …".
- `BGA_PITFALLS.md`, "Client": facts (a)–(h), and the two `setupPromiseNotifications` facts on the double log formatting.
- `MIGRATION_PLAN.md`:
  - P5.1's row (`:1058`) and status line (`:1072`);
  - the shared shape (`:1033`);
  - §3.2 (the client's layout: `core/StatusBar.js`, `core/OutsideClick.js`);
  - §4.1.1 (fact (c): `restoreServerGameState()` re-enters on the client);
  - §4.4 (`faSnapshot()`'s deferred title owner and popups);
  - the API table's `statusBar` row;
  - §10 ("Commit kinds").
- `UX_CHANGES.md`: UX-6 (the rule's wording, quoted there, and its replay half).
- `TODO.md`'s P5.1 items:
  - T6's two title-bar items;
  - the `closePopup` TypeError;
  - "Giving Asset/s to";
  - the Jesus Piece;
  - the Bail dialog's icons;
  - T7 (stays with P5.7).
- The framework's API, for reference: `misc/docs/bga/current/game-files/Game interface logic_ Game.js - Board Game Arena.md` (`statusBar` from `:1923`, `dialogs` from `:1379`). Where the doc and `BGA_PITFALLS.md`'s quoted source differ, the source wins.
- `modules/js/Utils.js` at `35dbb53`:
  - `checkTitlebarSize` (`:35`) and `resizeTitlebar` (`:40`);
  - `updateTitlebar` (`:1383`);
  - `setupOutsideClickListener` (`:1427`), `triggerOutsideClickClose` (`:1454`), `removeOutsideClickListener` (`:1463`).
- `modules/js/Game.js` at `35dbb53`:
  - the constructor (`:22`);
  - setup's title-bar observers (`:1717–1735`) and the `.msg` observer (`:1749–1777`);
  - `format_string_recursive`'s missing-translation `showMessage` (`:1806`);
  - `onUpdateActionButtons` (the `:2579` log line);
  - `restoreActionBar` (`:6259`);
  - the four `confirmationDialog` sites (`:3587` Bail, `:3635` Rest, `:5235` Permanent Assets, `:6421` Risk Summit Beta);
  - `updatePageTitle` (`:5097`);
  - the "Giving Asset/s to" titles (`:9460`, `:9722`, `:10011`);
  - `closePopup` (`:1247`, `:4301`, `:13252`).
- Node: none is installed. Use VS Code's bundled Node through `p3-5-harness\node.sh` (copy it; don't change that folder). Run the harnesses with headless Edge as `p4-2-p4-3-harness\cdp-run.js` does. Copy the stripper and reverse-map scripts from earlier harness folders.
 
**My counts at `35dbb53`, on code only** (comments, strings and regex literals blanked). Check each, and list any that differ in the entry.
 
| On code only | `Game.js` | `Utils.js` |
|---|---|---|
| `gameui.addActionButton(` | 80 | 4 |
| `statusBar.addActionButton(` | 1 | 2 |
| `removeActionButtons(` | 18 | 2 |
| `gameui.getActivePlayerId(` | 18 | 4 |
| `checkAction(` | 2 | 0 |
| `showMessage(` | 1 | 0 |
| `confirmationDialog(` | 4 | 0 |
| `updatePageTitle(` | 1 | 0 |
| `restoreServerGameState(` | 1 | 0 |
| `restoreActionBar(` (with its definition) | 9 | 0 |
| `setupOutsideClickListener(` (with its definition) | 16 | 5 |
| `removeOutsideClickListener(` (with its definition) | 27 | 8 |
| `updateTitlebar(` (with its definition) | 84 | 15 |
 
- **The action buttons' arguments:**
  - every legacy call passes no destination and no blinking;
  - colours: `blue` 51, none 2 (the legacy default, blue), `red` 26 and `white` 1 in `Game.js`; `red` 1 and `white` 3 in `Utils.js`.
- **The `.msg` sites:** 11 in `Game.js` and 4 in `Utils.js` create a `span.msg` in the bar. One of them, `Utils.js:3709`, inserts after `#generalactions`' last child.
- **Direct writes into `#generalactions`:**
  - `draw_counter` is appended at 6 sites, `discard_counter` at 1;
  - the requirement icons, checkboxes and token borders are added and removed by their own code.
 
## Decisions
 
1. **Where the components live: `modules/js/core/StatusBar.js` and `modules/js/core/OutsideClick.js`,** as §3.2 lays out. G2-3 named `modules/js/components/StatusBar.js`; that was the design partner's slip, not a decision. Correct G2-3's path in the `DECISIONS.md` entry, and say so there.
   - Both are plain ES module classes.
   - Each is constructed once, in `Game`'s constructor, and kept on the game (`this.statusBar`, `this.outsideClick`).
   - Anything that touches the DOM waits for `setup`, through an idempotent install method: an undo re-runs `setup`, not the constructor (`BGA_PITFALLS.md`, "Client").
2. **Commit (a), `struct:` the renames (G2-2).** One mechanical commit:
   - `this.bga.gameui.getActivePlayerId()` → `this.bga.players.getActivePlayerId()` (22);
   - `checkAction` → `this.bga.actions.checkAction` (2);
   - `showMessage` → `this.bga.dialogs.showMessage` (1);
   - `removeActionButtons` → `this.bga.statusBar.removeActionButtons()` (20);
   - inside `restoreActionBar()`, `this.bga.gameui.restoreServerGameState()` → `this.bga.states.restoreServerGameState()`.
 
   Facts (a) and (b) make each the same function, or the same effect. Check it with a reverse map by script: map each new name back, and every other line must be byte-identical. The `notAZombie` site (`Game.js:2189`) is renamed like the rest; its bug stays filed for P5.8.
3. **Commit (b), `struct:` `StatusBar` (G2-3, G2-4).** The component, with every caller except the action buttons, which are commit (c):
   - **`button(label, callback, options)`:** calls `this.bga.statusBar.addActionButton(label, callback, options)`, then keeps the messages last. Commit (c) moves the button sites onto it.
   - **`message(id, html)`:** adds a `span.msg` at the end, replacing an existing one with the same id. **`add(element)`:** puts any other element in the bar before the messages. The 15 `.msg` sites move to `message`. Every other insertion into `#generalactions` that can follow a message in some flow moves to `add`: the counters, and any requirement icon or checkbox you find that can. Elements added through `add` keep their own code and ids; their slices still own them.
   - **`counter(id, text)`:** creates or updates `#draw_counter` and `#discard_counter`, as their 7 sites do now.
   - **`clear()`:** `this.bga.statusBar.removeActionButtons()`.
   - **`restore()`:** `this.bga.states.restoreServerGameState()`. `restoreActionBar()` becomes a one-line delegation to it.
   - **The title:** `Utils.updateTitlebar(message)` becomes a one-line delegation to `StatusBar.setGameTitle(message)`, which does exactly what `updateTitlebar` does now: the same writes to `#pagemaintitletext` and `#gameaction_status`, and the same "You" span and `.name_span` handling. Its 98 callers don't change.
   - **The title owner** is recorded at each write and never enforced:
     - `notif:<type>`, when a wrapped notification call is in flight (`Notifications.js`' exported registry);
     - `flow`, for any other game write;
     - `state`, for a write that didn't come through `StatusBar`. Detect it with the title observer below: a change of `#pagemaintitletext` that `StatusBar` didn't make.
 
     Expose it read-only (`titleOwner()`) for `faSnapshot()`.
   - **`updatePageTitle` at `Game.js:5097`** becomes `this.bga.statusBar.setTitle(description_msg)`, but only after you show by reading that its state's branch of `onUpdateActionButtons` has no side effect the flow needs. The buttons it adds are removed on the next line. Whether the `descriptionmyturn` assignment above it can stay is a reading question too. **Stop and report** if the branch does anything besides adding buttons.
   - **The observers move into `StatusBar`'s install, installed once per page,** not once per `setup`: the `ResizeObserver` on `#maintitlebar_content` and the `MutationObserver` that calls `checkTitlebarSize` on the title and on `#generalactions`. The `.msg` observer (`Game.js:1749–1777`) goes, since `message` and `add` keep messages last. The progression bar's observer (`:1738–1746`) stays where it is (not P5.1's).
   - **Messages last, a check by reading:** list every flow in which something enters `#generalactions` after a message, and show that it now goes through `button` or `add`. The old observer moved messages one animation frame later; now they are last at once, which is not a visible change. **Stop and report** if any insertion can't go through the component.
4. **Commit (c), `struct:` the 84 action buttons (G2-3).**
   - `this.bga.gameui.addActionButton(id, label, callback, <null or undefined>, <false or undefined>, color)` → `this.statusBar.button(label, callback, { id, color: <mapped> })`, with `blue`, `white` and no colour → `'primary'` and `red` → `'alert'`.
   - The legacy call already made `white` blue (fact (b)'s source: only `gray`, `red` and `none` are special), so nothing a player sees changes.
   - The 3 existing `statusBar.addActionButton` calls move to `button` as well, unchanged in their options.
   - **By script:** a per-site table (file, line, id, label, callback text, colour before and after), and a check that each new call carries the same id, label and callback text.
   - **The tag changes from `<a>` to `<button type="button">`.** No CSS or JS selector in the game depends on the tag (G2-3). Re-check that, including `Utils.js:2559` and `:2564` (`#generalactions > .action-button`, which `button` keeps).
   - The game's own `disabled` class handling stays (`classList.add('disabled')` and the like); don't pass `disabled` to the framework.
5. **Commit (d), `struct:` the dialogs (G2-5).**
   - The 4 `confirmationDialog(message, onConfirm, onCancel)` sites → `this.bga.dialogs.confirmation(message).then(confirmed => confirmed ? onConfirm() : onCancel?.())`. Keep each site's callbacks as they are.
   - The popup is built synchronously inside the promise, with the same popindialog structure (`BGA_PITFALLS.md`'s quote of `dialogs.confirmation`). So the Bail (`:3587`) and Permanent Assets (`:5235`) code that adds content right after the call keeps working. Check the selectors they use (`.standard_popin > .clear`, `firstElementChild`, `previousElementSibling`) against the new dialog's structure, and **stop** if one no longer finds its element.
   - The new dialog differs in two ways that may show: its buttons are `<button>`s, and its parent is `left-side`, not `main-content`. Name both in the list so I can compare the four dialogs with today's.
6. **Commit (e), `struct:` `OutsideClick` (G2-6).**
   - **The registry:** `open(key, targets, close, options)` registers a popup's outside-click close under a key (one per popup kind: the Portaledge, the Climbing Card, the Crimper display, the reference card, the character card, the Trifecta box, the scorecard, and any other the 20 sites show). Opening an open key replaces its registration. `close(key)` unregisters that key only. `closeAll()` exists only if some site needs it; justify each use.
   - **Exemptions, today's, per registration:** the popup's targets; `#generalactions` unless `options.reference`; in a replay, a click outside `#FirstAscent_table_display` (today's replay rule, `Utils.js:1441–1442`). Per-popup extra exemptions go in `options.exempt` (decision 8).
   - **Mechanics as today:** one capture-phase `click` listener on `window`, bound one tick after the opening click (`setTimeout(…, 0)`), so the opening click doesn't close the popup. A close unregisters before it calls the callback, so a callback that throws doesn't leave a stale registration; the error still reaches the console.
   - **The sites:** the 20 `setupOutsideClickListener` calls become `open(<key>, …)`, and each of the 34 `removeOutsideClickListener` calls becomes `close(<its key>)`, decided by reading its context. Utils' three functions go. Write a site table: line, key, targets, reference or not.
   - **Popups open together (G2-6):** list every pair of popups that can be open at the same time today, from the code paths. For each, say what a player sees today (the second registration silently drops the first, so the first popup no longer closes on an outside click) and what they will see. **If any pair changes what a player sees, stop and ask** before the commit.
7. **Commits (f)–(k), `fix:`, one per item** (D10; each a visible `TODO.md` bug of P5.1's):
   - **(f) "Giving Asset/s to" has no name** (fact (h)): the name span goes beside the shown title, in `#pagemaintitletext` or right after it, at the 3 sites (`:9460`, `:9722`, `:10011`). Not in `#gameaction_status`' parent, which the framework hides.
   - **(g) The `closePopup` TypeError** (G2-6): when `#show_hide_card_button` doesn't exist, the Climbing Card's close does nothing visible. The card stays shown, as players see it now, and the registration is gone, so the throw doesn't repeat. All three `closePopup` definitions.
   - **(h) The Bail dialog's icons** (G2-5): place the icons in the text's flow (inline with the words, sized with the text), instead of the offsets in `vmin` that move when BGA's bottom bar resizes the game frame. The message stays where it is today, below the buttons. `firstascent.css` and the Bail site only. The Permanent Assets dialog isn't reported broken: leave it.
   - **(i) The Jesus Piece closes the Climbing Card** (G2-7, decided by me): while the Climbing Card is shown, a click on a Summit Beta token in the hand (`#assets_wrap .hand_token_wrap`) doesn't close it: `options.exempt` on the Climbing Card's registrations. T7 (the Crimper's Confirm) stays with P5.7.
   - **(j) T6: the player's name in the title bar in dark mode** (G2-9): readable on the dark title bar, scoped to `html.dark` (fact (g)). Follow how the framework makes names readable: `bga.players.getPlayerNameTextShadowStyle(color)`, which `updatePageTitle` uses. Light mode unchanged.
   - **(k) T6: the draw and discard numbers in the title bar in dark mode** (`#draw_counter`, `#discard_counter`; `firstascent.css:3759`): the same approach, scoped to `html.dark`. Light mode unchanged.
   - I judge (j) and (k) in dark mode in the playtest; propose the colours in the diff with a line on why.
8. **Commit (l), `ux:` UX-6's live half** (G2-7; `UX_CHANGES.md`, UX-6). A click outside `#FirstAscent_table_display` leaves every popup open, live as in a replay. That is today's replay condition without its `replay &&`. Nothing else changes. It is the gate's only `ux:` commit. D10's "no `ux:` commits in P5" yields to my decision, recorded in UX-6 and G2-7.
9. **Commit (m), `tool:` the dev tools and the harnesses.**
   - **`faSnapshot()` gains:** `titleOwner` (from `StatusBar`), and `popups`: the open `OutsideClick` registrations (key, targets by id, reference, extra exemptions). Remove those two from its `deferred` list.
   - **`faLog()`:** set `this.bga.states.logger` (dev only) so state-class enter, leave and activation events reach the ring buffer (G2-8). No class is registered yet, so it stays silent until P5.2.
   - The two harnesses (decision 10).
   - **Order:** (m) can go right after (e) if session 2 needs the snapshot fields for its own checks. Kinds are never mixed either way.
10. **The harnesses and mutants** (G2-1). Each harness is served and run as `misc/tests/animations.html` is: a summary line in `document.title` and `<pre id="summary">`, under 15 s, no unexpected console line.
 
    **`misc/tests/statusbar.html`** (session 1, with (b)). It uses a stub `bga` whose `statusBar.addActionButton` and `removeActionButtons` are the framework's own, copied from the source quoted in `BGA_PITFALLS.md` (ask me for the full text if the quote is cut). It also has a stub `bga.states` and the real `core/StatusBar.js`. At least these cases:
    - S1: `button()` makes a `<button type="button">` with the id, the label's HTML, `action-button bgabutton bgabutton_blue` for `primary` and `bgabutton_red` for `alert`; a click calls the callback with the event.
    - S2: after a message, a later `button()`, `add()` and `counter()` leave the message last; two messages keep their order.
    - S3: `message()` with an existing id replaces it, with no duplicate.
    - S4: `counter()` creates once, then updates in place.
    - S5: `clear()` empties the bar.
    - S6: `restore()` calls `bga.states.restoreServerGameState()` once.
    - S7: `setGameTitle()` writes exactly what the legacy `updateTitlebar` writes (both elements, the "You" span, `.name_span` removal), compared on the same messages against a copy of the legacy function.
    - S8: the owner: `notif:<type>` with a stub in-flight call, `flow` without one, `state` after a write that didn't come through `StatusBar`.
    - S9: the install twice leaves one set of observers.
 
    Mutants:
    - drop the re-append of messages after `button()`;
    - take the owner without the in-flight registry;
    - install the observers on every call.
 
    **`misc/tests/outsideclick.html`** (session 2, with (e)). At least these cases:
    - O1: a click on a target doesn't close.
    - O2: a click in `#generalactions` doesn't close, but does for a reference registration.
    - O3: a click inside the game's area closes and unregisters.
    - O4: a click outside the game's area, before (l): closes live, not in a replay; after (l): never closes.
    - O5: two keys open: one outside click closes both.
    - O6: reopening a key replaces its registration (one close).
    - O7: `close(key)` leaves the other key registered.
    - O8: the opening click doesn't close (the deferred bind).
    - O9: `exempt` elements don't close.
    - O10: a callback that throws still unregisters, and the error reaches the console.
 
    Mutants:
    - bind at once instead of deferred;
    - ignore `exempt`;
    - `close(key)` that unregisters everything.
 
    Record every summary line, and each mutant's red line. Don't commit the mutants.
11. **Review points.** Session 1 sends (a)–(d) and the `StatusBar` harness's lines and stops; I review them, and session 2 starts from the reviewed diffs. Session 2 sends (e)–(m) with the list, and waits for my results. Each commit is staged later from its reviewed diff and checked with `cmp`.
 
## Static checks
 
- **Commits:** a script check that each commit changes exactly its files, and that the commits equal the reviewed diffs (`cmp`).
- **Parsing:** `node --check` on a `.mjs` copy of every changed or new JS file at each commit.
- **The counts table** at the base and after each commit, as count, exceptions and reasons (Q-P2's format, `DECISIONS.md`). Done when no `gameui.addActionButton`, `gameui.getActivePlayerId`, `removeActionButtons` through `gameui`, `confirmationDialog`, `updatePageTitle`, `setupOutsideClickListener` or `removeOutsideClickListener` is left, and the `.msg` observer is gone.
- **The reverse maps:**
  - (a): map each new name back, and every other line of `Game.js` and `Utils.js` must be byte-identical to `35dbb53`;
  - (c): the per-site table, and with each button call mapped back to the legacy form, every other line byte-identical to the state after (b).
- **The production path:** by reading, list what runs when `dev` is false that didn't before:
  - the two components and their installs;
  - the button, message, counter and title calls;
  - the dialogs' promises;
  - the registry's one listener.
 
  Anything else is a finding.
- **Undefined names:** your scope walk on every changed file: only the known reads. I run ESLint (`sourceType: "module"`), base against each state, in review.
- **The harnesses:** both pass at their commits, and each mutant turns its cases red. I re-run them in Chromium in review; my runs are the reference.
 
## The playtest (one list)
 
Apply "Playtest lists" as it stands. Read each flow's code path before prescribing it. Simulate every setup against the code (`debug_*` in `UtilTrait.php`, card data in `material.inc.php`) and check it against `RULES.md`. Fresh tables only. Before the list goes out, write a coverage table in the work folder, mapping each item below to its step.
 
- **Deploy (G1):** every changed and new file under `modules/js/`, and `firstascent.css`, with the folder they come from named. Nothing to delete.
- **Every player state's title and buttons, once each,** in the acting player's tab and once in another tab: what they say, their colours, and that each button works. That includes:
  - the Rack Up and the Rerack;
  - the climbing choices;
  - the discard, the opponent selection and the Portaledge selection;
  - the token choices;
  - the Crimper's cards;
  - the any-time tokens' bars.
 
  States this list can't reach in about 10 extra actions are declared gaps, for me to decide.
- **The no-transition flows,** each ending in `restoreActionBar()`: a trade and its undo, Simul Climb, the Rerack, Energy Drink, Bomber Anchor. Their bars come back as they were.
- **The four dialogs:** Bail (the icons, decision 7 (h)), Rest, Permanent Assets, Risk Summit Beta. Each confirmed once and cancelled once where it has a cancel. I compare their look with today's.
- **Messages:** at least the "can't fulfil requirements", "you may risk it", "Using Jesus Piece" and available-Summit-Beta messages, each staying at the end of the bar while buttons and counters come and go.
- **Every popup:**
  - opened, then closed by a click inside the game's area;
  - left open by a click on itself and on the action bar (except the reference card);
  - after (l), left open by clicks on the log, a player panel and the top bar;
  - the pairs that can be open together, per decision 6's list.
- **The fixes:**
  - "Giving Asset/s to" showing the name (a card or die face that gives cards to an opponent);
  - the `closePopup` path: an F5 in `addTokenToPitch`, then a click on a Pitch, with no `TypeError` (`TODO.md` has the earlier route);
  - the Jesus Piece clicked while a Climbing Card is shown: the card stays;
  - (j) and (k) in dark mode (BGA's theme setting), with light mode once for comparison.
- **An Undo Climbing Card,** then a check that the title bar still resizes as before (one set of observers). Check it from `faSnapshot()` or the console if a visible check isn't possible.
- **Tables:** at least one with 3 players and a spectator tab (no Crimper on that table, by player choice, because of the known spectator freeze in `TODO.md`), and one with 2 players for what needs debug setups and the Crimper. Real time.
- **Expected on every table:** no visible change but the fixes and UX-6; no `[FA notif error]`, no `[FA notif backstop]`, no D6 message; only the known `[FA animation fallback]` and `[FA hideable]` lines; no new console error.
- **For every console command, say exactly what to write down,** or "nothing to write down: it is in the saved console". Name the tab to watch for everything visual. Debug arguments go without quotes.
 
Send the list with session 2's diffs, the commit messages, the static checks, the harness and mutant lines, decision 6's site table and its pairs, and wait for my results. On any outcome outside your expectations, or an error, stop and report; I decide. If a table regresses, say so before theorising: deploying a prefix of the commits separates them.
 
## Commits and docs
 
After my results pass:
- **`MIGRATION_PLAN.md`:**
  - P5.1's status line (gate 2 done, the commits); P5.1's row, as built;
  - §3.2 if the components' shape differs from it;
  - §4.4 (`faSnapshot()`'s title owner and popups; the state-class logger);
  - the API table's `statusBar` and `dialogs` rows.
- **`DECISIONS.md`:** one entry, "P5.1 gate 2: …", recording decisions 1–11 and their reasons, anything I decide during the gate, and the correction of G2-3's path.
- **`BGA_PITFALLS.md`:** framework facts the playtest shows (the dialogs' look, the `<button>` tag, anything new).
- **`TODO.md`:** mark the five fixed items done, with their commits; new findings only besides.
- **`UX_CHANGES.md`:** UX-6, the live half done, with its commit.
- **`CLAUDE.md`:** the "Now:" line, and file-table rows for `core/StatusBar.js`, `core/OutsideClick.js` and the two harnesses.
- **`progress.md`:** the entry, in the format of "Docs and the progress log". Include:
  - the counts at each commit;
  - the harness and mutant lines;
  - decision 6's pairs;
  - the coverage, with any gaps;
  - the rules check.
 
Show me the commit messages and the docs diff together. On my approval:
- the code commits in the order (a)–(m) (or with (m) moved, decision 9), each staged by explicit path from its reviewed diff;
- then the `docs:` commit (including `misc/prompts/p5-1-gate-2.md`);
- then the push.
 
Model and effort: Opus 5.5, High; record them in the entry.
 
Finally, make sure `misc/docs/progress.md` holds this session's entry at the top, so the next session can pick up from it.
