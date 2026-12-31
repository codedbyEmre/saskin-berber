// What has happened to the skin, painted into a picture laid out like the skin's texture: r hair left, g foam, b sore, a wet.
// A tool is described in space, not in texture coordinates, so its path runs across texture seams without a break.
import * as THREE from 'three';

const VS = 'varying vec3 vP; varying float vH; attribute float hair; uniform vec2 off; void main(){ vP = position; vH = hair; gl_Position = vec4(uv * 2.0 - 1.0 + off, 0.0, 1.0); }';
const COMMON = 'precision highp float; varying vec3 vP; varying float vH; uniform vec3 a, b, edge; uniform float r, k, cut;';
const mat = (fs, o) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: COMMON + fs, uniforms: { a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, edge: { value: new THREE.Vector3() }, off: { value: new THREE.Vector2() }, r: { value: 1 }, k: { value: 1 }, cut: { value: 1 } }, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, ...o });
// the same shape as Shave.stroke uses: a flat band as wide as the blade from a to b
const BAND = `float band(){ vec3 d = b - a; float L = max(length(d), 1e-4); d /= L; vec3 q = vP - a; float s = dot(q, d), e = dot(q, edge); vec3 h = q - d * s - edge * e;
  return smoothstep(-0.16, -0.04, s) * smoothstep(L + 0.10, L - 0.02, s) * smoothstep(r + 0.09, r - 0.07, abs(e)) * smoothstep(1.0, 0.8, length(h)); }`;

export class Mask {
  constructor(renderer, head, width = 1536) {
    this.r = renderer; this.rt = new THREE.WebGLRenderTarget(width, width * 2 / 3, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.cam = new THREE.Camera(); this.scene = new THREE.Scene(); this.mesh = new THREE.Mesh(head.geo('skin')); this.mesh.frustumCulled = false; this.scene.add(this.mesh); this.px = 2 / width;
    const add = { blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneMinusDstAlphaFactor, blendDstAlpha: THREE.OneFactor }, mul = { blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor };
    this.start = mat('void main(){ gl_FragColor = vec4(smoothstep(0.02, 0.55, vH), 0.0, 0.0, 0.0); }', { blending: THREE.NoBlending });
    this.lather = mat('void main(){ float f = 1.0 - smoothstep(0.0, r, distance(vP, b)); f *= smoothstep(0.0, 0.25, vH); gl_FragColor = vec4(0.0, f * k, 0.0, f * k); }', add);
    this.shave = mat(BAND + 'void main(){ float f = band(); gl_FragColor = vec4(1.0 - f * cut, 1.0 - f, 1.0, 1.0); }', mul);
    this.hurt = mat(BAND + 'void main(){ gl_FragColor = vec4(0.0, 0.0, band() * k, 0.0); }', add);
    this.reset();
  }
  draw(m, pads) { const old = this.r.getRenderTarget(), ac = this.r.autoClear; this.r.autoClear = false; this.r.setRenderTarget(this.rt); this.mesh.material = m; for (const [x, y] of pads || [[0, 0]]) { m.uniforms.off.value.set(x * this.px, y * this.px * 1.5); this.r.render(this.scene, this.cam); } this.r.setRenderTarget(old); this.r.autoClear = ac; }
  reset() { const old = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); this.r.setClearColor(0, 0); this.r.clear(true, false, false); this.r.setRenderTarget(old); this.draw(this.start); }
  dispose() { this.rt.dispose(); for (const m of [this.start, this.lather, this.shave, this.hurt, this.last, this.spot]) m?.dispose(); }
  // the last stray hairs and spots of foam fade away
  wipe(k) { this.last ??= mat('void main(){ gl_FragColor = vec4(k, k, 1.0, 1.0); }', { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor }); this.last.uniforms.k.value = k; this.draw(this.last); }
  // redness in one spot: a burnt ear
  dab(c, radius, k) { this.spot ??= mat('void main(){ gl_FragColor = vec4(0.0, 0.0, k * smoothstep(r, r * 0.3, distance(vP, b)), 0.0); }', { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor }); const u = this.spot.uniforms; u.b.value.copy(c); u.r.value = radius; u.k.value = k; this.draw(this.spot); }
  brush(c, radius, amount) { const u = this.lather.uniforms; u.b.value.copy(c); u.r.value = radius; u.k.value = amount; this.draw(this.lather); }
  stroke(a, b, edge, half, cut, sore) { for (const m of [this.shave, this.hurt]) { const u = m.uniforms; u.a.value.copy(a); u.b.value.copy(b); u.edge.value.copy(edge); u.r.value = half; u.cut.value = cut; u.k.value = sore; } this.draw(this.shave); if (sore > 0.004) this.draw(this.hurt); }
}
