<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;

// State 60 (P2.3): thin; the work is in Rules\ClimbingCards (P5.7), whose body keeps its nextState calls
class CrimperClimbingCards extends GameState
{
    use AnyTimeSummitBetaActions;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 60,
            type: StateType::ACTIVE_PLAYER,
            name: 'crimperClimbingCards',
            description: clienttranslate('${actplayer} must choose a Climbing Card'),
            descriptionMyTurn: clienttranslate('${you} must choose a Climbing Card'),
            transitions: [
                'climbingCard' => 21,
                'addTokenToPitch' => 27,
                'zombiePass' => 25,
            ],
        );
    }

    #[PossibleAction]
    public function actConfirmCrimperClimbingCard(#[StringParam(alphanum: true)] string $chosen_id, #[StringParam(alphanum: true)] string $discard_id): void
    {
        $this->game->climbingCardRules->confirmCrimper($chosen_id, $discard_id);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
