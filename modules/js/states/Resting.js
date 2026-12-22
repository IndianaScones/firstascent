// A rest, state 33 (P5.4 gate 2; DECISIONS.md, "P5.4: …", G2-4; MIGRATION_PLAN.md §3.2): the JS state class of resting,
// on DrawAssets' pattern. Registered by name in Game's constructor. The framework calls onEnteringState and
// onLeavingState after the game's own: on a state change, on page load and on a client-side restore (BGA_PITFALLS.md,
// "Client", facts (d), (i), (j)); a token's Undo, and the Rerack, Simul Climb, Energy Drink and Bomber Anchor tokens'
// notifications, re-enter it (restoreActionBar). The bodies ask bga.players, as the code moved from Game.js did.
//  - The popup, the +/- controls, the Water and Psych buttons' handler and the Confirm are components/Portaledge.js'.
//  - Design rule 2 (MIGRATION_PLAN.md §4.1.1): the leave removes what the enter placed and what was picked. It doesn't
//    close the popup: the draw's notification does, or the user.
//  - No field named args: the framework writes the class's args on every enter (fact (l)).
// $, dojo and _ are globals, as in Utils.js.
export class Resting {
    constructor(game, bga) {
        this.game = game;
        this.bga = bga;
    }

    async onEnteringState() {
        // the action bar
        if (this.bga.players.isCurrentPlayerActive()) {
            this.game.statusBar.button(_('Confirm'), (evt) => this.game.portaledge.onConfirm(evt), { id: 'confirm_button', color: 'primary' });
            $('confirm_button').classList.add('disabled');
        }

        // then the rest of the enter, for everyone and for the active player
        $('rest_water_draw_num').innerHTML = 0;
        $('rest_psych_draw_num').innerHTML = 0;

        const portaledge = $('portaledge');
        $('rest_water_psych').style.display = 'block';

        if (this.bga.players.isCurrentPlayerActive()) {

            this.game.utils.enableSummitBetaTokens();
            const water_minus = $('rest_water_minus_click');
            const water_plus = $('rest_water_plus_click');
            const psych_minus = $('rest_psych_minus_click');
            const psych_plus = $('rest_psych_plus_click');
            const water_psych_clicks_arr = [water_minus, water_plus, psych_minus, psych_plus];

            // put counter in the titlebar
            const rest_num = ['2', '8'].includes(this.game.character_id) ? 6 : 5;
            this.game.statusBar.counter('draw_counter', `0/${rest_num}`);

            dojo.query('#rest_water_psych *').forEach(ele => { ele.style.display = 'block'; });
            water_minus.style.display = 'none';
            $('rest_water_minus_symbol').style.display = 'none';
            psych_minus.style.display = 'none';
            $('rest_psych_minus_symbol').style.display = 'none';
            water_psych_clicks_arr.forEach(ele => {
                ele.classList.add('cursor');
                const bound_handler = this.game.portaledge.onRestWaterPsych.bind(this.game.portaledge);
                ele.onclick = bound_handler;
                this.game.portaledge.resting_selection_handlers.push(ele);
            });

            this.game.portaledge.placeControls();
        }

        // Free Soloist & Phil
        const player_id = this.bga.players.getActivePlayerId();
        const active_character_id = this.game.gamedatas.player_names_and_colors[player_id]['character'];
        if (['2', '8'].includes(active_character_id)) { this.game.statusBar.setTitleHtml($('pagemaintitletext').innerHTML.replace('five', _('six'))); }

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

    onLeavingState() {
        for (let ele of this.game.portaledge.resting_selection_handlers) { ele.onclick = null; }
        this.game.portaledge.resting_selection_handlers = [];
        this.game.portaledge.unbindControls();
        this.game.portaledge.removeControls();
        this.game.portaledge.clearPicks();
        this.game.portaledge.rest_resources = 0;
        $('rest_water_psych').style.display = '';
        dojo.query('.rest_click').forEach(ele => { ele.style.display = ''; ele.classList.remove('cursor'); });
        dojo.query('.rest_minus').forEach(ele => { ele.style.display = ''; });
        dojo.query('.rest_plus').forEach(ele => { ele.style.display = ''; });
        dojo.query('.rest_draw_num').forEach(ele => { ele.style.display = ''; ele.innerHTML = 0; });
    }
}
