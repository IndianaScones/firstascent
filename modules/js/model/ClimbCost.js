// What a Pitch costs the current player (P5.6 gate 2; DECISIONS.md, "P5.6: …", G2-4; MIGRATION_PLAN.md §3.2): the client's
// copy of the rules of Rules\ClimbCost (modules/php/Rules/ClimbCost.php), without the page and without the game.
//  - fewestMissing: the server's fewestMissing, the same result for the same holdings (misc/tests/climbing.php --json writes
//    the server's cases). It decides between "Climb" and "Risk it" (R-19).
//  - coverage: which icon each token and each Asset laid covers, and which icons the player can't cover (the red borders).
// The server checks every payment itself: a difference shows a wrong button, never an illegal climb.
//
//  - A cost: { requirements: the seven types, ignore, buff }, from climbOrRest's args.
//  - Holdings: { cards, tokens (the Permanent Asset tokens): { gear, face, crack, slab }, water, psych }.
//  - Summit Beta tokens by type arg: '2' Borrowed Rack, '3' Jumar, '5' Extra Water, '8' Guidebook.
//  - pitch_gear: the Pitch's own Gear, which Borrowed Rack covers for the Free Soloist (his cost has it in any_skill).
export const TYPES = ['gear', 'face', 'crack', 'slab', 'any_skill', 'water', 'psych'];
const SKILLS = ['face', 'crack', 'slab', 'any_skill'];

// the ability that changes one icon: the types it can change, and what the icon becomes (null: it is gone)
const ABILITIES = {
    3: { from: ['face', 'crack', 'slab', 'any_skill', 'water', 'psych'], to: 'gear' }, // The Dirtbag
    5: { from: ['gear', 'face', 'crack', 'slab', 'any_skill', 'water'], to: 'psych' }, // The Overstoker
    9: { from: SKILLS, to: null, below_the_ledge: true }, // Crag Mama
    11: { from: ['face', 'crack', 'slab'], to: 'any_skill' }, // Bionic Woman
};

export function abilityOf(character, below_the_ledge) {
    const ability = ABILITIES[character];
    return ability && (below_the_ledge || !ability.below_the_ledge) ? ability : null;
}

const sum = way => Object.values(way).reduce((total, num) => total + num, 0);

function distinct(ways) {
    return [...new Map(ways.map(way => [Object.values(way).join(), way])).values()];
}

// the ways with one Asset less, for each of the types that the way has, or with one of `to` in its place
function change(way, types, to = null) {
    return types.filter(type => way[type] > 0).map(type => {
        const changed = { ...way };
        changed[type]--;
        if (to) { changed[to]++; }
        return changed;
    });
}

// Every legal way to climb, as what is left to cover: the seven types, and two that only a Card covers (R-36), gear_card and
// skill_card. Exactly ignore + buff Assets less, then at most one use of the ability.
function legalWays(cost, character, below_the_ledge) {
    let ways = [{ ...Object.fromEntries(TYPES.map(type => [type, cost.requirements[type]])), gear_card: 0, skill_card: 0 }];
    for (let i = 1; i <= cost.ignore + cost.buff; i++) {
        ways = distinct(ways.flatMap(way => sum(way) > 0 ? change(way, TYPES) : [way]));
    }
    const ability = abilityOf(character, below_the_ledge);
    if (!ability) { return ways; }
    const to = { gear: 'gear_card', any_skill: 'skill_card' }[ability.to] ?? ability.to;
    return distinct(ways.flatMap(way => [way, ...change(way, ability.from, to)]));
}

// what a way still needs once the Summit Beta tokens cover their part; Guidebook may cover any of its Skills, or nothing
function afterSummitBetas(way, character, pitch_gear, summit_betas) {
    const needs = { ...way };
    if (summit_betas.includes('2')) {
        needs.gear = 0;
        if (character === '2') { needs.any_skill = Math.max(0, needs.any_skill - pitch_gear); }
    }
    if (character === '7') { // Bold Brit's Gear is a Card
        needs.gear_card += needs.gear;
        needs.gear = 0;
    }
    if (summit_betas.includes('3')) { for (const type of [...SKILLS, 'skill_card']) { needs[type] = 0; } }
    if (summit_betas.includes('5')) { needs.water = 0; }
    return summit_betas.includes('8') ? [needs, ...change(needs, SKILLS)] : [needs];
}

// the Assets missing when the player uses everything held where it covers the most
function missing(needs, { cards, tokens, water, psych }) {
    const over = (a, b) => Math.max(0, a - b);
    let total = over(needs.water, water) + over(needs.psych, psych)
        + over(needs.gear_card, cards.gear) + over(needs.gear, over(cards.gear, needs.gear_card) + tokens.gear);
    let cards_left = 0;
    let tokens_left = 0;
    for (const type of ['face', 'crack', 'slab']) { // the tokens before the Cards: a substitute takes only a Card
        const by_cards = over(needs[type], tokens[type]);
        total += over(by_cards, cards[type]);
        cards_left += over(cards[type], by_cards);
        tokens_left += over(tokens[type], needs[type]);
    }
    const substitute = Math.min(needs.skill_card, cards_left);
    return total + needs.skill_card - substitute + over(needs.any_skill, cards_left - substitute + tokens_left);
}

// The fewest Assets the player lacks, over every legal way, with everything held and only the given Summit Beta tokens
export function fewestMissing({ cost, pitch_gear, character, below_the_ledge, held, summit_betas }) {
    const needs = distinct(legalWays(cost, character, below_the_ledge)
        .flatMap(way => afterSummitBetas(way, character, pitch_gear, summit_betas)));
    return Math.min(...needs.map(need => missing(need, held)));
}

// ---- the icons ----

// whether an Asset can pay for an icon. asset: { kind: 'card', 'token' or 'supply', type }; icon: { type, substitute }
function pays(asset, icon, character) {
    if (asset.kind === 'supply') { return asset.type === icon.type; }
    if (asset.kind === 'token' && (icon.substitute || (character === '7' && icon.type === 'gear'))) { return false; } // R-36
    return asset.type === icon.type || (icon.type === 'any_skill' && asset.type !== 'gear');
}

// Gives `item` one of its choices (indexes, the best first). A choice already taken is free again if the item that has it can
// move to another. taken: choice -> item. False: impossible without taking one away from the others.
function place(item, choices, taken, tried = new Set()) {
    const free = choices(item).find(choice => !taken.has(choice) && !tried.has(choice));
    if (free !== undefined) { taken.set(free, item); return true; }
    for (const choice of choices(item)) {
        if (tried.has(choice)) { continue; }
        tried.add(choice);
        if (place(taken.get(choice), choices, taken, tried)) { taken.set(choice, item); return true; }
    }
    return false;
}

// What covers each icon. All results hold indexes of `icons` or of `laid`.
//  - icons: [{ type, substitute }], those still due, in the bar's order; laid: [{ kind: 'card' or 'token', type }], in the
//    order they were clicked; guidebook: Guidebook's Skill, or null; risked: the icon Phil risks, or null.
//  - by_token: the icons a Summit Beta token covers; guidebook_unneeded: Guidebook's Skill covers none.
//  - red: the icons nothing held is left for, and Phil's risked one.
//  - paid: the icons a laid Asset pays for; unneeded: the laid Assets that pay for none. A laid Asset never pays for a red
//    icon: all that is held covers no more icons than the ones that aren't red, so there is always one of those for it.
export function coverage({ icons, character, pitch_gear, summit_betas, guidebook, held, laid, risked }) {
    const indexes = icons.map((_icon, i) => i);
    const by_token = new Set();
    if (summit_betas.includes('2')) {
        const covered = character === '2' ? indexes.filter(i => icons[i].type === 'any_skill').slice(0, pitch_gear)
            : indexes.filter(i => icons[i].type === 'gear' && !icons[i].substitute);
        covered.forEach(i => by_token.add(i));
    }
    if (summit_betas.includes('3')) { indexes.filter(i => SKILLS.includes(icons[i].type)).forEach(i => by_token.add(i)); }
    if (summit_betas.includes('5')) { indexes.filter(i => icons[i].type === 'water').forEach(i => by_token.add(i)); }
    let guidebook_unneeded = false;
    if (summit_betas.includes('8') && guidebook) {
        const last = type => indexes.findLast(i => icons[i].type === type && !icons[i].substitute && !by_token.has(i));
        const covered = last(guidebook) ?? last('any_skill');
        if (covered === undefined) { guidebook_unneeded = true; }
        else { by_token.add(covered); }
    }

    const assets = [];
    for (const [kind, counts] of [['token', held.tokens], ['card', held.cards], ['supply', { water: held.water, psych: held.psych }]]) {
        for (const [type, num] of Object.entries(counts)) { for (let i = 0; i < num; i++) { assets.push({ kind, type }); } }
    }
    const red = new Set();
    const used = new Map();
    const payers = i => [...assets.keys()].filter(a => pays(assets[a], icons[i], character));
    for (const i of indexes) {
        if (by_token.has(i)) { continue; }
        if (i === risked || !place(i, payers, used)) { red.add(i); }
    }

    const due = indexes.filter(i => !by_token.has(i) && !red.has(i));
    const paid = new Map();
    const unneeded = [];
    const payable = l => {
        const possible = due.filter(i => pays(laid[l], icons[i], character));
        return [...possible.filter(i => icons[i].type === laid[l].type), ...possible.filter(i => icons[i].type !== laid[l].type)];
    };
    laid.forEach((_asset, l) => { if (!place(l, payable, paid)) { unneeded.push(l); } });

    return { by_token, guidebook_unneeded, red, paid: new Set(paid.keys()), unneeded };
}
