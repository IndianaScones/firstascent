<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 32 (P2.4–P2.5): thin; the work stays in Game.php, whose body keeps its nextState calls
class TechniqueOpponent extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 32,
            type: StateType::GAME,
            name: 'techniqueOpponent',
            description: '',
            transitions: [
                'chooseTechniqueToken' => 31,
                'nextClimb' => 25,
            ],
        );
    }

    public function onEnteringState(): void
    {
        $this->game->stTechniqueOpponent();
    }
}
