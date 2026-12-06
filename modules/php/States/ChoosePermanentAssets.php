<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States;

use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\FirstAscent\Game;

// State 42 (P2.6–P2.7): thin; the work stays in Game.php, whose body keeps its setPlayerNonMultiactive call.
// No onEnteringState: state 41 has already made the eligible players active, and an entry hook here could change who is.
class ChoosePermanentAssets extends GameState
{
    function __construct(
        protected Game $game,
    ) {
        parent::__construct($game,
            id: 42,
            type: StateType::MULTIPLE_ACTIVE_PLAYER,
            name: 'choosePermanentAssets',
            description: clienttranslate('Players must decide which Permanent Asset Token(s) to gain'),
            descriptionMyTurn: clienttranslate('${you} must decide which Permanent Asset Token(s) to gain'),
            transitions: [
                'grantPermanentAssets' => 43,
            ],
        );
    }

    public function getArgs(): array
    {
        return $this->game->argChoosePermanentAssets();
    }

    #[PossibleAction]
    public function actConfirmPermanentAssets(int $currentPlayerId, #[IntArrayParam] array $gained_assets): void
    {
        $this->game->actConfirmPermanentAssets($currentPlayerId, $gained_assets);
    }

    // The player leaves the choice. Returns nothing: if this was the last player still to choose, setPlayerNonMultiactive
    // already moves to state 43, and a returned transition would move a second time.
    public function zombie(int $playerId): void
    {
        $this->game->addZombiePlayer($playerId);
        $this->game->gamestate->setPlayerNonMultiactive($playerId, 'grantPermanentAssets');
    }
}
