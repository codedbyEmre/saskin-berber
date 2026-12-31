// The light worked out by tools/bake-light.mjs, put on materials: a picture for walls and floor, a colour per corner for furniture,
// a grid for people. Shiny surfaces mirror the room itself, corrected for where they stand in it.
import * as THREE from 'three';
import { ROOM } from './room.js';
export async function loadLight(url = '/assets/light/') { const [info, bin, map] = await Promise.all([fetch(url + 'room.json').then((r) => r.json()), fetch(url + 'room.bin').then((r) => r.arrayBuffer()), new THREE.TextureLoader().loadAsync(url + 'room.webp')]); map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; map.flipY = false; return new Light(info, bin, map); }
const PARS = `varying vec3 vRoom; uniform vec3 uRoomMin, uRoomMax, uRoomEye;\n#include <envmap_physical_pars_fragment>`, BENT = 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );';
export class Light {
  constructor(info, bin, map) { Object.assign(this, { info, bin, map }); this.top = info.top; this.grid = new Int16Array(bin, info.grid.off); this.u = { uRoomMin: { value: new THREE.Vector3(ROOM.x0, 0, ROOM.z0) }, uRoomMax: { value: new THREE.Vector3(ROOM.x1, ROOM.h, ROOM.z1) }, uRoomEye: { value: new THREE.Vector3(0.2, 1.45, -0.9) } }; this.missing = []; }
  corners(id, g) { const a = this.info.at[id]; if (!a || a[1] !== g.attributes.position.count) { this.missing.push(id); g.setAttribute('aLight', new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count * 3).fill(110), 3, true)); } else g.setAttribute('aLight', new THREE.BufferAttribute(new Uint8Array(this.bin, a[0], a[1] * 3), 3, true)); return g; }
  chart(id) { const [x, y, w, h] = this.info.charts[id], [W, H] = this.info.size; return (s, t) => [(x + 0.5 + s * (w - 1)) / W, (y + 0.5 + t * (h - 1)) / H]; }
  // kind: 'corner' | 'picture' | 'grid'. For 'grid' the caller fills the four colours through at()
  put(m, kind, sh, turn = null) { // turn: from the customer's tilted scene back to the upright shop
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u, { uTop: { value: this.top }, uPic: { value: this.map } }, sh ? { uSH: sh } : {}, turn ? { uTurn: { value: turn } } : {});
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoom; ' + (kind === 'corner' ? 'attribute vec3 aLight; varying vec3 vBaked;' : kind === 'picture' ? 'attribute vec2 aPlace; varying vec2 vPlace;' : '')).replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRoom = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; ' + (kind === 'corner' ? 'vBaked = aLight;' : kind === 'picture' ? 'vPlace = aPlace;' : ''));
      const env = THREE.ShaderChunk.envmap_physical_pars_fragment.split('vec3 getIBLRadiance').map((p, i) => i && !turn ? p.replace(BENT, BENT + '\nvec3 toWall = ( mix( uRoomMin, uRoomMax, step( 0.0, reflectVec ) ) - vRoom ) / reflectVec; if ( vRoom.z > uRoomMin.z - 0.3 ) reflectVec = normalize( vRoom + reflectVec * max( 0.0, min( toWall.x, min( toWall.y, toWall.z ) ) ) - uRoomEye );') : p).join('vec3 getIBLRadiance');
      if (!turn && !env.includes('toWall')) console.warn('reflections: the shader has changed');
      const light = kind === 'corner' ? 'vec3 lit = vBaked * vBaked * vBaked * uTop;' : kind === 'picture' ? 'vec3 lit = texture2D( uPic, vPlace ).rgb; lit = lit * lit * lit * uTop;' : 'vec3 wn = ' + (turn ? 'uTurn * ' : '') + 'transformNormalByInverseViewMatrix( geometryNormal, viewMatrix ); vec3 lit = max( uSH[0] + 2.0 * ( uSH[1] * wn.x + uSH[2] * wn.y + uSH[3] * wn.z ), uSH[0] * 0.15 );';
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTop; uniform sampler2D uPic; ' + (kind === 'corner' ? 'varying vec3 vBaked;' : kind === 'picture' ? 'varying vec2 vPlace;' : 'uniform vec3 uSH[4]; uniform mat3 uTurn;')).replace('#include <envmap_physical_pars_fragment>', PARS.replace('#include <envmap_physical_pars_fragment>', env))
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + (kind === 'picture' ? '\nreflectedLight.directSpecular *= 0.25;' : kind === 'corner' ? '\nreflectedLight.directSpecular *= 0.35;' : ''))
        .replace('#include <lights_fragment_maps>', light + '\n' + THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', 'irradiance += lit * PI;').replace('radiance += iblRadiance;', 'radiance += iblRadiance * clamp( dot( lit, vec3( 0.3, 0.59, 0.11 ) ) * 2.2, 0.06, 1.0 );'));
    }; m.customProgramCacheKey = () => 'lit-' + kind + (turn ? '-away' : ''); return m;
  }
  // light at a place: four colours (from all around, and leaning along x, y, z)
  at(p, out) { const { n, min, step } = this.info.grid, f = [p.x, p.y, p.z].map((v, i) => Math.max(0, Math.min(n[i] - 1.001, (v - min[i]) / step[i]))), b = f.map(Math.floor), a = new Float32Array(12); for (let k = 0; k < 8; k++) { let w = 1, o = 0, s = 1; for (let i = 0; i < 3; i++) { const h = (k >> i) & 1; w *= h ? f[i] - b[i] : 1 - f[i] + b[i]; o += (b[i] + h) * s; s *= n[i]; } if (w > 0) for (let i = 0; i < 12; i++) a[i] += this.grid[o * 12 + i] / 4000 * w; } for (let i = 0; i < 4; i++) out[i].set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]); return out; }
}
export const four = () => ({ value: [0, 1, 2, 3].map(() => new THREE.Vector3()) });
