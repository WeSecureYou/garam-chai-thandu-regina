// Original procedural vehicles for Garam Chai, Thandu Regina. Forward = +Z, origin on ground at centre, metres.
// Public API preserved: VEHICLES, createVehicle(id, { color, seed }) -> { id, spec, group, wheels, setSteer, spin, setLights, setDamage, dispose }
import { LEAN } from './lean.js';
import { freeLod } from './lod.js';
import { Husk } from './husk.js';
import * as THREE from 'three';
import { spunWheel, rollWheel } from './spunwheel.js';
import { realCar, CABS, REAL } from './carmodels.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BODY_MAT, GLASS_MAT, lampMaterial, DEFAULT_COLOR, muteCarColor,
  HEAD, TAIL, INDL, INDR, BEACA, BEACB, MARK,
} from './vehicles-mats.js';
import { Atlas, Builder, wheelGeometry } from './vehicles-geom.js';
import { metal, bendOne, crush, add } from './crumple.js';
import { hatch, sedan, suv, police } from './vehicles-cars.js';
import { rickshaw, scooter, bike, chakdo, tempo } from './vehicles-indian.js';
import { m5, gt63, rs6, huracan, p911, g63 } from './vehicles-premium.js';
import { f1 } from './vehicles-f1.js';
import { truck, bus, citybus, plow } from './vehicles-heavy.js';

const V = (id, gu, en, length, width, height, wheelbase, mass, topSpeed, accel, grip, seats, horn, engine, weight, driver, extra) =>
  [id, { gu, en, length, width, height, wheelbase, mass, topSpeed, accel, grip, seats, horn, engine, weight, driver, ...extra }];

export const VEHICLES = Object.fromEntries([
  // topSpeed (m/s) / grip (lateral g) / accel (kept for the hp display) are real-world figures; the extra
  // fields drive the physics in Car.drive: pw power, tl launch traction, brk braking (g), eb engine braking,
  // sf steering grip factor (understeer when >1), rl body roll per g, dr: 1 rear-drive sport, 2 AWD sport.
  V('rickshaw', 'રિક્ષા', 'Auto rickshaw', 2.8, 1.42, 1.9, 2.02, 420, 18.06, 6.33, 0.66, 4, 'rickshaw', 'rickshaw', 22, { x: 0, y: 0.82, z: 0.36 }, { open: true, pw: 25.6, tl: .8, brk: .73, eb: .45, sf: 1.05, rl: .095 }),
  V('hatch', 'ટાટા નેનો', 'Tata Nano', 3.1, 1.6, 1.65, 2.27, 700, 29.17, 6.66, 0.79, 4, 'car', 'car', 12, { x: -0.34, y: 0.62, z: 0.12 }, { pw: 41.3, tl: .85, brk: .876, eb: .5, sf: 1, rl: .072 }),
  V('sedan', 'સિડાન', 'Sedan', 4.9, 1.86, 1.46, 2.83, 1450, 55.56, 7.06, 0.87, 5, 'car', 'car', 14, { x: 0.38, y: 0.46, z: 0.1 }, { pw: 56.6, tl: .85, brk: .998, eb: .6, sf: 1, rl: .058 }),
  V('suv', 'મોટી ગાડી', 'SUV', 5.05, 1.98, 1.78, 3, 2000, 51.39, 7.43, 0.79, 5, 'car', 'car', 12, { x: 0.4, y: 0.72, z: 0.12 }, { pw: 58.1, tl: .85, brk: .986, eb: .6, sf: 1.04, rl: .09 }),
  V('pickup', 'પિકઅપ ટ્રક', 'Pickup truck', 5.89, 2.03, 1.9, 3.7, 2200, 50, 6.14, 0.775, 3, 'car', 'diesel', 10, { x: 0.45, y: 1.15, z: -0.1 }, { pw: 64.6, tl: .82, brk: .95, eb: .7, sf: 1.05, rl: .09 }),
  V('scooter', 'સ્કૂટર', 'Scooter', 1.85, 0.72, 1.15, 1.3, 110, 25, 6.05, 0.68, 2, 'scooter', 'scooter', 14, { x: 0, y: 0.78, z: -0.22 }, { twoWheeler: true, open: true, pw: 24.4, tl: .85, brk: .822, eb: .25 }),
  V('bike', 'દૂધવાળાની બાઇક', 'Milk-run motorcycle', 2.05, 1.0, 1.15, 1.35, 140, 33.33, 9.12, 0.72, 2, 'scooter', 'bike', 10, { x: 0, y: 0.82, z: -0.14 }, { twoWheeler: true, open: true, pw: 48.2, tl: .85, brk: .822, eb: .25 }),
  V('chakdo', 'છકડો', 'Chakdo cargo three-wheeler', 3.5, 1.65, 1.35, 2.4, 650, 15.28, 5.22, 0.56, 6, 'scooter', 'diesel', 6, { x: 0, y: 0.98, z: 0.62 }, { open: true, pw: 12.9, tl: .8, brk: .704, eb: .5, sf: 1.06, rl: .07 }),
  V('tempo', 'ટેમ્પો', 'Small cargo pickup', 3.9, 1.62, 2.0, 2.2, 1100, 27.78, 5.7, 0.71, 2, 'car', 'diesel', 8, { x: -0.36, y: 1.05, z: 1.15 }, { pw: 20.2, tl: .8, brk: .839, eb: .9, sf: 1.05, rl: .095 }),
  V('truck', 'ટ્રક', 'Painted highway truck', 7.4, 2.6, 3.5, 4.15, 9000, 25, 3.71, 0.66, 3, 'truck', 'truck', 5, { x: -0.62, y: 1.72, z: 2.55 }, { pw: 18.3, tl: .8, brk: .646, eb: 1.1, sf: 1.06, rl: .14 }),
  V('bus', 'એસ.ટી. બસ', 'Intercity state bus', 9.8, 2.55, 3.45, 5.4, 9500, 26.39, 3.3, 0.64, 50, 'bus', 'bus', 3, { x: -0.7, y: 1.55, z: 3.9 }, { pw: 18, tl: .8, brk: .668, eb: 1, sf: 1.06, rl: .15 }),
  V('citybus', 'સિટી બસ', 'Regina city bus', 11.0, 2.6, 3.2, 6.0, 11000, 26.39, 3.07, 0.66, 40, 'bus', 'bus', 3, { x: 0.72, y: 1.3, z: 4.55 }, { pw: 16.9, tl: .8, brk: .68, eb: 1, sf: 1.06, rl: .135 }),
  V('police', 'પોલીસ ગાડી', 'Police SUV', 5.05, 1.98, 1.9, 3, 2100, 55.56, 8.41, 0.87, 5, 'police', 'car', 1, { x: 0.45, y: 0.85, z: 0.2 }, { pw: 70.3, tl: .9, brk: .998, eb: .6, sf: 1.02, rl: .075 }),
  V('m5', 'BMW M5 CS', 'BMW M5 CS', 5.00, 1.90, 1.47, 2.98, 1865, 84.72, 13.64, 1.0, 5, 'car', 'm5', 0, { x: 0.38, y: 0.42, z: 0.1 }, { lux: 1, price: 190000, yr: '2019 shape (F90)', pw: 192.7, tl: 1, brk: 1.16, eb: .9, sf: 1, rl: .034, dr: 2 }),
  V('m3', 'BMW M3 (E36)', 'BMW M3 (E36)', 4.43, 1.78, 1.32, 2.68, 1460, 69.44, 11.94, 0.98, 4, 'car', 'm5', 0, { x: 0.36, y: 0.36, z: 0.05 }, { lux: 1, price: 58000, pw: 77.2, tl: .86, brk: 1.066, eb: .75, sf: 1, rl: .038, dr: 1 }),
  V('m3c', 'BMW M3 કોમ્પિટિશન', 'BMW M3 Competition', 4.671, 1.88, 1.42, 2.81, 1655, 77.8, 12.9, 1.0, 5, 'car', 'm3c', 0, { x: 0.37, y: 0.4, z: 0 }, { lux: 1, price: 99000, pw: 128, tl: .9, brk: 1.12, eb: .85, sf: 1, rl: .034, dr: 1 }),
  V('m4c', 'BMW M4 કોમ્પિટિશન', 'BMW M4 Competition', 4.794, 1.89, 1.39, 2.86, 1775, 80.6, 13.6, 1.04, 4, 'car', 'm4c', 0, { x: 0.37, y: 0.4, z: 0 }, { lux: 1, price: 118000, pw: 145, tl: .96, brk: 1.15, eb: .85, sf: 1, rl: .032, dr: 2 }),
  V('x5m', 'BMW X5 M કોમ્પિટિશન', 'BMW X5 M Competition', 4.938, 2.0, 1.75, 2.97, 2310, 80.6, 12.8, .97, 5, 'car', 'm5', 0, { x: 0.4, y: 0.7, z: 0 }, { lux: 1, price: 159000, pw: 143, tl: .95, brk: 1.09, eb: .85, sf: 1.02, rl: .052, dr: 2 }),
  V('gt63', 'મર્સિડીઝ-AMG GT 63', 'Mercedes-AMG GT 63 S', 5.05, 1.95, 1.45, 2.98, 2100, 87.5, 14.28, 1.03, 4, 'car', 'gt63', 0, { x: 0.38, y: 0.4, z: 0.1 }, { lux: 1, price: 219000, pw: 162.5, tl: .98, brk: 1.16, eb: .9, sf: 1, rl: .032, dr: 2 }),
  V('g63', 'મર્સિડીઝ-AMG G 63', 'Mercedes-AMG G 63', 4.87, 1.98, 1.97, 2.89, 2560, 61.11, 11.62, 0.88, 5, 'car', 'g63', 0, { x: 0.4, y: 0.85, z: 0.1 }, { lux: 1, price: 239000, pw: 113.4, tl: .85, brk: 1.011, eb: .8, sf: 1.04, rl: .095 }),
  V('rs6', 'ઓડી RS 6', 'Audi RS 6 Avant', 4.995, 1.95, 1.48, 2.93, 2075, 77.78, 14.64, 1.03, 5, 'car', 'rs6', 0, { x: 0.38, y: 0.42, z: 0.1 }, { lux: 1, price: 155000, pw: 147.1, tl: .86, brk: 1.143, eb: .85, sf: 1.02, rl: .036, dr: 2 }),
  V('p911', 'પોર્શે 911 ટર્બો S', 'Porsche 911 Turbo S', 4.535, 1.9, 1.3, 2.45, 1640, 91.67, 16.26, 1.15, 4, 'car', 'p911', 0, { x: 0.36, y: 0.32, z: 0.05 }, { lux: 1, price: 269000, pw: 201.7, tl: 1, brk: 1.213, eb: .8, sf: 1, rl: .026, dr: 2 }),
  V('huracan', 'લેમ્બોર્ગિની હુરાકાન', 'Lamborghini Huracán', 4.46, 1.93, 1.17, 2.62, 1420, 90.28, 15.72, 1.16, 2, 'car', 'huracan', 0, { x: 0.36, y: 0.22, z: 0.1 }, { lux: 1, price: 329000, pw: 172.3, tl: 1, brk: 1.213, eb: .85, sf: 1, rl: .024, dr: 2 }),
  V('m2c', 'BMW M2 કોમ્પિટિશન', 'BMW M2 Competition', 4.468, 1.854, 1.41, 2.693, 1650, 78, 11.4, 1.05, 4, 'car', 'm3c', 0, { x: 0.37, y: 0.4, z: 0 }, { lux: 1, price: 79000, pw: 137, tl: .93, brk: 1.12, eb: .85, sf: 1, rl: .034, dr: 1 }),
  V('c7', 'શેવરોલે કૉર્વેટ C7', 'Chevrolet Corvette C7', 4.493, 1.877, 1.235, 2.71, 1530, 80.6, 11.6, 1.08, 2, 'car', 'gt63', 0, { x: 0.38, y: 0.4, z: 0 }, { lux: 1, price: 92000, pw: 152, tl: .88, brk: 1.17, eb: .9, sf: 1, rl: .028, dr: 1 }),
  V('gtr', 'નિસાન GT-R', 'Nissan GT-R (R35)', 4.71, 1.895, 1.37, 2.78, 1740, 87.5, 11.5, 1.1, 4, 'car', 'm4c', 0, { x: 0.38, y: 0.4, z: 0 }, { lux: 1, price: 145000, pw: 178, tl: 1, brk: 1.17, eb: .85, sf: 1, rl: .03, dr: 2 }),
  V('r8', 'ઓડી R8 V10', 'Audi R8 V10', 4.431, 1.904, 1.249, 2.65, 1620, 87.8, 11.5, 1.1, 2, 'car', 'huracan', 0, { x: 0.38, y: 0.4, z: 0 }, { lux: 1, price: 139000, pw: 170, tl: .96, brk: 1.18, eb: .85, sf: 1, rl: .027, dr: 2 }),
  V('urus', 'લેમ્બોર્ગિની ઉરુસ', 'Lamborghini Urus', 5.112, 2.016, 1.638, 3.003, 2200, 84.7, 10.7, 1.0, 5, 'car', 'rs6', 0, { x: 0.38, y: 0.4, z: 0 }, { lux: 1, price: 309000, pw: 147, tl: 1, brk: 1.15, eb: .85, sf: 1.01, rl: .045, dr: 2 }),
  V('ghost', 'રોલ્સ-રોયસ ઘોસ્ટ', 'Rolls-Royce Ghost', 5.546, 1.978, 1.571, 3.295, 2490, 69.4, 10.1, .88, 5, 'car', 'm5', 0, { x: 0.38, y: 0.4, z: 0 }, { lux: 1, price: 459000, pw: 112, tl: .92, brk: 1.03, eb: .7, sf: 1.04, rl: .062, dr: 2 }),
  V('f1', 'F1 રેસિંગ કાર', 'F1 race car', 5.5, 1.94, 1.05, 3.5, 800, 91.7, 18, 1.75, 1, 'car', 'huracan', 0, { x: 0, y: 0.2, z: -0.12 }, { track: 1, open: true, pw: 430, tl: .8, brk: 2.1, eb: 1.6, sf: 1, rl: .008, dr: 1 }),
  V('plow', 'બરફ ગાડી', 'Snow plow', 8.0, 3.2, 3.4, 4.1, 11000, 22.22, 2.77, 0.7, 2, 'truck', 'truck', 1, { x: 0.6, y: 1.9, z: 0.75 }, { pw: 16.1, tl: .85, brk: .626, eb: 1, sf: 1.05, rl: .11 }),
]);

for (const k in REAL) { const [x, y, z] = CABS[REAL[k].f[0]].eye; VEHICLES[k].driver = { x, y: y - .74, z: z - .12 }; } // sit where the real cabin has its seat
const BUILD = { rickshaw, hatch, sedan, suv, scooter, bike, chakdo, tempo, truck, bus, citybus, police, plow, pickup: suv, m3: m5, m3c: m5, m4c: m5, x5m: suv, m5, gt63, g63, rs6, p911, huracan, f1, m2c: m5, c7: huracan, gtr: rs6, r8: huracan, urus: suv, ghost: m5 };
const ATLAS = {
  f1: [512, 1],
  truck: [2048, 0.65], rickshaw: [1024, 0.68], bus: [1024, 0.78], citybus: [1024, 0.75],
  chakdo: [1024, 0.75], tempo: [1024, 0.72], plow: [1024, 0.78], police: [1024, 0.78],
  suv: [1024, 0.68], pickup: [1024, 0.68], m3: [512, 1], hatch: [512, 0.8], sedan: [512, 0.8], scooter: [512, 0.7], bike: [512, 0.7],
  m5: [512, 1], m3c: [512, 1], m4c: [512, 1], x5m: [512, 1], gt63: [512, 1], g63: [512, 1], rs6: [512, 1], p911: [512, 1], huracan: [512, 1], m2c: [512, 1], c7: [512, 1], gtr: [512, 1], r8: [512, 1], urus: [512, 1], ghost: [512, 1],
};

const atlases = new Map();
const templates = new Map();
const merge = (list) => (list.length ? mergeGeometries(list) : null);

function template(id, color, variant) {
  const key = `${id}|${color}|${variant}`;
  if (templates.has(key)) return templates.get(key);
  const akey = `${id}|${variant}`;
  let atlas = atlases.get(akey);
  if (!atlas) atlases.set(akey, (atlas = new Atlas(LEAN ? Math.round(ATLAS[id][0] * .62) : ATLAS[id][0], LEAN ? ATLAS[id][1] * .62 : ATLAS[id][1])));
  const b = new Builder(atlas);
  const info = BUILD[id](b, color, variant);
  const geo = {};
  for (const [k, v] of Object.entries(b.b)) geo[k] = merge(v);
  const t = { geo, info, atlas, akey, n: 0, at: 0, look: [id, color, variant] };
  templates.set(key, t);
  return t;
}

// Shapes are shared by every vehicle that looks the same. The ones no vehicle uses any more are kept for a while, then freed.
let tick = 0;
const IDLE = LEAN ? 14 : 45;
function release(t) {
  t.n--; t.at = ++tick;
  const idle = [...templates].filter(([, q]) => q.n < 1 && q.at);
  if (idle.length <= IDLE) return;
  idle.sort((a, b) => a[1].at - b[1].at);
  for (const [k, q] of idle.slice(0, idle.length - IDLE)) {
    templates.delete(k); for (const g of Object.values(q.geo)) if (g) freeLod(g);
    if ([...templates.values()].some(r => r.atlas === q.atlas)) continue;
    atlases.delete(q.akey); q.atlas.mat.dispose(); q.atlas.tex.dispose(); q.atlas.canvas.width = q.atlas.canvas.height = 1; // the painted picture goes with its last user
  }
}

// `quick`: take a look that has already been built, so a car turning up in traffic costs nothing
const NOHURT = { lamps: 0, glass: 0, bonnet: 0, eng: 0, pull: 0, wheel: [0, 0, 0, 0] };
export function createVehicle(id, { color, seed = 0, quick } = {}) {
  const spec = VEHICLES[id];
  if (!spec) throw new Error('unknown vehicle ' + id);
  const s = Math.abs(Math.floor(seed));
  const palette = DEFAULT_COLOR[id] || DEFAULT_COLOR[id === 'm3' ? 'm5' : 'suv'];
  const rawCol = color === undefined || color === null ? palette[s % palette.length] : new THREE.Color(color).getHex();
  const col = id === 'police' || id === 'rickshaw' || id === 'plow' || spec.lux || spec.track ? rawCol : muteCarColor(rawCol);
  let look = [id, col, LEAN && !spec.lux ? 0 : id === 'truck' || id === 'bus' ? s % 2 : s % 3];
  if (quick && !templates.has(look.join('|'))) { const L = [...templates.values()].filter(t => t.look[0] === id); if (L.length) { const t = L[s % L.length]; look = t.look; color = t.color; } }
  const tpl = template(...look), { geo, info, atlas } = tpl;
  tpl.n++; tpl.color ??= color;

  const group = new THREE.Group();
  group.name = 'vehicle:' + id; group.husk = new Husk(Math.hypot(spec.length / 2, spec.width / 2, spec.height) + 2);
  const uLamp = { value: [0.12, 0.12, 0, 0, 0, 0, 0.25] };
  const lampMat = lampMaterial({ uLamp });
  const state = { head: false, brake: false, indicator: 0, beacon: false };
  const update = () => {
    const t = performance.now() / 1000;
    const blink = (t * 2.6) % 2 < 1.2;
    const l = uLamp.value, ind = state.indicator;
    l[HEAD] = (state.broke & 5) === 5 ? 0 : state.head ? 2.6 : 0.12;
    l[TAIL] = (state.broke & 10) === 10 ? 0 : state.brake ? 3.2 : state.head ? 0.9 : 0.12;
    l[INDL] = blink && (ind === -1 || ind === 2) ? 3.0 : 0.1;
    l[INDR] = blink && (ind === 1 || ind === 2) ? 3.0 : 0.1;
    const f = (t * 8) % 8, on = (a) => (a ? (Math.floor(f) % 2 === 0 ? 2.5 : 0.55) : 0.1);
    l[BEACA] = state.beacon ? on(f < 4) : 0.1;
    l[BEACB] = state.beacon ? on(f >= 4) : 0.1;
    l[MARK] = state.head ? 2.0 : 0.25;
  };

  const shell = new THREE.Group(); group.add(shell); // built-in shape; hidden once the real one is in place
  const meshes = [];
  const mesh = (g, mat, parent, cast = true) => {
    const m = new THREE.Mesh(g, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    meshes.push({ m, base: g });
    return m;
  };
  if (geo.body) mesh(geo.body, BODY_MAT, shell);
  if (geo.art) mesh(geo.art, atlas.mat, shell, false);
  if (geo.glass) mesh(geo.glass, GLASS_MAT, shell, false).renderOrder = 2;
  if (geo.lamp) mesh(geo.lamp, lampMat, shell, false).onBeforeRender = update;

  const [fz, rz, radius, width, style, trackHalf] = info.wheels;
  const wheels = [];
  let fork = null, axis = null;
  if (info.fork) {
    const p = new THREE.Vector3(...info.fork);
    fork = new THREE.Group();
    fork.position.copy(p);
    shell.add(fork);
    axis = new THREE.Vector3(0, p.y - radius, p.z - fz).normalize();
    for (const [k, mat] of [['fork', BODY_MAT], ['forkLamp', lampMat]]) {
      if (geo[k]) {
        const m = mesh(geo[k], mat, fork, k === 'fork');
        m.position.copy(p).negate();
        if (k === 'forkLamp') m.onBeforeRender = update;
      }
    }
  }
  // a three-wheeler's handlebar turns about the column it sits on (or with the fork that carries it), and the driver's hands with it
  let bar = null, barAxis = null;
  if (info.bar) {
    if (geo.bar) {
      bar = new THREE.Group(); bar.position.set(...info.bar.at); shell.add(bar);
      mesh(geo.bar, BODY_MAT, bar, false).position.copy(bar.position).negate();
      barAxis = new THREE.Vector3(...info.bar.axis).normalize();
    }
    group.userData.bars = [...info.bar.grip, spec.driver.z, bar || fork];
  }
  const addWheel = (x, z, front) => {
    const side = x < 0 ? -1 : 1;
    const st = front && info.frontStyle ? info.frontStyle : style;
    const pivot = new THREE.Group();
    const host = front && fork ? fork : shell;
    pivot.position.set(x, radius, z);
    if (host === fork) pivot.position.sub(fork.position);
    const m = new THREE.Mesh(wheelGeometry(radius, width, st, side), BODY_MAT);
    m.castShadow = true;
    m.receiveShadow = true;
    pivot.add(m);
    host.add(pivot);
    const disc = spec.twoWheeler ? null : spunWheel(radius, width, side);
    if (disc) { disc.visible = false; pivot.add(disc); }
    wheels.push({ obj: pivot, radius, front, s: m, disc });
  };
  const fx = info.frontX ?? trackHalf;
  if (trackHalf === 0) {
    addWheel(0, fz, true);
    addWheel(0, rz, false);
  } else {
    if (info.single) addWheel(0, fz, true);
    else { addWheel(fx, fz, true); addWheel(-fx, fz, true); }
    addWheel(trackHalf, rz, false);
    addWheel(-trackHalf, rz, false);
  }

  // Dents: metal gives way only where something hit it (crumple.js). The rest of the car keeps its shape.
  let dents = [];
  // Bending takes milliseconds for a whole car, so it is a job in slices: knead(until) works until that time and says when it is done.
  const shot = () => metal(spec, CABS[real?.name]?.cowl, dents);
  const bend = (base, d, off = shell.position, M = shot(), sliced = 0) => {
    if (!base.boundingBox) base.computeBoundingBox(); const bb = base.boundingBox;
    if (!dents.length || !M.near(bb.min.x + off.x, bb.max.x + off.x, bb.min.z + off.z, bb.max.z + off.z)) return sliced ? { g: base, knead: () => true } : base;
    const g = base.clone(), p = g.attributes.position, n = g.attributes.normal, on = base.userData.lid, lid = on && on.length ? j => on[j] : () => on; let i = 0; g.userData = {};
    const hurt = base.userData.k === 'paint' ? new Float32Array(p.count) : null; if (hurt) g.setAttribute('aScar', new THREE.BufferAttribute(hurt, 1)); // where the paint is scratched off, for paintLook
    const one = j => { if (hurt) hurt[j] = M.scar(p.getX(j) + off.x, p.getY(j) + off.y, p.getZ(j) + off.z); bendOne(M, j, p, n, off.x, off.y, off.z, lid(j)); };
    const knead = until => { for (; i < p.count; i++) { if (!(i & 127) && i && until && performance.now() > until) { one(i++); return false; } one(i); } g.computeBoundingSphere(); return true; };
    if (sliced) return { g, knead }; knead(0); return g;
  };
  bend.shot = shot;
  const real = realCar(id, { col, seed: s, host: group, deform: bend, onReady: () => { shell.visible = false; if (api) api.fresh = 1; if (real.root.children[0]) real.root.children[0].onBeforeRender = () => real.update(); } });
  if (real) group.userData.onLod = l => real.show(Math.max(0, l));
  let damaged = [], api = null;
  return api = { color: color ?? tpl.color,
    id, spec, group, shell, real,
    wheels: wheels.map(({ obj, radius: r, front }) => ({ obj, radius: r, front })),
    // up: how high each wheel stands on its own bit of ground (front left, front right, rear left, rear right)
    setSteer(rad, pitch = 0, roll = 0, lift = 0, up = null, low = 0) {
      real?.steer(rad); real?.knead();
      if (fork) fork.quaternion.setFromAxisAngle(axis, rad);
      else for (const w of wheels) if (w.front) w.obj.rotation.y = rad;
      if (bar) bar.quaternion.setFromAxisAngle(barAxis, Math.max(-.36, Math.min(.36, rad * .7))); // short of the windscreen
      if (spec.twoWheeler) return;
      // Undo body X/Z rotation at each hub. Preserve lateral spacers, steering,
      // ride-height settings and the vertical motion of the whole car in a jump.
      const cp = Math.cos(pitch), cr = Math.cos(roll), sp = Math.sin(pitch), sr = Math.sin(roll);
      const hubs = real?.wheels.length ? real.wheels : wheels;
      for (const w of hubs) {
        const hub = w.g || w.obj, p = hub.position, o = fork && hub.parent === fork ? fork.position : null, baseZ = w.h ? w.h.c.z : (w.baseZ ??= p.z), z = o ? baseZ + o.z : baseZ; // the front wheel of a three-wheeler hangs in its fork and is measured from there
        const isFront = !o && (w.h?.front ?? w.front), n = z < 0 ? 2 : 0, bent = this.hurt?.wheel[n + (p.x < 0 ? 1 : 0)] || 0, g = !up ? 0 : Math.abs(p.x) < .05 ? (up[n] + up[n + 1]) / 2 : up[n + (p.x < 0 ? 1 : 0)];
        // Hard front hits shove the front wheels slightly back and crook them (purely visual, driven by squash[4] so physics & friends stay in sync).
        const fc = isFront ? Math.max(0, Math.min(1, ((this.squash?.[4] || 0) - .14) / .32)) : 0;
        const side = p.x < 0 ? -1 : 1, kick = isFront && fc > 0 ? fc * (w.h?.r ?? w.radius) * .14 : 0;
        const cTilt = fc * .055, tTilt = fc * .075;
        p.z = baseZ - kick;
        // never further from where it was built to sit than its arch has room for
        const at = (w.h?.c.y ?? w.radius) + low;
        p.y = Math.max(at - .07, Math.min(at + .07, (((w.h?.c.y ?? w.radius) + lift + g + sp * p.z) / cp - sr * p.x) / cr)) - (o ? o.y : 0);
        hub.rotation.set(-pitch, (isFront ? rad : 0) + (bent * .5 + tTilt * side), -roll + (bent + cTilt) * side, 'ZXY');
      }
    },
    spin(distance, dt = 1 / 60, rear = distance) {
      if (!(dt > 0)) return;
      real?.spin(distance, rear, dt);
      for (const w of wheels) {
        const d = w.front ? distance : rear;
        rollWheel(w, (w.s.rotation.x + d / w.radius) % (Math.PI * 2), d / dt);
      }
    },
    setLights(o = {}) {
      Object.assign(state, o); real?.set(state);
      update();
    },
    // a hit at x, z (seen from the car) pushing towards nx, nz with speed v on a stretch w metres to each side of it;
    // small bumps leave no mark. Returns how many metres of car are gone there.
    dent(x, z, nx, nz, v, w = .4) {
      if (v < 4.2) return 0; this.mark = null; const L = spec.length / 2, W = spec.width / 2, end = Math.abs(nz) > (Math.abs(z) > L - .5 ? .4 : Math.abs(nx)); // a corner of the nose is still the nose
      if (spec.twoWheeler) { const near = dents.find(q => Math.hypot(q.x - x, q.z - z) < .4), k = Math.min(.06, v * .003); if (near) near.k = Math.min(.09, add(near.k, k)); else if (dents.length < 4) dents.push({ x: Math.max(-W, Math.min(W, x)), y: spec.height * .4, z: Math.max(-L, Math.min(L, z)), nx, nz, r: .34, k }); if (real) real.stale = 1; return 0; }
      const face = end ? z > 0 ? 0 : 1 : x > 0 ? 2 : 3, thin = w < W * .45, k = crush(v, end, thin), at = end ? Math.max(-W, Math.min(W, x)) : Math.max(-L, Math.min(L, z)), S = this.squash ||= [0, 0, 0, 0, 0, 0];
      let q = dents.find(q => q.face === face && Math.abs((end ? q.x : q.z) - at) < Math.max(.45, w)); const was = q ? q.k : 0;
      if (q) { q.k = Math.min(end ? .55 : .19, add(q.k, k)); q.w = Math.max(q.w, w); } else { if (dents.length > 3) dents.splice(dents.reduce((m, d, i) => d.k < dents[m].k ? i : m, 0), 1); dents.push(q = { face, w, k, r: 0, y: 0, x: end ? at : W * Math.sign(x), z: end ? L * Math.sign(z) : at, nx: end ? 0 : -Math.sign(x), nz: end ? -Math.sign(z) : 0 }); }
      if (real) real.stale = 1; if (q.w > spec.width * .225) S[face] = Math.max(S[face], q.k * .9); if (face < 2) S[4 + face] = Math.max(S[4 + face], q.k * .9); return Math.max(0, q.k - was) * .9;
    },
    // the state of the wreck in a short string for friends and for the garage, and back again
    scars() {
      if (this.mark) return this.mark; const H = this.hurt || NOHURT, c = v => Math.round(Math.max(0, Math.min(1, v)) * 35).toString(36), f = (v, a, b) => Math.round(Math.max(0, Math.min(1, (v - a) / (b - a))) * 1295).toString(36).padStart(2, '0');
      return this.mark = H.lamps.toString(36) + (H.glass & 15).toString(36) + c(H.bonnet) + c(H.eng) + c(H.pull / .28 + .5) + H.wheel.map(w => c(w / .24)).join('') + dents.slice().sort((a, b) => b.k - a.k).slice(0, 4).map(q => (q.w ? q.face + 1 : 0) + f(q.x, -2, 2) + f(q.y, 0, 3) + f(q.z, -7, 7) + f(Math.atan2(q.nx, q.nz), -3.1416, 3.1416) + f(q.w || q.r, 0, 3) + f(q.k, 0, 1)).join('');
    },
    scar(t, amount = .4) {
      dents = []; this.hurt = this.squash = this.mark = null; if (typeof t !== 'string' || !/^[0-9a-z]{9}(?:[0-4][0-9a-z]{12}){0,4}$/.test(t)) return this.setDamage(0);
      const c = i => parseInt(t[i], 36) / 35, f = (i, a, b) => a + parseInt(t.slice(i, i + 2), 36) / 1295 * (b - a);
      this.hurt = { lamps: parseInt(t[0], 36) & 15, glass: parseInt(t[1], 36) & 15, bonnet: c(2), eng: c(3), pull: Math.abs(c(4) - .5) < .02 ? 0 : (c(4) - .5) * .28, wheel: [5, 6, 7, 8].map(i => c(i) * .24) }; const S = this.squash = [0, 0, 0, 0, 0, 0];
      for (let i = 9; i < t.length; i += 13) { const face = +t[i] - 1, a = f(i + 7, -3.1416, 3.1416), q = { x: f(i + 1, -2, 2), y: f(i + 3, 0, 3), z: f(i + 5, -7, 7), nx: Math.sin(a), nz: Math.cos(a), r: 0, k: Math.min(.55, f(i + 11, 0, 1)) }; if (face >= 0) { q.face = face; q.w = f(i + 9, 0, 3) || .1; if (q.w > spec.width * .225) S[face] = Math.max(S[face], q.k * .9); if (face < 2) S[4 + face] = Math.max(S[4 + face], q.k * .9); } else q.r = f(i + 9, 0, 3) || .3; dents.push(q); }
      if (real) real.stale = 1; this.setDamage(Math.max(.05, amount));
    },
    setDamage(amount) {
      const d = Math.max(0, Math.min(1, amount)); if (!d) { dents = []; this.hurt = this.squash = this.mark = null; } state.broke = this.hurt?.lamps || 0; if (real) { real.crazed = this.hurt?.glass || 0; real.set(state); }
      for (const g of damaged) g.dispose();
      damaged = [];
      real?.damage(d); if (real?.on) return;
      for (const { m, base } of meshes) {
        if (!d) { m.geometry = base; continue; }
        const g = bend(base, d, m.position);
        if (m.material === BODY_MAT) {
          const c = g.attributes.color, q = base.attributes.position;
          for (let i = 0; i < c.count; i++) {
            const x = q.getX(i), y = q.getY(i), z = q.getZ(i);
            const blot = Math.sin(x * 4.3 + y * 2.1) * Math.sin(z * 3.7 - y * 5.2) + 0.5 * Math.sin(x * 11 + z * 9);
            const k = 1 - d * 0.55 * Math.max(0, Math.min(1, blot * 1.4));
            c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
          }
        }
        damaged.push(g);
        m.geometry = g;
      }
    },
    dispose() {
      for (const g of damaged) g.dispose();
      if (this.glow) { this.glow.geometry.dispose(); this.glow.material.dispose(); this.glow = null; }
      for (const w of wheels) w.disc?.material.dispose();
      lampMat.dispose(); real?.dispose();
      group.removeFromParent();
      if (!this.freed) { this.freed = true; release(tpl); }
    },
  };
}
