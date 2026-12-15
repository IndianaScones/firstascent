<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;

// State 2 (P2.1): thin; the work is in the Setup service (P5.2), whose bodies keep their nextState calls
class CharacterSelection extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 2,
            type: StateType::ACTIVE_PLAYER,
            name: 'characterSelection',
            description: clienttranslate('${actplayer} must choose a character'),
            descriptionMyTurn: clienttranslate('${you} must choose a character'),
            transitions: [
                'confirmCharacter' => 3,
                'zombiePass' => 3,
            ],
        );
    }

    #[PossibleAction]
    public function actConfirmCharacter(#[IntParam(min: 0)] int $character, int $activePlayerId): void
    {
        $this->game->setupRules->confirmCharacter($activePlayerId, $character);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        $player_names_and_colors = $this->game->getGlobalVariable('player_names_and_colors', true);
        $player_names_and_colors[$playerId]['color'] = '#' . $this->game->getPlayerColorById($playerId);
        $player_names_and_colors[$playerId]['character'] = '0';
        $this->game->setGlobalVariable('player_names_and_colors', $player_names_and_colors);
        return 'zombiePass';
    }
}
