// The character notifications (P5.2 gate 2; DECISIONS.md, C-5; MIGRATION_PLAN.md §3.2): the handler bodies of the
// characters' domain. The registrations stay one table in Game.setupNotifications (core/Notifications.js, the wrapper
// last). One instance, made in Game's constructor, kept as this.characterNotifications.
//  - The pattern: the model writes (gamedatas) in the handler, the DOM through the components (components/Characters.js,
//    components/PlayerPanels.js).
//  - Still in the handler, for their own slices: the meeple placed in the panel (P5.5), the .playername and .name_span
//    colours, the Crimper's spans (P5.7), and the selection's reset with its two [FA missing element] guards (C-5;
//    P5.12).
// $, dojo and _ are globals, as in Utils.js.
export class CharacterNotifications {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    // confirmCharacter, in the promise form: the slide holds the queue until it ends (C-3)
    async confirmCharacter(notif) {
        this.game.utils.clicksOff();

        const player_id = notif.args.player_id;
        const active_player = this.game.gamedatas.players[player_id];
        const character_num = notif.args.character_num;
        const character_div = dojo.query(`#${notif.args.character_div}`)[0];
        const character = this.game.gamedatas.characters[character_num];
        const character_name = character.name;
        if (this.bga.players.isCurrentPlayerActive()) { this.game.character_id = character_num; }

        // place character wrappers

        // current player chose character
        if (player_id == this.bga.players.getCurrentPlayerId()) {
            this.game.characters.placeMyCharacterArea(player_id, active_player);

            const asset_board_button = document.querySelector('.asset_board_button');
            if (asset_board_button) { asset_board_button.remove(); }

            this.game.gamedatas.resource_tracker['water'] = character['water_psych'];
            this.game.gamedatas.resource_tracker['psych'] = character['water_psych'];

        // opponent chose character
        } else { 
            this.game.characters.placeOpponentCharacterArea(player_id, active_player);
        }

        // change player color to character color
        const character_color = this.game.gamedatas.characters[character_num]['color'];
        this.game.characters.setAreaColor(active_player, character_color);
        this.game.playerPanels.setNameColor(player_id, character_color);
        this.game.gamedatas.players[player_id].color = character_color;
        dojo.query('.playername').forEach(ele => {
            if (ele.innerHTML === active_player.name) {
                ele.style.color = `#${character_color}`;
            }
        });
        dojo.query('.name_span').forEach(ele => {
            if (ele.innerHTML === active_player.name) {
                ele.style.color = `#${character_color}`;
            }
        });

        // populate player_names_and_colors
        this.game.gamedatas.players[player_id]['character'] = character_num;
        this.game.gamedatas.player_names_and_colors = notif.args.player_names_and_colors;

        // initialize water and psych
        this.game.playerPanels.setFirstWaterPsych(player_id, character);
        this.game.gamedatas.water_psych_tracker[player_id]['water'] = character['water_psych'];
        this.game.gamedatas.water_psych_tracker[player_id]['psych'] = character['water_psych'];

        // initialize rope
        this.game.playerPanels.addRopeCounter(player_id, character);

        // place meeple in player panel
        const mx_y = character['mx_y'];
        const meeple_destination = `${player_id}_water_and_psych`;
        dojo.place(this.bga.gameui.format_block('jstpl_meeple', {
            player_id : player_id,
            mX : mx_y[0],
            mY : mx_y[1]
        }), meeple_destination);
        const meeple_id = `meeple_${player_id}`;
        this.bga.gameui.addTooltipHtml(meeple_id, _('Climber'), 500);

        // remove styling, move div, animate slide
        
        const character_area = dojo.query(`#player_${player_id} .character_ratio_child`)[0];

        if (character_name === 'cool-headed_crimper') {
            $('climbing_deck').insertAdjacentHTML('beforeend',
                `<span id="crimper_draw">
                        <span id="crimper_draw_1"></span>
                        <span id="crimper_draw_2"></span>
                    </span>`
            )
            $('climbing_slot').insertAdjacentHTML('afterend',
                `<span id="crimper_display" data-fa-hideable>
                        <span id="crimper_display_1"></span>
                        <span id="crimper_display_2"></span>
                    </span>`
            );
        }

        const addAssetBoard = () => {
            const player_id = notif.args.player_id;
            const character_num = notif.args.character_num;
            this.game.characters.buildAssetBoard(player_id, character_num);
        }
        
        // reset character selection
        if (this.bga.players.isCurrentPlayerActive()) {
            character_div.classList.remove('cursor');
            $('selection_dimmer').classList.remove('dim_bg');
            this.game.utils.queryOrWarn('.character_placeholder', 'notif_confirmCharacter')?.remove();
            [...$('character_selection').children].forEach(ele => {
                ele.classList.remove('popout');
            });
            // F13 (replay fix): the click (onSelectCharacter) made this player's asset board; a client that didn't click makes it here
            if (!$(`asset_board_${player_id}`)) {
                this.game.utils.warnMissingElement('notif_confirmCharacter', `#asset_board_${player_id}`, 'board created');
                addAssetBoard();
            }
        }
        else {
            addAssetBoard();
        }

        // the board's shape in gamedatas: once in every tab, whether this tab built the board now or at the click (C-9)
        this.setBoardShape(player_id, character_name);

        if (this.game.utils.shouldAnimate()) {

            const animateCharacter = async () => {
                this.game.utils.updateTitlebar(_('Placing Character and dealing Personal Objectives'));
                await this.game.characters.slide(character_div, character_area);

                this.game.utils.clicksOn();
            }
            await animateCharacter();
        } else { 
            this.game.characters.placeInArea(character_div, character_area);

            this.game.utils.clicksOn();
        }

        // the card's inline z-index from the selection's click (CharacterSelection) goes once the card is in its area (T5:
        // it made the card a stacking context over its Asset Board); a no-op in the tabs that never set it
        character_div.style.zIndex = '';
    }

    // A character's Confirm: the board's shape in gamedatas.board_assets, as the board built for that character has it:
    // the Free Soloist's gear goes, the Young Prodigy's gear gets a fifth slot and the other types lose their fourth.
    // The selection's click writes nothing to gamedatas (C-9). The server keeps the Free Soloist's gear (TODO.md, P5.11).
    setBoardShape(player_id, character_name) {
        if (character_name === 'free_soloist') {
            delete this.game.gamedatas.board_assets[player_id]['gear'];
        }
        else if (character_name === 'young_prodigy') {
            this.game.gamedatas.board_assets[player_id]['gear'][5] = {};
            delete this.game.gamedatas.board_assets[player_id]['face'][4];
            delete this.game.gamedatas.board_assets[player_id]['crack'][4];
            delete this.game.gamedatas.board_assets[player_id]['slab'][4];
        }
    }
}
