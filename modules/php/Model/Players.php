<?php
declare(strict_types=1);

namespace Bga\Games\FirstAscent\Model;

use Bga\Games\FirstAscent\Game;

// The Players model (P5.2; MIGRATION_PLAN.md §3.1, Model\Players): the player order, the character choice's write
// and the zombies. Thin: it gets an accessor when a slice's moved code needs one. Every other reader of
// player_names_and_colors and zombie_players stays where it is and moves in its own slice.
class Players
{
    public function __construct(private Game $game)
    {
    }

    // player number => player id, the query getAllDatas wrote to the player_order global until P5.2 (B1)
    public function order(): array
    {
        return $this->game->getCollectionFromDb("SELECT player_no, player_id FROM player", true);
    }

    // the character choice's write (moved out of Setup::confirmCharacter); returns player_names_and_colors as written
    public function setCharacter(int|string $player_id, string $character, string $character_color): array
    {
        $this->game->DbQuery("UPDATE player SET `character`='$character', player_color='$character_color' WHERE player_id='$player_id'");
        $this->game->reloadPlayersBasicInfos();
        $player_names_and_colors = $this->game->getGlobalVariable('player_names_and_colors', true);
        $player_names_and_colors[$player_id]['color'] = '#' . $character_color;
        $player_names_and_colors[$player_id]['character'] = $character;
        $this->game->setGlobalVariable('player_names_and_colors', $player_names_and_colors);
        return $player_names_and_colors;
    }

    public function zombies(): array
    {
        return $this->game->getGlobalVariable('zombie_players', true);
    }

    // moved out of Game::addZombiePlayer, which delegates here
    public function addZombie(int $playerId): void
    {
        $zombie_players = $this->game->getGlobalVariable('zombie_players', true);
        if (!in_array(strval($playerId), $zombie_players)) {
            $zombie_players[] = strval($playerId);
            $this->game->bga->notify->all('addZombie', '', ['zombies' => $zombie_players]);
        }
        $this->game->setGlobalVariable('zombie_players', $zombie_players);
    }
}
