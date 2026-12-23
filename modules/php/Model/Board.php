<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\Model;

use Bga\Games\FirstAscent\Game;

// The Board model (P5.5; MIGRATION_PLAN.md §3.1, Model\Board): the Pitches' places and neighbours, the climbers' routes and
// ropes, and the Headwall's reveal. A hex is a Pitch's place on the board (1 to 32 on the desert board, 1 to 43 on the
// forest board; '0' is the ground); a pitch id is the tile that lies there.
class Board
{
    // the first hexes of the third row, of the Headwall (the fourth, fifth and sixth rows) and of the fifth row
    private const THIRD_ROW = ['desert' => 16, 'forest' => 20];
    private const HEADWALL = ['desert' => 22, 'forest' => 28];
    private const FIFTH_ROW = ['desert' => 27, 'forest' => 35];
    private const SUMMITS = ['desert' => [31, 32], 'forest' => [41, 42, 43]];

    public function __construct(private Game $game)
    {
    }

    // each hex's [bottom, left] in % of the board, in hex order
    function tileCoords($player_count) {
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

    // hex => pitch id, the face-down Headwall included: never send it to a client before the reveal
    function pitchOrder() {
        return $this->game->getCollectionFromDb('SELECT pitch_location location, pitch_id id FROM board ORDER BY pitch_location', true);
    }

    // hex => pitch id, the Headwall's Pitches only: for the reveal
    private function headwall(): array
    {
        $first = self::HEADWALL[$this->game->getGlobalVariable('board')];
        return array_filter($this->pitchOrder(), fn($hex) => $hex >= $first, ARRAY_FILTER_USE_KEY);
    }

    // hex => the tile the page shows there: its place, its CSS number (the pitch id, or 44 to 48 for a face-down tile, by its
    // value) and its background position. view.php prints it.
    public function tiles(): array
    {
        $first_face_down = $this->game->getGlobalVariable('headwall_revealed') ? PHP_INT_MAX : self::HEADWALL[$this->game->getGlobalVariable('board')];
        $pitch_order = $this->pitchOrder();
        $tiles = [];
        foreach ($this->tileCoords($this->game->getPlayersNumber()) as $i => [$bottom, $left]) {
            $hex = $i + 1;
            $pitch = $this->game->pitches[$pitch_order[$hex]];
            $face_down = $hex >= $first_face_down;
            $tiles[$hex] = [
                'bottom' => $bottom,
                'left' => $left,
                'css' => $face_down ? 43 + $pitch['value'] : $pitch_order[$hex],
                'x' => $face_down ? ($pitch['value'] + 5) * 100 : $pitch['x_y'][0],
                'y' => $face_down ? 300 : $pitch['x_y'][1],
            ];
        }
        return $tiles;
    }

    // the hexes next to a hex, The Ledge included; next to 0, the first row
    function neighbours($current_pitch, $board) {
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

    // The hexes the player can climb from where the climber stands: the neighbours, without those the player has climbed, and
    // without those another climber is on, unless it is a summit (RULES_CHECK.md, R-33). None left: the player bails.
    public function climbablePitches($player_id): array
    {
        $board = $this->game->getGlobalVariable('board');
        $climbed = array_column($this->climbs($player_id), 1);
        $occupied = array_map(fn($id) => $this->position($id), array_keys($this->game->getGlobalVariable('pitch_sets', true)));
        return array_values(array_filter(
            $this->neighbours($this->position($player_id), $board),
            fn($hex) => !in_array((string)$hex, $climbed, true)
                && (in_array($hex, self::SUMMITS[$board], true) || !in_array((string)$hex, $occupied, true)),
        ));
    }

    // The player climbs a hex: the route, the hex's rope order, a Ledge move, the ropes already there, the bailed Pitch cleared.
    // The caller has checked the climb and pays for it. $player_id is a string, as the rope order keeps it.
    function climb($player_id, $selected_hex) {

        // before the new rope is written
        $overlap = $this->ropesInPlace($this->position($player_id), $selected_hex);

        // new pitch and rope
        $pitch_tracker = $this->game->getGlobalVariable('pitch_tracker', true);
        $player_tracker = $pitch_tracker[$player_id];
        array_push($player_tracker, $selected_hex);
        $pitch_tracker[$player_id] = $player_tracker;
        $this->game->setGlobalVariable('pitch_tracker', $pitch_tracker);

        $pitch_sets = $this->game->getGlobalVariable('pitch_sets', true);
        $player_sets = $pitch_sets[$player_id];
        $previous_hex = end($player_sets)[1] ?? '0';
        $pitch_sets[$player_id][] = [$previous_hex, $selected_hex];
        $this->game->setGlobalVariable('pitch_sets', $pitch_sets);

        $pitches_rope_order = $this->game->getGlobalVariable('pitches_rope_order', true);
        array_push($pitches_rope_order[$selected_hex], $player_id);
        $this->game->setGlobalVariable('pitches_rope_order', $pitches_rope_order);

        $board = $this->game->getGlobalVariable('board');
        $ledge = $this->game->getGlobalVariable('ledge', true);
        $cutoff_arr = $board === 'desert' ? ['21', '22'] : ['27', '28'];
        $current_arr = [$previous_hex, $selected_hex];
        sort($current_arr);
        $ledge_teleports = false;

        if (in_array($previous_hex, $ledge) 
            && in_array($selected_hex, $ledge) 
            && ( abs($selected_hex - $previous_hex) > 1 || $current_arr === $cutoff_arr) ) {

                $ledge_teleports = $this->game->getGlobalVariable('ledge_teleports', true);
                $ledge_teleports[$player_id][] = $selected_hex;
                $this->game->setGlobalVariable('ledge_teleports', $ledge_teleports);
        }

        if ($overlap) {
            $rope_overlaps = $this->game->getGlobalVariable('rope_overlaps', true);
            $rope_overlaps[$player_id][$selected_hex] = $overlap;
            $this->game->setGlobalVariable('rope_overlaps', $rope_overlaps);
        }

        // unset bailed pitch
        $bailed_pitch = $this->game->getGlobalVariable('bailed_pitch', true);
        $bailed_pitch[$player_id] = null;
        $this->game->setGlobalVariable('bailed_pitch', $bailed_pitch);
    }

    // The player bails: back to the previous Pitch, or off the board. The caller takes the Water and the Psych.
    function bail($player_id) {

        $from = $this->position($player_id);
        $to = $this->previousPitch($player_id);

        $bailed_pitch = $this->game->getGlobalVariable('bailed_pitch', true);
        $bailed_pitch[$player_id] = $to;
        $this->game->setGlobalVariable('bailed_pitch', $bailed_pitch);

        $pitch_sets = $this->game->getGlobalVariable('pitch_sets', true);
        $pitch_sets[$player_id][] = [$from, $to];
        $this->game->setGlobalVariable('pitch_sets', $pitch_sets);
    }

    // The hex a bail goes back to, '0' off the board: the one before the climber's on its route. A move to a hex already on
    // the route is a bail, and cuts the route back to that hex (RULES_CHECK.md, R-34).
    public function previousPitch($player_id): string
    {
        $route = ['0'];
        foreach ($this->moves($player_id) as [, $to]) {
            $place = array_search($to, $route, true);
            $route = $place === false ? [...$route, $to] : array_slice($route, 0, $place + 1);
        }
        return $route[count($route) - 2] ?? '0';
    }

    // the hex the player's climber stands on: '0' off the board
    public function position($player_id): string
    {
        $moves = $this->moves($player_id);
        return $moves ? end($moves)[1] : '0';
    }

    // The player's ropes in climbing order, one record per climb, all the client needs to draw them: from and to (hexes; '0' is
    // the ground), ledge (where a Ledge move arrives: 'lower' is the third row, 'upper' the fourth; null for any other
    // climb), rotation, mini (the short rope), overlap (how many ropes lay in the same place before it) and order (the
    // player's place, from 1, among the climbers of that Pitch).
    public function ropes($player_id): array
    {
        $overlaps = $this->game->getGlobalVariable('rope_overlaps', true)[$player_id];
        $rope_order = $this->game->getGlobalVariable('pitches_rope_order', true);
        $ropes = [];
        foreach ($this->climbs($player_id) as [$from, $to]) {
            $ledge = $this->ledge($from, $to);
            $ropes[] = [
                'from' => $from,
                'to' => $to,
                'ledge' => $ledge,
                'rotation' => $this->rotation($from, $to),
                'mini' => $from === '0' || $ledge !== null,
                'overlap' => $overlaps[$to] ?? 0,
                'order' => array_search($player_id, $rope_order[$to]) + 1,
            ];
        }
        return $ropes;
    }

    // what a climb or a bail changes on the board, as the notifications send it
    public function climber($player_id): array
    {
        return [
            'pitch_tracker' => $this->game->getGlobalVariable('pitch_tracker', true)[$player_id],
            'ropes' => $this->ropes($player_id),
            'position' => $this->position($player_id),
        ];
    }

    // the player's moves in order, [from, to], the bails included
    private function moves($player_id): array
    {
        return $this->game->getGlobalVariable('pitch_sets', true)[$player_id];
    }

    // The moves that are climbs. A climb never returns to a Pitch, so a move to the ground or to a hex climbed before is a bail.
    private function climbs($player_id): array
    {
        $climbs = [];
        foreach ($this->moves($player_id) as [$from, $to]) {
            if ($to !== '0' && !in_array($to, array_column($climbs, 1), true)) { $climbs[] = [$from, $to]; }
        }
        return $climbs;
    }

    // how many ropes, any player's, lie where a rope of this climb goes
    private function ropesInPlace(string $from, string $to): int
    {
        $place = $this->ropePlace($from, $to);
        $count = 0;
        foreach (array_keys($this->game->getGlobalVariable('pitch_sets', true)) as $player_id) {
            foreach ($this->climbs($player_id) as [$rope_from, $rope_to]) {
                if ($this->ropePlace($rope_from, $rope_to) === $place) { $count++; }
            }
        }
        return $count;
    }

    // where a climb's rope lies: a Ledge move's and a first Rope's by the hex it arrives at, any other's between the two
    // hexes, whichever way it was climbed
    private function ropePlace(string $from, string $to): string
    {
        if ($this->ledge($from, $to) !== null) { return "ledge $to"; }
        if ($from === '0') { return "ground $to"; }
        return min((int)$from, (int)$to) . '-' . max((int)$from, (int)$to);
    }

    // 'lower' or 'upper' (the row it arrives in) for a move along The Ledge: between two Pitches of the third and fourth rows
    // that aren't next to each other in the same row. Null for any other move.
    private function ledge(string $from, string $to): ?string
    {
        $board = $this->game->getGlobalVariable('board');
        foreach ([$from, $to] as $hex) {
            if ($hex < self::THIRD_ROW[$board] || $hex >= self::FIFTH_ROW[$board]) { return null; }
        }
        $upper = $to >= self::HEADWALL[$board];
        if (($from >= self::HEADWALL[$board]) === $upper && abs((int)$to - (int)$from) === 1) { return null; }
        return $upper ? 'upper' : 'lower';
    }

    // The rope's CSS rotation: the direction of the move, from the tiles' places. A Ledge move and a first Rope have a fixed
    // one: 30 into the fourth row, 210 into the third and from the ground.
    private function rotation(string $from, string $to): string
    {
        if ($from === '0') { return '210'; }
        $ledge = $this->ledge($from, $to);
        if ($ledge !== null) { return $ledge === 'upper' ? '30' : '210'; }
        $coords = $this->tileCoords($this->game->getPlayersNumber());
        [$from_bottom, $from_left] = $coords[(int)$from - 1];
        [$to_bottom, $to_left] = $coords[(int)$to - 1];
        $right = $to_left > $from_left;
        // the rows are about 10% apart, the tiles of one row less than 0.1%
        if (abs($to_bottom - $from_bottom) < 1) { return $right ? '270' : '90'; }
        return $to_bottom > $from_bottom ? ($right ? '210' : '150') : ($right ? '330' : '30');
    }

    // the pitch id of the Pitch the player is on: '0' before the first climb, null after a bail off the board
    function currentPitch($player_id) {

        $pitch_sets = $this->game->getGlobalVariable('pitch_sets', true);
        $player_sets = $pitch_sets[$player_id];
        if (empty($player_sets)) { return '0'; }
        $current_hex = end($player_sets)[1];
        $pitch_identifier = $this->game->getGlobalVariable('pitch_identifier', true);
        $current_pitch = $current_hex !== '0' ? $pitch_identifier[$current_hex] : null;

        return $current_pitch;
    }

    // reveals the Headwall once a climber has reached the third row (stNextClimb, at the end of the Climb Phase)
    function revealHeadwall() {

        $pitch_tracker = $this->game->getGlobalVariable('pitch_tracker', true);
        $third_row_min = $this->game->getGlobalVariable('board') == 'desert' ? 16 : 20;
        $player_count = $this->game->getPlayersNumber();
        $tile_coords = $this->tileCoords($player_count);

        foreach($pitch_tracker as $player_id => $pitches) {

            $third_row = array_filter($pitches, function($pitch) use($third_row_min) { return $pitch >= $third_row_min; });
            if ($third_row) {

                $board = $this->game->getCollectionFromDb("SELECT pitch_location location, pitch_id id FROM board", true);
                $this->game->bga->notify->all('revealHeadwall', clienttranslate('The Headwall is revealed'), array(
                    'board' => $board,
                    'tile_coords' => $tile_coords,
                    'headwall' => $this->headwall(),
                ));
                $this->game->setGlobalVariable('headwall_revealed', true);
                break;
            }
        }
    }
}
