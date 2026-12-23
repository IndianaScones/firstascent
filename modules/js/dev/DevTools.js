// Dev tools (P4.3; MIGRATION_PLAN.md §4.4). Game.js's setup loads this file with a dynamic import only when
// gamedatas.dev is true (Studio), so nothing here exists in production. The tools observe and never change the game:
// window.faSnapshot(), faLog() and faCheck(), a ring buffer of events, and the comparison of debug_snapshot's
// faDevSnapshot notification with the page. For now (P4.3): faCheck compares with the DOM only (the model comes in P5,
// StateView in P6.2), and faSnapshot has no model summary (P5). Since P4.4–P4.6 also
// faDurations(): each notification type's wrapped calls and their durations, kept across F5 (§4.3's N). Since P5.1's
// gate 1 also the snapshot diff (what changed in debug_snapshot's payload since the previous one on this page) and
// faSnapshot's time, move number, state id and clocks (the re-entry check, U18). Since P5.1's gate 2 faSnapshot's
// titleOwner (core/StatusBar.js) and popups (core/OutsideClick.js' open registrations), and bga.states.logger into
// faLog (state classes' enter, leave and activation events; none is registered before P5.2, so it stays silent).
import { pendingAnimationWaits, animationFallbackWarnings, animationWaitVisibleNow, setAnimationListener } from '../core/Animations.js';
import { notificationsInFlight, finishedNotifications, setNotificationListener } from '../core/Notifications.js';

const [aspect] = await importDojoLibs(['dojo/aspect']);

const LOG_KEPT = 300;
const events = []; // the ring buffer: the last LOG_KEPT events, oldest first
let game = null;
let last_check = null;
let last_snapshot = null; // the previous faDevSnapshot payload on this page (a copy), for the snapshot diff
let installed = false;

export function installDevTools(game_object) {
    // once per page: an undo re-runs setup, and with it this call (P4.3 installed the hooks, the title observer and
    // the faDevSnapshot subscription a second time; P4.4–P4.6)
    if (installed) { return; }
    installed = true;
    game = game_object;
    setNotificationListener(onNotificationEvent);
    setAnimationListener(push);
    try { startDurations(); } catch (error) { console.error('[FA dev] faDurations could not start', error); }
    // before advice that returns nothing: the methods get their arguments unchanged and run as before
    aspect.before(game, 'onEnteringState', (stateName) => { push({ kind: 'state-enter', state: stateName }); });
    aspect.before(game, 'onLeavingState', (stateName) => { push({ kind: 'state-leave', state: stateName }); });
    // the state classes' events (G2-8): bga.states calls its logger as console.log, so any arguments
    if (game.bga && game.bga.states) { game.bga.states.logger = (...args) => { push({ kind: 'states', args: args.map(brief) }); }; }
    watchTitle();
    // no setSynchronous: it never holds the notification queue; an error stays here, out of the framework's dispatch
    dojo.subscribe('faDevSnapshot', null, notif => {
        try { check(notif.args.snapshot); } catch (error) { console.error('[FA check] the check failed', error); }
        try {
            const lines = snapshotDiffLines(last_snapshot, notif.args.snapshot);
            last_snapshot = JSON.parse(JSON.stringify(notif.args.snapshot));
            for (const line of lines) { console.log(line); }
        } catch (error) { console.error('[FA check] the snapshot diff failed', error); }
    });
    window.faSnapshot = faSnapshot;
    window.faLog = faLog;
    window.faCheck = faCheck;
    window.faDurations = faDurations;
}

// a logger argument for the ring buffer: strings, numbers and small plain values as they are, anything else by name
function brief(value) {
    if (value === null || ['string', 'number', 'boolean', 'undefined'].includes(typeof value)) { return value; }
    try {
        const json = JSON.stringify(value);
        if (json !== undefined && json.length <= 300) { return JSON.parse(json); }
    } catch (error) { /* a cycle or a class instance */ }
    return `[${value && value.constructor ? value.constructor.name : typeof value}]`;
}

function push(event) {
    events.push({ t: Math.round(performance.now()), ...event });
    if (events.length > LOG_KEPT) { events.shift(); }
}

function onNotificationEvent(event) {
    push(event);
    try { recordDuration(event); } catch (error) { console.error('[FA dev] faDurations could not record an event', error); }
}

// faDurations: per notification type since the first page load of this table in this tab (sessionStorage, keyed by
// table and by live or replay, so an F5 keeps them): the calls, those during which the tab stayed visible throughout
// (visible at the start and at the end, no visibilitychange in between), the longest of those, the longest overall,
// and the outcomes. N, the backstop's time, comes from the longest visible call (MIGRATION_PLAN.md §4.3).
let durations = null; // { loads, types: { [type]: { count, visible, longestVisible, longest, outcomes } } }
let durations_key = null;
const call_visible = new Map(); // wrapped call id -> still visible throughout

function startDurations() {
    const table = read(() => game.bga.gameui.table_id);
    // a replay (g_archive_mode: the finished game's replay, F13; g_replayFrom: a replay from a move) never adds to live
    const replay = read(() => Boolean(globalThis.g_archive_mode) || globalThis.g_replayFrom !== undefined
        || /\/archive\//.test(window.location.pathname)) === true;
    durations_key = `fa-durations:${table}:${replay ? 'replay' : 'live'}`;
    durations = { table, mode: replay ? 'replay' : 'live', loads: 0, types: {} };
    try {
        const saved = JSON.parse(window.sessionStorage.getItem(durations_key));
        if (saved && typeof saved.loads === 'number' && saved.types && typeof saved.types === 'object') {
            durations.loads = saved.loads;
            durations.types = saved.types;
        }
    } catch (error) { /* no storage, or nothing usable in it: start empty */ }
    durations.loads++;
    saveDurations();
    document.addEventListener('visibilitychange', () => {
        for (const id of call_visible.keys()) { call_visible.set(id, false); }
    });
}

function saveDurations() {
    try { window.sessionStorage.setItem(durations_key, JSON.stringify(durations)); } catch (error) { /* storage full or refused */ }
}

function recordDuration(event) {
    if (durations === null) { return; } // startDurations failed: reported once there
    if (event.kind === 'notif-start') {
        call_visible.set(event.id, document.visibilityState === 'visible');
        return;
    }
    if (!['notif-end', 'notif-error', 'notif-backstop'].includes(event.kind)) { return; }
    const stats = durations.types[event.type] = durations.types[event.type]
        || { count: 0, visible: 0, longestVisible: null, longest: null, outcomes: { ok: 0, error: 0, backstop: 0, lateError: 0 } };
    if (event.late === true) { // an error after the call had ended ok: counted once already
        stats.outcomes.lateError++;
        saveDurations();
        return;
    }
    const call = { ms: event.duration, uid: event.uid, move_id: event.move_id };
    const visible = call_visible.get(event.id) === true && document.visibilityState === 'visible';
    call_visible.delete(event.id);
    stats.count++;
    stats.outcomes[event.outcome] = (stats.outcomes[event.outcome] || 0) + 1;
    if (stats.longest === null || call.ms > stats.longest.ms) { stats.longest = call; }
    if (visible) {
        stats.visible++;
        if (stats.longestVisible === null || call.ms > stats.longestVisible.ms) { stats.longestVisible = call; }
    }
    saveDurations();
}

function faDurations() {
    if (durations === null) { console.log('[FA dev] faDurations: not started (see the error at page load)'); return null; }
    const call = c => (c === null ? 'none' : `${c.ms} ms (uid ${c.uid}, move ${c.move_id})`);
    const types = Object.entries(durations.types).sort(([, a], [, b]) =>
        ((b.longestVisible ? b.longestVisible.ms : -1) - (a.longestVisible ? a.longestVisible.ms : -1))
        || ((b.longest ? b.longest.ms : -1) - (a.longest ? a.longest.ms : -1)));
    console.log(`[FA dev] faDurations | table ${durations.table} | ${durations.mode} | page loads ${durations.loads}`
        + ` | ${types.length} types (sorted by the longest call with the tab visible throughout)`);
    for (const [type, s] of types) {
        const o = s.outcomes;
        console.log(`[FA dev] faDurations ${type} | calls ${s.count} | visible throughout ${s.visible}`
            + ` | longest visible ${call(s.longestVisible)} | longest ${call(s.longest)}`
            + ` | ok ${o.ok} | error ${o.error} | backstop ${o.backstop} | late error ${o.lateError}`);
    }
    return JSON.parse(JSON.stringify(durations));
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

// The Spread as { slot: card id } (getAllDatas' shape, the model's and the draw's new_spread: one entry per slot)
function spreadBySlot(spread) {
    const slots = {};
    for (const card of Object.values(spread || {})) {
        if (card && card.card_id) { slots[card.card_location_arg] = String(card.card_id); }
    }
    return slots;
}

function faSnapshot() {
    const now = performance.now();
    const gamestate = game.gamedatas && game.gamedatas.gamestate;
    const snapshot = {
        at: Math.round(now), // ms since the page loaded, as faLog's times
        state: { name: gamestate ? gamestate.name : null, id: gamestate ? gamestate.id : null },
        moveNumber: read(() => { const element = document.getElementById('move_nbr'); return element ? element.textContent.trim() : null; }),
        gamestateId: gamestate ? gamestate.id : null,
        reflexion: read(() => JSON.parse(JSON.stringify(gamestate.reflexion.total))),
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
        titleOwner: read(() => game.statusBar.titleOwner()),
        popups: read(() => game.outsideClick.openRegistrations()),
        model: read(() => ({ spread: spreadBySlot(game.model.getSpread()), handCount: { ...game.model.getHandCounts() },
            portaledgeCounts: { ...game.model.getPortaledgeCounts() },
            positions: Object.fromEntries(Object.keys(game.gamedatas.players).map(id => [id, game.model.getPosition(id)])),
            ropes: Object.fromEntries(Object.keys(game.gamedatas.players).map(id => [id, structuredClone(game.model.getRopes(id))])) })),
    };
    console.log('[FA dev] faSnapshot\n' + JSON.stringify(snapshot, null, 2));
    return snapshot;
}

// one console line per event: a console saved as a .log file cuts one long message (P4.4–P4.6's undo check)
function faLog() {
    console.log(`[FA dev] faLog: the last ${events.length} events (ms since the page loaded)`);
    for (const { t, kind, ...rest } of events) { console.log(`${t} ${kind} ${JSON.stringify(rest)}`); }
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

    // the client model (P5.3 gate 2): The Spread, card id per slot, against the server and the page; the hand counts
    const model_spread = read(() => spreadBySlot(game.model.getSpread())) || {};
    const server_spread = spreadBySlot(snapshot.spread);
    for (let slot = 1; slot <= 4; slot++) {
        const card = read(() => document.getElementById(`spread_slot${slot}`).querySelector('.asset'));
        const match = card ? card.id.match(/^asset_card_(\d+)$/) : null;
        const page = match ? match[1] : null;
        const model = model_spread[slot] ?? null, server = server_spread[slot] ?? null;
        if (model !== server || page !== server) {
            differences.push(`[FA check] Spread slot ${slot}: model ${model} | page ${page} | server ${server}`);
        }
    }
    for (const [id, player] of Object.entries(snapshot.players)) {
        const model = read(() => game.model.getHandCount(id));
        if (Number(model) !== Number(snapshot.hand_count[id])) {
            differences.push(`[FA check] model hand count, ${player.name} (${id}): model ${model} | server ${snapshot.hand_count[id]}`);
        }
    }

    // the Portaledge's stacks (P5.4 gate 2): the model's counts against the server's, and a stack is shown if it holds cards
    for (const [type, count] of Object.entries(snapshot.portaledge_counts)) {
        const model = read(() => game.model.getPortaledgeCounts()[type]);
        const page = read(() => document.getElementById(`porta${type}`).style.visibility !== 'hidden');
        if (Number(model) !== Number(count) || page !== Number(count) > 0) {
            differences.push(`[FA check] Portaledge ${type}: model ${model} | page ${page ? 'shown' : 'hidden'} | server ${count}`);
        }
    }

    checkBoard(snapshot, differences);

    const lines = differences.length > 0 ? differences : ['[FA check] no differences'];
    last_check = { at: performance.now(), lines };
    push({ kind: 'check', differences: differences.length });
    for (const line of lines) { console.log(line); }
}

// The board (P5.5): the model's ropes and positions against the server's; then the page against the server's: where each
// climber stands and its spot there, each rope's hub and classes, and the Headwall's side.
function checkBoard(snapshot, differences) {
    const report = (fact, seen, server) => {
        if (seen !== server) { differences.push(`[FA check] ${fact}: ${seen} | server ${server}`); }
    };
    const { players, positions, ropes } = snapshot;
    const order = id => ropes[id].find(rope => rope.to === positions[id]).order;
    const classes = element => [...element.classList].sort().join(' ');

    for (const [id, player] of Object.entries(players)) {
        if (!player.character) { continue; }
        const who = `${player.name} (${id})`;
        report(`position, ${who}: model`, read(() => game.model.getPosition(id)), positions[id]);
        report(`ropes, ${who}: model`, read(() => JSON.stringify(game.model.getRopes(id))), JSON.stringify(ropes[id]));

        const meeple = document.getElementById(`meeple_${id}`);
        const pitch = meeple ? meeple.closest('.pitch') : null;
        report(`climber's hex, ${who}: page`, meeple ? (pitch ? pitch.id.slice('pitch_'.length) : '0') : null, positions[id]);
        const before = positions[id] === '0' ? 0
            : Object.keys(players).filter(other => positions[other] === positions[id] && order(other) < order(id)).length;
        report(`climber's spot, ${who}: page`, meeple ? classes(meeple) : null, before === 0 ? 'meeple' : `meeple over_meeple_${before}`);

        report(`number of ropes, ${who}: page`, document.querySelectorAll(`#pitches [id^="rope_wrapper_${id}_"]`).length, ropes[id].length);
        // Neighbouring Pitches' ropes hang in the hub of the higher hex, so a climb to a lower one is turned round; the others
        // (The Ledge's, a first Rope from '0') hang where they lead. Not taken from Board.js, so that this checks it
        ropes[id].forEach(({ from, to, ledge, rotation, mini, overlap }, i) => {
            const wrapper = document.getElementById(`rope_wrapper_${id}_${i + 1}`);
            const hub = wrapper ? wrapper.closest('.rope_hub') : null;
            const turned = !ledge && Number(from) > Number(to);
            const expected = ['rope_wrapper', `r${turned ? (Number(rotation) + 180) % 360 : rotation}`];
            if (ledge) { expected.push(`${ledge}_ledge_refresh`); }
            const place = wrapper ? /\bover_\d\b/.exec((wrapper.closest('.rope_overflow') ?? wrapper.querySelector('.rope'))?.className) : null;
            report(`rope ${i + 1}, ${who}: page`,
                wrapper ? `${hub ? hub.id : null} ${classes(wrapper)}${wrapper.querySelector('.mini_rope') ? ' (mini)' : ''} ${place ?? 'first'}` : null,
                `pitch_${turned ? from : to}_rope ${expected.sort().join(' ')}${mini ? ' (mini)' : ''} ${overlap ? `over_${overlap}` : 'first'}`);
        });
    }

    const [first, last] = snapshot.board === 'desert' ? [22, 32] : [28, 43];
    for (let hex = first; hex <= last; hex++) {
        const face_down = read(() => Number(document.getElementById(`pitch_${hex}`).classList[1].slice(1)) > 43);
        report(`Headwall Pitch ${hex}: page`, face_down === true ? 'face down' : 'face up', snapshot.headwall_revealed ? 'face up' : 'face down');
    }
    report('the Headwall: model', Boolean(read(() => game.model.isHeadwallRevealed())), Boolean(snapshot.headwall_revealed));
}

// The snapshot diff (P5.1 gate 1): what changed between two debug_snapshot payloads. Objects and arrays are walked by
// key, so a reordered array shows as changed. One line per changed key path, each value cut at 200 characters.
function snapshotDiffLines(previous, current) {
    if (previous === null) { return ['[FA check] first snapshot on this page']; }
    const text = value => {
        const json = value === undefined ? '(absent)' : JSON.stringify(value);
        return json.length > 200 ? `${json.slice(0, 200)}…` : json;
    };
    const branch = value => value !== null && typeof value === 'object';
    const lines = [];
    const walk = (before, after, keyPath) => {
        if (branch(before) && branch(after) && Array.isArray(before) === Array.isArray(after)) {
            for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
                walk(before[key], after[key], Array.isArray(before) ? `${keyPath}[${key}]` : (keyPath === '' ? key : `${keyPath}.${key}`));
            }
        } else if (before !== after) {
            lines.push(`[FA check] changed ${keyPath === '' ? '(the whole snapshot)' : keyPath} | before ${text(before)} | after ${text(after)}`);
        }
    };
    walk(previous, current, '');
    return lines.length > 0 ? lines : ['[FA check] since the last snapshot: no change'];
}
