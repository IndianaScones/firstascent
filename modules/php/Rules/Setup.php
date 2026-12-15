<?php

namespace Bga\Games\FirstAscent\Rules;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\Games\FirstAscent\Game;

// The Setup service (P5.2; MIGRATION_PLAN.md §3.1, Rules\Setup). The code moved out of Game.php keeps its text:
// $this-> became $this->game-> for Game's members, and calls between moved methods stay on $this.
// No declare(strict_types=1): the moved code passes database strings to typed framework methods
// (changeActivePlayer($last_player), for one), which strict types would refuse (PROCEDURES.md, "Session conventions").
class Setup
{
    public function __construct(private Game $game)
    {
    }

    public function setupNewGame( $players, $options = array() )
    {    
        // Set the colors of the players with HTML color code
        // The default below is red/green/blue/orange/brown
        // The number of colors defined here must correspond to the maximum number of players allowed for the gams
        $gameinfos = $this->game->getGameinfos();
        $default_colors = $gameinfos['player_colors'];
 
        // Create players
        // Note: if you added some extra field on "player" table in the database (dbmodel.sql), you can initialize it there.
        $sql = "INSERT INTO player (player_id, player_color, player_canal, player_name, player_avatar) VALUES ";
        $values = array();
        foreach( $players as $player_id => $player )
        {
            $color = array_shift( $default_colors );
            $values[] = "('".$player_id."','$color','".$player['player_canal']."','".addslashes( $player['player_name'] )."','".addslashes( $player['player_avatar'] )."')";
        }
        $sql .= implode(',', $values);
        $this->game->DbQuery( $sql );
        $this->game->reattributeColorsBasedOnPreferences( $players, $gameinfos['player_colors'] );
        $this->game->reloadPlayersBasicInfos();

        // Init globals
        $player_names_and_colors = [];
        foreach ($players as $player_id => $player) {

            $player_name = $this->game->getUniqueValueFromDb("SELECT `player_name` FROM `player` WHERE `player_id` = '$player_id'");
            $player_names_and_colors[$player_id]['name'] = $player_name;
        }
        $this->game->setGlobalVariable('player_names_and_colors', $player_names_and_colors);

        $this->game->setGlobalVariable('trifecta_routes', []);
        $this->game->setGlobalVariable('finished_climbing', []);
        $this->game->setGlobalVariable('finished_portaledge', []);
        $this->game->setGlobalVariable('pitch_asset_tokens', []);
        $this->game->setGlobalVariable('next_climber', null);
        $this->game->setGlobalVariable('rerack_1', []);
        $this->game->setGlobalVariable('rested', []);
        $this->game->setGlobalVariable('finished_drawing', []);
        $this->game->setGlobalVariable('gained_permanent_assets', []);
        $this->game->setGlobalVariable('refill_portaledge', []);
        $this->game->setGlobalVariable('headwall_revealed', false);
        $this->game->setGlobalVariable('risk_it', false);
        $this->game->setGlobalVariable('risk_it_info', []);
        $this->game->setGlobalVariable('risked_assets', []);
        $this->game->setGlobalVariable('risk_pitches', []);
        $this->game->setGlobalVariable('risked_requirements', []);
        $this->game->setGlobalVariable('climbing_card_info', []);
        $this->game->setGlobalVariable('deck_reshuffle', false);
        $this->game->setGlobalVariable('summit_beta_reshuffle', false);
        $this->game->setGlobalVariable('zombie_players', []);
        
        $bailed_pitch = [];
        $score_tracker = [];
        foreach ($players as $player_id => $player) {
            $bailed_pitch[$player_id] = null;
            $score_tracker[$player_id] = array(
                'pitches' => 0,
                'objectives' => 0,
                'tokens' => 0,
                'summit' => 0
            );
        }
        $this->game->setGlobalVariable('bailed_pitch', $bailed_pitch);
        $this->game->setGlobalVariable('score_tracker', $score_tracker);

        $starting_player = $this->game->getUniqueValueFromDb("SELECT `player_id` FROM `player` WHERE `player_no` = '1'");
        $this->game->setGlobalVariable('starting_player', $starting_player);

        // Init stats
        $this->game->bga->tableStats->init('rounds', 0);
        $this->game->bga->playerStats->init('climbed_arete', 0);
        $this->game->bga->playerStats->init('climbed_corner', 0);
        $this->game->bga->playerStats->init('climbed_crack', 0);
        $this->game->bga->playerStats->init('climbed_flake', 0);
        $this->game->bga->playerStats->init('climbed_roof', 0);
        $this->game->bga->playerStats->init('climbed_slab', 0);
        $this->game->bga->playerStats->init('played_gear', 0);
        $this->game->bga->playerStats->init('played_face', 0);
        $this->game->bga->playerStats->init('played_crack', 0);
        $this->game->bga->playerStats->init('played_slab', 0);
        $this->game->bga->playerStats->init('water_spent', 0);
        $this->game->bga->playerStats->init('psych_spent', 0);
        $this->game->bga->playerStats->init('climbed_one_star', 0);
        $this->game->bga->playerStats->init('climbed_two_star', 0);
        $this->game->bga->playerStats->init('climbed_three_star', 0);
        $this->game->bga->playerStats->init('climbed_four_star', 0);
        $this->game->bga->playerStats->init('climbed_five_star', 0);
        $this->game->bga->playerStats->init('climbed_summit', false);
        $this->game->bga->playerStats->init('shared_objectives_met', 0);
        $this->game->bga->playerStats->init('shared_objectives_points', 0);
        $this->game->bga->playerStats->init('personal_objective_scored', "0");
        $this->game->bga->playerStats->init('personal_objective_points', 0);
        $this->game->bga->playerStats->init('technique_token_points', 0);
        $this->game->bga->playerStats->init('permanent_gear_assets', 0);
        $this->game->bga->playerStats->init('permanent_face_assets', 0);
        $this->game->bga->playerStats->init('permanent_crack_assets', 0);
        $this->game->bga->playerStats->init('permanent_slab_assets', 0);
        $this->game->bga->playerStats->init('played_summit_beta_tokens', 0);
        $this->game->bga->playerStats->init('previously_climbed_pitches', 0);
        $this->game->bga->playerStats->init('times_rested', 0);
        $this->game->bga->playerStats->init('risky_climbs', 0);
        $this->game->bga->playerStats->init('times_retreated', 0);

        // Select board for player count
        if ($this->game->getPlayersNumber() <= 3) { $board = 'desert'; }
        else { $board = 'forest'; }
        $this->game->setGlobalVariable('board', $board);

        // Initialize pitch and ledge_teleport and rope_overlap trackers and ledge
        $pitch_tracker = [];
        $pitch_sets = [];
        $ledge_teleports = [];
        $rope_overlaps = [];
        $permanent_asset_tracker = [];
        foreach($players as $player_id => $player) {
            $pitch_tracker[$player_id] = ['0'];
            $pitch_sets[$player_id] = [];
            $ledge_teleports[$player_id] = [];
            $rope_overlaps[$player_id] = [];
            $permanent_asset_tracker[$player_id] = [];
        }
        $ledge = $board === 'desert' ? range(16, 26) : range(20, 34);
        $this->game->setGlobalVariable('pitch_tracker', $pitch_tracker);
        $this->game->setGlobalVariable('pitch_sets', $pitch_sets);
        $this->game->setGlobalVariable('ledge_teleports', $ledge_teleports);
        $this->game->setGlobalVariable('ledge', $ledge);
        $this->game->setGlobalVariable('rope_overlaps', $rope_overlaps);
        $pitches_rope_order = [];
        $board_pitch_count = $board === 'desert' ? 32 :43;
        for ($i=1; $i<=$board_pitch_count; $i++) {
            $pitches_rope_order[$i] = [];
        }
        $this->game->setGlobalVariable('pitches_rope_order', $pitches_rope_order);

        $this->game->setGlobalVariable('permanent_asset_tracker', $permanent_asset_tracker);

        // Initialize resource tracker
        $resource_tracker = [];
        $water_psych_tracker = [];
        foreach($players as $player_id => $player) {
            $resource_tracker[$player_id] = [
                "skills" => [
                    "gear" => 0,
                    "face" => 0,
                    "crack" => 0,
                    "slab" => 0
                ],

                "permanent_skills" => [
                    "gear" => 0,
                    "face" => 0,
                    "crack" => 0,
                    "slab" => 0
                ],

                "techniques" => [
                    "precision" => 0,
                    "balance" => 0,
                    "pain_tolerance" => 0,
                    "power" => 0,
                    "wild" => 0
                ],

                "asset_board" => [
                    "skills" => [
                        "gear" => 0,
                        "face" => 0,
                        "crack" => 0,
                        "slab" => 0
                    ],
                    
                    "techniques" => [
                        "precision" => 0,
                        "balance" => 0,
                        "pain_tolerance" => 0,
                        "power" => 0,
                        "wild" => 0
                    ],

                ],

                "symbol_tokens" => [
                    "gear" => 0,
                    "face" => 0,
                    "crack" => 0,
                    "slab" => 0,
                    "precision" => 0,
                    "balance" => 0,
                    "pain_tolerance" => 0,
                    "power" => 0
                ],

                "water" => 0,
                "psych" => 0,
            ];
            $water_psych_tracker[$player_id] = [ "water" => 0, "psych" => 0 ];
        }
        $this->game->setGlobalVariable('resource_tracker', $resource_tracker);
        $this->game->setGlobalVariable('water_psych_tracker', $water_psych_tracker);

        // Initialize asset board tracker
        $board_assets = [];
        foreach(array_keys($players) as $player_id) {

            foreach (['gear', 'face', 'crack', 'slab'] as $type) {
                $board_assets[$player_id][$type] = [

                    "count" => 0,
                     "1" => [],
                     "2" => [],
                     "3" => [],
                     "4" => [],
                     "flipped" => ["1" => null, "2" => null, "3" => null, "4" => null],
                     "tucked" => [],
                     "permanent" => 0
                      ];
            }
        }
        $this->game->setGlobalVariable('board_assets', $board_assets);

        // Initialize asset_board_token_tracker
        $asset_board_token_tracker = [];
        foreach($players as $player_id => $player) {
            $asset_board_token_tracker[$player_id] = [
                "points_tokens" => 0,
                "permanent_tokens" => [
                    "gear" => 0,
                    "face" => 0,
                    "crack" => 0,
                    "slab" => 0
                ]
            ];
        }
        $this->game->setGlobalVariable('asset_board_token_tracker', $asset_board_token_tracker);

        // Initialize hand_token_tracker
        $hand_token_tracker = [];
        foreach($players as $player_id => $player) {
            $hand_token_tracker[$player_id] = [];
        }
        $this->game->setGlobalVariable('hand_token_tracker', $hand_token_tracker);

    // Set up cards and tokens

        // add climbing cards
        $climbing_cards = array();
        for ($i=1; $i<=70; $i++) {
            $climbing_cards[] = array(
                'type' => 'climbing',
                'type_arg' => $i,
                'nbr' => 1,
            );
        }
        $this->game->cards_and_tokens->createCards($climbing_cards, 'climbing_deck');
        $this->game->cards_and_tokens->shuffle('climbing_deck');

        // add summit beta tokens
        $summit_beta_tokens = array();
        for ($i=1; $i<=12; $i++) {
            $summit_beta_tokens[] = array(
                'type' => 'summit_beta',
                'type_arg' => $i,
                'nbr' => 1,
            );
        }
        $this->game->cards_and_tokens->createCards($summit_beta_tokens, 'summit_beta_supply');
        $this->game->cards_and_tokens->shuffle('summit_beta_supply');

        // add asset cards
        $asset_cards = array();
        for ($i=1; $i<=37; $i++) {
            $asset_cards[] = array(
                'type' => 'asset',
                'type_arg' => $i,
                'nbr' => $this->game->asset_cards[$i]['number_in_deck'],
            );
        }

        $this->game->cards_and_tokens->createCards($asset_cards, 'asset_deck');

        $asset_identifier = $this->game->getCollectionFromDB(
                                "SELECT card_id, card_type_arg FROM cards_and_tokens WHERE card_type='asset'", true);
        $token_identifier = $this->game->getCollectionFromDB(
                                "SELECT card_id, card_type_arg FROM cards_and_tokens WHERE card_type='summit_beta'", true);
        $climbing_card_identifier = $this->game->getCollectionFromDB(
                                "SELECT card_id, card_type_arg FROM cards_and_tokens WHERE card_type='climbing'", true);

        $this->game->setGlobalVariable('asset_identifier', $asset_identifier);
        $this->game->setGlobalVariable('token_identifier', $token_identifier);
        $this->game->setGlobalVariable('climbing_card_identifier', $climbing_card_identifier);

        // create portaledge
        $this->game->cards_and_tokens->shuffle('asset_deck');
        $asset_deck = $this->game->getObjectListFromDb("SELECT card_location_arg, card_type_arg, card_id FROM cards_and_tokens WHERE card_location='asset_deck'");

        $sortGear = function($asset) { if ($asset['card_type_arg'] >= 22) {return true;} };
        $sortFace = function($asset) { if ($asset['card_type_arg'] >= 15 && $asset['card_type_arg'] <= 21) {return true;} };
        $sortCrack = function($asset) { if ($asset['card_type_arg'] <= 7) {return true;} };
        $sortSlab = function($asset) { if ($asset['card_type_arg'] >= 8 && $asset['card_type_arg'] <= 14) {return true;} };

        $gear_assets = array_filter($asset_deck, $sortGear);
        $face_assets = array_filter($asset_deck, $sortFace);
        $crack_assets = array_filter($asset_deck, $sortCrack);
        $slab_assets = array_filter($asset_deck, $sortSlab);

        shuffle($gear_assets);
        shuffle($face_assets);
        shuffle($crack_assets);
        shuffle($slab_assets);

        $gear_to_ledge = array_slice($gear_assets, 0, 7);
        $face_to_ledge = array_slice($face_assets, 0, 7);
        $crack_to_ledge = array_slice($crack_assets, 0, 7);
        $slab_to_ledge = array_slice($slab_assets, 0, 7);

        for ($i=0; $i<=6; $i++) {
            $this->game->cards_and_tokens->moveCard($gear_to_ledge[$i]['card_id'], 'portaGear', $i);
        }
        for ($i=0; $i<=6; $i++) {
            $this->game->cards_and_tokens->moveCard($face_to_ledge[$i]['card_id'], 'portaFace', $i);
        }
        for ($i=0; $i<=6; $i++) {
            $this->game->cards_and_tokens->moveCard($crack_to_ledge[$i]['card_id'], 'portaCrack', $i);
        }
        for ($i=0; $i<=6; $i++) {
            $this->game->cards_and_tokens->moveCard($slab_to_ledge[$i]['card_id'], 'portaSlab', $i);
        }

        // draw starting spread
        $this->drawStartingSpread();

    // Set up board

        // set up shared objectives
        $shared_objectives_pool = [ [1, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16] ];
        shuffle($shared_objectives_pool);
        $current_shared_objectives = [];
        for ($i=1; $i<=3; $i++) {
            $current_objective_tile = array_pop($shared_objectives_pool);
            shuffle($current_objective_tile);
            $current_objective = array_pop($current_objective_tile);
            $current_shared_objectives[] = $current_objective;
        }

        $this->initSharedObjectives($current_shared_objectives, $players);

        // Set up tiles

        if ($board === 'desert') {

            // var is point value of a tile, [0] array is tile locations on the desert board and [1] is css identifiers
            $ones = [ [1,3,6,8,11,13], [1,2,3,4,5,6] ];
            $twos = [ [2,4,7,9,12,15,16,19,21,28,29], [13,14,15,16,17,18,19,20,21,22,23] ];
            $threes = [ [17,20,23,25], [25,26,27,28] ];
            $fours = [ [10,14,18,27,30], [29,30,31,32,33] ];
            $fives = [ [22,24,26,31,32], [38,39,40,41,42,43] ];

            // pitch order contains tiles that are printed on the board
            $pitch_order = [];
            $pitch_order[5] = 36;
            $tiles_number = 32;

        } else {

            // var is point value of a tile, [0] array is tile locations on the forest board and [1] is css identifiers
            $ones = [ [5,8,13,17,19,26], [1,2,3,4,5,6] ];
            $twos = [ [2,4,9,14,16,20,23,27,36,37,39], [13,14,15,16,17,18,19,20,21,22,23] ];
            $threes = [ [28,30,32,34], [25,26,27,28] ];
            $fours = [ [12,24,35,38,40], [29,30,31,32,33] ];
            $fives = [ [29,31,33,41,42,43], [38,39,40,41,42,43] ];

            // pitch order contains tiles that are printed on the board
            $pitch_order = [];
            $pitch_order[1] = 9;
            $pitch_order[3] = 10;
            $pitch_order[6] = 36;
            $pitch_order[7] = 24;
            $pitch_order[10] = 12;
            $pitch_order[11] = 8;
            $pitch_order[15] = 11;
            $pitch_order[18] = 37;
            $pitch_order[21] = 7;
            $pitch_order[22] = 35;
            $pitch_order[25] = 34;
            $tiles_number = 43;
        }

        $pitch_identifier = [];
        for ($i=1; $i<=$tiles_number; $i++) {

            if (in_array($i, $twos[0])) {
                // pick a random pitch from the twos
                shuffle($twos[1]);
                $pitch_order[$i] = array_pop($twos[1]);

            } else if (in_array($i, $ones[0])) {
                shuffle($ones[1]);
                $pitch_order[$i] = array_pop($ones[1]);

            } else if (in_array($i, $fours[0])) {
                shuffle($fours[1]);
                $pitch_order[$i] = array_pop($fours[1]);

            } else if (in_array($i, $fives[0])) {
                shuffle($fives[1]);
                $pitch_order[$i] = array_pop($fives[1]);

            } else if (in_array($i, $threes[0])) {
                shuffle($threes[1]);
                $pitch_order[$i] = array_pop($threes[1]);
            }

            $pitch_identifier[$i] = strval($pitch_order[$i]);
        }
        $this->game->setGlobalVariable('pitch_identifier', $pitch_identifier);

        // Write pitches into DB

        $sql = "INSERT INTO board (pitch_location, pitch_id) VALUES ";
        $sql_values = [];
        foreach($pitch_order as $location => $pitch) {

            $pitch_location = $location;
            $pitch_id = $pitch;

            $sql_values[] = "('$pitch_location','$pitch_id')";
        }
        $sql .= implode(',', $sql_values);
        $this->game->DbQuery($sql);


        // Create character pool

        $available_characters = $this->pickAvailableCharacters($players);

        $this->game->setGlobalVariable('available_characters', $available_characters);
        $this->game->setGlobalVariable('round', '0');
        $this->game->setGlobalVariable('phase', clienttranslate('Setup'));

        // Create personal objective pile
        $personal_objective_deck = range(1, 12);
        shuffle($personal_objective_deck);

        $this->game->setGlobalVariable('personal_objective_deck', $personal_objective_deck);
        $this->game->setGlobalVariable('personal_objectives', []);
        $this->game->setGlobalVariable('personal_objectives_tracker', []);

        // Track drawing assets during setup
        $this->game->setGlobalVariable('draw_step', 1);
        $this->game->setGlobalVariable('x_cards', 5);

        // Activate last player
        $player_count = count($players);
        $last_player = $this->game->getUniqueValueFromDb("SELECT `player_id` FROM `player` WHERE `player_no` = '$player_count'");
        $this->game->gamestate->changeActivePlayer($last_player);

        /************ End of the game initialization *****/
        return \Bga\Games\FirstAscent\States\CharacterSelection::class;
    }

    function pickAvailableCharacters(array $players): array {
        $character_count = count($players) +1;
        $character_pool = [ [1,2], [3,4], [5,6], [7,8], [9,10], [11,12] ];
        shuffle($character_pool);
        $available_characters = [];
        for ($i=1; $i<=$character_count; $i++) {
            $current_board = array_pop($character_pool);
            shuffle($current_board);
            $current_character = array_pop($current_board);
            $available_characters[] = $current_character;
        }
        return $available_characters;
    }

    function initSharedObjectives(array $current_shared_objectives, array $players): void {
        $board = $this->game->getGlobalVariable('board');

        $this->game->setGlobalVariable('current_shared_objectives', $current_shared_objectives);

        $crack_pitches = ['6', '11', '22', '23', '27', '30', '36', '43'];
        $slab_pitches = ['1', '9', '14', '15', '25', '33', '38'];
        $corner_pitches = ['3', '10', '18', '19', '26', '37', '41'];
        $arete_pitches = ['4', '8', '16', '17', '31', '34', '40'];
        $flake_pitches = ['5', '12', '20', '21', '32', '35', '42'];
        $roof_pitches = ['2', '7', '13', '24', '28', '29', '39'];

        $shared_objectives_tracker = [];

        foreach ($current_shared_objectives as $objective_id) {
            switch($objective_id) {
                
                case 1: // ridgeline challenge north
                    $board = $this->game->getGlobalVariable('board');
                    $north_hexes = $board === 'desert' ? ['1', '9', '16', '22', '27', '31'] : ['1', '11', '20', '28', '35', '41'];
                    $shared_objective = [
                        'hexes' => $north_hexes,
                        'players_met' => [],
                        'score' => 5,
                    ];
                    break;

                case 2: // ridgeline challenge south
                    $board = $this->game->getGlobalVariable('board');
                    $south_hexes = $board === 'desert' ? ['8', '15', '21', '26', '30', '32'] : ['10', '19', '27', '34', '40', '43'];
                    $shared_objective = [
                        'hexes' => $south_hexes,
                        'players_met' => [],
                        'score' => 5,
                    ];
                    break;

                case 3: // stay in the shade
                    $shaded_pitches = ['1', '4', '5', '7', '8', '10', '11', '12', '14', '17', '19', '22', '25', '28', '30', '38', '39', '42', '43'];
                    $shared_objective = [
                        'pitches' => $shaded_pitches,
                    ];
                    break;

                case 4: // stay in the sun
                    $sunny_pitches = ['2', '3', '6', '9', '13', '15', '16', '18', '20', '21', '23', '24', '26', '27', '29', '31', '32', '33', '34', '35', '37', '40', '41'];
                    $shared_objective = [
                        'pitches' => $sunny_pitches,
                    ];
                    break;

                case 5: // jolly jammer
                    $shared_objective = [
                        'pitches' => $crack_pitches,
                        'players_met' => [],
                        'score' => 4,
                    ];
                    break;

                case 6: // smear campaign
                    $shared_objective = [
                        'pitches' => $slab_pitches,
                        'players_met' => [],
                        'score' => 4,
                    ];
                    break;

                case 7: // star stemmer
                    $shared_objective = [
                        'pitches' => $corner_pitches,
                        'players_met' => [],
                        'score' => 4,
                    ];
                    break;

                case 8: // exposure junkie
                    $shared_objective = [
                        'pitches' => $arete_pitches,
                        'players_met' => [],
                        'score' => 4,
                    ];
                    break;
                
                case 9: // grand traverse
                    $shared_objective = [
                        'players_met' => [],
                        'score' => 6,
                    ];
                    break;

                case 10: // all-arounding
                    $shared_objective = [
                        'players_met' => [],
                        'score' => 6,
                    ];
                    break;

                case 11: // the elitist
                    $one_point_pitches = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
                    $shared_objective = [
                        'pitches' => $one_point_pitches,
                        'score' => 4,
                    ];
                    $score_tracker = $this->game->getGlobalVariable('score_tracker', true);
                    foreach ($players as $player_id => $player) {
                        $shared_objective['players_met'][] = $player_id;
                        $this->game->bga->playerScore->inc($player_id, 4, null);
                        $score_tracker[$player_id]['objectives'] += 4;
                        $this->game->bga->playerStats->inc("shared_objectives_met", 1, $player_id);
                        $this->game->bga->playerStats->inc("shared_objectives_points", 4, $player_id);
                    }
                    $this->game->setGlobalVariable('score_tracker', $score_tracker);
                    break;

                case 12: // a day in the alpine
                    $headwall_hexes = $board === 'desert' ? ['22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32'] :
                                                            ['28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43'];
                    $shared_objective = [
                        'hexes' => $headwall_hexes,
                    ];
                    break;

                case 13: // flake freak
                    $shared_objective = [
                        'pitches' => $flake_pitches,
                        'players_met' => [],
                        'score' => 4,
                    ];
                    break;

                case 14: // pull-up champion
                    $shared_objective = [
                        'pitches' => $roof_pitches,
                        'players_met' => [],
                        'score' => 4,
                    ];
                    break;

                case 15: // stonemaster
                    $shared_objective = [
                        'players_met' => [],
                        'score' => 8,
                    ];
                    break;

                case 16: // off-width afficionado
                    $shared_objective = [
                        'players_met' => [],
                        'score' => 8,
                    ];
                    break;
            }

            $shared_objective['player_counts'] = [];
            if ($objective_id === 10) {  // all-arounding
                foreach ($players as $player_id => $player) {
                    $shared_objective['player_counts'][$player_id] = [
                        'crack' => false, 'slab' => false, 'corner' => false, 'arete' => false, 'flake' => false, 'roof' => false, 'any' => false,
                    ];
                }
            }
            else if ($objective_id != 11) {
                foreach ($players as $player_id => $player) { $shared_objective['player_counts'][$player_id] = 0; }
            }
            $shared_objectives_tracker[$objective_id] = $shared_objective;
        }
        foreach ($shared_objectives_tracker as $id => $info) {
            $name = $this->game->shared_objectives[(string)$id]['name'];
            $this->game->bga->playerStats->init($name, 0);
            if ($name === "the_elitist") {
                foreach ($players as $elitist_id => $player) {
                    $this->game->bga->playerStats->inc("the_elitist", 4, $elitist_id);
                }
            }
        }
        $this->game->setGlobalVariable('shared_objectives_tracker', $shared_objectives_tracker);
    }

    function drawStartingSpread(): void {
        $this->game->cards_and_tokens->pickCardsForLocation(4, 'asset_deck', 'the_spread');
        $spread_assets = $this->game->getCollectionFromDB("SELECT card_id FROM cards_and_tokens WHERE card_location='the_spread'");
        $polychrome = $this->game->checkSpread();
        while ($polychrome === false) {

            $discard_id = array_pop($spread_assets)['card_id'];
            $this->game->cards_and_tokens->insertCardOnExtremePosition($discard_id, 'asset_deck', false);
            $this->game->cards_and_tokens->shuffle('asset_deck');
            $new_card = $this->game->cards_and_tokens->getCardOnTop('asset_deck');
            $this->game->cards_and_tokens->moveCard($new_card['id'], 'the_spread');
            $polychrome = $this->game->checkSpread();
        }
        $spread_assets = $this->game->getCollectionFromDB("SELECT card_id FROM cards_and_tokens WHERE card_location='the_spread'");
        $spread_slot = 1;
        foreach (array_values($spread_assets) as $asset) {
            $card_id = $asset['card_id'];
            $this->game->DbQuery("UPDATE cards_and_tokens SET card_location_arg='$spread_slot' WHERE card_id='$card_id'");
            $spread_slot++;
        }
    }

    public function confirmCharacter(int $activePlayerId, #[IntParam(min: 0)] int $character) {
        $character = strval($character); // P1.6 type rule: action.php handed this method a string
        $player_id = $this->game->getActivePlayerId();
        $character_color = $this->game->characters[$character]['color'];

        // remove the chosen character from available_characters
        $remaining_characters = $this->game->getGlobalVariable('available_characters');
        if (($key = array_search($character, $remaining_characters)) !== false) {
            unset($remaining_characters[$key]);
        }
        $this->game->setGlobalVariable('available_characters', array_values($remaining_characters));

        $this->game->DbQuery("UPDATE player SET `character`='$character', player_color='$character_color' WHERE player_id='$player_id'");
        $this->game->reloadPlayersBasicInfos();
        $player_names_and_colors = $this->game->getGlobalVariable('player_names_and_colors', true);
        $player_names_and_colors[$player_id]['color'] = '#' . $character_color;
        $player_names_and_colors[$player_id]['character'] = $character;
        $this->game->setGlobalVariable('player_names_and_colors', $player_names_and_colors);


        // deal 2 personal objectives
        $personal_objective_deck = $this->game->getGlobalVariable('personal_objective_deck');
        $current_personal_objectives = [
                                            array_pop($personal_objective_deck),
                                            array_pop($personal_objective_deck),
                                       ];
        $personal_objectives = $this->game->getGlobalVariable('personal_objectives', true);
        $personal_objectives[$player_id] = $current_personal_objectives;
        $personal_objectives_tracker = $this->game->getGlobalVariable('personal_objectives_tracker', true);
        foreach ($current_personal_objectives as $id) { $personal_objectives_tracker[$player_id][$id] = []; }
        $this->game->setGlobalVariable('personal_objective_deck', $personal_objective_deck);
        $this->game->setGlobalVariable('personal_objectives', $personal_objectives);
        $this->game->setGlobalVariable('personal_objectives_tracker', $personal_objectives_tracker);

        // initialize water and psych
        $starting_value = $this->game->characters[$character]['water_psych'];
        $this->game->updateResourceTracker($player_id, 'add', $starting_value, $starting_value);

        // Young Prodigy
        if ($character == '6') {
            $board_assets = $this->game->getGlobalVariable('board_assets', true);
            $board_assets[$player_id]['gear']['5'] = [];
            $board_assets[$player_id]['gear']['flipped']['5'] = null;
            foreach(['face', 'crack', 'slab'] as $type) {
                unset($board_assets[$player_id][$type]['4']);
                unset($board_assets[$player_id][$type]['flipped']['4']);
            }
            $this->game->setGlobalVariable('board_assets', $board_assets);
        }        

        $this->game->bga->notify->all("confirmCharacter", clienttranslate('${player_name} chooses ${character}'), array(
            'player_name' => $this->game->getPlayerNameById($activePlayerId),
            'player_id' => $player_id,
            'character' => $this->game->characters[$character]['description'],
            'character_div' => "character_{$character}",
            'character_num' => $character,
            'player_names_and_colors' => $player_names_and_colors,
            'i18n' => ['character'],
        ));
        $this->game->bga->notify->all("dealOpponentObjectives", "", array(
            'player_id' => $player_id,
        ));
        $this->game->bga->notify->player($player_id, "dealPersonalObjectives", "", array(
            'current_personal_objectives' => $current_personal_objectives
        ));

        $this->game->gamestate->nextState('confirmCharacter');
    }

    function nextCharacterSelect() {

        $zombie_players = $this->game->getGlobalVariable('zombie_players', true);
        if (count($this->game->getGlobalVariable('available_characters')) > 1 + count($zombie_players)) {
            $player_id = $this->game->activePrevPlayer();
            $this->game->giveExtraTime($player_id);
            $this->game->gamestate->nextState('nextSelection');
        } else {

            // Phil
            foreach ($this->game->getGlobalVariable('player_names_and_colors', true) as $player_id => $info) {

                if (!in_array($player_id, $zombie_players)) {
                    $character_id = $info['character'];
                    if ($character_id == '8') {
                        $hand_token_tracker = $this->game->getGlobalVariable('hand_token_tracker', true);
                        $summit_beta_1 = $this->game->cards_and_tokens->pickCardForLocation('summit_beta_supply', strval($player_id));
                        $sb_1_id = $summit_beta_1['id'];
                        $sb_1_type_arg = $summit_beta_1['type_arg'];
                        $hand_token_tracker[$player_id]['1'] = $sb_1_id;
                        $sb_1_name = $this->game->summit_beta_tokens[$sb_1_type_arg]['description'];
                        $formatted_sb_1_name = '+' . $sb_1_name . '(' . $sb_1_type_arg . ')+';
                        $first_token = $hand_token_tracker[$player_id];
                        $summit_beta_2 = $this->game->cards_and_tokens->pickCardForLocation('summit_beta_supply', strval($player_id));
                        $sb_2_id = $summit_beta_2['id'];
                        $sb_2_type_arg = $summit_beta_2['type_arg'];
                        $hand_token_tracker[$player_id]['2'] = $sb_2_id;
                        $sb_2_name = $this->game->summit_beta_tokens[$sb_2_type_arg]['description'];
                        $formatted_sb_2_name = '+' . $sb_2_name . '(' . $sb_2_type_arg . ')+';
                        $summit_beta_for_log = $this->game->formatLogTitles([$formatted_sb_1_name, $formatted_sb_2_name]);
                        $this->game->setGlobalVariable('hand_token_tracker', $hand_token_tracker);

                        $this->game->bga->notify->all("confirmSummitBetaOpponent", clienttranslate('${player_name} gains 2 Summit Beta Tokens'), array(
                            'player_name' => $info['name'],
                            'player_id' => $player_id,
                            'opponent_id' => false,
                            'last_token' => false,
                            'summit_beta_reshuffle' => false,
                            'preserve' => ['player_id', 'opponent_id'],
                        ));
                        $this->game->bga->notify->all("confirmSummitBetaOpponent", '', array(
                            'player_id' => $player_id,
                            'opponent_id' => false,
                            'last_token' => false,
                            'summit_beta_reshuffle' => false,
                            'preserve' => ['player_id', 'opponent_id'],
                        ));
                        
                        $this->game->bga->notify->player($player_id, "confirmSummitBeta", clienttranslate('${player_name} gains ${summit_beta_for_log}'), array(
                            'player_name' => $info['name'],
                            'player_id' => $player_id,
                            'opponent_id' => false,
                            'player_token_tracker' => $first_token,
                            'summit_beta_token' => $summit_beta_1,
                            'summit_beta_for_log' => $summit_beta_for_log,
                            'last_token' => false,
                            'summit_beta_reshuffle' => false,
                            'i18n' => ['summit_beta_for_log'],
                        ));
                        $this->game->bga->notify->player($player_id, "confirmSummitBeta", '', array(
                            'player_name' => $this->game->getPlayerNameById(intval($this->game->getActivePlayerId())),
                            'player_id' => $player_id,
                            'opponent_id' => false,
                            'player_token_tracker' => $hand_token_tracker[$player_id],
                            'summit_beta_token' => $summit_beta_2,
                            'last_token' => false,
                            'summit_beta_reshuffle' => false,
                        ));
                    }
                }
            }
            $player_names_and_colors = $this->game->getGlobalVariable('player_names_and_colors', true);
            $this->game->bga->notify->all('updatePlayerNamesAndColors', '', ['player_names_and_colors' => $player_names_and_colors]);
            $active_player_id = $this->game->getActivePlayerId();
            $this->game->giveExtraTime($active_player_id);
            $this->game->setGlobalVariable('phase', clienttranslate('Rack Up!'));
            $this->game->gamestate->nextState('drawAssets');
        }
    }
}
