Machine: desktop. Repo: `D:\Documents\BGA Studio\firstascent`. Work folder: `D:\Documents\BGA Studio\`.

# P5.6 gate 2, session 1: climbing's client (the moves, and the requirement selection rewritten with the four requirement tokens)

You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. This is a new session. It runs the first half of gate 2 of slice P5.6 in `misc/docs/MIGRATION_PLAN.md` ("Phase P5", `:1031`; P5.6's row `:1068`): the client of climbing. Gate 1, the server, is done and deployed to Studio.

**This task permits code changes,** in the files listed below only. It runs under the lighter process (`DECISIONS.md:54`), plus a side-by-side comparison of the old and the new page and a browser harness with mutants. Follow `misc/docs/PROCEDURES.md`: "Step workflow", "Session conventions", "Docs and the progress log". Use `p5-6-g2-` for work-folder names.

**The gate has two sessions and one playtest.**
- **Session 1, this one:** the async hygiene, the moves, then the rewrite. It ends at a review point. **No commit in the repo, no push, no deploy, no playtest list.**
- **Session 2, a new session with its own prompt:** the other fixes, the server's refusals, the playtest list, the commits and the docs. It picks up your working tree and your notes.
- **If your context runs short, stop before commit (h),** never in the middle of it. Session 2 then starts with the rewrite.

**You may change code in these files only:**
- `modules/js/Game.js`, `modules/js/Utils.js`;
- new: `modules/js/components/Requirements.js`, `components/Trifecta.js`, `components/RiskDie.js`, `modules/js/notifications/Climbing.js`, `modules/js/states/ClimbOrRest.js`, `modules/js/model/ClimbCost.js`;
- `misc/tests/board.html`, `portaledge.html`, `drawassets.html` and `climbing.php`: only what the moved code needs, with the same cases and counts (see "What else reads the moved code");
- new, not deployed: `misc/tests/climbing.html`.

Everything else is read only, including all other PHP, `modules/js/core/*`, the `.tpl` and `firstascent.css`. If the reading finds a reason to change another file, or to change anything a player sees beyond "The listed differences" below, stop and ask.

**Docs you may edit** (left uncommitted, session 2 finishes them): `DECISIONS.md`, `TODO.md`, `progress.md`, and the new `misc/prompts/p5-6-gate-2-session-1.md` (this prompt, as sent).

Nothing on Production. No installs. `dbmodel.sql` must never be checked out, restored or reset. Leave `stash@{0}` alone. A script of yours deletes only inside its own folder in the work folder, with quoted paths.

**Why this session matters:** every climb in the game is clicked through the code of commit (h). Outside "The listed differences", players must see no change.

## Start check

HEAD is `b2fe07e` (`docs: P5.6 gate 1 done …`), level with `origin/main`. Every line number here is at `b2fe07e`. If anything differs, stop and report.

## Read first

- `DECISIONS.md`: "P5.6: two gates …" (`:536`) with G2-1 to G2-9; "A lighter step process" (`:54`); "P5.4 gate 2: …" (`:463`), the pattern for a client gate with a component, a notification class and JS state classes.
- `progress.md`: the top two entries. `BGA_PITFALLS.md`: "Client" (`:77`), above all facts (c), (d), (i) to (n); "Replays" (`:129`).
- `MIGRATION_PLAN.md`: §2.1 (`:279`), the shared shape (`:1033`) with "Client naming and shape", §3.2 (`:1210`), §4.1.1 (`:1285`; `climbOrRest`'s row `:1305`, design rule 2 `:1329`), §4.3.1's P5.6 rows (`:1439–1440`).
- `TODO.md`: `:23–28`, `:29`, `:30–41`, `:42`, `:43`, `:73–74`, `:80`, `:97–99`, `:161`, `:162–169`, `:233–240`. For session 2, so you know what to leave: `:44–48`, `:52–54`, `:108–109`, `:213`.
- `RULES.md` pp. 7, 8, 9, 11, 12 and 15; `RULES_CHECK.md`, R-19 (`:201`) and R-36 to R-39 (from `:356`). `UX_CHANGES.md`: UX-14 (`:174`) and UX-15 (`:185`).
- The server, read only: `modules/php/Rules/ClimbCost.php` whole (your reference for the rules), `Rules/Climbing.php`: `checkedInput`, `takeRisk` (`:763`), `notifyClimb` (`:609`), `climbOrRestArgs` (`:945`).
- `modules/js/Game.js`. Work from this list; don't read the file whole (10,464 lines).
  - the constructor (`:29`); `setup`: the fields (`:99–133`), The Trifecta's drawer (`:229–266`), the risk after a page load (`:664–734`), the die after a page load (`:785–797`), The Trifecta's option box (`:376–481`);
  - `climbOrRest`: enter `:1189–1223`, leave `:1517–1549`, buttons `:1613–1623`; `addTokenToPitch`: enter `:1345`, `onConfirmAssetType` `:3292–3336`, `onConfirmAddTokenToPitch` `:3338`;
  - the clicks: `onSelectPitch` `:2022`, `onConfirmPitch` `:2139`, `onConfirmBail` `:2341`, `onRest` `:2376`, the trade `:2400–2630` (`onTrade`, `onSelectTrade`, `onConfirmTradeResources`, `onConfirmTrade`), `onSelectResource` `:2632`, `onConfirmRequirements` `:2817`;
  - the tokens: `onSummitBetaBorrowedRack` `:4135`, `…Jumar` `:4230`, `…ExtraWater` `:4298`, `…Guidebook` `:4359`, `onSelectSBSkill` `:4397`, `onUndoSummitBeta` `:4555`, `onUndoSummitBetaPassive` `:4617`, `undoOnSelectResources` `:4736`;
  - the abilities: `onSelectDirtbag` `:4784`, `onSelectOverstoker` `:4896`, `onSelectCragMama` `:5061`, `onSelectBionicWoman` `:5153`, `onSelectConversion` `:5248`;
  - the registrations `:5519`, `:5520`, `:5524`, `:5526`, `:5558`, `:5605`; the handlers `riskShowAssets` `:5811`, `riskReturnAssets` `:5928`, `confirmRequirements` `:6021` with its bodies `:6026` and `:6158`, `confirmBail` `:6282`, `rollDie` `:7804`, `retractRiskDie` `:9991`.
- `modules/js/Utils.js`: `clicksOff` `:267`, `clicksOn` `:359`, `sanitizeHand` `:801`, `getCurrentPlayerResources` `:858`, `tradeEnabled` `:950`, `chooseTrifectaOption` `:1083`, `undoTrifecta` `:1192`, `toggleTrifectaTypesDrawer` `:1207`, `displayRequirements` `:1221`, `addRequirementBorder` `:1306`, `checkForRequirementBorder` `:1329`, `notif_confirmRequirements` `:1460`, `matchBoardAssets` `:1936`, `initSummitBetaToken` `:2190`, `enableSummitBetaTokens` `:2210`, `disableSummitBetaTokens` `:2357`, `resetStateOnSummitBeta` `:2376`, `discardPlayedSummitBetaTokens` `:2465`, `updateRequirementsForSB` `:2591`, `checkRequirements` `:2640`, `checkPotential` `:2769`, `checkConfirmButton` `:2883`, `enableRequirementButtons` `:2913`.
- The pattern files: `components/Portaledge.js`, `components/Board.js`, `notifications/Portaledge.js`, `states/Resting.js`, `states/DrawAssets.js`, `misc/tests/portaledge.html`.
- Node: none is installed. Use VS Code's bundled Node and headless Edge as the earlier harness folders do. Copy scripts from `p5-6-g1-harness\` (its click driver, `clicks-body.js` and `replay.php`) and `p5-4-g2-harness\`; don't change those folders.

## My decisions (2026-12-24)

G2-1 to G2-9 stand. These eleven come on top of them.

1. **The cut:** the four requirement tokens are rewritten together with the selection, in this session. **Why:** today a token works by clicking the Pitch and the cards again, so a rewrite without them would need throwaway code.
2. **The proof:** the same clicks on the old and the new page (below); the cost module equals the server's case file; the real server code accepts every climb the new page sends.
3. **The state is one plain record,** and undo takes one entry out of it and redraws. Nothing is worked out from CSS classes any more. The classes that later code reads are still set.
4. **What stays in `Utils.js`:** the icon display for Climbing Cards, the any-time tokens, `matchBoardAssets`, `tradeEnabled`, `clicksOn` and `clicksOff`. Adding a token to a Pitch (state 27) gets its own small click handler in `Game.js` until P5.8.
5. **T16** is fixed inside `matchBoardAssets`, for every caller. Session 2.
6. **`clicksOn` with a button that is gone** is fixed in `Utils.js`, in its own commit. Session 2.
7. **Phil and a requirement token after Confirm (visible):** he keeps his cards, what he ignored and his risk. He is asked again only if the token covers what he chose to risk. Today everything starts over.
8. **A Pitch's tokens leave with it (visible):** deselecting the Pitch, Rest, Trade and Undo Pitch take the requirement tokens off. Today they can stay on, and a click on one then throws.
9. **An ability button with nothing to choose is disabled (visible),** with today's disabled look.
10. **Buff Boulderer isn't asked to ignore something a token already covers (visible).**
11. **The Trifecta's options open as soon as the Pitch can be climbed (visible),** also when a token makes it so.

## Measured on today's page

I drove the real modules by clicks in a local browser and compared them with a separate calculation.

- **Plain climbs are exact:** with no Summit Beta token, no earlier climber, no Permanent Asset token and no ability button, 4,200 random games (58,800 clicks) showed no difference. So any difference there on your page is your bug.
- **With everything mixed in,** 6,048 games: the kinds of difference I looked at were the bugs in `TODO.md`, those below, and what decisions 7 to 11 change.
- **Found then, and not in `TODO.md`** (add them; the numbers are used below):
  - N1. With "Climb" or "Risk it" enabled, press the ability button, then Undo Pitch. `clicksOff('hard_off')` has noted a button that is now gone, so the next `clicksOn('hard_on')` throws (`Utils.js:391`, `:395`): a Rest is confirmed but never sent, until F5.
  - N2. After an ignore the red borders don't move. Two Gear due, one held, the unmarked Gear ignored: the other stays red, the held card counts as unneeded, "Climb" stays disabled. 269 of 2,266 random second and third ascents had such a wrong mark.
  - N3. The ignore step ends early whenever every icon left is red, also without Jumar. A second click on an icon then adds a second "Climb" or "Risk it" button.
  - N4. Before Confirm, a requirement token can't open a Pitch with two or more Assets missing: "Can't fulfill requirements" stays (T8's cause: `checkPotential` never counts the tokens).
  - N5. Undoing one token before Confirm takes the others off too. Undoing one after Confirm: Borrowed Rack and Jumar don't bring the red borders back, Extra Water leaves its icon marked as covered.
  - N6. A token can be clicked with no Pitch selected; it throws.
  - N7. `Cannot read properties of undefined (reading 'skills')`: an unneeded Permanent Skill token, or Guidebook's unneeded Skill, is laid and something is deselected. The message about unneeded Assets then disappears.
  - N8. Undo Pitch throws with an empty hand: `#assets_wrap` has no children then.
  - N9. The Trifecta's Undo leaves Confirm enabled, and the options just undone are sent.
  - N10. Crag Mama can press "Risk it" with two Skills missing without using her ability. The server refuses it.
  - N11. In state 27, deselecting The Trifecta writes "You must choose a Pitch, Rest, or Trade Assets" in the title.
  - N12. Undo Pitch in the ignore step, then Rest, then Cancel: Confirm is enabled with no Pitch selected, and throws.
  - N13. Wrong marks: a missing second Any Skill isn't red when a Permanent Skill token is held; a substitution removes the red border of another icon of its type, and its undo doesn't bring it back; The Dirtbag's substitute is red although his Permanent Gear token covers the Pitch's own Gear; deselecting a Skill can clear an Any Skill icon instead of its own type's.
  - N14. With Borrowed Rack, the Free Soloist's icons: as many are marked as the Pitch has besides its Gear, not as many as its Gear (`Game.js:4167–4184`).
- **T9** never appeared in any of these runs.

## The commits

Moves first, so each reverse map runs against clean code. One concern per commit. Build them in order in a scratch clone in the work folder, one commit each, and export one diff per commit. The repo's working tree ends as the sum of them, uncommitted.

### `struct:`

**(a) The async hygiene** (§4.3.1's P5.6 rows, effects E and O). `notif_riskShowAssets`, `notif_riskReturnAssets`, `notif_confirmOpponentRequirements`, `notif_confirmYourRequirements` and `Utils.notif_confirmRequirements`: await the steps directly, in the same order and with the same waits; the three `new Promise(async …)` and the release inside `.then` go. These, `confirmBail`, `rollDie` and `retractRiskDie` move to the promise form: six registrations. An animation that isn't awaited today stays un-awaited.

**(b) `notifications/Climbing.js`,** class `ClimbingNotifications`, `this.climbingNotifications`: `riskShowAssets`, `riskReturnAssets`, `confirmRequirements` with its two bodies and the part they share in `Utils.js`, `confirmBail`, and thin `rollDie` and `retractRiskDie`. The climber's `gamedatas.hand_assets` is replaced from the payload where today's body deletes the cards one by one. The other new post-state stays unread: `trifecta` is session 2's (T14), `personal_objectives_tracker` P5.12's.

**(c) `components/RiskDie.js`,** class `RiskDie`, `this.riskDie`: the roll, the retract, and the die shown after a page load (three copies of the face's HTML today). The scroll listener in `setup` stays.

**(d) `components/Trifecta.js`,** class `Trifecta`, `this.trifecta`: the option box and its popup (three copies of `closePopup`), the chosen options and their Undo, `undoTrifecta` (the any-time tokens and `onRest` call it), the drawer with its one row builder (three copies), and `trifecta_selections`. No behaviour change here, N9 included.

**(e) `states/ClimbOrRest.js`,** class `ClimbOrRest`, on `Resting`'s pattern, registered by name in `Game`'s constructor. The state's three cases leave the game's switches in this commit. It also takes the bail (`onConfirmBail`), `onRest` and the trade's whole click path.
- The enter adds the bar first, then runs today's case in its order; the round and the phase are for every player.
- The leave keeps today's `risky_climb` condition: after a Risk It the selection's classes stay on the page, because the next states show and read them. List every way out of the state, and compare the old leave case line by line with the new one.
- Real flows re-enter it: Undo Token, the four any-time tokens' handlers, Undo Trade, `confirmTrade`. Check them all.
- `Confirm` and the Pitches still call `Game`'s methods until (h). No field named `args` (fact (l)).
- The trade's leftover `z-index: 10` is session 2's.

### `fix:`

**(f) State 27's own click handler.** `onConfirmAssetType` binds a small handler in `Game.js` that selects and deselects a Pitch and enables Confirm, nothing else. `onSelectPitch` loses its state 27 branch and its leftover check for another climber (`TODO.md:161`). Fixes N11.

### `struct:`

**(g) `model/ClimbCost.js`,** pure, no DOM, no `game`: what `ClimbCost::fewestMissing` works out on the server, plus what the selection needs to know which laid Assets cover which icons. Input: the server's `cost` for the hex, the Pitch's own Gear, the character, whether the hex is below The Ledge, what the player holds, the tokens on. Nothing uses it yet.
- Check it against the server's case file: `php misc/tests/climbing.php --json=<path>` writes 20,000 cases, each with `missing`. All must agree.
- `cost()` folds the Free Soloist's Gear into Any Skill, so Borrowed Rack needs the Pitch's own Gear (`pitch_gear` in the cases). The page has it in `gamedatas.pitches[id].requirements.gear`, Asset tokens included.

### `fix:`

**(h) The rewrite:** `components/Requirements.js`, class `Requirements`, `this.requirements`. One commit (G2-3 allows moves and fixes together here).

It replaces `onSelectPitch`, `onConfirmPitch`, `onSelectResource`, `onConfirmRequirements`, `undoOnSelectResources`, the four tokens' click methods with `onSelectSBSkill`, the four ability methods and `onSelectConversion` in `Game.js`; and in `Utils.js` `addRequirementBorder`, `checkForRequirementBorder`, `updateRequirementsForSB`, `checkRequirements`, `checkPotential`, `checkConfirmButton`, `enableRequirementButtons`. The fields they used go too: `requirements_met`, `pitch_requirements`, `resources` (the game's; `Utils`' own `this.resources` stays), `ignore_types`, `ignore`, `already_climbed`, `already_climbed_trigger`, `unnecessary_requirements`, `phil`, `phil_redo`, `border_removed`, `crag_mama_icon`, `resource_handlers`, and the four tokens' `…_requirements`, `guidebook_token`, `guidebook_type`, `guidebook_temp_type`. No delegates.

**The state,** the only truth: the hex and the Pitch; whether Confirm was pressed; the icons ignored for earlier climbers; those ignored as Buff Boulderer; the ability's icon, or that one is being chosen; Phil's risked icon; the tokens on, with Guidebook's Skill; the Assets laid, in the order they were clicked. The Trifecta's options stay in `Trifecta`. Each click changes one entry, then one `render()` draws the icons, the borders, the buttons, the title, the messages and what can be clicked. What the player holds is read at each render from `gamedatas` (`hand_assets`, the Water, the Psych, the Permanent Asset tokens). **No code clicks an element.**

**The icons.** One per Asset of `costs[hex].requirements` (`climbOrRest`'s args), in today's order: Gear, Face, Crack, Slab, Any Skill, Water, Psych. Ignored icons are gone. The ability changes its icon in place: The Dirtbag's to Gear, The Overstoker's to Psych, Bionic Woman's to Any Skill; Crag Mama's is gone. A converted Gear or Any Skill is a **substitute**. If a converted icon is ignored later, the ability is unused again.

**What covers an icon.**
- Borrowed Rack: every Gear that isn't a substitute; for the Free Soloist, as many Any Skills as the Pitch's own Gear. Jumar: every Skill, a substitute too. Extra Water: every Water.
- Guidebook: one icon of its Skill that no other token covers, else one Any Skill, never a substitute; always the last such icon in order. If it finds none, it is unneeded.
- Tokens cover first, then the laid Assets: a laid Asset whose icon a token now covers becomes unneeded and stays laid.
- A laid Card covers its own type, or a Skill Card an Any Skill. A Permanent Asset token does the same, but never a substitute and never Bold Brit's Gear (R-36). Such a token counts as unneeded, with today's message (G2-6, UX-15 open).
- Laid Assets, in the order laid: each one covers an icon if all the needed ones before it still can too, moving to other icons if they must. Otherwise it is unneeded. An icon of its own type comes before Any Skill.
- Anything unneeded shows today's "Unnecessary Asset/s selected", in any step (before Confirm that can only be Guidebook).
- Water and Psych are paid from the character's supply; their icons are never marked as paid, as today.

**The marks.** A red border: an icon no token covers and that the player's holdings can't cover together with the plain icons before it; or Phil's risked icon. The class `fulfilled`: covered by a token, or paid by a laid Asset (never a red icon before a plain one of its type). Every mark is worked out anew at each render.

**The fewest missing Assets:** `model/ClimbCost.js` with the tokens that are on; Guidebook counts once a Skill is chosen.

**The steps.** The first that applies decides the title and what can be clicked. Titles, texts and button order stay as today.

| Step | When | What can be chosen |
|---|---|---|
| Choose | no Pitch selected | the Pitches |
| Selected | before Confirm | Confirm if at most one Asset is missing; the messages "You may risk it" (exactly one; for Phil also none) and "Can't fulfill requirements" (two or more) |
| Ignore | fewer ignored than `costs[hex].ignore`, and an icon no token covers is left | any icon no token covers |
| Buff Boulderer | fewer ignored than `costs[hex].buff`, and the same | the red icons if there are any, else any icon no token covers |
| Phil's risk | Phil, no risk chosen, the player's holdings cover every icon, and an icon no token covers is left | any icon no token covers |
| Ability | the ability button pressed, no icon chosen yet | the ability's icons that aren't marked `fulfilled` |
| Assets | otherwise | the hand's Cards, the Permanent Asset tokens, the ability button |

- In the Ignore, Buff Boulderer, Phil and Ability steps, nothing else can be clicked but the icons, Undo Pitch and the ability button: no card, no Summit Beta token of any kind, as today. Do that in `render()`, not with `clicksOff('hard_off')`, so N1 and N12 can't start here.
- If undoing a token makes an earlier step apply again, that step comes back and everything else is kept.
- After any token change, Phil's risk is dropped if a token now covers it or if his holdings no longer cover some other icon (that one is then his risk); then his step applies again if it has to (decision 7).
- Crag Mama's button only below The Ledge, as today. The ability button is disabled when the ability is unused and no icon can be chosen (decision 9). Pressed again, before or after the choice, it undoes the ability; the Assets laid stay.

**"Climb" or "Risk it".** "Risk it" for Phil and when the fewest missing isn't 0; else "Climb" (R-19). If undoing a token after Confirm leaves two or more missing, it stays "Risk it", disabled, with no extra message. Enabled only in the Assets step, with nothing unneeded, and:
- "Climb": every icon covered, the Water and Psych held.
- "Risk it": exactly one icon not covered. For Phil also when tokens cover everything.

**What is sent:** the same two actions with the same arguments in the same form.
- `requirements`: the seven counts of the icons left, those a token covers included; Phil's risked Water or Psych is one less.
- `selected_resources` in the hand's order; `selected_tokens` as Gear, Face, Crack, Slab; Guidebook only with a Skill chosen; `extra_water` only with token 5 on; `trifecta_selections` only with Pitch 36.
- If the server refuses, the page keeps the selection as it is.

**The tokens' offer** stays as today, decided when the Pitch is selected: Borrowed Rack if there is a Gear icon (the Free Soloist: if the Pitch has Gear of its own), Jumar if another player has climbed the hex (now with the current player's id, `TODO.md:99`), Extra Water if there is a Water icon, Guidebook always. `enableSummitBetaTokens` and `initSummitBetaToken` stay in `Utils.js` and ask the component for these four.

**The Trifecta** (decision 11): when Pitch 36 is selected and at most one Asset is missing, the options open with today's title, and Confirm stays disabled until both are confirmed. The box's Undo clears the options and disables Confirm (N9). If a token's undo makes the Pitch impossible, the box closes.

**One `clear()`** empties the state and everything it put on the page. It must also work with no state, after a page load. Called by Undo Pitch, deselecting, choosing another Pitch, Rest, Trade, `resetStateOnSummitBeta`'s `climbOrRest` case, the leave (without `risky_climb`), and `riskReturnAssets` (T11: Guidebook's panel goes after a retreat).

**What later code still reads from the page,** so `render()` keeps setting it: `.selected_pitch`, `.available_pitch`; on Summit Beta tokens `.selected_token` and `.selected_token_wrap`, and `#sb_skills_wrapper` with `.disable_for_risk_resolution`; on Cards `.selected_resource` and `.selected_resource_wrap`; on Permanent Asset tokens `.selected_token`, `.gear_token_border` and `.selected_gear_border`. The readers: `riskShowAssets`, `confirmRequirements`, `riskReturnAssets`, `discardPlayedSummitBetaTokens`, `onUndoSummitBeta`, the enters of the states a Risk It leads to, and `setup`'s risk after a page load. List each reader with what it needs.

**Shared code afterwards:** `displayRequirements` keeps only what the Climbing Card choices use; show that by listing its remaining caller's arguments. `onUndoSummitBetaPassive` keeps only the Jesus Piece.

### `tool:`

**(i) `misc/tests/climbing.html`,** on `portaledge.html`'s pattern: the real `Requirements`, `Trifecta`, `RiskDie`, `ClimbCost`, `ClimbingNotifications`, `ClimbOrRest`, `Hand`, `Board`, `ClientModel`, `Utils` and `core/*`; stubs only for unrelated calls; under 40 s. At least:
- the cost module on a few hundred of the server's cases, kept in the page;
- one case per listed difference below, and one per character's ability with its undo;
- each token before and after Confirm, with its undo, alone and with another token on; tokens with one and two earlier climbers;
- T10: Phil, The Trifecta, Guidebook used before Confirm, then a Gear Card. T28: The Dirtbag on Pitch 28, climbed before, one Psych and one Skill missing, a Gear Card to substitute, before and after Jumar;
- Buff Boulderer on a 5-Point Pitch climbed before; Phil with everything covered by tokens;
- the state class: enter, leave, enter twice; an any-time token used and undone with a Pitch confirmed and cards laid; the trade and both Undo Trades; Rest, then Cancel; a bail; a second page of the same player, and a spectator;
- state 27's handler: select, deselect, another Pitch, The Trifecta; the title stays;
- a Risk It: what the page shows until the climb and after a retreat, also after a page load in between.

**Mutants** (each must turn a case red; not committed): at least one per rule in "What covers an icon", "The marks", "The steps" and "Climb or Risk it", plus: `clear()` forgets the tokens; the leave clears after a Risk It; a laid Asset never moves to another icon; the ignore step skips red icons.

## What else reads the moved code

- `misc/tests/climbing.php`, K10 (`:755–761`) reads the bodies of the two climb handlers, the shared part and the registration from `Game.js` and `Utils.js` as text.
- `misc/tests/board.html`: `climb` and `bail` (`:309–313`) call `utils.notif_confirmRequirements` and `notif_confirmBail`; D1 (`:688`) reads the drawer's lines out of `setup`; its game stub sets `onSelectPitch` and two handler lists.
- `misc/tests/portaledge.html`: T1 (`:617`) calls `game.onConfirmTradeResources`. `drawassets.html` stubs `undoTrifecta`.

Change only those lines, in the commit that moves the code. Look for others.

## The proof: old page against new page

Not committed; scripts in `p5-6-g2-harness\`. Take the old page from `git archive b2fe07e`. The new page's `costs` come from the real `ClimbCost::cost`.

- **One random game, played on both pages with the same clicks:** a character, a Pitch (36 included), above or below The Ledge, a hand, Permanent Asset tokens, Water, Psych, 0 to 4 earlier climbers, 0 to 4 requirement tokens. Clicks: the Pitch, Confirm, Undo Pitch, icons, Cards, Permanent tokens, Summit Beta tokens and Guidebook's Skills, the ability, The Trifecta's options, Rest with Cancel.
- **After each click compare:** the title, every button with its state and its place, every icon with its border and its `fulfilled`, the messages, the tokens on, the Assets laid and which are marked unneeded, any page error, and at the end what is sent.
- **At least 20,000 mixed games, and 4,000 plain ones** (no Summit Beta token, no earlier climber, no Permanent token, no ability button). The plain ones must show no difference at all.
- **Every difference must be one of these.** Report each with its count and its three shortest examples. **Anything else: stop and report; don't widen the list.**

**The listed differences**
- D1. A token changes "Can't fulfill requirements", "You may risk it", Confirm, and "Risk it" or "Climb" (T8, N4).
- D2. Crag Mama and Bionic Woman: "Climb" where their ability makes it safe, "Risk it" or no climb where it doesn't (`TODO.md:73`, `:74`, `:80`).
- D3. Red borders and `fulfilled` marks: after an ignore, a substitution or its undo, a token or its undo, a deselected Skill, and a second Any Skill (N2, N5, N13, N14, T13); with them, a held Asset that no longer counts as unneeded.
- D4. The ignore step isn't skipped or ended early; no second button (N3).
- D5. Undoing a token before Confirm leaves the others on (N5).
- D6. Phil keeps his choices (decision 7).
- D7. The tokens leave with the Pitch (decision 8, N6).
- D8. The disabled ability button (decision 9).
- D9. Buff Boulderer and covered icons (decision 10).
- D10. The Trifecta's options (decision 11, N9).
- D11. Two missing Assets no longer pass as a Risk It (Phil, The Overstoker, Crag Mama, or any ability left unused; N10).
- D12. Substitutes and Bold Brit's Gear need Cards (R-36), also in the red borders and in "Climb" or "Risk it"; Borrowed Rack no longer covers The Dirtbag's substitute.
- D13. Bold Brit ignores his one Gear (R-37).
- D14. The page errors are gone (`TODO.md:98`, `:168`, N1, N7, N8, N12), with the message about unneeded Assets that they removed; that message and count no longer drift.

**Then the server:** put every climb the new page sent in those games through the real `ClimbCost::payment`. None may be refused, and none may carry one of its three findings.

**The look:** screenshots of the title bar on both pages at pixel ratios 1 and 3, for each step, each ability, each token and the unneeded message, where no listed difference applies. They must be pixel-identical. Say which ones you looked at yourself.

## Static checks

- Each commit changes exactly its files. `node --check` on a `.mjs` copy of every changed or new JS file at each commit; `php -l` and a run of `climbing.php` where it changed.
- The reverse maps for (a) to (e), with every residual declared.
- Site counts at the base and at the end, on code only: `registerNotification(` 60 → 60, release 47 → 41, promise 13 → 19; `new Promise(async` 23 → 20; `setIgnoreNotificationCheck(` 9 → 9; none left in `Game.js` and `Utils.js` of the methods and fields that go; no `.click()` in the new files.
- Every `this.game.X` in the new files resolves to a member of `Game`; the registered name matches state 20.
- The other harnesses with today's counts: `climbing.php` 13, `board.php` 27, `portaledge.php` 38, `drawing.php` 27, `starting_spread.php` 12, `technique_matching.php`; `board.html` 30, `portaledge.html` 36, `drawassets.html` 15, `characterselection.html` 12, `statusbar.html` 12, `outsideclick.html` 16, `animations.html` 29, `notifications.html` 15.
- Hidden information: nothing new about a hand leaves the player's page. T29: no player-id length assumption. The production path, by reading: what runs with `dev` false that didn't before.

## Left for session 2 (don't start on them)

T14 (the drawer reads `trifecta` from the payload), T16 (decision 5), `clicksOn` (decision 6), the trade's leftover `z-index` and the discard snap, G2-9 (Pitch 36 off the Crack list), the server's refusal of the three findings, T9 and T27 closed, C3 (`TODO.md:169`), the playtest list, the commits, the rest of the docs.

## The review point, and the end of this session

Send, in one message: the outcome of the comparison and the server check; the harness and mutant lines; the reverse maps' residuals; the list of ways out of the state and of readers of the page's classes; the other static checks; anything you declared or doubt; the path of each diff. I review it with my design partner, who has a separate calculation of the selection to run against your page. Fix what we find in this session.

If a check fails, stop and report; don't work around it.

Then leave for session 2, in the work folder:
- one diff per commit, (a) to (i), and the proposed commit messages;
- `p5-6-g2-s1-notes.md`: what was built and where, the component's public methods, what surprised you, what session 2 must know, how to rerun the comparison.

And in the repo's working tree, uncommitted: the code; this prompt as `misc/prompts/p5-6-gate-2-session-1.md`; my eleven decisions with their reasons in `DECISIONS.md`, a new entry "P5.6 gate 2: …" under the P5.6 one; N1 to N14 in `TODO.md`, each with its cause and what fixes it.

**Model and effort: Opus 5.6, High;** record them in the entry. Not Sonnet: this is a rewrite with many interacting rules.

Finally, update `misc/docs/progress.md` with an interim entry at the top (session 1 done, nothing committed yet, where the diffs and notes are, what session 2 does), so the next session can pick up from it.

---

## Later message (2026-12-24), the five further differences accepted

Accept all five. Add them to the listed differences as D15 to D19, in your order, and record them in DECISIONS.md with the eleven decisions, as accepted by me on 2026-12-24.

1. The plain games: the prompt was wrong to say they must show no difference. The run behind it left out Phil, the Free Soloist and The Trifecta, among others. The rule is now the same as for the mixed games: every difference must be a listed one. For the 11 plain games with wrong marks or a wrong message after an Asset is taken back, confirm that the new page is the right one in each.

2. The comparison stops at each game's first difference, so 13,016 of the 24,000 mixed games weren't checked to the end. Close that gap before you commit (h):
- Run your brute-force check on the new page after every click of every game, to the end of the game, not only at the recorded differences.
- It must check the step and its title, the red borders, the fulfilled marks, which laid Assets and Guidebook Skill are unneeded and the message, the fewest missing Assets, "Climb" or "Risk it" and whether it is enabled, and what can be clicked.
- It must work these out from the rules in the prompt, and share no code with Requirements.js or ClimbCost.js. If it shares any today, tell me which.
- Report the number of clicks checked and every mismatch. If there is one that isn't a plain bug in your new code, stop and ask.

3. Then commit (h) in the scratch clone and carry on to the review point as the prompt says: all the harnesses on (f) to (h), the screenshots, climbing.html with its mutants, the static checks, the docs and the notes. The repo itself stays uncommitted. If your context runs short, stop after (h) is committed and checked, and write the notes for session 2; climbing.html can start there.

---

## Later message (2026-12-24), four changes before the review point

My design partner ran a separate model against your nine diffs: 18,060 whole games, no difference on any click. Continue to the review point, with these changes first. Fold each into its commit in the scratch clone.

1. Requirements.held() must count the Cards from gamedatas.resource_tracker.skills, as today's page does, not from gamedatas.hand_assets. The prompt was wrong here. hand_assets is stale after Cards are given to an opponent (notif_confirmAssetsForDiscardPrivate, the "give to opponent" branch), after notif_confirmAssetToAssetBoard, and after a discard in a tab that doesn't animate; resource_tracker is refreshed in all three. Add a case with a Card still in hand_assets but gone from the hand and from resource_tracker (one Gear missing: "You may risk it", a red border, "Risk it"), and a mutant. Check that nothing else in the new files counts Cards from hand_assets. Don't change those handlers: add the stale hand_assets to TODO.md as N15, with its remaining reader, Utils.tradeEnabled.

2. riskReturnAssets: call this.game.requirements.release() just before requirements.clear(). When the player can't pay the die and has no usable token, takeRisk retreats in the same action, so this notification arrives while the selection's state is still set, and clear() may then call resizeHand while the risked Cards are in the display. resizeHand removes the empty hand places those Cards go back to. Add two cases without leaving state 20: riskShowAssets, rollDie, riskReturnAssets (every Card back in its own place, one per place), and riskShowAssets, rollDie with face 1, confirmRequirements.

3. t19: the line is needed, for Permanent Asset tokens. resetStateOnSummitBeta sets pointer-events none on them, requirements.clear() takes their cursor class off, and onUndoSummitBeta restores only .cursor elements and the hand's Cards. Case: Pitch confirmed with a Permanent Asset token on the Asset Board, an any-time token clicked and then undone, the Pitch confirmed again: the Permanent Asset token must be clickable. Correct the mutant's name.

4. "No Pitch available, Rest, Cancel: Bail stays disabled until F5": add it to TODO.md as N16, for session 2 to fix.

Then finish your list from p5-6-g2-s1-notes.md: all harnesses, all mutants, the comparison, model2 and the server check on the final code; the static checks; the lists; the commit messages; the sum of the diffs in the repo's working tree, uncommitted; the docs, with an interim entry in misc/docs/progress.md; the review message. Export the nine diffs again. Stop the web server at the end.

If your context no longer holds the work, read misc/docs/PROCEDURES.md, then p5-6-g2-s1-notes.md and p5-6-g2-harness\diffs\ before you change anything.
