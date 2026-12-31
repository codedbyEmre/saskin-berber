// The barber's own hands: the right one on this side of the face, the left one on the other. Taken from an avatar's arm, fingers bent once into a grip, then moved with the tool. The forearm
// always comes up from below, so the spot being shaved stays free. Centimetres, in the customer's scene.
import * as THREE from 'three';
const V = (...a) => new THREE.Vector3(...a), ARM = /^R_(Forearm|Hand|Finger)/, HAND = /^R_(Hand|Finger)/;
// how each tool is held: the pinch point on it, and how far the fingers bend
const GRIP = {
  razor: { at: [2.3, 0, 0], bend: [[0.55, 0.75, 0.4], [0.6, 0.85, 0.45], [0.72, 0.95, 0.5], [0.8, 1.0, 0.5]], thumb: [0.45, 0.25, 0.35] },
  brush: { at: [0, 5.3, 0], bend: [[0.6, 0.8, 0.4], [0.68, 0.9, 0.45], [0.8, 1.0, 0.5], [0.9, 1.05, 0.55]], thumb: [0.5, 0.3, 0.35] },
  clippers: { at: [0, 6.6, 0.9], bend: [[0.42, 0.62, 0.35], [0.46, 0.66, 0.38], [0.5, 0.7, 0.4], [0.55, 0.75, 0.42]], thumb: [0.35, 0.2, 0.25] },
  scissors: { at: [9.2, 0, 0], bend: [[0.5, 0.7, 0.4], [0.62, 0.85, 0.45], [0.7, 0.95, 0.5], [0.82, 1.0, 0.5]], thumb: [0.42, 0.25, 0.3] },
  palm: { at: [0, 0, 0], bend: [[0.16, 0.16, 0.1], [0.12, 0.14, 0.1], [0.14, 0.16, 0.1], [0.2, 0.18, 0.12]], thumb: [0.05, 0.05, 0.05], open: true }, // the open hand that lays on a towel or claps cologne on a cheek
};
// other things held in one of these grips, and where
const LIKE = { torch: ['brush', V(0, 11.2, 0)], mirror: ['brush', V(0, -9.6, 0)], bottle: ['clippers', V(0, 7.2, 1.1)] };
export function makeHand(folk, light, back, scene) {
  const hands = {}, elbow = V(), wrist = V(), dir = V(), to = V(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), right = V(), up = V(), fwd = V();
  for (const tool in GRIP) {
    const g = GRIP[tool], P = folk.person('trial', light, back), { bone, body } = P, w = (n) => bone[n].getWorldPosition(V()); body.scale.setScalar(1); P.group.updateMatrixWorld(true);
    const turn = (n, axis, a) => { const b = bone[n], pq = b.parent.getWorldQuaternion(new THREE.Quaternion()), r = new THREE.Quaternion().setFromAxisAngle(axis, a); b.quaternion.premultiply(pq.clone().invert().multiply(r).multiply(pq)); P.group.updateMatrixWorld(true); };
    const W = w('R_Hand'), palm = V().crossVectors(w('R_Finger1').sub(W), w('R_Finger4').sub(W)).normalize(), ahead = w('R_Finger2').sub(W).normalize(), flex = V().crossVectors(ahead, palm).normalize();
    g.bend.forEach((a, i) => { const f = 'R_Finger' + (i + 1); turn(f, flex, a[0]); turn(f + '1', flex, a[1]); turn(f + '2', flex, a[2]); }); { const t = w('R_Finger02').sub(w('R_Finger0')).normalize(), goal = palm.clone().multiplyScalar(0.75).add(ahead.clone().multiplyScalar(0.65)), ax = V().crossVectors(t, goal).normalize(); turn('R_Finger0', ax, g.thumb[0]); turn('R_Finger01', ax, g.thumb[1]); turn('R_Finger02', ax, g.thumb[2]); }
    // the skin of this pose, frozen; only the wrist stays movable
    const src = P.meshes.find((m) => m.geometry.attributes.skinIndex && m.material.map && !m.geometry.morphAttributes.position) || P.meshes[0], G = src.geometry, names = src.skeleton.bones.map((b) => b.name), n = G.attributes.position.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), arm = new Float32Array(n), v = V(), nn = V(), bm = src.skeleton.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, src.skeleton.boneInverses[i])), m3 = bm.map((m) => new THREE.Matrix3().setFromMatrix4(m));
    for (let i = 0; i < n; i++) { const p = V(), o = V(); let h = 0; v.fromBufferAttribute(G.attributes.position, i); nn.fromBufferAttribute(G.attributes.normal, i); for (let k = 0; k < 4; k++) { const b = G.attributes.skinIndex.getComponent(i, k), a = G.attributes.skinWeight.getComponent(i, k); if (!a) continue; p.addScaledVector(v.clone().applyMatrix4(bm[b]), a); o.addScaledVector(nn.clone().applyMatrix3(m3[b]), a); if (ARM.test(names[b])) arm[i] += a; if (HAND.test(names[b])) h += a; } p.toArray(pos, i * 3); o.normalize().toArray(nor, i * 3); si.set([0, 1, 0, 0], i * 4); sw.set([h, 1 - h, 0, 0], i * 4); }
    const idx = []; for (let i = 0; i < G.index.count; i += 3) { const t = [0, 1, 2].map((k) => G.index.getX(i + k)); if (t.every((x) => arm[x] > 0.4)) idx.push(...t); }
    const geo = new THREE.BufferGeometry(); geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', G.attributes.uv); geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const m = src.material, was = m.onBeforeCompile; m.roughness = 0.75; m.onBeforeCompile = (s, r) => { was(s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat cloth = step( vMapUv.y, 0.832 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.80, 0.78, 0.73 ) * clamp( dot( diffuseColor.rgb, vec3( 0.33 ) ) * 4.4, 0.35, 1.08 ), cloth );'); }; m.customProgramCacheKey = () => 'hand'; // the shirt becomes a barber's white coat
    light.at(V(0, 1.45, 0.5), P.sh.value); const bones = [new THREE.Bone(), new THREE.Bone()], mesh = new THREE.SkinnedMesh(geo, m); for (const b of bones) b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; mesh.bind(new THREE.Skeleton(bones, [new THREE.Matrix4(), new THREE.Matrix4()]), new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
    const tip = (n) => w(n).add(w(n).sub(w(n.slice(0, -1) + (n.length > 9 ? '1' : ''))).multiplyScalar(0.6)), pinch = w('R_Finger02').add(w('R_Finger12')).multiplyScalar(0.5).add(palm.clone().multiplyScalar(0.3)); void tip;
    const mid = w('R_Finger2').lerp(w('R_Hand'), 0.3).add(palm.clone().multiplyScalar(1.5)); /* the hollow of the hand */ const frame = (o, x, y) => { const X = x.clone().normalize(), Y = y.clone().addScaledVector(X, -y.dot(X)).normalize(); return new THREE.Matrix4().makeBasis(X, Y, V().crossVectors(X, Y)).setPosition(o); };
    hands[tool] = { mesh, bones, wrist: w('R_Hand'), axis: w('R_Forearm').sub(w('R_Hand')).normalize(), at: V(...g.at), undo: frame(g.open ? mid : pinch, ahead, palm).invert() };
  }
  { const h = hands.palm, bones = h.bones.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }), mesh = new THREE.SkinnedMesh(h.mesh.geometry, h.mesh.material); mesh.bind(new THREE.Skeleton(bones, [new THREE.Matrix4(), new THREE.Matrix4()]), new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh); hands.palm2 = { ...h, mesh, bones }; } // both hands at once
  const frame = (o, x, y, m) => { const X = x.clone().normalize(), Y = y.clone().addScaledVector(X, -y.dot(X)).normalize(); return new THREE.Matrix4().makeBasis(X, Y, V().crossVectors(X, Y).multiplyScalar(m)).setPosition(o); };
  const slows = {};
  // one hand to its place: `hold` where the thing is held; seen from the barber: knuckles up and to the left, back of the hand towards him; further left the arm slants more. `lay`: the open hand lies on something, { n: away from it, up: where the fingers point }
  const pose = (name, hold, camera, left, lay = null) => {
    const h = hands[name], slow = slows[name] ??= { x: 0, on: false }; camera.matrixWorld.extractBasis(right, up, fwd); const m = left ? -1 : 1, see = (r, u, f) => V().addScaledVector(right, r * m).addScaledVector(up, u).addScaledVector(fwd, f);
    const x = Math.max(-1, Math.min(1, hold.clone().sub(camera.position).dot(right) / 9)) * m; h.mesh.scale.x = m; /* a mirrored hand has its faces the other way round */ slow.x += (x - slow.x) * (slow.on ? 0.12 : 1); slow.on = true; const s = 0.42 - 0.3 * slow.x; h.bones[0].matrixWorld.multiplyMatrices(lay ? frame(hold, lay.up, lay.n.clone().negate(), m) : frame(hold, see(-0.35 - s * 0.6, 0.85, -0.42), see(-0.42, -0.12, -0.9), m), h.undo);
    wrist.copy(h.wrist).applyMatrix4(h.bones[0].matrixWorld); to.copy(lay ? see(0.62, -0.78, 0.3) : see(s, -0.95, 0.12)).normalize(); dir.copy(h.axis).transformDirection(h.bones[0].matrixWorld); q.setFromUnitVectors(dir, to); void elbow; const a = 2 * Math.acos(Math.min(1, Math.abs(q.w))), most = 1.0; if (a > most) q.slerp(new THREE.Quaternion(), 1 - most / a);
    M.makeRotationFromQuaternion(q); h.bones[1].matrixWorld.makeTranslation(wrist.x, wrist.y, wrist.z).multiply(M).multiply(new THREE.Matrix4().makeTranslation(-wrist.x, -wrist.y, -wrist.z)).multiply(h.bones[0].matrixWorld);
  }, only = (...names) => { for (const k in hands) { hands[k].mesh.visible = names.includes(k); if (!names.includes(k) && slows[k]) slows[k].on = false; } };
  return { hands, hide() { only(); },
    update(tool, obj, camera, left = false) { const like = LIKE[tool], name = like ? like[0] : tool; if (!obj.visible) return only(); only(name); obj.updateMatrixWorld(true); pose(name, (like ? like[1] : hands[name].at).clone().applyMatrix4((obj.hinge || obj).matrixWorld), camera, left); },
    // open hands: [{ at, n, up, left }], one or two
    palms(l, camera) { only(...l.map((_, i) => (i ? 'palm2' : 'palm'))); l.forEach((p, i) => pose(i ? 'palm2' : 'palm', p.at, camera, p.left, p)); },
  };
}
