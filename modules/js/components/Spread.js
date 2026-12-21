// The Spread (P5.3 gate 2; MIGRATION_PLAN.md §3.2, Phase P5): the asset deck, the discard pile and its top card, The
// Spread's four slots and their cards, and the deck's reshuffle. One instance, made in Game's constructor, kept as
// this.spread; it keeps no DOM references between calls (an undo re-runs setup, not the constructor).
//  - The client's copy of the discard pile (game.asset_discard) stays on the game: the payload handlers of other slices
//    write it.
// $, dojo and _ are globals, as in Utils.js.
export class Spread {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    // setup: the deck, the discard pile and its top card, the Spread's slots and the cards on them
    setup(gamedatas) {
        // place asset deck and discard

        let asset_deck_coords;
        if (this.game.player_count <= 3) { asset_deck_coords = [-0.3, 90.6]; } // Desert board
        else { asset_deck_coords = [0.5, 89.85]; }                       // Forest board
        const asset_deck = dojo.place(this.bga.gameui.format_block('jstpl_asset_deck', {
            asset_deckX : asset_deck_coords[0],
            asset_deckY : asset_deck_coords[1]
        }), 'board', 5);
        this.bga.gameui.addTooltipHtml(asset_deck.id, _('Asset deck'), 500);

        let asset_discard_coords;
        if (this.game.player_count <= 3) { asset_discard_coords = [0, 80.1]; } // Desert board
        else { asset_discard_coords = [0.5, 79.6]; }                      // Forest board
        dojo.place(`<div id="asset_discard" style="top: ${asset_discard_coords[0]}%; left: ${asset_discard_coords[1]}%;"></div>`, 'board', 6);

        if (gamedatas.asset_discard_top_card) {
            const asset_card_type_arg = gamedatas.asset_discard_top_card.type_arg;
            const asset_card = gamedatas.asset_cards[asset_card_type_arg];
            const discard_top_card = dojo.place(this.bga.gameui.format_block('jstpl_asset_card', {
                CARD_ID : gamedatas.asset_discard_top_card.id,
                EXTRA_CLASSES : '',
                acX : asset_card.x_y[0],
                acY : asset_card.x_y[1],
            }), 'asset_discard');
            this.game.utils.assetTooltip(discard_top_card.id, asset_card_type_arg);
        }

        // place spread slots

        let spread_coords;
        if (this.game.player_count <= 3) {
            spread_coords = [ [10.8, 90.43], [21.5, 90.43], [32.2, 90.43], [42.9, 90.43] ]; // Desert board
        } else {spread_coords = [ [11.1, 89.86], [21.71, 89.86], [32.3, 89.86], [42.93, 89.86] ];}    // Forest board
        for (let i=0; i<=3; i++) {
            dojo.place(this.bga.gameui.format_block('jstpl_spread_slot', {
                SLOT_NUM : i+1,
                spreadX : spread_coords[i][0],
                spreadY : spread_coords[i][1]
            }), 'the_spread');
        }

        // place spread cards on slots

        const spread_cards = Object.values(gamedatas.spread);

        for (let i=0; i<=3; i++) {

            const card_info = Object.values(spread_cards)[i];
            const card_id = card_info['card_id'];
            const card_type_arg = card_info['card_type_arg'];
            const card = gamedatas.asset_cards[card_type_arg];
            const slot_num = card_info['card_location_arg'];
            const spread_slot = `spread_slot${slot_num}`;

            if (card_id) {
                const x = card['x_y'][0];
                const y = card['x_y'][1];
                const card_ele = dojo.place(this.bga.gameui.format_block('jstpl_asset_card', {
                    CARD_ID : card_id,
                    EXTRA_CLASSES : 'spread_asset',
                    acX : x,
                    acY : y,
                }), spread_slot);
                this.game.utils.assetTooltip(card_ele.id, card_type_arg);
            }
        }
    }

    // the asset deck's reshuffle (deck_reshuffle in the draw's payload): the discard pile shuffled back into the deck
    async deckReshuffle() {

        this.game.utils.updateTitlebar(_('Shuffling the Asset Deck'));

        const deck = $('asset_deck');
        const discard = $('asset_discard');
        const discard_top = discard.firstElementChild;

        // the animated branch starts from the page's top card: with none (a debug change without a notification, a
        // replay), the pile is emptied as in a tab that doesn't animate
        if (this.game.utils.shouldAnimate() && discard_top) {

            const discard_top_id = discard_top.id.slice(-3).replace(/^\D+/g, '');
            const discard_top_type_arg = this.game.gamedatas.asset_identifier[discard_top_id];
            const discard_top_asset = this.game.gamedatas.asset_cards[discard_top_type_arg];

            discard_top.remove();
            const flip_card = dojo.place(this.game.bga.gameui.format_block('jstpl_flip_card', {
                card_id : discard_top_id,
                extra_classes : '',
                back_type : 'asset asset_back_for_flip',
                front_type : 'asset',
                cX : discard_top_asset.x_y[0],
                cY : discard_top_asset.x_y[1],
            }), discard);
            flip_card.firstElementChild.style.transform = 'rotateY(180deg)';

            await this.game.utils.animationPromise(flip_card.firstElementChild, 'unflip_transform', 'anim', null, false, true);
            flip_card.remove();

            for (let i=1; i<=7; i++) {

                const card_back_block = this.game.bga.gameui.format_block('jstpl_asset_card', {
                    CARD_ID : `temp_${i}`,
                    EXTRA_CLASSES : 'shuffle_back',
                    acX : 0,
                    acY : 0,
                });

                const card_back = dojo.place(card_back_block, discard);
                card_back.style.visibility = 'visible';
                card_back.style.position = 'absolute';
            }

            const shuffle_backs = dojo.query('.shuffle_back');
            let a_pair = Math.random() < 0.5;
            let b_pair = Math.random() < 0.5;
            let c_pair = Math.random() < 0.5;
            if (!a_pair && !b_pair && !c_pair) {
                const num = Math.floor(Math.random() * 3)
                switch (num) {
                    case 0: a_pair = true; break;
                    case 1: b_pair = true; break;
                    case 2: c_pair = true; break;
                }
            }

            discard.style.zIndex = '7';
            for (let i=0; i<=shuffle_backs.length-1; i++) {

                const card_back = shuffle_backs[i];
                const card_rect = card_back.getBoundingClientRect();
                let yTarget = card_rect.width / 2 + card_rect.width / 2 * Math.random();
                if (i === 5 || i === 6) {
                    yTarget = card_rect.width * 0.8;
                }
                if ([0, 2, 4, 6].includes(i)) { yTarget *= -1; }

                card_back.style.zIndex = `${i+1}`;
                card_back.style.setProperty('--yTarget', `${-yTarget}px`);
                card_back.style.setProperty('--z', `${i+1}`)

                switch (true) {

                    case i === 1 && a_pair: card_back.style.setProperty('--z', 2); break;
                    case i === 2 && a_pair: card_back.style.setProperty('--z', 1); break;
                    case i === 3 && b_pair: card_back.style.setProperty('--z', 4); break;
                    case i === 4 && b_pair: card_back.style.setProperty('--z', 3); break;
                    case i === 5: 			card_back.style.setProperty('--z', 6); break;
                    case i === 6: 			card_back.style.setProperty('--z', 5); break;
                }

                if ([0, 2, 4, 6].includes(i)) { this.game.utils.animationPromise(card_back, 'deck_reshuffle_L', 'anim', null, false, true); }
                else { this.game.utils.animationPromise(card_back, 'deck_reshuffle_R', 'anim', null, false, true); }

                await (async function() { return new Promise(resolve => setTimeout(resolve, 30)) })();

                if (i === 6) {
                    await (async function() { return new Promise(resolve => setTimeout(resolve, 1000)) })();
                    discard.innerHTML = '';
                    deck.style.zIndex = '1070';
                    const card_back = dojo.place(this.game.bga.gameui.format_block('jstpl_asset_card', {
                        CARD_ID : `temp_back`,
                        EXTRA_CLASSES : '',
                        acX : 0,
                        acY : 0,
                    }), discard);
                    const args = [card_back, deck, 2];
                    await this.game.utils.animationPromise(card_back, 'asset_discard_to_deck', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
                    await (async function() { return new Promise(resolve => setTimeout(resolve, 500)) })();
                    discard.style.zIndex = '';
                    deck.style.zIndex = '';
                }
            }
        }

        else { // shouldn't animate
            discard.innerHTML = '';
        }
    }

    // the refill after a draw: The Spread's empty slots from the deck, and a 4 of a kind replaced (monochrome)
    async refill(notif) {

        if (dojo.query('#the_spread .asset').length < 4) {
            let i = 0;
            const spread = dojo.query('#the_spread .spread');
            let flip_and_move = [];
            let cards_to_place = [];
            const monochrome = notif.args.monochrome;
            const empty_slots = 4 - dojo.query('#the_spread .asset').length;
            const spread_assets_arr = notif.args.spread_assets_arr;

            spread.forEach(ele => {
                if (ele.childElementCount === 0) {

                    const new_card = spread_assets_arr[i];
                    i++;
                    const id = new_card.id;
                    const type = new_card.type_arg;
                    const asset = this.game.gamedatas.asset_cards[type];

                    let deck_asset_div = null;
                    if (this.game.utils.shouldAnimate()) {
                        deck_asset_div = dojo.place(this.bga.gameui.format_block('jstpl_flip_card', {
                            card_id : id,
                            extra_classes : '',
                            back_type : 'asset asset_back_for_flip',
                            front_type : 'asset',
                            cX : asset.x_y[0],
                            cY : asset.x_y[1],
                        }), 'asset_deck');
                    }

                    cards_to_place.push([this.bga.gameui.format_block('jstpl_asset_card', {
                                            CARD_ID : id,
                                            EXTRA_CLASSES : 'spread_asset',
                                            acX : asset.x_y[0],
                                            acY : asset.x_y[1],
                                        }), ele]);

                    if (this.game.utils.shouldAnimate()) {
                        const args = [deck_asset_div, ele, 1];
                        flip_and_move.push(this.game.utils.animationPromise.bind(null, deck_asset_div.firstElementChild, 'flip_transform', 'anim', null, false, true));
                        flip_and_move.push(this.game.utils.animationPromise.bind(null, deck_asset_div, 'asset_deck_to_spread', 'anim', this.game.utils.moveToNewParent(), true, false, ...args));
                    }
                }
            });

            if (this.game.utils.shouldAnimate()) {

                this.game.utils.updateTitlebar(_('Refilling Spread'));

                await Promise.all(flip_and_move.map((func) => { return func(); }));

                    cards_to_place.map((card) => {
                        const card_ele = dojo.place(card[0], card[1]);
                        const card_id = card_ele.id.slice(-3).replace(/^\D+/g, '');
                        const card_type = this.game.gamedatas.asset_identifier[card_id];
                        this.game.utils.assetTooltip(card_ele.id, card_type);
                    });

                    const climbing_discard_straightened = $('climbing_discard_straightened');
                    if (notif.args.climbing_card && climbing_discard_straightened.firstElementChild) {
                        await this.game.utils.discardClimbingCard();
                    }

                    if (monochrome) { // if all 4 spread cards are of same type

                        const last_drawn_asset = notif.args.last_drawn_asset;
                        const last_asset_ele = $(`asset_card_${last_drawn_asset.id}`);
                        const last_slot = last_asset_ele.parentElement;
                        const discard_pile = $('asset_discard');
                        let args = [last_asset_ele, discard_pile, 5];
                        await this.game.utils.animationPromise(last_asset_ele, 'asset_spread_to_discard', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);

                        for (let i=empty_slots+1; i<=spread_assets_arr.length; i++) {

                            const new_card = spread_assets_arr[i-1];
                            const id = new_card.id;
                            const type = new_card.type_arg;
                            const asset = this.game.gamedatas.asset_cards[type];

                            let deck_asset_div = null;
                            if (this.game.utils.shouldAnimate()) {
                                deck_asset_div = dojo.place(this.bga.gameui.format_block('jstpl_flip_card', {
                                    card_id : id,
                                    extra_classes : '',
                                    back_type : 'asset asset_back_for_flip',
                                    front_type : 'asset',
                                    cX : asset.x_y[0],
                                    cY : asset.x_y[1],
                                }), 'asset_deck');
                            }

                            args = [deck_asset_div, last_slot, 1];
                            this.game.utils.animationPromise(deck_asset_div.firstElementChild, 'flip_transform', 'anim', null, false, true);
                            await this.game.utils.animationPromise(deck_asset_div, 'asset_deck_to_spread', 'anim', this.game.utils.moveToNewParent(), true, false, ...args);
                            const flipped_asset = dojo.place(this.bga.gameui.format_block('jstpl_asset_card', {
                                CARD_ID : id,
                                EXTRA_CLASSES : 'spread_asset',
                                acX : asset.x_y[0],
                                acY : asset.x_y[1],
                            }), last_slot);

                            if (i < spread_assets_arr.length) {
                                args = [flipped_asset, discard_pile, 5];
                                await this.game.utils.animationPromise(flipped_asset, 'asset_spread_to_discard', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
                            }
                        }
                    }

            } else { // shouldn't animate

                cards_to_place.map(card => {
                    const card_ele = dojo.place(card[0], card[1]);
                    const card_id = card_ele.id.slice(-3).replace(/^\D+/g, '');
                    const card_type = this.game.gamedatas.asset_identifier[card_id];
                    this.game.utils.assetTooltip(card_ele.id, card_type);
                });

                if (monochrome) {
                    const last_drawn_asset = notif.args.last_drawn_asset;
                    const last_asset_ele = $(`asset_card_${last_drawn_asset.id}`);
                    const last_slot = last_asset_ele.parentElement;
                    const discard_pile = $('asset_discard');
                    discard_pile.append(last_asset_ele);
                    // the replacements the animated branch moves to the discard pile, in its order: all but the last
                    for (let i=empty_slots+1; i<spread_assets_arr.length; i++) {
                        const removed = spread_assets_arr[i-1];
                        const removed_asset = this.game.gamedatas.asset_cards[removed.type_arg];
                        dojo.place(this.bga.gameui.format_block('jstpl_asset_card', {
                            CARD_ID : removed.id,
                            EXTRA_CLASSES : 'spread_asset',
                            acX : removed_asset.x_y[0],
                            acY : removed_asset.x_y[1],
                        }), discard_pile);
                    }
                    const last_replacement = spread_assets_arr[spread_assets_arr.length-1];
                    const last_type_arg = this.game.gamedatas.asset_identifier[last_replacement.id];
                    const last_asset = this.game.gamedatas.asset_cards[last_type_arg];
                    dojo.place(this.bga.gameui.format_block('jstpl_asset_card', {
                        CARD_ID : last_replacement.id,
                        EXTRA_CLASSES : 'spread_asset',
                        acX : last_asset.x_y[0],
                        acY : last_asset.x_y[1],
                    }), last_slot);
                }

                if (notif.args.climbing_card) {
                    const climbing_div = dojo.query('#climbing_discard_straightened')[0].firstElementChild;
                    const destination = $('climbing_discard_90');
                    destination.append(climbing_div);
                    climbing_div.classList.remove('drawn_climbing');
                    this.game.utils.cleanClimbingDiscardPile();
                }
            }
        }
    }
}
