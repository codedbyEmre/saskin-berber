// Everybody but the customer in the chair: one skeleton, one set of movements, a face that can talk. Metres, feet on the floor, facing +z.
import * as THREE from 'three';
import { four } from './light.js'; import { loadWild } from './wild.js';
const OUT = '/assets/people/', half = (n) => n / 32767, UPPER = /Neck|Head|Clavicle|UpperArm|Forearm|Hand|Finger|Spine1|Spine2/;

export async function loadPeople(phone) {
  const [info, wild, near, street, moves] = await Promise.all([fetch(OUT + 'people.json').then((r) => r.json()), loadWild(), ...['near', 'street', 'moves'].map((f) => fetch(OUT + f + '.bin').then((r) => r.arrayBuffer()))]), T = new THREE.TextureLoader(), clips = new Map();
  // a movement; opts.part keeps only some bones, opts.still takes the way forward out of a walk
  const clip = (name, { part = null, still = true, hip = 1, fingers = true } = {}) => {
    const key = [name, part, still, hip.toFixed(2), fingers].join(); if (clips.has(key)) return clips.get(key); const m = info.moves[name], times = Float32Array.from({ length: m.n }, (_, i) => i / m.fps), rot = new Int16Array(moves, ...m.rot), way = new Int16Array(moves, ...m.way), tracks = [];
    m.bones.forEach((b, j) => { const up = UPPER.test(b); if ((!fingers && /Finger/.test(b)) || (part === 'upper' && !up) || (part === 'lower' && up)) return; tracks.push(new THREE.QuaternionKeyframeTrack(b + '.quaternion', times, Float32Array.from(rot.subarray(j * m.n * 4, (j + 1) * m.n * 4), half))); });
    const last = way[(m.n - 1) * 3 + 2] / 50; if (part !== 'upper') tracks.push(new THREE.VectorKeyframeTrack('root.position', times, Float32Array.from(way, (v, i) => (i % 3 === 2 && still ? v / 50 - last * (i - 2) / 3 / (m.n - 1) : v / 50) * hip))); const c = new THREE.AnimationClip(key, times.at(-1), tracks); c.pace = last / 100 / c.duration * hip; clips.set(key, c); return c;
  };
  const get = (bin, A, [o, n]) => new A(bin, o, n);
  function person(name, light, turn = null, shaggy = false) {
    const d = info.people[name], bin = d.far ? street : near, group = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(0.01); group.add(body); const bones = d.bones.map((b) => { const o = new THREE.Bone(); o.name = b.n; o.position.fromArray(b.t); o.quaternion.fromArray(b.q); return o; }); d.bones.forEach((b, i) => { if (b.p >= 0) bones[b.p].add(bones[i]); else body.add(bones[i]); }); body.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(body.matrixWorld).invert(), skeleton = new THREE.Skeleton(bones, bones.map((b) => new THREE.Matrix4().multiplyMatrices(inv, b.matrixWorld).invert())), sh = four(), meshes = [], tex = (f, data) => { const t = T.load(OUT + f + '.webp'); t.flipY = false; if (!data) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    for (const kind in d.parts) {
      const p = d.parts[kind], g = new THREE.BufferGeometry(), A = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm)); g.setIndex(new THREE.BufferAttribute(get(bin, Uint16Array, p.index), 1)); A('position', Float32Array.from(get(bin, Int16Array, p.pos), (v) => v / 100), 3); A('normal', get(bin, Int8Array, p.nor), 3, true); A('uv', Float32Array.from(get(bin, Int16Array, p.uv), (v, i) => i % 2 ? 1 - v / 8192 : v / 8192), 2); A('skinIndex', get(bin, Uint8Array, p.si), 4); A('skinWeight', get(bin, Uint8Array, p.sw), 4, true);
      if (p.morph) { g.morphTargetsRelative = true; g.morphAttributes.position = p.morph.map((m) => { const a = new Float32Array(p.v * 3), at = get(near, Uint16Array, m.at), mv = get(near, Int16Array, m.move); at.forEach((v, i) => { for (let k = 0; k < 3; k++) a[v * 3 + k] = mv[i * 3 + k] / 1000; }); return new THREE.BufferAttribute(a, 3); }); }
      const m = new THREE.MeshStandardMaterial({ map: tex(name + '_' + kind), roughness: kind === 'head' ? 0.62 : 0.88, envMapIntensity: 0.6 }); if (kind === 'body' && !d.far && !phone) m.normalMap = tex(name + '_body_n', true); if (kind === 'opacity') { m.alphaTest = 0.35; m.side = THREE.DoubleSide; m.roughness = 0.7; } light.put(m, 'grid', sh, turn);
      const mesh = new THREE.SkinnedMesh(g, m); mesh.bind(skeleton, body.matrixWorld.clone().multiply(new THREE.Matrix4())); mesh.bindMode = 'attached'; mesh.bindMatrix.identity(); mesh.bindMatrixInverse.identity(); mesh.frustumCulled = false; mesh.castShadow = kind !== 'opacity'; mesh.receiveShadow = true; mesh.updateMorphTargets(); meshes.push(mesh); body.add(mesh);
    }
    // not yet shaved, not yet cut: `groom` says what of it is still there
    let beard = null, locks = null; if (shaggy && wild.has(name)) { const lit = (m) => light.put(m, 'grid', sh, turn), i = bones.findIndex((b) => b.name === 'Head'); beard = wild.beard(name, meshes[Object.keys(d.parts).indexOf('head')], lit, phone ? 5 : 8); beard.bind(skeleton, body.matrixWorld.clone()); beard.bindMode = 'attached'; beard.bindMatrix.identity(); beard.bindMatrixInverse.identity(); beard.frustumCulled = false; beard.receiveShadow = true; meshes.push(beard); body.add(beard); if (wild.hairy(name)) { locks = wild.locks(name, lit); locks.matrixAutoUpdate = false; locks.matrix.copy(skeleton.boneInverses[i]); bones[i].add(locks); } }
    const mixer = new THREE.AnimationMixer(body), bone = Object.fromEntries(bones.map((b) => [b.name, b])), hip = d.bones[0].t[1] / 90; let acts = [];
    const P = { name, group, body, bone, mixer, sh, meshes, hip, groom({ beard: b, hair: h }) { if (beard) beard.visible = b; if (locks) locks.visible = h; }, face: Object.fromEntries(info.shapes.map((k) => [k, 0])), goal: {}, look: { x: 0, y: 0, tx: 0, ty: 0, k: 0 }, speaking: 0, syl: 0, blinkIn: 1 + Math.random() * 3, blinkT: -1,
      // cross-fades to a movement (or to several that share the body between them)
      play(list, fade = 0.5, o = {}) { const next = [].concat(list).map((c) => { const a = mixer.clipAction(c); a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = true; a.time = o.at ?? 0; a.timeScale = o.speed || 1; a.setEffectiveWeight(1); a.fadeIn(fade); a.play(); return a; }); for (const a of acts) if (!next.includes(a)) a.fadeOut(fade); acts = next; return next[0]; },
      lightAt(v) { light.at(v, sh.value); },
      step(dt) { mixer.update(dt); if (near && !d.far) face(P, dt); }
    }; return P;
  }
  // the face: talking, blinking, moods; and the head that turns to whoever is meant
  const VIS = [{ open: 0.5 }, { open: 0.25, funnel: 0.7 }, { open: 0.2, stretch: 0.5 }, { pucker: 0.6, open: 0.05 }, { open: 0.65 }, { press: 0.4 }, { open: 0.3, smile: 0.25 }], X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), w = new THREE.Quaternion(), e = new THREE.Euler();
  function face(P, dt) {
    const g = { ...P.goal }; if (P.speaking > 0) { P.speaking -= dt; P.syl -= dt; if (P.syl <= 0) { P.syl = 0.08 + Math.random() * 0.12; P.vis = VIS[Math.random() * VIS.length | 0]; } for (const k in P.vis) g[k] = (g[k] || 0) + P.vis[k]; }
    P.blinkIn -= dt; if (P.blinkIn < 0) { P.blinkIn = 1.8 + Math.random() * 4; P.blinkT = 0; } if (P.blinkT >= 0) { P.blinkT += dt; g.blink = Math.max(g.blink || 0, 1 - Math.abs(P.blinkT / 0.08 - 1)); if (P.blinkT > 0.16) P.blinkT = -1; }
    let i = 0; for (const k in P.face) { P.face[k] += ((g[k] || 0) - P.face[k]) * (1 - Math.exp(-dt * (k === 'blink' ? 40 : 15))); for (const m of P.meshes) if (m.morphTargetInfluences?.length) m.morphTargetInfluences[i] = P.face[k]; i++; }
    const L = P.look; L.x += (L.tx - L.x) * (1 - Math.exp(-dt * 4)); L.y += (L.ty - L.y) * (1 - Math.exp(-dt * 4)); if (Math.abs(L.x) + Math.abs(L.y) > 0.002) for (const [b, k] of [[P.bone.Neck, 0.45], [P.bone.Head, 0.55]]) { P.body.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(w); P.group.getWorldQuaternion(q); w.premultiply(q.invert()); e.set(L.y * k, L.x * k, 0, 'YXZ'); q.setFromEuler(e); b.quaternion.premultiply(w.clone().invert().multiply(q).multiply(w)); } void X; void Y;
  }
  return { info, clip, person };
}
