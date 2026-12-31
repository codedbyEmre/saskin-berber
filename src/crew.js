// The four who wait, in flesh: they fidget, read, look about, grumble with face and shoulders, and when they have had enough they get up and go.
import * as THREE from 'three';
import { SEATS, CHAIR } from './room.js'; import { OUTDOORS } from './street.js'; import * as Paint from './paint.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SIT = 'm_sit_chair_', BASE = { hikmet: 'idle_neutral_01', yasar: 'idle_nervous_01', cemal: 'idle_waiting_01', serkan: 'idle_waiting_02' };
const HABITS = { hikmet: ['idle_look_around', 'idle_cough'], yasar: ['idle_look_around', 'gestic_shrug_02', 'idle_scratch_head'], cemal: ['idle_yawn', 'idle_scratch_head', 'idle_look_around'], serkan: ['idle_look_around', 'gestic_shrug_01', 'idle_yawn'] };
const MOOD = [{}, { frown: 0.45, press: 0.25 }, { frown: 0.85, sneer: 0.3, down: 0.35 }], STAND = 2.35, FADE = 0.4, STEP = 0.42, DOOR = V(2.42, 0, -3.4);

export function makeCrew(shop, folk, { rnd = Math.random } = {}) {
  const { scene, light, moving } = shop, inside = [0, 1, 2, 3].map(() => V()), at = V(), to = V(), all = {}; let door = 0, wide = 0;
  // the newspaper: two pages with a fold, held between the hands
  const pg = new THREE.PlaneGeometry(0.6, 0.4, 12, 6), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, -0.05 + 0.32 * Math.abs(x) - 0.55 * x * x + 0.012 * Math.sin(y * 14 + x * 5)); } pg.computeVertexNormals(); const news = Paint.news(); const paper = new THREE.Mesh(pg, shop.own(new THREE.MeshStandardMaterial({ map: news, roughness: 0.95, side: THREE.DoubleSide }), -0.98, 1, -2.1)); paper.castShadow = paper.receiveShadow = true; paper.frustumCulled = false; scene.add(paper);
  for (const id of [...Object.keys(SEATS), 'trial']) {
    const s = SEATS[id] || { x: 0, z: 0, r: 0 }, p = folk.person(id, light, null, true), c = (n, o) => folk.clip(n, { hip: p.hip, ...o }), M = { id, p, s, c, rest: id === 'hikmet' ? [c(SIT + BASE[id], { part: 'lower' }), c('m_newspaper_hand_idle', { part: 'upper' })] : [c(SIT + (BASE[id] || 'idle_neutral_01'))], act: 0, next: 0, level: 0, kind: null, eyes: null, look: 0, go: null };
    scene.add(p.group); all[id] = M; seat(M);
  }
  all.trial.p.group.visible = false;
  function seat(M) { const { p, s } = M; p.group.visible = true; p.groom({ beard: true, hair: true }); p.group.position.set(s.x, 0, s.z); p.group.rotation.set(0, s.r, 0); p.lightAt(at.set(s.x, 1, s.z + 0.1)); p.play(M.rest, 0, { at: rnd() * 14 }); p.mixer.update(0.001); p.speaking = 0; p.look.tx = p.look.ty = 0; Object.assign(M, { act: 0, next: 5 + rnd() * 9, level: 0, kind: null, eyes: null, look: 3, go: null }); if (M.id === 'hikmet') paper.visible = true; }
  // the barber's chair turns towards the door; whoever sits in it stands `k` of the way beside it
  const C = V(...CHAIR.at), SIDE = Math.PI / 2, HIGH = 0.19, BESIDE = 0.95, FAST = 1.6, ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }; let spin = 0, spinTo = 0;
  const inChair = (M, k) => { const r = -0.077 + ease(k) * (BESIDE - STEP + 0.077); M.p.group.position.set(C.x + Math.sin(spin) * r, HIGH * (1 - ease(k * 1.25)), C.z + Math.cos(spin) * r); M.p.group.rotation.set(0, spin, 0); };
  const start = (M, way, name, o = {}) => { M.go = { t: 0, d: 0, face: M.p.group.rotation.y, stand: STAND, way: new THREE.CatmullRomCurve3(way, false, 'centripetal'), walk: M.c(name), on: false, pace: 1, ...o }; M.go.long = M.go.way.getLength(); };
  const OUT = (a) => { const x1 = Math.min(1.95, a.x + 0.3), way = [a, V(x1, 0, -1.68)]; if (x1 < 1.4) way.push(V((x1 + 2) / 2, 0, -1.55), V(2.0, 0, -1.6)); way.push(V(2.4, 0, -2.0), ...STREET); return way; }, STREET = [V(2.42, 0, -2.8), V(2.42, 0, -3.6), V(2.2, 0, -4.02), V(1.6, 0, -4.14), V(-2, 0, -4.14), V(-11, 0, -4.14)];
  const once = (M, name, secs) => { const c = M.c(SIT + name); M.p.play(c, 0.45, { once: true }); M.act = secs || c.duration - 0.45; };
  // turn the head towards a point in the shop, as far as a neck allows
  const lookAt = (M, v) => { if (!v) { M.p.look.tx = M.p.look.ty = 0; return; } M.p.bone.Head.getWorldPosition(at); to.copy(v).sub(at); let y = Math.atan2(to.x, to.z) - M.p.group.rotation.y; y = Math.atan2(Math.sin(y), Math.cos(y)); M.p.look.tx = Math.max(-1.05, Math.min(1.05, y)); M.p.look.ty = Math.max(-0.35, Math.min(0.35, -Math.atan2(to.y, Math.hypot(to.x, to.z)))); };
  const SIGHTS = [V(0, 1.5, 0), V(-2.3, 1.9, -1.75), V(2.95, 2.1, -1.7), V(0.2, 1.7, 1.0), V(2.4, 1.2, -2.6)];

  return {
    all, paper, get door() { return door; },
    head(id, v) { return all[id].p.bone.Head.getWorldPosition(v); },
    speak(b, barber) { const M = all[b.id]; M.p.speaking = b.secs * 0.78; M.kind = b.kind; M.level = b.level; M.eyes = barber; M.look = b.secs + 0.4; if (M.go || b.kind === 'go') return; if (b.level > 0 && b.kind !== 'calm') once(M, rnd() < 0.5 ? 'gestic_shrug_01' : 'gestic_shrug_02'); else if (M.id !== 'hikmet') { M.p.play(M.c(SIT + 'idle_neutral_01'), 0.6, { at: rnd() * 10 }); M.act = b.secs; } },
    leave(id) { const M = all[id], { s, p } = M, a = V(s.x, 0, s.z).addScaledVector(V(Math.sin(s.r), 0, Math.cos(s.r)), STEP); p.play(M.c('m_sit_stand_up_chair_01', { still: false }), 0.35, { once: true }); if (id === 'hikmet') paper.visible = false; start(M, OUT(a), id === 'hikmet' ? 'm_walk_neutral' : 'm_walk_fast_01', { out: true }); },
    // the shaved customer: shown in the chair, then up and out of the door
    inChair(id, still = { beard: false, hair: false }) { const M = all[id], { p } = M; p.groom(still); spin = spinTo = 0; p.group.visible = true; p.play(M.c(SIT + 'idle_neutral_01'), 0, { at: 2 }); M.go = { kind: 'sits', t: 0 }; M.eyes = null; inChair(M, 0); p.mixer.update(0.001); },
    rise(id) { const M = all[id]; spinTo = SIDE; M.go = { kind: 'rise', t: 0, up: false }; },
    // the next one: up from the sofa, over to the chair, and down into it
    come(id) { const M = all[id], { s, p } = M, a = V(s.x, 0, s.z).addScaledVector(V(Math.sin(s.r), 0, Math.cos(s.r)), STEP); spinTo = SIDE; p.play(M.c('m_sit_stand_up_chair_01', { still: false }), 0.25, { once: true, speed: FAST }); if (id === 'hikmet') paper.visible = false; const way = [a]; if (a.x < 0) way.push(V(a.x + 0.25, 0, -1.72), V(0.25, 0, -1.15)); else way.push(V(a.x * 0.6 + 0.35, 0, -1.3)); way.push(V(1.02, 0, -0.55), V(C.x + BESIDE, 0, C.z)); start(M, way, 'm_walk_fast_01', { stand: STAND / FAST, pace: 1.3, to: 'chair' }); },
    // jump to the end of whatever is going on around the chair
    settle(gone, sat) { if (gone) { all[gone].p.group.visible = false; all[gone].go = null; } if (sat) { all[sat].p.group.visible = false; all[sat].go = null; if (sat === 'hikmet') paper.visible = false; } spin = spinTo = 0; },
    get spin() { return spin; }, far(id) { const G = all[id].go; return !all[id].p.group.visible ? 99 : G?.on ? G.d : 0; },
    reset() { for (const id in all) seat(all[id]); all.trial.p.group.visible = false; spin = spinTo = 0; },
    step(dt, wait, events) {
      wide = 0; spin += Math.sign(spinTo - spin) * Math.min(Math.abs(spinTo - spin), dt * 3.4); for (const id in all) { const M = all[id], { p } = M; if (!p.group.visible) continue; const w = wait.who(id) || { here: true, patience: 1 }, lv = w.here || w.taken ? Math.max(M.level, wait.level(w)) : 2; M.look -= dt;
        p.goal = M.mood ? M.mood : p.speaking > 0 && (M.kind === 'tea' || M.kind === 'calm') ? { smile: 0.5 } : p.speaking > 0 && M.kind === 'nick' ? { up: 0.8, wide: 0.6 } : MOOD[lv];
        if (M.look <= 0) { M.eyes = M.eyes || rnd() < 0.45 ? null : SIGHTS[rnd() * SIGHTS.length | 0]; M.look = 2 + rnd() * 4; M.level = 0; } lookAt(M, M.go?.on && M.go.d > 1 ? null : M.eyes);
        if (M.go?.kind) { const G = M.go; G.t += dt; // in, out of and beside the barber's chair
          if (G.kind === 'sits') inChair(M, 0);
          if (G.kind === 'rise') { if (!G.up && spin > 1.2) { G.up = true; G.t = 0; p.play(M.c('m_sit_stand_up_chair_01', { still: false }), 0.25, { once: true, speed: FAST }); } inChair(M, G.up ? G.t * FAST / STAND : 0); if (G.up && G.t * FAST > STAND) { p.group.position.y = 0; start(M, [V(C.x + BESIDE, 0, C.z), V(1.35, 0, -0.35), V(2.1, 0, -1.35), V(2.38, 0, -2.1), ...STREET], 'm_walk_fast_01', { stand: 0, out: true, pace: 1.2 }); } }
          if (G.kind === 'sit') { const k = 1 - G.t * FAST / STAND, d = Math.atan2(Math.sin(G.yaw - spin), Math.cos(G.yaw - spin)); inChair(M, Math.min(1, k)); p.group.rotation.y = spin + d * (1 - ease(G.t / 0.45)); if (k < 0.75) p.group.rotation.y = spin; if (k <= 0) { M.go = { kind: 'sits', t: 0 }; spinTo = 0; events?.({ type: 'sat', id }); } }
          light.at(to.set(p.group.position.x, 1.1, p.group.position.z), p.sh.value);
        } else if (M.go) { // up, across the shop, out of the door and past the window
          const G = M.go; G.t += dt; if (!G.on && G.t > G.stand) { G.on = true; G.t0 = G.t; p.play(G.walk, FADE, { speed: G.pace }); }
          if (G.on) { const k = Math.min(1, (G.t - G.t0) / FADE), u = Math.min(1, G.d / G.long); G.d += G.walk.pace * G.pace * dt * k; G.way.getPointAt(u, at); const t = G.way.getTangentAt(u, to), yaw = Math.atan2(t.x, t.z), r = p.group.rotation.y, d = Math.atan2(Math.sin(yaw - r), Math.cos(yaw - r)); p.group.rotation.y = r + d * (1 - Math.exp(-dt * 6)); p.group.position.copy(at).addScaledVector(V(Math.sin(G.face), 0, Math.cos(G.face)), -STEP * (1 - k)); // the movement itself still carries him forward while it fades
            const o = Math.max(0, Math.min(1, (-3.1 - at.z) / 0.8)); light.at(to.set(at.x, 1.1, Math.max(at.z, -3.2)), inside); p.sh.value.forEach((c, i) => c.copy(inside[i]).lerp(to.set(...OUTDOORS[i]), o)); if (Math.abs(at.x - DOOR.x) < 0.7 && at.z < -2.35 && at.z > -4.3) wide = 1; if (u >= 1 && G.to === 'chair') { M.go = { kind: 'sit', t: 0, yaw: p.group.rotation.y }; p.play(M.c('m_sit_stand_up_chair_01', { still: false }), 0.3, { once: true, speed: -FAST, at: STAND }); } else if (u >= 1) { p.group.visible = false; M.go = null; events?.({ type: 'gone', id }); } }
        } else if (M.act > 0) { if ((M.act -= dt) <= 0) { p.play(M.rest, 0.6, { at: rnd() * 14 }); M.next = 7 + rnd() * 12 * (0.4 + w.patience); } }
        else if ((M.next -= dt) <= 0 && p.speaking <= 0) { const h = HABITS[id]; once(M, h[rnd() * h.length | 0]); }
        p.step(dt); }
      const was = door; door += (wide - door) * (1 - Math.exp(-dt * (wide ? 5 : 2.6))); moving.door.rotation.y = -1.7 * door; if (was < 0.08 && door >= 0.08 && wide) events?.({ type: 'door' });
      // the paper hangs between his hands; when he gestures it rests on his knees
      if (paper.visible) { const { bone, group } = all.hikmet.p, L = bone.L_Finger1.getWorldPosition(at), R = bone.R_Finger1.getWorldPosition(to), held = all.hikmet.act <= 0 && L.distanceTo(R) > 0.2, X = V().copy(L).sub(R).normalize(), up = V(0, 0.93, 0.36).applyAxisAngle(V(0, 1, 0), group.rotation.y); const mid = V().copy(L).add(R).multiplyScalar(0.5); if (!held) { X.set(1, 0, 0); up.set(0, 0.12, -1); mid.set(SEATS.hikmet.x, 0.665, SEATS.hikmet.z + 0.34); } const Z = V().crossVectors(X, up).normalize(), Y = V().crossVectors(Z, X), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); mid.addScaledVector(Y, held ? 0.09 : 0); paper.position.lerp(mid, 1 - Math.exp(-dt * 14)); paper.quaternion.slerp(q, 1 - Math.exp(-dt * 14)); }
    },
  };
}
