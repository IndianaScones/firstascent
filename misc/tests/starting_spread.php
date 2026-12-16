<?php
/*
 * Starting-Spread and character-choice harness (P5.2 gate 1, decision 8; MIGRATION_PLAN.md P5.2).
 *
 * Drives Rules\Setup::drawStartingSpread (R-6, R-10) and Rules\Setup::confirmCharacter (D7's input check, R-13's
 * tokens) through stubs: a fake Deck with ordered locations, and a fake Game whose methods are limited to the real
 * Game's method set (modules/php/Game.php, its UtilTrait and the framework's Table in _ide_helper.php), so a call the
 * real Game couldn't answer fails here too. getAssetType, getGlobalVariable, setGlobalVariable and formatLogTitles are
 * the real UtilTrait's; Model\Players and Model\Cards (checkSpread, since P5.3) are the real ones. Any PHP warning or
 * notice fails the case.
 *
 * Usage (CLI only, from the repo root):
 *   php misc/tests/starting_spread.php [path/to/Setup.php]
 * The optional path runs another Setup.php (a mutant, or an older version) against the same cases.
 * Exit code 0 when every case passes, 1 otherwise.
 */

namespace Bga\GameFramework {
    abstract class Table {}
    class SystemException extends \Exception {}
    class VisibleSystemException extends \Exception {}
}

namespace Bga\GameFramework\Actions\Types {
    #[\Attribute] class IntParam { public function __construct(mixed ...$args) {} }
}

namespace Bga\Games\FirstAscent\Harness {

    // An Asset/Summit Beta deck: each location ordered by location_arg, the top being the highest (as Deck's).
    class FakeDeck {
        public array $cards = [];
        public function __construct(private \Closure $write) {}
        public function add(string $type, int $typeArg, string $location): string {
            $id = (string)(count($this->cards) + 1);
            $this->cards[$id] = ['id' => $id, 'type' => $type, 'type_arg' => (string)$typeArg, 'location' => $location, 'location_arg' => $this->extreme($location, true) + 1];
            return $id;
        }
        private function extreme(string $location, bool $max): int {
            $args = array_map(fn($c) => (int)$c['location_arg'], array_filter($this->cards, fn($c) => $c['location'] === $location));
            return $args ? ($max ? max($args) : min($args)) : 0;
        }
        // bottom to top
        public function order(string $location): array {
            $in = array_filter($this->cards, fn($c) => $c['location'] === $location);
            uasort($in, fn($a, $b) => (int)$a['location_arg'] <=> (int)$b['location_arg']);
            return array_map("strval", array_keys($in));
        }
        public function getCardOnTop(string $location): ?array { $o = $this->order($location); return $o ? $this->cards[end($o)] : null; }
        private int $draws = 0;
        public function pickCardForLocation(string $from_location, string $to_location, int $location_arg = 0): ?array {
            if (++$this->draws > 200) throw new \LogicException('more than 200 draws: the loop does not end');
            $c = $this->getCardOnTop($from_location);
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
        public function insertCardOnExtremePosition(int $card_id, string $location, bool $bOnTop): void {
            ($this->write)('deck.insertCardOnExtremePosition', [$card_id, $location, $bOnTop]);
            $arg = $bOnTop ? $this->extreme($location, true) + 1 : $this->extreme($location, false) - 1;
            $this->cards[(string)$card_id]['location'] = $location; $this->cards[(string)$card_id]['location_arg'] = (string)$arg;
        }
        // deterministic: cuts the location in half and puts the bottom half on top (the bottom card ends in the middle)
        public function shuffle(string $location): void {
            ($this->write)('deck.shuffle', [$location]);
            $o = $this->order($location); $h = intdiv(count($o), 2);
            foreach (array_merge(array_slice($o, $h), array_slice($o, 0, $h)) as $i => $id) $this->cards[$id]['location_arg'] = (string)($i + 1);
        }
    }

    // bga->globals (arrays, as bga->globals->get returns them), bga->notify, gamestate
    class FakeGlobals {
        public array $values = [];
        public function __construct(private \Closure $write) {}
        public function get(string $name): mixed { return $this->values[$name] ?? null; }
        public function set(string $name, mixed $value): void { ($this->write)('globals.set', [$name]); $this->values[$name] = json_decode(json_encode($value), true); }
    }
    class FakeNotify {
        public function __construct(private \Closure $write) {}
        public function all(string $notifName, mixed $message = '', array $args = []): void { ($this->write)('notify.all', [$notifName, $args]); }
        public function player(int $playerIdOrNo, string $notifName, mixed $message = '', array $args = []): void { ($this->write)('notify.player', [$playerIdOrNo, $notifName, $args]); }
    }
    class FakeBga { public function __construct(public FakeGlobals $globals, public FakeNotify $notify) {} }
    class FakeGamestate {
        public function __construct(private \Closure $write) {}
        public function nextState(string $transition = ''): void { ($this->write)('gamestate.nextState', [$transition]); }
    }
    // material's characters, logging each read
    class ReadLog implements \ArrayAccess {
        public array $reads = [];
        public function __construct(private array $data) {}
        public function offsetExists(mixed $k): bool { return isset($this->data[$k]); }
        public function offsetGet(mixed $k): mixed { $this->reads[] = $k; return $this->data[$k]; }
        public function offsetSet(mixed $k, mixed $v): void { throw new \LogicException('characters written'); }
        public function offsetUnset(mixed $k): void { throw new \LogicException('characters written'); }
    }
}

namespace {
    use Bga\Games\FirstAscent\Harness\{FakeDeck, FakeGlobals, FakeNotify, FakeBga, FakeGamestate, ReadLog};

    if (PHP_SAPI !== 'cli') { exit; }
    function clienttranslate(string $s): string { return $s; }
    set_error_handler(function (int $no, string $str, string $file, int $line) { throw new ErrorException("$str ($file:$line)", 0, $no, $file, $line); });

    $setupPath = $argv[1] ?? 'modules/php/Rules/Setup.php';
    foreach (['modules/php/Game.php', 'modules/php/UtilTrait.php', 'modules/php/Model/Players.php', 'modules/php/Model/Cards.php', '_ide_helper.php', 'material.inc.php', $setupPath] as $f) {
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
    $REAL = methodNames(file_get_contents('modules/php/Game.php')) + methodNames(file_get_contents('modules/php/UtilTrait.php'))
          + methodNames(file_get_contents('_ide_helper.php'), 'Table');

    require 'modules/php/UtilTrait.php';

    // the fake Game: each stub method exists only if the real Game has a method of that name
    $stubs = [
        'getCollectionFromDB' => <<<'PHP'
    public function getCollectionFromDB(string $sql, bool $bSingleValue = false): array {
        if (preg_match("/^SELECT card_id FROM cards_and_tokens WHERE card_location='(\\w+)'$/", $sql, $m)) {
            $out = []; foreach ($this->cards_and_tokens->cards as $c) { if ($c['location'] === $m[1]) $out[$c['id']] = ['card_id' => $c['id']]; }
            ksort($out); return $out;
        }
        throw new \LogicException("unexpected SQL: $sql");
    }
PHP,
        'DbQuery' => <<<'PHP'
    public function DbQuery(string $sql): bool {
        $this->write('DbQuery', [$sql]);
        if (preg_match("/^UPDATE cards_and_tokens SET card_location_arg='(\\d+)' WHERE card_id='(\\d+)'$/", $sql, $m)) { $this->cards_and_tokens->cards[$m[2]]['location_arg'] = $m[1]; }
        return true;
    }
PHP,
        'reloadPlayersBasicInfos' => "    public function reloadPlayersBasicInfos(): void { \$this->write('reloadPlayersBasicInfos', []); }",
        'getActivePlayerId' => "    public function getActivePlayerId(): string { return \$this->activePlayer; }",
        'getPlayerNameById' => "    public function getPlayerNameById(int \$player_id): string { return \"name\$player_id\"; }",
        'updateResourceTracker' => "    function updateResourceTracker(...\$args) { \$this->write('updateResourceTracker', \$args); }",
    ];
    $code = "namespace Bga\\Games\\FirstAscent;\nclass Game extends \\Bga\\GameFramework\\Table {\n    use UtilTrait;\n"
        . "    public \$cards_and_tokens; public \$bga; public \$gamestate; public \$pitches; public \$summit_beta_tokens; public \$shared_objectives;\n"
        . "    public \$asset_cards; public \$climbing_cards; public \$personal_objectives; public \$characters;\n"
        . "    public Model\\Players \$playersModel; public Model\\Cards \$cardsModel; public string \$activePlayer = ''; public array \$writes = [];\n"
        . "    public function __construct() {\n        require 'material.inc.php';\n        \$this->characters = new \\Bga\\Games\\FirstAscent\\Harness\\ReadLog(\$this->characters);\n"
        . "        \$w = fn(string \$what, array \$args) => \$this->write(\$what, \$args);\n"
        . "        \$this->cards_and_tokens = new \\Bga\\Games\\FirstAscent\\Harness\\FakeDeck(\$w);\n"
        . "        \$this->bga = new \\Bga\\Games\\FirstAscent\\Harness\\FakeBga(new \\Bga\\Games\\FirstAscent\\Harness\\FakeGlobals(\$w), new \\Bga\\Games\\FirstAscent\\Harness\\FakeNotify(\$w));\n"
        . "        \$this->gamestate = new \\Bga\\Games\\FirstAscent\\Harness\\FakeGamestate(\$w);\n"
        . "        \$this->playersModel = new Model\\Players(\$this);\n        \$this->cardsModel = new Model\\Cards(\$this);\n    }\n"
        . "    public function write(string \$what, array \$args): void { \$this->writes[] = [\$what, \$args]; }\n";
    foreach ($stubs as $name => $body) { if (isset($REAL[strtolower($name)])) $code .= $body . "\n"; }
    $code .= "}\n";
    require 'modules/php/Model/Players.php';
    require 'modules/php/Model/Cards.php';
    eval($code);
    require $setupPath;

    // ---------- the cases ----------
    $results = []; $fails = 0;
    function check(string $case, bool $ok, string $what): void { global $results, $fails; $results[$case][] = [$ok, $what]; if (!$ok) $fails++; }
    function run(string $case, callable $f): void {
        try { $f(); } catch (Throwable $t) { check($case, false, 'threw ' . get_class($t) . ': ' . $t->getMessage()); }
    }
    const TYPE_ARG = ['gear' => 22, 'face' => 15, 'crack' => 1, 'slab' => 8];

    // a game whose asset deck holds $top (first listed on top) over a mixed filler; returns [game, ids of $top in order]
    function spreadGame(array $top): array {
        $g = new \Bga\Games\FirstAscent\Game();
        $d = $g->cards_and_tokens;
        foreach (['crack', 'slab', 'face', 'gear', 'crack', 'slab', 'face', 'gear'] as $t) $d->add('asset', TYPE_ARG[$t], 'asset_deck');
        $ids = [];
        foreach (array_reverse($top) as $t) array_unshift($ids, $d->add('asset', TYPE_ARG[$t], 'asset_deck'));
        $ident = []; foreach ($d->cards as $c) $ident[$c['id']] = $c['type_arg'];
        $g->setGlobalVariable('asset_identifier', $ident);
        $g->writes = [];
        return [$g, $ids];
    }
    function spreadBySlot(\Bga\Games\FirstAscent\Game $g): array {
        $out = [];
        foreach ($g->cards_and_tokens->cards as $c) if ($c['location'] === 'the_spread') $out[] = [(int)$c['location_arg'], $c['id']];
        sort($out);
        return $out;
    }
    function spreadCase(string $case, array $top, array $wantSlots, array $wantDiscard): void {
        run($case, function () use ($case, $top, $wantSlots, $wantDiscard) {
            [$g, $ids] = spreadGame($top);
            (new \Bga\Games\FirstAscent\Rules\Setup($g))->drawStartingSpread();
            $slots = spreadBySlot($g);
            $want = []; foreach ($wantSlots as $i => $k) $want[] = [$i + 1, $ids[$k]];
            check($case, $slots === $want, 'the Spread by slot: ' . json_encode($slots) . ', expected ' . json_encode($want));
            $disc = $g->cards_and_tokens->order('discard');
            $wd = array_map(fn($k) => $ids[$k], $wantDiscard);
            check($case, $disc === $wd, 'the discard pile, bottom to top: ' . json_encode($disc) . ', expected ' . json_encode($wd));
            check($case, $g->cardsModel->checkSpread() === true, 'the Spread is not 4 of a kind');
            check($case, count($g->cards_and_tokens->order('the_spread')) === 4, 'four cards on the Spread');
        });
    }
    // H1: a polychrome start: no discard, slots 1-4 in draw order
    spreadCase('H1 polychrome', ['gear', 'face', 'crack', 'slab'], [0, 1, 2, 3], []);
    // H2: one pass: slot 4's card on top of the discard, its replacement in slot 4
    spreadCase('H2 one pass', ['gear', 'gear', 'gear', 'gear', 'face'], [0, 1, 2, 4], [3]);
    // H3: three passes: the first 3 Gear and the Face in slot 4; the 4th, 5th and 6th Gear discarded, the 6th on top
    spreadCase('H3 three passes', ['gear', 'gear', 'gear', 'gear', 'gear', 'gear', 'face'], [0, 1, 2, 6], [3, 4, 5]);
    // H4: seven passes (10 Gear, then a Slab), past the old loop's four: no warning, four cards on the Spread
    spreadCase('H4 seven passes', array_merge(array_fill(0, 10, 'gear'), ['slab']), [0, 1, 2, 10], [3, 4, 5, 6, 7, 8, 9]);
    // H4b: a Skill type, the same: four Face Cards, then a Crack
    spreadCase('H4b four Face', ['face', 'face', 'face', 'face', 'crack'], [0, 1, 2, 4], [3]);

    // the character choice: players 2001-2003, available_characters [3, 8, 10] (ints, as setup writes them)
    function choiceGame(): \Bga\Games\FirstAscent\Game {
        $g = new \Bga\Games\FirstAscent\Game();
        $g->setGlobalVariable('available_characters', [3, 8, 10]);
        $g->setGlobalVariable('player_names_and_colors', [2001 => ['name' => 'A'], 2002 => ['name' => 'B'], 2003 => ['name' => 'C']]);
        $g->setGlobalVariable('personal_objective_deck', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        $g->setGlobalVariable('personal_objectives', []);
        $g->setGlobalVariable('personal_objectives_tracker', []);
        $g->setGlobalVariable('hand_token_tracker', [2001 => [], 2002 => [], 2003 => []]);
        for ($i = 1; $i <= 12; $i++) $g->cards_and_tokens->add('summit_beta', $i, 'summit_beta_supply');
        $g->writes = [];
        return $g;
    }
    function refused(string $case, \Bga\Games\FirstAscent\Game $g, string $player, int $character): void {
        $g->activePlayer = $player; $g->writes = []; $g->characters->reads = [];
        $before = $g->bga->globals->values;
        try {
            (new \Bga\Games\FirstAscent\Rules\Setup($g))->confirmCharacter((int)$player, $character);
            check($case, false, "character $character accepted");
        } catch (\Bga\GameFramework\SystemException $e) {
            check($case, $e->getMessage() === 'Bad value for: character', "character $character refused: " . $e->getMessage());
        } catch (Throwable $t) {
            check($case, false, "character $character: " . get_class($t) . ': ' . $t->getMessage());
        }
        check($case, $g->writes === [], "no write before the refusal: " . json_encode(array_column($g->writes, 0)));
        check($case, $g->characters->reads === [], 'no read of the characters before the refusal: ' . json_encode($g->characters->reads));
        check($case, $g->bga->globals->values === $before, 'the globals unchanged');
    }
    $chosen = null;
    run('H5 an offered id passes', function () use (&$chosen) {
        $g = choiceGame(); $g->activePlayer = '2001';
        (new \Bga\Games\FirstAscent\Rules\Setup($g))->confirmCharacter(2001, 10);
        check('H5 an offered id passes', end($g->writes) === ['gamestate.nextState', ['confirmCharacter']], 'ends with nextState(confirmCharacter)');
        check('H5 an offered id passes', $g->getGlobalVariable('available_characters') === [3, 8], 'available_characters: ' . json_encode($g->getGlobalVariable('available_characters')));
        $chosen = $g;
    });
    run('H5 refused: not offered', fn() => refused('H5 refused: not offered', choiceGame(), '2001', 5));
    run('H5 refused: already chosen', function () use (&$chosen) { if ($chosen) refused('H5 refused: already chosen', $chosen, '2002', 10); else check('H5 refused: already chosen', false, 'no game from the first H5 case'); });
    run('H5 refused: outside 1-12', fn() => refused('H5 refused: outside 1-12', choiceGame(), '2001', 13));
    run('H5 refused: 0 (the zombie character)', fn() => refused('H5 refused: 0 (the zombie character)', choiceGame(), '2001', 0));

    // H6 (R-13): Phil's 2 tokens at his Confirm, after the personal objectives, before nextState; none for another character
    function notifSequence(\Bga\Games\FirstAscent\Game $g): array {
        $out = [];
        foreach ($g->writes as [$what, $args]) {
            if ($what === 'notify.all') $out[] = 'all:' . $args[0];
            elseif ($what === 'notify.player') $out[] = 'player:' . $args[1];
            elseif ($what === 'gamestate.nextState') $out[] = 'nextState:' . $args[0];
        }
        return $out;
    }
    run('H6 Phil at his Confirm', function () {
        $g = choiceGame(); $g->activePlayer = '2002';
        (new \Bga\Games\FirstAscent\Rules\Setup($g))->confirmCharacter(2002, 8);
        $want = ['all:confirmCharacter', 'all:dealOpponentObjectives', 'player:dealPersonalObjectives', 'all:confirmSummitBetaOpponent', 'all:confirmSummitBetaOpponent',
            'player:confirmSummitBeta', 'player:confirmSummitBeta', 'nextState:confirmCharacter'];
        check('H6 Phil at his Confirm', notifSequence($g) === $want, 'notifications: ' . json_encode(notifSequence($g)));
        $hand = $g->cards_and_tokens->order('2002');
        check('H6 Phil at his Confirm', count($hand) === 2, 'two tokens in his hand: ' . json_encode($hand));
        $tracker = $g->getGlobalVariable('hand_token_tracker', true)[2002] ?? null;
        check('H6 Phil at his Confirm', $tracker === [1 => $hand[1], 2 => $hand[0]] || $tracker === [1 => $hand[0], 2 => $hand[1]], 'hand_token_tracker: ' . json_encode($tracker));
        $players = array_unique(array_map(fn($w) => $w[1][0], array_filter($g->writes, fn($w) => $w[0] === 'notify.player')));
        check('H6 Phil at his Confirm', array_values($players) === [2002], 'private notifications to the chooser only: ' . json_encode(array_values($players)));
    });
    run('H6 no tokens for another character', function () {
        $g = choiceGame(); $g->activePlayer = '2003';
        (new \Bga\Games\FirstAscent\Rules\Setup($g))->confirmCharacter(2003, 3);
        check('H6 no tokens for another character', notifSequence($g) === ['all:confirmCharacter', 'all:dealOpponentObjectives', 'player:dealPersonalObjectives', 'nextState:confirmCharacter'], 'notifications: ' . json_encode(notifSequence($g)));
        check('H6 no tokens for another character', $g->cards_and_tokens->order('2003') === [], 'no token in the hand');
    });

    // ---------- the summary ----------
    $passed = 0;
    foreach ($results as $case => $checks) {
        $ok = !in_array(false, array_column($checks, 0), true);
        if ($ok) $passed++;
        echo ($ok ? 'PASS ' : 'FAIL ') . $case . "\n";
        foreach ($checks as [$c, $what]) if (!$c) echo "     - $what\n";
    }
    echo ($fails ? 'FAIL' : 'PASS') . ' ' . $passed . '/' . count($results) . " cases (Setup: $setupPath)\n";
    exit($fails ? 1 : 0);
}
