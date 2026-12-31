// Some browsers answer the shadow map's depth test with "in shadow" everywhere (seen in the Safari of the iPhone simulator): the customer's face goes
// almost black. One tiny picture at the start tells: a white card facing a lamp, with nothing in the way. If it comes out dark, shadows are made the other way.
import * as THREE from 'three';

export function checkShadows(renderer) {
  const scene = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10), lamp = new THREE.DirectionalLight('#ffffff', Math.PI), card = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshLambertMaterial()), rt = new THREE.WebGLRenderTarget(4, 4), px = new Uint8Array(4);
  eye.position.z = 2; lamp.position.z = 3; lamp.castShadow = true; lamp.shadow.mapSize.set(16, 16); card.receiveShadow = true; scene.add(lamp, card);
  renderer.setRenderTarget(rt); renderer.render(scene, eye); renderer.readRenderTargetPixels(rt, 1, 1, 1, 1, px); renderer.setRenderTarget(null);
  lamp.dispose(); rt.dispose(); card.geometry.dispose(); card.material.dispose();
  if (px[0] < 128) renderer.shadowMap.type = THREE.VSMShadowMap;
}
