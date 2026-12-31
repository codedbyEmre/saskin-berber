// From where the barber can look at the customer: [turn, height] in radians, and which places he sees well enough from there to work on them.
import * as THREE from 'three'; import { TILT } from './customer.js';
export const CHIN = [], SKULL = [[-1.15, 0.15], [1.15, 0.15], [-1.15, 0.6], [1.15, 0.6], [0, 0.95], [-0.7, 0.85], [0.7, 0.85], [0, 0.35]]; for (const y of [0, -0.65, 0.65, -1.15, 1.15]) for (const p of [0.2, -0.28]) CHIN.push([y, p]);
// where his eye is then, in the customer's own centimetres (the head's middle is 0, 1, -1)
export const eyeAt = (yaw, pitch, dist = 48) => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).applyQuaternion(TILT).multiplyScalar(dist).add(new THREE.Vector3(0, 1, -1));
export const facing = (pos, nor, i, e) => { const o = i * 3, x = e.x - pos[o], y = e.y - pos[o + 1], z = e.z - pos[o + 2]; return (nor[o] * x + nor[o + 1] * y + nor[o + 2] * z) / Math.sqrt(x * x + y * y + z * z); };
