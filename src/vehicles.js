// Original procedural vehicles for Garam Chai, Thandu Regina. Forward = +Z, origin on ground at centre, metres.
// Public API preserved: VEHICLES, createVehicle(id, { color, seed }) -> { id, spec, group, wheels, setSteer, spin, setLights, setDamage, dispose }
import { LEAN } from './lean.js';
import { freeLod } from './lod.js';
import * as THREE from 'three';
import { spunWheel, rollWheel } from './spunwheel.js';
import { realCar, CABS, REAL } from './carmodels.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BODY_MAT, GLASS_MAT, lampMaterial, DEFAULT_COLOR, muteCarColor,
  HEAD, TAIL, INDL, INDR, BEACA, BEACB, MARK,
} from './vehicles-mats.js';
import { Atlas, Builder, wheelGeometry } from './vehicles-geom.js';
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
  group.name = 'vehicle:' + id;
  const uLamp = { value: [0.12, 0.12, 0, 0, 0, 0, 0.25] };
  const lampMat = lampMaterial({ uLamp });
  const state = { head: false, brake: false, indicator: 0, beacon: false };
  const update = () => {
    const t = performance.now() / 1000;
    const blink = (t * 2.6) % 2 < 1.2;
    const l = uLamp.value, ind = state.indicator;
    l[HEAD] = state.broke & 1 ? 0 : state.head ? 2.6 : 0.12;
    l[TAIL] = state.broke & 2 ? 0 : state.brake ? 3.2 : state.head ? 0.9 : 0.12;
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

  // Dents: metal gives way only where something hit it, with a few creases inside the dent. The rest of the car keeps its shape.
  let dents = [], scarred = 0;
  // Bending takes milliseconds for a whole car, so it is a job in slices: knead(until) works until that time and says when it is done.
  const shot = d => ({ D: dents.length || scarred ? dents.map(q => ({ ...q })) : [{ x: spec.width * .4, y: spec.height * .4, z: spec.length / 2, nx: -.5, nz: -.85, r: .45, k: d * .14 }], B: api?.hurt?.bonnet || 0 });
  // does any of it reach this part at all?
  const reached = (base, { D, B }, off) => { if (!base.boundingBox) base.computeBoundingBox(); const b = base.boundingBox, x0 = b.min.x + off.x, x1 = b.max.x + off.x, z0 = b.min.z + off.z, z1 = b.max.z + off.z; return B && z1 > spec.length * .17 || D.some(q => { if (!q.w) return x1 > q.x - q.r && x0 < q.x + q.r && z1 > q.z - q.r && z0 < q.z + q.r; const end = Math.abs(q.nz) > Math.abs(q.nx), sd = Math.sign(end ? q.z : q.x) || 1, zone = end ? .85 + q.k * 1.35 : .5; return (end ? spec.length : spec.width) / 2 - (sd > 0 ? end ? z1 : x1 : end ? -z0 : -x0) < zone; }); };
  const bend = (base, d, off = shell.position, shape = shot(d), sliced = 0) => {
    if (!reached(base, shape, off)) return sliced ? { g: base, knead: () => true } : base;
    const g = base.clone(), p = g.attributes.position, n = g.attributes.normal, { D, B } = shape; let i = 0;
    const knead = until => {
    for (; i < p.count; i++) {
      if (!(i & 255) && i && until && performance.now() > until) { i++; one(i - 1); return false; }
      one(i);
    }
    g.computeBoundingSphere(); return true; };
    const one = i => {
      const X = p.getX(i) + off.x, Y = p.getY(i) + off.y, Z = p.getZ(i) + off.z; let mx = 0, my = 0, mz = 0, ax = 0, ay = 0, az = 0;
      for (const q of D) {
        if (q.w) { // a hard blow pushes that whole face in, folds the metal behind it and leaves the rest of the car alone
          const end = Math.abs(q.nz) > Math.abs(q.nx), sd = Math.sign(end ? q.z : q.x) || 1, e = (end ? spec.length : spec.width) / 2 - sd * (end ? Z : X), zone = end ? .85 + q.k * 1.35 : .5; if (e >= zone) continue;
          const out = Math.abs(end ? X - q.x : Z - q.z) - q.w; if (out >= .55) continue; const o = out > 0 ? 1 - out / .55 : 1, lw = o * o * (3 - 2 * o), t = 1 - Math.max(0, e) / zone, up = Math.min(1, Math.max(0, (Y - spec.height * .36) / .14)), low = Math.max(.35, Math.min(1, Y / .3));
          const wr = Math.sin(X * 23 + Y * 11 + q.x * 5) * Math.sin(Y * 17 - Z * 13), m = q.k * Math.pow(t, 1.35) * lw * low * (1 + .2 * wr), fold = q.k * lw * Math.sin(Math.min(1, t * 1.15) * Math.PI);
          if (end) { mz -= sd * m; mx += Math.sign(X) * Math.min(1, Math.abs(X) / (spec.width * .3)) * fold * .13; } else { mx -= sd * m; mz += fold * .1 * wr; }
          my += fold * (up * .2 - (1 - up) * .05) * (1 + .35 * Math.sin(X * 8 + q.x * 3));
          const j = lw * t * Math.min(1, q.k * 3.2); ax += j * .55 * Math.sin(Z * 26 + Y * 9); ay += j * .7 * Math.sin((end ? Z : X) * 21 + X * 7); az += j * .55 * Math.sin(X * 19 - Y * 15); continue;
        }
        const a = (X - q.x) / q.r, b = (Y - q.y) / (q.r * .8), c = (Z - q.z) / q.r, l = a * a + b * b + c * c; if (l >= 1) continue;
        const f = (1 - l) * (1 - l), w = Math.sin(X * 21 + Y * 13 + q.x * 9) * Math.sin(Z * 19 - Y * 17), k = q.k * f * (1 + .22 * w), t = q.k / q.r * 2.6 * (1 - l) * (.8 + .5 * w);
        mx += q.nx * k; mz += q.nz * k; my -= k * .12; ax += a * -t; ay += b * -t; az += c * -t;
      }
      // the bonnet buckles: it folds up in a ridge half way along
      if (B) { const z0 = spec.length * .17, u = (Z - z0) / (spec.length * .5 - z0), top = Math.min(1, Math.max(0, (Y - spec.height * .4) / (spec.height * .1))); if (u > 0 && u < 1 && top && Y < spec.height * .8 && Math.abs(X) < spec.width * .47) { const tent = u < .55 ? u / .55 : (1 - u) / .45; my += B * .24 * tent * top * (1 + .25 * Math.sin(X * 9)); mz -= B * .07 * tent * top; } }
      if (!mx && !mz && !my) return; p.setXYZ(i, p.getX(i) + mx, p.getY(i) + my, p.getZ(i) + mz);
      if (n) { const a = n.getX(i) + ax, b = n.getY(i) + ay, c = n.getZ(i) + az, q = Math.hypot(a, b, c) || 1; n.setXYZ(i, a / q, b / q, c / q); }
    };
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
        const hub = w.g || w.obj, p = hub.position;
        const n = p.z < 0 ? 2 : 0, bent = this.hurt?.wheel[n + (p.x < 0 ? 1 : 0)] || 0, g = !up ? 0 : Math.abs(p.x) < .05 ? (up[n] + up[n + 1]) / 2 : up[n + (p.x < 0 ? 1 : 0)];
        // never further from where it was built to sit than its arch has room for
        const at = (w.h?.c.y ?? w.radius) + low;
        p.y = Math.max(at - .07, Math.min(at + .07, (((w.h?.c.y ?? w.radius) + lift + g + sp * p.z) / cp - sr * p.x) / cr));
        hub.rotation.set(-pitch, ((w.h?.front ?? w.front) ? rad : 0) + bent * .5, -roll + bent * (p.x < 0 ? -1 : 1), 'ZXY');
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
      if (v < 4.5) return 0; this.mark = null; if (real) real.stale = 1; const L = spec.length / 2, W = spec.width / 2, end = Math.abs(nz) > Math.abs(nx);
      const room = () => { if (dents.length > 7) dents.splice(Math.max(0, dents.findIndex(q => !q.w)), 1); };
      if (v > 6.5 && !spec.twoWheeler) {
        const face = end ? z > 0 ? 0 : 1 : x > 0 ? 2 : 3, thin = w < .35, most = end ? thin ? .72 : .62 : .32, k = Math.min(most, (v - 3.5) * (end ? .031 : .02) * (thin ? 1.3 : 1)), at = end ? Math.max(-W, Math.min(W, x)) : Math.max(-L, Math.min(L, z)), S = this.squash ||= [0, 0, 0, 0, 0, 0];
        let q = dents.find(q => q.w && q.face === face && Math.abs((end ? q.x : q.z) - at) < Math.max(.3, w * .6)); const was = q ? q.k : 0;
        if (q) { q.k = Math.min(most, Math.hypot(q.k, k)); q.w = Math.max(q.w, w); } else dents.push(q = { face, w, k, r: 0, y: 0, x: end ? at : W * Math.sign(x), z: end ? L * Math.sign(z) : at, nx: end ? 0 : -Math.sign(x), nz: end ? -Math.sign(z) : 0 });
        room(); if (w > W * .45) S[face] = Math.max(S[face], q.k * .9); if (face < 2) S[4 + face] = Math.max(S[4 + face], q.k * .9); return Math.max(0, q.k - was) * .9;
      }
      const y = spec.height * (.3 + Math.random() * .14), r = Math.min(.62, .26 + v * .02), near = dents.find(q => !q.w && Math.hypot(q.x - x, q.z - z) < .4);
      if (near) { near.k = Math.min(.2, near.k + (v - 4) * .006); near.r = Math.min(.7, Math.max(near.r, r)); } else { dents.push({ x: Math.max(-W, Math.min(W, x)), y, z: Math.max(-L, Math.min(L, z)), nx, nz, r, k: Math.min(.16, .02 + (v - 4) * .009) }); room(); }
      return 0;
    },
    // the state of the wreck in a short string for friends and for the garage, and back again
    scars() {
      if (this.mark) return this.mark; const H = this.hurt || NOHURT, c = v => Math.round(Math.max(0, Math.min(1, v)) * 35).toString(36), f = (v, a, b) => Math.round(Math.max(0, Math.min(1, (v - a) / (b - a))) * 1295).toString(36).padStart(2, '0');
      return this.mark = H.lamps.toString(36) + (H.glass & 15).toString(36) + c(H.bonnet) + c(H.eng) + c(H.pull / .28 + .5) + H.wheel.map(w => c(w / .24)).join('') + dents.slice().sort((a, b) => b.k - a.k).slice(0, 4).map(q => (q.w ? q.face + 1 : 0) + f(q.x, -2, 2) + f(q.y, 0, 3) + f(q.z, -7, 7) + f(Math.atan2(q.nx, q.nz), -3.1416, 3.1416) + f(q.w || q.r, 0, 3) + f(q.k, 0, 1)).join('');
    },
    scar(t, amount = .4) {
      dents = []; this.hurt = this.squash = this.mark = null; scarred = 0; if (typeof t !== 'string' || !/^[0-9a-z]{9}(?:[0-4][0-9a-z]{12}){0,4}$/.test(t)) return this.setDamage(0);
      const c = i => parseInt(t[i], 36) / 35, f = (i, a, b) => a + parseInt(t.slice(i, i + 2), 36) / 1295 * (b - a); scarred = 1;
      this.hurt = { lamps: parseInt(t[0], 36) & 3, glass: parseInt(t[1], 36) & 15, bonnet: c(2), eng: c(3), pull: Math.abs(c(4) - .5) < .02 ? 0 : (c(4) - .5) * .28, wheel: [5, 6, 7, 8].map(i => c(i) * .24) }; const S = this.squash = [0, 0, 0, 0, 0, 0];
      for (let i = 9; i < t.length; i += 13) { const face = +t[i] - 1, a = f(i + 7, -3.1416, 3.1416), q = { x: f(i + 1, -2, 2), y: f(i + 3, 0, 3), z: f(i + 5, -7, 7), nx: Math.sin(a), nz: Math.cos(a), r: 0, k: Math.min(.75, f(i + 11, 0, 1)) }; if (face >= 0) { q.face = face; q.w = f(i + 9, 0, 3) || .1; if (q.w > spec.width * .225) S[face] = Math.max(S[face], q.k * .9); if (face < 2) S[4 + face] = Math.max(S[4 + face], q.k * .9); } else q.r = f(i + 9, 0, 3) || .3; dents.push(q); }
      if (real) real.stale = 1; this.setDamage(Math.max(.05, amount));
    },
    setDamage(amount) {
      const d = Math.max(0, Math.min(1, amount)); if (!d) { dents = []; scarred = 0; this.hurt = this.squash = this.mark = null; } state.broke = this.hurt?.lamps || 0; if (real) { real.crazed = this.hurt?.glass || 0; real.set(state); }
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
