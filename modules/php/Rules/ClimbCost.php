<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\Rules;

use Bga\Games\FirstAscent\Game;

// What a Pitch costs, and whether a payment is legal (P5.6; MIGRATION_PLAN.md §3.1, Rules\ClimbCost). It writes nothing.
// The seven types of requirement are gear, face, crack, slab, any_skill, water and psych, always in this order.
class ClimbCost
{
    private const ASSETS = ['gear', 'face', 'crack', 'slab', 'any_skill', 'water', 'psych'];
    private const SKILLS = ['face', 'crack', 'slab', 'any_skill'];
    // the first hex above The Ledge (Model\Board's HEADWALL, which is private)
    private const HEADWALL = ['desert' => 22, 'forest' => 28];

    // payment()'s findings: what makes a payment that fits a way to climb illegal all the same. Climbing's entries refuse it, and
    // the page never sends it.
    // a Risk It although the player can climb safely without playing another Summit Beta token (R-19)
    public const SAFE_RISK = 'safe_risk';
    // something other than a Card where a Card is due (R-36): a Permanent Asset token as Bold Brit's Gear or as The Dirtbag's or
    // Bionic Woman's substitute, or Borrowed Rack in place of The Dirtbag's substitute Gear
    public const NO_CARD_WHERE_DUE = 'no_card_where_due';
    // Phil pays for everything although he had an Asset to risk
    public const PHIL_PAID_ALL = 'phil_paid_all';

    public function __construct(private Game $game)
    {
    }

    // The Pitch's requirements with the Asset tokens added to it (a Climbing Card's). The only place that adds them:
    // $this->game->pitches keeps the printed ones.
    public function pitchRequirements(string $pitch_id): array
    {
        $requirements = $this->game->pitches[$pitch_id]['requirements'];
        foreach ($this->game->getGlobalVariable('pitch_asset_tokens', true)[$pitch_id] ?? [] as $type) { $requirements[$type]++; }
        return $requirements;
    }

    // What the player must pay to climb the hex. It says nothing about the player's hand: climbOrRest's args send it to every tab.
    // - requirements: the seven types, after the changes a player can't refuse (Rope Gun, the Free Soloist, Bold Brit)
    // - ignore: the Assets not to pay because others have climbed the Pitch, one per player (RULES.md p. 9)
    // - buff: the Assets not to pay as the Buff Boulderer, by the Pitch's printed value (p. 15)
    public function cost(string $player_id, string $hex): array
    {
        $character = $this->character($player_id);
        $pitch_id = (string)$this->game->boardModel->pitchOrder()[$hex];
        $requirements = $this->pitchRequirements($pitch_id);
        switch ($character) {
            case '1': // Rope Gun
                $requirements['water'] = max(0, $requirements['water'] - 1);
                break;
            case '2': // Free Soloist
                $requirements['any_skill'] += $requirements['gear'];
                $requirements['gear'] = 0;
                break;
            case '7': // Bold Brit
                $requirements['gear'] = min(1, $requirements['gear']);
                break;
        }
        return [
            'requirements' => $requirements,
            'ignore' => $this->earlierClimbers($player_id, $hex),
            'buff' => $character === '12' ? ([4 => 1, 5 => 2][$this->game->pitches[$pitch_id]['value']] ?? 0) : 0,
        ];
    }

    // how many other players have climbed the hex: the same count as the points' (Climbing::scorePoints)
    private function earlierClimbers(string $player_id, string $hex): int
    {
        $routes = $this->game->getGlobalVariable('pitch_tracker', true);
        unset($routes[$player_id]);
        return count(array_filter($routes, fn($route) => in_array($hex, $route)));
    }

    // What the player pays for a climb (or for a Risk It) must fit a legal way to climb the hex: null when it fits none.
    // Otherwise:
    // - water, psych: what is really paid, at most what the player holds, and no Water with Extra Water
    // - missing: the Assets not covered, the fewest over the ways it fits (those with a Card wherever one is due, if there are
    //   any): always 0 for a climb, 0 or 1 for a Risk It
    // - findings: what is illegal about it all the same (the three constants above), [] when it's legal. A payment that also fits
    //   a way with a Card wherever one is due has no NO_CARD_WHERE_DUE.
    // $requirements is what the client sent (its Water and Psych count), $tokens the Permanent Asset tokens per type,
    // $summit_betas the type args of the Summit Beta tokens played. The caller has checked that the player holds them all.
    public function payment(string $player_id, string $hex, array $requirements, array $selected_resources, array $tokens, array $summit_betas, bool $risk): ?array
    {
        $is_phil = $this->character($player_id) === '8';
        if ($is_phil && !$risk) { return null; } // he always rolls the Risk Die
        $held = $this->held($player_id);
        $hand = $this->game->getHandAssets($player_id);
        $paid = [
            'cards' => $this->countTypes(array_map(fn($id) => $hand[$id], $selected_resources)),
            'tokens' => $tokens,
            'water' => in_array('5', $summit_betas, true) ? 0 : min($requirements['water'], $held['water']),
            'psych' => min($requirements['psych'], $held['psych']),
        ];
        $fits = []; // [missing Assets, whether every Card due is a Card] of each way the payment fits
        foreach ($this->needs($player_id, $hex, $summit_betas) as $needs) {
            $possible = [$this->fit($needs, $paid)];
            if (in_array('2', $summit_betas, true) && $needs['gear_card'] > 0) { // Borrowed Rack in place of The Dirtbag's Gear Card
                $by_rack = $this->fit(array_replace($needs, ['gear_card' => 0]), $paid);
                $possible[] = $by_rack ? [$by_rack[0], false] : null;
            }
            foreach ($possible as $fit) {
                if ($fit && $fit[0] <= ($risk ? 1 : 0)) { $fits[] = $fit; }
            }
        }
        if (!$fits) { return null; }
        $with_cards = array_filter($fits, fn($fit) => $fit[1]);

        $findings = [];
        if ($risk && !$is_phil && $this->fewestMissing($player_id, $hex, $summit_betas) === 0) { $findings[] = self::SAFE_RISK; }
        if (!$with_cards) { $findings[] = self::NO_CARD_WHERE_DUE; }
        $fits = $with_cards ?: $fits;
        $pays = array_sum($paid['cards']) + array_sum($tokens) + $paid['water'] + $paid['psych'];
        if ($is_phil && $pays > 0 && !in_array(1, array_column($fits, 0), true)) { $findings[] = self::PHIL_PAID_ALL; }
        return ['water' => $paid['water'], 'psych' => $paid['psych'], 'missing' => min(array_column($fits, 0)), 'findings' => $findings];
    }

    // The fewest Assets the player lacks to climb the hex, over every legal way, with the whole hand, every Permanent Asset
    // token, the Water and the Psych, and only the given Summit Beta tokens. 0: the climb is safe, so there is no Risk It (R-19).
    public function fewestMissing(string $player_id, string $hex, array $summit_betas): int
    {
        $held = $this->held($player_id);
        return min(array_map(fn($needs) => $this->missing($needs, $held), $this->needs($player_id, $hex, $summit_betas)));
    }

    // What the player must cover, for every legal way to climb the hex, once the Summit Beta tokens played cover their part
    private function needs(string $player_id, string $hex, array $summit_betas): array
    {
        $character = $this->character($player_id);
        $gear = $this->pitchRequirements((string)$this->game->boardModel->pitchOrder()[$hex])['gear'];
        $needs = [];
        foreach ($this->legalWays($player_id, $hex, $character) as $way) { array_push($needs, ...$this->afterSummitBetas($way, $character, $gear, $summit_betas)); }
        return $this->distinct($needs);
    }

    // Every legal way to climb the hex, as what is left to cover: the seven types, and two that only a Card covers (R-36):
    // gear_card and skill_card, a substitute's. From cost(): exactly ignore + buff Assets less, any of them, or all of them if
    // there are fewer; then at most one use of the character's ability.
    private function legalWays(string $player_id, string $hex, string $character): array
    {
        $cost = $this->cost($player_id, $hex);
        $ways = [$cost['requirements'] + ['gear_card' => 0, 'skill_card' => 0]];
        for ($i = 1; $i <= $cost['ignore'] + $cost['buff']; $i++) {
            $fewer = [];
            foreach ($ways as $way) { array_push($fewer, ...(array_sum($way) > 0 ? $this->change($way, self::ASSETS) : [$way])); }
            $ways = $this->distinct($fewer);
        }

        $with_ability = [];
        foreach ($ways as $way) {
            switch ($character) {
                case '3': $changed = $this->change($way, ['face', 'crack', 'slab', 'any_skill', 'water', 'psych'], 'gear_card'); break; // The Dirtbag
                case '5': $changed = $this->change($way, ['gear', 'face', 'crack', 'slab', 'any_skill', 'water'], 'psych'); break; // The Overstoker
                case '9': $changed = $this->belowTheLedge($hex) ? $this->change($way, self::SKILLS) : []; break; // Crag Mama
                case '11': $changed = $this->change($way, ['face', 'crack', 'slab'], 'skill_card'); break; // Bionic Woman
                default: $changed = [];
            }
            array_push($with_ability, $way, ...$changed);
        }
        return $this->distinct($with_ability);
    }

    // the ways with one Asset less, for each of the types that the way has, or with one of $to in its place
    private function change(array $way, array $types, ?string $to = null): array
    {
        $changed = [];
        foreach ($types as $type) {
            if ($way[$type] === 0) { continue; }
            $new = $way;
            $new[$type]--;
            if ($to !== null) { $new[$to]++; }
            $changed[] = $new;
        }
        return $changed;
    }

    private function distinct(array $ways): array
    {
        return array_values(array_combine(array_map(fn($way) => implode(',', $way), $ways), $ways));
    }

    // What a way still needs once the Summit Beta tokens cover their part: one result, or one per type that Guidebook can
    // cover, and one where it covers nothing. $gear: the Pitch's Gear. Bold Brit's Gear, when Borrowed Rack doesn't cover it,
    // must be a Card (R-36).
    private function afterSummitBetas(array $way, string $character, int $gear, array $summit_betas): array
    {
        if (in_array('2', $summit_betas, true)) { // Borrowed Rack: the Gear; for the Free Soloist the Skills in its place
            $way['gear'] = 0;
            if ($character === '2') { $way['any_skill'] = max(0, $way['any_skill'] - $gear); }
        }
        if ($character === '7') {
            $way['gear_card'] += $way['gear'];
            $way['gear'] = 0;
        }
        if (in_array('3', $summit_betas, true)) { // Jumar
            foreach ([...self::SKILLS, 'skill_card'] as $type) { $way[$type] = 0; }
        }
        if (in_array('5', $summit_betas, true)) { $way['water'] = 0; } // Extra Water
        return in_array('8', $summit_betas, true) ? [$way, ...$this->change($way, self::SKILLS)] : [$way]; // Guidebook
    }

    // Null when something paid covers nothing. Otherwise [the Assets missing, whether every Card due is paid with a Card].
    private function fit(array $needs, array $paid): ?array
    {
        ['cards' => $cards, 'tokens' => $tokens] = $paid;
        if ($paid['water'] > $needs['water'] || $paid['psych'] > $needs['psych']) { return null; }
        if ($cards['gear'] + $tokens['gear'] > $needs['gear'] + $needs['gear_card']) { return null; }
        // the Skills beyond the specific ones go to any_skill and to the substitute
        $beyond = 0;
        $tokens_beyond = 0;
        foreach (['face', 'crack', 'slab'] as $type) {
            $beyond += max(0, $cards[$type] + $tokens[$type] - $needs[$type]);
            $tokens_beyond += max(0, $tokens[$type] - $needs[$type]);
        }
        if ($beyond > $needs['any_skill'] + $needs['skill_card']) { return null; }
        $cards_where_due = $tokens['gear'] <= $needs['gear'] && $tokens_beyond <= $needs['any_skill'];
        return [array_sum($needs) - array_sum($cards) - array_sum($tokens) - $paid['water'] - $paid['psych'], $cards_where_due];
    }

    // the Assets missing when the player uses everything held where it covers the most
    private function missing(array $needs, array $held): int
    {
        ['cards' => $cards, 'tokens' => $tokens] = $held;
        $missing = max(0, $needs['water'] - $held['water']) + max(0, $needs['psych'] - $held['psych']);
        $gear_cards = max(0, $cards['gear'] - $needs['gear_card']);
        $missing += max(0, $needs['gear_card'] - $cards['gear']) + max(0, $needs['gear'] - $gear_cards - $tokens['gear']);
        // each Skill's tokens before its Cards: what is left for any_skill and the substitute is then Cards first
        $cards_left = 0;
        $tokens_left = 0;
        foreach (['face', 'crack', 'slab'] as $type) {
            $by_cards = max(0, $needs[$type] - $tokens[$type]);
            $missing += max(0, $by_cards - $cards[$type]);
            $cards_left += max(0, $cards[$type] - $by_cards);
            $tokens_left += max(0, $tokens[$type] - $needs[$type]);
        }
        $substitute = min($needs['skill_card'], $cards_left);
        return $missing + $needs['skill_card'] - $substitute + max(0, $needs['any_skill'] - ($cards_left - $substitute) - $tokens_left);
    }

    // the player's Assets: the hand's Cards and the Permanent Asset tokens per type, the Water and the Psych
    private function held(string $player_id): array
    {
        $resources = $this->game->getGlobalVariable('resource_tracker', true)[$player_id];
        return [
            'cards' => $this->countTypes($this->game->getHandAssets($player_id)),
            'tokens' => $resources['permanent_skills'],
            'water' => $resources['water'],
            'psych' => $resources['psych'],
        ];
    }

    private function countTypes(array $type_args): array
    {
        $counts = ['gear' => 0, 'face' => 0, 'crack' => 0, 'slab' => 0];
        foreach ($type_args as $type_arg) { $counts[$this->game->getAssetType($type_arg)]++; }
        return $counts;
    }

    private function belowTheLedge(string $hex): bool
    {
        return (int)$hex < self::HEADWALL[$this->game->getGlobalVariable('board')];
    }

    private function character(string $player_id): string
    {
        return $this->game->getGlobalVariable('player_names_and_colors', true)[$player_id]['character'];
    }
}
