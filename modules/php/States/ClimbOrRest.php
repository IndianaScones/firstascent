<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;

// State 20 (P2.3): thin; the work stays in Game.php, whose bodies keep their nextState calls; the trade and the rest are in the
// Portaledge service (P5.4)
class ClimbOrRest extends GameState
{
    use AnyTimeSummitBetaActions;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 20,
            type: StateType::ACTIVE_PLAYER,
            name: 'climbOrRest',
            description: clienttranslate('${actplayer} must choose a Pitch, Rest, or Trade Assets'),
            descriptionMyTurn: clienttranslate('${you} must choose a Pitch, Rest, or Trade Assets'),
            transitions: [
                'drawClimbingCard' => 21,
                'selectOpponent' => 23,
                'nextClimb' => 25,
                'addTokenToPitch' => 27,
                'riskSummitBeta' => 50,
                'crimperClimbingCards' => 60,
                'zombiePass' => 25,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->argClimbOrRest();
    }

    #[PossibleAction]
    public function actConfirmRequirements(
        #[IntArrayParam] array $requirements,
        #[IntArrayParam] array $selected_tokens,
        #[IntParam(min: 0)] int $selected_hex,
        #[IntParam(min: 0)] int $selected_pitch,
        bool $extra_water,
        #[IntArrayParam] ?array $selected_resources = null,
        #[IntArrayParam] ?array $selected_summit_betas = null,
        string $trifecta_selections = '',
    ): void {
        $this->game->actConfirmRequirements($requirements, $selected_tokens, $selected_hex, $selected_pitch, $extra_water, $selected_resources, $selected_summit_betas, $trifecta_selections);
    }

    #[PossibleAction]
    public function actRiskIt(
        #[IntArrayParam] array $requirements,
        #[IntArrayParam] array $selected_tokens,
        #[IntParam(min: 0)] int $selected_hex,
        #[IntParam(min: 0)] int $selected_pitch,
        bool $extra_water,
        #[IntArrayParam] ?array $selected_resources = null,
        #[IntArrayParam] ?array $selected_summit_betas = null,
        string $trifecta_selections = '',
    ): void {
        $this->game->actRiskIt($requirements, $selected_tokens, $selected_hex, $selected_pitch, $extra_water, $selected_resources, $selected_summit_betas, $trifecta_selections);
    }

    #[PossibleAction]
    public function actConfirmTrade(int $activePlayerId, #[IntArrayParam] array $traded_resources, #[StringParam(alphanum: true)] string $portaledge_to_draw): void
    {
        $this->game->portaledgeRules->confirmTrade($activePlayerId, $traded_resources, $portaledge_to_draw);
    }

    #[PossibleAction]
    public function actRest(int $activePlayerId): void
    {
        $this->game->portaledgeRules->rest($activePlayerId);
    }

    #[PossibleAction]
    public function actConfirmBail(int $activePlayerId): void
    {
        $this->game->actConfirmBail($activePlayerId);
    }

    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        return 'zombiePass';
    }
}
