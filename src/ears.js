// The hairs on the ears that only a flame can take: where they stand on the resting head, and how they look and burn.
import * as THREE from 'three';
import { rayMesh } from './head.js';
const MANY = { trial: 17, hikmet: 26, yasar: 21, cemal: 18, serkan: 11 }, LONG = { trial: 1.2, hikmet: 1.6, yasar: 1.35, cemal: 1.2, serkan: 1 };
export const EAR = [0.6, 0.4]; // height and depth of the middle of the ear
export function earHairs(head, id) {
  let s = 77 + id.charCodeAt(0) * 13; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, l = [], O = { x: 0, y: 0, z: 0 }, D = { x: 0, y: 0, z: 0 };
  for (const ear of [0, 1]) { const m = ear ? -1 : 1; for (let k = 0, got = 0; got < MANY[id] && k < 200; k++) { // most of them grow out of the ear, some on its rim
    const rim = rnd() < 0.36, a = rnd() * 6.283, r = Math.sqrt(rnd()), y = rim ? -0.4 + rnd() * 3.4 : EAR[0] + Math.sin(a) * r * 1.0, z = rim ? -0.75 - rnd() * 0.8 : EAR[1] + 0.25 + Math.cos(a) * r * 0.8; Object.assign(O, { x: 20 * m, y, z }); D.x = -m; const h = rayMesh(head.rest, head.nor, head.skinIndex, O, D); if (!h || h.p.x * m < 6.2) continue;
    const d = new THREE.Vector3(m * (0.9 + rnd() * 0.5), (rnd() - 0.42) * 1.1, (rnd() - 0.4) * 1.3).addScaledVector(h.n, 0.5).normalize(); l.push({ p: h.p, d, len: (rim ? 0.75 : 1.15) * (0.7 + rnd() * 0.6) * (LONG[id] || 1), ear, seed: rnd() }); got++; } }
  const n = l.length, o = { n, pos: new Float32Array(n * 3), dir: new Float32Array(n * 3), len: new Float32Array(n), ear: new Uint8Array(n), seed: new Float32Array(n) }; l.forEach((h, i) => { h.p.toArray(o.pos, i * 3); h.d.toArray(o.dir, i * 3); o.len[i] = h.len; o.ear[i] = h.ear; o.seed[i] = h.seed; }); return o;
}
// thin curved hairs; `burn(i)` lets one shrink to nothing with a glowing tip. hint: 0..1, how much they shine to be found
export function earMesh(hairs, color, hint) {
  const S = 6, g = new THREE.InstancedBufferGeometry(), p = [], idx = []; for (let j = 0; j <= S; j++) for (const x of [-1, 1]) p.push(x, j / S, 0); for (let j = 0; j < S; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.instanceCount = hairs.n;
  const left = new THREE.InstancedBufferAttribute(new Float32Array(hairs.n).fill(1), 1).setUsage(THREE.DynamicDrawUsage), info = new Float32Array(hairs.n * 2); for (let i = 0; i < hairs.n; i++) { info[i * 2] = hairs.len[i]; info[i * 2 + 1] = hairs.seed[i]; }
  g.setAttribute('root', new THREE.InstancedBufferAttribute(hairs.pos, 3)); g.setAttribute('dir', new THREE.InstancedBufferAttribute(hairs.dir, 3)); g.setAttribute('info', new THREE.InstancedBufferAttribute(info, 2)); g.setAttribute('left', left);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(color) }, hint }, vertexShader: `attribute vec3 root, dir; attribute vec2 info; attribute float left; varying float vT, vB; uniform float hint;
      void main(){ float t = position.y * left, L = info.x; vT = position.y; vB = left; vec3 side = normalize(cross(dir, vec3(0.0, 1.0, 0.2))), q = root + dir * t * L + (side * (info.y - 0.5) * 0.7 + vec3(0.0, -0.32, 0.0)) * t * t * L; // it bends under its own weight
        vec4 v = modelViewMatrix * vec4(q, 1.0); vec3 a = (modelViewMatrix * vec4(dir, 0.0)).xyz; vec2 w = normalize(vec2(-a.y, a.x) + 1e-4); v.xy += w * position.x * mix(0.055, 0.016, position.y) * step(0.001, left) * (1.0 + hint * 0.5); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying float vT, vB; uniform vec3 col; uniform float hint; void main(){ vec3 c = col * (0.75 + 0.9 * vT) + vec3(0.85, 0.5, 0.16) * hint * (0.4 + 0.6 * vT); c = mix(c, vec3(9.0, 2.6, 0.4), (1.0 - step(0.999, vB)) * smoothstep(0.35, 1.0, vT)); gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m), live = new Set(); o.frustumCulled = false; o.matrixAutoUpdate = false; o.burn = (i) => live.add(i); o.step = (dt) => { if (!live.size) return; for (const i of live) { left.array[i] = Math.max(0, left.array[i] - dt * 4.5); if (!left.array[i]) live.delete(i); } left.needsUpdate = true; }; return o;
}
