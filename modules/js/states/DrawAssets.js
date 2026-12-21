// The asset draw, state 10 (P5.3 gate 2; DECISIONS.md, "P5.3: …", G2-5; MIGRATION_PLAN.md §3.2): the JS state class of
// drawAssets, on CharacterSelection's pattern. Registered by name in Game's constructor. The framework calls
// onEnteringState and onLeavingState, with (args, isCurrentPlayerActive), after the game's own: on a state change, on
// page load and on a client-side restore (BGA_PITFALLS.md, "Client", facts (d), (i), (j)); a token's Undo re-enters it
// (onUndoSummitBeta's restoreActionBar). The bodies ask bga.players, as the code moved from Game.js did.
//  - Confirm and Undo Climbing Card are added in the enter: in an active-player state the bar is rebuilt only by paths
//    that run the enter after it (fact (n)).
//  - Design rule 2 (MIGRATION_PLAN.md §4.1.1): the leave removes what the enter placed (the handlers, the cursors, the
//    +/- buttons, the deck's count and classes, the Spread cards' selection), so the enter always starts clean.
//  - Shared with Simul Climb until P5.9, so kept on the game: asset_handlers (the drawer's Simul Climb branch clears it),
//    and the DOM conventions (the deck's draw and number classes, #draw_num, .selected_asset).
//  - No field named args: the framework writes the class's args on every enter (fact (l)).
// $, dojo and _ are globals, as in Utils.js.
export class DrawAssets {
    constructor(game, bga) {
        this.game = game;
        this.bga = bga;
        // the number of cards to draw, from the state's args (x_cards)
        this.cards_to_draw = 0;
    }

    onEnteringState(args) {
        // the action bar: Confirm, and Undo Climbing Card after a climbing card's draw
        if (this.bga.players.isCurrentPlayerActive()) {
            this.game.statusBar.button(_('Confirm'), (evt) => this.onConfirmAssets(evt), { id: 'confirm_button', color: 'primary' });
            $('confirm_button').classList.add('disabled');

            this.game.gamedatas.climbing_card_info = args.climbing_card_info;
            if (Object.keys(this.game.gamedatas.climbing_card_info).length != 0) {
                this.game.statusBar.button(_('Undo<br>Climbing Card'), () => this.game.onUndoClimbingCard(), { id: 'button_undo', color: 'alert' });
            }
        }

        // then the rest of the enter, for everyone and for the active player
        document.getElementById('sprite_preloader')?.remove();

        if (args.phase) {
            const current_phase = $('phase_tracker').innerHTML.slice(7);
            if (args.phase != current_phase) { this.game.utils.updateTitlebarAddon(args.phase, 'phase'); }
        }
        if (this.bga.players.isCurrentPlayerActive()) {

            this.game.utils.enableSummitBetaTokens();

            if (!args.spread_draw) {
                dojo.place('<div id="minus_one" class="draw_button">-</div><div id="plus_one" class="draw_button">+</div>', 'asset_deck');
                const minus_one = $('minus_one');
                minus_one.style.display = 'none';
                const plus_one = $('plus_one');
                minus_one.classList.add('cursor');
                plus_one.classList.add('cursor');
                const bound_handler = this.onSelectAsset.bind(this);
                minus_one.onclick = bound_handler;
                plus_one.onclick = bound_handler;
                $('asset_deck').classList.add('selectable');
            }

            for (let slot=0; slot<=3; slot++) {
                const available_asset = dojo.query(`#spread_slot${slot+1}`)[0].firstChild;
                available_asset.classList.add('selectable', 'cursor');
                const bound_handler = this.onSelectAsset.bind(this);
                available_asset.onclick = bound_handler;
                this.game.asset_handlers.push(available_asset);
            }

            // number of cards to be drawn
            this.cards_to_draw = args.x_cards;

            // put counter in the titlebar
            this.game.statusBar.counter('draw_counter', `0/${this.cards_to_draw}`);
        }
    }

    onLeavingState() {
        for (const ele of this.game.asset_handlers) { ele.onclick = null; }
        this.game.asset_handlers = [];
        dojo.query('.cursor').forEach(ele => { if (!ele.classList.contains('summit_beta_click')) { ele.classList.remove('cursor'); }});

        const deck_classes = $('asset_deck').classList;
        if (deck_classes.contains('draw')) {
            deck_classes.remove(deck_classes[deck_classes.length-1]); // Number
            deck_classes.remove('draw'); // 'draw'
        }

        // design rule 2: the rest of what the enter placed
        $('minus_one')?.remove();
        $('plus_one')?.remove();
        $('draw_num')?.remove();
        $('asset_deck').classList.remove('selectable');
        dojo.query('#the_spread .asset').forEach(ele => { ele.classList.remove('selectable', 'selected_asset'); });
    }

    // a click on +, - or a Spread card
    onSelectAsset(evt) {
        dojo.stopEvent(evt);

        const selection = evt.currentTarget;
        if (selection.classList.contains('asset') && !selection.classList.contains('selectable')) { return; }

        const deck_classes = $('asset_deck').classList;
        const deck_draw_str = deck_classes.item(deck_classes.length - 1);
        let deck_draw_num = Number(deck_draw_str) || 0;
        let spread_draw_num = dojo.query('.selected_asset').length;
        const spread = $('the_spread');

        if (selection.id == 'plus_one') {
            if (deck_draw_num + spread_draw_num + 1 === this.cards_to_draw) {
                $('plus_one').style.display = 'none';
                spread.querySelectorAll('.asset').forEach(ele => {
                    if (!ele.classList.contains('selected_asset')) {
                        ele.classList.remove('cursor', 'selectable');
                    }
                });
            }
            if ($('minus_one').style.display === 'none') {
                $('minus_one').style.display = '';
            }
            if (!deck_classes.contains('draw')) {
                deck_classes.add('draw', '1');
                dojo.place('<span id="draw_num">1</span>', 'asset_deck');
            } else {
                deck_classes.remove(deck_draw_str);
                deck_classes.add(`${deck_draw_num+1}`);
                $('draw_num').innerHTML = `${deck_draw_num+1}`;
            }
            deck_draw_num++;

        } else if (selection.id == 'minus_one') {
            if (deck_draw_num + spread_draw_num - 1 <= this.cards_to_draw) {
                $('plus_one').style.display = '';
                spread.querySelectorAll('.asset').forEach(ele => {
                    if (!ele.classList.contains('selectable')) {
                        ele.classList.add('cursor', 'selectable');
                    }
                });
            }
            if (deck_draw_num - 1 === 0) {
                $('minus_one').style.display = 'none';
            }
            if (deck_classes.contains('1')) {
                deck_classes.remove('draw', '1');
                dojo.destroy('draw_num');
            } else if (deck_classes.contains('draw')) {
                deck_classes.remove(deck_draw_str);
                deck_classes.add(`${deck_draw_num-1}`);
                $('draw_num').innerHTML = `${deck_draw_num-1}`;
            }
            deck_draw_num--;

        } else {
            const asset_card = evt.currentTarget;
            if (asset_card.classList.contains('selected_asset')) { 
                asset_card.classList.remove('selected_asset');
                spread_draw_num--;
                if (deck_draw_num + spread_draw_num <= this.cards_to_draw) {
                    if ($('plus_one')) { $('plus_one').style.display = ''; }
                    spread.querySelectorAll('.asset').forEach(ele => {
                        if (!ele.classList.contains('selectable')) {
                            ele.classList.add('cursor', 'selectable');
                        }
                    });
                }
            }
            else { 
                asset_card.classList.add('selected_asset');
                spread_draw_num++;
                if (deck_draw_num + spread_draw_num === this.cards_to_draw) {
                    if ($('plus_one')) { $('plus_one').style.display = 'none'; }
                    spread.querySelectorAll('.asset').forEach(ele => {
                        if (!ele.classList.contains('selected_asset')) {
                            ele.classList.remove('cursor', 'selectable');
                        }
                    });
                }
            }
        }

        const draw_counter = $('draw_counter');
        draw_counter.innerHTML = `${deck_draw_num + spread_draw_num}/${this.cards_to_draw}`;

        if ((deck_draw_num + spread_draw_num === this.cards_to_draw) && $('confirm_button').classList.contains('disabled')) { 
            $('confirm_button').classList.remove('disabled');
            draw_counter.style.color = 'blue';
        } else if ((deck_draw_num + spread_draw_num != this.cards_to_draw) && !$('confirm_button').classList.contains('disabled')) {
            $('confirm_button').classList.add('disabled');
            draw_counter.style.color = '';
        }
    }

    // the draw's Confirm
    onConfirmAssets(evt) {
        dojo.stopEvent(evt);

        const spread_to_draw = [];
        const spread_slots = [];
        dojo.query('.selected_asset').forEach(ele => {
            const asset_id = ele.id.slice(-3).replace(/^\D+/g, '');
            spread_to_draw.push(asset_id);
            const slot = ele.parentElement.id.slice(-1);
            spread_slots.push(slot);
        });

        const draw_counter = $('draw_counter');
        if (draw_counter) { draw_counter.remove(); }

        const deck_classes = $('asset_deck').classList;
        const deck_to_draw = Number(deck_classes[deck_classes.length - 1]) || 0;

        this.bga.actions.performAction('actConfirmAssets', {
            spread_assets : spread_to_draw,
            spread_slots : spread_slots,
            deck_assets : deck_to_draw,
            simul_climb : false
        });
    }
}
