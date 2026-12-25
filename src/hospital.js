// Regina General Hospital & Pasqua Hospital: real OSM footprints, ambulance bay exteriors, walk-in interiors,
// Saskatchewan Health Card, triage, doctor check-up, pharmacy medicines, and pass-out admission.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Inside, OX, OZ } from './inside.js';
import { randomPedLook } from './characters.js';
import { money } from './life.js';
import { X } from './lifeui.js';
import { pip } from './world.js';
import { LEAN } from './lean.js';
import { pick, clamp } from './actors.js';

const SPECS = [
  {
    id: 'rgh',
    match: /^Regina General Hospital$/i,
    near: [777, 452],
    en: 'Regina General Hospital',
    gu: 'રેજાઈના જનરલ હોસ્પિટલ',
    short: 'RGH',
    addr: '1440 14th Ave',
    accent: '#146c78',
    wall: '#f1f5f5',
    trim: '#d9e4e6',
    curtain: '#6ca8ad',
    chair: '#1d6f7a',
    flip: 1,
    prefer: [1, 0], // prefer East facade toward Toronto Street
  },
  {
    id: 'pasqua',
    match: /^Pasqua Hospital$/i,
    near: [-1880, -680],
    en: 'Pasqua Hospital',
    gu: 'પાસક્વા હોસ્પિટલ',
    short: 'Pasqua',
    addr: '4101 Dewdney Ave',
    accent: '#234f7a',
    wall: '#f4f2ec',
    trim: '#dce2ea',
    curtain: '#7a9ec2',
    chair: '#2d5c8a',
    flip: -1,
    prefer: [0, -1], // prefer North facade toward Dewdney Avenue
  },
];

export const MEDS = [
  { id: 'pain', gu: 'દુખાવાની ગોળીઓ', en: 'Painkillers', c: 12, d: X('તબિયત +25 તરત', 'Health +25 right away'), hp: 25 },
  { id: 'flu', gu: 'શરદી-ખાંસીની સિરપ', en: 'Cold & flu syrup', c: 15, d: X('૪ મિનિટ ઠંડી અડધી લાગશે', 'Warmth drains half as fast for 4 min'), flu: 240 },
  { id: 'ors', gu: 'ઓઆરએસ પાવડર', en: 'ORS hydration pack', c: 6, d: X('પેટ +28, ઊર્જા +10, મૂડ +4', 'Food +28, energy +10, mood +4'), h: 28, e: 10, m: 4 },
  { id: 'band', gu: 'પટ્ટી કિટ', en: 'Bandage kit', c: 18, d: X('સાથે રાખો (વધુમાં વધુ 3) · B દબાવી વાપરો', 'Carry up to 3 · press B or use in Health app'), carry: 'bandages', max: 3 },
  { id: 'tonic', gu: 'તાકાતનું ટોનિક', en: 'Energy tonic', c: 10, d: X('ઊર્જા +38 તરત', 'Energy +38 right away'), e: 38 },
  { id: 'balm', gu: 'માથાના દુખાવાનો બામ', en: 'Headache balm', c: 8, d: X('મૂડ +22, ગરમાવો +10', 'Mood +22, warmth +10'), m: 22, w: 10 },
];

const DOC_LINES = [
  X('એલા, આટલી ઠંડીમાં સ્વેટર વગર ફરવાની શી જરૂર હતી? જા, ગરમ ચા પીને આરામ કર!', 'Why were you out in this cold without a sweater? Go grab hot chai and rest!'),
  X('બધું બરાબર છે બકા, પણ ગાડી ધીમે ચલાવ — રેજાઈના છે, રેસનો ટ્રેક નથી!', 'All good buddy, just drive slower — this is Regina, not a race track!'),
  X('બીપી ને હાર્ટબીટ એકદમ ફર્સ્ટ ક્લાસ છે. બસ, ખાવામાં થેપલા ઓછા ને શાક વધારે રાખજે!', 'BP and heartbeat are first class. Just go easy on the extra theplas!'),
  X('થોડી વાર લાગી એ માટે સોરી, બહાર ચાની લાઇન લાંબી હતી. હવે તું એકદમ ટનાટન!', 'Sorry for the wait, the chai line was packed. You are good as new now!'),
  X('બરફમાં લપસ્યો કે શું? હાડકાં મજબૂત છે, પણ બહાર સાચવીને ચાલજે હોં!', 'Slipped on the ice? Strong bones, just watch your step out there!'),
  X('લો, પટ્ટી બાંધી દીધી. હવે પાછો રિક્ષામાં સ્ટંટ કરવા ન નીકળતો!', 'All patched up. Now do not go doing stunts in that rickshaw again!'),
];

const polyArea = p => {
  let a = 0; const n = p.length / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
  return a / 2;
};

function findBuilding(G, spec) {
  const blds = G.M.blds;
  let b = blds.find(q => spec.match.test(q.name || ''));
  if (b) return b;
  // Fallback: largest building within 200 m of expected hospital centre
  let best = null, ba = 0;
  for (const q of blds) {
    if (Math.hypot(q.x - spec.near[0], q.z - spec.near[1]) > 200) continue;
    const a = Math.abs(polyArea(q.p));
    if (a > ba) { ba = a; best = q; }
  }
  return best;
}

function raySelf(x, z, nx, nz, p) {
  let best = 999; const n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x0 = p[i * 2], z0 = p[i * 2 + 1], sx = p[j * 2] - x0, sz = p[j * 2 + 1] - z0;
    const den = nx * sz - nz * sx; if (Math.abs(den) < 1e-9) continue;
    const t = ((x0 - x) * sz - (z0 - z) * sx) / den, u = ((x0 - x) * nz - (z0 - z) * nx) / den;
    if (t > .25 && t < best && u >= 0 && u <= 1) best = t;
  }
  return best;
}

function chooseEntrance(G, spec, b) {
  const p = b.p, n = p.length / 2, sgn = polyArea(p) > 0 ? 1 : -1;
  let best = null;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x0 = p[i * 2], z0 = p[i * 2 + 1], x1 = p[j * 2], z1 = p[j * 2 + 1];
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 16) continue;
    let nx = dz / len * sgn, nz = -dx / len * sgn;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    if (pip(mx + nx * .4, mz + nz * .4, p)) { nx = -nx; nz = -nz; }
    if (raySelf(mx + nx * .5, mz + nz * .5, nx, nz, p) < 22) continue;
    // Apron must be free of buildings and roads up to 14 m out
    const px = mx + nx * 2.4, pz = mz + nz * 2.4;
    if (pip(px, pz, p) || !G.clear(mx + nx * 7, mz + nz * 7, 3.2, .3)) continue;
    const pub = G.roads.near(px, pz, e => e.c <= 3 && e.n >= 0, 3);
    if (!pub) continue;
    const align = nx * spec.prefer[0] + nz * spec.prefer[1];
    const roadPenalty = align > .7 ? 0 : 80;
    const anyR = G.roads.near(mx + nx * 5, mz + nz * 5, null, 1);
    const roadClear = anyR ? Math.max(0, anyR.d - anyR.e.w / 2) : 20;
    const score = pub.d + roadPenalty - Math.min(len, 40) * .35 - Math.min(roadClear, 15) * .6;
    if (!best || score < best.score) best = { mx, mz, nx, nz, len, road: pub, score, bh: b.h || 8.5 };
  }
  if (!best) {
    const x = spec.near[0], z = spec.near[1];
    const pub = G.roads.near(x, z, e => e.c <= 3 && e.n >= 0, 4) || { x, z: z + 20, e: { w: 9, n: 0 } };
    return { mx: x, mz: z, nx: 0, nz: 1, len: 24, road: pub, bh: b.h || 8.5 };
  }
  return best;
}

export function hospitals(G) {
  return (G.hosp?.list || []).map(h => ({ id: h.id, gu: h.gu, en: h.en, x: h.door.x, z: h.door.z }));
}

// ---------- canvas textures (plain text, zero logos)
function mkTex(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LEAN ? 2 : 4;
  return t;
}

function fitText(g, txt, x, y, maxW, font, col) {
  g.font = font; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(txt).width;
  g.save(); g.translate(x, y); if (w > maxW) g.scale(maxW / w, 1); g.fillText(txt, 0, 0); g.restore();
}

const signTex = h => mkTex(1024, 192, (g, w, hh) => {
  g.fillStyle = '#0f2738'; g.fillRect(0, 0, w, hh);
  g.strokeStyle = '#d9ecf2'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, hh - 20);
  fitText(g, h.en.toUpperCase(), w / 2, 72, w - 60, '800 58px "Hind Vadodara","Baloo Bhai 2",sans-serif', '#ffffff');
  fitText(g, `${h.gu}  ·  ${h.addr}`, w / 2, 138, w - 60, '600 32px "Hind Vadodara","Baloo Bhai 2",sans-serif', '#9ed8e6');
});

const erTex = () => mkTex(1024, 96, (g, w, h) => {
  g.fillStyle = '#b91c22'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
  fitText(g, 'EMERGENCY   ·   ઈમરજન્સી', w / 2, h / 2 + 2, w - 64, '800 52px "Hind Vadodara","Baloo Bhai 2",sans-serif', '#ffffff');
});

const hSignTex = () => mkTex(256, 256, (g, w, h) => {
  g.fillStyle = '#0b5cad'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.strokeRect(16, 16, w - 32, h - 32);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 168px "Hind Vadodara",sans-serif'; g.fillText('H', w / 2, h / 2 + 8);
});

const lobbyTex = h => mkTex(512, 256, (g, w, hh) => {
  const q = g.createLinearGradient(0, 0, 0, hh);
  q.addColorStop(0, '#eef7f8'); q.addColorStop(.65, '#cfe3e6'); q.addColorStop(1, '#7c9499');
  g.fillStyle = q; g.fillRect(0, 0, w, hh);
  g.fillStyle = '#ffffff'; for (const x of [50, 190, 330]) g.fillRect(x, 16, 110, 12);
  g.fillStyle = h.accent; g.fillRect(140, 146, 232, 78);
  fitText(g, 'RECEPTION  ·  સ્વાગત', w / 2, 68, 360, '700 28px "Hind Vadodara",sans-serif', '#183642');
});

// ---------- merged geometry builder per material
class ExtBuilder {
  constructor() { this.b = new Map(); }
  add(geo, matKey, x, y, z, ry = 0, rx = 0, rz = 0) {
    geo = geo.index ? geo.toNonIndexed() : geo;
    const m4 = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
      new THREE.Vector3(1, 1, 1)
    );
    geo.applyMatrix4(m4);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal'].includes(k)) geo.deleteAttribute(k);
    (this.b.get(matKey) || this.b.set(matKey, []).get(matKey)).push(geo);
  }
  box(w, h, d, m, x, y, z, r = 0, ry = 0) {
    const g = r && !LEAN ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)) : new THREE.BoxGeometry(w, h, d);
    this.add(g, m, x, y + h / 2, z, ry);
  }
  cyl(rt, rb, h, m, x, y, z, n = 12, rx = 0, ry = 0, rz = 0) {
    this.add(new THREE.CylinderGeometry(rt, rb, h, LEAN ? Math.min(n, 8) : n), m, x, y + h / 2, z, ry, rx, rz);
  }
  build(group, junk) {
    const mats = [];
    for (const [k, list] of this.b) {
      const [col, rough, metal, em, op] = k.split('|');
      const mt = new THREE.MeshStandardMaterial({
        color: col, roughness: +rough, metalness: +metal,
        transparent: +op < 1, opacity: +op,
      });
      if (+em > 0) { mt.emissive.set(col); mt.emissiveIntensity = +em; }
      const merged = mergeGeometries(list);
      for (const g of list) g.dispose();
      const mesh = new THREE.Mesh(merged, mt);
      mesh.castShadow = !LEAN && +op >= 1 && +em === 0;
      mesh.receiveShadow = true;
      group.add(mesh); junk.push(merged, mt); mats.push(mt);
    }
    this.b.clear();
    return mats;
  }
}

function addAmbulance(eb, cx, cz, yaw, barMeshes) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const P = (lx, ly, lz) => [cx + lx * c + lz * s, ly, cz - lx * s + lz * c];
  const W = '#f5f6f7|0.36|0.12|0|1';
  const OR = '#ea580c|0.42|0.08|0|1';
  const BK = '#1f242b|0.72|0.15|0|1';
  const GL = '#1a2d3d|0.12|0.45|0|0.88';
  const ST = '#b8c0c8|0.28|0.78|0|1';
  const HL = '#fff6d6|0.2|0|1.4|1';
  const TL = '#d92626|0.25|0|1.1|1';
  const bx = (w, h, d, lx, ly, lz, m, r = .08) => { const [x, y, z] = P(lx, ly, lz); eb.box(w, h, d, m, x, y, z, r, yaw); };
  // Chassis & box body (wheels radius 0.38 -> bottom y=0, axle at y=0.38)
  bx(2.12, .22, 5.4, 0, .32, 0, BK, .04);
  bx(2.18, 1.88, 3.65, 0, .52, -.85, W, .12); // patient box
  bx(2.22, .32, 3.7, 0, 1.02, -.85, OR, .02); // orange visibility band
  bx(2.04, 1.38, 1.15, 0, .52, 1.5, W, .12); // cab
  bx(2.02, .72, .95, 0, .52, 2.32, W, .12); // hood
  bx(1.86, .58, .08, 0, 1.22, 2.11, GL, .02); // windshield (proud of rounded cab)
  bx(1.1, .34, .08, 0, .66, 2.8, BK, .02); // front grille
  bx(2.08, .18, .22, 0, .38, 2.74, ST, .03); // front bumper
  bx(2.2, .18, .22, 0, .38, -2.68, ST, .03); // rear step bumper
  // Side cab windows & rear windows
  for (const sx of [-1, 1]) {
    bx(.06, .52, .82, sx * 1.03, 1.24, 1.52, GL, .01);
    bx(.36, .18, .08, sx * .76, .74, 2.8, HL, .02); // horizontal headlights
    bx(.18, .34, .08, sx * .88, .76, -2.7, TL, .01); // rear taillights
    bx(.52, .48, .06, sx * .5, 1.48, -2.69, GL, .01); // rear door windows
    // Orange side stripe along cab
    bx(.06, .26, 1.88, sx * 1.04, .92, 1.72, OR, .01);
    // Wheels grounded at y = 0 (radius .38)
    for (const wz of [-1.75, 1.78]) {
      const [wx, wy, wzz] = P(sx * 1.02, .38, wz);
      eb.cyl(.38, .38, .28, BK, wx, wy - .14, wzz, 12, 0, yaw, Math.PI / 2);
      eb.cyl(.21, .21, .3, ST, wx, wy - .15, wzz, 10, 0, yaw, Math.PI / 2);
    }
  }
  // Roof AC unit & light bar housing
  bx(1.05, .22, 1.15, 0, 2.38, -1.2, W, .04);
  bx(1.36, .08, .28, 0, 1.9, 1.55, BK, .02);
  // Flashing red & blue lightbar domes (separate small meshes so they pulse at night)
  for (const [lx, col] of [[-.44, '#ff2626'], [.44, '#267dff']]) {
    const [rx, ry, rz] = P(lx, 2.02, 1.55);
    barMeshes.push({ x: rx, y: ry, z: rz, yaw, col });
  }
}

function buildExterior(h, G) {
  const g = new THREE.Group();
  g.position.set(h.mx, 0, h.mz);
  g.rotation.y = Math.atan2(h.nx, h.nz);
  const junk = [], eb = new ExtBuilder(), bars = [], walls = [];
  const C = h.accent;
  const CONC = '#d0d3d5|0.88|0.02|0|1';
  const DARK = '#242c33|0.48|0.55|0|1';
  const RED = '#b91c22|0.45|0.12|0|1';
  const WHITE = '#f4f6f7|0.55|0.08|0|1';
  const STEEL = '#9da6ae|0.28|0.82|0|1';
  const BLUE = '#0b5cad|0.45|0.15|0|1';
  const WOOD = '#8a5d38|0.78|0.02|0|1';
  const LEAF = '#3c7a49|0.86|0|0|1';
  const YEL = '#e8b923|0.7|0|0|1';
  const GL = '#bfe3ee|0.08|0.35|0|0.42';

  // Concrete forecourt pad flush with ground (y = 0..0.06)
  eb.box(26, .05, 13.5, CONC, 0, 0, 6.75);
  // Painted ambulance bay stripes (subtle yellow)
  for (const x of [-10.8, -4.6, 4.6, 10.8]) eb.box(.14, .015, 7.6, YEL, x, .05, 8.8);
  // Walkable path stripe straight to the door
  eb.box(5.6, .012, 13.2, '#e2e6e8|0.85|0|0|1', 0, .05, 6.6);

  // Automatic glass entrance frame & vestibule recessed against wall (z = 0.08..0.65)
  eb.box(6.4, 3.65, .22, DARK, 0, .05, .14);
  eb.box(.18, 3.5, .42, DARK, -3.1, .05, .25);
  eb.box(.18, 3.5, .42, DARK, 3.1, .05, .25);
  eb.box(6.4, .22, .46, DARK, 0, 3.5, .27);
  // Center sliding door mullions & push bars
  for (const x of [-1.45, 0, 1.45]) eb.box(.08, 3.0, .1, STEEL, x, .05, .36);
  eb.box(1.2, .05, .06, STEEL, -.72, 1.05, .42);
  eb.box(1.2, .05, .06, STEEL, .72, 1.05, .42);
  // Warm doormat
  eb.box(3.4, .025, 1.4, '#2a3036|0.95|0|0|1', 0, .05, 1.15);

  // Warm glowing interior lobby plane visible behind the automatic doors
  const lbT = lobbyTex(h);
  const lbM = new THREE.MeshStandardMaterial({ map: lbT, emissive: '#fff4df', emissiveMap: lbT, emissiveIntensity: .65, roughness: .5 });
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.1), lbM);
  lb.position.set(0, 1.65, .28); g.add(lb); junk.push(lbT, lbM, lb.geometry);
  // Glass panes in front of lobby backing
  const glM = new THREE.MeshStandardMaterial({ color: '#b9dde8', roughness: .08, metalness: .35, transparent: true, opacity: .38 });
  const glP = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 3.1), glM);
  glP.position.set(0, 1.65, .34); g.add(glP); junk.push(glM, glP.geometry);

  // Red EMERGENCY canopy over the ambulance drive-up bay (z = 0..6.8)
  eb.box(10.6, .16, 6.8, WHITE, 0, 3.85, 3.4); // underside slab
  eb.box(10.8, .66, 6.95, RED, 0, 4.0, 3.47); // red fascia box
  eb.box(10.9, .1, 7.05, DARK, 0, 4.66, 3.47); // roof coping
  // Canopy steel support columns grounded on y = 0
  for (const x of [-4.8, 4.8]) {
    eb.cyl(.18, .22, .45, '#b8bdc2|0.7|0.05|0|1', x, .05, 6.3, 12);
    eb.cyl(.13, .13, 3.4, STEEL, x, .5, 6.3, 12);
  }
  // Underside lit ceiling strips
  eb.box(2.8, .04, .32, '#fff9ee|1|0|1.6|1', -2.2, 3.81, 3.4);
  eb.box(2.8, .04, .32, '#fff9ee|1|0|1.6|1', 2.2, 3.81, 3.4);
  // Canopy front EMERGENCY sign (aspect matches 1024x96 canvas)
  const erT = erTex();
  const erM = new THREE.MeshStandardMaterial({ map: erT, emissive: '#fff', emissiveMap: erT, emissiveIntensity: .9, roughness: .4 });
  const erP = new THREE.Mesh(new THREE.PlaneGeometry(8.6, .66), erM);
  erP.position.set(0, 4.33, 6.97); g.add(erP); junk.push(erT, erM, erP.geometry);

  // Lit hospital name sign high on facade
  const sy = Math.min(Math.max(5.5, h.bh - 1.3), 7.4);
  eb.box(13.6, 2.2, .3, DARK, 0, sy - 1.1, .16);
  const snT = signTex(h);
  const snM = new THREE.MeshStandardMaterial({ map: snT, emissive: '#fff', emissiveMap: snT, emissiveIntensity: .85, roughness: .4 });
  const snP = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 2.0), snM);
  snP.position.set(0, sy, .33); g.add(snP); junk.push(snT, snM, snP.geometry);

  // Blue "H" road sign standing beside the forecourt facing approaching traffic
  const hx = 10.6, hz = 12.2;
  eb.cyl(.07, .08, 4.2, STEEL, hx, 0, hz, 8);
  eb.box(1.5, 1.5, .1, BLUE, hx, 3.45, hz);
  const hT = hSignTex();
  const hM = new THREE.MeshStandardMaterial({ map: hT, emissive: '#fff', emissiveMap: hT, emissiveIntensity: .45, roughness: .35 });
  for (const [ry, dz] of [[0, .06], [Math.PI, -.06]]) {
    const hp = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.42), hM);
    hp.position.set(hx, 4.2, hz + dz); hp.rotation.y = ry; g.add(hp); junk.push(hp.geometry);
  }
  junk.push(hT, hM);

  // Wheelchair ramp along the left side of entrance apron with double steel handrails
  eb.box(2.0, .14, 5.2, CONC, -6.9, 0, 2.8, 0, 0);
  // Subtle sloped concrete wedge approximation along +Z
  for (let i = 0; i < 6; i++) eb.box(2.0, .14 * (1 - i / 6), .86, CONC, -6.9, 0, 5.4 + i * .86);
  for (const rx of [-7.85, -5.95]) {
    for (const rz of [.5, 2.8, 5.2, 7.6, 10.0]) eb.cyl(.03, .03, .92, STEEL, rx, .05, rz, 8);
    eb.box(.045, .045, 9.5, STEEL, rx, .92, 5.25);
    eb.box(.035, .035, 9.5, STEEL, rx, .58, 5.25);
  }

  // Two outdoor benches flanking the main glass doors
  for (const bx of [-4.2, 4.2]) {
    eb.box(1.9, .08, .55, WOOD, bx, .44, 1.9, .02);
    eb.box(1.9, .4, .07, WOOD, bx, .56, 1.66, .02);
    for (const lx of [-.78, .78]) eb.box(.08, .44, .46, DARK, bx + lx, .05, 1.9);
  }

  // Concrete planters with green shrubs flanking entrance and bay corners
  for (const [px, pz] of [[-5.6, 1.3], [5.6, 1.3], [-11.5, 1.3], [11.5, 1.3]]) {
    eb.box(1.1, .52, 1.1, '#a9b0b5|0.88|0|0|1', px, .05, pz, .04);
    eb.box(.96, .06, .96, '#4c3a28|0.95|0|0|1', px, .54, pz);
    eb.add(new THREE.IcosahedronGeometry(.48, LEAN ? 0 : 1), LEAF, px, .92, pz);
    eb.add(new THREE.IcosahedronGeometry(.32, LEAN ? 0 : 1), '#4e9158|0.86|0|0|1', px + .18, 1.05, pz - .12);
  }

  // Two parked ambulances inside the bay, well clear of the walkway and public road
  addAmbulance(eb, -7.7, 9.0, 0, bars);
  addAmbulance(eb, 7.7, 9.0, 0, bars);

  eb.build(g, junk);

  // Lightbar glowing domes (animated red/blue pulse)
  const barMats = bars.map(b => {
    const m = new THREE.MeshStandardMaterial({ color: b.col, emissive: b.col, emissiveIntensity: 1.6, roughness: .2 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.34, .11, .2), m);
    mesh.position.set(b.x, b.y, b.z); mesh.rotation.y = b.yaw;
    g.add(mesh); junk.push(mesh.geometry, m);
    return { m, red: b.col === '#ff2626' };
  });

  // Wall colliders for parked ambulances and canopy columns
  const cs = Math.cos(g.rotation.y), sn = Math.sin(g.rotation.y);
  const W = (lx, lz) => [h.mx + lx * cs + lz * sn, h.mz - lx * sn + lz * cs];
  const addBoxWall = (cx, cz, hw, hd) => {
    const pts = [W(cx - hw, cz - hd), W(cx + hw, cz - hd), W(cx + hw, cz + hd), W(cx - hw, cz + hd)];
    for (let i = 0; i < 4; i++) walls.push(G.walls.add(...pts[i], ...pts[(i + 1) % 4], 2.2));
  };
  addBoxWall(-7.7, 9.0, 1.15, 2.8);
  addBoxWall(7.7, 9.0, 1.15, 2.8);

  return { g, junk, barMats, lbM, snM, erM, hM, walls };
}

// ---------- hospital doctor uniform look (reused between visits)
const DOC_LOOKS = new Map();
function staffLook(key, top, seed) {
  if (!DOC_LOOKS.has(key)) {
    const L = randomPedLook(seed);
    L.top = { ...L.top, color: top };
    L.dye = [top, '#2a333d'];
    L.hat = null;
    DOC_LOOKS.set(key, L);
  }
  return DOC_LOOKS.get(key);
}

// ---------- live ECG heartbeat monitor canvas
function makeECG() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 144;
  const g = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  let phase = 0, acc = 0;
  const draw = () => {
    g.fillStyle = '#07161e'; g.fillRect(0, 0, 256, 144);
    g.strokeStyle = '#113340'; g.lineWidth = 1;
    for (let x = 0; x < 256; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 144); g.stroke(); }
    for (let y = 0; y < 144; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    // Scrolling green ECG line
    g.strokeStyle = '#3eff9a'; g.lineWidth = 2.6; g.beginPath();
    for (let x = 0; x < 192; x += 2) {
      const u = ((x / 64 + phase) % 1 + 1) % 1;
      let y = 78;
      if (u > .2 && u < .28) y -= Math.sin((u - .2) / .08 * Math.PI) * 8;
      else if (u > .33 && u < .36) y += 10;
      else if (u > .36 && u < .41) y -= 44;
      else if (u > .41 && u < .45) y += 18;
      else if (u > .58 && u < .72) y -= Math.sin((u - .58) / .14 * Math.PI) * 14;
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
    // Moving sweep cursor gap
    const sx = (phase * 192) % 192;
    g.fillStyle = '#07161e'; g.fillRect(sx, 8, 8, 128);
    // Readout sidebar
    g.fillStyle = '#3eff9a'; g.font = '700 26px "Hind Vadodara",monospace'; g.textAlign = 'left';
    g.fillText(String(70 + Math.round(Math.sin(phase * 3) * 3)), 200, 44);
    g.font = '600 11px sans-serif'; g.fillStyle = '#7adbb0'; g.fillText('BPM', 202, 58);
    g.fillStyle = '#4ad0ff'; g.font = '700 22px "Hind Vadodara",monospace'; g.fillText('98%', 198, 98);
    g.font = '600 11px sans-serif'; g.fillStyle = '#89cbeb'; g.fillText('SpO2', 202, 112);
    t.needsUpdate = true;
  };
  draw();
  return { t, step(dt) { phase = (phase + dt * .45) % 10; if ((acc -= dt) < 0) { acc = .06; draw(); } } };
}

function signBoard(lines, bg, fg, w = 512, h = 160) {
  return mkTex(w, h, (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    lines.forEach(([txt, sz, wt = 700, c = fg], i) => {
      fitText(g, txt, W / 2, H * (i + 1) / (lines.length + 1), W - 36, `${wt} ${sz}px "Hind Vadodara","Baloo Bhai 2",sans-serif`, c);
    });
  });
}

// ---------- Walk-in hospital interior (one room kind 'hospital', rgh / pasqua palettes & mirrored wing layout)
Inside.prototype.hospital = function (o = {}) {
  const G = this.G, spec = SPECS.find(s => s.id === o.id) || SPECS[0];
  const F = spec.flip; // +1 RGH (exam east, pharmacy west), -1 Pasqua (exam west, pharmacy east)
  const w = 20, d = 15, h = 3.9;
  this.room(w, d, { wall: spec.wall, accent: spec.accent, floor: 'tile', h, trim: spec.trim, wins: [['w', 3.4, 2.8, 1.4], ['e', 3.4, 2.8, 1.4]] });
  this.panels(LEAN ? 3 : 4, 3, 18);
  this.start = o.bedWake ? [F * 3.4, -1.0, F > 0 ? Math.PI / 2 : -Math.PI / 2] : [0, d / 2 - 1.5, Math.PI];

  // Clean glass entrance framing on the south wall (matches automatic door outside)
  this.box(2.9, 2.5, .08, this.mat('#a8d2e2', .08, .3), 0, 0, d / 2 - .06, 0, 0);
  this.box(3.1, .14, .12, this.mat('#27323c', .4, .5), 0, 2.5, d / 2 - .07, 0, 0);
  this.box(.12, 2.6, .12, this.mat('#27323c', .4, .5), -1.5, 0, d / 2 - .07, 0, 0);
  this.box(.12, 2.6, .12, this.mat('#27323c', .4, .5), 1.5, 0, d / 2 - .07, 0, 0);

  // Main overhead hospital banner on north wall
  this.pic(6.8, 1.15, signBoard([[spec.en.toUpperCase(), 54, 800, '#ffffff'], [spec.gu, 42, 700, '#c8eef5']], spec.accent, '#ffffff', 1024, 180), 0, 3.1, -d / 2 + .05, 0, .35);
  // Directional hanging sign with steel suspension rods to ceiling
  const dirTxt = F > 0 ? '← ફાર્મસી / PHARMACY    |    ઈલાજ / EXAM ROOMS →' : '← ઈલાજ / EXAM ROOMS    |    ફાર્મસી / PHARMACY →';
  this.pic(6.2, .44, signBoard([[dirTxt, 28, 700, spec.accent]], '#e8eff1', spec.accent, 1024, 80), 0, 3.28, -d / 2 + 6.4, 0, .2);
  for (const rx of [-2.4, 2.4]) this.cyl(.02, .42, this.mat('#9da6ae', .3, .8), rx, 3.48, -d / 2 + 6.4, .02, 8);

  // ---------- 1. Reception Desk & Triage Nurse (centre-north)
  const rz = -d / 2 + 3.0;
  this.counter(0, rz, 5.2, spec.accent, '#f5f6f7');
  // Clear glass sneeze-guard pane so the triage nurse is clearly visible
  const rgM = new THREE.MeshStandardMaterial({ color: '#d4edf5', transparent: true, opacity: .26, roughness: .06, metalness: .25 });
  const rg = new THREE.Mesh(new THREE.BoxGeometry(4.8, .66, .025), rgM);
  rg.position.set(0, 1.33, rz + .28); this.g.add(rg); this.junk.push(rg.geometry, rgM);
  this.screen(.56, .34, signBoard([['TRIAGE', 64, 700, '#8fe3ff'], ['સ્વાગત', 48, 600, '#fff']], '#0d2638', '#fff', 256, 160), -1.4, 1.24, rz - .08, Math.PI);
  this.pic(3.0, .48, signBoard([['સ્વાગત · RECEPTION', 46, 700, '#ffffff']], spec.accent, '#fff', 512, 92), 0, 2.15, -d / 2 + .06, 0, .25);
  const nurse = this.nurse = this.person(0, rz - .9, 0, { who: staffLook('nurse_' + spec.id, spec.accent, 412), seed: 412 });
  this.spot(0, rz + 1.05, 1.9, 'E', { gu: 'રિસેપ્શન · નામ નોંધાવો', en: 'Reception: check in' }, () => G.hosp.receptionMenu(spec, nurse));

  // ---------- 2. Waiting Area (south opposite pharmacy/exam entrance)
  const wx = -F * 4.4;
  for (let row = 0; row < 2; row++) {
    const cz = 3.2 + row * 1.9;
    for (let i = 0; i < 3; i++) this.chair(wx - 1.3 + i * 1.3, cz, Math.PI, spec.chair);
    this.hard(wx, cz, 3.6, .6);
  }
  this.table(wx, 1.6, 1.4, .65, '#d9d4c7', .46);
  this.person(wx - 1.3, 3.2, Math.PI, { seed: spec.id === 'rgh' ? 201 : 301, st: 'sit', y: .5 });
  if (!LEAN) this.person(wx + 1.3, 5.1, Math.PI, { seed: spec.id === 'rgh' ? 205 : 305, st: 'sit', y: .5 });
  this.plant(-w / 2 + .7, d / 2 - .7, 1.3);
  this.plant(w / 2 - .7, d / 2 - .7, 1.3);

  // ---------- 3. Exam Rooms / Curtained Beds (2 bays, animated ECG monitors, doctor)
  const ecg = makeECG();
  this.anim = dt => ecg.step(dt);
  this.junk.push(ecg.t);
  const ex = F * 6.8;
  const exSignX = F * 6.8;
  this.pic(3.0, .5, signBoard([['તપાસ રૂમ · EXAM ROOMS', 40, 700, '#fff']], '#b91c22', '#fff', 512, 92), exSignX, 2.85, -d / 2 + .06, 0, .25);

  // Clean horizontal divider between bay 1 (north, z=-4.9) and bay 2 (south, z=-1.3)
  this.box(4.6, 2.4, .12, this.mat(spec.trim, .8), ex + F * .6, 0, -3.1, 0, 0);
  this.hard(ex + F * .6, -3.1, 4.6, .16);
  // Overhead curtain rail & draped privacy curtains positioned clear of doctor
  this.box(.06, .08, 7.2, this.mat('#b7c1c8', .3, .8), ex - F * 1.9, 2.25, -3.1, 0, 0);
  for (const cz of [-6.0, -.15]) {
    this.box(.05, 1.95, 1.15, this.mat(spec.curtain, .95), ex - F * 1.9, .28, cz, 0, 0);
  }

  // Two hospital beds + IV poles + animated ECG screens
  const bedCol = this.mat('#ffffff', .95), blank = this.mat(spec.accent, .9), metal = this.mat('#b7c1c8', .3, .8);
  const bayZ = [-4.9, -1.3];
  bayZ.forEach(zBed => {
    const bedX = ex + F * .6;
    this.box(2.0, .36, 1.05, metal, bedX, .16, zBed, 0, .02);
    this.box(1.94, .2, .98, bedCol, bedX, .52, zBed, 0, .05);
    this.box(1.2, .12, 1.0, blank, bedX - F * .28, .66, zBed, 0, .04);
    this.box(.42, .14, .7, this.mat('#ffffff', .95), bedX + F * .68, .7, zBed, 0, .06);
    this.hard(bedX, zBed, 2.1, 1.15);
    // IV stand pole beside head of bed
    this.cyl(.18, .04, metal, bedX + F * .82, 0, zBed - .85, .18, 10);
    this.cyl(.025, 1.9, metal, bedX + F * .82, .04, zBed - .85, .025, 8);
    this.box(.12, .22, .06, this.mat('#d6eef5', .3, 0, .2), bedX + F * .82, 1.55, zBed - .85, 0, .02);
    // Rolling monitor stand with live ECG screen facing the room
    const mx = bedX - F * .15, mz = zBed + .95;
    this.box(.46, .92, .36, this.mat('#dde4e8', .45, .2), mx, 0, mz, 0, .02);
    this.hard(mx, mz, .5, .4);
    this.screen(.56, .34, ecg.t, mx, 1.24, mz, F > 0 ? -Math.PI / 2 : Math.PI / 2);
  });

  // Doctor NPC in white coat between the bays
  const doc = this.doc = this.person(ex - F * 1.4, -3.1, F > 0 ? -Math.PI / 2 : Math.PI / 2, { who: staffLook('doc_' + spec.id, '#f8fafb', 518), seed: 518 });
  this.spot(ex - F * 1.4, -1.3, 1.7, 'E', { gu: 'બેડ પર સૂઈ જાવ · ડોક્ટર તપાસ', en: 'Doctor bed: get checked' }, () => G.hosp.bedAction(spec, doc));
  this.spot(ex - F * 1.4, -4.9, 1.7, 'E', { gu: 'બેડ પર સૂઈ જાવ · ડોક્ટર તપાસ', en: 'Doctor bed: get checked' }, () => G.hosp.bedAction(spec, doc));

  // ---------- 4. Hospital Pharmacy Counter (opposite wing)
  const px = -F * 6.5, pz = -2.8;
  this.counter(px, pz, 4.4, '#1b7f6e', '#f5f6f7');
  this.pic(3.0, .5, signBoard([['ફાર્મસી · PHARMACY', 46, 700, '#fff']], '#1b7f6e', '#fff', 512, 92), px, 2.7, -d / 2 + .06, 0, .25);
  this.shelf(px, -d / 2 + .55, 4.6, 0, spec.id === 'rgh' ? 19 : 37, ['#ffffff', '#cfe8e2', '#7cc4b6', '#f0b429', '#e87d7d', '#5b8fd6']);
  const pharm = this.pharm = this.person(px, pz - .85, 0, { who: staffLook('ph_' + spec.id, '#e2f2ee', 624), seed: 624 });
  this.spot(px, pz + 1.05, 1.7, 'E', { gu: 'ફાર્મસી · દવા લો', en: 'Pharmacy: buy medicine' }, () => G.hosp.pharmacyMenu(spec, pharm));

  // Supply spots for Hospital Porter shift minigame (`G.lifeui.stock`)
  this.back = [OX + ex - F * 2.4, OZ + d / 2 - 2.0];
  this.stockSpots = [
    [OX + 0, OZ + rz + 1.2],
    [OX + px, OZ + pz + 1.2],
    [OX + ex - F * 1.4, OZ - 1.3],
    [OX + ex - F * 1.4, OZ - 4.9],
  ];

  // Keep triage countdown & cold-syrup timer live indoors too
  const baseUpdate = Inside.prototype.update;
  this.update = function (dt) {
    baseUpdate.call(this, dt);
    G.hosp?.tickTimers(dt);
  };
  this.end = () => { G.hud.objective(); };

  // Soft extra point lights via Inside.lit()
  this.lamp(0, 3.2, rz + .8, '#ffffff', 16, 12);
  this.lamp(ex - F * 1.0, 3.2, -3.0, '#eaf7fa', 16, 12);
  this.lamp(px, 3.2, pz + 1.0, '#eafaf5', 14, 11);
  this.lamp(wx, 3.2, 3.2, '#fff6e8', 12, 11);

  if (o.bedWake) {
    setTimeout(() => {
      if (G.inside?.kind === 'hospital') {
        doc.talk = 4;
        const hc = !!G.life.s.hc;
        G.hud.say(G.hud.lang() === 'en' ? 'Doctor' : 'ડોક્ટર', hc
          ? X('ભાનમાં આવી ગયો! હેલ્થ કાર્ડ છે એટલે બિલ $0. હવે આરામ કરજે.', 'Welcome back! Free with your health card ($0). Take it easy.')
          : X('ભાનમાં આવી ગયો! બિલ $40 લાગ્યું — રિસેપ્શન પરથી મફત હેલ્થ કાર્ડ લઈ લેજે.', 'Welcome back! Billed $40 — pick up a free health card at reception.'), 5.5);
      }
    }, 500);
  }
};

export class Hospitals {
  constructor(G) {
    this.G = G;
    this.list = [];
    this.t = 0;
    this.ticket = null; // { id, num, wait, ready }
    this.treating = 0;
    this.init();
  }

  init() {
    const G = this.G;
    for (const spec of SPECS) {
      const b = findBuilding(G, spec);
      if (!b) continue;
      const e = chooseEntrance(G, spec, b);
      const door = {
        x: e.mx + e.nx * 2.2,
        z: e.mz + e.nz * 2.2,
        yaw: Math.atan2(e.nx, e.nz),
      };
      this.list.push({ ...spec, ...e, bld: b, door, ext: null });
      // Clear both the ambulance bay AND doorway apron so street shrubs never grow inside the entrance
      G.zones.push([e.mx + e.nx * 2.6, e.mz + e.nz * 2.6, 14]);
      G.zones.push([e.mx + e.nx * 8.0, e.mz + e.nz * 8.0, 13]);
    }
  }

  nearest(x, z) {
    let best = this.list[0], bd = 1e9;
    for (const h of this.list) {
      const d = Math.hypot(h.door.x - x, h.door.z - z);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  }

  freeExt(h) {
    if (!h.ext) return;
    this.G.scene.remove(h.ext.g);
    for (const w of h.ext.walls) this.G.walls.remove(w);
    for (const j of h.ext.junk) j.dispose?.();
    h.ext = null;
  }

  tickTimers(dt) {
    const G = this.G, s = G.life?.s;
    if (s && s.fluT > 0) s.fluT = Math.max(0, s.fluT - dt);
    if (this.ticket) {
      if (!this.ticket.ready) {
        this.ticket.wait -= dt;
        if (this.ticket.wait <= 0) {
          this.ticket.ready = true;
          G.sfx('bell');
          G.hud.note(X(`ટિકિટ ${this.ticket.num} નો નંબર આવી ગયો! ડોક્ટરના બેડ પર જાઓ.`, `Ticket ${this.ticket.num} called! Head to the doctor's bed.`), 'ok');
        }
      }
      if (G.inside?.kind === 'hospital') {
        G.hud.objective(
          X('ઈમરજન્સી ટિકિટ', 'ER Ticket'),
          this.ticket.ready ? X('ડોક્ટરના બેડ પર E દબાવો', 'Press E at the doctor bed') : X('રાહ જુઓ…', 'Waiting for your turn…'),
          `${this.ticket.num} · ${this.ticket.ready ? 'READY' : Math.ceil(this.ticket.wait) + 's'}`
        );
      }
    }
  }

  update(dt) {
    const G = this.G, P = G.player, F = G.focus;
    this.tickTimers(dt);

    // Stream exteriors (build < 310 m, cull > 360 m)
    if ((this.t -= dt) < 0) {
      this.t = .35;
      for (const h of this.list) {
        const d = Math.hypot(h.mx - F.x, h.mz - F.z);
        if (!G.inside && d < 310 && !h.ext) {
          h.ext = buildExterior(h, G);
          G.scene.add(h.ext.g);
        } else if ((G.inside || d > 360) && h.ext) {
          this.freeExt(h);
        }
      }
    }

    // Subtle ambulance lightbar pulse & night sign glow
    const night = G.sky.U.night.value;
    const beat = Math.floor(G.time * 3.4) % 2;
    for (const h of this.list) {
      if (!h.ext) continue;
      for (const b of h.ext.barMats) b.m.emissiveIntensity = (b.red ? beat === 0 : beat === 1) ? 2.4 : .15;
      h.ext.lbM.emissiveIntensity = .55 + night * .65;
      h.ext.snM.emissiveIntensity = .55 + night * .75;
      h.ext.erM.emissiveIntensity = .6 + night * .75;
    }

    // Door entry prompt
    if (!G.inside && !G.act && !G.talk && !P.car && !P.ride) {
      for (const h of this.list) {
        if (Math.hypot(h.door.x - P.x, h.door.z - P.z) < 4.2) {
          G.hud.hint('E', X(`${h.gu}માં જાવ`, `Enter ${h.en}`));
          G.act = () => G.enter('hospital', { id: h.id, name: h.en, door: h.door });
          break;
        }
      }
    }
  }

  // Pass-out whiteout → wake up inside the nearest hospital bed
  whiteout(title, sub) {
    const G = this.G;
    if (G.dying) return;
    const h = this.nearest(G.player.x, G.player.z);
    if (!h) return G.whiteout(title, sub, 'chaistall', 40);
    const hasCard = !!G.life.s.hc;
    const bill = hasCard ? 0 : 40;
    G.whiteout(title, hasCard ? X('હેલ્થ કાર્ડ છે એટલે ઈલાજ મફત ($0)', 'Covered by your health card ($0)') : sub, 'chaistall', 0, () => {
      if (bill) G.pay(-Math.max(0, Math.min(G.save.cash, bill)));
      G.player.hp = 60;
      G.player.warm = 100;
      G.player.hurtT = 0;
      G.player.rag = null;
      this.ticket = null;
      G.enterNow('hospital', { id: h.id, name: h.en, door: h.door, bedWake: true });
    });
  }

  receptionMenu(spec, nurse) {
    const G = this.G, s = G.life.s, A = G.lifeui;
    nurse.talk = 3;
    const rows = [];
    if (!s.hc) {
      rows.push({
        k: 'hot',
        t: X('સસ્કેચવન હેલ્થ કાર્ડ લો (મફત)', 'Get Saskatchewan Health Card (Free)'),
        d: X('એક વાર લીધા પછી ઈલાજ $0!', 'Makes hospital treatment $0'),
        r: '$0',
        on: () => {
          s.hc = 1;
          G.persist();
          G.sfx('bell');
          G.hud.note(X('હેલ્થ કાર્ડ મળી ગયું! હવે ઈલાજ મફત છે.', 'Health card issued! Treatment is now free.'), 'ok');
          G.play();
        },
      });
    }
    const cost = s.hc ? 0 : 40;
    const cur = this.ticket;
    rows.push({
      k: s.hc && !cur ? 'hot' : '',
      t: cur ? X(`ટિકિટ ${cur.num} ચાલુ છે`, `Ticket ${cur.num} active`) : X('ડોક્ટરને બતાવવા નામ નોંધાવો', 'Check in to see the doctor'),
      d: cur ? (cur.ready ? X('ડોક્ટરના બેડ પર જાઓ', 'Go to the doctor bed now') : X(`${Math.ceil(cur.wait)} સે. રાહ જુઓ`, `Wait ~${Math.ceil(cur.wait)}s`))
        : (G.player.hp < 35 ? X('તાત્કાલિક નંબર (2 સેકન્ડ)', 'Priority triage (2s wait)') : X('ટિકિટ મળશે (5-10 સેકન્ડ)', 'Short wait (5–10s)')),
      r: cost ? money(cost) : '$0',
      off: !!cur,
      on: () => {
        if (!s.hc) {
          s.hc = 1;
          G.hud.note(X('મફત હેલ્થ કાર્ડ પણ બનાવી દીધું!', 'Also issued your free health card!'), 'ok');
        }
        const wait = G.player.hp < 35 ? 2 : Math.round(5 + Math.random() * 5);
        const num = 'A-' + (10 + Math.floor(Math.random() * 89));
        this.ticket = { id: spec.id, num, wait, ready: false };
        G.sfx('door');
        G.hud.note(X(`ટિકિટ ${num} મળી. ${wait} સેકન્ડમાં ડોક્ટર બોલાવશે.`, `Ticket ${num}. The doctor will call you in ~${wait}s.`), 'ok');
        G.persist();
        G.play();
      },
    });
    // Both hospital jobs can be accessed from reception
    for (const emp of ['Regina General Hospital', 'Pasqua Hospital']) {
      for (const r of A.work({ name: emp }, nurse)) rows.push(r);
    }
    A.menu(
      X(`${spec.gu} · સ્વાગત`, `${spec.en} · Reception`),
      s.hc ? A.b(X('હેલ્થ કાર્ડ: ચાલુ · ઈલાજ $0', 'Health card active · Care $0')) : A.b(X('પહેલી વાર મફત હેલ્થ કાર્ડ મળશે', 'Free health card available here')),
      rows
    );
  }

  bedAction(spec, doc) {
    const G = this.G, s = G.life.s, P = G.player;
    if (this.treating) return;
    if (!this.ticket) {
      return G.hud.note(X('પહેલાં રિસેપ્શન પરથી ટિકિટ લઈ આવ.', 'Check in at reception first for a ticket.'), 'warn');
    }
    if (!this.ticket.ready) {
      return G.hud.note(X(`હજી ${Math.ceil(this.ticket.wait)} સેકન્ડ રાહ જુઓ (${this.ticket.num}).`, `Please wait ${Math.ceil(this.ticket.wait)}s (${this.ticket.num}).`), 'warn');
    }
    this.treating = 1;
    doc.talk = 4;
    const cost = s.hc ? 0 : 40;
    const c = G.hud.card({
      title: X('ડોક્ટર તપાસ કરે છે…', 'Doctor check-up…'),
      sub: `${spec.en} · ${cost ? money(cost) : '$0'}`,
      lock: true,
      body: `<p class="ask">${G.lifeui.t(X('આરામથી બેડ પર સૂઈ જાઓ. તબિયત અને ગરમાવો પૂરો થઈ રહ્યો છે.', 'Lie back on the exam bed. Restoring health, warmth, and treating injuries.'))}</p><div class="timer"><i id="hosp-bar" style="background:${spec.accent};transform:scaleX(0)"></i></div>`,
    });
    const bar = c.querySelector('#hosp-bar'), t0 = performance.now(), dur = 3200;
    const step = () => {
      const f = clamp((performance.now() - t0) / dur, 0, 1);
      if (bar) bar.style.transform = `scaleX(${f})`;
      if (f < 1 && c.isConnected) return requestAnimationFrame(step);
      if (cost && G.life.can(cost)) G.life.spend(cost, X('હોસ્પિટલ બિલ', 'Hospital bill'));
      P.hp = 100; P.warm = 100; P.hurtT = 0; P.rag = null;
      this.ticket = null; this.treating = 0;
      G.hud.objective();
      G.hud.close();
      G.sfx('mission_pass');
      G.persist();
      G.play();
      const line = pick(DOC_LINES);
      doc.talk = 4.5;
      G.hud.say(G.hud.lang() === 'en' ? 'Doctor' : 'ડોક્ટર', line, Math.max(4.8, G.voice('ped', line.gu) + .4));
      G.hud.note(X('તબિયત 100 · ગરમાવો 100 · ઘા સાફ!', 'Health 100 · Warmth 100 · Wounds cleared!'), 'ok');
    };
    requestAnimationFrame(step);
  }

  pharmacyMenu(spec, pharm) {
    const G = this.G, s = G.life.s, A = G.lifeui;
    const meds = s.meds ||= { bandages: 0 };
    pharm.talk = 3;
    const rows = MEDS.map(m => {
      const owned = m.carry ? (meds[m.carry] || 0) : 0;
      const full = m.carry && owned >= m.max;
      return {
        t: m,
        d: m.carry ? X(`${m.d.gu} (${owned}/${m.max})`, `${m.d.en} (${owned}/${m.max})`) : m.d,
        r: money(m.c),
        off: full || !G.life.can(m.c),
        on: () => {
          if (!G.life.spend(m.c, m)) return;
          if (m.carry) {
            meds[m.carry] = Math.min(m.max, (meds[m.carry] || 0) + 1);
            G.hud.note(X(`પટ્ટી કિટ લીધી (${meds[m.carry]}/${m.max}). B દબાવી વાપરો!`, `Bandage kit packed (${meds[m.carry]}/${m.max}). Press B to use!`), 'ok');
          } else {
            if (m.hp) G.player.hp = Math.min(100, G.player.hp + m.hp);
            if (m.w) G.player.warm = Math.min(100, G.player.warm + m.w);
            if (m.h) G.life.eat(m.h, 0);
            if (m.e) s.energy = clamp(s.energy + m.e, 0, 100);
            if (m.m) s.mood = clamp(s.mood + m.m, 0, 100);
            if (m.flu) s.fluT = Math.max(s.fluT || 0, m.flu);
            G.consume(m.id === 'flu' || m.id === 'tonic' ? 'cup' : 'bite', 4.5);
            G.hud.note(X(`${m.gu} લીધી! સારું લાગશે.`, `Took ${m.en}! Feel better soon.`), 'ok');
          }
          G.sfx('coin');
          G.persist();
        },
      };
    });
    A.menu(X(`${spec.gu} · ફાર્મસી`, `${spec.en} · Pharmacy`), A.b(X('અસલી અસરવાળી દવાઓ', 'Medicines with real effects')), rows);
  }

  useBandage() {
    const G = this.G, s = G.life.s, meds = s.meds ||= { bandages: 0 };
    if (!meds.bandages) return false;
    if (G.player.hp >= 100) {
      G.hud.note(X('તબિયત પૂરી છે, પટ્ટીની જરૂર નથી.', 'Health is full — no bandage needed.'), 'warn');
      return false;
    }
    meds.bandages--;
    G.player.hp = Math.min(100, G.player.hp + 35);
    G.player.hurtT = 0;
    G.sfx('coin');
    G.hud.note(X(`પટ્ટી બાંધી! તબિયત +35 (${meds.bandages} બાકી)`, `Bandage used! HP +35 (${meds.bandages} left)`), 'ok');
    G.persist();
    return true;
  }
}
