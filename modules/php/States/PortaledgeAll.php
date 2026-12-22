<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 26 (P2.4–P2.5): thin; the work is in the Portaledge service (P5.4), whose portaledgeAll keeps its nextState calls
class PortaledgeAll extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 26,
            type: StateType::GAME,
            name: 'portaledgeAll',
            description: '',
            transitions: [
                'selectPortaledge' => 24,
                'nextClimb' => 25,
            ],
        );
    }

    public function onEnteringState(): void
    {
        $this->game->portaledgeRules->portaledgeAll();
    }
}
