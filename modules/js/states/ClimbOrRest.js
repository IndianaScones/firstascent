// A player's turn in the Climb Phase, state 20 (P5.6 gate 2; DECISIONS.md, "P5.6: …", G2-3; MIGRATION_PLAN.md §3.2): the JS
// state class of climbOrRest, on Resting's pattern: the bar, the Pitches to choose from, the bail, the rest and the trade.
// Registered by name in Game's constructor. The framework calls onEnteringState and onLeavingState after the game's own: on
// a state change, on page load and on a client-side restore (BGA_PITFALLS.md, "Client", facts (d), (i), (j)).
//  - Re-entered by restoreActionBar: Undo Pitch, a token's Undo, the four any-time tokens' notifications, both Undo Trades
//    and confirmTrade.
//  - After a Risk It (risky_climb) the leave keeps the selection's classes on the page: the next states show and read them,
//    until the climb or riskReturnAssets.
//  - trade_handlers stays on the game: resetStateOnSummitBeta clears it too.
//  - No field named args: the framework writes the class's args on every enter (fact (l)).
// $, dojo and _ are globals, as in Utils.js.
export class ClimbOrRest {
    constructor(game, bga) {
        this.game = game;
        this.bga = bga;
        // the 3 cards given in a trade, from its first Confirm to its second (or Undo Trade)
        this.selected_cards = null;
    }

    onEnteringState(args) {
        // the action bar
        if (this.bga.players.isCurrentPlayerActive()) {
            if (args.available_pitches.length > 0) {
                this.game.statusBar.button(_('Confirm'), (evt) => this.game.onConfirmPitch(evt), { id: 'confirm_button', color: 'primary' });
                $('confirm_button').classList.add('disabled');
            } else {
                this.game.statusBar.button(_('Bail'), (evt) => this.onConfirmBail(evt), { id: 'confirm_button', color: 'primary' });
            }
            this.game.statusBar.button(_('Rest'), (evt) => this.onRest(evt), { id: 'rest_button', color: 'primary' });
            this.game.statusBar.button(_('Trade'), (evt) => this.onTrade(evt), { id: 'trade_button', color: 'primary' });
            if (!this.game.utils.tradeEnabled()) { $('trade_button').classList.add('disabled'); }
        }

        // then the rest of the enter, for everyone and for the active player
        if (args.round) {
            const current_round = $('round_tracker').innerHTML.slice(7);
            if (args.round != current_round) { this.game.utils.updateTitlebarAddon(args.round, 'round'); }
        }
        if (args.phase) {
            const current_phase = $('phase_tracker').innerHTML.slice(7);
            if (args.phase != current_phase) { this.game.utils.updateTitlebarAddon(args.phase, 'phase'); }
        }
        if (this.bga.players.isCurrentPlayerActive()) {

            this.game.utils.enableSummitBetaTokens();

            const available_pitches = args.available_pitches;
            this.game.ignore_types = [];
            if (available_pitches.length === 0) { // bailing
                const bail_pitch = args.bail_pitch;
                if (bail_pitch !== '0') { $(`pitch_${bail_pitch}_border`).classList.add('bailing_pitch'); }
                this.game.statusBar.message('bailing_message', _('No available<br>Pitches'))
            } else {
                for (let pitch_num of available_pitches) {
                    const border_ele = $(`pitch_${pitch_num}_border`);
                    const click_ele = $(`pitch_${pitch_num}_click`);
                    border_ele.classList.add('available_pitch');
                    click_ele.classList.add('cursor');
                    const bound_handler = this.game.onSelectPitch.bind(this.game);
                    click_ele.onclick = bound_handler;
                    this.game.pitch_handlers.push(click_ele);
                }
            }
            this.game.resources = this.game.utils.getCurrentPlayerResources();
        }
    }

    onLeavingState() {
        for (const ele of this.game.resource_handlers) { ele.onclick = null; }
        this.game.resource_handlers = [];
        for (const ele of this.game.pitch_handlers) { ele.onclick = null; }
        this.game.pitch_handlers = [];

        if (!this.game.risky_climb) {

            dojo.query('.selected_pitch').forEach(ele => { ele.classList.remove('selected_pitch'); });
            dojo.query('.selected_token').forEach(ele => { ele.classList.remove('selected_token'); });
            dojo.query('.selected_token_wrap').forEach(ele => { ele.classList.remove('selected_token_wrap'); });
            dojo.query('.available_pitch').forEach(ele => { ele.classList.remove('available_pitch'); })
            dojo.query('.asset.cursor').forEach(ele => {
                ele.classList.remove('cursor', 'selectable');
                ele.parentElement.classList.remove('selectable_wrap');
            });
            dojo.query('.permanent_asset.cursor').forEach(ele => { ele.classList.remove('cursor', 'selectable'); });
            dojo.query('.pitch_click').forEach(ele => { ele.classList.remove('cursor'); });
        }

        this.game.requirements_met = true;

        if (this.game.borrowed_rack_requirements) { delete this.game.borrowed_rack_requirements; }
        if (this.game.jumar_requirements) { delete this.game.jumar_requirements; }
        if (this.game.extra_water_requirements) { delete this.game.extra_water_requirements; }
        if (this.game.guidebook_requirements) {
            delete this.game.guidebook_requirements;
            delete this.game.guidebook_token;
            delete this.game.guidebook_type;
            delete this.game.border_removed;
        }
    }

    // ---- the bail, the rest, the trade ----

    onConfirmBail(evt) {
        dojo.stopEvent(evt);

        const player_id = this.bga.players.getCurrentPlayerId();
        this.game.utils.clicksOff('hard_off');
        this.bga.dialogs.confirmation('').then(confirmed => (confirmed ?
            () => {
                this.game.utils.clicksOn('hard_on');
                this.bga.actions.performAction('actConfirmBail');
            } :
            () => { this.game.utils.clicksOn('hard_on'); }
        )());
        const confirmation = document.querySelector('.standard_popin > .clear').firstElementChild;
        const msg_wrapper = document.createElement('div');
        msg_wrapper.id = 'msg_wrapper';
        confirmation.append(msg_wrapper);
        const msg = document.createElement('p');
        msg.classList.add('confirmation_msg');
        msg.innerHTML = _('You will lose<br>and won\'t gain any Assets during the next Rerack Phase');
        msg_wrapper.append(msg);
        msg.style.lineHeight = '3.6vmin';
        const buttons = msg_wrapper.previousElementSibling;
        buttons.style.marginTop = '3vmin';
        buttons.style.marginBottom = '-2vmin';
        // the water and psych icons in the text's flow, after "You will lose" (before the line break, or at the end
        // of a translation that has none), sized with the text (firstascent.css); vmin offsets moved with the frame
        const water_icon = document.createElement('span');
        water_icon.classList.add('water_psych', 'water');
        const psych_icon = document.createElement('span');
        psych_icon.classList.add('water_psych', 'psych');
        const line_break = msg.querySelector('br');
        if (line_break) { line_break.before(' ', water_icon, psych_icon); }
        else { msg.append(' ', water_icon, psych_icon); }
    }

    onRest(evt) {
        dojo.stopEvent(evt);

        dojo.query('#generalactions > .requirement_wrap').forEach(ele => { ele.remove(); });
        dojo.query('#requirements_message').forEach(ele => { ele.remove(); });
        dojo.query('.selected_pitch').forEach(ele => {
            ele.classList.remove('selected_pitch');
            ele.classList.add('available_pitch');
        });
        if (!$('confirm_button').classList.contains('disabled')) { $('confirm_button').classList.add('disabled'); }

        this.game.trifecta.reset();

        this.game.utils.clicksOff('hard_off');
        this.bga.dialogs.confirmation(_('You will not climb a Pitch this round.')).then(confirmed => (confirmed ?
            () => {
                this.game.utils.disableSummitBetaTokens();
                this.game.utils.clicksOn('hard_on');
                this.bga.actions.performAction('actRest');
            } :
            () => { this.game.utils.clicksOn('hard_on'); }
        )());
    }

    onTrade(evt) {
        dojo.stopEvent(evt);

        dojo.query('#generalactions > .requirement_wrap').forEach(ele => { ele.remove(); });
        dojo.query('#requirements_message').forEach(ele => { ele.remove(); });
        dojo.query('.selected_pitch').forEach(ele => {
            ele.classList.remove('selected_pitch');
            ele.classList.add('available_pitch');
        });
        for (const ele of this.game.resource_handlers) { ele.onclick = null; }
        this.game.resource_handlers = [];
        dojo.query('.selected_resource').forEach(ele => {
            ele.classList.remove('selected_resource');
            ele.parentElement.classList.remove('selected_resource_wrap');
        });
        dojo.query('.permanent_assets_wrapper > .selected_token').forEach(ele => {
            ele.classList.remove('selected_token', 'selectable', 'cursor');
        });
        this.game.unnecessary_requirements = 0;

        this.game.statusBar.clear();
        this.game.trifecta.reset();
        this.game.utils.updateTitlebar(_('You must choose 3 Assets of the same type'));

        const player_id = this.bga.players.getActivePlayerId();

        this.game.statusBar.button(_('Confirm'), (evt) => this.onConfirmTradeResources(evt), { id: 'confirm_button', color: 'primary' });
        $('confirm_button').classList.add('disabled');

        this.game.statusBar.button(_('Undo Trade'), dojo.hitch(this, function() {
            dojo.query('.selected_resource').forEach(ele => { ele.classList.remove('selected_resource'); });
            dojo.query('.selected_resource_wrap').forEach(ele => { ele.classList.remove('selected_resource_wrap'); });
            this.game.utils.clicksOn('pitches');
            for (const ele of this.game.trade_handlers) { ele.onclick = null; }
            this.game.trade_handlers = [];
            this.game.restoreActionBar();
            $('trade_button').classList.remove('disabled');
        }), { id: 'my_undo_button', color: 'alert' });

        // put counter in the titlebar
        this.game.statusBar.counter('draw_counter', '0/3');

        const available_types = this.game.utils.tradeEnabled();
        dojo.query('#assets_wrap .asset').forEach(ele => {
            const id = ele.id.slice(-3).replace(/^\D+/g, '');
            const type_arg = this.game.gamedatas.asset_identifier[id];
            const type = this.game.utils.getAssetType(type_arg);
            if (available_types.includes(type)) {
                ele.classList.add('cursor', 'selectable');
                ele.parentElement.classList.add('selectable_wrap');
                const bound_handler = this.onSelectTrade.bind(this);
                ele.onclick = bound_handler;
                this.game.trade_handlers.push(ele);
            }
        });
        this.game.utils.clicksOff('pitches');
    }

    onSelectTrade(evt) {
        dojo.stopEvent(evt);

        const asset_ele = evt.target;
        const id = asset_ele.id.slice(-3).replace(/^\D+/g, '');
        const type_arg = this.game.gamedatas.asset_identifier[id];
        const asset_type = this.game.utils.getAssetType(type_arg);
        const draw_counter = $('draw_counter');

        dojo.query('#bad_selection_message').forEach(ele => { ele.remove(); });

        if (asset_ele.classList.contains('selected_resource')) {
            asset_ele.classList.remove('selected_resource');
            asset_ele.parentElement.classList.remove('selected_resource_wrap');
            if ($('assets_wrap').querySelectorAll('.selected_resource').length === 0) {
                const available_types = this.game.utils.tradeEnabled();
                dojo.query('#assets_wrap .asset').forEach(ele => {
                    const id = ele.id.slice(-3).replace(/^\D+/g, '');
                    const type_arg = this.game.gamedatas.asset_identifier[id];
                    const type = this.game.utils.getAssetType(type_arg);
                    if (available_types.includes(type)) {
                        ele.classList.add('cursor', 'selectable');
                        ele.parentElement.classList.add('selectable_wrap');
                        const bound_handler = this.onSelectTrade.bind(this);
                        ele.onclick = bound_handler;
                        if (!this.game.trade_handlers.includes(ele)) {
                            this.game.trade_handlers.push(ele);
                        }
                    }
                });
            }
        }
        else {
            asset_ele.classList.add('selected_resource');
            asset_ele.parentElement.classList.add('selected_resource_wrap');
            dojo.query('#assets_wrap .asset').forEach(ele => {
                const id = ele.id.slice(-3).replace(/^\D+/g, '');
                const type_arg = this.game.gamedatas.asset_identifier[id];
                const type = this.game.utils.getAssetType(type_arg);
                if (type !== asset_type) {
                    ele.onclick = null;
                    ele.classList.remove('cursor', 'selectable');
                    ele.parentElement.classList.remove('selectable_wrap');
                    const ele_idx = this.game.trade_handlers.indexOf(ele);
                    if (ele_idx !== -1) {
                        this.game.trade_handlers.splice(ele_idx, 1);
                    }
                }
            });
        }

        const selected_cards = dojo.query('.selected_resource');
        let trade_requirements = selected_cards.length === 3 ? true : false;
        let trade_type = '';
        selected_cards.forEach(ele => {

            const id = ele.id.slice(-3).replace(/^\D+/g, '');
            const type_arg = this.game.gamedatas.asset_identifier[id];
            const asset_type = this.game.utils.getAssetType(type_arg);

            if (!trade_type) { trade_type = asset_type; }
            if (trade_type != asset_type) { trade_requirements = false; }
        });

        draw_counter.innerHTML = `${selected_cards.length}/3`;

        const confirm_button = $('confirm_button');
        if (trade_requirements && confirm_button.classList.contains('disabled')) {
            confirm_button.classList.remove('disabled');
            draw_counter.style.color = 'blue';
        } else if (!confirm_button.classList.contains('disabled')) {
            confirm_button.classList.add('disabled');
            draw_counter.style.color = '';
        }
    }

    async onConfirmTradeResources(evt) {
        dojo.stopEvent(evt);

        this.game.utils.clicksOff();
        for (const ele of this.game.trade_handlers) { ele.onclick = null; }
        this.game.trade_handlers = [];
        let cards_to_discard = [];
        let original_z_indices = [];
        const discard_pile = $('asset_discard');

        this.selected_cards = dojo.query('.selected_resource');
        dojo.query('#assets_wrap .asset').forEach(ele => {
            ele.classList.remove('cursor', 'selectable', 'selected_resource');
            ele.parentElement.classList.remove('selectable_wrap');
        });

        this.game.statusBar.clear();
        const draw_counter = $('draw_counter');
        if (draw_counter) { draw_counter.remove(); }

        this.selected_cards.forEach(ele => {

            const asset_id = ele.id.slice(-3).replace(/^\D+/g, '');
            original_z_indices.push([ele, ele.style.zIndex]);
            original_z_indices.push([ele.parentElement, ele.parentElement.style.zIndex]);
            ele.style.zIndex = '10';
            ele.parentElement.style.zIndex = '10';
            const origin_ele = ele.parentElement;
            discard_pile.append(ele);
            const destination_box = ele.getBoundingClientRect();
            const destination_width = destination_box.height; // account for rotation at destination
            const destination_height = destination_box.width;
            ele.style.setProperty('--dw', `${destination_width}px`);
            ele.style.setProperty('--dh', `${destination_height}px`);
            origin_ele.append(ele);
            const args = [ele, discard_pile, 3];
            cards_to_discard.push(this.game.utils.animationPromise.bind(null, ele, 'asset_hand_to_discard', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
        });

        this.game.utils.updateTitlebar(_('Discarding Asset/s'));
        Promise.all(cards_to_discard.map(func => { return func(); })).then( async () => {

            this.game.portaledge.portaledge_num = 1;

            this.game.portaledge.placeControls();

            this.game.utils.updateTitlebar(_('You must take 1 card from the Portaledge'));
            await this.game.portaledge.open();
            this.game.portaledge.listenOutside();

            this.game.statusBar.button(_('Confirm'), (evt) => this.onConfirmTrade(evt), { id: 'confirm_button', color: 'primary' });
            $('confirm_button').classList.add('disabled');
            this.game.statusBar.button(_('Undo Trade'), dojo.hitch(this, async function() {
                dojo.query('.selected_resource').forEach(ele => { ele.classList.remove('selected_resource'); });
                dojo.query('.selected_resource_wrap').forEach(ele => { ele.classList.remove('selected_resource_wrap'); });
                dojo.query('.pitch_click').forEach(ele => { ele.style.display = 'block'; });
                const selected_ids = this.selected_cards.map(ele => ele.id.slice(-3).replace(/^\D+/g, ''));
                const hand_slots = this.game.utils.resizeHand('asset', selected_ids);
                selected_ids.forEach(id => {
                    $(`hand_asset_${hand_slots[id]}`).append($(`asset_card_${id}`));
                });
                this.selected_cards = null;
                this.game.portaledge.portaledge_num = null;
                this.game.portaledge.unbindControls();
                await this.game.portaledge.close(); // and the pick: a later rest would send it
                this.game.restoreActionBar();
                $('trade_button').classList.remove('disabled');
                this.game.utils.clicksOn();
            }), { id: 'my_undo_button', color: 'alert' });

            this.game.statusBar.counter('draw_counter', '0/1');
        });
    }

    onConfirmTrade(evt) {
        dojo.stopEvent(evt);

        this.game.portaledge.portaledge_num = null;

        const portaledge_to_draw = ['gear', 'face', 'crack', 'slab'][this.game.portaledge.readPicks().indexOf(1)] || '';
        this.game.portaledge.clearPicks();

        const traded_resources = [];
        this.selected_cards.forEach(ele => {
            const id = ele.id.slice(-3).replace(/^\D+/g, '');
            traded_resources.push(id);
        });
        this.selected_cards = null;

        this.game.utils.clicksOn();
        this.game.utils.clicksOn('pitches');

        this.bga.actions.performAction('actConfirmTrade', {
            traded_resources : traded_resources,
            portaledge_to_draw : portaledge_to_draw
        });
    }
}
