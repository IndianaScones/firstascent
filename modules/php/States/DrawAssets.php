<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;
use Bga\Games\FirstAscent\States\Traits\UndoClimbingCardAction;

// State 10 (P2.2): thin; the work stays in Game.php, whose bodies keep their nextState calls
class DrawAssets extends GameState
{
    use AnyTimeSummitBetaActions;
    use UndoClimbingCardAction;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 10,
            type: StateType::ACTIVE_PLAYER,
            name: 'drawAssets',
            description: clienttranslate('${actplayer} must draw a total of ${x_cards} Asset cards from the deck and The Spread'),
            descriptionMyTurn: clienttranslate('${you} must draw a total of ${x_cards} Asset cards from the deck and The Spread'),
            transitions: [
                'nextDraw' => 11,
                'nextClimb' => 25,
                'zombiePassDraw' => 11,
                'zombiePassClimb' => 25,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->argDrawAssets();
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        if ($this->game->getGlobalVariable('climbing_card_info', true)) {
            return 'zombiePassClimb';
        } else {
            return 'zombiePassDraw';
        }
    }
}
