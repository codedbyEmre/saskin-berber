// Plays the shaving rules without a picture: node tools/test-rules.mjs
import { readFileSync } from 'fs';
import assert from 'assert';
import { Shave, BLADE } from '../src/shave.js';
const D = 'public/assets/head/', info = JSON.parse(readFileSync(D + 'head.json')), b = readFileSync(D + 'head.bin'), bin = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), get = (T, [o, n]) => new T(bin, o, n);
const S = get(Uint16Array, info.parts.skin.index), tri = get(Uint16Array, info.points.tri), bary = get(Uint8Array, info.points.bary), P = get(Int16Array, info.faces.trial.pos), G = get(Int8Array, info.grain), reg = get(Uint8Array, info.region), n = tri.length;
const pts = { n, pos: new Float32Array(n * 3), grain: new Float32Array(n * 3), region: new Uint8Array(n) };
for (let i = 0; i < n; i++) { const [a, c, e] = [0, 1, 2].map((k) => S[tri[i] * 3 + k] * 3), u = bary[i * 2] / 255, v = bary[i * 2 + 1] / 255; for (let k = 0; k < 3; k++) { pts.pos[i * 3 + k] = (P[a + k] * (1 - u - v) + P[c + k] * u + P[e + k] * v) / 1000; pts.grain[i * 3 + k] = G[a + k] / 127; } pts.region[i] = reg[S[tri[i] * 3]]; }
const at = (i) => [...pts.pos.slice(i * 3, i * 3 + 3)], gr = (i) => [...pts.grain.slice(i * 3, i * 3 + 3)], cross = (a, b) => { const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1; return c.map((x) => x / l); };
const lather = (s) => { for (let r = 0; r < 4; r++) for (let i = 0; i < n; i += 5) s.brush(at(i), 0.5); };
// a short stroke, several frames long, through point i, along (1) or against (-1) the hair
const pull = (s, i, dir, { speed = 12, jolt = 0, frames = 6 } = {}) => { const p = at(i), g = gr(i), m = Math.hypot(p[0], p[2]) || 1, out = [p[0] / m, 0, p[2] / m], e = cross(g, out), L = 0.7; s.begin(); const q = (f) => p.map((x, k) => x + g[k] * dir * L * (f * 2 / frames - 1)); let cut = 0; for (let f = 0; f < frames; f++) cut += s.stroke(q(f), q(f + 1), e, L * 2 / speed / frames, jolt).cut; return { cut }; };
const pass = (s, dir, o) => { const goal = dir > 0 ? 0.17 : 0.02; for (let i = 0; i < n; i++) if (s.hair[i] > goal) { pull(s, i, dir, o); s.wipe(); } }; // like a player: only where something is left
const tests = {
  'the points cover both sides alike': () => { const c = info.regions.map((_, r) => pts.region.filter((x) => x === r).length); assert(c.every((x) => x > 25), c.join()); assert(Math.abs(c[0] - c[3]) < c[0] * 0.15); },
  'foam and one pass with the grain: clean, not yet smooth, not sore': () => { const s = new Shave(pts); lather(s); assert(s.score().foam > 0.98); pass(s, 1); const r = s.score(); assert(r.clean > 0.98, 'clean ' + r.clean); assert(r.smooth < 0.2, 'smooth ' + r.smooth); assert(r.sore < 0.08, 'sore ' + r.sore); assert.equal(r.nicks, 0); assert(r.stars > 4.4, 'stars ' + r.stars); },
  'perdah after foaming again makes it smooth': () => { const s = new Shave(pts); lather(s); pass(s, 1); const one = s.score().smooth; lather(s); pass(s, -1); const r = s.score(); assert(r.smooth > 0.9 && r.smooth > one, 'smooth ' + r.smooth); assert(r.sore < 0.15, 'sore ' + r.sore); },
  'against the grain first pulls': () => { const s = new Shave(pts); lather(s); pass(s, -1); const w = new Shave(pts); lather(w); pass(w, 1); assert(s.score().sore > w.score().sore * 2 + 0.03, s.score().sore + ' vs ' + w.score().sore); },
  'without foam it hurts': () => { const s = new Shave(pts); pass(s, 1); assert(s.score().sore > 0.25, 'sore ' + s.score().sore); assert(s.score().stars < 4); },
  'a jolt under the blade nicks once, not every frame': () => { const s = new Shave(pts); lather(s); for (let k = 0; k < 10; k++) pull(s, 100, 1, { jolt: 9 }); assert(s.nicks.length >= 1 && s.nicks.length <= 2, 'nicks ' + s.nicks.length); assert.equal(s.nicks[0].why, 'moved'); },
  'a jolt without a stroke nicks too': () => { const s = new Shave(pts), p = at(50); s.stroke(p, p, [1, 0, 0], 0.016, 9); assert.equal(s.nicks.length, 1); },
  'too fast nicks': () => { const s = new Shave(pts); lather(s); pull(s, 100, 1, { speed: 110 }); assert.equal(s.nicks[0]?.why, 'fast'); },
  'in a hurry the skin reddens, but nobody bleeds': () => { const s = new Shave(pts), w = new Shave(pts); lather(s); lather(w); pass(s, 1, { speed: 75 }); pass(w, 1, { speed: 30 }); assert.equal(s.nicks.length, 0); assert(s.score().sore > w.score().sore + 0.08, s.score().sore + ' vs ' + w.score().sore); },
  'a place knows what it needs': () => { const s = new Shave(pts), p = at(100), c = { x: p[0], y: p[1], z: p[2] }; let a = s.around(c); assert(a.hair > 0.95 && a.foam < 0.05); lather(s); a = s.around(c); assert(a.foam > 0.95); assert(s.foamed > 0.98); },
  'a blade full of foam cuts badly until it is wiped': () => { const s = new Shave(pts); lather(s); s.load = 2.2; const a = pull(s, 100, 1).cut, w = new Shave(pts); lather(w); const c = pull(w, 100, 1).cut; assert(a < c * 0.6, a + ' vs ' + c); },
};
let bad = 0; for (const [name, f] of Object.entries(tests)) { try { f(); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + ': ' + e.message.split('\n')[0]); } } console.log(bad ? bad + ' failed' : 'all ' + Object.keys(tests).length + ' passed'); process.exit(bad ? 1 : 0);
