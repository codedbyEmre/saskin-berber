// Şaşkın Berber: one barber, one chair, one clock, and a shop full of people who are in a hurry.
import * as THREE from 'three';
import { T, EN, translate, setLang } from './i18n.js';
import { loadHeadData } from './head.js'; import { CHIN, SKULL, eyeAt, facing } from './angles.js'; import { BLADE, BRUSH } from './shave.js'; import { Day, DAY } from './day.js'; import * as K from './skin.js'; import { makeScene, razor, brush, clippers, scissors } from './scene.js'; import { makeClient } from './client.js';
import { makeShop } from './shop.js'; import { loadPeople } from './people.js'; import { makeStreet } from './street.js'; import { Layers } from './layers.js'; import { toHead, TILT } from './customer.js'; import { HEAD } from './room.js';
import { makeCrew } from './crew.js'; import { Waiting, TEA_WAIT, cast as dayCast, SLEEPER } from './waiting.js'; import { CHAIR_LINES, RITE_LINES, OPENING, DOZE_LINES } from './lines.js'; import { Doze, DOZE } from './doze.js'; import { lesson, LESSONS } from './tutor.js'; import { snap, image, dayPicture } from './share.js'; import { makeBubbles } from './bubbles.js'; import { makeSound } from './sound.js'; import { makeMusic } from './music.js'; import { makeHand } from './hand.js'; import { makeMirror } from './mirror.js'; import { makeRites } from './rites.js'; import { Chat, CHAT } from './chat.js'; import { makePace } from './pace.js'; import { makeUi } from './ui.js'; import { makeTitle } from './title.js'; import logo from './logo.js';

const $ = (id) => document.getElementById(id), canvas = $('view'), Q = new URLSearchParams(location.search), phone = matchMedia('(pointer: coarse)').matches || Q.has('phone'), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (t) => t * t * (3 - 2 * t);
translate(document.body); $('lang').textContent = EN ? 'Türkçe' : 'English'; $('lang').addEventListener('click', () => setLang(EN ? 'tr' : 'en'));
document.querySelector('#title h1').innerHTML = logo;
const renderer = new THREE.WebGLRenderer({ canvas, context: canvas.getContext('webgl2', { alpha: false, antialias: true, stencil: false, powerPreference: 'high-performance' }) }); // no alpha: single hairs must not let the page behind shine through
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const ui = makeUi({ foam: () => sound.foam(), logo: () => sound.letters(), stroke: (i) => sound.stroke(i) }), sound = makeSound(), music = makeMusic(sound), { scene, key } = makeScene(), camera = new THREE.PerspectiveCamera(42, 1, 4, 6000), eye = new THREE.PerspectiveCamera(42, 1, 0.04, 60), layers = new Layers(renderer, { scale: phone ? 0.5 : 0.62 });
const PR = renderer.getPixelRatio(), LS = layers.scale, size = () => { renderer.setSize(innerWidth, innerHeight, false); layers.size(innerWidth, innerHeight); camera.aspect = eye.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); eye.updateProjectionMatrix(); title.size(innerWidth, innerHeight); }, title = makeTitle(renderer, { phone });
addEventListener('resize', size); size(); if (!Q.has('now')) { title.draw(0); renderer.setAnimationLoop((t) => title.draw(t / 1000)); } // the street in front of the shop shows while everything else is still on its way

const [data, shop, folk] = await Promise.all([loadHeadData(), makeShop(renderer, { phone }), loadPeople(phone)]), street = await makeStreet(shop, folk, { phone }), noise = K.noiseTexture();
// the chair belongs to the shop but is drawn with the customer, so it moves into his scene
const stage = new THREE.Group(), back = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(TILT.clone().invert())); stage.matrixAutoUpdate = false; stage.matrix.copy(toHead); scene.add(stage); stage.add(shop.chair);
const FIRST = Q.get('face') || 'yasar', CAST = dayCast(FIRST), queue = () => new Waiting({ names: CAST.seats, later: CAST.later }), build = (id) => makeClient(id, { data, folk, light: shop.light, turn: back, renderer, noise, phone }), seat = (c) => { scene.add(c.group); stage.add(c.man.group); return c; };
let client = seat(await build(FIRST)), wait = queue(), day = new Day(), tool = 'brush', step = 'foam', forced = null; wait.hold = true;
// what a customer goes through, by what he asked for; the two jobs in it are each done in two steps with a tool of their own
const PLAN = { beard: ['towel', 'beard', 'flame', 'cologne'], hair: ['hair', 'flame', 'cologne'], both: ['hair', 'towel', 'beard', 'flame', 'cologne'] };
const KIT = { beard: ['brush', 'razor'], hair: ['clippers', 'scissors'] }, STEPS = { beard: ['foam', 'shave'], hair: ['clip', 'snip'] }, hairy = () => client.job === 'hair', early = () => step === STEPS[client.job][0];
const tools = { razor: razor(), brush: brush(), clippers: clippers(), scissors: scissors() }; for (const t of Object.values(tools)) { t.visible = false; scene.add(t); }
const hand = makeHand(folk, shop.light, back, scene), mirror = makeMirror(renderer, shop, scene, { size: phone ? 512 : 1024 }), crew = makeCrew(shop, folk); crew.populate(CAST); const rites = makeRites({ scene, camera, hand, renderer, phone }), rub = { razor: 0, brush: 0, hair: 0, clippers: 0, scissors: 0 }; let snipped = 1, bite = 0; // since when the scissors are closed; how hard the clippers work

// ---- pointer: hold and move over the beard to work, beside the face to turn his head
const view = { yaw: 0, pitch: 0.2, ty: 0, tp: 0.2, free: 0 }, gaze = { yaw: 0, pitch: -0.12, ty: 0, tp: -0.12 }, ptr = { x: 0, y: 0, down: false, on: false, mode: null }, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let last = null, speed = 0, idle = 0, left = false, held = false; // left, held: the hand that holds the tool
const LIFT = 46; // on a phone the tool works this far above the finger, or the finger would hide it
const cast = () => { ndc.set(ptr.x / innerWidth * 2 - 1, 1 - (ptr.y - (ptr.touch ? LIFT : 0)) / innerHeight * 2); ray.setFromCamera(ndc, camera); const { origin: o, direction: d } = ray.ray; return hairy() && !rites.on ? client.hitHair(o, d) : client.head.hit(o, d); }, onIt = (h, far) => rites.on || (hairy() ? client.trim.around(h.rest, far + 0.6).some(Boolean) || client.trim.near(h.rest) < far : nearest(h.p).d < far), busy = () => tour.on || flow.at !== 'shave' || ui.covered;
canvas.addEventListener('pointerdown', (e) => {
  if (ptr.down || ui.now !== 'play') return; canvas.setPointerCapture?.(e.pointerId); Object.assign(ptr, { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', down: true, mode: null }); document.body.classList.add('busy'); if (tour.on) { tour.t = Math.max(tour.t, tour.secs - 1.2); return; } if (busy()) { if (flow.at === 'ask') ask(); else flow.skip = true; return; }
  const h = walk.at < 0.02 && e.button !== 2 ? cast() : null; ptr.mode = h && onIt(h, 2.6) ? 'work' : 'look'; last = null; speed = 0; held = false; if (ptr.mode === 'work') { begin(); if (!rites.on) { choose(h); (hairy() ? client.trim : client.shave).begin(); } }
});
addEventListener('pointermove', (e) => { if (ptr.down && e.pointerId !== ptr.id) return; const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; if (ptr.down && ptr.mode === 'look') { if (walk.at > 0.5) { gaze.ty += dx * 0.0032; gaze.tp += dy * 0.0026; } else { view.ty -= dx * 0.006; view.tp += dy * 0.004; view.free = 3; } } });
const up = (e) => { if (e.pointerId !== ptr.id) return; ptr.down = false; ptr.mode = null; last = null; document.body.classList.remove('busy'); if (tool === 'razor' && client.shave.load > 0.1) sound.wipe(); client.shave.wipe(); if (phone) ptr.on = false; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.ty += e.deltaX * 0.002 + e.deltaY * 0.002; view.free = 3; }, { passive: false }); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
const turnHead = (d) => { if (walk.want) { gaze.ty -= d * 0.7; return; } const at = [-1.2, -0.65, 0, 0.65, 1.2], i = at.reduce((b, x, k) => (Math.abs(x - view.ty) < Math.abs(at[b] - view.ty) ? k : b), 0); view.ty = at[clamp(i + d, 0, 4)]; view.free = 4; };
$('turnL').addEventListener('click', () => turnHead(-1)); $('turnR').addEventListener('click', () => turnHead(1)); document.querySelectorAll('[data-slot]').forEach((b) => b.addEventListener('click', () => pick(+b.dataset.slot))); $('ask').addEventListener('click', () => ask()); document.querySelectorAll('[data-reply]').forEach((b) => b.addEventListener('click', () => reply(b.dataset.reply)));
// ---- a new player: the first customer is taught, and the clock stands still until he is done
const learned = () => localStorage.getItem('ogretici') === 'bitti', fresh = () => (Q.has('now') ? Q.has('coach') : !learned()), learn = () => localStorage.setItem('ogretici', 'bitti'); let coach = false;
const begin = () => { if (wait.hold && flow.at === 'shave' && !(coach && !day.served.length)) { wait.hold = false; day.on = true; } }; // the clock starts with the first touch of the beard
function teach() {
  if (coach && day.served.length && !wait.hold) coach = false; // the second customer is under way: nothing left to say
  ui.coach(coach && !ui.covered && !tour.on && walk.at < 0.5 ? lesson({ at: flow.at, rite: rites.id || null, step, served: day.served.length, shaved: progress[1] }) : null, LESSONS);
}
$('coachSkip').addEventListener('click', () => { learn(); coach = false; $('tutor').checked = false; });
const KEYS = { a: () => turnHead(-1), arrowleft: () => turnHead(-1), d: () => turnHead(1), arrowright: () => turnHead(1), 1: () => pick(0), 2: () => pick(1), 3: () => tea(), z: () => reply('more'), x: () => reply('hm'), c: () => reply('still'), e: () => around(!walk.want), ' ': () => { if (wakeUp(true)) return; const p = wait.people.filter((q) => q.here && !q.again).sort((a, b) => a.patience - b.patience)[0]; if (p) promise(p.id); }, escape: () => settings(), p: () => settings(), m: () => { $('music').click(); } };
addEventListener('keydown', (e) => { if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (ui.now === 'title') { const l = [...document.querySelectorAll('#title nav button:not(:disabled), #lang')], i = l.indexOf(document.activeElement); if (k === 'arrowdown' || k === 'arrowup') { e.preventDefault(); l[(i < 0 ? (k === 'arrowdown' ? 1 : l.length - 1) : i + (k === 'arrowdown' ? 1 : l.length - 1)) % l.length]?.focus(); } else if (k === 'enter' && i < 0) start(); return; }
  if (k === ' ' || k === 'enter') { if (document.activeElement?.matches('button:focus-visible')) return; e.preventDefault(); if (busy()) { if (flow.at === 'ask' && !tour.on) ask(); else flow.skip = true; if (tour.on) tour.t = Math.max(tour.t, tour.secs - 1.2); return; } } if (KEYS[k] && !(e.repeat && k.length === 1)) { if (k.startsWith('arrow')) e.preventDefault(); KEYS[k](); } });

// ---- the right tool comes by itself: the brush where hair is dry, the blade where foam lies
const TIPS = { brush: T('Basılı tut, sakalı köpükle'), razor: T('Şimdi köpüğün üstünden sakince geç'), clippers: T('Basılı tut, yanları makineyle al'), scissors: T('Şimdi üstleri makasla kısalt'), towel: T('Basılı tut, sıcak havluyu bastır'), flame: T('Alevi kulak tüylerine değdir, hemen çek!'), cologne: T('Basılı tut, kolonyayı şaplat') };
const take = (t) => { if (tool === t) return; tool = t; last = null; };
const pick = (n) => { if (busy() || rites.on) return; const t = KIT[client.job][n]; forced = t; step = STEPS[client.job][n]; take(t); ui.tip(TIPS[t]); };
const choose = (h) => { if (hairy()) { const [a, b] = client.trim.around(h.rest); if (a || b) take(b > a ? 'scissors' : 'clippers'); return; } if (step === 'foam') return take('brush'); const n = client.shave.around(h.p); take(n.hair > 0.3 && n.foam < 0.35 ? 'brush' : 'razor'); };
const edge = V(), out = V(), dir = V(), M = new THREE.Matrix4(), smooth = V(0, -1, 0);
// one step of the tool on the skin, from the last place to h
function touch(h, x, y, dt, real) {
  const { shave, mask, life } = client; if (last) { dir.copy(h.p).sub(last.p); if (dir.length() > 0.03) smooth.lerp(dir.clone().normalize(), Math.min(1, dir.length() * 1.2)).normalize(); }
  aim(h); const from = last ? last.p : h.p, moved = from.distanceTo(h.p); idle = 0;
  rub[tool] = Math.max(rub[tool], moved / Math.max(real, 0.004)); if (hairy()) crop(h, x, y, dt, real, moved);
  else if (tool === 'brush') { const amt = last ? 0.07 + moved * 0.34 : 0.16; shave.brush(h.p.toArray(), amt); mask.brush(h.p, BRUSH * 1.12, amt * 1.3); }
  else {
    const px = last ? Math.hypot(x - last.x, y - last.y) : 0, cm = px * 2 * camera.position.length() * Math.tan(camera.fov * Math.PI / 360) / innerHeight, jump = moved > 0.8 + cm * 4; // over the edge of the jaw the blade lands somewhere new: that is no stroke
    speed += (cm / Math.max(real, 0.002) - speed) * Math.min(1, real * 12); const r = jump ? { skin: 0 } : shave.stroke(from.toArray(), h.p.toArray(), edge.toArray(), dt, life.jolt, speed); rub.hair = r.skin ? 0.7 : 0;
    if (moved > 0.01 && !jump) mask.stroke(from, h.p, edge, BLADE.half, 1, r.skin ? Math.min(0.5, (r.dry * 0.12 + r.pull * 0.8) / r.skin) : 0);
    if (r.nick) { client.patch(nearest(h.p).i); ui.tip(r.nick.why === 'fast' ? T('Çok hızlı çektin, kestin!') : T('Gülerken tıraş olmaz, kestin!')); life.freeze(1.2); talk(chat.pause(3.5)); sound.nick(); tell(wait.nick()); }
    else if (r.haste > 6) ui.tip(T('Yavaş, yüzü kızarıyor!'), 1.6);
  }
  if (!last || h.p.distanceTo(last.p) > 0.02) last = { p: h.p.clone(), rest: h.rest, x, y };
}
// clippers and scissors: what they take off falls, and what went wrong shows
function crop(h, x, y, dt, real, moved) {
  const { trim, life } = client, [a, b] = trim.around(h.rest, 1.8); if (tool === 'clippers' ? !a && b > 2 : !b && a > 2) { take(tool === 'clippers' ? 'scissors' : 'clippers'); return; }
  const px = last ? Math.hypot(x - last.x, y - last.y) : 0, cm = px * 2 * camera.position.length() * Math.tan(camera.fov * Math.PI / 360) / innerHeight, jump = moved > 1.2 + cm * 4; speed += (cm / Math.max(real, 0.002) - speed) * Math.min(1, real * 12);
  const to = h.rest.toArray(), r = tool === 'clippers' ? trim.clip(last && !jump ? last.rest.toArray() : to, to, edge.toArray(), dt, life.jolt, speed) : trim.snip(to, dt, life.jolt, speed); if (r.snip) { snipped = 0; sound.snip(r.cut.length > 0); }
  if (r.cut.length) { bite = 1; client.shorten(r.cut); }
  if (r.nick) { client.notch(h.rest.clone()); ui.tip(r.nick.why === 'fast' ? T('Çok hızlı, gedik açtın!') : T('Kıpırdarken kesilmez, gedik açtın!')); life.freeze(1.2); talk(chat.pause(3.5)); sound.nick(); tell(wait.nick()); }
  else if (r.haste > 5) ui.tip(T('Yavaş, saç yamuk oluyor!'), 1.6);
}
const d = V(); function aim(h) { d.copy(smooth).addScaledVector(h.n, -smooth.dot(h.n)).normalize(); edge.crossVectors(d, h.n).normalize(); if (edge.dot(V().setFromMatrixColumn(camera.matrixWorld, 0)) < 0) edge.negate(); }

function work(dt, real) {
  if (rites.on) return rite(dt); rites.rest(dt, time, flow.at === 'thanks' && flow.t > 0.35, client, client.done.includes('hair'));
  let h = !busy() && walk.at < 0.02 && (ptr.on || ptr.down) && ptr.mode !== 'look' ? cast() : null; if (h && !ptr.down) { if (!onIt(h, 4.5)) h = null; else choose(h); }
  let t = tools[tool]; const show = () => { t = tools[tool]; for (const k in tools) tools[k].visible = k === tool && !!h; t.scale.x = left ? -1 : 1; }; canvas.classList.toggle('on', !!h); if (!h) { show(); last = null; if (!rites.shown) hand.update(tool, t, camera); held = false; return; } const camX = V().setFromMatrixColumn(camera.matrixWorld, 0), sideways = h.p.dot(camX); if (!held || (!ptr.down && (left ? sideways > 1.2 : sideways < -1.2))) left = sideways < 0; held = true;
  if (ptr.down && ptr.mode === 'work') { // a quick hand or a slow device moves far between two pictures: fill in the way
    const x = ptr.x, y = ptr.y, n = last ? clamp(Math.ceil(Math.hypot(x - last.x, y - last.y) / 12), 1, 10) : 1, x0 = last ? last.x : x, y0 = last ? last.y : y;
    for (let k = 1; k <= n; k++) { ptr.x = x0 + (x - x0) * k / n; ptr.y = y0 + (y - y0) * k / n; const g = k === n ? h : cast(); if (g) touch(g, ptr.x, ptr.y, dt / n, real / n); else last = null; } ptr.x = x; ptr.y = y;
    const face = h.n.dot(V().copy(camera.position).sub(h.p).normalize()); if (face < 0.62) view.ty = clamp(view.ty + Math.sign(sideways) * (0.62 - face) * dt * 2.6, -1.3, 1.3); if (hairy() && face < 0.7 && h.n.dot(V().setFromMatrixColumn(camera.matrixWorld, 1)) > 0.55) view.tp = Math.min(1.05, view.tp + dt * 0.9); // working towards the ear turns his head along, towards the crown the barber leans over him
  } else { aim(h); last = null; }
  show(); // the stroke itself may have changed the tool
  // the tool stands on the skin, leaning the way it is pulled
  const camY = V().setFromMatrixColumn(camera.matrixWorld, 1); out.copy(h.n); if (tool === 'clippers') { out.multiplyScalar(0.42).addScaledVector(camY, -0.85).addScaledVector(camX, left ? -0.34 : 0.34).normalize(); const x = V().crossVectors(out, h.n).normalize(); M.makeBasis(x, out, V().crossVectors(x, out)); t.blade.position.x = 0.16 * Math.sin(time * 130); }
  else if (tool === 'scissors') { const x = camX.clone().multiplyScalar(0.86).addScaledVector(camY, left ? 0.5 : -0.5); x.addScaledVector(h.n, -x.dot(h.n) * 0.75).normalize(); out.addScaledVector(x, -out.dot(x)).normalize(); M.makeBasis(x, out, V().crossVectors(x, out)); snipped += real; t.open(0.04 + 0.3 * Math.min(1, snipped / 0.11)); }
  else if (tool === 'razor') { out.addScaledVector(d, -0.75).normalize(); M.makeBasis(edge, out, V().crossVectors(edge, out)); t.foam.scale.set(1.35, 0.42, 0.3).multiplyScalar(Math.min(1, client.shave.load * 2)); } else { out.multiplyScalar(0.6).addScaledVector(camX, left ? -0.72 : 0.72).addScaledVector(V().setFromMatrixColumn(camera.matrixWorld, 1), -0.42).normalize(); /* the handle leans to the hand and down, so the bristles stay in sight */ const x = V().crossVectors(V(0, 1, 0), out).normalize(); M.makeBasis(x, out, V().crossVectors(x, out)); }
  t.quaternion.setFromRotationMatrix(M); t.position.copy(h.p).addScaledVector(h.n, hairy() ? (ptr.down ? -0.5 : 0.7) : ptr.down ? 0.02 : 0.9); if (t.hinge) { const z = V().setFromMatrixColumn(camera.matrixWorld, 2), e = edge.dot(z) * (left ? -1 : 1), o = out.dot(z), side = (a) => Math.abs(Math.cos(a) * e + Math.sin(a) * o); let best = 0.45; for (let a = 0.45; a <= 1.8; a += 0.09) if (side(a) < side(best) - 0.01) best = a; t.hinge.rotation.z += (best - t.hinge.rotation.z) * Math.min(1, dt * 10); } hand.update(tool, t, camera, left); // the handle folds so that it does not point at the barber
}
const nearest = (p) => { const R = client.head.rules, P = R.pos; let b = 0, bd = 1e9; for (let i = 0; i < R.n; i++) { const q = (P[i * 3] - p.x) ** 2 + (P[i * 3 + 1] - p.y) ** 2 + (P[i * 3 + 2] - p.z) ** 2; if (q < bd) { bd = q; b = i; } } return { i: b, d: Math.sqrt(bd) }; };

// ---- help: when a side is finished he turns the next one towards you, and what was missed begins to glow
let lifted = 0, guideT = 0, progress = [0, 0];
const moveOn = (tip, secs = 5) => { view.low = 0; step = STEPS[client.job][1]; forced = null; ui.tip(tip, secs); sound.ready(); view.free = 0; if (!ptr.down) take(KIT[client.job][1]); };
/* can a finger get at place i, or do the buttons at the bottom cover it? */
const skullNow = new THREE.Matrix4(), spot = V(), inHand = (R, i, floor) => { spot.fromArray(R.pos, i * 3).applyMatrix4(skullNow).project(camera); return (1 - spot.y) / 2 * innerHeight + (ptr.touch ? LIFT : 0) < floor; };
function guide(dt) {
  if (rites.on) { view.free = Math.max(0, view.free - dt); idle += dt; if (view.free <= 0) [view.ty, view.tp] = [rites.turn, rites.id === 'flame' ? 0.1 : 0.2]; return; }
  view.free = Math.max(0, view.free - dt); idle += dt; const { shave, trim } = client, R = client.points, first = early(), hair = hairy(); if ((guideT -= dt) > 0) return; guideT = 0.25;
  if (hair) { client.hints.top.value = first ? 0 : 1; if (trim.trail().length) client.shorten(); progress = [trim.share(0) / DAY.done, trim.share(1) / DAY.done]; if (first && progress[0] >= 1) { client.shorten(trim.tidy(0)); return moveOn(TIPS.scissors); } if (!first && progress[1] >= 1) { client.shorten(trim.tidy(1)); if (progress[0] >= 1) return jobDone(); step = 'clip'; return; } }
  else { const f = shave.foamed; progress = [f / DAY.foam, shave.score().clean / DAY.done]; if (first && f >= DAY.foam && !(forced === 'brush' && f < 0.995 && ptr.down)) return moveOn(TIPS.razor); if (!first && progress[1] >= 1) return jobDone(); }
  if (view.free > 0 || (ptr.down && ptr.mode === 'work' && idle < 0.5)) return;
  const open = (i) => (hair ? trim.open(i, first) : shave.open(i, first)), see = (y, p) => { const e = eyeAt(y, p, camera.position.length()); let k = 0; for (let i = 0; i < R.n; i++) if (open(i) && facing(R.pos, R.nor, i, e) > 0.5) k++; return k; }; let all = 0; for (let i = 0; i < R.n; i++) if (open(i)) all++; const here = see(view.ty, view.tp); if (!hair && !view.low && here > 3 && Math.abs(view.ty - view.yaw) < 0.06) { client.head.frame(skullNow); const e = eyeAt(view.ty, view.tp, camera.position.length()), floor = $('tools').getBoundingClientRect().top - 6; let can = 0; for (let i = 0; i < R.n; i++) if (open(i) && facing(R.pos, R.nor, i, e) > 0.5 && inHand(R, i, floor)) can++; if (can < here * 0.45) view.low = 1; } /* what is left lies behind the buttons: lift his chin into the picture */ if (here > Math.min(all - 1, Math.max(hair ? 7 : 14, all * 0.14))) return;
  let best = null, most = here * 1.3 + (hair ? 1 : 4); for (const [y, p] of hair ? SKULL : CHIN) { const k = see(y, p) * (1.15 - 0.2 * Math.abs(y - view.ty)); if (k > most) { most = k; best = [y, p]; } } if (best) { [view.ty, view.tp] = best; view.free = 0.9; }
}
// a job is finished; the hair comes before the beard
function jobDone() { client.next(); view.low = 0; view.free = 0; [view.ty, view.tp] = [0, 0.2]; sound.done(); nextStep(); }
// the next step of this customer: towel, a job, flame, cologne; after the last one he pays
function nextStep() {
  const s = flow.plan.shift(), { life } = client; sound.fire(-1); life.side = 0; client.heat.value = 0; if (s !== 'beard' && s !== 'hair') { wakeUp(false); startle = 0; } /* the flame and the cologne wake anybody */ if (!s) { rites.end(); return finish(); } if (s === 'beard' || s === 'hair') { rites.end(); life.feel(null); startJob(); ui.tip(TIPS[tool], 6); return; }
  talk(chat.pause()); if (s === 'flame' && client.openEars()) for (const w of [0, 140, 300]) setTimeout(() => sound.snip(true), w); rites.begin(s, client); idle = 0; ui.job(s); ui.tip(TIPS[s], 6); life.feel(FEEL[s]); view.free = 0; client.hint.value = 0; for (const k in tools) tools[k].visible = false;
}
const FEEL = { towel: { brows: 0.25 }, bliss: { blinkL: 1, blinkR: 1, smile: 0.35, brows: 0.3 }, flame: { wide: 0.55, stretch: 0.35, brows: 0.35 }, burnt: { open: 0.75, wide: 1, brows: 0.9, upper: 0.3 }, cologne: { brows: 0.3, smile: 0.15 }, clap: { squint: 0.8, blinkL: 0.75, blinkR: 0.75, pucker: 0.5 }, fresh: { smile: 0.8, squint: 0.2, brows: 0.4 }, sting: { open: 0.6, stretch: 0.7, squint: 0.9, blinkL: 0.8, blinkR: 0.8, brows: 0.6 } }; let sting = 0;
// towel, flame and cologne: what the hand does, and how he takes it
function rite(dt) {
  const { life } = client, h = !busy() && walk.at < 0.02 && (ptr.on || ptr.down) && ptr.mode !== 'look' ? cast() : null, id = rites.id, L = RITE_LINES[client.id], down = ptr.down && ptr.mode === 'work'; canvas.classList.toggle('on', !!h); if (down) idle = 0; const r = rites.step(dt, time, h, down); if (walk.at > 0.02) hand.hide(); hot = r.hot > 0 ? 1 : 0;
  if (id === 'towel') { if (r.start) { life.feel(FEEL.bliss); sound.steam(); sound.sigh(client.id); line2(L.towel, 2.4); } if (r.done) { life.feel(FEEL.fresh); sound.ready(); } }
  if (id === 'flame') { const k = rites.ear ? -1 : 1; life.side = k * 0.3; client.heat.value = Math.min(1, r.heat * 0.9); client.heatAt.value.set(8.4 * k, 0.8, 0).applyMatrix4(client.head.frame(new THREE.Matrix4())); sound.fire(h ? r.speed || 0 : -1); if (r.lit) sound.singe(); if (r.side) { ui.tip(T('Tamam, şimdi öbür kulak'), 2.5); sound.ready(); view.free = 0; } if (r.done) { life.feel(FEEL.fresh); sound.ready(); }
    if (r.burn) { client.burns++; client.mask.dab(h.p, 2.6, 0.6); life.feel(FEEL.burnt); life.shove(-0.1, -k * 0.5); sting = 1; sound.ouch(); line2(L.burn, 2.2); ui.tip(T('Çok tuttun, kulağını yaktın!'), 3); tell(wait.nick()); } if (sting > 0 && (sting -= dt) <= 0) life.feel(FEEL.flame); }
  if (id === 'cologne') { if (r.start) sound.glug(); if (r.pat) { sound.pat(r.side); life.feel(FEEL.clap); life.shove(0.03, -(r.side || 0) * 0.16); if (r.pat === 4) { const s = client.score(), sore = s.sore > DAY.sore || s.nicks > 0; life.feel(sore ? FEEL.sting : FEEL.fresh); sound[sore ? 'ouch' : 'sigh'](client.id); line2(sore ? L.sting : L.fresh, 2); } } }
  if (r.over) nextStep();
}
let hot = 0;
// ---- Rıza Dayı dozes off
let doze = client.id === SLEEPER ? new Doze() : null, startle = 0;
const SLEEP = { blinkL: 1, blinkR: 1, open: 0.2, brows: -0.1 }, STIR = { blinkL: 0.6, blinkR: 0.6, brows: 0.85, open: 0.4 }, STARTLE = { wide: 1, brows: 0.9, open: 0.35 };
const wakeUp = (gently) => { if (!doze?.wake()) return false; const { life } = client; life.drop = 0; life.feel(null); if (gently) { line2(DOZE_LINES.woke, 2.4); sound.grumble(client.id, 1.2, 0, 0); talk(chat.pause(2.5)); } else ui.line(null); return true; };
function nap(dt) {
  const { life } = client; if (startle > 0 && (startle -= dt) <= 0) life.feel(null); if (!doze) return; if (doze.asleep && life.frozen) wakeUp(false); if (rites.on || wait.hold || walk.at >= 0.5) return;
  for (const e of doze.step(dt)) {
    if (e === 'nod') { talk(chat.pause()); life.feel(SLEEP); life.drop = 1; line2(DOZE_LINES.nod, 2.2); ui.tip(T('Uyudu! Seslen ya da horlayınca usturayı çek'), 4); }
    if (e === 'snore') { sound.snore(0); line2(DOZE_LINES.snore, DOZE.snore + 0.3); } // the card stays as long as he sleeps, so nothing around it jumps
    if (e === 'stir') { life.feel(STIR); sound.snort(); line2(T('Hrr... hğk!'), 1.2); }
    if (e === 'jerk') { life.drop = 0; life.feel(STARTLE); startle = 0.9; life.shove(-0.16, Math.random() < 0.5 ? -0.14 : 0.14); line2(DOZE_LINES.jerk, 2.2); sound.grumble(client.id, 1, 2, 0); }
  }
}
$('wake').addEventListener('click', () => wakeUp(true));
// ---- the talk in the chair: he tells, you answer
let chat = new Chat(FIRST); const REPLY = { more: T('Eee, sonra?'), hm: T('Hı hı.'), still: T('Kıpırdama abi!'), ha: T('Hah hah ha!') }, LESSON = { more: T('Keyfi yerinde, bahşiş artıyor. Ama gülünce dur!'), hm: T('Lafı uzatmadın, sakin sakin anlatır.'), still: T('Bir süre kıpırdamaz. İkinciye alınır ama!') }, taught = new Set();
const line2 = (text, secs) => ui.line(CHAIR_LINES[client.id].name, client.id, text, secs);
function talk(events) { for (const e of events) { const { life } = client;
  if (e.type === 'part') { if (life.state === 'calm') life.go('talk', e.secs); ui.chat(CHAIR_LINES[client.id].name, client.id, e.text, e.last); }
  if (e.type === 'hush') ui.chat(null); if (e.type === 'line') { line2(e.text, e.secs); sound.grumble(client.id, 1.4, 1, 0); } if (e.type === 'still') life.still(e.secs);
  if (e.type === 'laugh') { if (life.state === 'laugh') life.until += CHAT.more; else if (life.state === 'warn') life.queue[1] = e.secs; else if (!life.frozen) life.go('laugh', e.secs); } } }
const reply = (k) => { if (busy() || !chat.open) return; const r = chat.answer(k); if (!r.ok) return; bubbles.mine(REPLY[r.last && k === 'more' ? 'ha' : k]); sound.grumble('cemal', 0.7, k === 'still' ? 2 : 0, 0); talk(r.out); if (!taught.has(k)) { taught.add(k); ui.tip(LESSON[k], 4); } };
function startJob() { step = STEPS[client.job][0]; forced = null; progress = [0, 0]; take(KIT[client.job][0]); idle = 0; ui.job(client.job); }

// ---- where the barber looks: at the chin in front of him, round the shop, the walk in from the door, or from the corner while customers change
let time = 0; const walk = { at: 0, want: 0 }, tour = { on: false, t: 0, secs: 5, near: 1 }, cut = { on: false, look: V(0.5, 0.95, -1), t: 0 }, A = { p: V(), q: new THREE.Quaternion() }, B = { p: V(), q: new THREE.Quaternion() }, aimAt = new THREE.Matrix4(), UP = V(0, 1, 0), MID = V(...HEAD);
const path = new THREE.CatmullRomCurve3([[2.35, 1.75, -2.75], [2.0, 1.8, -0.9], [1.25, 1.78, 0.75], [0.3, 1.72, 0.95]].map((p) => V(...p))), sees = new THREE.CatmullRomCurve3([[-0.9, 1.2, 0.6], [-1.2, 1.15, -1.2], [-0.7, 1.1, -2.4], [0, 1.4, -1]].map((p) => V(...p)));
function look(dt) {
  view.ty = clamp(view.ty, -1.35, 1.35); view.tp = clamp(view.tp, -0.4, hairy() ? 1.05 : 0.75); gaze.ty = clamp(gaze.ty, -1.9, 1.9); gaze.tp = clamp(gaze.tp, -0.6, 0.45); for (const [v, k] of [[view, ptr.down && ptr.mode === 'look' ? 9 : 4.5], [gaze, 9]]) { v.yaw += (v.ty - v.yaw) * Math.min(1, dt * k); v.pitch += (v.tp - v.pitch) * Math.min(1, dt * k); }
  // at work: always the same step away from the face, the angle of view makes it fit the screen
  const tall = clamp((0.85 - camera.aspect) / 0.35, 0, 1), dist = 0.5 - 0.07 * tall, fit = 2 * Math.atan(Math.max(0.193, (0.112 + 0.012 * tall) / camera.aspect) / dist), cp = Math.cos(view.pitch); lifted += ((view.low || 0) - lifted) * Math.min(1, dt * 3.5); A.p.set(Math.sin(view.yaw) * cp, Math.sin(view.pitch), Math.cos(view.yaw) * cp).multiplyScalar(dist).add(MID); aimAt.lookAt(A.p, V().copy(MID).add(V(0, 0.005 + 0.055 * tall - 0.055 * lifted, 0)), UP); A.q.setFromRotationMatrix(aimAt); let fov = fit * 180 / Math.PI;
  walk.at += Math.sign(walk.want - walk.at) * Math.min(Math.abs(walk.want - walk.at), dt / 0.7); const wide = camera.aspect < 0.8 ? 74 : 60;
  if (walk.at > 0) { const k = ease(walk.at); B.p.set(0.1, 1.74, 1.08); B.q.setFromEuler(new THREE.Euler(gaze.pitch, gaze.yaw, 0, 'YXZ')); A.p.lerp(B.p, k); A.q.slerp(B.q, k); fov += (wide - fov) * k; }
  if (tour.on) { tour.t += dt; const u = Math.min(1, tour.t / tour.secs), k = ease(Math.min(1, u / 0.8)), n = tour.near = ease(Math.max(0, (u - 0.72) / 0.28)); path.getPoint(k, B.p); aimAt.lookAt(B.p, sees.getPoint(k), UP); B.q.setFromRotationMatrix(aimAt); B.p.lerp(A.p, n); B.q.slerp(A.q, n); A.p.copy(B.p); A.q.copy(B.q); fov = wide + 4 + (fov - wide - 4) * n; if (u >= 1) tour.on = false; }
  if (cut.on) { const who = flow.come && !flow.sat ? flow.next : crew.far(flow.id) < 3.2 ? flow.id : flow.next, t = who ? crew.head(who, V()) : V(0.4, 1.3, -1.4); t.y -= 0.35; if (camera.aspect > 1) t.lerp(V(0.5, 0.9, -1.1), 0.62); cut.look.lerp(t, cut.t ? 1 - Math.exp(-dt * 3.2) : 1); cut.t += dt; A.p.set(-1.62 + cut.t * 0.02, 1.78, 1.12); aimAt.lookAt(A.p, cut.look, UP); A.q.setFromRotationMatrix(aimAt); fov = camera.aspect < 0.8 ? 62 : 54; }
  eye.position.copy(A.p); eye.quaternion.copy(A.q); camera.position.copy(A.p).applyMatrix4(toHead); camera.quaternion.copy(TILT).multiply(A.q); if (Math.abs(eye.fov - fov) > 1e-4) { eye.fov = camera.fov = fov; eye.updateProjectionMatrix(); camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); eye.updateMatrixWorld();
  const ly = view.yaw * 0.5 - 0.62; key.position.set(Math.sin(ly) * 57, 38, Math.cos(ly) * 57);
}

// ---- the ones who wait
const side = V(), sideOf = (id) => { crew.head(id, side).applyMatrix4(eye.matrixWorldInverse); return clamp(side.x / Math.max(0.6, Math.abs(side.z)), -1, 1); }; let told = false;
const promise = (id) => { if (busy() || !wait.who(id)?.here) return; const r = wait.calm(id); if (r.ok) { bubbles.mine(r.text); told = true; } else ui.tip(T('Ona az önce söz verdin, birazdan.'), 2); tell(r.out); }, bubbles = makeBubbles($('bubbles'), promise);
// what happened in the waiting corner, made visible and audible
function tell(events) { for (const e of events) {
  if (e.type === 'say') { const b = e.bubble, dozing = crew.all[b.id].asleep; bubbles.add(b); crew.speak(b, eye.position.clone()); if (dozing) sound.snore(sideOf(b.id)); else sound.grumble(b.id, b.secs, b.level, sideOf(b.id)); if (!told && b.kind === 'say' && b.level > 0) { told = true; ui.tip(T('Söylenene dokun: "Geliyorum abi!"'), 5); } }
  if (e.type === 'arrive') { crew.enter(e.id); ui.tip(T('{0} geliyor!', wait.who(e.id).name), 3); }
  if (e.type === 'hush') bubbles.drop(e.bubble); if (e.type === 'tea') sound.tea(); if (e.type === 'leave') { day.lost++; crew.leave(e.id); album.push({ id: e.id, lost: true }); ui.tip(T('{0} sıkıldı, gidiyor!', wait.who(e.id).name), 3); } } }
const tea = () => { if (busy()) return; if (wait.orderTea()) { bubbles.mine(T('Oğlum, {0} çay!', wait.left)); sound.grumble('cemal', 0.9, 1, 0); } }; $('tea').addEventListener('click', tea);
const box = V(), faceBox = () => { const c = box.set(0, 1, -1).project(camera), x = (c.x + 1) / 2 * innerWidth, y = (1 - c.y) / 2 * innerHeight, k = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.length()); return { l: x - 9.6 * k, r: x + 9.6 * k, t: y - 13 * k, b: y + 15 * k }; };
const around = (on) => { if (busy() && on) return; walk.want = on ? 1 : 0; if (on) { gaze.ty = gaze.yaw = clamp(view.yaw * 0.6, -0.5, 0.5); gaze.tp = gaze.pitch = -0.12; } $('around').setAttribute('aria-pressed', on); $('around').setAttribute('aria-label', on ? T('Tıraşa dön') : T('Etrafa bak')); }; $('around').addEventListener('click', () => around(!walk.want));

// ---- one customer after the other: shave, thanks, up and out, the next one sits down
const flow = { at: 'ask', t: 0, id: FIRST, next: null, pending: false, skip: false, come: false, sat: false, ready: null }, MOOD = { happy: { smile: 0.85, squint: 0.3, brows: 0.3 }, meh: { frown: 0.25, brows: 0.4, side: 0.3 }, angry: { angry: 1, frown: 0.9, stretch: 0.35, squint: 0.4 } }, FACE = { happy: { smile: 0.8 }, meh: {}, angry: { frown: 0.9, down: 0.9, sneer: 0.4 } }, any = (l) => l[Math.random() * l.length | 0], line = (id, k, job) => any(CHAIR_LINES[id][job === 'hair' || (job === 'both' && Math.random() < 0.5) ? 'cut' : 'shave'][k]);
// "Saç mı, sakal mı?" The barber asks, the customer decides, and the right tools lie ready
function ask() { if (flow.at !== 'ask' || tour.on || ui.covered) return; Object.assign(flow, { at: 'answer', t: 0, skip: false, said: false, job: day.ask(client.id) }); ui.ask(false); bubbles.mine(T('Saç mı, sakal mı abi?')); sound.grumble('cemal', 1.3, 0, 0); }
function answer() {
  if (!flow.said && flow.t > (flow.skip ? 0.25 : 1.05)) { flow.said = true; flow.t = 2; flow.skip = false; bubbles.hush(); client.life.go('talk', 2.1); ui.says(CHAIR_LINES[client.id].name, any(CHAIR_LINES[client.id].want[flow.job]), flow.job); sound.grumble(client.id, 2, 1, 0); }
  if (flow.said && (flow.t > 4.5 || (flow.skip && flow.t > 2.35))) { ui.says(null); client.jobs = flow.job === 'both' ? ['hair', 'beard'] : [flow.job]; Object.assign(flow, { at: 'shave', t: 0, skip: false, plan: PLAN[flow.job].slice() }); Object.assign(client.life, { auto: true, until: 2.5 }); nextStep(); }
}
function finish() {
  if (flow.at !== 'shave') return; if (coach && !day.served.length) { day.at = DAY.hurry[flow.job] * 0.6; /* nobody timed him, so no prize for speed either */ learn(); } around(false); wakeUp(false); doze = null; startle = 0; talk(chat.pause()); ui.line(null); const r = day.pay(client.id, client.score(), flow.job, chat.tip), next = wait.turn; Object.assign(flow, { at: 'thanks', t: 0, id: client.id, next: null, pending: !next && wait.expected > 0, skip: false, come: false, sat: false, ready: null, mood: r.mood }); wait.hold = true; day.on = false; document.body.classList.add('show');
  Object.assign(flow, { shot: false, stars: r.stars }); client.life.settle(MOOD[r.mood]); client.hint.value = 0; [view.ty, view.tp] = [0, 0.2]; crew.all[client.id].mood = FACE[r.mood]; sound[r.mood === 'angry' ? 'sad' : 'done'](); sound.grumble(client.id, 1.8, r.mood === 'angry' ? 2 : 0, 0); ui.paid(r, line(client.id, r.mood, flow.job)); ui.money(day.money, r.price + r.tip);
  if (next) prepare(next.id); else if (flow.pending) tell(wait.hurry());
}
// the one who is next: taken off the seats, his close-up head made while the cape is still swinging
function prepare(id) { flow.next = id; flow.pending = false; tell(wait.take(id)); build(id).then(async (c) => { await renderer.compileAsync(c.group, camera, scene).catch(() => {}); flow.ready = c; }); }
function sitDown() { // the cape hides the change: from here on he is seen up close
  const c = flow.ready; cut.on = false; crew.settle(flow.id, flow.next); shop.chair.rotation.y = 0; client.dispose(); client = game.client = seat(c); Object.assign(flow, { t: 0, id: c.id }); Object.assign(view, { yaw: 0, ty: 0, pitch: 0.2, tp: 0.2, free: 1 }); day.at = 0; document.body.classList.remove('show'); if (music.next()) sound.dial(); greet();
}
const greet = () => { rites.end(); view.low = 0; doze = client.id === SLEEPER ? new Doze() : null; startle = 0; chat = new Chat(client.id); ui.chat(null); ui.line(null); flow.at = 'ask'; flow.skip = false; client.life.auto = false; ui.says(null); ui.ask(true); startJob(); };
function change(dt) {
  flow.t += dt; if (flow.at === 'shave' || flow.at === 'end' || flow.at === 'ask') return; if (flow.at === 'answer') return answer();
  if (flow.at === 'thanks') { if (flow.t < 0.9 && client.done.includes('beard')) client.mask.wipe(1 - dt * 7); if (flow.t > 3.2 || (flow.skip && flow.t > 0.7)) { flow.at = 'cover'; ui.cover({ short: true, text: flow.next || flow.pending ? T('Sıradaki!') : T('Paydos!'), then: () => { ui.paid(null); client.group.visible = client.man.group.visible = false; cut.on = true; cut.t = 0; crew.inChair(flow.id, { beard: !client.done.includes('beard'), hair: !client.done.includes('hair') }); Object.assign(flow, { at: 'change', t: 0, skip: false }); } }); } }
  else if (flow.at === 'change') {
    if (flow.pending) { tell(wait.step(dt)); if (wait.turn) prepare(wait.turn.id); } // nobody is sitting yet: wait for the one at the door
    if (!flow.up && flow.t > 0.35) { flow.up = true; crew.rise(flow.id); } if (flow.next && !flow.come && crew.far(flow.id) > 0.5) { flow.come = true; if (crew.all[flow.next].asleep) { bubbles.mine(T('{0}! Sıra sende!', CHAIR_LINES[flow.next].name)); sound.grumble('cemal', 1.2, 1, 0); } crew.come(flow.next); }
    if (!flow.pending && (flow.next ? (flow.sat && crew.spin < 0.4) || (flow.skip && flow.t > 0.3) : crew.far(flow.id) > 4.2 || (flow.skip && flow.t > 0.3))) { flow.up = false; if (flow.next) { flow.at = 'cover'; ui.cover({ text: CHAIR_LINES[flow.next].name, sub: T('Koltuk senin, buyur!'), face: `/assets/ui/${flow.next}.webp`, then: sitDown, ready: () => !!flow.ready }); } else close('all'); }
  }
  shop.chair.rotation.y = crew.spin;
}
function close(why) { const r = day.finish(), best = +(localStorage.getItem('rekor') || 0), won = r.money > best; if (won) localStorage.setItem('rekor', r.money); flow.at = 'end'; flow.why = why; around(false); rites.end(); sound.fire(-1); talk(chat.pause()); sound[r.stars > 2 ? 'done' : 'sad'](); ui.money(day.money); ui.end(r, why, won && best > 0); music.calm(); compose(r, won && best > 0); }
async function reset() { ui.paid(null); ui.tip('', 0); crew.reset(CAST); wait = game.wait = queue(); wait.hold = true; day = game.day = new Day(); bubbles.clear(); ui.clearQueue(); cut.on = false; around(false); shop.chair.rotation.y = 0; const c = await build(FIRST); client.dispose(); client = game.client = seat(c); Object.assign(flow, { t: 0, id: FIRST, next: null, pending: false, up: false, skip: false, come: false, sat: false, ready: null }); greet(); Object.assign(view, { yaw: 0, ty: 0, pitch: 0.2, tp: 0.2, free: 0 }); document.body.classList.remove('show'); ui.money(0); music.calm(); coach = fresh(); album = []; made++; }

// ---- the picture of the day: a photo of each as he leaves the chair, put together when the shop closes
let album = [], picture = null, made = 0;
function keep() { if (flow.at !== 'thanks' || flow.shot || flow.t < 0.6 || ui.hidden || (flow.t < 2.5 && client.head.weight.blinkL > 0.15)) return; /* not in the middle of a blink */ flow.shot = true; album.push({ id: flow.id, stars: flow.stars, img: snap(canvas, faceBox(), renderer.getPixelRatio()) }); }
async function compose(r, best) {
  const n = ++made; picture = null; $('picture').hidden = true; if (!album.length) return;
  const shots = await Promise.all(album.map(async (a) => ({ ...a, name: CHAIR_LINES[a.id].name, img: a.img || await image(`/assets/ui/${a.id}.webp`).catch(() => null) })));
  const c = await dayPicture(shots, { money: r.money + ' ₺', served: T('{0} tıraş', r.served), happy: T('{0} memnun', r.happy), lost: r.lost ? T('{0} kaçan', r.lost) : T('Kaçan yok'), date: new Date().toLocaleDateString(EN ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), record: best ? T('Yeni rekor!') : '', ran: r.lost, gone: T('Sıkıldı, gitti') });
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); if (n !== made || !blob) return; picture = new File([blob], 'saskin-berber.png', { type: 'image/png' }); URL.revokeObjectURL($('save').href); $('save').href = URL.createObjectURL(blob); $('shot').querySelector('img').src = $('save').href; $('send').hidden = !navigator.canShare?.({ files: [picture] }); $('picture').hidden = false;
}
$('picture').addEventListener('click', () => $('shot').showModal()); $('send').addEventListener('click', () => navigator.share({ files: [picture], title: 'Şaşkın Berber' }).catch(() => {}));

// ---- menu
const enter = () => { ui.screen('play'); Object.assign(tour, { on: true, t: 0, near: 0 }); renderer.setAnimationLoop(loop); if (music.open()) sound.dial(); flow.radio = 7; /* seconds of shaving before somebody remarks on the song */ };
const start = async () => { if ($('start').disabled || ui.covered) return; sound.start(); music.play(); if (played) await reset(); played = true; ui.cover({ text: T('Dükkân açılıyor'), sub: any(OPENING), then: enter }); }; let played = false, paused = false;
const settings = () => { if (ui.now === 'play' && (flow.at === 'end' || ui.covered)) return; paused = true; music.duck(0.45); $('set').showModal(); };
for (const id of ['help', 'set']) $(id).addEventListener('close', () => { paused = false; music.duck(1); }); $('start').addEventListener('click', start); $('how').addEventListener('click', () => $('help').showModal()); $('options').addEventListener('click', settings); $('pause').addEventListener('click', settings);
const home = () => { for (const x of document.querySelectorAll('dialog[open]')) x.close(); ui.cover({ text: T('Yine bekleriz!'), sub: T('Kolonyanı unutma'), then: () => { ui.screen('title'); record(); reset(); } }); }, again = () => { for (const x of document.querySelectorAll('dialog[open]')) x.close(); reset().then(() => ui.cover({ text: T('Yeni gün başlıyor'), sub: any(OPENING), then: enter })); };
$('home').addEventListener('click', home); $('leave').addEventListener('click', home); $('again').addEventListener('click', again); $('retry').addEventListener('click', again); $('end').addEventListener('cancel', (e) => e.preventDefault());
coach = fresh(); $('tutor').checked = !learned(); $('tutor').addEventListener('change', () => { if ($('tutor').checked) localStorage.removeItem('ogretici'); else { learn(); coach = false; } });
$('sound').checked = sound.on; $('music').checked = music.on; $('sound').addEventListener('change', () => { sound.start(); sound.set($('sound').checked); }); $('music').addEventListener('change', () => { sound.start(); music.set($('music').checked); });
const record = () => { const b = +(localStorage.getItem('rekor') || 0); $('best').hidden = !b; $('best').textContent = T('Rekorun: {0} ₺', b); }; record(); addEventListener('pointerdown', () => music.play(), { once: true }); addEventListener('visibilitychange', () => { if (document.hidden) sound.ctx?.suspend(); else sound.ctx?.resume(); if (document.hidden && ui.now === 'play' && !busy() && !document.querySelector('dialog[open]')) settings(); });

function frame(dt, real = dt) { // real: the time that truly passed; dt is capped so a hiccup never throws the head about
  ui.step(dt); if (ui.now === 'title') { title.draw(time += dt); return; } if (paused) dt = real = 1e-4; const { life } = client; for (const k in rub) if (k !== 'hair') rub[k] *= 0.6; if (!cut.on) client.step(dt); work(dt, real); if (!busy()) { guide(dt); nap(dt); if (!rites.on && !wait.hold && walk.at < 0.5 && !life.frozen && !doze?.asleep) talk(chat.step(dt)); ui.chatBar(chat.now ? 1 - chat.now.t / CHAT.wait : 0); } if (!paused) change(dt);
  const part = progress[early() ? 0 : 1], glow = !busy() && (part > 0.68 || idle > 2.5) ? 1 : 0; bite *= Math.exp(-dt * 9); client.hint.value += (glow * (0.22 + 0.2 * Math.sin(time * 5)) - client.hint.value) * Math.min(1, dt * 6);
  look(dt); shop.step(dt, time += dt); street.step(dt, time); if (day.on && !tour.on && walk.at < 0.5) for (const e of day.step(dt)) { if (e.type === 'warn') { ui.tip(e.secs === 60 ? T('Son bir dakika!') : T('Son otuz saniye, elini çabuk tut!'), 3); music.hurry(e.secs === 60 ? 1 : 2); } if (e.type === 'tick') sound.tick(e.secs); if (e.type === 'over') { wait.hold = true; day.on = false; document.body.classList.add('show'); close('time'); } }
  if (!tour.on && flow.at === 'shave') { tell(wait.step(dt)); if (flow.radio && !coach && music.playing === 'turku' && (flow.radio -= dt) <= 0) { flow.radio = 0; tell(wait.radio()); } } crew.step(dt, wait, (e) => { if (e.type === 'door') sound.bell(); if (e.type === 'sat') flow.sat = true; if (e.type === 'seated') tell(wait.arrived(e.id)); }); document.body.classList.toggle('tour', tour.on); layers.soft = cut.on ? 0 : 1 - Math.max(walk.at, tour.on ? 1 - tour.near : 0); if (layers.soft < 0.6) layers.soft *= layers.soft / 0.6;
  if (layers.soft < 0.98 && !cut.on && !ui.hidden) mirror.draw(eye); else mirror.glass.visible = false; if (!ui.hidden) layers.draw(shop.scene, eye, scene, camera); keep(); /* nothing to draw behind the foam */ bubbles.step(dt, eye, crew.head, (id) => wait.who(id).patience, walk.at < 0.5 && !tour.on ? faceBox() : null); sound.step(dt, { ...rub, buzz: tools.clippers.visible && !busy() ? 1 + bite : 0, talk: life.state === 'talk' && !cut.on, laugh: life.state === 'laugh' && !cut.on });
  teach(); ui.skip(flow.at === 'change' && !ui.covered); ui.clock(day.left, day.secs); if (rites.on) { ui.steps(0, rites.progress, 0); rites.hint.value += ((idle > 0.6 ? 0.35 + 0.35 * Math.sin(time * 6) : 0) - rites.hint.value) * Math.min(1, dt * 6); } else ui.steps(KIT[client.job].indexOf(tool), hairy() || early() ? Math.min(1, progress[0]) : 1, Math.min(1, progress[1])); ui.face(faceBox()); ui.tea(wait.tea, TEA_WAIT, wait.left > 0); ui.queue(wait.people, wait.turn, promise); ui.stop(!busy() && walk.at < 0.1 && (rites.on ? hot : (life.state === 'warn' || life.state === 'laugh' || doze?.state === 'stir') && tool !== 'brush') && (ptr.on || ptr.down) ? { x: ptr.x, y: ptr.y - (ptr.touch ? LIFT : 0) } : null, rites.on ? T('Çek, yanıyor!') : doze?.state === 'stir' ? T('Dur, sıçrayacak!') : T('Dur, gülecek!')); ui.wake(!busy() && !!doze?.asleep && walk.at < 0.5);
}
const pacer = makePace((a, b) => { layers.scale = LS * a; renderer.setPixelRatio(PR * b); size(); });
shop.scene.environment = scene.environment = shop.reflect(); scene.environmentRotation.setFromQuaternion(TILT); scene.environmentIntensity = 1;
{ const all = [...Object.values(tools), ...Object.values(hand.hands).map((h) => h.mesh), mirror.glass], was = all.map((o) => o.visible); all.forEach((o) => { o.visible = true; }); const cool = rites.warm(client); await Promise.all([renderer.compileAsync(shop.scene, eye), renderer.compileAsync(scene, camera)]); all.forEach((o, i) => { o.visible = was[i]; }); cool(); rites.glimpse(false); } // so that picking up a tool never stutters
let prev = performance.now(), run = true; const ms = [];
const loop = (now) => { if (!run) return; const real = Math.max(0.001, (now - prev) / 1000), /* the first picture can carry an older time than the page */ dt = Math.min(0.05, real); prev = now; const t = performance.now(); frame(dt, real); if (ui.now === 'play') pacer.frame(real); ms.push(performance.now() - t); if (ms.length > 120) ms.shift(); };
const game = window.__berber = { rites, get album() { return album; }, compose, close, get doze() { return doze; }, get coach() { return coach; }, wakeUp, get chat() { return chat; }, nextStep, reply, THREE, renderer, scene, camera, eye, view, gaze, walk, tour, cut, flow, ask, around, shop, street, folk, crew, wait, day, client, bubbles, sound, music, hand, mirror, pacer, tell, tea, layers, ui, title, frame, pick, promise, finish, start, reset, toHead, TILT, ptr, key, ms, get life() { return client.life; }, get head() { return client.head; }, get shave() { return client.shave; }, get step() { return step; }, get tool() { return tool; }, get progress() { return progress; }, hold: (v) => { run = !v; prev = performance.now(); } };
renderer.setAnimationLoop(loop); $('start').disabled = false; $('start').textContent = T('Hadi başla'); if (Q.has('now')) { played = true; ui.screen('play'); client.jobs = (Q.get('job') || 'beard').split(','); flow.at = 'shave'; flow.job = client.jobs.length > 1 ? 'both' : client.jobs[0]; flow.plan = Q.has('rites') ? (Q.get('rites') ? Q.get('rites').split(',') : PLAN[flow.job].slice()) : client.jobs.slice(); if (PLAN.beard.includes(flow.plan[0]) || flow.plan[0] === 'hair') nextStep(); } else greet(); /* ?now&job=hair: straight to work, for the tests; &rites: with towel, flame and cologne, &rites=flame: only that */ ui.fit(); document.body.dataset.ready = '1';
