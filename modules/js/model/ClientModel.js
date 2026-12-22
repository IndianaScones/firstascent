// The client model (P5.3 gate 2; DECISIONS.md, "P5.3: …", G2-2; MIGRATION_PLAN.md §3.2, Phase P5): the client state
// that only the model writes. The rule: a field enters the model only when every write to it goes through the model.
// It holds The Spread (setup and the draw change it), the hand counts (Utils.handCount writes them) and, since P5.4
// gate 2, how many cards each Portaledge stack holds (every handler whose payload carries portaledge_counts writes them).
//  - The setters also write the gamedatas copies (gamedatas.spread, gamedatas.hand_count, gamedatas.portaledge_counts),
//    so the model is their only writer and their readers don't change.
//  - A setter doesn't touch the page: components/Portaledge.js' renderStacks shows the stacks at the end of a draw.
//  - load() copies, so a write to gamedatas outside the model can't change the model; an undo re-runs setup, which
//    calls load() again.
// One instance, made in Game's constructor, kept as this.model.
export class ClientModel {
    constructor(game) {
        this.game = game;
        this.spread = {};
        this.hand_count = {};
        this.portaledge_counts = {};
    }

    // from setup, before the components' setup
    load(gamedatas) {
        this.spread = structuredClone(gamedatas.spread);
        this.hand_count = structuredClone(gamedatas.hand_count);
        this.portaledge_counts = structuredClone(gamedatas.portaledge_counts);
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

    // the cards left in each Portaledge stack: { gear, face, crack, slab }
    getPortaledgeCounts() {
        return this.portaledge_counts;
    }

    setPortaledgeCounts(portaledge_counts) {
        this.portaledge_counts = structuredClone(portaledge_counts);
        this.game.gamedatas.portaledge_counts = portaledge_counts;
    }
}
