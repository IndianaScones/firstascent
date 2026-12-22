<?php
/*
 * Drawing harness (P5.3 gate 1, decision 9; MIGRATION_PLAN.md P5.3).
 *
 * Drives Rules\Drawing::confirmAssets (D7's input checks, B8, the 4-of-a-kind loop), Rules\Portaledge::draw (the
 * refill's playCard on the discard pile) and Model\Cards::discard through stubs: a fake Deck with ordered locations and
 * the Deck's auto-reshuffle, and a fake Game whose methods are limited to the real Game's method set (modules/php/Game.php,
 * its UtilTrait and the framework's Table in _ide_helper.php), so a call the real Game couldn't answer fails here too.
 * The UtilTrait is the real one (getHandAssets, getHandSummitBetaTokens, removeHandSummitBeta, formatLogTitles,
 * getAssetType, the globals, deckAutoReshuffle, debug_thinAssetDeck; updateResourceTracker is a stub that only logs);
 * argDrawAssets and actConfirmRerack are the real Game.php methods, copied from the file at run time; Model\Cards,
 * Rules\Drawing and Rules\Portaledge are the real ones. Any PHP warning or notice fails the case.
 *
 * Usage (CLI only, from the repo root):
 *   php misc/tests/drawing.php [--drawing=path/to/Drawing.php] [--util=path/to/UtilTrait.php]
 * The options run another Drawing.php or UtilTrait.php (a mutant, or an older version) against the same cases.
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

    // The cards_and_tokens Deck: each location ordered by location_arg, the top being the highest (as Deck's), and the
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
            $args = array_map(fn($c) => (int)$c['location_arg'], array_filter($this->cards, fn($c) => $c['location'] === $location));
            return $args ? ($max ? max($args) : min($args)) : 0;
        }
        // bottom to top
        public function order(string $location): array {
            $in = array_filter($this->cards, fn($c) => $c['location'] === $location);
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
        public string $name = 'drawAssets';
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

    $opts = getopt('', ['drawing:', 'util:']);
    $drawingPath = $opts['drawing'] ?? 'modules/php/Rules/Drawing.php';
    $utilPath = $opts['util'] ?? 'modules/php/UtilTrait.php';
    foreach (['modules/php/Game.php', $utilPath, 'modules/php/Model/Cards.php', 'modules/php/Rules/Portaledge.php', '_ide_helper.php', 'material.inc.php', $drawingPath] as $f) {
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
    $gameSrc = file_get_contents('modules/php/Game.php');
    $REAL = methodNames($gameSrc) + methodNames(file_get_contents($utilPath)) + methodNames(file_get_contents('_ide_helper.php'), 'Table');

    eval('namespace Bga\Games\FirstAscent; ?>' . file_get_contents($utilPath));

    // the fake Game: each stub method exists only if the real Game has a method of that name
    $stubs = [
        'getCollectionFromDB' => <<<'PHP'
    public function getCollectionFromDB(string $sql, bool $bSingleValue = false): array {
        $d = $this->cards_and_tokens; $out = [];
        $rows = function (callable $where) use ($d) { $r = array_filter($d->cards, $where); ksort($r, SORT_NUMERIC); return $r; };
        if (preg_match("/^SELECT card_id, card_type_arg, card_location_arg FROM cards_and_tokens WHERE card_location='(\\w+)'$/", $sql, $m)) {
            foreach ($rows(fn($c) => $c['location'] === $m[1]) as $c) $out[$c['id']] = ['card_id' => $c['id'], 'card_type_arg' => $c['type_arg'], 'card_location_arg' => $c['location_arg']];
            return $out;
        }
        if (preg_match("/^SELECT card_id, card_type_arg FROM cards_and_tokens WHERE card_location='(\\w+)'$/", $sql, $m) && $bSingleValue) {
            foreach ($rows(fn($c) => $c['location'] === $m[1]) as $c) $out[$c['id']] = $c['type_arg'];
            return $out;
        }
        if (preg_match("/^SELECT card_id FROM cards_and_tokens WHERE card_location='(\\w+)'$/", $sql, $m)) {
            foreach ($rows(fn($c) => $c['location'] === $m[1]) as $c) $out[$c['id']] = ['card_id' => $c['id']];
            return $out;
        }
        if (preg_match("/^SELECT card_id, card_type_arg FROM cards_and_tokens WHERE card_type='asset' AND card_location='(\\w+)'$/", $sql, $m) && $bSingleValue) {
            foreach ($rows(fn($c) => $c['type'] === 'asset' && $c['location'] === $m[1]) as $c) $out[$c['id']] = $c['type_arg'];
            return $out;
        }
        if (preg_match("/^SELECT card_id, card_type_arg FROM cards_and_tokens WHERE card_id IN \\(([\\d,]+)\\)$/", $sql, $m)) {
            $ids = explode(',', $m[1]);
            foreach ($rows(fn($c) => in_array($c['id'], $ids, true)) as $c) $out[$c['id']] = ['card_id' => $c['id'], 'card_type_arg' => $c['type_arg']];
            return $out;
        }
        throw new \LogicException("unexpected SQL: $sql");
    }
PHP,
        'getObjectListFromDB' => <<<'PHP'
    public function getObjectListFromDB(string $sql, bool $bUniqueValue = false): array {
        if (preg_match("/^SELECT card_location_arg, card_type_arg, card_id FROM cards_and_tokens WHERE card_location='(\\w+)'$/", $sql, $m)) {
            $r = array_filter($this->cards_and_tokens->cards, fn($c) => $c['location'] === $m[1]); ksort($r, SORT_NUMERIC);
            return array_values(array_map(fn($c) => ['card_location_arg' => $c['location_arg'], 'card_type_arg' => $c['type_arg'], 'card_id' => $c['id']], $r));
        }
        throw new \LogicException("unexpected SQL: $sql");
    }
PHP,
        'getActivePlayerId' => "    public function getActivePlayerId(): string { return \$this->activePlayer; }",
        'getPlayerNameById' => "    public function getPlayerNameById(int \$player_id): string { return \"name\$player_id\"; }",
        'getBgaEnvironment' => "    public static function getBgaEnvironment(): string { return 'studio'; }",
        'updateResourceTracker' => "    function updateResourceTracker(...\$args) { \$this->write('updateResourceTracker', \$args); }",
    ];
    $code = "namespace Bga\\Games\\FirstAscent;\nclass Game extends \\Bga\\GameFramework\\Table {\n    use UtilTrait;\n"
        . "    public \$cards_and_tokens; public \$bga; public \$gamestate; public \$pitches; public \$summit_beta_tokens; public \$shared_objectives;\n"
        . "    public \$asset_cards; public \$climbing_cards; public \$personal_objectives; public \$characters;\n"
        . "    public Model\\Cards \$cardsModel; public Rules\\Drawing \$drawingRules; public Rules\\Portaledge \$portaledgeRules; public string \$activePlayer = ''; public array \$writes = [];\n"
        . "    public function __construct() {\n        require 'material.inc.php';\n"
        . "        \$w = fn(string \$what, array \$args) => \$this->write(\$what, \$args);\n"
        . "        \$this->cards_and_tokens = new \\Bga\\Games\\FirstAscent\\Harness\\FakeDeck(\$w);\n"
        . "        \$this->cards_and_tokens->autoreshuffle_custom = array('asset_deck' => 'discard');\n"
        . "        \$this->cards_and_tokens->autoreshuffle_trigger = array('obj' => \$this, 'method' => 'deckAutoReshuffle');\n"
        . "        \$this->bga = new \\Bga\\Games\\FirstAscent\\Harness\\FakeBga(new \\Bga\\Games\\FirstAscent\\Harness\\FakeGlobals(\$w), new \\Bga\\Games\\FirstAscent\\Harness\\FakeNotify(\$w), new \\Bga\\Games\\FirstAscent\\Harness\\FakeStats(\$w));\n"
        . "        \$this->gamestate = new \\Bga\\Games\\FirstAscent\\Harness\\FakeGamestate(\$w);\n"
        . "        \$this->cardsModel = new Model\\Cards(\$this);\n        \$this->drawingRules = new Rules\\Drawing(\$this);\n        \$this->portaledgeRules = new Rules\\Portaledge(\$this);\n    }\n"
        . "    public function write(string \$what, array \$args): void { \$this->writes[] = [\$what, \$args]; }\n";
    foreach ($stubs as $name => $body) { if (isset($REAL[strtolower($name)])) $code .= $body . "\n"; }
    // the real Game.php methods the cases need
    foreach (['argDrawAssets', 'actConfirmRerack'] as $m) $code .= methodText($gameSrc, $m);
    $code .= "}\n";
    require 'modules/php/Model/Cards.php';
    eval(preg_replace('/^(namespace [^;]+;)/', '$1 use Bga\\GameFramework\\Actions\\Types\\IntArrayParam; use Bga\\GameFramework\\Actions\\Types\\IntParam;', $code));
    require $drawingPath;
    require 'modules/php/Rules/Portaledge.php';

    // ---------- the cases ----------
    $results = []; $fails = 0;
    function check(string $case, bool $ok, string $what): void { global $results, $fails; $results[$case][] = [$ok, $what]; if (!$ok) $fails++; }
    function run(string $case, callable $f): void {
        try { $f($case); } catch (Throwable $t) { check($case, false, 'threw ' . get_class($t) . ': ' . $t->getMessage()); }
    }
    const T = ['gear' => 22, 'face' => 15, 'crack' => 1, 'slab' => 8, 'gear2' => 23, 'face2' => 16, 'crack2' => 2, 'slab2' => 9];
    const A = '2001'; const B = '2002';

    // A game in drawAssets with A active: the Spread (slots 1-4) as given, the asset deck as given (first listed on top),
    // the discard pile as given (first listed at the bottom), A's hand, B's hand, and A's Summit Beta tokens (type args).
    // Returns [game, ids by name]. Names: 's1'..'s4' the Spread, 'd1'.. the deck from the top, 'x1'.. the discard from the
    // bottom, 'a1'.. A's hand, 'b1'.. B's hand, 'tok<type>' A's tokens, 'climb' a climbing card in play.
    function game(array $spread = ['gear', 'face', 'crack', 'slab'], ?array $deck = null, array $discard = ['gear2', 'face2'],
                  array $handA = ['crack'], array $handB = ['slab'], array $tokensA = [], int $x_cards = 3, ?array $climbing = null): array {
        $g = new \Bga\Games\FirstAscent\Game();
        $d = $g->cards_and_tokens; $ids = [];
        $deck ??= array_merge(['crack2', 'slab2', 'face2', 'gear2', 'crack', 'slab', 'face', 'gear'], ['crack2', 'slab2', 'face2', 'gear2']);
        foreach (array_reverse($deck) as $i => $t) $ids['d' . (count($deck) - $i)] = $d->add('asset', T[$t], 'asset_deck');
        foreach ($spread as $i => $t) { $id = $d->add('asset', T[$t], 'the_spread'); $d->cards[$id]['location_arg'] = (string)($i + 1); $ids['s' . ($i + 1)] = $id; }
        foreach ($discard as $i => $t) $ids['x' . ($i + 1)] = $d->add('asset', T[$t], 'discard');
        foreach ($handA as $i => $t) $ids['a' . ($i + 1)] = $d->add('asset', T[$t], A);
        foreach ($handB as $i => $t) $ids['b' . ($i + 1)] = $d->add('asset', T[$t], B);
        $tracker = [A => [], B => []];
        foreach ($tokensA as $i => $type) { $id = $d->add('summit_beta', $type, A); $ids["tok$type"] = $id; $tracker[A][$i + 1] = $id; }
        foreach ([3, 5] as $type) $d->add('summit_beta', $type, 'summit_beta_supply');
        $ident = []; $tident = [];
        foreach ($d->cards as $c) { if ($c['type'] === 'asset') $ident[$c['id']] = $c['type_arg']; else $tident[$c['id']] = $c['type_arg']; }
        $g->setGlobalVariable('asset_identifier', $ident);
        $g->setGlobalVariable('token_identifier', $tident);
        $g->setGlobalVariable('hand_token_tracker', $tracker);
        $g->setGlobalVariable('resource_tracker', [A => ['water' => 3], B => ['water' => 3]]);
        $g->setGlobalVariable('rerack_1', []);
        $g->setGlobalVariable('x_cards', $x_cards);
        $g->setGlobalVariable('phase', 'Rerack');
        $g->setGlobalVariable('deck_reshuffle', false);
        if ($climbing !== null) { $ids['climb'] = $d->add('climbing', 57, 'in_play'); $climbing['id'] = $ids['climb']; }
        $g->setGlobalVariable('climbing_card_info', $climbing ?? []);
        $g->activePlayer = A;
        $g->writes = [];
        return [$g, $ids];
    }
    function draw(\Bga\Games\FirstAscent\Game $g, int $deck, array $spreadIds = [], array $slots = [], bool $simul = false): void {
        $g->drawingRules->confirmAssets((int)A, $deck, array_map('intval', $spreadIds), array_map('intval', $slots), $simul);
    }
    function slotOf(\Bga\Games\FirstAscent\Game $g, string $id): int { return (int)$g->cards_and_tokens->cards[$id]['location_arg']; }
    function notif(\Bga\Games\FirstAscent\Game $g, string $name): ?array {
        foreach ($g->writes as [$what, $args]) if ($what === 'notify.all' && $args[0] === $name) return $args; return null;
    }
    function nextStates(\Bga\Games\FirstAscent\Game $g): array {
        return array_values(array_map(fn($w) => $w[1][0], array_filter($g->writes, fn($w) => $w[0] === 'gamestate.nextState')));
    }
    function wroteGlobal(\Bga\Games\FirstAscent\Game $g, string $name): bool {
        foreach ($g->writes as [$what, $args]) if ($what === 'globals.set' && $args[0] === $name) return true; return false;
    }
    function valid(string $case, \Bga\Games\FirstAscent\Game $g, int $handBefore, int $n, array $wantStates): void {
        check($case, count($g->cards_and_tokens->order(A)) - $handBefore === $n, "A's hand grew by $n: " . (count($g->cards_and_tokens->order(A)) - $handBefore));
        check($case, nextStates($g) === $wantStates, 'transitions ' . json_encode(nextStates($g)) . ', expected ' . json_encode($wantStates));
        check($case, count($g->cards_and_tokens->order('the_spread')) === 4, 'four cards on the Spread');
        check($case, notif($g, 'confirmAssets') !== null, 'one confirmAssets notification');
    }
    function assets(\Bga\Games\FirstAscent\Game $g, string $who): int {
        return count(array_filter($g->cards_and_tokens->order($who), fn($id) => $g->cards_and_tokens->cards[$id]['type'] === 'asset'));
    }

    // H1: valid draws pass
    run('H1 deck only (3)', function ($c) {
        [$g] = game(); $h = assets($g, A); draw($g, 3);
        valid($c, $g, $h, 3, ['nextDraw']);
    });
    run('H1 Spread only (3)', function ($c) {
        [$g, $i] = game(); $h = assets($g, A); draw($g, 0, [$i['s1'], $i['s3'], $i['s4']], [1, 3, 4]);
        valid($c, $g, $h, 3, ['nextDraw']);
        check($c, array_intersect([$i['s1'], $i['s3'], $i['s4']], $g->cards_and_tokens->order(A)) == [$i['s1'], $i['s3'], $i['s4']], 'the three Spread cards in A\'s hand');
    });
    run('H1 mixed (1 Spread, 2 deck)', function ($c) {
        [$g, $i] = game(); $h = assets($g, A); draw($g, 2, [$i['s2']], [2]);
        valid($c, $g, $h, 3, ['nextDraw']);
    });
    run('H1 a Rack Up count (8: 2 Spread, 6 deck)', function ($c) {
        [$g, $i] = game(x_cards: 8); $h = assets($g, A); draw($g, 6, [$i['s4'], $i['s1']], [4, 1]);
        valid($c, $g, $h, 8, ['nextDraw']);
    });
    run('H1 spread_draw (1 from the Spread, card 57)', function ($c) {
        [$g, $i] = game(climbing: ['spread_draw' => true]); $h = assets($g, A); draw($g, 0, [$i['s3']], [3]);
        valid($c, $g, $h, 1, ['nextClimb']);
        check($c, $g->cards_and_tokens->cards[$i['climb']]['location'] === 'climbing_discard', 'the Climbing Card discarded');
    });
    run('H1 Simul Climb (3) in climbOrRest', function ($c) {
        [$g, $i] = game(tokensA: [7]); $g->gamestate->name = 'climbOrRest'; $h = assets($g, A); draw($g, 1, [$i['s1'], $i['s2']], [1, 2], true);
        valid($c, $g, $h, 3, []);
        check($c, $g->cards_and_tokens->cards[$i['tok7']]['location'] === 'summit_beta_discard', 'Simul Climb on the Used pile');
        check($c, $g->getGlobalVariable('hand_token_tracker', true)[A] === [], "A's token tracker emptied");
    });
    run('H1 Simul Climb with deck cards during card 57\'s Spread draw (decision 8 as amended)', function ($c) {
        [$g, $i] = game(tokensA: [7], climbing: ['spread_draw' => true]); $h = assets($g, A); draw($g, 3, [], [], true);
        valid($c, $g, $h, 3, []);
        check($c, $g->getGlobalVariable('climbing_card_info', true)['spread_draw'] ?? null, 'the Spread draw still owed');
    });

    // H2: each refusal of decision 8, before any write
    function refused(string $case, array $setup, callable $act, string $param): void {
        [$g, $i] = $setup;
        $before = [$g->cards_and_tokens->cards, $g->bga->globals->values];
        try { $act($g, $i); check($case, false, 'accepted'); }
        catch (\Bga\GameFramework\SystemException $e) { check($case, $e->getMessage() === "Bad value for: $param", 'refused: ' . $e->getMessage() . " (expected Bad value for: $param)"); }
        check($case, $g->writes === [], 'no write before the refusal: ' . json_encode(array_column($g->writes, 0)));
        check($case, [$g->cards_and_tokens->cards, $g->bga->globals->values] === $before, 'the Deck and the globals unchanged');
    }
    run('H2 a draw outside drawAssets', fn($c) => refused($c, (function () { $s = game(); $s[0]->gamestate->name = 'climbOrRest'; return $s; })(), fn($g) => draw($g, 3), 'simul_climb'));
    run('H2 the wrong count (2 of 3)', fn($c) => refused($c, game(), fn($g, $i) => draw($g, 1, [$i['s1']], [1]), 'deck_assets'));
    run('H2 the wrong count (4 of 3)', fn($c) => refused($c, game(), fn($g, $i) => draw($g, 4), 'deck_assets'));
    run('H2 the wrong count with Simul Climb (2)', fn($c) => refused($c, game(tokensA: [7]), fn($g, $i) => draw($g, 2, [], [], true), 'deck_assets'));
    run('H2 a deck card in a spread_draw', fn($c) => refused($c, game(climbing: ['spread_draw' => true]), fn($g) => draw($g, 1), 'deck_assets'));
    run('H2 a Spread id repeated', fn($c) => refused($c, game(), fn($g, $i) => draw($g, 1, [$i['s2'], $i['s2']], [2, 2]), 'spread_assets'));
    run('H2 an id not on the Spread (a discard card)', fn($c) => refused($c, game(), fn($g, $i) => draw($g, 2, [$i['x1']], [1]), 'spread_assets'));
    run('H2 an id not on the Spread (a hand card)', fn($c) => refused($c, game(), fn($g, $i) => draw($g, 2, [$i['b1']], [1]), 'spread_assets'));
    run('H2 a slot missing', fn($c) => refused($c, game(), fn($g, $i) => draw($g, 1, [$i['s1'], $i['s2']], [1]), 'spread_slots'));
    run('H2 a slot too many', fn($c) => refused($c, game(), fn($g, $i) => draw($g, 2, [$i['s1']], [1, 2]), 'spread_slots'));
    run('H2 a slot not the card\'s', fn($c) => refused($c, game(), fn($g, $i) => draw($g, 2, [$i['s1']], [3]), 'spread_slots'));
    run('H2 Simul Climb without the token', fn($c) => refused($c, game(tokensA: [3]), fn($g, $i) => draw($g, 3, [], [], true), 'simul_climb'));

    // H3: B8: Simul Climb in the Rerack draw of a player who must draw 1 leaves rerack_1 and x_cards; the draw of 1 then
    // passes and runs the bookkeeping
    run('H3 B8', function ($c) {
        [$g, $i] = game(tokensA: [7], x_cards: 1); $g->setGlobalVariable('rerack_1', [A]); $g->writes = [];
        $h = assets($g, A);
        draw($g, 3, [], [], true);
        check($c, $g->getGlobalVariable('rerack_1', true) === [A], 'after Simul Climb: rerack_1 ' . json_encode($g->getGlobalVariable('rerack_1', true)));
        check($c, $g->getGlobalVariable('x_cards') === 1, 'after Simul Climb: x_cards ' . json_encode($g->getGlobalVariable('x_cards')));
        check($c, $g->argDrawAssets()['x_cards'] === 1, 'argDrawAssets still offers 1');
        check($c, nextStates($g) === [], 'no transition after Simul Climb');
        $g->writes = [];
        draw($g, 1);
        check($c, assets($g, A) - $h === 4, 'A drew 3, then 1: ' . (assets($g, A) - $h));
        check($c, $g->getGlobalVariable('rerack_1', true) === [], 'after the draw: rerack_1 ' . json_encode($g->getGlobalVariable('rerack_1', true)));
        check($c, $g->getGlobalVariable('x_cards') === 3, 'after the draw: x_cards ' . json_encode($g->getGlobalVariable('x_cards')));
        check($c, nextStates($g) === ['nextDraw'], 'transitions ' . json_encode(nextStates($g)));
    });

    // H4: the 4-of-a-kind loop, unchanged: the last removed card on top of the discard pile
    run('H4 one pass, the replaced card on top', function ($c) {
        // the Spread Gear, Gear, Gear, Face; A takes the Face (slot 4) and 2 Spread... Spread only: A takes the Face alone,
        // x_cards 1; the refill draws a Gear (4 of a kind), which goes on top of the discard, and a Crack replaces it
        [$g, $i] = game(['gear', 'gear2', 'gear', 'face'], ['gear', 'crack', 'slab', 'face2'], x_cards: 1);
        draw($g, 0, [$i['s4']], [4]);
        $n = notif($g, 'confirmAssets');
        $disc = $g->cards_and_tokens->order('discard');
        check($c, $n[2]['monochrome'] === 1, 'one pass: ' . $n[2]['monochrome']);
        check($c, end($disc) === $i['d1'], 'the Gear on top of the discard pile: ' . json_encode($disc) . ', d1 ' . $i['d1']);
        check($c, $g->cards_and_tokens->cards[$i['d2']]['location'] === 'the_spread' && slotOf($g, $i['d2']) === 4, 'the Crack in slot 4');
        check($c, $n[2]['asset_discard_top_card']['id'] === $i['d1'], 'the payload\'s discard top is the Gear');
        check($c, $n[2]['_private'][A]->args['asset_discard_top_card']['id'] === $i['d1'], 'the private payload\'s discard top is the Gear');
        check($c, $g->cardsModel->checkSpread() === true, 'the Spread is not 4 of a kind');
    });
    run('H4 three passes, the last removed card on top', function ($c) {
        // the deck gives Gear, Gear, Gear, then a Face: L (d1), R1 (d2), R2 (d3) go to the discard pile, R3 (d4) stays
        [$g, $i] = game(['gear', 'gear2', 'gear', 'face'], ['gear', 'gear2', 'gear', 'face2', 'slab'], x_cards: 1);
        draw($g, 0, [$i['s4']], [4]);
        $n = notif($g, 'confirmAssets');
        $disc = $g->cards_and_tokens->order('discard');
        check($c, $n[2]['monochrome'] === 3, 'three passes: ' . $n[2]['monochrome']);
        check($c, array_slice($disc, -3) === [$i['d2'], $i['d1'], $i['d3']], 'the discard pile\'s top three, bottom to top, R1 L R2: ' . json_encode(array_slice($disc, -3)) . ' (d1 ' . $i['d1'] . ', d2 ' . $i['d2'] . ', d3 ' . $i['d3'] . ')');
        check($c, $g->cards_and_tokens->cards[$i['d4']]['location'] === 'the_spread' && slotOf($g, $i['d4']) === 4, 'the Face in slot 4');
        check($c, $n[2]['asset_discard_top_card']['id'] === $i['d3'], 'the payload\'s discard top is R2');
    });

    // H5: the Portaledge draw: when the discard pile's top card goes to the Portaledge, the card put on top is in the
    // discard pile, never one from a hand or the deck, even with a stale asset_discard global
    run('H5 the refill\'s playCard', function ($c) {
        // discard bottom to top: Face, Slab, Gear(x3) on top; porta gear holds 1 card; A refills it
        [$g, $i] = game(deck: ['gear', 'gear2', 'gear', 'gear2', 'gear', 'gear2', 'crack'], discard: ['face', 'slab', 'gear2']);
        $d = $g->cards_and_tokens;
        $last = $d->add('asset', 24, 'portagear');
        $ident = $g->getGlobalVariable('asset_identifier', true); $ident[$last] = '24'; $g->setGlobalVariable('asset_identifier', $ident);
        $g->setGlobalVariable('refill_portaledge', []);
        // the mirror as a drift leaves it: B's hand card and a deck card listed, ahead of the real pile
        $g->setGlobalVariable('asset_discard', [$i['b1'] => '8', $i['d1'] => '2', $i['x1'] => '15', $i['x2'] => '8', $i['x3'] => '23']);
        $handB = $d->order(B); $deckBefore = $d->order('asset_deck'); $discBefore = $d->order('discard');
        $g->writes = [];
        $drawn = $g->portaledgeRules->draw(A, 'gear', 1, [$last => ['card_id' => $last]]);
        $disc = $d->order('discard');
        check($c, $d->order(B) === $handB, "B's hand unchanged: " . json_encode($d->order(B)) . ', was ' . json_encode($handB));
        check($c, end($disc) !== false && in_array(end($disc), [$i['x1'], $i['x2']], true), 'the new top was in the discard pile: ' . json_encode($disc));
        check($c, end($disc) === $i['x1'], 'the first discard card not refilled (by id) on top: ' . json_encode($disc));
        check($c, $d->cards[$i['x3']]['location'] === 'portagear', 'the old top went to the Portaledge');
        check($c, !in_array($i['d1'], $disc, true), 'no deck card in the discard pile');
        check($c, $drawn !== null && $d->cards[$drawn['id']]['location'] === A, 'A drew from the Portaledge');
        check($c, !wroteGlobal($g, 'asset_discard'), 'the asset_discard global not written');
    });

    // H6: discard() equals the discard location after a 4-of-a-kind replacement, a Rerack token take and an auto-reshuffle
    function discardMatches(string $c, \Bga\Games\FirstAscent\Game $g, string $after): void {
        $loc = $g->cards_and_tokens->order('discard'); sort($loc, SORT_NUMERIC);
        $model = array_map('strval', array_keys($g->cardsModel->discard()));
        check($c, $model === $loc, "$after: discard() " . json_encode($model) . ', the location ' . json_encode($loc));
        $types = array_map(fn($id) => $g->cards_and_tokens->cards[$id]['type_arg'], $loc);
        check($c, array_values($g->cardsModel->discard()) === $types, "$after: card id => type arg");
        check($c, !wroteGlobal($g, 'asset_discard'), "$after: the asset_discard global not written");
    }
    run('H6 after a 4-of-a-kind replacement', function ($c) {
        [$g, $i] = game(['gear', 'gear2', 'gear', 'face'], ['gear', 'crack', 'slab'], x_cards: 1);
        draw($g, 0, [$i['s4']], [4]);
        discardMatches($c, $g, 'the replacement');
        check($c, in_array($i['d1'], array_map('strval', array_keys($g->cardsModel->discard())), true), 'the replaced Gear in discard()');
    });
    run('H6 after a Rerack token take', function ($c) {
        [$g, $i] = game(discard: ['gear2', 'face2', 'slab'], tokensA: [1]);
        $g->actConfirmRerack([(int)$i['x1'], (int)$i['x3']]);
        discardMatches($c, $g, 'the Rerack');
        check($c, array_map('strval', array_keys($g->cardsModel->discard())) === [$i['x2']], 'only the Face left');
    });
    run('H6 after an auto-reshuffle (debug_thinAssetDeck)', function ($c) {
        [$g, $i] = game();
        $g->debug_thinAssetDeck(1);
        check($c, $g->cards_and_tokens->order('asset_deck') === [$i['d1']], 'debug_thinAssetDeck(1) kept the top card: ' . json_encode($g->cards_and_tokens->order('asset_deck')));
        check($c, count($g->cards_and_tokens->order('discard')) === 2 + 11, 'the other 11 on the discard pile');
        discardMatches($c, $g, 'the thinning');
        $g->writes = [];
        draw($g, 3);
        $n = notif($g, 'confirmAssets');
        check($c, $n[2]['deck_reshuffle'] === true, 'the payload carries deck_reshuffle');
        check($c, $g->getGlobalVariable('deck_reshuffle') === false, 'the flag reset after the draw');
        check($c, $n[2]['asset_discard_top_card'] === null, 'the discard pile empty after the reshuffle');
        discardMatches($c, $g, 'the reshuffle');
        check($c, count($g->cards_and_tokens->order('asset_deck')) === 13 - 2, 'the deck holds the other 11 (1 drawn before the reshuffle, 2 after)');
    });
    run('H6 debug_thinAssetDeck refuses a number out of range', function ($c) {
        [$g] = game();
        foreach ([-1, 12, 99] as $n) {
            try { $g->debug_thinAssetDeck($n); check($c, false, "$n accepted"); }
            catch (\Bga\GameFramework\VisibleSystemException $e) { check($c, $g->writes === [], "$n refused before any write"); }
        }
    });

    // ---------- the summary ----------
    $passed = 0;
    foreach ($results as $case => $checks) {
        $ok = !in_array(false, array_column($checks, 0), true);
        if ($ok) $passed++;
        echo ($ok ? 'PASS ' : 'FAIL ') . $case . "\n";
        foreach ($checks as [$c, $what]) if (!$c) echo "     - $what\n";
    }
    echo ($fails ? 'FAIL' : 'PASS') . ' ' . $passed . '/' . count($results) . " cases (Drawing: $drawingPath, UtilTrait: $utilPath)\n";
    exit($fails ? 1 : 0);
}
