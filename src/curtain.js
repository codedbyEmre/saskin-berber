// Between two scenes: foam rises over the picture, the name of the shop bounces in, and a razor shaves the foam away again.
import { letters } from './logo.js';
const RISE = 0.62, STROKE = 0.27, LONG = 1.75, SHORT = 0.5, LATE = 1.12; // seconds; LATE: heavy work waits until the letters have landed
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (x) => Math.max(0, Math.min(1, x)), out = (x) => 1 - (1 - clamp(x)) ** 2.6, both = (x) => (x = clamp(x)) * x * (3 - 2 * x);
// thick foam, painted once per window size: puffs behind puffs, each a little brighter towards the light, and small bubbles between them
function paint(c, W, H, over, [body, light, shade], seed) {
  const k = Math.min(1.5, devicePixelRatio || 1), g = c.getContext('2d'), R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), S = Math.max(26, Math.min(W, H) / 11), top = over * 0.62; c.width = W * k; c.height = (H + over) * k; g.scale(k, k);
  const puff = (x, y, r, a) => { const p = g.createRadialGradient(x - r * 0.28, y - r * 0.38, r * 0.05, x, y, r); p.addColorStop(0, light); p.addColorStop(0.62, body); p.addColorStop(1, shade); g.globalAlpha = a; g.fillStyle = p; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  // the crest: big lumps, uneven like something squeezed out of a can
  for (let x = -S; x < W + S; x += S * (0.75 + R() * 0.5)) puff(x, top + Math.sin(x / S * 0.7 + seed % 7) * over * 0.16 + R() * over * 0.18, S * (1.05 + R() * 0.75), 1);
  g.globalAlpha = 1; g.fillStyle = body; g.fillRect(0, top + S * 0.9, W, H + over);
  for (let y = top + S * 0.7; y < H + over + S; y += S * 0.8) for (let x = -S; x < W + S; x += S * 1.15) puff(x + (R() - 0.5) * S * 1.1, y + (R() - 0.5) * S * 0.9, S * (0.6 + R() * 0.75), 0.24 + 0.34 * Math.max(0, 1 - (y - top) / (over * 1.6)));
  g.lineWidth = 1.2; for (let i = 0; i < W * H / 5200; i++) { const x = R() * W, y = top + S + R() * (H + over - top), r = 1.6 + R() ** 3 * S * 0.24; g.globalAlpha = 0.5; g.fillStyle = shade; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 0.95; g.fillStyle = light; g.beginPath(); g.arc(x - r * 0.22, y - r * 0.26, r * 0.66, 0, 7); g.fill(); }
}
const RAZOR = `<svg viewBox="0 0 400 240"><defs><linearGradient id="rz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa3ab"/><stop offset="0.3" stop-color="#e8eef0"/><stop offset="0.62" stop-color="#b4c3c9"/><stop offset="1" stop-color="#fbfdfd"/></linearGradient></defs>
<g transform="rotate(-34 372 92)"><rect x="352" y="70" width="330" height="44" rx="22" fill="#12475a"/><rect x="358" y="75" width="318" height="34" rx="17" fill="#d8402f"/><rect x="372" y="80" width="280" height="8" rx="4" fill="#fff" opacity="0.32"/><circle cx="640" cy="92" r="8" fill="#ffc53d"/></g>
<path d="M4 74q0-14 14-14h300l64 14q14 4 14 18t-14 18h-46l-14 72H18q-14 0-14-14z" fill="url(#rz)" stroke="#12475a" stroke-width="7" stroke-linejoin="round"/><path d="M12 160h308" stroke="#fff" stroke-width="5" opacity="0.8"/><circle cx="372" cy="92" r="11" fill="#ffc53d" stroke="#12475a" stroke-width="5"/>
<g fill="#fffdf5" stroke="#cfe3dc" stroke-width="3">${[[16, 192, 24], [306, 192, 26], [54, 202, 31], [268, 203, 31], [100, 206, 35], [222, 208, 36], [160, 212, 41]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><rect x="8" y="170" width="312" height="22" fill="#fffdf5"/></svg>`;
export function makeCurtain(root, { foam = () => {}, logo = () => {}, stroke = () => {} } = {}) {
  root.innerHTML = `<div class="sheet"><canvas class="back"></canvas><canvas class="front"></canvas><div class="card"><div class="mark">${letters}</div><p class="shout"></p><p class="who"><img alt=""><span><b></b><em></em></span></p></div></div><div class="razor">${RAZOR}</div>`;
  const $ = (s) => root.querySelector(s), sheet = $('.sheet'), back = $('.back'), front = $('.front'), razor = $('.razor'), card = $('.card'), img = $('img'); let W = 0, H = 0, over = 0, c = null;
  const fit = () => { if (W === innerWidth && H === innerHeight) return; W = innerWidth; H = innerHeight; over = Math.max(110, Math.min(W, H) * 0.24); for (const e of [back, front]) Object.assign(e.style, { width: W + 'px', height: H + over + 'px', top: -over + 'px' }); paint(back, W, H, over, ['#cfe7df', '#e6f4ee', '#a9d1c5'], 4711); paint(front, W, H, over, ['#f8fbf6', '#ffffff', '#bddbd0'], 977); };
  const skip = (e) => { if (!c) return; c.skip = true; if (e.type === 'keydown' && e.key !== 'Tab') { e.stopImmediatePropagation(); e.preventDefault(); } }; root.addEventListener('pointerdown', skip); addEventListener('keydown', skip, { capture: true });
  const put = (y, z) => { front.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; back.style.transform = `translate3d(0,${z.toFixed(1)}px,0)`; };
  // the foam that is left: strips from the left, one stroke down, one up, one down
  function shave(t) {
    const n = W > H * 1.15 ? 3 : 2, w = W / n, i = Math.min(n - 1, Math.floor(t / STROKE)), p = both(t / STROKE - i), down = i % 2 === 0, bw = w * 1.24, k = bw / 400, edge = 176 * k, y = -240 * k + p * (H + 480 * k), at = down ? y : H - y, x0 = i ? i * w - 2 : -40, x1 = (i + 1) * w + (i < n - 1 ? 0 : 60), tilt = 9 * k;
    if (c.i !== i) { c.i = i; stroke(i); } const a = Math.max(-60, Math.min(H + 60, at)), rim = (y0, y1) => { const q = [], m = Math.ceil(Math.abs(y1 - y0) / 16); for (let j = 1; j < m; j++) { const y = y0 + (y1 - y0) * j / m; q.push([x1 + Math.sin(y * 0.071) * 3 + Math.sin(y * 0.19 + i) * 2.4, y]); } return q; }; sheet.style.clipPath = `polygon(${(down ? [[x0, a - tilt], [x1, a + tilt], ...rim(a + tilt, -50), [x1, -50], [W + 60, -50], [W + 60, H + 50], [x0, H + 50]] : [[x0, -50], [W + 60, -50], [W + 60, H + 50], [x1, H + 50], ...rim(H + 50, a - tilt), [x1, a - tilt], [x0, a + tilt]]).map((q) => q.map((v) => v.toFixed(1) + 'px').join(' ')).join(',')})`;
    razor.style.width = bw + 'px'; razor.style.transform = `translate3d(${(i * w - (bw * 0.82 - w) / 2 - bw * 0.01).toFixed(1)}px,${(at - (down ? edge : 240 * k - edge)).toFixed(1)}px,0) scaleY(${down ? 1 : -1}) rotate(1.6deg)`; return t >= STROKE * n;
  }
  return {
    get on() { return !!c; }, get full() { return !!c && c.k === 1; }, get shown() { return !!c && c.k === 1 && c.did && c.pics > 3; }, fit,
    // then: changes the scene, once the foam hides it and ready() agrees. text: what is said under the name; face: a portrait beside it; short: only a word, no name
    cover({ then, ready = () => true, short = false, text = '', sub = '', face = null }) {
      if (c) return; fit(); c = { k: 0, t: 0, then, ready, short, did: false, pics: 0, i: -1, skip: false, plain: calm.matches }; root.classList.toggle('plain', c.plain); root.classList.toggle('short', short); card.classList.remove('in'); $('.shout').textContent = short ? text : ''; $('.who b').textContent = short ? '' : text; $('.who em').textContent = short ? '' : sub; img.hidden = !face; if (face) img.src = face; sheet.style.clipPath = ''; sheet.style.opacity = c.plain ? 0 : 1; put(c.plain ? 0 : H + over, c.plain ? 0 : H + over); razor.style.visibility = 'hidden'; root.style.visibility = 'visible'; foam();
    },
    step(dt) {
      if (!c) return; c.t += dt; if (c.k === 0) { const u = c.t / (c.plain ? 0.25 : RISE); if (c.plain) sheet.style.opacity = clamp(u); else put((H + over) * (1 - out(u * 1.02 - 0.02)), (H + over) * (1 - out(u * 1.22))); if (u > (c.short ? 0.8 : 0.72)) { if (!card.classList.contains('in')) { card.classList.add('in'); if (!c.short) logo(); } } if (u < 1) return; c.k = 1; c.t = 0; }
      if (c.k === 1) { if (!c.did) { if ((c.short || c.skip || c.t > LATE - RISE * 0.28) && c.ready()) { c.did = true; c.then(); } return; } if (c.pics++ < 4 || (!c.skip && c.t < (c.short ? SHORT : LONG))) return; c.k = 2; c.t = 0; razor.style.visibility = c.plain ? 'hidden' : 'visible'; }
      const end = c.plain ? ((sheet.style.opacity = 1 - clamp(c.t / 0.25)), c.t > 0.25) : shave(c.t); if (end) { c = null; root.style.visibility = 'hidden'; razor.style.visibility = 'hidden'; card.classList.remove('in'); }
    },
  };
}
