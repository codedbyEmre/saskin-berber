// The working day: one clock, one till, who comes next and how each shave is paid. No picture here; tools/test-day.mjs plays whole days with it.
export const DAY = { secs: 300, bonus: { beard: 15, hair: 15, both: 25 }, price: { beard: 100, hair: 120, both: 220 }, sore: 0.10, hurry: { beard: 55, hair: 52, both: 95 }, done: 0.93, foam: 0.9 }; // sore: more redness than this and nobody says thank you; done, foam: shares that count as finished
export class Day {
  constructor({ secs = DAY.secs, rnd = Math.random } = {}) { this.wants = ['beard', 'hair', 'both']; for (let i = 2; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [this.wants[i], this.wants[j]] = [this.wants[j], this.wants[i]]; } this.wants.unshift('hair'); // the second customer always wants a haircut, the others whatever comes
    this.secs = secs; this.left = secs; this.money = 0; this.served = []; this.lost = 0; this.over = false; this.at = 0; }
  // the clock only runs while there is somebody to shave
  step(dt) { const out = []; if (this.over) return out; const was = this.left; this.left = Math.max(0, was - dt); this.at += dt; for (const s of [60, 30]) if (was > s && this.left <= s) out.push({ type: 'warn', secs: s }); if (this.left && this.left < 10 && Math.ceil(was) !== Math.ceil(this.left)) out.push({ type: 'tick', secs: Math.ceil(this.left) }); if (!this.left) { this.over = true; out.push({ type: 'over', why: 'time' }); } return out; }
  // hair, beard or both? The bald one has no choice
  ask(id) { return id === 'trial' ? 'beard' : this.wants.shift() || 'beard'; }
  // what the customer thinks of the work: thanks and a tip, a shrug, or a complaint
  pay(id, score, job = 'beard', talk = 0) { // talk: what the chat was worth to him, in ₺; may be less than nothing, but only a tip can shrink
    const { sore } = score, nicks = Math.max(0, score.nicks - (job === 'both' ? 1 : 0)), /* twice the work, one more slip is forgiven */ secs = this.at; this.at = 0; const mood = nicks > 2 || sore > DAY.sore * 2 ? 'angry' : nicks > 1 || sore > DAY.sore ? 'meh' : 'happy';
    const stars = Math.max(1, 5 - Math.min(2, nicks) - (nicks > 2 ? 1 : 0) - (sore > DAY.sore * 2 ? 2 : sore > DAY.sore ? 1 : 0)), quick = Math.max(0, Math.round((DAY.hurry[job] - secs) / 3) * 5), chat = mood === 'happy' ? talk : 0, tip = mood === 'happy' ? Math.max(0, (stars - 3) * 20 + quick + chat) : 0, price = mood === 'angry' ? DAY.price[job] / 2 : DAY.price[job], bonus = mood === 'happy' ? DAY.bonus[job] : 0;
    const r = { id, job, mood, stars, price, tip, chat, bonus, secs, nicks, sore }; this.money += price + tip; this.left = Math.min(this.secs, this.left + bonus); this.served.push(r); return r;
  }
  finish() { this.over = true; const n = this.served.length, all = n + this.lost, extra = this.left > 0 && !this.lost ? Math.round(this.left) * 2 : 0; this.money += extra; const mean = n ? this.served.reduce((s, r) => s + r.stars, 0) / n : 0; return { money: this.money, extra, served: n, lost: this.lost, happy: this.served.filter((r) => r.mood === 'happy').length, stars: !n ? 0 : Math.max(1, Math.round(mean * n / Math.max(5, all))) }; }
}
