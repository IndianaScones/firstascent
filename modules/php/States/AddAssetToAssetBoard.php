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

// State 29 (P2.4–P2.5): thin; the work stays in Game.php, whose bodies keep their nextState calls
class AddAssetToAssetBoard extends GameState
{
    use AnyTimeSummitBetaActions;
    use UndoClimbingCardAction;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 29,
            type: StateType::ACTIVE_PLAYER,
            name: 'addAssetToAssetBoard',
            description: '${actplayer} ${add_to_board_opponent_message}',
            descriptionMyTurn: '${you} ${add_to_board_message}',
            transitions: [
                'nextClimb' => 25,
                'zombiePass' => 25,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->argAddAssetToAssetBoard();
    }

    #[PossibleAction]
    public function actConfirmAssetToAssetBoard(#[StringParam(alphanum: true)] string $selected_resource): void
    {
        $this->game->actConfirmAssetToAssetBoard($selected_resource);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
