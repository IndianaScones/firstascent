<?php
/*
 * Climbing harness (P5.6 gate 1; MIGRATION_PLAN.md P5.6).
 *
 * Runs the real server code: Game.php with its real UtilTrait, models, services and State classes, on a fake framework
 * (namespaces Bga\GameFramework and Harness below): the tables behind the SQL the game sends, the Deck, globals that go
 * through JSON as bga->globals' do, and a recorder of every write, notification, statistic and state change. The fake Table
 * has only methods that the framework's Table has (_ide_helper.php), and every game starts with the real setupNewGame. Any
 * PHP warning or notice fails the case.
 *
 * The expected costs, payments and missing Assets come from a second calculation, written here from RULES.md (section
 * "the second calculation"), which shares no code and no method with Rules\ClimbCost.
 *
 * Usage (CLI only, from the repo root):
 *   php misc/tests/climbing.php [--climbing=path] [--cost=path] [--game=path] [--only=K3] [--holdings=200000] [--json=path]
 * --climbing, --cost and --game run another file (a mutant) against the same cases. --only runs the cases whose name starts
 * with it. --json writes K2's cases to a file, for the client's harness (P5.6 gate 2), and runs nothing else.
 * Exit code 0 when every case passes, 1 otherwise.
 */

namespace Bga\GameFramework {
    class SystemException extends \Exception {}
    class UserException extends \Exception {}
    class VisibleSystemException extends \Exception {}
    class NotificationMessage { public function __construct(public string $message = '', public array $args = []) {} }
    enum StateType: string { case ACTIVE_PLAYER = 'activeplayer'; case MULTIPLE_ACTIVE_PLAYER = 'multipleactiveplayer'; case GAME = 'game'; case MANAGER = 'manager'; }

    // Each method exists in the framework's Table too (checked below); the DB methods are static there as well.
    #[\AllowDynamicProperties]
    abstract class Table {
        public $bga; public $gamestate; public $tableOptions; public $cards_and_tokens;
        public array $writes = []; public array $db = ['player' => [], 'board' => []];
        public string $activePlayer = ''; public static ?Table $current = null; public static string $environment = 'studio';
        private static array $where = [];
        public function __construct() {
            self::$current = $this; $w = fn(string $what, array $args) => $this->writes[] = [$what, $args];
            $this->bga = new \Harness\FakeBga($w); $this->gamestate = new \Harness\FakeGamestate($this, $w);
            $this->tableOptions = new class { public function isRealTime(): bool { return true; } };
        }
        public function initGameStateLabels(array $labels): void {}
        final public static function DbQuery(string $sql): bool {
            $t = self::$current; $t->writes[] = ['DbQuery', [$sql]];
            if (preg_match('/^INSERT INTO player \((.*?)\) VALUES (.*)$/s', $sql, $m)) {
                preg_match_all("/\\('(\\d+)','(\\w*)','(\\w*)','([^']*)','([^']*)'\\)/", $m[2], $rows, PREG_SET_ORDER);
                foreach ($rows as $i => $r) $t->db['player'][$r[1]] = ['player_id' => $r[1], 'player_no' => (string)($i + 1), 'player_color' => $r[2], 'player_name' => $r[4], 'player_score' => '0', 'character' => null];
            } elseif (preg_match('/^INSERT INTO board/', $sql)) {
                preg_match_all("/\\('(\\d+)','(\\d+)'\\)/", $sql, $rows, PREG_SET_ORDER); foreach ($rows as $r) $t->db['board'][(int)$r[1]] = ['pitch_location' => $r[1], 'pitch_id' => $r[2]]; ksort($t->db['board']);
            } elseif (preg_match("/^UPDATE player SET `character`='(\\d+)', player_color='(\\w+)' WHERE player_id='(\\d+)'$/", $sql, $m)) {
                $t->db['player'][$m[3]]['character'] = $m[1]; $t->db['player'][$m[3]]['player_color'] = $m[2];
            } else throw new \LogicException("unexpected SQL: $sql");
            return true;
        }
        // SELECT columns [aliases] FROM one table [WHERE =, IN, AND, OR] [ORDER BY pitch_location]; strings, as mysqli gives them
        private static function rows(string $sql): array {
            $sql = str_replace('`', '', trim(preg_replace('/\s+/', ' ', $sql)));
            if (!preg_match('/^SELECT (.+?) FROM (player|board|cards_and_tokens)(?: WHERE (.+?))?(?: ORDER BY pitch_location)?$/', $sql, $m)) throw new \LogicException("unexpected SQL: $sql");
            $t = self::$current;
            if ($m[2] === 'cards_and_tokens') { $all = []; foreach ($t->cards_and_tokens->cards as $c) $all[$c['id']] = ['card_id' => $c['id'], 'card_type' => $c['type'], 'card_type_arg' => $c['type_arg'], 'card_location' => $c['location'], 'card_location_arg' => $c['location_arg']]; ksort($all); }
            else $all = $t->db[$m[2]];
            $cond = $m[3] ?? '';
            self::$where[$cond] ??= eval('return fn($r) => ' . ($cond === '' ? 'true' : strtr(preg_replace_callback("/(\\w+) ?(?:= ?'([^']*)'|IN \\(([\\d,']+)\\))/", fn($x) => isset($x[3]) ? "in_array(\$r['$x[1]'], explode(',', \"" . str_replace("'", '', $x[3]) . '"))' : "strcasecmp((string)\$r['$x[1]'], '$x[2]') === 0", $cond), [' AND ' => ' && ', ' OR ' => ' || '])) . ';');
            $out = [];
            foreach (array_filter($all, self::$where[$cond]) as $r) { $row = []; foreach (explode(',', $m[1]) as $col) { [$c, $as] = explode(' ', trim($col)) + [1 => null]; $row[$as ?? $c] = $r[$c]; } $out[] = $row; }
            return $out;
        }
        final public static function getCollectionFromDB(string $sql, bool $bSingleValue = false): array { $out = []; foreach (self::rows($sql) as $r) { $v = array_values($r); $out[$v[0]] = $bSingleValue ? $v[1] : $r; } return $out; }
        final public static function getObjectListFromDB(string $sql, bool $bUniqueValue = false): array { $r = self::rows($sql); return $bUniqueValue ? array_map(fn($x) => array_values($x)[0], $r) : $r; }
        final public static function getUniqueValueFromDB(string $sql): mixed { $r = self::rows($sql); if (count($r) > 1) throw new \LogicException('Expected unique value but got multiple rows: ' . $sql); return $r ? array_values($r[0])[0] : null; } // two rows: BGA throws
        final public function getActivePlayerId(): string { return $this->activePlayer; }
        final public function getCurrentPlayerId(bool $bReturnNullIfNotLogged = false): string { return $this->activePlayer; }
        private function turn(int $playerId, int $step): int { $ids = array_keys($this->db['player']); return (int)$ids[(array_search($playerId, $ids) + $step + count($ids)) % count($ids)]; }
        final public function getPlayerAfter(int $playerId): int { return $this->turn($playerId, 1); }
        final public function getPlayerBefore(int $playerId): int { return $this->turn($playerId, -1); }
        final public function activeNextPlayer(): int { return (int)($this->activePlayer = (string)$this->turn((int)$this->activePlayer, 1)); }
        final public function activePrevPlayer(): int { return (int)($this->activePlayer = (string)$this->turn((int)$this->activePlayer, -1)); }
        final public function getPlayersNumber(): int { return count($this->db['player']); }
        final public function loadPlayersBasicInfos(): array { return array_map(fn($p) => $p + ['player_zombie' => 0], $this->db['player']); }
        final public function reloadPlayersBasicInfos(): void {}
        final public function reattributeColorsBasedOnPreferences(array $players, array $colors): void {}
        final public function getPlayerNameById(int $player_id): string { return $this->db['player'][$player_id]['player_name']; }
        final public function getGameinfos(): array { return ['player_colors' => ['ff0000', '008000', '0000ff', 'ffa500', '773300']]; }
        final public static function getBgaEnvironment(): string { return self::$environment; }
        final public function giveExtraTime(int $playerId, ?int $specificTime = null): void { $this->writes[] = ['giveExtraTime', [$playerId]]; }
        final public function undoRestorePoint(): void { $this->writes[] = ['undoRestorePoint', []]; }
        final public function undoSavepoint(): void { $this->writes[] = ['undoSavepoint', [json_encode($this->bga->globals->values['risk_it'] ?? null)]]; }
    }
}
namespace Bga\GameFramework\States {
    #[\Attribute] class PossibleAction {}
    abstract class GameState {
        public array $config; public $bga; public $gamestate;
        public function __construct($game, int $id, \Bga\GameFramework\StateType $type, ?string $name = null, string $description = '', string $descriptionMyTurn = '', array $transitions = [], bool $updateGameProgression = false, ?int $initialPrivate = null) {
            $this->config = ['id' => $id, 'type' => $type, 'name' => $name, 'transitions' => $transitions]; $this->bga = $game->bga; $this->gamestate = $game->gamestate;
        }
    }
}
namespace Bga\GameFramework\Actions { #[\Attribute] class Debug { public function __construct(mixed ...$args) {} } #[\Attribute] class CheckAction { public function __construct(mixed ...$args) {} } }
namespace Bga\GameFramework\Actions\Types {
    #[\Attribute] class IntParam { public function __construct(mixed ...$args) {} }
    #[\Attribute] class IntArrayParam { public function __construct(mixed ...$args) {} }
    #[\Attribute] class StringParam { public function __construct(mixed ...$args) {} }
}

namespace Harness {
    // The cards_and_tokens Deck, as portaledge.php's: a location's top card has the highest location_arg, and names compare without case
    class FakeDeck {
        public array $cards = []; public $autoreshuffle = false; public array $autoreshuffle_custom = []; public $autoreshuffle_trigger = null;
        public function __construct(private \Closure $write) {}
        public function createCards(array $cards, string $location = 'deck', ?int $location_arg = null): void {
            foreach ($cards as $c) for ($i = 0; $i < $c['nbr']; $i++) { $id = (string)(count($this->cards) + 1); $this->cards[$id] = ['id' => $id, 'type' => (string)$c['type'], 'type_arg' => (string)$c['type_arg'], 'location' => $location, 'location_arg' => $id]; }
        }
        private function in(string $location): array { $out = []; foreach ($this->cards as $c) if (strcasecmp($c['location'], $location) === 0) $out[$c['id']] = (int)$c['location_arg']; return $out; }
        public function order(string $location): array { $in = $this->in($location); $ids = array_keys($in); array_multisort(array_values($in), SORT_ASC, $ids, SORT_ASC, $ids); return array_map('strval', $ids); }
        public function getCard(int $card_id): ?array { return $this->cards[(string)$card_id] ?? null; }
        public function getCardOnTop(string $location): ?array { $o = $this->order($location); return $o ? $this->cards[end($o)] : null; }
        public function getCardsOnTop(int $nbr, string $location): ?array { return array_map(fn($id) => $this->cards[$id], array_slice(array_reverse($this->order($location)), 0, $nbr)); }
        public function getCardsInLocation(string|array $location, ?int $location_arg = null, ?string $order_by = null): array { $out = []; foreach ($this->order((string)$location) as $id) $out[$id] = $this->cards[$id]; return $out; }
        public function getCardsOfType(mixed $type, ?int $type_arg = null): array { return array_filter($this->cards, fn($c) => $c['type'] === $type && ($type_arg === null || $c['type_arg'] === (string)$type_arg)); }
        public function pickCardForLocation(string $from_location, string $to_location, int $location_arg = 0): ?array {
            $c = $this->getCardOnTop($from_location);
            if ($c === null && isset($this->autoreshuffle_custom[$from_location])) {
                foreach ($this->order($this->autoreshuffle_custom[$from_location]) as $id) $this->moveCard((int)$id, $from_location);
                $this->shuffle($from_location); [$obj, $method] = array_values($this->autoreshuffle_trigger); $obj->$method();
                $c = $this->getCardOnTop($from_location);
            }
            if ($c === null) return null;
            $this->moveCard((int)$c['id'], $to_location, $location_arg);
            return $this->cards[$c['id']];
        }
        public function pickCardsForLocation(int $nbr, string $from_location, string $to_location, int $location_arg = 0, bool $no_deck_reform = false): ?array { $out = []; for ($i = 0; $i < $nbr; $i++) if ($c = $this->pickCardForLocation($from_location, $to_location, $location_arg)) $out[$c['id']] = $c; return $out; }
        private function put(int $id, string $location, int $arg): void { $this->cards[(string)$id]['location'] = $location; $this->cards[(string)$id]['location_arg'] = (string)$arg; }
        public function moveCard(int $card_id, string $location, int $location_arg = 0): void { ($this->write)('deck.moveCard', [$card_id, $location, $location_arg]); $this->put($card_id, $location, $location_arg); }
        public function moveCards(array $cards, string $location, int $location_arg = 0): void { foreach ($cards as $id) $this->moveCard((int)$id, $location, $location_arg); }
        public function moveAllCardsInLocation(?string $from_location, ?string $to_location, ?int $from_location_arg = null, int $to_location_arg = 0): void { foreach ($this->order($from_location) as $id) $this->moveCard((int)$id, $to_location, $to_location_arg); }
        public function insertCardOnExtremePosition(int $card_id, string $location, bool $bOnTop): void {
            ($this->write)('deck.insertCardOnExtremePosition', [$card_id, $location, $bOnTop]);
            $in = $this->in($location) ?: [0]; $this->put($card_id, $location, $bOnTop ? max($in) + 1 : min($in) - 1);
        }
        public function playCard(int $card_id): void { $this->insertCardOnExtremePosition($card_id, 'discard', true); }
        public function shuffle(string $location): void { ($this->write)('deck.shuffle', [$location]); $o = $this->order($location); shuffle($o); foreach ($o as $i => $id) $this->cards[$id]['location_arg'] = (string)($i + 1); }
    }
    class FakeGlobals {
        public array $values = [];
        public function __construct(private \Closure $write) {}
        public function get(string $name): mixed { return $this->values[$name] ?? null; }
        public function has(string $name): bool { return isset($this->values[$name]); }
        public function delete(string $name): void { ($this->write)('globals.delete', [$name]); unset($this->values[$name]); }
        public function set(string $name, mixed $value): void { $this->values[$name] = json_decode(json_encode($value), true); ($this->write)('globals.set', [$name, $this->values[$name]]); }
    }
    class FakeNotify {
        public function __construct(private \Closure $write) {}
        public function all(string $notifName, mixed $message = '', array $args = []): void { ($this->write)('notify.all', [$notifName, $message, $args]); }
        public function player(int $playerIdOrNo, string $notifName, mixed $message = '', array $args = []): void { ($this->write)('notify.player', [$playerIdOrNo, $notifName, $message, $args]); }
    }
    class FakeStats {
        public array $values = [];
        public function __construct(private \Closure $write, private string $name) {}
        public function init(string|array $nameOrNames, int|float|bool $value, bool $updateTableStat = false): void {}
        public function set(string $name, int|float|bool $value, int $player_id): void { ($this->write)("$this->name.set", [$name, $value, $player_id]); $this->values[$player_id][$name] = $value; }
        public function inc(string $name, int|float $delta, int $player_id = 0, bool $updateTableStat = false): void { ($this->write)("$this->name.inc", [$name, $delta, $player_id]); $this->values[$player_id][$name] = ($this->values[$player_id][$name] ?? 0) + $delta; }
    }
    class FakeCounter {
        public array $values = [];
        public function __construct(private \Closure $write, private string $name) {}
        public function inc(int $playerIdOrNo, int $inc, ?\Bga\GameFramework\NotificationMessage $message = null): int { ($this->write)("$this->name.inc", [$playerIdOrNo, $inc]); return $this->values[$playerIdOrNo] = ($this->values[$playerIdOrNo] ?? 0) + $inc; }
    }
    class FakeBga {
        public $globals; public $notify; public $playerStats; public $tableStats; public $playerScore; public $playerScoreAux; public $deckFactory;
        public function __construct(\Closure $w) {
            $this->globals = new FakeGlobals($w); $this->notify = new FakeNotify($w); $this->playerStats = new FakeStats($w, 'playerStats'); $this->tableStats = new FakeStats($w, 'tableStats');
            $this->playerScore = new FakeCounter($w, 'playerScore'); $this->playerScoreAux = new FakeCounter($w, 'playerScoreAux');
            $this->deckFactory = new class($w) { public function __construct(private \Closure $w) {} public function createDeck(string $table): FakeDeck { return new FakeDeck($this->w); } };
        }
    }
    // $drive true: nextState enters the next state through the real State classes, as the framework does; false: it is only recorded
    class FakeGamestate {
        public string $name = 'characterSelection'; public bool $drive = false; public static array $states = [];
        public function __construct(private $game, private \Closure $write) {}
        public function classes(): array {
            if (!isset(self::$states[spl_object_id($this)])) { self::$states = [spl_object_id($this) => []]; foreach (glob('modules/php/States/*.php') as $f) { $c = 'Bga\\Games\\FirstAscent\\States\\' . basename($f, '.php'); $s = new $c($this->game); self::$states[spl_object_id($this)][$s->config['id']] = $s; } }
            return self::$states[spl_object_id($this)];
        }
        public function class(): object { foreach ($this->classes() as $s) if ($s->config['name'] === $this->name) return $s; throw new \LogicException("no state {$this->name}"); }
        public function nextState(string $transition = ''): void {
            ($this->write)('gamestate.nextState', [$transition]);
            if (!$this->drive) return;
            $to = $this->class()->config['transitions'][$transition] ?? throw new \LogicException("no transition $transition from {$this->name}");
            $this->jumpToState($to);
        }
        public function jumpToState(int $id): void { if ($id === 99) { $this->name = 'gameEnd'; return; } $s = $this->classes()[$id]; $this->name = $s->config['name']; if (method_exists($s, 'onEnteringState')) $s->onEnteringState(); }
        public function changeActivePlayer(int $player_id): void { ($this->write)('gamestate.changeActivePlayer', [$player_id]); $this->game->activePlayer = (string)$player_id; }
        public function state(): array { return ['name' => $this->name]; }
        public function getCurrentMainState(): object { return (object)['name' => $this->name]; }
        public array $multi = [];
        public function setPlayersMultiactive(array $players, string $next_state, bool $bExclusive = false): bool { $this->multi = array_map('strval', $players); if (!$players) { $this->nextState($next_state); return true; } return false; }
        public function setPlayerNonMultiactive(int $player, string $next_state): bool { $this->multi = array_diff($this->multi, [(string)$player]); if (!$this->multi) { $this->nextState($next_state); return true; } return false; }
    }
}

namespace {
    if (PHP_SAPI !== 'cli') { exit; }
    ini_set('memory_limit', '1G');
    function clienttranslate(string $s): string { return $s; }
    function totranslate(string $s): string { return $s; }
    function bga_rand(int $a, int $b): int { return mt_rand($a, $b); }
    set_error_handler(function (int $no, string $str, string $file, int $line) { if (!(error_reporting() & $no)) return false; throw new ErrorException("$str ($file:$line)", 0, $no, $file, $line); });
    $opts = getopt('', ['climbing:', 'cost:', 'game:', 'only:', 'holdings:', 'json:', 'part:']);
    $files = array_filter(['Rules\\Climbing' => $opts['climbing'] ?? null, 'Rules\\ClimbCost' => $opts['cost'] ?? null]);
    foreach (['modules/php/Game.php', '_ide_helper.php', 'material.inc.php', ...array_values($files), ...(isset($opts['game']) ? [$opts['game']] : [])] as $f) if (!is_file($f)) { fwrite(STDERR, "missing $f (run from the repo root)\n"); exit(2); }
    spl_autoload_register(function (string $class) use ($files) {
        if (!str_starts_with($class, 'Bga\\Games\\FirstAscent\\')) return;
        $name = substr($class, strlen('Bga\\Games\\FirstAscent\\')); $f = $files[$name] ?? 'modules/php/' . str_replace('\\', '/', $name) . '.php';
        if (is_file($f)) require_once $f;
    });
    // another Game.php still reads this repo's material.inc.php
    // and actConfirmLuckyChalkbag's nested function dieLog becomes a closure: one process plays many of them here
    $source = str_replace(['dirname(__DIR__, 2)', "\r\n"], [var_export(getcwd(), true), "\n"], file_get_contents($opts['game'] ?? 'modules/php/Game.php'));
    eval('?>' . preg_replace('/        function dieLog(\(.*?\n        \})\n/s', '        $dieLog = function $1;' . "\n", str_replace('= dieLog(', '= $dieLog(', $source)));
    // the fake Table's methods against the framework's
    preg_match('/^    abstract class Table\b.*?^    }/ms', str_replace("\r\n", "\n", file_get_contents('_ide_helper.php')), $m) || preg_match('/class Table\b.*?^    }/ms', str_replace("\r\n", "\n", file_get_contents('_ide_helper.php')), $m);
    preg_match_all('/function (\w+)\(/', $m[0], $m); $real = array_map('strtolower', $m[1]);
    foreach ((new ReflectionClass(\Bga\GameFramework\Table::class))->getMethods() as $x) if (!in_array($x->name, ['__construct', 'rows', 'turn'], true) && !in_array(strtolower($x->name), $real, true)) { fwrite(STDERR, "the framework's Table has no {$x->name}\n"); exit(2); }

    const A = '2369492'; const B = '901'; const C = '84473321'; const D = '77'; const E = '1000000001'; // no fixed length (T29)
    // A real game after setupNewGame, with the characters chosen: [game, player ids]. $chars: A's first.
    function newGame(array $chars, bool $drive = false): \Bga\Games\FirstAscent\Game {
        $ids = array_slice([A, B, C, D, E], 0, count($chars)); $g = new \Bga\Games\FirstAscent\Game();
        $players = []; foreach ($ids as $i => $id) $players[$id] = ['player_name' => 'name' . chr(65 + $i), 'player_canal' => 'x', 'player_avatar' => 'y'];
        $g->setupRules->setupNewGame($players);
        $g->setGlobalVariable('available_characters', $chars);
        foreach ($ids as $i => $id) { $g->activePlayer = $id; $g->setupRules->confirmCharacter((int)$id, $chars[$i]); }
        $g->gamestate->name = 'climbOrRest'; $g->gamestate->drive = $drive; $g->activePlayer = A; $g->setGlobalVariable('round', 1); $g->setGlobalVariable('phase', 'Climb');
        $g->writes = [];
        return $g;
    }

    // ---------- helpers ----------
    const TYPES = ['gear', 'face', 'crack', 'slab']; const SEVEN = ['gear', 'face', 'crack', 'slab', 'any_skill', 'water', 'psych'];
    $results = []; $fails = 0;
    function check(string $case, bool $ok, string $what): void { global $results, $fails; $results[$case][] = [$ok, $what]; if (!$ok) $fails++; }
    function run(string $case, callable $f): void {
        global $results, $opts; if (isset($opts['only']) && !str_starts_with($case, $opts['only'])) return;
        $results[$case] ??= []; mt_srand(20261223);
        try { $f($case); } catch (Throwable $t) { check($case, false, 'threw ' . get_class($t) . ': ' . $t->getMessage()); }
    }
    function j(mixed $v): string { return json_encode($v, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); }
    function pick(array $a): mixed { return $a[array_rand($a)]; }
    function vars($g): array { return $g->bga->globals->values; }
    function set($g, string $name, mixed $value): void { $g->bga->globals->values[$name] = json_decode(json_encode($value), true); }
    function change($g, string $name, callable $f): void { $v = $g->bga->globals->values[$name]; $f($v); $g->bga->globals->values[$name] = $v; }
    function character($g, int $c, string $pid = A): void { change($g, 'player_names_and_colors', function (&$v) use ($c, $pid) { $v[$pid]['character'] = (string)$c; }); }
    // the Pitch goes to a hex that A can climb: the first row's hex 1, or above The Ledge the Headwall's first hex, from the third row
    function place($g, int $pitch, bool $above = false): string {
        $desert = vars($g)['board'] === 'desert'; $hex = $above ? ($desert ? 22 : 28) : 1;
        foreach ($g->db['board'] as $h => $r) if ((int)$r['pitch_id'] === $pitch) { $g->db['board'][$h]['pitch_id'] = $g->db['board'][$hex]['pitch_id']; $g->db['board'][$hex]['pitch_id'] = (string)$pitch; break; }
        if ((int)$g->db['board'][$hex]['pitch_id'] !== $pitch) throw new LogicException("Pitch $pitch is not on this board");
        set($g, 'headwall_revealed', $above); $row3 = $desert ? '16' : '20';
        change($g, 'pitch_sets', function (&$v) use ($above, $row3) { $v[A] = $above ? [['0', $row3]] : []; });
        change($g, 'pitch_tracker', function (&$v) use ($above, $row3) { foreach ($v as $p => $x) $v[$p] = $p == A && $above ? ['0', $row3] : ['0']; });
        return (string)$hex;
    }
    // n other players have climbed the hex, in earlier rounds, and stand on other hexes
    function earlier($g, string $hex, int $n): void { change($g, 'pitch_tracker', function (&$v) use ($hex, $n) { foreach ([B, C, D, E] as $i => $p) if (isset($v[$p])) $v[$p] = $i < $n ? ['0', $hex] : ['0']; }); }
    // every Asset card back in the deck, so that a hand can have up to 7 of a type
    function gather($g): void { foreach ($g->cards_and_tokens->cards as $id => $c) if ($c['type'] === 'asset') $g->cards_and_tokens->cards[$id]['location'] = 'asset_deck'; }
    // the player's hand and tokens, exactly: cards per type, Permanent Asset tokens per type, Water, Psych, Summit Beta type args
    function hold($g, array $cards, array $tokens = [0, 0, 0, 0], int $water = 0, int $psych = 0, array $summit_betas = [], string $pid = A): void {
        static $of = []; $deck = &$g->cards_and_tokens->cards;
        if (!isset($of[$n = count($deck)])) foreach ($deck as $c) if ($c['type'] === 'asset') $of[$n][$g->getAssetType($c['type_arg'])][] = $c['id'];
        foreach (TYPES as $i => $t) { $left = $cards[$i]; foreach ($of[$n][$t] as $id) { if ($deck[$id]['location'] === $pid) $deck[$id]['location'] = 'asset_deck'; if ($left > 0 && $deck[$id]['location'] === 'asset_deck') { $deck[$id]['location'] = $pid; $left--; } } if ($left > 0) throw new LogicException("not enough $t in the Asset deck"); }
        change($g, 'resource_tracker', function (&$v) use ($cards, $tokens, $water, $psych, $pid) { $v[$pid]['skills'] = array_combine(TYPES, $cards); $v[$pid]['permanent_skills'] = array_combine(TYPES, $tokens); $v[$pid]['water'] = $water; $v[$pid]['psych'] = $psych; });
        change($g, 'water_psych_tracker', function (&$v) use ($water, $psych, $pid) { $v[$pid] = ['water' => $water, 'psych' => $psych]; });
        $held = [];
        foreach ($deck as $id => $c) if ($c['type'] === 'summit_beta') { if ($c['location'] === $pid) $deck[$id]['location'] = 'summit_beta_supply'; if (in_array((int)$c['type_arg'], $summit_betas, true)) { $deck[$id]['location'] = $pid; $held[count($held) + 1] = (string)$id; } }
        change($g, 'hand_token_tracker', function (&$v) use ($held, $pid) { $v[$pid] = $held; });
    }
    // the ids of n cards of each type in the hand
    function cardIds($g, array $counts, string $pid = A): array { $out = []; $hand = $g->getHandAssets($pid); foreach ($hand as $id => $arg) { $i = array_search($g->getAssetType($arg), TYPES); if ($counts[$i] > 0) { $out[] = (int)$id; $counts[$i]--; } } return $out; }
    // cards on the Asset Board as earlier climbs left them: the slots (the oldest flipped), then tucked cards
    function layOnBoard($g, array $per_type, int $flipped = 0, string $pid = A): void {
        $char = vars($g)['player_names_and_colors'][$pid]['character'];
        foreach ($per_type as $i => $n) {
            $type = TYPES[$i]; $slots = $char === '6' ? ($type === 'gear' ? 5 : 3) : 4;
            for ($k = 1; $k <= $n; $k++) {
                $card = null; foreach ($g->cards_and_tokens->cards as $c) if ($c['location'] === 'asset_deck' && $g->getAssetType($c['type_arg']) === $type) { $card = $c; break; }
                $g->cards_and_tokens->cards[$card['id']]['location'] = "{$pid}_played_$type";
                change($g, 'board_assets', function (&$v) use ($card, $pid, $type, $k, $slots, $flipped) { if ($k <= $slots) { $v[$pid][$type][$k] = [$card['id'] => $card['type_arg']]; $v[$pid][$type]['flipped'][$k] = $k <= $flipped; } else $v[$pid][$type]['tucked'][$card['id']] = $card['type_arg']; $v[$pid][$type]['count']++; });
                change($g, 'resource_tracker', function (&$v) use ($pid, $type) { $v[$pid]['asset_board']['skills'][$type]++; });
            }
        }
    }
    function snapshot($g): array { return [$g->bga->globals->values, $g->cards_and_tokens->cards, $g->db, $g->activePlayer, $g->gamestate->name]; }
    function restore($g, array $s): void { [$g->bga->globals->values, $g->cards_and_tokens->cards, $g->db, $g->activePlayer, $g->gamestate->name] = $s; $g->writes = []; $g->bga->playerStats->values = []; $g->bga->playerScore->values = []; }
    function sent($g, string $name): array { return array_values(array_map(fn($w) => $w[0] === 'notify.all' ? $w[1][2] : $w[1][3], array_filter($g->writes, fn($w) => $w[0] === 'notify.all' && $w[1][0] === $name || $w[0] === 'notify.player' && $w[1][1] === $name))); }
    function logs($g): string { $out = []; foreach ($g->writes as $w) if (str_starts_with($w[0], 'notify')) { $out[] = $w[1][$w[0] === 'notify.all' ? 1 : 2]; $out[] = j($w[1][$w[0] === 'notify.all' ? 2 : 3]); } return implode("\n", $out); }
    function transitions($g): array { return array_values(array_map(fn($w) => $w[1][0], array_filter($g->writes, fn($w) => $w[0] === 'gamestate.nextState'))); }
    function statOf($g, string $name, string $pid = A): int|float { return $g->bga->playerStats->values[$pid][$name] ?? 0; }
    // an action as the page sends it, through the State class; returns the refusal's message, another error's, or null
    function act($g, string $state, string $action, array $args = []): ?string { $g->gamestate->name = $state; $g->writes = []; try { $g->gamestate->class()->$action(...$args); return null; } catch (\Bga\GameFramework\SystemException $e) { return $e->getMessage(); } catch (Throwable $t) { return get_class($t) . ': ' . $t->getMessage(); } }
    // $pay: requirements (the seven), cards, tokens, sb, hex, pitch, trifecta, extra (null: as token 5)
    function climbArgs($g, array $pay): array { $sb = $pay['sb'] ?? []; return [$pay['requirements'] ?? [0, 0, 0, 0, 0, $pay['water'] ?? 0, $pay['psych'] ?? 0], $pay['tokens'] ?? [0, 0, 0, 0], (int)$pay['hex'], (int)$pay['pitch'], $pay['extra'] ?? in_array(5, $sb), $pay['ids'] ?? (isset($pay['cards']) ? cardIds($g, $pay['cards']) : null), $sb ?: null, $pay['trifecta'] ?? '']; }
    function climb($g, array $pay): ?string { return act($g, 'climbOrRest', 'actConfirmRequirements', climbArgs($g, $pay)); }
    function risk($g, array $pay, int $face = 1): ?string { if ($face) set($g, 'forced_die_face', $face); return act($g, 'climbOrRest', 'actRiskIt', climbArgs($g, $pay)); }

    // ---------- the second calculation (RULES.md pp. 7-9, 15; RULES_CHECK.md R-19, R-36, R-37) ----------
    // A Pitch as a list of slots, one per Asset it asks for: [type, whether the slot asks for a Card, whether it was Gear].
    function slots($g, int $pitch, int $char): array {
        $need = $g->pitches[$pitch]['requirements']; foreach (vars($g)['pitch_asset_tokens'][$pitch] ?? [] as $t) $need[$t] += 1;
        $slots = [];
        foreach ($need as $type => $n) for ($i = 1; $i <= $n; $i++) {
            if ($char === 1 && $type === 'water' && $i === 1) continue;        // Rope Gun: one Water less
            if ($char === 7 && $type === 'gear' && $i > 1) continue;           // Bold Brit: one Gear, a Card
            $slots[] = $char === 2 && $type === 'gear' ? ['any_skill', false, true] : [$type, $char === 7 && $type === 'gear', $type === 'gear'];
        }
        return $slots;
    }
    function lessAssets($g, int $pitch, int $char, int $others): int { $value = $g->pitches[$pitch]['value']; return $others + ($char === 12 && $value >= 4 ? $value - 3 : 0); }
    // the slots after each use of the ability, and unused
    function abilities(array $slots, int $char, bool $above): array {
        $out = [$slots];
        foreach ($slots as $i => [$type]) {
            $skill = in_array($type, ['face', 'crack', 'slab', 'any_skill']); $new = $slots;
            if ($char === 3 && $type !== 'gear') $new[$i] = ['gear', true, false]; elseif ($char === 5 && $type !== 'psych') $new[$i] = ['psych', false, false];
            elseif ($char === 9 && $skill && !$above) unset($new[$i]); elseif ($char === 11 && $skill && $type !== 'any_skill') $new[$i] = ['any_skill', true, false]; else continue;
            $out[] = array_values($new);
        }
        return $out;
    }
    // Does Borrowed Rack (2), Jumar (3) or Extra Water (5) cover the slot by itself? Never a substitute Gear Card (R-36).
    function covered(array $slot, array $sb, int $char): bool {
        [$type, $card, $was_gear] = $slot;
        return in_array(2, $sb) && $was_gear || in_array(3, $sb) && in_array($type, ['face', 'crack', 'slab', 'any_skill']) || in_array(5, $sb) && $type === 'water';
    }
    // The fewest missing Assets: a largest matching of slots and things held (augmenting paths); the Assets not to pay are
    // slots left open.
    function fewest($g, int $pitch, int $char, bool $above, int $others, array $cards, array $tokens, int $water, int $psych, array $sb): int {
        $less = lessAssets($g, $pitch, $char, $others); $best = 99;
        $things = []; foreach (TYPES as $i => $t) { for ($k = 0; $k < min($cards[$i], 9); $k++) $things[] = ['card', $t]; for ($k = 0; $k < min($tokens[$i], 9); $k++) $things[] = ['token', $t]; }
        for ($k = 0; $k < $water; $k++) $things[] = ['cube', 'water']; for ($k = 0; $k < $psych; $k++) $things[] = ['cube', 'psych']; if (in_array(8, $sb)) $things[] = ['guide', ''];
        foreach (abilities(slots($g, $pitch, $char), $char, $above) as $slots) {
            $open = array_values(array_filter($slots, fn($s) => !covered($s, $sb, $char))); $used = []; $matched = 0;
            $fits = []; foreach ($open as $s => [$type, $card]) foreach ($things as $k => [$kind, $t]) if ($kind === 'guide' ? !$card && in_array($type, ['face', 'crack', 'slab', 'any_skill']) : ($t === $type || $type === 'any_skill' && in_array($t, ['face', 'crack', 'slab'])) && !($card && $kind === 'token')) $fits[$s][] = $k;
            $try = function (int $s) use (&$try, &$used, &$seen, $fits): bool { foreach ($fits[$s] ?? [] as $k) { if (isset($seen[$k])) continue; $seen[$k] = true; if (!isset($used[$k]) || $try($used[$k])) { $used[$k] = $s; return true; } } return false; };
            foreach (array_keys($open) as $s) { $seen = []; if ($try($s)) $matched++; }
            $best = min($best, max(0, count($open) - $matched - $less));
        }
        return $best;
    }
    // Every way to lay exactly these things on the slots, slot by slot: the possible numbers of missing Assets, up to 2.
    // $strict: a Card due takes no Permanent Asset token, and Borrowed Rack is not The Dirtbag's substitute Gear Card. Exactly $less slots are not paid, all of them if there are fewer.
    function layings($g, int $pitch, int $char, bool $above, int $others, array $cards, array $tokens, int $water, int $psych, array $sb, bool $strict): array {
        $less = lessAssets($g, $pitch, $char, $others); $found = []; $n_sb = [2 => in_array(2, $sb), 8 => in_array(8, $sb)];
        foreach (abilities(slots($g, $pitch, $char), $char, $above) as $slots) {
            $rack = $char === 2 && $n_sb[2] ? count(array_filter($slots, fn($s) => $s[2])) : 0; // the Free Soloist's Skills in place of Gear: any of them
            $memo = []; $count = count($slots);
            $go = function (int $i, array $c, array $t, int $w, int $p, int $less, int $rack, bool $guide, bool $any_open, int $missing) use (&$go, &$memo, &$found, $slots, $count, $sb, $char, $strict): void {
                if ($missing > 2) return;
                $key = "$i|" . implode(',', $c) . '|' . implode(',', $t) . "|$w|$p|$less|$rack|" . (int)$guide . (int)$any_open . $missing; if (isset($memo[$key])) return; $memo[$key] = true;
                if ($i === $count) { if (!array_sum($c) && !array_sum($t) && !$w && !$p && !$less && !($rack && $any_open)) $found[$missing] = true; return; }
                [$type, $card, $was_gear] = $slots[$i]; $skill = in_array($type, ['face', 'crack', 'slab', 'any_skill']); $soloist_any = $char === 2 && $type === 'any_skill';
                if ($less) $go($i + 1, $c, $t, $w, $p, $less - 1, $rack, $guide, $any_open, $missing);
                if (!$strict && $char === 3 && $card && in_array(2, $sb)) $go($i + 1, $c, $t, $w, $p, $less, $rack, $guide, $any_open, $missing);
                if (!$soloist_any && covered($slots[$i], $sb, $char) || $soloist_any && in_array(3, $sb)) { $go($i + 1, $c, $t, $w, $p, $less, $rack, $guide, $any_open, $missing); return; }
                if ($soloist_any && $rack) $go($i + 1, $c, $t, $w, $p, $less, $rack - 1, $guide, $any_open, $missing);
                $any = $any_open || $soloist_any;
                if ($skill && !$card && $guide) $go($i + 1, $c, $t, $w, $p, $less, $rack, false, $any, $missing);
                foreach (TYPES as $k => $x) if ($x === $type || $type === 'any_skill' && $k > 0) {
                    if ($c[$k]) { $c2 = $c; $c2[$k]--; $go($i + 1, $c2, $t, $w, $p, $less, $rack, $guide, $any, $missing); }
                    if ($t[$k] && !($card && $strict)) { $t2 = $t; $t2[$k]--; $go($i + 1, $c, $t2, $w, $p, $less, $rack, $guide, $any, $missing); }
                }
                if ($type === 'water' && $w) $go($i + 1, $c, $t, $w - 1, $p, $less, $rack, $guide, $any, $missing);
                if ($type === 'psych' && $p) $go($i + 1, $c, $t, $w, $p - 1, $less, $rack, $guide, $any, $missing);
                $go($i + 1, $c, $t, $w, $p, $less, $rack, $guide, $any, $missing + 1);
            };
            $go(0, $cards, $tokens, $water, $psych, min($less, $count), $rack, $n_sb[8], false, 0);
        }
        ksort($found); return array_keys($found);
    }
    // the verdict on a payment: null refused, or [the findings, for which the entries refuse it all the same, the Assets missing]
    function verdict($g, int $pitch, int $char, bool $above, int $others, array $held, array $paid, array $sb, bool $risk): ?array {
        if ($char === 8 && !$risk) return null;
        [$cards, $tokens, $water, $psych] = $paid; $water = in_array(5, $sb) ? 0 : min($water, $held[2]); $psych = min($psych, $held[3]); $max = $risk ? 1 : 0;
        $on = fn(bool $strict) => array_filter(layings($g, $pitch, $char, $above, $others, $cards, $tokens, $water, $psych, $sb, $strict), fn($m) => $m <= $max);
        $any = $on(false); if (!$any) return null; $out = [];
        if ($risk && $char !== 8 && fewest($g, $pitch, $char, $above, $others, $held[0], $held[1], $held[2], $held[3], $sb) === 0) $out[] = 'safe_risk';
        if (!$strict = $on(true)) $out[] = 'no_card_where_due';
        if ($char === 8 && array_sum($cards) + array_sum($tokens) + $water + $psych > 0 && !in_array(1, $any)) $out[] = 'phil_paid_all';
        return [$out, min($strict ?: $any)];
    }

    if (defined('CLIMBING_FAKES_ONLY')) return; // climbing_cards.php: the fakes and helpers above

    // ---------- the cases ----------
    run('K1 the cost of every Pitch', function ($c) {
        $g = newGame([1, 2, 3, 4, 5]); $n = 0; $bad = [];
        foreach (array_keys($g->pitches) as $pitch) { $hex = place($g, (int)$pitch); foreach (range(1, 12) as $char) { character($g, $char); foreach (range(0, 4) as $others) { earlier($g, $hex, $others); foreach ([[], ['gear'], ['face', 'slab', 'gear']] as $added) {
            set($g, 'pitch_asset_tokens', $added ? [$pitch => $added] : []);
            $need = $g->pitches[$pitch]['requirements']; foreach ($added as $t) $need[$t]++;
            if ($char === 1 && $need['water']) $need['water']--; if ($char === 2) { $need['any_skill'] += $need['gear']; $need['gear'] = 0; } if ($char === 7 && $need['gear'] > 1) $need['gear'] = 1;
            $value = (int)$g->pitches[$pitch]['value']; $want = ['requirements' => $need, 'ignore' => $others, 'buff' => $char === 12 ? ($value === 5 ? 2 : ($value === 4 ? 1 : 0)) : 0];
            $n++; if (($got = $g->climbCost->cost(A, $hex)) !== $want) $bad[] = "Pitch $pitch, character $char, $others earlier, " . j($added) . ': ' . j($got) . ' not ' . j($want);
        } } } }
        check($c, !$bad, count($bad) . " of $n costs differ" . ($bad ? ", first: $bad[0]" : ''));
        // the args: a cost per available hex, and nothing about a hand
        set($g, 'pitch_asset_tokens', []); character($g, 1); $args = $g->climbingRules->climbOrRestArgs(); hold($g, [3, 2, 1, 1], [1, 0, 0, 0], 5, 5, [2, 3]);
        check($c, array_keys($args['costs']) === $args['available_pitches'] && $args['costs'][2] === $g->climbCost->cost(A, '2'), 'costs has the available hexes: ' . j(array_keys($args['costs'])));
        check($c, $g->climbingRules->climbOrRestArgs() === $args, 'the same args with another hand');
        // a token added, then read twice in the same request: counted once, and the printed Pitches stay
        $hex = place($g, 5); set($g, 'climbing_card_info', current($g->cards_and_tokens->getCardsOfType('climbing', 2))); $printed = $g->pitches; $gear = $printed[5]['requirements']['gear'];
        foreach ([1, 2] as $k) {
            check($c, act($g, 'addTokenToPitch', 'actConfirmAddTokenToPitch', ['gear', '5', 'pitch_1_border']) === null, "token $k added");
            check($c, sent($g, 'confirmAddTokenToPitch')[0]['pitch_requirements'] === array_replace($printed[5]['requirements'], ['gear' => $gear + $k]), "token $k: the notification's requirements " . j(sent($g, 'confirmAddTokenToPitch')[0]['pitch_requirements']));
            $all = fn() => (function () { return $this->getAllDatas(); })->call($g)['pitches'];
            foreach ([1, 2] as $again) { check($c, $g->climbCost->cost(A, $hex)['requirements']['gear'] === $gear + $k && $all()[5]['requirements'] === array_replace($printed[5]['requirements'], ['gear' => $gear + $k]), "token $k, read $again: " . j($g->climbCost->cost(A, $hex))); }
            check($c, $g->pitches === $printed && array_diff_key($all(), [5 => 0]) === array_diff_key($printed, [5 => 0]), 'the printed Pitches stay');
            set($g, 'climbing_card_info', current($g->cards_and_tokens->getCardsOfType('climbing', 2)));
        }
    });

    // K2: random situations, each with several random hands; the seeds split the work between processes
    function holdings(int $seed, int $count, ?array &$out = null): array {
        mt_srand($seed); $n = 0; $bad = []; $seen = ['characters' => [], 'tokens' => [], 'missing' => []]; $g = newGame([1, 2, 3, 4, 5]); gather($g);
        $keep = array_fill_keys(TYPES, 0); foreach ($g->cards_and_tokens->cards as $id => $x) if ($x['type'] === 'asset') { if ($keep[$g->getAssetType($x['type_arg'])]++ >= 5) unset($g->cards_and_tokens->cards[$id]); } elseif ($x['type'] !== 'summit_beta') unset($g->cards_and_tokens->cards[$id]);
        while ($n < $count) {
            $pitch = mt_rand(1, 43); $above = mt_rand(0, 3) === 0; $hex = place($g, $pitch, $above); $char = mt_rand(1, 12); character($g, $char); $others = [0, 0, 0, 1, 1, 2, 3, 4][mt_rand(0, 7)]; earlier($g, $hex, $others);
            $added = mt_rand(0, 4) === 0 ? [pick(TYPES)] : []; set($g, 'pitch_asset_tokens', $added ? [$pitch => $added] : []);
            for ($i = 0; $i < 16 && $n < $count; $i++, $n++) {
                $sb = array_values(array_filter([2, 3, 5, 8], fn($k) => $i >> array_search($k, [2, 3, 5, 8]) & 1)); $most = mt_rand(1, 4);
                $cards = [mt_rand(0, $most), mt_rand(0, $most), mt_rand(0, $most), mt_rand(0, $most)]; $tokens = mt_rand(0, 2) ? [0, 0, 0, 0] : [mt_rand(0, 1), mt_rand(0, 1), mt_rand(0, 1), mt_rand(0, 1)]; $water = mt_rand(0, 3); $psych = mt_rand(0, 3);
                hold($g, $cards, $tokens, $water, $psych);
                $want = fewest($g, $pitch, $char, $above, $others, $cards, $tokens, $water, $psych, $sb);
                if ($out !== null) { $out[] = ['pitch' => $pitch, 'character' => $char, 'above_ledge' => $above, 'cost' => $g->climbCost->cost(A, $hex), 'pitch_gear' => $g->climbCost->pitchRequirements((string)$pitch)['gear'], 'cards' => array_combine(TYPES, $cards), 'tokens' => array_combine(TYPES, $tokens), 'water' => $water, 'psych' => $psych, 'summit_betas' => $sb, 'missing' => $want]; continue; }
                $got = $g->climbCost->fewestMissing(A, $hex, array_map('strval', $sb));
                @$seen['characters'][$char]++; @$seen['tokens'][implode(',', $sb)]++; @$seen['missing'][min($want, 3)]++;
                if ($got !== $want) $bad[] = "Pitch $pitch, character $char, above $above, $others earlier, tokens on it " . j($added) . ', hand ' . j([$cards, $tokens, $water, $psych, $sb]) . ": $got, not $want";
            }
        }
        return [$n, $bad, $seen];
    }
    if (isset($opts['json'])) { $out = []; holdings(1, (int)($opts['holdings'] ?? 20000), $out); file_put_contents($opts['json'], json_encode($out)); echo count($out), " cases written to {$opts['json']}\n"; exit(0); }
    if (isset($opts['part'])) { echo json_encode($opts['part'][0] === 'p' ? payments((int)substr($opts['part'], 1), (int)$opts['holdings']) : holdings((int)$opts['part'], (int)$opts['holdings'])); exit(0); }
    // runs a K2 or K3 part in several processes, and adds the results up
    function parts(string $kind, int $count): array {
        global $opts; $jobs = []; $total = [0, [], []];
        foreach (range(1, 6) as $seed) { $cmd = [PHP_BINARY, __FILE__, "--part=$kind$seed", '--holdings=' . intdiv($count + 5, 6)]; foreach (['climbing', 'cost', 'game'] as $o) if (isset($opts[$o])) $cmd[] = "--$o={$opts[$o]}"; $jobs[] = [proc_open($cmd, [1 => ['pipe', 'w'], 2 => ['redirect', 1]], $p), $p[1]]; }
        foreach ($jobs as [$proc, $pipe]) { $text = stream_get_contents($pipe); proc_close($proc); $r = json_decode($text, true); if (!$r) { $total[1][] = 'a part failed: ' . substr($text, 0, 300); continue; } $total[0] += $r[0]; array_push($total[1], ...$r[1]); foreach ($r[2] as $k => $v) foreach ($v as $x => $m) $total[2][$k][$x] = ($total[2][$k][$x] ?? 0) + $m; }
        return $total;
    }
    run('K2 the fewest missing Assets', function ($c) {
        global $opts; [$n, $bad, $seen] = parts('', (int)($opts['holdings'] ?? 200000));
        check($c, !$bad, count($bad) . " of $n hands differ" . ($bad ? ", first: $bad[0]" : ''));
        // Borrowed Rack doesn't cover The Dirtbag's substitute Gear, which stays a missing Card: Pitch 1, no Water (R-36)
        $g = newGame([3, 2, 4]); gather($g); $hex = place($g, 1);
        foreach ([['no Gear Card, no Rack', [0, 1, 0, 2], [0, 0, 0, 0], [], 1], ['no Gear Card, the Rack', [0, 1, 0, 2], [0, 0, 0, 0], ['2'], 1], ['a Gear token, the Rack', [0, 1, 0, 2], [1, 0, 0, 0], ['2'], 1], ['a Gear Card, the Rack', [1, 1, 0, 2], [0, 0, 0, 0], ['2'], 0]] as [$what, $cards, $tokens, $sb, $want]) {
            hold($g, $cards, $tokens, 0, 0, array_map('intval', $sb)); $got = $g->climbCost->fewestMissing(A, $hex, $sb); check($c, $got === $want, "The Dirtbag, $what: $got missing, expected $want");
        }
        check($c, count($seen['characters'] ?? []) === 12 && count($seen['tokens'] ?? []) === 16 && count($seen['missing'] ?? []) === 4, "$n hands, 12 characters, 16 sets of tokens; missing 0, 1, 2, 3 or more: " . j($seen['missing'] ?? []));
    });
    // K3: random payments against the second calculation: a legal way to pay, then half of them changed by one thing
    function payments(int $seed, int $count): array {
        mt_srand($seed * 7919); $n = 0; $bad = []; $seen = ['verdicts' => [], 'with' => [], 'entry' => []]; $g = newGame([1, 2, 3, 4, 5]); gather($g); $start = snapshot($g);
        while ($n < $count) {
            restore($g, $start); $pitch = mt_rand(1, 43); $above = mt_rand(0, 3) === 0; $hex = place($g, $pitch, $above); $char = mt_rand(1, 12); character($g, $char); $others = [0, 0, 0, 1, 1, 2, 3, 4][mt_rand(0, 7)]; earlier($g, $hex, $others);
            $added = mt_rand(0, 4) === 0 ? [pick(TYPES)] : []; set($g, 'pitch_asset_tokens', $added ? [$pitch => $added] : []);
            for ($i = 0; $i < 12 && $n < $count; $i++, $n++) {
                $sb = mt_rand(0, 2) ? array_values(array_filter([2, 3, 5, 8], fn() => mt_rand(0, 3) === 0)) : []; $risk = $char === 8 ? mt_rand(0, 9) > 0 : (bool)mt_rand(0, 1);
                $cards = [mt_rand(0, 5), mt_rand(0, 5), mt_rand(0, 5), mt_rand(0, 5)]; $tokens = mt_rand(0, 1) ? [0, 0, 0, 0] : [mt_rand(0, 2), mt_rand(0, 1), mt_rand(0, 1), mt_rand(0, 1)]; $water = mt_rand(0, 3); $psych = mt_rand(0, 3);
                // the payment: a way, less the Assets not to pay and the ones a token covers; then each slot's thing, when held
                $slots = pick(abilities(slots($g, $pitch, $char), $char, $above)); shuffle($slots); $slots = array_slice($slots, lessAssets($g, $pitch, $char, $others)); $slots = array_values(array_filter($slots, fn($s) => !covered($s, $sb, $char)));
                if (in_array(8, $sb)) foreach ($slots as $k => $s) if (in_array($s[0], ['face', 'crack', 'slab', 'any_skill']) && !$s[1]) { unset($slots[$k]); break; }
                if ($char === 2 && in_array(2, $sb)) { $gear = count(array_filter(slots($g, $pitch, 2), fn($s) => $s[2])); foreach ($slots as $k => $s) if ($s[0] === 'any_skill' && $gear-- > 0) unset($slots[$k]); }
                if ($char === 3 && in_array(2, $sb) && mt_rand(0, 1)) $slots = array_values(array_filter($slots, fn($s) => !($s[0] === 'gear' && $s[1]))); // the Rack as the substitute
                if ($risk && mt_rand(0, 2)) array_pop($slots);
                $c = $t = [0, 0, 0, 0]; $w = $p = 0;
                foreach ($slots as [$type, $card]) {
                    if ($type === 'water') $w++; elseif ($type === 'psych') $p++;
                    else { $k = $type === 'any_skill' ? mt_rand(1, 3) : array_search($type, TYPES); if ($t[$k] < $tokens[$k] && (!$card || mt_rand(0, 3) === 0)) $t[$k]++; else $c[$k]++; }
                }
                if (mt_rand(0, 1)) { $k = mt_rand(0, 3); $m = mt_rand(0, 3); switch (mt_rand(0, 7)) { case 0: case 1: $c[$k]++; break; case 2: $c[$k]--; break; case 3: $c[$k]--; $c[$m]++; break; case 4: $w += mt_rand(0, 1) * 2 - 1; break; case 5: $p += mt_rand(0, 1) * 2 - 1; break; case 6: $t[$k]++; break; case 7: $t[$k]--; $c[$k]++; } }
                foreach ([0, 1, 2, 3] as $k) { $c[$k] = max(0, min($c[$k], 5)); $t[$k] = max(0, min($t[$k], $tokens[$k])); $cards[$k] = max($cards[$k], mt_rand(0, 9) ? $c[$k] : 0); $c[$k] = min($c[$k], $cards[$k]); } $w = max(0, $w); $p = max(0, $p);
                if (!$risk || mt_rand(0, 1)) { $water = max($water, $w); $psych = max($psych, $p); }
                hold($g, $cards, $tokens, $water, $psych, $sb); $ids = cardIds($g, $c);
                $want = verdict($g, $pitch, $char, $above, $others, [$cards, $tokens, $water, $psych], [$c, $t, $w, $p], $sb, $risk);
                $got = $g->climbCost->payment(A, $hex, ['gear' => 0, 'face' => 0, 'crack' => 0, 'slab' => 0, 'any_skill' => 0, 'water' => $w, 'psych' => $p], array_map('strval', $ids), array_combine(TYPES, $t), array_map('strval', $sb), $risk);
                $what = "Pitch $pitch, character $char, above " . (int)$above . ", $others earlier, on it " . j($added) . ', held ' . j([$cards, $tokens, $water, $psych, $sb]) . ', paid ' . j([$c, $t, $w, $p]) . ($risk ? ', risk' : ', climb');
                if (($got === null ? null : [$got['findings'], $got['missing']]) !== $want) $bad[] = "$what: " . j($got) . ', not ' . j($want);
                if ($got && [$got['water'], $got['psych']] !== [in_array(5, $sb) ? 0 : min($w, $water), min($p, $psych)]) $bad[] = "$what: paid " . j($got);
                $v = $want === null ? 'refused' : ($want[0] ? implode('+', $want[0]) : 'legal'); @$seen['verdicts'][$v]++; if ($want !== null) foreach ($sb as $x) @$seen['with']["$char/$x"]++;
                // the same through the player's action
                if ($i % 4 === 0) {
                    $s = snapshot($g); $refused = ($risk ? 'risk' : 'climb')($g, ['requirements' => [0, 0, 0, 0, 0, $w, $p], 'ids' => $ids, 'tokens' => $t, 'sb' => $sb, 'hex' => $hex, 'pitch' => $pitch, 'trifecta' => $pitch === 36 ? 'sunny roof' : '']); $writes = count($g->writes);
                    $name = in_array(3, $sb) && !$others ? 'Bad value for: selected_summit_betas' : ($want === null || $want[0] ? 'Bad value for: requirements' : null); @$seen['entry'][$name ?? 'climbs']++;
                    if ($refused !== $name || ($refused === null) !== ($writes > 0)) $bad[] = "$what: the action answers " . j($refused) . " after $writes writes, not " . j($name);
                    restore($g, $s);
                }
            }
        }
        return [$n, $bad, $seen];
    }
    run('K3 payments', function ($c) {
        [$n, $bad, $seen] = parts('p', 60000);
        check($c, !$bad, count($bad) . " of $n payments differ" . ($bad ? ", first: $bad[0]" : ''));
        ksort($seen['verdicts']); ksort($seen['entry']); check($c, count($seen['with'] ?? []) === 48 && min($seen['verdicts'] ?: [0]) > 20 && count($seen['verdicts']) >= 5, "$n payments, each of 12 characters with each of the 4 tokens; " . j($seen['verdicts']) . '; through the action ' . j($seen['entry']));
        // Crag Mama's ability on every hex of both boards: below The Ledge, which is the rows before the Headwall (RULES.md p. 15)
        foreach ([[[9, 2, 3], 21, 32], [[9, 2, 3, 4, 5], 27, 43]] as [$chars, $last_below, $hexes]) {
            $g = newGame($chars); gather($g); hold($g, [3, 6, 6, 6], [0, 0, 0, 0], 3, 3); $with = [];
            foreach (range(1, $hexes) as $hex) { $pitch = (int)$g->db['board'][$hex]['pitch_id']; $need = array_values($g->pitches[$pitch]['requirements']); $pay = [$need[0], $need[1] + $need[4], $need[2], $need[3]]; $k = $pay[1] ? 1 : ($pay[2] ? 2 : 3); $pay[$k]--; if ($g->climbCost->payment(A, (string)$hex, ['water' => $need[5], 'psych' => $need[6]], array_map('strval', cardIds($g, $pay)), array_combine(TYPES, [0, 0, 0, 0]), [], false)) $with[] = $hex; }
            check($c, $with === range(1, $last_below), "Crag Mama's ability on the hexes " . j($with));
        }
        // named cases: [what, Pitch, character, earlier climbers, above The Ledge, held cards, tokens, water, psych, Summit Betas, paid cards, tokens, water, psych, refused?]
        $g = newGame([1, 2, 3, 4, 5]); gather($g); $start = snapshot($g);
        foreach ([
            ['the exact cost', 1, 4, 0, false, [0, 1, 0, 2], [0, 0, 0, 0], 1, 0, [], [0, 1, 0, 2], [0, 0, 0, 0], 1, 0, false],
            ['one Card more', 1, 4, 0, false, [0, 1, 0, 3], [0, 0, 0, 0], 1, 0, [], [0, 1, 0, 3], [0, 0, 0, 0], 1, 0, true],
            ['one Card less', 1, 4, 0, false, [0, 1, 0, 2], [0, 0, 0, 0], 1, 0, [], [0, 0, 0, 2], [0, 0, 0, 0], 1, 0, true],
            ['a Gear for a Skill', 1, 4, 0, false, [1, 0, 0, 2], [0, 0, 0, 0], 1, 0, [], [1, 0, 0, 2], [0, 0, 0, 0], 1, 0, true],
            ['no Water', 1, 4, 0, false, [0, 1, 0, 2], [0, 0, 0, 0], 1, 0, [], [0, 1, 0, 2], [0, 0, 0, 0], 0, 0, true],
            ['a Water that the player lacks', 1, 4, 0, false, [0, 1, 0, 2], [0, 0, 0, 0], 0, 0, [], [0, 1, 0, 2], [0, 0, 0, 0], 1, 0, true],
            ['two Water for one', 1, 4, 0, false, [0, 1, 0, 2], [0, 0, 0, 0], 3, 0, [], [0, 1, 0, 2], [0, 0, 0, 0], 2, 0, true],
            ['Bold Brit pays one Gear', 3, 7, 0, false, [2, 1, 0, 0], [0, 0, 0, 0], 1, 0, [], [1, 1, 0, 0], [0, 0, 0, 0], 1, 0, false],
            ['Bold Brit pays two Gear', 3, 7, 0, false, [2, 1, 0, 0], [0, 0, 0, 0], 1, 0, [], [2, 1, 0, 0], [0, 0, 0, 0], 1, 0, true],
            ['Bold Brit ignores his Gear (R-37)', 3, 7, 1, false, [0, 1, 0, 0], [0, 0, 0, 0], 1, 0, [], [0, 1, 0, 0], [0, 0, 0, 0], 1, 0, false],
            ['Bold Brit pays his Gear and ignores the Skill', 3, 7, 1, false, [1, 1, 0, 0], [0, 0, 0, 0], 1, 0, [], [1, 0, 0, 0], [0, 0, 0, 0], 1, 0, false],
            ['Bold Brit ignores nothing on a second ascent', 3, 7, 1, false, [1, 1, 0, 0], [0, 0, 0, 0], 1, 0, [], [1, 1, 0, 0], [0, 0, 0, 0], 1, 0, true],
            ['a third ascent ignores two', 3, 4, 2, false, [1, 1, 0, 0], [0, 0, 0, 0], 0, 0, [], [1, 1, 0, 0], [0, 0, 0, 0], 0, 0, false],
            ['a third ascent that ignores one', 3, 4, 2, false, [2, 1, 0, 0], [0, 0, 0, 0], 0, 0, [], [2, 1, 0, 0], [0, 0, 0, 0], 0, 0, true],
            ['Buff Boulderer ignores 3 on a 5-Point Pitch climbed before', 38, 12, 1, true, [2, 0, 0, 3], [0, 0, 0, 0], 0, 0, [], [2, 0, 0, 3], [0, 0, 0, 0], 0, 0, false],
            ['Buff Boulderer ignores only 2 there', 38, 12, 1, true, [2, 0, 0, 3], [0, 0, 0, 0], 1, 0, [], [2, 0, 0, 3], [0, 0, 0, 0], 1, 0, true],
            ['Buff Boulderer ignores 1 on a 4-Point Pitch', 29, 12, 0, true, [2, 3, 1, 0], [0, 0, 0, 0], 0, 0, [], [2, 3, 1, 0], [0, 0, 0, 0], 0, 0, false],
            ['nobody else ignores one there', 29, 4, 0, true, [2, 3, 1, 0], [0, 0, 0, 0], 0, 0, [], [2, 3, 1, 0], [0, 0, 0, 0], 0, 0, true],
            ['Crag Mama, one Skill less below The Ledge', 1, 9, 0, false, [0, 0, 0, 2], [0, 0, 0, 0], 1, 0, [], [0, 0, 0, 2], [0, 0, 0, 0], 1, 0, false],
            ['Crag Mama, two Skills less', 1, 9, 0, false, [0, 0, 0, 2], [0, 0, 0, 0], 1, 0, [], [0, 0, 0, 1], [0, 0, 0, 0], 1, 0, true],
            ['Crag Mama above The Ledge', 1, 9, 0, true, [0, 0, 0, 2], [0, 0, 0, 0], 1, 0, [], [0, 0, 0, 2], [0, 0, 0, 0], 1, 0, true],
            ['The Dirtbag, a Gear for a Water', 1, 3, 0, false, [1, 1, 0, 2], [0, 0, 0, 0], 0, 0, [], [1, 1, 0, 2], [0, 0, 0, 0], 0, 0, false],
            ['The Dirtbag, two Gear for two Assets', 1, 3, 0, false, [2, 1, 0, 2], [0, 0, 0, 0], 0, 0, [], [2, 0, 0, 2], [0, 0, 0, 0], 0, 0, true],
            ['The Dirtbag, Borrowed Rack for the substitute (R-36)', 1, 3, 0, false, [0, 1, 0, 2], [0, 0, 0, 0], 0, 0, [2], [0, 1, 0, 2], [0, 0, 0, 0], 0, 0, true],
            ['The Dirtbag, Borrowed Rack for the substitute, a Card less', 1, 3, 0, false, [0, 1, 0, 2], [0, 0, 0, 0], 0, 0, [2], [0, 1, 0, 1], [0, 0, 0, 0], 0, 0, true],
            ['The Dirtbag, Borrowed Rack for two substitutes', 1, 3, 0, false, [0, 0, 0, 2], [0, 0, 0, 0], 0, 0, [2], [0, 0, 0, 2], [0, 0, 0, 0], 0, 0, true],
            ['The Overstoker, a Psych for a Water', 1, 5, 0, false, [0, 1, 0, 2], [0, 0, 0, 0], 0, 1, [], [0, 1, 0, 2], [0, 0, 0, 0], 0, 1, false],
            ['The Overstoker, a Psych for a Psych and one more', 9, 5, 0, false, [0, 1, 0, 1], [0, 0, 0, 0], 0, 4, [], [0, 0, 0, 1], [0, 0, 0, 0], 0, 2, true],
            ['Bionic Woman, a Crack for a Slab', 1, 11, 0, false, [0, 1, 1, 1], [0, 0, 0, 0], 1, 0, [], [0, 1, 1, 1], [0, 0, 0, 0], 1, 0, false],
            ['Bionic Woman, two for two', 1, 11, 0, false, [0, 1, 2, 0], [0, 0, 0, 0], 1, 0, [], [0, 1, 2, 0], [0, 0, 0, 0], 1, 0, true],
            ['Bionic Woman, Guidebook for the substitute (R-36)', 25, 11, 0, false, [1, 1, 1, 2], [0, 0, 0, 0], 0, 0, [8], [1, 1, 1, 2], [0, 0, 0, 0], 0, 0, false],
            ['Rope Gun, one Water less', 4, 1, 0, false, [1, 1, 0, 0], [0, 0, 0, 0], 1, 0, [], [1, 1, 0, 0], [0, 0, 0, 0], 1, 0, false],
            ['Rope Gun pays both Water', 4, 1, 0, false, [1, 1, 0, 0], [0, 0, 0, 0], 2, 0, [], [1, 1, 0, 0], [0, 0, 0, 0], 2, 0, true],
            ['the Free Soloist, Skills for the Gear', 3, 2, 0, false, [2, 1, 1, 1], [0, 0, 0, 0], 1, 0, [], [0, 1, 1, 1], [0, 0, 0, 0], 1, 0, false],
            ['the Free Soloist pays a Gear', 3, 2, 0, false, [2, 1, 1, 1], [0, 0, 0, 0], 1, 0, [], [1, 1, 1, 0], [0, 0, 0, 0], 1, 0, true],
            ['the Free Soloist, Borrowed Rack for two of the Skills', 3, 2, 0, false, [0, 1, 0, 0], [0, 0, 0, 0], 1, 0, [2], [0, 1, 0, 0], [0, 0, 0, 0], 1, 0, false],
            ['Borrowed Rack and a Gear too', 3, 4, 0, false, [1, 1, 0, 0], [0, 0, 0, 0], 1, 0, [2], [1, 1, 0, 0], [0, 0, 0, 0], 1, 0, true],
            ['Jumar', 23, 4, 1, false, [2, 0, 0, 0], [0, 0, 0, 0], 0, 0, [3], [2, 0, 0, 0], [0, 0, 0, 0], 0, 0, false],
            ['Extra Water', 4, 4, 0, false, [1, 1, 0, 0], [0, 0, 0, 0], 0, 0, [5], [1, 1, 0, 0], [0, 0, 0, 0], 0, 0, false],
            ['Guidebook', 23, 4, 0, false, [2, 1, 1, 0], [0, 0, 0, 0], 0, 0, [8], [2, 1, 1, 0], [0, 0, 0, 0], 0, 0, false],
            ['Guidebook for two', 23, 4, 0, false, [2, 1, 1, 0], [0, 0, 0, 0], 0, 0, [8], [2, 1, 0, 0], [0, 0, 0, 0], 0, 0, true],
            ['a Permanent Asset token', 23, 4, 0, false, [1, 1, 1, 1], [1, 0, 0, 0], 0, 0, [], [1, 1, 1, 1], [1, 0, 0, 0], 0, 0, false],
        ] as [$what, $pitch, $char, $others, $above, $cards, $tokens, $water, $psych, $sb, $pc, $pt, $pw, $pp, $refused]) {
            restore($g, $start); $hex = place($g, $pitch, $above); character($g, $char); earlier($g, $hex, $others); hold($g, $cards, $tokens, $water, $psych, $sb);
            $got = climb($g, ['cards' => $pc, 'tokens' => $pt, 'water' => $pw, 'psych' => $pp, 'sb' => $sb, 'hex' => $hex, 'pitch' => $pitch]);
            check($c, $got === ($refused ? 'Bad value for: requirements' : null) && ($refused ? $g->writes === [] : count(sent($g, 'confirmRequirements')) === 1), "$what: " . ($got ?? 'climbs'));
        }
    });

    run('K4 the findings are refused', function ($c) {
        $g = newGame([4, 2, 3, 8, 5]); gather($g); $start = snapshot($g);
        foreach ([
            ['a safe Risk It: the hand has it all', 'safe_risk', 1, 4, 0, [0, 1, 0, 2], [0, 0, 0, 0], 1, 0, [], [0, 0, 0, 2], [0, 0, 0, 0], 1, 0],
            ['a safe Risk It: the ignored Asset', 'safe_risk', 1, 4, 1, [0, 0, 0, 2], [0, 0, 0, 0], 1, 0, [], [0, 0, 0, 1], [0, 0, 0, 0], 1, 0],
            ['a safe Risk It: Crag Mama', 'safe_risk', 1, 9, 0, [0, 0, 0, 2], [0, 0, 0, 0], 1, 0, [], [0, 0, 0, 2], [0, 0, 0, 0], 1, 0],
            ['a safe Risk It: Borrowed Rack covers what is missing', 'safe_risk', 3, 4, 0, [0, 1, 0, 0], [0, 0, 0, 0], 1, 0, [2], [0, 1, 0, 0], [0, 0, 0, 0], 1, 0],
            ['Bold Brit, a Gear token', 'no_card_where_due', 3, 7, 0, [0, 1, 0, 0], [1, 0, 0, 0], 1, 0, [], [0, 1, 0, 0], [1, 0, 0, 0], 1, 0],
            ['The Dirtbag, a Gear token as the substitute', 'no_card_where_due', 1, 3, 0, [0, 1, 0, 2], [1, 0, 0, 0], 0, 0, [], [0, 1, 0, 2], [1, 0, 0, 0], 0, 0],
            ['Bionic Woman, a Skill token as the substitute', 'no_card_where_due', 25, 11, 0, [1, 3, 0, 2], [0, 0, 1, 0], 0, 0, [], [1, 1, 0, 2], [0, 0, 1, 0], 0, 0],
            ['The Dirtbag, Borrowed Rack as the substitute, a climb', 'no_card_where_due', 1, 3, 0, [0, 1, 0, 2], [0, 0, 0, 0], 0, 0, [2], [0, 1, 0, 2], [0, 0, 0, 0], 0, 0],
            ['The Dirtbag, Borrowed Rack as the substitute, a Risk It', 'no_card_where_due', 1, 3, 0, [0, 1, 0, 1], [0, 0, 0, 0], 0, 0, [2], [0, 1, 0, 1], [0, 0, 0, 0], 0, 0, true],
            ['Phil pays for everything', 'phil_paid_all', 1, 8, 0, [0, 1, 0, 2], [0, 0, 0, 0], 1, 0, [], [0, 1, 0, 2], [0, 0, 0, 0], 1, 0],
        ] as $row) {
            [$what, $finding, $pitch, $char, $others, $cards, $tokens, $water, $psych, $sb, $pc, $pt, $pw, $pp] = $row;
            restore($g, $start); $hex = place($g, $pitch); character($g, $char); earlier($g, $hex, $others); hold($g, $cards, $tokens, $water, $psych, $sb); $risk = $row[14] ?? $finding !== 'no_card_where_due';
            if ($char === 11) { hold($g, [1, 1, 0, 2], $tokens, $water, $psych, $sb); $pc = [1, 1, 0, 2]; $risk = true; }
            $got = $g->climbCost->payment(A, $hex, ['water' => $pw, 'psych' => $pp], array_map('strval', cardIds($g, $pc)), array_combine(TYPES, $pt), array_map('strval', $sb), $risk);
            if ($char === 11) { check($c, $got !== null && !in_array('no_card_where_due', $got['findings']), "$what: a specific Crack takes the token: " . j($got)); $pitch = 1; $hex = place($g, 1); hold($g, [0, 1, 0, 1], [0, 0, 1, 1], 1, 0); $pc = [0, 1, 0, 1]; $pt = [0, 0, 1, 0]; $pw = 1; $risk = false; earlier($g, $hex, 0);
                $got = $g->climbCost->payment(A, $hex, ['water' => 1, 'psych' => 0], array_map('strval', cardIds($g, $pc)), array_combine(TYPES, $pt), [], false); check($c, $got !== null && $got['findings'] === [], "$what: the any-Skill takes the token, the Face Card is the substitute: " . j($got));
                hold($g, [0, 0, 0, 1], [0, 1, 1, 0], 1, 0); $pc = [0, 0, 0, 1]; $pt = [0, 1, 1, 0]; $got = $g->climbCost->payment(A, $hex, ['water' => 1, 'psych' => 0], array_map('strval', cardIds($g, $pc)), array_combine(TYPES, $pt), [], false); }
            check($c, $got !== null && in_array($finding, $got['findings'], true), "$what: reported " . j($got['findings'] ?? null));
            set($g, 'forced_die_face', 1); $before = snapshot($g); $refused = ($risk ? 'risk' : 'climb')($g, ['cards' => $pc, 'tokens' => $pt, 'water' => $pw, 'psych' => $pp, 'sb' => $sb, 'hex' => $hex, 'pitch' => $pitch]);
            check($c, $refused === 'Bad value for: requirements' && $g->writes === [] && snapshot($g) === $before, "$what: refused, nothing written " . j($refused));
        }
        // no finding, and it goes through: a legal way without it fits
        foreach ([
            ['The Dirtbag, Borrowed Rack and a Gear Card for the substitute', 3, 1, [1, 1, 0, 2], 0, [2], [1, 1, 0, 2], 0, false],
            ['The Dirtbag, Borrowed Rack, the Water risked', 3, 1, [0, 1, 0, 2], 0, [2], [0, 1, 0, 2], 0, true],
            ['Bionic Woman, a Guidebook on her substitute: it could have covered the Slab', 11, 1, [0, 1, 0, 1], 1, [8], [0, 1, 0, 1], 1, false],
        ] as [$what, $char, $pitch, $cards, $water, $sb, $pc, $pw, $risk]) {
            restore($g, $start); $hex = place($g, $pitch); character($g, $char); hold($g, $cards, [0, 0, 0, 0], $water, 0, $sb);
            $got = $g->climbCost->payment(A, $hex, ['water' => $pw, 'psych' => 0], array_map('strval', cardIds($g, $pc)), array_combine(TYPES, [0, 0, 0, 0]), array_map('strval', $sb), $risk);
            check($c, $got !== null && $got['findings'] === [], "$what: " . j($got));
            $refused = ($risk ? 'risk' : 'climb')($g, ['cards' => $pc, 'water' => $pw, 'sb' => $sb, 'hex' => $hex, 'pitch' => $pitch]); check($c, $refused === null && count(sent($g, 'confirmRequirements')) === 1, "$what: goes through " . j($refused));
        }
        // no finding: a fair Risk It, and a token left in the hand that would make it safe (R-19)
        restore($g, $start); $hex = place($g, 3); character($g, 4); hold($g, [1, 1, 0, 0], [0, 0, 0, 0], 1, 0, [2]);
        check($c, $g->climbCost->payment(A, $hex, ['water' => 1, 'psych' => 0], array_map('strval', cardIds($g, [1, 1, 0, 0])), array_combine(TYPES, [0, 0, 0, 0]), [], true)['findings'] === [], 'Borrowed Rack stays in the hand: no finding');
        $refused = risk($g, ['cards' => [1, 1, 0, 0], 'water' => 1, 'hex' => $hex, 'pitch' => 3]); check($c, $refused === null && count(sent($g, 'confirmRequirements')) === 1, 'Borrowed Rack stays in the hand: goes through ' . j($refused));
    });

    run('K5 the other refusals', function ($c) {
        $g = newGame([4, 2, 3, 8, 5]); gather($g); $start = snapshot($g); $legal = ['cards' => [0, 1, 0, 2], 'water' => 1, 'pitch' => 1];
        // each payment as a climb and as a Risk It. The Risk It is a fair one, one Asset short (R-19): the same without any Water,
        // or with what $fair sets up and $fair_pay changes. So what is wrong with the payment is the only thing to refuse
        $try = function (string $what, ?string $name, array $pay, ?callable $setup = null, ?callable $fair = null, array $fair_pay = []) use ($c, $g, $start, $legal) {
            foreach (['climb', 'risk'] as $how) {
                restore($g, $start); $hex = place($g, $pay['pitch'] ?? 1); hold($g, [1, 2, 1, 3], [1, 0, 0, 0], $how === 'risk' ? 0 : 2, 2, [2, 5, 1]); if ($setup) $setup($hex); if ($fair && $how === 'risk') $fair($hex);
                $full = array_replace($legal + ['hex' => $hex], $how === 'risk' ? ['water' => 0] : [], $pay, $how === 'risk' ? $fair_pay : []); if ($how === 'risk') set($g, 'forced_die_face', 1); $before = snapshot($g); $got = act($g, 'climbOrRest', $how === 'climb' ? 'actConfirmRequirements' : 'actRiskIt', climbArgs($g, $full));
                check($c, $got === ($name === null ? null : "Bad value for: $name") && ($name === null || $g->writes === [] && snapshot($g) === $before), "$what ($how): " . ($got ?? 'goes through'));
            }
        };
        $try('the legal payment', null, []);
        $far = vars($g)['board'] === 'desert' ? 12 : 15;
        $try('a hex too far away', 'selected_hex', ['hex' => $far, 'pitch' => (int)$g->db['board'][$far]['pitch_id']]);
        $try('no such hex', 'selected_hex', ['hex' => 99]);
        $try('another Pitch on the hex', 'selected_pitch', ['pitch' => 2, 'hex' => 2] + (function () use ($g) { return []; })(), function () use ($g) { foreach ($g->db['board'] as $h => $r) if ((int)$r['pitch_id'] === 2 && $h !== 2) return; [$g->db['board'][2]['pitch_id'], $g->db['board'][3]['pitch_id']] = [$g->db['board'][3]['pitch_id'], $g->db['board'][2]['pitch_id']]; });
        $id = fn(string $location) => (int)array_values(array_filter($g->cards_and_tokens->cards, fn($x) => $x['type'] === 'asset' && $x['location'] === $location))[0]['id'];
        $try('a card not in the hand', 'selected_resources', ['ids' => [$id('asset_deck')]]);
        $try('a Summit Beta token as a card', 'selected_resources', ['ids' => [(int)array_values(array_filter($g->cards_and_tokens->cards, fn($x) => $x['type'] === 'summit_beta'))[0]['id']]]);
        restore($g, $start); place($g, 1); hold($g, [1, 2, 1, 3], [1, 0, 0, 0], 2, 2, [2, 5, 1]); $ids = cardIds($g, [0, 1, 0, 2]);
        $try('a card repeated', 'selected_resources', ['ids' => [...$ids, $ids[0]]]);
        $try('two Permanent Gear tokens, one held', 'selected_tokens', ['tokens' => [2, 0, 0, 0]]);
        $try('a negative token count', 'selected_tokens', ['tokens' => [0, -1, 0, 0]]);
        $try('a token repeated', 'selected_summit_betas', ['sb' => [2, 2]]);
        $try('a token not held', 'selected_summit_betas', ['sb' => [8]]);
        $try('Rerack', 'selected_summit_betas', ['sb' => [1]]);
        $try('Jumar on a Pitch nobody has climbed', 'selected_summit_betas', ['sb' => [3], 'cards' => [0, 0, 0, 0]], fn() => hold($g, [1, 2, 1, 3], [0, 0, 0, 0], 2, 2, [3]));
        $try('Jumar on a Pitch that another player has climbed', null, ['sb' => [3], 'cards' => [0, 0, 0, 0], 'water' => 0], function ($hex) use ($g) { hold($g, [1, 2, 1, 3], [0, 0, 0, 0], 2, 2, [3]); earlier($g, $hex, 1); }, function () use ($g) { hold($g, [0, 2, 1, 3], [0, 0, 0, 0], 0, 2, [3]); set($g, 'pitch_asset_tokens', [1 => ['gear']]); }); // the added Gear and the Water due, one ignored
        $try('extra_water without the token', 'extra_water', ['extra' => true]);
        $try('Extra Water without extra_water', 'extra_water', ['sb' => [5], 'extra' => false]);
        $try('Extra Water', null, ['sb' => [5], 'water' => 0], null, fn() => hold($g, [0, 1, 0, 1], [0, 0, 0, 0], 0, 2, [5]), ['cards' => [0, 1, 0, 1]]);
        $try('a Summit Beta token that covers nothing', null, ['sb' => [2]]);
        $try('nothing paid', 'requirements', ['cards' => [0, 0, 0, 0], 'water' => 0]);
        $try('a negative Water', 'requirements', ['water' => -1]);
        $none = [null, fn() => hold($g, [1, 1, 1, 0], [1, 0, 0, 0], 2, 2), ['cards' => [1, 1, 1, 0]]]; $try('a Pitch that asks for no Water and no Psych', null, ['pitch' => 23, 'cards' => [1, 1, 1, 1], 'tokens' => [1, 0, 0, 0], 'water' => 0], ...$none);
        foreach (['water', 'psych'] as $t) $try("a negative $t on a Pitch that asks for none", 'requirements', ['pitch' => 23, 'cards' => [1, 1, 1, 1], 'tokens' => [1, 0, 0, 0], 'water' => 0, $t => -1], ...$none);
        foreach (['sunny roof', 'sunny', 'roof', 'x y', ' '] as $t) $try("options '$t' on Dinkus Dog", 'trifecta_selections', ['trifecta' => $t]);
        $full = ['pitch' => 36, 'cards' => [2, 2, 1, 1], 'water' => 1, 'psych' => 1]; $rich = fn() => hold($g, [2, 2, 1, 3], [0, 0, 0, 0], 2, 2); $dry = [$rich, fn() => hold($g, [2, 2, 1, 3], [0, 0, 0, 0], 0, 2), ['water' => 0]];
        foreach (['', 'sunny', 'roof', 'roof sunny', 'sunny roof crack', 'sunny any', 'dark roof', 'sunny  roof'] as $t) $try("The Trifecta with '$t'", 'trifecta_selections', ['trifecta' => $t] + $full, ...$dry);
        $try('The Trifecta with options', null, ['trifecta' => 'shaded flake'] + $full, ...$dry);
        restore($g, $start); $hex = place($g, 1); character($g, 8); hold($g, [0, 1, 0, 2], [0, 0, 0, 0], 1, 0); check($c, climb($g, ['hex' => $hex] + $legal) === 'Bad value for: requirements' && $g->writes === [], 'Phil climbs without the die: refused');
        // climb itself doesn't check: a stored Risk It is replayed after its cards or Psych have changed
        restore($g, $start); $hex = place($g, 1); $g->climbingRules->climb(array_combine(SEVEN, [0, 0, 0, 0, 0, 0, 0]), [], array_combine(TYPES, [0, 0, 0, 0]), [], $hex, '1', [''], false); check($c, count(sent($g, 'confirmRequirements')) === 1, 'climb itself does not check');
    });

    // what a retreat leaves: one card in the next Rerack Phase, the statistic, one notification, nothing laid out (F5), no climb
    function retreated($g): array {
        $all = (function () { return $this->getAllDatas(); })->call($g);
        return array_keys(array_filter([
            'rerack_1' => vars($g)['rerack_1'] !== [A], 'times_retreated' => array_sum(array_map(fn($w) => $w[0] === 'playerStats.inc' && $w[1][0] === 'times_retreated' ? $w[1][1] : 0, $g->writes)) !== 1,
            'riskReturnAssets' => sent($g, 'riskReturnAssets') !== [['player_id' => A]], 'risked_assets' => vars($g)['risked_assets'] !== [] || ($all['risked_assets'] ?? []) !== [], 'risk_it_info' => vars($g)['risk_it_info'] !== [],
            'nextClimb' => transitions($g) !== ['nextClimb'], 'a climb' => sent($g, 'confirmRequirements') !== [], 'riskSummitBetaFace' => (vars($g)['riskSummitBetaFace'] ?? null) !== null, 'face_rolled' => (vars($g)['face_rolled'] ?? null) !== null,
        ]));
    }
    run('K6 paying the die', function ($c) {
        $g = newGame([4, 2, 3, 8, 5]); gather($g); $start = snapshot($g); $bad = []; $n = 0; $seen = []; $ways = ['the roll' => [], 'Continue' => [1], 'Lucky Chalkbag' => [11]];
        for ($i = 0; $i < 400; $i++) {
            // a Pitch one Asset short, and little left over
            restore($g, $start); $pitch = mt_rand(1, 35); $hex = place($g, $pitch); $need = array_values($g->pitches[$pitch]['requirements']); $pay = [0, 0, 0, 0]; foreach ([0, 1, 2, 3] as $k) $pay[$k] = $need[$k]; $pay[mt_rand(1, 3)] += $need[4];
            [$w, $p] = [$need[5], $need[6]]; $short = pick(array_keys(array_filter([...$pay, $w, $p]))); if ($short < 4) $pay[$short]--; elseif ($short === 4) $w--; else $p--;
            $left = [0, 0, 0, 0]; for ($k = mt_rand(0, 2); $k > 0; $k--) { $t = mt_rand(0, 3); if ($short < 4 && ($t === $short || $t > 0 && $need[4])) continue; $left[$t]++; }
            $board = [0, 0, 0, 0]; for ($k = mt_rand(0, 3) - 1; $k > 0; $k--) $board[mt_rand(0, 3)]++; $psych_left = $short === 5 ? 0 : mt_rand(0, 2);
            layOnBoard($g, $board); $spare = array_sum($left) + array_sum($board);
            $ready = snapshot($g);
            foreach ([1, 2, 3] as $face) {
                $can = $face === 1 || ($face === 2 ? $spare >= 2 : $spare >= 1 && $psych_left >= 1); $decisions = [];
                foreach ($ways as $way => $sb) {
                    restore($g, $ready); hold($g, array_map(fn($a, $b) => $a + $b, $pay, $left), [0, 0, 0, 0], $w, $p + $psych_left, $sb); $n++;
                    $got = risk($g, ['cards' => $pay, 'water' => $need[5], 'psych' => $need[6], 'hex' => $hex, 'pitch' => $pitch], $way === 'Lucky Chalkbag' ? 2 : $face); $what = "Pitch $pitch, laid " . j([$pay, $w, $p]) . ', left ' . j([$left, $board, $psych_left]) . ", face $face, $way";
                    if ($got !== null) { $bad[] = "$what: $got"; continue; }
                    if ($way !== 'the roll' && !($face === 1 && $way === 'Continue')) {
                        if (transitions($g) !== ['riskSummitBeta']) { $bad[] = "$what: " . j(transitions($g)); continue; }
                        if ($way === 'Lucky Chalkbag') set($g, 'forced_die_face', $face);
                        act($g, 'riskSummitBeta', $way === 'Continue' ? 'actConfirmRiskSummitBeta' : 'actConfirmLuckyChalkbag');
                    }
                    $decided = $face === 1 ? count(sent($g, 'confirmRequirements')) === 1 : transitions($g) === ['selectOpponent']; $decisions[$way] = $decided; $said = str_contains(logs($g), 'will choose an opponent');
                    if ($decided !== $can) $bad[] = "$what: " . ($decided ? 'pays' : 'retreats');
                    elseif ($way !== 'Continue' && $face > 1 && $said !== $can) $bad[] = "$what: the log says otherwise";
                    if (!$can && ($x = retreated($g))) $bad[] = "$what: the retreat leaves " . implode(', ', $x);
                    if ($can && $face > 1 && vars($g)['risk_it_info'] !== [$face]) $bad[] = "$what: risk_it_info " . j(vars($g)['risk_it_info']);
                    if ($face > 1 && $way === 'the roll' && !$can && $face === 3) { $own = str_contains(logs($g), 'would need that Psych'); if ($own !== ($p > 0 && $psych_left === 0)) $bad[] = "$what: the reason in the log"; }
                    @$seen["$way, face $face, " . ($can ? 'pays' : 'retreats')]++;
                }
            }
        }
        check($c, !$bad, count($bad) . " of $n differ" . ($bad ? ', first: ' . implode("\n   ", array_slice($bad, 0, 3)) : '')); check($c, count($seen) === 15, "$n rolls: " . j($seen));
        // an Energy Drink before Continue gives the Psych that was missing; without it the player retreats
        foreach ([[4, 1], [1]] as $sb) {
            restore($g, $start); $hex = place($g, 10); hold($g, [1, 1, 0, 1], [0, 0, 0, 0], 0, 1, $sb); $got = risk($g, ['cards' => [0, 1, 0, 1], 'psych' => 1, 'hex' => $hex, 'pitch' => 10], 3);
            if ($sb[0] === 4) act($g, 'riskSummitBeta', 'actConfirmEnergyDrink'); act($g, 'riskSummitBeta', 'actConfirmRiskSummitBeta');
            check($c, transitions($g) === [$sb[0] === 4 ? 'selectOpponent' : 'nextClimb'], ($sb[0] === 4 ? 'with' : 'without') . ' an Energy Drink: ' . j(transitions($g)));
            if ($sb[0] !== 4) continue;
            act($g, 'selectOpponent', 'actConfirmSelectedOpponent', [B, false]); $got = act($g, 'discardAssets', 'actConfirmAssetsForDiscard', [cardIds($g, [1, 0, 0, 0])]);
            check($c, $got === null && count(sent($g, 'confirmRequirements')) === 1 && vars($g)['resource_tracker'][A]['psych'] === 0 && vars($g)['pitch_tracker'][A] === ['0', $hex], 'the die paid, then the climb: Psych left ' . vars($g)['resource_tracker'][A]['psych']);
        }
    });

    run('K7 a Risk It with an Asset missing', function ($c) {
        $g = newGame([4, 2, 3, 8, 5]); gather($g); $start = snapshot($g);
        foreach ([ // what, Pitch, held cards, Water, Psych, tokens, paid cards; then the Water and Psych really paid, and the log
            ['a missing Water', 1, [0, 1, 0, 2], 0, 2, [], [0, 1, 0, 2], 0, 0], ['one of two Water', 4, [1, 1, 0, 0], 1, 0, [], [1, 1, 0, 0], 1, 0], ['a missing Psych', 10, [0, 2, 0, 1], 2, 0, [], [0, 2, 0, 1], 0, 0], ['one of two Psych', 9, [0, 1, 0, 1], 0, 1, [], [0, 1, 0, 1], 0, 1],
            ['a missing Card', 14, [1, 0, 0, 1], 3, 3, [], [1, 0, 0, 1], 1, 1], ['a missing Card with Extra Water', 14, [1, 0, 0, 1], 3, 3, [5], [1, 0, 0, 1], 0, 1],
        ] as [$what, $pitch, $cards, $water, $psych, $sb, $pay, $w, $p]) foreach (['the roll', 'after paying 2 Cards'] as $how) {
            restore($g, $start); $hex = place($g, $pitch); $need = $g->pitches[$pitch]['requirements']; layOnBoard($g, [0, 0, 2, 0]); $paying = $how !== 'the roll'; if ($paying && !$need['gear'] && !$need['crack']) $cards[2] += 2; elseif ($paying) $cards[2] += 2; hold($g, $cards, [0, 0, 0, 0], $water, $psych, $sb);
            $got = risk($g, ['cards' => $pay, 'water' => $sb ? 0 : $need['water'], 'psych' => $need['psych'], 'sb' => $sb, 'hex' => $hex, 'pitch' => $pitch], $paying ? 2 : 1); $log1 = $g->writes;
            if ($paying && $got === null) { act($g, 'selectOpponent', 'actConfirmSelectedOpponent', [B, false]); $got = act($g, 'discardAssets', 'actConfirmAssetsForDiscard', [cardIds($g, [0, 0, 2, 0])]); }
            $a = sent($g, 'confirmRequirements')[0] ?? null; if (!$a) { check($c, false, "$what, $how: no climb, " . j($got)); continue; } $own = $a['_private'][A]->args; $log = j($a['requirement_titles_for_log']);
            check($c, $a['water_psych_requirements'] === ['water' => $w, 'psych' => $p] && $own['water_psych_requirements'] === $a['water_psych_requirements'], "$what, $how: the payload " . j($a['water_psych_requirements']));
            check($c, statOf($g, 'water_spent') === $w && statOf($g, 'psych_spent') === $p, "$what, $how: the statistics " . statOf($g, 'water_spent') . ', ' . statOf($g, 'psych_spent'));
            check($c, str_contains($log, "$w Water") === ($w > 0) && str_contains($log, "$p Psych") === ($p > 0) && !str_contains(str_replace(["$w Water", "$p Psych", 'Extra Water'], '', $log), 'Water') && substr_count($log, 'Psych') === (int)($p > 0), "$what, $how: the log $log");
            $r = vars($g)['resource_tracker'][A]; $t = vars($g)['water_psych_tracker'][A]; check($c, [$r['water'], $r['psych']] === [$water - $w, $psych - $p] && $t === ['water' => $water - $w, 'psych' => $psych - $p] && (array)$a['player_water_psych'] === $t && (array)$own['player_water_psych'] === $t && [$own['player_resources']['water'], $own['player_resources']['psych']] === array_values($t), "$what, $how: left " . j($t));
        }
    });

    run('K8 a Climbing Card rolls the die after a Risk It', function ($c) {
        $g = newGame([4, 2, 3]); gather($g); $start = snapshot($g);
        foreach (['the roll' => 1, 'after a Lucky Chalkbag' => 2] as $how => $first) foreach ([1, 2, 3] as $face) foreach (['chalkbag', 'continue'] as $then) {
            if ($then === 'continue' && $face > 1) continue;
            restore($g, $start); $hex = place($g, 1); hold($g, [2, 0, 0, 2], [0, 0, 0, 0], 1, 1, [11, 1]); $deck = &$g->cards_and_tokens->cards; $card = array_values($g->cards_and_tokens->getCardsOfType('climbing', 16))[0]['id']; $deck[$card]['location_arg'] = '999'; unset($deck);
            risk($g, ['cards' => [0, 0, 0, 2], 'water' => 1, 'hex' => $hex, 'pitch' => 1], $first); if ($first === 2) { set($g, 'forced_die_face', 1); act($g, 'riskSummitBeta', 'actConfirmLuckyChalkbag'); }
            $saved = array_values(array_filter($g->writes, fn($w) => $w[0] === 'undoSavepoint')); $all = (function () { return $this->getAllDatas(); })->call($g); $what = "$how, face $face, $then";
            check($c, transitions($g) === ['drawClimbingCard'] && vars($g)['risk_it'] === false && ($saved[0][1][0] ?? null) === 'false' && $all['risk_it'] === false && ($all['risked_assets'] ?? []) === [], "$what: the risk is over after the climb, at the undo point and after F5: " . j([transitions($g), vars($g)['risk_it'], $saved[0][1] ?? null]));
            check($c, (vars($g)['face_rolled'] ?? null) === null, "$what: face_rolled " . j(vars($g)['face_rolled'] ?? null));
            if ($first === 2) hold($g, [2, 0, 0, 0], [0, 0, 0, 0], 1, 1, [11, 1]);
            set($g, 'forced_die_face', 2); $got = act($g, 'climbingCard', 'actConfirmClimbingCardChoice', ['b', (int)$card, 16]);
            check($c, $got === null && transitions($g) === ['riskSummitBeta'], "$what: the Climbing Card's roll " . j([$got, transitions($g)]));
            if ($then === 'continue') { $got = act($g, 'riskSummitBeta', 'actConfirmRiskSummitBeta'); check($c, $got === null && transitions($g) === [] && count(sent($g, 'retractRiskDie')) === 1, "$what: as before, only the die goes (P5.10): " . j(transitions($g))); continue; }
            set($g, 'forced_die_face', $face); act($g, 'riskSummitBeta', 'actConfirmLuckyChalkbag');
            check($c, transitions($g) === [$face === 1 ? 'selectPortaledge' : 'selectOpponent'] && sent($g, 'confirmRequirements') === [] && vars($g)['climbing_card_info']['face_rolled'] === $face, "$what: the card's reroll: " . j(transitions($g)));
            check($c, !str_contains(logs($g), 'climbs the pitch') && ($face !== 1 || str_contains(logs($g), 'will draw 3 cards')) && vars($g)['pitch_tracker'][A] === ['0', $hex], "$what: the card's log, and no second climb");
        }
    });

    run('K9 The Trifecta', function ($c) {
        $g = newGame([4, 2, 3]); gather($g); $start = snapshot($g); $type_objective = ['crack' => 5, 'slab' => 6, 'corner' => 7, 'arete' => 8, 'flake' => 13, 'roof' => 14]; $players = $g->loadPlayersBasicInfos();
        foreach (['sunny' => 4, 'shaded' => 3] as $exposure => $o1) foreach ($type_objective as $type => $o2) {
            restore($g, $start); $hex = place($g, 36); $g->setupRules->initSharedObjectives([3, 4, $o2], $players); change($g, 'shared_objectives_tracker', function (&$v) use ($o2) { $v[$o2]['player_counts'][A] = 2; }); hold($g, [2, 2, 1, 1], [0, 0, 0, 0], 1, 1); $before = vars($g)['score_tracker'][A]['objectives'];
            $got = climb($g, ['cards' => [2, 2, 1, 1], 'water' => 1, 'psych' => 1, 'hex' => $hex, 'pitch' => 36, 'trifecta' => "$exposure $type"]); $what = "$exposure $type"; $a = sent($g, 'confirmRequirements')[0] ?? null; if (!$a) { check($c, false, "$what: " . j($got)); continue; }
            $want = ['exposure' => $exposure, 'type' => $type]; check($c, vars($g)['trifecta_routes'][A] === $want && $a['trifecta'] === $want && $a['_private'][A]->args['trifecta'] === $want, "$what: the record and both payloads " . j($a['trifecta']));
            check($c, vars($g)['score_tracker'][A]['objectives'] - $before === 5 && $a['new_points'] === 8 && statOf($g, $exposure === 'sunny' ? 'stay_in_the_sun' : 'stay_in_the_shade') === 1 && statOf($g, $exposure === 'sunny' ? 'stay_in_the_shade' : 'stay_in_the_sun') === 0, "$what: 1 for the exposure and 4 for the third of the type: " . (vars($g)['score_tracker'][A]['objectives'] - $before) . ", $a[new_points] points");
            check($c, statOf($g, "climbed_$type") === 1 && array_sum(array_map(fn($t) => statOf($g, "climbed_$t"), array_keys($type_objective))) === 1 && substr_count(logs($g), 'climbs a ${exposure} ${type} Trifecta') === 1, "$what: the statistic and one log line");
        }
        // any other Pitch: nothing of it
        restore($g, $start); $hex = place($g, 1); hold($g, [0, 1, 0, 2], [0, 0, 0, 0], 1, 0); climb($g, ['cards' => [0, 1, 0, 2], 'water' => 1, 'hex' => $hex, 'pitch' => 1]); $a = sent($g, 'confirmRequirements')[0];
        check($c, array_filter(vars($g)['trifecta_routes'] ?? []) === array_filter($start[0]['trifecta_routes'] ?? []) && array_key_exists('trifecta', $a) && $a['trifecta'] === null && $a['_private'][A]->args['trifecta'] === null && !str_contains(logs($g), 'Trifecta'), 'Dinkus Dog: no Trifecta');
    });

    run('K10 one climb notification', function ($c) {
        $g = newGame([4, 2, 3]); gather($g); $private = ['player_resources', 'player_token_tracker', 'selected_resources_db', 'hand_assets', 'personal_objectives_tracker', 'hand_token_tracker', 'resource_tracker', 'asset_identifier'];
        $hex = place($g, 1); hold($g, [1, 1, 0, 3], [0, 1, 0, 0], 2, 1, [2, 1]); climb($g, ['cards' => [0, 0, 0, 2], 'tokens' => [0, 1, 0, 0], 'water' => 1, 'sb' => [2], 'hex' => $hex, 'pitch' => 1]);
        $all = array_filter($g->writes, fn($w) => str_starts_with($w[0], 'notify') && str_contains($w[1][$w[0] === 'notify.all' ? 0 : 1], 'Requirements')); $a = sent($g, 'confirmRequirements')[0];
        check($c, count($all) === 1 && array_keys($a['_private']) === [(int)A] && $a['_merge_private'] === true, count($all) . ' send, one recipient, merged');
        $public = array_diff_key($a, ['_private' => 0]); $own = $a['_private'][A]->args; check($c, !array_intersect(array_keys($public), $private), 'no private key in the public args: ' . j(array_keys($public)));
        // the cards left in the hand and the tokens held, nowhere in the public args
        $text = j($public); $left = array_diff(array_keys($g->getHandAssets(A)), []); check($c, count($left) === 3 && !array_filter($left, fn($id) => preg_match('/"?' . $id . '"?[:,\]}]/', $text) && !in_array((string)$id, array_map('strval', $a['selected_resources']), true) && str_contains($text, "\"$id\"")), 'no card of the hand in the public args');
        check($c, array_map('strval', $own['hand_assets']) === array_map('strval', $g->getHandAssets(A)) && $own['personal_objectives_tracker'] === vars($g)['personal_objectives_tracker'][A] && $own['player_token_tracker'] === vars($g)['hand_token_tracker'][A] && $own['hand_count'] === 3 && $a['hand_count'] === 3, 'the private args are the state after the climb');
        // the keys each body reads, from the client's source
        $js = str_replace("\r\n", "\n", file_get_contents('modules/js/Game.js')); $class = str_replace("\r\n", "\n", file_get_contents('modules/js/notifications/Climbing.js'));
        $body = function (string $source, string $name): string { if (!preg_match('/^([ \t]*)async ' . $name . '\(notif.*?\n(.*?)^\1\}/ms', $source, $m)) throw new LogicException("no $name"); return $m[2]; };
        $keys = function (string $body): array { preg_match_all('/\bnotif\.args\.(\w+)/', $body, $m); if (preg_match('/\bnotif\.args\b(?!\.)|\bnotif\b(?!\.)/', str_replace('this.climb(notif)', '', preg_replace('#//.*#', '', $body)))) throw new LogicException('args read as a whole'); return array_values(array_unique($m[1])); };
        $shared = $keys($body($class, 'climb')); $yours = array_unique([...$keys($body($class, 'confirmYourRequirements')), ...$shared]); $theirs = array_unique([...$keys($body($class, 'confirmOpponentRequirements')), ...$shared]);
        check($c, count($yours) > 8 && !array_diff($yours, array_keys($own)), 'the climber\'s body reads ' . j(array_values($yours)) . ', missing ' . j(array_values(array_diff($yours, array_keys($own)))));
        check($c, count($theirs) > 8 && !array_diff($theirs, array_keys($public)), 'the others\' body reads ' . j(array_values($theirs)) . ', missing ' . j(array_values(array_diff($theirs, array_keys($public)))));
        check($c, substr_count($js, "registerNotification('confirmRequirements'") === 1 && !preg_match('/confirm(Your|Opponent)Requirements\'/', preg_replace("/queryOrWarn\\([^)]*\\)/", '', $js)), 'one registration');
        // each copy translates what its own log line names
        foreach (['public' => $public, 'private' => $own] as $which => $x) check($c, in_array('requirement_titles_for_log', $x['i18n'], true) && in_array('pitch_for_log', $x['i18n'], true) && in_array('tokens_for_log', $x['i18n'], true) && !array_diff($x['i18n'], array_keys($x)), "$which i18n " . j($x['i18n']));
    });

    run('K11 the bail', function ($c) {
        $g = newGame([4, 2, 3, 8, 5]); $start = snapshot($g);
        check($c, act($g, 'climbOrRest', 'actConfirmBail', [(int)A]) === 'Bad value for: bail' && $g->writes === [] && snapshot($g) === $start, 'refused while a Pitch is available, from The Ground');
        $tried = ['refused' => 0, 'allowed' => 0]; $bad = [];
        foreach (range(1, 60) as $i) {
            restore($g, $start); foreach (range(1, mt_rand(1, 7)) as $k) { $free = $g->boardModel->climbablePitches(A); if (!$free) break; $g->boardModel->climb(A, (string)pick($free)); if ($k === 3) $g->setGlobalVariable('headwall_revealed', true); }
            $s = snapshot($g); $g->writes = []; $stuck = !$g->boardModel->climbablePitches(A); $got = act($g, 'climbOrRest', 'actConfirmBail', [(int)A]);
            if ($stuck ? $got !== null || transitions($g) !== ['nextClimb'] : $got !== 'Bad value for: bail' || $g->writes !== [] || snapshot($g) !== $s) $bad[] = j([vars($g)['pitch_tracker'][A], $got]); $tried[$stuck ? 'allowed' : 'refused']++;
        }
        // boxed in: every neighbour climbed; the bail costs 1 Water and 1 Psych, and the payload has what is left
        $stuck = function (array $route) use ($g, $start) { restore($g, $start); set($g, 'headwall_revealed', false); change($g, 'pitch_tracker', function (&$v) use ($route) { $v[A] = $route; }); };
        restore($g, $start); foreach (['1', '2', '9'] as $h) $g->boardModel->climb(A, $h); hold($g, [0, 0, 0, 0], [0, 0, 0, 0], 2, 1);
        $next = array_map('strval', $g->boardModel->climbablePitches(A)); check($c, count($next) > 0 && act($g, 'climbOrRest', 'actConfirmBail', [(int)A]) === 'Bad value for: bail', 'after three climbs, still a Pitch: refused');
        for ($k = 0; $k < 400; $k++) { restore($g, $start); while ($free = $g->boardModel->climbablePitches(A)) { if (count(vars($g)['pitch_tracker'][A]) > 7) break; $g->boardModel->climb(A, (string)pick($free)); } if (!$free) break; }
        hold($g, [0, 0, 0, 0], [0, 0, 0, 0], 2, 0); $route = vars($g)['pitch_tracker'][A]; $got = act($g, 'climbOrRest', 'actConfirmBail', [(int)A]); $a = sent($g, 'confirmBail')[0] ?? [];
        check($c, !$free && $got === null && (array)($a['player_water_psych'] ?? []) === ['water' => 1, 'psych' => 0] && transitions($g) === ['nextClimb'], 'no Pitch left on ' . j($route) . ': allowed, ' . j([$got, $a['player_water_psych'] ?? null]));
        check($c, !$bad, count($bad) . ' of 60 routes differ (' . j($tried) . ')' . ($bad ? ", first: $bad[0]" : ''));
        // in climbOrRest a player always has a Pitch or a bail; a bailed route goes on from the Pitch below
        check($c, count(vars($g)['pitch_tracker'][A]) >= 1, 'the route after it: ' . j(vars($g)['pitch_tracker'][A]));
    });

    foreach (['the desert' => [4, 2, 3], 'the forest' => [4, 2, 3, 8, 5]] as $where => $chars) run("K12 the shared objectives, $where", function ($c) use ($chars) {
        $g = newGame($chars); $start = snapshot($g); $players = $g->loadPlayersBasicInfos(); $desert = vars($g)['board'] === 'desert'; $names = array_column($g->shared_objectives, 'name'); $of = fn(callable $f) => array_values(array_filter(array_keys($g->pitches), fn($p) => $p != 36 && in_array((string)$p, array_column($g->db['board'], 'pitch_id'), true) && $f($g->pitches[$p])));
        // one climb: on a hex (null: the next of the first row) with a Pitch (null: the one there); returns the objective points
        $go = function (?int $hex, ?int $pitch, string $options = '') use ($g): int {
            $hex ??= count(vars($g)['pitch_tracker'][A]); if ($pitch !== null) foreach ($g->db['board'] as $h => $r) if ((int)$r['pitch_id'] === $pitch) { $g->db['board'][$h]['pitch_id'] = $g->db['board'][$hex]['pitch_id']; $g->db['board'][$hex]['pitch_id'] = (string)$pitch; break; }
            $before = vars($g)['score_tracker'][A]['objectives']; $g->climbingRules->climb(array_combine(SEVEN, [0, 0, 0, 0, 0, 0, 0]), [], array_combine(TYPES, [0, 0, 0, 0]), [], (string)$hex, (string)$g->db['board'][$hex]['pitch_id'], explode(' ', $options), false); return vars($g)['score_tracker'][A]['objectives'] - $before;
        };
        $expect = function (string $what, int $id, string $stat, array $climbs, array $points, int $met = 1, int $first = 0) use ($c, $g, $start, $players, $go, $names) {
            restore($g, $start); if (isset(vars($g)['shared_objectives_tracker'][11])) change($g, 'score_tracker', function (&$v) { $v[A]['objectives'] = 0; }); change($g, 'headwall_revealed', function (&$v) { $v = true; });
            $g->setupRules->initSharedObjectives([$id], $players); $g->bga->playerStats->values = []; $got = array_map(fn($x) => $go(...$x), $climbs);
            check($c, $got === $points && statOf($g, $stat) === array_sum($points) && statOf($g, 'shared_objectives_points') === array_sum($points) && statOf($g, 'shared_objectives_met') === $met && in_array($stat, $names, true), "$what: points " . j($got) . ", $stat " . statOf($g, $stat) . ', met ' . statOf($g, 'shared_objectives_met'));
        };
        $hexes = fn(array $d, array $f) => array_map(fn($h) => [$h, null], $desert ? $d : $f); $pitches = fn(array $p) => array_map(fn($x) => [null, (int)$x], $p);
        $expect('Ridgeline Challenge, north', 1, 'ridgeline_challenge_north', $hexes([1, 9, 16, 22, 27], [1, 11, 20, 28, 35]), [0, 0, 0, 5, 0]);
        $expect('Ridgeline Challenge, south', 2, 'ridgeline_challenge_south', $hexes([8, 15, 21, 26, 30], [10, 19, 27, 34, 40]), [0, 0, 0, 5, 0]);
        $expect('Stay in the Shade', 3, 'stay_in_the_shade', [...$pitches([...array_slice($of(fn($p) => $p['shade'] === 1), 0, 3), $of(fn($p) => $p['shade'] === 0)[0]]), [null, 36, 'shaded slab']], [1, 1, 1, 0, 1]);
        $expect('Stay in the Sun', 4, 'stay_in_the_sun', [...$pitches([...array_slice($of(fn($p) => $p['shade'] === 0), 0, 3), $of(fn($p) => $p['shade'] === 1)[0]]), [null, 36, 'sunny slab']], [1, 1, 1, 0, 1]);
        foreach (['crack' => [5, 'jolly_jammer'], 'slab' => [6, 'smear_campaign'], 'corner' => [7, 'star_stemmer'], 'arete' => [8, 'exposure_junkie'], 'flake' => [13, 'flake_freak'], 'roof' => [14, 'pull-up_champion']] as $type => [$id, $stat]) {
            $own = $of(fn($p) => $p['type'] === $type); $own[3] ??= $own[2]; $other = $of(fn($p) => $p['type'] !== $type)[0];
            $expect("three of a type, $type", $id, $stat, $pitches([$own[0], $other, $own[1], $own[2], $own[3]]), [0, 0, 0, 4, 0]); $expect("$type with The Trifecta", $id, $stat, [...$pitches([$own[0], $own[1]]), [null, 36, "sunny $type"]], [0, 0, 4]);
            // The Trifecta counts only as the type its climber chose (R-38)
            $expect("$type, The Trifecta as another type", $id, $stat, [...$pitches([$own[0], $own[1]]), [null, 36, $type === 'crack' ? 'sunny slab' : 'sunny crack']], [0, 0, 0], 0);
        }
        $expect('Grand Traverse', 9, 'grand_traverse', $hexes([1, 2, 3, 4, 5], [1, 2, 3, 4, 5]), [0, 0, 0, 4, 0]);
        $expect('Grand Traverse, not across two rows', 9, 'grand_traverse', $hexes([6, 7, 8, 9, 10], [8, 9, 10, 11, 12]), [0, 0, 0, 0, 0], 0);
        $six = array_map(fn($t) => (int)$of(fn($p) => $p['type'] === $t)[0], ['crack', 'slab', 'corner', 'arete', 'flake', 'roof']);
        $expect('All-Arounding', 10, 'all-arounding', $pitches($six), [0, 0, 0, 0, 0, 6]); $expect('All-Arounding with The Trifecta', 10, 'all-arounding', [...$pitches(array_slice($six, 0, 5)), [null, 36, 'sunny roof']], [0, 0, 0, 0, 0, 6]);
        $expect('The Elitist', 11, 'the_elitist', $pitches([$of(fn($p) => $p['value'] === 2)[0], ...array_slice($of(fn($p) => $p['value'] === 1), 0, 2), $of(fn($p) => $p['value'] === 2)[1]]), [0, -4, 0, 0], -1);
        $expect('A Day in the Alpine', 12, 'a_day_in_the_alpine', $hexes([1, 9, 16, 22, 27, 31], [1, 11, 20, 28, 35, 41]), [0, 0, 0, 1, 1, 1]);
        foreach ([15 => 'stonemaster', 16 => 'off-width_aficionado'] as $id => $stat) $expect("$stat is scored at the end of the game", $id, $stat, $pitches([1, 2, 3]), [0, 0, 0], 0);
    });


    $n = 0; foreach ($results as $case => $checks) { $bad = array_filter($checks, fn($x) => !$x[0]); $ok = !$bad && $checks; if ($ok) $n++; echo $ok ? 'PASS ' : 'FAIL ', $case, ' (', count($checks), " checks)\n"; foreach ($bad as $x) echo '   ', $x[1], "\n"; }
    echo $n === count($results) ? 'PASS' : 'FAIL', " $n/", count($results), " cases\n"; exit($n === count($results) ? 0 : 1);
}
