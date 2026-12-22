// The Portaledge's notifications (P5.4 gate 2; MIGRATION_PLAN.md §3.2, Phase P5): a trade, an automatic draw (Climbing
// Cards that give one), the players' own draws (a rest, a Climbing Card, Bomber Anchor) and card 49, merged per type in
// P5.4 gate 1 (the private copies' args merged into args). The registrations stay in Game.setupNotifications, in the
// promise form. One instance, made in Game's constructor, kept as this.portaledgeNotifications.
//  - The pattern: the model writes (gamedatas) in the handler, the DOM through the component (components/Portaledge.js:
//    the popup, the draws and the refill).
//  - Not here: the handlers of cards 15 and 24 and of the choice of a Climbing Card (P5.8), and cleanUpClimbOrRest.
// $, dojo and _ are globals, as in Utils.js.
export class PortaledgeNotifications {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    // confirmTrade (P5.4): the trader's body in the trader's tab, the other players' body elsewhere
    confirmTrade(notif) {
        if (notif.args.player_id == this.bga.players.getCurrentPlayerId()) { return this.confirmTradePrivate(notif); }
        return this.confirmTradePublic(notif);
    }

    async confirmTradePublic(notif) {

        const player_id = this.bga.players.getActivePlayerId();
        const discard_arr = notif.args.discard_arr;
        const drawn_type = notif.args.drawn_type;
        const hand_count = notif.args.hand_count;
        const last_card = notif.args.last_card;
        const refill_portaledge = notif.args.refill_portaledge;

        this.game.asset_discard = notif.args.asset_discard;
        this.game.model.setPortaledgeCounts(notif.args.portaledge_counts);
        this.game.gamedatas.asset_discard_top_card = notif.args.asset_discard_top_card;

        let display_anims = [];
        let discard_anims = [];

        if (this.game.utils.shouldAnimate()) {

            $('asset_deck_draw').style.display = 'flex';
            let i = discard_arr.length;
            for (const card of discard_arr) {

                const id = card[0];
                const type_arg = card[1];
                const asset = this.game.gamedatas.asset_cards[type_arg];
                const card_ele = dojo.place(this.bga.gameui.format_block('jstpl_asset_card', {
                    CARD_ID : id,
                    EXTRA_CLASSES : '',
                    acX : asset.x_y[0],
                    acY : asset.x_y[1],
                }), `hand_counter_${player_id}`);
                const deck_draw_slot = $(`deck_draw_${i}`);
                deck_draw_slot.append(card_ele);
                const new_width = card_ele.getBoundingClientRect().width;
                const new_height = card_ele.getBoundingClientRect().height;
                $(`hand_counter_${player_id}`).append(card_ele);
                card_ele.style.setProperty('--dw', new_width);
                card_ele.style.setProperty('--dh', new_height);
                let args = [card_ele, deck_draw_slot, null, false, true];
                i--;

                display_anims.push(this.game.utils.animationPromise.bind(null, card_ele, 'asset_counter_to_display', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
                if ($('ebd-body').classList.contains('mobile_version') && this.game.utils.shouldAnimate()) { $('asset_deck_draw').style.zIndex = '1053'; }
                args = [card_ele, $('asset_discard'), 3];
                discard_anims.push(this.game.utils.animationPromise.bind(null, card_ele, 'asset_display_to_discard', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
            }

            this.game.utils.updateTitlebar(_('Discarding Asset/s'));
            await Promise.all(display_anims.map(func => { return func(); }));

            await new Promise(resolve => setTimeout(resolve, 1000));

            await Promise.all(discard_anims.map(func => { return func(); }));

            let asset_types = {'gear' : 0, 'face' : 0, 'crack' : 0, 'slab' : 0}
            asset_types[drawn_type] = 1;

            await this.game.portaledge.drawOpponent(player_id, asset_types, true, hand_count, null, false, 0, 0, last_card, refill_portaledge);

            this.game.utils.handCount(player_id, hand_count);
            this.game.restoreActionBar();
            if ($('ebd-body').classList.contains('mobile_version')) { $('asset_deck_draw').style.zIndex = ''; }
        }

        else { //shouldn't animate

            const last_discard = discard_arr[discard_arr.length-1];
            const id = last_discard[0];
            const type_arg = last_discard[1];
            const asset = this.game.gamedatas.asset_cards[type_arg];
            dojo.place(this.bga.gameui.format_block('jstpl_asset_card', {
                CARD_ID : id,
                EXTRA_CLASSES : '',
                acX : asset.x_y[0],
                acY : asset.x_y[1],
            }), $('asset_discard'));
            this.game.portaledge.renderStacks();

            this.game.utils.handCount(player_id, hand_count);
            this.game.restoreActionBar();
        }
    }

    async confirmTradePrivate(notif) {

        const player_resources = notif.args.player_resources;
        const discard_arr = notif.args.discard_arr;
        const drawn_id = notif.args.drawn_id;
        const drawn_type_arg = notif.args.drawn_type_arg;
        const hand_count = notif.args.hand_count;
        this.game.gamedatas.hand_assets = notif.args.hand_assets;
        const last_card = notif.args.last_card;
        const refill_portaledge = notif.args.refill_portaledge;

        this.game.asset_discard = notif.args.asset_discard;
        this.game.model.setPortaledgeCounts(notif.args.portaledge_counts);
        this.game.gamedatas.asset_discard_top_card = notif.args.asset_discard_top_card;

        dojo.query('.selected_resource_wrap').forEach(ele => { ele.classList.remove('selected_resource_wrap'); });
        this.game.utils.resizeHand();
        await this.game.portaledge.draw(this.bga.players.getCurrentPlayerId(), [drawn_type_arg], [drawn_id], false, hand_count, null, false, 0, 0, last_card, refill_portaledge, player_resources);
        this.game.utils.cleanAssetDiscardPile();

        this.game.utils.updatePlayerResources(this.bga.players.getCurrentPlayerId(), player_resources);
        this.game.utils.handCount(this.bga.players.getCurrentPlayerId(), hand_count);

        this.game.restoreActionBar();
        dojo.query('.pitch_click').forEach(ele => { ele.style.display = 'block'; });
    }

    // automaticPortaledge (P5.4): the drawer's body in the drawer's tab, the other players' body elsewhere
    automaticPortaledge(notif) {
        if (notif.args.player_id == this.bga.players.getCurrentPlayerId()) { return this.yourAutomaticPortaledge(notif); }
        return this.automaticPortaledgeOpponent(notif);
    }

    async automaticPortaledgeOpponent(notif) {

        this.game.asset_discard = notif.args.asset_discard;
        this.game.model.setPortaledgeCounts(notif.args.portaledge_counts);
        this.game.asset_discard_top_card = notif.args.asset_discard_top_card;

        const player_id = notif.args.player_id;
        const hand_count = notif.args.hand_count;
        const last_card = notif.args.last_card;
        const refill_portaledge = notif.args.refill_portaledge;
        const portaledge_type = notif.args.portaledge_type;
        await this.game.portaledge.drawOpponent(player_id, {[portaledge_type]: 1}, true, hand_count, null, false, 0, 0, last_card, refill_portaledge);
        if ($('climbing_discard_straightened').firstElementChild) {
            await this.game.utils.discardClimbingCard();
        }
    }

    async yourAutomaticPortaledge(notif) {

        this.game.asset_discard = notif.args.asset_discard;
        this.game.model.setPortaledgeCounts(notif.args.portaledge_counts);
        this.game.asset_discard_top_card = notif.args.asset_discard_top_card;
        this.game.gamedatas.player_token_tracker = notif.args.player_token_tracker;

        const player_id = notif.args.player_id;
        const hand_count = notif.args.hand_count;
        const last_card = notif.args.last_card;
        const refill_portaledge = notif.args.refill_portaledge;
        const player_resources = notif.args.player_resources;
        const type_arg = notif.args.portaledge_type_arg;
        const id = notif.args.portaledge_draw.id;
        this.game.gamedatas.hand_assets = notif.args.hand_assets;
        await this.game.portaledge.draw(player_id, [type_arg], [id], true, hand_count, null, false, 0, 0, last_card, refill_portaledge, player_resources);
        if ($('climbing_discard_straightened').firstElementChild) {
            await this.game.utils.discardClimbingCard();
        }
    }

    // confirmPortaledge (P5.4): the drawer's body in the drawer's tab, the other players' body elsewhere
    confirmPortaledge(notif) {
        if (notif.args.player_id == this.bga.players.getCurrentPlayerId()) { return this.confirmYourPortaledge(notif); }
        return this.confirmPortaledgeOpponent(notif);
    }

    async confirmPortaledgeOpponent(notif) {

        const player_id = notif.args.player_id;
        const asset_types = notif.args.asset_types;
        const climbing_card_info = notif.args.climbing_card_info;
        const hand_count = notif.args.hand_count;
        const water = notif.args.water;
        const psych = notif.args.psych;
        const last_card = notif.args.last_card;
        const refill_portaledge = notif.args.refill_portaledge;
        this.game.asset_discard = notif.args.asset_discard;
        this.game.model.setPortaledgeCounts(notif.args.portaledge_counts);
        this.game.gamedatas.asset_discard_top_card = notif.args.asset_discard_top_card;
        const bomber_anchor = notif.args.bomber_anchor;

        await this.game.portaledge.drawOpponent(player_id, asset_types, false, hand_count, climbing_card_info, false, water, psych, last_card, refill_portaledge, bomber_anchor);

        this.game.utils.updatePlayerResources(player_id, notif.args.player_water_psych);

        const climbing_div = dojo.query('#climbing_discard_straightened')[0].firstElementChild;
        const destination = $('climbing_discard_90');
        if (climbing_div && !notif.args.bomber_anchor) {

            if (this.game.utils.shouldAnimate() && !climbing_card_info.hasOwnProperty('portaledge_all')) {
                await this.game.utils.discardClimbingCard();

            } else if (this.game.utils.shouldAnimate() && climbing_card_info.hasOwnProperty('portaledge_all')
                    && climbing_card_info.finished_portaledge.length+1 == Object.keys(this.game.gamedatas.players).length) {
                await this.game.utils.discardClimbingCard();

            } else { // shouldn't animate
                destination.append(climbing_div);
                climbing_div.classList.remove('drawn_climbing');
            }
            this.game.utils.cleanClimbingDiscardPile();
        }
    }

    async confirmYourPortaledge(notif) {

        const player_id = notif.args.player_id;
        const asset_ids = notif.args.new_asset_ids;
        const asset_type_args = notif.args.new_asset_type_args;
        const climbing_card_info = notif.args.climbing_card_info;
        const hand_count = notif.args.hand_count;
        const water = notif.args.water;
        const psych = notif.args.psych;
        const last_card = notif.args.last_card;
        const refill_portaledge = notif.args.refill_portaledge;
        this.game.asset_discard = notif.args.asset_discard;
        this.game.model.setPortaledgeCounts(notif.args.portaledge_counts);
        this.game.gamedatas.asset_discard_top_card = notif.args.asset_discard_top_card;
        const player_resources = notif.args.player_resources;
        this.game.gamedatas.player_token_tracker = notif.args.player_token_tracker;

        this.game.gamedatas.hand_assets = notif.args.hand_assets;
        await this.game.portaledge.draw(player_id, asset_type_args, asset_ids, false, hand_count, climbing_card_info, false, water, psych, last_card, refill_portaledge, player_resources);

        const climbing_div = dojo.query('#climbing_discard_straightened')[0].firstElementChild;
        const destination = $('climbing_discard_90');
        if (climbing_div && !notif.args.bomber_anchor) {

            if (this.game.utils.shouldAnimate() && !climbing_card_info.hasOwnProperty('portaledge_all')) {
                await this.game.utils.discardClimbingCard();

            } else if (this.game.utils.shouldAnimate() && climbing_card_info.hasOwnProperty('portaledge_all')
                    && climbing_card_info.finished_portaledge.length+1 == Object.keys(this.game.gamedatas.players).length) {
                await this.game.utils.discardClimbingCard();

            } else { // shouldn't animate
                destination.append(climbing_div);
                climbing_div.classList.remove('drawn_climbing');
            }
            this.game.utils.cleanClimbingDiscardPile();
        }
    }

    // shareEffect (P5.4, card 49): the private body in the climber's and the chosen opponent's tabs, the public body elsewhere
    shareEffect(notif) {
        if (notif.args.player_id == this.bga.players.getCurrentPlayerId() || notif.args.opponent_id == this.bga.players.getCurrentPlayerId()) { return this.shareEffectPrivate(notif); }
        return this.shareEffectPublic(notif);
    }

    async shareEffectPrivate(notif) {

        const player_id = notif.args.player_id;
        const opponent_id = notif.args.opponent_id;
        this.game.asset_discard = notif.args.asset_discard;
        this.game.model.setPortaledgeCounts(notif.args.portaledge_counts);
        this.game.gamedatas.asset_discard_top_card = notif.args.asset_discard_top_card;
        this.game.gamedatas.player_token_tracker = notif.args.player_token_tracker;

        if (notif.args.climbing_card_type_arg == '49') {

            const last_card = notif.args.last_card;
            const refill_portaledge = notif.args.refill_portaledge;
            const player_resources = notif.args.player_resources;

            if (!notif.args.jesus_party) { this.game.utils.updateWaterPsych(player_id, 0, -1); }
            await this.game.utils.updateWaterPsych(opponent_id, 0, -1);

            const type_arg = notif.args.portaledge_type_arg;
            const id = notif.args.portaledge_id;
            const hand_count_player = notif.args.hand_count_player;
            const hand_count_opponent = notif.args.hand_count_opponent;

            this.game.gamedatas.hand_assets = notif.args.hand_assets;
            if (player_id == this.bga.players.getCurrentPlayerId()) {
                this.game.portaledge.drawOpponent(opponent_id, {['gear']: 1}, true, hand_count_opponent, null, true, 0, 0, last_card, refill_portaledge);
                await this.game.portaledge.draw(player_id, [type_arg], [id], true, hand_count_player, null, true, 0, 0, last_card, refill_portaledge, player_resources);
            } else if (opponent_id == this.bga.players.getCurrentPlayerId()) {
                this.game.portaledge.drawOpponent(player_id, {['gear']: 1}, true, hand_count_player, null, true, 0, 0, last_card, refill_portaledge);
                await this.game.portaledge.draw(opponent_id, [type_arg], [id], true, hand_count_opponent, null, true, 0, 0, last_card, refill_portaledge, player_resources);
            }

            if (this.game.utils.shouldAnimate()) {
                await this.game.utils.discardClimbingCard();

            } else { // shouldn't animate
                const climbing_div = dojo.query('#climbing_discard_straightened')[0].firstElementChild;
                const destination = $('climbing_discard_90');
                destination.append(climbing_div);
                climbing_div.classList.remove('drawn_climbing');
            }
            this.game.utils.cleanClimbingDiscardPile();
        }
    }

    async shareEffectPublic(notif) {

        const player_id = notif.args.player_id;
        const opponent_id = notif.args.opponent_id;
        this.game.asset_discard = notif.args.asset_discard;
        this.game.model.setPortaledgeCounts(notif.args.portaledge_counts);
        this.game.gamedatas.asset_discard_top_card = notif.args.asset_discard_top_card;

        if (notif.args.climbing_card_type_arg == '49') {

            const last_card = notif.args.last_card;
            const refill_portaledge = notif.args.refill_portaledge;

            if (!notif.args.jesus_party) { this.game.utils.updateWaterPsych(player_id, 0, -1); }
            await this.game.utils.updateWaterPsych(opponent_id, 0, -1);

            const hand_count_player = notif.args.hand_count_player;
            const hand_count_opponent = notif.args.hand_count_opponent;
            this.game.portaledge.drawOpponent(player_id, {['gear']: 1}, true, hand_count_player, null, false, 0, 0, last_card, refill_portaledge);
            await this.game.portaledge.drawOpponent(opponent_id, {['gear']: 1}, true, hand_count_opponent, notif.args.climbing_card_info, false, 0, 0, last_card, refill_portaledge);

            if (this.game.utils.shouldAnimate()) {
                await this.game.utils.discardClimbingCard();

            } else { // shouldn't animate
                const climbing_div = dojo.query('#climbing_discard_straightened')[0].firstElementChild;
                const destination = $('climbing_discard_90');
                destination.append(climbing_div);
                climbing_div.classList.remove('drawn_climbing');
            }
            this.game.utils.cleanClimbingDiscardPile();
        }
    }
}
