// Reads the head out of a Microsoft Rocketbox avatar (FBX, MIT): positions in cm with the face towards +z, texture coordinates, triangles.
import { readFileSync } from 'fs';
globalThis.window ??= globalThis; globalThis.self ??= globalThis;
globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {} }) };
const THREE = await import('three');
const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');

export function readHead(file) {
  const b = readFileSync(file), log = console.warn; console.warn = () => {};
  const scene = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); console.warn = log;
  scene.updateMatrixWorld(true);
  let mesh = null; scene.traverse((o) => { if (o.isSkinnedMesh && (!mesh || o.geometry.attributes.position.count > mesh.geometry.attributes.position.count)) mesh = o; });
  const g = mesh.geometry, mats = [].concat(mesh.material), P = g.attributes.position, U = g.attributes.uv, pos = [], uv = [], v = new THREE.Vector3();
  const groups = g.groups.length ? g.groups : [{ start: 0, count: P.count, materialIndex: 0 }];
  for (const r of groups) if (/head/i.test(mats[r.materialIndex].name)) for (let i = r.start; i < r.start + r.count; i++) { mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld); pos.push(v.x, v.y, v.z); uv.push(U.getX(i), U.getY(i)); }
  const bones = {}; for (const x of mesh.skeleton.bones) { const p = x.getWorldPosition(new THREE.Vector3()); bones[x.name] = [p.x, p.y, p.z].map((n) => +n.toFixed(2)); }
  return { pos: new Float32Array(pos), uv: new Float32Array(uv), bones, materials: mats.map((m) => m.name) };
}
if (process.argv[1].endsWith('fbx-head.mjs')) {
  const h = readHead(process.argv[2]), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < h.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], h.pos[i]); hi[i % 3] = Math.max(hi[i % 3], h.pos[i]); }
  console.log(process.argv[2], h.pos.length / 9, 'triangles', h.materials.join(), lo.map((x) => x.toFixed(1)), hi.map((x) => x.toFixed(1)));
  if (process.argv[3]) console.log(Object.entries(h.bones).filter(([n]) => !/Finger|Thigh|Calf|Foot|Toe|Arm|Hand|Clav/.test(n)).map(([n, p]) => n.replace('Bip01_', '') + ':' + p).join('  '));
}
