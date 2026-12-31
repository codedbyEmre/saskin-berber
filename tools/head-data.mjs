// The packed heads, read from disk for tools and tests.
import { readFileSync } from 'fs';
export function headData(D = 'public/assets/head/') {
  const info = JSON.parse(readFileSync(D + 'head.json')), b = readFileSync(D + 'head.bin'), bin = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), get = (T, [o, n]) => new T(bin, o, n);
  const d = { info, uv: get(Uint16Array, info.uv), hair: get(Uint8Array, info.hair), ao: get(Uint8Array, info.ao), region: get(Uint8Array, info.region), grain: get(Int8Array, info.grain), parts: {}, faces: {}, expr: {}, points: { tri: get(Uint16Array, info.points.tri), bary: get(Uint8Array, info.points.bary) } };
  for (const k in info.parts) d.parts[k] = { index: get(Uint16Array, info.parts[k].index), v: info.parts[k].v }; for (const k in info.faces) d.faces[k] = get(Int16Array, info.faces[k].pos); for (const k in info.expressions) d.expr[k] = { at: get(Uint16Array, info.expressions[k].at), move: get(Int16Array, info.expressions[k].move) }; return d;
}
