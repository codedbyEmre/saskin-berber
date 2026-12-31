// The rules of what frames the shave, without any picture (tested in tools/test-ritual.mjs): the hot towel before, the ear flame and the cologne after.
// All three follow one rule for the player: hold. Only the flame punishes holding too long.
export const TOWEL = 1.8, FLAME = { reach: 1.35, dose: 0.05, warm: 1.1, cool: 0.7, hot: 0.55, rest: 1.1, done: 0.88 }, COLOGNE = { pour: 0.55, pats: 4, every: 0.27, gap: 0.12, after: 0.55 };

export class Towel {
  constructor() { this.t = 0; this.on = false; }
  get progress() { return Math.min(1, this.t / TOWEL); }
  // once it lies on the face it goes on warming by itself, only slower
  step(dt, down) { if (down) this.on = true; if (this.on) this.t += dt * (down ? 1 : 0.45); return { done: this.t >= TOWEL }; }
}

// hairs: { n, pos (resting head, cm), ear: 0 left | 1 right }. Heat gathers wherever the flame stands still: 0, 1 the ears, 2 the rest of the face
export class Flame {
  constructor(hairs) { this.h = hairs; this.dose = new Float32Array(hairs.n); this.gone = new Uint8Array(hairs.n); this.heat = [0, 0, 0]; this.pause = 0; this.burns = 0; this.count = [0, 0]; for (let i = 0; i < hairs.n; i++) this.count[hairs.ear[i]]++; }
  share(ear) { let k = 0; for (let i = 0; i < this.h.n; i++) if (this.h.ear[i] === ear && this.gone[i]) k++; return this.count[ear] ? k / this.count[ear] : 1; }
  // the ear that still has something to do, the one we are at first
  next(at = 0) { return this.share(at) < FLAME.done ? at : this.share(1 - at) < FLAME.done ? 1 - at : -1; }
  get progress() { return Math.min(1, (Math.min(1, this.share(0) / FLAME.done) + Math.min(1, this.share(1) / FLAME.done)) / 2); }
  // the flame goes from a to b in dt seconds; both null when it is away from the skin. zone: 0, 1 or 2 as above
  step(dt, a, b, zone = 2) {
    const r = { lit: [], hot: 0, burn: false, zone }, { pos, n } = this.h; this.pause = Math.max(0, this.pause - dt);
    for (let z = 0; z < 3; z++) this.heat[z] = b && z === zone && !this.pause ? this.heat[z] + dt / FLAME.warm : Math.max(0, this.heat[z] - dt / FLAME.cool);
    if (b) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = dx * dx + dy * dy + dz * dz, long = 1 + Math.sqrt(L) / FLAME.reach; // a quick flick is short for every hair, but it is a flame
      for (let i = 0; i < n; i++) { if (this.gone[i]) continue; const o = i * 3, x = pos[o] - a[0], y = pos[o + 1] - a[1], z = pos[o + 2] - a[2], k = L ? Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / L)) : 0; if ((x - dx * k) ** 2 + (y - dy * k) ** 2 + (z - dz * k) ** 2 > FLAME.reach ** 2) continue; if ((this.dose[i] += dt * long) >= FLAME.dose) { this.gone[i] = 1; r.lit.push(i); } }
      if (this.heat[zone] >= 1) { this.heat[zone] = 0.35; this.pause = FLAME.rest; this.burns++; r.burn = true; } }
    r.hot = this.pause ? 0 : Math.max(0, (this.heat[zone] - FLAME.hot) / (1 - FLAME.hot)) * (b ? 1 : 0); return r;
  }
  // what is left of an ear once it counts as finished
  tidy(ear) { const l = []; for (let i = 0; i < this.h.n; i++) if (this.h.ear[i] === ear && !this.gone[i]) { this.gone[i] = 1; l.push(i); } return l; }
}

// First it runs into the palm, then clap, clap: by itself while held, or once for every touch
export class Cologne {
  constructor() { this.t = 0; this.at = 'wait'; this.n = 0; this.was = false; }
  get progress() { return this.at === 'wait' ? 0 : this.at === 'pour' ? 0.2 * this.t / COLOGNE.pour : Math.min(1, 0.2 + 0.8 * this.n / COLOGNE.pats); }
  step(dt, down) {
    const r = { pour: false, pat: 0, done: false }, fresh = down && !this.was; this.was = down; this.t += dt;
    if (this.at === 'wait') { if (down) { this.at = 'pour'; this.t = 0; r.pour = true; } }
    else if (this.at === 'pour') { if (this.t >= COLOGNE.pour) { this.at = 'pat'; this.t = COLOGNE.every; } }
    else if (this.n < COLOGNE.pats) { if ((down && this.t >= COLOGNE.every) || (fresh && this.t >= COLOGNE.gap) || this.t > COLOGNE.every * 3) { this.t = 0; r.pat = ++this.n; } }
    else r.done = this.t >= COLOGNE.after;
    return r;
  }
}
