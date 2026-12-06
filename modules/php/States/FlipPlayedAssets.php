<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 44 (P2.6–P2.7): thin; the work stays in Game.php, whose body keeps its nextState calls
class FlipPlayedAssets extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 44,
            type: StateType::GAME,
            name: 'flipPlayedAssets',
            description: clienttranslate('Flipping over played Assets'),
            transitions: [
                'nextDraw' => 11,
                'preGameEnd' => 98,
            ],
            updateGameProgression: false,
        );
    }

    public function onEnteringState(): void
    {
        $this->game->stFlipPlayedAssets();
    }
}
