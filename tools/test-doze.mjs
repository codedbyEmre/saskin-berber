// Rıza Dayı asleep in the chair, without a picture: node tools/test-doze.mjs
import assert from 'assert'; import { Doze, DOZE } from '../src/doze.js'; import { Life } from '../src/life.js'; import { JOLT } from '../src/shave.js';
let bad = 0; const test = (name, f) => { try { const r = f(); console.log('ok  ', name + (r ? ': ' + r : '')); } catch (e) { bad++; console.log('FAIL', name, '\n    ', e.message.split('\n')[0]); } };
const dt = 1 / 30, seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const run = (d, secs) => { const out = []; for (let t = 0; t < secs; t += dt) for (const e of d.step(dt)) out.push({ e, t }); return out; };
// a head that is only numbers
const dummy = () => ({ weight: { open: 0, funnel: 0, stretch: 0, pucker: 0, upper: 0, brows: 0, wide: 0, smile: 0, squint: 0, blinkL: 0, blinkR: 0, frown: 0, press: 0 }, turn: { x: 0, y: 0, z: 0 }, shift: { y: 0 }, look: { x: 0, y: 0 } });
const live = (life, secs) => { let most = 0; for (let t = 0; t < secs; t += 1 / 60) { life.step(1 / 60); most = Math.max(most, life.jolt); } return most; };
test('he nods off, snores, warns, jumps: in that order', () => { const ev = run(new Doze(seeded(1)), 60).map((x) => x.e).join(' '); assert(/^nod( snore)+ stir jerk/.test(ev), ev); return ev.split(' jerk')[0] + ' jerk'; });
test('there is time to lift the blade', () => { for (let s = 1; s < 30; s++) { const ev = run(new Doze(seeded(s)), 120); const i = ev.findIndex((x) => x.e === 'stir'), j = ev.findIndex((x) => x.e === 'jerk'); assert(ev[j].t - ev[i].t >= DOZE.stir - 0.05 && DOZE.stir >= 1); } });
test('woken gently he does not jump, and stays awake a while', () => { const d = new Doze(seeded(2)); run(d, DOZE.first + 2); assert(d.asleep); assert(d.wake()); assert(!d.wake()); const ev = run(d, DOZE.again - 0.2); assert.equal(ev.length, 0, ev.map((x) => x.e).join()); });
test('his head sinks too slowly to be cut by it', () => { const life = new Life(dummy(), seeded(3)); life.feel({ blinkL: 1, blinkR: 1 }); live(life, 3); life.drop = 1; const most = live(life, 8); assert(most < JOLT, most); assert(life.h.turn.z > 0.08, 'his head did not sink: ' + life.h.turn.z); return 'chin moves at most ' + most.toFixed(1) + ' cm/s'; });
test('the jump is fast enough to cut', () => { const life = new Life(dummy(), seeded(4)); life.feel({ blinkL: 1 }); live(life, 2); life.drop = 1; live(life, 6); life.drop = 0; life.shove(-0.16, 0.14); const most = live(life, 1); assert(most > JOLT * 2, most); return most.toFixed(0) + ' cm/s'; });
process.exit(bad ? 1 : 0);
