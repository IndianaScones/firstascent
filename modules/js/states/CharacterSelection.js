// The character selection, state 2 (P5.2 gate 2; DECISIONS.md, C-2; MIGRATION_PLAN.md §3.2): the first JS state
// class. Registered by name in Game's constructor (register throws on a second call, and an undo re-runs setup, not
// the constructor). The framework calls onEnteringState and onLeavingState, with (args, isCurrentPlayerActive), after
// the game's own: on a state change, on page load and on a client-side restore (BGA_PITFALLS.md, "Client", facts (d),
// (i), (j)). The bodies ask bga.players, as the code moved from Game.js did.
//  - Design rule 2 (MIGRATION_PLAN.md §4.1.1): it survives leaving and re-entering state 2. The leave closes a
//    selection still open (the game's onLeavingState ran outsideClick.closeAll() first, which only unregisters), then
//    removes the handlers and the cursors, so the enter always starts clean.
//  - Confirm is added in the enter: in state 2 the bar is rebuilt only by paths that run the enter after it (fact (n)).
//  - No field named args: the framework writes the class's args on every enter (fact (l)).
// $, dojo and _ are globals, as in Utils.js.
export class CharacterSelection {
    constructor(game, bga) {
        this.game = game;
        this.bga = bga;
        this.character_handlers = [];
        // the selection a card's click opened: { character_num, character_ele, asset_board, character_display,
        // selection_dimmer }, until its Cancel, an outside click or the leave closes it
        this.open_selection = null;
    }

    onEnteringState() {
        if (this.bga.players.isCurrentPlayerActive()) {
            dojo.query('#character_selection > .character').forEach(ele => {
                ele.classList.add('popout', 'cursor');
            });
            const bound_handler = this.onSelectCharacter.bind(this);
            dojo.query('#character_selection > .character').forEach(ele => {
                ele.onclick = bound_handler;
                this.character_handlers.push(ele);
            });
            this.game.statusBar.button(_('Confirm'), (evt) => this.onConfirmCharacter(evt), { id: 'confirm_button', color: 'primary' });
            $('confirm_button').classList.add('disabled');
        }
    }

    onLeavingState() {
        // design rule 2: a selection still open closes first (after a Confirm the notification has already put the card
        // in its area, so nothing is open)
        if (this.open_selection && this.open_selection.character_ele.parentElement === this.open_selection.character_display) {
            this.closePopup();
        }
        this.open_selection = null;

        for (const ele of this.character_handlers) { ele.onclick = null; }
        this.character_handlers = [];

        // remove the leftover character
        if (dojo.query('#character_selection > *').length == 1 + this.game.gamedatas.zombie_players.length) { 
            $('character_selection_ratio').remove();
        }

        // remove selectable effects and event listeners for the player who just chose their character
        if (this.bga.players.isCurrentPlayerActive()) { 
            dojo.query('#character_selection > *').forEach((ele) => { ele.classList.remove('cursor'); });
            this.bga.gameui.disconnect($('confirm_button'), 'onclick');
        }
    }

    onSelectCharacter(evt) {
        dojo.stopEvent(evt);

        if (this.bga.actions.checkAction('actConfirmCharacter')) {

            const player_id = this.bga.players.getActivePlayerId();
            const character_ele = evt.currentTarget;
            const character_num = evt.currentTarget.id.slice(-2).replace(/^\D+/g, '');
            const character = this.game.gamedatas.characters[character_num];
            const character_name = character.name;
            const character_display = $('selected_character');

            [...$('character_selection').children].forEach(ele => {
                ele.style.pointerEvents = 'none';
            });
            character_ele.style.zIndex = '1';
            let asset_board = null;

            // add asset board
            asset_board = this.game.characters.buildAssetBoard(player_id, character_num);
            if (character_name === 'free_soloist') {
                delete this.game.gamedatas.board_assets[player_id]['gear'];
            }
            else if (character_name === 'young_prodigy') {
                this.game.gamedatas.board_assets[player_id]['gear'][5] = {};
                delete this.game.gamedatas.board_assets[player_id]['face'][4];
                delete this.game.gamedatas.board_assets[player_id]['crack'][4];
                delete this.game.gamedatas.board_assets[player_id]['slab'][4];
            }

            // move character to display
            const placeholder = document.createElement('div');
            placeholder.className = 'character_placeholder';
            placeholder.id = `placeholder_${character_num}`;
            character_ele.before(placeholder);
            character_display.style.zIndex = '201';
            character_ele.classList.remove('popout');
            character_display.append(character_ele);
            const selection_dimmer = $('selection_dimmer');
            selection_dimmer.classList.add('dim_bg');

            // set popup to close if user clicks cancel or outside of element (closePopup, below)
            this.open_selection = { character_num, character_ele, asset_board, character_display, selection_dimmer };

            // start listener
            this.game.outsideClick.open('character', character_display, () => this.closePopup());

            // enable confirm button and add cancel button
            if ($('confirm_button').classList.contains('disabled')) { $('confirm_button').classList.remove('disabled'); }
            this.game.statusBar.button(_('Cancel'), () => this.closePopup(), { id: 'cancel_character', color: 'alert' });
        }
    }

    // the selection's Cancel, an outside click, and the leave of a selection still open
    closePopup() {
        if (!this.open_selection) { return; }
        const { character_num, character_ele, asset_board, character_display, selection_dimmer } = this.open_selection;
        const placeholder = document.getElementById(`placeholder_${character_num}`);
        if (placeholder) {
            placeholder.replaceWith(character_ele);
        }
        asset_board.remove();
        character_ele.classList.add('popout');
        character_display.style.zIndex = '';
        selection_dimmer.classList.remove('dim_bg');
        $('cancel_character').remove();
        if (!$('confirm_button').classList.contains('disabled')) { $('confirm_button').classList.add('disabled'); }
        [...$('character_selection').children].forEach(ele => {
            ele.style.pointerEvents = '';
        });

        this.game.outsideClick.close('character');
        this.open_selection = null;
    }

    onConfirmCharacter(evt) {
        dojo.stopEvent(evt);

        this.game.outsideClick.close('character');
        const character = $('selected_character').firstElementChild.id.slice(-2).replace(/^\D+/g, '');

        this.bga.actions.performAction('actConfirmCharacter', { character : character });
    }
}
