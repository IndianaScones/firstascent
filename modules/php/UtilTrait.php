<?php

namespace Bga\Games\FirstAscent;

// global constants

    // translated terms
    define('COMMON_TRANSLATIONS', [
        'GEAR' => clienttranslate('Gear'),
        'FACE' => clienttranslate('Face'),
        'CRACK' => clienttranslate('Crack'),
        'SLAB' => clienttranslate('Slab'),
        'PRECISION' => clienttranslate('Precision'),
        'BALANCE' => clienttranslate('Balance'),
        'PAIN_TOLERANCE' => clienttranslate('Pain Tolerance'),
        'POWER' => clienttranslate('Power'),
        'SUNNY' => clienttranslate('Sunny'),
        'SHADED' => clienttranslate('Shaded'),
        'ARETE' => clienttranslate('Arete'),
        'CORNER' => clienttranslate('Corner'),
        'SLAB' => clienttranslate('Slab'),
        'FLAKE' => clienttranslate('Flake'),
        'ROOF' => clienttranslate('Roof'),
        'CRACK' => clienttranslate('Crack'),
        'WILD' => clienttranslate('Wild'),
    ]);

trait UtilTrait {

    //////////////////////////////////////////////////////////////////////////////
    //////////// Utility functions
    ////////////

    function setGlobalVariable(string $name, /*object|array*/ $obj) {
        /*if ($obj == null) {
            throw new \Error('Global Variable null');
        }*/
        $this->bga->globals->set($name, $obj);
    }

    // Returns what the earlier version returned, which read the `value` column of the custom global_variables table
    // as JSON text (the U7 check, MIGRATION_PLAN.md §1: bga->globals->get returns arrays, so this converts):
    // - null for an int 0: the old text "0" was falsy. A float 0.0 is written by json_encode as 0, so it is covered too.
    // - JSON objects as stdClass unless $asArray is true, and lists as arrays: json_decode of the re-encoded value.
    //   Arrays whose keys are not 0..n-1 in order encode as objects, as they did before.
    // - a missing key, null, false, "", "0", numbers and [] come back unchanged.
    function getGlobalVariable(string $name, $asArray = null) {
        $value = $this->bga->globals->get($name);
        if ($value === 0) { return null; }
        if (!is_array($value) && !is_object($value)) { return $value; }
        return json_decode(json_encode($value), $asArray);
    }

    function getTileCoords($player_count) {
        if ($player_count <= 3) {
            return [
        /*row 1*/   [2.6, 17.88],  [2.55, 25.87],  [2.593, 33.85],  [2.59, 41.85],  [2.57, 49.83], 
                          [2.55, 57.84], [2.56, 65.83], [2.6, 73.84],
        /*row 2*/     [13, 21.9],  [13, 29.86],  [13, 37.86],  [13, 45.85],  [13, 53.85], [13, 61.85], 
                          [13, 69.84],
        /*row 3*/     [23.42, 25.876], [23.42, 33.87], [23.42, 41.85], [23.42, 49.84], [23.415, 57.84], [23.42, 65.86],
        /*row 4*/     [40, 29.87], [40, 37.86], [40, 45.85], [40, 53.85], [40, 61.87],
        /*row 5*/     [50.4, 33.85], [50.4, 41.86], [50.4, 49.84], [50.4, 57.86],
        /*row 6*/     [60.85, 37.86], [60.85, 53.86]
            ];

        } else {
            return [
        /*row 1*/   [2.82, 10.4],  [2.82, 18.32],  [2.82, 26.2],  [2.82, 34.16],  [2.83, 42.04],
                          [2.82, 49.93], [2.82, 57.86], [2.82, 65.79], [2.82, 73.68], [2.82, 81.53],
        /*row 2*/   [13.1, 14.35],  [13.1, 22.28],  [13.1, 30.18],  [13.1, 38.12],  [13.1, 45.99],  
                          [13.1, 53.93], [13.1, 61.82], [13.1, 69.7], [13.1, 77.67],
        /*row 3*/   [23.4, 18.32], [23.4, 26.2], [23.4, 34.11], [23.4, 42.05], [23.4, 49.96], 
                          [23.4, 57.82], [23.4, 65.78], [23.4, 73.687],
        /*row 4*/   [39.82, 22.25], [39.82, 30.14], [39.82, 38.07], [39.82, 45.99], [39.82, 53.89],
                          [39.82, 61.79], [39.82, 69.7],
        /*row 5*/   [50.11, 26.22], [50.11, 34.13], [50.11, 42.03], [50.11, 49.92], [50.11, 57.84],
                          [50.11, 65.73],
        /*row 6*/   [60.44, 30.15], [60.44, 45.99], [60.44, 61.77]
            ];
        }
    }

    function getPitchOrder() {
        return $this->getCollectionFromDb('SELECT pitch_location location, pitch_id id FROM board ORDER BY pitch_location', true);
    }

    function getAvailablePitches($current_pitch, $board) {
        $available_pitches = [];
        switch ($current_pitch) {
            case 0:
                $available_pitches = ($board === 'desert') ? [1,2,3,4,5,6,7,8]                     : [1,2,3,4,5,6,7,8,9,10];
                break;
            case 1:
                $available_pitches = ($board === 'desert') ? [2,9]                                 : [2,11];
                break;
            case 2:
                $available_pitches = ($board === 'desert') ? [1,3,9,10]                            : [1,3,11,12];
                break;
            case 3:
                $available_pitches = ($board === 'desert') ? [2,4,10,11]                           : [2,4,12,13];
                break;
            case 4:
                $available_pitches = ($board === 'desert') ? [3,5,11,12]                           : [3,5,13,14];
                break;
            case 5:
                $available_pitches = ($board === 'desert') ? [4,6,12,13]                           : [4,6,14,15];
                break;
            case 6:
                $available_pitches = ($board === 'desert') ? [5,7,13,14]                           : [5,7,15,16];
                break;
            case 7:
                $available_pitches = ($board === 'desert') ? [6,8,14,15]                           : [6,8,16,17];
                break;
            case 8:
                $available_pitches = ($board === 'desert') ? [7,15]                                : [7,9,17,18];
                break;
            case 9:
                $available_pitches = ($board === 'desert') ? [1,2,10,16]                           : [8,10,18,19];
                break;
            case 10:
                $available_pitches = ($board === 'desert') ? [2,3,9,11,16,17]                      : [9,19];
                break;
            case 11:
                $available_pitches = ($board === 'desert') ? [3,4,10,12,17,18]                     : [1,2,12,20];
                break;
            case 12:
                $available_pitches = ($board === 'desert') ? [4,5,11,13,18,19]                     : [2,3,11,13,20,21];
                break;
            case 13:
                $available_pitches = ($board === 'desert') ? [5,6,12,14,19,20]                     : [3,4,12,14,21,22];
                break;
            case 14:
                $available_pitches = ($board === 'desert') ? [6,7,13,15,20,21]                     : [4,5,13,15,22,23];
                break;
            case 15:
                $available_pitches = ($board === 'desert') ? [7,8,14,21]                           : [5,6,14,16,23,24];
                break;
            case 16:
                $available_pitches = ($board === 'desert') ? [9,10,17,18,19,20,21,22,23,24,25,26]  : [6,7,15,17,24,25];
                break;
            case 17:
                $available_pitches = ($board === 'desert') ? [10,11,16,18,19,20,21,22,23,24,25,26] : [7,8,16,18,25,26];
                break;
            case 18:
                $available_pitches = ($board === 'desert') ? [11,12,16,17,19,20,21,22,23,24,25,26] : [8,9,17,19,26,27];
                break;
            case 19:
                $available_pitches = ($board === 'desert') ? [12,13,16,17,18,20,21,22,23,24,25,26] : [9,10,18,27];
                break;
            case 20:
                $available_pitches = ($board === 'desert') ? [13,14,16,17,18,19,21,22,23,24,25,26] : [11,12,21,22,23,24,25,26,27,28,29,30,31,32,33,34];
                break;
            case 21:
                $available_pitches = ($board === 'desert') ? [14,15,16,17,18,19,20,22,23,24,25,26] : [12,13,20,22,23,24,25,26,27,28,29,30,31,32,33,34];
                break;
            case 22:
                $available_pitches = ($board === 'desert') ? [16,17,18,19,20,21,23,24,25,26,27]    : [13,14,20,21,23,24,25,26,27,28,29,30,31,32,33,34];
                break;
            case 23:
                $available_pitches = ($board === 'desert') ? [16,17,18,19,20,21,22,24,25,26,27,28] : [14,15,20,21,22,24,25,26,27,28,29,30,31,32,33,34];
                break;
            case 24:
                $available_pitches = ($board === 'desert') ? [16,17,18,19,20,21,22,23,25,26,28,29] : [15,16,20,21,22,23,25,26,27,28,29,30,31,32,33,34];
                break;
            case 25:
                $available_pitches = ($board === 'desert') ? [16,17,18,19,20,21,22,23,24,26,29,30] : [16,17,20,21,22,23,24,26,27,28,29,30,31,32,33,34];
                break;
            case 26:
                $available_pitches = ($board === 'desert') ? [16,17,18,19,20,21,22,23,24,25,30]    : [17,18,20,21,22,23,24,25,27,28,29,30,31,32,33,34];
                break;
            case 27:
                $available_pitches = ($board === 'desert') ? [22,23,28,31]                         : [18,19,20,21,22,23,24,25,26,28,29,30,31,32,33,34];
                break;
            case 28:
                $available_pitches = ($board === 'desert') ? [23,24,27,29,31]                      : [20,21,22,23,24,25,26,27,29,30,31,32,33,34,35];
                break;
            case 29:
                $available_pitches = ($board === 'desert') ? [24,25,28,30,32]                      : [20,21,22,23,24,25,26,27,28,30,31,32,33,34,35,36];
                break;
            case 30:
                $available_pitches = ($board === 'desert') ? [25,26,29,32]                         : [20,21,22,23,24,25,26,27,28,29,31,32,33,34,36,37];
                break;
            case 31:
                $available_pitches = ($board === 'desert') ? [27,28]                               : [20,21,22,23,24,25,26,27,28,29,30,32,33,34,37,38];
                break;
            case 32:
                $available_pitches = ($board === 'desert') ? [29,30]                               : [20,21,22,23,24,25,26,27,28,29,30,31,33,34,38,39];
                break;
            case 33:
                $available_pitches =                                                                 [20,21,22,23,24,25,26,27,28,29,30,31,32,34,39,40];
                break;
            case 34:
                $available_pitches =                                                                 [20,21,22,23,24,25,26,27,28,29,30,31,32,33,40];
                break;
            case 35:
                $available_pitches =                                                                 [28,29,36,41];
                break;
            case 36:
                $available_pitches =                                                                 [29,30,35,37,41];
                break;
            case 37:
                $available_pitches =                                                                 [30,31,36,38,42];
                break;
            case 38:
                $available_pitches =                                                                 [31,32,37,39,42];
                break;
            case 39:
                $available_pitches =                                                                 [32,33,38,40,43];
                break;
            case 40:
                $available_pitches =                                                                 [33,34,39,43];
                break;
            case 41:
                $available_pitches =                                                                 [35,36];
                break;
            case 42:
                $available_pitches =                                                                 [37,38];
                break;
            case 43:
                $available_pitches =                                                                 [39,40];
                break;
        }
        return $available_pitches;
    }

    function adjacentInArray($arr, $val1, $val2) {

        for ($i=0; $i<count($arr)-1; $i++) {
            if (($arr[$i] === $val1 && $arr[$i+1] === $val2) || ($arr[$i] === $val2 && $arr[$i+1] === $val1)) {
                return true;
            }
        }
        return false;
    }

    function getActivePlayerColor() {
       $player_id = $this->getActivePlayerId();
       $players = $this->loadPlayersBasicInfos();
       if (isset($players[$player_id]))
           return $players[$player_id]['player_color'];
       else
           return null;
    }

    function getHandAssets($player_id) {
        $sql = "SELECT card_id, card_type_arg FROM cards_and_tokens WHERE card_type='asset' AND card_location='$player_id'";
        return $this->getCollectionFromDb($sql, true);
    }

    function nextRound() {
        $draw_step = $this->getGlobalVariable('draw_step');
        $this->setGlobalVariable('draw_step', 10);
        $this->setGlobalVariable('x_cards', 3);
        $this->setGlobalVariable('finished_drawing', []);
        $this->bga->tableStats->inc("rounds", 1);
        if ($draw_step < 10) {
            $this->setGlobalVariable('round', 1);
            $this->setGlobalVariable('phase', clienttranslate('Climb'));
            $this->gamestate->nextState('climbOrRest');
        }
        else if ($draw_step >= 10) {
            $this->gamestate->nextState('nextRound');
        }
    }

    function getBoardAssets($player_id) {
        $played_gear = "{$player_id}_played_gear";
        $played_face = "{$player_id}_played_face";
        $played_crack = "{$player_id}_played_crack";
        $played_slab = "{$player_id}_played_slab";
        $sql = "SELECT card_id, card_type_arg FROM cards_and_tokens WHERE (card_type='asset') AND
                (card_location='$played_gear' OR card_location='$played_face' OR card_location='$played_crack' OR card_location='$played_slab')";
        return $this->getCollectionFromDb($sql, true);
    }

    function fillLowerSlot($board_assets, $player_id, $type, $assets, $target_slot, $upper_slots) {

        foreach ($upper_slots as $slot) {
            if (isset($board_assets[$player_id][$type][$slot]) && !empty($board_assets[$player_id][$type][$slot])) {

                $board_assets[$player_id][$type][$target_slot] = $board_assets[$player_id][$type][$slot];
                $board_assets[$player_id][$type]['flipped'][$target_slot] = $board_assets[$player_id][$type]['flipped'][$slot];

                $board_assets[$player_id][$type][$slot] = [];
                $board_assets[$player_id][$type]['flipped'][$slot] = null;

                break;
            }
        }
        return $board_assets;
    }

    function repositionAssetBoard($player_id) {
        $board_assets = $this->getGlobalVariable('board_assets', true);

        foreach($board_assets[$player_id] as $type => $assets) {
            if (empty($assets['1'])) {
                $board_assets = $this->fillLowerSlot($board_assets, $player_id, $type, $assets, '1', ['2', '3', '4', '5']);
            }
            if (empty($board_assets[$player_id][$type]['2'])) {
                $board_assets = $this->fillLowerSlot($board_assets, $player_id, $type, $assets, '2', ['3', '4', '5']);
            }
            if (isset($board_assets[$player_id][$type]['4']) && empty($board_assets[$player_id][$type]['3'])) {
                $board_assets = $this->fillLowerSlot($board_assets, $player_id, $type, $assets, '3', ['4', '5']);
            }
            if (isset($board_assets[$player_id][$type]['5']) && empty($board_assets[$player_id][$type]['4'])) {
                $board_assets = $this->fillLowerSlot($board_assets, $player_id, $type, $assets, '4', ['5']);
            }
        }

        $this->setGlobalVariable('board_assets', $board_assets);
    }

    function findLowestEmptySlot($board) {
        for ($i=1; $i<=4; $i++) {
            if (empty($board[$i])) {
                return $i;
            }
        }
        return null;
    }

    function hasFaceDown($board) {
        for($i=1; $i<=4; $i++) {
            if (!empty($board[$i]) && $board['flipped'][$i] === true) {
                return true;
            }
        }
        return false;
    }

    function findHighestFaceDownSlot($board) {
        for ($i=4; $i>=1; $i--) {
            if (!empty($board[$i]) && $board['flipped'][$i] === true) {
                return $i;
            }
        }
        return null;
    }

    function hasFaceUpGap($board) {
        $lowest_face_down_slot = null;
        
        // 1. Find the lowest slot occupied by a face-down card (flipped === true).
        for ($i = 1; $i <= 4; $i++) {
            if (!empty($board[$i]) && $board['flipped'][$i] === true) {
                $lowest_face_down_slot = $i;
                break;
            }
        }
        
        // If no face-down cards exist, the board is all face-up (handled by the main logic).
        if ($lowest_face_down_slot === null) {
            return false;
        }
        
        // 2. Check for empty slots (gaps) between the lowest face-down card and Slot 4.
        // Face-up cards should be packed from lowest_face_down_slot + 1 up to 4.
        for ($i = $lowest_face_down_slot + 1; $i <= 4; $i++) {
            if (empty($board[$i])) {
                // Found a gap. Now check if a face-up card exists *above* the gap.
                for ($j = $i + 1; $j <= 4; $j++) {
                    if (!empty($board[$j]) && $board['flipped'][$j] === false) {
                        return true; // Gap found between face-up cards that needs to be filled.
                    }
                }
            }
        }
        
        return false;
    }

    function shiftFaceUpCardsUp($player_id, $type, $board) {
        $shifted = false;
        
        // This process needs to iterate until no more shifts are necessary (Bubble sort approach).
        do {
            $shifted = false;
            for ($i = 1; $i <= 3; $i++) {
                // Check for a gap at $i, with a face-up card immediately above it.
                if (empty($board[$i])) {
                    // Look for the next face-up card to shift down into the gap.
                    for ($j = $i + 1; $j <= 4; $j++) {
                        if (!empty($board[$j]) && $board['flipped'][$j] === false) {
                            // Found a face-up card ($j) to shift down into the empty slot ($i).
                            $board[$i] = $board[$j];
                            $board['flipped'][$i] = $board['flipped'][$j];
                            
                            // Clear the old slot ($j).
                            unset($board[$j]);
                            $board['flipped'][$j] = null;
                            
                            $shifted = true;
                            break; // Break inner loop to restart check from $i=1.
                        }
                    }
                }
            }
        } while ($shifted);

        // After filling gaps, update the board_assets global variable if necessary,
        // though the caller will handle the full set if $board_assets is passed by value.
        // For simplicity, we return the cleaned $board array.
        return $board;
    }

    function getHandSummitBetaTokens($player_id) {
        $player_token_tracker = $this->getGlobalVariable('hand_token_tracker', true)[$player_id];
        $token_identifier = $this->getGlobalVariable('token_identifier', true);
        $hand_sb_tokens = [];
        foreach (array_values($player_token_tracker) as $id) {
            $type_arg = $token_identifier[$id];
            $hand_sb_tokens[$id] = $type_arg;
        }
        return $hand_sb_tokens;
    }

    function addHandSummitBeta(array $player_token_tracker, $token_id): array {
        // If the array is empty, start at 1
        if (empty($player_token_tracker)) {
            $nextKey = 1;
        } else {
            // Find the highest existing key and add 1
            $nextKey = max(array_keys($player_token_tracker)) + 1;
        }

        $player_token_tracker[$nextKey] = $token_id;
        return $player_token_tracker;
    }

    function removeHandSummitBeta(array $player_token_tracker, $token_id): array {
        // Find the key associated with the value
        $key = array_search($token_id, $player_token_tracker);

        // Only proceed if the value was actually found
        if ($key !== false) {
            unset($player_token_tracker[$key]);
        }

        $reindexed = array_values($player_token_tracker);
        
        // Handle the edge case of an empty array to avoid range() errors
        if (empty($reindexed)) {
            return [];
        }

        return array_combine(range(1, count($reindexed)), $reindexed);
    }

    function getAssetType($type_arg) {
        $card = $this->asset_cards[$type_arg];
        foreach($card['skills'] as $type => $val) {
            if ($val == 1) { return $type; }
        }
    }

    function getTechniqueType($type_arg, $player_id=null) {
        $technique = null;
        $card = $this->asset_cards[$type_arg];
        foreach($card['techniques'] as $type => $val) {
            if ($val == 1) { $technique = $type; }
        }

        // sendy jammer
        $player_id = $player_id ?? $this->getActivePlayerId();
        $character_id = $this->getGlobalVariable('player_names_and_colors', true)[$player_id]['character'];
        $asset_type = $this->getAssetType($type_arg);
        if ($character_id === '4' && $asset_type === 'gear') { $technique = 'wild'; }

        return $technique;
    }

    function updateResourceTracker($player_id, $operation='add', $water=null, $psych=null, $assets=[], $symbol_token=null, $from_board=false, $to_board=false, $flipped_and_tucked_type_args=[]) {

        $resource_tracker = $this->getGlobalVariable('resource_tracker', true);
        $water_psych_tracker = $this->getGlobalVariable('water_psych_tracker', true);
        $board_assets = $this->getGlobalVariable('board_assets', true);
        $asset_identifier = $this->getGlobalVariable('asset_identifier', true);

        $skills = ['gear', 'face', 'crack', 'slab'];
        $techniques = ['precision', 'balance', 'pain_tolerance', 'power'];
        $multi_tech_assets = ['26', '27', '29', '35', '36'];

        if ($assets != []) {            

            foreach ($assets as $asset) {

                $type = $this->getAssetType($asset);
                $technique = $this->getTechniqueType($asset, $player_id);

                if ($operation === 'add') {
                    if (!$to_board) {
                        $resource_tracker[$player_id]['skills'][$type]++;
                        if ($technique) { $resource_tracker[$player_id]['techniques'][$technique]++; }
                    }

                    else if ($to_board) {
                        $techniques = $resource_tracker[$player_id]['asset_board']['techniques'];
                        $resource_tracker[$player_id]['asset_board']['skills'][$type]++;
                        if ($technique && !in_array($asset, $flipped_and_tucked_type_args)) {
                            $resource_tracker[$player_id]['asset_board']['techniques'][$technique]++;
                        }
                    }
                }

                else if ($operation === 'subtract') {
                    if (!$from_board) {
                        $resource_tracker[$player_id]['skills'][$type]--;
                        if ($technique) { $resource_tracker[$player_id]['techniques'][$technique]--; }

                        if ($to_board) {
                            $resource_tracker[$player_id]['asset_board']['skills'][$type]++;
                            if ($technique) { $resource_tracker[$player_id]['asset_board']['techniques'][$technique]++; }
                        }
                    }

                    else if ($from_board) {
                        $resource_tracker[$player_id]['asset_board']['skills'][$type]--;
                        if (in_array($asset, $flipped_and_tucked_type_args)) {
                            unset($flipped_and_tucked_type_args[array_search($asset, $flipped_and_tucked_type_args)]);
                        }
                        else if ($technique) { $resource_tracker[$player_id]['asset_board']['techniques'][$technique]--; }
                    }
                }
            }
        }

        $character_id = $this->getGlobalVariable('player_names_and_colors', true)[$player_id]['character'];
        $character = $this->characters[$character_id];
        $max_water_psych = ($character['name'] != 'phil') ? 6 : 7;
        $this->setGlobalVariable('max_water_psych', $max_water_psych);

        if ($water && $operation === 'add') {
            $new_num = $resource_tracker[$player_id]['water'] + $water;
            if ($new_num > $max_water_psych) { $new_num = $max_water_psych; }
            else if ($new_num < 0) { $new_num = 0; }
            $resource_tracker[$player_id]['water'] = $new_num;
            $water_psych_tracker[$player_id]['water'] = $new_num;
        }
        else if ($water && $operation === 'subtract') {
            $new_num = $resource_tracker[$player_id]['water'] - $water;
            if ($new_num < 0) { $new_num = 0; }
            $resource_tracker[$player_id]['water'] = $new_num;
            $water_psych_tracker[$player_id]['water'] = $new_num;
        }
        if ($psych && $operation === 'add') {
            $new_num = $resource_tracker[$player_id]['psych'] + $psych;
            if ($new_num > $max_water_psych) { $new_num = $max_water_psych; }
            else if ($new_num < 0) { $new_num = 0; }
            $resource_tracker[$player_id]['psych'] = $new_num;
            $water_psych_tracker[$player_id]['psych'] = $new_num;
        }
        else if ($psych && $operation === 'subtract') {
            $new_num = $resource_tracker[$player_id]['psych'] - $psych;
            if ($new_num < 0) { $new_num = 0; }
            $resource_tracker[$player_id]['psych'] = $new_num;
            $water_psych_tracker[$player_id]['psych'] = $new_num;
        }

        if ($symbol_token) {
            if (in_array($symbol_token, ['gear', 'face', 'crack', 'slab'])) { $symbol_type = 'skills'; }
            else if (in_array($symbol_token, ['precision', 'balance', 'pain_tolerance', 'power'])) { $symbol_type = 'techniques'; }

            if ($operation == 'add') {
                $resource_tracker[$player_id]['symbol_tokens'][$symbol_token]++;
                $resource_tracker[$player_id][$symbol_type][$symbol_token]++;
            } else if ($operation == 'subtract') {
                $resource_tracker[$player_id]['symbol_tokens'][$symbol_token]--;
                $resource_tracker[$player_id][$symbol_type][$symbol_token]--;
            }
        }
        else if ($symbol_token && $operation == 'subtract') { $resource_tracker[$player_id]['symbol_tokens'][$symbol_token]--; }

        $this->setGlobalVariable('resource_tracker', $resource_tracker);
        $this->setGlobalVariable('water_psych_tracker', $water_psych_tracker);
    }

    function deckAutoReshuffle() {
        $this->setGlobalVariable('deck_reshuffle', true);
    }

    function summitBetaReshuffle() {
        $this->cards_and_tokens->moveAllCardsInLocation('summit_beta_discard', 'summit_beta_supply');
        $this->cards_and_tokens->shuffle('summit_beta_supply');
        $this->setGlobalVariable('summit_beta_reshuffle', true);
    }

    function drawFromPortaledge($player_id, $type, $card_idx, $remaining_cards) {

        $deck = 'porta' . $type;

        if (count($remaining_cards) === 1) {

            $asset_discard = $this->getObjectListFromDb("SELECT card_location_arg, card_type_arg, card_id FROM cards_and_tokens WHERE card_location='discard'");
            $asset_deck = $this->getObjectListFromDb("SELECT card_location_arg, card_type_arg, card_id FROM cards_and_tokens WHERE card_location='asset_deck'");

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
                    
            if ($asset_discard) {
                $discard_type = array_filter($asset_discard, $sortType);
                $discard_num = count($discard_type) <= 7 ? count($discard_type) : 7;
                $discard_to_ledge = array_slice($discard_type, 0, $discard_num);
            } else {
                $discard_num = 0;
                $discard_to_ledge = [];
            }

            if ($discard_num < 7) {

                $deck_type = array_filter($asset_deck, $sortType);
                $deck_num = 7 - $discard_num;
                $deck_to_ledge = array_slice($deck_type, 0, $deck_num);
                $type_to_ledge = array_merge($discard_to_ledge, $deck_to_ledge);
            }
            else { $type_to_ledge = $discard_to_ledge; }

            $refill_portaledge = $this->getGlobalVariable('refill_portaledge', true);
            $refill_portaledge[$deck] = [$discard_num, $card_idx];
            $this->setGlobalVariable('refill_portaledge', $refill_portaledge);
            $discard_top_id = $this->cards_and_tokens->getCardOnTop('discard')['id'] ?? null;
            $discard_refill_ids = array_column($discard_to_ledge, 'card_id');
            if (in_array($discard_top_id, $discard_refill_ids)) {
                $asset_discard = $this->getGlobalVariable('asset_discard', true);
                foreach ($asset_discard as $id => $type_arg) {
                    if (!in_array($id, $discard_refill_ids)) {
                        $this->cards_and_tokens->playCard($id);
                        break;
                    }
                }
            }

            for ($i=0; $i<=6; $i++) {
                $id = $type_to_ledge[$i]['card_id'];
                $refill = $this->cards_and_tokens->moveCard($id, $deck, $i);
                if ($i+1 <= $discard_num) {
                    $type_arg = $type_to_ledge[$i]['card_type_arg'];
                    $this->updateAssetDiscard($id, $type_arg, 'remove');
                }
            }
            return $this->cards_and_tokens->pickCardForLocation($deck, $player_id);
        }
        else { return $this->cards_and_tokens->pickCardForLocation($deck, $player_id); }
    }

    function checkSpread() {

        $spread_assets = array_keys($this->getCollectionFromDb("SELECT card_id FROM cards_and_tokens WHERE card_location='the_spread'"));
        $first_type = '';
        foreach($spread_assets as $id) {

            $type_arg = $this->getGlobalVariable('asset_identifier', true)[$id];
            $type = $this->getAssetType($type_arg);
            if ($first_type === '') { $first_type = $type; }
            else if ($type != $first_type) { return true; }
        }
        return false;
    }

    function updateAssetDiscard($id, $type_arg, $operation) {

        $asset_discard = $this->getGlobalVariable('asset_discard', true);

        if ($operation === 'add') { $asset_discard[$id] = $type_arg; }
        else if ($operation === 'remove') { unset($asset_discard[$id]); }

        $this->setGlobalVariable('asset_discard', $asset_discard);
    }

    function getCurrentPitch($player_id) {

        $pitch_sets = $this->getGlobalVariable('pitch_sets', true);
        $player_sets = $pitch_sets[$player_id];
        if (empty($player_sets)) { return '0'; }
        $current_hex = end($player_sets)[1];
        $pitch_identifier = $this->getGlobalVariable('pitch_identifier', true);
        $current_pitch = $current_hex !== '0' ? $pitch_identifier[$current_hex] : null;

        return $current_pitch;
    }

    function checkForHeadwall() {

        $pitch_tracker = $this->getGlobalVariable('pitch_tracker', true);
        $third_row_min = $this->getGlobalVariable('board') == 'desert' ? 16 : 20;
        $player_count = $this->getPlayersNumber();
        $tile_coords = $this->getTileCoords($player_count);

        foreach($pitch_tracker as $player_id => $pitches) {

            $third_row = array_filter($pitches, function($pitch) use($third_row_min) { return $pitch >= $third_row_min; });
            if ($third_row) {

                $board = $this->getCollectionFromDb("SELECT pitch_location location, pitch_id id FROM board", true);
                $this->bga->notify->all('revealHeadwall', clienttranslate('The Headwall is revealed'), array(
                    'board' => $board,
                    'tile_coords' => $tile_coords,
                ));
                $this->setGlobalVariable('headwall_revealed', true);
                break;
            }
        }
    }

    function bespokeClimbingCard($player_id, $card_type_arg, $choice, $jesus_piece) {

        switch ($card_type_arg) {

            case 55:
            case 68:
                $sunny_players = [];
                $sunny_players_resources = [];
                $players = $this->getGlobalVariable('player_names_and_colors', true);
                foreach ($players as $player_id => $name_and_color) {
                    $current_pitch = $this->getCurrentPitch($player_id);
                    if ($current_pitch) {
                        $pitch_info = $this->pitches[$current_pitch];
                        if ($pitch_info['shade'] === 0) { $sunny_players[] = $player_id; }
                        else if ($current_pitch === '36') {
                            $trifecta_routes = $this->getGlobalVariable('trifecta_routes', true);
                            if ($trifecta_routes[$player_id]['exposure'] === 'sunny') { $sunny_players[] = $player_id; }
                        }
                    }
                }

                if ($card_type_arg == '55' && $choice == 'a') {
                    foreach ($sunny_players as $player_id) {

                        if ($jesus_piece && $player_id == $this->getActivePlayerId()) {
                            $this->bga->notify->all("discardJesusPiece", clienttranslate('${player_name} uses +Jesus Piece(10)+ to avoid the negative effect'), array(
                                'player_name' => $this->getPlayerNameById(intval($this->getActivePlayerId())),
                                'player_id' => $player_id,
                            ));
                            $player_idx = array_search($player_id, $sunny_players);
                            unset($sunny_players[$player_idx]);
                            $sunny_players = array_values($sunny_players);

                            $hand_token_tracker = $this->getGlobalVariable('hand_token_tracker', true);
                            $hand_sb_tokens = $this->getHandSummitBetaTokens($player_id);
                            $jesus_piece_id = array_search('10', $hand_sb_tokens);
                            $this->cards_and_tokens->insertCardOnExtremePosition($jesus_piece_id, 'summit_beta_discard', true);
                            $updated_player_token_tracker = $this->removeHandSummitBeta($hand_token_tracker[$player_id], $jesus_piece_id);
                            $hand_token_tracker[$player_id] = $updated_player_token_tracker;
                            $this->setGlobalVariable('hand_token_tracker', $hand_token_tracker);
                            $this->bga->playerStats->inc("played_summit_beta_tokens", 1, $player_id);
                        }

                        else { $this->updateResourceTracker($player_id, 'add', -1, null); }
                    }
                }

                else if ($card_type_arg == '68' || $choice == 'b') {

                    foreach ($sunny_players as $player_id) { 
                        $this->updateResourceTracker($player_id, 'add', null, 1);
                    }
                }

                $sunny_players_resources[$player_id] = $this->getGlobalVariable('water_psych_tracker', true)[$player_id];

                $log_message = [
                    'log' => '',
                    'args' => []
                ];
                foreach ($sunny_players as $player_id) {
                    $player_name = $players[$player_id]['name'];
                    $log_message['log'] .= $player_name . ', ';
                }
                $log_message['log'] = substr($log_message['log'], 0, -2);
                if (count($sunny_players) < 3) { $log_message['log'] = str_replace(',', '', $log_message['log']); }
                $last_space = strrpos($log_message['log'], " ");
                if (count($sunny_players) > 1) { $log_message['log'] = substr_replace($log_message['log'], ' ' . clienttranslate('and') . ' ', $last_space, 0); }

                if ($card_type_arg == '55' && $choice == 'a') {
                    $log_message['log'] .= count($sunny_players) > 1 
                        ? ' ' . clienttranslate('are on a sunny Pitch and lose 1 Water')
                        : ' ' . clienttranslate('is on a sunny Pitch and loses 1 Water');
                    $water_or_psych = clienttranslate('Water');
                }

                else if ($card_type_arg == '68' || $choice == 'b') {
                    $log_message['log'] .= count($sunny_players) > 1
                    ? ' ' . clienttranslate('are on a sunny Pitch and gain 1 Psych')
                    : ' ' . clienttranslate('is on a sunny Pitch and gains 1 Psych');
                    $water_or_psych = clienttranslate('Psych');
                }
                
                if (count($sunny_players) === 0) { $log_message['log'] = clienttranslate('No players are on a sunny Pitch'); }
                $this->bga->notify->all("sunnyPitch", '${log_message}', array(
                    'log_message' => $log_message,
                    'sunny_players' => $sunny_players,
                    'sunny_players_resources' => $sunny_players_resources,
                    'water_or_psych' => strtolower($water_or_psych),
                    'i18n' => ['log_message'],
                ));
                break;
        }
        $this->setGlobalVariable('climbing_card_info', array());
    }

    function sortAssetBoardByFlipped(string $player_id, array $type): array
    {
        $cards = [];
        $character_type_arg = $this->getGlobalVariable('player_names_and_colors', true)[$player_id]['character'];
        $slot_count = 4;
        if ($character_type_arg === '6') { // Young Prodigy
            if ($type === 'gear') { $slot_count = 5; }
            else { $slot_count = 3; }
        }
        for ($i = 1; $i <= $slot_count; $i++) {
            $key = (string) $i;
            if (isset($type[$key])) {
                $cards[$key] = $type[$key];
            }
        }

        $flippedStatus = [];
        for ($i = 1; $i <= $slot_count; $i++) {
            $key = (string) $i;
            $flippedStatus[$key] = isset($type['flipped'][$key]) ? (bool) $type['flipped'][$key] : false;
        }

        $sortedCards = [];
        $sortedFlipped = [];

        foreach ($cards as $key => $card) {
            if ($flippedStatus[$key]) {
                $sortedCards[$key] = $card;
                $sortedFlipped[$key] = true;
            }
        }

        foreach ($cards as $key => $card) {
            if (!$flippedStatus[$key]) {
                $sortedCards[$key] = $card;
                $sortedFlipped[$key] = false;
            }
        }

        $finalSortedCards = [];
        $finalSortedFlipped = [];
        $newKeys = array_map('strval', range(1, $slot_count));
        $index = 0;

        foreach ($sortedCards as $key => $card) {
            if ($index < $slot_count) {
                $finalSortedCards[$newKeys[$index]] = $card;
                $finalSortedFlipped[$newKeys[$index]] = $sortedFlipped[$key];
                $index++;
            }
        }

        $final = $finalSortedCards;
        $final['count'] = $type['count'];
        $final['tucked'] = $type['tucked'];
        $final['flipped'] = $finalSortedFlipped;
        $final['permanent'] = $type['permanent'];

        return $final;
    }

    function formatLogList(array $logs) {
        $num_items = count($logs);
        if ($num_items === 0) {
            return '';
        } elseif ($num_items === 1) {
            return $logs[0];
        } elseif ($num_items === 2) {
            return $logs[0] . ' ' . clienttranslate('and') . ' ' . $logs[1];
        } else {
            $last_item = array_pop($logs);
            return implode(', ', $logs) . ', ' . clienttranslate('and') . ' ' . $last_item;
        }
    }

    function buildLogAction($log_string, $args = []) {
        return [
            'log' => $log_string,
            'args' => $args
        ];
    }

    function formatLogTitles(array $titles) {
        $logs = [];
        $args = [];
        $i = 0;
        if (array_is_list($titles)) {
            foreach($titles as $title) {
                $logs[] = '${title' . $i . '}';
                $args['title' . $i] = $title;
                $args['i18n'][] = 'title' . $i;
                $i++;
            }
        } else {
            foreach($titles as $type => $amount) {
                $logs[] = '${amount' . $i . '} ${type' . $i . '}';
                $args['amount' . $i] = $amount;
                $args['type' . $i] = COMMON_TRANSLATIONS[strtoupper($type)];
                $args['i18n'][] = 'type' . $i;
                $i++;
            }
        }
        $final_titles_string = $this->formatLogList($logs);
        return $this->buildLogAction($final_titles_string, $args);
    }

   function isPlayerZombie($player_id) {
       $players = $this->loadPlayersBasicInfos();
       if (! isset($players[$player_id]))
           throw new \Bga\GameFramework\SystemException("Player $player_id is not playing here");
       
       return ($players[$player_id]['player_zombie'] == 1);
   }

    public function debug_goToState(int $state=98) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        $this->gamestate->jumpToState($state);
    }

    // Studio-only debug functions (MIGRATION_PLAN.md section 6.2). Each validates every input before its first write.

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_setAvailableCharacters(string $ids) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if ($this->gamestate->getCurrentMainState()->name !== 'characterSelection') {
            throw new \Bga\GameFramework\VisibleSystemException('debug_setAvailableCharacters runs only in characterSelection');
        }
        $listed = $this->parseDebugIds($ids, 1, 12, 'character');
        $available = array_map('intval', $this->getGlobalVariable('available_characters', true));
        if (count($listed) > count($available)) {
            throw new \Bga\GameFramework\VisibleSystemException('More characters listed (' . count($listed) . ') than available_characters holds (' . count($available) . ')');
        }
        $chosen = [];
        foreach ($this->getGlobalVariable('player_names_and_colors', true) as $player) {
            if (isset($player['character'])) { $chosen[] = (int)$player['character']; }
        }
        foreach ($listed as $id) {
            if (in_array($id, $chosen, true)) {
                throw new \Bga\GameFramework\VisibleSystemException("Character $id is already chosen");
            }
        }

        // each listed id not yet available replaces a random unlisted entry
        $unlisted_slots = array_keys(array_diff($available, $listed));
        shuffle($unlisted_slots);
        foreach ($listed as $id) {
            if (!in_array($id, $available, true)) { $available[array_pop($unlisted_slots)] = $id; }
        }
        $this->setGlobalVariable('available_characters', $available);

        foreach ($listed as $id) {
            $other = $this->otherSideOf($id);
            if (in_array($other, $listed, true)) {
                if ($id < $other) { $this->logDebugWarning("characters $id and $other are the two sides of one mat"); }
            }
            else if (in_array($other, $chosen, true)) {
                $this->logDebugWarning("character $id is the other side of the mat of chosen character $other");
            }
            else if (in_array($other, $available, true)) {
                $this->logDebugWarning("character $id is the other side of the mat of available character $other");
            }
        }
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_stackClimbingDeck(string $typeArgs) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if ($this->gamestate->getCurrentMainState()->name === 'gameEnd') {
            throw new \Bga\GameFramework\VisibleSystemException('The game has ended');
        }
        $cards = [];
        foreach ($this->parseDebugIds($typeArgs, 1, 70, 'climbing card') as $type_arg) {
            $card = current($this->cards_and_tokens->getCardsOfType('climbing', $type_arg));
            if ($card['location'] === 'in_play') {
                throw new \Bga\GameFramework\VisibleSystemException("Climbing card $type_arg is in play or in the crimper display");
            }
            if (!in_array($card['location'], ['climbing_deck', 'climbing_discard'], true)) {
                throw new \Bga\GameFramework\VisibleSystemException("Climbing card $type_arg is in location {$card['location']}");
            }
            $cards[] = $card;
        }

        // inserted in reverse, so the first listed ends on top
        foreach (array_reverse($cards) as $card) {
            $this->cards_and_tokens->insertCardOnExtremePosition($card['id'], 'climbing_deck', true);
        }
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_stackSummitBeta(string $typeArgs) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if ($this->gamestate->getCurrentMainState()->name === 'gameEnd') {
            throw new \Bga\GameFramework\VisibleSystemException('The game has ended');
        }
        $players = $this->loadPlayersBasicInfos();
        $tokens = [];
        foreach ($this->parseDebugIds($typeArgs, 1, 12, 'Summit Beta token') as $type_arg) {
            $token = current($this->cards_and_tokens->getCardsOfType('summit_beta', $type_arg));
            if (isset($players[$token['location']])) {
                throw new \Bga\GameFramework\VisibleSystemException("Summit Beta token $type_arg is in the hand of player {$token['location']}");
            }
            if (!in_array($token['location'], ['summit_beta_supply', 'summit_beta_discard'], true)) {
                throw new \Bga\GameFramework\VisibleSystemException("Summit Beta token $type_arg is in location {$token['location']}");
            }
            $tokens[] = $token;
        }

        // inserted in reverse, so the first listed ends on top
        foreach (array_reverse($tokens) as $token) {
            $this->cards_and_tokens->insertCardOnExtremePosition($token['id'], 'summit_beta_supply', true);
        }
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_giveSummitBeta(int $typeArg, int $playerId) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if ($this->gamestate->getCurrentMainState()->name === 'gameEnd') {
            throw new \Bga\GameFramework\VisibleSystemException('The game has ended');
        }
        $this->checkDebugId($typeArg, 1, 12, 'Summit Beta token');
        $this->checkDebugPlayer($playerId);
        $players = $this->loadPlayersBasicInfos();
        $token = current($this->cards_and_tokens->getCardsOfType('summit_beta', $typeArg));
        $location = $token['location'];
        if ($location === strval($playerId)) {
            throw new \Bga\GameFramework\VisibleSystemException("Summit Beta token $typeArg is already in the hand of player $playerId");
        }
        $offered_tokens = $this->getGlobalVariable('climbing_card_info', true)['summit_beta_tokens'] ?? [];
        foreach ($offered_tokens as $offered_token) {
            if ($offered_token['id'] == $token['id']) {
                throw new \Bga\GameFramework\VisibleSystemException("Summit Beta token $typeArg is offered in chooseSummitBetaToken");
            }
        }
        $hand_token_tracker = $this->getGlobalVariable('hand_token_tracker', true);
        if (isset($players[$location])) {
            $hand_token_tracker[$location] = $this->removeHandSummitBeta($hand_token_tracker[$location], $token['id']);
        }
        else if (!in_array($location, ['summit_beta_supply', 'summit_beta_discard'], true)) {
            throw new \Bga\GameFramework\VisibleSystemException("Summit Beta token $typeArg is in location $location");
        }

        $this->cards_and_tokens->moveCard($token['id'], strval($playerId));
        $hand_token_tracker[$playerId] = $this->addHandSummitBeta($hand_token_tracker[$playerId], $token['id']);
        $this->setGlobalVariable('hand_token_tracker', $hand_token_tracker);
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_setSharedObjectives(int $first, int $second, int $third) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        $state = $this->gamestate->getCurrentMainState()->name;
        if ((string)$this->getGlobalVariable('round') !== '0' || !in_array($state, ['characterSelection', 'drawAssets'], true)) {
            throw new \Bga\GameFramework\VisibleSystemException('debug_setSharedObjectives runs only in round 0, in characterSelection or drawAssets');
        }
        $ids = [$first, $second, $third];
        foreach ($ids as $id) { $this->checkDebugId($id, 1, 16, 'shared objective'); }
        if (count(array_unique($ids)) < 3) {
            throw new \Bga\GameFramework\VisibleSystemException('Duplicate shared objective id in ' . implode(', ', $ids));
        }
        $players = $this->loadPlayersBasicInfos();
        $current_shared_objectives = $this->getGlobalVariable('current_shared_objectives', true);

        // revert The Elitist's setup effects (initSharedObjectives, case 11)
        if (in_array(11, $current_shared_objectives)) {
            $score_tracker = $this->getGlobalVariable('score_tracker', true);
            foreach (array_keys($players) as $player_id) {
                $this->bga->playerScore->inc($player_id, -4, null);
                $score_tracker[$player_id]['objectives'] -= 4;
                $this->bga->playerStats->inc('shared_objectives_met', -1, $player_id);
                $this->bga->playerStats->inc('shared_objectives_points', -4, $player_id);
            }
            $this->setGlobalVariable('score_tracker', $score_tracker);
        }

        // Delete the current set's statistics, so initStat creates them again only for the new set.
        // The framework's `stats` table and its columns (stats_type, stats_player_id) are undocumented:
        // they appear only in an error message in the Troubleshooting doc.
        $stat_ids = [ // ids from stats.json, one per shared objective
            'ridgeline_challenge_north' => 42,
            'ridgeline_challenge_south' => 43,
            'stay_in_the_shade' => 44,
            'stay_in_the_sun' => 45,
            'jolly_jammer' => 46,
            'smear_campaign' => 47,
            'star_stemmer' => 48,
            'exposure_junkie' => 49,
            'grand_traverse' => 50,
            'all-arounding' => 51,
            'the_elitist' => 52,
            'a_day_in_the_alpine' => 53,
            'flake_freak' => 54,
            'pull-up_champion' => 55,
            'stonemaster' => 56,
            'off-width_aficionado' => 57,
        ];
        $stat_types = [];
        foreach ($current_shared_objectives as $id) { $stat_types[] = "'" . $stat_ids[$this->shared_objectives[(string)$id]['name']] . "'"; }
        $stat_player_ids = [];
        foreach (array_keys($players) as $player_id) { $stat_player_ids[] = "'$player_id'"; }
        $this->DbQuery("DELETE FROM stats WHERE stats_type IN (" . implode(',', $stat_types) . ") AND stats_player_id IN (" . implode(',', $stat_player_ids) . ")");

        $this->setupRules->initSharedObjectives($ids, $players);

        foreach ($ids as $id) {
            $other = $this->otherSideOf($id);
            if ($id < $other && in_array($other, $ids, true)) {
                $this->logDebugWarning("shared objectives $id and $other are the two sides of one token");
            }
        }
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_endGameSoon(int $playerId) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if (in_array($this->gamestate->getCurrentMainState()->name, ['preGameEnd', 'gameEnd'], true)) {
            throw new \Bga\GameFramework\VisibleSystemException('The game is ending or has ended');
        }
        $this->checkDebugPlayer($playerId);
        $pitch_tracker = $this->getGlobalVariable('pitch_tracker', true);
        $player_tracker = $pitch_tracker[$playerId];
        if (count($player_tracker) === 1) {
            throw new \Bga\GameFramework\VisibleSystemException("Player $playerId has not climbed a pitch");
        }
        if (count($player_tracker) >= 8) {
            throw new \Bga\GameFramework\VisibleSystemException("Player $playerId already has one Rope or fewer");
        }

        // filler '0' entries after the leading '0' leave one Rope: the next climb makes 9 entries, which ends the game
        $climbed_pitches = count($player_tracker) - 1;
        array_splice($player_tracker, 1, 0, array_fill(0, 8 - count($player_tracker), '0'));
        $pitch_tracker[$playerId] = $player_tracker;
        $this->setGlobalVariable('pitch_tracker', $pitch_tracker);

        if ($climbed_pitches === 1) {
            $this->logDebugWarning("player $playerId has climbed one pitch: with no available pitch, the bail highlight looks up pitch_0_border and throws");
        }
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_stackPersonalObjectives(string $ids) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if ($this->gamestate->getCurrentMainState()->name !== 'characterSelection') {
            throw new \Bga\GameFramework\VisibleSystemException('debug_stackPersonalObjectives runs only in characterSelection');
        }
        $listed = $this->parseDebugIds($ids, 1, 12, 'personal objective');
        foreach ($this->getGlobalVariable('personal_objectives', true) as $player_id => $dealt) {
            foreach ($listed as $id) {
                if (in_array($id, array_map('intval', $dealt), true)) {
                    throw new \Bga\GameFramework\VisibleSystemException("Personal objective $id is already dealt to player $player_id");
                }
            }
        }
        $deck = array_map('intval', $this->getGlobalVariable('personal_objective_deck', true));
        foreach ($listed as $id) {
            if (!in_array($id, $deck, true)) {
                throw new \Bga\GameFramework\VisibleSystemException("Personal objective $id is not in personal_objective_deck");
            }
        }

        // confirmCharacter pops from the end, so the first listed goes last. array_merge renumbers, so the global stays a JSON list.
        $deck = array_merge(array_diff($deck, $listed), array_reverse($listed));
        $this->setGlobalVariable('personal_objective_deck', $deck);
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_stackAssetDeck(string $typeArgs) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if ($this->gamestate->getCurrentMainState()->name === 'gameEnd') {
            throw new \Bga\GameFramework\VisibleSystemException('The game has ended');
        }
        $cards = $this->findDebugAssets($this->parseDebugIds($typeArgs, 1, 37, 'Asset card', true), ['asset_deck']);

        // inserted in reverse, so the first listed ends on top
        foreach (array_reverse($cards) as $card) {
            if ($card['location'] === 'discard') { $this->updateAssetDiscard($card['id'], $card['type_arg'], 'remove'); }
            $this->cards_and_tokens->insertCardOnExtremePosition($card['id'], 'asset_deck', true);
        }
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_giveAssets(int $playerId, string $typeArgs) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if ($this->gamestate->getCurrentMainState()->name === 'gameEnd') {
            throw new \Bga\GameFramework\VisibleSystemException('The game has ended');
        }
        $this->checkDebugPlayer($playerId);
        // updateResourceTracker reads the character (max Water/Psych, Sendy Jammer's wild Gear)
        if (!isset($this->getGlobalVariable('player_names_and_colors', true)[$playerId]['character'])) {
            throw new \Bga\GameFramework\VisibleSystemException("Player $playerId has not chosen a character yet");
        }
        $cards = $this->findDebugAssets($this->parseDebugIds($typeArgs, 1, 37, 'Asset card', true), ['asset_deck']);

        foreach ($cards as $card) {
            if ($card['location'] === 'discard') { $this->updateAssetDiscard($card['id'], $card['type_arg'], 'remove'); }
            $this->cards_and_tokens->moveCard($card['id'], strval($playerId));
        }
        $this->updateResourceTracker($playerId, 'add', null, null, array_column($cards, 'type_arg'));
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_discardSummitBeta(string $typeArgs) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if ($this->gamestate->getCurrentMainState()->name === 'gameEnd') {
            throw new \Bga\GameFramework\VisibleSystemException('The game has ended');
        }
        $players = $this->loadPlayersBasicInfos();
        $offered_tokens = $this->getGlobalVariable('climbing_card_info', true)['summit_beta_tokens'] ?? [];
        $tokens = [];
        foreach ($this->parseDebugIds($typeArgs, 1, 12, 'Summit Beta token') as $type_arg) {
            $token = current($this->cards_and_tokens->getCardsOfType('summit_beta', $type_arg));
            if (isset($players[$token['location']])) {
                throw new \Bga\GameFramework\VisibleSystemException("Summit Beta token $type_arg is in the hand of player {$token['location']}");
            }
            if ($token['location'] === 'summit_beta_discard') {
                throw new \Bga\GameFramework\VisibleSystemException("Summit Beta token $type_arg is already in the Used pile");
            }
            if ($token['location'] !== 'summit_beta_supply') {
                throw new \Bga\GameFramework\VisibleSystemException("Summit Beta token $type_arg is in location {$token['location']}");
            }
            // the offered tokens stay in the supply, and confirmChooseSummitBetaToken moves them by id
            foreach ($offered_tokens as $offered_token) {
                if ($offered_token['id'] == $token['id']) {
                    throw new \Bga\GameFramework\VisibleSystemException("Summit Beta token $type_arg is offered in chooseSummitBetaToken");
                }
            }
            $tokens[] = $token;
        }

        // inserted in reverse, so the first listed ends on top
        foreach (array_reverse($tokens) as $token) {
            $this->cards_and_tokens->insertCardOnExtremePosition($token['id'], 'summit_beta_discard', true);
        }
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_forceDie(int $face) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if ($this->gamestate->getCurrentMainState()->name === 'gameEnd') {
            throw new \Bga\GameFramework\VisibleSystemException('The game has ended');
        }
        if ($face < 0 || $face > 3) {
            throw new \Bga\GameFramework\VisibleSystemException("Invalid die face $face: expected 1 to 3, or 0 to clear");
        }

        // read and cleared by rollRiskDie at the next roll
        $this->setGlobalVariable('forced_die_face', $face === 0 ? null : $face);
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_redrawStartingSpread(string $typeArgs) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        if ($this->gamestate->getCurrentMainState()->name !== 'characterSelection') {
            throw new \Bga\GameFramework\VisibleSystemException('debug_redrawStartingSpread runs only in characterSelection');
        }
        $listed = trim($typeArgs) === '' ? [] : $this->parseDebugIds($typeArgs, 1, 37, 'Asset card', true);
        // the Spread goes back into the deck before the stacking, so its cards count as deck cards
        $cards = $this->findDebugAssets($listed, ['asset_deck', 'the_spread']);

        $this->cards_and_tokens->moveAllCardsInLocation('the_spread', 'asset_deck');
        $this->cards_and_tokens->shuffle('asset_deck');
        // inserted in reverse, so the first listed ends on top
        foreach (array_reverse($cards) as $card) {
            if ($card['location'] === 'discard') { $this->updateAssetDiscard($card['id'], $card['type_arg'], 'remove'); }
            $this->cards_and_tokens->insertCardOnExtremePosition($card['id'], 'asset_deck', true);
        }
        $this->setupRules->drawStartingSpread();
    }

    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_frameworkCheck() {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }

        // the file of the running class, not of this trait: it shows which main PHP file the framework loaded
        $file = (string)(new \ReflectionClass($this))->getFileName();
        // shown relative to the game folder, the one that holds gameinfos.inc.php
        $shown = $file;
        for ($folder = dirname($file); dirname($folder) !== $folder; $folder = dirname($folder)) {
            if (is_file($folder . '/gameinfos.inc.php')) {
                $shown = substr($file, strlen($folder) + 1);
                break;
            }
        }

        $this->bga->notify->all('log_only', 'Framework check: running class ${runningClass}, parent class ${parentClass}, declared in ${file}', [
            'runningClass' => get_class($this),
            'parentClass' => get_parent_class($this),
            'file' => $shown,
        ]);
    }

    // U9 and D6 (MIGRATION_PLAN.md §4.3, P4.2): sends the calling player one test notification, then faTestAfter with
    // a log line naming the mode. The client registers their handlers only on Studio (core/Notifications.js): reject
    // and hang unwrapped, throw and stall through the wrapper. No reload: the notifications must reach the calling page.
    public function debug_testNotif(string $mode) {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        $types = ['reject' => 'faTestReject', 'hang' => 'faTestHang', 'throw' => 'faTestThrow', 'stall' => 'faTestStall'];
        if (!array_key_exists($mode, $types)) {
            throw new \Bga\GameFramework\VisibleSystemException("Invalid mode '$mode': expected reject, hang, throw or stall");
        }
        $player_id = (int)$this->getCurrentPlayerId();
        $this->bga->notify->player($player_id, $types[$mode], '', ['mode' => $mode]);
        $this->bga->notify->player($player_id, 'faTestAfter', 'Test notification: faTestAfter after ${mode}', ['mode' => $mode]);
    }

    // P4.3 (MIGRATION_PLAN.md §4.4): sends the calling player getAllDatas() without the static material, as the private
    // notification faDevSnapshot, which the dev tools compare with the page (faCheck). getAllDatas() runs once: its
    // writes are those of any F5 (B1), and it adds the pitch tokens to $this->pitches in memory. No reload.
    public function debug_snapshot() {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        $snapshot = $this->getAllDatas();
        foreach (['pitches', 'asset_cards', 'climbing_cards', 'summit_beta_tokens', 'shared_objectives', 'characters', 'personal_objectives'] as $key) {
            unset($snapshot[$key]);
        }
        $this->bga->notify->player((int)$this->getCurrentPlayerId(), 'faDevSnapshot', '', ['snapshot' => $snapshot]);
    }

    // U7 (MIGRATION_PLAN.md §1): what bga->globals returns for each shape of value, next to the wrapper
    // (P1.3; the wrapper now sits on bga->globals, so a W line differs from its F line only by the conversion in
    // getGlobalVariable). It writes only keys that start with zz_shape_, touches no game key and changes no game state.
    // The log lines (log_only; "GS", the case number and a label, then a tag):
    //   IN = the PHP value written;
    //   W  = setGlobalVariable, then getGlobalVariable($key) [-] and getGlobalVariable($key, true) [true];
    //   F  = bga->globals->set, then ->get($key); has = bga->globals->has($key).
    // Each value shows its PHP type, then its var_export text (nested types and key order). "same=yes" means that
    // text is identical to IN's: same types, same key order.
    #[\Bga\GameFramework\Actions\Debug(reload: true)]
    public function debug_globalsShape() {
        if ($this->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }

        $cases = $this->debugShapeCases();
        $wrapperKeys = [];
        $frameworkKeys = [];
        foreach (array_keys($cases) as $i) {
            $wrapperKeys[] = 'zz_shape_w_' . sprintf('%02d', $i + 1);
            $frameworkKeys[] = 'zz_shape_f_' . sprintf('%02d', $i + 1);
        }

        $this->debugShapeLog('GS start: PHP ' . PHP_VERSION . ', DB ' . $this->getUniqueValueFromDB('SELECT VERSION()') . ', ' . count($cases) . ' cases');
        try {
            // clear what an interrupted earlier run may have left
            $this->debugShapeDelete($wrapperKeys, $frameworkKeys);

            foreach ($cases as $i => $case) {
                $n = sprintf('%02d', $i + 1);
                $tag = "GS $n {$case['label']}";
                $wKey = $wrapperKeys[$i];
                $fKey = $frameworkKeys[$i];
                $noSet = $case['noset'] ?? false;
                $value = $case['value'] ?? null;
                $inText = $noSet ? null : $this->debugShapeText($value);
                $this->debugShapeLog("$tag IN : " . ($inText ?? '(nothing written: the key does not exist)'));

                try {
                    if (!$noSet) {
                        if (array_key_exists('pre', $case)) { $this->setGlobalVariable($wKey, $case['pre']); }
                        $this->setGlobalVariable($wKey, $value);
                    }
                    $plain = $this->getGlobalVariable($wKey);
                    $asArray = $this->getGlobalVariable($wKey, true);
                    $this->debugShapeLog("$tag W  : [-] " . $this->debugShapeText($plain, $inText) . ' [true] ' . $this->debugShapeText($asArray, $inText));
                } catch (\Throwable $e) {
                    $this->debugShapeLog("$tag W  : EXCEPTION " . get_class($e) . ': ' . $e->getMessage());
                }

                try {
                    if (!$noSet) {
                        if (array_key_exists('pre', $case)) { $this->bga->globals->set($fKey, $case['pre']); }
                        $this->bga->globals->set($fKey, $value);
                    }
                    $has = $this->bga->globals->has($fKey) ? 'yes' : 'no';
                    $got = $this->bga->globals->get($fKey);
                    $this->debugShapeLog("$tag F  : " . $this->debugShapeText($got, $inText) . " has=$has");
                } catch (\Throwable $e) {
                    $this->debugShapeLog("$tag F  : EXCEPTION " . get_class($e) . ': ' . $e->getMessage());
                }
            }
        } finally {
            $this->debugShapeDelete($wrapperKeys, $frameworkKeys);
            $this->debugShapeLog('GS end: test keys deleted');
        }
    }

    // The values for debug_globalsShape: the shapes the inventory found (p1-3-globals-inventory.md), and the
    // edges of the earlier wrapper. 'noset' reads a key that was never written; 'pre' writes an earlier value to
    // the same key first.
    function debugShapeCases(): array {
        $skills = ['gear' => 0, 'face' => 0, 'crack' => 0, 'slab' => 0];
        $techniques = ['precision' => 0, 'balance' => 0, 'pain_tolerance' => 0, 'power' => 0, 'wild' => 0];
        $resourceTracker = [];
        $boardAssets = [];
        foreach ([2369493, 2369492] as $pid) {
            $resourceTracker[$pid] = [
                'skills' => $skills,
                'permanent_skills' => $skills,
                'techniques' => $techniques,
                'asset_board' => ['skills' => $skills, 'techniques' => $techniques],
                'symbol_tokens' => $skills + $techniques,
                'water' => 0,
                'psych' => 0,
            ];
            foreach (['gear', 'face', 'crack', 'slab'] as $type) {
                $boardAssets[$pid][$type] = [
                    'count' => 0, '1' => [], '2' => [], '3' => [], '4' => [],
                    'flipped' => ['1' => null, '2' => null, '3' => null, '4' => null],
                    'tucked' => [], 'permanent' => 0,
                ];
            }
        }
        $boardAssets[2369493]['gear']['1'] = [37 => '22'];
        $boardAssets[2369493]['gear']['tucked'] = [12 => '5'];
        $boardAssets[2369493]['gear']['count'] = 1;

        $gapMid = [10, 20, 30];
        unset($gapMid[1]);
        $gapFirst = [10, 20, 30];
        unset($gapFirst[0]);
        $gapLast = [10, 20, 30];
        unset($gapLast[2]);
        $playersMet = [2369493, 2369492];
        unset($playersMet[0]);
        // objective ids inserted unsorted and of different lengths, as chosen at setup
        $sharedObjectives = [
            12 => ['pitches' => ['1', '2'], 'score' => 4, 'players_met' => $playersMet],
            3 => ['pitches' => ['3'], 'score' => 5, 'players_met' => [], 'player_counts' => [2369493 => 0, 2369492 => 0]],
            10 => ['pitches' => ['5', '6'], 'score' => 4, 'players_met' => [2369493]],
        ];

        return [
            ['label' => 'int_0', 'value' => 0],
            ['label' => 'int_11', 'value' => 11],
            ['label' => 'int_1', 'value' => 1],
            ['label' => 'str_0', 'value' => '0'],
            ['label' => 'str_empty', 'value' => ''],
            ['label' => 'str_11', 'value' => '11'],
            ['label' => 'false', 'value' => false],
            ['label' => 'true', 'value' => true],
            ['label' => 'null', 'value' => null],
            ['label' => 'float_2_0', 'value' => 2.0],
            ['label' => 'float_0_0', 'value' => 0.0],
            ['label' => 'float_0_5', 'value' => 0.5],
            ['label' => 'list_3_1_2', 'value' => [3, 1, 2]],
            ['label' => 'empty_array', 'value' => []],
            ['label' => 'empty_stdClass', 'value' => new \stdClass()],
            ['label' => 'list_gap_mid', 'value' => $gapMid],
            ['label' => 'list_gap_first', 'value' => $gapFirst],
            ['label' => 'list_gap_last', 'value' => $gapLast],
            ['label' => 'pid_keys_desc', 'value' => [2369493 => 'b', 2369492 => 'a']],
            ['label' => 'str_keys_unsorted', 'value' => ['zeta' => 1, 'b' => 2, 'aa' => 3]],
            ['label' => 'num_keys_unsorted', 'value' => [10 => 'a', 9 => 'b', 1 => 'c']],
            ['label' => 'nested_resource_tracker', 'value' => $resourceTracker],
            ['label' => 'nested_board_assets', 'value' => $boardAssets],
            ['label' => 'nested_shared_objectives', 'value' => $sharedObjectives],
            ['label' => 'hand_slot_keys', 'value' => [2369493 => [1 => 41, 2 => 52], 2369492 => []]],
            ['label' => 'rope_order_keys_from_1', 'value' => [1 => [], 2 => [2369493], 3 => []]],
            ['label' => 'bailed_pitch', 'value' => [2369493 => null, 2369492 => '0']],
            ['label' => 'risked_requirements', 'value' => [['gear' => 1, 'face' => 0, 'crack' => 0, 'slab' => 0, 'any_skill' => 0, 'water' => 0, 'psych' => 0], [12, 15], [], [], '9', '14', [''], 0]],
            ['label' => 'permanent_floats', 'value' => [2369493 => ['gear' => floor(7 / 3), 'face' => floor(1 / 2)], 2369492 => []]],
            ['label' => 'str_non_ascii', 'value' => 'é'],
            ['label' => 'str_slash', 'value' => 'a/b'],
            ['label' => 'str_apostrophe', 'value' => "it's"],
            ['label' => 'str_dquote_backslash_newline', 'value' => "say \"hi\" \\ end\nnext"],
            ['label' => 'missing_key', 'noset' => true],
            ['label' => 'overwrite_int_then_list', 'pre' => 11, 'value' => [3, 1, 2]],
            ['label' => 'overwrite_list_then_null', 'pre' => [3, 1, 2], 'value' => null],
            ['label' => 'overwrite_int_then_0', 'pre' => 11, 'value' => 0],
        ];
    }

    // The type, then the var_export text on one line (nested types and key order show in it).
    // With $inText, "same=yes" when this text is identical to the written value's.
    function debugShapeText(mixed $value, ?string $inText = null): string {
        $type = gettype($value);
        if (is_object($value)) { $type .= '(' . get_class($value) . ')'; }
        $text = 'type=' . $type . ' value=' . preg_replace('/\s*\n\s*/', ' ', var_export($value, true));
        return $inText === null ? $text : $text . ' same=' . ($text === $inText ? 'yes' : 'no');
    }

    function debugShapeLog(string $line): void {
        $this->bga->notify->all('log_only', '${line}', ['line' => $line]);
    }

    // Both key sets (the wrapper's and the framework's) now live in bga_globals, so both go through bga->globals.
    function debugShapeDelete(array $wrapperKeys, array $frameworkKeys): void {
        foreach (array_merge($wrapperKeys, $frameworkKeys) as $key) {
            try {
                $this->bga->globals->delete($key);
            } catch (\Throwable $e) {
                $this->debugShapeLog("GS delete of $key failed: " . get_class($e) . ': ' . $e->getMessage());
            }
        }
    }

    // Helpers for the debug functions. No debug_ prefix, so they stay out of Studio's debug menu.

    // $repeats keeps a repeated id: Asset type_args have several copies
    function parseDebugIds(string $ids, int $min, int $max, string $what, bool $repeats = false): array {
        $parsed = [];
        foreach (explode(',', $ids) as $part) {
            $part = trim($part);
            if (!preg_match('/^\d+$/', $part)) {
                throw new \Bga\GameFramework\VisibleSystemException("Invalid $what id '$part' in '$ids'");
            }
            $this->checkDebugId((int)$part, $min, $max, $what);
            if (!$repeats && in_array((int)$part, $parsed, true)) {
                throw new \Bga\GameFramework\VisibleSystemException("Duplicate $what id $part in '$ids'");
            }
            $parsed[] = (int)$part;
        }
        return $parsed;
    }

    function checkDebugId(int $id, int $min, int $max, string $what): void {
        if ($id < $min || $id > $max) {
            throw new \Bga\GameFramework\VisibleSystemException("Invalid $what id $id: expected $min to $max");
        }
    }

    function checkDebugPlayer(int $playerId): void {
        $players = $this->loadPlayersBasicInfos();
        if (!isset($players[$playerId])) {
            $table_players = [];
            foreach ($players as $player_id => $player) { $table_players[] = "$player_id ({$player['player_name']})"; }
            throw new \Bga\GameFramework\VisibleSystemException("Player $playerId is not at this table. Players: " . implode(', ', $table_players));
        }
        if ($this->isPlayerZombie($playerId)) {
            throw new \Bga\GameFramework\VisibleSystemException("Player $playerId is a zombie");
        }
    }

    // character mats and shared objective tokens both pair 1-2, 3-4, 5-6, ...
    function otherSideOf(int $id): int {
        return $id % 2 === 1 ? $id + 1 : $id - 1;
    }

    function logDebugWarning(string $message): void {
        $this->bga->notify->all('log_only', 'Debug warning: ' . $message, []);
    }

    // One Asset card per listed type_arg, in the listed order. A repeated type_arg takes that many copies.
    // Copies come from $deckLocations first, then the discard pile, bottom-most first. Too few copies is refused.
    function findDebugAssets(array $typeArgs, array $deckLocations): array {
        $players = $this->loadPlayersBasicInfos();
        $available = [];
        foreach (array_unique($typeArgs) as $type_arg) {
            $copies = $this->cards_and_tokens->getCardsOfType('asset', $type_arg);
            $available[$type_arg] = [];
            $elsewhere = [];
            foreach ($copies as $card) {
                if (in_array($card['location'], $deckLocations, true) || $card['location'] === 'discard') { $available[$type_arg][] = $card; }
                else { $elsewhere[] = isset($players[$card['location']]) ? "hand of player {$card['location']}" : $card['location']; }
            }
            usort($available[$type_arg], function ($a, $b) {
                return [$a['location'] === 'discard', (int)$a['location_arg']] <=> [$b['location'] === 'discard', (int)$b['location_arg']];
            });
            $listed = count(array_keys($typeArgs, $type_arg, true));
            if ($listed > count($available[$type_arg])) {
                throw new \Bga\GameFramework\VisibleSystemException("Asset card $type_arg: $listed listed, but only " . count($available[$type_arg]) . ' of its ' . count($copies)
                    . ' copies are in the deck or the discard pile' . ($elsewhere ? ' (elsewhere: ' . implode(', ', $elsewhere) . ')' : ''));
            }
        }
        $cards = [];
        foreach ($typeArgs as $type_arg) { $cards[] = array_shift($available[$type_arg]); }
        return $cards;
    }

    // The risk die for riskIt, confirmClimbingCardChoice and confirmLuckyChalkbag.
    // On Studio only, a face set by debug_forceDie replaces one roll and is cleared.
    function rollRiskDie(string $site): int {
        if ($this->getBgaEnvironment() === 'studio') {
            $face = $this->getGlobalVariable('forced_die_face');
            if ($face) {
                $this->setGlobalVariable('forced_die_face', null);
                $this->bga->notify->all('log_only', "Debug: the risk die is forced to $face ($site)", []);
                return (int)$face;
            }
        }
        return bga_rand(1, 3);
    }
}