// Facade texture arrays, painted on canvas. Every layer is 4x4 cells (cell = one window bay by one storey).
// Upgraded with recessed window reveal depth, stone lintels, frosted corner vignettes, richer mortar/weathering,
// multi-type interior-mapped (parallax) rooms with blinds/curtains/TV glow, cloud shadows, and sun-tinted haze.
import { SZ, SNOW_GLSL } from './season.js';
import * as THREE from 'three';
import { SCAN_GLSL, scanUniforms } from './scans.js';

const S = 512, C = S / 4;
export const L = { siding: 0, brick: 1, shop: 2, apt: 3, glass: 4, metal: 5, stone: 6, snow: 7, shingle: 8, plain: 9, stucco: 10, bluglass: 11, curtain: 12, ribbon: 13, lime: 14, arch: 15,
  // these have no picture of their own, the shader draws them: house window, lapped boards, stucco, boards and battens, brick, concrete
  pane: 16, lap: 17, render: 18, batten: 19, bare: 20, slab: 21 };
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
    // Subtle running-bond mortar relief
    for (let y = 0, r = 0; y < S; y += 16, r++) {
      box(c, 'rgba(218,212,202,.18)', 0, y, S, 1.5); box(h, '#626262', 0, y, S, 1.5);
      for (let x = (r % 2 ? 16 : 0); x < S; x += 32) { box(c, 'rgba(218,212,202,.14)', x, y, 1.5, 16); }
    }
    each((x, y) => { pane(c, h, m, x + 28, y + 30, 72, 68, { frame: '#443b34', bars: 1, lintel: true }); });
  }),
  // 2: storefront retail ground floor
  layer((c, h, m) => {
    box(c, '#36363a', 0, 0, S, S);
    each((x, y, i) => {
      box(c, '#8b8884', x, y + 112, C, 16); box(c, '#505459', x, y, C, 20);
      box(c, 'rgba(0,0,0,0.28)', x, y + 20, C, 5);
      if (i === 2) {
        pane(c, h, m, x + 14, y + 26, 100, 96, { frame: '#757b82', fw: 4, sill: false, curtain: false });
        box(c, '#dde1e4', x + 58, y + 70, 4, 22); box(c, '#dde1e4', x + 67, y + 70, 4, 22);
      } else {
        pane(c, h, m, x + 6, y + 26, 116, 82, { frame: '#757b82', fw: 4, bars: 0, sill: false, curtain: false });
        c.globalAlpha = .82;
        for (const sy of [62, 80, 98]) {
          box(c, '#6b6862', x + 10, y + sy + 8, 108, 1.5);
          for (let q = x + 11; q < x + 115;) {
            const w = R(7, 2.5), t = R(8, 4);
            box(c, `hsl(${R() < .6 ? R(48, 12) : R(230, 180)},${R(30, 6)}%,${R(56, 22)}%)`, q, y + sy + 8 - t, w, t);
            q += w + R(3, .4);
          }
        }
        c.globalAlpha = 1;
        if (R() < .38) {
          const px = x + 16 + R(56);
          box(c, '#e6e1d6', px, y + 34, 26, 34);
          box(c, `hsl(${R(360)},30%,36%)`, px + 2, y + 36, 22, 17);
          for (let q = 0; q < 4; q++) box(c, '#77726a', px + 3, y + 56 + q * 2.6, R(20, 9), 1);
        }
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
    box(c, '#56616a', 0, 0, S, S);
    each((x, y) => {
      for (let k = 0; k < 2; k++) pane(c, h, m, x + 5 + k * 64, y + 28, 54, 94, { frame: '#8c979e', fw: 3, bars: 0, sill: false, curtain: R() < .42, dark: '#304958' });
      box(c, '#424e56', x, y, C, 24); box(m, 'rgb(0,86,0)', x, y, C, 24);
      box(c, 'rgba(0,0,0,0.28)', x, y + 24, C, 4);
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
  // 6: stone civic building
  layer((c, h, m) => {
    box(c, '#ddd4c0', 0, 0, S, S);
    for (let y = 0, r = 0; y < S; y += 32, r++) for (let x = -64; x < S; x += 64) {
      const o = r % 2 ? 32 : 0, k = R();
      c.fillStyle = `rgba(${150 + k * 60},${138 + k * 55},${115 + k * 50},.28)`; c.fillRect(x + o, y, 63, 31);
      box(c, 'rgba(65,55,42,.38)', x + o, y, 64, 1.8); box(c, 'rgba(65,55,42,.38)', x + o, y, 1.8, 32);
      box(h, '#404040', x + o, y, 64, 2); box(h, '#404040', x + o, y, 2, 32);
    }
    speck(c, 1600, '#9b8c70', .25, 4);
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
  // 11: blue curtain glass
  layer((c, h, m) => {
    box(c, '#2d3a42', 0, 0, S, S);
    each((x, y) => {
      const g = c.createLinearGradient(x, y, x + C, y + C);
      g.addColorStop(0, '#7e9ca9'); g.addColorStop(.5, '#415560'); g.addColorStop(1, '#6d8894');
      c.fillStyle = g; c.fillRect(x + 2, y + 2, C - 4, C - 4);
      box(m, 'rgb(0,18,0)', x + 2, y + 2, C - 4, C - 4);
      box(m, 'rgb(225,22,0)', x + 6, y + 40, C - 12, 76);
      box(h, '#585858', x, y, 3, C); box(h, '#585858', x, y, C, 3);
    });
  }),
  // 12: curtain wall: tall panes, slim aluminium mullions, spandrel at each slab
  layer((c, h, m) => {
    box(c, '#364650', 0, 0, S, S);
    each((x, y) => {
      for (let k = 0; k < 2; k++) {
        const X = x + k * 64, t = R(), g = c.createLinearGradient(X, y, X + 40, y + C);
        g.addColorStop(0, t < .5 ? '#9bb6c3' : '#83a0b0'); g.addColorStop(.45, '#4f6b7a'); g.addColorStop(1, '#344a56');
        c.fillStyle = g; c.fillRect(X + 2, y + 24, 60, 102);
        box(m, 'rgb(235,16,0)', X + 2, y + 24, 60, 102);
        box(c, '#586d78', X + 2, y + 2, 60, 21); box(m, 'rgb(0,40,0)', X + 2, y + 2, 60, 21);
        box(c, '#c3ccd1', X, y, 3, C); box(h, '#e4e4e4', X, y, 3, C); box(m, 'rgb(0,80,0)', X, y, 3, C);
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
  // 14: Tyndall limestone, mottled, no windows
  layer((c, h) => {
    box(c, '#efe7d6', 0, 0, S, S); speck(c, 3200, '#a4926f', .16, 6);
    for (let y = 0, r = 0; y < S; y += 32, r++) for (let x = -64; x < S; x += 64) {
      const o = r % 2 ? 32 : 0, k = R();
      c.fillStyle = `rgba(${165 + k * 70},${150 + k * 65},${122 + k * 60},.25)`; c.fillRect(x + o, y, 63, 31);
      box(c, 'rgba(85,72,52,.32)', x + o, y, 64, 1.8); box(c, 'rgba(85,72,52,.32)', x + o, y, 1.8, 32);
      box(h, '#525252', x + o, y, 64, 2); box(h, '#525252', x + o, y, 2, 32);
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

export function facadeArrays(aniso) {
  const n = LAYERS.length, OS = aniso > 2 ? 1024 : 512, A = new Uint8Array(OS * OS * 4 * n), M = new Uint8Array(OS * OS * 4 * n);
  // Rasterize linework, glass masks and relief at the target resolution, one layer at a time.
  s = 7;
  const grab = c => c.getImageData(0, 0, OS, OS).data;
  LAYERS.forEach((paint, k) => {
    const [c, h, m] = paint(OS);
    const cd = grab(c), hd = grab(h), md = grab(m), o = k * OS * OS * 4;
    for (let y = 0; y < OS; y++) for (let x = 0; x < OS; x++) { const d = ((OS - 1 - y) * OS + x) * 4 + o, i = (y * OS + x) * 4; A[d] = cd[i]; A[d + 1] = cd[i + 1]; A[d + 2] = cd[i + 2]; A[d + 3] = md[i + 2];
      const l = hd[(y * OS + (x + OS - 1) % OS) * 4], r = hd[(y * OS + (x + 1) % OS) * 4], u = hd[(((y + OS - 1) % OS) * OS + x) * 4], b = hd[(((y + 1) % OS) * OS + x) * 4];
      M[d] = md[i]; M[d + 1] = md[i + 1]; M[d + 2] = Math.max(0, Math.min(255, 128 + (l - r) * .6)); M[d + 3] = Math.max(1, Math.min(255, 128 + (b - u) * .6)); }
  });
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, OS, OS, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
  return { color: mk(A, true), aux: mk(M, false) };
}

export function facadeMaterial(aniso, U) {
  const { color, aux } = facadeArrays(aniso);
  U.sunDir ||= { value: new THREE.Vector3(0, .3, -1) };
  U.uCloud ||= { value: .25 };
  U.uCloudT ||= { value: 0 };
  U.uTime ||= { value: 0 };

  const matOpts = { vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 1.15 };
  if (U.rooms) matOpts.defines = { ROOMS: 1 };
  const m = new THREE.MeshStandardMaterial(matOpts);

  m.onBeforeCompile = sh => {
    scanUniforms(sh);
    sh.uniforms.tCol = { value: color };
    sh.uniforms.tAux = { value: aux };
    sh.uniforms.uNight = U.night;
    sh.uniforms.uSunDir = U.sunDir;
    sh.uniforms.uCloud = U.uCloud;
    sh.uniforms.uCloudT = U.uCloudT;
    sh.uniforms.uTime = U.uTime;
    sh.uniforms.uSno = SZ.sno;

    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aT; uniform float uSno; varying vec3 vT; varying float vNy; varying vec3 vWp,vWn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT; vNy=normal.y; vWn=normal; if(uSno<.4&&fract(aT.z)>.2)transformed=vec3(0.,-60.,0.); vWp=(modelMatrix*vec4(position,1.)).xyz;');

    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        precision highp sampler2DArray;
        uniform sampler2DArray tCol,tAux;
        uniform float uNight,uCloud,uCloudT,uTime,uSno;
        uniform vec3 uSunDir;
        varying vec3 vT; varying float vNy; varying vec3 vWp,vWn;
        ${SCAN_GLSL}
        ${SNOW_GLSL}
        vec4 gAux; vec2 gSN,gLap; float gCur; vec3 gRoomEmis,gRef=vec3(0.); float grain=0.,gSky=1.;
        float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float cn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      `)
      .replace('void main() {', `// what a lit room shows from far off: a bright ceiling, a darker floor, shelves and people as dark shapes
        float winPat(vec2 q,float h){ float a=mix(.42,1.25,smoothstep(.0,.95,q.y)); a*=.8+.2*step(.35,fract(q.x*(2.+floor(h*3.))+h*7.)); float s=step(q.y,.2+.24*h21(vec2(floor(q.x*7.),h*91.))); return a*mix(1.,.45,s); }
        void main() {`)
      .replace('#include <map_fragment>', `
        float lay=floor(vT.z+.5);
        diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.84);
        vec3 tc=vec3(vT.xy*.25,lay>15.5?9.:lay);
        gAux=texture(tAux,tc); vec4 tC=texture(tCol,tc); gLap=vec2(0.); gCur=0.;
        if(lay>15.5){ gAux=vec4(0.,.86,.502,.502); tC=vec4(1.);
          float cd=distance(vWp,cameraPosition); vec3 wn0=normalize(vWn); float along=dot(vWp.xz,vec2(wn0.z,-wn0.x));
          if(lay<16.5){ gAux=vec4(1.,.05,.502,.502); tC.rgb=vec3(.055,.075,.095);
            vec2 q=fract(vT.xy); float id=h21(floor(vT.xy)*1.31+3.7), id2=h21(floor(vT.xy)*2.17+1.9); // curtains, blinds, or a bare pane
            if(id<.5){ float open=mix(.16,.34,id2),e=min(q.x,1.-q.x); gCur=1.-smoothstep(open-.02,open+.02,e+.03*sin(q.y*3.)); float fo=.62+.38*sin(e*120.+sin(q.y*4.)*.6); tC.rgb=mix(tC.rgb,mix(vec3(.52,.47,.40),vec3(.38,.42,.46),id2)*fo,gCur); gCur*=fo; }
            else if(id<.78){ float dn=1.-mix(.3,.9,id2); gCur=step(dn,q.y); float sl=.55+.45*smoothstep(.15,.5,abs(fract(q.y*26.)-.5)*2.); tC.rgb=mix(tC.rgb,vec3(.55,.54,.50)*sl,gCur); gCur*=sl; } }
          else if(lay<17.5){ float P=.135,f=fract(vWp.y/P),row=floor(vWp.y/P),fw=fwidth(vWp.y/P),vis=1.-smoothstep(.25,.9,fw); // every board overlaps the one below
            float sh=1.-(.62*smoothstep(.10+fw,.0,f)+.10*(1.-f))*vis; gLap.y=(-.16+.75*smoothstep(.06,.0,f))*vis; float bt=fract((along+h21(vec2(row,3.))*3.7)/3.7)*3.7; sh*=1.-.45*vis*smoothstep(.012,.0,abs(bt-1.8));
            float gr=cn2(vec2(along*2.2,vWp.y*46.+row*7.)); tC.rgb*=sh*(1.-.09*(gr-.5)*vis)*(.965+.07*h21(vec2(row,floor((along+h21(vec2(row,3.))*3.7)/3.7)))); gAux.g=.62+.14*gr; }
          else if(lay<18.5){ vec2 sp=vec2(along,vWp.y); sp+=.05*vec2(cn2(sp*6.),cn2(sp*6.+9.)); float n1=cn2(sp*37.+5.)*.6+cn2(sp*83.)*.4,n2=cn2(sp*29.+17.)*.6+cn2(sp*71.+3.)*.4; float vis=1.-smoothstep(12.,34.,cd); gLap=vec2(n1-.5,n2-.5)*.75*vis; tC.rgb*=1.+(n2-.5)*.17*vis; gAux.g=.94; }
          else if(lay<19.5){ float P=.32,f=fract(along/P),fw=fwidth(along/P),vis=1.-smoothstep(.25,.9,fw),e=smoothstep(.07,.055,abs(f-.5)); tC.rgb*=1.-.45*vis*(smoothstep(.115,.07,abs(f-.5))-e); gLap.x=(f>.5?1.:-1.)*.8*vis*smoothstep(.03,.0,abs(abs(f-.5)-.07)); gAux.g=.7; }
          else if(lay>20.5)gAux.g=.93;
        }
        // Under the snow: shingles on pitched roofs, gravel and stone on flat ones
        bool bare=false; float pitched=0.;
        if(uSno<.999&&(int(lay)==7||int(lay)==8)){
          bare=snowAt(clamp(cn2(vWp.xz*.55)*.6+cn2(vWp.xz*2.1+7.)*.4,0.,1.),uSno)<.5;
          if(bare){
            pitched=1.-step(.965,vNy);
            float hv=clamp((vColor.g>.8?1.-vColor.b:.7-vColor.b)*10.,0.,1.);
            vec3 sh4=hv<.25?vec3(.085,.083,.082):hv<.5?vec3(.150,.108,.080):hv<.72?vec3(.165,.160,.150):hv<.88?vec3(.110,.128,.140):vec3(.170,.082,.062);
            diffuseColor.rgb=pitched>.5?sh4:vec3(.265,.255,.235); tC=vec4(1.); gAux=vec4(0.,.9,.502,.502);
          }
        }
        bool tower=lay==4.||lay==11.||lay==12.;
        if(tower){ float gl=dot(tC.rgb,vec3(.3,.59,.11)); tC.rgb=mix(vec3(gl),tC.rgb,.45)*mix(1.,.42,step(gAux.g,.12)); }
        if((gAux.r>.5||tower&&gAux.g<.12)&&abs(vNy)<.5){ // the pane mirrors the row of buildings across the street, and open sky above them
          vec3 n0=normalize(vWn), I0=normalize(vWp-cameraPosition); vec2 pc=floor(vT.xy*(lay==12.?vec2(2.,1.):vec2(1.)));
          vec3 pn=normalize(n0+vec3(h21(pc+3.1)-.5,(h21(pc+8.7)-.5)*.6,h21(pc+5.3)-.5)*.022+vec3(0.,sin(vT.x*6.283)*.004,0.));
          vec3 R0=reflect(I0,pn); float rn=max(dot(R0,n0),.06), t0=24./rn, hy=vWp.y+R0.y*t0; vec2 hp0=vWp.xz+R0.xz*t0; float u0=dot(hp0,vec2(n0.z,-n0.x));
          float id0=floor(u0/19.+n0.x*3.), k0=h21(vec2(id0,floor(n0.z*7.)+2.)), H0=8.+30.*k0*k0+3.*h21(vec2(id0,9.));
          float px0=fwidth(hy)+.02; gSky=smoothstep(H0-px0,H0+px0,hy); gSky=max(gSky,smoothstep(260.,420.,t0));
          vec3 wc0=k0<.34?vec3(.42,.33,.23):k0<.62?vec3(.30,.13,.085):k0<.84?vec3(.36,.35,.33):vec3(.11,.15,.18);
          vec2 g0=vec2(fract(u0/2.9),fract(hy/3.3)); float w0=step(.24,g0.x)*step(g0.x,.76)*step(.28,g0.y)*step(g0.y,.80)*(1.-smoothstep(.5,2.2,px0));
          wc0*=mix(1.,.28,w0)*(.86+.28*cn2(vec2(u0,hy)*.35)); if(hy<.0)wc0=vec3(.10,.10,.105); else if(hy<3.6)wc0*=.55;
          float sl0=max(0.,-dot(n0,uSunDir)); float f0=.13+.87*pow(1.-clamp(-dot(I0,n0),0.,1.),4.);
          gRef=wc0*(.34*vec3(.92,.97,1.08)+1.25*sl0*vec3(1.,.86,.68)*(1.-.7*uCloud))*(1.-gSky)*f0*(1.-uNight)*(1.-.6*gCur);
        }
        diffuseColor.rgb*=tC.rgb; gSN=vec2(0.); gRoomEmis=vec3(0.);
        {
          int sc=-1; float ts=2.,am=1.,nm=1.; int li=int(lay);
          if(li==1||li==15||li==20){sc=5;ts=1.25;} else if(li==17||li==19){sc=7;ts=2.2;am=.3;nm=.3;} else if(li==18){sc=7;ts=1.4;am=.7;} else if(li==21){sc=4;ts=2.2;} else if(li==5){sc=9;ts=1.7;nm=1.35;} else if(li==7){sc=0;ts=3.4;}
          else if(li==8){sc=8;ts=1.9;} if(bare){sc=pitched>.5?8:2;ts=pitched>.5?1.9:2.6;am=1.;nm=1.;} else if(li==0||li==9){sc=7;ts=1.8;am=.45;nm=.65;} else if(li==10){sc=7;ts=1.4;}
          else if(li==2||li==3||li==13||li==6||li==14){sc=6;ts=2.7;nm=.95;}
          if(sc>=0){
            vec3 wn=normalize(vWn); float hz=max(1e-3,length(wn.xz)); vec2 tg=vec2(wn.z,-wn.x)/hz;
            vec2 p=abs(wn.y)>.97?vWp.xz:vec2(dot(vWp.xz,tg),vWp.y/max(.25,hz)); p/=ts;
            float fa=1.-smoothstep(65.,240.,distance(vWp,cameraPosition));
            float k=tC.a*am; if(li==8&&!bare)k*=1.-smoothstep(.45,.8,tC.g);
            vec3 d=scD(p,sc);
            if(sc==0)d=clamp(mix(d,scD(p*.37+.4,0),.5),vec3(.7),vec3(1.18));
            if(sc==7){d=mix(vec3(1.),clamp(d,vec3(.6),vec3(1.2)),.22);nm*=.3;}
            if(sc==5)d*=.85+.30*h21(floor(vWp.xz*.07));
            diffuseColor.rgb*=mix(vec3(1.),d,k*mix(.45,1.,fa));
            gSN=scN(p,sc)*k*nm*fa;
            grain=clamp(dot(d,vec3(.3,.59,.11))-1.,-.7,.7)*k*fa;
            // rain, soot & salt streaks, darker under the eaves
            float st=texture(tSC,vec3(vec2(p.x*ts/5.,vWp.y/26.),6.)).g/uMean[6].g;
            if(abs(vNy)<.5&&li!=7)diffuseColor.rgb*=mix(1.,clamp(st,.56,1.16),.52*tC.a);
          }
        }
        // Subtle drifting cloud shadow modulation on building exteriors & roofs
        if(uCloud > .08){
          vec2 cp = vWp.xz * .0016 + vec2(uCloudT * .8, uCloudT * .4);
          float cs = cn2(cp)*.65 + cn2(cp*2.1+4.2)*.35;
          float csh = mix(1., smoothstep(.32, .74, cs), uCloud * .38 * (1.-uNight));
          diffuseColor.rgb *= mix(.76, 1.0, csh);
        }
        if(abs(vNy)<.5){
          // Stronger contact AO near snow line + subtle horizontal weathering variance
          diffuseColor.rgb*=mix(.54,1.,smoothstep(-.05,2.8,vWp.y))*(.92+.08*sin(vWp.x*.31+vWp.z*.27));
          #ifdef ROOMS
          if(gAux.r>.5){ // rich 3D parallax interior-mapped room behind each glass pane
            vec3 wn=normalize(cross(dFdx(vWp),dFdy(vWp)));
            vec3 vd=normalize(vWp-cameraPosition);
            if(dot(wn,vd)>0.)wn=-wn;
            float ds=distance(vWp,cameraPosition);
            vec3 tg=normalize(vec3(-wn.z,0.,wn.x));
            float flip = (dot(dFdx(vT.xy),vec2(1.,0.))*dot(dFdx(vWp),tg)+dFdy(vT.x)*dot(dFdy(vWp),tg))<0.?-1.:1.;
            vec3 r=vec3(dot(vd,tg)*flip, vd.y, max(.06,-dot(vd,wn)));
            vec2 q=fract(vT.xy);
            vec2 cel=floor(vT.xy);
            float id=h21(cel+lay*3.71);
            float id2=h21(cel*1.7+lay*9.13);
            bool office = lay==4. || lay==11. || lay==12. || lay==13.;
            bool shop = lay==2.;

            // Parallax ray-box intersection inside virtual room volume
            vec3 rd=vec3(r.x/(shop?4.2:3.3), r.y/3.0, r.z/(office?5.2:4.0));
            vec3 k=vec3((rd.x>0.?1.-q.x:q.x)/max(abs(rd.x),1e-4), (rd.y>0.?1.-q.y:q.y)/max(abs(rd.y),1e-4), 1./rd.z);
            float t=min(k.x,min(k.y,k.z));
            vec3 hp=vec3(q,0.)+rd*t;

            // someone standing in there, now and then
            float who=0.; { float px1=.2+.6*id2, fz=.35+.3*id, tp=fz/max(rd.z,1e-3); vec2 wq=q+rd.xy*tp; if(tp<t&&fract(id*37.3)>.45){ vec2 b1=(wq-vec2(px1,0.))*vec2(shop?4.2:3.3,3.); who=max(1.-smoothstep(.13,.15,length((b1-vec2(0.,1.62))*vec2(1.,.8))),(1.-smoothstep(.19,.22,abs(b1.x)+.05*abs(b1.y-1.)))*step(b1.y,1.46)); } }
            // Varied realistic room palette
            vec3 wallCol = office ? mix(vec3(.56,.60,.64), vec3(.48,.54,.60), id)
                         : shop   ? mix(vec3(.64,.56,.44), vec3(.52,.44,.38), id)
                         : mix(vec3(.64,.53,.40), vec3(.40,.48,.54), id);
            vec3 rc;
            if(k.y <= t+1e-4){
              if(rd.y>0.){
                // Ceiling: fluorescent troffers in offices, soft warm plaster in homes
                float strip = office ? step(.35, fract(hp.x*2.2))*step(.2, fract(hp.z*1.8)) : smoothstep(.35,.0,length(hp.xz-vec2(.5,.5)));
                rc = vec3(.78,.80,.82) * (.68 + strip*.45);
              } else {
                rc = office ? vec3(.28,.30,.33) : vec3(.32,.23,.16);
              }
            } else if(k.z <= t+1e-4){
              // Back wall: picture frame / shelf / doorway / cabinet silhouettes
              float panel = office ? (.76 + .24*step(.45, fract(hp.x*2.8 + id*3.)))
                          : shop   ? (.55 + .45*step(.08, fract(hp.y*5.2)))
                          : (.78 + .22*step(.48, fract(hp.x*2.0 + id*5.)));
              float furniture = (hp.y < (office?.34:.38) && fract(hp.x*1.7+id2*4.) < .62) ? .56 : 1.;
              rc = wallCol * panel * furniture;
              if(shop){ float row=floor(hp.y*5.2), it=floor(hp.x*17.+row*3.7), g1=h21(vec2(it,row+id*31.)), g2=h21(vec2(it+9.,row*2.+id*17.)); float on=step(fract(hp.y*5.2),.35+.5*g1)*step(.10,fract(hp.x*17.+row*3.7))*step(.12,g2)*step(hp.y,.84);
                rc=mix(rc*.55,.75*(.25+.75*g2)*(.5+.5*cos(6.283*(g1+vec3(0.,.33,.67)))*vec3(1.,.8,.7)+.12),on); }
              if(!office && id2>.62 && hp.y>.46 && hp.y<.78 && abs(hp.x-.5)<.16) rc *= .68; // framed art
            } else {
              rc = wallCol * .78; if(shop) rc*=.45+.55*step(.16,fract(hp.y*5.2))*(.5+.5*h21(vec2(floor(hp.z*19.),floor(hp.y*5.2)+id*7.)));
            }
            // Depth attenuation + subtle interior blinds/curtains near glass
            rc *= mix(.85, .28, clamp(hp.z, 0., 1.)) * (.52 + .48*q.y);
            rc=mix(rc,vec3(.045,.045,.06)+.08*vec3(id,id2,fract(id*5.)),who);
            float blind = (id2 > .42 && !shop && q.y > .62) ? (office ? .48 : .35) : 0.;
            rc = mix(rc, vec3(.72,.70,.66)*(.75+.25*sin(q.y*90.)), blind);

            float fr=.16+.84*pow(1.-clamp(r.z,0.,1.),3.0);
            float a=(1.-smoothstep(35.,105.,ds))*(1.-fr)*(shop?.82:lay==16.?.9:.64)*(1.-step(.05,gCur));
            diffuseColor.rgb=mix(diffuseColor.rgb, rc, a);

            // Night emissive modulation keyed off interior depth & room type
            float litChance = shop ? .92 : office ? .50 : .46;
            float isLit = step(1.-litChance, h21(cel+lay*7.31));
            float tv = (!office && !shop && id>.88 && isLit>.5) ? (.7+.3*sin(uTime*3.5+id*20.)) : 0.;
            vec3 warmC = mix(vec3(1.,.62,.28), vec3(1.,.78,.52), id2);
            vec3 coolC = vec3(.74,.86,1.);
            vec3 emitCol = tv > 0. ? mix(warmC, vec3(.38,.66,1.), .72) : office ? mix(coolC, warmC, step(.62, id2)) : warmC;
            float depthGlow = mix(1.25, .42, clamp(hp.z, 0., 1.));
            gRoomEmis = emitCol * isLit * depthGlow * (shop ? 1.35 : 1.0) * (1. - blind*.65);
            if(lay!=16.) gRoomEmis = emitCol * isLit * (rc*(shop?1.75:1.45)*(.55+.9*rc)+.02) * (1.12-.5*hp.z);
            if(lay==16.) gRoomEmis = isLit * (gCur>.05 ? mix(emitCol,tC.rgb*1.6,.35)*gCur*.42 : emitCol*(rc*1.7*(.6+.8*rc)+.03)*(1.15-.5*hp.z));
          }
          #endif
        }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectSpecular*=mix(.10,1.,gSky);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=(gAux.r>.5)?clamp(gAux.g*.75,.04,.22):clamp(gAux.g-grain*.19,.13,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=(lay==11.||lay==4.||lay==12.||gAux.r>.5)?.42*(1.-gAux.g):0.;')
      .replace('#include <normal_fragment_maps>', 'if(abs(vNy)<.98){vec3 upv=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 T=normalize(cross(upv,normal));vec3 Bn=cross(normal,T);vec2 nn=(gAux.ba-.502)*2.+vec2(gSN.x,gSN.y)+gLap;normal=normalize(normal+T*nn.x*.95+Bn*nn.y*.95);}')
      .replace('#include <emissivemap_fragment>', `
        totalEmissiveRadiance+=gRef;
        vec2 cel=floor(vT.xy); float hh=h21(cel+lay*7.31); float shop=lay==2.?1.:0.; float onT=fract(hh*19.53)*.50; float nightOn=smoothstep(onT,onT+.42,uNight); // windows come on one by one at dusk
        #ifdef ROOMS
          float hasEm = length(gRoomEmis);
          if(hasEm > .001){
            totalEmissiveRadiance += gAux.r * nightOn * gRoomEmis * (.5 + fract(hh*7.7)*.65);
          } else {
            float lit=step(1.-(shop>.5?.85:.42),hh);
            vec3 wc=mix(vec3(1.,.62,.28),vec3(.82,.89,1.),step(.78,fract(hh*17.3)));
            totalEmissiveRadiance+=gAux.r*lit*nightOn*wc*(.55+fract(hh*7.7)*.7)*(texture(tCol,tc).rgb*.85+.12)*winPat(fract(vT.xy),hh)*(shop>.5?1.45:1.);
          }
        #else
          float lit=step(1.-(shop>.5?.85:.42),hh);
          vec3 wc=mix(vec3(1.,.62,.28),vec3(.82,.89,1.),step(.78,fract(hh*17.3)));
          totalEmissiveRadiance+=gAux.r*lit*nightOn*wc*(.55+fract(hh*7.7)*.7)*(texture(tCol,tc).rgb*.85+.12)*winPat(fract(vT.xy),hh)*(shop>.5?1.45:1.);
        #endif
      `);
  };
  m.customProgramCacheKey = () => 'fac9' + (U.rooms ? 'r' : 'f');
  return m;
}
