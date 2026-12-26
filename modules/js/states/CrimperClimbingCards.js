// The Cool-headed Crimper's choice between two Climbing Cards, state 60 (P5.7; MIGRATION_PLAN.md §3.2, §4.1.1): the JS state
// class of crimperClimbingCards, on ClimbOrRest's pattern. Registered by name in Game's constructor. The framework calls
// onEnteringState and onLeavingState after the game's own: on a state change, on page load and on a client-side restore (BGA_PITFALLS.md,
// "Client", facts (d), (i), (j)); the any-time tokens re-enter it.
//  - The two cards, their Hide/Show button, Confirm and the clicks are components/CrimperDisplay.js'.
//  - No field named args: the framework writes the class's args on every enter (fact (l)).
// $, dojo and _ are globals, as in Utils.js.
export class CrimperClimbingCards {
    constructor(game, bga) {
        this.game = game;
        this.bga = bga;
    }

    onEnteringState() {
        const active = this.bga.players.isCurrentPlayerActive();

        // the action bar
        if (active) { this.game.statusBar.button(_('Confirm'), (evt) => this.onConfirm(evt), { id: 'confirm_button', color: 'primary' }); }
        this.game.crimperDisplay.addButton();

        // the two cards, with none chosen; the Crimper alone can click them
        this.game.crimperDisplay.enter(active ? (card_id) => this.game.crimperDisplay.choose(card_id) : null);

        if (active) { this.game.utils.enableSummitBetaTokens(); }
    }

    onLeavingState() {
        this.game.crimperDisplay.leave();
    }

    onConfirm(evt) {
        dojo.stopEvent(evt);

        const { cards, chosen } = this.game.crimperDisplay.state;
        this.game.crimperDisplay.stopListening();

        this.bga.actions.performAction('actConfirmCrimperClimbingCard', {
            chosen_id : chosen,
            discard_id : cards.find(card => card.id !== chosen).id
        });
    }
}
