// The drawing notifications (P5.3 gate 2; MIGRATION_PLAN.md §3.2, Phase P5): the draw, one notification since P5.3
// gate 1 (confirmAssets; the drawer's tab gets its private copy, with confirmYourAssets' args merged into args). The
// registration stays in Game.setupNotifications, in the promise form. One instance, made in Game's constructor, kept as
// this.drawingNotifications.
//  - The pattern: the model writes (gamedatas) in the handler, the DOM through the components (components/Spread.js:
//    the reshuffle and the refill; components/Hand.js, through Utils.resizeHand). The drawing animations (the deck to
//    the display, the display to the hand or the counter) stay here.
//  - Still here, for their own slices: the Simul Climb branches (P5.9).
// $, dojo and _ are globals, as in Utils.js.
export class DrawingNotifications {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    // confirmAssets, in the promise form: the drawer's body in the drawer's tab, the other players' body elsewhere
    async confirmAssets(notif) {
        if (notif.args.player_id == this.bga.players.getCurrentPlayerId()) { return await this.confirmYourAssets(notif); }
        return await this.confirmOpponentAssets(notif);
    }

    // another player's draw (and a spectator's page)
    async confirmOpponentAssets(notif) {

        if (notif.args.simul_climb && $('show_hide_card_button') && $('show_hide_card_button').classList.contains('shown')) {
            $('show_hide_card_button').click();
        }

        if (notif.args.deck_reshuffle) { await this.game.spread.deckReshuffle(); }

        const player_id = notif.args.player_id;
        const spread_ids = notif.args.spread_card_ids;
        const new_deck_assets = notif.args.deck_num;
        const new_spread_assets = spread_ids.length;
        this.game.model.setSpread(notif.args.new_spread);
        this.game.gamedatas.asset_discard_top_card = notif.args.asset_discard_top_card;
        this.game.asset_discard = notif.args.asset_discard;

        const drawCards = async () => {

            // draw cards from deck
            if (this.game.utils.shouldAnimate()) {

                let asset_deck_to_display = [];
                let asset_display_to_counter = [];
                const counter_div = $(`hand_counter_${player_id}`);
                $('asset_deck_draw').style.display = 'flex';
                $('spread_draw').style.display = 'flex';

                if ($('ebd-body').classList.contains('mobile_version')) { $('asset_deck_draw').style.zIndex = '1053'; }

                for (let i=1; i<=new_deck_assets; i++) {

                    dojo.place(`<div id="deck_temp_${i}" class="asset deck_temp"></div>`, 'asset_deck');
                    const deck_asset_div = $(`deck_temp_${i}`);
                    const deck_row = $(`deck_draw_${i}`);

                    let args = [deck_asset_div, deck_row, 2, 'straighten'];
                    asset_deck_to_display.push(this.game.utils.animationPromise.bind(null, deck_asset_div, 'asset_deck_to_display', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));

                    counter_div.append(deck_asset_div);
                    let new_width = deck_asset_div.getBoundingClientRect().width;
                    let new_height = deck_asset_div.getBoundingClientRect().height;
                    $('asset_deck').append(deck_asset_div);
                    deck_asset_div.style.setProperty('--dw', new_width);
                    deck_asset_div.style.setProperty('--dh', new_height);
                    args = [deck_asset_div, counter_div, null, false, true];
                    asset_display_to_counter.push(this.game.utils.animationPromise.bind(null, deck_asset_div, 'asset_display_to_counter', 'anim', this.game.utils.moveToNewParent(), true, false, ...args));
                }

                // draw cards from spread
                let i = 1;
                spread_ids.forEach((ele) => {

                    const spread_div = $(`asset_card_${ele}`);
                    const spread_slot = spread_div.parentElement;
                    const draw_slot = $(`spread_draw_${i}`);
                    i++;

                    let args = [spread_div, draw_slot, 2, 'straighten'];
                    asset_deck_to_display.push(this.game.utils.animationPromise.bind(null, spread_div, 'asset_deck_to_display', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));

                    counter_div.append(spread_div);
                    const new_width = spread_div.getBoundingClientRect().width;
                    const new_height = spread_div.getBoundingClientRect().height;
                    spread_slot.append(spread_div);
                    spread_div.style.setProperty('--dw', new_width);
                    spread_div.style.setProperty('--dh', new_height);
                    args = [spread_div, counter_div, null, false, true];
                    asset_display_to_counter.push(this.game.utils.animationPromise.bind(null, spread_div, 'asset_display_to_counter', 'anim', this.game.utils.moveToNewParent(), true, false, ...args));
                });

                this.game.utils.updateTitlebar(_('Revealing chosen Assets'));
                await Promise.all(asset_deck_to_display.map(func => { return func(); }));
                await new Promise(resolve => setTimeout(resolve, 1000));
                await Promise.all(asset_display_to_counter.map(func => { return func(); }));
                if ($('ebd-body').classList.contains('mobile_version')) { $('asset_deck_draw').style.zIndex = ''; }
                this.game.utils.handCount(player_id, notif.args.hand_count);
                $('asset_deck_draw').style.display = '';
                if (!this.game.risk_it) { $('spread_draw').style.display = ''; }

            } else { // shouldn't animate
                spread_ids.map((id) => {
                    const spread_div = $(`asset_card_${id}`);
                    spread_div.remove();
                });
                this.game.utils.handCount(player_id, notif.args.hand_count);
            }
        }
        await drawCards();

        await this.game.spread.refill(notif);

        if (notif.args.simul_climb) {

            const token_id = Object.keys(this.game.gamedatas.token_identifier).find(key => this.game.gamedatas.token_identifier[key] === '7');
            const token_ele = dojo.place(this.bga.gameui.format_block('jstpl_summit_beta', {
                TOKEN_ID : token_id,
                sbX : 200,
                sbY : 200,
            }), `hand_counter_${player_id}`);
            this.game.utils.summitBetaTooltip(token_ele.id, '7');
            $('token_display_1').append(token_ele);
            const width = token_ele.getBoundingClientRect().width;
            const height = token_ele.getBoundingClientRect().height;
            $(`hand_counter_${player_id}`).append(token_ele);
            token_ele.style.setProperty('--dw', width);
            token_ele.style.setProperty('--dh', height);

            if (this.game.utils.shouldAnimate()) {

                this.game.utils.updateTitlebar(_('Discarding Summit Beta token'));

                $('token_display').style.display = 'flex';

                let args = [token_ele, $('token_display_1'), null, false, true];
                await this.game.utils.animationPromise(token_ele, 'token_counter_to_display', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
                await (async function() { return new Promise(resolve => setTimeout(resolve, 1000)) })();
                args = [token_ele, $('summit_discard')];
                await this.game.utils.animationPromise(token_ele, 'token_display_to_discard', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
                $('token_display').style.display = '';
            }

            else { // shouldn't animate

                $('summit_discard').append(token_ele);
            }

            while ($('summit_discard').childElementCount > 1) { $('summit_discard').firstElementChild.remove(); }
            this.game.restoreActionBar();
        }
    }

    // the current player's own draw
    async confirmYourAssets(notif) {
        this.game.utils.clicksOff();
        this.game.utils.disableSummitBetaTokens();

        if (notif.args.simul_climb) { 
            if ($('show_hide_card_button') && $('show_hide_card_button').classList.contains('shown')) { $('show_hide_card_button').click(); }
            this.game.statusBar.clear();
        }

        if (notif.args.deck_reshuffle) { await this.game.spread.deckReshuffle(); }

        const card_num = dojo.query('#assets_wrap .asset').length;
        const token_num = dojo.query('#assets_wrap .summit_beta').length;
        const new_deck_assets = notif.args.deck_num;
        const spread_ids = notif.args.spread_card_ids;
        this.game.model.setSpread(notif.args.new_spread);
        this.game.gamedatas.asset_discard_top_card = notif.args.asset_discard_top_card;
        this.game.asset_discard = notif.args.asset_discard;
        const new_spread_assets = spread_ids.length;
        const new_cards = new_deck_assets + new_spread_assets;
        const new_card_slots = this.game.utils.resizeHand('asset', notif.args.new_cards);
        const player_id = notif.args.player_id;
        const deck_assets = notif.args.deck_assets_arr;
        this.game.gamedatas.player_token_tracker = notif.args.player_token_tracker;

        if ($('asset_deck').classList.contains('selectable')) {
            $('asset_deck').classList.remove('selectable');
            if ($('draw_num')) { $('draw_num').remove(); }
            $('minus_one').remove();
            $('plus_one').remove();
        }

        dojo.query('#the_spread .spread').forEach((ele) => {
            if (ele.firstElementChild) { ele.firstElementChild.classList.remove('selectable', 'selected_asset'); }
        });

        const drawCards = async () => {

            // the drawer's hand, from the payload's post-state
            this.game.gamedatas.hand_assets = notif.args.hand_assets;

            // draw cards from deck
            let cards_for_hand = [];
            for (let i=1; i<=new_deck_assets; i++) {
                const id = deck_assets[i-1].id;
                const type = deck_assets[i-1].type_arg;
                const asset = this.game.gamedatas.asset_cards[type];
                const hand_slot = $(`hand_asset_${new_card_slots[id]}`);
                cards_for_hand.push([this.bga.gameui.format_block('jstpl_asset_card', {
                                            CARD_ID : id,
                                            EXTRA_CLASSES : '',
                                            acX : asset.x_y[0],
                                            acY : asset.x_y[1],
                                        }), hand_slot]);
            }
            let i = 1;
            spread_ids.forEach((id) => {
                const spread_div = $(`asset_card_${id}`);
                const hand_slot = $(`hand_asset_${new_card_slots[id]}`);
                cards_for_hand.push([spread_div, hand_slot]);
                i++;
            });

            if (this.game.utils.shouldAnimate()) {

                let asset_deck_to_display = [];
                let cards_to_place = [];
                let asset_display_to_hand = [];
                $('asset_deck_draw').style.display = 'flex';
                $('spread_draw').style.display = 'flex';

                for (let i=1; i<=new_deck_assets; i++) {
                    const id = deck_assets[i-1].id;
                    const type = deck_assets[i-1].type_arg;
                    const asset = this.game.gamedatas.asset_cards[type];
                    const deck_row = $(`deck_draw_${i}`);
                    const deck_asset_div = dojo.place(this.bga.gameui.format_block('jstpl_flip_card', {
                        card_id : id,
                        extra_classes : '',
                        back_type : 'asset asset_back_for_flip',
                        front_type : 'asset',
                        cX : asset.x_y[0],
                        cY : asset.x_y[1],
                    }), 'asset_deck');

                    let args = [deck_asset_div, deck_row, 2, 'straighten'];
                    asset_deck_to_display.push(this.game.utils.animationPromise.bind(null, deck_asset_div.firstElementChild, 'flip_transform', 'anim', null, false, true));
                    asset_deck_to_display.push(this.game.utils.animationPromise.bind(null, deck_asset_div, 'asset_deck_to_display', 'anim', this.game.utils.moveToNewParent(), true, false, ...args));

                    cards_to_place.push([this.bga.gameui.format_block('jstpl_asset_card', {
                                            CARD_ID : id,
                                            EXTRA_CLASSES : '',
                                            acX : asset.x_y[0],
                                            acY : asset.x_y[1],
                                        }), deck_row]);
                }


                // draw cards from spread
                let i = 1;
                spread_ids.forEach((id) => {

                    const spread_div = $(`asset_card_${id}`);
                    const spread_slot = spread_div.parentElement;
                    const draw_slot = $(`spread_draw_${spread_ids.length-i+1}`);
                    const hand_slot = $(`hand_asset_${new_card_slots[id]}`);
                    i++;

                    let args = [spread_div, draw_slot, 2, 'straighten'];
                    asset_deck_to_display.push(this.game.utils.animationPromise.bind(null, spread_div, 'asset_deck_to_display', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));

                    args = [spread_div, hand_slot];
                    this.game.utils.assetDisplayToHandCalc(spread_div, hand_slot);
                    asset_display_to_hand.push(this.game.utils.animationPromise.bind(null, spread_div, 'asset_display_to_hand', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
                });

                this.game.utils.updateTitlebar(_('Revealing chosen Assets'));
                await Promise.all(asset_deck_to_display.map(func => { return func(); }));
                cards_to_place.map((card) => {
                    const card_ele = dojo.place(card[0], card[1]);
                    const card_id = card_ele.id.slice(-3).replace(/^\D+/g, '');
                    const card_type = this.game.gamedatas.asset_identifier[card_id];
                    this.game.utils.assetTooltip(card_ele.id, card_type);
                });
                await new Promise(resolve => setTimeout(resolve, 1000));
                for (let arr of deck_assets) {
                    const id = arr.id;
                    const card = $(`asset_card_${id}`);
                    const hand_slot = $(`hand_asset_${new_card_slots[id]}`);

                    const args = [card, hand_slot];
                    this.game.utils.assetDisplayToHandCalc(card, hand_slot);
                    asset_display_to_hand.push(this.game.utils.animationPromise.bind(null, card, 'asset_display_to_hand', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
                }
                await Promise.all(asset_display_to_hand.map(func => { return func(); }));
                $('asset_deck_draw').style.display = '';
                if (!this.game.risk_it) { $('spread_draw').style.display = ''; }
                dojo.query('.hand_asset_wrap .asset').forEach(ele => { ele.classList.remove('spread_asset', 'cursor'); })
            } else { // shouldn't animate
                cards_for_hand.map((card) => {
                    const card_ele = dojo.place(card[0], card[1]);
                    const card_id = card_ele.id.slice(-3).replace(/^\D+/g, '');
                    const card_type = this.game.gamedatas.asset_identifier[card_id];
                    this.game.utils.assetTooltip(card_ele.id, card_type);
                });
            }
        }
        await drawCards();

        // check if the trade button should be enabled
        // (after a Summit Beta token it's gone until onUndoSummitBeta restores the action bar, which recreates it)
        if (this.game.gamedatas.gamestate.name === 'climbOrRest' && $('trade_button') && $('trade_button').classList.contains('disabled')) {
            if (this.game.utils.tradeEnabled()) { $('trade_button').classList.remove('disabled'); }
        }

        this.game.utils.updatePlayerResources(player_id, notif.args.player_resources);
        this.game.utils.handCount(player_id, notif.args.hand_count);

        await this.game.spread.refill(notif);

        if (notif.args.simul_climb) {

            const token_id = Object.keys(this.game.gamedatas.token_identifier).find(id => this.game.gamedatas.token_identifier[id] === '7');
            const token_ele = $(`summit_beta_${token_id}`);
            const token_wrapper = token_ele.parentElement;
            token_ele.classList.remove('selected_token');
            token_ele.parentElement.classList.remove('selected_token_wrap');
            token_ele.firstElementChild.classList.remove('click', 'cursor', 'selectable_token');

            if (this.game.utils.shouldAnimate()) {

                const args = [token_ele, $('summit_discard'), null, false, true];
                this.game.utils.updateTitlebar(_('Discarding Summit Beta token'));
                await this.game.utils.animationPromise(token_ele, 'token_hand_to_discard', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
            }

            else { // shouldn't animate

                $('summit_discard').append(token_ele);
            }

            for (const ele of this.game.asset_handlers) { ele.onclick = null; }
            this.game.asset_handlers = [];
            dojo.query('.cursor').forEach(ele => { if (!ele.classList.contains('summit_beta_click')) { ele.classList.remove('cursor'); }});

            const deck_classes = $('asset_deck').classList;
            if (deck_classes.contains('draw')) {
                deck_classes.remove(deck_classes[deck_classes.length-1]); // Number
                deck_classes.remove('draw'); // 'draw'
            }

            token_wrapper.remove();
            while ($('summit_discard').childElementCount > 1) { $('summit_discard').firstElementChild.remove(); }
            this.game.onUndoSummitBeta();           
        }

        this.game.utils.clicksOn();
    }
}
