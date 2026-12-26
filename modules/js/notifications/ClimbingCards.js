// The Climbing Card's notifications (P5.7; MIGRATION_PLAN.md §3.2, §4.3.1, Phase P5): the draw, the Cool-headed Crimper's two
// cards and the choice between them, the pass, the undo, and the clean-up at the end of a climber's turn. The registrations
// stay in Game.setupNotifications, in the promise form. One instance, made in Game's constructor, kept as
// this.climbingCardNotifications. What a card does is still in Game.js (P5.8).
// $, dojo and _ are globals, as in Utils.js.
export class ClimbingCardNotifications {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    async drawClimbingCard(notif) {

        this.game.utils.updateTitlebar(_('Drawing Climbing Card'));
        this.game.statusBar.clear();
        const climbing_slot = $('climbing_slot');
        climbing_slot.style.display = 'block';

        let climbing_card_info = notif.args.climbing_card_info;
        const climbing_card = this.game.gamedatas.climbing_cards[climbing_card_info.type_arg];

        if (this.game.utils.shouldAnimate()) {

            const climbing_card_flip = dojo.place(this.bga.gameui.format_block('jstpl_flip_card', {
                card_id : climbing_card_info.id,
                extra_classes : '',
                back_type : 'climbing climbing_back_for_flip',
                front_type : 'climbing',
                cX : climbing_card.x_y[0],
                cY : climbing_card.x_y[1],
            }), 'climbing_deck');

            const animateClimbingCard = async () => {

                $('climbing_deck').style.zIndex = '200';
                this.game.utils.animationPromise(climbing_card_flip.firstElementChild, 'flip_transform', 'anim', null, false, true);
                await this.game.utils.animationPromise(climbing_card_flip, 'climbing_card_straighten', 'anim', null, true, false);
                const climbing_card_div = dojo.place(this.bga.gameui.format_block('jstpl_climbing_card', {
                    CARD_ID : climbing_card_info.id,
                    ccX : climbing_card.x_y[0],
                    ccY : climbing_card.x_y[1],
                    a_height : climbing_card.height_top_a[0],
                    a_top : climbing_card.height_top_a[1],
                    b_height : climbing_card.height_top_b[0],
                    b_top : climbing_card.height_top_b[1],
                }), 'climbing_deck_straightened');
                climbing_slot.append(climbing_card_div);
                const climbing_card_box = climbing_card_div.getBoundingClientRect();
                const dest_width = climbing_card_box.width;
                const dest_height = climbing_card_box.height;
                $('climbing_deck_straightened').append(climbing_card_div);
                climbing_card_div.style.setProperty('--dw', `${dest_width}px`);
                climbing_card_div.style.setProperty('--dh', `${dest_height}px`);

                this.game.utils.moveClimbingSlotBehindPageTitle();
                this.game.utils.freezeScroll();
                let args = [climbing_card_div, climbing_slot, null, false, true];
                await this.game.utils.animationPromise(climbing_card_div, 'climbing_card_to_slot', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
                this.game.utils.restoreClimbingSlot();
                this.game.utils.unfreezeScroll();
                $('climbing_dimmer').classList.add('dim_bg');

                if (this.bga.players.isCurrentPlayerActive()) {
                    const bound_handler = this.game.climbingCardState.onSelectChoice.bind(this.game.climbingCardState);
                    const choice_top = $(`${climbing_card_info.id}_top`);
                    choice_top.onclick = bound_handler;
                    this.game.climbing_card_choice_handlers.push(choice_top);
                    choice_top.classList.add('cursor');
                    const choice_bottom = $(`${climbing_card_info.id}_bottom`);
                    choice_bottom.onclick = bound_handler;
                    this.game.climbing_card_choice_handlers.push(choice_bottom);
                    choice_bottom.classList.add('cursor');
                }
                $('climbing_deck').style.zIndex = '199';
                this.game.utils.climbingTooltip(`climbing_card_${climbing_card_info.id}`, climbing_card_info.type_arg);
            }
            await animateClimbingCard();

        } else { // shouldn't animate
            const climbing_card_div = dojo.place(this.bga.gameui.format_block('jstpl_climbing_card', {
                CARD_ID : climbing_card_info.id,
                ccX : climbing_card.x_y[0],
                ccY : climbing_card.x_y[1],
                a_height : climbing_card.height_top_a[0],
                a_top : climbing_card.height_top_a[1],
                b_height : climbing_card.height_top_b[0],
                b_top : climbing_card.height_top_b[1],
            }), 'climbing_slot');
            $('climbing_dimmer').classList.add('dim_bg');

            if (this.bga.players.isCurrentPlayerActive()) {
                const bound_handler = this.game.climbingCardState.onSelectChoice.bind(this.game.climbingCardState);
                const choice_top = $(`${climbing_card_info.id}_top`);
                choice_top.onclick = bound_handler;
                this.game.climbing_card_choice_handlers.push(choice_top);
                choice_top.classList.add('cursor');
                const choice_bottom = $(`${climbing_card_info.id}_bottom`);
                choice_bottom.onclick = bound_handler;
                this.game.climbing_card_choice_handlers.push(choice_bottom);
                choice_bottom.classList.add('cursor');
            }
            this.game.utils.climbingTooltip(`climbing_card_${climbing_card_info.id}`, climbing_card_info.type_arg);
        }
    }

    async crimperDrawsClimbingCards(notif) {

        this.game.utils.updateTitlebar(_('Drawing Climbing Cards'));
        this.game.statusBar.clear();
        const crimper_display = $('crimper_display');
        const crimper_display_1 = $('crimper_display_1');
        const crimper_display_2 = $('crimper_display_2');
        crimper_display.style.display = 'block';

        let card_1_info = notif.args.climbing_card_info_1;
        let card_2_info = notif.args.climbing_card_info_2;
        const card_1 = this.game.gamedatas.climbing_cards[card_1_info.type_arg];
        const card_2 = this.game.gamedatas.climbing_cards[card_2_info.type_arg];

        if (this.game.utils.shouldAnimate()) {

            $('crimper_draw').style.display = 'block';

            const card_1_flip = dojo.place(this.bga.gameui.format_block('jstpl_flip_card', {
                card_id : card_1_info.id,
                extra_classes : '',
                back_type : 'climbing climbing_back_for_flip',
                front_type : 'climbing',
                cX : card_1.x_y[0],
                cY : card_1.x_y[1],                    
            }), 'climbing_deck');
            const card_2_flip = dojo.place(this.bga.gameui.format_block('jstpl_flip_card', {
                card_id : card_2_info.id,
                extra_classes : '',
                back_type : 'climbing climbing_back_for_flip',
                front_type : 'climbing',
                cX : card_2.x_y[0],
                cY : card_2.x_y[1],                    
            }), 'climbing_deck');

            $('climbing_deck').style.zIndex = '200';
            this.game.utils.animationPromise(card_1_flip.firstElementChild, 'flip_transform', 'anim', null, false, false);
            this.game.utils.animationPromise(card_1_flip, 'crimper_first_card_straighten', 'anim', null, true, false);
            this.game.utils.animationPromise(card_2_flip.firstElementChild, 'flip_transform', 'anim', null, false, false);
            await this.game.utils.animationPromise(card_2_flip, 'crimper_second_card_straighten', 'anim', null, true, false);

            document.querySelectorAll('#crimper_draw > *').forEach(ele => { ele.style.transform = 'rotate(0deg)'; });
            const card_1_div = dojo.place(this.bga.gameui.format_block('jstpl_climbing_card', {
                CARD_ID : card_1_info.id,
                ccX : card_1.x_y[0],
                ccY : card_1.x_y[1],
                a_height : card_1.height_top_a[0],
                a_top : card_1.height_top_a[1],
                b_height : card_1.height_top_b[0],
                b_top : card_1.height_top_b[1],
            }), 'crimper_draw_1');
            const card_2_div = dojo.place(this.bga.gameui.format_block('jstpl_climbing_card', {
                CARD_ID : card_2_info.id,
                ccX : card_2.x_y[0],
                ccY : card_2.x_y[1],
                a_height : card_2.height_top_a[0],
                a_top : card_2.height_top_a[1],
                b_height : card_2.height_top_b[0],
                b_top : card_2.height_top_b[1],
            }), 'crimper_draw_2');
            const args_1 = [card_1_div, $('crimper_display_1'), null, false, true];
            const args_2 = [card_2_div, $('crimper_display_2'), null, false, true];

            this.game.utils.moveClimbingSlotBehindPageTitle();
            this.game.utils.freezeScroll();
            this.game.utils.animationPromise(card_1_div, 'climbing_card_to_slot', 'anim', this.game.utils.moveToNewParent(), false, true, ...args_1);
            await this.game.utils.animationPromise(card_2_div, 'climbing_card_to_slot', 'anim', this.game.utils.moveToNewParent(), false, true, ...args_2);
            this.game.utils.restoreClimbingSlot();
            this.game.utils.unfreezeScroll();
            dojo.setStyle(card_1_div.id, {
                'top' : '',
                'left' : '',
                'width' : '',
                'height' : ''
            });
            dojo.setStyle(card_2_div.id, {
                'top' : '',
                'left' : '',
                'width' : '',
                'height' : ''
            })
            $('climbing_deck').style.zIndex = '199';
            $('climbing_dimmer').classList.add('dim_bg');

            this.game.utils.climbingTooltip(`climbing_card_${card_1_info.id}`, card_1_info.type_arg);
            this.game.utils.climbingTooltip(`climbing_card_${card_2_info.id}`, card_2_info.type_arg);

            $('crimper_draw').style.display = '';
        }

        else { // shouldn't animate

            const card_1_div = dojo.place(this.bga.gameui.format_block('jstpl_climbing_card', {
                CARD_ID : card_1_info.id,
                ccX : card_1.x_y[0],
                ccY : card_1.x_y[1],
                a_height : card_1.height_top_a[0],
                a_top : card_1.height_top_a[1],
                b_height : card_1.height_top_b[0],
                b_top : card_1.height_top_b[1],
            }), 'crimper_display_1');
            const card_2_div = dojo.place(this.bga.gameui.format_block('jstpl_climbing_card', {
                CARD_ID : card_2_info.id,
                ccX : card_2.x_y[0],
                ccY : card_2.x_y[1],
                a_height : card_2.height_top_a[0],
                a_top : card_2.height_top_a[1],
                b_height : card_2.height_top_b[0],
                b_top : card_2.height_top_b[1],
            }), 'crimper_display_2');
            $('climbing_deck').style.zIndex = '199';
            $('climbing_dimmer').classList.add('dim_bg');
        }
    }

    async passedClimbingCard(notif) {

        if ($('climbing_slot').firstElementChild) { await this.game.utils.retractClimbingCard(); }
        const climbing_div = $('climbing_discard_straightened').firstElementChild;
        const destination = $('climbing_discard_90');

        if (this.game.utils.shouldAnimate()) {
            await this.game.utils.discardClimbingCard();

        } else { // shouldn't animate

            destination.append(climbing_div);
            climbing_div.classList.remove('drawn_climbing');
        }
        this.game.utils.cleanClimbingDiscardPile();
        if ($('pass_message')) { $('pass_message').remove(); }
    }

    async confirmCrimperClimbingCard(notif) {

        const chosen_id = notif.args.chosen_id;
        const discard_id = notif.args.discard_id;
        const chosen_ele = document.getElementById(`climbing_card_${chosen_id}`);
        const discard_ele = document.getElementById(`climbing_card_${discard_id}`);
        const discard_straightened = document.getElementById('climbing_discard_straightened');
        const climbing_discard = document.getElementById('climbing_discard');
        const climbing_discard_90 = document.getElementById('climbing_discard_90');
        const climbing_slot = document.getElementById('climbing_slot');
        const crimper_display = document.getElementById('crimper_display');
        const chosen_type_arg = notif.args.chosen_type_arg;

        $('climbing_dimmer').classList.remove('dim_bg');
        climbing_slot.style.display = 'block';
        chosen_ele.classList.remove('selected_asset');
        for (let ele of [...$('crimper_display').children]) { ele.style.left = ''; }
        chosen_ele.onclick = null;
        discard_ele.onclick = null;
        chosen_ele.classList.remove('cursor');
        discard_ele.classList.remove('cursor');

        this.game.gamedatas.current_state = ['2', '6', '36', '41', '50', '54', '63'].includes(chosen_type_arg) ? 'addTokenToPitch' : 'climbingCard';

        if (this.game.utils.shouldAnimate()) {

            let chosen_direction = null;
            if (chosen_ele.id === $('crimper_display_1').firstElementChild.id) { chosen_direction = 'left'; }
            else if (chosen_ele.id === $('crimper_display_2').firstElementChild.id) { chosen_direction = 'right'; }

            // discard unchosen card
            this.game.utils.updateTitlebar(_('Discarding extra Climbing Card'));

            const origin = discard_ele.parentElement;
            climbing_discard_90.append(discard_ele);
            const size = discard_ele.getBoundingClientRect();
            origin.append(discard_ele);
            discard_ele.style.setProperty('--dw', size.width + 'px');
            discard_ele.style.setProperty('--dh', size.height + 'px');

            const discard_args = [discard_ele, climbing_discard_90, 3];
            await this.game.utils.animationPromise(discard_ele, 'climbing_card_slot_to_discard', 'anim', this.game.utils.moveToNewParent(), false, true, ...discard_args);

            discard_ele.classList.remove('drawn_climbing');
            this.game.utils.cleanClimbingDiscardPile();

            // move chosen card to climbing_slot
            const start_pos = chosen_ele.getBoundingClientRect();
            climbing_slot.append(chosen_ele);
            const end_pos = chosen_ele.getBoundingClientRect();
            let x_diff = Math.abs(end_pos.left - start_pos.left);
            if (chosen_direction === 'left') { x_diff = -x_diff; }
            const y_diff = -(end_pos.top - start_pos.top);

            dojo.setStyle(chosen_ele.id, {
                'top' : `${y_diff}px`,
                'left' : `${x_diff}px`,
                'width' : `${start_pos.width}px`,
                'height' : `${start_pos.height}px`
            });
            chosen_ele.style.setProperty('--dw', `${end_pos.width}px`);
            chosen_ele.style.setProperty('--dh', `${end_pos.height}px`);

            const chosen_args = [chosen_ele, climbing_slot];
            await this.game.utils.animationPromise(chosen_ele, 'climbing_card_crimper_to_slot', 'anim', this.game.utils.moveToNewParent(), false, true, ...chosen_args);
            dojo.setStyle(chosen_ele.id, {
                'top' : '',
                'left' : '',
                'width' : '',
                'height' : ''
            });
            $('climbing_dimmer').classList.add('dim_bg');

            if (this.bga.players.isCurrentPlayerActive()) {
                const bound_handler = this.game.climbingCardState.onSelectChoice.bind(this.game.climbingCardState);
                const choice_top = $(`${chosen_id}_top`);
                choice_top.onclick = bound_handler;
                this.game.climbing_card_choice_handlers.push(choice_top);
                choice_top.classList.add('cursor');
                const choice_bottom = $(`${chosen_id}_bottom`);
                choice_bottom.onclick = bound_handler
                this.game.climbing_card_choice_handlers.push(choice_bottom);
                choice_bottom.classList.add('cursor');
            }

            crimper_display.style.display = '';
            while ($('summit_discard').childElementCount > 1) { $('summit_discard').firstElementChild.remove(); }

            if (!['2', '6', '36', '41', '50', '54', '63'].includes(chosen_type_arg)) { this.game.utils.checkClimbingChoices(); }

            // set popup to close if user clicks x or outside of element
            const closePopup = () => {
                if ($('show_hide_card_button')) { $('show_hide_card_button').click(); } // (g): with no Show/Hide button the card stays shown, unregistered

                this.game.outsideClick.close('climbingCard');
            };

            // start listener
            this.game.outsideClick.open('climbingCard', climbing_slot, closePopup, { exempt: ['#assets_wrap .hand_token_wrap'] }); // a hand token (the Jesus Piece) leaves it open
        }

        else { // shouldn't animate

            $('climbing_discard_90').append(discard_ele);
            $('climbing_dimmer').classList.add('dim_bg');
            climbing_slot.append(chosen_ele);
            crimper_display.style.display = '';
            this.game.utils.cleanClimbingDiscardPile();

            if (this.bga.players.isCurrentPlayerActive()) {
                const bound_handler = this.game.climbingCardState.onSelectChoice.bind(this.game.climbingCardState);
                const choice_top = $(`${chosen_id}_top`);
                choice_top.onclick = bound_handler;
                this.game.climbing_card_choice_handlers.push(choice_top);
                choice_top.classList.add('cursor');
                const choice_bottom = $(`${chosen_id}_bottom`);
                choice_bottom.onclick = bound_handler;
                this.game.climbing_card_choice_handlers.push(choice_bottom);
                choice_bottom.classList.add('cursor');
            }

            if (!['2', '6', '36', '41', '50', '54', '63'].includes(chosen_type_arg)) { this.game.utils.checkClimbingChoices(); }
        }
    }

    undoClimbingCleanup(notif) {
        const player_id = this.bga.players.getActivePlayerId();
        const character = this.game.gamedatas.player_names_and_colors[player_id]['character'];
        if (character === '10' && $('climbing_slot').firstElementChild) {
            $('climbing_slot').firstElementChild.remove();
        }
    }

    async cleanUpClimbOrRest(notif) {

        // close portaledge
        await this.game.portaledge.close();
        // discard climbing card
        const climbing_slot = $('climbing_slot');
        const climbing_discard_straightened = $('climbing_discard_straightened');
        if (climbing_slot.firstElementChild) {
            const climbing_div = climbing_slot.firstElementChild;
            const origin = climbing_div.parentElement;
            $('climbing_discard_90').append(climbing_div);
            const size = climbing_div.getBoundingClientRect();
            origin.append(climbing_div);
            climbing_div.style.setProperty('--dw', size.width + 'px');
            climbing_div.style.setProperty('--dh', size.height + 'px');

            const discard_args = [climbing_div, $('climbing_discard_90'), 3];
            await this.game.utils.animationPromise(climbing_div, 'climbing_card_slot_to_discard', 'anim', this.game.utils.moveToNewParent(), false, true, ...discard_args);

        } else if (climbing_discard_straightened.firstElementChild) {
            if (this.game.utils.shouldAnimate()) { await this.game.utils.discardClimbingCard(); }
            else { // shouldn't animate
                const climbing_div = climbing_discard_straightened.firstElementChild;
                $('climbing_discard_90').append(climbing_div);
                climbing_div.classList.remove('drawn_climbing');
                this.game.utils.cleanClimbingDiscardPile();
            }
        }

        this.game.climbing_card_info = [];
    }
}
