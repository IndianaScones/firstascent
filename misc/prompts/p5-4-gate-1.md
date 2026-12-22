Machine: desktop. Repo: D:\Documents\BGA Studio\firstascent. Work folder: D:\Documents\BGA Studio\.

# P5.4 gate 1: the Portaledge service, the stack counts, four merged notifications, the refill, the Portaledge's server bugs and D7

You're working in the First Ascent repo, a Board Game Arena game being migrated from BGA's legacy framework to the current one. This is a new session. It runs **gate 1 of slice P5.4** in `misc/docs/MIGRATION_PLAN.md` ("Phase P5": the shared shape, "Shared shape of each slice"; P5.4's row at `:1066`). P5.4 is the Portaledge: rest, trade, card draws, refills. Gate 1 is the server: the service, the payloads and the server fixes. Gate 2 (the client) is a later session with its own prompt; this session records its decisions (decision 14) but doesn't implement them.

For context, read `misc/docs/progress.md`'s top two entries (P5.3 gate 2 and gate 1) and the `DECISIONS.md` entry "P5.3: …" (`:344`). P5.3 gate 1 is the pattern: a service and a model, a merged `_private` notification, D7 input checks, a PHP harness with mutants.

It runs under the **lighter process** (`DECISIONS.md`, "A lighter step process"; P5.4 isn't on the full-rigor list), plus a PHP harness with mutants for the logic the fixes change. Follow `misc/docs/PROCEDURES.md`: "Step workflow", "Session conventions", "Playtest lists" and "Docs and the progress log". This session runs the whole gate, from the start check to the push. If the context runs out, a second session picks up from the working tree and your notes in the work folder. Use `p5-4-g1-` for work-folder names.

**This gate may change code in these files only:**
- new: `modules/php/Rules/Portaledge.php`;
- `modules/php/Game.php`, `modules/php/UtilTrait.php` and `modules/php/Model/Cards.php`;
- `modules/php/States/Resting.php`, `SelectPortaledge.php`, `PortaledgeAll.php` and `ClimbOrRest.php`: only their delegations;
- `modules/js/Game.js`: only the four notification families' registrations, their ignore checks and their dispatches (decision 5);
- `misc/tests/drawing.php`: only what the moved draw needs (its fake `Game` answering the new service, H5's call); it must still pass 27/27;
- new harness: `misc/tests/portaledge.php` (not deployed).

Read only: everything else, including the rest of the client. If the reading finds a reason to change any other file, or to change anything a player sees beyond the `fix:` commits below, stop and ask.

Docs you may edit:
- `progress.md`, `MIGRATION_PLAN.md` and `DECISIONS.md`;
- `RULES_CHECK.md`, `TODO.md`, `UX_CHANGES.md` (decision 14's UX-13) and `BGA_PITFALLS.md` (framework facts only);
- `CLAUDE.md` (the "Now:" line and the file table);
- the new `misc/prompts/p5-4-gate-1.md` (this prompt).

No deploy and no Studio file operations (I do both). Nothing on Production. No installs.

**Why this gate matters:** every rest, every trade and many Climbing Cards draw through the code it moves. The code refills a stack before it deals the last card, never shuffles the new cards, and fails when fewer than seven cards of a type are left. Two Climbing Cards send other players the wrong Summit Beta tokens, and Party on the Ledge (card 49) stops the other player from climbing until F5. Apart from the `fix:` commits, players must see no change.

## Start check

HEAD is `0ee551c` (`docs: P5.3 gate 2 done …; P5.3 done`), level with `origin/main`. Every line number in this prompt is at `0ee551c`. If anything differs, stop and report.

## Read first

- `MIGRATION_PLAN.md`:
  - "Phase P5": the shared shape, including "Client naming and shape" with the client-model rule; P5.4's row (`:1066`);
  - §2.1 (the verbatim-move protocol);
  - §3.1's rows for `Model\Cards` (`:1183`) and `Rules\Portaledge` (`:1190`);
  - §4.1 (`:1241`); §4.1.1's `selectPortaledge` (`:1302`) and `resting` (`:1308`) rows; §4.3.1's P5.4 rows (`:1427–1430`), for gate 2;
  - §5.4: the Q-R5 (`:1502`) and B3 (`:1513`) rows; §8.4.
- `DECISIONS.md`: "A lighter step process"; the P5.2 and P5.3 entries.
- `RULES.md` p. 7 ("Trade in Cards", resting), p. 8 ("Gain Asset Cards", "What is The Portaledge?") and p. 11 ("Rerack Phase", Step 1); `RULES_CHECK.md`: R-5 (`:62`), R-16 (`:172`).
- `TODO.md`: the refill and card 49 items (`:53–55`), the hidden Portaledge (`:56–58`), the card 15 b spectator item (`:64`), the duplicate card (`:73`), the trade's discard snap (`:101`), the stale top-card writers (`:123`), the stacks as decks (`:192`).
- `BGA_PITFALLS.md`: "Client", facts (d), (j) and (p); "Replays".
- `modules/php/Game.php`:
  - the properties and the constructor (`:26–58`); `getAllDatas`' `empty_portaledge` (`:182–187`);
  - `actConfirmTrade` (`:1110–1183`), `actRest` (`:1185–1198`);
  - `actConfirmPortaledge` (`:3117–3119`), `portaledgeEntryArgs` (`:3122–3124`), `confirmPortaledge` (`:3126–3311`), and `actConfirmBomberAnchor` (`:3950`), which calls the body at `:3973`;
  - `argSelectPortaledge` (`:4501–4553`), `argResting` (`:4623–4631`), `stPortaledgeAll` (`:4704–4718`);
  - the seven `drawFromPortaledge` calls: `:1130`, `:1283`, `:1722`, `:2536`, `:2606`, `:2855`, `:3173`;
  - in `actConfirmClimbingCardChoice`: the automatic draw (`:1269–1292`), card 49's first half (`case $share`, `:1455–1470`), `case $portaledge_choose` (`:1527`), cards 15 and 24 (`:1707–1823`), the two `confirmClimbingChoice*` payloads (`:1860–1900`) and the `refill_portaledge` reset (`:2049`);
  - in `confirmAssetsForDiscard`: cards 7, 31, 46 and 48 (`:2511–2588`), card 57 (`:2597–2655`);
  - in `actConfirmSelectedOpponent`: card 49's second half (`:2825–3014`).
- `modules/php/UtilTrait.php`: `getHandAssets` (`:246`), `updateResourceTracker` (`:458`; the Water/Psych maximum), `drawFromPortaledge` (`:573–637`), the debug functions `debug_thinAssetDeck` (`:1170`) and `debug_giveAssets` (`:1190`).
- `modules/php/Rules/Drawing.php` and `modules/php/Model/Cards.php` (the shape and comment style); `States/Resting.php`, `SelectPortaledge.php`, `PortaledgeAll.php`, `ClimbOrRest.php`, `Traits/AnyTimeSummitBetaActions.php`.
- `modules/js/Game.js` (read only, apart from decision 5): the registrations (`:6302–6304`, `:6334–6340`, `:6350–6352`) and the bodies `notif_confirmTradePublic` (`:6810`), `notif_confirmTradePrivate` (`:6896`), `notif_automaticPortaledgeOpponent` (`:8681`), `notif_automaticPortaledge` (`:8693`), `notif_confirmPortaledgeOpponent` (`:8706`), `notif_confirmPortaledge` (`:8745`), `notif_shareEffectPrivate` (`:8980`), `notif_shareEffectPublic` (`:9025`), and P5.3's dispatch pattern in `modules/js/notifications/Drawing.js` (`confirmAssets`). The senders: `onConfirmTrade` (`:3039`), `onSelectPortaledge` (`:3749`), `onConfirmPortaledge` (`:3882`), `onRestWaterPsych` (`:3911`).
- `modules/js/Utils.js` (read only): `parseClimbingEffect` (`:2468`; it reads keys for `automaticPortaledge*`), `portaledge` (`:2584`), `portaledgeOpponent` (`:2777`), `refillPortaledge` (`:2892`).
- `_ide_helper.php`: `NotificationMessage`, the Deck's methods and the declared types of every framework method the moved code calls.
- The harness patterns: `misc/tests/drawing.php`, and P5.3 gate 1's scripts in `p5-3-g1-harness\` (reverse maps, method sets). Copy them; don't change that folder.

## Decisions

All mine, 2026-12-21. Decisions 6 and 7 are rules decisions.

1. **Gates, sessions, rigor.** Gate 1 is this session: (a) and (b) of the shared shape, plus P5.4's server fixes, a debug function and one playtest. Gate 2 is the client and the client fixes. *Why:* as in P5.3, the server fixes touch only the code this gate moves or reads.

2. **Commit (a1), `struct:` the Portaledge service.** `modules/php/Rules/Portaledge.php` (namespace `Bga\Games\FirstAscent\Rules`, class `Portaledge`, constructed with the `Game`), kept as `public Rules\Portaledge $portaledgeRules`, built after `drawingRules`. Check `_ide_helper.php` for a clashing member; if one clashes, stop and report. Move:
   - `UtilTrait::drawFromPortaledge` as `draw`; its seven callers follow;
   - `Game::actConfirmTrade` as `confirmTrade`; `Game::actRest` as `rest`;
   - `Game::actConfirmPortaledge` as `confirmPortaledge` (the player's entry) with the private `portaledgeEntryArgs`; the body `Game::confirmPortaledge` as `takeFromPortaledge`, public, which `actConfirmBomberAnchor` calls at `:3973`;
   - `stPortaledgeAll` as `portaledgeAll`; `argResting` as `restingArgs`; `argSelectPortaledge` as `selectPortaledgeArgs`.

   The State classes call the service directly. **The boundary:** the five automatic draws inside climbing-card code (`:1283`, `:1722`, `:2536`, `:2606`, `:2855`) stay where they are, in P5.8's code; only the call changes. **§2.1's protocol:** this commit holds nothing else. The allowed residual is `$this->` → `$this->game->` for `Game`'s members and the renames above. Check it with a reverse map by script and report the residual. No `strict_types` in `Portaledge.php`, for the reason recorded for `Setup.php` and `Drawing.php`; list the calls that pass strings to typed framework methods.

3. **Commit (a2), `struct:` the stack counts.** `Model\Cards` gains `portaledgeCounts(): array`, `['gear' => int, 'face' => int, 'crack' => int, 'slab' => int]`, from the four queries `getAllDatas` runs today (`:182–187`). `getAllDatas` sends it as a new key, `portaledge_counts`, and derives `empty_portaledge` from it, with the same shape and order as today. Note that setup writes the locations as `portaGear` and a refill as `portagear`: MySQL compares them without case, so the harness's fake database must too.

4. **Commit (b), `struct:` four merged notifications, with post-state.** Each public/private pair becomes one `notify->all` with `_private` and `'_merge_private' => true`, as `confirmAssets` does in `Rules/Drawing.php`:

   | New type | Replaces | Sent from |
   |---|---|---|
   | `confirmPortaledge` | `confirmPortaledgeOpponent`, `confirmPortaledge` | `takeFromPortaledge` |
   | `automaticPortaledge` | `automaticPortaledgeOpponent`, `automaticPortaledge` | `confirmAssetsForDiscard`, twice (cards 7/31/46/48; card 57) |
   | `confirmTrade` | `confirmTradePublic`, `confirmTradePrivate` | `confirmTrade` |
   | `shareEffect` | `shareEffectPublic`, `shareEffectPrivate` (sent twice) | `actConfirmSelectedOpponent`, card 49 |

   - The public args and log are today's public ones, and each private recipient's args and log are today's private ones, unchanged, each with its own `i18n` and `preserve`. `shareEffect` has **two** private recipients, the climber and the chosen opponent.
   - **Every key a private body reads is in its private args,** so no body depends on whether the server also merges the public args. The dispatch reads `player_id` (and `opponent_id` for `shareEffect`), so both must be there: today `confirmTradePrivate` has no `player_id`; add it.
   - **New post-state,** read by nothing until gate 2: `portaledge_counts` in the public and every private args of all four types; `hand_assets` (`getHandAssets`) in the private args that lack it (`confirmTrade` has it); in `shareEffect`, both players' Water and Psych, as `player_water_psych` and `opponent_water_psych`, in the shape `confirmPortaledge` sends today.
   - `portaledge_counts` also goes into the other payloads whose code draws from the Portaledge: both `confirmClimbingChoice*` payloads, `climbingCards15And24Public` and `climbingCards15And24Private`. Nothing else in those four changes in this commit. Spectators get no notification from cards 15 b and 24 b today (`TODO.md:64`, P5.8), so their counts stay stale after them: record it for gate 2.
   - **`shareEffect` also carries `refill_draw`** (1, 2 or null): which of card 49's two draws refilled the stack, 1 the climber's (made earlier, in `actConfirmClimbingCardChoice`; its record is still in the `refill_portaledge` global), 2 the opponent's. Gate 2's client needs it to deal the two draws in order.

5. **Commit (b), the client half, in the same commit.** In `Game.js`, each family gets one release-form registration of the new type and one dispatch method, and its ignore check goes. The dispatch returns the private body for the player (for `shareEffect`: the player or the opponent) and the public body otherwise, by the old ignore checks' own conditions. The dispatch for `confirmPortaledge` and `automaticPortaledge` takes the plain name, so today's private bodies need new names (`notif_confirmYourPortaledge`, `notif_yourAutomaticPortaledge`, or better); declare them. The eight bodies don't otherwise change. Counts, on code only: `registerNotification(` 65 → 61, `setIgnoreNotificationCheck(` 14 → 10. Show by key lists that every key each body reads, including through `parseClimbingEffect`, is present in its args with the same value as today. The one exception is `shareEffect`'s opponent copy, which lacks two keys today; (c3) adds them (decision 9).

6. **Commit (c1), `fix:` the refill** (R-5, Q-R5).
   - **Today,** with one card left, `draw` refills first and then deals from the new cards, so the old last card ends up at the bottom. The new cards are never shuffled: they are chosen and stacked in card-id order, so a player who knows the discard pile could work out the next draws. I ran both through the harness.
   - **The fix:** `draw` deals the stack's top card. If the stack is then empty, it refills it with up to seven cards of the type: from the discard pile first (a random choice when it holds more than seven of the type), then from the Asset deck (chosen at random), and the new cards are shuffled before they go into the stack. If the stack is already empty when the draw starts, it refills before dealing.
   - **The Asset deck is not reshuffled** after a top-up: taking cards out of it reveals nothing about the order of the rest. That answers Q-R5's check.
   - **Fewer than seven left:** the refill takes what exists. Today the fixed loop to seven throws an undefined key. If nothing of the type exists, there is no refill and no refill record, and `draw` returns null.
   - **The record:** `refill_portaledge[<deck>]` stays `[from discard, card index]`, with a third element, the number taken from the Asset deck. Today's client reads only the first two; gate 2 uses the third. `last_card` stays as the callers compute it.
   - The `$remaining_cards` parameter goes, since `draw` reads the stack itself; its seven callers follow (they keep their own query for `last_card`).
   - Which card shows on the discard pile after a refill takes its top card is unchanged (the first remaining card by id goes on top, which isn't the next card down). File it in `TODO.md`.

7. **An automatic gain of a type with no card left anywhere gives nothing** (my ruling). Don't implement it here: the five automatic draws are P5.8's code. File it with owner P5.8, together with a Climbing Card that asks for more cards than exist (state 24 then offers no valid draw).

8. **Commit (c2), `fix:` a leftover refill record.** `confirmTrade` never clears the `refill_portaledge` global, and neither do cards 15 b and 24 b. The next draw of that type can then play a refill that didn't happen. Clear it after the notifications are sent, as the other senders do. Show that every path that draws now clears it, card 49's two halves included.

9. **Commit (c3), `fix:` the other players' Summit Beta tokens.** Two senders give a player the wrong `player_token_tracker`, which the client then uses for that player's own tokens until F5:
   - cards 15 b and 24 b send every opponent the **climber's** tracker (`Game.php:1814`). That is also hidden information. Send each recipient their own.
   - card 49 sends the opponent none (`TODO.md:55`: they can't climb until F5). Add the opponent's own `player_token_tracker`, and the `asset_discard_top_card` that copy also lacks.

   Search every other private payload for a tracker that isn't its recipient's; report what you find and don't fix it here.

10. **Commit (c4), `fix:` card 57 option a.** Its `automaticPortaledge` sends `portaledge_type` as the translated "Gear" (`:2619`), so in every tab but the climber's `portaledgeOpponent` looks for `#portaGear` when the stack refills, throws, and holds the queue until the backstop (by reading). Send `gear`. Its payloads also lack `asset_discard_top_card`; add it to both. The log line doesn't change.

11. **Commit (c5), `fix:` the input (D7, B3).** In `confirmTrade` and in `confirmPortaledge` (the player's entry, **not** `takeFromPortaledge`: Bomber Anchor's input is P5.10's), before any write, refuse with `throw new \Bga\GameFramework\SystemException("Bad value for: <name>")` when:
    - **the trade:** `traded_resources` isn't three different ids of cards in the active player's hand, all of one type; or `portaledge_to_draw` isn't `gear`, `face`, `crack` or `slab`; or no card of that type exists in the stack, the discard pile or the Asset deck, counting the traded cards when they are of that type;
    - **both Portaledge draws:** a value is negative, or more cards of a type are asked for than exist (`selectPortaledgeArgs()['remaining_cards']` counts them);
    - **in `selectPortaledge`:** the list doesn't have four values, doesn't add up to the card's `portaledge_num`, or asks for a type outside its `portaledge_types` when it has any;
    - **in `resting`:** the list doesn't have six values, doesn't add up to `restingArgs()['rest_num']`, or takes Water or Psych above the player's maximum (R-16; the same maximum as `updateResourceTracker`).

    Compare with the types the values really have (strings, after the `strval` mapping). Read every client sender of both actions and every state that enables them, and show that every draw and trade the client can send passes, apart from two cases I accept: a type with fewer cards left than the player picks (the client doesn't check the stock), and Water or Psych above the maximum from a tab whose own numbers are stale (G2-4's hidden-tab bug), which today loses the extra silently. **Stop and report** if another can't.

12. **Commit (t), `tool:` `debug_thinPortaledge(string $type, int $left)`,** Studio only and guarded as `debug_thinAssetDeck` is, with `reload: true`: keeps the top `$left` cards of that stack and puts the others on top of the discard pile. It refuses an unknown type and a `$left` below 0 or not below the stack's size. *Why:* nothing can set a stack's size today, so a refill needs many draws.

13. **The harness, `misc/tests/portaledge.php`** (its own `tool:` commit after the fixes), on `drawing.php`'s pattern: a fake Deck with ordered locations (without case, decision 3), a fake `Game` limited to the real file's method set, the real `Model\Cards` and `Rules\Portaledge`. At least:
    - P1: a draw from a stack of two or more: the top card, no refill;
    - P2: the last card is the one dealt, then seven new ones; over many runs their order isn't always the id order, and with more than seven in the discard pile the choice varies;
    - P3: top-up from the Asset deck, the counts in the record, the deck's remaining order unchanged;
    - P4: fewer than seven left; none left; an empty stack with cards in the discard pile;
    - P5: valid trades, rests (5 and 6; Water and Psych; at the maximum) and Climbing Card draws (one type, several, a type limit) pass;
    - P6: each refusal of decision 11, with no write before it;
    - P7: the refill record is cleared after a trade, and a following rest sends none;
    - P8: each merged notification: one send, the public args without private keys (no card id or type arg of a drawn card), each private recipient's keys;
    - P9: Bomber Anchor's path (`takeFromPortaledge`) isn't subject to decision 11;
    - P10: `portaledgeCounts()` against the stacks after a refill, and `empty_portaledge` derived from it.

    Cards 15, 24, 49 and 57 live in methods too large for the fake `Game`: check their payloads by a script over the source (the recipient's id in each tracker, the keys), and in the playtest.

    Mutants (each must turn at least one case red; don't commit them): refill before the deal; no shuffle; the first seven by id; the loop fixed at seven; the record not cleared; each check of decision 11 dropped in turn; a drawn card's id added to the public args. Run the harness on the code at (b) too: the fixes' cases must be red there. Record every summary line and each mutant's red line.

14. **Gate 2's decisions, to record now.** Record them in the `DECISIONS.md` entry, and in `MIGRATION_PLAN.md` and `TODO.md` where noted. Don't implement any of them.
    - **G2-1, its shape:** the client half and the client fixes, under the lighter process, one session and one playtest, with probes at a stop before any code change and a browser harness with mutants for the two state classes. First, §4.3.1's P5.4 rows in their own `struct:` commit.
    - **G2-2, the pieces:** `components/Portaledge.js` (`this.portaledge`: the popup, the +/− controls, the rest's Water and Psych, the draws, the refill), `notifications/Portaledge.js` (`this.portaledgeNotifications`: this gate's four types), and the JS state classes `Resting` and `SelectPortaledge`, whose leave removes the +/− controls and the picks. The trade's click path stays in `Game.js` and calls the component; P5.6 takes it with `ClimbOrRest`. The two handlers of cards 15 and 24 stay P5.8's, apart from their executor (§4.3.1).
    - **G2-3, the model:** `ClientModel` gets the stack counts, written from every payload that carries `portaledge_counts`.
    - **G2-4, fixes with a known cause:** card 49 deals the climber's card, then the opponent's, with the refill where it really happened (T20, F12); a hidden Portaledge reappears before cards move (T21's Portaledge half); the leftover `portaledge_open` class; the resting numbers in dark mode (T6); the two `this.asset_discard_top_card` writers (`:8684`, `:8696`). Two new ones, by reading: `portaledgeOpponent` compares the refill's card index, which runs across types, with its own per-type counter, so in other tabs a refill in a draw of several types is skipped or plays at the wrong card; and in a tab that doesn't animate, `portaledge()` never updates the resting player's own Water and Psych.
    - **G2-5, measured first, fixed only with a shown cause:** the refill's oversized first step (T19); the trade's discard snap; the duplicate card left in `#deck_draw_1`, which now has an owner.
    - **G2-6, UX:** the Portaledge stacks shown as decks is a visible change, so it isn't P5.4's. Register it as **UX-13** in `UX_CHANGES.md`: proposed, no decision, mine and Garrett's, P8, next to UX-12; source `TODO.md:192`. The counts it needs are in the payloads from this gate.

15. **Rules check (§5): pp. 7, 8 and 11 against the Portaledge service.** The trade (three of one type for one of choice); the refill (discard pile first, seven cards; R-5 with decision 6); "all players" draws clockwise from the current player, and "all other players"; the rest (5, or 6 for Phil and the Free Soloist; any mix; R-16). New `RULES_CHECK.md` items from the next free number, deviations and silent areas only, status OPEN, each with your view; decisions 6 and 7 go in as my answers. If nothing else disagrees, write "no rules finding" with the pages checked.

## Static checks

- **Commits:** a script check that each commit changes exactly its files, and that the commits equal the reviewed diffs (`cmp`).
- **PHP:** `php -l` on every changed and new file at each commit; at the end `technique_matching.php modules/php/Game.php`, `starting_spread.php` (12/12) and `drawing.php` (27/27).
- **The move (a1):** the reverse map with its residual.
- **"Static checks for any step that deletes code"** (`PROCEDURES.md`): the tokenizer's method sets of `Game.php` and `UtilTrait.php` lose exactly the moved methods and gain only `debug_thinPortaledge`; every `$this->game->X()` in `Rules/`, `Model/`, `States/` and `States/Traits/` resolves to a public method, every `$this->game->prop` is public; no code (PHP or `misc/tests/`) calls a moved method by its old name.
- **The client:** `node --check` on a `.mjs` copy of `Game.js` at (b); decision 5's counts and key lists; none of the eight old type names left as a notification type, server or client.
- **Hidden information:** by script and by reading, no public payload names a drawn card, and no private payload carries another player's hand or tokens, beyond what decision 9 reports. One is known by reading and isn't this gate's to fix: card 49's public args carry `climbing_card_info`, whose `portaledge_id` is the climber's drawn card. File it with owner P5.8, with anything else you find.
- **T29:** no fixed-length assumption on a player id in the new code.
- **The production path:** by reading, nothing new runs outside the moved flows, their payloads and `getAllDatas`.
- **The harness:** all cases pass at its commit; each mutant red. I re-run it, and my runs are the reference.

## The playtest (one list)

Apply "Playtest lists" as it stands. Read each flow's code path before prescribing it, simulate every setup against the code (`debug_*` in `UtilTrait.php`; card data in `material.inc.php`: Asset types from `:15`, Crack 1–7, Slab 8–14, Face 15–21, Gear 22–37; Climbing Cards ~`:1892`), and check it against `RULES.md`. Fresh tables only. Real time. Tabs only. Before the list goes out, write a coverage table in the work folder mapping each item below to its step.

- **Deploy (G1), from the repo:** the new `modules/php/Rules/Portaledge.php`; `modules/php/Game.php`, `UtilTrait.php`, `Model/Cards.php`, the four State classes, `modules/js/Game.js`. Nothing to delete.
- **Table A: 3 players and a spectator.** Keep the Cool-Headed Crimper out (the known spectator freeze).
  - A rest with several types plus Water or Psych. **The logs:** the rester's tab names the cards; another player's tab and the spectator's give counts. Say exactly what to compare.
  - Card 66 option a (all players draw, clockwise from the climber).
  - Card 49 option a: the chosen player holds at least one Summit Beta token; afterwards, **without F5**, that player selects a Pitch and climbs, and uses or selects their token. Compare the three logs.
  - Card 15 option b or 24 option b: an opponent holding a Summit Beta token still has their own token usable afterwards, without F5. The spectator's missing choice line and dimmer after these cards are known (`TODO.md:64`): the spectator presses F5.
- **Table B: 2 players.**
  - A trade that empties a stack (`debug_thinPortaledge` first, F5 in the other tab), then a later draw of the same type: no second refill (decision 8).
  - A refill during a rest.
  - Card 57 option a with the Gear stack at 1, the other player's tab in front: the refill plays and the game goes on at once.
  - Card 46 option b (the other `automaticPortaledge` sender).
  - Bomber Anchor in `climbOrRest`: discard, draw, and the turn goes on.
  - **D7 from the console:** in `resting`, an `actConfirmPortaledge` with a wrong total; in `climbOrRest`, an `actConfirmTrade` with cards of two types. Expected: refused, nothing changes, and the normal action then works. Write down each message shown.
- **Table C: 2 players, the replay (F13).** No debug call but `debug_endGameSoon`. At least one rest and one trade, played to the end; then the replay from each seat to the end: the drawn cards named in the drawer's own replay and counted in the other's, and no new error (the trade's known warnings in the trader's replay are in `TODO.md:63`).
- **Known, not findings in this gate:** card 49's double refill and its `[FA animation fallback]` warnings; the oversized first refill step; the trade's discard snap; the duplicate Portaledge card; `portaledge_open`; cards flying from off screen when the Portaledge is hidden. All are gate 2's.
- **Expected on every table:** no visible change but the fixes; no `[FA notif error]`, no `[FA notif backstop]`, no D6 message; no new console error; no red banner. Hidden tabs don't animate: name the tab to watch for everything visual.
- **For every console command, say exactly what to write down,** or "nothing to write down: it is in the saved console". Debug arguments go without quotes.

Shown by the harness only, so not in the list: the last card being dealt before the refill, the shuffle, and fewer than seven cards left.

Send the list with the diffs, the commit messages, the static checks (the reverse map's residual, the method sets, the counts, the key lists) and the harness and mutant lines, and wait for my results. On any outcome outside your expectations, or an error, stop and report; I decide. If a table regresses, say so before theorising: deploying a prefix of the commits separates them.

## Commits and docs

After my results pass:
- **`MIGRATION_PLAN.md`:** P5.4's row (the gates, gate 1 done with the commits, a one-line status); §3.1's rows for `Model\Cards` and `Rules\Portaledge` as built; the Q-R5 rows in §5.4 and §8.4 (decision 6); B3's row if it lists the slices.
- **`DECISIONS.md`:** one entry, "P5.4: gates; the Portaledge service; four merged notifications; the refill; the token trackers; D7; gate 2's decisions (2026-12-21)", recording decisions 1–15 and G2-1 to G2-6 with their reasons, and anything I decide during the gate.
- **`BGA_PITFALLS.md`:** fact (p), what the playtest shows of a notification with two private recipients.
- **`RULES_CHECK.md`:** R-5's answer (decision 6); decision 7; the new items, if any.
- **`TODO.md`:** card 49's TypeError, done with its commit; the cards 15 b/24 b, card 57, leftover refill and refill-order findings, done with theirs; owners for the items in decision 14; the filings of decisions 6 and 7; the stacks-as-decks item pointing to UX-13; new findings only besides.
- **`UX_CHANGES.md`:** UX-13.
- **`CLAUDE.md`:** the "Now:" line; file-table rows for `Rules/Portaledge.php` and the harness.
- **`progress.md`:** the entry, in the format of "Docs and the progress log", including the residual, the counts, the harness and mutant lines, the coverage with any gaps, and the rules check.

List any wrong line number or claim in this prompt in the entry.

Show me the commit messages and the docs diff together. On my approval:
- the code commits in the order (a1), (a2), (b), (c1)–(c5), then the `tool:` commits (t) and the harness, each staged by explicit path from its reviewed diff;
- then the `docs:` commit (including `misc/prompts/p5-4-gate-1.md`);
- then the push.

Model and effort: Opus 5.6, High; record them in the entry.

Finally, make sure `misc/docs/progress.md` holds this session's entry at the top, so the next session can pick up from it.
