# UX changes register

The register of proposed and decided UX changes (decision D10, 2026-10-21; format from `MIGRATION_PLAN.md` §12). UX and usability decisions belong to Jonathan and Garrett (`DECISIONS.md`, "People and ownership"). Claude helps discuss and implement them, and never decides one.

## Scheduling rule (D10)
- The migration (P0–P7) is parity only. Only *decided* items enter the plan, and they are implemented in P8 as separate `ux:` commits, each with its own playtest.
- Exceptions, which are not UX items:
  - D6's failure message (P4.2);
  - fixes for visible `TODO.md` bugs (for example T6), which stay in their slices as `fix:` commits;
  - the D8 component adopted during the migration (PlayerCounter/TableCounter; Zone was the second until P5.5, which fixed T25 without it).
- If a decided item would change a component's structure, the owning slice notes it in the entry's "Affected component" field, so the component doesn't block the item later. The item itself is still implemented in P8.
- An urgent item goes through the legacy hotfix path (`MIGRATION_PLAN.md` §10) instead.

## Entry fields
- **Id** `UX-n` and the date.
- **Source:** private playtest, BGA review, Garrett, or Jonathan.
- **Observation and proposal.**
- **Decision:** who decided, and when.
- **Status:** proposed → decided → scheduled (step) → done (commit), or rejected.
- **Affected component or slice.**
- **Before and after.**
- **Playtest check.**

## Entries

UX-1 to UX-5 were moved here from `TODO.md` on 2026-10-21 (Q-P1). Moving them decides nothing about them. They were first recorded in `TODO.md` on 2026-10-09; the dates of the BGA reviews aren't recorded. The "Affected component" lines are guesses from the component map in `MIGRATION_PLAN.md` §3.2 **[inferred]**.

### UX-1 Tooltip positioning
- **Date:** 2026-10-09 (first recorded in `TODO.md`); moved here 2026-10-21.
- **Source:** BGA review (Ian). Studio Guidelines B.1.
- **Observation and proposal:** the bottom-left tooltip can still overlap the BGA footer. Please constrain tooltips within the usable game/page area.
- **Decision:** none.
- **Status:** proposed.
- **Affected component:** tooltips (`core/Tooltips.js`, P5.13) **[inferred]**. **P5.5 (2026-12-23):** not blocked. The Pitches' tooltips on the board go through `Board.updateTooltip` (`components/Board.js`), and those in the log call the same `Utils.pitchTooltip`, which uses the framework's `addTooltipHtml`.
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

### UX-2 Round information in the Action Bar
- **Date:** 2026-10-09 (first recorded in `TODO.md`); moved here 2026-10-21.
- **Source:** BGA review (Ian). Studio Guidelines A.2.
- **Observation and proposal:** round information should not be permanently displayed by modifying/hacking the Action Bar layout. Persistent round/state information belongs in the game area if needed.
- **Decision:** none.
- **Status:** proposed.
- **Affected component:** the status bar (`core/StatusBar.js`, P5.1) **[inferred]**.
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

### UX-3 Refresh and continuity
- **Date:** 2026-10-09 (first recorded in `TODO.md`); moved here 2026-10-21.
- **Source:** BGA review (Ian). Studio Guidelines F.2.
- **Observation and proposal:** the game can become stuck in situations where the interface does not refresh properly. The reviewer calls this blocking. The freeze work (`DECISIONS.md`, "The freezes are the top priority") addresses the freezes themselves; what else, if anything, belongs here is open.
- **Decision:** none.
- **Status:** proposed.
- **Affected component:** notifications and animations infrastructure (P4), JS state classes (P5) **[inferred]**. P5.2 gate 2 (2026-12-15, C-8): nothing in `Characters`, `PlayerPanels` or the JS state class `CharacterSelection` blocks it (the class closes what it opened when it leaves, design rule 2). P5.3 gate 2 (2026-12-21): nor does anything in `Spread`, `Hand`, `DrawingNotifications` or `DrawAssets` (the draw's leave removes what its enter placed, and `ClientModel` holds the Spread and the hand counts to render from). P5.4 gate 2 (2026-12-22): nor does anything in `Portaledge`, `PortaledgeNotifications`, `Resting` or `SelectPortaledge` (the two leaves remove what their enters placed, and `ClientModel` holds the stack counts too).
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

### UX-4 Obvious card and deck interactions
- **Date:** 2026-10-09 (first recorded in `TODO.md`); moved here 2026-10-21.
- **Source:** BGA review (Ian). Studio Guidelines C.2. Expanded in the review message quoted at the end of this file, which also asks for usability tests with new players on desktop and mobile.
- **Observation and proposal:** make card/deck interactions obvious. If clicking cards and/or the deck is the intended action, use clear highlights, selectable states, contextual hints, or other visual feedback. Players should not have to discover valid interactions by trial and error.
- **Decision:** none.
- **Status:** proposed.
- **Affected component:** several (hand, Spread and deck, Asset Board, Portaledge, status bar) **[inferred]**. P5.2 gate 2 (2026-12-15, C-8): nothing in `Characters`, `PlayerPanels` or `CharacterSelection` blocks it (the selectable cards' look is the `popout` and `cursor` classes, set in one place, the class's enter). P5.3 gate 2 (2026-12-21): nor does anything in `Spread`, `Hand`, `DrawingNotifications` or `DrawAssets` (in the draw, the deck's and the Spread cards' `selectable` and `cursor` classes are set in the class's enter and removed in its leave). P5.4 gate 2 (2026-12-22): nor does anything in `Portaledge`, `PortaledgeNotifications`, `Resting` or `SelectPortaledge` (the stacks' + and − are placed in one method, `placeControls`, for a rest, a card's draw, the trade and Bomber Anchor).
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

### UX-5 Reference card: a resting climber lays down the meeple
- **Date:** 2026-10-09 (first recorded in `TODO.md`); moved here 2026-10-21.
- **Source:** `TODO.md`, "Planned improvements" (T31).
- **Observation and proposal:** the original note reads: "ref card says if climber rests, lay down their meeple". Its exact meaning for the digital interface isn't recorded; to be clarified when it is discussed.
- **Decision:** none.
- **Status:** proposed.
- **Affected component:** reference cards (`components/ReferenceCards.js`) **[inferred]**. **P5.5 (2026-12-23):** not blocked. The climber belongs to the `Board` component (`components/Board.js`).
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

### UX-6 A popup closes only on a click inside the game's area
- **Date:** 2026-11-09 (recorded); decided 2026-11-06.
- **Source:** Jonathan, in the replay fix (F13): in a replay, the framework's "Next move" button hid the open Portaledge before the next move drew from it (19 of the 24 `[FA animation fallback]` warnings in trial 1). BGA's UX guidelines A.4 (`bga/current/bga_ux_guidelines.md:104–110`, popups) and F.1 (`:508–516`, "No blocking popups" in replays).
- **Observation and proposal:** the click-outside listener (`utils.js:setupOutsideClickListener`) closes the open popup (the Portaledge, the climbing card, the Crimper's display and others) on any click anywhere on the page, except on the popup itself and on `#generalactions`. That includes the log, the player panels, the top bar, and in a replay the framework's replay controls.
- **Decision:** Jonathan, 2026-11-06 (his stop B2 reply). In his words:
  > I'd like to exclude clicks in the log, player panels, and top bar from closing popups in both live play and replay.

  Asked whether that means only those three regions or everything outside the game's area:
  > I agree with scoping popup-closing clicks to `#FirstAscent_table_display`.

  Asked where the live-play half goes, he accepted the design discussion's recommendation (keep the fix's change replay-only, and record the live rule here): "Your recommendation for where the live-play half goes is fine." Asked how to record it: "Decided by me is fine."
- **The rule, confirmed by Jonathan on 2026-11-09** (his review of the F13 docs diff; the wording is the design discussion's draft, which he confirmed):
  > A click inside #FirstAscent_table_display closes an open popup, unless it's on the popup itself or on #generalactions. A click anywhere outside the game's area (the log, the player panels, the top bar, and in a replay its controls) leaves it open.

  This is how the listener already reads (`utils.js:1798`, `1803–1805` now): a click on the popup or on `#generalactions` doesn't close the popup. **A slip, corrected on his confirmation:** the stop B2 reply's restatement of the rule ("only a click inside #FirstAscent_table_display, on the popup itself or on #generalactions closes a popup") had the popup and `#generalactions` the wrong way round. The slip was the design discussion's, in the reply it drafted, and session 2's `progress.md` entry copied it. Jonathan's own words, quoted under "Decision", don't have it.
- **Status:** done: the replay half in `4e82116`, the live half in P5.1 gate 2, `c009624` (2026-12-14).
  - **Replay half: done** in the F13 fix, `4e82116` (`utils.js:1799–1802` now): in a replay (`(typeof g_archive_mode !== 'undefined' && g_archive_mode) || typeof g_replayFrom !== 'undefined'`), a click that is off the popup, off `#generalactions` and outside `#FirstAscent_table_display` returns early. It is broad: the log, the player panels and the top bar are outside the element. Trial 2 (table 995807): the click test was run, and was included in "As expected" (his answer to the follow-up question 1); no popup got in the way. An in-game "replay from this move" sets `g_replayFrom`, so it gets the same exemption during a live game; no step covers it (Jonathan's decision 3, stop A2 reply).
  - **Live half: done** in `c009624` (P5.1 gate 2, its only `ux:` commit; Jonathan's decision, G2-7): `OutsideClick` applies the replay rule without its replay condition, so a click outside `#FirstAscent_table_display` leaves every popup open, live as in a replay. **Option C** (Jonathan, 2026-12-13): for the reference card's registration only, `#generalactions` counts as inside the game's area, so an action-bar click still closes the reference card. The title text and the title bar's toggles are outside the game's area and leave every popup open. Seen in P5.1 gate 2's list v2 (tables 1023800 and 1020320).
- **Affected component or slice:** `OutsideClick` (P5.1; `utils.js:setupOutsideClickListener`) **[inferred]**. Both halves depend on `#FirstAscent_table_display` (tpl:14), the root of the game's template, which P6.2 may change when it builds the layout in JS and deletes the `.tpl` (Jonathan's decision 2, stop A2 reply; extended at stop B2): the id, or what replaces it, must name the game's area.
- **Before and after:** before, any click outside the popup and `#generalactions` closes it, in live play and in replays. After: only a click inside `#FirstAscent_table_display` can close it. In a replay that is already so.
- **Playtest check:** in live play, once the live half is made: with the Portaledge open in `resting`, a click on the log, a player panel or the top bar leaves it open, and a click on an empty part of the board hides it, with the red "Show Portaledge" button. In a replay: "Next move" at a `resting` state leaves the Portaledge open (seen at the four rests in trial 2; no `selectPortaledge` state came up). Related, from `TODO.md`: "when selecting a crimper card, hitting the confirm button hides the popup" (T7, `MIGRATION_PLAN.md` §8.1), another case of the same listener **[inferred]**.
- **At the game's end** (P5.1 gate 2's playtest, 2026-12-13: table 1020320, S21): the game results tab, the default when the game ends, has no game area, so the scorecard and the opponent objectives close only with their toggles there. In the final situation's tab, a click on the board closes them.

### UX-7 "Asset card/s" in the draw title
- **Date:** 2026-12-02.
- **Source:** Jonathan, in P2.2's smoke (table 1019904, S5; `progress.md`, the 2026-12-02 P2.2 entry).
- **Observation and proposal:** the title bar of `drawAssets` read "You must draw a total of 1 Asset cards from the deck and The Spread" for a draw of one card. In his words:
  > everywhere, this titlebar message should change to "You/Username must draw a total of X Asset card/s from the deck and The Spread". In other words, a front slash should be added before the s in "cards".
- **Decision:** Jonathan, 2026-12-02.
- **Status:** decided; scheduled P8 (D10). Nothing is implemented now.
- **Affected component or slice:** state 10's `description` and `descriptionMyTurn` (`modules/php/States/DrawAssets.php:25–26` from P2.2; `states.inc.php:29–30` at `c9d4e5e`), whose `${x_cards}` comes from `argDrawAssets` (`Game.php:5268–5285` at `c9d4e5e`). They are the only title with this text: no client code sets it (`firstascent.js` and `modules/utils.js` have no "draw a total"). Other titles that say "Asset Cards" or "Asset cards" are different messages, not in this item: `firstascent.js:5304` ("Choose 2 Asset Cards") and `:5461` ("Choose 3 Asset cards from the Deck and/or Spread"), and the server's title strings at `Game.php:2557–2558`, `:2593–2594`, `:5113–5114`, `:5137–5138`, `:5326` (which already says "1 Asset card" for one), `:5425–5426` and `:5437–5438` **[inferred]**. The strings are `clienttranslate` strings, so the change is a new string for translators **[inferred]**. P5.3 gate 2 (2026-12-21): nothing in `DrawAssets` blocks it; the class doesn't set this title. Seen again (table 1025674, B5).
- **Before and after:** before, "You must draw a total of 1 Asset cards from the deck and The Spread"; after, "You must draw a total of 1 Asset card/s from the deck and The Spread", and "<name> must draw a total of X Asset card/s from the deck and The Spread" in the other tabs.
- **Playtest check:** the `drawAssets` title in the Rack Up, in a Rerack draw of 3 and in a Rerack draw of 1, in the active player's tab and in another tab, and again after F5.

### UX-8 The title of the Spread-only draw (card 57, option b)
- **Date:** 2026-12-02.
- **Source:** Jonathan, in P2.2's smoke (table 1019904, S5).
- **Observation and proposal:** after "Missed the belay" (card 57), option b ("Lose 1 Gear Card and draw a Card from The Spread"), `drawAssets` shows its usual title, "… must draw a total of 1 Asset cards from the deck and The Spread", though the draw is from The Spread only. In his words:
  > for this particular Climbing card effect, the titlebar message should read "You/Username must draw 1 Asset card from The Spread"
- **Decision:** Jonathan, 2026-12-02.
- **Status:** decided; scheduled P8 (D10). Nothing is implemented now.
- **Affected component or slice:** `argDrawAssets` (`Game.php:5271–5274` at `c9d4e5e`) sets `x_cards` 1 and `spread_draw` true when `climbing_card_info` has `spread_draw`, which `actConfirmClimbingCardChoice` sets from the card's option (`:2246`; `material.inc.php:3976`). The title itself is state 10's fixed descriptions (`DrawAssets.php:25–26`), so this title needs either a description built from an arg or a client-side title in `drawAssets`'s cases when `args.spread_draw` is true (`firstascent.js:1867`, `:2586`) **[inferred]**. The two paths into this draw: `confirmAssetsForDiscard` (`Game.php:3603–3604`) and, with Jesus Piece, `actConfirmClimbingCardChoice` (`:2870–2872`). P5.3 gate 2 (2026-12-21): those client cases are now the JS state class `DrawAssets` (`modules/js/states/DrawAssets.js`), whose enter gets `args.spread_draw`, so either way stays open. Seen again (table 1025674, B5).
- **Before and after:** before, "You must draw a total of 1 Asset cards from the deck and The Spread"; after, "You must draw 1 Asset card from The Spread", and "<name> must draw 1 Asset card from The Spread" in the other tabs.
- **Playtest check:** card 57, option b, with and without Jesus Piece: the title in the active player's tab and in another tab, after F5, and after "Undo Climbing Card" and option b again.

### UX-9 A title while the climber moves after a bail
- **Date:** 2026-12-02.
- **Source:** Jonathan, in P2.2's playtest (table 1013314, A3).
- **Observation and proposal:** in his words:
  > When bailing, there should be a titlebar message that shows while the meeple is animating that says "Moving Climber".
- **Decision:** Jonathan, 2026-12-02.
- **Status:** decided; scheduled P8 (D10). Nothing is implemented now.
- **Affected component or slice:** `notif_confirmBail` (`firstascent.js:8942`; the climber's animation from `:8962`, back to the previous Pitch or off the board when `bailed_pitch` is `'0'`, `:8956`) sets no title of its own today. Other animations set one with `this.utils.updateTitlebar(…)`, for example "Placing Rope and Climber" (`modules/utils.js:2443`). After the migration, such titles belong to P5.1's `StatusBar` (titles with an owner) **[inferred]**. **P5.5 (2026-12-23):** not blocked. The climber's move after a bail is one method, `Board.moveClimber` (`components/Board.js`), which `notif_confirmBail` awaits; a title fits just before it.
- **Before and after:** before, no title is set for the climber's move **[inferred]**; after, "Moving Climber" while the climber moves.
- **Playtest check:** a bail back to the previous Pitch and a bail off the board, watching the title bar in the bailing player's tab, then in another tab on a second bail.

### UX-10 Spectators see an opponent's objectives dealt
- **Date:** 2026-12-15.
- **Source:** Jonathan, after P5.2 gate 2's playtest (table 1026041, A4).
- **Observation and proposal:** since P5.2 gate 2's fix (C-8, `TODO.md`), a spectator's tab skips the deal animation of `notif_dealOpponentObjectives`, as after F5: a spectator's page has no objective area (`#hand_ratio` is removed for spectators), which the animation used to measure the card backs, and the throw is gone. In A4 the spectator saw the Young Prodigy slide, then no objective cards and no title about them. Jonathan asked whether spectators should see the deal as players do. Showing it would be a visible addition, not the fix.
- **Decision:** none (Jonathan's and Garrett's).
- **Status:** proposed.
- **Affected component or slice:** `notif_dealOpponentObjectives` (`modules/js/Game.js`, P5.12, Objectives): its animated branch places the card backs into `personal_objective_1_wrap` to measure them. A spectator's version needs another reference size or its own placement **[inferred]**.
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

### UX-11 No outline around the player panels' names
- **Date:** 2026-12-15.
- **Source:** Jonathan, in P5.2 gate 2's playtest (table 1026041, A8).
- **Observation and proposal:** the framework draws an outline ("glow") around some players' names in the panels, from their colour. In his words, "Generally the glow effect looks bad and should be removed." The outline also follows the player's BGA colour until F5 after a character choice (`TODO.md`, base code).
- **Decision:** none (Jonathan's and Garrett's). Jonathan suggests P8, with the look items.
- **Status:** proposed.
- **Affected component or slice:** `PlayerPanels` (P5.2; `setNameColor` writes the name's colour, the outline is the framework's) **[inferred]**.
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

### UX-12 The depth of the deck and the discard piles
- **Date:** 2026-12-16.
- **Source:** Jonathan, in P5.3 gate 1's playtest (table 1023181, B7: the Asset deck thinned to one card before a reshuffle).
- **Observation and proposal:** in his words: "The 'deck' visual effect needs to be adjusted when there are very few cards in the pile, so it doesn't (for example) appear that there are at least 3 cards in the deck when there is only one. Also, some sort of deck effect should be added when there are more than 1 card in the discard pile, but since those are face up I'm not sure yet how that should look. The same for the Climbing card discard pile."
- **Decision:** none (Jonathan's and Garrett's). Placed in P8. Jonathan will ask for a suggestion in that step, not before.
- **Status:** proposed.
- **Affected component or slice:** the Asset deck and discard pile (P5.3 gate 2's `Spread`) and the Climbing Card discard pile. P5.3 gate 2 (2026-12-21): nothing in `Spread` blocks it: `Spread` places the deck and the pile's top card at setup, and moves cards on and off them in `refill` and `deckReshuffle`. P5.7 (2026-12-26): nothing blocks it for the Climbing Card pile either. `ClimbingSlot` (`modules/js/components/ClimbingSlot.js`) owns the pile and keeps only its top card on the page.
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

### UX-13 The Portaledge stacks shown as decks
- **Date:** 2026-12-21.
- **Source:** Jonathan, in P4.1's playtest (2026-12-08; `TODO.md`, "Planned improvements"); registered by P5.4's decision G2-6.
- **Observation and proposal:** each Portaledge stack shows a single card back, whatever it holds. Show the stacks as decks, sized by how many cards are left.
- **Decision:** none (Jonathan's and Garrett's). Placed in P8, next to UX-12.
- **Status:** proposed.
- **Affected component or slice:** the `Portaledge` component (P5.4 gate 2). The counts it needs are in the payloads since P5.4 gate 1 (`portaledge_counts`). P5.4 gate 2 (2026-12-22): nothing in the component blocks it: the counts are in `ClientModel`, and `renderStacks()` is the one place that shows a stack, today by whether its count is above 0. It runs at setup and at the end of each draw.
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

### UX-14 Selecting Extra Water doesn't show that the Water is no longer needed
- **Date:** 2026-12-21.
- **Source:** Jonathan, in P5.4 gate 1's playtest (table 1022884, A5).
- **Observation and proposal:** in his words, "Extra Water can be selected, but there is no confirmation that the Water is no longer being asked for. This is an issue with the existing UI and must be ironed out during the UX changes after the migration." The token worked: the climb went through and A's Water didn't change. Show, once the token is selected, that the Pitch's Water is covered.
- **Decision:** none (Jonathan's and Garrett's). Placed in P8.
- **Status:** proposed.
- **Affected component or slice:** the `Requirements` component since P5.6 gate 2 (2026-12-25, commit `399c521`), which draws each icon from its state: with Extra Water on, the Water icons lose the red border and get the class `fulfilled`, like an icon that a laid Card pays for. Why the old page's signs didn't show in A5 wasn't traced. Nothing built in P5.6 gate 2, or in P5.4 gate 2 (2026-12-22), blocks this.
- **Related, not the same:** `TODO.md`'s item on Phil also names Extra Water. That one is about using the token after the Pitch's Confirm, when it should turn a risk into a safe climb.
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

### UX-15 A warning for a Permanent Asset token that can't be used
- **Date:** 2026-12-23.
- **Source:** Jonathan, with P5.6's decision 8 (`RULES_CHECK.md`, R-36).
- **Observation and proposal:** Bold Brit's one Gear, The Dirtbag's substitute Gear and Bionic Woman's substitute Skill must be Cards. Today the page takes a Permanent Asset token for them. When a player clicks a token that can't be used there, show a warning that says so, like "Unnecessary Asset/s selected".
- **Decision:** none (Jonathan's and Garrett's). Placed in P8.
- **Status:** proposed.
- **Affected component or slice:** the `Requirements` component, built in P5.6 gate 2 (2026-12-25, commit `399c521`). Until this is decided, the page treats such a token like any Asset that isn't needed, with today's "Unnecessary Asset/s selected" (`DECISIONS.md`, "P5.6: …", G2-6). Nothing built there blocks the warning: `coverage` (`modules/js/model/ClimbCost.js`) already says which laid Assets aren't needed, but not why.
- **Before and after:** to be written when decided.
- **Playtest check:** to be written when decided.

## Source: the BGA review message

The message that `TODO.md` quoted under "BGA review feedback", copied unchanged. Its closing list of Studio Guidelines names A.1 (layout arrangement), A.2, B.1, C.2, C.4 (sizing and responsiveness), E.1 (design for all) and F.2. Nothing in it has been turned into an entry beyond UX-1 to UX-4.

> "Dear IndianaScones0,
>
> Hello Jonathan,
>
> Thanks for the detailed reply and for trying to address the previous feedback.
>
> I want to clarify the situation because I think we are now focusing too much on individual UI techniques — for example whether a box-shadow or a “+” icon technically matches an example from the Guidelines — while the remaining issue is broader.
>
> First Ascent is still not ready for Alpha.
>
> The main problem is that the interface is still difficult to read and understand at first glance for someone who does not already know the game.
>
> The Guidelines are not intended as a checklist where complying with each individual item automatically means the overall UX is successful. A highlight can technically follow the guideline and still not be sufficiently clear once it is placed inside a visually dense interface.
>
> Regarding your specific example: the raised cards and the “+” symbol on the Asset deck are reasonable visual cues in isolation. The issue is that, in the context of the complete screen, there are many competing elements and interaction patterns. A new player still has to understand:
>
> what is currently actionable;
>
> where they should look first;
>
> what can be clicked;
>
> what is information versus interaction;
>
> what changes after an action;
>
> and how to recover if they make the wrong choice.
>
> This is why I strongly recommend that the next step is not another isolated UI adjustment based only on our written feedback.
>
> Please run usability tests with several players who:
>
> have not played First Ascent before;
>
> have not been shown how your BGA interface works;
>
> ideally have different levels of familiarity with BGA;
>
> test both desktop and mobile;
>
> and play a meaningful portion of the game, preferably a complete game.
>
> During those tests, avoid explaining the interface. Observe where they hesitate, what they try to click, what they fail to notice, when they need to read the rules to understand the UI, and when the layout or screen movement makes them lose track of what is happening.
>
> This was already recommended during the July review, specifically because several of the remaining problems are easier to identify through real player behaviour than through another developer-to-reviewer discussion.
>
> At this stage, I would particularly look for:
>
> Immediate readability: can a new player understand the important parts of the screen within a few seconds?
>
> Action discoverability: can they identify valid cards, decks and board interactions without guessing?
>
> Visual hierarchy: is the current decision more prominent than secondary information?
>
> Layout stability: does the screen remain stable instead of jumping or moving the player away from the relevant area?
>
> Mobile usability: can the complete flow be played comfortably without truncated, misplaced or oversized components?
>
> Consistency: do similar actions behave and look similar throughout the game?
>
> Recovery and continuity: can players always understand what state the game is in after an action or refresh?
>
> The latest review also still identified concrete issues with wide-screen containment, tooltip positioning, persistent round information in the Action Bar, refresh/continuity, and interaction discoverability. Those points still need to be addressed as part of this broader pass.
>
> I appreciate that a significant amount of work has already gone into the adaptation. However, after several review cycles, I think the most useful thing now is to step away from individual fixes and validate the complete experience with fresh players.
>
> Please come back with a revised version after that testing pass rather than making another small isolated change to the current interface.
>
> Relevant Studio Guidelines:
>
> A.1 — Layout arrangement
>
> https://en.doc.boardgamearena.com/BGA_Studio_Guidelines#A.1_Layout_arrangement
>
> A.2 — Action Bar
>
> https://en.doc.boardgamearena.com/BGA_Studio_Guidelines#A.2_Action_Bar
>
> B.1 — Tooltips
>
> https://en.doc.boardgamearena.com/BGA_Studio_Guidelines#B.1_Tooltips
>
> C.2 — Highlights & Glowing auras
>
> https://en.doc.boardgamearena.com/BGA_Studio_Guidelines#C.2_Highlights_&_Glowing_auras
>
> C.4 — Sizing & responsiveness
>
> https://en.doc.boardgamearena.com/BGA_Studio_Guidelines#C.4_Sizing_&_responsiveness
>
> E.1 — Design for all
>
> https://en.doc.boardgamearena.com/BGA_Studio_Guidelines#E.1_Design_for_all
>
> F.2 — Refresh & Continuity
>
> https://en.doc.boardgamearena.com/BGA_Studio_Guidelines#F.2_Refresh_&_Continuity
>
> Not ready for Alpha. A broader usability pass with new players is required before the next submission.
>
> Best,
>
> Ian"
