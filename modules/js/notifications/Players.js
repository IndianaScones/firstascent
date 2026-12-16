// The player notifications (P5.2 gate 2; DECISIONS.md, C-5; MIGRATION_PLAN.md §3.2): the handler bodies of the
// players' domain, as modules/php/Model/Players.php owns player_names_and_colors. The registrations stay one table in
// Game.setupNotifications. One instance, made in Game's constructor, kept as this.playerNotifications.
export class PlayerNotifications {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    // updatePlayerNamesAndColors, in the promise form
    updatePlayerNamesAndColors(notif) {
        this.game.gamedatas.player_names_and_colors = notif.args.player_names_and_colors;
    }
}
