// The choice of a Climbing Card's option, state 21 (P5.7; MIGRATION_PLAN.md §3.2, §4.1.1): the JS state class of climbingCard,
// on ClimbOrRest's pattern. Made in Game's constructor, registered by name there and kept as this.climbingCardState. The
// framework calls onEnteringState and onLeavingState after the game's own: on a state change, on page load and on a
// client-side restore (BGA_PITFALLS.md, "Client", facts (d), (i), (j)); the any-time tokens re-enter it.
//  - What each option needs, and the Pass button, are Utils.checkClimbingChoices' until P5.8.
//  - No field named args: the framework writes the class's args on every enter (fact (l)).
// $, dojo and _ are globals, as in Utils.js.
export class ClimbingCard {
    constructor(game, bga) {
        this.game = game;
        this.bga = bga;
    }

    onEnteringState() {
        // the action bar
        if (this.bga.players.isCurrentPlayerActive()) {
            this.game.statusBar.button(_('Confirm'), (evt) => this.onConfirmChoice(evt), { id: 'confirm_button', color: 'primary' });
            $('confirm_button').classList.add('disabled');
            this.game.statusBar.button(_('Hide card'), (evt) => this.game.onShowHideCard(evt), { id: 'show_hide_card_button', color: 'primary' });
            $('show_hide_card_button').classList.add('shown');

            if (this.game.character_id === '10') {
                this.game.statusBar.button(_('Undo<br>Climbing Card'), () => this.game.onUndoClimbingCard(), { id: 'button_undo', color: 'alert' });
            }
        } else {
            this.game.statusBar.button(_('Hide card'), (evt) => this.game.onShowHideCard(evt), { id: 'show_hide_card_button', color: 'primary' });
            $('show_hide_card_button').classList.add('shown');
        }

        // then the rest of the enter, for everyone and for the active player

        if (this.bga.players.isCurrentPlayerActive()) {
            this.game.utils.enableSummitBetaTokens();
            this.game.utils.checkClimbingChoices();
        }
        this.game.utils.resizeHand();

        // set popup to close if user clicks x or outside of element
        const closePopup = () => {
            if ($('show_hide_card_button')) { $('show_hide_card_button').click(); } // (g): with no Show/Hide button the card stays shown, unregistered

            this.game.outsideClick.close('climbingCard');
        };

        // start listener
        this.game.outsideClick.open('climbingCard', $('climbing_slot'), closePopup, { exempt: ['#assets_wrap .hand_token_wrap'] }); // a hand token (the Jesus Piece) leaves it open
    }

    onLeavingState() {
        dojo.query('.cursor').forEach((ele) => { if (!ele.classList.contains('summit_beta_click')) { ele.classList.remove('cursor'); }});
        if (this.bga.players.isCurrentPlayerActive()) {
            for (let ele of this.game.climbing_card_choice_handlers) { ele.onclick = null; }
            this.game.climbing_card_choice_handlers = [];
        }
        this.game.choices_info = {};
    }

    onSelectChoice(evt) {
        dojo.stopEvent(evt);

        if ($('pass_message')) { $('pass_message').remove(); }

        dojo.query('.selected_choice').forEach((ele) => { ele.classList.remove('selected_choice'); });
        $('confirm_button').classList.add('disabled');
        evt.target.classList.add('selected_choice');
        if ($('requirements_message')) { $('requirements_message').remove(); }

        const choice = dojo.query('.selected_choice')[0].classList[1];

        this.game.utils.disableSummitBetaTokens();
        this.game.utils.enableSummitBetaTokens('select_climbing_choice');

        this.game.utils.displayRequirements(...this.game.choices_info[choice]['display_requirements']);

        if (this.game.choices_info[choice]['no_target_message']) {
            this.game.statusBar.message('requirements_message', _('No legal<br>targets'));
        }

        else if (!this.game.choices_info[choice]['requirements_met']) {
            this.game.statusBar.message('requirements_message', _('Can\'t fulfill<br>requirements'));
        }

        const confirm_button = $('confirm_button');
        if (this.game.choices_info[choice]['requirements_met']) { confirm_button.classList.remove('disabled'); }
        else if (!this.game.choices_info[choice]['requirements_met'] && !confirm_button.classList.contains('disabled')) { confirm_button.classList.add('disabled'); }
    }

    async onConfirmChoice(evt) {
        dojo.stopEvent(evt);

        this.game.outsideClick.close('climbingCard');
        this.game.utils.disableSummitBetaTokens();

        const choice = dojo.query('.selected_choice')[0].classList[1];
        const card_id = dojo.query('.selected_choice')[0].parentElement.id.slice(-3).replace(/^\D+/g, '');
        const card_type = this.game.gamedatas.climbing_card_identifier[card_id];
        const jesus_piece = this.game.jesus_piece_requirements;

        this.bga.actions.performAction('actConfirmClimbingCardChoice', {
            choice : choice,
            card_id : card_id,
            card_type : card_type,
            jesus_piece : jesus_piece,
        });
    }

    onPass(evt) {
        dojo.stopEvent(evt);

        this.game.outsideClick.close('climbingCard');

        this.bga.actions.performAction('actPassClimbingCard');
    }
}
