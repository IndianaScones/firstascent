// The Risk Die (P5.6 gate 2; MIGRATION_PLAN.md §3.2, Phase P5): the roll, the die that stays on the page while the player
// decides how to pay it (faces 2 and 3 after a Risk It: riskSummitBeta), and its retract. One instance, made in Game's
// constructor, kept as this.riskDie. The page's scroll listener, which keeps the die in view, stays in Game.setup.
//  - show() draws the settled die: after a page load, and in a tab that doesn't animate.
// $, dojo and _ are globals, as in Utils.js.
const FACES = { 1: 'risk_checkmark', 2: 'risk_cards', 3: 'risk_card_and_psych' };

export class RiskDie {
    constructor(game) {
        this.game = game;
    }

    // setup's part: a die that was rolled and not yet paid
    setup(gamedatas) {
        if (gamedatas.riskSummitBetaFace) { this.show(gamedatas.riskSummitBetaFace); }
    }

    placeFace(face, extra_class = '') {
        const die_face = dojo.place(`<div id="die_face_${face}" class="risk_face ${FACES[face]}${extra_class}"></div>`, 'die_wrapper');
        die_face.style.transform = 'none';
        return die_face;
    }

    show(face) {
        const die_wrapper = $('die_wrapper');
        die_wrapper.style.display = 'block';
        die_wrapper.style.marginRight = '-51.2vmin';
        $('risk_die').style.display = 'none';
        this.placeFace(face);
    }

    // stays: the die stays on the page if it has to be paid
    async roll(face, stays) {
        const paid = stays && [2, 3].includes(face);
        if (!this.game.utils.shouldAnimate()) {
            if (paid) { this.show(face); }
            return;
        }
        const risk_die = $('risk_die');
        const die_wrapper = $('die_wrapper');

        die_wrapper.style.display = 'block';
        this.game.utils.animationPromise(die_wrapper, 'roll_die_wrapper', 'anim', null, false, false); // not awaited: with the roll
        const die_face = this.placeFace(face, ' risk_face_reveal');

        await this.game.utils.animationPromise(risk_die, 'roll_die', 'anim', {
            after: () => { risk_die.style.display = 'none'; }
        }, false, true);

        if (!paid) {
            await new Promise(resolve => setTimeout(resolve, 1500));
            await this.game.utils.animationPromise(die_wrapper, 'remove_die', 'anim', null, false, true);
            die_face.remove();
            die_wrapper.style.display = '';
            die_wrapper.classList.remove('roll_die_wrapper');
            risk_die.style.display = '';
        }
    }

    async retract() {
        const die_wrapper = $('die_wrapper');
        const die_face = die_wrapper.lastElementChild;

        if (this.game.utils.shouldAnimate()) {
            await this.game.utils.animationPromise(die_wrapper, 'remove_die', 'anim', null, false, true);
            die_wrapper.classList.remove('roll_die_wrapper');
            die_wrapper.style = '';
        }

        else { die_wrapper.style.marginRight = '-77.8vmin'; }

        die_face.remove();
        die_wrapper.style.display = '';
        $('risk_die').style.display = '';
    }
}
