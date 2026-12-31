// Two pictures on top of each other: the shop, a little out of focus while you work, and the customer, always sharp.
import * as THREE from 'three';
export class Layers {
  constructor(renderer, { scale = 0.6, samples = 4 } = {}) {
    this.r = renderer; this.scale = scale; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }); this.soft = 1; const cam = this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), s = this.quad = new THREE.Scene();
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: this.rt.texture }, px: { value: new THREE.Vector2() }, r: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D t; uniform vec2 px; uniform float r; varying vec2 u;
        float dim(vec3 c){ return 1.0 / (1.0 + dot(c, vec3(0.33)) * 1.6); } // one glaring pixel on a picture frame must not grow into a white dot
        void main(){ vec3 a = min(texture2D(t, u).rgb, vec3(6.0)); float w = dim(a); a *= w; if (r > 0.05) for (int i = 0; i < 18; i++) { float k = float(i) + 0.5, l = sqrt(k / 18.0) * r, g = k * 2.39996; vec3 c = min(texture2D(t, u + vec2(cos(g), sin(g)) * l * px).rgb, vec3(6.0)); float b = dim(c); a += c * b; w += b; }
          gl_FragColor = vec4(a / w, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }); s.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m), { frustumCulled: false })); void cam;
  }
  size(w, h) { this.w = w; this.h = h; this.fit(); }
  fit() { const s = this.scale * this.r.getPixelRatio(), w = Math.max(2, Math.round(this.w * s)), h = Math.max(2, Math.round(this.h * s)); if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h); this.m.uniforms.px.value.set(1 / this.w, 1 / this.h); }
  // soft: 0 sharp and drawn straight to the screen, 1 as out of focus as it gets
  draw(shop, shopCam, front, frontCam) {
    const r = this.r; r.autoClear = false; if (this.soft > 0.02) { r.setRenderTarget(this.rt); r.clear(); r.render(shop, shopCam); r.setRenderTarget(null); this.m.uniforms.r.value = this.soft * this.h * 0.0042; r.clear(); r.render(this.quad, this.cam); r.clearDepth(); } else { r.setRenderTarget(null); r.clear(); r.render(shop, shopCam); } r.render(front, frontCam);
  }
}
