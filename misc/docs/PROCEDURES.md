# Procedures

Working rules for Claude Code sessions in this repo. Read this file at the start of every session, together with the latest entry in `progress.md` and `misc/docs/DECISIONS.md`. Consult `misc/docs/BGA_PITFALLS.md` before any step that touches Studio files, test tables, PHP or database code, zombies and states, or the client.

## Current phase: migration
Code changes are made only as steps of `misc/docs/MIGRATION_PLAN.md`, one step per session, in plan order unless Jonathan reorders them. Each session names its step ID at the start. Editing a file outside the step's "Files" list needs Jonathan's go-ahead. P8's steps are written in its own planning session after P7.

Structural, fix, UX and tooling changes go in separate commits (see "Commits"). The same session makes the step's commits: the code commits after Jonathan's Studio playtest passes, then the `docs:` commit, then the push on his approval (one approval can cover commit and push). A second session is used only if the first runs out of context; it picks up from the working tree and the first session's notes in the work folder. P2.3 worked this way: its `progress.md` entry is the example.

The migration (P0–P7) is parity only (`DECISIONS.md`, D10): decided UX changes from `misc/docs/UX_CHANGES.md` are implemented in P8, not opportunistically. The exceptions are listed in D10.

`TODO.md` bugs are fixed in the slice that owns them (`MIGRATION_PLAN.md` §8.4), not opportunistically.

The legacy build is frozen at tag `legacy-final`. A legacy fix happens only at Jonathan's request, through the hotfix path in `MIGRATION_PLAN.md` §10 (a branch from `legacy-final`, D2).

Review-only sessions (planning, investigation) stay docs-only.

## Step workflow
One session runs a step from the start check to the push:
1. **The start check.** `git fetch origin`; HEAD and `origin/main` as the prompt names them; a clean working tree; the stash untouched; `dbmodel.sql` LF and 2,130 bytes. If anything differs, stop and report.
2. **The reading.** Read what the step touches. If the prompt's stop rules fire, stop and ask before writing code.
3. **The change, and the static checks.** Mutation tests only when a step changes input handling or logic (like P1.6–P1.9). Not for verbatim moves or thin delegation, where a script comparison against the old code is enough.
4. **One playtest list per step** (`<step>-playtest-v1.md`, see "Playtest lists"). It covers what the old two stops covered: stop A's smoke and stop B's list. A second list is written only if the playtest led to a code change or left an item the step must show unshown.
5. **After Jonathan's results pass:** the code commits (kinds kept separate, as in "Commits"), each staged from the reviewed diff and checked against it with `cmp`; then the `docs:` commit; then the push.

## Session conventions
The standing technical rules that prompts used to repeat.
- The working copy is CRLF and the index LF (`core.autocrlf` on). Some docs are LF in the working copy (check each before editing). `dbmodel.sql` stays as "Work folder and machines" says. `states.inc.php` ends with `);` and four newlines; removing an entry takes its blank line too.
- Edit existing files by script with exact-match checks (each old text occurs exactly once), keeping each file's line endings. New PHP files: CRLF in the working copy, one final newline (their diffs are LF).
- Build diffs that include untracked files in a scratch clone in the work folder. `git diff`: `--output=<file>` before any `--`; never a `>` redirect.
- Cite line numbers with the commit they're at, and check every line number a prompt gives; list the wrong ones in the entry.
- Count PHP calls with the tokenizer (`token_get_all`), not `grep -c`: a call counts when the name follows `->`, `?->` or `::` and is followed by `(` (`p2-2-harness\methcount.php` does this).
- Tag what wasn't seen as UNVERIFIED and what was reasoned as [inferred]. Code read but not observed on Studio stays [inferred] in the docs.
- After every PHP edit: `php -l` on the changed files and `php misc/tests/technique_matching.php modules/php/Game.php`. New PHP files use `declare(strict_types=1);`; check that every call they make passes the types its callee declares.
- Measure facts from files rather than recalling them, but don't write byte counts, newline counts, file endings, blob ids or SHA-256 sums into the docs. A commit hash is enough. A line-ending fact that future work needs goes in this section once.
- Files outside the repo go in the work folder, with names starting `<step>-`; scripts go in `<step>-harness\`.
- **Deleting a file on Studio** (P2.6–P2.7): delete it, then upload at least one file, then create tables. The game server drops a deleted file only when a later upload rebuilds the bundle (`BGA_PITFALLS.md`, "Studio file hygiene").
- **Static checks for any step that deletes code** (P2.6–P2.7, after a stray `/*` left by commit (c) swallowed `addZombiePlayer` while `php -l` passed): (1) the tokenizer's method set of the changed file, comments ignored, against the base loses exactly what the step removes and gains nothing; (2) every `$this->game->X()` call in `modules/php/States/` and `States/Traits/` resolves to a real method of `Game.php`, its traits or the framework's `Table` (`_ide_helper.php`); (3) zombie and delegate harnesses build their fake `Game` from the real file's method set, not from a hand-written list. The scripts are `p2-6-p2-7-harness\p2-6-p2-7-methods.php` and `p2-6-p2-7-checks.php`.

## UX and usability
UX and usability decisions belong to Jonathan and Garrett (the game's publisher). When migrating or fixing code, preserve the current UI behavior and appearance unless Jonathan specifies a change. Suggest UX improvements; don't implement them on your own initiative.

## Testing
- The game is tested on BGA Studio, not locally.
- After any code change, list specifically what Jonathan should playtest to verify it: the scenario to set up (phase, character, player count), the steps, and the expected result.

## Playtest lists
The session that runs a step writes the step's one playtest list, as `<step>-playtest-v1.md` in the work folder. It covers what the old stop A (the smoke) and stop B (the list) covered ("Step workflow"). A second list is written only if the playtest led to a code change or left an item the step must show unshown. A change to a list is a new version (`-v2.md` and so on); earlier versions are kept. Approved lists to follow as models: `p1-5-playtest-v4.md`, `p1-5a-playtest-v3.md`, `p1-6-playtest-v2.md`, `p1-7-playtest-v3.md`.

**Check the rules first.**
- Before writing a step, check what it asks the players to do against `misc/docs/RULES.md` and Jonathan's rulings in `misc/docs/RULES_CHECK.md`, not against the code alone. This covers who may climb where, turn order, setup counts, what a turn allows, costs, and the options a card offers.
- Where the code and the rules disagree, write a finding for Jonathan, never an expected result. Don't invent rules behaviour to make a step work.
- Record the check in the `progress.md` entry with page numbers. If nothing disagrees, write "no rules finding" and name the pages checked.

**What goes in.**
- Every step must exercise something the old and the new code could do differently, or be needed to reach one. So must every report line. Leave out the rest, such as log lines or hand counts that can't show a difference.
- Leave out checks that the harness or another step already shows. No existing-table check: no table spans a deploy (D12).

**Format.**
- Keep it simple and visually organized: each step is short instructions, one per line, then a "Report" quote block.
- No source references, line numbers, tags (such as [R], [C] or [S]), reasoning, or explanations of basic rules. Those go in the `progress.md` entry.
- "Before you start" holds only what is specific to the list: the tables, the characters and the files to deploy. The standing setup goes in a "Standing setup" section at the end of the list, with a note that it is unchanged from the last list except where marked. The standing setup holds the rules for the whole list: saving consoles, with "Keep log" turned on in the Console's own settings (Chrome's current label there, formerly "Preserve log") as well as "Preserve log" in the Network tab (otherwise each F5 clears the console: in P1.8's playtest that left S1–S4 with no console record, `progress.md`, 2026-11-27 entry, "The gaps"), noting debug calls, what to do when a debug call is refused, the known problems not caused by the step, and a ready-made `SELECT … FROM stats` query when statistics are used.
  - Before pasting a console command, select the game frame in the Console's context dropdown, not 'top'. Each F5, and each debug call that reloads the tab, sets the context back to 'top', so the step after it says to select the game frame again (P5.5's first playtest, A2, 2026-12-22).
- Write statistics as `name (id)`.
- At the top of each table, give a short role setup and a reminder to save each tab's console as a `.log` file before closing any tab.
- Put instructions that apply across rounds before round 1.
- Each report item goes as a sub-point under the sub-step after which it can be reported. Only items that can still be reported after the whole step is done go in the step's Report block at the end.
- Sub-steps are laid out in the exact order Jonathan does them, so that each item is what he does or records at that moment. Never ask him to record something after a later action has replaced it (P2.2's smoke, S7, asked for three tokens' title bars after all three were played); repeat a sub-sub-step under several sub-steps instead.
- "Until someone is asked to act" goes in the same sub-step as the action that starts it, not in a sub-sub-step under it.
- "Afterwards" in a step means after the game has settled: the title bar of the following state, not during animations. If a list wants a title bar during animations, it says so explicitly.
- Jonathan can't record title bars during animations in two tabs at once. Ask for one tab's title bars per action.
- Watching animations (Jonathan, 2026-12-05): "I can only view changes/animations in one tab at a time. Save/Load state may be employed when it comes to viewing animations in different tabs. At the very least, I should be notified what to view in which tab, when and only when it is important." Studio's Save & restore state has 3 slots per table, and a restore refreshes only the page that restores, so the other tabs need F5.
- A tab that is hidden when a notification arrives runs no animation (`shouldAnimate()`: `document.visibilityState`), so a warning count is valid only for a tab that is visible when the notification arrives (P4.1's playtest, 2026-12-08: three zero counts came from hidden tabs and tested nothing). Name the tab to watch for every console count and for anything about animations.
  - A hidden tab runs no animation until it is shown, so to watch a later handler in tab X, switch to X right after the Confirm that starts it, never after an earlier animation ends: by then X has already settled (Jonathan, P4.4–P4.6's U11, 2026-12-10).
- Tabs, not side-by-side windows, unless a step says why it needs two at once (Jonathan, 2026-12-08). Confirming in one tab and switching to another before the move arrives is valid: that tab is visible when the notification arrives.
- Routine debug calls are reported only if they fail or give an unexpected result. A list asks for a debug call's result only when it has a specific reason.
- After every command or debug call, say exactly what to write down, or "nothing to write down: it is in the saved console".
- Spell out counts in full, for example "one card from each stack, plus a second Gear card (5 in all)", never "the extra one".
- `debug_snapshot` answers only the tab that calls it: ask for its `[FA check]` lines in that tab only (P5.5's first playtest, A11 and B6, 2026-12-22 and 2026-12-23).
- Debug-menu arguments take no quotes, for numbers or text alike: `debug_testNotif throw`, `debug_stackClimbingDeck 44,10`.
- Don't ask for title bars that flash by during automatic transitions. Ask only whether anything was out of the ordinary until someone is asked to act (P2.3's smoke, 2026-12-03).
- When a step refers to "the Confirm" and a turn has more than one, name which one (for example, the climb's Confirm or the Climbing Card's Confirm).
- Each step Jonathan acts on is a task-list item ("- [ ] …"), so he can tick it. Report blocks stay as they are.
- Give the reason for any constraint on a setup, or leave the constraint out, and say only what the step needs. For example "W risks it and holds a card and 1 Psych for the die result", not which card types W may hold (Jonathan, P4.4–P4.6's U9, 2026-12-10).
- Every phase a player acts in gets its instructions, the Rerack included (U9 had none).
- Don't say which cards in Jonathan's hand to select unless the step needs those cards. Where it does, give them by name, not by number. Debug calls keep their numbers (Jonathan, P5.6 gate 1's A3, 2026-12-24).
- Don't name the tab for a debug call unless there is a specific reason to run it in that player's tab (Jonathan, P5.7, 2026-12-26).
- Don't ask where something stands on the page. Ask whether anything is out of place (Jonathan, P5.7's A4, 2026-12-26).
- Don't call an action a player's only choice when others exist (S12 called Bail B's only choice; B could also rest or trade).

**Content.**
- Name who goes first in each round. With 2 players, turn order alternates between rounds.
- Character selection runs in reverse order. Write the roles as: "W is the player asked to choose a character first. Z chooses second and is first in round 1."
- In a 2-player game the first draw is 5 cards for each player (`RULES.md` p. 5, Set Up: Player Area, step 15).
- Only 3 of the 12 characters are offered in a 2-player game. When a step needs a particular character, use `debug_setAvailableCharacters` before anyone chooses. Never let both sides of one mat be chosen (`otherSideOf` in `UtilTrait.php`).
- Every Pitch tile except The Trifecta is placed at random per table, so "P1" and "P2" in a list are board positions, not pitch ids.
- After a successful debug call, the list says to press F5 in the other tab. `debug_giveAssets`, for one, reloads only the caller's page.
- The files G1 deploys are in the repo's working tree before the list goes out: uncommitted, byte for byte the reviewed commits (checked with `cmp`), and G1 names the repo folder (Jonathan, P5.2 gate 1, 2026-12-15: "for the sake of parity"). A scratch clone still builds the commits and diffs. If a step has a specific reason to deploy from elsewhere, tell Jonathan before proceeding.
- G1, the deploy step, names the folder the files come from (P4.4–P4.6's were in the scratch clone, not the repo, 2026-12-10), and lists each file to deploy with its size only, no line counts (Jonathan, P5.4 gate 2, 2026-12-22: the sizes all matched, but the line counts were off by one for most files), then this line, verbatim (the banner is the only sign that BGA's scan refused a file; `BGA_PITFALLS.md`, "Studio file hygiene"):
  > Any red banner on the project page and on the table, with its full text (file, rule, line). If there is one, stop before S1.
- A step where a player risks it must not forbid a character ability that the game counts when it decides whether the Pitch can be risked (The Overstoker's Psych substitution, for one). Give that climb to a character without such an ability, or allow the ability in that step.

**Jonathan's results.**
- He reports step by step in a text file, with each tab's console as a `.log` file. Read both. Read log lines by content, not by their order.
- Record "as expected" without the numbers asked for as not seen.
- Record anything played differently from the list as a deviation, quoting his file.
- Record the files in the entry by path and counts.
- If he asks for a change to a list, write a new version in the same style. Don't make a separate fill-in template.
- Assume there was no red banner unless Jonathan mentions one. G1 still asks for it; don't ask him again about a missing banner line, and don't treat it as a gap.
- Jonathan mentions errors and warnings only when there are some: no mention means none. A report block needn't ask "any error".
- After a player quits, the other players see a banner with [Continue] and [Quit Game]; Jonathan presses [Continue], again after each refresh. Lists don't need to say so.

## Work folder and machines
Files outside the repo (diffs, playtest lists, handoff patches, scratch outputs) go in the work folder: the folder that contains the clone.
- Desktop: work folder `D:\Documents\BGA Studio\`, clone `D:\Documents\BGA Studio\firstascent`. Deploys with the VS Code SFTP extension (`.vscode/sftp.json`) and WinSCP.
- Laptop: work folder `C:\BGA Studio\`, clone `C:\BGA Studio\firstascent`. No VS Code setup and no `.vscode/sftp.json`; deploys with WinSCP, using `bga_studio.ppk`.

`dbmodel.sql` is LF in the working copy (2,130 bytes) on both machines. Never check it out, restore it, reset it or switch branches with it, because each rewrites it as CRLF. After a pull that touches it, run `git -c core.autocrlf=false checkout -- dbmodel.sql`.

Each session prompt starts by naming the machine. Each new `progress.md` entry names the machine it ran on. Paths in earlier entries are desktop paths unless the entry says otherwise. A step moved between machines mid-step travels as `handoff.patch` in the work folder, and the prompt of the session that picks it up says so.

## Commits
- Keep bug fixes and structural changes in separate commits. Never combine them.
- Work in small, reviewable steps. Commit after each verified step.
- Playtest verification applies to code changes (verified = playtested on Studio by Jonathan). Docs-only changes are committed once Jonathan approves them.

## When unsure
- If the rules are ambiguous, or the code contradicts `RULES.md` (excluding Guide Mode), ask Jonathan rather than guessing. Quote the `RULES.md` passage (with page number) and the code location.

## Installs and agreements
- Installing software, and accepting any terms or agreements, need Jonathan's confirmation in that session before the command runs.
- This includes command-line flags such as winget's `--accept-source-agreements` (even for a search) and `--accept-package-agreements`. Name the agreement and the flag when asking.

## Code conventions
- Never assume a fixed length for player IDs (for example, expecting 7 digits). Treat them as opaque identifiers.

## Decisions
- When Jonathan relays a decision from the design discussions, record it (with its reasoning) in `misc/docs/DECISIONS.md` in the same session.

## Docs and the progress log
- Keep a running log in `misc/docs/progress.md`, newest first. Entries before 2026-12-02 are in `misc/docs/archive/`.
- **One entry per step**, at most about 80 lines, added in the step's `docs:` commit. Headings: the step, the date, the machine, the model and effort; the change (commits with hashes and one line each); the playtest (tables, outcome, deviations and gaps, by "Jonathan's results" above); the rules check (by "Check the rules first" above); findings (each with where it was filed); still open; next.
- **Prompts are not quoted in the entry.** The session saves its prompt as Jonathan sent it, as `misc/prompts/<step>.md`, commits it in the `docs:` commit, and the entry links to it. Later messages from Jonathan that change a decision are summarized in one line each in the entry.
- **Plan status:** each step's status in `MIGRATION_PLAN.md` is one line: "done (date): commits …; details in `progress.md`."
- **Docs review is on substance.** A docs diff is reworked only for a wrong fact, a missing record, or a rule broken.
