<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;
use Bga\Games\FirstAscent\States\Traits\UndoClimbingCardAction;

// State 28 (P2.4–P2.5): thin; the work stays in Game.php, whose bodies keep their nextState calls
class StealFromAssetBoard extends GameState
{
    use AnyTimeSummitBetaActions;
    use UndoClimbingCardAction;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 28,
            type: StateType::ACTIVE_PLAYER,
            name: 'stealFromAssetBoard',
            description: '${actplayer} ${steal_message}',
            descriptionMyTurn: '${you} ${steal_message}',
            transitions: [
                'nextClimb' => 25,
                'zombiePass' => 25,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->argStealFromAssetBoard();
    }

    #[PossibleAction]
    public function actConfirmStealFromAssetBoard(
        #[StringParam(alphanum: true)] string $opponent_id,
        ?bool $flipped = null,
        ?string $selected_resource = null,
        ?string $tucked_card_type = null,
    ): void {
        $this->game->actConfirmStealFromAssetBoard($opponent_id, $flipped, $selected_resource, $tucked_card_type);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
