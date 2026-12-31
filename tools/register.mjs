// Laying one head over another: known places on the avatars' shared texture (px of 2048, Multi-PIE numbers), places that follow from the shape, and a smooth warp through all pairs.
export const ON_TEX = { 17: [788, 538], 19: [880, 494], 21: [978, 520], 22: [1070, 520], 24: [1167, 494], 26: [1260, 538], 27: [1024, 575], 28: [1024, 615], 30: [1024, 690], 31: [958, 722], 33: [1024, 732], 35: [1090, 722], 36: [832, 583], 37: [866, 562], 38: [908, 562], 39: [948, 583], 40: [908, 600], 41: [866, 602], 42: [1100, 583], 43: [1140, 562], 44: [1182, 562], 45: [1216, 583], 46: [1182, 602], 47: [1140, 600], 48: [922, 831], 50: [990, 806], 51: [1024, 810], 52: [1058, 806], 54: [1124, 831], 57: [1024, 862], 62: [1024, 829] };

// points that follow from the shape itself: chin, throat, ears, crown, back of the head
export function shapeMarks(list, eyeY, lipY) {
  const best = (ok, score) => { let b = null, s = -1e9; for (const p of list) if (ok(p)) { const v = score(p); if (v > s) { s = v; b = p; } } return b; };
  return [
    best((p) => Math.abs(p[0]) < 0.8 && p[1] < lipY - 1.6 && p[1] > lipY - 6, (p) => p[2]),
    best((p) => p[0] < 0 && p[1] > lipY - 1 && p[1] < eyeY + 3, (p) => -p[0]), best((p) => p[0] > 0 && p[1] > lipY - 1 && p[1] < eyeY + 3, (p) => p[0]),
    best((p) => Math.abs(p[0]) < 1.5, (p) => p[1]), best((p) => Math.abs(p[0]) < 1.5 && p[1] > eyeY - 2, (p) => -p[2]),
    best((p) => p[1] < eyeY + 4 && p[1] > eyeY + 2.5 && p[0] < 0 && p[2] < 4, (p) => -p[0]), best((p) => p[1] < eyeY + 4 && p[1] > eyeY + 2.5 && p[0] > 0 && p[2] < 4, (p) => p[0]),
  ];
}
// smooth warp through all landmark pairs (kernel r, plus an affine part)
export function warp(from, to) {
  const n = from.length, M = n + 4, A = Array.from({ length: M }, () => new Float64Array(M + 3));
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] = Math.hypot(from[i][0] - from[j][0], from[i][1] - from[j][1], from[i][2] - from[j][2]) + (i === j ? 0.05 : 0); A[i][n] = A[n][i] = 1; for (let k = 0; k < 3; k++) { A[i][n + 1 + k] = A[n + 1 + k][i] = from[i][k]; A[i][M + k] = to[i][k]; } }
  for (let c = 0; c < M; c++) { let p = c; for (let r = c; r < M; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < M; r++) if (r !== c) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k < M + 3; k++) A[r][k] -= f * A[c][k]; } }
  const w = A.map((r, i) => [r[M] / r[i], r[M + 1] / r[i], r[M + 2] / r[i]]);
  return (p) => { const o = [0, 0, 0]; for (let k = 0; k < 3; k++) { let s = w[n][k]; for (let a = 0; a < 3; a++) s += w[n + 1 + a][k] * p[a]; o[k] = s; } for (let i = 0; i < n; i++) { const r = Math.hypot(p[0] - from[i][0], p[1] - from[i][1], p[2] - from[i][2]); o[0] += w[i][0] * r; o[1] += w[i][1] * r; o[2] += w[i][2] * r; } return o; };
}
