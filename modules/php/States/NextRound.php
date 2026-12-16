<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 12 (P2.2): thin; the work is in the Drawing service (P5.3), whose nextRound keeps its nextState call
class NextRound extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 12,
            type: StateType::GAME,
            name: 'nextRound',
            description: clienttranslate('Passing Starting Player token'),
            transitions: [
                'climbOrRest' => 20,
            ],
            updateGameProgression: true,
        );
    }

    public function onEnteringState(): void
    {
        $this->game->drawingRules->nextRound();
    }
}
