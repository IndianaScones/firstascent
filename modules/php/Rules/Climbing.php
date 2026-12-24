<?php

namespace Bga\Games\FirstAscent\Rules;

use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\NotificationMessage;
use Bga\Games\FirstAscent\Game;

// The Climbing service (P5.6; MIGRATION_PLAN.md §3.1, Rules\Climbing): a climb, a risky climb up to the die's result, the
// bail, and the args of climbOrRest (state 20). Two other places climb: a risk's payment made (Game::confirmAssetsForDiscard)
// and a Lucky Chalkbag's checkmark (Game::actConfirmLuckyChalkbag); both call climb with the arguments takeRisk stored.
// The code moved out of Game.php keeps its text: $this-> became $this->game-> for Game's members, and calls between moved
// methods stay on $this. Renamed: actConfirmRequirements -> confirmRequirements and actRiskIt -> riskIt (the player's
// entries), their bodies confirmRequirements -> climb and riskIt -> takeRisk, actConfirmBail -> bail, argClimbOrRest ->
// climbOrRestArgs. climb is split into private methods, one per concern, in its old order. No declare(strict_types=1), as in
// Setup.php, Drawing.php and Portaledge.php: the moved code passes strings to typed framework methods
// (giveExtraTime($player_id), playerStats->inc(..., $player_id) and playerScore->inc($player_id, ...)), which strict types
// would refuse.
class Climbing
{
    public function __construct(private Game $game)
    {
    }

    // P1.7: thin autowired entries in front of the bodies climb and takeRisk. Both take the same arguments;
    // requirementsEntryArgs rebuilds from them the eight values action.php used to pass to the bodies.
    public function confirmRequirements(
        #[IntArrayParam] array $requirements,
        #[IntArrayParam] array $selected_tokens,
        #[IntParam(min: 0)] int $selected_hex,
        #[IntParam(min: 0)] int $selected_pitch,
        bool $extra_water,
        #[IntArrayParam] ?array $selected_resources = null,
        #[IntArrayParam] ?array $selected_summit_betas = null,
        string $trifecta_selections = '',
    ) {
        $args = $this->requirementsEntryArgs($requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $selected_hex, $selected_pitch, $trifecta_selections, $extra_water);
        $this->climb(...$this->checkedInput($args, false));
    }

    public function riskIt(
        #[IntArrayParam] array $requirements,
        #[IntArrayParam] array $selected_tokens,
        #[IntParam(min: 0)] int $selected_hex,
        #[IntParam(min: 0)] int $selected_pitch,
        bool $extra_water,
        #[IntArrayParam] ?array $selected_resources = null,
        #[IntArrayParam] ?array $selected_summit_betas = null,
        string $trifecta_selections = '',
    ) {
        $args = $this->requirementsEntryArgs($requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $selected_hex, $selected_pitch, $trifecta_selections, $extra_water);
        $this->takeRisk(...$this->checkedInput($args, true));
    }

    // The type rule (P1.6): each value reaches the body with the type and value action.php gave it.
    private function requirementsEntryArgs(array $requirements, ?array $selected_resources, array $selected_tokens, ?array $selected_summit_betas, int $selected_hex, int $selected_pitch, string $trifecta_selections, bool $extra_water): array {
        // trifecta_selections can contain a space ("shaded roof"): plain string, checked with the legacy AT_alphanum rule
        if (!preg_match('/^[0-9a-zA-Z_ ]*$/D', $trifecta_selections)) {
            throw new \Bga\GameFramework\SystemException("Bad value for: trifecta_selections");
        }
        return [
            [
                'gear' => intval($requirements[0] ?? 0),
                'face' => intval($requirements[1] ?? 0),
                'crack' => intval($requirements[2] ?? 0),
                'slab' => intval($requirements[3] ?? 0),
                'any_skill' => intval($requirements[4] ?? 0),
                'water' => intval($requirements[5] ?? 0),
                'psych' => intval($requirements[6] ?? 0)
            ],
            array_map('strval', $selected_resources ?? []),
            [
                'gear' => intval($selected_tokens[0] ?? 0),
                'face' => intval($selected_tokens[1] ?? 0),
                'crack' => intval($selected_tokens[2] ?? 0),
                'slab' => intval($selected_tokens[3] ?? 0)
            ],
            array_map('strval', $selected_summit_betas ?? []),
            strval($selected_hex),
            strval($selected_pitch),
            explode(' ', $trifecta_selections),
            $extra_water
        ];
    }

    // D7 (P5.6): refuses, before any write, a climb or a Risk It that the player can't make. climb itself doesn't check: its two
    // other callers replay the arguments of a Risk It checked here. The findings of ClimbCost::payment are let through until the
    // page can avoid them (P5.6's second gate). Returns the arguments with the Water and the Psych really paid, so that the log, the
    // statistics, the payload and the die's check agree: not a risked one, and no Water with Extra Water.
    private function checkedInput(array $args, bool $risk): array
    {
        [$requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $selected_hex, $selected_pitch, $trifecta_arr, $extra_water] = $args;
        $refuse = fn(string $name) => throw new \Bga\GameFramework\SystemException("Bad value for: $name");
        $player_id = $this->game->getActivePlayerId();

        if (!in_array($selected_hex, array_map('strval', $this->game->boardModel->climbablePitches($player_id)), true)) { $refuse('selected_hex'); }
        if ((string)$this->game->boardModel->pitchOrder()[$selected_hex] !== $selected_pitch) { $refuse('selected_pitch'); }

        $hand = array_map('strval', array_keys($this->game->getHandAssets($player_id)));
        if (count(array_unique($selected_resources)) < count($selected_resources) || array_diff($selected_resources, $hand)) { $refuse('selected_resources'); }

        $permanent_tokens = $this->game->getGlobalVariable('resource_tracker', true)[$player_id]['permanent_skills'];
        foreach ($selected_tokens as $type => $num) {
            if ($num < 0 || $num > $permanent_tokens[$type]) { $refuse('selected_tokens'); }
        }

        $playable = array_intersect($this->game->getHandSummitBetaTokens($player_id), ['2', '3', '5', '8']); // the requirement tokens
        if (count(array_unique($selected_summit_betas)) < count($selected_summit_betas) || array_diff($selected_summit_betas, $playable)) { $refuse('selected_summit_betas'); }
        // Jumar only on a Pitch that another player has climbed
        if (in_array('3', $selected_summit_betas, true) && $this->game->climbCost->cost($player_id, $selected_hex)['ignore'] === 0) { $refuse('selected_summit_betas'); }
        if ($extra_water !== in_array('5', $selected_summit_betas, true)) { $refuse('extra_water'); }

        $this->checkTrifecta($selected_pitch, $trifecta_arr);

        if ($requirements['water'] < 0 || $requirements['psych'] < 0) { $refuse('requirements'); }
        $payment = $this->game->climbCost->payment($player_id, $selected_hex, $requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $risk);
        if ($payment === null) { $refuse('requirements'); }
        $args[0] = array_replace($requirements, ['water' => $payment['water'], 'psych' => $payment['psych']]);
        return $args;
    }

    // The Trifecta (Pitch 36) is climbed with one exposure and one type (RULES.md p. 12), any other Pitch with neither
    private function checkTrifecta(string $selected_pitch, array $trifecta_arr): void
    {
        $valid = $selected_pitch === '36'
            ? count($trifecta_arr) === 2 && in_array($trifecta_arr[0], ['sunny', 'shaded'], true)
                && in_array($trifecta_arr[1], ['arete', 'corner', 'slab', 'flake', 'roof', 'crack'], true)
            : $trifecta_arr === [''];
        if (!$valid) { throw new \Bga\GameFramework\SystemException("Bad value for: trifecta_selections"); }
    }

    public function climb($requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $selected_hex, $selected_pitch, $trifecta_arr, $extra_water) {

        $player_id = $this->game->getActivePlayerId();
        $character_id = $this->game->getGlobalVariable('player_names_and_colors', true)[$player_id]['character'];
        $players = $this->game->getGlobalVariable('player_names_and_colors', true);
        $board = $this->game->getGlobalVariable('board');
        $pitch = $this->game->pitches[$selected_pitch];
        $pitch_type = $pitch['type'];
        $pitch_value = $this->game->pitches[$selected_pitch]['value'];

        // new pitch and rope
        $this->game->boardModel->climb($player_id, $selected_hex);
        $pitch_tracker = $this->game->getGlobalVariable('pitch_tracker', true);

        $pitch_type = $this->recordTrifecta($player_id, $pitch_type, $trifecta_arr);
        [$shared_objectives_tracker, $shared_objective_points] = $this->scoreSharedObjectives($player_id, $board, $selected_hex, $selected_pitch, $pitch_type, $trifecta_arr);
        $this->trackPersonalObjectives($player_id, $selected_pitch);

        // summit
        $summit_points = 0;
        $summit_hexes = $board === 'desert' ? ['31', '32'] : ['41', '42', '43'];
        if (in_array($selected_hex, $summit_hexes)) {
            $summit_points = 1;
            $this->game->bga->playerStats->set("climbed_summit", true, $player_id);
        }

        $this->trackStats($player_id, $pitch_type, $pitch_value, $selected_resources);
        [$requirement_titles, $selected_resources, $selected_resource_types, $selected_resources_db] = $this->layAssets($player_id, $character_id, $requirements, $selected_resources, $extra_water);
        [$requirement_titles, $hand_sb_tokens] = $this->playSummitBetas($player_id, $selected_summit_betas, $requirement_titles);
        $log = $this->climbLog($requirement_titles, $selected_tokens, $selected_pitch);
        $new_points = $this->scorePoints($player_id, $players, $pitch_tracker, $selected_hex, $pitch_value, $shared_objective_points, $summit_points);
        $this->notifyClimb($player_id, $requirements, $log, $selected_resources, $selected_resource_types, $selected_resources_db, $selected_summit_betas, $selected_pitch, $new_points, $shared_objectives_tracker, $trifecta_arr);
        $this->resolveSpiderStick($player_id, $hand_sb_tokens, $selected_pitch);

        $this->game->setGlobalVariable('risk_pitches', []);

        $this->drawClimbingCard($player_id, $character_id);
    }

    // The Trifecta's exposure and type, as the player chose them: the Pitch's type for the objectives and the statistics
    private function recordTrifecta($player_id, $pitch_type, $trifecta_arr) {

        // Trifecta
        if ($trifecta_arr !== ['']) {
            $trifecta_routes = $this->game->getGlobalVariable('trifecta_routes', true);
            $trifecta_routes[$player_id] = [
                'exposure' => $trifecta_arr[0],
                'type' => $trifecta_arr[1]
            ];
            $this->game->setGlobalVariable('trifecta_routes', $trifecta_routes);
            $pitch_type = $trifecta_arr[1];
        }

        return $pitch_type;
    }

    // The shared objectives' tracker and the points this climb scores with them
    private function scoreSharedObjectives($player_id, $board, $selected_hex, $selected_pitch, $pitch_type, $trifecta_arr) {

        // track shared objectives
        $shared_objectives_tracker = $this->game->getGlobalVariable('shared_objectives_tracker', true);
        $shared_objective_points = 0;
        $trifecta_exposure = $trifecta_arr[0] ?? null;
        $trifecta_type = $trifecta_arr[1] ?? null;
        foreach ($shared_objectives_tracker as $num_id => $info) {
            $id = strval($num_id);
            switch ($id) {

                case '1':
                case '2':
                    if (in_array($selected_hex, $info['hexes'])) {
                        $info['player_counts'][$player_id]++;
                        if ($info['player_counts'][$player_id] === 4) {
                            $info['players_met'][] = $player_id;
                            $shared_objective_points += 5;
                            $this->game->bga->playerStats->inc("shared_objectives_met", 1, $player_id);
                            switch ($id) {
                                case '1': $this->game->bga->playerStats->inc("ridgeline_challenge_north", 5, $player_id); break;
                                case '2': $this->game->bga->playerStats->inc("ridgeline_challenge_south", 5, $player_id); break;
                            }
                        }
                        $shared_objectives_tracker[$id] = $info;
                    }
                    break;

                case '3':
                case '4':
                    if (in_array($selected_pitch, $info['pitches']) ||
                        ($id === '3' && $trifecta_exposure === 'shaded') ||
                        ($id === '4' && $trifecta_exposure === 'sunny')) {
                            $info['player_counts'][$player_id]++;
                            $shared_objective_points += 1;
                            $shared_objectives_tracker[$id] = $info;
                            if ($info['player_counts'][$player_id] === 1) { $this->game->bga->playerStats->inc("shared_objectives_met", 1, $player_id); }
                            switch ($id) {
                                case '3': $this->game->bga->playerStats->inc("stay_in_the_shade", 1, $player_id); break;
                                case '4': $this->game->bga->playerStats->inc("stay_in_the_sun", 1, $player_id); break;
                            }
                    }
                    break;

                case '5':
                case '6':
                case '7':
                case '8':
                case '13':
                case '14':
                    if (in_array($selected_pitch, $info['pitches']) ||
                        ($id === '5' && $trifecta_type === 'crack') ||
                        ($id === '6' && $trifecta_type === 'slab') ||
                        ($id === '7' && $trifecta_type === 'corner') ||
                        ($id === '8' && $trifecta_type === 'arete') ||
                        ($id === '13' && $trifecta_type === 'flake') ||
                        ($id === '14' && $trifecta_type === 'roof')) {
                            $info['player_counts'][$player_id]++;
                            if ($info['player_counts'][$player_id] === 3) {
                                $info['players_met'][] = $player_id;
                                $shared_objective_points += 4;
                                $this->game->bga->playerStats->inc("shared_objectives_met", 1, $player_id);
                                switch ($id) {
                                    case '5': $this->game->bga->playerStats->inc("jolly_jammer", 4, $player_id); break;
                                    case '6': $this->game->bga->playerStats->inc("smear_campaign", 4, $player_id); break;
                                    case '7': $this->game->bga->playerStats->inc("star_stemmer", 4, $player_id); break;
                                    case '8': $this->game->bga->playerStats->inc("exposure_junkie", 4, $player_id); break;
                                    case '13': $this->game->bga->playerStats->inc("flake_freak", 4, $player_id); break;
                                    case '14': $this->game->bga->playerStats->inc("pull-up_champion", 4, $player_id); break;
                                }
                            }
                            $shared_objectives_tracker[$id] = $info;
                    }
                    break;

                case '9':
                    if ($board === 'desert') {
                        $hex_map = array(
                            1 => ['1', '2', '3', '4', '5', '6', '7', '8'],
                            2 => ['9', '10', '11', '12', '13', '14', '15'],
                            3 => ['16', '17', '18', '19', '20', '21'],
                            4 => ['22', '23', '24', '25', '26'],
                            5 => ['27', '28', '29', '30'],
                            6 => ['31', '32']
                        );
                    }
                    else if ($board === 'forest') {
                        $hex_map = array(
                            1 => ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
                            2 => ['11', '12', '13', '14', '15', '16', '17', '18', '19'],
                            3 => ['20', '21', '22', '23', '24', '25', '26', '27'],
                            4 => ['28', '29', '30', '31', '32', '33', '34'],
                            5 => ['35', '36', '37', '38', '39', '40'],
                            6 => ['41', '42', '43']
                        );
                    }
                    $pitches_climbed = $this->game->getGlobalVariable('pitch_tracker', true)[$player_id];
                    sort($pitches_climbed, SORT_NUMERIC);
                    unset($pitches_climbed[0]);
                    $reverse_map = [];
                    foreach ($hex_map as $key => $sub_array) {
                        foreach ($sub_array as $val) {
                            $reverse_map[$val] = $key;
                        }
                    }
                    $found = false;
                    $found_sequence = [];
                    $pitch_count = count($pitches_climbed);
                    if ($pitch_count >= 4) {
                        for ($i=1; $i<=$pitch_count-3; $i++) {
                            $seq1 = $pitches_climbed[$i];
                            $seq2 = $pitches_climbed[$i+1];
                            $seq3 = $pitches_climbed[$i+2];
                            $seq4 = $pitches_climbed[$i+3];

                            if (
                                (int)$seq2 === (int)$seq1 + 1 &&
                                (int)$seq3 === (int)$seq2 + 1 &&
                                (int)$seq4 === (int)$seq3 + 1
                            ) {
                                $groupkey = $reverse_map[$seq1];
                                if (
                                    $reverse_map[$seq2] === $groupkey &&
                                    $reverse_map[$seq3] === $groupkey &&
                                    $reverse_map[$seq4] === $groupkey
                                ) {
                                    $found = true;
                                    $found_sequence = [$seq1, $seq2, $seq3, $seq4];
                                    break;
                                }
                            }
                        }
                    }
                    if ($found && !in_array($player_id, $info['players_met'])) {
                        $info['players_met'][] = $player_id;
                        $shared_objective_points += 4;
                        $shared_objectives_tracker[$id] = $info;
                        $this->game->bga->playerStats->inc("shared_objectives_met", 1, $player_id);
                        $this->game->bga->playerStats->inc("grand_traverse", 6, $player_id);
                    }
                    break;

                case '10':
                    if ($info['player_counts'][$player_id][$pitch_type] === false) {
                        $info['player_counts'][$player_id][$pitch_type] = true;

                        $types = $info['player_counts'][$player_id];

                        if (count(array_filter($types, fn($v) => $v === true)) === 6) { // if all types are true (or 5 types and The Trifecta)
                            $info['players_met'][] = $player_id;
                            $shared_objective_points += 6;
                            $this->game->bga->playerStats->inc("shared_objectives_met", 1, $player_id);
                            $this->game->bga->playerStats->inc("all-arounding", 6, $player_id);
                        }
                        $shared_objectives_tracker[$id] = $info;
                    }
                    break;

                case '11':
                    if (in_array($selected_pitch, $info['pitches']) && in_array($player_id, $info['players_met'])) {
                        $player_idx = array_search($player_id, $info['players_met']);
                        unset($info['players_met'][$player_idx]);
                        $shared_objective_points += -4;
                        $shared_objectives_tracker[$id] = $info;
                        $this->game->bga->playerStats->inc("shared_objectives_met", -1, $player_id);
                        $this->game->bga->playerStats->inc("the_elitist", -4, $player_id);
                    }
                    break;

                case '12':
                    if (in_array($selected_hex, $info['hexes'])) {
                        $info['player_counts'][$player_id]++;
                        $shared_objective_points += 1;
                        $shared_objectives_tracker[$id] = $info;
                        if ($info['player_counts'][$player_id] === 1) { $this->game->bga->playerStats->inc("shared_objectives_met", 1, $player_id); }
                        $this->game->bga->playerStats->inc("a_day_in_the_alpine", 1, $player_id);
                    }
                    break;
            }
        }
        $this->game->bga->playerStats->inc("shared_objectives_points", $shared_objective_points, $player_id);
        $this->game->setGlobalVariable('shared_objectives_tracker', $shared_objectives_tracker);

        return [$shared_objectives_tracker, $shared_objective_points];
    }

    private function trackPersonalObjectives($player_id, $selected_pitch) {

        // track personal objectives
        $personal_objectives_tracker = $this->game->getGlobalVariable('personal_objectives_tracker', true);
        $current_personal_objectives = $personal_objectives_tracker[$player_id];
        foreach ($current_personal_objectives as $objective_id => $indices) {
            $objective = $this->game->personal_objectives[$objective_id];
            $pitch_ids = $objective['pitch_ids'];
            if (in_array($selected_pitch, $pitch_ids)) {
                $idx = array_search($selected_pitch, $pitch_ids);
                if ($objective_id === 3) {
                    switch($idx) {
                        case 0: case 1: case 2:     $idx = 0; break;
                        case 3: case 4: case 5:     $idx = 1; break;
                        case 6: case 7:             $idx = 2; break;
                        case 8: case 9: case 10:    $idx = 4; break;
                        case 11: case 12: case 13:  $idx = 5; break;
                    }
                }
                if (!in_array($idx, $personal_objectives_tracker[$player_id][$objective_id])) {
                    $personal_objectives_tracker[$player_id][$objective_id][] = $idx;
                }
            }
        }
        $this->game->setGlobalVariable('personal_objectives_tracker', $personal_objectives_tracker);
    }

    private function trackStats($player_id, $pitch_type, $pitch_value, $selected_resources) {

        // track stats
        if ($pitch_type !== 'any') {
            $pitch_type_stat = 'climbed_' . $pitch_type; // pitch type
            $this->game->bga->playerStats->inc($pitch_type_stat, 1, $player_id);
        }
        foreach ($selected_resources as $id) { // played asset cards
            $type_arg = $this->game->getGlobalVariable('asset_identifier', true)[$id];
            $asset_type = $this->game->getAssetType($type_arg);
            $asset_type_stat = 'played_' . $asset_type;
            $this->game->bga->playerStats->inc($asset_type_stat, 1, $player_id);
        }
        switch ($pitch_value) { // pitch values
            case 1: $pitch_value_num = 'one'; break;
            case 2: $pitch_value_num = 'two'; break;
            case 3: $pitch_value_num = 'three'; break;
            case 4: $pitch_value_num = 'four'; break;
            case 5: $pitch_value_num = 'five'; break;
        }
        $pitch_value_stat = 'climbed_' . $pitch_value_num . '_star';
        $this->game->bga->playerStats->inc($pitch_value_stat, 1, $player_id);
    }

    // The cards laid go to the Asset Board, and the Water and Psych are paid. The titles are for the log.
    private function layAssets($player_id, $character_id, $requirements, $selected_resources, $extra_water) {

        // play required resources
        $requirement_titles = [];
        if ($selected_resources) {
            sort($selected_resources);
            $selected_resources_db = $this->game->getCollectionFromDB("SELECT card_id, card_type_arg FROM cards_and_tokens WHERE card_id IN (".implode(',', array_map('intval', $selected_resources)).")");
            $selected_resource_types = [];
            foreach (array_values($selected_resources_db) as $asset) {
                array_push($selected_resource_types, $asset['card_type_arg']);
            } 

            $board_assets = $this->game->getGlobalVariable('board_assets', true);

            for ($i=1; $i<=count($selected_resources); $i++) {

                $type_arg = $selected_resource_types[$i-1];
                $resource_type = $this->game->asset_cards[$type_arg]['skills'];
                foreach ($resource_type as $key=>$value) {
                    if ($value) { $type = $key; }
                }
                $this->game->cards_and_tokens->insertCardOnExtremePosition($selected_resources[$i-1], "{$player_id}_played_{$type}", true);
                $asset_count = $board_assets[$player_id][$type]["count"];

                if ($character_id === '6') { // Young Prodigy
                    $slots = $type === 'gear' ? 5 : 3;
                }
                else { $slots = 4; }

                if ($asset_count >= $slots) {
                    $vacated_slot = 1;
                    $new_slot = $slots;
                    $vacated_card = $board_assets[$player_id][$type][$vacated_slot];

                    $board_assets[$player_id][$type]['tucked'][array_keys($vacated_card)[0]] = array_values($vacated_card)[0];
                    unset($board_assets[$player_id][$type][$vacated_slot][array_keys($vacated_card)[0]]);

                    $this->game->setGlobalVariable('board_assets', $board_assets);
                    $this->game->repositionAssetBoard($player_id);
                    $board_assets = $this->game->getGlobalVariable('board_assets', true);

                    $board_assets[$player_id][$type][$new_slot] = [$selected_resources[$i-1] => $type_arg];
                    $board_assets[$player_id][$type]['flipped'][$new_slot] = false;
                }
                else if ($asset_count < $slots) {
                    $board_assets[$player_id][$type][$asset_count+1][$selected_resources[$i-1]] = $type_arg;
                    $board_assets[$player_id][$type]['flipped'][$asset_count+1] = false;
                }
                $board_assets[$player_id][$type]["count"]++;

                $asset_description = $this->game->asset_cards[$type_arg]['description'];
                $formatted_asset_title = '[' . $asset_description . '(' . $type_arg . ')]';
                $requirement_titles[] = $formatted_asset_title;
            }
            if ($requirements['water'] > 0 && !$extra_water) {
                $water_for_log = $requirements['water'] . ' ' . clienttranslate('Water');
                $requirement_titles[] = $water_for_log;
            }
            if ($requirements['psych'] > 0) {
                $psych_for_log = $requirements['psych'] . ' ' . clienttranslate('Psych');
                $requirement_titles[] = $psych_for_log;
            }

            // update player resources
            $water = ($requirements['water'] != 0 && !$extra_water) ? $requirements['water'] : null;
            $psych = ($requirements['psych'] != 0) ? $requirements['psych'] : null;
            $this->game->updateResourceTracker($player_id, 'subtract', $water, $psych, $selected_resource_types, null, false, true);
            $this->game->setGlobalVariable('board_assets', $board_assets);
            if ($water) { $this->game->bga->playerStats->inc("water_spent", $water, $player_id); }
            if ($psych) { $this->game->bga->playerStats->inc("psych_spent", $psych, $player_id); }

        } else { 

            if ($requirements['water'] > 0 || $requirements['psych'] > 0) {
                $requirements_arr_for_log = [];
                if ($requirements['water'] > 0 && !$extra_water) {
                    $water_for_log = $requirements['water'] . ' ' . clienttranslate('Water');
                    $requirement_titles[] = $water_for_log;
                }
                if ($requirements['psych'] > 0) {
                    $psych_for_log = $requirements['psych'] . ' ' . clienttranslate('Psych');
                    $requirement_titles[] = $psych_for_log;
                }

                // update player resources
                $water = ($requirements['water'] != 0 && !$extra_water) ? $requirements['water'] : null;
                $psych = ($requirements['psych'] != 0) ? $requirements['psych'] : null;
                $this->game->updateResourceTracker($player_id, 'subtract', $water, $psych, [], null, false, true);
                if ($water) { $this->game->bga->playerStats->inc("water_spent", $water, $player_id); }
                if ($psych) { $this->game->bga->playerStats->inc("psych_spent", $psych, $player_id); }
            }

            else { $requirement_titles_for_log = clienttranslate('nothing'); }
            
            $selected_resource_types = [];
            $selected_resources_db = [];
        }

        return [$requirement_titles, $selected_resources, $selected_resource_types, $selected_resources_db];
    }

    // The Summit Beta tokens played, discarded; returns the tokens held before, for Spider Stick
    private function playSummitBetas($player_id, $selected_summit_betas, $requirement_titles) {

        $hand_sb_tokens = $this->game->getHandSummitBetaTokens($player_id);
        if ($selected_summit_betas) {
            $hand_token_tracker = $this->game->getGlobalVariable('hand_token_tracker', true);
            foreach ($selected_summit_betas as $type_arg) {
                $token_id = array_search($type_arg, $hand_sb_tokens);
                $this->game->cards_and_tokens->insertCardOnExtremePosition($token_id, 'summit_beta_discard', true);
                $updated_player_token_tracker = $this->game->removeHandSummitBeta($hand_token_tracker[$player_id], $token_id);
                $hand_token_tracker[$player_id] = $updated_player_token_tracker;
                $this->game->setGlobalVariable('hand_token_tracker', $hand_token_tracker);
                $this->game->bga->playerStats->inc("played_summit_beta_tokens", 1, $player_id);

                $token = $this->game->summit_beta_tokens[$type_arg];
                $token_name = $token['description'];
                $formatted_token_title = '+' . $token_name . '(' . $type_arg . ')+';
                $requirement_titles[] = $formatted_token_title;
            }
        }

        return [$requirement_titles, $hand_sb_tokens];
    }

    private function climbLog($requirement_titles, $selected_tokens, $selected_pitch) {

        if (empty($requirement_titles)) { $requirement_titles_for_log = clienttranslate('nothing'); }
        else { $requirement_titles_for_log = $this->game->formatLogTitles($requirement_titles); }

        $requirement_tokens = [];
        foreach ($selected_tokens as $type => $num) {
            if ($num > 0) { $requirement_tokens[$type] = $num; }
        }
        $i18n_for_notif = ['requirement_titles_for_log', 'pitch_for_log'];
        $tokens_for_log = null;
        if (empty($requirement_tokens)) {
            $tokens_for_log = '';
        } else {
            $original_log_obj = $this->game->formatLogTitles($requirement_tokens);
            $original_log_string = $original_log_obj['log'];
            $original_args = $original_log_obj['args'];
            $prefix_translated = clienttranslate('uses ');
            $suffix_translated = clienttranslate(' Permanent Asset Token/s and ');
            $new_combined_log_string = $prefix_translated . $original_log_string . $suffix_translated;
            $tokens_for_log = $this->game->buildLogAction($new_combined_log_string, $original_args);
            $i18n_for_notif[] = 'tokens_for_log';
        }

        $pitch_title = $this->game->pitches[$selected_pitch]['description'];
        $formatted_pitch_title = ['{' . $pitch_title . '(' . $selected_pitch . ')}'];
        $pitch_for_log = $this->game->formatLogTitles($formatted_pitch_title);

        return [$requirement_titles_for_log, $tokens_for_log, $pitch_for_log, $i18n_for_notif];
    }

    private function scorePoints($player_id, $players, $pitch_tracker, $selected_hex, $pitch_value, $shared_objective_points, $summit_points) {

        // points
        $already_climbed = 0;
        foreach(array_keys($players) as $id_num) {
            $id = strval($id_num);
            if ($id != $player_id && in_array($selected_hex, $pitch_tracker[$id])) { $already_climbed++; }
        }
        $pitch_points = $pitch_value - $already_climbed;
        if ($already_climbed > 0) { $this->game->bga->playerStats->inc("previously_climbed_pitches", 1, $player_id); }
        if ($pitch_points < 0) { $pitch_points = 0; }
        $new_points = $pitch_points + $shared_objective_points + $summit_points;
        $this->game->bga->playerScore->inc($player_id, $new_points, null);
        $score_tracker = $this->game->getGlobalVariable('score_tracker', true);
        $score_tracker[$player_id]['pitches'] += $pitch_points;
        $score_tracker[$player_id]['objectives'] += $shared_objective_points;
        $score_tracker[$player_id]['summit'] += $summit_points;
        $this->game->setGlobalVariable('score_tracker', $score_tracker);

        return $new_points;
    }

    // The climb's notification, and the log line of The Trifecta's options
    private function notifyClimb($player_id, $requirements, $log, $selected_resources, $selected_resource_types, $selected_resources_db, $selected_summit_betas, $selected_pitch, $new_points, $shared_objectives_tracker, $trifecta_arr) {

        [$requirement_titles_for_log, $tokens_for_log, $pitch_for_log, $i18n_for_notif] = $log;
        $player_resources = $this->game->getGlobalVariable('resource_tracker', true)[$player_id];
        $player_water_psych = $this->game->getGlobalVariable('water_psych_tracker')->$player_id;
        $water_psych_requirements = array('water' => $requirements['water'], 'psych' => $requirements['psych']);
        $climber = $this->game->boardModel->climber($player_id);

        $trifecta = $trifecta_arr !== [''] ? ['exposure' => $trifecta_arr[0], 'type' => $trifecta_arr[1]] : null;

        // P5.6: one notification for every tab, in place of confirmOpponentRequirements and confirmYourRequirements; the
        // climber's private copy has the resources, the hand, the tokens held and the climber's personal objectives. Post-state,
        // read by nothing until the client's half of P5.6: player_water_psych and trifecta in both copies, hand_assets and
        // personal_objectives_tracker in the private one.
        $this->game->bga->notify->all("confirmRequirements", clienttranslate('${player_name} ${tokens_for_log}spends ${requirement_titles_for_log} and climbs ${pitch_for_log}'), array(
                'player_name' => $this->game->getPlayerNameById(intval($player_id)),
                'board_assets' => $this->game->getGlobalVariable('board_assets', true),
                'tokens_for_log' => $tokens_for_log,
                'requirement_titles_for_log' => $requirement_titles_for_log,
                'pitch_for_log' => $pitch_for_log,
                'player_id' => $player_id,
                'selected_resource_types' => $selected_resource_types,
                'selected_resources' => $selected_resources,
                'hand_count' => count($this->game->getHandAssets($player_id)),
                'selected_pitch' => $selected_pitch,
                'player_water_psych' => $player_water_psych,
                'water_psych_requirements' => $water_psych_requirements,
                'selected_summit_betas' => $selected_summit_betas,
                'new_points' => $new_points,
                'shared_objectives_tracker' => $shared_objectives_tracker,
                'climber' => $climber,
                'trifecta' => $trifecta,
                'preserve' => ['player_id'],
                'i18n' => $i18n_for_notif,
                '_private' => [$player_id => new NotificationMessage(clienttranslate('${player_name} ${tokens_for_log}spends ${requirement_titles_for_log} and climbs ${pitch_for_log}'), array(
                    'player_name' => $this->game->getPlayerNameById(intval($player_id)),
                    'board_assets' => $this->game->getGlobalVariable('board_assets', true),
                    'tokens_for_log' => $tokens_for_log,
                    'requirement_titles_for_log' => $requirement_titles_for_log,
                    'pitch_for_log' => $pitch_for_log,
                    'selected_pitch' => $selected_pitch,
                    'player_id' => $player_id,
                    'selected_resource_types' => $selected_resource_types,
                    'selected_resources' => $selected_resources,
                    'player_resources' => $player_resources,
                    'player_token_tracker' => $this->game->getGlobalVariable('hand_token_tracker', true)[$player_id],
                    'hand_count' => count($this->game->getHandAssets($player_id)),
                    'water_psych_requirements' => $water_psych_requirements,
                    'selected_resources_db' => $selected_resources_db,
                    'selected_summit_betas' => $selected_summit_betas,
                    'new_points' => $new_points,
                    'shared_objectives_tracker' => $shared_objectives_tracker,
                    'climber' => $climber,
                    'player_water_psych' => $player_water_psych,
                    'trifecta' => $trifecta,
                    'hand_assets' => $this->game->getHandAssets($player_id),
                    'personal_objectives_tracker' => $this->game->getGlobalVariable('personal_objectives_tracker', true)[$player_id],
                    'i18n' => $i18n_for_notif,
                ))],
                '_merge_private' => true,
        ));

        // Trifecta selections for log
        if ($trifecta_arr !== ['']) {
            $trifecta_log_message = [
                'log' => clienttranslate('${player_name} climbs a ${exposure} ${type} Trifecta'),
                'args' => [
                    'player_name' => $this->game->getPlayerNameById(intval($player_id)),
                    'exposure' => COMMON_TRANSLATIONS[strtoupper($trifecta_arr[0])],
                    'type' => COMMON_TRANSLATIONS[strtoupper($trifecta_arr[1])],
                    'i18n' => ['exposure', 'type']
                ]
            ];
            $this->game->bga->notify->all('log_only', '${trifecta_log_message}', [
                'trifecta_log_message' => $trifecta_log_message,
                'i18n' => ['trifecta_log_message']
            ]);
        }
    }

    private function resolveSpiderStick($player_id, $hand_sb_tokens, $selected_pitch) {

        // check for and resolve Spider Stick
        if (in_array('12', array_values($hand_sb_tokens)) && $this->game->pitches[$selected_pitch]['value'] < 3) {
            
            $hand_sb_tokens = $this->game->getHandSummitBetaTokens($player_id);
            $spider_stick_id = array_search('12', $hand_sb_tokens);
            $this->game->cards_and_tokens->insertCardOnExtremePosition($spider_stick_id, 'summit_beta_discard', true);
            $hand_token_tracker = $this->game->getGlobalVariable('hand_token_tracker', true);
            $updated_player_token_tracker = $this->game->removeHandSummitBeta($hand_token_tracker[$player_id], $spider_stick_id);
            $hand_token_tracker[$player_id] = $updated_player_token_tracker;
            $this->game->setGlobalVariable('hand_token_tracker', $hand_token_tracker);
            $this->game->bga->playerStats->inc("played_summit_beta_tokens", 1, $player_id);

            $asset_board_token_tracker = $this->game->getGlobalVariable('asset_board_token_tracker', true);
            $asset_board_token_tracker[$player_id]['points_tokens'] += 1;
            $this->game->setGlobalVariable('asset_board_token_tracker', $asset_board_token_tracker);

            $this->game->bga->playerScore->inc($player_id, 2, null);
            $score_tracker = $this->game->getGlobalVariable('score_tracker', true);
            $score_tracker[$player_id]['tokens'] += 2;
            $this->game->setGlobalVariable('score_tracker', $score_tracker);
            $new_points_tokens = $this->game->getGlobalVariable('asset_board_token_tracker', true)[$player_id]['points_tokens'];

            $this->game->bga->notify->all("useSpiderStick", clienttranslate('${player_name} uses +Spider Stick(12)+ while climbing a 1 or 2 point Pitch and gains a 2-Point Token'), [
                'player_name' => $this->game->getPlayerNameById(intval($player_id)),
                'player_id' => $player_id,
                'token_id' => array_search('12', $this->game->getGlobalVariable('token_identifier', true)),
                'new_points_tokens' => $new_points_tokens,
            ]);
            $this->game->bga->notify->player($player_id, "updatePlayerTokenTracker", '', [
                'player_token_tracker' => $this->game->getGlobalVariable('hand_token_tracker', true)[$player_id],
            ]);
        }
    }

    // The Climbing Card (two for the Cool-Headed Crimper), and the next state
    private function drawClimbingCard($player_id, $character_id) {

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

    private function takeRisk($requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $selected_hex, $selected_pitch, $trifecta_arr, $extra_water) {
        $player_id = $this->game->getActivePlayerId();
        $character_id = $this->game->getGlobalVariable('player_names_and_colors', true)[$player_id]['character'];
        $resource_tracker = $this->game->getGlobalVariable('resource_tracker', true)[$player_id];
        $cards_in_hand = array_sum($resource_tracker['skills']);
        $resource_tracker['skills']['any_asset'] = array_sum($resource_tracker['skills']);
        $resource_tracker['skills']['any_skill'] = array_sum($resource_tracker['skills']) - $resource_tracker['skills']['gear'] - $resource_tracker['skills']['any_asset'];
        $pitch_requirements = $requirements;
        $this->game->setGlobalVariable('risk_it', true);
        $risked_assets = ['selected_resources' => $selected_resources];
        $risked_assets['selected_summit_betas'] = $selected_summit_betas;
        $risked_assets['selected_tokens'] = $selected_tokens;
        $this->game->setGlobalVariable('risked_assets', $risked_assets);
        // the selected Pitch first
        $risk_pitches = [$selected_hex, ...array_diff($this->game->boardModel->climbablePitches($player_id), [$selected_hex])];
        $this->game->setGlobalVariable('risk_pitches', $risk_pitches);
        $this->game->bga->playerStats->inc("risky_climbs", 1, $player_id);

        $player_name = $this->game->getPlayerNameById(intval($player_id));
        $pitch = $this->game->pitches[$selected_pitch]['description'];
        $formatted_pitch_title = ['{' . $pitch . '(' . $selected_pitch . ')}'];
        $pitch_for_log = $this->game->formatLogTitles($formatted_pitch_title);
        $risk_log = [
            'log' => clienttranslate('${player_name} takes a risk in attempting ${pitch_for_log}'),
            'args' => [
                'player_name' => $player_name,
                'pitch_for_log' => $pitch_for_log,
                'i18n' => ['pitch_for_log']
            ]
        ];

        $this->game->bga->notify->all("riskShowAssets", '${risk_log}', array(
            'player_name' => $this->game->getPlayerNameById(intval($player_id)),
            'player_id' => $player_id,
            'selected_resources' => $selected_resources,
            'risk_log' => $risk_log,
            'i18n' => ['risk_log'],
        ));

        $face_rolled = $this->game->rollRiskDie('riskIt');

        $requirements_num = 0;
        foreach ($pitch_requirements as $type => $num) {

            if (in_array($type, ['gear', 'face', 'crack', 'slab', 'any_skill', 'any_asset'])) {

                for ($i=1; $i<=$num; $i++) {
                    if ($resource_tracker['skills'][$type] > 0) { $resource_tracker['skills'][$type]--; }
                    if ($type != 'gear' && $resource_tracker['skills']['any_skill'] > 0) { $resource_tracker['skills']['any_skill']--; }
                    if ($resource_tracker['skills']['any_asset'] > 0) { $resource_tracker['skills']['any_asset']--; }
                    if ($type === 'any_skill' || $type === 'any_asset') {

                        $arr = $type === 'any_skill' ? ['face', 'crack', 'slab'] : ['gear', 'face', 'crack', 'slab'];
                        foreach ($arr as $skill) {
                            if ($resource_tracker['skills'][$skill] > 0) {

                                $resource_tracker['skills'][$skill]--;
                                break;
                            }
                        }
                    }
                }

                $requirements_num++;
            }
        }
        $board_cards = array_sum($resource_tracker['asset_board']['skills']);
        $available_cards = $cards_in_hand + $board_cards - count($selected_resources);

        switch($face_rolled) {

            case 1: $die_log = clienttranslate('${player_name} rolls a checkmark and successfully climbs the pitch'); break;
            case 2: 
                if ($available_cards >= 2) {
                    $die_log = clienttranslate('${player_name} rolls -2 Cards and will choose an opponent and give them 2 Asset Cards');
                }
                else {
                    $die_log = clienttranslate('${player_name} rolls -2 Cards but does not have 2 cards to give. He must retreat and will draw only 1 card during the next Rerack Phase');
                }
                break;
            case 3: 
                if ($available_cards >= 1 && $resource_tracker['psych'] >= 1 + $requirements['psych']) {
                    $die_log = clienttranslate('${player_name} rolls -1 Card and -1 Psych and will choose an opponent and give them 1 Asset Card and 1 Psych');
                }
                else {
                    if ($resource_tracker['psych'] === $requirements['psych']) {
                        $die_log = clienttranslate('${player_name} rolls -1 Card and -1 Psych but he would need that Psych to climb the pitch. He must retreat and will draw only 1 card during the next Rerack Phase');
                    } else {
                        $die_log = clienttranslate('${player_name} rolls -1 Card and -1 Psych but he does not have the required resources. He must retreat and will draw only 1 card during the next Rerack Phase');
                    }
                }
                break;
        }

        $hand_sb_tokens = $this->game->getHandSummitBetaTokens($player_id);
        $risk_summit_beta = !empty(array_intersect(['1', '4', '7', '11'], $hand_sb_tokens)) ? true : false;

        $this->game->bga->notify->all("rollDie", '', array(
            'face_rolled' => $face_rolled,
            'climbing_card_info' => [],
            'risky_climb' => true,
            'risk_summit_beta' => $risk_summit_beta,
        ));

        $this->game->bga->notify->all("log_only", $die_log, array(
            'player_name' => $this->game->getPlayerNameById(intval($player_id)),
            'die_log' => $die_log,
        ));

        if ($face_rolled === 1) { // checkmark

            $this->game->setGlobalVariable('risked_assets', []);
            $this->climb($requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $selected_hex, $selected_pitch, $trifecta_arr, $extra_water);
        }

        else if ($face_rolled === 2) { // 2 cards

            if (!empty(array_intersect(['1', '4', '7', '11'], $hand_sb_tokens))) {

                $this->game->setGlobalVariable('face_rolled', 2);
                $this->game->setGlobalVariable('risked_requirements', [$requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $selected_hex, $selected_pitch, $trifecta_arr, $extra_water]);
                $this->game->setGlobalVariable('riskSummitBetaFace', 2);
                if ($this->game->tableOptions->isRealTime()) { $this->game->giveExtraTime($player_id); }
                $this->game->gamestate->nextState('riskSummitBeta');
            }

            else if ($available_cards >= 2) {

                $this->game->setGlobalVariable('risked_requirements', [$requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $selected_hex, $selected_pitch, $trifecta_arr, $extra_water]);
                $this->game->setGlobalVariable('risk_it_info', [2]);
                if ($this->game->tableOptions->isRealTime()) { $this->game->giveExtraTime($player_id); }
                $this->game->gamestate->nextState('selectOpponent');
            }

            else {

                $rerack_1 = $this->game->getGlobalVariable('rerack_1', true);
                $rerack_1[] = $player_id;
                $this->game->setGlobalVariable('rerack_1', $rerack_1);
                $this->game->bga->playerStats->inc("times_retreated", 1, $player_id);
                $this->game->bga->notify->all('riskReturnAssets', '', ['player_id' => $player_id]);
                $this->game->setGlobalVariable('risked_assets', []);
                $this->game->setGlobalVariable('risk_it_info', []);

                $this->game->gamestate->nextState('nextClimb');
            }
        }

        else if ($face_rolled === 3) { // 1 card and 1 psych

            if (!empty(array_intersect(['1', '4', '7', '11'], $hand_sb_tokens))) {
                
                $this->game->setGlobalVariable('face_rolled', 3);
                $this->game->setGlobalVariable('risked_requirements', [$requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $selected_hex, $selected_pitch, $trifecta_arr, $extra_water]);
                $this->game->setGlobalVariable('riskSummitBetaFace', 3);
                if ($this->game->tableOptions->isRealTime()) { $this->game->giveExtraTime($player_id); }
                $this->game->gamestate->nextState('riskSummitBeta');
            }

            else if ($available_cards >= 1 && $resource_tracker['psych'] >= 1 + $requirements['psych']) {

                $this->game->setGlobalVariable('risked_requirements', [$requirements, $selected_resources, $selected_tokens, $selected_summit_betas, $selected_hex, $selected_pitch, $trifecta_arr, $extra_water]);
                $this->game->setGlobalVariable('risk_it_info', [3]);
                if ($this->game->tableOptions->isRealTime()) { $this->game->giveExtraTime($player_id); }
                $this->game->gamestate->nextState('selectOpponent');
            }

            else {

                $rerack_1 = $this->game->getGlobalVariable('rerack_1', true);
                $rerack_1[] = $player_id;
                $this->game->setGlobalVariable('rerack_1', $rerack_1);
                $this->game->bga->playerStats->inc("times_retreated", 1, $player_id);
                $this->game->bga->notify->all('riskReturnAssets', '', ['player_id' => $player_id]);
                $this->game->setGlobalVariable('risked_assets', []);
                $this->game->setGlobalVariable('risk_it_info', []);

                $this->game->gamestate->nextState('nextClimb');
            }
        }
    }

    public function bail(int $activePlayerId) {
        
        $player_id = $this->game->getActivePlayerId();
        // D7 (P5.6): a player bails only when there is no Pitch to climb
        if ($this->game->boardModel->climbablePitches($player_id)) {
            throw new \Bga\GameFramework\SystemException("Bad value for: bail");
        }
        $this->game->updateResourceTracker($player_id, 'subtract', 1, 1);
        $this->game->boardModel->bail($player_id);

        $this->game->bga->notify->all('confirmBail', clienttranslate('${player_name} bails out. He loses 1 Water and 1 Psych and will not take any Assets during the next Rerack Phase'), [
            'player_name' => $this->game->getPlayerNameById($activePlayerId),
            'player_id' => $player_id,
            'climber' => $this->game->boardModel->climber($player_id),
            'player_water_psych' => $this->game->getGlobalVariable('water_psych_tracker')->$player_id,
        ]);

        $this->game->gamestate->nextState('nextClimb');
    }

    function climbOrRestArgs() {
        $current_player = $this->game->getActivePlayerId();
        $round = $this->game->getGlobalVariable('round');
        $phase = $this->game->getGlobalVariable('phase');
        $available_pitches = $this->game->boardModel->climbablePitches($current_player);
        $costs = []; // hex => what the Pitch costs the player; nothing about the hand, because the args go to every tab
        foreach ($available_pitches as $hex) { $costs[$hex] = $this->game->climbCost->cost($current_player, $hex); }

        return array(
            "available_pitches" => $available_pitches,
            "costs" => $costs,
            "bail_pitch" => $this->game->boardModel->previousPitch($current_player),
            "phase" => $phase,
            "round" => $round,
        );
    }
}
