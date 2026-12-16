// The characters (P5.2 gate 2; MIGRATION_PLAN.md §3.2, Phase P5): the character areas in #character_zone, the
// character selection display, the character cards with their Water/Psych cubes and Asset Boards, and the colours of
// the character areas. One instance, made in Game's constructor; it keeps no DOM references between calls (an undo
// re-runs setup, not the constructor).
//  - The asset cards, Permanent Asset tokens and point tokens on the boards stay in Game.setup (P5.11's AssetBoard),
//    between setup() and setupColors(). The Crimper's spans stay in their blocks until P5.7 (CrimperDisplay).
// $, dojo and _ are globals, as in Utils.js.
export class Characters {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    // setup: the character area wrappers, the character selection, my character and the opponents' characters
    setup(gamedatas) {
        // place character area wrappers

        for (let i=1; i<=this.game.player_count; i++) {
            const current_player_id = Object.keys(gamedatas.players)[i-1];
            const current_player = gamedatas.players[`${current_player_id}`];

            // if the current player has chosen a character, it goes at the top
            if (current_player_id == this.bga.players.getCurrentPlayerId() && current_player.character) {
                dojo.place(this.bga.gameui.format_block('jstpl_character_area', {
                    player : current_player_id,
                    color : current_player.color,
                    player_name : current_player.name,
                }), 'character_zone', 'first');
            } 
            else if (current_player.character) {
                    dojo.place(this.bga.gameui.format_block('jstpl_character_area', {
                    player : current_player_id,
                    color : current_player.color,
                    player_name : current_player.name,
                }), 'character_zone');
            }
        }

        // position all characters beneath the top one
        if ($('character_zone').children.length > 1) {
            dojo.query('.character_area').forEach((element) => {
                const parent = element.parentNode;
                if (element != parent.firstElementChild) {
                    dojo.style(element, 'margin-top', '8px');
                }
            });
        }

        // character selection

        if (gamedatas.available_characters.length > 1 + gamedatas.zombie_players.length) {

            for (const character_id of gamedatas.available_characters) {
                const character = gamedatas.characters[character_id];
                const bg_pos = character['x_y'];
                const color = character['color_name'];
                const character_name = character['name'];
                const water_psych = character['water_psych'];
                dojo.place(this.bga.gameui.format_block('jstpl_character', {
                    type: character_id,
                    charX : bg_pos[0],
                    charY : bg_pos[1],
                    extra_style : '',
                    character : character_name,
                }), 'character_selection');

                if (character_name == 'phil') {
                    const water_7 = document.createElement('div');
                    water_7.id = 'phil_w7';
                    water_7.classList.add('cube_wrap', 'cb_w_7');
                    const psych_7 = document.createElement('div');
                    psych_7.id = 'phil_p7';
                    psych_7.classList.add('cube_wrap', 'cb_p_7');
                    $(`character_${character_id}`).insertBefore(water_7, $('phil_break'));
                    $(`character_${character_id}`).append(psych_7);
                }

                dojo.place(this.bga.gameui.format_block('jstpl_cube', {
                    character : character_name,
                    type : 'water',
                }), $(`${character_name}_w${water_psych}`));
                dojo.place(this.bga.gameui.format_block('jstpl_cube', {
                    character : character_name,
                    type : 'psych',
                }), $(`${character_name}_p${water_psych}`));

                // tooltip
                const description = dojo.string.substitute("${description}", { description: character['description'] });
                const flavor = dojo.string.substitute("${flavor}", { flavor: character['flavor'] });
                const ability = dojo.string.substitute("${ability}", { ability: character['ability'] });
                const home_crag = dojo.string.substitute("${home_crag}", { home_crag: character['home_crag'] });
                const native_lands = dojo.string.substitute("${native_lands}", { native_lands: character['native_lands'] });
                const html = `<div style="margin-bottom: 5px;"><strong>${description}</strong></div>
                                <p>${flavor} - ${ability}</p>
                                <p>${_('Starting Water/Psych')}: ${character['water_psych']}</p>
                                <span>${_('Home Crag')}: ${home_crag}</span>
                                <span style="font-size: 10px; white-space: nowrap;"><i>${native_lands}</i></span>`;
                this.bga.gameui.addTooltipHtml(`character_${character_id}`, html, 1000);
            }
        } else { $('character_selection_ratio').remove(); }

        // my character
        if (!this.bga.players.isCurrentPlayerSpectator()) {
            const my_character_id = gamedatas.players[this.bga.players.getCurrentPlayerId()]['character'];
            if (my_character_id) {
                const my_character = gamedatas.characters[my_character_id];
                const bg_pos = my_character['x_y'];
                const ab_pos = my_character['ab_x_y'];
                const character_ratio = dojo.query(`#player_${this.bga.players.getCurrentPlayerId()} .character_ratio_child`)[0];
                const color = my_character['color_name'];
                const character_name = my_character['name'];
                const water_psych = gamedatas['water_psych_tracker'][this.bga.players.getCurrentPlayerId()];
                dojo.place(this.bga.gameui.format_block('jstpl_character', {
                    type : my_character_id,
                    charX : bg_pos[0],
                    charY : bg_pos[1],
                    extra_style : "position: relative;",
                    character : character_name,
                }), character_ratio);

                if (character_name == 'free_soloist') {
                    dojo.place(this.bga.gameui.format_block('jstpl_fs_asset_board', {
                        player : this.bga.players.getCurrentPlayerId(),
                        character : character_name,
                        abX : ab_pos[0],
                        abY : ab_pos[1],
                    }), `character_${my_character_id}`);
                }
                else if (character_name == 'young_prodigy') {
                    dojo.place(this.bga.gameui.format_block('jstpl_yp_asset_board', {
                        player : this.bga.players.getCurrentPlayerId(),
                        character : character_name,
                        abX : ab_pos[0],
                        abY : ab_pos[1],
                    }), `character_${my_character_id}`);
                }
                else {
                    dojo.place(this.bga.gameui.format_block('jstpl_asset_board', {
                        player : this.bga.players.getCurrentPlayerId(),
                        character : character_name,
                        abX : ab_pos[0],
                        abY : ab_pos[1],
                    }), `character_${my_character_id}`);
                }

                if (character_name == 'phil') {
                    const water_7 = document.createElement('div');
                    water_7.id = 'phil_w7';
                    water_7.classList.add('cube_wrap', 'cb_w_7');
                    const psych_7 = document.createElement('div');
                    psych_7.id = 'phil_p7';
                    psych_7.classList.add('cube_wrap', 'cb_p_7');
                    $(`character_${my_character_id}`).insertBefore(water_7, $('phil_break'));
                    $(`character_${my_character_id}`).insertBefore(psych_7, $(`asset_board_${this.bga.players.getCurrentPlayerId()}`));
                }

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
                else if (character_name === 'cool-headed_crimper' && document.querySelector('#crimper_display')) { // for undo Climbing Card
                    $('climbing_slot').after($('crimper_display'));
                }

                dojo.place(this.bga.gameui.format_block('jstpl_cube', {
                    character : character_name,
                    type : 'water',
                }), $(`${character_name}_w${water_psych.water}`));
                dojo.place(this.bga.gameui.format_block('jstpl_cube', {
                    character : character_name,
                    type : 'psych',
                }), $(`${character_name}_p${water_psych.psych}`));
            }
        }

        // opponents' characters
        for (const player_id in gamedatas.players) {
            if (player_id != this.bga.players.getCurrentPlayerId()) {
                const playerInfo = gamedatas.players[player_id];
                const character_id = playerInfo.character;
                if (character_id) {
                    const character_details = gamedatas.characters[character_id];
                    const bg_pos = character_details['x_y'];
                    const ab_pos = character_details['ab_x_y'];
                    const character_ratio = dojo.query(`#player_${player_id} .character_ratio_child`)[0];
                    const color = character_details['color_name'];
                    const character_name = character_details['name'];
                    const water_psych = gamedatas['water_psych_tracker'][player_id];

                    dojo.place(this.bga.gameui.format_block('jstpl_character', {
                        type : character_id,
                        charX : bg_pos[0],
                        charY : bg_pos[1],
                        extra_style : "position: relative;",
                        character : character_name,
                    }), character_ratio);


                    if (character_name == 'free_soloist') {
                        dojo.place(this.bga.gameui.format_block('jstpl_fs_asset_board', {
                            player : player_id,
                            character : character_name,
                            abX : ab_pos[0],
                            abY : ab_pos[1],
                        }), `character_${character_id}`);
                    }

                    else if (character_name == 'young_prodigy') {
                        dojo.place(this.bga.gameui.format_block('jstpl_yp_asset_board', {
                            player : player_id,
                            character : character_name,
                            abX : ab_pos[0],
                            abY : ab_pos[1],
                        }), `character_${character_id}`);
                    }

                    else {
                        dojo.place(this.bga.gameui.format_block('jstpl_asset_board', {
                            player : player_id,
                            character : character_name,
                            abX : ab_pos[0],
                            abY : ab_pos[1],
                        }), `character_${character_id}`);
                    }

                    if (character_name === 'phil') {
                        const water_7 = document.createElement('div');
                        water_7.id = 'phil_w7';
                        water_7.classList.add('cube_wrap', 'cb_w_7');
                        const psych_7 = document.createElement('div');
                        psych_7.id = 'phil_p7';
                        psych_7.classList.add('cube_wrap', 'cb_p_7');
                        $(`character_${character_id}`).insertBefore(water_7, $('phil_break'));
                        $(`character_${character_id}`).insertBefore(psych_7, $(`asset_board_${player_id}`));
                    }

                    if (character_name === 'cool-headed_crimper' && !document.querySelector('#crimper_display')) {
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
                    else if (character_name === 'cool-headed_crimper' && document.querySelector('#crimper_display')) { // for undo Climbing Card
                        $('climbing_slot').parentElement.insertBefore($('crimper_display'), $('climbing_slot').nextElementSibling);
                    }

                    dojo.place(this.bga.gameui.format_block('jstpl_cube', {
                        character : character_name,
                        type : 'water',
                    }), $(`${character_name}_w${water_psych.water}`));
                    dojo.place(this.bga.gameui.format_block('jstpl_cube', {
                        character : character_name,
                        type : 'psych',
                    }), $(`${character_name}_p${water_psych.psych}`));
                }
            }
        }
    }

    // a character's Confirm: the chooser's character area, at the top of #character_zone
    placeMyCharacterArea(player_id, active_player) {
        dojo.place(this.bga.gameui.format_block('jstpl_character_area', {
                player : player_id,
                color : active_player.color,
                player_name : active_player.name,
            }), 'character_zone', 'first');
        if ($('character_zone').children.length > 1) {
            $(`character_area_${active_player.name}`).style.marginBottom = '8px';
            $(`player_${this.bga.players.getCurrentPlayerId()}`).style.marginBottom = '35px';
        }
    }

    // a character's Confirm: an opponent's character area, at the end of #character_zone
    placeOpponentCharacterArea(player_id, active_player) {
        dojo.place(this.bga.gameui.format_block('jstpl_character_area', {
                player : player_id,
                color : active_player.color,
                player_name : active_player.name,
            }), 'character_zone');
        if ($('character_zone').children.length > 1) {
            $(`character_area_${active_player.name}`).style.marginTop = '8px';
        }
    }

    // a character's Confirm: the character area's colour
    setAreaColor(active_player, character_color) {
        $(`character_area_${active_player.name}`).style.cssText += 
                    `color: #${character_color};`;
    }

    // the Asset Board of a character card, in the card (#character_<character_num>): the selection's preview and a
    // character's Confirm in a tab that didn't click. It writes nothing to gamedatas: the board's shape is the handler's.
    buildAssetBoard(player_id, character_num) {
        const character = this.game.gamedatas.characters[character_num];
        const character_name = character.name;
        const ab_pos = character['ab_x_y'];
        let asset_board;
        if (character_name === 'free_soloist') {
            asset_board = dojo.place(this.bga.gameui.format_block('jstpl_fs_asset_board', {
                player : player_id,
                character : character_name,
                abX : ab_pos[0],
                abY : ab_pos[1],
            }), `character_${character_num}`);
        }
        else if (character_name === 'young_prodigy') {
            asset_board = dojo.place(this.bga.gameui.format_block('jstpl_yp_asset_board', {
                player : player_id,
                character : character_name,
                abX : ab_pos[0],
                abY : ab_pos[1],
            }), `character_${character_num}`);
        }
        else {
            asset_board = dojo.place(this.bga.gameui.format_block('jstpl_asset_board', {
                player : player_id,
                character : character_name,
                abX : ab_pos[0],
                abY : ab_pos[1],
            }), `character_${character_num}`);
        }
        return asset_board;
    }

    // a character's Confirm: the card slides from the selection to its area (animationPromise and its shouldAnimate()
    // guard, C-7) ...
    async slide(character_div, character_area) {
        const args = [character_div, character_area, null, false, true];
        await this.game.utils.animationPromise(character_div, 'select_character', 'anim', this.game.utils.moveToNewParent(), false, true, ...args);
    }

    // ... or, in a tab that doesn't animate, moves there at once
    placeInArea(character_div, character_area) {
        character_area.append(character_div);
    }

    // setup: each character area's colour, and the player's name in the panel, in the character's colour
    setupColors(gamedatas) {
        for (const player_id in gamedatas.players) {
            const playerInfo = gamedatas.players[player_id];
            if (playerInfo.character) {
                const character_details = gamedatas.characters[playerInfo.character];
                const character_color = character_details.color;
                $(`character_area_${playerInfo.name}`).style.cssText += 
                    `color: #${character_color};`;
                    // -webkit-text-stroke: .5px black;`;
                this.game.playerPanels.setNameColor(player_id, character_color);
            }
        }
    }
}
