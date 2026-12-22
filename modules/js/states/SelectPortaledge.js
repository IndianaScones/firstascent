// A Climbing Card's draw from The Portaledge, state 24 (P5.4 gate 2; DECISIONS.md, "P5.4: …", G2-4; MIGRATION_PLAN.md
// §3.2): the JS state class of selectPortaledge, on DrawAssets' pattern. Registered by name in Game's constructor. The
// framework calls onEnteringState and onLeavingState after the game's own: on a state change, on page load and on a
// client-side restore (BGA_PITFALLS.md, "Client", facts (d), (i), (j)); the tokens re-enter it, as in Resting.js. The
// bodies ask bga.players, as the code moved from Game.js did.
//  - The popup, the +/- controls and the Confirm are components/Portaledge.js'.
//  - The enter waits for the Climbing Card to go back to its pile before it places anything. An enter that was left, or
//    entered again, during that wait stops there (entry); two enters share one retract (retracting).
//  - Design rule 2 (MIGRATION_PLAN.md §4.1.1): the leave removes what the enter placed and what was picked. It doesn't
//    close the popup: the draw's notification or cleanUpClimbOrRest does, or the user.
//  - No field named args: the framework writes the class's args on every enter (fact (l)).
// $, dojo and _ are globals, as in Utils.js.
export class SelectPortaledge {
    constructor(game, bga) {
        this.game = game;
        this.bga = bga;
        this.entry = 0;          // changes at each enter and each leave
        this.retracting = null;  // the retract in flight
    }

    async onEnteringState(args) {
        const entry = ++this.entry;

        // the action bar: Confirm, and Undo Climbing Card for the player whose Climbing Card it is
        if (this.bga.players.isCurrentPlayerActive()) {
            this.game.statusBar.button(_('Confirm'), (evt) => this.game.portaledge.onConfirm(evt), { id: 'confirm_button', color: 'primary' });
            $('confirm_button').classList.add('disabled');

            this.game.gamedatas.climbing_card_info = args.climbing_card_info;
            if (    Object.keys(this.game.gamedatas.climbing_card_info).length != 0
                 && this.game.gamedatas.climbing_card_info.choice_args.benefit != 'rollRiskDie'
                 && this.game.gamedatas.climbing_card_info.player_id == this.bga.players.getCurrentPlayerId()
                ) {
                this.game.statusBar.button(_('Undo<br>Climbing Card'), () => this.game.onUndoClimbingCard(), { id: 'button_undo', color: 'alert' });
            }
        }

        // then the rest of the enter, for everyone and for the active player
        if (this.game.utils.notAZombie(this.bga.players.getActivePlayerId())) {
            const climbing_card_info = this.game.gamedatas.climbing_card_info;
            if (climbing_card_info != [] && $('climbing_slot').firstElementChild) {
                this.retracting ??= this.game.utils.retractClimbingCard().finally(() => { this.retracting = null; });
                await this.retracting;
                if (entry !== this.entry) { return; } // left or re-entered during the retract
            }

            const portaledge = $('portaledge');
            this.game.portaledge.portaledge_num = climbing_card_info.portaledge_num || null;
            const portaledge_types = climbing_card_info.portaledge_types || null;

            if (this.bga.players.getActivePlayerId() == this.bga.players.getCurrentPlayerId()) {

                this.game.utils.enableSummitBetaTokens();

                // put counter in the titlebar
                if (this.game.portaledge.portaledge_num) {
                    this.game.statusBar.counter('draw_counter', `0/${this.game.portaledge.portaledge_num}`);
                }

                this.game.portaledge.placeControls({ types: portaledge_types });
            }

            if (this.game.utils.shouldAnimate() && portaledge.style.display != 'block') {
                portaledge.style.display = 'block';
                await this.game.utils.animationPromise(portaledge, 'portaledge_open', 'anim', null, false, false);
            }
            else { // shouldn't animate
                portaledge.style.display = 'block';
                portaledge.style.marginRight = 0;
            }

            this.game.portaledge.listenOutside();
        }
    }

    onLeavingState() {
        this.entry++;
        this.game.portaledge.unbindControls();
        this.game.portaledge.removeControls();
        this.game.portaledge.clearPicks();
        this.game.portaledge.portaledge_num = null;
    }
}
