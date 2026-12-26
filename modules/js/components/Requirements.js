import { abilityOf, coverage, fewestMissing, TYPES } from '../model/ClimbCost.js';

// What the current player pays for a climb (P5.6 gate 2; DECISIONS.md, "P5.6: …" and "P5.6 gate 2: …"; MIGRATION_PLAN.md
// §3.2): from the click on a Pitch to "Climb" or "Risk it", with the four Summit Beta tokens played for a climb (Borrowed
// Rack, Jumar, Extra Water, Guidebook). One instance, made in Game's constructor, kept as this.requirements.
//  - this.state is the only truth, a plain record (see onSelectPitch); null when no Pitch is selected. Each click changes one
//    entry of it, then render() draws everything from it. Nothing is worked out from the page's classes, no code clicks an
//    element, and what the player holds is read from gamedatas at each render.
//  - The rules are in model/ClimbCost.js; what a Pitch costs comes with climbOrRest's args (setCosts).
//  - The next states read some of the page's classes after a Risk It, so render() sets them: .selected_pitch,
//    .selected_token(_wrap), #sb_skills_wrapper, .selected_resource(_wrap), .gear_token_border and .selected_gear_border.
//    Then the leave only calls release(); clear() takes everything off the page, also with no state (after a page load).
//  - The options of The Trifecta are in components/Trifecta.js, which calls render() when they change.
// $, dojo and _ are globals, as in Utils.js.
const COLUMNS = { gear: -800, face: -600, crack: -500, slab: -700, any_skill: -400, water: -400, psych: -300 };
const BORDERS = { gear: 'gear_border', water: 'water_psych_border', psych: 'water_psych_border' }; // the Skills': skill_border
const SUMMIT_BETAS = ['2', '3', '5', '8'];
const TRIFECTA = '36';
const PHIL = '8';
const BIONIC_WOMAN = '11';

export class Requirements {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
        this.state = null;
        this.costs = {};
        this.bound = []; // the Cards and Permanent Asset tokens with this class's click handler
        this.blocked = []; // [element, class taken off] while no Summit Beta token can be clicked
    }

    // hex -> cost, for each Pitch the player can climb
    setCosts(costs) {
        this.costs = costs;
    }

    // ---- the clicks ----

    onSelectPitch(evt) {
        dojo.stopEvent(evt);

        const border = evt.currentTarget.parentElement.querySelector('.pitch_border');
        const pitch = border.nextElementSibling;
        const hex = pitch.id.slice('pitch_'.length);
        const previous = this.state;
        this.clear();
        if (previous?.pitch_id === TRIFECTA) { this.setChooseTitle(); }
        if (previous?.hex === hex) { return; }

        this.state = {
            hex: hex,
            pitch_id: pitch.classList[pitch.classList.length - 1].slice(1),
            confirmed: false,
            ignored: [], // icons: for the players who climbed the Pitch before
            buffed: [], // icons: as Buff Boulderer
            ability: null, // the icon that the character's ability changed, or 'choosing'
            risked: null, // the icon that Phil risks
            summit_betas: [], // the tokens on, by type arg
            guidebook: null, // Guidebook's Skill
            laid: [], // { kind: 'card' or 'token', type, id: the element's }, in the order they were clicked
            // what render() keeps of its own
            title: null,
            trifecta: false, // the options were opened
            buttons: {}, // the buttons made here, by id
            parked: {}, // Confirm and Rest, which are out of the bar while the Assets are chosen
            hand_open: false,
        };
        this.game.utils.sanitizeHand();
        this.game.trifecta.forget();
        border.classList.remove('available_pitch');
        border.classList.add('selected_pitch');
        this.game.utils.enableSummitBetaTokens('climb_pitch');
        this.render();
    }

    onConfirmPitch(evt) {
        dojo.stopEvent(evt);

        for (const ele of this.game.pitch_handlers) { ele.onclick = null; }
        document.querySelectorAll('.pitch_click').forEach(ele => { ele.classList.remove('cursor'); });
        if (this.state.pitch_id === TRIFECTA) { this.game.trifecta.lock(); }
        this.state.confirmed = true;
        this.render();
    }

    onUndoPitch() {
        this.clear();
        this.game.restoreActionBar();
    }

    onIcon(icon, step) {
        const state = this.state;
        if (step === 'ability') { state.ability = icon; }
        else if (step === 'phil') { state.risked = icon; }
        else {
            (step === 'ignore' ? state.ignored : state.buffed).push(icon);
            // the ability or the risk was on this icon: free again
            if (state.ability === icon) { state.ability = null; }
            if (state.risked === icon) { state.risked = null; }
        }
        this.render();
    }

    onAbility() {
        if (!this.state) { return; }
        this.state.ability = this.state.ability === null ? 'choosing' : null;
        this.render();
    }

    onAsset(evt, kind, type) {
        dojo.stopEvent(evt);

        const id = evt.currentTarget.id;
        const at = this.state.laid.findIndex(asset => asset.id === id);
        if (at === -1) { this.state.laid.push({ kind, type, id }); }
        else { this.state.laid.splice(at, 1); }
        this.render();
    }

    // Borrowed Rack, Jumar, Extra Water, Guidebook (Utils.initSummitBetaToken)
    onSummitBeta(evt, type_arg) {
        dojo.stopEvent(evt);

        if (!this.state) { return; }
        const on = this.state.summit_betas;
        if (on.includes(type_arg)) {
            on.splice(on.indexOf(type_arg), 1);
            if (type_arg === '8') { this.state.guidebook = null; }
        }
        else { on.push(type_arg); }
        this.checkRisk();
        this.render();
    }

    onGuidebookSkill(evt, type) {
        dojo.stopEvent(evt);

        if (!this.state) { return; }
        this.state.guidebook = this.state.guidebook === type ? null : type;
        this.checkRisk();
        this.render();
    }

    // Phil chooses again when a token covers what he risked, or when he can no longer cover something else (now his risk)
    checkRisk() {
        if (this.state.risked === null) { return; }
        const icons = this.icons();
        const cover = this.cover(icons, this.held());
        if (cover.red.size > 1 || !cover.red.has(icons.findIndex(icon => icon.index === this.state.risked))) { this.state.risked = null; }
    }

    // ---- what the state means ----

    offers(type_arg) {
        const cost = this.costs[this.state.hex];
        switch (type_arg) {
            case '2': return cost.requirements.gear > 0 || (this.game.character_id === '2' && this.pitchGear() > 0);
            case '3': return cost.ignore > 0;
            case '5': return cost.requirements.water > 0;
            case '8': return true;
        }
        return false;
    }

    // the Pitch's own Gear, with the Asset tokens on it
    pitchGear() {
        return this.game.gamedatas.pitches[this.state.pitch_id].requirements.gear;
    }

    belowTheLedge() {
        return Number(this.state.hex) <= (this.game.board === 'desert' ? 21 : 27);
    }

    ability() {
        return abilityOf(this.game.character_id, this.belowTheLedge());
    }

    held() {
        const { water, psych, skills, permanent_skills } = this.game.gamedatas.resource_tracker;
        // the Cards from the server's count: gamedatas.hand_assets keeps Cards that have left the hand (TODO.md, N15)
        const cards = { gear: skills.gear, face: skills.face, crack: skills.crack, slab: skills.slab };
        return { cards, tokens: permanent_skills, water: Number(water), psych: Number(psych) };
    }

    // the icons left: { index: its place in the Pitch's cost, type, substitute }
    icons() {
        const { hex, ignored, buffed, ability } = this.state;
        const { requirements } = this.costs[hex];
        const types = TYPES.flatMap(type => Array.from({ length: requirements[type] }, () => type));
        const to = this.ability()?.to;
        return types.map((type, index) => index === ability ? { index, type: to, substitute: true } : { index, type, substitute: false })
            .filter(icon => icon.type && !ignored.includes(icon.index) && !buffed.includes(icon.index));
    }

    cover(icons, held) {
        const { summit_betas, guidebook, laid, risked } = this.state;
        return coverage({
            icons, character: this.game.character_id, pitch_gear: this.pitchGear(), summit_betas, guidebook, held, laid,
            risked: icons.findIndex(icon => icon.index === risked),
        });
    }

    // everything render() draws
    view() {
        const state = this.state;
        const cost = this.costs[state.hex];
        const is_phil = this.game.character_id === PHIL;
        const icons = this.icons();
        const held = this.held();
        const cover = this.cover(icons, held);
        const missing = fewestMissing({
            cost, pitch_gear: this.pitchGear(), character: this.game.character_id, below_the_ledge: this.belowTheLedge(), held,
            summit_betas: state.summit_betas.filter(type_arg => type_arg !== '8' || state.guidebook),
        });

        const all = icons.map((_icon, i) => i);
        const open = all.filter(i => !cover.by_token.has(i));
        const red = open.filter(i => cover.red.has(i));
        const ability = this.ability();
        const changeable = ability ? open.filter(i => ability.from.includes(icons[i].type) && !cover.paid.has(i)) : [];
        let step = 'assets';
        let choices = [];
        if (!state.confirmed) { step = 'selected'; }
        else if (state.ignored.length < cost.ignore && open.length > 0) { step = 'ignore'; choices = open; }
        else if (state.buffed.length < cost.buff && open.length > 0) { step = 'buff'; choices = red.length > 0 ? red : open; }
        else if (is_phil && state.risked === null && red.length === 0 && open.length > 0) { step = 'phil'; choices = open; }
        else if (state.ability === 'choosing' && changeable.length > 0) { step = 'ability'; choices = changeable; }

        // paid: by a token, by a laid Asset, or from the supply
        const uncovered = open.filter(i => !cover.paid.has(i) && (cover.red.has(i) || !['water', 'psych'].includes(icons[i].type))).length;
        const unneeded = cover.unneeded.length > 0 || cover.guidebook_unneeded;
        const risk = is_phil || missing > 0;
        const ready = step === 'assets' && !unneeded
            && (risk ? uncovered === 1 || (is_phil && open.length === 0) : uncovered === 0);
        return { cost, icons, cover, missing, step, choices, changeable, is_phil, unneeded, risk, ready };
    }

    // ---- the page ----

    render() {
        if (!this.state) { return; }
        const view = this.view();
        this.keepHandLaidOut(() => {
            this.renderSummitBetas(view);
            this.renderAssets(view);
        }, view.step !== 'ability');
        this.renderIcons(view);
        this.renderButtons(view);
        this.renderMessages(view);
        this.renderTitle(view);
    }

    renderIcons({ icons, cover, step, choices }) {
        const old = new Map([...$('generalactions').querySelectorAll(':scope > .requirement_wrap')].map(ele => [ele.dataset.icon, ele]));
        const wraps = icons.map(({ index, type }, i) => {
            const key = `${index} ${type}`;
            const wrap = old.get(key) ?? this.makeIcon(key, type);
            old.delete(key);
            const is_red = cover.red.has(i);
            if (is_red !== !!wrap.querySelector('.requirement_border')) {
                if (is_red) { wrap.insertAdjacentHTML('afterbegin', `<div class="${BORDERS[type] ?? 'skill_border'} requirement_border"></div>`); }
                else { wrap.querySelector('.requirement_border').remove(); }
            }
            wrap.classList.toggle('fulfilled', cover.by_token.has(i) || cover.paid.has(i));

            const choice = choices.includes(i);
            const is_gear = type === 'gear';
            wrap.classList.toggle('selectable', choice && !is_gear);
            wrap.classList.toggle('cursor', choice);
            wrap.style.borderRadius = choice && !is_gear && !['water', 'psych'].includes(type) ? '50%' : '';
            wrap.querySelector('.gear_token_border')?.remove();
            if (choice && is_gear) { wrap.insertAdjacentHTML('beforeend', '<div class="gear_token_border"></div>'); }
            wrap.onclick = choice ? (evt) => { dojo.stopEvent(evt); this.onIcon(index, step); } : null;
            return wrap;
        });
        old.forEach(ele => { ele.remove(); });
        this.icon_wraps = wraps;
    }

    makeIcon(key, type) {
        const wrap = document.createElement('div');
        wrap.classList.add('requirement_wrap', `${type}_wrap`);
        wrap.dataset.icon = key;
        const kind = ['water', 'psych'].includes(type) ? 'water_psych' : 'skills_and_techniques';
        wrap.innerHTML = `<div class="${kind}" style="background-position: ${COLUMNS[type]}% -0%"></div>`;
        return wrap;
    }

    // Before the Assets: Confirm, Rest, Trade, the icons, Undo Pitch. With them: Climb or Risk it, Trade, the icons, Undo
    // Pitch, the ability. The messages stay last.
    renderButtons({ step, missing, risk, ready, changeable }) {
        const { state } = this;
        const statusBar = this.game.statusBar;
        const choosing_pitch = ['selected', 'ignore', 'phil'].includes(step);
        const bar = [];

        const [confirm, rest] = ['confirm_button', 'rest_button'].map(id => state.parked[id] ??= $(id));
        if (choosing_pitch) { bar.push(confirm, rest); }
        else { confirm.remove(); rest.remove(); }
        const go = choosing_pitch ? null : risk ? 'risk_it_button' : 'confirm_requirements_button';
        for (const id of ['risk_it_button', 'confirm_requirements_button']) { if (id !== go) { this.removeButton(id); } }
        if (go) {
            const button = this.makeButton(go, () => statusBar.button(risk ? _('Risk it') : _('Climb'), (evt) => this.onSend(evt), { id: go, color: 'primary' }));
            button.classList.toggle('disabled', !ready);
            bar.push(button);
        }
        const trade = $('trade_button');
        bar.push(trade, ...this.icon_wraps);
        if (step !== 'selected') {
            bar.push(this.makeButton('my_undo_button', () => statusBar.button(_('Undo Pitch'), () => this.onUndoPitch(), { id: 'my_undo_button', color: 'alert' })));
        }
        const ability = this.ability() ? this.abilityButton() : null;
        if (ability && !choosing_pitch) {
            const button = this.makeButton(ability.id, () => {
                const made = statusBar.button(ability.html, () => this.onAbility(), { id: ability.id, color: 'primary' });
                this.bga.gameui.addTooltipHtml(ability.id, ability.tooltip, 500);
                return made;
            });
            const pressed = state.ability !== null;
            button.querySelector('.button_text_wrap').innerHTML = pressed ? ability.undo : ability.label;
            if (pressed) { button.classList.replace('bgabutton_blue', 'bgabutton_red'); }
            else if (this.game.character_id !== BIONIC_WOMAN) { button.classList.replace('bgabutton_red', 'bgabutton_blue'); } // hers stays red
            button.classList.toggle('disabled', !pressed && changeable.length === 0);
            bar.push(button);
        }
        else if (ability) { this.removeButton(ability.id); }

        if (step === 'selected') {
            const chosen = state.pitch_id !== TRIFECTA || this.game.trifecta.chosen();
            confirm.classList.toggle('disabled', missing > 1 || !chosen);
        }
        else { confirm.classList.add('disabled'); }
        rest.classList.toggle('disabled', step !== 'selected');
        trade.classList.toggle('disabled', !['selected', 'assets'].includes(step) || !this.game.utils.tradeEnabled());

        // each element after the one before it; only what is out of place moves
        let last = null;
        for (const ele of bar) {
            const next = last ? last.nextElementSibling : $('generalactions').firstElementChild;
            if (ele !== next) { $('generalactions').insertBefore(ele, next); }
            last = ele;
        }
    }

    makeButton(id, make) {
        this.state.buttons[id] ??= make();
        return this.state.buttons[id];
    }

    removeButton(id) {
        this.state.buttons[id]?.remove();
        delete this.state.buttons[id];
    }

    abilityButton() {
        const substitute = { html: '<div class="button_text_wrap">' + _('Substitute<br>Requirement') + '</div>', label: _('Substitute<br>Requirement'), undo: _('Undo<br>Substitution') };
        switch (this.game.character_id) {
            case '3': return { ...substitute, id: 'dirtbag_button', tooltip: _('Substitute a Gear card for another required Asset'), title: _('You must select a requirement to replace') };
            case '5': return { ...substitute, id: 'overstoker_button', tooltip: _('Substitute a Psych for another required Asset'), title: _('You must select a requirement to substitute') };
            case '9': return {
                id: 'crag_mama_button', html: _('<div class="button_text_wrap">Ignore<br>Requirement</div>'), label: _('Ignore<br>Requirement'), undo: _('Undo<br>Ignore'),
                tooltip: _('Pay one fewer Asset'), title: _('You must select a requirement to ignore'),
            };
            case BIONIC_WOMAN: return { ...substitute, id: 'bionic_woman_button', tooltip: _('Substitute a Skill Card for another Skill type'), title: _('You must select a requirement to replace') };
        }
    }

    renderMessages({ step, missing, is_phil, unneeded }) {
        const selected = step === 'selected';
        this.message('risk_it_message', selected && (missing === 1 || (is_phil && missing === 0)), () => _('You may<br>risk it'));
        this.message('requirements_message', selected && missing > 1, () => _('Can\'t fulfill<br>requirements'));
        this.message('bad_selection_message', unneeded, () => _('Unnecessary<br>Asset/s selected'));
    }

    message(id, shown, text) {
        if (!shown) { $(id)?.remove(); }
        else if (!$(id)) { this.game.statusBar.message(id, text()); }
    }

    renderTitle({ cost, step, missing }) {
        const { state } = this;
        switch (step) {
            case 'selected':
                if (state.pitch_id !== TRIFECTA) { break; }
                if (missing <= 1 && !state.trifecta) {
                    state.trifecta = true;
                    this.setTitle(_('You must choose Pitch exposure and type'));
                    this.game.trifecta.open();
                }
                else if (missing > 1 && state.trifecta) {
                    state.trifecta = false;
                    this.game.trifecta.clear();
                    this.game.trifecta.forget();
                    this.setChooseTitle();
                }
                break;
            case 'ignore':
                this.setTitle(dojo.string.substitute(_("As previously climbed, you must select ${already_climbed} Asset/s to ignore"), {
                    already_climbed: cost.ignore - state.ignored.length
                }));
                break;
            case 'buff':
                this.setTitle(dojo.string.substitute(_("As Buff Boulderer, you must select ${ignore_num} requirement/s to ignore"), {
                    ignore_num: cost.buff - state.buffed.length
                }));
                break;
            case 'phil': this.setTitle(_('You must select an Asset to risk missing as Phil')); break;
            case 'ability': this.setTitle(this.abilityButton().title); break;
            case 'assets': this.setTitle(_('You must select Assets')); break;
        }
    }

    setTitle(title) {
        if (this.state.title === title) { return; }
        this.state.title = title;
        this.game.utils.updateTitlebar(title);
    }

    setChooseTitle() {
        if (this.state) { this.state.title = null; }
        this.game.utils.updateTitlebar(_('You must choose a Pitch, Rest, or Trade Assets'));
    }

    // the hand's Cards and the Permanent Asset tokens: which can be clicked, which are laid, which are laid for nothing
    renderAssets({ cover, step }) {
        const { state } = this;
        const ids = state.laid.map(asset => asset.id);
        const unneeded = cover.unneeded.map(l => ids[l]);
        const open = step === 'assets';
        const bind = (ele, kind, type) => {
            if (!open) { ele.onclick = null; return; }
            ele.onclick = (evt) => { this.onAsset(evt, kind, type); };
            ele.style.pointerEvents = '';
            if (!this.bound.includes(ele)) { this.bound.push(ele); }
        };
        // Buff Boulderer's step comes with the Assets' bar, and lays out the hand like it
        const enters = !state.hand_open && ['assets', 'buff'].includes(step);
        state.hand_open = ['assets', 'buff', 'ability'].includes(step);

        for (const ele of this.handCards()) {
            const type_arg = this.game.gamedatas.asset_identifier[ele.id.slice('asset_card_'.length)];
            bind(ele, 'card', this.game.utils.getAssetType(type_arg));
            ele.classList.toggle('cursor', open);
            ele.classList.toggle('selectable', open);
            ele.parentElement.classList.toggle('selectable_wrap', open);
            ele.classList.toggle('selected_resource', ids.includes(ele.id));
            ele.parentElement.classList.toggle('selected_resource_wrap', ids.includes(ele.id));
            ele.classList.toggle('unnecessary_resource', unneeded.includes(ele.id));
        }
        for (const ele of this.permanentTokens()) {
            const type = ele.id.slice(0, ele.id.indexOf('_'));
            bind(ele, 'token', type);
            ele.classList.toggle('cursor', open);
            if (type !== 'gear') {
                ele.classList.toggle('selectable', open);
                ele.classList.toggle('selected_token', ids.includes(ele.id));
                ele.classList.toggle('unnecessary_resource', unneeded.includes(ele.id));
                continue;
            }
            let border = ele.previousElementSibling;
            if (!border?.classList.contains('gear_token_border')) {
                if (!state.hand_open) { continue; }
                border = document.createElement('div');
                border.classList.add('gear_token_border');
                ele.before(border);
            }
            border.classList.toggle('selected_gear_border', ids.includes(ele.id));
            border.classList.toggle('unnecessary_gear_border', unneeded.includes(ele.id));
            Object.assign(border.style, open ? { border: '', top: '', left: '' } : { border: 'none', top: '13%', left: '14%' });
            border.style.display = step === 'buff' ? 'none' : '';
        }
        if (enters) { this.game.utils.resizeHand(); }
    }

    renderSummitBetas({ cover, step }) {
        const { state } = this;
        for (const [ele, type_arg] of this.summitBetas()) {
            const on = state.summit_betas.includes(type_arg);
            this.showSummitBeta(ele, on);
            if (type_arg !== '8') { continue; }
            if (!on) { $('sb_skills_wrapper')?.remove(); continue; }
            if (!$('sb_skills_wrapper')) {
                ele.insertAdjacentHTML('beforeend', `<div id="sb_skills_wrapper">
                    <div id="sb_face" class="skills_and_techniques face_token selectable_skill cursor"></div>
                    <div id="sb_crack" class="skills_and_techniques crack_token selectable_skill cursor"></div>
                    <div id="sb_slab" class="skills_and_techniques slab_token selectable_skill cursor"></div>
                </div>`);
            }
            for (const type of ['face', 'crack', 'slab']) {
                const skill = $(`sb_${type}`);
                skill.onclick = (evt) => { this.onGuidebookSkill(evt, type); };
                skill.classList.toggle('selected_skill', state.guidebook === type);
                skill.classList.toggle('unnecessary_resource', state.guidebook === type && cover.guidebook_unneeded);
                skill.classList.remove('disable_for_risk_resolution'); // set by a send that the server refused
            }
        }
        this.blockSummitBetas(!['selected', 'assets'].includes(step));
    }

    showSummitBeta(ele, on) {
        ele.classList.toggle('selected_token', on);
        ele.parentElement.classList.toggle('selected_token_wrap', on);
        ele.firstElementChild.style.border = on ? 'unset' : '';
        ele.firstElementChild.style.boxShadow = on ? 'unset' : '';
    }

    // while an icon must be chosen, no Summit Beta token can be clicked, an any-time one neither
    blockSummitBetas(block) {
        if (block && this.blocked.length === 0) {
            const take = (selector, name) => {
                document.querySelectorAll(selector).forEach(ele => {
                    ele.classList.remove(name);
                    this.blocked.push([ele, name]);
                });
            };
            take('#assets_wrap .summit_beta.selectable_token', 'selectable_token');
            take('#sb_skills_wrapper > .selectable_skill', 'selectable_skill');
        }
        else if (!block) {
            for (const [ele, name] of this.blocked) { ele.classList.add(name); }
        }
        for (const [ele, name] of this.blocked) {
            (name === 'selectable_token' ? ele.firstElementChild : ele).style.pointerEvents = block ? 'none' : '';
        }
        if (!block) { this.blocked = []; }
    }

    handCards() {
        return document.querySelectorAll('#assets_wrap .asset');
    }

    permanentTokens() {
        return document.querySelectorAll(`#asset_board_${this.bga.players.getCurrentPlayerId()} .permanent_asset`);
    }

    // [element, type arg] of the four tokens in the hand, in the hand's order
    summitBetas() {
        return [...document.querySelectorAll('#assets_wrap .summit_beta')]
            .map(ele => [ele, this.game.gamedatas.token_identifier[ele.id.slice('summit_beta_'.length)]])
            .filter(([, type_arg]) => SUMMIT_BETAS.includes(type_arg));
    }

    // Cards that can be clicked make the hand's lines taller: then it is laid out again. It doesn't shrink while an
    // ability's icon is chosen (P5.6 gate 2): what is below the hand would jump at each press of the button
    keepHandLaidOut(change, shrink = true) {
        const bottom = () => $('assets_wrap')?.lastElementChild?.getBoundingClientRect().bottom;
        const before = bottom();
        change();
        if (bottom() > before || (shrink && bottom() !== before)) { this.game.utils.resizeHand(); }
    }

    // ---- the end of the selection ----

    // "Climb" or "Risk it". If the server refuses, the page keeps the selection.
    onSend(evt) {
        dojo.stopEvent(evt);

        const { state } = this;
        if (!state) { return; }
        if (state.summit_betas.includes('8') && !state.guidebook) { // Guidebook with no Skill chosen isn't played
            state.summit_betas = state.summit_betas.filter(type_arg => type_arg !== '8');
            this.render();
            const [guidebook] = this.summitBetas().find(([, type_arg]) => type_arg === '8');
            Object.assign(guidebook.firstElementChild.style, { border: 'unset', boxShadow: 'unset' }); // no ring while it is sent
        }
        $('sb_skills_wrapper')?.querySelectorAll('.selectable_skill').forEach(ele => { ele.classList.add('disable_for_risk_resolution'); });

        const icons = this.icons();
        const requirements = Object.fromEntries(TYPES.map(type => [type, icons.filter(icon => icon.type === type).length]));
        const risked = icons.find(icon => icon.index === state.risked);
        if (risked && ['water', 'psych'].includes(risked.type)) { requirements[risked.type]--; }
        const laid = state.laid.map(asset => asset.id);
        this.bga.actions.performAction(this.view().risk ? 'actRiskIt' : 'actConfirmRequirements', {
            requirements : TYPES.map(type => requirements[type]),
            selected_resources : [...this.handCards()].filter(ele => laid.includes(ele.id)).map(ele => ele.id.slice('asset_card_'.length)),
            selected_tokens : ['gear', 'face', 'crack', 'slab'].map(type => state.laid.filter(asset => asset.kind === 'token' && asset.type === type).length),
            selected_summit_betas : this.summitBetas().map(([, type_arg]) => type_arg).filter(type_arg => state.summit_betas.includes(type_arg)),
            selected_hex : state.hex,
            selected_pitch : state.pitch_id,
            trifecta_selections : state.pitch_id === TRIFECTA ? this.game.trifecta.chosen() : '',
            extra_water : state.summit_betas.includes('5'),
        });
    }

    // After a Risk It the state is left, but its look stays: the next states show and read it
    release() {
        this.state = null;
        for (const ele of this.bound) { ele.onclick = null; }
        this.bound = [];
    }

    // Nothing is selected any more, on the page either
    clear() {
        const state = this.state;
        this.release();
        this.blockSummitBetas(false);

        const clearHand = () => {
            for (const ele of this.handCards()) {
                ele.classList.remove('cursor', 'selectable', 'selected_resource', 'unnecessary_resource');
                ele.parentElement.classList.remove('selectable_wrap', 'selected_resource_wrap');
            }
            for (const [ele] of this.summitBetas()) {
                this.showSummitBeta(ele, false);
                // and it isn't offered without a Pitch
                ele.classList.remove('selectable_token');
                ele.firstElementChild.style.display = 'none';
            }
            $('sb_skills_wrapper')?.remove();
            if (!document.querySelector('#assets_wrap .selectable_token')) { $('available_sb_message')?.remove(); }
        };
        if (state) { this.keepHandLaidOut(clearHand); }
        else { clearHand(); } // after a Risk It, the empty places in the hand are the risked Cards'
        for (const ele of this.permanentTokens()) {
            ele.classList.remove('cursor', 'selectable', 'selected_token', 'unnecessary_resource');
            if (ele.previousElementSibling?.classList.contains('gear_token_border')) { ele.previousElementSibling.remove(); }
        }

        document.querySelectorAll('.selected_pitch').forEach(ele => {
            ele.classList.remove('selected_pitch');
            if (state) { ele.classList.add('available_pitch'); }
        });
        document.querySelectorAll('#generalactions > .requirement_wrap').forEach(ele => { ele.remove(); });
        for (const id of ['risk_it_message', 'requirements_message', 'bad_selection_message']) { $(id)?.remove(); }
        if (state) {
            Object.values(state.buttons).forEach(button => { button.remove(); });
            if (!state.confirmed) { $('confirm_button')?.classList.add('disabled'); }
        }
        this.game.trifecta.clear();
    }
}
