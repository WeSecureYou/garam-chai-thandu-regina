// રાજા મોટર્સ — Raja Motors car dealership: outdoor lot on Albert Street, walk-in showroom, test drives, bargaining & loans.
import * as THREE from 'three';
import { Inside, OX, OZ } from './inside.js';
import { VEHICLES, createVehicle } from './vehicles.js';
import { PAINTS } from './tune.js';
import { Car, angd, clamp } from './actors.js';
import { X } from './lifeui.js';
import { money } from './life.js';
import { sampleEdge } from './world.js';
import { esc } from './hud.js';

const EXCLUDE = new Set(['f1', 'police', 'rickshaw', 'plow', 'citybus']);
const ORDER_DESK = ['huracan', 'p911', 'r8', 'gtr', 'c7', 'urus', 'ghost', 'm5', 'x5m', 'm3c', 'm4c', 'm2c', 'm3', 'sedan', 'hatch', 'suv', 'pickup', 'gt63', 'rs6', 'g63', 'bike', 'scooter', 'tempo', 'chakdo', 'truck', 'bus'];
const ORDER_MOB = ['huracan', 'gtr', 'c7', 'r8', 'urus', 'ghost', 'sedan', 'suv', 'p911', 'm5', 'x5m', 'm3c', 'm4c', 'm2c', 'm3', 'hatch', 'pickup', 'gt63', 'rs6', 'bike', 'g63', 'scooter', 'tempo', 'chakdo', 'truck', 'bus'];
const DEF_COL = {
  c7: '#a31219', gtr: '#5b6066', r8: '#e9ecee', urus: '#f0c312', ghost: '#0b0c0e',
  huracan: '#e5580e', p911: '#f0c312', m5: '#0f5a34', gt63: '#5b6066', m3c: '#14366e', m4c: '#1f6fb8', m2c: '#e9ecee', x5m: '#18325e', rs6: '#a31219', g63: '#0b0c0e',
  sedan: '#e9ecee', hatch: '#0a72c9', suv: '#0f5a34', bike: '#a31219', scooter: '#6ab01e', tempo: '#f0c312',
  chakdo: '#1b3f7a', truck: '#e5580e', bus: '#a31219',
};
const isTouch = () => matchMedia('(pointer:coarse)').matches;
const carPrice = v => v.price || Math.round((v.topSpeed * v.topSpeed * 3.4 + v.mass * .5) / 50) * 50;
const stockHp = id => { const v = VEHICLES[id]; return Math.round(v.mass * v.accel * v.topSpeed * .24 / 746); };
const topKmh = id => Math.round(VEHICLES[id].topSpeed * 3.6);
const paintEntry = hex => PAINTS.find(p => p[0] === hex) || PAINTS[0];
const loanRate = score => clamp(Math.round(14 - ((score || 640) - 500) * .02), 6, 18);
const loanQuote = (amt, score) => {
  const down = Math.round(amt * .2), principal = Math.max(0, amt - down), rate = loanRate(score);
  const interest = Math.round(principal * rate / 100), total = principal + interest, weekly = Math.ceil(total / 12);
  return { down, principal, rate, interest, total, weekly };
};
const fmtClock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

function buyableList(mobile) {
  const base = mobile ? ORDER_MOB : ORDER_DESK;
  const rest = Object.keys(VEHICLES).filter(k => !EXCLUDE.has(k) && !base.includes(k));
  return [...base.filter(k => VEHICLES[k] && !EXCLUDE.has(k)), ...rest];
}

function makeCanvasTex(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function signTex(G, id, col) {
  const v = VEHICLES[id], en = G.hud?.lang() === 'en';
  const title = en ? v.en : `${v.gu} · ${v.en}`;
  const p = paintEntry(col);
  return makeCanvasTex(512, 320, (g, w, h) => {
    g.fillStyle = '#0e1726'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffb02e'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#fff4e0'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 36px "Hind Vadodara","Baloo Bhai 2",sans-serif';
    const mw = w - 56, tw = g.measureText(title).width;
    g.save(); g.translate(w / 2, 72); if (tw > mw) g.scale(mw / tw, 1); g.fillText(title, 0, 0); g.restore();
    g.fillStyle = '#ffb02e'; g.font = '800 44px "Baloo Bhai 2","Hind Vadodara",sans-serif';
    g.fillText(money(carPrice(v)), w / 2, 148);
    g.fillStyle = '#bcd0e4'; g.font = '600 26px "Hind Vadodara",sans-serif';
    g.fillText(`${v.yr ? v.yr + ' · ' : ''}${stockHp(id)} hp · ${topKmh(id)} km/h`, w / 2, 214);
    g.fillStyle = p[0]; g.beginPath(); g.arc(w / 2 - 90, 268, 12, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#e5edf5'; g.font = '600 22px "Hind Vadodara",sans-serif';
    g.textAlign = 'left'; g.fillText(en ? p[2] : `${p[1]} · ${p[2]}`, w / 2 - 68, 269);
  });
}

function kioskTex(G, pageIdx, totalPages) {
  const en = G.hud?.lang() === 'en';
  return makeCanvasTex(512, 320, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0c1c32'); q.addColorStop(1, '#183254');
    g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5fd0ff'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#ffb02e'; g.textAlign = 'center'; g.font = '800 40px "Baloo Bhai 2","Hind Vadodara",sans-serif';
    g.fillText(en ? 'RAJA MOTORS' : 'રાજા મોટર્સ', w / 2, 84);
    g.fillStyle = '#fff4e0'; g.font = '600 28px "Hind Vadodara",sans-serif';
    g.fillText(en ? 'Swap Display Cars' : 'શોરૂમ કલેક્શન બદલો', w / 2, 152);
    g.fillStyle = '#7fe0b0'; g.font = '700 32px "Hind Vadodara",sans-serif';
    g.fillText(`${en ? 'Set' : 'સેટ'} ${pageIdx + 1} / ${totalPages}`, w / 2, 224);
  });
}

// Outdoor glass-front facade and two display cars, built on demand when near
function buildOutdoorFront(sh) {
  const g = new THREE.Group();
  g.position.set(sh.x, 0, sh.z);
  g.rotation.y = sh.yaw;
  const junk = [];
  const track = x => { junk.push(x); return x; };
  const addBox = (w, h, d, col, x, y, z, opt = {}) => {
    const geo = track(new THREE.BoxGeometry(w, h, d));
    const mat = track(new THREE.MeshStandardMaterial({ color: col, roughness: opt.r ?? .5, metalness: opt.m ?? .2, transparent: !!opt.op, opacity: opt.op ?? 1 }));
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = !opt.op; m.receiveShadow = true;
    g.add(m); return m;
  };
  // Concrete plinth + dark showroom pavilion shell
  addBox(14.2, .12, 11.4, '#c7ccd2', 0, 0, 1.4, { r: .75, m: .05 });
  addBox(13.6, 4.4, .4, '#1a2230', 0, .12, -3.6, { r: .6 });
  addBox(.35, 4.4, 5.8, '#1f2838', -6.65, .12, -.8, { r: .5 });
  addBox(.35, 4.4, 5.8, '#1f2838', 6.65, .12, -.8, { r: .5 });
  addBox(14.2, .35, 7.2, '#222c3c', 0, 4.35, -.4, { r: .4, m: .4 });

  // Warm illuminated interior backdrop visible behind glass
  const backTex = track(makeCanvasTex(512, 256, (c, w, h) => {
    const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff4dc'); q.addColorStop(.55, '#c9d4e0'); q.addColorStop(1, '#394659');
    c.fillStyle = q; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff9eb'; for (const x of [60, 200, 340]) c.fillRect(x, 18, 110, 12);
    c.fillStyle = '#152238'; c.fillRect(140, 110, 232, 42);
    c.fillStyle = '#ffb02e'; c.textAlign = 'center'; c.font = '700 22px "Hind Vadodara",sans-serif';
    c.fillText('રાજા મોટર્સ · RAJA MOTORS', w / 2, 138);
  }));
  const backPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(12.8, 3.9)),
    track(new THREE.MeshStandardMaterial({ map: backTex, emissive: '#fff', emissiveMap: backTex, emissiveIntensity: .85, roughness: .6 }))
  );
  backPlane.position.set(0, 2.2, -3.35); g.add(backPlane);

  // Glass front + mullions + sliding glass doorway
  addBox(12.9, 3.9, .08, '#9fd0e8', 0, .12, 2.05, { op: .34, r: .06, m: .3 });
  for (const x of [-6.4, -3.6, -1.1, 1.1, 3.6, 6.4]) addBox(.1, 4.1, .14, '#141920', x, .12, 2.06, { m: .6, r: .3 });
  addBox(2.2, .12, .18, '#ffb02e', 0, 2.65, 2.08, { m: .5, r: .25 });

  // Lit sign fascia above canopy
  const fTex = track(makeCanvasTex(1024, 192, (c, w, h) => {
    c.fillStyle = '#0e1b2e'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffb02e'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#ffb02e'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '800 66px "Baloo Bhai 2","Hind Vadodara",sans-serif';
    c.fillText('રાજા મોટર્સ  ·  RAJA MOTORS', w / 2, 74);
    c.fillStyle = '#fff4e0'; c.font = '600 30px "Hind Vadodara",sans-serif';
    c.fillText('NEW & LUXURY CARS · વડોદરાથી રેજાઈના', w / 2, 140);
  }));
  const signMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(11.2, 1.65)),
    track(new THREE.MeshStandardMaterial({ map: fTex, emissive: '#fff', emissiveMap: fTex, emissiveIntensity: 1.05, roughness: .4 }))
  );
  signMesh.position.set(0, 5.2, 2.85); g.add(signMesh);
  addBox(11.4, 1.75, .28, '#101824', 0, 4.32, 2.7, { m: .5, r: .3 });

  // Two outdoor display pads; display cars are added one per frame in update()
  const cars = [];
  const pending = [[-4.1, 'huracan', '#e5580e', .32], [4.1, 'p911', '#0a72c9', -.32]];
  for (const [cx] of pending) {
    const padGeo = track(new THREE.CylinderGeometry(2.5, 2.6, .08, 28));
    const padMat = track(new THREE.MeshStandardMaterial({ color: '#1b2636', roughness: .35, metalness: .3 }));
    const pad = new THREE.Mesh(padGeo, padMat); pad.position.set(cx, .16, 4.5); pad.receiveShadow = true; g.add(pad);
  }
  return { g, cars, junk, pending };
}

// Temporary marigold garland placed across the hood of a newly bought car
function buildGarland(spec) {
  const g = new THREE.Group();
  const z0 = spec.length * .44, y0 = spec.height * .46, w = spec.width * .38;
  const cols = ['#ff9800', '#ffd000', '#ff6d00', '#e53935', '#2e7d32'];
  const sGeo = new THREE.SphereGeometry(.055, 8, 6);
  const mats = cols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .5 }));
  for (let i = 0; i <= 14; i++) {
    const t = i / 14 * 2 - 1, sag = (1 - t * t) * .14;
    const m = new THREE.Mesh(sGeo, mats[i % mats.length]);
    m.position.set(t * w, y0 - sag, z0 + (1 - Math.abs(t)) * .08);
    g.add(m);
  }
  return { g, dispose() { g.removeFromParent(); sGeo.dispose(); for (const m of mats) m.dispose(); } };
}

// Walk-in showroom interior on OX, OZ
Inside.prototype.showroom = function (o) {
  o = o || {};
  const G = this.G, sh = G.showroom, mobile = isTouch();
  const w = mobile ? 25 : 29, d = mobile ? 17 : 24, h = 5.2;
  this.room(w, d, { wall: '#f1efe9', accent: '#122238', floor: 'tile', h, wins: [['w', 0, 4.4, 2.5], ['e', 0, 4.4, 2.5]] });
  // Polish the showroom tile floor
  const floor = this.g.children[0];
  if (floor?.material) { floor.material.roughness = .14; floor.material.metalness = .14; floor.material.envMapIntensity = 1.25; }
  this.panels(mobile ? 3 : 4, mobile ? 2 : 3, 20);
  this.start = [0, d / 2 - 1.6, Math.PI];

  // Back banner & Vadodara branding
  this.pic(9.4, 1.5, makeCanvasTex(1024, 180, (g, W, H) => {
    g.fillStyle = '#0e1b2e'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#ffb02e'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16);
    g.fillStyle = '#ffb02e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 68px "Baloo Bhai 2","Hind Vadodara",sans-serif';
    g.fillText('રાજા મોટર્સ  ·  RAJA MOTORS', W / 2, 68);
    g.fillStyle = '#fff4e0'; g.font = '600 30px "Hind Vadodara",sans-serif';
    g.fillText('વડોદરાનો વિશ્વાસ · Trusted Wheels in Regina', W / 2, 134);
  }), 0, 3.6, -d / 2 + .05, 0, .35);

  // Waiting lounge & plants
  this.sofa(-w / 2 + 2.4, d / 2 - 2.3, 0, '#1f4e5f');
  this.table(-w / 2 + 2.4, d / 2 - 3.9, 1.2, .65, '#b98455', .44);
  this.plant(-w / 2 + .8, d / 2 - .8, 1.3); this.plant(w / 2 - .8, d / 2 - .8, 1.3);
  this.plant(-w / 2 + .8, -d / 2 + .8, 1.4); this.plant(w / 2 - .8, -d / 2 + .8, 1.4);

  // Sales desk + friendly Vadodara salesperson Rajubhai
  const dx = w / 2 - 3.4, dz = d / 2 - 2.8;
  this.counter(dx, dz, 2.8, '#14263e', '#f4efe4');
  this.screen(.85, .52, makeCanvasTex(256, 160, (g, W, H) => {
    g.fillStyle = '#0e1d30'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffb02e'; g.textAlign = 'center'; g.font = '700 32px "Hind Vadodara",sans-serif';
    g.fillText('RAJA MOTORS', W / 2, 64);
    g.fillStyle = '#8fd0ff'; g.font = '600 22px "Hind Vadodara",sans-serif';
    g.fillText('0% - 7% Deal', W / 2, 114);
  }), dx + .55, 1.3, dz - .15, Math.PI);
  const seller = this.seller = this.person(dx, dz - .9, 0, { seed: 108, name: 'રાજુભાઈ' });
  this.spot(dx, dz + 1.1, 1.65, 'E', { gu: 'રાજુભાઈ સાથે વાત કરો', en: 'Talk to Rajubhai' }, () => sh?.sellerMenu(seller));

  // Digital screen kiosk to swap which cars are displayed
  const kx = 0, kz = -d / 2 + 1.35;
  this.box(2.5, 1.05, .55, this.mat('#1a2433', .35, .3), kx, 0, kz);
  this.hard(kx, kz, 2.5, .6);
  const list = buyableList(mobile), perPage = mobile ? 3 : 6, totalPages = Math.ceil(list.length / perPage);
  const kScr = this.screen(2.2, 1.3, kioskTex(G, sh ? sh.pageIdx % totalPages : 0, totalPages), kx, 1.85, kz + .28, 0);
  this.spot(kx, kz + 1.4, 1.8, 'E', { gu: 'કલેક્શન બદલો', en: 'Swap display cars' }, () => sh?.collectionMenu(this, kScr));

  // Build car platforms (3 on phones, 6 on desktop)
  const coords = mobile
    ? [[-7.6, -1.2], [0, -1.2], [7.6, -1.2]]
    : [[-8.6, -4.6], [0, -4.6], [8.6, -4.6], [-8.6, 3.8], [0, 3.8], [8.6, 3.8]];
  const M_BASE = this.mat('#1f2937', .25, .6), M_RING = this.mat('#ffb02e', .3, .2, 1.6), M_STAND = this.mat('#1c222b', .35, .5);
  const slots = this.slots = [];
  coords.forEach(([px, pz], idx) => {
    this.cyl(2.65, .14, M_BASE, px, 0, pz, 2.55, 28);
    this.cyl(2.68, .035, M_RING, px, .02, pz, 2.68, 28);
    this.lamp(px, 4.3, pz, '#fff3dc', 17, 11);
    this.hard(px, pz, 2.4, 2.4);
    const sx = px + 2.35, sz = pz + 2.15;
    this.cyl(.04, .98, M_STAND, sx, 0, sz, .04, 10);
    this.cyl(.18, .04, M_STAND, sx, 0, sz, .2, 12);
    const signGeo = new THREE.PlaneGeometry(1.12, .7);
    const signMat = new THREE.MeshStandardMaterial({ roughness: .4, emissive: '#fff', emissiveIntensity: .38 });
    const signMesh = new THREE.Mesh(signGeo, signMat);
    signMesh.position.set(sx, 1.06, sz);
    signMesh.rotation.set(-.38, -.35, 0, 'YXZ');
    this.g.add(signMesh);
    this.junk.push(signGeo, signMat);
    const turn = new THREE.Group();
    turn.position.set(px, .14, pz);
    turn.rotation.y = .45 + idx * .35;
    this.g.add(turn);
    const slot = { idx, px, pz, turn, signMesh, signMat, v: null, id: null, col: null, spot: null };
    slot.spot = {
      x: OX + px, z: OZ + pz, r: 3.7, k: 'E', gone: false,
      label: { gu: 'ગાડી જુઓ', en: 'Inspect car' },
      act: () => sh?.carMenu(slot, this),
    };
    this.st.push(slot.spot);
    slots.push(slot);
  });

  const mountCar = (slot, id, col) => {
    if (slot.v) { slot.v.dispose(); slot.v = null; }
    if (slot.signMat.map) { slot.signMat.map.dispose(); slot.signMat.map = null; }
    slot.id = id;
    if (!id) { slot.turn.visible = false; slot.signMesh.visible = false; slot.spot.gone = true; return; }
    slot.turn.visible = true; slot.signMesh.visible = true; slot.spot.gone = false;
    const chosen = sh ? sh.pickCol(id, col) : (col || PAINTS[0][0]);
    slot.col = chosen;
    const v = createVehicle(id, { color: chosen, seed: 7 });
    // Gently scale extra-long bus/truck on turntable so it never clips neighboring bays
    const fitScale = v.spec.length > 6.2 ? 6.2 / v.spec.length : 1;
    v.group.scale.setScalar(fitScale);
    v.setLights({ head: 1 });
    slot.turn.add(v.group);
    slot.v = v;
    const st = signTex(G, id, chosen);
    slot.signMat.map = st; slot.signMat.emissiveMap = st; slot.signMat.needsUpdate = true;
    const nm = VEHICLES[id];
    slot.spot.label = { gu: `${nm.gu} — જુઓ / ખરીદો`, en: `${nm.en} — inspect / buy` };
  };

  this.applySet = (pageIdx = sh?.pageIdx || 0, focusId = o.focusCar) => {
    const pages = totalPages;
    let p = ((pageIdx % pages) + pages) % pages;
    if (focusId && list.includes(focusId)) p = Math.floor(list.indexOf(focusId) / perPage);
    if (sh) sh.pageIdx = p;
    const slice = list.slice(p * perPage, p * perPage + perPage);
    slots.forEach((s, i) => mountCar(s, slice[i] || null));
    if (kScr.material.map) kScr.material.map.dispose();
    const kt = kioskTex(G, p, pages);
    kScr.material.map = kt; kScr.material.emissiveMap = kt; kScr.material.needsUpdate = true;
    G.idleF = 0;
  };
  this.mountSlot = (slot, col) => { mountCar(slot, slot.id, col); G.idleF = 0; };
  this.applySet(sh?.pageIdx || 0, o.focusCar);

  // Spin turntables & handle look-around inspection without disabling Inside.update spots
  const baseUpdate = Inside.prototype.update;
  this.update = function (dt) {
    baseUpdate.call(this, dt);
    const P = G.player;
    for (const s of slots) {
      if (!s.v) continue;
      const spd = this.inspect === s ? .52 : .22;
      s.turn.rotation.y += spd * dt;
    }
    if (this.inspect) {
      const s = this.inspect, d = Math.hypot(OX + s.px - P.x, OZ + s.pz - P.z);
      if (d > 4.6 || G.talk || G.paused) {
        if (d > 4.6) { this.inspect = null; G.hud.objective(); }
      } else {
        const v = VEHICLES[s.id];
        G.hud.objective(v, X('માઉસ/આંગળીથી આસપાસ જુઓ · E દબાવી વિકલ્પ ખોલો', 'Look around freely · press E for options'), `${stockHp(s.id)} hp · ${topKmh(s.id)} km/h · ${money(carPrice(v))}`);
      }
    }
  };

  this.end = () => {
    this.inspect = null;
    G.hud.objective();
    for (const s of slots) {
      if (s.v) { s.v.dispose(); s.v = null; }
      if (s.signMat.map) { s.signMat.map.dispose(); s.signMat.map = null; }
    }
    if (kScr.material.map) { kScr.material.map.dispose(); kScr.material.map = null; }
  };
};

export class Showroom {
  constructor(G) {
    this.G = G;
    this.picks = {};
    this.pageIdx = 0;
    this.tradePick = {};
    this.front = null;
    this.test = null;
    this.garland = null;
    this.t = 0;
    this.place();
  }

  loans() {
    const s = this.G.life.s;
    if (!Array.isArray(s.loans)) s.loans = [];
    return s.loans;
  }

  hasLoan(id) { return this.loans().some(q => q && q.id === id && q.rem > 0); }

  pickCol(id, col) {
    if (col && PAINTS.some(p => p[0] === col)) return this.picks[id] = col;
    if (this.picks[id] && PAINTS.some(p => p[0] === this.picks[id])) return this.picks[id];
    const d = DEF_COL[id];
    return this.picks[id] = PAINTS.some(p => p[0] === d) ? d : PAINTS[0][0];
  }

  place() {
    const G = this.G, M = G.M, edges = M.edges.filter(e => M.names[e.n] === 'Albert Street' && e.len > 14);
    let best = null;
    const tryPut = (r, road) => {
      for (const e of edges) {
        for (let s = 12; s <= e.len - 12; s += 10) {
          const pt = sampleEdge(e, s);
          if (pt.z < 600 || pt.z > 1500) continue;
          for (const sd of [1, -1]) {
            const nx = -pt.dz * sd, nz = pt.dx * sd;
            for (const off of [11.5, 13.5, 9.5]) {
              const dist = e.w / 2 + off, x = pt.x + nx * dist, z = pt.z + nz * dist;
              if (!G.clear(x, z, r, road)) continue;
              const score = Math.abs(pt.z - 1100);
              if (!best || score < best.score) best = { x, z, rx: pt.x, rz: pt.z, e, s, sd, nx, nz, pt, score };
            }
          }
        }
      }
    };
    tryPut(8.5, .8);
    if (!best) tryPut(6.5, .4);
    if (!best) {
      const fb = G.places.legislature || G.places.museum || { x: -395, z: 1100, rx: -414, rz: 1100 };
      this.x = fb.x; this.z = fb.z; this.yaw = -Math.PI / 2;
      this.door = { x: this.x - 3, z: this.z, yaw: this.yaw };
      this.road = { x: fb.rx ?? this.x - 14, z: fb.rz ?? this.z, yaw: 0 };
      return;
    }
    const { x, z, rx, rz, e, sd, nx, nz, pt } = best;
    const yaw = Math.atan2(rx - x, rz - z);
    this.x = x; this.z = z; this.yaw = yaw;
    this.door = { x: x + Math.sin(yaw) * 3.1, z: z + Math.cos(yaw) * 3.1, yaw };
    const lane = e.w / 2 - 2.2, dir = e.one ? 1 : sd;
    this.road = { x: rx + nx * lane, z: rz + nz * lane, yaw: Math.atan2(pt.dx * dir, pt.dz * dir) };
    G.zones.push([x, z, 10.5]);
    // Collider box for the outdoor building shell, leaving the front apron open
    const c = Math.cos(yaw), s = Math.sin(yaw), W = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    const P = [W(-6.8, -3.8), W(6.8, -3.8), W(6.8, 2.0), W(-6.8, 2.0)];
    for (let i = 0; i < 4; i++) G.walls.add(...P[i], ...P[(i + 1) % 4], 4.6);
  }

  blip() { return { x: this.door.x, z: this.door.z }; }

  freeFront() {
    const F = this.front; if (!F) return;
    this.G.scene.remove(F.g);
    for (const v of F.cars) v.dispose();
    for (const j of F.junk) j.dispose?.();
    this.front = null;
  }

  update(dt) {
    const G = this.G, P = G.player, F = G.focus;
    if ((this.t -= dt) < 0) {
      this.t = .4;
      const d = Math.hypot(this.x - F.x, this.z - F.z);
      if (d < 230 && !this.front && !G.inside) { this.front = buildOutdoorFront(this); G.scene.add(this.front.g); }
      else if ((d > 270 || G.inside) && this.front) this.freeFront();
    }
    if (this.front?.pending?.length) {
      const [cx, id, col, yaw] = this.front.pending.shift();
      const v = createVehicle(id, { color: col, seed: 7 });
      v.group.position.set(cx, .2, 4.5); v.group.rotation.y = yaw; v.setLights({ head: 1 });
      this.front.g.add(v.group); this.front.cars.push(v);
    }
    this.tickGarland(dt);
    if (this.test) this.tickTest(dt);
    if (!G.inside && !G.act && !G.talk && !P.car && !P.ride && !this.test) {
      if (Math.hypot(this.door.x - P.x, this.door.z - P.z) < 3.4) {
        G.hud.hint('E', { gu: 'રાજા મોટર્સમાં જાવ', en: 'Enter Raja Motors' });
        G.act = () => G.enter('showroom', { name: 'Raja Motors', door: this.door });
      }
    }
  }

  // ----- Indoor menus (car inspect, paint, engine, bargain, buy)
  carMenu(slot, I) {
    const G = this.G, id = slot.id, v = VEHICLES[id], col = this.pickCol(id, slot.col);
    const owned = G.life.s.cars.includes(id), p = paintEntry(col);
    const sub = `${v.yr ? v.yr + ' · ' : ''}${stockHp(id)} hp · ${topKmh(id)} km/h · ${money(carPrice(v))} · ${G.hud.lang() === 'en' ? p[2] : p[1]}`;
    const rows = [
      { t: X('આસપાસ જુઓ', 'Look around it'), d: X('નજીકથી ચારે બાજુ ફેરવી જુઓ', 'Orbit and inspect the car up close'), on: () => { I.inspect = slot; G.play(); } },
      { t: X('એન્જિનનો અવાજ સાંભળો', 'Hear its engine'), d: X('સાચો એન્જિન અવાજ', 'Rev the engine'), stay: true, on: () => G.tune.rev(id) },
      { t: X('રંગ પસંદ કરો', 'Choose paint colour'), d: X(p[1], p[2]), on: () => this.paintMenu(slot, I) },
      { t: X('ટેસ્ટ ડ્રાઇવ (૯૦ સેકન્ડ)', 'Test drive (90 seconds)'), d: X('અલબર્ટ સ્ટ્રીટ પર ચલાવી જુઓ', 'Take it out onto Albert Street'), on: () => this.startTest(id, col) },
      owned
        ? { t: X('આ ગાડી તારી પાસે છે', 'You already own this model'), d: X('બીજી ગાડી જો, અથવા ગેરેજમાંથી લાવ', 'Pick another model or call it from SGI'), off: true, on: () => {} }
        : { k: 'hot', t: X('રાજુભાઈ સાથે ભાવ-તાલ અને ખરીદી', 'Bargain & buy with Rajubhai'), r: money(carPrice(v)), on: () => { G.play(); this.bargain(id, col, I); } },
    ];
    G.lifeui.menu(v, sub, rows);
  }

  paintMenu(slot, I) {
    const G = this.G, id = slot.id, v = VEHICLES[id];
    let cur = this.pickCol(id, slot.col);
    const pObj = paintEntry(cur);
    const card = G.hud.card({
      title: X('રંગ પસંદ કરો', 'Choose paint colour'),
      sub: `${G.hud.lang() === 'en' ? v.en : v.gu} · <b id="sh-pn">${G.hud.lang() === 'en' ? pObj[2] : pObj[1]}</b>`,
      body: `<div class="sws">${PAINTS.map(([c, gu, en]) => `<button data-c="${c}" class="${c === cur ? 'on' : ''}" style="background:${c};${c === cur ? 'outline:2.5px solid var(--cream);outline-offset:2px;' : ''}" aria-label="${en}">${c === cur ? '✓' : ''}</button>`).join('')}</div><button class="cta">${G.lifeui.b(X('પાછા જાવ', 'Back to car'))}</button>`,
    });
    if (innerWidth > 820) card.style.justifySelf = 'end';
    card.addEventListener('click', e => {
      const b = e.target.closest('.sws button');
      if (b) {
        cur = b.dataset.c;
        this.picks[id] = cur;
        I.mountSlot(slot, cur);
        const np = paintEntry(cur);
        card.querySelector('#sh-pn').textContent = G.hud.lang() === 'en' ? np[2] : np[1];
        for (const q of card.querySelectorAll('.sws button')) {
          const on = q === b;
          q.classList.toggle('on', on);
          q.style.outline = on ? '2.5px solid var(--cream)' : '';
          q.style.outlineOffset = on ? '2px' : '';
          q.textContent = on ? '✓' : '';
        }
        G.sfx('coin');
        G.idleF = 0;
        return;
      }
      if (e.target.closest('.cta')) { G.hud.close(); this.carMenu(slot, I); }
    });
  }

  collectionMenu(I) {
    const G = this.G, mobile = isTouch(), list = buyableList(mobile), perPage = mobile ? 3 : 6, total = Math.ceil(list.length / perPage);
    const rows = [];
    for (let p = 0; p < total; p++) {
      const slice = list.slice(p * perPage, p * perPage + perPage);
      const names = slice.map(k => G.hud.lang() === 'en' ? VEHICLES[k].en : VEHICLES[k].gu).join(', ');
      rows.push({
        k: p === this.pageIdx ? 'hot' : '',
        t: X(`સેટ ${p + 1} / ${total}`, `Display set ${p + 1} of ${total}`),
        d: names,
        r: p === this.pageIdx ? '✓' : '→',
        on: () => { I.applySet(p); G.play(); G.sfx('bell'); },
      });
    }
    G.lifeui.menu(X('શોરૂમ કલેક્શન', 'Showroom collection'), G.lifeui.t(X('કઈ ગાડીઓ પ્લેટફોર્મ પર મૂકવી છે?', 'Pick which cars to roll onto the floor')), rows);
  }

  sellerMenu(seller) {
    const G = this.G, L = this.loans();
    const rows = [
      { t: X('ગાડી વિશે પૂછો', 'Ask about buying a car'), d: X('પ્લેટફોર્મ પર કોઈ પણ ગાડી પાસે E દબાવો', 'Walk up to any car on a platform and press E'), on: () => { seller.talk = 3.5; G.hud.say('રાજુભાઈ', X('બધી ગાડીઓ પર નંબર ને ભાવ લખેલા છે — પસંદ આવે એની પાસે જઈને E દબાવો, ચા પીતા પીતા ભાવ નક્કી કરીએ!', 'Walk up to any car and press E to inspect, rev or bargain!'), 5); G.play(); } },
    ];
    L.forEach((q, i) => {
      if (!q || !VEHICLES[q.id]) return;
      const v = VEHICLES[q.id], pay = Math.min(q.rem, q.left <= 1 ? q.rem : q.weekly);
      rows.push({
        t: X(`${v.gu} લોન (${q.left} હપ્તા બાકી)`, `${v.en} loan (${q.left} wks left)`),
        d: X(`બાકી ${money(q.rem)} · હપ્તો ${money(pay)} · ચેતવણી ${q.miss || 0}/2`, `Remaining ${money(q.rem)} · Weekly ${money(pay)} · Warnings ${q.miss || 0}/2`),
        r: money(pay),
        on: () => this.loanPayMenu(i, seller),
      });
    });
    rows.push({ t: X('ચાલો, પછી મળીએ', 'See you around'), on: () => G.play() });
    G.lifeui.menu(X('રાજુભાઈ પટેલ · સેલ્સ મેનેજર', 'Rajubhai Patel · Sales'), G.lifeui.t(X('વડોદરાના અલકાપુરીથી સીધા રેજાઈના!', 'Straight from Alkapuri, Vadodara!')), rows);
  }

  loanPayMenu(idx, seller) {
    const G = this.G, q = this.loans()[idx]; if (!q) return G.play();
    const v = VEHICLES[q.id], pay = Math.min(q.rem, q.left <= 1 ? q.rem : q.weekly);
    G.lifeui.menu(v, G.lifeui.t(X(`કુલ બાકી: ${money(q.rem)} · હવેનો હપ્તો દિવસ ${q.due + 1}`, `Remaining: ${money(q.rem)} · Next due day ${q.due + 1}`)), [
      { k: 'hot', t: X('એક હપ્તો અત્યારે ભરો', 'Pay one week now'), r: money(pay), off: !G.life.can(pay), on: () => { this.payLoan(idx, false); G.play(); } },
      { t: X('આખી લોન પૂરી કરો', 'Pay off full balance'), r: money(q.rem), off: !G.life.can(q.rem), on: () => { this.payLoan(idx, true); G.play(); } },
      { t: X('પાછા', 'Back'), on: () => this.sellerMenu(seller) },
    ]);
  }

  // ----- 3-reply bargaining with Rajubhai (0-7% discount; rude loses it)
  bargain(id, col, I) {
    const G = this.G, seller = I.seller;
    if (!seller || G.talk) return this.dealMenu(id, col, 0, false);
    let disc = 0, lost = false;
    const person = { x: seller.x, z: seller.z, ch: seller.c, n: seller };
    const drop = () => { disc = 0; lost = true; };
    const nodes = {
      a: {
        say: X('આવો આવો! રાજા મોટર્સમાં તમારું સ્વાગત છે. બોલો, આ ગાડી દિલને ગમી ગઈ ને?', 'Welcome to Raja Motors! This beauty caught your eye, did it not?'),
        a: [
          { t: X('હું પણ વડોદરાનો જ છું — અલકાપુરીના ભાવ તો ખાસ હોવા જોઈએ!', 'I am from Vadodara too — give a fellow Barodian a proper deal!'), fn: t => { disc = clamp(disc + 3, 0, 7); t.npc(X('અરે વાહ, આપણા વડોદરાના! ચાલો, દિલ ખોલીને આગળ વાત કરીએ.', 'Aha, a fellow Barodian! Now we are talking.'), () => t.node('b')); } },
          { t: X('ગાડી સરસ છે, પણ બજેટ થોડું ટાઇટ છે.', 'Great car, though my budget is a bit tight.'), fn: t => { disc = clamp(disc + 1, 0, 7); t.npc(X('ચિંતા ન કર ભાઈ, રસ્તો કાઢીશું.', 'No worries, brother, we will find a way.'), () => t.node('b')); } },
          { t: X('આટલા પૈસા?! લૂંટવા બેઠા છો કે શું?', 'This much money?! Are you running a scam in here?'), fn: t => { drop(); t.npc(X('અરે ભાઈ, જરા માનથી બોલ! હવે એક ટકો પણ ડિસ્કાઉન્ટ નહીં મળે.', 'Hey, talk with respect! You just lost every cent of discount.'), () => t.end('rude')); } },
        ],
      },
      b: {
        say: X('રેજાઈનાની ઠંડીમાં ભરોસાની ગાડી જોઈએ ને? બોલો, આજે જ પાક્કું કરવાનો વિચાર છે?', 'You need wheels you can trust in Regina winters. Ready to close today?'),
        a: [
          { t: X('સસ્તી કરવી હોય તો કર, નહીંતર ફાલતુ વાતો મૂક!', 'Drop the price or spare me the sales talk!'), fn: t => { drop(); t.npc(X('એવી રીતે વાત કરવી હોય તો પૂરો ભાવ જ લાગશે ભાઈ.', 'With that attitude, it is sticker price only.'), () => t.end('rude')); } },
          { t: X('હા, આજના આજ ડીલ પાક્કી કરીએ — થોડું વધારે કરી આપો ને!', 'Yes, I will close today — shave a little more off for me!'), fn: t => { disc = clamp(disc + 2, 0, 7); t.npc(X('પાક્કા ગ્રાહક છો! બસ એક છેલ્લી વાત.', 'Serious buyer, I like that! Just one last thing.'), () => t.node('c')); } },
          { t: X('રેજાઈનાના બરફમાં મજબૂત ચાલે એટલું જ જોઈએ છે.', 'I just need something solid for the Regina snow.'), fn: t => { disc = clamp(disc + 1, 0, 7); t.npc(X('આ ગાડી બરફમાં પણ રાજાની જેમ ચાલશે.', 'This one glides right through snow.'), () => t.node('c')); } },
        ],
      },
      c: {
        say: X('આ ગાડી ઘર આંગણે ઊભી હશે ત્યારે આખી શેરી જોશે. છેલ્લું શું કહેવું છે?', 'Wait till the whole block sees this parked outside. Final word?'),
        a: [
          { t: X('સારું, જે યોગ્ય લાગે એ ફાઇનલ ભાવ આપો.', 'Alright, give me your fair final number.'), fn: t => { disc = clamp(disc + 1, 0, 7); t.end('ok'); } },
          { t: X('તમારે રાખવી હોય તો રાખો, હું બીજે જઉં છું.', 'Keep it then, I will go somewhere else.'), fn: t => { drop(); t.npc(X('તમારી મરજી. અહીં તો પૂરો ભાવ જ રહેશે.', 'Your choice. Full price only here.'), () => t.end('rude')); } },
          { t: X('મારા ચાર મિત્રોને પણ અહીં જ મોકલીશ — ૭% પાક્કું કરો!', 'I will send all four of my friends here too — make it 7%!'), fn: t => { disc = clamp(disc + 2, 0, 7); t.end('ok'); } },
        ],
      },
    };
    G.talks.start({
      person,
      name: G.hud.lang() === 'en' ? 'Rajubhai' : 'રાજુભાઈ',
      speak: t => { seller.talk = t; },
      nodes,
      start: 'a',
      done: () => {
        if (lost) G.hud.note(X('તોછડાઈને લીધે ડિસ્કાઉન્ટ ગયું (0%)', 'Lost the discount for being rude (0%)'), 'warn');
        else if (disc > 0) G.hud.note(X(`રાજુભાઈએ ${disc}% ડિસ્કાઉન્ટ આપ્યું!`, `Rajubhai gave you ${disc}% off!`), 'ok');
        this.dealMenu(id, col, disc, lost);
      },
    });
  }

  // Owned cars eligible for 55% trade-in (never rickshaw, never cars with an active loan)
  tradeChoices(excludeId) {
    return this.G.life.s.cars.filter(k => k !== 'rickshaw' && k !== excludeId && VEHICLES[k] && !this.hasLoan(k));
  }

  tradeValue(tradeId) {
    return tradeId && VEHICLES[tradeId] ? Math.round(carPrice(VEHICLES[tradeId]) * .55 / 10) * 10 : 0;
  }

  dealMenu(id, col, disc = 0, lost = false, tradeId = null) {
    const G = this.G, v = VEHICLES[id], base = carPrice(v);
    const sale = Math.round(base * (1 - disc / 100) / 10) * 10;
    const trVal = this.tradeValue(tradeId);
    const net = sale - trVal;
    const dueNow = Math.max(0, net);
    const quote = loanQuote(dueNow, G.life.s.score);
    const tradable = this.tradeChoices(id);
    const subParts = [
      disc > 0 ? `${G.hud.lang() === 'en' ? `List ${money(base)} · ${disc}% off` : `મૂળ ${money(base)} · ${disc}% છૂટ`} → ${money(sale)}` : money(sale),
      tradeId ? `${G.hud.lang() === 'en' ? 'Trade-in' : 'ટ્રેડ-ઇન'} (${G.hud.lang() === 'en' ? VEHICLES[tradeId].en : VEHICLES[tradeId].gu}): −${money(trVal)}` : null,
      `${G.hud.lang() === 'en' ? 'Net' : 'કુલ'}: ${net < 0 ? `+${money(-net)}` : money(dueNow)}`,
    ].filter(Boolean).join(' · ');

    const rows = [
      {
        k: 'hot',
        t: net <= 0 ? X('ટ્રેડ-ઇનથી ગાડી લો', 'Complete trade-in purchase') : X('પૂરા પૈસા ચૂકવી ખરીદો', 'Pay in full'),
        d: net < 0 ? X(`${money(-net)} તમને પાછા મળશે`, `You receive ${money(-net)} back`) : X('હમણાં જ પૂરેપૂરી રકમ', 'Own it outright right now'),
        r: net < 0 ? `+${money(-net)}` : money(dueNow),
        off: dueNow > 0 && !G.life.can(dueNow),
        on: () => this.completePurchase(id, col, { net, tradeId, loan: null }),
      },
    ];
    if (dueNow > 0) {
      rows.push({
        t: X('લોન પર લો (૨૦% ડાઉન, ૧૨ અઠવાડિયા)', 'Buy on credit (20% down, 12 weeks)'),
        d: X(`ડાઉન ${money(quote.down)} · વ્યાજ ${quote.rate}% (${money(quote.interest)}) · ${money(quote.weekly)}/અઠવાડિયું`, `Down ${money(quote.down)} · ${quote.rate}% interest (${money(quote.interest)}) · ${money(quote.weekly)}/wk`),
        r: money(quote.down),
        off: !G.life.can(quote.down),
        on: () => this.loanConfirmMenu(id, col, disc, lost, tradeId),
      });
    }
    if (tradable.length || tradeId) {
      rows.push({
        t: tradeId ? X(`ટ્રેડ-ઇન બદલો (${VEHICLES[tradeId].gu})`, `Change trade-in (${VEHICLES[tradeId].en})`) : X('જૂની ગાડી ટ્રેડ-ઇન કરો (૫૫%)', 'Trade in an owned car (55%)'),
        d: X('રિક્ષા અને લોનવાળી ગાડી વેચી શકાતી નથી', 'Rickshaw and loaned cars cannot be traded in'),
        r: tradeId ? `−${money(trVal)}` : '›',
        on: () => this.tradeMenu(id, col, disc, lost, tradeId),
      });
    }
    rows.push({ t: X('પછી આવું છું', 'Maybe later'), on: () => G.play() });
    G.lifeui.menu(v, subParts, rows);
  }

  tradeMenu(id, col, disc, lost, curTrade) {
    const G = this.G, tradable = this.tradeChoices(id);
    const rows = [
      { k: !curTrade ? 'hot' : '', t: X('ટ્રેડ-ઇન વગર', 'No trade-in'), on: () => this.dealMenu(id, col, disc, lost, null) },
      ...tradable.map(k => {
        const val = this.tradeValue(k);
        return {
          k: k === curTrade ? 'hot' : '',
          t: VEHICLES[k],
          d: X(`મૂળ કિંમત ${money(carPrice(VEHICLES[k]))} ના ૫૫%`, `55% of ${money(carPrice(VEHICLES[k]))}`),
          r: money(val),
          on: () => this.dealMenu(id, col, disc, lost, k),
        };
      }),
    ];
    G.lifeui.menu(X('જૂની ગાડી ટ્રેડ-ઇન કરો', 'Trade in a car'), G.lifeui.t(X('૫૫% કિંમત બાદ થશે', '55% of its price goes toward your new car')), rows);
  }

  loanConfirmMenu(id, col, disc, lost, tradeId) {
    const G = this.G, v = VEHICLES[id], base = carPrice(v);
    const sale = Math.round(base * (1 - disc / 100) / 10) * 10;
    const net = Math.max(0, sale - this.tradeValue(tradeId));
    const q = loanQuote(net, G.life.s.score);
    const ln = (gu, en, val) => `<div class="ln"><span>${G.lifeui.b(X(gu, en))}</span><span>${val}</span></div>`;
    const body = `<div class="stub">${ln('ગાડીની કિંમત', 'Vehicle price', money(net))}${ln('૨૦% ડાઉન પેમેન્ટ', '20% down payment', money(q.down))}${ln('લોન રકમ', 'Financed principal', money(q.principal))}${ln(`વ્યાજ (${q.rate}% · સ્કોર ${G.life.s.score})`, `Interest (${q.rate}% · score ${G.life.s.score})`, '+' + money(q.interest))}${ln('કુલ લોન', 'Total financed', money(q.total))}<div class="ln sum"><span>${G.lifeui.b(X('અઠવાડિક હપ્તો × ૧૨', 'Weekly × 12 weeks'))}</span><span>${money(q.weekly)}</span></div></div><p class="why">${G.lifeui.t(X('હપ્તો ચૂકાય તો ૨ ચેતવણી મળશે, ત્રીજી વાર ગાડી પાછી લેવાશે.', 'Missed payments give two warnings; a third miss repossesses the car.'))}</p><button class="cta" data-ok="1" ${G.life.can(q.down) ? '' : 'disabled'}>${G.lifeui.b(X(`સંમત છું · ${money(q.down)} ભરો`, `Agree & pay ${money(q.down)}`))}</button><button class="cta alt" data-bk="1">${G.lifeui.b(X('પાછા જાવ', 'Back'))}</button>`;
    const card = G.hud.card({ title: X('લોનની શરતો', 'Financing terms'), sub: G.hud.lang() === 'en' ? v.en : v.gu, body });
    card.addEventListener('click', e => {
      if (e.target.closest('[data-ok]')) {
        G.hud.close();
        this.completePurchase(id, col, { net, tradeId, loan: q });
      } else if (e.target.closest('[data-bk]')) {
        G.hud.close();
        this.dealMenu(id, col, disc, lost, tradeId);
      }
    });
  }

  completePurchase(id, col, { net, tradeId, loan }) {
    const G = this.G, L = G.life, s = L.s, v = VEHICLES[id];
    if (!v || s.cars.includes(id)) return false;
    if (G.inside && G.inside.kind !== 'showroom') {
      G.hud.note(X('પહેલાં બહાર નીકળ', 'Go outside first'), 'warn');
      return false;
    }
    if (tradeId && (!s.cars.includes(tradeId) || tradeId === 'rickshaw' || this.hasLoan(tradeId))) return false;
    const dueNow = loan ? loan.down : Math.max(0, net);
    if (dueNow > 0) {
      const label = loan ? X(`${v.gu} ડાઉન પેમેન્ટ`, `${v.en} down payment`) : X(`${v.gu} ખરીદી`, `Bought ${v.en}`);
      if (!L.spend(dueNow, label)) return false;
    } else if (net < 0) {
      L.earn(-net, X('ટ્રેડ-ઇન બાકી રકમ', 'Trade-in balance'));
    }

    // Commit ownership, trade-in, paint & loan atomically after payment succeeds
    if (tradeId) {
      s.cars = s.cars.filter(k => k !== tradeId);
      if (G.homeCar?.id === tradeId && !G.homeCar.gone) {
        if (G.player.car === G.homeCar) G.exit(true);
        const idx = G.traffic.cars.indexOf(G.homeCar);
        if (idx >= 0) G.traffic.cars.splice(idx, 1);
        G.homeCar.remove();
        G.homeCar = null;
      }
    }
    s.cars.push(id);
    const chosen = this.pickCol(id, col);
    G.tune.s[id] = { ...G.tune.of(id), col: chosen };
    if (loan) {
      this.loans().push({
        id, weekly: loan.weekly, rem: loan.total, left: 12, total: loan.total,
        interest: loan.interest, rate: loan.rate, due: s.d + 7, miss: 0,
      });
    }
    G.persist();

    // Deliver outside, mark mine, fit paint, place player beside car, and celebrate
    const finishOutside = () => {
      if (G.inside) G.leaveNow(true);
      G.play();
      const P = G.player;
      P.x = this.door.x; P.z = this.door.z; P.yaw = this.door.yaw;
      const car = G.deliverCar(id);
      car.mine = 1;
      G.homeCar = car;
      G.tune.fit(car);
      // Place player beside driver's door facing the new car
      const off = car.r + .75, cs = Math.cos(car.yaw), sn = Math.sin(car.yaw);
      let q = { x: car.x - cs * off, z: car.z + sn * off };
      if (G.walls.push({ ...q }, .45)) q = { x: car.x + cs * off, z: car.z - sn * off };
      P.x = q.x; P.z = q.z; P.yaw = Math.atan2(car.x - P.x, car.z - P.z);
      G.cy = P.yaw; G.cp = .16; P.vx = P.vz = P.vy = P.y = 0;

      // Celebration: marigold garland on hood, coconut crack particles, sweet box boost
      this.clearGarland();
      const gar = buildGarland(car.spec);
      car.v.group.add(gar.g);
      this.garland = { car, gar, t: 18 };
      for (let i = 0; i < 16; i++) {
        G.fx.emit(car.x + sn * (car.spec.length * .48), .45, car.z + cs * (car.spec.length * .48), (Math.random() - .5) * 3.5, 1.4 + Math.random() * 2, (Math.random() - .5) * 3.5, .14, .8, .5, 1, 0);
      }
      L.eat(14, 12);
      G.moment('keys', car);
      G.hud.big(X('નવી ગાડીની ચાવી!', 'Keys in hand!'), `${G.hud.t(v, ' · ')} · 🌺🥥🍬`);
      G.hud.say(G.hud.lang() === 'en' ? 'Rajubhai' : 'રાજુભાઈ', X('અભિનંદન! ગાડીને હાર પહેરાવ્યો, શ્રીફળ વધેર્યું ને આ લો મીઠાઈનું બોક્સ!', 'Congratulations! Garland on the hood, coconut cracked, and a sweet box for you!'), 6);
      G.persist();
    };
    if (G.inside?.kind === 'showroom') G.fade(finishOutside);
    else finishOutside();
    return true;
  }

  clearGarland() {
    if (!this.garland) return;
    this.garland.gar.dispose();
    this.garland = null;
  }

  tickGarland(dt) {
    if (!this.garland) return;
    this.garland.t -= dt;
    if (this.garland.t <= 0 || this.garland.car.gone) this.clearGarland();
  }

  // ----- Test drive (90 seconds outside, fade out & return inside)
  startTest(id, col) {
    const G = this.G;
    if (this.test) return;
    if (G.missions.cur) return G.hud.note(X('પહેલાં ચાલુ મિશન પૂરું કર', 'Finish your current mission first'), 'warn');
    if (G.uber.on) return G.hud.note(X('પહેલાં ઉબર રાઇડ પૂરી કર', 'Finish your Uber ride first'), 'warn');
    if (G.police.stars) return G.hud.note(X('પહેલાં પોલીસથી છટક', 'Lose the police first'), 'warn');
    const chosen = this.pickCol(id, col);
    G.fade(() => {
      if (G.inside) G.leaveNow(true);
      G.play();
      // Clear non-owned nearby traffic around the road spawn point
      for (let i = G.traffic.cars.length - 1; i >= 0; i--) {
        const q = G.traffic.cars[i];
        if (!q.keep && q !== G.homeCar && Math.hypot(q.x - this.road.x, q.z - this.road.z) < 9) {
          G.traffic.cars.splice(i, 1); q.remove();
        }
      }
      const car = new Car(id, this.road.x, this.road.z, this.road.yaw, 'parked', G);
      const old = car.v;
      car.v = createVehicle(id, { color: chosen, seed: 7 });
      car.v.solo = 1;
      G.scene.remove(old.group); old.dispose();
      G.scene.add(car.v.group); car.sync(0);
      car.keep = true;
      G.traffic.add(car);
      G.getIn(car);
      this.test = { car, id, col: chosen, t: 90, x0: this.x, z0: this.z, warnFar: 0, ending: 0 };
      G.hud.objective(X('ટેસ્ટ ડ્રાઇવ', 'Test drive'), X('૯૦ સેકન્ડ અલબર્ટ સ્ટ્રીટ પર ચલાવો', 'Drive around for 90 seconds'), fmtClock(90));
      G.hud.say(G.hud.lang() === 'en' ? 'Rajubhai' : 'રાજુભાઈ', X('૯૦ સેકન્ડ માટે ચલાવી જુઓ — ગાડી સંભાળજો!', 'Take it for a 90-second spin — bring it back clean!'), 4.5);
    });
  }

  cleanupTestCar() {
    const G = this.G, T = this.test; if (!T) return;
    this.test = null;
    if (G.player.car === T.car) G.exit(true);
    const idx = G.traffic.cars.indexOf(T.car);
    if (idx >= 0) G.traffic.cars.splice(idx, 1);
    if (!T.car.gone) T.car.remove();
    G.hud.objective();
  }

  tickTest(dt) {
    const G = this.G, T = this.test; if (!T || T.ending) return;
    if (G.dying || G.life.s.jail || G.inside || G.race?.on || G.demo || T.car.gone) {
      this.cleanupTestCar(); return;
    }
    T.t -= dt;
    const dist = Math.hypot(T.car.x - T.x0, T.car.z - T.z0);
    if (dist > 680 && !T.warnFar) {
      T.warnFar = 1;
      G.hud.note(X('શોરૂમથી બહુ દૂર ન જશો!', 'Do not drive too far from the showroom!'), 'warn');
    }
    if (G.player.car !== T.car) return this.endTest('exit');
    if (T.car.dead || T.car.dmg >= .85) return this.endTest('wreck');
    if (dist > 850) return this.endTest('away');
    if (T.t <= 0) return this.endTest('time');
    G.hud.objective(X('ટેસ્ટ ડ્રાઇવ', 'Test drive'), X('અલબર્ટ સ્ટ્રીટ આસપાસ ચલાવો', 'Drive near Albert Street'), fmtClock(T.t));
  }

  endTest(reason) {
    const G = this.G, T = this.test;
    if (!T || T.ending || G.busy) return;
    T.ending = 1;
    const price = carPrice(VEHICLES[T.id]), dmg = T.car.dmg || 0;
    let fee = 0;
    if (reason === 'wreck' || dmg > .03) {
      const base = Math.max(dmg, reason === 'wreck' ? .5 : 0);
      fee = Math.round(Math.max(40, base * Math.min(2500, price * .04)) / 10) * 10;
    }
    G.fade(() => {
      this.cleanupTestCar();
      const P = G.player;
      P.x = this.door.x; P.z = this.door.z; P.yaw = this.door.yaw;
      if (fee > 0) {
        if (G.life.can(fee)) G.life.spend(fee, X('ટેસ્ટ ડ્રાઇવ નુકસાન', 'Test drive damage'));
        else {
          const avail = Math.floor(G.life.availChq() + Math.max(0, G.save.cash));
          if (avail > 0) G.life.spend(Math.min(fee, avail), X('ટેસ્ટ ડ્રાઇવ નુકસાન', 'Test drive damage'));
        }
      }
      G.enterNow('showroom', { name: 'Raja Motors', door: this.door, focusCar: T.id });
      const msg = reason === 'wreck' ? X(`ગાડી તૂટી ગઈ! રિપેર ચાર્જ ${money(fee)}`, `Car wrecked! Damage charge ${money(fee)}`)
        : reason === 'away' ? X(`બહુ દૂર નીકળી ગયા! ટેસ્ટ ડ્રાઇવ પૂરી${fee ? ` · નુકસાન ${money(fee)}` : ''}`, `Drove too far! Test ended${fee ? ` · damage ${money(fee)}` : ''}`)
        : reason === 'exit' ? X(`ટેસ્ટ ડ્રાઇવ પૂરી${fee ? ` · નુકસાન ${money(fee)}` : ''}`, `Test drive ended${fee ? ` · damage ${money(fee)}` : ''}`)
        : X(`૯૦ સેકન્ડ પૂરા! કેવી લાગી ગાડી?${fee ? ` · નુકસાન ${money(fee)}` : ''}`, `90 seconds up! How did it feel?${fee ? ` · damage ${money(fee)}` : ''}`);
      G.hud.note(msg, fee > 0 ? 'warn' : 'ok');
    });
  }

  // ----- Daily loan collection (called once per game day from Life.newDay)
  day() {
    const G = this.G, L = G.life, s = L.s, list = this.loans();
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i];
      if (!q || !q.id || !VEHICLES[q.id] || !(q.rem > 0) || !s.cars.includes(q.id)) {
        list.splice(i, 1); continue;
      }
      if (s.d < q.due) continue;
      const v = VEHICLES[q.id], pay = Math.round(Math.min(q.rem, q.left <= 1 ? q.rem : q.weekly) * 100) / 100;
      if (L.can(pay) && L.spend(pay, X(`${v.gu} લોન હપ્તો`, `${v.en} loan payment`))) {
        q.rem = Math.max(0, Math.round((q.rem - pay) * 100) / 100);
        q.left = Math.max(0, (q.left || 1) - 1);
        q.due += 7;
        s.score = Math.min(900, (s.score || 640) + 6);
        if (q.rem <= 0 || q.left <= 0) {
          list.splice(i, 1);
          G.hud.note(X(`${v.gu}ની લોન પૂરી થઈ ગઈ!`, `${v.en} loan paid in full!`), 'ok');
        } else {
          G.hud.note(X(`${v.gu} હપ્તો ભરાયો: ${money(pay)} (${q.left} બાકી)`, `${v.en} loan payment: ${money(pay)} (${q.left} left)`), 'ok');
        }
      } else {
        q.miss = (q.miss || 0) + 1;
        s.score = Math.max(300, (s.score || 640) - 18);
        if (q.miss <= 2) {
          q.due += 7;
          const warn = q.miss === 1
            ? X(`ચેતવણી ૧/૨: ${v.gu}નો હપ્તો (${money(pay)}) બાકી રહ્યો!`, `Warning 1/2: Missed ${v.en} payment (${money(pay)})!`)
            : X(`છેલ્લી ચેતવણી ૨/૨: ${v.gu}નો હપ્તો ન ભર્યો તો ગાડી પાછી જશે!`, `Final warning 2/2: Pay ${v.en} (${money(pay)}) or it will be repossessed!`);
          G.hud.note(warn, q.miss === 1 ? 'warn' : 'bad');
          s.msgs.unshift({ f: X('રાજા મોટર્સ', 'Raja Motors'), t: warn, d: L.date.en, h: G.sky?.time || 9, u: 1 });
          s.msgs.length = Math.min(30, s.msgs.length);
        } else {
          // 3rd miss after 2 warnings -> repossess the car
          s.cars = s.cars.filter(k => k !== q.id);
          list.splice(i, 1);
          if (G.homeCar?.id === q.id && !G.homeCar.gone) {
            if (G.player.car === G.homeCar) G.exit(true);
            const idx = G.traffic.cars.indexOf(G.homeCar);
            if (idx >= 0) G.traffic.cars.splice(idx, 1);
            G.homeCar.remove();
            G.homeCar = null;
          }
          if (G.player.car?.id === q.id && G.player.car.mine) {
            const c = G.player.car; G.exit(true);
            const idx = G.traffic.cars.indexOf(c);
            if (idx >= 0) G.traffic.cars.splice(idx, 1);
            c.remove();
          }
          s.score = Math.max(300, (s.score || 640) - 35);
          G.sfx('mission_fail');
          G.hud.big(X('ગાડી જપ્ત થઈ!', 'Car repossessed!'), G.hud.t(X(`હપ્તા ન ભરાતાં રાજા મોટર્સે ${v.gu} પાછી લઈ લીધી.`, `Raja Motors repossessed the ${v.en} after missed payments.`), ' · '), true);
        }
      }
    }
    G.persist();
  }

  payLoan(idx, full) {
    const G = this.G, L = G.life, s = L.s, list = this.loans(), q = list[idx];
    if (!q || !VEHICLES[q.id]) return false;
    const v = VEHICLES[q.id], amt = full ? q.rem : Math.min(q.rem, q.left <= 1 ? q.rem : q.weekly);
    if (!L.spend(amt, X(`${v.gu} લોન ચૂકવણી`, `${v.en} loan payment`))) return false;
    q.rem = Math.max(0, Math.round((q.rem - amt) * 100) / 100);
    if (full || q.rem <= 0 || q.left <= 1) {
      list.splice(idx, 1);
      s.score = Math.min(900, (s.score || 640) + 12);
      G.hud.note(X(`${v.gu}ની આખી લોન ભરાઈ ગઈ!`, `${v.en} loan completely paid off!`), 'ok');
    } else {
      q.left--; q.due += 7;
      s.score = Math.min(900, (s.score || 640) + 4);
      G.hud.note(X(`હપ્તો ભરાયો · ${q.left} બાકી`, `Payment made · ${q.left} weeks left`), 'ok');
    }
    G.sfx('mission_pass');
    G.persist();
    return true;
  }

  // ----- Phone app: Showroom (every custom action starts with "sh")
  page(ph) {
    const G = this.G, b = o => ph.b(o), s = G.life.s, loans = this.loans();
    if (ph.arg?.startsWith('loan:')) {
      const id = ph.arg.slice(5), v = VEHICLES[id]; if (!v) { ph.arg = null; return this.page(ph); }
      const tid = this.tradePick[id] && this.tradeChoices(id).includes(this.tradePick[id]) ? this.tradePick[id] : null;
      const net = Math.max(0, carPrice(v) - this.tradeValue(tid)), q = loanQuote(net, s.score);
      const ln = (gu, en, val) => `<div class="rw"><span class="tx">${b(X(gu, en))}</span><span class="rt">${val}</span></div>`;
      return ph.head('લોન મંજૂરી', 'Financing') + `<p class="mut">${b(v)}</p><div class="cell">${ln('ગાડીની કિંમત', 'Net price', money(net))}${ln('૨૦% ડાઉન', '20% down', money(q.down))}${ln('લોન રકમ', 'Principal', money(q.principal))}${ln(`વ્યાજ (${q.rate}% · સ્કોર ${s.score})`, `Interest (${q.rate}% · score ${s.score})`, '+' + money(q.interest))}${ln('કુલ ચૂકવણી', 'Total financed', money(q.total))}${ln('અઠવાડિક હપ્તો × ૧૨', 'Weekly × 12 wks', money(q.weekly))}</div><p class="mut">${ph.t(X('૨ હપ્તા ચૂકાય તો ચેતવણી, ત્રીજી વાર ગાડી પાછી જશે.', 'Two warnings for missed payments; third miss repossesses the car.'))}</p>` + ph.btn(`સંમત છું · ${money(q.down)} ભરો`, `Agree & pay ${money(q.down)}`, `shbuy:${id}:confirm_loan`, { off: !ph.L.can(q.down) }) + ph.btn('ગાડી પર પાછા જાવ', 'Back to car', `shcar:${id}`, { k: 'cta alt' });
    }
    if (ph.arg && VEHICLES[ph.arg]) {
      const id = ph.arg, v = VEHICLES[id], owned = s.cars.includes(id), col = this.pickCol(id), base = carPrice(v);
      const tradable = this.tradeChoices(id);
      const tid = this.tradePick[id] && tradable.includes(this.tradePick[id]) ? this.tradePick[id] : null;
      const trVal = this.tradeValue(tid), net = base - trVal, dueNow = Math.max(0, net), q = loanQuote(dueNow, s.score);
      const bar = (gu, en, val) => `<div class="hm"><span>${b(X(gu, en))}</span><div class="meter"><i style="transform:scaleX(${clamp(val, .04, 1).toFixed(3)})"></i></div></div>`;
      return ph.head(v.gu, v.en)
        + `<div class="hero"><small>${b(X('રાજા મોટર્સ', 'Raja Motors'))}${v.yr ? ' · ' + v.yr : ''}</small><b>${money(base)}</b><p>${stockHp(id)} hp · ${topKmh(id)} km/h · SGI ${money(40 + Math.round(v.topSpeed))}/mo</p>${bar('પાવર', 'Power', stockHp(id) / 900)}${bar('ઝડપ', 'Top speed', topKmh(id) / 360)}</div>`
        + ph.btn('અવાજ સાંભળો', 'Rev engine', `shrev:${id}`, { k: 'cta alt' })
        + `<h4>${b(X('રંગ પસંદ કરો', 'Paint colour'))}</h4><div class="tsw">${PAINTS.map(([c, gu, en]) => `<button class="${col === c ? 'on' : ''}" data-a="shcol:${id}:${c}"><i style="background:${c}"></i><span>${b(X(gu, en))}</span></button>`).join('')}</div>`
        + (!owned && tradable.length ? `<h4>${b(X('જૂની ગાડી ટ્રેડ-ઇન (૫૫%)', 'Trade-in (55%)'))}</h4><div class="chips"><button class="${!tid ? 'on' : ''}" data-a="shtrade:${id}:none">${b(X('નહીં', 'None'))}</button>${tradable.map(k => `<button class="${tid === k ? 'on' : ''}" data-a="shtrade:${id}:${k}">${b(VEHICLES[k])} (−${money(this.tradeValue(k))})</button>`).join('')}</div>` : '')
        + (owned
          ? ph.btn('આ ગાડી તારી પાસે છે', 'Already owned', 'shnoop', { off: 1 })
          : ph.btn(net < 0 ? `ટ્રેડ-ઇનથી લો (+${money(-net)})` : `પૂરા પૈસે ખરીદો · ${money(dueNow)}`, net < 0 ? `Trade in (+${money(-net)})` : `Pay in full · ${money(dueNow)}`, `shbuy:${id}:full`, { off: dueNow > 0 && !ph.L.can(dueNow) })
            + (dueNow > 0 ? ph.btn(`હપ્તે લો · ૨૦% ડાઉન (${money(q.down)})`, `Buy on credit · 20% down (${money(q.down)})`, `shbuy:${id}:loan`, { k: 'cta alt', off: !ph.L.can(q.down) }) : '')
            + `<p class="fine">${b(X('રાજા મોટર્સમાં રૂબરૂ જઈ રાજુભાઈ સાથે ૭% સુધી ભાવ-તાલ કરી શકાય!', 'Visit Raja Motors in person to bargain up to 7% off with Rajubhai!'))}</p>`);
    }
    const list = buyableList(false);
    return ph.head('રાજા મોટર્સ', 'Raja Motors')
      + `<p class="mut">${ph.t(X('અલબર્ટ સ્ટ્રીટ પર શોરૂમ. રૂબરૂ આવી ૭% સુધી ડિસ્કાઉન્ટ મેળવો.', 'On Albert Street. Visit in person to bargain up to 7% off.'))}</p>`
      + ph.btn('શોરૂમનો રસ્તો બતાવો', 'Directions to Raja Motors', 'shgo', { k: 'cta alt' })
      + (loans.length ? `<h4>${b(X('ચાલુ ગાડી લોન', 'Active car loans'))}</h4><div class="cell">${loans.map((q, i) => { const v = VEHICLES[q.id]; if (!v) return ''; const pay = Math.min(q.rem, q.left <= 1 ? q.rem : q.weekly); return ph.row(b(v), `${money(q.rem)} ${b(X('બાકી', 'left'))} · ${q.left} ${b(X('અઠવાડિયા', 'wks'))}${q.miss ? ` · ⚠ ${q.miss}/2` : ''}`, money(pay), `shpay:${i}`, { k: q.miss ? 'late' : '' }); }).join('')}</div>` : '')
      + `<h4>${b(X('બધી ગાડીઓ', 'All vehicles'))}</h4><div class="cell">${list.map(id => { const v = VEHICLES[id], own = s.cars.includes(id); return ph.row(b(v), `${stockHp(id)} hp · ${topKmh(id)} km/h`, own ? '✓' : money(carPrice(v)), `shcar:${id}`); }).join('')}</div>`;
  }

  do(ph, f, a) {
    const G = this.G;
    if (f === 'shcar') { ph.arg = a[0]; ph.keep = 0; ph.render(); return; }
    if (f === 'shcol') {
      const [id, col] = a;
      this.pickCol(id, col);
      if (G.inside?.kind === 'showroom') {
        const slot = G.inside.slots?.find(s => s.id === id);
        if (slot) G.inside.mountSlot(slot, col);
      }
      ph.keep = 1; ph.render(); return;
    }
    if (f === 'shrev') { G.tune.rev(a[0]); return; }
    if (f === 'shgo') return ph.way(this.door);
    if (f === 'shtrade') {
      const [id, tid] = a;
      this.tradePick[id] = tid === 'none' ? null : tid;
      ph.keep = 1; ph.render(); return;
    }
    if (f === 'shpay') { this.payLoan(+a[0], false); ph.keep = 1; ph.render(); return; }
    if (f === 'shbuy') {
      const [id, mode] = a, v = VEHICLES[id]; if (!v) return;
      const tid = this.tradePick[id] && this.tradeChoices(id).includes(this.tradePick[id]) ? this.tradePick[id] : null;
      const net = carPrice(v) - this.tradeValue(tid), col = this.pickCol(id);
      if (mode === 'loan') { ph.arg = `loan:${id}`; ph.keep = 0; ph.render(); return; }
      const loan = mode === 'confirm_loan' ? loanQuote(Math.max(0, net), G.life.s.score) : null;
      if (this.completePurchase(id, col, { net, tradeId: tid, loan })) { ph.close(); return; }
      ph.keep = 1; ph.render(); return;
    }
  }
}
