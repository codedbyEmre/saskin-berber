// The shop as numbers: walls, counter, window, door and where each piece of furniture stands. Metres, the origin on the floor under the
// customer's head, +z towards the mirror, -z towards the street. No textures and no page here: the light baker builds the same room in Node.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ROOM = { x0: -2.6, x1: 3.0, z0: -3.4, z1: 1.5, h: 2.9, tile: 1.35 }, HEAD = [0, 1.5, 0], RECLINE = 0.3, LEAN = 0.24; // the head lies back a little further than the body
export const SUN = new THREE.Vector3(-0.44, 0.5, -0.76).normalize(); // towards the sun: late afternoon, over the low houses opposite
export const WIN = { x0: -2.36, x1: 1.86, y0: 0.5, y1: 2.5 }, DOOR = { x0: 2.02, x1: 2.9, y1: 2.12 };
export const SEATS = { // where people wait: the point on the floor under the pelvis, the way they face, the height of the seat
  yasar: { x: -1.78, z: -2.56, r: 0.10, h: 0.47 }, hikmet: { x: -0.98, z: -2.56, r: 0.0, h: 0.47 }, serkan: { x: 0.70, z: -2.52, r: -0.12, h: 0.47 }, cemal: { x: 1.58, z: -2.50, r: -0.30, h: 0.47 },
};
// model, place, turn, size
export const PROPS = [
  ['sofa_02', [-1.38, 0, -2.66], 0, [1.13, 1.12, 1.05]], ['ArmChair_01', [0.70, 0, -2.62], -0.12, 0.93], ['ArmChair_01', [1.58, 0, -2.58], -0.30, 0.93],
  ['side_table_01', [-0.06, 0, -2.88], 0, [0.72, 0.9, 0.8]], ['Television_01', [-2.27, 1.72, -1.75], 1.15, 0.92], ['ceiling_fan', [0.2, 2.9, -1.15], 0.4, 0.95, 'fan'],
  ['modern_ceiling_lamp_01', [-1.35, 1.72, -0.9], 0, 1], ['modern_ceiling_lamp_01', [1.75, 1.72, -0.9], 0, 1], ['wall_clock', [2.955, 2.12, -1.72], -Math.PI / 2, 1.15, 'clock'],
  ['hanging_picture_frame_01', [-2.585, 1.86, -0.55], Math.PI / 2, 0.62], ['hanging_picture_frame_01', [-2.585, 1.9, 0.06], Math.PI / 2, 0.5], ['boombox', [2.8, 1.52, -0.75], -Math.PI / 2 + 0.12, 0.78],
  ['potted_plant_04', [-2.1, 0.545, -3.27], 0.4, 1], ['potted_plant_04', [1.62, 0.545, -3.27], 2.1, 1.15], ['vintage_wooden_drawer_01', [-2.12, 0, 0.35], Math.PI / 2, [0.62, 0.8, 0.8]], ['potted_plant_01', [2.62, 0, -0.1], 1.2, 0.95],
];

export const CHAIR = { at: [0, 0, 0.29], size: [0.95, 0.86, 0.95], seat: 0.658, rest: 0.2 }; // `rest`: how far the headrest is pulled out
export const pullOut = (y) => { const t = Math.max(0, Math.min(1, (y - 1.3) / 0.055)); return y + CHAIR.rest * t * t * (3 - 2 * t); };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const put = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(s, s, s)));
const seg = (d, s = 0.14) => Math.max(1, Math.min(40, Math.round(d / s)));
const box = (w, h, d, x, y, z, ry = 0, s = 0.14) => put(new THREE.BoxGeometry(w, h, d, seg(w, s), seg(h, s), seg(d, s)), x, y, z, 0, ry);
const soft = (w, h, d, r, x, y, z, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d, 8, 8, 8), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), n = g.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z))); v.sub(c); if (v.lengthSq() > 1e-10) { v.normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); } } return put(g, x, y, z, 0, ry); };
const cyl = (r, h, x, y, z, n = 20, r2 = r) => put(new THREE.CylinderGeometry(r2, r, h, n, seg(h, 0.2)), x, y, z);
const lathe = (p, x, y, z, s = 1, n = 20) => put(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), n), x, y, z, 0, 0, 0, s);
// texture coordinates in metres, laid on from the side a face looks at
function metres(g) { const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); if (b >= a && b >= c) { u[i * 2] = p.getX(i); u[i * 2 + 1] = -p.getZ(i); } else if (a > c) { u[i * 2] = p.getZ(i); u[i * 2 + 1] = p.getY(i); } else { u[i * 2] = p.getX(i); u[i * 2 + 1] = p.getY(i); } } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; }

// flat surfaces with a light picture of their own: corner, two sides, what they are made of
export function planes() {
  const { x0, x1, z0, z1, h, tile: t } = ROOM, W = WIN, D = DOOR, L = [], add = (id, mat, o, u, v) => L.push({ id, mat, o, u, v });
  add('floor', 'floor', [x0, 0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1]); add('ceiling', 'ceiling', [x0, h, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0]);
  const wall = (id, o, u) => { add(id + 'Low', 'tiles', o, u, [0, t, 0]); add(id + 'Up', 'paint', [o[0], t, o[2]], u, [0, h - t, 0]); };
  wall('left', [x0, 0, z1], [0, 0, z0 - z1]); wall('right', [x1, 0, z0], [0, 0, z1 - z0]); wall('back', [x1, 0, z1], [x0 - x1, 0, 0]);
  add('under', 'tiles', [W.x0, 0, z0], [W.x1 - W.x0, 0, 0], [0, W.y0, 0]); add('over', 'paint', [x0, W.y1, z0], [x1 - x0, 0, 0], [0, h - W.y1, 0]);
  add('sideA', 'paint', [x0, 0, z0], [W.x0 - x0, 0, 0], [0, W.y1, 0]); add('sideB', 'paint', [W.x1, 0, z0], [D.x0 - W.x1, 0, 0], [0, W.y1, 0]); add('sideC', 'paint', [D.x1, 0, z0], [x1 - D.x1, 0, 0], [0, W.y1, 0]);
  return L;
}

// everything built from simple shapes, one geometry per material; `door` turns on its hinge and `fixed` stays
export function pieces() {
  const { x0, x1, z0, z1, h, tile: t } = ROOM, W = WIN, D = DOOR, fixed = {}, door = {}, add = (k, ...g) => (fixed[k] ??= []).push(...g), dr = (k, ...g) => (door[k] ??= []).push(...g), DEPTH = 0.26, zf = z0 - DEPTH / 2;
  // window: reveals, marble sill, dark green wooden frame with a transom, thin glass is added by the shop
  add('paintW', box(W.x1 - W.x0, 0.02, DEPTH, (W.x0 + W.x1) / 2, W.y1 - 0.01, zf), box(0.02, W.y1 - W.y0, DEPTH, W.x0 + 0.01, (W.y0 + W.y1) / 2, zf), box(0.02, W.y1, DEPTH, W.x1 - 0.01, W.y1 / 2, zf), box(0.02, W.y1, DEPTH, D.x0 + 0.01, W.y1 / 2, zf), box(0.02, W.y1, DEPTH, D.x1 - 0.01, W.y1 / 2, zf));
  add('marble', box(W.x1 - W.x0 + 0.06, 0.035, 0.42, (W.x0 + W.x1) / 2, W.y0 + 0.018, z0 - 0.03), box(D.x1 - D.x0, 0.02, 0.3, (D.x0 + D.x1) / 2, 0.012, zf));
  const f = 0.06, zg = z0 - 0.13; for (const x of [W.x0 + 0.05, W.x0 + (W.x1 - W.x0) / 3, W.x0 + (W.x1 - W.x0) * 2 / 3, W.x1 - 0.05]) add('frame', box(f, W.y1 - W.y0, 0.07, x, (W.y0 + W.y1) / 2, zg)); for (const y of [W.y0 + 0.06, W.y1 - 0.05, 2.16]) add('frame', box(W.x1 - W.x0, f, 0.066, (W.x0 + W.x1) / 2, y, zg));
  for (const x of [D.x0 + 0.045, D.x1 - 0.045]) add('frame', box(0.07, W.y1, 0.09, x, W.y1 / 2, zg)); for (const y of [D.y1 + 0.04, W.y1 - 0.04]) add('frame', box(D.x1 - D.x0, 0.07, 0.09, (D.x0 + D.x1) / 2, y, zg));
  // the door leaf, measured from its hinge on the right
  const w = D.x1 - D.x0 - 0.16, hy = D.y1 - 0.02; dr('frame', box(0.09, hy, 0.045, -0.045, hy / 2 + 0.02, 0), box(0.09, hy, 0.045, -w + 0.045, hy / 2 + 0.02, 0), box(w, 0.1, 0.045, -w / 2, hy - 0.03, 0), box(w, 0.5, 0.045, -w / 2, 0.27, 0), box(w, 0.07, 0.045, -w / 2, 1.0, 0));
  dr('brass', put(new THREE.CapsuleGeometry(0.013, 0.16, 4, 10), -w + 0.05, 1.05, 0.055), put(new THREE.SphereGeometry(0.02, 12, 8), -w + 0.05, 1.05, 0.03)); dr('sign', box(0.3, 0.17, 0.008, -w / 2, 1.5, 0.03));
  add('brass', lathe([[0, 0], [0.012, 0], [0.018, -0.012], [0.03, -0.035], [0.045, -0.05], [0.043, -0.052], [0, -0.03]], D.x0 + 0.22, D.y1 - 0.02, z0 + 0.1), put(new THREE.TorusGeometry(0.05, 0.005, 6, 20, 3.4), D.x0 + 0.22, D.y1 + 0.01, z0 + 0.05, 0, Math.PI / 2));
  // skirting, the painted ledge over the tiles, a plain cornice
  const ring = (k, y, hh, d, open) => { add(k, box(0.0 + d, hh, z1 - z0, x0 + d / 2, y, (z0 + z1) / 2), box(d, hh, z1 - z0, x1 - d / 2, y, (z0 + z1) / 2), box(x1 - x0, hh, d, (x0 + x1) / 2, y, z1 - d / 2)); if (!open) add(k, box(x1 - x0, hh, d, (x0 + x1) / 2, y, z0 + d / 2)); }; ring('frame', t + 0.012, 0.035, 0.022, true); ring('paintW', h - 0.04, 0.08, 0.06); ring('paintW', h - 0.1, 0.05, 0.03);
  // the counter under the mirrors
  const cz = z1 - 0.24, cx = 0.1, cw = 3.5; add('marble', soft(cw, 0.045, 0.5, 0.012, cx, 0.88, cz)); add('woodDark', box(cw - 0.06, 0.62, 0.42, cx, 0.55, cz + 0.02), box(cw - 0.14, 0.1, 0.34, cx, 0.19, cz + 0.04)); for (let i = 0; i < 5; i++) { const x = cx - cw / 2 + 0.38 + i * 0.685; add('wood', soft(0.62, 0.17, 0.03, 0.008, x, 0.74, cz - 0.2), soft(0.62, 0.38, 0.03, 0.008, x, 0.44, cz - 0.2)); add('brass', put(new THREE.SphereGeometry(0.016, 12, 8), x, 0.74, cz - 0.226), put(new THREE.SphereGeometry(0.016, 12, 8), x + 0.25, 0.5, cz - 0.226)); }
  add('white', lathe([[0, 0.012], [0.12, 0.014], [0.18, 0.05], [0.2, 0.11], [0.215, 0.115], [0.215, 0.1], [0.19, 0.04], [0.1, 0], [0, 0]], -1.2, 0.9, cz)); add('chrome', put(new THREE.TorusGeometry(0.06, 0.011, 8, 16, Math.PI), -1.2, 1.1, cz + 0.12, 0, Math.PI / 2), cyl(0.013, 0.2, -1.2, 1.0, cz + 0.18));
  for (const x of [-0.95, 0.35, 1.45]) { add('woodDark', box(1.0, 0.05, 0.035, x, 1.06, z1 - 0.018), box(1.0, 0.05, 0.035, x, 2.14, z1 - 0.018), box(0.05, 1.12, 0.035, x - 0.5, 1.6, z1 - 0.018), box(0.05, 1.12, 0.035, x + 0.5, 1.6, z1 - 0.018)); }
  for (const x of [-0.95, 0.35, 1.45]) { add('chrome', box(0.72, 0.03, 0.06, x, 2.25, z1 - 0.05)); add('tube', put(new THREE.CapsuleGeometry(0.018, 0.62, 4, 12), x, 2.25, z1 - 0.1, 0, 0, Math.PI / 2)); }
  add('wood', soft(3.2, 0.03, 0.13, 0.01, 0.25, 0.985, z1 - 0.07)); // the ledge for the bottles
  const bottle = [[0, 0], [0.03, 0], [0.032, 0.01], [0.032, 0.11], [0.026, 0.13], [0.011, 0.145], [0.011, 0.165]], cap = [[0.013, 0.163], [0.013, 0.19], [0, 0.192]], tall = [[0, 0], [0.026, 0], [0.028, 0.01], [0.028, 0.15], [0.012, 0.18], [0.012, 0.21]]; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, cols = ['lemon', 'lemon', 'lavender', 'green', 'amber', 'lemon', 'rose', 'green'];
  for (let i = 0; i < 17; i++) { const x = -1.25 + i * 0.185 + rnd() * 0.05, z = z1 - 0.07, k = 0.85 + rnd() * 0.5, c = cols[(rnd() * cols.length) | 0]; if (rnd() < 0.6) { add(c, lathe(bottle, x, 1.0, z, k, 16)); add(rnd() < 0.5 ? 'white' : 'brass', lathe(cap, x, 1.0, z, k, 12)); } else { add(c, lathe(tall, x, 1.0, z, k, 16)); add('black', lathe([[0.014, 0.205], [0.016, 0.215], [0.014, 0.25], [0, 0.252]], x, 1.0, z, k, 12)); } }
  // on the counter: jars with combs, a spray, folded towels, the soap bowl
  for (const [x, c] of [[-0.42, 'aqua'], [0.95, 'aqua']]) { add(c, cyl(0.045, 0.14, x, 0.975, cz - 0.02)); for (let i = 0; i < 4; i++) add(i % 2 ? 'black' : 'white', put(new THREE.BoxGeometry(0.03, 0.2, 0.005, 1, 2, 1), x + (rnd() - 0.5) * 0.04, 1.03, cz - 0.02 + (rnd() - 0.5) * 0.04, (rnd() - 0.5) * 0.3, rnd() * 3, (rnd() - 0.5) * 0.3)); }
  for (let i = 0; i < 6; i++) add(i % 3 === 1 ? 'towelB' : 'towel', soft(0.3, 0.036, 0.2, 0.016, 1.42 + (rnd() - 0.5) * 0.015, 0.922 + i * 0.036, cz)); add('white', lathe([[0, 0.01], [0.04, 0.012], [0.06, 0.05], [0.064, 0.052], [0.045, 0], [0, 0]], 0.36, 0.903, cz - 0.08)); add('chrome', cyl(0.028, 0.14, 0.62, 0.972, cz - 0.05), cyl(0.012, 0.05, 0.62, 1.06, cz - 0.05));
  // left wall: bracket of the television, towel shelves, coat hooks with a jacket and a cap
  add('woodDark', soft(0.5, 0.03, 0.5, 0.008, x0 + 0.29, 1.705, -1.75), box(0.03, 0.26, 0.03, x0 + 0.05, 1.56, -1.6), box(0.03, 0.26, 0.03, x0 + 0.05, 1.56, -1.9)); add('woodDark', put(new THREE.BoxGeometry(0.4, 0.03, 0.03, 4, 1, 1), x0 + 0.19, 1.6, -1.6, 0, 0, 0.6), put(new THREE.BoxGeometry(0.4, 0.03, 0.03, 4, 1, 1), x0 + 0.19, 1.6, -1.9, 0, 0, 0.6));
  add('wood', soft(0.026, 0.09, 0.8, 0.008, x0 + 0.016, 1.72, -2.75)); for (let i = 0; i < 4; i++) add('brass', put(new THREE.CapsuleGeometry(0.008, 0.07, 4, 8), x0 + 0.06, 1.71, -3.03 + i * 0.19, 0, 0, -1.1));
  const coat = (x, y, z, c, k) => { const g = new THREE.CylinderGeometry(0.05, 0.19, 0.72, 28, 14, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(X, Z), f = 1 + 0.12 * Math.sin(a * 7 + Y * 3) + 0.06 * Math.sin(a * 13); p.setXYZ(i, X * f * 0.42 + 0.04, Y + 0.05 * Math.cos(a * 3) * (Y < 0 ? 1 : 0), Z * f * k); } g.computeVertexNormals(); add(c, put(g, x, y, z)); }; coat(x0 + 0.05, 1.32, -2.84, 'tweed', 1); coat(x0 + 0.05, 1.33, -2.46, 'denim', 0.9);
  // right wall: shelf for the radio, radiator, waste basket
  add('wood', soft(0.26, 0.03, 0.75, 0.008, x1 - 0.14, 1.5, -0.75)); add('brass', box(0.02, 0.12, 0.02, x1 - 0.012, 1.43, -0.5), box(0.02, 0.12, 0.02, x1 - 0.012, 1.43, -1.0));
  for (let i = 0; i < 13; i++) add('radiator', soft(0.1, 0.56, 0.05, 0.022, x1 - 0.09, 0.42, -2.0 + i * 0.058)); add('radiator', cyl(0.012, 0.16, x1 - 0.09, 0.08, -2.03), cyl(0.012, 0.16, x1 - 0.09, 0.08, -1.27));
  add('chrome', cyl(0.1, 0.3, 2.3, 0.15, 1.05, 24, 0.12)); add('chrome', cyl(0.006, 0.07, -1.35, 2.86, -0.9), cyl(0.006, 0.3, -1.35, 2.78, -0.9), cyl(0.006, 0.3, 1.75, 2.78, -0.9));
  // newspapers, tea glasses with saucers on the little table
  const ty = 0.498, tx = -0.06, tz = -2.88; add('paper', soft(0.29, 0.012, 0.2, 0.005, tx - 0.02, ty + 0.008, tz - 0.06, 0.2), soft(0.28, 0.01, 0.2, 0.004, tx, ty + 0.02, tz - 0.05, -0.1)); const tea = (x, y, z) => { add('white', lathe([[0, 0.003], [0.035, 0.004], [0.052, 0.012], [0.053, 0.01], [0.036, 0], [0, 0]], x, y, z)); add('glass', lathe([[0.018, 0.006], [0.021, 0.012], [0.0165, 0.04], [0.023, 0.075], [0.0245, 0.085]], x, y, z, 1, 18)); add('tea', lathe([[0, 0.008], [0.0165, 0.008], [0.019, 0.014], [0.0145, 0.04], [0.02, 0.07], [0, 0.071]], x, y, z, 1, 16)); add('white', put(new THREE.BoxGeometry(0.014, 0.01, 0.018), x + 0.034, y + 0.012, z + 0.012, 0, 0.5)); }; tea(tx - 0.1, ty, tz + 0.11); tea(tx + 0.12, ty, tz + 0.09);
  add('white', cyl(0.03, 0.02, tx + 0.13, ty + 0.012, tz - 0.05), lathe([[0, 0], [0.04, 0], [0.05, 0.02], [0.045, 0.02], [0.03, 0.006], [0, 0.006]], tx + 0.1, ty, tz - 0.02));
  // the floor mat and the hair that fell today
  add('mat', soft(0.9, 0.014, 0.62, 0.006, 2.46, 0.008, -2.95)); for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, r = 0.5 + rnd() * 0.6; add('hair', put(new THREE.TorusGeometry(0.008 + rnd() * 0.014, 0.0012, 3, 7, 2 + rnd() * 3), Math.sin(a) * r, 0.003, Math.cos(a) * r - 0.1, Math.PI / 2 + (rnd() - 0.5) * 0.3, 0, rnd() * 6)); }
  const seal = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1).map(([k, l]) => { const g = mergeGeometries(l.map((x) => { const y = x.index ? x : x; for (const n of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(n)) y.deleteAttribute(n); if (!y.index) { y.setIndex([...Array(y.attributes.position.count).keys()]); } return metres(y); })); return [k, g]; }));
  return { fixed: seal(fixed), door: seal(door), hinge: [D.x1 - 0.08, 0, zg] };
}
// how much light each material throws back, for the baker
export const ALBEDO = { floor: [0.44, 0.38, 0.28], ceiling: [0.78, 0.74, 0.65], tiles: [0.42, 0.57, 0.48], paint: [0.72, 0.6, 0.4], paintW: [0.76, 0.71, 0.6], marble: [0.72, 0.7, 0.66], frame: [0.06, 0.16, 0.13], wood: [0.42, 0.25, 0.12], woodDark: [0.16, 0.08, 0.04], brass: [0.6, 0.42, 0.18], chrome: [0.6, 0.6, 0.6], white: [0.8, 0.79, 0.75], lemon: [0.8, 0.68, 0.16], lavender: [0.45, 0.35, 0.65], green: [0.12, 0.4, 0.2], amber: [0.5, 0.24, 0.05], rose: [0.7, 0.3, 0.34], aqua: [0.2, 0.5, 0.6], towel: [0.78, 0.76, 0.7], towelB: [0.16, 0.4, 0.44], tweed: [0.22, 0.17, 0.12], denim: [0.1, 0.15, 0.26], radiator: [0.74, 0.72, 0.66], paper: [0.66, 0.64, 0.58], glass: [0.8, 0.8, 0.8], tea: [0.4, 0.1, 0.02], mat: [0.2, 0.08, 0.06], hair: [0.05, 0.04, 0.03], black: [0.03, 0.03, 0.03], tube: [0.9, 0.9, 0.9], sign: [0.7, 0.7, 0.7] };
