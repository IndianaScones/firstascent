<?php
/*
 * Portaledge harness (P5.4 gate 1, decision 13; MIGRATION_PLAN.md P5.4).
 *
 * Drives Rules\Portaledge (the draw and its refill, the trade, the rest, a Climbing Card's Portaledge draws, the input
 * checks (D7), the merged notifications, the refill record), Model\Cards::portaledgeCounts, getAllDatas'
 * empty_portaledge line, stNextClimb and debug_thinPortaledge through stubs on drawing.php's pattern: a fake Deck with
 * ordered locations, whose location names compare without case, as MySQL's do (setup writes portaGear, a refill
 * portagear), and a fake Game whose methods are limited to the real Game's method set (modules/php/Game.php, its UtilTrait
 * and the framework's Table in _ide_helper.php), so a call the real Game couldn't answer fails here too. The UtilTrait is
 * the real one, updateResourceTracker included; stNextClimb and the empty_portaledge line are copied from Game.php at run
 * time; Model\Cards and Rules\Portaledge are the real ones. Any PHP warning or notice fails the case.
 *
 * Not here: cards 7, 15, 24, 31, 46, 48, 49 and 57, whose notifications are in Game.php methods too large for the fake Game.
 *
 * Usage (CLI only, from the repo root):
 *   php misc/tests/portaledge.php [--portaledge=path/to/Portaledge.php] [--game=path/to/Game.php]
 * The options run another Portaledge.php or Game.php (a mutant) against the same cases.
 * Exit code 0 when every case passes, 1 otherwise.
 */

namespace Bga\GameFramework {
    abstract class Table {}
    class SystemException extends \Exception {}
    class VisibleSystemException extends \Exception {}
    class NotificationMessage { public function __construct(public string $message = '', public array $args = []) {} }
}

namespace Bga\GameFramework\Actions\Types {
    #[\Attribute] class IntParam { public function __construct(mixed ...$args) {} }
    #[\Attribute] class IntArrayParam { public function __construct(mixed ...$args) {} }
    #[\Attribute] class StringParam { public function __construct(mixed ...$args) {} }
}

namespace Bga\GameFramework\Actions {
    #[\Attribute] class Debug { public function __construct(mixed ...$args) {} }
}

namespace Bga\Games\FirstAscent\Harness {

    // The cards_and_tokens Deck: each location ordered by location_arg, the top being the highest (as Deck's), its name
    // compared without case (as MySQL does), and the
    // auto-reshuffle of the real constructor's settings (asset_deck from the discard pile, then the trigger).
    class FakeDeck {
        public array $cards = [];
        public array $autoreshuffle_custom = [];
        public $autoreshuffle_trigger = null;
        public function __construct(private \Closure $write) {}
        public function add(string $type, int $typeArg, string $location): string {
            $id = (string)(count($this->cards) + 1);
            $this->cards[$id] = ['id' => $id, 'type' => $type, 'type_arg' => (string)$typeArg, 'location' => $location, 'location_arg' => (string)($this->extreme($location, true) + 1)];
            return $id;
        }
        private function extreme(string $location, bool $max): int {
            $args = array_map(fn($c) => (int)$c['location_arg'], array_filter($this->cards, fn($c) => strcasecmp($c['location'], $location) === 0));
            return $args ? ($max ? max($args) : min($args)) : 0;
        }
        // bottom to top
        public function order(string $location): array {
            $in = array_filter($this->cards, fn($c) => strcasecmp($c['location'], $location) === 0);
            uasort($in, fn($a, $b) => [(int)$a['location_arg'], (int)$a['id']] <=> [(int)$b['location_arg'], (int)$b['id']]);
            return array_map("strval", array_keys($in));
        }
        public function getCardOnTop(string $location): ?array { $o = $this->order($location); return $o ? $this->cards[end($o)] : null; }
        public function getCardsOnTop(int $nbr, string $location): ?array {
            $o = array_reverse($this->order($location)); $out = [];
            foreach (array_slice($o, 0, $nbr) as $id) $out[$id] = $this->cards[$id];
            return $out;
        }
        public function getCardsInLocation(string|array $location, ?int $location_arg = null, ?string $order_by = null): array {
            $out = []; foreach ($this->order((string)$location) as $id) $out[$id] = $this->cards[$id]; return $out;
        }
        private int $draws = 0;
        public function pickCardForLocation(string $from_location, string $to_location, int $location_arg = 0): ?array {
            if (++$this->draws > 300) throw new \LogicException('more than 300 draws: a loop does not end');
            $c = $this->getCardOnTop($from_location);
            if ($c === null && isset($this->autoreshuffle_custom[$from_location])) {
                foreach ($this->order($this->autoreshuffle_custom[$from_location]) as $id) $this->moveCard((int)$id, $from_location);
                $this->shuffle($from_location);
                if ($this->autoreshuffle_trigger) { $t = $this->autoreshuffle_trigger; $t['obj']->{$t['method']}(); }
                $c = $this->getCardOnTop($from_location);
            }
            if ($c === null) return null;
            $this->moveCard((int)$c['id'], $to_location, $location_arg);
            return $this->cards[$c['id']];
        }
        public function pickCardsForLocation(int $nbr, string $from_location, string $to_location, int $location_arg = 0, bool $no_deck_reform = false): ?array {
            $out = []; for ($i = 0; $i < $nbr; $i++) { $c = $this->pickCardForLocation($from_location, $to_location, $location_arg); if ($c) $out[$c['id']] = $c; }
            return $out;
        }
        public function moveCard(int $card_id, string $location, int $location_arg = 0): void {
            ($this->write)('deck.moveCard', [$card_id, $location, $location_arg]);
            $this->cards[(string)$card_id]['location'] = $location; $this->cards[(string)$card_id]['location_arg'] = (string)$location_arg;
        }
        public function moveCards(array $cards, string $location, int $location_arg = 0): void {
            foreach ($cards as $id) $this->moveCard((int)$id, $location, $location_arg);
        }
        public function insertCardOnExtremePosition(int $card_id, string $location, bool $bOnTop): void {
            ($this->write)('deck.insertCardOnExtremePosition', [$card_id, $location, $bOnTop]);
            $this->cards[(string)$card_id]['location'] = '_moving';
            $arg = $bOnTop ? $this->extreme($location, true) + 1 : $this->extreme($location, false) - 1;
            $this->cards[(string)$card_id]['location'] = $location; $this->cards[(string)$card_id]['location_arg'] = (string)$arg;
        }
        public function playCard(int $card_id): void { ($this->write)('deck.playCard', [$card_id]); $this->insertCardOnExtremePosition($card_id, 'discard', true); }
        // deterministic: reverses the location (the top card ends at the bottom)
        public function shuffle(string $location): void {
            ($this->write)('deck.shuffle', [$location]);
            foreach (array_reverse($this->order($location)) as $i => $id) $this->cards[$id]['location_arg'] = (string)($i + 1);
        }
    }

    // bga->globals (arrays, as bga->globals->get returns them), bga->notify, bga->playerStats, gamestate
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
    class FakeStats {
        public function __construct(private \Closure $write) {}
        public function inc(string $name, int|float $delta, int $player_id, bool $updateTableStat = false): void { ($this->write)('playerStats.inc', [$name, $delta, $player_id]); }
    }
    class FakeBga { public function __construct(public FakeGlobals $globals, public FakeNotify $notify, public FakeStats $playerStats) {} }
    class FakeGamestate {
        public string $name = 'resting';
        public function __construct(private \Closure $write) {}
        public function nextState(string $transition = ''): void { ($this->write)('gamestate.nextState', [$transition]); }
        public function state(): array { return ['name' => $this->name]; }
        public function getCurrentMainState(): object { return (object)['name' => $this->name]; }
    }
}

namespace {
    use Bga\Games\FirstAscent\Harness\{FakeDeck, FakeGlobals, FakeNotify, FakeStats, FakeBga, FakeGamestate};

    if (PHP_SAPI !== 'cli') { exit; }
    function clienttranslate(string $s): string { return $s; }
    set_error_handler(function (int $no, string $str, string $file, int $line) { throw new ErrorException("$str ($file:$line)", 0, $no, $file, $line); });

    $opts = getopt('', ['portaledge:', 'game:']);
    $portaledgePath = $opts['portaledge'] ?? 'modules/php/Rules/Portaledge.php';
    $gamePath = $opts['game'] ?? 'modules/php/Game.php';
    foreach ([$gamePath, 'modules/php/UtilTrait.php', 'modules/php/Model/Cards.php', '_ide_helper.php', 'material.inc.php', $portaledgePath] as $f) {
        if (!is_file($f)) { fwrite(STDERR, "missing $f (run from the repo root)\n"); exit(2); }
    }

    // the real Game's method set: Game.php, UtilTrait.php and the framework's Table (tokenizer, comments ignored)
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
    $REAL = methodNames($gameSrc) + methodNames(file_get_contents('modules/php/UtilTrait.php')) + methodNames(file_get_contents('_ide_helper.php'), 'Table');

    require 'modules/php/UtilTrait.php';

    // the fake Game: each stub method exists only if the real Game has a method of that name
    $stubs = [
        'getCollectionFromDB' => <<<'PHP'
    public function getCollectionFromDB(string $sql, bool $bSingleValue = false): array {
        $out = [];
        foreach ($this->rows($sql) as $r) $out[$r['card_id']] = $bSingleValue ? array_values($r)[1] : $r;
        return $out;
    }
PHP,
        'getObjectListFromDB' => "    public function getObjectListFromDB(string \$sql, bool \$bUniqueValue = false): array { return \$this->rows(\$sql); }",
        'getUniqueValueFromDB' => "    public function getUniqueValueFromDB(string \$sql): mixed { return \$this->rows(\$sql)[0]['card_id'] ?? null; }",
        'getActivePlayerId' => "    public function getActivePlayerId(): string { return \$this->activePlayer; }",
        'activeNextPlayer' => "    public function activeNextPlayer(): int|string { \$i = array_search(\$this->activePlayer, PLAYERS); return \$this->activePlayer = PLAYERS[(\$i + 1) % \$this->playersNumber]; }",
        'getPlayersNumber' => "    public function getPlayersNumber(): int { return \$this->playersNumber; }",
        'giveExtraTime' => "    public function giveExtraTime(int \$playerId, ?int \$specificTime = null): void {}",
        'getPlayerNameById' => "    public function getPlayerNameById(int \$player_id): string { return \"name\$player_id\"; }",
        'getBgaEnvironment' => "    public static function getBgaEnvironment(): string { return 'studio'; }",
    ];
    $code = "namespace Bga\\Games\\FirstAscent;\nclass Game extends \\Bga\\GameFramework\\Table {\n    use UtilTrait;\n" . <<<'PHP'
    public $cards_and_tokens; public $bga; public $gamestate; public $pitches; public $summit_beta_tokens; public $shared_objectives;
    public $asset_cards; public $climbing_cards; public $personal_objectives; public $characters;
    public Model\Cards $cardsModel; public Rules\Portaledge $portaledgeRules;
    public object $climbingCardRules; // stNextClimb's Climbing Cards: climbing_cards.php
    public string $activePlayer = ''; public int $playersNumber = 2; public array $writes = [];
    public function __construct() {
        require 'material.inc.php';
        $w = fn(string $what, array $args) => $this->write($what, $args);
        $this->cards_and_tokens = new \Bga\Games\FirstAscent\Harness\FakeDeck($w);
        $this->cards_and_tokens->autoreshuffle_custom = array('asset_deck' => 'discard');
        $this->cards_and_tokens->autoreshuffle_trigger = array('obj' => $this, 'method' => 'deckAutoReshuffle');
        $this->bga = new \Bga\Games\FirstAscent\Harness\FakeBga(new \Bga\Games\FirstAscent\Harness\FakeGlobals($w), new \Bga\Games\FirstAscent\Harness\FakeNotify($w), new \Bga\Games\FirstAscent\Harness\FakeStats($w));
        $this->gamestate = new \Bga\Games\FirstAscent\Harness\FakeGamestate($w);
        $this->cardsModel = new Model\Cards($this);
        $this->portaledgeRules = new Rules\Portaledge($this);
        $this->climbingCardRules = new class { public function discardInPlay(): void {} };
    }
    public function write(string $what, array $args): void { $this->writes[] = [$what, $args]; }
    // the cards_and_tokens rows of a SELECT, in card_id order (the table's primary key); locations compare without case
    private function rows(string $sql): array {
        if (!preg_match("/^SELECT ([\\w, ]+) FROM cards_and_tokens WHERE (card_type='asset' AND )?card_location='(\\w+)'$/", $sql, $m)) throw new \LogicException("unexpected SQL: $sql");
        $col = ['card_id' => 'id', 'card_type_arg' => 'type_arg', 'card_location_arg' => 'location_arg', 'card_location' => 'location'];
        $r = array_filter($this->cards_and_tokens->cards, fn($c) => strcasecmp($c['location'], $m[3]) === 0 && ($m[2] === '' || $c['type'] === 'asset'));
        ksort($r, SORT_NUMERIC); $out = [];
        foreach ($r as $c) { $row = []; foreach (explode(', ', $m[1]) as $k) $row[$k] = $c[$col[$k]]; $out[] = $row; }
        return $out;
    }

PHP;
    foreach ($stubs as $name => $body) { if (isset($REAL[strtolower($name)])) $code .= $body . "\n"; }
    $code .= methodText($gameSrc, 'stNextClimb');
    // getAllDatas' line, as a method
    if (!preg_match('/^\s+(\$result\[\'empty_portaledge\'\] = array_keys\(.*\);)$/m', $gameSrc, $em)) { $em = [1 => "\$result['empty_portaledge'] = 'the line is not in Game.php';"]; }
    $code .= "    public function emptyPortaledge(): mixed { \$result = ['portaledge_counts' => \$this->cardsModel->portaledgeCounts()]; {$em[1]} return \$result['empty_portaledge']; }\n}\n";
    const A = '2001'; const B = '2002'; const C = '2003'; const PLAYERS = [A, B, C];
    require 'modules/php/Model/Cards.php';
    eval($code);
    require $portaledgePath;

    // ---------- the cases ----------
    $results = []; $fails = 0;
    function check(string $case, bool $ok, string $what): void { global $results, $fails; $results[$case][] = [$ok, $what]; if (!$ok) $fails++; }
    function run(string $case, callable $f): void {
        global $results; $results[$case] ??= [];
        try { $f($case); } catch (Throwable $t) { check($case, false, 'threw ' . get_class($t) . ': ' . $t->getMessage()); }
    }
    const G0 = 22; const F0 = 15; const C0 = 1; const S0 = 8; // the first type arg of each type (material.inc.php)
    function typeOf(int|string $typeArg): string { $t = (int)$typeArg; return $t >= 22 ? 'gear' : ($t >= 15 ? 'face' : ($t >= 8 ? 'slab' : 'crack')); }
    function repeat(string $type, int $n): array { // n type args of a type, cycling through the type's cards
        [$from, $size] = ['gear' => [G0, 16], 'face' => [F0, 7], 'crack' => [C0, 7], 'slab' => [S0, 7]][$type];
        return array_map(fn($i) => $from + $i % $size, range(0, $n - 1));
    }

    // A game with A active. $w: 'stacks' type => number of cards (default 7 each), 'discard' and 'deck' type args, bottom to
    // top, 'handA', 'handB', 'char' A's character, 'water', 'psych' (A's), 'state', 'info' climbing_card_info, 'players'.
    // Card ids start at 101, so no id equals a type arg or a count. Returns [game, ids: 'gear'.. the stacks bottom to top,
    // 'discard', 'deck', 'handA', 'handB'].
    function game(array $w = []): array {
        $g = new \Bga\Games\FirstAscent\Game(); $d = $g->cards_and_tokens; $ids = [];
        for ($i = 0; $i < 100; $i++) $d->add('other', 0, 'box');
        $w += ['stacks' => [], 'discard' => [], 'deck' => null, 'handA' => [], 'handB' => [S0], 'char' => '1', 'water' => 1, 'psych' => 1, 'state' => 'resting', 'info' => [], 'players' => 2];
        $w['stacks'] += ['gear' => 7, 'face' => 7, 'crack' => 7, 'slab' => 7];
        $w['deck'] ??= array_merge(repeat('gear', 9), repeat('face', 9), repeat('crack', 9), repeat('slab', 9));
        foreach ($w['stacks'] as $type => $n) { $ids[$type] = []; if ($n) foreach (repeat($type, $n) as $t) $ids[$type][] = $d->add('asset', $t, 'porta' . ucfirst($type)); }
        foreach (['discard' => 'discard', 'deck' => 'asset_deck', 'handA' => A, 'handB' => B] as $k => $loc) { $ids[$k] = []; foreach ($w[$k] as $t) $ids[$k][] = $d->add('asset', $t, $loc); }
        $ident = []; foreach ($d->cards as $c) if ($c['type'] === 'asset') $ident[$c['id']] = $c['type_arg'];
        $zero = ['gear' => 20, 'face' => 20, 'crack' => 20, 'slab' => 20]; $tech = ['precision' => 20, 'balance' => 20, 'pain_tolerance' => 20, 'power' => 20, 'wild' => 0];
        $res = fn($water, $psych) => ['skills' => $zero, 'techniques' => $tech, 'asset_board' => ['skills' => $zero, 'techniques' => $tech], 'symbol_tokens' => [], 'water' => $water, 'psych' => $psych];
        $players = array_slice(PLAYERS, 0, $w['players']); $names = []; $rt = []; $wp = []; $tok = [];
        foreach ($players as $p) { $names[$p] = ['name' => "name$p", 'character' => $p === A ? $w['char'] : '3']; $rt[$p] = $p === A ? $res($w['water'], $w['psych']) : $res(1, 1); $wp[$p] = ['water' => $rt[$p]['water'], 'psych' => $rt[$p]['psych']]; $tok[$p] = [1 => "tok$p"]; }
        foreach (['asset_identifier' => $ident, 'player_names_and_colors' => $names, 'resource_tracker' => $rt, 'water_psych_tracker' => $wp, 'hand_token_tracker' => $tok, 'board_assets' => [],
            'climbing_card_info' => $w['info'], 'refill_portaledge' => [], 'bomber_anchor' => false, 'zombie_players' => [], 'finished_climbing' => []] as $k => $v) $g->setGlobalVariable($k, $v);
        $g->playersNumber = $w['players']; $g->activePlayer = A; $g->gamestate->name = $w['state']; $g->writes = [];
        return [$g, $ids];
    }
    function svc(\Bga\Games\FirstAscent\Game $g): \Bga\Games\FirstAscent\Rules\Portaledge { return $g->portaledgeRules; }
    function draw(\Bga\Games\FirstAscent\Game $g, string $type, int $idx = 1, string $who = A): ?array {
        $args = [$who, $type, $idx]; // until P5.4's (c1), draw also took the stack's cards
        if ((new ReflectionMethod(svc($g), 'draw'))->getNumberOfParameters() === 4) $args[] = array_flip($g->cards_and_tokens->order("porta$type"));
        return svc($g)->draw(...$args);
    }
    function notifs(\Bga\Games\FirstAscent\Game $g): array { return array_values(array_filter($g->writes, fn($w) => str_starts_with($w[0], 'notify.'))); }
    function nextStates(\Bga\Games\FirstAscent\Game $g): array { return array_values(array_map(fn($w) => $w[1][0], array_filter($g->writes, fn($w) => $w[0] === 'gamestate.nextState'))); }
    function record(\Bga\Games\FirstAscent\Game $g): mixed { return $g->getGlobalVariable('refill_portaledge', true); }
    function types(\Bga\Games\FirstAscent\Game $g, array $ids): array { $n = array_count_values(array_map(fn($id) => typeOf($g->cards_and_tokens->cards[$id]['type_arg']), $ids)); ksort($n); return $n; }
    function sorted(array $a): array { sort($a, SORT_NUMERIC); return $a; }
    function j(mixed $x): string { return json_encode($x); }

    // P1: a stack of two or more: its top card, and no refill
    run('P1 a draw from a stack of two or more', function ($c) {
        foreach ([7, 2] as $n) {
            [$g, $i] = game(['stacks' => ['gear' => $n], 'discard' => repeat('gear', 3)]);
            $card = draw($g, 'gear');
            check($c, $card['id'] === end($i['gear']) && $g->cards_and_tokens->cards[$card['id']]['location'] === A, "$n cards: the top card to A");
            check($c, $g->cards_and_tokens->order('portagear') === array_slice($i['gear'], 0, -1), "$n cards: the rest of the stack unchanged");
            check($c, record($g) === [], "$n cards: no refill record");
        }
    });

    // P2: the last card is the one dealt, then seven new ones, shuffled
    run('P2 the last card is dealt, then the refill', function ($c) {
        [$g, $i] = game(['stacks' => ['gear' => 1], 'discard' => array_merge([F0], repeat('gear', 7), [S0])]);
        $card = draw($g, 'gear', 3);
        check($c, $card['id'] === $i['gear'][0], "the stack's last card dealt: {$card['id']}, was {$i['gear'][0]}");
        check($c, sorted($g->cards_and_tokens->order('portagear')) === array_slice($i['discard'], 1, 7), 'the seven Gear cards of the discard pile in the stack: ' . j($g->cards_and_tokens->order('portagear')));
        check($c, array_slice(record($g)['portagear'], 0, 2) === [7, 3], 'the record: 7 from the discard pile, at draw 3: ' . j(record($g)));
        check($c, $g->cards_and_tokens->order('discard') === [$i['discard'][0], $i['discard'][8]], 'the other cards stay in the discard pile');
    });
    run('P2 the new cards are shuffled', function ($c) {
        $orders = []; $sortedOnes = 0;
        for ($k = 0; $k < 40; $k++) {
            [$g, $i] = game(['stacks' => ['crack' => 1], 'discard' => repeat('crack', 7)]); draw($g, 'crack');
            $o = $g->cards_and_tokens->order('portacrack'); $orders[implode(',', $o)] = 1; if ($o === sorted($o)) $sortedOnes++;
        }
        check($c, count($orders) > 20, count($orders) . ' different orders in 40 runs'); check($c, $sortedOnes < 3, "$sortedOnes of 40 in the id order");
    });
    run('P2 more than seven in the discard pile: a random choice', function ($c) {
        $sets = []; $ok = true;
        for ($k = 0; $k < 40; $k++) {
            [$g, $i] = game(['stacks' => ['face' => 1], 'discard' => repeat('face', 12)]); draw($g, 'face');
            $o = sorted($g->cards_and_tokens->order('portaface')); $sets[implode(',', $o)] = 1;
            $ok = $ok && count($o) === 7 && array_diff($o, $i['discard']) === [] && count($g->cards_and_tokens->order('discard')) === 5 && array_slice(record($g)['portaface'], 0, 1) === [7];
        }
        check($c, $ok, 'seven of the twelve each time, five left in the pile, none from the Asset deck'); check($c, count($sets) > 20, count($sets) . ' different choices in 40 runs');
    });

    // P3: the top-up from the Asset deck
    run('P3 the top-up from the Asset deck', function ($c) {
        $sets = []; $topFromDiscard = 0;
        for ($k = 0; $k < 40; $k++) {
            [$g, $i] = game(['stacks' => ['slab' => 1], 'discard' => array_merge(repeat('slab', 3), [G0])]);
            $deck = $g->cards_and_tokens->order('asset_deck'); draw($g, 'slab', 2);
            $o = $g->cards_and_tokens->order('portaslab'); $fromDeck = array_values(array_intersect($deck, $o)); $sets[implode(',', $fromDeck)] = 1;
            check($c, count($o) === 7 && count(array_intersect($o, $i['discard'])) === 3 && count($fromDeck) === 4, 'three from the discard pile, four from the deck: ' . j($o));
            check($c, types($g, $o) === ['slab' => 7], 'all Slab');
            if (in_array(end($o), $i['discard'], true)) $topFromDiscard++;
            check($c, record($g) === ['portaslab' => [3, 2, 4]], 'the record [3, 2, 4]: ' . j(record($g)));
            check($c, $g->cards_and_tokens->order('asset_deck') === array_values(array_diff($deck, $o)), "the rest of the deck keeps its order");
        }
        check($c, count($sets) > 10, count($sets) . ' different choices from the deck in 40 runs');
        check($c, $topFromDiscard > 0 && $topFromDiscard < 40, "the two sources are shuffled together: the top card came from the discard pile $topFromDiscard times in 40");
        check($c, !in_array('deck.shuffle', array_column($g->writes, 0), true), 'the Asset deck is not reshuffled');
    });

    // P4: fewer than seven left, none left, an empty stack
    run('P4 fewer than seven left', function ($c) {
        [$g, $i] = game(['stacks' => ['gear' => 1], 'discard' => [G0, F0], 'deck' => [G0, G0 + 1, C0]]);
        $card = draw($g, 'gear');
        check($c, $card['id'] === $i['gear'][0], 'the last card dealt');
        check($c, sorted($g->cards_and_tokens->order('portagear')) === [$i['discard'][0], $i['deck'][0], $i['deck'][1]], 'the three left: ' . j($g->cards_and_tokens->order('portagear')));
        check($c, record($g) === ['portagear' => [1, 1, 2]], 'the record [1, 1, 2]: ' . j(record($g)));
    });
    run('P4 none left', function ($c) {
        [$g, $i] = game(['stacks' => ['gear' => 1], 'discard' => [F0], 'deck' => [C0]]);
        $card = draw($g, 'gear');
        check($c, $card['id'] === $i['gear'][0] && record($g) === [] && $g->cardsModel->portaledgeCounts()['gear'] === 0, 'the last card dealt, no refill, no record: ' . j(record($g)));
        check($c, draw($g, 'gear') === null && record($g) === [], 'the next draw returns null');
    });
    run('P4 an empty stack, cards in the discard pile', function ($c) {
        [$g, $i] = game(['stacks' => ['gear' => 0], 'discard' => [G0, G0 + 1, G0 + 2], 'deck' => [C0]]);
        $card = draw($g, 'gear');
        check($c, $card !== null && in_array($card['id'], $i['discard'], true), 'one of the three dealt');
        check($c, count($g->cards_and_tokens->order('portagear')) === 2, 'the other two in the stack');
        check($c, record($g) === ['portagear' => [3, 1, 0]], 'the record [3, 1, 0]: ' . j(record($g)));
        [$g, $i] = game(['stacks' => ['gear' => 0], 'discard' => [G0], 'deck' => [C0]]);
        check($c, (draw($g, 'gear')['id'] ?? null) === $i['discard'][0] && $g->cardsModel->portaledgeCounts()['gear'] === 0, 'a single card left: refilled, dealt, the stack empty');
    });

    // P5: what the client can send passes
    $trade = fn($g, $ids, $type) => svc($g)->confirmTrade((int)$g->activePlayer, array_map('intval', $ids), $type);
    run('P5 a trade', function ($c) use ($trade) {
        foreach (['gear', 'face', 'crack', 'slab'] as $type) {
            [$g, $i] = game(['handA' => [C0, C0 + 1, C0 + 2, F0], 'state' => 'climbOrRest']); $trade($g, array_slice($i['handA'], 0, 3), $type);
            check($c, $g->cards_and_tokens->order('discard') === array_slice($i['handA'], 0, 3), "$type: the three on the discard pile");
            check($c, in_array(end($i[$type]), array_map('strval', array_keys($g->getHandAssets(A))), true) && count($g->getHandAssets(A)) === 2, "$type: the stack's top card in the hand");
            check($c, nextStates($g) === [], "$type: no transition");
        }
    });
    run('P5 a trade for the traded type, the only cards left', function ($c) use ($trade) {
        [$g, $i] = game(['stacks' => ['crack' => 0], 'deck' => [G0], 'handA' => repeat('crack', 3), 'state' => 'climbOrRest']); $trade($g, $i['handA'], 'crack');
        check($c, count($g->getHandAssets(A)) === 1 && $g->cardsModel->portaledgeCounts()['crack'] === 2, 'one of the three back in the hand, two in the stack');
    });
    $rest = fn($g, $list) => svc($g)->confirmPortaledge($list);
    run('P5 rests', function ($c) use ($rest) {
        foreach ([['1', [2, 1, 1, 1, 0, 0]], ['1', [0, 2, 0, 0, 2, 1]], ['1', [5, 0, 0, 0, 0, 0]], ['1', [0, 0, 0, 0, 2, 3]], ['8', [1, 1, 1, 1, 1, 1]], ['2', [3, 0, 3, 0, 0, 0]]] as [$char, $list]) {
            [$g] = game(['char' => $char]); $rest($g, $list); $cards = array_sum(array_slice($list, 0, 4));
            $r = $g->getGlobalVariable('resource_tracker', true)[A];
            check($c, count($g->getHandAssets(A)) === $cards && $r['water'] === 1 + $list[4] && $r['psych'] === 1 + $list[5], "character $char, " . j($list) . ': the cards, Water and Psych taken');
            check($c, nextStates($g) === ['nextDraw'], "character $char, " . j($list) . ': on to nextDraw');
        }
    });
    run('P5 a rest up to the maximum', function ($c) use ($rest) {
        foreach ([['1', 4, 3, [0, 0, 0, 0, 2, 3], 6, 6], ['8', 5, 3, [0, 0, 0, 0, 2, 4], 7, 7], ['1', 6, 6, [5, 0, 0, 0, 0, 0], 6, 6]] as [$char, $w, $p, $list, $w2, $p2]) {
            [$g] = game(['char' => $char, 'water' => $w, 'psych' => $p]); $rest($g, $list); $r = $g->getGlobalVariable('resource_tracker', true)[A];
            check($c, $r['water'] === $w2 && $r['psych'] === $p2, "character $char: Water {$r['water']}, Psych {$r['psych']}");
        }
    });
    run('P5 a rest that empties and refills a stack', function ($c) use ($rest) {
        [$g, $i] = game(['stacks' => ['face' => 2]]); $rest($g, [1, 4, 0, 0, 0, 0]);
        check($c, count($g->getHandAssets(A)) === 5 && array_diff($i['face'], array_keys($g->getHandAssets(A))) === [], 'the two old Face cards and two new ones');
        check($c, $g->cardsModel->portaledgeCounts()['face'] === 5, 'five left in the stack');
        check($c, notifs($g)[0][1][2]['refill_portaledge'] === ['portaface' => [0, 3, 7]] && notifs($g)[0][1][2]['last_card'] === ['face' => 3], 'the refill at the draw\'s third card: ' . j(notifs($g)[0][1][2]['refill_portaledge']));
    });
    $info = fn($num, $types = null, $all = false) => ['id' => '1', 'portaledge_num' => $num] + ($types ? ['portaledge_types' => $types] : []) + ($all ? ['portaledge_all' => true, 'finished_portaledge' => []] : []);
    run('P5 Climbing Card draws', function ($c) use ($rest, $info) {
        foreach ([[1, null, [1, 0, 0, 0]], [2, null, [0, 1, 0, 1]], [3, null, [0, 0, 3, 0]], [1, ['face', 'crack', 'slab'], [0, 0, 1, 0]]] as [$num, $types, $list]) {
            [$g] = game(['state' => 'selectPortaledge', 'info' => $info($num, $types)]); $rest($g, $list);
            check($c, count($g->getHandAssets(A)) === $num && nextStates($g) === ['nextClimb'], "$num cards, " . j($list) . ': taken, on to nextClimb');
        }
    });
    run('P5 "all players" draw, clockwise from the climber', function ($c) use ($rest, $info) {
        [$g] = game(['state' => 'selectPortaledge', 'info' => $info(1, null, true), 'players' => 3]); $who = [];
        for ($k = 0; $k < 3; $k++) { $who[] = $g->activePlayer; $rest($g, [0, 1, 0, 0]); if (end($g->writes)[1] === ['portaledgeAll']) svc($g)->portaledgeAll(); }
        check($c, $who === [A, B, C], 'the order: ' . j($who));
        check($c, nextStates($g) === ['portaledgeAll', 'selectPortaledge', 'portaledgeAll', 'selectPortaledge', 'nextClimb'], 'the transitions: ' . j(nextStates($g)));
    });

    // P6: the refusals (D7), each before any write
    function refused(string $c, \Bga\Games\FirstAscent\Game $g, callable $f, string $name, string $what): void {
        try { $f($g); check($c, false, "$what: accepted"); }
        catch (\Bga\GameFramework\SystemException $e) { check($c, $e->getMessage() === "Bad value for: $name", "$what: " . $e->getMessage()); }
        catch (Throwable $t) { check($c, false, "$what: threw " . get_class($t) . ': ' . $t->getMessage()); }
        check($c, $g->writes === [], "$what: " . count($g->writes) . ' write(s) before the refusal');
    }
    $tr = ['handA' => [C0, C0 + 1, C0 + 2, C0 + 3, F0], 'handB' => [C0], 'state' => 'climbOrRest'];
    run('P6 trade: two cards', function ($c) use ($tr, $trade) { [$g, $i] = game($tr); refused($c, $g, fn($g) => $trade($g, array_slice($i['handA'], 0, 2), 'gear'), 'traded_resources', 'two'); });
    run('P6 trade: four cards', function ($c) use ($tr, $trade) { [$g, $i] = game($tr); refused($c, $g, fn($g) => $trade($g, array_slice($i['handA'], 0, 4), 'gear'), 'traded_resources', 'four'); });
    run('P6 trade: a repeated card', function ($c) use ($tr, $trade) { [$g, $i] = game($tr); refused($c, $g, fn($g) => $trade($g, [$i['handA'][0], $i['handA'][1], $i['handA'][1]], 'gear'), 'traded_resources', 'repeated'); });
    run('P6 trade: two types', function ($c) use ($tr, $trade) { [$g, $i] = game($tr); refused($c, $g, fn($g) => $trade($g, [$i['handA'][0], $i['handA'][1], $i['handA'][4]], 'gear'), 'traded_resources', 'two types'); });
    run('P6 trade: a card not in the hand', function ($c) use ($tr, $trade) {
        foreach (['handB', 'deck', 'crack'] as $k) { [$g, $i] = game($tr); $id = $k === 'deck' ? $i['deck'][18] : $i[$k][0]; refused($c, $g, fn($g) => $trade($g, [$i['handA'][0], $i['handA'][1], $id], 'gear'), 'traded_resources', $k); }
    });
    run('P6 trade: an unknown stack', function ($c) use ($tr, $trade) { foreach (['Gear', 'any', ''] as $t) { [$g, $i] = game($tr); refused($c, $g, fn($g) => $trade($g, array_slice($i['handA'], 0, 3), $t), 'portaledge_to_draw', "'$t'"); } });
    run('P6 trade: a type with no card left', function ($c) use ($tr, $trade) { [$g, $i] = game(['stacks' => ['gear' => 0], 'deck' => [F0]] + $tr); refused($c, $g, fn($g) => $trade($g, array_slice($i['handA'], 0, 3), 'gear'), 'portaledge_to_draw', 'no Gear'); });
    $N = 'portaledge_to_draw';
    run('P6 draws: a negative value', function ($c) use ($rest, $info, $N) {
        [$g] = game(); refused($c, $g, fn($g) => $rest($g, [6, -1, 0, 0, 0, 0]), $N, 'resting');
        [$g] = game(); refused($c, $g, fn($g) => $rest($g, [6, 0, 0, 0, -1, 0]), $N, 'resting, Water');
        [$g] = game(['state' => 'selectPortaledge', 'info' => $info(1)]); refused($c, $g, fn($g) => $rest($g, [2, -1, 0, 0]), $N, 'selectPortaledge');
    });
    run('P6 draws: more cards than exist', function ($c) use ($rest, $info, $N) {
        $few = ['stacks' => ['gear' => 1], 'discard' => [G0], 'deck' => [G0, F0]];
        [$g] = game($few); refused($c, $g, fn($g) => $rest($g, [4, 1, 0, 0, 0, 0]), $N, 'resting, 4 of 3');
        [$g] = game($few); $rest($g, [3, 2, 0, 0, 0, 0]); check($c, count($g->getHandAssets(A)) === 5, 'all 3 of 3 accepted');
        [$g] = game(['stacks' => ['gear' => 0], 'deck' => [F0], 'state' => 'selectPortaledge', 'info' => $info(1)]); refused($c, $g, fn($g) => $rest($g, [1, 0, 0, 0]), $N, 'selectPortaledge, 1 of 0');
    });
    run('P6 selectPortaledge: the length', function ($c) use ($rest, $info, $N) { foreach ([[1, 0, 0], [1, 0, 0, 0, 0, 0], []] as $l) { [$g] = game(['state' => 'selectPortaledge', 'info' => $info(1)]); refused($c, $g, fn($g) => $rest($g, $l), $N, j($l)); } });
    run('P6 selectPortaledge: the total', function ($c) use ($rest, $info, $N) { foreach ([[0, 0, 0, 0], [1, 1, 0, 0]] as $l) { [$g] = game(['state' => 'selectPortaledge', 'info' => $info(1)]); refused($c, $g, fn($g) => $rest($g, $l), $N, j($l)); } });
    run('P6 selectPortaledge: a type the card does not allow', function ($c) use ($rest, $info, $N) { [$g] = game(['state' => 'selectPortaledge', 'info' => $info(1, ['face', 'crack', 'slab'])]); refused($c, $g, fn($g) => $rest($g, [1, 0, 0, 0]), $N, 'Gear'); });
    run('P6 resting: the length', function ($c) use ($rest, $N) { foreach ([[5, 0, 0, 0], [5, 0, 0, 0, 0], [5, 0, 0, 0, 0, 0, 0], []] as $l) { [$g] = game(); refused($c, $g, fn($g) => $rest($g, $l), $N, j($l)); } });
    run('P6 resting: the total', function ($c) use ($rest, $N) {
        foreach ([['1', [4, 0, 0, 0, 0, 0]], ['1', [5, 0, 0, 0, 1, 0]], ['8', [5, 0, 0, 0, 0, 0]], ['2', [5, 1, 0, 0, 0, 1]]] as [$char, $l]) { [$g] = game(['char' => $char]); refused($c, $g, fn($g) => $rest($g, $l), $N, "character $char " . j($l)); }
    });
    run('P6 resting: above the maximum', function ($c) use ($rest, $N) {
        foreach ([['1', 5, 1, [3, 0, 0, 0, 2, 0], 'Water 5 + 2'], ['1', 1, 6, [4, 0, 0, 0, 0, 1], 'Psych 6 + 1'], ['8', 6, 1, [4, 0, 0, 0, 2, 0], 'Phil, Water 6 + 2']] as [$char, $w, $p, $l, $what]) {
            [$g] = game(['char' => $char, 'water' => $w, 'psych' => $p]); refused($c, $g, fn($g) => $rest($g, $l), $N, $what); }
    });

    // P7: the refill record
    run('P7 the record cleared after a trade', function ($c) use ($trade, $rest) {
        [$g, $i] = game(['stacks' => ['gear' => 1], 'handA' => repeat('crack', 3), 'state' => 'climbOrRest']); $trade($g, $i['handA'], 'gear');
        check($c, isset(notifs($g)[0][1][2]['refill_portaledge']['portagear']), "the trade's notification carries the refill");
        check($c, record($g) === [], 'the record cleared: ' . j(record($g)));
        $g->gamestate->name = 'resting'; $g->writes = []; $rest($g, [1, 4, 0, 0, 0, 0]);
        check($c, notifs($g)[0][1][2]['refill_portaledge'] === [], 'the next rest carries none: ' . j(notifs($g)[0][1][2]['refill_portaledge']));
        check($c, record($g) === [], 'cleared after the rest');
    });
    run('P7 the record cleared after a rest that refills', function ($c) use ($rest) {
        [$g] = game(['stacks' => ['gear' => 1]]); $rest($g, [1, 4, 0, 0, 0, 0]);
        check($c, isset(notifs($g)[0][1][2]['refill_portaledge']['portagear']) && record($g) === [], 'sent, then cleared: ' . j(record($g)));
    });
    run('P7 the record cleared by stNextClimb', function ($c) {
        [$g] = game(['state' => 'nextClimb']); $g->setGlobalVariable('refill_portaledge', ['portagear' => [7, 1, 0]]); $g->stNextClimb();
        check($c, record($g) === [], 'cleared: ' . j(record($g))); check($c, nextStates($g) === ['climbOrRest'], 'on to climbOrRest');
    });

    // P8: the merged notifications
    function leaves(mixed $x, string $path = ''): array { if (is_object($x)) $x = (array)$x; if (!is_array($x)) return [$path => $x]; $o = []; foreach ($x as $k => $v) $o += leaves($v, "$path/$k"); return $o; }
    function publicNames(array $args, array $ids): array { // the public args that name a drawn card, by id or by log
        unset($args['_private']); $hits = [];
        foreach (leaves($args) as $path => $v) foreach ($ids as $id => $typeArg) if ((string)$v === (string)$id || (is_string($v) && str_contains($v, "($typeArg)"))) $hits[] = "$path=$v";
        return $hits;
    }
    function merged(string $c, array $notifs, string $type, string $to, array $publicKeys, array $privateKeys, array $drawn): void {
        check($c, count($notifs) === 1 && $notifs[0][0] === 'notify.all' && $notifs[0][1][0] === $type, 'one send, notify.all ' . $type . ': ' . j(array_map(fn($n) => [$n[0], $n[1][0] ?? null, $n[1][1] ?? null], $notifs)));
        $args = $notifs[0][1][2]; $priv = $args['_private'] ?? [];
        check($c, ($args['_merge_private'] ?? null) === true && array_map('strval', array_keys($priv)) === [$to] && $priv[$to] instanceof \Bga\GameFramework\NotificationMessage, 'one private copy, merged, for ' . $to);
        $pub = array_diff(array_keys($args), ['_private', '_merge_private']); $prv = array_keys($priv[$to]->args ?? []);
        check($c, array_diff($pub, $publicKeys) === [] && array_diff($publicKeys, $pub) === [], 'the public keys: extra ' . j(array_values(array_diff($pub, $publicKeys))) . ', missing ' . j(array_values(array_diff($publicKeys, $pub))));
        check($c, array_diff($prv, $privateKeys) === [] && array_diff($privateKeys, $prv) === [], 'the private keys: extra ' . j(array_values(array_diff($prv, $privateKeys))) . ', missing ' . j(array_values(array_diff($privateKeys, $prv))));
        check($c, publicNames($args, $drawn) === [], 'no public arg names a drawn card: ' . j(publicNames($args, $drawn)));
        preg_match_all('/\$\{(\w+)\}/', $notifs[0][1][1], $m1); preg_match_all('/\$\{(\w+)\}/', $priv[$to]->message ?? '', $m2);
        check($c, array_diff($m1[1], $pub) === [] && array_diff($m2[1], $prv) === [], 'each log\'s placeholders are in its own args');
    }
    run('P8 confirmPortaledge', function ($c) use ($rest) {
        [$g, $i] = game(['stacks' => ['gear' => 1]]); $rest($g, [2, 1, 0, 0, 1, 1]);
        $n = notifs($g); $common = ['player_name', 'operation', 'resting_water_psych', 'climbing_card_info', 'player_id', 'water', 'psych', 'hand_count', 'last_card', 'refill_portaledge', 'asset_discard', 'asset_discard_top_card', 'bomber_anchor', 'portaledge_counts', 'i18n'];
        merged($c, $n, 'confirmPortaledge', A, array_merge($common, ['cards_for_log_public', 'asset_types', 'player_water_psych', 'preserve']),
            array_merge($common, ['cards_for_log_private', 'new_asset_ids', 'new_asset_type_args', 'player_resources', 'player_token_tracker', 'hand_assets']), $g->getHandAssets(A));
        $p = $n[0][1][2]['_private'][A]->args;
        check($c, sorted($p['new_asset_ids']) === sorted(array_keys($g->getHandAssets(A))) || array_map('intval', sorted($p['new_asset_ids'])) === sorted(array_keys($g->getHandAssets(A))), 'the private copy names the three cards');
        check($c, $p['hand_assets'] === $g->getHandAssets(A) && $p['portaledge_counts'] === $g->cardsModel->portaledgeCounts() && $n[0][1][2]['portaledge_counts'] === $p['portaledge_counts'], 'the post-state: the hand and the stack counts');
        check($c, $p['player_token_tracker'] === [1 => 'tok' . A], "the drawer's own token tracker");
    });
    run('P8 confirmTrade', function ($c) use ($trade) {
        [$g, $i] = game(['handA' => repeat('crack', 3), 'state' => 'climbOrRest']); $trade($g, $i['handA'], 'gear');
        $n = notifs($g); $common = ['player_name', 'discard_for_log', 'player_id', 'discard_arr', 'hand_count', 'last_card', 'refill_portaledge', 'asset_discard', 'asset_discard_top_card', 'portaledge_counts', 'i18n'];
        merged($c, $n, 'confirmTrade', A, array_merge($common, ['drawn_for_log', 'drawn_type', 'preserve']), array_merge($common, ['drawn_private', 'player_resources', 'drawn_id', 'drawn_type_arg', 'hand_assets']), $g->getHandAssets(A));
        check($c, $n[0][1][2]['_private'][A]->args['portaledge_counts']['gear'] === 6, 'the post-state: six Gear cards in the stack');
    });

    // P9: Bomber Anchor's path is not subject to decision 11
    run('P9 takeFromPortaledge takes any list', function ($c) {
        [$g] = game(['state' => 'climbOrRest']); $g->setGlobalVariable('bomber_anchor', true); $g->writes = [];
        svc($g)->takeFromPortaledge(['2', '0', '0', '1']);
        check($c, count($g->getHandAssets(A)) === 3 && nextStates($g) === [], 'three cards, no transition');
        [$g] = game(['state' => 'resting']); $g->setGlobalVariable('bomber_anchor', true); $g->writes = []; svc($g)->takeFromPortaledge(['0', '0', '1', '0']);
        check($c, count($g->getHandAssets(A)) === 1 && nextStates($g) === [], 'in resting, one card, no transition');
    });

    // P10: the stack counts
    run('P10 portaledgeCounts and empty_portaledge', function ($c) {
        [$g] = game(['stacks' => ['gear' => 1, 'slab' => 0]]);
        check($c, $g->cardsModel->portaledgeCounts() === ['gear' => 1, 'face' => 7, 'crack' => 7, 'slab' => 0], 'before: ' . j($g->cardsModel->portaledgeCounts()));
        check($c, $g->emptyPortaledge() === ['slab'], 'empty_portaledge: ' . j($g->emptyPortaledge()));
        draw($g, 'gear'); draw($g, 'face');
        check($c, $g->cardsModel->portaledgeCounts() === ['gear' => 7, 'face' => 6, 'crack' => 7, 'slab' => 0], 'after a refill (portagear) and a draw: ' . j($g->cardsModel->portaledgeCounts()));
        [$g] = game(['stacks' => ['gear' => 0, 'crack' => 0]]); check($c, $g->emptyPortaledge() === ['gear', 'crack'], 'two empty, in order: ' . j($g->emptyPortaledge()));
        [$g] = game(); check($c, $g->emptyPortaledge() === [], 'none empty: ' . j($g->emptyPortaledge()));
    });

    // P11: debug_thinPortaledge
    run('P11 debug_thinPortaledge', function ($c) {
        [$g, $i] = game(['discard' => [F0]]); $g->debug_thinPortaledge('gear', 2);
        check($c, $g->cards_and_tokens->order('portagear') === array_slice($i['gear'], 5), 'the top two kept, in order');
        check($c, count($g->cards_and_tokens->order('discard')) === 6 && $g->cards_and_tokens->order('discard')[0] === $i['discard'][0], 'the other five on top of the discard pile');
        foreach ([['gear', 2], ['gear', -1], ['Gear', 1], ['any', 0]] as [$t, $n]) {
            $g->writes = []; try { $g->debug_thinPortaledge($t, $n); check($c, false, "$t $n accepted"); } catch (\Bga\GameFramework\VisibleSystemException $e) { check($c, $g->writes === [], "$t $n refused before any write"); }
        }
        $g->debug_thinPortaledge('gear', 0); check($c, $g->cardsModel->portaledgeCounts()['gear'] === 0, '0 empties the stack');
    });

    // ---------- the summary ----------
    $passed = 0;
    foreach ($results as $case => $checks) {
        $ok = !in_array(false, array_column($checks, 0), true);
        if ($ok) $passed++;
        echo ($ok ? 'PASS ' : 'FAIL ') . $case . "\n";
        foreach (array_unique(array_map(fn($x) => $x[1], array_filter($checks, fn($x) => !$x[0]))) as $what) echo "     - $what\n";
    }
    echo ($fails ? 'FAIL' : 'PASS') . ' ' . $passed . '/' . count($results) . " cases (Portaledge: $portaledgePath, Game: $gamePath)\n";
    exit($fails ? 1 : 0);
}
