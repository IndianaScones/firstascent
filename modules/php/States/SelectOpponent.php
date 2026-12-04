<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;
use Bga\Games\FirstAscent\States\Traits\UndoClimbingCardAction;

// State 23 (P2.4–P2.5): thin; the work stays in Game.php, whose bodies keep their nextState calls
class SelectOpponent extends GameState
{
    use AnyTimeSummitBetaActions;
    use UndoClimbingCardAction;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 23,
            type: StateType::ACTIVE_PLAYER,
            name: 'selectOpponent',
            description: '${actplayer} ${titlebar_message_opponent}',
            descriptionMyTurn: '${you} ${titlebar_message}',
            transitions: [
                'discardAssets' => 22,
                'nextClimb' => 25,
                'chooseTechniqueToken' => 31,
                'zombiePass' => 25,
                'selectPortaledge' => 24,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->argSelectOpponent();
    }

    #[PossibleAction]
    public function actConfirmSelectedOpponent(string $opponent_id, bool $jesus_party): void
    {
        $this->game->actConfirmSelectedOpponent($opponent_id, $jesus_party);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
