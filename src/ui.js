// Everything on the glass in front of the shop: clock, till, queue, tools, cards. It only shows; what it means is decided in main.js.
import { makeCurtain } from './curtain.js';
const $ = (id) => document.getElementById(id), star = '<svg><use href="#i-star"/></svg>';
export const NAMES = { hikmet: 'Hikmet Amca', yasar: 'Kasap Yaşar', cemal: 'Taksici Cemal', serkan: 'Damat Serkan', trial: 'Tornacı Rıza' };
export function makeUi(sounds) {
  const q = $('queue'), tools = [...document.querySelectorAll('[data-slot]')], tea = $('tea'), bars = { 0: tools[0].querySelector('u'), 1: tools[1].querySelector('u'), tea: tea.querySelector('u') }, faces = new Map(), was = {};
  const put = (k, v, f) => { if (was[k] === v) return; was[k] = v; f(v); }, stars = (el, n) => { el.innerHTML = star.repeat(5); [...el.children].forEach((s, i) => { s.classList.toggle('on', i < n); s.style.setProperty('--i', i); }); el.setAttribute('aria-label', `5 üzerinden ${n} yıldız`); };
  let tipT = 0, gainT = 0, lineT = 0; const put2 = (c, name, text) => { c.querySelector('b').textContent = name; c.querySelector('span').textContent = text; c.hidden = false; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }; const curtain = makeCurtain($('wipe'), sounds);
  return {
    screen(s) { document.body.dataset.screen = s; }, get now() { return document.body.dataset.screen; },
    tip(s, secs = 4) { $('tip').textContent = s; tipT = secs; },
    clock(left, all) { const s = Math.ceil(left); put('time', s, () => { $('time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('clock').classList.toggle('hot', s <= 30); $('clock').classList.toggle('low', s <= 60); }); put('slice', Math.round(left / all * 500) / 5, (v) => { $('slice').setAttribute('stroke-dasharray', v + ' 100'); $('arm').setAttribute('transform', `rotate(${-v * 3.6} 32 32)`); }); },
    money(n, plus = 0) { put('money', n, () => { $('money').textContent = n + ' ₺'; }); if (plus) { $('gain').textContent = '+' + plus; $('gain').classList.remove('up'); void $('gain').offsetWidth; $('gain').classList.add('up'); gainT = 1.6; } },
    // which tools lie ready: for the beard or for the hair
    job(j) { put('job', j, () => { const t = { beard: [['brush', 'Köpük'], ['razor', 'Tıraş']], hair: [['clippers', 'Makine'], ['scissors', 'Makas']], towel: [['towel', 'Sıcak havlu']], flame: [['flame', 'Kulak alevi']], cologne: [['cologne', 'Kolonya']] }[j]; tools.forEach((b, i) => { b.hidden = !t[i]; if (!t[i]) return; b.querySelector('use').setAttribute('href', '#i-' + t[i][0]); b.querySelector('span').textContent = t[i][1]; b.classList.remove('new'); void b.offsetWidth; b.classList.add('new'); }); }); },
    steps(slot, a, b) { tools.forEach((t, k) => put('p' + k, k === slot, (v) => t.setAttribute('aria-pressed', v))); [a, b].forEach((x, k) => put('bar' + k, Math.round(x * 100), (v) => { bars[k].style.scale = v / 100 + ' 1'; })); },
    ask(on) { $('ask').hidden = !on; if (on) document.body.classList.add('asking'); },
    // the customer's answer, with a picture of what he wants
    says(name, text, job) { const e = $('says'); e.hidden = !name; if (!name) { document.body.classList.remove('asking'); return; } e.querySelector('b').textContent = name; e.querySelector('span').textContent = text; e.querySelector('i').innerHTML = (job === 'both' ? ['scissors', 'razor'] : job === 'hair' ? ['scissors'] : ['razor']).map((i) => `<svg><use href="#i-${i}"/></svg>`).join(''); },
    // the customer's story and your answers; `last`: the joke, and you laugh along. line: something he says without waiting for an answer
    chat(name, id, text, last) { const c = $('chat'), r = $('replies'); r.hidden = !name; document.body.classList.toggle('chatting', !!name); if (!name) { if (lineT <= 0) c.hidden = true; return; } lineT = 0; put2(c, name, text); c.classList.remove('plain'); r.querySelector('[data-reply="more"] span').textContent = last ? 'Hah hah ha!' : 'Eee, sonra?'; },
    line(name, id, text, secs = 2) { if (!name) { lineT = 0; $('chat').hidden = true; return; } lineT = secs; put2($('chat'), name, text); $('chat').classList.add('plain'); },
    chatBar(v) { put('chatBar', Math.round(v * 60) / 60, (x) => { $('chat').querySelector('i').style.scale = x + ' 1'; }); },
    // where the face is: beside it there is room to talk, or else above it
    face(f) { put('face', Math.round(f.l / 4) * 4, (l) => { document.body.classList.toggle('slim', l < 236); $('talk').style.setProperty('--fl', l + 'px'); }); },
    tea(T, wait, here) { put('teaOff', T.ready > 0 || !here, (v) => { tea.disabled = v; }); put('teaBar', Math.round((1 - T.ready / wait) * 50) / 50, (v) => { bars.tea.style.scale = v + ' 1'; }); put('teaText', T.coming > 0 ? 'Çay geliyor' : 'Çay söyle', (v) => { tea.querySelector('span').textContent = v; }); },
    // the ones who wait, the next one first
    queue(people, turn, onTap) { for (const p of people) { let f = faces.get(p.id); if (!f && p.here) { f = document.createElement('li'); f.innerHTML = `<button aria-label="${p.name}: Geliyorum abi!"><img src="/assets/ui/${p.id}.webp" alt="" draggable="false"></button>`; f.firstChild.addEventListener('click', () => onTap(p.id)); q.append(f); faces.set(p.id, f); } if (f && !p.here) { faces.delete(p.id); f.classList.add(p.taken ? 'taken' : 'lost'); setTimeout(() => f.remove(), 700); continue; } if (!f) continue; const v = Math.round(p.patience * 100); if (f.v !== v) { f.v = v; f.style.setProperty('--p', v); f.dataset.mood = v > 66 ? 0 : v > 33 ? 1 : 2; } if (f.turn !== (p === turn)) { f.turn = p === turn; f.classList.toggle('turn', f.turn); } } },
    clearQueue() { faces.clear(); q.replaceChildren(); },
    skip(on) { put('skip', on, (v) => { $('skip').hidden = !v; }); },
    stop(at, text) { const e = $('stop'); if (at) put('stop', text, (v) => { e.textContent = v; }); if (!at) { if (!e.hidden) e.hidden = true; return; } e.hidden = false; e.style.transform = `translate(${Math.max(80, Math.min(innerWidth - 80, at.x))}px,${Math.max(120, at.y)}px)`; },
    paid(r, line) { const e = $('paid'); if (!r) { e.hidden = true; return; } e.dataset.mood = r.mood; e.querySelector('h2').textContent = { happy: 'Sıhhatler olsun!', meh: 'Oldu gibi', angry: r.job === 'hair' ? 'Olmadı bu saç!' : 'Yandı bu yüz!' }[r.mood]; e.querySelector('.says').textContent = `“${line}”`; stars(e.querySelector('.stars'), r.stars); e.querySelector('.sum').innerHTML = `<b>${r.price} ₺</b>${r.tip ? `<b>+${r.tip} ₺ bahşiş</b>` : ''}${r.chat > 0 ? '<b>Muhabbet güzeldi</b>' : ''}${r.bonus ? `<b>+${r.bonus} sn süre</b>` : ''}`; e.hidden = false; },
    end(r, why, best) { const e = $('end'); e.querySelector('h2').textContent = why === 'time' ? 'Paydos, dükkân kapandı!' : r.lost ? 'Gün bitti' : 'Herkes tıraşlı!'; stars(e.querySelector('.stars'), r.stars); e.querySelector('.big').textContent = r.money + ' ₺'; e.querySelector('dl').innerHTML = [['Tıraş edilen', r.served], ['Memnun kalan', r.happy], ['Kaçan müşteri', r.lost], ...(r.extra ? [['Erken bitirme', '+' + r.extra + ' ₺']] : [])].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); e.querySelector('.record').hidden = !best; e.showModal(); },
    // see curtain.js
    cover: curtain.cover, fit: curtain.fit, get covered() { return curtain.on; }, get hidden() { return curtain.shown; },
    step(dt) { if ((tipT -= dt) < 0 && $('tip').textContent) $('tip').textContent = ''; if (lineT > 0 && (lineT -= dt) <= 0) $('chat').hidden = true; curtain.step(dt); },
  };
}
