// The Cool-headed Crimper's choice between two Climbing Cards, state 60 (P5.7; MIGRATION_PLAN.md §3.2, §4.1.1): the JS state
// class of crimperClimbingCards, on ClimbOrRest's pattern. Registered by name in Game's constructor. The framework calls
// onEnteringState after the game's own: on a state change, on page load and on a client-side restore (BGA_PITFALLS.md,
// "Client", facts (d), (i), (j)); the any-time tokens re-enter it.
//  - No field named args: the framework writes the class's args on every enter (fact (l)).
// $, dojo and _ are globals, as in Utils.js.
export class CrimperClimbingCards {
    constructor(game, bga) {
        this.game = game;
        this.bga = bga;
    }

    onEnteringState() {
        // the action bar
        if (this.bga.players.isCurrentPlayerActive()) {
            this.game.statusBar.button(_('Confirm'), (evt) => this.onConfirm(evt), { id: 'confirm_button', color: 'primary' });
            $('confirm_button').classList.add('disabled');
            this.game.statusBar.button(_('Hide cards'), (evt) => this.game.onShowHideCard(evt), { id: 'show_hide_card_button', color: 'primary' });
            $('show_hide_card_button').classList.add('shown');
        } else {
            this.game.statusBar.button(_('Hide cards'), (evt) => this.game.onShowHideCard(evt), { id: 'show_hide_card_button', color: 'primary' });
            $('show_hide_card_button').classList.add('shown');
        }

        // then the rest of the enter, for everyone and for the active player
        const drawn_climbing = document.querySelectorAll('.drawn_climbing');
        const card_1 = drawn_climbing[0];
        const card_2 = drawn_climbing[1];
        if (this.bga.players.isCurrentPlayerActive()) {
            card_1.onclick = (evt) => { this.onSelectCard(evt); }
            card_2.onclick = (evt) => { this.onSelectCard(evt); }
            card_1.classList.add('cursor');
            card_2.classList.add('cursor');

            this.game.utils.enableSummitBetaTokens();
        }

        const crimper_display_1 = document.getElementById('crimper_display_1');
        const crimper_display_2 = document.getElementById('crimper_display_2');

        // set popup to close if user clicks x or outside of element
        const closePopup = () => {
            if ($('show_hide_card_button')) { $('show_hide_card_button').click(); } // (g): with no Show/Hide button the card stays shown, unregistered

            this.game.outsideClick.close('climbingCard');
        };

        // start listener
        this.game.outsideClick.open('climbingCard', [crimper_display_1, crimper_display_2], closePopup);
    }

    onSelectCard(evt) {
        dojo.stopEvent(evt);

        const card = evt.currentTarget;
        const previous_selection = document.querySelector('.selected_asset');
        if (previous_selection) {
            previous_selection.classList.remove('selected_asset');
            previous_selection.parentElement.style.zIndex = '';
            previous_selection.parentElement.style.left = '';
        }
        card.classList.add('selected_asset');
        card.parentElement.style.zIndex = '1';
        document.getElementById('confirm_button').classList.remove('disabled');
    }

    onConfirm(evt) {
        dojo.stopEvent(evt);

        this.game.outsideClick.close('climbingCard');

        const chosen_ele = document.querySelector('.drawn_climbing.selected_asset');
        const discard_ele = document.querySelector('.drawn_climbing:not(.selected_asset)');
        const chosen_id = chosen_ele.id.slice(-3).replace(/^\D+/g, '');
        const discard_id = discard_ele.id.slice(-3).replace(/^\D+/g, '');

        this.bga.actions.performAction('actConfirmCrimperClimbingCard', {
            chosen_id : chosen_id,
            discard_id : discard_id
        });
    }
}
