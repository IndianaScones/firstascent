// The choice of a Climbing Card's option, state 21 (P5.7; MIGRATION_PLAN.md §3.2, §4.1.1): the JS state class of climbingCard,
// on ClimbOrRest's pattern. Made in Game's constructor, registered by name there and kept as this.climbingCardState. The
// framework calls onEnteringState and onLeavingState after the game's own: on a state change, on page load and on a
// client-side restore (BGA_PITFALLS.md, "Client", facts (d), (i), (j)); the any-time tokens re-enter it.
//  - The card, its Hide/Show button, Confirm and the options' clicks are components/ClimbingSlot.js'.
//  - What each option needs, and the Pass button, are Utils.checkClimbingChoices' until P5.8.
//  - No field named args: the framework writes the class's args on every enter (fact (l)).
// $, dojo and _ are globals, as in Utils.js.
export class ClimbingCard {
    constructor(game, bga) {
        this.game = game;
        this.bga = bga;
    }

    onEnteringState() {
        const active = this.bga.players.isCurrentPlayerActive();

        // the action bar
        if (active) { this.game.statusBar.button(_('Confirm'), (evt) => this.onConfirmChoice(evt), { id: 'confirm_button', color: 'primary' }); }
        this.game.climbingSlot.addButton();
        if (active && this.game.character_id === '10') {
            this.game.statusBar.button(_('Undo<br>Climbing Card'), () => this.game.onUndoClimbingCard(), { id: 'button_undo', color: 'alert' });
        }

        // the card, with nothing chosen; the options can be clicked by the active player only
        this.game.climbingSlot.enter(active ? (option) => this.onSelectChoice(option) : null);

        if (active) {
            this.game.utils.enableSummitBetaTokens();
            this.game.utils.checkClimbingChoices();
        }
        this.game.utils.resizeHand();
    }

    onLeavingState() {
        this.game.climbingSlot.leave();
        dojo.query('.cursor').forEach((ele) => { if (!ele.classList.contains('summit_beta_click')) { ele.classList.remove('cursor'); }});
        this.game.choices_info = {};
    }

    // a click on an option: 'a' (the top one) or 'b'
    onSelectChoice(option) {
        const choice_info = this.game.choices_info[option];

        if ($('pass_message')) { $('pass_message').remove(); }
        if ($('requirements_message')) { $('requirements_message').remove(); }
        this.game.climbingSlot.choose(option, choice_info['requirements_met']);

        this.game.utils.disableSummitBetaTokens();
        this.game.utils.enableSummitBetaTokens('select_climbing_choice');

        this.game.utils.displayRequirements(...choice_info['display_requirements']);

        if (choice_info['no_target_message']) {
            this.game.statusBar.message('requirements_message', _('No legal<br>targets'));
        }

        else if (!choice_info['requirements_met']) {
            this.game.statusBar.message('requirements_message', _('Can\'t fulfill<br>requirements'));
        }
    }

    async onConfirmChoice(evt) {
        dojo.stopEvent(evt);

        const { cards, chosen } = this.game.climbingSlot.state;
        this.game.climbingSlot.stopListening();
        this.game.utils.disableSummitBetaTokens();

        this.bga.actions.performAction('actConfirmClimbingCardChoice', {
            choice : chosen,
            card_id : cards[0].id,
            card_type : cards[0].type_arg,
            jesus_piece : this.game.jesus_piece_requirements,
        });
    }

    onPass(evt) {
        dojo.stopEvent(evt);

        this.game.climbingSlot.stopListening();

        this.bga.actions.performAction('actPassClimbingCard');
    }
}
