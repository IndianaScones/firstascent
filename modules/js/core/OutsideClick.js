// The popups' outside-click closing (P5.1 gate 2; MIGRATION_PLAN.md §3.2, G2-6): one registration per popup kind,
// under a key, where Utils' setupOutsideClickListener kept a single one on the game (a second popup dropped the
// first's). One instance, made in Game's constructor (an undo re-runs setup, not the constructor: the registrations
// stay, as the single one did).
//  - open(key, targets, close, options) registers; opening an open key replaces its registration. close(key)
//    unregisters that key only; closeAll() unregisters every key (onLeavingState, which dropped whichever one was
//    open).
//  - A click closes a registration unless it lands in one of its targets, in #generalactions (not for
//    options.reference), in one of options.exempt (elements, or selectors matched at the click), or outside
//    #FirstAscent_table_display, the game's area (UX-6: live as in a replay). For options.reference,
//    #generalactions counts as inside the game's area: an action-bar click closes the reference card, as before.
//  - As before: one capture-phase click listener on window; a registration counts one tick after its open, so the
//    opening click doesn't close it. A close unregisters before it calls its callback, so a callback that throws
//    leaves no registration behind; the error still reaches the console.
// $ is a global, as in Utils.js.
export class OutsideClick {
    constructor(game) {
        this.game = game;
        this.registrations = new Map();  // key -> { targets, close, reference, exempt, armed }
        this.listener = evt => this.onClick(evt);
        this.bound = false;
    }

    open(key, targets, close, options = {}) {
        const registration = {
            targets: Array.isArray(targets) ? [...targets] : [targets],
            close,
            reference: options.reference === true,
            exempt: options.exempt ?? [],
            general_actions: options.reference === true ? null : $('generalactions'),
            armed: false,
        };
        this.registrations.set(key, registration);
        // one tick later, unless closed or replaced in the meantime (a remove before the tick cancelled the bind too)
        setTimeout(() => {
            if (this.registrations.get(key) !== registration) { return; }
            registration.armed = true;
            this.bind();
        }, 0);
    }

    close(key) {
        this.registrations.delete(key);
        if (this.registrations.size === 0) { this.unbind(); }
    }

    closeAll() {
        this.registrations.clear();
        this.unbind();
    }

    // The open registrations, for faSnapshot(): key, targets by id, reference, extra exemptions.
    openRegistrations() {
        const name = element => (typeof element === 'string' ? element : element?.id || element?.tagName || String(element));
        return [...this.registrations].map(([key, registration]) => ({
            key,
            targets: registration.targets.map(name),
            reference: registration.reference,
            exempt: registration.exempt.map(name),
            armed: registration.armed,
        }));
    }

    exempts(registration, target) {
        const inside = element => (typeof element === 'string' ? target.closest?.(element) != null : element != null && element.contains(target));
        if (registration.targets.some(inside)) { return true; }
        // in today's layout #generalactions is outside the game's area, so the UX-6 rule below covers this too; kept
        // for a layout that puts it inside (P6.2 may)
        if (registration.general_actions && inside(registration.general_actions)) { return true; }
        if (registration.exempt.some(inside)) { return true; }
        // UX-6: a click outside the game's area (the log, the player panels, the top bar, the title bar, and in a replay
        // its controls) leaves the popup open, live as in a replay. F13 made the replay half: closing there hid the
        // Portaledge before the replay's next move drew from it. The reference card's registration (option C, Jonathan)
        // counts #generalactions as inside: an action-bar click closes it, as before UX-6
        if (!$('FirstAscent_table_display')?.contains(target)) {
            return !(registration.reference && $('generalactions')?.contains(target));
        }
        return false;
    }

    onClick(evt) {
        for (const [key, registration] of [...this.registrations]) {
            // skip one closed or replaced by an earlier callback of this click
            if (!registration.armed || this.registrations.get(key) !== registration) { continue; }
            if (this.exempts(registration, evt.target)) { continue; }
            this.close(key);
            try { registration.close(); }
            catch (error) {
                if (typeof reportError === 'function') { reportError(error); }
                else { setTimeout(() => { throw error; }, 0); }
            }
        }
    }

    bind() {
        if (this.bound) { return; }
        window.addEventListener('click', this.listener, { capture: true });
        this.bound = true;
    }

    unbind() {
        if (!this.bound) { return; }
        window.removeEventListener('click', this.listener, { capture: true });
        this.bound = false;
    }
}
