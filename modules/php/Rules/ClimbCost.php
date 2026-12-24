<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\Rules;

use Bga\Games\FirstAscent\Game;

// What a Pitch costs (P5.6; MIGRATION_PLAN.md §3.1, Rules\ClimbCost). It writes nothing. The seven types of requirement are
// gear, face, crack, slab, any_skill, water and psych, always in this order.
class ClimbCost
{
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

    private function character(string $player_id): string
    {
        return $this->game->getGlobalVariable('player_names_and_colors', true)[$player_id]['character'];
    }
}
