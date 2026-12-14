// The action bar (P5.1 gate 2; MIGRATION_PLAN.md §3.2): the title, the buttons, the counters and the messages in
// #generalactions, and restore() for the current state. One instance, made in Game's constructor; install() touches
// the DOM and runs from setup, once per page (an undo re-runs setup, not the constructor).
//  - Buttons go to the framework's bga.statusBar.addActionButton; messages (span.msg) stay last in the bar, as the
//    .msg observer in setup kept them until now, so it is gone.
//  - The title owner is recorded at each write of #pagemaintitletext and never enforced (G2-4): notif:<type> while a
//    wrapped notification call is in flight, flow for any other write through this class, state for a write that
//    didn't come through it (the framework's, on a state change or a restore).
// $ and _ are globals, as in Utils.js.
import { notificationsInFlight } from './Notifications.js';

export class StatusBar {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
        this.owner = null;
        this.installed = null;  // { elements, observers } once install() has run
    }

    // Once per page: the title bar's size observers (they were set up in setup, so an undo added a second set) and
    // the observer that records a title write this class didn't make. Again only if the framework's elements were
    // replaced, after disconnecting the old observers, so there is never more than one set.
    install() {
        const titlebar = $('maintitlebar_content');
        const title = $('pagemaintitletext');
        const bar = $('generalactions');
        const elements = [titlebar, titlebar.firstElementChild, title, bar];
        if (this.installed && this.installed.elements.every((element, i) => element === elements[i])) { return false; }
        if (this.installed) { this.installed.observers.forEach(observer => observer.disconnect()); }

        // change pagemaintitletext font-size based on the percentage of the titlebar's width that is taken up by elements
        let titlebar_width;
        const titlebar_observer = new ResizeObserver(changes => {
            const change = changes[0];
            if (change.contentRect.width != titlebar_width) {
                titlebar_width = change.contentRect.width;
                this.game.utils.resizeTitlebar();
            }
        });
        titlebar_observer.observe(titlebar);

        const titlebar_children_observer = new MutationObserver(this.game.utils.checkTitlebarSize);
        titlebar_children_observer.observe(titlebar.firstElementChild, { childList: true });
        titlebar_children_observer.observe(bar, { childList: true });

        const owner_observer = new MutationObserver(records => { if (records.length > 0) { this.owner = 'state'; } });
        owner_observer.observe(title, { childList: true, characterData: true, subtree: true });

        this.installed = { elements, observers: [titlebar_observer, titlebar_children_observer, owner_observer] };
        return true;
    }

    titleOwner() {
        return this.owner;
    }

    // The game's title (Utils.updateTitlebar's 99 callers): exactly what updateTitlebar wrote before P5.1 gate 2.
    // suffixHtml (fix (f): an opponent's coloured name) is appended to both elements after the "You" handling, so a
    // "You" in it stays as it is; the next write replaces it.
    setGameTitle(message, suffixHtml = '') {
        this.beforeTitleWrite();

        $('page-title').querySelectorAll('.name_span').forEach(ele => { ele.remove(); });
        $('gameaction_status').querySelectorAll('.name_span').forEach(ele => { ele.remove(); });
        const you_regex = /You/g;
        const you_to_replace = message.match(you_regex);
        let you_span;
        if (you_to_replace) {
            const player_id = this.game.bga.players.getCurrentPlayerId();
            const names_and_colors = this.game.gamedatas.player_names_and_colors;
            const player_color = names_and_colors[player_id]['color'];
            you_span = document.createElement('span');
            you_span.innerHTML = _('You');
            you_span.classList.add('title_player_name'); // dark mode's glow (firstascent.css)
            you_span.style.color = player_color;
            message = message.replace(you_to_replace, '');
            $('gameaction_status').innerHTML = '';
            $('gameaction_status').append(you_span);
            $('gameaction_status').innerHTML += message;
            $('pagemaintitletext').innerHTML = '';
            $('pagemaintitletext').append(you_span);
            $('pagemaintitletext').innerHTML += message;
        }
        else {
            $('gameaction_status').innerHTML = message;
            $('pagemaintitletext').innerHTML = message;
        }
        if (suffixHtml) {
            $('gameaction_status').insertAdjacentHTML('beforeend', suffixHtml);
            $('pagemaintitletext').insertAdjacentHTML('beforeend', suffixHtml);
        }
        this.game.utils.resizeTitlebar();

        this.afterTitleWrite();
    }

    // The framework's title (bga.statusBar.setTitle: ${you} and ${actplayer} filled, the browser's title updated).
    setTitle(message, args) {
        this.beforeTitleWrite();
        this.bga.statusBar.setTitle(message, args);
        this.afterTitleWrite();
    }

    // The game's own direct writes of the title's HTML (a text replace, a backup put back), with the owner recorded.
    setTitleHtml(html) {
        this.beforeTitleWrite();
        $('pagemaintitletext').innerHTML = html;
        this.afterTitleWrite();
    }

    // A button through the framework; options as bga.statusBar.addActionButton takes them ({ id, color, ... }).
    button(label, callback, options = {}) {
        const button = this.bga.statusBar.addActionButton(label, callback, options);
        this.keepMessagesLast();
        return button;
    }

    // A message (span.msg) at the end of the bar; one with the same id already in the bar is replaced in place.
    message(id, html, classes = '') {
        const bar = $('generalactions');
        const span = document.createElement('span');
        span.id = id;
        span.className = classes === '' ? 'msg' : `${classes} msg`;
        span.innerHTML = html;
        const existing = document.getElementById(id);
        if (existing && existing.parentElement === bar) { existing.replaceWith(span); }
        else { bar.append(span); }
        return span;
    }

    // Any other element in the bar, before the messages; before the element `before` instead, if it is one of the
    // bar's elements and not a message.
    add(element, before = null) {
        const bar = $('generalactions');
        if (before && before.parentElement === bar && !before.classList.contains('msg')) { bar.insertBefore(element, before); }
        else { bar.insertBefore(element, bar.querySelector(':scope > .msg')); }
        return element;
    }

    // #draw_counter and #discard_counter: created once (before the messages), then updated in place.
    counter(id, text) {
        let counter = document.getElementById(id);
        if (counter) {
            counter.innerHTML = text;
            return counter;
        }
        counter = document.createElement('div');
        counter.id = id;
        counter.innerHTML = text;
        return this.add(counter);
    }

    // Empties the whole bar: buttons, counters, messages and anything else in it (BGA_PITFALLS.md, "Client", fact (b)).
    clear() {
        this.bga.statusBar.removeActionButtons();
    }

    // The current state again, on the client: its title and buttons (fact (c)). D5 replaces it in P5.9 and P5.10.
    restore() {
        this.bga.states.restoreServerGameState();
    }

    keepMessagesLast() {
        const bar = $('generalactions');
        const last = bar.lastElementChild;
        if (last === null || last.classList.contains('msg')) { return; }
        bar.querySelectorAll(':scope > .msg').forEach(element => { bar.appendChild(element); });
    }

    // A write's records: anything the owner observer hasn't delivered yet is a write by someone else (state); the
    // records of this class's own write are dropped, and the owner is this write's.
    beforeTitleWrite() {
        if (this.installed && this.installed.observers[2].takeRecords().length > 0) { this.owner = 'state'; }
    }

    afterTitleWrite() {
        if (this.installed) { this.installed.observers[2].takeRecords(); }
        const calls = notificationsInFlight();
        this.owner = calls.length > 0 ? `notif:${calls[calls.length - 1].type}` : 'flow';
    }
}
