<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;

// State 3 (P2.1): thin; the work is in the Setup service (P5.2), whose body keeps its nextState calls
class NextCharacterSelect extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 3,
            type: StateType::GAME,
            name: 'nextCharacterSelect',
            description: '',
            transitions: [
                'nextSelection' => 2,
                'drawAssets' => 10,
            ],
            updateGameProgression: true,
        );
    }

    public function onEnteringState(): void
    {
        $this->game->setupRules->nextCharacterSelect();
    }
}
