// Trees (grown by tools/blender/trees.py), prairie grass, shrubs, flowers, and distant treeline silhouettes.
import { SZ, SEASONS, onSeason } from './season.js';
import { LEAN } from './lean.js';
import { LITE } from './power.js';
import { FIR_SPECS, buildFir } from './fir.js';
import * as THREE from 'three';

const LOW = LEAN || LITE > 0;
const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
let forest = null;
let extraTex = null;

const img = u => fetch(import.meta.env.BASE_URL + u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.blob(); }).then(createImageBitmap);
const mkTex = (c, w, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (w) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------------------------------------------------------------- trees

const SPECIES = ['elm', 'ash', 'aspen', 'spruce'];
const PAD = .02; // border of a twig picture that no card reaches: the opaque dot for bark sits in one

// Fill fully-transparent (a === 0) pixels' RGB with each quadrant's matching foliage/twig color (keeping a === 0)
// so WebGL linear filtering and mipmap generation never blend twigs or leaves toward pure black (0,0,0).
function bleedAtlasTex(canvas, colors, wrap = false) {
  const W = canvas.width, H = canvas.height, HW = W >> 1, HH = H >> 1;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.getImageData(0, 0, W, H);
  const d = imgData.data;
  for (let y = 0; y < H; y++) {
    const row = (y >= HH ? 2 : 0);
    const base = y * W;
    for (let x = 0; x < W; x++) {
      const i = (base + x) * 4;
      const a = d[i + 3];
      if (a === 0) {
        const c = colors[row + (x >= HW ? 1 : 0)];
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
      } else if (a < 245) {
        // Undo slight Canvas2D edge darkening on semi-transparent anti-aliased strokes
        const c = colors[row + (x >= HW ? 1 : 0)];
        const t = 1 - a / 255;
        d[i] = Math.min(255, Math.round(d[i] * (1 - t * 0.5) + c[0] * t * 0.5));
        d[i + 1] = Math.min(255, Math.round(d[i + 1] * (1 - t * 0.5) + c[1] * t * 0.5));
        d[i + 2] = Math.min(255, Math.round(d[i + 2] * (1 - t * 0.5) + c[2] * t * 0.5));
      }
    }
  }
  const tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  if (wrap) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
function atlasBleedColors(leafy) {
  // Quadrant order matching canvas top-left(0), top-right(1), bot-left(2), bot-right(3)
  const dec = leafy ? [150, 166, 120] : [126, 118, 108];
  return [dec, dec, dec, [64, 90, 68]];
}

// The twig pictures, one quarter each: elm, ash, aspen, spruce bough. The stem starts at the bottom middle.
function twigAtlas(S, season, leafImg) {
  const c = cv(S, S), g = c.getContext('2d'), C = S / 2, r = rng(907);
  const snowy = season === 'snow', leafy = season === 'leaf';
  const cell = (i, draw) => {
    g.save(); g.translate((i % 2) * C, (i >> 1) * C); g.beginPath(); g.rect(C * PAD, C * PAD, C * (1 - 2 * PAD), C * (1 - 2 * PAD)); g.clip(); g.scale(C / 512, C / 512); g.lineCap = 'round'; draw(); g.restore();
  };
  const line = (x0, y0, x1, y1, w, col, kink = .12) => {
    const l = Math.hypot(x1 - x0, y1 - y0);
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2 + (r() - .5) * l * kink * 2, (y0 + y1) / 2 + (r() - .5) * l * kink * 2, x1, y1); g.stroke();
    if (snowy && w > 4 && Math.abs(x1 - x0) > l * .45) { g.strokeStyle = 'rgba(226,232,240,.75)'; g.lineWidth = w * .42; g.beginPath(); g.moveTo(x0, y0 - w * .42); g.lineTo(x1, y1 - w * .42); g.stroke(); }
  };
  const bud = (x, y, a, rx, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, rx * 1.7, a, 0, 6.283); g.fill(); };
  const leaf = (x, y, a, L) => {
    const v = 150 + r() * 90;
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v * .92},${v},${v * .72})`; g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(L * .55, -L * .45, 0, -L * 1.25); g.quadraticCurveTo(-L * .55, -L * .45, 0, 0); g.fill(); g.restore();
  };
  // shoots with side shoots; `pairs` for ash, which buds two at a time
  const spray = (o) => {
    const tips = [];
    const grow = (x, y, a, l, w, depth) => {
      const n = o.joints;
      let px = x, py = y;
      for (let i = 0; i < n; i++) {
        const aa = a + (i % 2 ? 1 : -1) * o.zig + (r() - .5) * .18, X = px + Math.sin(aa) * l / n, Y = py - Math.cos(aa) * l / n;
        line(px, py, X, Y, Math.max(o.min, w * (1 - i / n * .4)), depth ? '#787067' : '#8a8176');
        px = X; py = Y;
        if (depth > 0 && i < n - 1 || depth > 0 && o.pairs) {
          for (const s of o.pairs ? [-1, 1] : [i % 2 ? 1 : -1]) if (r() < o.fill) grow(px, py, aa + s * (o.spread + (r() - .5) * .35), l * (o.short + r() * .18) * (1 - i / n * .35), w * .58, depth - 1);
        }
        if (!depth) { tips.push([px, py, aa]); if (r() < .5) bud(px + (r() - .5) * 6, py, aa, o.bud * .5, '#5b534b'); }
      }
      bud(px, py, a, o.bud * .75, '#61584f'); tips.push([px, py, a]);
    };
    for (const a of o.shoots) grow(256, 512, a + (r() - .5) * .15, o.len * (a ? .72 : 1), o.width, 2);
    return tips;
  };
  const dress = (tips, n, L) => { if (leafy) for (let i = 0; i < n; i++) { const [x, y] = tips[Math.floor(r() * tips.length)]; leaf(x + (r() - .5) * 46, y + (r() - .5) * 46, r() * 6.28, L * (.7 + r() * .6)); } };
  cell(0, () => dress(spray({ shoots: [0, -.55, .6], len: 420, width: 7.5, joints: 5, zig: .22, spread: .95, short: .34, fill: .7, min: 3.0, bud: 3 }), 240, 34));
  cell(1, () => {
    const tips = spray({ shoots: [0, -.62, .62], len: 400, width: 9.5, joints: 3, zig: .05, spread: .85, short: .36, fill: .6, min: 3.4, bud: 4, pairs: true });
    if (leafy && leafImg) for (let i = 0; i < 70; i++) { const [x, y, a] = tips[Math.floor(r() * tips.length)]; g.save(); g.translate(x, y); g.rotate(a + (r() - .5) * 1.8); g.drawImage(leafImg, -40, -86, 80, 90); g.restore(); }
    else dress(tips, 150, 36);
    if (!leafy) for (let k = 0; k < 1; k++) { // bunches of last year's keys, which stay on green ash all winter
      const [x, y] = tips[Math.floor(r() * tips.length)];
      for (let i = 0; i < 6; i++) { const dx = (r() - .5) * 34, dy = 16 + r() * 34; line(x, y, x + dx, y + dy, 2.0, '#786850'); bud(x + dx, y + dy + 8, -dx * .02, 3.2, r() < .5 ? '#947f5d' : '#7f6c52'); }
    }
  });
  cell(2, () => dress(spray({ shoots: [0, -.5, .52], len: 390, width: 9.5, joints: 5, zig: .12, spread: .8, short: .27, fill: .7, min: 3.4, bud: 5 }), 200, 40));
  cell(3, () => {
    // Rich spruce needle spray painter (white spruce and Colorado blue spruce).
    // In winter (snowy), soft pillowed snow clumps sit on top of the needle mass with needle tips poking through —
    // never white zigzag stripes along the twigs. On !LOW, cell 3 holds a 2x2 sub-atlas matching src/fir.js.
    const drawSpray = (ox, oy, w, isBlue, hasSnow, seed) => {
      const sr = rng(seed);
      g.save();
      g.translate(ox, oy);
      g.beginPath();
      g.rect(w * 0.01, w * 0.01, w * 0.98, w * 0.98);
      g.clip();
      g.scale(w / 512, w / 512);
      g.lineCap = 'round';
      const segs = []; // store shoot segments for layered needles & organic snow clumps

      const shoot = (x0, y0, a, len, lw, depth) => {
        const steps = depth === 0 ? 6 : 3;
        let px = x0, py = y0, ang = a;
        for (let i = 0; i < steps; i++) {
          const f = i / steps;
          ang += (sr() - 0.5) * (depth === 0 ? 0.09 : 0.22);
          const dl = len / steps;
          const nx = px + Math.sin(ang) * dl, ny = py - Math.cos(ang) * dl;
          segs.push({ x0: px, y0: py, x1: nx, y1: ny, a: ang, lw: Math.max(1.5, lw * (1 - f * 0.55)), depth, f });
          px = nx; py = ny;
        }
      };

      // Main slightly curved woody stem + irregular alternating lateral shoots (rounded feather silhouette)
      const mainLean = (sr() - 0.5) * 0.08;
      shoot(256, 502, mainLean, 464, 13, 0);
      const sideNodes = [];
      for (let y = 478; y > 82; y -= 30 + sr() * 14) {
        const k = Math.sin(Math.min(1, Math.max(0, (y - 50) / 450)) * Math.PI * 0.72 + 0.12);
        const cx = 256 + (502 - y) * Math.sin(mainLean) * 0.5;
        for (const s of [-1, 1]) {
          const a = mainLean + s * (0.58 + 0.42 * k + (sr() - 0.5) * 0.22);
          const len = (52 + 166 * k) * (0.76 + sr() * 0.36);
          const sy = y + (sr() - 0.5) * 18;
          shoot(cx, sy, a, len, 6.2, 1);
          sideNodes.push([cx + Math.sin(a) * len * 0.46, sy - Math.cos(a) * len * 0.46, a, len]);
          // Secondary forks on lower/mid shoots so the spray branches like real spruce foliage
          if (len > 110 && sr() < 0.72) {
            const ft = 0.36 + sr() * 0.30;
            const fx = cx + Math.sin(a) * len * ft, fy = sy - Math.cos(a) * len * ft;
            const fs = sr() < 0.5 ? -1 : 1;
            shoot(fx, fy, a + fs * (0.48 + sr() * 0.28), len * (0.36 + sr() * 0.16), 3.6, 2);
          }
        }
      }
      shoot(256 + 410 * Math.sin(mainLean) * 0.5, 118, mainLean + (sr() - 0.5) * 0.12, 86, 4.2, 1);

      // Paint woody stems first (dark warm grey-brown)
      for (const s of segs) {
        g.strokeStyle = s.depth === 0 ? '#36281e' : '#4a3829';
        g.lineWidth = s.lw;
        g.beginPath(); g.moveTo(s.x0, s.y0); g.lineTo(s.x1, s.y1); g.stroke();
      }

      // Helper for bottle-brush needle passes (dark core -> mid body -> sunlit tips).
      // White spruce: softer boreal spruce green so it never fights bright winter snow.
      // Colorado blue spruce: dusty grey-green with a subtle cool blue cast (saturation cut ~50% from teal/turquoise).
      const col = (pass, v) => isBlue
        ? pass === 0 ? `rgb(${Math.round(28 + v * 14)},${Math.round(42 + v * 16)},${Math.round(42 + v * 14)})`
          : pass === 1 ? `rgb(${Math.round(56 + v * 22)},${Math.round(76 + v * 22)},${Math.round(74 + v * 20)})`
          : `rgb(${Math.round(84 + v * 26)},${Math.round(108 + v * 24)},${Math.round(104 + v * 22)})`
        : pass === 0 ? `rgb(${Math.round(26 + v * 14)},${Math.round(44 + v * 16)},${Math.round(30 + v * 12)})`
          : pass === 1 ? `rgb(${Math.round(46 + v * 20)},${Math.round(72 + v * 22)},${Math.round(48 + v * 18)})`
          : `rgb(${Math.round(72 + v * 22)},${Math.round(100 + v * 24)},${Math.round(68 + v * 18)})`;

      // Paint a soft dense inner needle core under every shoot so sprays have lush volume (no gaps/chevrons)
      for (const s of segs) {
        g.strokeStyle = col(0, sr());
        g.lineWidth = s.depth === 0 ? 22 : s.depth === 1 ? 15 : 10;
        g.beginPath(); g.moveTo(s.x0, s.y0); g.lineTo(s.x1, s.y1); g.stroke();
      }

      // Independent left/right needle jitter breaks up any regular herringbone/chevron rhythm
      const needles = (pass, keep) => {
        for (const s of segs) {
          const sl = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
          const step = pass === 0 ? 5.6 : pass === 1 ? 4.6 : 7.0;
          const nLen = pass === 0 ? 20 : pass === 1 ? 28 : 23;
          const w = pass === 0 ? 5.2 : pass === 1 ? 3.6 : 2.5;
          for (let t = 0; t <= 1; t += step / Math.max(12, sl)) {
            for (const side of [-1, 1]) {
              if (sr() > keep) continue;
              const tj = Math.min(1, Math.max(0, t + (sr() - 0.5) * 0.22));
              const px = s.x0 + (s.x1 - s.x0) * tj + (sr() - 0.5) * 4.5;
              const py = s.y0 + (s.y1 - s.y0) * tj + (sr() - 0.5) * 4.5;
              const ang = s.a + side * (0.32 + sr() * 0.88);
              const q = nLen * (0.62 + sr() * 0.58) * (s.depth === 0 ? 1.0 : 0.88);
              const bend = (sr() - 0.5) * 6;
              const mx = px + Math.sin(ang) * q * 0.55 + Math.cos(ang) * bend;
              const my = py - Math.cos(ang) * q * 0.55 + Math.sin(ang) * bend;
              g.strokeStyle = col(pass, sr());
              g.lineWidth = w;
              g.beginPath();
              g.moveTo(px, py);
              g.quadraticCurveTo(mx, my, px + Math.sin(ang) * q, py - Math.cos(ang) * q);
              g.stroke();
            }
          }
        }
      };

      needles(0, 0.88);
      needles(1, 0.90);
      needles(2, 0.54);

      if (hasSnow) {
        // Soft, thick, pillowy winter snow cushions resting organically on the middle/upper needle mass.
        // No chevron needle stripes painted across the white snow (they read as black zigzags up close).
        const clumps = [];
        for (let i = 0; i < sideNodes.length; i++) {
          const [cx, cy, a, len] = sideNodes[i];
          if (len < 68 || sr() < 0.16) continue;
          const nPuff = 2 + Math.floor(sr() * 3);
          for (let p = 0; p < nPuff; p++) {
            const along = (sr() - 0.58) * len * 0.44;
            const px = cx + Math.sin(a) * along + (sr() - 0.5) * 18;
            const py = cy - Math.cos(a) * along + (sr() - 0.5) * 16;
            const rx = 18 + sr() * 24;
            const ry = 13 + sr() * 17;
            clumps.push([px, py, rx, ry, (sr() - 0.5) * 0.7]);
          }
        }
        // Central resting snow cushions near the main stem
        for (let y = 435; y > 105; y -= 38 + sr() * 24) {
          if (sr() < 0.12) continue;
          clumps.push([256 + (sr() - 0.5) * 46, y + (sr() - 0.5) * 18, 26 + sr() * 24, 17 + sr() * 16, (sr() - 0.5) * 0.5]);
        }
        const softPuff = (x, y, rx, ry, rot, innerCol, outerCol) => {
          g.save();
          g.translate(x, y);
          g.rotate(rot);
          g.scale(rx, ry);
          const gr = g.createRadialGradient(0, 0, 0.1, 0, 0, 1);
          gr.addColorStop(0, innerCol);
          gr.addColorStop(0.68, innerCol);
          gr.addColorStop(1, outerCol);
          g.fillStyle = gr;
          g.beginPath(); g.arc(0, 0, 1, 0, 6.283); g.fill();
          g.restore();
        };
        // Layer 1: cool contact shadow beneath clumps
        for (const [x, y, rx, ry, rot] of clumps) {
          softPuff(x, y + 6, rx * 1.12, ry * 1.08, rot, 'rgba(20,34,48,0.42)', 'rgba(20,34,48,0)');
        }
        // Layer 2: shaded cool-blue snow belly
        for (const [x, y, rx, ry, rot] of clumps) {
          softPuff(x, y + 2, rx * 1.02, ry * 1.00, rot, 'rgba(170,188,210,0.92)', 'rgba(170,188,210,0)');
        }
        // Layer 3: clean bright winter snow body
        for (const [x, y, rx, ry, rot] of clumps) {
          softPuff(x, y - 3, rx * 0.90, ry * 0.84, rot, 'rgba(224,232,244,0.96)', 'rgba(224,232,244,0)');
        }
        // Layer 4: sunlit powder crest
        for (const [x, y, rx, ry, rot] of clumps) {
          softPuff(x + (sr() - 0.5) * 6, y - 6, rx * 0.58, ry * 0.50, rot, 'rgba(244,248,255,0.88)', 'rgba(244,248,255,0)');
        }
        // Generous snow dusting along outer side-shoot tips so winter boughs don't read as stark dark rings around white balls
        for (let i = 0; i < sideNodes.length; i++) {
          const [cx, cy, a, len] = sideNodes[i];
          const nTip = 2 + Math.floor(sr() * 3);
          for (let p = 0; p < nTip; p++) {
            const along = len * (0.12 + sr() * 0.42);
            const fx = cx + Math.sin(a) * along + (sr() - 0.5) * 20;
            const fy = cy - Math.cos(a) * along + (sr() - 0.5) * 16;
            const rx = 8 + sr() * 14, ry = 6 + sr() * 10;
            softPuff(fx, fy + 1, rx, ry, a - 1.57, 'rgba(186,202,222,0.72)', 'rgba(186,202,222,0)');
            softPuff(fx, fy - 2, rx * 0.82, ry * 0.78, a - 1.57, 'rgba(232,240,250,0.86)', 'rgba(232,240,250,0)');
          }
        }
        // Dusting right on the top tip of the spray
        softPuff(256 + 410 * Math.sin(mainLean) * 0.5, 72, 22, 16, 0, 'rgba(228,236,248,0.84)', 'rgba(228,236,248,0)');
        softPuff(256 + 410 * Math.sin(mainLean) * 0.5, 68, 13, 10, 0, 'rgba(246,249,255,0.88)', 'rgba(246,249,255,0)');
        // Fine frosty powder specks across outer needles
        for (let i = 0; i < 95; i++) {
          const [cx, cy, a, len] = sideNodes[Math.floor(sr() * sideNodes.length)];
          const along = (sr() - 0.15) * len * 0.72;
          const fx = cx + Math.sin(a) * along + (sr() - 0.5) * 34;
          const fy = cy - Math.cos(a) * along + (sr() - 0.5) * 28;
          const r = 3.5 + sr() * 7.5;
          softPuff(fx, fy, r * 1.2, r * 0.9, sr() * 3, 'rgba(230,238,250,0.70)', 'rgba(230,238,250,0)');
        }
      } else if (snowy) {
        // Subtle light frost/snow dusting on outer tips of bare winter sprays so deep green sits naturally beside bright snow
        for (let i = 0; i < sideNodes.length; i++) {
          const [cx, cy, a, len] = sideNodes[i];
          if (sr() < 0.35) continue;
          const along = len * (0.20 + sr() * 0.35);
          const fx = cx + Math.sin(a) * along + (sr() - 0.5) * 14;
          const fy = cy - Math.cos(a) * along + (sr() - 0.5) * 12;
          const r = 6 + sr() * 9;
          g.save(); g.translate(fx, fy); g.scale(r * 1.2, r * 0.85);
          const gr = g.createRadialGradient(0, 0, 0.1, 0, 0, 1);
          gr.addColorStop(0, 'rgba(220,230,244,0.52)');
          gr.addColorStop(1, 'rgba(220,230,244,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 6.283); g.fill(); g.restore();
        }
      }

      g.restore();
    };

    if (LOW) {
      drawSpray(0, 0, 512, false, snowy, 911);
    } else {
      // 2x2 sub-atlas inside cell 3:
      // top-left:  white spruce, bare needles    | top-right:  Colorado blue spruce, bare needles
      // bot-left:  white spruce, snow clumps     | bot-right:  Colorado blue spruce, snow clumps
      // In bare/leaf seasons, all 4 sub-cells are pure bare green / blue-green needles (no snow anywhere).
      drawSpray(0,   0,   256, false, false, 911);
      drawSpray(256, 0,   256, true,  false, 929);
      drawSpray(0,   256, 256, false, snowy, snowy ? 947 : 953);
      drawSpray(256, 256, 256, true,  snowy, snowy ? 967 : 977);
    }
  });
  g.fillStyle = '#000'; g.fillRect(0, 0, C * PAD * .7, C * PAD * .7);
  return c;
}

async function treeGeos() {
  const base = import.meta.env.BASE_URL + 'models/trees/';
  const get = async (u, k) => { const r = await fetch(base + u); if (!r.ok) throw Error(u + ' ' + r.status); return r[k](); };
  const [meta, bin] = await Promise.all([get('trees.json', 'json'), get('trees.bin', 'arrayBuffer')]);
  const view = new DataView(bin), dot = PAD * .35 / 2; // the dot in the top left corner of the atlas
  return Object.fromEntries(SPECIES.map((name, sp) => [name, meta[name].map(m => {
    const n = m.verts, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), B = new Float32Array(n * 2), T = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const o = m.at + i * 18, kind = view.getUint8(o + 9), u = view.getInt16(o + 10, true) / 512, v = view.getInt16(o + 12, true) / 512;
      for (let k = 0; k < 3; k++) { P[i * 3 + k] = view.getInt16(o + k * 2, true) / 1500; N[i * 3 + k] = view.getInt8(o + 6 + k) / 127; }
      if (kind) { U[i * 2] = (sp % 2 + PAD + u * (1 - 2 * PAD)) / 2; U[i * 2 + 1] = 1 - ((sp >> 1) + 1 - PAD - v * (1 - 2 * PAD)) / 2; }
      else { U[i * 2] = dot; U[i * 2 + 1] = 1 - dot; B[i * 2] = u; B[i * 2 + 1] = v; }
      T[i * 4] = kind; T[i * 4 + 1] = view.getUint8(o + 14) / 255; T[i * 4 + 2] = view.getUint8(o + 15) / 255; T[i * 4 + 3] = view.getUint8(o + 16) / 255;
    }
    const g = new THREE.BufferGeometry();
    for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['aBark', B, 2], ['aTree', T, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, s));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, m.index, m.count).slice(), 1));
    g.userData.row = 3 - sp; // bark rows count from the bottom of the picture
    return g;
  })]));
}

// bark row goes in with the coordinates, so one material serves every species
function barkRows(geos) {
  for (const list of Object.values(geos)) for (const g of list) {
    const T = g.attributes.aTree, B = g.attributes.aBark;
    for (let i = 0; i < T.count; i++) if (!T.getX(i)) B.setX(i, B.getX(i) + g.userData.row * 100);
  }
}

const SNOW = 'vec3(.78,.81,.87)';
// Analytic view-dependent translucency for backlit leaves, needles and grass.
// Method ported to GLSL from DeerRT (src/instances.ts, src/grass.ts) and ThreeRT MeshSSSNodeMaterial (MIT).
// sunLeaf is the sun as it arrives here, shadow included (src/cascade.js): a leaf in shade keeps only what the crown scatters.
export const FOLIAGE_SSS = `#define SUN_LEAF
vec3 sunLeaf = vec3(0.);
vec3 foliageSSS(vec3 tint, vec3 n, vec3 v, vec3 l, vec3 lightCol, float dist, float amb, float pw, float sc, float gate) {
  if (gate <= 0. || lightCol.r + lightCol.g + lightCol.b <= 0.) return vec3(0.);
  vec3 h = l + n * dist;
  float hl = length(h);
  vec3 away = -(hl > 1e-4 ? h / hl : l);
  float s = pow(clamp(dot(v, away), 0., 1.), pw);
  return tint * mix(lightCol, sunLeaf, .8) * ((s * sc + amb) * .31830989 * gate);
}
`;
const uFlatLeaf = { value: 0 };
// Coverage-preserving mip alpha lift without hashed dot speckling: keeps thin bare branches continuous at distance
// instead of exploding into isolated single-texel dark dots against a bright sky.
const TWIGS = `float twigCover(float a, vec2 uv, float res, float far) {
  float lod = max(0., log2(max(length(dFdx(uv)), length(dFdy(uv))) * res));
  float boost = 1. + min(lod, 3.2) * mix(.20, .36, far);
  return clamp(a * boost, 0., 1.);
}
`;
function treeMaterial(bark) {
  const m = new THREE.MeshStandardMaterial({ alphaTest: .36, side: THREE.DoubleSide, roughness: .93 });
  const uLeaf = { value: 0 };
  m.userData.uLeaf = uLeaf;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLA: SZ.lA, uLB: SZ.lB, uSno: SZ.sno, uT: SZ.time, uBark: { value: bark }, uLeaf });
    s.vertexShader = 'uniform float uT;attribute vec2 aBark;attribute vec4 aTree;varying vec2 vBark,vFoot;varying vec3 vTree;varying float vMix;\n'
      + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vBark = aBark; vTree = aTree.xyz;
        vec3 ip = vec3(0.);
        #ifdef USE_BATCHING
        ip = batchingMatrix[3].xyz;
        vFoot = vec2(position.y * length(batchingMatrix[1].xyz), -(mat3(batchingMatrix) * normal).z / length(batchingMatrix[1].xyz)); // metres above the ground, and how far it faces north
        #else
        vFoot = vec2(9., 0.);
        #endif
        vMix = fract(sin(dot(floor(ip.xz * 2.), vec2(12.99, 78.23))) * 43758.55);
        float sw = aTree.w * aTree.w;
        transformed.xz += vec2(sin(uT * 1.3 + ip.x * .31 + position.y * .45), cos(uT * 1.1 + ip.z * .29 + position.x * .4)) * .05 * sw;
        transformed.y += aTree.x * sin(uT * 3.7 + position.x * 4.1 + position.z * 3.3 + vMix * 19.) * .012 * sw;`);
    s.fragmentShader = 'uniform float uSno,uLeaf;uniform vec3 uLA,uLB;uniform sampler2D uBark;varying vec2 vBark,vFoot;varying vec3 vTree;varying float vMix;\n' + TWIGS + FOLIAGE_SSS
      + s.fragmentShader
      .replace('#include <map_fragment>', `
        float barkH = 0.;
        if (vTree.x > .5) {
          diffuseColor = texture2D(map, vMapUv);
          bool spruce = vMapUv.x > .5 && vMapUv.y < .5;
          if (spruce || uLeaf > .5) diffuseColor.a = min(1., diffuseColor.a * (1. + min(3.0, log2(max(1., length(fwidth(vMapUv)) * ${LOW ? '512.' : '1024.'}))) * .13));
          else diffuseColor.a = twigCover(diffuseColor.a, vMapUv, ${LOW ? '1024.' : '2048.'}, smoothstep(40., 95., length(vViewPosition)));
          if (uLeaf > .5 && !spruce && diffuseColor.g > .12) diffuseColor.rgb *= mix(uLA, uLB, vMix) * 1.5;
        } else {
          float row = floor((vBark.x + 50.) / 100.);
          vec2 q = vec2(vBark.x - row * 100., vBark.y);
          vec2 at = vec2(q.x, (row + fract(q.y) * .98 + .01) / 4.), gx = dFdx(q) * vec2(1., .25), gy = dFdy(q) * vec2(1., .25);
          diffuseColor.rgb = textureGrad(uBark, at, gx, gy).rgb;
          if (abs(row - 1.) < .5) { // aspen: greener grey higher up, black rough bark at the foot, level scars
            float foot = 1. - smoothstep(.6, 2.6, q.y + (textureGrad(uBark, at * vec2(3., 1.), gx, gy).r - .6) * 2.4);
            vec3 rough = textureGrad(uBark, vec2(q.x * 2., (3. + fract(q.y * 1.3) * .98 + .01) / 4.), gx * 2., gy * 1.3).rgb;
            float band = smoothstep(.72, .9, fract(sin(floor(q.y * 9.) * 91.7) * 437.5)) * step(.45, fract(q.x * 3. + floor(q.y * 9.) * .37));
            diffuseColor.rgb *= vec3(.66, .66, .62) * (1. - .45 * band);
            diffuseColor.rgb = mix(diffuseColor.rgb, rough * .7, foot);
          }
          else diffuseColor.rgb = mix(vec3(.10, .088, .075), diffuseColor.rgb, .72); // furrows, not stripes
          barkH = sqrt(dot(diffuseColor.rgb, vec3(.3, .59, .11)));
          if (uSno < .5 && vFoot.x < 2.4) { // damp bark at the foot, and moss in its furrows, higher up on the north side. After DeerRT (src/moss.ts, MIT)
            float patchy = textureGrad(uBark, vec2(q.x * .43 + vMix, (row + fract(q.y * .31 + vMix) * .98 + .01) / 4.), gx * .43, gy * .31).g, up = vFoot.x + (barkH - .35) * .9;
            float damp = 1. - smoothstep(.10, .95, up), moss = (1. - smoothstep(.35, 1.25 + 1.5 * smoothstep(-.3, .9, vFoot.y), up)) * smoothstep(.06, .24, patchy + .20 * damp + .10 * vFoot.y);
            diffuseColor.rgb *= 1. - .52 * damp;
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.034, .058, .012), vec3(.120, .165, .034), smoothstep(.2, .6, barkH + patchy * .4)), moss * .9);
          }
          float grain = fract(sin(dot(floor(q * vec2(90., 160.)), vec2(12.99, 78.23))) * 43758.55);
          float snow = smoothstep(.22, .55, vTree.y * (.8 + .4 * grain + barkH * .3)) * step(.5, uSno);
          diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, snow);
          barkH = mix(barkH, .8, snow);
        }
        diffuseColor.rgb *= vTree.z;`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = 0.; material.specularColorBlended *= .18;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        if (vTree.x > .5) {
          bool sssSpruce = vMapUv.x > .5 && vMapUv.y < .5;
          float sssSnow = (1. - smoothstep(.16, .32, diffuseColor.b)) * (1. - smoothstep(.08, .18, diffuseColor.b - diffuseColor.g * .55));
          float sssMask = sssSpruce
            ? smoothstep(.004, .018, diffuseColor.g - diffuseColor.r * .55) * sssSnow * mix(.30, .06, smoothstep(.2, .6, uSno))
            : step(.5, uLeaf) * smoothstep(.015, .05, max(diffuseColor.r, diffuseColor.g)) * sssSnow;
          vec3 sssTint = diffuseColor.rgb * (sssSpruce ? vec3(1.05, 1.18, .38) : vec3(1.18, 1.22, .42));
          reflectedLight.directDiffuse += foliageSSS(sssTint, geometryNormal, geometryViewDir, directionalLights[0].direction, directionalLights[0].color, .25, .04, 3.4, 1.7, sssMask);
        }
        #endif`)
      .replace('#include <normal_fragment_begin>', `vec3 normal = normalize(vNormal);
        ${LOW ? '' : `if (vTree.x < .5) { // furrows you can see the sun catch
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec2 dh = clamp(vec2(dFdx(barkH), dFdy(barkH)), -.25, .25) * .03;
          normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
        }`}
        vec3 nonPerturbedNormal = normal;`);
  };
  m.customProgramCacheKey = () => 'grown_tree_moss_' + (LOW ? 'l' : 'h');
  return m;
}

// The far stand-in: each tree's middle level painted flat, as seen from the side.
const FLAT = 12.5; // metres across one quarter of the flat atlas
function flatAtlas(geos, twigs, snowy) {
  const S = LOW ? 512 : 1024, C = S / 2, c = cv(S, S), g = c.getContext('2d'), k = C / FLAT, A = twigs.width;
  SPECIES.forEach((name, sp) => {
    const G = geos[name][1], P = G.attributes.position, U = G.attributes.uv, T = G.attributes.aTree, I = G.index.array, tris = [];
    for (let i = 0; i < I.length; i += 3) tris.push([I[i], I[i + 1], I[i + 2], P.getZ(I[i]) + P.getZ(I[i + 1]) + P.getZ(I[i + 2])]);
    tris.sort((a, b) => a[3] - b[3]);
    const ox = (sp % 2) * C + C / 2, oy = ((sp >> 1) + 1) * C - .15 * k;
    g.save(); g.beginPath(); g.rect((sp % 2) * C + 1, (sp >> 1) * C + 1, C - 2, C - 2); g.clip();
    for (const t of tris) {
      const p = [0, 1, 2].map(j => [ox + P.getX(t[j]) * k, oy - P.getY(t[j]) * k]);
      const path = () => { g.beginPath(); g.moveTo(...p[0]); g.lineTo(...p[1]); g.lineTo(...p[2]); g.closePath(); };
      if (!T.getX(t[0])) {
        const snow = snowy && (T.getY(t[0]) + T.getY(t[1]) + T.getY(t[2])) / 3 > .3;
        g.fillStyle = g.strokeStyle = snow ? '#c9d0db' : name === 'aspen' ? '#8f9082' : '#4c443d'; g.lineWidth = .7; path(); g.fill(); g.stroke();
        continue;
      }
      const q = [0, 1, 2].map(j => [U.getX(t[j]) * A, (1 - U.getY(t[j])) * A]);
      const du1 = q[1][0] - q[0][0], dv1 = q[1][1] - q[0][1], du2 = q[2][0] - q[0][0], dv2 = q[2][1] - q[0][1], det = du1 * dv2 - du2 * dv1;
      const x1 = p[1][0] - p[0][0], y1 = p[1][1] - p[0][1], x2 = p[2][0] - p[0][0], y2 = p[2][1] - p[0][1];
      if (!det || Math.abs(x1 * y2 - x2 * y1) < 1.5) continue;
      const a = (x1 * dv2 - x2 * dv1) / det, b = (y1 * dv2 - y2 * dv1) / det, cc = (x2 * du1 - x1 * du2) / det, d = (y2 * du1 - y1 * du2) / det;
      const us = q.map(v => v[0]), vs = q.map(v => v[1]), x = Math.min(...us), y = Math.min(...vs), w = Math.max(...us) - x, h = Math.max(...vs) - y;
      g.save(); path(); g.clip(); g.transform(a, b, cc, d, p[0][0] - a * q[0][0] - cc * q[0][1], p[0][1] - b * q[0][0] - d * q[0][1]);
      g.drawImage(twigs, x, y, w, h, x, y, w, h); g.restore();
    }
    g.restore();
  });
  return c;
}

function flatMesh(cap, hide = null) {
  const g = new THREE.PlaneGeometry(FLAT, FLAT).translate(0, FLAT / 2 - .15, 0);
  const cell = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
  g.setAttribute('aCell', cell);
  const m = new THREE.MeshStandardMaterial({ alphaTest: .4, side: THREE.DoubleSide, roughness: 1 });
  m.onBeforeCompile = s => {
    s.uniforms.uFlatLeaf = uFlatLeaf;
    s.uniforms.uSno = SZ.sno;
    if (hide) Object.assign(s.uniforms, hide);
    s.vertexShader = (hide ? 'uniform vec4 uNear; uniform vec2 uThin;\n' : '') + 'attribute vec2 aCell; varying float vTone;\n' + s.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = vMapUv * .5 + aCell;')
      .replace('#include <project_vertex>', `
        vec4 root = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        ${hide ? `// the trees TreeField draws itself are left out here, and far away fewer and fewer are needed for the same wood
        vec2 sq = abs(floor(root.xz / 250.) - floor(uNear.xy / 250.)); float rd = distance(root.xz, uNear.xy), keep = 1.;
        if (max(sq.x, sq.y) < 2.5 && rd <= (aCell.x > .25 && aCell.y < .25 ? uNear.w : uNear.z)) keep = 0.;
        if (fract(sin(dot(floor(root.xz * 4.), vec2(12.99, 78.23))) * 43758.55) < smoothstep(uThin.x, uThin.y, rd) * .72) keep = 0.;` : ''}
        vTone = .82 + .36 * fract(sin(dot(floor(root.xz * 2.), vec2(41.3, 17.7))) * 9631.7);
        vec2 to = normalize(cameraPosition.xz - root.xz + vec2(1e-4));
        root.xyz += vec3(to.y, 0., -to.x) * position.x * length(instanceMatrix[0].xyz) + vec3(0., position.y * length(instanceMatrix[1].xyz), 0.);
        vec4 mvPosition = viewMatrix * root;
        gl_Position = ${hide ? 'keep < .5 ? vec4(2., 2., 2., 1.) : ' : ''}projectionMatrix * mvPosition;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = root;');
    s.fragmentShader = 'uniform float uFlatLeaf, uSno; varying float vTone;\n' + TWIGS + FOLIAGE_SSS + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (vMapUv.x > .5 && vMapUv.y < .5) diffuseColor.a = min(1., diffuseColor.a * (1. + min(3.0, log2(max(1., length(fwidth(vMapUv)) * ${LOW ? '512.' : '1024.'}))) * .12));
        else diffuseColor.a = twigCover(diffuseColor.a, vMapUv, ${LOW ? '512.' : '1024.'}, 1.);
        diffuseColor.rgb *= mix(.74, 1., smoothstep(.12, .8, fract(vMapUv.y * 2.))) * vTone; // soft underside self-shading without black clumps`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = 0.; material.specularColorBlended *= .18;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        {
          bool sssSpruce = vMapUv.x > .5 && vMapUv.y < .5;
          float sssSnow = (1. - smoothstep(.16, .32, diffuseColor.b)) * (1. - smoothstep(.08, .18, diffuseColor.b - diffuseColor.g * .55));
          float sssMask = sssSpruce
            ? smoothstep(.004, .018, diffuseColor.g - diffuseColor.r * .55) * sssSnow * mix(.26, .04, smoothstep(.2, .6, uSno))
            : step(.5, uFlatLeaf) * smoothstep(.015, .05, max(diffuseColor.r, diffuseColor.g)) * sssSnow * .82;
          vec3 sssTint = diffuseColor.rgb * (sssSpruce ? vec3(1.05, 1.18, .38) : vec3(1.14, 1.18, .40));
          reflectedLight.directDiffuse += foliageSSS(sssTint, geometryNormal, geometryViewDir, directionalLights[0].direction, directionalLights[0].color, .25, .04, 3.4, 1.5, sssMask);
        }
        #endif`)
      .replace('#include <normal_fragment_begin>', '// the side of the crown that is turned to you: dark against the sun, bright with the sun behind you, like the real tree near by\nvec3 normal = normalize((viewMatrix * vec4(0., .6, 0., 0.)).xyz + normalize(vViewPosition) * .8); vec3 nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => hide ? 'flat_tree_far_sss' : 'flat_tree_sss';
  const mesh = new THREE.InstancedMesh(g, m, cap);
  mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; mesh.count = 0; mesh.visible = false;
  return mesh;
}

const hash = (x, z) => { const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return h - Math.floor(h); };
const REACH = LOW ? [0, 45, 110] : [28, 70, 160]; // metres: full tree, lighter, lightest; flat beyond
const CAP = 2000;

const SPRUCE_KEYS = LOW ? ['spruce'] : ['spruce', 'spruce1', 'spruce2', 'spruce3'];
// Every tree near the camera in one draw, each culled on its own; the far ones in one more.
export class TreeField {
  constructor(group) {
    const { geos, material, flat } = forest, all = Object.values(geos).flat();
    const sum = f => all.reduce((n, g) => n + f(g), 0);
    const b = this.near = new THREE.BatchedMesh(CAP, sum(g => g.attributes.position.count), sum(g => g.index.count), material);
    this.ids = Object.fromEntries(Object.entries(geos).map(([k, list]) => [k, list.map(g => b.addGeometry(g))]));
    this.spruceIds = SPRUCE_KEYS.map(k => this.ids[k]);
    for (let i = 0; i < CAP; i++) b.setVisibleAt(b.addInstance(this.ids.elm[2]), false);
    b.castShadow = b.receiveShadow = true; b.frustumCulled = false; b.matrixAutoUpdate = false;
    this.far = flatMesh(CAP);
    onSeason(({ id, snowy }) => { this.far.material.map = flat(stateOf(id, snowy)); });
    group.add(b, this.far);
    this.n = this.used = this.nf = 0;
  }
  begin() { this.n = this.nf = 0; }
  // kind is 'elm' or 'spruce' as the street planner has it; m the tree's place, turn and size; d metres from the player
  add(kind, x, z, m, d, reach = 1) {
    let name = kind;
    if (kind === 'elm') { const h = hash(x, z); name = h < .54 ? 'elm' : h < .93 ? 'ash' : 'aspen'; }
    let lv, geoId;
    if (kind === 'spruce' && !LOW) {
      const vi = Math.floor(hash(x * 1.37, z * 2.13) * this.spruceIds.length);
      if (reach < 0.65) lv = d < 45 * reach ? 1 : d < 110 * reach ? 2 : 3;
      else lv = d < 45 * reach ? 0 : d < 88 * reach ? 1 : d < 160 * reach ? 2 : 3;
      if (lv < 3) geoId = this.spruceIds[vi][lv];
    } else {
      lv = d < REACH[0] * reach ? 0 : d < REACH[1] * reach ? 1 : d < REACH[2] * reach ? 2 : 3;
      if (lv < 3) geoId = this.ids[name][lv];
    }
    if (lv < 3) {
      if (this.n >= CAP) return;
      this.near.setGeometryIdAt(this.n, geoId);
      this.near.setMatrixAt(this.n, m);
      this.near.setVisibleAt(this.n++, true);
    } else if (this.nf < CAP) {
      const sp = SPECIES.indexOf(name), cell = this.far.geometry.attributes.aCell;
      cell.setXY(this.nf, (sp % 2) / 2, sp < 2 ? .5 : 0);
      this.far.setMatrixAt(this.nf++, m);
    }
  }
  end() {
    for (let i = this.n; i < this.used; i++) this.near.setVisibleAt(i, false);
    this.used = this.n; this.near.visible = this.n > 0;
    this.far.count = this.nf; this.far.visible = this.nf > 0;
    this.far.instanceMatrix.needsUpdate = this.far.geometry.attributes.aCell.needsUpdate = true;
  }
}

// Every tree beyond TreeField's reach, in the very places where it will stand when you get there: one still picture book per
// square, planted a little at a time and never touched again, so it costs a draw call and no work while you move.
const mate = new THREE.Matrix4(), mq = new THREE.Quaternion(), mv = new THREE.Vector3(), ms = new THREE.Vector3(), UPW = new THREE.Vector3(0, 1, 0);
const WOOD = 500; // side of a block of far trees, two squares of the city
export class FarWood {
  constructor(group, props) {
    this.props = props; this.tiles = new Map(); this.queue = []; this.n = 0; this.group = new THREE.Group(); group.add(this.group);
    this.hide = { uNear: { value: new THREE.Vector4(1e9, 1e9, 0, 0) }, uThin: { value: new THREE.Vector2(700, 1900) } };
    this.seed = flatMesh(1, this.hide); this.mat = this.seed.material; this.geo = this.seed.geometry; this.group.add(this.seed); // keeps the shader in the scene from the start
    onSeason(({ id, snowy }) => { this.mat.map = forest.flat(stateOf(id, snowy)); });
  }
  get busy() { return !!(this.job || this.queue.length); }
  near(x, z, k) { this.hide.uNear.value.set(x, z, 520 * k, 600 * k); }
  plant(k, list) {
    list = list.filter(p => p.id === 'elm' || p.id === 'spruce'); if (!list.length) return this.tiles.set(k, null);
    const g = this.geo.clone(), cell = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 2), 2), m = new THREE.InstancedMesh(g, this.mat, list.length); g.setAttribute('aCell', cell);
    list.forEach((p, i) => {
      let name = p.id; if (name === 'elm') { const h = hash(p.x, p.z); name = h < .54 ? 'elm' : h < .93 ? 'ash' : 'aspen'; }
      const w = woodHash(p.x, p.z, 31), sp = SPECIES.indexOf(name); if (p.id === 'elm') ms.set(p.s * (.92 + w * .34), p.s * (1.08 - w * .2), p.s * (.92 + w * .34)); else ms.setScalar(p.s);
      m.setMatrixAt(i, mate.compose(mv.set(p.x, 0, p.z), mq.setFromAxisAngle(UPW, p.ry), ms)); cell.setXY(i, sp % 2 / 2, sp < 2 ? .5 : 0);
    });
    const [i, j] = k.split(',').map(Number); m.boundingSphere = new THREE.Sphere(new THREE.Vector3((i + .5) * WOOD, 8, (j + .5) * WOOD), WOOD * .72 + 10); m.userData.at = [i, j]; m.matrixAutoUpdate = false; m.receiveShadow = true; m.visible = false; this.group.add(m); this.tiles.set(k, m);
  }
  update(x, z, whole) {
    const G = this.props.G, R = woodReach(G.city.view), cx = Math.floor(x / 250), cz = Math.floor(z / 250);
    if (this.cx !== cx || this.cz !== cz || this.R !== R) { this.cx = cx; this.cz = cz; this.R = R; this.hide.uThin.value.set(R * .35, R * .95); this.queue = []; const n = R ? Math.ceil(R / WOOD) : -1, X = Math.floor(x / WOOD), Z = Math.floor(z / WOOD), far = (i, j) => Math.hypot(Math.max(i * WOOD - x, 0, x - (i + 1) * WOOD), Math.max(j * WOOD - z, 0, z - (j + 1) * WOOD));
      for (let i = X - n; i <= X + n; i++) for (let j = Z - n; j <= Z + n; j++) { const k = i + ',' + j, d = far(i, j); if (d < R && !this.tiles.has(k) && this.job?.k !== k) this.queue.push([d, k]); }
      this.queue.sort((a, b) => a[0] - b[0]); for (const [k, m] of this.tiles) { const [i, j] = k.split(',').map(Number); if (far(i, j) > R + 600) { if (m) { this.group.remove(m); m.geometry.dispose(); m.dispose(); } this.tiles.delete(k); } } }
    const C = G.city, wait = !(whole &&= !this.full) && (C.beyond.busy || C.job || C.back?.length || C.queue.length) && (C.beyond.worked || (this.turn = (this.turn || 0) + 1) % 5); // one kind of work a frame, the near streets first
    if (this.busy && !wait) { const end = performance.now() + (whole ? 250 : .7); do {
      if (!this.job) this.job = { k: this.queue.shift()[1], q: 0, it: null, list: [] }; const J = this.job; // the four squares of a block one after the other, then all their trees in one draw call
      if (J.q === 4) { this.plant(J.k, J.list); this.job = null; this.n = 0; if (!this.queue.length) break; continue; }
      if (!J.it) { const [i, j] = J.k.split(',').map(Number); J.it = this.props.gen((i * 2 + J.q % 2) + ',' + (j * 2 + (J.q >> 1)), true); }
      const r = J.it.next(); if (r.done) { for (const p of r.value) J.list.push(p); J.it = null; J.q++; }
    } while (performance.now() < end); }
    if (!this.busy) this.full = true;
    if (this.n++ % 6) return; const fog = G.scene.fog?.density || 0, S = Math.min(R, fog ? 2.3 / fog : 1e9), N = 520 * G.q.props - 30;
    for (const [, m] of this.tiles) if (m) { const [i, j] = m.userData.at, ax = i * WOOD, az = j * WOOD, dx = Math.max(ax - x, 0, x - ax - WOOD), dz = Math.max(az - z, 0, z - az - WOOD), fx = Math.max(Math.abs(x - ax), Math.abs(x - ax - WOOD)), fz = Math.max(Math.abs(z - az), Math.abs(z - az - WOOD)); m.visible = dx * dx + dz * dz < S * S && fx * fx + fz * fz > N * N; }
  }
}
const woodHash = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const woodReach = view => LITE > 1 ? 0 : view > 900 ? 2100 : view > 600 ? 1700 : view > 400 ? 1150 : 700;
async function loadTrees() {
  const [geos, bark, ashLeaf] = await Promise.all([treeGeos(), img('models/trees/bark.webp'), img('scan/ash.webp' + __SCAN__).catch(() => null)]);
  if (!LOW) {
    // Replace spruce with 4 procedural white & Colorado blue spruce variants (DeerRT method, MIT) sharing the same BatchedMesh and shader.
    FIR_SPECS.forEach((spec, i) => {
      geos[SPRUCE_KEYS[i]] = [buildFir(spec, 0), buildFir(spec, 1), buildFir(spec, 2)];
    });
  }
  barkRows(geos);
  const barkTex = new THREE.Texture(bark);
  barkTex.colorSpace = THREE.SRGBColorSpace; barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping; barkTex.anisotropy = 4; barkTex.needsUpdate = true;
  // an ImageBitmap is never flipped on upload: draw it to a canvas, so its rows count from the bottom like the others
  const barkC = cv(bark.width, bark.height); barkC.getContext('2d').drawImage(bark, 0, 0); barkTex.image = barkC;
  const material = treeMaterial(barkTex), twigs = {}, maps = {}, flats = {};
  const twig = k => twigs[k] ||= twigAtlas(LOW ? 1024 : 2048, k, ashLeaf);
  onSeason(({ id, snowy }) => {
    const k = stateOf(id, snowy);
    material.map = maps[k] ||= bleedAtlasTex(twig(k), atlasBleedColors(k === 'leaf'));
    material.userData.uLeaf.value = uFlatLeaf.value = k === 'leaf' ? 1 : 0;
  });
  forest = { geos, material, flat: k => flats[k] ||= bleedAtlasTex(flatAtlas(geos, twig(k), k === 'snow'), atlasBleedColors(k === 'leaf')) };
}
const stateOf = (id, snowy) => SEASONS[id].leaf ? 'leaf' : snowy ? 'snow' : 'bare';
export const treesReady = () => !!forest;

export async function loadNature() {
  try { await loadTrees(); } catch (e) { console.warn('trees', e.message); }

  // Build procedural prairie dead-grass tuft texture (straw/tan blades dusted with frost)
  const tuft = live => {
    const GC = cv(256, 256), gg = GC.getContext('2d'), rg = rng(311);
    for (let i = 0; i < 48; i++) {
      const x0 = 128 + (rg() - .5) * 140;
      const h = 75 + rg() * 155;
      const lean = (rg() - .5) * 95;
      const w = 3.2 + rg() * 4.5;
      const tone = rg();
      const cr = Math.round((live ? 44 : 115) + tone * 65), cg = Math.round((live ? 96 : 92) + tone * 52), cb = Math.round((live ? 34 : 52) + tone * 34);
      const grad = gg.createLinearGradient(x0, 256, x0 + lean, 256 - h);
      grad.addColorStop(0, `rgb(${Math.round(cr * .5)},${Math.round(cg * .48)},${Math.round(cb * .46)})`);
      grad.addColorStop(.55, `rgb(${cr},${cg},${cb})`);
      grad.addColorStop(1, rg() > .62 ? live ? `rgb(128,160,66)` : `rgb(218,224,232)` : `rgb(${Math.min(255, cr + 25)},${Math.min(255, cg + 22)},${Math.min(255, cb + 16)})`);
      gg.strokeStyle = grad; gg.lineWidth = w; gg.lineCap = 'round';
      gg.beginPath(); gg.moveTo(x0, 256); gg.quadraticCurveTo(x0 + lean * .42, 256 - h * .58, x0 + lean, 256 - h); gg.stroke();
      if (rg() < .24) {
        gg.fillStyle = `rgb(${Math.round(cr * .8)},${Math.round(cg * .74)},${Math.round(cb * .62)})`;
        gg.beginPath(); gg.ellipse(x0 + lean, 256 - h, 4.5, 11, lean * .006, 0, Math.PI * 2); gg.fill();
      } else if (live && rg() < .16) {
        gg.fillStyle = rg() < .6 ? '#e8c21f' : '#c9b4e0'; gg.beginPath(); gg.arc(x0 + lean, 256 - h, 6.5, 0, Math.PI * 2); gg.fill();
      }
    }
    return mkTex(GC, false);
  };
  const grassM = [tuft(false), tuft(true)];
  const grassMat = new THREE.MeshStandardMaterial({ map: grassM[0], alphaTest: .36, side: THREE.DoubleSide, roughness: .95, metalness: 0 });
  grassMat.onBeforeCompile = s => {
    s.uniforms.uSno = SZ.sno;
    s.fragmentShader = 'uniform float uSno;\n' + FOLIAGE_SSS + s.fragmentShader
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vec3(0.,1.,0.)); vec3 nonPerturbedNormal=normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        {
          vec3 sssUp = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
          float sssSnow = 1. - smoothstep(.22, .42, diffuseColor.b);
          float sssGate = mix(.12, 1., 1. - smoothstep(.2, .6, uSno)) * sssSnow;
          vec3 sssTint = diffuseColor.rgb * vec3(1.35, 1.18, .72);
          reflectedLight.directDiffuse += foliageSSS(sssTint, sssUp, geometryViewDir, directionalLights[0].direction, directionalLights[0].color, .20, .06, 2.6, 1.35, sssGate);
        }
        #endif`);
  };
  grassMat.customProgramCacheKey = () => 'pgrass-sss1';

  // Dormant winter shrub card
  const SC = cv(256, 256), sg = SC.getContext('2d'), rs = rng(513);
  const drawTwig = (x, y, a, l, w, depth) => {
    const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l;
    sg.strokeStyle = depth > 2 ? '#3f342a' : depth > 1 ? '#4f4236' : '#5e5042';
    sg.lineWidth = w; sg.lineCap = 'round';
    sg.beginPath(); sg.moveTo(x, y); sg.lineTo(X, Y); sg.stroke();
    if (rs() < .55) {
      sg.strokeStyle = 'rgba(218,228,240,.58)'; sg.lineWidth = Math.max(.8, w * .42);
      sg.beginPath(); sg.moveTo(x, y - w * .25); sg.lineTo(X, Y - w * .25); sg.stroke();
    }
    if (depth <= 0) return;
    const kids = 2 + (rs() < .4 ? 1 : 0);
    for (let i = 0; i < kids; i++) drawTwig(X, Y, a + (rs() - .5) * 1.15, l * (.62 + rs() * .18), Math.max(1.2, w * .68), depth - 1);
  };
  for (let i = 0; i < 7; i++) drawTwig(128 + (rs() - .5) * 56, 252, (rs() - .5) * 1.15, 64 + rs() * 24, 5.2, 3);
  const SL = cv(256, 256), sl = SL.getContext('2d'); sl.drawImage(SC, 0, 0);
  for (let i = 0; i < 620; i++) {
    const a = Math.PI * (1 + rs()), q = Math.sqrt(rs()) * 118, x = 128 + Math.cos(a) * q, y = 214 + Math.sin(a) * q * 1.35 + rs() * 34, k = 3 + rs() * 5;
    sl.fillStyle = `hsl(66,${16 + rs() * 16}%,${46 + rs() * 40}%)`; sl.beginPath(); sl.ellipse(x, y, k, k * .55, rs() * 6.28, 0, Math.PI * 2); sl.fill();
  }
  const shrubM = [mkTex(SC, false), mkTex(SL, false)];
  const shrubMat = new THREE.MeshStandardMaterial({ map: shrubM[0], alphaTest: .35, side: THREE.DoubleSide, roughness: .94 });
  const uShrubLeaf = { value: 0 };
  shrubMat.onBeforeCompile = s => {
    s.uniforms.uLeaf = uShrubLeaf;
    s.fragmentShader = 'uniform float uLeaf;\n' + FOLIAGE_SSS + s.fragmentShader
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        {
          float sssSnow = 1. - smoothstep(.20, .38, diffuseColor.b);
          float sssMask = step(.5, uLeaf) * smoothstep(.015, .05, max(diffuseColor.r, diffuseColor.g)) * sssSnow;
          vec3 sssTint = diffuseColor.rgb * vec3(1.10, 1.16, .42);
          reflectedLight.directDiffuse += foliageSSS(sssTint, geometryNormal, geometryViewDir, directionalLights[0].direction, directionalLights[0].color, .25, .04, 3.2, .8, sssMask);
        }
        #endif`);
  };
  shrubMat.customProgramCacheKey = () => 'pshrub-sss1';

  // Distant winter treeline silhouette strip
  const TC = cv(512, 128), tg = TC.getContext('2d'), rt = rng(889);
  const bgG = tg.createLinearGradient(0, 72, 0, 128);
  bgG.addColorStop(0, 'rgba(64,74,82,0)'); bgG.addColorStop(.55, 'rgba(58,68,78,.88)'); bgG.addColorStop(1, 'rgba(52,62,72,1)');
  tg.fillStyle = bgG; tg.fillRect(0, 72, 512, 56);
  for (let i = 0; i < 190; i++) {
    const cx = (i / 190) * 512 + (rt() - .5) * 4, isSpruce = rt() < .42, h = isSpruce ? 28 + rt() * 44 : 18 + rt() * 34, w = isSpruce ? 4.5 + rt() * 5.5 : 7 + rt() * 11, sh = Math.round(44 + rt() * 30);
    if (isSpruce) {
      for (let t = 0; t < 7; t++) {
        const f = t / 6, y = 128 - h * (.12 + f * .85), rx = Math.max(1.2, w * (1 - f * .82) * (.75 + rt() * .4)), ry = Math.max(2, h * .14);
        tg.fillStyle = `rgba(${sh - 4},${sh + 6},${sh + 10},${.68 + rt() * .25})`;
        tg.beginPath(); tg.ellipse(cx + (rt() - .5) * 1.4, y, rx, ry, 0, 0, Math.PI * 2); tg.fill();
      }
      tg.fillStyle = 'rgba(202,216,232,.18)'; tg.beginPath(); tg.ellipse(cx, 128 - h * .86, w * .35, h * .12, 0, 0, Math.PI * 2); tg.fill();
    } else {
      const puffs = 3 + Math.floor(rt() * 3);
      for (let p = 0; p < puffs; p++) {
        const ox = (rt() - .5) * w * .8, oy = 128 - h * (.42 + rt() * .52), rx = w * (.32 + rt() * .32), ry = h * (.20 + rt() * .20);
        tg.fillStyle = `rgba(${sh + 10},${sh + 10},${sh + 14},${.52 + rt() * .26})`;
        tg.beginPath(); tg.ellipse(cx + ox, oy, rx, ry, 0, 0, Math.PI * 2); tg.fill();
      }
    }
  }
  const treeLineTex = mkTex(TC, true); treeLineTex.wrapT = THREE.ClampToEdgeWrapping;
  onSeason(({ id }) => {
    const s = SEASONS[id], live = id === 'spring' || id === 'summer';
    grassMat.map = grassM[live ? 1 : 0]; shrubMat.map = shrubM[s.leaf];
    uShrubLeaf.value = s.leaf ? 1 : 0;
    shrubMat.color.set(s.leaf ? id === 'fall' ? '#c06a3a' : s.lA : '#ffffff');
  });

  // Flowers
  const FC = cv(256, 192), fc = FC.getContext('2d'), rf = rng(4021);
  for (let i = 0; i < 150; i++) { const x = 14 + rf() * 228, h = 40 + rf() * 95; fc.strokeStyle = `hsl(${92 + rf() * 28},${42 + rf() * 18}%,${15 + rf() * 20}%)`; fc.lineWidth = 3 + rf() * 5; fc.lineCap = 'round'; fc.beginPath(); fc.moveTo(x, 192); fc.quadraticCurveTo(x + (rf() - .5) * 18, 192 - h * .6, x + (rf() - .5) * 44, 192 - h); fc.stroke(); }
  for (let i = 0; i < 46; i++) {
    const x = 18 + rf() * 220, y = 22 + Math.pow(rf(), .8) * 108, R = 9 + rf() * 6, n = 6, o = rf() * 6;
    for (let k = 0; k < n; k++) { const a = o + k / n * 6.283, v = Math.round(178 + rf() * 77); fc.fillStyle = `rgb(${v},${v},${v})`; fc.beginPath(); fc.ellipse(x + Math.cos(a) * R * .56, y + Math.sin(a) * R * .5, R * .58, R * .42, a, 0, 6.283); fc.fill(); }
    fc.fillStyle = '#e8b21c'; fc.beginPath(); fc.arc(x, y, R * .27, 0, 6.283); fc.fill();
  }
  const flowerMat = new THREE.MeshStandardMaterial({ map: mkTex(FC, false), alphaTest: .4, side: THREE.DoubleSide, roughness: .9 });
  flowerMat.onBeforeCompile = s => {
    s.fragmentShader = FOLIAGE_SSS + s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); vec3 nonPerturbedNormal=normal;')
      .replace('#include <color_fragment>', '#if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)||defined(USE_COLOR_ALPHA)\n float fq=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)); diffuseColor.rgb*=mix(vec3(1.),vColor.rgb,1.-smoothstep(.02,.07,fq));\n#endif')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        {
          vec3 sssTint = diffuseColor.rgb * vec3(1.30, 1.22, .68);
          reflectedLight.directDiffuse += foliageSSS(sssTint, geometryNormal, geometryViewDir, directionalLights[0].direction, directionalLights[0].color, .25, .05, 3.0, 1.3, 1.);
        }
        #endif`);
  };
  flowerMat.customProgramCacheKey = () => 'flower-sss1';
  extraTex = { grassMat, shrubMat, treeLineTex, flowerMat };
}

export function getNatureExtra() { return extraTex; }
