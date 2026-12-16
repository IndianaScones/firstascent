<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\Model;

use Bga\Games\FirstAscent\Game;

// The Cards model (P5.3; MIGRATION_PLAN.md §3.1, Model\Cards): the Asset cards' Spread and discard pile, and the Spread's
// 4-of-a-kind check. Thin: it gets an accessor when a slice's moved code needs one; the other Deck calls and raw queries
// stay where they are and move in their own slices.
class Cards
{
    public function __construct(private Game $game)
    {
    }

    // card id => card_id, card_type_arg, card_location_arg: getAllDatas' Spread query, also confirmAssets' new_spread
    public function spread(): array
    {
        return $this->game->getCollectionFromDB("SELECT card_id, card_type_arg, card_location_arg FROM cards_and_tokens WHERE card_location='the_spread'");
    }

    // card id => card type arg: getAllDatas' discard query
    public function discard(): array
    {
        return $this->game->getCollectionFromDB("SELECT card_id, card_type_arg FROM cards_and_tokens WHERE card_location='discard'", true);
    }

    // moved out of UtilTrait.php (P5.3): false while the Spread is 4 of a kind
    function checkSpread() {

        $spread_assets = array_keys($this->game->getCollectionFromDb("SELECT card_id FROM cards_and_tokens WHERE card_location='the_spread'"));
        $first_type = '';
        foreach($spread_assets as $id) {

            $type_arg = $this->game->getGlobalVariable('asset_identifier', true)[$id];
            $type = $this->game->getAssetType($type_arg);
            if ($first_type === '') { $first_type = $type; }
            else if ($type != $first_type) { return true; }
        }
        return false;
    }
}
