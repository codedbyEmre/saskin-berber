// The radio on the shelf. Three pieces composed for this game (tools/build-music.mjs): a slow one for the afternoon, a folk song, a 9/8 for when it gets lively.
export const TURN = ['turku', 'ikindi', 'oyun']; // the order the radio goes through, one station for each customer
const PIECES = { ikindi: 32 * 4 * 60 / 92, oyun: 24 * 9 * 60 / 262, turku: 32 * 4 * 60 / 100 }, CUT = 0.1; // exact lengths in seconds; every file runs on a little past its end, so the loop may start at CUT
export function makeMusic(sound) {
  let on = localStorage.getItem('muzik') !== 'kapali', out = null, now = null, want = null, rate = 1, duck = 1; const bufs = {}, LEVEL = 0.36;
  const load = (k) => (bufs[k] ??= fetch(`/assets/music/${k}.m4a`).then((r) => r.arrayBuffer()).then((b) => sound.ctx.decodeAudioData(b)));
  const level = (t = 0.4) => out?.gain.setTargetAtTime(on ? LEVEL * duck : 0, sound.ctx.currentTime, t);
  async function tune(k, fade = 1.2) {
    want = k; if (!sound.ctx || now?.k === k) return; const A = sound.ctx; if (!out) { out = A.createGain(); out.gain.value = 0; out.connect(A.destination); level(); } let b; try { b = await load(k); } catch { delete bufs[k]; return; } if (want !== k || now?.k === k) return;
    const t = A.currentTime, s = A.createBufferSource(), g = A.createGain(), len = Math.min(PIECES[k], b.duration - CUT); s.buffer = b; s.loop = true; s.loopStart = CUT; s.loopEnd = CUT + len; s.playbackRate.value = rate; s.connect(g); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (now ? fade : 0.3)); s.start(t, CUT);
    if (now) { const o = now; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + fade); o.s.stop(t + fade + 0.1); } now = { k, s, g };
  }
  const pace = (r) => { rate = r; if (now) now.s.playbackRate.setTargetAtTime(r, sound.ctx.currentTime, 0.6); };
  return {
    get on() { return on; }, get playing() { return on ? now?.k : null; }, get rate() { return rate; }, get gain() { return out; },
    play() { tune(want || 'ikindi'); }, set(v) { on = v; localStorage.setItem('muzik', on ? 'acik' : 'kapali'); if (on && !now) tune(want || 'ikindi'); level(0.12); },
    // the shop opens with the türkü; a new customer: the radio moves on. Both say whether the station changed
    open() { const was = want; pace(1); tune('turku', 1.6); return was !== 'turku'; }, next() { if (rate !== 1) return false; tune(TURN[(TURN.indexOf(want) + 1) % TURN.length]); return true; }, get wants() { return want; }, hurry(k) { tune('oyun', 0.6); pace(k > 1 ? 1.09 : 1.03); }, calm() { pace(1); tune('ikindi'); },
    duck(v) { if (duck !== v) { duck = v; level(0.25); } },
  };
}
