// Speech bubbles: they hang over whoever speaks, keep off the face being shaved, and move to the edge of the screen when the speaker is out of sight.
import * as THREE from 'three';
const P = new THREE.Vector3();
export function makeBubbles(root, onTap) {
  const live = new Map(), mine = root.querySelector('.mine'), labels = ['corner', 'clock', 'till', 'tip', 'queue', 'chat', 'replies'].map((n) => document.getElementById(n)); let mineT = 0, taken = [], look = 0;
  return {
    live,
    add(b) { const e = document.createElement('button'); e.type = 'button'; e.className = `say l${b.level} ${b.kind}`; const n = document.createElement('b'), s = document.createElement('span'), i = document.createElement('i'); n.textContent = b.name; s.textContent = b.text; e.append(n, s, i); e.setAttribute('aria-label', `${b.name}: ${b.text} Yatıştırmak için dokun.`); e.addEventListener('click', () => onTap(b.id)); root.append(e); live.set(b, { e, i, w: e.offsetWidth, h: e.offsetHeight, x: null, y: 0 }); },
    drop(b) { const o = live.get(b); if (!o) return; live.delete(b); o.e.classList.add('off'); o.e.tabIndex = -1; setTimeout(() => o.e.remove(), 220); },
    clear() { for (const o of live.values()) o.e.remove(); live.clear(); mine.hidden = true; mineT = 0; },
    mine(s) { mine.textContent = s; mine.hidden = false; mineT = 1.7; mine.classList.remove('pop'); void mine.offsetWidth; mine.classList.add('pop'); },
    hush() { mine.hidden = true; mineT = 0; },
    // face: the shaved head on the screen {l, r, t, b}, or null while looking around
    step(dt, eye, headOf, patience, face) {
      if (mineT > 0 && (mineT -= dt) <= 0) mine.hidden = true; const W = innerWidth, H = innerHeight, m = 10, top = W < 640 ? 112 : H < 460 ? 58 : 76, low = H - (W < 640 ? 150 : 90), used = []; if ((look -= dt) <= 0) { look = 0.3; taken = live.size ? labels.filter((l) => l.textContent.trim() || l.children.length).map((l) => { const r = l.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, talk: l.id === 'chat' || l.id === 'replies' }; }).filter((u) => u.w) : []; }
      for (const [b, o] of live) {
        headOf(b.id, P); P.y += 0.25; P.applyMatrix4(eye.matrixWorldInverse); const front = P.z < -0.1, side = Math.sign(P.x) || 1; P.applyMatrix4(eye.projectionMatrix); const ax = (P.x + 1) / 2 * W, ay = (1 - P.y) / 2 * H; let x, y, dock = '';
        const seen = front && ax > 6 && ax < W - 6 && ay > 0 && ay < H, behind = face && ax > face.l - 6 && ax < face.r + 6 && ay > face.t - 10 && ay < face.b;
        if (seen && !behind) { x = ax - o.w / 2; y = ay - o.h - 14; if (face && y + o.h > face.t && y < face.b) { if (ax < (face.l + face.r) / 2) x = Math.min(x, face.l - o.w - 8); else x = Math.max(x, face.r + 8); if (x < m || x + o.w > W - m) dock = 'top'; } if (y < top) y = top; } else dock = seen || (W < 640 && front) ? 'top' : side < 0 ? 'left' : 'right';
        if (dock && W < 640) dock = 'top'; if (dock === 'top') { y = top; x = (seen ? ax < W / 2 : side < 0) ? m : W - o.w - m; } else if (dock) { y = H * 0.3; x = dock === 'left' ? m + 8 : W - o.w - m - 8; }
        x = Math.max(m, Math.min(W - o.w - m, x)); y = Math.max(top, Math.min(low - o.h, y)); const flat = H < 460 && W >= 640 && face, tl = flat && taken.some((u) => u.talk); /* a phone held sideways: beside the face, never over it or over the talk */ if (flat && !(!tl && x + o.w / 2 < (face.l + face.r) / 2 && (x = Math.min(x, face.l - o.w - 8)) >= m)) x = Math.min(face.r + 10, W - o.w - m); if (flat) { if (y > H * 0.45 || dock) y = top; dock = ''; } let cap = 1e9; if (!flat && W >= 640 && !document.body.classList.contains('slim')) for (const u of taken) if (u.talk && x < u.x + u.w + 6 && x + o.w + 6 > u.x) cap = Math.min(cap, u.y - 16); /* the talk in the chair stands here: the others speak above it */ y = Math.min(y, Math.max(top, cap - o.h)); for (const u of taken) if (!(u.talk && cap < 1e9) && x < u.x + u.w + 6 && x + o.w + 6 > u.x && y < u.y + u.h + 8 && y + o.h + 14 > u.y && u.y < H / 2) { if (u.x > W * 0.7) x = u.x - o.w - 14; else y = u.y + u.h + (u.talk ? 20 : 10); } for (const u of used) if (x < u.x + u.w + 8 && x + o.w + 8 > u.x && y < u.y + u.h + 10 && y + o.h + 10 > u.y) { if (dock === 'top' && u.x + u.w + 8 + o.w < W - m) x = u.x + u.w + 8; else if (dock === 'top' && u.x - 8 - o.w > m) x = u.x - 8 - o.w; else y = u.y + u.h + 14 + o.h > cap ? Math.max(top - 6, u.y - o.h - 14) : u.y + u.h + 14; } used.push({ x, y, w: o.w, h: o.h });
        if (o.x === null) { o.x = x; o.y = y; } const k = 1 - Math.exp(-dt * 12); o.x += (x - o.x) * k; o.y += (y - o.y) * k; o.e.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px)`; o.e.dataset.dock = dock; const tx = !front || !seen ? (side < 0 ? 22 : o.w - 22) : ax - o.x; o.e.style.setProperty('--tail', Math.max(20, Math.min(o.w - 20, tx)).toFixed(0) + 'px'); o.i.style.transform = `scaleX(${patience(b.id).toFixed(3)})`; }
    },
  };
}
