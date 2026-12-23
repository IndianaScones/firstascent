// The client model (P5.3 gate 2; DECISIONS.md, "P5.3: …", G2-2; MIGRATION_PLAN.md §3.2, Phase P5): the client state
// that only the model writes. The rule: a field enters the model only when every write to it goes through the model.
// It holds The Spread (setup and the draw change it), the hand counts (Utils.handCount writes them), since P5.4 gate 2
// how many cards each Portaledge stack holds (every handler whose payload carries portaledge_counts writes them) and,
// since P5.5, the board: each player's climbed hexes, ropes and position (a climb and a bail write them), the Asset
// tokens on the Pitches, and whether the Headwall is revealed.
//  - The setters also write the gamedatas copies (gamedatas.spread, gamedatas.hand_count, gamedatas.portaledge_counts,
//    gamedatas.pitch_tracker, gamedatas.ropes, gamedatas.positions, gamedatas.pitch_asset_tokens,
//    gamedatas.headwall_revealed), so the model is their only writer and their readers don't change.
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
        this.pitch_tracker = {};
        this.ropes = {};
        this.positions = {};
        this.pitch_asset_tokens = {};
        this.headwall_revealed = false;
    }

    // from setup, before the components' setup
    load(gamedatas) {
        this.spread = structuredClone(gamedatas.spread);
        this.hand_count = structuredClone(gamedatas.hand_count);
        this.portaledge_counts = structuredClone(gamedatas.portaledge_counts);
        this.pitch_tracker = structuredClone(gamedatas.pitch_tracker);
        this.ropes = structuredClone(gamedatas.ropes);
        this.positions = structuredClone(gamedatas.positions);
        this.pitch_asset_tokens = structuredClone(gamedatas.pitch_asset_tokens);
        this.headwall_revealed = gamedatas.headwall_revealed;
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

    // the hexes a player has climbed, in order, after a leading '0'
    getPitchTracker(player_id) {
        return this.pitch_tracker[player_id];
    }

    // a player's ropes in climbing order, one record per climb (Model/Board.php, ropes)
    getRopes(player_id) {
        return this.ropes[player_id];
    }

    // the hex a player's climber stands on, '0' off the board
    getPosition(player_id) {
        return this.positions[player_id];
    }

    // what a climb or a bail changes: the payloads' climber, { pitch_tracker, ropes, position }
    setClimber(player_id, climber) {
        const { pitch_tracker, ropes, position } = structuredClone(climber);
        this.pitch_tracker[player_id] = pitch_tracker;
        this.ropes[player_id] = ropes;
        this.positions[player_id] = position;
        this.game.gamedatas.pitch_tracker[player_id] = climber.pitch_tracker;
        this.game.gamedatas.ropes[player_id] = climber.ropes;
        this.game.gamedatas.positions[player_id] = climber.position;
    }

    // the Asset tokens a Climbing Card put on the Pitches: pitch id => types, in the order they were added
    getPitchTokens(pitch_id) {
        return this.pitch_asset_tokens[pitch_id] ?? [];
    }

    setPitchTokens(pitch_asset_tokens) {
        this.pitch_asset_tokens = structuredClone(pitch_asset_tokens);
        this.game.gamedatas.pitch_asset_tokens = pitch_asset_tokens;
    }

    isHeadwallRevealed() {
        return this.headwall_revealed;
    }

    setHeadwallRevealed(headwall_revealed) {
        this.headwall_revealed = headwall_revealed;
        this.game.gamedatas.headwall_revealed = headwall_revealed;
    }
}
