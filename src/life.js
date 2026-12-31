// What makes the customer look alive: breathing, blinking, glances, talking and laughing. Every big movement announces itself
// WARN seconds ahead with raised eyebrows, so a careful barber can lift the blade in time.
export const WARN = 0.95;
const VIS = [{ open: 0.35 }, { open: 0.2, funnel: 0.6 }, { open: 0.12, stretch: 0.5 }, { open: 0.02, pucker: 0.4 }, { open: 0.5, upper: 0.2 }, { open: 0.05 }, { open: 0.25, smile: 0.3 }, { open: 0.1, upper: 0.35 }];

export class Life {
  constructor(head, rnd = Math.random) { this.h = head; this.rnd = rnd; this.t = 0; this.state = 'calm'; this.until = 3; this.blink = 2; this.blinkT = -1; this.syl = 0; this.vis = VIS[5]; this.w = {}; this.glance = { x: 0, y: 0, next: 1 }; this.frozen = 0; this.queue = null; this.jolt = 0; this.auto = true; this.stern = 0; this.push = { x: 0, y: 0 }; this.side = 0; this.drop = 0; this.slump = 0; /* dozing: where his head is going, and where it is */ this.base = { x: -0.12, y: 0, z: 0 }; head.turn.x = this.base.x; }
  // announce a state: 'talk' | 'laugh' | 'calm'
  go(state, secs) { if (state === 'laugh') { this.queue = [state, secs]; this.state = 'warn'; this.until = WARN; } else { this.state = state; this.until = secs; } }
  // the shave is over: a smile or a sour face, and no more fidgeting
  settle(mood) { this.auto = false; this.mood = mood; this.queue = null; this.state = 'calm'; this.until = 1e9; }
  // a mood for as long as it lasts (towel, flame, cologne); null: he is himself again
  feel(mood) { this.mood = mood; this.auto = !mood; this.queue = null; this.state = 'calm'; this.until = mood ? 1e9 : 1.5; }
  // told to hold still: he does, with a sour mouth
  still(secs) { this.queue = null; this.state = 'calm'; this.until = this.stern = secs; }
  // a clap on the cheek pushes the head, and it swings back
  shove(x, y = 0) { this.push.x += x; this.push.y += y; }
  freeze(secs) { this.frozen = secs; this.state = 'calm'; this.until = secs; this.queue = null; }

  step(dt) {
    this.t += dt; const { t, rnd, h } = this, goal = {}; this.until -= dt; this.frozen = Math.max(0, this.frozen - dt);
    if (this.until <= 0) {
      if (this.state === 'warn') { this.state = this.queue[0]; this.until = this.queue[1]; this.start = t; }
      else if (this.auto) { const calm = this.state === 'calm'; if (!calm) this.go('calm', 2.2 + rnd() * 2.5); else if (rnd() < 0.86) this.go('talk', 1.6 + rnd() * 2.2); else this.go('laugh', 1.3 + rnd() * 0.7); } else this.go('calm', 9);
    }
    let rx = this.base.x, ry = this.base.y, rz = this.base.z, sy = 0; const live = this.frozen ? 0 : 1;
    rx += Math.sin(t * 1.5) * 0.004 * (live + 0.3); sy += Math.sin(t * 1.5) * 0.05;
    if (this.state === 'warn') { goal.brows = 0.95; goal.wide = 0.5; goal.open = 0.16; goal.smile = 0.25; }
    if (this.state === 'talk') { this.syl -= dt; if (this.syl <= 0) { this.syl = 0.09 + rnd() * 0.11; this.vis = VIS[(rnd() * VIS.length) | 0]; } Object.assign(goal, this.vis); goal.brows = 0.25 + 0.25 * Math.sin(t * 1.3); rx += Math.sin(t * 2.3) * 0.022; ry += Math.sin(t * 1.1) * 0.035; rz += Math.sin(t * 1.7) * 0.014; }
    if (this.state === 'laugh') { const k = Math.min(1, (t - this.start) * 5), s = Math.sin(t * 24); goal.smile = 0.95; goal.squint = 0.8; goal.open = 0.4 + 0.18 * s; goal.upper = 0.35; goal.blinkL = goal.blinkR = 0.45; rx += -0.09 * k + 0.030 * s; ry += Math.sin(t * 7) * 0.03; sy += 0.16 * s; }
    this.slump += (this.drop - this.slump) * (1 - Math.exp(-dt * (this.drop ? 0.9 : 7))); rx += this.slump * 0.1; ry += this.slump * 0.05; rz += this.slump * 0.13;
    if (this.stern > 0) { this.stern -= dt; goal.frown = 0.35; goal.pucker = 0.15; } const P = this.push; rx += P.x; ry += P.y; P.x *= Math.exp(-dt * 9); P.y *= Math.exp(-dt * 9);
    if (this.mood) Object.assign(goal, this.mood); if (this.frozen) { goal.wide = 0.6; goal.pucker = 0.12; }
    this.blink -= dt; if (this.blink < 0) { this.blink = 2 + rnd() * 3.5; this.blinkT = 0; } if (this.blinkT >= 0) { this.blinkT += dt; const b = Math.max(0, 1 - Math.abs(this.blinkT / 0.075 - 1)); goal.blinkL = Math.max(goal.blinkL || 0, b); goal.blinkR = Math.max(goal.blinkR || 0, b); if (this.blinkT > 0.16) this.blinkT = -1; }
    const G = this.glance; G.next -= dt; if (G.next < 0) { G.next = 0.8 + rnd() * 2.4; G.x = (rnd() - 0.5) * 0.35; G.y = (rnd() - 0.5) * 0.16; }
    const ease = (k) => 1 - Math.exp(-dt * k); for (const k in h.weight) h.weight[k] += ((goal[k] || 0) - h.weight[k]) * ease(/blink/.test(k) ? 45 : this.state === 'warn' ? 16 : 20);
    h.look.x += ((this.side || G.x) - h.look.x) * ease(22); h.look.y += (G.y - rx * 0.6 - h.look.y) * ease(22);
    const o = h.turn, was = [o.x, o.y, o.z, h.shift.y]; o.x += (rx - o.x) * ease(14); o.y += (ry - o.y) * ease(9); o.z += (rz - o.z) * ease(9); h.shift.y += (sy - h.shift.y) * ease(30);
    const v = (Math.abs(o.x - was[0]) + Math.abs(o.y - was[1])) * 13 + Math.abs(h.shift.y - was[3]); this.jolt += (v / Math.max(dt, 1e-3) - this.jolt) * ease(18); // cm/s of the chin
  }
}
