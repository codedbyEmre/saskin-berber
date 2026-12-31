// The body of whoever sits in the barber's chair: an avatar without its head (the detailed head has its own scene), leaning back.
import * as THREE from 'three';
import { HEAD, RECLINE, LEAN } from './room.js';
// head scene (centimetres, head upright) <-> shop (metres, head lying back)
export const TILT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), RECLINE), toHead = new THREE.Matrix4().compose(new THREE.Vector3(...HEAD).multiplyScalar(-100).applyQuaternion(TILT), TILT, new THREE.Vector3(100, 100, 100)), toShop = toHead.clone().invert();
export function sit(folk, P) {
  P.play(folk.clip('m_sit_chair_idle_neutral_01', { hip: P.hip }), 0, { at: 2 }); P.mixer.update(0.001); const { bone, body, group } = P, back = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -LEAN), w = new THREE.Quaternion(), turn = (b, q) => { group.updateMatrixWorld(true); b.parent.getWorldQuaternion(w); b.quaternion.premultiply(w.clone().invert().multiply(q).multiply(w)); };
  turn(bone.Spine, back); for (const [s, k] of [['L', 1], ['R', -1]]) { turn(bone[s + '_UpperArm'], new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), LEAN * 0.8)); turn(bone[s + '_UpperArm'], new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.1 * k)); }
  group.updateMatrixWorld(true); const at = bone.Head.getWorldPosition(new THREE.Vector3()), want = new THREE.Vector3(0, -8.6, -2.6).applyMatrix4(toShop); group.position.add(want.sub(at)); group.updateMatrixWorld(true);
  const m = P.meshes[0], g = m.geometry, v = new THREE.Vector3(), low = new Uint8Array(g.attributes.position.count), keep = []; m.skeleton.update(); for (let i = 0; i < low.length; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); low[i] = v.y < 0.66 && v.z > 0.45 ? 1 : 0; } for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map((k) => g.index.getX(i + k)); if (t.every((x) => low[x])) keep.push(...t); } if (keep.length) g.setIndex(keep); // the cape hides the rest
  return P;
}
