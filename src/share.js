// The picture of the day: everybody as he left the chair, what he thought of it, and the till. Drawn on a canvas in the player's own browser;
// it goes nowhere unless the player sends or saves it.
import logo from './logo.js';
export const SIZE = { w: 1080, h: 1350 }, PHOTO = { w: 300, h: 360 };
const INK = '#12475a', RED = '#d8402f', CREAM = '#fffdf5', SUN = '#ffc53d';
// the face on the screen, cut out of the game's own picture; face: {l, r, t, b} in CSS pixels, k: canvas pixels for each of them
export function snap(source, face, k) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = PHOTO.w; c.height = PHOTO.h; let w = (face.r - face.l) * 1.3 * k, h = w * PHOTO.h / PHOTO.w; const fit = Math.min(1, source.width / w, source.height / h); w *= fit; h *= fit;
  const x = Math.max(0, Math.min(source.width - w, (face.l + face.r) / 2 * k - w / 2)), y = Math.max(0, Math.min(source.height - h, face.t * k - h * 0.03)); g.drawImage(source, x, y, w, h, 0, 0, c.width, c.height); return c;
}
export const image = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
const star = (g, x, y, r, on) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = on ? SUN : '#e7e2d3'; g.fill(); g.lineWidth = r * 0.16; g.lineJoin = 'round'; g.strokeStyle = on ? '#a86400' : '#cfc8b4'; g.stroke(); };
const box = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
const pole = (g, y, h, W) => { g.save(); g.beginPath(); g.rect(0, y, W, h); g.clip(); g.fillStyle = CREAM; g.fillRect(0, y, W, h); for (let x = -h, i = 0; x < W + h; x += 46, i++) { g.fillStyle = i % 2 ? RED : '#2a6f97'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + h, y); g.lineTo(x + h + 23, y); g.lineTo(x + 23, y + h); g.fill(); } g.restore(); };
const words = (g, s, x, y, size, color, o = {}) => { g.font = `${o.weight || 600} ${size}px ${o.round ? 'Round' : 'Puff'}, Round, sans-serif`; g.fillStyle = color; g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic'; let t = s; if (o.max) while (g.measureText(t).width > o.max && size > 14) g.font = g.font.replace(`${size}px`, `${--size}px`); g.fillText(t, x, y); };
// shots: [{ name, img, stars, lost }]; t: { served, happy, lost, money, date, record, gone }, already in the player's language
export async function dayPicture(shots, t) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), { w: W, h: H } = SIZE; c.width = W; c.height = H;
  await Promise.all(['600 60px Puff', '800 30px Round'].map((f) => document.fonts.load(f, 'ŞşğİıçöüÇ₺Aa1'))).catch(() => {});
  g.fillStyle = '#a9dccb'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 4; for (let x = 0; x <= W; x += 108) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y <= H; y += 108) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  pole(g, 0, 26, W); pole(g, H - 26, 26, W);
  const mark = await image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logo.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="795" height="434" '))).catch(() => null); if (mark) g.drawImage(mark, W / 2 - 250, 44, 500, 500 * 434 / 795);
  g.shadowColor = 'rgba(10,42,55,0.25)'; g.shadowBlur = 40; g.shadowOffsetY = 14; box(g, 44, 340, W - 88, 958, 52, CREAM); g.shadowColor = 'transparent'; g.setLineDash([22, 16]); g.lineWidth = 5; g.strokeStyle = '#f0c3ae'; g.beginPath(); g.roundRect(64, 360, W - 128, 918, 38); g.stroke(); g.setLineDash([]);
  const rows = shots.length > 3 ? [shots.slice(0, 3), shots.slice(3, 6)] : [shots], pw = 270, ph = 344, top = rows.length > 1 ? 382 : 560;
  rows.forEach((row, r) => row.forEach((s, i) => {
    const x = W / 2 + (i - (row.length - 1) / 2) * (pw + 34), y = top + r * (ph + 18) + ph / 2, tilt = [-0.035, 0.022, -0.018, 0.03, -0.028][(r * 3 + i) % 5];
    g.save(); g.translate(x, y); g.rotate(tilt); g.shadowColor = 'rgba(10,42,55,0.28)'; g.shadowBlur = 20; g.shadowOffsetY = 8; box(g, -pw / 2, -ph / 2, pw, ph, 14, '#fff'); g.shadowColor = 'transparent';
    const iw = pw - 24, ih = 250; g.save(); g.beginPath(); g.rect(-iw / 2, -ph / 2 + 12, iw, ih); g.clip(); if (s.lost) g.filter = 'grayscale(1)'; if (s.img) { const k = Math.max(iw / s.img.width, ih / s.img.height); g.drawImage(s.img, -s.img.width * k / 2, -ph / 2 + 12, s.img.width * k, s.img.height * k); } g.restore();
    words(g, s.name, 0, -ph / 2 + 300, 27, INK, { max: pw - 28 });
    if (s.lost) { g.save(); g.translate(0, -ph / 2 + 200); g.rotate(-0.14); box(g, -112, -30, 224, 52, 12, RED); words(g, t.gone, 0, 7, 26, CREAM, { max: 206 }); g.restore(); } else for (let k = 0; k < 5; k++) star(g, (k - 2) * 38, -ph / 2 + 327, 15, k < s.stars);
    g.restore();
  }));
  words(g, t.money, 108, 1238, 118, INK, { align: 'left', max: 440 }); words(g, t.served, W - 108, 1160, 34, INK, { align: 'right', round: true, weight: 800, max: 420 }); words(g, t.happy, W - 108, 1204, 34, '#1f7362', { align: 'right', round: true, weight: 800, max: 420 }); words(g, t.lost, W - 108, 1248, 34, t.ran ? RED : '#1f7362', { align: 'right', round: true, weight: 800, max: 420 });
  words(g, t.date, 112, 1146, 30, '#6d8790', { align: 'left', round: true, weight: 800, max: 430 });
  if (t.record) { g.save(); g.translate(W - 190, 318); g.rotate(0.16); box(g, -130, -36, 260, 70, 35, RED); words(g, t.record, 0, 12, 36, CREAM, { max: 232 }); g.restore(); }
  return c;
}
