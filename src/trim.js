// The rules of the haircut, without any picture (tools/test-trim.mjs). The points are the roots of the overgrown locks: clippers take the sides, scissors the top.
// Same words as in shave.js: `sore` is how crooked it got, a `nick` is a notch cut into the hair because he moved or the hand flew.
export const CLIP = { half: 1.9, reach: 2.4 }, SNIP = { r: 2.3, every: 0.15, bite: 0.62 }; // cm; seconds between two snips; how much of a lock one snip takes
export const HASTE = 58, FAST = 112, JOLT = 5; const PAUSE = 1.1, DONE = 0.12;
export class Trim {
  // zone 1 is the top; seen: only places the barber can get at count, the back follows by itself
  constructor({ n, pos, mid, zone, seen }) { Object.assign(this, { n, pos, mid: mid || pos, zone }); this.seen = seen || new Uint8Array(n).fill(1); this.len = new Float32Array(n).fill(1); this.irr = new Float32Array(n); this.felt = new Uint16Array(n); this.pass = 1; this.nicks = []; this.t = 0; this.last = -9; this.wait = 0; this.count = [0, 0]; for (let i = 0; i < n; i++) if (this.seen[i]) this.count[zone[i]]++; }
  // how far a place is from a lock: from its root or from where it hangs
  far(i, x, y, z) { const o = i * 3, P = this.pos, M = this.mid; return Math.sqrt(Math.min((P[o] - x) ** 2 + (P[o + 1] - y) ** 2 + (P[o + 2] - z) ** 2, (M[o] - x) ** 2 + (M[o + 1] - y) ** 2 + (M[o + 2] - z) ** 2)); }
  begin() { this.pass++; this.wait = 0; }
  // clippers from a to b: everything under the comb comes off at once
  clip(a, b, edge, dt, jolt = 0, speed = null) {
    const r = { cut: [], skin: 0, haste: 0, nick: null }, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz), v = speed ?? len / Math.max(dt, 1e-3), d = len > 1e-5 ? [dx / len, dy / len, dz / len] : [0, 1, 0], hurry = Math.max(0, Math.min(1, (v - HASTE) / (FAST - HASTE))); this.t += dt;
    for (let i = 0; i < this.n; i++) { if (this.len[i] <= DONE || this.zone[i]) continue; const o = i * 3; if (![this.pos, this.mid].some((P) => { const x = P[o] - a[0], y = P[o + 1] - a[1], z = P[o + 2] - a[2], s = x * d[0] + y * d[1] + z * d[2]; if (s < -0.9 || s > len + 0.9) return false; const e = x * edge[0] + y * edge[1] + z * edge[2]; return Math.abs(e) <= CLIP.half && x * x + y * y + z * z - s * s - e * e <= CLIP.reach ** 2; })) continue; r.skin++; this._cut(i, 1, hurry, r); }
    this._harm(r, b, jolt, v); return r;
  }
  // scissors at c: closed `every` so often, each time taking part of the locks around it
  snip(c, dt, jolt = 0, speed = 0) {
    const r = { cut: [], skin: 0, haste: 0, nick: null, snip: false }, hurry = Math.max(0, Math.min(1, (speed - HASTE) / (FAST - HASTE))); this.t += dt; if ((this.wait -= dt) > 0) return r; this.wait = SNIP.every; r.snip = true;
    for (let i = 0; i < this.n; i++) { if (this.len[i] <= DONE) continue; const d = this.far(i, c[0], c[1], c[2]); if (d > SNIP.r) continue; r.skin++; this._cut(i, SNIP.bite * (1.25 - 0.4 * d / SNIP.r), hurry, r); }
    this._harm(r, c, jolt, speed); return r;
  }
  _cut(i, bite, hurry, r) { const was = this.len[i]; this.len[i] = was - bite < DONE ? 0 : was - bite; r.cut.push([i, was - this.len[i]]); if (hurry && this.felt[i] !== this.pass) { r.haste++; this.irr[i] = Math.min(1, this.irr[i] + hurry * 0.5); } this.felt[i] = this.pass; }
  _harm(r, at, jolt, v) { const why = jolt > JOLT ? 'moved' : v > FAST && r.skin > 3 ? 'fast' : null; if (!why || !r.skin || this.t - this.last < PAUSE) return; this.last = this.t; r.nick = { at: [...at], why }; this.nicks.push(r.nick); }
  open(i, sides) { return !!this.seen[i] && this.len[i] > DONE && (!sides || this.zone[i] === 0); }
  share(zone) { let n = 0; for (let i = 0; i < this.n; i++) if (this.seen[i] && this.zone[i] === zone && this.len[i] <= DONE) n++; return this.count[zone] ? n / this.count[zone] : 1; }
  // out of reach: falls in step with the rest. Gives the locks that went
  trail(all = false) { const s = [this.share(0), this.share(1)], out = []; for (let i = 0; i < this.n; i++) if (this.len[i] > 0 && (all || (!this.seen[i] && s[this.zone[i]] > 0.1 + 0.8 * ((i * 0.618) % 1)))) { this.len[i] = 0; out.push(i); } return out; }
  // what is still long around a place: [sides, top]
  around(c, r = 2) { const n = [0, 0]; for (let i = 0; i < this.n; i++) { if (this.len[i] > DONE && this.far(i, c.x, c.y, c.z) < r) n[this.zone[i]]++; } return n; }
  near(c) { let m = 1e9; for (let i = 0; i < this.n; i++) { if (!this.seen[i]) continue; m = Math.min(m, this.far(i, c.x, c.y, c.z)); } return m; }
  // the last strays of a zone fall by themselves
  tidy(zone) { const out = []; for (let i = 0; i < this.n; i++) if (this.zone[i] === zone && this.len[i] > 0) { if (this.seen[i]) out.push([i, this.len[i]]); this.len[i] = 0; } return out; }
  // a notch takes everything with it
  bald(c, r = 1.7) { const out = []; for (let i = 0; i < this.n; i++) { const o = i * 3; if (this.len[i] > 0 && Math.hypot(this.pos[o] - c.x, this.pos[o + 1] - c.y, this.pos[o + 2] - c.z) < r) { this.len[i] = 0; out.push(i); } } return out; }
  score() { let done = 0, all = 0, irr = 0; for (let i = 0; i < this.n; i++) { if (!this.seen[i]) continue; all++; if (this.len[i] <= DONE) done++; irr += this.irr[i]; } return { clean: done / all, sore: irr / all, nicks: this.nicks.length }; }
}
