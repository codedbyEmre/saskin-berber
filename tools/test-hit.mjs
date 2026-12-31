// Does a press on the beard always find the skin? Rays from the camera to every point of the beard, and along the middle of the face: node tools/test-hit.mjs
import { readFileSync } from 'fs';
import * as THREE from 'three';
import { Head } from '../src/head.js';
const D = 'public/assets/head/', info = JSON.parse(readFileSync(D + 'head.json')), b = readFileSync(D + 'head.bin'), bin = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), get = (T, [o, n]) => new T(bin, o, n);
const d = { info, uv: get(Uint16Array, info.uv), hair: get(Uint8Array, info.hair), ao: get(Uint8Array, info.ao), region: get(Uint8Array, info.region), grain: get(Int8Array, info.grain), parts: {}, faces: {}, expr: {}, points: { tri: get(Uint16Array, info.points.tri), bary: get(Uint8Array, info.points.bary) } };
for (const k in info.parts) d.parts[k] = { index: get(Uint16Array, info.parts[k].index), v: info.parts[k].v }; for (const k in info.faces) d.faces[k] = get(Int16Array, info.faces[k].pos); for (const k in info.expressions) d.expr[k] = { at: get(Uint16Array, info.expressions[k].at), move: get(Int16Array, info.expressions[k].move) };
let bad = 0; const S = d.parts.skin.index;
for (const face of Object.keys(info.faces)) {
  const h = new Head(d, face); h.turn.x = -0.12; h.update(); let rays = 0, miss = 0, far = 0; const v = new THREE.Vector3(), cam = new THREE.Vector3(), n = new THREE.Vector3();
  const shoot = (x, y, z, near = 2.4) => { v.set(x, y, z).sub(cam).normalize(); rays++; const r = h.hit(cam, v); if (!r) miss++; else { let m = 1e9; const P = h.rules.pos; for (let i = 0; i < h.rules.n; i++) m = Math.min(m, Math.hypot(P[i * 3] - r.p.x, P[i * 3 + 1] - r.p.y, P[i * 3 + 2] - r.p.z)); if (m >= near) far++; } };
  for (const yaw of [0, 0.7]) { cam.set(Math.sin(yaw) * 78, 0.96, Math.cos(yaw) * 78);
    // straight at corners and edge middles of the beard's triangles: the hardest places for a ray
    for (let i = 0; i < h.beardIndex.length; i += 9) { const [a, c] = [h.beardIndex[i] * 3, h.beardIndex[i + 1] * 3], P = h.pos, N = h.nor; n.set(N[a], N[a + 1], N[a + 2]); v.set(P[a], P[a + 1], P[a + 2]).sub(cam).normalize(); if (n.dot(v) > -0.35 || d.hair[h.beardIndex[i]] < 128) continue; shoot(P[a], P[a + 1], P[a + 2]); shoot((P[a] + P[c]) / 2, (P[a + 1] + P[c + 1]) / 2, (P[a + 2] + P[c + 2]) / 2); } }
  console.log(miss || far ? 'FAIL' : 'ok  ', face, rays, 'rays,', miss, 'found no skin,', far, 'landed away from the beard'); if (miss || far) bad++;
}
process.exit(bad ? 1 : 0);
