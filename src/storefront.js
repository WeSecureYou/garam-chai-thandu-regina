// Real shop fronts on the nearest shops: raised channel letters, aluminium light boxes, painted wood & gilt fascias,
// projecting blade signs, sliding doors, windows with OPEN neon & vinyl decals, pylon signs and clutter outside.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEAN, leanTex } from './lean.js';
import { SZ } from './season.js';
import { drawSign, signTypeFor, word, hoursText, PROMOS } from './brands.js';

const NEAR = 180, FAR = 230, MAX = LEAN ? 6 : 14;
const UNIT = { box: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), quad: new THREE.PlaneGeometry(1, 1).toNonIndexed(), cyl: new THREE.CylinderGeometry(1, 1, 1, 10).toNonIndexed(), ball: new THREE.IcosahedronGeometry(1, 0) };
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();

// collects coloured pieces and merges them: one mesh per material
export class Kit {
  constructor() { this.parts = new Map(); }
  add(bin, unit, color, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, uv) {
    const g = UNIT[unit].clone(); g.applyMatrix4(M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)));
    C.set(color); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (uv) { const [u0, v0, u1, v1] = uv, a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u0 + a.getX(i) * (u1 - u0), v0 + a.getY(i) * (v1 - v0)); }
    (this.parts.get(bin) || this.parts.set(bin, []).get(bin)).push(g);
  }
  box(color, x, y, z, w, h, d, ry = 0, bin = 'solid', rx = 0, rz = 0) { this.add(bin, 'box', color, x, y + h / 2, z, w, h, d, ry, rx, rz); }
  cyl(color, x, y, z, r, h, bin = 'solid') { this.add(bin, 'cyl', color, x, y + h / 2, z, r, h, r); }
  ball(color, x, y, z, r, bin = 'solid', ry = r) { this.add(bin, 'ball', color, x, y, z, r, ry, r); }
  quad(bin, x, y, z, w, h, uv, ry = 0, color = '#ffffff', rx = 0) { this.add(bin, 'quad', color, x, y, z, w, h, 1, ry, rx, 0, uv); }
  build(group, mats) { const out = []; for (const [bin, list] of this.parts) { const g = mergeGeometries(list); for (const q of list) q.dispose(); const m = new THREE.Mesh(g, mats[bin]); m.castShadow = bin === 'solid' && !LEAN; m.receiveShadow = bin === 'solid'; group.add(m); out.push(g); } this.parts.clear(); return out; }
}
let shared;
export const sharedMats = () => shared || (shared = {
  solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  glass: new THREE.MeshStandardMaterial({ color: '#8fb6c4', roughness: .08, metalness: .4, transparent: true, opacity: .42, depthWrite: false }),
});
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return leanTex(t); };

// ----- the painted sheet, 1024 x 1024: sign, pylon face, inside view, posters, hours
const uv = (x, y, w, h) => [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024];
const UV = { sign: uv(0, 0, 1024, 256), pylon: uv(0, 256, 512, 384), inside: uv(512, 256, 512, 384), poster: uv(0, 640, 256, 320), poster2: uv(256, 640, 256, 320), hours: uv(512, 640, 256, 256), openNeon: uv(768, 640, 256, 160) };

// a one-point-perspective view through the window
function paintInside(g, x, y, w, h, b) {
  const q = (c, ...p) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + p[0] * w, y + p[1] * h); for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i] * w, y + p[i + 1] * h); g.fill(); };
  const r = (c, a, t, wd, ht) => { g.fillStyle = c; g.fillRect(x + a * w, y + t * h, wd * w, ht * h); };
  const th = b.theme || '';
  const food = /fastfood|coffee|pizza|restaurant/.test(th);
  const darkBase = th === 'bank' ? '#2c343c' : th === 'pharmacy' ? '#4a555e' : th === 'electronics' ? '#1c2430' : th === 'clothing' || th === 'boutique' ? '#36322f' : food ? '#2a1d16' : '#32383e';
  const wallBack = th === 'bank' ? '#525b64' : th === 'pharmacy' ? '#9aa6ae' : th === 'electronics' ? '#263240' : th === 'clothing' || th === 'boutique' ? '#70655a' : food ? '#4e3528' : '#585e64';
  const ceilC = th === 'bank' || th === 'pharmacy' ? '#6c747a' : th === 'electronics' ? '#242b33' : food ? '#2c1e16' : '#4a4f55';
  const floorC = th === 'bank' ? '#3b4248' : th === 'electronics' ? '#2b3036' : th === 'pharmacy' ? '#667076' : food ? '#422c1e' : '#3c3f44';
  r(darkBase, 0, 0, 1, 1);
  q(ceilC, 0, 0, 1, 0, .78, .22, .22, .22);
  q(floorC, 0, 1, 1, 1, .78, .66, .22, .66);
  q(wallBack, 0, 0, .22, .22, .22, .66, 0, 1);
  q(darkBase, 1, 0, .78, .22, .78, .66, 1, 1);
  r(food ? '#231712' : wallBack, .22, .22, .56, .44);
  for (let i = 0; i < 4; i++) {
    const k = i / 4;
    if (food || th === 'boutique' || th === 'clothing') {
      r('#444', .26 + i * .15, 0, .01, .16);
      const gr = g.createRadialGradient(x + (.265 + i * .15) * w, y + .18 * h, 1, x + (.265 + i * .15) * w, y + .18 * h, .09 * w);
      gr.addColorStop(0, '#ffe4a8'); gr.addColorStop(.35, 'rgba(255,195,110,.55)'); gr.addColorStop(1, 'rgba(255,170,80,0)');
      g.fillStyle = gr; g.fillRect(x + (.17 + i * .15) * w, y + .08 * h, .2 * w, .22 * h);
    } else {
      q('#dceaf8', .3 + k * .12, .03 + k * .16, .42 + k * .06, .03 + k * .16, .43 + k * .055, .055 + k * .16, .31 + k * .11, .055 + k * .16);
    }
  }
  const hues = ['#9a3d36', '#c29132', '#33648c', '#437352', '#c7bfb0', '#634373', '#b3662d'];
  if (food) {
    for (let i = 0; i < 3; i++) {
      r('#101215', .25 + i * .17, .25, .155, .13);
      r(b.acc, .26 + i * .17, .26, .135, .022);
      for (let k = 0; k < 3; k++) r('#ecd296', .265 + i * .17, .295 + k * .025, .095, .011);
    }
    for (const a of [.35, .58]) { r('#1c1e22', a, .43, .055, .1); g.fillStyle = '#9c6e4e'; g.beginPath(); g.arc(x + (a + .027) * w, y + .405 * h, .024 * w, 0, 7); g.fill(); }
    r(b.bg, .23, .515, .54, .145); r('#c7b49b', .22, .505, .56, .022);
    for (const [a, t, sc] of [[.04, .74, 1], [.72, .74, 1], [.18, .64, .6], [.64, .64, .6]]) {
      r('#8c623d', a, t, .22 * sc, .03 * sc); r('#1c1e22', a + .1 * sc, t + .03 * sc, .02 * sc, .17 * sc);
      r('#2c2420', a - .015 * sc, t + .02, .045 * sc, .18 * sc); r('#2c2420', a + .19 * sc, t + .02, .045 * sc, .18 * sc);
    }
  } else if (th === 'bank') {
    r('#1b222a', .26, .28, .48, .12);
    r('#2563eb', .27, .29, .14, .1); r('#60a5fa', .28, .31, .11, .016); r('#dceeff', .28, .34, .09, .012);
    r('#d4dbe0', .44, .31, .28, .018); r('#a3c4dc', .44, .34, .28, .014);
    r('#3a424a', .22, .48, .56, .18); r('#8c96a0', .21, .47, .58, .024);
    for (let i = 0; i < 3; i++) r('#8da4b8', .29 + i * .16, .39, .008, .09);
    for (const a of [.06, .84]) { r('#2f4a34', a, .60, .09, .14); r('#5c4a38', a + .018, .74, .054, .09); }
  } else if (th === 'clothing' || th === 'boutique') {
    for (let i = 0; i < 14; i++) r(hues[i % 7], .24 + i * .037, .34, .031, .2);
    r('#888', .23, .33, .55, .012);
    for (const a of [.09, .83]) { r(b.acc === b.bg ? '#4a4e54' : b.bg, a, .5, .075, .24); g.fillStyle = '#cfc1b0'; g.beginPath(); g.arc(x + (a + .038) * w, y + .46 * h, .026 * w, 0, 7); g.fill(); r('#787878', a + .033, .74, .01, .14); }
  } else if (th === 'electronics') {
    for (let i = 0; i < 6; i++) {
      const a = .25 + (i % 3) * .175, t = .26 + (i / 3 | 0) * .17;
      const gr = g.createLinearGradient(x + a * w, y + t * h, x + (a + .15) * w, y + (t + .13) * h);
      gr.addColorStop(0, '#1f2937'); gr.addColorStop(.55, '#334155'); gr.addColorStop(1, '#475569');
      r('#0f1318', a, t, .16, .14); g.fillStyle = gr; g.fillRect(x + (a + .006) * w, y + (t + .008) * h, .148 * w, .124 * h);
      r('#cbd5e1', a + .055, t + .035, .05, .07);
    }
    r('#b89a74', .08, .73, .84, .042); r('#6c727a', .08, .772, .84, .02);
    for (let i = 0; i < 8; i++) { r('#15181d', .12 + i * .098, .688, .044, .048); r('#475569', .124 + i * .098, .693, .036, .036); }
  } else {
    for (let l = 0; l < 4; l++) {
      r('#22262b', .22, .25 + l * .09, .56, .085);
      for (let i = 0; i < 16; i++) r(hues[(i * 3 + l * 5) % 7], .232 + i * .033, .27 + l * .09, .024, .056);
      r('#5d6268', .22, .33 + l * .09, .56, .009);
    }
    for (const s of [-1, 1]) for (let l = 0; l < 4; l++) for (let i = 0; i < 5; i++) {
      const k = i / 5, a = s < 0 ? .025 + k * .19 : .975 - k * .19 - .032, t = .18 + l * .15 + k * (.14 - l * .06), hh = .1 - k * .045;
      r(hues[(i + l * 2 + (s > 0 ? 3 : 0)) % 7], a, t, .03 - k * .01, hh);
    }
    r(b.bg, .34, .56, .32, .1); r('#beb8ae', .33, .55, .34, .02);
  }
  const gr = g.createLinearGradient(x, y, x + w, y + h);
  gr.addColorStop(0, 'rgba(220,235,250,.18)'); gr.addColorStop(.32, 'rgba(255,255,255,0)'); gr.addColorStop(.68, 'rgba(170,205,235,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.38)');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  r('rgba(0,0,0,.32)', 0, 0, 1, .06); r('rgba(0,0,0,.28)', 0, .92, 1, .08);
}

// in steps, one a frame: after Safari has let go of its fonts, the words alone cost 60 ms in one go
function* paintSheet(b, seed, gu) {
  const k = LEAN ? .5 : 1, c = canvas(1024 * k, 1024 * k), g = c.getContext('2d'); g.scale(k, k);
  // Crisp brand sign (alpha-cutout for raised channel letters)
  drawSign(g, 1024, 256, b); yield;

  // Pylon face: branded header + real fuel prices for petrol stations, or drive-thru/hours LED board
  g.save(); g.translate(0, 256);
  g.fillStyle = b.bg; g.fillRect(0, 0, 512, 384);
  g.save(); g.translate(0, 28); g.scale(.5, .5); drawSign(g, 1024, 256, b); g.restore();
  g.fillStyle = '#121518'; g.fillRect(28, 178, 456, 178);
  g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 3; g.strokeRect(28, 178, 456, 178);
  if (b.prices) {
    const labels = [['REGULAR', b.prices[0], '#ff3b30'], ['PREMIUM', b.prices[1], '#ffd23f'], ['DIESEL', b.prices[2], '#38d36d']];
    labels.forEach(([lbl, pr, col], idx) => {
      const py = 212 + idx * 52;
      word(g, lbl, 54, py, 26, '#d0d7de', { font: 'sans', wt: 700, align: 'left', max: 180 });
      word(g, pr + '¢', 456 - 90, py, 38, col, { font: 'cond', wt: 900, max: 180 });
    });
  } else {
    word(g, b.drive ? 'ડ્રાઇવ-થ્રુ' : 'ખુલ્લું', 256, 224, 42, '#ffd76a', { font: 'guj', max: 420 });
    word(g, b.drive ? 'DRIVE-THRU' : hoursText(b.hours).en, 256, 274, 34, '#fff', { max: 420 });
    word(g, PROMOS[seed % PROMOS.length].gu, 256, 322, 24, '#9fe0ff', { font: 'guj', wt: 600, max: 420 });
  }
  g.restore(); yield;

  paintInside(g, 512, 256, 512, 384, b); yield;

  // Two designed window promo posters with graphic framing, badge & small print
  for (const i of [0, 1]) {
    const p = PROMOS[(seed + i * 3 + 1) % PROMOS.length], x = i * 256;
    g.save();
    g.fillStyle = i ? '#f8f2e4' : b.bg; g.fillRect(x + 8, 648, 240, 304);
    const fg = i ? '#7c1230' : b.fg;
    const ac = i ? '#c96f00' : (b.acc === b.bg ? '#ffd23f' : b.acc);
    // Header ribbon
    g.fillStyle = ac; g.fillRect(x + 8, 648, 240, 42);
    word(g, i ? 'WINTER SPECIAL' : 'LIMITED OFFER', x + 128, 669, 17, i ? '#fff' : '#111', { font: 'cond', wt: 900, track: 2, max: 210 });
    g.strokeStyle = ac; g.lineWidth = 3; g.strokeRect(x + 18, 700, 220, 240);
    const lines = []; let l = ''; for (const s of p.gu.split(' ')) { if ((l + ' ' + s).length > 13 && l) { lines.push(l); l = s; } else l = l ? l + ' ' + s : s; } lines.push(l);
    lines.forEach((t, n) => word(g, t, x + 128, 748 + n * 40, 30, fg, { font: 'guj', max: 204 }));
    word(g, p.en, x + 128, 886, 15, fg, { font: 'sans', wt: 700, max: 204 });
    word(g, 'ASK INSIDE · DETAILS APPLY', x + 128, 922, 11, fg, { font: 'sans', wt: 600, max: 204 });
    g.restore(); yield;
  }

  // Crisp vinyl door hours decal with border & payment badges
  g.save();
  g.fillStyle = 'rgba(255,255,255,0.96)'; g.fillRect(520, 648, 240, 240);
  g.strokeStyle = '#1b1f24'; g.lineWidth = 4; g.strokeRect(528, 656, 224, 224);
  g.fillStyle = b.bg; g.fillRect(532, 660, 216, 46);
  word(g, gu ? gu : b.show, 640, 683, 24, b.fg, { font: 'guj', max: 200 });
  const t = hoursText(b.hours);
  word(g, 'OPEN · ખુલ્લું', 640, 730, 16, '#007a33', { font: 'sans', wt: 800, track: 2, max: 200 });
  word(g, t.gu, 640, 766, 26, '#111', { font: 'guj', max: 208 });
  word(g, t.en, 640, 804, 21, '#333', { max: 208 });
  word(g, '♿  VISA · MC · Interac', 640, 850, 17, '#444', { font: 'sans', wt: 700, max: 208 });
  g.restore(); yield;

  // Window neon OPEN / ખુલ્લું sign
  g.save();
  g.translate(768, 640);
  g.fillStyle = '#0d0e12'; g.beginPath(); g.roundRect(12, 12, 232, 136, 18); g.fill();
  g.strokeStyle = '#29c8ff'; g.lineWidth = 6; g.beginPath(); g.roundRect(22, 22, 212, 116, 14); g.stroke();
  g.shadowColor = '#ff2a55'; g.shadowBlur = 16;
  word(g, 'OPEN', 128, 62, 54, '#ff476e', { font: 'heavy' });
  g.shadowColor = '#ffd23f'; g.shadowBlur = 10;
  word(g, 'ખુલ્લું', 128, 112, 34, '#ffe07a', { font: 'guj' });
  g.restore();

  return c;
}

// ----- Smooth vector-extruded channel letters (pixel-free silhouette & 3D aluminum returns)
function traceLoops(mask, W, H) {
  const edges = new Map();
  const add = (x0, y0, x1, y1) => {
    const k = x0 + ',' + y0;
    let l = edges.get(k); if (!l) { l = []; edges.set(k, l); }
    l.push([x1, y1]);
  };
  for (let y = 1; y < H - 1; y++) {
    const row = y * W;
    for (let x = 1; x < W - 1; x++) {
      if (!mask[row + x]) continue;
      if (!mask[row - W + x]) add(x, y, x + 1, y);
      if (!mask[row + x + 1]) add(x + 1, y, x + 1, y + 1);
      if (!mask[row + W + x]) add(x + 1, y + 1, x, y + 1);
      if (!mask[row + x - 1]) add(x, y + 1, x, y);
    }
  }
  const loops = [];
  for (const [k, list] of edges) {
    while (list.length) {
      const [sx, sy] = k.split(',').map(Number);
      const pts = [[sx, sy]];
      let [px, py] = [sx, sy];
      let [cx, cy] = list.pop();
      let guard = 0;
      while ((cx !== sx || cy !== sy) && guard++ < 20000) {
        pts.push([cx, cy]);
        const nk = cx + ',' + cy;
        const cand = edges.get(nk);
        if (!cand || !cand.length) break;
        let pick = 0;
        if (cand.length > 1) {
          const dx = cx - px, dy = cy - py;
          // Prefer turning right (smallest signed turn keeping filled region on right)
          let best = 9;
          for (let i = 0; i < cand.length; i++) {
            const ex = cand[i][0] - cx, ey = cand[i][1] - cy;
            const score = (dx * ey - dy * ex > 0) ? 0 : (dx * ex + dy * ey > 0 ? 1 : 2);
            if (score < best) { best = score; pick = i; }
          }
        }
        px = cx; py = cy;
        const nxt = cand.splice(pick, 1)[0];
        cx = nxt[0]; cy = nxt[1];
      }
      if (pts.length >= 4) loops.push(pts);
    }
  }
  return loops;
}
function rdp(pts, eps) {
  if (pts.length < 4) return pts;
  const n = pts.length, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]], e2 = eps * eps;
  while (stack.length) {
    const [a, b] = stack.pop(); if (b - a < 2) continue;
    const ax = pts[a][0], ay = pts[a][1], dx = pts[b][0] - ax, dy = pts[b][1] - ay, l2 = dx * dx + dy * dy || 1;
    let maxD = -1, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const t = Math.max(0, Math.min(1, ((pts[i][0] - ax) * dx + (pts[i][1] - ay) * dy) / l2));
      const ex = pts[i][0] - (ax + t * dx), ey = pts[i][1] - (ay + t * dy), d = ex * ex + ey * ey;
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > e2 && idx >= 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i]); return out;
}
function chaikin(pts, passes = 2) {
  let cur = pts;
  for (let k = 0; k < passes; k++) {
    const n = cur.length, nxt = [];
    for (let i = 0; i < n; i++) {
      const a = cur[i], b = cur[(i + 1) % n];
      nxt.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]);
    }
    cur = nxt;
  }
  return cur;
}
function polyArea(pts) {
  let a = 0; for (let i = 0, n = pts.length; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a * .5;
}
function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi) inside = !inside;
  }
  return inside;
}
function buildChannelGeos(b) {
  if (LEAN) return null;
  const CW = 512, CH = 128, c = canvas(CW, CH), g = c.getContext('2d', { willReadFrequently: true });
  drawSign(g, CW, CH, b);
  const data = g.getImageData(0, 0, CW, CH).data;
  const W = CW + 2, H = CH + 2, mask = new Uint8Array(W * H);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (data[(y * CW + x) * 4 + 3] > 148) mask[(y + 1) * W + (x + 1)] = 1;
  const raw = traceLoops(mask, W, H);
  if (!raw.length || raw.length > 140) return null;
  const outers = [], holes = [];
  for (const loop of raw) {
    let pts = loop.filter((p, i) => {
      const a = loop[(i + loop.length - 1) % loop.length], c2 = loop[(i + 1) % loop.length];
      return (p[0] - a[0]) * (c2[1] - p[1]) !== (p[1] - a[1]) * (c2[0] - p[0]);
    });
    if (pts.length < 3) continue;
    pts = rdp([...pts, pts[0]], 0.72); pts.pop();
    if (pts.length < 3) continue;
    pts = chaikin(pts, 2);
    const area = polyArea(pts);
    if (Math.abs(area) < 4) continue;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    const item = { pts, area: Math.abs(area), bb: [x0, y0, x1, y1], holes: [] };
    if (area > 0) outers.push(item); else holes.push(item);
  }
  if (!outers.length) return null;
  // Nest holes inside smallest enclosing outer contour (canvas y-down means sign flips, handle either via winding check)
  const swap = outers.length < holes.length;
  const solids = swap ? holes : outers, cutouts = swap ? outers : holes;
  solids.sort((a, b2) => a.area - b2.area);
  for (const h of cutouts) {
    const px = h.pts[0][0], py = h.pts[0][1];
    for (const o of solids) {
      if (px >= o.bb[0] && px <= o.bb[2] && py >= o.bb[1] && py <= o.bb[3] && inPoly(px, py, o.pts)) { o.holes.push(h.pts); break; }
    }
  }
  const sx = x => (x - 1) / CW - 0.5;
  const sy = y => 0.5 - (y - 1) / CH;
  const shapes = solids.map(o => {
    const sh = new THREE.Shape();
    o.pts.forEach((p, i) => i ? sh.lineTo(sx(p[0]), sy(p[1])) : sh.moveTo(sx(p[0]), sy(p[1])));
    sh.closePath();
    for (const hp of o.holes) {
      const path = new THREE.Path();
      hp.forEach((p, i) => i ? path.lineTo(sx(p[0]), sy(p[1])) : path.moveTo(sx(p[0]), sy(p[1])));
      path.closePath();
      sh.holes.push(path);
    }
    return sh;
  });
  let ext;
  try { ext = new THREE.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false, curveSegments: 1 }); }
  catch { return null; }
  const pos = ext.attributes.position, nrm = ext.attributes.normal;
  const fP = [], fN = [], fU = [], sP = [], sN = [];
  const [u0, v0, u1, v1] = UV.sign;
  for (let i = 0; i < pos.count; i += 3) {
    const nz = (nrm.getZ(i) + nrm.getZ(i + 1) + nrm.getZ(i + 2)) / 3;
    if (nz > 0.5) {
      for (let j = 0; j < 3; j++) {
        const vx = pos.getX(i + j), vy = pos.getY(i + j), vz = pos.getZ(i + j);
        fP.push(vx, vy, vz); fN.push(0, 0, 1);
        fU.push(u0 + (vx + 0.5) * (u1 - u0), v0 + (vy + 0.5) * (v1 - v0));
      }
    } else if (Math.abs(nz) < 0.5) {
      for (let j = 0; j < 3; j++) {
        sP.push(pos.getX(i + j), pos.getY(i + j), pos.getZ(i + j));
        sN.push(nrm.getX(i + j), nrm.getY(i + j), nrm.getZ(i + j));
      }
    }
  }
  ext.dispose();
  if (!fP.length) return null;
  const front = new THREE.BufferGeometry();
  front.setAttribute('position', new THREE.Float32BufferAttribute(fP, 3));
  front.setAttribute('normal', new THREE.Float32BufferAttribute(fN, 3));
  front.setAttribute('uv', new THREE.Float32BufferAttribute(fU, 2));
  const fCol = new Float32Array(fP.length).fill(1);
  front.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  let side = null;
  if (sP.length) {
    side = new THREE.BufferGeometry();
    side.setAttribute('position', new THREE.Float32BufferAttribute(sP, 3));
    side.setAttribute('normal', new THREE.Float32BufferAttribute(sN, 3));
    side.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((sP.length / 3) * 2), 2));
    // Painted aluminum channel-letter side return matching the brand letter colour
    const rc = new THREE.Color(b.fg || '#343942').lerp(new THREE.Color('#232830'), .45), sCol = new Float32Array(sP.length);
    for (let i = 0; i < sP.length; i += 3) { sCol[i] = rc.r; sCol[i + 1] = rc.g; sCol[i + 2] = rc.b; }
    side.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  }
  return { front, side };
}

// Sheets in use, and the last few that no shop near you needs any more: you often drive past the same chain again.
const sheets = new Map(), spare = new Map(), SPARE = LEAN ? 3 : 8;
function* sheetSteps(b, seed) {
  const c = yield* paintSheet(b, seed); yield;
  const ch = signTypeFor(b) === 'channel' ? buildChannelGeos(b) : null, t = texture(c);
  const art = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: .2, vertexColors: true, alphaTest: .4, roughness: .48 });
  const side = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, alphaTest: .4 });
  return { n: 0, t, art, side, ch, id: b.id };
}
const ready = b => sheets.has(b.id) || spare.has(b.id);
function putBy(s) { spare.delete(s.id); spare.set(s.id, s); if (spare.size > SPARE) { const [id, o] = spare.entries().next().value; spare.delete(id); o.t.dispose(); o.art.dispose(); o.side.dispose(); if (o.ch) { o.ch.front.dispose(); o.ch.side?.dispose(); } } }
function takeSheet(b, seed) {
  let s = sheets.get(b.id) || spare.get(b.id); if (!s) { const it = sheetSteps(b, seed); let r; do r = it.next(); while (!r.done); s = r.value; }
  spare.delete(b.id); sheets.set(b.id, s); s.n++; return s;
}
const giveSheet = s => { if (--s.n) return; sheets.delete(s.id); putBy(s); };

const THEME_WALL = { fastfood: '#8c8076', coffee: '#6e5546', pizza: '#a0503c', restaurant: '#4a4038', supermarket: '#cfc8ba', bigbox: '#b9b4aa', electronics: '#3d4450', pharmacy: '#e4e2dc', clothing: '#2f2f33', fuelshop: '#d8d4cb', furniture: '#d5cec2', boutique: '#b7a48e', bank: '#c9c6bf' };

export class Storefronts {
  constructor(G) { this.G = G; this.live = new Map(); this.t = 0; this.list = null; }
  update(dt) {
    const G = this.G, F = G.focus;
    if (G.inside) return;
    if (this.job) { const q = this.job.next(); if (q.done) { this.job = null; if (!ready({ id: q.value.id })) putBy(q.value); } }
    if ((this.t -= dt) < 0) { this.t = .25; this.stream(F); }
    const night = G.sky.U.night.value, M = sharedMats(); M.glow.color.setScalar(.45 + night * .75);
    for (const f of this.live.values()) {
      f.sheet.art.emissiveIntensity = .08 + night * .52;
      const d = Math.hypot(f.s.x - F.x, f.s.z - F.z), want = d < 3.4 && G.shops.open(f.s) ? 1 : 0;
      if (f.doors && Math.abs(f.open - want) > .001) { f.open += (want - f.open) * Math.min(1, dt * 5); f.doors[0].position.x = -.5 - f.open * .8; f.doors[1].position.x = .5 + f.open * .8; }
    }
  }
  stream(F) {
    this.list ||= this.G.shops.list.filter(s => s.brand && s.sy !== undefined && !['vault', 'office', 'dc', 'tune'].includes(s.kind));
    const want = [];
    for (const s of this.list) { const d = Math.hypot(s.x - F.x, s.z - F.z); if (d < (this.live.has(s) ? FAR : NEAR)) want.push([d * (s.brand.chain ? .7 : 1) * (this.live.has(s) ? .9 : 1), s]); }
    want.sort((a, b) => a[0] - b[0]); if (want.length > MAX) want.length = MAX;
    const keep = new Set(want.map(w => w[1]));
    for (const [s, f] of this.live) if (!keep.has(s)) this.free(s, f);
    for (const [, s] of want) if (!this.live.has(s)) { if (ready(s.brand)) { this.live.set(s, this.make(s)); break; } this.job ||= sheetSteps(s.brand, s.seed); }
  }
  free(s, f) { this.G.scene.remove(f.g); for (const g of f.geos) g.dispose(); for (const w of f.walls) this.G.walls.remove(w); giveSheet(f.sheet); this.live.delete(s); }
  clear() { for (const [s, f] of this.live) this.free(s, f); }
  room(sx, sz, a) {
    const M = this.G.M, ux = Math.cos(a), uz = -Math.sin(a), nx = Math.sin(a), nz = Math.cos(a); let half = 3.2;
    for (const b of M.blds) { if (Math.abs(b.x - sx) > b.r + 2 || Math.abs(b.z - sz) > b.r + 2) continue; const p = b.p, n = p.length / 2;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, x0 = p[i * 2] - sx, z0 = p[i * 2 + 1] - sz, x1 = p[j * 2] - sx, z1 = p[j * 2 + 1] - sz; if (Math.abs(x0 * nx + z0 * nz) > .6 || Math.abs(x1 * nx + z1 * nz) > .6) continue; const u0 = x0 * ux + z0 * uz, u1 = x1 * ux + z1 * uz, lo = Math.min(u0, u1), hi = Math.max(u0, u1); if (lo < 0 && hi > 0) half = Math.min(-lo, hi); } }
    for (const s of M.signs) { const dx = s[0] / 10 - sx, dz = s[1] / 10 - sz; if (Math.abs(dx) > 16 || Math.abs(dz) > 16 || !dx && !dz || Math.abs(dx * nx + dz * nz) > 1) continue; const u = Math.abs(dx * ux + dz * uz); if (u > .5) half = Math.min(half, u / 2); }
    return half;
  }
  make(s) {
    const G = this.G, b = s.brand, a = s.yaw, sn = Math.sin(a), cs = Math.cos(a), ox = s.x - sn * 1.7, oz = s.z - cs * 1.7, sheet = takeSheet(b, s.seed), k = new Kit(), walls = [];
    const world = (x, z) => [ox + x * cs + z * sn, oz - x * sn + z * cs];
    const free = (x, z, r = .3) => { const [wx, wz] = world(x, z), p = { x: wx, z: wz }; if (G.walls.push(p, r) || G.walls.inside(G.M, wx, wz)) return false; const q = G.roads.near(wx, wz, null); return !q || q.d > q.e.w / 2 + r + .2; };
    const solid = (x, z, w, d) => { const c = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]].map(q => world(...q)); for (let i = 0; i < 4; i++) walls.push(G.walls.add(...c[i], ...c[(i + 1) % 4], 1.1)); };
    const big = !!b.big, W = Math.max(Math.min(this.room(ox, oz, a) - .05, big ? 7.5 : 4.6), s.sw / 2 + .12, 1.75), fb = Math.max(2.45, s.sy - .12), fh = Math.max(s.sy + 1.2 - fb, big ? 1.55 : 1.2), top = fb + fh;
    const wall = b.wall || THEME_WALL[b.theme] || '#9a948a';
    const stype = signTypeFor(b);
    const snow = SZ.sno.value > .25;

    // fascia, parapet and cladding
    k.box(b.bg, 0, fb, .2, W * 2, fh, .44);
    k.box('#2b2d31', 0, top, .2, W * 2 + .1, .09, .52); k.box('#2b2d31', 0, fb - .06, .2, W * 2 + .06, .06, .5);
    // Snow cap resting along parapet top edge
    if (snow) k.box('#e9f0f7', 0, top + .09, .22, W * 2 + .04, .065, .44);
    if (b.stripes) b.stripes.forEach((c, i) => k.box(c, 0, fb + .05 + i * .075, .425, W * 2, .07, .01));
    for (const x of [-W + .13, W - .13]) { k.box(wall, x, 0, .09, .26, fb, .2); k.box('#34373c', x, 0, .1, .3, .32, .24); }
    k.box('#34373c', -(W + 1.06) / 2, 0, .07, W - 1.06, .42, .14); k.box('#34373c', (W + 1.06) / 2, 0, .07, W - 1.06, .42, .14);
    k.box(wall, 0, 2.38, .06, W * 2 - .5, fb - 2.38, .12);
    if (b.roof) { k.box(b.acc, 0, top, .2, W * 1.7, .22, .8, 0, 'solid', 0, 0); k.box(b.acc, 0, top + .22, .2, W * 1.15, .3, .62); for (const sd of [-1, 1]) k.box(b.acc, sd * W * .72, top + .14, .2, W * .5, .16, .7, 0, 'solid', 0, -sd * .34); }

    let lw = Math.min(W * 2 - .28, (fh - .1) * 4), lh = lw / 4;
    if (b.solo && lh < fh * .8) { lh = fh * .9; lw = lh * 4; if (lw > W * 2 + .3) { lw = W * 2 + .3; lh = lw / 4; } }
    const ly = fb + fh / 2;

    if (stype === 'lightbox') {
      // Extruded aluminium light-box cabinet with frame bezel, seams & mounting brackets
      const bx = lw + .18, bh = lh + .14;
      k.box('#22262b', 0, ly - bh / 2, .45, bx, bh, .14);
      k.box('#4d535a', 0, ly + bh / 2 - .02, .51, bx + .02, .05, .06);
      k.box('#4d535a', 0, ly - bh / 2 - .03, .51, bx + .02, .05, .06);
      k.box('#4d535a', -bx / 2, ly - bh / 2, .51, .05, bh, .06);
      k.box('#4d535a', bx / 2, ly - bh / 2, .51, .05, bh, .06);
      for (const u of [-bx * .35, bx * .35]) k.box('#2c3035', u, ly + bh / 2 - .02, .42, .08, .08, .12);
      if (snow) k.box('#e6eef6', 0, ly + bh / 2 + .03, .48, bx * .94, .05, .14);
      k.quad('art', 0, ly, .528, lw, lh, UV.sign);
    } else if (stype === 'wood_gilt') {
      // Heritage painted timber fascia with gilt trim & gooseneck downlights
      const bx = lw + .24, bh = lh + .18;
      k.box('#3b281c', 0, ly - bh / 2, .44, bx, bh, .08);
      k.box('#d9a441', 0, ly + bh / 2 - .025, .485, bx, .03, .03);
      k.box('#d9a441', 0, ly - bh / 2, .485, bx, .03, .03);
      k.quad('art', 0, ly, .495, lw, lh, UV.sign);
      // Gooseneck wall lamps over the sign
      for (const lx of [-Math.min(W * .6, 2.2), 0, Math.min(W * .6, 2.2)]) {
        k.box('#222428', lx, top - .08, .48, .04, .04, .32);
        k.cyl('#222428', lx, top - .18, .62, .11, .07);
        k.ball('#ffebc2', lx, top - .19, .62, .06, 'glow');
      }
    } else {
      // Raised channel letters standing off the fascia on aluminium raceways
      for (const ry of [ly - lh * .26, ly + lh * .26]) k.box('#26292e', 0, ry, .422, lw * .88, .042, .032);
      if (sheet.ch) {
        const xf = M4.compose(P.set(0, ly, .432), Q.identity(), S.set(lw, lh, .068));
        const fg = sheet.ch.front.clone(); fg.applyMatrix4(xf);
        (k.parts.get('art') || k.parts.set('art', []).get('art')).push(fg);
        if (sheet.ch.side) {
          const sg = sheet.ch.side.clone(); sg.applyMatrix4(xf);
          (k.parts.get('solid') || k.parts.set('solid', []).get('solid')).push(sg);
        }
      } else {
        k.quad('art', 0, ly, .512, lw, lh, UV.sign);
      }
    }
    for (let x = -W + .5; x <= W - .4; x += 1.1) k.box('#fff2cf', x, fb - .09, .4, .2, .03, .09, 0, 'glow');

    // Projecting double-sided blade sign for local/cafe/restaurant shops
    if (!big && !b.solo && W > 2.2 && (!b.chain || /coffee|pizza|restaurant|pharmacy/.test(b.theme))) {
      const bx = -W + .28, by = fb + .42;
      k.box('#1e2024', bx, by + .36, .42, .04, .04, .78);
      k.box('#1e2024', bx, by - .32, .42, .04, .04, .72);
      k.box(b.bg, bx, by - .26, .76, .08, .56, .62);
      k.box(b.acc, bx, by + .28, .76, .095, .04, .64);
      k.box(b.acc, bx, by - .28, .76, .095, .04, .64);
      if (snow) k.box('#eef3f8', bx, by + .32, .76, .1, .04, .58);
      k.quad('art', bx + .046, by + .02, .76, .52, .22, UV.sign, Math.PI / 2);
      k.quad('art', bx - .046, by + .02, .76, .52, .22, UV.sign, -Math.PI / 2);
    }

    // entrance: frame, mat and dark hall behind sliding doors
    k.quad('art', 0, 1.18, .045, 2.02, 2.32, UV.inside, 0, '#8a8a8a');
    for (const x of [-1.07, 1.07]) k.box('#c9ced2', x, 0, .13, .12, 2.4, .26);
    k.box('#c9ced2', 0, 2.34, .14, 2.26, .14, .28); k.box('#111316', 0, 2.37, .29, .3, .08, .02); k.box('#5dff9a', 0, 2.4, .302, .04, .03, .01, 0, 'glow');
    k.box('#3a3d42', 0, 0, .55, 1.9, .025, .8);

    // windows either side
    const ww = W - .26 - 1.13;
    if (ww > .35) for (const sd of [-1, 1]) {
      const cx = sd * (1.13 + ww / 2), crop = [...UV.inside]; const du = crop[2] - crop[0], f = Math.min(1, ww / 2.6); crop[0] += du * (sd < 0 ? 0 : 1 - f); crop[2] = crop[0] + du * f;
      k.quad('art', cx, 1.36, .05, ww, 1.9, crop);
      const n = Math.max(1, Math.round(ww / 1.3)); for (let i = 0; i <= n; i++) k.box('#2e3135', sd * (1.13 + i * ww / n), .41, .11, .055, 1.92, .1);
      k.box('#2e3135', cx, 2.3, .11, ww, .08, .1); k.box('#8e9398', cx, .38, .14, ww + .05, .07, .2); k.box('#2e3135', cx, 1.9, .09, ww, .035, .06);
      for (let i = 0; i < Math.min(5, ww * 2.2 | 0); i++) { const x = sd * (1.4 + i * .42); if (b.theme === 'clothing') { k.cyl('#d8d2c8', x, .45, .09, .015, .7); k.box(['#3f4a5a', '#6e5c4d', '#2f353d', '#8c7a6b'][i % 4], x, .85, .09, .26, .52, .09); k.ball('#d8c4ac', x, 1.52, .09, .09); } else if (b.theme === 'electronics') { k.box('#b89a74', x, .45, .09, .34, .035, .1); k.box('#181c22', x, .485, .09, .18, .12 + (i % 2) * .06, .035); } else if (!/coffee|fastfood|pizza|restaurant|bank/.test(b.theme)) { k.box('#d4d0c8', x, .45, .09, .36, .04, .1); k.box([b.bg, b.acc, '#e8e4dc', '#4a525a'][(i + s.seed) % 4], x, .49, .09, .22, .18 + (i % 3) * .06, .075); } }
    }
    if (ww > 1) {
      k.quad('art', -(W - .75), 1.2, .17, .56, .7, UV.poster);
      k.quad('art', W - .75, 1.2, .17, .56, .7, UV.poster2);
    }
    // Vinyl hours decal + glowing OPEN neon sign in window
    k.quad('art', 1.4, 1.45, .175, .36, .36, UV.hours);
    if (ww > .9) k.quad('art', -1.55, 1.65, .165, .52, .32, UV.openNeon);

    // Striped awning with valance
    if (/coffee|restaurant|pizza|boutique|clothing/.test(b.theme) && !big) for (const sd of ww > .35 ? [-1, 1] : []) {
      const cx = sd * (1.13 + ww / 2);
      for (let i = 0, n = Math.max(2, ww / .3 | 0); i < n; i++) {
        const x = sd * (1.13 + (i + .5) * ww / n);
        k.box(i % 2 ? '#f4efe6' : b.bg === '#f4f1ea' || b.bg === '#fbf7ee' ? b.acc : b.bg, x, 2.27, .48, ww / n + .005, .04, .74, 0, 'solid', .38);
        k.box(i % 2 ? '#f4efe6' : b.acc, x, 2.04, .82, ww / n - .02, .15, .02);
      }
      if (snow) k.box('#edf2f7', cx, 2.34, .44, ww, .04, .58, 0, 'solid', .38);
      k.box('#555a60', cx, 2.42, .14, ww, .05, .05);
    }

    // outside: seasonal pots, bins, bollards, trolleys, propane
    for (const x of [-1.38, 1.38]) if (free(x, .45, .18)) { k.cyl('#5c554d', x, 0, .45, .2, .42); if (snow) { k.ball('#2f5d40', x, .66, .45, .17, 'solid', .34); k.ball('#f2f5f8', x, .92, .45, .09); k.ball('#c8102e', x + .1, .62, .58, .04, 'glow'); } else { k.ball('#3f7d4c', x, .5, .45, .2, 'solid', .14); for (let i = 0; i < 7; i++) k.ball(['#e8477c', '#f0b429', '#f4f0f8', '#8e5bd1'][(i + s.seed) % 4], x + Math.cos(i * .9) * .13, .6 + (i % 3) * .02, .45 + Math.sin(i * .9) * .13, .05); } }
    if (W > 2.4 && free(-2, .4)) { k.cyl('#2f4a3a', -2, 0, .42, .2, .85); k.cyl('#1c1f22', -2, .85, .42, .23, .06); solid(-2, .42, .4, .4); }
    if (big || b.pylon && b.theme !== 'coffee') for (const x of [-2.7, -1.6, 1.6, 2.7]) if (Math.abs(x) < W && free(x, 1.35, .16)) { k.cyl('#e6b422', x, 0, 1.35, .09, .95); k.ball('#e6b422', x, .97, 1.35, .09); solid(x, 1.35, .14, .14); }
    if (b.trolley && W > 2.6) { const x = W - .9; if (free(x, .95, .7)) { for (let i = 0; i < 4; i++) { const z = .55 + i * .24; k.box('#9aa0a6', x, .38, z, .52, .04, .3); for (const u of [-.25, .25]) { k.box('#b8bec4', x + u, .42, z, .03, .34, .28); k.box('#63686e', x + u, .08, z, .03, .3, .03); k.cyl('#111', x + u, 0, z, .05, .08); } k.box('#b8bec4', x, .42, z - .13, .52, .34, .02); k.box(b.trolley, x, .8, z + .17, .56, .045, .045); } for (const u of [-.42, .42]) k.box('#8d939a', x + u, 0, .9, .045, .95, 1.1); solid(x, .9, .9, 1.1); } }
    if (b.cage && W > 2.6) { const x = -(W - .85); if (free(x, .75, .6)) { for (const u of [-.55, 0, .55]) for (const z of [.5, 1]) k.box('#6d737a', x + u, 0, z, .04, 1.4, .04); for (const y of [.05, .7, 1.36]) { k.box('#6d737a', x, y, 1, 1.14, .04, .04); k.box('#6d737a', x, y, .75, 1.14, .025, .5); } for (let i = 0; i < 4; i++) for (const y of [.09, .73]) { k.cyl('#e7e9ea', x - .41 + i * .27, y, .75, .12, .38); k.ball('#e7e9ea', x - .41 + i * .27, y + .4, .75, .11, 'solid', .07); } k.box('#c8102e', x, 1.4, 1, .8, .18, .03); solid(x, .75, 1.2, .55); } }
    if (b.pylon) this.pylon(k, s, b, ox, oz, a, world, solid);
    const g = new THREE.Group(); g.position.set(ox, 0, oz); g.rotation.y = a;
    const geos = k.build(g, { ...sharedMats(), art: sheet.art, side: sheet.side });
    const leaf = new THREE.BoxGeometry(.98, 2.22, .04); geos.push(leaf);
    const doors = [-.5, .5].map(x => { const m = new THREE.Mesh(leaf, sharedMats().glass); m.position.set(x, 1.14, .14); g.add(m); return m; });
    G.scene.add(g);
    return { s, g, geos, walls, sheet, doors, open: 0 };
  }
  pylon(k, s, b, ox, oz, a, world, solid) {
    const G = this.G, q = G.roads.near(ox, oz, e => e.main && e.c < 3, 45); if (!q) return;
    const dx = q.x - ox, dz = q.z - oz, d = Math.hypot(dx, dz), back = q.e.w / 2 + 1.6; if (d - back < 6) return;
    const tx = -dz / d, tz = dx / d;
    for (const off of [6, -6, 9, -9]) {
      const px = q.x - dx / d * back + tx * off, pz = q.z - dz / d * back + tz * off; if (!G.clear(px, pz, 1.1, .3)) continue;
      const lx = (px - ox) * Math.cos(a) - (pz - oz) * Math.sin(a), lz = (px - ox) * Math.sin(a) + (pz - oz) * Math.cos(a);
      const ry = Math.atan2(tx, tz) - a, ux = Math.cos(ry), uz = -Math.sin(ry), h = b.big ? 7.2 : 5.6, w = b.big ? 3.2 : 2.5, fh = w * .75;
      for (const u of [-w * .32, w * .32]) k.box('#8b9197', lx + ux * u, 0, lz + uz * u, .18, h - fh, .18, ry);
      k.box('#25282d', lx, h - fh - .06, lz, w + .18, fh + .14, .3, ry);
      // Branded top trim & winter snow cap
      k.box(b.acc || b.bg, lx, h + .06, lz, w + .2, .08, .32, ry);
      if (SZ.sno.value > .25) k.box('#ecf1f6', lx, h + .14, lz, w + .12, .08, .28, ry);
      for (const side of [0, Math.PI]) k.quad('art', lx + Math.sin(ry + side) * .16, h - fh / 2, lz + Math.cos(ry + side) * .16, w, fh, UV.pylon, ry + side);
      k.box('#565b61', lx, 0, lz, w * .85, .36, .58, ry);
      solid(lx - ux * w * .32, lz - uz * w * .32, .2, .2); solid(lx + ux * w * .32, lz + uz * w * .32, .2, .2); return;
    }
  }
}
