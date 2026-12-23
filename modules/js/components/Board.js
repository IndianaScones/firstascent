// The board (P5.5; MIGRATION_PLAN.md §3.2, Phase P5): the Pitches' ropes, climbers, Asset tokens and tooltips, the route
// highlight, and the Headwall's reveal. One instance, made in Game's constructor, kept as this.gameBoard (this.board is the
// board's name, 'desert' or 'forest'); it keeps no DOM references between calls (an undo re-runs setup, not the constructor).
//  - A hex is a Pitch's place, #pitch_<hex>; a pitch id is the tile there, class p<id>.
//  - Inside a tile the order is: rope hub, climbers, The Trifecta's drawer, tokens (Game.setup calls the methods in that order).
//  - Not here: The Trifecta's drawer and the Pitches' click path (P5.6), pitchTooltip in Utils.js (P5.13), and the climbs'
//    costs. The model (model/ClientModel.js) holds the routes and the positions.
// $, dojo and _ are globals, as in Utils.js.
export class Board {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
        // the route highlight: one bound pair, so adding them to a climber twice does nothing
        this.on_hover = (evt) => this.highlightRoute(evt);
        this.on_hover_end = (evt) => this.unHighlightRoute(evt);
    }

    // ---- setup ----

    // setup: the board's class, the forest's tile size, the Ledge's rows
    setupBoard() {
        if (this.game.player_count <= 3) {
            $('board').classList.add('desert');
            this.game.board = 'desert';
            this.lower_ledge = ['16', '17', '18', '19', '20', '21'];
            this.upper_ledge = ['22', '23', '24', '25', '26'];
            this.ledge = [...this.lower_ledge, ...this.upper_ledge];
        } else {
            $('board').classList.add('forest');
            dojo.query('.pitch_wrap').style({
                'height':'13.6%',
                'width':'7.81%',
            });
            this.game.board = 'forest';
            this.lower_ledge = ['20', '21', '22', '23', '24', '25', '26', '27'];
            this.upper_ledge = ['28', '29', '30', '31', '32', '33', '34'];
            this.ledge = [...this.lower_ledge, ...this.upper_ledge];
        }
    }

    // setup, after the player panels: each player's ropes and climber, on the board or in the panel
    setupClimbers(gamedatas) {
        for( const player_id in gamedatas.players )
        {
            const player = gamedatas.players[player_id];

            // meeple and ropes in panel and/or on board
            const pitch_tracker = gamedatas.pitch_tracker[player_id];
            const pitch_sets = gamedatas.pitch_sets[player_id];
            const rope_only_sets = this.game.utils.removeBacktrackPitchSets(pitch_sets);
            const pitches_rope_order = gamedatas.pitches_rope_order;
            const bailed_pitch = gamedatas.bailed_pitch[player_id];

            if (player.character) { 
                const character_id = gamedatas.players[player_id]['character'];
                const rope_color = gamedatas.characters[character_id]['rx_y']['board'];

                if (pitch_tracker.length === 1) {
                    const meeple_destination = `${player_id}_water_and_psych`;
                    this.placeClimber(player_id, meeple_destination);
                }
                else { 
                    const ledge_teleports = gamedatas.ledge_teleports[player_id];
                    const rope_overlaps = gamedatas.rope_overlaps[player_id];

                    for (let i=0; i<=rope_only_sets.length-1; i++) {
                        const rope_num = i+1;
                        const current_pitch_id = rope_only_sets[i][1];
                        const previous_pitch_id = rope_only_sets[i][0];
                        const current_pitch_rope_hub = `pitch_${current_pitch_id}_rope`;
                        const rope_info = this.game.utils.getRope(previous_pitch_id, current_pitch_id, gamedatas.board);
                        const rotation = rope_info['rotation'];
                        const extra_class = rope_info['mini'] ? 'mini_rope' : '';

                        // ledge teleportation rope
                        let ledge = false;
                        let overflow_ledge = '';
                        let direction = '';
                        let direction_for_overlap = '';
                        if (this.lower_ledge.includes(current_pitch_id) && ledge_teleports.includes(current_pitch_id)) {
                            ledge = true;
                            overflow_ledge = 'lower_ledge_overflow';
                            direction = 'lower_ledge_refresh';
                            direction_for_overlap = 'lower';
                        }
                        else if (this.upper_ledge.includes(current_pitch_id) && ledge_teleports.includes(current_pitch_id)) {
                            ledge = true;
                            overflow_ledge = 'upper_ledge_overflow';
                            direction = 'upper_ledge_refresh';
                            direction_for_overlap = 'upper';
                        }
                        if (ledge) {
                            const overflow_wrapper = dojo.place(
                                `<div id="overflow_wrapper_${current_pitch_id}_${player_id}" class="overflow_${rotation} rope_overflow ${overflow_ledge}">
                                    <div id="rope_wrapper_${player_id}_${rope_num}" class="rope_wrapper r${rotation} ${direction}"></div>
                                </div>`, current_pitch_rope_hub);
                        }

                        // pitch to pitch rope
                        else {
                            const rope_wrapper = dojo.place(`<div id="rope_wrapper_${player_id}_${rope_num}" class="rope_wrapper r${rotation}"></div>`, current_pitch_rope_hub);
                        }

                        // overlapping rope

                        if (Object.keys(rope_overlaps).includes(current_pitch_id)) {
                            const rope_wrapper = $(`rope_wrapper_${player_id}_${rope_num}`);
                            rope_wrapper.classList.add(`over_${rope_overlaps[current_pitch_id]}_${rotation}`, `over_${rope_overlaps[current_pitch_id]}`);
                            if (ledge) { rope_wrapper.parentElement.classList.add(`over_${rope_overlaps[current_pitch_id]}_${direction_for_overlap}`); }
                        }

                        // add climber order
                        const current_climber_order = pitches_rope_order[current_pitch_id].indexOf(player_id) + 1;
                        $(`rope_wrapper_${player_id}_${rope_num}`).classList.add(`climber_${current_climber_order}`);

                        const rope_i = dojo.place(this.bga.gameui.format_block('jstpl_rope', {
                            player_id : player_id,
                            rope_num : rope_num,
                            extra_classes : extra_class,
                            rX : rope_color[0],
                            rY : rope_color[1]
                        }), `rope_wrapper_${player_id}_${rope_num}`);

                        if (i === rope_only_sets.length-1 && bailed_pitch === null) {
                            this.placeClimber(player_id, `pitch_${current_pitch_id}`);
                            const meeple_ele = $(`meeple_${player_id}`);
                            meeple_ele.addEventListener('mouseover', this.on_hover);
                            meeple_ele.addEventListener('mouseout', this.on_hover_end);
                        }
                    } 
                }
                if (bailed_pitch) {
                    if (bailed_pitch === '0') {
                        if (player_id == this.bga.players.getCurrentPlayerId()) { this.placeClimber(player_id, $('ref_row')); }
                        else { this.placeClimber(player_id, $(`${player_id}_water_and_psych`)); }
                    }
                    else { this.placeClimber(player_id, $(`pitch_${bailed_pitch}`)); }
                    const meeple_ele = $(`meeple_${player_id}`);
                    meeple_ele.addEventListener('mouseover', this.on_hover);
                    meeple_ele.addEventListener('mouseout', this.on_hover_end);
                }
            }
        }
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
            const current_pitch = dojo.attr(`pitch_${i}`, 'class').slice(-2).replace(/^\D+/g, '');
            const skill_tokens = this.getSkillTokens(current_pitch);
            const rope_order = this.getRopeOrder(i);
            this.game.utils.pitchTooltip(`pitch_${i}_click`, current_pitch, skill_tokens, rope_order);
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
    }

    // A climb: the rope and the climber go to the Pitch, animated or placed. The caller awaits the Water and Psych cubes first.
    async climb(player_id, destination_pitch_id, pitch_rope_order) {
        const player = this.game.gamedatas.players[player_id];
        const character_id = player.character;
        const pitch_tracker = this.game.model.getPitchTracker(player_id);
        const bailed_pitch = this.game.gamedatas.bailed_pitch[player_id];
        const rope_overlaps = this.game.gamedatas.rope_overlaps[player_id];
        const current_pitch_id = bailed_pitch || pitch_tracker[pitch_tracker.length-2];
        const current_climber_order = pitch_rope_order.indexOf(player_id) + 1;

        const rope_num = pitch_tracker.length-1;
        const current_pitch_ele = current_pitch_id > 0 ? $(`pitch_${current_pitch_id}`) : null;
        const destination_pitch_ele = $(`pitch_${destination_pitch_id}`);
        const rope_destination = $(`pitch_${destination_pitch_id}_rope`);
        const rope_color = this.game.gamedatas.characters[character_id]['rx_y']['board'];
        const meeple = $(`meeple_${player_id}`);
        const meeple_origin = meeple.parentElement;
        const character_name = this.game.gamedatas.characters[character_id]['name'];

        const rope_info = this.game.utils.getRope(current_pitch_id, destination_pitch_id, this.game.gamedatas.board);
        const extra_class = rope_info['mini'] ? 'mini_rope' : '';

        const rope_block = this.bga.gameui.format_block('jstpl_rope', {
            player_id : player_id,
            rope_num : rope_num,
            extra_classes : extra_class,
            rX : rope_color[0],
            rY : rope_color[1],
        });

        // check for ledge teleportation
        let ledge = false;
        let ledge_loc = null;
        const cutoff_arr = this.game.board === 'desert' ? ['21', '22'] : ['27', '28'];
        const divider = this.game.board === 'desert' ? 21 : 27;

        if (this.game.utils.ledgeTeleportCheck(current_pitch_id, destination_pitch_id, cutoff_arr)) {

                ledge = true;
                ledge_loc = Number(destination_pitch_id) <= divider ? 'lower' : 'upper';
        }
        const overflow_ledge = ledge ? `${ledge_loc}_ledge_overflow` : ''
        const direction = Number(destination_pitch_id) <= divider ? 'lower_ledge_refresh' : 'upper_ledge_refresh';

        // Adjust if overlapping another rope
        let overlap = 0;

        if (ledge) {

            for (let player of Object.keys(this.game.gamedatas.players)) {
                if (player != player_id) {

                    const opponent_pitch_tracker = this.game.gamedatas.pitch_tracker[player];
                    for (let i=0; i<opponent_pitch_tracker.length-1; i++) {

                        const opponent_destination = opponent_pitch_tracker[i];
                        const opponent_current = opponent_pitch_tracker[i-1] ? opponent_pitch_tracker[i-1]: 0;
                        if (opponent_destination === destination_pitch_id
                            && this.game.utils.ledgeTeleportCheck(opponent_current, opponent_destination, cutoff_arr)) {

                            overlap++;
                        }
                    }
                }
            }
        }
        else {

            for (let player of Object.keys(this.game.gamedatas.players)) {
                if (player != player_id) {

                    const opponent_pitch_tracker = this.game.gamedatas.pitch_tracker[player];
                    for (let i=0; i<opponent_pitch_tracker.length-1; i++) {

                        if ((opponent_pitch_tracker[i] === current_pitch_id
                            || opponent_pitch_tracker[i] === destination_pitch_id)
                            &&
                              (opponent_pitch_tracker[i+1] === current_pitch_id
                            || opponent_pitch_tracker[i+1] === destination_pitch_id))
                            {
                                overlap++;
                            }
                    }
                }
            }
        }
        if (overlap) { this.game.gamedatas.rope_overlaps[player_id][destination_pitch_id] = overlap; }

        // adjust meeple if overlapping at summit
        const meeple_overlap = dojo.query(`#${destination_pitch_ele.id} .meeple`).length;

        if (this.game.utils.shouldAnimate()) {

            const rotation = rope_info['rotation'];
            const rope_origin = (rope_num > 1 && bailed_pitch !== '0') ? $(`pitch_${current_pitch_id}_rope`) : $(`${player_id}_rope_counter`);
            let rope_anim = (rope_num > 1 && bailed_pitch !== '0') ? 'rope_pitch_to_pitch' : 'rope_counter_to_pitch';
            const meeple_anim = (rope_num > 1 && bailed_pitch !== '0') ? 'meeple_pitch_to_pitch' : 'meeple_panel_to_pitch';
            const mobile_version = $('ebd-body').classList.contains('mobile_version') ? true : false;
            if (meeple_anim === 'meeple_panel_to_pitch' && mobile_version) {
                $('board').style.zIndex = '1053';
                $('starting_player').style.zIndex = '1054';
            }

            this.game.utils.updateTitlebar(_('Placing Rope and Climber'));

            // Rope
            const overflow_wrapper = dojo.place(
                `<div id="overflow_wrapper_${destination_pitch_id}_${player_id}" class="overflow_${rotation} rope_overflow ${overflow_ledge}">
                    <div id="rope_wrapper_${player_id}_${rope_num}" class="rope_wrapper r${rotation}"></div>
                </div>`, rope_destination);
            if (rope_num === 1 || bailed_pitch === '0') {
                overflow_wrapper.classList.remove(`overflow_${rotation}`);
                overflow_wrapper.classList.add('overflow_counter');
                const rope_counter_top = rope_origin.getBoundingClientRect().top;
                const overflow_wrapper_bottom = overflow_wrapper.getBoundingClientRect().bottom;
                const overflow_height = overflow_wrapper_bottom - rope_counter_top;
                overflow_wrapper.style.height = `${overflow_height-8}px`;
            }

            const rope_wrapper = $(`rope_wrapper_${player_id}_${rope_num}`);
            const rope_ele = dojo.place(rope_block, `rope_wrapper_${player_id}_${rope_num}`);
            if (rope_overlaps.hasOwnProperty(current_pitch_id)) { overflow_wrapper.classList.add(`overflow_overlap_${overlap}_${rotation}`); }

            if (!ledge) {

                if (overlap) { rope_wrapper.classList.add(`over_${overlap}_${rotation}`, `over_${overlap}`); }

                const overflow_rect = overflow_wrapper.getBoundingClientRect();
                const overflow_top = overflow_rect.top;
                const overflow_left = overflow_rect.left;

                rope_origin.append(rope_wrapper);
                const rope_origin_rect = rope_wrapper.getBoundingClientRect();
                const rope_origin_top = rope_origin_rect.top;
                const rope_origin_left = rope_origin_rect.left;

                rope_destination.append(rope_wrapper);
                const rope_destination_rect = rope_wrapper.getBoundingClientRect();
                let rope_destination_top = rope_destination_rect.top;
                if (this.game.gamedatas.board === 'forest') {
                    rope_destination_top += 2;
                }
                const rope_destination_left = rope_destination_rect.left;
                overflow_wrapper.append(rope_wrapper);

                const rope_origin_top_diff = (rope_origin_top - overflow_top);
                const rope_origin_left_diff = (rope_origin_left - overflow_left);
                const rope_destination_top_diff = (rope_destination_top - overflow_top);
                const rope_destination_left_diff = (rope_destination_left - overflow_left);

                if (rope_num == 1 || bailed_pitch === '0') {
                    // derive dynamic offsets relative to the origin element's size
                    const originRect = rope_origin.getBoundingClientRect();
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

                const differential = this.getRopeDifferentials(destination_pitch_id, rotation, overlap, rope_wrapper.getBoundingClientRect().width);

                // ensure the differential logic returns unscaled pixels; otherwise, scale it as well
                rope_wrapper.style.setProperty('--dt', `${rope_destination_top_diff + differential[0]}px`);
                rope_wrapper.style.setProperty('--dl', `${rope_destination_left_diff + differential[1]}px`);
            }
            rope_wrapper.classList.add(`climber_${current_climber_order}`);

            // Meeple
            const temp_meeple = dojo.place(`<div id="meeple_${player_id}" class="meeple"></div>`, destination_pitch_ele);
            const new_width = temp_meeple.getBoundingClientRect().width;
            const new_height = temp_meeple.getBoundingClientRect().height;
            temp_meeple.remove();
            meeple.style.setProperty('--dw', `${new_width}px`);
            meeple.style.setProperty('--dh', `${new_height}px`);

            const meeple_origin_doc = meeple.getBoundingClientRect();
            const meeple_origin_doc_top = meeple_origin_doc.top;
            const meeple_origin_doc_left = meeple_origin_doc.left;
            const meeple_origin_doc_width = meeple_origin_doc.width;
            const meeple_origin_doc_height = meeple_origin_doc.height;

            if (meeple_anim === 'meeple_panel_to_pitch' && mobile_version) {
                const meeple_placeholder = meeple.cloneNode();
                meeple_placeholder.id = 'meeple_placeholder';
                meeple.after(meeple_placeholder);
                meeple_placeholder.style.visibility = 'hidden';
            }
            destination_pitch_ele.append(meeple);

            if (meeple_overlap) { meeple.classList.add(`over_meeple_${meeple_overlap}`); }
            const meeple_destination_style = window.getComputedStyle(meeple);
            const meeple_destination_top = Number(meeple_destination_style.getPropertyValue('top').slice(0, -2));
            const meeple_destination_left = Number(meeple_destination_style.getPropertyValue('left').slice(0, -2));
            const meeple_destination_doc = meeple.getBoundingClientRect();
            const meeple_destination_doc_top = meeple_destination_doc.top;
            const meeple_destination_doc_left = meeple_destination_doc.left;

            const meeple_top_diff = meeple_origin_doc_top - meeple_destination_doc_top;
            const meeple_left_diff = meeple_origin_doc_left - meeple_destination_doc_left;

            meeple.style.top = `${meeple_destination_top + meeple_top_diff}px`;
            meeple.style.left = `${meeple_destination_left + meeple_left_diff}px`;
            meeple.style.width = `${meeple_origin_doc_width}px`;
            meeple.style.height = `${meeple_origin_doc_height}px`;
            meeple.style.setProperty('--dt', `${meeple_destination_top}px`);
            meeple.style.setProperty('--dl', `${meeple_destination_left}px`);

            if (ledge) {

                const ledge_rope_anim = destination_pitch_id <= divider ? 'lower_ledge_destination' : 'upper_ledge_destination';

                let args = [meeple, destination_pitch_ele];
                // meeple.remove(); // TESTING
                await this.game.utils.animationPromise(meeple, 'meeple_pitch_to_pitch', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
                meeple.style.zIndex = '';
                meeple.style.top = '';
                meeple.style.left = '';
                if (overlap) {
                    overflow_wrapper.classList.add(`over_${overlap}_${ledge_loc}`);
                    overflow_wrapper.firstElementChild.classList.add(`over_${overlap}`);
                }

                // FOR TESTING
                // const overflow_clone = overflow_wrapper.cloneNode(true);
                // rope_destination.append(overflow_clone);
                // overflow_clone.firstElementChild.classList.add('upper_ledge_refresh');

                // temporarily elevate z-index during animation to prevent clipping
                rope_wrapper.style.zIndex = '1050';
                await this.game.utils.animationPromise(rope_wrapper, ledge_rope_anim, 'anim', null, false, false);
                rope_wrapper.style.zIndex = '';
            }
            else {

                const rope_and_meeple_anim = [];

                let args = [rope_wrapper, rope_destination];
                rope_and_meeple_anim.push(this.game.utils.animationPromise.bind(null, rope_wrapper, rope_anim, 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
                // overflow_wrapper.remove(); // TESTING

                args = [meeple, destination_pitch_ele];
                rope_and_meeple_anim.push(this.game.utils.animationPromise.bind(null, meeple, meeple_anim, 'anim', this.game.utils.moveToNewParent(), false, true, ...args));
                // meeple.remove(); // TESTING

                await Promise.all(rope_and_meeple_anim.map(func => { return func(); }));
                if (meeple_anim === 'meeple_panel_to_pitch' && mobile_version) {
                    $('board').style.zIndex = '';
                    $('starting_player').style.zIndex = '';
                    $('meeple_placeholder').remove();
                }
                rope_wrapper.parentElement.zIndex = '';
                meeple.style.zIndex = '';
                meeple.style.top = '';
                meeple.style.left = '';
                meeple.style.width = '';
                meeple.style.height = '';
                rope_wrapper.style.top = '';
                rope_wrapper.style.left = '';

                overflow_wrapper.remove();

                if (rope_num == 1) {
                    meeple.addEventListener('mouseover', this.on_hover);
                    meeple.addEventListener('mouseout', this.on_hover_end);
                }

                // FOR TESTING
                // const rope_clone = rope_wrapper.cloneNode(true);
                // rope_destination.append(rope_clone);
                // rope_clone.classList.remove('rope_pitch_to_pitch');
                // rope_clone.style.top = '';
                // rope_clone.style.left = '';
                // const overflow_clone = overflow_wrapper.cloneNode(true);
                // rope_destination.append(overflow_clone);

                // const meeple_clone = meeple.cloneNode(true);
                // meeple_clone.classList.remove('meeple_panel_to_pitch');
                // destination_pitch_ele.append(meeple_clone);
            }

        } else { // shouldn't animate

            const rotation = rope_info['rotation'];
            let rope_wrapper = null;
            if (ledge) {

                const overflow_wrapper = dojo.place(
                    `<div id="overflow_wrapper_${destination_pitch_id}_${player_id}" class="overflow_${rotation} rope_overflow ${overflow_ledge}">
                        <div id="rope_wrapper_${player_id}_${rope_num}" class="rope_wrapper r${rotation} ${direction}"></div>
                    </div>`, rope_destination);
                if (rope_num === 1) {
                    overflow_wrapper.classList.remove(`overflow_${rotation}`);
                    overflow_wrapper.classList.add('overflow_counter');
                }
                rope_wrapper = $(`rope_wrapper_${player_id}_${rope_num}`);

                if (overlap) {
                    overflow_wrapper.classList.add(`over_${overlap}_${ledge_loc}`);
                    overflow_wrapper.firstElementChild.classList.add(`over_${overlap}`);
                }
            }
            else {

                rope_wrapper = dojo.place(`<div id="rope_wrapper_${player_id}_${rope_num}" class="rope_wrapper r${rotation}"></div>`, $(`pitch_${destination_pitch_id}_rope`));

                if (overlap) { rope_wrapper.classList.add(`over_${overlap}_${rotation}`, `over_${overlap}`); }
            }
            rope_wrapper.classList.add(`climber_${current_climber_order}`);

            const rope_ele = dojo.place(rope_block, rope_wrapper);
            destination_pitch_ele.append(meeple);
            if (rope_num == 1) {
                        meeple.addEventListener('mouseover', this.on_hover);
                        meeple.addEventListener('mouseout', this.on_hover_end);
                    }
        }
    }

    // a bail: the climber goes back to a Pitch, or off the board ('0')
    async moveClimber(player_id, bailed_pitch) {
        const meeple = $(`meeple_${player_id}`);
        const origin = meeple.parentElement;
        let destination, meeple_anim;
        if (bailed_pitch === '0') { // bail out of entire board
            destination = player_id == this.bga.players.getCurrentPlayerId() ? $('ref_row') : $(`${player_id}_water_and_psych`);
        } else { // bail out to previous pitch
            destination = $(`pitch_${bailed_pitch}`);
        }

        if (this.game.utils.shouldAnimate()) {
            const meeple_overlap = dojo.query(`#${destination.id} .meeple`).length;
            if (bailed_pitch === '0') { // bail out of entire board
                meeple_anim = 'meeple_panel_to_pitch';
            } else { // bail out to previous pitch
                meeple_anim = 'meeple_pitch_to_pitch';
            }
            const temp_meeple = dojo.place(`<div id="meeple_${player_id}" class="meeple"></div>`, destination);
            const new_width = temp_meeple.getBoundingClientRect().width;
            const new_height = temp_meeple.getBoundingClientRect().height;
            temp_meeple.remove();
            meeple.style.setProperty('--dw', `${new_width}px`);
            meeple.style.setProperty('--dh', `${new_height}px`);
            const meeple_origin_doc = meeple.getBoundingClientRect();
            const meeple_origin_doc_top = meeple_origin_doc.top;
            const meeple_origin_doc_left = meeple_origin_doc.left;
            destination.append(meeple);
            if (meeple_overlap) { meeple.classList.add(`over_meeple_${meeple_overlap}`); }
            const meeple_destination_style = window.getComputedStyle(meeple);
            const meeple_destination_top = Number(meeple_destination_style.getPropertyValue('top').slice(0, -2));
            const meeple_destination_left = Number(meeple_destination_style.getPropertyValue('left').slice(0, -2));
            const meeple_destination_doc = meeple.getBoundingClientRect();
            const meeple_destination_doc_top = meeple_destination_doc.top;
            const meeple_destination_doc_left = meeple_destination_doc.left;

            const meeple_top_diff = meeple_origin_doc_top - meeple_destination_doc_top;
            const meeple_left_diff = meeple_origin_doc_left - meeple_destination_doc_left;

            meeple.style.top = `${meeple_destination_top + meeple_top_diff}px`;
            meeple.style.left = `${meeple_destination_left + meeple_left_diff}px`;
            meeple.style.setProperty('--dt', `${meeple_destination_top}px`);
            meeple.style.setProperty('--dl', `${meeple_destination_left}px`);

            const args = [meeple, destination];
            await this.game.utils.animationPromise(meeple, meeple_anim, 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
            meeple.style.top = '';
            meeple.style.left = '';
        }
        else { // shouldn't animate
            destination.append(meeple);
        }
    }

    getRopeDifferentials(destination_pitch_id, rotation, overlap, current_width) { // returns [top, left] differentials

        const reference_width = 30.057; // desktop size
        const scale = current_width / reference_width;

        const scaleDiff = ([t, l]) => [t * scale, l * scale];

        if (this.game.gamedatas.board === 'desert') {

            if (   ['1', '2', '3', '4', '5', '6', '7', '8'].includes(destination_pitch_id)
                && rotation === '210') {

                    return scaleDiff([2, 0.4]);
            }

            switch (rotation) {

                case ('150'): {
                    if (destination_pitch_id === '15') { return scaleDiff([0, 0.2]); }
                    else if (destination_pitch_id === '19') { return scaleDiff([0, 0.25]); }
                    else if (destination_pitch_id === '21') { return scaleDiff([0, 0.1]); }
                    else if (destination_pitch_id === '29') { return scaleDiff([-0.5, 0]); }
                    else { return scaleDiff([0, -0.25]); }
                }
                case ('210'): {
                    if (overlap) { return [0, 0]; }
                    else if (destination_pitch_id === '15') { return scaleDiff([0, -0.2]); }
                    else if (destination_pitch_id === '29') { return scaleDiff([0, -0.25]); }
                    else if (destination_pitch_id === '32') { return scaleDiff([0, -0.25]); }
                    else { return scaleDiff([0, 0.15]); }
                }
                case ('270'): {
                    if (destination_pitch_id === '8') { return [0, 0]; }
                    else { return scaleDiff([0, 0.25]); }
                }
            }
        }
        else if (this.game.gamedatas.board === 'forest') {


        }

        return [0, 0];
    }

    // hovering over a climber: the player's ropes stand out
    highlightRoute(event) {

        const meeple = event.target;
        const player_id = meeple.id.split('_').pop();
        const player_id_length = player_id.length;
        const color = this.game.gamedatas.player_names_and_colors[player_id]['color'];
        dojo.query('.rope').forEach(ele => {

            if (ele.id.slice(0, player_id_length) === player_id) {
                ele.style.boxShadow = `0 0 5px 2px ${color}`;
                ele.style.zIndex = '50';
            }
            else { ele.style.opacity = 0.25; }
        });
    }

    unHighlightRoute(event) {

        const meeple = event.target;
        const player_id = meeple.id.split('_').pop();
        const player_id_length = player_id.length;
        dojo.query('.rope').forEach(ele => {

            if (ele.id.slice(0, player_id_length) === player_id) {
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

    // the tokens of a pitch id, for pitchTooltip
    getSkillTokens(pitch_num) {
        let skill_tokens = [];
        if (Object.keys(this.game.gamedatas.pitch_asset_tokens).includes(pitch_num)) {
            let i = 1;
            for (const type of this.game.gamedatas.pitch_asset_tokens[pitch_num]) {
                const token = document.createElement('div');
                token.innerHTML = `<div id="${pitch_num}_token_wrapper" class="pitch_token_wrapper"><div class="${type}_token symbol_token"></div></div>`;
                if ([2,3].includes(i)) { token.firstElementChild.classList.add(`pitch_token_wrapper_${i}`); }
                skill_tokens.push(token.firstElementChild);
                i++;
            }
        }
        return skill_tokens;
    }

    // the climbers of a hex in the order they climbed it, for pitchTooltip
    getRopeOrder(pitch_num) {
        const rope_hub = $(`pitch_${pitch_num}_rope`);
        let rope_order = '';
        let rope_ids = [];
        if (rope_hub.children.length > 0) {
            for (let child of rope_hub.children) {
                const player_id_match = /rope_wrapper_(\d+)_(\d)/;
                const rope_wrapper = child.classList.contains('rope_wrapper') ? child : child.firstElementChild;
                const player_id = rope_wrapper.id.match(player_id_match)[1];
                if (rope_wrapper.classList.contains('climber_1')) { rope_ids[0] = player_id; }
                else if (rope_wrapper.classList.contains('climber_2')) { rope_ids[1] = player_id; }
                else if (rope_wrapper.classList.contains('climber_3')) { rope_ids[2] = player_id; }
                else if (rope_wrapper.classList.contains('climber_4')) { rope_ids[3] = player_id; }
                else if (rope_wrapper.classList.contains('climber_5')) { rope_ids[4] = player_id; }
            }
            for (let player_id of rope_ids) {
                const player = this.game.gamedatas.players[player_id];
                const name_span = this.bga.gameui.format_block('jstpl_colored_name', {
                    player_id : player_id,
                    color : `#${player.color}`,
                    player_name : player.name,
                });
                if (!rope_order) { rope_order += 'Rope order:'; }
                rope_order += `<br>${name_span}`;
            }
        }
        return rope_order;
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
            }), wrapper, location, type_arg]);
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

                const pitch_ele = dojo.place(pitch[0], wrapper, 1);
                const location = pitch[2];
                const type_arg = pitch[3];

                this.game.utils.pitchTooltip(`pitch_${location}_click`, type_arg, false, 'Rope order:');
            });
        }
        else { // shouldn't animate

            new_pitches.map(pitch => {

                const wrapper = pitch[1];
                dojo.query(`#${wrapper.id} *`).forEach(ele => { ele.remove(); });

                const pitch_ele = dojo.place(pitch[0], wrapper, 1);
                const location = pitch[2];
                const type_arg = pitch[3];

                this.game.utils.pitchTooltip(`pitch_${location}_click`, type_arg, false, 'Rope order:');
            });
        }
    }
}
