// Real cabins (public/models/cabins, credits in public/models/CREDITS.md). Every file has the driver's eye at 0,0,0, nose +z,
// with separate parts for the steering wheel, the instrument panel, the map screen and the mirror glass.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LEAN, leanModel, leanLoad } from './lean.js';

// file, instrument style, how much of the brown leather's colour to keep (nothing = as made), how much higher the eye sits
const CABIN = {
  sedan: ['acc20', 'honda'], oldsedan: ['e34', 'classic'], hatch: ['nano', 'small'], suv: ['f150', 'ford'], police: ['f150', 'ford'], pickup: ['f150', 'ford'],
  m3: ['f80', 'bmw'], m3c: ['f80', 'bmw'], m4c: ['m4c', 'bmw'], x5m: ['m4c', 'bmw'], m5: ['m5cs', 'bmwm'], rs6: ['a7b', 'audi'], gt63: ['gt63', 'amg'], g63: ['gt63', 'amg'], p911: ['taycan', 'porsche'], huracan: ['avent', 'lambo', , .1], gtr: ['gtr', 'nissan'], c7: ['c7', 'chevy'], ghost: ['ghost', 'rolls'],
  urus: ['avent', 'lambo'], r8: ['a7b', 'audi'], m2c: ['m4c', 'bmw'],
};
export const AMBIENT_PRESETS = [
  ['#2bd4ff', '#823bff', 'Ice Blue / M Violet'], ['#ff2838', '#e8eef5', 'Red / White'],
  ['#ff9824', '#c96f18', 'Amber / Bronze'], ['#1fe08a', '#24b8ff', 'Emerald / Ice'],
  ['#2488ff', '#18e0ff', 'Azure / Cyan'], ['#c058ff', '#3a7bff', 'Lilac / Blue'],
  ['#ffd9a0', '#ffb86a', 'Warm White'], ['#ff2f92', '#8a4bff', 'Magenta / Purple'],
  ['#ff1418', '#ff5a14', 'Red / Orange'], ['#dfeaff', '#9fc4ff', 'Polar White'],
];
const AMB_DEFAULT = { gt63: 1, g63: 1, m3: 0, m3c: 0, m4c: 0, x5m: 0, m5: 0, rs6: 4, p911: 2, huracan: 2, ghost: 6, c7: 8, gtr: 1, urus: 2, r8: 4, m2c: 0 };
export const defaultAmbientOf = id => AMB_DEFAULT[id] ?? 0;
export const cabinOf = car => CABIN[car.v.real?.name === 'oldsedan' ? 'oldsedan' : car.id] || null;

const loader = leanLoad(new GLTFLoader()).setMeshoptDecoder(MeshoptDecoder), got = new Map();
// The game keeps the last few cabins in memory; a cabin is a few hundred kilobytes.
export function cabin(name) {
  let e = got.get(name); if (e) return e;
  e = { t: null, bad: 0 }; got.set(name, e);
  e.p = loader.loadAsync(`models/cabins/${name}${LEAN ? '_m' : ''}.glb?v=10`).then(({ scene }) => { scene.updateMatrixWorld(true); leanModel(scene); return e.t = scene; }, () => { e.bad = 1; got.delete(name); return null; });
  return e;
}

const plain = (rough, metal, env, o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, envMapIntensity: env, side: THREE.DoubleSide, ...o });
// fine leather and plastic grain, worked out from the position so it needs no picture
const grain = m => {
  if (LEAN) return m;
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vCab;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCab = position * length(modelMatrix[0].xyz);');
    s.fragmentShader = `varying vec3 vCab;
float cbH(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cbN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(cbH(i),cbH(i+vec3(1,0,0)),f.x),mix(cbH(i+vec3(0,1,0)),cbH(i+vec3(1,1,0)),f.x),f.y),mix(mix(cbH(i+vec3(0,0,1)),cbH(i+vec3(1,0,1)),f.x),mix(cbH(i+vec3(0,1,1)),cbH(i+vec3(1,1,1)),f.x),f.y),f.z);}
` + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float far = clamp(1.6 - length(vViewPosition) * 1.1, 0., 1.); if (far > 0.) { float h = cbN(vCab * 620.) + .5 * cbN(vCab * 1500.); vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); vec3 gr = sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(dt) * normal - gr * .00022 * far); } }`);
  }; m.customProgramCacheKey = () => 'cab-grain'; return m;
};
// The glow of the ambient strips on the leather and plastic around them. Real lights would do the same, but every new light in
// the scene makes the graphics card rebuild all of the game's shaders, and the picture stands still for a second or two.
// Lamps 0 and 1 are the strips (dash/footwell and door), lamp 2 the roof light. uAU is "up" in the picture, so that
// the strips light what is level with them or below and hardly touch the roof lining and pillars.
export const AMB = { uAP: { value: [0, 1, 2].map(() => new THREE.Vector3(0, -9, 0)) }, uAC: { value: [0, 1, 2].map(() => new THREE.Color(0)) }, uAU: { value: new THREE.Vector3(0, 1, 0) } };
const lit = m => {
  const was = m.onBeforeCompile, key = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : ''; m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); s.uniforms.uAP = AMB.uAP; s.uniforms.uAC = AMB.uAC; s.uniforms.uAU = AMB.uAU;
    s.fragmentShader = 'uniform vec3 uAP[3], uAC[3], uAU;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
for (int i = 0; i < 3; i++) { vec3 L = uAP[i] + vViewPosition; float d = length(L), k = d / 1.9; k *= k; k = clamp(1. - k * k, 0., 1.); float low = i < 2 ? 1. - .94 * smoothstep(0., .24, -dot(L, uAU)) : 1.; reflectedLight.directDiffuse += uAC[i] * low * (k * k / max(pow(d, 1.6), .09)) * (.25 + .75 * max(dot(normal, L / d), 0.)) * diffuseColor.rgb * RECIPROCAL_PI; }`);
  }; m.customProgramCacheKey = () => key + '-amb3'; return m;
};
let M = null; const mats = () => M ||= { soft: lit(grain(plain(.7, 0, 1.1, { color: new THREE.Color(1.75, 1.75, 1.75) }))), gloss: lit(plain(.2, .1, 1.1, { color: new THREE.Color(1.4, 1.4, 1.4) })), metal: lit(plain(.28, .9, 1.3)) };
export const leather = () => { const { soft, metal } = mats(); return { soft, metal }; }; // for what is added to a cabin: same surface, same shader
const made = new Map(); // picture materials, one set per cabin and leather colour
function dress(name, m, grey) {
  const k = name + m.name + (grey ?? ''); let q = made.get(k); if (q) return q;
  q = m.clone(); q.vertexColors = true; q.color.multiplyScalar(1.6); q.envMapIntensity = 1; q.side = THREE.DoubleSide; if (q.map) q.map.anisotropy = LEAN ? 2 : 8;
  if (m.name.startsWith('emi')) { q.emissive = new THREE.Color('#fff'); q.emissiveMap = q.map; q.emissiveIntensity = .55; }
  if (grey !== undefined) { q.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ float mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), sat = (mx - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / (mx + .001); float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l * .32), smoothstep(.25, .5, sat) * ${(1 - grey).toFixed(2)}); }`); }; q.customProgramCacheKey = () => 'cab-grey' + grey; }
  lit(q); made.set(k, q); return q;
}

// after dark the dials and street lamps keep the cabin readable instead of black
export function cabinNight(n) { const k = 1 + n * 3.2; for (const m of [...Object.values(mats()), ...made.values()]) m.envMapIntensity = (m.userData.env ??= m.envMapIntensity) * k; }

// One ready cabin. scr(node, w, h) gives the material for a screen, mir the mirror glass, paint the car's colour.
export function fitCabin(t, name, grey, { scr, mir, paint }) {
  const g = new THREE.Group(), out = { group: g, wheel: null, lit: [], amb: [], amb2: [] }, ambM = new Map(), add = (o, to, off) => {
    const n = o.material.name, isAmb = n === 'amb' || n === 'amb2';
    // F-150 door trim blocks (tex_38) are bright orange wood grain; reuse soft charcoal cabin material (0 new shaders/draws).
    const darkDoor = name === 'f150' && n === 'tex_38';
    let mat = isAmb ? ambM.get(n) : n === 'paint' ? paint : darkDoor ? mats().soft : mats()[n] || dress(name, o.material, grey);
    if (isAmb && !mat) { const c = n === 'amb' ? AMBIENT_PRESETS[0][0] : AMBIENT_PRESETS[0][1]; mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(.2), emissive: c, emissiveIntensity: 1, roughness: .12, metalness: 0, toneMapped: false, side: THREE.DoubleSide }); ambM.set(n, mat); (n === 'amb' ? out.amb : out.amb2).push(mat); }
    let geo = o.geometry;
    if (darkDoor && geo.attributes.color && !geo.userData._darkDoor) {
      geo = geo.clone(); const C = geo.attributes.color, a = new Float32Array(C.count * C.itemSize);
      // Match the F-150 door panel's soft vertex color (~0.013 linear) so blocks blend in as dark charcoal trim.
      for (let i = 0; i < C.count; i++) { a[i * C.itemSize] = 0.013; a[i * C.itemSize + 1] = 0.013; a[i * C.itemSize + 2] = 0.014; if (C.itemSize === 4) a[i * 4 + 3] = 1; }
      geo.setAttribute('color', new THREE.BufferAttribute(a, C.itemSize)); geo.userData._darkDoor = 1;
    }
    // F-150 floating passenger sun-visor tip sticking horizontally past the A-pillar (soft + tex_27).
    if (name === 'f150' && (n === 'soft' || n === 'tex_27') && geo.index && !geo.userData._noVisorTip) {
      geo = geo.clone(); const P = geo.attributes.position, I = geo.index, keep = [], mw = o.matrixWorld.elements;
      const vx = i => mw[0] * P.getX(i) + mw[4] * P.getY(i) + mw[8] * P.getZ(i) + mw[12];
      const vy = i => mw[1] * P.getX(i) + mw[5] * P.getY(i) + mw[9] * P.getZ(i) + mw[13];
      const vz = i => mw[2] * P.getX(i) + mw[6] * P.getY(i) + mw[10] * P.getZ(i) + mw[14];
      for (let i = 0; i < I.count; i += 3) {
        const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2);
        const cx = (vx(a) + vx(b) + vx(c)) / 3, cy = (vy(a) + vy(b) + vy(c)) / 3, cz = (vz(a) + vz(b) + vz(c)) / 3;
        if (n === 'soft' && cx < -0.61 && cx > -0.97 && cy > 0.13 && cy < 0.185 && cz > 0.435 && cz < 0.505) continue;
        if (n === 'tex_27' && cx < -0.64 && cx > -0.96 && cy > 0.13 && cy < 0.18 && cz > 0.495) continue;
        keep.push(a, b, c);
      }
      if (keep.length !== I.count) geo.setIndex(keep);
      geo.userData._noVisorTip = 1;
    }
    const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); if (off) m.matrix.premultiply(new THREE.Matrix4().makeTranslation(-off[0], -off[1], -off[2]));
    m.userData.shared = m.userData.keep = 1; m.receiveShadow = !isAmb; to.add(m); if (n.startsWith('emi')) out.lit.push(m.material); return m;
  };
  t.traverse(o => {
    if (!o.isMesh) return; let q = o; while (q.parent && !/^(cabin|wheel|scr_\w+|mir_[clr])$/.test(q.name)) q = q.parent; const u = q.userData;
    if (q.name.startsWith('scr_') || q.name.startsWith('mir_')) { const m = add(o, g); m.userData.pane = 1; m.material = q.name.startsWith('scr_') ? scr(q.name.slice(4), u.w, u.h) : mir; if (q.name === 'mir_c') out.mirror = m.userData.mirror = 1; return; }
    if (q.name === 'wheel') { if (!out.wheel) { const w = out.wheel = new THREE.Group(); w.position.fromArray(u.c); w.userData = { ax: new THREE.Vector3(0, Math.sin(u.tilt), -Math.cos(u.tilt)), up: new THREE.Vector3(0, Math.cos(u.tilt), Math.sin(u.tilt)), r: u.r }; g.add(w); } add(o, out.wheel, u.c); return; }
    add(o, g);
  });
  return out;
}

// ---- live instruments. st is what the car is doing right now; nav(g, w, h) draws the same map as the round one on screen.
const F = '"DIN Alternate","Hind Vadodara","Baloo Bhai 2",sans-serif', TAU = Math.PI * 2, cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
function ring(g, x, y, r, v, max, step, o = {}) {
  const a0 = o.a0 ?? 2.36, a1 = o.a1 ?? 7.07, at = q => a0 + (a1 - a0) * q, col = o.col || '#f3f5f7', red = o.red ?? 1e9, nd = o.needle || '#ff4a2a';
  const bg = g.createRadialGradient(x, y, r * .1, x, y, r); bg.addColorStop(0, o.in || '#15181d'); bg.addColorStop(.82, '#0a0c0f'); bg.addColorStop(1, '#020304'); g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  if (o.rim) { const c = g.createLinearGradient(x, y - r, x, y + r); c.addColorStop(0, '#f2f4f6'); c.addColorStop(.5, '#6d747c'); c.addColorStop(1, '#d5d9dd'); g.strokeStyle = c; g.lineWidth = r * .045; g.beginPath(); g.arc(x, y, r * .975, 0, TAU); g.stroke(); }
  if (o.glow) { g.strokeStyle = o.glow; g.lineWidth = r * .07; g.globalAlpha = .9; g.beginPath(); g.arc(x, y, r * .9, a0, at(cl(v / max))); g.stroke(); g.globalAlpha = 1; }
  const n = Math.round(max / step), sub = o.sub || 5; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${r * (o.fs || .17)}px ${F}`; g.lineCap = 'butt';
  for (let i = 0; i <= n * sub; i++) { const big = i % sub === 0, a = at(i / (n * sub)), c = Math.cos(a), s = Math.sin(a), hot = i / sub * step >= red; g.strokeStyle = hot ? '#ff3b28' : big ? col : 'rgba(220,226,232,.55)'; g.lineWidth = r * (big ? .028 : .012); g.beginPath(); g.moveTo(x + c * r * .92, y + s * r * .92); g.lineTo(x + c * r * (big ? .78 : .85), y + s * r * (big ? .78 : .85)); g.stroke(); if (big && (n < 11 || i / sub % 2 === 0)) { g.fillStyle = hot ? '#ff6a55' : col; g.fillText(String(Math.round(i / sub * step)), x + c * r * .61, y + s * r * .61); } }
  if (o.label) { g.fillStyle = 'rgba(210,218,226,.75)'; g.font = `500 ${r * .12}px ${F}`; g.fillText(o.label, x, y + r * .36); }
  if (o.text !== undefined) { g.fillStyle = '#fff'; g.font = `600 ${r * .5}px ${F}`; g.fillText(o.text, x, y - r * .02); }
  if (o.noNeedle) return; const a = at(cl(v / max)), c = Math.cos(a), s = Math.sin(a), in0 = o.text !== undefined ? .5 : -.16; g.shadowColor = nd; g.shadowBlur = r * .08; g.strokeStyle = nd; g.lineWidth = r * .035; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + c * r * in0, y + s * r * in0); g.lineTo(x + c * r * .83, y + s * r * .83); g.stroke(); g.shadowBlur = 0;
  if (o.text === undefined) { const h = g.createRadialGradient(x - r * .03, y - r * .04, 0, x, y, r * .13); h.addColorStop(0, '#4a5058'); h.addColorStop(1, '#0d0f12'); g.fillStyle = h; g.beginPath(); g.arc(x, y, r * .13, 0, TAU); g.fill(); }
}
const words = (g, t, x, y, px, col = '#e9eef3', al = 'center', w = 600) => { g.fillStyle = col; g.font = `${w} ${px}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); };
function tells(g, x, y, s, st) { // blinkers, high beam, hand brake
  const on = st.t * 1.6 % 1 < .55, tri = (q, d) => { g.beginPath(); g.moveTo(q + d * s, y); g.lineTo(q, y - s * .8); g.lineTo(q, y - s * .32); g.lineTo(q - d * s * .8, y - s * .32); g.lineTo(q - d * s * .8, y + s * .32); g.lineTo(q, y + s * .32); g.lineTo(q, y + s * .8); g.fill(); };
  g.fillStyle = (st.ind < 0 || st.ind === 2) && on ? '#3fe06f' : 'rgba(120,130,140,.16)'; tri(x - s * 3.4, -1); g.fillStyle = (st.ind > 0) && on ? '#3fe06f' : 'rgba(120,130,140,.16)'; tri(x + s * 3.4, 1);
  g.fillStyle = st.night > .4 ? '#49a2ff' : 'rgba(120,130,140,.16)'; g.beginPath(); g.arc(x + s * .9, y, s * .55, 0, TAU); g.fill(); g.fillStyle = st.brake ? '#ff4a35' : 'rgba(120,130,140,.16)'; g.beginPath(); g.arc(x - s * .9, y, s * .55, 0, TAU); g.fill();
}
const topOf = (st, step) => Math.max(step * 6, Math.ceil(st.topKmh * 1.08 / step) * step);
export function instruments(kind, g, W, H, st, nav) {
  dials(kind, g, W, H, st, nav);
  if (!st.dm) return; // Sport and Sport+ colour the whole display
  g.globalCompositeOperation = 'screen'; g.fillStyle = st.dm > 1 ? 'rgba(150,16,10,.26)' : 'rgba(130,70,0,.2)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  words(g, String(st.dmName || '').toUpperCase(), W * .97, H * .075, H * .062, st.dm > 1 ? '#ff6a55' : '#ffb347', 'right', 800);
}
function brandDials(kind, g, W, H, st, nav) {
  const rpm = .8 + cl(st.rpm) * 6.6, sp = Math.round(st.kmh), temp = `${Math.round(st.temp)}°C`;
  if (kind === 'nissan') { // one big rev counter in the middle, small digital speed, boost on the right
    ring(g, W * .5, H * .53, H * .47, rpm, 8, 1, { red: 7, needle: '#ff6a1e', rim: 1, in: '#14161a', fs: .16, label: 'x1000 r/min' });
    ring(g, W * .14, H * .55, H * .3, st.kmh, topOf(st, 40), 40, { sub: 4, needle: '#ff6a1e', fs: .15, label: 'km/h' });
    words(g, String(sp), W * .83, H * .42, H * .26, '#fff', 'center', 700); words(g, 'km/h', W * .83, H * .59, H * .07, '#a9b2bb');
    words(g, st.gear, W * .5, H * .84, H * .14, '#ff9a3c', 'center', 800); words(g, temp, W * .76, H * .8, H * .08, '#dfe6ec'); words(g, st.odo, W * .91, H * .8, H * .055, '#97a2ad', 'center', 500); tells(g, W * .83, H * .93, H * .028, st); return;
  }
  if (kind === 'chevy') { // digital rev sweep across the top, big speed below
    const n = 32, lit = Math.round(cl(rpm / 8) * n);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), h = H * (.07 + .2 * u * u); g.fillStyle = i < lit ? (i > 27 ? '#ff3020' : i > 21 ? '#ffd21e' : '#f4f7fa') : 'rgba(120,135,150,.2)'; g.fillRect(W * .08 + u * W * .82, H * .36 - h, W * .019, h); }
    for (let i = 0; i <= 8; i++) words(g, String(i), W * (.09 + .82 * i / 8), H * .43, H * .065, i > 6 ? '#ff6a55' : '#aab4be');
    words(g, String(sp), W * .5, H * .66, H * .38, '#fff', 'center', 800); words(g, 'km/h', W * .5, H * .87, H * .07, '#a9b2bb');
    words(g, st.gear, W * .77, H * .66, H * .28, '#ffd21e', 'center', 800); nav(g, W * .03, H * .5, W * .24, H * .42);
    words(g, temp, W * .91, H * .62, H * .085, '#dfe6ec'); words(g, st.odo, W * .91, H * .76, H * .058, '#97a2ad', 'center', 500); tells(g, W * .77, H * .9, H * .03, st); return;
  }
  // rolls: two quiet silver-ringed dials and a power reserve in place of a rev counter
  g.fillStyle = '#07070a'; g.fillRect(0, 0, W, H);
  const o = { rim: 1, needle: '#e9e4d6', col: '#efe9da', in: '#1b1a1f', fs: .14 };
  ring(g, W * .2, H * .52, H * .45, st.kmh, topOf(st, 40), 40, { ...o, sub: 4, label: 'km/h' });
  const pr = 100 - cl(st.rpm) * 100; ring(g, W * .8, H * .52, H * .45, pr, 100, 20, { ...o, sub: 4, label: 'RESERVE' });
  words(g, String(sp), W * .5, H * .4, H * .24, '#f4efe2', 'center', 500); words(g, st.gear, W * .5, H * .62, H * .11, '#cdbf9a'); words(g, temp, W * .5, H * .76, H * .075, '#aaa393'); words(g, st.odo, W * .5, H * .12, H * .055, '#8d877a', 'center', 500); tells(g, W * .5, H * .91, H * .03, st);
}
function dials(kind, g, W, H, st, nav) {
  g.globalAlpha = 1; g.shadowBlur = 0; g.fillStyle = '#030405'; g.fillRect(0, 0, W, H); const rpm = .8 + cl(st.rpm) * 6.6, sp = Math.round(st.kmh), kmh = 'km/h', big = Math.min(H * .485, W * .245);
  if (kind === 'nissan' || kind === 'chevy' || kind === 'rolls') return brandDials(kind, g, W, H, st, nav);
  if (kind === 'bmwm') {
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#040914'); bg.addColorStop(.5, '#03050a'); bg.addColorStop(1, '#0c0518'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const bar = g.createLinearGradient(0, 0, W, 0); bar.addColorStop(0, '#2bd4ff'); bar.addColorStop(.5, '#1e42b0'); bar.addColorStop(1, '#e02430'); g.fillStyle = bar; g.fillRect(0, 0, W, H * .035);
    nav(g, W * .30, H * .09, W * .40, H * .72);
    const fL = g.createLinearGradient(W * .29, 0, W * .38, 0); fL.addColorStop(0, '#03060c'); fL.addColorStop(1, 'rgba(3,6,12,0)'); g.fillStyle = fL; g.fillRect(W * .29, H * .09, W * .10, H * .72);
    const fR = g.createLinearGradient(W * .71, 0, W * .62, 0); fR.addColorStop(0, '#090412'); fR.addColorStop(1, 'rgba(9,4,18,0)'); g.fillStyle = fR; g.fillRect(W * .61, H * .09, W * .10, H * .72);
    // M shift-light LEDs across top
    const sn = 14, lit = Math.round(cl((rpm - 2.5) / 5) * sn);
    for (let i = 0; i < sn; i++) { const mx = W * .31 + i * (W * .38 / sn); g.fillStyle = i < lit ? (i >= 10 ? '#ff2a2a' : i >= 6 ? '#ffb420' : '#2bd4ff') : 'rgba(90,110,140,.22)'; g.fillRect(mx, H * .055, W * .022, H * .028); }
    // Left arc: speed (angular BMW M Live Cockpit)
    const spMax = topOf(st, 40), sp01 = cl(st.kmh / spMax);
    const arc = (cx, cy, r, a0, a1, frac, c1, c2) => {
      g.strokeStyle = 'rgba(130,160,200,.18)'; g.lineWidth = H * .07; g.lineCap = 'butt'; g.beginPath(); g.arc(cx, cy, r, a0, a1, a1 < a0); g.stroke();
      const grad = g.createLinearGradient(cx - r, cy + r, cx + r, cy - r); grad.addColorStop(0, c1); grad.addColorStop(1, c2);
      g.strokeStyle = grad; g.lineWidth = H * .07; g.beginPath(); g.arc(cx, cy, r, a0, a0 + (a1 - a0) * frac, a1 < a0); g.stroke();
    };
    arc(W * .19, H * .56, H * .39, 2.38, 5.18, sp01, '#2bd4ff', '#6a5bff');
    arc(W * .81, H * .56, H * .39, 0.76, -2.04, cl(rpm / 8), '#2bd4ff', rpm > 6.6 ? '#ff2a2a' : '#9c40ff');
    // Speed ticks & big crisp numbers
    words(g, String(sp), W * .185, H * .53, H * .26, '#fff', 'center', 700);
    words(g, kmh, W * .185, H * .72, H * .075, '#8ad8ff', 'center', 600);
    // Right tachometer readout & bold M gear badge
    words(g, st.gear, W * .815, H * .49, H * .28, rpm > 6.5 ? '#ff5545' : '#e8f4ff', 'center', 800);
    words(g, `${rpm.toFixed(1)}k RPM`, W * .815, H * .72, H * .072, '#c8a8ff', 'center', 600);
    // M5 CS badge + M1/M2 indicators + temp + tells
    words(g, 'M5 CS', W * .5, H * .14, H * .068, '#d8b976', 'center', 800);
    g.fillStyle = 'rgba(220,30,38,.25)'; g.fillRect(W * .04, H * .84, W * .09, H * .1); words(g, 'M1', W * .085, H * .89, H * .06, '#ff6870', 'center', 700);
    g.fillStyle = 'rgba(220,30,38,.85)'; g.fillRect(W * .14, H * .84, W * .09, H * .1); words(g, 'M2', W * .185, H * .89, H * .06, '#fff', 'center', 700);
    words(g, `${Math.round(st.temp)}°C`, W * .86, H * .89, H * .072, '#9ec4e8', 'center', 600);
    words(g, st.odo, W * .72, H * .89, H * .058, '#7b8fa8', 'center', 500);
    tells(g, W * .5, H * .90, H * .032, st); return;
  }
  if (kind === 'amg') { // AMG Supersport look: big rev counter with the speed inside, map to the left, power and tells to the right
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b0d11'); bg.addColorStop(1, '#030405'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    nav(g, W * .03, H * .1, W * .27, H * .8); const f = g.createLinearGradient(W * .2, 0, W * .31, 0); f.addColorStop(0, 'rgba(5,6,8,0)'); f.addColorStop(1, '#07090c'); g.fillStyle = f; g.fillRect(W * .2, H * .08, W * .12, H * .84);
    ring(g, W * .5, H * .53, H * .47, rpm, 8, 1, { red: 6.8, needle: '#ff3b22', glow: rpm > 6.5 ? 'rgba(255,59,34,.9)' : 'rgba(255,196,40,.55)', text: '', fs: .15, in: '#1a1d22' });
    words(g, String(sp), W * .5, H * .5, H * .27, '#fff', 'center', 700); words(g, kmh, W * .5, H * .68, H * .075, '#a9b2bb'); words(g, st.gear, W * .5, H * .85, H * .13, '#ffd21e', 'center', 700);
    const bar = (y, t, v, c) => { words(g, t, W * .73, y - H * .085, H * .068, '#97a2ad', 'left', 500); g.fillStyle = 'rgba(150,165,180,.18)'; g.fillRect(W * .73, y - H * .02, W * .23, H * .045); g.fillStyle = c; g.fillRect(W * .73, y - H * .02, W * .23 * cl(v), H * .045); };
    words(g, 'AMG', W * .775, H * .17, H * .12, '#eef2f5', 'center', 800); bar(H * .4, 'POWER', st.rpm, '#ff5a2c'); bar(H * .62, 'BOOST', st.rpm * st.rpm * 1.1, '#ffd21e');
    words(g, `${Math.round(st.temp)}°C`, W * .73, H * .83, H * .085, '#dfe6ec', 'left'); words(g, st.odo, W * .96, H * .83, H * .062, '#97a2ad', 'right', 500); tells(g, W * .845, H * .94, H * .028, st); return;
  }
  if (kind === 'pod') { ring(g, W / 2, H / 2, Math.min(W, H) * .5, st.kmh, topOf(st, 40), 40, { sub: 4, needle: '#ff5a2c', in: '#20242a', text: String(sp), label: kmh, fs: .13 }); words(g, st.gear, W / 2, H * .8, H * .1, '#9fd0ff'); return; }
  if (kind === 'lambo') {
    const r = H * .62, x = W / 2, y = H * .66; ring(g, x, y, r, rpm, 9, 1, { a0: 3.35, a1: 6.08 + .0, red: 8, needle: '#ffd21e', glow: 'rgba(255,196,0,.22)', text: '', fs: .15 }); g.fillStyle = '#030405'; g.fillRect(0, H * .82, W, H); words(g, st.gear, x, H * .33, H * .2, '#ffd21e'); words(g, String(sp), x, H * .58, H * .34, '#fff', 'center', 700); words(g, kmh, x, H * .77, H * .09, '#a9b2bb');
    nav(g, W * .02, H * .24, W * .2, H * .5); words(g, `${Math.round(st.temp)}°C`, W * .88, H * .36, H * .11); words(g, 'STRADA', W * .88, H * .52, H * .1, '#ffd21e'); words(g, st.odo, W * .88, H * .67, H * .08, '#a9b2bb'); tells(g, x, H * .92, H * .035, st); return;
  }
  if (kind === 'audi') {
    nav(g, W * .27, 0, W * .46, H); const f = g.createLinearGradient(W * .25, 0, W * .36, 0); f.addColorStop(0, '#030405'); f.addColorStop(1, 'rgba(3,4,5,0)'); g.fillStyle = f; g.fillRect(W * .25, 0, W * .12, H); const e = g.createLinearGradient(W * .75, 0, W * .64, 0); e.addColorStop(0, '#030405'); e.addColorStop(1, 'rgba(3,4,5,0)'); g.fillStyle = e; g.fillRect(W * .63, 0, W * .12, H);
    ring(g, W * .16, H * .52, H * .46, rpm, 8, 1, { red: 7, text: st.gear, needle: '#ff3322', glow: 'rgba(255,60,40,.35)' }); ring(g, W * .84, H * .52, H * .46, st.kmh, topOf(st, 40), 40, { sub: 4, text: String(sp), needle: '#ff3322', glow: 'rgba(255,60,40,.35)', fs: .14 }); tells(g, W / 2, H * .08, H * .035, st); return;
  }
  if (kind === 'porsche') {
    nav(g, W * .64, H * .06, W * .2, H * .86); ring(g, W / 2, H * .5, H * .49, rpm, 8, 1, { red: 7.2, text: String(sp), label: kmh, needle: '#ff3a22', in: '#1b1e23' }); ring(g, W * .27, H * .52, H * .42, st.kmh, topOf(st, 50), 50, { sub: 5, needle: '#ff3a22', fs: .15 }); ring(g, W * .1, H * .54, H * .3, .66, 1, .25, { sub: 2, a0: 3.6, a1: 5.82, needle: '#ff3a22', fs: .001, label: 'FUEL' }); ring(g, W * .92, H * .54, H * .3, .45, 1, .25, { sub: 2, a0: 3.6, a1: 5.82, needle: '#ff3a22', fs: .001, label: '°C' });
    words(g, st.gear, W / 2, H * .85, H * .12, '#ffcf4a'); tells(g, W * .39, H * .93, H * .03, st); return;
  }
  const o = { bmw: { needle: '#ff5a22', col: '#fff', rim: 0, in: '#101317' }, ford: { needle: '#7fd4ff', col: '#eaf6ff', in: '#0d1a26', rim: 1 }, honda: { needle: '#ff3b2f', col: '#fff', in: '#13161a', rim: 1 }, small: { needle: '#ff8a1e', col: '#ffe9cf', in: '#1a1511' }, classic: { needle: '#ff7a1e', col: '#fff', in: '#0b0c0e' } }[kind] || {};
  const cx = kind === 'ford' ? .3 : .27, bg = kind === 'ford' ? big * .86 : big; ring(g, W * cx, H * .5, bg, st.kmh, topOf(st, 20), 20, { ...o, sub: 4, label: kmh, fs: .15 }); ring(g, W * (1 - cx), H * .5, bg, rpm, 8, 1, { ...o, red: 6.5, label: '1/min x1000' });
  const mid = W * .46 - big; words(g, st.gear, W / 2, H * .3, H * .2, kind === 'ford' ? '#8fd8ff' : '#fff'); words(g, String(sp), W / 2, H * .55, Math.min(H * .2, mid * 1.1), '#e9eef3'); words(g, `${Math.round(st.temp)}°C`, W / 2, H * .76, H * .085, '#aeb7c0'); tells(g, W / 2, H * .92, H * .032, st);
}

// Live OLED display built into the F1 steering wheel: gear, speed, revs, shift bar and telemetry.
export function paintF1Wheel(g, W, H, st) {
  const rpm = cl(st.rpm || 0), rpmK = (3.8 + rpm * 11.2).toFixed(1), sp = Math.round(st.kmh || 0), hot = rpm > .86, gear = String(st.gear ?? 'N');
  g.globalAlpha = 1; g.shadowBlur = 0; g.fillStyle = '#07090d'; g.fillRect(0, 0, W, H);
  // top rev bar matching the physical shift lights (green -> red -> blue)
  const n = 15, lit = Math.round(n * rpm), flash = rpm > .95 && (st.t * 14 % 2 < 1);
  const pw = (W * .92) / n, gap = W * .006;
  for (let i = 0; i < n; i++) {
    const col = i < 5 ? '#22e068' : i < 10 ? '#ff3028' : '#2ea8ff';
    g.fillStyle = (flash || i < lit) ? col : 'rgba(90,105,125,.18)';
    g.fillRect(W * .04 + i * pw, H * .04, pw - gap, H * .085);
  }
  // centre gear badge (bright, readable at a glance)
  g.fillStyle = hot ? '#360c0e' : '#101622';
  g.beginPath(); g.roundRect(W * .355, H * .17, W * .29, H * .62, H * .06); g.fill();
  g.strokeStyle = hot ? '#ff3a2d' : '#2f4566'; g.lineWidth = Math.max(2, H * .016); g.stroke();
  words(g, gear, W * .5, H * .49, H * .56, hot ? '#ff5c4a' : '#fff', 'center', 800);
  // left column: speed km/h
  words(g, 'KM/H', W * .175, H * .25, H * .09, '#7f93ad', 'center', 700);
  words(g, String(sp), W * .175, H * .50, H * .34, '#f2f7ff', 'center', 800);
  words(g, st.brake ? 'BRK' : 'DRS', W * .175, H * .75, H * .095, st.brake ? '#ff4433' : (sp > 200 ? '#24e070' : '#465870'), 'center', 800);
  // right column: RPM & temps
  words(g, 'RPM', W * .825, H * .25, H * .09, '#7f93ad', 'center', 700);
  words(g, rpmK, W * .825, H * .47, H * .24, hot ? '#ff9d3b' : '#2ea8ff', 'center', 800);
  words(g, 'x1000', W * .825, H * .62, H * .072, '#6f829a', 'center', 600);
  words(g, `${Math.round(88 + rpm * 18)}°C`, W * .825, H * .75, H * .09, '#d6dde6', 'center', 700);
  // bottom bar: team tag + charge/ERS bar
  g.fillStyle = '#0e141f'; g.fillRect(W * .04, H * .84, W * .92, H * .12);
  words(g, 'GCR-07', W * .07, H * .90, H * .08, '#f28a16', 'left', 800);
  const bx = W * .30, bw = W * .42, bh = H * .055, by = H * .872;
  g.fillStyle = 'rgba(130,150,180,.22)'; g.fillRect(bx, by, bw, bh);
  g.fillStyle = st.brake ? '#ff9824' : '#24e08a'; g.fillRect(bx, by, bw * cl(.25 + rpm * .72), bh);
  words(g, 'ERS', W * .75, H * .90, H * .072, '#8fa2ba', 'left', 700);
  words(g, st.brake ? 'CHG' : 'DEP', W * .93, H * .90, H * .072, st.brake ? '#ffb02e' : '#24e08a', 'right', 800);
}

// The map screen: the same live map as the round one, with the next turn and minutes left. Music lives in CarPlay (carplay.js).
export function navScreen(G, g, x, y, W, H, bare) {
  const a = G.miniArgs; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.translate(x, y); g.fillStyle = '#17283b'; g.fillRect(0, 0, W, H); if (a) G.map.drawNav(g, x, y, W, H, a);
  if (!bare) {
    const n = G.nav?.now?.(), en = G.set?.lang === 'en', u = Math.min(H / 256, W / 380), box = (bx, by, bw, bh, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(bx, by, bw, bh, 12 * u); g.fill(); };
    if (n) {
      box(10 * u, 10 * u, 176 * u, 84 * u, 'rgba(8,60,44,.94)'); g.save(); g.translate(46 * u, 52 * u); g.rotate(n.ang * Math.PI / 180); g.strokeStyle = '#fff'; g.lineWidth = 8 * u; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 22 * u); g.lineTo(0, -20 * u); g.moveTo(-14 * u, -6 * u); g.lineTo(0, -21 * u); g.lineTo(14 * u, -6 * u); g.stroke(); g.restore(); words(g, en ? n.d.en : n.d.gu, 82 * u, 38 * u, 34 * u, '#fff', 'left', 700); g.save(); g.beginPath(); g.rect(80 * u, 54 * u, 104 * u, 40 * u); g.clip(); words(g, n.name || (en ? n.say.en : n.say.gu), 82 * u, 72 * u, 20 * u, '#c9f2e0', 'left'); g.restore();
      const t = `${en ? n.mins.en : n.mins.gu} · ${en ? n.left.en : n.left.gu}`; g.font = `600 ${20 * u}px ${F}`; const w = g.measureText(t).width + 24 * u; box(W - w - 10 * u, H - 42 * u, w, 32 * u, 'rgba(10,18,28,.88)'); words(g, t, W - 22 * u, H - 25 * u, 20 * u, '#fff', 'right');
    }
  }
  g.restore();
}
