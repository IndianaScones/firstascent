<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 98 (P2.6–P2.7): thin; the work stays in Game.php, whose body keeps its nextState call
class PreGameEnd extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 98,
            type: StateType::GAME,
            name: 'preGameEnd',
            description: '',
            transitions: [
                'gameEnd' => 99,
            ],
        );
    }

    public function onEnteringState(): void
    {
        $this->game->stPreGameEnd();
    }
}
