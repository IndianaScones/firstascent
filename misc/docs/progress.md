# Progress log

Running log of what was done each session and what's next. Newest entry first. See `PROCEDURES.md`.

Entries before 2026-12-02 are in `archive/progress-2026-10-12-to-2026-12-01.md`. References to `progress.md` entries by date before 2026-12-02 point there.

## 2026-12-26 (P5.7, the Climbing Card display and the Crimper, one rule for animations in hidden tabs, a safe Undo Climbing Card: done)

**Step:** P5.7 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus browser and PHP harnesses and mutants), one gate, one session (continued from context summaries), one playtest. **Date:** 2026-12-25 and 2026-12-26. **Machine:** desktop. **Model and effort:** Opus 5.6, High. **Prompt:** [`misc/prompts/p5-7.md`](../prompts/p5-7.md), saved as sent, with one later message (2026-12-26): the playtest passed, no code changes; two older findings go to P5.8 as its first two fixes; undo must not take back hidden information (R-41); two additions to "Playtest lists".

**The change** (14 code commits on `335baa5`, then this `docs:` commit)
- `struct:` `4361d4b` `modules/php/Rules/ClimbingCards.php` (`$this->climbingCardRules`): the draw, the Crimper's choice, the pass, the undo; `b2a91e4` the Climbing Card's handlers in the promise form; `78dfedb` `notifications/ClimbingCards.js`; `457e851` the state classes `states/ClimbingCard.js` (21) and `states/CrimperClimbingCards.js` (60).
- `fix:` `383e1d6` an animation in a hidden tab, or in instant mode, goes straight to its end; `350b9e6` the backstop restarts when the tab is shown; `9258962` a Crimper who quits while choosing (R-40); `dfb75d3` the server checks the Crimper's choice (D7); `35b4bbd` `components/ClimbingSlot.js`, `CrimperDisplay.js` and `CardPopup.js`: the display is drawn from one record (T18; the cards come back after a token); `334c86e` only the active player's tab works out the options; `85e008a` an undo leaves a whole page; `7b5fcb7` the cards appear before they move (T21) and land where they stay; `6a580db` a quit puts away every card that is up.
- `tool:` `3970b3a` `misc/tests/climbingcards.html`, and the other harnesses' new cases and stubs.
- `Game.js`: 7,651 → 6,897 lines; `Utils.js`: 2,441 → 2,314; `Game.php`: 4,081 → 4,013. The notification `undoClimbingCleanup` is gone.

**Checks** (scripts and outputs in `p5-7-harness\`; the callers and the fields that survive an undo in `p5-7-callers.md` and `p5-7-surviving-fields.md`, work folder)
- **PHP harnesses:** `climbing_cards.php` 12/12 (three new), `climbing.php` 13/13, `portaledge.php` 38/38, `board.php` 27/27, `drawing.php` 27/27, `starting_spread.php` 12/12, `technique_matching.php` all passed.
- **Page harnesses, tab shown:** `climbingcards.html` 78/78, `animations.html` 38/38, `notifications.html` 16/16, `statusbar.html` 12/12, `outsideclick.html` 16/16, `characterselection.html` 12/12, `drawassets.html` 15/15, `board.html` 30/30, `climbing.html` 61/61, `portaledge.html` 39/39.
- **In a really hidden tab:** the eight cases the prompt names fail, because they watch an animation (`board.html` B2, K1 to K3; `climbing.html` Z9; `portaledge.html` P1, H4, I4), and `statusbar.html` S9, which fails hidden at `335baa5` too. The three harnesses this step changed don't run such cases there: `climbingcards.html` 66/66, `animations.html` 16/16, `notifications.html` 9/9. With the tab hidden and shown again and again, more cases that need a steadily shown tab fail; the rest pass.
- **The real page, hidden at 492 moments** (164 in each of three kinds of tab): 478 end like the visible page. The other 14, all hidden from the start, are three older faults (`TODO.md`).
- **Mutants,** not committed: 31 of 31 red. One was first replaced: it changed nothing a player can reach.
- **Site counts,** code only: `registerNotification(` 60 → 59 (release 41 → 36, promise 19 → 23); `setIgnoreNotificationCheck(` 9; `new Promise(async` 20 → 18; code that clicks the Hide/Show button 16 → 0; comparisons with its text 6 → 0. Each commit has the planned files; `php -l` and `node --check` at each commit: ok.
- **The playtest's setups on the real server code:** table A 793 of 800 random tables, table B 400 of 400.
- **The production path:** nothing new depends on `dev`. `DevTools.js` is unchanged.

**The playtest** (2026-12-26, list `p5-7-playtest-v1.md`, its coverage table inside; results in `p5-7-playtest-v1-results\`, eight consoles, two of them replays). **Pass, with no code change.** All on front end 261224-1324.
- **Table A** (1029437, 2 players; W IndianaScones1, Z IndianaScones0): the pass; Hide and Show; the Crimper's choice; tokens while the cards are up; the undo from the card and from The Portaledge; a card that adds a token to a Pitch; a hidden tab; a quit.
- **Table B** (1028637, 3 players and a spectator; A IndianaScones0, B IndianaScones2, C IndianaScones1): the spectator's tab at the Crimper's choices and after an undo; a hidden tab; the Crimper quits while choosing. Both cards went to the pile, Found a kneebar rest on top in every tab, and it was C's turn.
- **Table C** (1028737, 2 players; W IndianaScones1, Z IndianaScones0): to the end, then the replay from each seat. Five Climbing Cards: Second wind, Sandbagged, Snake on the ledge, That breeze tho, Mountain goat blocks the route.
- **In every console:** no `[FA notif error]`, `[FA notif backstop]` or `[FA animation fallback]`, no D6 message, no uncaught error. No hidden tab held a call.
- **The replays:** the interface-lock message fourteen times in each, at the same points (ten in P5.6 gate 2; `BGA_PITFALLS.md`). Both reached the end. Jonathan noted one of them at a different log line in Z's replay; the two consoles agree.
- **Not covered by the playtest** (harness only): the backstop's restart; the server's refusal of a wrong Crimper's choice (the page can't send one); "Hide card" in another language; a Jesus Piece selected before an undo.
- **Deviations and gaps:** in A4 the list asked "where the title bar's text stands", which wasn't clear; he reported that everything in the title bar appears correct. No Crimper was offered on table C, so **the Crimper in a replay isn't shown** (harness only, in a tab without animations). Table C's live consoles weren't saved; only the replays' exist.

**Rules check:** pp. 7, 8 and 15 against the moved code: no rules finding beyond R-40, which Jonathan had decided. R-41 is new, from the playtest.

**The prompt:** what turned out otherwise:
- T7 wasn't fixed by P5.1 gate 2 alone: the action bar's buttons leave the popup open since `c99e7d7` (2026-09-01); P5.1 gate 2 (`c009624`) did the rest of the title bar.
- Decision 6 says the page offers neither move. It offers one: the Jesus Piece taken back in state 21 leaves Confirm enabled for an option that can't be paid.
- Two faults weren't named: an Energy Drink's error in a spectator's tab, and the card from the middle of the board that lands off the pile. Both fixed here.
- The code that clicks the Hide/Show button: 16 places, not 17.
- The last message says seven logs; there are eight.

**Findings,** all in `TODO.md`:
- **Closed:** T7, T18, T21's Crimper half, the cards hidden after Simul Climb, the spectator's error at the Crimper's choice, the page after an undo, the hidden-tab holds, the backstop's edge, the unchosen card's landing, the Crimper's spans.
- **Open, P5.8, its first two fixes:** a Card gained from a Climbing Card's option isn't shown (since `23241ba`, P5.4 gate 2); an undo gives back Simul Climb or Bomber Anchor after its Cards were seen (R-41). Then the server's check of the pass and of the option, with the Jesus Piece taken back in state 21.
- **Open, others:** three small faults of a tab hidden from the start (P5.9, P5.11, P7); the un-awaited enters of states 22, 23, 28 and 29 (P5.8); the images that load late (a note).
- **To know:** "Playtest lists" in `PROCEDURES.md` still says that a hidden tab runs an animation once it is shown. Since `383e1d6` it doesn't: switching away ends it. The advice there still holds.

**Next:** P5.8 (the Climbing Cards' effects; `MIGRATION_PLAN.md`, Phase P5), gate 1, in a new session with its own prompt, starting with the two fixes above. The next playtest with a replay counts the interface-lock message again, and should show a Crimper in the replay if one is offered.

## 2026-12-25 (P5.6 gate 2, climbing's client: the requirement selection rewritten, the last fixes, the server's refusals, three Climbing Cards' Psych: done; P5.6 done)

**Step:** P5.6 gate 2 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus a side-by-side comparison of the old and the new page, browser and PHP harnesses, and mutants), two sessions (continued from context summaries), two playtests. This entry replaces session 1's interim one. **Date:** 2026-12-24 and 2026-12-25. **Machine:** desktop. **Model and effort:** Opus 5.6, High.
**Prompts,** saved as sent: [`misc/prompts/p5-6-gate-2-session-1.md`](../prompts/p5-6-gate-2-session-1.md), with two later messages: (1) five more differences accepted (D15 to D19), the rule for plain climbs corrected, a second model to check every click; (2) the Cards held from `resource_tracker`, `release()` before `clear()` after a retreat, a case for the Permanent Asset tokens, N15 and N16. [`misc/prompts/p5-6-gate-2-session-2.md`](../prompts/p5-6-gate-2-session-2.md), with one later message, after the first playtest: the four server fixes, their harness, what goes in the docs. His second results came with no change to make.

**The change** (21 code commits on `b2fe07e`, then this `docs:` commit)
- **Session 1,** `struct:` `401b54e` the climb's handlers await their steps; `50774d8` `notifications/Climbing.js`; `dad6b64` `components/RiskDie.js`; `d9da913` `components/Trifecta.js`; `239cb4f` `states/ClimbOrRest.js`; `ea3bb07` `model/ClimbCost.js`. `fix:` `88969fe` state 27's own click handler; `399c521` `components/Requirements.js`, the selection rewritten with Borrowed Rack, Jumar, Extra Water and Guidebook. `tool:` `485a4fd` `misc/tests/climbing.html`.
- **Session 2,** `fix:` `8f445f0` The Trifecta's drawer in every tab (T14); `0207750` a spectator sees the laid Cards fly (T16); `28d8071` `clicksOn` and `clicksOff` keep the buttons themselves; `96c5fc1` Bail after a cancelled Rest; `02a1a49` the traded Cards' order on the discard pile; `daa7795` The Trifecta and Jolly Jammer (R-38); `788edf4` the server refuses the three findings (R-19, R-36, R-39).
- **After the first playtest,** `fix:` `42754cb` card 49 takes 1 Psych from the climber, not 2; `fcd993e` a card's die gives 1 Psych, not 2 (cards 16, 22, 35, 43, 62 and 64); `999f073` card 67 takes its Psych from the other players, not from the climber; `061a5df` card 49's log line with the Jesus Piece. `tool:` `ca804a9` `misc/tests/climbing_cards.php`.
- `Game.js`: 10,463 → 7,651 lines; `Utils.js`: 3,157 → 2,441; `Requirements.js`: 631.
- (p) also corrects an old comment in `Rules/Climbing.php` about payload fields that nothing reads.

**Checks** (scripts and outputs in `p5-6-g2-harness\`, the full lists in `p5-6-g2-s1-review.md`, `p5-6-g2-s2-review.md` and `p5-6-g2-s2-review-v2.md`, work folder)
- **Old page against new page** (session 1): 24,000 games with everything mixed in (546,988 clicks) and 5,000 plain ones (76,058): every difference is one of D1 to D19.
- **A second model** that takes nothing from the page: no mismatch after any click, in session 1 and again after (p) (12,000 games, 273,190 clicks). Jonathan's design partner ran a separate one: 18,060 whole games, no difference.
- **The real server code:** the 21,413 climbs that the new page sent, again after (p): none refused, none with a finding.
- **The Climbing Cards:** `climbing_cards.php` passes 3 of its 9 cases at (p) and after (q), 5 after (r), 8 after (s), 9 after (t). Jonathan's design partner found the cause; it is confirmed here by running the code at (p).
- **Harnesses at the end:** `climbing.php` 13/13, `climbing_cards.php` 9/9, `board.php` 27/27, `portaledge.php` 38/38, `drawing.php` 27/27, `starting_spread.php` 12/12, `technique_matching.php` all passed; `climbing.html` 61/61, `portaledge.html` 39/39, `board.html` 30/30, `drawassets.html` 15/15, `characterselection.html` 12/12, `statusbar.html` 12/12, `outsideclick.html` 16/16, `animations.html` 29/29, `notifications.html` 15/15.
- **Mutants,** not committed: the page 108 of 110 red (the other two change nothing a player can reach); (o) and (p) all red; the Climbing Cards 12 of 12 on the server and 19 of 20 on the page (the other rewrites what is already shown).
- **Site counts,** code only: `registerNotification(` 60 (release 47 → 41, promise 13 → 19); `setIgnoreNotificationCheck(` 9; `new Promise(async` 23 → 20.
- **The playtests' setups on the real server code:** 1,500 random tables each for A and B, 1,200 for E, all played to the end.
- **Hidden information:** the drawer shows only what the climb's public payload already had. **T29:** no player-id assumption. **The production path:** nothing new depends on `dev`.
- **To know:** `portaledge.html` in two halves (`?part=1/2`) fails F2, at (p) too, because that case follows from another one. The whole page passes.

**The first playtest** (2026-12-25, list `p5-6-g2-playtest-v1.md`, its coverage table inside; results in `p5-6-g2-playtest-v1-results\`, 14 consoles, three of them replays). **Pass, but for one climb** that the server refused.
- **Table A** (1029976, 4 players and a spectator, the forest; A IndianaScones3 Buff Boulderer, B IndianaScones2 Crag Mama, C IndianaScones0 The Overstoker, D IndianaScones1 The Dirtbag): the abilities, the tokens, The Trifecta's drawer in three tabs, the Cards flying in the spectator's tab.
- **Table B** (1024007, 2 players, the desert; W IndianaScones0 Bionic Woman, Z IndianaScones1 Phil): Phil's risk and two tokens, a retreat from the roll, F5 during a risk, the trade before and after its Undo, Bail after a cancelled Rest.
- **Table C** (1029107, 2 players; W IndianaScones0, Z IndianaScones1) stopped in round 4: Flakes of Wrath with 1 Psych, the button "Climb", then "Bad value for: requirements". The refusal was right; the page counted 2 Psych, since card 49 in round 1.
- **Table D** (1027207, 2 players; W IndianaScones1 Phil, Z IndianaScones0) replaced C, to the end, then the replay from each seat. All of the list's C1 is covered.
- **The replays:** the interface-lock message ten times in each. Z's first replay stopped for good at it; the second went on (`BGA_PITFALLS.md`, "Replays"). The three Risk Its showed both slides in both: C3 is closed.
- **Deviations:** `debug_stackAssetDeck` was refused for card 1 (3 given instead) and `debug_giveAssets` for 25, 26 and 27 (28 given). B3: "I missed the part about W not having a slab card and drew one in the round 1 rerack"; he put it back in the database, the deck and `resource_tracker`, before B4.

**The second playtest** (2026-12-25, list `p5-6-g2-playtest-v2.md`; results in `p5-6-g2-playtest-v2-results\`, two consoles). **Pass, with no code change.**
- **Table E** (1025217, 2 players, the desert; W IndianaScones1 The Overstoker, Z IndianaScones0 Rope Gun): card 67 a; card 49 a (W 3, Z 3); card 16 b with the die on Card and Psych (W 1, Z 4); then The Trifecta a Psych short, "Risk it", and with Guidebook "Climb", which went through (W 0, Z 4). The panels and the cubes agreed in both tabs, and each `debug_snapshot` found no differences.
- **Deviations:** `debug_stackAssetDeck` was refused for card 24 (26 given instead). For card 67 he wrote "as expected" without the numbers; W's console has them from the snapshot (W 5, Z 4).

**On every table:** no `[FA notif error]`, `[FA notif backstop]` or `[FA animation fallback]`, no D6 message, no red banner but table C's. All on front end 261224-1324.
**Not covered by a playtest** (harness only): the Free Soloist, Bold Brit, Rope Gun's ability (he was played in E, but the list didn't look at it), the three refusals (the page can't send them any more), Jolly Jammer, card 49 with the Jesus Piece, five of the six cards of (r).

**Rules check:** pp. 7, 8, 9, 11, 12 and 15 against the client: no rules finding. R-19 and R-36 to R-39 are fixed.

**The prompts:** one wrong claim, in session 2's list for table A: a Jumar used after Confirm and undone doesn't bring the ignore step back, because no token can be clicked until the icons are chosen. It comes back when Jumar was on before Confirm. A3 played both.

**Findings,** all in `TODO.md`:
- **Closed:** T8 to T11, T13, T14, T16, T27, T28 (T9 as never reproduced), N1 to N14, N16, C3, card 49's log line.
- **Open, P5.8:** N15; Crag dog's -1 in the panel (card 67); card 67 a for a climber at 0 Psych; the Jesus Piece on cards 3 b, 8 a and 12 a; card 48 b's tooltip.
- **Open, P8:** the trade's top Card in the other players' tabs; the start of a level rope. **P5.7:** one rule for animations in hidden tabs.

**Next:** P5.7 (the Climbing Card display and the Crimper; `MIGRATION_PLAN.md`, Phase P5), gate 1, in a new session with its own prompt. The next playtest with a replay counts the interface-lock message again.

## 2026-12-24 (P5.6 gate 1, climbing on the server: the Climbing service, what a Pitch costs, one climb notification, the server's checks, paying the Risk Die: done)

**Step:** P5.6 gate 1 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus a PHP harness with mutants), one session (continued from context summaries), one playtest. **Date:** 2026-12-23 and 2026-12-24. **Machine:** desktop. **Model and effort:** Opus 5.6, High. **Prompt:** [`misc/prompts/p5-6-gate-1.md`](../prompts/p5-6-gate-1.md), saved as sent, with the two later messages under it: (1) the answer to the stop below: let The Dirtbag's case through by widening a finding, keep refusing Jumar's; (2) the playtest passed, the code commits approved, R-38 and R-39 answered, what to record.

**The stop** (2026-12-23, before the review point): today's page also sends climbs that commit (f) refuses and the prompt hadn't listed. The Dirtbag with Borrowed Rack and his ability (108 of 23,628 climbs) can't send a legal climb with both, so it is let through until gate 2; Jumar with the ignore step skipped (8) stays refused, with Undo Pitch as the way around. The causes of the 8 are in `TODO.md`; the red borders explain one of them.

**The change** (11 code commits on `d9b4a56`, each staged by path from its reviewed diff and checked with `cmp`; then this `docs:` commit)
- `struct:` `eda672a` `modules/php/Rules/Climbing.php` (`$this->climbingRules`), a verbatim move; `da17ae3` the climb split into one private method per concern; `a29858f` `modules/php/Rules/ClimbCost.php` (`$this->climbCost`) and `costs` in `climbOrRest`'s args; `5b899b1` one `confirmRequirements` notification with `_private`, and its dispatch in `Game.js`.
- `fix:` `672ed99` The Trifecta's options only with The Trifecta; `af3f83a` the server refuses a climb, a Risk It or a bail the player can't make (D7); `e746793` only the Water and Psych really paid are logged and counted; `7fc56f0` one check for paying the die, one retreat (R-20); `e70aa59` a climb ends its risk; `810928d` Grand Traverse's statistic counts 4.
- `tool:` `bc46fa6` `misc/tests/climbing.php`.
- `Game.php`: 5,001 → 4,081 lines (283 → 233 KB); `Rules/Climbing.php`: 961; `Rules/ClimbCost.php`: 270; `Game.js`: 10,464, unchanged.
- **Two values that changed beyond the prompt,** both accepted: `confirmAddTokenToPitch`'s `pitch_requirements` counts both tokens when a Pitch gets its second one (nothing reads it), and Lucky Chalkbag no longer refuses some players who can pay.

**Checks** (scripts and outputs in `p5-6-g1-harness\`, work folder; the full lists in `p5-6-g1-review.md`)
- **Each commit's files,** as planned; `php -l` and `node --check` at each commit: ok.
- **Same behaviour, by running it:** 12,831 random actions on the base code, (a) and (b): writes, notifications and state changes identical; (c) differs only in the value above; (d) only in the merged notification. The check of (f) refused none of 6,729 random legal actions.
- **The page, by random clicks** in a local browser: 32,262 turns, 23,628 climbs sent, 263 refused, all of the kinds listed in `TODO.md`.
- **The harness:** 13/13 in 22 s; on the code at (d), 3/13. **Mutants,** not committed: 78 of 78 red.
- **Site counts,** code only: `registerNotification(` 61 → 60 (47 release, 13 promise); `setIgnoreNotificationCheck(` 10 → 9. `Game.php` lost exactly the seven moved methods.
- **Hidden information:** neither `costs` nor the public args say anything about a hand. **T29:** no player-id length or prefix assumption. **The production path:** nothing new depends on `dev`.
- **The other harnesses** at the end: `starting_spread.php` 12/12, `drawing.php` 27/27, `portaledge.php` 38/38, `board.php` 27/27, `technique_matching.php` all passed; `board.html` 30/30, `portaledge.html` 36/36, `drawassets.html` 15/15, `characterselection.html` 12/12, `statusbar.html` 12/12, `outsideclick.html` 16/16, `animations.html` 29/29, `notifications.html` 15/15.
- **Jonathan's design partner** reviewed the diffs and the logs.

**The playtest** (2026-12-24, list `p5-6-g1-playtest-v1.md`, its coverage table inside; results in `p5-6-g1-playtest-v1-results\`, eleven consoles, the two replays included). **Pass, with no code change.**
- **Table A** (1022036, 4 players and a spectator, the forest; A IndianaScones0, B IndianaScones3, C IndianaScones1, D IndianaScones2): The Dirtbag's, The Overstoker's, Crag Mama's and Buff Boulderer's abilities, second and third ascents, the log lines; The Trifecta's options and then another Pitch, with no Trifecta recorded.
- **Table B** (1022556, 2 players, the desert; W IndianaScones1, Z IndianaScones0; Bionic Woman and Phil): a retreat from the roll; Continue with nothing to give, then F5; Continue with something to give; the Climbing Card's roll with Lucky Chalkbag after a Risk It; a bail; three refusals from the console, each "Unexpected error: Bad value for: …" (`bail`, `requirements`, `selected_hex`) with nothing changed.
- **Table C** (1029656, 2 players; W IndianaScones1, Z IndianaScones0), to the end, then the replay from each seat. The interface-lock message seven times in each (`BGA_PITFALLS.md`, "Replays").
- **Expected everywhere and seen:** no `[FA notif error]`, no `[FA notif backstop]`, no `[FA animation fallback]`, no D6 message, no red banner but the three asked for. `[FA missing element]` only in the replays.
- **Front end:** table A ran on release 261223-1349; tables B and C and the replays on 261224-1324.
- **Deviations:** `debug_giveAssets` was refused for cards that weren't free (24 and 23 in A7, 1 in A8); others were given.
- **Also seen, not caused by this gate:** T16 again (A4); two ropes that jumped a couple of pixels on landing (A7, A8); in W's replay, a Risk It's cards without their slides (C3).
- **Not covered by a playtest** (harness only): a missing Water or Psych in the log, Rope Gun, the Free Soloist, Bold Brit, the shared objectives one by one, Grand Traverse's statistic.

**Rules check** (§5): pp. 7, 8, 9, 11, 12 and 15. R-36 to R-39 are new, all with Jonathan's answers; R-20 is fixed; R-19 is spelled out. Nothing else disagreed.

**The prompts:** every line number checked is right. "Measured" didn't list three kinds of climb that today's page sends and (e) and (f) refuse or would have refused: The Dirtbag with Borrowed Rack, the ignore step skipped with Jumar, and The Trifecta without its options (after Extra Water or Jumar). The second message's red-border trigger explains one of the eight Jumar cases, not all. For C3, W's replay console shows no interface-lock message before the missing slides, so nothing there points to a locked interface.

**Findings,** all in `TODO.md` for P5.6 gate 2 unless named: the requirement tokens that don't change "Risk it" to "Climb"; Phil's second missing Asset; Bold Brit's stuck "Climb"; The Dirtbag with the Rack; the skipped ignore step; The Trifecta without options; the click driver's page errors; C3's missing slides; Jolly Jammer (R-38). The two rope landings: P8, with the animation's rework. UX-15 is proposed (P8).

**Next:** P5.6 gate 2 (climbing's client; `DECISIONS.md`, "P5.6: …", G2-1 to G2-9), in a new session with its own prompt. `php misc/tests/climbing.php --json=<path>` writes the case file its client harness needs. Its last commit makes the server refuse the three findings. The next playtest with a replay counts the interface-lock message again and looks at a Risk It's slides (C3).

## 2026-12-23 (P5.5, the board: the Board model, one rope record, the Board component, shared summits, the bail's real route, the hidden Headwall, ropes edge to edge: done)

**Step:** P5.5 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus a PHP harness and a browser harness, both with mutants), one gate, one session (continued from context summaries), two playtests. **Date:** 2026-12-22 and 2026-12-23. **Machine:** desktop. **Model and effort:** Opus 5.6, High. **Prompt:** [`misc/prompts/p5-5.md`](../prompts/p5-5.md), saved as sent. Later messages, one line each: (1) the first playtest passed; ropes that share a place must abut and the rope animation must land where the rope lies, two more commits, (v) and (w), after his trial; the animation's rework goes to P8; (2) the second playtest passed, the two differences from the trial accepted; the docs.

**The change** (23 code commits on `e463d87`, each staged by path from its reviewed diff and checked with `cmp`; then this `docs:` commit)
- `struct:`, the server: `56ee5f5` `modules/php/Model/Board.php` (`$this->boardModel`), a verbatim move; `d813062` its `climb` and `bail`, every write of a route; `b099186` `tiles()`, which `view.php` prints; `19218f4` the post-state (`ropes`, `positions`, `climber`, `headwall`, `pitch_asset_tokens`).
- `struct:`, the client: `226918e` the two executors awaited directly, `revealHeadwall` in the promise form; `73fed8d` the board in `ClientModel`; `e0a2a4f` `components/Board.js` (`this.gameBoard`); `f8e75b7` `notifications/Board.js` (`this.boardNotifications`).
- `fix:` `44b04b8` every tab draws the ropes from the server's record; `8ed2942` the lower Ledge's ropes; `b6db620` a spot for each climber on a Pitch (T25); `4a4fee9` an occupied summit can be climbed (R-33); `7d08c19` a bail goes back along the real route (R-34), also off the board; `0728927` the face-down Headwall out of the page's data; `92d71b0` the Pitches' tooltips; `8cd041d` the route highlight (T29).
- `struct:` `88ef6ff` the board data and globals nothing reads any more.
- `tool:` `5a9c45b` `debug_setRoute`; `21277e0` the board in `faSnapshot()` and `faCheck()`; `59c2f98` `misc/tests/board.php`; `50d87a9` `misc/tests/board.html`.
- `fix:`, after the first playtest: `b9c8e82` the rope animation lands where the settled rope lies; `f7523c8` ropes that share a place lie edge to edge.
- `Game.js`: 10,814 → 10,464 editor lines (598 → 579 KB); `Utils.js`: 3,802 → 3,158 (175 → 141 KB); `Game.php`: 5,072 → 5,001; `UtilTrait.php`: 1,563 → 1,384; `Model/Board.php`: 446; `components/Board.js`: 518.

**Checks** (scripts and outputs in `p5-5-harness\`, work folder; the full lists in `p5-5-review.md` and `p5-5-review-2.md`)
- **Each commit's files,** as planned; `php -l` and `node --check` on every changed or new file at each commit: ok.
- **Reverse maps:** (a) and (h) no residual; (b) one added line, and `updateResourceTracker` stays with the caller; (g) small residuals in the climber loop, `placeClimber`, `climb`, `moveClimber` and the reveal, all declared.
- **(c):** the Pitches' HTML is byte-identical on 1,600 random boards, face down and revealed. **(i):** the server's rotation and short rope equal the old tables for every move, except the 31 forest moves the table lacked.
- **Site counts,** code only: `new Promise(async` 25 → 23; `registerNotification(` 61 → 61, release 49 → 48, promise 12 → 13; none of the removed client names left. The board's globals are written only in `Model\Board`, `Rules\Setup` and two debug functions.
- **The hidden Headwall,** by script and by reading: before the reveal, no state's args, notification, `getAllDatas` key or page HTML names a face-down Pitch.
- **Names:** every `this.game.X` in the new files resolves. **T29:** no player-id length or prefix assumption. **The production path,** by reading: `debug_setRoute` and the dev tools don't run; the rest runs for everyone.
- **The harnesses:** `board.php` 27/27, `board.html` 30/30. On the code before the fixes, 17 and 20 cases red (of 27 and the 25 there were then); before (v), both landing cases red. **Mutants,** not committed: 27 of 27 (PHP) and 36 of 36 (browser) red.
- **The ropes:** landing at most 0.03 px off, for every kind of move; neighbours 0.93 of a rope's width apart in every mix of directions; 474 screenshots over a magenta board, 380 to 2,000 px wide, ratios 1 and 3: no pixel between the outer ropes shows more than about a third of the board's colour.
- **The other harnesses** at the end: `starting_spread.php` 12/12, `drawing.php` 27/27, `portaledge.php` 38/38, `technique_matching.php` all passed; `portaledge.html` 36/36, `drawassets.html` 15/15, `characterselection.html` 12/12 (one line added to its stub), `statusbar.html` 12/12, `outsideclick.html` 16/16, `animations.html` 29/29, `notifications.html` 15/15.
- **Jonathan's design partner** checked (v) and (w): the diffs equal the working tree, and the harnesses pass there too.

**The lists:** `p5-5-playtest-v1.md` with `p5-5-coverage.md`; `p5-5-playtest-v2.md`, for (v) and (w), with `p5-5-coverage-2.md`. The routes were run on the real server code first.

**The first playtest** (2026-12-22 (table A) and 2026-12-23 (tables B and C), list v1; results in `p5-5-playtest-v1-results\`, eleven consoles, the two replays included). **Pass.** Jonathan saw that ropes landed beside their place and snapped into it (A4, A6, A8–A10), which led to (v) and (w).
- **Table A** (1020365, 4 players and a spectator; A IndianaScones2, B IndianaScones3, C IndianaScones1, D IndianaScones0): `pitch_identifier` undefined; a bail off the board, then F5; the reveal, 752 ms, no gap between frames above 50 ms, no long task; Ledge moves and 40 → 39; three climbers on hex 43, one leaving, another arriving; positions the same over each F5; `[FA check] no differences`.
- **Table B** (1027006, 2 players; W IndianaScones0, Z IndianaScones1): two bails in a row, bail–climb–bail and a bail onto Z's Pitch, each as expected in both tabs; Risk It after a bail, with F5; `[FA check] no differences`.
- **Table C** (1020206, 2 players; W IndianaScones0, Z IndianaScones1), to the end, then the replay from each seat: ropes, climbers and the reveal right, 0 Ropes and the final-round banner after W's last climb. The interface-lock message six times in each (`BGA_PITFALLS.md`, "Replays").

**The second playtest** (2026-12-23, list v2; results in `p5-5-playtest-v2-results\`, six consoles). **Pass, with no code change.**
- **Table A** (1024906, 4 players; A IndianaScones0, B IndianaScones3, C IndianaScones2, D IndianaScones1): five landings, up to four ropes on one edge with both directions mixed, at the usual and at half window width; the highlight, B's 7 ropes; positions the same over F5 (31); `[FA check] no differences`.
- **Table B** (1023216, 2 players; W IndianaScones0, Z IndianaScones1): two landings, one in a narrow window; the Trifecta's button after F5; positions the same (14).
- **Expected everywhere and seen, in both playtests:** no `[FA notif error]`, no `[FA notif backstop]`, no `[FA animation fallback]`, no D6 message, no red banner. `[FA missing element]` only in the replays (the known guards).
- **Deviations:** v1, A2: POSITIONS pasted once with the console on `top` (the one uncaught error in the consoles); `debug_snapshot` answers only the tab that calls it, so v1 was wrong to expect its lines in the other tab too. v2: `debug_giveAssets` with card 1 in A5; `debug_setRoute` once during `drawAssets` in B1, refused as it should be.
- **Not covered by a playtest:** (o)'s live path, a token added to a Pitch and then a climb of it with no reload between, is covered by the harness only (T1). Harness only, too: more than three climbers on a Pitch, five ropes in one place, a summit as the only Pitch left, a Pitch's tooltip in the log, player ids where one starts with the other, and a phone's page. The Trifecta's exposure (cards 55 and 68), moved verbatim, was checked by reading only. The other way round, the size of the highlight's glow is covered by the playtest only: R1 checks which ropes light up, not how.

**Rules check** (§5): pp. 9 and 12, cards 55 and 68, and pp. 7 and 11 for the lists' steps. R-33 and R-34 (Jonathan's answers, fixed) and R-35 (OPEN: a bail onto a Pitch another climber is on). Nothing else disagreed.

**The prompts:** every code line number checked is right; P6.2 starts at `MIGRATION_PLAN.md:1100`, not `:1099`. The first prompt didn't list the bail off the board that threw (fixed in (m)). Its check that only `Model\Board`, `Rules\Setup` and `debug_endGameSoon` write the board's globals leaves out `debug_setRoute`, which sets `headwall_revealed`, as its commit (r) asks.

**Findings,** all in `TODO.md`: climbers drawn in front of The Portaledge (P8); the rope animation's rework (P8); R-35 (P8's planning); `onSelectPitch`'s leftover check for another climber (P5.6). Closed there: the stilted reveal, not reproduced.

**Next:** P5.6 (climbing: requirements, risk it, bail, character abilities; `MIGRATION_PLAN.md`, Phase P5), in a new session with its own prompt. `Model\Board::climbablePitches` is ready for D7's check of the chosen Pitch. The next playtest with a replay counts the interface-lock message again.

## 2026-12-22 (P5.4 gate 2, the Portaledge's client: the component, its notification class, the JS state classes Resting and SelectPortaledge, and the client fixes: done; P5.4 done)

**Step:** P5.4 gate 2 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus a browser harness with mutants), one session (continued from context summaries). **Date:** 2026-12-22. **Machine:** desktop. **Model and effort:** Opus 5.6, High. **Prompt:** [`misc/prompts/p5-4-gate-2.md`](../prompts/p5-4-gate-2.md), saved as sent. Later messages, one line each: (1) his review, before the playtest: a regression to fix (n5), the backstop at 30 s (n6, one more file in the gate), two surviving mutants to cover, list v2; (2) the results: pass, what to record, both ownerless findings to P5.8, and file sizes only in future lists.

**The change** (22 code commits on `c01dc5d`, each staged by path from its reviewed diff and checked with `cmp`; then this `docs:` commit)
- `8eee433` `struct:` the draws, the trade and cards 15 b and 24 b awaited directly; four types in the promise form.
- `ccf6c5f` `struct:` `components/Portaledge.js` (`this.portaledge`); `Utils`' three draws go. `23241ba` `struct:` `notifications/Portaledge.js` (`this.portaledgeNotifications`); each recipient's `hand_assets` from the payload.
- `4cf56fe` `struct:` the stack counts in `ClientModel`; `renderStacks()`.
- `31fb5d6` `struct:` `states/Resting.js`; `b566eb1` `struct:` `states/SelectPortaledge.js`; the two states' cases leave `Game.js`.
- `fix:` `329fe8f` one open and one close (T21's Portaledge half, `portaledge_open`, a second window's picks); `755cb6d` the refill's size, place, number and moment (T19); `afa6b6f` card 49 in order (T20); `0869842` the duplicate card in the display; `f018119` a hidden tab's Water and Psych; `492eb83` cards 66 a and 29 b discarded after the last draw; `b965243` the trade in the trader's replay.
- `fix:` `61c9804` hand counts after cards 15 b and 24 b; `45667d0` tooltips; `1795d34` `gamedatas.asset_discard_top_card`; `e711891` the resting numbers in dark mode (T6); `e6380e3` Undo Token clears the Asset deck's pick; `cba7729` the backstop at 30 s; `8b07054` `player_resources` out of `confirmAssets`' public args.
- `tool:` `76ca2c3` the stack counts in `faSnapshot()` and `faCheck()`; `c1b37d1` `misc/tests/portaledge.html`.
- `Game.js`: 11,735 → 10,814 editor lines (650 → 598 KB); `Utils.js`: 4,238 → 3,802 (195 → 175 KB); `components/Portaledge.js`: 870.

**Checks** (scripts and outputs in `p5-4-g2-harness\`, work folder)
- **Each commit's files,** as planned; `node --check` on a `.mjs` copy of every changed or new JS file at each commit, and `php -l` on `Drawing.php`: ok.
- **Reverse maps** (`revmap.txt`; normalized), residuals, all declared: (b) `showHide` −8 +3, `onSelect` −6 +1, `onRestWaterPsych` 0, `onConfirm` −8 +1, `draw` −10 +4, `drawOpponent` −1 +1, `refill` 0 (the shared helpers and the new names); (c) the four dispatches −2 +2 each, `automaticPortaledge`'s bodies −1 +6 and −1 +9 (`parseClimbingEffect`'s case inlined), two private bodies +1 (`hand_assets`), the others 0; (e) enter −2 +4, leave −6 +4; (f) enter −5 +12, leave −6 +3.
- **Site counts,** code only, base → end: none of the moved methods, fields or cases left in `Game.js` and `Utils.js`, except four uses of `portaledge_num`, on the component's field, in the trade and Bomber Anchor code; `new Promise(async` in the moved code 6 → 0; `registerNotification(` 61 → 61, promise 8 → 12, release 53 → 49; `setIgnoreNotificationCheck(` 10 → 10; `gamedatas.portaledge_counts` written only by `ClientModel`.
- **Names:** every `this.game.X` in the new files resolves. **T29:** no player-id length assumption. **The production path,** by reading: nothing new runs outside the moved flows.
- **The harness** (headless Edge): `PASS 36/36` (32.3 s). At (f), before the fixes: 26 of 36 red; passing there: R1–R4, S1–S3, U1, C1, C2.
- **Mutants,** not committed: 36 of 36 red (`mutants-out.txt`, with each one's case). One survived a first run (the last card compared per type; H2 made stronger), and two of Jonathan's did (C2 and C3 added).
- **The other harnesses** at the end: `drawassets.html` 15/15, `characterselection.html` 12/12, `notifications.html` 15/15, `animations.html` 29/29, `statusbar.html` 12/12, `outsideclick.html` 16/16; `drawing.php` 27/27, `portaledge.php` 38/38, `starting_spread.php` 12/12, `technique_matching.php` all passed.
- **The longest notifications,** at real speed in the harness's page: decision 9 in `DECISIONS.md`.

**The lists:** `p5-4-g2-playtest-v1.md` (not played) and `p5-4-g2-playtest-v2.md`, with the coverage table `p5-4-g2-coverage.md`.

**The playtest** (2026-12-22, list v2; results in `p5-4-g2-playtest-v2-results\`: `p5-4-g2-playtest-v2-results.txt` and eleven consoles, the two replays included). **Pass, with no code change.**
- **Table A** (1021235, 4 players and a spectator; A IndianaScones2, B IndianaScones0, C IndianaScones3, D IndianaScones1). Card 49 a twice, each refill after the draw that caused it (A3 in the climber's tab, A4 in the other player's). Card 66 a's Climbing Card discarded after the last draw (A5). Card 15 b: each of the three hand counts up by one (A6). The hidden Portaledge and the refill in the second type (A8). Dark mode and tooltips (A9). Simul Climb, + and Undo Token in `resting`: `'asset asset_deck_back'`, 0/5; the tab hidden in mid-draw kept no card in the display (A10), nor did the next deck draw (A11). `[FA check] no differences` in B's and C's tabs. The longest visible calls, D's tab: `shareEffect` 12.8 s, `confirmPortaledge` 9.3 s.
- **Table B** (1022445, 2 players; W IndianaScones1, Z IndianaScones0): all as expected; B6, W's Water and Psych 6/5 in both tabs.
- **Table C** (1026545, 2 players; W IndianaScones1, Z IndianaScones0), played to the end, then the replay from each seat to `gameEnd`. The traded cards leave the trader's hand in both, without a discard animation, as declared (C4). The interface-lock message eight times in each, at the same points (`BGA_PITFALLS.md`, "Replays"). Seen again: the trade's discard snap (C3), owner P5.6.
- **Expected everywhere and seen:** no `[FA notif error]`, no `[FA animation fallback]`, no backstop, no D6 message, no red banner. The replays' `[FA missing element]` lines are the known ones (a replay never clicks), in handlers this gate didn't change.
- **Deviations and gaps:** in B6 the first `setTimeout` ran in the top frame by mistake and clicked nothing (the only red errors); repeated in the game frame, it passed. The `faDurations()` lines of B6 and C3 weren't saved; no rerun. Table A seemed to show no clocks although it was created as real-time.
- **Coverage:** every prompt item mapped to a step and passed. Shown by the harness only: Bomber Anchor's own replay (it didn't come up in Table C), an empty stack's controls in a trade, a stack already empty, fewer than seven cards in a refill, leaving `selectPortaledge` during the retract, (n3), and (n5) outside `resting`.

**Rules check** (§5): pp. 5, 7, 8, 9 and 11: no rules finding.

**Findings,** all in `TODO.md`: a click outside The Portaledge, or on its x, during a draw (Jonathan's and Garrett's to decide); a quit during a rest, a stack emptied twice in one draw, and two about cards 15 b and 24 b, owner P5.8. Still open from before: the cards from The Portaledge to a player panel fly behind it (seen again in A8; P8).

**Next:** P5.5 (the board: `MIGRATION_PLAN.md`, Phase P5), in a new session with its own prompt. The next playtest with a replay counts the interface-lock message again.

## 2026-12-21 (P5.4 gate 1, the Portaledge service, the stack counts, four merged notifications, the refill, the token trackers and D7: done)

**Step:** P5.4 gate 1 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus a PHP harness with mutants, decision 13), one session (continued from context summaries). **Date:** 2026-12-21. **Machine:** desktop. **Model and effort:** Opus 5.6, High. **Prompt:** [`misc/prompts/p5-4-gate-1.md`](../prompts/p5-4-gate-1.md), saved as sent. Later messages, one line each: (1) at a stop before any code, two answers: fix Undo Trade's leftover pick in this gate, in its own commit before (c5), and clear the refill record in `stNextClimb` too; (2) with the results: two more fixes for G2-4 and a replay in gate 2's playtest, the filings below, and the check of the other ways out of a Portaledge pick.

**The change** (eleven code commits on `0ee551c`, each staged by path from its reviewed diff and checked with `cmp`; then this `docs:` commit)
- `bccb935` `struct:` `modules/php/Rules/Portaledge.php`, built last in `Game`'s constructor as `public Rules\Portaledge $portaledgeRules`: the draw, the trade, the rest, the player's Portaledge draw and its body, the two states' args, the all-players rotation. The States 20, 24, 26 and 33 and the seven draw calls follow. No `strict_types` (`DECISIONS.md`).
- `a7a0989` `struct:` `Model\Cards::portaledgeCounts()`; `getAllDatas` sends `portaledge_counts` and derives `empty_portaledge` from it.
- `9bdce47` `struct:` `confirmPortaledge`, `automaticPortaledge`, `confirmTrade` and `shareEffect`, each one notification with `_private`, in place of eight, with post-state; `Game.js`: one registration and one dispatch each.
- `fix:` `d82b28c` the refill (R-5): the last card is dealt first, the new cards are shuffled, fewer than seven left works; `72e17e6` the leftover refill record; `af34427` the other players' Summit Beta tokens (cards 15 b, 24 b and 49 a); `df826e2` card 57 option a; `12e73fe` Undo Trade forgets the picked stack; `62b7ffa` D7 for the trade and the Portaledge draws.
- `tool:` `55de429` `debug_thinPortaledge(type, left)`; `824a4ba` `misc/tests/portaledge.php`.
- `Game.php`: 5,387 → 5,072 editor lines (300 → 286 KB); `UtilTrait.php`: 1,602 → 1,563; `Game.js`: 11,718 → 11,735; `Rules/Portaledge.php`: 531.

**Checks** (scripts and outputs in `p5-4-g1-harness\`, work folder)
- **Each commit's files,** as planned; `php -l` on every changed or new PHP file at every commit; `node --check` on a `.mjs` copy of `Game.js`: ok. At the end `technique_matching.php`: all checks passed; `starting_spread.php` 12/12; `drawing.php` 27/27.
- **The reverse map** (a1; §2.1): 422 lines, one residual change, `takeFromPortaledge` `private` → `public` (decision 2).
- **Method sets** (tokenizer): `Game.php` 57 → 49, losing exactly the eight moved methods; `UtilTrait.php` 62 → 62, losing `drawFromPortaledge`, gaining `debug_thinPortaledge`. All 318 `$this->game->X()` calls in `Rules/`, `Model/` and `States/` reach public methods, and all 163 property reads public properties. No caller uses a moved method's old name.
- **Counts,** code only: `registerNotification(` 65 → 61, `setIgnoreNotificationCheck(` 14 → 10; none of the eight old type names left, server or client.
- **Decision 5's key lists** (`keys.txt`): every key each body reads, `parseClimbingEffect`'s included, is in its args with today's value; (b) adds keys, and loses and changes none. Two exceptions, both fixed later in the gate: `shareEffect`'s opponent copy ((c3)) and card 57's two copies ((c4)).
- **Hidden information:** the 38 trackers in private payloads are each the recipient's own after (c3). Two public leaks found, filed below.
- **T29:** no player-id length assumption in the new code. **The production path,** by reading: nothing new runs outside the moved flows, their payloads and `getAllDatas`, apart from `stNextClimb`'s clear.
- **The harness** at the end: `PASS 38/38`. On the code at (b), before the fixes: 11/38, every fix's case red.
- **Mutants,** not committed: 29 of 29 red (`mutants.txt`), with the case that catches each: the refill before the deal (P2), no shuffle (P2, P3), the first seven by id (P2, P3), the loop fixed at seven (P4), no refill of an empty stack (P4), the record not cleared after a trade, a rest or `stNextClimb` (P7), each check of decision 11 dropped in turn (P6), the traded cards not counted and Phil's maximum (P5), the check moved into `takeFromPortaledge` (P9), a drawn card's id in the public args (P8). Two survived a first run, and P3 and P7 were made stronger.
- **Jonathan's design review:** rebuilt the eleven diffs on `0ee551c`, matched the nine deployed files byte for byte, re-ran the reverse map and the harnesses, and killed six more mutants.

**The list:** `p5-4-g1-playtest-v1.md`, with the coverage table `p5-4-g1-coverage.md` written first.

**The playtest** (2026-12-21; results in `p5-4-g1-playtest-v1-results\`: `p5-4-g1-playtest-v1-results.txt` and ten consoles, the two replays included). **Pass, with no code change.**
- **Table A** (1022884, 3 players and a spectator; A IndianaScones0, B IndianaScones1, C IndianaScones2). The rest's logs: cards named in the rester's tab, counts in the others. Card 66 a (A3): drawn in the order C, B, A. Card 49 a (A4): each of the two saw their own card named, the third player and the spectator none; the chosen player then climbed without F5. The token card (A6): C's tracker `{"1":"80"}` before and after.
- **Table B** (1021194, 2 players; W IndianaScones1, Z IndianaScones0). The trade that empties a stack and a later draw with no second refill; the refill during a rest; card 57 a in the other tab, one refill and no pause (B5); card 46 b; Bomber Anchor. **D7's messages:** "Unexpected error: Bad value for: traded_resources" (B2) and "Unexpected error: Bad value for: portaledge_to_draw" (B9), nothing changed, and the normal action then worked. Undo Trade (B7, B8): the later rest gave exactly 1 Gear and 3 Face.
- **Table C** (1029194, 2 players; W IndianaScones0, Z IndianaScones1), played to the end, then the replay from each seat to `gameEnd`: W's rest and trade lines name the cards in W's own replay, and only their types in Z's. Both replays logged the framework's interface-lock message five times (`BGA_PITFALLS.md`, "Replays").
- **Expected everywhere and seen:** no `[FA notif error]`, no backstop, no D6 message, no red banner. The only errors in the consoles are the two refusals'. `[FA animation fallback]`: none, apart from the trade's known three in W's replay.
- **Deviation** (Jonathan's, passed): in B7, after the first Undo Trade, W pressed Trade again with the same three cards and added 1 to the Crack stack; the counter read 1/1 and Confirm was enabled; then Undo Trade again. It shows (u)'s second half.
- **Coverage:** every prompt item mapped to a step and passed. Shown by the harness only: the last card dealt before the refill, the shuffle, fewer than seven cards left, and `stNextClimb`'s clear.

**The other ways out of a Portaledge pick** (asked by Jonathan; by reading): none leaves the `draw` and number classes behind within one window (`DECISIONS.md`, decision 11). One path is left, with a second window of the same player (`TODO.md`).

**Wrong in the prompt** (Jonathan's slips): decision 5 names one exception to "every key is present"; there are two (card 57's copies). In the results message, the list of earlier replays with the lock message lacked P1.3's trial 1 and P2.6–P2.7's.

**Rules check** (§5): pp. 7, 8 and 11 against the service: no rules finding. Decisions 6 and 7 are recorded as answers (R-5; R-32, new).

**Findings,** all in `TODO.md` unless named: `confirmAssets`' public `player_resources`, and the early discard of cards 66 a and 29 b, owner P5.4 gate 2; card 49's drawn card in the public `climbing_card_info`, card 49 with the Jesus Piece, and an automatic gain with no card left, owner P5.8; the discard pile's shown top card after a refill, no step. UX-13 and UX-14 in `UX_CHANGES.md`, both proposed, for P8.

**Next:** P5.4 gate 2 (the Portaledge's client; G2-1 to G2-6 in `DECISIONS.md`, "P5.4: …"), in a new session with its own prompt. Its playtest includes a finished game's replay from each seat.

## 2026-12-21 (P5.3 gate 2, the client model, the Spread and Hand components, the JS state class DrawAssets, T5 and the draw's client fixes: done; P5.3 done)

**Step:** P5.3 gate 2 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus a browser harness with mutants, G2-1), one session (continued from a context summary). **Dates:** 2026-12-16 to 2026-12-21. **Machine:** desktop. **Model and effort:** Opus 5.5, High, for the code, the checks and the list; the docs and the commits, after the results, by Opus 5.6, High. **Prompt:** [`misc/prompts/p5-3-gate-2.md`](../prompts/p5-3-gate-2.md), saved as sent. Later messages, one line each: (1) the probes' results, with his decisions: commits (k1), the refill's landing, and (k2), T5 (two more files in the gate), and the playtest's additions; (2) the results: the gate passes; Table A in turn-based mode accepted; two findings for `TODO.md`. Jonathan's decisions are in `DECISIONS.md`, "P5.3 gate 2: …".

**The change** (fourteen code commits on `441a217`, each staged by path from its reviewed diff and checked with `cmp`; then this `docs:` commit)
- `f62bfe2` `struct:` §4.3.1's P5.3 row: the five `new Promise(async …)` sites of the draw awaited directly; `confirmAssets` in the promise form (effect E).
- `3ddb890` `struct:` `components/Spread.js` (`this.spread`): setup's Spread block, `deckReshuffle` (out of `Utils.js`). `b49647b` `struct:` `components/Hand.js` (`this.hand`): setup's hand block, `resizeHand`'s body.
- `eedf3f5` `struct:` `notifications/Drawing.js` (`this.drawingNotifications`): the draw's three handler bodies; `Spread.refill` for the two refill copies.
- `468b70c` `struct:` `model/ClientModel.js` (`this.model`): the Spread and the hand counts; the drawer's `hand_assets` from the post-state.
- `bab6a6d` `struct:` `states/DrawAssets.js`: the three `drawAssets` cases, `onSelectAsset`, `onConfirmAssets`; its leave removes what its enter placed; the dead `checkAction('drawAsset', true)` block goes.
- `fix:` `4191faa` deselecting in a Spread-only draw; `b1bffe1` the reshuffle with an empty pile on the page; `f46a81f` the discard pile after a draw (`confirmAssets` carries `asset_discard`); `597595d` Simul Climb after a deck selection; `a36380e` the refill's landing; `46d4032` T5.
- `tool:` `53a528d` the model in `faSnapshot()` and `faCheck()`; `c714d21` `misc/tests/drawassets.html`.
- `Game.js`: 12,693 → 11,718 editor lines (705 → 650 KB); `Utils.js`: 4,549 → 4,238 (208 → 195 KB).

**The probes** (before any code change; the build of `441a217`; 2026-12-16, table 1020881, 4 players, the forest board; `p5-3-g2-probes-results\`). The refill's cards landed 3.7 px left of their slots in D's tab and 2.3 px in C's; with `--dy`'s sign flipped, 0.0 and 0.7 px. T5: the hand's slots have the same z-indexes before and after F5; the board's chain goes through `#character_12 [z 1]` only before it. Deviations (Jonathan's): the T5 probe in C's tab skipped (an empty hand); C, B and A drew and D climbed before the last probe ("Helmet slid behind Pinch"). Causes and decisions: `DECISIONS.md`.

**Checks** (scripts and outputs in `p5-3-g2-harness\`, work folder)
- **Each commit's files,** as listed; `node --check` on a `.mjs` copy of every changed or new JS file at each commit: ok. At (i): `php -l` ok; `drawing.php` `PASS 27/27`; `technique_matching.php`: all checks passed.
- **Reverse maps** (`p5-3-g2-revmaps.txt`; whitespace-normalised), residuals: (b) `Game.js` −3 +6 (the import, the constructor line, the call with the `asset_discard` line after it, the two callers), `Utils.js` 0; (c) `Game.js` +3, `Utils.js` +1 (the delegation); (d) `Game.js` −5 +5, `refill` +1 (its comment); (f) the enter +2 comments, the leave +6 (design rule 2), `onSelectAsset` and `onConfirmAssets` 0, `Game.js` −9 +2 (the import, the registration; `cards_to_draw = 0` and the dead block out).
- **The two refill copies** (`p5-3-g2-refill-diff.txt`) differed only by the drawer's repeated `gamedatas.spread` write, one comment and `(card)` for `card`.
- **Site counts,** code only, base → end: in `Game.js`, `notif_confirmAssets`, `notif_confirmOpponentAssets`, `notif_confirmYourAssets` 2 → 0 each, `onSelectAsset` 3 → 0, `onConfirmAssets` 2 → 0, `cards_to_draw` 10 → 0, `checkAction('drawAsset'` 1 → 0, `case 'drawAssets'` 3 → 0; `new Promise(async` in the moved code 5 → 0 (`Game.js` 24 → 20, `Utils.js` 14 → 13); `deckReshuffle` in `Utils.js` 1 → 0; `registerNotification(` 65 → 65, promise 7 → 8, release 58 → 57; `setIgnoreNotificationCheck(` 14 → 14; `resizeHand(` call sites 47 → 47. `gamedatas.spread` and `gamedatas.hand_count` are written only by `ClientModel`'s setters, `#hand_num_<id>` only by `Utils.handCount`.
- **Names:** every `this.game.X`, `this.game.utils.X` and `this.bga.X` in the new files resolves; the same undeclared names in `Game.js` and `Utils.js` at base and end, none in the new files beyond the known globals. **T29:** no player-id length assumption (the `slice(-3)` reads of card ids moved unchanged). **The production path** (`dev` false): the five modules' evaluation, their constructors, `model.load`, and the class's registration, enter and leave.
- **The harness** (headless Edge): `drawassets.html` `PASS 15/15` (1.0 s) at the end. At (f), before the fixes: `FAIL 6/15: D7, D9, D10, D11, D12, D15`; then (g) `FAIL 5/15`, (h) `4/15`, (i) `2/15`, (j) `1/15`, (k1) `PASS`. At (f): D7 `Cannot read properties of null (reading 'style')`; D10 the pile `["130","104"]`; D11 `Cannot read properties of null (reading 'id')`; D12 `Cannot set properties of null (setting 'innerHTML')`; D15 the forest slots −4.5 px.
- **Mutants,** not committed, each red: the leave keeps the +/− buttons and `#draw_num` (D5, D13), or only the rest of design rule 2's part (D5, D13); `addEventListener` (D1, D3, D5, D6, D7, D13); Confirm twice (the same six); the model's Spread not written by the other players' handler (D9, D10) or by the drawer's (D4, D10); `hand_assets` not replaced (D4); (g) removed (D7); (h) (D11); (i)'s loop (D10), top card (D9, D10), copy (D10); (j) (D12); the old refill formula (D15, on the forest board only: 0.9 px on the desert board, within the 1 px).
- `characterselection.html` `PASS 12/12` at (k2), with C4 and C12 checking the card's z-index; before (k2) `FAIL 2/12: C4, C12`; P5.2's five mutants still red, plus the Confirm's clear removed (C12) and the Cancel's (C4). `animations.html` 29/29, `notifications.html` 15/15, `statusbar.html` 12/12, `outsideclick.html` 16/16, at base and end.

**The lists:** `p5-3-g2-probes.md`; `p5-3-g2-playtest-v1.md`, with the coverage table `p5-3-g2-coverage.md`.

**The playtest** (2026-12-21; results in `p5-3-g2-playtest-v1-results\`: `p5-3-g2-playtest-v1-results.txt` (170 lines) and seven consoles, `A-IndianaScones0` to `3` and `A-spectator` (284, 390, 525, 540, 181 lines), `B-IndianaScones0` and `1` (195, 351)). **Pass.**
- **Table A** (1026474, 4 players and a spectator, forest, turn-based; A IndianaScones0, B IndianaScones1, C IndianaScones2, D IndianaScones3). A2, A3, A5: every draw as expected in the watched tab (D's, S's, D's); the refill with no snap. **The refill probe:** D's tab 0.0 px in every slot with the new formula (3.7 px left with the old); C's 1.3 px from the left edge, 0.6 px centre to centre, because C was the active drawer and the selectable cards are scaled (97.5 px wide against 96.1): the scaling, not the landing. **A4** (T Face, m 2, `debug_stackAssetDeck 1,2,3,4,15,16,17,18,22`): three passes in B's tab; Gaston (18, the 8th) on top in every tab, A's and D's hidden ones included; A's `debug_snapshot`: "[FA check] no differences". **T5:** D's chain in A2, not reloaded since the choice, is `#bold_brit_gear_1 [z 3] < root`, the same as after F5 (A8); in A6 D paid the cards in positions 1 and 3 of 5, and both passed in front of the cards still in the hand. A7: nothing out of the ordinary.
- **Table B** (1025674, 2 players, desert; W IndianaScones0, Z IndianaScones1; P Rebuffat's Arete). B2: the clean draw after both `actDebugReenter` calls and after F5 with a selection open. B3: the clean draw after Undo Token (decision 9's flow); Simul Climb after a deck card: 1, 2, 1, 2, then its draw, then the clean draw; the reshuffle in W's tab, the pile empty after it. B4: the Rerack token's box empty, as the pile. B5 (card 57, option b): select, deselect, reselect; Undo Climbing Card; the Spread draw. **The refill probe** (B4 W, B5 Z): 0.0 px with both formulas, as expected on this board; no snap in B3, B4 and B5.
- **Expected everywhere and seen:** no error, no `[FA notif error]`, no backstop, no D6 message, no red banner; `[FA hideable]` under `#portaledge` and `#climbing_slot` only.
- **Deviations** (Jonathan's): Table A ran in turn-based mode, not real time; every animation asked about played as expected, so it isn't rerun. A1: nobody chose the Cool-Headed Crimper (the known spectator freeze). A6's fallback wasn't needed. In B5 Z needed only `debug_giveAssets … 30`.
- **Coverage** (`p5-3-g2-coverage.md`): every prompt item mapped to a step and passed. Shown by the harness only: the reshuffle with an empty pile on the page (D11), and the Rerack box's copy after a 4 of a kind (D10).

**Wrong in the prompt** (Jonathan's slips): 48 `resizeHand` call sites; there are 47 (the count included a comment). **Corrected by the gate:** G2-5's reasoning (decision 9), and both the prompt's and this session's reading that setup's hand slots have no z-index.

**Rules check** (§5): done in gate 1 (pp. 5 and 11). This gate changes no rules logic; its one server change is a payload key.

**Findings,** all in `TODO.md`: the replacement cards after a 4 of a kind have no tooltip until F5 (seen, A4; base code), no step; four handlers of P5.4's and P5.8's code write `this.asset_discard_top_card`, so `gamedatas.asset_discard_top_card` goes stale (by reading), no step; `actConfirmRerack` doesn't check its input, owner P5.9. B5's title ("1 Asset cards from the deck and The Spread") is UX-7 and UX-8, already filed. Nothing new about the framework (`BGA_PITFALLS.md` unchanged); §3.2's client layout stands as built.

**Next:** P5.4 (the Portaledge: `MIGRATION_PLAN.md`, Phase P5); its gates are decided at its start.

## 2026-12-16 (P5.3 gate 1, the Drawing service, the Cards model, the merged draw notification, the discard pile, B8 and D7: done)

**Step:** P5.3 gate 1 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus a PHP harness with mutants, decision 9), one session (continued from context summaries). **Dates:** 2026-12-15 to 2026-12-16. **Machine:** desktop. **Model and effort:** Opus 5.5, High. **Prompt:** [`misc/prompts/p5-3-gate-1.md`](../prompts/p5-3-gate-1.md), saved as sent. Later messages, one line each: (1) at the review point, two answers: decision 8's `spread_draw` check only without Simul Climb (card 57's case); F13 on a fresh Table C, `debug_thinAssetDeck` with `reload: true` and an F5 in the other tab before the reshuffling draw, and `deckReshuffle`'s empty-discard read filed for gate 2; (2) the results, with his review: the gate passes; A1 and A6 skipped (his miss, in approving the list); owners for the new findings; UX-12; fact (p)'s playtest half. Jonathan's decisions are in `DECISIONS.md`, "P5.3: …".

**The change** (eight code commits on `4232d16`, each staged by path from its reviewed diff and checked with `cmp`; then this `docs:` commit)
- `a1c7752` `struct:` `modules/php/Rules/Drawing.php`, built last in `Game`'s constructor as `public Rules\Drawing $drawingRules`: `actConfirmAssets`' body as `confirmAssets`, `stNextDraw` as `nextDraw`, `UtilTrait::nextRound` as `finishDrawing`, `stNextRound` as `nextRound`; the trait's `actConfirmAssets`, `NextDraw` and `NextRound` call it. No `strict_types` (`DECISIONS.md`).
- `981dd6c` `struct:` `modules/php/Model/Cards.php` (strict), `public Model\Cards $cardsModel`, built after `playersModel`: `spread()`, `discard()`, `checkSpread()`; `misc/tests/starting_spread.php`'s fake `Game` answers `cardsModel`.
- `4029ab0` `struct:` one `confirmAssets` notification with `_private` and `_merge_private` in place of `confirmOpponentAssets` and `confirmYourAssets`, plus the post-state `asset_discard_top_card` (both) and `hand_assets` (the drawer's); `Game.js`: one registration and the `notif_confirmAssets` dispatch.
- `1b521e7` `fix:` B1's last write: the payloads and `drawFromPortaledge` read the discard pile, not the `asset_discard` copy; `updateAssetDiscard` goes. `5d9b4ec` `fix:` B8: Simul Climb no longer runs the Rerack bookkeeping. `483c938` `fix:` D7: the draw's input is checked (decision 8 as amended).
- `8a478d3` `tool:` `debug_thinAssetDeck`, which reloads. `2db7a4b` `tool:` `misc/tests/drawing.php`.
- `Game.php`: 5,790 → 5,387 editor lines (315 → 300 KB); `UtilTrait.php`: 1,624 → 1,602; `Game.js`: 12,688 → 12,693.

**Checks** (scripts and outputs in `p5-3-g1-harness\`, work folder)
- **Each commit's files,** as planned, `Setup.php` only its two `checkSpread` lines; `php -l` on every changed or new PHP file at every commit; at the end `technique_matching.php`: all checks passed; `starting_spread.php`: `PASS 12/12`.
- **Reverse maps** (§2.1, whitespace-normalised, `$this->game->` mapped back, the renames): (a1) 404 lines, residual 0 (`confirmAssets` 207, `nextDraw` 158, `finishDrawing` 15, `nextRound` 24); (a2) `checkSpread` 13 lines, residual 0. **SQL:** the model's three queries (`spread()` for `getAllDatas` and `$new_spread`, `discard()` with `true`) are the same as `getAllDatas`' and `confirmAssets`' at `4232d16`.
- **Method sets** (tokenizer): `Game.php` 60 → 57, losing `actConfirmAssets`, `stNextDraw`, `stNextRound`; `UtilTrait.php` 64 → 62, losing `nextRound`, `checkSpread`, `updateAssetDiscard`, gaining `debug_thinAssetDeck`. `Drawing`: `__construct`, `confirmAssets`, `nextDraw`, `finishDrawing`, `nextRound`; `Cards`: `__construct`, `spread`, `discard`, `checkSpread`. No clash with `_ide_helper.php`. Every `$this->game->` call in `Rules/`, `Model/`, `States/` and `States/Traits/` (258 calls, 117 property reads, 33 files) resolves to a public method or property. No caller of a moved or removed method is left (PHP and `misc/tests/`).
- **Counts,** code only, `4232d16` → end: reads of the `asset_discard` global 20 → 0 (plus 1 inside `updateAssetDiscard`), writes 1 → 0 (plus 1), `updateAssetDiscard` 11 → 0; all 19 payload keys `cardsModel->discard()`. `Game.js`: `registerNotification(` 66 → 65, `setIgnoreNotificationCheck(` 15 → 14; `node --check` on a `.mjs` copy at (b): ok.
- **Decision 5's key lists:** `notif_confirmOpponentAssets` reads 11 `notif.args` keys, all in the public args (18 → 19 keys, `asset_discard_top_card` added); `notif_confirmYourAssets` reads 15, all in the private args (23 → 25, `hand_assets` and `asset_discard_top_card` added); none lost or changed.
- **Types:** `Cards.php` passes its callees' declared types. `Drawing.php` passes strings, as before, to `pickCardForLocation` (the slot), `insertCardOnExtremePosition` (card ids from the database), `playerStats->inc`, `giveExtraTime` and `changeActivePlayer` (player ids).
- **T29:** no player-id length assumption in `Drawing.php` or `Cards.php`. **The production path,** by reading: nothing new runs outside the draw, states 11 and 12, the payloads that read the discard pile, `drawFromPortaledge` and `getAllDatas`, apart from the delegations.
- **The harness** at the end: `PASS 27/27 cases` (H1 ×7, H2 ×12, H3, H4 ×2, H5, H6 ×4). On the code at (b), before the fixes: `FAIL 11/27` (every D7, B8 and H5 case and both `debug_thinAssetDeck` cases red; H1, H4 and H6's discard checks green).
- **Mutants,** each a copy of the end, not committed: M1 (the state check dropped) 26/27, "a draw outside drawAssets" accepted; M2 (the count) 24/27, the three wrong-count cases accepted; M3 (card 57's check) 26/27, "a deck card in a spread_draw" accepted; M4 (repeats) 26/27, "a Spread id repeated" throws `Undefined array key`; M5 (on the Spread) 25/27, both "not on the Spread" cases throw; M6 (the slot count) 25/27, "a slot missing" throws, "a slot too many" accepted; M7 (the slot value) 26/27, "a slot not the card's" accepted; M8 (the token) 26/27, "Simul Climb without the token" gets past the checks and throws `Undefined array key "type"` when the token is played; M9 (both B8 guards) 26/27, H3: after Simul Climb `rerack_1 []` and `x_cards 3`, then the draw of 1 refused (`Bad value for: deck_assets`); M9a (`rerack_1`'s guard) 26/27, H3: `rerack_1 []`; M9b (`x_cards`' guard) 26/27, H3: `x_cards 3`, then the draw of 1 refused; M10 (`drawFromPortaledge` back on the copy) 26/27, H5: `B's hand unchanged: [], was ["16"]` (the hand card played onto the discard pile).

**The lists:** `p5-3-g1-playtest-v1.md`, with the coverage table `p5-3-g1-coverage.md` written first.

**The playtest** (real time; results in `p5-3-g1-playtest-v1-results\`: `p5-3-g1-playtest-v1-results.txt` (108 lines) and fourteen consoles: `A-IndianaScones0` to `4` and `A-spectator` (383, 472, 432, 447, 419, 202 lines), `B-IndianaScones0` and `1` (820, 1013), `C-IndianaScones0` and `1` (65, 454), `C2-IndianaScones0` and `1` (637, 935), `C2-replay-IndianaScones0` and `1` (1405, 881)). **Pass.**
- **Table A** (1026971, 5 players and a spectator, forest; A IndianaScones2, B IndianaScones4, C IndianaScones1, D IndianaScones3, E IndianaScones0). A2: E's line in E's log "IndianaScones0 takes Sloper and Chalk Bag from the Spread and Flag, Stemming, and Harness from the deck", in D's and S's "… and 3 Asset/s from the deck"; after A4's F5, E's log still named the three cards and S's gave a count. A3 (S in front): as expected, but for the known forest refill landing. A4 (T Slab, m 2): `debug_stackAssetDeck 1,3,4,5,8,9,10,11,23`, after one call refused for copies and one accepted with the wrong count; three passes in C's tab, Edge (11, the 8th) on top, no 4 of a kind left; after F5, Edge on top in B's, C's, D's, E's and S's tabs. A's tab, not reloaded and hidden during C's draw, didn't show Edge on top: the new finding below, seen. A5: everyone rested; nothing out of the ordinary.
- **Table B** (1023181, 2 players, desert; W IndianaScones0, Z IndianaScones1; P1 Rebuffat's Arete, P2 Bee Sting Corner, X Dr. Rubo's Wild Ride, R Dinkus Dog). B2: Z's five cards as stacked; the desert refill lands in place. B3: Z's trade, then the failed Risk It: "Debug: the risk die is forced to 2 (riskIt)", then "IndianaScones1 rolls -2 Cards but does not have 2 cards to give. He must retreat and will draw only 1 card during the next Rerack Phase"; Z's climber back in the panel, no rope on R. **B5, B8 live:** Z's title "You must draw a total of 1 Asset cards from the deck and The Spread", 0/1, before and after Simul Climb's 3; the draw of 1 (from The Spread) accepted. **D7 live:** "Unexpected error: Bad value for: deck_assets (reference: GS1 16/12 17:51:58)" and "Unexpected error: Bad value for: spread_assets (reference: GS1 16/12 17:52:51)", W's title still 3 after each, then W's draw accepted. B6: Simul Climb in `climbOrRest`; W still asked to climb. B7 (the reshuffle): the discard top in G's tab before the draw was Mono Pocket; the animations as expected; the discard pile empty in both tabs, and after F5. B8: W offered Bail; W's climber on P2 after it. B9 (R-2): W not asked to draw. B10: both rested.
- **Table C** (1020481): abandoned after the known card 49 option a TypeError in W's tab (`Utils.js:3736`, via `Game.js:2805`, after Z's Party on the Ledge; `TODO.md`). **C2** (1023481; W IndianaScones0, Z IndianaScones1; P = Z): to the end; both replays reached `gameEnd`, each seat's own draw lines naming its deck cards and the other's a count. W's replay showed the duplicate Portaledge card in Off route (`TODO.md`); after F5 the replay restarted and the second pass was clean.
- **Expected everywhere and seen:** no `[FA notif error]`, no backstop, no D6 message, no red banner. `[FA hideable]` under `#portaledge` only (`asset_portaledge_to_counter`, `asset_portaledge_to_display`), and one `[FA animation fallback]`: `animation cancelled | element: #portaledge | class: portaledge_open | state: climbOrRest`, in D's tab at round 2's start, after the rests (`TODO.md`'s `portaledge_open` item, P5.4, seen again). The replays' `[FA missing element]` lines are the replay guards: W's replay (two passes) `notif_confirmCharacter` ×4 (`#asset_board_<id>` board created, `.character_placeholder` skipped) and `notif_confirmYourRequirements` ×4 (`.selected_pitch` skipped); Z's 2 and 3. Console errors: the two D7 refusals with the known second `Uncaught (in promise)`, and the card 49 TypeError on the abandoned table.
- **Deviations:** A1 and A6 skipped (Jonathan's message 2: A6 couldn't tell the old code from the new, because A4's F5s and C's debug reload run `getAllDatas`, which re-synced the copy in the base code; his miss, in approving the list); added at A4's F5, E's A2 line in E's and S's logs (passed); A4's stack after a refused and a miscounted call; B5's draw of 1 from The Spread, not the deck (it still exercises B8); only B4 needed `debug_giveAssets` (W, 28); Table C rerun as C2.
- **Seen, already known:** the card 49 option a TypeError (C); the trade's discard snap (B3: Toe Jam on top during the slide, Hand Jam after, whatever the selection order); the forest refill landing (A2, A3; not on the desert board, B2); the duplicate Portaledge card in a replay (C2).
- **Fact (p), live:** the drawer's tab names the deck cards, other tabs and a spectator see a count, each tab's log keeps its own version after F5, and each seat's replay shows its own (`BGA_PITFALLS.md`).
- **Coverage** (`p5-3-g1-coverage.md`): every prompt item mapped to a step and passed. Shown by the harness only: D7's other refusals (H2), the refill's `playCard` with a stale copy (H5), and, with A6 skipped, `discard()` after a Rerack token take (H6).

**Wrong in the prompt** (Jonathan's slips): `actConfirmAssets` ends at `Game.php:439` at `4232d16`, not `:441`; `stNextDraw` has 16 `nextRound()` calls, not 15; decision 8's `spread_draw` check, amended (message 1).

**Rules check** (§5): `RULES.md` p. 5 (Set Up: Player Area, step 15, the Rack Up: 5, 5, 6, 7, 8 by seat, the refill after each draw) and p. 11 (Rerack Phase: climbers draw 3; a failed climb or a passed Climbing Card draws 1; a bailed player draws nothing (R-2, seen in B9); resters take from The Portaledge; 4 of a kind on The Spread (R-6's during-play path, Q-R6 decided: the code agrees, seen in A4); the First Player Marker passed counterclockwise, `nextRound`'s `current_num − 1`) against the Drawing service. No rules finding.

**Findings:** `deckReshuffle`'s read of an empty discard pile (by reading), owner P5.3 gate 2; a tab that doesn't animate puts only the first removed card of a 4 of a kind on the discard pile (seen, A4), owner P5.3 gate 2; a zombie in `rerack_1` leaves `x_cards` at 1 (by reading), owner P5.8. All in `TODO.md`. Proposed: UX-12 (the deck's and discard piles' depth), Jonathan's and Garrett's, P8.

**Next:** P5.3 gate 2 (G2-1 to G2-7): §4.3.1's P5.3 row; `ClientModel`; the `Spread` and `Hand` components and `DrawingNotifications`; the JS state class `DrawAssets` with its harness; T5 and the forest refill measured; the two filed client findings.

## 2026-12-15 (P5.2 gate 2, the Characters and PlayerPanels components, the first JS state class and the client fixes: done; P5.2 done)

**Step:** P5.2 gate 2 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus a browser harness with mutants for the first JS state class, C-1), one session (continued from context summaries). **Dates:** 2026-12-15. **Machine:** desktop. **Model and effort:** Opus 5.5, High. **Prompt:** [`misc/prompts/p5-2-gate-2.md`](../prompts/p5-2-gate-2.md), saved as sent. Later messages, one line each: (1) at the review point, on the missing probe file: "Use the prompt" (superseded by 2); (2) the results, with his review: the gate passes; quote the probe, now in the work folder; flags 2–4 answered; add C12 to the harness; record A4, A8 and C-4; two `TODO.md` items and two proposed `UX_CHANGES.md` items.

**The change** (seven code commits and one `tool:` commit on `0f251fc`, each staged by path from its reviewed diff and checked with `cmp`; then this `docs:` commit)
- `c3c6463` `struct:` C-3: `notif_confirmCharacter` async, its slide awaited, registered in the promise form (§4.3.1, effect E); the `closeCharacterPopup` and `handleOutsideClick` blocks, which can never run, dropped.
- `c4d3f8b` `struct:` `modules/js/components/PlayerPanels.js` (`this.playerPanels`): the panel half of setup's player loop, the starting-player token, the `.player_table_status` move. The loop splits in two, the meeples and ropes (P5.5's) staying in `Game.js`.
- `a822968` `struct:` `modules/js/components/Characters.js` (`this.characters`): setup's character blocks and the colour loop, whose name write is `PlayerPanels.setNameColor`.
- `1a94588` `struct:` `modules/js/notifications/Characters.js` (`CharacterNotifications.confirmCharacter`) and `notifications/Players.js` (`PlayerNotifications.updatePlayerNamesAndColors`); the components' handler methods, `buildAssetBoard` among them; the registrations call the classes, both in the promise form.
- `7feba46` `struct:` `modules/js/states/CharacterSelection.js`, registered by name in `Game`'s constructor: the three `characterSelection` cases, the click with its Cancel, the Confirm (added by the class's enter through `statusBar.button`); its leave closes a selection still open (design rule 2); the typo guard goes.
- `48cd567` `fix:` the cancel finding (C-9): the click writes nothing to `gamedatas`; `CharacterNotifications.setBoardShape` writes the shape once at the Confirm, in every tab.
- `ba6a9c3` `fix:` the spectator throw (C-8): the deal animation of `notif_dealOpponentObjectives` only for a player, not a spectator.
- `e1d45e4` `tool:` `misc/tests/characterselection.html`, 12 cases (C12 added after Jonathan's review).
- `Game.js`: 13,349 → 12,689 editor lines (740 → 705 KB).

**Checks** (scripts and outputs in `p5-2-g2-harness\`, work folder)
- **Each commit's files,** as listed in the prompt; `node --check` on a `.mjs` copy of every changed or new JS file at each of (a)–(g): 16 checks, all ok.
- **Reverse maps** (by script, whitespace-normalized, every moved line against `0f251fc`): (b) residual: the import, the constructor line, a comment, the loop split (the panel half's closing brace, the board half's `for` and brace, and `const player = gamedatas.players[player_id];` looked up again, a pure read; inside `<id>_water_and_psych` the order stays rope counter, hand counter, meeple). (c) the import, the constructor line, two comments, the name-colour call; `PlayerPanels` +7 (`setNameColor`). (d) `updatePlayerNamesAndColors` 0; `confirmCharacter` −5 +13: `setNameColor`'s comment and `addAssetBoard`'s split into the build (`buildAssetBoard`) and the shape writes; `Game.js` +6 (imports, constructor lines, registrations). (e) the enter: the typo guard and a brace; the leave: +6 (the close); the click: the `buildAssetBoard` call, its parent `character_${character_num}` (the same element as `character_ele`), the closure → method; `onConfirmCharacter` 0; `Game.js` +3.
- **Site counts,** code only (comments, strings and regex literals blanked; `player_board_` with strings kept), base → end in `Game.js`: `onSelectCharacter` 2 → 0, `onConfirmCharacter` 2 → 0, `character_handlers` 4 → 0, `notif_confirmCharacter` 2 → 0, `notif_updatePlayerNamesAndColors` 2 → 0, `closeCharacterPopup` 2 → 0, `handleOutsideClick` 3 → 0, `case 'characterSelection'` 3 → 0 (by AST); `player_board_` 1 → 0, `PlayerPanels.js` 1 at the end, `Utils.js` 2 throughout (`:1144`, `:1200`); `registerNotification(` 66 → 66, release 60 / promise 6 → 59 / 7 (`confirmCharacter` release → promise).
- **Names:** every `this.game.X` in the new files resolves to a member of `Game` (`player_count`, `gamedatas`, `utils`, `playerPanels`, `statusBar`, `characters`, `outsideClick`, `character_id`); `this.bga.X`: `players`, `gameui`, `actions`; the registered name matches state 2's (`States/CharacterSelection.php:21`). **Scope walk** (TypeScript): the new files use only `$`, `_`, `document` and `dojo`; `Game.js` has the same 12 undeclared names at the base and the end. **T29:** no player-id length assumption (the two `.slice(-2)` read a character card's id, moved unchanged). **The production path** (`dev` false): the five modules' evaluation, four `new`s and the registration in `Game`'s constructor, and the class's enter and leave in state 2; everything else is moved code with the declared changes.
- **The harness** (headless Edge 159, `py -m http.server`): at (h) `PASS 12/12` (1.5 s, no unexpected console line). Mutants, copies of (g), not committed: m1 (the leave doesn't close the selection) `FAIL 3/12: C5, C6, C7`, first red `the card back in its place: ["character_2","placeholder_6","character_8","character_3","character_9"]`; m2 (`addEventListener`, never removed) `FAIL 4/12: C1, C5, C6, C7`, red `a click after the leave reaches nothing (1 more)`, `one click: 2 selection call(s)`; m3 (Confirm added twice) `FAIL 6/12: C1, C3, C5, C6, C7, C10`, first red `after enter: bar ["confirm_button(disabled)","confirm_button"]`; m4 (the click writes `gamedatas`) `FAIL 3/12: C3, C4, C10`, first red `character 2: gamedatas deep-equal to before the click`; m5 (Jonathan's: the leave's guard reduced to `if (this.open_selection)`) `FAIL 1/12: C12`, red `2: its Asset Board still in it []`, `2: the leave adds and removes no Cancel (1 before it, 0 after)` (the same for 6). Before the fix, state (e): `FAIL 4/12: C3, C4, C10, C11`; C10 there reproduces the lock the prompt inferred, `uncaught: Cannot set properties of undefined (setting '5')`, with the preview board placed and the card never moved.
- **Jonathan's review** (2026-12-15): the eight diffs apply to a fresh clone of `0f251fc`; ESLint (`sourceType: "module"`), base against the end, shows no new undefined name; every line removed from `Game.js` is in the new files apart from the declared residuals; the harness passed 11/11 in his Chromium, and `statusbar.html` and `outsideclick.html` still pass. His two mutants: `setBoardShape()` only in the other tabs' branch, killed by C11; the leave's guard reduced to `if (this.open_selection)`, which survived 11/11 (no case ran select → Confirm → the chooser's `confirmCharacter` → leave, and with it the chooser's leave would remove their own Asset Board). **C12** was added for it: select, Confirm, the chooser's `confirmCharacter` (a tab that doesn't animate), the leave in the framework's order; the card stays in its area with its board, no placeholder, the leave adds and removes no Cancel, `open_selection` cleared. Only (h) and its message changed; no redeploy.

**The lists:** `p5-2-g2-playtest-v1.md`, with the coverage table `p5-2-g2-coverage.md` written first.

**The playtest** (real time; results in `p5-2-g2-playtest-v1-results\`: `p5-2-g2-playtest-v1-results.txt` (46 lines) and seven consoles, `A-IndianaScones0` to `3` and `A-spectator` (79, 99, 85, 125, 116 lines), `B-IndianaScones0` and `1` (48, 171)). **Pass.**
- **Table A** (1026041, 4 players and a spectator, forest; A IndianaScones3, B IndianaScones1, C IndianaScones0, D IndianaScones2): `debug_setAvailableCharacters 2,6,8,3,9`; the display, Phil's 7-Water marker and the panels as expected in every tab, only A's cards selectable, one disabled Confirm. A3: Free Soloist, Cancel, Young Prodigy (no error; the selection opened), Cancel, Free Soloist, Confirm: the card slid into A's area. A4 (S in front at B's Young Prodigy): no error, no banner, no D6 message; S saw the slide but no objective deal and no title line about it, as designed (decision 9; UX-10). A5: A's and B's tabs printed the same shapes, `{"IndianaScones1 6":{"face":"123","gear":"12345","slab":"123","crack":"123"},"IndianaScones3 2":{"face":"1234","slab":"1234","crack":"1234"}}`: the cancel fix, live. A6: in B's tab Phil slid to C's area and C's two objectives were dealt. A7: D quit while asked; the leftover characters were gone in all four tabs. A8: after F5 in C's and S's tabs the panels and characters matched, but for the outline around the panel names, which moved from IndianaScones3's to IndianaScones1's (base code, `TODO.md`; UX-11).
- **Table B** (1028341, 2 players, desert; W IndianaScones1, Z IndianaScones0): B1 `debug_goToState 2` with a selection open: the selection closed, the card back, one disabled Confirm, and the next click opened one selection with one Confirm and one Cancel; B2 the same with no selection open; B3 F5 with a selection open: nothing selected, cards clickable; B4 both chose, the selection area gone in both tabs, the Rack Up.
- **C-4** (A's console): `select_character` started at 531,626 ms and settled at 533,129 ms; `confirmCharacter` lasted 1,507 ms (`faDurations()`: one call, visible throughout); `dealPersonalObjectives` started after it ended. A saw the card slide. Not reproduced; deferred by Jonathan, no owner.
- **U14 live** (W's console): `faLog()`'s state-class lines, `onLeavingState` and `onEnteringState` `characterSelection`, after B1 and B2, and at B4 the enter and the final leave. After B3's F5 `faLog()` showed no state-class line: the page-load enter runs before the dev tools load, so `bga.states.logger` isn't set yet (fact (i)).
- **Expected everywhere and seen:** no `[FA notif error]`, no backstop, no D6 message, no `[FA animation fallback]` or `[FA hideable]` line, no new console error, no red banner.
- **Deviations:** before B1 both of table B's tabs reloaded for inactivity, before any step.
- **Coverage** (`p5-2-g2-coverage.md`): every item mapped to a step. Shown by the harness only: C9 (Confirm's `performAction`, also run by every Confirm in the list) and C11's chooser-without-a-board branch (F13's replay path, which no live Confirm reaches). The Crimper was left out (the known spectator freeze, P5.7); its spans moved unchanged.

**Wrong in the prompt:** the panel loop is `Game.js:210–376` at `0f251fc` (the prompt's 209 is its comment, 375 the inner brace); `this.character_handlers = []` was in `setup` (`:85`), not the constructor. Every other cited line matched.

**Rules check:** none due; the gate moves client code only and changes no rule (P5.2's check, pp. 4–5, was gate 1's).

**Findings:** the Free Soloist's missing `gear` after a live choice (latent, by reading), owner P5.11; the panel-name outline following the old BGA colour until F5 (A8), base code, no step; the `getElement` switch, owner P6.2; P7's list of duplicates and dead code (including the `.asset_board_button` removal and a Crimper `else if` that can't run). All in `TODO.md`. Proposed: UX-10 (spectators see the deal) and UX-11 (no outline around the names), both Jonathan's and Garrett's.

**Next:** P5.3 (drawing: the `Drawing` service and the `Cards` model, `ClientModel` with the post-state payloads, `Hand` and `Spread`, the JS state class `DrawAssets`).

## 2026-12-15 (P5.2 gate 1, the Setup service, the Players model, B1 and the setup fixes: done)

**Step:** P5.2 gate 1 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus a PHP harness with mutants, decision 8), one session (continued from context summaries). **Dates:** 2026-12-14 to 2026-12-15. **Machine:** desktop. **Model and effort:** Opus 5.5, High. **Prompt:** [`misc/prompts/p5-2-gate-1.md`](../prompts/p5-2-gate-1.md), saved as sent. The paste into Claude Code dropped the prompt's Markdown (headings, bold, the work folder's last backslash); the original is the design project's claude/p5-2-gate-1-prompt.md. Later messages, one line each: (1) after the list went out: put the files to deploy in the repo, and always in future unless a case has a reason not to (done: list v2); (2) record that rule in `PROCEDURES.md` (done, in this commit); (3) the results, with his and the design partner's review: the gate passes; record the two Studio facts, file the forest refill finding, correct the list's rest count, then these docs. Jonathan's decisions are in `DECISIONS.md`, "P5.2: …".

**The change** (nine code commits on `a64e27d`, each staged by path from its reviewed diff and checked with `cmp`; then this `docs:` commit)
- `f09942c` `struct:` `modules/php/Rules/Setup.php`, built last in `Game`'s constructor as `public Rules\Setup $setupRules`: `setupNewGame`'s body (`Game::setupNewGame` delegates), `pickAvailableCharacters`, `initSharedObjectives`, `drawStartingSpread`; `UtilTrait.php`'s two debug calls through the service. No `strict_types` (`DECISIONS.md`).
- `56e77d1` `struct:` `confirmCharacter` and `nextCharacterSelect` (from `actConfirmCharacter` and `stNextCharacterSelect`) in `Setup`; `CharacterSelection` and `NextCharacterSelect` call the service (their header comments say so).
- `b4a26b4` `struct:` `modules/php/Model/Players.php` (strict), `public Model\Players $playersModel`, built before the service: `order()`, `setCharacter()`, `zombies()`, `addZombie()`; `Game::addZombiePlayer` delegates.
- `4307cd0` `struct:` B1: `getAllDatas` no longer writes `player_order`; `stNextRound` takes `playersModel->order()`; the `asset_discard` write stays, with a comment naming P5.3.
- `e64971a` `fix:` R-6: at setup the removed card goes to the top of the discard pile. `649ec47` `fix:` R-10: one card at a time into slots 1–4, the last added replaced, no list read before the loop, no renumbering. `ea390e1` `fix:` R-13: Phil's tokens in `confirmCharacter`, after his objectives. `6aa3444` `fix:` D7: a character `available_characters` doesn't hold is refused before any read or write.
- `6fb40b7` `tool:` `misc/tests/starting_spread.php`.

**Checks** (scripts and outputs in `p5-2-g1-harness\`, work folder)
- **Each commit's files,** as listed in the prompt; `php -l` on every changed file at every commit; `technique_matching.php`: all checks passed.
- **Reverse maps** (§2.1, whitespace-normalized, `$this->game->` mapped back): (a1) 671 lines, residual 2: `setupNewGame`'s `protected` → `public` (Game calls it); `pickAvailableCharacters`, `initSharedObjectives`, `drawStartingSpread` 0. (a2) 147 lines, residual 0. (a3) `setCharacter` against `Game.php:908–913` at `a64e27d`: only its signature, braces and `return`; `addZombie`: only its signature and brace. (d3) Phil's block against `Game.php:5630–5685`: 0.
- **Method sets** (tokenizer): `Game.php` 65 → 62 at (a1), 60 from (a2) on, losing exactly the five moved methods and gaining none. `Setup`: `setupNewGame`, `pickAvailableCharacters`, `initSharedObjectives`, `drawStartingSpread`, `confirmCharacter`, `nextCharacterSelect`. `Players`: `order`, `setCharacter`, `zombies`, `addZombie`. Every `$this->game->` call in `Rules/`, `Model/`, `States/` and `States/Traits/` (175 calls, 78 property reads, 31 files) resolves to a public method or property of `Game`, its trait or `Table`. No caller of a moved method is left.
- **Types:** `Players.php` passes its callees' declared types. `Setup.php` (not strict) passes strings to typed framework methods, as before: `changeActivePlayer`, `moveCard` (4), `insertCardOnExtremePosition`, `notify->player` (5), `giveExtraTime`, `playerStats->init(…, "0")`.
- **T29:** no player-id length assumption in `Setup.php` or `Players.php`. **The production path,** by reading: nothing new runs outside setup, the character choice, `nextCharacterSelect` and `stNextRound`, apart from the two delegations.
- **The harness** at (d4): `PASS 12/12 cases`: H1 polychrome; H2 one pass; H3 three passes; H4 seven passes (the old run-out shape); H4b four Face; H5 an offered id passes, and ids not offered, already chosen, 13 and 0 are refused before any read or write; H6 Phil's tokens after his objectives, none for another character. On the code before the fixes it fails as expected (at (d1), H4 reproduces the run-out: "Trying to access array offset on null").
- **Mutants,** each `FAIL 8/12`: M1 (the first-added card removed) H2–H4b, e.g. `the discard pile, bottom to top: ["13"], expected ["10"]`; M2 (back into the deck) H2–H4b, `[], expected ["10"]`; M3 (no validation) H5's four refusals, `character 5 accepted`. **Jonathan's review** (2026-12-15): all nine diffs apply to a fresh clone of `a64e27d` and every blob equals the scratch's; his own reverse map of the six moved methods (716 lines) shows no residual beyond `setupNewGame`'s visibility, and Phil's block is unchanged; every `$this->game->` call resolves to a public method; the harness passes 12/12, and two more mutants are killed (the removed card at the bottom of the discard; the replacement drawn into slot 1); the deploy sizes match.

**The lists:** `p5-2-g1-playtest-v1.md`, with the coverage table `p5-2-g1-coverage.md` written first; v2, the same with G1 uploading from the repo (message 1); v3, after the playtest, T2.5's rest count corrected (5, or 6 for Phil and the Free Soloist: `argResting`, `Game.php:4844`; no one on table 2 chose them, so it didn't matter).

**The playtest** (real time; results in `p5-2-g1-playtest-v1-results\`: `p5-2-g1-playtest-v1-results.txt` (250 lines) and eleven consoles, `1-IndianaScones0` to `4` (103, 173, 204, 73, 204 lines), `2-IndianaScones0` to `2` and `2-spectator` (334, 405, 352, 213), `3-IndianaScones0` and `1` (136, 193); the T3.3 rerun: `t3-3-rerun-results.txt` (94) and `rerun-IndianaScones0` and `1` (93, 54)). **Pass.**
- **Table 1** (1027321, 5 players, forest; A IndianaScones0, B IndianaScones3, C IndianaScones2, D IndianaScones4, E IndianaScones1): seat 5 asked first; six offered (12, 7, 4, 2, 5, 10), one per mat. `debug_setAvailableCharacters 8,1,3,5,9,11`; A chose Phil: two tokens drawn into A's hand before B was asked (watching A), "gains 2 Summit Beta Tokens" in C's log, the tokens still there after F5. B quit while asked to choose: C, then D, then E chose, then the Rack Up, E first; B never asked to take cards; E first in round 1.
- **Table 2** (1024821, 3 players and a spectator, desert; W IndianaScones1, X IndianaScones2, Z IndianaScones0): seats as predicted; F5 in W's (active) and Z's tabs, titles as before. At X's Confirm, S in front: `[FA notif error] dealOpponentObjectives … TypeError: Cannot read properties of null (reading 'ownerDocument')` at `Game.js:7521`, with D6's message, as predicted; S kept following (no objective cards shown), and Jonathan refreshed S before going on. Everyone rested in round 1; round 2: W first, "IndianaScones1 is the new starting player", S's title the same.
- **Table 3** (1020031, 2 players; W IndianaScones0, Z IndianaScones1): `debug_setAvailableCharacters 2,3,8`; `debug_redrawStartingSpread 22,23,24,25,26,27,15`: in both tabs `[["3:24","2:23","4:15","1:22"],"27",["27","25","26"]]`, the Spread Nuts, Alpine Draws, Climbing Shoes, Mantle, Rope on the discard pile: H3 exactly. T3.4: `undefined`, then the full `gear` object after F5 (the cancel finding, confirmed). T3.5: Z chose Phil; in W's tab the two tokens moved to Z's panel one at a time; Z's hand held them; Z drew first and climbed first.
- **T3.3, v1:** the probe and T3.5's first Confirm both got BGA's "Update needed!" dialog (no game file produces it); its Ok reloads; neither request changed anything. The cause: a front-end release mid-session (the table 2 spectator's reload loaded 261215-1806, every earlier load 261215-1523). **The rerun** (table 1027131, both tabs on 261215-1856; W IndianaScones0, offered `[8,3,9]`, character 1): the response `SystemException`, "Bad value for: character", from `Setup->confirmCharacter` called at `CharacterSelection.php(34)`; a red banner and a log line, "Unexpected error: Bad value for: character (reference: GS1 15/12 19:37:39)", plus the console errors; nothing changed, and W's ordinary Confirm then worked. **My prediction that the message would be hidden was wrong on Studio** (production: UNVERIFIED). Both facts are in `BGA_PITFALLS.md`.
- **Expected everywhere and seen:** no `[FA notif error]` (but S's in T2.3), no backstop, no D6 message elsewhere; only `[FA hideable]` lines besides (The Portaledge in the Rerack). Ignored at Jonathan's word: `3-IndianaScones0.log`'s "gameui is not defined" (a paste in the console's "top" context) and the "Access restricted" `XSSPROOF_pi` lines after table 1's Express stop.
- **Deviations:** table 2's spectator refreshed after T2.3; T3.3 and T3.5 each needed the dialog's reload; the rerun's id was 1, not 5 (the rerun offered 8, 3, 9).
- **Coverage gaps** (`p5-2-g1-coverage.md`): a table created before the deploy (D12); a zombie as `stNextRound`'s starting player (unchanged logic); a natural 4 of a kind at launch (the debug call and the harness cover the loop); `debug_setSharedObjectives` not called.

**Wrong in the prompt:** `findDebugAssets` also takes copies from the discard pile (after the deck's), not only from `asset_deck` and `the_spread`, so a second `debug_redrawStartingSpread` on one table could reuse a discarded card; the list kept one call per table and the debug function is unchanged. Every other line number the prompt gave matched `a64e27d`.

**Rules check** (§5): `RULES.md` p. 4 (Set Up: Main Board: the board by player count, The Portaledge's 7 per type, the Spread, the shared objectives, the decks), p. 5 (Set Up: Player Area: characters, personal objectives, the first player), p. 11 (4 of a kind on The Spread), p. 15 (Phil) against the Setup service: R-6, R-10 and R-13 behave as answered after the fixes; R-11 (selection order), R-12 (the first player), R-14 (a leaver during selection) and R-15 (the characters offered) are unchanged in the moved code. No rules finding.

**Findings:** the cancel finding (confirmed), owner P5.2 gate 2 (C-9); the spectator throw (seen, cause found), owner P5.2 gate 2 (C-8); the Spread refill landing left of its slot on the forest board (T1.5; correct on the desert board), base code, likely `moveToNewParent`'s fixed `+ .27vw` **[inferred]**, owner P5.3; the `asset_discard` mirror's drift and `confirmAssets`' re-insert, owner P5.3; T29's two findings re-owned (P5.5, P8). All in `TODO.md`.

**Next:** P5.2 gate 2 (C-1 to C-10): the client's `Characters`, `PlayerPanels` and the first JS state class, `CharacterSelection`, with its harness; the cancel fix and the spectator throw.

## 2026-12-14 (P5.1 gate 2, the status bar, popups and the API switches: done)

**Step:** P5.1 gate 2 (`MIGRATION_PLAN.md`, Phase P5; the lighter process, plus a harness and mutants for the two new components, G2-1), in two sessions. **Dates:** 2026-12-12 to 2026-12-14. **Machine:** desktop. **Model and effort:** Opus 5.5, High (both sessions). **Prompt:** [`misc/prompts/p5-1-gate-2.md`](../prompts/p5-1-gate-2.md). Jonathan's decisions during the gate are in `DECISIONS.md`, "P5.1 gate 2: …".

**The change** (13 code commits, each staged by path from its reviewed diff and checked with `cmp`; then this `docs:` commit)
- `e51aab8` `struct:` the renames (G2-2): `bga.players.getActivePlayerId()` (22), `bga.actions.checkAction` (2), `bga.dialogs.showMessage` (1), `bga.statusBar.removeActionButtons()` (20), `bga.states.restoreServerGameState()` in `restoreActionBar()`. Reverse map: 46 lines back, the rest equal to `35dbb53`.
- `2cf9969` `struct:` `core/StatusBar.js` (built in the constructor, `install()` once per page): `button`, `message`, `add`, `counter`, `clear`, `restore`, `setGameTitle` (`updateTitlebar` delegates), `setTitle`, `setTitleHtml`, the title owner. Callers: 15 messages, 6 counters, the requirement and Crag Mama icons through `add()`, 20 `clear()`, the one `updatePageTitle` (`setTitle`, keeping `descriptionmyturn`), the 3 direct title writes. The `.msg` observer goes; the title-bar observers move into `install()`.
- `d7e2018` `struct:` the 87 action buttons through `button()` (84 legacy, 3 `statusBar.addActionButton`); reverse map equal to (b). Three CSS rules keep the `<a>`s' look (`BGA_PITFALLS.md`, "Client").
- `44e1dfe` `struct:` the 4 confirmations on `bga.dialogs.confirmation(…).then(…)`; reverse map equal to (c).
- `777be48` `struct:` `core/OutsideClick.js`: keys `portaledge`, `climbingCard` (with the Crimper's cards), `reference`, `character`, `trifecta`, `scorecard` (with the opponent objectives); 54 sites (20 opens, the closes, one `closeAll()` in `onLeavingState`); Utils' three functions and two globals go; reverse map to (d).
- `e63d200` `fix:` the opponent's name in the 3 "Giving Asset/s to" and 2 "Stealing Asset from" titles, as `setGameTitle`'s new `suffixHtml`.
- `f14b2e1` `fix:` the six `closePopup`s check `#show_hide_card_button` (the `TypeError`). `33395fb` `fix:` the Bail dialog's icons in the text's flow. `f73d01c` `fix:` a hand token doesn't close the Climbing Card (the Jesus Piece). `3ab40cb` `fix:` names in the title bar readable in dark mode (`.name_span`, `.title_player_name`). `0410897` `fix:` the draw and discard numbers in dark mode.
- `c009624` `ux:` UX-6's live half, with option C. `7dbc9e1` `tool:` `faSnapshot()`'s `titleOwner` and `popups`; `bga.states.logger` into `faLog()`; the two harnesses.

**Static checks**
- Each commit changes only its files; `node --check` on `.mjs` copies at every state, 0 failed; the scope walk adds no name (Utils loses `g_archive_mode`, `g_replayFrom`); the production path adds only the components and their installs, the bar and title calls, the dialogs' promises and the registry's one listener. Jonathan's ESLint: one more unused catch binding in `DevTools.js`, accepted.
- **Counts,** `Game.js` / `Utils.js`, base → after, at the commit that changes them (unchanged at the others; the full table is `p5-1-g2-counts.md`, work folder): (a) `gameui.getActivePlayerId(` 18/4 → 0/0; (b) `removeActionButtons(` 18/2 → 0/0, `updatePageTitle(` 1/0 → 0, the `.msg` observer 1 → 0, `.msg` spans built in place 11/4 → 0/0, direct title writes 1/3 → 0/0; (c) `gameui.addActionButton(` 80/4 → 0/0, `statusBar.addActionButton(` 1/2 → 0/0; (d) `confirmationDialog(` 4/0 → 0; (e) `setupOutsideClickListener(` 16/5 and `removeOutsideClickListener(` 27/8 → 0/0, the two globals 0/9 → 0/0; (f) `$('gameaction_status').parentElement` 8/0 → 0/0. `gameui.` (any member) 349/48 → 309/42 (a), 308/42 (b), 228/38 (c), 224/38 (d) and after.
- **Harnesses** (headless Edge; Jonathan's Chromium runs agree): `statusbar.html` `PASS 12/12`; `outsideclick.html` `PASS 16/16 (rule l)`, and `?rule=e` against (k)'s `OutsideClick.js` `PASS 16/16 (rule e)`; `animations.html` 29/29 and `notifications.html` 15/15 unchanged.
- **Mutants:** StatusBar: no re-append `FAIL 1/12: S2`; owner without the registry `FAIL 2/12: S8, S11`; observers every call `FAIL 1/12: S9`; `add()` appends `FAIL 2/12: S2, S10`; `setTitleHtml` without the owner `FAIL 1/12: S11`; the name inside the message, the suffix in one element, the suffix dropped: each `FAIL 1/12: S12`. OutsideClick: bind at once `FAIL 2/16: O8, O14`; ignore `exempt` `FAIL 1/16: O9`; `close(key)` closes all `FAIL 5/16: O2, O5, O7, O10, O16`; no option C `FAIL 2/16: O2, O15`; no `#generalactions` exemption `FAIL 1/16: O16`. One of Jonathan's survives by design: option C for every popup (the kept exemption decides an action-bar click first).
- **(c)'s look,** measured (`p5-1-g2-harness\measure-buttons.html`, 22 buttons as `<a>` and as `<button>` under BGA's CSS of release 261211-1246): before the rules, all 22 differ; after, `PASS 22/22` at full width and at 400px.

**Decision 6's pairs** (`p5-1-g2-sites-e.md`): the shared keys never hold two open popups (one Show/Hide button for the Climbing Card and the Crimper's cards; each scorecard toggle hides the other). Never open together: the reference card's button closes any open popup first; The Portaledge and the Climbing Card close the reference card before they show; every state entry runs `closeAll()`; a trade's first hand click closes The Trifecta's box; Bomber Anchor, Rerack, Energy Drink and Simul Climb hide the Climbing Card. **The one visible pair:** a popup opened while another's registration is pending (the reference card during The Portaledge's opening, about a second): before, it stayed open on outside clicks; now a board click closes both. Accepted (Jonathan, 2026-12-13); seen in list v2's S10.

**The playtest**
- **List v2** (2026-12-13; real time; table 1023800: 3 players and a spectator, no Crimper; table 2 1020320: 2 players with the Young Prodigy and the Crimper, played to the end; every player state, 16, reached). Two regressions: (c) squashed the token buttons; (f)'s name was missing during the move and left at the end of the next title. Everything else passed: every state's title and buttons, the four dialogs, the Bail icons, each popup's click routine, decision 6's pair, (g)'s path (a Gear token's Confirm after F5, then board clicks), (i), (j) and (k) in dark mode, UX-6's live half.
- **(c) and (f) revised** (the three CSS rules; the name inside the title, then as `suffixHtml`), and **list v3** (2026-12-14; table 1020070, real time, the Dirtbag and Crag Mama and a spectator, light mode): every button the CSS covers seen once, "Giving Asset/s to" in the giver's, receiver's and spectator's tab and "Stealing Asset from" in the stealer's and spectator's, during the move and after it settled: passed. No error, no `[FA notif …]` line and no D6 message in any tab; `faSnapshot()`: `popups` empty, `titleOwner` `state`.
- **Deviations:** v2: S13's "Z picks option a" (Chopped bolts has no options); S14: `debug_giveAssets 5,6` for W; S15: a Slab moved back to the deck and `resource_tracker` edited by hand; S16: the Face token taken, the Permanent Assets titles not recorded, that dialog not cancelled; S17: `debug_giveAssets 29` for W; S19: `13,14` for Z; S10: the previous state loaded twice (the `refillSpread` hold, then the timing); the theme set per tab by hand. v3: T3's call not needed; T4: `debug_giveAssets 1,30` for W and the previous state loaded once to watch from Z's tab; T5: no Pitch with a Gear icon and one Water icon, so the list's fallback (Dinkus Dog, `12,13`); T6: `29` for Z; T8: `4,17` for Z; T9: `12,27,28,29` refused, `12,26,27,29` worked; T10: `30,31,15` for W. Both players were offered one Gear Permanent Asset token in T7.
- **Where v2's simulation slipped:** a card's options used without reading the card (S13); the "risk it" message placed after the Pitch's Confirm (it shows on selecting the Pitch); table 2's hands drifted from the list's tracking (S14, S15, S17, S19); one theme per tab assumed. v3 gave the cards right before each spend.
- **Gaps:** the Overstoker's and the Bionic Woman's buttons (covered by the measurement only); the "Awarding 2-Point Token/s to" name (no step sets it up); turn-based not played; the "shouldn't animate" branches not audited (Jonathan's notes in both lists).

**Rules check:** `RULES.md` p. 5 (Rack Up counts), p. 7 (the turn, Risk It), p. 8 (Climbing Cards, The Portaledge, Summit Beta), p. 9 (movement), p. 10 (Follow Phase, Permanent Assets), p. 11 (Rerack, resting), p. 13 (the game's end), p. 15 (the Dirtbag, whose Gear Card may replace a Water; Crag Mama, one Skill fewer below The Ledge; the Young Prodigy, the Crimper, the Rope Gun, the Sendy Jammer, the Bionic Woman); `RULES_CHECK.md` R-1 (Bail). No rules finding.

**Findings,** none caused by this gate: `refillSpread`'s no-animation branch reads `#climbing_discard_straightened`'s first child unchecked (`Game.js:7809`; Simul Climb during a Climbing Card in a tab that isn't animating; ends at the backstop), `TODO.md`, P5.9 with rule 8; the Jesus Piece's undo leaves Confirm enabled (the server would accept the choice), `TODO.md`, P5.9; the Summit Beta border in dark mode, `TODO.md`, P5.9; the backstop's edge seen live (20,002 ms), added to its `TODO.md` item; the theme is one setting per browser, and the `<button>`'s look, `BGA_PITFALLS.md`; UX-6 at the game's end, `UX_CHANGES.md`; "token" and "card" capitalised both ways (S6), a sighting in `TODO.md`'s wording survey (P8). Checked and not filed: (f)'s "leftover", and the "You" span lost from `#gameaction_status` (`DECISIONS.md`).

**Still open:** The Trifecta box's `#slab_button`/`#crack_button` rules also match two token buttons' ids (older than this; nothing measured changes). The no-animation branches are rebuilt with each P5 slice's animations under rule 8.

**Next:** P5.2 (setup, characters, player panels): the first JS state class, `CharacterSelection`, shows U14 live.

## 2026-12-12 (P5.1 gate 1, the re-entry check (U18): done; re-entry has no side effect of its own)

**Step:** P5.1 gate 1 (`MIGRATION_PLAN.md`, Phase P5; full rigor), one session (continued from context summaries). **Date:** 2026-12-12. **Machine:** desktop. **Model and effort:** Opus 5.5, High. **Prompt:** [`misc/prompts/p5-1-gate-1.md`](../prompts/p5-1-gate-1.md), saved as sent. Later messages, one line each: (1) after the list went out: keep `at` in `faSnapshot()` (a change to decision 3, which named three fields); the diffs and the list approved; (2) the results, with his notes: they pass; the move number rose through both paths (record that D5's re-entry rides on an action that is already a move); the clock gaps aren't extra time; confirm and file the Water difference; check the `AbortError` against earlier logs; these docs.

**The change** (two commits on `9202096`, in this order, each staged from its reviewed diff and `cmp`-equal to it; this `docs:` commit follows)
- **(a) `a4170aa` `tool:`:** `AnyTimeSummitBetaActions.php`: `actDebugReenter`, a `#[PossibleAction]` that throws `SystemException('Studio only')` outside Studio and otherwise returns `static::class`, the using State class, so the action re-enters the current state (D5's path). The 14 states using the trait gain one possible action; the client never reads `possibleactions`.
- **(b) `6a5d4f5` `tool:`:** `DevTools.js`: the snapshot diff after `check()` (first snapshot, no change, or one `changed <path> | before | after` line per key path; values cut at 200 characters; by key; in `try/catch`); `faSnapshot()` gains `at`, `moveNumber`, `gamestateId` and `reflexion`.
- **Static checks** (all passed; scripts in `p5-1-g1-harness\`): each commit's file set; `php -l` on the trait; `technique_matching`: all checks passed; the trait's tokenizer method set gains exactly `actDebugReenter`; the 14 using classes parse and none has its own; `getBgaEnvironment()` is `final public static` (`_ide_helper.php:2304`); a State action may return a class (States doc:346–370); nothing in `modules/js` reads `possibleactions`; `node --check` on `.mjs` copies; the undefined-name walk: the base's 8 names; the diff function on hand-made pairs (equal, a changed leaf, an added key, a removed key, a reordered array), as expected. The production path by reading: `actDebugReenter` throws first; `DevTools.js` is imported only when `gamedatas.dev` is true (`Game.js:1785`).

**Input (1)'s facts** (`p5-1-framework-source.txt`, release 261211-1246; quotes in `BGA_PITFALLS.md`, "Client"), all held: (a) `gameui.getActivePlayerId`, `checkAction`, `showMessage` and `restoreServerGameState` only call their `bga.players`/`actions`/`dialogs`/`states` names; (b) both `removeActionButtons` empty the whole bar, and `updatePageTitle` empties it on every state change; (c) `restoreServerGameState` outside a client state re-enters the current state on the client (leave, `gamestate` from `last_server_state` with the clock kept, `updatePageTitle`, enter), so the 8 `restoreActionBar()` calls already re-enter, and FREEZE's open point D is settled; (d) U14: the game's state methods and a registered class's both run for every state, and `register` throws on a duplicate; (e) U18's client half: no same-state comparison, the "yourturn" sound only when the player becomes active, no log line for a state change; (f) the active id is a Number under both APIs, `zombie_players` holds strings; (g) dark mode puts `dark` and `data-theme` on `<html>`; (h) `#gameaction_status_wrap` is hidden on every state change. Nuances: the real-time wake-up is scheduled only while the current player is active; (h) is in `ntf_newPrivateState` too.

**The list:** `p5-1-g1-playtest-v1.md`, with the expected outcomes written first (`p5-1-g1-expected.md`).

**The playtest** (table 1 1015679, real time: Z = IndianaScones0, W = IndianaScones1; table 2 1010289, turn-based: W = IndianaScones0, Z = IndianaScones1; characters by `debug_setAvailableCharacters 1,9`, decks by `debug_stackClimbingDeck 1,2`; results in `p5-1-g1-playtest-v1-results\`, 4 consoles). **Pass.**
- **Every re-entry:** one `Leaving state`, `onUpdateActionButtons` and `Entering state` of the same state, in the active tab and in the other tab; in `faLog()` one `state-leave`/`state-enter` pair and no `title` event; `[FA check] no differences` (but the Water line below); the diff `[FA check] since the last snapshot: no change` after every re-entry, `addTokenToPitch`'s write included; in `faSnapshot()` the title and buttons identical, nothing in flight, no pending wait, no new fallback; no sound, no log line, the other tab ordinary.
- **Clock and move number** (elapsed by `at`; the active player's clock in seconds; the gap is its fall beyond the elapsed time):

| Re-entry | Mechanism, state, tab | Move | Elapsed | Active clock | Gap |
|---|---|---|---|---|---|
| 1 | `debug_goToState 20`, `climbOrRest`, Z | 6 → 7 | 136.4 s | −221 → −359 | +1.6 s |
| 2 (twice) | `actDebugReenter` ×2, `climbOrRest`, Z | 7 → 9 | 218.6 s | −408 → −625 | −1.6 s |
| 3 | `actDebugReenter`, `discardAssets`, Z | 11 → 12 | 82.4 s | −708 → −790 | −0.4 s |
| 4 | `debug_goToState 22`, `discardAssets`, Z | 12 → 13 | 57.9 s | −836 → −893 | −0.9 s |
| 5 | `debug_goToState 27`, `addTokenToPitch`, W | 15 → 16 | 54.6 s | 144 → 86 | +3.4 s |
| 6 | `actDebugReenter`, `addTokenToPitch`, W | 16 → 17 | 79.4 s | 53 → −26 | −0.4 s |
| 7 | `actDebugReenter`, `climbOrRest` (turn-based), Z | 5 → 6 | 63.9 s | 7,775,854 → 7,775,787 | +3.1 s |
| 8 | `debug_goToState 20`, `climbOrRest` (turn-based), Z | 6 → 7 | 83.5 s | 7,775,708 → 7,775,624 | +0.5 s |

  The inactive player's clock never changed. `debug_snapshot` alone made no move (7, 12, 16 and 6 unchanged, its clock gaps within 0.5 s).
- **Outside the expectations, decided by Jonathan:** the move number rose for `debug_goToState` too (predicted only for `actDebugReenter`), so the two paths behave the same; the gaps at 5 and 7 exceed the expected 2 s, but the clock fell, never rose: not extra time; the Water difference was there before re-entry 3.
- **Turn-based:** no "your turn" signal at 7 or 8; the only one was the ordinary title-bar turn change at Z's activation (U1). E-mails and push notifications: UNVERIFIED.
- **Other lines, none at a re-entry:** BGA's negative-clock warnings with their sound (about 10 s after re-entries; Z's clock was negative from re-entry 1); the interface lock's "Sending move to server" with `actDebugReenter`; `Uncaught (in promise) AbortError: The play() request was interrupted by a call to pause()` from the framework's sound (table 1: W once; table 2: W twice and Z once; at turn changes), seen before (P1.8, 2026-11-27, in the archive), so not filed; four `[FA hideable]` warnings for the climbing card (`#climbing_slot`, hidden now: no), as in P4.2–P4.3's and P4.4–P4.6's logs; two `ReferenceError`s from console slips.
- **Deviations:** re-entry 2 ran `actDebugReenter` twice, with a `debug_snapshot` between: nine re-entries, counted by the console; `debug_snapshot` typed once in Z's console, and `faSnapshot()` once in W's top frame (both harmless).

**The rules check:** `RULES.md` p. 5 (the Rack Up, 5 cards each with 2 players), p. 7 (the first Pitch on the bottom row, turn order, Rest), p. 8 (Heinous rope drag (b): lose 1 Gear card, gain 1 Water; Chopped bolts: a token on any Pitch), p. 9 (no Pitch another Climber is on). No rules finding.

**Findings:** (1) [state] the Water a climbing-card choice gives shows only after its discard: the server adds it at the choice (`Game.php:2180–2182`), and the page learns it at the discard (`TODO.md`, P5.8); (2) the missing-translation message shows twice (`TODO.md`, P5.13; G2-9); (3) `notAZombie` at `Game.js:2189` is always true (`TODO.md`, P5.8; fact (f)).

**Docs:** `DECISIONS.md`, "P5.1: …" (decisions 1–5, the result, G2-1 to G2-9); `MIGRATION_PLAN.md`: P5.1's status and row, §4.1.1 (the client half, fact (c), the check as run), §1.7's U14 and U18, §4.4, §6's tooling line; `BGA_PITFALLS.md`: facts (a)–(h), re-entering a state; `TODO.md`: the findings, G2-6, G2-7 and G2-9 on four items, `actDebugReenter`'s removal (`TODO.md` has no `debug_testNotif` item, so it sits beside P3.5's console lines); `UX_CHANGES.md`: UX-6's status; `CLAUDE.md`'s "Now:" line.

**Prompt line numbers** (at `9202096`): all as given, but `DevTools.js:159`, which is inside `faSnapshot` (it starts at `:156`).

**Still open:** turn-based e-mails and push notifications (not checkable on Studio); the other 11 states live (each slice's JS state class, P5.9 and P5.10 for the flows); U19 (P7.3).

**Next:** P5.1 gate 2 ((c)+(d), G2-1 to G2-9; its own prompt).

## 2026-12-10 (P4.4–P4.6, every notification handler behind the wrapper; `faDurations()`; N measured: done)

**Step:** P4.4–P4.6 (`MIGRATION_PLAN.md`, Phase P4; the lighter process), one session (continued from context summaries). **Dates:** 2026-12-08 to 2026-12-10. **Machine:** desktop. **Model and effort:** Opus 5.5, High. **Prompt:** [`misc/prompts/p4-4-p4-6.md`](../prompts/p4-4-p4-6.md), saved as sent. Later messages, one line each: (1) after the stop at input (2): the undo is accepted; six additions (record the undo facts; a `BGA_PITFALLS.md` rule on `resetInterfaceWithAllDatas`; an install-once guard in `DevTools.js`; `faDurations()` and `faLog()` one `console.log` per line; the args check extended to (i)–(iii); fact (a) settles FREEZE S5); (2) after the second stop: both args hits are harmless (below); go on; (3) review of the four diffs and list v1: approved; one step added after S5, U2's console-lines report dropped; (4) the two files weren't in the repo for G1: deployed from the scratch clone; (5) the results pass; these docs.

**The change** (four commits on `d4c461e`, in this order, each staged from its reviewed diff and `cmp`-equal to it; this `docs:` commit follows)
- **(a) `d3f31e3` `struct:`** (528 diff lines): 22 types (P4.4's group): 21 in the release form, `undoClimbingCleanup` in the promise form; 30 `release()` sites (one inline: `} else { release(); }`); the import gains `registerNotification`; the comment above `setupNotificationWrapper(this)` says it runs last.
- **(b) `9566fa6` `struct:`** (498): 25 types (P4.5's group), all release form; 27 `release()` sites.
- **(c) `5d6191d` `struct:`** (343): the last 19 types (P4.6's group and the five the plan's table didn't name, decision 5): 14 release form, 5 promise form (`updateFinalPersonalObjectivesTracker`, `updatePlayerTokenTracker`, `addZombie`, `updatePlayerNamesAndColors`, `debug`); 19 `release()` sites.
- **(d) `bb00f53` `tool:`** (143): `DevTools.js`: `faDurations()` (per type: calls, visible throughout, the longest visible and the longest with uid and `move_id`, the outcomes; `sessionStorage` per table and live or replay; a header, then one line per type); `faLog()` one `console.log` per event; `installDevTools()` once per page, which fixes P4.3's double install after an undo (onEnteringState/onLeavingState, the title observer and the `faDevSnapshot` subscription hooked twice).
- **Counts** (code only, base, a, b, c; the prompt's table at each): `dojo.subscribe(` 66, 44, 19, 0; `notifqueue.setSynchronous(` 60, 39, 14, 0; `setSynchronousDuration(` 76, 46, 19, 0; `setIgnoreNotificationCheck(` 15 throughout; `registerNotification(` 0, 22, 47, 66; `release()` 0, 30, 57, 76; `notif_*` definitions 66 throughout. No exception.
- **Static checks** (all passed; scripts in `p4-4-p4-6-harness\`): each commit's file set; `node --check` on `.mjs` copies at a, b, c (`Game.js`) and d (`DevTools.js`); the registration table at each commit (`check44.js`: form by `setSynchronous`, the named handler, the ignore lines byte-identical and before the wrapper call, exactly the commit's group; its self-test caught 3 mutants); the reverse map: every body byte-identical to `d4c461e`, the only other changed lines the import, the registrations and the declared comment; release placement; undeclared names as at the base (fewer `dojo` reads only); the production path by reading: the import, 66 registrations, 60 parameter lists, 76 `release()`. Jonathan's review: the diffs apply to `d4c461e` with these blob ids; his reverse map agrees; ESLint, base against final: `Game.js` `no-unused-vars` 125 → 118, `DevTools.js` +2 unused catch bindings (`:72`, `:81`), accepted like P4.2's.
- **The args check:** (i) direct writes 0; through variables, `flipPlayedAssets`' two `.shift()` (expected). Hit 1, accepted: `Utils.updatePlayerResources` (`Utils.js:1141–1142`) caps `water`/`psych` in place in objects from `notif.args` (9 direct sites, 6 more through `updatePanelAfterDiscard`); numbers in a nested object without `log`/`args`, so the second format can't throw and isn't shown, and the shown line is formatted before the handler. (ii) Hit 2, accepted: `notif_confirmCharacter` writes `gamedatas.players[id].color` (`Game.js:7407`) before it returns; `logInject` reads `.color` only into the coloured name's style text, which can't throw and isn't shown; nothing writes `.name`, so the player lookup can't fail. Neither is a `TODO.md` finding. (iii) clean: the formatter's side effects are span ids, the missing-translation message and console lines; the existing throw (an `@name@` missing from `gamedatas.players`) is hit by the first pass, before the handler, as today.
- **The harnesses at (d)** (headless Edge over the DevTools protocol, the scratch tree served on port 8767): `notifications.html` `summary: PASS 15/15`; `animations.html` `summary: PASS 29/29`. A Node smoke of (d) (`smoke\smoke-d.mjs`) passed.

**Input (1)'s facts** (the framework's source, `p4-4-p4-6-framework-source.txt`; `BGA_PITFALLS.md`, "Client"): (a) `notifqueue.dispatchNotification` runs a type's ignore predicate before `publish`, so an ignored notification never reaches its subscriber, legacy or promise; a synchronous ignored one ends after 1 ms (`scheduleSynchronousNotificationEnd(1)`) and isn't logged. That settles FREEZE S5. (b) `setSynchronousDuration()` with no argument is `setTimeout("endnotif()", undefined)`, the next task; `release()` ends through the promise chain (a microtask, plus `wait(1)` while `bgaAnimationsActive()`). (c) Both paths format with no catch: the legacy pass (`formatLog`, before `publish`) gives the shown line; `setupPromiseNotifications` formats again after the handler, for every notification, and shows nothing. So no new freeze path. (d) An undo (`ntf_undoRestorePoint`) re-runs `setup` on the same game object, inside a `try/catch` that calls `onGameError`, with `setupNotifications` blanked; `ntf_resetInterfaceWithAllDatas` blanks only `this.setupNotifications`. **Input (2)** (table 1013577): after Undo Climbing Card, setup's lines and no constructor or `setupNotifications` line; one `[FA notif error] faTestThrow`, one `faTestAfter`, D6's message once; two `#titlebar_extras_wrapper` (the known `TODO.md` item); the `.log` cut `faLog()`'s single message (hence the one line per event, Jonathan's addition).

**The list:** `p4-4-p4-6-playtest-v1.md`, with the coverage table and decision 9's counts written first (`p4-4-p4-6-coverage.md`).

**The playtest** (table 1 1017008: A = IndianaScones0 (the Bionic Woman), B = IndianaScones1 (Rope Gun), C = IndianaScones2 (Sendy Jammer), a spectator, and A's replay; table 2 1015818: W = IndianaScones0 (Rope Gun), Z = IndianaScones1 (the Cool-Headed Crimper); results in `p4-4-p4-6-playtest-v1-results\`, 7 consoles). **Pass:**
- **No error line, no `[FA notif error]`, no `[FA notif backstop]`, no `[FA animation fallback]` and no D6 message in any console;** every `faDurations()` line: error 0, backstop 0, late error 0. The replay reached `gameEnd`; its 7 `[FA missing element]` lines are the expected 6 plus `notif_riskShowAssets` (S13's Risk It).
- **F9 (decision 9):** every count fits the predicates. The differences from the expected counts are the deviations' (S13: `riskShowAssets` and `rollDie` +1 in every tab, `confirmAssetsForDiscardPrivate` +1 A and C, `…Public` +1 B and S; S17: 9 b instead of 9 a) and one slip in the derivation (Bomber Anchor sends `confirmAssetsForDiscardPrivate`/`Public` and `confirmPortaledge`/`Opponent`). The match and grant sums match; `updatePlayerTokenTracker` W 4, Z 2.
- **Coverage:** all 65 sent types handled. Four only in hidden tabs, declared gaps (Jonathan): `confirmSummitBeta` (S17), `automaticPortaledgeOpponent` (S10, partly missed), `confirmAssetToAssetBoard` (U11, the list's switch after the animation), `addZombie` (U17: the quit is in W's tab). Each ran through the wrapper and ended ok; only their animated branches went unseen.
- **N:** the longest call with the tab visible throughout is **9,742 ms** (`automaticPortaledge`, table 2, W's tab, move 58, U14's Gear reshuffle): under 10 s, so `HANDLER_BACKSTOP_MS` stays 20 s. It is close to the threshold; 4–5-player games weren't measured.
- **The hidden-tab holds:** 45–82 s in hidden tabs, in `automaticPortaledge`/`…Opponent` (70,844, 60,358, 68,218 and 82,459 ms) and `confirmSymbolToken`/`…Opponent` (40–50 s, S17), each awaiting `utils.discardClimbingCard()` before `release()`; the base code has the same await. The backstop's re-arm while hidden is why none was cut off (`TODO.md`; §4.3).
- **Deviations:** the F5 in C's tab after S5 (Jonathan's addition, for the card-49 item; C's page loads 2); S13 Risk It (A couldn't climb Y outright), face 3, Pack and 1 Psych given to C; S17 9 b (B lacked the Psych for 9 a); U3's extra Gear by `debug_giveAssets` (R1W needed 3 non-L cards); `debug_giveAssets` in U6, U8, U9, U10, U12, U15 (two refused) and U16; U7 watched W, not Z; in U11 Z, not W, was offered Permanent tokens; the files deployed from the scratch clone. **R-full limited** (decision of 2026-12-08, a deviation from §8.3): no 4–5 players, no forest board, not every character, no phone or dark mode, no tie.
- **Jonathan's impression** "animations seem slightly faster": unconfirmed. The CSS durations are unchanged; the only timing change is the gap between notifications (`setTimeout` 0 → a microtask).

**The rules check:** `RULES.md` p. 5 (the Rack Up: 5, 5 and 6 cards with 3 players, 5 each with 2), p. 6 and p. 13 (the end, no final Rerack), p. 7 (trade, rest, Risk It), p. 8 (Climbing Cards), p. 9 (movement, The Ledge, the Headwall's reveal), p. 10–11 (the Follow and Rerack Phases), p. 15 (the characters used). No rules finding.

**Findings:** (1) the hidden-tab holds in `discardClimbingCard` (`TODO.md`, P5.7); (2) the backstop's edge, latent: a call hidden, then shown just before N, is cut off mid-animation (`TODO.md`, P5.7); (3) a stolen flipped card lands face-down in the hand when the tab is hidden (`TODO.md`, P5.8); (4) Guidebook misshapen after 19 b in a hidden tab (`TODO.md`, P5.9); (5) the trade's discard pile snaps a different card on top (`TODO.md`, P5.4); (6) the character board jumps instead of sliding (`TODO.md`, P5.2); (7) the Headwall reveal stilted (`TODO.md`, P5.5); (8) the Crimper's unchosen card overshoots the discard pile (`TODO.md`, P5.7, T21's Crimper half); (9) the Jesus Piece closes the Climbing Card popup (`TODO.md`, P5.1); (10) the reshuffle behind The Portaledge, its first half not oversized this time (`TODO.md`, T19); (11) the final-round banner only in the tab `debug_endGameSoon` reloaded (`TODO.md`, debug only); seen again: the spectator's display-to-board snap, `portaledge_open` left on `#portaledge`; (12) a friendly quit with 2 players leaves a zombie and the game goes on, and "Are you still there?" reloads on Ok (`BGA_PITFALLS.md`); (13) T21's inventory gains five classes (`MIGRATION_PLAN.md` §4.2).

**Docs:** `DECISIONS.md`, "P4.4–P4.6: …"; `MIGRATION_PLAN.md`: P4.4–P4.6's status, files, groups, never-synchronous line, hygiene decided, ignore predicates, playtest, N and the formatting note; §1.6 (S5 settled); §4.2's T21 inventory; §4.3 (N, the re-arm's result, the formatting facts); §8.4's F9 row; `BGA_PITFALLS.md`: input (1)'s facts, the undo and `resetInterfaceWithAllDatas`, the 2-player quit, "Are you still there?"; `PROCEDURES.md`, "Playtest lists": five rules (Jonathan); `TODO.md`; `CLAUDE.md`'s "Now:" line and `DevTools.js`' row.

**List lessons:** the five rules (give a constraint's reason or leave it out; instructions for every phase the player acts in; switch to the watched tab right after the Confirm that starts the handler; G1 names the files' folder; don't call an action the only choice when others exist).

**Still open:** the hidden-tab holds and the backstop's edge (P5.7); async hygiene (each slice, §4.3.1); N for 4–5 players (P7.3's R-full); U19 (P7.3); the double card; T5.

**Next:** P5.1 (status bar and popups), the first domain slice (`MIGRATION_PLAN.md`, Phase P5).

## 2026-12-08 (P4.2–P4.3, the notifications module and the dev tools: `core/Notifications.js`, `dev/DevTools.js`, the U9 result: done)

**Step:** P4.2–P4.3 (`MIGRATION_PLAN.md`, Phase P4; full rigor), one session (continued from context summaries). **Date:** 2026-12-08. **Machine:** desktop. **Model and effort:** Opus 5.5, High. **Prompt:** [`misc/prompts/p4-2-p4-3.md`](../prompts/p4-2-p4-3.md), saved as sent. Later messages, one line each: (1) review of v1: the code passes, findings 2–5 accepted as recorded here; N14 goes in (c), with `notifications.html` in its files; a try/catch on the `faDevSnapshot` callback; list v2; (2) v2's results: table 1, U1, U2 and U4 pass; U3 and U5–U7 tested nothing, because the framework finds handlers only on an object's prototype (its source at release 261208-1537, which Jonathan supplied): decision 1's own-property rule was wrong (his); U9 is settled by that source, the wrapper is essential; the rework (the prototype shape, the harness's stub rebuilt from the source, an own-property mutant), list v3 with four list rules for `PROCEDURES.md`; `reject` and `hang` not run live; (3) the rework passes; `errorText()` for `String(error)` in (a) and N15 in (b); G1's editor-line count corrected (200, not 201, then 206 after the fix); (4) v3 passes; ESLint's one new `no-unused-vars` warning (`errorText`'s unused catch binding) is accepted as is, so `main` equals what Studio runs; these docs.

**The change** (three commits on `c403704`, in this order, each staged from its reviewed diff and `cmp`-equal to it; this `docs:` commit follows)
- **(a) `c29b962` `struct:`** (193 diff lines): new `modules/js/core/Notifications.js`: `registerNotification(type, handler, form)` (`notif_<type>` on the wrapper's prototype), `setupNotificationWrapper(game)` (one `setupPromiseNotifications({ handlers: [wrapper, …], minDuration: 1 })`), the promise and release forms, the origin, the try/catch, `[FA notif error]` and D6's message once per load, the backstop (20 s, re-armed while hidden, `[FA notif backstop]`), the registry (in flight, last 20), `errorText()`. `Game.js`: the import and one call at the end of `setupNotifications`. Nothing is registered: no game handler is wrapped (decision 5).
- **(b) `170d991` `tool:`** (516): `Game.php` `getAllDatas`: `$result['dev']` (Studio only). `UtilTrait.php`: `debug_testNotif(string $mode)`, Studio-only, no `#[Debug]`, the mode validated first, then the caller's test notification and `faTestAfter`. `Notifications.js`: the four test handlers (`throw` and `stall` wrapped; `reject` and `hang` unwrapped, on a second object's prototype) and `faTestAfter` (`dojo.subscribe`, no `setSynchronous`), only when `gamedatas.dev`. New `misc/tests/notifications.html`, N1–N13 and N15.
- **(c) `123e2cd` `tool:`** (571): new `modules/js/dev/DevTools.js` (`faSnapshot()`, `faCheck()`, `faLog()`; the `faDevSnapshot` check in a try/catch). `Game.js`: `setAnimationDevChecks(true)` and the dynamic import, only when `dev`; `data-fa-hideable` on the three `#crimper_display` builds (one in `notif_confirmCharacter`, its only body change). `UtilTrait.php`: `debug_snapshot()`. `Animations.js`: the dev checks and `[FA hideable]`, the listener, the fallback warnings since load. `Notifications.js`: the listener. The `.tpl`: `data-fa-hideable` on `#portaledge` and `#climbing_slot`. `animations.html`: C25–C29. `notifications.html`: N14.
- **Counts** (code only): the prompt's table matched at `c403704`, but for `notif_*` definitions in other client files: 1, not 0 (finding 2). At (c): every legacy row in `Game.js` unchanged (66, 60, 76, 15; 66 `notif_*`); `setupPromiseNotifications` 1 (`Notifications.js`); `showMessage(` 1 more (`Notifications.js`); dynamic `import(` 1 (`Game.js`' `setup`); `dojo.subscribe(` 2 outside `Game.js` (`faTestAfter`, `faDevSnapshot`); 2 test `notif_` definitions in `Notifications.js`.
- **Static checks** (all passed; scripts in `p4-2-p4-3-harness\`): each commit's file set; `node --check` on `.mjs` copies at (a), (b) and (c); `php -l` and `technique_matching.php` after (b) and (c); the 144 legacy registration lines (with the template comments) identical and in order at each commit, every `notif_*` body identical (but the one attribute at (c)); every `setupPromiseNotifications` call passes `handlers` without the game; both debug functions start with the Studio check and validate before sending; the production path, by reading: (a)'s module code and one call with an empty wrapper, `dev: false`, the attributes and the listener null checks, nothing else; the wrapper's function can't throw before it returns its promise; undefined names: only the known globals.

**The harnesses** (headless Edge 158 over the DevTools protocol, `p4-2-p4-3-harness\cdp-run.js`; Jonathan's Chromium runs agree): `notifications.html` at (b) `summary: PASS 14/14`, at (c) `summary: PASS 15/15`; `animations.html` at (c) `summary: PASS 29/29`. The stub's `setupPromiseNotifications` is rebuilt from the framework's source (release 261208-1537), and every case's notification goes through it. **Mutants** (on the 13-case (b)): the catch dropped `summary: FAIL 5/13: N2, N3, N4, N10, N13`; the hidden re-arm dropped `summary: FAIL 1/13: N6`; the once-per-load guard dropped `summary: FAIL 1/13: N4`; a plain object with own-property functions as the wrapper `summary: FAIL 13/13: N1, N2, N3, N4, N5, N6, N7, N8, N9, N10, N11, N12, N13`. N15 without `errorText()`: `summary: FAIL 1/14: N15`. **The v1 harness** passed 13/13 with the own-property wrapper: its stub called the wrapper's functions directly, encoding the same guess as decision 1.

**Decision 8's facts** (by reading): all kept: Water and Psych (`#water_num_<id>`, `#psych_num_<id>`), hand count (`#hand_num_<id>`; `#hand_counter_<id>` holds only the cards being animated), rope (`#rope_num_<id>`), score (the panel's score counter, `bga.playerPanels.getScoreCounter(id)`), the round (`#round_tracker`) and the state name (`gamedatas.gamestate.name`, kept by the framework). None dropped.

**The lists.** v1 (reviewed, not played). v2: table 1, 2 players and a spectator, replayed (S1–S5); table 2, 2 players resting (U1–U7). v3 (after the prototype fix): one table, only `Notifications.js` deployed, the wrapped tests in Z's tab. Expected lines written first (`p4-2-p4-3-playtest-expectations.md`, `-v3-expectations.md`).

**The playtest** (v2: table 1 1013947, W = IndianaScones0 (Phil), Z = IndianaScones1 (the Bionic Woman), and Z's replay; table 2 1014857, Z = IndianaScones0 (The Dirtbag), W = IndianaScones1 (Rope Gun); v3: table 1010667, Z = IndianaScones0, W = IndianaScones1; results in `p4-2-p4-3-playtest-v2-results\` and `p4-2-p4-3-playtest-v3-results\`). **Pass:**
- **G1:** sizes and editor lines as listed, both times; `[FA dev] tools loaded` in every tab.
- **Table 1 (S-smoke):** nothing out of the ordinary; F5 during the rest and in `climbOrRest` restored The Portaledge and the title; the "Debug warning" and the final-round banner in all tabs. **The replay** reached `gameEnd`, with `[FA dev] tools loaded` and the 4 expected `[FA missing element]` lines (two in `notif_confirmCharacter`, two `notif_confirmYourRequirements`).
- **U2:** `debug_snapshot` gave `[FA check] no differences` in both seats; `faSnapshot()` matched Z's tab.
- **U4 (F1):** one `[FA animation fallback]` (`portaledge_close`, "not rendered") in W's visible tab, the first valid count since P4.1, matching 2026-10-14; `faSnapshot()` with no pending wait and the warning listed; `faLog()` with the fallback.
- **The `[FA hideable]` inventory** (for P5, T21): under `#portaledge`, `portaledge_open`, `portaledge_close`, `asset_portaledge_to_counter`, `asset_portaledge_to_display`, `flip_transform`; under `#climbing_slot`, `climbing_card_to_slot`, `climbing_card_slot_to_display`; `#crimper_display` not seen (no Crimper). "Hidden now: yes" only in F1: `asset_portaledge_to_counter`, `portaledge_close`.
- **v3, U9 and D6** (Z's tab): `throw`: one `[FA notif error] faTestThrow`, D6's message once (black on white at the top, not in the log), then `faTestAfter`'s log line and console line; Rest went through. `throw` again: the error line, no message, `faTestAfter`. `stall`: `[FA notif backstop] faTestStall | … | form: release | still pending after 20003 ms | pending waits: none` (the release form's first live run; about 18 s by Jonathan's feel), then `faTestAfter`. `faLog()`: notif-start ×3, notif-error ×2, notif-backstop ×1, with the animation, state and title events. W's tab: its load lines only.
- **Deviations:** three tables over two runs (v2's two, v3's one), not one playtest; v3 re-ran only the wrapped tests. U3 and U5–U7 tested nothing (the own-property wrapper; `debug_testNotif("throw")` with quotes was refused, `Invalid mode "throw"`); `reject` and `hang` were never run live (Jonathan: the source settles them).
- **Gaps:** U9's `reject` and `hang`, settled by reading the source, not by play. N is measured once (20,003 ms); its calibration is P4.4–P4.6's.

**U9's result:** the framework's `setupPromiseNotifications` (release 261208-1537) ends a notification only in `Promise.all(...).then(...)`, with no catch and no time limit: a rejection, a hang or a throw stops the queue. **The wrapper is essential.** A legacy-registered notification after a promise-registered one is handled in order. The log line is formatted after the handler, outside the wrapper (a P4.4 note).

**The rules check:** `RULES.md` p. 5 (the Rack Up, 5 cards each with 2 players), p. 6 (`:175`, the end), p. 7 (`:207`, `:230`), p. 8 (`:251`), p. 9 (`:298`), p. 11 (`:379`, the Rerack), p. 13 (no final Rerack), p. 15 (Phil's and the Free Soloist's extra Asset). No rules finding.

**Findings:** (1) decision 1's own-property wrapper registered nothing (`DECISIONS.md`, `MIGRATION_PLAN.md` §1.6 and §4.3, `BGA_PITFALLS.md`); (2) `Utils.js:1948` defines `notif_confirmRequirements`, a helper, not a handler (entry only); (3) B1's lines at `c403704` are `:753` and `:787`, not `:752` and `:781` (`MIGRATION_PLAN.md` §4.1, §5.4); (4) `debug_goToState` has no `#[Debug]` attribute (entry only); (5) the hand count is `#hand_num_<id>`, the score and state not read from the page (above); (6) `String(error)` throws for a value with no prototype and left the call unresolved: fixed in (a) (`errorText()`, N15); (7) a debug-menu argument arrives with its quotes (`BGA_PITFALLS.md`); (8) the double card, two Slab cards at once (U7; `TODO.md`).

**Docs:** `DECISIONS.md`, "P4.2–P4.3: …", and D6's approved wording; `MIGRATION_PLAN.md`: P4.2's and P4.3's scope and files, status, P4.4–P4.6's N and the formatting note, §1.6, U9, the new U19 (P7.3), §4.2's rule 7, §4.3, §4.4, B1's lines, the P5.1 row and P6.2; `BGA_PITFALLS.md`: `setupPromiseNotifications` from the source, the dynamic import, debug-menu quotes; `PROCEDURES.md`, "Playtest lists": tabs, not windows; what to write down; counts in full; no quotes in debug-menu arguments; `TODO.md`; `CLAUDE.md`'s "Now:" line and the `Game.js`, `core/Animations.js`, `core/Notifications.js` and `dev/DevTools.js` rows.

**List lessons:** the four rules above; and a harness stub must do what the framework does, read from its source where the docs are silent, or it tests the same guess as the code.

**Still open:** N's calibration (P4.4–P4.6); the formatting gap (P4.4); U19 (P7.3); the double card (no step yet); P4.1's unexplained 8 in F2's rest; T5.

**Next:** P4.4–P4.6 (every handler behind the wrapper, release form; R-full).

## 2026-12-08 (P4.1, the Animations module: `modules/js/core/Animations.js`, rule 6 and hook errors as a fix, the harness: done)

**Step:** P4.1 (`MIGRATION_PLAN.md`, Phase P4, its first step), one session (continued once from a context summary). **Dates:** 2026-12-07 (start check, reading, the three changes, static checks, the harness, list v1) and 2026-12-08 (results, docs). **Machine:** desktop. **Model and effort:** Opus 5.5, High. **Prompt:** [`misc/prompts/p4-1.md`](../prompts/p4-1.md), saved as sent. Later messages, one line each: (1) there is no decision 10: the prompt's references to it mean its "The playtest" section; C24 accepted as it is, with its consequence recorded (below); Jonathan's Chromium run of the harness gives the same two summary lines; (2) the results pass, with his review of the logs: the hidden-tab rule for `PROCEDURES.md`, T5 kept, T12 deleted, four `TODO.md` items, then these docs.

**The change** (three commits on `d43e1b1`, in this order, each staged from its reviewed diff and `cmp`-equal to it; this `docs:` commit follows)
- **(a) `e04797d` `struct:`:** new `modules/js/core/Animations.js`: `moveToNewParent`, `getStackingContextRoot` and `animationPromise`'s `'anim'` path as `animate(element, className, { hooks, params, destroy, keepClass })`, verbatim apart from the names (decision 1, `DECISIONS.md`, "P4.1: …"); resolves `{ ok: true }` or `{ ok: false, reason }`; the registry (`setAnimationOrigin`, `pendingAnimationWaits`); `'trans'` dropped. `Utils.js`: the import, `initAnimations(game);` in place of the constructor's tracker, the 372-line block replaced by the two delegators.
- **(b) `6a56899` `fix:`:** `core/Animations.js` only, four hunks: the `before` try/catch (an error settles at once without the class), the `after` try/catch (`after_error`), the merged resolve reason, and the `animationend` filter `event.target === ele` (rule 6).
- **(c) `e89e8bb` `tool:`:** `misc/tests/animations.html`, 24 cases (C1–C24), not deployed.
- **Counts** (code only): the prompt's table matched at `d43e1b1`. After (a): `Game.js` byte-identical; `Utils.js` `active_zIndex_map` 0, `getStackingContextRoot` 0; `moveToNewParent` 24 (the extra one is the import alias).
- **Call sites** (by script, at the base and after (a)): 203 (146 calls, 57 binds), all `'anim'`; `func`: 105 `this.utils.moveToNewParent()`, 75 `null`, 21 `this.moveToNewParent()`, 1 `self.moveToNewParent()`, 1 `{ after }` (`roll_die`); 127 `moveToNewParent` calls, none with arguments; bind `thisArg` 51 `null`, 6 `this`; direct calls 103 awaited statements, 42 bare statements, **1 assigned**: `card_anim` (`Utils.js:2953` after (a)), later only awaited, so the value is still not read; binds go to `.push` (56) or `.unshift` (1), consumed by `Promise.all(arr.map(f => f()))`; no `.then` callback takes a parameter. CSS: 84 literal classes (196 sites) and 7 variable sites (8 values), each with its own rule on the element; no infinite animation.
- **Static checks** (all passed; scripts in `p4-1-harness\`): each commit's file set; the reverse map (`moveToNewParent` base `:21–223` = module `:39–241`, `getStackingContextRoot` `:361–390` = `:377–406`, two lines differ by trailing whitespace only; `animate`: 116 common lines, a whitelist of 14 added and 19 removed lines, the removed ones the old signature, the `'anim'` test, `resolve();`, the old `complete` lines and the `'trans'` branch); `Utils`' method set 102 → 101 (only `getStackingContextRoot` gone; the delegators keep names and parameters); no `this` in the module or the delegators; `node --check` at (a) and (b); TypeScript's undeclared names: only `$`, `dojo`, `CSSAnimation` and browser globals.
- **Choices:** `visibleAtStart` is measured at the one-frame check, not when the class is added (that would force a style recalculation there); the `moveToNewParent` delegator passes its full parameter list (the `...args` form changed the method's parameters); `elementPath` repeats the warning's path loop, and the fallback keeps its own verbatim.

**The harness** (`misc/tests/animations.html`, served from the repo root with `py -m http.server`): at (b) `PASS 24/24`, at (a) `FAIL 5/24: C15, C16, C18, C19, C24`, in my runs (headless Edge 158 driven through the DevTools protocol, `p4-1-harness\cdp-run.js`, about 10.5 s; three runs at (b), two at (a)) and in Jonathan's Chromium run. `--dump-dom` dumped the page at the load event, before the cases ran, even with `--virtual-time-budget=40000`, so it was not used. **The 2026-10-14 harness was not found:** no file in the work folder outside the repo, zips included, holds it (only old source copies, logs and docs contain the search strings). **C24:** at (a) the child's bubbling `animationend` settles the wait at the child's end (277 ms, `{ ok: true }`, no warning); at (b) it is ignored, and nothing checks again when the child ends, so the backstop armed at the frame check (the remaining time plus 1 s) settles it at about 1415 ms with one "no animationend within 1400 ms" warning. Accepted (Jonathan): if such a warning shows in normal play, the fix is a re-check on a descendant's `animationend`, settling without a warning once nothing is left running; not added now.

**The list.** v1: table 1, 2 players, replayed (stack `10,52,5`; T5 in the climber's tab, T12 in the other's; `debug_endGameSoon(W)`; F13); table 2, 2 players, W the Cool-Headed Crimper (`debug_setAvailableCharacters("10,1,3")`, stack `10,44,49`): F2 trade, F2 rest with F1, F8, F6, F7, T20. The expected warnings per step were written first (`p4-1-playtest-expectations.md`).

**The playtest** (table 1 1010237: Z = IndianaScones0, the Bold Brit, first in round 1; W = IndianaScones1, Rope Gun; and its two replays; table 2 1017337: Z = IndianaScones0, W = IndianaScones1, the Crimper; list v1; results in `p4-1-playtest-v1-results\`: `p4-1-playtest-v1-results.txt`, 70 lines; `1-IndianaScones0.log` and `1-IndianaScones1.log`, 306 and 317 lines; `2-IndianaScones0.log` and `2-IndianaScones1.log`, 125 and 180; `replay-IndianaScones0.log` and `replay-IndianaScones1.log`, 570 and 379). **Pass:**
- **G1:** both sizes as listed.
- **Table 1** (P1 Roger's Roof, P2 Corrugation Corner, P3 Dinkus Dog, T Slab): no `[FA animation fallback]`, no `[FA animation error]` and no console error in either tab. W's Asset Board held 1 Slab after P2 and 4 after P3; W took the Slab token, shown on W's board in both tabs. The "Debug warning" line and the final-round banner in both tabs.
- **T5: still seen** (S4, W's tab: the cards paying for P2 flew under the cards below them in the hand). Rule 6 is not its cause; `TODO.md` keeps it (P5.3).
- **T12: not seen**, in Z's tab (a 250 ms animation, hard to judge, Jonathan) or in W's replay ("confident they are correct with respect to z-index, not snapping at the end, and the correct card ending up on top"). Taken as fixed by rule 6 **[inferred]**: deleted from `TODO.md`, to be reopened if it comes back.
- **Replays (F13):** both reached `Entering state: gameEnd`, no fallback, no error. `[FA missing element]`: Z's seat 3, W's 4, the expected ones (two in `notif_confirmCharacter`, one per climb from that seat).
- **Table 2,** each flow continuing: F2's trade 3 warnings in Z's tab (`flip_transform`, `asset_portaledge_to_display`, `portaledge_close`), none in W's; F2's rest **8 in Z's tab where 9 were expected** (4 drawn cards: two each plus the close), **unexplained** (Jonathan's count; no stop); F6 1 (`climbing_card_slot_to_discard`, "not rendered", in `crimperClimbingCards`, Z's tab); F7 0 (none in `climbingCard`; the Climbing Card reappeared in place, then flew to the discard pile); F8: The Portaledge closed at the token click in W's tab and came back at the token's Confirm (fading in place, not sliding in: Jonathan doesn't mind), W's tab 0. **T20:** 16 in Z's tab, the climber's: 2 × "animation cancelled (element removed)" (`portaledge_reshuffle_R` and `_L`) and 14 × "element is not in the document" (`portaledge_reshuffle_R`, two runs of 7), state `selectOpponent`: the double refill, one warning per fallback, consistent with the legacy race; the Gear stack shows a card again.
- **Deviations:** table 1 began with two extra rounds in which both players rested (Jonathan; the turn order and every check are unaffected). Table 2: Bomber Anchor was first given to Z by mistake, and moved to W with more debug calls; Z's console starts at that reload, so U2's 3 and U3's 8 are Jonathan's counts, not logged. W's rest took 5 non-Gear cards (Water and Psych at their maximum).
- **Gaps:** a tab that is hidden when a notification arrives runs no animation (`shouldAnimate()`), so three zero counts tested nothing: W's tab in U3 (F1), Z's tab in F8 (the watcher's expected `portaledge_open` warning) and W's tab in T20. No rerun (Jonathan): the harness's C7 and C8 and the live F2 and F6 fallbacks cover the module's paths. The list's "the Gear stack shows 2" was wrong: each Portaledge stack shows a single card back.

**The rules check:** `RULES.md` p. 5 (`:113`, the starting Water and Psych), p. 6 (`:165`, a rester's 5 Assets), p. 7 (`:230`, trading 3 cards of one type for 1 from The Portaledge), p. 9 (`:302`, a touching Pitch, sideways allowed: P3 beside P2), p. 10–11 (`:355`, 4 cards of one type for a Permanent Asset), p. 13 (the end, no Rerack), p. 15 (`:555`, the Crimper's two Climbing Cards). No rules finding.

**Findings** (filed in `TODO.md`): T5 still seen (P5.3); the card-49 race seen again, with Jonathan's fix direction (deal the two draws one after the other, the refill in between; P5.4); `#portaledge` keeps `portaledge_open` after it closes (P5.4); the T21 symptoms seen again (U2, U3, U4); each Portaledge stack shows one card back ("Planned improvements", a P5.4 candidate). Entry only: after Bomber Anchor's Confirm, The Portaledge fades in where it is instead of sliding in (Jonathan doesn't mind it).

**Docs:** `DECISIONS.md`, "P4.1: the Animations module; …"; `MIGRATION_PLAN.md`: P4.1's harness, playtest as run and status, §4.2 (`hooks`, hook errors, `'trans'`, rule 6 done and its consequence, rule 7's and rule 8's owners, rule 9's sentence, the harness), P4.3's scope and files (rule 7's marker half), §8.4's T5, T12 and T20; `PROCEDURES.md`, "Playtest lists": a warning count is valid only in a visible tab; `TODO.md`; `CLAUDE.md`'s "Now:" line and the `Utils.js` and `core/Animations.js` rows.

**List lessons:** (1) check that each tab whose warnings are counted is visible when the notification arrives: two windows side by side (now in `PROCEDURES.md`); (2) each Portaledge stack shows one card back, so a list can't ask for a stack's count.

**Still open:** the unexplained 8 of F2's rest; the three untested hidden-tab paths (F1's watcher, F8's watcher, T20's other player); T5; rule 7 (P4.2–P4.3, P5); rule 8 (the first P5 slice that calls `animate()` directly); the card-49 race (P5.4).

**Next:** P4.2–P4.3 (the notifications module and the dev tools; rule 7's marker and dev-only warning).

## 2026-12-07 (P3.5, the switch to ES modules: `modules/js/Game.js`, `Utils.js` and `core/Log.js`: done)

**Step:** P3.5 (`MIGRATION_PLAN.md`, Phase P3, its last step), one session. **Date:** 2026-12-07. **Machine:** desktop. **Model and effort:** Opus 5.5, High. **Prompt:** [`misc/prompts/p3-5.md`](../prompts/p3-5.md), saved as sent. Later messages, one line each: (1) why VS Code opened on its own: one harness call ran `Code.exe` without `ELECTRON_RUN_AS_NODE=1`; every call since goes through `p3-5-harness\node.sh`, which sets it; (2) the code passes with no changes (Jonathan applied both diffs to a fresh clone of `0a20d10` and got the blobs in their index lines; an independent conversion of (a) equals (b) except the whitelist lines; ESLint with `sourceType: "module"` gives the base's counts per rule, only the three known reads); list v2: table 1 played to the end and the finished game replayed, as in P1.3, P1.4 and P2.2; (3) the results pass; two findings for `TODO.md`, two list lessons; these docs.

**The change** (two `struct:` commits on `0a20d10`, each staged from its reviewed diff and `cmp`-equal to it; this `docs:` commit follows; the stash is untouched)
- **(a) `be907ae`:** decision 1 (`DECISIONS.md`, "P3.5: members through `bga.gameui`; …"). `firstascent.js`: `getActivePlayerId(` 18, `checkAction(` 2, `clienttranslate_string(` 2, `disconnect(` 1 → `this.bga.gameui.X`; `utils.js`: `getActivePlayerId(` 4, `instantaneousMode` 1, `tooltips` 6 → `game.bga.gameui.X`. 23 + 11 changed lines.
- **(b) `c5de578`:** both `git mv`s (Git: renames at 98% and 97%) and the switch: `export class Game` / `export class Utils`; 147 + 100 member starts (`name: function (…) {` → `name(…) {`, `async` in front) and 150 + 102 closers (`},` → `}`); `constructor(bga)`; the imports (`./Utils.js`, `./core/Log.js`, `importEsmLib('bga-autofit', '1.x')`); `this.gamedatas = gamedatas;` first in `setup`; `new Utils(this)`; the two `[FA P3.5]` console lines. New `modules/js/core/Log.js`: `installLogHooks(game)`, the aspect hook with `bga.gameui` and `bga.gameui.format_string_recursive` pointed at the game's. `Game.js` +309/−314, `Utils.js` +204/−207, `Log.js` 13 lines.
- **Counts** (code only, comments and strings blanked; `p3-5-harness\counts5-table.md`), `firstascent.js`/`utils.js`: every count in the prompt's table matched at `0a20d10`. `gamedatas` 354 is on `this`; 2 more are on the captured `game` local of `initRedoSB` and `finishRedoSB` (`:6910`, `:6925`), unchanged. After (a): the six members 0 on `this`/`game`, the same counts through `bga.gameui`; `closeCharacterPopup` 2, unchanged. `function` 189/126 → 40/25 after (b) (the 147 + 100 members, the two `define` factories and the aspect callback). `inherited`, `arguments`: 0. The prompt's "`gamestate.name` 23 times" is 23 uses of `gamedatas.gamestate`: 21 reads of `.name`, a guard (`utils.js:285`) and the `descriptionmyturn` write (`firstascent.js:5086`). The 66 `dojo.subscribe` are in code (2 more are commented out); every name they give is a `Game` method.
- **Static checks** (all passed; scripts in `p3-5-harness\`; VS Code's bundled Node v22.17.0): each commit's file set. (a): `node --check`, plain and with `'use strict';` prepended; the reverse map gives the base byte for byte; all 34 sites sit in method bodies (some inside arrows), and no method holding one is passed unbound (`.bind(this)`, `dojo.subscribe(…, this, …)`, arrows); TypeScript's undeclared names unchanged. Members taken from an object the files don't define: at the base `bga`, `gamedatas`, the six and `closeCharacterPopup` (and the Jumar check's `this.player_id`); after (b) only `closeCharacterPopup` and the Jumar check. No `bga.gameui` call passes a string naming a `Game` method, an unbound method or a `function` using `this`. Of `GameGui`'s members in `bga-framework.d.ts`, the class defines `setup`, `onEnteringState`, `onLeavingState`, `onUpdateActionButtons` and `format_string_recursive`, and assigns `bga` and `gamedatas`; none of its other fields. (b): `node --check` on a `.mjs` copy of each file; the reverse map (`: function`/`: async function` with the base's spacing, each comma, and the whitelist) gives (a) byte for byte; the changed lines are exactly the starts, the closers and the whitelist (12 + 2 lines); undeclared names: the three known reads, plus `dojo`, `$`, `_`, `importEsmLib`, `importDojoLibs` and browser globals. No mutation test.
- **Stop rules:** none fired. Every line number in the prompt is right.

**The lists.** v1: table 1 through round 2, replayed with "replay from this move" in the live table; table 2. v2 (Jonathan's review): table 1 played to the end (`debug_stackClimbingDeck("44,19,10")`; `debug_endGameSoon(Z)` in round 3) and the finished game's replay from each seat, in P2.2 B4's form. It also closed v1's two gaps: the objective names in final scoring (the `log=true` branch of `personalObjectiveTooltip`) and `gameEnd`'s F5.

**The playtest** (table 1 1010166: Z = IndianaScones0, first in round 1; W = IndianaScones1; and its two replays; table 2 1018076: four players and a spectator; list v2; results in `p3-5-playtest-v2-results\`: `p3-5-playtest-v2-results.txt`, 59 lines; table 1's `1-IndianaScones0.log` and `1-IndianaScones1.log`, 445 and 384 lines; table 2's four player logs and `2-spectator.log`, 130, 167, 180, 213 and 213; `replay-IndianaScones0.log` and `replay-IndianaScones1.log`, 300 and 270). **Pass:**
- **G1:** `[FA P3.5] setup: gamedatas preset false | same as bga.gameui.gamedatas true`, then `[FA P3.5] setupNotifications`. Each of the 36 page loads in the ten consoles, replays included, printed one constructor line and each `[FA P3.5]` line once, with those values (U10, U11; the framework doesn't call `setupNotifications`).
- **Table 1:** F5 in `characterSelection`, `drawAssets`, `climbOrRest`, `climbingCard` (Second wind), `selectPortaledge`, `resting` and at the end-of-game screen: each title bar and screen unchanged. The objective cards' tooltips (S1). Every name in the log lines with its tooltip and coloured player names, before and after F5 (S2, S4). Hangry partner: "Select an opponent to gain Guidebook [IndianaScones0] [Confirm]" (the `descriptionmyturn` write and `updatePageTitle` on the shared `gamedatas`); Guidebook reached Z. The "Debug warning" line and the final-round banner in both tabs; final scoring's objective names with tooltips (badly laid out, below).
- **Replays:** both reached `gameEnd`. `[FA missing element]`, the expected F13 ones: Z's seat 4, W's 3 (two in `notif_confirmCharacter`, "no #asset_board_N | board created" and "no .character_placeholder | step skipped"; one `notif_confirmYourRequirements` "no .selected_pitch | step skipped" per climb from that seat).
- **Table 2:** the forest board, the hands and the four panels in every tab, the spectator's included (U11); Second wind a: Psych 2/6/5/4 → 3/6/6/5 in S's tab (6 is the maximum); the log formatted, with tooltips, in S's tab; F5 in one player's tab and in S's, unchanged.
- **Consoles:** no game error, no `[FA animation fallback]`; only the five `Permissions-Policy` header lines per load.
- **Deviations:** S2: Z couldn't pay for P1, The Fickle Finger of Fate, and no bottom-row Pitch without Water was payable; Z (5 Water) pressed Undo Pitch and climbed Corrugation Corner (1 Water), keeping Water for Second wind (Jonathan: it doesn't affect the step). P2 was Roger's Roof, P3 Bee Sting Corner. The title-bar hovers of S2 and S4 were no checks: names in the title bar never carry tooltips (Jonathan). New Rubber, kept by W, was used automatically: the Follow Phase's technique matching (`Game.php:5944–6070`), as designed.
- **Gaps:** none.

**The rules check:** `RULES.md` p. 5 (`:113`, each player's one Water cube and one Psych cube start in the white starting box on their Character Mat, which differs by character: Z started at 5 Water, and table 2's Psych ran 2 to 6; the 2-player draw of 5), p. 7 (the first Pitch on the bottom row; climbing, resting, trading in), p. 9 (moving to a touching Pitch, not one another climber is on), p. 11 (the Rerack: 3 cards, a rester's 5 Assets from The Portaledge), p. 13 (the end, with no Rerack), p. 15 (Phil's die, the Crimper's two cards). No rules finding.

**Findings** (filed in `TODO.md`, "Client bugs"; cause not known: BGA's front-end release 261207-1539 or the switch): the log's personal objective tooltips overlap the card art (S5; P5.13); in W's replay, a rest's Portaledge cards land in display slots shifted left (P8). Seen again: the Portaledge double card (Arm Bar, after Z's rest in S4). `TODO.md`, "Planned improvements", also has decision 10's two items: whether to drop the aspect hook (P5.13); the `[FA P3.5]` lines go in P7.

**Docs:** `DECISIONS.md`, "P3.5: members through `bga.gameui`; …"; `MIGRATION_PLAN.md`: P3.5's scope, playtest and status, §1.4's and §1.5's results, U10–U13, the P5.1 row (`getActivePlayerId`, `checkAction`); `BGA_PITFALLS.md`, "Client", the ES-module facts; `CLAUDE.md`'s "Now:" line and the two client rows.

**List lessons:** (1) pick the route's first Pitch from the hand the climber holds after the Rack Up: the rest of it is drawn at random; (2) names in the title bar never carry tooltips, so "hover the names in the title bar" checks nothing.

**Still open:** the two findings; U15 (minification, P7.3); the API switches (P5.1); everything under P3.4's "Still open".

**Next:** P4.1 (the Animations module, `modules/js/core/Animations.js`).

## 2026-12-07 (P3.4, framework calls through `this.bga` part 2, action-button handlers as callbacks: done)

**Step:** P3.4 (`MIGRATION_PLAN.md`, Phase P3), one session (continued once from a context summary). **Dates:** 2026-12-06 (start check, reading, the two changes, static checks, lists v1 and v2) and 2026-12-07 (results, docs). **Machine:** desktop. **Model and effort:** Opus 5.5, High. **Prompt:** [`misc/prompts/p3-4.md`](../prompts/p3-4.md), saved as sent. Later messages, one line each: (1) keep `(evt) =>` and its 30 `no-shadow` hits, no rename; both diffs approved (Jonathan applied them to `8f752b5`, checked the reverse maps, counts and sizes, and ran real ESLint: it differs from the base only by those 30 hits); list v2 with three changes (L in A0 with `debug_stackAssetDeck`, A5's guard, A2's first-stage Undo Trade); one new `RULES_CHECK.md` item for Rope Gun's ability text; (2) the results pass; lines 40–41 of the results have their labels swapped; A3's Gear icon is a recording error if the code can draw only the selected type (it can); the two display problems go to `TODO.md` (P5.1, P8), then these docs.

**The change** (two `struct:` commits on `8f752b5`, each staged from its reviewed diff and `cmp`-equal to it; this `docs:` commit follows; the stash is untouched)
- **(a) `64c6310`:** decisions 1, 2 and 4 (`DECISIONS.md`, "P3.4: calls through `this.bga.gameui`; …"). `firstascent.js`: `addActionButton` 80, `removeActionButtons` 18, `confirmationDialog` 4, `showMessage` 1, `updatePageTitle` 1 → `this.bga.gameui.X(`; `this.notifqueue` 152 → `this.bga.gameui.notifqueue`; the 8 `restoreServerGameState()` calls → `this.restoreActionBar()`, a new method after `onUndoSummitBeta` (a comment and one line: `this.bga.gameui.restoreServerGameState();`). `utils.js`: `addActionButton` 4 and `removeActionButtons` 2 → `game.bga.gameui.X(`. 264 + 6 changed lines, 6 inserted.
- **(b) `e7c6719`:** decision 3. The 69 method-name handlers → `(evt) => this.onX(evt)` (66) and `(evt) => game.onX(evt)` (3, `utils.js:3100`, `:4319`, `:4332`). The 15 handlers already functions (11 arrows, 2 `dojo.hitch`, `closePopup`; 1 in `utils.js`) unchanged.
- **Counts** (code only, comments and strings blanked; `p3-4-harness\counts4-table.md`), `firstascent.js`/`utils.js`: every count in the prompt's table matched at `8f752b5` (the plan's 153 for `notifqueue` is 152; the 2 restore sites in `dojo.hitch(this, …)` callbacks are in `onTrade` and `onConfirmTradeResources`, both hitched to the game). After (b): zero `this.`/`game.` uses of the six legacy calls and of `notifqueue`; the same counts through `bga.gameui`; `restoreServerGameState` once, in the helper; `restoreActionBar(` 8; string handlers 0; `function` 188 → 189 (the helper). One exception, a comment: the commented-out `this.notifqueue.setSynchronous( 'cardPlayed', 3000 )` (`firstascent.js:7149` after (b)).
- **Static checks** (all passed; scripts in `p3-4-harness\`; VS Code's bundled Node v22.17.0): each commit's file set is exactly the two files; `node --check`, plain and with `'use strict';` prepended, after each commit. (a): the reverse map gives the base byte for byte, minus the helper's 6 lines. (b): the reverse map gives (a) byte for byte (66 + 3 changed lines); all 69 names are methods of the game (150 methods with the helper; 44 distinct names), none takes more than one parameter or reads `arguments`. `this`: of the 265 `bga.gameui` sites after (a) (the 264 and the helper's), 261 are in `name: function` methods, 2 in the shorthand `onSummitBetaLuckyChalkbag` and 2 in hitched callbacks, none elsewhere; no method holding a site is passed unbound. ESLint is not installed: a stand-in (TypeScript's "Cannot find name" for `no-undef`, its own scope walk for `no-redeclare` and `no-shadow`) found no change from the base to (a), and 30 new `no-shadow` `evt` hits in (b), in 13 methods whose own parameter is `evt` (the base already has 5 such). Jonathan's real ESLint agrees. No mutation test.
- **Stop rules:** none fired (every receiver is the game object; every name resolves).
- **Line numbers:** the prompt's `restoreServerGameState` doc lines `:186–188` are `:188–190`. The others are right.

**The lists.** v1: one table, two players: the five no-transition flows, Undo Token, Lucky Chalkbag and the four dialogs, each by its read code path. v2 (Jonathan's three changes): L (Face) in A0, with `debug_stackAssetDeck` putting 5 Gear on top for Z; A5's Slab-token guard fires only if W was offered T in neither A3 nor A5; A2's first-stage Undo Trade, with its title bar.

**The playtest** (table 1016946: Z = Rope Gun, IndianaScones0, first in round 1; W = Young Prodigy, IndianaScones1; no spectator; list v2; results in `p3-4-playtest-v2-results\`: `p3-4-playtest-v2-results.txt`, 88 lines, and `IndianaScones0.log`, 578 lines, and `IndianaScones1.log`, 598 lines). **Pass:**
- **A1, Z's risk:** Lucky Chalkbag (the shorthand method's two buttons): "Reroll Risk Die? [Confirm] [Undo Token]"; Undo Token restored "[Continue]" with the token still selectable. The Risk It dialog unchanged, Cancel restored the bar, then the reroll and the climb (forced 2, then 1). Hangry partner b: the token choice, then `updatePageTitle`'s "Select an opponent to gain Guidebook [IndianaScones1] [Confirm]"; Guidebook reached W.
- **A2, W's flows:** Undo Trade at both stages restored "You must choose a Pitch, Rest, or Trade Assets [Confirm] [Rest] [Trade]", the Crack cards back in hand; after the trade both tabs right (W's own bar, Z's "IndianaScones1 must choose…"; lines 40–41 of the results have the tabs' labels swapped, Jonathan); the log's card tooltip; Rerack: Undo Token removed the discard box and restored the bar, then Hand Jam and Arm Bar; Energy Drink 4/4 → 5/5; P1's "[Climb] [Trade] … [Undo Pitch]", Undo Pitch restored the bar.
- **A3–A5:** the Permanent Assets dialog for W's Slab token, unchanged; Simul Climb (hand 9 → 12) and Bomber Anchor, both bars restored, the log lines right; in A5 W declined Slab: "You will gain no Tokens".
- **A6:** Z's "[Bail] [Rest] [Trade] No available Pitches", the same after F5; the Bail dialog (its icons overlap the text, below), Z 4/3 → 3/2, the log line right; the Rest dialog unchanged, Cancel restored W's bar; resting "You must choose 5 resources to take [Confirm] 0/5", the same after F5.
- **Consoles:** no game error, no `[FA …]` warning, no `${…}`; only the `Permissions-Policy` header lines. Both load front-end release 261207-1539.
- **Deviations:** `debug_stackAssetDeck("22,23,24,25,26")` was refused for card 25; `"22,23,24,26,27"` was accepted (all Gear). No `debug_giveAssets` was needed in A2, A4 or A5. A3's dialog was written down as "You will gain (gear)": `onConfirmPermanentAssets` takes the type from the selected icon's id, and only Slab icons were offered, so it is a recording error (Jonathan's ruling).
- **Gaps:** `showMessage` (only for a missing translation); the `removeActionButtons` calls in the notification handlers for the Crimper, sunny Pitch, Jesus piece, retract Risk Die and Spider Stick.

**The rules check:** `RULES.md` p. 5 (the 2-player draw of 5), p. 7 (resting, trading in, Risk It), p. 8 (Summit Beta tokens: Lucky Chalkbag, Rerack, Energy Drink, Simul Climb, Bomber Anchor), p. 10–11 (Permanent Assets; the Rerack Phase), p. 15 (Rope Gun, Young Prodigy). The bail has no rules passage (R-1); it and the Rerack after it (R-2) behaved as recorded, and R-19 is unchanged. New in `RULES_CHECK.md`: **R-31**, Rope Gun's ability text says "may" (`material.inc.php:4814`), the rules say "must"; the code applies "must" **[inferred]**. OPEN, the ruling is Jonathan's (P5 or later).

**Findings** (filed in `TODO.md`, "Client bugs"; neither caused by this step **[inferred]**): the Bail dialog's Water and Psych icons overlap its text (A6; `vmin` offsets against `px` text; P5.1); the Rerack discard box's cards look squashed (A2; a `vmax` × `vmin` box with cards stretched to fill it; P8). Suspected cause of both: the bar BGA added along the bottom of the screen on 2026-12-07, which makes the game frame shorter (`BGA_PITFALLS.md`, "Client").

**Docs:** `DECISIONS.md`, "P3.4: calls through `this.bga.gameui`; API switches to P5.1; handlers as callbacks"; `MIGRATION_PLAN.md`: P3.4's scope table, done line and status, the P5.1 row (the API switches), the adoption table's `dialogs` row (P3.4 → P5.1, the two customized dialogs) and `statusBar` row (`removeActionButtons`); `BGA_PITFALLS.md`, "Client", the bottom bar; `RULES_CHECK.md` R-31; `CLAUDE.md`'s "Now:" line.

**Still open:** R-31; the gaps above; the API switches (P5.1); everything listed under P3.1–P3.3's "Still open".

**Next:** P3.5 (the switch: `modules/js/Game.js` and `modules/js/Utils.js` as ES module classes).

## 2026-12-06 (P3.1–P3.3, strict-mode readiness, `utils.js` freed from the global `gameui`, framework calls through `this.bga` part 1: done)

**Step:** P3.1–P3.3 (`MIGRATION_PLAN.md`, Phase P3, the first client step), one session (continued once from a context summary). **Dates:** 2026-12-05 (start check, reading, the three changes, static checks, lists v1 and v2, the replay stop) and 2026-12-06 (results, docs). **Machine:** desktop. **Model and effort:** Opus 5.5, High. **Prompt:** [`misc/prompts/p3-1-p3-3.md`](../prompts/p3-1-p3-3.md), saved as sent. Later messages, one line each: (1) the three diffs approved as they stand (Jonathan checked them on a fresh clone of `182bf69`); list v2 with two changes: a stacked card for W's round-2 climb, and Psych kept for card 49; (2) the replay of 1014935 threw at the first character confirm: I stopped; (3) the cause confirmed (no `character_5`): run the probe before any move, file the break; (4) the results pass; five findings for `TODO.md` and two notes for this entry.

**The change** (three `struct:` commits on `182bf69`, each staged from its reviewed diff and `cmp`-equal to it; this `docs:` commit follows; the stash is untouched)
- **(a) `85c91ea`, P3.1:** the implicit globals declared at the scope of their first assignment (the list as found is in `MIGRATION_PLAN.md`, P3.1), `summmit_beta_coords` spelled `summit_beta_coords`; the bare element globals as `$('…')` lookups; `const game = this;` in `onSelectConversion`, so `initRedoSB` and `finishRedoSB` store `guidebook_temp_type` on the game. 37 + 15 changed lines, 2 inserted.
- **(b) `f155809`, P3.2:** `let game;` in the utils `define` factory, set by the constructor; `new bgagame.utils(this)` (`firstascent.js:35`); `gameui` → `game` in `utils.js` (334: 333 in code, 1 in a comment); in `firstascent.js` 48 × `gameui` → `this` (33 `.bind`, 15 `gameui.`), 2 → the captured `game`.
- **(c) `c466500`, P3.3:** the table in both files: 354 sites in `firstascent.js` (`player_id` 97, `isCurrentPlayerActive` 39, `isSpectator` 7, `format_block` 181, `addTooltipHtml` 23, `scoreCtrl` 7) and 51 in `utils.js` (13, 4, 2, 25, 6, 1). `utils.js`'s `this.player_id` in the Jumar check stays (decision 5).
- **Counts** (code only, comments and strings blanked; `p3-1-p3-3-harness\counts-table.md`), `firstascent.js`/`utils.js`, base → after (c): `gameui.` 17/320 → 0/0; bare `gameui` 33/13 → 0/0; `this.player_id` 97/1 → 0/1 (the Jumar check); `game.player_id` in `utils.js` 13 after (b) → 0; `isCurrentPlayerActive(` 39/4, `isSpectator` 7/2, `format_block` 181/25, `addTooltipHtml` 23/6, `scoreCtrl` 7/1 → all 0; `function` 188/126, unchanged; `$(` 1,047/190 → 1,059/201 (the element lookups). Every count in the prompt's table matched; its "334 sites, plus the comment" is 333 in code plus the comment. `gameui.gamedatas` is 141 in code (§1.4 said 142).
- **Static checks** (all passed; scripts in `p3-1-p3-3-harness\`): each commit's file set is exactly the two files; `node --check`, plain and with `'use strict';` prepended, after each commit (VS Code's bundled Node v22.17.0). (a): TypeScript 5.9.2's undeclared-name scan (VS Code's bundled `typescript.js`, through its API with allowJs, checkJs and noEmit: the install has no `tsc.js`) finds no assignment to an undeclared name. What's left: `$`, `_`, `bgagame`, `console`, `define`, `document`, `ebg`, `g_gamethemeurl`, `gameui` (until b), `getLibUrl`, `MutationObserver`, `requestAnimationFrame`, `ResizeObserver`, `setTimeout`, `window`; in `utils.js` also `cancelAnimationFrame`, `clearTimeout`, `CSSAnimation`, `g_archive_mode`, `g_replayFrom`, `structuredClone`; plus the three reads. The full diagnostic list differs only by the removed "Cannot find name" errors. (b): the reverse map, `utils.js` 299 changed and 2 inserted lines (one exception, the constructor), `firstascent.js` 51 changed lines (one exception, `:35`). (c): the reverse map gives (b) byte for byte in both files; TypeScript's diagnostics are unchanged (1,701 and 390); all 354 sites in `firstascent.js` sit in method bodies, no method is used unbound, and the four `utils.js` methods called with a foreign `this` use no `this`. No mutation test.
- **Stop rule:** no name outside the prompt's list. `portaledge` was bare at more sites than the plan listed (`onRestWaterPsych`, `notif_bomberAnchorCleanup`, `utils.js` `portaledgeOpponent`); all became lookups. `last_replacement` and `player_name_span_copy` are written first in each of their two methods, both synchronous notification handlers, so each method declares its own. No other plain-called function uses `this`, and nothing else reads `guidebook_temp_type`.

**The lists.** v1: one table and the replay, with the probe's outcome table. v2 (Jonathan's two changes): Pocket bacon (10) stacked before W's climb of X in A4 (neither option draws from The Portaledge, both give Psych), and the Psych rules in A2, A4, A5 and on every climbing card; I also changed A3's rest pick to Psych. The redo path: the prompt's previously-climbed scenario doesn't reach `initRedoSB` and `finishRedoSB` (that branch comes first in `onSelectConversion`'s `else if` chain); the list used The Dirtbag's substitution after the Guidebook (A2).

**The playtest** (table 1011585: W = The Dirtbag, IndianaScones0; Z = the Cool-Headed Crimper, IndianaScones1; S a spectator; and the replay of 1014935; list v2; results in `p3-1-p3-3-playtest-v2-results\`: `.txt` and three `.log`). **Pass**, every probe line AGREE:
- **The probe:** W, Z, S and the replay (X's seat) gave each id as a number on both sides (2369492, 2369493; S its own 2369494; the replay 2369492), spectator false/false/true/false, active true (W, asked to choose)/false/false/false, and the same game object, `format_block`, `addTooltipHtml` and score counters by text and number id.
- **The redo path (A2):** P1 was Skull (2 Gear, 1 Face, 1 Crack, 1 Slab); the Guidebook as Crack, then Substitute Requirement on Slab: the Guidebook stayed selected with Crack, the icon turned Gear, no console line. The climb logged in both tabs ("spends Quick Draws, Undercling, Nuts, Long Runner, and Guidebook and climbs Skull"); score 2 in all three tabs.
- **The rest:** the trade (A1); Chopped bolts after F5, and the token's tooltip; the rest's + buttons (A3); Pocket bacon (both 6 Psych); the Trifecta (Sunny Arete) and the Crimper's two cards after F5; card 49 a with the refill (the Gear stack showed a card again); the tooltips (A6); the second ascent's title bar and the final-round banner in all three tabs (A7); scores 3 and 8 in the panels and the scorecard in all tabs, before and after F5.
- **Deviations:** A3: Z, at the Psych maximum, took 4 Gear and 1 Slab (R-16). A4: the Gear stack showed 1 card, 2 on the server (Jonathan's reading of the question). A6's toggles step came before the buttons exist (they show at the end), so it was done after the end: both toggles worked. All tabs were refreshed for inactivity in A5 and A6.
- **Errors, none caused by this step:** S hung twice (A5, A7) on the known spectator `reading 'water'` TypeError; W's `closePopup` TypeError at `:1247`; the replay's throw at the first character confirm (a debug table).
- **Gaps:** Z's saved console holds only the last page load. The climber's own card-49 card's tooltip was not checked.

**The rules check:** `RULES.md` p. 5 (the 2-player first draw of 5), p. 7 (trading in), p. 8 (Portaledge draws and the refill; the code's top-up from the deck is R-5), p. 9 (Second Ascents), p. 11 (the rest's 5 Assets; R-16 at the maximum), p. 13 (the end, no Rerack), p. 15 (The Dirtbag, the Crimper), and the Guidebook ("count as any one Skill"): no rules finding. Jonathan's answers of 2026-12-05 are recorded in `RULES_CHECK.md`: R-23, R-24, R-25, R-28, R-29 and R-30 ACCEPTED (R-23's last sentence corrected; R-24's `climbing_card_info` bug assigned to P5.8 with one more effect; R-30's log line assigned to P8); R-27 ANSWERED, fix in P5.8.

**Findings** (filed in `TODO.md`; the framework facts in `BGA_PITFALLS.md`): the three undeclared reads; the Jumar check, never visible [inferred], for P5.10; T29 traced on the client (only the `highlightRoute` prefix compare); the Guidebook icons' cursor flicker (A2); no tooltip on the other player's card-49 Gear card (A6; predates the step [inferred]); seen again: the spectator `reading 'water'` hang, the `closePopup` TypeError, and card 49's refill (16 `[FA animation fallback]` warnings in W's tab, Jonathan's description); the replay pitfall for `debug_setAvailableCharacters`, known since P1.4 and shown this time; R-27's matched sets for a leaver (P5.8). `BGA_PITFALLS.md`, "Client": the probe's facts.

**Docs:** `DECISIONS.md`, "P3.1–P3.3: how the client sweeps are done"; `PROCEDURES.md`, the rule for watching animations (decision 10); `MIGRATION_PLAN.md`: P3.1–P3.3's status, scope lines and done criteria, §1.4's count, the T32 row; `CLAUDE.md`'s "Now:" line.

**List lessons:** (1) G2's replay was of a table that used `debug_setAvailableCharacters`, a known replay pitfall (`BGA_PITFALLS.md`, "Replays"); the probe ran before any move. (2) A6 asked for the scorecard toggles before the end, when they don't exist yet.

**Still open:** R-27's fix (P5.8); the three undeclared reads (no step); `'zombiePassClimb'` and the two P2.4–P2.5 delegates (`actConfirmAddTokenToPitch`, `actPassClimbingCard`), unshown as before.

**Next:** P3.4 (framework calls through `this.bga`, part 2).

## 2026-12-05 (P2.6–P2.7, the Follow Phase and end states as State classes; `states.inc.php` and `zombieTurn` removed: done)

**Step:** P2.6–P2.7 (`MIGRATION_PLAN.md`, Phase P2, its last step), one session. **Dates:** 2026-12-04 (start check, reading, change, static checks, lists v1 to v3) and 2026-12-05 (the results of lists v4 to v8, the fix to commit (c), docs). **Machine:** desktop. **Model and effort:** Sonnet 5.5 (the prompt asked for Opus 5.5 at High). **Prompt:** [`misc/prompts/p2-6-p2-7.md`](../prompts/p2-6-p2-7.md), saved as sent. Later messages, one line each: (1) the three diffs and messages approved; list v1 not approved (table A's climbs fail on most boards); (2) v2 not approved; v3 with a console printout of the six climbs; (3) v4 approved, with a `debug_giveAssets` exception for every Asset type; (4) v4's results: item 5 failed; v5 (re-upload after the deletion, a shorter table A); (5) v6 withdrawn, v7: one table, played to the end; (6) the cause found in the server log, commit (c) revised, v8 (continues table 1014935); (7) v8 passes; these docs, with commit (c)'s message, R-30's note and two standing rules in `PROCEDURES.md`.

**A bug in commit (c) as first written, found on 2026-12-05.** It showed in the server log of table 1014935 (Jonathan's check after list v7) and was traced to the stray `/*` in the design review. (c) deleted `zombieTurn` and the doc comment above it but left the `    /*` above the Zombie banner (`Game.php:6548` at `1a8f0d9`), which that doc comment's `*/` used to close. The comment then ran to the `*/` inside `upgradeTableDb`'s doc comment and swallowed `addZombiePlayer`. `php -l` passes. Every class `zombie()` failed on that build: "Active player 2369493 is stuck in zombie mode, running the zombie code failed: Error: Call to undefined method …Game::addZombiePlayer() in …/ChoosePermanentAssets.php:46", from `GamestateMachine::runStateClassZombie` via `Table::checkStuckedZombiePlayers` (exceptions log of table 1014935, 16:21:08 and 16:25:12). The fix deletes that one line; commit (c) is revised, its message says so.
- **List v4's failure** ("Can't manage zombie player in this game state (42)", table 1012715) ran the same code, so it was probably the same bug **[inferred]**. I had read it as a stale `states.inc.php` on the game server (G1 of v4 deleted the file after its last upload) or as a framework that doesn't route a multiactive zombie to a class. The first is **not shown** as the cause, and the second is wrong: the framework does call the class's `zombie()`.
- **Why the checks missed it:** the zombie harness used a fake `Game` with its own `addZombiePlayer`, and the `Game.php` diff check compared text. Three checks now cover it (`p2-6-p2-7-harness\p2-6-p2-7-methods.php`, and `p2-6-p2-7-checks.php`): the tokenizer's method set of `Game.php` against `1a8f0d9` loses exactly `zombieTurn` and gains nothing; all 71 `$this->game->X()` calls in the classes and traits resolve (65 to `Game.php`, 5 to `UtilTrait`, 1 to the framework's `Table`); the harness's fake `Game` has only the methods the real file has. On the buggy (c) the first two fail (`addZombiePlayer` lost, 16 unresolved calls) and the harness dies with the server's own error. `PROCEDURES.md` has the rules.

**The change** (three `struct:` commits on `1a8f0d9`, reviewed as diffs; this `docs:` commit follows them; the stash is untouched)
- **(a) f83fd21:** six classes in `modules/php/States/`: `MatchingTechniques` (40), `FlagPermanentAssets` (41), `ChoosePermanentAssets` (42, multiactive: `getArgs`, the delegate `actConfirmPermanentAssets`, `zombie()`; no `onEnteringState`), `GrantPermanentAssets` (43), `FlipPlayedAssets` (44), `PreGameEnd` (98). Each keeps its entry's id, type, legacy name, description (40's has no `clienttranslate`, as in its entry) and transitions. `states.inc.php` keeps states 1 and 99.
- **(b) dd6dcd6:** `stPreGameEnd`'s last `getActivePlayerName()` reads `getPlayerNameById(intval(getActivePlayerId()))`: the name of whoever was last active, not the player whose objectives are scored. The log line takes its name from inside `objectives_msg`, and the client has no handler for `log_only`.
- **(c) 04a28b9:** `states.inc.php` deleted (the framework supplies states 1 `gameSetup` and 99 `gameEnd`); `setupNewGame` returns `CharacterSelection::class`; `zombieTurn` and its comment block and the stray `/*` deleted; the comment before `addZombiePlayer` no longer names `zombieTurn` or `states.inc.php`.
- **42's zombie:** `addZombiePlayer`, then `$this->game->gamestate->setPlayerNonMultiactive($playerId, 'grantPermanentAssets')`, no return (a returned transition would move twice when the leaver is the last to choose). No existing class called `gamestate`; I used the `$this->game->` path they use for everything else.
- **Kept:** the 48 `act*`/`arg*`/`st*` methods (25, 12, 11) stay in `Game.php` until P5; each is called by a class or trait (the reach script). The template comments that name `states.inc.php` stay.
- **Line numbers:** every line number in the prompt was right (`:4789`, `:5580`, `:5928`, `:6112`, `:6151`, `:6203`, `:6434`, `:6567`, `:56`, `:798`, `:6523`, `:6592`, `:6409`; `firstascent.js:1452` and `:1461`; `UtilTrait.php`'s refusals by state name and `debug_goToState`'s default 98).
- **Other static checks** (all passed): the file set of each commit; `states.inc.php` after (a) loses exactly the six; each class equals its removed entry (`===`, transition order, `clienttranslate` wrapping); 42's delegate under strict types; the zombie against HEAD's `zombieTurn` multiactive branch (same calls, same player, target 43, null return; last to choose or not); the transitions script (every name reachable from the six states is declared, `'flipPlayedAssets'` from `setPlayersMultiactive` included); `getActivePlayerName` 0 after (b); no `nextState`, `jumpToState` or `changeActivePlayer` in the new files; `php -l` and `technique_matching.php`. No mutation test (thin delegation and deletions).

**The lists.** v1: two tables, Wild berries; not approved. v2: Blind placement for the climbs (card 30, state 29); not approved. v3: a console printout of the six climbs, tested by node on 3,000 generated desert layouts (2,998 with an assignment; the other 2 stop the list); node was VS Code's bundled runtime (`ELECTRON_RUN_AS_NODE`), nothing installed. v4: the `debug_giveAssets` exception for every Asset type; played (tables 1012715 and 1014135). v5: re-upload after the deletion, table A to round 2. v6: W confirms with none before Z quits (withdrawn). v7: one table to the end; played (1014935), the quit failed on the bug. v8: the fixed `Game.php`, continues 1014935; passes.

**The playtest** (tables 1012715 and 1014135 for v4, 1014935 for v7 and v8; results in `p2-6-p2-7-playtest-v4-results\`, `-v7-results\` and `-v8-results\`)
- **Passes, as shown:** v8's retry and the end (the E and EZ rows); v7's launch (L1: the start state from `setupNewGame`'s return, the last seat asked first); round 1's 41 → 44; 42 with two players choosing, with the F5s; the probe in 42 (refused in `checkPossibleAction`); the client's state list (41, 42 and 98 have no `action`, as 21 and 25; 1 and 99 are the framework's `gameSetup` and `gameEnd`); v4's two F13 replays (stored notifications) and its `drawAssets` probe.
- **The retry (v8):** F5 in X's tab ran Z's `zombie()` with the fixed code: 42 → 43 → 44 → `nextDraw`, W asked in `drawAssets`. W's tab needed its own F5 to show it. Z's later turns passed as a zombie (the Rerack draw, round 3's `climbOrRest`), and 41 left Z out of round 3's 42, where W chose alone. Then 43 → 44 → `preGameEnd` → `gameEnd`; the F5 after the end shows `gameEnd` in all three tabs, the scorecard has Z's row and the opponents' objectives box has Z's cards; objective log lines for W and X only. `debug_endGameSoon(W)` gave the expected "Debug warning" line; `debug_giveAssets(30)` was refused (the table-A exception used once: 31 instead).
- **Not shown:** the zombie at the moment of the quit, as opposed to the framework's retry on another player's request. In v7 the first attempt was itself such a retry (16:21:08, from X's request), so the retry may be the framework's normal path **[inferred]**. Also not shown: a quit after confirming in 42 (R-29), and an R-27 matched set for a leaver.
- **The stale-file question** (U17(b), P1.10): not shown either way; v5 to v8 re-uploaded a file after the deletion (standing rule now in `PROCEDURES.md`).

**The rules check:** `RULES.md` p. 10 (Follow Phase), p. 11 (Permanent Assets), p. 13 (Ending the Game). R-3, R-7 and R-8 are unchanged: `Game.php`'s diff touches none of the matching, flagging or granting bodies, and `technique_matching.php` passes. New section in `RULES_CHECK.md`: **R-27** (a leaver's matched sets still score), **R-28** (a leaver is left out of 41 and 44), **R-29** (one who quits after confirming in 42 may still get the tokens), **R-30** (a leaver's personal objectives are skipped at the end): all OPEN, each with my view to accept; R-28 and R-30 were seen on Studio in v8.

**Findings** (each filed in `TODO.md`, the framework facts in `BGA_PITFALLS.md`): the missing log line for X's token after the retry, and W's tab needing an F5 then; both F13 replays paused at the "Debug warning" line until a second press of next move; the Portaledge-to-panel animation runs behind The Portaledge and the decks (z-index); border-radius artifacts on several card animations (personal objectives moving to the opponent's panel, for one); the client `TypeError` in Z's tab at the quit (`getTooltipForLog`, `utils.js:1011`, from `logInject`, `:1361`); 40's description without `clienttranslate`; the name in (b)'s `log_only` line; "zombie" tracked in two places (`zombie_players`, BGA's `player_zombie`); no log line for a leaver's objectives.

**Still open:** R-27 to R-30; the quit moment's zombie; the U17(b) question; `'zombiePassClimb'` (unshown, no step assigned); of the three delegates P2.4–P2.5 left unshown, only `actConfirmAssetToAssetBoard` (29) ran on Studio (Blind placement, v7 and v8); `actConfirmAddTokenToPitch` (27) and `actPassClimbingCard` (21) are still unshown.

**Next:** P3.1–P3.3 (the client switch to `modules/js`: the strict-mode declarations, the `gameui` sweep, the first `this.bga` sweep).

## 2026-12-04 (P2.4–P2.5, the eleven Climb Phase sub-states as State classes: done)

**Step:** P2.4–P2.5 (`MIGRATION_PLAN.md`, Phase P2), one session under the lighter process. **Dates:** 2026-12-03 (start check, reading, change, static checks, list) and 2026-12-04 (results, docs). **Machine:** desktop. **Model and effort:** Sonnet 5.5 (the prompt asked for Opus 5.5 at High). **Prompt:** [`misc/prompts/p2-4-p2-5.md`](../prompts/p2-4-p2-5.md), saved as sent. Later messages, one line each: (1) the package review: code approved; list v2 with one fix; no round 3; decision 8 in Jonathan's own words, with its exception, and P5.8 as the owning slice. (2) "You're right about round 2's order (W, Z, X); my message was wrong": list v2 approved. (3) The results: pass; the reading of R1.6, G1's line count, four `TODO.md` findings, the list lessons, then the docs.

**The change** (one `struct:` commit, `6f0ec76`, on `cca33ad`; this `docs:` commit follows it; the stash is untouched)
- States 21, 22, 23, 24, 26, 27, 28, 29, 30, 31 and 32 are eleven thin classes in `modules/php/States/`: `ClimbingCard`, `DiscardAssets`, `SelectOpponent`, `SelectPortaledge`, `PortaledgeAll`, `AddTokenToPitch`, `StealFromAssetBoard`, `AddAssetToAssetBoard`, `ChooseSummitBetaToken`, `ChooseTechniqueToken`, `TechniqueOpponent`. The nine active ones use both traits; 21 has no args and keeps `updateGameProgression`; 26 and 32 call `stPortaledgeAll()` and `stTechniqueOpponent()`. Every delegate copies its `Game` method's signature.
- `states.inc.php` loses the eleven entries (122 lines): no active-player state is left in it. `Game.php` loses `zombieTurn`'s `selectPortaledge` and `chooseTechniqueToken` cases (18 lines); `SelectPortaledge::zombie()` and `ChooseTechniqueToken::zombie()` port them (the seven other active classes return `'zombiePass'`).
- **Static checks** (`p2-4-p2-5-harness\p2-4-p2-5-checks.php`, all passed): the file set (13 files); the read-only files; `states.inc.php` loaded and compared state by state (loses exactly the eleven; 8 states left); `Game.php` is HEAD minus the two cases; each class equals its removed entry (`===`, transition order, `clienttranslate` wrapping, `#[PossibleAction]` set = `possibleactions`); 86 delegate calls under strict types with fakes generated from HEAD's signatures; HEAD's own `zombieTurn` run against both branched `zombie()` methods on 13 inputs each (an empty `climbing_card_info` included): identical calls and transitions; no `getActivePlayerName` reached (`p2-4-p2-5-reach.php`), so there is no name commit. No mutation test (thin delegation).
- **Stop rules:** none fired. No name breaks the shape. `argDiscardAssets` and `argSelectOpponent` return null only if `climbing_card_info` is empty and `risk_it_info` is not `[2…]` or `[3…]`; every entry into 22 and 23 sets one of them, and an undo can't restore into 22 or 23 (savepoints end in 21, 27 or 60) [inferred].
- **Transitions script** (`p2-4-p2-5-transitions.php`, no fix): from a state's own methods, the only undeclared name is `nextDraw` in 24, through `confirmPortaledge`, behind its `state()['name'] === 'resting'` guard. The Summit Beta trait's closure reaches names the nine states don't declare (`nextDraw`, `crimperClimbingCards` and others); they were undeclared in the legacy entries too (parity).

**The playtest** (one table, 1011784: W = Overstoker, X = Rope Gun, Z = Crimper; list v2; results in `p2-4-p2-5-playtest-v2-results\` (`.txt` and three `.log`); no red banner, no exceptions-log line for the table; no console error besides R1.4's `Uncaught null`, below). **Pass**, each outcome row of `p2-4-p2-5-harness\p2-4-p2-5-outcome-tables.md` mapped:
- **U1A:** X's Undo from 24 after a Risk It's 2-card cost (the savepoint taken in class 22's action) restored `climbingCard` (class 21): "Awesome view" shown, no option selected, "takes back his move", X's hand 1 before and after (the cost stayed), and X chose again. **U2A:** Z's Undo from 27 (R1.2) and from 29 (R2.3) restored `crimperClimbingCards` with both cards, none selected, and a card could be chosen again.
- **Z1A:** W quit in `chooseTechniqueToken` as card 9's opponent: console `techniqueOpponent`, `nextClimb`, `climbOrRest`; X asked once; no token for W in the log; card 9 on the discard pile. **Z2A:** with W a zombie, X's "Portaledge for all" (card 66 a): `portaledgeAll`, `selectPortaledge`, `portaledgeAll`, `selectPortaledge` in Z's console, Z asked next, W never shown as asked. **N1A:** the log says "draws" (X's tab: "draws Rope from the Portaledge"; Z's: "draws 1 Gear card/s").
- All eleven states were entered; F5 worked in 21–24 and 27–31 (21 and 27 in two tabs). Round 2: W was the new starting player (the log, the marker), W's turn passed, Z then X asked (R1.9, R2.1). Delegates run: seven of ten (not `actConfirmAddTokenToPitch`, `actConfirmAssetToAssetBoard`, `actPassClimbingCard`).
- **Reading of the results:** in R1.6, "W is asked to act" means X (the title bars and the state lines show X). **G1:** every size matched; `Game.php` shows 6,644 lines in the editor, the list said 6,643 (newlines only: the file has no final newline).
- **Gaps:** the three delegates above; state 22's card branch of `argDiscardAssets` (22 was entered through the Risk It only); the any-time trait's actions in the new classes (none used); the seven plain `zombie()` methods and the `'zombiePassSolo'` branches. The request-log excerpt didn't show the quit (Jonathan: "I can't tell where the quit occurred"); the console and the log show its effect.
- **List lessons:** (1) v1 gave `Game.php`'s newline count as its line count; an editor shows newlines + 1 for a file with no final newline (`PROCEDURES.md`, G1). (2) R1.8 asked whether Climbing Card 66 left the display before Z's pick, after the moment had passed, so it couldn't be answered. (3) v1 missed the turn order (below).

**The rules check:** `RULES.md` p. 7 (Step 3; Risk It), p. 8 (Climbing Card explanations; "What is The Portaledge?"), p. 11 ("Change the First Player"). **Turn order was missed in v1:** it assumed the First Player Marker went to the next seat (X); it goes to the last player of the previous round, W (`stNextRound`, `Game.php:6409`), so round 2 runs W, Z, X. The review message's correction (W, X, Z) was also wrong: after W, play goes by player_no to Z, then X. The session caught it, and Jonathan confirmed (message 2). Flow findings, new section in `RULES_CHECK.md`: **R-23** (a leaver's skipped choice: "Portaledge for all", card 9's opponent), **R-24** (a leaver in the middle of their own card), **R-25** (an undo after a Risk It's cost): OPEN, each with my view to accept (as R-18 and R-22); **R-26** (a zombie as an opponent): ANSWERED, Jonathan's decision of 2026-12-03 (`DECISIONS.md`, "A zombie is not a valid opponent": not selectable, unless all the player's opponents are zombies; owning slice P5.8).

**Findings** (each filed in `TODO.md`)
- After an undo restore `#page-title` holds two `#titlebar_extras_wrapper` elements, and the second's empty `#climbing_slot` covers `#crimper_display` (R1.2; every tab; F5 removes it). Cause [read]: `setup()` appends a wrapper unconditionally (`firstascent.js:157–161`) and a restore re-runs it. Setup re-ran on undos before P2.4–P2.5 too (P1.10's table 1015063, `IndianaScones0.log:87` and `:97`, before any State class; P2.2's S5; P2.3's A4); the duplicate itself was first seen here. Fix step P5.7, which should consider replacing Undo Climbing Card (Jonathan: it is occasionally buggy).
- `Uncaught null` (`ly_studio.js` `onGameError`) in Z's console in R1.4, after F5 in `selectOpponent` for card 9 b; no visible effect; cause unknown. Fix step P5.8.
- UX: the Risk Die's face disappears before the roll is resolved (R1.7). Fix step P8.
- UX, wording: inconsistent capitals and forms in the log and title bars; merged with the "Assets" → "Asset/s" item. Fix step P8 (survey first).
- From my reading: a zombie turn out of 21–31 that takes `zombiePass` leaves `climbing_card_info` set (the state-30 entry extended; [inferred]); a zombie can be chosen as an opponent (client buttons, board selections and server actions listed; P5.8).

**Still open:** R-23 to R-25 (Jonathan's answers); the gaps above, in particular the three delegates, which rest on the static signature and call checks; U6's fallback part (P2.6–P2.7); `'zombiePassClimb'` (unshown, no step assigned).

**Next:** P2.6–P2.7 (the Follow Phase and end states, then `states.inc.php` and `zombieTurn` go).

## 2026-12-03 (Process change: a lighter step process, merged steps, the progress-log archive, P2.3's rules answers: done)

**Step:** a docs-only session, not a plan step. **Date:** 2026-12-03. **Machine:** desktop. **Model and effort:** Sonnet 5.5; the prompt named no effort. **Prompt:** [`misc/prompts/process-change-2026-12-03.md`](../prompts/process-change-2026-12-03.md), saved as sent. Later message (the approval): a grant extension for `CLAUDE.md`, the two places that list the class states, to add P2.3's four classes; the findings below stand as recorded (P7.1's dropped playtest is Jonathan's decision, P7.3's full regression covers it; P5's column stays per slice; the older entries stay; §10 and §11 are fine); the three judgement calls approved.

**The change** (one `docs:` commit, the one that holds this entry, on `4abcc25`; no code file touched; the stash untouched)
- `PROCEDURES.md`: "Current phase" (the same session makes the commits; a second session only if the first runs out of context); new "Step workflow" and "Session conventions"; "Docs and the progress log" in place of "Progress log"; in "Playtest lists", the one-list rule and the task-list rule without its indent clause. No other sentence assumed a "session 2".
- `MIGRATION_PLAN.md`: §2.1 aligned with "Step workflow"; the note on the steps that keep full rigor at the top of §2.3; merged steps P2.4–P2.5, P2.6–P2.7, P3.1–P3.3, P4.2–P4.3 and P4.4–P4.6 (ids kept; the P2 table and "Repros" updated); P5's two gates per slice; P7.1's playtest dropped; the session estimates revised [estimate] with the counting rule and the old figures under the phase table (about 67–80 sessions for P0–P7, from 80–100); the P2.1, P2.2 and P2.3 status paragraphs cut to one line. The U4, U5 and U6 rows and §1.1 are as they were.
- `DECISIONS.md`: new section "A lighter step process (2026-12-02)", and the sizing sentence. `CLAUDE.md`: `misc/prompts/` and `misc/docs/archive/` in the doc map (it names no session 2).
- **The archive:** the entries before P2.1's "in progress, session 1" entry (P1.10's "done" entry down to the oldest) moved verbatim to `misc/docs/archive/progress-2026-10-12-to-2026-12-01.md`; this file keeps P2.1, P2.2 and P2.3, unchanged. Checked by script: the kept entries plus the archived entries equal the old file's entries byte for byte (`process-change-harness\archive.php`).
- **`RULES_CHECK.md` and `TODO.md`:** P2.3's three open items answered (below); the R-20 finding in `TODO.md` now says the answer confirms it and the fix is planned for P5.10.
- Files outside the repo: `D:\Documents\BGA Studio\process-change-harness\` (the edit scripts, `progress.md.orig`) and the docs diffs `process-change-docs.diff` (everything) and `process-change-docs-review.diff` (without `progress.md` and the archive).

**The playtest:** none; docs only.

**The rules check:** no rules logic is touched. Jonathan's answers of 2026-12-03 to P2.3's open items, in `RULES_CHECK.md`:
- **R-20** (the Psych check after a die roll of 3): his answer confirms the suspected bug. ANSWERED; the fix goes in P5.10 with the other `riskSummitBeta` findings, in its own `fix:` commit.
- **R-21** (the Crimper's Undo Climbing Card): ACCEPTED; "go back to the selection between the two drawn cards". The code agrees where it was played (P2.3's smoke). That every state offering the undo restores the same way is read from the code, not played [inferred].
- **R-22** (a player who leaves in the Climb Phase): ACCEPTED.

**Findings.** Conflicts with the decisions, listed and not resolved:
1. **P7.1 and "playable".** §2.1 ("Every step boundary leaves Studio fully playable") and P7's lead line ("Each P7 step leaves Studio playable") stay, but P7.1's cleanup commits are not playtested until P7.3.
2. **`CLAUDE.md`** named only P2.1's and P2.2's State classes. Fixed on Jonathan's approval: P2.3's four are in the "Now" line and the file map.
3. **P5's "Playtest focus" column** is one column per slice, not per gate; the plan doesn't say which gate plays which focus.
4. **The older entries** (P2.1, P2.2, P2.3) keep their quoted prompts and length; the 80-line rule and `misc/prompts/` apply from the next step. Earlier prompts aren't in `misc/prompts/`.
5. **`MIGRATION_PLAN.md` §10 and §11** still say "each session writes a `progress.md` entry" and quote the old "Current phase" draft (history). Both agree with one session per step; not edited.
6. **Judgement calls:** the session estimates and their counting rule are mine, for Jonathan to confirm. In `RULES_CHECK.md`, R-20 to R-22's "Question for Jonathan" lines became the Answer lines (answered items elsewhere in the file keep none), and R-20's Outcome line now says "confirmed". `DECISIONS.md`'s new section carries the date 2026-12-02 as the prompt titled it; recorded 2026-12-03.

**Still open:** as in P2.3's entry (`zombie()` in classes 50 and 60, `'zombiePassClimb'`, U6's fallback part).

**Next:** **P2.4–P2.5** (all eleven states), as one step under the new process.

## 2026-12-03 (P2.3, climbOrRest, nextClimb, riskSummitBeta and crimperClimbingCards as State classes: done)

P2.3 on the desktop (model Sonnet 5.5; message 1 named Opus 5.5 at High effort, and message 2 had the session carry on on Sonnet 5.5): **states 20 (`climbOrRest`), 25 (`nextClimb`), 50 (`riskSummitBeta`) and 60 (`crimperClimbingCards`) are State classes.** One session: it ran from 2026-12-02 (start check, reading, change, static checks, stop A's lists) to 2026-12-03 (stop A's results, stop B, the code commit and the docs). The code is **one `struct:` commit, `7a77186`**, made by this session from `p2-3-classes.diff` after stop B (message 8); there is no `fix:` commit and no harness of the P1.6–P1.9 kind (no action's input values change). **U4 passes for the Climb Phase's turn arcs, class and array in both directions; U6's trait part passes in classes 20, 50 and 60; the restore of an undo into a class state (60) works; the zombie in `climbOrRest` passes once.** Stop A was played on three fresh tables (1016034, 1011854, 1019164), stop B on one whole game (1016564, from character selection to `gameEnd`). Four rules items (R-19 to R-22) are in `RULES_CHECK.md`.

**Line numbers in this entry** are cited at HEAD `1c63fc1` unless a version is given (`Game.php`, `UtilTrait.php` and the client are unchanged by the commit, so the same lines hold at `7a77186`; `states.inc.php` has 42 lines fewer from `:27`). Sizes are CRLF bytes (the working copy); "editor lines" are what WinSCP shows: the newline count (every changed or new file ends with a newline).

**State at the end of the session**
- **Chain:** `1c63fc1` (`docs: P2.2 done (two code commits, closing docs)`) → `7a77186` (`struct: climbOrRest, nextClimb, riskSummitBeta and crimperClimbingCards as State classes (P2.3)`) → the `docs:` commit that holds this entry. `origin/main` was level with `1c63fc1` at the start check and at the code commit.
- **The code commit** was staged from a clean index with `git apply --cached p2-3-classes.diff`; `git diff --cached --output=…` was byte-identical to the diff (`cmp`), touched exactly `states.inc.php` and the four new classes, and each of the five working-tree blobs equalled its index blob. The commit's own diff is byte-identical to `p2-3-classes.diff` as well. `git status --short` was empty afterwards. The stash is as found: `stash@{0}: On main: superseded by handoff`. `dbmodel.sql` was never touched (LF, 2,130 bytes, blob `40fe4be…`).
- **Blobs** (`git hash-object`, LF-normalised) and sizes:

  | File | Blob (HEAD → `7a77186`) | CRLF bytes | Newlines | Editor lines |
  |---|---|---|---|---|
  | `states.inc.php` | `c28c87a…` → `3beac8a…` (`3beac8acad25893ac941a3da9d012b1122f14793`) | 10,534 | 225 | 225 |
  | `modules/php/States/ClimbOrRest.php` | new → `91a02bb…` (`91a02bbc31da3ea77bf763439e321d4a6e94d78d`) | 3,554 | 97 | 97 |
  | `modules/php/States/NextClimb.php` | new → `99ab04c…` (`99ab04cc69a24f1ac75a6adae03caf2e5f16366c`) | 822 | 33 | 33 |
  | `modules/php/States/RiskSummitBeta.php` | new → `e1984fc…` (`e1984fcfe13aeea9f9edbf6e9e3e792a9fa69cd7`) | 1,633 | 55 | 55 |
  | `modules/php/States/CrimperClimbingCards.php` | new → `0cceead…` (`0cceead02f58174eb151664c89f8dc7734471661`) | 1,521 | 46 | 46 |

  `states.inc.php` has 10,309 LF bytes, loads with 19 states and 56 `possibleactions` entries, and still ends with `);` and four CRLFs (checked on the bytes: `\r\n);\r\n\r\n\r\n\r\n`). Every file is pure CRLF, and each new file ends in exactly one CRLF. `modules/php/Game.php` (`a5cec55…`, 361,496 bytes), `UtilTrait.php`, `firstascent.js`, `utils.js`, `material.inc.php` and the eight existing State class and trait files are unchanged.
- **Expected sizes on Studio** (G1 of every list): the five files as in the table, plus `Game.php` 361,496 bytes (6,662 editor lines), `DrawAssets.php` 1,608 (50), `Resting.php` 1,500 (50) and `Traits/AnyTimeSummitBetaActions.php` 1,530 (42). Jonathan reported G1 as expected.
- **Files outside the repo** (`D:\Documents\BGA Studio\`): `p2-3-smoke.diff` (= `p2-3-classes.diff`), `p2-3-classes.diff`, `p2-3-msg-1.txt`, `p2-3-smoke-v1.md`, `p2-3-smoke-v2.md`, `p2-3-smoke-v1-v2.diff`, `p2-3-smoke-v3.md`, `p2-3-playtest-v1.md`, the results folders `p2-3-smoke-v2-results\`, `p2-3-smoke-v3-results\` and `p2-3-playtest-v1-results\` (with their `.zip` files), the docs diff, and `p2-3-harness\` (`p2-3-checks.php` and `p2-3-harness-results.txt`, `p2-3-stage1.php`, `p2-3-reach.php`, `p2-3-transitions.php`, `outcome-tables-stopA.md`, `-v2.md`, `-v3.md`, `outcome-tables-stopB.md`, `stopA-v2-results-notes.md`, `methcount.php`, `lines.php`, `states-load.php`, `eol.php` and `statesinfo.php` (copied from `p2-2-harness\`), `state1\` (snapshot of the five files), `scratch-repo\` (one commit on `1c63fc1`), `apply-check\`, `code-staged.diff`, `code-commit.diff`, `docs\`). `p2-1-*` and `p2-2-*` were read, not changed.

**This session's grant and Jonathan's decisions** are §1 and §3 of message 1 below (quoted in full): the five code files only (the read-only list untouched; `Game.php` unchanged); decisions 1 to 11; stop A and stop B. Later extensions: message 4 added two list rules and message 6 two more to `PROCEDURES.md`, "Playtest lists" (a grant extension for that section only), and message 8 made this session make the code commit itself, before the docs. The messages are quoted in full at the end of this entry.

**Status of each decision at the end of this session**

| Part | Status |
|---|---|
| §1 The grant | Used: the five code files only; message 8's extension (the code commit) used |
| §3 decision 1 (scope and shape; stop rule) | Done; no stop: nothing breaks the shape. A jump to a class state's id by `debug_goToState` should work (the stub's `jumpToState` takes "the state id, or class name", `_ide_helper.php:863–872`) [inferred; not played] |
| §3 decision 2 (delegation) | Done; all eight delegates ran on Studio, with the client's arguments (below) |
| §3 decision 3 (traits) | Done; U6's trait part held in classes 20, 50 and 60; none of the four uses `UndoClimbingCardAction` |
| §3 decision 4 (zombie port) | Done; passes once in 20 (stop A); **not separable from `zombieTurn`'s `default` branch** (below). 50, 60 and `zombiePassClimb` stay unshown |
| §3 decision 5 (no name line) | Path-checked: none of the 42 methods reached calls `getActivePlayerName` (below) |
| §3 decision 6 (one code commit) | One `struct:` commit, `7a77186` |
| §3 decision 7 (`stNextClimb`'s fall-through) | No path can produce it; no `TODO.md` entry (below) |
| §3 decision 8 (undo and savepoints) | Shown: a restore from array state 21 into class state 60 works (stop A, table 1016034) |
| §3 decision 9 (stop A, outcome tables) | Used: tables written before each list went out; v1 was replaced by v2 (message 2), v3 added (message 4) |
| §3 decision 10 (testing) | Static checks with a mutation test, stop A, stop B; no harness (confirmed); no existing-table check (D12) |
| §3 decision 11 (rules check) | Four items, R-19 to R-22 (R-19 a decided rule, ACCEPTED; R-20 to R-22 OPEN), and R-1's dated note |
| Message 2 (stop A review; v2) | Used |
| Message 3 (v2 approved; row 10C's Water/Psych reading) | Used |
| Message 4 (stop A results; the decided rule; v3; two list rules; one `TODO.md` finding) | Used |
| Message 5 (v3 approved; one `TODO.md` finding) | Used |
| Message 6 (Table C results; Water as R; two `TODO.md` findings; two list rules; stop B's list) | Used |
| Message 7 (stop B list approved; two choices; open items; the rules and entry items) | Used |
| Message 8 (the code commit made in this session, before the docs) | Used |
| Message 9 (stop B results; three notes; one `TODO.md` entry; the docs) | Used |

**The start check** (read-only; nothing differed)
- `git fetch origin` ran without error. HEAD was `1c63fc1a15bc094264a3f6acc775f2397973ad26`, parent `24c9c1845315ef50902564468ecc43f8428610c0`, **level with `origin/main`**. Nothing staged; `git status --short` empty, nothing untracked under `modules/`. `core.autocrlf` `true`. `git stash list`: `stash@{0}: On main: superseded by handoff`. `dbmodel.sql`: LF (0 CR bytes), 2,130 bytes.
- Every blob, size and newline count of §4's table matched (the working copies are CRLF: for example `Game.php` 361,496 bytes with 6,661 newlines, `states.inc.php` 13,031 with 267; `RULES_CHECK.md` LF, 20,160 bytes, 188 newlines; `TODO.md` CRLF, 48,442 bytes, 125 newlines).
- Tools: PHP 8.4.28. `p2-1-harness`, `p2-1-s2`, `p2-2-harness` and `p2-2-s2` are in the work folder.

**The §4 facts: where they agree and disagree.** Every fact of §4 agrees at `1c63fc1` except the items under "Where the readings and the code differ". Checked one by one: the four `states.inc.php` entries (`:27–37`, `:88–95`, `:216–225`, `:227–235`) and the lines to remove (`:27–38`, `:88–96`, `:216–236`: 42 lines, 2,455 LF bytes; every closing line is `),` with 3 spaces of indent, every blank line empty), the loaded file afterwards (19 states, 56 entries, 225 newlines, 10,309 LF and 10,534 CRLF bytes); the transitions into and out of the four states (by `p2-3-transitions.php`); every `Game.php` line of §4 (`:1172`, `:1185`, `:1229`, `:1831`, `:1945`, `:1956`, `:1964`, `:1977`, `:1989`, `:1997`, `:2010`, `:2015`, `:2044`, `:2047`, `:2123`, `:2135`, `:4926`, `:5049`, `:5157`, `:5217`, `:5252`, `:5254`, `:5287`, `:5852`, `:5867`, `:5880`, `:5881`, `:5884`, `:5886`, `:6431`, `:6567`, `:6569`, `:6592–6594`, `:1806`, `:1808`, `:1821`, `:1825`, `:1827`, `:3647`); the tokenizer counts at HEAD (`getActivePlayerName` 1 at `:6523`, `getPlayerNameById` 68, `nextState` 115, `getActivePlayerId` 32, `checkAction` 0, `changeActivePlayer` 6, `addZombiePlayer` 1, `undoSavepoint` 2, `undoRestorePoint` 1, `jumpToState` 0 in `Game.php` and 1 in `UtilTrait.php:932`); the `UtilTrait.php` debug lines; the client's state names and the eight sends; the plan's, `PROCEDURES.md`'s, `RULES.md`'s and `RULES_CHECK.md`'s lines (`MIGRATION_PLAN.md:122, 250–252, 270, 288, 788, 809, 817, 1122–1124, 1391`; `RULES_CHECK.md:18, 169`; `RULES.md:203–247, 281, 285, 554`); the States doc's ranges (`getArgs` `:270`, `onEnteringState` `:335`, `act*` `:401`, `zombie` `:459`, subfolders `:491`, "Migrating" `:621`), the Game.php doc's "Actions (autowired)" `:781` and "Undo moves" `:1689`, the Tools doc's "Zombify a player" `:63`, and the stub's lines (`:735`, `:872`, `:933`, `:1161`, `:1187`, `:2101`, `:2109`).

**Where the readings and the code differ**
1. §2's "the six existing files in `modules/php/States/` and `modules/php/States/Traits/`": there are **eight** (six classes in `States/` and two traits in `Traits/`). The static checks cover all eight.
2. Decision 7's reading of `array_diff`: `array_diff($finished_climbing, $all_player_ids)` lists the finished ids that are **not** player ids, so a duplicate in place of a missing player does not make it non-empty. The stall needs a finished id that is not a player, or a count above the player count; the reading found neither (below). Accepted in message 2.
3. `state()` is also read at `:4257` (`confirmPortaledge`, the name `'resting'`), which §4's list left out. It names none of the four states. Accepted in message 2.
4. The Game.php doc's "Undo moves" runs to `:1717`, not `:1715` ("Important note" `:1717`, "Manually remove game logs" `:1719`); the same as P2.2 recorded.
5. §6's item 8 asks "exactly where to read that `ClimbOrRest::zombie()` ran rather than `zombieTurn`". There is no such place: for states 20, 50 and 60 both paths give `addZombiePlayer` then `zombiePass` → 25 (`Game.php:6569`, `:6592–6594`), so no state, log or console line differs, and `addZombiePlayer` is idempotent (`in_array` guard, `:6611–6618`), so the `addZombie` notification can't show a double run either. The probe could only show that the turn passed once. Jonathan agreed (message 2) and said not to change `zombie()` to make it separable.
6. `Game.php:6594`'s `break;` is indented with 16 spaces and a tab (the static check compares it trimmed). Trivial.
7. The model: message 1 said Opus 5.5 at High effort; the session ran on Sonnet 5.5, which message 2 accepted.

**The §5.2 reading** (read, not played, so [inferred] where it reasons from the code; lines at `1c63fc1`)
- **Every reference to states 20, 25, 50 and 60, and what each needs from the classes.**
  - `states.inc.php` and the classes' transitions (by `p2-3-transitions.php`): into 20 from 25, 50 and classes 11 and 12; into 25 from the array states 21, 22, 23, 24, 26, 27, 28, 29, 30, 31, 32 and class 10 (`nextClimb`, `zombiePassClimb`) and from 20, 50 and 60; into 50 from 20 and 21; into 60 from 20 and 22; out to array states 20 → 21, 23, 27; 50 → 21, 23, 24, 27; 60 → 21, 27; 25 → 40. Need the ids and the transition names.
  - `Game.php` bodies: `nextState('nextClimb')` at 40 places (for example `:1162`, `:2044`, `:2135`, `:5069`, `:5189`, `:5212`), `('climbOrRest')` `:5886` and `:6431`, `UtilTrait.php:260`, `('riskSummitBeta')` `:1956`, `:1989`, `:2552`, `:2587`, `('crimperClimbingCards')` `:1808`, `('followPhase')` `:5881`. Need the names declared. No PHP line calls `nextState('climbOrRest')` from state 50's actions, as §4 says: 50's `climbOrRest` transition is unused, and stays.
  - The deprecated `state()` reads (`:798`, `:835–839`, `:4171`, `:4257`, `:5768`, `:5842`) and `UtilTrait.php`'s `getCurrentMainState()->name` reads (`:942`, `:987`, `:1013`, `:1040`, `:1075`, `:1141`, `:1170`, `:1198`, `:1215`, `:1237`, `:1274`, `:1290`) name `gameEnd`, `climbingCard`, `addTokenToPitch`, `resting`, `nextDraw`, `characterSelection`, `preGameEnd` and `drawAssets`: none of the four. `getAllDatas` returns `current_state` (`:839`), which the client compares with `'crimperClimbingCards'` (`firstascent.js:519`, `:4218`): the legacy name is kept.
  - `debug_goToState` (`UtilTrait.php:928–932`) passes any id to `jumpToState`; the stub documents "the state id, or class name if using Class states" (`_ide_helper.php:863–872`), so a jump to 20, 25, 50 or 60 should work [inferred; not played].
  - The client: the state-name cases (`'climbOrRest'` at `firstascent.js:1911`, `2456`, `2596`, `3313`, `6264`–`6309`, `8155`, `12775`, `12821`, `12941`, `utils.js:2096`–`2116`, `4126`; `'riskSummitBeta'` `:2379`, `2563`, `2861`, `6208`; `'crimperClimbingCards'` `:519`, `2387`, `2865`, `2882`, `4218`) need the legacy names. The eight sends carry the parameter names of the `Game` methods. No PHP code reads `possibleactions`. **No reference breaks decision 1's shape: the stop rule did not fire.**
- **Decisions 2 and 3.** Each delegate copies its `Game` method's parameters (names, types, defaults, attributes), the magic `int $activePlayerId` of `actConfirmBail`, `actConfirmTrade` and `actRest` included, and passes them through in order, so each client argument reaches its `Game` method as the same value (Game.php doc `:781–811`; States doc `:407–420`). None of the eight is called from inside `Game.php` or `UtilTrait.php` (tokenizer: 0 for each). `requirementsEntryArgs` (`:1199`) still rebuilds the eight values from the autowired ones. The `Game` methods keep their `nextState` calls, so no method returns a redirection (States doc `:637`).
- **Decision 4.** Today the only path into `zombieTurn`'s `default` branch for these states is the framework calling `zombieTurn` for a zombie active in state 20, 50 or 60 (`:6567–6597`). For a class state the stub has `runStateClassZombie` (`:1187`), which runs the class's `zombie()` and redirects by its returned transition; `zombieTurn` stays for the array states. The port: `ClimbOrRest`, `RiskSummitBeta` and `CrimperClimbingCards` each call `$this->game->addZombiePlayer($playerId)` and return `'zombiePass'` (→ 25 in all three). The residual against `zombieTurn`'s `default` branch, after its first line (`:6569`, `$this->addZombiePlayer($active_player);` → `$this->game->addZombiePlayer($playerId);`): `$this->gamestate->nextState("zombiePass");` (`:6593`) → `return 'zombiePass';`.
- **Decision 5** (by `p2-3-reach.php`, the tokenizer over the method bodies of `Game.php` and `UtilTrait.php`): the eight bodies, `argClimbOrRest`, `stNextClimb` and the four any-time trait actions reach 42 methods in the two files (`confirmRequirements`, `riskIt`, `requirementsEntryArgs`, `confirmAssetsForDiscard`, `confirmPortaledge`, `rollRiskDie`, `updateResourceTracker`, …), and **none calls `getActivePlayerName`**. Its one caller is `stPreGameEnd` (`:6434–6544`, call `:6523`), which nothing calls (P2.6). No name line changes.
- **Decision 7.** `finished_climbing` is written at setup (`:88`) and in `stNextClimb` (`:5859–5883`): it appends the active player, and is stored only when the count is below the player count, and reset when it equals it. So at each visit the count is at most the player count (by induction), and the `count > players` stall is impossible. A non-empty `array_diff` needs a finished id that is not a player id; the appended id is `getActivePlayerId()`. `next_climber` (`:2502`, `:5865–5868`) only chooses who is next (the climbing cards that make every player draw from the Portaledge: the rotation ends on the player before the climber, who is appended, then `next_climber` is the player after the climber; each player still has one turn, so with 3 players the list can read `[P3, P2, P3]` and still end the phase, as the code intends). A zombie's turn, a rest, a bail, a Crimper turn and an undo (which restores the database, the globals included) each reach `stNextClimb` once per turn. **No path produces the fall-through** [inferred]; no `TODO.md` entry.
- **Decision 8.** `undoSavepoint()` only raises a flag; the snapshot is stored after the action's transaction (Game.php doc `:1704`), so what is stored is the state at the action's end. In `confirmRequirements` that is `crimperClimbingCards` (60) for a Crimper (`:1806`, then `:1808`), `climbingCard` (21) or `addTokenToPitch` (27) otherwise (`:1821`). An Undo from 21 should restore state 60, a class state [inferred]; shown at stop A.
- **Rules, Summit Beta timing.** `RULES.md` p. 8 (`:268`, `:800`): a Summit Beta token may be used "at any time on your turn", so the any-time trait in 20, 50 and 60 matches the rules: not an item.
- **Outcome tables** for stop A and stop B (below).

**The change**

*One commit (`struct:`, `7a77186`)* — `p2-3-stage1.php` (exact-match edit of `states.inc.php`, CRLF kept; the four classes written and converted to CRLF with one final CRLF):
- **`states.inc.php`:** states 20, 25, 50 and 60 removed, each with the blank line after it (`:27–38`, `:88–96`, `:216–236`): 42 lines. Everything else byte-identical.
- **`modules/php/States/ClimbOrRest.php`** (new): namespace `Bga\Games\FirstAscent\States`, `declare(strict_types=1)`, extends `GameState`, uses `AnyTimeSummitBetaActions`, constructor `(protected Game $game)` passing `id: 20`, `type: StateType::ACTIVE_PLAYER`, `name: 'climbOrRest'`, both descriptions character for character, `transitions: ['drawClimbingCard' => 21, 'selectOpponent' => 23, 'nextClimb' => 25, 'addTokenToPitch' => 27, 'riskSummitBeta' => 50, 'crimperClimbingCards' => 60, 'zombiePass' => 25]`; `getArgs(): array` returning `argClimbOrRest()`; `#[PossibleAction]` `actConfirmRequirements` and `actRiskIt` (the same eight parameters as in `Game.php`), `actConfirmTrade(int $activePlayerId, #[IntArrayParam] array $traded_resources, #[StringParam(alphanum: true)] string $portaledge_to_draw)`, `actRest(int $activePlayerId)` and `actConfirmBail(int $activePlayerId)`, all `: void` and delegating; `zombie()`.
- **`modules/php/States/NextClimb.php`** (new): `id: 25`, `StateType::GAME`, `name: 'nextClimb'`, `description: ''`, `transitions: ['climbOrRest' => 20, 'followPhase' => 40]`, `updateGameProgression: true`; `onEnteringState(): void` calling `stNextClimb()`.
- **`modules/php/States/RiskSummitBeta.php`** (new): uses the trait; `id: 50`, `ACTIVE_PLAYER`, `name: 'riskSummitBeta'`, both descriptions, `transitions: ['climbOrRest' => 20, 'drawClimbingCard' => 21, 'selectOpponent' => 23, 'selectPortaledge' => 24, 'nextClimb' => 25, 'addTokenToPitch' => 27, 'zombiePass' => 25]`; `actConfirmLuckyChalkbag(): void`, `actConfirmRiskSummitBeta(): void`; `zombie()`. No `getArgs`.
- **`modules/php/States/CrimperClimbingCards.php`** (new): uses the trait; `id: 60`, `ACTIVE_PLAYER`, `name: 'crimperClimbingCards'`, both descriptions, `transitions: ['climbingCard' => 21, 'addTokenToPitch' => 27, 'zombiePass' => 25]`; `actConfirmCrimperClimbingCard(#[StringParam(alphanum: true)] string $chosen_id, #[StringParam(alphanum: true)] string $discard_id): void`; `zombie()`. No `getArgs`.
- **`modules/php/Game.php`, `UtilTrait.php`, the client and the eight existing class and trait files:** unchanged; `zombieTurn` keeps its `default` branch for the array states.
- Snapshot in `p2-3-harness\state1\`.

`php -l` on the five files, and `php misc/tests/technique_matching.php modules/php/Game.php` (all checks passed), after the edit. Under strict types, every call the new files make matches its callee: the eight `Game::act*` methods (parameters equal by reflection), `argClimbOrRest()`, `stNextClimb()`, `addZombiePlayer(int)` (an int is passed), `clienttranslate(string)` and the parent constructor (run against fakes generated from HEAD's declarations, below).

**F13 from the diff** (decision 10): no notification and no notification argument's value changes. The classes only delegate, and the zombie port calls the same `addZombiePlayer` (whose `addZombie` notification is unchanged). No replay check (F13 is not one of P2.3's planned repeats).

**The outcome tables** (stop A and stop B; written before each list went out, decision 9; in `p2-3-harness\`):

| File | Lines | Bytes | SHA-256 (first 8) | For |
|---|---|---|---|---|
| `outcome-tables-stopA.md` | 156 | 18,934 | `58c7f3ff` | smoke v1 (replaced by v2 before it was played) |
| `outcome-tables-stopA-v2.md` | 166 | 22,192 | `d25c5aa3` | smoke v2 (adds rows 4H, 4I, 6F, 6G, 10N, 10O; row 10C with the Water/Psych reading, message 3) |
| `outcome-tables-stopA-v3.md` | 86 | 10,416 | `5eb34dee` | smoke v3, Table C |
| `outcome-tables-stopB.md` | 27 | 4,663 | `ded50782` | playtest v1 |

Every console step had the row "`gameui is not defined`" (switch the context and paste again); it did not happen. Redesigned before sending: **the zombie probe** (outcomes could not separate `zombie()` from `zombieTurn`: it asks only that the turn passes once); **the Crimper's order** (the undo before Simul Climb, because the undo restores the snapshot taken before Simul Climb's draw); **v2's lacked Asset** (the setup made certain, message 2); **v3's characters and rounds** (the decided Risk It rule, message 4).

**Stop A, as played** (`p2-3-harness\stopA-v2-results-notes.md` maps the rows). Lists, in the work folder:

| List | Lines | Bytes | SHA-256 | Played |
|---|---|---|---|---|
| `p2-3-smoke-v1.md` | 260 | 17,275 | `9405bab1aced881dc436a0c3af815500ed408d3a9087e5fb7d763fdb476ac6a8` | no (v2 replaced it, message 2) |
| `p2-3-smoke-v2.md` | 273 | 19,228 | `85450aba0a6badcd5b51725973fb743d9e68379cdabb0b8e45a6c4e104a349b0` | tables A and B (B stopped at B4) |
| `p2-3-smoke-v3.md` | 162 | 13,333 | `779abbecb3dcb012992ad5319af0237e3e31bb0549f81ef8d290387844923093` | Table C |

(`p2-3-smoke-v1-v2.diff`: 51 lines, 4,918 bytes, `ecd41d11…`; v2's changes: the certain setups of B2 and B4, B4's second-ascent step, A4's card 44.)

- **Table A (1016034; W IndianaScones1, X IndianaScones2, Z IndianaScones0)**, results `p2-3-smoke-v2-results\p2-3-smoke-v2-results.txt` (28,179 bytes, CRLF, 263 newlines, `fa01152f…`) and `A-IndianaScones0.log` (20,714 bytes, 300 lines, `8665d4a0…`), `A-IndianaScones1.log` (26,472, 362, `75f4946d…`), `A-IndianaScones2.log` (20,011, 269, `28119fbe…`). As expected: G1's sizes; **A1** X picked The Dirtbag; the last Rack Up Confirm gave W's console `nextDraw`, `climbOrRest`, Z's title "You must choose a Pitch, Rest, or Trade Assets [Confirm] [Rest] [Trade]" (**class 11 → class 20, once**); **A2** the console line printed the nine actions of class 20 (`actConfirmRequirements`, `actRiskIt`, `actConfirmTrade`, `actRest`, `actConfirmBail`, then the trait's four) and `argKeys` `available_pitches`, `pitch_tracker`, `phase`, `round`, and F5 in Z's and W's tabs changed nothing; **A3** Z (the Cool-headed Crimper) climbed: console `climbOrRest` → `crimperClimbingCards`, "You must choose a Climbing Card [Confirm] [Hide Cards]", the line printed the five actions of class 60, F5 changed nothing (**class 20 → class 60 with a savepoint, F5 in 20 and 60**); **A4** Z chose Second wind (log "chooses Second wind and discards Wild berries!", console `climbingCard`: **class 60 → array 21**), then "Undo Climbing Card": the console `Starting game setup`, `Ending game setup`, `crimperClimbingCards`, the same title as before the choice, both cards shown and neither selected, the log "takes back his move", and a card could be selected again with Confirm enabled (**the restore from array state 21 into class state 60 works: U**); Simul Climb in 60: request `actConfirmAssets.html?deck_assets=1&simul_climb=true&…&spread_assets[]=133&spread_assets[]=156&spread_slots[]=1&spread_slots[]=3`, hand 3 → 6, the log "uses Simul Climb and takes Edge and Heel Hook from the Spread and Cordelette from the deck", still in 60 (**B7's place: the trait's `actConfirmAssets` in class 60**); Z selected card 44 again (message 2), and the turn went `climbingCard` → `nextClimb` → `climbOrRest` (**21 → class 25 → class 20, once each, X next**); **A5** X quit in `climbOrRest`: W's console `Leaving state: climbOrRest`, `nextClimb`, `climbOrRest`, W's title "You must choose a Pitch, Rest, or Trade Assets [Confirm] [Rest] [Trade]", no line for the table in "BGA unexpected exceptions logs", the 100 request-log lines held only SELECTs and a wakeup (**the zombie passed once; which of `ClimbOrRest::zombie()` and `zombieTurn` ran is not readable**); **A6** W's trade (hand 9 → 7, log "trades 3 Crack Assets and draws Undercling from the Portaledge", request `actConfirmTrade.html?portaledge_to_draw=face&…&traded_resources[]=86&…142&…178`, W still asked to act, F5 the same), then W rested (log "rested"): the console `nextClimb`, `matchingTechniques`, `flagPermanentAssets`, `flipPlayedAssets`, `nextDraw`, `drawAssets` (**the last player's 25 → 40**), Z asked to draw 3. X's tab at A4 and all tabs at A5 were refreshed for inactivity.
- **Table B (1011854; W IndianaScones0, Z IndianaScones1), B1–B3**, `B-IndianaScones0.log` (23,581 bytes, 339 lines, `d2e91d51…`), `B-IndianaScones1.log` (30,511, 469, `e7cdfad5…`). **B2** P2 was Dr. Rubo's Wild Ride (1 Face, 2 Crack, 1 Water, 1 Psych), L = Face, Z held 3 Gear, 1 Crack and 1 Slab; "Risk it" with the die forced to 2 and token 11: console `climbOrRest` → `riskSummitBeta` (**class 20 → class 50 by `actRiskIt`**), Z's title "You may use a Summit Beta Token [Continue]", the line printed the six actions of class 50, F5 changed nothing; the Lucky Chalkbag (request `actConfirmLuckyChalkbag.html?…` with no arguments): "You must resolve a Climbing card [Confirm] [Hide card]", console `riskSummitBeta` → `climbingCard` (**class 50 → array 21, `confirmRequirements` run from class 50**), then `nextClimb`, `climbOrRest`. **B3** W climbed P1; both asked to draw 3; round 1, phase "Climb". **B4 stopped (not a port finding):** P1 was Corrugation Corner (2 Gear, 1 Any Skill, 1 Water); Z held 4 Gear, 1 Face, 3 Crack, 2 Slab and 2 Crack on the Asset Board. **Jonathan removed Z's non-Gear cards from the hand by SQL and updated `resource_tracker` to match, so the server and the client agreed**, and still the "Risk it" button was not offered, because of the decided rule (R-19): ignoring the Any Skill icon would let Z climb safely. He express-stopped the table.
- **Table C (1019164; Z IndianaScones0, W IndianaScones1)**, results `p2-3-smoke-v3-results\p2-3-smoke-v3-results.txt` (8,313 bytes, CRLF, 150 newlines, `b38bf19c…`), `IndianaScones0.log` (9,464 bytes, 163 lines, `63a19d62…`), `IndianaScones1.log` (25,855, 405, `282f9fce…`). Overstoker (5) and Rope Gun (1) were already offered, so `debug_setAvailableCharacters` was not called. As expected: **C2** P2 was Closer to the Heart (2 Gear, 1 Face, 2 Slab), L = Slab; "Risk it" with the die forced to 3: Z's title "You may use a Summit Beta Token [Continue]", Water/Psych 4/4, console `climbOrRest` → `riskSummitBeta`; **Energy Drink in 50** (request `actConfirmEnergyDrink.html?…` with no arguments): Water/Psych 4/4 → 5/5, the log "uses Energy Drink and gains 1 Water and 1 Psych", the title still "You may use a Summit Beta Token [Continue]", the console `Leaving state: riskSummitBeta`, `onUpdateActionButtons: riskSummitBeta`, `Entering state: riskSummitBeta` (the known same-state re-entry, U18; **the trait's action ran in class 50 and made no transition**), F5 the same; **Continue** (request `actConfirmRiskSummitBeta.html?…`, no arguments): console `riskSummitBeta` → `selectOpponent` (**class 50 → array 23**), "You must select an opponent to get 1 of your Asset Cards and 1 of your Psych [IndianaScones1] [Confirm]"; then `discardAssets` (22), "You must give 1 Asset card/s to IndianaScones1 [Confirm] 0/1", `climbingCard` (21), and `nextClimb`, `climbOrRest` (**the savepoint chain from class 50 through 22**); **C3** W climbed P1, the Follow Phase states, both asked to draw 3; **C4** W climbed X (Overstoker, a Psych for a Crack); P1 was Half-a-finger (1 Crack, 1 Any Skill, 2 Water): after selecting P1, "As previously climbed, you must select 1 Asset/s to ignore"; **Jonathan chose Water as R** (the client offered it; the rules count Water and Psych as Assets, `RULES.md :311`, with `:389`, `:520`, `:543`, so v3's "never Water or Psych" was too narrow: not a finding), the button was "Climb", and the title read "You must select Assets" (two display findings, below); the climb ran through `climbingCard`, `nextClimb`, the Follow Phase; **C5** the bail: Z's Water/Psych 5/6 → 4/5, the log "IndianaScones0 bails out. He loses 1 Water and 1 Psych and will not take any Assets during the next Rerack Phase", Z's climber on P2 in both tabs, console `climbOrRest`, `nextClimb`, `climbOrRest`, W asked "You must choose a Pitch, Rest, or Trade Assets [Confirm] [Rest] [Trade]" (**class 20 → class 25 → class 20, R-1 as recorded**); W climbed next to X (a Psych for a Face) and was asked to choose Permanent Asset tokens; Z was not asked to draw in the Rerack and the correct log line was shown (R-2 still as fixed; the console shows `nextDraw nextDraw drawAssets`, state 11's self-transition).
- **Consoles (all five stop A logs):** only the framework's lines; no `[FA …]` warning, no raw `${…}`, no `gameui is not defined`. The same-state pairs (`Leaving state: X` / `Entering state: X`, no server transition) appeared after Energy Drink in 50 and after the F5s (the known pattern, D5/U18).
- **Deviations** (Jonathan's file): table A: "X was forced to refresh due to inactivity" and all tabs were refreshed for inactivity at A5; the questions "offered the token and the cards at all" and "message" in A4 were unclear to him (he answered what he saw: the token was offered and used); the title bars until someone acts "disappear quickly" (so message 4's rule); table B: `debug_giveAssets(1,2,3,4)` for B2 and the SQL edit at B4 (above); table C: Overstoker and Rope Gun already offered; Z's `debug_giveAssets(1,2,3,27)` at C2; R was Water (above).

**The static checks** (`p2-3-checks.php`, run from the repo root: `php ../p2-3-harness/p2-3-checks.php [nomutants]`; results `p2-3-harness\p2-3-harness-results.txt`, 151 lines, 22,924 bytes, `29cb8497…`). The framework stubs come from `_ide_helper.php` itself, with a fake `Game` whose 14 `act*` methods are generated from the declarations in HEAD's `Game.php` (each checked to occur once). Each mutant runs in its own PHP process, so a mutant that does not even load counts as caught.
- **Checks:** the file set (exactly `states.inc.php` modified and the four new files untracked; the eighteen read-only files, the eight existing class and trait files included, unchanged; `dbmodel.sql` LF 2,130 bytes; the five files pure CRLF; one final CRLF in each new file); `states.inc.php` loaded and equal to HEAD's minus 20, 25, 50 and 60, key by key and in order (19 states, 56 `possibleactions`), and textually HEAD without `:27–38`, `:88–96`, `:216–236`; each class against HEAD's entry (id, type value, name, descriptions wrapped in `clienttranslate` where the entry wraps them, transitions with `===`, `updateGameProgression`, `initialPrivate` null, every target an existing state, the `#[PossibleAction]` set with the trait's equal to `possibleactions`, own `act` methods exactly the lists above, no `actUndoClimbingCard`, `getArgs` only for 20 and returning exactly `argClimbOrRest()`'s value, `onEnteringState` only for 25 calling exactly `stNextClimb` and returning nothing, `zombie()` only for 20, 50 and 60, the constructor `(protected Game $game)`); every delegating method's parameters (position, name, type, optional, default, attributes with their arguments) equal to the `Game` method's, `public`, `void`, passing its arguments through in order under strict types, with explicit values and with the defaults; the three zombies (calls, returned transition `'zombiePass'` → 25, and the residual against `zombieTurn`'s `default` branch); the counts; no `case` for the four names in `Game.php`.
- **Counts** (tokenizer): `Game.php` `getActivePlayerName` 1, `getPlayerNameById` 68, `nextState` 115, `getActivePlayerId` 32, `checkAction` 0, `addZombiePlayer` 1, all as at HEAD. The new files call no `nextState`, `getActivePlayerName`, `jumpToState` or `changeActivePlayer` (0 each).
- **Control passes; 131 of 131 mutants killed.** Class arguments (transition targets in all four classes, as a string and as `::class`, a transition name in 20, 25 and 50, 50's unused `climbOrRest` dropped, 60's `climbingCard` renamed `drawClimbingCard`, four order swaps, an extra transition, 50's `zombiePass` dropped, twelve description and `clienttranslate` mutants, `descriptionMyTurn` dropped, five name mutants, four types, four ids, `updateGameProgression` on 25 dropped and false and added to 20 and 60); `#[PossibleAction]` dropped (seven) and the traits' `use` dropped (three); `UndoClimbingCardAction` added to 20 and 60, the trait used by 25, an extra own action; six delegated-argument mutants (two pair swaps, a dropped argument, a wrong method); eleven parameter attribute, default, name, nullable and magic-parameter mutants; an `act` returning a transition or the `Game` value, not delegating; `getArgs` calling the wrong function, returning `[]`, dropped and added to 50; `onEnteringState` calling the wrong function, not delegating, returning a transition, dropped; zombies returning the wrong transition (three), skipping `addZombiePlayer` (three), calling `nextState`, dropped, added to 25; strict types dropped, a namespace, the constructor not protected; LF endings, no final newline, two final newlines, two classes missing; four `states.inc.php` states left in place, an extra blank line removed and added, a blank line after state 21 removed, a transition and a `possibleactions` of other states changed, no final newline; read-only files changed (`Game.php` three ways, `UtilTrait.php`, both traits, `DrawAssets.php`, `CharacterSelection.php`, `firstascent.js`, `dbmodel.sql` as CRLF). Three mutants did not apply at first because their anchors were ambiguous (`98 => array(` also occurs in a commented block, `:203`) or a tab (`:6594`); the anchors were fixed before any result was used.

**The diff and the commit message** (built in the scratch clone `p2-3-harness\scratch-repo`, one commit `197f51f` on `1c63fc1`, so the real repo's object store was untouched; applying the diff to a fresh clone (`apply-check\`) with `git apply --cached` gave a staged diff identical to it):

| File | Lines | Bytes | SHA-256 | `index` lines |
|---|---|---|---|---|
| `p2-3-classes.diff` (= `p2-3-smoke.diff`, `cmp` identical) | 322 | 11,699 | `2b5c98c2ed295d5bbde0ac51ab9c7dc521974f90308f8c488e7ec71850faa5d1` | the four new files `0000000..` (`91a02bb`, `0cceead`, `99ab04c`, `e1984fc`); states `c28c87a..3beac8a` |

(`--stat`: 5 files, 231 insertions, 42 deletions.) `p2-3-msg-1.txt` (24 lines, 1,401 bytes, `7fc734ff…`): `struct: climbOrRest, nextClimb, riskSummitBeta and crimperClimbingCards as State classes (P2.3)`, ending `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

**Stop B (the playtest), played by Jonathan 2026-12-03** (list `p2-3-playtest-v1.md`, 140 lines, 10,931 bytes, LF, `0bde9551fb295a1b8a0f55682fe34466f610d992994ccf03d66aa754d5246084`, approved as written (message 7); outcome tables `outcome-tables-stopB.md`; results `p2-3-playtest-v1-results\`: `p2-3-playtest-v1-results.txt` (5,633 bytes, CRLF, 102 newlines, `dada8b27…`), `IndianaScones0.log` (W, 26,499 bytes, 402 lines, `3e7726e3…`), `IndianaScones1.log` (Z, 28,241, 439, `cfbc5f74…`)). **As expected: the game ran from character selection to `gameEnd` on table 1016564 (W IndianaScones0 The Overstoker, Z IndianaScones1 the Cool-headed Crimper), with nothing stalled or repeated.** Z won 7 to 4, with the scorecard in both tabs. Consoles: only the browser's Permissions-Policy and blocked-script lines. Two choices Jonathan made while playing: every climb was on a Pitch nobody had climbed (no ignore step), and in D3 he copied W's `Entering state:` lines from the Bomber Anchor's Confirm to the climb's Confirm.
- **What stop B showed for the first time:** **D2** 60 → 27: Z (Crimper) chose Chopped bolts (2): console `crimperClimbingCards` → `addTokenToPitch`, Z's title "You must select an Asset Token (gear) (face) (crack) (slab) [Confirm] [Hide card] [Undo Climbing Card]", W's "IndianaScones1 must select an Asset Token and Pitch [Hide card]"; after the token `nextClimb`, `climbOrRest` (**class 60 → array 27 → class 25 → class 20**). **D3** Bomber Anchor (9) in `climbOrRest` through the trait: request `actConfirmBomberAnchor.html?…&discard_ids[]=130&discard_ids[]=166&portaledge_to_draw[]=0&…=0&…=1&…=1`; W was asked again to choose a Pitch, Rest or Trade; W's console `Leaving state: climbOrRest`, `onUpdateActionButtons: climbOrRest`, `Entering state: climbOrRest`, **one same-state re-entry with no server transition** (both bodies it calls return early under `bomber_anchor`: the known pattern, U18, which stop A also saw with Energy Drink in `riskSummitBeta`; not a P2.3 finding). **D4** 20 → 27: W climbed with Rockfall (63): console `climbOrRest` → `addTokenToPitch`; W's title "You must select an Asset Token (gear) (face) (crack) (slab) [Confirm] [Hide card]", Z's "IndianaScones0 must select an Asset Token and Pitch [Hide card]"; after the token `nextClimb`, `climbOrRest`; Z (Crimper) then climbed with `"44,5"`. **D5** the last round: the final-round banner appeared; the Follow Phase `matchingTechniques`, `flagPermanentAssets`, `choosePermanentAssets`, `grantPermanentAssets`, `flipPlayedAssets`, then `preGameEnd` and `gameEnd` (**the last Climb Phase's 25 → 40 and the game's end**); nobody was asked to draw.
- **The `addTokenToPitch` title bars differ by design:** Z, the Crimper, gets [Undo Climbing Card] and W doesn't, because the client offers it only to character 10 (`firstascent.js:2728`).
- **Deviations:** Jonathan's choices above; Z called `debug_giveAssets(27)` at D4; the climbs were on unclimbed Pitches. A list-format request: now that the bullets are checkboxes, indent the sub-bullets more (made a `PROCEDURES.md` rule below).

**Not played, and why**
- **Still open (message 7):** `zombie()` in `riskSummitBeta` and in `crimperClimbingCards`, and `zombiePassClimb` (a player quitting during `drawAssets` while a Climbing Card is in play, class 10 → class 25). A zombie needs its own 3-player table (a second quit at a 2- or 3-player table leaves one human); stop A zombified a player in `climbOrRest`, which is what the plan's P2 playtest asks for.
- **Not shown by P2.3:** `riskSummitBeta`'s other exits (50 → 24, 50 → 27, 50 → 20); a Lucky Chalkbag roll from a climbing card (21 → 50); a restore into class 50 or 20 (the savepoint is taken after the action, so a restore from 21 goes to 60, 21 or 27 only); a jump to a class state's id with `debug_goToState`; the States doc's "any state" fallback (P2.7); existing tables (D12); F13 (not planned).
- **Can't happen:** F5 inside class 25 (a GAME state).
- **Still UNVERIFIED from earlier steps:** F3, F2, the steal's entry for an empty `tucked_card_type`, that an empty list arrives as an absent key, and what triggers the same-state re-entry (D5, U18; two more instances here). P2.3 doesn't reach them.

**The rules check** (decision 11; the four states' own entry, exit and args, against `RULES.md` p. 7 (the Climb Phase, trading in, Risk It, retreating), p. 8 (Summit Beta Tokens, `:268`, `:285`), p. 9 (Second and Third Ascents) and p. 15 (Cool-headed Crimper, `:554`)). Four items, in `RULES_CHECK.md`'s new section "The Climb Phase turn: Risk It, the Crimper and the leaving player": **R-19** the decided Risk It rule (ACCEPTED, Jonathan's statement quoted, enforced in the client only: `modules/utils.js` `checkPotential` `:4484–4595`, `firstascent.js` `:3402–3414`, `:6929–6936`, `:7110`, `updateRequirementsForSB` `utils.js:4302`; the server's `riskIt` `:1831` and `confirmRequirements` `:1229` don't recheck); **R-20** the Psych check after a die roll of 3 in `actConfirmRiskSummitBeta` and Lucky Chalkbag, which leaves out the Pitch's own Psych that `riskIt` includes (suspected bug [inferred], OPEN); **R-21** the Crimper's Undo Climbing Card after choosing (implementation-only feature, OPEN, seen at stop A); **R-22** a player who leaves during a Climb Phase turn (implementation-only feature, OPEN, seen at stop A). **R-1's dated note:** the ported code behaves as recorded (table 1019164, C5). Matching, so not items: climb or rest and the rest's skip of the Climb and Follow turns (`actRest` `:2123`), trading in 3 cards of a type (`actConfirmTrade` `:2047`), the die's outcomes and the retreat (`riskIt` `:1831`), Lucky Chalkbag's reroll (p. 8 `:285`), Summit Beta tokens at any time on one's turn (p. 8 `:268`, `:800`: the any-time trait in 20, 50 and 60), the Crimper's two cards, one chosen and one discarded (`actConfirmCrimperClimbingCard` `:5217`), the phase ending once each player has had a turn (`stNextClimb` `:5852`), and a second ascent forcing the ignoring of Assets (the client, `:3402`). The lists follow the rules (p. 5, Rack Up 5, 5, 6; p. 7; p. 9; p. 13, no final Rerack; R-1; the die and the cards as printed: card 44 a, card 2 and card 63 add a token): no rules finding for the lists.

**Findings**
- **R-19 to R-22** (above), and R-1's note.
- **`TODO.md`, Client bugs** (no step assigned; P2.3 changed no client code, so each predates it **[inferred]**): after Simul Climb in `crimperClimbingCards` the two Climbing Cards stay hidden (the title bar offers [Show cards]; table 1016034, A4); after the ignore step the title bar reads "You must select Assets" and should read "You must select Asset/s" (table 1019164, C4); "you" isn't in the player's colour in the "As previously climbed, you must select 1 Asset/s to ignore" title bar (C4).
- **`TODO.md`, Server bugs** ([inferred], no step assigned): the decided Risk It rule is enforced only in the client (R-19); R-20's Psych check, as a fourth finding under the existing `riskSummitBeta` and Lucky Chalkbag entry (for P5.10).
- **`TODO.md`, Planned improvements:** the timing of the "discarding Climbing card" title bar message needs investigating (table 1016564, D4), after the add-token cards' log line entry.
- **`PROCEDURES.md`, "Playtest lists"** (a grant extension for that section only, messages 4 and 6, applied from smoke v3 and from stop B's list on): four rules (title bars that flash by, naming which Confirm, task-list items, and "Before you start" versus a "Standing setup" section), and, from message 9's request, indenting sub-items under task-list items by four spaces.
- **U4, U5 and U6** (`MIGRATION_PLAN.md` §1.7) and §1.1's [unverified] list: updated (below).
- No other finding. The Crimper's extra [Undo Climbing Card] in `addTokenToPitch` is by design.

**What U4, U5 and U6 and the unverified list say now.** U4: class → class (11 → 20, 20 → 25, 25 → 20 with the active player changed, 20 → 50, 20 → 60), class → array (20 → 21, 20 → 27, 50 → 21, 50 → 23, 60 → 21, 60 → 27, 25 → 40), array → class (21 → 25, 27 → 25) and F5 in classes 20, 50 and 60 all work. U5: a zombie in class 20 passed once; for 20, 50 and 60 `zombieTurn`'s `default` gives the same result, so U5 there rests on the turn passing once plus P2.2's class-10 result; `zombiePassClimb` and zombies in 50 and 60 stay open. U6's trait part: offered and ran in classes 20 (Bomber Anchor), 50 (Energy Drink) and 60 (Simul Climb). New in §1.1: a savepoint taken in a class state's action and a restore into a class state both work.

**What the next session does:** the next step of the plan, **P2.4** (`climbingCard` (21), `discardAssets` (22), `selectOpponent` (23), `selectPortaledge` (24), `portaledgeAll` (26), with `UndoClimbingCardAction` in the classes that allow it), or whichever Jonathan names. Notes for it: state 21's class gets `actUndoClimbingCard` (the savepoint's restore from 21 into class 60 already works, so a class 21 restoring into a class state is the same mechanism); the client offers [Undo Climbing Card] in 21 only to character 10; a class 22's `confirmAssetsForDiscard` reaches `confirmRequirements` (`:3647`) and takes the savepoint from an array state's action today.

**Jonathan's messages to this session, in full** (message 1 is the prompt; each is quoted verbatim, mine only; the `<pasted_content>` wrapper is left out):

**Message 1**

~~~~markdown
Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio\.

# P2.3, session 1 of 2: climbOrRest (20), nextClimb (25), riskSummitBeta (50) and crimperClimbingCards (60) as State classes

## 1. The grant

You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. The phase is "migration" (`misc/docs/PROCEDURES.md`): code changes are made only as steps of `misc/docs/MIGRATION_PLAN.md`, one step per session.

This session runs **P2.3** (`MIGRATION_PLAN.md`, "Phase P2: server State classes", line 788 at `1c63fc1`; P2.3's row at line 809). P2.1 and P2.2 made six State classes and the two traits. P2.3 converts the Climb Phase's turn state (20), its loop state (25) and the two side states entered from it (50, 60). From now on every Climb Phase turn passes through class states, so a broken arc here stalls every game. This is session 1 of 2. It **may change code** in these files only, and only as §3 describes:
- `modules/php/States/ClimbOrRest.php`, `NextClimb.php`, `RiskSummitBeta.php`, `CrimperClimbingCards.php` (new)
- `states.inc.php` (entries 20, 25, 50 and 60 removed, nothing else)

Everything else is read only, including `modules/php/Game.php` (no edit is expected: decisions 4 and 5), `modules/php/UtilTrait.php`, the six existing files in `modules/php/States/` and `modules/php/States/Traits/`, `firstascent.js`, `modules/utils.js`, `material.inc.php`, `_ide_helper.php`, `bga-framework.d.ts`, `firstascent.view.php`, `firstascent_firstascent.tpl` and `dbmodel.sql`. If the reading finds a reason to change any other file, `Game.php` included, stop and ask.

Docs this session may edit:
- `misc/docs/progress.md`: a new entry at the top (§10).
- `misc/docs/MIGRATION_PLAN.md`, only where §10 lists.
- `misc/docs/RULES_CHECK.md`: one new section for the four states, and one dated note under R-1 (decision 11). Nothing else in the file.
- `misc/docs/TODO.md`: new findings only, each in an existing entry if one fits. Nothing else in the file.

Files outside the repo go in `D:\Documents\BGA Studio\`, with names starting `p2-3-`. Put scripts and the scratch clone in `D:\Documents\BGA Studio\p2-3-harness\`. You may read and copy from `p2-2-harness\`, `p2-2-s2\`, `p2-1-harness\` and `p2-1-s2\` in that folder; don't change anything in them.

**Git:**
- No code is committed in this session. At the end, the whole change is in the working tree, uncommitted, with nothing staged. The new files stay untracked (no `git add`, no `git add -N`). Build every diff in the scratch clone, so the diffs include the new files. Session 2 makes the code commit after my Studio playtest.
- The only commit is the `docs:` commit of §10, staged by explicit path, made and pushed on my approval of the docs.
- `git stash list` shows `stash@{0}: On main: superseded by handoff` (old P1.8 files). Leave it alone.

No deploy and no Studio file operation (I do both), and nothing on the BGA Production site. No installs without my confirmation (PHP 8.4 CLI is available; node is not). Anything outside this grant needs my explicit go-ahead.

**Model and effort:** this session runs on Opus 5.5 at High effort. Record both in the entry.

**Working rules:**
- The working copy is CRLF and the index LF (`core.autocrlf` is on). `dbmodel.sql` is LF in the working copy: never check it out, restore it or reset it.
- Edit existing files by script with exact-match checks (each old text must occur exactly once), keeping each file's line endings. The docs don't all share one ending (`RULES_CHECK.md` and `UX_CHANGES.md` are LF): check each before editing. Write the new PHP files with CRLF in the working copy and one final newline; their diffs are LF.
- `git diff`: put `--output=<file>` before any `--`, and never use a `>` redirect for a diff.
- Cite line numbers with the version they are at. Lines in this prompt are at HEAD `1c63fc1`. Check every line and range I give against the file. Record each one that's wrong in the entry, in a list titled "Where the readings and the code differ".
- Count calls with PHP's tokenizer (`token_get_all`), not `grep -c`. A method call counts when the name follows `->`, `?->` or `::` and is followed by `(` (`p2-2-harness\methcount.php` does this).
- Tag what you haven't seen as UNVERIFIED and what you reasoned as [inferred]. In the docs, anything read from the code rather than observed on Studio stays [inferred].
- After every PHP edit, run `php -l` on the changed and new PHP files and `php misc/tests/technique_matching.php modules/php/Game.php`.
- The new files use `declare(strict_types=1);`, as P2.1's and P2.2's classes do. Check that every call they make passes the types its callee declares under strict types.
- Describe files from measurements, not memory: every size, stat and ending you write in the docs comes from a command run on the file. Both P2.1's and P2.2's docs reviews caught `states.inc.php`'s ending described wrongly: it ends with `);` and four newlines (four CRLFs in the working copy).

## 2. Read first

- `misc/docs/progress.md`: P2.2's two entries, "2026-12-02 … in progress, session 1" (its prompt, message 1, is the model for this one; its outcome tables, static checks and stops are the pattern) and "2026-12-02 … done". Also P2.1's "done" entry.
- The P2.2 classes and traits, `modules/php/States/DrawAssets.php`, `NextDraw.php`, `NextRound.php`, `Resting.php`, `Traits/AnyTimeSummitBetaActions.php` and `Traits/UndoClimbingCardAction.php`: the shape to follow.
- `misc/docs/MIGRATION_PLAN.md`:
  - §1.1 (`states.inc.php` vs State classes, line 122), including its [unverified] list;
  - §1.7's table, the U4, U5 and U6 rows (lines 250–252);
  - §2.1 (rules for every step, line 270) and §2.2 (S-smoke, line 288);
  - "Phase P2" (lines 788–821): the shared shape, the steps table, "Repros", the P2.1 and P2.2 status paragraphs;
  - §3.1, the `States\*` and `States\Traits\*` rows (lines 1122–1124);
  - §5 (server port and rules checking, line 1391).
- `misc/docs/PROCEDURES.md`: "Playtest lists" (line 25) and "Commits" (line 82). `misc/docs/BGA_PITFALLS.md`: "Studio file hygiene" and "Replays".
- `misc/docs/RULES.md`: "Climb Phase" (lines 203–247: climb or rest, use Assets, draw a Climbing Card, trading in cards, Risk It, retreating), "Summit Beta Tokens" (line 281) and "Cool-headed Crimper" (line 554). `misc/docs/RULES_CHECK.md`: its layout, R-1 (line 18) and R-16 to R-18 (lines 169–).
- The framework docs:
  - `misc/docs/bga/current/game-files/State classes_ State directory - Board Game Arena.md`, especially `getArgs` (:270–333), `onEnteringState` and its return values (:335–399), `act*` and the fallback to `Game.php` (:401–420), `zombie` (:459–483), "Creating subfolders in the States folder" (:491–493), "Migrating…" (:621–643);
  - `misc/docs/bga/current/game-files/Main game logic_ Game.php - Board Game Arena.md`, "Actions (autowired)" (about line 781) and "Undo moves" (:1689–1715);
  - `misc/docs/bga/current/studio/Tools and tips of BGA Studio - Board Game Arena.md`, "Zombify a player" (:63–65).
- `_ide_helper.php`: `namespace Bga\GameFramework\States` (`PossibleAction`, `GameState`), `StateType`, and in `GamestateMachine`: `jumpToState`, `nextState`, `changeActivePlayer`, `getCurrentMainState`, `runStateClassZombie`, `undoRestorePoint`, `undoSavepoint`.

## 3. My decisions for P2.3

1. **Scope and shape.** Four State classes in `modules/php/States/`, namespace `Bga\Games\FirstAscent\States`, in P2.2's shape (extending `Bga\GameFramework\States\GameState`, constructor `(protected Game $game)`): `ClimbOrRest` (20, `StateType::ACTIVE_PLAYER`), `NextClimb` (25, `StateType::GAME`), `RiskSummitBeta` (50, `StateType::ACTIVE_PLAYER`), `CrimperClimbingCards` (60, `StateType::ACTIVE_PLAYER`). Each passes, from today's array entry:
   - the same `id` and `type`;
   - `name:` the legacy name (`'climbOrRest'`, `'nextClimb'`, `'riskSummitBeta'`, `'crimperClimbingCards'`), because the client switches on it;
   - `description` and, for 20, 50 and 60, `descriptionMyTurn`, as the same strings, character for character (state 25's description is `""`);
   - `transitions` with the same names and the same numeric ids, in the same order (no `::class` values). That includes 50's `'climbOrRest' => 20`, which no PHP line appears to use [inferred; the reading confirms], and 60's `'climbingCard' => 21` (not `drawClimbingCard`). A transition no code uses still stays: the port changes no transition;
   - `updateGameProgression: true` for 25 only.

   Entries 20, 25, 50 and 60 are removed from `states.inc.php`, each with the blank line after it. Every other state stays byte-identical. **Stop rule** (report before writing code): the reading finds anything that names states 20, 25, 50 or 60 in a way this shape would break (a `jumpToState` with one of these ids, a state-type or name check, a `possibleactions` read). `debug_goToState` (`UtilTrait.php:928`) calls `jumpToState` with any id. Say from the docs and the stub whether a jump to a class state's id works, but don't treat it as a stop.
2. **Delegation: the `Game` bodies keep their transitions.**
   - `ClimbOrRest::getArgs(): array` returns `$this->game->argClimbOrRest()` (`Game.php:5287`). States 50 and 60 have no `args` today, so their classes have no `getArgs`.
   - `NextClimb::onEnteringState(): void` calls `$this->game->stNextClimb()` (`:5852`) and returns nothing.
   - Each class declares its own state-specific actions as `#[PossibleAction]` methods delegating to `$this->game`, in the shape of `Resting::actConfirmPortaledge`. Each is allowed in exactly one state today, and none is called from inside `Game.php` [inferred; confirm]:
     - 20: `actConfirmRequirements` (`:1172`), `actRiskIt` (`:1185`), `actConfirmTrade` (`:2047`), `actRest` (`:2123`), `actConfirmBail` (`:2015`);
     - 50: `actConfirmLuckyChalkbag` (`:4926`), `actConfirmRiskSummitBeta` (`:5157`);
     - 60: `actConfirmCrimperClimbingCard` (`:5217`).
   - Every delegating `act*` method copies its `Game` method's parameters exactly (names, types, defaults, attributes, the magic `int $activePlayerId` where the `Game` method has it, the trailing comma's position doesn't matter), passes them through in order, and returns nothing. The `Game` methods keep their names, signatures, attributes and `nextState(...)` calls.
3. **The traits.** `ClimbOrRest`, `RiskSummitBeta` and `CrimperClimbingCards` each use `AnyTimeSummitBetaActions`. None uses `UndoClimbingCardAction`: none of the four states allows `actUndoClimbingCard`. Both trait files stay unchanged. Each class's set of `#[PossibleAction]` methods, its own and its trait's, equals its state's `possibleactions` today. State 60 lists `actConfirmAssets` since B7's fix (`512ce89`, P0.2), so the plan row's fallback branch for an unfixed B7 doesn't apply; §10 notes it.
4. **The zombie port.** States 20, 50 and 60 reach `zombieTurn`'s `default` branch today (`Game.php:6567`: `addZombiePlayer` at the top, then `nextState("zombiePass")`, so → 25). Each of the three classes gets `zombie(int $playerId): string`, calling `$this->game->addZombiePlayer($playerId)` first and returning `'zombiePass'`, as `Resting` does. `zombieTurn` stays as it is: no case is removed, and its `default` branch still serves the array states. Report the port as a residual against the `default` branch (`MIGRATION_PLAN.md` §2.1, "Verbatim moves").
5. **No name line.** The only `getActivePlayerName` call left in `Game.php` is `stPreGameEnd`'s (`:6523`, P2.6). Check with the tokenizer that none of the eight bodies, `argClimbOrRest`, `stNextClimb`, or the private bodies they reach (`confirmRequirements` `:1229`, `riskIt` `:1831`, `requirementsEntryArgs` and any others the reading finds) calls it. If one does, stop and report; I decide.
6. **One code commit:** `struct:` the four State classes and entries 20, 25, 50 and 60 removed from `states.inc.php`. No `fix:` commit. If the reading finds that a second commit is needed, stop and say why.
7. **`stNextClimb`'s fall-through: no code change.** `stNextClimb` (`:5852–5888`) transitions only if `count($finished_climbing)` equals the player count with an empty `array_diff` (`followPhase`), or is lower (`climbOrRest`). If the count equals the player count with a non-empty `array_diff` (a duplicate in place of a missing player), or exceeds it, neither branch runs and the game state would stall [inferred]. The reading says whether any path can produce such a list: a zombie, `next_climber`, a rest, a bail, an undo, a Crimper turn, or the round's reset. If one can, add a `TODO.md` entry under "Server bugs" ([inferred], no owning slice) and tell me. If none can, say why in the entry. Either way the port changes nothing here.
8. **The undo and the savepoints.** `undoSavepoint()` is called only in `confirmRequirements` (`:1806` before `nextState('crimperClimbingCards')` `:1808`; `:1821` before `addTokenToPitch` `:1825` or `drawClimbingCard` `:1827`). `confirmRequirements` is reached from `actConfirmRequirements` (`:1182`, state 20), `riskIt` (`:1945`, via `actRiskIt`, state 20), `actConfirmLuckyChalkbag` (`:5049`, state 50) and `confirmAssetsForDiscard` (`:3647`, state 22). After P2.3, the savepoint is taken by an action of a class state. An Undo Climbing Card from 21, after a Crimper's choice in 60, restores into **60, a class state**. P2.2 showed only a restore from a class state into an array state (10 → 21). Both are UNVERIFIED until stop A.
9. **Stop A** runs on the final code (there is one commit). For each probe, before the list goes out, write a table of every outcome you can foresee and, for each, which readings it rules out and what follows. A probe whose outcomes can't tell its readings apart must be redesigned, not sent. Every step that pastes into the console gets an outcome row for "`gameui is not defined`": switch the Console's context to the game frame and paste again.
10. **Testing:**
    - the static checks with a mutation test (§7), stop A (§6) and stop B (§9);
    - no harness of the P1.6–P1.9 kind: no action's input values change; confirm it;
    - confirm from the diff that no notification, and no notification argument's value, changes. F13 isn't one of P2.3's planned repeats, so no replay check;
    - no existing-table check (D12). A fresh table everywhere.
11. **The rules check** (`MIGRATION_PLAN.md` §5, D11), records only, no logic change. Write one new `RULES_CHECK.md` section for `climbOrRest`, `nextClimb`, `riskSummitBeta` and `crimperClimbingCards`: the states' own entry, exit and args, against `RULES.md`'s Climb Phase (lines 203–247: climbing or resting, trading in cards, Risk It and the Risk Die, retreating), the Summit Beta Tokens (Lucky Chalkbag, line 285) and the Cool-headed Crimper (line 554).
    - Record only deviations and silent areas, each with the next free `R-n` (R-19 onward), status OPEN. Don't settle any of them; put each question for me in your report, with your view.
    - R-1 (bail, line 18) is the plan's P2.3 check (`MIGRATION_PLAN.md:817`). After the bail at stop A, add a dated note under R-1 saying whether the ported code behaves as R-1 records.

## 4. Facts gathered by the design discussion (recheck them)

These were read at `1c63fc1` (code as at `24c9c18`), not run. Check each one, and say in the entry where you agree and where you don't.

- **`states.inc.php`** (loaded: 23 states, 76 `possibleactions` entries; 267 newlines, ending `);` and four newlines):
  - state 20 at `:27–37`: `activeplayer`; args `argClimbOrRest`; `possibleactions` `actConfirmRequirements`, `actRiskIt`, `actConfirmTrade`, `actRest`, `actConfirmRerack`, `actConfirmEnergyDrink`, `actConfirmAssets`, `actConfirmBomberAnchor`, `actConfirmBail`; transitions `drawClimbingCard` → 21, `selectOpponent` → 23, `nextClimb` → 25, `addTokenToPitch` → 27, `riskSummitBeta` → 50, `crimperClimbingCards` → 60, `zombiePass` → 25; no `updateGameProgression`;
  - state 25 at `:88–95`: `game`; description `""`; action `stNextClimb`; `updateGameProgression` true; transitions `climbOrRest` → 20, `followPhase` → 40;
  - state 50 at `:216–225`: `activeplayer`; no args; `possibleactions` `actConfirmRerack`, `actConfirmEnergyDrink`, `actConfirmBomberAnchor`, `actConfirmLuckyChalkbag`, `actConfirmAssets`, `actConfirmRiskSummitBeta`; transitions `climbOrRest` → 20, `drawClimbingCard` → 21, `selectOpponent` → 23, `selectPortaledge` → 24, `nextClimb` → 25, `addTokenToPitch` → 27, `zombiePass` → 25;
  - state 60 at `:227–235` (its keys are indented 11 spaces, not 12): `activeplayer`; no args; `possibleactions` `actConfirmCrimperClimbingCard`, `actConfirmRerack`, `actConfirmEnergyDrink`, `actConfirmBomberAnchor`, `actConfirmAssets`; transitions `climbingCard` → 21, `addTokenToPitch` → 27, `zombiePass` → 25;
  - the lines removed are `:27–38`, `:88–96` and `:216–236`, 42 lines and 2,455 LF bytes in all. Afterwards the file loads with 19 states and 56 `possibleactions` entries, and has 225 newlines, 10,309 LF bytes (10,534 CRLF bytes), still ending `);` and four newlines [inferred; measure].
- **Transitions** (after P2.3, "class" means a State class):
  - into 20: from 25 and 50, and from P2.2's classes 11 and 12 (`climbOrRest`);
  - into 25: from the array states 21, 22, 23, 24, 26, 27, 28, 29, 30, 31 and 32, from class 10 (`nextClimb`, `zombiePassClimb`), and from 20, 50 and 60;
  - into 50: from 20 and 21; into 60: from 20 and 22;
  - out to array states: 20 → 21, 23, 27; 50 → 21, 23, 24, 27; 60 → 21, 27; 25 → 40.
- **`Game.php`** (blob `a5cec553dfc2448ae52fa9d6debeb92de8dafc9c`):
  - `actConfirmRequirements` `:1172` and `actRiskIt` `:1185`: the same eight parameters (`#[IntArrayParam] array $requirements`, `#[IntArrayParam] array $selected_tokens`, `#[IntParam(min: 0)] int $selected_hex`, `#[IntParam(min: 0)] int $selected_pitch`, `bool $extra_water`, `#[IntArrayParam] ?array $selected_resources = null`, `#[IntArrayParam] ?array $selected_summit_betas = null`, `string $trifecta_selections = ''`), each calling `requirementsEntryArgs` and then the private `confirmRequirements` (`:1229`) or `riskIt` (`:1831`);
  - `actConfirmBail(int $activePlayerId)` `:2015` (`nextState('nextClimb')` `:2044`); `actConfirmTrade(int $activePlayerId, #[IntArrayParam] array $traded_resources, #[StringParam(alphanum: true)] string $portaledge_to_draw)` `:2047` (no transition); `actRest(int $activePlayerId)` `:2123` (`nextState('nextClimb')` `:2135`);
  - `riskIt`'s transitions: `riskSummitBeta` `:1956`, `:1989`; `selectOpponent` `:1964`, `:1997`; `nextClimb` `:1977`, `:2010`; and `confirmRequirements` at `:1945`;
  - `actConfirmLuckyChalkbag()` `:4926` (`confirmRequirements` `:5049`; `nextState` `selectOpponent`, `nextClimb` and `selectPortaledge` at `:5057–5151`); `actConfirmRiskSummitBeta()` `:5157` (`selectOpponent` and `nextClimb`, `:5176–5212`); `actConfirmCrimperClimbingCard(#[StringParam(alphanum: true)] string $chosen_id, #[StringParam(alphanum: true)] string $discard_id)` `:5217` (`addTokenToPitch` `:5252`, `climbingCard` `:5254`);
  - `argClimbOrRest` `:5287`; `stNextClimb` `:5852` (`changeActivePlayer` `:5867` and `:5880`, `nextState('followPhase')` `:5881`, `activeNextPlayer` `:5884`, `nextState('climbOrRest')` `:5886`). The arg and state functions have no visibility keyword, so they are public;
  - no PHP line calls `nextState('climbOrRest')` from state 50's actions: the two in `Game.php` are `stNextClimb`'s and `stNextRound`'s (`:6431`), and `UtilTrait.php`'s `nextRound` has one (`:260`);
  - `zombieTurn` `:6567`, `addZombiePlayer` at `:6569`, the `default` branch `:6592–6594`;
  - the deprecated `state()` reads (`:798`, `:835–839`, `:4171`, `:5768`, `:5842`) and `UtilTrait.php`'s `getCurrentMainState()` reads name none of the four states;
  - tokenizer counts: `checkAction` 0, `getActivePlayerName` 1 (`:6523`), `getPlayerNameById` 68, `getActivePlayerId` 32, `nextState` 115.
- **`UtilTrait.php`** (unchanged since P2.1): `debug_goToState` `:928`, `debug_setAvailableCharacters` `:938`, `debug_stackClimbingDeck` `:983`, `debug_stackSummitBeta` `:1009`, `debug_giveSummitBeta` `:1036`, `debug_endGameSoon` `:1137`, `debug_stackAssetDeck` `:1194`, `debug_giveAssets` `:1211`, `debug_forceDie` `:1270`.
- **The client** (read only). State names: `'climbOrRest'` at `firstascent.js:1911`, `2456`, `2596`, `3313`, `6264`, `6276`, `6295`, `6309`, `8155`, `12775`, `12821`, `12941` and `modules/utils.js:2096`, `2099`, `2108`, `2116`, `4126`; `'riskSummitBeta'` at `firstascent.js:2379`, `2563`, `2861`, `6208`; `'crimperClimbingCards'` at `519` (through `gamedatas.current_state`), `2387`, `2865`, `2882`, `4218`; `'nextClimb'` nowhere. The sends: `actConfirmBail` `:3585`, `actRest` `:3634`, `actConfirmTrade` `:3910`, `actRiskIt` `:4176`, `actConfirmRequirements` `:4189`, `actConfirmLuckyChalkbag` `:6188`, `actConfirmRiskSummitBeta` `:6413`, `actConfirmCrimperClimbingCard` `:6690`.
- **What P2.1 and P2.2 showed** (their "done" entries): `nextState` names inside delegated bodies work in class states; `getArgs` delegation fills the description's `${…}`; `onEnteringState` delegation, with a `nextState` inside taking effect at once, including after a `changeActivePlayer` (`stNextRound`, 11 → 12 → 20, once); trait `#[PossibleAction]` methods reach the client and run; `zombie()` returning a transition name; F5 in class states; an undo restoring from class state 10 into array state 21. Not shown: a savepoint taken in a class state, a restore into a class state, `zombiePassClimb` (10 → 25), U6's "any state" fallback (P2.7).
- **Blobs at HEAD:**

  | File | Blob | LF bytes | Newlines | Final newline |
  |---|---|---|---|---|
  | `modules/php/Game.php` | `a5cec553dfc2448ae52fa9d6debeb92de8dafc9c` | 354,835 | 6,661 | no |
  | `modules/php/UtilTrait.php` | `881d21a56b04444f26d0b6a342f6826c39c051f7` | 78,144 | 1,594 | no |
  | `states.inc.php` | `c28c87abde6e234870b0f5bcd3fdb787032fc3e0` | 12,764 | 267 | yes |
  | `modules/php/States/DrawAssets.php` | `d1d9b3f15512ee81ab81263e65f22e50747b8da2` | 1,558 | 50 | yes |
  | `modules/php/States/Resting.php` | `2ff5eb90b8b798587ae55f4508bc8317bcf1af01` | 1,450 | 50 | yes |
  | `modules/php/States/Traits/AnyTimeSummitBetaActions.php` | `fc9085921b00375c0025d5e55e3623f8fb04d392` | 1,488 | 42 | yes |
  | `firstascent.js` | `31265c752a3f55fcd6d93495ed5efffcca58f2ef` | 725,458 | 13,481 | no |
  | `misc/docs/RULES_CHECK.md` | `45ce10c381e2e7403c6bbdb0f6933c8dd053a770` | 20,160 | 188 | yes |
  | `misc/docs/TODO.md` | `fcba9cf42148f5cd4ae0df03ed8675e959c11ac4` | 48,317 | 125 | yes |

  The code files' working copies should be CRLF: LF bytes plus newlines (for example `Game.php` 361,496, `states.inc.php` 13,031). Measure each working copy's endings, the docs included.
- **Expected after the change** [inferred; recount]: `Game.php`, `UtilTrait.php`, `firstascent.js` and the six existing class and trait files unchanged; the tokenizer counts above unchanged; the four new files call no `nextState`, `getActivePlayerName`, `jumpToState` or `changeActivePlayer`. If a count differs, explain why before going on.
- **Still UNVERIFIED from earlier steps:** F3, F2, the steal's entry for an empty `tucked_card_type`, that an empty list arrives as an absent key, what triggers the same-state re-entry (D5, U18), and U6's "any state" fallback (P2.7). P2.3 doesn't reach them.

## 5. Start check, the reading, and the change

### 5.1 Start check (read-only)

- `git fetch origin`. HEAD should be `1c63fc1a15bc094264a3f6acc775f2397973ad26` (`docs: P2.2 done (two code commits, closing docs)`), with parent `24c9c1845315ef50902564468ecc43f8428610c0`, level with `origin/main`. Nothing is staged, and the working tree is clean (`git status --short` empty, nothing untracked under `modules/`).
- The working-tree blobs (`git hash-object`) and sizes of §4's table.
- `git stash list`, reported as it is. `dbmodel.sql`: LF, 2,130 bytes.
- Tools: PHP version, `core.autocrlf`, and which `p2-1-*` and `p2-2-*` folders exist in the work folder.
- If anything differs, stop and report. Otherwise go on to §5.2 without waiting.

### 5.2 The reading (before any code; decision 1's stop rule)

Read the docs and code, and record the results in the entry with line numbers:
- **Every reference to states 20, 25, 50 and 60** in the code (ids, names, transitions, `jumpToState`, `debug_goToState`, `state()` and `getCurrentMainState()` reads), and what each needs from the classes.
- **Decisions 2 and 3:** each delegate's parameters against its `Game` method, the magic `$activePlayerId` where it appears, and that each client argument reaches its `Game` method as the same value it does today.
- **Decision 4:** every path into `zombieTurn`'s `default` branch for the three active states, and what the framework calls for a class state (`runStateClassZombie`).
- **Decision 5:** the tokenizer check.
- **Decision 7:** every write to `finished_climbing` and `next_climber`, and whether any path can give the fall-through.
- **Decision 8:** what `undoSavepoint()` stores when called in a class state's action, and what `undoRestorePoint()` restores when the savepoint's state is a class state (the docs and the stub; UNVERIFIED until stop A).
- **Decision 9:** for each probe, the outcome table.

**Stop and report**, before writing code, if decision 1's stop rule fires, or a fact in §4 is wrong in a way that changes the change. Otherwise go on.

### 5.3 The change

1. Write the change, and keep a snapshot of it in `p2-3-harness\state1\`. Then stop A (§6).
2. If stop A asks for a change, I decide it, and the snapshot is replaced. Keep everything else byte-identical to HEAD.

## 6. Stop A (the Climb Phase loop, U4, U5, U6's trait part, the undo)

After the change:
- Write `p2-3-smoke.diff` (from the scratch clone, so it includes the new files) and a smoke list, `p2-3-smoke-v1.md`, following `PROCEDURES.md`'s "Playtest lists".
- **G1:** the files to deploy (`states.inc.php` and the four new classes), each with its size and editor lines, then the banner line, verbatim. No Studio cleanup (nothing is deleted).
- **Fresh tables only, as few as you can; more than one is fine.** What they must show, each with its outcome table:
  1. **Launch and one whole Climb Phase:** the table launches, and the Rack Up ends 11 → 20 (class → class). Then every player takes a Climb Phase turn: a climb 20 → 21 (class → array), the end of the climb into 25 (array → class), 25 → 20 for the next player (class → class, with the active player changed), and after the last player 25 → 40 (the Follow Phase, array; the active player set to the player before the starting player). The report asks for the title bars, whose turn it is, and the log lines that show each handoff happened once.
  2. **F5** inside `climbOrRest`, `riskSummitBeta` and `crimperClimbingCards`, in the active player's tab and in another tab: the title bar and the buttons look the same.
  3. **A rest and a bail** in `climbOrRest` (20 → 25 by `actRest` and by `actConfirmBail`; R-1). The report asks for the log lines.
  4. **A trade** (`actConfirmTrade`): the player stays in `climbOrRest`, with the traded Assets.
  5. **Risk It** (20 → 50 by `actRiskIt`), then, set up with `debug_giveSummitBeta` and `debug_forceDie`, Lucky Chalkbag in `riskSummitBeta` (`actConfirmLuckyChalkbag`), and on another turn the Risk Summit Beta choice (`actConfirmRiskSummitBeta`). Each ends in a state your table names.
  6. **The Crimper and the undo** (decision 8): a player who is the Cool-headed Crimper (`debug_setAvailableCharacters`) climbs, so 20 → 60 with a savepoint, chooses a card (60 → 21 by `climbingCard`), then uses Undo Climbing Card in `climbingCard`. The report asks for the state reached after it (title bar, buttons, the two cards shown) and whether a card can be chosen again.
  7. **U6's trait part in the new classes:** Simul Climb in `crimperClimbingCards` (B7's place) and one of Rerack, Energy Drink or Bomber Anchor in `riskSummitBeta`, set up with `debug_giveSummitBeta`. Your table separates "offered and ran", "not offered" and "refused".
  8. **The zombie (U5):** one player quits for real during their `climbOrRest` turn (Tools doc :63–65, friendly mode). Their turn passes on its own, once, through 25 to the next player. Tell me exactly where to read that `ClimbOrRest::zombie()` ran rather than `zombieTurn`.
  9. **If it fits a table already in the list, and only then:** `zombiePassClimb` (a player quits during `drawAssets` while a Climbing Card is in play, so class 10 → class 25). It was not shown in P2.2.
- Report §5.1, §5.2's results (with the outcome tables), the change and the smoke list, then wait. I'll review, run the list, and send my results and the consoles. On any outcome outside your tables, or an error, stop and report; I decide.

## 7. The static checks

On the change, by script (`p2-2-harness\p2-2-checks.php` is the model):
- **The file set:** exactly `states.inc.php` and the four new files differ from HEAD. `Game.php`, `UtilTrait.php`, the client and the six existing class and trait files are unchanged.
- **`states.inc.php`**, loaded in PHP and compared with HEAD's, state by state: exactly states 20, 25, 50 and 60 are gone; every other key, value and order is unchanged. Textually, the file equals HEAD with those four blocks (and the blank line after each) removed.
- **The classes against the removed entries:** id, type, name, descriptions, transitions (compared with `===`, so order and int targets count), `updateGameProgression`, `initialPrivate` null, every target an existing state; `getArgs` only for 20, delegating to exactly `argClimbOrRest`; `onEnteringState` only for 25, calling exactly `stNextClimb` and returning nothing; the `#[PossibleAction]` set of each class, its trait's included, equal to the entry's `possibleactions`; `zombie()` only for 20, 50 and 60.
- **The delegates:** each method's parameters (names, types, defaults, attributes) identical to its `Game` method's, and each delegating with the arguments in order. Check the behaviour under strict types with fakes, as P2.2 did.
- **The mutation test:** mutants that each change one class argument (a transition target, a transition name, the order, 50's unused `climbOrRest` dropped, 60's `climbingCard` renamed `drawClimbingCard`, a description character, the name, the type, the id, `updateGameProgression` on 25 dropped or added to 20), drop a `#[PossibleAction]`, drop the trait's `use`, add `UndoClimbingCardAction` to a class, swap a delegated argument pair, drop a parameter attribute or default, make `getArgs` call the wrong `arg` function, make `onEnteringState` call the wrong `st` function, make a zombie return the wrong transition or skip `addZombiePlayer`, leave a state in `states.inc.php`, change a `Game.php` line, or remove an extra blank line from `states.inc.php`. Every mutant must fail a check; report killed/total.
- **The counts** of §4's "Expected after the change".

## 8. The diff and the message

In the scratch clone (from HEAD `1c63fc1`): `p2-3-classes.diff` (the one commit), with its SHA-256, lines and bytes, and `p2-3-msg-1.txt`. Check that the diff applies to HEAD and gives the working tree's blobs (the new files included). If stop A changed nothing, it is the same file as `p2-3-smoke.diff`: check with `cmp`.

## 9. Stop B (the playtest list)

Write `p2-3-playtest-v1.md` for the final code, following "Playtest lists". The plan's playtest for P2 is: walk through every converted state, including F5 inside each, and zombify a player in one converted active state. Keep only what stop A didn't already show, and add **one whole game on a fresh table, from character selection to `gameEnd`** (`debug_endGameSoon` may shorten it), with every Climb Phase turn passing through the new classes. Through the later rounds, the list asks only for anything that stalls or repeats. If stop A changed nothing and showed everything, say so: the list can be just that game.

Report the list and wait for my results.

## 10. The docs and the `docs:` commit

After my stop B results:
- **`progress.md`:** a new entry at the top, "YYYY-MM-DD (P2.3, climbOrRest, nextClimb, riskSummitBeta and crimperClimbingCards as State classes: in progress, session 1)", in the shape of P2.2's session 1 entry:
  - the state at the end of the session (HEAD, the working tree, blobs and sizes, the expected Studio sizes);
  - the grant and decisions (pointing to message 1), the reading, and "Where the readings and the code differ";
  - the outcome tables and stop A's results, the static checks, the diff and message;
  - the playtest results with deviations, the rules check, findings, and what session 2 does.

  **Quote my messages to this session in full, and only mine** (none of your reports). Message 1 is this prompt.
- **`MIGRATION_PLAN.md`:**
  - a "P2.3 status" paragraph under "Phase P2", after P2.2's (in progress, session 1, with what stop A and stop B showed);
  - the U4, U5 and U6 rows of §1.7's table, and §1.1's [unverified] list, with dated notes of what P2.3 showed and what it couldn't (the savepoint in a class state, the restore into one);
  - the steps table's P2.3 row: a dated note that B7 was fixed in P0.2 (`512ce89`), so `crimperClimbingCards` uses the full any-time trait, and that P2.3 has one `struct:` commit.

  No other plan edits.
- **`RULES_CHECK.md`** (decision 11) and **`TODO.md`** (new findings only; decision 7).
- Show me the docs diff and wait. On my approval, commit the docs by explicit path and push, only if all of these hold:
  - the commit touches exactly the expected docs files, and its diff equals the reviewed diff (SHA-256);
  - its parent is `1c63fc1`;
  - `git status --short` shows only the code change of §5.3: `states.inc.php` modified, and the four new classes untracked;
  - `origin/main` hasn't moved since the start check.

Finally, make sure `misc/docs/progress.md` holds this session's entry as described above, so the next session can pick up from it.
~~~~

**Message 2**

~~~~text
Stop A review. The design discussion replayed p2-3-classes.diff (= p2-3-smoke.diff, 2b5c98c2…) on a fresh clone of 1c63fc1 and checked by script: the four classes against the removed entries (id, type, name, descriptions, transitions with ===, updateGameProgression, action sets with the trait, getArgs/onEnteringState/zombie), all eight delegate signatures and argument orders against Game.php, states.inc.php (19 states, 56 possibleactions, ending `);` and four newlines), and G1's sizes. All pass. The code is approved as the stop A build.

Your reading's corrections are accepted (array_diff's direction, the state() read at :4257, eight existing files, "Undo moves" to :1717). Decision 7 needs no TODO.md entry. Agreed on the zombie probe: don't change zombie() to make it separable. Record in the entry that for states 20, 50 and 60 both paths give addZombiePlayer then zombiePass, so U5 there rests on the turn passing once plus P2.2's class-10 result. zombiePassClimb stays open. The Crimper order (the undo before Simul Climb) is fine. Carry on with this session on Sonnet 5.5, as the entry records.

Three changes to the smoke list, as p2-3-smoke-v2.md (don't overwrite v1). Update the outcome tables where they change:

1. B2 and B4, the Asset Z lacks: debug_giveAssets adds to the cards Z already holds from the Rack Up and the Rerack, so Z may already hold the "missing" type, and the 3 extra cards may supply it. Make each setup certain: the lacked Asset is one of the Pitch's Face, Crack, Slab or Gear icons (not an any-Skill icon), of a type Z holds none of in hand or on the Asset Board, and the 3 extra cards are not of that type. Say in the step how I check Z's cards before the debug call, and what to do if Z already holds every such type.
2. B4: P1 is a second ascent for Z (W climbed it in round 1), so after selecting P1, Z must remove one requirement icon (the Asset Z won't use) before paying. Add that sub-step, and make the debug call give the icons left after that removal, minus the one Z lacks.
3. A4: after Simul Climb, Z selects card 44 again (not "either card"), so the outcome is the one your table names.

Then show me v2's lines, bytes and SHA-256 and the diff from v1, and wait.
~~~~

**Message 3**

~~~~text
v2 approved: I'm deploying G1's five files and running p2-3-smoke-v2.md (85450aba…) as written. The design discussion checked v2 against v1: only the three requested changes, and your v1→v2 diff matches.

One addition to the outcome tables, not the list: in B2 and B4, a missing "Risk it" button can also come from Water or Psych that Z can't pay for the Pitch (Rope Gun pays 1 less Water), not only from a misread check. Add that reading to row 10C. If it happens, I'll report Z's Water and Psych with the step.

Wait for my stop A results.
~~~~

**Message 4**

~~~~text
Stop A results: my results file and the five console logs are with this message.

Table A (1016034) and Table B's B1–B3 (1011854) went as expected. Table B stopped at B4, and I'll express-stop it; don't plan around it. Before stopping, I removed Z's non-Gear cards from their hand by SQL and updated resource_tracker to match, so the server and the client still agreed. Record that in the entry.

B4 failed because of a rule that isn't in RULES.md, decided by Garrett and me: a player may not Risk It if ignoring Assets on a previously climbed Pitch, or their character ability, would let them climb it safely. On P1 (Corrugation Corner: 2 Gear, 1 any Skill, 1 Water) Z held 4 Gear, so ignoring the any-Skill icon made the climb safe and "Risk it" was never offered. Record the rule in RULES_CHECK.md's new section as a decided rule (my statement, quoted), with where the code enforces it (client and/or server, with line numbers).

Still to show: the bail (R-1), actConfirmRiskSummitBeta (Continue) in riskSummitBeta, and a trait action in riskSummitBeta (Energy Drink). Write p2-3-smoke-v3.md with only a Table C (2 players, fresh table) for these, and outcome tables v3 for it. Use B's route, but:
- Round 1: Z's climb of P2 is the Risk It, with Energy Drink then Continue (debug_forceDie(3), so Z gives W 1 card and 1 Psych), through to the Climbing Card. Z's setup must respect the rule above: no icon Z can ignore and no character ability may make the climb safe. Choose both characters with that in mind, and say why.
- Round 2: W climbs X. Z climbs P1 as an ordinary second ascent (ignoring one icon, paying the rest), no risk.
- Round 3: Z is stuck on P1 and bails; then W climbs. Report the Rerack as in B5.
Keep v2's "Before you start". Show me v3's lines, bytes and SHA-256, and wait.

Two list rules from this playtest, which you may add to misc/docs/PROCEDURES.md, "Playtest lists", in this session's docs commit (a grant extension for that section only):
- Don't ask for title bars that flash by during automatic transitions. Ask only whether anything was out of the ordinary until someone is asked to act.
- When a step refers to "the Confirm" and a turn has more than one, name which one (for example, the climb's Confirm or the Climbing Card's Confirm).
Apply both in v3.

One new finding for TODO.md (Client bugs, no step assigned): after Simul Climb in crimperClimbingCards, the two Climbing Cards stay hidden (the title bar offers [Show cards]); they should probably be shown again when the token resolves. P2.3 changed no client code, so record it as predating this step [inferred].
~~~~

**Message 5**

~~~~text
v3 approved: I'm running p2-3-smoke-v3.md (779abbec…) on a fresh Table C. In C4, pressing [Climb] sends the climb with no dialog after it, so that press is the climb's Confirm; I'll go straight on to the Climbing Card.

One more TODO.md finding for the docs commit (Server bugs, no step assigned, [inferred]): the decided Risk It rule is enforced only in the client (utils.js checkPotential, :4580–4589); riskIt (Game.php:1831) and confirmRequirements (:1229) accept the requirements the client sends, so the server doesn't recheck whether a Risk It is allowed. Point to the new R-n in RULES_CHECK.md.

Wait for my Table C results.
~~~~

**Message 6**

~~~~text
Table C results: my results file and both console logs are with this message. Everything went as expected, so stop A is complete.

Record in the entry: in C4 I chose Water as R (the icon to ignore). The client offered it, and the rules count Water and Psych as Assets (RULES.md :311, with :389, :520 and :543), so v3's "never Water or Psych" was too narrow. Not a finding.

Two more TODO.md findings (Client bugs, no step assigned; P2.3 changed no client code, so record them as predating this step [inferred]):
- After the ignore step on a previously climbed Pitch, the title bar reads "You must select Assets"; it should read "You must select Asset/s".
- In the "As previously climbed, you must select 1 Asset/s to ignore" title bar, "you" isn't shown in the player's colour, as it is in other title bars.

Two more list rules for misc/docs/PROCEDURES.md, "Playtest lists" (the same grant extension), applied from stop B's list on:
- Each step I act on is a task-list item ("- [ ] …") so I can tick it. Report blocks stay as they are.
- "Before you start" holds only what is specific to that list (tables, characters, files to deploy). The standing setup (DevTools and Keep log, the game-frame context, banners, the known problems, the console line, how to read the server log) goes in a "Standing setup" section at the end of the list, with a note that it's unchanged from the last list except where marked.

Now write stop B's list (§9): what stop A didn't show, plus one whole game to gameEnd. Show me its lines, bytes and SHA-256, and wait.
~~~~

**Message 7**

~~~~text
Stop B list approved: I'm running p2-3-playtest-v1.md (0bde9551…) on a fresh table. The design discussion checked it against the code at 1c63fc1: G1's sizes, the selection order (W chooses first; Z racks up and climbs first), the two token cards (Chopped bolts (2) gives 60 → 27, Rockfall (63) gives 20 → 27), Bomber Anchor (9) staying in climbOrRest, and debug_endGameSoon (Z will have climbed two Pitches, so no warning, and the end comes from flipPlayedAssets, so there's no Rerack after round 3).

Two choices I'll make as I play, so record them with the results:
- Every climb is on a Pitch nobody has climbed yet, so no climb has the ignore step. Climbers can move sideways and down, so in rounds 2 and 3 a vacated Pitch could otherwise come up.
- In D3, I copy W's Entering state: lines from the Bomber Anchor's Confirm up to the climb's Confirm.

Agreed: zombie() in riskSummitBeta and crimperClimbingCards, and zombiePassClimb, stay unshown. A zombie needs its own 3-player table, and stop A already zombified a player in climbOrRest, which is what the plan's P2 playtest asks for. Record them as still open.

Your docs list is right. Also carry what messages 2–6 asked for that it doesn't mention: RULES_CHECK.md's new section (R-19 on), with the house rule quoted as a decided rule and where it's enforced, and the dated note under R-1; and in the entry, the model (Sonnet 5.5), the zombie-path point for 20, 50 and 60, and zombiePassClimb still open.

Wait for my stop B results.
~~~~

**Message 8**

~~~~text
Change of plan for the end of this session (a grant extension): there's no session 2. After my stop B results pass, you make P2.3's code commit yourself, before the docs:
- From a clean index, stage it with git apply --cached p2-3-classes.diff. Check that git diff --cached (written with --output) is byte-identical to p2-3-classes.diff (cmp), that it touches exactly states.inc.php and the four new classes, and that each of the five working-tree blobs equals its index blob. Commit with p2-3-msg-1.txt. Leave the stash and dbmodel.sql alone.
- Then the docs, describing one session: the entry's title ends "done" (not "in progress, session 1"), it names the code commit's hash, and nothing in it or in the plan mentions a session 2. The plan's P2.3 status says done.
- Show me the docs diff and wait. On my approval, commit the docs by explicit path and push both commits, only if: each commit touches exactly its expected files; the code commit's diff equals p2-3-classes.diff and the docs commit's equals the reviewed docs diff (SHA-256); the chain is 1c63fc1 → code → docs; git status --short is empty; origin/main hasn't moved since the start check.
~~~~

**Message 9**

~~~~text
Stop B results: my results file and both console logs are with this message. Table 1016564 (IndianaScones0 is W, IndianaScones1 is Z). The game ran from character selection to gameEnd with nothing stalled or repeated, and the consoles have only the browser's Permissions-Policy and blocked-script lines. Stop B passes: go ahead as message 8 says (the code commit, then the docs, then show me the docs diff and wait).

Record in the entry:
- What this list showed for the first time: 60 → 27 (Chopped bolts (2), D2), 20 → 27 (Rockfall (63), D4), Bomber Anchor (9) through the trait in climbOrRest (D3; the request was actConfirmBomberAnchor), and the last round through the Follow Phase, choosePermanentAssets and flipPlayedAssets to preGameEnd and gameEnd (D5). Z won 7 to 4, with the scorecard in both tabs.
- In D3, after the Bomber Anchor's Confirm, W's console shows one Leaving state: climbOrRest / Entering state: climbOrRest, with no server transition (both bodies it calls return early under bomber_anchor). That's another instance of the known same-state re-entry (U18; stop A saw it with Energy Drink in riskSummitBeta), not a P2.3 finding.
- The title bars in addTokenToPitch differ by design: Z, the Crimper, gets [Undo Climbing Card] and W doesn't, because the client offers it only to character 10.

One more TODO.md note (no step assigned; P2.3 changed no client code, so it predates this step [inferred]): add my D4 remark to a new entry after the one on the add-token cards' log line (the one for "sometime after the migration"), quoting me: "again there was no titlebar message for discarding the Climbing card. The whole timing of the discarding climbing card message needs to be investigated at whatever later step was added to TODO.md."
~~~~

## 2026-12-02 (P2.2, drawAssets, nextDraw, nextRound and resting as State classes: done)

P2.2, session 2 of 2: **the two code commits are made, and P2.2 is done.** Session 1 (the "in progress" entry below) left its change in this desktop's working tree, uncommitted and unstaged, with the four new State classes and the two traits untracked. This session edited no code: it applied the two reviewed diffs to the index one at a time, checked each staged diff with `cmp` against the diff it came from, and committed each with its approved message. The working tree was never touched; after commit 2 it equals HEAD. **There is no playtest in this session:** the final code was played on Studio in session 1 (stop A, the smoke on commit 1's build, table 1019904; stop B, list v1, tables 1013314 and 1013514, as expected, F13 passed), and Studio's workspace already holds the final eight files (list v1's G1); the smoke and the playtest are in session 1's entry and are not repeated here. Nothing was deployed by this session, nothing is on Production. When this entry was written `origin/main` was still at `47f98d9`; the push of the three commits follows the `docs:` commit that holds this entry, after Jonathan's docs review, under the checks of the prompt's §5. **Machine:** desktop, as session 1. **Model and effort:** Sonnet 5.5, High (as Jonathan's prompt states).

**Line numbers in this entry** are cited at the final code commit `24c9c18` unless a version is given. Sizes are CRLF bytes (the working copy); "editor lines" are what WinSCP shows: the newline count, plus 1 for the files without a final newline (`Game.php`).

**State at the end of the session**
- **HEAD (code):** `24c9c1845315ef50902564468ecc43f8428610c0` (commit 2, 2026-12-02 15:47:52 -0600), parent `46ebe03cbdce2f590180f18b58feb69e26a64e32` (commit 1, 15:47:46 -0600), then `47f98d9710e4c41d789405bfdf21ef04ed76eb97` (session 1's `docs:` commit, 15:40:08 -0600), then `c9d4e5e`. The `docs:` commit that holds this entry goes on top of `24c9c18`.
- **Working tree and index:** `git status --short` is empty, nothing is staged, and nothing is untracked (`--untracked-files=all` shows nothing). The eight code files at HEAD, which equal the working tree, which was never touched:

  | File | Blob | CRLF bytes | Newlines | Editor lines |
  |---|---|---|---|---|
  | `modules/php/Game.php` | `a5cec553dfc2448ae52fa9d6debeb92de8dafc9c` | 361,496 | 6,661 | 6,662 |
  | `states.inc.php` | `c28c87abde6e234870b0f5bcd3fdb787032fc3e0` | 13,031 | 267 | 267 |
  | `modules/php/States/DrawAssets.php` (new) | `d1d9b3f15512ee81ab81263e65f22e50747b8da2` | 1,608 | 50 | 50 |
  | `modules/php/States/NextDraw.php` (new) | `005b6be3ac7e1f07b412548bd8dca78d03fd4653` | 923 | 36 | 36 |
  | `modules/php/States/NextRound.php` (new) | `ec8beeeb1499968f285faf0d957f8050ec08b06d` | 829 | 32 | 32 |
  | `modules/php/States/Resting.php` (new) | `2ff5eb90b8b798587ae55f4508bc8317bcf1af01` | 1,500 | 50 | 50 |
  | `modules/php/States/Traits/AnyTimeSummitBetaActions.php` (new) | `fc9085921b00375c0025d5e55e3623f8fb04d392` | 1,530 | 42 | 42 |
  | `modules/php/States/Traits/UndoClimbingCardAction.php` (new) | `eaff7afb32f1520b93dd1206a68f4db17f07790b` | 498 | 17 | 17 |

  These are the sizes session 1 recorded for Studio. `firstascent.js`, `modules/utils.js`, `modules/php/UtilTrait.php`, `material.inc.php`, `firstascent.view.php`, `firstascent_firstascent.tpl`, `CharacterSelection.php` and `NextCharacterSelect.php` are unchanged (blobs as in the start check below). `dbmodel.sql` is LF (0 CR bytes), 2,130 bytes, never touched.
- **The stash** is as it was found: `stash@{0}: On main: superseded by handoff` (the only entry). Not touched.
- **Files outside the repo** (`D:\Documents\BGA Studio\`): all in `p2-2-s2\`: `p2-2-staged-1.diff` (339 lines, 11,646 bytes) and `p2-2-staged-2.diff` (13 lines, 673 bytes), the staged diffs of the two commits (each identical to its reviewed diff); `p2-2-all-check.diff` (348 lines, 12,178 bytes, identical to `p2-2-all.diff`); `states-load.php` (loads `states.inc.php` with a stub `clienttranslate`); `c1-msg.txt` and `c2-msg.txt` (the commits' messages as read back from the objects); `message-1.txt` (Jonathan's prompt, as quoted below); `entry-done.md` and the edit script `p2-2-docs-closing.php`. A `sed` step outside the script then shortened the plan paragraph's two hashes; it wrote `MIGRATION_PLAN.md` as LF, which was restored to CRLF before the docs diff was made (the diff changes only the P2.2 status paragraph). In the work folder: `p2-2-docs-closing.diff` and `p2-2-docs-closing-msg.txt`, the docs diff and message of this entry. The tokenizer counter was session 1's `p2-2-harness\methcount.php`, read and run, not changed. Session 1's files (the reviewed diffs, messages, smoke and playtest lists and results, the harness) are as its entry lists them.
- **The laptop's working tree** still holds P1.9a session 1's change, uncommitted (see "Still open").

**Start check** (read-only; nothing differed)
- `git fetch origin` ran without error. HEAD was `47f98d9710e4c41d789405bfdf21ef04ed76eb97` (`docs: P2.2 session 1 (four State classes and two traits in the working tree; U4, U5 and U6's trait part pass, F13 passes; rules items R-16 to R-18)`), parent `c9d4e5e0023e7989823525d78ea09e8e3288c0b7`, **level with `origin/main`** (`47f98d9…`). Nothing staged. `git status --short` showed exactly ` M modules/php/Game.php`, ` M states.inc.php`, the four `?? modules/php/States/{DrawAssets,NextDraw,NextRound,Resting}.php` and `?? modules/php/States/Traits/`, and nothing else; `--untracked-files=all` listed exactly the four classes and the two traits. `core.autocrlf` `true`.
- Working-tree blobs (`git hash-object`, no `-w`): `Game.php` `a5cec55…`, `states.inc.php` `c28c87a…`, `DrawAssets.php` `d1d9b3f…`, `NextDraw.php` `005b6be…`, `NextRound.php` `ec8beee…`, `Resting.php` `2ff5eb9…`, `AnyTimeSummitBetaActions.php` `fc90859…`, `UndoClimbingCardAction.php` `eaff7af…`, as the prompt gave them. Unchanged from HEAD (working-tree blob equal to HEAD's), with the prompt's hashes: `firstascent.js` `31265c752a3f55fcd6d93495ed5efffcca58f2ef`, `modules/utils.js` `8a0a442d06ef3208228a803a269d853ee3b52a87`, `modules/php/UtilTrait.php` `881d21a56b04444f26d0b6a342f6826c39c051f7`, `material.inc.php` `04ecf3aa18e876e2d20291666ab9eb9e65f60da7`, `firstascent.view.php` `4f9b6d67bce038582efcd1e2878b15ec332d217c`, `firstascent_firstascent.tpl` `9a837cf77cfad5e6361bc5740a5429370ddb918d`, `CharacterSelection.php` `7fe5a753407f5ba62731173fca0d461e38f1c7df`, `NextCharacterSelect.php` `176ab5cd3a9ccbbaf4aa1db3710d489e3b404c67`.
- `git stash list`: one entry, `stash@{0}: On main: superseded by handoff`. `dbmodel.sql`: LF (0 CR bytes), 2,130 bytes.
- The reviewed files in `D:\Documents\BGA Studio\` (SHA-256; lines are newline counts), all as the prompt gave them: `p2-2-classes.diff` `56cfa7dc…` (339 lines, 11,646 bytes), **identical (`cmp`) to `p2-2-smoke.diff`**; `p2-2-names.diff` `2b3f5d72…` (13; 673); `p2-2-all.diff` `1d7cb9c6…` (348; 12,178); `p2-2-msg-1.txt` `b9602ebf…` (29; 1,681); `p2-2-msg-2.txt` `7879d77f…` (9; 472). (Full hashes in the prompt, quoted below, and in session 1's entry, "The diffs and the commit messages".)
- Report: everything matched, so the session went on to the commits without waiting.

**The two code commits** (the method of P1.4 to P2.1: the code files change only through the index)

| # | Commit | Subject | Diff and message | Staged diff | `--stat` |
|---|---|---|---|---|---|
| 1 | `46ebe03cbdce2f590180f18b58feb69e26a64e32` | `struct: drawAssets, nextDraw, nextRound and resting as State classes (P2.2)` | `p2-2-classes.diff`, `p2-2-msg-1.txt` | `p2-2-staged-1.diff`, 11,646 bytes, `cmp` **identical** | 8 files, 227 insertions, 47 deletions: `modules/php/Game.php` 8 deletions, `modules/php/States/DrawAssets.php` 50 insertions (created, mode 100644), `NextDraw.php` 36 (created), `NextRound.php` 32 (created), `Resting.php` 50 (created), `Traits/AnyTimeSummitBetaActions.php` 42 (created), `Traits/UndoClimbingCardAction.php` 17 (created), `states.inc.php` 39 deletions |
| 2 | `24c9c1845315ef50902564468ecc43f8428610c0` | `struct: read the bailed player's name by id in stNextDraw (P2.2)` | `p2-2-names.diff`, `p2-2-msg-2.txt` | `p2-2-staged-2.diff`, 673 bytes, `cmp` **identical** | 1 file, 1 insertion, 1 deletion (`modules/php/Game.php`) |

- For each: `git apply --cached --check` and `git apply --cached` both exited 0, with **no whitespace warning**; `git diff --cached --output=<staged diff file>`; `cmp` against the reviewed diff (exit 0); `git commit -F <message>`; the HEAD blobs and `git show --stat HEAD` checked; `git status --short` after each. After commit 1, exactly ` M modules/php/Game.php` (the working tree held commit 2's version; nothing untracked); after commit 2, nothing.
- HEAD blobs after commit 1: `Game.php` `59e7c5e17fb5ac30254dd7d8de8fa06f16cffd51`, `states.inc.php` `c28c87ab…`, the six new files `d1d9b3f1…`, `005b6be3…`, `ec8beeeb…`, `2ff5eb90…`, `fc908592…`, `eaff7afb…`. After commit 2: `Game.php` `a5cec553dfc2448ae52fa9d6debeb92de8dafc9c`, the other seven unchanged. `git ls-tree HEAD modules/php/States/` lists exactly `CharacterSelection.php`, `DrawAssets.php`, `NextCharacterSelect.php`, `NextDraw.php`, `NextRound.php`, `Resting.php` (mode `100644`) and the tree `Traits`; `git ls-tree HEAD modules/php/States/Traits/` lists exactly the two traits, mode `100644`. The eight unchanged files of the start check match HEAD's blobs throughout. All as the prompt's table gave them.
- Each commit's message, read back with `git cat-file commit` (the text after the first blank line), is byte-identical to `p2-2-msg-1.txt` and `p2-2-msg-2.txt` (`cmp`, exit 0). **Both end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`**, as the approved files do (session 1's model); this session's model is Sonnet 5.5, and the `docs:` commit message carries that line.
- **The checks after commit 2** (the prompt's §3.2), all as expected:
  - `git status --short` empty; `git status --short --untracked-files=all` shows nothing under `modules/`; `dbmodel.sql` LF (0 CR bytes), 2,130 bytes.
  - CRLF bytes / newlines, each file pure CRLF (CR count equals LF count equals CRLF count: no lone LF, no lone CR): `Game.php` 361,496 / 6,661, no final newline; `states.inc.php` 13,031 / 267 (it ends with `);` and four CRLFs, as at `47f98d9`); `DrawAssets.php` 1,608 / 50, `NextDraw.php` 923 / 36, `NextRound.php` 829 / 32, `Resting.php` 1,500 / 50, `AnyTimeSummitBetaActions.php` 1,530 / 42, `UndoClimbingCardAction.php` 498 / 17, each ending in exactly one CRLF. The sizes session 1 recorded for Studio.
  - `php -l` (PHP 8.4.28): no syntax errors in `Game.php`, `UtilTrait.php`, `states.inc.php`, the six new files, `CharacterSelection.php` and `NextCharacterSelect.php`. `php misc/tests/technique_matching.php modules/php/Game.php`: all checks passed.
  - `states.inc.php` loaded in PHP (with a stub `clienttranslate`; `p2-2-s2\states-load.php`): 23 states, 76 `possibleactions` entries in all, no state 2, 3, 10, 11, 12 or 33.
  - Tokenizer counts (`p2-2-harness\methcount.php`, `token_get_all`, a method call counted when the name follows `->`, `?->` or `::` and is followed by `(`): `Game.php` `checkAction` 0, `getActivePlayerName` 1, `getPlayerNameById` 68, `getActivePlayerId` 32, `nextState` 115; `UtilTrait.php` 0 / 0 / 1 / 4 / 2. **The one `getActivePlayerName` call left in `Game.php`** is at `Game.php:6523` (`'player_name' => $this->getActivePlayerName(),`), inside `stPreGameEnd` (`:6434`, the next function, `zombieTurn`, starts at `:6567`) at `24c9c18`. The six new files call no `nextState`, `getActivePlayerName`, `jumpToState` or `changeActivePlayer` (0 each). The text `case 'drawAssets'` occurs 0 times in `Game.php`.
  - `git diff --output=…\p2-2-s2\p2-2-all-check.diff 47f98d9 HEAD -- <the eight code paths>`: `cmp` against `p2-2-all.diff`: **identical** (348 lines, 12,178 bytes).
  - The chain: `git rev-parse HEAD~1 HEAD~2` gave `46ebe03c…` (commit 1), then `47f98d97…`.
  - `git log --stat -2` showed exactly the two commits above with those stats.
  - The two traits' namespace, for `CLAUDE.md`: both declare `namespace Bga\Games\FirstAscent\States\Traits;` (line 4 of each).

**No playtest in this session.** The final code was played on Studio in session 1, and Studio's workspace already holds the eight files (list v1's G1; the sizes are in the table above). The smoke (stop A, table 1019904, commit 1's build) and the playtest (stop B, list v1, tables 1013314 and 1013514, as expected, F13 passed) are in session 1's entry.

**"Done when"** (the plan's Phase P2: "the converted states behave exactly as before, F5 works inside each, and the zombie check passes"), each part with where session 1's entry shows it:
- **The converted states behave as before:** stop A (table 1019904) and stop B (tables 1013314 and 1013514, F13 included). Not played, read from the code [inferred]: the Jesus Piece path into `drawAssets`, `zombiePassClimb` and a zombie in `resting` (below).
- **F5 works inside each:** inside states 10 and 33, stop A (S2 and S6). States 11 and 12 are GAME states, so F5 inside them can't happen.
- **The zombie check passes:** stop A S3 and the round 1 Rerack (U5: `DrawAssets::zombie()` ran twice).

**The rules check:** nothing in this session touched rules logic; session 1's check stands (R-16 to R-18, `RULES_CHECK.md`, "Draws, rests and the First Player Marker").

**`TODO.md`:** nothing new found this session, so it is not changed.

**Closed**
- **P2.2's scope:** the four State classes, the two traits and the zombie port, by commit 1 (`46ebe03`), and decision 5's name line, by commit 2 (`24c9c18`).
- **U4**, with P2.1: every kind of arc (array → class and class → array for ordinary states, class → class, a class self-transition, and an undo's restore from a class state).
- **U5 for an ordinary class state:** `DrawAssets::zombie()` ran twice (stop A S3 and the round 1 Rerack), and the `zombieTurn` case it replaced is gone.
- **U6's trait part:** all five trait actions were offered and ran in class states (stop A; Energy Drink at stop B).
- **R-16 to R-18, ACCEPTED** in session 1 (its message 6). Session 1's entry still says, in "What session 2 does", to record the answers "if given", and its status table has no row for message 6; both are settled by session 1's message 6. Past entries aren't edited, so this entry says so.

**Still open**
- **U6's fallback part** (the States doc's "any state" fallback, `:417`, and what qualifies a `Game.php` method for it): UNVERIFIED, for P2.7.
- **Not shown by P2.2:** the Jesus Piece path into `drawAssets` (`Game.php:2872` at `c9d4e5e`), `zombiePassClimb`, and a zombie in `resting`.
- **The same-state `Leaving`/`Entering` pair after a Summit Beta token:** an observation, cause UNVERIFIED (D5, U18).
- **R-13, Phil's two Summit Beta tokens:** P5.2 (d), in its own `fix:` commit.
- **F3, F2, the steal's entry for an empty `tucked_card_type`, that an empty list arrives as an absent key, what triggers the same-state re-entry** (D5, U18): UNVERIFIED.
- **The three state-50 findings** (`TODO.md`, Server bugs) **and the Bomber Anchor log-order finding** (`TODO.md`, Client bugs), for P5.10.
- **The "Giving Asset/s to" title with no opponent name:** P5.1, as a `fix:` commit.
- **In `TODO.md` with no step assigned:** the phantom card in `#deck_draw_1`; the missing log line naming the drawn climbing card; setup's `checkAction('drawAsset', true)` (`firstascent.js:1202`); the `closePopup` `TypeError` (a P5.1 candidate); P2.1's `player_name` finding.
- **UX-7, UX-8 and UX-9** (`UX_CHANGES.md`): decided, scheduled P8.
- **The `notifwindow` page:** untested, UNVERIFIED.
- **How a Production build handles files deleted from the workspace:** not known, for P7.4.
- **The laptop's working tree** still holds P1.9a session 1's change, uncommitted. It must be discarded before the next pull there, since the commits on `main` supersede it.

**What's next:** P2.3, `climbOrRest` (20), `nextClimb` (25), `riskSummitBeta` (50) and `crimperClimbingCards` (60), with the two traits (`MIGRATION_PLAN.md`, "Phase P2"). Or whichever step Jonathan names.

**Jonathan's messages to this session, quoted in full** (his messages only; the start-check, commit and docs reports are mine and are not quoted). Message 1 is this session's prompt; message 2 is his docs review.

*Message 1 (this session's prompt):*

> Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio\.
>
> # P2.2, session 2 of 2: the two code commits and the closing docs
>
> ## 1. The grant
>
> You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. The phase is "migration" (`misc/docs/PROCEDURES.md`): code changes are made only as steps of `misc/docs/MIGRATION_PLAN.md`.
>
> This session closes **P2.2, "`drawAssets` (10), `nextDraw` (11), `nextRound` (12) and `resting` (33) as State classes, with the first two traits"**. Session 1 left the whole change in this desktop's working tree, uncommitted and unstaged, with the four new State classes and the two traits untracked. Its record is the `progress.md` entry "2026-12-02 (P2.2, drawAssets, nextDraw, nextRound and resting as State classes: in progress, session 1)". Read that entry first, especially "What session 2 does", "The diffs and the commit messages", the stops, "Not played, and why" and "Findings". Also read the plan's "P2.2 status" paragraph (end of "Phase P2") and §1.7's U4, U5 and U6 rows.
>
> Studio already holds the final code: I deployed the eight files for stop B (list v1's G1) and played them there (tables 1013314 and 1013514). So **there is no playtest in this session**, and nothing is deployed.
>
> **This session edits no code.** It makes the two code commits from the two diffs I reviewed and writes the closing docs. The code files change only in the index, through `git apply --cached` (§3). The working tree is never touched.
>
> Docs this session may edit (§4):
> - `misc/docs/progress.md`: a new "done" entry at the top. Session 1's entry stays as it is.
> - `misc/docs/MIGRATION_PLAN.md`: the "P2.2 status" paragraph only.
> - `CLAUDE.md`: the three edits listed in §4. Nothing else.
> - `misc/docs/TODO.md`: only if this session finds something new. Otherwise don't touch it.
>
> Files outside the repo go in `D:\Documents\BGA Studio\`, with names starting `p2-2-`. Scripts and scratch files go in `D:\Documents\BGA Studio\p2-2-s2\`.
>
> **Git:**
> - The two code commits are made by the method in §3, as soon as the start check passes.
> - The `docs:` commit is made on my "commit docs", staged by explicit path. The push of all three commits follows it in the same step, under the checks in §5.
> - Never `git add` a code file, never `git commit -a`, never `git rm`, never `git checkout` or `git restore` any path, and don't touch the stash (no `pop`, `apply` or `drop`).
>
> No deploy, and nothing on the BGA Production site. No installs without my confirmation. Anything outside this grant needs my explicit go-ahead.
>
> **Model and effort:** Sonnet 5.5, High.
>
> **Working rules:**
> - The working copy is CRLF and the index LF (`core.autocrlf` is true). `dbmodel.sql` is LF in the working copy: never check it out, restore it, reset it or switch branches.
> - Edit docs by script with exact-match checks (each old text must occur exactly once), keeping each file's line endings. The docs don't all share one line ending (`RULES_CHECK.md` and `UX_CHANGES.md` are LF). Before editing a file, check its endings and report them; don't assume.
> - `git diff`: put `--output=<file>` before any `--`, and never use a `>` redirect for a diff.
> - Cite line numbers with the version they are at.
> - Tag what you haven't seen as UNVERIFIED and what you reasoned as [inferred]. Anything read from the code rather than observed on Studio stays [inferred] in the docs.
> - Describe files from measurements, not memory: every size, stat and ending you write in the docs comes from a command run on the file.
>
> ## 2. Start check (read-only)
>
> - `git fetch origin`. HEAD should be `47f98d9710e4c41d789405bfdf21ef04ed76eb97` (`docs: P2.2 session 1 (four State classes and two traits in the working tree; U4, U5 and U6's trait part pass, F13 passes; rules items R-16 to R-18)`), with parent `c9d4e5e0023e7989823525d78ea09e8e3288c0b7`, level with `origin/main`. Report whether it is level.
> - Nothing staged. `git status --short` shows exactly these lines, in any order, and nothing else:
>   - ` M modules/php/Game.php`
>   - ` M states.inc.php`
>   - `?? modules/php/States/DrawAssets.php`
>   - `?? modules/php/States/NextDraw.php`
>   - `?? modules/php/States/NextRound.php`
>   - `?? modules/php/States/Resting.php`
>   - `?? modules/php/States/Traits/`
> - `git status --short --untracked-files=all` lists exactly the four classes above and `modules/php/States/Traits/AnyTimeSummitBetaActions.php` and `modules/php/States/Traits/UndoClimbingCardAction.php` as untracked, and nothing else untracked.
> - Working-tree blobs (`git hash-object`, without `-w`) start with:
>   - `modules/php/Game.php` `a5cec55`
>   - `states.inc.php` `c28c87a`
>   - `modules/php/States/DrawAssets.php` `d1d9b3f`
>   - `modules/php/States/NextDraw.php` `005b6be`
>   - `modules/php/States/NextRound.php` `ec8beee`
>   - `modules/php/States/Resting.php` `2ff5eb9`
>   - `modules/php/States/Traits/AnyTimeSummitBetaActions.php` `fc90859`
>   - `modules/php/States/Traits/UndoClimbingCardAction.php` `eaff7af`
> - Unchanged from HEAD: `firstascent.js` `31265c752a3f55fcd6d93495ed5efffcca58f2ef`, `modules/utils.js` `8a0a442d06ef3208228a803a269d853ee3b52a87`, `modules/php/UtilTrait.php` `881d21a56b04444f26d0b6a342f6826c39c051f7`, `material.inc.php` `04ecf3aa18e876e2d20291666ab9eb9e65f60da7`, `firstascent.view.php` `4f9b6d67bce038582efcd1e2878b15ec332d217c`, `firstascent_firstascent.tpl` `9a837cf77cfad5e6361bc5740a5429370ddb918d`, `modules/php/States/CharacterSelection.php` `7fe5a753407f5ba62731173fca0d461e38f1c7df`, `modules/php/States/NextCharacterSelect.php` `176ab5cd3a9ccbbaf4aa1db3710d489e3b404c67`.
> - `git stash list` has the entry "superseded by handoff". Report the list as it is.
> - `git config --get core.autocrlf` is `true`.
> - `dbmodel.sql` is LF in the working copy (no CR), 2,130 bytes.
> - The reviewed files in `D:\Documents\BGA Studio\` (SHA-256; lines are newline counts):
>   - `p2-2-classes.diff` `56cfa7dcc0f13cc73bc8dd492a9e672c154841895545f731d279df61d635aee9` (339 lines, 11,646 bytes). It is the same file as `p2-2-smoke.diff`; check that the two are identical.
>   - `p2-2-names.diff` `2b3f5d72862a060d1232082d007e389618b53e54f6b18837d06b8e4cc66a08ee` (13 lines, 673 bytes)
>   - `p2-2-all.diff` `1d7cb9c60039deb3da162d68763eb6e3621f9a2e00557815da3a2f6736c3b1c9` (348 lines, 12,178 bytes)
>   - `p2-2-msg-1.txt` `b9602ebf05036bfbd591f9072da01c807e5226e8223308f03061142ecd5cece3` (29 lines, 1,681 bytes)
>   - `p2-2-msg-2.txt` `7879d77f0ae3e8ab1643ee3657da436e38f6aa98ec779c7a5b0f8f9f11a0399d` (9 lines, 472 bytes)
> - **The two commit messages are approved as written** (`p2-2-msg-1.txt` and `p2-2-msg-2.txt`). The design discussion reviewed both against the code. Message 1 claims Bomber Anchor, Rerack and Simul Climb through the trait, which the smoke showed; it doesn't mention Energy Drink, which ran at stop B. That omission is fine.
> - If anything differs, stop and report before doing anything else. **In particular, if the working tree no longer holds the change, stop: don't rebuild it, and don't bring any file to HEAD.** That overrides the fallback in session 1's "What session 2 does". If everything matches, report the check and go on to §3 without waiting.
>
> ## 3. The two code commits
>
> The change is already in the working tree, and the commits are built in the index only (the method of P1.4 to P2.1). The diffs were built against `c9d4e5e`. HEAD `47f98d9` changed only six docs files (`misc/docs/progress.md`, `MIGRATION_PLAN.md`, `RULES_CHECK.md`, `TODO.md`, `UX_CHANGES.md` and `PROCEDURES.md`), so they apply to it as they are. `p2-2-classes.diff` creates the six new files: applying it with `--cached` adds them to the index, and the untracked copies in the working tree are left as they are. For each diff in order, with its message:
>
> | # | Diff | Message | Staged diff file |
> |---|---|---|---|
> | 1 | `p2-2-classes.diff` | `p2-2-msg-1.txt` | `p2-2-staged-1.diff` |
> | 2 | `p2-2-names.diff` | `p2-2-msg-2.txt` | `p2-2-staged-2.diff` |
>
> For each one:
> 1. Run `git apply --cached --check "<diff>"`, then `git apply --cached "<diff>"`.
> 2. Run `git diff --cached --output="<staged diff file>"`, then `cmp` it against the reviewed diff. **They must be identical.** If they aren't, write a plain `diff` of the two files to `p2-2-s2\` and show it, then stop.
> 3. Run `git commit -F "<message>"`.
> 4. Check the HEAD tree against the table below, and `git show --stat HEAD` against the expected stat.
> 5. Check `git status --short`: nothing staged. After commit 1, exactly ` M modules/php/Game.php` (the working tree holds commit 2's version; `states.inc.php` and the six new files now equal HEAD, and nothing is untracked). After commit 2, nothing at all.
>
> If any step fails or any check differs, stop and report. Don't retry another way. If `git apply` prints a whitespace warning, that isn't a failure if `cmp` still passes: report the lines and commit the diff as reviewed.
>
> | After | `Game.php` | `states.inc.php` | The six new files |
> |---|---|---|---|
> | commit 1 | `59e7c5e` | `c28c87a` | as in §2 |
> | commit 2 | `a5cec553dfc2448ae52fa9d6debeb92de8dafc9c` | `c28c87a` | as in §2 |
>
> Check the blobs with `git rev-parse HEAD:<path>`; each must start with the prefix given. `git ls-tree HEAD modules/php/States/` lists exactly `CharacterSelection.php`, `DrawAssets.php`, `NextCharacterSelect.php`, `NextDraw.php`, `NextRound.php`, `Resting.php` (mode `100644`) and the tree `Traits`; `git ls-tree HEAD modules/php/States/Traits/` lists exactly the two traits, mode `100644`. The eight unchanged files of §2 stay as they are throughout.
>
> The expected stats: commit 1, 8 files, 227 insertions, 47 deletions (report the per-file figures, and that the six new files are created); commit 2, 1 file, 1 insertion, 1 deletion (`modules/php/Game.php`). The subjects are the first lines of the two message files: `struct: drawAssets, nextDraw, nextRound and resting as State classes (P2.2)` and `struct: read the bailed player's name by id in stNextDraw (P2.2)`. Check each commit's message against its file with `git cat-file commit <sha>`, taking the text after the first blank line (`git show -s --format=%B` adds a newline).
>
> ### 3.2 Checks after commit 2
>
> - `git status --short` is empty, and `git status --short --untracked-files=all` shows nothing under `modules/`. `dbmodel.sql` is still LF, 2,130 bytes.
> - CRLF bytes and newlines in the working copy, each file pure CRLF (CR count equals newline count, no lone LF or CR), with session 1's Studio sizes as editor lines in brackets:
>   - `modules/php/Game.php`: 361,496 / 6,661, no final newline (6,662);
>   - `states.inc.php`: 13,031 / 267 (267);
>   - `DrawAssets.php` 1,608 / 50, `NextDraw.php` 923 / 36, `NextRound.php` 829 / 32, `Resting.php` 1,500 / 50, `AnyTimeSummitBetaActions.php` 1,530 / 42, `UndoClimbingCardAction.php` 498 / 17, each ending in exactly one CRLF.
> - `php -l` on `modules/php/Game.php`, `modules/php/UtilTrait.php`, `states.inc.php`, the six new files and P2.1's two classes. Then run `php misc/tests/technique_matching.php modules/php/Game.php`.
> - `states.inc.php` loaded in PHP (with a stub `clienttranslate`): 23 states, 76 `possibleactions` entries in all, no state 2, 3, 10, 11, 12 or 33.
> - Tokenizer counts (`token_get_all`; a method call is a name after `->`, `?->` or `::` and before `(`; `p2-2-harness\methcount.php` does this):
>   - In `modules/php/Game.php`: `checkAction` 0, `getActivePlayerName` 1, `getPlayerNameById` 68, `getActivePlayerId` 32, `nextState` 115. Give the line of the one `getActivePlayerName` call left; it should be in `stPreGameEnd`.
>   - In `modules/php/UtilTrait.php`, in the same order: 0 / 0 / 1 / 4 / 2.
>   - The six new files call no `nextState`, `getActivePlayerName`, `jumpToState` or `changeActivePlayer`.
>   - The text `case 'drawAssets'` occurs nowhere in `Game.php`.
> - `git diff --output="D:\Documents\BGA Studio\p2-2-s2\p2-2-all-check.diff" 47f98d9 HEAD -- modules/php/Game.php modules/php/States/DrawAssets.php modules/php/States/NextDraw.php modules/php/States/NextRound.php modules/php/States/Resting.php modules/php/States/Traits/AnyTimeSummitBetaActions.php modules/php/States/Traits/UndoClimbingCardAction.php states.inc.php`, then `cmp` against `p2-2-all.diff`: identical.
> - The chain: `git rev-parse HEAD~1 HEAD~2` gives commit 1, then `47f98d9…`.
>
> Report the two commit hashes, `git log --stat -2` and these checks, then go on to §4 without waiting. Nothing is pushed until §5.
>
> ## 4. The closing docs
>
> **`misc/docs/progress.md`:** a new entry at the top, titled "2026-12-02 (P2.2, drawAssets, nextDraw, nextRound and resting as State classes: done)". If the session runs on a later day, use that day's date. Model it on P2.1's "done" entry (2026-12-02). It holds:
> - the machine (desktop, as session 1), the model and effort (Sonnet 5.5, High, as this message states), and a line-numbers note: lines cited at the final code commit unless a version is given;
> - the start check, including the stash entry as found;
> - the two commits: each step of §3 and §3.2, with its counts, hashes and `cmp` results;
> - **No playtest:** the final code was played on Studio in session 1. Stop A was the smoke on commit 1's build (table 1019904); stop B was list v1 (tables 1013314 and 1013514, as expected; F13 passed). Studio's workspace already holds the final eight files (list v1's G1). Point to session 1's entry for the smoke and the playtest; don't repeat them.
> - **"Done when"** (the plan's Phase P2: "the converted states behave exactly as before, F5 works inside each, and the zombie check passes"), each part with where it was shown in session 1's entry:
>   - behave as before: stop A (table 1019904) and stop B (tables 1013314 and 1013514, F13 included);
>   - F5: inside states 10 and 33, stop A (S2 and S6). States 11 and 12 are GAME states, so F5 inside them can't happen;
>   - the zombie check: stop A S3 and the round 1 Rerack (U5: `DrawAssets::zombie()` twice).
> - **Closed:**
>   - P2.2's scope;
>   - U4: with P2.1, every kind of arc (array → class and class → array for ordinary states, class → class, a class self-transition, and an undo's restore from a class state);
>   - U5 for an ordinary class state;
>   - U6's trait part;
>   - R-16 to R-18, ACCEPTED in session 1 (its message 6). Session 1's entry still says, in "What session 2 does", to record the answers "if given", and its status table has no row for message 6; both are settled by session 1's message 6. Past entries aren't edited, so say so here.
> - **Still open:**
>   - U6's fallback part (the States doc's "any state" fallback, `:417`): UNVERIFIED, for P2.7;
>   - not shown by P2.2: the Jesus Piece path into `drawAssets`, `zombiePassClimb`, and a zombie in `resting`;
>   - the same-state `Leaving`/`Entering` pair after a Summit Beta token: an observation, cause UNVERIFIED (D5, U18);
>   - R-13, Phil's two Summit Beta tokens: P5.2 (d);
>   - F3, F2, the steal's entry for an empty `tucked_card_type`, that an empty list arrives as an absent key, what triggers the same-state re-entry (D5, U18): UNVERIFIED;
>   - the three state-50 findings and the Bomber Anchor log-order finding: P5.10;
>   - the "Giving Asset/s to" title with no opponent name: P5.1, as a `fix:` commit;
>   - in `TODO.md` with no step assigned: the phantom card in `#deck_draw_1`; the missing log line naming the drawn climbing card; setup's `checkAction('drawAsset', true)` (`firstascent.js:1202`); the `closePopup` `TypeError` (a P5.1 candidate); P2.1's `player_name` finding;
>   - UX-7, UX-8 and UX-9: decided, scheduled P8;
>   - the `notifwindow` page: untested, UNVERIFIED;
>   - how a Production build handles files deleted from the workspace: not known, for P7.4;
>   - the laptop's working tree still holds P1.9a session 1's change, uncommitted. It must be discarded before the next pull there.
> - **`TODO.md`:** whether this session found anything new; say so either way.
> - **What's next:** P2.3: `climbOrRest` (20), `nextClimb` (25), `riskSummitBeta` (50) and `crimperClimbingCards` (60), with the two traits. Or whichever step I name.
> - My messages to you in this session, quoted in full, this one included.
>
> **`misc/docs/MIGRATION_PLAN.md`, the "P2.2 status" paragraph** (end of "Phase P2"):
> - Replace its opening, from "in progress, session 1 (2026-12-02)." through "Session 2 makes the two `struct:` commits; there is no `fix:` commit.", with: "done (2026-12-02). Session 1's `docs:` commit `47f98d9` (2026-12-02) left the change in the desktop's working tree, uncommitted and unstaged (the four State classes and the two traits untracked; `states.inc.php` and `modules/php/Game.php` changed). Session 2 made the two code commits on the desktop from the reviewed diffs: `<hash 1>` (`struct:` `drawAssets, nextDraw, nextRound and resting as State classes (P2.2)`) and `<hash 2>` (`struct:` `read the bailed player's name by id in stNextDraw (P2.2)`). There is no `fix:` commit."
> - After the rules-check sentence, add a "Done when" sentence: the converted states behave as before (stops A and B), F5 works inside states 10 and 33 (stop A; 11 and 12 are GAME states, so F5 inside them can't happen), and the zombie check passes (stop A, U5). Add that U6's fallback part stays open for P2.7.
> - Change "Details: `progress.md`, the 2026-12-02 P2.2 entry." to "Details: `progress.md`, the two 2026-12-02 P2.2 entries."
> - Keep everything else in the paragraph as it is. Change nothing else in the plan.
>
> **`CLAUDE.md`:** three edits, by exact match. Keep the file's line endings, and report what they are.
> 1. In the "Now" line, replace "no class structure yet, apart from the first State classes (P2.1)." with "no class structure yet, apart from the first State classes (P2.1, P2.2)."
> 2. In the same line, replace "with states in `states.inc.php` except states 2 and 3, which are State classes in `modules/php/States/` (P2.1)," with "with states in `states.inc.php` except states 2, 3, 10, 11, 12 and 33, which are State classes in `modules/php/States/` (P2.1, P2.2),".
> 3. In the file map's `modules/php/States/` row, replace "`CharacterSelection.php` (2) and `NextCharacterSelect.php` (3) since P2.1." with "`CharacterSelection.php` (2) and `NextCharacterSelect.php` (3) since P2.1; `DrawAssets.php` (10), `NextDraw.php` (11), `NextRound.php` (12) and `Resting.php` (33) since P2.2, with the traits they share in `Traits/` (namespace `Bga\Games\FirstAscent\States\Traits`: `AnyTimeSummitBetaActions`, `UndoClimbingCardAction`)." Check the namespace against the two traits before writing it.
>
> **`misc/docs/TODO.md`:** only if this session finds something new.
>
> **Then:**
> 1. Write the raw docs diff, `p2-2-docs-closing.diff`, and show the files it touches, its counts and its SHA-256.
> 2. Write the `docs:` commit message as `p2-2-docs-closing-msg.txt`: `docs: P2.2 done (two code commits, closing docs)`. Add a short body if one is useful, and end it with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
> 3. Stop and wait for my docs review. Don't stage or commit the docs before it.
>
> ## 5. Commit docs, then push (on my "commit docs")
>
> My docs review will name the docs diff and message to use: the first versions, or `-v2` files if it asks for changes. Then:
> 1. Stage only the docs files the named diff touches, by explicit path: `misc/docs/progress.md`, `misc/docs/MIGRATION_PLAN.md` and `CLAUDE.md`, plus `misc/docs/TODO.md` only if it changed. Commit with the named message.
> 2. Before pushing, check:
>    - the `docs:` commit touches exactly those files, and its diff from its parent equals the named docs diff (SHA-256);
>    - the chain: the `docs:` commit's parent is commit 2, then commit 1, then `47f98d9`;
>    - `git status --short` is empty;
>    - after `git fetch origin`, `origin/main` is still at `47f98d9`.
> 3. If all four hold, push `main`. If any fails, don't push: report and wait.
> 4. Report the `docs:` commit's hash, its full message, `git log --oneline -4`, the push result and `git status --short`.
>
> Finally, as always: update `misc/docs/progress.md` as §4 says before the session ends.

*Message 2 (docs review):*

> Docs review. Record this message in the progress.md entry, quoted in full, as "Message 2 (docs review)", after message 1, as the entry's last part.
>
> The design discussion checked the docs. The docs diff (96ef79ab…85f9) applies to 47f98d9 and touches exactly the three files (+280 −3); the three CLAUDE.md edits and the plan's paragraph are exactly as §4 asked, and nothing else changed. Message 1 was extracted from the entry and compared with what I sent: it matches byte for byte. One measurement is wrong: at 47f98d9, states.inc.php ends with `);` and four newlines, and the 39 lines commit 1 removes are :27–55 and :199–208, so the file's end is unchanged.
>
> Three edits to progress.md, by exact match, keeping the file's line endings:
>
> 1. states.inc.php's ending: replace "(it ends with two CRLFs, a blank last line, as the prompt's count expects)" with "(it ends with `);` and four CRLFs, as at `47f98d9`)". Check the last bytes of the working copy before writing it; if they differ, stop and report.
> 2. The sed step: replace "`entry-done.md` and the edit script `p2-2-docs-closing.php`." with "`entry-done.md` and the edit script `p2-2-docs-closing.php`. A `sed` step outside the script then shortened the plan paragraph's two hashes; it wrote `MIGRATION_PLAN.md` as LF, which was restored to CRLF before the docs diff was made (the diff changes only the P2.2 status paragraph)."
> 3. The messages line: replace "Message 1 is this session's prompt, and is the only message when this entry is written; a docs review that asks for changes is quoted in the `-v2` entry." with "Message 1 is this session's prompt; message 2 is his docs review." Then add this message's quote after message 1's.
>
> The commit message stays as it is (p2-2-docs-closing-msg.txt, bdf97d06…6255).
>
> Then write p2-2-docs-closing-v2.diff (don't overwrite the first) and check it against p2-2-docs-closing.diff: the only differences may be edits 1 to 3, this message's quote, and the index lines and hunk headers they change.
>
> If the check holds, this is my "commit docs": commit with p2-2-docs-closing-msg.txt and push under §5, with p2-2-docs-closing-v2.diff as the named docs diff. If it fails, stop and report instead.

## 2026-12-02 (P2.2, drawAssets, nextDraw, nextRound and resting as State classes: in progress, session 1)

P2.2, session 1 of 2, on the desktop (model Opus 5.5, effort High): **states 10 (`drawAssets`), 11 (`nextDraw`), 12 (`nextRound`) and 33 (`resting`) are State classes, with the first two traits** (`AnyTimeSummitBetaActions`, `UndoClimbingCardAction`). The change is in the working tree, **uncommitted and unstaged** (the four classes and the `Traits` folder untracked), as the state after both planned commits. The two code commits (`struct:` the classes, the traits and the zombie port; `struct:` decision 5's name line) are session 2's job. There is no `fix:` commit, and no harness of the P1.6–P1.9 kind: no action's input values change. This session wrote the change, two static-check stages with a mutation test, a smoke stop (stop A, played by Jonathan, table 1019904), the diffs and messages, and a playtest list (stop B, played by Jonathan, tables 1013314 and 1013514), all as expected. **U4 passes for ordinary states in both directions, U5 for an ordinary class state, and U6's trait part passes: all five trait actions were offered and ran in class states.** F13 passes.

**Line numbers in this entry** are cited at HEAD `c9d4e5e` unless a version is given ("the final tree" means the working tree at the end of the session; it differs from HEAD's line numbers in `Game.php` only after `:6573`, and in `states.inc.php` from `:27`). Sizes are CRLF bytes (the working copy); "editor lines" are what WinSCP shows: the newline count, plus 1 for the files without a final newline (`Game.php`).

**State at the end of the session**
- **HEAD:** `c9d4e5e0023e7989823525d78ea09e8e3288c0b7` (`docs: P2.1 done (two code commits, closing docs)`), parent `71b0422`, level with `origin/main` (checked again when the docs were written). The `docs:` commit that holds this entry goes on top of it.
- **Staged:** nothing. **Unstaged:** `modules/php/Game.php`, `states.inc.php`. **Untracked:** `modules/php/States/DrawAssets.php`, `NextDraw.php`, `NextRound.php`, `Resting.php`, and `modules/php/States/Traits/` with `AnyTimeSummitBetaActions.php` and `UndoClimbingCardAction.php` (no `git add`, no `git add -N`). `modules/php/States/CharacterSelection.php`, `NextCharacterSelect.php`, `firstascent.js`, `modules/utils.js`, `modules/php/UtilTrait.php`, `material.inc.php`, `firstascent.view.php`, `firstascent_firstascent.tpl` and `dbmodel.sql` (LF, 2,130 bytes, never touched) are unchanged. **The stash** is as it was found: `stash@{0}: On main: superseded by handoff`.
- **Final blobs** (`git hash-object`, LF-normalised) and sizes:

  | File | Blob (HEAD → after commit 1 → final) | CRLF bytes | Newlines | Editor lines |
  |---|---|---|---|---|
  | `modules/php/Game.php` | `36c9033…` → `59e7c5e…` → `a5cec55…` (`a5cec553dfc2448ae52fa9d6debeb92de8dafc9c`) | 361,496 | 6,661 | 6,662 |
  | `states.inc.php` | `f0ed573…` → `c28c87a…` → `c28c87a…` (`c28c87abde6e234870b0f5bcd3fdb787032fc3e0`) | 13,031 | 267 | 267 |
  | `modules/php/States/DrawAssets.php` | new → `d1d9b3f…` (`d1d9b3f15512ee81ab81263e65f22e50747b8da2`) | 1,608 | 50 | 50 |
  | `modules/php/States/NextDraw.php` | new → `005b6be…` (`005b6be3ac7e1f07b412548bd8dca78d03fd4653`) | 923 | 36 | 36 |
  | `modules/php/States/NextRound.php` | new → `ec8beee…` (`ec8beeeb1499968f285faf0d957f8050ec08b06d`) | 829 | 32 | 32 |
  | `modules/php/States/Resting.php` | new → `2ff5eb9…` (`2ff5eb90b8b798587ae55f4508bc8317bcf1af01`) | 1,500 | 50 | 50 |
  | `modules/php/States/Traits/AnyTimeSummitBetaActions.php` | new → `fc90859…` (`fc9085921b00375c0025d5e55e3623f8fb04d392`) | 1,530 | 42 | 42 |
  | `modules/php/States/Traits/UndoClimbingCardAction.php` | new → `eaff7af…` (`eaff7afb32f1520b93dd1206a68f4db17f07790b`) | 498 | 17 | 17 |

  After commit 1 (the stop A build), `Game.php` was 361,480 bytes, 6,661 newlines, 6,662 editor lines; the other seven files are as final. Every file is pure CRLF, and each new file ends in exactly one CRLF.
- **Expected sizes on Studio after Jonathan's deploys** (G1 of the smoke and of list v1): the eight files as in the table. Jonathan reported both deploys as expected.
- **Files outside the repo** (`D:\Documents\BGA Studio\`): `p2-2-smoke.diff`, `p2-2-smoke-v1.md`, `p2-2-smoke-v1-results\` (his results and consoles), `p2-2-classes.diff`, `p2-2-names.diff`, `p2-2-all.diff`, `p2-2-msg-1.txt`, `p2-2-msg-2.txt`, `p2-2-playtest-v1.md`, `p2-2-playtest-v1-results\` (his results and consoles), `p2-2-docs.diff` (the docs diff), and `p2-2-harness\` (`p2-2-stage1.php`, `p2-2-stage2.php`, `p2-2-checks.php`, `p2-2-harness-results-stage1.txt`, `p2-2-harness-results-stage2.txt`, `outcome-tables-stopA.md`, `outcome-tables-stopB.md`, `stopA-console-states.txt`, `methcount.php`, `lines.php`, `states-load.php` and `eol.php` (copied from `p2-1-s2\`), `statesinfo.php`, `cards.php` and `cards.txt` (the climbing cards' options, for the lists), `p2-2-docs.php`, `docs\` (this entry's sources), `state1\` (snapshot of commit 1's eight files), `scratch-repo\` (stage commits `6c38601` and `e2be9e3` on `c9d4e5e`), `apply-check\`, `p2-2-apply-check-staged.diff`). `p2-1-harness\` and `p2-1-s2\` were read, not changed.

**This session's grant and Jonathan's decisions** are §1 and §3 of message 1 below (quoted in full): the eight code files only (the read-only list untouched); no code committed; the only commit is this `docs:` commit; decisions 1 to 10; stop A and stop B. Message 3 extended the grant to `UX_CHANGES.md` (UX-7, UX-8) and `PROCEDURES.md` (four list rules); message 5 to UX-9, one `TODO.md` entry and three more list rules.

**Status of each decision at the end of this session**

| Part | Status |
|---|---|
| §1 The grant | Used: the eight code files only; the read-only files not touched; message 3's and message 5's extensions used |
| §2 Read first | Used |
| §3 decision 1 (scope and shape; two stop rules) | Done in commit 1's state; no stop: nothing breaks the shape, and the trait location was UNVERIFIED, not found unsafe; it launched (stop A) |
| §3 decision 2 (delegation; `getArgs`) | Done in commit 1's state; `getArgs` reached the client (stop A, S2 and S6) |
| §3 decision 3 (the two traits) | Done in commit 1's state; U6's trait part held: offered in both classes (stop A) and all five actions ran (stop A; Energy Drink at stop B) |
| §3 decision 4 (the zombie port) | Done in commit 1's state; `DrawAssets::zombie()` ran twice at stop A (U5) |
| §3 decision 5 (the name line) | Done in commit 2's state; path-checked; ran at stop B (table 1013314), naming the bailed player |
| §3 decision 6 (two code commits) | The two states are in the working tree; the commits are session 2's |
| §3 decision 7 (`state()` after a transition) | No code change; one transition at the Rack Up's end and at two round ends (stop A, stop B) |
| §3 decision 8 (stop A, outcome tables) | Used: tables written before the list went out; every step on its expected row |
| §3 decision 9 (testing) | Static checks with a mutation test, stop A, stop B with F13: used. No harness: confirmed. No existing-table check (D12) |
| §3 decision 10 (rules check) | Three items, R-16 to R-18, ACCEPTED; R-2's dated note added |
| §4 Facts to recheck | Used (below) |
| §5–§10 | Used |
| Message 2 (smoke list approved) | Used |
| Message 3 (stop A results; UX-7, UX-8; four list rules; on to commit 2 and stop B, with Energy Drink) | Used |
| Message 4 (playtest list approved) | Used |
| Message 5 (stop B results; R-2's note; UX-9; one `TODO.md` entry; three list rules; the docs) | Used |

**The start check** (read-only; nothing differed)
- `git fetch origin` ran without error. HEAD was `c9d4e5e0023e7989823525d78ea09e8e3288c0b7`, parent `71b04229370b2aa05fe0fe0772df4bb39539a940`, **level with `origin/main`**. Nothing staged; `git status --short` empty, nothing untracked under `modules/`. `core.autocrlf` `true`. `git stash list`: `stash@{0}: On main: superseded by handoff`. `dbmodel.sql`: LF (0 CR bytes), 2,130 bytes, blob `40fe4be…` as at HEAD.
- The blobs, sizes and newline counts of §4's table: all as the prompt gave them (`RULES_CHECK.md` LF, 15,632 bytes, 162 newlines).
- Tools: PHP 8.4.28. `p1-3-harness`, `p1-4-harness`, `p1-5-harness`, `p1-5a-harness`, `p1-6-harness`, `p1-7-harness`, `p1-8-harness`, `p1-9b-harness`, `p1-10-harness`, `p2-1-harness` and `p2-1-s2` are in the work folder.

**The §4 facts: where they agree and disagree.** Every fact of §4 agrees at `c9d4e5e`. Checked one by one: the four `states.inc.php` entries (`:27–36`, `:38–45`, `:47–54`, `:199–207`), the 39 lines to remove (`:27–55`, `:199–208`; state 10's `possibleactions` line `:33` ends with a trailing space), the loaded file (27 states, 86 `possibleactions`); the transitions into the four states (21, 22, 44) and out of them (25, 20); every `Game.php` line (`:962`, `:1162`, `:1164–1167`, `:4064`, `:4073`, `:4171`, `:4257`, `:4760`, `:1806`, `:1821`, `:4812`, `:4876`, `:4897`, `:4917–4922`, `:5268`, `:5570`, `:5693`, `:5695`, `:5711`, `:5722`, `:5724–5727`, `:5768`, `:5772`, `:5842`, `:5847`, `:6409`, `:2872` in `:2138`, `:3604` in `:3017`, `:6567`, `:6574–6581`); the tokenizer counts at HEAD (`getActivePlayerName` 2 at `:5726` and `:6523`, `getPlayerNameById` 67, `nextState` 117, `getActivePlayerId` 32, `checkAction` 0); the 14 states with the four Summit Beta actions, `actUndoClimbingCard` in 10, 21–24 and 27–31, `actConfirmPortaledge` in 24 and 33; the `UtilTrait.php` lines (`:251`, `:260`, `:263`, `:1076`, the six debug functions); the client's cases and sends; the stub's lines (`:93`, `:96–151`, `:154`, `:872`, `:933`, `:1161`, `:1187`, `:2101`, `:2109`); the States doc's ranges and the plan's, `PROCEDURES.md`'s, `RULES.md`'s and `RULES_CHECK.md`'s lines. The expected counts after commit 2 were recounted and agree (static checks, below).

**Where the readings and the code differ**
1. The Game.php doc's "Undo moves" section runs to `:1717`, not `:1715` ("### Manually remove game logs" is `:1719`). Its "Important note" at `:1717` bears on the undo: reading state right after `undoRestorePoint()`, without a state change or `reloadState()`, "won't work properly". `actUndoClimbingCard` does neither; at stop A the client reloaded after it (below).

**The §5.2 reading** (read, not played, so [inferred] where it reasons from the code; lines at `c9d4e5e`)
- **Every reference to states 10, 11, 12 and 33, and what each needs from the classes.**
  - `states.inc.php`: transitions into them from 21 and 22 (`drawAssets` → 10) and 44 (`nextDraw` → 11), and their own (checked on the loaded array). Need the ids.
  - `Game.php` bodies: `nextState('nextDraw')` `:1167` and `:6200` (`stFlipPlayedAssets`), `('drawAssets')` `:2872`, `:3604`, `:5689`, `:5711`, `:5847`, `('resting')` `:5722`, `('nextDraw')` `:5772` (the self-transition), `('nextRound')` `UtilTrait.php:263`, `('climbOrRest')` `UtilTrait.php:260` and `Game.php:6431`. Need the transition names declared.
  - The deprecated `state()` reads: `getAllDatas` (`:798`, `:835`, `:839`), `confirmPortaledge` (`:4171`, `:4257`, the name `'resting'`), `stNextDraw` (`:5768`, `:5842`, the name `'nextDraw'`). Need the legacy names.
  - `UtilTrait.php`: `debug_setSharedObjectives` checks `getCurrentMainState()->name` for `'drawAssets'` (`:1075–1076`); `debug_goToState` (`:928–933`) takes ids. Need the legacy name.
  - The client: the `'drawAssets'` cases (`js:1867`, `:2444`, `:2586`), the `'resting'` cases (`:1211` through `gamedatas.current_state`, `:1989`, `:2498`, `:2680`, `:4602`, `:4745`, `utils.js:3226`, `:4140`). Need the legacy names. The sends carry the parameter names of the `Game` methods: `actConfirmAssets` (`spread_assets`, `spread_slots`, `deck_assets`, `simul_climb`; `:3246`, `:5558`), `actConfirmPortaledge` (`portaledge_to_draw`; `:4756`), `actConfirmRerack` (`reracked_assets`; `:5372`), `actConfirmBomberAnchor` (`discard_ids`, `portaledge_to_draw`; `:5763`), `actConfirmEnergyDrink` and `actUndoClimbingCard` (none).
  - No PHP code reads `possibleactions`. **No reference breaks decision 1's shape: the first stop rule did not fire.**
- **The class shape.** As P2.1 recorded: the stub's constructor (`_ide_helper.php:96–151`), `name` defaulting to the class name (States doc `:77`), `descriptionMyTurn` mandatory for active states (`:180`), `zombie()` mandatory in non-GAME states (`:461`), so classes 10 and 33 have one and 11 and 12 none. A no-argument `getArgs(): array` is the doc's own form (`:49`, `:164`); `GameState` declares no `getArgs`, so any signature is valid; its return is what the description's `${…}` reads (`:154–168`).
- **How the framework finds State classes** (decision 1's second stop rule): the docs say only that classes in subfolders of the States folder need namespaces that follow the folders, "for autoloading to work" (`:491–493`). That implies the framework scans subfolders, but nothing says whether it skips a trait found there. The stub has no discovery code. So the location was UNVERIFIED, not found unsafe: **the second stop rule did not fire**, and the launch row of the outcome tables caught the risk. At stop A the table launched, and `DrawAssets`, which uses both traits, loaded.
- **Decisions 2 and 3.** The framework reads `#[PossibleAction]` and the parameter attributes by reflection [inferred], and PHP's reflection lists a trait's methods, with their attributes, as the using class's [inferred: PHP semantics]; UNVERIFIED until stop A. Each trait method copies its `Game` method's parameters exactly, the magic `int $activePlayerId` of `actConfirmAssets` included (Game.php doc `:781–811`; States doc `:407–420`), so each client argument reaches its `Game` method as the same value as today: no harness. No method returns a redirection, so the `nextState` calls stay in the `Game` bodies (States doc `:637`).
- **Decision 4.** Today the only path into `zombieTurn`'s `drawAssets` case is the framework calling `zombieTurn` for a zombie active in state 10. For class states the stub has `runStateClassZombie` (`:1187`). With the case gone, a `zombieTurn` call for class state 10 would reach its `default`, `nextState("zombiePass")`, which state 10 doesn't have: that makes U5 observable.
- **Decision 5's path check** (by script, `p2-2-checks.php`, on HEAD's `stNextDraw`): after `activeNextPlayer` (`:5695`), the bail branch's path skips the two earlier branches' blocks (`:5704–5713`, `:5713–5724`) and runs only `getGlobalVariable` (`:5696–5699`, `:5702`), `getPlayersNumber` (`:5701`), `in_array` (`:5704`, `:5713`, `:5724`), `clienttranslate` and `notify->all` (`:5725`) before `:5726`. No call changes the active player, so `$player_id` is the active player at `:5726` [inferred].
- **Decision 7.** `stNextDraw` reads `state()` after a possible `nextRound()` at `:5768` (the bail branch, cases 10–15) and `:5842` (the other branch, cases 2–5 and 10–15). The first such read on a 2- or 3-player table is at the end of the Rack Up (case 2 or 3 → `nextRound()` → `nextState('climbOrRest')` → `:5842`), earlier than the round end; the round end is the nested case (`nextState('nextRound')` → class 12 → `stNextRound` → `nextState('climbOrRest')` → `:5842`). Both got outcome-table rows.
- **The undo.** The savepoint is taken in `confirmRequirements` (`:1821`), whose transition is to `climbingCard` (21) for card 57; the framework stores it after the action's transaction (Game.php doc `:1704`), so an undo from class 10 should restore state 21, as P1.10's undos from 22 and 23 did [inferred; UNVERIFIED until stop A].
- **Bundling** of `modules/php/States/Traits/*.php`: UNVERIFIED before stop A; the launch shows it.

**The change** (final tree)

*Commit 1 (`struct:`, the classes, the traits and the zombie port; the stop A build)* — `p2-2-stage1.php` (exact-match edits, CRLF kept):
- **`states.inc.php`:** states 10, 11 and 12 removed, with the blank line after each (`:27–55`), and state 33 with its blank line (`:199–208`): 39 lines. Everything else byte-identical.
- **`modules/php/States/DrawAssets.php`** (new): namespace `Bga\Games\FirstAscent\States`, `declare(strict_types=1)`, extends `GameState`, uses both traits, constructor `(protected Game $game)` passing `id: 10`, `type: StateType::ACTIVE_PLAYER`, `name: 'drawAssets'`, both descriptions character for character, `transitions: ['nextDraw' => 11, 'nextClimb' => 25, 'zombiePassDraw' => 11, 'zombiePassClimb' => 25]`; `getArgs(): array` returning `$this->game->argDrawAssets()`; `zombie(int $playerId): string` (below).
- **`modules/php/States/NextDraw.php`** (new): `id: 11`, `StateType::GAME`, `name: 'nextDraw'`, `description: ''`, `transitions: ['drawAssets' => 10, 'resting' => 33, 'climbOrRest' => 20, 'nextRound' => 12, 'nextDraw' => 11]`, `updateGameProgression: true`; `onEnteringState(): void` calling `stNextDraw()`.
- **`modules/php/States/NextRound.php`** (new): `id: 12`, `StateType::GAME`, `name: 'nextRound'`, `description: clienttranslate('Passing Starting Player token')`, `transitions: ['climbOrRest' => 20]`, `updateGameProgression: true`; `onEnteringState(): void` calling `stNextRound()`.
- **`modules/php/States/Resting.php`** (new): uses `AnyTimeSummitBetaActions`; `id: 33`, `StateType::ACTIVE_PLAYER`, `name: 'resting'`, both descriptions, `transitions: ['nextDraw' => 11, 'zombiePass' => 11]`; `getArgs(): array` returning `argResting()`; `#[PossibleAction] actConfirmPortaledge(#[IntArrayParam] array $portaledge_to_draw): void` delegating; `zombie()`.
- **`modules/php/States/Traits/AnyTimeSummitBetaActions.php`** (new): namespace `Bga\Games\FirstAscent\States\Traits`; `#[PossibleAction]` `actConfirmAssets(int $activePlayerId, #[IntParam(min: 0)] int $deck_assets = 0, #[IntArrayParam] ?array $spread_assets = null, #[IntArrayParam] ?array $spread_slots = null, bool $simul_climb = false): void`, `actConfirmRerack(#[IntArrayParam] ?array $reracked_assets = null): void`, `actConfirmEnergyDrink(): void`, `actConfirmBomberAnchor(#[IntArrayParam] ?array $discard_ids = null, #[IntArrayParam] ?array $portaledge_to_draw = null): void`, each passing its arguments in order to the `Game` method.
- **`modules/php/States/Traits/UndoClimbingCardAction.php`** (new): `#[PossibleAction] actUndoClimbingCard(): void` delegating.
- **`modules/php/Game.php`:** `zombieTurn`'s `case 'drawAssets':` and the blank line after it removed (`:6574–6581`); the `default` branch stays for the array states.
- **The residual of the zombie port** (`MIGRATION_PLAN.md` §2.1): `DrawAssets::zombie()` against `:6575–6579`, after its first line `$this->game->addZombiePlayer($playerId);`: `$this->getGlobalVariable` → `$this->game->getGlobalVariable`, `$this->gamestate->nextState("zombiePassClimb");` → `return 'zombiePassClimb';`, `nextState("zombiePassDraw")` → `return 'zombiePassDraw';`. `Resting::zombie()` against `:6601` (the `default`), after the same first line: `$this->gamestate->nextState("zombiePass");` → `return 'zombiePass';`.
- Snapshot in `p2-2-harness\state1\`.

*Commit 2 (`struct:`, the name line)* — `p2-2-stage2.php`: `Game.php:5726` `'player_name' => $this->getActivePlayerName(),` → `'player_name' => $this->getPlayerNameById(intval($player_id)),` (matched with the line before it).

`php -l` on the eight files and P2.1's two classes, and `php misc/tests/technique_matching.php modules/php/Game.php` (all checks passed), after each stage. Under strict types, every call the new files make matches its callee: `argDrawAssets()`, `argResting()`, `stNextDraw()`, `stNextRound()`, the six `act*` methods, `addZombiePlayer(int)`, `getGlobalVariable(string, $asArray)`, `clienttranslate(string)` and the parent constructor (run against fakes with the real signatures, below).

**F13 from the diff** (decision 9): no notification and no notification argument's value changes. The zombie port calls the same `addZombiePlayer` (whose `addZombie` notification is unchanged); the bail line's `player_name` keeps its value (the active player, who is the bailed player, by another method).

**The outcome tables** (stop A, written before the smoke list went out, decision 8; full text in `p2-2-harness\outcome-tables-stopA.md`, 102 lines, 9,424 bytes, SHA-256 `e4474d895f65a037a7af6a0aac3b0fbe302612e63f1cf43a3ff2a303aec6d5e8`). Every console step had the row "`gameui is not defined`": switch the context and paste again (it did not happen).

| Probe | Outcome rows (the expected first) | Result |
|---|---|---|
| 1. Launch, trait location (S1, S2, S4) | A. launches; `drawAssets` with 5 → B. no launch (stop; Jonathan decides the location) / C. error at the end of selection naming a class or trait / D. raw `${x_cards}` | **A** |
| S2's console line | E. state `drawAssets`, the five actions, `x_cards` 5 → F. trait actions missing (stop) / G. actions absent (behaviour decides) / H. no `x_cards` (stop) | **E** |
| F5 in 10 and 33 | I. the same title, number and buttons → J. anything differs (stop) | **I** (both) |
| 2. Zombie (S3) | A. X's draw passes once, W asked to draw 6; `nextDraw`, `drawAssets`; no exception → B. error naming `zombiePass` (`zombieTurn` ran) / C. error naming `zombiePassDraw` / D. double move / E. W asked for 5 | **A** |
| 3. Decision 7 at the Rack Up's end (S4) | A. `nextDraw`, `climbOrRest`, nothing more; Round 1 → B. a later `drawAssets` (double) / C. error | **A** |
| 3. Decision 7 at the round end (S7) | A. `nextDraw`, `nextRound`, `climbOrRest`; the new starting player W; Round 2 → B. double / C. wrong starting player or two lines / D. error | **A** |
| 4. Card 57, option b (S5) | A. "must draw a total of 1 …" with Undo; B. then 25 → … → 44 → 11 → 33 → C. other state or error | **A**, **B** |
| 5. Undo (S5) | A. back to the card's choice, the Gear back, "takes back his move" → B. refused / C. the screen unchanged until F5 / D. another state / E. error | **A** |
| 6. U6's trait part, per token (S6, S7) | A. offered and ran → B. not offered (a client message, no request) / C. refused (request, "impossible") / D. the turn ended / E. (Simul Climb) the Rerack draw not offered again until F5 | **A** for Bomber Anchor, Rerack, Simul Climb; Energy Drink not run (Water and Psych full) |
| 7. The rest (S6) | A. "rests, gaining …", then X's draw passes and W asked for 3 → B. no verb or "draws" / C. Z still asked / D. error | **A** |

**The smoke (stop A)**, played by Jonathan 2026-12-02 (list `p2-2-smoke-v1.md`, 157 lines, 10,474 bytes, LF, SHA-256 `ae002a58b9221094362edd41003e89aa46ee15391f7bc14dce68b80777a26de4`, approved as written (message 2); build = `p2-2-smoke.diff`; results `D:\Documents\BGA Studio\p2-2-smoke-v1-results\`: `p2-2-smoke-v1-results.txt` (9,533 bytes, CRLF, 138 newlines, SHA-256 `5f62c94f9acbfce0548559329dd77dd16c6d804c90457c085fcaf3c89741fca6`), `IndianaScones2.log` (W's tab, 19,005 bytes, 309 lines, `043fa348…`), `IndianaScones1.log` (X's tab, 8,906 bytes, 141 lines, `0e86702f…`) and `IndianaScones0.log` (Z's tab, 21,731 bytes, 328 lines, `8f10e791…`)). One table, 3 players, no spectator: **table 1019904**. W is IndianaScones2, X IndianaScones1, Z IndianaScones0.
- **G1:** the eight files' sizes and line counts as expected. No red banner (assumed).
- **S1 (launch):** the table launched and `debug_setAvailableCharacters` succeeded. X picked Crag Mama. After Z's Confirm, Z's title bar "You must draw a total of 5 Asset cards from the deck and The Spread [Confirm] 0/5", W's "IndianaScones0 must draw a total of 5 Asset cards from the deck and The Spread". **Class state 3 → class state 10 works, `getArgs` reaches the description, and `States/Traits/` is bundled and safe** (`DrawAssets` uses both traits).
- **S2:** the printed line: `{"state":"drawAssets","actions":["actConfirmAssets","actConfirmRerack","actConfirmEnergyDrink","actConfirmBomberAnchor","actUndoClimbingCard"],"args":{"climbing_card_info":[],"x_cards":5,"spread_draw":false,"phase":"Rack Up!"}}`. **The client got all five possible actions of class 10, four of them from a trait and one from the other trait (U6's trait part, "offered").** F5 in Z's and W's tabs: everything the same. Afterwards X's title bar "You must draw a total of 5 Asset cards from the deck and The Spread [Confirm] 0/5".
- **S3 (U5):** after X quit, W asked to draw 6. W's console: `Leaving state: drawAssets`, `Entering state: nextDraw`, `Leaving state: nextDraw`, `Entering state: drawAssets`. No line for the table in "BGA unexpected exceptions logs". Nobody but W asked to draw. **`DrawAssets::zombie()` ran and its `'zombiePassDraw'` moved the game once; `zombieTurn` was not called for class 10** (it would have asked for `zombiePass`). Z's console shows the same zombie pass again in round 1's Rerack (`resting` → `nextDraw` → `drawAssets` (X) → `nextDraw` → `drawAssets` (W)).
- **S4 (decision 7, Rack Up end):** Z's title bar "You must choose a Pitch, Rest, or Trade Assets [Confirm] [Rest] [Trade]", W's "IndianaScones0 must choose a Pitch, Rest, or Trade Assets"; W's console `nextDraw` → `climbOrRest`; nobody asked to draw again. **`nextState` inside class 11's `onEnteringState` took effect at once, and the `state()` read at `:5842` saw `climbOrRest`.**
- **S5 (card 57, undo):** W climbed Rebuffat's Arete. After the Gear's discard: Z's title bar "IndianaScones2 must draw a total of 1 Asset cards from the deck and The Spread", W's "You must draw a total of 1 Asset cards from the deck and The Spread [Confirm] 0/1" (**array 22 → class 10**). After "Undo Climbing Card": W's title bar "You must resolve a Climbing card [Confirm] [Hide Card]", "Missed the belay" shown, the discarded Gear back in W's hand; W's log "IndianaScones2 takes back his move" (above the earlier "loses Belay Device from his hand" and the choice line); W's console `drawAssets`, then "Starting game setup", `climbingCard` (**the client reloaded, and the undo from class 10 restored state 21**, as reasoned). W chose b again, discarded, and took 1 card from The Spread; W's console then `nextClimb`, `matchingTechniques`, `flagPermanentAssets`, `flipPlayedAssets`, `nextDraw`, `resting` (**class 10 → array 25, array 44 → class 11, class 11 → class 33**). The Follow Phase titles went too fast to copy; "everything I saw was as expected".
- **S6 (rest):** the printed line `{"state":"resting","actions":["actConfirmPortaledge","actConfirmAssets","actConfirmRerack","actConfirmEnergyDrink","actConfirmBomberAnchor"],"args":{"rest_num":"5"}}` (the class's own action first, then the trait's). F5 in both tabs: the same. **Z could not use Energy Drink: Z's Water and Psych were both at the cap**, so Z took 5 cards from The Portaledge; the log "IndianaScones0 rests, gaining Quick Draws, Mantle, Flag, Finger Lock, and Palming from the Portaledge" (**`confirmPortaledge`'s `state()` read at `:4171` saw `resting`, and the one at `:4257` moved on**: W acted next). The debug calls as expected.
- **S7 (U6's trait part, decision 7 at the round end):** W's requests, with `table=1019904` (the `lock`, `testuser` and `dojo.preventCache` values left out here): `actConfirmBomberAnchor.html?…&discard_ids[]=203&discard_ids[]=94&portaledge_to_draw[]=1&portaledge_to_draw[]=1&portaledge_to_draw[]=0&portaledge_to_draw[]=0`, `actConfirmRerack.html?…&reracked_assets[]=94&reracked_assets[]=203`, `actConfirmAssets.html?deck_assets=2&simul_climb=true&…&spread_assets[]=115&spread_slots[]=3`. W's hand 6 before Simul Climb and 9 after; the titles "nothing out of the ordinary". W's log (newest first): "IndianaScones2 is the new starting player", "takes Mono Pocket, Undercling, and Harness from the deck", "uses Simul Climb and takes Cams from the Spread and Alpine Draws and Stemming from the deck", "uses Rerack and gains Hand-Foot Match and Hand-Fist Stack from the discard pile", "draws Nuts and Pinch from the Portaledge", "loses Hand-Fist Stack and Hand-Foot Match from his hand", "uses Bomber Anchor"; Z's the same with counts for the hidden cards. W's console after the draw: `nextDraw` → `nextRound` → `climbOrRest`. **Bomber Anchor, Rerack and Simul Climb ran through the trait in class 10, and the round end was a single transition, class 11 → class 12 → array 20.**
- **Consoles:** only the framework's lines (`Permissions-Policy`, the sandbox warning, `browser-update.org` blocked, a `[Violation]` in W's and X's). No game error, no `[FA …]` warning, no raw `${…}`, no `gameui is not defined`.
- **Observation, not a P2.2 finding** (message 3): a `Leaving state` / `Entering state` pair for the state already current, with no server transition, after each token: `drawAssets` three times (Bomber Anchor, Rerack, Simul Climb) and `resting` once in Z's console, before Z's Confirm. The same pattern was recorded before autowiring (`MIGRATION_PLAN.md:764`, D5, U18); its cause is UNVERIFIED.
- **Deviations:** X picked Crag Mama; W needed no `debug_giveAssets`; Z took 5 Portaledge cards, not the list's 3 cards, 1 Water and 1 Psych, and Energy Drink was not run (Water and Psych full); Jonathan's S6 copy of Z's state lines starts at X's `drawAssets` (the console has the whole sequence, `resting`, `nextDraw`, `drawAssets`, `nextDraw`, `drawAssets`); S7's three tokens' title bars could not be recorded (the list asked for them after all three; message 3's rule) and the title bars "until someone is asked to act" were not caught.
- **The list's error:** S5 said W had 1 Water and 1 Psych. A character starts at its mat's value (`Game.php:927–928`): Rope Gun at 4, The Overstoker at 6, its cap. That is also why Z's Energy Drink could not run.
- **Jonathan's notes for future lists** (his results file; message 3 made them `PROCEDURES.md` rules): "afterwards" means after the game settles; the quit banner's [Continue]; sub-steps in the order he does them; "until someone is asked to act" in the action's own sub-step. And two UX items, UX-7 and UX-8 (`UX_CHANGES.md`).

**The static checks** (`p2-2-checks.php`, run from the repo root: `php ../p2-2-harness/p2-2-checks.php <1|2> [nomutants]`; results `p2-2-harness-results-stage1.txt` (110 lines, 14,135 bytes) and `-stage2.txt`). The framework stubs come from `_ide_helper.php` itself, with a fake `Game` whose methods copy the real declarations (each checked to occur once at HEAD). Each mutant runs in its own PHP process, so a mutant that doesn't even load counts as caught, with its message.
- **Both stages:** the file set (exactly `states.inc.php` and `Game.php` modified, the six new files untracked; the eleven read-only files, P2.1's two classes included, unchanged; `dbmodel.sql` LF 2,130 bytes; the eight files pure CRLF; one final CRLF in each new file); `states.inc.php` loaded and equal to HEAD's minus 10, 11, 12 and 33, key by key and in order (23 states, 76 `possibleactions`), and textually HEAD without `:27–55` and `:199–208`; each trait (strict types first, its namespace, exactly its methods, no properties); each class against HEAD's entry (id, type value, name, description and `descriptionMyTurn`, wrapped in `clienttranslate` exactly where the entry wraps them, transitions compared with `===`, `updateGameProgression`, `initialPrivate` null, every target an existing state or class, the `#[PossibleAction]` set with the traits' equal to `possibleactions`, own `act` methods only `actConfirmPortaledge` in `Resting`, `getArgs` only for 10 and 33 returning exactly the entry's `args` function's value, `onEnteringState` only for 11 and 12 calling exactly the entry's `action` and returning nothing, `zombie()` only for 10 and 33, the constructor `(protected Game $game)`); every delegating method's parameters (position, name, type, optional, default, attributes with their arguments) equal to the `Game` method's, `public`, `void`, passing its arguments through in order under strict types, with explicit values and with the defaults; both zombies (calls and returned transition, `DrawAssets::zombie()` with a card, with `[]` and with `null`); `Game.php` equal to HEAD with exactly the stage's edits, with the residuals above; the counts.
- **Counts** (tokenizer, a method call being a name after `->`, `?->` or `::` and before `(`): stage 1 `getActivePlayerName` 2, `getPlayerNameById` 67, `nextState` 115, `getActivePlayerId` 32, `checkAction` 0, `addZombiePlayer` 1; stage 2 the same with 1 and 68. The new files call no `nextState`, `getActivePlayerName`, `jumpToState` or `changeActivePlayer`. `nextState` 115 is §4's expectation (the removed case's two calls). No `case 'drawAssets'` left in `Game.php`.
- **Stage 1: control passes; 84 of 84 mutants caught.** Class arguments (four transition targets, a string and a `::class` target, two transition names, the self-transition dropped, two order swaps, an extra transition, three description characters, `clienttranslate` dropped with the same string twice, state 11's description, `descriptionMyTurn` dropped, three names, three types, two ids, `updateGameProgression` dropped, false and added); `#[PossibleAction]` dropped in a class and in each trait; a trait's `use` dropped twice and an extra one added; an extra trait action; delegated arguments swapped twice and one dropped; a parameter attribute dropped and changed, a default dropped and changed, a parameter renamed and made nullable, the magic parameter dropped; an `act` returning a transition and one not delegating; `getArgs` calling the wrong function, returning `[]` and dropped; `onEnteringState` calling the wrong function, not delegating and returning a transition; zombies returning the wrong transition, swapped branches, the global read without `asArray`, `addZombiePlayer` skipped twice, a zombie added to a game state; strict types dropped twice, the trait namespace, the constructor not protected; LF endings, no final newline, two final newlines; a class and a trait missing; the case left in `zombieTurn` and its blank line; an unrelated `Game.php` line; states 33 and 12 left; blank lines in `states.inc.php`; state 44's transition and state 24's `possibleactions` changed; P2.1's class, `UtilTrait.php` and `firstascent.js` changed; decision 5's line applied at stage 1. The first run's script had an interpolation bug (`{$N` in double quotes) that stopped it from parsing; it was fixed before any result was used.
- **Stage 2: control passes; 87 of 87 mutants caught** (the stage 1 set less its decision 5 mutant, plus decision 5's line left as it was, without `intval`, by `getActivePlayerId`, and applied at `stPreGameEnd` too).

**The diffs and the commit messages** (written to `D:\Documents\BGA Studio\`; built in the scratch clone `p2-2-harness\scratch-repo`, one commit per state (`6c38601`, `e2be9e3` on `c9d4e5e`), so the real repo's object store is untouched; applying `p2-2-classes.diff` and then `p2-2-names.diff` with `git apply --cached` to a fresh clone at `c9d4e5e` (`p2-2-harness\apply-check`) gives a staged diff identical, byte for byte, to `p2-2-all.diff` (`p2-2-apply-check-staged.diff`), with the working tree's eight blobs):

| File | Lines | Bytes | SHA-256 | `index` lines | `--stat` |
|---|---|---|---|---|---|
| `p2-2-smoke.diff` (= `p2-2-classes.diff`) | 339 | 11,646 | `56cfa7dcc0f13cc73bc8dd492a9e672c154841895545f731d279df61d635aee9` | Game.php `36c9033..59e7c5e`; the six new files `0000000..` (`d1d9b3f`, `005b6be`, `ec8beee`, `2ff5eb9`, `fc90859`, `eaff7af`); states `f0ed573..c28c87a` | 8 files, 227 insertions, 47 deletions |
| `p2-2-names.diff` (against commit 1) | 13 | 673 | `2b3f5d72862a060d1232082d007e389618b53e54f6b18837d06b8e4cc66a08ee` | Game.php `59e7c5e..a5cec55` | 1 file, 1 insertion, 1 deletion |
| `p2-2-all.diff` (HEAD to the final tree) | 348 | 12,178 | `1d7cb9c60039deb3da162d68763eb6e3621f9a2e00557815da3a2f6736c3b1c9` | Game.php `36c9033..a5cec55`; the other seven as above | 8 files, 228 insertions, 48 deletions |

(Line counts are newlines; the diffs are LF.) The messages (LF; each ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; read as accurate by Jonathan, message 4, their formal approval in session 2's prompt):
- `p2-2-msg-1.txt`: `struct: drawAssets, nextDraw, nextRound and resting as State classes (P2.2)`; 29 lines, 1,681 bytes, SHA-256 `b9602ebf05036bfbd591f9072da01c807e5226e8223308f03061142ecd5cece3`.
- `p2-2-msg-2.txt`: `struct: read the bailed player's name by id in stNextDraw (P2.2)`; 9 lines, 472 bytes, SHA-256 `7879d77f0ae3e8ab1643ee3657da436e38f6aa98ec779c7a5b0f8f9f11a0399d`.

**Stop B (the playtest), played by Jonathan 2026-12-02** (list `p2-2-playtest-v1.md`, v1, approved as written (message 4); outcome tables `p2-2-harness\outcome-tables-stopB.md`, written before the list went out; results `D:\Documents\BGA Studio\p2-2-playtest-v1-results\`: `p2-2-playtests-v1-results.txt` (4,900 bytes, CRLF, 73 newlines, SHA-256 `6b5729c692edc57b99d1f4d31379d2ea3e60f76435d188749c4c9e4e77a90521`), `A-IndianaScones0.log` (table A, W, 23,608 bytes, 357 lines, `4a853e6b…`), `A-IndianaScones1.log` (table A, Z, 26,906 bytes, 420 lines, `c99581dd…`), `B-IndianaScones0.log` (table B, Z, 11,230 bytes, 186 lines, `0ac4a533…`), `B-IndianaScones1.log` (table B, W, 12,839 bytes, 236 lines, `e7dd3201…`), `Replay-IndianaScones0.log` (Z's seat, 24,081 bytes, 563 lines, `61618a50…`) and `Replay-IndianaScones1.log` (W's seat, 13,507 bytes, 256 lines, `38eb2bb1…`)). **As expected.**
- **G1:** `Game.php` uploaded; the eight files' sizes and line counts as expected. No red banner (assumed).
- **Table A (1013314; W IndianaScones0, Z IndianaScones1): R-2 and decision 5's line.** P1 Rebuffat's Arete, P2 Dr. Rubio's Wild Ride, X Bird Cage. After Z's bail, Z's Water and Psych 3 and 5; the log "IndianaScones1 bails out. He loses 1 Water and 1 Psych and will not take any Assets during the next Rerack Phase". After W's climb (card 32, option b) and the Follow Phase (its three titles as expected), W asked to act, W's Water and Psych 4 and 1. W's log: "IndianaScones1 bailed out and does not gain any Assets during Rerack" (**decision 5's line, naming Z, the player who bailed**), "No players are eligible for Permanent Asset Tokens", "No 2-Point Tokens are awarded for matching Techniques", the card's line, the climb's line. W's console: `flipPlayedAssets`, `nextDraw`, `nextDraw`, `drawAssets` (**state 11's self-transition, class to class**). Z was not asked to draw.
- **Table A, A4: Energy Drink (U6's fourth action).** `actConfirmEnergyDrink.html?…&table=1013314&…` (no arguments); W's Water and Psych 4/1 → 5/2; the log "IndianaScones0 uses Energy Drink and gains 1 Water and 1 Psych"; then W's title bar "You must draw a total of 3 Asset cards from the deck and The Spread [Confirm] 0/3" (**the trait's action ran in class 10**). After W's draw: "IndianaScones0 is the new starting player", Round 4, W holds the starting player token; W's console `nextDraw` → `nextRound` → `climbOrRest` (**one transition**). **R-2 still behaves as fixed on the ported code:** Z drew nothing, W drew 3, and round 4 began. The consoles show the same-state pair after Energy Drink (the observation above).
- **Table B (1013514; Z IndianaScones0, W IndianaScones1): F13.** Z climbed in rounds 1, 2 and 3; W rested in round 1 (`resting` in the Rerack) and climbed in round 2; `debug_endGameSoon(Z)` at the start of round 3; the final-round banner after Z's third climb; the end-of-game screen in both tabs ("End of game:" with the winner's name, the scorecard). The consoles go `… flipPlayedAssets`, `preGameEnd`, `gameEnd`. **Both replays reached `gameEnd`** (W's seat and Z's). Their only warnings are the known display-only `[FA missing element]` kinds: Z's seat `notif_confirmCharacter` (no `.character_placeholder`; no `#asset_board_2369492`, board created) and `notif_confirmYourRequirements` (no `.selected_pitch`) three times, for Z's three climbs; W's seat the same two at the start and one `notif_confirmYourRequirements`, for W's climb. No `[FA animation fallback]`, no console error. The Rope totals at the end were "5 and 7, respectively" (Jonathan's words), the known divergence after `debug_endGameSoon`. **F13 passes on P2.2's code**, through classes 10, 11, 12 and 33 in both replays.
- **Consoles (both tables):** only the framework's lines. No `[FA …]` warning outside the replays, no raw `${…}`.
- **Deviations:** in A2, Z needed `debug_giveAssets(1, 15)` and W used The Overstoker's Psych substitution to climb X, and again in A3 (the list said never to); the climbs and the R-2 route are otherwise as listed. B3's "end-of-game screen" step was unclear to Jonathan; he described it.
- **Jonathan's notes for future lists** (message 5 made them `PROCEDURES.md` rules): routine debug calls are reported only when they fail or surprise; no mention of errors means none; title bars during animations in one tab at a time. And two roadmap items: UX-9 (`UX_CHANGES.md`) and the "Giving Asset/s to" title (`TODO.md`).

**Not played, and why**
- **Left out of list v1** (stop A showed them on commit 1's code, and commit 2 changes only the bail line): the launch, F5 in classes 10 and 33, the zombie, card 57 and the undo, Bomber Anchor, Rerack and Simul Climb.
- **Not shown by P2.2:** the Jesus Piece path into `drawAssets` (`:2872`); `zombiePassClimb` (a zombie in a climbing card's draw); a zombie in `resting`; the 12 other states that allow the any-time actions (still array states, P2.3–P2.5); the States doc's "any state" fallback (P2.7); existing tables (D12).
- **Can't happen:** F5 inside classes 11 and 12 (GAME states).
- **Still UNVERIFIED from earlier steps:** F3, F2, the steal's entry for an empty `tucked_card_type`, that an empty list arrives as an absent key, what triggers the same-state re-entry (D5, U18). P2.2 doesn't reach them.

**The rules check** (decision 10; the four states' own entry, exit and args, against `RULES.md` p. 5 (Rack Up), p. 6 (the round), p. 11 (Rerack Phase) and p. 15 (Free Soloist, `:552`, and Phil, `:564`, against `argResting`'s `'2'` and `'8'`)). Three items, recorded in `RULES_CHECK.md`'s new section "Draws, rests and the First Player Marker", each ACCEPTED (Jonathan's answers, message 6): **R-16** resting with Water or Psych at the maximum (rules silent: the rest's other Assets come from The Portaledge); **R-17** undoing a Climbing Card during its Spread draw (implementation-only feature); **R-18** a player who leaves after character selection (implementation-only feature: nothing gained in `drawAssets` and `resting`; the First Player Marker can go to a zombie [inferred]). Matching, so not items: the Rack Up counts by seat (5, 5, 6, 7, 8), climbers' 3 cards from The Spread and/or the deck, the 1-card draw after a retreat, a die that can't be paid or an unfulfillable Climbing Card (pp. 7–8), resters' 5 Assets (6 for characters `'2'` and `'8'`, `argResting` `:5573`), and the First Player Marker passing to the round's last player (`stNextRound` `:6413–6415`). **R-2's dated note:** the ported code still behaves as fixed (table 1013314). Both lists follow the rules (p. 5, Rack Up 5, 5, 6 with the zombie's draw passing; p. 11; p. 13, no final Rerack; R-1, the bail; card 57 b, card 44 a and card 32 b as printed): no rules finding for the lists.

**Findings**
- **The "Giving Asset/s to" title with no opponent name** (message 5; `TODO.md`, "Client bugs"; table 1013514, B1; owning slice P5.1, a `fix:` commit). Not caused by P2.2 [inferred]: the client sets the text.
- **UX-7, UX-8, UX-9** (`UX_CHANGES.md`; decided by Jonathan, scheduled P8): "Asset card/s" in the draw title; the Spread-only title for card 57 b; "Moving Climber" during a bail.
- **R-16 to R-18** (ACCEPTED; above).
- **Seven list rules** in `PROCEDURES.md`, "Playtest lists" (messages 3 and 5).
- No other finding.

**What session 2 does**
1. After this docs commit is pushed, make the two code commits on top of the HEAD it finds. The working tree of this desktop holds the change; if it still does, stage each diff in the index only (`git apply --cached --check`, then `git apply --cached`: commit 1 from `p2-2-classes.diff`, which adds the six new files to the index, commit 2 from `p2-2-names.diff`), check each staged diff with `cmp` against the diff it came from (`git diff --cached --output=…`), commit with `p2-2-msg-1.txt` and `p2-2-msg-2.txt`, and check the HEAD blobs (after commit 1: `Game.php` `59e7c5e`, `states.inc.php` `c28c87a`, the six new files as in the table; after commit 2: `Game.php` `a5cec55`) and that the working tree then equals HEAD with nothing untracked under `modules/`. The working tree is never touched. If it does not hold the change, apply the diffs to the index the same way, then bring exactly those eight paths in the working tree to HEAD. Never touch `dbmodel.sql` or the stash.
2. Closing docs: the status of P2.2 in `MIGRATION_PLAN.md` (the commit hashes), a "done" entry in `progress.md`, Jonathan's answers to R-16 to R-18 if given, `TODO.md` only for new findings.
3. Then the next step of the plan: P2.3 (`climbOrRest`, `nextClimb`, `riskSummitBeta`, `crimperClimbingCards`, with the traits), or whichever Jonathan names.

**The playtest list.** Version **v1** (`D:\Documents\BGA Studio\p2-2-playtest-v1.md`, 161 lines, 8,849 bytes, LF, SHA-256 `2fae8925289d7d9673a1c29839c72f21c21d7030f9093ff2f666bf3dae7f927e`), approved as written (message 4). It follows message 3's four rules and adds Energy Drink (message 3):

~~~~markdown
# P2.2 playtest list v1 (stop B: the final code)

## Before you start

- Two tables, each fresh, created after the deploy: **table A** (the bail in the Rerack, and Energy Drink), then **table B** (the replay check). Write down both table numbers.
- Save each tab's console from the start of each table, as .log files, before closing any tab.
- In each tab, open DevTools before the table starts and **keep DevTools open in every tab for the whole table**.
  - In each tab's Console settings, tick "Keep log".
  - In each tab's Network tab, tick "Preserve log".
- **Before pasting any console command, select the game frame in the Console's context dropdown (not "top"), in that tab.**
- Write down every debug call you make and any refused debug call. After a successful debug call, press F5 in the other tab before acting in it.
- If an error banner appears ("Unexpected error", "This game action is impossible right now", "not authorized", or any other), stop and copy its full text.
- On both tables, report any console error, any `[FA …]` warning, and any raw `${...}` in the log or in a title bar.
- Use a Summit Beta token only in the step that says so. Never use a Permanent Asset token or a Water or Psych substitution to pay for a Pitch. If anyone is asked to decide on Permanent Asset tokens, they press Confirm with no token selected.
- Known problem, not caused by this step. Don't report it: after a Portaledge or deck draw, a card can show twice on screen and stay in `#deck_draw_1`.
- **The state lines:** at every state change, each tab's console prints a line `Entering state: <name>`. Where a step asks for them, copy those lines, in order, from that tab's console.

---

## G1. Deploy

- Upload this file:

  | File | Size | Editor lines |
  |---|---|---|
  | `modules/php/Game.php` | 361,496 bytes | 6,662 |

- These seven are already on Studio from the smoke. Don't upload them again; check that Studio still shows these sizes:

  | File | Size | Editor lines |
  |---|---|---|
  | `states.inc.php` | 13,031 bytes | 267 |
  | `modules/php/States/DrawAssets.php` | 1,608 bytes | 50 |
  | `modules/php/States/NextDraw.php` | 923 bytes | 36 |
  | `modules/php/States/NextRound.php` | 829 bytes | 32 |
  | `modules/php/States/Resting.php` | 1,500 bytes | 50 |
  | `modules/php/States/Traits/AnyTimeSummitBetaActions.php` | 1,530 bytes | 42 |
  | `modules/php/States/Traits/UndoClimbingCardAction.php` | 498 bytes | 17 |

> **Report**
> - The sizes and editor lines Studio shows for the eight files.
> - Any red banner on the project page and on the table, with its full text (file, rule, line). If there is one, stop before S1.

---

## Table A (2 players, no spectator): the bail in the Rerack

W is the player asked to choose a character first. Z chooses second and is first in round 1. Write down who is who, and the table number.

- W plays The Overstoker (5). Z plays Rope Gun (1).
- Z goes first in rounds 1 and 3, W in rounds 2 and 4.

Save both consoles (W and Z) as .log files before closing any tab.

**The route**
- P1 is a Pitch at one end of the bottom row (it touches only two Pitches), P2 is its neighbour in the bottom row, and X is the second-row Pitch that touches both. None of them is The Trifecta: if The Trifecta is at one end, use the other end.
- Round 1: Z climbs P2, and W climbs P1.
- Round 2: W climbs X, and Z climbs P1.
- Round 3: Z is stuck on P1 and bails, and W climbs a Pitch next to X in the row above it.

**How every climb goes**
- `debug_giveAssets(player, "…")` the player every card the Pitch needs. Crack is 1–7, Slab 8–14, Face 15–21, Gear 22–37. Pick Pitches whose Water and Psych the player can pay.
- `debug_stackClimbingDeck("<card>")`, with the card the step names. Press F5 in the other tab.
- The player pays for the Pitch with cards and confirms the climb, then takes the option the step names on the Climbing Card and confirms.

### A1. Characters and Rack Up
- Create table A with 2 players and launch it.
- In W's tab, before anyone chooses: `debug_setAvailableCharacters("5,1")`. Press F5 in Z's tab.
- W picks The Overstoker and confirms. Z picks Rope Gun and confirms.
- Z takes 5 cards, in any mix of The Spread and the deck, and confirms.
- W takes 5 cards, in any mix, and confirms.

> **Report**
> - Table A's number, and the debug call's result.
> - Any error, in either tab.

### A2. Rounds 1 and 2
- Round 1: Z climbs P2 with `debug_stackClimbingDeck("44")`, option a (all players gain 1 Psych). Then W climbs P1 the same way, card 44, option a.
- Rerack: each player takes 3 cards, in any mix.
- Round 2: W climbs X with card 44, option a. Then Z climbs P1 the same way, card 44, option a.
- Rerack: each player takes 3 cards, in any mix.

> **Report**
> - The Pitches P1, P2 and X (their names), and the debug calls' results.
> - Any error, in either tab.

### A3. Round 3: Z bails, W climbs
- Z presses Bail and confirms.
  - Write down Z's Water and Psych afterwards, and the log line.
- W climbs a Pitch next to X in the row above it, with `debug_stackClimbingDeck("32")`, **option b** (lose 1 Psych and gain 1 Crack Card). The Follow Phase then runs on its own: write down the title bars in W's and Z's tabs until someone is asked to act, and who it is.
  - Write down W's Water and Psych.
  - Write down the new log lines in W's tab, from W's climb on.
  - In W's console, copy the `Entering state:` lines from the last line `Entering state: flipPlayedAssets` on.

> **Report**
> - The items written down and copied above.
> - Whether Z was asked to draw anything.

### A4. Round 3's Rerack: W's Energy Drink and draw
- In W's tab: `debug_giveSummitBeta(4, W)`. Press F5 in Z's tab.
- W selects the Energy Drink token and presses Confirm.
  - Write down W's Water and Psych, any message, and the title bar in W's tab.
  - In W's Network tab, copy the full address of the request that contains `actConfirmEnergyDrink`, or "no such request".
- W takes 3 cards, in any mix of The Spread and the deck, and confirms. Write down the title bars in W's and Z's tabs until someone is asked to act, and who it is.
  - Write down the new log lines in W's tab, the round the screen shows, and who holds the First Player token.
  - In W's console, copy the `Entering state:` lines from this Confirm on.
- Express stop table A.

> **Report**
> - The debug call's result.
> - The items written down and copied above.

---

## Table B (2 players, no spectator): the replay check

**Use no debug call on this table except `debug_endGameSoon` in B3, and make no call that could be refused.** The other debug functions change the game without a notification, and a replay can't follow them. If a player lacks the Assets for a Pitch, that player rests.

W is the player asked to choose a character first. Z chooses second and is first in round 1. Write down who is who, and the table number.

Save both consoles (W and Z) as .log files before closing any tab, and both replay consoles at the end.

### B1. Setup and round 1
- Create table B with 2 players, after G1's deploy, and launch it.
- W picks any character offered and confirms. Z picks any other character offered and confirms.
- Rack Up: Z takes 5 cards, then W takes 5, each in any mix of The Spread and the deck.
- Round 1: Z climbs a Pitch in the bottom row, not The Trifecta, and resolves the Climbing Card with any option. W rests.
- Rerack: W is asked to choose 5 resources; W takes any 5. Z takes 3 cards.

> **Report**
> - Table B's number.
> - Any error, in either tab.

### B2. Round 2
- W climbs a Pitch in the bottom row that Z isn't on, or rests.
- Z climbs a Pitch next to Z's first that no one is on. Z now has 2 climbed Pitches.
- Rerack as asked.

> **Report**
> - Any error, in either tab.

### B3. Round 3: the end
- In `climbOrRest`, at the start of round 3: `debug_endGameSoon(Z)`. Press F5 in W's tab.
- Z climbs a Pitch next to one of Z's Pitches that no one is on. If Z can't climb, Z rests and climbs in the next round where Z can. W climbs or rests.
  - Write down whether the banner "This is the final round!" appears.
- The Climb Phase and the Follow Phase end, with no Rerack, and the game ends. Write down the end-of-game screen in each tab.

> **Report**
> - The debug call's result.
> - The items written down above, and any error.

### B4. The replays
- Open the finished game's replay from W's seat. Select the game frame in the replay's Console. Let it run to the end.
  - Write down where it stops, if before the end.
- Do the same from Z's seat.
  - Write down where it stops, if before the end.
- Save both replay consoles.

> **Report**
> - For each replay: whether it reached the end, any console error, and each `[FA …]` warning (`[FA animation fallback]` and `[FA missing element]`) with its text.
> - The Rope totals in the player panels at the end of each replay.
~~~~

**Jonathan's messages to this session, quoted in full** (only his; none of this session's reports). Message 1 is the session prompt.

**Message 1: the session 1 prompt** (2026-12-02; the grant is its §1, his decisions its §3)

> Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio\.
>
> # P2.2, session 1 of 2: drawAssets (10), nextDraw (11), nextRound (12) and resting (33) as State classes, with the first two traits
>
> ## 1. The grant
>
> You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. The phase is "migration" (`misc/docs/PROCEDURES.md`): code changes are made only as steps of `misc/docs/MIGRATION_PLAN.md`, one step per session.
>
> This session runs **P2.2** (`MIGRATION_PLAN.md`, "Phase P2: server State classes", line 788 at `c9d4e5e`; P2.2's row at line 808). P2.1 made the first two State classes (states 2 and 3); P2.2 converts four more and introduces the first traits. It shows the arc P2.1 couldn't, array → class for an ordinary state (U4), and checks U6's trait part. This is session 1 of 2. It **may change code** in these files only, and only as §3 describes:
> - `modules/php/States/DrawAssets.php`, `NextDraw.php`, `NextRound.php`, `Resting.php` (new)
> - `modules/php/States/Traits/AnyTimeSummitBetaActions.php`, `UndoClimbingCardAction.php` (new)
> - `states.inc.php` (entries 10, 11, 12 and 33 removed, nothing else)
> - `modules/php/Game.php` (decisions 4 and 5 only)
>
> `modules/php/States/CharacterSelection.php`, `NextCharacterSelect.php`, `firstascent.js`, `modules/utils.js`, `modules/php/UtilTrait.php`, `material.inc.php`, `_ide_helper.php`, `bga-framework.d.ts`, `firstascent.view.php`, `firstascent_firstascent.tpl` and `dbmodel.sql` are read only. If the reading finds a reason to change another file, stop and ask.
>
> Docs this session may edit:
> - `misc/docs/progress.md`: a new entry at the top (§10).
> - `misc/docs/MIGRATION_PLAN.md`, only where §10 lists.
> - `misc/docs/RULES_CHECK.md`: one new section for the four states, and one dated note under R-2 (decision 10). Nothing else in the file.
> - `misc/docs/TODO.md`: new findings only, each in an existing entry if one fits. Nothing else in the file.
>
> Files outside the repo go in `D:\Documents\BGA Studio\`, with names starting `p2-2-`. Put scripts and the scratch clone in `D:\Documents\BGA Studio\p2-2-harness\`. You may read and copy from `p2-1-harness\`, `p2-1-s2\`, `p1-10-harness\` and `p1-9b-harness\` in that folder; don't change anything in them.
>
> **Git:**
> - No code is committed in this session. At the end, the whole change (both commits' worth) is in the working tree, uncommitted, with nothing staged. The new files stay untracked (no `git add`, no `git add -N`). Build every diff in the scratch clone, so the diffs include the new files. Session 2 makes the code commits after my Studio playtest.
> - The only commit is the `docs:` commit of §10, staged by explicit path, made and pushed on my approval of the docs.
> - `git stash list` shows `stash@{0}: On main: superseded by handoff` (old P1.8 files). Leave it alone.
>
> No deploy and no Studio file operation (I do both), and nothing on the BGA Production site. No installs without my confirmation (PHP 8.4 CLI is available; node is not). Anything outside this grant needs my explicit go-ahead.
>
> **Model and effort:** this session runs on Opus 5.5 at High effort. Record both in the entry.
>
> **Working rules:**
> - The working copy is CRLF and the index LF (`core.autocrlf` is on). `dbmodel.sql` is LF in the working copy: never check it out, restore it or reset it.
> - Edit existing files by script with exact-match checks (each old text must occur exactly once), keeping each file's line endings. The docs don't all share one ending (`RULES_CHECK.md` is LF; `progress.md`, `MIGRATION_PLAN.md` and `TODO.md` were CRLF in P2.1): check each before editing. Write the new PHP files with CRLF in the working copy and one final newline; their diffs are LF.
> - `git diff`: put `--output=<file>` before any `--`, and never use a `>` redirect for a diff.
> - Cite line numbers with the version they are at. Lines in this prompt are at HEAD `c9d4e5e`. Check every line and range I give against the file. Record each one that's wrong in the entry, in a list titled "Where the readings and the code differ".
> - Count calls with PHP's tokenizer (`token_get_all`), not `grep -c`. A method call counts when the name follows `->`, `?->` or `::` and is followed by `(` (`p2-1-s2\methcount.php` does this).
> - Tag what you haven't seen as UNVERIFIED and what you reasoned as [inferred]. In the docs, anything read from the code rather than observed on Studio stays [inferred].
> - After every PHP edit, run `php -l` on the changed and new PHP files and `php misc/tests/technique_matching.php modules/php/Game.php`.
> - The new files use `declare(strict_types=1);`, as P2.1's classes do. Check that every call they make passes the types its callee declares under strict types.
> - Describe files from measurements, not memory: every size, stat and ending you write in the docs comes from a command run on the file (P2.1 session 2's docs review caught a stat total given as a per-file figure, and a file ending described wrongly).
>
> ## 2. Read first
>
> - `misc/docs/progress.md`: P2.1's two entries, "2026-12-02 … in progress, session 1" (its prompt, message 1, is the model for this one; its outcome tables, static checks and stops are the pattern) and "2026-12-02 … done".
> - The two P2.1 classes, `modules/php/States/CharacterSelection.php` and `NextCharacterSelect.php`: the shape to follow.
> - `misc/docs/MIGRATION_PLAN.md`:
>   - §1.1 (`states.inc.php` vs State classes, lines 122–145), including its [unverified] list;
>   - §1.7's table, the U4, U5 and U6 rows (lines 250–252);
>   - §2.1 (rules for every step, line 270) and §2.2 (S-smoke, line 288);
>   - "Phase P2" (lines 788–819): the shared shape, the steps table, "Repros", the P2.1 status;
>   - §3.1, the `States\*` and `States\Traits\*` rows (lines 1120–1122);
>   - §5 (server port and rules checking, line 1389);
>   - §8.1's F13 row (line 1725).
> - `misc/docs/PROCEDURES.md`: "Playtest lists" (line 25) and "Commits" (line 75). `misc/docs/BGA_PITFALLS.md`: "Studio file hygiene" and "Replays".
> - `misc/docs/RULES.md`: p. 5 (Set Up, the Rack Up draws), p. 6 (the round overview), p. 11 (Rerack Phase, lines 379–399) and the two "Gain 6 Assets when resting" characters (lines 552, 564). `misc/docs/RULES_CHECK.md`: its layout and R-2 (line 27).
> - The framework docs:
>   - `misc/docs/bga/current/game-files/State classes_ State directory - Board Game Arena.md`, all 643 lines, especially: `getArgs` (:270–333), `onEnteringState` and its return values (:335–399), `act*` and the fallback to `Game.php` (:401–420), `zombie` (:459–483), "Creating subfolders in the States folder" (:491–493), "Migrating…" (:621–643);
>   - `misc/docs/bga/current/game-files/Main game logic_ Game.php - Board Game Arena.md`, "Actions (autowired)" (about line 781) and "Undo moves" (:1689–1715: `undoSavepoint` stores the situation after the transaction; `undoRestorePoint`; the doc's example transitions after the restore);
>   - `misc/docs/bga/current/studio/Tools and tips of BGA Studio - Board Game Arena.md`, "Zombify a player" (:63–65).
> - `_ide_helper.php`: `namespace Bga\GameFramework\States` (`PossibleAction` :93, `GameState` :96–151), `StateType` (:154), and in `GamestateMachine`: `jumpToState` (:872), `nextState` (:933), `state()` (deprecated), `getCurrentMainState` (:1161), `runStateClassZombie` (:1187), `undoRestorePoint` (:2101), `undoSavepoint` (:2109).
> - `bga-framework.d.ts`, `performAction` and its `params`.
>
> ## 3. My decisions for P2.2
>
> 1. **Scope and shape.** Four State classes in `modules/php/States/`, namespace `Bga\Games\FirstAscent\States`, in P2.1's shape (extending `Bga\GameFramework\States\GameState`, constructor `(protected Game $game)`): `DrawAssets` (10, `StateType::ACTIVE_PLAYER`), `NextDraw` (11, `StateType::GAME`), `NextRound` (12, `StateType::GAME`), `Resting` (33, `StateType::ACTIVE_PLAYER`). Each passes, from today's array entry:
>    - the same `id` and `type`;
>    - `name:` the legacy name (`'drawAssets'`, `'nextDraw'`, `'nextRound'`, `'resting'`), because the client and the debug functions switch on it;
>    - `description` and, for 10 and 33, `descriptionMyTurn`, as the same strings, character for character: state 12's description is `clienttranslate('Passing Starting Player token')`, state 11's is `''`;
>    - `transitions` with the same names and the same numeric ids, in the same order (no `::class` values), state 11's self-transition `'nextDraw' => 11` included;
>    - `updateGameProgression: true` for 11 and 12 only.
>    
>    Entries 10, 11, 12 and 33 are removed from `states.inc.php`, each with the blank line after it. Every other state stays byte-identical. **Stop rules** (report before writing code):
>    - the reading finds anything that names states 10, 11, 12 or 33 in a way this shape would break (a `jumpToState`, a state-type or name check, a `possibleactions` read);
>    - the reading finds that the framework treats every class or file under `modules/php/States/`, subfolders included, as a state class, so that a trait there could break the launch (the docs, the stub, P2.1's record). The plan puts the traits in `modules/php/States/Traits/`; if that looks unsafe, I decide the location.
> 2. **Delegation: the `Game` bodies keep their transitions.**
>    - `DrawAssets::getArgs(): array` returns `$this->game->argDrawAssets()` (`Game.php:5268`); `Resting::getArgs(): array` returns `$this->game->argResting()` (`:5570`). This is the first `getArgs` delegation: confirm from the docs and the stub that a no-argument `getArgs(): array` is valid and that its return reaches the client as today's args (the `${x_cards}` and `${rest_num}` in the descriptions).
>    - `NextDraw::onEnteringState(): void` calls `$this->game->stNextDraw()` (`:5693`); `NextRound::onEnteringState(): void` calls `$this->game->stNextRound()` (`:6409`). Both return nothing.
>    - `Resting` declares its own `#[PossibleAction] actConfirmPortaledge(#[IntArrayParam] array $portaledge_to_draw): void`, delegating to `Game::actConfirmPortaledge` (`:4064`). State 24 gets its own copy in P2.4.
>    - Every delegating `act*` method copies its `Game` method's parameters exactly (names, types, defaults, attributes, the magic `int $activePlayerId` where the `Game` method has it), passes them through in order, and returns nothing. The `Game` methods keep their names, signatures, attributes and `nextState(...)` calls (the States doc says to remove `nextState` only when a method returns a redirection).
> 3. **The two traits**, in `modules/php/States/Traits/`, namespace `Bga\Games\FirstAscent\States\Traits` (States doc :491–493), each method `#[PossibleAction]` and delegating to `$this->game` as in decision 2:
>    - `AnyTimeSummitBetaActions`: exactly `actConfirmAssets` (`:962`; the draw itself in state 10, Simul Climb elsewhere), `actConfirmRerack` (`:4812`), `actConfirmEnergyDrink` (`:4876`), `actConfirmBomberAnchor` (`:4897`). No Bomber Anchor sub-actions: since P1.9b it is one action that calls the private bodies `confirmAssetsForDiscard` and `confirmPortaledge` (`:4917–4922`), and the client sends only `actConfirmBomberAnchor` (`firstascent.js:5763`). The plan's §3.1 row still mentions sub-actions; §10 corrects it.
>    - `UndoClimbingCardAction`: `actUndoClimbingCard` (`:4760`).
>    - `DrawAssets` uses both traits; `Resting` uses `AnyTimeSummitBetaActions`. Each class's set of `#[PossibleAction]` methods, its own and its traits', equals its state's `possibleactions` today (10: `actConfirmAssets`, `actConfirmRerack`, `actConfirmEnergyDrink`, `actConfirmBomberAnchor`, `actUndoClimbingCard`; 33: `actConfirmPortaledge`, `actConfirmRerack`, `actConfirmEnergyDrink`, `actConfirmAssets`, `actConfirmBomberAnchor`).
>    - The other 12 states that allow these actions stay array states with their `possibleactions` untouched.
>    - **If U6's trait part fails at stop A** (a trait's action isn't offered to the client, or is refused as not possible in a class state), stop and report. Don't switch to one-line methods in each class on your own: the answer sets the shape for P2.3–P2.5, and I decide.
> 4. **The zombie port.**
>    - `DrawAssets::zombie(int $playerId): string` calls `$this->game->addZombiePlayer($playerId)` first, then ports `zombieTurn`'s `drawAssets` case (`Game.php:6574–6580`): it returns `'zombiePassClimb'` if `$this->game->getGlobalVariable('climbing_card_info', true)` is truthy, else `'zombiePassDraw'`.
>    - `Resting::zombie(int $playerId): string` calls `addZombiePlayer` first and returns `'zombiePass'` (today's `default` branch for `resting`).
>    - Remove the `case 'drawAssets':` block from `zombieTurn` (`:6574–6580`, with the blank line `:6581`). The `default` branch stays for the array states.
>    - Report the port as a residual diff (`MIGRATION_PLAN.md` §2.1, "Verbatim moves").
> 5. **The name line.** In `stNextDraw`'s bail branch, `'player_name' => $this->getActivePlayerName(),` (`Game.php:5726`) becomes `'player_name' => $this->getPlayerNameById(intval($player_id)),`. `$player_id` is set by `$this->activeNextPlayer()` at `:5695`. Check by script, as P2.1 did, that nothing on the path between `:5695` and `:5726` changes the active player. The value stays the same: the player who bailed is the active player [inferred; confirm]. So no finding is expected. `stPreGameEnd`'s call (`:6523`) stays for P2.6.
> 6. **Two code commits**, in this order:
>    1. `struct:` the four State classes, the two traits, entries 10, 11, 12 and 33 removed from `states.inc.php`, and the `drawAssets` case moved out of `zombieTurn` (decisions 1–4).
>    2. `struct:` decision 5's name line.
>    
>    No `fix:` commit.
> 7. **Reading `state()` right after a transition: no code change.** `stNextDraw` calls `$this->nextRound()` (`UtilTrait.php:251`; `nextState('climbOrRest')` `:260` or `('nextRound')` `:263`) in several `draw_step` cases, then reads `$this->gamestate->state()` (`Game.php:5768`, `:5842`) and, if it is still `'nextDraw'`, calls `nextState('nextDraw')` (`:5772`) or `('drawAssets')` (`:5847`). It relies on `nextState` taking effect at once inside the `st` function. P2.1 never had this pattern. Inside a class's `onEnteringState`, the transition might be deferred, and then the second `nextState` would run too [inferred; UNVERIFIED]. The port rule forbids a logic change, so give the first round end an outcome-table row at stop A (§6). On a double transition or an error there, stop: I decide.
> 8. **Stop A** runs on commit 1's state. For each probe, before the list goes out, write a table of every outcome you can foresee and, for each, which readings it rules out and what follows. A probe whose outcomes can't tell its readings apart must be redesigned, not sent. Every step that pastes into the console gets an outcome row for "`gameui is not defined`": switch the Console's context to the game frame and paste again. This slip has happened three times.
> 9. **Testing:**
>    - the static checks with a mutation test (§7), stop A (§6) and stop B (§9);
>    - no harness of the P1.6–P1.9 kind: no action's input values change; confirm it;
>    - **F13 is played at stop B** (P2.2 is one of its planned repeats). Also confirm from the diff that no notification, and no notification argument's value, changes;
>    - no existing-table check (D12). A fresh table everywhere.
> 10. **The rules check** (`MIGRATION_PLAN.md` §5, D11), records only, no logic change. Write one new `RULES_CHECK.md` section for `drawAssets`, `nextDraw`, `nextRound` and `resting`: the states' own entry, exit and args, against `RULES.md` p. 5 (the Rack Up draws), p. 6 (the round), p. 11 (the Rerack Phase: who draws how many, resting's 5 Assets, passing the First Player Marker) and the two characters who gain 6 when resting (lines 552 and 564, against `argResting`'s characters `'2'` and `'8'`).
>     - Record only deviations and silent areas, each with the next free `R-n` (R-16 onward), status OPEN. Don't settle any of them; put each question for me in your report.
>     - R-2 (the Rerack after a bail) is FIXED in `bb780d7`. After stop B's repro, add a dated note under R-2 saying whether the ported code still behaves as fixed.
>
> ## 4. Facts gathered by the design discussion (recheck them)
>
> These were read at `c9d4e5e` (code as at `71b0422`), not run. Check each one, and say in the entry where you agree and where you don't.
>
> - **`states.inc.php`** (loaded: 27 states, 86 `possibleactions` entries):
>   - state 10 at `:27–36`: `activeplayer`; args `argDrawAssets`; `possibleactions` `actConfirmAssets`, `actConfirmRerack`, `actConfirmEnergyDrink`, `actConfirmBomberAnchor`, `actUndoClimbingCard`; transitions `nextDraw` → 11, `nextClimb` → 25, `zombiePassDraw` → 11, `zombiePassClimb` → 25;
>   - state 11 at `:38–45`: `game`; description `""`; action `stNextDraw`; `updateGameProgression` true; transitions `drawAssets` → 10, `resting` → 33, `climbOrRest` → 20, `nextRound` → 12, `nextDraw` → 11;
>   - state 12 at `:47–54`: `game`; description `clienttranslate('Passing Starting Player token')`; action `stNextRound`; `updateGameProgression` true; transitions `climbOrRest` → 20;
>   - state 33 at `:199–207`: `activeplayer`; args `argResting`; `possibleactions` `actConfirmPortaledge`, `actConfirmRerack`, `actConfirmEnergyDrink`, `actConfirmAssets`, `actConfirmBomberAnchor`; transitions `nextDraw` → 11, `zombiePass` → 11;
>   - so the lines removed are `:27–55` and `:199–208`, 39 lines in all [inferred].
> - **Transitions into the four states from array states:** 21 `climbingCard` → 10, 22 `discardAssets` → 10, 44 `flipPlayedAssets` → 11. Out of them into array states: 10 → 25, 11 → 20, 12 → 20.
> - **`Game.php`:**
>   - `actConfirmAssets` `:962` (magic `int $activePlayerId`; `nextState('nextClimb')` `:1162`, `('nextDraw')` `:1167`, nothing for Simul Climb `:1164–1166`);
>   - `actConfirmPortaledge` `:4064` → private `confirmPortaledge` `:4073`, which reads the deprecated `state()` at `:4171` (the log verb) and calls `nextState('nextDraw')` when `state()['name'] === 'resting'` (`:4257`);
>   - `actUndoClimbingCard` `:4760`: `undoRestorePoint()` and a notification, no transition. The only savepoints are in `confirmRequirements` (`:1806`, `:1821`; state 20's action). The framework stores a savepoint after the action's transaction, so undo in class state 10 restores into the array state entered after that action (21, 27 or 60) [inferred; UNVERIFIED];
>   - `actConfirmRerack` `:4812`, `actConfirmEnergyDrink` `:4876`, `actConfirmBomberAnchor` `:4897`: none transitions;
>   - `argDrawAssets` `:5268`, `argResting` `:5570`, `stNextDraw` `:5693` (`activeNextPlayer` `:5695`; `nextState('drawAssets')` `:5711`, `('resting')` `:5722`; the bail log `:5724–5727` with `getActivePlayerName` `:5726`; `state()` `:5768`, `:5842`), `stNextRound` `:6409` (`changeActivePlayer`, `nextState('climbOrRest')`). The arg and state functions have no visibility keyword, so they are public;
>   - the two paths from array states into `drawAssets`: `:2872` in `actConfirmClimbingCardChoice` (`:2138`; card 57 "Missed the Belay", choice b, with Jesus Piece) and `:3604` in `confirmAssetsForDiscard` (`:3017`; card 57 choice b, `spread_draw`);
>   - `zombieTurn` `:6567`; the `drawAssets` case `:6574–6580`;
>   - tokenizer counts: `getActivePlayerName` 2 (`:5726`, `:6523`), `getPlayerNameById` 67, `nextState` 117, `getActivePlayerId` 32, `checkAction` 0.
> - **The 14 states that allow the four Summit Beta actions:** 10, 20, 21, 22, 23, 24, 27, 28, 29, 30, 31, 33, 50, 60. `actUndoClimbingCard`: 10, 21, 22, 23, 24, 27–31. `actConfirmPortaledge`: 24 and 33.
> - **`UtilTrait.php`:** `nextRound` `:251`; `debug_setSharedObjectives` checks for `drawAssets` (`:1076`). Debug functions that may help the lists: `debug_stackClimbingDeck` (`:983`), `debug_stackSummitBeta` (`:1009`), `debug_giveSummitBeta` (`:1036`), `debug_endGameSoon` (`:1137`), `debug_giveAssets` (`:1211`), `debug_forceDie` (`:1270`).
> - **The client** (read only): `'drawAssets'` cases `firstascent.js:1867`, `:2444`, `:2586`; `'resting'` at `:1211` (through `gamedatas.current_state`), `:1989`, `:2498`, `:2680`, `:4602`, `:4745`, and `modules/utils.js:3226`, `:4140`. The sends: `actConfirmAssets` `:3246` and `:5558` (Simul Climb), `actConfirmPortaledge` `:4756`, `actUndoClimbingCard` `:5175`, `actConfirmRerack` `:5372`, `actConfirmEnergyDrink` `:5425`, `actConfirmBomberAnchor` `:5763`.
> - **What P2.1 showed** (its "done" entry): `nextState` names inside delegated bodies work in class states; a transition name returned by `zombie()` works; the deprecated `state()` returns the legacy name in a class state (F5 in state 2); possible actions reach the client from `#[PossibleAction]`; `modules/php/States/` is bundled. Not shown: array → class for an ordinary state; `getArgs`; traits; undo; `state()` read right after a `nextState`.
> - **Blobs at HEAD** (LF), and the working copy:
>
>   | File | Blob | Working copy bytes | Newlines |
>   |---|---|---|---|
>   | `modules/php/Game.php` | `36c9033cfc8714a2d77bd1372d043779e3bbc6b7` | 361,825 (CRLF) | 6,669 (no final newline) |
>   | `modules/php/UtilTrait.php` | `881d21a56b04444f26d0b6a342f6826c39c051f7` | 79,738 (CRLF) | 1,594 (no final newline) |
>   | `states.inc.php` | `f0ed5736609910f2d3160e189c4013fe8cb139e4` | 15,005 (CRLF) | 306 |
>   | `modules/php/States/CharacterSelection.php` | `7fe5a753407f5ba62731173fca0d461e38f1c7df` | 1,669 (CRLF) | 46 |
>   | `modules/php/States/NextCharacterSelect.php` | `176ab5cd3a9ccbbaf4aa1db3710d489e3b404c67` | 850 (CRLF) | 33 |
>   | `firstascent.js` | `31265c752a3f55fcd6d93495ed5efffcca58f2ef` | 738,939 (CRLF) | 13,481 (no final newline) |
>   | `misc/docs/RULES_CHECK.md` | `efea7333e24d57d30abe85b86a57db554c18a452` | 15,632 (LF) | 162 |
>
> - **Expected after commit 2** [inferred; recount]: in `Game.php`, `getActivePlayerName` 1 (`stPreGameEnd`), `getPlayerNameById` 68, `nextState` 115 (the removed case's two calls), `getActivePlayerId` 32, `checkAction` 0. The new files call no `nextState`, `getActivePlayerName`, `jumpToState` or `changeActivePlayer`. `UtilTrait.php`, `firstascent.js` and P2.1's two classes are unchanged. `states.inc.php` loads with 23 states and 76 `possibleactions` entries, 267 newlines, and is otherwise identical. If a count differs, explain why before going on.
> - **Still UNVERIFIED from earlier steps:** F3, F2, the steal's entry for an empty `tucked_card_type`, that an empty list arrives as an absent key, what triggers the same-state re-entry (D5, U18), and U6's "any state" fallback (P2.7). P2.2 doesn't reach them.
>
> ## 5. Start check, the reading, and the change
>
> ### 5.1 Start check (read-only)
>
> - `git fetch origin`. HEAD should be `c9d4e5e0023e7989823525d78ea09e8e3288c0b7` (`docs: P2.1 done (two code commits, closing docs)`), with parent `71b04229370b2aa05fe0fe0772df4bb39539a940`, level with `origin/main`. Nothing is staged, and the working tree is clean (`git status --short` empty, nothing untracked under `modules/`).
> - The working-tree blobs (`git hash-object`) and sizes of §4's table.
> - `dbmodel.sql`: LF, 2,130 bytes.
> - Tools: PHP version, `core.autocrlf`, and which `p1-*-harness\`, `p2-1-harness\` and `p2-1-s2\` folders exist in the work folder.
> - If anything differs, stop and report. Otherwise go on to §5.2 without waiting.
>
> ### 5.2 The reading (before any code; decision 1's stop rules)
>
> Read the docs and code, and record the results in the entry with line numbers:
> - **Every reference to states 10, 11, 12 and 33** in the code (ids, names, transitions, `jumpToState`, `debug_goToState`, `state()` and `getCurrentMainState()` reads), and what each needs from the classes.
> - **The class shape:** each constructor argument against §2's docs and the stub; anything the docs require that §3 doesn't say; and how the framework finds State classes (whether a trait under `States/Traits/` is safe: decision 1's second stop rule).
> - **Decisions 2 and 3:** how the framework autowires a `#[PossibleAction]` method declared in a trait (U6; the docs and the stub, UNVERIFIED until stop A), the magic `$activePlayerId` for `actConfirmAssets`, and that each client argument reaches its `Game` method as the same value it does today. And `getArgs`.
> - **Decision 4:** every path into `zombieTurn`'s `drawAssets` case today, and what the framework calls for a class state (`runStateClassZombie`).
> - **Decision 5:** the path check of the name line.
> - **Decision 7:** every place in `stNextDraw` that transitions and then reads `state()`, and which round-end path a smoke table reaches first.
> - **The undo:** what `undoRestorePoint()` restores when called in class state 10 (the docs, the stub; UNVERIFIED until stop A).
> - **Decision 8:** for each probe, the outcome table.
>
> **Stop and report**, before writing code, if a stop rule of decision 1 fires, or a fact in §4 is wrong in a way that changes the change. Otherwise go on.
>
> ### 5.3 The change
>
> 1. Write commit 1's state, and keep a snapshot of it in `p2-2-harness\state1\`. Then stop A (§6).
> 2. After my stop A review, write commit 2's state.
> 3. Keep everything else byte-identical to HEAD.
>
> ## 6. Stop A (U4, U5, U6's trait part, the undo, decision 7)
>
> After commit 1's change:
> - Write `p2-2-smoke.diff` (from the scratch clone, so it includes the new files) and a smoke list, `p2-2-smoke-v1.md`, following `PROCEDURES.md`'s "Playtest lists".
> - **G1:** the files to deploy (`states.inc.php`, `modules/php/Game.php`, and the four new classes and the new folder `modules/php/States/Traits/` with its two files), each with its size and editor lines, then the banner line, verbatim. No Studio cleanup (nothing is deleted).
> - **Fresh tables only, as few as you can; more than one is fine.** What they must show, each with its outcome table:
>   1. **Launch (U4; decision 1's trait location):** the table launches, character selection reaches `drawAssets` (class 3 → class 10), and the Rack Up draws run (11 ↔ 10 by `nextState` names inside delegated bodies). If the table doesn't launch, the report asks for the address it lands on, the page's text and the "BGA request&SQL logs" lines for the table, and the list stops there.
>   2. **F5** inside `drawAssets` and inside `resting`, in the active player's tab and in another tab: the title bar, its `${x_cards}` / `${rest_num}` value, and the buttons look the same.
>   3. **A rest:** a player rests, so the Rerack goes 11 → 33 → 11; the rest's resources are taken through `actConfirmPortaledge` (`confirmPortaledge`'s `state()` reads, `:4171` and `:4257`; the log says "rests, gaining").
>   4. **The round end (decision 7):** 44 → 11 (array → class, the end of the Follow Phase) and 11 → 12 → 20 (the new starting player, then `climbOrRest`). The report asks for what shows a single transition: the title bars, the log lines, the Starting Player token's holder, and the round number. Your table says what a double transition would look like.
>   5. **Card 57, choice b (U4):** with `debug_stackClimbingDeck`, a player draws "Missed the Belay" and chooses b, so `discardAssets` (22) → `drawAssets` (10) → `nextClimb` (25). Array → class and class → array for ordinary states.
>   6. **The undo (UNVERIFIED):** `actUndoClimbingCard` from `drawAssets` during a climbing card's draw. The report asks for the state reached after it (title bar, buttons) and whether the climbing card can be played again.
>   7. **U6's trait part:** each of the four trait actions once, in `drawAssets` or `resting` (Rerack, Energy Drink, Bomber Anchor, Simul Climb), set up with `debug_giveSummitBeta`. Your table separates "offered and ran", "not offered" (the client hides it) and "refused" (a "not possible now" error).
>   8. **The zombie (U5):** one player quits for real during their `drawAssets` turn (Tools doc :63–65, friendly mode). Their turn passes on its own, once. The report asks for what shows that `DrawAssets::zombie()` ran rather than `zombieTurn`; tell me exactly where to read it.
> - Report §5.1, §5.2's results (with the outcome tables), the change so far and the smoke list, then wait. I'll review, run the list, and send my results and the consoles. On any outcome outside your tables, or an error, stop and report; I decide.
>
> ## 7. The static checks
>
> At each commit state (stages 1 and 2), by script (`p2-1-harness\p2-1-checks.php` is the model):
> - **The file set:** after stage 1, exactly `states.inc.php`, `modules/php/Game.php` and the six new files differ from HEAD; after stage 2, the same eight. P2.1's two classes are unchanged.
> - **`states.inc.php`**, loaded in PHP and compared with HEAD's, state by state: exactly states 10, 11, 12 and 33 are gone; every other key, value and order is unchanged. Textually, the file equals HEAD with those four blocks (and the blank line after each) removed.
> - **The classes against the removed entries:** id, type, name, descriptions, transitions (compared with `===`, so order and int targets count), `updateGameProgression`, `initialPrivate` null, every target an existing state; `getArgs` only for 10 and 33, delegating to exactly the entry's `args` function; `onEnteringState` only for 11 and 12, calling exactly the entry's `action` and returning nothing; the `#[PossibleAction]` set of each class, its traits' included, equal to the entry's `possibleactions`; `zombie()` only for 10 and 33.
> - **The traits:** each method's parameters (names, types, defaults, attributes) identical to its `Game` method's, and each delegating with the arguments in order. Check the behaviour under strict types with fakes, as P2.1 did.
> - **`Game.php`** equals HEAD with exactly decision 4's edit (stage 1) and decision 5's line (stage 2), shown as a residual diff.
> - **The mutation test:** mutants that each change one class argument (a transition target, a transition name, the order, a description character, the name, the type, the id, `updateGameProgression`), drop a `#[PossibleAction]` (in a class and in a trait), drop a trait's `use`, swap a delegated argument pair, drop a parameter attribute or default, make `getArgs` call the wrong `arg` function, make a zombie return the wrong transition or skip `addZombiePlayer`, leave the case in `zombieTurn`, leave a state in `states.inc.php`, or apply decision 5's line at stage 1. Every mutant must fail a check; report killed/total.
> - **The counts** of §4's "Expected after commit 2".
>
> ## 8. Diffs and messages
>
> After stage 2, in the scratch clone (from HEAD `c9d4e5e`): `p2-2-classes.diff` (commit 1), `p2-2-names.diff` (commit 2), `p2-2-all.diff`, each with its SHA-256, lines and bytes, and `p2-2-msg-1.txt`, `p2-2-msg-2.txt`. Check that the two diffs apply in order to HEAD and give the working tree's blobs (the new files included).
>
> ## 9. Stop B (the playtest list)
>
> Write `p2-2-playtest-v1.md` for the final code, following "Playtest lists". The plan's playtest for P2 is: walk through every converted state, including F5 inside each, and zombify a player in one converted active state. Keep only what can show a difference stop A didn't already show on commit 1's code, and add:
> - **The R-2 repro, on the final code:** 2 players; the first in Rerack order bails and the second climbed. The bailed player draws nothing, with the log line "… bailed out and does not gain any Assets during Rerack", which is decision 5's line. The report asks for the name in that line (it must be the bailed player's). The second player draws 3, then the next round's Climb Phase starts. This also runs state 11's self-transition.
> - **F13** (`MIGRATION_PLAN.md` §8.1, line 1725): a new table created after the deploy, a game with a rest, played to the end (`debug_endGameSoon` may shorten it), then the replay from each seat to the end, with no new console error and no `[FA animation fallback]` warning other than the expected ones. Follow `BGA_PITFALLS.md` "Replays": no refused debug call on that table, the game's frame for console queries, and the known divergence after `debug_endGameSoon`.
>
> Report the list and wait for my results.
>
> ## 10. The docs and the `docs:` commit
>
> After my stop B results:
> - **`progress.md`:** a new entry at the top, "YYYY-MM-DD (P2.2, drawAssets, nextDraw, nextRound and resting as State classes: in progress, session 1)", in the shape of P2.1's session 1 entry:
>   - the state at the end of the session (HEAD, the working tree, blobs and sizes, the expected Studio sizes);
>   - the grant and decisions (pointing to message 1), the reading, and "Where the readings and the code differ";
>   - the outcome tables and stop A's results, the static checks, the diffs and messages;
>   - the playtest results with deviations, the rules check, findings, and what session 2 does.
>   
>   **Quote my messages to this session in full, and only mine** (none of your reports). Message 1 is this prompt.
> - **`MIGRATION_PLAN.md`:**
>   - a "P2.2 status" line under "Phase P2", after P2.1's (in progress, session 1, with what stop A and stop B showed);
>   - the U4, U5 and U6 rows of §1.7's table, and §1.1's [unverified] list, with dated notes of what P2.2 showed and what it couldn't;
>   - §3.1's `States\Traits\AnyTimeSummitBetaActions` row: replace "plus the sub-actions Bomber Anchor still needs" with a dated note that Bomber Anchor is one action since P1.9b;
>   - the steps table's P2.2 row: a dated note that P2.2 also introduces `UndoClimbingCardAction`, because `drawAssets` allows `actUndoClimbingCard`.
>   
>   No other plan edits.
> - **`RULES_CHECK.md`** (decision 10) and **`TODO.md`** (new findings only).
> - Show me the docs diff and wait. On my approval, commit the docs by explicit path and push, only if all of these hold:
>   - the commit touches exactly the expected docs files, and its diff equals the reviewed diff (SHA-256);
>   - its parent is `c9d4e5e`;
>   - `git status --short` shows only the code change of §5.3: `states.inc.php` and `modules/php/Game.php` modified, and the four new classes and `modules/php/States/Traits/` untracked;
>   - `origin/main` hasn't moved since the start check.
>
> Finally, make sure `misc/docs/progress.md` holds this session's entry as described above, so the next session can pick up from it.

**Message 2: stop A review** (2026-12-02)

> Smoke list v1 is approved as written, with the traits in modules/php/States/Traits/. The design discussion replayed p2-2-smoke.diff (56cfa7dc…aee9) on c9d4e5e: G1's sizes and editor lines, the state and call counts, and the classes against the removed entries all match your report. I'll deploy and run the list, then send my results and the consoles.

**Message 3: stop A results, two UX items, four list rules, and on to stop B** (2026-12-02)

> Stop A results: my results text and the three consoles are in D:\Documents\BGA Studio\p2-2-smoke-v1-results\ (IndianaScones2 is W, IndianaScones1 is X, IndianaScones0 is Z; table 1019904). Read them against your outcome tables.
>
> The design discussion's reading: every step is the expected row. U4: 44 → 11, 22 → 10 → 25, 11 → 33 → 11, 11 → 12 → 20, and the undo from class 10 back to climbingCard (21), with the client's reload and the Gear back. U5: DrawAssets::zombie() passed X's turn in the Rack Up and again in the Rerack (Z's console), with no exception. Decision 7: one transition at the Rack Up's end and one at the round end. U6's trait part: the trait actions were offered in both class states (both console lines), and Bomber Anchor, Rerack, Simul Climb (simul_climb=true) and every draw ran through the trait in drawAssets. Energy Drink was not run: Z's Water and Psych were full. The Leaving/Entering pairs for the same state after each token (drawAssets three times, resting once in Z's console) are the pattern already recorded before autowiring (plan :764, D5, U18): record them as an observation, cause UNVERIFIED, not a P2.2 finding. If your own reading of the consoles disagrees with any of this, stop and report.
>
> Two additions to the grant, for this session's docs commit:
>
> 1. misc/docs/UX_CHANGES.md: two new entries, UX-7 and UX-8, in the register's entry format, source Jonathan, decided by Jonathan on 2026-12-02, status "decided; scheduled P8" (D10). Quote my words from the results:
>    - UX-7: "everywhere, this titlebar message should change to "You/Username must draw a total of X Asset card/s from the deck and The Spread". In other words, a front slash should be added before the s in "cards"."
>    - UX-8: "for this particular Climbing card effect, the titlebar message should read "You/Username must draw 1 Asset card from The Spread"" (card 57 "Missed the Belay", choice b, the Spread-only draw).
>    Find every title that says "Asset cards" for UX-7, and give the affected code for both ([inferred]: state 10's descriptions in modules/php/States/DrawAssets.php and argDrawAssets's spread_draw). Nothing is implemented now.
>
> 2. misc/docs/PROCEDURES.md, "Playtest lists": add these four rules, in my words where you can:
>    - "Afterwards" in a step means after the game has settled: the title bar of the following state, not during animations. If a list wants a title bar during animations, it says so explicitly.
>    - After a player quits, the other players see a banner with [Continue] and [Quit Game]; I press [Continue], again after each refresh. Lists don't need to say so.
>    - Sub-steps are laid out in the exact order I do them, so that each item is what I do or record at that moment. Never ask me to record something after a later action has replaced it (as S7 did for the three tokens' title bars); repeat a sub-sub-step under several sub-steps instead.
>    - "Until someone is asked to act": put that in the same sub-step as the action that starts it, not in a sub-sub-step under it.
>
> Now go on: write commit 2's name line, run the stage 2 static checks, and write the diffs and messages (§7, §8). Then stop B (§9), following the four new rules. Add to it: Energy Drink once, in drawAssets or resting, by a player whose Water or Psych is below the cap, with its request address. G1 for stop B is modules/php/Game.php only (the other seven files are on Studio from stop A); F13's table is created after that deploy. Report and wait for my results.

**Message 4: stop B review** (2026-12-02)

> Playtest list v1 is approved as written. The design discussion replayed p2-2-classes.diff then p2-2-names.diff on c9d4e5e: they stage exactly p2-2-all.diff (1d7cb9c6…b1c9), and the final Game.php is a5cec55, 361,496 bytes, 6,662 editor lines, with the tokenizer counts you report. Both commit messages read as accurate; their formal approval comes with session 2's prompt. I'll deploy Game.php and run tables A and B, then send my results and the consoles.

**Message 5: stop B results, R-2's note, UX-9, a `TODO.md` entry, three list rules, and the docs** (2026-12-02)

> Stop B results: my results text and the six consoles (tables A and B, and the two replays) are in D:\Documents\BGA Studio\p2-2-playtest-v1-results\. Table A is 1013314 (IndianaScones0 is W, IndianaScones1 is Z); table B is 1013514 (IndianaScones0 is Z, IndianaScones1 is W). Read them against your stop B outcome tables.
>
> The design discussion's reading: every result is the expected row. R-2: the bail line names Z (IndianaScones1), the player who bailed; Z was never asked to draw; W drew 3; round 4 began with W as starting player. W's console shows nextDraw → nextDraw → drawAssets (state 11's self-transition). Energy Drink ran through the trait in drawAssets (its request address is in my results; W 4/1 → 5/2, with its log line); the drawAssets → drawAssets pair after it is the observation already recorded. The round end was one nextDraw → nextRound → climbOrRest. F13: both replays reached gameEnd; their [FA missing element] warnings are the known display-only kinds (character placeholder, board created, confirmYourRequirements), the same counts per seat as earlier F13 runs; the Rope totals are the known debug_endGameSoon divergence. If your own reading disagrees with any of this, stop and report.
>
> Add to the dated note under R-2: the ported code still behaves as fixed (table 1013314).
>
> Three more additions for the §10 docs, under the grant my stop A message gave:
>
> 1. misc/docs/UX_CHANGES.md: UX-9, in the same format as UX-7 and UX-8 (source and decision: Jonathan, 2026-12-02; status "decided; scheduled P8"). My words: "When bailing, there should be a titlebar message that shows while the meeple is animating that says "Moving Climber"." Give the affected code [inferred].
>
> 2. misc/docs/TODO.md, "Client bugs": when Z resolved the climbing card "Sucker holds", option b, the title bar during the animation giving the chosen cards to the opponent read "Giving Asset/s to" with no opponent name (table 1013514, B1). The text is set at firstascent.js:9503, :9765 and :10054 (at c9d4e5e); the name span is placed in $('gameaction_status').parentElement, beside the title rather than in it [inferred]. Owning slice: P5.1 (the status bar's titles with an owner), as a fix: commit (D10's exception for visible TODO.md bugs).
>
> 3. misc/docs/PROCEDURES.md, "Playtest lists": three more rules, with the four from stop A:
>    - Routine debug calls are reported only if they fail or give an unexpected result; a list asks for a debug call's result only when it has a specific reason.
>    - I mention errors and warnings only when there are some: no mention means none. A report block needn't ask "any error".
>    - I can't record title bars during animations in two tabs at once. Ask for one tab's title bars per action.
>
> Then write the §10 docs, show me the docs diff and wait.

**Message 6: docs review, one correction and the rules answers** (2026-12-02)

> Docs review. Record this message in the progress.md entry, quoted in full, as "Message 6: docs review, one correction and the rules answers", after message 5, as the entry's last part.
>
> The design discussion checked the docs: p2-2-docs.diff (9b04a40c…40ea0) applies to c9d4e5e as reported (6 files, +712 −8); messages 2 to 5 as quoted are byte-identical to what was sent, and message 1 differs only in whitespace on its indented blank lines, as in the original; R-16's rules quotes match RULES.md. One correction, and my answers to R-16 to R-18.
>
> 1. F5 in classes 11 and 12. They are GAME states, so F5 inside them can't happen; it is not a gap (P2.1's status says the same of state 3). By exact match:
>    - MIGRATION_PLAN.md, the U4 row's P2.2 note: replace "**Not shown:** F5 inside a class GAME state (11, 12)" with "F5 inside classes 11 and 12 can't happen: they are GAME states".
>    - progress.md, "Not played, and why": remove "F5 inside classes 11 and 12 (GAME states); " from the "Not shown by P2.2" bullet, and add after that bullet: "- **Can't happen:** F5 inside classes 11 and 12 (GAME states)."
>
> 2. The rules items: my answer is "Your view is correct in all three points for the rules items." The design discussion's views, which I accepted:
>    - R-16: when a rester's Water or Psych is at the maximum, the rest of the 5 Assets come as Portaledge cards, as the code does: the only reading that keeps the track's maximum.
>    - R-17: "Undo Climbing Card" during card 57 b's Spread draw is accepted, for consistency with the nine other states that offer it.
>    - R-18: a player who leaves after character selection gains nothing in drawAssets and resting, the other seats' Rack Up counts stay by seat, and the First Player Marker can pass to a zombie, whose turn then passes: accepted under R-14's "minimal disruption".
>    In RULES_CHECK.md, give each of the three Status ACCEPTED and an Answer line (Jonathan, 2026-12-02, with my words quoted and the view he accepted), as R-11 to R-15 do, and change the section's opening sentence "Status of each item below: OPEN, put to Jonathan in P2.2's report." to say they were answered on 2026-12-02. In progress.md and the plan's P2.2 status line, change R-16 to R-18 from OPEN to ACCEPTED (the rules check paragraph, Findings, the decision 10 row, and "Rules check: R-16 to R-18, OPEN").
>
> The commit message stays as it is (p2-2-docs-msg.txt, 11 lines, 687 bytes).
>
> Then write p2-2-docs-v2.diff (don't overwrite the first) and check it against p2-2-docs.diff: the only differences may be edits 1 and 2, this message's quote, and the index lines and hunk headers they change.
>
> If the check holds, this is my approval: commit with p2-2-docs-msg.txt and push under §10's conditions, with p2-2-docs-v2.diff as the reviewed diff. If it fails, stop and report instead.

## 2026-12-02 (P2.1, characterSelection and nextCharacterSelect as State classes: done)

P2.1, session 2 of 2: **the two code commits are made, and P2.1 is done.** Session 1 (the "in progress" entry below) left its change in this desktop's working tree, uncommitted and unstaged, with the two new State classes untracked. This session edited no code: it applied the two reviewed diffs to the index one at a time, checked each staged diff with `cmp` against the diff it came from, and committed each with its approved message. The working tree was never touched; after commit 2 it equals HEAD. **There is no playtest in this session:** the final code was played on Studio in session 1 (stop A, the smoke on commit 1's build, table 1016873; stop B, list v1, tables 1015993 and 1018993, as expected), and Studio's workspace already holds the final four files (list v1's G1); the smoke and the playtest are in session 1's entry and are not repeated here. Nothing was deployed by this session, nothing is on Production. When this entry was written `origin/main` was still at `7ef65ae`; the push of the three commits follows the `docs:` commit that holds this entry, after Jonathan's docs review, under the checks of the prompt's §5. **Machine:** desktop, as session 1. **Model and effort:** Sonnet 5.5, High (as Jonathan's prompt states).

**Line numbers in this entry** are cited at the final code commit `71b0422` unless a version is given. Sizes are CRLF bytes (the working copy); "editor lines" are what WinSCP shows: the newline count, plus 1 for the files without a final newline (`Game.php`).

**State at the end of the session**
- **HEAD (code):** `71b04229370b2aa05fe0fe0772df4bb39539a940` (commit 2, 2026-12-02 10:43:50 -0600), parent `9badf6559edb75a7d40e59eaf5acade020975413` (commit 1, 10:43:43 -0600), then `7ef65ae28ac78d4d60e6324ad3d51998c10eddce` (session 1's `docs:` commit), then `711ba8f`. The `docs:` commit that holds this entry goes on top of `71b0422`.
- **Working tree and index:** `git status --short` is empty, nothing is staged, and nothing is untracked under `modules/`. The four code files at HEAD (and in the working tree, which was never touched):

  | File | Blob | CRLF bytes | Newlines | Editor lines |
  |---|---|---|---|---|
  | `modules/php/Game.php` | `36c9033cfc8714a2d77bd1372d043779e3bbc6b7` | 361,825 | 6,669 | 6,670 |
  | `states.inc.php` | `f0ed5736609910f2d3160e189c4013fe8cb139e4` | 15,005 | 306 | 306 |
  | `modules/php/States/CharacterSelection.php` (new) | `7fe5a753407f5ba62731173fca0d461e38f1c7df` | 1,669 | 46 | 46 |
  | `modules/php/States/NextCharacterSelect.php` (new) | `176ab5cd3a9ccbbaf4aa1db3710d489e3b404c67` | 850 | 33 | 33 |

  These are the sizes Jonathan read on Studio in session 1. `firstascent.js`, `modules/utils.js`, `modules/php/UtilTrait.php`, `material.inc.php`, `firstascent.view.php` and `firstascent_firstascent.tpl` are unchanged (blobs as in the start check below). `dbmodel.sql` is LF (0 CR bytes), 2,130 bytes, never touched.
- **The stash** is as it was found: `stash@{0}: On main: superseded by handoff` (the only entry). Not touched.
- **Files outside the repo** (`D:\Documents\BGA Studio\`): `p2-1-staged-1.diff` (167 lines, 6,499 bytes) and `p2-1-staged-2.diff` (13 lines, 777 bytes), the staged diffs of the two commits (each identical to its reviewed diff); `p2-1-s2\p2-1-all-check.diff` (176 lines, 7,135 bytes, identical to `p2-1-all.diff`), `p2-1-s2\methcount.php` (P1.10's tokenizer counter, copied), `p2-1-s2\lines.php` (the same token walk, printing the line and enclosing function of each call), `p2-1-s2\states-load.php` (loads `states.inc.php` with a stub `clienttranslate`), `p2-1-s2\eol.php` (CR, LF and CRLF counts), `p2-1-s2\c1-msg.txt` and `c2-msg.txt` (the commits' messages as read back from the objects), `p2-1-s2\message-1.txt` (Jonathan's prompt, as quoted below), `p2-1-s2\entry-done.md` and the edit script `p2-1-s2\p2-1-docs-closing.php`; `p2-1-docs-closing.diff` and `p2-1-docs-closing-msg.txt`, the docs diff and message of this entry. Session 1's files (the reviewed diffs, messages, smoke and playtest lists and results, the harness) are as its entry lists them.
- **The laptop's working tree** still holds P1.9a session 1's change, uncommitted (see "Still open").

**Start check** (read-only; nothing differed)
- `git fetch origin` ran without error. HEAD was `7ef65ae28ac78d4d60e6324ad3d51998c10eddce` (`docs: P2.1 session 1 (two State classes in the working tree; U4 and U5 pass, the U6 probe refused; rules items R-11 to R-15)`), parent `711ba8feabc90c50f37f1bf3aa1ffd781f1993ef`, **level with `origin/main`** (`7ef65ae…`). Nothing staged. `git status --short` showed exactly ` M modules/php/Game.php`, ` M states.inc.php` and `?? modules/php/States/`, and nothing else; `--untracked-files=all` listed exactly `modules/php/States/CharacterSelection.php` and `modules/php/States/NextCharacterSelect.php`. `core.autocrlf` `true`.
- Working-tree blobs (`git hash-object`, no `-w`): `Game.php` `36c9033…`, `states.inc.php` `f0ed573…`, `CharacterSelection.php` `7fe5a75…`, `NextCharacterSelect.php` `176ab5c…`, as the prompt gave them. Unchanged from HEAD, with the prompt's hashes: `firstascent.js` `31265c752a3f55fcd6d93495ed5efffcca58f2ef`, `modules/utils.js` `8a0a442d06ef3208228a803a269d853ee3b52a87`, `modules/php/UtilTrait.php` `881d21a56b04444f26d0b6a342f6826c39c051f7`, `material.inc.php` `04ecf3aa18e876e2d20291666ab9eb9e65f60da7`, `firstascent.view.php` `4f9b6d67bce038582efcd1e2878b15ec332d217c`, `firstascent_firstascent.tpl` `9a837cf77cfad5e6361bc5740a5429370ddb918d`.
- `git stash list`: one entry, `stash@{0}: On main: superseded by handoff`. `dbmodel.sql`: LF (0 CR bytes), 2,130 bytes.
- The reviewed files in `D:\Documents\BGA Studio\` (SHA-256; lines are newline counts), all as the prompt gave them: `p2-1-classes.diff` `c49b95fa…` (167 lines, 6,499 bytes), **identical (`cmp`) to `p2-1-smoke.diff`**; `p2-1-names.diff` `88ac730a…` (13; 777); `p2-1-all.diff` `169812c5…` (176; 7,135); `p2-1-msg-1.txt` `8631494b…` (20; 1,104); `p2-1-msg-2.txt` `e29f81ca…` (13; 673). (Full hashes in session 1's entry, "The diffs and the commit messages".)
- Report: everything matched, so the session went on to the commits without waiting.

**The two code commits** (the method of P1.4 to P1.10: the code files change only through the index)

| # | Commit | Subject | Diff and message | Staged diff | `--stat` |
|---|---|---|---|---|---|
| 1 | `9badf6559edb75a7d40e59eaf5acade020975413` | `struct: characterSelection and nextCharacterSelect as State classes (P2.1)` | `p2-1-classes.diff`, `p2-1-msg-1.txt` | `p2-1-staged-1.diff`, 6,499 bytes, `cmp` **identical** | 4 files, 90 insertions, 32 deletions: `modules/php/Game.php` 11 insertions, 14 deletions, `modules/php/States/CharacterSelection.php` 46 insertions (created, mode 100644), `modules/php/States/NextCharacterSelect.php` 33 insertions (created, mode 100644), `states.inc.php` 18 deletions |
| 2 | `71b04229370b2aa05fe0fe0772df4bb39539a940` | `struct: read the active player's name by id in stNextCharacterSelect (P2.1)` | `p2-1-names.diff`, `p2-1-msg-2.txt` | `p2-1-staged-2.diff`, 777 bytes, `cmp` **identical** | 1 file, 1 insertion, 1 deletion (`modules/php/Game.php`) |

- For each: `git apply --cached --check` and `git apply --cached` both exited 0, with **no whitespace warning**; `git diff --cached --output=<staged diff file>`; `cmp` against the reviewed diff (exit 0); `git commit -F <message>`; the HEAD blobs and `git show --stat HEAD` checked; `git status --short` after each. After commit 1, exactly ` M modules/php/Game.php` (the working tree held commit 2's version; nothing untracked); after commit 2, nothing.
- HEAD blobs after commit 1: `Game.php` `4171cdd175bb07a1d468f204e229f9196779ed6c`, `states.inc.php` `f0ed5736…`, `CharacterSelection.php` `7fe5a753…`, `NextCharacterSelect.php` `176ab5cd…`. After commit 2: `Game.php` `36c9033cfc8714a2d77bd1372d043779e3bbc6b7`, the other three unchanged. `git ls-tree HEAD modules/php/States/` lists exactly the two files, mode `100644`. The six unchanged files of the start check match HEAD's blobs throughout. All as the prompt's table gave them.
- Each commit's message, read back with `git cat-file commit` (the text after the first blank line), is byte-identical to `p2-1-msg-1.txt` and `p2-1-msg-2.txt` (`cmp`, exit 0). **Both end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`**, as the approved files do (session 1's model); this session's model is Sonnet 5.5, and the `docs:` commit message carries that line.
- **The checks after commit 2** (the prompt's §3.2), all as expected:
  - `git status --short` empty; `git status --short --untracked-files=all` shows nothing under `modules/`; `dbmodel.sql` LF (0 CR bytes), 2,130 bytes.
  - CRLF bytes / newlines, each file pure CRLF (CR count equals LF count equals CRLF count: no lone LF, no lone CR): `Game.php` 361,825 / 6,669, no final newline; `states.inc.php` 15,005 / 306 (it ends with `);` and four CRLFs, as at HEAD); `CharacterSelection.php` 1,669 / 46, ending in exactly one CRLF; `NextCharacterSelect.php` 850 / 33, ending in exactly one CRLF. The sizes Jonathan read on Studio in session 1.
  - `php -l` (PHP 8.4.28): no syntax errors in `Game.php`, `UtilTrait.php`, `states.inc.php`, `CharacterSelection.php`, `NextCharacterSelect.php`. `php misc/tests/technique_matching.php modules/php/Game.php`: all checks passed.
  - `states.inc.php` loaded in PHP (with a stub `clienttranslate`): 27 states, 86 `possibleactions` entries in all, no state 2, no state 3, and state 1's transitions `{"":2}`.
  - Tokenizer counts (`p2-1-s2\methcount.php`, `token_get_all`, a method call counted when the name follows `->`, `?->` or `::` and is followed by `(`): `Game.php` `checkAction` 0, `getActivePlayerName` 2, `getPlayerNameById` 67, `getActivePlayerId` 32, `nextState` 117; `UtilTrait.php` 0 / 0 / 1 / 4 / 2. **The two `getActivePlayerName` calls left in `Game.php`** are at `Game.php:5726` (in `stNextDraw`) and `Game.php:6523` (in `stPreGameEnd`) at `71b0422` (`p2-1-s2\lines.php`). The two classes call no `nextState`, `getActivePlayerName`, `jumpToState` or `changeActivePlayer` (0 each). The text `case 'characterSelection'` occurs 0 times in `Game.php`.
  - `git diff --output=…\p2-1-s2\p2-1-all-check.diff 7ef65ae HEAD -- modules/php/Game.php modules/php/States/CharacterSelection.php modules/php/States/NextCharacterSelect.php states.inc.php`: `cmp` against `p2-1-all.diff`: **identical** (176 lines, 7,135 bytes).
  - The chain: `git rev-parse HEAD~1 HEAD~2` gave `9badf655…` (commit 1), then `7ef65ae2…`.
  - `git log --stat -2` showed exactly the two commits above with those stats.

**No playtest in this session.** The final code was played on Studio in session 1, and Studio's workspace already holds the four files (list v1's G1: `Game.php` 361,825 bytes and 6,670 lines, `states.inc.php` 15,005 bytes and 306 lines, the two classes 1,669 bytes and 46 lines, 850 bytes and 33 lines). The smoke (stop A, table 1016873, commit 1's build) and the playtest (stop B, list v1, tables 1015993 and 1018993, as expected) are in session 1's entry.

**"Done when"** (the plan's Phase P2: "the converted states behave exactly as before, F5 works inside each, and the zombie check passes"), each part with where session 1's entry shows it:
- **The converted states behave as before:** stop A (S1: the launch into class state 2 with the right title bars; S3: 2 → 3 → 2 by `nextState` names inside the delegated bodies; S5: class state 3 → array state 10, the draws and `climbOrRest`) and stop B (table B: `stNextCharacterSelect`'s last pass, with decision 4's changed line, through both `confirmSummitBeta` notifications to `drawAssets`). The code was read, not played, for the rest [inferred]: no rules logic, notification or action value changes (F13 confirmed from the diff).
- **F5 works inside each:** inside state 2, stop A S3 (after F5 in W's and X's tabs everything looked the same). State 3 is a GAME state, so F5 inside it can't happen.
- **The zombie check passes:** stop A S4 and S5 (U5's first row: X's `character` `'0'` and colour, in `zombies`, so `CharacterSelection::zombie()` ran, and the `'zombiePass'` it returned made the transition once).

**The rules check:** nothing in this session touched rules logic; session 1's check stands (R-11 to R-15, `RULES_CHECK.md`, "Character selection").

**`TODO.md`:** nothing new found this session, so it is not changed.

**Closed**
- **P2.1's scope:** the two State classes and the zombie port, by commit 1 (`9badf65`), and decision 4's name line, by commit 2 (`71b0422`).
- **U4 on every arc P2.1 can show:** state 1 → class 2 (array to class), 2 ↔ 3 (class to class), 3 → 10 (class to array), and a transition name returned by `zombie()`. Array → class for an ordinary state is left to P2.2.
- **U5:** `zombie()` is used during the mix, and the `zombieTurn` case it replaced is gone (stop A, S4 and S5).

**Still open**
- **Array → class for an ordinary state (U4):** P2.2.
- **U6's trait part:** P2.2. **U6's fallback part** (the States doc's "any state" fallback, `:417`, and what qualifies a `Game.php` method for it): UNVERIFIED, for P2.7. P2.1's probe shows only that `actRest` was refused in `characterSelection`.
- **R-13, Phil's two Summit Beta tokens:** P5.2 (d), in its own `fix:` commit.
- **Whether autowiring refuses undeclared arguments** (F3): UNVERIFIED.
- **A `jesus_piece` that is present, through `?string`** (F2): UNVERIFIED.
- **What the steal's entry receives for an empty `tucked_card_type`:** UNVERIFIED.
- **That an empty list arrives as an absent key:** UNVERIFIED.
- **What triggers the same-state re-entry:** UNVERIFIED, for D5 (U18).
- **The three state-50 findings** (`TODO.md`, Server bugs) **and the Bomber Anchor log-order finding** (`TODO.md`, Client bugs), for P5.10.
- **In `TODO.md` with no step assigned:** the phantom card in `#deck_draw_1`; the missing log line naming the drawn climbing card; setup's `checkAction('drawAsset', true)` (`firstascent.js:1202`); the `closePopup` `TypeError` (a P5.1 candidate); P2.1's `player_name` finding (Phil's second private `confirmSummitBeta` notification carries the active player's name; nothing shows it).
- **The `notifwindow` page:** untested, UNVERIFIED.
- **How a Production build handles files deleted from the workspace:** not known, for P7.4.
- **The laptop's working tree** still holds P1.9a session 1's change, uncommitted. It must be discarded before the next pull there, since those commits supersede it.

**What's next:** P2.2, `drawAssets` (10), `nextDraw` (11), `nextRound` (12) and `resting` (33), plus the trait for the any-time Summit Beta actions (`MIGRATION_PLAN.md`, "Phase P2"). It is the first array → class transition for an ordinary state, and it checks U6's trait part, replays F13 and confirms R-2 in the ported code. Or whichever step Jonathan names.

**Jonathan's messages to this session, quoted in full** (his messages only; the start-check, commit and docs reports are mine and are not quoted). Message 1 is this session's prompt; message 2 is his docs review.

*Message 1 (this session's prompt):*

> Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio\.
>
> # P2.1, session 2 of 2: the two code commits and the closing docs
>
> ## 1. The grant
>
> You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. The phase is "migration" (`misc/docs/PROCEDURES.md`): code changes are made only as steps of `misc/docs/MIGRATION_PLAN.md`.
>
> This session closes **P2.1, "`characterSelection` (2) and `nextCharacterSelect` (3) as State classes"**, the first step of phase P2. Session 1 left the whole change in this desktop's working tree, uncommitted and unstaged, with the two new State classes untracked. Its record is the `progress.md` entry "2026-12-02 (P2.1, characterSelection and nextCharacterSelect as State classes: in progress, session 1)". Read that entry first, especially "What session 2 does", "The diffs and the commit messages", the stops and "Findings". Also read the plan's "P2.1 status" paragraph (end of "Phase P2") and §1.7's U4, U5 and U6 rows.
>
> Studio already holds the final code: I deployed the four files for stop B (list v1's G1) and played them there (tables 1015993 and 1018993). So **there is no playtest in this session**, and nothing is deployed.
>
> **This session edits no code.** It makes the two code commits from the two diffs I reviewed and writes the closing docs. The code files change only in the index, through `git apply --cached` (§3). The working tree is never touched.
>
> Docs this session may edit (§4):
> - `misc/docs/progress.md`: a new "done" entry at the top. Session 1's entry stays as it is.
> - `misc/docs/MIGRATION_PLAN.md`: the "P2.1 status" paragraph only.
> - `CLAUDE.md`: the three edits listed in §4. Nothing else.
> - `misc/docs/TODO.md`: only if this session finds something new. Otherwise don't touch it.
>
> Files outside the repo go in `D:\Documents\BGA Studio\`, with names starting `p2-1-`. Scripts and scratch files go in `D:\Documents\BGA Studio\p2-1-s2\`.
>
> **Git:**
> - The two code commits are made by the method in §3, as soon as the start check passes.
> - The `docs:` commit is made on my "commit docs", staged by explicit path. The push of all three commits follows it in the same step, under the checks in §5.
> - Never `git add` a code file, never `git commit -a`, never `git rm`, never `git checkout` or `git restore` any path, and don't touch the stash (no `pop`, `apply` or `drop`).
>
> No deploy, and nothing on the BGA Production site. No installs without my confirmation. Anything outside this grant needs my explicit go-ahead.
>
> **Model and effort:** Sonnet 5.5, High.
>
> **Working rules:**
> - The working copy is CRLF and the index LF (`core.autocrlf` is true). `dbmodel.sql` is LF in the working copy: never check it out, restore it, reset it or switch branches.
> - Edit docs by script with exact-match checks (each old text must occur exactly once), keeping each file's line endings. The docs don't all share one line ending (`RULES_CHECK.md`, for one, is LF). Before editing a file, check its endings and report them; don't assume.
> - `git diff`: put `--output=<file>` before any `--`, and never use a `>` redirect for a diff.
> - Cite line numbers with the version they are at.
> - Tag what you haven't seen as UNVERIFIED and what you reasoned as [inferred]. Anything read from the code rather than observed on Studio stays [inferred] in the docs.
>
> ## 2. Start check (read-only)
>
> - `git fetch origin`. HEAD should be `7ef65ae28ac78d4d60e6324ad3d51998c10eddce` (`docs: P2.1 session 1 (two State classes in the working tree; U4 and U5 pass, the U6 probe refused; rules items R-11 to R-15)`), with parent `711ba8feabc90c50f37f1bf3aa1ffd781f1993ef`, level with `origin/main`. Report whether it is level.
> - Nothing staged. `git status --short` shows exactly these three lines and nothing else:
>   - ` M modules/php/Game.php`
>   - ` M states.inc.php`
>   - `?? modules/php/States/`
> - `git status --short --untracked-files=all` lists exactly `modules/php/States/CharacterSelection.php` and `modules/php/States/NextCharacterSelect.php` as untracked, and nothing else untracked.
> - Working-tree blobs (`git hash-object`, without `-w`) start with:
>   - `modules/php/Game.php` `36c9033`
>   - `states.inc.php` `f0ed573`
>   - `modules/php/States/CharacterSelection.php` `7fe5a75`
>   - `modules/php/States/NextCharacterSelect.php` `176ab5c`
> - Unchanged from HEAD: `firstascent.js` `31265c752a3f55fcd6d93495ed5efffcca58f2ef`, `modules/utils.js` `8a0a442d06ef3208228a803a269d853ee3b52a87`, `modules/php/UtilTrait.php` `881d21a56b04444f26d0b6a342f6826c39c051f7`, `material.inc.php` `04ecf3aa18e876e2d20291666ab9eb9e65f60da7`, `firstascent.view.php` `4f9b6d67bce038582efcd1e2878b15ec332d217c`, `firstascent_firstascent.tpl` `9a837cf77cfad5e6361bc5740a5429370ddb918d`.
> - `git stash list` has the entry "superseded by handoff". Report the list as it is.
> - `git config --get core.autocrlf` is `true`.
> - `dbmodel.sql` is LF in the working copy (no CR), 2,130 bytes.
> - The reviewed files in `D:\Documents\BGA Studio\` (SHA-256; lines are newline counts):
>   - `p2-1-classes.diff` `c49b95fa662af22ae75e7138a1a3b2fd1a4b9126970edcfe56d5c9e6a194eafd` (167 lines, 6,499 bytes). It is the same file as `p2-1-smoke.diff`; check that the two are identical.
>   - `p2-1-names.diff` `88ac730a648fd94eb1266f670f5fdab16a80f8bab5efc2421b0b642dfed63962` (13 lines, 777 bytes)
>   - `p2-1-all.diff` `169812c529ea37a2e4ef7516dadab2e7bd029afb626eda2eaaad7c53047ab061` (176 lines, 7,135 bytes)
>   - `p2-1-msg-1.txt` `8631494b1983ec38c3bbff88849ef24702efb7dcf0adedb12b6fecbae323ac3f` (20 lines, 1,104 bytes)
>   - `p2-1-msg-2.txt` `e29f81ca16744e37bfeff36ec9afa0af1b06c4b779efeb82d043fbfbd756e834` (13 lines, 673 bytes)
> - **The two commit messages are approved as written** (`p2-1-msg-1.txt` and `p2-1-msg-2.txt`). The design discussion reviewed both against the code. Message 2 says the finding is recorded in `TODO.md`; that has been true since `7ef65ae` ("Server bugs").
> - If anything differs, stop and report before doing anything else. **In particular, if the working tree no longer holds the change, stop: don't rebuild it, and don't bring any file to HEAD.** That overrides the fallback in session 1's "What session 2 does". If everything matches, report the check and go on to §3 without waiting.
>
> ## 3. The two code commits
>
> The change is already in the working tree, and the commits are built in the index only (the method of P1.4 to P1.10). The diffs were built against `711ba8f`. HEAD `7ef65ae` changed only five docs files (`misc/docs/progress.md`, `MIGRATION_PLAN.md`, `RULES_CHECK.md`, `TODO.md` and `PROCEDURES.md`), so they apply to it as they are. `p2-1-classes.diff` creates the two new files: applying it with `--cached` adds them to the index, and the untracked copies in the working tree are left as they are. For each diff in order, with its message:
>
> | # | Diff | Message | Staged diff file |
> |---|---|---|---|
> | 1 | `p2-1-classes.diff` | `p2-1-msg-1.txt` | `p2-1-staged-1.diff` |
> | 2 | `p2-1-names.diff` | `p2-1-msg-2.txt` | `p2-1-staged-2.diff` |
>
> For each one:
> 1. Run `git apply --cached --check "<diff>"`, then `git apply --cached "<diff>"`.
> 2. Run `git diff --cached --output="<staged diff file>"`, then `cmp` it against the reviewed diff. **They must be identical.** If they aren't, write a plain `diff` of the two files to `p2-1-s2\` and show it, then stop.
> 3. Run `git commit -F "<message>"`.
> 4. Check the HEAD tree against the table below, and `git show --stat HEAD` against the expected stat.
> 5. Check `git status --short`: nothing staged. After commit 1, exactly ` M modules/php/Game.php` (the working tree holds commit 2's version; `states.inc.php` and the two classes now equal HEAD, and nothing is untracked). After commit 2, nothing at all.
>
> If any step fails or any check differs, stop and report. Don't retry another way. If `git apply` prints a whitespace warning, that isn't a failure if `cmp` still passes: report the lines and commit the diff as reviewed.
>
> | After | `Game.php` | `states.inc.php` | `States/CharacterSelection.php` | `States/NextCharacterSelect.php` |
> |---|---|---|---|---|
> | commit 1 | `4171cdd` | `f0ed573` | `7fe5a75` | `176ab5c` |
> | commit 2 | `36c9033cfc8714a2d77bd1372d043779e3bbc6b7` | `f0ed573` | `7fe5a75` | `176ab5c` |
>
> Check the blobs with `git rev-parse HEAD:<path>` (the classes are under `modules/php/States/`); each must start with the prefix given. `git ls-tree HEAD modules/php/States/` lists exactly the two files, mode `100644`. The six unchanged files of §2 stay as they are throughout.
>
> The expected stats: commit 1, 4 files, 90 insertions, 32 deletions (report the per-file figures, and that the two classes are created); commit 2, 1 file, 1 insertion, 1 deletion (`modules/php/Game.php`). The subjects are the first lines of the two message files: `struct: characterSelection and nextCharacterSelect as State classes (P2.1)` and `struct: read the active player's name by id in stNextCharacterSelect (P2.1)`. Check each commit's message against its file with `git cat-file commit <sha>`, taking the text after the first blank line (`git show -s --format=%B` adds a newline).
>
> ### 3.2 Checks after commit 2
>
> - `git status --short` is empty, and `git status --short --untracked-files=all` shows nothing under `modules/`. `dbmodel.sql` is still LF, 2,130 bytes.
> - CRLF bytes and newlines in the working copy, each file pure CRLF (CR count equals newline count, no lone LF or CR). Session 1's Studio sizes are in brackets as editor lines:
>   - `modules/php/Game.php`: 361,825 / 6,669, no final newline (6,670 editor lines);
>   - `states.inc.php`: 15,005 / 306 (306);
>   - `modules/php/States/CharacterSelection.php`: 1,669 / 46, ending in exactly one CRLF (46);
>   - `modules/php/States/NextCharacterSelect.php`: 850 / 33, ending in exactly one CRLF (33).
> - `php -l` on `modules/php/Game.php`, `modules/php/UtilTrait.php`, `states.inc.php` and both classes. Then run `php misc/tests/technique_matching.php modules/php/Game.php`.
> - `states.inc.php` loaded in PHP (with a stub `clienttranslate`): 27 states, 86 `possibleactions` entries in all, no state 2 or 3, and state 1's transition `"" => 2` still there.
> - Tokenizer counts. Use `token_get_all`, and count a method call when the name follows `->`, `?->` or `::` and is followed by `(`. P1.10's `p1-10-s2\methcount.php` does this; you may reuse it.
>   - In `modules/php/Game.php`: `checkAction` 0, `getActivePlayerName` 2, `getPlayerNameById` 67, `getActivePlayerId` 32, `nextState` 117.
>   - In `modules/php/UtilTrait.php`, in the same order: 0 / 0 / 1 / 4 / 2.
>   - Give the lines of the two `getActivePlayerName` calls left in `Game.php`; they should be in `stNextDraw` and `stPreGameEnd`.
>   - The two classes call no `nextState`, `getActivePlayerName`, `jumpToState` or `changeActivePlayer`.
>   - The text `case 'characterSelection'` occurs nowhere in `Game.php`.
> - `git diff --output="D:\Documents\BGA Studio\p2-1-s2\p2-1-all-check.diff" 7ef65ae HEAD -- modules/php/Game.php modules/php/States/CharacterSelection.php modules/php/States/NextCharacterSelect.php states.inc.php`, then `cmp` against `p2-1-all.diff`: identical.
> - The chain: `git rev-parse HEAD~1 HEAD~2` gives commit 1, then `7ef65ae…`.
>
> Report the two commit hashes, `git log --stat -2` and these checks, then go on to §4 without waiting. Nothing is pushed until §5.
>
> ## 4. The closing docs
>
> **`misc/docs/progress.md`:** a new entry at the top, titled "2026-12-02 (P2.1, characterSelection and nextCharacterSelect as State classes: done)". If the session runs on a later day, use that day's date. Model it on P1.10's "done" entry (2026-12-01), without its probe parts. It holds:
> - the machine (desktop, as session 1), the model and effort (Sonnet 5.5, High, as this message states), and a line-numbers note: lines cited at the final code commit unless a version is given;
> - the start check, including the stash entry as found;
> - the two commits: each step of §3 and §3.2, with its counts, hashes and `cmp` results;
> - **No playtest:** the final code was played on Studio in session 1. Stop A was the smoke on commit 1's build (table 1016873); stop B was list v1 (tables 1015993 and 1018993, as expected). Studio's workspace already holds the final four files (list v1's G1). Point to session 1's entry for the smoke and the playtest; don't repeat them.
> - **"Done when"** (the plan's Phase P2: "the converted states behave exactly as before, F5 works inside each, and the zombie check passes"), each part with where it was shown in session 1's entry:
>   - behave as before: stop A (S1, S3, S5) and stop B (table B);
>   - F5: inside state 2, stop A S3. State 3 is a GAME state, so F5 inside it can't happen;
>   - the zombie check: stop A S4 and S5 (U5's first row).
> - **Closed:**
>   - P2.1's scope;
>   - U4 on every arc P2.1 can show (array → class for an ordinary state is left to P2.2);
>   - U5.
> - **Still open:**
>   - array → class for an ordinary state (U4): P2.2;
>   - U6's trait part: P2.2. U6's fallback part (the States doc's "any state" fallback, `:417`, and what qualifies a `Game.php` method for it): UNVERIFIED, for P2.7. P2.1's probe shows only that `actRest` was refused in `characterSelection`;
>   - R-13, Phil's two Summit Beta tokens: P5.2 (d), in its own `fix:` commit;
>   - whether autowiring refuses undeclared arguments (F3): UNVERIFIED;
>   - a `jesus_piece` that is present, through `?string` (F2): UNVERIFIED;
>   - what the steal's entry receives for an empty `tucked_card_type`: UNVERIFIED;
>   - that an empty list arrives as an absent key: UNVERIFIED;
>   - what triggers the same-state re-entry: UNVERIFIED, for D5 (U18);
>   - the three state-50 findings and the Bomber Anchor log-order finding: P5.10;
>   - in `TODO.md` with no step assigned:
>     - the phantom card in `#deck_draw_1`;
>     - the missing log line naming the drawn climbing card;
>     - setup's `checkAction('drawAsset', true)` (`firstascent.js:1202`);
>     - the `closePopup` `TypeError` (a P5.1 candidate);
>     - P2.1's `player_name` finding (Phil's second private `confirmSummitBeta` notification carries the active player's name; nothing shows it);
>   - the `notifwindow` page: untested, UNVERIFIED;
>   - how a Production build handles files deleted from the workspace: not known, for P7.4;
>   - the laptop's working tree still holds P1.9a session 1's change, uncommitted. It must be discarded before the next pull there.
> - **`TODO.md`:** whether this session found anything new; say so either way.
> - **What's next:** P2.2: `drawAssets` (10), `nextDraw` (11), `nextRound` (12) and `resting` (33), plus the trait for the any-time Summit Beta actions. It is the first array → class transition for an ordinary state, and it checks U6's trait part, replays F13 and confirms R-2 in the ported code. Or whichever step I name.
> - My messages to you in this session, quoted in full, this one included.
>
> **`misc/docs/MIGRATION_PLAN.md`, the "P2.1 status" paragraph** (end of "Phase P2"):
> - Replace its opening, from "in progress, session 1 (2026-12-02)." through "decision 4's name line in `stNextCharacterSelect`).", with this text, in the style of the "P1.10 status" line: "done (2026-12-02). Session 1's `docs:` commit `7ef65ae` (2026-12-02) left the change in the desktop's working tree, uncommitted and unstaged (the two State classes untracked; `states.inc.php` and `modules/php/Game.php` changed). Session 2 made the two code commits on the desktop from the reviewed diffs: `<hash 1>` (`struct:` `characterSelection and nextCharacterSelect as State classes (P2.1)`) and `<hash 2>` (`struct:` `read the active player's name by id in stNextCharacterSelect (P2.1)`). There is no `fix:` commit."
> - After the rules-check sentence, add a "Done when" sentence: the converted states behave as before (stops A and B), F5 works inside state 2 (stop A; state 3 is a GAME state, so F5 inside it can't happen), and the zombie check passes (stop A, U5). Add that U6's fallback part stays open for P2.7.
> - Change "Details: `progress.md`, the 2026-12-02 P2.1 entry." to "Details: `progress.md`, the two 2026-12-02 P2.1 entries."
> - Keep everything else in the paragraph as it is. Change nothing else in the plan.
>
> **`CLAUDE.md`:** three edits, by exact match. Keep the file's line endings, and report what they are.
> 1. In the "Now" line, replace "no class structure yet." with "no class structure yet, apart from the first State classes (P2.1)."
> 2. In the same line, replace "with states in `states.inc.php`," with "with states in `states.inc.php` except states 2 and 3, which are State classes in `modules/php/States/` (P2.1),".
> 3. In the file map, add a row right after the `modules/php/UtilTrait.php` row: "| `modules/php/States/` | State classes (namespace `Bga\Games\FirstAscent\States`), one file per state, each replacing an entry of `states.inc.php`: `CharacterSelection.php` (2) and `NextCharacterSelect.php` (3) since P2.1. |". Check the namespace against the two classes before writing it.
>
> **`misc/docs/TODO.md`:** only if this session finds something new.
>
> **Then:**
> 1. Write the raw docs diff, `p2-1-docs-closing.diff`, and show the files it touches, its counts and its SHA-256.
> 2. Write the `docs:` commit message as `p2-1-docs-closing-msg.txt`: `docs: P2.1 done (two code commits, closing docs)`. Add a short body if one is useful, and end it with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
> 3. Stop and wait for my docs review. Don't stage or commit the docs before it.
>
> ## 5. Commit docs, then push (on my "commit docs")
>
> My docs review will name the docs diff and message to use: the first versions, or `-v2` files if it asks for changes. Then:
> 1. Stage only the docs files the named diff touches, by explicit path: `misc/docs/progress.md`, `misc/docs/MIGRATION_PLAN.md` and `CLAUDE.md`, plus `misc/docs/TODO.md` only if it changed. Commit with the named message.
> 2. Before pushing, check:
>    - the `docs:` commit touches exactly those files, and its diff from its parent equals the named docs diff (SHA-256);
>    - the chain: the `docs:` commit's parent is commit 2, then commit 1, then `7ef65ae`;
>    - `git status --short` is empty;
>    - after `git fetch origin`, `origin/main` is still at `7ef65ae`.
> 3. If all four hold, push `main`. If any fails, don't push: report and wait.
> 4. Report the `docs:` commit's hash, its full message, `git log --oneline -4`, the push result and `git status --short`.
>
> Finally, as always: update `misc/docs/progress.md` as §4 says before the session ends.

*Message 2 (docs review):*

> Docs review. Record this message in the progress.md entry, quoted in full, as "Message 2 (docs review)", after message 1, as the entry's last part.
>
> The design discussion checked the docs. The two staged diffs have the approved SHA-256 values (c49b95fa…eafd and 88ac730a…3962). Replayed on 7ef65ae, they give the blobs 4171cdd, f0ed573, 7fe5a75 and 176ab5c after commit 1, and 36c9033 after commit 2. The docs diff (762bcc4c…e46a) applies on top of them and touches exactly the three files (+271 −2). Message 1 was extracted from the entry and compared with what I sent: it matches line for line. The co-author line on the two code commits is right as recorded: it is in the approved messages.
>
> Three edits to progress.md, by exact match, keeping the file's line endings:
>
> 1. Commit 1's stat: replace "`modules/php/Game.php` 25 (+/−)," with "`modules/php/Game.php` 11 insertions, 14 deletions,". (25 is the --stat total; git apply --numstat gives 11 and 14.)
> 2. states.inc.php's ending: replace "(the file ends with a blank line, two CRLFs, as at HEAD)" with "(it ends with `);` and four CRLFs, as at HEAD)". Check the four CRLFs in the working copy before writing it; if they differ, stop and report.
> 3. The messages line: replace "Message 1 is this session's prompt and was the only message when this entry was written; his docs review, which follows, is not quoted here." with "Message 1 is this session's prompt; message 2 is his docs review." Then add this message's quote after message 1's.
>
> The commit message stays as it is (p2-1-docs-closing-msg.txt, 8b9500e3…74c3).
>
> Then write p2-1-docs-closing-v2.diff (don't overwrite the first) and check it against p2-1-docs-closing.diff: the only differences may be edits 1 to 3, this message's quote, and the index lines and hunk headers they change.
>
> If the check holds, this is my "commit docs": commit with p2-1-docs-closing-msg.txt and push under §5, with p2-1-docs-closing-v2.diff as the named docs diff. If it fails, stop and report instead.

## 2026-12-02 (P2.1, characterSelection and nextCharacterSelect as State classes: in progress, session 1)

P2.1, session 1 of 2, on the desktop (model Opus 5.5, effort High): **states 2 (`characterSelection`) and 3 (`nextCharacterSelect`) are the first State classes**, the first mix of State classes with `states.inc.php`. The change is in the working tree, **uncommitted and unstaged** (the two new files untracked), as the state after both planned commits. The two code commits (`struct:` the classes and the zombie port, `struct:` decision 4's name line) are session 2's job. There is no `fix:` commit, and no harness of the P1.6–P1.9 kind: no action's input values change. This session wrote the change, two static-check stages with a mutation test, a smoke stop (stop A, played by Jonathan), the diffs and messages, and a playtest list (stop B, played by Jonathan, as expected). **U4 and U5 pass on every arc P2.1 can show; U6's probe was refused** (below).

**Line numbers in this entry** are cited at HEAD `711ba8f` unless a version is given ("the final tree" means the working tree at the end of the session; it differs from HEAD's line numbers only after `Game.php:6568`). File sizes are CRLF bytes (the working copy); "editor lines" are what WinSCP shows: the newline count, plus 1 for the files without a final newline (`Game.php`).

**State at the end of the session**
- **HEAD:** `711ba8feabc90c50f37f1bf3aa1ffd781f1993ef` (`docs: P1.10 done (two code commits, U17 settled by three Studio probes, closing docs)`), parent `ed40f16`, level with `origin/main` (checked again when the docs were written). The `docs:` commit that holds this entry goes on top of it.
- **Staged:** nothing. **Unstaged:** `modules/php/Game.php`, `states.inc.php`. **Untracked:** `modules/php/States/CharacterSelection.php`, `modules/php/States/NextCharacterSelect.php` (no `git add`, no `git add -N`). `firstascent.js`, `modules/utils.js`, `modules/php/UtilTrait.php`, `material.inc.php`, `firstascent.view.php`, `firstascent_firstascent.tpl` and `dbmodel.sql` (LF, 2,130 bytes, never touched) are unchanged. **The stash** is as it was found: `stash@{0}: On main: superseded by handoff`.
- **Final blobs** (`git hash-object`, LF-normalised) and sizes:

  | File | Blob (HEAD → after commit 1 → final) | CRLF bytes | Newlines | Editor lines |
  |---|---|---|---|---|
  | `modules/php/Game.php` | `672c55b…` → `4171cdd…` → `36c9033…` (`36c9033cfc8714a2d77bd1372d043779e3bbc6b7`) | 361,825 | 6,669 | 6,670 |
  | `states.inc.php` | `d9b258d…` → `f0ed573…` → `f0ed573…` (`f0ed5736609910f2d3160e189c4013fe8cb139e4`) | 15,005 | 306 | 306 |
  | `modules/php/States/CharacterSelection.php` | new → `7fe5a75…` → `7fe5a75…` (`7fe5a753407f5ba62731173fca0d461e38f1c7df`) | 1,669 | 46 | 46 |
  | `modules/php/States/NextCharacterSelect.php` | new → `176ab5c…` → `176ab5c…` (`176ab5cd3a9ccbbaf4aa1db3710d489e3b404c67`) | 850 | 33 | 33 |

  After commit 1 (the stop A build), `Game.php` was 361,793 bytes, 6,670 editor lines; the other three files are as final.
- **Expected sizes on Studio after Jonathan's deploys** (G1 of the smoke and of list v1): the four files as in the table. Jonathan reported both deploys as expected.
- **Files outside the repo** (`D:\Documents\BGA Studio\`): `p2-1-smoke.diff`, `p2-1-smoke-v1.md`, `p2-1-smoke-v1-results\` (his results and consoles), `p2-1-classes.diff`, `p2-1-names.diff`, `p2-1-all.diff`, `p2-1-msg-1.txt`, `p2-1-msg-2.txt`, `p2-1-playtest-v1.md`, `p2-1-playtest-v1-results\` (his results and consoles), `p2-1-docs.diff` (v1) and `p2-1-docs-v2.diff` (the reviewed version, message 7), and `p2-1-harness\` (`p2-1-stage1.php`, `p2-1-stage2.php`, `p2-1-checks.php`, `p2-1-harness-results-stage1.txt`, `p2-1-harness-results-stage2.txt`, `tokcount.php`, `p2-1-docs.php`, `p2-1-docs-v2.php`, `docs\` (this entry's sources), `docs-v1\` (the docs files at v1), `state1\` (snapshot of commit 1's four files), `scratch-repo\`, `apply-check\`, `p2-1-apply-check-staged.diff`). `p1-10-harness\` was read, not changed.

**This session's grant and Jonathan's decisions** are §1 and §3 of message 1 below (quoted in full): the four code files only (`firstascent.js`, `utils.js`, `UtilTrait.php`, `material.inc.php`, `_ide_helper.php`, `bga-framework.d.ts`, `view.php`, the `.tpl` and `dbmodel.sql` read only); no code committed; the only commit is this `docs:` commit; decisions 1 to 8; stop A and stop B. Message 4 extended the grant by one line of `PROCEDURES.md`.

**Status of each decision at the end of this session**

| Part | Status |
|---|---|
| §1 The grant | Used: the four code files only; the read-only files not touched |
| §2 Read first | Used |
| §3 decision 1 (scope and shape; stop rule) | Done in commit 1's state; no stop (the reading below) |
| §3 decision 2 (delegation) | Done in commit 1's state; no `getArgs` (the stub requires none) |
| §3 decision 3 (the zombie port) | Done in commit 1's state; the returned `'zombiePass'` worked at stop A (U5), so the fallback was not needed |
| §3 decision 4 (the name line) | Done in commit 2's state; path-checked; ran at stop B (table B); the finding is in `TODO.md` |
| §3 decision 5 (two code commits) | The two states are in the working tree; the commits are session 2's |
| §3 decision 6 (stop A, outcome tables) | Used: tables written before the list went out; U4 and U5 read against them; the U6 probe did not run at stop A and ran at stop B (message 4) |
| §3 decision 7 (testing) | Static checks with a mutation test, stop A, stop B: used. No harness: confirmed. No replay check: confirmed from the diff. No existing-table check (D12) |
| §3 decision 8 (rules check) | Five items, R-11 to R-15: R-11, R-12, R-14 and R-15 ACCEPTED; R-13 ANSWERED, fix in P5.2 (Jonathan's answers, message 7) |
| §4 Facts to recheck | Used (below) |
| §5–§10 | Used |
| Message 2 (the `RULES_CHECK.md` size) | Used: recorded below; the file kept LF |
| Message 4 (stop A results; the stop B list's shape; grant extension) | Used |
| Message 6 (stop B results; what to record) | Used |
| Message 7 (docs review: the `player_name` value not observed; the rules answers) | Used: docs v2 |

**The start check** (read-only)
- `git fetch origin` ran without error. HEAD was `711ba8feabc90c50f37f1bf3aa1ffd781f1993ef`, parent `ed40f1604be96e65fce659d1d2aa8273de060bb4`, **level with `origin/main`**. Nothing staged; `git status --short` empty (nothing untracked under `modules/`). `core.autocrlf` `true`. `git stash list`: `stash@{0}: On main: superseded by handoff`. `dbmodel.sql`: LF, 2,130 bytes.
- Blobs and sizes of §4's table: all as the prompt's, except that **`misc/docs/RULES_CHECK.md` is LF in the working copy** (below). I stopped and reported; Jonathan confirmed the expected size was the design discussion's assumption (message 2).
- Tools: PHP 8.4.28. `p1-3-harness`, `p1-4-harness`, `p1-5-harness`, `p1-5a-harness`, `p1-6-harness`, `p1-7-harness`, `p1-8-harness`, `p1-9b-harness` and `p1-10-harness` are in the work folder.

**The §4 facts: where they agree and disagree.** Every fact of §4 agrees at `711ba8f`, with the exceptions under "Where the readings and the code differ". Checked one by one: `states.inc.php` states 2 (`:27–34`) and 3 (`:36–43`) as described, state 1's `"" => 2`, `setupNewGame` returns nothing (its only `return`s are inside closures); `Game.php` `actConfirmCharacter` `:892–959`, `stNextCharacterSelect` `:5613–5691` with `:5617`, `:5619`, `:5673`, `:5689`, `zombieTurn` `:6567`, the bookkeeping `:6569–6574`, the case `:6579–6585`; `setupNewGame` sets only `name` (`:79–85`), `color` and `character` set at `:907–908`; by tokenizer `getActivePlayerName` 3 (`:5673`, `:5726`, `:6523`), `getPlayerNameById` 66, `nextState` 118, `zombieTurn` 1, `actConfirmCharacter` 1 and `stNextCharacterSelect` 1 (the definitions), `getActivePlayerId` 31; `UtilTrait.php` `setGlobalVariable` `:34` and `getGlobalVariable` `:47` with no visibility keyword, the four debug checks; the stub's `GameState` has no abstract method and `getPlayerColorById` is `final public` (`:1691`); the client's cases `:1852`, `:2428`, `:2581`, `:3037`, `:3129`, and `performAction(` 26, `this.checkAction(` 2, `ajaxcall(` 0; the fallback text (States doc `:417`). The expected counts after commit 2 were recounted and agree (static checks, below).

**Where the readings and the code differ**
1. `misc/docs/RULES_CHECK.md` is LF in the working copy (`i/lf w/lf`, no `.gitattributes`): **10,825 LF bytes**, not the expected 10,948 CRLF bytes; blob `79418a84…` and 123 newlines as expected. `RULES.md`, `UX_CHANGES.md` and `FREEZE_INVESTIGATION.md` are LF too. Jonathan: the CRLF size was the design discussion's assumption (message 2). The file was kept LF when decision 8's section was added; the other docs files edited here (`progress.md`, `MIGRATION_PLAN.md`, `TODO.md`, `PROCEDURES.md`) were checked and are CRLF.
2. **§9.4 has no "transition names die" item.** Only `MIGRATION_PLAN.md:142` (§1.1's [unverified] list) cites it, pointing to §9.4. The nearest row of §9.4's table is `:1848` ("A State constructor takes only id and type: 'no name, description, or transitions'").
3. `getAllDatas` reads the deprecated `state()` three times, not two: `Game.php:798` (`=== 'gameEnd'`) as well as `:835` and `:839`.
4. `debug_setSharedObjectives` reads the state name at `UtilTrait.php:1075` and checks it at `:1076`.
5. `runStateClassZombie` is at `_ide_helper.php:1187`, not about 1188.

**The §5.2 reading** (read, not played, so [inferred] where it reasons from the code; lines at `711ba8f`)
- **Every reference to states 2 and 3, and what each needs from the classes.**
  - `states.inc.php`: only state 1's `"" => 2` and the two states' own transitions point at 2 or 3 (checked on the loaded array). Needs id 2.
  - `Game.php` bodies: `nextState('confirmCharacter')` `:958`, `('nextSelection')` `:5619`, `('drawAssets')` `:5689`. Need those transition names declared.
  - `getAllDatas`: `state()` at `:798`, `:835`, `:839`; F5 in state 2 runs them against a class state. Need the legacy `name`.
  - `UtilTrait.php` debug functions: `getCurrentMainState()->name` at `:942`, `:1075`, `:1170`, `:1290`. Need the legacy `name`. `debug_goToState` (`:928–933`) calls `jumpToState(int)`, which the stub types `int|string` (`:872`): no change.
  - The client: the three name switches (`js:1852`, `:2428`, `:2581`) need the legacy name; `this.checkAction('actConfirmCharacter')` (`:3037`) needs the class's possible actions to reach the client from `#[PossibleAction]` (States doc `:405`, `:628`; UNVERIFIED until stop A); the send (`:3129`, `{ character }`) matches the parameter name `$character`.
  - No PHP code reads `possibleactions`. **No reference breaks decision 1's shape: the stop rule did not fire.**
- **The class shape.** The stub's constructor is `GameState::__construct(Table $game, int $id, StateType $type, ?string $name = null, string $description = '', string $descriptionMyTurn = '', array $transitions = [], bool $updateGameProgression = false, int|string|null $initialPrivate = null)` (`_ide_helper.php:91–151`); only `$game` is not promoted (`/*protected*/`), so the child's `protected Game $game` is its own property. `name` defaults to the class name (States doc `:77`, `:108`); `descriptionMyTurn` is mandatory for active states (`:180`); `GameState` declares no abstract method, so no `getArgs`. `zombie()` is mandatory in non-GAME states (`:461`): state 2 has one, state 3 none. A string returned by `zombie()` works like `onEnteringState`'s return: a transition name, which needs `transitions` declared (`:367`, `:469`). `StateType` is at `_ide_helper.php:154`.
- **Decision 2.** The framework fills the magic `int $activePlayerId` and maps the request's `character` to `$character` with `#[IntParam(min: 0)]` on the class's method (States doc `:407–420`; Game.php doc `:781–811`); the class passes `($activePlayerId, $character)` to `Game::actConfirmCharacter(int $activePlayerId, #[IntParam(min: 0)] int $character)`, unchanged: the same `int` as today, so no action's input values change (no harness). Neither class returns a redirection, so the `nextState` calls stay in the `Game` bodies (States doc `:637`). Under strict types, every call the new files make matches its callee's declared types: `getGlobalVariable(string, $asArray)`, `setGlobalVariable(string, $obj)`, `getPlayerColorById(int)`, `addZombiePlayer(int)`, `actConfirmCharacter(int, int)`, `stNextCharacterSelect()`, `clienttranslate(string): string`, and the parent constructor (checked by running the classes against fakes with those signatures, below).
- **Decision 3.** Today the only path into the `characterSelection` case is the framework calling `zombieTurn` when state 2's active player is a zombie. For class states the stub has `runStateClassZombie(GameState $state, int $playerId)` ("Will use the returned value to redirect", `:1187`); whether the framework calls it instead of `zombieTurn` during the mix was U5. Prediction for an absent `character` (if `zombieTurn`'s `default` had run): Phil's loop skips zombies at `:5625` before reading `character` at `:5626`, so no read there; the client's `notif_updatePlayerNamesAndColors` (`js:13308–13310`) only stores the object; of its readers, `utils.js:1493` defaults with `hasOwnProperty` and the scorecard (`js:1494`) would set an undefined colour; later server readers (`UtilTrait.php:529`, for one) could warn if an effect reached the zombie [inferred]. `material.inc.php` has a character `'0'` named `zombie`.
- **Decision 4.** By tokenizer, between the `else` at `:5620` and the call at `:5673` the only calls are `getGlobalVariable`, `in_array`, `pickCardForLocation`, `strval`, `formatLogTitles` (a pure helper, `UtilTrait.php:896`), `setGlobalVariable`, `clienttranslate`, `notify->all` and `notify->player`: nothing changes the active player. `notif_confirmSummitBeta` (`js:10304–10372`) reads `player_id`, `player_token_tracker`, `summit_beta_token`, `last_token` and `summit_beta_reshuffle`, never `player_name`, and `format_string_recursive` (`js:1798`) substitutes nothing for an empty message, so nothing shows the value [inferred; confirmed by reading]. The same form already exists at `Game.php:4284` and `:5234`.
- **Bundling** (`modules/php/States/*.php`): UNVERIFIED before stop A; the launch shows it (stop A, S1: it is bundled).

**The change** (final tree)

*Commit 1 (`struct:`, the classes and the zombie port; the stop A build)* — `p2-1-stage1.php` (exact-match edits, CRLF kept):
- **`states.inc.php`:** states 2 and 3 removed, with the blank line after each (`:27–44`, 18 lines). Everything else byte-identical.
- **`modules/php/States/CharacterSelection.php`** (new): namespace `Bga\Games\FirstAscent\States`, `declare(strict_types=1)`, extends `GameState`, constructor `(protected Game $game)` passing `id: 2`, `type: StateType::ACTIVE_PLAYER`, `name: 'characterSelection'`, both descriptions character for character, `transitions: ['confirmCharacter' => 3, 'zombiePass' => 3]`; `#[PossibleAction] actConfirmCharacter(#[IntParam(min: 0)] int $character, int $activePlayerId): void` delegating; `zombie(int $playerId): string` (below).
- **`modules/php/States/NextCharacterSelect.php`** (new): `id: 3`, `type: StateType::GAME`, `name: 'nextCharacterSelect'`, `description: ''`, `transitions: ['nextSelection' => 2, 'drawAssets' => 10]`, `updateGameProgression: true`; `onEnteringState(): void` delegating to `stNextCharacterSelect()`.
- **`modules/php/Game.php`:** `zombieTurn`'s bookkeeping (`:6569–6574`) replaced by `$this->addZombiePlayer($active_player);`; the `characterSelection` case and the blank line after it (`:6579–6586`) removed; `public function addZombiePlayer(int $playerId): void` added after `zombieTurn` (final tree `:6618–6626`), with a one-line comment.
- **The residual of the moves** (`MIGRATION_PLAN.md` §2.1): the helper against `:6569–6574`, only `$active_player` → `$playerId` on two lines; `zombie()` against `:6580–6584`, `$this->` → `$this->game->`, `$active_player` → `$playerId`, and `$this->gamestate->nextState("zombiePass");` → `return 'zombiePass';`, after a first line `$this->game->addZombiePlayer($playerId);`.
- Snapshot in `p2-1-harness\state1\`.

*Commit 2 (`struct:`, the name line)* — `p2-1-stage2.php`: `Game.php:5673` `'player_name' => $this->getActivePlayerName(),` → `'player_name' => $this->getPlayerNameById(intval($this->getActivePlayerId())),` (matched with the line before it, since the old text occurs three times).

`php -l` on the four files and `php misc/tests/technique_matching.php modules/php/Game.php` (all checks passed), after each stage.

**F13: the replay check, confirmed from the diff** (decision 7). The `addZombie` notification moves into `addZombiePlayer` with the same name and arguments; the zombie's `player_names_and_colors` values are written as before; `player_name` in the empty-message `confirmSummitBeta` notification keeps its value (the active player's name, by another method). No notification and no argument value changes.

**The outcome tables** (written before the smoke list went out, decision 6)

*U4 (smoke S1, S3, S5): transitions and `nextState` names across array states and State classes*

| Outcome | Rules out | What follows | Result |
|---|---|---|---|
| S1 launches into `characterSelection`, title bars right | — | state 1 → class 2 works; `States/` is bundled | **This** |
| S1 doesn't launch ("Invalid id for state class", class not found) | `States/*.php` bundled, or a mixed start | stop; the logs tell which | — |
| S3: W's Confirm leads to X being asked | "names die" for `nextState` in class states | `nextState` names work 2 → 3 → 2, class to class | **This** |
| S3: an error naming `confirmCharacter` or `nextSelection` | `nextState` names in class states | stop: the bodies would have to return names or classes; Jonathan decides | — |
| S3: "not authorized" or "impossible" on click or Confirm | the client getting possible actions from `#[PossibleAction]` | stop | — |
| S3: F5 shows the same screen | — | the deprecated `state()` reads work on a class state | **This** |
| S3: debug call refused "runs only in characterSelection" | the legacy `name` reaching `getCurrentMainState()` | stop | — (it succeeded) |
| S5: `drawAssets` with Z to draw 5 | — | class 3 → array 10 works | **This** |

*U5 (smoke S4, S5): `zombieTurn` vs `zombie()` during the mix* (read from the printed `zombie_players` and `player_names_and_colors`)

| Outcome | Reading | Rules out | What follows | Result |
|---|---|---|---|---|
| X: `color` `'#…'`, `character` `'0'`, in `zombies`; Z asked next | `zombie()` ran; its returned `'zombiePass'` was honoured | `zombieTurn` called for class states; "names die" for a returned name | U5 holds on the class side | **This** |
| X: `name` only; in `zombies`; Z asked next | `zombieTurn`'s `default` ran | `zombie()` used during the mix | `zombie()` dead during the mix; Jonathan decides (e.g. keep the case until P2.7) | — |
| X: `character` `'0'`, but W asked again or Z skipped | both ran: two transitions | — | stop | — |
| X stays active, or an error names `zombiePass` | `zombie()` ran, the returned name failed ("names die") | returned names | decision 3's fallback `nextState('zombiePass')`; Jonathan decides | — |
| "Zombie mode not supported at this game state: characterSelection" | `zombieTurn` ran with a state type other than `'activeplayer'` | — | stop | — |
| S5: X's draw doesn't pass on its own | the array side of the mix | — | stop | — (it passed) |

*U6, the fallback probe (smoke S2; list v1 A1).* W, the active player in `characterSelection`, calls `actRest` (no client arguments; its body sets `rested`, increments `times_rested`, logs a line, then calls `nextState('nextClimb')`, a transition state 2 doesn't have). `actConfirmChooseTechniqueToken` with a bad value was rejected as the probe: its refusal text, "Bad value for: technique_token_type", is word for word the legacy framework's own argument error (`Players actions_ yourgamename.action.php` legacy doc `:101`), so "ran" and "failed on its arguments" could not be told apart. An exception cancels all database changes and notifications (Game.php doc `:1751`), so outcome B would leave the table as it was [inferred].

| Outcome | What shows | Rules out | What follows | Result |
|---|---|---|---|---|
| A. Refused | a "not possible now", "not authorized" or "unexpected action" message, no `nextClimb`; no new log line | "any public `Game::act*` runs in a class state" | U6: refused in a class state that doesn't declare it | **This** (A1, table A) |
| B. Ran, rolled back | an error naming `nextClimb`; no "rested" line; W still to choose | refusal | the fallback runs any public `Game::act*` in class states, guarded only by its body; a finding for `TODO.md` and P2.7; Jonathan decides | — |
| B2. Ran, committed | "W rested" in the log | — | as B, and an unknown transition didn't throw; stop | — |
| B3. Ran and moved | the title bar no longer asks W | — | an unknown transition resolved as a state; stop | — |
| C. Failed on its arguments | an error naming `activePlayerId` | — | inconclusive on the state check; redesign | — |
| D. Not sent | "Cannot read properties of undefined (reading 'then')", no request | — | the client blocked it despite `checkAction: false`; redesign | — (smoke S2 was not sent for another cause: below) |

**The smoke (stop A)**, played by Jonathan 2026-12-02 (list `p2-1-smoke-v1.md`, 110 lines, 5,769 bytes, SHA-256 `5dfb231d920eac0a801d81a128ae4c5a5b3c6c3383cef7daa0e617eb37db8eed`, approved as written (message 3); build = `p2-1-smoke.diff`; results `D:\Documents\BGA Studio\p2-1-smoke-v1-results\`: `p2-1-smoke-v1-results.txt` (2,012 bytes, CRLF, 25 newlines, SHA-256 `83b754b9e250b87006499bcb4e48eac79e2c0496dba93bb99468533b4eb2ce75`), `IndianaScones1.log` (W's tab, 8,444 bytes, 144 lines, `ab61dea1…`), `IndianaScones2.log` (X's tab, 7,954 bytes, 123 lines, `edc75692…`) and `IndianaScones0.log` (Z's tab, 6,062 bytes, 91 lines, `46d9daec…`); hashes checked). One table, 3 players, no spectator: **table 1016873**.
- **G1:** the four files as the list's sizes ("All sizes and line counts Studio shows are as expected"). No red banner (assumed: he did not mention one).
- **S1 (U4, launch):** the table launched; W's title bar "You must choose a character", X's "IndianaScones1 must choose a character". **State 1 → class state 2 works, and Studio's bundle includes `modules/php/States/`.**
- **S2 (U6): not run.** Jonathan's statement (results file, under S5): he had "top" selected in the Console's context dropdown instead of the game frame, so `gameui` was undefined (`IndianaScones1.log`: `Uncaught ReferenceError: gameui is not defined`) and no request was sent: no `actRest` line in "BGA request&SQL logs", nothing for the table in "BGA unexpected exceptions logs", title bar and game log unchanged. **The same slip caused the first `gameui is not defined` in S5** (`IndianaScones0.log`); his second try printed the line. This is the second time the slip happened (P1.3's T1 was the first); `PROCEDURES.md` now has the rule (message 4). U6 stayed open for stop B.
- **S3 (U4):** `debug_setAvailableCharacters("5,1")` succeeded, so the legacy name reaches `getCurrentMainState()->name`. W's click showed "You must choose a character [Confirm] [Cancel]" and the character's popup (no "not authorized": the client got `actConfirmCharacter` as a possible action of the class state). Confirm worked on the first press; then X's title bar "You must choose a character", W's "IndianaScones2 must choose a character" (**2 → 3 → 2 by `nextState` names inside the delegated bodies**; each console shows `characterSelection` → `nextCharacterSelect` → `characterSelection`). After F5 in W's and X's tabs, everything looked the same (**the deprecated `state()` reads in `getAllDatas` work on a class state**).
- **S4 (U5):** after X quit, Z's title bar "You must choose a character" (Z active), W's "IndianaScones0 must choose a character". Nobody else was asked: Z's console shows one 2 → 3 → 2 cycle for X's quit.
- **S5 (U5, U4):** after Z chose, Z's title bar "You must draw a total of 5 Asset cards from the deck and The Spread [Confirm] 0/5", W's "IndianaScones0 must draw a total of 5 Asset cards from the deck and The Spread" (**class state 3 → array state 10**). The printed line: `{"zombies":["2369494"],"players":{"2369492":{"name":"IndianaScones0","color":"#1d7dad","character":"1"},"2369493":{"name":"IndianaScones1","color":"#d6a228","character":"5"},"2369494":{"name":"IndianaScones2","color":"#008000","character":"0"}}}`. **X (2369494) has `character` `'0'` and a colour, so the class's `zombie()` ran; the selection went on exactly once, so `zombieTurn` did not also run, and the `'zombiePass'` it returned made the transition** (U5's first row). X's turn in `drawAssets` passed on its own and W was next (**the array side**: `zombieTurn`'s `drawAssets` branch); W's and Z's consoles show three `drawAssets`/`nextDraw` cycles, then `climbOrRest`, whose title bars he gave ("You must choose a Pitch, Rest, or Trade Assets [Confirm] [Rest] [Trade]" for Z). **W's draw count: not seen** (not in his results; message 4: no follow-up).
- **Consoles:** besides the two `gameui is not defined` lines, only the framework's lines (`Permissions-Policy`, the sandbox warning, `browser-update.org` blocked, a `[Violation]`). No game error, no `[FA …]` warning, no raw `${…}`.
- **U4 coverage:** P2.1 shows state 1 → 2 (array to class), 2 ↔ 3 (class to class, by `nextState` names inside delegated bodies), 3 → 10 (class to array) and a transition name returned by `zombie()`. **Not shown: array → class for an ordinary state** (left to P2.2). State 3 is a game state, so F5 applied to state 2 only.

**The static checks** (`p2-1-checks.php`, run from the repo root: `php ../p2-1-harness/p2-1-checks.php <1|2> [nomutants]`; results `p2-1-harness-results-stage1.txt` and `-stage2.txt`). The framework stubs come from `_ide_helper.php` itself (`Actions\Types`, `States` and `StateType`, extracted by pattern), with a fake `Game` whose methods copy the real signatures (each real declaration checked to occur once). Each class is loaded under a unique name for each mutant.
- **Both stages:** the file set (exactly `states.inc.php` and `Game.php` modified, the two new files untracked; the read-only files and `dbmodel.sql` unchanged; the four files pure CRLF; one final CRLF in each new file); `states.inc.php` loaded in PHP and equal to HEAD's minus 2 and 3, key by key and in order, and textually HEAD without `:27–44`; each class against HEAD's entry (id, type value, name, description, `descriptionMyTurn`, transitions compared with `===`, so order and int targets count, `updateGameProgression`, `initialPrivate` null, every target an existing state, the `#[PossibleAction]` set equal to `possibleactions`, no `getArgs`, `onEnteringState` calling exactly the entry's `action` and returning nothing, `zombie()` only for state 2, `declare(strict_types=1)` first, the namespace, the constructor `(protected Game $game)`); the behaviour under strict types (`actConfirmCharacter(7, 2345678)` delegates `(2345678, 7)`, the `IntParam(min: 0)` attribute, the signatures; `zombie(2345678)` calls `addZombiePlayer`, `getGlobalVariable('player_names_and_colors', true)`, `getPlayerColorById`, `setGlobalVariable` with `color` `'#…'` and `character` `'0'`, and returns a declared transition, `'zombiePass'`); `Game.php` equal to HEAD with exactly the stage's edits, with the residuals above; no `case 'characterSelection'` left.
- **Counts** (tokenizer): stage 1 `getActivePlayerName` 3, `getPlayerNameById` 66, `nextState` 117, `zombieTurn` 1, `addZombiePlayer` 2, `actConfirmCharacter` 1, `stNextCharacterSelect` 1, `getActivePlayerId` 31; stage 2 the same with 2, 67 and 32. The new files call no `nextState`, `getActivePlayerName`, `jumpToState` or `changeActivePlayer`. `nextState` 117 is §4's expectation (the removed case's call); `getActivePlayerId` +1 is the new line.
- **Stage 1: control passes; 47 of 47 mutants killed** (transition targets in each class, transition names, order, a string and a `::class` target, an extra transition, description and `descriptionMyTurn` characters, `descriptionMyTurn` dropped, state 3's description, both names, both types, the id, `updateGameProgression` dropped and added, `#[PossibleAction]` dropped, `IntParam` min dropped, the delegate's arguments swapped, the act returning a transition, `onEnteringState` not delegating, `zombie()` returning `confirmCharacter` or a typo, `addZombiePlayer` dropped, `'0'` as int, the colour without `#`, `strict_types` dropped, the constructor not protected, the case left in `zombieTurn`, the bookkeeping left, `strval` dropped and the notification renamed in the helper, an unrelated `Game.php` line, state 2 left in `states.inc.php`, state 10's and state 1's transitions changed, a blank line removed, LF endings, no final newline, two final newlines, `firstascent.js` and `UtilTrait.php` changed, a new file missing, decision 4's line applied at stage 1). The first runs had bugs in the script (a `trim` that cut a status column, a CRLF-blind namespace pattern, a `git show` of an untracked path) that made the control fail; they were fixed before any result was used.
- **Stage 2: control passes; 49 of 49 mutants killed** (the stage 1 set less its decision 4 mutant, plus decision 4's line left as it was, without `intval`, and applied at `stNextDraw` too). Two of the new mutants first did not apply (their text occurs three times in `Game.php`); they were given the line before as context.
- **Decision 4's path check** (script, on HEAD): the `else` at `:5620`; the calls between it and `:5673` as in the reading.

**The diffs and the commit messages** (written to `D:\Documents\BGA Studio\`; the stacked diffs were built in a scratch clone, `p2-1-harness\scratch-repo`, one commit per state (`ad74cbb`, `17fa4e5` on `711ba8f`), so the real repo's object store is untouched; applying `p2-1-classes.diff` and then `p2-1-names.diff` to a fresh clone at `711ba8f` (`p2-1-harness\apply-check`) gives a staged diff identical, byte for byte, to `p2-1-all.diff` (`p2-1-apply-check-staged.diff`), with the working tree's four blobs):

| File | Lines | Bytes | SHA-256 | `index` lines | `--stat` |
|---|---|---|---|---|---|
| `p2-1-smoke.diff` (= `p2-1-classes.diff`) | 167 | 6,499 | `c49b95fa662af22ae75e7138a1a3b2fd1a4b9126970edcfe56d5c9e6a194eafd` | Game.php `672c55b..4171cdd`; CharacterSelection `0000000..7fe5a75`; NextCharacterSelect `0000000..176ab5c`; states `d9b258d..f0ed573` | 4 files, 90 insertions, 32 deletions |
| `p2-1-names.diff` (against commit 1) | 13 | 777 | `88ac730a648fd94eb1266f670f5fdab16a80f8bab5efc2421b0b642dfed63962` | Game.php `4171cdd..36c9033` | 1 file, 1 insertion, 1 deletion |
| `p2-1-all.diff` (HEAD to the final tree) | 176 | 7,135 | `169812c529ea37a2e4ef7516dadab2e7bd029afb626eda2eaaad7c53047ab061` | Game.php `672c55b..36c9033`; the other three as above | 4 files, 91 insertions, 33 deletions |

(Line counts are newlines; the diffs are LF.) The messages (LF; each ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`):
- `p2-1-msg-1.txt`: `struct: characterSelection and nextCharacterSelect as State classes (P2.1)`; 20 lines, 1,104 bytes, SHA-256 `8631494b1983ec38c3bbff88849ef24702efb7dcf0adedb12b6fecbae323ac3f`.
- `p2-1-msg-2.txt`: `struct: read the active player's name by id in stNextCharacterSelect (P2.1)`; 13 lines, 673 bytes, SHA-256 `e29f81ca16744e37bfeff36ec9afa0af1b06c4b779efeb82d043fbfbd756e834`.

**Stop B (the playtest), played by Jonathan 2026-12-02** (list `p2-1-playtest-v1.md`, v1, approved as written (message 5); results `D:\Documents\BGA Studio\p2-1-playtest-v1-results\`: `p2-1-playtest-v1-results.txt` (7,154 bytes, CRLF, 154 newlines, SHA-256 `c2d988e48214a45bff588d4113d75e154c1d9cef34c9cd1af88be7876f97b532`), `A-IndianaScones1.log` (table A, W, 6,403 bytes, 160 lines, `231b8176…`), `A-IndianaScones0.log` (table A, Z, 2,318 bytes, 31 lines, `ab401bd3…`), `B-IndianaScones0.log` (table B, W, 3,300 bytes, 48 lines, `49eb4469…`) and `B-IndianaScones1.log` (table B, Z, 5,863 bytes, 98 lines, `61a3e1bd…`); hashes checked). **As expected.**
- **G1:** `Game.php` uploaded; the four files' sizes and line counts as expected. No red banner (assumed).
- **Table A (1015993), A1: U6's outcome A, refused.** W (IndianaScones1, the active player in `characterSelection`) sent `actRest` with `checkAction: false`. "BGA request&SQL logs" (the address and ids are left out here): the request line `… /1/firstascent/firstascent/actRest.html?lock=…&table=1015993&noerrortracking=true&testuser=…`, then `[T1015993] … Game action impossible: actRest for state characterSelection`, then `[notice] [T1015993] … Exception: This game action is impossible right now` and `[notice] [T1015993] … EX-900 523 d4 c0 e140 m1 I163 A0 V0 T0 /1/firstascent/firstascent/actRest.html?…`. Nothing for the table in "BGA unexpected exceptions logs". W's title bar still "You must choose a character"; no "rested" line. **What this shows: `actRest`, a public `Game.php` `act*` method that state 2 doesn't declare, was refused in `characterSelection`, a class state, before its body ran.** It does not show that the fallback is closed in general: **the States doc's "any state" fallback (`:417`), and what qualifies a `Game.php` method for it, stay UNVERIFIED, for P2.7** (message 6). **How the refusal reached the client:** HTTP 500 (`GET …/actRest.html?… 500 (Internal Server Error)`, `ly_studio.js: HTTP code 500 firstascent/firstascent/actRest.html`), a red banner with only the generic "The server reported an error." (also written in the game log), and the promise rejected with `{message: undefined, args: undefined}`, because `checkAction: false` skipped the client's own check, which would normally stop such a call before it is sent.
- **Table A, the console slip again:** W's console (`A-IndianaScones1.log`) shows `Uncaught ReferenceError: gameui is not defined` once before the call worked: on the first try the context was again not the game frame, though the list's "Before you start" had the rule. The `PROCEDURES.md` line stays as approved (message 6).
- **Table A, what was copied:** Jonathan copied the three `actRest` lines and the seven `[notice]` lines from "BGA request&SQL logs", not every line for table A (about a hundred); his judgment, no follow-up (message 6). The seven `[notice]` lines are the two page loads, two `notificationHistory` calls and a `wakeup` (all `OK-0`), and the two above.
- **Table B (1018993), S1: decision 4's line ran.** `debug_setAvailableCharacters("8,1")` succeeded. W (IndianaScones0) chose Phil, Z (IndianaScones1) Rope Gun. After Z's Confirm, both title bars showed "Drawing Summit Beta token" during the animation, then Z's "You must draw a total of 5 Asset cards from the deck and The Spread", W's "IndianaScones1 must draw a total of 5 Asset cards from the deck and The Spread". W's hand: 2 Summit Beta tokens, Energy Drink and Simul Climb. W's log: "IndianaScones0 gains Energy Drink and Simul Climb"; Z's log: "IndianaScones0 gains 2 Summit Beta Tokens". So `stNextCharacterSelect`'s last pass ran through both `confirmSummitBeta` notifications, the second with the changed line, to `drawAssets`. Phil chose first, so the line's value would have been Z's name, the case of decision 4's finding **[inferred]**: the value itself was not observed (nothing shows it). Both consoles: `characterSelection` → `nextCharacterSelect` → `characterSelection` → `nextCharacterSelect` → `drawAssets`, and no error ("No errors or warnings").
- **Consoles (both tables):** besides the one `gameui is not defined` and the probe's expected 500, only the framework's lines. No `[FA …]` warning, no raw `${…}`.
- **Table numbers:** table A's number (1015993) is lower than the smoke table's (1016873) and table B's (1018993); every log line and address in his results carries 1015993 for table A, so it is recorded as given.

**Not played, and why**
- **Left out of list v1** (stop A showed them on commit 1's code, and commit 2 changes only the name line): F5 in `characterSelection`, the zombie, the Rack Up draws.
- **Not shown by P2.1 at all:** array → class for an ordinary state (P2.2); F5 inside state 3 (a game state); the States doc's "any state" fallback for a `Game.php` method in general (P2.7); `debug_goToState` into a class state (not played; `jumpToState` takes ids); the value of `player_name` in the empty `confirmSummitBeta` notification (no client code reads it); existing tables (D12).
- **Still UNVERIFIED from earlier steps:** F3, F2, the steal's entry for an empty `tucked_card_type`, that an empty list arrives as an absent key, and what triggers the same-state re-entry (D5, U18). P2.1 doesn't reach them.

**The rules check** (decision 8; the states' own entry, exit and args, against `RULES.md` p. 5, Set Up steps 9 and 15, and p. 15, Phil). Five items, recorded in `RULES_CHECK.md`'s new section "Character selection", with Jonathan's answers (message 7, 2026-12-02): R-11 to R-15; R-11, R-12, R-14 and R-15 ACCEPTED; R-13 ANSWERED, fix in P5.2. **R-11** the order of character selection (reverse turn order; the rules give none): ACCEPTED, the method Garrett and Kate decided on with Jonathan. **R-12** the first player (the first in table order, which BGA assigns at random; the rules' criterion is "recreated outside most recently"): ACCEPTED, the first player is chosen randomly. **R-13** when Phil's 2 Summit Beta tokens are dealt (at the end of character selection, before the Rack Up): ANSWERED, Phil should get them when he is chosen, after his personal objectives; fix in P5.2 (d), in its own `fix:` commit (`TODO.md`, "Server bugs"). **R-14** a player who leaves during character selection (character `'0'`, the seat colour, no mat taken): ACCEPTED, minimal disruption to the others. **R-15** which characters are offered (player count + 1, one random side of each of that many random mats; setup's code, recorded because it decides what state 2 offers): ACCEPTED, with R-11's answer. The two lists follow the rules (p. 5: 3 players draw 5, 5, 6, the zombie's draw passes; p. 15: Phil starts with 2 tokens): no rules finding for the lists.

**Findings**
- **Decision 4's finding** (in `TODO.md`, "Server bugs", no step assigned; not fixed): the empty-message `confirmSummitBeta` notification for Phil's second token carries the active player's name, not Phil's, unless Phil chose last. Reached at stop B (Phil chose first), so the value would have been Z's name **[inferred]**; not observed, since nothing shows it.
- **R-13** (Jonathan's answer, message 7): Phil's 2 Summit Beta tokens are dealt when every player has chosen, not when Phil is chosen. In `TODO.md`, "Server bugs"; fix in P5.2 (d), in its own `fix:` commit.
- **The console-context slip** happened at stop A (S2, S5) and again at stop B (A1, first try): the second and third times (P1.3's T1 was the first). `PROCEDURES.md` has the rule now (message 4's grant extension).
- No other finding.

**What session 2 does**
1. After this docs commit is pushed, make the two code commits on top of the HEAD it finds. The working tree of this desktop holds the change; if it still does, stage each diff in the index only (`git apply --cached --check`, then `git apply --cached`: commit 1 from `p2-1-classes.diff`, which adds the two new files to the index, commit 2 from `p2-1-names.diff`), check each staged diff with `cmp` against the diff it came from (`git diff --cached --output=…`), commit with `p2-1-msg-1.txt` and `p2-1-msg-2.txt`, and check the HEAD blobs (after commit 1: `Game.php` `4171cdd`, `states.inc.php` `f0ed573`, `CharacterSelection.php` `7fe5a75`, `NextCharacterSelect.php` `176ab5c`; after commit 2: `Game.php` `36c9033`) and that the working tree then equals HEAD with nothing untracked under `modules/`. The working tree is never touched. If it does not hold the change, apply the diffs to the index the same way, then bring exactly those four paths in the working tree to HEAD. Never touch `dbmodel.sql` or the stash.
2. Closing docs: the status of P2.1 in `MIGRATION_PLAN.md` (the commit hashes), a "done" entry in `progress.md`, `TODO.md` only for new findings. U6's fallback part stays open for P2.7.
3. Then the next step of the plan: P2.2 (`drawAssets`, `nextDraw`, `nextRound`, `resting`, the any-time Summit Beta trait; the first array → class transition for an ordinary state), or whichever Jonathan names.

**The playtest list.** Final version **v1** (`D:\Documents\BGA Studio\p2-1-playtest-v1.md`, 90 lines, 4,471 bytes, SHA-256 `0675df1689b4cf256944c663109278735dc6b9f79c203a53aa146370f35f51d2`), approved by Jonathan (message 5) as written. Its shape follows message 4: the U6 probe first, as its own table (A), then the playtest table (B); the console-context rule in "Before you start".

~~~~markdown
# P2.1 playtest list v1 (stop B: the final code)

## Before you start

- Two tables, each fresh: **table A** for the probe only, then **table B**, the playtest. Write down both table numbers.
- Save each tab's console from the start of each table, as .log files, before closing any tab.
- In each tab, open DevTools before the table starts and **keep DevTools open in every tab for the whole table**.
  - In each tab's Console settings, tick "Keep log".
  - In each tab's Network tab, tick "Preserve log".
- **Before pasting any console command, select the game frame in the Console's context dropdown (not "top"), in that tab.**
- Write down every debug call you make and any refused debug call. After a successful debug call, press F5 in the other tab before acting in it.
- If an error banner appears ("Unexpected error", "This game action is impossible right now", "not authorized", or any other), stop and copy its full text. **Except in A1**, where an error message is possible: A1 says what to do.
- On both tables, report any console error, any `[FA …]` warning, and any raw `${...}` in the log.
- **How to read the server log:** the game's Studio page (`studiogame?game=firstascent`), "Errors in production" block at the bottom: "BGA request&SQL logs" (everything) and "BGA unexpected exceptions logs" (warnings and errors only). A line for your table carries its number, as `[T<table number>]`. Search for the text the step names; don't scroll.

---

## G1. Deploy

- Upload this file:

  | File | Size | Editor lines |
  |---|---|---|
  | `modules/php/Game.php` | 361,825 bytes | 6,670 |

- These three are already on Studio from the smoke. Don't upload them again; check that Studio still shows these sizes:

  | File | Size | Editor lines |
  |---|---|---|
  | `states.inc.php` | 15,005 bytes | 306 |
  | `modules/php/States/CharacterSelection.php` | 1,669 bytes | 46 |
  | `modules/php/States/NextCharacterSelect.php` | 850 bytes | 33 |

> **Report**
> - The sizes and editor lines Studio shows for the four files.
> - Any red banner on the project page and on the table, with its full text (file, rule, line). If there is one, stop before S1.

---

## Table A (2 players, no spectator): the probe

W is the player asked to choose a character first. Z chooses second. Write down who is who.

Save both consoles (W and Z) as .log files before closing any tab.

### A1. A call the state does not offer (W's tab, before anyone chooses)
- Create table A with 2 players and launch it.
- In W's tab, open the Console, select the game frame in its context dropdown, and paste this line, then press Enter:

  ```
  gameui.bga.actions.performAction('actRest', {}, { checkAction: false }).then(r => console.log('P2.1 probe resolved', r), e => console.log('P2.1 probe rejected', e))
  ```

  - Copy any red message that shows, in full.
  - Copy every console line that appears after the call.
  - In W's Network tab, find the request whose address contains `actRest`. Copy its full address, and the text of its Response tab. Or "no such request".
- Look at the title bar and at the game log in W's tab.
  - Write down the title bar text, and any new line in the game log.
- In "BGA request&SQL logs", search for `actRest`. Copy the lines that carry table A's number, from the request line to the next line that contains `[notice]`.
- In "BGA unexpected exceptions logs", copy any line that carries table A's number. Or "none".
- Express stop table A.

> **Report**
> - Table A's number.
> - Everything copied above.

---

## Table B (2 players, no spectator): Phil

W is the player asked to choose a character first. Z chooses second and is first in round 1. Write down who is who.

Save both consoles (W and Z) as .log files before closing any tab.

### S1. Characters, with Phil
- Create table B with 2 players and launch it.
- In W's tab, before anyone chooses: `debug_setAvailableCharacters("8,1")`. Press F5 in Z's tab.
- W clicks Phil (8) and presses Confirm.
- Z clicks Rope Gun (1) and presses Confirm.
  - Write down the title bar in Z's and W's tabs afterwards.
- Look at W's hand and at the game log in each tab.
  - Write down how many Summit Beta tokens W's hand shows, and their names.
  - Copy the game log lines about Summit Beta tokens, from each tab.
- Express stop table B.

> **Report**
> - Table B's number.
> - Whether the debug call succeeded, and its message if it was refused.
> - The items written down above.
> - Any error, in either tab.
~~~~

**Jonathan's messages to this session, quoted in full** (only his; none of this session's reports). Message 1 is the session prompt.

**Message 1: the session 1 prompt** (2026-12-01; the grant is its §1, his decisions its §3)

> Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio\.
>
> # P2.1, session 1 of 2: characterSelection (2) and nextCharacterSelect (3) as State classes
>
> ## 1. The grant
>
> You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. The phase is "migration" (`misc/docs/PROCEDURES.md`): code changes are made only as steps of `misc/docs/MIGRATION_PLAN.md`, one step per session.
>
> This session runs **P2.1** (`MIGRATION_PLAN.md`, "Phase P2: server State classes", about line 788 at `711ba8f`; P2.1's row about line 807). It is the first step that writes new framework structure (State classes) rather than converting existing code, and the first mix of State classes with `states.inc.php`. It checks U4 and U5, and probes the fallback part of U6 early. This is session 1 of 2. It **may change code** in these files only, and only as §3 describes:
> - `modules/php/States/CharacterSelection.php` (new)
> - `modules/php/States/NextCharacterSelect.php` (new)
> - `states.inc.php` (entries 2 and 3 removed, nothing else)
> - `modules/php/Game.php` (decisions 3 and 4 only)
>
> `firstascent.js`, `modules/utils.js`, `modules/php/UtilTrait.php`, `material.inc.php`, `_ide_helper.php`, `bga-framework.d.ts`, `firstascent.view.php`, `firstascent_firstascent.tpl` and `dbmodel.sql` are read only. If the reading finds a reason to change another file, stop and ask.
>
> Docs this session may edit:
> - `misc/docs/progress.md`: a new entry at the top (§10).
> - `misc/docs/MIGRATION_PLAN.md`, only where §10 lists.
> - `misc/docs/RULES_CHECK.md`: one new section for the two states (decision 8). Nothing else in the file.
> - `misc/docs/TODO.md`: decision 4's finding and any new finding, each in an existing entry if one fits. Nothing else in the file.
>
> Files outside the repo go in `D:\Documents\BGA Studio\`, with names starting `p2-1-`. Put scripts and the scratch clone in `D:\Documents\BGA Studio\p2-1-harness\`. You may read and copy from `p1-10-harness\`, `p1-9b-harness\` and `p1-8-harness\` in that folder; don't change anything in them.
>
> **Git:**
> - No code is committed in this session. At the end, the whole change (both commits' worth) is in the working tree, uncommitted, with nothing staged. The two new files stay untracked (no `git add`, no `git add -N`). Build every diff in the scratch clone, so the diffs include the new files. Session 2 makes the code commits after my Studio playtest.
> - The only commit is the `docs:` commit of §10, staged by explicit path, made and pushed on my approval of the docs.
> - `git stash list` shows `stash@{0}: On main: superseded by handoff` (old P1.8 files). Leave it alone.
>
> No deploy and no Studio file operation (I do both), and nothing on the BGA Production site. No installs without my confirmation (PHP 8.4 CLI is available; node is not). Anything outside this grant needs my explicit go-ahead.
>
> **Model and effort:** this session runs on Opus 5.5 at High effort. Record both in the entry.
>
> **Working rules:**
> - The working copy is CRLF and the index LF (`core.autocrlf` is on). `dbmodel.sql` is LF in the working copy: never check it out, restore it or reset it.
> - Edit existing files by script with exact-match checks (each old text must occur exactly once), keeping each file's line endings. Write the two new files with CRLF in the working copy and a final newline; their diffs are LF.
> - `git diff`: put `--output=<file>` before any `--`, and never use a `>` redirect for a diff.
> - Cite line numbers with the version they are at. Lines in this prompt are at HEAD `711ba8f`. Check every line and range I give against the file. Record each one that's wrong in the entry, in a list titled "Where the readings and the code differ".
> - Count calls with PHP's tokenizer (`token_get_all`), not `grep -c`.
> - Tag what you haven't seen as UNVERIFIED and what you reasoned as [inferred].
> - After every PHP edit, run `php -l` on the changed and new PHP files and `php misc/tests/technique_matching.php modules/php/Game.php`.
> - The new files use `declare(strict_types=1);`, as the States doc's example does. Check that every call they make passes the types its callee declares under strict types.
>
> ## 2. Read first
>
> - `misc/docs/progress.md`: P1.10's two entries, "2026-12-01 … in progress, session 1" (its prompt, message 1, is the model for this one) and "2026-12-01 … done" (its U17 probe records show how probe outcomes are tabled).
> - `misc/docs/MIGRATION_PLAN.md`:
>   - §1.1 (`states.inc.php` vs State classes, about lines 122–145), including its [unverified] list and "Check (P2.1)";
>   - §1.7 and its table, the U4, U5 and U6 rows (about lines 250–252);
>   - §2.1 (rules for every step) and §2.2 (S-smoke);
>   - "Phase P2" (about lines 788–817): the shared shape, the steps table, "Repros";
>   - §3.1, the `States\*` and `States\Traits\*` rows;
>   - §5 (server port and rules checking, about line 1387);
>   - §9.4 (about line 1834): claude-code-bga's claim that transition names "die" with State classes.
> - `misc/docs/PROCEDURES.md`: "Playtest lists" and "Commits"; `misc/docs/BGA_PITFALLS.md`: "Studio file hygiene".
> - `misc/docs/RULES.md`: p. 5 (Set Up, steps 9 and 15) and p. 15 (Phil); `misc/docs/RULES_CHECK.md` for its layout.
> - The framework docs:
>   - `misc/docs/bga/current/game-files/State classes_ State directory - Board Game Arena.md`, all 643 lines, especially: the example (:18–71), name, type and descriptions (:75–209), transitions (:211–238), `onEnteringState` and its return values (:335–399), `act*` and the fallback to `Game.php` (:401–420), `zombie` (:459–483), single vs multiple active (:588–602), "Migrating for states written in states.inc.php and Game.php" (:621–643);
>   - `misc/docs/bga/current/game-files/Main game logic_ Game.php - Board Game Arena.md`, "Actions (autowired)" (about line 781);
>   - `misc/docs/bga/current/studio/Tools and tips of BGA Studio - Board Game Arena.md`, "Zombify a player" (:63–65);
>   - `misc/docs/bga/current/studio/Studio logs - Board Game Arena.md`.
> - `_ide_helper.php`: `namespace Bga\GameFramework\States` (`PossibleAction`, `GameState`, about lines 91–150), `StateType` (about 154), and in `GamestateMachine`: `jumpToState` (about 872), `nextState` (about 933), `state()` (about 1035, deprecated), `getCurrentMainState` (about 1161), `runStateClassZombie` (about 1188); the `zombieTurn` note (about 2253–2267).
> - `bga-framework.d.ts`, `performAction` and its `params` (about lines 395–405).
>
> ## 3. My decisions for P2.1
>
> 1. **Scope and shape.** Two State classes in `modules/php/States/`, namespace `Bga\Games\FirstAscent\States`, each extending `Bga\GameFramework\States\GameState`, with the constructor shape of the States doc's example (`protected Game $game`). Class names are the legacy names in PascalCase: `CharacterSelection`, `NextCharacterSelect`. Each passes, from today's array entry:
>    - the same `id` and `type` (`StateType::ACTIVE_PLAYER` for 2, `StateType::GAME` for 3);
>    - `name:` the legacy name (`'characterSelection'`, `'nextCharacterSelect'`), because the client and the debug functions switch on it;
>    - `description` and, for 2, `descriptionMyTurn`, as the same `clienttranslate(...)` strings, character for character;
>    - `transitions` with the same names and the same numeric ids (no `::class` values);
>    - `updateGameProgression: true` for 3 only.
>    
>    Entries 2 and 3 are removed from `states.inc.php`. State 1 (`"" => 2`) and every other state stay byte-identical. **Stop rule:** if the reading finds anything that names state 2 or 3 in a way this shape would break (a `jumpToState`, a state-type or name check, a `possibleactions` read), stop and report before writing code.
> 2. **Delegation: the `Game` bodies keep their transitions.**
>    - `CharacterSelection::actConfirmCharacter(#[IntParam(min: 0)] int $character, int $activePlayerId): void`, with `#[PossibleAction]`, calls `$this->game->actConfirmCharacter($activePlayerId, $character)` and returns nothing.
>    - `NextCharacterSelect::onEnteringState(): void` calls `$this->game->stNextCharacterSelect()` and returns nothing.
>    - `Game::actConfirmCharacter` (`Game.php:892`) and `Game::stNextCharacterSelect` (`:5613`) keep their names, signatures, attributes and `nextState(...)` calls (`:958`, `:5619`, `:5689`). The States doc says to remove `nextState` only when a method returns a redirection; these return nothing.
>    - No `getArgs` in either class: state 2 has no `args` today. Confirm from the stub that `GameState` requires none.
> 3. **The zombie port.**
>    - Move `zombieTurn`'s bookkeeping (`Game.php:6569–6574`: add the player to `zombie_players`, notify `addZombie`, save the global) into a new public method `Game::addZombiePlayer(int $playerId): void`, with `$active_player` renamed `$playerId` and nothing else changed. `zombieTurn` calls `$this->addZombiePlayer($active_player);` in their place.
>    - Remove the `case 'characterSelection':` block from `zombieTurn` (`:6579–6585`, with the blank line after it).
>    - `CharacterSelection::zombie(int $playerId): string` calls `$this->game->addZombiePlayer($playerId)`, then ports that case's body (`:6580–6583`, with `$this->` → `$this->game->` and `$active_player` → `$playerId`), and ends `return 'zombiePass';` instead of calling `nextState`. The returned transition name is deliberate: it is the documented form for `zombie()`, and it tests §9.4's "transition names die" claim, which nothing else in P2.1 tests. If stop A shows it fails, the fallback is `$this->gamestate->nextState('zombiePass')` with no return value; I decide.
>    - Removing the case is also deliberate: it makes U5 observable (§6).
>    - Report the moved lines as a residual diff (`MIGRATION_PLAN.md` §2.1, "Verbatim moves"): the helper against `:6569–6574`, the class's port against `:6580–6584`.
> 4. **The last name call in a state function.** In `stNextCharacterSelect`, `'player_name' => $this->getActivePlayerName(),` (`Game.php:5673`, in Phil's second private `confirmSummitBeta` notification) becomes `$this->getPlayerNameById(intval($this->getActivePlayerId()))`, the same value by P1.8's method. A game state has no `$activePlayerId` magic parameter (States doc :342). Check by script, as P1.8–P1.9b did, that no `nextState` or other change of the active player can run before that line on its path. **A finding for `TODO.md`, "Server bugs", no step assigned; don't fix it:** that value is the active player's name, which is not Phil's unless Phil chose last. The notification's message is empty and `notif_confirmSummitBeta` (`firstascent.js:10304`) never reads `player_name`, so nothing shows it [inferred; confirm]. The other two calls (`:5726` in `stNextDraw`, `:6523` in `stPreGameEnd`) stay for their own P2 steps.
> 5. **Two code commits**, in this order:
>    1. `struct:` the two State classes, entries 2 and 3 removed from `states.inc.php`, `addZombiePlayer`, and the `characterSelection` case moved out of `zombieTurn` (decisions 1–3).
>    2. `struct:` decision 4's name line.
>    
>    No `fix:` commit.
> 6. **Stop A** runs on commit 1's state and probes U4, U5 and the fallback part of U6 (§6). For each probe, before the list goes out, write a table of every outcome you can foresee and, for each, which readings it rules out and what follows. A probe whose outcomes can't tell its readings apart must be redesigned, not sent.
> 7. **Testing:** the static checks with a mutation test (§7), stop A, and the playtest at stop B (§9). No harness of the P1.6–P1.9 kind: no action's input values change; confirm it. **No replay check (F13):** confirm from the diff that no notification, and no notification argument's value, changes. **No existing-table check** (D12). A fresh table everywhere.
> 8. **The rules check** (`MIGRATION_PLAN.md` §5, D11), records only, no logic change: one new `RULES_CHECK.md` section for `characterSelection` and `nextCharacterSelect`, covering the states' own entry, exit and args, against `RULES.md` p. 5 (Set Up) and p. 15 (Phil). Record only deviations and silent areas (for example: the order of character selection, `activePrevPlayer`, `Game.php:5617`; when Phil's 2 Summit Beta tokens are dealt; a zombie's character set to `'0'`), each with the next free `R-n`, status OPEN. Don't settle any of them; put each question for me in your report.
>
> ## 4. Facts gathered by the design discussion (recheck them)
>
> These were read at `711ba8f`, not run. Check each one, and say in the entry where you agree and where you don't.
>
> - **`states.inc.php`:** state 2 at `:27–34` (`activeplayer`; descriptions `'${actplayer} must choose a character'` / `'${you} must choose a character'`; `possibleactions` `array("actConfirmCharacter")`; transitions `"confirmCharacter" => 3, "zombiePass" => 3`; no `args`, no `action`). State 3 at `:36–43` (`game`; description `""`; action `stNextCharacterSelect`; `updateGameProgression` true; transitions `"nextSelection" => 2, "drawAssets" => 10`). State 1's transition is `"" => 2`; `setupNewGame` returns nothing.
> - **`Game.php`:**
>   - `actConfirmCharacter` `:892–959` (`nextState('confirmCharacter')` `:958`); `stNextCharacterSelect` `:5613–5691` (`activePrevPlayer` `:5617`, `nextState('nextSelection')` `:5619`, `getActivePlayerName` `:5673`, `nextState('drawAssets')` `:5689`); `zombieTurn` `:6567`, its bookkeeping `:6569–6574`, the `characterSelection` case `:6579–6585`.
>   - `setupNewGame` sets only `name` in `player_names_and_colors` (`:79–85`); `color` and `character` are set by `actConfirmCharacter` (`:906–909`) or by the zombie case. So after a zombie in state 2, `character` is `'0'` if the ported code ran, and absent if `zombieTurn`'s `default` branch ran [inferred; confirm, and predict what an absent `character` does in `stNextCharacterSelect`'s Phil loop (`:5622` onward; it skips zombies at `:5625`) and in the client's `updatePlayerNamesAndColors` handling].
>   - `getAllDatas` reads the deprecated `$this->gamestate->state()` at `:835` and `:839`, which F5 in `characterSelection` will run against a class state.
>   - Nothing calls `actConfirmCharacter` or `stNextCharacterSelect` from inside the class (tokenizer: 1 occurrence each, the definition).
>   - Tokenizer counts: `getActivePlayerName` 3 (`:5673`, `:5726`, `:6523`), `getPlayerNameById` 66, `nextState` 118, `zombieTurn` 1.
> - **`UtilTrait.php`:** `getGlobalVariable` (`:47`) and `setGlobalVariable` (`:34`) have no visibility keyword, so they are public. Four debug functions check the state name with `getCurrentMainState()->name`: `debug_setAvailableCharacters` (`:942`), `debug_setSharedObjectives` (`:1076`), `debug_stackPersonalObjectives` (`:1170`), `debug_redrawStartingSpread` (`:1290`).
> - **`_ide_helper.php`:** `States\GameState` declares no abstract method; `getPlayerColorById` is `final public` (about line 1691).
> - **The client** (`firstascent.js`): `characterSelection` cases at `:1852`, `:2428`, `:2581`; `onSelectCharacter` gates on `this.checkAction('actConfirmCharacter')` (`:3037`), which reads the state's possible actions; the send is `this.bga.actions.performAction('actConfirmCharacter', { character : character })` (`:3129`). For a class state the client learns the possible actions from the `#[PossibleAction]` methods (States doc :405) UNVERIFIED. `performAction(` 26, `this.checkAction(` 2, `ajaxcall(` 0.
> - **The fallback:** the States doc says an action a class state doesn't declare falls back to a `Game.php` method of that name, "for actions that can be triggered at any state" (:417). So in class state 2, any public `Game::act*` may be callable UNVERIFIED. U6 (`MIGRATION_PLAN.md`, about line 252) assigns this to P2.7; stop A probes it now, record only.
> - **U4 coverage:** P2.1 can show setup's state 1 → 2 (array to class), 2 ↔ 3 (class to class, by `nextState` names inside delegated bodies), 3 → 10 (class to array) and, through `zombie()`, a returned transition name. It can't show array → class for an ordinary state; that comes in P2.2. State 3 is a game state, so "F5 inside each" applies to state 2 only. Record both in the entry and the plan.
> - **Bundling:** whether Studio's bundle includes `modules/php/States/*.php` (a subfolder of `modules/php`) is UNVERIFIED (`BGA_PITFALLS.md`, "Studio file hygiene").
> - **Blobs at HEAD** (LF), and the expected working copy (CRLF):
>
>   | File | Blob | CRLF bytes | Newlines |
>   |---|---|---|---|
>   | `modules/php/Game.php` | `672c55bafb19d7b4145bc919b324bdab1a6ff1be` | 362,106 | 6,672 (no final newline) |
>   | `modules/php/UtilTrait.php` | `881d21a56b04444f26d0b6a342f6826c39c051f7` | 79,738 | 1,594 (no final newline) |
>   | `states.inc.php` | `d9b258d01626a9530ce35853a49fa194f5423943` | 15,746 | 324 |
>   | `firstascent.js` | `31265c752a3f55fcd6d93495ed5efffcca58f2ef` | 738,939 | 13,481 (no final newline) |
>   | `misc/docs/RULES_CHECK.md` | `79418a848cb203220e1dd37944da054f71c7fdf9` | 10,948 | 123 |
>
> - **Expected after commit 2** [inferred; recount]: `getActivePlayerName` 2, `getPlayerNameById` 67, `nextState` 117 in `Game.php` (the removed case's call), none in the new files; `firstascent.js` and `UtilTrait.php` unchanged; `states.inc.php` without states 2 and 3 and otherwise identical. If a count differs, explain why before going on.
> - **Still UNVERIFIED from earlier steps:** F3, F2, the steal's entry for an empty `tucked_card_type`, that an empty list arrives as an absent key, and what triggers the same-state re-entry (D5, U18). P2.1 doesn't reach them.
>
> ## 5. Start check, the reading, and the change
>
> ### 5.1 Start check (read-only)
>
> - `git fetch origin`. HEAD should be `711ba8feabc90c50f37f1bf3aa1ffd781f1993ef` (`docs: P1.10 done (two code commits, U17 settled by three Studio probes, closing docs)`), with parent `ed40f16`, level with `origin/main`. Nothing is staged, and the working tree is clean (no untracked files under `modules/`).
> - The working-tree blobs (`git hash-object`) and CRLF sizes of §4's table.
> - `dbmodel.sql`: LF, 2,130 bytes.
> - Tools: PHP version, `core.autocrlf`, and which `p1-*-harness\` folders exist in the work folder.
> - If anything differs, stop and report. Otherwise go on to §5.2 without waiting.
>
> ### 5.2 The reading (before any code; decision 1's stop rule)
>
> Read the docs and code, and record the results in the entry with line numbers:
> - **Every reference to states 2 and 3** in the code (ids, names, transitions, `jumpToState`, `debug_goToState`, `state()` and `getCurrentMainState()` reads), and what each needs from the class.
> - **The class shape:** each constructor argument against §2's docs and the stub, and anything the docs require that §3 doesn't say (for example, whether `zombie()` is mandatory, its signature, and what a `string` return does).
> - **Decision 2:** how the framework autowires a class's `#[PossibleAction]` method (parameter names, the `IntParam` attribute, the magic `$activePlayerId`), and that the client's `character` argument reaches `Game::actConfirmCharacter` as the same `int` it does today.
> - **Decision 3:** every path into `zombieTurn` and its `characterSelection` case today, and what the framework calls for a class state (`runStateClassZombie`).
> - **Decision 4:** the path-check of the name line, and the client's use of that notification's arguments.
> - **Decision 6:** for each probe, the outcome table.
>
> **Stop and report**, before writing code, if decision 1's stop rule fires, or a fact in §4 is wrong in a way that changes the change. Otherwise go on.
>
> ### 5.3 The change
>
> 1. Write commit 1's state, and keep a snapshot of it in `p2-1-harness\state1\`. Then stop A (§6).
> 2. After my stop A review, write commit 2's state.
> 3. Keep everything else byte-identical to HEAD.
>
> ## 6. Stop A (U4, U5 and the U6 fallback probe)
>
> After commit 1's change:
> - Write `p2-1-smoke.diff` (from the scratch clone, so it includes the new files) and a smoke list, `p2-1-smoke-v1.md`, following `PROCEDURES.md`'s "Playtest lists".
> - **G1:** the files to deploy (`states.inc.php`, `modules/php/Game.php`, and the new folder `modules/php/States/` with its two files), each with its size and editor lines, then the banner line, verbatim. No Studio cleanup (nothing is deleted).
> - **One new table, 3 players, no spectator.** What it must show:
>   1. **Launch (U4):** the table launches into `characterSelection`. If it doesn't, the report asks for the address it lands on, the page's text and the "BGA request&SQL logs" lines for the table, and the list stops there.
>   2. **The U6 fallback probe,** in `characterSelection`, before anyone chooses: one console call of an action that `Game.php` has but state 2 doesn't declare, sent with `{ checkAction: false }` (`bga-framework.d.ts`) so the client doesn't block it. You choose the action and its arguments so that "refused as not possible now", "ran" and "failed on its arguments" are told apart, and so that a run does no harm a fresh table can't absorb. Give me the exact console line to paste and what to copy back.
>   3. **Character selection (U4):** the first chooser clicks a character (the report asks for any message in the title bar or a popup) and confirms; F5 in that tab and in one other tab during `characterSelection`; a debug function that checks the state name (for example `debug_setAvailableCharacters`) succeeds there.
>   4. **The zombie (U5):** on their turn in `characterSelection`, one player quits for real (Tools doc :63–65, friendly mode). Selection goes on to `drawAssets`. The report asks for what shows whether the class's `zombie()` ran (the zombie's `character` and `color` in the `updatePlayerNamesAndColors` notification, or whatever your reading finds more direct); tell me exactly where to read it.
>   5. **The Rack Up draws (U5, array side):** the remaining players draw; the zombie's turn in `drawAssets` passes on its own.
> - Report §5.1, §5.2's results (with the outcome tables), the change so far and the smoke list, then wait. I'll review, run the list, and send my results and the consoles. On any outcome outside your tables, or an error, stop and report; I decide.
>
> ## 7. The static checks
>
> At each commit state (stages 1 and 2), by script:
> - **The file set:** after stage 1, exactly `states.inc.php`, `modules/php/Game.php` and the two new files differ from HEAD; after stage 2, the same four.
> - **`states.inc.php`**, loaded in PHP and compared with HEAD's, state by state: exactly states 2 and 3 are gone; every other key, value and order is unchanged. Textually, the file equals HEAD with those two blocks (and the blank line after each) removed.
> - **The classes against the removed entries:** a script that reads each class's constructor arguments (with the `_ide_helper.php` stubs or by parsing) and compares id, type, name, descriptions, transitions and `updateGameProgression` with HEAD's array entries. Every transition target is an existing state id.
> - **`Game.php`** equals HEAD with exactly decision 3's edits (stage 1) and decision 4's line (stage 2), shown as a residual diff.
> - **The mutation test:** mutants that each change one class argument (a transition target, a transition name, a description character, the name, the type), drop `#[PossibleAction]`, change the zombie's returned transition, or leave the case in `zombieTurn`. Every mutant must fail a check; report killed/total.
> - **The counts** of §4's "Expected after commit 2".
>
> ## 8. Diffs and messages
>
> After stage 2, in the scratch clone (from HEAD `711ba8f`): `p2-1-classes.diff` (commit 1), `p2-1-names.diff` (commit 2), `p2-1-all.diff`, each with its SHA-256, and `p2-1-msg-1.txt`, `p2-1-msg-2.txt`. Check that the two diffs apply in order to HEAD and give the working tree's blobs (the new files included).
>
> ## 9. Stop B (the playtest list)
>
> Write `p2-1-playtest-v1.md` for the final code, following "Playtest lists". The plan's playtest for P2 is: walk through every converted state, including F5 inside each, and zombify a player in one converted active state. Keep only what can show a difference stop A didn't already show on commit 1's code; include Phil (character 8) chosen in `characterSelection`, so decision 4's line runs, with the steps the list needs to reach it. Report the list and wait for my results.
>
> ## 10. The docs and the `docs:` commit
>
> After my stop B results:
> - **`progress.md`:** a new entry at the top, "YYYY-MM-DD (P2.1, characterSelection and nextCharacterSelect as State classes: in progress, session 1)", in the shape of P1.10's session 1 entry: the state at the end of the session (HEAD, the working tree, blobs and sizes, the expected Studio sizes), the grant and decisions (pointing to message 1), the reading, "Where the readings and the code differ", the outcome tables and stop A's results, the static checks, the diffs and messages, the playtest results with deviations, the rules check, findings, and what session 2 does. **Quote my messages to this session in full, and only mine** (none of your reports). Message 1 is this prompt.
> - **`MIGRATION_PLAN.md`:** a "P2.1 status" line under "Phase P2" (in progress, session 1, with what stop A and stop B showed); the U4 and U5 rows of §1.7's table and §1.1's [unverified] list, with dated notes of what P2.1 showed and what it couldn't (array → class for an ordinary state, left to P2.2); the U6 row, a dated note of the fallback probe's result only. No other plan edits.
> - **`RULES_CHECK.md`** (decision 8) and **`TODO.md`** (decision 4's finding and any new one).
> - Show me the docs diff and wait. On my approval, commit the docs by explicit path and push, only if all of these hold: the commit touches exactly the expected docs files; its diff equals the reviewed diff (SHA-256); its parent is `711ba8f`; `git status --short` shows only the code change of §5.3 (the two code files modified and `modules/php/States/` untracked); `origin/main` hasn't moved since the start check.
>
> Finally, make sure `misc/docs/progress.md` holds this session's entry as described above, so the next session can pick up from it.

**Message 2: the start check** (2026-12-01)

> Agreed. The CRLF size for misc/docs/RULES_CHECK.md was the design discussion's assumption, not a fact: the blob and newline count match HEAD, and the working copy is LF (i/lf w/lf), as are RULES.md, UX_CHANGES.md and FREEZE_INVESTIGATION.md.
>
> - Record it under "Where the readings and the code differ": expected 10,948 CRLF bytes, actual 10,825 LF bytes, blob 79418a84… as expected.
> - Keep RULES_CHECK.md LF when you add decision 8's section, as the working rules say (keep each file's line endings). Before editing any other docs file, check its working-copy line endings the same way.
> - Go on with §5.2's reading now. Stop at the §5.2 stop rule or at stop A, as the prompt says.

**Message 3: stop A review** (2026-12-01)

> The smoke list v1 is approved as written, including actRest for the S2 probe. I'll deploy G1 and run it, then send my results and the consoles. Wait until then.

**Message 4: stop A results, the stop B list's shape, and a grant extension** (2026-12-02)

> Stop A results: D:\Documents\BGA Studio\p2-1-smoke-v1-results\ (p2-1-smoke-v1-results.txt and three consoles: IndianaScones1 = W, IndianaScones2 = X, IndianaScones0 = Z; table 1016873). Read them against your U4, U5 and U6 tables and record them in the entry.
>
> - U4 and U5: record what the results show against your tables.
> - S2 (U6) did not run: the console's context was "top", not the game frame, so gameui was undefined and no request was sent. That cause is mine, stated in my results file; record it as my statement, not as an inference. The same slip caused the first "gameui is not defined" in S5. U6 is still open.
> - W's draw count in S5 isn't in my results. Record it as not seen; no follow-up needed.
>
> Go on to commit 2's state (decision 4), the stage 2 checks, the diffs and messages (§7, §8), then stop B.
>
> In the stop B list, put the U6 probe first, as its own short table: a fresh table with any number of players, launch, the S2 probe with the same outcome table, then close the table. The main playtest table follows as a separate table. In "Before you start", add: before pasting any console command, select the game frame in the Console's context dropdown (not "top"), in that tab.
>
> Grant extension: you may also edit misc/docs/PROCEDURES.md, one line under "Playtest lists", "Before you start": the console-context rule above, in my words: "Before pasting a console command, select the game frame in the Console's context dropdown, not 'top'." Nothing else in the file. Note in the entry that this is the second time the slip happened (P1.3's T1 was the first).

**Message 5: stop B review** (2026-12-02)

> Playtest list v1 is approved as written. I'll deploy G1 and run tables A and B, then send my results and the consoles. Wait until then.

**Message 6: stop B results and the docs request** (2026-12-02)

> Stop B results: D:\Documents\BGA Studio\p2-1-playtest-v1-results\ (p2-1-playtest-v1-results.txt and four consoles: table A 1015993, A-IndianaScones1 = W, A-IndianaScones0 = Z; table B 1018993, B-IndianaScones0 = W, B-IndianaScones1 = Z). Read A1 against your U6 table and table B against decision 4, and record both in the entry.
>
> Points to record as they are:
> - A1: record what the logs show. In the U6 row and the entry, say what was shown (actRest refused in characterSelection, a class state, before its body ran) and keep the States doc's "any state" fallback, and what qualifies a method for it, UNVERIFIED for P2.7. Don't conclude that the fallback is closed in general. Also record that the refusal reached the client as HTTP 500 and a generic "The server reported an error.", because checkAction: false skipped the client's check.
> - W's console for table A shows "gameui is not defined" once before the call worked: the console-context slip happened again on the first try, though the list had the rule. Record it briefly. The PROCEDURES.md line stays as approved.
> - I copied the actRest and [notice] lines from "BGA request&SQL logs", not every line for table A (about a hundred). That was my judgment; record it briefly, no follow-up.
>
> Go on to §10: write the docs (progress.md, MIGRATION_PLAN.md, RULES_CHECK.md, TODO.md and the one PROCEDURES.md line), then show me the docs diff and wait.

**Message 7: docs review, one correction and the rules answers** (2026-12-02)

> Docs review: one correction and my answers to the rules items. Make them, then send me p2-1-docs-v2.diff and wait.
>
> 1. The value of player_name at stop B was not seen; nothing shows it. Phil chose first, so it would have been Z's name: that is inferred from the code. Fix it in three places:
>    - progress.md, table B bullet: "Phil chose first, so the line's value was Z's name, the case of decision 4's finding; nothing showed it." → "Phil chose first, so the line's value would have been Z's name, the case of decision 4's finding **[inferred]**: the value itself was not observed (nothing shows it)."
>    - progress.md, "Findings": "Seen at stop B (Phil chose first). Nothing shows it." → "Reached at stop B (Phil chose first), so the value would have been Z's name **[inferred]**; not observed, since nothing shows it."
>    - TODO.md: "Seen in P2.1's stop B (table 1018993): Phil chose first, so the value was the other player's name." → "Reached in P2.1's stop B (table 1018993): Phil chose first, so the value would have been the other player's name **[inferred]**; the value itself was not observed."
>
> 2. My answers to the rules items, dated 2026-12-02. Record each as my answer in RULES_CHECK.md.
>    - R-11 (order) and new R-15 (which characters are offered): The rulebook is unspecific about a method of choosing a character, leaving it up to the players. But a strictly enforced version must choose a method of character selection. In consultation with me, Garrett and Kate decided on a system where there will be one more character drawn than players, and players will choose their characters in reverse turn order. The BGA version is meant to simulate the in-person version: two characters from the same mat can't be offered, because then one person could choose, say, Rope Gun and another Free Soloist, which is impossible because they share the same mat. Both ACCEPTED. R-15 goes after R-14 in the "Character selection" section. Rules: p. 5, Set Up step 9, "Each player selects a Character Mat." Code: pickAvailableCharacters (Game.php:516–528, at 711ba8f): player count + 1 characters, one random side of each of that many random mats. Say that it is setup's code (state 1), recorded here because it decides what state 2 offers.
>    - R-12 (the first player): the first player is chosen randomly. Add the code facts: starting_player is player_no 1 (Game.php:122); player_no is assigned at random when the table is created (Game.php doc:949); in a rematch BGA rotates the order instead (gameinfos.inc.php, disable_player_order_swap_on_rematch false; gameinfos doc:89). ACCEPTED.
>    - R-13 (Phil's tokens): Phil should be dealt his two Summit Beta tokens immediately when he is chosen, after he gains his personal objectives (in actConfirmCharacter, where the objectives are dealt, about Game.php:914–921 at 711ba8f). The code mistakenly gives them when everyone has confirmed their characters. Status: ANSWERED. Fix in P5.2 (d), in its own fix: commit; then FIXED in `<commit>`. Add a TODO.md entry under "Server bugs" for it, fix in P5.2, pointing to R-13. No plan edit.
>    - R-14 (a player who leaves): there's nothing in the rulebook about a player who leaves early, and BGA's standard is to let the player leave with minimal disruption to the remaining players. The current handling does that. ACCEPTED.
>    - Choose the outcome labels yourself, to fit the file's existing labels.
>    - Update every place that summarizes the rules check: the entry's rules-check paragraph, status table and findings, and the plan's P2.1 status line. The new wording is R-11 to R-15; R-11, R-12, R-14 and R-15 ACCEPTED; R-13 ANSWERED, fix in P5.2. Drop the entry's sentence "Not recorded … for Jonathan, whether it wants an item".
>    - Quote this message in the entry as message 7, like the others.
>
> With v2, report its SHA-256 and stat, and confirm by script that v2 differs from v1 only by these edits. The commit and push wait for my approval of v2, under the conditions of §10.

