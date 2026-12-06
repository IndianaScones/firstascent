<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 41 (P2.6–P2.7): thin; the work stays in Game.php, whose body keeps its setPlayersMultiactive and nextState calls
class FlagPermanentAssets extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 41,
            type: StateType::GAME,
            name: 'flagPermanentAssets',
            description: '',
            transitions: [
                'choosePermanentAssets' => 42,
                'flipPlayedAssets' => 44,
            ],
            updateGameProgression: false,
        );
    }

    public function onEnteringState(): void
    {
        $this->game->stFlagPermanentAssets();
    }
}
