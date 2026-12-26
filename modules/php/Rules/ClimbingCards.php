<?php

namespace Bga\Games\FirstAscent\Rules;

use Bga\GameFramework\Actions\Types\StringParam;
use Bga\Games\FirstAscent\Game;

// The ClimbingCards service (P5.7; MIGRATION_PLAN.md §3.1, Rules\ClimbingCards): the draw of a Climbing Card, the Cool-Headed
// Crimper's choice between two, the pass and the undo. What a card does is still in Game.php (P5.8). The code moved out of
// Climbing.php and Game.php keeps its text: $this-> became $this->game-> for Game's members. Renamed: drawClimbingCard ->
// draw, actConfirmCrimperClimbingCard -> confirmCrimper, actPassClimbingCard -> pass, actUndoClimbingCard -> undo. No
// declare(strict_types=1), as in Climbing.php: the moved code passes strings to typed framework methods
// (giveExtraTime($player_id), insertCardOnExtremePosition($discard_id, ...)), which strict types would refuse.
class ClimbingCards
{
    public function __construct(private Game $game)
    {
    }

    // The Climbing Card (two for the Cool-Headed Crimper), and the next state
    public function draw($player_id, $character_id) {

        // Cool-Headed Crimper
        if ($character_id === '10') {

            $climbing_card_info_1 = $this->game->cards_and_tokens->pickCardForLocation('climbing_deck', 'in_play');
            $climbing_card_info_2 = $this->game->cards_and_tokens->pickCardForLocation('climbing_deck', 'in_play');
            $this->game->setGlobalVariable('crimper_cards', [$climbing_card_info_1, $climbing_card_info_2]);
            $this->game->bga->notify->all("crimperDrawsClimbingCards", '', [
                    'climbing_card_info_1' => $climbing_card_info_1,
                    'climbing_card_info_2' => $climbing_card_info_2,
            ]);
            $this->game->undoSavepoint();
            if ($this->game->tableOptions->isRealTime()) { $this->game->giveExtraTime($player_id); }
            $this->game->gamestate->nextState('crimperClimbingCards');
        }

        else { // non Cool-Headed Crimper characters

            $climbing_card_info = $this->game->cards_and_tokens->pickCardForLocation('climbing_deck', 'in_play');
            $this->game->setGlobalVariable('climbing_card_info', $climbing_card_info);
            $this->game->bga->notify->all("drawClimbingCard", '', array(
                    'climbing_card_info' => $climbing_card_info,
            ));
            $climbing_card_type_arg = $climbing_card_info['type_arg'];
            $this->game->setGlobalVariable('risk_it_info', []);
            $this->game->setGlobalVariable('risked_requirements', []);
            $this->game->undoSavepoint();
            if ($this->game->tableOptions->isRealTime()) { $this->game->giveExtraTime($player_id); }
            if (in_array($climbing_card_type_arg, ['2', '6', '36', '41', '50', '54', '63'])) {

                $this->game->gamestate->nextState('addTokenToPitch');

            } else { $this->game->gamestate->nextState('drawClimbingCard'); }
        }
    }

    public function confirmCrimper(#[StringParam(alphanum: true)] string $chosen_id, #[StringParam(alphanum: true)] string $discard_id) {

        // D7: the two ids are the two cards drawn, one each; anything else is refused before any write
        $crimper_cards = $this->game->getGlobalVariable('crimper_cards', true);
        $drawn = array_map('strval', array_column($crimper_cards ?? [], 'id'));
        if (!in_array($chosen_id, $drawn, true)) { throw new \Bga\GameFramework\SystemException("Bad value for: chosen_id"); }
        if ($discard_id === $chosen_id || !in_array($discard_id, $drawn, true)) { throw new \Bga\GameFramework\SystemException("Bad value for: discard_id"); }

        $this->game->cards_and_tokens->insertCardOnExtremePosition($discard_id, 'climbing_discard', true);

        $discard_type_arg = $this->game->getGlobalVariable('climbing_card_identifier', true)[$discard_id];
        $discard_card = $this->game->climbing_cards[$discard_type_arg];
        $discard_title = $discard_card['description'];
        $chosen_type_arg = $this->game->getGlobalVariable('climbing_card_identifier', true)[$chosen_id];
        $chosen_card = $this->game->climbing_cards[$chosen_type_arg];
        $chosen_title = $chosen_card['description'];

        $formatted_discard_title = ['/' . $discard_title . '(' . $discard_type_arg . ')\\'];
        $discard_for_log = $this->game->formatLogTitles($formatted_discard_title);
        $formatted_chosen_title = ['/' . $chosen_title . '(' . $chosen_type_arg . ')\\'];
        $chosen_for_log = $this->game->formatLogTitles($formatted_chosen_title);
        $this->game->bga->notify->all("confirmCrimperClimbingCard", clienttranslate('${player_name} chooses ${chosen_for_log} and discards ${discard_for_log}'), [
            'player_name' => $this->game->getPlayerNameById(intval($this->game->getActivePlayerId())),
            'chosen_for_log' => $chosen_for_log,
            'discard_for_log' => $discard_for_log,
            'chosen_id' => $chosen_id,
            'discard_id' => $discard_id,
            'chosen_type_arg' => $chosen_type_arg,
            'i18n' => ['chosen_for_log', 'discard_for_log'],
        ]);

        if ($crimper_cards[0]['id'] == $chosen_id) { $climbing_card_info = $crimper_cards[0]; }
        else if ($crimper_cards[1]['id'] == $chosen_id) { $climbing_card_info = $crimper_cards[1]; }
        $this->game->setGlobalVariable('climbing_card_info', $climbing_card_info);
        $this->game->setGlobalVariable('risk_it_info', []);
        $this->game->setGlobalVariable('risked_requirements', []);
        $this->game->setGlobalVariable('crimper_cards', null);

        if (in_array($chosen_type_arg, ['2', '6', '36', '41', '50', '54', '63'])) {

            $this->game->gamestate->nextState('addTokenToPitch');

        } else { $this->game->gamestate->nextState('climbingCard'); }
    }

    public function pass(int $activePlayerId) {
        $player_id = strval($activePlayerId); // P1.8 type rule, B3: the client used to send this id, as a string

        $rerack_1 = $this->game->getGlobalVariable('rerack_1', true);
        $rerack_1[] = $player_id;
        $this->game->setGlobalVariable('rerack_1', $rerack_1);

        $climbing_card_info = $this->game->getGlobalVariable('climbing_card_info', true);
        $climbing_card_type_arg = $climbing_card_info['type_arg'];
        $climbing_card_name = $this->game->climbing_cards[$climbing_card_type_arg]['description'];
        $formatted_climbing_card_name = ['/' . $climbing_card_name . '(' . $climbing_card_type_arg . ')\\'];
        $climbing_card_for_log = $this->game->formatLogTitles($formatted_climbing_card_name);

        $this->game->bga->notify->all('passedClimbingCard', clienttranslate('${player_name} could not choose either option and passed on ${climbing_card_for_log}. He will only draw 1 card during the Rerack phase'), [
                'player_name' => $this->game->getPlayerNameById($activePlayerId),
                'climbing_card_for_log' => $climbing_card_for_log,
                'i18n' => ['climbing_card_for_log'],
        ]);

        $this->game->setGlobalVariable('climbing_card_info', array());
        $this->game->gamestate->nextState('nextClimb');
    }

    // The turn is over: every Climbing Card still in play goes to the discard pile. That is one card, none when the climber
    // drew none, or both of the Crimper's when they quit while choosing (R-40): the second one drawn ends on top.
    public function discardInPlay(): void {

        $in_play = $this->game->getObjectListFromDB("SELECT card_id FROM cards_and_tokens WHERE card_location='in_play'", true);
        $drawn = array_column($this->game->getGlobalVariable('crimper_cards', true) ?? [], 'id'); // in the order they were drawn
        foreach ([...array_diff($in_play, $drawn), ...array_intersect($drawn, $in_play)] as $card_id) {
            $this->game->cards_and_tokens->insertCardOnExtremePosition($card_id, 'climbing_discard', true);
        }
        $this->game->setGlobalVariable('crimper_cards', null);
    }

    public function undo() {

        $this->game->undoRestorePoint();
        $this->game->bga->notify->all("undoClimbingCleanup", '', []);
    }
}
