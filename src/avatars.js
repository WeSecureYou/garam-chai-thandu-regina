// Realistic rigged Rocketbox avatars (MIT license, public/people/).
// Lazy-loads and caches GLBs + shared animation clips, clones with SkeletonUtils,
// blends idle/walk/run phase-locked by speed, poses seated/game states via bone overlays,
// adds smooth winter accessories (beanie, turban, scarf, chai cup), and handles LOD + throttling.
import { now, onSeason, SZ } from './season.js';
import { LITE } from './power.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LEAN, leanModel, leanLoad } from './lean.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress, prepare, wardrobe } from './winter.js';

const BASE = (import.meta.env?.BASE_URL ?? '/') + 'people/';
const { PI, sin, cos, abs, min, max, atan2, sqrt, exp } = Math;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ----------------------------------------------------------- caching */
// phones and tablets unpack one or two people at a time, not a whole crowd at once
const SLOTS = LITE ? 1 : LEAN ? 2 : 99, line = []; let busy = 0;
const next = () => { while (busy < SLOTS && line.length) { busy++; line.shift()().finally(() => { busy--; next(); }); } };
const turn = f => new Promise((ok, no) => { line.push(() => f().then(ok, no)); next(); });
const loader = leanLoad(new GLTFLoader());
// Dark hair and wool should not mirror the sky; add warm skin SSS wrap and winter cloth rim sheen.
const STILL = new THREE.Vector4();
export const matte = function (sh) {
  // long hair swings from the head: every body material carries the same code, only long hair is given a push
  sh.uniforms.sway = { value: this.userData.sway || STILL }; sh.vertexShader = 'uniform vec4 sway;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz += sway.xy * (1. - smoothstep(sway.z, 1.6, position.y));');
  const D = this.userData.dyes; if (D) { sh.uniforms.dyeTop = { value: D[0] }; sh.uniforms.dyeLeg = { value: D[1] }; sh.vertexShader = 'attribute float dyeZone; varying float vZone;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvZone = dyeZone;'); sh.fragmentShader = 'uniform vec4 dyeTop; uniform vec4 dyeLeg; varying float vZone;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 q = diffuseColor.rgb; float l = dot(q, vec3(.3, .59, .11)), s = smoothstep(.05, .16, q.r - q.b) * smoothstep(.02, .07, q.r - q.g) * smoothstep(.09, .2, l) * step(q.g * .55, q.b);
  float t = smoothstep(.55, .95, vZone) * (1. - smoothstep(1.05, 1.45, vZone)), b = smoothstep(1.55, 1.95, vZone); vec4 d = mix(dyeTop, dyeLeg, b);
  diffuseColor.rgb = mix(q, d.rgb * (.22 + pow(l, .62) * 2.1), d.a * max(t, b) * (1. - s)); }`); }
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
{ float k = mix(.12, 1., smoothstep(.02, .16, dot(diffuseColor.rgb, vec3(.3, .59, .11)))); material.specularColor *= k; material.specularColorBlended *= k;
  float sk = smoothstep(.02, .12, diffuseColor.r - diffuseColor.b) * smoothstep(.005, .065, diffuseColor.r - diffuseColor.g) * smoothstep(.06, .26, dot(diffuseColor.rgb, vec3(.3, .59, .11)));
  material.roughness = mix(material.roughness, max(material.roughness, .76), sk); material.specularColor *= 1. - .4 * sk; material.specularColorBlended *= 1. - .4 * sk; }`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float luma = dot(diffuseColor.rgb, vec3(.3, .59, .11));
  float skin = smoothstep(.02, .12, diffuseColor.r - diffuseColor.b) * smoothstep(.005, .065, diffuseColor.r - diffuseColor.g) * smoothstep(.06, .26, luma);
  float nv = saturate(dot(geometryNormal, geometryViewDir));
  float rim = pow(1.0 - nv, 2.6);
  reflectedLight.directDiffuse += vec3(.44, .15, .08) * skin * (.06 + rim * .16) * luma;
  reflectedLight.indirectDiffuse += vec3(.22, .08, .04) * skin * luma * .55;
  float cloth = (1.0 - skin) * smoothstep(.62, .92, material.roughness) * smoothstep(.04, .22, luma);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * cloth * pow(1.0 - nv, 3.2) * .12;
}`);
};
// Which part of the body each vertex belongs to, read from its strongest bone: 1 top, 2 trousers, 0 head, hands and shoes.
const zones = (o) => {
  const g = o.geometry; if (g.attributes.dyeZone) return; const I = g.attributes.skinIndex, W = g.attributes.skinWeight, B = o.skeleton.bones, a = new Float32Array(I.count);
  const z = B.map((b) => (/Spine|Clavicle|UpperArm|Forearm|ForeTwist|Bicep|Pec|Breast/i.test(b.name) ? 1 : /Thigh|Calf|Pelvis/i.test(b.name) ? 2 : 0));
  for (let i = 0; i < I.count; i++) { let m = -1, k = 0; for (let j = 0; j < 4; j++) { const w = W.getComponent(i, j); if (w > m) { m = w; k = I.getComponent(i, j); } } a[i] = z[k]; }
  g.setAttribute('dyeZone', new THREE.BufferAttribute(a, 1));
};
const DYED = new Map();
function dyed(m, id, top, leg) {
  const k = id + m.name + m.uuid + top + leg; let q = DYED.get(k); if (q) return q; const v = (c) => { const h = new THREE.Color(c || '#000'); return new THREE.Vector4(h.r, h.g, h.b, c ? .92 : 0); };
  q = m.clone(); q.userData = { ...m.userData, dyes: [v(top), v(leg)] }; q.onBeforeCompile = matte; q.customProgramCacheKey = () => 'matte2d'; DYED.set(k, q); return q;
}
let manifestP = null;
let animsP = null;
const avatarCache = new Map(); // id -> Promise<{ scene, meta }>

function loadManifest() {
  if (!manifestP) {
    manifestP = fetch(BASE + 'manifest.json' + __PEOPLE__)
      .then((r) => { if (!r.ok) throw new Error('manifest ' + r.status); return r.json(); })
      .catch((e) => { manifestP = null; throw e; });
  }
  return manifestP;
}

function loadAnims() {
  if (!animsP) {
    animsP = new Promise((resolve, reject) => {
      const clips = {}, meta = {}, add = (gltf) => { for (const c of gltf.animations) clips[c.name] = c; Object.assign(meta, gltf.parser?.json?.asset?.extras?.anims); };
      const walks = loader.loadAsync(BASE + 'walks.glb' + __PEOPLE__); walks.catch(() => {}); // both at once, put in the same order as ever
      loader.load(BASE + 'anims.glb' + __PEOPLE__, (gltf) => {
        add(gltf);
        walks.then((more) => { add(more); resolve({ clips, meta }); setTimeout(() => loader.load(BASE + 'fight.glb' + __PEOPLE__, add, undefined, () => {}), 6000); /* the first punch is a while away */ }).catch(() => resolve({ clips, meta }));
      }, undefined, (e) => { animsP = null; reject(e); });
    });
  }
  return animsP;
}

// asked for as soon as the line is free, long before the first person is made
export const peopleAhead = () => { loadManifest().catch(() => {}); loadAnims().catch(() => {}); };
const loadedAvatars = new Set();
export const avatarLoaded = (look, seed) => loadedAvatars.has(pickAvatarId(look, seed));

function loadAvatar(id) {
  let p = avatarCache.get(id);
  if (!p) {
    p = Promise.all([loadManifest(), loadAnims()]).then(([mf, anims]) => turn(() => new Promise((resolve, reject) => {
      const meta = mf.avatars.find((a) => a.id === id);
      if (!meta) return reject(new Error('Unknown avatar ' + id));
      loader.load(BASE + meta.file + __PEOPLE__, (gltf) => {
        leanModel(gltf.scene);
        // Tune materials once on the cached prototype (no uncanny plastic shine)
        gltf.scene.traverse((o) => {
          if (!o.isMesh) return;
          o.frustumCulled = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (!m) continue;
            m.onBeforeCompile = matte; m.customProgramCacheKey = () => 'matte2';
            if (/hair/i.test(m.name || '')) {
              m.depthWrite = true;
              m.shadowSide = THREE.DoubleSide;
              m.alphaTest = 0.34;
              m.transparent = false;
              m.side = THREE.DoubleSide;
              m.roughness = 0.90;
              m.metalness = 0;
              m.envMapIntensity = 0.4;
            } else {
              m.roughness = LEAN ? .8 : 1.0; // multiplied by packed metallicRoughnessTexture (skin ~0.58, cloth ~0.88)
              m.metalness = 0;
              m.envMapIntensity = 0.55;
              if (m.normalMap) m.normalScale?.set(1.0, 1.0);
            }
          }
        });
        loadedAvatars.add(id);
        resolve({ scene: gltf.scene, meta, anims });
      }, undefined, (e) => { avatarCache.delete(id); reject(e); });
    })));
    avatarCache.set(id, p);
  }
  return p;
}

// Laptops put everybody's pictures on the graphics chip while the title screen is up: the first sight of
// a new face used to stop the game for up to 80 ms. One picture per frame, so the title stays smooth too.
import { motionPose } from './moves.js';
import { setLimp, limpClock, limpShift, limpPose } from './limp.js';
import { plant } from './feet.js';
import { joint } from './joints.js';
import { carry, walkStyle } from './walks.js';
import { fallPose } from './getup.js';
import { carPose } from './carentry.js';
import { fightMix, fightClock, fightPose } from './fight.js';

export async function warmPeople(r) {
  if (LEAN || LITE) return; const seen = new Set(), rest = () => new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 8)));
  for (const { id } of (await loadManifest()).avatars) {
    const p = await loadAvatar(id).catch(() => 0); if (!p) continue; const T = new Set();
    p.scene.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) for (const k in m) if (m[k]?.isTexture && m[k].image && !seen.has(m[k].source)) { seen.add(m[k].source); T.add(m[k]); } });
    for (const t of T) { r.initTexture(t); await rest(); }
  }
}

/* ----------------------------------------------------- cast/ped mapping */
const CAST_MAP = {
  jigo: 'm_jigo',
  dhruvil: 'm_dhruvil',
  kirtiseth: 'm_kirti',
  bhupatkaka: 'm_bhupat',
  sevpuri: 'm_vest',
  constable: 'm_police',
  hetal: 'f_hetal',
  champakmasi: 'f_auntie', // brown skin and black hair, as her description in characters.js says
  student_m: 'm_track',
  student_f: 'f_coat',
  office: 'm_office',
  auntie_a: 'f_auntie',
  auntie_b: 'f_champa',
  uncle_a: 'm_elder',
  uncle_b: 'm_vest',
  hockey_m: 'm_hoodie',
  hockey_f: 'f_hetal',
};

const PED_POOLS = {
  m_young_brown: ['m_track', 'm_dhruvil', 'm_hoodie', 'm_red', 'm_denim', 'm_kurta', 'm_shirt'],
  m_young_light: ['m_track', 'm_office', 'm_hoodie', 'm_knit', 'm_tee', 'm_red'],
  m_mid_brown:   ['m_bhupat', 'm_kirti', 'm_dhruvil', 'm_kurta', 'm_shirt', 'm_denim'],
  m_mid_light:   ['m_office', 'm_vest', 'm_elder', 'm_knit', 'm_tee'],
  m_old:         ['m_elder', 'm_vest', 'm_bhupat', 'm_kurta'],
  f_young:       ['f_hetal', 'f_coat', 'f_street', 'f_party', 'f_tee', 'f_blue'],
  f_mid_brown:   ['f_auntie', 'f_coat', 'f_hetal', 'f_party', 'f_blue'],
  f_mid_light:   ['f_coat', 'f_hetal', 'f_champa', 'f_blue', 'f_tee'],
  f_old:         ['f_champa', 'f_auntie', 'f_coat'],
};
// a device short of memory keeps a handful of people and dresses them in different colours
const FEW = new Set(LITE > 1 ? ['m_denim', 'm_office', 'f_auntie', 'f_coat'] : ['m_denim', 'm_office', 'm_kurta', 'm_elder', 'm_hoodie', 'f_auntie', 'f_coat', 'f_blue']);
const NODYE = new Set(['m_police', 'm_kurta', 'f_party', 'm_tee', 'm_shirt', 'f_tee', 'm_knit']); // patterned, white or open clothes keep their own colours
const THIN = new Set(['m_tee', 'f_tee', 'f_party', 'm_shirt', 'm_kurta', 'f_street', 'f_blue']); // the last two have bare legs // nobody goes out like this in the snow


function hashSeed(look, seed = 1) {
  let h = (seed | 0) * 2654435761;
  const s = (look.preset || '') + (look.top?.color || '') + (look.skin ?? 0);
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function pickAvatarId(look, seed = 1) {
  if (look.avatar) return look.avatar;
  if (look.id && CAST_MAP[look.id]) return CAST_MAP[look.id];
  if (look.top?.police) return 'm_police';
  const g = look.gender === 'f' ? 'f' : 'm';
  const age = look.age ?? 32;
  // SKIN palette in characters.js: 0=#c99770, 1=#bb865d, 2=#a9724a, 3=#d5a982, 4=#93603f, 5=#c08d68
  const brown = look.skin === 1 || look.skin === 2 || look.skin === 4 || look.skin === 5;
  let pool;
  if (g === 'f') {
    pool = age >= 50 ? PED_POOLS.f_old : age < 32 ? PED_POOLS.f_young : brown ? PED_POOLS.f_mid_brown : PED_POOLS.f_mid_light;
  } else {
    pool = age >= 54 ? PED_POOLS.m_old : age < 32 ? (brown ? PED_POOLS.m_young_brown : PED_POOLS.m_young_light) : (brown ? PED_POOLS.m_mid_brown : PED_POOLS.m_mid_light);
  }
  const h = hashSeed(look, seed); if (SZ.sno.value > .3) pool = pool.filter((q) => !THIN.has(q));
  if (LITE) { const few = pool.filter(q => FEW.has(q)); pool = few.length ? few : [g === 'f' ? 'f_coat' : 'm_office']; }
  return pool[h % pool.length];
}

/* --------------------------------------------------- winter accessories */
const GEO_CACHE = {};
const MAT_CACHE = new Map();
let KNIT_TEX = null;

function knitTex() {
  if (KNIT_TEX) return KNIT_TEX;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#e8e8e8';
  g.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 4) {
    g.fillStyle = x % 8 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.07)';
    g.fillRect(x, 0, 2, 64);
    for (let y = 0; y < 64; y += 6) {
      g.fillStyle = 'rgba(0,0,0,0.09)';
      g.fillRect(x + 1, y, 2, 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return (KNIT_TEX = t);
}

function knitMat(color, rough = 0.95, useTex = true) {
  const key = color + ':' + rough + ':' + (useTex ? 1 : 0);
  let m = MAT_CACHE.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      map: useTex ? knitTex() : null,
      roughness: rough,
      metalness: 0,
      envMapIntensity: 0.3,
    });
    MAT_CACHE.set(key, m);
  }
  return m;
}

function prepMerge(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

// knitted hats and scarves stay at home once the snow is gone
const WOOL = { all: [], add(g) { this.all.push(g); g.visible = now.snowy || now.id === 'winter'; } };
onSeason(({ snowy, id }) => { for (const g of WOOL.all) g.visible = snowy || id === 'winter'; });

function getBeanieGeo() {
  if (GEO_CACHE.beanie) return GEO_CACHE.beanie;
  // Ordered bottom -> top so LatheGeometry outward normals face out
  const pts = [
    new THREE.Vector2(0.092, 0.0),
    new THREE.Vector2(0.104, 0.008),
    new THREE.Vector2(0.105, 0.044),
    new THREE.Vector2(0.098, 0.084),
    new THREE.Vector2(0.074, 0.114),
    new THREE.Vector2(0.036, 0.128),
    new THREE.Vector2(0.0, 0.130),
  ];
  const dome = prepMerge(new THREE.LatheGeometry(pts, 20));
  const cuff = new THREE.TorusGeometry(0.100, 0.017, 10, 22);
  cuff.rotateX(PI / 2);
  cuff.translate(0, 0.014, 0);
  const pom = new THREE.SphereGeometry(0.020, 10, 8);
  pom.translate(0, 0.138, -0.014);
  return (GEO_CACHE.beanie = mergeGeometries([dome, prepMerge(cuff), prepMerge(pom)], false));
}

function getTurbanGeo() {
  if (GEO_CACHE.turban) return GEO_CACHE.turban;
  // Ordered bottom -> top so LatheGeometry outward normals face out!
  const pts = [
    new THREE.Vector2(0.096, 0.0),
    new THREE.Vector2(0.108, 0.006),
    new THREE.Vector2(0.118, 0.022),
    new THREE.Vector2(0.115, 0.038),
    new THREE.Vector2(0.121, 0.054),
    new THREE.Vector2(0.114, 0.070),
    new THREE.Vector2(0.118, 0.086),
    new THREE.Vector2(0.108, 0.108),
    new THREE.Vector2(0.080, 0.128),
    new THREE.Vector2(0.042, 0.140),
    new THREE.Vector2(0.0, 0.142),
  ];
  const g = new THREE.LatheGeometry(pts, 28);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = atan2(x, z);
    const pleat = sin(y * 95 + a * 2) * 0.0028;
    const r = Math.hypot(x, z);
    if (r > 0.02) {
      const s = (r + pleat) / r;
      p.setXYZ(i, x * s, y + sin(a) * 0.006 * (1 - y / 0.145), z * s);
    }
  }
  g.computeVertexNormals();
  return (GEO_CACHE.turban = g);
}

function getTurbanTrimGeo() {
  if (GEO_CACHE.turbanTrim) return GEO_CACHE.turbanTrim;
  const g = new THREE.TorusGeometry(0.117, 0.0055, 8, 28);
  g.rotateX(PI / 2 + 0.05);
  g.translate(0, 0.024, 0.002);
  return (GEO_CACHE.turbanTrim = g);
}

function getScarfGeo() {
  if (GEO_CACHE.scarf) return GEO_CACHE.scarf;
  const ring = new THREE.TorusGeometry(0.084, 0.017, 10, 22);
  ring.rotateX(PI / 2 + 0.12);
  ring.scale(0.96, 1.25, 1.06);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.032, -0.005, 0.080),
    new THREE.Vector3(0.038, -0.075, 0.106),
    new THREE.Vector3(0.032, -0.155, 0.112),
    new THREE.Vector3(0.024, -0.225, 0.104),
  ]);
  const tail = new THREE.TubeGeometry(curve, 10, 0.019, 8, false);
  tail.scale(1.35, 1.0, 0.48);
  return (GEO_CACHE.scarf = mergeGeometries([prepMerge(ring), prepMerge(tail)], false));
}

function getCupGeo() {
  if (GEO_CACHE.cup) return GEO_CACHE.cup;
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.027, 0.0),
    new THREE.Vector2(0.033, 0.088),
    new THREE.Vector2(0.031, 0.090),
    new THREE.Vector2(0.025, 0.006),
  ];
  return (GEO_CACHE.cup = new THREE.LatheGeometry(pts, 14));
}

const IK = Array.from({ length: 8 }, () => new THREE.Vector3()), IQ = Array.from({ length: 6 }, () => new THREE.Quaternion());
let PHONE = null; const PM = new THREE.Matrix4();
// small held props, built once and shared
const FOOD = {}; const fm = (c, r = .6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
function foodProp(kind) {
  const P = FOOD[kind] ||= (() => {
    const right = new THREE.Group(), add = (g, m, x = 0, y = 0, z = 0, p = right) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; p.add(q); return q; }; let left = null;
    const bite = new THREE.Group(); bite.name = 'bite';
    if (kind === 'bun') { const crust = fm('#b8742f', .55), b = new THREE.SphereGeometry(.041, 18, 10); add(b.clone().scale(1, .55, 1), crust, 0, .012, 0, bite); add(new THREE.CylinderGeometry(.04, .04, .014, 18), fm('#7c3b17', .8), 0, -.004, 0, bite); add(b.clone().scale(1, .4, 1), fm('#d8a765', .7), 0, -.016, 0, bite); add(new THREE.BoxGeometry(.11, .002, .11), fm('#efe9dc', .9), 0, -.034, 0); bite.position.y = .008; }
    else if (kind === 'bite') { add(new THREE.SphereGeometry(.027, 14, 10).scale(1.15, .85, 1), fm('#c98a35', .6), 0, 0, 0, bite); add(new THREE.SphereGeometry(.012, 8, 6), fm('#4f7d35', .7), .012, .017, .004, bite); }
    else if (kind === 'stick') { add(new THREE.CylinderGeometry(.004, .004, .1, 8), fm('#d8bf94', .8), 0, -.02, 0); add(new THREE.CapsuleGeometry(.021, .07, 6, 14).scale(1, 1, .75), fm('#ecd9a4', .4), 0, .07, 0, bite); }
    else if (kind === 'chai') { add(new THREE.LatheGeometry([[0, 0], [.021, 0], [.022, .012], [.027, .03], [.026, .05], [.029, .066]].map(p => new THREE.Vector2(...p)), 18), new THREE.MeshStandardMaterial({ color: '#e8f0ee', roughness: .06, transparent: true, opacity: .4, side: THREE.DoubleSide }), 0, -.02, 0); const f = add(new THREE.CylinderGeometry(.0245, .02, .046, 16), fm('#a9683a', .35), 0, .006, 0); f.name = 'fill'; f.userData.y0 = .006; }
    else if (kind === 'glass' || kind === 'cup') { const cup = kind === 'cup', G = cup ? fm('#f3efe8', .7) : new THREE.MeshStandardMaterial({ color: '#dfeef0', roughness: .08, transparent: true, opacity: .38 }); add(new THREE.CylinderGeometry(.038, .029, .115, 20, 1, !cup), G, 0, .02, 0); if (cup) { add(new THREE.CylinderGeometry(.0385, .034, .05, 20, 1, true), fm('#8d2f22', .8), 0, .022, 0).scale.setScalar(1.02); add(new THREE.CylinderGeometry(.04, .04, .01, 20), fm('#23211f', .5), 0, .082, 0); } else { const f = add(new THREE.CylinderGeometry(.034, .029, .07, 18), fm('#efe6cf', .35), 0, .004, 0); f.name = 'fill'; f.userData.y0 = .004; } }
    else if (kind === 'bowl') { const S = fm('#c9ccd0', .25, .9); add(new THREE.CylinderGeometry(.0035, .0035, .12, 6).rotateX(1.2), S, 0, .02, .03); add(new THREE.SphereGeometry(.017, 12, 8).scale(1, .35, 1.4), S, 0, .044, .092); add(new THREE.SphereGeometry(.013, 8, 6).scale(1, .6, 1.2), fm('#a5521c', .6), 0, .05, .092); left = new THREE.Group(); add(new THREE.LatheGeometry([[0, 0], [.035, 0], [.062, .02], [.074, .05], [.071, .05], [.058, .022], [0, .012]].map(p => new THREE.Vector2(...p)), 24), S, 0, 0, 0, left); const f = add(new THREE.CylinderGeometry(.066, .056, .02, 22), fm('#a4461a', .45), 0, .034, 0, left); f.name = 'fill'; f.userData.y0 = .034; for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(.007, 6, 5), fm(i % 3 ? '#e4b14a' : '#4d8a3a', .7), Math.cos(i * 2.4) * .008 * (i % 6), .047, Math.sin(i * 2.4) * .008 * (i % 6), left); left.position.set(0, .012, 0); }
    right.add(bite); right.position.set(.012, kind === 'bowl' ? .02 : .015, .035); return { right, left };
  })(); const right = P.right.clone(), left = P.left?.clone() || null; return { right, left, bite: right.getObjectByName('bite'), fill: (left || right).getObjectByName('fill') };
}

function buildAccessoryGroup(bone, boneRestWorldQ) {
  const orient = new THREE.Group();
  orient.quaternion.copy(boneRestWorldQ).invert();
  bone.add(orient);
  const inner = new THREE.Group();
  orient.add(inner);
  return inner;
}

function attachAccessories(bones, restWorldQ, look, meta, dressed) {
  const out = { cup: null };
  if (meta.police) return out; // keep police uniform clean with its real cap

  const head = bones.get('Bip01_Head');
  const neck = bones.get('Bip01_Neck');
  const handR = bones.get('Bip01_R_Hand');

  // Headwear: smooth sculpted turban for older men / turban look, snug knit beanie for uncapped avatars
  if (head && !meta.hasCap) {
    const hat = look.hat;
    if (hat?.type === 'turban' || look.id === 'uncle_a') {
      const g = buildAccessoryGroup(head, restWorldQ.get('Bip01_Head'));
      const m0 = new THREE.Mesh(getTurbanGeo(), knitMat(hat?.color || '#b83220', 0.90));
      const m1 = new THREE.Mesh(getTurbanTrimGeo(), knitMat(hat?.trim || '#e5b13a', 0.62, false));
      m0.castShadow = m0.receiveShadow = true;
      g.add(m0, m1);
      g.position.set(0, 0.102, 0.008);
      g.scale.set(1.03, 1.0, 1.12);
      g.rotateX(-0.08);
    } else if (!dressed && hat && (hat.type === 'toque' || hat.type === 'monkey' || hat.type === 'topi') && look.id !== 'dhruvil' && look.id !== 'kirtiseth') {
      const g = buildAccessoryGroup(head, restWorldQ.get('Bip01_Head'));
      const m = new THREE.Mesh(getBeanieGeo(), knitMat(hat.color || '#2f4a5e', 0.95));
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      g.position.set(0, 0.114, -0.002);
      g.scale.set(1.11, 1.04, 1.18);
      g.rotateX(-0.15);
      if (hat.type !== 'topi') WOOL.add(g);
    }
  }

  // Snug wool scarf ONLY on jackets/sweaters where the collar fits cleanly (skip suit lapels/hoodies)
  const scarfCol = look.muffler?.color || look.shawlScarf;
  const skipScarf = dressed || !scarfCol || look.gender === 'f' || meta.cloth === 'suit' || meta.cloth === 'blazer' || meta.cloth === 'hoodie' || look.id === 'jigo' || look.id === 'kirtiseth' || look.id === 'champakmasi' || look.id === 'auntie_a';
  if (neck && !skipScarf) {
    const g = buildAccessoryGroup(neck, restWorldQ.get('Bip01_Neck'));
    const m = new THREE.Mesh(getScarfGeo(), knitMat(scarfCol, 0.95));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    g.position.set(0, -0.022, -0.014);
    WOOL.add(g);
  }

  // Chai glass prop on right hand (toggled visible only in drinkchai state)
  if (handR) {
    const g = buildAccessoryGroup(handR, restWorldQ.get('Bip01_R_Hand'));
    const cup = new THREE.Mesh(getCupGeo(), knitMat('#c9955d', 0.35, false));
    cup.position.set(0.02, -0.055, 0.065);
    cup.visible = false;
    g.add(cup);
    out.cup = cup;
  }

  return out;
}

/* ----------------------------------------------------- pose helpers */
const _qA = new THREE.Quaternion();
const _qB = new THREE.Quaternion();
const _qC = new THREE.Quaternion();
const _qD = new THREE.Quaternion();
const _qE = new THREE.Quaternion();
const _e = new THREE.Euler();
const ZED = new THREE.Vector3(0, 0, 1);
const FIST = [1.3, 1.75, 1.05], THUMB = [[.62, .72, -.3], [.72, .5, .45], [.4, .1, .9]]; // knuckle, middle and end joints; the thumb's three bones
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();

// Apply a rotation expressed in character-local space (+X left, +Y up, +Z forward) on top of the current animated pose.
function applyCharRot(bone, root, qChar) {
  if (!bone || !bone.parent) return;
  if (joint.old) root.updateMatrixWorld(false);
  joint.fresh(bone); // the joints from here up to the street; the rest of the body has no say in this turn
  joint.turn(bone.parent, _qA);
  // root world rotation
  joint.turn(root, _qB);
  // Convert qChar from char-local space into world space: qW = rootQ * qChar * rootQ^-1
  _qC.copy(_qB).invert();
  _qD.copy(_qB).multiply(qChar).multiply(_qC);
  // Current bone world quat
  joint.turn(bone, _qB);
  // New bone world quat = qW * currentWorld
  _qD.multiply(_qB);
  // Convert back into bone parent space
  bone.quaternion.copy(_qA).invert().multiply(_qD);
}

function charEuler(x, y, z, order = 'YXZ') {
  return _qD.setFromEuler(_e.set(x, y, z, order));
}

export function applyCharEuler(bone, root, x, y, z, order = 'YXZ') {
  if (!bone || !bone.parent) return;
  applyCharRot(bone, root, _qE.setFromEuler(_e.set(x, y, z, order)));
}

const SEATED = new Set(['drive', 'sit', 'ride']);

/* -------------------------------------------------- avatar instance */
const GAITS = new Set(['walk', 'cool', 'stroll', 'brisk', 'slow', 'amble', 'saunter', 'quick', 'heavy', 'easy', 'straight', 'proud', 'jog', 'run', 'sprint']), FREE = new Set(['idle', 'walk', 'run', 'eat', 'drinkchai']);
// states in which the feet are on the ground and under this body's own control
const PLANT = new Set(['idle', 'walk', 'run', 'eat', 'drinkchai', 'talk', 'listen', 'text', 'call', 'wave', 'film', 'clap', 'laugh', 'hit']);
const CLIP = { wave: 'wave', film: 'film', dance: 'dance', dance2: 'dance2', text: 'text', call: 'call', clap: 'clap', laugh: 'laugh', listen: 'listen' }, ONCE = new Set(['wave', 'cheer', 'cheer2', 'film', 'laugh']);
export class RealisticAvatar {
  constructor(loaded, look, seed = 1) {
    const { scene, meta, anims } = loaded;
    this.meta = meta;
    this.look = look;
    this.anims = anims;

    const root = cloneSkinned(scene);
    root.name = 'avatar:' + meta.id;

    // Uniform scale so avatar height matches look.height
    const targetH = look.height || meta.rawHeight || 1.75;
    const scale = targetH / (meta.rawHeight || 1.75);
    root.scale.setScalar(scale);
    this.scale = scale;
    this.root = root;

    // Locate lod0/lod1 meshes and bones
    this.lod0 = [];
    this.lod1 = [];
    this.bones = new Map();
    this.restWorldQ = new Map();

    // Update matrices before capturing restWorldQ
    root.updateMatrixWorld(true);
    THREE.Object3D.prototype.traverse.call(root, (o) => {
      if (o.isBone) {
        this.bones.set(o.name, o);
        const q = new THREE.Quaternion();
        o.getWorldQuaternion(q);
        this.restWorldQ.set(o.name, q);
      } else if (o.isSkinnedMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        // Generous bounds so animations/seating never frustum-cull erroneously
        o.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.9);
        o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.9);
        const nm = o.name || o.parent?.name || '', dye = look.dye || (look.preset && meta.cloth !== 'suit' ? [look.top?.color, look.bottom?.type === 'jeans' ? look.bottom.color : null] : null);
        if (dye && !NODYE.has(meta.id) && !Array.isArray(o.material) && !o.material.name?.includes('hair')) { zones(o); o.material = dyed(o.material, meta.id, dye[0], dye[1]); }
        if (nm.includes('lod1')) {
          o.visible = false;
          this.lod1.push(o);
        } else {
          this.lod0.push(o);
        }
      }
    });

    this.locks = null;
    if (!LITE) for (const m of this.lod0) {
      if (!/hair/i.test(m.material?.name || '')) continue; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const low = m.geometry.boundingBox.min.y; if (!(low < 1.45 && low > .8)) continue;
      const own = m.material.clone(); own.onBeforeCompile = matte; own.customProgramCacheKey = m.material.customProgramCacheKey; own.userData = { sway: new THREE.Vector4(0, 0, low, 0) }; m.material = own; this.locks = { m: own, v: new THREE.Vector2() };
    }

    // Attach smooth winter accessories
    const style = wardrobe(look, meta, seed);
    this.worn = !LITE || style.hero ? dress([...this.lod0, ...this.lod1], (m) => this.lod1.includes(m), meta, style, LITE) : [];
    for (const w of this.worn) if (w.coat) (this.lod1.includes(w.mesh) ? this.lod1 : this.lod0).push(w.coat);
    this.acc = attachAccessories(this.bones, this.restWorldQ, look, meta, this.worn.length);
    this.wintry = null;

    // Record jaw rest quaternion for procedural lip motion
    const jaw = this.bones.get('Bip01_MJaw');
    this.jawRestQ = jaw ? jaw.quaternion.clone() : null;
    const lidL = this.bones.get('Bip01_LEyeBlinkTop');
    const lidR = this.bones.get('Bip01_REyeBlinkTop');
    this.lidLRestQ = lidL ? lidL.quaternion.clone() : null;
    this.lidRRestQ = lidR ? lidR.quaternion.clone() : null;

    // Prevent src/lod.js from running slow CPU vertex-snapping on our scanned meshes
    this._realTraverse = THREE.Object3D.prototype.traverse.bind(root);
    root.traverse = () => {};

    // Animation mixer
    const mixer = new THREE.AnimationMixer(root);
    this.mixer = mixer;
    this.actions = {}; // clips join the mixer the first time they are needed
    this.sex = meta.gender === 'f' ? 'f_' : 'm_';
    this.weights = {};
    this.sore = (seed * 13 + meta.id.length) & 1; // the leg they limp on, should they be hurt
    this.gait = look.id === 'jigo' || look.player ? 'cool' : ['walk', 'walk', 'cool', 'stroll', 'brisk'][(seed * 7 + meta.id.length) % 5 | 0] || 'walk';
    this.stand = ['idle', 'idle2', 'wait', 'idle'][(seed * 3 + meta.id.length) % 4 | 0] || 'idle';
    this.style = look.id || look.player || look.avatar ? null : walkStyle(look, seed, SZ.sno.value > .4 ? 1 : 0); if (this.style) this.gait = this.style.walk;
    this.fidT0 = 1 + (seed * .37) % 1 * 6 + (seed % 97) * .11;
    this.phase = (seed * .37) % 1; this.fidT = 4 + (seed * 5.3) % 11; this.lastYaw = null; this.turn = this.push = this.v0 = 0;
    this.want = { [this.stand]: 1 }; this.blend(1); this.face = this.faceRig();

    // State
    this.t = ((seed * 1.37) % 17);
    this.stateT = 0;
    this.state = 'idle';
    this.gazeYaw = 0;
    this.gazePitch = 0;
    this.jaw = 0;
    this.blinkT = 1.5 + (seed % 5) * 0.7;
    this.blink = 0;
    this.lodLevel = 0;
    this.frameCount = seed & 7;
    this.accDt = 0;
    this.headY = targetH - 0.16;

    // Set initial pose cleanly
    mixer.update(0.001);
    this.root.updateMatrixWorld(true);
    this.applyLod(0);
    this.season();
  }

  // winter clothes come off with the snow, and indoors (the inside of every building is far out at 9000, 9000)
  season(group) {
    const on = (now.snowy || now.id === 'winter') && !(group && group.position.x > 8000 && group.position.z > 8000);
    if (on === this.wintry) return; this.wintry = on;
    for (const w of this.worn) w.mesh.geometry = on ? w.trim : w.bare;
    this.applyLod(this.lodLevel);
  }

  // standing about: the weight settles on one leg, then the other, and the arms hang easy
  relax(dt, parentGroup, idle) {
    if (!FREE.has(this.state)) { this.ease = 0; return; }
    if (LITE && this.look.preset) return;
    this.ease = (this.ease || 0) + ((idle ? 1 : 0) - (this.ease || 0)) * (1 - exp(-dt * 3)); const w = this.ease; if (w < .02) return;
    const B = this.bones, R = this.root, bip = B.get('Bip01'), lf = B.get('Bip01_L_Foot'), rf = B.get('Bip01_R_Foot'); if (!bip || !lf || !rf) return;
    const s = clamp(sin(this.t * .38 + this.fidT0) * 2.2, -1, 1), breath = sin(this.t * 1.7);
    applyCharEuler(B.get('Bip01_L_UpperArm'), R, .02 * w, 0, -.085 * w + breath * .006); applyCharEuler(B.get('Bip01_R_UpperArm'), R, -.02 * w, 0, .085 * w - breath * .006);
    applyCharEuler(B.get('Bip01_L_Forearm'), R, -(.14 + .06 * s) * w, 0, 0); applyCharEuler(B.get('Bip01_R_Forearm'), R, -(.14 - .06 * s) * w, 0, 0);
    if (this.lodLevel > 0) return;
    R.updateWorldMatrix(true, true);
    const V = this._rx ||= [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()), Q = this._rq ||= [0, 1, 2].map(() => new THREE.Quaternion());
    lf.getWorldPosition(V[0]); rf.getWorldPosition(V[1]); lf.getWorldQuaternion(Q[0]); rf.getWorldQuaternion(Q[1]); R.getWorldQuaternion(Q[2]);
    this.hip = (this.hip || new THREE.Vector3()).copy(bip.position); this.shifted = true;
    V[3].set(s * .05 * this.scale * w, 0, 0).applyQuaternion(Q[2]); let sink = 0; // the hips come down only as far as the legs need to reach: the leg that carries the weight stays straight
    for (const [side, i, k] of [['L', 0, 1], ['R', 1, -1]]) {
      const hip = B.get(`Bip01_${side}_Thigh`), knee = B.get(`Bip01_${side}_Calf`); if (!hip || !knee) return; const r = max(0, -s * k) * w * this.scale;
      hip.getWorldPosition(V[4]); knee.getWorldPosition(V[5]); const len = (V[4].distanceTo(V[5]) + V[5].distanceTo(V[i])) * .988;
      V[5].set(k * .035 * r, 0, .07 * r).applyQuaternion(Q[2]).add(V[i]).sub(V[4]).sub(V[3]); sink = max(sink, -V[5].y - Math.sqrt(max(0, len * len - V[5].x * V[5].x - V[5].z * V[5].z)));
    }
    bip.getWorldPosition(V[2]); V[2].add(V[3]); V[2].y -= min(sink, .03); bip.parent.worldToLocal(V[2]); bip.position.copy(V[2]);
    applyCharEuler(B.get('Bip01_Pelvis'), R, 0, s * .05 * w, s * .055 * w);
    applyCharEuler(B.get('Bip01_Spine1'), R, .012 * breath * w, -s * .04 * w, -s * .06 * w);
    applyCharEuler(B.get('Bip01_Head'), R, .02 * w, sin(this.t * .23) * .12 * w, s * .02 * w);
    for (const [side, i, k] of [['L', 0, 1], ['R', 1, -1]]) { // the resting leg's foot steps out a little, its knee soft
      const ease = max(0, -s * k) * w; V[4].set(k * .035 * ease, 0, .07 * ease).multiplyScalar(this.scale).applyQuaternion(Q[2]).add(V[i]); V[5].set(k * .12, 0, 1).applyQuaternion(Q[2]); this.ik(side, V[4], V[5], 1);
      const f = i ? rf : lf; f.parent.getWorldQuaternion(IQ[4]).invert(); f.quaternion.copy(IQ[4].multiply(Q[i]));
    }
  }

  action(k) {
    let a = this.actions[k]; if (a !== undefined && (a || !k.startsWith('fg_'))) return a; const c = this.anims.clips, clip = c[this.sex + k] || c['f_' + k] || c['m_' + k]; if (!clip) return this.actions[k] = null;
    a = this.mixer.clipAction(clip); a.enabled = true; a.setEffectiveWeight(0); a.play(); a.time = GAITS.has(k) ? 0 : (this.t || 0) * 1.3 % clip.duration; a.info = this.anims.meta[clip.name] || {}; return this.actions[k] = a;
  }
  // eases every clip towards its wanted share; the shares always add up to one
  blend(rate) { const W = this.weights, T = this.want; let sum = 0; for (const k in T) W[k] ??= 0; for (const k in W) { W[k] += ((T[k] || 0) - W[k]) * rate; if (W[k] < .004 && !T[k]) W[k] = 0; if (!this.action(k)) W[k] = 0; sum += W[k]; } for (const k in W) { const a = this.actions[k]; if (!a) continue; const w = sum > 1e-4 ? W[k] / sum : 0; if (w && !a.live && !GAITS.has(k)) a.time = ONCE.has(k) ? 0 : a.time; a.live = w > 0; a.setEffectiveWeight(w); } }
  // walk, jog, run and sprint: two neighbours are mixed for the exact speed and stepped by one shared clock, so the
  // feet of both land together and never slide
  gaits(v, dt) {
    if (v > .05 && dt > 0) { if (this.still) { const f = this.feet?.f; if (f) this.phase = f[0].al < f[1].al ? .5 : 0; } this.still = false; } else if (v <= .05) this.still = true;
    const T = this.want, S = this.scale, own = this.action(this.gait) ? this.gait : 'walk', walk = this.style ? own : (own === 'stroll' || own === 'cool') && v > 1.2 * S && v < 1.75 * S ? 'walk' : v > 1.75 * S && own !== 'brisk' ? 'brisk' : own, L = [walk, 'jog', 'run', 'sprint'], N = L.map((k) => (this.action(k)?.info.nativeSpeed || 1.4) * S);
    let i = 0; while (i < 2 && v > N[i + 1]) i++; const u = smooth(i ? N[i] : max(N[0] * 1.12, 1.9 * S), i ? N[i + 1] : max(N[1] * .94, 2.4 * S), v), go = smooth(.05, .5, v);
    T[L[i]] = (T[L[i]] || 0) + go * (1 - u); if (u > 0) T[L[i + 1]] = (T[L[i + 1]] || 0) + go * u; T[this.stand] = (T[this.stand] || 0) + 1 - go;
    const st = (k) => { const a = this.action(k); return (a?.info.nativeSpeed || 1.4) * S * (a?.info.dur || 1); }, stride = st(L[i]) * (1 - u) + st(L[i + 1]) * u; // metres in one full cycle
    this.strides = u < .5 && this.action(L[i])?.info.dur > 2 ? 2 : 1; const beat = clamp(v / (stride * max(go, .55) * (this.feet && this.short || 1)), .35, this.short < .97 ? 2.3 : 2), way = this.backing ? -1 : 1;
    this.phase = (this.phase + dt * beat * (this.limp ? limpClock(this) : 1) * way + 1) % 1; this.lead = this.limp ? limpShift(this) * v / beat * way : 0;
    for (const k in this.actions) if (GAITS.has(k) && this.actions[k]) { const a = this.actions[k], D = a.getClip().duration; a.timeScale = 0; a.time = ((this.phase + (a.info.left || 0)) % 1) * D * .9999; }
  }
  // mouth, brows and eyes: rest places plus the directions up, out and forward as each bone sees them
  faceRig() {
    const h = this.restWorldQ.get('Bip01_Head'); if (!h) return null; const q = h.clone().invert(), F = {}, up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), out = new THREE.Vector3(1, 0, 0).applyQuaternion(q), fw = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    for (const [k, n] of [['cl', 'LMouthCorner'], ['cr', 'RMouthCorner'], ['ul', 'LUpperlip'], ['ur', 'RUpperlip'], ['um', 'MUpperLip'], ['bm', 'MBottomLip'], ['bl', 'LMouthBottom'], ['br', 'RMouthBottom'], ['kl', 'LCheek'], ['kr', 'RCheek'], ['el', 'LInnerEyebrow'], ['er', 'RInnerEyebrow'], ['ol', 'LOuterEyebrow'], ['or', 'ROuterEyebrow'], ['em', 'MMiddleEyebrow']]) { const b = this.bones.get('Bip01_' + n); if (b && b.parent?.name === 'Bip01_Head') F[k] = { b, p: b.position.clone() }; }
    const eye = ['LEye', 'REye'].map((n) => this.bones.get('Bip01_' + n)).filter(Boolean).map((b) => ({ b, q: b.quaternion.clone() }));
    return { F, up, out, fw, eye, smile: 0, open: 0, round: 0, brow: 0, ex: 0, ey: 0, tx: 0, ty: 0, et: 0 };
  }
  mimic(dt, talking, mood, t) {
    const R = this.face; if (!R) return; const e = 1 - exp(-dt * 16), slow = 1 - exp(-dt * 4), syl = talking ? clamp(.5 + .5 * sin(t * 13.1 + sin(t * 3.7) * 2) + .3 * sin(t * 7.3)) * smooth(-.75, -.35, sin(t * 1.9 + this.fidT)) : 0;
    R.open += (syl * .8 + (mood > .8 ? .55 : 0) - R.open) * e; R.round += ((talking ? sin(t * 5.3 + 1) * .5 + .5 : 0) * syl - R.round) * e; R.smile += (mood - R.smile) * slow; R.brow += ((talking ? smooth(.4, .95, sin(t * 1.35)) : 0) + mood * .4 - R.brow) * slow;
    const P = (k, u, o, f) => { const q = R.F[k]; if (q) q.b.position.copy(q.p).addScaledVector(R.up, u).addScaledVector(R.out, o).addScaledVector(R.fw, f); }, a = R.smile, w = R.round, o = R.open;
    P('cl', a * .005 - o * .002, a * .005 - w * .005, w * .003 - a * .002); P('cr', a * .005 - o * .002, -a * .005 + w * .005, w * .003 - a * .002); P('ul', o * .0015 + a * .001, -w * .001, w * .004); P('ur', o * .0015 + a * .001, w * .001, w * .004); P('um', o * .0018, 0, w * .005);
    P('bm', -o * .0035, 0, w * .004); P('bl', -o * .003, -w * .001, w * .003); P('br', -o * .003, w * .001, w * .003); P('kl', a * .003, a * .001, a * .002); P('kr', a * .003, -a * .001, a * .002); const b = R.brow * .005; P('el', b, 0, 0); P('er', b, 0, 0); P('ol', b * .7, 0, 0); P('or', b * .7, 0, 0); P('em', b * .8, 0, 0);
    if ((R.et -= dt) < 0) { R.et = .5 + Math.random() * 2.2; R.tx = (Math.random() - .5) * .22; R.ty = (Math.random() - .5) * .09; } const j = 1 - exp(-dt * 40); R.ex += (R.tx - R.ex) * j; R.ey += (R.ty - R.ey) * j; for (const y of R.eye) { y.b.quaternion.copy(y.q); applyCharEuler(y.b, this.root, R.ey, R.ex, 0); }
  }

  applyLod(level) {
    if (level < 0) level = 0;
    this.lodLevel = level;
    const useLow = level >= 1 && this.lod1.length > 0;
    const cast = level < 2;
    for (const m of this.lod0) { m.visible = !useLow && (this.wintry !== false || !m.name.startsWith('winter')); m.castShadow = cast; }
    for (const m of this.lod1) { m.visible = useLow && (this.wintry !== false || !m.name.startsWith('winter')); m.castShadow = cast; }
  }

  updateHeadY(parentGroup) {
    const head = this.bones.get('Bip01_Head');
    if (!head || !parentGroup) return;
    head.getWorldPosition(_vA);
    parentGroup.worldToLocal(_vA);
    this.headY = _vA.y + 0.08 * this.scale;
  }

  update(dt, { speed = 0, state = "idle", talking = false, look, prop, prog = 0, rag, cabin, motion, car, fight, hurt = 0 } = {}, parentGroup) {
    dt = min(dt, 0.1);
    this.t += dt;
    this.accDt += dt;
    this.frameCount++;
    this.season(parentGroup);

    if (state !== this.state) {
      this.state = state;
      this.stateT = 0;
    } else {
      this.stateT += dt;
    }

    // Throttle bone updates for distant avatars (lod 0: every frame, lod 1: every 2nd, lod 2+: every 4th)
    const skipMod = this.lodLevel >= 2 ? 4 : this.lodLevel === 1 ? 2 : 1;
    if (skipMod > 1 && (this.frameCount % skipMod !== 0) && this.stateT > 0.05) {
      this.root.userData.skipBones = 1;
      return;
    }
    this.root.userData.skipBones = 0;
    const stepDt = this.accDt;
    this.accDt = 0;

    if (hurt || this.limp) setLimp(this, stepDt, hurt, speed);

    const root = this.root;
    root.rotation.set(0, 0, 0);
    root.position.set(0, 0, 0);

    // Which clips this moment asks for
    const isSeated = SEATED.has(state), T = this.want; for (const k in T) delete T[k];
    const moving = speed > .12, sd = (this.t * .13 + this.fidT) | 0;
    if (state === 'car') { if (car.sit > .001) T.sit = car.sit; if (car.sit < .999) { this.gaits(speed, stepDt); for (const k in T) if (k !== 'sit') T[k] *= 1 - car.sit; } }
    else if (state === 'fight') fightMix(this, fight, stepDt, speed);
    else if (state === 'jump') this.gaits(speed, 0); // the stride is held in the air
    else if (isSeated) T.sit = 1;
    else if (state === 'talk') T[sd % 3 === 1 ? 'talk2' : 'talk'] = 1;
    else if (state === 'cheer') T[['cheer', 'cheer2', 'clap', 'cheer'][(sd + this.meta.id.length) % 4]] = 1;
    else if (CLIP[state] && !moving) T[CLIP[state]] = 1;
    else if (FREE.has(state) || CLIP[state]) {
      this.gaits(speed, stepDt);
      if (moving || state === 'eat' || state === 'drinkchai') this.fid = null;
      else { // someone standing about shifts, looks round, scratches, checks the phone
        this.fidT -= stepDt; if (this.fidT < 0) { const L = talking ? ['listen'] : this.look.player ? ['idle2'] : ['look', 'wait', 'idle2', 'text']; this.fid = this.fid || this.lodLevel > 1 ? null : L[Math.random() * L.length | 0]; if (this.fid) { const a = this.action(this.fid); if (a) a.time = 0; this.fidT = (a?.getClip().duration || 3) - .5; } else this.fidT = 14 + Math.random() * 20; }
        if (this.fid) { for (const k in T) T[k] *= .05; T[this.fid] = 1; }
      }
    } else T[this.stand] = 1; // the hand-made poses start from standing
    this.blend(state === 'car' && !car.plant || isSeated && (this.stateT < .1 || !this.posed) ? 1 : 1 - exp(-stepDt * (isSeated ? 30 : state === 'fight' && fight.clip ? 22 : moving ? 9 : 6))); if (state === 'fight') fightClock(this, fight); // whoever is put in a seat sits at once
    if (isSeated && this.actions.sit) { const still = state !== 'sit'; this.actions.sit.timeScale = still ? 0 : 1; if (still) this.actions.sit.time = 0; } // hands stay on the wheel, no chatting gestures while driving
    // The mixer leaves a bone alone while its clip holds still, so last frame's hand-made turns are taken off first;
    // otherwise they pile up and arms and heads slowly wind round.
    if (T.film && this.actions.film) { const f = this.actions.film; f.timeScale = f.time > 1.7 && f.time < 4.2 ? .35 : 1; } // the phone stays up for a good while
    this.release(); const HB = this.held ||= [...this.bones.values()].filter((b) => !/Finger|Eye|Mouth|lip|Cheek|Jaw|Nub/i.test(b.name)).map((b) => ({ b, q: b.quaternion.clone() }));
    if (this.posed) for (const h of HB) h.b.quaternion.copy(h.q);
    if (this.shifted) { this.bones.get('Bip01').position.copy(this.hip); this.shifted = false; } // the mixer leaves a still bone alone
    this.mixer.update(stepDt);
    for (const h of HB) h.q.copy(h.b.quaternion); this.posed = true;

    // weight in the body: lean into a bend, forward when setting off, back when stopping
    if (parentGroup && FREE.has(state) && this.lodLevel < 2) {
      const yw = parentGroup.rotation.y, d = this.lastYaw === null ? 0 : atan2(sin(yw - this.lastYaw), cos(yw - this.lastYaw)); this.lastYaw = yw; const kk = 1 - exp(-stepDt * 7);
      this.turn += (clamp(d / max(stepDt, .004), -5, 5) - this.turn) * kk; this.push += (clamp((speed - this.v0) / max(stepDt, .004), -9, 9) - this.push) * kk * .7; this.v0 = speed;
      root.rotation.z = -clamp(this.turn * speed * .018, -.2, .2); root.rotation.x = clamp(this.push * .014, -.1, .12); const tw = clamp(this.turn * .06, -.24, .24);
      if (abs(tw) > .004) { applyCharEuler(this.bones.get('Bip01_Spine1'), root, 0, tw * .5, 0); applyCharEuler(this.bones.get('Bip01_Neck'), root, 0, tw, 0); }
    } else if (state !== 'jump') this.lastYaw = null;

    // Seated origin convention: group origin IS hip position (Bip01 at local y = 0)
    const bip = this.bones.get('Bip01');
    root.scale.setScalar(this.scale * (state === 'drive' ? .93 : car && !car.two ? 1 - .07 * car.wheel : 1)); // cabs are snug
    if (isSeated && bip) {
      root.position.y = -bip.position.y * root.scale.y - (state === 'drive' ? .03 : 0);
    }

    if (state === 'car' && bip) root.position.y = -bip.position.y * root.scale.y * car.sit;

    // Procedural overlays for non-clip states (applied on top of mixer pose)
    const B = this.bones;
    const t = this.t, st = this.stateT;

    if (cabin && state === 'sit' && this.lodLevel < 2 && parentGroup) this.pedals(parentGroup); // a passenger's feet stay above the floor too
    if (state === 'drive') {
      applyCharEuler(B.get('Bip01_Spine1'), root, -0.06, 0, 0);
      applyCharEuler(B.get('Bip01_Spine2'), root, -0.05, sin(t * 0.7) * 0.03, 0);
      if (this.lodLevel < 2 && parentGroup && abs(parentGroup.position.x) > .05) this.pedals(parentGroup); // in the middle seat of a rickshaw the feet already stand on the floor
      const steer = sin(t * 0.65) * 0.08;
      applyCharEuler(B.get('Bip01_L_UpperArm'), root, -0.52, 0.14, 0.12);
      applyCharEuler(B.get('Bip01_L_Forearm'),  root, -0.45 + steer, -0.25, 0);
      applyCharEuler(B.get('Bip01_R_UpperArm'), root, -0.52, -0.14, -0.12);
      applyCharEuler(B.get('Bip01_R_Forearm'),  root, -0.45 - steer, 0.25, 0);
    } else if (state === 'ride') {
      applyCharEuler(B.get('Bip01_Spine1'), root, 0.20, 0, 0);
      applyCharEuler(B.get('Bip01_Neck'),   root, -0.12, 0, 0);
      applyCharEuler(B.get('Bip01_L_UpperArm'), root, -0.7, 0.08, 0.16);
      applyCharEuler(B.get('Bip01_L_Forearm'),  root, -0.28, -0.15, 0);
      applyCharEuler(B.get('Bip01_R_UpperArm'), root, -0.7, -0.08, -0.16);
      applyCharEuler(B.get('Bip01_R_Forearm'),  root, -0.28, 0.15, 0);
      applyCharEuler(B.get('Bip01_L_Thigh'), root, 0, 0.22, 0);
      applyCharEuler(B.get('Bip01_R_Thigh'), root, 0, -0.22, 0);
    }
    if (state === 'ride' || state === 'drive') {
      const bars = parentGroup?.parent?.userData.bars;
      if (bars && this.lodLevel < 2 && abs(parentGroup.position.z - bars[3]) < .02) { // both hands closed round the handlebar
        root.updateWorldMatrix(true, true); const turn = bars[4], V = this._hb ||= [0, 1, 2, 3].map(() => new THREE.Vector3()), q = (turn || parentGroup.parent).getWorldQuaternion(this._hbq ||= new THREE.Quaternion());
        for (const [side, k] of [['L', 1], ['R', -1]]) { V[0].set(bars[0] * k, bars[1], bars[2]); turn ? V[0].sub(turn.position).applyMatrix4(turn.matrixWorld) : V[0].applyMatrix4(parentGroup.parent.matrixWorld); this.grip(side, V[0], V[1].set(0, -.45, 1).normalize().applyQuaternion(q), V[2].set(-k, 0, .3).normalize().applyQuaternion(q), V[3].set(k * .7, -1, -.2).applyQuaternion(q)); }
      }
    } else if (state === 'eat' || state === 'drinkchai') {
      if (state === 'drinkchai') prop = 'chai';
      // hand to mouth, bite, lower, chew; bowls sit in the left hand and the spoon does the travelling
      const bowl = prop === 'bowl', glass = prop === 'glass' || prop === 'cup' || prop === 'chai', L = prop === 'chai' ? 4.2 : glass ? 3.4 : bowl ? 2.1 : 2.6, c = (st % L) / L, m = smooth(.06, .3, c) * (1 - smooth(glass ? .62 : .44, glass ? .82 : .66, c)), chew = !glass && c > .4 ? sin(st * 15) * (1 - smooth(.86, 1, c)) : 0;
      applyCharEuler(B.get('Bip01_Spine2'), root, bowl ? .07 + m * .05 : .03, 0, 0);
      applyCharEuler(B.get('Bip01_Head'), root, glass ? -m * .22 : .1 + m * .08 + chew * .012, 0, chew * .01);
      this.chew = glass ? m * .05 : m > .7 && c < .42 ? .15 : max(0, chew) * .06;
      this.reach = { m, bowl, kind: prop };
    } else if (state === 'tumble' && rag) {
      if (rag.soft) { // knocked off balance, arms out, two steps to recover
        const k = exp(-rag.t * 2.6) * min(1, rag.t * 9);
        root.rotation.x = rag.s * .34 * k * (.6 + rag.e); applyCharEuler(B.get('Bip01_Spine1'), root, rag.s * .3 * k, .12 * k, 0);
        applyCharEuler(B.get('Bip01_L_UpperArm'), root, -.9 * k, 0, .7 * k); applyCharEuler(B.get('Bip01_R_UpperArm'), root, -.7 * k, 0, -.8 * k);
        applyCharEuler(B.get('Bip01_L_Thigh'), root, sin(rag.t * 9) * .4 * k, 0, 0); applyCharEuler(B.get('Bip01_R_Thigh'), root, -sin(rag.t * 9) * .4 * k, 0, 0);
      } else fallPose(this, rag, parentGroup || root);
    } else if (state === 'punch') {
      const c = (st % 0.72) / 0.72;
      const hit = smooth(0.08, 0.28, c) * (1 - smooth(0.42, 0.75, c));
      applyCharEuler(B.get('Bip01_Spine1'), root, 0.08 * hit, 0.32 * hit - 0.14, 0);
      applyCharEuler(B.get('Bip01_R_UpperArm'), root, -lerp(0.65, 1.48, hit), 0, 0);
      applyCharEuler(B.get('Bip01_R_Forearm'),  root, -lerp(1.15, 0.06, hit), 0, 0);
      applyCharEuler(B.get('Bip01_L_UpperArm'), root, -0.82, -0.18, 0);
      applyCharEuler(B.get('Bip01_L_Forearm'),  root, -1.15, 0.3, 0);
    } else if (state === 'hit') {
      const a = exp(-st * 3.2) * min(1, st * 18);
      applyCharEuler(B.get('Bip01_Spine1'), root, -0.32 * a, 0.18 * a, 0.08 * a);
      applyCharEuler(B.get('Bip01_Head'),   root, -0.40 * a, 0.30 * a, 0);
      applyCharEuler(B.get('Bip01_L_UpperArm'), root, -0.45 * a, 0, 0.20 * a);
      applyCharEuler(B.get('Bip01_R_UpperArm'), root, -0.75 * a, 0, -0.22 * a);
      applyCharEuler(B.get('Bip01_L_Forearm'),  root, -0.55 * a, 0, 0);
      applyCharEuler(B.get('Bip01_R_Forearm'),  root, -0.65 * a, 0, 0);
    } else if (state === 'fall') {
      const u = min(1, st / 0.7);
      const fall = u * u;
      root.rotation.x = -fall * 1.5;
      root.position.y = fall * 0.08;
      applyCharEuler(B.get('Bip01_L_UpperArm'), root, -0.3 * fall, 0, 0.45 * fall);
      applyCharEuler(B.get('Bip01_R_UpperArm'), root, -0.2 * fall, 0, -0.40 * fall);
      applyCharEuler(B.get('Bip01_L_Thigh'), root, -0.22 * fall, 0, 0.10 * fall);
      applyCharEuler(B.get('Bip01_R_Thigh'), root, -0.14 * fall, 0, -0.12 * fall);
    } else if (state === 'garba') {
      const beat = t * 2.1;
      const u = beat - Math.floor(beat);
      const sway = sin(PI * beat);
      const turnPos = ((beat % 8) + 8) % 8;
      root.rotation.y = smooth(4, 7.6, turnPos) * PI * 2;
      const clap = Math.pow(sin(PI * u), 1.4);
      applyCharEuler(B.get('Bip01_Spine1'), root, 0.08, sway * 0.22, sway * 0.09);
      applyCharEuler(B.get('Bip01_L_UpperArm'), root, -0.90, -0.28 + clap * 0.20, 0);
      applyCharEuler(B.get('Bip01_L_Forearm'),  root, -0.95, -0.35 + clap * 0.25, 0);
      applyCharEuler(B.get('Bip01_R_UpperArm'), root, -0.90, 0.28 - clap * 0.20, 0);
      applyCharEuler(B.get('Bip01_R_Forearm'),  root, -0.95, 0.35 - clap * 0.25, 0);
      root.position.y += abs(sin(PI * beat)) * 0.035;
    }

    if (this.lodLevel < 2 && parentGroup) this.relax(stepDt, parentGroup, state === 'idle' && speed < .12 && !this.fid);
    if (parentGroup && this.lodLevel < 2 && (FREE.has(state) || state === 'fight' && !fight.clip)) this.strafe(stepDt, speed, parentGroup); else this.backing = false;
    if (parentGroup && this.lodLevel < 2 && FREE.has(state) || state === 'jump' && !motion && parentGroup) motion ||= this.derive(stepDt, speed, state, parentGroup);
    if (motion && parentGroup && this.lodLevel < 2) motionPose(this, stepDt, motion);
    if (this.limp && this.lodLevel < 2 && (state === 'walk' || state === 'run')) limpPose(this, speed);
    if (state === 'fight' && parentGroup) fightPose(this, fight, stepDt, parentGroup, speed);
    if (car) { carPose(this, car); if (car.sit > .98 && !car.fw[0] && !car.two && this.lodLevel < 2 && parentGroup) this.pedals(parentGroup); }
    if ((state === 'eat' || state === 'drinkchai') && this.reach && this.lodLevel < 2) this.feed(this.reach);
    // Toggle chai cup prop
    this.holdFood(state === 'eat' || state === 'drinkchai' ? prop : null, prog);
    this.holdPhone(state === 'film' && !moving && this.lodLevel < 2);

    // Head look-at (smooth gaze toward world-space `look` Vector3)
    let yaw = 0, pitch = 0;
    if (look && state !== 'fall' && state !== 'tumble' && state !== 'eat' && parentGroup) {
      parentGroup.updateWorldMatrix(true, false);
      const localLook = _vA.copy(look);
      parentGroup.worldToLocal(localLook);
      const head = B.get('Bip01_Head');
      if (head) {
        head.getWorldPosition(_vB);
        parentGroup.worldToLocal(_vB);
        localLook.sub(_vB);
        localLook.y -= 0.06;
        const ay = atan2(localLook.x, localLook.z);
        if (abs(ay) < 2.2) {
          yaw = clamp(ay, -0.95, 0.95);
          pitch = clamp(-atan2(localLook.y, sqrt(localLook.x * localLook.x + localLook.z * localLook.z)), -0.45, 0.45);
        }
      }
    }
    const kG = 1 - exp(-stepDt * 6);
    this.gazeYaw += (yaw - this.gazeYaw) * kG;
    this.gazePitch += (pitch - this.gazePitch) * kG;
    if (abs(this.gazeYaw) > 0.002 || abs(this.gazePitch) > 0.002) {
      applyCharEuler(B.get('Bip01_Neck'), root, this.gazePitch * 0.35, this.gazeYaw * 0.35, 0);
      applyCharEuler(B.get('Bip01_Head'), root, this.gazePitch * 0.50, this.gazeYaw * 0.50, 0);
    }

    // Subtle talking jaw + head nod (only when near!)
    if (this.lodLevel <= 1) {
      const isTalking = talking || state === 'talk';
      const jawBone = B.get('Bip01_MJaw');
      if (jawBone && this.jawRestQ) {
        const target = isTalking
          ? clamp(abs(sin(t * 10.5) * 0.7 + sin(t * 6.3 + 1) * 0.5) - 0.1) * 0.16
          : state === 'cheer' || state === 'laugh' ? 0.07 : state === 'eat' ? this.chew || 0 : 0;
        this.jaw += (target - this.jaw) * min(1, stepDt * 24);
        jawBone.quaternion.copy(this.jawRestQ);
        if (this.jaw > 0.003) applyCharEuler(jawBone, root, this.jaw, 0, 0);
      }
      if (isTalking && state !== 'talk') {
        applyCharEuler(B.get('Bip01_Head'), root, sin(t * 3.1) * 0.04, sin(t * 1.4) * 0.05, sin(t * 0.9) * 0.03);
      }
      if (this.lodLevel === 0) this.mimic(stepDt, isTalking, state === 'cheer' || state === 'laugh' ? 1 : state === 'dance' || state === 'wave' || state === 'garba' ? .7 : isTalking ? .25 : .08, t);
      // Subtle eye blink
      this.blinkT -= stepDt;
      if (this.blinkT < 0) { this.blinkT = 2.0 + Math.random() * 3.8; this.blink = 0.15; }
      let lid = 0;
      if (this.blink > 0) { this.blink -= stepDt; lid = sin(PI * clamp(1 - this.blink / 0.15)); }
      if (state === 'fall' && st > 0.4 || rag?.limp && !rag.up) lid = 1;
      const lidL = B.get('Bip01_LEyeBlinkTop'), lidR = B.get('Bip01_REyeBlinkTop');
      if (lidL && this.lidLRestQ) { lidL.quaternion.copy(this.lidLRestQ); if (lid > 0.01) applyCharEuler(lidL, root, lid * 0.35, 0, 0); }
      if (lidR && this.lidRRestQ) { lidR.quaternion.copy(this.lidRRestQ); if (lid > 0.01) applyCharEuler(lidR, root, lid * 0.35, 0, 0); }
    }

    // the person's own way of carrying themselves, and hands that are never held flat
    if (parentGroup && this.style && this.lodLevel < 2) carry(this, stepDt, this.style, parentGroup, (state === 'walk' || state === 'idle') && !talking && !car && !this.fid, speed);
    else if (this.prop) this.prop.visible = false;
    if (parentGroup && this.lodLevel === 0 && PLANT.has(state) && state !== 'eat' && state !== 'drinkchai') this.easeHands(stepDt, speed);

    // feet held to the ground, for those near enough to see them
    if (this.lodLevel === 0 && parentGroup && (car ? car.plant : PLANT.has(state) || state === 'fight') && !(motion?.air)) plant(this, stepDt, parentGroup, state === 'fight' ? .02 : motion?.crouch, state === 'fight' && (fight.clip || speed < .6)); else this.feet = null;

    if (this.locks && this.lodLevel === 0) { // trails behind, swings out of turns, settles with a small overshoot
      const p = this.locks.m.userData.sway, v = this.locks.v, h = min(stepDt, .033), fast = min(speed, 6);
      const x = clamp(-this.turn * .012, -.05, .05) + sin(t * 1.3 + this.fidT0) * .004, z = -fast * .011 + (fast > .3 ? abs(sin((this.phase || 0) * PI * 2)) * .018 : 0);
      v.x += ((x - p.x) * 70 - v.x * 7) * h; v.y += ((z - p.y) * 70 - v.y * 7) * h; p.x += v.x * h; p.y += v.y * h;
    }

    // Update cached headY for camera / face close-ups
    if (this.lodLevel === 0) this.updateHeadY(parentGroup);
  }

  // what the player's own controls tell the pose, worked out from how the body moves: other players, walkers, friends
  derive(dt, speed, state, group) {
    const M = this.der ||= { crouch: 0, air: 0, vy: 0, run: 0, lead: 1, head: 0, ice: 0, sprint: 0 }, y = group.position.y;
    M.air = state === 'jump' ? 1 : 0; M.vy = dt > 0 ? (y - (this.lastY ?? y)) / dt : 0; this.lastY = y;
    M.run = smooth(1.5, 4.5, speed); M.sprint = smooth(5, 7.2, speed); M.head = speed > .3 ? clamp(this.turn * .35, -1, 1) : 0;
    return M;
  }

  // finger bones of one hand with the bend each has in a closed fist
  fingers(side) {
    return (this._fl ||= {})[side] ||= [1, 2, 3, 4].flatMap((f) => [['', .75], ['1', 1.25], ['2', .8]].map(([s, a]) => [this.bones.get(`Bip01_${side}_Finger${f}${s}`), a * (.82 + f * .07)])).filter((q) => q[0]);
  }
  // bends one finger joint part way; release() puts it back before the clips are read again
  curl(bone, a) {
    this._fing ||= new Map(); if (!this._fing.has(bone)) this._fing.set(bone, bone.quaternion.clone());
    bone.quaternion.slerp(IQ[4].setFromAxisAngle(ZED, a), .8);
  }
  // closes a hand: 0 leaves it, about .24-.38 hangs relaxed with natural cascade & splay, 1 is a tight fist
  close(side, k) {
    this._fing ||= new Map(); const B = this.bones, keep = (b) => { if (!this._fing.has(b)) this._fing.set(b, b.quaternion.clone()); };
    const wF = min(1, k < 0.7 ? k * 1.65 : k * 2.4); // keep natural finger splay when relaxed, lock tight for fists
    for (let f = 1; f < 5; f++) {
      // anatomical cascade: index stays straighter, middle/ring/pinky curl progressively more
      const casc = lerp(0.70 + (f - 1) * 0.21, 0.94 + f * 0.03, clamp((k - 0.5) * 2, 0, 1));
      for (let j = 0; j < 3; j++) { const b = B.get(`Bip01_${side}_Finger${f}${j || ''}`); if (!b) continue; keep(b); b.quaternion.slerp(IQ[4].setFromAxisAngle(ZED, FIST[j] * k * casc), wF); }
    }
    const Q = this._tq ||= [new THREE.Quaternion(), new THREE.Quaternion()], X = this._tx ||= [new THREE.Vector3(), new THREE.Vector3()], sg = side === 'L' ? 1 : -1; Q[0].identity(); // the hand's own frame: x along the fingers, y out of the palm
    const tK = k < 0.7 ? k * 0.85 : k;
    for (let j = 0; j < 3; j++) { const b = B.get(`Bip01_${side}_Finger0${j || ''}`); if (!b) break; keep(b); const d = X[0].fromArray(THUMB[j]); d.z *= sg; Q[1].copy(Q[0]).multiply(b.quaternion); // where this joint points now, then turned towards where it should
      IQ[4].setFromUnitVectors(X[1].set(1, 0, 0).applyQuaternion(Q[1]), d.normalize()); IQ[4].slerp(IQ[5].identity(), 1 - tK); Q[1].premultiply(IQ[4]); b.quaternion.copy(Q[0].invert()).multiply(Q[1]); Q[0].copy(Q[1]); }
  }
  // relaxed fingers with natural slight splay & index-to-pinky cascade; a fist from the fight opens again slowly
  easeHands(dt, speed) { const k = .26 + .16 * smooth(1.8, 4.5, speed); this.fist = (this.fist ?? k) + (k - (this.fist ?? k)) * (1 - exp(-dt * 6)); for (const side of ['L', 'R']) if (!this._fing?.has(this.bones.get(`Bip01_${side}_Finger1`))) this.close(side, this.fist); }
  // turns a wrist so the fingers point along fwd with the thumb side towards up
  aim(side, fwd, up) {
    const H = this.bones.get(`Bip01_${side}_Hand`); if (!H) return; const g = this._am ||= { x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), m: new THREE.Matrix4() };
    g.z.copy(up).multiplyScalar(side === 'L' ? -1 : 1); g.x.copy(fwd).addScaledVector(g.z, -fwd.dot(g.z) / g.z.lengthSq()).normalize(); g.y.crossVectors(g.z, g.x).normalize(); g.z.crossVectors(g.x, g.y);
    H.parent.getWorldQuaternion(IQ[1]).invert(); H.quaternion.copy(IQ[1].multiply(IQ[4].setFromRotationMatrix(g.m.makeBasis(g.x, g.y, g.z)))); H.updateWorldMatrix(false, true);
  }

  strafe(dt, speed, group) {
    // strafing and backing off: the hips and legs turn to the way the body is really going, the chest stays facing front
    const x = group.position.x, z = group.position.z, dx = x - (this.lastX ?? x), dz = z - (this.lastZ ?? z), far = dx * dx + dz * dz; this.lastX = x; this.lastZ = z;
    let off = speed > .4 && far > 1e-6 && far < 1 ? atan2(sin(atan2(dx, dz) - group.rotation.y), cos(atan2(dx, dz) - group.rotation.y)) : 0;
    this.backing = abs(off) > 2.1; if (this.backing) off -= PI * Math.sign(off);
    this.warp = (this.warp || 0) + (clamp(off, -1.1, 1.1) - (this.warp || 0)) * (1 - exp(-dt * 8));
    if (abs(this.warp) > .03) { applyCharEuler(this.bones.get('Bip01_Pelvis'), this.root, 0, this.warp, 0); applyCharEuler(this.bones.get('Bip01_Spine1'), this.root, 0, -this.warp * .9, 0); }
  }

  // two-bone reach: puts the hand of one arm at world point T with the elbow hanging down and out
  ik(side, T, out, leg = 0) {
    const B = this.bones, U = B.get(`Bip01_${side}_${leg ? 'Thigh' : 'UpperArm'}`), F = B.get(`Bip01_${side}_${leg ? 'Calf' : 'Forearm'}`), H = B.get(`Bip01_${side}_${leg ? 'Foot' : 'Hand'}`); if (!U || !F || !H) return; U.updateWorldMatrix(true, true); const S = joint.at(U, IK[0]), E = joint.at(F, IK[1]), P = joint.at(H, IK[2]), a = S.distanceTo(E), b = E.distanceTo(P), D = IK[3].copy(T).sub(S), d = clamp(D.length(), abs(a - b) + .01, (a + b) * (leg ? .9995 : .995)); D.normalize(); const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), n = IK[4].copy(out).addScaledVector(D, -out.dot(D)).normalize(), E2 = IK[5].copy(S).addScaledVector(D, a * ca).addScaledVector(n, a * sqrt(1 - ca * ca)), T2 = IK[6].copy(S).addScaledVector(D, d);
    const turn = (bone, from, to) => { IQ[0].setFromUnitVectors(from.normalize(), to.normalize()); joint.turn(bone, IQ[1]); joint.turn(bone.parent, IQ[2]).invert(); bone.quaternion.copy(IQ[2].multiply(IQ[0]).multiply(IQ[1])); bone.updateWorldMatrix(false, true); };
    turn(U, E.sub(S), IK[7].copy(E2).sub(S)); joint.at(F, E); joint.at(H, P); turn(F, P.sub(E), IK[7].copy(T2).sub(E));
  }
  // feet on the pedals: legs stretched forward and always above the car's floor, however low the seat is
  pedals(seat) {
    const R = this.root, B = this.bones, V = this._pd ||= [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion()]; if (!B.get('Bip01_L_Foot')) return; R.updateWorldMatrix(true, true); const q = R.getWorldQuaternion(V[3]), sy = seat.position.y, base = seat.getWorldPosition(V[2]).y - sy, sole = max(.27, sy - .04) + .125; // how high the ankle sits above the road
    for (const [side, sg] of [['L', 1], ['R', -1]]) {
      const T = B.get(`Bip01_${side}_Thigh`), F = B.get(`Bip01_${side}_Foot`), C = B.get(`Bip01_${side}_Calf`); T.getWorldPosition(V[0]); C.getWorldPosition(V[1]); const a = V[0].distanceTo(V[1]); F.getWorldPosition(V[2]); const L = (a + V[1].distanceTo(V[2])) * (side === 'L' ? .9 : .93), y = clamp(V[0].y - base - sole, -.04, L * .8), z = sqrt(L * L - y * y);
      F.getWorldQuaternion(V[4]); V[1].set(sg * .05, -y, z).applyQuaternion(q).add(V[0]); V[2].set(sg * .12, 1, .15).applyQuaternion(q); this.ik(side, V[1], V[2], 1);
      F.parent.getWorldQuaternion(V[3]).invert(); F.quaternion.copy(V[3].multiply(V[4])); applyCharEuler(F, R, -.5, 0, 0); R.getWorldQuaternion(q);
    }
  }
  // closes a hand round a bar at world point P: fwd points away from the body, up along the bar towards the thumb
  grip(side, P, fwd, up, elbow, close = 1) {
    const B = this.bones, H = B.get(`Bip01_${side}_Hand`), g = this._gr ||= { x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), t: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), Z: new THREE.Vector3(0, 0, 1) }; if (!H) return;
    g.z.copy(up).multiplyScalar(side === 'L' ? -1 : 1).normalize(); g.x.copy(fwd).addScaledVector(g.z, -fwd.dot(g.z)).normalize(); g.y.crossVectors(g.z, g.x); this.ik(side, g.t.copy(P).addScaledVector(g.x, -.085).addScaledVector(g.y, -.03), elbow);
    H.parent.getWorldQuaternion(g.q).invert(); H.quaternion.copy(g.q.multiply(IQ[4].setFromRotationMatrix(g.m.makeBasis(g.x, g.y, g.z))));
    this._fing ||= new Map(); for (let f = 1; f < 5; f++) for (const [s, a] of [['', .75], ['1', 1.25], ['2', .8]]) { const b = B.get(`Bip01_${side}_Finger${f}${s}`); if (!b) continue; if (!this._fing.has(b)) this._fing.set(b, b.quaternion.clone()); b.quaternion.setFromAxisAngle(g.Z, a * close); } H.updateWorldMatrix(false, true);
  }
  release() { if (this._fing) { for (const [b, q] of this._fing) b.quaternion.copy(q); this._fing = null; } }
  feed({ m, bowl, kind }) {
    const R = this.root, hd = this.bones.get('Bip01_Head'); if (!hd) return; R.updateWorldMatrix(true, true); const q = R.getWorldQuaternion(IQ[3]), k = this.scale, at = (v, x, y, z) => v.set(x * k, y * k, z * k).applyQuaternion(q).add(this._mo), tall = kind === 'glass' || kind === 'cup' || kind === 'stick', low = kind === 'chai' ? -.075 : -.07; this._mo ||= new THREE.Vector3(); hd.getWorldPosition(this._mo); // from the head joint, in body directions
    const L = this._ft ||= [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e = m * m * (3 - 2 * m); at(L[0], -.1, -.3, .3); at(L[1], bowl ? -.085 : -.06, tall ? -.1 : low, bowl ? .2 : .175); L[0].lerp(L[1], e); L[2].set(-.55, -1, -.25).applyQuaternion(q); this.ik('R', L[0], L[2]); if (bowl) { at(L[3], .07, -.3, .27); L[2].set(.55, -1, -.25).applyQuaternion(q); this.ik('L', L[3], L[2]); }
    this.tip = tall && kind !== 'stick' || kind === 'chai' ? e : 0;
  }
  // whoever films has a phone: held flat between both hands, its lit screen towards the eyes
  holdPhone(on) {
    if (!on) { if (this.cell) this.cell.visible = false; return; } const B = this.bones, h = B.get('Bip01_Head'), [a, b, c, d] = this.cellB ||= ['R_Finger01', 'R_Finger11', 'L_Finger01', 'L_Finger11'].map((n) => B.get('Bip01_' + n)); if (!h || !a || !b || !c || !d) return;
    if (!this.cell) { const p = this.cell = new THREE.Group(); PHONE ||= [new THREE.BoxGeometry(.16, .076, .009), new THREE.PlaneGeometry(.148, .068).translate(0, 0, .0051), knitMat('#14151a', .35, false), Object.assign(knitMat('#0b0d10', .3, false), { emissive: new THREE.Color('#a9c8e8'), emissiveIntensity: .8 })]; p.add(new THREE.Mesh(PHONE[0], PHONE[2]), new THREE.Mesh(PHONE[1], PHONE[3])); this.root.add(p); }
    const R = this.root, at = (o, v) => R.worldToLocal(o.getWorldPosition(v)), r = at(a, IK[0]).add(at(b, IK[1])).multiplyScalar(.5), x = at(c, IK[2]).add(at(d, IK[3])).multiplyScalar(.5).sub(r), l = x.length(), p = this.cell; if (l < .01) return; x.divideScalar(l);
    p.visible = true; p.position.copy(r).addScaledVector(x, Math.min(l / 2, .085)); const z = at(h, IK[4]).sub(p.position); z.addScaledVector(x, -z.dot(x)).normalize(); p.quaternion.setFromRotationMatrix(PM.makeBasis(x, IK[5].crossVectors(z, x), z));
  }
  // food and drink in the hands; it shrinks bite by bite as `prog` goes from 0 to 1
  holdFood(kind, prog = 0) {
    if (this.food && this.food.kind !== kind) { for (const g of this.food.g) g.removeFromParent(); this.food = null; } if (!kind) return;
    if (!this.food) { const R = this.bones.get('Bip01_R_Hand'), L = this.bones.get('Bip01_L_Hand'); if (!R || !this.restWorldQ) return; const mk = (b, n) => { const o = new THREE.Group(); o.position.set(.085, 0, 0); b.add(o); return o; }, p = foodProp(kind), a = mk(R, 'Bip01_R_Hand'); a.add(p.right); const g = [a]; if (p.left && L) { const b = mk(L, 'Bip01_L_Hand'); b.add(p.left); g.push(b); } this.food = { kind, g, bite: p.bite, fill: p.fill }; }
    const f = this.food, q = this.root.getWorldQuaternion(IQ[3]); for (const g of f.g) { g.parent.getWorldQuaternion(IQ[4]).invert(); g.quaternion.copy(IQ[4]).multiply(q); if (this.tip) g.rotateX(-this.tip * .75); } if (f.bite) f.bite.scale.setScalar(Math.max(.25, 1 - Math.floor(prog * 5) / 5 * .8)); if (f.fill) f.fill.position.y = f.fill.userData.y0 * (1 - prog * .7);
  }

  dispose() {
    this.prop?.removeFromParent();
    this.locks?.m.dispose();
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.root.removeFromParent();
  }
}

// the newcomer's winter clothes, cut before the body is put together
const startTailor = LEAN || typeof Worker === 'undefined' ? null : () => new Worker(new URL('./winterwork.js', import.meta.url), { type: 'module' });
function ahead({ scene, meta }, look, seed) {
  const style = wardrobe(look, meta, seed), meshes = [], low = new Set();
  if (LITE && !style.hero) return null;
  scene.traverse(o => { if (o.isSkinnedMesh) { meshes.push(o); if ((o.name || o.parent?.name || '').includes('lod1')) low.add(o); } });
  return prepare([...meshes.filter(m => !low.has(m)), ...meshes.filter(m => low.has(m))], m => low.has(m), meta, style, LITE, startTailor);
}

export function attachRealisticAvatar(character, seed = 1) {
  const look = character.look;
  const id = pickAvatarId(look, seed);
  character._avatarId = id;
  character._avatarDisposed = false;
  character.walk = look.id || look.player || look.avatar ? null : walkStyle(look, seed, SZ.sno.value > .4 ? 1 : 0);
  character._avatarReady = (character._avatarFile = loadAvatar(id))
    .then(async (loaded) => {
      if (character._avatarDisposed) return null;
      // waiting for its clothes it is not drawn at all: the old stand-in figure would look like a cartoon
      const cut = ahead(loaded, look, seed);
      if (cut) { if (character.mesh) character.mesh.visible = false; await cut; if (character._avatarDisposed) return null; }
      const av = new RealisticAvatar(loaded, look, seed);
      // Sync current state & LOD level right away
      const curLod = character.group.userData.lod ?? 0;
      av.applyLod(curLod);
      // Remove procedural mesh and swap in realistic avatar (keep reference on character.mesh)
      if (character.mesh) character.mesh.removeFromParent();
      character.group.add(av.root);
      character._avatar = av;
      // Hook group.userData.lod so setLod() switches our real LOD0/LOD1 meshes
      let _lod = curLod;
      Object.defineProperty(character.group.userData, 'lod', {
        configurable: true,
        enumerable: true,
        get() { return _lod; },
        set(v) {
          _lod = v;
          if (character._avatar) character._avatar.applyLod(v);
        },
      });
      // Immediately evaluate first pose with last known args
      if (character._lastArgs) av.update(0.016, character._lastArgs, character.group);
      return av;
    })
    .catch((err) => {
      if (character._avatarDisposed) return null;
      if (!character.mesh) character.buildFallback?.();
      // Keep procedural figure visible if GLB loading fails
      if (character.mesh) character.mesh.visible = true;
      console.warn('avatars: fallback to procedural for', id, err?.message || err);
      return null;
    });
  return character._avatarReady;
}
