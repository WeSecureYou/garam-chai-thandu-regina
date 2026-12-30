import { leanTex } from './lean.js';
import { MELT, ICY, melty, onSeason } from './season.js';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const STALLS = {
  chai: {
    gu: 'કીટલી ચાની લારી',
    en: 'Kitli Chai Cart',
    radius: 2.3,
    menu: [
      { gu: 'અદરક ઈલાયચી ચા', en: 'Ginger Cardamom Chai', price: 2, heal: 12, warm: 30 },
      { gu: 'મસાલા કીટલી ચા', en: 'Masala Kitli Chai', price: 3, heal: 16, warm: 38 },
      { gu: 'મસ્કા બન', en: 'Butter Maska Bun', price: 3, heal: 22, warm: 12 },
      { gu: 'જીરા બિસ્કિટ', en: 'Jeera Biscuits', price: 2, heal: 14, warm: 8 },
    ],
    vendor: { x: 0, y: 0, z: -0.95, rotY: 0 },
    counter: { x: 0, y: 0, z: 1.4 },
  },
  sevusal: {
    gu: 'વડોદરાનું સેવ ઉસળ',
    en: 'Vadodara Sev Usal',
    radius: 2.4,
    menu: [
      { gu: 'વડોદરા તરી સેવ ઉસળ', en: 'Vadodara Tari Sev Usal', price: 6, heal: 34, warm: 28 },
      { gu: 'ડબલ પાંવ ઉસળ', en: 'Double Pav Usal', price: 7, heal: 42, warm: 30 },
      { gu: 'એક્સ્ટ્રા તીખી તરી', en: 'Extra Spicy Tari Bowl', price: 4, heal: 18, warm: 36 },
      { gu: 'મસાલા છાંસ', en: 'Spiced Buttermilk', price: 3, heal: 16, warm: 2 },
    ],
    vendor: { x: 0, y: 0, z: -0.95, rotY: 0 },
    counter: { x: 0, y: 0, z: 1.45 },
  },
  dabeli: {
    gu: 'કચ્છી દાબેલી',
    en: 'Kacchi Dabeli',
    radius: 2.3,
    menu: [
      { gu: 'બટર કચ્છી દાબેલી', en: 'Butter Kacchi Dabeli', price: 4, heal: 24, warm: 20 },
      { gu: 'ચીઝ દાબેલી', en: 'Cheese Dabeli', price: 5, heal: 30, warm: 22 },
      { gu: 'મસાલા પાંવ', en: 'Toasted Masala Pav', price: 4, heal: 22, warm: 24 },
      { gu: 'મસાલા શીંગ', en: 'Roasted Masala Peanuts', price: 2, heal: 12, warm: 10 },
    ],
    vendor: { x: 0, y: 0, z: -0.95, rotY: 0 },
    counter: { x: 0, y: 0, z: 1.4 },
  },
  khaman: {
    gu: 'ગરમાગરમ ખમણ',
    en: 'Steaming Khaman',
    radius: 2.3,
    menu: [
      { gu: 'વાટી દાળના ખમણ', en: 'Vati Dal Khaman', price: 5, heal: 28, warm: 26 },
      { gu: 'સેવ ખમણી', en: 'Sev Khamani', price: 6, heal: 32, warm: 24 },
      { gu: 'બટર લોચો', en: 'Steamed Butter Locho', price: 6, heal: 34, warm: 30 },
      { gu: 'તળેલા મરચાં અને કઢી', en: 'Fried Chillies & Kadhi', price: 3, heal: 14, warm: 22 },
    ],
    vendor: { x: 0, y: 0, z: -0.95, rotY: 0 },
    counter: { x: 0, y: 0, z: 1.4 },
  },
  panipuri: {
    gu: 'પાણીપુરીની લારી',
    en: 'Panipuri Cart',
    radius: 2.3,
    menu: [
      { gu: 'તીખી પાણીપુરી (૬ નંગ)', en: 'Spicy Panipuri (6 pcs)', price: 4, heal: 22, warm: 12 },
      { gu: 'દહીં સેવ પુરી', en: 'Dahi Sev Puri', price: 5, heal: 28, warm: 8 },
      { gu: 'ગરમ રગડા પુરી', en: 'Hot Ragda Puri', price: 5, heal: 26, warm: 22 },
      { gu: 'સૂકી પુરી (બોનસ)', en: 'Bonus Suki Puri', price: 2, heal: 12, warm: 6 },
    ],
    vendor: { x: 0, y: 0, z: -0.95, rotY: 0 },
    counter: { x: 0, y: 0, z: 1.4 },
  },
  vadapav: {
    gu: 'ગરમ વડાપાઉં',
    en: 'Hot Vadapav',
    radius: 2.3,
    menu: [
      { gu: 'બટર વડાપાઉં', en: 'Butter Vadapav', price: 4, heal: 26, warm: 24 },
      { gu: 'ચીઝ બટાકા વડા', en: 'Cheese Batata Vada', price: 5, heal: 30, warm: 24 },
      { gu: 'મરચા ભજીયા', en: 'Mirchi Bhajiya', price: 4, heal: 20, warm: 26 },
      { gu: 'લસણ ચટણી પાંવ', en: 'Garlic Chutney Pav', price: 3, heal: 18, warm: 22 },
    ],
    vendor: { x: 0, y: 0, z: -0.95, rotY: 0 },
    counter: { x: 0, y: 0, z: 1.4 },
  },
  paan: {
    gu: 'રંગીલો પાન ગલ્લો',
    en: 'Rangilo Paan Gallo',
    radius: 2.1,
    menu: [
      { gu: 'બનારસી મીઠું પાન', en: 'Sweet Meetha Paan', price: 3, heal: 18, warm: 10 },
      { gu: 'ચોકલેટ પાન', en: 'Chocolate Paan', price: 4, heal: 22, warm: 10 },
      { gu: 'વડોદરા સ્પેશિયલ મુખવાસ', en: 'Royal Mukhwas Mix', price: 2, heal: 12, warm: 6 },
      { gu: 'લીંબુ મસાલા સોડા', en: 'Nimbu Masala Soda', price: 3, heal: 20, warm: 4 },
    ],
    vendor: { x: 0, y: 0.03, z: -0.05, rotY: 0 },
    counter: { x: 0, y: 0, z: 1.25 },
  },
  dhaba: {
    gu: 'મામા-ભાણિયા હાઈવે ઢાબો',
    en: 'Mama-Bhaniya Highway Dhaba',
    radius: 8.5,
    menu: [
      { gu: 'કાઠિયાવાડી સેવ ટામેટા', en: 'Kathiyawadi Sev Tameta', price: 11, heal: 55, warm: 42 },
      { gu: 'તંદૂરી રોટી અને દાળ તડકા', en: 'Tandoori Roti & Dal Tadka', price: 12, heal: 62, warm: 48 },
      { gu: 'લસણિયો બાજરા રોટલો', en: 'Bajra Rotlo & Garlic Chutney', price: 10, heal: 50, warm: 45 },
      { gu: 'ગરમ ગુલાબ જાંબુ', en: 'Hot Gulab Jamun (2 pcs)', price: 6, heal: 30, warm: 35 },
    ],
    vendor: { x: -2.0, y: 0.04, z: -0.25, rotY: 0 },
    counter: { x: -2.0, y: 0, z: 1.75 },
  },
  kulfi: {
    gu: 'માટલા કુલ્ફી (શિયાળામાં ખુલ્લી)',
    en: 'Matla Kulfi (Open in Blizzard)',
    radius: 2.2,
    menu: [
      { gu: 'કેસર પિસ્તા માટલા કુલ્ફી', en: 'Kesar Pista Matla Kulfi', price: 5, heal: 28, warm: -6 },
      { gu: 'માવા મલાઈ કુલ્ફી', en: 'Mawa Malai Kulfi', price: 4, heal: 24, warm: -5 },
      { gu: 'રોઝ ફાલુદા કુલ્ફી', en: 'Rose Falooda Kulfi', price: 6, heal: 34, warm: -8 },
      { gu: 'બરફનો ગોલો (બહાદુરો માટે)', en: 'Ice Gola (For the Brave)', price: 3, heal: 18, warm: -12 },
    ],
    vendor: { x: 0, y: 0, z: -0.95, rotY: 0 },
    counter: { x: 0, y: 0, z: 1.4 },
  },
  undhiyu: {
    gu: 'શિયાળુ માટલા ઊંધિયું',
    en: 'Winter Matla Undhiyu',
    radius: 2.4,
    menu: [
      { gu: 'માટલા ઊંધિયું અને પૂરી', en: 'Matla Undhiyu & Puri', price: 9, heal: 48, warm: 40 },
      { gu: 'ગરમ કેસર જલેબી', en: 'Hot Kesar Jalebi', price: 5, heal: 26, warm: 28 },
      { gu: 'ઊંધિયું + જલેબી કોમ્બો', en: 'Undhiyu & Jalebi Combo', price: 12, heal: 65, warm: 48 },
      { gu: 'લીલવા કચોરી', en: 'Spiced Lilva Kachori', price: 5, heal: 24, warm: 26 },
    ],
    vendor: { x: 0, y: 0, z: -0.95, rotY: 0 },
    counter: { x: 0, y: 0, z: 1.45 },
  },
};

const _tmpColor = new THREE.Color();
const _tmpMat = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// ---------------------------------------------------------------------------
// Shared procedural textures & PBR materials (module-cached)
// ---------------------------------------------------------------------------

let _shared = null;
function getShared() {
  if (_shared) return _shared;

  // 1. Subtle painted-wood / grain bump map
  const bumpCanvas = makeCanvas(256, 256);
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  const rng = mulberry32(90210);
  for (let y = 0; y < 256; y += 2) {
    const v = 118 + Math.floor(rng() * 20);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 650; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const len = 8 + rng() * 28;
    const v = 104 + Math.floor(rng() * 48);
    bctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    bctx.fillRect(x, y, len, 1.5);
  }
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(3, 3);

  // 2. Multi-color emissive palette (16 swatches horizontally)
  // 0: warm gold bulb, 1: crimson red bulb, 2: emerald green bulb, 3: cyan/blue bulb,
  // 4: marigold/amber bulb, 5: magenta bulb, 6: cool tube-light white,
  // 7: kerosene blue flame, 8: tandoor orange ember, 9: traffic red,
  // 10: traffic amber, 11: traffic green, 12: warm indoor window, 13: frost window,
  // 14: ice blue glow, 15: cream lantern
  const glowColors = [
    '#ffda7a', '#ff3b30', '#34e36c', '#3bc8ff',
    '#ff9d2e', '#ff47b8', '#eef7ff', '#38b6ff',
    '#ff621a', '#ff2a1f', '#ffb81c', '#20e868',
    '#ffe09c', '#cde9ff', '#7ce8ff', '#fff0c8',
  ];
  const glowCanvas = makeCanvas(512, 32);
  const gctx = glowCanvas.getContext('2d');
  glowColors.forEach((hex, idx) => {
    gctx.fillStyle = hex;
    gctx.fillRect(idx * 32, 0, 32, 32);
  });
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  glowTex.magFilter = THREE.NearestFilter;
  glowTex.minFilter = THREE.NearestFilter;

  // 3. Soft wispy steam puff alpha texture (for crossed-quad InstancedMesh)
  const steamCanvas = makeCanvas(128, 128);
  const sctx = steamCanvas.getContext('2d');
  sctx.clearRect(0, 0, 128, 128);
  const puffs = [
    [60, 62, 46, 0.22],
    [42, 54, 34, 0.16],
    [84, 60, 32, 0.15],
    [58, 38, 30, 0.14],
    [70, 82, 28, 0.12],
  ];
  for (const [cx, cy, r, a] of puffs) {
    const grd = sctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    grd.addColorStop(0, `rgba(240,246,255,${a})`);
    grd.addColorStop(0.5, `rgba(228,238,252,${a * 0.48})`);
    grd.addColorStop(1, 'rgba(228,238,252,0)');
    sctx.fillStyle = grd;
    sctx.beginPath();
    sctx.arc(cx, cy, r, 0, Math.PI * 2);
    sctx.fill();
  }
  const steamTex = new THREE.CanvasTexture(steamCanvas);
  steamTex.colorSpace = THREE.SRGBColorSpace;

  // Crossed-quad puff geometry (3 intersecting vertical quads at 60 deg)
  const q1 = new THREE.PlaneGeometry(0.5, 0.5);
  const q2 = new THREE.PlaneGeometry(0.5, 0.5);
  q2.rotateY(Math.PI / 3);
  const q3 = new THREE.PlaneGeometry(0.5, 0.5);
  q3.rotateY((2 * Math.PI) / 3);
  const steamGeo = BufferGeometryUtils.mergeGeometries([q1, q2, q3], false);
  q1.dispose();
  q2.dispose();
  q3.dispose();

  const painted = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.06,
    bumpMap: bumpTex,
    bumpScale: 0.008,
  });
  const metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.86,
  });
  const snow = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.54,
    metalness: 0.03,
    bumpMap: bumpTex,
    bumpScale: 0.004,
  });
  const glass = new THREE.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.36,
    roughness: 0.08,
    metalness: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glow = new THREE.MeshStandardMaterial({
    map: glowTex,
    emissiveMap: glowTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.9,
    roughness: 0.25,
    metalness: 0.05,
  });
  const steamMat = new THREE.MeshStandardMaterial({
    map: steamTex,
    transparent: true,
    opacity: 0.22,
    roughness: 1.0,
    metalness: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // 4. Shared soft ground contact shadow for wheeled carts (body + 4 tire contact patches, 0 new shaders)
  const shCanvas = makeCanvas(128, 128);
  const shc = shCanvas.getContext('2d');
  shc.clearRect(0, 0, 128, 128);
  const shg = shc.createRadialGradient(64, 64, 10, 64, 64, 58);
  shg.addColorStop(0, 'rgba(12,16,24,0.44)');
  shg.addColorStop(0.65, 'rgba(12,16,24,0.22)');
  shg.addColorStop(1, 'rgba(12,16,24,0)');
  shc.fillStyle = shg;
  shc.beginPath(); shc.ellipse(64, 64, 56, 40, 0, 0, Math.PI * 2); shc.fill();
  for (const [tx, ty] of [[13, 36], [115, 36], [13, 92], [115, 92]]) {
    const tg = shc.createRadialGradient(tx, ty, 2, tx, ty, 19);
    tg.addColorStop(0, 'rgba(6,8,12,0.88)');
    tg.addColorStop(0.55, 'rgba(8,10,14,0.45)');
    tg.addColorStop(1, 'rgba(8,10,14,0)');
    shc.fillStyle = tg;
    shc.beginPath(); shc.ellipse(tx, ty, 11, 18, 0, 0, Math.PI * 2); shc.fill();
  }
  const cartShadowTex = new THREE.CanvasTexture(shCanvas);
  cartShadowTex.colorSpace = THREE.SRGBColorSpace;
  const cartShadowMat = new THREE.MeshBasicMaterial({
    map: cartShadowTex, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const cartShadowGeo = new THREE.PlaneGeometry(2.85, 1.85).rotateX(-Math.PI / 2);

  for (const m of [painted, metal, glass, snow]) melty(m);
  onSeason(({ snowy }) => { snow.visible = snowy; });
  _shared = { bumpTex, glowTex, steamTex, steamGeo, painted, metal, snow, glass, glow, steamMat, cartShadowMat, cartShadowGeo };
  return _shared;
}

// ---------------------------------------------------------------------------
// Geometry collector & normalized attribute helpers
// ---------------------------------------------------------------------------

function normalizeGeo(rawGeo, colorHex, topColorHex = null, glowIndex = -1, uvRect = null) {
  const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') {
      g.deleteAttribute(name);
    }
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position;
  const count = pos.count;

  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  const uv = g.attributes.uv;
  if (glowIndex >= 0) {
    const uCenter = (glowIndex + 0.5) / 16;
    for (let i = 0; i < count; i++) {
      uv.setXY(i, uCenter, 0.5);
    }
  } else if (uvRect) {
    const [u0, v0, u1, v1] = uvRect;
    for (let i = 0; i < count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
    }
  }

  const colors = new Float32Array(count * 3);
  const cBottom = new THREE.Color(colorHex);
  if (topColorHex !== null && topColorHex !== undefined) {
    const cTop = new THREE.Color(topColorHex);
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < count; i++) {
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const span = Math.max(1e-4, maxY - minY);
    for (let i = 0; i < count; i++) {
      const t = (pos.getY(i) - minY) / span;
      _tmpColor.copy(cBottom).lerp(cTop, t);
      colors[i * 3] = _tmpColor.r;
      colors[i * 3 + 1] = _tmpColor.g;
      colors[i * 3 + 2] = _tmpColor.b;
    }
  } else {
    for (let i = 0; i < count; i++) {
      colors[i * 3] = cBottom.r;
      colors[i * 3 + 1] = cBottom.g;
      colors[i * 3 + 2] = cBottom.b;
    }
  }
  if (ICY.has(colorHex)) for (let i = 2; i < colors.length; i += 3) colors[i] += MELT;
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

class PartCollector {
  constructor() {
    this.buckets = { painted: [], metal: [], snow: [], glass: [], glow: [], sign: [] };
  }

  add(bucket, rawGeo, opts = {}) {
    const {
      pos = [0, 0, 0],
      rot = [0, 0, 0],
      scale = [1, 1, 1],
      color = 0xffffff,
      topColor = null,
      glowIndex = -1,
      uvRect = null,
      disposeRaw = true,
    } = opts;
    const g = normalizeGeo(rawGeo, color, topColor, glowIndex, uvRect);
    if (disposeRaw) rawGeo.dispose();

    _tmpPos.set(pos[0], pos[1], pos[2]);
    _tmpEuler.set(rot[0], rot[1], rot[2]);
    _tmpQuat.setFromEuler(_tmpEuler);
    _tmpScale.set(scale[0], scale[1], scale[2]);
    _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
    g.applyMatrix4(_tmpMat);
    this.buckets[bucket].push(g);
  }

  addRoundedBox(bucket, w, h, d, r = 0.025, opts = {}, seg = 2) {
    const radius = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
    const geo = new RoundedBoxGeometry(w, h, d, seg, radius);
    this.add(bucket, geo, opts);
  }

  addCyl(bucket, rt, rb, h, seg = 14, opts = {}) {
    const geo = new THREE.CylinderGeometry(rt, rb, h, seg);
    this.add(bucket, geo, opts);
  }

  addSphere(bucket, r, ws = 12, hs = 9, opts = {}) {
    const geo = new THREE.SphereGeometry(r, ws, hs);
    this.add(bucket, geo, opts);
  }

  addCone(bucket, r, h, seg = 10, opts = {}) {
    const geo = new THREE.ConeGeometry(r, h, seg);
    this.add(bucket, geo, opts);
  }

  addLathe(bucket, pts, seg = 16, opts = {}) {
    const v2 = pts.map(([x, y]) => new THREE.Vector2(x, y));
    const geo = new THREE.LatheGeometry(v2, seg);
    this.add(bucket, geo, opts);
  }

  addTube(bucket, pts, r = 0.02, tubSeg = 14, radSeg = 7, opts = {}, closed = false) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), closed);
    const geo = new THREE.TubeGeometry(curve, tubSeg, r, radSeg, closed);
    this.add(bucket, geo, opts);
  }

  addExtrude(bucket, shape, depth, bevel = 0.015, opts = {}) {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 10,
    });
    this.add(bucket, geo, opts);
  }

  addSignPlane(w, h, uvRect, opts = {}) {
    const geo = new THREE.PlaneGeometry(w, h);
    this.add('sign', geo, { ...opts, color: 0xffffff, uvRect });
  }

  merge() {
    const out = {};
    for (const [name, list] of Object.entries(this.buckets)) {
      if (list.length === 0) continue;
      const merged = BufferGeometryUtils.mergeGeometries(list, false);
      for (const g of list) g.dispose();
      merged.computeBoundingSphere();
      merged.computeBoundingBox();
      out[name] = merged;
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Organic snow, icicles, marigolds, fairy bulbs, and street food helpers
// ---------------------------------------------------------------------------

function addSnowPillow(c, w, d, thickness, pos, rot = [0, 0, 0], seed = 1, bucket = 'snow') {
  const rng = mulberry32(seed);
  const segX = Math.max(4, Math.round(w * 5));
  const segZ = Math.max(4, Math.round(d * 5));
  const geo = new RoundedBoxGeometry(w, thickness, d, 3, Math.min(thickness * 0.48, 0.08));
  // Subdivide top feel by adding slight organic displacement on vertices
  const posAttr = geo.attributes.position;
  const p1 = rng() * 6.28;
  const p2 = rng() * 6.28;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const nx = x / (w * 0.5 || 1);
    const nz = z / (d * 0.5 || 1);
    const edgeDrop = Math.max(0, (nx * nx + nz * nz - 0.55) * 0.35);
    const wave =
      Math.sin(x * 3.1 + p1) * Math.cos(z * 2.7 + p2) * (thickness * 0.24) +
      Math.sin((x + z) * 5.2 + p1) * (thickness * 0.08);
    if (y > 0) {
      posAttr.setY(i, Math.max(0, y + wave - edgeDrop * thickness));
    } else {
      posAttr.setY(i, y - edgeDrop * thickness * 0.6);
    }
  }
  geo.computeVertexNormals();
  // Slight cool blue underside tint -> bright snow top
  void segX;
  void segZ;
  c.add(bucket, geo, { pos, rot, color: 0xc8daf0, topColor: 0xf7fbff });
}

function addIcicles(c, p0, p1, count = 10, maxLen = 0.19, seed = 1, bucket = 'glass') {
  const rng = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.25 + rng() * 0.5) / count;
    const x = THREE.MathUtils.lerp(p0[0], p1[0], t);
    const y = THREE.MathUtils.lerp(p0[1], p1[1], t);
    const z = THREE.MathUtils.lerp(p0[2], p1[2], t);
    const len = maxLen * (0.45 + rng() * 0.65);
    const rad = 0.011 + rng() * 0.01;
    c.addCone(bucket, rad, len, 6, {
      pos: [x, y - len * 0.45, z],
      rot: [Math.PI, 0, (rng() - 0.5) * 0.08],
      color: 0xd9f1ff,
      topColor: 0xffffff,
    });
  }
}

function addMarigolds(c, p0, p1, sag = 0.16, count = 11, seed = 7) {
  const rng = mulberry32(seed);
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const x = THREE.MathUtils.lerp(p0[0], p1[0], t);
    const y = THREE.MathUtils.lerp(p0[1], p1[1], t) - Math.sin(t * Math.PI) * sag;
    const z = THREE.MathUtils.lerp(p0[2], p1[2], t);
    pts.push([x, y, z]);
  }
  c.addTube('painted', pts, 0.008, 12, 5, { color: 0x2f5e24 });
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = THREE.MathUtils.lerp(p0[0], p1[0], t);
    const y = THREE.MathUtils.lerp(p0[1], p1[1], t) - Math.sin(t * Math.PI) * sag;
    const z = THREE.MathUtils.lerp(p0[2], p1[2], t);
    const isOrange = i % 2 === 0;
    const geo = new THREE.IcosahedronGeometry(0.036 + rng() * 0.008, 1);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const s = 0.85 + rng() * 0.3;
      p.setXYZ(k, p.getX(k) * s, p.getY(k) * s, p.getZ(k) * s);
    }
    geo.computeVertexNormals();
    c.add('painted', geo, {
      pos: [x, y - 0.01, z],
      color: isOrange ? 0xff7700 : 0xffbe0b,
      topColor: isOrange ? 0xffaa2b : 0xffe45e,
    });
    if (i % 2 === 1) {
      // Mango leaf accent
      c.addRoundedBox('painted', 0.022, 0.055, 0.006, 0.003, {
        pos: [x + 0.018, y - 0.032, z],
        rot: [0.1, 0, -0.35],
        color: 0x2d7a2f,
      }, 1);
    }
  }
}

function addBulbString(c, p0, p1, sag = 0.14, count = 9, palette = [0, 1, 2, 3, 4, 5]) {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push([
      THREE.MathUtils.lerp(p0[0], p1[0], t),
      THREE.MathUtils.lerp(p0[1], p1[1], t) - Math.sin(t * Math.PI) * sag,
      THREE.MathUtils.lerp(p0[2], p1[2], t),
    ]);
  }
  c.addTube('painted', pts, 0.007, 12, 5, { color: 0x1e2226 });
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = THREE.MathUtils.lerp(p0[0], p1[0], t);
    const y = THREE.MathUtils.lerp(p0[1], p1[1], t) - Math.sin(t * Math.PI) * sag;
    const z = THREE.MathUtils.lerp(p0[2], p1[2], t);
    c.addCyl('painted', 0.012, 0.014, 0.022, 8, { pos: [x, y - 0.012, z], color: 0x22252a });
    c.addSphere('glow', 0.024, 8, 7, {
      pos: [x, y - 0.034, z],
      scale: [0.88, 1.22, 0.88],
      glowIndex: palette[i % palette.length],
    });
  }
}

function addBrassKettle(c, pos, scale = 1, rotY = 0.3) {
  const g = new PartCollector();
  // Bulbous traditional brass chai kettle
  g.addLathe('metal', [
    [0.0, 0.0],
    [0.105, 0.0],
    [0.135, 0.04],
    [0.138, 0.11],
    [0.095, 0.19],
    [0.072, 0.23],
    [0.088, 0.25],
    [0.076, 0.255],
    [0.072, 0.22],
  ], 18, { color: 0xd99b26, topColor: 0xf4c554 });
  // Domed lid + knob
  g.addLathe('metal', [
    [0.0, 0.295],
    [0.018, 0.29],
    [0.02, 0.275],
    [0.055, 0.262],
    [0.078, 0.246],
    [0.0, 0.246],
  ], 16, { color: 0xe6ad35, topColor: 0xffd56a });
  // Curved spout
  g.addTube('metal', [
    [0.11, 0.08, 0],
    [0.165, 0.13, 0],
    [0.19, 0.21, 0],
    [0.215, 0.245, 0],
  ], 0.016, 10, 8, { color: 0xdca02a });
  // Top carry handle
  g.addTube('metal', [
    [-0.085, 0.22, 0],
    [-0.09, 0.33, 0],
    [0.0, 0.365, 0],
    [0.09, 0.33, 0],
    [0.085, 0.22, 0],
  ], 0.011, 14, 7, { color: 0x3b2a1e });

  for (const [bucket, list] of Object.entries(g.buckets)) {
    for (const geo of list) {
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(...pos),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)),
        new THREE.Vector3(scale, scale, scale)
      );
      geo.applyMatrix4(m);
      c.buckets[bucket].push(geo);
    }
  }
}

function addWireGlassCarrier(c, pos) {
  const [x, y, z] = pos;
  const ringR = 0.135;
  // Base tray + rim rings
  c.addCyl('metal', ringR, ringR, 0.008, 16, { pos: [x, y + 0.006, z], color: 0xc2ccd6 });
  c.add('metal', new THREE.TorusGeometry(ringR, 0.005, 6, 18), {
    pos: [x, y + 0.065, z],
    rot: [Math.PI / 2, 0, 0],
    color: 0xd4dde6,
  });
  // Arched carry handle
  c.addTube('metal', [
    [x - ringR, y + 0.065, z],
    [x - ringR * 0.7, y + 0.21, z],
    [x, y + 0.25, z],
    [x + ringR * 0.7, y + 0.21, z],
    [x + ringR, y + 0.065, z],
  ], 0.0055, 12, 6, { color: 0xd4dde6 });
  // 6 small chai cutting glasses inside
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const gx = x + Math.cos(a) * 0.075;
    const gz = z + Math.sin(a) * 0.075;
    c.addCyl('glass', 0.028, 0.021, 0.078, 10, { pos: [gx, y + 0.048, gz], color: 0xe6f4ff });
    c.addCyl('painted', 0.024, 0.019, 0.052, 10, { pos: [gx, y + 0.036, gz], color: 0xc87d3c });
  }
}

function addBurnerStove(c, pos, mode = 'gas') {
  const [x, y, z] = pos;
  // Iron trivet stand
  c.addRoundedBox('metal', 0.34, 0.022, 0.34, 0.008, { pos: [x, y + 0.012, z], color: 0x26292e });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    c.addCyl('metal', 0.012, 0.015, 0.09, 8, {
      pos: [x + Math.cos(a) * 0.14, y + 0.055, z + Math.sin(a) * 0.14],
      color: 0x2f333a,
    });
  }
  c.add('metal', new THREE.TorusGeometry(0.125, 0.012, 6, 16), {
    pos: [x, y + 0.105, z],
    rot: [Math.PI / 2, 0, 0],
    color: 0x3b4048,
  });
  // Burner head + blue/orange flame
  c.addCyl('metal', 0.055, 0.045, 0.04, 12, { pos: [x, y + 0.055, z], color: 0xc49538 });
  c.add('glow', new THREE.TorusGeometry(0.05, 0.013, 6, 14), {
    pos: [x, y + 0.088, z],
    rot: [Math.PI / 2, 0, 0],
    glowIndex: 7,
  });
  if (mode === 'kerosene') {
    // Classic brass pressurized kerosene tank beside/under burner
    c.addLathe('metal', [
      [0, 0], [0.095, 0], [0.105, 0.04], [0.095, 0.09], [0.04, 0.11], [0, 0.11],
    ], 14, { pos: [x - 0.19, y + 0.005, z + 0.04], color: 0xd09228, topColor: 0xf2c155 });
  }
}

function addLpgCylinder(c, pos, color = 0xc92a2a) {
  const [x, y, z] = pos;
  c.addLathe('painted', [
    [0, 0], [0.14, 0], [0.145, 0.03], [0.16, 0.05],
    [0.16, 0.42], [0.13, 0.51], [0.05, 0.55], [0.05, 0.58], [0, 0.58],
  ], 16, { pos: [x, y, z], color, topColor: color });
  // Top guard ring
  c.add('painted', new THREE.TorusGeometry(0.095, 0.014, 7, 14), {
    pos: [x, y + 0.63, z],
    rot: [Math.PI / 2, 0, 0],
    color,
  });
  c.addCyl('metal', 0.025, 0.025, 0.07, 10, { pos: [x, y + 0.6, z], color: 0xd4a438 });
}

function addSteelDabbas(c, items) {
  for (const { pos, r = 0.09, h = 0.16, color = 0xdbe3ea, lidColor = 0xc5d0da } of items) {
    const [x, y, z] = pos;
    c.addCyl('metal', r, r * 0.96, h, 16, { pos: [x, y + h * 0.5, z], color });
    c.addCyl('metal', r * 1.04, r * 1.04, 0.024, 16, { pos: [x, y + h + 0.008, z], color: lidColor });
    c.addSphere('metal', 0.016, 8, 6, { pos: [x, y + h + 0.028, z], color: 0xe6edf4 });
  }
}

function addGlassShowcase(c, pos, w, h, d) {
  const [x, y, z] = pos;
  const post = 0.022;
  // 4 stainless corner posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      c.addRoundedBox('metal', post, h, post, 0.005, {
        pos: [x + sx * (w * 0.5 - post * 0.5), y + h * 0.5, z + sz * (d * 0.5 - post * 0.5)],
        color: 0xd4dde5,
      }, 1);
    }
  }
  // Top & mid frame
  c.addRoundedBox('metal', w, 0.02, d, 0.006, { pos: [x, y + h, z], color: 0xd4dde5 }, 1);
  // Front & side glass panes
  c.addRoundedBox('glass', w - 0.03, h - 0.03, 0.01, 0.002, {
    pos: [x, y + h * 0.5, z + d * 0.5 - 0.01],
    color: 0xdcf0ff,
  }, 1);
  for (const sx of [-1, 1]) {
    c.addRoundedBox('glass', 0.01, h - 0.03, d - 0.03, 0.002, {
      pos: [x + sx * (w * 0.5 - 0.01), y + h * 0.5, z],
      color: 0xdcf0ff,
    }, 1);
  }
}

function addStackedPav(c, pos, cols = 3, rows = 2, layers = 2) {
  const [x0, y0, z0] = pos;
  const pw = 0.088;
  const ph = 0.068;
  const pd = 0.088;
  for (let ly = 0; ly < layers; ly++) {
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        c.addRoundedBox('painted', pw, ph, pd, 0.024, {
          pos: [
            x0 + (col - (cols - 1) * 0.5) * (pw * 0.96),
            y0 + ph * 0.5 + ly * (ph * 0.92),
            z0 + (r - (rows - 1) * 0.5) * (pd * 0.96),
          ],
          color: 0xd99b52,
          topColor: 0xb86624,
        }, 2);
      }
    }
  }
}

function addHangingSnacks(c, pos, count = 5, atlasRects) {
  const [x, y, z] = pos;
  c.addCyl('painted', 0.005, 0.005, count * 0.145 + 0.05, 6, {
    pos: [x, y - (count * 0.145) * 0.5, z],
    color: 0x333333,
  });
  for (let i = 0; i < count; i++) {
    const py = y - i * 0.145 - 0.07;
    const rect = atlasRects[i % atlasRects.length];
    // Puffy foil packet backing + sign face
    c.addRoundedBox('painted', 0.115, 0.135, 0.036, 0.015, {
      pos: [x, py, z],
      rot: [0, (i % 2 === 0 ? 0.08 : -0.08), 0],
      color: 0xd0d4dc,
    }, 2);
    c.addSignPlane(0.108, 0.128, rect, {
      pos: [x, py, z + 0.0195],
      rot: [0, (i % 2 === 0 ? 0.08 : -0.08), 0],
    });
  }
}

// ---------------------------------------------------------------------------
// Gujarati Canvas Sign Atlas Generator (cached per stall id)
// ---------------------------------------------------------------------------

const _stallAtlasCache = new Map();

function drawOrnateBorder(ctx, x, y, w, h, borderCol, accentCol) {
  ctx.save();
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 8;
  ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
  ctx.strokeStyle = accentCol;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 22, y + 22, w - 44, h - 44);

  // Decorative corner lotus petals
  const corners = [
    [x + 24, y + 24],
    [x + w - 24, y + 24],
    [x + 24, y + h - 24],
    [x + w - 24, y + h - 24],
  ];
  ctx.fillStyle = accentCol;
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function getStallAtlas(id) {
  if (_stallAtlasCache.has(id)) return _stallAtlasCache.get(id);

  const canvas = makeCanvas(1024, 1024);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff5dc';
  ctx.fillRect(0, 0, 1024, 1024);

  const themes = {
    chai: {
      bg: '#135c56', border: '#ffb703', accent: '#fb8500',
      title: 'વડોદરા સ્પેશિયલ કીટલી ચા',
      sub: 'ગરમાગરમ અદરક • ઈલાયચી • મસાલા ચા',
      tag: 'બરફમાં ગરમાવો • રેજાઈના બ્રાન્ચ',
      panelBg: '#d95d16', panelText: 'શુદ્ધ દૂધ અને દેશી મસાલાની ચા',
    },
    sevusal: {
      bg: '#a31621', border: '#ffd166', accent: '#ff9f1c',
      title: 'શ્રીજી વડોદરા સેવ ઉસળ',
      sub: 'તીખી તરી • ક્રિસ્પી સેવ • બટર પાંવ',
      tag: 'વડોદરાનો અસલી સ્વાદ હવે રેજાઈનામાં!',
      panelBg: '#f4a261', panelText: 'તીખું તમતમતું સેવ ઉસળ • ગરમ તરી',
    },
    dabeli: {
      bg: '#8a2314', border: '#ffbe0b', accent: '#fb5607',
      title: 'સ્વાદિષ્ટ કચ્છી દાબેલી',
      sub: 'મસાલા શીંગ • દાડમ • બટર ટોસ્ટ',
      tag: 'ગરમ તવા પર બનેલી તાજી દાબેલી',
      panelBg: '#e07a2b', panelText: 'મીઠી-તીખી ચટણી અને મસાલા શીંગ',
    },
    khaman: {
      bg: '#1f6e3d', border: '#ffe14d', accent: '#ff9f1c',
      title: 'સુરતી-વડોદરા ખમણ હાઉસ',
      sub: 'વાટી દાળના પોચા ખમણ • સેવ ખમણી • લોચો',
      tag: 'કઢી અને તળેલા મરચાં સાથે ગરમાગરમ',
      panelBg: '#f6bd27', panelText: 'વરાળથી બનેલા તાજા ખમણ',
    },
    panipuri: {
      bg: '#7a1954', border: '#64dfdf', accent: '#ffd166',
      title: 'ચટાકેદાર પાણીપુરી',
      sub: 'ફુદીનો • આમલી • લસણ • ગરમ રગડો',
      tag: 'ભાઈ, એક સૂકી પુરી બોનસ આપજો!',
      panelBg: '#1b8a9c', panelText: 'શુદ્ધ મિનરલ પાણી • ક્રિસ્પી પુરી',
    },
    vadapav: {
      bg: '#1e3a6e', border: '#ff9f1c', accent: '#ffdd4a',
      title: 'ગરમ બટાકા વડાપાઉં',
      sub: 'લસણની સૂકી ચટણી • તળેલા મરચાં',
      tag: 'ઠંડીમાં ગરમ બટાકા વડાનો ચટાકો!',
      panelBg: '#e76f24', panelText: 'તાજા તળેલા વડા અને બટર પાંવ',
    },
    paan: {
      bg: '#0c4f38', border: '#f4c430', accent: '#ff6b6b',
      title: 'રંગીલો પાન ગલ્લો',
      sub: 'બનારસી મીઠું પાન • મુખવાસ • સોડા',
      tag: 'અહીં ઉધાર બંધ છે — કાલે આવજો!',
      panelBg: '#b52323', panelText: 'શુદ્ધ ગુલકંદ અને વડોદરા મુખવાસ',
    },
    dhaba: {
      bg: '#8c2214', border: '#ffcf33', accent: '#00a896',
      title: 'મામા-ભાણિયા હાઈવે ઢાબો',
      sub: 'કાઠિયાવાડી • પંજાબી • તંદૂરી રોટી • ૨૪ કલાક',
      tag: 'વડોદરા થી રેજાઈના હાઈવે સ્વાદ સ્ટોપ',
      panelBg: '#115e59', panelText: 'તાજું તંદૂરી ભોજન • ગરમ ચા • ખાટલા બેઠક',
    },
    kulfi: {
      bg: '#0b4f8c', border: '#90e0ef', accent: '#ff70a6',
      title: 'હિમાલય માટલા કુલ્ફી',
      sub: 'કેસર પિસ્તા • માવા મલાઈ • રોઝ ફાલુદા',
      tag: '-૨૫°C બરફમાં પણ ફુલ ચાલુ! ફ્રીજની જરૂર નથી!',
      panelBg: '#1a85c7', panelText: 'બહાર બરફવર્ષા • અંદર કેસર મલાઈ',
    },
    undhiyu: {
      bg: '#2c5e2e', border: '#ffc83d', accent: '#e05a2b',
      title: 'શિયાળુ માટલા ઊંધિયું',
      sub: 'સુરતી પાપડી • રતાળુ • મુઠિયા • ગરમ જલેબી',
      tag: 'શિયાળાનો અસલી ગુજરાતી રાજા!',
      panelBg: '#b8421b', panelText: 'માટલામાં પકવેલું અસલી ઊંધિયું',
    },
  };

  const t = themes[id];

  // 1. Main Fascia Signboard: Y = 0..256 (UV v: 0.75..1.0)
  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, 1024, 256);
  drawOrnateBorder(ctx, 0, 0, 1024, 256, t.border, t.accent);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff9e6';
  ctx.font = '800 66px "Baloo Bhai 2", sans-serif';
  ctx.fillText(t.title, 512, 84);

  ctx.fillStyle = t.border;
  ctx.font = '700 32px "Baloo Bhai 2", sans-serif';
  ctx.fillText(t.sub, 512, 152);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 24px "Baloo Bhai 2", sans-serif';
  ctx.fillText(`${STALLS[id].en.toUpperCase()}  •  ${t.tag}`, 512, 206);

  // 2. Menu Board: X = 0..512, Y = 256..768 (UV u: 0..0.5, v: 0.25..0.75)
  ctx.fillStyle = '#182420';
  ctx.fillRect(0, 256, 512, 512);
  drawOrnateBorder(ctx, 0, 256, 512, 512, t.border, t.accent);

  ctx.fillStyle = t.border;
  ctx.font = '800 40px "Baloo Bhai 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('આજનું મેનૂ • MENU', 256, 316);

  ctx.strokeStyle = t.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(45, 348);
  ctx.lineTo(467, 348);
  ctx.stroke();

  STALLS[id].menu.forEach((item, idx) => {
    const ry = 408 + idx * 82;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff5d6';
    ctx.font = '700 30px "Baloo Bhai 2", sans-serif';
    ctx.fillText(item.gu, 38, ry);
    ctx.fillStyle = '#a9c7bc';
    ctx.font = '500 20px "Baloo Bhai 2", sans-serif';
    ctx.fillText(item.en, 38, ry + 32);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 32px "Baloo Bhai 2", sans-serif';
    ctx.fillText(`$${item.price}`, 474, ry + 8);
  });

  // 3. Decorative Cart Skirt / Truck-art Panel: X = 512..1024, Y = 256..576 (UV u: 0.5..1.0, v: 0.4375..0.75)
  ctx.fillStyle = t.panelBg;
  ctx.fillRect(512, 256, 512, 320);
  drawOrnateBorder(ctx, 512, 256, 512, 320, '#fff4cc', t.border);
  // Geometric diamond pattern
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let dx = 560; dx < 980; dx += 64) {
    ctx.beginPath();
    ctx.moveTo(dx, 286);
    ctx.lineTo(dx + 22, 316);
    ctx.lineTo(dx, 346);
    ctx.lineTo(dx - 22, 316);
    ctx.closePath();
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Baloo Bhai 2", sans-serif';
  ctx.fillText(t.panelText, 768, 415);
  ctx.fillStyle = '#ffe58f';
  ctx.font = '700 26px "Baloo Bhai 2", sans-serif';
  ctx.fillText('તાજું • ચોખ્ખું • અસલી વડોદરા સ્વાદ', 768, 485);

  // 4. Four Namkeen / Snack Packets: X = 512..1024, Y = 576..1024
  const snacks = [
    { bg: '#e63946', band: '#ffd166', gu: 'તીખી સેવ', en: 'BARODA SEV' },
    { bg: '#2a9d8f', band: '#fff3b0', gu: 'મસાલા શીંગ', en: 'SPICY PEANUT' },
    { bg: '#f4a261', band: '#7f1d1d', gu: 'બટાકા વેફર', en: 'MASALA CHIPS' },
    { bg: '#7209b7', band: '#ffbe0b', gu: 'ચેવડો મિક્સ', en: 'CHEVDO MIX' },
  ];
  snacks.forEach((s, i) => {
    const sx = 512 + (i % 2) * 256;
    const sy = 576 + Math.floor(i / 2) * 224;
    ctx.fillStyle = s.bg;
    ctx.fillRect(sx, sy, 256, 224);
    ctx.fillStyle = s.band;
    ctx.fillRect(sx + 16, sy + 56, 224, 96);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(sx + 8, sy + 8, 240, 208);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1d1d1d';
    ctx.font = '800 32px "Baloo Bhai 2", sans-serif';
    ctx.fillText(s.gu, sx + 128, sy + 96);
    ctx.font = '700 20px "Baloo Bhai 2", sans-serif';
    ctx.fillText(s.en, sx + 128, sy + 132);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px "Baloo Bhai 2", sans-serif';
    ctx.fillText('100% CRISP', sx + 128, sy + 188);
  });

  // 5. Lower-left funny sticker strip: X = 0..512, Y = 768..1024
  ctx.fillStyle = '#fff3b0';
  ctx.fillRect(0, 768, 512, 256);
  drawOrnateBorder(ctx, 0, 768, 512, 256, '#c1121f', '#1d3557');
  ctx.fillStyle = '#c1121f';
  ctx.font = '800 38px "Baloo Bhai 2", sans-serif';
  ctx.fillText('ગરમ ખાવ, ઠંડી ભગાવો!', 256, 854);
  ctx.fillStyle = '#1d3557';
  ctx.font = '700 26px "Baloo Bhai 2", sans-serif';
  ctx.fillText('REGINA WINTER SPECIAL • NO UDHAR', 256, 926);

  const tex = leanTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.56,
    metalness: 0.05,
  });
  const entry = { tex, mat };
  _stallAtlasCache.set(id, entry);
  return entry;
}

const UV_RECTS = {
  fascia: [0.005, 0.755, 0.995, 0.995],
  menu: [0.005, 0.255, 0.495, 0.745],
  panel: [0.505, 0.442, 0.995, 0.745],
  sticker: [0.005, 0.005, 0.495, 0.245],
  snack0: [0.505, 0.224, 0.745, 0.433],
  snack1: [0.755, 0.224, 0.995, 0.433],
  snack2: [0.505, 0.005, 0.745, 0.214],
  snack3: [0.755, 0.005, 0.995, 0.214],
};
const SNACK_RECTS = [UV_RECTS.snack0, UV_RECTS.snack1, UV_RECTS.snack2, UV_RECTS.snack3];

// ---------------------------------------------------------------------------
// Standard Indian Street Cart (Lari) Builder
// ---------------------------------------------------------------------------

function buildLariBase(c, {
  w = 2.05,
  d = 1.12,
  counterY = 0.92,
  roofY = 2.42,
  bodyColor = 0x1e6b63,
  trimColor = 0xf4a226,
  tarpColorA = 0x1a569e,
  tarpColorB = 0xf27d16,
  seed = 1,
}) {
  const wheelR = 0.28;
  const deckY = 0.34;
  const bodyH = counterY - deckY;

  // 4 Spoked cart wheels mounted cleanly outside the body & trim rail
  const wheelX = w * 0.5 + 0.085;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wx = sx * wheelX;
      const wz = sz * (d * 0.36);
      // Rubber tire ring
      c.add('painted', new THREE.TorusGeometry(wheelR - 0.035, 0.038, 12, 36), {
        pos: [wx, wheelR, wz],
        rot: [0, Math.PI / 2, 0],
        color: 0x202226,
      });
      // Painted rim + hub
      c.add('metal', new THREE.TorusGeometry(wheelR - 0.068, 0.015, 10, 36), {
        pos: [wx, wheelR, wz],
        rot: [0, Math.PI / 2, 0],
        color: trimColor,
      });
      c.addCyl('metal', 0.045, 0.045, 0.06, 16, {
        pos: [wx, wheelR, wz],
        rot: [0, 0, Math.PI / 2],
        color: 0x444952,
      });
      for (let sp = 0; sp < 6; sp++) {
        const sa = (sp / 6) * Math.PI;
        c.addCyl('metal', 0.008, 0.008, (wheelR - 0.07) * 2, 6, {
          pos: [wx, wheelR, wz],
          rot: [sa, 0, 0],
          color: 0xaab4be,
        });
      }
      // Small mounting bracket connecting axle to deck underside
      c.addRoundedBox('metal', 0.06, deckY - wheelR + 0.03, 0.08, 0.008, {
        pos: [sx * (w * 0.44), (wheelR + deckY) * 0.5, wz],
        color: 0x2b2e33,
      }, 1);
    }
  }
  // Axles & chassis frame spanning cleanly to the outer wheels
  for (const sz of [-1, 1]) {
    c.addCyl('metal', 0.02, 0.02, wheelX * 2 + 0.06, 8, {
      pos: [0, wheelR, sz * (d * 0.36)],
      rot: [0, 0, Math.PI / 2],
      color: 0x2b2e33,
    });
  }
  // Side push handles (+X and -X ends)
  for (const sx of [-1, 1]) {
    c.addTube('metal', [
      [sx * (w * 0.48), deckY + 0.08, -d * 0.36],
      [sx * (w * 0.62), deckY + 0.14, -d * 0.34],
      [sx * (w * 0.62), deckY + 0.14, d * 0.34],
      [sx * (w * 0.48), deckY + 0.08, d * 0.36],
    ], 0.016, 10, 6, { color: 0x4b525c });
  }

  // Cart lower deck + rounded cabinet body (leaving lower shelf alcove)
  c.addRoundedBox('painted', w, 0.06, d, 0.02, { pos: [0, deckY, 0], color: 0x4d3726 }, 2);
  // Front & side painted body panels (with open back lower cubby for gas cylinder/storage)
  c.addRoundedBox('painted', w - 0.06, bodyH - 0.02, d * 0.48, 0.028, {
    pos: [0, deckY + bodyH * 0.5, d * 0.22],
    color: bodyColor,
  }, 2);
  for (const sx of [-1, 1]) {
    c.addRoundedBox('painted', 0.06, bodyH - 0.02, d - 0.06, 0.02, {
      pos: [sx * (w * 0.5 - 0.045), deckY + bodyH * 0.5, 0],
      color: bodyColor,
    }, 2);
  }
  // Decorative trim rails
  c.addRoundedBox('painted', w + 0.02, 0.045, d + 0.02, 0.016, {
    pos: [0, deckY + 0.05, 0],
    color: trimColor,
  }, 2);
  // Brushed stainless-steel counter top
  c.addRoundedBox('metal', w + 0.06, 0.045, d + 0.06, 0.018, {
    pos: [0, counterY, 0],
    color: 0xd0d9e2,
    topColor: 0xe6eef6,
  }, 2);

  // Front decorative painted skirt panel + double-sided menu/sticker boards
  c.addSignPlane(w * 0.72, bodyH * 0.66, UV_RECTS.panel, {
    pos: [0, deckY + bodyH * 0.5, d * 0.465],
  });
  c.addRoundedBox('painted', 0.46, 0.52, 0.025, 0.01, {
    pos: [w * 0.5 + 0.01, counterY + 0.45, 0.05],
    rot: [0, Math.PI / 2, 0],
    color: 0x1a1e24,
  }, 1);
  c.addSignPlane(0.42, 0.48, UV_RECTS.menu, {
    pos: [w * 0.5 + 0.025, counterY + 0.45, 0.05],
    rot: [0, Math.PI / 2, 0],
  });
  c.addSignPlane(0.42, 0.48, UV_RECTS.menu, {
    pos: [w * 0.5 - 0.005, counterY + 0.45, 0.05],
    rot: [0, -Math.PI / 2, 0],
  });

  // 4 Corner steel/bamboo canopy poles
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * (w * 0.47);
      const pz = sz * (d * 0.46);
      const h = (sz > 0 ? roofY : roofY - 0.14) - counterY;
      c.addCyl('metal', 0.02, 0.022, h, 8, {
        pos: [px, counterY + h * 0.5, pz],
        color: 0x7c8794,
      });
    }
  }

  // Fascia Gujarati signboard positioned cleanly below the tarp lip so title is 100% unobstructed!
  const fasciaY = roofY - 0.37;
  c.addRoundedBox('painted', w * 0.94, 0.34, 0.032, 0.012, {
    pos: [0, fasciaY, d * 0.48],
    color: 0x20262b,
  }, 2);
  c.addSignPlane(w * 0.9, 0.30, UV_RECTS.fascia, {
    pos: [0, fasciaY, d * 0.5],
  });

  // Sloped striped tarpaulin canopy
  const tarpW = w + 0.36;
  const tarpD = d + 0.42;
  const strips = 7;
  const stripW = tarpW / strips;
  for (let i = 0; i < strips; i++) {
    const sx = -tarpW * 0.5 + (i + 0.5) * stripW;
    const col = i % 2 === 0 ? tarpColorA : tarpColorB;
    c.addRoundedBox('painted', stripW + 0.005, 0.032, tarpD, 0.014, {
      pos: [sx, roofY - 0.01, 0.03],
      rot: [0.11, 0, 0],
      color: col,
    }, 2);
  }
  // Overhanging scalloped front/side tarp valance flaps (above fasciaY)
  for (const sz of [-1, 1]) {
    c.addRoundedBox('painted', tarpW, 0.09, 0.024, 0.01, {
      pos: [0, roofY - (sz > 0 ? 0.04 : 0.16), sz * (tarpD * 0.5 - 0.01) + 0.03],
      rot: [0.12 * sz, 0, 0],
      color: tarpColorB,
    }, 1);
  }

  // Snow pile on tarpaulin roof + glistening icicles along front & sides
  addSnowPillow(c, tarpW * 0.92, tarpD * 0.88, 0.11, [0, roofY + 0.05, 0.03], [0.11, 0, 0], seed * 13 + 3);
  addIcicles(c, [-tarpW * 0.46, roofY - 0.05, tarpD * 0.52], [tarpW * 0.46, roofY - 0.05, tarpD * 0.52], 12, 0.16, seed * 17 + 1);
  addIcicles(c, [-tarpW * 0.48, roofY - 0.09, -tarpD * 0.4], [-tarpW * 0.48, roofY - 0.02, tarpD * 0.45], 6, 0.14, seed * 19 + 2);
  addIcicles(c, [tarpW * 0.48, roofY - 0.09, -tarpD * 0.4], [tarpW * 0.48, roofY - 0.02, tarpD * 0.45], 6, 0.14, seed * 23 + 5);

  // Marigold garland below fascia + bright colored bulbs framing upper tarp lip!
  addMarigolds(c, [-w * 0.46, fasciaY - 0.19, d * 0.51], [w * 0.46, fasciaY - 0.19, d * 0.51], 0.10, 11, seed + 5);
  addBulbString(c, [-tarpW * 0.46, roofY - 0.01, tarpD * 0.5 + 0.06], [tarpW * 0.46, roofY - 0.01, tarpD * 0.5 + 0.06], 0.045, 11);
}

// ---------------------------------------------------------------------------
// Individual Stall Builders (all 10 stalls)
// ---------------------------------------------------------------------------

function buildStallGeometry(id, seed) {
  const c = new PartCollector();
  const lights = [];
  const steamEmitters = [];

  if (id === 'chai') {
    buildLariBase(c, {
      w: 2.05, d: 1.12, bodyColor: 0x165e58, trimColor: 0xffa62b,
      tarpColorA: 0x19538f, tarpColorB: 0xe66a17, seed,
    });
    // Kerosene + gas stove on left counter with active brass kettle
    addBurnerStove(c, [-0.52, 0.945, 0.02], 'kerosene');
    addBrassKettle(c, [-0.52, 1.055, 0.02], 1.18, 0.25);
    // Milk saucepan (tapeli) on second stove
    addBurnerStove(c, [-0.04, 0.945, -0.04], 'gas');
    c.addLathe('metal', [
      [0, 0], [0.11, 0], [0.125, 0.11], [0.135, 0.12], [0.115, 0.12], [0.11, 0.02], [0, 0.02],
    ], 16, { pos: [-0.04, 1.05, -0.04], color: 0xd6dfe8 });
    c.addCyl('painted', 0.108, 0.108, 0.015, 14, { pos: [-0.04, 1.14, -0.04], color: 0xe8d0a9 }); // creamy simmering chai
    // Wire glass carrier (chhika) with 6 chai glasses
    addWireGlassCarrier(c, [0.46, 0.945, 0.18]);
    // Stack of clay kulhads
    for (let k = 0; k < 4; k++) {
      c.addLathe('painted', [
        [0, 0], [0.022, 0], [0.035, 0.068], [0.029, 0.068], [0.018, 0.008], [0, 0.008],
      ], 10, { pos: [0.76, 0.945 + k * 0.028, 0.22], color: 0xb5653b });
    }
    // 3 Steel dabbas (chai patti, sugar, ginger-elaichi)
    addSteelDabbas(c, [
      { pos: [0.42, 0.945, -0.26], r: 0.085, h: 0.16 },
      { pos: [0.64, 0.945, -0.26], r: 0.085, h: 0.14 },
      { pos: [0.84, 0.945, -0.22], r: 0.068, h: 0.11 },
    ]);
    // Glass jar of maska buns / biscuits
    c.addCyl('glass', 0.085, 0.085, 0.19, 12, { pos: [0.76, 1.04, -0.02], color: 0xe3f3ff });
    c.addCyl('painted', 0.075, 0.075, 0.022, 12, { pos: [0.76, 1.145, -0.02], color: 0xd13434 });
    // LPG cylinder tucked under cart
    addLpgCylinder(c, [-0.45, 0.37, -0.08], 0xc92a2a);
    // Hanging namkeen packets on left pole
    addHangingSnacks(c, [-0.96, 1.9, 0.45], 5, SNACK_RECTS);

    lights.push({ pos: new THREE.Vector3(0, 2.02, 0.35), color: 0xffb84d });
    lights.push({ pos: new THREE.Vector3(-0.45, 1.12, 0.02), color: 0x4cc9ff });
    steamEmitters.push({ pos: [-0.30, 1.34, 0.02], count: 14, radius: 0.05, rise: 0.65, speed: 0.46 });
    steamEmitters.push({ pos: [-0.04, 1.18, -0.04], count: 10, radius: 0.09, rise: 0.55, speed: 0.42 });
  } else if (id === 'sevusal') {
    buildLariBase(c, {
      w: 2.25, d: 1.18, bodyColor: 0x9e1b24, trimColor: 0xffcb3b,
      tarpColorA: 0xc92a2a, tarpColorB: 0xf59f00, seed,
    });
    // Giant wide Vadodara tari kadai bubbling with spicy red gravy
    addBurnerStove(c, [-0.48, 0.945, 0.02], 'gas');
    c.addLathe('metal', [
      [0, 0], [0.16, 0.01], [0.28, 0.08], [0.33, 0.16], [0.31, 0.165], [0.26, 0.085], [0.14, 0.02], [0, 0.015],
    ], 20, { pos: [-0.48, 1.045, 0.02], color: 0xc8d2dc });
    c.addCyl('painted', 0.28, 0.22, 0.03, 18, { pos: [-0.48, 1.14, 0.02], color: 0xc92a14, topColor: 0xe8481c }); // rich red tari
    // Ladle resting in kadai
    c.addCyl('metal', 0.01, 0.01, 0.34, 8, { pos: [-0.32, 1.24, 0.08], rot: [0.2, 0, -0.7], color: 0xd9e2ec });
    // Tall steel container of crunchy yellow Sev + chopped onion/lemon bowls
    addSteelDabbas(c, [{ pos: [0.12, 0.945, -0.18], r: 0.135, h: 0.22 }]);
    c.addCyl('painted', 0.125, 0.125, 0.04, 14, { pos: [0.12, 1.15, -0.18], color: 0xf5c418 }); // mound of yellow sev
    c.addCyl('metal', 0.095, 0.065, 0.07, 12, { pos: [0.12, 0.98, 0.18], color: 0xd9e2ec });
    c.addSphere('painted', 0.07, 10, 8, { pos: [0.12, 1.01, 0.18], scale: [1.1, 0.5, 1.1], color: 0xd8a6c8 }); // chopped red onions
    // Glass showcase + stacked pav loaves
    addGlassShowcase(c, [0.64, 0.945, 0.04], 0.62, 0.42, 0.52);
    addStackedPav(c, [0.64, 0.955, 0.04], 4, 3, 2);
    addLpgCylinder(c, [-0.52, 0.37, -0.05], 0xd93829);
    addHangingSnacks(c, [-1.05, 1.9, 0.48], 5, SNACK_RECTS);

    lights.push({ pos: new THREE.Vector3(0, 2.02, 0.35), color: 0xffb347 });
    steamEmitters.push({ pos: [-0.48, 1.18, 0.02], count: 22, radius: 0.22, rise: 0.68, speed: 0.44 });
  } else if (id === 'dabeli') {
    buildLariBase(c, {
      w: 2.1, d: 1.15, bodyColor: 0xa8381b, trimColor: 0xffd166,
      tarpColorA: 0x227c44, tarpColorB: 0xf4a226, seed,
    });
    // Flat iron butter-toasting tava
    addBurnerStove(c, [-0.5, 0.945, 0.04], 'gas');
    c.addCyl('metal', 0.29, 0.28, 0.022, 20, { pos: [-0.5, 1.055, 0.04], color: 0x2a2d34 });
    // 3 toasted dabelis on the tava
    for (let i = 0; i < 3; i++) {
      c.addRoundedBox('painted', 0.1, 0.065, 0.1, 0.022, {
        pos: [-0.58 + i * 0.11, 1.095, 0.06 + (i % 2) * 0.08],
        color: 0xd99b52, topColor: 0xaa581d,
      }, 2);
    }
    // Iconic mounded spiced potato-dabeli masala tray with pomegranate & sev garnish
    c.addRoundedBox('metal', 0.42, 0.06, 0.36, 0.015, { pos: [0.08, 0.975, -0.05], color: 0xd5dfe8 }, 2);
    c.addSphere('painted', 0.16, 12, 8, {
      pos: [0.08, 1.01, -0.05], scale: [1.15, 0.42, 0.95], color: 0xc9521e, topColor: 0xf4c430,
    });
    // Pomegranate seed dots + peanuts
    for (let p = 0; p < 10; p++) {
      const a = p * 0.72;
      c.addSphere('painted', 0.014, 6, 5, {
        pos: [0.08 + Math.cos(a) * 0.09, 1.06, -0.05 + Math.sin(a) * 0.07],
        color: p % 2 === 0 ? 0xd91c3a : 0xf4d35e,
      });
    }
    // Chutney bowls + peanut jar
    addSteelDabbas(c, [
      { pos: [0.02, 0.945, 0.28], r: 0.075, h: 0.08 },
      { pos: [0.22, 0.945, 0.28], r: 0.075, h: 0.08 },
    ]);
    addGlassShowcase(c, [0.64, 0.945, 0.02], 0.56, 0.4, 0.5);
    addStackedPav(c, [0.64, 0.955, 0.02], 3, 2, 2);
    addLpgCylinder(c, [-0.45, 0.37, -0.05], 0xc92a2a);
    addHangingSnacks(c, [-0.98, 1.9, 0.46], 4, SNACK_RECTS);

    lights.push({ pos: new THREE.Vector3(0, 2.02, 0.35), color: 0xffb347 });
    steamEmitters.push({ pos: [-0.5, 1.13, 0.05], count: 10, radius: 0.19, rise: 0.48, speed: 0.42 });
  } else if (id === 'khaman') {
    buildLariBase(c, {
      w: 2.1, d: 1.14, bodyColor: 0x1c7243, trimColor: 0xffdc38,
      tarpColorA: 0xf0b418, tarpColorB: 0x197040, seed,
    });
    // Round heavy steamer pot with domed lid
    addBurnerStove(c, [-0.52, 0.945, -0.05], 'gas');
    c.addLathe('metal', [
      [0, 0], [0.2, 0], [0.21, 0.19], [0.225, 0.2], [0.20, 0.2], [0.19, 0.02], [0, 0.02],
    ], 18, { pos: [-0.52, 1.045, -0.05], color: 0xd4dde6 });
    c.addLathe('metal', [
      [0, 0.28], [0.025, 0.275], [0.025, 0.255], [0.12, 0.23], [0.215, 0.2], [0, 0.2],
    ], 18, { pos: [-0.52, 1.045, -0.05], color: 0xe1e9f0 });
    // Golden fluffy Khaman slab cut in neat squares inside glass showcase!
    addGlassShowcase(c, [0.18, 0.945, 0.02], 0.72, 0.38, 0.52);
    c.addRoundedBox('metal', 0.62, 0.035, 0.42, 0.01, { pos: [0.18, 0.968, 0.02], color: 0xd4dde6 }, 1);
    for (let gx = 0; gx < 4; gx++) {
      for (let gz = 0; gz < 3; gz++) {
        c.addRoundedBox('painted', 0.13, 0.065, 0.115, 0.012, {
          pos: [-0.03 + gx * 0.14, 1.015, -0.105 + gz * 0.125],
          color: 0xf4c41c, topColor: 0xffe047,
        }, 1);
      }
    }
    // Kadhi pot + fried green chillies bowl
    addSteelDabbas(c, [{ pos: [0.76, 0.945, -0.14], r: 0.105, h: 0.15 }]);
    c.addCyl('metal', 0.09, 0.065, 0.065, 12, { pos: [0.76, 0.98, 0.2], color: 0xd8e1ea });
    for (let m = 0; m < 5; m++) {
      c.addCyl('painted', 0.01, 0.018, 0.075, 7, {
        pos: [0.73 + (m % 3) * 0.025, 1.02, 0.18 + Math.floor(m / 3) * 0.035],
        rot: [0.9, m * 0.7, 0.4],
        color: 0x3b8c2a,
      });
    }
    addLpgCylinder(c, [-0.45, 0.37, -0.05], 0x1d70b8);
    addHangingSnacks(c, [-0.98, 1.9, 0.46], 4, SNACK_RECTS);

    lights.push({ pos: new THREE.Vector3(0, 2.02, 0.35), color: 0xffd166 });
    steamEmitters.push({ pos: [-0.52, 1.3, -0.05], count: 18, radius: 0.16, rise: 0.65, speed: 0.45 });
    steamEmitters.push({ pos: [0.18, 1.08, 0.02], count: 8, radius: 0.22, rise: 0.42, speed: 0.36 });
  } else if (id === 'panipuri') {
    buildLariBase(c, {
      w: 2.15, d: 1.15, bodyColor: 0x84205b, trimColor: 0x5ce1e6,
      tarpColorA: 0x159895, tarpColorB: 0xf7b801, seed,
    });
    // Iconic red-cloth-wrapped Matka + two steel water handis
    c.addLathe('painted', [
      [0, 0], [0.11, 0], [0.22, 0.12], [0.23, 0.26], [0.15, 0.38], [0.11, 0.44], [0.13, 0.46], [0, 0.46],
    ], 18, { pos: [-0.66, 0.945, -0.08], color: 0xc9202a, topColor: 0xe63946 });
    c.addCyl('metal', 0.125, 0.11, 0.025, 16, { pos: [-0.66, 1.41, -0.08], color: 0xdbe4ec });
    // Pudina & Tamarind steel handis
    addSteelDabbas(c, [
      { pos: [-0.22, 0.945, 0.14], r: 0.13, h: 0.18 },
      { pos: [0.12, 0.945, 0.14], r: 0.13, h: 0.18 },
    ]);
    // Big clear dome/box piled with crispy golden puris!
    addGlassShowcase(c, [0.64, 0.945, 0.0], 0.64, 0.46, 0.56);
    const rng = mulberry32(seed + 41);
    for (let i = 0; i < 24; i++) {
      const px = 0.42 + (i % 4) * 0.14 + (rng() - 0.5) * 0.03;
      const py = 0.98 + Math.floor(i / 12) * 0.06 + (rng() * 0.04);
      const pz = -0.15 + (Math.floor(i / 4) % 3) * 0.14 + (rng() - 0.5) * 0.03;
      c.addSphere('painted', 0.042, 9, 7, {
        pos: [px, py, pz], scale: [1.0, 0.78, 1.0], color: 0xd49235, topColor: 0xf4c45c,
      });
    }
    // Warm ragda bowl
    c.addCyl('metal', 0.11, 0.08, 0.08, 14, { pos: [-0.05, 0.985, -0.24], color: 0xd8e1ea });
    c.addCyl('painted', 0.098, 0.098, 0.02, 14, { pos: [-0.05, 1.02, -0.24], color: 0xe3b23c });
    addHangingSnacks(c, [-1.0, 1.9, 0.46], 5, SNACK_RECTS);

    lights.push({ pos: new THREE.Vector3(0, 2.02, 0.35), color: 0xffe066 });
    steamEmitters.push({ pos: [-0.05, 1.05, -0.24], count: 10, radius: 0.08, rise: 0.45, speed: 0.38 });
  } else if (id === 'vadapav') {
    buildLariBase(c, {
      w: 2.1, d: 1.15, bodyColor: 0x1c3a6e, trimColor: 0xff8c1a,
      tarpColorA: 0xe86f1c, tarpColorB: 0x224a8f, seed,
    });
    // Deep frying kadai + golden oil + frying batata vadas + skimmer
    addBurnerStove(c, [-0.52, 0.945, 0.02], 'gas');
    c.addLathe('metal', [
      [0, 0], [0.15, 0.01], [0.25, 0.09], [0.29, 0.15], [0.27, 0.155], [0.23, 0.095], [0.13, 0.02], [0, 0.015],
    ], 18, { pos: [-0.52, 1.045, 0.02], color: 0x363a42 });
    c.addCyl('painted', 0.24, 0.2, 0.02, 16, { pos: [-0.52, 1.135, 0.02], color: 0xe89c24 }); // hot oil
    for (let v = 0; v < 5; v++) {
      const a = (v / 5) * Math.PI * 2;
      c.addSphere('painted', 0.042, 9, 7, {
        pos: [-0.52 + Math.cos(a) * 0.11, 1.15, 0.02 + Math.sin(a) * 0.11],
        scale: [1, 0.72, 1], color: 0xd9911e, topColor: 0xf7c538,
      });
    }
    // Tray of drained vadas + pav showcase
    addGlassShowcase(c, [0.46, 0.945, 0.02], 0.9, 0.42, 0.54);
    addStackedPav(c, [0.68, 0.955, 0.02], 3, 2, 2);
    for (let v = 0; v < 6; v++) {
      c.addSphere('painted', 0.045, 9, 7, {
        pos: [0.18 + (v % 2) * 0.1, 0.985 + Math.floor(v / 4) * 0.055, -0.06 + (Math.floor(v / 2) % 2) * 0.12],
        scale: [1, 0.75, 1], color: 0xe6a11e, topColor: 0xffd24c,
      });
    }
    // Garlic chutney jar
    c.addCyl('glass', 0.065, 0.065, 0.14, 12, { pos: [-0.08, 1.015, 0.26], color: 0xeaf6ff });
    c.addCyl('painted', 0.055, 0.055, 0.1, 12, { pos: [-0.08, 1.0, 0.26], color: 0xc92a1d });
    addLpgCylinder(c, [-0.45, 0.37, -0.05], 0xc92a2a);
    addHangingSnacks(c, [-0.98, 1.9, 0.46], 5, SNACK_RECTS);

    lights.push({ pos: new THREE.Vector3(0, 2.02, 0.35), color: 0xffb347 });
    steamEmitters.push({ pos: [-0.52, 1.18, 0.02], count: 20, radius: 0.2, rise: 0.62, speed: 0.48 });
  } else if (id === 'paan') {
    // Classic upright steel/wood Paan Gallo kiosk (~1.75m x 1.25m x 2.4m)
    const w = 1.75;
    const d = 1.25;
    const h = 2.28;
    // Base lower cabin walls (enclosed front + sides, open bottom back for vendor)
    c.addRoundedBox('painted', w, 0.95, 0.09, 0.02, { pos: [0, 0.475, d * 0.5 - 0.04], color: 0x0e5e44 }, 2);
    for (const sx of [-1, 1]) {
      c.addRoundedBox('painted', 0.09, h, d, 0.02, { pos: [sx * (w * 0.5 - 0.04), h * 0.5, 0], color: 0x0e5e44 }, 2);
    }
    c.addRoundedBox('painted', w, h, 0.08, 0.02, { pos: [0, h * 0.5, -d * 0.5 + 0.04], color: 0x0b4c37 }, 2);
    // Upper front header band
    c.addRoundedBox('painted', w, 0.46, 0.09, 0.02, { pos: [0, h - 0.28, d * 0.5 - 0.04], color: 0x9e1c24 }, 2);
    // Folding front counter shelf
    c.addRoundedBox('metal', w - 0.08, 0.045, 0.44, 0.014, { pos: [0, 0.97, d * 0.5 + 0.08], color: 0xd9e3ec }, 2);
    // Ice-cooled betel-leaf tray + 6 colorful mukhwas/gulkand jars
    c.addRoundedBox('painted', 0.44, 0.05, 0.3, 0.012, { pos: [-0.4, 1.01, d * 0.5 + 0.08], color: 0xb52b2b }, 2);
    c.addRoundedBox('painted', 0.36, 0.02, 0.22, 0.008, { pos: [-0.4, 1.04, d * 0.5 + 0.08], color: 0x3b8c2a }, 1);
    const jarColors = [0xff5964, 0xf7b801, 0x3bc8ff, 0x7ae582, 0xc77dff, 0xff9f1c];
    for (let j = 0; j < 6; j++) {
      const jx = 0.04 + (j % 3) * 0.14;
      const jz = d * 0.5 + (j < 3 ? 0.0 : 0.14);
      c.addCyl('glass', 0.046, 0.046, 0.13, 10, { pos: [jx, 1.06, jz], color: 0xeaf6ff });
      c.addCyl('painted', 0.038, 0.038, 0.09, 10, { pos: [jx, 1.045, jz], color: jarColors[j] });
      c.addCyl('metal', 0.048, 0.048, 0.018, 10, { pos: [jx, 1.13, jz], color: 0xd9e3ec });
    }
    // Pitched tin roof + snow cap + icicles (kept cleanly above fascia signboard)
    c.addRoundedBox('painted', w + 0.38, 0.08, d + 0.52, 0.025, {
      pos: [0, h + 0.09, 0.1], rot: [0.1, 0, 0], color: 0xb83024,
    }, 2);
    addSnowPillow(c, w + 0.32, d + 0.44, 0.11, [0, h + 0.16, 0.1], [0.1, 0, 0], seed + 9);
    addIcicles(c, [-(w + 0.3) * 0.48, h + 0.04, d * 0.5 + 0.34], [(w + 0.3) * 0.48, h + 0.04, d * 0.5 + 0.34], 10, 0.15, seed + 12);

    // Gujarati fascia, skirt panel, and menu board + hanging mukhwas sachets
    c.addSignPlane(w * 0.9, 0.34, UV_RECTS.fascia, { pos: [0, h - 0.28, d * 0.5 + 0.015] });
    c.addSignPlane(w * 0.72, 0.56, UV_RECTS.panel, { pos: [0, 0.5, d * 0.5 + 0.015] });
    c.addSignPlane(0.46, 0.5, UV_RECTS.menu, { pos: [w * 0.5 + 0.012, 1.45, 0], rot: [0, Math.PI / 2, 0] });
    addHangingSnacks(c, [-w * 0.42, 1.82, d * 0.5 + 0.06], 5, SNACK_RECTS);
    addHangingSnacks(c, [w * 0.42, 1.82, d * 0.5 + 0.06], 5, SNACK_RECTS);

    addMarigolds(c, [-w * 0.48, h - 0.48, d * 0.53], [w * 0.48, h - 0.48, d * 0.53], 0.1, 10, seed + 2);
    addBulbString(c, [-w * 0.52, h + 0.03, d * 0.5 + 0.38], [w * 0.52, h + 0.03, d * 0.5 + 0.38], 0.08, 9);
    // Warm hanging bulb inside gallo
    c.addSphere('glow', 0.045, 10, 8, { pos: [0, h - 0.22, 0.15], glowIndex: 0 });
    lights.push({ pos: new THREE.Vector3(0, h - 0.22, 0.3), color: 0xffc663 });
  } else if (id === 'dhaba') {
    // 14m x 9m full highway dhaba building!
    // Main building: X: -6.8..+6.8, Z: -4.4..+0.4 (depth 4.8m, height 3.45m)
    // Open veranda / courtyard: X: -6.8..+6.8, Z: +0.4..+4.3 (depth 3.9m)
    const wallH = 3.45;
    const buildW = 13.6;
    // Concrete raised plinth (14 x 9 m)
    c.addRoundedBox('painted', 14.0, 0.14, 9.0, 0.04, {
      pos: [0, 0.07, 0], color: 0x6f685f, topColor: 0x8b8276,
    }, 2);
    // Rear wall, left & right building walls, and partial front walls framing the open kitchen archway
    c.addRoundedBox('painted', buildW, wallH, 0.32, 0.04, {
      pos: [0, wallH * 0.5 + 0.1, -4.25], color: 0xd99b43, topColor: 0xe6b566,
    }, 2);
    for (const sx of [-1, 1]) {
      c.addRoundedBox('painted', 0.32, wallH, 4.7, 0.04, {
        pos: [sx * 6.64, wallH * 0.5 + 0.1, -2.0], color: 0xd99b43, topColor: 0xe6b566,
      }, 2);
    }
    // Painted terracotta dado band around walls
    c.addRoundedBox('painted', buildW + 0.04, 0.85, 0.34, 0.02, {
      pos: [0, 0.55, -4.25], color: 0x9e2a1f,
    }, 1);
    // Front kitchen right-side wall with serving window + frosted windows
    c.addRoundedBox('painted', 4.6, wallH, 0.28, 0.04, {
      pos: [4.35, wallH * 0.5 + 0.1, 0.25], color: 0xd99b43, topColor: 0xe6b566,
    }, 2);
    // Glowing frosted dhaba windows on right front & side walls
    c.addRoundedBox('glow', 1.8, 1.15, 0.06, 0.015, { pos: [4.35, 1.95, 0.4], glowIndex: 12 }, 1);
    c.addRoundedBox('painted', 1.92, 0.08, 0.12, 0.015, { pos: [4.35, 1.35, 0.41], color: 0x542c1a }, 1);
    c.addRoundedBox('glow', 1.6, 1.1, 0.06, 0.015, {
      pos: [6.81, 1.95, -2.1], rot: [0, Math.PI / 2, 0], glowIndex: 12,
    }, 1);
    c.addRoundedBox('glow', 1.6, 1.1, 0.06, 0.015, {
      pos: [-6.81, 1.95, -2.1], rot: [0, Math.PI / 2, 0], glowIndex: 12,
    }, 1);

    // Left-center open kitchen serving counter (X: -6.4..+1.8, Z: 0.25)
    c.addRoundedBox('painted', 4.8, 0.92, 0.72, 0.03, { pos: [-2.4, 0.56, 0.3], color: 0x8f241c }, 2);
    c.addRoundedBox('metal', 4.9, 0.06, 0.82, 0.02, { pos: [-2.4, 1.04, 0.3], color: 0xd6dfe8 }, 2);
    // Kitchen back prep table + brass kettle + stacked thalis + steel handis
    addBrassKettle(c, [-0.7, 1.07, 0.3], 1.35, 0.4);
    addSteelDabbas(c, [
      { pos: [-3.4, 1.07, 0.24], r: 0.16, h: 0.22 },
      { pos: [-2.9, 1.07, 0.24], r: 0.16, h: 0.22 },
      { pos: [-1.4, 1.07, 0.24], r: 0.11, h: 0.18 },
    ]);
    // Double iron bhatti stove + huge copper-bottom handi inside open kitchen
    addBurnerStove(c, [-3.9, 0.98, -1.6], 'gas');
    c.addLathe('metal', [
      [0, 0], [0.22, 0.02], [0.34, 0.16], [0.32, 0.32], [0.22, 0.38], [0.25, 0.41], [0, 0.41],
    ], 18, { pos: [-3.9, 1.09, -1.6], color: 0xc2692b, topColor: 0xe39e4c });
    addLpgCylinder(c, [-4.8, 0.14, -1.9], 0xc92a2a);
    addLpgCylinder(c, [-5.2, 0.14, -1.9], 0x1d70b8);

    // Brick-and-clay Tandoor oven inside open kitchen (X: -5.4, Z: -0.4)
    c.addRoundedBox('painted', 1.15, 0.96, 1.15, 0.08, {
      pos: [-5.4, 0.62, -0.45], color: 0x9c4829, topColor: 0xb85b35,
    }, 2);
    c.addLathe('painted', [
      [0.36, 0], [0.42, 0.45], [0.32, 0.88], [0.25, 0.96], [0.20, 0.96], [0.23, 0.3], [0, 0.3],
    ], 18, { pos: [-5.4, 0.14, -0.45], color: 0xbd7946 });
    c.addCyl('glow', 0.19, 0.19, 0.06, 14, { pos: [-5.4, 0.92, -0.45], glowIndex: 8 });
    // Leaning tandoori skewers
    for (let s = 0; s < 3; s++) {
      c.addCyl('metal', 0.008, 0.008, 1.05, 6, {
        pos: [-5.4 + (s - 1) * 0.07, 1.15, -0.45], rot: [0.18, 0, (s - 1) * 0.08], color: 0xd0d8e0,
      });
    }

    // Main sloped corrugated roof + thick snow + stovepipe chimney!
    c.addRoundedBox('metal', 14.3, 0.16, 5.4, 0.04, {
      pos: [0, wallH + 0.25, -2.0], rot: [0.14, 0, 0], color: 0x3b6673, topColor: 0x4f8394,
    }, 2);
    addSnowPillow(c, 14.1, 5.15, 0.22, [0, wallH + 0.42, -2.0], [0.14, 0, 0], seed + 31);
    // Chimney pipe above kitchen
    c.addCyl('metal', 0.18, 0.2, 1.45, 14, { pos: [-5.4, wallH + 0.85, -1.2], color: 0x5c6470 });
    c.addCone('metal', 0.28, 0.16, 14, { pos: [-5.4, wallH + 1.62, -1.2], color: 0x49505a });

    // Veranda Porch Pillars + Corrugated Awning Roof + Snow + Icicles
    const porchX = [-6.5, -3.25, 0, 3.25, 6.5];
    for (const px of porchX) {
      c.addCyl('painted', 0.11, 0.13, 3.05, 12, { pos: [px, 1.65, 4.15], color: 0x8c2318 });
      c.addRoundedBox('painted', 0.34, 0.18, 0.34, 0.03, { pos: [px, 0.23, 4.15], color: 0xf4b41a }, 2);
    }
    c.addRoundedBox('metal', 14.2, 0.12, 4.4, 0.03, {
      pos: [0, 3.16, 2.3], rot: [0.14, 0, 0], color: 0x8c2214, topColor: 0xb03020,
    }, 2);
    addSnowPillow(c, 13.9, 4.2, 0.18, [0, 3.3, 2.3], [0.14, 0, 0], seed + 43);
    addIcicles(c, [-6.8, 2.84, 4.45], [6.8, 2.84, 4.45], 28, 0.24, seed + 47);

    // Grand Gujarati Rooftop Billboard Sign!
    c.addRoundedBox('painted', 9.2, 1.28, 0.18, 0.04, { pos: [0, wallH + 1.12, 0.15], color: 0x2b1d14 }, 2);
    for (const bx of [-3.6, 0, 3.6]) {
      c.addCyl('metal', 0.045, 0.045, 1.15, 8, { pos: [bx, wallH + 0.55, 0.15], color: 0x3b424c });
    }
    c.addSignPlane(8.9, 1.15, UV_RECTS.fascia, { pos: [0, wallH + 1.12, 0.25] });
    // Decorative truck-art panel & menu board on front wall
    c.addSignPlane(2.8, 1.4, UV_RECTS.panel, { pos: [2.4, 2.0, 0.4] });
    c.addSignPlane(1.4, 1.4, UV_RECTS.menu, { pos: [-0.2, 2.05, 0.4] });

    // 4 Woven Charpais on veranda courtyard (rotated 90deg in clean 2x2 grid, no overlap!)
    const charpaiSpots = [
      [1.7, 0.14, 1.85],
      [4.5, 0.14, 1.85],
      [1.7, 0.14, 3.3],
      [4.5, 0.14, 3.3],
    ];
    for (const [cx, cy, cz] of charpaiSpots) {
      addCharpaiGeometry(c, [cx, cy, cz], Math.PI / 2);
      // Wooden dining plank across charpai + steel thalis
      c.addRoundedBox('painted', 1.02, 0.035, 0.34, 0.01, { pos: [cx, cy + 0.46, cz], color: 0x7d4c24 }, 1);
      c.addCyl('metal', 0.13, 0.11, 0.025, 14, { pos: [cx - 0.24, cy + 0.49, cz], color: 0xdce4ec });
      c.addCyl('metal', 0.13, 0.11, 0.025, 14, { pos: [cx + 0.24, cy + 0.49, cz], color: 0xdce4ec });
    }
    // Warming brazier drum (સગડી) on left veranda!
    c.addCyl('metal', 0.28, 0.25, 0.56, 14, { pos: [-5.5, 0.42, 2.9], color: 0x3b3f46 });
    c.addCyl('glow', 0.23, 0.23, 0.06, 12, { pos: [-5.5, 0.68, 2.9], glowIndex: 8 });

    // Tube lights under veranda roof + festival bulbs + marigolds!
    for (const tx of [-4.6, -1.5, 1.8, 4.8]) {
      c.addRoundedBox('metal', 1.24, 0.05, 0.08, 0.01, { pos: [tx, 2.86, 2.25], color: 0xdbe2e8 }, 1);
      c.addCyl('glow', 0.026, 0.026, 1.16, 8, {
        pos: [tx, 2.81, 2.25], rot: [0, 0, Math.PI / 2], glowIndex: 6,
      });
    }
    addMarigolds(c, [-6.4, 2.66, 4.18], [-3.3, 2.66, 4.18], 0.22, 13, seed + 1);
    addMarigolds(c, [-3.2, 2.66, 4.18], [0, 2.66, 4.18], 0.22, 13, seed + 2);
    addMarigolds(c, [0, 2.66, 4.18], [3.2, 2.66, 4.18], 0.22, 13, seed + 3);
    addMarigolds(c, [3.3, 2.66, 4.18], [6.4, 2.66, 4.18], 0.22, 13, seed + 4);
    addBulbString(c, [-6.6, 2.82, 4.52], [0, 2.82, 4.52], 0.16, 14);
    addBulbString(c, [0, 2.82, 4.52], [6.6, 2.82, 4.52], 0.16, 14);

    lights.push({ pos: new THREE.Vector3(-2.0, 2.85, 1.9), color: 0xe6f4ff });
    lights.push({ pos: new THREE.Vector3(3.2, 2.85, 2.3), color: 0xe6f4ff });
    lights.push({ pos: new THREE.Vector3(-5.4, 1.35, -0.45), color: 0xff7728 });
    lights.push({ pos: new THREE.Vector3(-5.5, 0.9, 2.9), color: 0xff6b24 });
    steamEmitters.push({ pos: [-5.4, wallH + 1.68, -1.2], count: 18, radius: 0.22, rise: 1.25, speed: 0.34 });
    steamEmitters.push({ pos: [-3.9, 1.52, -1.6], count: 12, radius: 0.18, rise: 0.72, speed: 0.42 });
    steamEmitters.push({ pos: [-0.45, 1.44, 0.3], count: 10, radius: 0.06, rise: 0.55, speed: 0.46 });
  } else if (id === 'kulfi') {
    buildLariBase(c, {
      w: 2.0, d: 1.12, bodyColor: 0x0c5b96, trimColor: 0xff77a8,
      tarpColorA: 0x2692d9, tarpColorB: 0xffffff, seed,
    });
    // Giant red-cloth-wrapped Matla ice-cream freezer barrel!
    c.addLathe('painted', [
      [0, 0], [0.16, 0], [0.27, 0.14], [0.28, 0.32], [0.22, 0.46], [0.24, 0.49], [0, 0.49],
    ], 18, { pos: [-0.55, 0.945, -0.02], color: 0xd1263d, topColor: 0xe8485f });
    c.addCyl('metal', 0.23, 0.23, 0.03, 18, { pos: [-0.55, 1.44, -0.02], color: 0xdce5ee });
    // 3 brass kulfi cone moulds sticking out with wooden sticks
    for (let m = 0; m < 3; m++) {
      const mx = -0.55 + (m - 1) * 0.09;
      c.addCyl('metal', 0.026, 0.016, 0.09, 10, { pos: [mx, 1.47, -0.02], color: 0xe5b13a });
      c.addCyl('painted', 0.005, 0.005, 0.06, 6, { pos: [mx, 1.54, -0.02], color: 0xe6c79c });
    }
    // 6 jewel-toned ice-gola syrup bottles in a stepped rack!
    const syrups = [0xd91c3a, 0x27a844, 0xff8c1a, 0x6a1b9a, 0xffd100, 0x00a8e8];
    c.addRoundedBox('painted', 0.62, 0.04, 0.26, 0.01, { pos: [0.35, 0.965, -0.2], color: 0x3b607a }, 1);
    for (let b = 0; b < 6; b++) {
      const bx = 0.1 + b * 0.1;
      c.addLathe('glass', [
        [0, 0], [0.032, 0], [0.032, 0.15], [0.016, 0.2], [0.016, 0.24], [0, 0.24],
      ], 10, { pos: [bx, 0.985, -0.2], color: 0xeaf6ff });
      c.addCyl('painted', 0.026, 0.026, 0.13, 10, { pos: [bx, 1.05, -0.2], color: syrups[b] });
    }
    // Glass bowl of pistachio/kesar + rabri steel handi
    addSteelDabbas(c, [{ pos: [0.22, 0.945, 0.2], r: 0.105, h: 0.14 }]);
    c.addCyl('glass', 0.085, 0.06, 0.07, 12, { pos: [0.58, 0.98, 0.2], color: 0xdff3ff });
    c.addSphere('painted', 0.065, 10, 7, { pos: [0.58, 1.0, 0.2], scale: [1, 0.45, 1], color: 0x7cb518 }); // pistachio slivers
    // Extra snow drift around cart wheels for winter joke!
    addSnowPillow(c, 0.5, 0.35, 0.09, [-0.55, 1.01, 0.32], [0, 0.2, 0], seed + 77);
    addHangingSnacks(c, [-0.94, 1.9, 0.45], 4, SNACK_RECTS);

    lights.push({ pos: new THREE.Vector3(0, 2.02, 0.35), color: 0x8be4ff });
    // Cold vapor drifting lazily from the ice-salt matla!
    steamEmitters.push({ pos: [-0.55, 1.46, -0.02], count: 5, radius: 0.16, rise: 0.22, speed: 0.20 });
  } else if (id === 'undhiyu') {
    buildLariBase(c, {
      w: 2.22, d: 1.18, bodyColor: 0x265c2e, trimColor: 0xf4b41a,
      tarpColorA: 0x992621, tarpColorB: 0xe6a817, seed,
    });
    // Signature earthen Matlu pot + charcoal brazier
    addBurnerStove(c, [-0.66, 0.945, -0.04], 'gas');
    c.addLathe('painted', [
      [0, 0], [0.13, 0], [0.22, 0.13], [0.21, 0.26], [0.14, 0.34], [0.16, 0.37], [0, 0.37],
    ], 18, { pos: [-0.66, 1.045, -0.04], color: 0x9c492b, topColor: 0xbd5d38 });
    // Wide Undhiyu kadai brimming with green-herbed veggies & purple yam
    addBurnerStove(c, [-0.08, 0.945, 0.06], 'gas');
    c.addLathe('metal', [
      [0, 0], [0.16, 0.01], [0.27, 0.09], [0.31, 0.15], [0.29, 0.155], [0.24, 0.09], [0.14, 0.02], [0, 0.015],
    ], 20, { pos: [-0.08, 1.045, 0.06], color: 0xd1dbe4 });
    c.addCyl('painted', 0.26, 0.21, 0.03, 18, { pos: [-0.08, 1.135, 0.06], color: 0x5c7a29, topColor: 0x7b9e38 });
    for (let u = 0; u < 8; u++) {
      const a = (u / 8) * Math.PI * 2;
      c.addSphere('painted', 0.035, 8, 6, {
        pos: [-0.08 + Math.cos(a) * 0.12, 1.16, 0.06 + Math.sin(a) * 0.12],
        color: u % 2 === 0 ? 0x6f2d5e : 0xc97b28,
      });
    }
    // Hot Jalebi tawa + golden spiral jalebis in glass showcase!
    addGlassShowcase(c, [0.64, 0.945, 0.02], 0.62, 0.4, 0.52);
    c.addCyl('metal', 0.22, 0.22, 0.02, 18, { pos: [0.64, 0.96, 0.02], color: 0xd8e1ea });
    for (let j = 0; j < 4; j++) {
      c.add('painted', new THREE.TorusGeometry(0.055, 0.012, 6, 14), {
        pos: [0.54 + (j % 2) * 0.18, 0.985 + Math.floor(j / 2) * 0.02, -0.05 + Math.floor(j / 2) * 0.14],
        rot: [Math.PI / 2, 0, 0],
        color: 0xf48c06, topColor: 0xffba08,
      });
    }
    addLpgCylinder(c, [-0.45, 0.37, -0.05], 0xc92a2a);
    addHangingSnacks(c, [-1.04, 1.9, 0.48], 5, SNACK_RECTS);

    lights.push({ pos: new THREE.Vector3(0, 2.02, 0.35), color: 0xffb347 });
    steamEmitters.push({ pos: [-0.66, 1.43, -0.04], count: 12, radius: 0.12, rise: 0.62, speed: 0.42 });
    steamEmitters.push({ pos: [-0.08, 1.18, 0.06], count: 18, radius: 0.2, rise: 0.66, speed: 0.45 });
  } else {
    throw new Error(`Unknown stall id: ${id}`);
  }

  return { merged: c.merge(), lights, steamEmitters };
}

const _stallGeoCache = new Map();

export function createStall(id, seed = 1) {
  const spec = STALLS[id];
  if (!spec) throw new Error(`Unknown stall id: ${id}`);

  let cached = _stallGeoCache.get(id);
  if (!cached) {
    cached = buildStallGeometry(id, 1);
    _stallGeoCache.set(id, cached);
  }

  const sh = getShared();
  const atlas = getStallAtlas(id);
  const group = new THREE.Group();
  group.name = `stall_${id}`;

  const bucketMaterials = {
    painted: sh.painted,
    metal: sh.metal,
    snow: sh.snow,
    glass: sh.glass,
    glow: sh.glow,
    sign: atlas.mat,
  };

  for (const [bucket, geo] of Object.entries(cached.merged)) {
    const mesh = new THREE.Mesh(geo, bucketMaterials[bucket]);
    mesh.name = `${id}_${bucket}`;
    const isOpaque = bucket !== 'glass';
    mesh.castShadow = isOpaque;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  if (id !== 'dhaba') {
    const shMesh = new THREE.Mesh(sh.cartShadowGeo, sh.cartShadowMat);
    shMesh.name = `${id}_shadow`;
    shMesh.position.y = 0.012;
    shMesh.renderOrder = 7;
    group.add(shMesh);
  }

  // Animated steam InstancedMesh (1 draw call)
  let steamMesh = null;
  const puffData = [];
  if (cached.steamEmitters.length > 0) {
    const rng = mulberry32(seed * 97 + id.length * 13);
    for (const em of cached.steamEmitters) {
      for (let i = 0; i < em.count; i++) {
        puffData.push({
          ox: em.pos[0] + (rng() - 0.5) * em.radius * 1.4,
          oy: em.pos[1],
          oz: em.pos[2] + (rng() - 0.5) * em.radius * 1.4,
          rise: em.rise * (0.8 + rng() * 0.4),
          speed: em.speed * (0.82 + rng() * 0.36),
          phase: rng(),
          scale: 0.72 + rng() * 0.62,
          swirl: rng() * Math.PI * 2,
          windX: 0.14 + rng() * 0.1,
        });
      }
    }
    steamMesh = new THREE.InstancedMesh(sh.steamGeo, sh.steamMat, puffData.length);
    steamMesh.name = `${id}_steam`;
    steamMesh.frustumCulled = false;
    steamMesh.renderOrder = 2;
    group.add(steamMesh);
  }

  function update(t = 0) {
    if (!steamMesh) return;
    for (let i = 0; i < puffData.length; i++) {
      const p = puffData[i];
      const life = (t * p.speed + p.phase) % 1;
      const env = Math.sin(life * Math.PI);
      const s = Math.max(0.001, env * p.scale * (0.55 + life * 1.25));
      const x = p.ox + Math.sin(t * 1.5 + p.swirl) * 0.095 * life + p.windX * 1.4 * life * life;
      const y = p.oy + life * p.rise;
      const z = p.oz + Math.cos(t * 1.25 + p.swirl) * 0.075 * life;
      _tmpPos.set(x, y, z);
      _tmpEuler.set(0, t * 0.4 + p.swirl, 0);
      _tmpQuat.setFromEuler(_tmpEuler);
      _tmpScale.set(s, s * 0.92, s);
      _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
      steamMesh.setMatrixAt(i, _tmpMat);
    }
    steamMesh.instanceMatrix.needsUpdate = true;
  }

  update(0);

  return {
    group,
    spec,
    update,
    lights: cached.lights.map((l) => ({ pos: l.pos.clone(), color: l.color })),
    dispose() {
      if (steamMesh) {
        steamMesh.dispose();
        group.remove(steamMesh);
        steamMesh = null;
      }
      group.clear();
    },
  };
}

// ---------------------------------------------------------------------------
// Props System: propParts(id) & createProp(id, seed)
// ---------------------------------------------------------------------------

function addCharpaiGeometry(c, origin = [0, 0, 0], rotY = 0) {
  const g = new PartCollector();
  const w = 1.04;
  const d = 1.92;
  const seatY = 0.42;
  // 4 Turned wooden legs with brass foot caps
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lx = sx * (w * 0.5 - 0.055);
      const lz = sz * (d * 0.5 - 0.055);
      g.addLathe('painted', [
        [0, 0], [0.025, 0], [0.036, 0.08], [0.024, 0.14],
        [0.045, 0.22], [0.026, 0.30], [0.042, 0.36], [0.042, 0.46], [0, 0.46],
      ], 12, { pos: [lx, 0, lz], color: 0x5c3419, topColor: 0x824c27 });
    }
  }
  // Wooden frame rails
  for (const sx of [-1, 1]) {
    g.addRoundedBox('painted', 0.065, 0.065, d - 0.04, 0.015, {
      pos: [sx * (w * 0.5 - 0.055), seatY, 0], color: 0x734221,
    }, 1);
  }
  for (const sz of [-1, 1]) {
    g.addRoundedBox('painted', w - 0.04, 0.065, 0.065, 0.015, {
      pos: [0, seatY, sz * (d * 0.5 - 0.055)], color: 0x734221,
    }, 1);
  }
  // Criss-cross woven niwar / jute rope webbing
  const cols = 10;
  const rows = 18;
  for (let i = 0; i < cols; i++) {
    const x = -0.39 + (i / (cols - 1)) * 0.78;
    const col = i === 0 || i === cols - 1 ? 0xb8332a : 0xd4ba8b;
    g.addRoundedBox('painted', 0.034, 0.014, d - 0.14, 0.005, {
      pos: [x, seatY + 0.012, 0], color: col,
    }, 1);
  }
  for (let j = 0; j < rows; j++) {
    const z = -0.82 + (j / (rows - 1)) * 1.64;
    const col = j % 5 === 0 ? 0x266b63 : 0xc7a774;
    g.addRoundedBox('painted', w - 0.14, 0.014, 0.034, 0.005, {
      pos: [0, seatY + 0.022, z], color: col,
    }, 1);
  }
  // Apply origin + rotY into parent collector
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...origin),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)),
    new THREE.Vector3(1, 1, 1)
  );
  for (const [bucket, list] of Object.entries(g.buckets)) {
    for (const geo of list) {
      geo.applyMatrix4(m);
      c.buckets[bucket].push(geo);
    }
  }
}

const _propSignCache = new Map();

function getPropSignMat(key, drawFn, cw = 512, ch = 256) {
  if (_propSignCache.has(key)) return _propSignCache.get(key);
  const canvas = makeCanvas(cw, ch);
  const ctx = canvas.getContext('2d');
  drawFn(ctx, cw, ch);
  const tex = leanTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0.08 });
  _propSignCache.set(key, mat);
  return mat;
}

const BILLBOARD_ADS = [
  {
    bg: '#104e59', border: '#ffd166',
    gu1: 'શિયાળો હોય કે -૩૦°,',
    gu2: 'ચા તો કીટલીએ જ!',
    en: 'GARAM CHAI BEATS PRAIRIE FROST',
  },
  {
    bg: '#9e1c24', border: '#ffbe0b',
    gu1: 'ભૂપતકાકા ટ્રાન્સપોર્ટ',
    gu2: 'વડોદરા થી રેજાઈના નોન-સ્ટોપ!',
    en: 'HORN OK PLEASE • SNOW CHAINS ON',
  },
  {
    bg: '#1e3a6e', border: '#5ce1e6',
    gu1: 'બરફમાં સ્કૂટર નહીં,',
    gu2: 'સીએનજી રિક્ષા બોલાવો!',
    en: 'VADODARA WINTER TRANSIT ADVISORY',
  },
  {
    bg: '#2b5e2c', border: '#ffe066',
    gu1: 'કીર્તિ શેઠ એપાર્ટમેન્ટ્સ',
    gu2: 'ગરમ પાણી ૨૪ કલાક! (લાઈટ હોય ત્યારે)',
    en: 'LUXURY CONDOS • HEATED PARKADE',
  },
];

function buildPropParts(id, variant = 0) {
  const sh = getShared();
  const c = new PartCollector();
  let customSignMat = null;

  if (id === 'charpai') {
    addCharpaiGeometry(c, [0, 0, 0], 0);
  } else if (id === 'bench') {
    const w = 1.72;
    // Scrolled cast-iron side & center legs + curved armrests
    const armShape = new THREE.Shape();
    armShape.moveTo(-0.26, 0);
    armShape.lineTo(-0.2, 0.44);
    armShape.lineTo(0.24, 0.44);
    armShape.lineTo(0.27, 0);
    armShape.lineTo(0.2, 0);
    armShape.lineTo(0.17, 0.36);
    armShape.lineTo(-0.15, 0.36);
    armShape.lineTo(-0.19, 0);
    armShape.closePath();
    for (const sx of [-0.76, 0, 0.76]) {
      c.addExtrude('painted', armShape, 0.045, 0.008, {
        pos: [sx - 0.022, 0, 0], rot: [0, Math.PI / 2, 0], color: 0x22262b,
      });
    }
    for (const sx of [-0.76, 0.76]) {
      c.addTube('painted', [
        [sx, 0.66, -0.22], [sx, 0.66, 0.14], [sx, 0.56, 0.23], [sx, 0.44, 0.21],
      ], 0.02, 10, 6, { color: 0x22262b });
    }
    // Wooden seat & backrest slats + thin contoured snow drifts
    for (let s = 0; s < 4; s++) {
      c.addRoundedBox('painted', w, 0.036, 0.095, 0.01, {
        pos: [0, 0.44, -0.15 + s * 0.11], color: 0x854e27, topColor: 0x9c6034,
      }, 1);
    }
    for (let b = 0; b < 3; b++) {
      c.addRoundedBox('painted', w, 0.09, 0.036, 0.01, {
        pos: [0, 0.62 + b * 0.11, -0.24 - b * 0.02], rot: [-0.2, 0, 0], color: 0x854e27, topColor: 0x9c6034,
      }, 1);
    }
    addSnowPillow(c, w * 0.84, 0.3, 0.036, [0, 0.468, 0.0], [0, 0, 0], 101, 'painted');
    addSnowPillow(c, w * 0.86, 0.065, 0.038, [0, 0.895, -0.28], [0, 0, 0], 102, 'painted');
  } else if (id === 'hydrant') {
    c.addLathe('painted', [
      [0, 0], [0.18, 0], [0.18, 0.06], [0.145, 0.08], [0.13, 0.12],
      [0.135, 0.52], [0.16, 0.56], [0.16, 0.61], [0.14, 0.63],
      [0.125, 0.72], [0.05, 0.79], [0.045, 0.84], [0, 0.84],
    ], 16, { color: 0xd92626, topColor: 0xeb3b3b });
    for (const sx of [-1, 1]) {
      c.addCyl('painted', 0.048, 0.048, 0.11, 6, {
        pos: [sx * 0.16, 0.46, 0], rot: [0, 0, Math.PI / 2], color: 0xf4c41c,
      });
    }
    c.addCyl('painted', 0.065, 0.065, 0.11, 6, {
      pos: [0, 0.43, 0.155], rot: [Math.PI / 2, 0, 0], color: 0xf4c41c,
    });
    c.addTube('painted', [
      [0, 0.38, 0.19], [0.09, 0.31, 0.16], [0.16, 0.41, 0.04],
    ], 0.006, 8, 5, { color: 0x454a52 });
    // Organic round snow dome on bonnet!
    c.addSphere('painted', 0.135, 14, 10, {
      pos: [0, 0.76, 0], scale: [1.05, 0.42, 1.05], color: 0xcbe0f5, topColor: 0xf7fbff,
    });
  } else if (id === 'snowbank') {
    const rng = mulberry32(301 + variant * 19);
    const w = 3.2 + variant * 0.4;
    const d = 1.55;
    const h = 0.68 + variant * 0.12;
    const geo = new THREE.SphereGeometry(1, 20, 12);
    const p = geo.attributes.position;
    const ph = rng() * 6.28;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * (w * 0.5);
      let y = Math.max(0, p.getY(i)) * h;
      const z = p.getZ(i) * (d * 0.5);
      const ridge = Math.sin(x * 2.1 + ph) * Math.cos(z * 2.8) * 0.12;
      const wind = Math.sin(x * 4.5 + z * 3.1 + ph) * 0.04;
      y = Math.max(0, y + (y > 0.05 ? ridge + wind : 0));
      p.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    c.add('snow', geo, { color: 0xc2d7ee, topColor: 0xf7fbff });
  } else if (id === 'spruce') {
    const rng = mulberry32(401 + variant * 29);
    const totalH = 5.4 + variant * 0.55;
    c.addCyl('painted', 0.06, 0.21, totalH * 0.84, 10, {
      pos: [0, totalH * 0.42, 0], color: 0x3d281a,
    });
    const tiers = 10;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const y = 0.82 + t * (totalH - 1.25);
      const r = (1.6 - t * 1.32) * (0.94 + rng() * 0.12);
      const h = 0.92 - t * 0.34;
      const cone = new THREE.ConeGeometry(r, h, 14, 2);
      const cp = cone.attributes.position;
      for (let k = 0; k < cp.count; k++) {
        const vx = cp.getX(k);
        const vy = cp.getY(k);
        const vz = cp.getZ(k);
        const ang = Math.atan2(vz, vx);
        const rad = Math.hypot(vx, vz);
        if (rad > 0.05) {
          const scalloping = 1 + Math.sin(ang * 6 + i * 1.2) * 0.14;
          const droop = vy < 0 ? -0.09 * rad : 0;
          cp.setXYZ(k, vx * scalloping, vy + droop, vz * scalloping);
        }
      }
      cone.computeVertexNormals();
      c.add('painted', cone, {
        pos: [0, y, 0],
        rot: [0, i * 0.65, 0],
        color: 0x163d27,
        topColor: 0x2d6944,
      });
      c.addCone('painted', r * 0.82, h * 0.52, 12, {
        pos: [0, y + h * 0.24, 0],
        rot: [0, i * 0.65 + 0.3, 0],
        color: 0xd0e2f5,
        topColor: 0xf8fbff,
      });
    }
  } else if (id === 'elm') {
    const rng = mulberry32(501 + variant * 37);
    const trunkTop = 2.05;
    // Tapered organic trunk
    c.addLathe('painted', [
      [0.32, 0], [0.24, 0.35], [0.2, 1.1], [0.17, trunkTop], [0, trunkTop + 0.06],
    ], 12, { color: 0x3b3129, topColor: 0x4d4137 });
    // Vase-shaped overarching limbs + secondary branches + fine canopy twigs!
    const limbs = 6;
    for (let i = 0; i < limbs; i++) {
      const a = (i / limbs) * Math.PI * 2 + variant * 0.4 + (rng() - 0.5) * 0.18;
      const spread = 2.05 + rng() * 0.55;
      const topY = 5.2 + rng() * 0.85;
      const p0 = [Math.cos(a) * 0.1, trunkTop - 0.08, Math.sin(a) * 0.1];
      const p1 = [Math.cos(a) * 0.58, trunkTop + 0.95, Math.sin(a) * 0.58];
      const p2 = [Math.cos(a) * spread * 0.72, topY - 0.7, Math.sin(a) * spread * 0.72];
      const p3 = [Math.cos(a) * spread, topY, Math.sin(a) * spread];
      c.addTube('painted', [p0, p1, p2], 0.082, 10, 7, { color: 0x453930 });
      c.addTube('painted', [p1, p2, p3], 0.042, 8, 6, { color: 0x4d4036 });
      // Snow ribbon on upper branch arch
      c.addTube('painted', [
        [p1[0], p1[1] + 0.06, p1[2]],
        [p2[0], p2[1] + 0.042, p2[2]],
      ], 0.024, 6, 5, { color: 0xe6f0fa });
      // 3 fine arching secondary/tertiary twigs per main limb
      for (const side of [-1, 0, 1]) {
        const ta = a + side * (0.45 + rng() * 0.25);
        const startPt = side === 0 ? p2 : p1;
        const midPt = [
          startPt[0] + Math.cos(ta) * 0.55,
          startPt[1] + 0.75 + rng() * 0.35,
          startPt[2] + Math.sin(ta) * 0.55,
        ];
        const endPt = [
          midPt[0] + Math.cos(ta + side * 0.3) * 0.65,
          midPt[1] + 0.6 + rng() * 0.35,
          midPt[2] + Math.sin(ta + side * 0.3) * 0.65,
        ];
        c.addTube('painted', [startPt, midPt, endPt], 0.02, 7, 5, { color: 0x52453b });
        // Forking fine crown tip
        const tipPt = [
          midPt[0] + Math.cos(ta - side * 0.45) * 0.48,
          midPt[1] + 0.55,
          midPt[2] + Math.sin(ta - side * 0.45) * 0.48,
        ];
        c.addTube('painted', [midPt, tipPt], 0.012, 5, 4, { color: 0x5b4d42 });
      }
    }
  } else if (id === 'streetlight') {
    const h = 6.2;
    c.addLathe('metal', [
      [0, 0], [0.18, 0], [0.18, 0.12], [0.13, 0.25], [0.11, 0.75],
      [0.085, 0.82], [0.062, h - 0.4], [0.055, h - 0.4],
    ], 12, { color: 0x6f7b87, topColor: 0x9aa6b2 });
    c.addTube('metal', [
      [0, h - 0.45, 0], [0, h + 0.18, 0.32], [0, h + 0.32, 0.98], [0, h + 0.28, 1.55],
    ], 0.042, 12, 8, { color: 0x8b97a3 });
    c.addRoundedBox('metal', 0.28, 0.1, 0.48, 0.035, { pos: [0, h + 0.27, 1.72], color: 0x7b8692 }, 2);
    addSnowPillow(c, 0.26, 0.42, 0.045, [0, h + 0.33, 1.72], [0, 0, 0], 601, 'metal');
    c.addRoundedBox('glow', 0.2, 0.03, 0.32, 0.01, { pos: [0, h + 0.215, 1.75], glowIndex: 0 }, 1);
  } else if (id === 'garbagebin') {
    // Strictly <= 2 draw calls (`painted` + `sign`), round snow dome, backed plaque!
    c.addCyl('painted', 0.26, 0.24, 0.04, 16, { pos: [0, 0.02, 0], color: 0x3b4248 });
    c.addCyl('painted', 0.25, 0.24, 0.74, 16, { pos: [0, 0.41, 0], color: 0x1b5e4c });
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      c.addRoundedBox('painted', 0.045, 0.66, 0.022, 0.006, {
        pos: [Math.sin(a) * 0.255, 0.41, Math.cos(a) * 0.255],
        rot: [0, a, 0],
        color: 0x7d4c24,
      }, 1);
    }
    for (const sx of [-1, 1]) {
      c.addCyl('painted', 0.018, 0.018, 0.22, 8, { pos: [sx * 0.22, 0.87, 0], color: 0x454c54 });
    }
    c.addLathe('painted', [
      [0, 0.14], [0.18, 0.11], [0.29, 0.02], [0.29, 0], [0, 0],
    ], 16, { pos: [0, 0.94, 0], color: 0x2f4858 });
    // Round domed snow cap matching cylindrical bin!
    c.addSphere('painted', 0.27, 14, 10, {
      pos: [0, 1.02, 0], scale: [1, 0.34, 1], color: 0xcbe0f5, topColor: 0xf7fbff,
    });
    // Flat mounting backing plate on front so plaque sits cleanly
    c.addRoundedBox('painted', 0.34, 0.18, 0.03, 0.008, { pos: [0, 0.52, 0.265], color: 0x1b5e4c }, 1);
    customSignMat = getPropSignMat('garbagebin', (ctx, w, h) => {
      ctx.fillStyle = '#f4f1de';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1b5e4c';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1b5e4c';
      ctx.font = '800 54px "Baloo Bhai 2", sans-serif';
      ctx.fillText('કચરો અહીં નાખો', w / 2, 105);
      ctx.fillStyle = '#e76f51';
      ctx.font = '700 40px "Baloo Bhai 2", sans-serif';
      ctx.fillText('KEEP REGINA CLEAN', w / 2, 185);
    });
    c.addSignPlane(0.32, 0.16, [0.02, 0.02, 0.98, 0.98], { pos: [0, 0.52, 0.282] });
  } else if (id === 'blockheater') {
    c.addCyl('painted', 0.065, 0.085, 0.06, 12, { pos: [0, 0.03, 0], color: 0x3b4048 });
    c.addCyl('painted', 0.048, 0.048, 1.05, 12, { pos: [0, 0.555, 0], color: 0xe6a119 });
    c.addRoundedBox('painted', 0.18, 0.22, 0.13, 0.018, { pos: [0, 0.88, 0.075], color: 0x454d54 }, 2);
    c.addRoundedBox('painted', 0.07, 0.08, 0.02, 0.006, { pos: [-0.042, 0.88, 0.145], color: 0x8f99a3 }, 1);
    c.addRoundedBox('painted', 0.07, 0.08, 0.02, 0.006, { pos: [0.042, 0.88, 0.145], color: 0x8f99a3 }, 1);
    const cordPts = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 6;
      const y = 0.72 - (i / 24) * 0.28;
      cordPts.push([Math.cos(a) * 0.074, y, Math.sin(a) * 0.074]);
    }
    cordPts.push([0.07, 0.35, 0.12], [0.05, 0.25, 0.16]);
    c.addTube('painted', cordPts, 0.011, 28, 6, { color: 0xff621a });
    c.addSphere('glow', 0.016, 8, 6, { pos: [0, 0.955, 0.145], glowIndex: 2 });
    // Round snow dome on cylindrical post
    c.addSphere('painted', 0.064, 10, 8, {
      pos: [0, 1.09, 0], scale: [1, 0.55, 1], color: 0xcbe0f5, topColor: 0xf7fbff,
    });
  } else if (id === 'cow') {
    // Beloved Indian street cow in a hand-knitted Gujarati-prairie winter sweater!
    const sweaterPalettes = [
      [0xd92638, 0xffbe0b, 0x1a759f],
      [0x197040, 0xff7700, 0xfff3b0],
      [0x7209b7, 0xf72585, 0x4cc9f0],
    ];
    const [swA, swB, swC] = sweaterPalettes[variant % sweaterPalettes.length];
    const bodyCol = 0xf0e4d0;
    const muzzleCol = 0x4a3b34;

    // Sculpted single-surface contoured torso + snugly fitted knitted sweater (zero Z-fighting!)
    // Lathe around Y, then rotated +PI/2 around X so axis runs along Z!
    const torsoProfile = [
      [0.0, -0.74], [0.18, -0.7], [0.32, -0.58], [0.39, -0.44],
      [0.425, -0.42], [0.445, -0.25], [0.455, 0.0], [0.445, 0.24], [0.415, 0.39],
      [0.37, 0.42], [0.33, 0.56], [0.18, 0.68], [0.0, 0.72],
    ];
    const tGeo = new THREE.LatheGeometry(torsoProfile.map(([r, y]) => new THREE.Vector2(r, y)), 22);
    tGeo.rotateX(Math.PI / 2);
    const nonIdx = tGeo.toNonIndexed();
    tGeo.dispose();
    nonIdx.computeVertexNormals();
    const tPos = nonIdx.attributes.position;
    const tCols = new Float32Array(tPos.count * 3);
    const cCream = new THREE.Color(bodyCol);
    const cTop = new THREE.Color(0xfbf5ea);
    const cSwA = new THREE.Color(swA);
    const cSwB = new THREE.Color(swB);
    const cSwC = new THREE.Color(swC);
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vy = tPos.getY(i);
      const vz = tPos.getZ(i);
      // Slight lateral compression for natural bovine chest
      tPos.setXYZ(i, vx * 0.88, vy * 0.96, vz);
      if (vz >= -0.43 && vz <= 0.40) {
        // Knitted horizontal + diamond zigzag stripes!
        const ang = Math.atan2(vy, vx);
        const zig = Math.sin(ang * 6) * 0.045;
        const band = Math.floor((vz + 0.43 + zig) / 0.14) % 3;
        const col = band === 0 ? cSwA : band === 1 ? cSwB : cSwC;
        tCols[i * 3] = col.r;
        tCols[i * 3 + 1] = col.g;
        tCols[i * 3 + 2] = col.b;
      } else {
        const up = THREE.MathUtils.clamp((vy + 0.4) / 0.8, 0, 1);
        _tmpColor.copy(cCream).lerp(cTop, up);
        tCols[i * 3] = _tmpColor.r;
        tCols[i * 3 + 1] = _tmpColor.g;
        tCols[i * 3 + 2] = _tmpColor.b;
      }
    }
    nonIdx.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
    nonIdx.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tPos.count * 2), 2));
    nonIdx.translate(0, 0.88, -0.05);
    c.buckets.painted.push(nonIdx);

    // Zebu shoulder hump
    c.addSphere('painted', 0.22, 12, 9, {
      pos: [0, 1.24, 0.32], scale: [0.78, 1.05, 1.1], color: 0xe6d6bc, topColor: 0xf7eee0,
    });
    // Knitted turtleneck collar around neck
    c.addCyl('painted', 0.23, 0.28, 0.18, 14, {
      pos: [0, 1.05, 0.52], rot: [Math.PI / 3.2, 0, 0], color: swB,
    });
    // Neck, dewlap, sculpted head & dark muzzle
    c.addCyl('painted', 0.19, 0.24, 0.36, 12, {
      pos: [0, 1.09, 0.65], rot: [Math.PI / 3.6, 0, 0], color: bodyCol,
    });
    c.addRoundedBox('painted', 0.06, 0.24, 0.26, 0.025, {
      pos: [0, 0.84, 0.55], rot: [0.35, 0, 0], color: 0xe0ceb2,
    }, 2);
    c.addRoundedBox('painted', 0.25, 0.26, 0.38, 0.08, {
      pos: [0, 1.15, 0.84], rot: [0.32, 0, 0], color: bodyCol,
    }, 2);
    c.addRoundedBox('painted', 0.19, 0.14, 0.16, 0.05, {
      pos: [0, 1.05, 1.0], rot: [0.32, 0, 0], color: muzzleCol,
    }, 2);
    for (const sx of [-1, 1]) {
      c.addSphere('painted', 0.032, 8, 7, { pos: [sx * 0.125, 1.21, 0.89], color: 0x181512 });
      c.addRoundedBox('painted', 0.14, 0.07, 0.04, 0.02, {
        pos: [sx * 0.18, 1.19, 0.76], rot: [0.2, 0, -sx * 0.45], color: 0xd9c2a3,
      }, 1);
      c.addTube('painted', [
        [sx * 0.09, 1.27, 0.78],
        [sx * 0.19, 1.36, 0.76],
        [sx * 0.22, 1.46, 0.84],
      ], 0.024, 8, 6, { color: 0xc8b598, topColor: 0x5c4b3b });
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lx = sx * 0.21;
        const lz = sz > 0 ? 0.42 : -0.46;
        c.addCyl('painted', 0.08, 0.06, 0.66, 10, { pos: [lx, 0.38, lz], color: bodyCol });
        c.addCyl('painted', 0.068, 0.075, 0.08, 10, { pos: [lx, 0.04, lz], color: 0x262220 });
      }
    }
    c.addTube('painted', [
      [0, 0.96, -0.72], [0.04, 0.72, -0.82], [0.06, 0.42, -0.79],
    ], 0.022, 8, 6, { color: 0xe0ceb2 });
    c.addSphere('painted', 0.045, 7, 6, {
      pos: [0.06, 0.38, -0.79], scale: [0.8, 1.4, 0.8], color: 0x3b2f28,
    });
  } else if (id === 'busstop') {
    const w = 3.2;
    const d = 1.45;
    const h = 2.45;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        c.addCyl('metal', 0.042, 0.045, h, 10, {
          pos: [sx * (w * 0.5 - 0.08), h * 0.5, sz * (d * 0.5 - 0.08)], color: 0x26323d,
        });
      }
    }
    c.addRoundedBox('metal', w + 0.35, 0.09, d + 0.45, 0.03, {
      pos: [0, h + 0.04, 0.05], rot: [0.08, 0, 0], color: 0x1a566e,
    }, 2);
    addSnowPillow(c, w + 0.25, d + 0.35, 0.12, [0, h + 0.12, 0.05], [0.08, 0, 0], 901, 'metal');
    addIcicles(c, [-w * 0.5, h - 0.02, d * 0.5 + 0.24], [w * 0.5, h - 0.02, d * 0.5 + 0.24], 14, 0.18, 902);
    c.addRoundedBox('glass', w - 0.18, h - 0.28, 0.02, 0.005, { pos: [0, h * 0.5, -d * 0.5 + 0.08], color: 0xdcf0ff }, 1);
    for (const sx of [-1, 1]) {
      c.addRoundedBox('glass', 0.02, h - 0.28, d - 0.22, 0.005, { pos: [sx * (w * 0.5 - 0.08), h * 0.5, 0], color: 0xdcf0ff }, 1);
    }
    c.addRoundedBox('metal', 2.0, 0.05, 0.42, 0.015, { pos: [-0.3, 0.48, -0.35], color: 0x45525e }, 2);
    for (const bx of [-1.0, 0.4]) {
      c.addCyl('metal', 0.03, 0.03, 0.48, 8, { pos: [bx, 0.24, -0.35], color: 0x2a333c });
    }
    // Gujarati + English Transit lightbox ad panel (512x512 atlas: top banner + portrait side poster!)
    c.addRoundedBox('metal', 0.14, h - 0.2, d - 0.18, 0.02, { pos: [w * 0.5 + 0.02, h * 0.5, 0], color: 0x1e2830 }, 1);
    customSignMat = getPropSignMat('busstop_v2', (ctx, sw, sh2) => {
      // Top landscape banner (0..512, 0..192 -> UV v: 0.625..1.0)
      ctx.fillStyle = '#0f4c5c';
      ctx.fillRect(0, 0, sw, 192);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(0, 0, sw, 64);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f4c5c';
      ctx.font = '800 30px "Baloo Bhai 2", sans-serif';
      ctx.fillText('રેજાઈના ટ્રાન્ઝિટ • REGINA BUS', sw / 2, 42);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 28px "Baloo Bhai 2", sans-serif';
      ctx.fillText('રૂટ ૬: વડોદરા એક્સપ્રેસ', sw / 2, 114);
      ctx.fillStyle = '#90e0ef';
      ctx.font = '600 20px "Baloo Bhai 2", sans-serif';
      ctx.fillText('NEXT BUS: WHEN SNOW MELTS', sw / 2, 158);

      // Portrait side ad (0..256, 200..512 -> UV u: 0..0.5, v: 0..0.609)
      ctx.fillStyle = '#8c2214';
      ctx.fillRect(0, 200, 256, 312);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 208, 240, 296);
      ctx.fillStyle = '#ffd166';
      ctx.font = '800 28px "Baloo Bhai 2", sans-serif';
      ctx.fillText('ગરમ ચા', 128, 275);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 22px "Baloo Bhai 2", sans-serif';
      ctx.fillText('બસ સ્ટોપ પાછળ જ!', 128, 325);
      ctx.fillStyle = '#ffccd5';
      ctx.font = '600 18px "Baloo Bhai 2", sans-serif';
      ctx.fillText('HOT CHAI • $2', 128, 390);
      ctx.fillStyle = '#ffe58f';
      ctx.font = '700 16px "Baloo Bhai 2", sans-serif';
      ctx.fillText('REGINA WINTER STOP', 128, 455);
    }, 512, 512);
    c.addSignPlane(1.45, 0.56, [0.01, 0.63, 0.99, 0.99], { pos: [0, h - 0.82, -d * 0.5 + 0.12] });
    c.addSignPlane(1.18, 1.5, [0.01, 0.01, 0.49, 0.60], {
      pos: [w * 0.5 + 0.1, h * 0.52, 0], rot: [0, Math.PI / 2, 0],
    });
  } else if (id === 'trafficlight') {
    const poleH = 5.9;
    const armLen = 5.4;
    c.addCyl('metal', 0.14, 0.2, 0.45, 12, { pos: [0, 0.225, 0], color: 0x2c3238 });
    c.addCyl('metal', 0.085, 0.14, poleH - 0.45, 12, { pos: [0, 0.45 + (poleH - 0.45) * 0.5, 0], color: 0x384048 });
    c.addTube('metal', [
      [0, poleH - 0.2, 0], [armLen * 0.45, poleH + 0.12, 0], [armLen, poleH + 0.18, 0],
    ], 0.068, 12, 8, { color: 0x454e58 });
    addSnowPillow(c, armLen * 0.85, 0.14, 0.05, [armLen * 0.5, poleH + 0.2, 0], [0, 0, 0], 1001, 'metal');

    for (const hx of [2.5, 4.7]) {
      c.addRoundedBox('metal', 0.48, 1.15, 0.04, 0.02, { pos: [hx, poleH - 0.42, 0.04], color: 0xf4c41c }, 1);
      c.addRoundedBox('metal', 0.4, 1.07, 0.24, 0.02, { pos: [hx, poleH - 0.42, 0.14], color: 0x1c2024 }, 2);
      const lensY = [poleH - 0.1, poleH - 0.42, poleH - 0.74];
      const glowIdx = [9, 10, 11];
      for (let i = 0; i < 3; i++) {
        c.addCyl('metal', 0.125, 0.125, 0.15, 10, {
          pos: [hx, lensY[i] + 0.04, 0.3], rot: [Math.PI / 2, 0, 0], color: 0x1a1e22,
        });
        c.addSphere('glow', 0.105, 10, 8, {
          pos: [hx, lensY[i], 0.29], scale: [1, 1, 0.4], glowIndex: glowIdx[i],
        });
      }
    }
    customSignMat = getPropSignMat('trafficlight_v2', (ctx, w, h) => {
      ctx.fillStyle = '#185c37';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 34px "Baloo Bhai 2", sans-serif';
      ctx.fillText('VICTORIA AVE • વિક્ટોરિયા રોડ', w / 2, h / 2);
    }, 512, 128);
    c.addSignPlane(1.45, 0.36, [0.01, 0.01, 0.99, 0.99], { pos: [1.3, poleH + 0.08, 0.1] });
  } else if (id === 'billboard') {
    const ad = BILLBOARD_ADS[variant % BILLBOARD_ADS.length];
    const w = 5.2;
    const h = 2.6;
    const boardY = 3.5;
    for (const sx of [-1.45, 1.45]) {
      c.addCyl('metal', 0.13, 0.16, boardY, 12, { pos: [sx, boardY * 0.5, 0], color: 0x3b434c });
    }
    c.addRoundedBox('metal', w + 0.24, h + 0.24, 0.22, 0.04, { pos: [0, boardY, 0.08], color: 0x262b30 }, 2);
    c.addRoundedBox('metal', w, 0.06, 0.42, 0.015, { pos: [0, boardY - h * 0.5 - 0.16, 0.38], color: 0x525c66 }, 1);
    for (const lx of [-1.8, 0, 1.8]) {
      c.addTube('metal', [
        [lx, boardY - h * 0.5 - 0.12, 0.2], [lx, boardY - h * 0.5 - 0.1, 0.65], [lx, boardY - h * 0.5 + 0.08, 0.72],
      ], 0.016, 8, 6, { color: 0x2f353d });
      c.addSphere('glow', 0.048, 8, 6, { pos: [lx, boardY - h * 0.5 + 0.11, 0.68], glowIndex: 0 });
    }
    addSnowPillow(c, w + 0.2, 0.28, 0.12, [0, boardY + h * 0.5 + 0.16, 0.08], [0, 0, 0], 1101 + variant, 'metal');
    customSignMat = getPropSignMat(`billboard_v2_${variant % BILLBOARD_ADS.length}`, (ctx, cw, ch) => {
      ctx.fillStyle = ad.bg;
      ctx.fillRect(0, 0, cw, ch);
      drawOrnateBorder(ctx, 0, 0, cw, ch, ad.border, '#ffffff');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 38px "Baloo Bhai 2", sans-serif';
      ctx.fillText(ad.gu1, cw / 2, 78);
      ctx.fillStyle = ad.border;
      ctx.font = '800 34px "Baloo Bhai 2", sans-serif';
      ctx.fillText(ad.gu2, cw / 2, 138);
      ctx.fillStyle = '#e8f1f5';
      ctx.font = '700 22px "Baloo Bhai 2", sans-serif';
      ctx.fillText(ad.en, cw / 2, 200);
    });
    c.addSignPlane(w, h, [0.01, 0.01, 0.99, 0.99], { pos: [0, boardY, 0.2] });
  } else if (id === 'toran') {
    const halfSpan = 7.0;
    const poleH = 4.65;
    for (const sx of [-1, 1]) {
      c.addCyl('painted', 0.075, 0.11, poleH, 12, {
        pos: [sx * halfSpan, poleH * 0.5, 0], color: 0x9e1c24, topColor: 0xf4a226,
      });
      c.addLathe('painted', [
        [0, 0], [0.09, 0.05], [0.11, 0.14], [0.05, 0.24], [0.02, 0.34], [0, 0.34],
      ], 12, { pos: [sx * halfSpan, poleH, 0], color: 0xf4b41a });
      addSnowPillow(c, 0.55, 0.55, 0.12, [sx * halfSpan, 0.06, 0], [0, 0, 0], 1201 + sx, 'painted');
    }
    addMarigolds(c, [-halfSpan, poleH - 0.15, 0], [0, poleH - 0.85, 0], 0.35, 22, 1205);
    addMarigolds(c, [0, poleH - 0.85, 0], [halfSpan, poleH - 0.15, 0], 0.35, 22, 1206);
    const pennantColors = [0xe63946, 0xffbe0b, 0x2a9d8f, 0xfb5607, 0x8338ec];
    for (let i = 0; i < 24; i++) {
      const t = (i + 0.5) / 24;
      const x = THREE.MathUtils.lerp(-halfSpan + 0.25, halfSpan - 0.25, t);
      const y = poleH - 0.2 - Math.sin(t * Math.PI) * 0.95;
      c.addCone('painted', 0.12, 0.28, 3, {
        pos: [x, y - 0.14, 0], rot: [Math.PI, 0, 0], color: pennantColors[i % pennantColors.length],
      });
    }
    addBulbString(c, [-halfSpan, poleH - 0.35, 0.04], [halfSpan, poleH - 0.35, 0.04], 0.95, 24);
  } else if (id === 'icehut') {
    const w = 2.25;
    const d = 2.05;
    const h = 1.95;
    for (const sx of [-1, 1]) {
      c.addRoundedBox('painted', 0.14, 0.16, d + 0.45, 0.03, {
        pos: [sx * 0.92, 0.08, 0], color: 0x593a22,
      }, 2);
    }
    c.addRoundedBox('painted', w, h, d, 0.04, {
      pos: [0, 0.16 + h * 0.5, 0], color: 0x1e6b7b, topColor: 0x29879b,
    }, 2);
    c.addRoundedBox('painted', 0.72, 1.55, 0.06, 0.015, {
      pos: [-0.42, 0.96, d * 0.5 + 0.02], color: 0xa62626,
    }, 2);
    c.addSphere('painted', 0.03, 8, 6, { pos: [-0.14, 0.95, d * 0.5 + 0.06], color: 0xf4c41c });
    // Pitched corrugated roof + matching pitched snow blankets on both slopes!
    for (const sx of [-1, 1]) {
      c.addRoundedBox('painted', w * 0.62, 0.07, d + 0.34, 0.02, {
        pos: [sx * 0.58, h + 0.28, 0], rot: [0, 0, -sx * 0.3], color: 0x45525e,
      }, 2);
      addSnowPillow(c, w * 0.58, d + 0.24, 0.09, [sx * 0.58, h + 0.35, 0], [0, 0, -sx * 0.3], 1301 + sx, 'painted');
    }
    addIcicles(c, [-w * 0.52, h + 0.06, d * 0.5 + 0.16], [w * 0.52, h + 0.06, d * 0.5 + 0.16], 10, 0.17, 1302, 'painted');
    c.addCyl('painted', 0.085, 0.09, 0.85, 10, { pos: [0.55, h + 0.55, -0.4], color: 0x3b4048 });
    c.addCone('painted', 0.15, 0.1, 10, { pos: [0.55, h + 1.0, -0.4], color: 0x2f343b });
    c.addRoundedBox('glow', 0.46, 0.46, 0.05, 0.015, { pos: [0.48, 1.32, d * 0.5 + 0.01], glowIndex: 12 }, 1);
    for (const sx of [-1, 1]) {
      c.addRoundedBox('glow', 0.05, 0.46, 0.52, 0.015, { pos: [sx * (w * 0.5 + 0.01), 1.32, 0], glowIndex: 12 }, 1);
    }
  } else {
    throw new Error(`Unknown prop id: ${id}`);
  }

  const bucketMaterials = {
    painted: sh.painted,
    metal: sh.metal,
    snow: sh.snow,
    glass: sh.glass,
    glow: sh.glow,
    sign: customSignMat || sh.painted,
  };

  const merged = c.merge();
  return Object.entries(merged).map(([bucket, geometry]) => ({
    geometry,
    material: bucketMaterials[bucket],
    isOpaque: bucket !== 'glass',
  }));
}

const _propPartsCache = new Map();

export function propParts(id) {
  const key = `${id}:0`;
  if (!_propPartsCache.has(key)) {
    _propPartsCache.set(key, buildPropParts(id, 0));
  }
  // Return clean [{ geometry, material }] spec per contract
  return _propPartsCache.get(key).map(({ geometry, material }) => ({ geometry, material }));
}

function getPropVariantCount(id) {
  if (id === 'billboard') return BILLBOARD_ADS.length;
  if (id === 'snowbank' || id === 'spruce' || id === 'elm' || id === 'cow') return 3;
  return 1;
}

export function createProp(id, seed = 1) {
  const variants = getPropVariantCount(id);
  const variant = Math.abs(Math.floor(seed)) % variants;
  const key = `${id}:${variant}`;
  if (!_propPartsCache.has(key)) {
    _propPartsCache.set(key, buildPropParts(id, variant));
  }
  const parts = _propPartsCache.get(key);
  const group = new THREE.Group();
  group.name = `prop_${id}`;
  for (const part of parts) {
    const mesh = new THREE.Mesh(part.geometry, part.material);
    mesh.castShadow = part.isOpaque;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
