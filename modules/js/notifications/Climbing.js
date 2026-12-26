// Climbing's notifications (P5.6 gate 2; MIGRATION_PLAN.md §3.2, §4.3.1, Phase P5): a Risk It's revealed and returned
// Assets, the climb, the bail, the Risk Die. The registrations stay in Game.setupNotifications, in the promise form. One
// instance, made in Game's constructor, kept as this.climbingNotifications.
//  - confirmRequirements is one notification with _private (P5.6 gate 1): the climber's body in the climber's tab, the other
//    players' body elsewhere, then climb(), which both share.
//  - An animation that isn't awaited here wasn't before P5.6 either (matchBoardAssets in a tab that doesn't animate, T16).
//  - Read from the payload by nothing yet: trifecta (T14) and personal_objectives_tracker (P5.12).
// $, dojo and _ are globals, as in Utils.js.
export class ClimbingNotifications {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    async riskShowAssets(notif) {
        this.game.utils.clicksOff();
        dojo.query('.selected_resource_wrap').forEach(ele => { ele.classList.remove('selected_resource_wrap'); });

        // Trifecta
        if (this.bga.players.isCurrentPlayerActive()) {
            const selected_pitch = this.game.utils.queryOrWarn('.selected_pitch', 'riskShowAssets')?.nextElementSibling;
            if (selected_pitch?.classList.contains('p36')) {
                const trifecta_selected_box = $('trifecta_selected_box');
                Array.from(trifecta_selected_box.children).forEach(ele => {
                    if (ele.id !== 'trifecta_title_clone' && ele.id !== 'trifecta_undo_button') {
                        ele.remove();
                    }
                });
                trifecta_selected_box.style.display = '';
            }
        }

        const player_id = notif.args.player_id;
        const selected_resources = notif.args.selected_resources;

        $('spread_draw').style.display = 'flex';
        let cards_to_anim = [];
        let cards_to_place = [];
        let i = selected_resources.length;

        for (const id of selected_resources) {

            let ele = null;
            const slot = $(`spread_draw_${i}`);

            if (player_id == this.bga.players.getCurrentPlayerId()) {

                ele = $(`asset_card_${id}`);
                const hand_slot = ele.parentElement;
                this.game.risk_hand_slots[id] = hand_slot;
                const args = [ele, slot, null, false, true];
                cards_to_anim.push(this.game.utils.animationPromise.bind(null, ele, 'asset_hand_to_display', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
                cards_to_place.push(args);

                ele.classList.remove('cursor', 'selectable', 'selected_resource');
                ele.parentElement.classList.remove('selectable_wrap');
            }
            else {

                const type_arg = this.game.gamedatas.asset_identifier[id];
                const asset = this.game.gamedatas.asset_cards[type_arg];
                const hand_counter = $(`hand_counter_${player_id}`);
                ele = dojo.place(this.bga.gameui.format_block('jstpl_asset_card', {
                    CARD_ID : id,
                    EXTRA_CLASSES : '',
                    acX : asset.x_y[0],
                    acY : asset.x_y[1],
                }), hand_counter);
                slot.append(ele);
                const new_width = ele.getBoundingClientRect().width;
                const new_height = ele.getBoundingClientRect().height;
                hand_counter.append(ele);
                ele.style.setProperty('--dw', new_width);
                ele.style.setProperty('--dh', new_height);
                const args = [ele, slot, null, false, true];

                cards_to_anim.push(this.game.utils.animationPromise.bind(null, ele, 'asset_counter_to_display', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
                if ($('ebd-body').classList.contains('mobile_version') && this.game.utils.shouldAnimate()) { $('asset_deck_draw').style.zIndex = '1053'; }
                cards_to_place.push(args);
            }

            i--;
        }

        dojo.query('#assets_wrap .asset').forEach(ele => {
            ele.classList.remove('cursor', 'selectable');
            ele.parentElement.classList.remove('selectable_wrap');
        });

        this.game.risk_it = true;

        if (this.game.utils.shouldAnimate()) {

            this.game.utils.updateTitlebar(_('Revealing played Assets'));

            await Promise.all(cards_to_anim.map(func => { return func(); }));
            this.game.utils.clicksOn();
            if ($('ebd-body').classList.contains('mobile_version')) { $('asset_deck_draw').style.zIndex = ''; }
        }

        else { // shouldn't animate

            if (player_id == this.bga.players.getCurrentPlayerId()) {

                cards_to_place.map(card => {

                    const ele = card[0];
                    const destination = card[1];
                    destination.append(ele);
                });
            }

            else {

                let i = selected_resources.length;
                for (let id of selected_resources) {

                    const ele = $(`asset_card_${id}`);
                    const destination = $(`spread_draw_${i}`);
                    destination.append(ele);
                    i--;
                }
            }
            this.game.utils.clicksOn();
        }
    }

    async riskReturnAssets(notif) {

        const player_id = this.bga.players.getActivePlayerId();
        const risked_cards = dojo.query('#spread_draw .asset');
        let cards_to_anim = [];
        let cards_to_place = [];

        if (player_id == this.bga.players.getCurrentPlayerId()) {

            document.querySelectorAll('.available_pitch').forEach(ele => { ele.classList.remove('available_pitch'); });
            this.game.utils.queryOrWarn('.selected_pitch', 'riskReturnAssets')?.classList.remove('selected_pitch');
            const asset_board = $(`asset_board_${player_id}`);
            asset_board.querySelectorAll('.permanent_asset').forEach(ele => {
                ele.classList.remove('selectable', 'cursor', 'selected_token', 'unnecessary_resource');
            });
            asset_board.querySelectorAll('.gear_token_border').forEach(ele => { ele.remove(); });

            for (let ele of risked_cards) {

                const id = ele.id.slice(-3).replace(/^\D+/g, '');
                const hand_slot = this.game.risk_hand_slots[id];
                const args = [ele, hand_slot];
                this.game.utils.assetDisplayToHandCalc(ele, hand_slot);
                cards_to_anim.push(this.game.utils.animationPromise.bind(null, ele, 'asset_display_to_hand', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
                cards_to_place.push(args);
            }
            this.game.utils.disableSummitBetaTokens();
        }
        else {

            if ($('ebd-body').classList.contains('mobile_version') && this.game.utils.shouldAnimate()) { $('asset_deck_draw').style.zIndex = '1053'; }

            for (let ele of risked_cards) {

                const ele_origin = ele.parentElement;
                const hand_counter = $(`hand_counter_${player_id}`);
                hand_counter.append(ele);
                const new_width = ele.getBoundingClientRect().width;
                const new_height = ele.getBoundingClientRect().height;
                ele_origin.append(ele);
                ele.style.setProperty('--dw', new_width);
                ele.style.setProperty('--dh', new_height);
                const args = [ele, hand_counter, null, false, true];
                cards_to_anim.push(this.game.utils.animationPromise.bind(null, ele, 'asset_display_to_counter', 'anim', this.game.utils.moveToNewParent(), true, false, ...args));
            }
        }

        if (this.game.utils.shouldAnimate()) {

            this.game.utils.updateTitlebar(_('Returning risked Assets to hand'));

            dojo.query('.selected_resource_wrap').forEach(ele => { ele.classList.remove('selected_resource_wrap'); });

            await Promise.all(cards_to_anim.map(func => { return func(); }));
            if ($('ebd-body').classList.contains('mobile_version')) { $('asset_deck_draw').style.zIndex = ''; }
            dojo.query('#assets_wrap .asset').forEach(ele => { ele.style.width = ''; });
            $('spread_draw').style.display = '';
            this.game.risk_it = false;
            this.game.risky_climb = false;
            this.game.utils.clicksOn();
        }

        else { // shouldn't animate

            if (player_id == this.bga.players.getCurrentPlayerId()) {

                cards_to_place.map(card => {

                    const ele = card[0];
                    const destination = card[1];
                    destination.append(ele);
                })
            }

            else {

                dojo.query('#spread_draw .asset').forEach(ele => { ele.remove(); });
            }

            $('spread_draw').style.display = '';
            this.game.risk_it = false;
            this.game.risky_climb = false;
            this.game.utils.clicksOn();
        }
    }

    // confirmRequirements (P5.6): the climber's body in the climber's tab, the other players' body elsewhere
    confirmRequirements(notif) {
        if (notif.args.player_id == this.bga.players.getCurrentPlayerId()) { return this.confirmYourRequirements(notif); }
        return this.confirmOpponentRequirements(notif);
    }

    async confirmOpponentRequirements(notif) {

        const player_id = notif.args.player_id;
        const player = this.game.gamedatas.players[player_id];
        const character_id = player.character;
        const character = this.game.gamedatas.characters[character_id];
        const board_assets = notif.args.board_assets;
        this.game.gamedatas.board_assets = board_assets;

        // Trifecta
        if (notif.args.selected_pitch === '36') {
            const trifecta_drawer_toggle = $('trifecta_drawer_toggle');
            if (trifecta_drawer_toggle.style.display !== 'block') {
                trifecta_drawer_toggle.style.display = 'block';
            }
            const trifecta_types_drawer = $('trifecta_types_drawer');
            const player = this.game.gamedatas.players[player_id];
            const name_span = this.bga.gameui.format_block('jstpl_colored_name', {
                player_id : player_id,
                color : `#${player.color}`,
                player_name : player.name,
            });
            const trifecta_types_lower = `: ${this.game.utils.trifecta_selections[player_id]}`;
            const trifecta_types_string = trifecta_types_lower.replace(/\b\w/g, char => char.toUpperCase());
            const new_types_span = document.createElement('span');
            new_types_span.classList.add('trifecta_types_span');
            new_types_span.innerHTML = trifecta_types_string;
            const player_span = document.createElement('div');
            player_span.classList.add('trifecta_drawer_row');
            player_span.insertAdjacentHTML('afterbegin', name_span);
            player_span.append(new_types_span);
            trifecta_types_drawer.append(player_span);
        }

        const cards_for_playing = [];
        const selected_resources = notif.args.selected_resources;
        for (let i=0; i<=selected_resources.length-1; i++) {
            const id = selected_resources[i];
            const type_arg = this.game.gamedatas.asset_identifier[id];
            const asset = this.game.gamedatas.asset_cards[type_arg];
            cards_for_playing.push([this.bga.gameui.format_block('jstpl_asset_card', {
                                        CARD_ID : id,
                                        EXTRA_CLASSES : 'played_asset',
                                        acX : asset.x_y[0],
                                        acY : asset.x_y[1],
                                    }), id]);
        }

        if (this.game.utils.shouldAnimate()) {

            const asset_counter_to_display = [];

            if (!this.game.risky_climb) {

                $('asset_deck_draw').style.display = 'flex';
                for (let i=1; i<=cards_for_playing.length; i++) {
                    const card = cards_for_playing[i-1];
                    const card_ele = dojo.place(card[0], `hand_counter_${player_id}`);
                }

                if ($('ebd-body').classList.contains('mobile_version') && this.game.utils.shouldAnimate()) { $('asset_deck_draw').style.zIndex = '1053'; }

                let i = 1;
                for (const card of $(`hand_counter_${player_id}`).children) {
                    const deck_draw_slot = $(`deck_draw_${i}`);
                    const next_sibling = card.nextSibling;
                    deck_draw_slot.append(card);
                    const new_width = card.getBoundingClientRect().width;
                    const new_height = card.getBoundingClientRect().height;
                    $(`hand_counter_${player_id}`).insertBefore(card, next_sibling);
                    card.style.setProperty('--dw', new_width);
                    card.style.setProperty('--dh', new_height);
                    let args = [card, deck_draw_slot, null, false, true];
                    asset_counter_to_display.push(this.game.utils.animationPromise.bind(null, card, 'asset_counter_to_display', 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
                    i++;
                }
            }

            if (!this.game.risky_climb) { this.game.utils.updateTitlebar(_('Revealing played Assets'));  }
            await Promise.all(asset_counter_to_display.map(func => { return func(); }));
            if (!this.game.risky_climb) { await new Promise(resolve => setTimeout(resolve, 1000)); }
            this.game.utils.updateTitlebar(_('Placing played Asset/s on Asset Board'));
            $('asset_deck_draw').style.zIndex = '50';
            $('spread_draw').style.zIndex = '50';
            await this.game.utils.matchBoardAssets();
            $('asset_deck_draw').style.zIndex = '';
            $('spread_draw').style.zIndex = '';
            this.game.utils.sanitizeAssetBoards();
            this.game.risk_it = false;
            if (this.game.risky_climb) { this.game.risky_climb = false; }
            $('asset_deck_draw').style.display = '';
            $('spread_draw').style.display = '';
            if ($('ebd-body').classList.contains('mobile_version')) { $('asset_deck_draw').style.zIndex = ''; }

        } else { // shouldn't animate

            if (!this.game.risky_climb) {
                for (let i=1; i<=cards_for_playing.length; i++) {
                    const card = cards_for_playing[i-1];
                    const card_ele = dojo.place(card[0], `hand_counter_${player_id}`);
                }
            }
            this.game.utils.matchBoardAssets();
            this.game.utils.sanitizeAssetBoards();
            $('spread_draw').style.display = '';
            this.game.risk_it = false;
            if (this.game.risky_climb) { this.game.risky_climb = false; }
        }

        this.game.utils.handCount(player_id, notif.args.hand_count);

        // discard used summit beta tokens
        await this.game.utils.discardPlayedSummitBetaTokens(notif.args.selected_summit_betas);
        this.game.utils.cleanSummitBetaDiscardPile();

        await this.climb(notif);
    }

    async confirmYourRequirements(notif) {

        this.game.utils.clicksOff();
        this.game.utils.disableSummitBetaTokens();

        this.game.selected_pitch = dojo.query(`.p${notif.args.selected_pitch}`)[0];
        const player_id = notif.args.player_id;
        const player = this.game.gamedatas.players[player_id];
        const character_id = player.character;
        const character = this.game.gamedatas.characters[character_id];
        const board_assets = notif.args.board_assets;
        this.game.gamedatas.board_assets = board_assets;
        this.game.gamedatas.player_token_tracker = notif.args.player_token_tracker;

        // Trifecta
        if (notif.args.selected_pitch === '36') {
            const trifecta_selected_box = $('trifecta_selected_box');
            Array.from(trifecta_selected_box.children).forEach(ele => {
                if (ele.id !== 'trifecta_title_clone' && ele.id !== 'trifecta_undo_button') {
                    ele.remove();
                }
            });
            trifecta_selected_box.style.display = '';

            const trifecta_drawer_toggle = $('trifecta_drawer_toggle');
            if (trifecta_drawer_toggle.style.display !== 'block') {
                trifecta_drawer_toggle.style.display = 'block';
            }
            const trifecta_types_drawer = $('trifecta_types_drawer');
            const player = this.game.gamedatas.players[player_id];
            const name_span = this.bga.gameui.format_block('jstpl_colored_name', {
                player_id : player_id,
                color : `#${player.color}`,
                player_name : player.name,
            });
            const trifecta_types_lower = `: ${this.game.utils.trifecta_selections[player_id]}`;
            const trifecta_types_string = trifecta_types_lower.replace(/\b\w/g, char => char.toUpperCase());
            const new_types_span = document.createElement('span');
            new_types_span.classList.add('trifecta_types_span');
            new_types_span.innerHTML = trifecta_types_string;
            const player_span = document.createElement('div');
            player_span.classList.add('trifecta_drawer_row');
            player_span.insertAdjacentHTML('afterbegin', name_span);
            player_span.append(new_types_span);
            trifecta_types_drawer.append(player_span);
            delete this.game.utils.trifecta_selections[this.bga.players.getActivePlayerId()];
        }

        dojo.query('.available_pitch').forEach((ele) => {
            ele.classList.remove('available_pitch');
            ele.nextElementSibling.nextElementSibling.classList.remove('cursor');
        });
        const selected_pitch_border = this.game.utils.queryOrWarn('.selected_pitch', 'confirmYourRequirements');
        selected_pitch_border?.nextElementSibling.nextElementSibling.classList.remove('cursor');
        selected_pitch_border?.classList.remove('selected_pitch');
        dojo.query('.gear_token_border').forEach(ele => { ele.remove(); });

        const selected_resources = notif.args.selected_resources;
        dojo.query('.selectable').forEach(ele => { ele.classList.remove('selectable'); });
        dojo.query('.selectable_wrap').forEach(ele => { ele.classList.remove('selectable_wrap'); });
        dojo.query('.selected_token').forEach(ele => {
            if (!ele.classList.contains('summit_beta')) {
                ele.classList.remove('selected_token');
            }
        });
        dojo.query('.asset.selected_resource').forEach(ele => {
            ele.classList.remove('selected_resource');
            ele.classList.add('played_asset');
        });

        this.game.gamedatas.hand_assets = { ...notif.args.hand_assets }; // an empty hand comes as []
        for (let i=0; i<=selected_resources.length-1; i++) {
            const id = selected_resources[i];
            const type_arg = this.game.gamedatas.asset_identifier[id];
            const asset = this.game.gamedatas.asset_cards[type_arg];
            const type = this.game.utils.getAssetType(type_arg);
            const technique = this.game.utils.getAssetTechnique(type_arg);

            this.game.gamedatas.resource_tracker['asset_board']['skills'][type]++;
            this.game.gamedatas.resource_tracker['asset_board']['techniques'][technique]++;
        }

        if (this.game.utils.shouldAnimate()) {

            this.game.utils.updateTitlebar(_('Placing played Asset/s on Asset Board'));
            await this.game.utils.matchBoardAssets();
            this.game.utils.sanitizeAssetBoards();
            this.game.risk_it = false;
            if (this.game.risky_climb) { this.game.risky_climb = false; }
            $('spread_draw').style.display = '';

        } else { // shouldn't animate

            this.game.utils.matchBoardAssets();
            $('assets_wrap').querySelectorAll('.selected_resource_wrap').forEach(ele => { ele.classList.remove('selected_resource_wrap'); });
            this.game.utils.sanitizeAssetBoards();
            $('spread_draw').style.display = '';
            if (this.game.risky_climb) { this.game.risky_climb = false; }
            this.game.risk_it = false;
        }

        this.game.utils.updatePlayerResources(player_id, notif.args.player_resources);
        this.game.utils.handCount(player_id, notif.args.hand_count);

        // disard used summit beta tokens
        await this.game.utils.discardPlayedSummitBetaTokens();
        this.game.utils.cleanSummitBetaDiscardPile();

        this.game.utils.resizeHand();
        await this.climb(notif);
        this.game.utils.clicksOn();
    }

    // the climb itself, for everyone: the climber's route and rope, the Water and Psych, the objectives, the points
    async climb(notif) {
        this.game.selected_pitch = dojo.query(`.p${notif.args.selected_pitch}`)[0];
        const player_id = notif.args.player_id;
        const destination_pitch_id = this.game.selected_pitch.id.slice(-2).replace(/^\D+/g, '');
        const destination_pitch_type_arg = notif.args.selected_pitch;
        this.game.model.setClimber(player_id, notif.args.climber);
        const pitch_tracker = this.game.model.getPitchTracker(player_id);
        const final_round = pitch_tracker.length === 9 ? true : false;

        // final round message
        if (final_round && !$('bga-last-turn-banner')) {
            this.bga.gameArea.addLastTurnBanner(
                _('This is the final round!')
            );
        }

        // update shared objectives tracker
        this.game.utils.updateSharedObjectivesDisplay(notif.args.shared_objectives_tracker);

        // update personal_objectives_tracker
        if (this.bga.players.isCurrentPlayerActive()) {
            this.game.utils.updatePersonalObjectivesTracker(destination_pitch_type_arg);
        }

        // update water and psych cubes, then the rope and the climber (components/Board.js)
        const water = notif.args.selected_summit_betas.includes('5') ? null : -notif.args.water_psych_requirements['water'];
        const psych = -notif.args.water_psych_requirements['psych'];
        if (this.game.utils.shouldAnimate()) { await this.game.utils.updateWaterPsych(player_id, water, psych); }
        else { this.game.utils.updateWaterPsych(player_id, water, psych); }
        await this.game.gameBoard.climb(player_id);

        this.game.gameBoard.updateTooltip(destination_pitch_id);
        const rope_num = this.game.gamedatas.pitch_tracker[player_id].length-1;
        $(`rope_num_${player_id}`).innerHTML = `${8 - rope_num}`;

        // points tracker
        this.bga.playerPanels.getScoreCounter(player_id).incValue(notif.args.new_points);

        this.game.utils.addTooltipsToLog();
    }

    async confirmBail(notif) {

        this.game.utils.clicksOff();
        this.game.utils.disableSummitBetaTokens();

        const player_id = notif.args.player_id;
        const from = this.game.model.getPosition(player_id);
        this.game.model.setClimber(player_id, notif.args.climber);
        await this.game.utils.updateWaterPsych(player_id, -1, -1);
        await this.game.gameBoard.moveClimber(player_id, from);
        const bailing_pitch = document.querySelector('.bailing_pitch');
        if (bailing_pitch) { bailing_pitch.classList.remove('bailing_pitch'); }
    }

    async rollDie(notif) {

        this.game.utils.clicksOff();

        const face_rolled = notif.args.face_rolled;
        this.game.risky_climb = notif.args.risky_climb;
        if (notif.args.risky_climb) { this.game.risk_it = true; }
        const risk_summit_beta = notif.args.risk_summit_beta;
        const risk_die = $('risk_die');
        const die_wrapper = $('die_wrapper');

        if (this.game.utils.shouldAnimate()) {
            if (Object.keys(notif.args.climbing_card_info).length > 0) { await this.game.utils.retractClimbingCard(); }
            this.game.utils.updateTitlebar(_('Rolling Risk Die'));

            die_wrapper.style.display = 'block';
            this.game.utils.animationPromise(die_wrapper, 'roll_die_wrapper', 'anim', null, false, false);
            let die_face_class = null;
            switch (face_rolled) {
                case 1:
                    die_face_class = 'risk_checkmark';
                    break;
                case 2:
                    die_face_class = 'risk_cards';
                    break;
                case 3:
                    die_face_class = 'risk_card_and_psych';
                    break;
            }

            const die_face = dojo.place(`<div id="die_face_${face_rolled}" class="risk_face ${die_face_class} risk_face_reveal"></div>`, 'die_wrapper');
            die_face.style.transform = 'none';

            await this.game.utils.animationPromise(risk_die, 'roll_die', 'anim', {
                after: () => { risk_die.style.display = 'none'; }
            }, false, true);

            if (!(risk_summit_beta && [2, 3].includes(face_rolled))) {
                await (async function() { return new Promise(resolve => setTimeout(resolve, 1500)) })();
                await this.game.utils.animationPromise(die_wrapper, 'remove_die', 'anim', null, false, true);
                die_face.remove();
                die_wrapper.style.display = '';
                die_wrapper.classList.remove('roll_die_wrapper');
                risk_die.style.display = '';
            }
            this.game.utils.clicksOn();
        }
        else { // shouldn't animate

            if (risk_summit_beta && [2, 3].includes(face_rolled)) {
                const die_wrapper = $('die_wrapper');
                die_wrapper.style.display = 'block';
                die_wrapper.style.marginRight = '-51.2vmin';
                risk_die.style.display = 'none';
                let die_face = null;
                if (face_rolled === 2) { die_face = dojo.place(`<div id="die_face_2" class="risk_face risk_cards"></div>`, 'die_wrapper'); }
                else if (face_rolled ===3) { die_face = dojo.place(`<div id="die_face_3" class="risk_face risk_card_and_psych"></div>`, 'die_wrapper'); }
                die_face.style.transform = 'none';
            }

            this.game.utils.clicksOn();
        }
    }

    async retractRiskDie(notif) {

        this.game.statusBar.clear();

        const die_wrapper = $('die_wrapper');
        const risk_die = $('risk_die');
        const die_face = die_wrapper.lastElementChild;

        if (this.game.utils.shouldAnimate()) {
            await this.game.utils.animationPromise(die_wrapper, 'remove_die', 'anim', null, false, true);
            die_wrapper.classList.remove('roll_die_wrapper');
            die_wrapper.style = '';
        }

        else { die_wrapper.style.marginRight = '-77.8vmin'; }

        die_face.remove();
        die_wrapper.style.display = '';
        risk_die.style.display = '';
    }
}
