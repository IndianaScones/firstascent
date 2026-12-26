<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\States\Traits;

use Bga\GameFramework\States\PossibleAction;

// The climbing card's undo (P2.2), for the State classes whose states allow it (the class holds $game).
// It delegates to Rules\ClimbingCards (P5.7); the body restores the undo savepoint and makes no transition.
trait UndoClimbingCardAction
{
    #[PossibleAction]
    public function actUndoClimbingCard(): void
    {
        $this->game->climbingCardRules->undo();
    }
}
