// The part ClimbingSlot and CrimperDisplay share (P5.7; MIGRATION_PLAN.md §3.2, §4.1.1): a popup with one or two Climbing
// Cards, the dimmed background behind it and its Hide/Show button.
//  - state is one plain record: the cards ({ id, type_arg }), shown or hidden, moving (a card is in flight), closable (a
//    click outside hides it), what is chosen, and ready (Confirm is on while the card is shown). render() draws from it the
//    popup, the dimmer, the button with its text and classes, Confirm, the cards and the outside-click registration. Nothing
//    is worked out from the button's text, a class or a style, and no code clicks the button.
//  - The states that show it (21, 27, 60) add its button and call enter() once their action bar is there, and leave() on the
//    way out. An enter shows the cards, with nothing chosen: on a state change, after a page load or an undo, and after a
//    Summit Beta token, which re-enters the state in every tab. aside() puts them away while a token is played.
//  - reset() starts a new run of setup: run changes, and a flight that was still in the air then writes nothing more.
//  - The reference card and the scorecard use the same dimmer with their own lines: render() only takes away what it put on.
// $, dojo and _ are globals, as in Utils.js.
export class CardPopup {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
        this.run = 0;
        this.reset();
    }

    reset() {
        this.run++;
        this.state = { cards: [], shown: false, moving: false, closable: false, chosen: null, ready: false };
        this.dimmed = false;    // the dimmer is on because of this popup
        this.listening = false; // the outside click is registered
        this.button = null;     // Hide/Show, of the action bar the state's enter found
        this.confirm = null;    // Confirm, the same, in the active player's tab
        this.onSelect = null;   // what a click on a card or an option does; null: nothing is clickable
    }

    // Each popup says: element(), targets() and exempt() (the outside click), buttonText(), renderCards().

    //// the states

    addButton() {
        this.game.statusBar.button(this.buttonText(), (evt) => this.onToggle(evt), { id: 'show_hide_card_button', color: 'primary' });
        this.button = $('show_hide_card_button');
    }

    enter(onSelect = null) {
        this.confirm = this.bga.players.isCurrentPlayerActive() ? $('confirm_button') : null;
        this.onSelect = onSelect;
        Object.assign(this.state, { shown: true, moving: false, closable: true, chosen: null, ready: false });
        this.render();
    }

    leave() {
        this.button = null;
        this.confirm = null;
        this.onSelect = null;
        this.state.closable = false;
        this.render();
    }

    // an action is on its way: the card stays, and a click outside no longer hides it
    stopListening() {
        this.state.closable = false;
        this.render();
    }

    //// shown and hidden

    isUp() {
        return this.state.cards.length > 0 && !this.state.moving;
    }

    show() {
        if (!this.isUp()) { return; }
        Object.assign(this.state, { shown: true, closable: true });
        this.render();
    }

    hide() {
        if (!this.isUp()) { return; }
        Object.assign(this.state, { shown: false, closable: false });
        this.render();
    }

    // out of the way while a Summit Beta token is played; the state's enter shows it again
    aside() {
        if (!this.isUp()) { return; }
        Object.assign(this.state, { shown: false, closable: false, chosen: null, ready: false });
        this.render();
    }

    onToggle(evt) {
        dojo.stopEvent(evt);
        this.game.closeReferenceCards();
        if (this.state.shown) { this.hide(); }
        else { this.show(); }
    }

    // a click outside: with no Hide/Show button in the bar the card stays, because nothing could bring it back
    closePopup() {
        if (this.button?.isConnected) { this.hide(); }
        else { this.stopListening(); }
    }

    //// what is chosen

    choose(chosen, ready = chosen !== null) {
        Object.assign(this.state, { chosen, ready });
        this.render();
    }

    setReady(ready) {
        this.state.ready = ready;
        this.render();
    }

    //// the page

    render() {
        const { cards, shown, moving, closable, ready } = this.state;
        const element = this.element();
        const up = cards.length > 0 && shown && !moving;

        if (element) { element.style.display = cards.length > 0 && shown ? 'block' : ''; }

        if (up) { $('climbing_dimmer').classList.add('dim_bg'); }
        else if (this.dimmed) { $('climbing_dimmer').classList.remove('dim_bg'); }
        this.dimmed = up;

        if (this.button?.isConnected) {
            this.button.innerHTML = this.buttonText();
            this.button.classList.toggle('shown', shown);
            this.button.classList.toggle('hidden', !shown);
        }
        if (this.confirm?.isConnected) { this.confirm.classList.toggle('disabled', !(up && ready)); }

        this.renderCards();

        const listen = up && closable;
        if (listen && !this.listening) { this.game.outsideClick.open('climbingCard', this.targets(), () => this.closePopup(), { exempt: this.exempt() }); }
        else if (!listen && this.listening) { this.game.outsideClick.close('climbingCard'); }
        this.listening = listen;
    }

    renderClickable(ele, clickable) {
        if (!ele) { return; }
        ele.onclick = clickable ? (evt) => { dojo.stopEvent(evt); clickable(); } : null;
        ele.classList.toggle('cursor', clickable !== null);
        ele.style.pointerEvents = '';
    }

    cardElement(card) {
        return document.getElementById(`climbing_card_${card.id}`);
    }

    // the one builder of a Climbing Card, with its tooltip
    placeCard(card, parent) {
        const climbing_card = this.game.gamedatas.climbing_cards[card.type_arg];
        const ele = dojo.place(this.bga.gameui.format_block('jstpl_climbing_card', {
            CARD_ID : card.id,
            ccX : climbing_card.x_y[0],
            ccY : climbing_card.x_y[1],
            a_height : climbing_card.height_top_a[0],
            a_top : climbing_card.height_top_a[1],
            b_height : climbing_card.height_top_b[0],
            b_top : climbing_card.height_top_b[1],
        }), parent);
        this.game.utils.climbingTooltip(ele.id, card.type_arg);
        return ele;
    }

    // a card that turns over on the deck
    placeFlipCard(card) {
        const climbing_card = this.game.gamedatas.climbing_cards[card.type_arg];
        return dojo.place(this.bga.gameui.format_block('jstpl_flip_card', {
            card_id : card.id,
            extra_classes : '',
            back_type : 'climbing climbing_back_for_flip',
            front_type : 'climbing',
            cX : climbing_card.x_y[0],
            cY : climbing_card.x_y[1],
        }), 'climbing_deck');
    }

    //// the draw's flight from the deck: the popup goes behind the page title and the page doesn't scroll meanwhile

    // returns the function that puts the popup and the scroll back
    liftForFlight() {
        const element = this.element();
        const rect = element.getBoundingClientRect();
        const home = { parent: element.parentNode, next: element.nextElementSibling, css: element.style.cssText };

        element.style.position = 'fixed';
        element.style.top = rect.top + 'px';
        element.style.left = rect.left + 'px';
        element.style.width = rect.width + 'px';
        element.style.transform = 'none';
        $('board').appendChild(element);

        this.freezeScroll();
        return () => {
            home.parent.insertBefore(element, home.next);
            element.style.cssText = home.css;
            element.style.transform = '';
            this.unfreezeScroll();
        };
    }

    freezeScroll() {
        const scrollY = window.scrollY;

        // fix the body in place, shifted up by the scroll amount
        document.body.style.position = 'fixed';
        document.body.style.top = `-${scrollY}px`;
        document.body.style.width = '100%';
        document.body.style.overflowY = 'scroll'; // the scrollbar stays visible
    }

    unfreezeScroll() {
        // the scroll position, from the body's top value
        const scrollY = document.body.style.top;

        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.overflowY = '';

        // back to the original position immediately
        window.scrollTo(0, parseInt(scrollY || '0') * -1);
    }
}
