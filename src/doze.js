// Rıza Dayı nods off in the chair. Asleep he sits as still as you like, but sooner or later he snorts and jerks awake: lift the blade when he does,
// or wake him gently first. No picture here: tools/test-doze.mjs.
export const DOZE = { first: 6, sleep: 8, more: 3, again: 13, snore: 3.2, stir: 1.4 }; // seconds: until he first nods off, asleep (plus up to `more`), awake again, between snores, the warning
export class Doze {
  constructor(rnd = Math.random) { this.rnd = rnd; this.state = 'awake'; this.t = DOZE.first; this.next = 0; }
  get asleep() { return this.state !== 'awake'; }
  // events: 'nod' | 'snore' | 'stir' | 'jerk'
  step(dt) {
    const out = []; this.t -= dt;
    if (this.state === 'awake') { if (this.t <= 0) { this.state = 'asleep'; this.t = DOZE.sleep + this.rnd() * DOZE.more; this.next = 2.4; out.push('nod'); } }
    else if (this.state === 'asleep') { if ((this.next -= dt) <= 0) { this.next = DOZE.snore; out.push('snore'); } if (this.t <= 0) { this.state = 'stir'; this.t = DOZE.stir; out.push('stir'); } }
    else if (this.t <= 0) { this._up(); out.push('jerk'); }
    return out;
  }
  _up() { this.state = 'awake'; this.t = DOZE.again + this.rnd() * 5; }
  wake() { if (!this.asleep) return false; this._up(); return true; }
}
