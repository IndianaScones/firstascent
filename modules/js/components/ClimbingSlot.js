import { CardPopup } from './CardPopup.js';

// The Climbing Card in play (P5.7; MIGRATION_PLAN.md §3.2, Phase P5): its popup, #climbing_slot, and its way from the deck to
// the discard pile. One instance, made in Game's constructor, kept as this.climbingSlot. The record, the Hide/Show button and
// the dimmer are CardPopup's.
//  - A card is drawn into the popup (draw), or comes from the Crimper's display (receive); retract() lays it next to the pile
//    while its effects run, and discard() puts it on the pile.
//  - One retract at a time: a second caller gets the first one's promise, and discard() waits for it.
//  - What an option costs and does is Utils' and Game.js' until P5.8.
// $, dojo and _ are globals, as in Utils.js.
export class ClimbingSlot extends CardPopup {
    reset() {
        super.reset();
        this.retracting = null; // the retract in flight
    }

    element() { return $('climbing_slot'); }
    targets() { return $('climbing_slot'); }
    exempt() { return ['#assets_wrap .hand_token_wrap']; } // a hand token (the Jesus Piece) leaves it open
    buttonText() { return this.state.shown ? _('Hide card') : _('Show card'); }

    // The page load: the top of the pile, the card laid next to it, and the card in the popup (states 21 and 27). The popup is
    // in the title bar's wrapper.
    setup(gamedatas, titlebar_extras_wrapper) {
        this.reset();
        titlebar_extras_wrapper.append($('climbing_slot'));

        if (gamedatas.climbing_discard_top_card) { this.layOnPile(this.placeCard(gamedatas.climbing_discard_top_card, 'climbing_discard_90')); }
        if (Object.keys(gamedatas.climbing_in_play).length > 0 && gamedatas.current_state != 'crimperClimbingCards') {
            const [id, type_arg] = Object.entries(gamedatas.climbing_in_play)[0];
            this.placeCard({ id, type_arg }, 'climbing_discard_straightened');
        }

        if (['climbingCard', 'addTokenToPitch'].includes(gamedatas.current_state)) {
            const card = gamedatas.climbing_card_info;
            this.placeCard(card, 'climbing_slot');
            Object.assign(this.state, { cards: [card], shown: true });
        }
        this.render();
    }

    // A state that shows the card is entered. A card already laid next to the pile (state 27, once the type of token is
    // confirmed) comes back to the popup, as after a page load.
    enter(onSelect = null) {
        const retracted = $('climbing_discard_straightened').firstElementChild;
        if (this.state.cards.length === 0 && retracted) {
            $('climbing_slot').append(retracted);
            const id = retracted.id.slice(-3).replace(/^\D+/g, '');
            this.state.cards = [{ id, type_arg: this.game.gamedatas.climbing_card_identifier[id] }];
        }
        super.enter(onSelect);
    }

    // the two options of the card
    renderCards() {
        const { cards, chosen, moving } = this.state;
        for (const card of cards) {
            for (const option of ['a', 'b']) {
                const ele = this.cardElement(card)?.querySelector(`.${option}`);
                ele?.classList.toggle('selected_choice', option === chosen);
                this.renderClickable(ele, this.onSelect && !moving ? () => this.onSelect(option) : null);
            }
        }
    }

    // a card from the deck
    async draw(card) {
        const run = this.run;
        Object.assign(this.state, { cards: [card], shown: true, moving: true, chosen: null, ready: false });
        this.render();

        const climbing_slot = $('climbing_slot');
        if (this.game.utils.shouldAnimate()) {
            const climbing_deck = $('climbing_deck');
            const climbing_card_flip = this.placeFlipCard(card);
            climbing_deck.style.zIndex = '200';
            this.game.utils.animationPromise(climbing_card_flip.firstElementChild, 'flip_transform', 'anim', null, false, true);
            await this.game.utils.animationPromise(climbing_card_flip, 'climbing_card_straighten', 'anim', null, true, false);
            if (run !== this.run) { return; }

            const climbing_card_div = this.placeCard(card, 'climbing_deck_straightened');
            climbing_slot.append(climbing_card_div);
            const climbing_card_box = climbing_card_div.getBoundingClientRect();
            $('climbing_deck_straightened').append(climbing_card_div);
            climbing_card_div.style.setProperty('--dw', `${climbing_card_box.width}px`);
            climbing_card_div.style.setProperty('--dh', `${climbing_card_box.height}px`);

            const land = this.liftForFlight();
            const args = [climbing_card_div, climbing_slot, null, false, true];
            await this.game.utils.animationPromise(climbing_card_div, 'climbing_card_to_slot', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
            land();
            climbing_deck.style.zIndex = '199';
            if (run !== this.run) { return; }

        } else { this.placeCard(card, climbing_slot); }

        this.state.moving = false;
        this.render();
    }

    // the card the Crimper chose, from the display
    async receive(card, ele) {
        const run = this.run;
        Object.assign(this.state, { cards: [card], shown: true, moving: true, chosen: null, ready: false });

        const climbing_slot = $('climbing_slot');
        if (this.game.utils.shouldAnimate()) {
            const start_pos = ele.getBoundingClientRect();
            this.render();
            climbing_slot.append(ele);
            const end_pos = ele.getBoundingClientRect();

            dojo.setStyle(ele.id, {
                'top' : `${start_pos.top - end_pos.top}px`,
                'left' : `${start_pos.left - end_pos.left}px`,
                'width' : `${start_pos.width}px`,
                'height' : `${start_pos.height}px`
            });
            ele.style.setProperty('--dw', `${end_pos.width}px`);
            ele.style.setProperty('--dh', `${end_pos.height}px`);

            const args = [ele, climbing_slot];
            await this.game.utils.animationPromise(ele, 'climbing_card_crimper_to_slot', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
            dojo.setStyle(ele, {
                'top' : '',
                'left' : '',
                'width' : '',
                'height' : ''
            });
            if (run !== this.run) { return; }

        } else { climbing_slot.append(ele); }

        this.state.moving = false;
        this.render();
    }

    // The card goes from the popup to its place next to the pile, one retract at a time: returns the promise of the one in
    // flight, or null when there is no card to retract.
    retract() {
        if (this.retracting === null && $('climbing_slot').firstElementChild) {
            const retracting = this.flyToSide().finally(() => { if (this.retracting === retracting) { this.retracting = null; } });
            this.retracting = retracting;
        }
        return this.retracting;
    }

    async flyToSide() {
        const run = this.run;
        const card_ele = $('climbing_slot').firstElementChild;

        // a card hidden by the player appears before it moves
        Object.assign(this.state, { shown: true, moving: true, chosen: null, ready: false });
        this.render();

        const destination = $('climbing_discard_straightened');
        if (this.game.utils.shouldAnimate()) {

            // the title says what happens; it comes back unless somebody has written it since, as the buttons do unless the
            // bar was rebuilt
            const title = $('pagemaintitletext');
            const title_before = title.innerHTML;
            const buttons = dojo.query('#generalactions > .action-button');
            buttons.forEach(ele => { ele.style.display = 'none'; });
            this.game.utils.updateTitlebar(_('Discarding Climbing Card'));
            const title_written = title.innerHTML;

            const args = [card_ele, destination, null, false, true];
            await this.game.utils.animationPromise(card_ele, 'climbing_card_slot_to_display', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
            if (run !== this.run) { return; }

            if (title.innerHTML === title_written) { this.game.statusBar.setTitleHtml(title_before); }
            buttons.forEach(ele => { ele.style.display = ''; });

        } else { destination.append(card_ele); }

        Object.assign(this.state, { cards: [], shown: false, moving: false });
        this.render();
    }

    // the card laid next to the pile goes on it, once it has landed
    async discard() {
        await this.retracting;
        const card_ele = $('climbing_discard_straightened').firstElementChild;
        const args = [card_ele, $('climbing_discard_90'), 3];
        await this.game.utils.animationPromise(card_ele, 'climbing_card_discard', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
        card_ele.classList.remove('drawn_climbing');
        this.cleanPile();
    }

    // moveToNewParent measures without the popup's own transform. The slot is centred by one (translateX(-50%)), so its part
    // is added back: without it the card lands half its popup's width off.
    toPile(ele) {
        const { before, after } = this.game.utils.moveToNewParent();
        return {
            before: (...params) => {
                const result = before(...params);
                const popup = ele.parentElement;
                const left = ele.getBoundingClientRect().left;
                popup.style.transform = 'none';
                const shift = ele.getBoundingClientRect().left - left;
                popup.style.transform = '';
                ele.style.setProperty('--dx', `${parseFloat(ele.style.getPropertyValue('--dx')) + shift}px`);
                return result;
            },
            after,
        };
    }

    // cards go straight from a popup to the pile, together; the last one ends on top
    async flyToPile(...cards) {
        const run = this.run;
        const climbing_discard_90 = $('climbing_discard_90');
        for (const ele of cards) {
            const origin = ele.parentElement;
            climbing_discard_90.append(ele);
            const size = ele.getBoundingClientRect();
            origin.append(ele);
            ele.style.setProperty('--dw', size.width + 'px');
            ele.style.setProperty('--dh', size.height + 'px');
        }
        await Promise.all(cards.map(ele => {
            const args = [ele, climbing_discard_90, 3];
            return this.game.utils.animationPromise(ele, 'climbing_card_slot_to_discard', 'anim', this.toPile(ele), false, true, ...args);
        }));
        if (run !== this.run) { return; }

        for (const ele of cards) { this.layOnPile(ele); }
        this.cleanPile();
    }

    layOnPile(ele) {
        $('climbing_discard_90').append(ele);
        ele.classList.remove('drawn_climbing');
    }

    // only the pile's top card stays on the page
    cleanPile() {
        const discard_pile = $('climbing_discard_90');
        while (discard_pile.childElementCount > 1) { discard_pile.removeChild(discard_pile.firstElementChild); }
    }

    // the end of a turn: a card still there goes to the pile (a player who quit), also from a popup the player hid
    async putAway() {
        await this.retracting;
        const card_ele = $('climbing_slot').firstElementChild;
        if (card_ele) {
            Object.assign(this.state, { shown: true, moving: true, closable: false, chosen: null, ready: false });
            this.render();
            await this.flyToPile(card_ele);
        }
        else if ($('climbing_discard_straightened').firstElementChild) { await this.discard(); }

        Object.assign(this.state, { cards: [], shown: false, moving: false });
        this.render();
    }
}
