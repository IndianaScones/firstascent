<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;

// State 50 (P2.3): thin; the work stays in Game.php, whose bodies keep their nextState calls
class RiskSummitBeta extends GameState
{
    use AnyTimeSummitBetaActions;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 50,
            type: StateType::ACTIVE_PLAYER,
            name: 'riskSummitBeta',
            description: clienttranslate('${actplayer} may use a Summit Beta Token'),
            descriptionMyTurn: clienttranslate('${you} may use a Summit Beta Token'),
            transitions: [
                'climbOrRest' => 20,
                'drawClimbingCard' => 21,
                'selectOpponent' => 23,
                'selectPortaledge' => 24,
                'nextClimb' => 25,
                'addTokenToPitch' => 27,
                'zombiePass' => 25,
            ],
        );
    }

    #[PossibleAction]
    public function actConfirmLuckyChalkbag(): void
    {
        $this->game->actConfirmLuckyChalkbag();
    }

    #[PossibleAction]
    public function actConfirmRiskSummitBeta(): void
    {
        $this->game->actConfirmRiskSummitBeta();
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
