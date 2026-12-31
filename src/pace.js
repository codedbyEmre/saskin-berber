// Keeps the game fluid on slow devices: when pictures come late for a while, the shop behind gets coarser first, then everything.
export const STEPS = [[1, 1], [0.8, 1], [0.7, 0.85], [0.6, 0.7], [0.5, 0.58]]; // [size of the shop's picture, size of the whole picture]
export function makePace(set, { slow = 1 / 42, secs = 1.5 } = {}) { let i = 0, sum = 0, n = 0, rest = 2, was = 0, off = false; return { get step() { return i; }, frame(real) { if (off || real > 0.4) return; if (rest > 0) { rest -= real; return; } sum += real; n++; if (sum < secs) return; const mean = sum / n; sum = n = 0;
  if (was && mean > was * 0.94) { off = true; if (i > 1) set(...STEPS[i = 1]); return; } // it did not help: the display itself is slow, so keep the picture
  if (mean > slow && i < STEPS.length - 1) { was = mean; set(...STEPS[++i]); rest = 1; } else was = 0; } }; }
