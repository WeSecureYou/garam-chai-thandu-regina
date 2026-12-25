// Winter dressing for car surfaces, as additions to three's own shaders: a street to reflect, salt and slush,
// wiped arcs on the windscreen, tyre relief, snow with a broken edge. No textures, no extra draws.
import * as THREE from 'three';
import { SZ } from './season.js';
import { LEAN } from './lean.js';

const NOISE = `
float vh(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(vh(i), vh(i + vec3(1,0,0)), f.x), mix(vh(i + vec3(0,1,0)), vh(i + vec3(1,1,0)), f.x), f.y), mix(mix(vh(i + vec3(0,0,1)), vh(i + vec3(1,0,1)), f.x), mix(vh(i + vec3(0,1,1)), vh(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
// The sky's own light map has no street in it. Bend what it returns: a roofline with windows round the horizon,
// bright snow under it, so paint and glass mirror a town. It follows the time of day because it starts from the sky.
const MIRROR = `
vec3 cityMirror(vec3 sky, vec3 r){
  float a = atan(r.z, r.x) * 4.5, i = floor(a), k = fract(sin(i * 91.7) * 437.5), h = .06 + .26 * k;
  float wall = smoothstep(h + .012, h - .012, r.y) * smoothstep(-.06, -.02, r.y);
  float win = step(.3, fract(a * 4.)) * step(.45, fract(r.y * 24.));
  vec3 brick = mix(vec3(.3, .17, .12), vec3(.42, .4, .36), fract(k * 7.3)) * (1. - .65 * win);
  float lum = dot(sky, vec3(.3, .6, .1));
  vec3 c = sky * (1. + .35 * smoothstep(h, h + .3, r.y));
  c = mix(c, vec3(lum) * vec3(1.25, 1.3, 1.4), smoothstep(-.04, -.14, r.y) * (1. - .55 * smoothstep(-.3, -.8, r.y)));
  return mix(c, lum * brick * 1.3, wall);
}
`;
const REFLECT = `#include <lights_fragment_maps>
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance = cityMirror(radiance, inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix));
  #ifdef USE_CLEARCOAT
    clearcoatRadiance = cityMirror(clearcoatRadiance, inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix));
  #endif
#endif`;
const hook = (m, key, fn) => { if (LEAN) return m; // phones keep the plain materials
  const was = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uSalt = SZ.sno; fn(s); }; m.customProgramCacheKey = () => k + key; return m; };
const local = (s, decl, set) => { s.vertexShader = 'varying vec3 vCar;\n' + decl + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = position;' + set); };

// paint: salt and slush thick on the sills, arches, tail and lower doors, thinning upwards
export function paintLook(m) {
  return hook(m, 'salt', s => {
    local(s, '', '');
    s.fragmentShader = 'uniform float uSalt;\nvarying vec3 vCar;\n' + NOISE + MIRROR + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
float grain = vn(vCar * 38.), patchy = vn(vCar * 7.), run = vn(vCar * vec3(14., 2.5, 14.));
float arch = smoothstep(.8, .38, abs(abs(vCar.z) - 1.36)) * smoothstep(1.05, .6, vCar.y);
float film = max(max(smoothstep(.8, .3, vCar.y), arch * .85), smoothstep(-1.5, -2.15, vCar.z) * smoothstep(1.35, .5, vCar.y));
film = max(film, .42 * smoothstep(1.15, .45, vCar.y));
float salt = gl_FrontFacing ? uSalt * clamp(film * (.45 + .7 * patchy + .45 * run) + (grain - .62) * .9 * film, 0., 1.) : 0.;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25, .235, .21) * (.75 + .5 * grain), salt * .9);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .9, salt);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - salt;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1. - salt;\n#endif')
      .replace('#include <lights_fragment_maps>', REFLECT);
  });
}
// wheels, bumpers and bright work: a patchy salt film, and on wheel parts a sidewall and tread cut by the distance from the hub
export function grimeLook(m) {
  return hook(m, 'grime', s => {
    local(s, 'attribute vec3 aHub;\nvarying vec3 vHub;\nvarying float vSide;\n', 'vHub = aHub; vSide = abs(normal.x);');
    s.fragmentShader = 'uniform float uSalt;\nvarying vec3 vCar;\nvarying vec3 vHub;\nvarying float vSide;\n' + NOISE + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
float grime = uSalt * smoothstep(.42, .8, vn(vCar * 9.) * .65 + vn(vCar * 33.) * .35) * .55;
if (vHub.z > 0.) {
  float q = length(vHub.xy) / vHub.z, turn = atan(vHub.x, vHub.y);
  float tyre = smoothstep(.69, .72, q), tread = smoothstep(.9, .93, q) * step(vSide, .75);
  float ring = smoothstep(.015, 0., abs(q - .76)) + smoothstep(.02, 0., abs(q - .87)) + .5 * step(.55, fract(turn * 9.)) * smoothstep(.015, 0., abs(q - .815) - .02);
  diffuseColor.rgb *= 1. + .9 * ring * tyre * (1. - tread);
  float groove = tread * step(fract(turn * 5.4 + abs(vCar.x) * 1.5), .3);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .35, .37), groove * uSalt * .75);
}
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.22, .21, .19), grime);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .85, clamp(grime * 1.5, 0., 1.));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - grime;');
  });
}
// glass: see-through seen square on, mirror-like at a slant; the windscreen is salted except where the wipers pass
export function glassLook(m) {
  return hook(m, 'wipe', s => {
    local(s, 'attribute vec4 aCowl;\nvarying vec4 vCowl;\nvarying float vAhead;\n', 'vCowl = aCowl; vAhead = normal.z;');
    s.fragmentShader = 'uniform float uSalt;\nvarying vec3 vCar;\nvarying vec4 vCowl;\nvarying float vAhead;\n' + NOISE + MIRROR + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
float film = 0.;
if (vCowl.x > 0.) {
  float grain = vn(vCar * 45.), patchy = vn(vCar * 6.);
  if (vAhead > .2 && vCar.z > vCowl.y - 1.1) {
    float up = length(vec2(max(vCar.y - vCowl.x, 0.), vCar.z - vCowl.y)), wiped = 0., rim = 0.;
    for (int i = 0; i < 2; i++) { float d = length(vec2(vCar.x - (i == 0 ? .42 : -.22) * vCowl.z, up + .06)), R = .72 * vCowl.z;
      float inside = smoothstep(R + .015, R - .015, d) * smoothstep(.1, .14, d) * smoothstep(-.01, .03, up);
      wiped = max(wiped, inside); rim = max(rim, smoothstep(.045, .0, abs(d - R))); }
    film = uSalt * clamp((1. - wiped) * (.35 + .45 * patchy + .3 * (grain - .5)) + rim * .3 * (1. - wiped * .7), 0., .8);
  } else film = uSalt * smoothstep(vCowl.x + .2, vCowl.x - .08, vCar.y) * (.2 + .5 * patchy + .3 * (grain - .5));
}
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .37, .39), film);
diffuseColor.a = mix(diffuseColor.a, .93, film);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .75, film);')
      .replace('#include <lights_fragment_maps>', REFLECT)
      .replace('#include <opaque_fragment>', 'diffuseColor.a = mix(diffuseColor.a, .97, pow(1. - abs(dot(geometryNormal, geometryViewDir)), 3.));\n#include <opaque_fragment>');
  });
}
// the far-away skins have paint and glass in one picture, so they get the lower film and the mirrored street
export function skinSalt(f) {
  if (LEAN) return 'varying vec3 vCar;\n' + f;
  return NOISE + MIRROR + 'uniform float uSalt;\nvarying vec3 vCar;\n' + f
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float patchy = vn(vCar * 7.);
float salt = uSalt * clamp(max(smoothstep(.85, .3, vCar.y), smoothstep(-1.5, -2.15, vCar.z) * smoothstep(1.3, .5, vCar.y)) * (.45 + .9 * patchy), 0., 1.) * step(.16, vCar.y);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25, .235, .21), salt * .85); roughnessFactor = mix(roughnessFactor, .9, salt); metalnessFactor *= 1. - salt;`)
    .replace('#include <lights_fragment_maps>', REFLECT);
}
// snow lying on a car (geometry from snowFrom, which writes aLie = 1 + how deep): crumbled edge, lumps, blue hollows
export function snowLook(m) {
  return hook(m, 'lie', s => {
    local(s, 'attribute float aLie;\nvarying float vLie;\nvarying vec3 vAt;\n', 'vLie = aLie; vAt = position;');
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvAt += instanceMatrix[3].xyz;\n#endif');
    s.fragmentShader = 'varying float vLie;\nvarying vec3 vAt;\nvarying vec3 vCar;\n' + NOISE + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
float big = vn(vAt * 5.), fine = vn(vAt * 23.);
if (vLie > 0. && vLie - 1. < .08 + .55 * big * big + .25 * (fine - .5)) discard;
diffuseColor.rgb *= .8 + .16 * big + .12 * fine;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 p = vAt * 11.; float e = .35, c = vn(p);
  vec3 g = vec3(vn(p + vec3(e,0,0)) - c, vn(p + vec3(0,e,0)) - c, vn(p + vec3(0,0,e)) - c);
  normal = normalize(normal - mat3(viewMatrix) * g * .75); }`);
  });
}
// soft contact under a parked car: one instanced quad for all of them
export function contactShadow(max) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  g.filter = 'blur(7px)'; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(11, 12, 42, 104, 14); g.fill();
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 5.4).rotateX(-Math.PI / 2).translate(0, .03, 0),
    new THREE.MeshBasicMaterial({ color: 0x05070a, alphaMap: new THREE.CanvasTexture(c), transparent: true, opacity: .68, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), max);
  m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = !LEAN; return m;
}
