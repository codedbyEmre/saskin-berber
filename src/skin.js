// Materials of the customer: skin with light that soaks in a little, the layers of the beard, foam, eyes, teeth, lashes.
import * as THREE from 'three';

// tileable noise in four channels: r one value per cell (hair length), gb where in its cell a hair stands, a soft lumps
export function noiseTexture(n = 256) {
  const d = new Uint16Array(n * n * 4), half = THREE.DataUtils.toHalfFloat; let s = 11; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; const lump = new Float32Array(n * n);
  for (const [f, w] of [[8, 0.5], [16, 0.3], [32, 0.2]]) { const g = Array.from({ length: f * f }, rnd); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * f, Y = y / n * f, i = X | 0, j = Y | 0, u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => g[(r % f) * f + p % f]; lump[y * n + x] += w * ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b); } }
  for (let i = 0; i < n * n; i++) { for (let k = 0; k < 3; k++) d[i * 4 + k] = half(rnd()); d[i * 4 + 3] = half(lump[i]); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); // half floats: 8-bit steps would show as facets wherever a shader takes slopes
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; return t;
}
const CELLS = 'const vec2 CELLS = vec2(560.0, 400.0), HAIRS = vec2(640.0, 210.0);\n'; // roots across the texture; hairs lie along the face, so their cells are long

// skin lets red light through: the edge of a shadow is warm, not grey
const SOFT = (s) => s.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'float ndl = dot( geometryNormal, directLight.direction ); vec3 wrapN = vec3( 0.34, 0.13, 0.07 ); vec3 irradiance = directLight.color * mix( vec3( dotNL ), pow( saturate( ( ndl + wrapN ) / ( 1.0 + wrapN ) ), vec3( 1.35 ) ), softSkin );').replace('void RE_Direct_Physical', 'uniform float softSkin;\nvoid RE_Direct_Physical'));

export function skinMaterial({ map, mask, noise, beard, blink, scalp = '#000000', tone = '#c08463', heat = { value: 0 }, heatAt = { value: new THREE.Vector3() } }) {
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.52, specularIntensity: 0.75, envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { mask: { value: mask }, noiseT: { value: noise }, beardC: { value: new THREE.Color(beard) }, softSkin: { value: 1 }, blink: { value: blink }, scalpC: { value: new THREE.Color(scalp) }, toneC: { value: new THREE.Color(tone) }, heat, heatAt });
    s.vertexShader = 'attribute float hair, ao, lid, scalp, notch; varying vec3 vAt; varying float vScalp, vNotch; uniform vec2 blink; varying float vHair, vAo, vLid; varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float k = smoothstep(-11.6, -13.0, transformed.y); transformed.xz = mix(transformed.xz, vec2(0.0, -1.6), k * 0.45); }\nvLid = clamp(max(lid, 0.0) * blink.x + max(-lid, 0.0) * blink.y, 0.0, 1.0); vAo = mix(ao, 1.0, vLid); vHair = hair; vU = uv; vScalp = scalp; vNotch = notch; vAt = position;');
    s.fragmentShader = SOFT('uniform sampler2D mask, noiseT; varying vec3 vAt; uniform float heat; uniform vec3 heatAt; varying float vScalp, vNotch; uniform vec3 scalpC, toneC; uniform vec3 beardC; varying float vHair, vAo, vLid; varying vec2 vU; vec4 mk; float pore;\n' + CELLS + s.fragmentShader)
      .replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, max(diffuseColor.rgb * vec3(1.35, 1.3, 1.28), vec3(0.47, 0.215, 0.13)), vLid * 0.85); // a closed lid shows skin the photo only knows as a dark fold
        diffuseColor.rgb = mix(diffuseColor.rgb, scalpC, smoothstep(0.15, 0.85, vScalp) * 0.92); // under the hair the photo shows whatever the avatar wore
        diffuseColor.rgb = mix(diffuseColor.rgb, toneC, vNotch);
        mk = texture2D(mask, vU); float area = smoothstep(0.05, 0.6, vHair);
        vec4 nz = texture2D(noiseT, vU * CELLS / 256.0); pore = texture2D(noiseT, vU * 9.0).r * 0.5 + texture2D(noiseT, vU * vec2(5.1, 4.3)).g * 0.5;
        vec2 cell = fract(vU * CELLS) - 0.5; float root = smoothstep(0.42, 0.12, length(cell)) * area;
        diffuseColor.rgb = mix(diffuseColor.rgb, beardC, clamp(root * mix(0.10, 0.75, smoothstep(0.1, 0.5, mk.r)) + area * smoothstep(0.1, 0.9, mk.r) * 0.55, 0.0, 0.9)); // roots, and the shade between them
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.16, 0.62, 0.55), smoothstep(0.02, 0.9, mk.b) * 0.8);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.5, 0.46, 0.36), heat * smoothstep(5.0, 1.5, distance(vAt, heatAt))); // an ear beside a flame
        diffuseColor.rgb *= 0.94 + 0.12 * pore; float shut = smoothstep(0.75, 0.15, vAo); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.035, 0.02), shut) * (1.0 - 0.75 * shut);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor + (pore - 0.5) * 0.22, 0.30, clamp(mk.a, 0.0, 1.0) * 0.45); roughnessFactor = mix(roughnessFactor, 1.0, smoothstep(0.75, 0.15, vAo));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float h = dot(texture2D(map, vU).rgb, vec3(0.3, 0.5, 0.2)); vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); float hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); // the photo's own light and dark as fine relief
          normal = normalize(abs(det) * normal + sign(det) * clamp(1.0 - abs(hx) * 6.0, 0.0, 1.0) * 0.16 * (hx * r1 + hy * r2)); }`);
  };
  return m;
}

// The beard: the skin drawn again and again a little further out, each layer keeping only the hairs that reach it
export function beardMesh(head, { mask, noise, color, grey = 0, layers = 14, length = 0.62, hint }) {
  const src = head.geo('skin', head.beardIndex), g = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); g.instanceCount = layers; g.boundingSphere = src.boundingSphere;
  const L = new Float32Array(layers); for (let i = 0; i < layers; i++) L[i] = (i + 1) / layers; g.setAttribute('layer', new THREE.InstancedBufferAttribute(L, 1));
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.62, envMapIntensity: 0.6, alphaToCoverage: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { mask: { value: mask }, noiseT: { value: noise }, len: { value: length }, grey: { value: grey }, hint: hint || { value: 0 } });
    s.vertexShader = 'attribute float hair, layer; attribute vec3 grain; uniform float len; varying float vL, vHair; varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vL = layer; vHair = hair; vU = uv; vec3 transformed = position + (normal * layer * 0.5 + grain * (layer * 0.35 + layer * layer * 0.75)) * len;');
    s.fragmentShader = 'uniform sampler2D mask, noiseT; uniform float grey, hint; varying float vL, vHair; varying vec2 vU;\n' + CELLS + s.fragmentShader.replace('#include <map_fragment>', `
        vec4 mk = texture2D(mask, vU); vec4 wn = texture2D(noiseT, vU * 23.0); vec2 q = vU * HAIRS + (wn.ga - 0.5) * vec2(2.6, 1.6) + vec2(0.0, 0.37 * mod(floor(vU.x * HAIRS.x), 3.0)), id = floor(q); vec4 nz = texture2D(noiseT, (id + 0.5) / 256.0); float lump = texture2D(noiseT, vU * 6.0).a;
        float grow = smoothstep(0.12, 0.6, mk.r) * step(0.10 + nz.g * 0.8, vHair) * step(0.16, nz.b) * (0.35 + 0.65 * nz.r) * (0.72 + 0.5 * lump) * (1.0 - 0.75 * smoothstep(0.2, 0.9, mk.g));
        vec2 c = fract(q) - 0.5 - (nz.gb - 0.5) * vec2(0.6, 0.3); c.y *= 0.62; float d = length(c), thick = mix(0.46, 0.13, vL / max(grow, 0.02));
        float a = (vL < grow) ? 1.0 - smoothstep(thick - fwidth(d), thick + fwidth(d) * 0.5, d) : 0.0; if (a < 0.03) discard; diffuseColor.a = a;
        diffuseColor.rgb *= (0.30 + 0.85 * vL) * (0.75 + 0.5 * nz.b) * mix(1.0, step(0.38, nz.g) * 0.9 + 0.22, grey);`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(0.85, 0.55, 0.26) * hint * (0.35 + 0.65 * vL) * (hint > 0.0 ? 1.0 - smoothstep(0.25, 0.7, mk.g) : 0.0);'); // a greying beard keeps some dark hairs
  };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}

// Shaving foam: layers again, but closed; each keeps the places where the foam is higher than the layer, so its rim is soft at any mesh
export function foamMesh(head, { mask, noise, depth = 0.6, layers = 14 }) {
  const src = head.geo('skin', head.beardIndex), g = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); g.instanceCount = layers; g.boundingSphere = src.boundingSphere;
  const L = new Float32Array(layers); for (let i = 0; i < layers; i++) L[i] = Math.pow((i + 0.3) / layers, 1.7); g.setAttribute('layer', new THREE.InstancedBufferAttribute(L, 1));
  const m = new THREE.MeshPhysicalMaterial({ color: '#fdfbf6', roughness: 0.55, specularIntensity: 0.6, envMapIntensity: 1.15, alphaToCoverage: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { mask: { value: mask }, noiseT: { value: noise }, depth: { value: depth }, softSkin: { value: 0.8 } });
    const H = `float foamH(vec2 u){ vec2 e = vec2(1.0 / 1024.0, 1.5 / 1024.0) * 1.6; float f = (texture2D(mask, u).g * 2.0 + texture2D(mask, u + vec2(e.x, 0.0)).g + texture2D(mask, u - vec2(e.x, 0.0)).g + texture2D(mask, u + vec2(0.0, e.y)).g + texture2D(mask, u - vec2(0.0, e.y)).g) / 6.0;
      float l = texture2D(noiseT, u * vec2(2.7, 1.9)).a, s = texture2D(noiseT, u * vec2(9.0, 6.4)).a; float t = smoothstep(0.16, 0.95, f + (l - 0.5) * 0.25); return sqrt(t) * (0.42 + 0.75 * l) + t * (s - 0.5) * 0.30; }\n`;
    s.vertexShader = 'attribute float layer; uniform float depth; varying float vL; varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vU = uv; vL = layer; vec3 transformed = position + normal * layer * depth;');
    s.fragmentShader = SOFT('uniform sampler2D mask, noiseT; uniform float depth; varying float vL; varying vec2 vU;\n' + H + s.fragmentShader)
      .replace('#include <map_fragment>', 'float fh = foamH(vU); float rim = fwidth(fh - vL) + 0.004, cover = smoothstep(-0.5 * rim, 0.9 * rim, fh - vL); if (cover < 0.04) discard; diffuseColor.a = cover; float deep = clamp((fh - vL) * 2.4, 0.0, 1.0); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.80, 0.78, 0.77), deep * 0.7);')
      .replace('#include <normal_fragment_maps>', `{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec2 ux = dFdx(vU), uy = dFdy(vU); float k = 2.0, hx = (foamH(vU + ux * k) - foamH(vU - ux * k)) / (2.0 * k) * depth, hy = (foamH(vU + uy * k) - foamH(vU - uy * k)) / (2.0 * k) * depth; // slope of the foam across the picture
          vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 slope = sign(det) * (hx * r1 + hy * r2) / max(abs(det), 1e-7); float sl = length(slope); slope *= min(1.0, 1.3 / max(sl, 1e-4)); normal = normalize(normal - slope); }`);
  };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}

// eyeballs painted from the direction out of their middle; the kit's texture layout for them has no picture
export function eyeMaterial(iris = '#5b3a1e') {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 });
  m.onBeforeCompile = (s) => {
    s.uniforms.irisC = { value: new THREE.Color(iris) };
    s.vertexShader = 'varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = uv;');
    s.fragmentShader = 'uniform vec3 irisC; varying vec2 vU;\n' + s.fragmentShader.replace('#include <map_fragment>', `
        vec2 q = vU - 0.5; float r = length(q), a = atan(q.y, q.x); float fib = 0.5 + 0.5 * sin(a * 47.0 + sin(a * 13.0) * 2.0);
        vec3 white = mix(vec3(0.80, 0.76, 0.71), vec3(0.62, 0.36, 0.30), smoothstep(0.18, 0.5, r) * 0.55), ir = irisC * (0.55 + 0.7 * fib) * mix(1.5, 0.75, smoothstep(0.045, 0.115, r));
        diffuseColor.rgb = mix(ir, white, smoothstep(0.112, 0.128, r)); diffuseColor.rgb *= mix(1.0, 0.35, smoothstep(0.095, 0.116, r) * (1.0 - smoothstep(0.116, 0.135, r))); diffuseColor.rgb = mix(vec3(0.006), diffuseColor.rgb, smoothstep(0.042, 0.050, r));`);
  };
  return m;
}
export const lashMaterial = () => { const m = new THREE.MeshBasicMaterial({ color: '#120b08', transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.vertexShader = 'varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = uv;'); s.fragmentShader = 'varying vec2 vU;\n' + s.fragmentShader.replace('#include <map_fragment>', 'float root = fract(vU.y * 6.0), st = abs(fract(vU.x * 58.0 + root * 0.6) - 0.5) * 2.0; diffuseColor.a = smoothstep(1.0 - 0.75 * smoothstep(0.35, 0.95, root), 1.05, st) * smoothstep(0.35, 0.6, root) * 0.6;'); }; return m; };
export const shadeMaterial = () => new THREE.MeshBasicMaterial({ color: '#1a0805', transparent: true, opacity: 0.18, depthWrite: false });
