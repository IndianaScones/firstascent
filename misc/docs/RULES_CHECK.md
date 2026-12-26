# Rules check

The record of where the code departs from `RULES.md`, or where the rules are silent (decision D11, 2026-10-21; format from `MIGRATION_PLAN.md` §5.3). The migration port is structural and never changes rules logic silently. A discrepancy becomes an item here, and the code changes only after an answered item, in a `fix:` commit (`PROCEDURES.md`, "When unsure"). Guide Mode (`RULES.md` p. 18 onward) is out of scope.

- **Only deviations and silent areas are recorded.** Matching rules aren't restated.
- **Decisions** move to `DECISIONS.md`.
- **Item fields:** id, the `RULES.md` quote with page, the code location, the outcome, the status, the answer.
- **Ids:** `R-n`. Items seeded from the plan's first findings (`MIGRATION_PLAN.md` §5.4) keep that id as an alias: `R-1` is Q-R1, and so on.
- **Outcomes:** *discrepancy*, *rules silent* (implementation assumption), *implementation-only feature*, *suspected bug*.
- **Statuses:** OPEN → ASKED → ANSWERED → FIXED in `<commit>`, or ACCEPTED.
- **Code locations** are approximate lines at the 2026-10-15 baseline (`php` is `firstascent.game.php`, `utils.php` is `modules/utils.php`).
- **"For the rulebook revision"** marks answers that Garrett's revised printing should include.

All answers below are Jonathan's, recorded 2026-10-21 unless an item gives another date.

## Climbing

### R-1 (Q-R1) Bail out
- **Rules:** no passage. "Bail" doesn't appear in `RULES.md`.
- **Code:** `php:confirmBail ~1996`; `states.inc.php ~81`.
- **Outcome:** implementation-only feature. The player loses 1 Water and 1 Psych, returns to the previous Pitch, and takes no Assets in the next Rerack.
- **Status:** ACCEPTED. The code is the reference. For the rulebook revision.
- **Answer:** it's Garrett's rule, made in response to a scenario found during the digital implementation. It isn't in the printed rulebook. Garrett plans a revised printing that includes it.
- **Note (2026-12-03, P2.3):** the ported code behaves as recorded. At table 1019164 (smoke v3, C5), round 3, Z, first in the round and stuck on P1, pressed Bail: the log read "IndianaScones0 bails out. He loses 1 Water and 1 Psych and will not take any Assets during the next Rerack Phase", Z's Water and Psych went from 5/6 to 4/5, Z's climber stood on P2, the previous Pitch, in both tabs, `actConfirmBail` moved the game 20 → 25 (`nextClimb`, then `climbOrRest`, with W next), and in the Rerack Z was not asked to draw (R-2 still as fixed). From P2.3 state 20 is `ClimbOrRest`, whose `actConfirmBail` calls the same `Game::actConfirmBail` (`Game.php:2015`).
- **Note (2026-12-23, P5.5):** which Pitch is the previous one after an earlier bail: R-34. A previous Pitch that another climber is on: R-35.
- **Note (2026-12-24, P5.6 gate 1):** the server refuses a bail while a Pitch can be climbed (`af3f83a`), as the page always did.

## Drawing and Rerack

### R-2 (Q-R2) The Rerack after a bail
- **Rules:** p. 11: "Players who climbed in the Climb Phase draw 3 Cards from The Spread and/or Asset Deck."
- **Code:** `php:stNextDraw ~5635–5686`. A bailed player is appended to `finished_drawing` twice.
- **Outcome:** suspected bug, now confirmed.
- **Status:** FIXED in `bb780d7` (P0.2), playtested on Studio 2026-10-22.
- **Answer:** the bug is confirmed on Studio. With 2 players, when the first in Rerack order bails and the second climbed, the first draws nothing (with a log note that they bailed), the second is skipped, and the next round's Climb Phase starts, with no errors or warnings. The repro is in `TODO.md`.
- **Note (2026-12-02, P2.2):** the ported code still behaves as fixed (table 1013314). From P2.2, states 10, 11 and 12 are classes calling the same `stNextDraw` and `stNextRound`. With 2 players, Z, first in Rerack order, bailed and W climbed: Z drew nothing, with the log line "… bailed out and does not gain any Assets during Rerack" naming Z; W drew 3; round 4's Climb Phase began, with W as first player.
- **Note (2026-12-16, P5.3 gate 1):** the moved code (`Rules\Drawing::nextDraw`, from `stNextDraw`) still behaves as fixed (table 1023181, B9): with 2 players, W bailed in round 3 and was not asked to draw, with the log line saying W bailed out and does not gain any Assets during Rerack; Z drew 3.

### R-6 (Q-R6) The Spread card replaced for 4 of a kind
- **Rules:** p. 11: "If 4 of a kind are on The Spread, remove the last Card added and replace it with a new Card from the deck."
- **Code:** `php:setupNewGame ~419–430` (shuffled back into the deck) vs `php:confirmAssets ~1086–1095` (goes to the discard pile).
- **Outcome:** discrepancy between setup and play.
- **Status:** FIXED in `e64971a` (P5.2 gate 1, the setup path), playtested on Studio 2026-12-15 (table 1020031, T3.2: Rope on top of the discard pile). The during-play path was checked in P5.3 gate 1: no fix (below).
- **Answer:** the difference is unintended. The replaced card stays on the discard pile, on top unless a card was discarded more recently.
- **Note (2026-12-16, P5.3 gate 1, the during-play path; Q-R6 decided by Jonathan, 2026-12-15):** the code agrees with the answer: the card removed last ends on top of the discard pile (`Rules\Drawing::confirmAssets`, from `actConfirmAssets`). Its loop re-inserts the last removed card on every pass, which reorders only the cards below the top after three or more passes; nothing reads the discard pile by order. No rules question, no fix. Seen on Studio (table 1026971, A4): three passes, the last removed card (Edge) on top in every reloaded tab.

### R-10 Which card a redraw for 4 of a kind removes, at setup
- **Rules:** p. 11: "If 4 of a kind are on The Spread, remove the last Card added and replace it with a new Card from the deck."
- **Code:** `php:drawStartingSpread` (moved unchanged out of `setupNewGame ~419–430` in P1.1a). The loop reads the four starting cards once, before it starts, and on each pass removes the last card left in that list.
- **Outcome:** discrepancy. Two questions:
  1. On a repeated redraw, does "the last Card added" mean the replacement just drawn? The code removes another starting card on each pass, never the replacement.
  2. On the first pass, which of the four starting cards counts as the last added? The code takes the last row of its query, which has no `ORDER BY`. The order is unverified, probably card id.
- **Status:** FIXED in `649ec47` (P5.2 gate 1, with R-6's setup path; the fix confirmed by Jonathan 2026-12-14), playtested on Studio 2026-12-15 (table 1020031, T3.2: three passes, the Spread and the discard pile as the harness's H3).
- **Answer (2026-10-24):**
  1. On a repeated redraw, "the last Card added" means the replacement just drawn.
  2. On the first pass, the last added card is the one that goes to `#spread_slot4`.
- **Notes:**
  - See R-6 for where the removed card goes.
  - The slots are numbered after the loop, from the same query (`card_location_arg` 1–4, shown in `#spread_slot1`–`#spread_slot4`). So on the first pass the code probably removes the card that slot 4 would get **[inferred; unverified]**.
  - The list never includes the replacements, so after four passes it is empty. A fifth pass reads a null card id (`TODO.md`).

## Portaledge

### R-5 (Q-R5) Refilling a Portaledge stack
- **Rules:** p. 8: "If a stack on The Portaledge runs out, refill it with 7 more, using Cards from the discard pile."
- **Code:** `utils.php:drawFromPortaledge ~623–629`; `php:argSelectPortaledge ~5359–5386`. The code tops up from the Asset deck.
- **Outcome:** rules silent when the discard pile holds fewer than 7 Cards of the type.
- **Status:** ACCEPTED. For the rulebook revision.
- **Answer:** a refill takes Cards from the discard pile first. If that doesn't find 7 of the type, the rest come from the Asset deck, which is then reshuffled. The code tops up from the deck. Whether it also reshuffles the Asset deck afterwards hasn't been checked.
- **Note for the Portaledge slice (P5.4):** check whether the code reshuffles the Asset deck after the top-up. If it doesn't, that matters digitally only if a player can know the deck order.
- **Answer (Jonathan, 2026-12-21, P5.4's decision 6):** the stack's last card is dealt first, then the empty stack is refilled with up to 7 Cards of the type, shuffled: from the discard pile first (a random choice when it holds more than 7), then from the Asset deck, chosen at random. With fewer than 7 left, the refill takes what exists. The Asset deck isn't reshuffled after a top-up, because taking Cards out of it reveals nothing about the order of the rest. This replaces "which is then reshuffled" above.
- **FIXED in** `d82b28c` (P5.4 gate 1). Before it, the refill came before the last card was dealt, and the new Cards were never shuffled.

## Follow Phase

### R-3 (Q-R3) Players who rested
- **Rules:** p. 7: "Resting skips your turn in the Climb and Follow Phases but allows you to gain more Assets in the Rerack Phase."
- **Code:** `php:stMatchingTechniques ~5848`, `stFlagPermanentAssets ~6213`. Both loop over all players (only `stFlagPermanentAssets` skips zombies), and neither checks `rested`.
- **Outcome:** discrepancy with the wording of p. 7.
- **Status:** ACCEPTED.
- **Answer:**
  - In Follow Phase step 1 (matching Techniques), a player who rested normally has nothing to match, so checking them is harmless. If they hold a set of 3 tokens (Technique Tokens, possibly with New Rubber), they exchange it for a 2-point token.
  - They do take part in step 2 (Permanent Assets), since they may hold 4 or more cards of a type from earlier rounds.
  - The code checks every player in both steps, which matches.
- **Notes:**
  - This departs from the wording of `RULES.md` p. 7.
  - New Rubber's handling is to be confirmed during the Follow Phase rules check (P2.6, P5.11).
- **Findings from the P0.2 trace** (the code after `b91ebb3`; findings only, no behavior change for rested players):
  - New Rubber is used automatically, at most once per Follow Phase, and only when no allocation without it makes as many sets.
  - It counts as one wild symbol. It can complete a set of any type (for example 2 Technique Tokens plus New Rubber), and it can now end up in a wild-only set (2 wilds plus New Rubber, logged "Wild").
  - The loop covers every player, so a rested player holding 2 tokens of one type and New Rubber scores a set and uses up all three.

### R-7 (Q-R7) A set of 3 Technique Tokens
- **Rules:** p. 10: Technique Tokens "can be used instead of a Card when you match Technique symbols."
- **Code:** `php:stMatchingTechniques ~5876–5942`.
- **Outcome:** rules silent on a set made only of tokens.
- **Status:** ACCEPTED.
- **Answer:** a set of 3 Technique Tokens with no card scores. The code appears to match.
- **Findings from the P0.2 trace** (the code after `b91ebb3`):
  - A set of 3 tokens of one type with no card scores.
  - A type can now get more than one token-assisted set: 6 tokens of one type make two sets (the code before P0.2 made one).
  - Tokens are used only where they add a set. P5.11 rechecks this as a regression check, with `misc/tests/technique_matching.php`.

### R-8 (Q-R8) Sendy Jammer, wild-only sets and the allocation
- **Rules:** p. 15, Sendy Jammer: "You only need 2 Cards with matching Technique symbols and any 1 Gear Card to gain 2 points in the Follow Phase."
- **Code:** `php:stMatchingTechniques`, the allocation (Phases 1–3).
- **Outcome:** suspected bug, confirmed by the P0.2 trace: the allocation didn't make the most sets.
- **Status:** FIXED in `b91ebb3` (P0.2), playtested on Studio 2026-10-22.
- **Answer:**
  - 1 card plus 2 Gear wilds scores. Wild-only sets also score (Sendy Jammer with 3 Gear Cards, or Gear Cards plus Technique Tokens with no natural symbol). The technique type of such a set may be chosen arbitrarily: the code picks it, with no player choice.
  - The allocation makes the most sets, then uses the least New Rubber, then the fewest Technique Tokens. Wild-only sets keep the type "wild" (logged "Wild"). Token and New Rubber use can differ from the code before P0.2, and some log labels change; accepted (2026-10-22).
- **Trace (P0.2):**
  - The code before the fix allocated with a greedy pass that saved New Rubber and tokens before it counted points. It spent wilds where a token would have done, then lacked wilds for another set. For example, 1 Balance card, 2 Balance tokens and 3 wilds scored one set instead of two.
  - The `is_pure_wild_on_empty` exclusion, which the first reading (P0.1) named as the bug, wasn't the cause. It only kept the separate wild-only candidate from being listed under every type, and wild-only sets already scored through that candidate.
  - The fix is an exhaustive search over New Rubber and token use. `misc/tests/technique_matching.php` checks it against two brute forces.

### R-9 The five wild Gear Cards
- **Rules:** p. 10: "a Card with multiple symbols can only count towards one set."
- **Code:** `material.inc.php`, Asset Cards 26 (Locker), 27 (Rope), 29 (Helmet), 35 (Belay Device) and 36 (Harness), each `'wild' => 1`; `utils.php:getTechniqueType ~459`. They count as one technique symbol of any type ("wild"), for every player.
- **Outcome:** none: the p. 10 rule covers these Cards, and the code matches it. Recorded because the modelling was questioned in P0.2.
- **Status:** ACCEPTED.
- **Answer (2026-10-22):** the five wild Gear Cards show every technique symbol and count as one symbol of the player's choice. The code's modelling is correct.

## Characters and resources

### R-4 (Q-R4) Phil's Water and Psych cap
- **Rules:** p. 5 (diagram note): the Water and Psych tracks are "each numbered 0–6".
- **Code:** `utils.php:updateResourceTracker ~532` caps Phil at 7.
- **Outcome:** discrepancy with the p. 5 diagram note.
- **Status:** ACCEPTED.
- **Answer:** Phil's Water/Psych cap is 7.

## Character selection

Added in P2.1 (2026-12-02), from the rules check of states 2 (`characterSelection`) and 3 (`nextCharacterSelect`): their entry, exit and args, against `RULES.md` p. 5 (Set Up) and p. 15 (Phil). Code locations are lines at `711ba8f` (`Game.php` is `modules/php/Game.php`). From P2.1 the two states are classes in `modules/php/States/`, which delegate to the same `Game.php` code. Jonathan's answers below are dated 2026-12-02.

### R-11 The order of character selection
- **Rules:** p. 5, Set Up step 9: "Each player selects a Character Mat." No order is given.
- **Code:** `setupNewGame` activates the last player in table order (`Game.php:508–511`). After each choice, `stNextCharacterSelect` activates the previous player (`activePrevPlayer`, `:5617`). So the players choose in reverse table order, and the first player chooses last.
- **Outcome:** rules silent (implementation assumption).
- **Status:** ACCEPTED.
- **Answer:** The rulebook is unspecific about a method of choosing a character, leaving it up to the players. But a strictly enforced version must choose a method of character selection. In consultation with Jonathan, Garrett and Kate decided on a system where there will be one more character drawn than players, and players will choose their characters in reverse turn order. The BGA version is meant to simulate the in-person version: two characters from the same mat can't be offered, because then one person could choose, say, Rope Gun and another Free Soloist, which is impossible because they share the same mat. (The same answer covers R-15.)

### R-12 The first player
- **Rules:** p. 5, Set Up step 15: "The player who has recreated outside most recently is the first player."
- **Code:** once the last character is chosen, `stNextCharacterSelect` goes to `drawAssets` without changing the active player (`:5686–5689`). The last to choose, the first in table order, draws first in the Rack Up and is first in round 1. That player is also `starting_player`, the player with `player_no` 1 (`:122`). BGA assigns `player_no` at random when the table is created (Game.php doc `:949`); in a rematch BGA rotates the order instead (`gameinfos.inc.php`, `disable_player_order_swap_on_rematch` false; gameinfos doc `:89`).
- **Outcome:** discrepancy: the rule's criterion isn't available online, and the code uses table order, which is random.
- **Status:** ACCEPTED.
- **Answer:** the first player is chosen randomly.

### R-13 When Phil's 2 Summit Beta Tokens are dealt
- **Rules:** p. 15, Phil: "Start with 2 Summit Beta Tokens." Set Up (p. 5) doesn't say when.
- **Code:** in `stNextCharacterSelect`'s last pass, after every character is chosen and before the Rack Up, each Phil who isn't a zombie gets the top 2 tokens of the Summit Beta supply (`:5622–5683`; zombies are skipped at `:5625`).
- **Outcome:** suspected bug, confirmed by Jonathan's answer (the rules don't say when).
- **Status:** FIXED in `ea390e1` (P5.2 gate 1), playtested on Studio 2026-12-15 (table 1027321, T1.3: Phil chosen first; table 1020031, T3.5: Phil chosen last).
- **Answer:** Phil should be dealt his two Summit Beta tokens immediately when he is chosen, after he gains his personal objectives (in `actConfirmCharacter`, where the objectives are dealt, about `Game.php:914–921`). The code mistakenly gives them when everyone has confirmed their characters.

### R-14 A player who leaves during character selection
- **Rules:** no passage. A player who leaves is a BGA "zombie".
- **Code:** the zombie case (`zombieTurn`, `:6579–6585`; from P2.1, `CharacterSelection::zombie()`): the player gets no character (`character` `'0'`, the `zombie` entry of `material.inc.php`) and keeps their seat colour. `available_characters` is unchanged, and the selection ends once the characters still available number no more than 1 plus the number of zombies (`:5616`). The zombie draws nothing in the Rack Up (`zombieTurn`'s `drawAssets` branch).
- **Outcome:** implementation-only feature.
- **Status:** ACCEPTED.
- **Answer:** there's nothing in the rulebook about a player who leaves early, and BGA's standard is to let the player leave with minimal disruption to the remaining players. The current handling does that.

### R-15 Which characters are offered
- **Rules:** p. 5, Set Up step 9: "Each player selects a Character Mat."
- **Code:** `pickAvailableCharacters` (`Game.php:516–528`): player count + 1 characters, one random side of each of that many random mats. This is setup's code (state 1), recorded here because it decides what state 2 offers.
- **Outcome:** rules silent (implementation assumption).
- **Status:** ACCEPTED.
- **Answer:** given with R-11's (see there): one more character is drawn than there are players, and two characters from the same mat are never offered, because they share the mat.

## Draws, rests and the First Player Marker

Added in P2.2 (2026-12-02), from the rules check of states 10 (`drawAssets`), 11 (`nextDraw`), 12 (`nextRound`) and 33 (`resting`): their entry, exit and args, against `RULES.md` p. 5 (Rack Up), p. 6 (the round), p. 11 (Rerack Phase) and p. 15 (the two characters who gain 6 Assets when resting). Code locations are lines at `c9d4e5e` (`Game.php` is `modules/php/Game.php`). From P2.2 the four states are classes in `modules/php/States/`, which delegate to the same `Game.php` code. R-1 and R-2 already cover the bail. Jonathan answered the three items on 2026-12-02, in P2.2's docs review.

### R-16 Resting with Water or Psych at the maximum
- **Rules:** p. 11: "Players who rested in the Climb Phase choose 5 Assets to gain: Asset Cards, Water, or Psych. … You may choose to gain 5 of one Asset or mix and match." p. 5 (diagram note): the tracks are "each numbered 0–6" (R-4: Phil's cap is 7). The rules don't say what a rester gains when a track is full.
- **Code:** in `resting`, the client stops Water and Psych at 6, or 7 for Phil (`firstascent.js:onRestWaterPsych`, `:4770`, `:4788`, `:4812`), so the rest of the 5 Assets come from The Portaledge. The server clamps at the same maximum (`UtilTrait.php:updateResourceTracker`, `:531`, `:536`, `:549`). Seen in P2.2's smoke (table 1019904, S6): The Overstoker, at 6 Water and 6 Psych, took 5 cards.
- **Outcome:** rules silent (implementation assumption).
- **Status:** ACCEPTED.
- **Answer (Jonathan, 2026-12-02):** "Your view is correct in all three points for the rules items." The view he accepted: when a rester's Water or Psych is at the maximum, the rest of the 5 Assets come as Portaledge cards, as the code does: the only reading that keeps the track's maximum.

### R-17 Undoing a Climbing Card during its Spread draw
- **Rules:** no passage. Undo is a BGA feature.
- **Code:** in `drawAssets` during a Climbing Card's draw (card 57 "Missed the belay", option b: lose 1 Gear Card and draw a Card from The Spread), the active player has "Undo Climbing Card" (`firstascent.js:2591–2593`). It restores the savepoint taken when the climb was confirmed (`actUndoClimbingCard`, `Game.php:4760–4764`; `undoSavepoint`, `:1821`): the Climbing Card's choice again, with the discarded card back in the hand. Seen in P2.2's smoke (table 1019904, S5). The same undo is offered in nine other states (`actUndoClimbingCard` in 21–24 and 27–31).
- **Outcome:** implementation-only feature.
- **Status:** ACCEPTED.
- **Answer (Jonathan, 2026-12-02):** "Your view is correct in all three points for the rules items." The view he accepted: "Undo Climbing Card" during card 57 b's Spread draw is accepted, for consistency with the nine other states that offer it.
- **Exception (2026-12-26):** a Summit Beta token that revealed hidden information isn't taken back: R-41.

### R-18 A player who leaves after character selection
- **Rules:** no passage. A player who leaves is a BGA "zombie" (R-14 covers character selection).
- **Code:** in `drawAssets` (the Rack Up and every Rerack) and in `resting`, a zombie's turn passes with nothing gained (`DrawAssets::zombie()` and `Resting::zombie()` from P2.2; before, `zombieTurn`'s `drawAssets` case and its default, `Game.php:6574–6580`, `:6600–6602`). The Rack Up counts stay by seat: with the second player gone, the third still draws 6 (`stNextDraw`, `:5779–5784`). `stNextRound` passes the First Player Marker by seat without skipping a zombie (`:6411–6420`), so a zombie can be the first player; its `climbOrRest` turn then passes (`zombieTurn`'s default) **[inferred]**. Seen in P2.2's smoke (table 1019904): X left during the Rack Up and drew nothing, in the Rack Up and in round 1's Rerack, and W, third, drew 6.
- **Outcome:** implementation-only feature.
- **Status:** ACCEPTED.
- **Answer (Jonathan, 2026-12-02):** "Your view is correct in all three points for the rules items." The view he accepted: a player who leaves after character selection gains nothing in `drawAssets` and `resting`, the other seats' Rack Up counts stay by seat, and the First Player Marker can pass to a zombie, whose turn then passes: accepted under R-14's "minimal disruption".

## The Climb Phase turn: Risk It, the Crimper and the leaving player

Added in P2.3 (2026-12-03), from the rules check of states 20 (`climbOrRest`), 25 (`nextClimb`), 50 (`riskSummitBeta`) and 60 (`crimperClimbingCards`): their entry, exit and args, against `RULES.md` p. 7 (the Climb Phase: climb or rest, use Assets, draw a Climbing Card, trading in cards, Risk It, retreating), p. 8 (Summit Beta Tokens, `:268`, `:285`), p. 9 (Second and Third Ascents) and p. 15 (Cool-headed Crimper, `:554`). Code locations are lines at `7a77186`, where `Game.php`, `UtilTrait.php`, `firstascent.js` and `modules/utils.js` are as at `1c63fc1` (`Game.php` is `modules/php/Game.php`). From P2.3 the four states are classes calling the same `Game` bodies, so no rules logic changed. Matching, so not items: the rest and its skip of the Climb and Follow turns, trading in 3 cards of a type, the die's outcomes and the retreat, Lucky Chalkbag's reroll, Summit Beta tokens at any time on one's turn (p. 8 `:268`: the any-time trait in 20, 50 and 60), the Crimper's two cards (one chosen, one discarded), the phase ending once each player has had a turn, and a second ascent forcing the ignoring of Assets.

### R-19 A Risk It that ignoring Assets, or a character's ability, would make safe
- **Rules:** p. 7, Risk It: "If you lack one of the Assets required for climbing a Pitch, you may choose to 'risk it.'" p. 9, Second and Third Ascents: the second climber "*Must* use 1 less Asset", the third 2 less. Nothing says how these interact, or how a character's ability does.
- **Code:** the client only. `modules/utils.js` `checkPotential` (`:4484–4595`) counts the missing Assets, subtracts each character's reduction (The Dirtbag `:4528`, The Overstoker `:4533`, Phil `:4538`, Crag Mama `:4544`, Bionic Woman `:4559`, Buff Boulderer `:4572`) and, for a Pitch other players have climbed, one per earlier climber (`:4580–4589`), and returns `true` (climb), `1` (risk it) or `false` (`:4591–4595`). `firstascent.js` makes the player ignore Assets first (`:3402–3414`, `onSelectConversion` `:6929–6936`, `:7110`), and `updateRequirementsForSB` (`modules/utils.js:4302`) swaps "Risk it" and "Climb" when a Summit Beta token changes the count. The server doesn't recheck: `riskIt` (`Game.php:1831`) and `confirmRequirements` (`:1229`) take the requirements the client sends [inferred: read, not run] (`TODO.md`, "Server bugs").
- **Outcome:** rules silent: a decided rule that isn't in `RULES.md`.
- **Status:** ACCEPTED.
- **Answer (Jonathan, 2026-12-03, from P2.3's smoke, table 1011854, B4):** "a rule that isn't in RULES.md, decided by Garrett and me: a player may not Risk It if ignoring Assets on a previously climbed Pitch, or their character ability, would let them climb it safely." His results file gives the case: "if I choose one of the two Gear requirements to ignore, the confirm button stays [Climb] instead of [Risk it] and stays disabled. Because the code knows I could have ignored the any skill in order to climb the pitch safely." There, P1 was Corrugation Corner (2 Gear, 1 Any Skill, 1 Water) and Z held 4 Gear. At table 1019164 (C4), an ordinary second ascent with Water ignored gave "Climb". Water and Psych count as Assets for the ignoring (`RULES.md` `:311`, `:389`, `:520`, `:543`; Jonathan, 2026-12-03).
- **Answer spelled out (Jonathan, 2026-12-23, P5.6's decision 4), for the rulebook revision:** a player can't Risk It when ignoring Assets on a Pitch climbed before, or their character's ability, lets them climb it safely. They may leave a Summit Beta token in their hand unused, even when it would make the climb safe.
- **Note (2026-12-24, P5.6 gate 1):** the server now works this out (`ClimbCost::payment`, the finding `SAFE_RISK`, and `fewestMissing`; `af3f83a`), but still lets such a Risk It through, because today's page offers it. **Fixed in P5.6 gate 2** (2026-12-25): the page no longer offers it (`399c521`), and the server refuses it (`788edf4`).

### R-20 The Psych check after a die roll of 3 leaves out the Pitch's own Psych
- **Rules:** p. 7, Risk It: "`[Die: Lose Psych + Card]` You lose 1 Psych and 1 Card and give them to another player." "As long as you can pay what is on the die, you successfully climb the Pitch! … If you cannot pay what is on the die, you must retreat from the Pitch."
- **Code:** `riskIt` counts the Psych the Pitch itself needs: `$resource_tracker['psych'] >= 1 + $requirements['psych']` (`Game.php:1914`, `:1992`). The same roll of 3 after a Summit Beta token checks only `psych >= 1`: `actConfirmRiskSummitBeta` (`:5195`) and `actConfirmLuckyChalkbag`'s risk-it branch (`$available_psych`, set at `:4933`, tested at `:5075`). The Pitch's Psych is not deducted yet at that point (`riskIt` checks before `confirmRequirements` runs) [inferred: read, not played].
- **Outcome:** suspected bug, now confirmed by Jonathan's answer.
- **Status:** FIXED in `7fc56f0` (P5.6 gate 1; moved from P5.10 by Jonathan, 2026-12-23). One check, `Climbing::canPayDie` (`modules/php/Rules/Climbing.php:898`), for the roll, Continue and Lucky Chalkbag.
- **Answer (Jonathan, 2026-12-03):** "Yes, that is correct. The psych for the pitch and for the die must be distinct and the player must have both to be able to successfully climb." What he confirmed: with a Summit Beta token in hand and a roll of 3, a player whose only Psych pays for the Pitch is sent to give an opponent 1 Psych and 1 Card, where `riskIt` alone would have made them retreat. The three checks should agree, with the Pitch's Psych counted (p. 7: a player who can't pay what is on the die retreats).

### R-21 Undoing a Climbing Card after the Crimper's choice
- **Rules:** no passage. Undo is a BGA feature.
- **Code:** in `climbingCard`, after the Cool-headed Crimper chooses one of the two Climbing Cards, the Crimper has "Undo Climbing Card" (`firstascent.js:2626`; the other characters don't). `actUndoClimbingCard` (`Game.php:4760–4764`) restores the savepoint taken when the climb was confirmed (`undoSavepoint`, `:1806`): the two cards again, in `crimperClimbingCards`, and a different choice is possible. Seen in P2.3's smoke (table 1016034, A4): back in `crimperClimbingCards` with both cards, the log "takes back his move".
- **Outcome:** implementation-only feature.
- **Status:** ACCEPTED.
- **Answer (Jonathan, 2026-12-03):** "an Undo Climbing Card clicked at any point should, for the Crimper, go back to the selection between the two drawn cards." The code agrees where it was played: an undo from `climbingCard` restored `crimperClimbingCards` (P2.3's smoke, table 1016034, A4). Whether every state that offers the Crimper the undo restores the same way is read from the code, not played **[inferred]**: the Crimper's savepoint is taken in `confirmRequirements` (`Game.php:1806`, before `crimperClimbingCards`), and `actUndoClimbingCard` (`:4760–4764`) restores the last savepoint from whichever state it is clicked in; no other call takes one (`undoSavepoint` appears only at `:1806` and `:1821`).
- **Note (2026-12-26, P5.7):** kept, with BGA's savepoint (`DECISIONS.md`, "P5.7: …", decision 3); the savepoint is taken in `Rules\ClimbingCards::draw` now. Played from `climbingCard` and from `selectPortaledge` (table 1029437, A4).
- **Exception (2026-12-26):** after a Summit Beta token that revealed hidden information, the undo stops at the moment after the token: R-41.

### R-22 A player who leaves during a Climb Phase turn
- **Rules:** no passage. A player who leaves is a BGA "zombie" (R-14, R-18).
- **Code:** a zombie active in `climbOrRest`, `riskSummitBeta` or `crimperClimbingCards` is recorded (`addZombiePlayer`, `Game.php:6611`) and the turn passes to `nextClimb` with no climb and no rest: `ClimbOrRest::zombie()`, `RiskSummitBeta::zombie()` and `CrimperClimbingCards::zombie()` from P2.3 (before, `zombieTurn`'s `default` branch, `:6592–6594`). The zombie is not added to `rested`. Seen for `climbOrRest` in P2.3's smoke (table 1016034, A5): the turn passed once, to the next player. Not played for 50 and 60.
- **Outcome:** implementation-only feature.
- **Status:** ACCEPTED.
- **Answer (Jonathan, 2026-12-03):** "Agreed." He accepted it under R-14's "minimal disruption", as R-18 does.
- **Note (2026-12-26, P5.7):** the two cards of a Crimper who quits while choosing: R-40.


## The Climbing Card flow: the leaving player and the undo

Added in P2.4–P2.5 (2026-12-03), from the rules check of states 21 (`climbingCard`), 22 (`discardAssets`), 23 (`selectOpponent`), 24 (`selectPortaledge`), 26 (`portaledgeAll`), 27 (`addTokenToPitch`), 28 (`stealFromAssetBoard`), 29 (`addAssetToAssetBoard`), 30 (`chooseSummitBetaToken`), 31 (`chooseTechniqueToken`) and 32 (`techniqueOpponent`): who acts, in what order, the undo and the zombies, against `RULES.md` p. 7 (Step 3, and Risk It), p. 8 (Climbing Card explanations, "What is The Portaledge?"). What each Climbing Card does belongs to P5.8 and is not checked here. Code locations are lines at `cca33ad`, before the change (`Game.php` is `modules/php/Game.php`). From P2.4–P2.5 the eleven states are classes calling the same `Game` bodies, so no rules logic changed. Matching, so not items: the climber resolves the card on their own turn and it is discarded afterwards, a card that can be paid in only one way must be taken that way (the client offers only that option), "all players" cards go clockwise from the current player (`stPortaledgeAll`, `Game.php:5890–5903`: `activeNextPlayer()`), and a Risk It's die cost is paid before the Climbing Card is drawn.

### R-23 A player who leaves while a Climbing Card waits for their choice
- **Rules:** p. 8: "When all players (or all *other* players) gain a Card from The Portaledge, go in clockwise order starting from the current player." Card 9 b: "You and another player gain Technique Tokens of your choice." Nothing says what happens when one of those players has left. R-22 covers the leaving player's own turn.
- **Code:** (a) "Portaledge for all", the leaver's turn in `selectPortaledge`: `SelectPortaledge::zombie()` (before, `zombieTurn`'s `selectPortaledge` case, `:6574–6581`) records the leaver and returns `'zombiePassAll'` → `portaledgeAll`, which counts a zombie as done (`count(finished_portaledge) + count(zombie_players) == players`, `:5896`; `confirmPortaledge` the same, with `+ 1`, `:4233–4239`). The leaver draws nothing and the next player is asked. (b) Card 9 b, the opponent's turn in `chooseTechniqueToken`: `ChooseTechniqueToken::zombie()` (before, `:6583–6590`) returns `'zombiePassOpponent'` → `techniqueOpponent` (`:5906–5925`): the climber keeps the token already chosen, the leaver gets none, the card is discarded and the turn goes on. Seen on Studio (table 1011784): (a) in R1.8, (b) in R1.6. When the climber themselves leaves during their own choice, the card isn't passed whole (corrected 2026-12-05; read at `182bf69`, not played **[inferred]**): under "Portaledge for all", `SelectPortaledge::zombie()` returns `'zombiePassAll'` (`portaledge_all` is already set, `Game.php:2237`), and `stPortaledgeAll` goes on to the other players; for card 9 b, the opponent was chosen in state 23 (`opponent_id`, `:3745`), so `'zombiePassOpponent'` → `stTechniqueOpponent` asks the opponent.
- **Outcome:** rules silent (implementation assumption).
- **Status:** ACCEPTED.
- **My view:** accept, under R-14's "minimal disruption", as R-18 and R-22 do: a player who has left gains nothing and nothing is held up for the others.
- **Answer (Jonathan, 2026-12-05):** "Accepted."

### R-24 A player who leaves in the middle of their own Climbing Card
- **Rules:** p. 7, Step 3: "Resolve it by choosing one of the options, then discard it." Silent on a player who leaves before the card is resolved.
- **Code:** a zombie active in `climbingCard`, `discardAssets`, `selectOpponent`, `addTokenToPitch`, `stealFromAssetBoard`, `addAssetToAssetBoard` or `chooseSummitBetaToken` takes `'zombiePass'`; in `selectPortaledge` and `chooseTechniqueToken` the card's own solo branch takes `'zombiePassSolo'` (`SelectPortaledge::zombie()`, `ChooseTechniqueToken::zombie()`; before, `zombieTurn`, `:6567–6597`). All go to `nextClimb` (25), which discards the in-play card (`stNextClimb`, `:5852–5854`). The rest of the option is not resolved: what was paid at the choice stays paid (the Water or Psych, notified at `confirmClimbingCardChoice`), the benefit is lost, and a Risk It's cost is already paid. The leaver's Rerack count is untouched.
- **Outcome:** rules silent (implementation assumption).
- **Status:** ACCEPTED.
- **My view:** accept, as R-22 does for the turn's start: the player has left, nothing more is asked of anyone. The one side effect, `climbing_card_info` left set, is a bug (`TODO.md`, "Server bugs"), not a rules item.
- **Answer (Jonathan, 2026-12-05):** "Accepted, and please have the bug assigned to P5.8." The `climbing_card_info` entry in `TODO.md` now has fix step P5.8.

### R-25 Undoing a Climbing Card after a Risk It's cost
- **Rules:** no passage. Undo is a BGA feature (R-17, R-21).
- **Code:** a Risk It whose roll costs cards goes `selectOpponent` → `discardAssets` and then finishes the climb inside `discardAssets`' action: `confirmAssetsForDiscard` calls `confirmRequirements(...$risked_requirements)` (`:3647`), which takes the undo savepoint (`undoSavepoint`, `:1821`) after the cost is paid and draws the Climbing Card. So "Undo Climbing Card" in a later state (22–31) restores `climbingCard` with the card drawn and the cost already paid: the cards given stay given, the die is not rolled again, and the card's choice can be made again. Seen on Studio (table 1011784, R1.8): after the 2-card cost, the undo from `selectPortaledge` restored `climbingCard` with Awesome view shown, X's hand unchanged at 1, and the choice made again.
- **Outcome:** implementation-only feature.
- **Status:** ACCEPTED.
- **My view:** accept, in line with R-17: the die can't be rolled twice, so the cost of the roll can't be taken back.
- **Answer (Jonathan, 2026-12-05):** "Accepted as R-17 is fine."

### R-26 A player who has left can be chosen as an opponent
- **Rules:** p. 7 and p. 8: the cards name "another player" and "an opponent". Silent on a player who has left.
- **Code:** nothing in the client or the server keeps a zombie from being chosen as an opponent: state 23's buttons (`firstascent.js:2642–2656`), the second choice of state 30 (`:5094–5107`), the Asset Board cards of state 28 (`:2297–2345`), and no check in `actConfirmSelectedOpponent` (`:3651`), `actConfirmStealFromAssetBoard` (`:4365`) or `actConfirmChooseSummitBetaToken` (`:4625`). The list is in `TODO.md`, "Server bugs".
- **Outcome:** rules silent, and a suspected bug.
- **Status:** ANSWERED.
- **Answer (Jonathan, 2026-12-03):** a zombie must not be selectable as an opponent, except when all of the player's opponents are zombies (`DECISIONS.md`, "A zombie is not a valid opponent"). Not implemented in P2.4–P2.5 (D10: the migration is parity); the owning slice is P5.8.

## The Follow Phase and the end: the leaving player

Added in P2.6–P2.7 (2026-12-05), from the rules check of states 40 (`matchingTechniques`), 41 (`flagPermanentAssets`), 42 (`choosePermanentAssets`), 43 (`grantPermanentAssets`), 44 (`flipPlayedAssets`) and 98 (`preGameEnd`) against `RULES.md` p. 10 (Follow Phase), p. 11 (Permanent Assets) and p. 13 (Ending the Game). Code locations are lines at `1a8f0d9`, before the change (`Game.php` is `modules/php/Game.php`). The six states are now classes calling the same `Game` bodies, so no rules logic changed: R-3, R-7 and R-8 are unchanged (`Game.php`'s diff touches none of `stMatchingTechniques`, `stFlagPermanentAssets` or `stGrantPermanentAssets`, and `misc/tests/technique_matching.php` passes). Matching, so not items: the Follow Phase's three steps in order, 4 cards of a type for a Permanent Asset (3 Skill and 5 Gear for the Young Prodigy), more than 4 cards staying on the board, tokens not being required, the number of slots, the flip of every face-up card, and the end after the Climb Phase and the Follow Phase with no Rerack (`RULES.md` p. 13).

### R-27 A leaver's matched Technique sets still score
- **Rules:** p. 10, Step 1: the matching is done by each player on their own Asset Board. Silent on a player who has left.
- **Code:** `stMatchingTechniques` loops over every player in `player_names_and_colors` (`:5928–6110`) and has no `zombie_players` check, so a leaver's sets still earn their 2-Point Tokens.
- **Outcome:** rules silent (implementation assumption).
- **Status:** ANSWERED. Fix in P5.8 (`TODO.md`, "Server bugs"). Not played [inferred].
- **My view:** accept. It holds nobody up, and R-3 already has every player take part in this step.
- **Answer (Jonathan, 2026-12-05):** "I agree with (b)." (b): a leaver's score stops when they leave. `stMatchingTechniques` should skip a player in `zombie_players`, as `stFlagPermanentAssets` does (`:6121`). Why: only the flip removes a card's Technique symbols from the count (`stFlipPlayedAssets`, `:6178` at `182bf69`), and a leaver's cards are never flipped (R-28). So without the skip, the same sets score again in every Follow Phase **[inferred, not played]**.

### R-28 A leaver is left out of the Permanent Asset choice and of the flip
- **Rules:** p. 10, Steps 2 and 3: "all players" check for Permanent Assets and flip their cards. Silent on a player who has left.
- **Code:** `stFlagPermanentAssets` skips a player in `zombie_players` (`:6121`), so the leaver is never offered tokens or made active in 42; `stFlipPlayedAssets` skips them too (`:6160`), so their face-up cards stay face up. Seen on Studio in P2.6–P2.7's list v8 (table 1014935): the leaver was left out of round 3's 42, where one player chose alone.
- **Outcome:** rules silent (implementation assumption).
- **Status:** ACCEPTED.
- **My view:** accept, under R-14's "minimal disruption", as R-18 and R-22 do: the player has left and nothing is held up.
- **Answer (Jonathan, 2026-12-05):** "Accepted." With R-27's answer, the leaver's cards staying face up is only visual.

### R-29 A player who quits after confirming in 42 may still get the tokens
- **Rules:** p. 11: a player may gain a Permanent Asset when they have 4 cards of a type. Silent on a player who confirms and then leaves.
- **Code:** `actConfirmPermanentAssets` stores the choice (`:4789`); `stGrantPermanentAssets` loops over `gained_permanent_assets` (`:6234`) with no `zombie_players` check, so the choice is granted even if its player has left before 43 runs.
- **Outcome:** rules silent (implementation assumption).
- **Status:** ACCEPTED. Not played [inferred].
- **My view:** accept. The choice was made while the player was still in the game, and taking it back would change `stGrantPermanentAssets` for no gain.
- **Answer (Jonathan, 2026-12-05):** "Accepted."

### R-30 A leaver's personal objectives are skipped at the end
- **Rules:** p. 13: "Objectives: add up the number of points you gained for Shared and Personal Objectives." Silent on a player who has left.
- **Code:** `stPreGameEnd` skips a player for whom `isPlayerZombie()` is true (BGA's `player_zombie` flag, `:6454`), so no personal objective is scored for them, there is no `scored_personal_objectives` entry and no objective log line. The client reads `score_tracker` for every player and `scored_personal_objectives` through `Object.entries`, so nothing reads a missing entry. Seen on Studio in P2.6–P2.7's list v8 (table 1014935): the scorecard has the leaver's row, the opponents' objectives box has the leaver's cards, and the objective log lines are for the other two players only.
- **Outcome:** rules silent (implementation assumption).
- **Status:** ACCEPTED.
- **My view:** accept, as R-27 to R-29.
- **Answer (Jonathan, 2026-12-05):** "Accepted with your caveats." The skipped scoring stays. The missing objective log line stays in `TODO.md` with the note below, assigned to P8.
- **Jonathan's note (2026-12-05):** "No log line for Z's objectives. There probably should be, but it is a very low priority." (Z was the leaver in that game.)

## Characters: Rope Gun's Water

Added in P3.4 (2026-12-06), noticed while choosing the playtest's characters (Rope Gun, against `RULES.md` p. 15). Code locations are lines at `8f752b5`.

### R-31 Rope Gun's ability: "may" in the code's text, "must" in the rules
- **Rules:** p. 15, Rope Gun: "You must use 1 less `[Water]` on each Pitch you climb." with "No effect if the Pitch does not require Water."
- **Code:** the ability text players see says "may": `material.inc.php:4814`, "You may use 1 less Water on each Pitch you climb." The behaviour follows "must" **[inferred]**: `modules/utils.js` `checkRequirements` (`:4370`) takes 1 off the Pitch's Water whenever the Pitch needs Water and the player is Rope Gun, and offers no choice. The climb sends the requirements the client computed (`actConfirmRequirements` and `actRiskIt`, `Game.php:1173`, `:1186`; Water read at `:1212`), so the server charges the reduced Water. Not seen on Studio.
- **Outcome:** discrepancy (the ability text only; the behaviour matches the rules **[inferred]**).
- **Status:** OPEN.
- **My view:** align the text with the rules ("You must use 1 less Water…"), keeping the behaviour. The ruling is Jonathan's (P5 or later).

## Portaledge: a type with no Card left

Added in P5.4 gate 1 (2026-12-21), from the rules check of the trade, the rest, the Climbing Card draws and the refill against `RULES.md` pp. 7, 8 and 11. Code locations are lines at `0ee551c`. Nothing else disagreed.

### R-32 Gaining a Card of a type when none is left
- **Rules:** p. 8: "Choose a Card from The Portaledge and add it to your hand", and "If a stack on The Portaledge runs out, refill it with 7 more, using Cards from the discard pile." Silent on a type whose Cards are all in hands and on Asset Boards.
- **Code:** the five automatic draws in Climbing Card code (`Game.php:1283`, `:1722`, `:2536`, `:2606`, `:2855`) assume a card comes back.
- **Outcome:** rules silent.
- **Status:** ANSWERED. Not implemented: P5.8's code (`TODO.md`).
- **Answer (Jonathan, 2026-12-21, P5.4's decision 7):** an automatic gain of a type with no Card left anywhere gives nothing.

## The board: summits and bails

Added in P5.5 (2026-12-23), from the rules check of the board against `RULES.md` p. 9 (movement, later ascents, The Ledge and The Headwall) and p. 12 (The Trifecta). Code locations are lines at P5.5's last code commit, `f7523c8`. Nothing else disagreed.

### R-33 Several climbers on a summit
- **Rules:** p. 9: "You cannot climb the same Pitch twice, or a Pitch that another Climber is on, unless it is a summit Pitch. Summits can be shared by any number of Climbers."
- **Code:** until P5.5 the client offered no Pitch with a climber on it, summits included, and the server sent the neighbours unchecked. Now `Model\Board::climbablePitches` (`modules/php/Model/Board.php:230`) sends what can be climbed. Since P5.6 gate 1 (`af3f83a`) the server refuses any other Pitch.
- **Outcome:** discrepancy.
- **Status:** FIXED in `4a4fee9`.
- **Answer (Jonathan, 2026-12-22, P5.5's decision 3):** any number of climbers can stand on a summit. The player can climb the neighbouring Pitches, minus those the player has climbed, minus those another climber is on unless it is a summit.

### R-34 The previous Pitch after an earlier bail
- **Rules:** no passage (the bail isn't in `RULES.md`: R-1).
- **Code:** until P5.5 a bail took the last Pitch but one of the climbed Pitches, which an earlier bail doesn't change: a second bail could leave the climber where it was, or put it on the wrong Pitch. Now `Model\Board::previousPitch` (`:295`) follows the moves.
- **Outcome:** suspected bug, confirmed.
- **Status:** FIXED in `7d08c19`. For the rulebook revision, with R-1.
- **Answer (Jonathan, 2026-12-22, P5.5's decision 4):** a bail steps back along the real route. After B → A, a second bail goes to the Pitch before A, or off the board. After B → A, then climbing C, a bail from C goes to A.

### R-35 A bail onto a Pitch another climber is on
- **Rules:** silent. The bail isn't in `RULES.md` (R-1); p. 9 forbids climbing a Pitch another Climber is on, unless it is a summit, but a bail isn't a climb.
- **Code:** `Model\Board::bail` (`:279`) doesn't look at who is on the Pitch: the two share it, each with a spot of its own (seen in P5.5's playtest, table 1027006, B4).
- **Outcome:** rules silent (implementation assumption).
- **Status:** OPEN. To be decided by Jonathan and the publisher after the migration, in P8's planning.
- **My view:** sharing, as today, is the simplest candidate: it needs no change, and the page shows both climbers.


## Climbing: what pays for a Pitch

Added in P5.6 gate 1 (2026-12-24), from the rules check of the climb against `RULES.md` p. 7 (Risk It), p. 8 (the requirement tokens and Spider Stick), p. 9, p. 11 (Permanent Assets), p. 12 (the shared objectives; The Trifecta) and p. 15 (the characters). Code locations are lines at gate 1's last code commit, `bc46fa6`. Nothing else disagreed.

**Checked again after P5.6 gate 2** (2026-12-25): the same pages against the client (`modules/js/components/Requirements.js`, `Trifecta.js`, `modules/js/model/ClimbCost.js`, `modules/js/states/ClimbOrRest.js`). No rules finding.

### R-36 "You must use Cards" for a substitution
- **Rules:** p. 15. The Dirtbag: "You cannot use a Permanent Gear Token for this substitution; you must use Cards." Bionic Woman and Bold Brit have the same rule for theirs. Nothing says whether Borrowed Rack or Guidebook can stand in.
- **Code:** the page lets a Permanent Asset token, or Borrowed Rack for The Dirtbag, pay for a substitute. `ClimbCost::payment` (`modules/php/Rules/ClimbCost.php:85`) reports it (`NO_CARD_WHERE_DUE`) but lets it through; `fewestMissing` (`:122`) counts such a substitute as missing.
- **Outcome:** discrepancy (the tokens); rules silent (Borrowed Rack and Guidebook).
- **Status:** FIXED in P5.6 gate 2 (2026-12-25): the page in `399c521`, the server's refusal in `788edf4`.
- **Answer (Jonathan, 2026-12-23, P5.6's decision 8; 2026-12-24):** Bold Brit's one Gear, The Dirtbag's substitute Gear and Bionic Woman's substitute Skill must be Cards, never Permanent Asset tokens. So Borrowed Rack and Guidebook don't stand in for a substitute either. Borrowed Rack does cover Bold Brit's one Gear: that is the Pitch's own Gear, not a substitute.

### R-37 Bold Brit on a Pitch climbed before
- **Rules:** p. 15: "You must use only 1 `[Gear]` Card on each Pitch that requires Gear." p. 9, Second and Third Ascents: the second climber uses 1 less Asset, the third 2 less. Nothing says how the two combine.
- **Code:** the page keeps asking for the Gear after he has ignored it, so "Climb" stays disabled, or he pays a Gear too many (`TODO.md`).
- **Outcome:** rules silent.
- **Status:** FIXED: the server in `af3f83a`, the page in `399c521` (P5.6 gate 2, 2026-12-25). For the rulebook revision.
- **Answer (Jonathan, 2026-12-23, P5.6's decision 9):** ignoring his one Gear removes it.

### R-38 The Trifecta always counts for Jolly Jammer
- **Rules:** p. 12: a player who climbs The Trifecta chooses one type of Pitch it counts as.
- **Code:** `modules/php/Rules/Setup.php:493` lists The Trifecta (Pitch 36) among the Crack Pitches of shared objective 5, so it counts for Jolly Jammer whatever type was chosen. Run: Slab, Roof and Crack each add 1. The other type and exposure lists agree with the material.
- **Outcome:** discrepancy.
- **Status:** FIXED in `daa7795` (P5.6 gate 2, 2026-12-25; `DECISIONS.md`, "P5.6: …", G2-9). New tables only: the list is stored at setup.
- **Answer (Jonathan, 2026-12-24):** a deviation, to be fixed: Pitch 36 comes off the list.

### R-39 Must Phil leave an Asset unpaid?
- **Rules:** p. 15 says only that he rolls the Risk Die on every Pitch he climbs.
- **Code:** the page makes him choose one Asset to risk when there is one. The server reports a payment for everything (`PHIL_PAID_ALL`) and lets it through.
- **Outcome:** rules silent.
- **Status:** FIXED in `788edf4` (P5.6 gate 2, 2026-12-25): the server refuses it. For the rulebook revision.
- **Answer (Jonathan, 2026-12-24):** Phil must leave one Asset unpaid when there is one to risk, as today's page makes him.


## The Climbing Card: the Crimper who leaves, and what an undo may take back

Added in P5.7 (2026-12-26), from the rules check of the Climbing Card's draw, the pass, the undo and the Crimper's choice against `RULES.md` p. 7 (Step 3), p. 8 (choosing an option, passing) and p. 15 (Cool-headed Crimper), and from its playtest. Code locations are lines at P5.7's last code commit, `3970b3a`. Nothing else disagreed.

### R-40 A Crimper who leaves while choosing between two Climbing Cards
- **Rules:** p. 15 has the Crimper draw two Climbing Cards, choose one and discard the other. Silent on a player who leaves before choosing.
- **Code:** until P5.7 the clean-up after the turn asked for the one card in play, got two, and threw. Now `ClimbingCards::discardInPlay` (`modules/php/Rules/ClimbingCards.php:128`) discards both.
- **Outcome:** rules silent.
- **Status:** FIXED in `9258962` (the server) and `6a580db` (the page). Played in P5.7's playtest (table 1028637, B5).
- **Answer (Jonathan, 2026-12-25, P5.7's decision 4):** in line with R-22: both cards are discarded, the second one drawn on top, neither is resolved, and the turn passes.

### R-41 An undo must not take back hidden information
- **Rules:** no passage. Undo is a BGA feature (R-17, R-21).
- **Code:** the only savepoint is the one at the Climbing Card's draw (`modules/php/Rules/ClimbingCards.php:33`, `:48`), so "Undo Climbing Card" also gives back a Summit Beta token used while the card was up. After Simul Climb, the player has seen the Cards from the Asset deck. Bomber Anchor is the same. The page hides the button after a die roll and for Climbing Card 19; the server doesn't check (`undo`, `:138`).
- **Outcome:** implementation-only feature.
- **Status:** ANSWERED. Not implemented yet: owner P5.8, its second fix.
- **Answer (Jonathan, 2026-12-26, from P5.7's playtest, table 1029437, A4):** "Any summit beta token that reveals hidden information (like cards on the top of the Asset deck) must not be undoable." **What it means for the code:** when Simul Climb or Bomber Anchor is used while a Climbing Card is up, Undo Climbing Card goes back only to the moment after the token, and the button is hidden while there is nothing to take back. Energy Drink and Rerack stay undoable. The server follows the same rule as the page, also after a die roll and for card 19. This is the exception to R-17 and R-21.
