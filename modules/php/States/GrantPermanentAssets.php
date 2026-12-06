<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 43 (P2.6–P2.7): thin; the work stays in Game.php, whose body keeps its nextState call
class GrantPermanentAssets extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 43,
            type: StateType::GAME,
            name: 'grantPermanentAssets',
            description: clienttranslate('Taking Permanent Asset token(s)'),
            transitions: [
                'flipPlayedAssets' => 44,
            ],
            updateGameProgression: false,
        );
    }

    public function onEnteringState(): void
    {
        $this->game->stGrantPermanentAssets();
    }
}
