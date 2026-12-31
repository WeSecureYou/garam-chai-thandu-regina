// Landmark setpieces for Garam Chai, Thandu Regina. Original designs only.
// Shared rules (SPEC.md): metres, Y up, +Z forward (south), origin at ground centre.
import { leanTex } from './lean.js';
import { MELT, ICY, melty, onSeason } from './season.js';
import { bankMaterial } from './world.js';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t ^ (t >>> 14)) >>> 0;
    return ((t ^ (t >>> 14)) / 4294967296);
  };
}
const lerp = THREE.MathUtils.lerp;
const yawForDir = (dx, dz) => Math.atan2(-dz, dx);
function rot2(lx, lz, rotY) {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  return [lx * c + lz * s, -lx * s + lz * c];
}
function rectSegs(cx, cz, w, d, rotY = 0, h = 2, frontGap = 0) {
  const map = (x, z) => { const [rx, rz] = rot2(x, z, rotY); return [cx + rx, cz + rz]; };
  const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => map(x, z));
  const segs = [];
  const seg = (a, b) => segs.push([a[0], a[1], b[0], b[1], h]);
  seg(c[0], c[1]);
  seg(c[1], c[2]);
  if (frontGap > 0) {
    seg(c[2], map(frontGap / 2, d / 2));
    seg(map(-frontGap / 2, d / 2), c[3]);
  } else {
    seg(c[2], c[3]);
  }
  seg(c[3], c[0]);
  return segs;
}
function polySegs(pts, h, cx = 0, cz = 0) {
  return pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length];
    return [cx + a[0], cz + a[1], cx + b[0], cz + b[1], h];
  });
}
const octPts = (r, off = Math.PI / 8) => Array.from({ length: 8 }, (_, i) => {
  const a = off + (i / 8) * Math.PI * 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
});

const RINK = { hw: 20, hd: 10, r: 4 };
function rinkPathPoints() {
  const { hw, hd, r } = RINK;
  const pts = [];
  const push = (x, z) => {
    const l = pts[pts.length - 1];
    if (!l || Math.hypot(x - l[0], z - l[1]) > 1e-4) pts.push([x, z]);
  };
  const line = (x0, z0, x1, z1, step = 4) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i <= n; i++) push(lerp(x0, x1, i / n), lerp(z0, z1, i / n));
  };
  const arc = (cx, cz, a0, a1, n = 5) => {
    for (let i = 0; i <= n; i++) {
      const a = lerp(a0, a1, i / n);
      push(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
    }
  };
  line(-(hw - r), -hd, hw - r, -hd);
  arc(hw - r, -hd + r, -Math.PI / 2, 0);
  line(hw, -(hd - r), hw, hd - r);
  arc(hw - r, hd - r, 0, Math.PI / 2);
  line(hw - r, hd, 1.2, hd);
  push(-1.2, hd);
  line(-1.2, hd, -(hw - r), hd);
  arc(-(hw - r), hd - r, Math.PI / 2, Math.PI);
  line(-hw, hd - r, -hw, -(hd - r));
  arc(-(hw - r), -hd + r, Math.PI, Math.PI * 1.5);
  return pts;
}
const rinkSegs = rinkPathPoints();
const isGateSeg = (a, b) => Math.abs(a[1] - RINK.hd) < 1e-6 && Math.abs(b[1] - RINK.hd) < 1e-6
  && Math.abs(Math.abs(a[0]) - 1.2) < 1e-6 && Math.abs(Math.abs(b[0]) - 1.2) < 1e-6;

const ICE_SHACKS = [
  { x: -6.2, z: -4.2, rotY: 0.35, color: 0x8c3a30, trim: 0xd6cfc0 },
  { x: 4.6, z: -6.4, rotY: -0.25, color: 0x2b625c, trim: 0xd2cbb8 },
  { x: 7.2, z: 3.6, rotY: 2.85, color: 0xb08a3c, trim: 0x3b2d1f },
  { x: -4.4, z: 5.2, rotY: 3.35, color: 0x34527a, trim: 0xd5cfc2 },
];
const MARKET_CX = [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5];

function garbaDanceSpots() {
  const spots = [];
  for (const [r, n] of [[6.8, 12], [9.0, 12]]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (r > 8 ? Math.PI / n : 0);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      spots.push({ x, z, rotY: Math.atan2(-x, -z) });
    }
  }
  return spots;
}

export const SETPIECES = {
  garbaground: {
    gu: 'શિયાળુ નવરાત્રી ગરબો', en: 'Winter Navratri Garba Ground', radius: 17,
    colliders: [
      ...polySegs(octPts(3.4), 0.9),
      [-4.5, -14.6, 4.5, -14.6, 2.4], [-4.5, -14.6, -4.5, -11.2, 2.4], [4.5, -14.6, 4.5, -11.2, 2.4],
    ],
    danceSpots: garbaDanceSpots(),
  },
  tornagate: {
    gu: 'વડોદરા દ્વાર', en: 'Vadodara Gateway (Toranagate)', radius: 13.5,
    colliders: [
      ...rectSegs(-7.05, 0, 2.3, 2.3, 0, 7.2), ...rectSegs(7.05, 0, 2.3, 2.3, 0, 7.2),
      [-13, 0, -8.2, 0, 1.1], [8.2, 0, 13, 0, 1.1],
    ],
  },
  skatingrink: {
    gu: 'શિયાળુ સ્કેટિંગ રિંક', en: 'Prairie Skating Rink', radius: 24,
    colliders: [
      ...rinkSegs.map((a, i) => {
        const b = rinkSegs[(i + 1) % rinkSegs.length];
        return isGateSeg(a, b) ? null : [a[0], a[1], b[0], b[1], 1.07];
      }).filter(Boolean),
      ...rectSegs(0, -13.8, 4.8, 3.2, 0, 2.7, 1.0),
    ],
  },
  icefishing: {
    gu: 'માછલી ઘર શિબિર', en: 'Ice Fishing Camp', radius: 14,
    colliders: ICE_SHACKS.flatMap((s) => rectSegs(s.x, s.z, 2.5, 2.5, s.rotY, 2.3, 0.85)),
  },
  market: {
    gu: 'શિયાળુ બજાર', en: 'Winter Market Row', radius: 13,
    colliders: MARKET_CX.flatMap((cx) => [
      [cx - 1.7, 1.05, cx + 1.7, 1.05, 1.0],
      [cx - 1.7, -1.25, cx + 1.7, -1.25, 1.2],
      [cx - 1.7, -1.25, cx - 1.7, 1.05, 1.2],
      [cx + 1.7, -1.25, cx + 1.7, 1.05, 1.2],
    ]),
  },
  haveli: {
    gu: 'વડોદરા હવેલી', en: 'Vadodara Haveli House', radius: 9,
    colliders: rectSegs(0, 0, 12, 10, 0, 7.4, 1.9),
  },
  grainelevator: {
    gu: 'સૂર્ય અનાજ એલિવેટર', en: 'Surya Grain Elevator', radius: 13,
    colliders: [
      ...rectSegs(0, 0, 7.6, 7.6, 0, 20),
      ...rectSegs(0, 5.9, 5.2, 4.2, 0, 4.4),
      ...rectSegs(-6.9, -0.6, 6.2, 5.2, 0, 4.2),
      ...polySegs(octPts(2.2, 0), 11, 6.6, -1.9),
      ...polySegs(octPts(2.2, 0), 11, 6.6, 2.9),
    ],
  },
  truckstop: {
    gu: 'હાઈવે ડીઝલ ઢાબો', en: 'Highway Truck Stop', radius: 17,
    colliders: [
      ...rectSegs(-4, -8, 10.2, 5.2, 0, 4.2, 1.1),
      ...rectSegs(8.5, -7, 7.2, 5.2, 0, 3.4),
      ...rectSegs(-3.5, 2, 3.6, 1.3, 0, 1.4),
      ...rectSegs(3.5, 2, 3.6, 1.3, 0, 1.4),
    ],
  },
};
// ---------------------------------------------------------------------------
// Canvas sign atlases (one per piece, cached)
// ---------------------------------------------------------------------------
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const FONT = '"Baloo Bhai 2", sans-serif';
function drawBorder(ctx, x, y, w, h, col, acc) {
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
  ctx.strokeStyle = acc; ctx.lineWidth = 3; ctx.strokeRect(x + 20, y + 20, w - 40, h - 40);
  ctx.fillStyle = acc;
  for (const [cx, cy] of [[x + 26, y + 26], [x + w - 26, y + 26], [x + 26, y + h - 26], [x + w - 26, y + h - 26]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function textC(ctx, txt, x, y, font, color) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, x, y);
}
const rectPx = (x, y, w, h, W, H) => [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H];

const _atlasCache = new Map();
function getAtlas(id) {
  if (_atlasCache.has(id)) return _atlasCache.get(id);
  const W = 1024;
  let H = 512;
  if (id === 'grainelevator') H = 1024;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const rects = {};
  const panel = (key, x, y, w, h, bg, border, acc) => {
    ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
    drawBorder(ctx, x, y, w, h, border, acc);
    rects[key] = rectPx(x, y, w, h, W, H);
  };

  if (id === 'garbaground') {
    panel('banner', 0, 0, 1024, 256, '#7c1d3f', '#ffb703', '#ff8c42');
    textC(ctx, 'રેજાઈનાના શિયાળુ ગરબા', 512, 82, `800 72px ${FONT}`, '#fff6e0');
    textC(ctx, 'WINTER NAVRATRI GARBA • ઠંડીમાં ફુલ ગરમાવો!', 512, 156, `700 34px ${FONT}`, '#ffd166');
    textC(ctx, 'ઢોલ વાગે ને ઠંડી ભાગે! • LIVE DHOL • REGINA', 512, 212, `600 25px ${FONT}`, '#ffffff');
    panel('stage', 0, 256, 512, 256, '#14457e', '#ffbe0b', '#fb8500');
    textC(ctx, 'ઢોલ-નગારાં લાઈવ', 256, 340, `800 52px ${FONT}`, '#ffe9a8');
    textC(ctx, 'GARBA LIVE • સ્ટેજ પાછળ ચા મળશે', 256, 412, `700 28px ${FONT}`, '#ffffff');
    textC(ctx, 'નોરતાં તો દિલમાં, બારે મહિના!', 256, 468, `600 23px ${FONT}`, '#ffd166');
    panel('rangoli', 512, 256, 512, 256, '#9a4632', '#ffd166', '#fff3d6');
    ctx.save(); ctx.translate(768, 384);
    for (let ring = 0; ring < 3; ring++) {
      const rr = 38 + ring * 32;
      ctx.strokeStyle = ['#ffffff', '#ffd166', '#7ce8ff'][ring]; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = ['#ff9d2e', '#e6492d', '#ffe45e'][ring];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + ring * 0.2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 6, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#ffbe0b'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    textC(ctx, 'ગરબો • GARBO', 768, 492, `800 26px ${FONT}`, '#fff6e0');
  } else if (id === 'tornagate') {
    panel('main', 0, 0, 1024, 256, '#8c2b1d', '#ffb703', '#2a9d8f');
    textC(ctx, 'સ્વાગત', 512, 86, `800 96px ${FONT}`, '#fff3d6');
    textC(ctx, 'REGINA માં આપનું સ્વાગત છે', 512, 168, `700 38px ${FONT}`, '#ffd166');
    textC(ctx, 'WELCOME TO REGINA • સાચવીને ચલાવો, બરફ છે!', 512, 220, `600 26px ${FONT}`, '#ffffff');
    for (const [key, x, gu, en, bg] of [
      ['panelL', 0, 'વડોદરા', 'VADODARA', '#1f6e5c'],
      ['panelR', 512, 'રેજાઈના', 'REGINA', '#20507e'],
    ]) {
      panel(key, x, 256, 512, 256, bg, '#ffd166', '#fff6e0');
      ctx.save(); ctx.translate(x + 256, 352);
      ctx.fillStyle = '#7ce8ff'; ctx.beginPath(); ctx.ellipse(0, 0, 52, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1256a0'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffbe0b'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 14, 22); ctx.lineTo(i * 30, 64); ctx.stroke(); }
      ctx.restore();
      textC(ctx, gu, x + 256, 438, `800 44px ${FONT}`, '#fff6e0');
      textC(ctx, en, x + 256, 482, `700 22px ${FONT}`, '#ffd166');
    }
  } else if (id === 'skatingrink') {
    panel('banner', 0, 0, 1024, 170, '#14508c', '#ffd166', '#7ce8ff');
    textC(ctx, 'રેજાઈના સ્કેટિંગ રિંક', 512, 58, `800 56px ${FONT}`, '#fff6e0');
    textC(ctx, 'PRAIRIE SKATING RINK • પબ્લિક સ્કેટિંગ રોજ સાંજે ૭ વાગ્યે', 512, 124, `700 27px ${FONT}`, '#ffd166');
    panel('hut', 0, 170, 512, 170, '#9e2b25', '#ffb703', '#ffffff');
    textC(ctx, 'વોર્મિંગ હટ', 256, 224, `800 46px ${FONT}`, '#fff6e0');
    textC(ctx, 'WARMING HUT • ગરમ ચા અંદર', 256, 288, `700 24px ${FONT}`, '#ffd166');
    panel('ad1', 512, 170, 256, 170, '#17684a', '#ffe45e', '#ffffff');
    textC(ctx, 'બરફ તપાસો', 640, 224, `800 36px ${FONT}`, '#ffffff');
    textC(ctx, 'CHECK ICE', 640, 282, `700 22px ${FONT}`, '#ffe45e');
    panel('ad2', 768, 170, 256, 170, '#6d28a8', '#ffb703', '#7ce8ff');
    textC(ctx, 'સ્કેટ ભાડે', 896, 224, `800 36px ${FONT}`, '#fff6e0');
    textC(ctx, 'SKATE RENTAL', 896, 282, `700 20px ${FONT}`, '#ffd166');
    panel('tickets', 0, 340, 512, 172, '#b4691e', '#fff3d6', '#7c2d12');
    textC(ctx, 'ટિકિટ અને સ્કેટ', 256, 398, `800 42px ${FONT}`, '#fff6e0');
    textC(ctx, 'TICKETS • હોકી રવિવારે', 256, 460, `700 25px ${FONT}`, '#ffffff');
    panel('stripes', 512, 340, 512, 172, '#f4ead2', '#c1121f', '#14508c');
    ctx.fillStyle = '#c1121f';
    for (let i = 0; i < 8; i++) {
      const dx = 548 + i * 58;
      ctx.beginPath(); ctx.moveTo(dx, 372); ctx.lineTo(dx + 20, 402); ctx.lineTo(dx, 432); ctx.lineTo(dx - 20, 402); ctx.closePath(); ctx.fill();
    }
    textC(ctx, 'ગરમ મોજાં ભૂલશો નહીં!', 768, 472, `800 28px ${FONT}`, '#7c1d1d');
  } else if (id === 'icefishing') {
    const names = [
      ['માછલી ઘર ૧', 'ICE 1', '#b03a2e'], ['માછલી ઘર ૨', 'ICE 2', '#1f7a6d'],
      ['માછલી ઘર ૩', 'ICE 3', '#b8860b'], ['માછલી ઘર ૪', 'ICE 4', '#2e5aa8'],
    ];
    names.forEach(([gu, en, bg], i) => {
      panel(`shack${i}`, i * 256, 0, 256, 176, bg, '#fff3d6', '#ffd166');
      textC(ctx, gu, i * 256 + 128, 64, `800 38px ${FONT}`, '#ffffff');
      textC(ctx, en, i * 256 + 128, 118, `700 24px ${FONT}`, '#ffe9a8');
    });
    panel('banner', 0, 176, 1024, 176, '#173f5f', '#7ce8ff', '#ffd166');
    textC(ctx, 'વસ્કાના બરફ પર માછીમારી', 512, 240, `800 54px ${FONT}`, '#eaf7ff');
    textC(ctx, 'ICE FISHING ON THE LAKE • કાણું જોઈને ચાલજો!', 512, 312, `700 27px ${FONT}`, '#ffd166');
    panel('safety', 0, 352, 1024, 160, '#f2e7c9', '#c1121f', '#1d3557');
    textC(ctx, 'બરફ જાડો છે? પહેલા તપાસો!', 512, 412, `800 44px ${FONT}`, '#8c1d18');
    textC(ctx, 'CHECK THE ICE • બાળકો મોટાઓ સાથે જાય', 512, 468, `700 24px ${FONT}`, '#1d3557');
  } else if (id === 'market') {
    const stalls = [
      ['શાકભાજી બજાર', 'FRESH VEG', '#17684a', '#ffd166'],
      ['ગરમ મસાલા', 'SPICES', '#9e2b1e', '#ffb703'],
      ['ઊનના સ્વેટર', 'WARM SWEATERS', '#20507e', '#7ce8ff'],
      ['સ્ટીલના વાસણ', 'STEEL TIFFINS', '#6d28a8', '#ffbe0b'],
      ['બંગડી ભંડાર', 'BANGLES', '#a81e5c', '#ffd166'],
      ['ગલગોટાના ફૂલ', 'MARIGOLD PHOOL', '#b4691e', '#ffe45e'],
    ];
    stalls.forEach(([gu, en, bg, acc], i) => {
      const x = (i % 3) * 341.3, y = Math.floor(i / 3) * 256;
      panel(`stall${i}`, x, y, 341, 256, bg, acc, '#ffffff');
      textC(ctx, gu, x + 170, y + 92, `800 44px ${FONT}`, '#fff6e0');
      textC(ctx, en, x + 170, y + 152, `700 26px ${FONT}`, acc);
      textC(ctx, 'શિયાળુ બજાર', x + 170, y + 206, `600 22px ${FONT}`, '#ffffff');
    });
  } else if (id === 'haveli') {
    panel('name', 0, 0, 512, 176, '#5b2d16', '#ffb703', '#ff8c42');
    textC(ctx, 'વડોદરા હવેલી', 256, 64, `800 52px ${FONT}`, '#ffe9a8');
    textC(ctx, 'VADODARA HAVELI • REGINA', 256, 124, `700 24px ${FONT}`, '#ffffff');
    panel('screen', 512, 0, 512, 512, '#6e4526', '#ffb703', '#ffd9a0');
    ctx.save(); ctx.beginPath(); ctx.rect(540, 28, 456, 456); ctx.clip();
    ctx.strokeStyle = '#e8b877'; ctx.lineWidth = 5;
    for (let i = -12; i < 24; i++) {
      ctx.beginPath(); ctx.moveTo(540 + i * 38, 28); ctx.lineTo(540 + i * 38 + 228, 484); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(540 + i * 38, 484); ctx.lineTo(540 + i * 38 + 228, 28); ctx.stroke();
    }
    ctx.strokeStyle = '#3d2412'; ctx.lineWidth = 10; ctx.strokeRect(540, 28, 456, 456);
    ctx.restore();
    textC(ctx, 'જાળી • JHAROKHA', 768, 472, `800 26px ${FONT}`, '#ffe9a8');
    panel('doorpanel', 0, 176, 256, 336, '#14457e', '#ffd166', '#ff8c42');
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(128, 262 + i * 78, 26, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#14457e';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(128, 262 + i * 78, 12, 0, Math.PI * 2); ctx.fill(); }
    textC(ctx, 'સ્વાગત', 128, 484, `800 28px ${FONT}`, '#fff6e0');
    panel('small', 256, 176, 256, 336, '#7c1d3f', '#ffb703', '#ffffff');
    textC(ctx, 'હવેલી નં. ૭', 384, 280, `800 40px ${FONT}`, '#fff6e0');
    textC(ctx, 'HAVELI No. 7', 384, 340, `700 24px ${FONT}`, '#ffd166');
    textC(ctx, 'અંદર આવો, ચા પીઓ', 384, 420, `700 26px ${FONT}`, '#ffffff');
  } else if (id === 'grainelevator') {
    panel('mural', 0, 0, 1024, 768, '#f4c95d', '#8c2b1d', '#fff6e0');
    const sky = ctx.createLinearGradient(0, 24, 0, 520);
    sky.addColorStop(0, '#fdf3d0'); sky.addColorStop(0.55, '#f9b154'); sky.addColorStop(1, '#e07a2b');
    ctx.fillStyle = sky; ctx.fillRect(28, 28, 968, 512);
    ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(768, 180, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9d2e'; ctx.beginPath(); ctx.arc(768, 180, 68, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c97e24';
    for (let i = 0; i < 26; i++) {
      const x = 44 + i * 38;
      ctx.fillRect(x, 470, 7, 130);
      ctx.save(); ctx.translate(x + 3, 458); ctx.rotate(-0.5); ctx.beginPath(); ctx.ellipse(0, 0, 9, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(x + 3, 452); ctx.rotate(0.5); ctx.beginPath(); ctx.ellipse(0, 0, 9, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = '#a86a1c'; ctx.fillRect(28, 596, 968, 144);
    for (const [fx, fy] of [[110, 120], [914, 120]]) {
      ctx.fillStyle = '#1f7a6d'; ctx.beginPath(); ctx.ellipse(fx, fy, 58, 40, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1256a0'; ctx.beginPath(); ctx.ellipse(fx, fy, 36, 24, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(fx, fy, 15, 10, 0.4, 0, Math.PI * 2); ctx.fill();
    }
    textC(ctx, 'સૂર્ય અનાજ કંપની', 512, 96, `800 74px ${FONT}`, '#7c1e12');
    textC(ctx, 'SURYA GRAIN • REGINA', 512, 210, `800 38px ${FONT}`, '#8c2b1d');
    textC(ctx, 'ખેડૂતનો પાક • ગામનું અનાજ • FARMERS GRAIN', 512, 706, `700 30px ${FONT}`, '#fff6e0');
    panel('receiving', 0, 768, 512, 256, '#5b2d16', '#ffb703', '#ffffff');
    textC(ctx, 'અનાજ સ્વીકાર', 256, 848, `800 52px ${FONT}`, '#ffe9a8');
    textC(ctx, 'GRAIN RECEIVING • અંદર આવો', 256, 926, `700 26px ${FONT}`, '#ffffff');
    panel('office', 512, 768, 512, 256, '#14457e', '#ffd166', '#7ce8ff');
    textC(ctx, 'ઓફિસ', 768, 848, `800 52px ${FONT}`, '#fff6e0');
    textC(ctx, 'OFFICE • તોલ કાંટો અહીં', 768, 926, `700 26px ${FONT}`, '#ffd166');
  } else if (id === 'truckstop') {
    panel('main', 0, 0, 1024, 176, '#8c2214', '#ffb703', '#2a9d8f');
    textC(ctx, 'હાઈવે ડીઝલ ઢાબો', 512, 64, `800 60px ${FONT}`, '#fff6e0');
    textC(ctx, 'HIGHWAY DIESEL • DHABA • CHAI 24 કલાક', 512, 132, `700 28px ${FONT}`, '#ffd166');
    panel('tyre', 0, 176, 512, 336, '#14457e', '#ffd166', '#ffffff');
    ctx.save(); ctx.strokeStyle = '#dfe9f4'; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.arc(128, 290, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(92, 366, 38, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    textC(ctx, 'ટાયર રિપેર', 320, 268, `800 54px ${FONT}`, '#fff6e0');
    textC(ctx, 'TYRES • પંક્ચર રિપેર', 320, 336, `700 28px ${FONT}`, '#ffd166');
    textC(ctx, 'હવા • AIR • અહીં મળશે', 320, 396, `600 24px ${FONT}`, '#ffffff');
    panel('totem', 512, 176, 256, 336, '#7c1d3f', '#ffb703', '#ffffff');
    textC(ctx, 'ડીઝલ', 640, 262, `800 52px ${FONT}`, '#ffe45e');
    textC(ctx, '$1.72', 640, 352, `800 64px ${FONT}`, '#ffffff');
    textC(ctx, 'DIESEL', 640, 428, `700 28px ${FONT}`, '#ffd166');
    panel('pump', 768, 176, 256, 336, '#f2e7c9', '#c1121f', '#1d3557');
    textC(ctx, 'DIESEL', 896, 258, `800 42px ${FONT}`, '#8c1d18');
    ctx.fillStyle = '#173f5f'; ctx.fillRect(816, 308, 160, 64);
    textC(ctx, '૦૦૦.૦', 896, 342, `700 34px ${FONT}`, '#7ce8ff');
    textC(ctx, 'LITRE • લિટર', 896, 424, `700 24px ${FONT}`, '#1d3557');
  }

  const tex = leanTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, roughness: 0.6, metalness: 0.04 });
  const entry = { tex, mat, rects }; _atlasCache.set(id, entry); return entry;
}

// ---------------------------------------------------------------------------
// Shared materials / textures
// ---------------------------------------------------------------------------
let _shared = null;
function getShared() {
  if (_shared) return _shared;
  const bumpCanvas = makeCanvas(256, 256);
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 256, 256);
  const rng = mulberry32(4242);
  for (let y = 0; y < 256; y += 2) {
    const v = 116 + Math.floor(rng() * 24);
    bctx.fillStyle = `rgb(${v},${v},${v})`; bctx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 500; i++) {
    const v = 100 + Math.floor(rng() * 52);
    bctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    bctx.fillRect(rng() * 256, rng() * 256, 8 + rng() * 26, 1.5);
  }
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping; bumpTex.repeat.set(3, 3);

  const glowColors = [
    '#ffda7a', '#ff3b30', '#34e36c', '#3bc8ff', '#ff9d2e', '#ff47b8', '#eef7ff', '#38b6ff',
    '#ff621a', '#ff2a1f', '#ffb81c', '#20e868', '#ffe09c', '#cde9ff', '#7ce8ff', '#fff0c8',
  ];
  const glowCanvas = makeCanvas(512, 32);
  const gctx = glowCanvas.getContext('2d');
  glowColors.forEach((hex, idx) => { gctx.fillStyle = hex; gctx.fillRect(idx * 32, 0, 32, 32); });
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  glowTex.magFilter = THREE.NearestFilter; glowTex.minFilter = THREE.NearestFilter;

  const steamCanvas = makeCanvas(128, 128);
  const sctx = steamCanvas.getContext('2d');
  for (const [cx, cy, r, a] of [[64, 64, 48, 0.38], [48, 58, 34, 0.25], [80, 62, 32, 0.25], [62, 46, 32, 0.24], [66, 78, 30, 0.2]]) {
    const grd = sctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    grd.addColorStop(0, `rgba(255,255,255,${a})`);
    grd.addColorStop(0.55, `rgba(240,246,255,${a * 0.55})`);
    grd.addColorStop(1, 'rgba(240,246,255,0)');
    sctx.fillStyle = grd; sctx.beginPath(); sctx.arc(cx, cy, r, 0, Math.PI * 2); sctx.fill();
  }
  const steamTex = new THREE.CanvasTexture(steamCanvas);
  steamTex.colorSpace = THREE.SRGBColorSpace;
  const q1 = new THREE.PlaneGeometry(0.5, 0.5);
  const q2 = new THREE.PlaneGeometry(0.5, 0.5); q2.rotateY(Math.PI / 3);
  const q3 = new THREE.PlaneGeometry(0.5, 0.5); q3.rotateY((2 * Math.PI) / 3);
  const steamGeo = BufferGeometryUtils.mergeGeometries([q1, q2, q3], false);
  q1.dispose(); q2.dispose(); q3.dispose();

  const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.05, bumpMap: bumpTex, bumpScale: 0.008 });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.85 });
  // Reuse the ground's crusty scanned snowbank shader/material (bank_v5: 0 new shader programs or textures).
  const snow = bankMaterial();
  const glass = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.15, depthWrite: false, side: THREE.DoubleSide });
  const ice = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.08, envMapIntensity: 1.25 });
  const glowBase = new THREE.MeshStandardMaterial({ map: glowTex, emissiveMap: glowTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.05 });
  const steamMat = new THREE.MeshStandardMaterial({ map: steamTex, transparent: true, opacity: 0.5, roughness: 1, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  for (const m of [painted, metal, glass]) melty(m);
  onSeason(({ snowy }) => { snow.visible = snowy; });
  _shared = { bumpTex, glowTex, steamTex, steamGeo, painted, metal, snow, glass, ice, glowBase, steamMat };
  return _shared;
}

// ---------------------------------------------------------------------------
// Geometry collector (merges per material bucket -> one draw call each)
// ---------------------------------------------------------------------------
const _tmpColor = new THREE.Color();
const _tmpMat = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();

function normalizeGeo(rawGeo, colorHex, topColorHex = null, glowIndex = -1, uvRect = null, noMelt = false) {
  const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position;
  const count = pos.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  const uv = g.attributes.uv;
  if (glowIndex >= 0) {
    const uC = (glowIndex + 0.5) / 16;
    for (let i = 0; i < count; i++) uv.setXY(i, uC, 0.5);
  } else if (uvRect) {
    const [u0, v0, u1, v1] = uvRect;
    for (let i = 0; i < count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  }
  const colors = new Float32Array(count * 3);
  const cB = new THREE.Color(colorHex);
  if (topColorHex !== null && topColorHex !== undefined) {
    const cT = new THREE.Color(topColorHex);
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < count; i++) { const y = pos.getY(i); if (y < mn) mn = y; if (y > mx) mx = y; }
    const span = Math.max(1e-4, mx - mn);
    for (let i = 0; i < count; i++) {
      _tmpColor.copy(cB).lerp(cT, (pos.getY(i) - mn) / span);
      colors[i * 3] = _tmpColor.r; colors[i * 3 + 1] = _tmpColor.g; colors[i * 3 + 2] = _tmpColor.b;
    }
  } else {
    for (let i = 0; i < count; i++) { colors[i * 3] = cB.r; colors[i * 3 + 1] = cB.g; colors[i * 3 + 2] = cB.b; }
  }
  if (!noMelt && ICY.has(colorHex)) for (let i = 2; i < colors.length; i += 3) colors[i] += MELT;
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

class PartCollector {
  constructor() { this.buckets = { painted: [], metal: [], snow: [], glass: [], glow: [], sign: [], ice: [] }; }
  add(bucket, rawGeo, opts = {}) {
    const { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], color = 0xffffff, topColor = null, glowIndex = -1, uvRect = null } = opts;
    const g = normalizeGeo(rawGeo, color, topColor, glowIndex, uvRect, bucket === 'snow');
    rawGeo.dispose();
    _tmpQuat.setFromEuler(_tmpEuler.set(rot[0], rot[1], rot[2]));
    _tmpMat.compose(new THREE.Vector3(pos[0], pos[1], pos[2]), _tmpQuat, new THREE.Vector3(scale[0], scale[1], scale[2]));
    g.applyMatrix4(_tmpMat);
    this.buckets[bucket].push(g);
  }
  rbox(bucket, w, h, d, r = 0.025, opts = {}, seg = 2) {
    const radius = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
    this.add(bucket, new RoundedBoxGeometry(w, h, d, seg, radius), opts);
  }
  box(bucket, w, h, d, opts = {}) { this.add(bucket, new THREE.BoxGeometry(w, h, d), opts); }
  cyl(bucket, rt, rb, h, seg = 12, opts = {}) { this.add(bucket, new THREE.CylinderGeometry(rt, rb, h, seg), opts); }
  sphere(bucket, r, ws = 8, hs = 6, opts = {}) { this.add(bucket, new THREE.SphereGeometry(r, ws, hs), opts); }
  cone(bucket, r, h, seg = 9, opts = {}) { this.add(bucket, new THREE.ConeGeometry(r, h, seg), opts); }
  lathe(bucket, pts, seg = 14, opts = {}) {
    this.add(bucket, new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), opts);
  }
  torus(bucket, R, t, rad = 8, tub = 16, opts = {}) {
    this.add(bucket, new THREE.TorusGeometry(R, t, rad, tub), opts);
  }
  tube(bucket, pts, r = 0.02, tubSeg = 12, radSeg = 6, opts = {}, closed = false) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), closed);
    this.add(bucket, new THREE.TubeGeometry(curve, tubSeg, r, radSeg, closed), opts);
  }
  extrude(bucket, shape, depth, bevel = 0.01, opts = {}) {
    this.add(bucket, new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 8,
    }), opts);
  }
  signPlane(w, h, uvRect, opts = {}) { this.add('sign', new THREE.PlaneGeometry(w, h), { ...opts, color: 0xffffff, uvRect }); }
  beam(bucket, p0, p1, r, seg = 8, opts = {}) {
    const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1);
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const raw = new THREE.CylinderGeometry(r, r, len, seg);
    const g = normalizeGeo(raw, opts.color ?? 0xffffff, opts.topColor ?? null);
    raw.dispose();
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    _tmpQuat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    _tmpMat.compose(mid, _tmpQuat, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(_tmpMat);
    this.buckets[bucket].push(g);
  }
  merge() {
    const out = {};
    for (const [name, list] of Object.entries(this.buckets)) {
      if (!list.length) continue;
      const merged = BufferGeometryUtils.mergeGeometries(list, false);
      for (const g of list) g.dispose();
      merged.computeBoundingSphere(); merged.computeBoundingBox();
      out[name] = merged;
    }
    return out;
  }
}
function pushSub(c, sub, origin, rotY = 0, scale = 1) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...origin),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)),
    new THREE.Vector3(scale, scale, scale));
  for (const [bucket, list] of Object.entries(sub.buckets)) {
    for (const geo of list) { geo.applyMatrix4(m); c.buckets[bucket].push(geo); }
  }
}
// ---------------------------------------------------------------------------
// Decoration helpers
// ---------------------------------------------------------------------------
function addSnowPillow(c, w, d, th, pos, rot = [0, 0, 0], seed = 1) {
  const rng = mulberry32(seed);
  const geo = new RoundedBoxGeometry(w, th, d, 2, Math.min(th * 0.48, 0.08));
  const p = geo.attributes.position;
  const ph1 = rng() * 6.28, ph2 = rng() * 6.28;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const nx = x / (w * 0.5 || 1), nz = z / (d * 0.5 || 1);
    const edge = Math.max(0, (nx * nx + nz * nz - 0.55) * 0.35);
    const wave = Math.sin(x * 3.1 + ph1) * Math.cos(z * 2.7 + ph2) * th * 0.24 + Math.sin((x + z) * 5.2 + ph1) * th * 0.08;
    p.setY(i, y > 0 ? Math.max(0, y + wave - edge * th) : y - edge * th * 0.6);
  }
  geo.computeVertexNormals();
  c.add('snow', geo, { pos, rot, color: 0xc8daf0, topColor: 0xf7fbff });
}
function addIcicles(c, p0, p1, count = 9, maxLen = 0.18, seed = 1) {
  const rng = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.25 + rng() * 0.5) / count;
    const x = lerp(p0[0], p1[0], t), y = lerp(p0[1], p1[1], t), z = lerp(p0[2], p1[2], t);
    const len = maxLen * (0.45 + rng() * 0.65);
    c.cone('painted', 0.013 + rng() * 0.01, len, 5, {
      pos: [x, y - len * 0.45, z], rot: [Math.PI, 0, (rng() - 0.5) * 0.08],
      color: 0xbfe0f5, topColor: 0xffffff,
    });
  }
}
function sagPt(p0, p1, t, sag) {
  return [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t) - Math.sin(t * Math.PI) * sag, lerp(p0[2], p1[2], t)];
}
function addMarigolds(c, p0, p1, sag = 0.16, count = 9, seed = 7) {
  const rng = mulberry32(seed);
  const pts = [];
  for (let i = 0; i <= 8; i++) pts.push(sagPt(p0, p1, i / 8, sag));
  c.tube('painted', pts, 0.008, 12, 5, { color: 0x2f5e24 });
  for (let i = 0; i < count; i++) {
    const [x, y, z] = sagPt(p0, p1, (i + 0.5) / count, sag);
    const orange = i % 2 === 0;
    const geo = new THREE.IcosahedronGeometry(0.038 + rng() * 0.008, 1);
    const pp = geo.attributes.position;
    for (let k = 0; k < pp.count; k++) {
      const s = 0.85 + rng() * 0.3;
      pp.setXYZ(k, pp.getX(k) * s, pp.getY(k) * s, pp.getZ(k) * s);
    }
    geo.computeVertexNormals();
    c.add('painted', geo, {
      pos: [x, y - 0.012, z], color: orange ? 0xff7700 : 0xffbe0b, topColor: orange ? 0xffaa2b : 0xffe45e,
    });
  }
}
function addBulbString(c, p0, p1, sag = 0.14, count = 8, palette = [0, 1, 2, 3, 4, 5]) {
  const pts = [];
  for (let i = 0; i <= 8; i++) pts.push(sagPt(p0, p1, i / 8, sag));
  c.tube('painted', pts, 0.007, 12, 5, { color: 0x1e2226 });
  for (let i = 0; i < count; i++) {
    const [x, y, z] = sagPt(p0, p1, (i + 0.5) / count, sag);
    c.cyl('painted', 0.012, 0.014, 0.022, 6, { pos: [x, y - 0.012, z], color: 0x22252a });
    c.sphere('glow', 0.026, 7, 5, {
      pos: [x, y - 0.036, z], scale: [0.88, 1.22, 0.88], glowIndex: palette[i % palette.length],
    });
  }
}
function addLantern(c, pos, r = 0.13, glowIdx = 0) {
  const [x, y, z] = pos;
  c.cyl('metal', r * 0.55, r * 0.8, r * 0.5, 8, { pos: [x, y + r * 0.75, z], color: 0x3a2c1c });
  c.sphere('glow', r, 9, 7, { pos: [x, y, z], scale: [1, 1.18, 1], glowIndex: glowIdx });
  c.cyl('metal', r * 0.18, r * 0.3, r * 0.45, 7, { pos: [x, y - r * 1.15, z], color: 0xd99b26 });
  c.torus('metal', r * 0.78, r * 0.08, 6, 12, { pos: [x, y, z], rot: [Math.PI / 2, 0, 0], color: 0x4a3826 });
}
function addKettle(c, pos, s = 1, rotY = 0.3, bodyColor = 0x8a8f96) {
  const g = new PartCollector();
  g.lathe('metal', [[0, 0], [0.11, 0], [0.14, 0.04], [0.142, 0.11], [0.1, 0.19], [0.075, 0.23], [0.09, 0.25], [0.07, 0.25], [0.07, 0.22]], 14, { color: bodyColor, topColor: 0xc9d2da });
  g.lathe('metal', [[0, 0.295], [0.02, 0.288], [0.058, 0.26], [0.08, 0.244], [0, 0.244]], 12, { color: bodyColor, topColor: 0xdbe3ec });
  g.tube('metal', [[0.11, 0.08, 0], [0.17, 0.13, 0], [0.195, 0.2, 0]], 0.016, 8, 7, { color: bodyColor });
  g.tube('metal', [[-0.085, 0.22, 0], [-0.09, 0.33, 0], [0, 0.36, 0], [0.09, 0.33, 0], [0.085, 0.22, 0]], 0.011, 12, 6, { color: 0x2c2f34 });
  pushSub(c, g, pos, rotY, s);
}
function addStove(c, pos, rotY = 0) {
  const g = new PartCollector();
  g.rbox('metal', 0.42, 0.2, 0.36, 0.02, { pos: [0, 0.1, 0], color: 0x33373d });
  g.rbox('metal', 0.34, 0.03, 0.28, 0.01, { pos: [0, 0.215, 0], color: 0x24272c });
  g.cyl('glow', 0.09, 0.09, 0.015, 12, { pos: [0, 0.235, 0], glowIndex: 8 });
  g.cyl('metal', 0.02, 0.02, 0.05, 8, { pos: [0.12, 0.16, 0.19], rot: [0.5, 0, 0], color: 0xd4a438 });
  pushSub(c, g, pos, rotY, 1);
}
function addStool(c, pos, rotY = 0, seatColor = 0x7a4a26) {
  const g = new PartCollector();
  g.cyl('painted', 0.17, 0.17, 0.045, 10, { pos: [0, 0.46, 0], color: seatColor, topColor: 0x9c6034 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    g.beam('metal', [Math.cos(a) * 0.13, 0.44, Math.sin(a) * 0.13], [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], 0.018, 7, { color: 0x555c64 });
  }
  pushSub(c, g, pos, rotY, 1);
}
// Organic low shovelled snow heap (open bottom, uneven outline, crusty relief, feathered skirt into ground, ~98 tris vs 108 old sphere).
function snowMound(c, x, z, r) {
  const seed = Math.abs(Math.round(x * 73.1 + z * 131.7 + r * 37.3)) + 11;
  const rng = mulberry32(seed);
  const seg = 14, rings = 4;
  const ph1 = rng() * 6.283, ph2 = rng() * 6.283, ph3 = rng() * 6.283, yaw = rng() * 6.283;
  const ex = 1.15 + rng() * 0.30, ez = 0.85 + rng() * 0.25;
  const peakX = (rng() - 0.5) * r * 0.28, peakZ = (rng() - 0.5) * r * 0.24;
  const hMax = Math.min(0.24, Math.max(0.13, r * 0.19));
  const rimPts = (ring, i) => {
    const a = (i / seg) * 6.2831853;
    const outline = 1.0 + 0.22 * Math.sin(a * 2 + ph1) + 0.13 * Math.cos(a * 3 + ph2) + 0.08 * Math.sin(a * 5 + ph3);
    const t = ring / rings; // 0=center, 1=outer skirt buried slightly below y=0
    const rad = r * outline * t;
    const lx = Math.cos(a) * rad * ex + peakX * (1 - t);
    const lz = Math.sin(a) * rad * ez + peakZ * (1 - t);
    // Soft bell profile with slight shovelled ridge lumpiness, flattening gracefully to a soft skirt at the ground
    const lump = (Math.sin(lx * 3.1 + ph2) * Math.cos(lz * 2.9 + ph1) * 0.18 + Math.sin((lx + lz) * 5.7 + ph3) * 0.08) * (1 - t * t);
    const prof = Math.pow(Math.max(0, 1 - t * t), 1.45);
    const y = t >= 1 ? -0.028 : Math.max(-0.025, hMax * (prof + lump) - 0.015 * t * t);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    return [lx * cy - lz * sy, y, lx * sy + lz * cy, t];
  };
  const pos = [], uvs = [], col = [];
  const cLo = new THREE.Color(0xc9ced6), cHi = new THREE.Color(0xedf0f4), tmp = new THREE.Color();
  const pushV = (p) => {
    pos.push(p[0], p[1], p[2]);
    uvs.push(p[0] * 0.5, p[2] * 0.5);
    const k = THREE.MathUtils.clamp((p[1] + 0.02) / (hMax + 0.02), 0, 1);
    tmp.copy(cLo).lerp(cHi, Math.pow(k, 0.72));
    col.push(tmp.r, tmp.g, tmp.b);
  };
  const center = [peakX * Math.cos(yaw) - peakZ * Math.sin(yaw), hMax * (1.0 + 0.10 * Math.sin(ph1 + ph2)), peakX * Math.sin(yaw) + peakZ * Math.cos(yaw), 0];
  for (let i = 0; i < seg; i++) {
    const p1 = rimPts(1, i), p2 = rimPts(1, (i + 1) % seg);
    pushV(center); pushV(p2); pushV(p1);
  }
  for (let rg = 1; rg < rings; rg++) {
    for (let i = 0; i < seg; i++) {
      const a0 = rimPts(rg, i), a1 = rimPts(rg, (i + 1) % seg);
      const b0 = rimPts(rg + 1, i), b1 = rimPts(rg + 1, (i + 1) % seg);
      pushV(a0); pushV(a1); pushV(b0);
      pushV(a1); pushV(b1); pushV(b0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  // Blend outer skirt normals smoothly toward UP so the snow edge melts softly into the ground without a dark lens seam
  const N = g.attributes.normal, P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const t = THREE.MathUtils.clamp(Math.hypot(P.getX(i), P.getZ(i)) / Math.max(0.1, r * 1.1), 0, 1);
    const upK = 0.25 + 0.68 * t * t;
    let nx = N.getX(i) * (1 - upK), ny = N.getY(i) * (1 - upK) + upK, nz = N.getZ(i) * (1 - upK);
    const l = Math.hypot(nx, ny, nz) || 1;
    N.setXYZ(i, nx / l, ny / l, nz / l);
  }
  g.translate(x, 0, z);
  c.buckets.snow.push(g);
}

// ---------------------------------------------------------------------------
// Garba ground
// ---------------------------------------------------------------------------
function buildGarba(R) {
  const c = new PartCollector();
  const lights = [];
  const rng = mulberry32(77);
  const bright = [0xe63b2e, 0xff9d2e, 0xffd23e, 0x2eab66, 0x2e8de6, 0xc44dd8];

  // Round concrete/paver dance floor now lives flush in world.js (wet in rain, snowy only in winter);
  // keep the mandap plinth grounded flush at y=0 and perimeter snow mounds for winter.
  c.cyl('painted', 5.35, 5.65, 0.18, 32, { pos: [0, 0.09, 0], color: 0x8f4d31, topColor: 0xa65f3d });
  c.add('sign', new THREE.CircleGeometry(4.9, 32), {
    pos: [0, 0.182, 0], rot: [-Math.PI / 2, 0, 0], uvRect: R.rangoli,
  });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng() * 0.2;
    snowMound(c, Math.cos(a) * 16.4, Math.sin(a) * 16.4, 0.85 + rng() * 0.35);
  }

  // Central octagonal mandap
  c.cyl('painted', 3.4, 3.6, 0.45, 8, { pos: [0, 0.35, 0], rot: [0, Math.PI / 8, 0], color: 0x8c2b1d, topColor: 0xa83a24 });
  c.cyl('painted', 3.35, 3.35, 0.06, 8, { pos: [0, 0.6, 0], rot: [0, Math.PI / 8, 0], color: 0xc0452b });
  c.rbox('painted', 1.6, 0.22, 0.7, 0.05, { pos: [0, 0.22, 3.6], color: 0x7a4a26 }, 2);
  c.rbox('painted', 1.6, 0.22, 0.7, 0.05, { pos: [0, 0.22, -3.6], color: 0x7a4a26 }, 2);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i / 8) * Math.PI * 2;
    const x = Math.cos(a) * 2.9, z = Math.sin(a) * 2.9;
    c.cyl('painted', 0.09, 0.11, 2.5, 10, { pos: [x, 1.88, z], color: 0x6e3f1d, topColor: 0x8a5527 });
    c.cyl('metal', 0.13, 0.13, 0.09, 10, { pos: [x, 0.85, z], color: 0xd99b26 });
    c.rbox('painted', 0.3, 0.16, 0.3, 0.03, { pos: [x, 3.2, z], rot: [0, -a, 0], color: 0xd99b26 }, 1);
  }
  c.cone('painted', 4.15, 1.7, 8, { pos: [0, 3.95, 0], rot: [0, Math.PI / 8, 0], color: 0xc23a1e, topColor: 0xf4691e });
  c.cone('snow', 1.7, 0.85, 8, { pos: [0, 4.55, 0], rot: [0, Math.PI / 8, 0], color: 0xe2eefb, topColor: 0xffffff });
  c.lathe('metal', [[0, 0], [0.14, 0.02], [0.17, 0.16], [0.1, 0.3], [0.03, 0.42], [0, 0.5]], 12, { pos: [0, 4.8, 0], color: 0xe6ad35, topColor: 0xffd56a });
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    c.add('painted', new THREE.IcosahedronGeometry(0.09, 0), {
      pos: [Math.cos(a) * 4.0, 3.16, Math.sin(a) * 4.0],
      color: i % 2 ? 0xffbe0b : 0xff7700, topColor: i % 2 ? 0xffe45e : 0xffaa2b,
    });
  }
  for (let i = 0; i < 8; i++) {
    const a0 = Math.PI / 8 + (i / 8) * Math.PI * 2, a1 = Math.PI / 8 + ((i + 1) / 8) * Math.PI * 2;
    addMarigolds(c, [Math.cos(a0) * 2.9, 3.05, Math.sin(a0) * 2.9], [Math.cos(a1) * 2.9, 3.05, Math.sin(a1) * 2.9], 0.32, 7, 100 + i);
  }
  // Great garbo pot + diya lamps
  c.lathe('painted', [
    [0, 0], [0.34, 0], [0.52, 0.1], [0.58, 0.34], [0.5, 0.62], [0.38, 0.82], [0.42, 0.92], [0.3, 0.95], [0.28, 0.8],
  ], 18, { pos: [0, 0.63, 0], color: 0xa04a28, topColor: 0xbd6238 });
  c.torus('painted', 0.55, 0.035, 7, 20, { pos: [0, 1.28, 0], rot: [Math.PI / 2, 0, 0], color: 0xff9d2e });
  c.torus('painted', 0.47, 0.03, 7, 18, { pos: [0, 1.02, 0], rot: [Math.PI / 2, 0, 0], color: 0xffd23e });
  c.cyl('painted', 0.3, 0.3, 0.04, 14, { pos: [0, 1.52, 0], color: 0x2e1c10 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    c.sphere('glow', 0.035, 7, 5, { pos: [Math.cos(a) * 0.54, 1.18, Math.sin(a) * 0.54], glowIndex: 0 });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    const x = Math.cos(a) * 1.5, z = Math.sin(a) * 1.5;
    c.lathe('metal', [[0, 0], [0.09, 0.01], [0.11, 0.05], [0.09, 0.055]], 10, { pos: [x, 0.63, z], color: 0xb8862e });
    c.cone('glow', 0.022, 0.07, 6, { pos: [x, 0.72, z], glowIndex: 8 });
  }
  lights.push({ pos: [0, 2.2, 0], color: 0xffb84d });

  // Perimeter poles, pennants, bulb + marigold strings
  const poleTops = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const x = Math.cos(a) * 15.6, z = Math.sin(a) * 15.6;
    const col = bright[i % bright.length];
    c.cyl('painted', 0.055, 0.075, 4.7, 9, { pos: [x, 2.35, z], color: col, topColor: 0xd8d8d8 });
    c.sphere('painted', 0.09, 8, 6, { pos: [x, 4.78, z], color: 0xffd23e });
    poleTops.push([x, 4.35, z]);
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.24); shape.lineTo(1.15, 0.06); shape.lineTo(0, 0.36); shape.closePath();
    const tx = -Math.sin(a), tz = Math.cos(a);
    c.extrude('painted', shape, 0.03, 0.006, {
      pos: [x + tx * 0.05, 4.32, z + tz * 0.05], rot: [0, yawForDir(tx, tz), 0], color: bright[(i + 2) % bright.length],
    });
    c.beam('painted', [x, 3.4, z], [x * 1.06, 0.15, z * 1.06], 0.012, 5, { color: 0x4a3a28 });
  }
  for (let i = 0; i < 12; i++) {
    const p0 = poleTops[i], p1 = poleTops[(i + 1) % 12];
    if (i % 2 === 0) addBulbString(c, p0, p1, 0.55, 9);
    else addMarigolds(c, p0, p1, 0.5, 10, 300 + i);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tp = poleTops[(i * 3) % 12];
    addBulbString(c, [Math.cos(a) * 4.0, 3.3, Math.sin(a) * 4.0], [tp[0], 4.3, tp[2]], 0.5, 9);
  }

  // Stage at back (-Z)
  c.rbox('painted', 9, 0.8, 3.6, 0.04, { pos: [0, 0.4, -12.8], color: 0x175e54 }, 2);
  c.rbox('painted', 9.1, 0.1, 3.7, 0.03, { pos: [0, 0.83, -12.8], color: 0x7a4a26 }, 2);
  c.rbox('painted', 8.6, 2.3, 0.14, 0.03, { pos: [0, 2.0, -14.45], color: 0x14457e }, 2);
  c.signPlane(8.2, 1.95, R.stage, { pos: [0, 2.0, -14.37] });
  for (const sx of [-1, 1]) {
    c.cyl('painted', 0.07, 0.09, 3.1, 9, { pos: [sx * 4.4, 1.9, -14.3], color: 0x6e3f1d });
    c.cyl('painted', 0.07, 0.09, 2.7, 9, { pos: [sx * 4.4, 1.7, -11.3], color: 0x6e3f1d });
  }
  for (let i = 0; i < 5; i++) {
    c.rbox('painted', 1.85, 0.05, 4.1, 0.02, {
      pos: [-3.7 + i * 1.85, 3.28, -12.85], rot: [-0.16, 0, 0], color: i % 2 ? 0xf4691e : 0xc23a1e,
    }, 1);
  }
  addSnowPillow(c, 8.6, 3.4, 0.14, [0, 3.36, -12.8], [-0.16, 0, 0], 55);
  addIcicles(c, [-4.4, 3.2, -10.9], [4.4, 3.2, -10.9], 14, 0.18, 61);
  c.signPlane(8.4, 0.62, R.banner, { pos: [0, 0.48, -10.98] });
  const dhol = new PartCollector();
  dhol.lathe('painted', [[0, -0.55], [0.3, -0.52], [0.37, -0.2], [0.38, 0.2], [0.3, 0.52], [0, 0.55]], 14, { rot: [0, 0, Math.PI / 2], color: 0x9e2b1d, topColor: 0xc0452b });
  dhol.cyl('painted', 0.31, 0.31, 0.03, 14, { pos: [-0.56, 0, 0], rot: [0, 0, Math.PI / 2], color: 0xf0e2c4 });
  dhol.cyl('painted', 0.31, 0.31, 0.03, 14, { pos: [0.56, 0, 0], rot: [0, 0, Math.PI / 2], color: 0xf0e2c4 });
  for (const ex of [-0.5, 0.5]) dhol.torus('painted', 0.32, 0.02, 6, 16, { pos: [ex, 0, 0], rot: [0, Math.PI / 2, 0], color: 0x8a6a3a });
  pushSub(c, dhol, [-2.6, 1.55, -12.6], 0.2, 1);
  c.rbox('painted', 0.9, 0.75, 0.5, 0.03, { pos: [-2.6, 1.15, -12.6], color: 0x4a3220 }, 1);
  for (const sx of [-1, 1]) {
    for (let lvl = 0; lvl < 2; lvl++) {
      const y = 1.25 + lvl * 0.78;
      c.rbox('painted', 0.85, 0.72, 0.6, 0.04, { pos: [sx * 3.9, y, -12.9], color: 0x22262b }, 2);
      c.cyl('painted', 0.26, 0.3, 0.08, 14, { pos: [sx * 3.9, y, -12.56], rot: [Math.PI / 2, 0, 0], color: 0x3c424a });
      c.cyl('painted', 0.12, 0.16, 0.1, 12, { pos: [sx * 3.9, y, -12.54], rot: [Math.PI / 2, 0, 0], color: 0x59616b });
    }
    c.rbox('snow', 0.8, 0.06, 0.55, 0.02, { pos: [sx * 3.9, 2.05, -12.9], color: 0xe8f1fa }, 1);
  }
  c.cyl('metal', 0.02, 0.02, 1.5, 7, { pos: [0.4, 1.6, -11.9], rot: [0.18, 0, 0], color: 0x9aa4ae });
  c.sphere('metal', 0.055, 8, 6, { pos: [0.4, 2.38, -11.78], color: 0x2c2f34 });
  for (const sx of [-1, 1]) {
    c.cyl('painted', 0.035, 0.045, 2.6, 7, { pos: [sx * 5.2, 1.3, -11.2], color: 0x6e3f1d });
    addLantern(c, [sx * 5.2, 2.5, -11.2], 0.16, 4);
    lights.push({ pos: [sx * 5.2, 2.5, -11.2], color: 0xffa63e });
  }
  c.rbox('painted', 0.9, 0.5, 0.6, 0.03, { pos: [2.2, 1.13, -13.6], rot: [0, 0.3, 0], color: 0x7a551f }, 1);
  c.rbox('painted', 0.7, 0.4, 0.5, 0.03, { pos: [2.3, 1.58, -13.6], rot: [0, -0.15, 0], color: 0x8c2b1d }, 1);
  c.torus('painted', 0.3, 0.045, 6, 14, { pos: [-1.4, 0.93, -11.6], rot: [Math.PI / 2, 0, 0], color: 0x22252a });
  c.torus('painted', 0.22, 0.04, 6, 12, { pos: [-1.4, 0.99, -11.6], rot: [Math.PI / 2, 0, 0], color: 0x22252a });
  snowMound(c, -6.1, -10.7, 0.95); snowMound(c, 6.2, -10.5, 0.95);
  lights.push({ pos: [0, 3.0, -12.4], color: 0xffc46b });
  return { merged: c.merge(), lights, steamEmitters: [], flicker: 0.35, signNight: 0.45 };
}
// ---------------------------------------------------------------------------
// Toranagate: spans a 16 m road along Z. Clear width 11.8 m, clear height 5.7 m.
// ---------------------------------------------------------------------------
function buildToranagate(R) {
  const c = new PartCollector();
  const lights = [];
  for (const sx of [-1, 1]) {
    const x = sx * 7.05;
    c.rbox('painted', 3.0, 0.55, 3.0, 0.06, { pos: [x, 0.28, 0], color: 0xa89880 }, 2);
    c.rbox('painted', 2.3, 4.9, 2.3, 0.07, { pos: [x, 3.0, 0], color: 0xd3c3a5, topColor: 0xe2d4b8 }, 2);
    for (let i = 0; i < 4; i++) {
      c.rbox('painted', 2.55, 0.22, 2.55, 0.05, { pos: [x, 1.7 + i * 1.15, 0], color: i % 2 ? 0x1f7a6d : 0xb85c2e }, 1);
    }
    for (const cxo of [-1, 1]) for (const czo of [-1, 1]) {
      c.cyl('painted', 0.17, 0.2, 4.9, 8, { pos: [x + cxo * 1.08, 3.0, czo * 1.08], color: 0xbfae8e });
    }
    for (const fz of [-1, 1]) {
      c.rbox('painted', 1.15, 2.2, 0.1, 0.04, { pos: [x, 2.9, fz * 1.16], color: 0x5b4632 }, 1);
      c.signPlane(1.0, 1.9, fz > 0 ? R.panelL : R.panelR, { pos: [x, 2.9, fz * 1.22], rot: fz > 0 ? [0, 0, 0] : [0, Math.PI, 0] });
    }
    c.rbox('glow', 0.06, 0.7, 0.16, 0.02, { pos: [x - sx * 1.17, 3.2, 0], glowIndex: 12 }, 1);
    c.rbox('painted', 2.9, 0.4, 2.9, 0.06, { pos: [x, 5.65, 0], color: 0xb85c2e }, 2);
    addSnowPillow(c, 2.9, 2.9, 0.16, [x, 5.92, 0], [0, 0, 0], sx > 0 ? 21 : 22);
    for (const cxo of [-1, 1]) for (const czo of [-1, 1]) {
      c.cyl('painted', 0.09, 0.11, 1.0, 8, { pos: [x + cxo * 0.75, 6.45, czo * 0.75], color: 0x1f7a6d });
    }
    c.rbox('painted', 1.9, 0.18, 1.9, 0.04, { pos: [x, 6.0, 0], color: 0xd3c3a5 }, 1);
    c.lathe('painted', [[0, 0], [0.95, 0], [1.0, 0.18], [0.72, 0.62], [0.38, 0.95], [0.16, 1.2], [0, 1.32]], 12, { pos: [x, 6.95, 0], rot: [0, Math.PI / 4, 0], color: 0x1f7a6d, topColor: 0x2a9d8f });
    c.sphere('metal', 0.11, 8, 6, { pos: [x, 8.42, 0], color: 0xe6ad35 });
    c.cone('metal', 0.05, 0.3, 7, { pos: [x, 8.62, 0], color: 0xe6ad35 });
    // Low carved sandstone side wall extending outward: damp base course, coursed ashlar blocks, recessed relief panel, weathered coping cap & drip stains
    const wx = sx * 10.6;
    const stone = [0xb6a382, 0xa89574, 0x9c8a6a, 0xae9c7d];
    // Darker damp splash plinth sitting solidly at y=0
    c.box('painted', 4.95, 0.24, 0.62, { pos: [wx, 0.12, 0], color: 0x6f6556 });
    // Two staggered courses of ashlar sandstone blocks with subtle joint reveals & colour shift
    for (let row = 0; row < 2; row++) {
      const yR = 0.40 + row * 0.30;
      const nB = 5;
      const bw = 4.55 / nB;
      for (let b = 0; b < nB; b++) {
        const bx = wx - 2.275 + (b + 0.5) * bw + (row ? (b % 2 ? 0.06 : -0.06) : 0);
        const bc = shadeHex(stone[(b + row * 2 + (sx > 0 ? 1 : 0)) % stone.length], 0.90 + rng2(b * 13 + row * 7 + sx * 3) * 0.18);
        c.box('painted', bw - 0.035, 0.275, 0.54, { pos: [bx, yR, 0], color: bc });
      }
    }
    // Dark mortar backing core so ashlar seams read crisp without see-through gaps
    c.box('painted', 4.65, 0.72, 0.46, { pos: [wx, 0.58, 0], color: 0x5c5142 });
    // Carved recessed relief panels with diamond sandstone boss on BOTH faces
    for (const fz of [-1, 1]) {
      for (const pxOff of [-1.2, 0.0, 1.2]) {
        c.box('painted', 0.88, 0.44, 0.05, { pos: [wx + pxOff, 0.56, fz * 0.27], color: 0x827259 });
        c.box('painted', 0.76, 0.32, 0.04, { pos: [wx + pxOff, 0.56, fz * 0.285], color: 0x9e8c6e });
        c.box('painted', 0.19, 0.19, 0.05, { pos: [wx + pxOff, 0.56, fz * 0.305], rot: [0, 0, Math.PI / 4], color: 0xc2b090 });
      }
      // Subtle rainwater drip stains directly under the coping overhang
      for (const dx of [-1.6, -0.45, 0.75, 1.75]) {
        c.box('painted', 0.22, 0.22 + rng2(dx * 11 + fz) * 0.16, 0.02, { pos: [wx + dx, 0.82, fz * 0.275], color: 0x6e604c });
      }
    }
    // Molded overhanging sandstone coping cap + shadow lip underneath
    c.box('painted', 4.92, 0.06, 0.62, { pos: [wx, 0.94, 0], color: 0x5e5242 });
    c.box('painted', 5.02, 0.13, 0.70, { pos: [wx, 1.03, 0], color: 0xc2b092 });
    // Carved end pier with base plinth, recessed vertical band & stepped cap
    const ex = sx * 12.9;
    c.box('painted', 0.86, 0.26, 0.86, { pos: [ex, 0.13, 0], color: 0x6f6556 });
    c.box('painted', 0.72, 1.24, 0.72, { pos: [ex, 0.82, 0], color: 0xa2542b });
    c.box('painted', 0.82, 0.12, 0.82, { pos: [ex, 1.48, 0], color: 0xc2b092 });
    c.box('painted', 0.58, 0.10, 0.58, { pos: [ex, 1.59, 0], color: 0x9c8a6a });
    c.sphere('metal', 0.09, 7, 5, { pos: [ex, 1.71, 0], color: 0xc9962c });
    addSnowPillow(c, 4.9, 0.62, 0.14, [wx, 1.14, 0], [0, 0, 0], sx > 0 ? 31 : 32);
    snowMound(c, x + sx * 1.2, 1.9, 0.8);
  }
  // Main carved beam spanning the road (underside at y = 5.7)
  c.rbox('painted', 16.6, 1.6, 1.7, 0.08, { pos: [0, 6.5, 0], color: 0x14584f, topColor: 0x1f7a6d }, 2);
  c.rbox('painted', 16.8, 0.22, 1.9, 0.05, { pos: [0, 5.82, 0], color: 0xd99b26 }, 1);
  c.rbox('painted', 16.8, 0.22, 1.9, 0.05, { pos: [0, 7.18, 0], color: 0xd99b26 }, 1);
  for (const fz of [-1, 1]) {
    c.signPlane(9.5, 1.3, R.main, { pos: [0, 6.5, fz * 0.87], rot: fz > 0 ? [0, 0, 0] : [0, Math.PI, 0] });
  }
  // Merlon crest along beam top + central stepped shikhara
  for (let i = 0; i < 13; i++) {
    const x = -7.8 + i * 1.3;
    if (Math.abs(x) < 1.3) continue;
    c.rbox('painted', 0.55, 0.5, 1.5, 0.18, { pos: [x, 7.55, 0], color: 0xb85c2e }, 1);
  }
  addSnowPillow(c, 16.4, 1.75, 0.15, [0, 7.36, 0], [0, 0, 0], 41);
  // Central carved sandstone shikhara crest: stepped cornice mouldings, ratha vertical ribs, recessed chaitya arch relief, weather stains & corner urns
  const crest = [[3.55, 0.54, 1.62, 0x9e8c6e], [2.85, 0.50, 1.52, 0xa89574], [2.16, 0.48, 1.42, 0x9c896a], [1.46, 0.44, 1.28, 0xb09e7e], [0.82, 0.38, 1.08, 0xa29070]];
  let cy = 7.3;
  crest.forEach(([w, h, d, col], idx) => {
    // Dark recessed shadow reveal beneath each cornice tier
    c.box('painted', w + 0.04, 0.06, d + 0.04, { pos: [0, cy + 0.03, 0], color: 0x5c5040 });
    // Main tier body
    c.box('painted', w, h - 0.10, d, { pos: [0, cy + 0.06 + (h - 0.10) / 2, 0], color: col });
    // Overhanging beveled stone cornice lip
    c.box('painted', w + 0.22, 0.085, d + 0.22, { pos: [0, cy + h - 0.04, 0], color: shadeHex(col, 1.12) });
    // Vertical carved ratha pilaster projections + dark weather stain grooves on front & back
    const nRib = idx < 2 ? 5 : idx < 4 ? 3 : 1;
    for (const fz of [-1, 1]) {
      for (let r = 0; r < nRib; r++) {
        const rx = nRib === 1 ? 0 : (r / (nRib - 1) - 0.5) * (w - 0.55);
        c.box('painted', 0.22, h - 0.14, 0.10, { pos: [rx, cy + h * 0.46, fz * (d / 2 + 0.035)], color: shadeHex(col, 1.08) });
        if (r < nRib - 1) {
          const sx2 = rx + (w - 0.55) / (nRib - 1) * 0.5;
          // Recessed carved panel / dark rainwater streak between ribs
          c.box('painted', 0.16, h - 0.20, 0.04, { pos: [sx2, cy + h * 0.45, fz * (d / 2 + 0.01)], color: 0x6b5d49 });
        }
      }
      // Subtle sandstone dentil beads under cornice of lower 3 tiers
      if (idx < 3) {
        const nd = Math.round(w / 0.36);
        for (let dt = 0; dt < nd; dt++) {
          const dx = (dt / Math.max(1, nd - 1) - 0.5) * (w - 0.24);
          c.box('painted', 0.10, 0.07, 0.07, { pos: [dx, cy + h - 0.10, fz * (d / 2 + 0.07)], color: 0x7d6c53 });
        }
      }
    }
    // Corner miniature carved urn finials on bottom two tiers
    if (idx === 0 || idx === 1) {
      for (const ex2 of [-1, 1]) {
        const ux = ex2 * (w / 2 + 0.02);
        c.cyl('painted', 0.11, 0.14, 0.18, 7, { pos: [ux, cy + h + 0.09, 0], color: 0x8a795e });
        c.sphere('painted', 0.08, 7, 5, { pos: [ux, cy + h + 0.22, 0], color: 0x9e8c6e });
      }
    }
    cy += h;
  });
  // Central arched chaitya/kudu carved relief niche on front & back of lower crest
  for (const fz of [-1, 1]) {
    c.torus('painted', 0.42, 0.09, 6, 14, { pos: [0, 8.15, fz * 0.80], color: 0xbda98a });
    c.cyl('painted', 0.34, 0.34, 0.08, 12, { pos: [0, 8.15, fz * 0.77], rot: [Math.PI / 2, 0, 0], color: 0x4b3f32 });
    c.sphere('metal', 0.11, 7, 5, { pos: [0, 8.15, fz * 0.81], color: 0xc9962c });
  }
  c.cyl('painted', 0.24, 0.34, 0.16, 10, { pos: [0, cy + 0.08, 0], color: 0x8c7b60 });
  c.sphere('metal', 0.14, 8, 6, { pos: [0, cy + 0.24, 0], color: 0xdca530 });
  c.cone('metal', 0.06, 0.40, 7, { pos: [0, cy + 0.50, 0], color: 0xdca530 });
  addSnowPillow(c, 3.45, 1.55, 0.12, [0, 7.9, 0], [0, 0, 0], 42);
  // Hanging lamps under the beam + icicles along its front lip
  for (const lx of [-4.2, 0, 4.2]) {
    c.cyl('metal', 0.015, 0.015, 0.5, 6, { pos: [lx, 5.45, 0], color: 0x2c2f34 });
    addLantern(c, [lx, 5.05, 0], 0.17, 410 === 410 ? 0 : 0);
    lights.push({ pos: [lx, 5.05, 0], color: 0xffb84d });
  }
  addIcicles(c, [-8.0, 5.78, 0.92], [8.0, 5.78, 0.92], 26, 0.22, 51);
  addIcicles(c, [-8.0, 5.78, -0.92], [8.0, 5.78, -0.92], 18, 0.18, 52);
  // Marigold toran swags on both faces of the beam ends
  for (const fz of [-1, 1]) {
    addMarigolds(c, [-7.6, 5.55, fz * 0.98], [-5.4, 5.55, fz * 0.98], 0.22, 9, 60 + fz);
    addMarigolds(c, [5.4, 5.55, fz * 0.98], [7.6, 5.55, fz * 0.98], 0.22, 9, 70 + fz);
  }
  // Lantern posts at tower bases
  for (const sx of [-1, 1]) {
    const x = sx * 5.4;
    c.cyl('painted', 0.05, 0.07, 3.0, 8, { pos: [x, 1.5, 2.2], color: 0x33523f });
    addLantern(c, [x, 3.15, 2.2], 0.15, 4);
    lights.push({ pos: [x, 3.15, 2.2], color: 0xffa63e });
    snowMound(c, x + sx * 0.4, 2.6, 0.7);
  }
  return { merged: c.merge(), lights, steamEmitters: [], flicker: 0.12, signNight: 0.5 };
}
// ---------------------------------------------------------------------------
// Skating rink: 40 x 20 m rounded-rectangle ice, boards, glass, hut, floods
// ---------------------------------------------------------------------------
let _rinkIceMat = null;
function getRinkIceMat() {
  if (_rinkIceMat) return _rinkIceMat;
  // 2048x1024 (~1.95 cm/px on the 40x20 m sheet) so skate-blade cuts read as 1-2 cm thin scratches, not straw.
  const W = 2048, H = 1024, hw = RINK.hw - 0.06, hd = RINK.hd - 0.06;
  const toX = x => ((x + hw) / (hw * 2)) * W;
  const toY = z => ((z + hd) / (hd * 2)) * H;
  const sx = W / (hw * 2), sy = H / (hd * 2);
  const colC = document.createElement('canvas'); colC.width = W; colC.height = H;
  const ctx = colC.getContext('2d');
  const rghC = document.createElement('canvas'); rghC.width = W; rghC.height = H;
  const rtx = rghC.getContext('2d');
  // Glossy fresh-ice base (dark blue-slate colour, low roughness ~0.13 = canvas 34)
  ctx.fillStyle = '#9bb6c6'; ctx.fillRect(0, 0, W, H);
  rtx.fillStyle = 'rgb(34,34,34)'; rtx.fillRect(0, 0, W, H);
  const rawRng = mulberry32(42), rng = () => { const v = rawRng(); return v < 0 ? v + 1 : v; };
  // Broad cloudy frost variation under & across the sheet (dull patches vs shiny patches)
  for (let i = 0; i < 65; i++) {
    const cx = rng() * W, cy = rng() * H, rx = 100 + rng() * 280, ry = 60 + rng() * 180;
    const dull = rng() < 0.58;
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, rx);
    g.addColorStop(0, dull ? 'rgba(218,229,236,0.22)' : 'rgba(130,162,184,0.18)');
    g.addColorStop(1, 'rgba(180,200,214,0)');
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); ctx.translate(-cx, -cy);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const rg = rtx.createRadialGradient(cx, cy, 8, cx, cy, rx);
    const rv = dull ? Math.round(135 + rng() * 65) : Math.round(24 + rng() * 20);
    rg.addColorStop(0, `rgba(${rv},${rv},${rv},0.55)`);
    rg.addColorStop(1, `rgba(${rv},${rv},${rv},0)`);
    rtx.save(); rtx.translate(cx, cy); rtx.scale(1, ry / rx); rtx.translate(-cx, -cy);
    rtx.fillStyle = rg; rtx.beginPath(); rtx.arc(cx, cy, rx, 0, Math.PI * 2); rtx.fill();
    rtx.restore();
  }
  // Shiny Zamboni resurface lanes (subtle longitudinal glossy bands contrasting with worn dull zones)
  for (let lane = 0; lane < 5; lane++) {
    const ly = H * (0.14 + lane * 0.18);
    ctx.fillStyle = lane % 2 ? 'rgba(155,186,204,0.10)' : 'rgba(205,220,230,0.08)';
    ctx.fillRect(0, ly - 64, W, 128);
    rtx.fillStyle = lane % 2 ? 'rgba(26,26,26,0.28)' : 'rgba(60,60,60,0.18)';
    rtx.fillRect(0, ly - 60, W, 120);
  }
  // Painted regulation hockey markings UNDER the ice (goal lines, blue lines, red center line, creases, faceoff circles)
  ctx.save();
  for (const sgn of [-1, 1]) {
    const gx = toX(sgn * 17.2), gy = toY(0), cr = 1.85 * sx;
    ctx.fillStyle = 'rgba(72,146,204,0.52)';
    ctx.beginPath();
    ctx.arc(gx, gy, cr, sgn < 0 ? -Math.PI / 2 : Math.PI / 2, sgn < 0 ? Math.PI / 2 : -Math.PI / 2, false);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(182,58,52,0.72)'; ctx.lineWidth = 7; ctx.stroke();
  }
  ctx.fillStyle = 'rgba(182,58,52,0.70)';
  for (const sgn of [-1, 1]) ctx.fillRect(toX(sgn * 17.2) - 5, 0, 10, H);
  ctx.fillStyle = 'rgba(42,92,168,0.72)';
  for (const sgn of [-1, 1]) ctx.fillRect(toX(sgn * 6.8) - 9, 0, 18, H);
  const cx0 = toX(0);
  ctx.fillStyle = 'rgba(186,56,50,0.74)';
  ctx.fillRect(cx0 - 9, 0, 18, H);
  ctx.fillStyle = 'rgba(220,232,240,0.45)';
  for (let y = 28; y < H; y += 64) ctx.fillRect(cx0 - 4, y, 8, 28);
  ctx.strokeStyle = 'rgba(42,92,168,0.72)'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.ellipse(toX(0), toY(0), 3.1 * sx, 3.1 * sy, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(186,56,50,0.80)';
  ctx.beginPath(); ctx.ellipse(toX(0), toY(0), 0.28 * sx, 0.28 * sy, 0, 0, Math.PI * 2); ctx.fill();
  for (const sxn of [-1, 1]) for (const szn of [-1, 1]) {
    const fx = toX(sxn * 12.2), fy = toY(szn * 4.5);
    ctx.strokeStyle = 'rgba(182,58,52,0.68)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(fx, fy, 2.55 * sx, 2.55 * sy, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(182,58,52,0.78)';
    ctx.beginPath(); ctx.ellipse(fx, fy, 0.22 * sx, 0.22 * sy, 0, 0, Math.PI * 2); ctx.fill();
    for (const hs of [-1, 1]) ctx.fillRect(fx - 4, fy + hs * 2.55 * sy - (hs > 0 ? 0 : 14), 8, 14);
  }
  ctx.restore();
  // Translucent ice glaze over the painted lines so markings sit clearly UNDER the ice
  ctx.fillStyle = 'rgba(196,214,226,0.20)';
  ctx.fillRect(0, 0, W, H);
  // Worn dull skating oval, center circle & heavily chewed goal creases (high roughness = matte frost)
  const paintWear = (wx, wz, rxm, rzm, alpha, rVal) => {
    const cx = toX(wx), cy = toY(wz), rx = rxm * sx, ry = rzm * sy;
    const g = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
    g.addColorStop(0, `rgba(228,236,242,${alpha})`);
    g.addColorStop(1, 'rgba(228,236,242,0)');
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); ctx.translate(-cx, -cy);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const rg = rtx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
    rg.addColorStop(0, `rgba(${rVal},${rVal},${rVal},${Math.min(1, alpha * 2.6)})`);
    rg.addColorStop(1, `rgba(${rVal},${rVal},${rVal},0)`);
    rtx.save(); rtx.translate(cx, cy); rtx.scale(1, ry / rx); rtx.translate(-cx, -cy);
    rtx.fillStyle = rg; rtx.beginPath(); rtx.arc(cx, cy, rx, 0, Math.PI * 2); rtx.fill(); rtx.restore();
  };
  paintWear(0, 0, 4.4, 3.8, 0.22, 192);
  paintWear(-16.1, 0, 3.0, 3.4, 0.30, 212);
  paintWear(16.1, 0, 3.0, 3.4, 0.30, 212);
  ctx.save();
  ctx.strokeStyle = 'rgba(226,236,242,0.18)'; ctx.lineWidth = 150;
  ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.5, W * 0.33, H * 0.31, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  rtx.save();
  rtx.strokeStyle = 'rgba(176,176,176,0.52)'; rtx.lineWidth = 144;
  rtx.beginPath(); rtx.ellipse(W * 0.5, H * 0.5, W * 0.33, H * 0.31, 0, 0, Math.PI * 2); rtx.stroke();
  rtx.restore();
  // Thin, faint 1-2 cm skate-blade carve arcs (0.6-1.0 px at 2048x1024 = 1.2-2.0 cm)
  ctx.lineCap = 'round'; rtx.lineCap = 'round';
  for (let i = 0; i < 620; i++) {
    let x0, z0, dir, len, rad;
    if (i < 260) {
      const a = rng() * Math.PI * 2;
      const rx = (hw - 2.4) * (0.45 + rng() * 0.45), rz = (hd - 1.5) * (0.42 + rng() * 0.45);
      x0 = Math.cos(a) * rx; z0 = Math.sin(a) * rz;
      dir = Math.atan2(Math.cos(a) * rz, -Math.sin(a) * rx) + (rng() - 0.5) * 0.42;
      len = 2.2 + rng() * 5.0; rad = (rng() < 0.5 ? 1 : -1) * (0.14 + rng() * 0.28);
    } else if (i < 420) {
      const sgn = i % 2 ? 1 : -1;
      x0 = sgn * (11.2 + rng() * 6.4); z0 = (rng() - 0.5) * 9.5;
      dir = rng() * Math.PI * 2; len = 0.8 + rng() * 2.4; rad = (rng() - 0.5) * 0.45;
    } else {
      x0 = (rng() - 0.5) * 33; z0 = (rng() - 0.5) * 16.5;
      dir = rng() * Math.PI * 2; len = 1.2 + rng() * 3.4; rad = (rng() - 0.5) * 0.35;
    }
    const px = toX(x0), py = toY(z0);
    const xm = x0 + Math.cos(dir + rad * 0.5) * len * 0.5, zm = z0 + Math.sin(dir + rad * 0.5) * len * 0.5;
    const x1 = x0 + Math.cos(dir + rad) * len, z1 = z0 + Math.sin(dir + rad) * len;
    const crisp = rng() < 0.22;
    const aC = crisp ? (0.16 + rng() * 0.11) : (0.07 + rng() * 0.08);
    const lw = crisp ? (0.85 + rng() * 0.25) : (0.55 + rng() * 0.30);
    ctx.strokeStyle = crisp ? `rgba(232,242,248,${aC})` : `rgba(216,230,238,${aC})`;
    ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(toX(xm), toY(zm), toX(x1), toY(z1)); ctx.stroke();
    rtx.strokeStyle = crisp ? 'rgba(205,205,205,0.46)' : 'rgba(165,165,165,0.28)';
    rtx.lineWidth = lw * 1.25;
    rtx.beginPath(); rtx.moveTo(px, py); rtx.quadraticCurveTo(toX(xm), toY(zm), toX(x1), toY(z1)); rtx.stroke();
  }
  // A few broader feathered scraped hockey stops (creases, slot & faceoff zones)
  for (let i = 0; i < 28; i++) {
    const sgn = i < 20 ? (i % 2 ? 1 : -1) : 0;
    const x0 = sgn ? sgn * (10.5 + rng() * 6.5) : (rng() - 0.5) * 16;
    const z0 = sgn ? (rng() - 0.5) * 8.5 : (rng() - 0.5) * 10;
    const ang = rng() * Math.PI * 2, len = 0.65 + rng() * 1.15;
    const cx = toX(x0), cy = toY(z0), rx = len * sx * 0.55, ry = (0.12 + rng() * 0.14) * sy;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    g.addColorStop(0, 'rgba(232,240,246,0.22)');
    g.addColorStop(0.55, 'rgba(220,232,240,0.12)');
    g.addColorStop(1, 'rgba(220,232,240,0)');
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.scale(1, ry / rx);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const rg = rtx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    rg.addColorStop(0, 'rgba(225,225,225,0.58)');
    rg.addColorStop(1, 'rgba(225,225,225,0)');
    rtx.save(); rtx.translate(cx, cy); rtx.rotate(ang); rtx.scale(1, ry / rx);
    rtx.fillStyle = rg; rtx.beginPath(); rtx.arc(0, 0, rx, 0, Math.PI * 2); rtx.fill(); rtx.restore();
  }
  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4;
  const rgh = new THREE.CanvasTexture(rghC);
  rgh.flipY = false; rgh.anisotropy = 4;
  _rinkIceMat = new THREE.MeshStandardMaterial({
    map, roughnessMap: rgh, bumpMap: rgh, bumpScale: 0.0028,
    roughness: 1.0, metalness: 0.06, envMapIntensity: 1.45,
  });
  return _rinkIceMat;
}

function buildRinkIceGeo(hw, hd, r) {
  // Rounded-rectangle ice slab mapped [0..1]x[0..1] to the procedural hockey rink canvas texture
  const nx = 32, nz = 16;
  const cx = hw - r, cz = hd - r;
  const clampR = (x, z) => {
    const ax = Math.max(0, Math.abs(x) - cx), az = Math.max(0, Math.abs(z) - cz);
    const d = Math.hypot(ax, az);
    if (d > r && d > 1e-5) {
      const k = r / d;
      return [Math.sign(x) * (cx + ax * k), Math.sign(z) * (cz + az * k)];
    }
    return [x, z];
  };
  const pos = [], norm = [], uv = [];
  const pushV = (x, y, z, ny, nx2 = 0, nz2 = 0) => {
    pos.push(x, y, z); norm.push(nx2, ny, nz2); uv.push((x + hw) / (hw * 2), (z + hd) / (hd * 2));
  };
  for (let ix = 0; ix < nx; ix++) {
    const x0 = -hw + (ix / nx) * hw * 2, x1 = -hw + ((ix + 1) / nx) * hw * 2;
    for (let iz = 0; iz < nz; iz++) {
      const z0 = -hd + (iz / nz) * hd * 2, z1 = -hd + ((iz + 1) / nz) * hd * 2;
      const p00 = clampR(x0, z0), p10 = clampR(x1, z0), p11 = clampR(x1, z1), p01 = clampR(x0, z1);
      // slight micro-ripple normal on flat ice height for subtle grazing breakup
      const y = 0.10;
      pushV(p00[0], y, p00[1], 1); pushV(p01[0], y, p01[1], 1); pushV(p10[0], y, p10[1], 1);
      pushV(p10[0], y, p10[1], 1); pushV(p01[0], y, p01[1], 1); pushV(p11[0], y, p11[1], 1);
      const skirt = (a, b, sx, sz) => {
        pushV(a[0], 0, a[1], 0, sx, sz); pushV(b[0], 0, b[1], 0, sx, sz); pushV(a[0], y, a[1], 0, sx, sz);
        pushV(a[0], y, a[1], 0, sx, sz); pushV(b[0], 0, b[1], 0, sx, sz); pushV(b[0], y, b[1], 0, sx, sz);
      };
      if (iz === nz - 1) skirt(p01, p11, 0, 1);
      if (iz === 0) skirt(p10, p00, 0, -1);
      if (ix === nx - 1) skirt(p11, p10, 1, 0);
      if (ix === 0) skirt(p00, p01, -1, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
function buildSkating(R) {
  const c = new PartCollector();
  const lights = [];
  const steamEmitters = [];
  const { hw, hd } = RINK;

  // Textured hockey rink ice sheet: painted lines under ice, skate marks, dull/shiny roughnessMap (0 new shader programs)
  c.buckets.ice.push(buildRinkIceGeo(hw - 0.06, hd - 0.06, RINK.r));

  // Boards + yellow kick plate + glass + snow shavings piled along the inside base
  const pts = rinkSegs;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (isGateSeg(a, b)) continue;
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const yaw = yawForDir(dx, dz);
    c.rbox('painted', len + 0.04, 1.0, 0.07, 0.02, { pos: [mx, 0.58, mz], rot: [0, yaw, 0], color: 0xf2f0e8, topColor: 0xfaf8f2 }, 1);
    c.rbox('painted', len + 0.04, 0.16, 0.09, 0.02, { pos: [mx, 0.16, mz], rot: [0, yaw, 0], color: 0xf4c41c }, 1);
    c.rbox('painted', len + 0.04, 0.07, 0.11, 0.02, { pos: [mx, 1.11, mz], rot: [0, yaw, 0], color: 0xc23a1e }, 1);
    c.box('glass', len, 0.85, 0.02, { pos: [mx, 1.57, mz], rot: [0, yaw, 0], color: 0xd6edff });
    // Inward normal points toward rink center (0, 0)
    const nx = -dz / len, nz = dx / len;
    const outSgn = Math.sign(nx * mx + nz * mz) || 1;
    const inX = -nx * outSgn, inZ = -nz * outSgn;
    // Snow shavings swept up against the inside base of the yellow kick plate (heavier in the rounded corners)
    const inCorner = Math.abs(mx) > hw - RINK.r - 0.5 && Math.abs(mz) > hd - RINK.r - 0.5;
    const shD = inCorner ? 0.58 : 0.34 + 0.10 * (0.5 + 0.5 * Math.sin(i * 2.3));
    const shH = inCorner ? 0.15 : 0.08 + 0.04 * (0.5 + 0.5 * Math.cos(i * 1.9));
    addSnowPillow(c, len + 0.12, shD, shH, [mx + inX * (shD * 0.42), 0.10 + shH * 0.28, mz + inZ * (shD * 0.42)], [0, yaw, 0], 120 + i);
    // support post outside every segment end
    const out = 0.28;
    c.cyl('metal', 0.03, 0.03, 1.1, 6, { pos: [a[0] + nx * out * Math.sign(nx * a[0] + nz * a[1] || 1), 0.55, a[1] + nz * out * Math.sign(nx * a[0] + nz * a[1] || 1)], color: 0x7c8794 });
  }
  // Gate posts at the south opening
  for (const gx of [-1.2, 1.2]) {
    c.rbox('painted', 0.16, 1.15, 0.16, 0.03, { pos: [gx, 0.58, hd], color: 0xc23a1e }, 1);
    c.sphere('painted', 0.07, 7, 5, { pos: [gx, 1.22, hd], color: 0xf4c41c });
  }
  // Sponsor banners on outside of south + north boards
  const bannerDefs = [
    [R.ad1, -8, hd + 0.06, 0], [R.tickets, 0, hd + 0.06, 0], [R.ad2, 8, hd + 0.06, 0],
    [R.stripes, -8, -hd - 0.06, Math.PI], [R.banner, 4, -hd - 0.06, Math.PI],
  ];
  for (const [rect, bx, bz, ry] of bannerDefs) {
    c.rbox('painted', 5.4, 0.86, 0.04, 0.015, { pos: [bx, 0.58, bz], rot: [0, ry, 0], color: 0x2c2f34 }, 1);
    c.signPlane(5.2, 0.72, rect, { pos: [bx, 0.58, bz + (ry === 0 ? 0.035 : -0.035)], rot: [0, ry, 0] });
  }
  c.signPlane(7.5, 1.05, R.banner, { pos: [hw + 0.06, 0.6, 0], rot: [0, Math.PI / 2, 0] });

  // Goals at both ends
  for (const gx of [-17.2, 17.2]) {
    const dir = gx < 0 ? 1 : -1;
    const g = new PartCollector();
    g.beam('painted', [0, 0, -0.9], [0, 1.25, -0.9], 0.045, 8, { color: 0xd93a2c });
    g.beam('painted', [0, 0, 0.9], [0, 1.25, 0.9], 0.045, 8, { color: 0xd93a2c });
    g.beam('painted', [0, 1.25, -0.9], [0, 1.25, 0.9], 0.045, 8, { color: 0xd93a2c });
    g.beam('painted', [0, 0, -0.9], [dir * 0.85, 0, -0.55], 0.035, 7, { color: 0xd93a2c });
    g.beam('painted', [0, 0, 0.9], [dir * 0.85, 0, 0.55], 0.035, 7, { color: 0xd93a2c });
    g.beam('painted', [0, 1.25, -0.9], [dir * 0.85, 0.75, -0.55], 0.035, 7, { color: 0xd93a2c });
    g.beam('painted', [0, 1.25, 0.9], [dir * 0.85, 0.75, 0.55], 0.035, 7, { color: 0xd93a2c });
    g.box('glass', 0.03, 0.75, 1.1, { pos: [dir * 0.84, 0.38, 0], color: 0xe8f2f8 });
    g.box('glass', 0.85, 0.03, 1.8, { pos: [dir * 0.42, 1.05, 0], rot: [0, 0, dir * 0.55], color: 0xe8f2f8 });
    pushSub(c, g, [gx, 0.1, 0], 0, 1);
  }

  // Benches outside the south boards
  for (const bx of [-6, 0, 6]) {
    const g = new PartCollector();
    for (const sx of [-0.8, 0.8]) g.rbox('metal', 0.06, 0.45, 0.5, 0.02, { pos: [sx, 0.22, 0], color: 0x2c4a3a }, 1);
    for (let s = 0; s < 3; s++) g.rbox('painted', 1.8, 0.04, 0.12, 0.015, { pos: [0, 0.45, -0.14 + s * 0.14], color: 0x7a4a26 }, 1);
    for (let s = 0; s < 2; s++) g.rbox('painted', 1.8, 0.12, 0.035, 0.015, { pos: [0, 0.68 + s * 0.17, -0.26], rot: [-0.15, 0, 0], color: 0x8a5a30 }, 1);
    pushSub(c, g, [bx, 0, hd + 1.6], 0, 1);
    addSnowPillow(c, 1.7, 0.4, 0.07, [bx, 0.5, hd + 1.62], [0, 0, 0], 80 + bx);
  }

  // Warming hut on the north side (pitched ^ gable roof with overhang, ridge cap & outside snow)
  const hut = new PartCollector();
  hut.rbox('painted', 4.8, 2.5, 3.2, 0.06, { pos: [0, 1.45, 0], color: 0xeadbc0, topColor: 0xf4e8d2 }, 2);
  hut.rbox('painted', 4.9, 0.35, 3.3, 0.05, { pos: [0, 0.35, 0], color: 0x175e54 }, 1);
  const hWallTop = 2.70, hRise = 1.0, hHalfW = 1.6, hPitch = Math.atan2(hRise, hHalfW);
  const hCos = Math.cos(hPitch), hSin = Math.sin(hPitch), hHalfLen = 2.25, hSlabTh = 0.12;
  const hRidgeY = hWallTop + hRise, hMid = hHalfLen * 0.5;
  for (const sz of [-1, 1]) {
    const slabZ = sz * (hMid * hCos + hSlabTh * 0.5 * hSin);
    const slabY = hRidgeY - hMid * hSin + hSlabTh * 0.5 * hCos;
    hut.rbox('painted', 5.3, hSlabTh, hHalfLen, 0.03, { pos: [0, slabY, slabZ], rot: [sz * hPitch, 0, 0], color: 0x8c2b1d }, 1);
    const eaveZ = sz * (hHalfLen * hCos), eaveY = hRidgeY - hHalfLen * hSin;
    hut.box('painted', 5.32, 0.11, 0.07, { pos: [0, eaveY + 0.02, eaveZ], color: 0x4a3220 });
  }
  hut.box('painted', 5.34, 0.09, 0.22, { pos: [0, hRidgeY + hSlabTh + 0.02, 0], color: 0x5d1d14 });
  const tri = new THREE.Shape();
  tri.moveTo(-hHalfW, 0); tri.lineTo(hHalfW, 0); tri.lineTo(0, hRise); tri.closePath();
  for (const ex of [-2.40, 2.32]) {
    hut.extrude('painted', tri, 0.08, 0.01, { pos: [ex, hWallTop, 0], rot: [0, Math.PI / 2, 0], color: 0xeadbc0 });
  }
  hut.rbox('painted', 0.95, 2.0, 0.08, 0.03, { pos: [-0.5, 1.2, 1.62], color: 0x6e3f1d }, 1);
  hut.sphere('metal', 0.045, 7, 5, { pos: [-0.14, 1.2, 1.7], color: 0xd99b26 });
  hut.rbox('glow', 1.1, 0.85, 0.06, 0.02, { pos: [1.3, 1.75, 1.62], glowIndex: 12 }, 1);
  hut.box('painted', 0.06, 0.85, 0.03, { pos: [1.3, 1.75, 1.66], color: 0x4a3220 });
  hut.box('painted', 1.1, 0.06, 0.03, { pos: [1.3, 1.75, 1.66], color: 0x4a3220 });
  hut.cyl('metal', 0.14, 0.17, 0.16, 9, { pos: [1.6, 3.45, -0.7], color: 0x3c424a });
  hut.cyl('metal', 0.09, 0.11, 1.25, 9, { pos: [1.6, 3.85, -0.7], color: 0x59616b });
  hut.cyl('metal', 0.16, 0.13, 0.12, 9, { pos: [1.6, 4.5, -0.7], color: 0x3c424a });
  pushSub(c, hut, [0, 0, -13.8], 0, 1);
  const hSnTh = 0.13, hSnOff = hSlabTh + hSnTh * 0.45;
  for (const [sz, sd] of [[-1, 91], [1, 92]]) {
    const snZ = -13.8 + sz * (hMid * hCos + hSnOff * hSin);
    const snY = hRidgeY - hMid * hSin + hSnOff * hCos;
    addSnowPillow(c, 5.2, hHalfLen - 0.12, hSnTh, [0, snY, snZ], [sz * hPitch, 0, 0], sd);
  }
  c.signPlane(3.4, 0.62, R.hut, { pos: [0, 2.42, -12.16] });
  c.rbox('painted', 3.55, 0.72, 0.05, 0.02, { pos: [0, 2.42, -12.19], color: 0x4a3220 }, 1);
  addLantern(c, [-1.15, 2.1, -12.0], 0.13, 0);
  lights.push({ pos: [-1.15, 2.1, -12.0], color: 0xffb84d });
  steamEmitters.push({ pos: [1.6, 4.58, -14.5], count: 12, radius: 0.06, rise: 1.1, speed: 0.35 });
  // Wood pile + skate bench by the hut door
  for (let i = 0; i < 7; i++) {
    c.cyl('painted', 0.09, 0.09, 0.9, 8, {
      pos: [-2.9 + (i % 3) * 0.2, 0.12 + Math.floor(i / 3) * 0.17, -13.4 + (i % 3) * 0.02],
      rot: [0, 0, Math.PI / 2], color: 0x7a5530, topColor: 0xa87c4a,
    });
  }
  c.rbox('painted', 1.8, 0.08, 0.4, 0.02, { pos: [-0.5, 0.45, -11.9], color: 0x7a4a26 }, 1);

  // Floodlight poles at the four corners
  for (const [fx, fz] of [[-22, -12], [22, -12], [-22, 12], [22, 12]]) {
    c.cyl('metal', 0.07, 0.11, 7.6, 10, { pos: [fx, 3.8, fz], color: 0x59616b });
    c.rbox('metal', 1.5, 0.55, 0.3, 0.04, {
      pos: [fx, 7.7, fz], rot: [0, Math.atan2(-fx, -fz) + Math.PI / 2, 0], color: 0x33373d,
    }, 1);
    const yaw = Math.atan2(-fx, -fz) + Math.PI / 2;
    for (const off of [-0.45, 0, 0.45]) {
      const lx = fx + Math.cos(yaw) * off - Math.sin(yaw) * 0.2;
      const lz = fz - Math.sin(yaw) * off + Math.cos(yaw) * 0.2;
      c.cyl('glow', 0.14, 0.14, 0.06, 10, { pos: [lx, 7.7, lz], rot: [Math.PI / 2.6, yaw, 0], glowIndex: 6 });
    }
    lights.push({ pos: [fx * 0.92, 7.4, fz * 0.92], color: 0xd8ecff });
    snowMound(c, fx * 1.02, fz * 1.05, 1.2);
  }
  // Snow banks along outside
  for (let i = 0; i < 10; i++) {
    const x = -18 + i * 4;
    snowMound(c, x, hd + 1.2, 1.1);
    snowMound(c, x + 1.3, -hd - 1.2, 1.0);
  }
  // Flags behind the hut
  for (const [fx, col] of [[-5.5, 0xe63b2e], [-4.4, 0xffd23e], [4.4, 0x2e8de6], [5.5, 0x2eab66]]) {
    c.cyl('painted', 0.03, 0.04, 3.4, 7, { pos: [fx, 1.7, -12.4], color: 0x8a929c });
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.16); shape.lineTo(0.85, 0.04); shape.lineTo(0, 0.28); shape.closePath();
    c.extrude('painted', shape, 0.025, 0.005, { pos: [fx + 0.03, 3.15, -12.4], rot: [0, 0.3, 0], color: col });
  }
  addIcicles(c, [-2.5, 2.62, -12.15], [2.5, 2.62, -12.15], 12, 0.16, 95);
  return { merged: c.merge(), iceMat: getRinkIceMat(), lights, steamEmitters, flicker: 0.06, signNight: 0.55 };
}
// ---------------------------------------------------------------------------
// Ice fishing camp: 4 weathered planked shacks, scalloped ice edge, holes & gear
// ---------------------------------------------------------------------------
function shadeHex(hex, k) {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 255) * k)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 255) * k)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 255) * k)));
  return (r << 16) | (g << 8) | b;
}
function icePatchShape(baseR, seed) {
  const rng = mulberry32(seed);
  const ph1 = rng() * 6.283, ph2 = rng() * 6.283, ph3 = rng() * 6.283;
  const pts = [];
  const n = 36;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 1.0 + 0.085 * Math.sin(a * 3 + ph1) + 0.055 * Math.cos(a * 5 + ph2) + 0.035 * Math.sin(a * 7 + ph3);
    pts.push(new THREE.Vector2(Math.cos(a) * baseR * wob, Math.sin(a) * baseR * wob * 0.94));
  }
  const s = new THREE.Shape(pts);
  s.closePath();
  return s;
}
function buildIceShack(def, idx, R) {
  const g = new PartCollector();
  const rng = mulberry32(310 + idx * 97);
  const col = def.color;
  const trim = def.trim || 0xd2cbb8;
  const darkCol = shadeHex(col, 0.72);
  // weathered timber skids + deck planks
  for (const sz of [-1, 1]) g.box('painted', 2.75, 0.14, 0.18, { pos: [0, 0.09, sz * 1.05], color: 0x523923 });
  g.box('painted', 2.54, 0.12, 2.54, { pos: [0, 0.22, 0], color: 0x6b5134 });

  // walls: base weathered plywood shell + horizontal plank courses with subtle shade shift, wear & lower frost/splash grime
  const wallH = 2.28, wallY = 0.28 + wallH / 2;
  const plankN = 6, ph = wallH / plankN;
  const plankCols = Array.from({ length: plankN }, (_, k) => {
    const wear = k === 0 ? 0.74 : k === 1 ? 0.86 : 0.92 + rng() * 0.16;
    return shadeHex(col, wear);
  });
  // Back wall (-Z)
  for (let k = 0; k < plankN; k++) {
    g.box('painted', 2.5, ph - 0.012, 0.1, { pos: [0, 0.28 + (k + 0.5) * ph, -1.2], color: plankCols[k] });
  }
  // Vertical plywood sheet joint seam on back wall
  g.box('painted', 0.04, wallH, 0.11, { pos: [0, wallY, -1.2], color: darkCol });
  // Side walls (+X, -X) with real framed windows
  for (const sx of [-1, 1]) {
    for (let k = 0; k < plankN; k++) {
      const py = 0.28 + (k + 0.5) * ph;
      g.box('painted', 0.1, ph - 0.012, 2.5, { pos: [sx * 1.2, py, 0], color: plankCols[k] });
    }
    // vertical sheet seams
    g.box('painted', 0.11, wallH, 0.04, { pos: [sx * 1.2, wallY, -0.42], color: darkCol });
    g.box('painted', 0.11, wallH, 0.04, { pos: [sx * 1.2, wallY, 0.52], color: darkCol });
    // base kickboard
    g.box('painted', 0.13, 0.16, 2.52, { pos: [sx * 1.2, 0.36, 0], color: 0x3b2d1f });
    // side window casing + sill + mullions + warm glow
    const wz = sx > 0 ? -0.22 : 0.15;
    g.box('painted', 0.09, 0.66, 0.78, { pos: [sx * 1.24, 1.56, wz], color: trim });
    g.box('glow', 0.06, 0.52, 0.62, { pos: [sx * 1.26, 1.56, wz], glowIndex: 12 });
    g.box('painted', 0.05, 0.52, 0.035, { pos: [sx * 1.29, 1.56, wz], color: 0x3b2a1c });
    g.box('painted', 0.05, 0.035, 0.62, { pos: [sx * 1.29, 1.56, wz], color: 0x3b2a1c });
    g.box('painted', 0.16, 0.05, 0.86, { pos: [sx * 1.28, 1.21, wz], color: 0x4a3524 });
    g.box('snow', 0.14, 0.05, 0.82, { pos: [sx * 1.29, 1.255, wz], color: 0xe6ebf0 });
  }
  // Front wall (+Z) around door gap
  for (let k = 0; k < plankN; k++) {
    const py = 0.28 + (k + 0.5) * ph;
    g.box('painted', 0.85, ph - 0.012, 0.1, { pos: [-0.83, py, 1.2], color: plankCols[k] });
    g.box('painted', 0.85, ph - 0.012, 0.1, { pos: [0.83, py, 1.2], color: plankCols[k] });
  }
  g.box('painted', 0.88, 0.26, 0.1, { pos: [0, 0.28 + wallH - 0.13, 1.2], color: plankCols[plankN - 1] });
  g.box('painted', 0.9, 1.9, 0.06, { pos: [0, 1.25, 0.95], color: 0x121519 });
  // Door jamb trim + threshold
  for (const sx of [-1, 1]) g.box('painted', 0.08, 1.94, 0.14, { pos: [sx * 0.44, 1.25, 1.22], color: trim });
  g.box('painted', 0.96, 0.08, 0.14, { pos: [0, 2.21, 1.22], color: trim });
  g.box('painted', 0.94, 0.06, 0.18, { pos: [0, 0.30, 1.24], color: 0x523923 });
  // Planked timber door ajar with cross-brace
  g.box('painted', 0.78, 1.85, 0.055, { pos: [0.48, 1.22, 1.38], rot: [0, -0.72, 0], color: 0x6b4324 });
  g.box('painted', 0.68, 0.08, 0.07, { pos: [0.48, 1.82, 1.38], rot: [0, -0.72, 0], color: 0x4c2f18 });
  g.box('painted', 0.68, 0.08, 0.07, { pos: [0.48, 0.62, 1.38], rot: [0, -0.72, 0], color: 0x4c2f18 });
  g.sphere('metal', 0.036, 7, 5, { pos: [0.76, 1.2, 1.61], color: 0xc99628 });
  // Front-right framed window with mullions & sill snow
  g.box('painted', 0.68, 0.68, 0.07, { pos: [0.84, 1.62, 1.24], color: trim });
  g.box('glow', 0.54, 0.54, 0.05, { pos: [0.84, 1.62, 1.26], glowIndex: 12 });
  g.box('painted', 0.04, 0.54, 0.035, { pos: [0.84, 1.62, 1.29], color: 0x3b2a1c });
  g.box('painted', 0.54, 0.04, 0.035, { pos: [0.84, 1.62, 1.29], color: 0x3b2a1c });
  g.box('snow', 0.66, 0.05, 0.12, { pos: [0.84, 1.27, 1.29], color: 0xe6ebf0 });

  // pitched gable roof (^): ridge high at z=0, eaves overhanging low outward on both sides
  const wallTop = 0.28 + wallH;
  const rise = 0.65, halfW = 1.25, slope = rise / halfW;
  const pitch = Math.atan2(rise, halfW);
  const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
  const halfLen = 1.72; // covers z=0..1.52 (0.27 m eave overhang beyond wall face)
  const slabTh = 0.09;
  const midS = halfLen * 0.5;
  const ridgeY = wallTop + rise;
  for (const sz of [-1, 1]) {
    const slabZ = sz * (midS * cosP + slabTh * 0.5 * sinP);
    const slabY = ridgeY - midS * sinP + slabTh * 0.5 * cosP;
    g.box('painted', 2.98, slabTh, halfLen, { pos: [0, slabY, slabZ], rot: [sz * pitch, 0, 0], color: 0x41352a });
    // eave fascia board tucked along the outer overhanging edge
    const eaveZ = sz * (halfLen * cosP);
    const eaveY = ridgeY - halfLen * sinP;
    g.box('painted', 3.00, 0.10, 0.06, { pos: [0, eaveY + 0.02, eaveZ], color: trim });
  }
  // watertight ridge cap along peak
  g.box('painted', 3.02, 0.08, 0.18, { pos: [0, ridgeY + slabTh + 0.01, 0], color: 0x332920 });
  // flush gable end triangles inside the pitched roof
  const tri = new THREE.Shape();
  tri.moveTo(-halfW, 0); tri.lineTo(halfW, 0); tri.lineTo(0, rise); tri.closePath();
  for (const ex of [-1.25, 1.16]) {
    g.extrude('painted', tri, 0.09, 0.005, { pos: [ex, wallTop, 0], rot: [0, Math.PI / 2, 0], color: darkCol });
  }
  // Roof snow pillows resting on the OUTSIDE slopes (matching ^ pitch)
  const snowTh = 0.11;
  for (const sz of [-1, 1]) {
    const snOff = slabTh + snowTh * 0.45;
    const snZ = sz * (midS * cosP + snOff * sinP);
    const snY = ridgeY - midS * sinP + snOff * cosP;
    addSnowPillow(g, 2.94, halfLen - 0.06, snowTh, [0, snY, snZ], [sz * pitch, 0, 0], 410 + idx * 7 + sz);
  }
  // Stove pipe chimney punching cleanly through the back roof slope & snow (collar + rain cap)
  const chX = idx % 2 === 0 ? 0.72 : -0.68, chZ = idx < 2 ? -0.45 : -0.38;
  const roofAtCh = ridgeY - Math.abs(chZ) * slope + slabTh / cosP;
  const chH = 0.85 + (idx % 3) * 0.14;
  g.cyl('metal', 0.11, 0.14, 0.16, 8, { pos: [chX, roofAtCh + 0.04, chZ], color: 0x3b3f45 });
  g.cyl('metal', 0.068, 0.078, chH + 0.3, 9, { pos: [chX, roofAtCh - 0.12 + (chH + 0.3) / 2, chZ], color: 0x525860 });
  g.cone('metal', 0.14, 0.08, 9, { pos: [chX, roofAtCh + chH + 0.24, chZ], color: 0x2c3035 });

  // Single clean weathered corner trim battens + base splash board
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.box('painted', 0.13, wallH + 0.02, 0.13, { pos: [sx * 1.22, wallY, sz * 1.22], color: trim });
  }
  g.box('painted', 2.52, 0.16, 0.13, { pos: [0, 0.36, -1.2], color: 0x3b2d1f });
  g.box('painted', 1.5, 0.40, 0.05, { pos: [0, 2.24, 1.29], color: 0x2c2118 });
  g.signPlane(1.42, 0.34, R[`shack${idx}`], { pos: [0, 2.24, 1.325] });
  return g;
}
function buildIcefishing(R) {
  const c = new PartCollector();
  const lights = [];
  const steamEmitters = [];
  // Scalloped organic ice patch sitting flush on lake ice (no razor-smooth circle disc or fake blue torus ring)
  c.extrude('ice', icePatchShape(13.4, 709), 0.085, 0, {
    pos: [0, 0.005, 0], rot: [-Math.PI / 2, 0, 0], color: 0xbbd6e6, topColor: 0xd7e7f2,
  });
  const rimRng = mulberry32(417);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (rimRng() - 0.5) * 0.18;
    const rad = 12.1 + rimRng() * 1.6;
    snowMound(c, Math.cos(a) * rad, Math.sin(a) * rad * 0.94, 1.1 + rimRng() * 0.45);
  }
  // four shacks
  ICE_SHACKS.forEach((def, idx) => {
    pushSub(c, buildIceShack(def, idx, R), [def.x, 0.06, def.z], def.rotY, 1);
    const [lx] = rot2(0, 0, def.rotY);
    void lx;
    // warm light by the door
    const [wx, wz] = rot2(1.3, 2.2, def.rotY);
    lights.push({ pos: [def.x + wx, 1.8, def.z + wz], color: 0xffc46b });
  });
  // fishing holes with snow rims, augers, stools, buckets at each shack
  const holeAt = (x, z) => {
    c.cyl('painted', 0.34, 0.34, 0.03, 14, { pos: [x, 0.1, z], color: 0x16384a });
    c.torus('snow', 0.42, 0.09, 6, 14, { pos: [x, 0.12, z], rot: [Math.PI / 2, 0, 0], color: 0xe8f1fa, topColor: 0xffffff });
  };
  ICE_SHACKS.forEach((def, idx) => {
    const [hx, hz] = rot2(1.9, 2.6, def.rotY);
    const X = def.x + hx, Z = def.z + hz;
    holeAt(X, Z);
    // auger standing in the hole (few have it planted)
    if (idx % 2 === 0) {
      c.cyl('metal', 0.035, 0.035, 0.85, 8, { pos: [X, 0.5, Z], rot: [0.12, 0, 0.08], color: 0x9aa4ae });
      c.beam('metal', [X - 0.28, 0.92, Z], [X + 0.28, 0.92, Z], 0.022, 7, { color: 0xc23a1e });
      c.cone('metal', 0.09, 0.18, 8, { pos: [X, 0.16, Z], rot: [Math.PI, 0, 0], color: 0x59616b });
    }
    // rod leaning on a bucket
    const [bx, bz] = rot2(1.2, 2.1, def.rotY);
    const BX = def.x + bx, BZ = def.z + bz;
    c.cyl('metal', 0.16, 0.13, 0.3, 10, { pos: [BX, 0.24, BZ], color: 0x3d6fa8 });
    c.cone('painted', 0.05, 0.16, 7, { pos: [BX + 0.04, 0.46, BZ], rot: [0.5, 0, 0.3], color: 0xa8c4dc }); // fish tail sticking out
    c.beam('painted', [BX, 0.35, BZ], [BX + 0.9, 1.25, BZ + 0.5], 0.012, 6, { color: 0x8a6a44 });
    const [sx2, sz2] = rot2(1.35, 2.9, def.rotY);
    addStool(c, [def.x + sx2, 0.09, def.z + sz2], def.rotY + 0.5);
  });
  // extra empty holes
  holeAt(-1.5, -8.5); holeAt(10.5, -1.5); holeAt(-9.5, 2.5);
  // central camp spot: stove + kettle (steam) + mugs + stools
  const camp = new PartCollector();
  camp.rbox('painted', 1.4, 0.05, 1.4, 0.02, { pos: [0, 0.1, 0], color: 0x6e6558 }, 1);
  pushSub(camp, new PartCollector(), [0, 0, 0], 0, 1);
  addStove(camp, [0, 0.12, 0], 0.2);
  addKettle(camp, [0, 0.36, 0], 1.15, 0.4, 0x3f444b);
  camp.cyl('painted', 0.045, 0.04, 0.09, 9, { pos: [0.32, 0.17, 0.2], color: 0xc23a1e });
  camp.cyl('painted', 0.045, 0.04, 0.09, 9, { pos: [0.42, 0.17, 0.08], color: 0x2e8de6 });
  camp.lathe('painted', [[0, 0], [0.16, 0], [0.2, 0.16], [0.18, 0.3], [0.2, 0.32]], 12, { pos: [-0.45, 0.12, -0.3], color: 0xc23a1e });
  camp.cyl('painted', 0.17, 0.17, 0.03, 12, { pos: [-0.45, 0.44, -0.3], color: 0xe8f1fa });
  pushSub(c, camp, [0.4, 0.05, 0.8], 0.4, 1);
  addStool(c, [-0.6, 0.08, 1.9], 0.9, 0xb85c2e);
  addStool(c, [1.5, 0.08, 1.7], 2.4, 0x1f7a6d);
  steamEmitters.push({ pos: [0.55, 0.85, 0.75], count: 14, radius: 0.05, rise: 1.0, speed: 0.42 });
  lights.push({ pos: [0.4, 1.0, 0.8], color: 0xff9d4d });
  // sled with crate + fish box
  const sled = new PartCollector();
  sled.rbox('painted', 1.7, 0.07, 0.85, 0.03, { pos: [0, 0.22, 0], color: 0xc23a1e }, 1);
  for (const sz of [-1, 1]) {
    sled.beam('metal', [-0.95, 0.08, sz * 0.36], [0.8, 0.08, sz * 0.36], 0.025, 7, { color: 0x59616b });
    sled.beam('metal', [0.8, 0.08, sz * 0.36], [1.05, 0.3, sz * 0.36], 0.025, 7, { color: 0x59616b });
    for (const lx of [-0.6, 0, 0.6]) sled.cyl('metal', 0.025, 0.025, 0.16, 6, { pos: [lx, 0.15, sz * 0.36], color: 0x59616b });
  }
  sled.beam('painted', [1.0, 0.3, 0], [1.9, 0.12, 0.3], 0.015, 6, { color: 0x4a3a28 });
  sled.rbox('painted', 0.62, 0.42, 0.5, 0.03, { pos: [-0.35, 0.47, 0], rot: [0, 0.15, 0], color: 0x8a6a44 }, 1);
  sled.rbox('painted', 0.55, 0.18, 0.42, 0.02, { pos: [0.45, 0.35, 0.05], color: 0x9aa4ae }, 1);
  sled.cone('painted', 0.05, 0.2, 7, { pos: [0.45, 0.52, 0.05], rot: [0.4, 0, 0.4], color: 0xa8c4dc });
  pushSub(c, sled, [-1.8, 0.06, -1.6], 0.7, 1);
  // safety sign board by the camp
  c.rbox('painted', 0.08, 1.5, 0.08, 0.02, { pos: [2.6, 0.8, -2.4], color: 0x6e4a2b }, 1);
  c.rbox('painted', 1.7, 0.62, 0.05, 0.02, { pos: [2.6, 1.55, -2.4], rot: [0, 0.65, 0], color: 0x5b4632 }, 1);
  c.signPlane(1.6, 0.54, R.safety, { pos: [2.6 + Math.sin(0.65) * 0.035, 1.55, -2.4 + Math.cos(0.65) * 0.035], rot: [0, 0.65, 0] });
  addIcicles(c, [-7.4, 2.45, -3.1], [-5.0, 2.45, -3.1], 8, 0.15, 12);
  return { merged: c.merge(), lights, steamEmitters, flicker: 0.18, signNight: 0.4 };
}
// ---------------------------------------------------------------------------
// Winter market: staggered bazaar of 6 weathered wood-and-cloth stalls
// ---------------------------------------------------------------------------
const MARKET_THEMES = [
  { body: 0x3b5842, wood: 0x7a5738, roofA: 0x4b6e52, roofB: 0xcab584, h: -0.14, z: -0.58, yaw: -0.07 },
  { body: 0x7d3b2f, wood: 0x6b4b30, roofA: 0x8e4234, roofB: 0xd0b88c, h: 0.16, z: 0.42, yaw: 0.05 },
  { body: 0x334d64, wood: 0x735234, roofA: 0x41607c, roofB: 0xc5b293, h: 0.02, z: -0.22, yaw: 0.09 },
  { body: 0x5c3f58, wood: 0x66472e, roofA: 0x6e4c68, roofB: 0xc7a762, h: 0.22, z: 0.56, yaw: -0.06 },
  { body: 0x7d3a4b, wood: 0x7c593a, roofA: 0x8f4457, roofB: 0xd2c2a8, h: -0.08, z: -0.38, yaw: 0.07 },
  { body: 0x8a5b32, wood: 0x6a492c, roofA: 0x9e6a3c, roofB: 0x436d60, h: 0.10, z: 0.28, yaw: -0.08 },
];
function buildMarketStall(idx, th, R) {
  const g = new PartCollector();
  const hD = th.h || 0;
  const wBase = th.wood || 0x745335;
  // Planked timber counter (4 horizontal slats with seams + worn dark kickboard + overhanging butcher-block top)
  g.box('painted', 3.16, 0.14, 0.76, { pos: [0, 0.07, 0.72], color: 0x3b2a1b });
  for (let k = 0; k < 4; k++) {
    const sc = k === 0 ? 0.80 : k === 3 ? 1.06 : 0.90 + rng2(idx * 17 + k) * 0.16;
    g.box('painted', 3.1, 0.175, 0.72, { pos: [0, 0.23 + k * 0.19, 0.72], color: shadeHex(th.body, sc) });
  }
  // Vertical wood trim battens on front counter
  for (const vx of [-1.48, -0.5, 0.5, 1.48]) {
    g.box('painted', 0.06, 0.88, 0.75, { pos: [vx, 0.48, 0.72], color: shadeHex(wBase, 0.82) });
  }
  // Thick plank countertop with subtle front edge wear
  g.box('painted', 3.28, 0.065, 0.88, { pos: [0, 0.99, 0.72], color: shadeHex(wBase, 1.15) });
  g.box('painted', 3.28, 0.025, 0.06, { pos: [0, 0.96, 1.15], color: shadeHex(wBase, 0.78) });
  // Back prep shelf & posts
  g.box('painted', 3.0, 0.07, 0.55, { pos: [0, 0.92, -0.85], color: wBase });
  for (const sx of [-1, 1]) {
    g.box('painted', 0.07, 0.92, 0.07, { pos: [sx * 1.42, 0.46, -0.8], color: 0x573b24 });
    g.box('painted', 0.07, 0.92, 0.07, { pos: [sx * 1.42, 0.46, -1.05], color: 0x573b24 });
  }
  // Timber poles (varied height per stall) + angled support braces
  const rearH = 2.75 + hD, frontH = 2.50 + hD;
  for (const sx of [-1, 1]) {
    g.cyl('painted', 0.036, 0.045, rearH, 7, { pos: [sx * 1.58, rearH / 2, -1.15], color: shadeHex(wBase, 0.9) });
    g.cyl('painted', 0.036, 0.045, frontH, 7, { pos: [sx * 1.58, frontH / 2, 1.15], color: shadeHex(wBase, 0.9) });
    // Draped cloth side tie-back curtain on back half of stall
    g.box('painted', 0.04, 1.55, 1.05, { pos: [sx * 1.58, rearH - 0.98, -0.62], rot: [0.06, 0, sx * 0.06], color: shadeHex(th.roofA, 0.88) });
  }
  // Cloth canopy with undulating fabric folds/ripples + scalloped overhanging valance flaps
  const slope = Math.atan2(rearH - frontH, 2.7);
  const midY = (rearH + frontH) / 2 - 0.04;
  for (let i = 0; i < 7; i++) {
    const fold = Math.sin(i * 1.35 + idx * 0.9) * 0.045;
    const tilt = Math.cos(i * 1.35 + idx * 0.9) * 0.06;
    const baseC = i % 2 ? th.roofB : th.roofA;
    const fadeC = shadeHex(baseC, 0.88 + rng2(idx * 31 + i) * 0.20);
    g.box('painted', 0.52, 0.042, 2.92, {
      pos: [-1.5 + i * 0.5, midY + fold, 0], rot: [slope, 0, tilt], color: fadeC,
    });
    // Hanging scalloped valance flap tucked above the fascia sign so Gujarati text stays 100% legible
    g.box('painted', 0.48, 0.08 + (i % 2) * 0.035, 0.035, {
      pos: [-1.5 + i * 0.5, frontH + 0.02 + fold * 0.6, 1.40], rot: [-0.10 + fold, 0, 0], color: shadeHex(fadeC, 0.90),
    });
  }
  // Weathered timber fascia sign board across the front top
  g.box('painted', 3.3, 0.56, 0.06, { pos: [0, frontH - 0.30, 1.3], color: 0x2c2118 });
  g.signPlane(3.2, 0.48, R[`stall${idx}`], { pos: [0, frontH - 0.30, 1.34] });
  // Goods that read clearly up close
  if (idx === 0) {
    // Slatted wooden produce crates packed with clustered smaller tomatoes, greens & oranges
    const crate = (x, z, cols) => {
      g.box('painted', 0.84, 0.18, 0.54, { pos: [x, 1.11, z], color: 0x735434 });
      g.box('painted', 0.86, 0.04, 0.56, { pos: [x, 1.21, z], color: 0x563d24 });
      for (let i = 0; i < 6; i++) {
        const cx = x - 0.28 + (i % 3) * 0.28 + (rng2(i * 11 + x * 9) - 0.5) * 0.06;
        const cz = z - 0.12 + Math.floor(i / 3) * 0.24;
        g.sphere('painted', 0.072 + rng2(i + x * 5) * 0.018, 7, 5, { pos: [cx, 1.24, cz], color: cols[i % cols.length] });
      }
    };
    crate(-1.05, 0.72, [0xb83728, 0xc94a30, 0x9e2b1d]);
    crate(-0.05, 0.72, [0x4c8232, 0x629940, 0x3f6e28]);
    crate(0.95, 0.72, [0xd46e26, 0xe0832b, 0xbd5c1e]);
    for (let i = 0; i < 4; i++) {
      g.cone('painted', 0.042, 0.22, 6, { pos: [-1.18 + i * 0.20, 1.07, 1.02], rot: [1.3, 0, 0.25], color: 0xd46020 });
    }
    g.sphere('painted', 0.21, 9, 6, { pos: [1.15, 1.06, -0.85], scale: [1.2, 0.55, 1], color: 0x4b7d30 });
  } else if (idx === 1) {
    // Spice bowls with rounded mounds + brass scoops + open burlap sacks
    const spiceCols = [0xc99c22, 0xa82a1a, 0x6e4f23, 0x45662a, 0x9e4b26];
    spiceCols.forEach((col, i) => {
      const x = -1.2 + i * 0.6;
      g.cyl('metal', 0.2, 0.13, 0.11, 10, { pos: [x, 1.08, 0.72], color: 0xa88f68 });
      g.sphere('painted', 0.175, 9, 5, { pos: [x, 1.15, 0.72], scale: [1, 0.78, 1], color: col });
      g.box('metal', 0.035, 0.02, 0.18, { pos: [x + 0.07, 1.24, 0.78], rot: [-0.4, 0.5, 0], color: 0xc29e4a });
    });
    for (const sx of [-1, 1]) {
      g.lathe('painted', [[0, 0], [0.22, 0], [0.27, 0.16], [0.25, 0.34], [0.29, 0.42]], 10, { pos: [sx * 1.25, 0.95, -0.85], color: 0x968262 });
      g.cyl('painted', 0.21, 0.21, 0.03, 9, { pos: [sx * 1.25, 1.35, -0.85], color: sx < 0 ? 0xa82a1a : 0xc99c22 });
    }
  } else if (idx === 2) {
    // Folded woven cloth stacks with alternating layer trim + draped scarves/shawls on bar
    const cols = [0x8e332c, 0x355370, 0xc29b38, 0x3d6b4c, 0x7a486e];
    cols.forEach((col, i) => {
      const x = -1.15 + i * 0.58;
      for (let s = 0; s < 3 + (i % 2); s++) {
        g.box('painted', 0.46, 0.095, 0.36, { pos: [x, 1.07 + s * 0.10, 0.72], rot: [0, (rng2(i * 9 + s) - 0.5) * 0.16, 0], color: shadeHex(col, s % 2 ? 0.88 : 1.05) });
      }
    });
    const barY = frontH - 0.50;
    g.beam('metal', [-1.5, barY, 1.05], [1.5, barY, 1.05], 0.018, 6, { color: 0x7f8892 });
    [-1.02, -0.34, 0.34, 1.02].forEach((x, i) => {
      const col = cols[(i + 1) % cols.length];
      const len = 0.62 + (i % 2) * 0.24;
      g.box('painted', 0.36, len, 0.06, { pos: [x, barY - len / 2 - 0.02, 1.05], rot: [0.05, (i % 2 ? 0.1 : -0.1), 0], color: col });
      g.box('painted', 0.38, 0.06, 0.07, { pos: [x, barY - len - 0.01, 1.06], color: 0xd0c2a0 });
    });
  } else if (idx === 3) {
    // Steel pots hanging from crossbar + stacked tiffins & hammered brass kettles
    const barY = frontH - 0.50;
    g.beam('metal', [-1.5, barY, 1.05], [1.5, barY, 1.05], 0.018, 6, { color: 0x7f8892 });
    [0.17, 0.13, 0.20, 0.15].forEach((r, i) => {
      const x = -1.12 + i * 0.75;
      g.beam('metal', [x, barY - 0.22, 1.05], [x, barY, 1.05], 0.006, 5, { color: 0x7a828a });
      g.lathe('metal', [[0, 0], [r * 0.8, 0.02], [r, r * 0.55], [r * 0.94, r * 1.3], [r * 1.08, r * 1.36]], 12, { pos: [x, barY - 0.22 - r * 1.36, 1.05], color: i % 2 ? 0xb8c0c8 : 0xb8964e });
    });
    [4, 3, 4, 2, 3].forEach((n, i) => {
      const x = -1.2 + i * 0.6;
      for (let k = 0; k < n; k++) g.cyl('metal', 0.125, 0.125, 0.088, 12, { pos: [x, 1.07 + k * 0.095, 0.72], color: k % 2 ? 0x9aa4ae : 0xc2c8ce });
      g.torus('metal', 0.07, 0.009, 5, 10, { pos: [x, 1.06 + n * 0.095, 0.72], color: 0x7a828a });
    });
  } else if (idx === 4) {
    // Tiered bangle display stand + glass jar + velvet jewelry chest
    g.cyl('painted', 0.05, 0.24, 0.85, 10, { pos: [-0.6, 1.45, 0.72], color: 0x6b221a });
    const bcols = [0xb83728, 0xd4a438, 0x3b7a52, 0x355880, 0x9e3f6e, 0xc97b28];
    for (let row = 0; row < 4; row++) {
      const r = 0.2 - row * 0.035, y = 1.2 + row * 0.17;
      for (let k = 0; k < 3; k++) {
        g.torus('painted', r, 0.022, 5, 12, { pos: [-0.6, y + k * 0.045, 0.72], rot: [Math.PI / 2, 0, 0], color: bcols[(row * 3 + k) % bcols.length] });
      }
    }
    g.cyl('glass', 0.17, 0.17, 0.42, 10, { pos: [0.55, 1.23, 0.72], color: 0xd8ebf8 });
    for (let k = 0; k < 5; k++) {
      g.torus('painted', 0.13, 0.02, 5, 11, { pos: [0.55, 1.12 + k * 0.055, 0.72], rot: [Math.PI / 2, 0, 0], color: bcols[k] });
    }
    g.box('painted', 0.55, 0.3, 0.4, { pos: [1.15, 1.17, 0.72], color: 0x6b2e44 });
    g.sphere('metal', 0.045, 7, 5, { pos: [1.15, 1.34, 0.72], color: 0xc99c22 });
  } else {
    // Woven marigold baskets overflowing with blossoms + hanging layered garlands
    for (const [x, z] of [[-1.1, 0.72], [-0.2, 0.72], [0.7, 0.72]]) {
      g.lathe('painted', [[0, 0], [0.16, 0], [0.24, 0.12], [0.27, 0.2]], 10, { pos: [x, 1.02, z], color: 0x7c6038 });
      for (let k = 0; k < 9; k++) {
        const a = rng2(k * 3 + idx) * 6.28;
        g.add('painted', new THREE.IcosahedronGeometry(0.048, 0), {
          pos: [x + Math.cos(a) * 0.13, 1.24 + rng2(k + 9) * 0.055, z + Math.sin(a) * 0.1],
          color: k % 2 ? 0xe0a818 : 0xd96814,
        });
      }
    }
    for (const sx of [-1, 1]) {
      g.cyl('metal', 0.16, 0.13, 0.38, 10, { pos: [sx * 1.35, 0.19, 1.5], color: 0x35587a });
      for (let k = 0; k < 5; k++) {
        g.sphere('painted', 0.055, 7, 5, { pos: [sx * 1.35 + (k - 2) * 0.07, 0.44, 1.5 + (k % 2) * 0.07], color: k % 2 ? 0xe0a818 : 0xd96814 });
      }
    }
    addMarigolds(g, [-1.55, frontH - 0.45, 1.2], [1.55, frontH - 0.45, 1.2], 0.18, 13, 500);
  }
  // side gear: weathered wooden crate stack + tied grain sack
  g.box('painted', 0.55, 0.4, 0.45, { pos: [-1.85, 0.2, 0.3], rot: [0, 0.22, 0], color: 0x6e5232 });
  g.box('painted', 0.45, 0.32, 0.38, { pos: [-1.82, 0.56, 0.3], rot: [0, -0.14, 0], color: 0x5c4327 });
  g.lathe('painted', [[0, 0], [0.24, 0], [0.3, 0.2], [0.26, 0.42], [0.2, 0.5]], 10, { pos: [1.85, 0, -0.4], color: 0x99876a });
  g.cyl('painted', 0.17, 0.17, 0.03, 9, { pos: [1.85, 0.48, -0.4], color: 0xb8a584 });
  return g;
}
function rng2(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function buildMarket(R) {
  const c = new PartCollector();
  const lights = [];
  const tops = [];
  MARKET_CX.forEach((cx, i) => {
    const th = MARKET_THEMES[i];
    const xPos = cx + (i % 2 === 0 ? -0.18 : 0.18);
    const zPos = th.z;
    pushSub(c, buildMarketStall(i, th, R), [xPos, 0, zPos], th.yaw, 1);
    const topY = 2.62 + th.h;
    // Canopy snow pillow + icicles (NO flat rectangular ground snow mats!)
    addSnowPillow(c, 3.2, 2.4, 0.11, [xPos, topY + 0.08, zPos - 0.1], [0.155, th.yaw, 0], 600 + i);
    addIcicles(c, [xPos - 1.55, 2.4 + th.h, zPos + 1.38], [xPos + 1.55, 2.4 + th.h, zPos + 1.38], 8, 0.15, 650 + i);
    addLantern(c, [xPos - 1.58, 2.05 + th.h, zPos + 1.28], 0.11, i % 6);
    lights.push({ pos: [xPos, 2.1 + th.h, zPos + 1.2], color: [0xffc46b, 0xffd166, 0xffe9a8, 0xffc46b, 0xff9de2, 0xffb84d][i] });
    tops.push([xPos, topY, zPos + 1.55]);
  });
  // festoon bulb strings spanning the staggered stalls
  for (let i = 0; i < tops.length - 1; i++) addBulbString(c, tops[i], tops[i + 1], 0.24, 9);
  addBulbString(c, [-11.8, 2.2, 1.55], tops[0], 0.22, 6);
  addBulbString(c, tops[tops.length - 1], [11.8, 2.2, 1.55], 0.22, 6);
  for (const ex of [-11.8, 11.8]) {
    c.cyl('painted', 0.04, 0.05, 2.3, 7, { pos: [ex, 1.15, 1.55], color: 0x573b24 });
    addLantern(c, [ex, 2.25, 1.55], 0.14, 4);
  }
  snowMound(c, -12.3, 0.5, 1.15); snowMound(c, 12.4, -0.5, 1.2);
  snowMound(c, -5.8, -2.0, 1.0); snowMound(c, 5.2, -2.2, 1.05);
  return { merged: c.merge(), lights, steamEmitters: [], flicker: 0.25, signNight: 0.5 };
}
// ---------------------------------------------------------------------------
// Haveli: 12 x 10 m carved wooden facade house, jharokha balconies
// ---------------------------------------------------------------------------
function haveliBalcony(c, x, w, yBase, R, screenRect) {
  // corbel brackets under the slab
  const n = Math.max(4, Math.round(w / 0.5));
  for (let i = 0; i < n; i++) {
    const bx = x - w / 2 + 0.25 + i * ((w - 0.5) / (n - 1));
    c.rbox('painted', 0.14, 0.42, 0.5, 0.03, { pos: [bx, yBase - 0.22, 5.28], rot: [0.3, 0, 0], color: 0x6e3f1d }, 1);
    c.sphere('painted', 0.06, 7, 5, { pos: [bx, yBase - 0.42, 5.42], color: 0xd99b26 });
  }
  c.rbox('painted', w + 0.25, 0.14, 1.15, 0.04, { pos: [x, yBase, 5.55], color: 0x8a5a30, topColor: 0xa87c4a }, 1);
  // railing: top rail + balusters
  c.rbox('painted', w + 0.1, 0.07, 0.08, 0.025, { pos: [x, yBase + 0.82, 6.06], color: 0x1f7a6d }, 1);
  const nb = Math.round(w / 0.19);
  for (let i = 0; i <= nb; i++) {
    const bx = x - w / 2 + (i / nb) * w;
    c.cyl('painted', 0.022, 0.022, 0.75, 6, { pos: [bx, yBase + 0.44, 6.06], color: 0xd99b26 });
  }
  for (const sx of [-1, 1]) {
    c.rbox('painted', 0.08, 0.82, 0.08, 0.025, { pos: [x + sx * (w / 2 + 0.05), yBase + 0.42, 6.06], color: 0x1f7a6d }, 1);
    c.rbox('painted', 0.08, 0.82, 1.0, 0.025, { pos: [x + sx * (w / 2 + 0.05), yBase + 0.42, 5.58], color: 0x1f7a6d }, 1);
    c.rbox('painted', 0.08, 0.07, 1.05, 0.025, { pos: [x + sx * (w / 2 + 0.05), yBase + 0.82, 5.58], color: 0x1f7a6d }, 1);
  }
  // carved screen behind (jharokha jaali) + warm glow slits
  c.rbox('painted', w - 0.15, 1.75, 0.09, 0.03, { pos: [x, yBase + 1.0, 5.06], color: 0x5b3a20 }, 1);
  c.signPlane(w - 0.3, 1.6, screenRect, { pos: [x, yBase + 1.0, 5.115] });
  addSnowPillow(c, w + 0.2, 0.5, 0.09, [x, yBase + 0.9, 6.06], [0, 0, 0], 700 + Math.round(x));
  void R;
}
function buildHaveli(R) {
  const c = new PartCollector();
  const lights = [];
  const cream = 0xe7d7b8, teak = 0x6e4526;
  // plinth + main mass
  c.rbox('painted', 12.5, 0.75, 10.5, 0.06, { pos: [0, 0.37, 0], color: 0xa89880, topColor: 0xbfb096 }, 2);
  c.rbox('painted', 12, 3.35, 10, 0.06, { pos: [0, 0.75 + 1.67, 0], color: cream, topColor: 0xf0e2c6 }, 2);
  c.rbox('painted', 12, 2.9, 10, 0.06, { pos: [0, 4.35 + 1.45, 0], color: 0xe2cfa8, topColor: 0xe9dab9 }, 2);
  // corner quoins (alternating weathered stone blocks) on ALL 4 corners wrapping front/back & sides
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const qCol = i < 2 ? 0x8e7d66 : (i % 2 ? 0xbfae8e : 0xa49277);
        c.rbox('painted', 0.56, 0.68, 0.22, 0.035, {
          pos: [sx * 5.84, 1.05 + i * 0.68, sz * 5.0], color: qCol,
        }, 1);
        c.rbox('painted', 0.22, 0.68, 0.56, 0.035, {
          pos: [sx * 6.0, 1.05 + i * 0.68, sz * 4.84], color: i < 2 ? 0x86755e : (i % 2 ? 0xb7a584 : 0x9c8b70),
        }, 1);
      }
    }
  }
  // painted frieze band between floors with dentils wrapping front, sides & back + centre name plate
  c.rbox('painted', 12.14, 0.42, 10.14, 0.04, { pos: [0, 4.22, 0], color: 0x8c2b1d }, 1);
  for (let i = 0; i < 28; i++) {
    const x = -5.7 + i * 0.42;
    c.box('painted', 0.18, 0.2, 0.08, { pos: [x, 4.22, 5.07], color: 0xffd166 });
    c.box('painted', 0.18, 0.2, 0.06, { pos: [x, 4.22, -5.07], color: 0xd4a94d });
  }
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const z = -4.2 + i * 0.44;
      c.box('painted', 0.07, 0.2, 0.18, { pos: [sx * 6.07, 4.22, z], color: 0xd8ae52 });
    }
    // Weathered plaster base splash zone, subtle lime-wash relief & narrow rainwater drips from parapet
    c.box('painted', 0.04, 0.62, 9.8, { pos: [sx * 6.01, 1.06, 0], color: 0xb7a588 });
    c.box('painted', 0.035, 0.16, 9.9, { pos: [sx * 6.015, 7.17, 0], color: 0xa89578 });
    for (const [pz, py, ph, pw, col] of [
      [-3.2, 2.8, 2.4, 2.2, 0xdfd0b2], [0.2, 2.5, 2.1, 2.0, 0xd8c6a4], [3.1, 2.9, 2.2, 1.8, 0xdccaa8],
      [-2.8, 5.8, 2.1, 2.6, 0xdac7a4], [2.7, 5.7, 2.0, 2.5, 0xd4c09c], [-0.2, 5.9, 1.8, 2.2, 0xdfd0b0],
    ]) {
      c.box('painted', 0.022, ph, pw, { pos: [sx * 6.004, py, pz], color: col });
    }
    // shallow vertical pilaster strips framing bays on side walls
    for (const pz of [-4.4, -0.5, 4.4]) {
      c.box('painted', 0.09, 3.25, 0.28, { pos: [sx * 6.02, 2.38, pz], color: 0xcab897 });
      c.box('painted', 0.09, 2.85, 0.28, { pos: [sx * 6.02, 5.78, pz], color: 0xc3b190 });
    }
    // subtle narrow rainwater drip stains descending beneath parapet coping
    for (const [dz, dh, dw] of [[-3.7, 1.0, 0.14], [-1.4, 0.72, 0.11], [0.8, 1.15, 0.16], [2.9, 0.85, 0.12], [-2.1, 0.60, 0.13], [1.9, 0.68, 0.14]]) {
      c.box('painted', 0.02, dh, dw, { pos: [sx * 6.01, 7.12 - dh * 0.5, dz], color: 0xa79578 });
    }
  }
  // Back wall base damp zone + subtle weathered plaster relief + narrow drips
  c.box('painted', 11.8, 0.62, 0.04, { pos: [0, 1.06, -5.01], color: 0xb7a588 });
  c.box('painted', 11.9, 0.16, 0.035, { pos: [0, 7.17, -5.015], color: 0xa89578 });
  for (const [px, py, pw, ph, col] of [
    [-3.5, 2.6, 2.8, 2.2, 0xdfd0b2], [0.4, 2.5, 3.1, 2.4, 0xd8c6a4], [3.8, 2.7, 2.4, 2.0, 0xdccaa8],
    [-2.4, 5.8, 2.9, 2.1, 0xd8c5a1], [2.5, 5.7, 3.0, 2.0, 0xded0b1],
  ]) {
    c.box('painted', pw, ph, 0.022, { pos: [px, py, -5.004], color: col });
  }
  for (const [dx, dh, dw] of [[-4.2, 0.95, 0.14], [-1.1, 1.12, 0.15], [1.7, 0.78, 0.12], [4.1, 0.85, 0.13]]) {
    c.box('painted', dw, dh, 0.02, { pos: [dx, 7.12 - dh * 0.5, -5.01], color: 0xa79578 });
  }
  c.rbox('painted', 3.1, 0.62, 0.1, 0.03, { pos: [0, 4.22, 5.1], color: 0x5b2d16 }, 1);
  c.signPlane(2.9, 0.5, R.name, { pos: [0, 4.22, 5.16] });
  // ground-floor front: pilasters, windows with glow + bars + snow sills
  for (const wx of [-4.6, -2.7, 2.7, 4.6]) {
    c.rbox('painted', 1.25, 1.7, 0.12, 0.04, { pos: [wx, 2.25, 5.03], color: 0x1f7a6d }, 1);
    c.rbox('glow', 1.0, 1.45, 0.06, 0.02, { pos: [wx, 2.25, 5.08], glowIndex: 12 }, 1);
    for (const bx of [-0.25, 0.25]) c.box('painted', 0.05, 1.45, 0.04, { pos: [wx + bx, 2.25, 5.13], color: 0x4a3220 });
    c.box('painted', 1.0, 0.05, 0.04, { pos: [wx, 2.25, 5.13], color: 0x4a3220 });
    c.rbox('snow', 1.35, 0.09, 0.22, 0.03, { pos: [wx, 1.36, 5.1], color: 0xe8f1fa }, 1);
    c.rbox('painted', 1.4, 0.16, 0.3, 0.05, { pos: [wx, 3.18, 5.06], rot: [0.25, 0, 0], color: teak }, 1);
  }
  for (const px of [-5.5, -1.6, 1.6, 5.5]) {
    c.rbox('painted', 0.42, 3.2, 0.2, 0.05, { pos: [px, 2.35, 5.04], color: 0xb85c2e }, 1);
    c.rbox('painted', 0.55, 0.22, 0.26, 0.04, { pos: [px, 3.95, 5.05], color: 0xd99b26 }, 1);
    c.rbox('painted', 0.55, 0.22, 0.26, 0.04, { pos: [px, 0.95, 5.05], color: 0xd99b26 }, 1);
  }
  // entrance: recessed double door, studs, handles, toran, steps, lanterns
  c.rbox('painted', 2.1, 2.9, 0.14, 0.05, { pos: [0, 2.2, 5.02], color: 0x1f7a6d }, 1);
  c.rbox('painted', 1.85, 2.65, 0.1, 0.04, { pos: [0, 2.08, 5.08], color: teak, topColor: 0x8a5a34 }, 1);
  for (const sx of [-1, 1]) {
    c.box('painted', 0.04, 2.65, 0.04, { pos: [sx * 0.02, 2.08, 5.14], color: 0x3d2412 });
    for (let r2 = 0; r2 < 4; r2++) for (let cc = 0; cc < 2; cc++) {
      c.sphere('metal', 0.035, 6, 5, { pos: [sx * (0.3 + cc * 0.35), 1.25 + r2 * 0.55, 5.15], color: 0xd9c9a8 });
    }
    c.torus('metal', 0.09, 0.018, 6, 12, { pos: [sx * 0.16, 2.0, 5.17], color: 0xd99b26 });
  }
  c.signPlane(0.62, 1.9, R.doorpanel, { pos: [-1.85, 2.2, 5.07] });
  c.signPlane(0.62, 1.9, R.doorpanel, { pos: [1.85, 2.2, 5.07] });
  addMarigolds(c, [-1.3, 3.62, 5.22], [1.3, 3.62, 5.22], 0.16, 11, 710);
  c.rbox('painted', 2.6, 0.18, 0.55, 0.04, { pos: [0, 0.62, 5.35], color: 0xa89880 }, 1);
  c.rbox('painted', 3.0, 0.16, 0.6, 0.04, { pos: [0, 0.38, 5.6], color: 0xbfb096 }, 1);
  c.rbox('painted', 3.4, 0.14, 0.65, 0.04, { pos: [0, 0.16, 5.85], color: 0xa89880 }, 1);
  for (const sx of [-1, 1]) {
    c.beam('metal', [sx * 1.45, 3.3, 5.1], [sx * 1.45, 3.3, 5.75], 0.025, 7, { color: 0x2c2f34 });
    c.cyl('metal', 0.015, 0.015, 0.35, 6, { pos: [sx * 1.45, 3.12, 5.75], color: 0x2c2f34 });
    addLantern(c, [sx * 1.45, 2.82, 5.75], 0.14, 0);
    lights.push({ pos: [sx * 1.45, 2.82, 5.75], color: 0xffb84d });
  }
  // upper floor: central jharokha + two side balconies
  haveliBalcony(c, 0, 3.6, 4.75, R, R.screen);
  haveliBalcony(c, -4.2, 1.9, 4.75, R, R.screen);
  haveliBalcony(c, 4.2, 1.9, 4.75, R, R.screen);
  // central chhatri over the jharokha at roof parapet
  for (const cxo of [-1, 1]) for (const czo of [-1, 1]) {
    c.cyl('painted', 0.09, 0.11, 1.1, 8, { pos: [cxo * 0.8, 7.85, 5.0 + czo * 0.5], color: 0x1f7a6d });
  }
  c.lathe('painted', [[0, 0], [1.15, 0], [1.2, 0.2], [0.85, 0.7], [0.42, 1.05], [0.16, 1.3], [0, 1.42]], 12, { pos: [0, 8.4, 5.0], color: 0x8c2b1d, topColor: 0xb85c2e });
  c.sphere('metal', 0.1, 8, 6, { pos: [0, 9.92, 5.0], color: 0xe6ad35 });
  addSnowPillow(c, 2.2, 1.2, 0.12, [0, 9.1, 5.0], [0, 0, 0], 720);
  // upper side windows (behind small balconies area) + framed side & back wall windows with mullions, hoods & sills
  for (const wx of [-4.2, 4.2]) {
    c.rbox('painted', 1.12, 1.52, 0.10, 0.03, { pos: [wx, 5.9, 5.01], color: 0x1f7a6d }, 1);
    c.rbox('glow', 0.9, 1.3, 0.06, 0.02, { pos: [wx, 5.9, 5.04], glowIndex: 13 }, 1);
    c.box('painted', 0.05, 1.3, 0.04, { pos: [wx, 5.9, 5.08], color: 0x4a3220 });
    c.box('painted', 0.9, 0.05, 0.04, { pos: [wx, 5.9, 5.08], color: 0x4a3220 });
  }
  for (const sx of [-1, 1]) {
    for (const wz of [-2.5, 1.5]) {
      c.rbox('painted', 0.14, 1.3, 1.04, 0.04, { pos: [sx * 6.02, 2.6, wz], color: 0x1f7a6d }, 1);
      c.rbox('glow', 0.06, 1.02, 0.80, 0.02, { pos: [sx * 6.06, 2.6, wz], glowIndex: 13 }, 1);
      c.box('painted', 0.04, 1.02, 0.05, { pos: [sx * 6.10, 2.6, wz], color: 0x4a3220 });
      c.box('painted', 0.04, 0.05, 0.80, { pos: [sx * 6.10, 2.6, wz], color: 0x4a3220 });
      c.rbox('painted', 0.28, 0.12, 1.24, 0.04, { pos: [sx * 6.08, 3.30, wz], rot: [0, 0, sx * -0.22], color: teak }, 1);
      c.box('painted', 0.03, 0.45, 0.72, { pos: [sx * 6.01, 1.66, wz], color: 0x86755d });
      c.rbox('snow', 0.2, 0.08, 1.12, 0.03, { pos: [sx * 6.09, 1.92, wz], color: 0xe8f1fa }, 1);
    }
    // upper side window framed with mullions, drip hood & sill
    c.rbox('painted', 0.14, 1.28, 1.04, 0.04, { pos: [sx * 6.02, 5.8, 0], color: 0x1f7a6d }, 1);
    c.rbox('glow', 0.06, 1.0, 0.8, 0.02, { pos: [sx * 6.06, 5.8, 0], glowIndex: 13 }, 1);
    c.box('painted', 0.04, 1.0, 0.05, { pos: [sx * 6.10, 5.8, 0], color: 0x4a3220 });
    c.box('painted', 0.04, 0.05, 0.8, { pos: [sx * 6.10, 5.8, 0], color: 0x4a3220 });
    c.rbox('painted', 0.28, 0.12, 1.22, 0.04, { pos: [sx * 6.08, 6.50, 0], rot: [0, 0, sx * -0.22], color: teak }, 1);
    c.box('painted', 0.03, 0.42, 0.72, { pos: [sx * 6.01, 4.94, 0], color: 0x86755d });
    c.rbox('snow', 0.2, 0.08, 1.12, 0.03, { pos: [sx * 6.09, 5.14, 0], color: 0xe8f1fa }, 1);
  }
  for (const bx of [-3, 3]) {
    c.rbox('painted', 1.1, 1.36, 0.14, 0.04, { pos: [bx, 5.9, -5.02], color: 0x1f7a6d }, 1);
    c.rbox('glow', 0.85, 1.1, 0.06, 0.02, { pos: [bx, 5.9, -5.06], glowIndex: 13 }, 1);
    c.box('painted', 0.05, 1.1, 0.04, { pos: [bx, 5.9, -5.10], color: 0x4a3220 });
    c.box('painted', 0.85, 0.05, 0.04, { pos: [bx, 5.9, -5.10], color: 0x4a3220 });
    c.rbox('painted', 1.28, 0.12, 0.28, 0.04, { pos: [bx, 6.64, -5.08], rot: [-0.22, 0, 0], color: teak }, 1);
    c.rbox('snow', 1.16, 0.08, 0.20, 0.03, { pos: [bx, 5.20, -5.09], color: 0xe8f1fa }, 1);
  }
  // parapet + roof snow + icicles along front coping
  for (const [w, d, x, z] of [[12.3, 0.35, 0, 5.05], [12.3, 0.35, 0, -5.05], [0.35, 10.3, -6.05, 0], [0.35, 10.3, 6.05, 0]]) {
    c.rbox('painted', w, 0.55, d, 0.05, { pos: [x, 7.5, z], color: 0xb85c2e }, 1);
  }
  addSnowPillow(c, 12.2, 0.45, 0.14, [0, 7.82, 5.05], [0, 0, 0], 730);
  addSnowPillow(c, 12.2, 0.45, 0.14, [0, 7.82, -5.05], [0, 0, 0], 731);
  addSnowPillow(c, 0.45, 10.2, 0.14, [-6.05, 7.82, 0], [0, 0, 0], 732);
  addSnowPillow(c, 0.45, 10.2, 0.14, [6.05, 7.82, 0], [0, 0, 0], 733);
  addSnowPillow(c, 10.5, 8.5, 0.18, [0, 7.35, -0.4], [0, 0, 0], 734);
  addIcicles(c, [-5.9, 7.68, 5.28], [5.9, 7.68, 5.28], 22, 0.2, 740);
  // name board on a bracket over the steps + snow drifts at base
  c.signPlane(1.5, 0.55, R.small, { pos: [3.1, 3.1, 5.12] });
  snowMound(c, -6.8, 4.6, 1.5); snowMound(c, 6.9, 4.2, 1.4);
  snowMound(c, -6.6, -4.8, 1.3); snowMound(c, 6.7, -4.6, 1.2);
  lights.push({ pos: [0, 3.2, 6.2], color: 0xffc98a });
  return { merged: c.merge(), lights, steamEmitters: [], flicker: 0.08, signNight: 0.35, dayGlass: true };
}
// ---------------------------------------------------------------------------
// Grain elevator: 26 m to the spire tip, mural, silos, annexes, conveyor
// ---------------------------------------------------------------------------
function buildElevator(R) {
  const c = new PartCollector();
  const lights = [];
  const red = 0x7c3122, redDark = 0x592217, cream = 0xcbb898;
  // foundation + lower shaft with weathered wood-cribbed barn-red siding & corner pilasters
  c.rbox('painted', 8.35, 1.15, 8.35, 0.06, { pos: [0, 0.57, 0], color: 0x76746e, topColor: 0x8f8c84 }, 2);
  c.rbox('painted', 7.6, 11, 7.6, 0.08, { pos: [0, 1.1 + 5.5, 0], color: red, topColor: 0x923d2b }, 2);
  for (let i = 0; i < 8; i++) {
    const x = -3.33 + i * 0.95;
    c.box('painted', 0.14, 11, 0.08, { pos: [x, 6.6, 3.82], color: redDark });
    c.box('painted', 0.14, 11, 0.08, { pos: [x, 6.6, -3.82], color: redDark });
    c.box('painted', 0.08, 11, 0.14, { pos: [3.82, 6.6, x], color: redDark });
    c.box('painted', 0.08, 11, 0.14, { pos: [-3.82, 6.6, x], color: redDark });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    c.box('painted', 0.24, 11.1, 0.24, { pos: [sx * 3.74, 6.65, sz * 3.74], color: 0x4b1d14 });
  }
  for (const y of [3.5, 7.5, 11.4]) {
    c.rbox('painted', 7.9, 0.28, 7.9, 0.04, { pos: [0, y, 0], color: 0x4a3122 }, 1);
  }
  addSnowPillow(c, 7.9, 0.3, 0.12, [0, 11.62, 3.8], [0, 0, 0], 801);
  addSnowPillow(c, 0.3, 7.9, 0.12, [3.8, 11.62, 0], [0, 0, 0], 802);
  // upper shaft (headhouse base) in deeper weathered cedar-brown so the golden mural pops clearly
  c.rbox('painted', 7.0, 7.6, 7.0, 0.08, { pos: [0, 12.1 + 3.8, 0], color: 0x7c4f33, topColor: 0x8f5e3e }, 2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    c.box('painted', 0.22, 7.65, 0.22, { pos: [sx * 3.44, 15.9, sz * 3.44], color: 0x4f301e });
  }
  c.rbox('painted', 6.86, 6.3, 0.1, 0.03, { pos: [0, 16.0, 3.53], color: 0x452a19 }, 1);
  c.signPlane(6.6, 6.0, R.mural, { pos: [0, 16.0, 3.6] });
  c.signPlane(5.6, 5.8, R.mural, { pos: [3.54, 16.0, 0], rot: [0, Math.PI / 2, 0] });
  // small framed windows on lower shaft
  for (const [wx, wy, wz, ry] of [[-2, 9.5, 3.82, 0], [2.2, 5.5, 3.82, 0], [-3.82, 8.5, -1.5, -Math.PI / 2], [3.82, 4.5, 2, Math.PI / 2]]) {
    c.box('painted', 0.86, 1.06, 0.08, { pos: [wx, wy, wz], rot: [0, ry, 0], color: 0x3b2a1e });
    c.box('glow', 0.68, 0.88, 0.06, { pos: [wx, wy, wz], rot: [0, ry, 0], glowIndex: 13 });
    c.box('snow', 0.84, 0.08, 0.16, { pos: [wx, wy - 0.54, wz], rot: [0, ry, 0], color: 0xe8f1fa });
  }
  // cupola/headhouse + hipped roof to 25 m, spire ball to 26 m
  c.rbox('painted', 5.8, 2.4, 5.8, 0.07, { pos: [0, 20.9, 0], color: redDark }, 2);
  c.box('painted', 1.46, 0.96, 0.08, { pos: [0, 21.1, 2.91], color: 0x3b2a1e });
  c.box('glow', 1.28, 0.78, 0.06, { pos: [0, 21.1, 2.93], glowIndex: 12 });
  c.box('painted', 0.08, 0.96, 1.26, { pos: [2.91, 21.1, 0], color: 0x3b2a1e });
  c.box('glow', 0.06, 0.78, 1.08, { pos: [2.93, 21.1, 0], glowIndex: 12 });
  c.rbox('painted', 6.3, 0.28, 6.3, 0.05, { pos: [0, 22.2, 0], color: 0xb08022 }, 1);
  c.cone('painted', 4.55, 2.7, 4, { pos: [0, 23.65, 0], rot: [0, Math.PI / 4, 0], color: 0x36393f, topColor: 0x484c52 });
  c.cone('snow', 2.5, 1.5, 4, { pos: [0, 24.35, 0], rot: [0, Math.PI / 4, 0], color: 0xe8f1fa, topColor: 0xffffff });
  c.cyl('metal', 0.09, 0.13, 0.9, 8, { pos: [0, 25.35, 0], color: 0x6e2418 });
  c.sphere('glow', 0.17, 9, 7, { pos: [0, 25.92, 0], glowIndex: 1 });
  // (spire tip ~26.1 m including beacon ball)
  addIcicles(c, [-2.9, 22.05, 3.1], [2.9, 22.05, 3.1], 12, 0.22, 810);
  // ladder up the south face
  for (const sx of [-1, 1]) c.beam('metal', [2.9 + sx * 0.22, 1.2, 3.9], [2.9 + sx * 0.22, 11.8, 3.9], 0.025, 6, { color: 0x59616b });
  for (let i = 0; i < 14; i++) {
    const y = 1.8 + i * 0.72;
    c.beam('metal', [2.68, y, 3.9], [3.12, y, 3.9], 0.02, 6, { color: 0x59616b });
  }
  // Helper: proper pitched gable roof (^), overhang, ridge cap, gable end triangles & outside snow
  const addGableRoof = (pc, w, d, wallTop, rise, overX, overZ, roofTh, roofCol, gableCol, snowTh = 0.11, trimCol = 0x3b2d22) => {
    const halfW = d * 0.5;
    const pitch = Math.atan2(rise, halfW);
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
    const halfLen = (halfW + overZ) / cosP;
    const midS = halfLen * 0.5, ridgeY = wallTop + rise;
    for (const sz of [-1, 1]) {
      const slabZ = sz * (midS * cosP + roofTh * 0.5 * sinP);
      const slabY = ridgeY - midS * sinP + roofTh * 0.5 * cosP;
      pc.rbox('painted', w + overX * 2, roofTh, halfLen, 0.03, { pos: [0, slabY, slabZ], rot: [sz * pitch, 0, 0], color: roofCol }, 1);
      pc.box('painted', w + overX * 2 + 0.02, 0.10, 0.07, { pos: [0, ridgeY - halfLen * sinP + 0.02, sz * (halfLen * cosP)], color: trimCol });
      if (snowTh > 0) {
        const snOff = roofTh + snowTh * 0.48;
        pc.rbox('snow', w + overX * 2 - 0.08, snowTh, halfLen - 0.10, 0.04, {
          pos: [0, ridgeY - midS * sinP + snOff * cosP, sz * (midS * cosP + snOff * sinP)],
          rot: [sz * pitch, 0, 0], color: 0xe8f1fa,
        }, 1);
      }
    }
    pc.box('painted', w + overX * 2 + 0.04, 0.09, 0.22, { pos: [0, ridgeY + roofTh + 0.02, 0], color: shadeHex(roofCol, 0.82) });
    const gTri = new THREE.Shape();
    gTri.moveTo(-halfW, 0); gTri.lineTo(halfW, 0); gTri.lineTo(0, rise); gTri.closePath();
    for (const ex of [-w * 0.5, w * 0.5 - 0.09]) {
      pc.extrude('painted', gTri, 0.09, 0.005, { pos: [ex, wallTop, 0], rot: [0, Math.PI / 2, 0], color: gableCol });
    }
  };
  // receiving shed attached at front (+Z)
  const shed = new PartCollector();
  shed.rbox('painted', 5.2, 3.6, 4.0, 0.06, { pos: [0, 1.8, 0], color: 0x823e2a, topColor: 0x954932 }, 2);
  shed.rbox('painted', 5.32, 0.28, 4.12, 0.03, { pos: [0, 0.14, 0], color: 0x696762 }, 1);
  addGableRoof(shed, 5.2, 4.0, 3.6, 0.92, 0.22, 0.30, 0.12, 0x3f3730, 0x763724, 0.11);
  shed.box('painted', 2.4, 2.7, 0.12, { pos: [-0.7, 1.5, 2.02], color: 0x2c2e33 });
  shed.box('painted', 2.15, 2.52, 0.1, { pos: [-0.7, 1.5, 2.05], color: 0x4e5359 });
  for (let i = 0; i < 5; i++) shed.box('painted', 2.14, 0.045, 0.03, { pos: [-0.7, 0.6 + i * 0.48, 2.11], color: 0x2d3136 });
  shed.box('painted', 0.96, 0.96, 0.08, { pos: [1.7, 2.3, 2.01], color: 0x3b2a1e });
  shed.box('glow', 0.78, 0.78, 0.06, { pos: [1.7, 2.3, 2.03], glowIndex: 12 });
  shed.rbox('painted', 3.4, 0.66, 0.06, 0.02, { pos: [0, 3.05, 2.12], color: 0x2c2118 }, 1);
  shed.signPlane(3.3, 0.58, R.receiving, { pos: [0, 3.05, 2.16] });
  pushSub(c, shed, [0, 0, 5.9], 0, 1);
  // dock platform + ramp + barrels by the shed
  c.rbox('painted', 5.4, 0.35, 1.6, 0.04, { pos: [0, 0.45, 8.6], color: 0x71583c }, 1);
  c.rbox('painted', 1.8, 0.12, 2.4, 0.03, { pos: [-2.2, 0.25, 9.8], rot: [0.22, 0, 0], color: 0x624a30 }, 1);
  for (const [bx, bz, col] of [[2.0, 8.4, 0x274d8e], [2.5, 8.7, 0x8c2e24], [-1.8, 8.5, 0x4b525a]]) {
    c.cyl('painted', 0.32, 0.32, 0.92, 12, { pos: [bx, 1.09, bz], color: col });
    c.cyl('snow', 0.33, 0.33, 0.07, 12, { pos: [bx, 1.58, bz], color: 0xe8f1fa });
  }
  // west annex (long low shed with concrete plinth & framed window)
  const annex = new PartCollector();
  annex.rbox('painted', 6.0, 3.4, 5.0, 0.06, { pos: [0, 1.7, 0], color: 0x7e4f34, topColor: 0x8e5c3e }, 2);
  annex.rbox('painted', 6.12, 0.28, 5.12, 0.03, { pos: [0, 0.14, 0], color: 0x696762 }, 1);
  addGableRoof(annex, 6.0, 5.0, 3.4, 0.98, 0.24, 0.30, 0.12, 0x3f3730, 0x71452d, 0.11);
  annex.box('painted', 1.6, 2.4, 0.1, { pos: [-1.5, 1.4, 2.53], color: 0x3b3f44 });
  annex.box('painted', 1.06, 0.96, 0.08, { pos: [1.6, 2.2, 2.51], color: 0x3b2a1e });
  annex.box('glow', 0.88, 0.78, 0.06, { pos: [1.6, 2.2, 2.53], glowIndex: 12 });
  pushSub(c, annex, [-6.9, 0, -0.6], 0, 1);
  // twin galvanized steel silos east side with concrete footings, seam rings, vertical flange & red-oxide roofs
  for (const sz of [-1.9, 2.9]) {
    c.cyl('painted', 2.34, 2.38, 0.42, 18, { pos: [6.6, 0.21, sz], color: 0x706e68 });
    c.cyl('metal', 2.2, 2.2, 10.2, 20, { pos: [6.6, 5.42, sz], color: 0x7e8790, topColor: 0xb6bec6 });
    for (let i = 0; i < 6; i++) {
      c.torus('metal', 2.22, 0.042, 6, 24, { pos: [6.6, 1.6 + i * 1.65, sz], rot: [Math.PI / 2, 0, 0], color: 0x5c646c });
    }
    c.box('metal', 0.12, 10.2, 0.14, { pos: [6.6, 5.42, sz + 2.2], color: 0x555d66 });
    c.cone('painted', 2.48, 1.6, 16, { pos: [6.6, 11.3, sz], color: 0x62291c, topColor: 0x783526 });
    c.torus('painted', 2.42, 0.06, 6, 18, { pos: [6.6, 10.52, sz], rot: [Math.PI / 2, 0, 0], color: 0x3b3f44 });
    c.cone('snow', 1.5, 1.0, 12, { pos: [6.6, 11.75, sz], color: 0xe8f1fa, topColor: 0xffffff });
    c.cyl('metal', 0.08, 0.08, 1.4, 7, { pos: [6.6, 12.6, sz], color: 0x4b525a });
  }
  // enclosed galvanized-steel grain conveyor gallery chute on grounded steel trestle legs
  {
    const a = new THREE.Vector3(7.6, 0.7, 5.6), b = new THREE.Vector3(3.4, 19.2, 3.4);
    const dir = b.clone().sub(a), len = dir.length();
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const eul = new THREE.Euler().setFromQuaternion(q);
    c.box('metal', 0.68, len, 0.52, { pos: [mid.x, mid.y, mid.z], rot: [eul.x, eul.y, eul.z], color: 0x646b73, topColor: 0x899199 });
    c.box('painted', 0.76, len, 0.12, { pos: [mid.x, mid.y, mid.z], rot: [eul.x, eul.y, eul.z], color: 0x3b3f44 });
    for (const t of [0.32, 0.60]) {
      const px = lerp(a.x, b.x, t), py = lerp(a.y, b.y, t), pz = lerp(a.z, b.z, t);
      c.cyl('painted', 0.30, 0.34, 0.38, 8, { pos: [px, 0.19, pz], color: 0x706e68 });
      c.beam('metal', [px - 0.24, 0.34, pz], [px - 0.24, py, pz], 0.065, 6, { color: 0x484f56 });
      c.beam('metal', [px + 0.24, 0.34, pz], [px + 0.24, py, pz], 0.065, 6, { color: 0x484f56 });
      c.beam('metal', [px - 0.24, py * 0.5, pz], [px + 0.24, py * 0.5, pz], 0.045, 5, { color: 0x484f56 });
    }
  }
  // office hut attached front-west of shaft
  const off = new PartCollector();
  off.rbox('painted', 3.2, 2.6, 2.6, 0.06, { pos: [0, 1.3, 0], color: cream }, 2);
  off.rbox('painted', 3.3, 0.26, 2.7, 0.03, { pos: [0, 0.13, 0], color: 0x696762 }, 1);
  addGableRoof(off, 3.2, 2.6, 2.6, 0.65, 0.20, 0.24, 0.11, 0x3f3730, 0xbcae90, 0.10);
  off.box('painted', 0.85, 1.95, 0.07, { pos: [-0.7, 1.1, 1.32], color: 0x1a5c52 });
  off.box('painted', 1.12, 0.96, 0.08, { pos: [0.8, 1.7, 1.30], color: 0x3b2a1e });
  off.box('glow', 0.92, 0.78, 0.06, { pos: [0.8, 1.7, 1.32], glowIndex: 12 });
  off.rbox('painted', 1.72, 0.42, 0.06, 0.02, { pos: [0, 2.23, 1.38], color: 0x2c2118 }, 1);
  off.signPlane(1.6, 0.36, R.office, { pos: [0, 2.23, 1.415] });
  off.cyl('metal', 0.07, 0.09, 0.85, 8, { pos: [1.0, 3.35, -0.5], color: 0x59616b });
  pushSub(c, off, [-3.4, 0, 5.3], 0.25, 1);
  // floodlight pole washing the mural + yard lamp
  c.cyl('metal', 0.06, 0.09, 6.5, 9, { pos: [5.2, 3.25, 8.2], color: 0x59616b });
  c.rbox('metal', 1.1, 0.4, 0.25, 0.04, { pos: [5.2, 6.6, 8.2], rot: [0.5, -0.4, 0], color: 0x33373d }, 1);
  c.cyl('glow', 0.3, 0.3, 0.08, 12, { pos: [5.05, 6.5, 8.0], rot: [1.1, -0.4, 0], glowIndex: 6 });
  lights.push({ pos: [5.1, 6.5, 8.0], color: 0xffe9c4 });
  addLantern(c, [-3.1, 2.2, 6.9], 0.13, 0);
  lights.push({ pos: [-3.1, 2.2, 6.9], color: 0xffb84d });
  snowMound(c, -5, 7.5, 1.4); snowMound(c, 8.5, -4.5, 1.5); snowMound(c, -8.5, 3.5, 1.3);
  return { merged: c.merge(), lights, steamEmitters: [], flicker: 1.4, signNight: 0.3 };
}
// ---------------------------------------------------------------------------
// Truck stop: pump canopy, diesel pumps, tyre shed, dhaba building, totem
// ---------------------------------------------------------------------------
function addTyre(c, pos, rot = [Math.PI / 2, 0, 0], r = 0.37) {
  c.torus('painted', r, 0.155, 8, 18, { pos, rot, color: 0x22242a, topColor: 0x34373f });
}
function buildTruckstop(R) {
  const c = new PartCollector();
  const lights = [];
  const steamEmitters = [];
  // Asphalt lot pad, curb, oil stains, parking lines, rain wetness & winter snow now live flush in world.js (uTruck).
  // main pump canopy (roof at 5.2 m on four columns with steel base guards & soffit ribs)
  for (const [cx2, cz2] of [[-7.4, -1.8], [7.4, -1.8], [-7.4, 5.8], [7.4, 5.8]]) {
    c.cyl('metal', 0.14, 0.16, 4.9, 12, { pos: [cx2, 2.45, cz2], color: 0x3b3f45 });
    c.rbox('painted', 0.44, 0.72, 0.44, 0.06, { pos: [cx2, 0.36, cz2], color: 0x9e9788, topColor: 0xb6afa0 }, 1);
    c.rbox('painted', 0.48, 0.08, 0.48, 0.02, { pos: [cx2, 0.74, cz2], color: 0x8a281d }, 1);
  }
  c.rbox('painted', 17.4, 0.32, 10.4, 0.06, { pos: [0, 5.28, 2.0], color: 0xd4cbb8, topColor: 0xe3dac8 }, 2);
  c.rbox('painted', 17.5, 0.56, 10.5, 0.05, { pos: [0, 4.96, 2.0], color: 0x8c281c }, 1);
  c.rbox('painted', 17.56, 0.07, 10.56, 0.015, { pos: [0, 5.14, 2.0], color: 0xe6dcc6 }, 1);
  c.rbox('painted', 17.56, 0.07, 10.56, 0.015, { pos: [0, 4.74, 2.0], color: 0x2c2f34 }, 1);
  addSnowPillow(c, 17.2, 10.2, 0.16, [0, 5.5, 2.0], [0, 0, 0], 905);
  addIcicles(c, [-8.4, 4.72, 7.28], [8.4, 4.72, 7.28], 20, 0.2, 910);
  // under-canopy light discs
  for (const lx of [-5.5, 0, 5.5]) for (const lz of [0, 4.2]) {
    c.cyl('glow', 0.26, 0.26, 0.07, 12, { pos: [lx, 5.0, lz], glowIndex: 6 });
  }
  lights.push({ pos: [-3.5, 4.6, 2], color: 0xeaf2ff });
  lights.push({ pos: [3.5, 4.6, 2], color: 0xeaf2ff });
  // pump islands: curb, bollards, two pumps each with hoses
  for (const ix of [-3.5, 3.5]) {
    c.rbox('painted', 3.6, 0.24, 1.3, 0.05, { pos: [ix, 0.2, 2], color: 0xcac2ae }, 1);
    for (const ex of [-1.65, 1.65]) for (const ez of [-0.45, 0.45]) {
      c.cyl('painted', 0.09, 0.09, 0.85, 9, { pos: [ix + ex, 0.62, 2 + ez], color: 0xf4c41c });
    }
    for (const px of [-0.85, 0.85]) {
      const X = ix + px;
      c.rbox('painted', 0.58, 1.38, 0.44, 0.07, { pos: [X, 1.0, 2], color: 0xc23a1e, topColor: 0xd94f3d }, 2);
      c.rbox('painted', 0.6, 0.18, 0.46, 0.03, { pos: [X, 1.72, 2], color: 0xe8dcc0 }, 1);
      c.signPlane(0.46, 0.85, R.pump, { pos: [X, 1.15, 2.235] });
      c.signPlane(0.46, 0.85, R.pump, { pos: [X, 1.15, 1.765], rot: [0, Math.PI, 0] });
      c.sphere('glow', 0.07, 8, 6, { pos: [X, 1.86, 2], glowIndex: 10 });
      // hose loop hanging on the side + nozzle
      c.tube('painted', [
        [X + 0.3, 1.55, 2.1], [X + 0.48, 1.15, 2.18], [X + 0.42, 0.72, 2.1], [X + 0.3, 0.95, 2.02],
      ], 0.028, 12, 6, { color: 0x1d1f24 });
      c.rbox('painted', 0.09, 0.24, 0.09, 0.02, { pos: [X + 0.33, 1.05, 2.08], rot: [0, 0, 0.3], color: 0x33373d }, 1);
    }
  }
  // dhaba / shop building back-left
  const shop = new PartCollector();
  shop.rbox('painted', 10, 3.9, 5, 0.07, { pos: [0, 1.95, 0], color: 0xe3d3ae, topColor: 0xece0c2 }, 2);
  shop.rbox('painted', 10.3, 0.3, 5.3, 0.05, { pos: [0, 0.4, 0], color: 0x8c2b1d }, 1);
  shop.rbox('painted', 10.4, 0.22, 5.4, 0.05, { pos: [0, 4.0, 0], color: 0x5d4a38 }, 1);
  shop.rbox('snow', 10.3, 0.14, 5.3, 0.05, { pos: [0, 4.18, 0], color: 0xe8f1fa, topColor: 0xffffff }, 1);
  shop.rbox('painted', 9.6, 0.85, 0.1, 0.03, { pos: [0, 3.45, 2.53], color: 0x7c1d12 }, 1);
  shop.signPlane(9.2, 0.72, R.main, { pos: [0, 3.45, 2.59] });
  for (const wx of [-3.4, -1.2, 1.2, 3.4]) {
    shop.rbox('glow', 1.5, 1.5, 0.07, 0.02, { pos: [wx, 1.7, 2.52], glowIndex: 12 }, 1);
    shop.box('painted', 0.06, 1.5, 0.04, { pos: [wx, 1.7, 2.57], color: 0x4a3220 });
    shop.box('painted', 1.5, 0.06, 0.04, { pos: [wx, 1.7, 2.57], color: 0x4a3220 });
    shop.rbox('snow', 1.6, 0.08, 0.16, 0.03, { pos: [wx, 0.92, 2.56], color: 0xe8f1fa }, 1);
  }
  shop.rbox('painted', 1.05, 2.3, 0.09, 0.03, { pos: [0, 1.35, 2.53], color: 0x1f6e5c }, 1);
  shop.sphere('metal', 0.045, 7, 5, { pos: [0.38, 1.35, 2.6], color: 0xd99b26 });
  shop.rbox('painted', 4.4, 0.14, 1.0, 0.04, { pos: [-2.3, 0.2, 2.9], color: 0xa89880 }, 1);
  pushSub(c, shop, [-4, 0, -8], 0, 1);
  lights.push({ pos: [-4, 2.0, -4.6], color: 0xffd9a0 });
  steamEmitters.push({ pos: [-8.2, 4.5, -9.5], count: 8, radius: 0.05, rise: 0.9, speed: 0.3 });
  c.cyl('metal', 0.09, 0.11, 0.9, 8, { pos: [-8.2, 4.35, -9.5], color: 0x59616b });
  // outdoor dhaba tables + benches in front of shop
  for (const tx of [-6.5, -2.0]) {
    c.rbox('painted', 1.3, 0.06, 0.8, 0.02, { pos: [tx, 0.72, -3.9], color: 0x8a5f36 }, 1);
    for (const lx of [-0.5, 0.5]) for (const lz of [-0.28, 0.28]) {
      c.box('painted', 0.07, 0.72, 0.07, { pos: [tx + lx, 0.36, -3.9 + lz], color: 0x6e4a2b });
    }
    c.rbox('snow', 1.25, 0.05, 0.75, 0.02, { pos: [tx, 0.77, -3.9], color: 0xe8f1fa }, 1);
    c.cyl('painted', 0.05, 0.045, 0.1, 8, { pos: [tx + 0.25, 0.83, -3.9], color: 0xc23a1e });
    addStool(c, [tx - 0.95, 0.05, -3.9], 1.2);
    addStool(c, [tx + 0.95, 0.05, -3.9], -0.4);
  }
  // tyre-repair shed back-right (weathered corrugated slate steel + dark plinth)
  const shed = new PartCollector();
  shed.rbox('painted', 7, 3.3, 5, 0.07, { pos: [0, 1.65, 0], color: 0x3b5862, topColor: 0x4b6a75 }, 2);
  shed.rbox('painted', 7.12, 0.26, 5.12, 0.03, { pos: [0, 0.13, 0], color: 0x5c5b57 }, 1);
  for (let i = 0; i < 9; i++) {
    shed.box('painted', 0.12, 3.1, 0.06, { pos: [-3.2 + i * 0.8, 1.75, 2.52], color: 0x2c434b });
  }
  shed.rbox('painted', 7.4, 0.16, 5.4, 0.04, { pos: [0, 3.42, 0], rot: [0, 0, 0], color: 0x473e34 }, 1);
  shed.rbox('snow', 7.3, 0.13, 5.3, 0.05, { pos: [0, 3.56, 0], color: 0xe8f1fa, topColor: 0xffffff }, 1);
  shed.rbox('painted', 3.4, 0.68, 0.08, 0.02, { pos: [-1.2, 2.85, 2.54], color: 0x2c2118 }, 1);
  shed.signPlane(3.3, 0.6, R.tyre, { pos: [-1.2, 2.85, 2.59] });
  shed.rbox('painted', 3.2, 2.5, 0.1, 0.03, { pos: [-1.2, 1.35, 2.53], color: 0x9aa4ae }, 1);
  for (let i = 0; i < 5; i++) shed.box('painted', 3.2, 0.045, 0.03, { pos: [-1.2, 0.5 + i * 0.48, 2.59], color: 0x6b747e });
  shed.rbox('glow', 1.0, 0.9, 0.06, 0.02, { pos: [2.2, 1.9, 2.53], glowIndex: 13 }, 1);
  shed.rbox('painted', 0.95, 2.1, 0.08, 0.03, { pos: [3.0, 1.25, 2.53], color: 0x6e3f1d }, 1);
  pushSub(c, shed, [8.5, 0, -7], 0, 1);
  lights.push({ pos: [8.5, 2.0, -4.0], color: 0xd8ecff });
  // tyre stacks + a tyre on a repair stand + leaning tyre
  for (const [tx, tz, n] of [[5.6, -3.6, 4], [4.7, -3.9, 3], [11.6, -3.4, 3]]) {
    for (let i = 0; i < n; i++) addTyre(c, [tx, 0.24 + i * 0.3, tz]);
    c.cyl('snow', 0.42, 0.42, 0.06, 14, { pos: [tx, 0.24 + n * 0.3, tz], color: 0xe8f1fa });
  }
  c.rbox('metal', 0.5, 0.7, 0.4, 0.03, { pos: [10.9, 0.45, -4.4], color: 0x8c2b1d }, 1);
  addTyre(c, [10.9, 1.05, -4.4], [0, 0.3, 0], 0.4);
  addTyre(c, [12.6, 0.42, -5.6], [0.35, 0.4, 0.15], 0.38);
  // price totem front-left corner
  c.cyl('metal', 0.09, 0.12, 6.4, 10, { pos: [-10.5, 3.2, 6.5], color: 0x59616b });
  c.rbox('painted', 1.7, 2.3, 0.22, 0.06, { pos: [-10.5, 5.4, 6.5], rot: [0, 0.35, 0], color: 0x7c1d3f }, 1);
  c.signPlane(1.55, 2.1, R.totem, { pos: [-10.5 + Math.sin(0.35) * 0.12, 5.4, 6.5 + Math.cos(0.35) * 0.12], rot: [0, 0.35, 0] });
  c.sphere('glow', 0.09, 8, 6, { pos: [-10.5, 6.72, 6.5], glowIndex: 1 });
  lights.push({ pos: [-10.5, 5.6, 6.5], color: 0xff9db8 });
  // lot light poles + traffic cones + drums + air/water machine
  for (const [lx, lz] of [[-12, -2], [12.5, 4], [0, 9.8]]) {
    c.cyl('metal', 0.06, 0.09, 6.0, 9, { pos: [lx, 3.0, lz], color: 0x59616b });
    c.rbox('metal', 0.9, 0.22, 0.3, 0.04, { pos: [lx, 6.05, lz], color: 0x33373d }, 1);
    c.cyl('glow', 0.16, 0.16, 0.05, 10, { pos: [lx, 5.92, lz], glowIndex: 6 });
    lights.push({ pos: [lx, 5.9, lz], color: 0xd8ecff });
  }
  for (const [cx3, cz3] of [[-6.2, 6.8], [6.0, 7.2], [2.2, -2.8], [11.8, -1.5]]) {
    c.cone('painted', 0.19, 0.55, 10, { pos: [cx3, 0.36, cz3], color: 0xe86a1e });
    c.cyl('painted', 0.13, 0.15, 0.1, 10, { pos: [cx3, 0.38, cz3], color: 0xf2f0e8 });
    c.rbox('painted', 0.34, 0.05, 0.34, 0.02, { pos: [cx3, 0.1, cz3], color: 0xd95f16 }, 1);
  }
  for (const [dx, dz, col] of [[-9.8, -5.6, 0x2e5aa8], [-9.1, -5.9, 0xb03a2e], [3.2, -5.4, 0x59616b]]) {
    c.cyl('painted', 0.3, 0.3, 0.9, 12, { pos: [dx, 0.53, dz], color: col });
    c.cyl('snow', 0.31, 0.31, 0.07, 12, { pos: [dx, 1.01, dz], color: 0xe8f1fa });
  }
  c.rbox('painted', 0.7, 1.25, 0.5, 0.06, { pos: [-1.2, 0.7, -5.2], color: 0xffd23e }, 1);
  c.signPlane(0.55, 0.4, R.pump, { pos: [-1.2, 1.05, -4.94] });
  snowMound(c, -13, 3, 1.6); snowMound(c, 13.5, -3.5, 1.5); snowMound(c, -13, -6, 1.4);
  return { merged: c.merge(), lights, steamEmitters, flicker: 0.1, signNight: 0.85 };
}

const BUILD = { garbaground: buildGarba, tornagate: buildToranagate, skatingrink: buildSkating, icefishing: buildIcefishing, market: buildMarket, haveli: buildHaveli, grainelevator: buildElevator, truckstop: buildTruckstop };
const _built = new Map();
export function createSetpiece(id, seed = 1) {
  const sh = getShared(), atlas = getAtlas(id); if (!_built.has(id)) _built.set(id, BUILD[id](atlas.rects)); const b = _built.get(id);
  const group = new THREE.Group(), glow = sh.glowBase.clone(), sign = atlas.mat.clone(), mats = { painted: sh.painted, metal: sh.metal, snow: sh.snow, glass: sh.glass, ice: b.iceMat || sh.ice, glow, sign };
  for (const [k, g] of Object.entries(b.merged)) { const m = new THREE.Mesh(g, mats[k]); m.castShadow = k !== 'glass' && k !== 'glow'; m.receiveShadow = true; group.add(m); }
  const puffs = []; for (const e of b.steamEmitters) for (let i = 0; i < e.count; i++) puffs.push({ e, o: i / e.count, a: Math.sin(i * 91.7 + seed) * 3 });
  let steam = null; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  if (puffs.length) { steam = new THREE.InstancedMesh(sh.steamGeo, sh.steamMat, puffs.length); steam.frustumCulled = false; group.add(steam); }
  return { group, spec: SETPIECES[id], lights: b.lights,
    update(t, night = 0) {
      const flk = 1 - b.flicker * 0.18 * (0.5 + 0.5 * Math.sin(t * 7.3 + seed));
      if (b.dayGlass) {
        const dn = THREE.MathUtils.clamp((night - 0.10) / 0.45, 0, 1);
        glow.color.setRGB(lerp(0.06, 1.0, dn), lerp(0.11, 0.96, dn), lerp(0.28, 0.90, dn));
        glow.roughness = lerp(0.08, 0.28, dn);
        glow.metalness = lerp(0.62, 0.05, dn);
        glow.envMapIntensity = lerp(1.7, 1.0, dn);
        glow.emissiveIntensity = dn * 2.4 * flk;
      } else {
        glow.emissiveIntensity = (0.35 + night * 2.6) * flk;
      }
      sign.emissiveIntensity = 0.04 + night * b.signNight;
      if (steam) { puffs.forEach((p, i) => { const f = (t * p.e.speed + p.o) % 1, r = p.e.radius + f * 0.35; v.set(p.e.pos[0] + Math.sin(p.a + t * 0.6) * r, p.e.pos[1] + f * p.e.rise, p.e.pos[2] + Math.cos(p.a + t * 0.5) * r); q.setFromAxisAngle(up, p.a + t * 0.3); s3.setScalar(Math.sin(f * Math.PI) * (0.5 + f)); steam.setMatrixAt(i, m4.compose(v, q, s3)); }); steam.instanceMatrix.needsUpdate = true; }
    },
    dispose() { glow.dispose(); sign.dispose(); if (steam) steam.dispose(); } };
}
