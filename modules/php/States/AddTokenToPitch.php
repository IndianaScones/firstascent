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

// State 27 (P2.4–P2.5): thin; the work stays in Game.php, whose bodies keep their nextState calls
class AddTokenToPitch extends GameState
{
    use AnyTimeSummitBetaActions;
    use UndoClimbingCardAction;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 27,
            type: StateType::ACTIVE_PLAYER,
            name: 'addTokenToPitch',
            description: clienttranslate('${actplayer} must select an Asset Token and a Pitch'),
            descriptionMyTurn: clienttranslate('${you} must select an Asset Token'),
            transitions: [
                'nextClimb' => 25,
                'zombiePass' => 25,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->argAddTokenToPitch();
    }

    #[PossibleAction]
    public function actConfirmAddTokenToPitch(
        #[StringParam(alphanum: true)] string $asset_token_type,
        #[StringParam(alphanum: true)] string $pitch_type_arg,
        string $selected_pitch_id,
    ): void {
        $this->game->actConfirmAddTokenToPitch($asset_token_type, $pitch_type_arg, $selected_pitch_id);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
