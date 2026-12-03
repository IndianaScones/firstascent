<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 25 (P2.3): thin; the work stays in Game.php, whose body keeps its nextState calls
class NextClimb extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 25,
            type: StateType::GAME,
            name: 'nextClimb',
            description: '',
            transitions: [
                'climbOrRest' => 20,
                'followPhase' => 40,
            ],
            updateGameProgression: true,
        );
    }

    public function onEnteringState(): void
    {
        $this->game->stNextClimb();
    }
}
