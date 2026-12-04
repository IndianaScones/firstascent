<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;
use Bga\Games\FirstAscent\States\Traits\UndoClimbingCardAction;

// State 22 (P2.4–P2.5): thin; the work stays in Game.php, whose bodies keep their nextState calls
class DiscardAssets extends GameState
{
    use AnyTimeSummitBetaActions;
    use UndoClimbingCardAction;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 22,
            type: StateType::ACTIVE_PLAYER,
            name: 'discardAssets',
            description: '${actplayer} ${titlebar_message}',
            descriptionMyTurn: '${you} ${titlebar_message}',
            transitions: [
                'selectOpponent' => 23,
                'selectPortaledge' => 24,
                'nextClimb' => 25,
                'stealFromAssetBoard' => 28,
                'chooseTechniqueToken' => 31,
                'drawAssets' => 10,
                'drawClimbingCard' => 21,
                'addTokenToPitch' => 27,
                'crimperClimbingCards' => 60,
                'zombiePass' => 25,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->argDiscardAssets();
    }

    #[PossibleAction]
    public function actConfirmAssetsForDiscard(
        #[IntArrayParam] ?array $hand_card_ids = null,
        #[IntArrayParam] ?array $board_card_ids = null,
        string $tucked_card_types = '',
        #[IntArrayParam] ?array $tucked_card_nums = null,
    ): void {
        $this->game->actConfirmAssetsForDiscard($hand_card_ids, $board_card_ids, $tucked_card_types, $tucked_card_nums);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
