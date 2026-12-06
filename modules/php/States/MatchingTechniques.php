<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 40 (P2.6–P2.7): thin; the work stays in Game.php, whose body keeps its nextState call
class MatchingTechniques extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 40,
            type: StateType::GAME,
            name: 'matchingTechniques',
            description: 'Checking for matching Technique Symbols',
            transitions: [
                'flagPermanentAssets' => 41,
            ],
            updateGameProgression: false,
        );
    }

    public function onEnteringState(): void
    {
        $this->game->stMatchingTechniques();
    }
}
