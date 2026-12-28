// Winter dressing for car surfaces, as additions to three's own shaders: a street to reflect, salt and slush,
// wiped arcs on the windscreen, tyre relief, snow with a broken edge.
import * as THREE from 'three';
import { streetLight } from './carreflection.js';
import { SZ } from './season.js';
import { LEAN } from './lean.js';

const NOISE = `
float vh(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(vh(i), vh(i + vec3(1,0,0)), f.x), mix(vh(i + vec3(0,1,0)), vh(i + vec3(1,1,0)), f.x), f.y), mix(mix(vh(i + vec3(0,0,1)), vh(i + vec3(1,0,1)), f.x), mix(vh(i + vec3(0,1,1)), vh(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
const hook = (m, key, fn) => { if (LEAN && key !== 'salt' && key !== 'wipe') return m;
  const was = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uSalt = SZ.sno; fn(s); if (key !== 'lie') streetLight(s); }; m.customProgramCacheKey = () => k + key; return m; };
const local = (s, decl, set) => { s.vertexShader = 'varying vec3 vCar;\n' + decl + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = position;' + set); };

// paint: a continuous salt film, thinning upwards from the sills
export function paintLook(m) {
  return hook(m, 'salt', s => {
    local(s, 'attribute float aScar;\nvarying float vScar;\n', 'vScar = aScar;'); // aScar: vehicles.js, only on a car that was hit, otherwise 0
    if (LEAN) {
      s.fragmentShader = 'uniform float uSalt; varying vec3 vCar; varying float vScar;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
if (gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24,.225,.2), .55 * uSalt * (1. - smoothstep(.18,.98,vCar.y)));
if (vScar > .02 && gl_FrontFacing) { float w = vScar + .16 * sin(vCar.y * 210. + 2. * sin(vCar.x * 9. + vCar.z * 7.)) + .14 * sin(vCar.x * 13. + vCar.y * 17. + vCar.z * 11.); diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(.3), smoothstep(.36, .5, w)), vec3(.07), smoothstep(.72, .95, w)); }`);
      return;
    }
    s.fragmentShader = 'uniform float uSalt;\nvarying vec3 vCar;\nvarying float vScar;\n' + NOISE + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
// Object-space flakes disappear before their spacing falls below a pixel.
float closeUp = 1. - smoothstep(.7, 2.8, length(vViewPosition));
if (closeUp > 0.) {
  float flake = vh(floor(vCar * 460.));
  diffuseColor.rgb *= 1. + closeUp * (flake * flake - .333) * .36;
}
float salt = gl_FrontFacing ? uSalt * (1. - smoothstep(.18, .98, vCar.y)) : 0.;
if (salt > 0.) {
  salt *= .54 + .075 * vn(vCar * vec3(55., 6., 55.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .225, .20), salt);
}
// Where something hit: fine scratches along the car, primer under them, bare and dirty metal where it was worst.
float worn = 0., bare = 0.;
if (vScar > .02 && gl_FrontFacing) {
  float line = vn(vCar * vec3(7., 260., 7.)), wide = vn(vCar * vec3(3., 70., 3.)), blot = vn(vCar * vec3(8., 14., 8.));
  float w = vScar * 1.25 - .42 * blot - .3 * wide - .34 * line;
  worn = smoothstep(.0, .09, w); bare = smoothstep(.22, .46, w);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.34, .34, .33), vec3(.09, .088, .085), bare * (.55 + .45 * line)), worn);
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .9, salt), .62, worn);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= (1. - salt) * (1. - worn * (1. - .6 * bare));')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= (1. - salt) * (1. - worn);\n#endif');
  });
}
// wheels, bumpers and bright work: a light salt film, and on wheel parts a sidewall and tread cut by the distance from the hub
export function grimeLook(m) {
  return hook(m, 'grime', s => {
    local(s, 'attribute vec3 aHub;\nvarying vec3 vHub;\nvarying float vSide;\n', 'vHub = aHub; vSide = abs(normal.x);');
    s.fragmentShader = 'uniform float uSalt;\nvarying vec3 vCar;\nvarying vec3 vHub;\nvarying float vSide;\n' + NOISE + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
float grime = uSalt * (vHub.z > 0. ? .085 : .24 * (1. - smoothstep(.12, .8, vCar.y)));
float rubber = 0., rotor = 0.;
if (vHub.z > 0.) {
  float q = length(vHub.xy) / vHub.z, turn = atan(vHub.x, vHub.y);
  float tyre = smoothstep(.69, .72, q), tread = smoothstep(.9, .93, q) * step(vSide, .75);
  rubber = tyre * (1. - smoothstep(.04, .11, max(diffuseColor.r, diffuseColor.g)));
  rotor = smoothstep(.16,.24,q) * (1. - smoothstep(.46,.52,q)) * smoothstep(.94,.99,vSide)
    * (1. - smoothstep(.025,.08,abs(diffuseColor.r - diffuseColor.b)));
  diffuseColor.rgb *= 1. + rotor * .09 * sin(360. * q);
  float ring = 2. - smoothstep(0., .015, abs(q - .76)) - smoothstep(0., .02, abs(q - .87));
  diffuseColor.rgb *= 1. + .32 * ring * rubber * (1. - tread);
  float groove = tread * step(fract(turn * 5.4 + abs(vCar.x) * 1.5), .3);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .35, .37), groove * uSalt * .12);
}
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.22, .21, .19), grime);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(mix(roughnessFactor, .4, rotor), .76, rubber), .85, grime);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .72, rotor) * (1. - rubber) * (1. - grime);');
  });
}
// glass: see-through seen square on, mirror-like at a slant; the windscreen is salted except where the wipers pass
export function glassLook(m) {
  return hook(m, 'wipe', s => {
    if (LEAN) return;
    local(s, 'attribute vec4 aCowl;\nvarying vec4 vCowl;\nvarying float vAhead;\n', 'vCowl = aCowl; vAhead = normal.z;');
    s.fragmentShader = 'uniform float uSalt;\nvarying vec3 vCar;\nvarying vec4 vCowl;\nvarying float vAhead;\n' + NOISE + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
float film = 0.;
if (vCowl.x > 0.) {
  float grain = vn(vCar * 45.);
  if (vAhead > .2 && vCar.z > vCowl.y - 1.1) {
    float up = length(vec2(max(vCar.y - vCowl.x, 0.), vCar.z - vCowl.y)), wiped = 0., rim = 0.;
    for (int i = 0; i < 2; i++) { float d = length(vec2(vCar.x - (i == 0 ? .42 : -.22) * vCowl.z, up + .06)), R = .72 * vCowl.z;
      float inside = smoothstep(R + .015, R - .015, d) * smoothstep(.1, .14, d) * smoothstep(-.01, .03, up);
      wiped = max(wiped, inside); rim = max(rim, smoothstep(.045, .0, abs(d - R))); }
    film = uSalt * clamp((1. - wiped) * (.18 + .05 * grain) + rim * .3 * (1. - wiped * .7), 0., .8);
  } else film = uSalt * smoothstep(vCowl.x + .2, vCowl.x - .08, vCar.y) * (.16 + .04 * grain);
}
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .37, .39), film);
diffuseColor.a = mix(diffuseColor.a, .93, film);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .75, film);')
      .replace('#include <opaque_fragment>', 'diffuseColor.a = mix(diffuseColor.a, .97, pow(1. - abs(dot(geometryNormal, geometryViewDir)), 3.));\n#include <opaque_fragment>');
  });
}
// the far-away skins have paint and glass in one picture, so they get the lower film and the mirrored street
export function skinSalt(f) {
  if (LEAN) return 'varying vec3 vCar;\n' + f;
  return 'uniform float uSalt;\nvarying vec3 vCar;\n' + f
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float salt = uSalt * (1. - smoothstep(.18, .98, vCar.y)) * .58 * step(.16, vCar.y);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25, .235, .21), salt * .85); roughnessFactor = mix(roughnessFactor, .9, salt); metalnessFactor *= 1. - salt;`);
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
  const u = {
    uSun: { value: new THREE.Vector3(.4, .5, .7) },
    uNight: { value: 0 },
    uSnow: { value: 0 },
    uOver: { value: 0 },
    uCol: { value: new THREE.Color('#0c1320') },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: `
      uniform vec3 uSun;
      varying vec2 vP;
      varying vec2 vShift;
      varying float vDist;
      void main() {
        vP = uv * 2. - 1.;
        vec3 ix = normalize(instanceMatrix[0].xyz);
        vec3 iz = normalize(instanceMatrix[2].xyz);
        vec2 sXZ = uSun.xz;
        float sl = length(sXZ);
        vec2 away = sl > 0.01 ? -sXZ / sl : vec2(0.);
        float low = clamp(1. - uSun.y * 1.4, 0.25, 1.0);
        // local shift away from the sun in normalized quad units (clamped well inside quad)
        vShift = vec2(dot(away, ix.xz), dot(away, iz.xz)) * (0.095 * low);
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.);
        vec4 mv = viewMatrix * wp;
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uNight, uSnow, uOver;
      uniform vec3 uCol;
      varying vec2 vP;
      varying vec2 vShift;
      varying float vDist;
      float sdRoundBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
      }
      void main() {
        // soft fade to 0 strictly before quad boundary so a rectangle is never visible
        float edge = (1. - smoothstep(0.76, 0.99, abs(vP.x))) * (1. - smoothstep(0.80, 0.99, abs(vP.y)));
        if (edge <= 0.001) discard;
        // broad sun-shifted underbody shadow (soft, fading ~30 cm past the body)
        float dBody = sdRoundBox(vP - vShift, vec2(0.58, 0.72), 0.20);
        float body = 1. - smoothstep(-0.08, 0.22, dBody);
        // tighter core directly under the car chassis
        float dCore = sdRoundBox(vP - vShift * 0.35, vec2(0.52, 0.64), 0.16);
        float core = 1. - smoothstep(-0.14, 0.14, dCore);
        // darkest along the sills (left & right rocker edges)
        float sillX = exp(-pow((abs(vP.x - vShift.x * 0.25) - 0.50) / 0.15, 2.0));
        float sillZ = 1. - smoothstep(0.46, 0.70, abs(vP.y - vShift.y * 0.25));
        float sill = sillX * sillZ;
        // four tyre contact patches anchored right under the wheels
        vec2 tp = vec2(abs(vP.x) - 0.53, abs(vP.y) - 0.44);
        float tyre = exp(-dot(tp / vec2(0.11, 0.13), tp / vec2(0.11, 0.13)));
        float occ = body * 0.26 + core * 0.22 + sill * 0.20 + tyre * 0.42;
        // soften at night, in snowfall, and under overcast diffuse light
        float mood = mix(1.0, 0.55, uNight) * mix(1.0, 0.72, uSnow) * mix(1.0, 0.80, uOver);
        float fade = 1. - smoothstep(26., 45., vDist);
        float a = clamp(occ * mood * fade * edge, 0.0, 0.62);
        if (a < 0.005) discard;
        // cool blue-grey tint slightly lighter at night/snow so it never reads as a black hole
        vec3 col = mix(uCol, vec3(0.08, 0.11, 0.16), uSnow * 0.45);
        gl_FragColor = vec4(col, a);
      }`,
  });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.8, 6.2).rotateX(-Math.PI / 2).translate(0, .016, 0), mat, max);
  m.userData.u = u;
  m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = !LEAN; return m;
}
