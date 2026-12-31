// Who waits, how long they still will, and who may grumble next. No picture and no page here: the tests play whole afternoons with it.
import { LINES, COMING } from './lines.js';
export const SECS = { serkan: 315, yasar: 365, cemal: 420, hikmet: 500, trial: Infinity }; // left alone, each gives up after this long; Rıza Dayı dozes and never does
// The day's cast: one is in the chair, two are waiting when the shop opens, the other two walk in later (seconds of clock time; Serkan comes late and is in a hurry)
export function cast(first = 'yasar') { const others = ['hikmet', 'cemal', 'yasar', 'serkan'].filter((id) => id !== first), seats = others.slice(0, 2), rest = [...(first === 'trial' ? [] : ['trial']), ...others.slice(2)]; return { first, seats, later: rest.map((id, i) => ({ id, at: i ? 85 : 18, secs: id === 'serkan' ? 215 : SECS[id] })) }; }
export const SLEEPER = 'trial';
export const MOST = 2, TEA_WAIT = 75, TEA_WALK = 5, AGAIN = 9; // bubbles at once; seconds between two teas, until the tea is there, until one person can be calmed again
const TEA = 0.3, CALM = 0.2, FADE = 0.55, NICK = 0.09;

export class Waiting {
  constructor({ rnd = Math.random, names = ['hikmet', 'yasar', 'cemal', 'serkan'], later = [] } = {}) { this.rnd = rnd; this.t = 0; this.open = 0; this.next = 2.5; this.tea = { ready: 0, coming: 0, cups: 0 }; this.bubbles = []; this.said = null; this.decks = new Map(); this.mine = 0;
    const one = (id, o) => ({ id, name: LINES[id].name, patience: 1, calmed: 0, again: 0, quiet: 0, here: true, coming: false, at: null, secs: SECS[id], ...o });
    this.people = [...names.map((id) => one(id)), ...later.map((l) => one(l.id, { here: false, at: l.at, secs: l.secs || SECS[l.id] }))]; }
  // still to walk in, or on the way to a seat
  get expected() { return this.people.filter((p) => !p.here && (p.coming || p.at !== null)).length; }
  // the next one comes now (nobody is left to take the chair)
  hurry() { const out = []; if (!this.people.some((p) => p.coming)) this.enter(out); return out; }
  enter(out) { const p = this.people.filter((q) => !q.here && q.at !== null).sort((a, b) => a.at - b.at)[0]; if (!p) return; p.at = null; p.coming = true; out.push({ type: 'arrive', id: p.id }); }
  // he has sat down: now he counts, and says hello
  arrived(id) { const p = this.who(id), out = []; if (!p?.coming) return out; p.coming = false; p.here = true; this.say(p, 'hi', out); this.next = Math.max(this.next, 4); return out; }
  // the türkü comes on: one of those waiting has something to say about it, if there is room for a bubble
  radio() { const out = [], l = this.people.filter((p) => p.here); if (l.length && this.bubbles.length < MOST) this.say(l[Math.floor(this.rnd() * l.length)], 'radio', out); return out; }
  who(id) { return this.people.find((p) => p.id === id); }
  get left() { return this.people.filter((p) => p.here).length; }
  level(p) { return p.patience > 0.66 ? 0 : p.patience > 0.33 ? 1 : 2; }
  // the next line from a shuffled pile, so nothing returns before the rest was said, and never twice in a row
  line(id, kind, level = 0) { const from = kind === 'say' ? LINES[id].say[level] : LINES[id][kind], key = id + kind + level; let d = this.decks.get(key); if (!d?.length) { d = from.slice(); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } if (d.at(-1) === this.lastOf?.[key] && d.length > 1) d.unshift(d.pop()); this.decks.set(key, d); } const s = d.pop(); (this.lastOf ??= {})[key] = s; return s; }
  // someone speaks; a new event may cut an older bubble short, plain grumbling waits for a free place
  say(p, kind, out, level = this.level(p)) { const old = this.bubbles.find((b) => b.id === p.id); if (old) this.drop(old, out); if (this.bubbles.length >= MOST) { if (kind === 'say') return null; this.drop(this.bubbles[0], out); }
    const text = this.line(p.id, kind, level), b = { id: p.id, name: p.name, text, kind, level: kind === 'say' ? level : kind === 'go' ? 2 : kind === 'nick' ? 1 : 0, t: 0, secs: Math.min(4, 2.9 + text.length * 0.022) }; this.bubbles.push(b); p.quiet = 0; out.push({ type: 'say', bubble: b }); return b; }
  drop(b, out) { this.bubbles.splice(this.bubbles.indexOf(b), 1); out.push({ type: 'hush', bubble: b }); }

  step(dt) {
    const out = []; this.t += dt; this.next -= dt; const T = this.tea; T.ready = Math.max(0, T.ready - dt);
    for (const b of [...this.bubbles]) if ((b.t += dt) >= b.secs) this.drop(b, out);
    if (T.coming > 0 && (T.coming -= dt) <= 0) { T.coming = 0; T.cups++; for (const p of this.people) if (p.here) p.patience = Math.min(1, p.patience + TEA); out.push({ type: 'tea' }); const l = this.pickers(); for (const p of l.slice(0, MOST)) this.say(p, 'tea', out); this.next = 5; }
    if (!this.hold) { this.open += dt; const due = this.people.some((p) => !p.here && p.at !== null && this.open >= p.at), thin = this.left < 2; if ((due || thin) && !this.people.some((p) => p.coming)) this.enter(out); } // never fewer than two on the seats while somebody is still to come
    for (const p of this.people) { if (!p.here) continue; p.quiet += dt; p.again = Math.max(0, p.again - dt); if (!this.hold) p.patience -= dt / p.secs; /* hold: nobody has touched the game yet */ if (p.patience <= 0) { p.patience = 0; p.here = false; this.say(p, 'go', out); out.push({ type: 'leave', id: p.id }); if (!this.left) out.push({ type: 'empty' }); } }
    if (this.next <= 0 && this.left) { const p = this.pickers()[0], said = p && this.bubbles.length < MOST ? this.say(p, 'say', out) : null, mean = this.people.reduce((s, q) => s + (q.here ? q.patience : 0), 0) / this.left; this.next = said ? 2.2 + 4.8 * mean + this.rnd() * 1.6 : 0.5; }
    return out;
  }
  // those who are here and not speaking, the most impatient and longest silent first
  pickers() { return this.people.filter((p) => p.here && !this.bubbles.some((b) => b.id === p.id)).map((p) => [p, p.quiet * (0.6 + 0.8 * (1 - p.patience)) + this.rnd() * 5]).sort((a, b) => b[1] - a[1]).map((x) => x[0]); }
  // whose turn it is: the one with the least patience left, and he stops waiting
  get turn() { return this.people.filter((p) => p.here).sort((a, b) => a.patience - b.patience || (a.id === SLEEPER) - (b.id === SLEEPER))[0] || null; }
  take(id) { const p = this.who(id), out = []; p.here = false; p.taken = true; const b = this.bubbles.find((x) => x.id === id); if (b) this.drop(b, out); return out; }
  // the barber's answers
  calm(id) { const p = this.who(id), out = []; if (!p?.here || p.again > 0) return { ok: false, out }; p.patience = Math.min(1, p.patience + CALM * FADE ** p.calmed++); p.again = AGAIN; this.say(p, 'calm', out); return { ok: true, out, text: COMING[this.mine++ % COMING.length] }; }
  orderTea() { if (this.tea.ready > 0 || !this.left) return false; this.tea.ready = TEA_WAIT; this.tea.coming = TEA_WALK; return true; }
  nick() { const out = []; for (const p of this.people) if (p.here && p.id !== SLEEPER) p.patience = Math.max(0.02, p.patience - NICK); /* a sleeping man sees nothing */ const p = this.pickers()[0] || this.people.find((q) => q.here); if (p) this.say(p, 'nick', out); this.next = Math.max(this.next, 3); return out; }
}
