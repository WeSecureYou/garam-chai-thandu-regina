// Four horizontal 90-degree views share one atlas. Above and below the street,
// keep the sky's filtered environment. All samples here are scene-linear.
import * as THREE from 'three';
import { LEAN } from './lean.js';

const size = LEAN ? 112 : 192, street = { value: null }, weight = { value: 0 };
const camera = new THREE.PerspectiveCamera(90, 1, .3, 68);
const axes = [[1, 0], [0, 1], [-1, 0], [0, -1]];
let atlas, frame = 0, faces = 0, lastCar, lastHour;

// A secondary camera must never redraw the shadow maps or disturb the main
// camera's visibility state, even if the device loses its context mid-render.
const viewport = new THREE.Vector4(), scissor = new THREE.Vector4();
export function carView(G, car, cam, target, copy) {
  const r = G.r, scene = G.scene, sm = r.shadowMap, old = r.getRenderTarget();
  const auto = sm.autoUpdate, dirty = sm.needsUpdate, update = scene.matrixWorldAutoUpdate;
  const body = car.v.group, driver = G.me.group, grass = G.meadow?.group || G.meadow?.mesh;
  const bv = body.visible, dv = driver.visible, gv = grass?.visible;
  const clip = r.getScissorTest();
  if (copy) { r.getViewport(viewport); r.getScissor(scissor); }
  try {
    body.visible = driver.visible = false;
    if (grass) grass.visible = false;
    sm.autoUpdate = sm.needsUpdate = scene.matrixWorldAutoUpdate = false;
    cam.updateMatrixWorld();
    r.setRenderTarget(target);
    if (copy) {
      const k = r.getPixelRatio(), w = copy.image.width / k, h = copy.image.height / k;
      r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true);
    }
    r.render(scene, cam);
    if (copy) r.copyFramebufferToTexture(copy);
  } finally {
    if (copy) { r.setViewport(viewport); r.setScissor(scissor); r.setScissorTest(clip); }
    r.setRenderTarget(old);
    sm.autoUpdate = auto; sm.needsUpdate = dirty; scene.matrixWorldAutoUpdate = update;
    body.visible = bv; driver.visible = dv;
    if (grass) grass.visible = gv;
  }
}

export function warmStreet(G) {
  const main = G.occ?.capture;
  if (!main || G.set.q !== 'high') return;
  if (!atlas || atlas.samples !== main.samples) {
    atlas?.dispose();
    atlas = main.clone();
    atlas.setSize(size * 4, size);
    atlas.scissorTest = true;
    G.r.initRenderTarget(atlas);
    lastCar = null;
  }
}

export function carReflections(G) {
  const car = G.player.car, main = G.occ?.capture;
  // A fixed exterior camera can take over before the cockpit flag is cleared.
  if (!main || G.set.q !== 'high' || !car?.v.real || (G.camMode === 2 && G.fp) || G.inside) {
    weight.value = 0; lastCar = null;
    return;
  }
  warmStreet(G);
  if (lastCar !== car || Math.abs(G.sky.time - lastHour) > .5) {
    frame = faces = weight.value = 0;
    lastCar = car; lastHour = G.sky.time;
  }
  // One face per update, infrequent when parked. Never sample a partly
  // populated atlas or bind it as both a texture and the current framebuffer.
  if (frame++ % (faces < 4 ? 3 : Math.abs(car.speed) > 2 ? (LEAN ? 10 : 6) : 26)) return;
  const i = faces % 4, [x, z] = axes[i];
  camera.position.set(car.x, car.y + 1.06, car.z);
  camera.lookAt(car.x + x, camera.position.y, car.z + z);
  atlas.viewport.set(i * size, 0, size, size);
  atlas.scissor.copy(atlas.viewport);
  street.value = null; weight.value = 0;
  carView(G, car, camera, atlas);
  street.value = atlas.texture;
  if (++faces >= 4) weight.value = 1;
}

export function streetLight(s) {
  s.uniforms.uStreet = street;
  s.uniforms.uStreetWeight = weight;
  s.fragmentShader = `uniform sampler2D uStreet;
uniform float uStreetWeight;
` + s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
#if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
  if (uStreetWeight > 0. && length(vViewPosition) < 22.) {
    vec3 nCar = geometryNormal;
    #ifdef USE_CLEARCOAT
      nCar = geometryClearcoatNormal;
    #endif
    vec3 ray = inverseTransformDirection(reflect(-geometryViewDir, nCar), viewMatrix);
    bool alongX = abs(ray.x) > abs(ray.z);
    float face = alongX ? (ray.x > 0. ? 0. : 2.) : (ray.z > 0. ? 1. : 3.);
    float depthCar = max(.001, max(abs(ray.x), abs(ray.z)));
    vec2 uvCar = vec2(alongX ? sign(ray.x)*ray.z : -sign(ray.z)*ray.x, ray.y) / depthCar;
    float fadeCar = (1. - smoothstep(.68, .98, abs(uvCar.y))) * (1. - smoothstep(10.,22.,length(vViewPosition)));
    uvCar = clamp(.5 + .5*uvCar, .003, .997);
    uvCar.x = (uvCar.x + face) * .25;
    vec3 localCar = min(texture2D(uStreet, uvCar).rgb, vec3(8.));
    radiance = mix(radiance, localCar, fadeCar * (1. - smoothstep(.05, .5, material.roughness)));
    #ifdef USE_CLEARCOAT
      clearcoatRadiance = mix(clearcoatRadiance, localCar, fadeCar * (1. - smoothstep(.15, .6, material.clearcoatRoughness)));
    #endif
  }
#endif`);
}
