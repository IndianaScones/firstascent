// The player panels (P5.2 gate 2; MIGRATION_PLAN.md §3.2, Phase P5): what the game puts in each player's panel,
// #player_board_<id>: my skills and techniques, the Water/Psych block, the rope and hand counters, the starting-player
// token. One instance, made in Game's constructor; it keeps no DOM references between calls (an undo re-runs setup,
// not the constructor).
//  - The panel is #player_board_<id> itself, not bga.playerPanels.getElement(id), which returns a child of it
//    (BGA_PITFALLS.md, "Client", fact (o)): the Water/Psych block goes at index 8 of the panel, and Utils.js'
//    getCurrentPitch compares the meeple's grandparent with #player_board_<id> (TODO.md, owner P6.2).
//  - The meeples and ropes are the Board's (P5.5): Game.setup places them in its own loop, right after setup()'s, so
//    inside <id>_water_and_psych the order stays rope counter, hand counter, meeple.
// $, dojo and _ are globals, as in Utils.js.
export class PlayerPanels {
    constructor(game) {
        this.game = game;
        this.bga = game.bga;
    }

    // setup's panel half of its loop over the players
    setup(gamedatas) {
        for( const player_id in gamedatas.players )
        {
            const player = gamedatas.players[player_id];
            const player_panel_div = $(`player_board_${player_id}`);

            // place in my panel only
            if (this.bga.players.getCurrentPlayerId() === Number(player_id)) {

                // starting skills
                const skills_title = _('Skills');
                dojo.place(`<div id="cp_skills_title" style="font-size: 10px; margin-bottom: 5px;">${skills_title}</div>`, 
                    player_panel_div);
                dojo.place(this.bga.gameui.format_block('jstpl_skills', {
                    player_id : player_id,
                }), player_panel_div);

                // starting techniques
                const techniques_title = _('Techniques');
                dojo.place(`<div id="cp_techniques_title" style="font-size: 10px; margin-bottom: 5px;">${techniques_title}</div>`, 
                    player_panel_div);
                dojo.place(this.bga.gameui.format_block('jstpl_techniques', {
                    player_id : player_id,
                }), player_panel_div);

                // tracked resources
                this.game.utils.updatePlayerResources(player_id, gamedatas.resource_tracker);
            }

            // starting water and psych
            const water_and_psych = dojo.place(this.bga.gameui.format_block('jstpl_water_and_psych', {
                player_id : player_id
            }), player_panel_div, 8);
            if (this.bga.players.getCurrentPlayerId() !== Number(player_id)) {
                water_and_psych.classList.add('opponent_w_and_p');
            }

            // current water and psych
            const current_water = gamedatas.water_psych_tracker[player_id]['water'];
            const current_psych = gamedatas.water_psych_tracker[player_id]['psych'];
            $(`water_num_${player_id}`).innerHTML = current_water;
            $(`psych_num_${player_id}`).innerHTML = current_psych;

            // rope
            if (player.character) {
                const current_rope = 9 - gamedatas.pitch_tracker[player_id].length;
                const rope_color = gamedatas.characters[player.character]['rx_y']['panel'];
                dojo.place(this.bga.gameui.format_block('jstpl_pp_rope', {
                    player_id : player_id,
                    rX : rope_color[0],
                    rY : rope_color[1]
                }), `${player_id}_water_and_psych`);
                this.bga.gameui.addTooltipHtml(`${player_id}_rope_counter`, _('Rope'), 500);
                $(`rope_num_${player_id}`).innerHTML = current_rope;
            }

            // initialize hand counter
            const hand_size = gamedatas['hand_count'][player_id];
            dojo.place(`<div id="hand_counter_${player_id}" class="hand_counter">
                    </div><span id="hand_num_${player_id}" class="panel_num hand_num">${hand_size}</span>`, 
                `${player_id}_water_and_psych`, 8);
        }
    }

    // setup's starting-player token, in the starting player's Water/Psych block
    setupStartingPlayer(gamedatas) {
        const starting_player = gamedatas.starting_player;
        const token_destination = $(`${starting_player}_water_and_psych`);
        const starting_player_token = dojo.place(this.bga.gameui.format_block('jstpl_starting_player', {}), token_destination);
        const title = _('First player');
        const text1 = _('Take turns <strong>clockwise</strong>');
        const text2 = _('End of Rerack Phase:');
        const text3 = _('pass this token <strong>right</strong>');
        const starting_player_tooltip = `<div style="margin-bottom: 5px;"><strong>${title}</strong></div>
                                             <div class="pitch pitch_tt" style="background-position: -1200% -0%; margin-bottom: 5px;"></div>
                                             <div>${text1}<br><br>${text2}<br>${text3}</div>`;
        this.bga.gameui.addTooltipHtml(`${starting_player_token.id}`, starting_player_tooltip, 1000);
    }

    // the player's name in the panel, in the character's colour (setup's colour loop and a character's Confirm)
    setNameColor(player_id, character_color) {
        const name_ref = dojo.query(`#player_name_${player_id}`)[0].firstElementChild;
        name_ref.style.cssText +=
            `color: #${character_color};`;
            // -webkit-text-stroke: .5px black;`;
    }

    // a character's Confirm: the first Water and Psych values
    setFirstWaterPsych(player_id, character) {
        $(`water_num_${player_id}`).innerHTML = character['water_psych'];
        $(`psych_num_${player_id}`).innerHTML = character['water_psych'];
    }

    // a character's Confirm: the rope counter
    addRopeCounter(player_id, character) {
        const rope_color = character['rx_y']['panel'];
        dojo.place(this.bga.gameui.format_block('jstpl_pp_rope', {
            player_id : player_id,
            rX : rope_color[0],
            rY : rope_color[1]
        }), `${player_id}_water_and_psych`);
        this.bga.gameui.addTooltipHtml(`${player_id}_rope_counter`, _('Rope'), 500);
    }

    // setup: each panel's .player_table_status moved to the bottom of the panel
    moveTableStatus() {
        document.querySelectorAll('.player_table_status').forEach(ele => {
            const pts_parent = ele.parentElement;
            pts_parent.append(ele);
        });
    }
}
