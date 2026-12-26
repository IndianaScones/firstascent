// Animation helpers (P4.1; MIGRATION_PLAN.md §4.2), moved from Utils.js, which keeps two delegating methods.
// It imports nothing, so misc/tests/animations.html can load it on its own. $, dojo and CSSAnimation are globals.

let game;

// moveToNewParent's z-index tracker: a reference count per stacking root and origin (FREEZE_INVESTIGATION.md §5.4).
const active_zIndex_map = new Map();

// The registry of unresolved animation waits (§4.2, rule 10): an entry from the class being applied to the settle.
const pending_waits = new Map();
let next_wait_id = 1;
let animation_origin = null;
// Each unresolved wait's own way to its end (rule 8): by wait id, so in start order.
const skips = new Map();

// The [FA animation fallback] warnings since load, the last FALLBACK_WARNINGS_KEPT (kept in production too, §4.4).
const FALLBACK_WARNINGS_KEPT = 50;
const fallback_warnings = [];

// Dev builds only (setAnimationDevChecks, from Game.js's setup when gamedatas.dev is true): rule 7's warning, once per
// class and container, and each wait's element, for the dev tools' "visible now".
let dev_checks = false;
const hideable_warned = new Set();
const wait_elements = new Map();

// The dev tools' listener (dev/DevTools.js, faLog): one, null by default, so production pays one null check per event.
let listener = null;

export function initAnimations(game_object) {
    game = game_object;
}

// Whether animations play: not in a hidden tab, and not in BGA's instant mode (a fast replay).
export function shouldAnimate() {
    return document.visibilityState !== 'hidden' && !game.bga.gameui.instantaneousMode;
}

// Rule 8 (§4.2; P5.7): a hidden tab plays no animation. One that starts there goes straight to its end (animate), and
// when the tab becomes hidden every running one does, in start order.
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { [...skips.values()].forEach(skip => skip()); }
});

// The element's own CSS animations at their end, so that a class that stays plays nothing when the tab is shown.
function finishAnimations(ele) {
    if (typeof ele.getAnimations !== 'function') { return; }
    for (const anim of ele.getAnimations()) {
        if (typeof CSSAnimation !== 'undefined' && !(anim instanceof CSSAnimation)) { continue; }
        try { anim.finish(); } catch (error) { /* an infinite animation has no end */ }
    }
}

// The origin recorded for the waits that start from now on (the notification in flight, or a click handler's name).
export function setAnimationOrigin(origin) {
    animation_origin = origin;
}

// Copies of the registry's entries, oldest first.
export function pendingAnimationWaits() {
    return [...pending_waits.values()].map(entry => ({ ...entry }));
}

// Rule 7 (§4.2), dev builds only: warn when an awaited animation runs under a [data-fa-hideable] container.
export function setAnimationDevChecks(on) {
    dev_checks = on === true;
}

// The listener gets { kind: 'animation-start' | 'animation-settle' | 'animation-fallback' | 'animation-hideable', ... }.
export function setAnimationListener(fn) {
    listener = typeof fn === 'function' ? fn : null;
}

// Copies of the fallback warnings since load: { t (ms since the page loaded), text }, oldest first.
export function animationFallbackWarnings() {
    return fallback_warnings.map(warning => ({ ...warning }));
}

// Whether a pending wait's element is rendered now; null when not known (dev checks off, or the wait has settled).
export function animationWaitVisibleNow(id) {
    const ele = wait_elements.get(id);
    if (!ele) { return null; }
    return ele.isConnected && (ele.checkVisibility ? ele.checkVisibility() : ele.getClientRects().length > 0);
}

function emit(event) {
    try { listener(event); } catch (error) { console.error('[FA dev] animation listener', error); }
}

// The user-hideable container an element is under (itself included), or null.
function hideableContainer(ele) {
    return ele && typeof ele.closest === 'function' ? ele.closest('[data-fa-hideable]') : null;
}

function containerName(container) {
    return container.id ? `#${container.id}` : container.tagName.toLowerCase();
}

// Rule 7's warning, at most once per class and container per page load.
function warnHideable(containers, entry) {
    for (const container of containers) {
        const name = containerName(container);
        const key = `${entry.className}|${name}`;
        if (hideable_warned.has(key)) { continue; }
        hideable_warned.add(key);
        const hidden = !(container.checkVisibility ? container.checkVisibility() : container.getClientRects().length > 0);
        const text = `[FA hideable] ${entry.className} | element: ${entry.path} | container: ${name} | hidden now: ${hidden ? 'yes' : 'no'}`;
        console.warn(text);
        if (listener !== null) { emit({ kind: 'animation-hideable', id: entry.id, className: entry.className, container: name, hidden, text }); }
    }
}

// The element path the fallback warning prints, for the registry.
function elementPath(ele, class_name) {
    const path = [];
    for (let node = ele; node && path.length < 4; node = node.parentElement) {
        if (node.id) { path.unshift(`#${node.id}`); break; }
        const classes = Array.from(node.classList).filter(c => c !== class_name).slice(0, 2);
        path.unshift(node.tagName.toLowerCase() + classes.map(c => `.${c}`).join(''));
    }
    return path.join(' > ');
}

export function moveToNewParent(ele, destination, adjust=null, orientation=false, offset_method=false) { // takes nodes
    const beforeAnimation = (ele, destination, adjust, orientation, offset_method) => {

        const origin = offset_method ? destination : ele.parentElement;
        const stacking_context_root = getStackingContextRoot(origin, destination);
        const ele_original_zIndex_inline = ele.style.zIndex;
        const ele_original_zIndex_computed = window.getComputedStyle(ele).zIndex === 'auto' ? 0 : Number(window.getComputedStyle(ele).zIndex);
        const animate_in_front =
            $('ebd-body').classList.contains('mobile_version') &&
            !$('page-title').classList.contains('fixed-page-title');
        const temp_zIndex = animate_in_front ? 1053 : 700;
        ele.style.zIndex = String(temp_zIndex + ele_original_zIndex_computed);

        // guard against race condition from recording root_original_zIndex when several calls are firing concurrently
        const root_tracker = active_zIndex_map.get(stacking_context_root);
        if (!root_tracker) {
            const root_original_zIndex_inline = stacking_context_root.style.zIndex;
            const root_original_zIndex_computed = window.getComputedStyle(stacking_context_root).zIndex === 'auto' ? 0 : Number(window.getComputedStyle(stacking_context_root).zIndex);
            active_zIndex_map.set(stacking_context_root, {
                count: 1,
                original_zIndex: root_original_zIndex_inline,
            });

            if (!stacking_context_root.classList.contains('pitch') && stacking_context_root.id !== 'board' && !origin.classList.contains('rope_overflow')) {
                stacking_context_root.style.zIndex = String(root_original_zIndex_computed + temp_zIndex);
            }
        } else {
            root_tracker.count++;
        }

        if (origin !== stacking_context_root) {
            const origin_tracker = active_zIndex_map.get(origin);
            if (!origin_tracker) {
                const origin_original_zIndex_inline = origin.style.zIndex;
                const origin_original_zIndex_computed = window.getComputedStyle(origin).zIndex === 'auto' ? 0 : Number(window.getComputedStyle(origin).zIndex);
                active_zIndex_map.set(origin, {
                    count: 1,
                    original_zIndex: origin_original_zIndex_inline,
                });

                if (!origin.classList.contains('pitch') && origin.id !== 'board' && !origin.classList.contains('rope_overflow')) {
                    origin.style.zIndex = String(origin_original_zIndex_computed + temp_zIndex);
                }
            } else {
                origin_tracker.count++;
            }
        }

        if (orientation === 'straighten') { origin.style.transform = 'rotate(0deg)'; }

        if (offset_method) {

            let start_pos;

            // remove margins related to previous portion of anim
            if (ele.parentElement.id === 'board' && ele.classList.contains('symbol_token')) {
                ele.style.marginRight = '0';
                start_pos = ele.getBoundingClientRect();
                ele.style.marginRight = '';
            }
            else { start_pos = ele.getBoundingClientRect(); }

            destination.appendChild(ele);
            const end_pos = ele.getBoundingClientRect();

            // measure destination parent's rendered scale ratio (Screen px vs Layout px)
            const dest_rect = destination.getBoundingClientRect();
            const parent_scale_x = (destination.offsetWidth && dest_rect.width) ? (dest_rect.width / destination.offsetWidth) : 1;
            const parent_scale_y = (destination.offsetHeight && dest_rect.height) ? (dest_rect.height / destination.offsetHeight) : 1;

            // convert viewport pixel delta into destination's local coordinate space
            const x_diff = (start_pos.left - end_pos.left) / parent_scale_x;
            const y_diff = (start_pos.top - end_pos.top) / parent_scale_y;

            // size ratio between start and end layout positions
            const scale_x = end_pos.width ? start_pos.width / end_pos.width : 1;
            const scale_y = end_pos.height ? start_pos.height / end_pos.height : 1;

            // custom properties passed to keyframe animation
            ele.style.setProperty('--dx', `${x_diff}px`);
            ele.style.setProperty('--dy', `${y_diff}px`);
            ele.style.setProperty('--sx', `${scale_x}`);
            ele.style.setProperty('--sy', `${scale_y}`);

            // initial transform prevents single-frame visual jumps before keyframe evaluation
            ele.style.transform = `translate(${x_diff}px, ${y_diff}px) scale(${scale_x}, ${scale_y})`;
        }

        else {

            // temporarily remove rotations so bounding rects measure in pure unrotated layout space
            origin.style.transform = 'none';
            destination.style.transform = 'none';

            origin.appendChild(ele);
            const x0 = ele.getBoundingClientRect().left;
            const y0 = ele.getBoundingClientRect().top;

            destination.appendChild(ele);
            if (orientation === 'rotate') { ele.style.transform = 'rotate(90deg)'; }
            const x1 = ele.getBoundingClientRect().left;
            const y1 = ele.getBoundingClientRect().top;
            origin.appendChild(ele);

            if (orientation === 'rotate') { ele.style.transform = ''; }

            if (adjust === 1) {
                ele.style.setProperty('--dx', (y1 - y0) + 'px');
                ele.style.setProperty('--dy', (x0 - x1) + 'px');
            } else if (adjust === 2) {
                ele.style.setProperty('--dx', (y1 - y0) + 'px');
                ele.style.setProperty('--dy', (x0 - x1) + 'px');
            } else if (adjust === 3) {
                ele.style.setProperty('--dx', (x1 - x0) + 'px');
                ele.style.setProperty('--dy', (y1 - y0) + 'px');
            } else if (adjust === 4) {
                ele.style.setProperty('--dx', (y1 - y0 - 10) + 'px');
                ele.style.setProperty('--dy', (y1 - y0) + 'px');
            } else if (adjust === 5) {
                ele.style.setProperty('--dx', (x0 - x1) + 'px');
                ele.style.setProperty('--dy', (y1 - y0) + 'px');
            } else if (adjust === 6) {
                ele.style.setProperty('--dx', (y0 - y1) + 'px');
                ele.style.setProperty('--dy', (x0 - x1) + 'px');
            } else {
                ele.style.setProperty('--dx', (x1 - x0) + 'px');
                ele.style.setProperty('--dy', (y1 - y0) + 'px');
            }

            // restore the original transforms back to the containers
            origin.style.transform = '';
            destination.style.transform = '';
        }

        return {
            'stacking_context_root': stacking_context_root,
            'origin': origin,
            'ele_original_zIndex_inline': ele_original_zIndex_inline,
        };
    }

    const afterAnimation = (...args) => {

        const before_result = args[args.length-1];
        const { stacking_context_root, origin, ele_original_zIndex_inline } = before_result;
        const ele = args[0];
        const destination = args[1];
        const offset_method = args[4];

        destination.appendChild(ele);

        ele.style.zIndex = ele_original_zIndex_inline;

        // guard against race condition from recording root_original_zIndex when several calls are firing concurrently
        const root_tracker = active_zIndex_map.get(stacking_context_root);
        if (root_tracker) {
            root_tracker.count--;

            if (root_tracker.count === 0) {
                stacking_context_root.style.zIndex = root_tracker.original_zIndex;
                active_zIndex_map.delete(stacking_context_root);
            }
        }

        if (origin !== stacking_context_root) {
            const origin_tracker = active_zIndex_map.get(origin);
            if (origin_tracker) {
                origin_tracker.count--;

                if (origin_tracker.count === 0) {
                    origin.style.zIndex = origin_tracker.original_zIndex;
                    active_zIndex_map.delete(origin);
                }
            }
        }

        if (offset_method) {
            // Restore native layout styles and clean up animation custom properties
            ele.style.transform = '';
            ele.style.removeProperty('--dx');
            ele.style.removeProperty('--dy');
            ele.style.removeProperty('--sx');
            ele.style.removeProperty('--sy');
            ele.style.removeProperty('--rot');
            ele.style.removeProperty('--start-rot');
            ele.style.removeProperty('--end-rot');

            dojo.setStyle(ele, {
                'top': '',
                'left': '',
                'width': '',
                'height': ''
            });
        }
    };

    const func = {
        before: beforeAnimation,
        after: afterAnimation
    }

    return func;
}

// Adds className to element and resolves when its animation ends: { ok: true }, or { ok: false, reason } when the
// fallback settles it (with one warning). When shouldAnimate() is false, and once the tab is hidden, the wait goes
// straight to that end, { ok: true }. hooks is any { before?, after? }, called as before(...params) and
// after(...params, before_result); moveToNewParent() returns one. keepClass: false removes the class at the end.
export function animate(element, className, options = {}) {
    const { hooks = null, params = [], destroy = false, keepClass = true } = options;
    const ele = element, class_name = className, func = hooks, remove_class = !keepClass;

    return new Promise(resolve => {
        let before_result = {};
        // rule 7 (dev builds): the element is under a hideable container before before() runs, or after it
        const hideable_at_start = dev_checks ? hideableContainer(ele) : null;
        if (func && 'before' in func) {
            // a throw in before() settles the wait at once ({ ok: false }), without adding the class
            try {
                before_result = func.before(...params);
            } catch (error) {
                console.error('[FA animation error]', class_name, error);
                resolve({ ok: false, reason: `before() threw: ${error}` });
                return;
            }
        }
        const hideables = dev_checks ? [...new Set([hideable_at_start, hideableContainer(ele)])].filter(c => c !== null) : null;

        // fallback: if the animation can't run or its end never arrives, settle anyway (with a warning)
        // through the normal completion path, instead of leaving the caller waiting forever
        let settled = false;
        let check_frame = null;
        let cancel_frame = null;
        let backstop = null;
        const had_class = ele.classList.contains(class_name);
        const wait_id = next_wait_id++;

        const complete = (keep_detached, reason = null, skipped = false) => {
            if (settled) { return; }
            settled = true;
            pending_waits.delete(wait_id);
            skips.delete(wait_id);
            if (dev_checks) { wait_elements.delete(wait_id); }
            cancelAnimationFrame(check_frame);
            cancelAnimationFrame(cancel_frame);
            clearTimeout(backstop);
            ele.removeEventListener('animationcancel', onAnimationCancel);
            const old_parent = ele.parentNode;
            const old_next = ele.nextSibling;

            let after_error = null;
            if (func && 'after' in func) {
                const after_args = [...params, before_result];
                // a throw in after() is logged, and the rest of the completion below still runs
                try {
                    func.after(...after_args);
                } catch (error) {
                    console.error('[FA animation error]', class_name, error);
                    after_error = `after() threw: ${error}`;
                }
            }
            // an element that was removed from the document stays removed: after() still runs its cleanup
            // (z-index map, styles), but the element is put back where it was instead of at its destination
            if (keep_detached && ele.parentNode !== old_parent) {
                if (old_parent) { old_parent.insertBefore(ele, old_next && old_next.parentNode === old_parent ? old_next : null); }
                else { ele.remove(); }
            }
            if (remove_class) { ele.classList.remove(class_name); }
            ele.removeEventListener('animationend', afterAnimationCb);
            if (destroy) { ele.remove(); }
            // after after(): moving an element starts its animations again
            else if (skipped && !remove_class) { finishAnimations(ele); }
            const reasons = [reason, after_error].filter(r => r !== null);
            const result = reasons.length === 0 ? { ok: true } : { ok: false, reason: reasons.join('; ') };
            if (listener !== null) { emit({ kind: 'animation-settle', id: wait_id, className: class_name, ...result, ...(skipped ? { skipped } : {}) }); }
            resolve(result);
        };
        const skip = () => { complete(!ele.isConnected, null, true); };
        // only the element's own animationend ends the wait: one bubbling up from a descendant is ignored (rule 6)
        const afterAnimationCb = (event) => { if (event.target === ele) { complete(false); } };

        // CSS animations still to come on the element or its descendants (animationend bubbles up from them)
        const liveAnimations = () => ele.getAnimations({ subtree: true }).filter(anim =>
            (typeof CSSAnimation === 'undefined' || anim instanceof CSSAnimation)
            && (anim.pending || anim.playState === 'running'));

        const isRendered = () => ele.checkVisibility ? ele.checkVisibility() : ele.getClientRects().length > 0;

        const fallback = (reason) => {
            if (settled) { return; }
            const path = [];
            for (let node = ele; node && path.length < 4; node = node.parentElement) {
                if (node.id) { path.unshift(`#${node.id}`); break; }
                const classes = Array.from(node.classList).filter(c => c !== class_name).slice(0, 2);
                path.unshift(node.tagName.toLowerCase() + classes.map(c => `.${c}`).join(''));
            }
            const gamestate = game.gamedatas && game.gamedatas.gamestate;
            const title = document.getElementById('pagemaintitletext');
            const text = `[FA animation fallback] ${reason} | element: ${path.join(' > ')} | class: ${class_name}`
                + ` | state: ${gamestate ? gamestate.name : '?'} | title: "${title ? title.textContent.trim() : ''}"`;
            console.warn(text);
            fallback_warnings.push({ t: Math.round(performance.now()), text });
            if (fallback_warnings.length > FALLBACK_WARNINGS_KEPT) { fallback_warnings.shift(); }
            if (listener !== null) { emit({ kind: 'animation-fallback', id: wait_id, className: class_name, reason, text }); }
            complete(!ele.isConnected, reason);
        };

        // timeout backstop: what's left of the running animations (delay included) plus 1s
        const armBackstop = () => {
            let remaining = 0;
            for (const anim of liveAnimations()) {
                remaining = Math.max(remaining, anim.effect.getComputedTiming().endTime - (anim.currentTime || 0));
            }
            if (!isFinite(remaining)) { return; } // an infinite animation never ends; no backstop
            const delay = Math.round(remaining) + 1000;
            backstop = setTimeout(() => {
                const detail = !ele.isConnected ? ' (element removed)' : (!isRendered() ? ' (element hidden)' : '');
                fallback(`no animationend within ${delay} ms${detail}`);
            }, delay);
        };

        const checkAnimation = () => {
            if (settled) { return; }
            if (hideables !== null && hideables.length > 0) { warnHideable(hideables, pending_waits.get(wait_id)); }
            pending_waits.get(wait_id).visibleAtStart = ele.isConnected && isRendered();
            if (!ele.isConnected) { fallback('element is not in the document'); }
            else if (!isRendered()) { fallback('element or an ancestor is not rendered (display:none)'); }
            else if (liveAnimations().length === 0) {
                fallback(had_class ? 'class was already present and no animation is running' : 'no animation started');
            }
            else { armBackstop(); }
        };

        // a cancel (also one bubbling up from a descendant) only settles once nothing is left running
        const onAnimationCancel = () => {
            cancelAnimationFrame(cancel_frame);
            cancel_frame = requestAnimationFrame(() => {
                if (!settled && (!ele.isConnected || !isRendered() || liveAnimations().length === 0)) {
                    fallback(ele.isConnected ? 'animation cancelled' : 'animation cancelled (element removed)');
                }
            });
        };

        ele.addEventListener('animationend', afterAnimationCb);
        const gamestate_at_start = game.gamedatas && game.gamedatas.gamestate;
        // visibleAtStart is measured at the one-frame check, where the checks below measure it: measuring it here
        // would force a style recalculation before the caller has finished placing and showing things
        pending_waits.set(wait_id, { id: wait_id, path: elementPath(ele, class_name), className: class_name, origin: animation_origin,
            start: performance.now(), visibleAtStart: null, state: gamestate_at_start ? gamestate_at_start.name : '?' });
        if (dev_checks) {
            pending_waits.get(wait_id).hideable = hideables.length > 0 ? hideables.map(containerName).join(' then ') : null;
            wait_elements.set(wait_id, ele);
        }
        if (listener !== null) { emit({ kind: 'animation-start', ...pending_waits.get(wait_id) }); }
        ele.classList.add(class_name);
        skips.set(wait_id, skip);
        // not at once: when several start together, every before() runs before the first after()
        if (!shouldAnimate()) { queueMicrotask(skip); return; }

        // checked one frame later, after the caller has finished placing and showing things
        if (typeof ele.getAnimations === 'function') {
            ele.addEventListener('animationcancel', onAnimationCancel);
            check_frame = requestAnimationFrame(checkAnimation);
        }
    });
}

function getStackingContextRoot(origin, destination) {
    // find the lowest common ancestor
    const origin_ancestors = new Set();
    let current = origin.parentElement;

    while (current) {
        origin_ancestors.add(current);
        current = current.parentElement;
    }

    let common_ancestor = null;
    current = destination.parentElement;

    while (current) {
        if (origin_ancestors.has(current)) {
            common_ancestor = current;
            break;
        }
        current = current.parentElement;
    }

    if (!common_ancestor || common_ancestor === origin) { return origin; }

    // find the direct child of the lowest common ancestor that is ancestor to origin
    let direct_child = origin;
    while (direct_child.parentElement && direct_child.parentElement !== common_ancestor) {
        direct_child = direct_child.parentElement;
    }
    return direct_child;
}
