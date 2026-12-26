import { CardPopup } from './CardPopup.js';

// The Cool-headed Crimper's two Climbing Cards (P5.7; MIGRATION_PLAN.md §3.2, Phase P5): the popup #crimper_display, where one
// of them is chosen (state 60), and #crimper_draw on the deck, where they turn over. One instance, made in Game's constructor,
// kept as this.crimperDisplay. The record, the Hide/Show button and the dimmer are CardPopup's. At a table without the Crimper
// the elements don't exist and no card ever comes here.
// $, dojo and _ are globals, as in Utils.js.
export class CrimperDisplay extends CardPopup {
    element() { return $('crimper_display'); }
    targets() { return [$('crimper_display_1'), $('crimper_display_2')]; }
    exempt() { return []; }
    buttonText() { return this.state.shown ? _('Hide cards') : _('Show cards'); }

    // the elements, when the Crimper joins the table (the page load, or the character's Confirm): each one if it is missing
    build() {
        if (!$('crimper_draw')) {
            $('climbing_deck').insertAdjacentHTML('beforeend',
                `<span id="crimper_draw">
                    <span id="crimper_draw_1"></span>
                    <span id="crimper_draw_2"></span>
                </span>`
            );
        }
        if (!$('crimper_display')) {
            $('climbing_slot').insertAdjacentHTML('afterend',
                `<span id="crimper_display" data-fa-hideable>
                    <span id="crimper_display_1"></span>
                    <span id="crimper_display_2"></span>
                </span>`
            );
        }
    }

    // the page load, after the characters: the two cards of a choice that is still open
    setup(gamedatas) {
        this.reset();
        if (gamedatas.crimper_cards) {
            const cards = gamedatas.crimper_cards;
            this.placeCard(cards[0], 'crimper_display_1');
            this.placeCard(cards[1], 'crimper_display_2');
            Object.assign(this.state, { cards: [cards[0], cards[1]], shown: true });
        }
        this.render();
    }

    renderCards() {
        const { cards, chosen, moving } = this.state;
        for (const card of cards) {
            const ele = this.cardElement(card);
            ele?.classList.toggle('selected_asset', card.id === chosen);
            this.renderClickable(ele, this.onSelect && !moving ? () => this.onSelect(card.id) : null);
        }
    }

    // two cards from the deck
    async draw(card_1, card_2) {
        const run = this.run;
        Object.assign(this.state, { cards: [card_1, card_2], shown: true, moving: true, chosen: null, ready: false });
        this.render();

        if (this.game.utils.shouldAnimate()) {
            const climbing_deck = $('climbing_deck');
            const crimper_draw = $('crimper_draw');
            crimper_draw.style.display = 'block';

            const card_1_flip = this.placeFlipCard(card_1);
            const card_2_flip = this.placeFlipCard(card_2);
            climbing_deck.style.zIndex = '200';
            this.game.utils.animationPromise(card_1_flip.firstElementChild, 'flip_transform', 'anim', null, false, false);
            this.game.utils.animationPromise(card_1_flip, 'crimper_first_card_straighten', 'anim', null, true, false);
            this.game.utils.animationPromise(card_2_flip.firstElementChild, 'flip_transform', 'anim', null, false, false);
            await this.game.utils.animationPromise(card_2_flip, 'crimper_second_card_straighten', 'anim', null, true, false);
            if (run !== this.run) { return; }

            for (const ele of crimper_draw.children) { ele.style.transform = 'rotate(0deg)'; }
            const card_1_div = this.placeCard(card_1, 'crimper_draw_1');
            const card_2_div = this.placeCard(card_2, 'crimper_draw_2');
            const args_1 = [card_1_div, $('crimper_display_1'), null, false, true];
            const args_2 = [card_2_div, $('crimper_display_2'), null, false, true];

            const land = this.liftForFlight();
            this.game.utils.animationPromise(card_1_div, 'climbing_card_to_slot', 'anim', this.game.utils.moveToNewParent(), false, true, ...args_1);
            await this.game.utils.animationPromise(card_2_div, 'climbing_card_to_slot', 'anim', this.game.utils.moveToNewParent(), false, true, ...args_2);
            land();
            climbing_deck.style.zIndex = '199';
            for (const ele of crimper_draw.children) { ele.style.transform = ''; }
            crimper_draw.style.display = '';
            if (run !== this.run) { return; }

        } else {
            this.placeCard(card_1, 'crimper_display_1');
            this.placeCard(card_2, 'crimper_display_2');
        }

        this.state.moving = false;
        this.render();
    }

    // the choice: the other card goes to the pile, then the chosen one to the Climbing Card's popup
    async confirmChoice(chosen, discard_id) {
        const run = this.run;
        const slot = this.game.climbingSlot;
        const chosen_ele = this.cardElement(chosen);
        const discard_ele = this.cardElement({ id: discard_id });
        this.onSelect = null;
        // cards hidden by the player appear before they move: a hidden card has no place to fly from
        Object.assign(this.state, { shown: true, moving: true, chosen: null, ready: false });
        this.render();

        if (this.game.utils.shouldAnimate()) {
            this.game.utils.updateTitlebar(_('Discarding extra Climbing Card'));
            await slot.flyToPile(discard_ele);
            if (run !== this.run) { return; }

        } else {
            slot.layOnPile(discard_ele);
            slot.cleanPile();
        }
        await slot.receive(chosen, chosen_ele);
        if (run !== this.run) { return; }

        Object.assign(this.state, { cards: [], shown: false, moving: false });
        this.render();
    }

    // the end of a turn: the Crimper quit while choosing. Both cards go to the pile, the second one on top (R-40), also from
    // a display that the player hid
    async putAway() {
        const cards = this.state.cards.map(card => this.cardElement(card));
        if (cards.length === 0) { return; }
        const run = this.run;
        Object.assign(this.state, { shown: true, moving: true, closable: false, chosen: null, ready: false });
        this.render();
        await this.game.climbingSlot.flyToPile(...cards);
        if (run !== this.run) { return; }

        Object.assign(this.state, { cards: [], shown: false, moving: false });
        this.render();
    }
}
