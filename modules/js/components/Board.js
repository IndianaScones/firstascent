// The board (P5.5; MIGRATION_PLAN.md §3.2, Phase P5): the Pitches' ropes, climbers, Asset tokens and tooltips, the route
// highlight, and the Headwall's reveal. One instance, made in Game's constructor, kept as this.gameBoard (this.board is the
// board's name, 'desert' or 'forest'); it keeps no DOM references between calls (an undo re-runs setup, not the constructor).
//  - A hex is a Pitch's place, #pitch_<hex>; a pitch id is the tile there, class p<id>.
//  - Inside a tile the order is: rope hub, climbers, The Trifecta's drawer, tokens (Game.setup calls the methods in that order).
//  - Not here: The Trifecta's drawer and the Pitches' click path (P5.6), pitchTooltip in Utils.js (P5.13), and the climbs'
//    costs. The model (model/ClientModel.js) holds the ropes and the positions as the server sends them: only how a
//    rope is drawn is worked out here.
// $, dojo and _ are globals, as in Utils.js.

// the way back: the rotation a rope is drawn with if it was climbed to the left or down
const TURNED = { '30': '210', '90': '270', '330': '150' };

export class Board {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
        // the route highlight: one bound pair, so adding them to a climber twice does nothing
        this.on_hover = (evt) => this.highlightRoute(evt);
        this.on_hover_end = (evt) => this.unHighlightRoute(evt);
        this.on_climber_click = (evt) => this.clickPitchUnder(evt);
    }

    // ---- setup ----

    // setup: the board's class and the forest's tile size
    setupBoard() {
        if (this.game.player_count <= 3) {
            $('board').classList.add('desert');
            this.game.board = 'desert';
        } else {
            $('board').classList.add('forest');
            dojo.query('.pitch_wrap').style({
                'height':'13.6%',
                'width':'7.81%',
            });
            this.game.board = 'forest';
        }
    }

    // setup, after the player panels: the ropes and the climbers
    setupClimbers(gamedatas) {
        const player_ids = Object.keys(gamedatas.players).filter(player_id => gamedatas.players[player_id].character);

        for (const player_id of player_ids) {
            this.game.model.getRopes(player_id).forEach((rope, i) => this.renderRope(player_id, rope, i + 1));
            this.placeClimber(player_id, this.climberParent(player_id));
            if (this.game.model.getRopes(player_id).length > 0) { this.listenHover(player_id); }
        }
        for (const hex of new Set(player_ids.map(player_id => this.game.model.getPosition(player_id)))) { this.layoutHex(hex); }
    }

    // setup: the Asset tokens a Climbing Card put on Pitches
    setupTokens(gamedatas) {
        if (gamedatas.pitch_asset_tokens != []) {
            for (let [pitch_type_arg, token_type_array] of Object.entries(gamedatas.pitch_asset_tokens)) {
                const pitch = dojo.query(`.p${pitch_type_arg}`)[0];
                for (let type of token_type_array) {
                    const wrapper = this.placeTokenWrapper(pitch, pitch_type_arg);
                    const icon = dojo.place(`<div class="${type}_token symbol_token"></div>`, wrapper);
                }
            }
        }
    }

    // setup: the tooltips of the face-up Pitches
    setupTooltips(gamedatas) {
        let pitches_num = null;
        if (this.game.player_count <= 3) { pitches_num = 21; }
        else if (this.game.player_count >= 4) { pitches_num = 27; }
        if (gamedatas.headwall_revealed) { pitches_num = this.game.board === 'desert' ? 32: 43; }

        for (let i=1; i<=pitches_num; i++) {
            this.updateTooltip(i);
        }
    }

    // ---- the climbers and the ropes ----

    // a player's climber, new, and its tooltip
    placeClimber(player_id, destination) {
        const { players, characters } = this.game.gamedatas;
        const mx_y = characters[players[player_id].character]['mx_y'];
        dojo.place(this.bga.gameui.format_block('jstpl_meeple', {
            player_id : player_id,
            mX : mx_y[0],
            mY : mx_y[1]
        }), destination);
        const meeple_id = `meeple_${player_id}`;
        this.bga.gameui.addTooltipHtml(meeple_id, _('Climber'), 500);
        $(meeple_id).addEventListener('click', this.on_climber_click);
    }

    // A climber covers part of its Pitch: a click on it is a click on the Pitch, if the player can click that now (click() on
    // an element ignores pointer-events)
    clickPitchUnder(evt) {
        const pitch = evt.currentTarget.closest('.pitch');
        if (!pitch) { return; }
        const click_ele = pitch.nextElementSibling;
        if (!click_ele.onclick || window.getComputedStyle(click_ele).pointerEvents === 'none') { return; }
        evt.stopPropagation();
        click_ele.click();
    }

    // where a player's climber belongs: on its Pitch, or off the board in the player's panel
    climberParent(player_id) {
        const hex = this.game.model.getPosition(player_id);
        return $(hex === '0' ? `${player_id}_water_and_psych` : `pitch_${hex}`);
    }

    // into a Pitch, or into a panel, before the first-player token, where setup puts it
    putClimber(meeple, destination) {
        const token = destination.querySelector('#starting_player');
        if (token) { token.before(meeple); }
        else { destination.append(meeple); }
    }

    // A Pitch's climbers, by the order they climbed it: the first in the centre, the next at over_meeple_1 to _4, so when
    // one leaves, the others close up. The DOM keeps the same order. Not for '0'
    layoutHex(hex) {
        if (hex === '0') { return; }
        const order = player_id => this.game.model.getRopes(player_id).find(rope => rope.to === hex).order;
        const meeples = Object.keys(this.game.gamedatas.players)
            .filter(player_id => this.game.model.getPosition(player_id) === hex)
            .sort((a, b) => order(a) - order(b))
            .map(player_id => $(`meeple_${player_id}`));
        meeples.forEach((meeple, i) => {
            this.resetSpot(meeple);
            if (i > 0) { meeple.classList.add(`over_meeple_${i}`); }
        });
        const shown = [...$(`pitch_${hex}`).querySelectorAll('.meeple')];
        if (meeples.some((meeple, i) => meeple !== shown[i])) { $(`pitch_${hex}_rope`).after(...meeples); }
    }

    resetSpot(meeple) {
        meeple.classList.remove('over_meeple_1', 'over_meeple_2', 'over_meeple_3', 'over_meeple_4');
    }

    // The climber moves into its new place, where the page draws it, and is put back over where it was (origin, its rect before): the
    // inline top and left, and the --d* properties its animation ends at. The others of both Pitches take their spots
    startFlight(meeple, origin, destination, from, to) {
        const temp_meeple = dojo.place('<div class="meeple"></div>', destination);
        const { width, height } = temp_meeple.getBoundingClientRect();
        temp_meeple.remove();

        this.putClimber(meeple, destination);
        this.resetSpot(meeple);
        this.layoutHex(from);
        this.layoutHex(to);
        const { top, left } = window.getComputedStyle(meeple);
        const target = meeple.getBoundingClientRect();

        meeple.style.setProperty('--dw', `${width}px`);
        meeple.style.setProperty('--dh', `${height}px`);
        meeple.style.setProperty('--dt', top);
        meeple.style.setProperty('--dl', left);
        meeple.style.top = `${parseFloat(top) + origin.top - target.top}px`;
        meeple.style.left = `${parseFloat(left) + origin.left - target.left}px`;
    }

    // the route highlight, from a climber's first Rope on
    listenHover(player_id) {
        const meeple = $(`meeple_${player_id}`);
        meeple.addEventListener('mouseover', this.on_hover);
        meeple.addEventListener('mouseout', this.on_hover_end);
    }

    // place: false for a rope in a clip window, which takes the over_ class instead, so that both move
    ropeHtml(player_id, rope, rope_num, place = true) {
        const { players, characters } = this.game.gamedatas;
        const rope_color = characters[players[player_id].character]['rx_y']['board'];
        return this.bga.gameui.format_block('jstpl_rope', {
            player_id : player_id,
            rope_num : rope_num,
            extra_classes : [rope.mini && 'mini_rope', place && this.placeClass(rope)].filter(Boolean).join(' '),
            rX : rope_color[0],
            rY : rope_color[1],
        });
    }

    // the rope's place beside the ropes already there (firstascent.css); none for the first
    placeClass(rope) {
        return rope.overlap ? `over_${rope.overlap}` : '';
    }

    // One settled rope, from the server's record (Model/Board.php, ropes): at setup, after a climb's animation, and in a tab
    // that doesn't animate, so the page is the same in each. rope_num: its place in the player's list, from 1. Returns the
    // element it adds to the hub.
    //  - The ropes between two neighbouring Pitches hang in one hub, whichever way they were climbed, so they lie side by side.
    //    Ledge ropes and first Ropes hang where they lead.
    //  - A hub's order: by the place the rope lies in, then by overlap, whoever climbed first and whatever was drawn first.
    renderRope(player_id, rope, rope_num) {
        const { ledge } = rope;
        const turned = !ledge && rope.rotation in TURNED;
        const rotation = turned ? TURNED[rope.rotation] : rope.rotation;
        const hub = $(`pitch_${turned ? rope.from : rope.to}_rope`);

        let html = `<div id="rope_wrapper_${player_id}_${rope_num}" class="rope_wrapper r${rotation} ${ledge ? `${ledge}_ledge_refresh` : ''}">${this.ropeHtml(player_id, rope, rope_num, !ledge)}</div>`;
        if (ledge) { html = `<div id="overflow_wrapper_${rope.to}_${player_id}" class="overflow_${rotation} rope_overflow ${ledge}_ledge_overflow ${this.placeClass(rope)}">${html}</div>`; }

        const hub_order = `${rotation} ${ledge ?? ''} ${rope.overlap}`;
        const next = [...hub.children].find(other => other.dataset.hubOrder > hub_order);
        const element = dojo.place(html, next ?? hub, next ? 'before' : 'last');
        element.dataset.hubOrder = hub_order;
        return element;
    }

    // A climb, the player's last rope in the model: the rope and the climber go to the Pitch, animated or placed. The caller
    // awaits the Water and Psych cubes first
    async climb(player_id) {
        const ropes = this.game.model.getRopes(player_id);
        const rope_num = ropes.length;
        const rope = ropes[rope_num - 1];
        const { rotation, ledge } = rope;
        const from_ground = rope.from === '0';
        const destination_pitch_ele = $(`pitch_${rope.to}`);
        const rope_destination = $(`pitch_${rope.to}_rope`);
        const meeple = $(`meeple_${player_id}`);

        if (this.game.utils.shouldAnimate()) {

            const rope_counter = $(`${player_id}_rope_counter`);
            const rope_anim = from_ground ? 'rope_counter_to_pitch' : 'rope_pitch_to_pitch';
            const meeple_anim = from_ground ? 'meeple_panel_to_pitch' : 'meeple_pitch_to_pitch';
            const mobile_version = $('ebd-body').classList.contains('mobile_version') ? true : false;
            if (meeple_anim === 'meeple_panel_to_pitch' && mobile_version) {
                $('board').style.zIndex = '1053';
                $('starting_player').style.zIndex = '1054';
            }

            this.game.utils.updateTitlebar(_('Placing Rope and Climber'));

            // the rope, in a wrapper that clips it while it moves
            const overflow_wrapper = dojo.place(
                `<div id="overflow_wrapper_${rope.to}_${player_id}" class="overflow_${rotation} rope_overflow ${ledge ? `${ledge}_ledge_overflow` : ''} ${from_ground ? '' : this.placeClass(rope)}">
                    <div id="rope_wrapper_${player_id}_${rope_num}" class="rope_wrapper r${rotation}">${this.ropeHtml(player_id, rope, rope_num, from_ground)}</div>
                </div>`, rope_destination);
            if (from_ground) {
                overflow_wrapper.classList.remove(`overflow_${rotation}`);
                overflow_wrapper.classList.add('overflow_counter');
                const rope_counter_top = rope_counter.getBoundingClientRect().top;
                const overflow_wrapper_bottom = overflow_wrapper.getBoundingClientRect().bottom;
                const overflow_height = overflow_wrapper_bottom - rope_counter_top;
                overflow_wrapper.style.height = `${overflow_height-8}px`;
            }

            const rope_wrapper = $(`rope_wrapper_${player_id}_${rope_num}`);
            if (!ledge) {
                const { top: overflow_top, left: overflow_left } = overflow_wrapper.getBoundingClientRect();

                if (from_ground) {
                    rope_counter.append(rope_wrapper);
                    const rope_origin_rect = rope_wrapper.getBoundingClientRect();
                    overflow_wrapper.append(rope_wrapper);
                    const rope_origin_top_diff = (rope_origin_rect.top - overflow_top);
                    const rope_origin_left_diff = (rope_origin_rect.left - overflow_left);

                    // derive dynamic offsets relative to the origin element's size
                    const originRect = rope_counter.getBoundingClientRect();
                    const dynamicOffsetY = originRect.height * 1.7;
                    const dynamicOffsetX = originRect.width * -.9;

                    rope_wrapper.style.top = `${rope_origin_top_diff}px`;
                    rope_wrapper.style.left = `${rope_origin_left_diff}px`;

                    // explicitly declare the start position for the 0% keyframe
                    rope_wrapper.style.setProperty('--dtop-start', `${rope_origin_top_diff}px`);
                    rope_wrapper.style.setProperty('--dleft-start', `${rope_origin_left_diff}px`);

                    // set proportional waypoint coordinates
                    rope_wrapper.style.setProperty('--dtcounter', `${rope_origin_top_diff + dynamicOffsetY}px`);
                    rope_wrapper.style.setProperty('--dlcounter', `${rope_origin_left_diff + dynamicOffsetX}px`);
                }

                // The flight ends with the rope's middle where the settled rope's is, and with the settled rope's size: that
                // rope is drawn, measured and removed
                const settled = this.renderRope(player_id, rope, rope_num);
                rope_wrapper.style.width = `${settled.getBoundingClientRect().width}px`;
                const [settled_top, settled_left] = this.middle(settled.firstElementChild);
                settled.remove();
                const [flown_top, flown_left] = this.middle(rope_wrapper.firstElementChild);
                const { top, left } = rope_wrapper.getBoundingClientRect();
                rope_wrapper.style.setProperty('--dt', `${top - overflow_top + settled_top - flown_top}px`);
                rope_wrapper.style.setProperty('--dl', `${left - overflow_left + settled_left - flown_left}px`);
            }

            // the climber
            const origin = meeple.getBoundingClientRect();
            if (meeple_anim === 'meeple_panel_to_pitch' && mobile_version) {
                const meeple_placeholder = meeple.cloneNode();
                meeple_placeholder.id = 'meeple_placeholder';
                meeple_placeholder.style.visibility = 'hidden';
                meeple.after(meeple_placeholder);
            }
            this.startFlight(meeple, origin, destination_pitch_ele, rope.from, rope.to);
            meeple.style.width = `${origin.width}px`;
            meeple.style.height = `${origin.height}px`;

            if (ledge) {

                const args = [meeple, destination_pitch_ele];
                await this.game.utils.animationPromise(meeple, 'meeple_pitch_to_pitch', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
                Object.assign(meeple.style, { zIndex: '', top: '', left: '', width: '', height: '' });

                // temporarily elevate z-index during animation to prevent clipping
                rope_wrapper.style.zIndex = '1050';
                await this.game.utils.animationPromise(rope_wrapper, `${ledge}_ledge_destination`, 'anim', null, false, false);
            }
            else {

                const rope_and_meeple_anim = [];

                let args = [rope_wrapper, rope_destination];
                rope_and_meeple_anim.push(this.game.utils.animationPromise.bind(null, rope_wrapper, rope_anim, 'anim', this.game.utils.moveToNewParent(), false, true, ...args));

                args = [meeple, destination_pitch_ele];
                rope_and_meeple_anim.push(this.game.utils.animationPromise.bind(null, meeple, meeple_anim, 'anim', this.game.utils.moveToNewParent(), false, true, ...args));

                await Promise.all(rope_and_meeple_anim.map(func => { return func(); }));
                if (meeple_anim === 'meeple_panel_to_pitch' && mobile_version) {
                    $('board').style.zIndex = '';
                    $('starting_player').style.zIndex = '';
                    $('meeple_placeholder').remove();
                }
                Object.assign(meeple.style, { zIndex: '', top: '', left: '', width: '', height: '' });
            }

            // the settled rope, the one a page load draws
            rope_wrapper.remove();
            overflow_wrapper.remove();
            this.renderRope(player_id, rope, rope_num);

        } else { // shouldn't animate

            this.renderRope(player_id, rope, rope_num);
            destination_pitch_ele.append(meeple);
            this.layoutHex(rope.from);
        }
        this.layoutHex(rope.to);
        this.listenHover(player_id);
    }

    // a bail: the climber goes back from the hex it was on to a Pitch, or off the board
    async moveClimber(player_id, from) {
        const to = this.game.model.getPosition(player_id);
        const meeple = $(`meeple_${player_id}`);
        const destination = this.climberParent(player_id);

        if (this.game.utils.shouldAnimate()) {
            const meeple_anim = to === '0' ? 'meeple_panel_to_pitch' : 'meeple_pitch_to_pitch';
            this.startFlight(meeple, meeple.getBoundingClientRect(), destination, from, to);
            const args = [meeple, destination];
            await this.game.utils.animationPromise(meeple, meeple_anim, 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
            meeple.style.top = '';
            meeple.style.left = '';
            this.putClimber(meeple, destination);
        }
        else { // shouldn't animate
            this.putClimber(meeple, destination);
            this.resetSpot(meeple);
            this.layoutHex(from);
        }
        this.layoutHex(to);
    }

    // an element's middle on the screen, [top, left]
    middle(element) {
        const { top, left, width, height } = element.getBoundingClientRect();
        return [top + height / 2, left + width / 2];
    }

    // hovering over a climber: the player's ropes stand out
    highlightRoute(event) {

        const meeple = event.target;
        const player_id = meeple.id.split('_').pop();
        const color = this.game.gamedatas.player_names_and_colors[player_id]['color'];
        dojo.query('.rope').forEach(ele => {

            if (ele.id.startsWith(`${player_id}_rope_`)) {
                ele.style.boxShadow = `0 0 25px 10px ${color}`; // the ropes are laid out five times larger (firstascent.css)
                ele.style.zIndex = '50';
            }
            else { ele.style.opacity = 0.25; }
        });
    }

    unHighlightRoute(event) {

        const meeple = event.target;
        const player_id = meeple.id.split('_').pop();
        dojo.query('.rope').forEach(ele => {

            if (ele.id.startsWith(`${player_id}_rope_`)) {
                ele.style.boxShadow = '';
                ele.style.zIndex = '';
            }
            else { ele.style.opacity = ''; }
        });
    }

    // ---- the tokens and the tooltips ----

    // an Asset token's wrapper on a Pitch, placed by how many the Pitch has
    placeTokenWrapper(pitch, pitch_type_arg) {
        const wrapper = dojo.place(`<div id="${pitch_type_arg}_token_wrapper" class="pitch_token_wrapper"></div>`, pitch);
        switch (pitch.querySelectorAll('.pitch_token_wrapper').length) {
            case 2: 
                wrapper.id += '_2';
                wrapper.classList.add('pitch_token_wrapper_2');
                break;
            case 3:
                wrapper.id += '_3';
                wrapper.classList.add('pitch_token_wrapper_3');
                break;
        }
        return wrapper;
    }

    // a face-up Pitch's tooltip: its tokens and its rope order, from the model
    updateTooltip(hex) {
        const pitch_id = $(`pitch_${hex}`).classList[1].slice(1);
        this.game.utils.pitchTooltip(`pitch_${hex}_click`, pitch_id, this.getSkillTokens(pitch_id), this.getRopeOrder(hex));
    }

    // the tokens of a pitch id, for pitchTooltip
    getSkillTokens(pitch_id) {
        return this.game.model.getPitchTokens(pitch_id).map((type, i) => {
            const token = document.createElement('div');
            token.innerHTML = `<div id="${pitch_id}_token_wrapper" class="pitch_token_wrapper"><div class="${type}_token symbol_token"></div></div>`;
            if (i > 0) { token.firstElementChild.classList.add(`pitch_token_wrapper_${i + 1}`); }
            return token.firstElementChild;
        });
    }

    // the climbers of a hex in the order they climbed it, for pitchTooltip
    getRopeOrder(hex) {
        const { players } = this.game.gamedatas;
        const climbers = Object.keys(players)
            .map(player_id => ({ player_id, rope: this.game.model.getRopes(player_id).find(rope => rope.to === String(hex)) }))
            .filter(({ rope }) => rope)
            .sort((a, b) => a.rope.order - b.rope.order);
        if (climbers.length === 0) { return ''; }
        return 'Rope order:' + climbers.map(({ player_id }) => '<br>' + this.bga.gameui.format_block('jstpl_colored_name', {
            player_id : player_id,
            color : `#${players[player_id].color}`,
            player_name : players[player_id].name,
        })).join('');
    }

    // ---- the Headwall ----

    // The reveal: each face-down tile flips, then the Pitch itself takes its place. headwall: hex => pitch id
    async revealHeadwall(headwall) {
        let flip_anims = [];
        const new_pitches = [];
        for (const [location, type_arg] of Object.entries(headwall)) {
            const pitch_ele = $(`pitch_${location}`);
            const wrapper = pitch_ele.parentElement;
            const pitch = this.game.gamedatas.pitches[type_arg];

            new_pitches.push([this.bga.gameui.format_block('jstpl_pitch', {
                location : location,
                type_arg : type_arg,
                pbX : pitch.x_y[0],
                pbY : pitch.x_y[1],
            }), wrapper, location]);
        }

        if (this.game.utils.shouldAnimate()) {

            this.game.utils.updateTitlebar(_('Revealing Headwall'));
            for (const [location, type_arg] of Object.entries(headwall)) {

                const pitch_ele = $(`pitch_${location}`);
                const wrapper = pitch_ele.parentElement;
                const pitch = this.game.gamedatas.pitches[type_arg];
                const background_pos = pitch_ele.style.backgroundPosition;

                dojo.query(`#${wrapper.id} *`).forEach(ele => { ele.remove(); });

                const pitch_flip = dojo.place(this.bga.gameui.format_block('jstpl_flip_card', {
                    card_id : type_arg,
                    extra_classes : '',
                    back_type : 'pitch pitch_back_for_flip',
                    front_type : 'pitch',
                    cX : pitch.x_y[0],
                    cY : pitch.x_y[1]
                }), wrapper);
                pitch_flip.firstElementChild.firstElementChild.style.backgroundPosition = background_pos;

                flip_anims.push(this.game.utils.animationPromise.bind(null, pitch_flip.firstElementChild, 'flip_transform', 'anim', null, false, false));
            }

            await Promise.all(flip_anims.map((func) => { return func(); }));
            new_pitches.map(pitch => {

                const wrapper = pitch[1];
                dojo.query(`#${wrapper.id} *`).forEach(ele => { ele.remove(); });

                dojo.place(pitch[0], wrapper, 1);
                this.updateTooltip(pitch[2]);
            });
        }
        else { // shouldn't animate

            new_pitches.map(pitch => {

                const wrapper = pitch[1];
                dojo.query(`#${wrapper.id} *`).forEach(ele => { ele.remove(); });

                dojo.place(pitch[0], wrapper, 1);
                this.updateTooltip(pitch[2]);
            });
        }
    }
}
