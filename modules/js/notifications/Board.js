// The board's notifications (P5.5; MIGRATION_PLAN.md §3.2, Phase P5). The registrations stay in Game.setupNotifications, in
// the promise form. One instance, made in Game's constructor, kept as this.boardNotifications.
//  - The pattern: the model writes in the handler, the DOM through the component (components/Board.js).
//  - Not here: the climb and the bail (P5.6) and the token added to a Pitch (P5.8), whose handlers call the component.
export class BoardNotifications {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    // revealHeadwall: the Headwall's Pitches turn face up, once, at the end of the Climb Phase in which a climber reaches the
    // third row
    async revealHeadwall(notif) {
        this.game.model.setHeadwallRevealed(true);
        await this.game.gameBoard.revealHeadwall(notif.args.headwall);
    }
}
