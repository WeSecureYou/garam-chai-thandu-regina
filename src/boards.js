// Shop signs as real things: a metal box with a painted face and glass tubes (vector-rendered sheets), hung
// on steel arms over the pavement with snow along the top rim. By day you see the painted board, after dark the same board lit by its own tubes.
import * as THREE from 'three';
import { LEAN } from './lean.js';
import { hash } from './world.js';
import SHEET from './signs.json';

for (const s of SHEET) { const l = Math.min(...s.glow) * .8; s.glow = s.glow.map(v => (v - l) / (1 - l)); } // the colour a sign throws, without the white of its cores
export const WIDE = SHEET.filter(s => s.kind === 'wide'), TALL = SHEET.filter(s => s.kind === 'tall'), SQ = SHEET.filter(s => s.kind === 'square'), PX = 4096;
export const market = (x, z) => Math.abs(z + 260) < 24 && x > -95 && x < 305 || Math.abs(x - 203) < 24 && z > -315 && z < -85;
const pic = (u, col, size) => { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false;
  fetch(u).then(r => r.blob()).then(b => createImageBitmap(b, size ? { resizeWidth: size, resizeHeight: size, resizeQuality: 'high' } : undefined)).then(i => { t.dispose(); t.image = i; t.needsUpdate = true; }).catch(() => {}); return t; };

export class Boards {
  constructor(G) { this.G = G; this.P = []; this.N = []; this.U = []; this.K = []; this.I = []; this.lights = []; this.n = 0; }
  // a box: centre o, half size a along A, b along up, c along C. face: the sign on the +C (and -C) side
  box(o, A, C, a, b, c, face, seed) {
    const { P, N, U, K, I } = this, UP = [0, 1, 0], s = face, e = 9, u0 = s ? (s.x + 4) / PX : 0, u1 = s ? (s.x + s.w - 4) / PX : 0, v0 = s ? (s.y + 4) / PX : 0, v1 = s ? (s.y + s.h - 4) / PX : 0;
    const side = (n, r, up, d, hw, hh, lit, kind = lit ? 1 : 0) => { const i = P.length / 3; for (const [q, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(o[0] + n[0] * d + r[0] * q * hw + up[0] * t * hh, o[1] + n[1] * d + r[1] * q * hw + up[1] * t * hh, o[2] + n[2] * d + r[2] * q * hw + up[2] * t * hh); N.push(n[0], n[1], n[2]); U.push(lit ? (q < 0 ? u0 : u1) : u0 + e / PX, lit ? (t < 0 ? v1 : v0) : v0 + e / PX); K.push(kind, seed); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); }, neg = v => [-v[0], -v[1], -v[2]];
    side(C, A, UP, c, a, b, !!s); side(neg(C), neg(A), UP, c, a, b, !!s && s.both); side(A, neg(C), UP, a, c, b); side(neg(A), C, UP, a, c, b); side(UP, A, neg(C), b, a, c); side(neg(UP), A, C, b, a, c);
    // Regina winter snow cap along top edge (zero extra draw calls via K = -2)
    if (s && !LEAN) {
      const sh = .03 + (seed % 1) * .035, sy = b + sh * .5, sw = a * .96, sc = c * 1.04;
      const topSide = (n, r, up, d, hw, hh) => {
        const i = P.length / 3;
        for (const [q, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          P.push(o[0] + n[0] * d + r[0] * q * hw + up[0] * t * hh, o[1] + sy + n[1] * d + r[1] * q * hw + up[1] * t * hh, o[2] + n[2] * d + r[2] * q * hw + up[2] * t * hh);
          N.push(n[0], n[1], n[2]); U.push(0, 0); K.push(-2, seed);
        }
        I.push(i, i + 1, i + 2, i, i + 2, i + 3);
      };
      topSide(UP, A, neg(C), sh * .5, sw, sc);
      // front & back lip of snow
      const lip = (n, r) => {
        const i = P.length / 3;
        for (const [q, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          P.push(o[0] + n[0] * sc + r[0] * q * sw, o[1] + b + (t * .5 + .5) * sh, o[2] + n[2] * sc + r[2] * q * sw);
          N.push(n[0], n[1], n[2]); U.push(0, 0); K.push(-2, seed);
        }
        I.push(i, i + 1, i + 2, i, i + 2, i + 3);
      };
      lip(C, A); lip(neg(C), neg(A));
    }
  }
  bar(p, q, r) { // a square steel bar from p to q
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, f = d.map(v => v / l), h = Math.hypot(f[0], f[2]) || 1, s = [f[2] / h, 0, -f[0] / h], t = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]], { P, N, U, K, I } = this;
    for (const [n, w] of [[s, t], [t, s.map(v => -v)], [s.map(v => -v), t.map(v => -v)], [t.map(v => -v), s]]) { const i = P.length / 3; for (const [e, k] of [[p, -1], [q, -1], [q, 1], [p, 1]]) { P.push(e[0] + (n[0] + w[0] * k) * r, e[1] + (n[1] + w[1] * k) * r, e[2] + (n[2] + w[2] * k) * r); N.push(n[0], n[1], n[2]); U.push(0, 0); K.push(-1, 0); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  }
  light(s, o, area, n) { this.lights.push([o[0], o[1], o[2], s.glow, (1.6 + area * 2) * (.4 + .8 * s.lit), 6.5 + Math.min(7, area * 1.6), n ? n[0] : 0, n ? n[2] : 0, 0]); }
  // hung out over the pavement, edge towards the wall. W: point on the wall, n: out of the wall, w: metres wide
  hang(s, W, n, w, y, gap, seed) {
    const h = w * s.h / s.w, t = [-n[2], 0, n[0]], o = [W[0] + n[0] * (gap + w / 2), y, W[2] + n[2] * (gap + w / 2)], d = .07 + w * .02, at = (k, yy) => [W[0] + n[0] * k, yy, W[2] + n[2] * k];
    this.box(o, n, t, w / 2, h / 2, d, { ...s, both: true }, seed);
    this.bar(at(0, y + h * .42), at(gap + .02, y + h * .42), .028); this.bar(at(0, y - h * .42), at(gap + .02, y - h * .42), .028);
    // wall mounting plate
    this.bar(at(.02, y + h * .48), at(.02, y - h * .48), .042);
    if (w > 1.7) { this.bar(at(0, y + h / 2 + w * .32), at(gap + w * .72, y + h / 2), .014); this.bar(at(0, y + h / 2 + .1), at(gap + w * .96, y + h / 2 + .03), .02); }
    this.light(s, o, w * h); this.n++; return [o, h];
  }
  // flat on the wall, stood off a little so its light shows round the edge
  flat(s, W, n, w, y, seed, out = .2) {
    const h = w * s.h / s.w, t = [n[2], 0, -n[0]], o = [W[0] + n[0] * out, y, W[2] + n[2] * out]; this.box(o, t, n, w / 2, h / 2, .09, { ...s, both: false }, seed);
    for (const q of [-.34, .34]) this.bar([W[0] + t[0] * w * q, y, W[2] + t[2] * w * q], [o[0] + t[0] * w * q, y, o[2] + t[2] * w * q], .032);
    this.light(s, [o[0] + n[0] * .8, y, o[2] + n[2] * .8], w * h, null); this.n++; return [o, h];
  }
  // a whole wall of the market: two storeys of overlapping signs
  wall(x0, z0, tx, tz, le, H) {
    const nx = tz, nz = -tx, n = [nx, 0, nz], at = s => [x0 + tx * s, 0, z0 + tz * s], used = [], free = (s, y, h, g) => used.every(u => Math.abs(u[0] - s) > g || Math.abs(u[1] - y) > (u[2] + h) / 2 + .12), top = Math.min(H - .5, LEAN ? 9 : 15); let k = 0, last = -1;
    const pick = (L, r) => { let i = Math.floor(r * L.length) % L.length; if (L[i].id === last) i = (i + 1) % L.length; last = L[i].id; return L[i]; };
    for (const [lo, hi, step] of [[3.15, 6.2, LEAN ? 3.4 : 2.1], [6.1, 10.2, LEAN ? 5 : 2.9], [9.8, 15, 4.6]]) {
      if (top < lo + 1.2) break;
      for (let s = .9 + hash(x0, z0 + lo, 3) * 1.2; s < le - .7; s += step * (.62 + .8 * hash(x0 + s * 7.3, z0 + lo, 4))) {
        const W = at(s), r = hash(W[0] * 3.1, W[2] + lo, 11), r2 = hash(W[2] * 2.3, W[0] + lo, 12), r3 = hash(W[0] + k++, W[2], 13); let sg, w, gap = .22 + r3 * .5;
        if (r < .44) { sg = pick(TALL, r2); w = .75 + r3 * (lo > 6 ? 1.05 : .5); } else if (r < .82) { sg = pick(WIDE, r2); w = 2 + r3 * (lo > 6 ? 2.6 : 1.5); } else { sg = pick(SQ, r2); w = .8 + r3 * .6; }
        const h = w * sg.h / sg.w; if (lo + h > top) continue; const y = Math.min(top - h / 2, lo + h / 2 + r2 * Math.max(0, Math.min(hi, top) - lo - h)); if (!free(s, y, h, .75)) continue; used.push([s, y, h]); this.hang(sg, W, n, w, y, gap, r);
      }
      for (let s = 3 + hash(z0, x0 + lo, 5) * 3; s < le - 3; s += 7 + 5 * hash(x0 + s, z0, 6)) { const W = at(s), r = hash(W[0], W[2] + lo, 21), sg = pick(WIDE, r), w = Math.min(3.4 + hash(W[2], W[0], 22) * 2.8, 2 * Math.min(s, le - s) - .4), y = lo + (lo < 4 ? 2 : 1) + r * .9; if (w < 2 || y + w * .16 > top) continue; this.flat(sg, W, n, w, y, r); }
    }
  }
  build(u) {
    if (!this.n) return; const G = this.G, g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.P, 3); f('normal', this.N, 3); f('uv', this.U, 2); f('kd', this.K, 2); g.setIndex(this.I);
    const hi = !LEAN && G.q.view > 600, B = '/models/street/signs_', m = this.mat = new THREE.MeshStandardMaterial({ map: pic(B + (LEAN ? 'day_s.webp' : 'day.webp'), 0, LEAN ? 0 : 2048), emissiveMap: pic(B + (LEAN ? 'night_s.webp' : 'night.webp'), 0, LEAN || hi ? 0 : 2048), emissive: 0xffffff, roughness: .46, metalness: .18 });
    m.onBeforeCompile = s => { s.uniforms.uN = u.k; s.uniforms.uT = u.t;
      s.vertexShader = 'attribute vec2 kd; varying vec2 vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kd;');
      s.fragmentShader = 'varying vec2 vK; uniform float uN,uT;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif(vK.x<-1.5) diffuseColor.rgb=vec3(.88,.92,.96); else if(vK.x<-.5) diffuseColor.rgb=vec3(.04,.042,.048); else if(vK.x<.5) diffuseColor.rgb*=.48;')
        .replace('#include <emissivemap_fragment>', `{ vec3 e=texture2D(emissiveMap,vEmissiveMapUv).rgb; float bad=step(.91,fract(vK.y*37.)), fl=1.-bad*step(.55,sin(uT*31.)*sin(uT*7.3+vK.y*50.))*.78, l=max(e.r,max(e.g,e.b)); float core=pow(max(0.,l),1.35); vec3 c=max(vec3(0.),mix(vec3(dot(e,vec3(.3,.59,.11))),e,2.6)); c*=l/max(.02,max(c.r,max(c.g,c.b))); totalEmissiveRadiance=vK.x<.5?vec3(0.):c*(.22+1.25*core)*uN*fl; }`); };
    m.customProgramCacheKey = () => 'boards3'; delete this.P; const me = this.mesh = new THREE.Mesh(g, m); me.castShadow = !LEAN; me.receiveShadow = true; me.matrixAutoUpdate = false; me.frustumCulled = false; G.scene.add(me);
  }
}
