// The Climbing Card's notifications (P5.7; MIGRATION_PLAN.md §3.2, §4.3.1, Phase P5): the draw, the Cool-headed Crimper's two
// cards and the choice between them, the pass, the undo, and the clean-up at the end of a climber's turn. The registrations
// stay in Game.setupNotifications, in the promise form. One instance, made in Game's constructor, kept as
// this.climbingCardNotifications. What a card does is still in Game.js (P5.8).
// $, dojo and _ are globals, as in Utils.js.
export class ClimbingCardNotifications {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    // a Climbing Card from the deck
    async drawClimbingCard(notif) {
        this.game.utils.updateTitlebar(_('Drawing Climbing Card'));
        this.game.statusBar.clear();
        await this.game.climbingSlot.draw(notif.args.climbing_card_info);
    }

    // the Cool-headed Crimper's two
    async crimperDrawsClimbingCards(notif) {
        this.game.utils.updateTitlebar(_('Drawing Climbing Cards'));
        this.game.statusBar.clear();
        await this.game.crimperDisplay.draw(notif.args.climbing_card_info_1, notif.args.climbing_card_info_2);
    }

    // neither option can be paid: the card goes to the pile
    async passedClimbingCard() {
        const slot = this.game.climbingSlot;
        await slot.retract();

        if (this.game.utils.shouldAnimate()) { await slot.discard(); }
        else { // shouldn't animate
            const climbing_div = $('climbing_discard_straightened').firstElementChild;
            $('climbing_discard_90').append(climbing_div);
            climbing_div.classList.remove('drawn_climbing');
        }
        slot.cleanPile();
        if ($('pass_message')) { $('pass_message').remove(); }
    }

    // the Crimper's choice between the two; what each option needs is worked out by state 21's enter, for the active player
    async confirmCrimperClimbingCard(notif) {
        const chosen = { id: notif.args.chosen_id, type_arg: notif.args.chosen_type_arg };
        const adds_token = ['2', '6', '36', '41', '50', '54', '63'].includes(chosen.type_arg); // an asset token on a Pitch: state 27
        this.game.gamedatas.current_state = adds_token ? 'addTokenToPitch' : 'climbingCard';

        await this.game.crimperDisplay.confirmChoice(chosen, notif.args.discard_id);
    }

    undoClimbingCleanup(notif) {
        const player_id = this.bga.players.getActivePlayerId();
        const character = this.game.gamedatas.player_names_and_colors[player_id]['character'];
        if (character === '10' && $('climbing_slot').firstElementChild) {
            $('climbing_slot').firstElementChild.remove();
        }
    }

    // the end of a turn
    async cleanUpClimbOrRest() {
        await this.game.portaledge.close();
        await this.game.climbingSlot.putAway();
        this.game.climbing_card_info = [];
    }
}
