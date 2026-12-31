// The customer's own scene: lamp light from over the mirror, a cool edge from the window behind, the cape and the tools.
import * as THREE from 'three';

export function makeScene() {
  const scene = new THREE.Scene(), key = new THREE.DirectionalLight('#fff0dc', 2.7); key.position.set(-34, 40, 46); key.castShadow = true; const c = key.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 10; c.far = 130; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.12; key.shadow.radius = 5; scene.add(key);
  const rim = new THREE.DirectionalLight('#ffdcae', 2.4); rim.position.set(-44, 40, -60); scene.add(rim); const cool = new THREE.DirectionalLight('#bcd6ea', 0.8); cool.position.set(50, 24, -40); scene.add(cool);
  const fill = new THREE.DirectionalLight('#dfe9f2', 0.55); fill.position.set(30, 6, 60); scene.add(fill);
  return { scene, key, rim, fill };
}
// The cape closes around this customer's own neck: a paper strip, then cloth over the shoulders. `capeRows` gives the cloth near the
// neck; how the rest falls over arms, knees and chair is worked out once by tools/build-cape.mjs.
export const AROUND = 144;
function rings(head) {
  const A = AROUND, ring = (y) => { const r = new Float32Array(A), P = head.rest; for (let i = 0; i < head.ns; i++) { if (Math.abs(P[i * 3 + 1] - y) > 0.6) continue; const x = P[i * 3], z = P[i * 3 + 2] + 1.6, d = Math.hypot(x, z); if (d > 9.5) continue; const k = Math.round(Math.atan2(x, z) / (Math.PI * 2) * A + A) % A; for (let j = -3; j <= 3; j++) r[(k + j + A) % A] = Math.max(r[(k + j + A) % A], d); } for (let n = 0; n < 6; n++) { const c = r.slice(); for (let i = 0; i < A; i++) r[i] = (c[i] * 2 + c[(i + 1) % A] + c[(i + A - 1) % A]) / 4; } return r; };
  return { neck: ring(-10.9), low: ring(-11.8) };
}
export function capeRows(head, rows) {
  const { low } = rings(head), P = [[-11.7, 0, 0, -1.6], [-12.9, 1.0, 0.9, -1.6], [-14.2, 3.6, 2.0, -1.5], [-16, 8.6, 3.8, -1.2], [-18.6, 13.6, 6.0, -0.8], [-22.5, 16.8, 8.4, 0], [-30, 19.6, 11.4, 1.2], [-42, 22, 15, 2.4], [-60, 25, 19, 3.4]], curve = [0, 1, 2, 3].map((k) => new THREE.CatmullRomCurve3(P.map((p, i) => new THREE.Vector3(i, p[k], 0))));
  const at = (t, an, i) => { const [y, a, b, z] = curve.map((c) => c.getPoint(t).y), s = Math.sin(an), q = Math.cos(an), f = Math.min(1, Math.max(0, t - 0.06) * 2.2), fold = 0.5 * Math.sin(an * 11 + Math.sin(an * 3) * 1.6 + t * 2.5) + 0.35 * Math.sin(an * 19 + 1.3 - t * 2) + 0.18 * Math.sin(an * 33), r = low[i] + 0.36 + Math.pow(Math.abs(s), 1.7) * a + Math.abs(q) * b * 0.9 + fold * f * (0.35 + t * 1.5); return [s * r, y + fold * f * 0.25, q * r + z]; };
  const out = new Float32Array((rows + 1) * AROUND * 3); for (let r = 0; r <= rows; r++) for (let i = 0; i < AROUND; i++) out.set(at(r / rows, i / AROUND * Math.PI * 2, i), (r * AROUND + i) * 3); return out;
}
let cloth = null;
export async function cape(head, url = '/assets/people/cape.bin') {
  const A = AROUND, { neck, low } = rings(head), y0 = -10.4, o = new THREE.Group(), shell = (rows, get, mat) => { const pos = new Float32Array((rows + 1) * A * 3), idx = []; for (let r = 0; r <= rows; r++) for (let i = 0; i < A; i++) pos.set(get(r, i), (r * A + i) * 3); for (let r = 0; r < rows; r++) for (let i = 0; i < A; i++) { const a = r * A + i, a1 = r * A + (i + 1) % A; idx.push(a, a + A, a1, a + A, a1 + A, a1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; o.add(m); return m; };
  shell(6, (r, i) => { const t = r / 6, an = i / A * Math.PI * 2, k = Math.min(1, t * 1.7), R = neck[i] * (1 - k) + low[i] * k + 0.22 + 0.1 * t + 0.03 * Math.sin(an * 31); return [Math.sin(an) * R, y0 - t * 2.2, Math.cos(an) * R - 1.6]; }, new THREE.MeshStandardMaterial({ color: '#efe8d8', roughness: 0.95, side: THREE.DoubleSide }));
  const d = new Int16Array(await (cloth ??= fetch(url).then((r) => r.arrayBuffer()))), rows = d.length / 3 / A - 1; o.cloth = shell(rows, (r, i) => { const k = (r * A + i) * 3; return [d[k] / 200, d[k + 1] / 200, d[k + 2] / 200]; }, new THREE.MeshPhysicalMaterial({ color: '#1c5558', roughness: 0.72, sheen: 0.5, sheenRoughness: 0.5, sheenColor: '#7fb0ae', side: THREE.DoubleSide }));
  return o;
}
// the tools as simple shapes; y points away from the skin, x along the blade's edge, z the way it is pulled
export function razor() {
  const o = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#eef1f3', metalness: 0.75, roughness: 0.28, envMapIntensity: 2.2 }), wood = new THREE.MeshPhysicalMaterial({ color: '#7a2c16', roughness: 0.35, clearcoat: 0.8 });
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.16, 1.5); s.lineTo(-0.16, 1.5); const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 3.1, bevelEnabled: false }), steel); blade.rotation.y = Math.PI / 2; blade.position.x = -1.55;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.26), steel); neck.position.set(2.4, 1.15, 0); const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 9, 6, 16), wood); h.scale.z = 0.55; h.position.set(4.7, 0, 0); h.rotation.z = -Math.PI / 2; const hinge = o.hinge = new THREE.Group(); hinge.position.set(3.2, 1.15, 0); hinge.rotation.z = 0.45; hinge.add(h); for (const m of [blade, neck, h]) m.castShadow = true; o.add(blade, neck, hinge);
  o.foam = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color: '#fbfaf5', roughness: 0.6 })); o.foam.scale.set(0, 0, 0); o.foam.position.set(0, 0.7, 0.35); o.add(o.foam); const all = new THREE.Group(); all.add(o); o.scale.set(1.22, 1, 1); all.foam = o.foam; all.hinge = hinge; return all;
}
export function brush() {
  const o = new THREE.Group(), L = (p, m) => { const x = new THREE.Mesh(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 40), m); x.castShadow = true; o.add(x); return x; };
  L([[0, 0.1], [0.9, 0.2], [1.35, 0.7], [1.3, 1.6], [1.0, 2.8], [0.86, 3.4]], new THREE.MeshStandardMaterial({ color: '#d9c7a4', roughness: 0.95 })); L([[0, 0], [0.8, 0.05], [1.32, 0.45], [1.42, 0.85], [1.36, 1.25], [1.2, 1.4]], new THREE.MeshStandardMaterial({ color: '#fbfaf5', roughness: 0.6 }));
  L([[0.9, 3.3], [1.05, 3.5], [1.05, 4.1], [0.7, 4.6], [0.75, 5.6], [1.05, 6.6], [0.85, 7.6], [0, 7.8]], new THREE.MeshPhysicalMaterial({ color: '#5a1d10', roughness: 0.25, clearcoat: 0.8 })); const all = new THREE.Group(); all.add(o); o.scale.set(1.25, 1.08, 1.25); return all;
}

// clippers: y runs from the comb up the handle, z faces the barber, the comb's teeth point the way they are pushed (away from the handle)
export function clippers() {
  const all = new THREE.Group(), o = new THREE.Group(); all.add(o); const add = (g, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = true; o.add(k); return k; };
  const steel = new THREE.MeshStandardMaterial({ color: '#e9edf0', metalness: 0.8, roughness: 0.25, envMapIntensity: 2 }), cream = new THREE.MeshPhysicalMaterial({ color: '#f1e6cc', roughness: 0.32, clearcoat: 0.7 }), red = new THREE.MeshPhysicalMaterial({ color: '#b32a1b', roughness: 0.35, clearcoat: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: '#23272a', roughness: 0.6 });
  // body: a rounded bar, waisted where the fingers lie
  const s = new THREE.Shape(), r = 0.9; s.moveTo(-1.9 + r, 0); s.lineTo(1.9 - r, 0); s.quadraticCurveTo(1.9, 0, 1.9, r); s.bezierCurveTo(1.55, 4.2, 1.5, 6, 1.75, 9.4); s.quadraticCurveTo(1.75, 10.6, 0.6, 10.6); s.lineTo(-0.6, 10.6); s.quadraticCurveTo(-1.75, 10.6, -1.75, 9.4); s.bezierCurveTo(-1.5, 6, -1.55, 4.2, -1.9, r); s.quadraticCurveTo(-1.9, 0, -1.9 + r, 0);
  add(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 4, curveSegments: 10 }), cream, 0, 1.7, -0.75); const badge = add(new THREE.CapsuleGeometry(0.55, 1.5, 6, 18), red, 0, 4.5, 1.1); badge.scale.z = 0.3; add(new THREE.BoxGeometry(0.7, 1.5, 0.35), dark, 0, 8.6, 1.12);
  add(new THREE.BoxGeometry(4.3, 1.5, 0.9), steel, 0, 1.2, 0); add(new THREE.BoxGeometry(4.2, 0.7, 0.3), steel, 0, 0.3, 0.1); const teeth = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 1.0, 5), steel, 15), M = new THREE.Matrix4(); for (let i = 0; i < 15; i++) teeth.setMatrixAt(i, M.makeRotationZ(Math.PI).setPosition(-1.96 + i * 0.28, -0.45, 0.02)); o.add(teeth); const blade = add(new THREE.BoxGeometry(3.6, 0.42, 0.14), steel, 0, 0.12, 0.3); all.blade = blade;
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 12.2, 0], [0, 14.5, -0.2], [0.8, 19, -0.4], [4, 27, 1], [12, 38, 2]].map((p) => new THREE.Vector3(...p))), 40, 0.24, 8), dark); return all;
}
// scissors: blades towards -x, finger rings towards +x, flat side to the barber (y)
export function scissors() {
  const all = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#eef1f3', metalness: 0.85, roughness: 0.22, envMapIntensity: 2.2, side: THREE.DoubleSide }), halves = [];
  for (const k of [1, -1]) { const h = new THREE.Group(), add = (g, x, z, ry = 0) => { const m = new THREE.Mesh(g, steel); m.position.set(x, 0.09 * k, z); m.rotation.y = ry; m.castShadow = true; h.add(m); return m; };
    const s = new THREE.Shape(); s.moveTo(-6.6, 0.02 * k); s.lineTo(0.6, -0.12 * k); s.lineTo(0.9, 0.62 * k); s.quadraticCurveTo(-3.5, 0.72 * k, -6.6, 0.02 * k); const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 2 }); g.rotateX(Math.PI / 2); add(g, 0, 0);
    const arm = new THREE.CapsuleGeometry(0.24, 4.4, 5, 10); arm.rotateZ(Math.PI / 2); arm.scale(1, 0.7, 1); add(arm, 2.7, -0.72 * k, 0.26 * k); const ring = new THREE.TorusGeometry(1.12, 0.26, 10, 28); ring.rotateX(Math.PI / 2); add(ring, 5.9, -1.55 * k); if (k < 0) { const hook = new THREE.CapsuleGeometry(0.17, 1.3, 4, 8); hook.rotateZ(-1.1); add(hook, 7.6, 2.3); }
    all.add(h); halves.push(h); }
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 18), new THREE.MeshStandardMaterial({ color: '#c79a3c', metalness: 0.9, roughness: 0.3 })); all.add(pin); all.halves = halves; const o = new THREE.Group(); o.add(...all.children.slice()); o.position.x = 3.6; all.add(o);
  all.open = (a) => { halves[0].rotation.y = a; halves[1].rotation.y = -a; }; all.open(0.3); return all;
}
