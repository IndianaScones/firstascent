// Notification handlers behind one wrapper (P4.2; MIGRATION_PLAN.md §4.3). A handler registered here runs inside a
// wrapped call that sets the animation origin, catches what the handler throws or rejects, has a backstop, and always
// resolves, so a failing handler can't strand the notification queue. The legacy handlers move here in P4.4–P4.6;
// until then no game handler is registered, and outside Studio the framework finds no function on the wrapper handed
// to setupPromiseNotifications (on Studio it finds the two test handlers below).
import { setAnimationOrigin, pendingAnimationWaits } from './Animations.js';

// A wrapped call still pending after this long resolves anyway, with one warning (§4.3). Well above the longest
// handlers, measured in P5.4 gate 2 at real speed with misc/tests/portaledge.html's page: a rest with two refills,
// 15.4 s; with three, 19.3 s (both Phil's, with The Portaledge hidden); card 49 with a refill, 12.7 s.
export const HANDLER_BACKSTOP_MS = 30000;
const FINISHED_KEPT = 20;

let game = null;
let installed = false;
let backstop_ms = HANDLER_BACKSTOP_MS;
// The one handler object setupPromiseNotifications gets, never the game object or a state class. The framework finds
// handlers with Object.getOwnPropertyNames(Object.getPrototypeOf(handler)) (its source at release 261208-1537), so
// registerNotification puts the notif_<type> functions on wrapper_prototype, and the wrapper itself has none.
const wrapper_prototype = {};
const wrapper = Object.create(wrapper_prototype);
// The in-flight registry: the wrapped calls not yet ended, and the last FINISHED_KEPT ended (oldest first).
const in_flight = new Map();
const finished = [];
let next_call_id = 1;
let current_origin = null;
let message_shown = false;
// The dev tools' listener (dev/DevTools.js, faLog): one, null by default, so production pays one null check per event.
let listener = null;

// Registers a handler for one notification type; every registration comes before setupNotificationWrapper(). Forms:
//  - 'promise': handler(args, notif), as the framework calls it; the call ends when its return value settles;
//  - 'release': handler(notif, release), the legacy shape; the call ends when the handler calls release() (in place
//    of its setSynchronousDuration()), before or after it returns. A second release() is ignored.
export function registerNotification(type, handler, form = 'promise') {
    if (installed) { throw new Error(`registerNotification(${type}): the wrapper is already installed`); }
    if (form !== 'promise' && form !== 'release') { throw new Error(`registerNotification(${type}): unknown form ${form}`); }
    if (typeof handler !== 'function') { throw new Error(`registerNotification(${type}): the handler is not a function`); }
    const name = 'notif_' + type;
    if (Object.prototype.hasOwnProperty.call(wrapper_prototype, name)) { throw new Error(`registerNotification(${type}): already registered`); }
    wrapper_prototype[name] = (args, notif) => runCall(type, handler, form, args, notif);
}

// Hands the wrapper to the framework, once, after the legacy subscriptions (setupNotifications). handlers is always
// given: by default the framework would take the game object and register its notif_ methods a second time.
export function setupNotificationWrapper(game_object) {
    if (installed) { throw new Error('setupNotificationWrapper: already installed'); }
    game = game_object;
    const handlers = [wrapper];
    if (game.gamedatas && game.gamedatas.dev === true) { handlers.push(installTestHandlers()); }
    installed = true;
    game.bga.notifications.setupPromiseNotifications({ handlers, minDuration: 1 });
}

// Studio only (gamedatas.dev): the test handlers for debug_testNotif (U9 and D6, §4.3). They must exist when
// setupPromiseNotifications runs, before dev/DevTools.js can load, so they are here. faTestThrow (promise form) and
// faTestStall (release form) go through the wrapper; faTestReject and faTestHang are registered unwrapped, on a second
// object's prototype (where the framework looks), to show what the framework does with a handler that rejects or
// never settles; faTestAfter is subscribed the legacy way, with no setSynchronous. They stay until P7's cleanup.
function installTestHandlers() {
    registerNotification('faTestThrow', (args, notif) => {
        throw new Error(`faTestThrow (the second argument ${notif && notif.args ? 'has' : 'has no'} args)`);
    }, 'promise');
    registerNotification('faTestStall', () => { /* never calls release() */ }, 'release');
    dojo.subscribe('faTestAfter', null, notif => console.log('[FA test] faTestAfter', notif.args.mode));
    return Object.create({
        notif_faTestReject: () => Promise.reject(new Error('faTestReject')),
        notif_faTestHang: () => new Promise(() => { /* never settles */ }),
    });
}

// Copies of the registry: the calls in flight (at most one, as the queue runs one notification at a time), and the
// last FINISHED_KEPT ended, with duration (ms) and outcome ('ok', 'error' or 'backstop').
export function notificationsInFlight() {
    return [...in_flight.values()].map(entry => ({ ...entry }));
}

export function finishedNotifications() {
    return finished.map(entry => ({ ...entry }));
}

// The listener gets { kind, ...the registry entry } for each call's start ('notif-start') and end ('notif-end',
// 'notif-error' or 'notif-backstop'), and 'notif-error' with late: true for an error after a release. null removes it.
export function setNotificationListener(fn) {
    listener = typeof fn === 'function' ? fn : null;
}

function emit(event) {
    try { listener(event); } catch (error) { console.error('[FA dev] notification listener', error); }
}

// For misc/tests/notifications.html only: a shorter backstop (null restores HANDLER_BACKSTOP_MS).
export function setHandlerBackstopForTests(ms) {
    backstop_ms = ms === null ? HANDLER_BACKSTOP_MS : ms;
}

// The registry's text for a thrown or rejected value. String() throws for a value it can't convert (Object.create(null),
// for one); this can't, so a call still ends.
function errorText(error) {
    try { return String(error); } catch (e) { return Object.prototype.toString.call(error); }
}

// A throw or rejection: the console line every time, the player's message once per page load (D6).
function reportError(type, uid, error) {
    console.error('[FA notif error]', type, uid, error);
    if (message_shown) { return; }
    message_shown = true;
    try {
        game.bga.dialogs.showMessage(_("Something went wrong while showing that move. If the game looks wrong, refresh the page."), 'info');
    } catch (message_error) {
        console.error('[FA notif error] the message could not be shown', message_error);
    }
}

// The pending animation waits that the backstop's warning lists: those with this call's origin, or all of them.
function pendingWaitsText(origin) {
    const waits = pendingAnimationWaits();
    const own = waits.filter(wait => wait.origin === origin);
    if (waits.length === 0) { return 'pending waits: none'; }
    const label = own.length > 0 ? 'pending waits with this origin' : 'pending waits (none with this origin, all listed)';
    const now = performance.now();
    return `${label}: ` + (own.length > 0 ? own : waits)
        .map(wait => `${wait.className} on ${wait.path} (${Math.round(now - wait.start)} ms)`).join('; ');
}

// One wrapped call. It always resolves, never rejects.
function runCall(type, handler, form, args, notif) {
    const entry = {
        id: next_call_id++,
        type,
        uid: notif && notif.uid !== undefined ? notif.uid : null,
        move_id: notif && notif.move_id !== undefined ? notif.move_id : null,
        form,
        start: performance.now(),
    };
    in_flight.set(entry.id, entry);
    if (listener !== null) { emit({ kind: 'notif-start', ...entry }); }
    const origin = { type, uid: entry.uid, move_id: entry.move_id };
    current_origin = origin;
    setAnimationOrigin(origin);

    return new Promise(resolve => {
        let outcome = null; // set once: 'ok', 'error' or 'backstop'
        let ended = null;   // the finished entry
        let timer = null;

        const end = (result, error = null) => {
            if (outcome !== null) { return; }
            outcome = result;
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', onVisible);
            if (current_origin === origin) {
                current_origin = null;
                setAnimationOrigin(null);
            }
            in_flight.delete(entry.id);
            ended = { ...entry, duration: Math.round(performance.now() - entry.start), outcome: result };
            if (error !== null) { ended.error = errorText(error); }
            finished.push(ended);
            if (finished.length > FINISHED_KEPT) { finished.shift(); }
            if (listener !== null) { emit({ kind: result === 'ok' ? 'notif-end' : `notif-${result}`, ...ended }); }
            resolve();
        };

        // a throw or rejection; after the backstop it changes nothing more, after a release it is still reported
        const fail = (error) => {
            if (outcome === 'backstop') { return; }
            reportError(type, entry.uid, error);
            if (outcome === null) { end('error', error); }
            else if (ended.outcome === 'ok') {
                ended.outcome = 'error';
                ended.error = errorText(error);
                if (listener !== null) { emit({ kind: 'notif-error', late: true, ...ended }); }
            }
        };

        // the backstop; like the animation backstop it waits while the tab is hidden, and re-arms once it's visible
        const onBackstop = () => {
            if (outcome !== null) { return; }
            if (document.hidden) {
                document.addEventListener('visibilitychange', onVisible);
                return;
            }
            const elapsed = Math.round(performance.now() - entry.start);
            console.warn(`[FA notif backstop] ${type} | uid: ${entry.uid} | move: ${entry.move_id} | form: ${form}`
                + ` | still pending after ${elapsed} ms | ${pendingWaitsText(origin)}`);
            end('backstop');
        };
        const onVisible = () => {
            if (document.hidden || outcome !== null) { return; }
            document.removeEventListener('visibilitychange', onVisible);
            timer = setTimeout(onBackstop, backstop_ms);
        };
        timer = setTimeout(onBackstop, backstop_ms);

        try {
            if (form === 'release') {
                const returned = handler(notif, () => end('ok'));
                if (returned && typeof returned.then === 'function') { returned.then(null, fail); }
            } else {
                Promise.resolve(handler(args, notif)).then(() => end('ok'), fail);
            }
        } catch (error) {
            fail(error);
        }
    });
}
