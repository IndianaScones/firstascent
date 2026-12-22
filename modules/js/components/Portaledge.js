// The Portaledge (P5.4 gate 2; MIGRATION_PLAN.md §3.2, Phase P5): the popup, its stacks' +/- controls and the picks made
// with them, a rest's Water and Psych buttons, and the draws and the refill as the page shows them. One instance, made in
// Game's constructor, kept as this.portaledge; it keeps no DOM references between calls, apart from the controls whose
// clicks it holds (an undo re-runs setup, not the constructor).
//  - Used by the states resting and selectPortaledge, and by the code of the trade and of Bomber Anchor in Game.js.
//  - A pick is kept in the DOM: the stack's classes draw and its number, and its .draw_num.
//  - bomber_anchor stays on the game (P5.10).
// $, dojo and _ are globals, as in Utils.js.
export class Portaledge {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
        this.portaledge_num = null;               // the cards to pick (null in a rest, which counts rest_resources)
        this.rest_resources = 0;                  // a rest's picks so far, Water and Psych included
        this.portaledge_selection_handlers = [];  // the +/- controls whose clicks are held
        this.resting_selection_handlers = [];     // a rest's Water and Psych buttons whose clicks are held
    }

    // setup: the x and the stacks; on a page loaded in a state that shows The Portaledge, the popup too
    setup(gamedatas) {
        this.rest_resources = 0;
        this.portaledge_selection_handlers = [];
        this.resting_selection_handlers = [];

        const hide_portaledge = $('hide_portaledge');
        hide_portaledge.onclick = () => { this.showHide(); };
        this.renderStacks();

        if (gamedatas.current_state === 'selectPortaledge' || gamedatas.current_state === 'resting') {
            $('portaledge').style.display = 'block';
            $('portaledge').style.marginRight = 0;

            this.listenOutside();
        }
    }

    // ---- the popup ----

    // Shown: nothing. Hidden by the user, or closed: it opens, and the Show Portaledge button goes. Every draw calls it
    // before a card moves. Resolves to true if it played the opening. Outside clicks: listenOutside, by the caller
    async open() {
        const portaledge = $('portaledge');
        $('show_portaledge')?.remove();
        if (portaledge.style.display === 'block') { return false; }

        portaledge.style.marginRight = '';
        portaledge.style.display = 'block';
        if (this.game.utils.shouldAnimate()) {
            await this.game.utils.animationPromise(portaledge, 'portaledge_open', 'anim', null, false, false);
            return true;
        }
        portaledge.style.marginRight = 0;
        return false;
    }

    // Closes it, animated if it's shown, and leaves nothing of a selection behind: the controls and the picks go too (in
    // a second window of the same player as well). The user's hide (showHide) keeps the picks
    async close() {
        const portaledge = $('portaledge');
        if (portaledge.style.display === 'block' && this.game.utils.shouldAnimate()) {
            await this.game.utils.animationPromise(portaledge, 'portaledge_close', 'anim', null, false, true);
        }
        portaledge.classList.remove('portaledge_open');
        portaledge.style.marginRight = '';
        portaledge.style.display = '';
        $('show_portaledge')?.remove();
        this.game.outsideClick.close('portaledge'); // or the next click outside would open it again
        this.unbindControls();
        this.removeControls();
        this.clearPicks();
    }

    // a draw's opening, with a moment before the first card
    async openForDraw() {
        if (await this.open()) { await (async function() { return new Promise(resolve => setTimeout(resolve, 300)) })(); }
    }

    // the popup closes on a click on the x or outside targets. Not if it was closed or hidden while it was opening
    listenOutside(targets = $('portaledge')) {
        if ($('portaledge').style.display !== 'block') { return; }
        const closePopup = () => {
            this.showHide();

            this.game.outsideClick.close('portaledge');
        };
        this.game.outsideClick.open('portaledge', targets, closePopup);
    }

    showHide() {

        const portaledge = $('portaledge');
        const show_button = $('show_portaledge');

        // close reference popup if open and kill listener
        const reference_popup = $('reference_popup');
        if (reference_popup.style.display === 'flex') {
            reference_popup.style.display = '';
            $('climbing_dimmer').classList.remove('dim_bg');
            this.game.outsideClick.close('reference');
        }

        if (portaledge.style.display === 'none' || portaledge.style.display === '') { // show portaledge

            portaledge.style.display = 'block';
            if ($('show_portaledge')) { $('show_portaledge').remove(); }

            // during Bomber Anchor the hand counts as inside, as in onConfirmSummitBetaBomberAnchor
            this.listenOutside(this.game.bomber_anchor ? [portaledge, $('assets_wrap')] : portaledge);

        } else { // hide portaledge

            portaledge.style.display = '';
            portaledge.classList.remove('portaledge_open');
            portaledge.style.marginRight = '0';
            this.game.statusBar.button(_('Show<br>Portaledge'), () => { this.showHide(); }, { id: 'show_portaledge', color: 'alert' });
            this.game.outsideClick.close('portaledge');
        }
    }

    // ---- the stacks ----

    // a stack is shown if it holds cards (the model's counts). Runs in setup and at the end of each draw, not when the
    // counts are written: a payload can carry them before its draw has been shown (confirmClimbingChoice, card 49)
    renderStacks() {
        for (const [type, count] of Object.entries(this.game.model.getPortaledgeCounts())) {
            $(`porta${type}`).style.visibility = count > 0 ? '' : 'hidden';
        }
    }

    // ---- the +/- controls and the picks ----

    // a + and a - on each stack (of types, if given), the - hidden; hide_plus hides the + too (Bomber Anchor)
    placeControls({ types = null, hide_plus = false } = {}) {
        dojo.query('.portaledge').forEach(deck => {
            const deck_type = deck.id.slice(5);
            if (!types || types.includes(deck_type)) {
                dojo.place(`<div id="${deck.id}_minus_one" class="porta_minus">-</div><div id="${deck.id}_plus_one" class="porta_plus">+</div>`, deck);
                const deck_minus_one = $(`${deck.id}_minus_one`);
                const deck_plus_one = $(`${deck.id}_plus_one`);
                deck_minus_one.classList.add('cursor');
                deck_plus_one.classList.add('cursor');

                if (deck.style.visibility === 'hidden') { // an empty stack
                    dojo.query(`#${deck.id} *`).forEach(ele => {
                        ele.style.visibility = 'visible';
                    });
                    deck_minus_one.style.clipPath = 'inset(4% -50% -1% 1% round 10px)';
                    deck_minus_one.style.height = '12%';
                    deck_plus_one.style.clipPath = 'inset(4% -2% 4% -23% round 10px)';
                }

                const bound_handler = this.onSelect.bind(this);
                deck_minus_one.onclick = bound_handler;
                deck_plus_one.onclick = bound_handler;
                this.portaledge_selection_handlers.push(deck_minus_one);
                this.portaledge_selection_handlers.push(deck_plus_one);
                deck_minus_one.style.display = 'none';
                if (hide_plus) { deck_plus_one.style.display = 'none'; }
            }
        });
    }

    // the controls stay on the page and no longer react
    unbindControls() {
        for (const ele of this.portaledge_selection_handlers) { ele.onclick = null; }
        this.portaledge_selection_handlers = [];
    }

    // the controls and the picks' numbers leave the page (the held clicks: unbindControls; the picks' classes: clearPicks)
    removeControls() {
        const portaledge = $('portaledge');
        portaledge.querySelectorAll('.porta_minus').forEach(ele => { ele.remove(); });
        portaledge.querySelectorAll('.porta_plus').forEach(ele => { ele.remove(); });
        portaledge.querySelectorAll('.draw_num').forEach(ele => { ele.remove(); });
    }

    // the cards picked per stack: [gear, face, crack, slab]
    readPicks() {
        return ['portagear', 'portaface', 'portacrack', 'portaslab'].map(type => {
            const deck_classes = $(type).classList;
            const deck_draw_str = deck_classes.item(deck_classes.length - 1);
            return Number(deck_draw_str) || 0;
        });
    }

    clearPicks() {
        dojo.query('.portaledge.draw').forEach(deck => {
            deck.classList.remove(deck.classList[deck.classList.length-1], 'draw');
        });
    }

    onSelect(evt) {
        dojo.stopEvent(evt);

        const rest = this.game.gamedatas.gamestate.name === 'resting' && !this.game.bomber_anchor; // Bomber Anchor in resting uses the selectPortaledge logic
        let rest_resources = rest ? this.rest_resources : 0;
        const portaledge = $('portaledge');
        if ($('requirements_message')) { $('requirements_message').remove(); }
        if ($('no_more_cards_message')) { $('no_more_cards_message').remove(); }
        const draw_counter = $('draw_counter');

        if (this.game.bomber_anchor) { this.portaledge_num = dojo.query('.selected_resource').length; }

        const selected_deck = evt.currentTarget.parentElement;
        const selected_classes = selected_deck.classList;
        const selected_draw_str = selected_classes.item(selected_classes.length - 1);
        let selected_draw_num = Number(selected_draw_str) || 0;
        let currently_selected = 0;
        let operation = '';

        for (const deck_draw_num of this.readPicks()) { currently_selected += deck_draw_num; }

        const rest_num = ['2', '8'].includes(this.game.character_id) ? 6 : 5;

        // Bomber Anchor: draw no more cards than are being discarded
        if (this.game.bomber_anchor && evt.currentTarget.id == `${selected_deck.id}_plus_one` && currently_selected >= this.portaledge_num) { return; }

        if (evt.currentTarget.id == `${selected_deck.id}_plus_one`) {
            if (!selected_classes.contains('draw')) {
                selected_classes.add('draw', '1');
                dojo.place(`<span id="${selected_deck.id}_draw_num" class="draw_num" style="visibility: visible;">1</span>`, selected_deck);
                if (this.game.bomber_anchor) { $('ba_draw_num').innerHTML = currently_selected + 1; }
                operation = 'plus';
            } else {
                selected_classes.remove(selected_draw_str);
                selected_classes.add(`${selected_draw_num+1}`);
                $(`${selected_deck.id}_draw_num`).innerHTML = `${selected_draw_num+1}`;
                if (this.game.bomber_anchor) { $('ba_draw_num').innerHTML = currently_selected + 1; }
                operation = 'plus';
            }

            // make the minus button appear if it's not already there
            $(`${selected_deck.id}_minus_one`).style.display = '';

            selected_draw_num++;
            if (rest) { rest_resources++; }

        } else if (evt.currentTarget.id == `${selected_deck.id}_minus_one`) {
            if (selected_classes.contains('1')) {
                selected_classes.remove('draw', '1');
                dojo.destroy(`${selected_deck.id}_draw_num`);
                if (this.game.bomber_anchor) { $('ba_draw_num').innerHTML = currently_selected - 1; }
                operation = 'minus';
                $(`${selected_deck.id}_minus_one`).style.display = 'none';
            } else if (selected_classes.contains('draw')) {
                selected_classes.remove(selected_draw_str);
                selected_classes.add(`${selected_draw_num-1}`);
                $(`${selected_deck.id}_draw_num`).innerHTML = `${selected_draw_num-1}`;
                if (this.game.bomber_anchor) { $('ba_draw_num').innerHTML = currently_selected - 1; }
                operation = 'minus';
            }

            selected_draw_num--;
            if (rest) { rest_resources--; }
        }

        if (rest) { // resting state
            if (rest_resources === rest_num) {
                portaledge.querySelectorAll('.porta_plus').forEach(ele => {
                    ele.style.display = 'none';
                });
                $('rest_water_plus_click').style.display = '';
                $('rest_water_plus_symbol').style.display = '';
                $('rest_psych_plus_click').style.display = '';
                $('rest_psych_plus_symbol').style.display = '';
            }
            draw_counter.innerHTML = `${rest_resources}/${rest_num}`;
            if (rest_resources === rest_num && $('confirm_button').classList.contains('disabled')) {
                $('confirm_button').classList.remove('disabled');
                draw_counter.style.color = 'blue';
            } else if (rest_resources < rest_num) {
                portaledge.querySelectorAll('.porta_plus').forEach(ele => {
                    ele.style.display = '';
                });
                $('rest_water_plus_click').style.display = 'block';
                $('rest_water_plus_symbol').style.display = 'block';
                $('rest_psych_plus_click').style.display = 'block';
                $('rest_psych_plus_symbol').style.display = 'block';
                if (!$('confirm_button').classList.contains('disabled')) {
                    $('confirm_button').classList.add('disabled');
                }
                draw_counter.style.color = '';
            }

        } else { // selectPortaledge state, trade, and Bomber Anchor (which has no #draw_counter)
            const draw_counter_numerator = operation === 'plus' ? currently_selected + 1 : currently_selected - 1;
            if (draw_counter) { draw_counter.innerHTML = `${draw_counter_numerator}/${this.portaledge_num}`; }

            if (operation === 'plus' && currently_selected+1 === this.portaledge_num) {
                portaledge.querySelectorAll('.porta_plus').forEach(ele => {
                    ele.style.display = 'none';
                });
                if ($('confirm_button').classList.contains('disabled')) {
                    $('confirm_button').classList.remove('disabled');
                }
                if (draw_counter) { draw_counter.style.color = 'blue'; }
            }
            else if (operation === 'minus' && currently_selected-1 < this.portaledge_num) {
                portaledge.querySelectorAll('.porta_plus').forEach(ele => {
                    ele.style.display = '';
                });
                if (draw_counter) { draw_counter.style.color = ''; }
                $('confirm_button').classList.add('disabled');
            }
            else if (operation === 'minus' && currently_selected-1 === this.portaledge_num
                     && $('confirm_button').classList.contains('disabled')
                     && this.portaledge_num > 0) {
                $('confirm_button').classList.remove('disabled');
                if (draw_counter) { draw_counter.style.color = 'blue'; }
            }
            else if ((currently_selected+1 != this.portaledge_num || this.portaledge_num == 0) && !$('confirm_button').classList.contains('disabled')) {
                $('confirm_button').classList.add('disabled');
                if (draw_counter) { draw_counter.style.color = ''; }
            }
        }

        if (rest) { this.rest_resources = rest_resources; }
    }

    onRestWaterPsych(evt) {
        dojo.stopEvent(evt);

        const button = evt.currentTarget;
        const resources = this.game.utils.getCurrentPlayerResources();
        const water = resources.water;
        const psych = resources.psych;

        const character_num = this.game.gamedatas.players[this.bga.players.getActivePlayerId()]['character'];
        const max_num = character_num != '8' ? 6 : 7;     // Phil
        const rest_num = !['2', '8'].includes(character_num) ? 5 : 6;
        const draw_counter = $('draw_counter');

        if ($('requirements_message')) { $('requirements_message').remove(); }

        if (button.parentElement.id == 'rest_water') {
            const water_draw_num_ele = $('rest_water_draw_num');
            const water_draw_num = Number($('rest_water_draw_num').innerText);

            if (button.classList.contains('water_minus') && water_draw_num > 0) {
                water_draw_num_ele.innerHTML = `${water_draw_num-1}`;
                this.rest_resources--;
                if (water_draw_num - 1 === 0) {
                    $('rest_water_minus_click').style.display = '';
                    $('rest_water_minus_symbol').style.display = '';
                }
            }
            else if (button.classList.contains('water_plus') && this.rest_resources < rest_num && (water + water_draw_num + 1) <= max_num) {
                water_draw_num_ele.innerHTML = `${water_draw_num+1}`;
                this.rest_resources++;
                $('rest_water_minus_click').style.display = 'block';
                $('rest_water_minus_symbol').style.display = 'block';
            }
            else if (button.classList.contains('water_plus') && this.rest_resources < rest_num && (water + water_draw_num + 1) > max_num) {
                this.game.statusBar.message('requirements_message', _('Can\'t gain any<br>more Water'));
            }

        } else if (button.parentElement.id == 'rest_psych') {
            const psych_draw_num_ele = $('rest_psych_draw_num');
            const psych_draw_num = Number($('rest_psych_draw_num').innerText);

            if (button.classList.contains('psych_minus') && psych_draw_num > 0) {
                psych_draw_num_ele.innerHTML = `${psych_draw_num-1}`;
                this.rest_resources--;
                if (psych_draw_num - 1 === 0) {
                    $('rest_psych_minus_click').style.display = '';
                    $('rest_psych_minus_symbol').style.display = '';
                }
            }
            else if (button.classList.contains('psych_plus') && this.rest_resources < rest_num && (psych + psych_draw_num + 1) <= max_num) {
                psych_draw_num_ele.innerHTML = `${psych_draw_num+1}`;
                this.rest_resources++;
                $('rest_psych_minus_click').style.display = 'block';
                $('rest_psych_minus_symbol').style.display = 'block';
            }
            else if (button.classList.contains('psych_plus') && this.rest_resources < rest_num && (psych + psych_draw_num + 1) > max_num) {
                this.game.statusBar.message('requirements_message', _('Can\'t gain any<br>more Psych'));
            }
        }

        draw_counter.innerHTML = `${this.rest_resources}/${rest_num}`;

        if (this.rest_resources === rest_num) {
            $('portaledge').querySelectorAll('.porta_plus').forEach(ele => {
                ele.style.display = 'none';
            });
            $('rest_water_plus_click').style.display = '';
            $('rest_water_plus_symbol').style.display = '';
            $('rest_psych_plus_click').style.display = '';
            $('rest_psych_plus_symbol').style.display = '';
            $('confirm_button').classList.remove('disabled');
            draw_counter.style.color = 'blue';
        }
        else if (this.rest_resources < rest_num) {
            $('portaledge').querySelectorAll('.porta_plus').forEach(ele => {
                ele.style.display = '';
            });
            $('rest_water_plus_click').style.display = 'block';
            $('rest_water_plus_symbol').style.display = 'block';
            $('rest_psych_plus_click').style.display = 'block';
            $('rest_psych_plus_symbol').style.display = 'block';
            if (!$('confirm_button').classList.contains('disabled')) {
                $('confirm_button').classList.add('disabled');
            }
            draw_counter.style.color = '';
        }
    }

    onConfirm(evt) {
        dojo.stopEvent(evt);

        const portaledge_to_draw = this.readPicks();

        if (this.game.gamedatas.gamestate.name === 'resting') {

            const water_num = $('rest_water_draw_num').innerText;
            const psych_num = $('rest_psych_draw_num').innerText;
            portaledge_to_draw.push(water_num, psych_num);
        }

        const draw_counter = $('draw_counter');
        if (draw_counter) { draw_counter.remove(); }
        this.game.utils.disableSummitBetaTokens();

        this.bga.actions.performAction('actConfirmPortaledge', {
            portaledge_to_draw : portaledge_to_draw,
        });
    }

    // ---- the draws ----

    // the current player's drawn cards: [card, display slot, hand slot, [flip card, stack]] each, and [card, hand slot] for
    // a tab that doesn't animate; it makes room for them in the hand
    cardsToDraw(type_args, ids) {
        const asset_cards_arr = ids.map((ele, index) => {
            return [ele, type_args[index]];
        });
        const new_card_slots = this.game.utils.resizeHand('asset', ids);
        let cards= [];
        let cards_for_hand = [];
        let card_asset_types = [];
        let card_technique_types = [];

        let i = ids.length;
        for (const card_arr of asset_cards_arr) {
            const id = card_arr[0];
            const type_arg = card_arr[1];
            const asset = this.game.gamedatas.asset_cards[type_arg];
            const type = this.game.utils.getAssetType(type_arg);
            card_asset_types.push(type);
            for (const [type, num] of Object.entries(asset.techniques)) {
                if (num > 0) { card_technique_types.push(type); }
            }
            const slot_num = new_card_slots[id];
            const hand_slot = $(`hand_asset_${slot_num}`);
            const card = this.bga.gameui.format_block('jstpl_asset_card', {
                                            CARD_ID : id,
                                            EXTRA_CLASSES : '',
                                            acX : asset.x_y[0],
                                            acY : asset.x_y[1],
                                    });
            cards_for_hand.push([card, hand_slot]);
            const display_slot = $(`deck_draw_${i}`);
            i--;

            const flip_arr = [this.bga.gameui.format_block('jstpl_flip_card', {
                card_id : id,
                extra_classes : '',
                back_type : 'asset asset_back_for_flip',
                front_type : 'asset',
                cX : asset.x_y[0],
                cY : asset.x_y[1],
            }), $(`porta${type}`)];

            cards.push([card, display_slot, hand_slot, flip_arr]);
        }
        return { cards, cards_for_hand, card_asset_types, card_technique_types };
    }

    // one of the current player's cards leaves its stack for the display; hide_stack: it was the stack's last one
    dealToDisplay([flip_card_block, deck_ele], display_slot, hide_stack) {
        const flip_card = dojo.place(flip_card_block, deck_ele);
        const args = [flip_card, display_slot];
        this.game.utils.animationPromise(flip_card.firstElementChild, 'flip_transform', 'anim', null, false, true);
        const card_anim = this.game.utils.animationPromise(flip_card, 'asset_portaledge_to_display', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);

        if (hide_stack) {
            dojo.query('.flip_card').forEach(ele => { ele.style.visibility = 'visible'; });
            deck_ele.style.visibility = 'hidden';
        }
        return card_anim;
    }

    // the cards themselves in the display, in place of their flip cards; returns the functions that send them to the hand
    placeInDisplay(cards) {
        return cards.map(([card, display_slot, hand_slot]) => {
            const card_ele = dojo.place(card, display_slot);
            const args = [card_ele, hand_slot];
            this.game.utils.assetDisplayToHandCalc(card_ele, hand_slot);
            return this.game.utils.animationPromise.bind(null, card_ele, 'asset_display_to_hand', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
        });
    }

    // the current player's draw
    async draw(player_id, type_args, ids, hand_count, climbing_card_info=null, water=0, psych=0, last_card, refill_portaledge, player_resources=null) {
        this.game.utils.clicksOff();

        const rest = this.game.gamedatas.gamestate.name === 'resting' ? true : false;

        const { cards, cards_for_hand, card_asset_types, card_technique_types } = this.cardsToDraw(type_args, ids);

        if (this.game.utils.shouldAnimate()) {

            await this.game.utils.updateWaterPsych(player_id, water, psych);

            if (ids.length > 0) {

                this.game.utils.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
                await this.openForDraw();

                $('asset_deck_draw').style.display = 'flex';
                this.removeControls();

                $('asset_deck_draw').style.zIndex = '299';
                this.game.utils.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
                this.game.statusBar.clear();

                const card_anims = [];
                let card_idx = 1;
                for (const [card, display_slot, hand_slot, flip_arr] of cards) {

                    const deck_ele = flip_arr[1];
                    const type = deck_ele.id.slice(5);

                    if (this.refillsBefore(type, card_idx, last_card, refill_portaledge)) {
                        await this.refill(deck_ele, refill_portaledge);
                        this.game.utils.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
                    }

                    const card_anim = this.dealToDisplay(flip_arr, display_slot, last_card[type] === card_idx);
                    card_anims.push(card_anim);
                    await (async function() { return new Promise(resolve => setTimeout(resolve, 200)) })();

                    // Refill Portaledge deck

                    if (this.refillsAfter(type, card_idx, last_card, refill_portaledge)) {
                        await card_anim;
                        await this.refill(deck_ele, refill_portaledge);
                        this.game.utils.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
                    }

                    if (card_idx === cards.length) {
                        await (async function() { return new Promise(resolve => setTimeout(resolve, 800)) })();
                        this.game.utils.clicksOn();
                    }

                    card_idx ++;
                }

                // a card that lands after this sweep would stay in the display: wait for their own animations too (a slow
                // page, or a tab switched away from: its timers run on, its animations' ends come later)
                await Promise.all(card_anims);
                dojo.query('#asset_deck_draw .flip_card').forEach(ele => { ele.remove(); });
                const asset_display_to_hand = this.placeInDisplay(cards);

                await this.close();

                await (async function() { return new Promise(resolve => setTimeout(resolve, 1000)) })();

                await Promise.all(asset_display_to_hand.map((func) => { return func(); }));
                $('asset_deck_draw').style.zIndex = '';
                $('asset_deck_draw').style.display = '';

                this.game.utils.updatePlayerResources(player_id, player_resources);
                this.game.utils.handCount(player_id, hand_count);
                this.game.utils.clicksOn();

            } else {

                await this.close();
                this.game.utils.clicksOn();
            }

        } else { // shouldn't animate

            cards_for_hand.map(card => { dojo.place(card[0], card[1]); });
            this.game.utils.updateDiscardTopCard();

            this.removeControls();

            if (climbing_card_info && climbing_card_info.portaledge_all
            && climbing_card_info.finished_portaledge.length+1 == Object.keys(this.game.gamedatas.players).length) {
                await this.close();
            } else if (!climbing_card_info || !climbing_card_info.portaledge_all) {
                await this.close();
            }
            const player_resources = this.game.utils.getCurrentPlayerResources();
            for (let type of card_asset_types) {
                player_resources.skills[type]++;
            }
            for (let type of card_technique_types) {
                    player_resources.techniques[type]++;
                }
            this.game.utils.updatePlayerResources(player_id, player_resources);
            this.game.utils.handCount(player_id, hand_count);
            this.game.utils.clicksOn();
        }

        this.renderStacks();
    }

    // one card back leaves its stack for a player's hand counter; hide_stack: it was the stack's last card
    dealToCounter(deck_ele, hand_counter, i, zIndex, hide_stack) {
        const asset_back = dojo.place(this.bga.gameui.format_block('jstpl_asset_card', {
                           CARD_ID : `00${i}`,
                           EXTRA_CLASSES : 'opponent_draw',
                           acX : 0,
                           acY : 0,
        }), deck_ele);
        asset_back.style.zIndex = `${zIndex}`;

        hand_counter.style.zIndex = '1';
        const args = [asset_back, hand_counter, null, false, true];
        this.game.utils.animationPromise(asset_back, 'asset_portaledge_to_counter', 'anim', this.game.utils.moveToNewParent(), true, false, ...args);

        if (hide_stack) {
            dojo.query('.opponent_draw').forEach(ele => { ele.style.visibility = 'visible'; });
            deck_ele.style.visibility = 'hidden';
        }
    }

    // another player's draw
    async drawOpponent(player_id, asset_types, hand_count, climbing_card_info=null, water=0, psych=0, last_card, refill_portaledge) {

        if (this.game.utils.shouldAnimate()) {

            await this.game.utils.updateWaterPsych(player_id, water, psych); // for resting state

            const hand_counter = $(`hand_counter_${player_id}`);
            let total_draw = Object.values(asset_types).reduce((acc, value) => acc + value);
            let current_draw = 1;

            if (total_draw > 0) {

                this.game.utils.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
                await this.openForDraw();

                let zIndex = 10;
                for (const [type, value] of Object.entries(asset_types)) {

                    const deck_ele = $(`porta${type.toLowerCase()}`);
                    for (let i=1; i<=value; i++) {

                        // last_card and the refill's record count the draw's cards over all its types, as current_draw does
                        if (this.refillsBefore(type, current_draw, last_card, refill_portaledge)) {
                            await this.refill(deck_ele, refill_portaledge);
                            this.game.utils.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
                        }

                        this.dealToCounter(deck_ele, hand_counter, i, zIndex, last_card[type] === current_draw);
                        zIndex--;

                        if (this.refillsAfter(type, current_draw, last_card, refill_portaledge)) {
                            await this.refill(deck_ele, refill_portaledge);
                            this.game.utils.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
                        }

                        await (async function() { return new Promise(resolve => setTimeout(resolve, 200)) })();

                        if (current_draw === total_draw) {
                            await (async function() { return new Promise(resolve => setTimeout(resolve, 800)) })();
                            this.game.utils.handCount(player_id, hand_count);
                            hand_counter.style.zIndex = '';
                        }
                        current_draw += 1;
                    }
                }

                await (async () => { return new Promise(resolve => setTimeout(resolve, 300)) })();

                if (climbing_card_info && climbing_card_info.portaledge_all
                    && climbing_card_info.finished_portaledge.length+1 == Object.keys(this.game.gamedatas.players).length) {
                        await this.close();

                } else if (!climbing_card_info || !climbing_card_info.portaledge_all) {
                    await this.close();
                }

            } else {
                await this.close();
            }

        } else { // shouldn't animate
            this.game.utils.updateWaterPsych(player_id, water, psych);
            this.game.utils.updateDiscardTopCard();
            if (climbing_card_info && climbing_card_info.portaledge_all
            && climbing_card_info.finished_portaledge.length+1 == Object.keys(this.game.gamedatas.players).length) {
                await this.close();
            } else if (!climbing_card_info || !climbing_card_info.portaledge_all) {
                await this.close();
            }
            this.game.utils.handCount(player_id, hand_count);
        }

        this.renderStacks();
    }

    // Card 49, in every tab: the climber's Gear card, then the chosen opponent's, in one opening. draws: the two, in that
    // order, { player_id, hand_count, card }, card being { id, type_arg, player_resources } for the current player's own.
    // Both have the draw's number 1 in the refill's record, so refill_draw says whose draw refilled the stack; last_card is
    // the second draw's (the first one's stack had one card left if that draw refilled it)
    async drawBoth(draws, last_card, refill_portaledge, refill_draw) {
        const type = 'gear';
        const deck_ele = $(`porta${type}`);
        const own = draws.find(draw => draw.card);
        const own_cards = own ? this.cardsToDraw([own.card.type_arg], [own.card.id]) : null;

        if (this.game.utils.shouldAnimate()) {

            this.game.utils.clicksOff();
            const drawingTitle = () => { this.game.utils.updateTitlebar(_('Drawing Asset/s from the Portaledge')); };
            const refill = async () => { await this.refill(deck_ele, refill_portaledge); drawingTitle(); };
            drawingTitle();
            this.game.statusBar.clear();
            await this.openForDraw();

            for (const [i, draw] of draws.entries()) {
                const refills = refill_draw === i + 1;
                const last = i === 0 ? refills : last_card[type] === 1;
                if (refills && !last) { await refill(); } // already empty

                if (draw.card) {
                    $('asset_deck_draw').style.display = 'flex';
                    $('asset_deck_draw').style.zIndex = '299';
                    const [, display_slot, , flip_arr] = own_cards.cards[0];
                    await this.dealToDisplay(flip_arr, display_slot, last);
                } else {
                    const hand_counter = $(`hand_counter_${draw.player_id}`);
                    this.dealToCounter(deck_ele, hand_counter, i + 1, 10, last);
                    await (async function() { return new Promise(resolve => setTimeout(resolve, 1000)) })();
                    this.game.utils.handCount(draw.player_id, draw.hand_count);
                    hand_counter.style.zIndex = '';
                }

                if (refills && last) { await refill(); }
            }

            await (async function() { return new Promise(resolve => setTimeout(resolve, 800)) })();
            let to_hand = [];
            if (own) {
                dojo.query('#asset_deck_draw .flip_card').forEach(ele => { ele.remove(); });
                to_hand = this.placeInDisplay(own_cards.cards);
            }
            await this.close();

            if (own) {
                await (async function() { return new Promise(resolve => setTimeout(resolve, 1000)) })();
                await Promise.all(to_hand.map(func => func()));
                $('asset_deck_draw').style.zIndex = '';
                $('asset_deck_draw').style.display = '';
            }

        } else { // shouldn't animate
            if (own) { own_cards.cards_for_hand.forEach(card => { dojo.place(card[0], card[1]); }); }
            this.game.utils.updateDiscardTopCard();
            await this.close();
        }

        for (const draw of draws) { this.game.utils.handCount(draw.player_id, draw.hand_count); }
        if (own) { this.game.utils.updatePlayerResources(own.player_id, own.card.player_resources); }
        this.game.utils.clicksOn();
        this.renderStacks();
    }

    // A refill's record: refill_portaledge[stack] = [cards from the discard pile, the draw's number, cards from the Asset
    // deck]. The draw that takes a stack's last card (last_card) refills it afterwards; a stack that was already empty has a
    // record for that number and no last_card for it, and is refilled before the card is dealt
    refillsBefore(type, draw_num, last_card, refill_portaledge) {
        return refill_portaledge[`porta${type}`]?.[1] === draw_num && last_card[type] !== draw_num;
    }

    refillsAfter(type, draw_num, last_card, refill_portaledge) {
        return refill_portaledge[`porta${type}`]?.[1] === draw_num && last_card[type] === draw_num;
    }

    // a stack's refill: the record's cards (1 to 7), from the discard pile and then from the Asset deck, and the shuffle
    async refill(deck_ele, refill_portaledge) {

        this.game.utils.updateTitlebar(_('Refilling the Portaledge'));

        const deck = deck_ele.id;
        const discard_num = refill_portaledge[deck][0];
        const deck_num = refill_portaledge[deck][2];
        const total = discard_num + deck_num;

        this.game.utils.updateDiscardTopCard();

        for (let i=1; i<=discard_num; i++) {

            let args;
            const card_back_block = this.bga.gameui.format_block('jstpl_asset_card', {
                CARD_ID : `temp_${i}`,
                EXTRA_CLASSES : 'shuffle_back',
                acX : 0,
                acY : 0,
            });

            const card_back = dojo.place(card_back_block, $('asset_discard'));
            card_back.style.visibility = 'visible';
            card_back.style.position = 'absolute';
            args = [card_back, deck_ele, 2];
            this.game.utils.animationPromise(card_back, 'asset_to_portaledge', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
            await (async function() { return new Promise(resolve => setTimeout(resolve, 100)) })();

            if (i === total) { await (async function() { return new Promise(resolve => setTimeout(resolve, 800)) })(); }
        }

        for (let i=1; i<=deck_num; i++) {

            const card_back_block = this.bga.gameui.format_block('jstpl_asset_card', {
                CARD_ID : `temp_${discard_num + i}`,
                EXTRA_CLASSES : 'shuffle_back',
                acX : 0,
                acY : 0,
            });

            const card_back = dojo.place(card_back_block, $('asset_deck'));
            card_back.style.visibility = 'visible';
            card_back.style.position = 'absolute';
            const args = [card_back, deck_ele, 2];
            this.game.utils.animationPromise(card_back, 'asset_to_portaledge', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
            await (async function() { return new Promise(resolve => setTimeout(resolve, 100)) })();

            if (discard_num + i === total) { await (async function() { return new Promise(resolve => setTimeout(resolve, 800)) })(); }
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
        deck_ele.style.zIndex = '10';
        for (let i=0; i<=shuffle_backs.length-1; i++) {

            const card_back = shuffle_backs[i];
            const card_rect = card_back.getBoundingClientRect();
            let xTarget = card_rect.width / 2 + card_rect.width / 2 * Math.random();
            if (i === 5 || i === 6) {
                xTarget = card_rect.width * 0.8;
            }
            if ([0, 2, 4, 6].includes(i)) { xTarget *= -1; }

            card_back.style.zIndex = `${i+1}`;
            card_back.style.setProperty('--xTarget', `${xTarget}px`);
            card_back.style.setProperty('--z', `${i+1}`);

            switch (true) {

                case i === 1 && a_pair: card_back.style.setProperty('--z', 2); break;
                case i === 2 && a_pair: card_back.style.setProperty('--z', 1); break;
                case i === 3 && b_pair: card_back.style.setProperty('--z', 4); break;
                case i === 4 && b_pair: card_back.style.setProperty('--z', 3); break;
                case i === 5: 			card_back.style.setProperty('--z', 6); break;
                case i === 6: 			card_back.style.setProperty('--z', 5); break;
            }

            if ([0, 2, 4, 6].includes(i)) { this.game.utils.animationPromise(card_back, 'portaledge_reshuffle_L', 'anim', null, false, true); }
            else { this.game.utils.animationPromise(card_back, 'portaledge_reshuffle_R', 'anim', null, false, true); }

            await (async function() { return new Promise(resolve => setTimeout(resolve, 30)) })();

            if (i === shuffle_backs.length-1) {
                await (async function() { return new Promise(resolve => setTimeout(resolve, 1000)) })();
                shuffle_backs.forEach(ele => { ele.remove(); });
                deck_ele.style.visibility = 'visible';
                deck_ele.style.zIndex = '';
                await (async function() { return new Promise(resolve => setTimeout(resolve, 500)) })();
            }
        }
    }
}
