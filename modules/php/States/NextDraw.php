<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 11 (P2.2): thin; the work is in the Drawing service (P5.3), whose nextDraw keeps its nextState calls
class NextDraw extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 11,
            type: StateType::GAME,
            name: 'nextDraw',
            description: '',
            transitions: [
                'drawAssets' => 10,
                'resting' => 33,
                'climbOrRest' => 20,
                'nextRound' => 12,
                'nextDraw' => 11,
            ],
            updateGameProgression: true,
        );
    }

    public function onEnteringState(): void
    {
        $this->game->drawingRules->nextDraw();
    }
}
