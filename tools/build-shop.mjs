// Packs the furniture and the surfaces of the shop: assets-src/shop -> public/assets/shop. `node tools/build-shop.mjs`
import { readdirSync, mkdirSync, writeFileSync, rmSync } from 'fs'; import sharp from 'sharp';
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { mergeDocuments, unpartition, dedup, prune, weld, simplify, join, flatten, quantize, reorder, getBounds, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import { MODELS, TEXTURES } from './fetch-sources.mjs';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), OUT = 'public/assets/shop/', t0 = Date.now();
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const docs = await Promise.all(Object.entries(MODELS).map(async ([id, [, tex, keep, err = 0.004]]) => {
  const d = await io.read(`assets-src/shop/${id}/${id}.gltf`), root = d.getRoot(), sc = root.listScenes()[0];
  await d.transform(dedup(), flatten(), join({ keepNamed: false }), weld()); if (keep < 1) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: keep, error: err }));
  await d.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 82, effort: 5 }), prune());
  const b = getBounds(sc), tris = root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + (p.getIndices()?.getCount() || 0) / 3, 0); console.log(id.padEnd(26), 'size', b.max.map((v, i) => (v - b.min[i]).toFixed(2)).join(' x '), ' min', b.min.map((v) => v.toFixed(2)).join(' '), ' tris', tris, ' mats', root.listMaterials().map((m) => m.getName() + (m.getAlphaMode() !== 'OPAQUE' ? '(' + m.getAlphaMode() + ')' : '')).join(','));
  const holder = d.createNode('set_' + id); for (const n of sc.listChildren()) { sc.removeChild(n); holder.addChild(n); } sc.addChild(holder); return d;
}));
const all = new Document(); for (const d of docs) mergeDocuments(all, d); const scenes = all.getRoot().listScenes(), S = scenes[0]; for (const s of scenes.slice(1)) { for (const n of s.listChildren()) S.addChild(n); s.dispose(); }
all.createExtension(EXTTextureWebP).setRequired(true); await all.transform(unpartition(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
all.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); const glb = await io.writeBinary(all); writeFileSync(OUT + 'props.glb', glb); console.log('props.glb', (glb.length / 1024 | 0) + ' KB');
let sum = 0; await Promise.all(Object.entries(TEXTURES).flatMap(([id, size]) => ['color', 'normal', 'rough'].map(async (k) => { const b = await sharp(`assets-src/shop/tex/${id}_${k}.jpg`).resize(k === 'rough' ? size / 2 : size).webp({ quality: k === 'normal' ? 86 : 80, effort: 5 }).toBuffer(); writeFileSync(`${OUT}${id}_${k}.webp`, b); sum += b.length; if (k === 'color') { const s = await sharp(b).stats(); console.log(id.padEnd(22), 'mean', s.channels.slice(0, 3).map((c) => c.mean | 0).join(' ')); } })));
console.log('surfaces', (sum / 1024 | 0) + ' KB', ((Date.now() - t0) / 1000).toFixed(1) + 's');
