// Beard and overgrown hair of the people who wait, so that they look in the sofa as they will in the chair. Packed by tools/build-hair.mjs.
import * as THREE from 'three'; import { lockMesh } from './locks.js'; import { noiseTexture } from './skin.js'; import { LOOK } from './look.js';
const OUT = '/assets/people/';
export async function loadWild() {
  const [info, bin] = await Promise.all([fetch(OUT + 'hair.json').then((r) => r.json()), fetch(OUT + 'hair.bin').then((r) => r.arrayBuffer())]), get = (A, [o, n], k = 1) => (k === 1 ? new A(bin, o, n) : Float32Array.from(new A(bin, o, n), (v) => v / k)); let noise = null;
  return { has: (id) => !!info[id], hairy: (id) => info[id].roots.n > 0,
    // the beard: the avatar's own face, drawn a few times further out; it moves with the mouth because it shares bones and shapes
    beard(id, face, lit, layers) {
      const d = info[id], src = face.geometry, B = get(Uint8Array, d.beard), idx = [], T = src.index.array; for (let i = 0; i < T.length; i += 3) if (B[T[i]] + B[T[i + 1]] + B[T[i + 2]] > 30) idx.push(T[i], T[i + 1], T[i + 2]);
      const g = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.morphAttributes = src.morphAttributes; g.morphTargetsRelative = true; g.setIndex(new THREE.BufferAttribute(Uint16Array.from(idx), 1)); g.setAttribute('hair', new THREE.BufferAttribute(B, 1, true)); { const G = new Float32Array(B.length * 3); G.set(get(Int8Array, d.grain, 127)); g.setAttribute('grain', new THREE.BufferAttribute(G, 3)); } const L = Float32Array.from({ length: layers }, (_, i) => i / (layers - 1)); g.setAttribute('layer', new THREE.InstancedBufferAttribute(L, 1)); g.instanceCount = layers;
      const look = LOOK[id], m = new THREE.MeshStandardMaterial({ color: look.beard, roughness: 0.7, envMapIntensity: 0.5, alphaToCoverage: true, side: THREE.DoubleSide }); lit(m); const was = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => { was(s, r); Object.assign(s.uniforms, { noiseT: { value: noise ??= noiseTexture() }, grey: { value: look.grey || 0 } }); s.vertexShader = 'attribute float hair, layer; attribute vec3 grain; varying float vL, vHair; varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vL = layer; vHair = hair; vU = uv; vec3 transformed = position + normal * (0.03 + 0.42 * layer) + grain * (0.2 + 0.4 * layer) * layer;');
        s.fragmentShader = 'uniform sampler2D noiseT; uniform float grey; varying float vL, vHair; varying vec2 vU;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec2 q = vU * vec2(640.0, 380.0), id = floor(q); vec4 nz = texture2D(noiseT, (id + 0.5) / 256.0); float lump = texture2D(noiseT, vU * 9.0).a, area = smoothstep(0.30, 0.95, vHair + (lump - 0.5) * 0.7), d = length((fract(q) - 0.5) * vec2(1.0, 0.7));
          float a = vL < 0.01 ? area * 0.72 : (vL < area * (0.4 + 0.6 * nz.r) * (0.75 + 0.5 * lump) ? 1.0 - smoothstep(mix(0.62, 0.28, vL), mix(0.75, 0.42, vL), d) : 0.0); if (a < 0.04) discard; diffuseColor.a = a; diffuseColor.rgb *= (0.7 + 1.5 * vL * vL) * (0.6 + 0.8 * nz.b) * mix(1.0, step(0.38, nz.g) * 0.9 + 0.22, grey);`); }; m.customProgramCacheKey = () => 'waiting-beard';
      const o = new THREE.SkinnedMesh(g, m); o.updateMorphTargets(); return o;
    },
    // the locks: stiff, they ride on the bone of the head
    locks(id, lit) { const r = info[id].roots, o = { n: r.n, pos: get(Int16Array, r.pos, 100), nor: get(Int8Array, r.nor, 127), comb: get(Int8Array, r.comb, 127), len: get(Uint8Array, r.len, 30), seed: get(Uint8Array, r.seed, 255), zone: new Uint8Array(r.n) }; return lockMesh(o, id, { noise: noise ??= noiseTexture(), wide: 1.5, lit }); },
  };
}
