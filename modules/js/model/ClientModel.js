// The client model (P5.3 gate 2; DECISIONS.md, "P5.3: …", G2-2; MIGRATION_PLAN.md §3.2, Phase P5): the client state
// that only the model writes. The rule: a field enters the model only when every write to it goes through the model.
// In P5.3 it holds The Spread (setup and the draw change it) and the hand counts (Utils.handCount writes them).
//  - The setters also write the gamedatas copies (gamedatas.spread, gamedatas.hand_count), so the model is their only
//    writer and their readers don't change in P5.3.
//  - load() copies, so a write to gamedatas outside the model can't change the model; an undo re-runs setup, which
//    calls load() again.
// One instance, made in Game's constructor, kept as this.model.
export class ClientModel {
    constructor(game) {
        this.game = game;
        this.spread = {};
        this.hand_count = {};
    }

    // from setup, before the components' setup
    load(gamedatas) {
        this.spread = structuredClone(gamedatas.spread);
        this.hand_count = structuredClone(gamedatas.hand_count);
    }

    // The Spread: getAllDatas' shape (and the draw's new_spread), one entry per slot: card_id, card_type_arg,
    // card_location_arg (the slot)
    getSpread() {
        return this.spread;
    }

    setSpread(spread) {
        this.spread = structuredClone(spread);
        this.game.gamedatas.spread = spread;
    }

    // the hand counts, by player id
    getHandCount(player_id) {
        return this.hand_count[player_id];
    }

    getHandCounts() {
        return this.hand_count;
    }

    setHandCount(player_id, hand_count) {
        this.hand_count[player_id] = hand_count;
        this.game.gamedatas.hand_count[player_id] = hand_count;
    }
}
