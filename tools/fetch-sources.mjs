// Downloads what the shop is made of into assets-src (not in git); files that are there already are left alone.
//   node tools/fetch-sources.mjs shop|people|moves
// Shop: Poly Haven (CC0). People and their movements: Microsoft Rocketbox (MIT).
import { mkdirSync, existsSync, writeFileSync, renameSync } from 'fs'; import path from 'path';
export const MODELS = { // id: [texture size to fetch, texture size in the game, share of triangles to keep]
  BarberShopChair_01: ['1k', 1024, 1], sofa_02: ['1k', 1024, 1], ArmChair_01: ['1k', 512, 1], Television_01: ['1k', 512, 1], wall_clock: ['1k', 256, 1], ceiling_fan: ['1k', 256, 0.35], modern_ceiling_lamp_01: ['1k', 256, 0.6],
  vintage_wooden_drawer_01: ['1k', 512, 1], side_table_01: ['1k', 512, 1], potted_plant_04: ['1k', 512, 1], potted_plant_01: ['1k', 512, 0.12, 0.05], hanging_picture_frame_01: ['1k', 256, 1], street_lamp_01: ['1k', 256, 0.2], planter_box_01: ['1k', 256, 0.6],
  boombox: ['1k', 512, 0.6],
};
export const TEXTURES = { beige_wall_001: 1024, oak_veneer_01: 1024, brick_pavement_02: 1024, asphalt_02: 512 };
export const PEOPLE = { // name in the game: avatar
  hikmet: 'Male_Adult_03', yasar: 'Male_Adult_13', cemal: 'Wood_Male_01', serkan: 'Business_Male_03', trial: 'Business_Male_04',
  s1: 'Female_Adult_09', s2: 'Female_Adult_06', s3: 'Male_Adult_10', s4: 'Female_Child_01', s5: 'Male_Child_01', s6: 'Business_Female_02', s7: 'Male_Adult_08', s8: 'Male_Adult_05', s9: 'Female_Adult_14', s10: 'Delivery_Male_01',
};
export const MOVES = ['m_sit_chair_idle_nervous_01', 'm_sit_chair_idle_waiting_01', 'm_sit_chair_idle_waiting_02', 'm_sit_chair_idle_neutral_01', 'm_sit_chair_idle_yawn', 'm_sit_chair_idle_look_around', 'm_sit_chair_gestic_shrug_01', 'm_sit_chair_gestic_shrug_02', 'm_sit_chair_idle_scratch_head', 'm_sit_chair_idle_cough', 'm_newspaper_hand_idle', 'm_sit_stand_up_chair_01', 'm_walk_neutral', 'm_walk_stroll_01', 'm_walk_fast_01', 'm_walk_cool_01', 'f_walk_neutral', 'f_walk_stroll_01', 'f_walk_fast_01', 'm_cell_phone_talk_01', 'm_idle_waiting_01', 'f_idle_waiting_01'];

const get = async (url, file) => { if (existsSync(file)) return 0; mkdirSync(path.dirname(file), { recursive: true }); for (let k = 0; k < 4; k++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(90000) }); if (!r.ok) throw new Error(r.status + ' ' + url); const b = Buffer.from(await r.arrayBuffer()); writeFileSync(file + '.part', b); renameSync(file + '.part', file); return b.length; } catch (e) { if (k === 3) { console.log('FAILED', url, e.message); return 0; } await new Promise((r) => setTimeout(r, 800 * (k + 1))); } } };
if (process.argv[1].endsWith('fetch-sources.mjs')) {
  const what = process.argv[2], jobs = [], json = (u) => fetch(u).then((r) => r.json());
  if (what === 'shop') {
    await Promise.all(Object.entries(MODELS).map(async ([id, [res]]) => { const g = (await json('https://api.polyhaven.com/files/' + id)).gltf[res].gltf, D = `assets-src/shop/${id}/`; jobs.push([g.url, D + id + '.gltf']); for (const [f, i] of Object.entries(g.include)) jobs.push([i.url, D + f]); }));
    await Promise.all(Object.keys(TEXTURES).map(async (id) => { const f = await json('https://api.polyhaven.com/files/' + id), pick = (k) => f[k]?.['1k']?.jpg?.url; for (const [k, n] of [['Diffuse', 'color'], ['nor_gl', 'normal'], ['Rough', 'rough']]) if (pick(k)) jobs.push([pick(k), `assets-src/shop/tex/${id}_${n}.jpg`]); else console.log('no', id, k, Object.keys(f).join()); }));
  } else {
    const tree = (await json('https://api.github.com/repos/microsoft/Microsoft-Rocketbox/git/trees/master?recursive=1')).tree.map((t) => t.path), raw = (p) => 'https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/' + p.split('/').map(encodeURIComponent).join('/');
    if (what === 'people') for (const [n, a] of Object.entries(PEOPLE)) for (const p of tree) { if (!p.includes('/' + a + '/')) continue; const near = !/^s\d/.test(n), f = path.basename(p); if (near ? /_facial\.fbx$/.test(f) : f === a + '.fbx') jobs.push([raw(p), `assets-src/people/${n}/${n}.fbx`]); else if (/_(head|body|opacity)_color\.tga$/.test(f) || (near && /_(body|head)_normal\.tga$/.test(f))) jobs.push([raw(p), `assets-src/people/${n}/${f.replace(/^[a-z]+\d*_(?:.*_)?(?=(head|body|opacity)_)/, '')}`]); }
    if (what === 'moves') for (const m of MOVES) { const p = tree.find((t) => t.endsWith('/' + m + '.max.fbx')); if (p) jobs.push([raw(p), `assets-src/people/moves/${m}.fbx`]); else console.log('no movement', m); }
  }
  let n = 0, sum = 0; const t = Date.now(), next = async () => { while (jobs.length) { const [u, f] = jobs.shift(); const s = await get(u, f); n++; sum += s || 0; } }; const all = jobs.length; await Promise.all(Array.from({ length: 12 }, next)); console.log(what, n, 'of', all, 'files,', (sum / 1048576).toFixed(0), 'MB in', ((Date.now() - t) / 1000).toFixed(0) + 's');
}
