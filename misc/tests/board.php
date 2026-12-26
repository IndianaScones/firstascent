<?php
/*
 * Board harness (P5.5; MIGRATION_PLAN.md P5.5).
 *
 * Drives Model\Board (the neighbours, the climbs and the bails, the rope record, the climbable Pitches, the previous Pitch,
 * the tiles, the Headwall's reveal), its callers (Rules\Climbing's climbOrRestArgs, bail and takeRisk's risk_pitches line, and
 * Game's stNextClimb, copied at run time) and debug_setRoute, through stubs on portaledge.php's pattern: the
 * fake Game has only methods that the real Game has, the UtilTrait and Model\Board are the real ones, and the globals go
 * through JSON as bga->globals' do. Any PHP warning or notice fails the case.
 *
 * The expected neighbours, rotations and Ledge moves come from the boards' rows (GRID below), not from Model\Board's tables.
 *
 * Usage (CLI only, from the repo root):
 *   php misc/tests/board.php [--board=path/to/Board.php] [--game=path/to/Game.php] [--util=path/to/UtilTrait.php]
 * The options run another file (a mutant) against the same cases.
 * Exit code 0 when every case passes, 1 otherwise.
 */

namespace Bga\GameFramework {
    abstract class Table {}
    class SystemException extends \Exception {}
    class VisibleSystemException extends \Exception {}
}
namespace Bga\GameFramework\Actions {
    #[\Attribute] class Debug { public function __construct(mixed ...$args) {} }
}
namespace Bga\GameFramework\Actions\Types {
    #[\Attribute] class IntParam { public function __construct(mixed ...$args) {} }
    #[\Attribute] class IntArrayParam { public function __construct(mixed ...$args) {} }
    #[\Attribute] class StringParam { public function __construct(mixed ...$args) {} }
}

namespace Bga\Games\FirstAscent\Harness {
    class FakeGlobals {
        public array $values = [];
        public function __construct(private \Closure $write) {}
        public function get(string $name): mixed { return $this->values[$name] ?? null; }
        public function set(string $name, mixed $value): void { ($this->write)('globals.set', [$name]); $this->values[$name] = json_decode(json_encode($value), true); }
    }
    class FakeNotify {
        public function __construct(private \Closure $write) {}
        public function all(string $notifName, mixed $message = '', array $args = []): void { ($this->write)('notify.all', [$notifName, $message, $args]); }
        public function player(int $playerIdOrNo, string $notifName, mixed $message = '', array $args = []): void { ($this->write)('notify.player', [$playerIdOrNo, $notifName, $message, $args]); }
    }
    class FakeBga { public function __construct(public FakeGlobals $globals, public FakeNotify $notify) {} }
    class FakeGamestate {
        public string $name = 'climbOrRest';
        public function __construct(private \Closure $write) {}
        public function nextState(string $transition = ''): void { ($this->write)('gamestate.nextState', [$transition]); }
        public function changeActivePlayer(int|string $player_id): void {}
        public function getCurrentMainState(): object { return (object)['name' => $this->name]; }
    }
    class FakeDeck { public function insertCardOnExtremePosition(int $card_id, string $location, bool $bOnTop): void {} }
}

namespace {
    if (PHP_SAPI !== 'cli') { exit; }
    function clienttranslate(string $s): string { return $s; }
    set_error_handler(function (int $no, string $str, string $file, int $line) { throw new ErrorException("$str ($file:$line)", 0, $no, $file, $line); });

    $opts = getopt('', ['board:', 'game:', 'util:']);
    $boardPath = $opts['board'] ?? 'modules/php/Model/Board.php';
    $gamePath = $opts['game'] ?? 'modules/php/Game.php';
    $utilPath = $opts['util'] ?? 'modules/php/UtilTrait.php';
    foreach ([$boardPath, $gamePath, $utilPath, '_ide_helper.php', 'material.inc.php'] as $f) {
        if (!is_file($f)) { fwrite(STDERR, "missing $f (run from the repo root)\n"); exit(2); }
    }

    // the method names of a source file, or of one of its classes (tokenizer, comments ignored)
    function methodNames(string $src, ?string $onlyClass = null): array {
        $toks = token_get_all($src); $n = count($toks); $out = []; $depth = 0; $classDepth = null; $in = $onlyClass === null;
        for ($i = 0; $i < $n; $i++) {
            $t = $toks[$i];
            if ($onlyClass !== null && is_array($t) && $t[0] === T_CLASS && $classDepth === null) {
                $j = $i + 1; while (is_array($toks[$j]) && $toks[$j][0] === T_WHITESPACE) $j++;
                if (is_array($toks[$j]) && $toks[$j][1] === $onlyClass) { $in = true; $classDepth = $depth; }
            }
            if ($t === '{' || (is_array($t) && in_array($t[0], [T_CURLY_OPEN, T_DOLLAR_OPEN_CURLY_BRACES], true))) $depth++;
            elseif ($t === '}') { $depth--; if ($classDepth !== null && $depth === $classDepth) { $in = false; $classDepth = -1; } }
            if ($in && is_array($t) && $t[0] === T_FUNCTION) {
                $j = $i + 1; while (is_array($toks[$j]) && $toks[$j][0] === T_WHITESPACE || $toks[$j] === '&') $j++;
                if (is_array($toks[$j]) && $toks[$j][0] === T_STRING) $out[strtolower($toks[$j][1])] = true;
            }
        }
        return $out;
    }
    // one method's text (from its modifiers' line to its closing brace), by the tokenizer
    function methodText(string $src, string $name): string {
        $toks = token_get_all($src); $n = count($toks);
        for ($i = 0; $i < $n; $i++) {
            if (!is_array($toks[$i]) || $toks[$i][0] !== T_FUNCTION) continue;
            $j = $i + 1; while (is_array($toks[$j]) && $toks[$j][0] === T_WHITESPACE) $j++;
            if (!is_array($toks[$j]) || $toks[$j][1] !== $name) continue;
            $k = $i; while ($k > 0 && !(is_array($toks[$k - 1]) && $toks[$k - 1][0] === T_WHITESPACE && str_contains($toks[$k - 1][1], "\n"))) $k--;
            $out = ''; $depth = 0; $seen = false;
            for ($m = $k; $m < $n; $m++) {
                $t = $toks[$m]; $out .= is_array($t) ? $t[1] : $t;
                if ($t === '{' || (is_array($t) && in_array($t[0], [T_CURLY_OPEN, T_DOLLAR_OPEN_CURLY_BRACES], true))) { $depth++; $seen = true; }
                elseif ($t === '}') { $depth--; if ($seen && $depth === 0) return $out . "\n"; }
            }
        }
        throw new LogicException("method $name not found");
    }
    $gameSrc = str_replace("\r\n", "\n", file_get_contents($gamePath));
    $REAL = methodNames($gameSrc) + methodNames(file_get_contents($utilPath)) + methodNames(file_get_contents('_ide_helper.php'), 'Table');

    require $utilPath;

    // the fake Game: each stub method exists only if the real Game has a method of that name
    $stubs = [
        'getCollectionFromDB' => <<<'PHP'
    public function getCollectionFromDB(string $sql, bool $bSingleValue = false): array {
        if (!preg_match('/^SELECT pitch_location location, pitch_id id FROM board( ORDER BY pitch_location)?$/', $sql) || !$bSingleValue) throw new \LogicException("unexpected SQL: $sql");
        return $this->tiles;
    }
PHP,
        'getUniqueValueFromDB' => "    public function getUniqueValueFromDB(string \$sql): mixed { return null; }",
        'getActivePlayerId' => "    public function getActivePlayerId(): string { return \$this->activePlayer; }",
        'activeNextPlayer' => "    public function activeNextPlayer(): int|string { return \$this->activePlayer; }",
        'getPlayerBefore' => "    public function getPlayerBefore(\$player_id): int { return (int)\$player_id; }",
        'getPlayersNumber' => "    public function getPlayersNumber(): int { return count(\$this->ids); }",
        'loadPlayersBasicInfos' => "    public function loadPlayersBasicInfos(): array { return array_combine(\$this->ids, array_map(fn(\$id) => ['player_name' => \"name\$id\"], \$this->ids)); }",
        'isPlayerZombie' => "    public function isPlayerZombie(\$player_id): bool { return false; }",
        'giveExtraTime' => "    public function giveExtraTime(int \$playerId, ?int \$specificTime = null): void {}",
        'getPlayerNameById' => "    public function getPlayerNameById(int \$player_id): string { return \"name\$player_id\"; }",
        'getBgaEnvironment' => "    public static function getBgaEnvironment(): string { return self::\$environment; }",
        'updateResourceTracker' => "    public function updateResourceTracker(...\$args) { \$this->write('updateResourceTracker', \$args); }",
    ];
    $code = "namespace Bga\\Games\\FirstAscent;\nclass Game extends \\Bga\\GameFramework\\Table {\n    use UtilTrait;\n" . <<<'PHP'
    public $cards_and_tokens; public $bga; public $gamestate; public $pitches; public $summit_beta_tokens; public $shared_objectives;
    public $asset_cards; public $climbing_cards; public $personal_objectives; public $characters;
    public Model\Board $boardModel;
    public Rules\ClimbCost $climbCost; public object $climbingCardRules; // stNextClimb's Climbing Cards: climbing_cards.php
    public static string $environment = 'studio';
    public string $activePlayer = ''; public array $ids = []; public array $tiles = []; public array $writes = [];
    private static ?array $material = null; // loaded once: the cases build hundreds of games
    public function __construct() {
        if (self::$material === null) {
            require 'material.inc.php';
            self::$material = [$this->pitches, $this->shared_objectives];
        }
        [$this->pitches, $this->shared_objectives] = self::$material;
        $w = fn(string $what, array $args) => $this->write($what, $args);
        $this->bga = new Harness\FakeBga(new Harness\FakeGlobals($w), new Harness\FakeNotify($w));
        $this->gamestate = new Harness\FakeGamestate($w);
        $this->cards_and_tokens = new Harness\FakeDeck();
        $this->boardModel = new Model\Board($this);
        $this->climbCost = new Rules\ClimbCost($this);
        $this->climbingCardRules = new class { public function discardInPlay(): void {} };
    }
    public function write(string $what, array $args): void { $this->writes[] = [$what, $args]; }

PHP;
    foreach ($stubs as $name => $body) { if (isset($REAL[strtolower($name)])) $code .= $body . "\n"; }
    $code .= methodText($gameSrc, 'stNextClimb');
    // Rules\Climbing's two methods and takeRisk's line, as methods of the fake Game
    $climbingSrc = str_replace(['$this->game->', "\r\n"], ['$this->', "\n"], file_get_contents('modules/php/Rules/Climbing.php'));
    foreach (['climbOrRestArgs', 'bail'] as $name) { $code .= methodText($climbingSrc, $name); }
    if (!preg_match('/^\s+(\$risk_pitches = \[.*\];)$/m', $climbingSrc, $rm)) { $rm = [1 => "\$risk_pitches = 'the line is not in Climbing.php';"]; }
    $code .= "    public function riskPitches(string \$player_id, string \$selected_hex): mixed { {$rm[1]} return \$risk_pitches; }\n}\n";
    require $boardPath;
    require 'modules/php/Rules/ClimbCost.php';
    eval($code);

    // ---------- the cases ----------
    const A = '100'; const B = '1001'; const C = '2003'; const D = '2004'; const E = '2005';
    $results = []; $fails = 0;
    function check(string $case, bool $ok, string $what): void { global $results, $fails; $results[$case][] = [$ok, $what]; if (!$ok) $fails++; }
    function run(string $case, callable $f): void {
        global $results; $results[$case] ??= [];
        try { $f($case); } catch (Throwable $t) { check($case, false, 'threw ' . get_class($t) . ': ' . $t->getMessage()); }
    }
    function j(mixed $v): string { return json_encode($v); }

    // The boards by their rows: hex => [row, x], x in half tiles from the left. Row 6 has gaps.
    const GRID = [
        'desert' => [[1, 8], [2, 7], [3, 6], [4, 5], [5, 4], [6, [0, 4]]],
        'forest' => [[1, 10], [2, 9], [3, 8], [4, 7], [5, 6], [6, [0, 4, 8]]],
    ];
    function grid(string $board): array {
        $out = []; $hex = 0;
        foreach (GRID[$board] as [$row, $places]) {
            foreach (is_array($places) ? $places : range(0, 2 * ($places - 1), 2) as $x) { $out[++$hex] = [$row, $row + $x]; }
        }
        return $out;
    }
    // what a move from a hex to another is: null, or [ledge, rotation]
    function expectedMove(array $grid, int $from, int $to): ?array {
        if ($from === 0) { return $grid[$to][0] === 1 ? [null, '210'] : null; }
        [$r0, $x0] = $grid[$from]; [$r1, $x1] = $grid[$to]; $dx = $x1 - $x0; $dr = $r1 - $r0;
        if ($from === $to) { return null; }
        if ($dr === 0 && abs($dx) === 2 && $r0 !== 6) { return [null, $dx > 0 ? '270' : '90']; }
        if (in_array($r0, [3, 4]) && in_array($r1, [3, 4])) { return $r1 === 4 ? ['upper', '30'] : ['lower', '210']; }
        if (abs($dr) !== 1 || abs($dx) !== 1) { return null; }
        return [null, $dr > 0 ? ($dx > 0 ? '210' : '150') : ($dx > 0 ? '330' : '30')];
    }

    // A game: $n players (2 or 3: the desert; 4 or 5: the forest), each with a character; the tile of hex h is pitch h
    function game(int $n = 2): \Bga\Games\FirstAscent\Game {
        $g = new \Bga\Games\FirstAscent\Game();
        $g->ids = array_map('intval', array_slice([A, B, C, D, E], 0, $n));
        $g->activePlayer = A;
        $board = $n <= 3 ? 'desert' : 'forest'; $hexes = $n <= 3 ? 32 : 43;
        foreach (range(1, $hexes) as $h) { $g->tiles[$h] = (string)$h; }
        $each = fn(mixed $v) => array_combine($g->ids, array_fill(0, $n, $v));
        foreach (['board' => $board, 'headwall_revealed' => false, 'pitch_tracker' => $each(['0']), 'pitch_sets' => $each([]), 'rope_overlaps' => $each([]),
            'bailed_pitch' => $each(null), 'pitches_rope_order' => array_fill(1, $hexes, []), 'player_names_and_colors' => $each(['character' => '1']),
            'pitch_asset_tokens' => [], 'water_psych_tracker' => $each(['water' => 3, 'psych' => 3]), 'round' => 3, 'phase' => 'Climb', 'finished_climbing' => [], 'starting_player' => A, 'next_climber' => null] as $k => $v) { $g->setGlobalVariable($k, $v); }
        $g->writes = [];
        return $g;
    }
    // puts a player's climber on a hex, as if its first Rope went there
    function stand($g, string $player, string $hex): void {
        foreach (['pitch_sets' => ['0', $hex], 'pitch_tracker' => $hex] as $k => $v) { $all = $g->getGlobalVariable($k, true); $all[$player][] = $v; $g->setGlobalVariable($k, $all); }
        $o = $g->getGlobalVariable('pitches_rope_order', true); $o[$hex][] = $player; $g->setGlobalVariable('pitches_rope_order', $o);
    }
    // a route: hexes to climb, 'bail' to bail
    function route($g, string $player, array $moves): void {
        foreach ($moves as $m) { if ($m === 'bail') $g->boardModel->bail($player); else $g->boardModel->climb($player, (string)$m); }
    }
    function lastRope($g, string $player): array { $r = $g->boardModel->ropes($player); return end($r); }
    function overlaps($g, string $player): array { return array_column($g->boardModel->ropes($player), 'overlap'); }
    function moves($g, string $player): array { return array_map(fn($r) => $r['from'] . '-' . $r['to'], $g->boardModel->ropes($player)); }
    function refused($g, callable $f): ?string {
        $g->writes = [];
        try { $f(); } catch (\Bga\GameFramework\VisibleSystemException | \Bga\GameFramework\SystemException $e) { return $g->writes === [] ? $e->getMessage() : null; }
        return null;
    }

    foreach ([['desert', 2, 226], ['forest', 4, 368]] as [$board, $n, $count]) {
        run("M1 neighbours: the $board", function ($c) use ($board, $n) {
            $g = game($n); $grid = grid($board); $bad = [];
            foreach (range(0, count($grid)) as $from) {
                $expected = array_values(array_filter(array_keys($grid), fn($to) => expectedMove($grid, $from, $to) !== null));
                $got = $g->boardModel->neighbours($from, $board); sort($got);
                if ($got !== $expected) { $bad[] = "$from: " . j($got); }
            }
            check($c, !$bad, 'differs from the rows: ' . implode(' | ', $bad));
        });
        run("M2 every move: the $board", function ($c) use ($board, $n, $count) {
            $g = game($n); $grid = grid($board); $seen = 0; $bad = [];
            foreach (range(0, count($grid)) as $from) {
                foreach ($g->boardModel->neighbours($from, $board) as $to) {
                    $g = game($n);
                    if ($from !== 0) { stand($g, A, (string)$from); }
                    $g->boardModel->climb(A, (string)$to);
                    [$ledge, $rotation] = expectedMove($grid, $from, $to); $seen++;
                    $expected = ['from' => (string)$from, 'to' => (string)$to, 'ledge' => $ledge, 'rotation' => $rotation, 'mini' => $from === 0 || $ledge !== null, 'overlap' => 0, 'order' => 1];
                    if (lastRope($g, A) !== $expected) { $bad[] = j(lastRope($g, A)); }
                }
            }
            check($c, $seen === $count, "$seen moves, expected $count");
            check($c, !$bad, count($bad) . ' wrong: ' . implode(' | ', array_slice($bad, 0, 4)));
        });
    }

    run('O1 overlaps: the same edge, both ways', function ($c) {
        $g = game(3); route($g, A, [3, 4]); route($g, B, [4, 3]); route($g, C, [2, 3, 4]);
        check($c, overlaps($g, A) === [0, 0], 'A: ' . j(overlaps($g, A)));
        check($c, overlaps($g, B) === [0, 1], 'B, the other way: ' . j(overlaps($g, B)));
        check($c, overlaps($g, C) === [0, 0, 2], 'C, the third: ' . j(overlaps($g, C)));
    });
    run('O2 overlaps: first Ropes on the same hex, and none with a rope that arrives there', function ($c) {
        $g = game(3); route($g, A, [3, 4]); route($g, B, [3]); route($g, C, [4]);
        check($c, overlaps($g, B) === [1], 'the second first Rope: ' . j(overlaps($g, B)));
        check($c, overlaps($g, C) === [0], "a first Rope where another player's rope arrives: " . j(overlaps($g, C)));
    });
    run('O3 overlaps: a Ledge arrival from two sides', function ($c) {
        $g = game(4); stand($g, A, '20'); stand($g, B, '27'); stand($g, C, '34');
        route($g, A, [30]); route($g, B, [30]); route($g, C, [30]);
        check($c, [lastRope($g, A)['overlap'], lastRope($g, B)['overlap'], lastRope($g, C)['overlap']] === [0, 1, 2], 'the three arrivals at 30: ' . j([lastRope($g, A), lastRope($g, B), lastRope($g, C)]));
        check($c, [lastRope($g, B)['order'], lastRope($g, C)['order']] === [2, 3], 'their order');
    });
    run('O4 overlaps: a Ledge move the other way', function ($c) {
        $g = game(2); stand($g, A, '16'); stand($g, B, '24');
        route($g, A, [24]); route($g, B, [16]);
        check($c, lastRope($g, A)['overlap'] === 0 && lastRope($g, B)['overlap'] === 0, j([lastRope($g, A), lastRope($g, B)]));
    });
    run("O5 overlaps: after another player's bail", function ($c) {
        $g = game(3); route($g, A, [3, 4, 'bail', 11]);
        route($g, B, [4, 11]); check($c, lastRope($g, B)['overlap'] === 0, 'A went 3-4, back, 3-11: no rope lies on 4-11: ' . lastRope($g, B)['overlap']);
        route($g, C, [3, 11]); check($c, lastRope($g, C)['overlap'] === 1, "3-11 holds A's rope: " . lastRope($g, C)['overlap']);
        $g = game(2); route($g, A, [3, 4, 'bail']); route($g, B, [3, 4]);
        check($c, lastRope($g, B)['overlap'] === 1, "the rope A left on 3-4 counts, the bail doesn't: " . lastRope($g, B)['overlap']);
    });
    run('O6 order: from 1, by arrival', function ($c) {
        $g = game(5); $orders = [];
        foreach ([C, A, E, B, D] as $p) { route($g, $p, [5]); $orders[] = lastRope($g, $p)['order']; }
        check($c, $orders === [1, 2, 3, 4, 5], j($orders));
        check($c, $g->boardModel->ropes(A)[0]['order'] === 2, 'read again later: the same');
    });

    run('B1 one bail', function ($c) {
        $g = game(); route($g, A, [3, 4]);
        check($c, $g->boardModel->position(A) === '4' && $g->boardModel->previousPitch(A) === '3', 'on 4, from 3');
        route($g, A, ['bail']);
        check($c, $g->boardModel->position(A) === '3' && $g->boardModel->previousPitch(A) === '0', 'on 3, from the ground: ' . $g->boardModel->position(A));
        check($c, moves($g, A) === ['0-3', '3-4'], 'its ropes stay: ' . j(moves($g, A)));
        check($c, $g->getGlobalVariable('bailed_pitch', true) === [100 => '3', 1001 => null], 'bailed_pitch: ' . j($g->getGlobalVariable('bailed_pitch', true)));
        check($c, $g->getGlobalVariable('pitch_tracker', true)[A] === ['0', '3', '4'], 'the climbed Pitches stay');
    });
    run('B2 two bails in a row', function ($c) {
        $g = game(); route($g, A, [3, 4, 11, 'bail', 'bail']);
        check($c, $g->boardModel->position(A) === '3', 'on 3: ' . $g->boardModel->position(A));
        check($c, moves($g, A) === ['0-3', '3-4', '4-11'], 'no extra rope: ' . j(moves($g, A)));
        $g = game(); route($g, A, [3, 4, 'bail', 'bail']);
        check($c, $g->boardModel->position(A) === '0' && moves($g, A) === ['0-3', '3-4'], 'off the board: ' . $g->boardModel->position(A) . ' ' . j(moves($g, A)));
    });
    run('B3 bail, climb, bail', function ($c) {
        $g = game(); route($g, A, [3, 4, 'bail', 10]);
        check($c, $g->boardModel->previousPitch(A) === '3', 'from 10 back to 3: ' . $g->boardModel->previousPitch(A));
        check($c, $g->getGlobalVariable('bailed_pitch', true)[A] === null, 'the climb clears bailed_pitch');
        route($g, A, ['bail']);
        check($c, $g->boardModel->position(A) === '3' && moves($g, A) === ['0-3', '3-4', '3-10'], $g->boardModel->position(A) . ' ' . j(moves($g, A)));
    });
    run('B4 off the board, and up again', function ($c) {
        $g = game(); route($g, A, [3, 'bail']);
        check($c, $g->boardModel->position(A) === '0', 'one Pitch climbed: a bail leaves the board');
        check($c, $g->getGlobalVariable('bailed_pitch', true)[A] === '0', "bailed_pitch is '0'");
        check($c, !in_array(3, $g->boardModel->climbablePitches(A), true) && count($g->boardModel->climbablePitches(A)) === 7, 'the first row without 3: ' . j($g->boardModel->climbablePitches(A)));
        route($g, A, [5]);
        check($c, lastRope($g, A) === ['from' => '0', 'to' => '5', 'ledge' => null, 'rotation' => '210', 'mini' => true, 'overlap' => 0, 'order' => 1], 'a first Rope again: ' . j(lastRope($g, A)));
        check($c, $g->boardModel->previousPitch(A) === '0', 'and from there off the board');
    });
    run("B5 the playtest's table B", function ($c) {
        $g = game(); route($g, A, [6, 14, 21, 15, 8]); route($g, B, [7]);
        check($c, $g->boardModel->climbablePitches(A) === [] && $g->boardModel->previousPitch(A) === '15', 'W on 8: a bail to 15');
        route($g, A, ['bail']); route($g, B, [8]);
        check($c, $g->boardModel->climbablePitches(A) === [7], 'W on 15, Z on 8: only 7: ' . j($g->boardModel->climbablePitches(A)));
        route($g, A, [7]); route($g, B, [15]);
        check($c, $g->boardModel->climbablePitches(A) === [] && $g->boardModel->previousPitch(A) === '15', 'W on 7: a bail to 15, not 8: ' . $g->boardModel->previousPitch(A));
        route($g, A, ['bail']);
        check($c, $g->boardModel->position(A) === '15' && $g->boardModel->position(B) === '15', 'both on 15');
        check($c, $g->boardModel->previousPitch(A) === '21', 'then to 21: ' . $g->boardModel->previousPitch(A));
        check($c, count($g->boardModel->ropes(A)) === 6, 'six ropes');
    });
    run('B6 the bail', function ($c) {
        $g = game(3); route($g, B, [10]); route($g, C, [16]); route($g, A, [1, 2, 9]); $g->writes = []; $g->bail((int)A); // no Pitch left (C3)
        $sent = array_values(array_filter($g->writes, fn($w) => $w[0] === 'notify.all'));
        check($c, count($sent) === 1 && $sent[0][1][0] === 'confirmBail', 'one notification');
        check($c, array_keys($sent[0][1][2]) === ['player_name', 'player_id', 'climber', 'player_water_psych'], 'its keys: ' . j(array_keys($sent[0][1][2])));
        check($c, $sent[0][1][2]['climber'] === ['pitch_tracker' => ['0', '1', '2', '9'], 'ropes' => $g->boardModel->ropes(A), 'position' => '2'], 'the climber after the bail: ' . j($sent[0][1][2]['climber']));
        check($c, $g->writes[0] === ['updateResourceTracker', [A, 'subtract', 1, 1]], '1 Water and 1 Psych');
    });

    run('C1 climbable: without the climbed and the occupied', function ($c) {
        $g = game(); route($g, A, [3, 4]);
        check($c, $g->boardModel->climbablePitches(A) === [5, 11, 12], 'from 4, 3 climbed: ' . j($g->boardModel->climbablePitches(A)));
        route($g, B, [5]);
        check($c, $g->boardModel->climbablePitches(A) === [11, 12], 'B on 5: ' . j($g->boardModel->climbablePitches(A)));
        route($g, B, [13]);
        check($c, $g->boardModel->climbablePitches(A) === [5, 11, 12], 'B has left 5: ' . j($g->boardModel->climbablePitches(A)));
        check($c, $g->boardModel->climbablePitches(B) === [6, 12, 14, 19, 20], "another player's climbed Pitches count for nothing: " . j($g->boardModel->climbablePitches(B)));
    });
    foreach ([['desert', 3, ['31' => ['27', '28'], '32' => ['29', '30']]], ['forest', 5, ['41' => ['35', '36'], '42' => ['37', '38'], '43' => ['39', '40']]]] as [$board, $n, $summits]) {
        run("C2 climbable: an occupied summit, the $board", function ($c) use ($n, $summits) {
            foreach ($summits as $summit => $below) {
                foreach ($below as $from) {
                    $g = game($n); $sets = [];
                    foreach ($g->ids as $id) { $sets[$id] = [['0', (string)$summit]]; }
                    $sets[A] = [['0', $from]]; $g->setGlobalVariable('pitch_sets', $sets);
                    check($c, in_array($summit, $g->boardModel->climbablePitches(A), true), "$summit from $from, with " . ($n - 1) . ' climbers on it: ' . j($g->boardModel->climbablePitches(A)));
                }
            }
        });
    }
    run('C3 climbable: a summit as the only choice, then nothing left', function ($c) {
        $g = game(3); $g->setGlobalVariable('pitch_sets', [A => [['0', '24'], ['24', '28'], ['28', '27'], ['27', '22'], ['22', '23'], ['23', '28']], B => [['0', '31']], C => [['0', '29']]]);
        // the climber stands on 28 with 23, 24 and 27 climbed (a bail put it back there), C on 29, B on the summit
        check($c, $g->boardModel->climbablePitches(A) === [31], 'only the summit, occupied: ' . j($g->boardModel->climbablePitches(A)));
        $g = game(3); route($g, A, [1, 2, 9]); route($g, B, [10]); route($g, C, [16]);
        check($c, $g->boardModel->climbablePitches(A) === [], 'nothing left: an empty list: ' . j($g->boardModel->climbablePitches(A)));
        check($c, array_is_list($g->boardModel->climbablePitches(A)) && j($g->boardModel->climbablePitches(B)) === j(array_values($g->boardModel->climbablePitches(B))), 'a list');
    });
    run('C4 climbable after a bail: climbOrRestArgs and takeRisk', function ($c) {
        $g = game(); route($g, A, [3, 4, 'bail']);
        check($c, $g->boardModel->climbablePitches(A) === [2, 10, 11], 'from 3, without 4: ' . j($g->boardModel->climbablePitches(A)));
        $args = $g->climbOrRestArgs();
        check($c, array_diff_key($args, ['costs' => 0]) === ['available_pitches' => [2, 10, 11], 'bail_pitch' => '0', 'phase' => 'Climb', 'round' => 3] && array_keys($args['costs']) === [2, 10, 11], 'climbOrRestArgs, a cost per hex: ' . j($args));
        check($c, $g->riskPitches(A, '10') === ['10', 2, 11], 'risk_pitches, the selected Pitch first: ' . j($g->riskPitches(A, '10')));
        route($g, A, [11]);
        check($c, $g->climbOrRestArgs()['bail_pitch'] === '3', 'on 11: bail_pitch ' . $g->climbOrRestArgs()['bail_pitch']);
    });

    run('R1 the reveal: at the third row and not before, once', function ($c) {
        foreach ([[2, [3, 11], 18, 22, 32], [4, [3, 13], 22, 28, 43]] as [$n, $two_rows, $third, $first, $last]) {
            $g = game($n); route($g, A, $two_rows); $end = function () use ($g) {
                $g->setGlobalVariable('finished_climbing', array_map('strval', array_slice($g->ids, 1))); $g->activePlayer = A; $g->writes = []; $g->stNextClimb();
                return array_values(array_filter($g->writes, fn($w) => $w[0] === 'notify.all' && $w[1][0] === 'revealHeadwall'));
            };
            check($c, $end() === [] && $g->getGlobalVariable('headwall_revealed') === false, "$n players, the second row: no reveal");
            route($g, A, [$third]);
            $sent = $end();
            check($c, count($sent) === 1 && $g->getGlobalVariable('headwall_revealed') === true, "$n players, the third row: the reveal");
            $args = $sent[0][1][2] ?? [];
            check($c, array_keys($args) === ['headwall'], 'its keys: ' . j(array_keys($args)));
            check($c, ($args['headwall'] ?? null) === array_combine(range($first, $last), array_map('strval', range($first, $last))), 'the Headwall only, hex => pitch id');
            check($c, $end() === [], 'not a second time');
        }
    });
    run('R2 the tiles, face down and face up', function ($c) {
        foreach ([[2, 22], [5, 28]] as [$n, $first]) {
            $g = game($n); $down = $g->boardModel->tiles(); $bad = [];
            foreach ($down as $hex => $t) {
                $pitch = $g->pitches[$g->tiles[$hex]];
                $expected = $hex < $first ? [(string)$hex, $pitch['x_y'][0], $pitch['x_y'][1]] : [43 + $pitch['value'], ($pitch['value'] + 5) * 100, 300];
                if ([$t['css'], $t['x'], $t['y']] != $expected) { $bad[] = "$hex: " . j($t); }
            }
            check($c, !$bad && count($down) === count($g->tiles), "$n players, face down: " . implode(' | ', array_slice($bad, 0, 3)));
            check($c, min(array_column(array_slice($down, $first - 1), 'css')) >= 44 && max(array_column($down, 'css')) <= 48, 'a face-down tile is 44 to 48');
            $g->setGlobalVariable('headwall_revealed', true); $up = $g->boardModel->tiles();
            check($c, array_map('strval', array_column($up, 'css')) === array_values($g->tiles), 'face up: every pitch id');
            check($c, array_map(fn($t) => [$t['bottom'], $t['left']], $up) === array_map(fn($t) => [$t['bottom'], $t['left']], $down), 'the same places');
        }
    });
    run('R3 the hidden Headwall: getAllDatas and the args', function ($c) use ($gameSrc) {
        $all = methodText($gameSrc, 'getAllDatas');
        foreach (['pitch_identifier', 'pitchOrder', 'tiles()', 'FROM board', 'revealHeadwall'] as $name) { check($c, !str_contains($all, $name), "getAllDatas reads $name"); }
        foreach (['pitch_sets', 'pitches_rope_order', 'ledge_teleports', 'rope_overlaps', "'bailed_pitch'"] as $name) { check($c, !str_contains($all, $name), "getAllDatas sends $name, which nothing reads"); }
    });

    run('S1 climb: what it writes', function ($c) {
        $g = game(); route($g, B, [3]); $g->writes = []; route($g, A, [3]);
        $written = array_map(fn($w) => $w[1][0], $g->writes); sort($written);
        check($c, $written === ['bailed_pitch', 'pitch_sets', 'pitch_tracker', 'pitches_rope_order', 'rope_overlaps'], j($written));
        check($c, $g->boardModel->climber(A) === ['pitch_tracker' => ['0', '3'], 'ropes' => [['from' => '0', 'to' => '3', 'ledge' => null, 'rotation' => '210', 'mini' => true, 'overlap' => 1, 'order' => 2]], 'position' => '3'], 'the climber: ' . j($g->boardModel->climber(A)));
    });

    run('D1 debug_setRoute: a route', function ($c) {
        $g = game(4); $g->debug_setRoute((int)A, '3, 12,20');
        check($c, moves($g, A) === ['0-3', '3-12', '12-20'] && $g->boardModel->position(A) === '20', j(moves($g, A)));
        check($c, $g->getGlobalVariable('pitches_rope_order', true)[12] === [A], 'the rope order holds the id as a string, as play does');
        check($c, $g->getGlobalVariable('headwall_revealed') === false, 'the third row: not revealed yet');
        $g->debug_setRoute((int)A, '30');
        check($c, $g->getGlobalVariable('headwall_revealed') === true && lastRope($g, A)['ledge'] === 'upper', 'the fourth row: revealed; it goes on from where the climber stands');
        check($c, !array_filter($g->writes, fn($w) => str_starts_with($w[0], 'notify')), 'no notification');
        $g = game(4); route($g, A, [3, 4, 'bail']); $g->debug_setRoute((int)A, '12'); check($c, moves($g, A) === ['0-3', '3-4', '3-12'], 'after a bail: ' . j(moves($g, A)));
        $g = game(3); foreach ([A, B, C] as $p) { $g->setGlobalVariable('pitch_sets', [$p => [['0', '28']]] + $g->getGlobalVariable('pitch_sets', true)); $g->debug_setRoute((int)$p, '31'); }
        check($c, $g->boardModel->position(A) === '31' && $g->boardModel->position(C) === '31', 'an occupied summit as the last hex');
        $g = game(4); route($g, B, [4]); $g->debug_setRoute((int)A, '3,4,5'); check($c, $g->boardModel->position(A) === '5', 'through an occupied hex');
        foreach ([[2, '6,14,21', '22'], [4, '9,18,27', '28']] as [$players, $third_row, $first]) { // the third row's last hex, the Headwall's first
            $g = game($players); $g->debug_setRoute((int)A, $third_row); $before = $g->getGlobalVariable('headwall_revealed');
            $g->debug_setRoute((int)A, $first); check($c, $before === false && $g->getGlobalVariable('headwall_revealed') === true, "exactly on hex $first, the Headwall's first: revealed, and not before");
        }
    });
    run('D2 debug_setRoute: the refusals', function ($c) {
        $g = game(2); route($g, A, [3, 4]); route($g, B, [5]);
        foreach ([['999', '3', 'not at this table'], [A, '6', "can't be climbed from hex 4"], [A, '11,3', 'already climbed'], [A, '11,11', 'Duplicate'], [A, '12,5', 'is on hex 5'], [A, '33', 'Invalid hex id'],
            [A, 'x', 'Invalid hex id'], [A, '', 'Invalid hex id'], [A, '11,10,2,1,9,16', 'climbed 8 Pitches'], [B, '3', "can't be climbed from hex 5"]] as [$p, $hexes, $why]) {
            $message = refused($g, fn() => $g->debug_setRoute((int)$p, $hexes));
            check($c, $message !== null && str_contains($message, $why), "$p '$hexes': " . ($message ?? 'accepted, or refused after a write'));
        }
        check($c, refused($g, fn() => $g->debug_setRoute((int)A, '11,10,2,1,9')) === null, 'seven Ropes in all are accepted');
        $g = game(2); $g->setGlobalVariable('player_names_and_colors', [A => ['character' => null], B => ['character' => '1']]);
        check($c, str_contains((string)refused($g, fn() => $g->debug_setRoute((int)A, '3')), 'has not chosen a character'), 'no character');
        $g = game(2); $g->gamestate->name = 'drawAssets'; check($c, str_contains((string)refused($g, fn() => $g->debug_setRoute((int)A, '3')), 'only in climbOrRest'), 'another state');
        $g = game(2); $g::$environment = 'prod'; $message = refused($g, fn() => $g->debug_setRoute((int)A, '3')); $g::$environment = 'studio';
        check($c, $message === 'Studio only', 'not on Studio');
    });

    // ---------- the summary ----------
    $passed = 0;
    foreach ($results as $case => $checks) {
        $ok = !in_array(false, array_column($checks, 0), true);
        if ($ok) $passed++;
        echo ($ok ? 'PASS ' : 'FAIL ') . $case . "\n";
        foreach (array_unique(array_map(fn($x) => $x[1], array_filter($checks, fn($x) => !$x[0]))) as $what) echo "     - $what\n";
    }
    echo ($fails ? 'FAIL' : 'PASS') . ' ' . $passed . '/' . count($results) . " cases (Board: $boardPath, Game: $gamePath, UtilTrait: $utilPath)\n";
    exit($fails ? 1 : 0);
}
