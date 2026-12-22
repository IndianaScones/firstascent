<?php

namespace Bga\Games\FirstAscent\Rules;

use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\NotificationMessage;
use Bga\Games\FirstAscent\Game;

// The Portaledge service (P5.4; MIGRATION_PLAN.md §3.1, Rules\Portaledge): the draw from a stack and its refill, the trade,
// the rest, a Climbing Card's Portaledge draws (state 24, one player or all of them) and the args of states 24 and 33. The
// climbing-card code in Game.php calls draw for its automatic draws, and actConfirmBomberAnchor calls takeFromPortaledge.
// The code moved out of Game.php and UtilTrait.php keeps its text: $this-> became $this->game-> for Game's members, and
// calls between moved methods stay on $this. Renamed: drawFromPortaledge -> draw, actConfirmTrade -> confirmTrade,
// actRest -> rest, actConfirmPortaledge -> confirmPortaledge (the player's entry), its body confirmPortaledge ->
// takeFromPortaledge, argSelectPortaledge -> selectPortaledgeArgs, argResting -> restingArgs, stPortaledgeAll ->
// portaledgeAll. No declare(strict_types=1), as in Setup.php and Drawing.php: the moved code passes database strings to
// typed framework methods (playCard's id and pickCardForLocation's location_arg, for two), which strict types would refuse.
class Portaledge
{
    public function __construct(private Game $game)
    {
    }

    // Deals the top card of a stack to a player: the card's row, or null when no card of the type is left anywhere but in
    // hands and on boards. A stack emptied by the draw is refilled at once (RULES_CHECK.md R-5); one that was already empty
    // is refilled before the card is dealt. $card_idx is the draw's number within its notification, for the client.
    function draw($player_id, $type, $card_idx) {

        $deck = 'porta' . $type;
        if ($this->game->cards_and_tokens->getCardOnTop($deck) === null) { $this->refill($type, $card_idx); }
        $card = $this->game->cards_and_tokens->pickCardForLocation($deck, $player_id);
        if ($card && $this->game->cards_and_tokens->getCardOnTop($deck) === null) { $this->refill($type, $card_idx); }
        return $card;
    }

    // Refills an empty stack with up to seven cards of its type, shuffled: from the discard pile first (a random choice when
    // it holds more than seven), then from the Asset deck (chosen at random; the rest of the deck keeps its order, about
    // which this tells nothing). Records refill_portaledge[<deck>] = [from the discard pile, the draw's number, from the
    // Asset deck] for the notification; nothing left of the type: no refill and no record.
    private function refill($type, $card_idx) {

        $deck = 'porta' . $type;
        $sortType = function ($asset) use ($type) {
            switch ($type) {
                case 'gear':
                    return ($asset['card_type_arg'] >= 22);
                case 'face':
                    return ($asset['card_type_arg'] >= 15 && $asset['card_type_arg'] <= 21);
                case 'crack':
                    return ($asset['card_type_arg'] <= 7);
                case 'slab':
                    return ($asset['card_type_arg'] >= 8 && $asset['card_type_arg'] <= 14);
                default:
                    return false;
            }
        };
        $asset_discard = $this->game->getObjectListFromDb("SELECT card_location_arg, card_type_arg, card_id FROM cards_and_tokens WHERE card_location='discard'");
        $asset_deck = $this->game->getObjectListFromDb("SELECT card_location_arg, card_type_arg, card_id FROM cards_and_tokens WHERE card_location='asset_deck'");

        $discard_type = array_column(array_filter($asset_discard, $sortType), 'card_id');
        shuffle($discard_type);
        $discard_to_ledge = array_slice($discard_type, 0, 7);
        $discard_num = count($discard_to_ledge);
        $deck_type = array_column(array_filter($asset_deck, $sortType), 'card_id');
        shuffle($deck_type);
        $deck_to_ledge = array_slice($deck_type, 0, 7 - $discard_num);
        $type_to_ledge = array_merge($discard_to_ledge, $deck_to_ledge);
        if ($type_to_ledge === []) { return; }

        $refill_portaledge = $this->game->getGlobalVariable('refill_portaledge', true);
        $refill_portaledge[$deck] = [$discard_num, $card_idx, count($deck_to_ledge)];
        $this->game->setGlobalVariable('refill_portaledge', $refill_portaledge);

        // the discard pile's top card goes to the stack: the first card left in the pile goes on top
        $discard_top_id = $this->game->cards_and_tokens->getCardOnTop('discard')['id'] ?? null;
        if (in_array($discard_top_id, $discard_to_ledge)) {
            foreach ($this->game->cardsModel->discard() as $id => $type_arg) {
                if (!in_array($id, $discard_to_ledge)) {
                    $this->game->cards_and_tokens->playCard($id);
                    break;
                }
            }
        }

        shuffle($type_to_ledge);
        foreach ($type_to_ledge as $i => $id) { $this->game->cards_and_tokens->moveCard($id, $deck, $i); }
    }

    public function confirmTrade(int $activePlayerId, #[IntArrayParam] array $traded_resources, #[StringParam(alphanum: true)] string $portaledge_to_draw) {
        $traded_resources = array_map('strval', $traded_resources); // P1.6 type rule: action.php handed this method a list of strings

        $player_id = $this->game->getActivePlayerId();

        // P5.4 (B3, D7): refuse a trade the state doesn't offer, before any write
        $hand_assets = $this->game->getHandAssets($player_id);
        $traded_types = [];
        foreach ($traded_resources as $id) {
            if (!isset($hand_assets[$id])) { throw new \Bga\GameFramework\SystemException("Bad value for: traded_resources"); }
            $traded_types[] = $this->game->getAssetType($hand_assets[$id]);
        }
        if (count($traded_resources) !== 3 || count(array_unique($traded_resources)) !== 3 || count(array_unique($traded_types)) !== 1) {
            throw new \Bga\GameFramework\SystemException("Bad value for: traded_resources");
        }
        $remaining = $this->remainingCards()[$portaledge_to_draw] ?? null; // null: not a type
        // the traded cards go to the discard pile first, so they count when they are of the type drawn
        if ($remaining === null || ($remaining === 0 && $traded_types[0] !== $portaledge_to_draw)) {
            throw new \Bga\GameFramework\SystemException("Bad value for: portaledge_to_draw");
        }

        $type_arg_arr = [];
        $discard_arr = [];
        foreach ($traded_resources as $id) {
            $type_arg = $this->game->getGlobalVariable('asset_identifier', true)[$id];
            array_push($type_arg_arr, $type_arg);
            array_push($discard_arr, [$id, $type_arg]);
            $this->game->cards_and_tokens->playCard($id);
        }
        $discard_type = $this->game->getAssetType($type_arg_arr[0]);

        $this->game->updateResourceTracker($player_id, 'subtract', null, null, $type_arg_arr);

        $deck_location = 'porta' . $portaledge_to_draw;
        $last_card = [];
        $remaining_cards = $this->game->getCollectionFromDB("SELECT card_id FROM cards_and_tokens WHERE card_location='$deck_location'");
        if (count($remaining_cards) === 1) { $last_card[$portaledge_to_draw] = 1; }
        $drawn_card = $this->draw($player_id, $portaledge_to_draw, 1);
        $drawn_id = $drawn_card['id'];
        $drawn_type_arg = $drawn_card['type_arg'];

        $this->game->updateResourceTracker($player_id, 'add', null, null, [$drawn_card['type_arg']]);

        $player_resources = $this->game->getGlobalVariable('resource_tracker', true)[$player_id];
        $hand_count = count($this->game->getHandAssets($player_id));
        $refill_portaledge = $this->game->getGlobalVariable('refill_portaledge', true);
        $drawn_for_log = COMMON_TRANSLATIONS[strtoupper($portaledge_to_draw)];
        $discard_for_log = COMMON_TRANSLATIONS[strtoupper($discard_type)];
        $drawn_name = $this->game->asset_cards[$drawn_type_arg]['description'];
        $drawn_private = [
            'log' => "[{$drawn_name}({$drawn_type_arg})]",
            'args' => [
                'drawn_name' => $drawn_name,
                'drawn_type_arg' => $drawn_type_arg,
                'i18n' => ['drawn_name'],
            ]
        ];

        $portaledge_counts = $this->game->cardsModel->portaledgeCounts();

        // P5.4: one notification for every tab, in place of confirmTradePublic and confirmTradePrivate; the trader's private copy
        // names the drawn card. Post-state: the stack counts.
        $this->game->bga->notify->all('confirmTrade', clienttranslate('${player_name} trades 3 ${discard_for_log} Assets and draws 1 ${drawn_for_log} Asset from the Portaledge'), [
            'player_name' => $this->game->getPlayerNameById($activePlayerId),
            'discard_for_log' => $discard_for_log,
            'drawn_for_log' => $drawn_for_log,
            'player_id' => $player_id,
            'discard_arr' => $discard_arr,
            'drawn_type' => $portaledge_to_draw,
            'hand_count' => $hand_count,
            'last_card' => $last_card,
            'refill_portaledge' => $refill_portaledge,
            'asset_discard' => $this->game->cardsModel->discard(),
            'asset_discard_top_card' => $this->game->cards_and_tokens->getCardOnTop('discard'),
            'portaledge_counts' => $portaledge_counts,
            'preserve' => ['player_id'],
            'i18n' => ['discard_for_log', 'drawn_for_log'],
            '_private' => [
                $player_id => new NotificationMessage(clienttranslate('${player_name} trades 3 ${discard_for_log} Assets and draws ${drawn_private} from the Portaledge'), [
                    'player_name' => $this->game->getPlayerNameById($activePlayerId),
                    'discard_for_log' => $discard_for_log,
                    'drawn_private' => $drawn_private,
                    'player_resources' => $player_resources,
                    'discard_arr' => $discard_arr,
                    'drawn_id' => $drawn_id,
                    'drawn_type_arg' => $drawn_type_arg,
                    'hand_count' => $hand_count,
                    'hand_assets' => $this->game->getHandAssets($player_id),
                    'last_card' => $last_card,
                    'refill_portaledge' => $refill_portaledge,
                    'asset_discard' => $this->game->cardsModel->discard(),
                    'asset_discard_top_card' => $this->game->cards_and_tokens->getCardOnTop('discard'),
                    'player_id' => $player_id,
                    'portaledge_counts' => $portaledge_counts,
                    'i18n' => ['discard_for_log', 'drawn_private'],
                ]),
            ],
            '_merge_private' => true,
        ]);

        $this->game->setGlobalVariable('refill_portaledge', []);
    }

    public function rest(int $activePlayerId) {
        $player_id = strval($activePlayerId); // P1.6 type rule: the client used to send this id, as a string

        $rested = $this->game->getGlobalVariable('rested', true);
        $rested[] = $player_id;
        $this->game->setGlobalVariable('rested', $rested);
        $this->game->bga->playerStats->inc('times_rested', 1, $player_id);

        $this->game->bga->notify->all('log_only', clienttranslate('${player_name} rested'), array(
            'player_name' => $this->game->getPlayerNameById($activePlayerId),
        ));

        $this->game->gamestate->nextState('nextClimb');
    }

    // P1.8: the player's entry, in front of the body takeFromPortaledge (Game's actConfirmBomberAnchor also calls the body).
    public function confirmPortaledge(#[IntArrayParam] array $portaledge_to_draw) {
        [$portaledge_to_draw] = $this->portaledgeEntryArgs($portaledge_to_draw);
        $this->checkPortaledgeDraw($portaledge_to_draw);
        $this->takeFromPortaledge($portaledge_to_draw);
    }

    // P5.4 (B3, D7): refuses, before any write, a list the state doesn't offer: Gear, Face, Crack and Slab cards, and in
    // resting then Water and Psych. Bomber Anchor's own list doesn't come through here (P5.10).
    private function checkPortaledgeDraw(array $portaledge_to_draw): void {
        $bad = fn() => new \Bga\GameFramework\SystemException("Bad value for: portaledge_to_draw");
        $resting = $this->game->gamestate->state()['name'] === 'resting';

        if (count($portaledge_to_draw) !== ($resting ? 6 : 4) || min($portaledge_to_draw) < 0) { throw $bad(); }
        $asked = array_combine(['gear', 'face', 'crack', 'slab'], array_slice($portaledge_to_draw, 0, 4));
        foreach ($this->remainingCards() as $type => $remaining) {
            if ($asked[$type] > $remaining) { throw $bad(); }
        }

        if ($resting) {
            if (array_sum($portaledge_to_draw) !== intval($this->restingArgs()['rest_num'])) { throw $bad(); }
            // R-16: no Water or Psych above the player's maximum (the same maximum as updateResourceTracker's)
            $player_id = $this->game->getActivePlayerId();
            $character_id = $this->game->getGlobalVariable('player_names_and_colors', true)[$player_id]['character'];
            $max_water_psych = ($this->game->characters[$character_id]['name'] != 'phil') ? 6 : 7;
            $resources = $this->game->getGlobalVariable('resource_tracker', true)[$player_id];
            foreach (['water' => $portaledge_to_draw[4], 'psych' => $portaledge_to_draw[5]] as $resource => $num) {
                if ($num > 0 && $resources[$resource] + $num > $max_water_psych) { throw $bad(); }
            }
        } else {
            $args = $this->selectPortaledgeArgs();
            if (array_sum($portaledge_to_draw) !== intval($args['portaledge_num'])) { throw $bad(); }
            foreach ($asked as $type => $num) {
                if ($num > 0 && $args['portaledge_types'] && !in_array($type, $args['portaledge_types'], true)) { throw $bad(); }
            }
        }
    }

    // The type rule (P1.6): the body received the trimmed and exploded list, a list of strings.
    private function portaledgeEntryArgs(array $portaledge_to_draw): array {
        return [array_map('strval', $portaledge_to_draw)];
    }

    public function takeFromPortaledge($portaledge_to_draw) {
        $player_id = $this->game->getActivePlayerId();

        $total_draw = array_sum($portaledge_to_draw);
        $draw_types = 0;
        for ($i=0; $i<=count($portaledge_to_draw)-1; $i++) {
            if ($portaledge_to_draw[$i] > 0 && $i <= 3) { $draw_types++; }
        }

        $cards_for_log_public = [
            'log' => '',
            'args' => []
        ];
        $cards_for_log_private = [
            'log' => '',
            'args' => []
        ];

        $type_arg_arr = [];
        $id_arr = [];
        $new_asset_types = array( 'gear' => 0, 'face' => 0, 'crack' => 0, 'slab' => 0 );

        $last_card = [];
        $card_idx = 1;

        $card_titles_for_private = [];
        $card_types_for_public = [];
        for ($i=0; $i<=count($portaledge_to_draw)-1; $i++) {
            $type_to_draw = '';
            switch (true) {
                case ($i === 0): if ($portaledge_to_draw[$i] > 0) { $type_to_draw = 'Gear'; break; } else { continue 2; }
                case ($i === 1): if ($portaledge_to_draw[$i] > 0) { $type_to_draw = 'Face'; break; } else { continue 2; }
                case ($i === 2): if ($portaledge_to_draw[$i] > 0) { $type_to_draw = 'Crack'; break; } else { continue 2; }
                case ($i === 3): if ($portaledge_to_draw[$i] > 0) { $type_to_draw = 'Slab'; break; } else { continue 2; }
            }

            if ($type_to_draw != '') {

                $type = strtolower($type_to_draw);
                $draw_num = $portaledge_to_draw[$i];
                $new_asset_types[$type] = intval($draw_num);
                $deck_location = 'porta' . $type_to_draw;
                for ($j=1; $j<=$draw_num; $j++) {

                    $remaining_cards = $this->game->getCollectionFromDB("SELECT card_id FROM cards_and_tokens WHERE card_location='$deck_location'");
                    if (count($remaining_cards) === 1) { $last_card[$type] = $card_idx; }

                    $new_asset = $this->draw($player_id, $type, $card_idx);
                    $card_idx++;
                    $type_arg = $new_asset['type_arg'];
                    $type_arg_arr[] = $type_arg;
                    $id = $new_asset['id'];
                    $id_arr[] = $id;
                    $name = $this->game->asset_cards[$type_arg]['description'];
                    $name_for_log = "[{$name}({$type_arg})]";
                    $card_titles_for_private[] = $name_for_log;
                }
                $card_types_for_public[COMMON_TRANSLATIONS[strtoupper($type)]] = $draw_num;
            }
        }

        $cards_for_log_private = $this->game->formatLogTitles($card_titles_for_private);
        if (!empty($card_titles_for_private)) {
            $cards_for_log_private['log'] .= ' ' . clienttranslate('from the Portaledge');
        } else {
            $cards_for_log_private = '';
        }
        $cards_for_log_public = $this->game->formatLogTitles($card_types_for_public);
        if (!empty($card_types_for_public)) {
            $cards_for_log_public['log'] .= ' ' . clienttranslate('card/s from the Portaledge');
        } else {
            $cards_for_log_public = '';
        }

        // check for water and psych if resting
        $water = count($portaledge_to_draw) === 6 ? $portaledge_to_draw[4] : 0;
        $psych = count($portaledge_to_draw) === 6 ? $portaledge_to_draw[5] : 0;

        $resting_water_psych = ['log' => '', 'args' => []];
        if ($water > 0 && $draw_types === 0) {
            $resting_water_psych['log'] = clienttranslate('${water} Water');
            $resting_water_psych['args'] = ['water' => $water];
        } else if ($water > 0) {
            $resting_water_psych['log'] = ' ' . clienttranslate('and ${water} Water');
            $resting_water_psych['args'] = ['water' => $water];
        }
        if ($water > 0 && $psych > 0) {
            $resting_water_psych['log'] .= ' ' . clienttranslate('and ${psych} Psych');
            $resting_water_psych['args']['psych'] = $psych;
        } else if ($psych > 0 && $draw_types === 0) {
            $resting_water_psych['log'] .= clienttranslate('${psych} Psych');
            $resting_water_psych['args']['psych'] = $psych;
        } else if ($psych > 0) {
            $resting_water_psych['log'] = ' ' . clienttranslate('and ${psych} Psych');
            $resting_water_psych['args'] = ['psych' => $psych];
        }
        if ($resting_water_psych['log'] === '') { $resting_water_psych = ''; }

        $state_name = $this->game->gamestate->state()['name'];
        if ($state_name === 'selectPortaledge' || $this->game->getGlobalVariable('bomber_anchor')) { $operation = clienttranslate('draws'); }
        else if ($state_name === 'resting') { $operation = clienttranslate('rests, gaining'); }

        $this->game->updateResourceTracker($player_id, 'add', $water, $psych, $type_arg_arr);
        $player_resources = $this->game->getGlobalVariable('resource_tracker', true)[$player_id];
        $player_water_psych = $this->game->getGlobalVariable('water_psych_tracker')->$player_id;
        $hand_count = count($this->game->getHandAssets($player_id));
        $refill_portaledge = $this->game->getGlobalVariable('refill_portaledge', true);
        $portaledge_counts = $this->game->cardsModel->portaledgeCounts();

        // P5.4: one notification for every tab, in place of confirmPortaledgeOpponent and the drawer's own confirmPortaledge; the
        // drawer's private copy names the cards. Post-state: the stack counts and, for the drawer, the hand.
        $this->game->bga->notify->all("confirmPortaledge", clienttranslate('${player_name} ${operation} ${cards_for_log_public}${resting_water_psych}'), array(
            'player_name' => $this->game->getPlayerNameById(intval($player_id)),
            'operation' => $operation,
            'cards_for_log_public' => $cards_for_log_public,
            'resting_water_psych' => $resting_water_psych,
            'climbing_card_info' => $this->game->getGlobalVariable('climbing_card_info', true),
            'player_id' => $player_id,
            'asset_types' => $new_asset_types,
            'player_water_psych' => $player_water_psych,
            'water' => $water,
            'psych' => $psych,
            'hand_count' => $hand_count,
            'last_card' => $last_card,
            'refill_portaledge' => $refill_portaledge,
            'asset_discard' => $this->game->cardsModel->discard(),
            'asset_discard_top_card' => $this->game->cards_and_tokens->getCardOnTop('discard'),
            'bomber_anchor' => $this->game->getGlobalVariable('bomber_anchor'),
            'portaledge_counts' => $portaledge_counts,
            'preserve' => ['player_id'],
            'i18n' => ['operation', 'cards_for_log_public', 'resting_water_psych'],
            '_private' => [
                $player_id => new NotificationMessage(clienttranslate('${player_name} ${operation} ${cards_for_log_private}${resting_water_psych}'), array(
                    'player_name' => $this->game->getPlayerNameById(intval($player_id)),
                    'operation' => $operation,
                    'cards_for_log_private' => $cards_for_log_private,
                    'resting_water_psych' => $resting_water_psych,
                    'climbing_card_info' => $this->game->getGlobalVariable('climbing_card_info', true),
                    'player_id' => $player_id,
                    'new_asset_ids' => $id_arr,
                    'new_asset_type_args' => $type_arg_arr,
                    'player_resources' => $player_resources,
                    'player_token_tracker' => $this->game->getGlobalVariable('hand_token_tracker', true)[$player_id],
                    'water' => $water,
                    'psych' => $psych,
                    'hand_count' => $hand_count,
                    'last_card' => $last_card,
                    'refill_portaledge' => $refill_portaledge,
                    'asset_discard' => $this->game->cardsModel->discard(),
                    'asset_discard_top_card' => $this->game->cards_and_tokens->getCardOnTop('discard'),
                    'bomber_anchor' => $this->game->getGlobalVariable('bomber_anchor'),
                    'portaledge_counts' => $portaledge_counts,
                    'hand_assets' => $this->game->getHandAssets($player_id),
                    'i18n' => ['operation', 'cards_for_log_private', 'resting_water_psych'],
                )),
            ],
            '_merge_private' => true,
        ));

        $this->game->setGlobalVariable('refill_portaledge', []);

        $climbing_card_info = $this->game->getGlobalVariable('climbing_card_info', true);

        if ($climbing_card_info != [] && !$this->game->getGlobalVariable('bomber_anchor')) {

            if (isset($climbing_card_info['portaledge_all'])) {

                $zombie_players = $this->game->getGlobalVariable('zombie_players', true);
                if (count($climbing_card_info['finished_portaledge']) + count($zombie_players) + 1 < $this->game->getPlayersNumber()) {

                    $climbing_card_info['finished_portaledge'][] = $player_id;
                    $this->game->setGlobalVariable('climbing_card_info', $climbing_card_info);
                    $this->game->gamestate->nextState('portaledgeAll');

                } else if (count($climbing_card_info['finished_portaledge']) + count($zombie_players) + 1 == $this->game->getPlayersNumber()) {

                    $this->game->cards_and_tokens->insertCardOnExtremePosition($climbing_card_info['id'], 'climbing_discard', true);
                    $this->game->setGlobalVariable('finished_portaledge', array());
                    $this->game->setGlobalVariable('climbing_card_info', array());
                    $this->game->gamestate->nextState('nextClimb');
                }

            } else {

                $this->game->cards_and_tokens->insertCardOnExtremePosition($climbing_card_info['id'], 'climbing_discard', true);
                $this->game->setGlobalVariable('climbing_card_info', array());
                $this->game->gamestate->nextState('nextClimb');
            }

        } else if ($this->game->getGlobalVariable('bomber_anchor')) {
            return;

        } else if ($this->game->gamestate->state()['name'] === 'resting') { $this->game->gamestate->nextState('nextDraw'); }
    }

    // how many cards of each type are left between the Portaledge stack, the Asset deck and the discard pile
    private function remainingCards(): array {
        $remaining_cards = ['gear' => 0, 'face' => 0, 'crack' => 0, 'slab' => 0];
        $remaining_deck = $this->game->getObjectListFromDb("SELECT card_location, card_type_arg, card_id FROM cards_and_tokens WHERE card_location='asset_deck'");
        $remaining_discard = $this->game->getObjectListFromDb("SELECT card_location, card_type_arg, card_id FROM cards_and_tokens WHERE card_location='discard'");
        foreach ($remaining_cards as $type => $value) {
            $sortType = function ($asset) use ($type) {
                switch ($type) {
                    case 'gear':
                        return ($asset['card_type_arg'] >= 22);
                    case 'face':
                        return ($asset['card_type_arg'] >= 15 && $asset['card_type_arg'] <= 21);
                    case 'crack':
                        return ($asset['card_type_arg'] <= 7);
                    case 'slab':
                        return ($asset['card_type_arg'] >= 8 && $asset['card_type_arg'] <= 14);
                    default:
                        return false;
                }
            };
            $portaledge_deck = 'porta' . $type;
            $deck_loc = 'porta' . ucfirst($type);
            $remaining_portaledge = $this->game->getCollectionFromDb("SELECT card_id FROM cards_and_tokens WHERE card_location='$deck_loc'");
            $rem_deck_type = array_filter($remaining_deck, $sortType);
            $rem_discard_type = array_filter($remaining_discard, $sortType);
            $available_type = count($remaining_portaledge) + count($rem_deck_type) + count($rem_discard_type);
            $remaining_cards[$type] = $available_type;
        }
        return $remaining_cards;
    }

    function selectPortaledgeArgs() {
        // ensure there are enough cards between the portaledge deck, asset deck, and asset discard
        $remaining_cards = $this->remainingCards();

        $climbing_card_info = $this->game->getGlobalVariable('climbing_card_info', true);
        if ($climbing_card_info) {
            $portaledge_num = $climbing_card_info['portaledge_num'];
            $portaledge_types = $climbing_card_info['portaledge_types'] ?? null;
            $portaledge_message = [
                'log' => clienttranslate('must take ${portaledge_num} card(s) from the Portaledge'),
                'args' => [ 'portaledge_num' => $portaledge_num ],
            ];
            return array(
                "climbing_card_info" => $climbing_card_info,
                "portaledge_num" => $portaledge_num,
                "portaledge_types" => $portaledge_types,
                'portaledge_message' => $portaledge_message,
                "remaining_cards" => $remaining_cards,
            );
        }
        else {
            $portaledge_message = [];
            return array(
                'portaledge_message' => $portaledge_message,
                'remaining_cards' => $remaining_cards,
            );
        }
    }

    function restingArgs() {
        $player_id = $this->game->getActivePlayerId();
        $character_id = $this->game->getGlobalVariable('player_names_and_colors', true)[$player_id]['character'];
        $rest_num = in_array($character_id, ['2', '8']) ? '6' : '5';

        return array(
            'rest_num' => $rest_num,
        );
    }

    function portaledgeAll() {

        $climbing_card_info = $this->game->getGlobalVariable('climbing_card_info', true);
        $finished_portaledge = $climbing_card_info['finished_portaledge'];
        $zombie_players = $this->game->getGlobalVariable('zombie_players', true);

        if (count($finished_portaledge) + count($zombie_players) == $this->game->getPlayersNumber()) { // skip zombie players
            $this->game->setGlobalVariable('climbing_card_info', array());
            $this->game->gamestate->nextState('nextClimb');
        } else {
            $next_player = $this->game->activeNextPlayer();
            $this->game->giveExtraTime($next_player);
            $this->game->gamestate->nextState('selectPortaledge');
        }
    }
}
