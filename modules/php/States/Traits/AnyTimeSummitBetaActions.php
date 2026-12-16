<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States\Traits;

use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\States\PossibleAction;

// The any-time Summit Beta actions (P2.2), for the State classes whose states allow them (the class holds $game).
// Each delegates to its Game.php method, whose body keeps its nextState calls; actConfirmAssets, also state 10's draw, to the
// Drawing service (P5.3).
trait AnyTimeSummitBetaActions
{
    #[PossibleAction]
    public function actConfirmAssets(
        int $activePlayerId,
        #[IntParam(min: 0)] int $deck_assets = 0,
        #[IntArrayParam] ?array $spread_assets = null,
        #[IntArrayParam] ?array $spread_slots = null,
        bool $simul_climb = false
    ): void {
        $this->game->drawingRules->confirmAssets($activePlayerId, $deck_assets, $spread_assets, $spread_slots, $simul_climb);
    }

    #[PossibleAction]
    public function actConfirmRerack(#[IntArrayParam] ?array $reracked_assets = null): void
    {
        $this->game->actConfirmRerack($reracked_assets);
    }

    #[PossibleAction]
    public function actConfirmEnergyDrink(): void
    {
        $this->game->actConfirmEnergyDrink();
    }

    #[PossibleAction]
    public function actConfirmBomberAnchor(#[IntArrayParam] ?array $discard_ids = null, #[IntArrayParam] ?array $portaledge_to_draw = null): void
    {
        $this->game->actConfirmBomberAnchor($discard_ids, $portaledge_to_draw);
    }

    // Studio only (P5.1 gate 1): re-enters the current state by returning its class, as D5 will. Remove when P5.9 builds D5
    #[PossibleAction]
    public function actDebugReenter(): string
    {
        if ($this->game->getBgaEnvironment() !== 'studio') {
            throw new \Bga\GameFramework\SystemException('Studio only');
        }
        return static::class;
    }
}
