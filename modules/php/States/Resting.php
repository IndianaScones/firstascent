<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;

// State 33 (P2.2): thin; the work is in the Portaledge service (P5.4), whose takeFromPortaledge keeps its nextState calls
class Resting extends GameState
{
    use AnyTimeSummitBetaActions;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 33,
            type: StateType::ACTIVE_PLAYER,
            name: 'resting',
            description: clienttranslate('${actplayer} must choose ${rest_num} resources to take'),
            descriptionMyTurn: clienttranslate('${you} must choose ${rest_num} resources to take'),
            transitions: [
                'nextDraw' => 11,
                'zombiePass' => 11,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->portaledgeRules->restingArgs();
    }

    #[PossibleAction]
    public function actConfirmPortaledge(#[IntArrayParam] array $portaledge_to_draw): void
    {
        $this->game->portaledgeRules->confirmPortaledge($portaledge_to_draw);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
