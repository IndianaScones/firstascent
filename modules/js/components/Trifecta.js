// The Trifecta (P5.6 gate 2; MIGRATION_PLAN.md §3.2, Phase P5), Pitch 36, whose climber chooses its exposure and type: the
// option box and its popup, the chosen options and their Undo, and the drawer on the tile that lists who climbed it as
// what. One instance, made in Game's constructor, kept as this.trifecta.
//  - selections: player id -> "sunny slab", from the box's Confirm until the climb, the box's Undo or another Pitch. Only
//    the page that clicked has it; the drawer takes a climber's options from the climb's notification.
//  - components/Requirements.js opens and clears it, and draws the Confirm button that it changes.
//  - The box is made once per page: an undo's second setup finds it (setupBox). The tile and its drawer are new each time.
//  - The popup's outside-click registration is 'trifecta' (core/OutsideClick.js).
// $, dojo and _ are globals, as in Utils.js.
export class Trifecta {
    constructor(game) {
        this.game = game;
        this.selections = {};
    }

    // setup's part in the title bar: the box to choose in, and the box of the chosen options
    setupBox(parent) {
        if ($('trifecta_box')) { return; }
        const make = (tag, id, html, classes, onclick) => {
            const ele = document.createElement(tag);
            ele.id = id;
            ele.innerHTML = html;
            if (onclick) { ele.onclick = onclick; }
            if (classes) { ele.classList.add(...classes); }
            return ele;
        };
        const option = (id, html, kind) => make('div', `${id}_button`, html, ['trifecta_button', 'always_cursor', kind], (evt) => { this.choose(evt); });

        const trifecta_box = make('div', 'trifecta_box', '');
        parent.append(trifecta_box);
        const trifecta_title = make('div', 'trifecta_title', _('The Trifecta'));
        trifecta_box.append(
            trifecta_title,
            make('span', 'exposure_title', _('Exposure:')),
            option('sunny', _('Sunny'), 'tri_exposure'),
            option('shaded', _('Shaded'), 'tri_exposure'),
            make('span', 'type_title', _('Type:')),
            option('arete', _('Arete'), 'tri_type'),
            option('corner', _('Corner'), 'tri_type'),
            option('slab', _('Slab'), 'tri_type'),
            option('flake', _('Flake'), 'tri_type'),
            option('roof', _('Roof'), 'tri_type'),
            option('crack', _('Crack'), 'tri_type'),
            make('div', 'trifecta_confirm_button', _('Confirm'), ['trifecta_button', 'always_cursor'], () => { this.confirm(); }),
            make('div', 'trifecta_hide_button', 'X', ['trifecta_button', 'always_cursor'], () => { this.hide(); }),
        );

        const trifecta_selected_box = make('div', 'trifecta_selected_box', '');
        const trifecta_title_clone = trifecta_title.cloneNode(true);
        trifecta_title_clone.id = 'trifecta_title_clone';
        trifecta_selected_box.append(trifecta_title_clone);
        parent.append(trifecta_selected_box);
        trifecta_selected_box.append(make('div', 'trifecta_undo_button', _('Undo'), ['trifecta_button', 'always_cursor'], () => { this.undo(); }));
    }

    // setup's part on the tile: the drawer's button, shown once someone has climbed it, and a row for each climber
    setupDrawer(gamedatas) {
        const trifecta_ele = $('board').querySelector('.p36');
        const trifecta_button_html = `
            <div id="trifecta_drawer_toggle" class="corner_toggle">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path d="M 100 0 L 100 100 L 0 100 Z" fill="rgba(0,0,0,0.7)" />
                    <path d="M 65 60 L 85 60 L 75 85 Z" fill="white" />
                </svg>
            </div>
            <div id="trifecta_types_drawer">
                <span id="trifecta_drawer_title">Trifecta types:</span>
            </div>
        `;
        trifecta_ele.insertAdjacentHTML('beforeend', trifecta_button_html);
        trifecta_ele.onclick = () => { this.toggleDrawer(); };
        const trifecta_hex = trifecta_ele.id.slice('pitch_'.length);
        if (Object.keys(gamedatas.players).some(player_id => this.game.model.getRopes(player_id).some(rope => rope.to === trifecta_hex))) {
            $('trifecta_drawer_toggle').style.display = 'block';
        }
        for (const [player_id, info] of Object.entries(gamedatas.trifecta_routes)) {
            this.addDrawerRow(player_id, `${info['exposure']} ${info['type']}`);
        }
    }

    // a climb of The Trifecta: the drawer's button, and the climber's row, with the options from the climb's payload
    climbed(player_id, { exposure, type }) {
        $('trifecta_drawer_toggle').style.display = 'block';
        this.addDrawerRow(player_id, `${exposure} ${type}`);
    }

    addDrawerRow(player_id, types) {
        const player = this.game.gamedatas.players[player_id];
        const name_span = this.game.bga.gameui.format_block('jstpl_colored_name', {
            player_id : player_id,
            color : `#${player.color}`,
            player_name : player.name,
        });
        const new_types_span = document.createElement('span');
        new_types_span.classList.add('trifecta_types_span');
        new_types_span.innerHTML = `: ${types}`.replace(/\b\w/g, char => char.toUpperCase());
        const player_span = document.createElement('div');
        player_span.classList.add('trifecta_drawer_row');
        player_span.insertAdjacentHTML('afterbegin', name_span);
        player_span.append(new_types_span);
        $('trifecta_types_drawer').append(player_span);
    }

    toggleDrawer() {
        const drawer = $('trifecta_types_drawer');
        const triangle = document.querySelector('#trifecta_drawer_toggle path:last-child');
        if (drawer.style.display === 'grid') {
            drawer.style.display = '';
            triangle.setAttribute('d', 'M 65 60 L 85 60 L 75 85 Z');
        }
        else {
            drawer.style.display = 'grid';
            triangle.setAttribute('d', 'M 65 85 L 85 85 L 75 60 Z');
        }
    }

    // ---- the popup ----

    open() {
        const trifecta_box = $('trifecta_box');
        trifecta_box.style.display = 'block';
        // the popup closes on its X and on a click outside it
        this.game.outsideClick.open('trifecta', trifecta_box, () => { this.hide(); });
    }

    // closed without a choice: "Show options" brings it back
    hide() {
        $('trifecta_box').style.display = 'none';
        this.game.statusBar.button(_('Show options'), () => { $('trifecta_show_button').remove(); this.open(); }, {
            id: 'trifecta_show_button',
            tooltip: _('Show Trifecta options'),
        });
        this.game.outsideClick.close('trifecta');
    }

    choose(evt) {
        const button = evt.currentTarget;
        const trifecta_box = $('trifecta_box');
        const kind = button.classList.contains('tri_exposure') ? '.tri_exposure' : '.tri_type';
        trifecta_box.querySelectorAll(kind).forEach(ele => { ele.classList.remove('trifecta_selected'); });
        button.classList.add('trifecta_selected');

        // enable confirm if both exposure and type are selected
        if (trifecta_box.querySelectorAll('.trifecta_selected').length === 2) {
            $('trifecta_confirm_button').style.backgroundColor = '#4871b6';
        }
    }

    confirm() {
        const trifecta_box = $('trifecta_box');
        if (trifecta_box.querySelectorAll('.trifecta_selected').length !== 2) { return; }
        const exposure_button = trifecta_box.querySelector('.tri_exposure.trifecta_selected');
        const exposure = exposure_button.id.slice(0, -7);
        const type_button = trifecta_box.querySelector('.tri_type.trifecta_selected');
        const type = type_button.id.slice(0, -7);
        this.selections[this.game.bga.players.getActivePlayerId()] = `${exposure} ${type}`;
        this.unmark();
        trifecta_box.style.display = '';
        const trifecta_selected_box = $('trifecta_selected_box');
        trifecta_selected_box.style.display = 'block';
        const chosen = (button, id, name) => {
            const clone = button.cloneNode(true);
            clone.id = id;
            clone.classList.add(name);
            clone.classList.remove('always_cursor', 'trifecta_selected');
            return clone;
        };
        trifecta_selected_box.append(chosen(exposure_button, 'selected_exposure', exposure), chosen(type_button, 'selected_type', type));
        this.game.outsideClick.close('trifecta');
        this.game.requirements.render();
    }

    undo() {
        this.forget();
        this.clearChosen();
        $('trifecta_confirm_button').style.backgroundColor = '';
        this.open();
        this.game.requirements.render();
    }

    // ---- what the rest of the climb asks for ----

    unmark() {
        document.querySelectorAll('.trifecta_selected').forEach(ele => { ele.classList.remove('trifecta_selected'); });
    }

    // the chosen options leave the title bar
    clearChosen() {
        const trifecta_selected_box = $('trifecta_selected_box');
        Array.from(trifecta_selected_box.children).forEach(ele => {
            if (ele.id !== 'trifecta_title_clone' && ele.id !== 'trifecta_undo_button') {
                ele.remove();
            }
        });
        trifecta_selected_box.style.display = '';
    }

    // the current player's confirmed options, or ''
    chosen() {
        return this.selections[this.game.bga.players.getActivePlayerId()] || '';
    }

    forget() {
        delete this.selections[this.game.bga.players.getActivePlayerId()];
    }

    // the Pitch is confirmed: Undo Pitch replaces the box's own Undo
    lock() {
        $('trifecta_undo_button').style.display = 'none';
    }

    // off the title bar: the box, the chosen options and "Show options"
    clear() {
        this.unmark();
        $('trifecta_box').style.display = '';
        $('trifecta_confirm_button').style.backgroundColor = '';
        $('trifecta_show_button')?.remove();
        this.game.outsideClick.close('trifecta');
        this.clearChosen();
        $('trifecta_undo_button').style.display = '';
    }

    // the any-time tokens, whatever the Pitch
    reset() {
        this.game.utils.updateTitlebar(_('You must choose a Pitch, Rest, or Trade Assets'));
        if ($('risk_it_message')) { $('risk_it_message').remove(); }
        this.clear();
    }
}
