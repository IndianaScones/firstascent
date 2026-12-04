<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;
use Bga\Games\FirstAscent\States\Traits\AnyTimeSummitBetaActions;
use Bga\Games\FirstAscent\States\Traits\UndoClimbingCardAction;

// State 31 (P2.4–P2.5): thin; the work stays in Game.php, whose bodies keep their nextState calls
class ChooseTechniqueToken extends GameState
{
    use AnyTimeSummitBetaActions;
    use UndoClimbingCardAction;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 31,
            type: StateType::ACTIVE_PLAYER,
            name: 'chooseTechniqueToken',
            description: clienttranslate('${actplayer} must select a Technique Token'),
            descriptionMyTurn: clienttranslate('${you} must select a Technique Token'),
            transitions: [
                'nextClimb' => 25,
                'techniqueOpponent' => 32,
                'zombiePassSolo' => 25,
                'zombiePassOpponent' => 32,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->argChooseTechniqueToken();
    }

    #[PossibleAction]
    public function actConfirmChooseTechniqueToken(string $technique_token_type): void
    {
        $this->game->actConfirmChooseTechniqueToken($technique_token_type);
    }

    // The two branches of zombieTurn's former 'chooseTechniqueToken' case
    public function zombie(int $playerId): string
    {
        $this->game->addZombiePlayer($playerId);
        $climbing_card_info = $this->game->getGlobalVariable('climbing_card_info', true);
        if ($climbing_card_info && $climbing_card_info['type_arg'] === '9') {
            return 'zombiePassOpponent';
        } else {
            return 'zombiePassSolo';
        }
    }
}
