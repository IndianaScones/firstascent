<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;
use Bga\Games\FirstAscent\States\Traits\UndoClimbingCardAction;

// State 30 (P2.4–P2.5): thin; the work stays in Game.php, whose bodies keep their nextState calls
class ChooseSummitBetaToken extends GameState
{
    use AnyTimeSummitBetaActions;
    use UndoClimbingCardAction;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 30,
            type: StateType::ACTIVE_PLAYER,
            name: 'chooseSummitBetaToken',
            description: clienttranslate('${actplayer} must select a Summit Beta token to keep'),
            descriptionMyTurn: clienttranslate('${you} must select a Summit Beta token to keep'),
            transitions: [
                'nextClimb' => 25,
                'zombiePass' => 25,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->argChooseSummitBetaToken();
    }

    #[PossibleAction]
    public function actConfirmChooseSummitBetaToken(
        #[IntParam(min: 0)] int $selected_token_id,
        #[IntParam(min: 0)] int $opponent_token_id,
        #[IntParam(min: 0)] int $opponent_id,
    ): void {
        $this->game->actConfirmChooseSummitBetaToken($selected_token_id, $opponent_token_id, $opponent_id);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
