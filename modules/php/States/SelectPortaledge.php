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

// State 24 (P2.4–P2.5): thin; the work is in the Portaledge service (P5.4), whose takeFromPortaledge keeps its nextState calls
class SelectPortaledge extends GameState
{
    use AnyTimeSummitBetaActions;
    use UndoClimbingCardAction;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 24,
            type: StateType::ACTIVE_PLAYER,
            name: 'selectPortaledge',
            description: '${actplayer} ${portaledge_message}',
            descriptionMyTurn: '${you} ${portaledge_message}',
            transitions: [
                'confirmPortaledge' => 25,
                'nextClimb' => 25,
                'portaledgeAll' => 26,
                'zombiePassSolo' => 25,
                'zombiePassAll' => 26,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->portaledgeRules->selectPortaledgeArgs();
    }

    #[PossibleAction]
    public function actConfirmPortaledge(#[IntArrayParam] array $portaledge_to_draw): void
    {
        $this->game->portaledgeRules->confirmPortaledge($portaledge_to_draw);
    }

    // The two branches of zombieTurn's former 'selectPortaledge' case
    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        $climbing_card_info = $this->game->getGlobalVariable('climbing_card_info', true);
        if ($climbing_card_info && isset($climbing_card_info['portaledge_all'])) {
            return 'zombiePassAll';
        } else {
            return 'zombiePassSolo';
        }
    }
}
