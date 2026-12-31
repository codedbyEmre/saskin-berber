// Overgrown hair: single locks, each a curved ribbon of strands rooted on the scalp. They lie over the short hair of hair.js, so cutting them off uncovers a finished haircut.
// The same roots are the points the haircut is judged by (trim.js), and people who wait wear them too (tools/build-hair.mjs puts them on their heads).
import * as THREE from 'three'; import { SKULL, eyeAt, facing } from './angles.js'; import { HAIR, grows } from './hair.js';
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// long: centimetres on the top; side: the same at the sides; lift: how far it stands off; mess: how much the locks disagree; curl: ringlets
export const WILD = {
  hikmet: { long: 4.6, side: 4.2, lift: 0.62, mess: 0.55, curl: 0.35 }, yasar: { long: 4.4, side: 3.7, lift: 0.4, mess: 0.4, curl: 0.15 },
  cemal: { long: 4.4, side: 3.8, lift: 0.8, mess: 0.5, curl: 1 }, serkan: { long: 5.2, side: 4.3, lift: 0.42, mess: 0.32, curl: 0.08 },
};
export const TOP = 1, SIDE = 0, CROWN = [0, 13.6, -2.6];
// where locks grow on this head: spread evenly, always the same for the same face
export function roots(head, id, gap = 0.62) {
  const h = HAIR[id], w = WILD[id]; if (!h) return null; let seed = 5; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const R = head.rest, N = head.nor, S = head.skinIndex, area = [], tri = []; let sum = 0; const g = new Float32Array(head.ns); for (let i = 0; i < head.ns; i++) g[i] = grows(h, R[i * 3], R[i * 3 + 1], R[i * 3 + 2]);
  for (let f = 0; f < S.length; f += 3) { const a = S[f], b = S[f + 1], c = S[f + 2]; if (g[a] + g[b] + g[c] < 0.5) continue; const u = [0, 1, 2].map((k) => R[b * 3 + k] - R[a * 3 + k]), v = [0, 1, 2].map((k) => R[c * 3 + k] - R[a * 3 + k]); sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; area.push(sum); tri.push(f); }
  const cell = new Map(), out = [], tries = Math.round(sum / gap ** 2 * 9);
  for (let i = 0; i < tries; i++) {
    const s = rnd() * sum; let lo = 0, hi = area.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < s) lo = m + 1; else hi = m; } let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const q = 1 - u - v, [a, b, c] = [S[tri[lo]], S[tri[lo] + 1], S[tri[lo] + 2]], mix = (A, k) => A[a * 3 + k] * q + A[b * 3 + k] * u + A[c * 3 + k] * v, thick = g[a] * q + g[b] * u + g[c] * v, luck = rnd();
    if (thick < 0.2 + luck * 0.7) continue; const p = [mix(R, 0), mix(R, 1), mix(R, 2)], k = p.map((x) => Math.floor(x / gap)); let ok = true;
    for (let x = -1; x < 2 && ok; x++) for (let y = -1; y < 2 && ok; y++) for (let z = -1; z < 2 && ok; z++) for (const o of cell.get([k[0] + x, k[1] + y, k[2] + z].join()) || []) if (Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2]) < gap) { ok = false; break; } if (!ok) continue;
    const s2 = k.join(); if (!cell.has(s2)) cell.set(s2, []); cell.get(s2).push(p); const n = [mix(N, 0), mix(N, 1), mix(N, 2)], l = Math.hypot(...n); out.push({ p, n: n.map((x) => x / l) });
  }
  const n = out.length, r = { n, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), comb: new Float32Array(n * 3), mid: new Float32Array(n * 3), len: new Float32Array(n), zone: new Uint8Array(n), seed: new Float32Array(n) };
  out.forEach(({ p, n: m }, i) => {
    const [x, y, z] = p, front = ss(4.5, 7.5, z) * ss(7, 9, y), top = m[1] > 0.52 || (z > 3.5 && y > 9), back = ss(-2, -5, z) * ss(6, 1, y);
    // hair falls away from the crown on all sides; at the front it is swept over the forehead
    let c = [x - CROWN[0] + h.sweep * 3.5 * front, y - CROWN[1], z - CROWN[2]], a = (rnd() - 0.5) * 2 * w.mess; if (!top) c = [c[0] * 0.3, -5, c[2] * 0.35 - 1.2]; const along = (v) => { const d = v[0] * m[0] + v[1] * m[1] + v[2] * m[2], o = v.map((q, k) => q - m[k] * d), l = Math.hypot(...o) || 1; return o.map((q) => q / l); }; c = along(c); const b = [m[1] * c[2] - m[2] * c[1], m[2] * c[0] - m[0] * c[2], m[0] * c[1] - m[1] * c[0]]; c = c.map((q, k) => q * Math.cos(a) + b[k] * Math.sin(a));
    let len = (top ? w.long : w.side) * (0.78 + rnd() * 0.4); len = Math.min(len, front > 0.4 ? 3.9 + rnd() * 0.9 : 99); if (z > 2.2 && y < 6) len = Math.min(len, 2.4 + (y + 1) * 0.35); if (back) len *= 1 - 0.35 * back;
    r.mid.set(p.map((q, k) => q + len * (c[k] * 0.47 + m[k] * 0.12) - (k === 1 ? len * 0.11 : 0)), i * 3); r.pos.set(p, i * 3); r.nor.set(m, i * 3); r.comb.set(c, i * 3); r.len[i] = len; r.zone[i] = top ? TOP : SIDE; r.seed[i] = rnd();
  }); return r;
}

// which roots the barber can get at from the front and the two sides of the chair; the rest is trimmed along with them
const EYES = SKULL.map(([y, p]) => eyeAt(y, p)); export function inReach(r) { const ok = new Uint8Array(r.n); for (let i = 0; i < r.n; i++) ok[i] = r.pos[i * 3 + 1] > -1.5 && EYES.some((e) => facing(r.pos, r.nor, i, e) > 0.58) ? 1 : 0; return ok; }

const ROWS = 7; export const ribbon = () => { const g = new THREE.InstancedBufferGeometry(), p = [], idx = []; for (let r = 0; r <= ROWS; r++) for (const x of [-1, 0, 1]) p.push(x, r / ROWS, 0); for (let r = 0; r < ROWS; r++) for (let k = 0; k < 2; k++) { const a = r * 3 + k; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40); return g; };
// the shape of one lock; t runs from root to tip. Shared with the pieces that fall (fall.js), which are the same locks let go.
export const CURVE = `
  vec3 lockAt(float t, float L, vec3 n, vec3 c, float sd, float lift, float curl){ float w = sd * 6.2832; vec3 b = cross(n, c); float r = curl * t * (0.30 + 0.25 * sd);
    return L * (n * (lift * t * (1.0 - 0.62 * t) + 0.035) + c * t * (0.55 + 0.40 * t) + vec3(0.0, -0.30, 0.0) * t * t) + (b * sin(t * (5.0 + 8.0 * curl) + w) + n * cos(t * (5.0 + 8.0 * curl) + w) * 0.7) * (r + 0.10 * t); }`;
export const LOOKS = `uniform sampler2D noiseT; uniform float grey, hint, topOn; varying vec4 vLk; varying float vCut; varying float vZone;\n`;
export const PAINT = `
  { float s = vLk.x, t = vLk.y, sd = vLk.z; vec4 st = texture2D(noiseT, vec2(s * 0.030 + sd * 7.31, t * 0.014 + sd * 3.7)), wide = texture2D(noiseT, vec2(s * 0.011 + sd * 5.1, t * 0.03 + sd));
    float strand = mix(st.r, st.g, 0.35), edge = abs(s), open = 0.20 + 0.42 * smoothstep(0.30, 1.0, t) + 0.55 * smoothstep(0.55, 1.0, edge + (wide.a - 0.5) * 0.5) + smoothstep(0.86, 1.0, t + (st.b - 0.5) * 0.28);
    float a = smoothstep(open - 0.10, open + 0.12, strand + 0.12); a = mix(a, 1.0, smoothstep(0.35, 0.05, t) * smoothstep(0.95, 0.6, edge)); if (a < 0.05) discard; diffuseColor.a = a;
    diffuseColor.rgb *= (0.20 + 0.95 * smoothstep(-0.05, 0.75, t)) * (0.62 + 0.75 * st.r) * (0.72 + 0.56 * fract(sd * 17.0)) * mix(1.0, step(0.32, fract(sd * 41.0 + st.g * 0.35)) * 0.95 + 0.28, grey); }`;
// r: what roots() gave. `lit` puts the shop's light on the material (for people who wait); without it the lamps of the customer's scene do.
export function lockMesh(r, id, { noise, wide = 0.62, lit = null, hint = null, top = null }) {
  const h = HAIR[id], w = WILD[id], g = ribbon(), I = (k, a, s) => g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s)); I('root', r.pos, 3); I('rnor', r.nor, 3); I('comb', r.comb, 3); const d = new Float32Array(r.n * 3), cut = new Float32Array(r.n).fill(1); for (let i = 0; i < r.n; i++) { d[i * 3] = r.len[i]; d[i * 3 + 1] = r.seed[i]; d[i * 3 + 2] = r.zone[i]; } I('lock', d, 3); I('cut', cut, 1); g.attributes.cut.setUsage(THREE.DynamicDrawUsage); g.instanceCount = r.n;
  const m = new THREE.MeshPhysicalMaterial({ color: h.color, roughness: 0.55, specularIntensity: 0.32, envMapIntensity: 0.6, alphaToCoverage: true, side: THREE.DoubleSide }); if (lit) lit(m); const was = lit ? m.onBeforeCompile : null;
  m.onBeforeCompile = (s, R) => {
    was?.(s, R); Object.assign(s.uniforms, { noiseT: { value: noise }, grey: { value: h.grey }, hint: hint || { value: 0 }, topOn: top || { value: 1 }, lift: { value: w.lift }, curl: { value: w.curl }, wide: { value: wide } });
    s.vertexShader = 'attribute vec3 root, rnor, comb, lock; attribute float cut; uniform float lift, curl, wide; varying vec4 vLk; varying float vCut, vZone;\n' + CURVE + '\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', `float lt = position.y, lL = lock.x * cut; vec3 q0 = lockAt(lt, lL, rnor, comb, lock.y, lift, curl), q1 = lockAt(lt + 0.06, lL, rnor, comb, lock.y, lift, curl), lT = normalize(q1 - q0 + 1e-5), lB = normalize(cross(lT, rnor + comb * 0.01)), lN = cross(lB, lT); vec3 objectNormal = normalize(mix(rnor, lN, 0.45) + lB * position.x * 0.55);
        #ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif`)
      .replace('#include <begin_vertex>', 'vLk = vec4(position.x, position.y, lock.y, 0.0); vCut = cut; vZone = lock.z; float lw = wide * (0.55 + 0.6 * smoothstep(0.0, 0.3, lt)) * (1.0 - 0.45 * lt * lt) * smoothstep(0.0, 0.08, cut); vec3 transformed = root + q0 + lB * position.x * lw * 0.5 + lN * (0.10 * (1.0 - position.x * position.x)) * lw;');
    s.fragmentShader = LOOKS + s.fragmentShader.replace('#include <map_fragment>', PAINT).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.0, 0.66, 0.34) * hint * (vZone > topOn + 0.5 ? 0.0 : 0.02 + 0.34 * vLk.y * vLk.y);');
  }; m.customProgramCacheKey = () => 'lock' + (lit ? '-lit' : '');
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.cut = cut; o.r = r; return o;
}
