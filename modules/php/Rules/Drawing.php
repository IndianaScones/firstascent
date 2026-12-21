<?php

namespace Bga\Games\FirstAscent\Rules;

use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\NotificationMessage;
use Bga\Games\FirstAscent\Game;

// The Drawing service (P5.3; MIGRATION_PLAN.md §3.1, Rules\Drawing): the draw (the Rack Up, the Rerack, a Climbing Card's
// Spread draw and Simul Climb), the Spread refill, and the Rerack sequencing. The code moved out of Game.php and
// UtilTrait.php keeps its text: $this-> became $this->game-> for Game's members, and calls between moved methods stay on
// $this. Renamed: actConfirmAssets -> confirmAssets, stNextDraw -> nextDraw, UtilTrait's nextRound -> finishDrawing (the
// name nextRound is stNextRound's here). No declare(strict_types=1), as in Setup.php: the moved code passes database
// strings to typed framework methods (pickCardForLocation's location_arg, for one), which strict types would refuse.
class Drawing
{
    public function __construct(private Game $game)
    {
    }

    public function confirmAssets(
        int $activePlayerId,
        #[IntParam(min: 0)] int $deck_assets = 0,
        #[IntArrayParam] ?array $spread_assets = null,
        #[IntArrayParam] ?array $spread_slots = null,
        bool $simul_climb = false
    ) {
        // P1.6 type rule: action.php handed this method lists of strings, and an empty list for nothing sent
        $spread_assets = array_map('strval', $spread_assets ?? []);
        $spread_slots = array_map('strval', $spread_slots ?? []);
        $player_id = $this->game->getActivePlayerId();
        $player_name = $this->game->getPlayerNameById($activePlayerId);
        $deck_assets = intval($deck_assets);
        // D7 (B3): a draw the state doesn't offer is refused before the cards are read or moved, and before any write.
        // The ids and slots are strings here (the strval above), as the database's card_location_arg is.
        $draw_args = $this->game->argDrawAssets();
        if (!$simul_climb && $this->game->gamestate->state()['name'] !== 'drawAssets') {
            throw new \Bga\GameFramework\SystemException("Bad value for: simul_climb");
        }
        if ($deck_assets + count($spread_assets) !== ($simul_climb ? 3 : $draw_args['x_cards'])) {
            throw new \Bga\GameFramework\SystemException("Bad value for: deck_assets");
        }
        // a Climbing Card's Spread draw (card 57) takes no deck card, but Simul Climb during it may (Jonathan, 2026-12-15)
        if (!$simul_climb && $draw_args['spread_draw'] && $deck_assets !== 0) {
            throw new \Bga\GameFramework\SystemException("Bad value for: deck_assets");
        }
        $the_spread = $this->game->cardsModel->spread();
        if (count(array_unique($spread_assets)) !== count($spread_assets)) {
            throw new \Bga\GameFramework\SystemException("Bad value for: spread_assets");
        }
        foreach ($spread_assets as $spread_id) {
            if (!isset($the_spread[$spread_id])) { throw new \Bga\GameFramework\SystemException("Bad value for: spread_assets"); }
        }
        if (count($spread_slots) !== count($spread_assets)) {
            throw new \Bga\GameFramework\SystemException("Bad value for: spread_slots");
        }
        foreach ($spread_assets as $i => $spread_id) {
            if ($spread_slots[$i] !== strval($the_spread[$spread_id]['card_location_arg'])) { throw new \Bga\GameFramework\SystemException("Bad value for: spread_slots"); }
        }
        if ($simul_climb && !in_array('7', $this->game->getHandSummitBetaTokens($player_id), true)) {
            throw new \Bga\GameFramework\SystemException("Bad value for: simul_climb");
        }
        $rerack_1 = $this->game->getGlobalVariable('rerack_1', true);
        // B8 (MIGRATION_PLAN.md §5.4): the Rerack bookkeeping is the drawAssets draw's, never Simul Climb's
        if (!$simul_climb && in_array($player_id, $rerack_1) && !$this->game->getGlobalVariable('climbing_card_info', true)) {
            $key = array_search($player_id, $rerack_1); 
            unset($rerack_1[$key]);
            $rerack_1 = array_values($rerack_1);
            $this->game->setGlobalVariable('rerack_1', $rerack_1);

        }
        if (!$simul_climb && $this->game->getGlobalVariable('x_cards') === 1) { $this->game->setGlobalVariable('x_cards', 3); }

        if ($spread_assets) {
            $spread_assets_db = $this->game->getCollectionFromDB("SELECT card_id, card_type_arg FROM cards_and_tokens WHERE card_id IN (".implode(',', array_map('intval', $spread_assets)).")");
            $spread_card_types = [];
            foreach (array_values($spread_assets_db) as $asset) {
                array_push($spread_card_types, $asset['card_type_arg']);
            } 

            // Move selected spread cards to hand
            $this->game->cards_and_tokens->moveCards($spread_assets, $player_id);

            // create spread string for log
            $spread_titles = [];
            for ($i=1; $i<=count($spread_assets); $i++) {
                $type = $spread_card_types[$i-1];
                $asset_description = $this->game->asset_cards[$type]['description'];
                $formatted_asset_title = '[' . $asset_description . '(' . $type . ')]';
                $spread_titles[] = $formatted_asset_title;
            }
            $spread_titles_for_log = $this->game->formatLogTitles($spread_titles);

            // update resource_tracker
            $this->game->updateResourceTracker($player_id, 'add', null, null, $spread_card_types);

        } else { 
            $spread_card_types = [];
        }

        // Move selected deck cards to hand
        $deck_assets_arr = $this->game->cards_and_tokens->pickCardsForLocation($deck_assets, 'asset_deck', $player_id);
        $deck_card_types = array_column($deck_assets_arr, 'type_arg');
        $deck_card_ids = array_column($deck_assets_arr, 'id');

        // update resource_tracker
        $this->game->updateResourceTracker($player_id, 'add', null, null, $deck_card_types);

        // create deck string for log
        $deck_titles = [];
        for ($i=1; $i<=count($deck_card_types); $i++) {
            $type = $deck_card_types[$i-1];
            $asset_description = $this->game->asset_cards[$type]['description'];
            $formatted_asset_title = '[' . $asset_description . '(' . $type . ')]';
            $deck_titles[] = $formatted_asset_title;
        }
        $deck_titles_for_log = $this->game->formatLogTitles($deck_titles);

        // update player resources
        $player_resources = $this->game->getGlobalVariable('resource_tracker', true)[$player_id];

        // Refill the spread
        $spread_assets_arr = [];
        $last_key = array_key_last($spread_slots);
        $last_drawn_asset = null;
        $last_drawn_slot = null;
        foreach ($spread_slots as $key => $slot) {
            $new_asset = $this->game->cards_and_tokens->pickCardForLocation('asset_deck', 'the_spread', $slot);
            $spread_assets_arr[] = $new_asset;
            if ($key === $last_key) {
                $last_drawn_asset = $new_asset;
                $last_drawn_slot = $slot;
            }
        }
        $monochrome = 0; // the number of cards that have to be replaced to achieve polychromy
        $polychrome = $this->game->cardsModel->checkSpread();
        $replacement_card = null;
        while ($polychrome != true) {
            $monochrome++;
            $this->game->cards_and_tokens->insertCardOnExtremePosition($last_drawn_asset['id'], 'discard', true);
            if ($replacement_card) {
                $this->game->cards_and_tokens->insertCardOnExtremePosition($replacement_card['id'], 'discard', true);
            }
            $replacement_card = $this->game->cards_and_tokens->pickCardForLocation('asset_deck', 'the_spread', $last_drawn_slot);
            $spread_assets_arr[] = $replacement_card;
            $polychrome = $this->game->cardsModel->checkSpread();
        }
        $new_spread = $this->game->cardsModel->spread();

        // For resizeHand()
        $new_cards = array_merge($deck_card_ids, $spread_assets);

        // In case of active climbing card
        $climbing_card = $this->game->getGlobalVariable('climbing_card_info', true) ? true : false;
        $climbing_card_info = $climbing_card ? $this->game->getGlobalVariable('climbing_card_info', true) : null;

        // create log message
        $player_log_msg = ['log' => '', 'args' => ['player_name' => $player_name]];
        if ($simul_climb) {
            $player_log_msg['log'] .= clienttranslate('${player_name} uses +Simul Climb(7)+ and takes ');
        } else {
            $player_log_msg['log'] .= clienttranslate('${player_name} takes ');
        }

        // handle spread assets
        if (!empty($spread_assets)) {
            $player_log_msg['log'] .= clienttranslate('${spread_titles_for_log} from the Spread');
            $player_log_msg['args']['spread_titles_for_log'] = $spread_titles_for_log;
            $player_log_msg['args']['i18n'][] = 'spread_titles_for_log';
        }

        $opponent_log_msg = $player_log_msg;

        // handle deck assets
        if ($deck_assets > 0) {
            // player message
            if (!empty($spread_assets)) {
                $player_log_msg['log'] .= ' ' . clienttranslate('and') . ' ';
                $opponent_log_msg['log'] .= ' ' . clienttranslate('and') . ' ';
            }
            $player_log_msg['log'] .= clienttranslate('${deck_titles_for_log} from the deck');
            $player_log_msg['args']['deck_titles_for_log'] = $deck_titles_for_log;
            $player_log_msg['i18n'][] = 'deck_titles_for_log';
            // opponent message
            $opponent_log_msg['log'] .= clienttranslate('${deck_num_taken} Asset/s from the deck');
            $opponent_log_msg['args']['deck_num_taken'] = $deck_assets;
        }

        if ($simul_climb) {
            $hand_sb_tokens = $this->game->getHandSummitBetaTokens($player_id);
            $simul_climb_id = array_search('7', $hand_sb_tokens);
            $this->game->cards_and_tokens->insertCardOnExtremePosition($simul_climb_id, 'summit_beta_discard', true);
            $hand_token_tracker = $this->game->getGlobalVariable('hand_token_tracker', true);
            $updated_player_token_tracker = $this->game->removeHandSummitBeta($hand_token_tracker[$player_id], $simul_climb_id);
            $hand_token_tracker[$player_id] = $updated_player_token_tracker;
            $this->game->setGlobalVariable('hand_token_tracker', $hand_token_tracker);
            $this->game->bga->playerStats->inc("played_summit_beta_tokens", 1, $player_id);
        }

        // P5.3: one draw notification for every tab, in place of confirmOpponentAssets and confirmYourAssets. The drawer gets
        // the private copy, with confirmYourAssets' log and args; _merge_private puts those args in args. Post-state: the
        // drawer's hand (private) and the discard pile's top card, after the refill and any 4-of-a-kind replacement.
        $asset_discard_top_card = $this->game->cards_and_tokens->getCardOnTop('discard');
        $this->game->bga->notify->all("confirmAssets", '${opponent_log_msg}', array(
                'opponent_log_msg' => $opponent_log_msg,
                'player_name' => $player_name,
                'spread_assets' => $spread_card_types,
                'spread_card_ids' => $spread_assets,
                'deck_num' => $deck_assets,
                'player_id' => $player_id,
                'hand_count' => count($this->game->getHandAssets($player_id)),
                'new_spread' => $new_spread,
                'spread_assets_arr' => $spread_assets_arr,
                'monochrome' => $monochrome,
                'last_drawn_asset' => $last_drawn_asset,
                'spread_titles_for_log' => $spread_titles_for_log ?? [],
                'player_resources' => $player_resources,
                'climbing_card' => $climbing_card,
                'simul_climb' => $simul_climb,
                'deck_reshuffle' => $this->game->getGlobalVariable('deck_reshuffle'),
                'asset_discard_top_card' => $asset_discard_top_card,
                'asset_discard' => $this->game->cardsModel->discard(),
                'preserve' => ['player_id'],
                'i18n' => ['opponent_log_msg'],
                '_private' => [
                    $player_id => new NotificationMessage('${player_log_msg}', array(
                        'player_log_msg' => $player_log_msg,
                        'player_name' => $player_name,
                        'spread_assets' => $spread_card_types,
                        'spread_card_ids' => $spread_assets,
                        'deck_assets' => $deck_card_types,
                        'deck_num' => $deck_assets,
                        'player_id' => $player_id,
                        'hand_count' => count($this->game->getHandAssets($player_id)),
                        'new_spread' => $new_spread,
                        'spread_assets_arr' => $spread_assets_arr,
                        'monochrome' => $monochrome,
                        'last_drawn_asset' => $last_drawn_asset,
                        'deck_assets_arr' => $deck_assets_arr,
                        'spread_titles_for_log' => $spread_titles_for_log ?? [],
                        'deck_titles_for_log' => $deck_titles_for_log,
                        'player_resources' => $player_resources,
                        'player_token_tracker' => $this->game->getGlobalVariable('hand_token_tracker', true)[$player_id],
                        'new_cards' => $new_cards,
                        'deck_card_ids' => $deck_card_ids,
                        'climbing_card' => $climbing_card,
                        'simul_climb' => $simul_climb,
                        'deck_reshuffle' => $this->game->getGlobalVariable('deck_reshuffle'),
                        'hand_assets' => $this->game->getHandAssets($player_id),
                        'asset_discard_top_card' => $asset_discard_top_card,
                        'asset_discard' => $this->game->cardsModel->discard(),
                        'i18n' => ['player_log_msg'],
                    )),
                ],
                '_merge_private' => true,
        ));

        $this->game->setGlobalVariable('deck_reshuffle', false);
        if ($climbing_card && !$simul_climb) {
            $this->game->cards_and_tokens->insertCardOnExtremePosition($climbing_card_info['id'], 'climbing_discard', true);
            $this->game->setGlobalVariable('climbing_card_info', array());
            $this->game->gamestate->nextState('nextClimb');
        }
        else if ($simul_climb) {
            return;
        }
        else { $this->game->gamestate->nextState('nextDraw'); }
    }

    function nextDraw() {

        $player_id = $this->game->activeNextPlayer();
        $draw_step = $this->game->getGlobalVariable('draw_step');
        $rerack_1 = $this->game->getGlobalVariable('rerack_1', true);
        $rested = $this->game->getGlobalVariable('rested', true);
        $bailed_pitch = $this->game->getGlobalVariable('bailed_pitch', true);

        $player_count = $this->game->getPlayersNumber();
        $finished_drawing = $this->game->getGlobalVariable('finished_drawing', true);

        if (in_array($player_id, $rerack_1)) {
            $this->game->giveExtraTime($player_id);
            $this->game->setGlobalVariable('x_cards', 1);
            $this->game->setGlobalVariable('rerack_1', $rerack_1);
            $finished_drawing[] = $player_id;
            $this->game->setGlobalVariable('finished_drawing', $finished_drawing);
            $this->game->setGlobalVariable('phase', clienttranslate('Rerack'));
            $this->game->gamestate->nextState('drawAssets');

        } else if (in_array($player_id, $rested)) {
            $this->game->giveExtraTime($player_id);
            $key = array_search($player_id, $rested);
            unset($rested[$key]);
            $rested = array_values($rested);
            $this->game->setGlobalVariable('rested', $rested);
            $finished_drawing[] = $player_id;
            $this->game->setGlobalVariable('finished_drawing', $finished_drawing);
            $this->game->setGlobalVariable('phase', clienttranslate('Rerack'));
            $this->game->gamestate->nextState('resting');

        } else if ($bailed_pitch[$player_id] !== null && !in_array($player_id, $finished_drawing)) {
            $this->game->bga->notify->all('log_only', clienttranslate('${player_name} bailed out and does not gain any Assets during Rerack'), [
                'player_name' => $this->game->getPlayerNameById(intval($player_id)),
            ]);
            switch ($draw_step) {
                case 10:
                    if (count($finished_drawing) < $player_count) {
                        $this->game->setGlobalVariable('draw_step', 11);
                        $finished_drawing[] = $player_id;
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 11:
                    if (count($finished_drawing) < $player_count) {
                        $this->game->setGlobalVariable('draw_step', 12);
                        $finished_drawing[] = $player_id;
                    }
                    else { $this->finishDrawing(); }                    
                    break;
                case 12: 
                    if ($player_count > 2 && count($finished_drawing) < $player_count) {
                        $this->game->setGlobalVariable('draw_step', 13);
                        $finished_drawing[] = $player_id;
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 13:
                    if ($player_count > 3 && count($finished_drawing) < $player_count) {
                        $this->game->setGlobalVariable('draw_step', 14);
                        $finished_drawing[] = $player_id;
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 14: 
                    if ($player_count > 4 && count($finished_drawing) < $player_count) { 
                        $this->game->setGlobalVariable('draw_step', 15);
                        $finished_drawing[] = $player_id;
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 15:
                    $this->finishDrawing();
                    break;
            }
            $state = $this->game->gamestate->state();
            if ($state['name'] == 'nextDraw') {
                $this->game->setGlobalVariable('finished_drawing', $finished_drawing);
                if ($this->game->getGlobalVariable('draw_step') === 11) { $this->game->setGlobalVariable('phase', clienttranslate('Rerack')); }
                $this->game->gamestate->nextState('nextDraw');
            }
        } else {
            switch ($draw_step) {
                case 1:
                    $this->game->setGlobalVariable('draw_step', 2);
                    break;
                case 2:
                    if ($draw_step < $player_count) { 
                        $this->game->setGlobalVariable('draw_step', 3);
                        $this->game->setGlobalVariable('x_cards', 6);
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 3;
                    if ($draw_step < $player_count) { 
                        $this->game->setGlobalVariable('draw_step', 4);
                        $this->game->setGlobalVariable('x_cards', 7);
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 4;
                    if ($draw_step < $player_count) { 
                        $this->game->setGlobalVariable('draw_step', 5);
                        $this->game->setGlobalVariable('x_cards', 8);
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 5:
                    $this->finishDrawing();
                    break;
                case 10:
                    if (count($finished_drawing) < $player_count) {
                        $this->game->setGlobalVariable('draw_step', 11);
                        $finished_drawing[] = $player_id;
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 11:
                    if (count($finished_drawing) < $player_count) {
                        $this->game->setGlobalVariable('draw_step', 12);
                        $finished_drawing[] = $player_id;
                    }
                    else { $this->finishDrawing(); }                    
                    break;
                case 12: 
                    if ($player_count > 2 && count($finished_drawing) < $player_count) {
                        $this->game->setGlobalVariable('draw_step', 13);
                        $finished_drawing[] = $player_id;
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 13:
                    if ($player_count > 3 && count($finished_drawing) < $player_count) {
                        $this->game->setGlobalVariable('draw_step', 14);
                        $finished_drawing[] = $player_id;
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 14: 
                    if ($player_count > 4 && count($finished_drawing) < $player_count) { 
                        $this->game->setGlobalVariable('draw_step', 15);
                        $finished_drawing[] = $player_id;
                    }
                    else { $this->finishDrawing(); }
                    break;
                case 15:
                    $this->finishDrawing();
                    break;
            }
            $state = $this->game->gamestate->state();
            if ($state['name'] == 'nextDraw') {
                $this->game->setGlobalVariable('finished_drawing', $finished_drawing);
                if ($this->game->getGlobalVariable('draw_step') === 11) { $this->game->setGlobalVariable('phase', clienttranslate('Rerack')); }
                $this->game->giveExtraTime($player_id);
                $this->game->gamestate->nextState('drawAssets');
            }
        } 
    }

    function finishDrawing() {
        $draw_step = $this->game->getGlobalVariable('draw_step');
        $this->game->setGlobalVariable('draw_step', 10);
        $this->game->setGlobalVariable('x_cards', 3);
        $this->game->setGlobalVariable('finished_drawing', []);
        $this->game->bga->tableStats->inc("rounds", 1);
        if ($draw_step < 10) {
            $this->game->setGlobalVariable('round', 1);
            $this->game->setGlobalVariable('phase', clienttranslate('Climb'));
            $this->game->gamestate->nextState('climbOrRest');
        }
        else if ($draw_step >= 10) {
            $this->game->gamestate->nextState('nextRound');
        }
    }

    function nextRound() {

        $starting_player = $this->game->getGlobalVariable('starting_player');
        $player_order = $this->game->playersModel->order();
        $current_num = intval(array_search($starting_player, $player_order));
        $new_num = $current_num > 1 ? $current_num-1 : $this->game->getPlayersNumber();
        $new_starting_player = $player_order[$new_num];

        $this->game->setGlobalVariable('starting_player', $new_starting_player);
        $player_names_and_colors = $this->game->getGlobalVariable('player_names_and_colors', true);

        $this->game->gamestate->changeActivePlayer($new_starting_player);

        $this->game->bga->notify->all('passStartingPlayer', clienttranslate('${player_name} is the new starting player'), array(
            'player_name' => $player_names_and_colors[$new_starting_player]['name'],
            'new_starting_player' => $new_starting_player,
        ));

        $this->game->setGlobalVariable('phase', clienttranslate('Climb'));
        $round = intval($this->game->getGlobalVariable('round')) + 1;
        $this->game->setGlobalVariable('round', strval($round));

        $this->game->gamestate->nextState('climbOrRest');
    }
}
