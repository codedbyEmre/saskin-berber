// The rules of the shave, without any picture, so they can be tested in Node (tools/test-rules.mjs). The beard is some 1,400 points on
// the face, each with its hair (1 full, 0 smooth), foam, irritation and the direction it grows in. Lengths are centimetres, time seconds.
export const BLADE = { half: 1.9, reach: 1.0 }, BRUSH = 2.6;
export const HASTE = 48, FAST = 95; // cm/s: above the first the skin reddens, above the second the blade is out of control
export const JOLT = 5;       // the skin moving faster than this under the blade means a nick
const REST = 0.14;           // what one pass with the grain leaves: smooth to the eye, not to the hand
const NICK_PAUSE = 1.1;

export class Shave {
  constructor(points) {
    this.p = points; const n = this.n = points.n;
    this.hair = new Float32Array(n).fill(1); this.foam = new Float32Array(n); this.irr = new Float32Array(n); this.soft = 1; this.nicks = []; this.t = 0; this.last = -9; this.load = 0;
    this.pass = 1; this.felt = new Uint16Array(n); // which stroke hurt a point last: one stroke hurts it once, however many frames it takes
  }

  // the blade is set down
  begin() { this.pass++; }

  // the brush: foam grows where it works, more when it keeps moving
  brush(c, amount) {
    const { pos } = this.p; let put = 0;
    for (let i = 0; i < this.n; i++) { const o = i * 3, d = Math.hypot(pos[o] - c[0], pos[o + 1] - c[1], pos[o + 2] - c[2]); if (d > BRUSH) continue; const was = this.foam[i]; this.foam[i] = Math.min(1, was + amount * (1 - (d / BRUSH) ** 2)); put += this.foam[i] - was; }
    return put;
  }

  // The blade moves from a to b in dt seconds; edge is the direction its cutting edge lies in, jolt how fast the skin itself moves,
  // speed how fast the hand moves (measured over a moment by the caller; from the step itself when left out).
  // Returns what happened: { cut, with (−1..1), dry, raw (dry with hair on it), pull, nick, skin }
  stroke(a, b, edge, dt, jolt = 0, speed = null) {
    const { pos, grain } = this.p, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz), r = { cut: 0, with: 0, dry: 0, raw: 0, pull: 0, nick: null, skin: 0, foam: 0, haste: 0 };
    this.t += dt; if (len < 1e-5) { if (jolt > JOLT) this._nick(r, b, 'moved'); return r; }
    const d = [dx / len, dy / len, dz / len], v = speed ?? len / Math.max(dt, 1e-3), dull = Math.max(0, this.load - 1) * 0.7, haste = Math.max(0, Math.min(1, (v - HASTE) / (FAST - HASTE)));
    for (let i = 0; i < this.n; i++) {
      const o = i * 3, x = pos[o] - a[0], y = pos[o + 1] - a[1], z = pos[o + 2] - a[2], along = x * d[0] + y * d[1] + z * d[2]; if (along < -0.12 || along > len + 0.12) continue;
      const side = x * edge[0] + y * edge[1] + z * edge[2]; if (Math.abs(side) > BLADE.half) continue; if (x * x + y * y + z * z - along * along - side * side > BLADE.reach * BLADE.reach) continue;
      const g = d[0] * grain[o] + d[1] * grain[o + 1] + d[2] * grain[o + 2], h = this.hair[i], wet = this.foam[i], fresh = this.felt[i] !== this.pass; r.skin++; r.with += g; this.felt[i] = this.pass;
      const to = g > 0.25 ? REST : g < -0.25 ? 0 : REST * 0.6, next = Math.max(Math.min(h, to), h - (h - to) * (1 - Math.min(0.85, dull)));
      if (h - next > 0.02 || h > REST + 0.02) { // hair in the way
        const pull = (g < -0.25 && h > 0.3 ? 0.16 : 0) + (h > 0.3 ? haste * 0.4 : 0); if (haste && h > 0.3) r.haste++; if (pull && fresh) { r.pull += pull; this.irr[i] += pull * (1.6 - 0.6 * this.soft); }
      }
      if (wet < 0.25 && fresh) { r.dry++; if (h > 0.3) r.raw++; this.irr[i] += h > 0.3 ? 0.35 : 0.03; }
      this.irr[i] = Math.min(1, this.irr[i]); r.cut += h - next; r.foam += wet; this.hair[i] = next; this.foam[i] = 0;
    }
    if (r.skin) { r.with /= r.skin; this.load += r.foam / 700; }
    if (jolt > JOLT) this._nick(r, b, 'moved'); else if (v > FAST && r.cut > 0.5) this._nick(r, b, 'fast');
    return r;
  }

  _nick(r, at, why) { if (this.t - this.last < NICK_PAUSE) return; this.last = this.t; r.nick = { at: [...at], why }; this.nicks.push(r.nick); }
  wipe() { this.load = 0; }
  // what one place needs: { hair: share still standing, foam: share of that under foam }
  around(c, r = 1.7) { const { pos } = this.p; let n = 0, h = 0, f = 0; for (let i = 0; i < this.n; i++) { const o = i * 3; if ((pos[o] - c.x) ** 2 + (pos[o + 1] - c.y) ** 2 + (pos[o + 2] - c.z) ** 2 > r * r) continue; n++; if (this.hair[i] > 0.2) { h++; if (this.foam[i] > 0.25) f++; } } return { hair: n ? h / n : 0, foam: h ? f / h : 1 }; }
  // is there still something to do at point i? first foam, then the blade
  open(i, foaming) { return this.hair[i] > 0.2 && (!foaming || this.foam[i] <= 0.25); }
  get foamed() { let n = 0; for (let i = 0; i < this.n; i++) if (!this.open(i, true)) n++; return n / this.n; }

  // 0..1 shares over the beard that is still to go
  score() {
    let done = 0, smooth = 0, irr = 0, foam = 0; for (let i = 0; i < this.n; i++) { if (this.hair[i] <= REST + 0.02) done++; if (this.hair[i] < 0.03) smooth++; irr += this.irr[i]; if (this.foam[i] > 0.25) foam++; }
    const n = this.n, clean = done / n, sore = irr / n; return { clean, smooth: smooth / n, sore, foam: foam / n, nicks: this.nicks.length, stars: Math.max(0, Math.min(5, clean * 5 - sore * 6 - this.nicks.length * 0.5)) };
  }
}
