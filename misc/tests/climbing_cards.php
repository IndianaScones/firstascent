<?php
/*
 * Climbing Cards harness (P5.6 gate 2; MIGRATION_PLAN.md P5.6).
 *
 * Plays every Climbing Card, both options and every face of the Risk Die, on the real server code: a real climb draws the
 * card, and each state it goes to (an opponent, a discard, The Portaledge, a steal, a token, the Spread) is played through its
 * State class until the next player's turn. Then it compares, for each of three players, what changed with what the card says:
 * Water and Psych, Asset Cards in the hand and on the Asset Board, Technique tokens and Summit Beta tokens. It also compares
 * resource_tracker with the Cards really held, and the last Water and Psych sent to the page with the server's.
 *
 * And since P5.7 the Cool-headed Crimper's draw (Rules\ClimbingCards): a climber who quits with one card or with two in play
 * (N9), what the choice between the two refuses (N10), and that an undo only goes back to the savepoint (N11).
 *
 * CARDS below is written from the printed cards (img/climbing_cards.jpg), never from their a_args and b_args, which are what
 * the server plays. effect_a and effect_b in material.inc.php say the same, except card 48 b's: it names a Gear Card where the
 * printed card has the Crack symbol.
 *
 * The fakes and helpers are climbing.php's: the file is loaded up to its cases.
 *
 * Usage (CLI only, from the repo root):
 *   php misc/tests/climbing_cards.php [--game=path] [--only=N2] [--known] [--verbose]
 * --game runs another Game.php (a mutant) against the same cases. --known prints the mismatches of KNOWN again, as found.
 * Exit code 0 when every case passes, 1 otherwise. A mismatch of KNOWN is reported and doesn't fail the case; one that no
 * longer happens does.
 */

namespace {
    if (PHP_SAPI !== 'cli') { exit; }
    const CLIMBING_FAKES_ONLY = true;
    require __DIR__ . '/climbing.php';
    $cc = getopt('', ['known', 'verbose']);

    // ---------- what the cards say ----------
    // "me": the climber; "opp": the chosen player; "others": all but the climber; "all"; "sunny": the players on a sunny Pitch.
    // A type alone is a Card in the hand; board_ is one on the Asset Board. Where the player chooses, this harness always
    // chooses the same: gains a Crack Card for "1 Skill Card", a Face Card for "1 Card", a Balance Token for "any Technique
    // Token"; loses a Slab Card for "1 Skill Card", a Gear Card for "1 Card"; and steals a Slab Card for "1 Card".
    const CARDS = [
        '1a' => 'me: water-1 power+1', '1b' => 'me: gear-1 water+1',
        '3a' => 'me: water-1 sb+1', '3b' => 'me: gear-1 board_gear+1; opp: board_gear-1',
        '4a' => 'me: water-1 pain_tolerance+1', '4b' => 'me: face-1 water+1',
        '5a' => 'all: water+2', '5b' => 'me: water+1',
        '7a' => 'me: water-1 pain_tolerance+1', '7b' => 'me: crack-1 slab+1',
        '8a' => 'me: gear-1 board_gear+1; opp: board_gear-1', '8b' => 'me: gear-1 sb+1',
        '9a' => 'me: psych-1 sb+1', '9b' => 'me: balance+1; opp: balance+1',
        '10a' => 'all: psych+2', '10b' => 'me: psych+1',
        '11a' => 'me: psych-1 balance+1', '11b' => 'me: water-1 face+1',
        '12a' => 'me: gear-2 balance+1', '12b' => 'me: water-1 face+1',
        '13a' => 'me: gear-1 balance+1', '13b' => 'me: water-1 crack+1',
        '14a' => 'me: gear+1; opp: board_gear-1', '14b' => 'me: gear-1 precision+1',
        '15a' => 'me: water-1 power+1', '15b' => 'others: gear+1',
        '16a' => 'me: psych-1 precision+1', '16b' => 'die',
        '17a' => 'me: gear-1 water+1', '17b' => 'me: psych-1 pain_tolerance+1',
        '18a' => 'me: water-1 power+1', '18b' => 'me: slab-1 water+1',
        '19a' => 'me: water-1 power+1', '19b' => 'me: sb+1; opp: sb+1',
        '20a' => 'me: psych-1 power+1', '20b' => 'me: slab-1 water+1',
        '21a' => 'me: gear-1 balance+1', '21b' => 'me: psych-1 precision+1',
        '22a' => 'me: slab-1 psych+1', '22b' => 'die',
        '23a' => 'me: water-1 sb+1', '23b' => 'me: gear-1 slab+1; opp: board_slab-1',
        '24a' => 'me: water-1 face+1', '24b' => 'me: pain_tolerance+1; others: gear+1',
        '25a' => 'me: gear-2 sb+1; opp: gear+2', '25b' => 'me: psych-1 slab+1; opp: board_slab-1',
        '26a' => 'me: psych-1 sb+1', '26b' => 'me: gear-1 slab+1; opp: board_slab-1',
        '27a' => 'me: face-1 precision+1', '27b' => 'me: psych-1 face+1',
        '28a' => 'me: slab-1 pain_tolerance+1', '28b' => 'me: gear-1 board_gear+1',
        '29a' => 'me: psych-1 balance+1', '29b' => 'all: face+1',
        '30a' => 'me: gear-1 board_gear+1', '30b' => 'me: psych-1 crack+1',
        '31a' => 'me: slab-1 gear+1', '31b' => 'me: gear-1 face+1; opp: gear+1',
        '32a' => 'me: crack-1 sb+1', '32b' => 'me: psych-1 crack+1',
        '33a' => 'all: water+2', '33b' => 'me: water+1',
        '34a' => 'me: psych-1 crack+1', '34b' => 'me: gear-1 psych+1',
        '35a' => 'me: psych-1 slab+1', '35b' => 'die',
        '37a' => 'me: psych-1 gear+1', '37b' => 'others: face+1',
        '38a' => 'me: psych-1 crack+1', '38b' => 'me: gear-1 water+1',
        '39a' => 'me: water-1 sb+1', '39b' => 'me: psych-1 pain_tolerance+1',
        '40a' => 'me: gear-1 board_gear+1', '40b' => 'me: psych-1 crack+1',
        '42a' => 'all: water+1 psych+1', '42b' => 'me: water+1',
        '43a' => 'me: psych-1 sb+1', '43b' => 'die',
        '44a' => 'all: psych+1', '44b' => 'me: water-1 face+1',
        '45a' => 'me: psych-1 crack+1', '45b' => 'me: gear-2 sb+1; opp: gear+2',
        '46a' => 'me: water-1 crack+1', '46b' => 'me: crack-1 gear+1',
        '47a' => 'me: water-1 face+1', '47b' => 'others: face+1',
        '48a' => 'me: water-1 crack+1', '48b' => 'me: crack-1 face+1',
        '49a' => 'me: psych-1 gear+1; opp: psych-1 gear+1', '49b' => 'me: gear-1 psych+1',
        '51a' => 'me: gear-1 psych+1', '51b' => 'die',
        '52a' => 'all: psych+2', '52b' => 'me: psych+1',
        '53a' => 'me: water-1 crack+1', '53b' => 'me: gear-2 face+1; opp: gear+2',
        '55a' => 'sunny: water-1', '55b' => 'sunny: psych+1',
        '56a' => 'me: water-1 gear+1', '56b' => 'me: gear-1 psych+1',
        '57a' => 'me: slab-1 gear+1', '57b' => 'me: gear-1 spread+1',
        '58a' => 'me: gear-1 water+1', '58b' => 'die',
        '59a' => 'me: gear-1 psych+1', '59b' => 'me: water-1 crack+1',
        '60a' => 'others: face+1', '60b' => 'me: psych-1 sb+1',
        '61a' => 'me: water-1 slab+1', '61b' => 'me: psych-1 water+1',
        '62a' => 'me: gear-1 psych+1', '62b' => 'die',
        '64a' => 'me: face-1 water+1', '64b' => 'die',
        '65a' => 'me: gear-1 water+1; opp: gear+1', '65b' => 'me: psych-1 crack+1',
        '66a' => 'all: face+1', '66b' => 'me: face-1 psych+1',
        '67a' => 'others: psych-1', '67b' => 'all: psych+2',
        '68a' => 'me: gear-2 face+2; opp: gear+2', '68b' => 'sunny: psych+1',
        '69a' => 'opp: sb+1', '69b' => 'me: psych-1 face+1',
        '70a' => 'me: psych-1 slab+1', '70b' => 'me: slab-1 psych+1',
    ];
    // cards 2, 6, 36, 41, 50, 54 and 63 have one effect: a token on a Pitch, of this type
    const PITCH_CARDS = [2 => 'gear', 6 => 'crack', 36 => 'crack', 41 => 'crack', 50 => 'crack', 54 => 'gear', 63 => 'crack'];
    // "Checkmark: Gain 3 Cards from The Portaledge. Cards or Card and Psych: Give those Assets to another player"
    const DIE_FACES = [1 => 'me: face+3', 2 => 'me: gear-2; opp: gear+2', 3 => 'me: gear-1 psych-1; opp: gear+1 psych+1'];
    // Mismatches found in P5.6 gate 2 and not fixed: the option => [the only differences allowed, as "what | difference", what is wrong]
    const REROLL = ['/^face 3, then 2 with 1 Card.*Undefined variable \$available_assets/', 'Lucky Chalkbag, two Cards due and fewer held: $available_assets is never set (a warning; the result is right)'];
    const KNOWN = [
        '3b' => ['/^played at the choice \| me (board_gear \+0, not \+1|gear \+1, not \+0)$/', 'with the Jesus Piece the Gear Card goes to the hand, not to the Asset Board'],
        '8a' => ['/^played at the choice \| me (board_gear \+0, not \+1|gear \+1, not \+0)$/', 'with the Jesus Piece the Gear Card goes to the hand, not to the Asset Board'],
        '12a' => ['/^played at the choice.*Undefined array key "choice_args"/', 'with the Jesus Piece: choice_args is never saved (a warning; the result is right)'],
        '16b' => REROLL, '22b' => REROLL, '35b' => REROLL, '43b' => REROLL, '51b' => REROLL, '58b' => REROLL, '62b' => REROLL, '64b' => REROLL,
    ];

    const PEOPLE = [A => 'me', B => 'opp', C => 'other'];
    const TECHNIQUES = ['precision', 'balance', 'pain_tolerance', 'power'];

    // ---------- the game before the card ----------
    // A climbed Pitch 5 on hex 1 (sunny or shady, as $a_sunny), B stands on a sunny Pitch, C on a shady one
    function table(int $char = 1): array {
        static $made = []; if (isset($made[$char])) return $made[$char];
        $g = newGame([$char, 5, 8]); $start = snapshot($g); $snap = [];
        foreach ([false, true] as $a_sunny) {
            restore($g, $start);
            $of = fn(int $shade) => array_values(array_filter(array_map(fn($r) => (int)$r['pitch_id'], $g->db['board']), fn($p) => $g->pitches[$p]['shade'] === $shade && $g->pitches[$p]['value'] === 1));
            [$sunny, $shady] = [$of(0), $of(1)]; $want = [1 => $a_sunny ? $sunny[0] : $shady[0], 2 => $sunny[1], 3 => $shady[1]];
            foreach ($want as $hex => $pitch) foreach ($g->db['board'] as $h => $r) if ((int)$r['pitch_id'] === $pitch) { $g->db['board'][$h]['pitch_id'] = $g->db['board'][$hex]['pitch_id']; $g->db['board'][$hex]['pitch_id'] = (string)$pitch; break; }
            set($g, 'pitch_identifier', array_map(fn($r) => $r['pitch_id'], $g->db['board']));
            $g->debug_setRoute((int)B, '2'); $g->debug_setRoute((int)C, '3'); gather($g);
            $snap[$a_sunny] = snapshot($g);
        }
        return $made[$char] = [$g, $snap];
    }
    function stack($g, array $types): void { // on top of the Climbing Cards, the first one uppermost
        $top = 1000 + count($types); foreach ($types as $type) { $c = current($g->cards_and_tokens->getCardsOfType('climbing', $type)); $g->cards_and_tokens->cards[$c['id']]['location'] = 'climbing_deck'; $g->cards_and_tokens->cards[$c['id']]['location_arg'] = (string)$top--; }
    }
    // $o: water, psych (the climber's), others (the other players' Water and Psych), sb (the climber's Summit Beta tokens), hand (Cards per type), sunny
    function begin(int $card, array $o = []): object {
        $char = $o['character'] ?? 1; [$g, $snaps] = table($char); \Bga\GameFramework\Table::$current = $g; restore($g, $snaps[$o['sunny'] ?? false]); $g->gamestate->drive = true; $g->gamestate->name = 'climbOrRest'; $g->activePlayer = A;
        $empty = [vars($g)['board_assets'], vars($g)['resource_tracker']]; stack($g, $char === 10 ? [$card, $card === 1 ? 4 : 1] : [$card]);
        // the climb
        hold($g, [5, 5, 5, 5], [0, 0, 0, 0], 6, 6); $need = $g->climbCost->cost(A, '1')['requirements'];
        $error = climb($g, ['requirements' => array_values($need), 'hex' => 1, 'pitch' => (int)$g->db['board'][1]['pitch_id'], 'cards' => [$need['gear'], $need['face'], $need['crack'], $need['slab'] + $need['any_skill']], 'water' => $need['water'], 'psych' => $need['psych']]);
        if ($error) throw new LogicException("the climb: $error");
        if ($char === 10) { $cards = array_column(vars($g)['crimper_cards'], 'id', 'type_arg'); $chosen = $cards[$card]; unset($cards[$card]); doing($g, 'crimperClimbingCards', 'actConfirmCrimperClimbingCard', [$chosen, current($cards)]); }
        // then everybody's Assets: the same Cards for all, two of each type in the hand and two on the Asset Board
        set($g, 'board_assets', $empty[0]); change($g, 'resource_tracker', function (&$v) use ($empty) { foreach ($v as $p => $x) { $v[$p] = $empty[1][$p]; } });
        foreach ($g->cards_and_tokens->cards as $id => $c) if ($c['type'] === 'asset' && preg_match('/_played_|^\d+$|^discard$/', $c['location'])) $g->cards_and_tokens->cards[$id]['location'] = 'asset_deck';
        foreach ([A, B, C] as $p) { $me = $p === A; hold($g, $me ? $o['hand'] ?? [2, 2, 2, 2] : [2, 2, 2, 2], [0, 0, 0, 0], $me ? $o['water'] ?? 3 : $o['others'] ?? 3, $me ? $o['psych'] ?? 3 : $o['others'] ?? 3, $me ? $o['sb'] ?? [] : [], $p); layOnBoard($g, $me ? $o['laid'] ?? [2, 2, 2, 2] : [2, 2, 2, 2], 0, $p); }
        // seven of each type to draw in The Portaledge, and a Spread
        $n = array_fill_keys(TYPES, 0); foreach ($g->cards_and_tokens->cards as $id => $c) if ($c['type'] === 'asset' && $c['location'] === 'asset_deck' && $n[$t = $g->getAssetType($c['type_arg'])]++ < 7) $g->cards_and_tokens->cards[$id]['location'] = 'porta' . ucfirst($t);
        $slot = 1; foreach ($g->cards_and_tokens->cards as $id => $c) if ($c['type'] === 'asset' && $c['location'] === 'asset_deck' && $slot < 5) { $g->cards_and_tokens->cards[$id]['location'] = 'the_spread'; $g->cards_and_tokens->cards[$id]['location_arg'] = (string)$slot++; }
        $g->sent = []; $g->path = []; $g->writes = []; return $g;
    }
    // an action as the page sends it
    function doing($g, string $state, string $action, array $args = []): void {
        if ($g->gamestate->name !== $state) throw new LogicException("$action: the state is {$g->gamestate->name}, not $state");
        $g->path[] = "$state:$action" . j($args); $g->writes = []; $g->gamestate->class()->$action(...$args); foreach ($g->writes as $w) if (str_starts_with($w[0], 'notify')) $g->sent[] = $w;
    }
    // the Cards the page's state asks for: from the hand, or from the Asset Board when $board
    function pay($g, ?string $type, int $n, bool $board): array {
        $type = $type === 'any_skill' ? 'slab' : (in_array($type, TYPES) ? $type : 'gear'); $where = $board ? A . "_played_$type" : A;
        $ids = array_values(array_filter(array_map('intval', array_keys($g->cards_and_tokens->cards)), fn($id) => ($c = $g->cards_and_tokens->cards[$id])['type'] === 'asset' && $c['location'] === $where && $g->getAssetType($c['type_arg']) === $type));
        if (count($ids) < $n) { $ids = array_map('intval', array_keys($g->getHandAssets(A))); } // a short hand: whatever is there
        return array_slice($ids, 0, $n);
    }
    // plays the card to the next player's turn. $o: jesus ('choice', 'opponent'), board, face, then (Lucky Chalkbag's face), before (called at each state)
    function play($g, string $option, array $o = []): void {
        for ($i = 0; $i < 14; $i++) {
            $state = $g->gamestate->name; $info = vars($g)['climbing_card_info'] ?? [];
            if (isset($o['before'])) $o['before']($g, $state);
            if ($g->gamestate->name !== $state) continue;
            switch ($state) {
                case 'climbOrRest': return;
                case 'climbingCard':
                    if (isset($o['face'])) set($g, 'forced_die_face', $o['face']);
                    $jesus = ($o['jesus'] ?? '') === 'choice' ? ((int)$info['type_arg'] === 49 && $option === 'a' ? 'jesus_party' : 'true') : null; $g->jesus = $jesus;
                    doing($g, $state, 'actConfirmClimbingCardChoice', [$option, (int)$info['id'], (int)$info['type_arg'], $jesus]); break;
                case 'riskSummitBeta': set($g, 'forced_die_face', $o['then']); doing($g, $state, 'actConfirmLuckyChalkbag'); break;
                case 'selectOpponent':
                    $party = (int)$info['type_arg'] === 49 && (($o['jesus'] ?? '') === 'opponent' || ($o['jesus'] ?? '') === 'choice');
                    doing($g, $state, 'actConfirmSelectedOpponent', [($o['jesus'] ?? '') === 'opponent' && !$party ? 'jesus_piece' : B, $party]); break;
                case 'discardAssets': $args = $g->argDiscardAssets(); $ids = pay($g, $args['discard_type'], $args['discard_num'], $o['board'] ?? false); $board = $o['board'] ?? false; doing($g, $state, 'actConfirmAssetsForDiscard', [$board ? null : $ids, $board ? $ids : null, '', null]); break;
                case 'selectPortaledge': $n = $info['portaledge_num']; $crack = isset($info['portaledge_types']); doing($g, $state, 'actConfirmPortaledge', [[0, $crack ? 0 : $n, $crack ? $n : 0, 0]]); break;
                case 'stealFromAssetBoard': $type = $info['types'] === 'any' && !isset($info['to_board']) && ($g->climbing_cards[$info['type_arg']]["{$option}_args"]['steal_types'] ?? '') !== 'gear' ? 'slab' : 'gear'; $board = array_values(array_filter($g->cards_and_tokens->cards, fn($c) => $c['location'] === B . "_played_$type")); doing($g, $state, 'actConfirmStealFromAssetBoard', [B, false, $board[0]['id'], '']); break;
                case 'addAssetToAssetBoard': doing($g, $state, 'actConfirmAssetToAssetBoard', [(string)cardIds($g, [1, 0, 0, 0])[0]]); break;
                case 'chooseTechniqueToken': doing($g, $state, 'actConfirmChooseTechniqueToken', ['balance']); break;
                case 'chooseSummitBetaToken': $ids = array_map(fn($t) => (int)(is_array($t) ? $t['id'] : $t), array_values($info['summit_beta_tokens'])); doing($g, $state, 'actConfirmChooseSummitBetaToken', [$ids[0], $ids[1], (int)B]); break;
                case 'addTokenToPitch': $pitch = (string)$g->db['board'][4]['pitch_id']; doing($g, $state, 'actConfirmAddTokenToPitch', [PITCH_CARDS[(int)$info['type_arg']], $pitch, 'pitch_4_border']); break;
                case 'drawAssets': $c = array_values($g->cardsModel->spread())[0]; $g->spread_type = $g->getAssetType($c['card_type_arg']); doing($g, $state, 'actConfirmAssets', [(int)$g->activePlayer, 0, [(int)$c['card_id']], [(int)$c['card_location_arg']]]); break;
                default: throw new LogicException("no move for $state");
            }
        }
        throw new LogicException('no end after 14 moves');
    }

    // ---------- what is there ----------
    // per player: Water, Psych, the Cards in the hand and on the Asset Board, the Technique tokens and the Summit Beta tokens
    function held($g): array {
        $out = []; $v = vars($g); $cards = $g->cards_and_tokens->cards;
        foreach ([A, B, C] as $p) {
            $x = ['water' => $v['resource_tracker'][$p]['water'], 'psych' => $v['resource_tracker'][$p]['psych']]; foreach (TYPES as $t) $x[$t] = $x["board_$t"] = 0;
            foreach ($cards as $c) if ($c['type'] === 'asset') { if ($c['location'] === (string)$p) $x[$g->getAssetType($c['type_arg'])]++; elseif (preg_match("/^{$p}_played_(\w+)$/", $c['location'], $m)) $x["board_$m[1]"]++; }
            foreach (TECHNIQUES as $t) $x[$t] = $v['resource_tracker'][$p]['symbol_tokens'][$t];
            $x['sb'] = count(array_filter($cards, fn($c) => $c['type'] === 'summit_beta' && $c['location'] === (string)$p)); $out[PEOPLE[$p]] = $x;
        }
        return $out;
    }
    // resource_tracker against the Cards: for each player what the tracker says more than the Cards and tokens held
    function trackers($g): array {
        $out = []; $v = vars($g); $cards = $g->cards_and_tokens->cards;
        foreach ([A, B, C] as $p) {
            $r = $v['resource_tracker'][$p]; $bad = []; $hand = $r['symbol_tokens']; foreach (TYPES as $t) $hand[$t] ??= 0; $board = array_fill_keys([...TYPES, ...TECHNIQUES, 'wild'], 0); $hand['wild'] ??= 0; $listed = array_fill_keys(TYPES, 0);
            foreach ($cards as $c) if ($c['type'] === 'asset') {
                $t = $g->getAssetType($c['type_arg']); $q = $g->getTechniqueType($c['type_arg'], $p);
                if ($c['location'] === (string)$p) { $hand[$t]++; if ($q) $hand[$q]++; }
                if ($c['location'] === "{$p}_played_$t") { $board[$t]++; $face_up = false; foreach ($v['board_assets'][$p][$t] as $k => $s) if (is_int($k) && is_array($s) && isset($s[$c['id']])) $face_up = !$v['board_assets'][$p][$t]['flipped'][$k]; if ($q && $face_up) $board[$q]++; }
            }
            foreach (TYPES as $t) { if ($r['skills'][$t] !== $hand[$t]) $bad[$t] = $r['skills'][$t] - $hand[$t]; if ($r['asset_board']['skills'][$t] !== $board[$t]) $bad["board_$t"] = $r['asset_board']['skills'][$t] - $board[$t];
                $n = 0; foreach ($v['board_assets'][$p][$t] as $k => $s) if ((is_int($k) || $k === 'tucked') && is_array($s)) $n += count($s); if ($n !== $board[$t] || $v['board_assets'][$p][$t]['count'] !== $n) $bad["board_assets $t"] = [$n, $v['board_assets'][$p][$t]['count'], $board[$t]]; }
            foreach (TECHNIQUES as $q) { $bad["techniques $q"] = $r['techniques'][$q] - $hand[$q]; $bad["board techniques $q"] = $r['asset_board']['techniques'][$q] - $board[$q]; } // hold() leaves these behind: only their change counts
            foreach (['water', 'psych'] as $k) if ($v['water_psych_tracker'][$p][$k] !== $r[$k]) $bad["water_psych_tracker $k"] = $v['water_psych_tracker'][$p][$k] - $r[$k];
            $out[PEOPLE[$p]] = $bad;
        }
        return $out;
    }
    // the text's changes, as [player => [thing => n]]; $o: jesus (the climber pays nothing), board (the Cards come from the Asset Board), sunny
    function says($g, string $text, array $o): array {
        $want = ['me' => [], 'opp' => [], 'other' => []]; $paid = [];
        foreach (explode('; ', $text) as $part) {
            [$who, $what] = explode(': ', $part); $players = ['me' => ['me'], 'opp' => ['opp'], 'others' => ['opp', 'other'], 'all' => ['me', 'opp', 'other'], 'sunny' => ($o['sunny'] ?? false) ? ['me', 'opp'] : ['opp']][$who];
            foreach (explode(' ', $what) as $w) { preg_match('/^(\w+)([+-]\d)$/', $w, $m); [, $thing, $n] = $m; $n = (int)$n; if ($thing === 'spread') $thing = $g->spread_type;
                foreach ($players as $p) {
                    if ($p === 'me' && $n < 0 && isset($o['jesus'])) { $paid[$thing] = $n; continue; }
                    if ($p === 'opp' && $n > 0 && isset($paid[$thing])) continue; // nothing was given
                    $k = $p === 'me' && $n < 0 && in_array($thing, TYPES) && ($o['board'] ?? false) ? "board_$thing" : $thing; $want[$p][$k] = ($want[$p][$k] ?? 0) + $n;
                }
            }
        }
        if (isset($o['jesus'])) $want['me']['sb'] = ($want['me']['sb'] ?? 0) - 1;
        if (isset($o['then'])) $want['me']['sb'] = ($want['me']['sb'] ?? 0) - 1;
        return $want;
    }
    // one card played and compared; returns the differences
    function compare(string $name, string $text, array $o = []): array {
        preg_match('/^(\d+)([ab])$/', $name, $m); $g = begin((int)$m[1], $o); $before = held($g); $t0 = trackers($g); $bad = [];
        try { play($g, $m[2], $o); } catch (Throwable $e) { return ['stopped after ' . implode(', ', $g->path) . ': ' . get_class($e) . ' ' . $e->getMessage()]; }
        $after = held($g); $t1 = trackers($g); $want = says($g, $text, $o);
        foreach ($before as $p => $things) foreach ($things as $k => $n) {
            $to = $n + ($want[$p][$k] ?? 0); if (in_array($k, ['water', 'psych'])) $to = max(0, min($p === 'other' ? 7 : 6, $to)); // Phil's Character Mat goes to 7
            if ($after[$p][$k] !== $to) $bad[] = "$p $k " . sprintf('%+d', $after[$p][$k] - $n) . ', not ' . sprintf('%+d', $to - $n);
        }
        foreach ($t1 as $p => $x) foreach ($x as $k => $d) if ($d !== ($t0[$p][$k] ?? 0)) $bad[] = "$p tracker: $k off by " . j($d) . ' (before ' . j($t0[$p][$k] ?? 0) . ')';
        // the last Water and Psych each notification gave a player, against the server's at the end
        $last = []; foreach ($g->sent as $w) { $a = $w[0] === 'notify.all' ? $w[1][2] : $w[1][3]; foreach (['player' => 'player_id', 'opponent' => 'opponent_id'] as $k => $id) if (isset($a["{$k}_water_psych"], $a[$id])) $last[PEOPLE[$a[$id]] ?? $a[$id]] = [(array)$a["{$k}_water_psych"], $w[1][$w[0] === 'notify.all' ? 0 : 1]]; }
        foreach ($last as $p => [$x, $type]) foreach (['water', 'psych'] as $k) if ((int)$x[$k] !== $after[$p][$k]) $bad[] = "$type said $p has $x[$k] $k, the server {$after[$p][$k]}";
        $assets = count(array_filter($g->cards_and_tokens->cards, fn($c) => $c['type'] === 'climbing' && $c['location'] === 'climbing_discard')); if (!$assets) $bad[] = 'the Climbing Card is not on the discard pile';
        return $bad;
    }
    // every card of $names under $o, compared; KNOWN mismatches are reported apart
    $known = [];
    function cards(string $case, string $what, array $names, array $o = [], ?callable $text = null): void {
        global $known, $cc; $bad = [];
        foreach ($names as $name) { $found = compare($name, $text ? $text($name) : CARDS[$name], $o);
            if (isset($cc['verbose'])) echo "  $name $what: ", $found ? implode('; ', $found) : 'as printed', "\n";
            if (isset(KNOWN[$name]) && $found && array_filter($found, fn($f) => preg_match(KNOWN[$name][0], "$what | $f")) === $found) { $known[$name][] = "$what: " . implode('; ', $found); continue; }
            if ($found) $bad[] = "$name: " . implode('; ', $found); }
        check($case, !$bad, "$what: " . count($names) . ' options, ' . count($bad) . ' not as the card says' . ($bad ? "\n         " . implode("\n         ", $bad) : ''));
    }

    // ---------- the cases ----------
    $die = array_keys(array_filter(CARDS, fn($t) => $t === 'die')); $plain = array_diff(array_keys(CARDS), $die);
    run('N1 every option without a die', function ($c) use ($plain) {
        $g = table()[0]; $printed = []; foreach ($g->climbing_cards as $k => $card) foreach (['a', 'b'] as $x) if (trim($card["effect_$x"] ?? '') !== '') $printed[] = "$k$x";
        $mine = [...array_keys(CARDS), ...array_map(fn($k) => "{$k}a", array_keys(PITCH_CARDS))]; check($c, !array_diff($printed, $mine) && !array_diff($mine, $printed), count($printed) . ' options printed on ' . count($g->climbing_cards) . ' cards, all covered');
        cards($c, '3 Water and 3 Psych each', $plain);
        cards($c, 'the climber on a sunny Pitch', ['55a', '55b', '68b'], ['sunny' => true]);
    });
    run('N2 the ends of the Character Mats', function ($c) use ($plain) {
        cards($c, 'the climber with 1 and 1, the others with 0', $plain, ['water' => 1, 'psych' => 1, 'others' => 0]);
        cards($c, 'everybody with 6', $plain, ['water' => 6, 'psych' => 6, 'others' => 6]);
        cards($c, 'the climber with 0, where it pays none', array_filter($plain, fn($n) => !preg_match('/me: [^;]*(water|psych)-/', CARDS[$n])), ['water' => 0, 'psych' => 0]);
    });
    run('N3 Cards from the Asset Board', function ($c) use ($plain) {
        $names = array_filter($plain, fn($n) => preg_match('/me: (\w+-\d \w+[+-]\d )*(gear|face|crack|slab)-/', CARDS[$n]) && !in_array($n, ['8a', '28b', '30a', '40a'])); // those four say "from your hand"
        cards($c, 'paid from the Asset Board', $names, ['board' => true]);
    });
    run('N4 the Risk Die', function ($c) use ($die) {
        foreach (DIE_FACES as $face => $text) { cards($c, "face $face", $die, ['face' => $face], fn() => $text); if ($face > 1) cards($c, "face $face, from the Asset Board", $die, ['face' => $face, 'board' => true], fn() => $text); }
        cards($c, 'face 3, the last Psych, to a player with 0', $die, ['face' => 3, 'psych' => 1, 'others' => 0], fn() => DIE_FACES[3]);
        cards($c, 'face 3, to a player with 6', $die, ['face' => 3, 'others' => 6], fn() => DIE_FACES[3]);
        $none = fn(array $o) => function () { return 'me: water+0'; };
        cards($c, 'face 3 with 0 Psych gives nothing', $die, ['face' => 3, 'psych' => 0], $none([])); cards($c, 'face 2 with 1 Card gives nothing', $die, ['face' => 2, 'hand' => [1, 0, 0, 0], 'laid' => [0, 0, 0, 0]], $none([]));
    });
    run('N5 Lucky Chalkbag rolls it again', function ($c) use ($die) {
        foreach ([2, 3] as $face) foreach (DIE_FACES as $then => $text) cards($c, "face $face, then $then", $die, ['face' => $face, 'then' => $then, 'sb' => [11]], fn() => $text);
        cards($c, 'face 3, then 2 with 1 Card gives nothing', $die, ['face' => 3, 'then' => 2, 'sb' => [11], 'hand' => [1, 0, 0, 0], 'laid' => [0, 0, 0, 0]], fn() => 'me: water+0');
    });
    run('N6 the Jesus Piece', function ($c) use ($plain, $die) {
        // at the choice, where the page offers it (Utils.enableSummitBetaTokens): an option that costs something
        $costs = array_filter($plain, fn($n) => preg_match('/me: [^;]*-\d/', CARDS[$n]) && !in_array($n, ['28b', '30a', '40a']));
        cards($c, 'played at the choice', $costs, ['jesus' => 'choice', 'sb' => [10]]);
        cards($c, '55 a on a sunny Pitch', ['55a'], ['jesus' => 'choice', 'sb' => [10], 'sunny' => true]);
        $g = null; cards($c, 'played at the opponent', array_filter($costs, fn($n) => str_contains(CARDS[$n], 'opp: ') && !str_contains(CARDS[$n], 'opp: board_')), ['jesus' => 'opponent', 'sb' => [10]]);
        foreach ([2, 3] as $face) cards($c, "face $face, played at the opponent", $die, ['face' => $face, 'jesus' => 'opponent', 'sb' => [10]], fn() => DIE_FACES[$face]);
        cards($c, '49 a at the choice, with 0 Psych', ['49a'], ['jesus' => 'choice', 'sb' => [10], 'psych' => 0]);
        // every log of card 49 names both players
        foreach (['none' => [], 'choice' => ['jesus' => 'choice', 'sb' => [10]], 'opponent' => ['jesus' => 'opponent', 'sb' => [10]]] as $when => $o) {
            $g = begin(49, $o); try { play($g, 'a', $o); } catch (Throwable $e) { check($c, false, "49 a, the Jesus Piece $when: " . $e->getMessage()); continue; }
            $logs = []; foreach ($g->sent as $w) if (($w[1][0] ?? '') === 'shareEffect') { $logs['everybody'] = $w[1][2]['party_log_private']; foreach ($w[1][2]['_private'] as $p => $m) $logs[PEOPLE[$p]] = $m->args[$p == A ? 'party_log_me' : 'party_log_opponent']; }
            check($c, count($logs) === 3 && !array_filter($logs, fn($l) => [$l['args']['player_name'], $l['args']['player_name1']] !== ['nameA', 'nameB']), "49 a, the Jesus Piece $when: the names in the three logs " . j(array_map(fn($l) => [$l['args']['player_name'], $l['args']['player_name1']], $logs)));
        }
    });
    run('N7 the tokens on a Pitch', function ($c) {
        foreach (PITCH_CARDS as $card => $type) { $g = begin($card); $before = held($g); $t0 = trackers($g); $g->path = []; play($g, 'a'); $pitch = $g->db['board'][4]['pitch_id'];
            check($c, vars($g)['pitch_asset_tokens'] === [(int)$pitch => [$type]] && held($g) === $before && trackers($g) === $t0, "card $card: one $type token, and nobody's Assets change: " . j(vars($g)['pitch_asset_tokens'])); }
    });
    run('N8 other ways through the same places', function ($c) use ($die) {
        // the Cool-headed Crimper draws two cards and resolves one
        cards($c, 'the Crimper', ['49a', '67a'], ['character' => 10]); cards($c, 'the Crimper, face 3', $die, ['character' => 10, 'face' => 3], fn() => DIE_FACES[3]);
        // Bomber Anchor, played while the card waits for the player: two Gear Cards for two Face Cards, and no Psych
        $anchor = fn(string $at) => function ($g, string $state) use ($at) { if ($state !== $at || isset($g->anchored)) return; $g->anchored = true; $g->path[] = 'Bomber Anchor'; $g->writes = []; $g->gamestate->class()->actConfirmBomberAnchor(cardIds($g, [2, 0, 0, 0]), [0, 2, 0, 0]); };
        foreach ([['49a', [], 'climbingCard'], ['49a', [], 'selectOpponent'], ['67a', [], 'climbingCard'], ['16b', ['face' => 3], 'selectOpponent'], ['16b', ['face' => 3], 'discardAssets'], ['64b', ['face' => 3], 'discardAssets']] as [$name, $o, $at]) {
            $text = ($o ? DIE_FACES[3] : CARDS[$name]) . '; me: gear-2 face+2 sb-1'; $found = compare($name, $text, $o + ['hand' => [4, 2, 2, 2], 'sb' => [9], 'before' => $anchor($at)]); check($c, !$found, "$name, Bomber Anchor at $at: " . ($found ? implode('; ', $found) : 'as printed')); unset(table()[0]->anchored);
        }
        // a player who quits: the state passes, and the card has taken what it had taken
        foreach ([['49a', [], 'climbingCard'], ['49a', [], 'selectOpponent'], ['16b', ['face' => 3], 'selectOpponent'], ['16b', ['face' => 3], 'discardAssets'], ['67a', [], 'climbingCard']] as [$name, $o, $at]) {
            $g = begin((int)$name, $o); $before = held($g); $t0 = trackers($g); $error = null;
            try { play($g, substr($name, -1), $o + ['before' => function ($g, string $state) use ($at) { if ($state === $at) { $g->writes = []; $g->gamestate->nextState($g->gamestate->class()->zombie((int)$g->activePlayer)); } }]); } catch (Throwable $e) { $error = $e->getMessage(); }
            $after = held($g); $psych = array_map(fn($x) => $x['psych'], $after); check($c, !$error && $psych === ['me' => 3, 'opp' => 3, 'other' => 3] && $g->activePlayer !== A, "$name, the climber quits at $at: Psych " . j($psych) . ($error ? ", $error" : ''));
        }
    });

    // the Climbing Cards on the discard pile, the top one last, and those still in play
    $pile = fn($g) => array_map(fn($id) => $g->cards_and_tokens->cards[$id]['type_arg'], $g->cards_and_tokens->order('climbing_discard'));
    $in_play = fn($g) => count(array_filter($g->cards_and_tokens->cards, fn($c) => $c['location'] === 'in_play'));
    $quit = function ($g) { $g->writes = []; $g->gamestate->nextState($g->gamestate->class()->zombie((int)$g->activePlayer)); };
    // the Crimper with two cards drawn, the first one $first
    $two = function (int $first, int $second) { $g = begin(1, ['character' => 10]); foreach ($g->cards_and_tokens->cards as $id => $x) if ($x['location'] === 'in_play') $g->cards_and_tokens->cards[$id]['location'] = 'climbing_deck'; stack($g, [$first, $second]); $g->gamestate->name = 'climbOrRest'; $g->climbingCardRules->draw(A, '10'); return $g; };
    run('N9 a climber who quits with Climbing Cards in play', function ($c) use ($pile, $in_play, $quit, $two) {
        // R-40: the Crimper while choosing. Both cards are discarded, the second one drawn on top, neither is resolved, and the turn passes
        foreach ([[13, 29], [29, 13], [2, 41]] as [$first, $second]) {
            $g = $two($first, $second); $under = count($pile($g)); $before = held($g); $state = $g->gamestate->name; $quit($g);
            check($c, $state === 'crimperClimbingCards' && array_slice($pile($g), $under) === [(string)$first, (string)$second] && $in_play($g) === 0, "cards $first and $second: on the pile " . j(array_slice($pile($g), $under)) . ", {$in_play($g)} in play");
            check($c, vars($g)['crimper_cards'] === null && held($g) === $before && vars($g)['pitch_asset_tokens'] === [], 'crimper_cards cleared, nothing resolved');
            check($c, $g->gamestate->name === 'climbOrRest' && $g->activePlayer === B && count(sent($g, 'cleanUpClimbOrRest')) === 1, "the turn passes: {$g->gamestate->name}, player " . $g->activePlayer);
        }
        // one card, at the choice of an option and later; and the Crimper after the choice between the two
        foreach ([['30a', 1, 'climbingCard'], ['24a', 1, 'climbingCard'], ['49a', 1, 'selectOpponent'], ['16b', 1, 'selectOpponent'], ['49a', 10, 'climbingCard'], ['49a', 10, 'selectOpponent']] as [$name, $char, $at]) {
            $g = begin((int)$name, ['character' => $char]); $under = count($pile($g)); $done = false;
            play($g, substr($name, -1), ['face' => 3, 'before' => function ($g, string $state) use ($at, &$done, $quit) { if ($state === $at && !$done) { $done = true; $quit($g); } }]);
            check($c, $done && array_slice($pile($g), $under) === [(string)(int)$name] && $in_play($g) === 0 && $g->activePlayer === B, "card $name, character $char, the climber quits at $at: on the pile " . j(array_slice($pile($g), $under)));
        }
        // no card: a turn that ends without one
        $g = begin(1, ['character' => 10]); foreach ($g->cards_and_tokens->cards as $id => $x) if ($x['location'] === 'in_play') $g->cards_and_tokens->cards[$id]['location'] = 'climbing_deck'; $was = $pile($g); $g->gamestate->name = 'climbOrRest'; $quit($g);
        check($c, $pile($g) === $was && $g->activePlayer === B, 'no card in play: the pile stays as it was');
    });
    run("N10 the Crimper's choice is checked", function ($c) use ($pile, $in_play, $two) {
        $g = $two(13, 2); $ids = array_column(vars($g)['crimper_cards'], 'id'); $deck = array_values(array_filter($g->cards_and_tokens->cards, fn($x) => $x['type'] === 'climbing' && $x['location'] === 'climbing_deck'))[0]['id']; $on_pile = $g->cards_and_tokens->order('climbing_discard')[0]; $start = snapshot($g);
        foreach (['the same card twice' => [$ids[0], $ids[0], 'discard_id'], 'a discard from the deck' => [$ids[0], $deck, 'discard_id'], 'a discard already on the pile' => [$ids[1], $on_pile, 'discard_id'], 'a choice from the deck' => [$deck, $ids[1], 'chosen_id'], 'a choice from the pile' => [$on_pile, $ids[0], 'chosen_id'], 'two others' => [$deck, $on_pile, 'chosen_id'], 'an id that no card has' => ['99999', $ids[0], 'chosen_id'], 'an empty discard' => [$ids[0], '', 'discard_id'], 'an id written another way' => ['0' . $ids[0], $ids[1], 'chosen_id']] as $what => [$chosen, $discard, $name]) {
            restore($g, $start); $error = ''; try { $g->gamestate->class()->actConfirmCrimperClimbingCard($chosen, $discard); } catch (\Bga\GameFramework\SystemException $e) { $error = $e->getMessage(); } catch (Throwable $e) { $error = get_class($e) . ' ' . $e->getMessage(); }
            check($c, $error === "Bad value for: $name" && !$g->writes && snapshot($g) == $start, "$what: " . ($error ?: 'accepted') . ', ' . count($g->writes) . ' writes');
        }
        foreach ([[0, 'climbingCard', '13', '2'], [1, 'addTokenToPitch', '2', '13']] as [$i, $state, $chosen, $discard]) {
            restore($g, $start); $under = count($pile($g)); $g->gamestate->class()->actConfirmCrimperClimbingCard($ids[$i], $ids[1 - $i]);
            check($c, $g->gamestate->name === $state && vars($g)['climbing_card_info']['type_arg'] === $chosen && array_slice($pile($g), $under) === [$discard] && $in_play($g) === 1 && vars($g)['crimper_cards'] === null, "card $chosen chosen: {$g->gamestate->name}, card $discard on the pile");
        }
    });

    run('N11 Undo Climbing Card', function ($c) {
        // nothing but the savepoint: setup clears the page, and the states that offer it all do the same
        foreach ([['13a', 'climbingCard'], ['13a', 'discardAssets'], ['2a', 'addTokenToPitch'], ['29b', 'selectPortaledge'], ['49a', 'selectOpponent']] as [$name, $at]) {
            $g = begin((int)$name, ['character' => 10]); $writes = null;
            play($g, substr($name, -1), ['before' => function ($g, string $state) use ($at, &$writes) { if ($state !== $at || $writes !== null) return; $was = $g->writes; $g->writes = []; $g->gamestate->class()->actUndoClimbingCard(); $writes = $g->writes; $g->writes = $was; }]);
            check($c, $writes === [['undoRestorePoint', []]], "card $name, an undo at $at: " . j($writes));
        }
    });

    if (!isset($opts['only'])) foreach (KNOWN as $name => [$what, $why]) { $results['known'] ??= []; check('known', isset($known[$name]), "$name: $why" . (isset($known[$name]) ? '' : ' (it no longer happens: take it out of KNOWN)')); if (isset($cc['known'])) foreach ($known[$name] ?? [] as $k) echo "  known, $name, $k\n"; }
    $n = 0; foreach ($results as $case => $checks) { $bad = array_filter($checks, fn($x) => !$x[0]); $ok = !$bad && $checks; if ($ok) $n++; echo $ok ? 'PASS ' : 'FAIL ', $case, ' (', count($checks), " checks)\n"; foreach ($bad as [, $what]) echo "       $what\n"; }
    echo $n === count($results) ? 'PASS' : 'FAIL', " $n/", count($results), " cases\n"; exit($n === count($results) ? 0 : 1);
}
