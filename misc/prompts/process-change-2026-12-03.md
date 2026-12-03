Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio.
Docs session: a lighter step process, merged steps, the progress-log archive, and P2.3's open rules items
You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. This session is docs-only. It may edit only these files:

* `misc/docs/PROCEDURES.md`
* `misc/docs/MIGRATION_PLAN.md`
* `misc/docs/DECISIONS.md`
* `misc/docs/RULES_CHECK.md` and `misc/docs/TODO.md` (only where §6 says)
* `CLAUDE.md` (only where §5 says)
* `misc/docs/progress.md`, plus two new files: `misc/docs/archive/progress-2026-10-12-to-2026-12-01.md` (§4) and `misc/prompts/process-change-2026-12-03.md` (§7)

No code file, no deploy, nothing on Studio, no installs. Anything outside this needs my go-ahead.
What this is: I've decided to speed up the migration. The track record so far (P1.3 to P2.3) has almost no step that broke anything after deploy, while each step cost two Claude Code sessions, two Studio playtests, a very long prompt and about 1,000 lines of log. The safeguards that matter stay as they are. What goes is the ceremony around them. Record my decisions as written below. Don't widen or soften them. If one conflicts with something else in the docs, list the conflict in your report instead of resolving it yourself.
1. Start check
`git fetch origin`. HEAD should be `4abcc25` (`docs: P2.3 done (one code commit, stop A and B, rules items R-19 to R-22)`), with parent `7a77186`, level with `origin/main`, with a clean working tree. Leave `stash@{0}` alone. If anything differs, stop and report.
2. `PROCEDURES.md`

1. "Current phase: migration": one step per session stays the rule, and the same session now makes the step's commits: code commits after my Studio playtest passes, then the `docs:` commit, then the push on my approval (one approval can cover commit and push). A second session is used only if the first runs out of context; it then picks up from the working tree and the session's notes in the work folder. Remove or adjust every sentence anywhere in the file that assumes a "session 2" which makes the commits. (P2.3 already worked this way: its entry is the example.)
2. New section "Step workflow" (after "Current phase"):
   1. The start check (HEAD, clean tree, stash untouched, `dbmodel.sql` LF and 2,130 bytes).
   2. The reading; stop and ask before writing code if the prompt's stop rules fire.
   3. The change, and the static checks. Mutation tests only when a step changes input handling or logic (like P1.6–P1.9). Not for verbatim moves or thin delegation, where a script comparison against the old code is enough.
   4. One playtest list per step (`<step>-playtest-v1.md`). It covers what the old two stops covered (stop A's smoke and stop B's list). A second list is written only if the playtest led to a code change or left an item the step must show unshown.
   5. After my results pass: the code commits (kinds kept separate, as in "Commits"), staged from the reviewed diff and checked against it with `cmp`, then the `docs:` commit, then the push.
3. New section "Session conventions" (the standing technical rules that prompts used to repeat; take them from the P2.3 prompt, quoted as message 1 of `progress.md`'s P2.3 entry, and keep them short):
   * The working copy is CRLF and the index LF (`core.autocrlf` on). Some docs are LF in the working copy (check each before editing). `dbmodel.sql` stays as "Work folder and machines" says.
   * Edit existing files by script with exact-match checks (each old text occurs exactly once), keeping each file's line endings. New PHP files: CRLF in the working copy, one final newline.
   * Build diffs that include untracked files in a scratch clone in the work folder. `git diff`: `--output=<file>` before any `--`; never a `>` redirect.
   * Cite line numbers with the commit they're at, and check every line number a prompt gives; list wrong ones in the entry.
   * Count PHP calls with the tokenizer (`token_get_all`), not `grep -c`.
   * Tag what wasn't seen as UNVERIFIED and what was reasoned as [inferred]. Code read but not observed on Studio stays [inferred] in the docs.
   * After every PHP edit: `php -l` on the changed files and `php misc/tests/technique_matching.php modules/php/Game.php`. New PHP files use `declare(strict_types=1);`; check that every call they make passes the types its callee declares.
   * Measure facts from files rather than recalling them, but don't write byte counts, newline counts, file endings, blob ids or SHA-256 sums into the docs. A commit hash is enough. A line-ending fact that future work needs goes in this section once.
   * Files outside the repo go in the work folder, with names starting `<step>-`; scripts in `<step>-harness\`.
4. New section "Docs and the progress log" (replacing what the existing "Progress log" section says, and keeping its newest-first rule):
   * One entry per step, at most about 80 lines. Headings: step, date, machine, model and effort; the change (commits with hashes and one line each); the playtest (tables, outcome, deviations and gaps, by the existing "Jonathan's results" rules); the rules check (by "Check the rules first"); findings (each with where it was filed); still open; next.
   * Prompts are not quoted in the entry. The session saves its prompt as I sent it, as `misc/prompts/<step>.md`, commits it in the `docs:` commit, and the entry links to it. Later messages from me that change a decision are summarized in one line each in the entry.
   * Plan status: each step's status in `MIGRATION_PLAN.md` is one line: "done (date): commits …; details in `progress.md`."
   * Docs review is on substance. A docs diff is reworked only for a wrong fact, a missing record, or a rule broken.
5. "Playtest lists":
   * Change "The session that makes a code change writes its playtest list" to fit the one-list rule above.
   * In the task-list rule, remove "and each sub-item is indented four spaces under its step". (In rendered Markdown the viewer sets a nested list's indent; 2 or 4 spaces give the same nesting, so the rule changes nothing.)
   * Every other playtest-list rule stays word for word.

3. `MIGRATION_PLAN.md`
Keep every step id (other docs refer to them). Merged steps carry a range as their label. Change nothing else about scope, files or done criteria except as listed.

1. §2.1 "Rules for every step": align "One step = one Claude Code session" and "Every session ends with" with `PROCEDURES.md`'s new "Step workflow". "Every step boundary leaves Studio fully playable" stays.
2. P2: P2.3 is done. P2.4–P2.5 become one step (all eleven states). P2.6–P2.7 become one step (the Follow Phase and end states, then `states.inc.php`, `zombieTurn` and the fallback methods removed). Update the steps table and "Repros" (P2.6's F13 replay now belongs to P2.6–P2.7).
3. P3: P3.1–P3.3 become one step (the strict-mode declarations, the `gameui` sweep and the first `this.bga` sweep): one commit per former step, one playtest (the union of their playtest lines). P3.4 and P3.5 stay separate.
4. P4: P4.2–P4.3 become one step (the notifications module and the dev tools; the U9 experiment and the message wording approval stay). P4.4–P4.6 become one step: three commits (one per handler group), reviewed in chunks as now, and one R-full playtest at the end. P4.1 stays alone.
5. P5, shared shape: two playtests per slice, each a step-like gate with its own session(s) and list: gate 1 = (a)+(b), gate 2 = (c)+(d), with (e)'s records written in gate 2. Commits stay one per concern, as now. Replace "Studio after each sub-step: playable" with "Studio after each gate: playable". A slice whose (a) or (c) needs several sessions (P5.6, P5.8) may still split its gate into sessions, but has one playtest per gate.
6. P7: P7.1's S-smoke playtest is dropped; its check is part of P7.3's full regression.
7. Session counts: revise the phase table's and §2.3's session estimates to the new shape, marked [estimate], with a one-line note of how you counted. Keep the old figures in the note.
8. The P2.1, P2.2 and P2.3 status paragraphs: shorten each to the one-line form of §2.4 above. The U4, U5 and U6 rows and §1.1's notes stay as they are.
9. Not changed: the steps that keep full rigor, which I want named in a short note at the top of §2.3: P3.5, P4.2–P4.3 (the U9 experiment), P5.1's re-entry check, P5.9, P7.3 and P7.4 (P2.3, also on the list, is done). Also unchanged: commit kinds, fresh tables (D12), the planned F13 replays, the rules checks.

4. The progress-log archive

* Move every entry dated before the P2.1 "in progress, session 1" entry (that is, from "2026-12-01 (P1.10 … done)" down to the oldest) into `misc/docs/archive/progress-2026-10-12-to-2026-12-01.md`, verbatim and in the same order, under a two-line header (title, and "Moved from `progress.md` on <date>; newest first").
* `progress.md` keeps its header, a new line under it: "Entries before 2026-12-02 are in `archive/progress-2026-10-12-to-2026-12-01.md`. References to `progress.md` entries by date before 2026-12-02 point there.", and the entries from P2.1's session 1 onward (P2.1's, P2.2's and P2.3's), unchanged. None of them is shortened.
* Check by script that the kept entries plus the archived entries equal the old file's entries byte for byte (headers aside). Report the result in one line; don't put the numbers in the docs.

5. `DECISIONS.md` and `CLAUDE.md`

* `DECISIONS.md`: a new section after "Migration plan decisions (D1–D14)", "A lighter step process (2026-12-02)": the decision in a few lines (one session and one playtest per step; mutation tests only for input or logic changes; standing conventions in `PROCEDURES.md`; short entries, prompts saved under `misc/prompts/`; the merged steps; the log archive), the reason (the track record P1.3–P2.3, and the time per step), and the steps that keep full rigor. Also update the sizing sentence in "Migrate to the current BGA framework" to the revised estimate.
* `CLAUDE.md`: add `misc/prompts/` and `misc/docs/archive/` to the doc map, and change anything that refers to a session 2 making commits. Nothing else.

6. P2.3's open rules items (my answers, 2026-12-03)
In `RULES_CHECK.md`, section "The Climb Phase turn: Risk It, the Crimper and the leaving player", give each item an Answer line (dated 2026-12-03, quoting me) and its new Status. Nothing else in the file changes.

* R-20: my answer: "Yes, that is correct. The psych for the pitch and for the die must be distinct and the player must have both to be able to successfully climb." Outcome: suspected bug, now confirmed by my answer. Status: ANSWERED, fix in P5.10 with the other `riskSummitBeta` findings, in its own `fix:` commit (as R-13 does); then FIXED in `<commit>`.
* R-21: my answer: "an Undo Climbing Card clicked at any point should, for the Crimper, go back to the selection between the two drawn cards." Status: ACCEPTED. The code agrees where it was played (an undo from `climbingCard` restored `crimperClimbingCards`, P2.3's smoke). Whether every state that offers the Crimper the undo restores the same way is read from the code, not played: say so, [inferred].
* R-22: my answer: "Agreed." (accepting it under R-14's "minimal disruption", as R-18 does). Status: ACCEPTED.

In `TODO.md`, in the R-20 finding under "Server bugs" (the fourth finding of the `riskSummitBeta` entry), replace "Jonathan's answer is pending (R-20, OPEN)" with a short line saying my answer confirms it and the fix is planned for P5.10. Nothing else in the file changes.
7. Finish

* Show me the docs diff (a short summary per file, then the diff file's path in the work folder) and wait.
* On my approval, commit by explicit path as one `docs:` commit (`docs: lighter step process, merged steps, progress-log archive, P2.3's rules answers`) and push.
* This session's own `progress.md` entry follows the new format (§2.4). Save this prompt as `misc/prompts/process-change-2026-12-03.md` in the same commit.

Finally, make sure `misc/docs/progress.md` holds this session's entry at the top, so the next session can pick up from it.
