// Dev tools (P4.3; MIGRATION_PLAN.md §4.4). Game.js's setup loads this file with a dynamic import only when
// gamedatas.dev is true (Studio), so nothing here exists in production. The tools observe and never change the game:
// window.faSnapshot(), faLog() and faCheck(), a ring buffer of events, and the comparison of debug_snapshot's
// faDevSnapshot notification with the page. For now (P4.3): faCheck compares with the DOM only (the model comes in P5,
// StateView in P6.2), and faSnapshot has no model summary (P5), title owner or popups (P5.1).
import { pendingAnimationWaits, animationFallbackWarnings, animationWaitVisibleNow, setAnimationListener } from '../core/Animations.js';
import { notificationsInFlight, finishedNotifications, setNotificationListener } from '../core/Notifications.js';

const [aspect] = await importDojoLibs(['dojo/aspect']);

const LOG_KEPT = 300;
const events = []; // the ring buffer: the last LOG_KEPT events, oldest first
let game = null;
let last_check = null;

export function installDevTools(game_object) {
    game = game_object;
    setNotificationListener(push);
    setAnimationListener(push);
    // before advice that returns nothing: the methods get their arguments unchanged and run as before
    aspect.before(game, 'onEnteringState', (stateName) => { push({ kind: 'state-enter', state: stateName }); });
    aspect.before(game, 'onLeavingState', (stateName) => { push({ kind: 'state-leave', state: stateName }); });
    watchTitle();
    // no setSynchronous: it never holds the notification queue; an error stays here, out of the framework's dispatch
    dojo.subscribe('faDevSnapshot', null, notif => {
        try { check(notif.args.snapshot); } catch (error) { console.error('[FA check] the check failed', error); }
    });
    window.faSnapshot = faSnapshot;
    window.faLog = faLog;
    window.faCheck = faCheck;
}

function push(event) {
    events.push({ t: Math.round(performance.now()), ...event });
    if (events.length > LOG_KEPT) { events.shift(); }
}

// a read that can't throw: a dev tool must never fail the page
function read(fn) {
    try { return fn(); } catch (error) { return `(error: ${error})`; }
}

function watchTitle() {
    const title = document.getElementById('pagemaintitletext');
    if (!title) { push({ kind: 'title', text: '(no #pagemaintitletext)' }); return; }
    let last = title.textContent.trim();
    new MutationObserver(() => {
        const text = title.textContent.trim();
        if (text === last) { return; }
        last = text;
        push({ kind: 'title', text });
    }).observe(title, { childList: true, characterData: true, subtree: true });
}

function actionBar() {
    const title = document.getElementById('pagemaintitletext');
    const buttons = [...document.querySelectorAll('#generalactions a, #generalactions button')]
        .filter(button => button.matches('.bgabutton, .action-button, button'));
    return {
        title: title ? title.textContent.trim() : null,
        buttons: buttons.map(button => ({ id: button.id || null, label: button.textContent.trim(),
            disabled: button.disabled === true || button.classList.contains('disabled') })),
    };
}

function faSnapshot() {
    const now = performance.now();
    const gamestate = game.gamedatas && game.gamedatas.gamestate;
    const snapshot = {
        state: { name: gamestate ? gamestate.name : null, id: gamestate ? gamestate.id : null },
        activePlayer: read(() => game.bga.players.getActivePlayerId()),
        isCurrentPlayerActive: read(() => game.bga.players.isCurrentPlayerActive()),
        bgaAnimationsActive: read(() => game.bga.gameui.bgaAnimationsActive()),
        visibilityState: document.visibilityState,
        notifications: {
            inFlight: notificationsInFlight().map(call => ({ ...call, elapsed: Math.round(now - call.start) })),
            finished: finishedNotifications(),
        },
        pendingAnimationWaits: pendingAnimationWaits().map(wait => ({ ...wait, age: Math.round(now - wait.start), visibleNow: animationWaitVisibleNow(wait.id) })),
        fallbackWarnings: animationFallbackWarnings(),
        actionBar: actionBar(),
        hideableContainers: [...document.querySelectorAll('[data-fa-hideable]')].map(container => ({
            id: container.id, display: getComputedStyle(container).display, classes: [...container.classList] })),
        deferred: { modelSummary: 'P5', titleOwner: 'P5.1', openPopups: 'P5.1' },
    };
    console.log('[FA dev] faSnapshot\n' + JSON.stringify(snapshot, null, 2));
    return snapshot;
}

function faLog() {
    const lines = events.map(({ t, kind, ...rest }) => `${t} ${kind} ${JSON.stringify(rest)}`);
    console.log(`[FA dev] faLog: the last ${events.length} events (ms since the page loaded)\n` + lines.join('\n'));
    return events.map(event => ({ ...event }));
}

function faCheck() {
    if (last_check === null) {
        console.log('[FA check] no result yet: run debug_snapshot from the debug menu first');
        return null;
    }
    const age = Math.round((performance.now() - last_check.at) / 1000);
    console.log(`[FA check] the last result, from ${age} s ago:\n` + last_check.lines.join('\n'));
    return [...last_check.lines];
}

// debug_snapshot's notification: getAllDatas() without the static material, compared with what the page shows for
// a short fixed list of facts the client keeps current. Each expected value is computed as setup() computes it.
function check(snapshot) {
    const differences = [];
    const compare = (fact, page, server) => {
        if (page === null) { differences.push(`[FA check] ${fact}: no element on the page | server ${server}`); }
        else if (Number(page) !== Number(server)) { differences.push(`[FA check] ${fact}: page ${page} | server ${server}`); }
    };
    const text = id => { const element = document.getElementById(id); return element ? element.textContent.trim() : null; };
    for (const [id, player] of Object.entries(snapshot.players)) {
        const who = `${player.name} (${id})`;
        compare(`Water, ${who}`, text(`water_num_${id}`), snapshot.water_psych_tracker[id].water);
        compare(`Psych, ${who}`, text(`psych_num_${id}`), snapshot.water_psych_tracker[id].psych);
        compare(`hand count, ${who}`, text(`hand_num_${id}`), snapshot.hand_count[id]);
        if (player.character) { compare(`rope, ${who}`, text(`rope_num_${id}`), 9 - snapshot.pitch_tracker[id].length); }
        compare(`score, ${who}`, read(() => game.bga.playerPanels.getScoreCounter(Number(id)).getValue()), player.score);
    }
    const state = game.gamedatas && game.gamedatas.gamestate ? game.gamedatas.gamestate.name : null;
    if (state !== snapshot.current_state) { differences.push(`[FA check] state: page ${state} | server ${snapshot.current_state}`); }
    const round = text('round_tracker');
    const round_number = round === null ? null : (round.match(/(\d+)\s*$/) || [null, `"${round}"`])[1];
    compare('round', round_number, snapshot.round);

    const lines = differences.length > 0 ? differences : ['[FA check] no differences'];
    last_check = { at: performance.now(), lines };
    push({ kind: 'check', differences: differences.length });
    for (const line of lines) { console.log(line); }
}
