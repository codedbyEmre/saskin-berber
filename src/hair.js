// Hair on the head: where it grows on each customer, and the layers that draw it (the same trick as the beard, only longer and combed).
import * as THREE from 'three';
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// front: height of the hairline in the middle; corner: how far it goes back at the temples; crown: how bald the top is (0..1); side: how far forward the sides come
export const HAIR = {
  hikmet: { color: '#8f8a83', root: '#5d554d', front: 10.4, corner: 2.9, crown: 0.72, side: 4.3, burn: -0.6, length: 0.7, grey: 0.5, sweep: 0.3 },
  yasar: { color: '#4a2c1a', root: '#3a2417', front: 10.0, corner: 2.6, crown: 0.3, side: 5.0, burn: -1.0, length: 0.75, grey: 0, sweep: 0.1 },
  cemal: { color: '#17100c', root: '#17110d', front: 9.6, corner: 1.2, crown: 0, side: 4.7, burn: 0.6, length: 0.85, grey: 0, sweep: 0.55, curl: 1 },
  serkan: { color: '#1a1310', root: '#17120f', front: 9.9, corner: 2.4, crown: 0, side: 3.8, burn: 0.2, length: 1.35, grey: 0, sweep: 0.85 },
};
// 0..1 at a point of the resting head
export function grows(h, x, y, z) {
  if (y < -8 || z > 10.5) return 0; const ax = Math.abs(x), t = Math.min(1, ax / 6.2);
  const front = ss(-0.5, 0.7, y - (h.front - 0.35 * t * t + h.corner * 0.8 * Math.exp(-(((ax - 4.4) / 1.5) ** 2)) * ss(0.5, 4, z) - 6 * ss(5.9, 7.2, ax))) * (z > 0 ? 1 : ss(-1, 1, y - 6)); // above the forehead
  const side = ss(h.side + 0.45, h.side - 0.5, z + Math.max(0, 3 - y) * 0.35) * ss(h.burn - 0.5, h.burn + 0.7, y) * ss(4.5, 5.8, ax);
  const back = ss(-1.2, -3, z) * ss(-6.4, -4.6, y + ax * 0.1); let v = Math.max(front, side, back);
  if (ax > 7.7 && y < 4.5 && z > -3) return 0; if (ax > 6.6 && z < 3.2 && z > -3.4 && y < 4.9) v *= Math.max(ss(3.7, 4.9, y), z > 1.9 ? ss(1.9, 2.5, z) : ss(-2.6, -3.4, z), ss(7.5, 7.1, ax) * ss(3, 4, y)); // the ear stays free
  if (h.crown) v *= 1 - h.crown * ss(7.6, 10.2, y) * ss(6.2, 3.6, ax); return v;
}
const CELLS = 'const vec2 HAIRS = vec2(520.0, 150.0);\n';
export function hairMesh(head, h, { noise, layers = 18 }) {
  const n = head.ns, R = head.rest, N = head.nor, a = new Uint8Array(head.n), comb = new Int8Array(head.n * 3), S = head.skinIndex, idx = [], v = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const o = i * 3, x = R[o], y = R[o + 1], z = R[o + 2]; a[i] = Math.round(255 * grows(h, x, y, z)); m.set(N[o], N[o + 1], N[o + 2]); const top = ss(5, 9, y); v.set(x * 0.05 + h.sweep * 0.5 * top, (1 - top) * -0.75 + 0.25 * top, -1).addScaledVector(m, 0); v.addScaledVector(m, -v.dot(m)).normalize(); comb.set([v.x * 127, v.y * 127, v.z * 127], o); }
  for (let i = 0; i < S.length; i += 3) if (a[S[i]] + a[S[i + 1]] + a[S[i + 2]] > 24) idx.push(S[i], S[i + 1], S[i + 2]);
  const src = head.geo('skin', Uint16Array.from(idx)), g = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) if (!['hair', 'ao', 'grain', 'lid', 'notch'].includes(k)) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); g.instanceCount = layers; g.setAttribute('scalp', new THREE.BufferAttribute(a, 1, true)); g.setAttribute('comb', new THREE.BufferAttribute(comb, 3, true));
  const L = new Float32Array(layers); for (let i = 0; i < layers; i++) L[i] = (i + 0.4) / layers; g.setAttribute('layer', new THREE.InstancedBufferAttribute(L, 1));
  const M = new THREE.MeshPhysicalMaterial({ color: h.color, roughness: h.curl ? 0.75 : 0.6, specularIntensity: 0.16, envMapIntensity: 0.6, alphaToCoverage: true, side: THREE.DoubleSide });
  M.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { noiseT: { value: noise }, len: { value: h.length }, grey: { value: h.grey }, curl: { value: h.curl || 0 } });
    s.vertexShader = 'attribute float scalp, layer; attribute vec3 comb; uniform float len, curl; varying float vL, vS; varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vL = layer; vS = scalp; vU = uv; float full = (0.3 + 0.7 * smoothstep(0.2, 1.0, scalp)) * mix(0.42, 1.0, smoothstep(6.0, 10.0, position.y)); vec3 transformed = position + (normal * (layer * mix(0.62, 0.75, curl) + 0.10 * layer * layer) + comb * (layer * 0.45 + layer * layer * 0.7) * (1.0 - 0.6 * curl)) * len * full;');
    s.fragmentShader = 'uniform sampler2D noiseT; uniform float grey, curl; varying float vL, vS; varying vec2 vU;\n' + CELLS + s.fragmentShader.replace('#include <map_fragment>', `
        vec4 wn = texture2D(noiseT, vU * vec2(17.0, 9.0)), lk = texture2D(noiseT, vU * vec2(26.0, 5.0)); float lock = mix(lk.a, texture2D(noiseT, vU * vec2(13.0, 9.0)).a, curl);
        vec2 q = vU * mix(HAIRS, vec2(430.0, 290.0), curl) + (wn.ga - 0.5) * mix(vec2(3.4, 1.6), vec2(6.0, 6.0) * vL, curl), id = floor(q); vec4 nz = texture2D(noiseT, (id + 0.5) / 256.0);
        float grow = step(0.05 + nz.g * 0.9 * (0.6 + 0.4 * wn.a), vS) * (0.5 + 0.5 * nz.r) * (0.45 + 1.0 * lock) * smoothstep(0.18, 0.75, vS);
        vec2 c = fract(q) - 0.5 - (nz.gb - 0.5) * vec2(0.5, 0.3); c.y *= 0.5; float d = length(c), thick = mix(0.56, 0.17, vL / max(grow, 0.02));
        float a = (vL < grow) ? 1.0 - smoothstep(thick - fwidth(d), thick + fwidth(d) * 0.5, d) : 0.0; if (a < 0.03) discard; diffuseColor.a = a;
        diffuseColor.rgb *= (0.22 + 1.0 * vL) * (0.7 + 0.6 * nz.b) * (0.6 + 0.8 * lock) * mix(1.0, step(0.34, nz.g) * 0.95 + 0.25, grey);`);
  };
  const o = new THREE.Mesh(g, M); o.frustumCulled = false; o.castShadow = false; o.scalp = a; return o;
}
