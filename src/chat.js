// The customer tells a story while the blade is on him. Listening pays, but a listener is what makes him laugh. No picture here: tools/test-ritual.mjs
import { STORIES, HUSHED, HELLO } from './lines.js';
export const CHAT = { first: 3, gap: 5, wait: 5.5, soon: 1.7, later: 4.5, laugh: 1.5, more: 1, still: 7, joke: 1.3, tip: 5, most: 5 };
export class Chat {
  // told: stories he has told already are not told again
  constructor(id, { rnd = Math.random } = {}) { this.id = id; this.rnd = rnd; this.l = STORIES[id].slice(); if (rnd() < 0.5) this.l.reverse(); this.points = 0; this.t = CHAT.first; this.now = null; this.part = 0; this.hushed = 0; this.missed = 0; this.over = false; this.laughIn = 0; this.age = 0; }
  get open() { return !!this.now; }
  _close(out, next) { this.now = null; out.push({ type: 'hush' }); this.t = next; }
  step(dt) {
    const out = []; if (this.laughIn > 0 && (this.laughIn -= dt) <= 0) { this.laughIn = 0; out.push({ type: 'laugh', secs: CHAT.laugh }); }
    if (this.now) { if ((this.now.t += dt) >= CHAT.wait) { if (!this.now.last && ++this.missed % 2 === 0) { this.points--; this._close(out, CHAT.later); out.push({ type: 'line', text: HELLO[this.id], secs: 2.2 }); } else this._close(out, this._then(CHAT.later)); } return out; }
    if (this.over || (this.t -= dt) > 0) return out; const s = this.l[0]; if (!s) { this.over = true; return out; }
    const last = this.part === s.length - 1; this.now = { text: s[this.part], last, t: 0 }; if (last) { this.laughIn = CHAT.joke; this.l.shift(); this.part = 0; } else this.part++;
    out.push({ type: 'part', text: this.now.text, last, secs: Math.min(3, 1.1 + this.now.text.length * 0.035) }); return out;
  }
  _then(secs) { return this.part ? secs : CHAT.gap + this.rnd() * 3; } // between two stories he catches his breath
  // 'more' (go on; at the joke: laugh along) | 'hm' | 'still'
  answer(kind) {
    const out = []; if (!this.now || this.now.t < 0.25) return { ok: false, out }; const { last } = this.now; this.missed = 0;
    if (kind === 'more') { this.points += last ? 2 : 1; this._close(out, last ? this._then(0) : CHAT.soon); if (last) out.push({ type: 'laugh', secs: CHAT.laugh + CHAT.more, now: this.laughIn > 0 }); if (last) this.laughIn = 0; }
    else if (kind === 'hm') this._close(out, last ? this._then(0) : CHAT.later);
    else { this.laughIn = 0; this.hushed++; if (this.hushed > 1) { this.points -= 2; this.over = true; } this._close(out, CHAT.still + 2); out.push({ type: 'still', secs: CHAT.still }, { type: 'line', text: HUSHED[this.id][Math.min(1, this.hushed - 1)], secs: 2.2 }); }
    this.points = Math.min(CHAT.most, this.points); return { ok: true, out, last };
  }
  // a cut, or another step begins: he loses the thread for a moment
  pause(secs = 3) { const out = []; this.laughIn = 0; if (this.now) this._close(out, secs); else this.t = Math.max(this.t, secs); return out; }
  get tip() { return this.points * CHAT.tip; }
}
