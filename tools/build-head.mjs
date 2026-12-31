// Builds the customers' heads out of ICT-FaceKit Light (USC, MIT) and the skin of Microsoft Rocketbox avatars (MIT).
//   node tools/build-head.mjs            geometry and skins
//   node tools/build-head.mjs geometry   only the geometry
//   node tools/build-head.mjs m015       only that skin (the full run starts one process per skin)
// Writes public/assets/head/head.bin + head.json (one mesh, one face per customer, shared expressions, the points the shave is
// judged by) and <skin>.webp (colour; the alpha-free atlas holds the face on the left 2/3 and the back of the head on the right).
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import sharp from 'sharp';
import { spawn } from 'child_process';
import { readHead } from './fbx-head.mjs';
import { FACES, EXPRESSIONS, SKINS } from './faces.mjs';
import { ON_TEX, shapeMarks, warp } from './register.mjs';

const SRC = 'assets-src/ict/', OUT = 'public/assets/head/', ONLY = process.argv[2];
mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);

// ---- the face kit
function obj(name, full) {
  const v = [], vt = [], f = []; let m = '';
  for (const l of readFileSync(SRC + name + '.obj', 'utf8').split('\n')) {
    if (l[0] === 'v' && l[1] === ' ') { const p = l.slice(2).trim().split(/\s+/); v.push(+p[0], +p[1], +p[2]); }
    else if (!full) continue;
    else if (l.startsWith('vt ')) { const p = l.slice(3).trim().split(/\s+/); vt.push(+p[0], +p[1]); }
    else if (l.startsWith('usemtl')) m = l.slice(7).trim();
    else if (l.startsWith('f ')) f.push([m, l.slice(2).trim().split(' ').map((c) => c.split('/').map((x) => x - 1))]);
  }
  return { v: new Float32Array(v), vt, f };
}
const base = obj('generic_neutral_mesh', true), N = base.v.length / 3;
const delta = (name) => { const o = obj(name).v, d = new Float32Array(o.length); for (let i = 0; i < d.length; i++) d[i] = o[i] - base.v[i]; return d; };
const PART = { M_Face: 'skin', M_BackHead: 'skin', M_GumsTongue: 'gums', M_Teeth: 'teeth', M_ScleraLeft: 'eyeL', M_ScleraRight: 'eyeR', M_IrisLeft: 'irisL', M_IrisRight: 'irisR', M_EyeOcclusion: 'shade', M_EyeLashes: 'lash' };
const ORDER = ['skin', 'gums', 'teeth', 'eyeL', 'eyeR', 'irisL', 'irisR', 'shade', 'lash'];
const verts = [], uvs = [], parts = {}, key = new Map();
for (const part of ORDER) {
  const idx = [], vStart = verts.length;
  for (const [m, c] of base.f) {
    if (PART[m] !== part) continue;
    const q = c.map(([vi, ti]) => {
      const k = vi + '/' + ti; if (key.has(k)) return key.get(k);
      let u = base.vt[ti * 2], w = base.vt[ti * 2 + 1];
      if (part === 'skin') u = u <= 1.0001 && m === 'M_Face' ? u * 2 / 3 : 2 / 3 + (u - 1) / 3; else u -= Math.floor(u);
      key.set(k, verts.length); verts.push(vi); uvs.push(u, w); return verts.length - 1;
    });
    for (let i = 2; i < q.length; i++) idx.push(q[0], q[i - 1], q[i]);
  }
  parts[part] = { idx, v: [vStart, verts.length] };
}
const V = verts.length, SKIN = parts.skin.v[1], S = parts.skin.idx;
say('mesh', V, 'vertices,', SKIN, 'of them skin,', S.length / 3, 'skin triangles');
const pick = (src) => { const o = new Float32Array(V * 3); for (let i = 0; i < V; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = src[verts[i] * 3 + k]; return o; };

// ---- one face per customer: a mix of the kit's identity shapes
const idShapes = {}; for (const f of Object.values(FACES)) for (const i of Object.keys(f.mix)) idShapes[i] ??= delta('identity' + String(i).padStart(3, '0'));
const faces = {};
for (const [name, f] of Object.entries(FACES)) { const p = Float32Array.from(base.v); for (const [i, w] of Object.entries(f.mix)) { const d = idShapes[i]; for (let k = 0; k < p.length; k++) p[k] += d[k] * w; } faces[name] = p; }

// ---- landmarks (Multi-PIE 68, from the kit's readme) and where the same points sit on the avatars' shared texture layout (px of 2048)
const LM = [1225, 1888, 1052, 367, 1719, 1722, 2199, 1447, 966, 3661, 4390, 3927, 3924, 2608, 3272, 4088, 3443, 268, 493, 1914, 2044, 1401, 3615, 4240, 4114, 2734, 2509, 978, 4527, 4942, 4857, 1140, 2075, 1147, 4269, 3360, 1507, 1542, 1537, 1528, 1518, 1511, 3742, 3751, 3756, 3721, 3725, 3732, 5708, 5695, 2081, 0, 4275, 6200, 6213, 6346, 6461, 5518, 5957, 5841, 5702, 5711, 5533, 6216, 6207, 6470, 5517, 5966];
const at = (p, i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];

// ---- skin: every texel of the kit's atlas asks the avatar's surface for its colour
const AW = 3072, AH = 2048;
async function skin(id) {
  const [fbx, colour, o = {}] = SKINS[id], h = readHead('assets-src/' + fbx), T = h.pos.length / 9, img = await sharp('assets-src/' + colour).removeAlpha().raw().toBuffer({ resolveWithObject: true }), iw = img.info.width, px = img.data;
  const onTex = ([x, y]) => { const u = x / 2048, w = 1 - y / 2048; for (let t = 0; t < T; t++) { const a = t * 6, U = h.uv, d = (U[a + 3] - U[a + 1]) * (U[a] - U[a + 4]) + (U[a + 4] - U[a + 2]) * (U[a + 1] - U[a + 5]), A0 = U[a], B0 = U[a + 1], A1 = U[a + 2], B1 = U[a + 3], A2 = U[a + 4], B2 = U[a + 5], D = (B1 - B2) * (A0 - A2) + (A2 - A1) * (B0 - B2); if (!D) continue; const l0 = ((B1 - B2) * (u - A2) + (A2 - A1) * (w - B2)) / D, l1 = ((B2 - B0) * (u - A2) + (A0 - A2) * (w - B2)) / D, l2 = 1 - l0 - l1; if (l0 < -1e-4 || l1 < -1e-4 || l2 < -1e-4) continue; return [0, 1, 2].map((k) => h.pos[t * 9 + k] * l0 + h.pos[t * 9 + 3 + k] * l1 + h.pos[t * 9 + 6 + k] * l2); } return null; };
  const from = [], to = []; let lost = 0;
  for (const [i, p] of Object.entries(ON_TEX)) { const q = onTex(p); if (q) { from.push(at(base.v, LM[i])); to.push(q); } else lost++; }
  const list = (pos, n) => Array.from({ length: n }, (_, i) => at(pos, i)), eyeI = at(base.v, LM[39])[1], lipI = at(base.v, LM[57])[1], eyeR = onTex(ON_TEX[39])[1], lipR = onTex(ON_TEX[57])[1];
  const a = shapeMarks(list(base.v, 11248), eyeI, lipI), b = shapeMarks(list(h.pos, h.pos.length / 3), eyeR, lipR); a.forEach((p, i) => { if (p && b[i]) { from.push(p); to.push(b[i]); } });
  const W = warp(from, to), wp = new Float32Array(SKIN * 3); for (let i = 0; i < SKIN; i++) wp.set(W(at(base.v, verts[i])), i * 3);
  // triangles of the avatar's outer skin in a grid of 1.5 cm cells (the mouth and the eyeballs live in the lower part of the texture)
  const C = 1.5, grid = new Map(), ck = (x, y, z) => (x + 64) * 65536 + (y + 64) * 256 + (z + 64), use = [];
  const y0 = 165; for (let t = 0; t < T; t++) { const u = h.uv, v = Math.min(u[t * 6 + 1], u[t * 6 + 3], u[t * 6 + 5]), left = Math.max(u[t * 6], u[t * 6 + 2], u[t * 6 + 4]); if (v < 0.41 && left < 0.36) continue; use.push(t); const lo = [], hi = []; for (let k = 0; k < 3; k++) { const c = [h.pos[t * 9 + k], h.pos[t * 9 + 3 + k], h.pos[t * 9 + 6 + k]].map((x) => (x - (k === 1 ? y0 : 0)) / C); lo[k] = Math.floor(Math.min(...c)); hi[k] = Math.floor(Math.max(...c)); } for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = ck(x, y, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); } }
  const seen = new Int32Array(T).fill(-1), P = h.pos, out = Buffer.alloc(AW * AH * 3), done = new Uint8Array(AW * AH); let stamp = 0, far = 0, count = 0, last = -1;
  const near = (x, y, z) => { // closest point: [distance², triangle, l1, l2]
    const cx = Math.floor(x / C), cy = Math.floor((y - y0) / C), cz = Math.floor(z / C); let bd = 1e9, bt = -1, b1 = 0, b2 = 0; stamp++;
    const test = (t) => { seen[t] = stamp; const a = t * 9, ax = P[a], ay = P[a + 1], az = P[a + 2], e1x = P[a + 3] - ax, e1y = P[a + 4] - ay, e1z = P[a + 5] - az, e2x = P[a + 6] - ax, e2y = P[a + 7] - ay, e2z = P[a + 8] - az, dx = x - ax, dy = y - ay, dz = z - az, d11 = e1x * e1x + e1y * e1y + e1z * e1z, d12 = e1x * e2x + e1y * e2y + e1z * e2z, d22 = e2x * e2x + e2y * e2y + e2z * e2z, d1 = dx * e1x + dy * e1y + dz * e1z, d2 = dx * e2x + dy * e2y + dz * e2z, D = d11 * d22 - d12 * d12 || 1e-9; let s = (d22 * d1 - d12 * d2) / D, q = (d11 * d2 - d12 * d1) / D;
          if (s < 0 || q < 0 || s + q > 1) { const c1 = [Math.max(0, Math.min(1, d1 / d11)), 0], c2 = [0, Math.max(0, Math.min(1, d2 / d22))], m = Math.max(0, Math.min(1, (d2 - d1 + d11 - d12) / (d11 - 2 * d12 + d22 || 1e-9))), c3 = [1 - m, m]; let bb = 1e9; for (const [ss, qq] of [c1, c2, c3]) { const g = (dx - e1x * ss - e2x * qq) ** 2 + (dy - e1y * ss - e2y * qq) ** 2 + (dz - e1z * ss - e2z * qq) ** 2; if (g < bb) { bb = g; s = ss; q = qq; } } }
          const g = (dx - e1x * s - e2x * q) ** 2 + (dy - e1y * s - e2y * q) ** 2 + (dz - e1z * s - e2z * q) ** 2; if (g < bd) { bd = g; bt = t; b1 = s; b2 = q; } };
    if (last >= 0) test(last);
    for (let r = 0; r < (last >= 0 ? 3 : 5); r++) {
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== r) continue; const L = grid.get(ck(cx + i, cy + j, cz + k)); if (!L) continue;
        for (const t of L) if (seen[t] !== stamp) test(t); }
      if (bt >= 0 && bd < (r * C) ** 2) break;
    } last = bt; return [bd, bt, b1, b2]; };
  for (let f = 0; f < S.length; f += 3) {
    const [a, b, c] = [S[f], S[f + 1], S[f + 2]], X = [a, b, c].map((i) => uvs[i * 2] * AW), Y = [a, b, c].map((i) => (1 - uvs[i * 2 + 1]) * AH), D = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (!D) continue;
    for (let y = Math.max(0, Math.floor(Math.min(...Y))); y <= Math.min(AH - 1, Math.ceil(Math.max(...Y))); y++) for (let x = Math.max(0, Math.floor(Math.min(...X))); x <= Math.min(AW - 1, Math.ceil(Math.max(...X))); x++) {
      const o = y * AW + x; if (done[o]) continue; const l0 = ((Y[1] - Y[2]) * (x + 0.5 - X[2]) + (X[2] - X[1]) * (y + 0.5 - Y[2])) / D, l1 = ((Y[2] - Y[0]) * (x + 0.5 - X[2]) + (X[0] - X[2]) * (y + 0.5 - Y[2])) / D, l2 = 1 - l0 - l1; if (l0 < -0.02 || l1 < -0.02 || l2 < -0.02) continue;
      const p = [0, 1, 2].map((k) => wp[a * 3 + k] * l0 + wp[b * 3 + k] * l1 + wp[c * 3 + k] * l2), [g, t, s, q] = near(p[0], p[1], p[2]); if (t < 0) continue; done[o] = 1; count++; if (g > 0.36) far++;
      const r = 1 - s - q, U = h.uv, sx = Math.max(0, Math.min(iw - 1.001, (U[t * 6] * r + U[t * 6 + 2] * s + U[t * 6 + 4] * q) * iw - 0.5)), sy = Math.max(0, Math.min(iw - 1.001, (1 - (U[t * 6 + 1] * r + U[t * 6 + 3] * s + U[t * 6 + 5] * q)) * iw - 0.5)), ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy;
      for (let k = 0; k < 3; k++) { const n = (iy * iw + ix) * 3 + k; out[o * 3 + k] = (px[n] * (1 - fx) + px[n + 3] * fx) * (1 - fy) + (px[n + iw * 3] * (1 - fx) + px[n + iw * 3 + 3] * fx) * fy; }
    }
  }
  for (let r = 0; r < 10; r++) { const add = []; for (let y = 1; y < AH - 1; y++) for (let x = 1; x < AW - 1; x++) { const o = y * AW + x; if (done[o]) continue; for (const q of [o - 1, o + 1, o - AW, o + AW]) if (done[q]) { add.push(o, q); break; } } for (let i = 0; i < add.length; i += 2) { out.copy(out, add[i] * 3, add[i + 1] * 3, add[i + 1] * 3 + 3); done[add[i]] = 1; } } // bleed into the gaps
  if (o.clean) await shaven(out, o); // see SKINS
  const info = await sharp(out, { raw: { width: AW, height: AH, channels: 3 } }).webp({ quality: 86 }).toFile(OUT + id + '.webp');
  say('skin', id, from.length, 'landmarks', lost ? lost + ' lost' : '', (far / count * 100).toFixed(1) + '% of texels more than 6 mm off', (info.size / 1024 | 0) + ' KB');
}

async function shaven(out, { clean, cap }) {
  const ref = await sharp(OUT + clean + '.webp').removeAlpha().raw().toBuffer(), w = new Float32Array(AW * AH), a = [0, 0, 0], b = [0, 0, 0], vw = new Float32Array(SKIN), cheek = new Uint8Array(SKIN); let n = 0;
  for (let i = 0; i < SKIN; i++) { const [x, y, z] = at(mean, i), l = z > front ? lipDist(x, y) : 9; if (verts[i] > 11247) continue; vw[i] = Math.max(ss(0.02, 0.25, hair[i]), l > -0.05 && l < 1.1 && y < noseB[1] - 0.1 ? ss(-0.05, 0.12, l) : 0, ss(cap - 0.9, cap, y), y < chin[1] + 1 && Math.abs(x) < 5 ? 0.6 : 0); cheek[i] = Math.abs(x) > 3 && Math.abs(x) < 5.2 && y > -0.6 && y < 1.4 && z > 4 ? 1 : 0; }
  for (let f = 0; f < S.length; f += 3) { const t = [S[f], S[f + 1], S[f + 2]], X = t.map((i) => uvs[i * 2] * AW), Y = t.map((i) => (1 - uvs[i * 2 + 1]) * AH), D = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (!D) continue; const ck = t.every((i) => cheek[i]);
    for (let y = Math.max(0, Math.floor(Math.min(...Y))); y <= Math.min(AH - 1, Math.ceil(Math.max(...Y))); y++) for (let x = Math.max(0, Math.floor(Math.min(...X))); x <= Math.min(AW - 1, Math.ceil(Math.max(...X))); x++) { const l0 = ((Y[1] - Y[2]) * (x + 0.5 - X[2]) + (X[2] - X[1]) * (y + 0.5 - Y[2])) / D, l1 = ((Y[2] - Y[0]) * (x + 0.5 - X[2]) + (X[0] - X[2]) * (y + 0.5 - Y[2])) / D, l2 = 1 - l0 - l1; if (l0 < -0.02 || l1 < -0.02 || l2 < -0.02) continue; const o = y * AW + x; w[o] = Math.max(w[o], vw[t[0]] * l0 + vw[t[1]] * l1 + vw[t[2]] * l2); if (ck) { n++; for (let k = 0; k < 3; k++) { a[k] += out[o * 3 + k]; b[k] += ref[o * 3 + k]; } } } }
  const k = a.map((x, i) => x / b[i]); for (let i = 0; i < w.length; i++) if (w[i] > 0) for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.max(0, Math.min(255, Math.round(out[i * 3 + c] * (1 - Math.min(1, w[i])) + ref[i * 3 + c] * k[c] * Math.min(1, w[i])))); say('shaven with tone', k.map((x) => x.toFixed(2)).join(' '), n, 'texels of cheek');
}

// ---- where the beard grows, which way, and which of the barber's strokes a spot belongs to (on the average face; it moves with the rest)
const B = base.v, L = (i) => at(B, LM[i]), mouthR = L(48), mouthL = L(54), noseB = L(33), lipT = L(51), lipB = L(57), chin = shapeMarks(Array.from({ length: 11248 }, (_, i) => at(B, i)), L(39)[1], lipB[1])[0], ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LIPS = [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59].map((i) => L(i));
const inLips = (x, y) => { let c = false; for (let i = 0, j = LIPS.length - 1; i < LIPS.length; j = i++) { const [xi, yi] = LIPS[i], [xj, yj] = LIPS[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const lipDist = (x, y) => { let d = 1e9; for (let i = 0, j = LIPS.length - 1; i < LIPS.length; j = i++) { const [ax, ay] = LIPS[j], [bx, by] = LIPS[i], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t)); } return inLips(x, y) ? -d : d; };
const EAR = shapeMarks(Array.from({ length: 11248 }, (_, i) => at(B, i)), L(39)[1], lipB[1])[2], sideZ = L(16)[2];
const REGIONS = ['cheekR', 'jawR', 'neckR', 'cheekL', 'jawL', 'neckL', 'chin', 'throat', 'moustache'];
const vNormal = (P, idx) => { const n = new Float32Array(P.length); for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; } } for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; };
const mean = pick(B), nrm = vNormal(mean, S), hair = new Float32Array(SKIN), grain = new Float32Array(SKIN * 3), region = new Uint8Array(SKIN), front = L(4)[2];
for (let i = 0; i < SKIN; i++) {
  const [x, y, z] = at(mean, i), ax = Math.abs(x), nz = nrm[i * 3 + 2], ny = nrm[i * 3 + 1], vi = verts[i]; if (vi > 11247) continue; // inside of the mouth and eyes
  // cheek line: from the sideburn in front of the ear down to a little above the corner of the mouth
  const cornerX = Math.abs(mouthR[0]), lineY = mouthR[1] + 1.1 + Math.max(0, (ax - cornerX) / (6.9 - cornerX)) ** 1.6 * 3.7, side = ss(-0.7, 0.9, lineY - y);
  const sideburn = ss(6.0, 6.7, ax) * ss(L(36)[1] - 0.2, L(36)[1] - 1.8, y) * ss(sideZ - 0.4, sideZ + 0.5, z) * ss(sideZ + 3.1, sideZ + 1.7, z);
  const back = ss(sideZ - 1.6, sideZ + 0.5, z), neckLow = ss(chin[1] - 5.6, chin[1] - 3.0, y + ax * 0.2), ear = ax > 7.4 && y > mouthR[1] - 0.6 ? ss(7.9, 7.4, ax) : 1;
  const lips = z > front ? ss(0.12, 0.42, lipDist(x, y)) : 1, nose = y > noseB[1] - 0.25 && ax < 2.4 ? 0 : 1;
  const mou = y > mouthR[1] && ax < cornerX + 0.9 && z > front ? ss(noseB[1] + 0.1 - Math.max(0, ax - 1.1) * 0.5, noseB[1] - 0.6 - Math.max(0, ax - 1.1) * 0.5, y) * ss(cornerX + 0.9, cornerX + 0.1, ax) : 0;
  let hv = Math.max(y < lineY + 0.8 && (ax > cornerX - 0.2 || y < mouthR[1]) ? side * (y > mouthR[1] ? ss(cornerX - 0.2, cornerX + 0.6, ax) : 1) : 0, sideburn, mou) * back * neckLow * ear * lips * nose;
  const soul = y < lipB[1] + 0.2 && y > chin[1] + 0.6 && ax > 0.9 && ax < 2.2 ? 0.75 : 1; hair[i] = Math.max(0, Math.min(1, hv * soul));
  // which way it grows: down on the cheeks, back along the jaw, down on the throat, outwards on the upper lip
  const under = ss(-0.25, -0.75, ny), neck = y < chin[1] - 1.6 || under > 0.5; let g;
  if (mou > 0.3) g = [Math.sign(x) * 0.55, -1, 0]; else if (neck) g = [0, -1, -0.35]; else if (ax < 2.4) g = [x * 0.12, -1, 0]; else g = [0, -1, -0.28];
  const n = [nrm[i * 3], ny, nz], d = g[0] * n[0] + g[1] * n[1] + g[2] * n[2]; g = g.map((c, k) => c - n[k] * d); let l = Math.hypot(...g); if (l < 0.15) { g = [0, 0, -1]; l = 1; } grain.set(g.map((c) => c / l), i * 3);
  region[i] = mou > 0.3 ? 8 : neck ? (ax < 2.2 ? 7 : x < 0 ? 2 : 5) : ax < 2.5 ? 6 : y > mouthR[1] - 1.4 ? (x < 0 ? 0 : 3) : (x < 0 ? 1 : 4);
}

if (ONLY && ONLY !== 'geometry') { await skin(ONLY); process.exit(); }

// ---- how much light gets into the nose and the ears (rays from each vertex; everywhere else stays open)
const ao = Uint8Array.from({ length: SKIN }, (_, i) => (verts[i] > 11247 ? 70 : 255)); // the kit lists the mouth and eye sockets after the outer skin
for (const box of [(x, y, z) => Math.abs(x) < 2.6 && y > noseB[1] - 1 && y < noseB[1] + 2.4 && z > front, (x, y, z) => x > 6.2 && y > -6.5 && y < 6 && z > -5 && z < 5, (x, y, z) => x < -6.2 && y > -6.5 && y < 6 && z > -5 && z < 5]) {
  const vs = [], T = []; for (let i = 0; i < SKIN; i++) if (box(...at(mean, i))) vs.push(i); const has = new Set(vs); for (let f = 0; f < S.length; f += 3) if (has.has(S[f]) || has.has(S[f + 1]) || has.has(S[f + 2])) { const p = at(mean, S[f]), q = at(mean, S[f + 1]), r = at(mean, S[f + 2]); T.push(...p, ...q.map((x, k) => x - p[k]), ...r.map((x, k) => x - p[k])); }
  const tris = Float32Array.from(T), RAYS = 28;
  for (const i of vs) { const n = at(nrm, i), o = at(mean, i).map((x, k) => x + n[k] * 0.03); let open = 0, all = 0;
    for (let r = 0; r < RAYS; r++) { const h = 1 - 2 * (r + 0.5) / RAYS, a = r * 2.39996, q = Math.sqrt(1 - h * h), d = [q * Math.cos(a), h, q * Math.sin(a)], c = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (c < 0.05) continue; all += c; let hit = false;
      for (let t = 0; t < tris.length && !hit; t += 9) { const e1x = tris[t + 3], e1y = tris[t + 4], e1z = tris[t + 5], e2x = tris[t + 6], e2y = tris[t + 7], e2z = tris[t + 8], px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue; const tx = o[0] - tris[t], ty = o[1] - tris[t + 1], tz = o[2] - tris[t + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) continue; const l = (e2x * qx + e2y * qy + e2z * qz) / det; hit = l > 0.02 && l < 4; }
      if (!hit) open += c; }
    ao[i] = Math.round(255 * open / (all || 1)); }
}
say('shade in nose and ears', ao.filter((x) => x < 128).length, 'dark vertices');

// ---- the points a shave is judged by: spread evenly over the beard, each tied to a triangle so it moves with the face
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const area = [], tri = []; let sum = 0;
for (let f = 0; f < S.length; f += 3) { const [a, b, c] = [S[f], S[f + 1], S[f + 2]]; if ((hair[a] + hair[b] + hair[c]) / 3 < 0.5) continue; const p = at(mean, a), q = at(mean, b), r = at(mean, c), u = q.map((x, k) => x - p[k]), v = r.map((x, k) => x - p[k]); sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; area.push(sum); tri.push(f / 3); }
const pts = [], cand = []; for (let i = 0; i < 26000; i++) { const s = rnd() * sum; let lo = 0, hi = area.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < s) lo = m + 1; else hi = m; } let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const f = tri[lo] * 3, p = [0, 1, 2].map((k) => mean[S[f] * 3 + k] * (1 - u - v) + mean[S[f + 1] * 3 + k] * u + mean[S[f + 2] * 3 + k] * v); cand.push([p, tri[lo], u, v]); }
const GAP = Math.sqrt(sum / 1500) * 0.82, cell = new Map(); for (const c of cand) { const k = c[0].map((x) => Math.floor(x / GAP)); let ok = true; for (let i = -1; i < 2 && ok; i++) for (let j = -1; j < 2 && ok; j++) for (let m = -1; m < 2 && ok; m++) for (const q of cell.get([k[0] + i, k[1] + j, k[2] + m].join()) || []) if (Math.hypot(q[0] - c[0][0], q[1] - c[0][1], q[2] - c[0][2]) < GAP) { ok = false; break; } if (!ok) continue; const s = k.join(); if (!cell.has(s)) cell.set(s, []); cell.get(s).push(c[0]); pts.push(c); }
say('beard', sum.toFixed(0), 'cm²,', pts.length, 'points', GAP.toFixed(2), 'cm apart;', REGIONS.map((r, i) => r + ' ' + pts.filter((p) => region[S[p[1] * 3]] === i).length).join(', '));

// ---- pack: positions in 1/1000 cm as int16 (±32 cm), expression offsets the same way and only where something moves
const chunks = [], head = { v: V, skin: SKIN, regions: REGIONS, parts: {}, faces: {}, expressions: {}, landmarks: {} }; let off = 0;
const put = (a) => { while (off % 4) { chunks.push(Buffer.alloc(1)); off++; } const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = [off, a.length]; chunks.push(b); off += b.length; return o; };
const q16 = (f) => Int16Array.from(f, (x) => Math.max(-32767, Math.min(32767, Math.round(x * 1000))));
head.uv = put(Uint16Array.from(uvs, (x) => Math.round(Math.max(0, Math.min(1, x)) * 65535)));
for (const p of ORDER) head.parts[p] = { index: put(Uint16Array.from(parts[p].idx)), v: parts[p].v };
head.hair = put(Uint8Array.from(hair, (x) => Math.round(x * 255))); head.region = put(region); head.ao = put(ao); head.grain = put(Int8Array.from(grain, (x) => Math.round(x * 127)));
head.points = { tri: put(Uint16Array.from(pts, (p) => p[1])), bary: put(Uint8Array.from(pts.flatMap((p) => [Math.round(p[2] * 255), Math.round(p[3] * 255)]))) };
const eyeMid = (P, part) => { const s = [0, 0, 0], r = parts[part].v; for (let i = r[0]; i < r[1]; i++) for (let k = 0; k < 3; k++) s[k] += P[i * 3 + k] / (r[1] - r[0]); return s.map((x) => +x.toFixed(3)); };
for (const [name, p] of Object.entries(faces)) { const P = pick(p); head.faces[name] = { pos: put(q16(P)), skin: FACES[name].skin, eyes: [eyeMid(P, 'eyeL'), eyeMid(P, 'eyeR')], marks: Object.fromEntries(LM.map((v, i) => [i, at(p, v).map((x) => +x.toFixed(2))])) }; }
for (const [name, list] of Object.entries(EXPRESSIONS)) {
  const d = new Float32Array(N * 3); for (const [shape, w] of list) { const s = delta(shape); for (let i = 0; i < d.length; i++) d[i] += s[i] * w; }
  const p = pick(d), at_ = [], mv = []; for (let i = 0; i < V; i++) if (Math.hypot(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]) > 0.004) { at_.push(i); mv.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); } head.expressions[name] = { at: put(Uint16Array.from(at_)), move: put(q16(mv)) };
}
writeFileSync(OUT + 'head.bin', Buffer.concat(chunks)); writeFileSync(OUT + 'head.json', JSON.stringify(head));
say('head.bin', (off / 1024 | 0) + ' KB,', Object.keys(head.faces).length, 'faces,', Object.keys(head.expressions).length, 'expressions');
if (!ONLY) await Promise.all([...new Set(Object.values(FACES).map((f) => f.skin))].map((id) => new Promise((ok) => spawn(process.execPath, [process.argv[1], id], { stdio: 'inherit' }).on('exit', ok))));
