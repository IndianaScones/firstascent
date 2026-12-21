// The hand (P5.3 gate 2; MIGRATION_PLAN.md §3.2, Phase P5): the current player's hand of Asset cards, Summit Beta
// tokens and symbol tokens, and its layout (resize: the slots in type order, the tokens after the cards, the hand's
// height). One instance, made in Game's constructor, kept as this.hand; it keeps no DOM references between calls (an
// undo re-runs setup, not the constructor). Utils.resizeHand delegates to resize, so its call sites don't change.
// $, dojo and _ are globals, as in Utils.js.
export class Hand {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    // setup: the hand's cards and tokens, then its layout; a spectator's page has no hand
    setup(gamedatas) {
        if (!this.bga.players.isCurrentPlayerSpectator()) {
            const player_assets = gamedatas['hand_assets'];
            const card_ids = Object.keys(player_assets);
            const asset_num = card_ids.length;

            const player_summit_beta_tokens = gamedatas.player_token_tracker;
            const player_symbol_tokens = gamedatas['hand_symbol_tokens'];

            let slot = 1;
            card_ids.forEach(card_id => {
                const asset = gamedatas.asset_cards[player_assets[card_id]];
                dojo.place(`<div id="hand_asset_${slot}" class="hand_asset_wrap"></div>`, 'assets_wrap');
                dojo.place(this.bga.gameui.format_block('jstpl_asset_card', {
                    CARD_ID : card_id,
                    EXTRA_CLASSES : '',
                    acX : asset.x_y[0],
                    acY : asset.x_y[1],
                }), `hand_asset_${slot}`);
                slot++;
            });

            // 1. Reset/Initialize a continuous counter for ALL tokens
            let token_slot_idx = 1; 

            // 2. Process Summit Beta Tokens
            // Use Object.values to get the IDs and ignore the keys/indices
            Object.values(player_summit_beta_tokens).forEach(id => {
                const type_arg = gamedatas.token_identifier[id];
                const token = gamedatas.summit_beta_tokens[type_arg];
                const wrapper_id = `hand_token_${token_slot_idx}`;

                dojo.place(`<div id="${wrapper_id}" class="hand_token_wrap"></div>`, 'assets_wrap');
                const token_div = dojo.place(this.bga.gameui.format_block('jstpl_summit_beta', {
                    TOKEN_ID : id,
                    sbX : token.x_y[0],
                    sbY : token.x_y[1],
                }), wrapper_id);

                this.game.utils.initSummitBetaToken(token_div, type_arg);

                // Move to the next slot for the next token
                token_slot_idx++; 
            });

            // 3. Process Symbol Tokens
            for (const [symbol, num] of Object.entries(player_symbol_tokens)) {
                for (let i = 1; i <= num; i++) {
                    const wrapper_id = `hand_token_${token_slot_idx}`;
                    const new_token_dom_id = dojo.query('#assets_wrap .symbol_token').length + 1;

                    dojo.place(`<div id="${wrapper_id}" class="hand_token_wrap"></div>`, 'assets_wrap');
                    dojo.place(`<div id="${symbol}_token_${new_token_dom_id}" class="${symbol}_token symbol_token"></div>`, wrapper_id);

                    // Continue incrementing the SAME counter
                    token_slot_idx++; 
                }
            }

            // 4. Finalize Layout
            // Run resizeHand immediately at the end of setup rather than window.onload
            this.game.utils.resizeHand();

            window.onload = (evt) => {
                this.game.utils.resizeHand();
            }

        } else {
            $('hand_ratio').remove();
        }
    }

    // the hand's layout after cards or tokens arrive or leave; returns the new cards' slots ('asset') or the new token's
    // slot ('token')
    resize(asset_or_token = '', added_to_hand = []) {

        if (!this.game.bga.players.isCurrentPlayerSpectator()) {

            const assets_wrap = $('assets_wrap');
            const hand_ratio = $('hand_ratio');
            const old_card_eles = dojo.query('#assets_wrap .asset');
            const new_cards = asset_or_token === 'asset' ? [...added_to_hand] : [];
            const old_token_eles = [...dojo.query('#assets_wrap .summit_beta'), ...dojo.query('#assets_wrap .symbol_token')];
            const new_token = asset_or_token === 'token' ? 1 : 0;
            const card_sum = old_card_eles.length + new_cards.length;
            const token_num = old_token_eles.length + new_token;

            // add new cards to hand and order all cards in hand
            const old_cards = [];
            for (let ele of old_card_eles) {
                const id = ele.id.slice(-3).replace(/^\D+/g, '');
                const arg = this.game.gamedatas.asset_identifier[id];
                const type = this.game.utils.getAssetType(arg);
                old_cards.push([id, type]);
            }

            for (let i=0; i<=new_cards.length-1; i++) {
                const id = new_cards[i];
                const arg = this.game.gamedatas.asset_identifier[id];
                const type = this.game.utils.getAssetType(arg);
                new_cards[i] = [id, type];
            }

            const all_cards = new_cards.slice();
            if (old_cards.length > 0) { old_cards.map(card => all_cards.push(card)); }
            all_cards.sort((a, b) => a[0] - b[0]);
            const type_list = all_cards.map(array => array[1]);
            const type_counts = { 'gear': 0, 'face': 0, 'crack': 0, 'slab': 0 };
            type_list.forEach((type) => { type_counts[type] = (type_counts[type]) + 1; });
            let gear = 1;
            let face = type_counts['gear']+1;
            let crack = face + type_counts['face'];
            let slab = crack + type_counts['crack'];

            const old_card_slots = [], new_card_slots = {};

            for (let card of all_cards) {
                let slot;
                switch (card[1]) {
                    case 'gear': slot = gear; gear++; break;
                    case 'face': slot = face; face++; break;
                    case 'crack': slot = crack; crack++; break;
                    case 'slab': slot = slab; slab++; break;
                }
                if (old_cards.includes(card)) { old_card_slots.push([card[0], slot]); }
                else if (new_cards.includes(card)) { new_card_slots[card[0]] = slot; }
            }

            for (let i=1; i<=card_sum; i++) {
                if (!$(`hand_asset_${i}`)) {
                    dojo.place(`<div id="hand_asset_${i}" class="hand_asset_wrap" style="z-index: ${i};"></div>`, 'assets_wrap');
                }
            }
            for (const card of old_card_slots) {
                const card_ele = $(`asset_card_${card[0]}`);
                const slot = $(`hand_asset_${card[1]}`);
                if (card_ele && slot) { // Add checks if elements exist
                    slot.appendChild(card_ele);
                }
            }

            // if token is added, add new slot and return token slot number
            for (let i=1; i<=token_num; i++) {
                if (!$(`hand_token_${i}`)) {
                    const wrapper = dojo.place(`<div id="hand_token_${i}" class="hand_token_wrap" style="z-index: ${i+card_sum}"></div>`, 'assets_wrap');
                }
            }

            let new_token_slot = null;
            if (new_token) {
                // 1. Establish the priority order: IDs (Summit Beta) first, then Types (Symbols)
                const hand_tokens_order = this.game.utils.getHandSummitBetaTokens(true);
                const symbol_tokens = this.game.gamedatas.hand_symbol_tokens;
                for (const [symbol, num] of Object.entries(symbol_tokens)) {
                    for (let i = 1; i <= num; i++) { hand_tokens_order.push(symbol); }
                }

                // 2. Grab all potential token elements from the DOM
                const current_elements = [...dojo.query('#assets_wrap .summit_beta'), ...dojo.query('#assets_wrap .symbol_token')];
                const claimed_ids = []; // Track elements we've already moved

                for (let i = 1; i <= token_num; i++) {
                    const slot = $(`hand_token_${i}`);
                    const target = hand_tokens_order[i - 1];
                    let token_ele = null;

                    // 3. Identification Logic
                    if (typeof target === 'number' || !isNaN(target)) {
                        // Summit Beta: Find by specific ID
                        token_ele = current_elements.find(el => el.id === `summit_beta_${target}`);
                    } else {
                        // Symbol Token: Find by partial ID or class, ensuring we haven't used this specific DOM node yet
                        token_ele = current_elements.find(el => {
                            const isMatch = el.id.includes(target) || el.classList.contains(target);
                            return isMatch && !claimed_ids.includes(el.id);
                        });
                    }

                    if (token_ele) {
                        // 4. Perform the move
                        claimed_ids.push(token_ele.id);
                        if (slot.firstElementChild !== token_ele) {
                            slot.appendChild(token_ele); 
                        }
                    } else if (!new_token_slot) {
                        // 5. This slot is empty and no element exists for it yet -> Animation Target
                        new_token_slot = slot;
                    }
                }
            }

            let card_j = 1;
            // upon cards or tokens leaving hand
            if (new_cards.length === 0 && asset_or_token === '') {
                const existing_card_wraps = dojo.query('.hand_asset_wrap');
                const current_card_ids_in_dom = dojo.query('#assets_wrap .asset').map(ele => ele.id.slice(-3).replace(/^\D+/g, '')); // Get current card IDs in DOM
                for (let i = 0; i < existing_card_wraps.length; i++) {
                    // check if the wrap contains a card that is still in the hand
                    if (existing_card_wraps[i].firstChild && current_card_ids_in_dom.includes(existing_card_wraps[i].firstChild.id.slice(-3).replace(/^\D+/g, ''))) {
                        existing_card_wraps[i].id = `hand_asset_${card_j}`;
                        existing_card_wraps[i].style.zIndex = card_j;
                        card_j++;
                    } else {
                        // if the wrap is empty or contains a card no longer in hand, remove it
                        existing_card_wraps[i].remove();
                    }
                }
                // remove any wraps that might be left over if logic above wasn't perfect (edge case)
                dojo.query('.hand_asset_wrap').forEach((wrap, index) => {
                    if (index >= card_sum) { wrap.remove(); }
                });
            }


            if (new_token === 0 && asset_or_token === '') {
                const existing_token_wraps = dojo.query('.hand_token_wrap');
                let token_j = 1;
                const current_token_eles_in_dom = [...dojo.query('#assets_wrap .summit_beta'), ...dojo.query('#assets_wrap .symbol_token')];
                for (let i = 0; i < existing_token_wraps.length; i++) {
                    // check if the wrap contains a token that is still in the hand (assuming tokens are also direct children here)
                    if (existing_token_wraps[i].firstChild && current_token_eles_in_dom.includes(existing_token_wraps[i].firstChild)) {
                        existing_token_wraps[i].id = `hand_token_${token_j}`;
                        existing_token_wraps[i].style.zIndex = card_j-1 + token_j;
                        token_j++;
                    } else {
                        existing_token_wraps[i].remove();
                    }
                }
                // remove any wraps that might be left over
                dojo.query('.hand_token_wrap').forEach((wrap, index) => {
                    if (index >= token_num) { wrap.remove(); }
                });
            }

            // ensure tokens are appended last in assets_wrap
            dojo.query('.hand_token_wrap').forEach(ele => {
                assets_wrap.appendChild(ele);
            });

            // set height of hand_ratio
            // Recalculate hand_bottom based on all current wraps
            let current_hand_wraps = dojo.query('.hand_asset_wrap, .hand_token_wrap'); // Get both types of wraps

            // place temp card if hand is empty but player has personal objectives
            const personal_objective = $('personal_objective_1_wrap').firstElementChild;
            let temp_asset;
            if (current_hand_wraps.length === 0 && personal_objective) {
                temp_asset = dojo.place(
                    `<div id="hand_asset_1" class="hand_asset_wrap">
                        <div id="deck_temp_1" class="asset deck_temp"></div>
                    </div>`
                , 'assets_wrap');
                current_hand_wraps.push(temp_asset);
            }

            let hand_bottom_px = null;
            let assets_wrap_top_px = assets_wrap.getBoundingClientRect().top;

            for (let wrap of current_hand_wraps) {
                 const wrap_bottom_viewport = wrap.getBoundingClientRect().bottom;
                 const wrap_bottom_relative_to_container = wrap_bottom_viewport - assets_wrap_top_px;
                 if (hand_bottom_px === null || wrap_bottom_relative_to_container > hand_bottom_px) {
                      hand_bottom_px = wrap_bottom_relative_to_container;
                  }
            }

            let height_px = hand_bottom_px || 0; // If no wraps, height is 0

            if (height_px >= 0) { // Ensure height is non-negative
                const width_px = hand_ratio.getBoundingClientRect().width;
                hand_ratio.style.aspectRatio = `${width_px} / ${height_px}`;
            } else {
                hand_ratio.style.aspectRatio = 'auto';
            }

            // clean up temp asset
            if (temp_asset) { temp_asset.remove(); }

            if (asset_or_token === 'asset') { return new_card_slots; }
            else if (asset_or_token === 'token') { return new_token_slot; }
        }
    }
}
