<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;
use Bga\Games\FirstAscent\States\Traits\UndoClimbingCardAction;

// State 21 (P2.4–P2.5): thin; the choice stays in Game.php (P5.8), the pass is in Rules\ClimbingCards (P5.7); their bodies keep
// their nextState calls
class ClimbingCard extends GameState
{
    use AnyTimeSummitBetaActions;
    use UndoClimbingCardAction;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 21,
            type: StateType::ACTIVE_PLAYER,
            name: 'climbingCard',
            description: clienttranslate('${actplayer} must resolve a Climbing card'),
            descriptionMyTurn: clienttranslate('${you} must resolve a Climbing card'),
            transitions: [
                'discardAssets' => 22,
                'selectOpponent' => 23,
                'selectPortaledge' => 24,
                'nextClimb' => 25,
                'portaledgeAll' => 26,
                'stealFromAssetBoard' => 28,
                'addAssetToAssetBoard' => 29,
                'chooseSummitBetaToken' => 30,
                'chooseTechniqueToken' => 31,
                'drawAssets' => 10,
                'riskSummitBeta' => 50,
                'zombiePass' => 25,
            ],
            updateGameProgression: true,
        );
    }

    #[PossibleAction]
    public function actConfirmClimbingCardChoice(
        #[StringParam(alphanum: true)] string $choice,
        #[IntParam(min: 0)] int $card_id,
        #[IntParam(min: 0)] int $card_type,
        ?string $jesus_piece = null,
    ): void {
        $this->game->actConfirmClimbingCardChoice($choice, $card_id, $card_type, $jesus_piece);
    }

    #[PossibleAction]
    public function actPassClimbingCard(int $activePlayerId): void
    {
        $this->game->climbingCardRules->pass($activePlayerId);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
