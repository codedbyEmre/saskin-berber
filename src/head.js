// The customer's head: loads the packed mesh, mixes expressions, bends the neck and keeps positions and normals up to date on the
// processor, because the razor, the rules and the picture must all agree on where the skin is right now.
import * as THREE from 'three';

const PIVOT = [0, -11.5, -1.5], NECK = [-13.5, -5.5]; // the neck bends around PIVOT; below NECK[0] nothing turns, above NECK[1] everything does
export const EXPR = ['open', 'funnel', 'pucker', 'smile', 'frown', 'stretch', 'upper', 'side', 'brows', 'angry', 'blinkL', 'blinkR', 'squint', 'wide', 'puff'];

export async function loadHeadData(url = '/assets/head/') {
  const [info, bin] = await Promise.all([fetch(url + 'head.json').then((r) => r.json()), fetch(url + 'head.bin').then((r) => r.arrayBuffer())]);
  const get = (T, [off, n]) => new T(bin, off, n);
  const d = { info, uv: get(Uint16Array, info.uv), hair: get(Uint8Array, info.hair), ao: get(Uint8Array, info.ao), region: get(Uint8Array, info.region), grain: get(Int8Array, info.grain), parts: {}, faces: {}, expr: {} };
  for (const k in info.parts) d.parts[k] = { index: get(Uint16Array, info.parts[k].index), v: info.parts[k].v };
  for (const k in info.faces) d.faces[k] = get(Int16Array, info.faces[k].pos);
  for (const k in info.expressions) d.expr[k] = { at: get(Uint16Array, info.expressions[k].at), move: get(Int16Array, info.expressions[k].move) };
  d.points = { tri: get(Uint16Array, info.points.tri), bary: get(Uint8Array, info.points.bary) };
  return d;
}

// how much each point belongs to an eyelid: +1 left, -1 right
function lids(h, parts) { const n = h.rest.length / 3, a = new Float32Array(n), R = h.rest; for (const [k, s] of [['eyeL', 1], ['eyeR', -1]]) { const [v0, v1] = parts[k].v, c = [0, 0, 0]; for (let i = v0; i < v1; i++) for (let j = 0; j < 3; j++) c[j] += R[i * 3 + j] / (v1 - v0); for (let i = 0; i < h.ns; i++) { const d = Math.hypot((R[i * 3] - c[0]) * 0.8, (R[i * 3 + 1] - c[1]) * 1.15, (R[i * 3 + 2] - c[2]) * 0.7), t = Math.max(0, Math.min(1, (2.15 - d) / 0.6)); if (t > 0) a[i] = s * t; } } return new THREE.BufferAttribute(a, 1); }
export class Head {
  constructor(data, face) {
    this.d = data; this.name = face; const n = this.n = data.info.v, ns = this.ns = data.info.skin, P = data.faces[face];
    this.rest = Float32Array.from(P, (x) => x / 1000); this.pos = new Float32Array(this.rest); this.nor = new Float32Array(n * 3);
    this.weight = Object.fromEntries(EXPR.map((k) => [k, 0])); this.turn = new THREE.Euler(0, 0, 0, 'YXZ'); this.shift = new THREE.Vector3(); this.look = { x: 0, y: 0 };
    this.skinIndex = data.parts.skin.index;
    // the texture seams split vertices; their normals are shared again through one id per place
    const ids = new Map(); this.weld = new Uint16Array(ns); let w = 0;
    for (let i = 0; i < ns; i++) { const k = P[i * 3] + '_' + P[i * 3 + 1] + '_' + P[i * 3 + 2]; if (!ids.has(k)) ids.set(k, w++); this.weld[i] = ids.get(k); }
    this.wn = new Float32Array(w * 3);
    this.bend = new Float32Array(n); for (let i = 0; i < n; i++) { const t = Math.max(0, Math.min(1, (this.rest[i * 3 + 1] - NECK[0]) / (NECK[1] - NECK[0]))); this.bend[i] = i >= ns ? 1 : t * t * (3 - 2 * t); }
    this.position = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage); this.normal = new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage);
    const uv = new THREE.BufferAttribute(data.uv, 2, true), hair = new THREE.BufferAttribute(data.hair, 1, true), grain = new THREE.BufferAttribute(data.grain, 3, true), ao = new THREE.BufferAttribute(data.ao, 1, true);
    this.geo = (part, index) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', this.position); g.setAttribute('normal', this.normal); g.setAttribute('uv', uv); if (part === 'skin') { g.setAttribute('hair', this.pad(hair, 1)); g.setAttribute('ao', this.pad(ao, 1)); g.setAttribute('grain', this.pad(grain, 3)); g.setAttribute('lid', this.lid ??= lids(this, data.parts)); if (this.scalp) { g.setAttribute('scalp', this.scalp); g.setAttribute('notch', this.notch); } } g.setIndex(new THREE.BufferAttribute(index || data.parts[part].index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 26); return g; };
    // the shoulders stay under the cape
    const hid = (i) => { const y = this.rest[i * 3 + 1]; return y < -13.2 || (y < -9 && Math.hypot(this.rest[i * 3], this.rest[i * 3 + 2] + 1) > 8.6); }, all = this.skinIndex, seen = []; for (let i = 0; i < all.length; i += 3) if (!(hid(all[i]) && hid(all[i + 1]) && hid(all[i + 2]))) seen.push(all[i], all[i + 1], all[i + 2]); this.seenIndex = Uint16Array.from(seen);
    // only the triangles that can carry beard or foam: the layers above the skin are drawn from these
    const S = this.skinIndex, some = []; for (let i = 0; i < S.length; i += 3) if (data.hair[S[i]] + data.hair[S[i + 1]] + data.hair[S[i + 2]] > 20) some.push(S[i], S[i + 1], S[i + 2]); this.beardIndex = Uint16Array.from(some);
    this.eyes = data.info.faces[face].eyes.map((e) => new THREE.Vector3(...e));
    this.rules = { n: data.points.tri.length, pos: new Float32Array(data.points.tri.length * 3), nor: new Float32Array(data.points.tri.length * 3), grain: new Float32Array(data.points.tri.length * 3), region: new Uint8Array(data.points.tri.length) };
    for (let i = 0; i < this.rules.n; i++) this.rules.region[i] = data.region[S[data.points.tri[i] * 3]];
    this.update();
  }

  pad(a, size) { const o = new a.array.constructor(this.n * size); o.set(a.array); return new THREE.BufferAttribute(o, size, true); } // same length as the shared positions

  update() {
    const { pos, rest, n, ns, weight, bend } = this; pos.set(rest);
    for (const k of EXPR) { const w = weight[k]; if (Math.abs(w) < 0.003) continue; const { at, move } = this.d.expr[k], f = w / 1000; for (let i = 0, j = 0; i < at.length; i++, j += 3) { const o = at[i] * 3; pos[o] += move[j] * f; pos[o + 1] += move[j + 1] * f; pos[o + 2] += move[j + 2] * f; } }
    // eyeballs turn about their own middle
    const E = this.d.info.parts, q = this._q ??= new THREE.Quaternion(), e = this._e ??= new THREE.Euler(), v = this._v ??= new THREE.Vector3();
    q.setFromEuler(e.set(-this.look.y, this.look.x, 0)); for (const [i, side] of ['L', 'R'].entries()) for (const part of ['eye', 'iris']) { const [a, b] = E[part + side].v, c = this.eyes[i]; for (let k = a; k < b; k++) { v.fromArray(pos, k * 3).sub(c).applyQuaternion(q).add(c).toArray(pos, k * 3); } }
    // the neck: each vertex is moved part of the way towards the turned head
    const m = (this.mat ??= new THREE.Matrix4()).makeRotationFromEuler(this.turn).elements, s = this.shift;
    for (let i = 0; i < n; i++) { const b = bend[i]; if (!b) continue; const o = i * 3, x = pos[o] - PIVOT[0], y = pos[o + 1] - PIVOT[1], z = pos[o + 2] - PIVOT[2]; pos[o] += (m[0] * x + m[4] * y + m[8] * z - x + s.x) * b; pos[o + 1] += (m[1] * x + m[5] * y + m[9] * z - y + s.y) * b; pos[o + 2] += (m[2] * x + m[6] * y + m[10] * z - z + s.z) * b; }
    this.normals(); this.position.needsUpdate = this.normal.needsUpdate = true; this.follow();
  }

  // where the skull is now: everything above the neck moves as one piece
  frame(out) { const m = out.makeRotationFromEuler(this.turn).elements, [x, y, z] = PIVOT, s = this.shift; m[12] = x + s.x - (m[0] * x + m[4] * y + m[8] * z); m[13] = y + s.y - (m[1] * x + m[5] * y + m[9] * z); m[14] = z + s.z - (m[2] * x + m[6] * y + m[10] * z); return out; }

  normals() {
    const { pos, nor, wn, weld, ns, skinIndex: S } = this; wn.fill(0);
    for (let i = 0; i < S.length; i += 3) { const ia = S[i], ib = S[i + 1], ic = S[i + 2], a = ia * 3, b = ib * 3, c = ic * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; let o = weld[ia] * 3; wn[o] += x; wn[o + 1] += y; wn[o + 2] += z; o = weld[ib] * 3; wn[o] += x; wn[o + 1] += y; wn[o + 2] += z; o = weld[ic] * 3; wn[o] += x; wn[o + 1] += y; wn[o + 2] += z; }
    for (let i = 0; i < wn.length; i += 3) { const l = 1 / (Math.sqrt(wn[i] * wn[i] + wn[i + 1] * wn[i + 1] + wn[i + 2] * wn[i + 2]) || 1); wn[i] *= l; wn[i + 1] *= l; wn[i + 2] *= l; }
    for (let i = 0; i < ns; i++) { const o = weld[i] * 3; nor[i * 3] = wn[o]; nor[i * 3 + 1] = wn[o + 1]; nor[i * 3 + 2] = wn[o + 2]; }
    if (!this._rest) { this._rest = true; const D = this.d.parts; for (const k in D) { if (k === 'skin') continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.rest, 3)); g.setIndex(new THREE.BufferAttribute(D[k].index, 1)); g.computeVertexNormals(); const N = g.attributes.normal.array; for (let i = D[k].v[0] * 3; i < D[k].v[1] * 3; i++) nor[i] = N[i]; } } // teeth and eyes: close enough as they were
  }

  // the points of the rules ride on their triangles
  follow() {
    const { tri, bary } = this.d.points, S = this.skinIndex, { pos, nor } = this, R = this.rules, G = this.d.grain;
    for (let i = 0; i < R.n; i++) { const f = tri[i] * 3, a = S[f] * 3, b = S[f + 1] * 3, c = S[f + 2] * 3, u = bary[i * 2] / 255, v = bary[i * 2 + 1] / 255, w = 1 - u - v, o = i * 3; for (let k = 0; k < 3; k++) { R.pos[o + k] = pos[a + k] * w + pos[b + k] * u + pos[c + k] * v; R.nor[o + k] = nor[a + k]; R.grain[o + k] = G[a + k] / 127; } }
  }

  // nearest hit of a ray with the skin: { p, n, tri } or null
  hit(o, d) { return rayMesh(this.pos, this.nor, this.skinIndex, o, d); }
}
export function rayMesh(pos, nor, S, o, d) {
    const E = 1e-4; let best = 1e9, f = -1, bu = 0, bv = 0; // E: neighbours overlap a hair's breadth, or a ray exactly on their shared edge slips through
    for (let i = 0; i < S.length; i += 3) {
      const a = S[i] * 3, b = S[i + 1] * 3, c = S[i + 2] * 3, ax = pos[a], ay = pos[a + 1], az = pos[a + 2], e1x = pos[b] - ax, e1y = pos[b + 1] - ay, e1z = pos[b + 2] - az, e2x = pos[c] - ax, e2y = pos[c + 1] - ay, e2z = pos[c + 2] - az, px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, det = e1x * px + e1y * py + e1z * pz; if (det < 1e-9) continue;
      const tx = o.x - ax, ty = o.y - ay, tz = o.z - az, u = (tx * px + ty * py + tz * pz) / det; if (u < -E || u > 1 + E) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d.x * qx + d.y * qy + d.z * qz) / det; if (v < -E || u + v > 1 + E) continue; const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > 0 && t < best) { best = t; f = i; bu = u; bv = v; }
    }
    if (f < 0) return null; const a = S[f] * 3, b = S[f + 1] * 3, c = S[f + 2] * 3, w = 1 - bu - bv, n = new THREE.Vector3(); for (const [k, i] of ['x', 'y', 'z'].entries()) n[i] = nor[a + k] * w + nor[b + k] * bu + nor[c + k] * bv;
    return { p: new THREE.Vector3(o.x + d.x * best, o.y + d.y * best, o.z + d.z * best), n: n.normalize(), tri: f / 3 };
  }
