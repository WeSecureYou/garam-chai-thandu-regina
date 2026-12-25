// Facade texture arrays, painted on canvas. Every layer is 4x4 cells (cell = one window bay by one storey).
// Upgraded with recessed window reveal depth, stone lintels, frosted corner vignettes, richer mortar/weathering,
// multi-type interior-mapped (parallax) rooms with blinds/curtains/TV glow, cloud shadows, and sun-tinted haze.
import { SZ, SNOW_GLSL } from './season.js';
import * as THREE from 'three';
import { LITE } from './power.js';
import { SCAN_GLSL, scanUniforms } from './scans.js';
import { pack } from './facadepack.js';

const S = 512, C = S / 4;
export const L = { siding: 0, brick: 1, shop: 2, apt: 3, glass: 4, metal: 5, stone: 6, snow: 7, shingle: 8, plain: 9, stucco: 10, bluglass: 11, curtain: 12, ribbon: 13, lime: 14, arch: 15,
  // these have no picture of their own, the shader draws them: house window, lapped boards, stucco, boards and battens, brick, concrete, painted wall ad, lit clock dial
  pane: 16, lap: 17, render: 18, batten: 19, bare: 20, slab: 21, ad: 22, clock: 23 };
let s = 7; const R = (a = 1, b = 0) => { s = (s * 16807) % 2147483647; return b + (s / 2147483647) * (a - b); };
const cv = size => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(size / S, size / S);
  return g;
};
const speck = (g, n, col, a, m = 3) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.globalAlpha = R(a); g.fillRect(R(S), R(S), R(m, 1), R(m, 1)); } g.globalAlpha = 1; };
// col = colour, h = height (grey), m = r:emissive g:roughness
function layer(draw) { return size => {
  const col = cv(size), h = cv(size), m = cv(size); h.fillStyle = '#808080'; h.fillRect(0, 0, S, S); m.fillStyle = 'rgb(0,225,255)'; m.fillRect(0, 0, S, S); draw(col, h, m); return [col, h, m];
}; }
const each = f => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) f(x * C, y * C, x, y); };
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

function frostCorner(col, x, y, w, ht) {
  // Subtle frozen condensation / hoarfrost creep around lower window corners
  const r = Math.min(w, ht) * .36;
  for (const cx of [x, x + w]) {
    const gr = col.createRadialGradient(cx, y + ht, 1, cx, y + ht, r);
    gr.addColorStop(0, 'rgba(225,238,250,0.42)');
    gr.addColorStop(.55, 'rgba(205,224,242,0.14)');
    gr.addColorStop(1, 'rgba(205,224,242,0)');
    col.fillStyle = gr;
    col.fillRect(x, y, w, ht);
  }
}

function pane(col, h, m, x, y, w, ht, { frame = '#eceae4', fw = 5, bars = 1, sill = true, curtain = true, dark = '#222e38', lintel = false } = {}) {
  // Deep recessed masonry/trim shadow cavity behind frame
  if (lintel) {
    box(col, '#b9b1a5', x - fw - 4, y - fw - 10, w + fw * 2 + 8, 9);
    box(col, 'rgba(0,0,0,0.34)', x - fw - 2, y - fw - 1, w + fw * 2 + 4, 4);
    box(h, '#dcdcdc', x - fw - 4, y - fw - 10, w + fw * 2 + 8, 9);
    box(m, 'rgb(0,220,0)', x - fw - 4, y - fw - 10, w + fw * 2 + 8, 9);
  }
  // Outer reveal bevel (darkens perimeter so flat wall looks thick!)
  box(col, 'rgba(12,16,22,0.42)', x - fw - 2, y - fw - 2, w + fw * 2 + 4, ht + fw * 2 + 4);
  box(h, '#626262', x - fw - 2, y - fw - 2, w + fw * 2 + 4, ht + fw * 2 + 4);

  // Outer window casing frame
  box(col, frame, x - fw, y - fw, w + fw * 2, ht + fw * 2);
  box(h, '#c4c4c4', x - fw, y - fw, w + fw * 2, ht + fw * 2);
  box(m, 'rgb(0,148,0)', x - fw, y - fw, w + fw * 2, ht + fw * 2);

  // Inner glass plane (recessed deep in height map for stronger normal shading)
  const gr = col.createLinearGradient(x, y, x + w * .38, y + ht);
  gr.addColorStop(0, '#728d9f');
  gr.addColorStop(.32, dark);
  gr.addColorStop(1, '#141b22');
  col.fillStyle = gr; col.fillRect(x, y, w, ht);
  box(h, '#343434', x, y, w, ht);
  box(m, 'rgb(255,24,0)', x, y, w, ht);

  // Top & side inner reveal ambient occlusion shadows
  box(col, 'rgba(0,0,0,0.46)', x, y, w, 6);
  box(col, 'rgba(0,0,0,0.34)', x, y, 5, ht);
  box(col, 'rgba(0,0,0,0.22)', x + w - 3, y, 3, ht);

  if (curtain) {
    const k = R();
    col.globalAlpha = .58;
    col.fillStyle = ['#cbb89b', '#b89f9f', '#9bb0a7', '#d8d2c6', '#9ea6b2'][Math.floor(R(5))];
    if (k < .38) {
      col.fillRect(x, y, w * .23, ht);
      col.fillRect(x + w * .77, y, w * .23, ht);
      col.globalAlpha = .16; col.fillStyle = '#000';
      for (const sx of [x + w * .08, x + w * .17, x + w * .83, x + w * .92]) col.fillRect(sx, y, 2, ht);
    } else if (k < .76) {
      const d = ht * R(.62, .22);
      col.fillRect(x, y, w, d);
      col.globalAlpha = .24; col.fillStyle = '#000';
      for (let i = 4; i < d; i += 5) col.fillRect(x, y + i, w, 1.3);
    }
    col.globalAlpha = 1;
  }

  // Winter frost vignette in bottom corners
  frostCorner(col, x, y, w, ht);

  for (let i = 1; i <= bars; i++) {
    const bx = x + w * i / (bars + 1) - 2;
    box(col, frame, bx, y, 4, ht);
    box(h, '#a8a8a8', bx, y, 4, ht);
    box(m, 'rgb(0,148,0)', bx, y, 4, ht);
  }
  if (bars === 1 && ht > 54) {
    // Horizontal meeting rail on double-hung windows
    box(col, frame, x, y + ht * .52, w, 4);
    box(h, '#aeaeae', x, y + ht * .52, w, 4);
    box(m, 'rgb(0,148,0)', x, y + ht * .52, w, 4);
  }
  if (sill) {
    // Snow-topped projecting sill + dark shadow strip underneath
    box(col, 'rgba(0,0,0,0.38)', x - fw - 3, y + ht + fw + 6, w + fw * 2 + 6, 5);
    box(m, 'rgb(0,210,0)', x - fw - 4, y + ht + fw - 1, w + fw * 2 + 8, 8);
    box(col, '#d8d5ce', x - fw - 4, y + ht + fw + 3, w + fw * 2 + 8, 4);
    box(col, '#f2f6fb', x - fw - 4, y + ht + fw - 2, w + fw * 2 + 8, 5);
    box(h, '#f0f0f0', x - fw - 4, y + ht + fw - 2, w + fw * 2 + 8, 9);
  }
}

const LAYERS = [
  // 0: vinyl/wood siding (houses)
  layer((c, h, m) => {
    box(c, '#e8e5de', 0, 0, S, S); speck(c, 1100, '#b5afa2', .16, 12);
    for (let y = 0; y < S; y += 11) { box(c, 'rgba(38,40,50,.34)', 0, y, S, 2); box(c, 'rgba(255,255,255,.45)', 0, y + 2, S, 1); box(h, '#3c3c3c', 0, y, S, 2); box(h, '#9a9a9a', 0, y + 2, S, 6); }
    each((x, y, i, j) => { if ((i + j * 3) % 4 === 1 && R() < .42) return; pane(c, h, m, x + 31, y + 32, 66, 54, { bars: 1, lintel: false }); });
  }),
  // 1: brick commercial / apartment
  layer((c, h, m) => {
    box(c, '#cfc2b6', 0, 0, S, S); speck(c, 650, '#847062', .14, 16);
    each((x, y) => { pane(c, h, m, x + 28, y + 30, 72, 68, { frame: '#443b34', bars: 1, lintel: true }); });
  }),
  // 2: storefront retail ground floor (clean dark glazing; rich varied interiors come from parallax shader)
  layer((c, h, m) => {
    box(c, '#2d3035', 0, 0, S, S);
    each((x, y, i) => {
      box(c, '#6f6d6a', x, y + 113, C, 15); box(h, '#b8b8b8', x, y + 113, C, 15);
      box(c, '#3e4247', x, y, C, 19); box(h, '#c4c4c4', x, y, C, 19);
      box(c, 'rgba(0,0,0,0.34)', x, y + 19, C, 4);
      if (i === 2) {
        pane(c, h, m, x + 16, y + 25, 96, 97, { frame: '#6e757c', fw: 4, sill: false, curtain: false, dark: '#10161d' });
        box(c, '#c9cfd4', x + 58, y + 66, 3.5, 24); box(c, '#c9cfd4', x + 66.5, y + 66, 3.5, 24);
        box(m, 'rgb(0,70,0)', x + 58, y + 66, 12, 24);
      } else {
        pane(c, h, m, x + 6, y + 25, 116, 84, { frame: '#6e757c', fw: 4, bars: 0, sill: false, curtain: false, dark: '#10161d' });
        // Slim horizontal mullion near transom top
        box(c, '#585f66', x + 6, y + 38, 116, 2.5); box(h, '#a8a8a8', x + 6, y + 38, 116, 2.5); box(m, 'rgb(0,110,0)', x + 6, y + 38, 116, 2.5);
      }
    });
  }),
  // 3: apartment stucco/precast
  layer((c, h, m) => {
    box(c, '#dcd3c5', 0, 0, S, S); speck(c, 2600, '#8f8476', .22, 3);
    each((x, y, i) => {
      box(c, '#b4aba0', x, y + 119, C, 9); box(h, '#b6b6b6', x, y + 119, C, 9);
      box(c, 'rgba(0,0,0,0.22)', x, y + 116, C, 3);
      if (i % 2) {
        pane(c, h, m, x + 16, y + 26, 96, 90, { bars: 1, sill: false });
        c.globalAlpha = .92;
        for (let k = 0; k < 13; k++) box(c, '#3a3e42', x + 6 + k * 9.6, y + 84, 2, 35);
        box(c, '#3a3e42', x + 4, y + 82, 120, 4);
        box(c, '#f2f6fa', x + 4, y + 78, 120, 5);
        c.globalAlpha = 1;
      } else pane(c, h, m, x + 34, y + 32, 60, 58, { bars: 1, lintel: true });
    });
  }),
  // 4: modern glass office
  layer((c, h, m) => {
    box(c, '#4c5760', 0, 0, S, S);
    each((x, y) => {
      for (let k = 0; k < 2; k++) {
        pane(c, h, m, x + 5 + k * 64, y + 28, 54, 94, { frame: '#8a959c', fw: 3, bars: 0, sill: false, curtain: false, dark: '#283f4d' });
        box(c, 'rgba(0,0,0,0.34)', x + 5 + k * 64, y + 28, 54, 5);
      }
      box(c, '#3e4a52', x, y, C, 24); box(h, '#bcbcbc', x, y, C, 24); box(m, 'rgb(0,86,0)', x, y, C, 24);
      box(c, 'rgba(0,0,0,0.36)', x, y + 24, C, 4);
    });
  }),
  // 5: corrugated metal / warehouse
  layer((c, h, m) => {
    for (let x = 0; x < S; x += 16) {
      const g = c.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, '#d6dadb'); g.addColorStop(.5, '#e6e8e9'); g.addColorStop(1, '#d1d5d7');
      c.fillStyle = g; c.fillRect(x, 0, 16, S);
      const q = h.createLinearGradient(x, 0, x + 16, 0);
      q.addColorStop(0, '#727272'); q.addColorStop(.5, '#969696'); q.addColorStop(1, '#727272');
      h.fillStyle = q; h.fillRect(x, 0, 16, S);
    }
    box(m, 'rgb(0,118,255)', 0, 0, S, S); speck(c, 320, '#6b4a30', .24, 9);
  }),
  // 6: stone civic building (real-scale ashlar courses: ~12 per floor, ~35 cm high)
  layer((c, h, m) => {
    box(c, '#ddd4c0', 0, 0, S, S);
    const ch = C / 12, bw = C / 5;
    for (let r = 0; r < 48; r++) {
      const y = r * ch, o = (r % 2) * bw * .5;
      for (let x = -bw; x < S + bw; x += bw) {
        const k = R(), w = R();
        c.fillStyle = `rgba(${155 + k * 55 + w * 14},${143 + k * 50 + w * 6},${120 + k * 46 - w * 10},.26)`;
        c.fillRect(x + o, y, bw - .8, ch - .8);
        box(c, 'rgba(65,55,42,.26)', x + o, y, bw, 1);
        box(c, 'rgba(65,55,42,.24)', x + o, y, 1, ch);
        box(h, '#5e5e5e', x + o, y, bw, 1);
        box(h, '#5e5e5e', x + o, y, 1, ch);
      }
    }
    speck(c, 1200, '#9b8c70', .18, 3);
    each((x, y) => { pane(c, h, m, x + 38, y + 26, 52, 82, { frame: '#5b5344', bars: 1, lintel: true }); });
  }),
  // 7: snow
  layer((c, h, m) => {
    box(c, '#f1f5fa', 0, 0, S, S);
    for (let i = 0; i < 240; i++) {
      const x = R(S), y = R(S), r = R(50, 12), g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(192,210,232,.30)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, S, S);
      if (i < 95) {
        const q = h.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, i % 2 ? 'rgba(205,205,205,.38)' : 'rgba(72,72,72,.32)'); q.addColorStop(1, 'rgba(128,128,128,0)');
        h.fillStyle = q; h.fillRect(0, 0, S, S);
      }
    }
    box(m, 'rgb(0,205,255)', 0, 0, S, S);
  }),
  // 8: roof shingle with snow patches
  layer((c) => {
    box(c, '#868990', 0, 0, S, S);
    for (let i = 0; i < 130; i++) {
      const x = R(S), y = R(S), r = R(70, 20), g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(244,248,253,.95)'); g.addColorStop(.6, 'rgba(238,245,252,.6)'); g.addColorStop(1, 'rgba(238,245,252,0)');
      c.fillStyle = g; c.fillRect(0, 0, S, S);
    }
  }),
  // 9: plain trim / plaster
  layer((c) => { box(c, '#f0efec', 0, 0, S, S); speck(c, 1800, '#777', .12, 5); }),
  // 10: stucco
  layer((c, h, m) => {
    box(c, '#ece6da', 0, 0, S, S); speck(c, 5000, '#8a8374', .22, 2.5); speck(h, 5000, '#fff', .3, 2.5);
    each((x, y, i, j) => { if ((i * 3 + j) % 5 === 2) return; pane(c, h, m, x + 26, y + 32, 76, 50, { frame: '#5e4634', bars: 2, lintel: true }); });
  }),
  // 11: blue curtain glass (crisp spandrel band, anodized mullions & recessed vision pane depth)
  layer((c, h, m) => {
    box(c, '#253139', 0, 0, S, S);
    each((x, y) => {
      // Spandrel panel at top of each floor slab
      const sg = c.createLinearGradient(x, y, x, y + 34);
      sg.addColorStop(0, '#445764'); sg.addColorStop(1, '#31424c');
      c.fillStyle = sg; c.fillRect(x + 3, y + 2, C - 6, 31);
      box(h, '#b8b8b8', x + 3, y + 2, C - 6, 31);
      box(m, 'rgb(0,72,0)', x + 3, y + 2, C - 6, 31);
      // Recessed vision glass opening with deep shadow transom & side reveals
      const g = c.createLinearGradient(x, y + 35, x + C, y + C);
      g.addColorStop(0, '#7292a0'); g.addColorStop(.45, '#354b57'); g.addColorStop(1, '#263843');
      c.fillStyle = g; c.fillRect(x + 5, y + 36, C - 10, C - 40);
      box(c, 'rgba(6,12,18,0.48)', x + 5, y + 36, C - 10, 6);
      box(c, 'rgba(6,12,18,0.34)', x + 5, y + 36, 4, C - 40);
      box(m, 'rgb(225,22,0)', x + 5, y + 36, C - 10, C - 40);
      // Slim center vertical mullion + outer structural mullions
      box(c, '#8b99a2', x + 62, y + 35, 3, C - 37); box(h, '#b4b4b4', x + 62, y + 35, 3, C - 37); box(m, 'rgb(0,68,0)', x + 62, y + 35, 3, C - 37);
      box(c, '#9ba8b0', x, y, 4, C); box(h, '#d4d4d4', x, y, 4, C); box(m, 'rgb(0,76,0)', x, y, 4, C);
      box(c, '#9ba8b0', x, y + 33, C, 3); box(h, '#d4d4d4', x, y + 33, C, 3); box(m, 'rgb(0,76,0)', x, y + 33, C, 3);
      box(h, '#3c3c3c', x + 5, y + 36, C - 10, C - 40);
    });
  }),
  // 12: curtain wall: tall panes, slim aluminium mullions, spandrel at each slab
  layer((c, h, m) => {
    box(c, '#32414b', 0, 0, S, S);
    each((x, y) => {
      for (let k = 0; k < 2; k++) {
        const X = x + k * 64, t = R(), g = c.createLinearGradient(X, y, X + 40, y + C);
        g.addColorStop(0, t < .5 ? '#90acb9' : '#7b99a9'); g.addColorStop(.45, '#476270'); g.addColorStop(1, '#2b3f4a');
        c.fillStyle = g; c.fillRect(X + 3, y + 25, 58, 100);
        box(c, 'rgba(6,12,18,0.44)', X + 3, y + 25, 58, 6);
        box(c, 'rgba(6,12,18,0.28)', X + 3, y + 25, 3, 100);
        box(m, 'rgb(235,18,0)', X + 3, y + 25, 58, 100);
        box(h, '#383838', X + 3, y + 25, 58, 100);
        box(c, '#536873', X + 2, y + 2, 60, 20); box(h, '#b4b4b4', X + 2, y + 2, 60, 20); box(m, 'rgb(0,48,0)', X + 2, y + 2, 60, 20);
        box(c, '#b9c3c8', X, y, 3, C); box(h, '#e4e4e4', X, y, 3, C); box(m, 'rgb(0,80,0)', X, y, 3, C);
      }
      box(c, '#aeb9bf', x, y + 22, C, 3); box(h, '#d8d8d8', x, y + 22, C, 3);
    });
  }),
  // 13: ribbon windows between precast bands
  layer((c, h, m) => {
    box(c, '#dcd8cf', 0, 0, S, S); speck(c, 2600, '#8d877a', .18, 2.5);
    each((x, y) => {
      box(h, '#c8c8c8', x, y, C, 50); box(c, 'rgba(55,50,44,.4)', x, y + 48, C, 4);
      pane(c, h, m, x, y + 52, C, 62, { frame: '#555e65', fw: 0, bars: 2, sill: false, dark: '#273d49' });
      box(c, 'rgba(0,0,0,.32)', x, y + 52, C, 8);
      box(c, '#f2efe8', x, y + 114, C, 4); box(h, '#e8e8e8', x, y + 114, C, 4);
      box(c, 'rgba(60,55,48,.4)', x + 126, y, 2, 50);
    });
  }),
  // 14: Tyndall limestone, real-scale ashlar courses, mottled, no windows
  layer((c, h) => {
    box(c, '#efe7d6', 0, 0, S, S); speck(c, 2200, '#a4926f', .14, 4);
    const ch = C / 12, bw = C / 5;
    for (let r = 0; r < 48; r++) {
      const y = r * ch, o = (r % 2) * bw * .5;
      for (let x = -bw; x < S + bw; x += bw) {
        const k = R(), w = R();
        c.fillStyle = `rgba(${165 + k * 65 + w * 12},${150 + k * 60 + w * 4},${122 + k * 54 - w * 8},.24)`;
        c.fillRect(x + o, y, bw - .8, ch - .8);
        box(c, 'rgba(85,72,52,.24)', x + o, y, bw, 1);
        box(c, 'rgba(85,72,52,.22)', x + o, y, 1, ch);
        box(h, '#626262', x + o, y, bw, 1);
        box(h, '#626262', x + o, y, 1, ch);
      }
    }
  }),
  // 15: brick with round-headed windows and stone hoods
  layer((c, h, m) => {
    box(c, '#cfc3b8', 0, 0, S, S); speck(c, 450, '#8d7a6c', .12, 16);
    each((x, y) => {
      const cx = x + 64, top = y + 44;
      const dome = (g, f, r) => { g.fillStyle = f; g.beginPath(); g.arc(cx, top, r, Math.PI, 0); g.lineTo(cx + r, y + 112); g.lineTo(cx - r, y + 112); g.fill(); };
      dome(c, '#e9e0cd', 34); dome(m, 'rgb(0,220,0)', 34); dome(h, '#dcdcdc', 34);
      dome(c, 'rgba(0,0,0,0.45)', 28); dome(h, '#525252', 28);
      dome(c, '#3d342c', 26); dome(h, '#404040', 26);
      const g = c.createLinearGradient(cx - 22, top - 22, cx + 10, y + 108);
      g.addColorStop(0, '#8ba3b2'); g.addColorStop(.4, '#293742'); g.addColorStop(1, '#161e25');
      dome(c, g, 22); dome(m, 'rgb(255,26,0)', 22);
      box(c, '#3d342c', cx - 2, top - 22, 4, 90); box(c, '#3d342c', cx - 22, top, 44, 4);
      box(c, '#f4f7fb', x + 26, y + 112, 76, 7); box(h, '#f0f0f0', x + 26, y + 112, 76, 7);
    });
  }),
];

// ready: the same pictures unpacked from a file (facadeload.js); without them, or at another size, they are painted here
export function facadeArrays(aniso, ready) {
  const n = LAYERS.length, OS = LITE ? 256 : aniso > 2 ? 1024 : 512, has = ready?.S === OS && ready.n === n, A = has ? ready.A : new Uint8Array(OS * OS * 4 * n), M = has ? ready.M : new Uint8Array(OS * OS * 4 * n);
  if (has) ready.A = ready.M = null;
  // Rasterize linework, glass masks and relief at the target resolution, one layer at a time.
  s = 7;
  const grab = c => c.getImageData(0, 0, OS, OS).data;
  if (!has) LAYERS.forEach((paint, k) => {
    const [c, h, m] = paint(OS);
    pack(k, grab(c), grab(h), grab(m), OS, A, M); for (const q of [c, h, m]) q.canvas.width = q.canvas.height = 1;
  });
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, OS, OS, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
  return { color: mk(A, true), aux: mk(M, false) };
}

function adAtlas(aniso) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const ads = [
    { x: 0, y: 0, gu: 'કચ્છી ચા & નાસ્તો', en: 'HOT CHAI · SNACKS · EST. 1994', fg: '#f0e2c2', acc: '#d48d46', bd: '#e8d7b2' },
    { x: 512, y: 0, gu: 'સુરતી ફરસાણ', en: 'FRESH SWEETS · REGINA SK', fg: '#e9e5d8', acc: '#7aa0c4', bd: '#cfd8df' },
    { x: 0, y: 256, gu: 'પટેલ મોટર્સ', en: 'TIRES & SERVICE · OPEN DAILY', fg: '#efe4d4', acc: '#c95e47', bd: '#e0cfc0' },
    { x: 512, y: 256, gu: 'મેઘદૂત કાપડ', en: 'FINE FABRICS · SILKS & SUITS', fg: '#ebe6d6', acc: '#5ca39d', bd: '#cfe0dc' },
  ];
  for (const a of ads) {
    g.save(); g.translate(a.x, a.y);
    // Subtle translucent washed backdrop coat so old brick peeks through
    g.fillStyle = 'rgba(28,24,22,0.22)'; g.fillRect(20, 20, 472, 216);
    g.strokeStyle = a.bd; g.globalAlpha = .58; g.lineWidth = 4; g.strokeRect(24, 24, 464, 208);
    g.lineWidth = 1.5; g.strokeRect(33, 33, 446, 190);
    g.globalAlpha = .82; g.fillStyle = a.acc; g.fillRect(46, 140, 420, 5);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = a.fg; g.globalAlpha = .88;
    g.font = '700 54px "Baloo Bhai 2","Noto Sans Gujarati",sans-serif';
    g.fillText(a.gu, 256, 94, 430);
    g.font = '700 24px "Helvetica Neue",Arial,sans-serif';
    g.fillStyle = a.acc; g.globalAlpha = .9;
    g.fillText(a.en, 256, 178, 420);
    g.restore();
  }
  // Distressed weathering / peeling paint speckles
  g.globalCompositeOperation = 'destination-out';
  let rs = 91; const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  for (let i = 0; i < 420; i++) {
    g.globalAlpha = rnd() * .42;
    g.fillStyle = '#000';
    g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 24, 1 + rnd() * 14);
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(4, aniso); t.needsUpdate = true;
  return t;
}

export function facadeMaterial(aniso, U, ready) {
  const { color, aux } = facadeArrays(aniso, ready);
  const ads = adAtlas(aniso);
  U.sunDir ||= { value: new THREE.Vector3(0, .3, -1) };
  U.uCloud ||= { value: .25 };
  U.uCloudT ||= { value: 0 };
  U.uTime ||= { value: 0 };
  U.wet ||= { value: 0 };

  const matOpts = { vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 1.15 };
  matOpts.defines = {};
  if (U.rooms) matOpts.defines.ROOMS = 1;
  if (LITE) matOpts.defines.FAC_LITE = 1;
  // path-traced shop interiors (tools/blender/shop_rooms.py); until the picture arrives the drawn rooms stand in
  const tRooms = { value: null }, roomsOn = { value: 0 };
  if (U.rooms) new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'models/kit/rooms.webp', t => { t.colorSpace = THREE.SRGBColorSpace; tRooms.value = t; roomsOn.value = 1; });
  const m = new THREE.MeshStandardMaterial(matOpts);

  m.onBeforeCompile = sh => {
    scanUniforms(sh);
    sh.uniforms.tCol = { value: color };
    sh.uniforms.tAux = { value: aux };
    sh.uniforms.tAd = { value: ads };
    sh.uniforms.tRooms = tRooms;
    sh.uniforms.uRoomsOn = roomsOn;
    sh.uniforms.uNight = U.night;
    sh.uniforms.uSunDir = U.sunDir;
    sh.uniforms.uCloud = U.uCloud;
    sh.uniforms.uCloudT = U.uCloudT;
    sh.uniforms.uTime = U.uTime;
    sh.uniforms.uSno = SZ.sno;
    sh.uniforms.uWet = U.wet;

    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aT; uniform float uSno; varying vec3 vT; varying float vNy; varying vec3 vWp,vWn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT; vNy=normal.y; vWn=normal; if(uSno<.4&&fract(aT.z)>.2)transformed=vec3(0.,-60.,0.); vWp=(modelMatrix*vec4(position,1.)).xyz;');

    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        precision highp sampler2DArray;
        uniform sampler2DArray tCol,tAux;
        uniform sampler2D tAd,tRooms;
        uniform float uRoomsOn;
        uniform float uNight,uCloud,uCloudT,uTime,uSno,uWet;
        uniform vec3 uSunDir;
        varying vec3 vT; varying float vNy; varying vec3 vWp,vWn;
        ${SCAN_GLSL}
        ${SNOW_GLSL}
        vec4 gAux; vec2 gSN,gLap; float gCur,gWet=0.; vec3 gRoomEmis,gRef=vec3(0.); float grain=0.,gSky=1.,gRough=0.;
        float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float cn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      `)
      .replace('void main() {', `// what a lit room shows from far off: a bright ceiling, a darker floor, shelves and people as dark shapes
        float winPat(vec2 q,float h){ float a=mix(.42,1.25,smoothstep(.0,.95,q.y)); a*=.8+.2*step(.35,fract(q.x*(2.+floor(h*3.))+h*7.)); float s=step(q.y,.2+.24*h21(vec2(floor(q.x*7.),h*91.))); return a*mix(1.,.45,s); }
        void main() {`)
      .replace('#include <map_fragment>', `
        float lay=floor(vT.z+.5);
        float fz=fract(vT.z);
        bool isRoofDeck=(vNy>.92)&&(int(lay)==7||int(lay)==21)&&fz>.06&&fz<.18;
        bool isRoofAO=isRoofDeck&&fz>.12;
        diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.84);
        vec3 tc=vec3(vT.xy*.25,lay>15.5?9.:lay);
        gAux=texture(tAux,tc); vec4 tC=texture(tCol,tc); gLap=vec2(0.); gCur=0.; gWet=0.;
        if(isRoofDeck){
          // Flat roof decks (gravel, seamed EPDM membrane, tar-and-gravel) with winter wind-scoured snow drifts
          gAux=vec4(0.,.90,.502,.502); tC=vec4(1.);
          float cdR=distance(vWp,cameraPosition);
          vec2 rp=vWp.xz;
          float rVis=1.-smoothstep(90.,340.,cdR);
          // Per-roof-zone ID so adjacent buildings never share the same roof type or snow cover
          vec2 rCell=floor(rp/22.+vColor.rb*3.1);
          float rKind=h21(rCell*1.7+vec2(4.3,9.1));
          float rRot=step(.5,h21(rCell+vec2(11.7,2.3)));
          vec2 ruv=rRot>.5?rp.yx:rp;
          float agg1=cn2(rp*.38+vColor.r*17.);
          float agg2=rVis>.02?cn2(rp*1.65+vec2(5.1,8.3)):.5;
          float agg3=rVis>.12?cn2(rp*5.8+vec2(2.7,1.9)):.5;
          vec3 roofC; float rRough=.88; vec2 rN=vec2(0.);
          if(rKind<.38){
            // Ballasted prairie gravel: rich warm brown-grey pebble aggregate with darker scoured zones
            roofC=mix(vec3(.115,.108,.096),vec3(.235,.218,.190),agg1*.62+agg2*.38);
            roofC*=mix(.78,1.18,agg3);
            rRough=.95;
            if(rVis>.04) rN=vec2(agg3-.5,agg2-.5)*1.25*rVis;
          } else if(rKind<.72){
            // Seamed EPDM / modified-bitumen membrane: charcoal rolls, crisp welded seams, tar mastic patches
            vec2 sf=fract(ruv/vec2(2.8,6.2));
            float sfw=max(fwidth(ruv.x/2.8),fwidth(ruv.y/6.2));
            float sv=1.-smoothstep(.22,.72,sfw);
            float seam=max(1.-smoothstep(.0,.042+sfw*.35,min(sf.x,1.-sf.x)),1.-smoothstep(.0,.024+sfw*.3,min(sf.y,1.-sf.y)))*sv;
            float rollVar=.80+.34*h21(floor(ruv/vec2(2.8,6.2))+rCell);
            roofC=mix(vec3(.062,.066,.075),vec3(.128,.132,.146),agg1*.55+agg2*.45)*rollVar;
            roofC*=1.-seam*.58;
            rRough=.64+.20*agg2-seam*.22;
            if(rVis>.04) rN=vec2(agg2-.5,agg3-.5)*.55*rVis+vec2((sf.x<.5?-1.:1.)*seam*.55,0.);
          } else {
            // Aged built-up tar & gravel with bold dark asphalt repair strips and weathered drain stains
            roofC=mix(vec3(.092,.088,.084),vec3(.215,.202,.182),agg1*.68+agg2*.32);
            float strip=smoothstep(.60,.70,cn2(vec2(ruv.x*.18,ruv.y*1.1)+rCell*2.3));
            roofC=mix(roofC,vec3(.048,.050,.056),strip*.78);
            rRough=mix(.90,.44,strip);
            if(rVis>.04) rN=vec2(agg2-.5,agg3-.5)*.98*rVis;
          }
          // Rainwater ponding / soot & rust drain stains (visible in summer and on scoured winter roofs!)
          vec2 dc=fract(rp/10.)-.5;
          float drain=1.-smoothstep(.05,.38+agg1*.14,length(dc));
          float stain=smoothstep(.42,.74,agg1)*(.55+.45*agg2);
          float dampR=max(drain*.92,stain*.65);
          roofC*=1.-dampR*(.46+uWet*.18);
          rRough=mix(rRough,.18+.12*agg2,dampR*(.60+.32*uWet));
          // Directional prairie wind-blown snow drifts (WIND = (0.8, 0.6))
          float sCov=0.;
          if(uSno>.04){
            vec2 wpW=vec2(dot(rp,vec2(.8,.6)),dot(rp,vec2(-.6,.8)));
            float dBroad=cn2(wpW*vec2(.048,.115)+vColor.rg*13.);
            float dMed=cn2(wpW*vec2(.14,.33)+vec2(3.7,8.1));
            float dFine=rVis>.03?cn2(wpW*vec2(.42,.95)+vec2(9.2,1.4)):.5;
            float dField=clamp(dBroad*.50+dMed*.36+dFine*.14,0.,1.);
            // Higher scour contrast: many roofs show dark gravel/seamed membrane ribbons through drifted snow
            float roofBias=mix(.36,.74,h21(rCell+vec2(7.3,5.9)));
            float sThresh=mix(1.15,roofBias,uSno);
            sCov=smoothstep(sThresh-.095,sThresh+.095,dField)*smoothstep(.04,.35,uSno);
            vec3 snCol=mix(vec3(.56,.64,.77),vec3(.88,.91,.96),smoothstep(.22,.78,dMed*.62+dFine*.38));
            // Gritty dark wet melt rim where thin snow meets exposed dark gravel/membrane
            float edge=sCov*(1.-sCov)*4.;
            roofC*=1.-edge*.42;
            roofC=mix(roofC,snCol,sCov);
            rRough=mix(rRough,mix(.76,.52,dFine),sCov);
            if(rVis>.04){
              float drGrad=(dMed-dFine);
              rN=mix(rN,vec2(.8,.6)*drGrad*1.85*rVis+vec2(dFine-.5,dMed-.5)*.85*rVis,sCov);
            }
          }
          diffuseColor.rgb=roofC;
          gAux.g=clamp(rRough,.16,.98);
          gSN=rN;
          if(isRoofAO) diffuseColor.rgb*=mix(.22,1.,smoothstep(0.,1.,vT.x));
        } else if(lay>22.5){
          // Softly lit clock dial on landmark clock towers
          tC=vec4(1.); gAux=vec4(0.,.65,.502,.502);
        } else if(lay>21.5){
          // Faded Gujarati/English painted brick ghost sign (real brick peeks through!)
          vec4 ad=texture(tAd,vT.xy);
          if(ad.a<.12) discard;
          float flake=smoothstep(.16,.52,cn2(vWp.xz*1.9+vWp.y*2.3));
          float keep=ad.a*mix(.52,.94,flake);
          if(keep<.10) discard;
          diffuseColor.rgb*=ad.rgb;
          tC=vec4(1.,1.,1.,1.); gAux=vec4(0.,.91,.502,.502);
        } else if(lay>15.5){ gAux=vec4(0.,.86,.502,.502); tC=vec4(1.);
          float cd=distance(vWp,cameraPosition); vec3 wn0=normalize(vWn); float along=dot(vWp.xz,vec2(wn0.z,-wn0.x));
          if(lay<16.5){ gAux=vec4(1.,.06,.502,.502); tC.rgb=vec3(.012,.018,.030);
            vec2 q=fract(vT.xy); float id=h21(floor(vT.xy)*1.31+3.7), id2=h21(floor(vT.xy)*2.17+1.9); // dark reflective glass with subtle recessed curtains, blinds, or bare pane
            if(id<.40){ float open=mix(.10,.22,id2),e=min(q.x,1.-q.x); gCur=1.-smoothstep(open-.02,open+.02,e+.025*sin(q.y*3.)); float fo=.58+.42*sin(e*120.+sin(q.y*4.)*.6); tC.rgb=mix(tC.rgb,mix(vec3(.13,.11,.085),vec3(.09,.10,.12),id2)*fo,gCur); gCur*=fo; }
            else if(id<.64){ float dn=1.-mix(.20,.56,id2); gCur=step(dn,q.y); float sl=.50+.50*smoothstep(.15,.5,abs(fract(q.y*24.)-.5)*2.); tC.rgb=mix(tC.rgb,vec3(.16,.15,.14)*sl,gCur); gCur*=sl; }
            // Recessed inner reveal shadow (deepest at top under lintel/head and along jambs)
            float pAO=smoothstep(0.,.15,q.x)*smoothstep(0.,.15,1.-q.x)*smoothstep(0.,.24,1.-q.y)*smoothstep(0.,.09,q.y);
            tC.rgb*=mix(.28,1.,pAO)*mix(.68,1.06,1.-q.y*.70); }
          else if(lay<17.5){ float P=.155,f=fract(vWp.y/P),row=floor(vWp.y/P),fw=fwidth(vWp.y/P),vis=1.-smoothstep(.55,1.85,fw); // crisp lapped siding without mid-distance moire
            float sh=1.-(.76*smoothstep(.19+fw,.0,f)+.19*(1.-f))*vis; gLap.y=(-.36+1.35*smoothstep(.11,.0,f))*vis; float bt=fract((along+h21(vec2(row,3.))*3.7)/3.7)*3.7; sh*=1.-.54*vis*smoothstep(.018,.0,abs(bt-1.8));
            float gr=cn2(vec2(along*2.2,vWp.y*42.+row*7.)), ageW=cn2(vec2(along*.35,vWp.y*.85)); float rowVar=.84+.30*h21(vec2(row,floor((along+h21(vec2(row,3.))*3.7)/3.7)));
            float bandVar=.89+.22*cn2(vec2(along*.22,vWp.y*.75)); tC.rgb*=sh*(1.-.18*(gr-.5)*vis)*(1.-.22*(ageW-.5))*rowVar*bandVar; gAux.g=.52+.20*gr; }
          else if(lay<18.5){ vec2 sp=vec2(along,vWp.y); sp+=.05*vec2(cn2(sp*6.),cn2(sp*6.+9.)); float n1=cn2(sp*37.+5.)*.6+cn2(sp*83.)*.4,n2=cn2(sp*29.+17.)*.6+cn2(sp*71.+3.)*.4; float vis=1.-smoothstep(32.,125.,cd); gLap=vec2(n1-.5,n2-.5)*.74*vis; tC.rgb*=(1.+(n2-.5)*.34*vis)*(1.+(cn2(sp*1.9)-.5)*.22); gAux.g=.94; }
          else if(lay<19.5){ float P=.32,f=fract(along/P),fw=fwidth(along/P),vis=1.-smoothstep(.65,2.2,fw),e=smoothstep(.075,.055,abs(f-.5)); tC.rgb*=(1.-.72*vis*(smoothstep(.15,.075,abs(f-.5))-e))*(.82+.32*h21(vec2(floor(along/P),4.1))); gLap.x=(f>.5?1.:-1.)*1.28*vis*smoothstep(.038,.0,abs(abs(f-.5)-.07)); gAux.g=.65; }
          else if(lay>20.5)gAux.g=.93;
        }
        // Under the snow: shingles on pitched roofs, gravel and stone on flat ones
        bool bare=false; float pitched=0.;
        if(!isRoofDeck&&uSno<.999&&(int(lay)==7||int(lay)==8)){
          bare=snowAt(clamp(cn2(vWp.xz*.55)*.6+cn2(vWp.xz*2.1+7.)*.4,0.,1.),uSno)<.5;
          if(bare){
            pitched=1.-step(.965,vNy);
            float hv=clamp((vColor.g>.8?1.-vColor.b:.7-vColor.b)*10.,0.,1.);
            vec3 sh4=hv<.25?vec3(.078,.076,.075):hv<.5?vec3(.145,.102,.076):hv<.72?vec3(.158,.154,.144):hv<.88?vec3(.105,.122,.135):vec3(.165,.078,.058);
            diffuseColor.rgb=pitched>.5?sh4:vec3(.19,.185,.178)*(.86+.26*cn2(vWp.xz*.85)); tC=vec4(1.); gAux=vec4(0.,.9,.502,.502);
          }
        }
        bool tower=lay==4.||lay==11.||lay==12.;
        vec3 wnG=normalize(vWn); float alongG=dot(vWp.xz,vec2(wnG.z,-wnG.x));
        vec2 wCel=abs(vNy)<.5?floor(vec2(alongG*.44,vWp.y*.31)):floor(vT.xy);
        if(tower){ float gl=dot(tC.rgb,vec3(.3,.59,.11)); float paneVar=1.+(h21(wCel+vec2(5.1,11.7))-.5)*.14*(1.-smoothstep(100.,150.,distance(vWp,cameraPosition))); tC.rgb=mix(vec3(gl),tC.rgb,.45)*mix(1.,.42,step(gAux.g,.12))*mix(1.,paneVar,step(.5,gAux.r)); }
        if((gAux.r>.5||tower&&gAux.g<.12)&&abs(vNy)<.5){ // each pane tilted a hair so reflections break up across the facade
          vec3 n0=wnG, I0=normalize(vWp-cameraPosition); vec2 pc=floor(vT.xy*(lay==12.?vec2(2.,1.):lay==13.?vec2(3.,1.):vec2(1.)))+wCel*.37;
          vec3 pn=normalize(n0+vec3(h21(pc+3.1)-.5,(h21(pc+8.7)-.5)*.7,h21(pc+5.3)-.5)*(lay==2.?.048:.012*(1.-smoothstep(90.,150.,distance(vWp,cameraPosition))))+vec3(0.,sin(vT.x*6.283+pc.x*1.3)*(lay==2.?.007:.002),0.));
          vec3 R0=reflect(I0,pn); float rn=max(dot(R0,n0),.06), t0=24./rn, hy=vWp.y+R0.y*t0; vec2 hp0=vWp.xz+R0.xz*t0; float u0=dot(hp0,vec2(n0.z,-n0.x));
          float id0=floor(u0/19.+n0.x*3.), k0=h21(vec2(id0,floor(n0.z*7.)+2.)), H0=8.+30.*k0*k0+3.*h21(vec2(id0,9.));
          float px0=fwidth(hy)+.02; gSky=smoothstep(H0-px0,H0+px0,hy); gSky=max(gSky,smoothstep(260.,420.,t0));
          vec3 wc0=k0<.34?vec3(.38,.33,.27):k0<.62?vec3(.22,.15,.125):k0<.84?vec3(.36,.35,.33):vec3(.11,.15,.18);
          vec2 g0=vec2(fract(u0/2.9),fract(hy/3.3)); float w0=step(.24,g0.x)*step(g0.x,.76)*step(.28,g0.y)*step(g0.y,.80)*(1.-smoothstep(.5,2.2,px0));
          wc0*=mix(1.,.28,w0)*(.86+.28*cn2(vec2(u0,hy)*.35)); if(hy<.0)wc0=vec3(.10,.10,.105); else if(hy<3.6)wc0*=.55;
          float sl0=max(0.,-dot(n0,uSunDir)); float f0=.14+.86*pow(1.-clamp(-dot(I0,n0),0.,1.),3.6);
          if(lay==2.) f0=max(f0,.22); // stronger daylight street reflection on shopfront glazing
          gRef=wc0*(.34*vec3(.92,.97,1.08)+1.25*sl0*vec3(1.,.86,.68)*(1.-.7*uCloud))*(1.-gSky)*f0*(1.-uNight)*(1.-.6*gCur);
        }
        diffuseColor.rgb*=tC.rgb; if(!isRoofDeck) gSN=vec2(0.); gRoomEmis=vec3(0.);
        if(!isRoofDeck){
          int sc=-1; float ts=2.,am=1.,nm=1.; int li=int(lay); bool boards=li==0||li==17||li==19; gRough=0.;
          if(li==1||li==15||li==20||li==22){sc=5;ts=1.25;} else if(boards){sc=12;ts=1.1;am=.85;nm=.92;} else if(li==18){sc=7;ts=1.7;nm=1.15;} else if(li==21){sc=4;ts=2.2;nm=1.1;} else if(li==5){sc=9;ts=1.7;nm=1.35;} else if(li==7){sc=0;ts=2.6;am=.5;nm=.42;}
          else if(li==8){sc=8;ts=1.9;nm=1.2;} if(bare){sc=pitched>.5?8:2;ts=pitched>.5?1.9:2.6;am=1.;nm=1.15;} else if(li==9){sc=7;ts=2.2;am=.30;nm=.24;} else if(li==10){sc=7;ts=1.7;nm=1.15;}
          else if(li==2||li==3||li==13||li==6||li==14){sc=6;ts=2.7;nm=1.08;}
          float cdw=distance(vWp,cameraPosition);
          if(sc>=0&&(li!=9||cdw<85.)){
            vec3 wn=normalize(vWn); float hz=max(1e-3,length(wn.xz)); vec2 tg=vec2(wn.z,-wn.x)/hz;
            vec2 p=abs(wn.y)>.97||(li==7&&wn.y>.3)?vWp.xz:vec2(dot(vWp.xz,tg),vWp.y/max(.25,hz)); p/=ts; if(li==19)p=p.yx; // battens stand upright, so does their grain
            float fa=1.-smoothstep(55.,220.,cdw);
            float k=tC.a*am; if(li==8&&!bare)k*=1.-smoothstep(.45,.8,tC.g);
            // Single texture fetch for both albedo detail and roughness variation
            vec4 scTap=texture(tSC,vec3(p,float(sc)));
            vec3 d=scTap.rgb/uMean[sc];
            float scRough=scTap.a-.502;
            if(sc==0&&fa>.25)d=clamp(mix(d,scD(p*.37+.4,0),.48),vec3(.68),vec3(1.16));
            if(sc==7){d=mix(vec3(1.),clamp(d,vec3(.58),vec3(1.26)),.85);}
            if(sc==12)d=clamp(mix(vec3(1.),d,.78),vec3(.68),vec3(1.32));
            if(sc==5){
              vec2 mwp=vec2(dot(vWp.xz,tg),vWp.y);
              float mPat=cn2(mwp*.48+vec2(2.3,7.1))*.62+cn2(mwp*1.55+vec2(9.1,3.3))*.38;
              d=pow(clamp(d,vec3(.12),vec3(1.5)),vec3(1.32))*mix(.76,1.22,mPat);
            }
            diffuseColor.rgb*=mix(vec3(1.),d,k*mix(.52,1.,fa));
            if(fa>.01){gSN=scN(p,sc)*k*nm*fa; if(li==19)gSN=gSN.yx;}
            gRough=scRough*k*fa;
            grain=clamp(dot(d,vec3(.3,.59,.11))-1.,-.7,.7)*k*fa;
            // Per-material procedural surface realism (mortar depth + brick tone, ashlar relief, concrete panel shift, metal oil-canning)
            if(abs(vNy)<.5&&tC.a>.5&&cdw<185.){
              vec2 wp2=vec2(dot(vWp.xz,tg),vWp.y);
              #ifndef FAC_LITE
              if(li==1||li==15){
                // Real-scale brick courses (6.5 cm high x 21.5 cm long), per-brick clinker shift & crisp mortar relief
                vec2 buv=wp2/vec2(.215,.065);
                float brow=floor(buv.y);
                buv.x+=mod(brow,2.)*.5;
                vec2 bf=fract(buv), bid=floor(buv);
                float bfw=max(fwidth(buv.x),fwidth(buv.y));
                float bvis=1.-smoothstep(.35,1.20,bfw);
                if(bvis>.01){
                  float bh1=h21(bid+vec2(3.1,7.7)), bh2=h21(bid*1.7+vec2(11.3,2.9));
                  vec3 bTint=mix(vec3(1.12,.95,.86),vec3(.86,.95,1.06),bh2)*(.78+.38*bh1);
                  float bmx=1.-smoothstep(.0,.065+bfw*.35,min(bf.x,1.-bf.x));
                  float bmy=1.-smoothstep(.0,.135+bfw*.45,min(bf.y,1.-bf.y));
                  float bm=max(bmx,bmy);
                  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*bTint,bvis*.82);
                  diffuseColor.rgb*=1.-bm*.34*bvis;
                  gSN.y+=(smoothstep(.0,.16,bf.y)-smoothstep(.84,1.,bf.y))*-.40*bvis*(1.-bm);
                  gSN.x+=(smoothstep(.0,.08,bf.x)-smoothstep(.92,1.,bf.x))*-.26*bvis*(1.-bm);
                }
                // Rare repaired brick patch / efflorescence
                vec2 pch=floor(wp2/vec2(2.6,1.4)); float ph=h21(pch*3.7+1.9);
                if(ph>.90){ vec2 pf=fract(wp2/vec2(2.6,1.4)); float pm=step(.15,pf.x)*step(pf.x,.82)*step(.2,pf.y)*step(pf.y,.78); diffuseColor.rgb*=mix(1.,1.20,pm*(.55+.45*cn2(wp2*3.))); }
              } else if(li==20){
                // Kit/house bare brick already uses photo-scanned red_brick_03: add bold macro masonry variation, weathering & efflorescence so blank walls never read flat!
                float mBand=cn2(vec2(wp2.x*.34,wp2.y*1.45));
                float mCourse=cn2(vec2(wp2.x*.12,wp2.y*5.2));
                float mSoot=cn2(vec2(wp2.x*.78,wp2.y*.11)+vec2(1.7,3.1));
                float eff=smoothstep(.60,.88,cn2(vec2(wp2.x*.42,wp2.y*.72)+vec2(4.1,2.7)));
                diffuseColor.rgb*=(.78+.38*mBand)*(.90+.18*mCourse)*mix(.76,1.08,mSoot);
                diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.54,.49),eff*.18);
                gSN*=1.38;
              } else if(li==6||li==14){
                // Real-scale ashlar stone courses (~35 cm high x 80 cm wide), rich per-block tone shift & chamfered joints
                vec2 suv=wp2/vec2(.80,.35);
                float srow=floor(suv.y);
                suv.x+=mod(srow,2.)*.5+.14*(h21(vec2(srow,4.3))-.5);
                vec2 sf=fract(suv), sid=floor(suv);
                float sfw=max(fwidth(suv.x),fwidth(suv.y));
                float svis=1.-smoothstep(.35,1.35,sfw);
                if(svis>.01){
                  float sh1=h21(sid+vec2(2.7,9.1)), sh2=h21(sid*1.3+vec2(5.9,1.3));
                  vec3 sTint=mix(vec3(1.11,1.02,.90),vec3(.86,.92,1.03),sh2)*(.76+.42*sh1);
                  float smx=1.-smoothstep(.0,.028+sfw*.4,min(sf.x,1.-sf.x));
                  float smy=1.-smoothstep(.0,.058+sfw*.4,min(sf.y,1.-sf.y));
                  float sm=max(smx,smy);
                  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*sTint,svis*.90);
                  diffuseColor.rgb*=1.-sm*.44*svis;
                  gSN.y-=smy*.56*svis;
                  gSN.x-=smx*.34*svis*(sf.x<.5?1.:-1.);
                }
                // Strong macro storey belt, bay pier variation & rainwater weathering so tall stone blocks (Hotel Sask) pop from 100-200m!
                float flBand=fract(wp2.y/3.5);
                float bShadow=smoothstep(.0,.07,flBand)*(1.-smoothstep(.88,1.,flBand));
                float bayTone=.88+.22*h21(vec2(floor(wp2.x/3.6),floor(wp2.y/3.5)));
                float sStreak=cn2(vec2(wp2.x*.65,wp2.y*.065)+vec2(5.2,1.9));
                diffuseColor.rgb*=mix(.74,1.06,bShadow)*bayTone*mix(.72,1.08,sStreak);
              } else if(li==21||li==3||li==13){
                // Precast concrete panels: distinct per-panel tone shift, crisp bevel seams, tie-holes & drip marks
                vec2 puv=wp2/vec2(2.4,1.2);
                vec2 cf=fract(puv), cid=floor(puv);
                float cv=1.-smoothstep(.18,.78,fwidth(puv.y));
                float pTone=.86+.26*h21(cid+vec2(6.1,3.7));
                vec3 pTint=mix(vec3(1.05,1.01,.96),vec3(.94,.98,1.04),h21(cid*1.9+1.3));
                float seam=max(1.-smoothstep(.0,.022,min(cf.x,1.-cf.x)),1.-smoothstep(.0,.032,min(cf.y,1.-cf.y)))*cv;
                float tie=(1.-smoothstep(.018,.034,length((cf-vec2(.22,.5))*vec2(2.,1.))))+(1.-smoothstep(.018,.034,length((cf-vec2(.78,.5))*vec2(2.,1.))));
                float drip=smoothstep(.65,.95,h21(vec2(floor(wp2.x*1.8),cid.y*7.3)))*exp(-(1.-cf.y)*3.2)*smoothstep(.95,1.,cf.y+.05);
                diffuseColor.rgb*=mix(1.,pTone,cv*.85)*mix(vec3(1.),pTint,cv*.75)*(1.-seam*.24-min(1.,tie)*.32*cv-drip*.18*cv);
                gSN.y-=(1.-smoothstep(.0,.05,cf.y))*.42*cv;
                gSN.x-=(1.-smoothstep(.0,.035,min(cf.x,1.-cf.x)))*(cf.x<.5?1.:-1.)*.26*cv;
              } else if(li==5){
                // Metal panel standing seams, horizontal lap seams, fastener drip streaks, slight oil-canning & sun fade
                float pf=fract(wp2.x/.96); float pid=floor(wp2.x/.96);
                float hy=fract(wp2.y/2.4); float hid=floor(wp2.y/2.4);
                float mv=1.-smoothstep(.18,.80,fwidth(wp2.x));
                float wave=sin(wp2.y*1.9+pid*2.7+wp2.x*3.1)*sin(pf*3.14159);
                gSN.x+=wave*.28*mv; gSN.y+=cos(wp2.y*1.6+pid*1.9)*.18*mv;
                float vSeam=smoothstep(.038,.0,min(pf,1.-pf));
                float hSeam=smoothstep(.024,.0,hy);
                float fx=fract(wp2.x/.24);
                float bolt=(1.-smoothstep(.06,.14,length(vec2((fx-.5)*.24,(hy-.035)*2.4))))*step(.5,mv);
                float streakMask=smoothstep(.52,.92,h21(vec2(floor(wp2.x/.24),hid*7.3+3.1)));
                float streak=streakMask*exp(-max(0.,2.4-hy*2.4)*1.9)*(1.-smoothstep(.05,.18,abs(fx-.5)))*(1.-hSeam)*smoothstep(.0,.08,hy);
                float panVar=.86+.26*h21(vec2(pid,hid*3.7));
                float sunFade=.91+.14*smoothstep(1.2,7.5,wp2.y);
                diffuseColor.rgb*=panVar*sunFade*(1.-vSeam*.34*mv-hSeam*.30*mv-bolt*.36-streak*.26);
                gSN.y-=hSeam*.46*mv;
              }
              #endif
              // Rain, soot & water streaks below sills and parapets (replaces extra tSC fetch with cheap procedural noise!)
              if(li!=7){
                float st=cn2(vec2(wp2.x*.42,vWp.y*.055)+vec2(3.1,1.7));
                float hw=li==1?.28:li==6?.23:li==15?.21:li==3?.37:.30; vec2 q=fract(vT.xy); float ex=abs(q.x-.5);
                float win=li==1||li==3||li==6||li==15?1.:0.;
                float sillS=win*smoothstep(.0,.24,q.y)*(1.-smoothstep(.21,.24,q.y))*(1.-smoothstep(hw,hw+.06,ex))*(.65+.65*smoothstep(hw*.55,hw,ex))*smoothstep(.22,.72,cn2(vec2(wp2.x*4.5,vWp.y*.55)));
                diffuseColor.rgb*=mix(.72,1.08,st)*(1.-sillS*(li==6?.52:.42)*tC.a);
              }
            }
          }
        }
        // No real wall is one colour: patchy weathering, building-to-building variation, and road salt splashed along the foot
        if(abs(vNy)<.5&&gAux.r<.5&&int(lay)!=7&&int(lay)<22){
          vec2 wq=vec2(dot(vWp.xz,vec2(wnG.z,-wnG.x)),vWp.y); float dsW=distance(vWp,cameraPosition); float near=1.-smoothstep(45.,160.,dsW);
          // Per-wall tone shift (always cheap, visible at any distance!)
          float wall=floor(dot(vWp.xz,wnG.xz)*.7+.5)+floor(atan(wnG.z,wnG.x)*5.+.5)*37.;
          float wh=h21(vec2(wall,3.7)), wh2=h21(vec2(wall,11.3));
          float hClad=(int(lay)==17||int(lay)==18||int(lay)==19)?1.:0.;
          diffuseColor.rgb*=mix(.86+.26*wh,.78+.38*wh,hClad)*mix(vec3(1.07,1.,.92),vec3(.93,1.,1.08),wh2);
          if(near>.01){
            float blot=cn2(wq*.45)*.65+cn2(wq*1.9+5.)*.35, run=cn2(vec2(wq.x*2.4,wq.y*.20));
            diffuseColor.rgb*=1.+((blot-.5)*.30+(run-.5)*.18)*(.35+.65*near);
            if(int(lay)==9||int(lay)==10) gLap+=vec2(cn2(wq*23.)-.5,cn2(wq*23.+11.)-.5)*.46*near;
          }
          // Road-salt splash & rising damp gated to lower 1.8 m (huge GPU savings on tall towers!)
          if(vWp.y<1.8){
            float splash=(1.-smoothstep(.12,.60+.45*cn2(vec2(wq.x*1.7,.5)),wq.y))*(.55+.45*cn2(wq*7.));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.18),splash*.62*uSno);
            float damp=(1.-smoothstep(.35,1.65,wq.y-1.05*cn2(vec2(wq.x*.7,wall))))*smoothstep(.48,.70,cn2(wq*vec2(1.3,2.1)+wh*19.));
            diffuseColor.rgb*=1.-.28*damp; gRough-=.24*damp;
          }
        }
        // Uneven wind-sculpted snow drift relief & bare shingle peek on pitched house roofs
        if(!isRoofDeck&&uSno>.12&&int(lay)==7&&vNy>.25&&vNy<.965){
          float dr1=cn2(vWp.xz*.38+vec2(2.3,5.1)), dr2=cn2(vWp.xz*1.25+vec2(9.2,1.7));
          float drift=dr1*.65+dr2*.35;
          gSN+=vec2(dr1-.5,dr2-.5)*1.45*(1.-smoothstep(65.,210.,distance(vWp,cameraPosition)));
          diffuseColor.rgb*=mix(.78,1.06,drift);
          float thin=smoothstep(.70,.90,cn2(vWp.xz*.36+vec2(4.1,7.8)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.13,.125),thin*.58);
        }
        // Subtle drifting cloud shadow modulation on building exteriors & roofs
        if(uCloud > .08){
          vec2 cp = vWp.xz * .0016 + vec2(uCloudT * .8, uCloudT * .4);
          float cs = cn2(cp)*.65 + cn2(cp*2.1+4.2)*.35;
          float csh = mix(1., smoothstep(.32, .74, cs), uCloud * .38 * (1.-uNight));
          diffuseColor.rgb *= mix(.76, 1.0, csh);
        }
        if(abs(vNy)<.5){
          // Dirty lower 75 cm splashback grime + ground-contact AO + winter road-salt tide mark + rain-wet darkening
          float contact=mix(.50,1.,smoothstep(-.02,.44,vWp.y));
          diffuseColor.rgb*=contact*mix(.60,1.,smoothstep(-.04,2.8,vWp.y))*(.92+.08*sin(vWp.x*.31+vWp.z*.27));
          if(vWp.y<1.05&&tC.a>.35){
            float baseGrime=smoothstep(-.02,.76,vWp.y);
            float baseNoise=.82+.36*cn2(vec2(vWp.x+vWp.z,vWp.y*2.4)*1.9);
            diffuseColor.rgb*=mix(1.-.34*baseNoise*tC.a,1.,baseGrime);
            if(uSno>.12){
              float saltN=cn2(vec2((vWp.x+vWp.z)*2.1,vWp.y*4.5));
              float saltBand=smoothstep(.04,.16,vWp.y)*(1.-smoothstep(.34+.26*saltN,.68,vWp.y))*smoothstep(.32,.72,saltN)*smoothstep(.12,.55,uSno);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.81,.79),saltBand*.54);
              // the tide line: a thin crust where the splashed brine dried
              float tide=.36+.20*cn2(vec2((vWp.x+vWp.z)*1.3,.3))+.05*cn2(vec2((vWp.x+vWp.z)*9.,.7));
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.75,.73),(1.-smoothstep(.008,.032,abs(vWp.y-tide)))*.58*smoothstep(.12,.55,uSno)*(1.-gAux.r));
            }
          }
          if(uWet>.02&&lay!=7.){
            bool porous=lay==1.||lay==3.||lay==6.||lay==10.||lay==13.||lay==14.||lay==15.||lay==18.||lay==20.||lay==21.||lay==22.;
            gWet=clamp(uWet,0.,1.)*tC.a*(porous?1.:.55);
            float streak=smoothstep(.32,.8,cn2(vec2((vWp.x+vWp.z)*1.5,vWp.y*.18)));
            diffuseColor.rgb*=1.-gWet*(porous?.30:.12)*(.68+.32*streak);
          }
          #ifdef ROOMS
          if(gAux.r>.5){ // rich 3D parallax interior-mapped room behind each glass pane (10 distinct shop types!)
            vec3 wn=normalize(vWn); // the mesh's own normal: one rebuilt from derivatives jitters and speckles the glass
            vec3 vd=normalize(vWp-cameraPosition);
            if(dot(wn,vd)>0.)wn=-wn;
            float ds=distance(vWp,cameraPosition);
            vec3 tg=normalize(vec3(-wn.z,0.,wn.x));
            float flip = (dot(dFdx(vT.xy),vec2(1.,0.))*dot(dFdx(vWp),tg)+dFdy(vT.x)*dot(dFdy(vWp),tg))<0.?-1.:1.;
            vec3 r=vec3(dot(vd,tg)*flip, vd.y, max(.06,-dot(vd,wn)));
            vec2 q=fract(vT.xy);
            vec2 cel=floor(vT.xy);
            vec2 baySeed=cel+wCel*.37;
            float id=h21(baySeed+lay*3.71);
            float id2=h21(baySeed*1.7+lay*9.13);
            bool office = lay==4. || lay==11. || lay==12. || lay==13.;
            bool shop = lay==2.;

            // Each shop bay is its own business (0..9): the next bay always differs, shutters and to-let are rare
            float alongS=alongG;
            int bay=int(mod(cel.x*3.+floor(dot(vWp.xz,vWn.xz)*.21+.37)*5.,16.));
            float sHash=h21(baySeed+vec2(17.,lay));
            int stype=shop?(bay<14?bay-(bay/8)*8:bay-6):0;
            bool closedShop=shop&&(stype==8||stype==9);

            // Parallax ray-box intersection inside virtual room volume
            vec3 rd=vec3(r.x/(shop?4.4:3.3), r.y/3.0, r.z/(office?5.2:4.0));
            vec3 k=vec3((rd.x>0.?1.-q.x:q.x)/max(abs(rd.x),1e-4), (rd.y>0.?1.-q.y:q.y)/max(abs(rd.y),1e-4), 1./rd.z);
            float t=min(k.x,min(k.y,k.z));
            vec3 hp=vec3(q,0.)+rd*t;

            // Silhouetted people inside restaurant / cafe / office / shops
            float who=0.;
            if(!closedShop){
              float pChance=shop?(stype==6?.78:stype==0?.62:stype==5?.55:.32):.35;
              if(fract(id*37.3)<pChance){
                float px1=.22+.56*id2, fz=.32+.34*id, tp=fz/max(rd.z,1e-3); vec2 wq=q+rd.xy*tp;
                if(tp<t){
                  float seat=(stype==6||stype==0)?.72:1.;
                  vec2 b1=(wq-vec2(px1,0.))*vec2(shop?4.4:3.3,3.)/vec2(1.,seat);
                  who=max(1.-smoothstep(.12,.14,length((b1-vec2(0.,1.62))*vec2(1.,.8))),(1.-smoothstep(.18,.21,abs(b1.x)+.05*abs(b1.y-1.)))*step(b1.y,1.46));
                }
              }
            }

            vec3 rc=vec3(.08);
            float shopEmitMul=1.0;
            vec3 shopLightCol=vec3(1.,.74,.44);
            float sMask=1.; // front-glass covering (shutters / to-let paper)

            if(shop){
              if(stype==8){
                // 8: CLOSED — corrugated metal roller shutter behind the glass
                float slats=fract(q.y*22.);
                float gr=cn2(vec2(q.x*6.,q.y*3.));
                rc=vec3(.13,.14,.155)*(.72+.28*smoothstep(.08,.35,slats)*smoothstep(.95,.65,slats))*(.85+.28*gr);
                rc*=smoothstep(.0,.08,q.y)*(.88+.12*step(.06,q.x)*step(q.x,.94));
                shopEmitMul=.06; shopLightCol=vec3(.45,.55,.70);
                sMask=.95;
              } else if(stype==9){
                // 9: TO-LET — kraft-papered lower glass with bold poster box, dark empty room above
                float pap=1.-smoothstep(.70,.74,q.y+.015*sin(q.x*14.));
                float fold=.86+.14*cn2(q*vec2(8.,14.));
                vec3 paper=vec3(.52,.41,.29)*fold;
                // Bold dark FOR LEASE poster on the paper
                float post=step(.34,q.x)*step(q.x,.66)*step(.32,q.y)*step(q.y,.62);
                paper=mix(paper,vec3(.84,.82,.77),post);
                float bar=step(.36,q.x)*step(q.x,.64)*step(.50,q.y)*step(q.y,.59);
                paper=mix(paper,vec3(.56,.14,.12),bar);
                float darkBg=mix(.06,.11,hp.y);
                rc=mix(vec3(darkBg),paper,pap);
                shopEmitMul=.04; shopLightCol=vec3(.75,.72,.65);
                sMask=pap*.92;
              } else if(stype==0){
                // 0: CAFE — warm wood, espresso counter, dark menu boards, tables & pendant lights
                shopLightCol=vec3(1.,.66,.30); shopEmitMul=1.22;
                if(k.y<=t+1e-4) rc=rd.y>0.?vec3(.24,.18,.14)+vec3(1.,.72,.35)*step(.22,fract(hp.x*3.))*step(.1,fract(hp.z*2.5))*.45:vec3(.28,.19,.12);
                else if(k.z<=t+1e-4){
                  rc=vec3(.26,.18,.13);
                  float mb=step(.18,hp.x)*step(hp.x,.82)*step(.56,hp.y)*step(hp.y,.80);
                  float txt=step(.35,fract(hp.y*28.))*step(.12,fract(hp.x*6.))*mb;
                  rc=mix(rc,vec3(.07,.07,.08),mb); rc=mix(rc,vec3(.88,.80,.62),txt*.65);
                  float cnt=step(hp.y,.36); rc=mix(rc,vec3(.42,.27,.16)*(.8+.2*step(.4,fract(hp.x*12.))),cnt);
                  float esp=step(.44,hp.x)*step(hp.x,.60)*step(.36,hp.y)*step(hp.y,.49); rc=mix(rc,vec3(.65,.67,.70),esp);
                } else rc=vec3(.22,.16,.12)*(.8+.2*step(.3,hp.y));
                // Hanging warm pendant bulbs near glass
                for(int pi=0;pi<3;pi++){ vec2 pp=vec2(.22+float(pi)*.28,.76); float cord=step(abs(q.x-pp.x),.006)*step(pp.y,q.y); float bulb=1.-smoothstep(.022,.055,length((q-pp)*vec2(1.,1.3))); rc=mix(rc,vec3(.08),cord); rc+=vec3(1.,.78,.42)*bulb*1.45; }
              } else if(stype==1){
                // 1: CLOTHES — boutique plaster, mannequins on plinths, garment racks
                shopLightCol=vec3(1.,.86,.68); shopEmitMul=1.12;
                if(k.y<=t+1e-4) rc=rd.y>0.?vec3(.62,.59,.55)+vec3(1.,.9,.72)*smoothstep(.15,.0,abs(fract(hp.x*3.)-.5))*.32:vec3(.42,.38,.34);
                else if(k.z<=t+1e-4){
                  rc=vec3(.50,.46,.41);
                  float rack=step(.10,hp.x)*step(hp.x,.90)*step(.24,hp.y)*step(hp.y,.58);
                  float gi=floor(hp.x*22.), gh=h21(vec2(gi,sHash*31.));
                  vec3 gcol=mix(vec3(.22,.24,.28),vec3(.62,.28,.26),step(.35,gh));
                  gcol=mix(gcol,vec3(.78,.72,.60),step(.68,gh));
                  rc=mix(rc,gcol*(.75+.25*step(.18,fract(hp.x*22.))),rack);
                  rc=mix(rc,vec3(.25),step(.10,hp.x)*step(hp.x,.90)*step(abs(hp.y-.59),.012));
                } else rc=vec3(.56,.52,.47);
                // Two stylized mannequins near window plinth
                for(int mi=0;mi<2;mi++){ float mx=.26+float(mi)*.48; float torso=step(abs(q.x-mx),.045)*step(.18,q.y)*step(q.y,.54); float head=1.-smoothstep(.024,.03,length((q-vec2(mx,.60))*vec2(1.,1.2))); float plin=step(abs(q.x-mx),.085)*step(q.y,.18); rc=mix(rc,vec3(.82,.80,.76),plin*.85); rc=mix(rc,mi==0?vec3(.24,.30,.38):vec3(.56,.26,.24),torso); rc=mix(rc,vec3(.76,.68,.60),head); }
              } else if(stype==2){
                // 2: OFFICE LOBBY — slate floor, reception desk, bright ceiling grid, potted plants
                shopLightCol=vec3(.80,.90,1.); shopEmitMul=.95;
                if(k.y<=t+1e-4) rc=rd.y>0.?vec3(.68,.72,.76)*(0.62+.52*step(.3,fract(hp.x*2.))*step(.25,fract(hp.z*2.))):vec3(.28,.31,.35);
                else if(k.z<=t+1e-4){
                  rc=vec3(.40,.37,.33)*(.78+.22*step(.08,fract(hp.x*9.)));
                  float art=step(.32,hp.x)*step(hp.x,.68)*step(.48,hp.y)*step(hp.y,.78);
                  rc=mix(rc,vec3(.22,.28,.36),art);
                  float desk=step(.24,hp.x)*step(hp.x,.76)*step(hp.y,.30);
                  rc=mix(rc,vec3(.20,.22,.25),desk); rc=mix(rc,vec3(.76,.72,.66),step(.23,hp.x)*step(hp.x,.77)*step(abs(hp.y-.305),.012));
                } else rc=vec3(.34,.36,.38)*(.85+.15*step(.5,fract(hp.z*2.)));
                // Potted plant silhouette in corner
                float pl=step(abs(q.x-.12),.04)*step(q.y,.22); float lf=1.-smoothstep(.05,.085,length((q-vec2(.12,.30))*vec2(1.,.9)));
                rc=mix(rc,vec3(.32,.26,.20),pl); rc=mix(rc,vec3(.16,.34,.18),lf);
              } else if(stype==3){
                // 3: PHONE / TECH SHOP — white minimalist tables, glowing blue/cyan promo wall screens
                shopLightCol=vec3(.82,.92,1.); shopEmitMul=1.28;
                if(k.y<=t+1e-4) rc=rd.y>0.?vec3(.84,.88,.92)*(.8+.25*step(.25,fract(hp.x*3.))):vec3(.62,.65,.68);
                else if(k.z<=t+1e-4){
                  rc=vec3(.46,.50,.56)*(.8+.2*step(.06,fract(hp.y*4.)));
                  float scr=step(.12,hp.x)*step(hp.x,.88)*step(.36,hp.y)*step(hp.y,.78);
                  float dv=step(.2,fract(hp.x*3.))*step(.08,hp.x)*scr;
                  vec3 glow=mix(vec3(.08,.36,.88),vec3(.08,.76,.88),hp.x);
                  rc=mix(rc,mix(vec3(.06,.08,.12),glow,.82),dv);
                  // White minimalist table
                  rc=mix(rc,vec3(.92,.93,.95),step(.16,hp.x)*step(hp.x,.84)*step(hp.y,.28));
                  rc=mix(rc,vec3(.08,.10,.14),step(.22,hp.x)*step(hp.x,.78)*step(.28,hp.y)*step(hp.y,.31)*step(.45,fract(hp.x*8.)));
                } else rc=vec3(.36,.39,.44)*(.7+.3*step(.12,fract(hp.z*3.)));
              } else if(stype==4){
                // 4: GROCER — bright aisles, stocked natural-toned shelves, cool fridge strip
                shopLightCol=vec3(.96,.95,.88); shopEmitMul=1.08;
                if(k.y<=t+1e-4) rc=rd.y>0.?vec3(.78,.80,.78)*(.72+.35*step(.3,fract(hp.x*3.))):vec3(.38,.36,.34);
                else if(k.z<=t+1e-4){
                  float row=floor(hp.y*5.2), it=floor(hp.x*16.+row*3.7), g1=h21(vec2(it,row+sHash*31.)), g2=h21(vec2(it+9.,row*2.+sHash*17.));
                  float on=step(fract(hp.y*5.2),.40+.45*g1)*step(.12,fract(hp.x*16.+row*3.7))*step(.10,g2)*step(hp.y,.82);
                  // Muted natural grocery packaging instead of neon rainbow
                  vec3 pkg=mix(vec3(.62,.24,.18),vec3(.76,.62,.26),step(.25,g1));
                  pkg=mix(pkg,vec3(.24,.48,.28),step(.5,g1));
                  pkg=mix(pkg,vec3(.78,.75,.68),step(.72,g1));
                  rc=mix(vec3(.20,.19,.18),pkg*(.55+.45*g2),on);
                } else {
                  float frid=step(.55,hp.z); vec3 sideC=vec3(.34,.32,.30)*(.6+.4*step(.18,fract(hp.y*5.)));
                  rc=mix(sideC,vec3(.58,.72,.80)*(.7+.3*step(.2,fract(hp.y*4.))),frid*(rd.x<0.?1.:0.));
                }
              } else if(stype==5){
                // 5: BARBER / SALON — mirror wall, warm round vanity bulbs, barber chairs
                shopLightCol=vec3(1.,.88,.72); shopEmitMul=1.10;
                if(k.y<=t+1e-4) rc=rd.y>0.?vec3(.68,.66,.62):vec3(.28,.27,.26)*(.75+.25*step(.5,fract(hp.x*6.))*step(.5,fract(hp.z*6.)));
                else if(k.z<=t+1e-4){
                  rc=vec3(.44,.42,.40);
                  // Two tall mirror stations with warm bulb frames
                  for(int mi=0;mi<2;mi++){
                    float mx=.28+float(mi)*.44;
                    float mBox=step(abs(hp.x-mx),.15)*step(.32,hp.y)*step(hp.y,.82);
                    float mRim=step(abs(hp.x-mx),.17)*step(.30,hp.y)*step(hp.y,.84)-mBox;
                    rc=mix(rc,vec3(.24,.31,.36)+.22*smoothstep(.0,.1,.1-abs(hp.x-mx+hp.y*.4-.22)),mBox);
                    rc=mix(rc,vec3(.30,.20,.12),mRim); rc=mix(rc,vec3(1.,.90,.66)*1.3,mRim*step(length(vec2(fract(hp.y*11.)-.5,(abs(hp.x-mx)-.16)*40.)),.34));
                    float chair=max(step(abs(hp.x-mx),.07)*step(.14,hp.y)*step(hp.y,.42),max(step(abs(hp.x-mx),.11)*step(.20,hp.y)*step(hp.y,.26),step(abs(hp.x-mx),.018)*step(hp.y,.2)));
                    rc=mix(rc,vec3(.14,.14,.16),chair);
                  }
                } else rc=vec3(.36,.34,.32);
                // Red/white/blue barber pole hint near edge
                float pole=step(abs(q.x-.08),.018)*step(.42,q.y)*step(q.y,.76);
                if(pole>.5){ float stp=fract(q.y*9.+q.x*14.); rc=stp<.33?vec3(.78,.16,.14):stp<.66?vec3(.92,.92,.92):vec3(.14,.30,.72); }
              } else if(stype==6){
                // 6: RESTAURANT — warm amber mood, tables/booths, glowing kitchen pass, pendant glow
                shopLightCol=vec3(1.,.62,.26); shopEmitMul=1.20;
                if(k.y<=t+1e-4) rc=rd.y>0.?vec3(.18,.12,.10):vec3(.24,.16,.11);
                else if(k.z<=t+1e-4){
                  rc=vec3(.32,.20,.14);
                  // Warm lit pass/bar window at back
                  float pass=step(.15,hp.x)*step(hp.x,.85)*step(.46,hp.y)*step(hp.y,.68);
                  rc=mix(rc,vec3(.94,.72,.42)*.95,pass);
                  float tbl=step(hp.y,.26)*step(.25,fract(hp.x*2.4));
                  rc=mix(rc,vec3(.66,.58,.48),step(.24,hp.y)*step(hp.y,.28)*step(.25,fract(hp.x*2.4)));
                  rc=mix(rc,vec3(.20,.14,.10),tbl*step(hp.y,.24));
                } else rc=vec3(.28,.17,.12)*(.75+.25*step(.45,hp.y));
                for(int pi=0;pi<2;pi++){ vec2 pp=vec2(.30+float(pi)*.40,.72); float bulb=1.-smoothstep(.022,.06,length((q-pp)*vec2(1.,1.3))); rc+=vec3(1.,.72,.34)*bulb*1.35; }
              } else {
                // 7: BANK — teller counter, frosted glass dividers, calm cool blue info screen
                shopLightCol=vec3(.82,.90,1.); shopEmitMul=.92;
                if(k.y<=t+1e-4) rc=rd.y>0.?vec3(.74,.78,.82)*(.72+.3*step(.28,fract(hp.x*2.))):vec3(.36,.38,.40);
                else if(k.z<=t+1e-4){
                  rc=vec3(.48,.52,.56);
                  float scr=step(.18,hp.x)*step(hp.x,.42)*step(.50,hp.y)*step(hp.y,.74);
                  rc=mix(rc,vec3(.12,.38,.74),scr);
                  rc=mix(rc,vec3(.30,.33,.36),step(hp.y,.36));
                  rc=mix(rc,vec3(.72,.82,.88),step(.36,hp.y)*step(hp.y,.46)*step(.06,fract(hp.x*3.)));
                } else rc=vec3(.44,.47,.50);
              }
            } else {
              vec3 wallCol = office ? mix(vec3(.52,.56,.60), vec3(.42,.47,.53), id)
                                    : mix(vec3(.60,.50,.39), vec3(.38,.46,.52), id);
              if(k.y <= t+1e-4){
                if(rd.y>0.){
                  float strip = office ? step(.35, fract(hp.x*2.2))*step(.2, fract(hp.z*1.8)) : smoothstep(.35,.0,length(hp.xz-vec2(.5,.5)));
                  rc = vec3(.78,.80,.82) * (.62 + strip*.55);
                } else rc = office ? vec3(.24,.26,.29) : vec3(.28,.20,.14);
              } else if(k.z <= t+1e-4){
                float panel = office ? (.72 + .28*step(.45, fract(hp.x*2.8 + id*3.))) : (.74 + .26*step(.48, fract(hp.x*2.0 + id*5.)));
                float furniture = (hp.y < (office?.36:.38) && fract(hp.x*1.7+id2*4.) < .64) ? .52 : 1.;
                rc = wallCol * panel * furniture;
                if(!office && id2>.62 && hp.y>.46 && hp.y<.78 && abs(hp.x-.5)<.16) rc *= .62;
              } else rc = wallCol * .72;
            }

            // Depth attenuation + people silhouette
            rc *= shop ? mix(1.12, .70, clamp(hp.z, 0., 1.)) * (.74 + .26*q.y) : mix(.92, .32, clamp(hp.z, 0., 1.)) * (.56 + .44*q.y);
            // open shops: the photographed room, seen from where its picture was taken and moved to where you stand
            bool snapped = shop && stype<8 && uRoomsOn>.5;
            if(snapped){
              vec2 rp = clamp(.5+(hp.xy-.5)/(1.+hp.z), vec2(.003,.004), vec2(.997,.996));
              rc = textureLod(tRooms, vec2((float(stype-(stype/4)*4)+rp.x)*.25, (1.-float(stype/4)+rp.y)*.5), log2(max(1.,ds/9.))).rgb*1.5;
              who = 0.; shopLightCol = vec3(1.); shopEmitMul = .85;
            }
            rc = mix(rc, vec3(.04,.04,.055)+.06*vec3(id,id2,fract(id*5.)), who);

            // Subtle front-glass stickers, hours card, frosting strip & lit door frame on open shops
            float doorFrame=0.;
            if(shop&&!closedShop&&!snapped){ // the drawn rooms wear stickers; on the real ones they read as white boxes
              if(stype==2||stype==5||stype==7){
                float band=smoothstep(.46,.47,q.y)*(1.-smoothstep(.52,.53,q.y));
                rc=mix(rc,vec3(.78,.82,.86),band*.38);
              }
              // Small crisp opening-hours decal in lower corner
              float hrs=step(.06,q.x)*step(q.x,.19)*step(.18,q.y)*step(q.y,.30);
              float htxt=step(.28,fract(q.y*34.))*step(.08,q.x)*step(q.x,.17)*hrs;
              rc=mix(rc,vec3(.88,.87,.83),hrs*.68); rc=mix(rc,vec3(.18,.20,.24),htxt*.72);
              // Lit doorway frame edge on every 3rd bay
              if(fract(cel.x/3.)<.34) doorFrame=smoothstep(.05,.0,min(q.x,1.-q.x))+smoothstep(.93,1.,q.y);
            }

            // Upper windows: varied blinds (venetian, translucent roller, vertical/curtains) & recessed reveal depth
            float dress=0., blindTrans=0.;
            vec2 wq=q;
            if(!shop && !office){
              float hw=lay==1.?.28:lay==6.?.23:lay==15.?.21:lay==3.?.37:.30;
              wq=vec2((q.x-.5)/(2.*hw)+.5,(q.y-.23)/.54);
              float d1=h21(baySeed*2.3+lay*5.1), d2=h21(baySeed*3.1+lay*2.7);
              if(lay!=16. && d1<.42){ float e=min(wq.x,1.-wq.x)+.03*sin(wq.y*5.+d2*6.); float cur=1.-smoothstep(mix(.14,.40,d2)-.02,mix(.14,.40,d2),e);
                vec3 cc=d2<.25?vec3(.55,.20,.17):d2<.5?vec3(.72,.66,.52):d2<.75?vec3(.24,.38,.36):vec3(.62,.62,.66);
                rc=mix(rc,cc*(.66+.34*sin(e*75.+sin(wq.y*4.))),cur); dress=cur; blindTrans=.38; }
              else if(lay!=16. && d1<.52){ float dn=step(1.-mix(.22,.82,d2),wq.y); float sl=.56+.44*smoothstep(.12,.48,abs(fract(wq.y*16.)-.5)*2.);
                rc=mix(rc,(d2<.5?vec3(.74,.71,.63):vec3(.56,.60,.64))*sl,dn); dress=dn; blindTrans=.30+.22*d2; }
              if(fract(d1*13.7)>.68){ float px=.22+.56*fract(d2*9.1); vec2 lf=(wq-vec2(px,.24))*vec2(1.,.8);
                float leaf=1.-smoothstep(.10,.13,length(lf)+.04*sin(atan(lf.y,lf.x)*7.+d2*9.)), pot=step(abs(wq.x-px),.07)*step(wq.y,.15);
                rc=mix(rc,vec3(.10,.27,.12)*(.8+.5*cn2(wq*22.)),leaf); rc=mix(rc,vec3(.50,.24,.14),pot); dress=max(dress,max(leaf,pot)); }
            }

            // Office & apartment blinds/shades: varied open, venetian, roller shade & vertical blinds (never uniform!)
            float blind=0.;
            if(!shop && office){
              float b1=h21(baySeed*3.7+1.3), b2=h21(baySeed*5.9+2.7);
              if(b1>.26 && b1<.31){
                // Venetian horizontal blinds at varied drop heights with crisp slat lines
                float dropY=mix(.22,.88,b2);
                if(q.y>dropY){
                  float slat=.52+.48*smoothstep(.15,.5,abs(fract(q.y*34.)-.5)*2.);
                  vec3 bCol=mix(vec3(.68,.67,.63),vec3(.42,.45,.48),step(.6,b2));
                  rc=mix(rc,bCol*slat,.86); blind=.86; blindTrans=.26+.20*b2;
                }
              } else if(b1>=.62 && b1<.66){
                // Smooth translucent roller shade (glows softly when room behind is lit)
                float dropY=mix(.28,.85,b2);
                if(q.y>dropY){
                  vec3 rCol=mix(vec3(.76,.74,.69),vec3(.54,.58,.62),step(.5,b2));
                  rc=mix(rc,rCol*(.90+.10*q.y),.82); blind=.82; blindTrans=.52;
                }
              } else if(b1>=.97){
                // Vertical office blinds pulled partially across
                float sideCut=mix(.28,.75,b2);
                if(q.x<sideCut){
                  float vSlat=.58+.42*smoothstep(.1,.5,abs(fract(q.x*22.)-.5)*2.);
                  rc=mix(rc,vec3(.64,.65,.64)*vSlat,.82); blind=.82; blindTrans=.24;
                }
              }
            } else if(!shop && !office && id2>.93 && q.y>mix(.5,.76,id)){
              blind=.46; rc=mix(rc,vec3(.66,.64,.59)*(.68+.32*sin(q.y*96.)),blind); blindTrans=.32;
            }

            // Inner perimeter reveal shadow so every window opening reads as deeply recessed
            float revAO = shop ? 1. : smoothstep(.0, .09, q.x) * smoothstep(.0, .09, 1. - q.x) * smoothstep(.0, .14, 1. - q.y) * smoothstep(.0, .07, q.y);
            rc *= mix(.46, 1.0, revAO);

            float fr=.14+.86*pow(1.-clamp(r.z,0.,1.),3.0);
            float a=(1.-smoothstep(40.,120.,ds))*(closedShop?.92:(1.-fr)*(shop?.88:lay==16.?.9:.72))*(1.-step(.05,gCur));
            a=max(a,max(dress,blind)*.9*(1.-smoothstep(40.,120.,ds)));
            diffuseColor.rgb=mix(diffuseColor.rgb, rc*mix(1., snapped?.08:shop?.42:1., 1.-uNight), a); // by day a shop is darker inside than the street
            // Daylight: shop lamps and dressing show through the reflection; upper panes mirror a broken sky
            float day=1.-uNight;
            if(snapped){
              // the room shows by its own lamps; over it, the glass mirrors sky above and the dark street across the way
              vec3 rf=reflect(vd,wn); float az=rf.x*3.1+rf.z*2.3;
              float sky=smoothstep(-.02,.04,rf.y-.04-.2*cn2(vec2(az*1.7,1.3)));
              vec3 low=mix(vec3(.50,.53,.60), vec3(.07,.065,.07)*(.5+1.1*cn2(vec2(az*7.,rf.y*24.))), smoothstep(-.16,-.05,rf.y));
              vec3 env=mix(low, mix(vec3(.66,.75,.88),vec3(.24,.40,.70),clamp(rf.y*1.8,0.,1.)), sky);
              gRef=gRef*.3+(env*(.09+.6*pow(1.-clamp(r.z,0.,1.),3.))*(1.-.45*uCloud)+rc*a*.55)*day;
            }
            else if(shop){ gRef=gRef*.8+mix(vec3(.02,.03,.05),vec3(.16,.22,.30),smoothstep(.2,.9,q.y))*fr*day*(1.-.6*uCloud); if(!closedShop) gRef+=rc*a*.07*day; }
            else if(lay==16.){ vec3 rf=reflect(vd,wn); float skyK=smoothstep(-.05,.18,rf.y); vec3 env=mix(vec3(.04,.05,.07),mix(vec3(.28,.36,.48),vec3(.09,.18,.34),clamp(rf.y*1.6,0.,1.)),skyK); gRef+=env*(.08+.36*fr)*(1.-gCur*.82)*day*(1.-.45*uCloud); }
            else { float cl=cn2(vec2(alongS*.45+vWp.y*.6,vWp.y*.22)); gRef+=(rc*max(dress,blind*.5)*.14+mix(vec3(.03,.05,.08),vec3(.20,.27,.36),smoothstep(.3,.85,cl+q.y*.3-.15))*fr*.9*(1.-max(dress,blind)*.7))*day*(1.-.6*uCloud); }

            // Stair core columns on apartments / offices (steady utilitarian glow every ~24m)
            float core=0.;
            if((lay==3.||lay==4.||lay==11.||lay==12.||lay==13.)&&abs(fract(alongS/24.)-.5)<.085) core=1.;

            // Night lighting: suite-clustered office occupancy, varied color temps, backlit blinds & curtains
            float floorOcc=step(.28,h21(vec2(wCel.y,floor(wCel.x/4.))));
            float suiteOcc=h21(vec2(floor(wCel.x/3.),wCel.y));
            float litChance = closedShop ? 0. : shop ? .92 : core > .5 ? .90 : office ? (.18+.42*floorOcc*step(.35,suiteOcc)) : .42;
            float isLit = step(1.-litChance, h21(baySeed+lay*7.31));
            float tv = (!office && !shop && !closedShop && id>.84 && isLit>.5) ? (.62+.38*sin(uTime*4.2+id*20.)*cos(uTime*2.1+id2*13.)) : 0.;
            vec3 warmC = mix(vec3(1.,.56,.22), vec3(1.,.78,.50), id2);
            vec3 coolC = mix(vec3(.74,.88,1.), vec3(.94,.92,.84), fract(id*7.1));
            if(!office && fract(id*13.7)>.74) warmC = coolC*.85;
            vec3 emitCol = shop ? shopLightCol : core>.5 ? vec3(.84,.88,.82) : tv > 0. ? mix(warmC, vec3(.34,.64,1.), .76) : office ? mix(coolC, warmC, step(.52, id2)) : warmC;
            float blindPass = max(1.-max(blind,dress), max(blind,dress)*blindTrans);
            float dim = (core>.5 ? .42 : 1.) * (.22 + .78 * blindPass) * (1.14 - .52*hp.z) * mix(.55, 1., revAO);
            if(lay!=16.) gRoomEmis = emitCol * isLit * ((shop?rc/(1.+rc*1.5)*2.5*shopEmitMul:rc*1.32*(.48+.88*rc))+(shop?.025:.014)) * dim + shopLightCol*doorFrame*.28*(shop&&!closedShop?1.:0.);
            if(lay==16.) gRoomEmis = isLit * (gCur>.05 ? mix(emitCol,tC.rgb*1.4,.35)*gCur*.40 : emitCol*(rc*1.45*(.55+.85*rc)+.02)*(1.12-.52*hp.z));
            if(closedShop && stype==8) gRoomEmis = vec3(.45,.52,.64)*doorFrame*.18;
          }
          // Depth for the walls above the street: a real reveal with its shadow, sill and head, and a different pane in every window at any distance
          if(abs(vNy)<.5&&(lay==1.||lay==3.||lay==4.||lay==6.||lay==10.||lay==11.||lay==12.||lay==13.||lay==15.)){
            vec3 wn=normalize(vWn), vd=normalize(vWp-cameraPosition), tg=normalize(vec3(-wn.z,0.,wn.x));
            if(dot(wn,vd)>0.)wn=-wn;
            float flip=(dot(dFdx(vT.xy),vec2(1.,0.))*dot(dFdx(vWp),tg)+dFdy(vT.x)*dot(dFdy(vWp),tg))<0.?-1.:1.;
            float nz=max(.22,-dot(vd,wn)), ds=distance(vWp,cameraPosition), farK=smoothstep(28.,75.,ds), day=1.-uNight;
            vec2 q=fract(vT.xy), cel=floor(vT.xy), fw=clamp(fwidth(vT.xy),vec2(.004),vec2(1.));
            vec2 off=vec2(dot(vd,tg)*flip,vd.y)/nz*vec2(.07,.078);
            float detail=1.-smoothstep(.22,.6,max(fw.x,fw.y));
            float fres=pow(1.-clamp(-dot(vd,wn),0.,1.),2.2);
            // past 150 m every pane is the average pane, so nothing speckles or shimmers
            float vary=detail*(1.-smoothstep(110.,160.,ds));
            // one sky for the whole facade: bright along the horizon, deeper blue above, city below, long flat clouds; panes only nudge it
            vec2 tilt=(vec2(h21(cel*vec2(2.,1.)+wCel*.37+3.1),h21(cel+wCel*.37+8.7))-.5)*.022*vary;
            vec3 R=reflect(vd,wn); float up=R.y+tilt.y, az=dot(R,tg)+tilt.x+alongG*.0025;
            vec3 env=mix(vec3(.66,.74,.84),vec3(.17,.29,.52),smoothstep(.02,.55,up));
            env=mix(env,vec3(.80,.83,.87),smoothstep(.45,.8,cn2(vec2(az*2.2+wn.x*5.,up*11.+wn.z*3.)))*(1.-smoothstep(.3,.6,up))*.7);
            env=mix(vec3(.13,.14,.16)+.10*cn2(vec2(az*14.,up*9.))*vary,env,smoothstep(-.12,.03,up));
            vec3 mirror=env*(.06+.34*fres*fres+.08*fres)*(1.-.4*uCloud)*day;
            if(lay==4.||lay==11.||lay==12.||lay==13.){
              float n=lay==13.?3.:2.; vec2 pid=vec2(floor(vT.x*n),cel.y)+wCel*.37;
              float h=h21(pid+1.7), h2=h21(pid*1.9+4.3);
              vec2 yr=lay==13.?vec2(.11,.59):lay==11.?vec2(.04,.69):lay==12.?vec2(.04,.78):vec2(.02,.80);
              float W=smoothstep(yr.x-fw.y,yr.x+fw.y,q.y)*(1.-smoothstep(yr.y-fw.y,yr.y+fw.y,q.y));
              float G=W*clamp(gAux.r*1.3,0.,1.);
              // an unlit room behind: dark, with the mullions of the picture left alone
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.038,.052)*(1.+(h2-.5)*.6*vary),G*mix(.3,.85,farK)*day);
              float drop=yr.y-(yr.y-yr.x)*(.3+.3*h21(pid+9.1));
              float bl=step(h,.11)*smoothstep(drop-fw.y,drop+fw.y,q.y)*G*vary;
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.20,.19),bl*farK);
              gRef=mix(gRef,mirror*(1.-.5*bl),G);
              gRef+=vec3(.62,.50,.30)*step(.93,h)*smoothstep(yr.y-.17,yr.y-.11,q.y)*G*vary*.3*day;
              diffuseColor.rgb*=1.-.45*smoothstep(yr.y-.1,yr.y,q.y)*W;
              gRef*=1.-.4*smoothstep(yr.y-.1,yr.y,q.y)*W;
            } else {
              vec4 wr=lay==1.?vec4(.219,.781,.234,.766):lay==6.?vec4(.297,.703,.156,.797):lay==10.?vec4(.203,.797,.359,.750):lay==15.?vec4(.328,.672,.125,.800):(mod(cel.x,4.)>.5&&mod(cel.x,2.)>.5?vec4(.125,.875,.094,.797):vec4(.266,.734,.297,.750));
              #define WCOV(p) (smoothstep(wr.x-fw.x*.6,wr.x+fw.x*.6,(p).x)*(1.-smoothstep(wr.y-fw.x*.6,wr.y+fw.x*.6,(p).x))*smoothstep(wr.z-fw.y*.6,wr.z+fw.y*.6,(p).y)*(1.-smoothstep(wr.w-fw.y*.6,wr.w+fw.y*.6,(p).y)))
              vec2 gq=q+off; float W=WCOV(q), G=W*WCOV(gq), rev=W-G;
              vec2 pid=cel+wCel*.37; float h=h21(pid+2.9), h2=h21(pid*2.3+7.7), h3=h21(pid*3.1+.6);
              float lum=dot(vColor.rgb,vec3(.3,.59,.11));
              vec2 in0=(gq-wr.xz)/(wr.yw-wr.xz);
              vec3 pc=vec3(.022,.030,.044)*(1.+(h2-.5)*.9);
              if(h<.11){ pc=mix(pc,vec3(.21,.20,.18)*(.9+.1*sin(in0.y*40.)),step(.48+.18*h3,in0.y)); }
              else if(h<.24){ float e=min(in0.x,1.-in0.x); pc=mix(pc,(h2<.3?vec3(.13,.05,.045):h2<.6?vec3(.18,.155,.11):vec3(.07,.11,.12))*(.85+.15*sin(e*60.)),1.-smoothstep(.10+.16*h3,.14+.16*h3,e)); }
              float mull=(1.-smoothstep(.0,fw.x+.014,abs(in0.x-.5)*(wr.y-wr.x)))+(1.-smoothstep(.0,fw.y+.012,abs(in0.y-.56)*(wr.w-wr.z)));
              pc=mix(pc,vec3(.34,.33,.30),min(1.,mull)*detail*.8);
              pc=mix(vec3(.040,.047,.060),pc,vary);
              // glass: the far pane replaces the painted one; near by, the rooms behind stay
              diffuseColor.rgb=mix(diffuseColor.rgb,pc,G*farK);
              vec3 s=vec3(dot(uSunDir,tg)*flip,uSunDir.y,dot(uSunDir,wn));
              float sh=s.z>.05?1.-WCOV(gq+s.xy/s.z*vec2(.07,.078)):1.;
              diffuseColor.rgb*=1.-G*(.34*sh+.28*smoothstep(.72,1.,in0.y))*detail;
              gRef=mix(gRef,mirror*(1.-.55*sh*detail),G*farK)+vec3(.62,.40,.18)*G*step(.95,h3)*.22*day*farK*vary;
              // the sides of the opening: the wall turning in, dark under the head, snow lying on the sill
              vec3 wallC=diffuseColor.rgb; wallC=vec3(.20,.18,.155)*(.45+lum)*(gq.x<wr.x||gq.x>wr.y?1.:.6);
              if(gq.y<wr.z) wallC=mix(vec3(.45,.43,.39),vec3(.80,.83,.88),uSno*.8);
              diffuseColor.rgb=mix(diffuseColor.rgb,wallC,rev*detail);
              gRef*=1.-rev; gAux.r*=1.-rev*detail;
              // stone sill with its shadow below, and a head course above
              float sx=smoothstep(wr.x-.055-fw.x,wr.x-.055+fw.x,q.x)*(1.-smoothstep(wr.y+.055-fw.x,wr.y+.055+fw.x,q.x));
              #define BAND(a,b) (smoothstep((a)-fw.y*.5,(a)+fw.y*.5,q.y)*(1.-smoothstep((b)-fw.y*.5,(b)+fw.y*.5,q.y)))
              float sill=BAND(wr.z-.062,wr.z)*sx*detail, head=BAND(wr.w,wr.w+.068)*sx*detail;
              diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.54,.51,.46),vec3(.84,.87,.92),uSno*step(wr.z-.026,q.y)),sill);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.38,.32)*(.5+lum),head*.84);
              diffuseColor.rgb*=1.-(.48*BAND(wr.z-.14,wr.z-.062)*sx+.38*BAND(wr.w-.002,wr.w+.002)*sx)*detail;
              // stronger dual-corner runs of soot and meltwater hanging below every sill
              float edgeD=smoothstep(wr.x-.02,wr.x+.06,q.x)*smoothstep(wr.y+.02,wr.y-.06,q.x);
              float cornerD=1.-edgeD*.55;
              float run=cn2(vec2((vT.x+wCel.x)*23.,vT.y*1.4));
              diffuseColor.rgb*=1.-.56*sx*cornerD*smoothstep(.34,.78,run)*step(q.y,wr.z-.06)*smoothstep(.0,wr.z,q.y)*detail;
              // shadowed belt course at each floor line, and every third bay a pier catching the light
              diffuseColor.rgb*=1.-.44*BAND(.0,.060)*detail;
              diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.32,BAND(.060,.128)*detail);
              float bx=mod(cel.x,3.); diffuseColor.rgb*=1.+(.30*step(bx,.5)*step(q.x,.11)-.40*step(bx,.5)*step(.11,q.x)*step(q.x,.19))*detail*(1.-W);
              #undef WCOV
              #undef BAND
            }
          }
          #endif
        }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectSpecular*=mix(.10,1.,gSky);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=(gAux.r>.5)?clamp(gAux.g*.75,.04,.22):clamp((gAux.g-grain*.19+gRough*.8)*mix(1.,.38,gWet),.11,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=(lay==11.||lay==4.||lay==12.||gAux.r>.5)?(lay==16.?.22:.42)*(1.-gAux.g):0.;')
      .replace('#include <normal_fragment_maps>', 'if(abs(vNy)<.98){vec3 upv=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 T=normalize(cross(upv,normal));vec3 Bn=cross(normal,T);vec2 nn=(gAux.ba-.502)*2.+vec2(gSN.x,gSN.y)+gLap;normal=normalize(normal+T*nn.x*1.05+Bn*nn.y*1.05);}else if(dot(gSN,gSN)>1e-5){vec3 T=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz);vec3 Bn=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);normal=normalize(normal+T*gSN.x*.85+Bn*gSN.y*.85);}')
      .replace('#include <emissivemap_fragment>', `
        totalEmissiveRadiance+=gRef;
        if(lay>22.5){ totalEmissiveRadiance += uNight * vec3(.96, .80, .50) * .52; }
        vec2 cel=floor(vT.xy); float hh=h21(cel+wCel*.37+lay*7.31); float shop=lay==2.?1.:0.; float onT=fract(hh*19.53)*.50; float nightOn=smoothstep(onT,onT+.42,uNight); // windows come on one by one at dusk
        #ifdef ROOMS
          float hasEm = length(gRoomEmis);
          if(hasEm > .001){
            totalEmissiveRadiance += gAux.r * nightOn * gRoomEmis * (.46 + fract(hh*7.7)*.58);
          } else if(shop<.5) {
            float lit=step(1.-.38,hh);
            vec3 wc=mix(vec3(1.,.62,.28),vec3(.82,.89,1.),step(.78,fract(hh*17.3)));
            totalEmissiveRadiance+=gAux.r*lit*nightOn*wc*(.48+fract(hh*7.7)*.62)*(texture(tCol,tc).rgb*.8+.12)*winPat(fract(vT.xy),hh);
          }
        #else
          float lit=step(1.-(shop>.5?.78:.38),hh);
          vec3 wc=mix(vec3(1.,.62,.28),vec3(.82,.89,1.),step(.78,fract(hh*17.3)));
          totalEmissiveRadiance+=gAux.r*lit*nightOn*wc*(.48+fract(hh*7.7)*.62)*(texture(tCol,tc).rgb*.8+.12)*winPat(fract(vT.xy),hh)*(shop>.5?1.15:1.);
        #endif
      `);
  };
  m.customProgramCacheKey = () => 'fac18' + (U.rooms ? 'r' : 'f') + (LITE ? 'l' : 'h');
  return m;
}
