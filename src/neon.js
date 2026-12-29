// The big-city look after dark: neon over the doors, blade signs down the walls, LED billboards on the tall blocks, lit
// rooflines, and steam from the manholes. One picture sheet and three small meshes; every sign also throws its colour on
// the wall, the pavement and the wet road.
import * as THREE from 'three';
import { LEAN, leanTex } from './lean.js';
import { hash } from './world.js';
import { keyOf } from './landmarks.js';
import { Boards, market, WIDE, TALL } from './boards.js';
const FLAT = [['ગરમ ચા 24H', '#ff8a1f'], ['OPEN LATE', '#ff2f6d'], ['ફાફડા જલેબી', '#ffd21f'], ['BAR & GRILL', '#ff3b30'], ['KARAOKE', '#b45cff'], ['PIZZA SLICE', '#29e07a'], ['પાન હાઉસ', '#3ddc84'], ['TATTOO', '#19c8ff'], ['LIVE MUSIC', '#ff4fd8'], ['MOBILE REPAIR', '#4aa8ff'], ['ગરબા CLUB', '#ff5a1f'], ['ARCADE', '#8f6bff']];
const BLADE = [['HOTEL', '#ff3b30'], ['DINER', '#19c8ff'], ['CLUB', '#ff2fb0'], ['CHAI', '#ff9a1f'], ['PAAN', '#3ddc84'], ['LOANS', '#ffd21f'], ['DHABA', '#ff5a1f'], ['CINEMA', '#b45cff']];
const W = LEAN ? 1024 : 2048, FN = '"Baloo Bhai 2","Hind Vadodara",system-ui,sans-serif';
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
function sheet() { // 2048 square: 3x4 flat signs (each 682x170), 8 blades (170x520), 6 billboards (682x410)
  const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'); g.scale(W / 2048, W / 2048); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const tube = (fn, col, w) => { for (const [b, a, k] of [[30, .42, w * 1.85], [14, .75, w * 1.25], [0, 1, w]]) { g.save(); g.shadowColor = col; g.shadowBlur = b; g.globalAlpha = a; g.strokeStyle = g.fillStyle = col; g.lineWidth = k; fn(); g.restore(); } g.save(); g.strokeStyle = g.fillStyle = '#fffdf8'; g.globalAlpha = .9; g.lineWidth = w * .34; fn(1); g.restore(); };
  FLAT.forEach(([t, col], i) => { const x = (i % 3) * 682 + 341, y = Math.floor(i / 3) * 170 + 85; let s = 88; g.font = `800 ${s}px ${FN}`; while (g.measureText(t).width > 540) g.font = `800 ${s -= 4}px ${FN}`; tube(() => g.strokeText(t, x, y + 6), col, 5.5); if (i % 2) tube(() => { g.beginPath(); g.roundRect(x - 312, y - 66, 624, 132, 30); g.stroke(); }, FLAT[(i + 5) % 12][1], 4.5); else tube(() => { g.beginPath(); g.moveTo(x - 255, y + 62); g.lineTo(x + 255, y + 62); g.stroke(); }, FLAT[(i + 3) % 12][1], 4.5); });
  BLADE.forEach(([t, col], i) => { const x = i * 170 + 85, y = 700; g.fillStyle = '#090a0f'; g.beginPath(); g.roundRect(x - 70, y + 8, 140, 504, 22); g.fill(); tube(() => { g.beginPath(); g.roundRect(x - 62, y + 16, 124, 488, 18); g.stroke(); }, col, 4.5); const n = t.length, h = 440 / n; g.font = `800 ${Math.min(92, h * 1.02)}px ${FN}`; for (let k = 0; k < n; k++) tube(() => g.strokeText(t[k], x, y + 44 + h * (k + .5) + 6), k % 2 ? '#ffe9c9' : col, 5.5); });

  // Six composed LED billboards with vector illustration, framing, callout badges & small print
  const bill = (i, a, b, fn) => {
    const x = (i % 3) * 682, y = 1228 + Math.floor(i / 3) * 410;
    g.save();
    g.beginPath(); g.rect(x + 2, y + 2, 678, 406); g.clip();
    const q = g.createLinearGradient(x, y, x + 682, y + 410); q.addColorStop(0, a); q.addColorStop(1, b);
    g.fillStyle = q; g.fillRect(x, y, 682, 410);
    // Subtle corner framing
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 3; g.strokeRect(x + 14, y + 14, 654, 382);
    g.translate(x + 341, y + 205);
    fn();
    g.restore();
  };
  const txt = (t, s, x, y, col, w = 420, al = 'center', font = FN) => {
    g.save(); g.textAlign = al; g.font = `800 ${s}px ${font}`;
    while (s > 12 && g.measureText(t).width > w) { s -= 3; g.font = `800 ${s}px ${font}`; }
    g.fillStyle = col; g.fillText(t, x, y); g.restore();
  };
  const pill = (t, x, y, pw, ph, bg, fg, sz = 20) => {
    g.save(); g.fillStyle = bg; g.beginPath(); g.roundRect(x - pw / 2, y - ph / 2, pw, ph, ph / 2); g.fill();
    txt(t, sz, x, y + 1, fg, pw - 20); g.restore();
  };
  const footer = (t, col = 'rgba(255,255,255,0.78)') => {
    g.save(); g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(-339, 152, 678, 52);
    txt(t, 17, 0, 178, col, 630, 'center', '"Helvetica Neue",Arial,sans-serif'); g.restore();
  };

  // 0: Garam Chai — illustrated clay kulhad cup with sunburst & steam
  bill(0, '#4a1208', '#c44b12', () => {
    const rad = g.createRadialGradient(-185, -10, 12, -185, -10, 210);
    rad.addColorStop(0, 'rgba(255,214,102,0.55)'); rad.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = rad; g.fillRect(-339, -203, 678, 406);
    // Sun rays
    g.save(); g.translate(-185, 25); g.strokeStyle = 'rgba(255,220,140,0.22)'; g.lineWidth = 4;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(Math.cos(a) * 58, Math.sin(a) * 58); g.lineTo(Math.cos(a) * 140, Math.sin(a) * 140); g.stroke(); }
    // Clay kulhad cup
    g.fillStyle = '#a85a2a'; g.beginPath(); g.moveTo(-58, -32); g.lineTo(58, -32); g.lineTo(40, 82); g.lineTo(-40, 82); g.closePath(); g.fill();
    g.fillStyle = '#d48248'; g.beginPath(); g.ellipse(0, -32, 58, 13, 0, 0, 7); g.fill();
    g.fillStyle = '#4f240e'; g.beginPath(); g.ellipse(0, -32, 48, 8, 0, 0, 7); g.fill();
    g.strokeStyle = '#ffd996'; g.lineWidth = 4; g.beginPath(); g.moveTo(-50, 10); g.lineTo(50, 10); g.stroke();
    // Swirling steam
    g.strokeStyle = 'rgba(255,244,216,0.82)'; g.lineWidth = 6; g.lineCap = 'round';
    for (const sx of [-24, 0, 24]) { g.beginPath(); g.moveTo(sx, -48); g.bezierCurveTo(sx - 18, -82, sx + 18, -110, sx, -142); g.stroke(); }
    g.restore();
    pill('REGINA WINTER SPECIAL', 110, -120, 280, 34, '#ffd23f', '#3a0e05', 16);
    txt('ગરમ ચા', 120, 110, -35, '#fff4d8', 380);
    txt('ઠંડું રેજાઈના', 54, 110, 52, '#ffd23f', 370);
    txt('FRESH MASALA CHAI · $2.49', 26, 110, 112, '#ffe8b8', 370);
    footer('13TH AVE & ALBERT ST  ·  OPEN 24 HOURS  ·  DINE-IN & DRIVE-THRU');
  });

  // 1: Garba Night — mandala rosette, crossed dandiya & festoon lights
  bill(1, '#14062b', '#4d1599', () => {
    // Festive mandala behind right edge
    g.save(); g.translate(-210, -10); g.strokeStyle = 'rgba(255,210,63,0.32)'; g.lineWidth = 3;
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; g.beginPath(); g.ellipse(Math.cos(a) * 62, Math.sin(a) * 62, 54, 18, a, 0, 7); g.stroke(); }
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill();
    // Crossed dandiya sticks
    g.lineCap = 'round'; g.lineWidth = 14;
    g.strokeStyle = '#ff4fd8'; g.beginPath(); g.moveTo(-66, 62); g.lineTo(66, -62); g.stroke();
    g.strokeStyle = '#38f2ff'; g.beginPath(); g.moveTo(66, 62); g.lineTo(-66, -62); g.stroke();
    g.restore();
    // Fairy lights arc at top
    g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-339, -155); g.quadraticCurveTo(0, -105, 339, -155); g.stroke();
    for (let k = 0; k < 17; k++) {
      const u = k / 16, bx = -320 + u * 640, by = -153 + Math.sin(u * Math.PI) * 28;
      g.fillStyle = `hsl(${k * 38},95%,68%)`; g.beginPath(); g.arc(bx, by, 5.5, 0, 7); g.fill();
    }
    pill('THIS FRIDAY · 9 PM TO LATE', 100, -108, 300, 34, '#ff4fd8', '#ffffff', 16);
    txt('GARBA', 124, 100, -32, '#ffd21f', 390);
    txt('ALL NIGHT · આખી રાત', 44, 100, 50, '#ffffff', 380);
    txt('LIVE DHOL · FREE PARKING', 25, 100, 106, '#a0f0ff', 380);
    footer('CONEXUS ARTS CENTRE  ·  TICKETS $15 AT DOOR  ·  GUJARATI SAMAJ REGINA');
  });

  // 2: Flights Vadodara -> Regina — globe horizon, route arc & vector jet
  bill(2, '#021526', '#0b5ca3', () => {
    // Globe curve
    g.fillStyle = '#07365e'; g.beginPath(); g.arc(0, 410, 470, 0, 7); g.fill();
    g.strokeStyle = 'rgba(127,227,255,0.32)'; g.lineWidth = 2;
    g.beginPath(); g.arc(0, 410, 470, 0, 7); g.stroke();
    // Dashed route arc
    g.save(); g.setLineDash([12, 10]); g.strokeStyle = '#ffd23f'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-225, 86); g.quadraticCurveTo(0, -110, 225, 58); g.stroke(); g.restore();
    // Route pins
    for (const [px, py, code] of [[-225, 86, 'BDQ'], [225, 58, 'YQR']]) {
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(px, py, 9, 0, 7); g.fill();
      txt(code, 28, px, py + 32, '#7fe3ff', 100, 'center', '"Helvetica Neue",Arial,sans-serif');
    }
    // Modern jet silhouette
    g.save(); g.translate(18, -14); g.rotate(-0.08);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(-64, 0); g.lineTo(54, -8); g.quadraticCurveTo(78, 0, 54, 10); g.lineTo(-64, 10); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-10, -2); g.lineTo(-42, -38); g.lineTo(-20, -38); g.lineTo(22, -2); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-58, 0); g.lineTo(-76, -24); g.lineTo(-56, -24); g.lineTo(-36, 0); g.closePath(); g.fill();
    g.restore();
    pill('NON-STOP CONNECTIONS', 0, -142, 270, 32, '#ffd23f', '#021a2e', 16);
    txt('વડોદરા  →  REGINA', 76, 0, -76, '#ffffff', 600);
    txt('FROM $899 ONE-WAY', 32, 0, 114, '#ffe58a', 460);
    footer('REGINA INTERNATIONAL (YQR)  ·  BOOK ONLINE  ·  TAXES & WINTER FEES APPLY');
  });

  // 3: Drift Night — sleek car silhouette & light trails
  bill(3, '#070709', '#2b060a', () => {
    // Checkered flag strip left
    for (let r = 0; r < 10; r++) for (let k = 0; k < 2; k++) {
      g.fillStyle = (r + k) % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(255,42,42,0.22)';
      g.fillRect(-325 + k * 18, -190 + r * 36, 18, 36);
    }
    // Red speed light trails
    g.strokeStyle = '#ff2a2a'; g.lineWidth = 8; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      g.globalAlpha = 0.45 + k * 0.25;
      g.beginPath(); g.moveTo(-280, 92 + k * 18); g.bezierCurveTo(-110, 42 + k * 18, 80, 118 - k * 8, 290, 56 + k * 14); g.stroke();
    }
    g.globalAlpha = 1;
    // Sleek coupe silhouette
    g.save(); g.translate(150, 74); g.scale(1.15, 1.15);
    g.fillStyle = '#0d0e12'; g.strokeStyle = '#ff3b30'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-98, 12); g.lineTo(-92, -6); g.lineTo(-50, -16); g.lineTo(-10, -34); g.lineTo(44, -30); g.lineTo(86, -8); g.lineTo(100, 12); g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(86, -2, 10, 6);
    g.fillStyle = '#ff2a2a'; g.fillRect(-94, -4, 10, 6);
    for (const wx of [-56, 56]) { g.fillStyle = '#1d1f26'; g.beginPath(); g.arc(wx, 12, 16, 0, 7); g.fill(); g.strokeStyle = '#888'; g.lineWidth = 2; g.stroke(); }
    g.restore();
    pill('MIDNIGHT MEET · 12:00 AM', -95, -122, 300, 34, '#ff2a2a', '#ffffff', 16);
    txt('DRIFT NIGHT', 94, -95, -48, '#ffffff', 420);
    txt('રાત્રે 12 વાગે · DEWDNEY', 42, -95, 22, '#ff6b57', 410);
    footer('QUEEN CITY PERFORMANCE  ·  SNOW TYRES RECOMMENDED  ·  SPECTATORS FREE');
  });

  // 4: I LOVE REGINA — editorial poster with prairie sky & Legislative dome silhouette
  bill(4, '#f7f4ec', '#e8dfd0', () => {
    // Horizon skyline band
    g.fillStyle = '#1b365d';
    g.fillRect(-339, 80, 678, 76);
    // Simplified Saskatchewan Legislative dome silhouette
    g.fillStyle = '#1b365d';
    g.fillRect(-100, 56, 200, 26);
    g.beginPath(); g.arc(0, 56, 38, Math.PI, 0); g.fill();
    g.fillRect(-3, 2, 6, 24);
    g.fillRect(-260, 42, 48, 40); g.fillRect(-200, 26, 36, 56); g.fillRect(190, 38, 52, 44);
    // Crisp heart
    g.fillStyle = '#d81b2a';
    g.beginPath(); g.moveTo(22, -6); g.bezierCurveTo(-56, -64, -48, -138, 0, -138); g.quadraticCurveTo(22, -138, 22, -110); g.quadraticCurveTo(22, -138, 44, -138); g.bezierCurveTo(92, -138, 100, -64, 22, -6); g.fill();
    txt('I', 132, -84, -74, '#141923', 80, 'center', 'Georgia,serif');
    txt('REGINA', 92, 0, 12, '#141923', 560, 'center', 'Georgia,serif');
    txt('QUEEN CITY · WINTER 2026', 22, 160, -82, '#8b2626', 280, 'center', '"Helvetica Neue",Arial,sans-serif');
    footer('VISIT REGINA  ·  SASKATCHEWAN, CANADA  ·  #WARMCHAIREGINA', '#fff8eb');
  });

  // 5: Sev Usal — illustrated bowl, chili accents & price callout
  bill(5, '#03291d', '#0b6e4a', () => {
    // Ornate corner brackets
    g.strokeStyle = '#ffd23f'; g.lineWidth = 4;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      g.beginPath(); g.moveTo(sx * 310, sy * 125); g.lineTo(sx * 310, sy * 170); g.lineTo(sx * 260, sy * 170); g.stroke();
    }
    // Illustrated bowl of sev usal
    g.save(); g.translate(-195, 16);
    g.fillStyle = '#c84b18'; g.beginPath(); g.ellipse(0, -12, 86, 28, 0, 0, 7); g.fill();
    g.fillStyle = '#f2c14e'; for (let i = 0; i < 16; i++) g.fillRect(-52 + (i * 19 % 104), -24 + (i * 11 % 22), 18, 3);
    g.fillStyle = '#f5f0e6'; g.beginPath(); g.arc(0, -6, 92, 0, Math.PI); g.closePath(); g.fill();
    g.fillStyle = '#0e5238'; g.fillRect(-90, 8, 180, 12);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 5; g.lineCap = 'round';
    for (const sx of [-28, 0, 28]) { g.beginPath(); g.moveTo(sx, -50); g.quadraticCurveTo(sx - 12, -78, sx, -104); g.stroke(); }
    g.restore();
    // Price starburst circle
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(255, -88, 52, 0, 7); g.fill();
    txt('$9.99', 30, 255, -96, '#08281c', 90);
    txt('COMBO', 16, 255, -66, '#8a1c1c', 90);
    txt('સેવ ઉસળ', 102, 70, -28, '#fff6d2', 360);
    txt('તીખું · મસાલેદાર · 24H', 42, 70, 56, '#ffd23f', 370);
    footer('VADODARA STYLE  ·  SERVED WITH PAV, ONIONS & GREEN CHUTNEY');
  });

  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return leanTex(t);
}
export class Neon {
  constructor(G) { this.G = G; this.lamps = []; this.st = 0; this.steam = []; this.build(); }
  build() {
    const G = this.G, M = G.M, cx = G.places.cornwall?.x ?? 0, cz = G.places.cornwall?.z ?? 0, P = [], U = [], K = [], I = [], hp = [], hc = [], hu = [], hi = []; let n = 0; const max = LEAN ? 170 : 760;
    const quad = (o, a, b, w, h, uv, kind, seed) => { const i = P.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(o[0] + a[0] * s * w / 2 + b[0] * t * h / 2, o[1] + a[1] * s * w / 2 + b[1] * t * h / 2, o[2] + a[2] * s * w / 2 + b[2] * t * h / 2); U.push(s < 0 ? uv[0] : uv[2], t < 0 ? uv[1] : uv[3]); K.push(kind, seed); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const halo = (o, a, b, w, h, col, k) => { const i = hp.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { hp.push(o[0] + a[0] * s * w / 2 + b[0] * t * h / 2, o[1] + a[1] * s * w / 2 + b[1] * t * h / 2, o[2] + a[2] * s * w / 2 + b[2] * t * h / 2); hu.push(s, t); hc.push(col[0] * k, col[1] * k, col[2] * k); } hi.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const BD = this.boards = new Boards(G);
    for (const b of M.blds) if (!keyOf(b)) if (b.h > 4.4 && market(b.x, b.z) || b.h > 4.4 && [0, 1, 2, 3].some(i => market(b.x + [24, -24, 0, 0][i], b.z + [0, 0, 24, -24][i]))) { const p = b.p, m = p.length / 2; for (let f = 0; f < m; f++) { // the night market: every wall on those two streets, but none on a real building that is modelled (src/landmarks.js)
      const j = (f + 1) % m, x0 = p[f * 2], z0 = p[f * 2 + 1], le = Math.hypot(p[j * 2] - x0, p[j * 2 + 1] - z0); if (le < 3) continue; const tx = (p[j * 2] - x0) / le, tz = (p[j * 2 + 1] - z0) / le, mx = (x0 + p[j * 2]) / 2 + tz * 7, mz = (z0 + p[j * 2 + 1]) / 2 - tx * 7; if (!market(mx, mz)) continue; const q = G.roads.near(mx, mz, null, 1); if (!q || q.d > 9) continue; BD.wall(x0, z0, tx, tz, le, b.h); } }
    const L = M.blds.filter(b => (b.k === 2 || b.k === 3 && b.h > 8 || b.k === 4) && b.h > 3.6 && !keyOf(b)).map(b => ({ b, d: Math.hypot(b.x - cx, b.z - cz) })).sort((p, q) => p.d - q.d), UP = [0, 1, 0];
    for (const { b, d } of L) {
      if (n >= max) break; const r = hash(b.x, b.z, 71), r2 = hash(b.z, b.x, 72), p = b.p, m = p.length / 2; if (r > (d < 650 ? .9 : d < 1500 ? .34 : .18)) continue; let wall = 0;
      for (let f = 0; f < m; f++) { const j = (f + 1) % m, x0 = p[f * 2], z0 = p[f * 2 + 1], le = Math.hypot(p[j * 2] - x0, p[j * 2 + 1] - z0); if (le < 5 || wall > 3 || market((x0 + p[j * 2]) / 2 + (p[j * 2 + 1] - z0) / le * 7, (z0 + p[j * 2 + 1]) / 2 - (p[j * 2] - x0) / le * 7) && !(b.k !== 2 && b.h > 22 && le > 13)) continue; if (f !== b.f) { if (d > 900) continue; const ox = (p[j * 2 + 1] - z0) / le, oz = -(p[j * 2] - x0) / le, q = G.roads.near((x0 + p[j * 2]) / 2 + ox * 9, (z0 + p[j * 2 + 1]) / 2 + oz * 9, e => e.main, 1); if (!q || q.d > 11) continue; } wall++;
      const slots = d < 700 ? Math.min(3, 1 + Math.floor(le / 15)) : 1; for (let sl = 0; sl < slots; sl++) this.sign(b, d, f, sl, slots, { r: hash(b.x + f * 3.1, b.z + sl * 7.7, 71), r2: hash(b.z + sl, b.x + f, 72), x0, z0, le, tx: (p[j * 2] - x0) / le, tz: (p[j * 2 + 1] - z0) / le, m, p, quad, halo, UP, first: wall === 1 && !sl }), n++; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('kd', new THREE.Float32BufferAttribute(K, 2)); { const c = new Float32Array(P.length); g.setAttribute('rc', new THREE.BufferAttribute(c, 3)); this.rc(g, K, U, c); } g.setIndex(I);
    this.u = { m: { value: sheet() }, t: G.U.time, k: { value: 0 }, fc: { value: new THREE.Color() }, fd: { value: 0 } };
    this.signs = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'attribute vec2 kd; attribute vec3 rc; varying vec2 u,q; varying vec3 c; varying float z; void main(){ u=uv; q=kd; c=rc; vec4 v=viewMatrix*vec4(position,1.); z=-v.z; gl_Position=projectionMatrix*v; }',
      fragmentShader: `uniform sampler2D m; uniform float t,k,fd; uniform vec3 fc; varying vec2 u,q; varying vec3 c; varying float z;
        void main(){ vec4 o; float on=mix(.34,1.,k);
          if(q.x<-.5){ o=vec4(c*2.0*k,1.); if(k<.03)discard; }
          else if(q.x>.5){ float n=q.x-1.+t/7.+q.y, a=floor(n), f=fract(n), i=mod(a,6.); // six ads, one wiped over the other
            if(f>.94&&u.x<(f-.94)/.06)i=mod(i+1.,6.); vec2 p=vec2((mod(i,3.)+u.x*.992+.004)/3.,1.-(1228.+410.*(floor(i/3.)+1.-u.y*.985-.007))/2048.); o=vec4(texture2D(m,p).rgb,1.);
            float vig=1.-0.28*dot((u-.5)*vec2(1.4,1.2),(u-.5)*vec2(1.4,1.2)); o.rgb*=mix(.58,1.55,k)*vig;
            vec2 g=fract(u*vec2(240.,144.))-.5; float far=smoothstep(26.,9.,z); o.rgb*=mix(1.,1.5*smoothstep(.62,.2,length(g)),far); vec2 e=min(u,1.-u); if(min(e.x*1.66,e.y)<.012)o.rgb=vec3(.015); }
          else { o=texture2D(m,u); float bad=step(.86,fract(q.y*37.)), fl=1.-bad*step(.55,sin(t*31.)*sin(t*7.3+q.y*50.))*.8; o.rgb*=on*mix(.8,1.7,k)*fl/max(o.a,.3); if(o.a<.02)discard; float gy=dot(o.rgb,vec3(.3,.59,.11)); o.rgb=mix(vec3(gy)*.7+o.rgb*.3,o.rgb,k); o.a*=mix(smoothstep(.45,.95,o.a),1.,k); } // by day only the unlit tubes show
          float h=exp(-z*z*fd*fd); gl_FragColor=abs(q.x)>.5?vec4(mix(fc,o.rgb,h),1.):vec4(o.rgb,o.a*h);
          #include <colorspace_fragment>
        }` }));
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(hu, 2)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.setIndex(hi);
    this.halo = new THREE.Mesh(hg, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'attribute vec3 color; varying vec2 u; varying vec3 c; varying float z; void main(){ u=uv; c=color; vec4 v=viewMatrix*vec4(position,1.); z=-v.z; gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform float k,fd; varying vec2 u; varying vec3 c; varying float z; void main(){ float d=1.-min(1.,length(u)); gl_FragColor=vec4(c*d*d*d*(.25+.75*d)*k*.5*exp(-z*z*fd*fd),0.); }' }));
    for (const m of [this.signs, this.halo]) { m.frustumCulled = false; m.matrixAutoUpdate = false; G.scene.add(m); } BD.build(this.u); this.halo.renderOrder = 6.6; this.signs.renderOrder = 7;
    for (let i = 0; i < M.adj.length; i++) if (M.adj[i].length >= 3) { const x = M.nodes[i * 2], z = M.nodes[i * 2 + 1]; if (Math.hypot(x - cx, z - cz) < 900 && hash(x, z, 5) < .55) this.steam.push([x + hash(x, z, 6) * 5 - 2.5, z + hash(z, x, 7) * 5 - 2.5]); }
  }
  sign(b, d, f, sl, slots, { r, r2, x0, z0, le, tx, tz, m, p, quad, halo, UP, first }) {
      const nx = tz, nz = -tx, A = [-tx, 0, -tz], at = (s, y, o) => [x0 + tx * s + nx * o, y, z0 + tz * s + nz * o], pool = (s, col, k) => { const q = at(s, .06, 2.3); halo(q, A, [nx, 0, nz], 9, 6.4, col, k); const g = at(s, .06, 1.1); this.lamps.push({ x: q[0], y: 3.6, z: q[2], c: col.map(v => v * .9), gx: g[0], gz: g[2], sy: this.sy, k: this.sk }); };
      if (b.k !== 2 && b.h > 15 && le > 13 && sl === 0) { // LED wall
        const w = Math.min(le * .62, 15), h = w * .6, y = Math.min(b.h - h / 2 - 1.5, 7.5 + h / 2 + r2 * 5), s = le * (.35 + r2 * .3), i = Math.floor(r2 * 6); quad(at(s, y, .35), A, UP, w, h, [0, 0, 1, 1], 1 + i, r2 * 9); const col = lin(['#ff7a3a', '#a050ff', '#3aa8ff', '#ff3a3a', '#ffe9d9', '#2ee08a'][i]); halo(at(s, y, .2), A, UP, w * 1.7, h * 1.9, col, .16); this.sy = y; this.sk = 60; pool(s, col, .12);
        const e = lin(['#19c8ff', '#ff2f7d', '#ff9a1f', '#a04bff'][Math.floor(r * 40) % 4]); if (first) for (let q = 0; q < m; q++) { const k = (q + 1) % m, ax = p[q * 2], az = p[q * 2 + 1], bx = p[k * 2], bz = p[k * 2 + 1], ll = Math.hypot(bx - ax, bz - az); if (ll < 3) continue; const ux = (bx - ax) / ll, uz = (bz - az) / ll; quad([(ax + bx) / 2 + uz * .22, b.h + .02, (az + bz) / 2 - ux * .22], [-ux, 0, -uz], UP, ll, .16, [e[0], e[1], e[2], 0], -1, r); }
        return;
      }
      if (r2 < .55 && b.h > 7) { const S = TALL[Math.floor(r * 977) % TALL.length], h = Math.min(4.4, b.h - 4), w = h * S.w / S.h, s = le * (slots > 1 ? (sl + .5) / slots : r < .3 ? .12 : .88), y = 3.9 + h / 2; this.boards.hang(S, at(s, 0, 0), [nx, 0, nz], w, y, .3, r); halo(at(s, y, .06), A, UP, 5, h * 1.7, S.glow, .12); this.sy = y; this.sk = 0; pool(s, S.glow, .1); }
      else { const S = WIDE[Math.floor(r * 977) % WIDE.length], w = Math.min(le * .7, 4.8), h = w * S.h / S.w, s = le * (sl + .3 + r2 * .4) / slots, y = Math.min(b.h - .8, b.h > 6.6 ? 5.4 : 4.4); this.boards.flat(S, at(s, 0, 0), [nx, 0, nz], w, y, r2, .3); halo(at(s, y, .1), A, UP, w * 1.7, 3.6, S.glow, .12); this.sy = y; this.sk = 0; pool(s, S.glow, .1); }
  }
  rc(g, K, U, c) { for (let i = 0; i < K.length / 2; i += 4) if (K[i * 2] < 0) { const col = [U[i * 2], U[i * 2 + 1], U[i * 2 + 2]]; for (let v = 0; v < 4; v++) c.set(col, (i + v) * 3); } }
  update(dt) {
    const G = this.G, n = G.inside ? 0 : G.U.night.value, f = G.scene.fog; this.u.k.value = n; this.u.fc.value.copy(f.color); this.u.fd.value = f.density; this.signs.visible = !G.inside; this.halo.visible = n > .04; if (this.boards.mesh) this.boards.mesh.visible = !G.inside; if (G.inside) return;
    if ((this.st -= dt) < 0) { this.st = 1; const F = G.focus; this.now = this.steam.filter(([x, z]) => Math.hypot(x - F.x, z - F.z) < 95).slice(0, LEAN ? 1 : 4); }
    const warm = G.sky.temp > 22 && n < .3 ? 0 : 1; if (warm && this.now) for (const [x, z] of this.now) if (Math.random() < dt * 9) G.fx.emit(x + Math.random() - .5, .1, z + Math.random() - .5, .35 + Math.random() * .3, .9 + Math.random() * .7, .15, .5 + Math.random() * .4, 2.6, .13, 5, -.12);
  }
}
