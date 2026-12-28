// The lake itself in summer: a moving surface, the bed seen through it, and the numbers everything floats on.
//  - near: a grid that follows the camera, fine at the middle, lifted by Gerstner waves (the same sum runs here on the processor)
//  - far: the lake outlines, flat, with the same waves drawn in the light only
//  - bed: the same grid pushed down by the depth, so a sinking car, legs and the bottom are really under the water
//  - ripples: a small wave-equation picture round the player (High and Mid), so wakes spread and bounce off the shore
// Where is land comes from a picture of the distance to the shore, made again as the player moves.
import * as THREE from 'three';
import { pip, boxOf } from './world.js';
import { HOLE_Y } from './ice.js';
import { SZ } from './season.js';
import { LEAN } from './lean.js';

export const LEVEL = .14;                 // the still surface, above the flat ground it hides
const G0 = 9.81, TAU = Math.PI * 2;
const WAVES = [ // wavelength m, height m, turned off the wind, start
  [9.1, .038, .05, 0], [5.9, .025, .62, 1.7], [3.8, .015, -.71, 4.1], [2.5, .011, .31, 2.3], [1.65, .0074, -1.17, 5.2], [1.1, .0046, 1.29, .9]];
const QS = .75;                            // how sharp the crests are
const WIND = [.92, .39];                   // the way the snow and the clouds go too
export const depthOf = s => s <= 0 ? 0 : Math.min(5, s < 2 ? s * .2 : .4 + (s - 2) * .354);
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- the shore ----------
// Every lake edge once. An edge two pieces of water share is not a shore.
export class Shore {
  constructor(lakes, roads) {
    this.lakes = lakes;
    const key = (x0, z0, x1, z1) => { const a = x0.toFixed(1) + ',' + z0.toFixed(1), b = x1.toFixed(1) + ',' + z1.toFixed(1); return a < b ? a + '|' + b : b + '|' + a; };
    const seen = new Map(), all = [];
    for (const a of lakes) for (let i = 0, p = a.p, n = p.length; i < n; i += 2) { const j = (i + 2) % n, e = [p[i], p[i + 1], p[j], p[j + 1]], k = key(...e); seen.set(k, (seen.get(k) || 0) + 1); all.push([k, e]); }
    this.edges = all.filter(([k]) => seen.get(k) === 1).map(q => q[1]);
    const C = this.C = 64, grid = this.grid = new Map();
    for (const e of this.edges) for (let i = Math.floor(Math.min(e[0], e[2]) / C); i <= Math.floor(Math.max(e[0], e[2]) / C); i++) for (let j = Math.floor(Math.min(e[1], e[3]) / C); j <= Math.floor(Math.max(e[1], e[3]) / C); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(e); }
    // roads that run over water (bridges, causeways): [ax, az, bx, bz, half width]
    this.roads = [];
    const B = lakes.map(boxOf);
    for (const e of roads) { if (e.c > 4) continue; const p = e.p; for (let i = 0; i + 3 < p.length; i += 2) {
      const x0 = Math.min(p[i], p[i + 2]), x1 = Math.max(p[i], p[i + 2]), z0 = Math.min(p[i + 1], p[i + 3]), z1 = Math.max(p[i + 1], p[i + 3]); if (!B.some(b => x1 >= b[0] && x0 <= b[2] && z1 >= b[1] && z0 <= b[3])) continue; // nowhere near water, as nearly all of them
      const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); let wet = 0; for (let s = 0; s <= l && !wet; s += 4) if (this.inside(p[i] + (p[i + 2] - p[i]) * s / (l || 1), p[i + 1] + (p[i + 3] - p[i + 1]) * s / (l || 1))) wet = 1; if (wet) this.roads.push([p[i], p[i + 1], p[i + 2], p[i + 3], e.w / 2 + .7]); } }
  }
  inside(x, z) { for (const a of this.lakes) { const b = boxOf(a); if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && pip(x, z, a.p)) return true; } return false; }
  // metres to the nearest shore within R, plus in the water, minus on land
  dist(x, z, R = 16) {
    const C = this.C; let best = R * R;
    for (let i = Math.floor((x - R) / C); i <= Math.floor((x + R) / C); i++) for (let j = Math.floor((z - R) / C); j <= Math.floor((z + R) / C); j++) {
      const L = this.grid.get(i + ',' + j); if (!L) continue;
      for (const e of L) { const d = segD2(x, z, e); if (d < best) best = d; }
    }
    return (this.inside(x, z) ? 1 : -1) * Math.sqrt(best);
  }
}
const segD2 = (x, z, e) => { const dx = e[2] - e[0], dz = e[3] - e[1], t = sat(((x - e[0]) * dx + (z - e[1]) * dz) / (dx * dx + dz * dz || 1)), ex = x - e[0] - dx * t, ez = z - e[1] - dz * t; return ex * ex + ez * ez; };

// The picture of the shore round the player. R = distance to shore (-8..16 m), G = shelter from the wind, B,A = current.
class Field {
  constructor(shore, size, cell) {
    this.shore = shore; this.size = size; this.cell = cell; this.x0 = this.z0 = 1e9; this.wet = false;
    this.data = new Uint8Array(size * size * 4); this.s = new Float32Array(size * size); this.in = new Uint8Array(size * size);
    const t = this.tex = new THREE.DataTexture(new Uint8Array(size * size * 4), size, size, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    this.win = new THREE.Vector4(0, 0, 1 / (size * cell), cell);
    this.job = null;
  }
  // called every frame: builds a new picture, a part at a time, when the player has moved on
  follow(x, z, now) {
    const half = this.size * this.cell / 2;
    if (!this.job && (Math.abs(x - this.x0 - half) > half * .22 || Math.abs(z - this.z0 - half) > half * .22)) this.job = this.build(Math.round((x - half) / 16) * 16, Math.round((z - half) / 16) * 16);
    // a jump across town already costs a long frame: start a few frames later (the far water is there meanwhile), then under a millisecond a frame
    if (this.job && (now || (this.late = (this.late || 0) + 1) > 6)) { const t = performance.now(); let r; do r = this.job.next(); while (!r.done && (now || performance.now() - t < .7)); if (r.done) { this.job = null; this.late = 0; } }
  }
  *build(x0, z0) {
    const { size: N, cell: c, s, shore } = this, inn = this.in, R = 16, x1 = x0 + N * c, z1 = z0 + N * c;
    const lakes = shore.lakes.filter(a => { const b = boxOf(a); return b[0] < x1 + R && b[2] > x0 - R && b[1] < z1 + R && b[3] > z0 - R; });
    if (!lakes.length) { this.data.fill(0); this.tex.image.data.fill(0); this.tex.needsUpdate = true; this.x0 = x0; this.z0 = z0; this.win.set(x0, z0, 1 / (N * c), c); this.wet = false; return; }
    inn.fill(0);
    for (const a of lakes) { const p = a.p, n = p.length; for (let j = 0; j < N; j++) { const z = z0 + (j + .5) * c, cut = []; for (let i = 0, k = n - 2; i < n; k = i, i += 2) if ((p[i + 1] > z) !== (p[k + 1] > z)) cut.push(p[i] + (z - p[i + 1]) * (p[k] - p[i]) / (p[k + 1] - p[i + 1])); cut.sort((u, v) => u - v); for (let q = 0; q + 1 < cut.length; q += 2) for (let i = Math.max(0, Math.ceil((cut[q] - x0) / c - .5)); i < N && x0 + (i + .5) * c < cut[q + 1]; i++) inn[j * N + i] = 1; } yield; }
    s.fill(R * R);
    const mark = (e, pad, road) => {
      const i0 = Math.max(0, Math.floor((Math.min(e[0], e[2]) - pad - x0) / c)), i1 = Math.min(N - 1, Math.floor((Math.max(e[0], e[2]) + pad - x0) / c));
      const j0 = Math.max(0, Math.floor((Math.min(e[1], e[3]) - pad - z0) / c)), j1 = Math.min(N - 1, Math.floor((Math.max(e[1], e[3]) + pad - z0) / c));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * N + i, d = segD2(x0 + (i + .5) * c, z0 + (j + .5) * c, e); if (!road) { if (d < s[q]) s[q] = d; } else if (inn[q] && d < (e[4] + 8) ** 2) { const m = Math.max(0, Math.sqrt(d) - e[4]); if (d < e[4] * e[4]) inn[q] = 0, s[q] = (e[4] - Math.sqrt(d)) ** 2; else if (m * m < s[q]) s[q] = m * m; } }
    };
    { let n = 0; for (const e of shore.edges) if (Math.max(e[0], e[2]) > x0 - R && Math.min(e[0], e[2]) < x1 + R && Math.max(e[1], e[3]) > z0 - R && Math.min(e[1], e[3]) < z1 + R) { mark(e, R, 0); if (++n % 6 === 0) yield; }
      for (const e of shore.roads) if (Math.max(e[0], e[2]) > x0 - R && Math.min(e[0], e[2]) < x1 + R && Math.max(e[1], e[3]) > z0 - R && Math.min(e[1], e[3]) < z1 + R) mark(e, e[4] + 8, 1); }
    for (let q = 0; q < N * N; q++) s[q] = (inn[q] ? 1 : -1) * Math.sqrt(s[q]);
    yield;
    // shelter: short of open water upwind it stays calm. current: the creek's way, turned along the banks
    const D = this.data, at = (i, j) => s[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))];
    let wet = false;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const q = j * N + i, v = s[q]; let lee = 1, fx = 0, fz = 0;
        if (v > 0) {
          wet = true;
          for (const u of [6, 12, 20]) lee = Math.min(lee, sat((at(i - Math.round(WIND[0] * u / c), j - Math.round(WIND[1] * u / c)) + 1) / 7));
          let gx = at(i + 2, j) - at(i - 2, j), gz = at(i, j + 2) - at(i, j - 2); const l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l;
          fx = -.30 + WIND[0] * .08; fz = -.06 + WIND[1] * .08;
          const near = 1 - smooth(2, 13, v), k = (fx * gx + fz * gz) * near; fx -= gx * k; fz -= gz * k;
          const sp = (.55 + .45 * smooth(0, 7, v)); fx *= sp; fz *= sp;
        }
        D[q * 4] = Math.max(0, Math.min(255, Math.round((v + 8) / 24 * 255))); D[q * 4 + 1] = Math.round((.45 + .55 * lee) * 255); D[q * 4 + 2] = Math.round(128 + fx * 127); D[q * 4 + 3] = Math.round(128 + fz * 127);
      }
      if (j % 8 === 7) yield;
    }
    this.tex.image.data.set(D); this.tex.needsUpdate = true; this.x0 = x0; this.z0 = z0; this.win.set(x0, z0, 1 / (N * c), c); this.wet = wet;
  }
  // the same numbers for the processor, bilinear. out = [shore, shelter, fx, fz]; null outside the picture
  at(x, z, out) {
    const N = this.size, u = (x - this.x0) / this.cell - .5, v = (z - this.z0) / this.cell - .5, i = Math.floor(u), j = Math.floor(v);
    if (!(i >= 0 && j >= 0 && i < N - 1 && j < N - 1)) return null;
    const D = this.tex.image.data, fu = u - i, fv = v - j, a = (j * N + i) * 4, b = a + 4, d = a + N * 4, e = d + 4;
    for (let k = 0; k < 4; k++) out[k] = ((D[a + k] * (1 - fu) + D[b + k] * fu) * (1 - fv) + (D[d + k] * (1 - fu) + D[e + k] * fu) * fv) / 255;
    out[0] = out[0] * 24 - 8; out[2] = out[2] * 2 - 1.0039; out[3] = out[3] * 2 - 1.0039;
    return out;
  }
}

// ---------- pictures made once ----------
// slopes of a small choppy patch (RG), lacy foam (B), soft blotches (A); it repeats without a seam
function detailTex() {
  const N = 256, d = new Uint8Array(N * N * 4), rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const W = Array.from({ length: 36 }, () => { const a = rnd() * TAU, f = 3 + rnd() * rnd() * 22; const kx = Math.round(Math.cos(a) * f), kz = Math.round(Math.sin(a) * f); return [kx, kz, rnd() * TAU, 1 / Math.pow(Math.hypot(kx, kz) || 1, 1.35)]; });
  const P = 14, pts = Array.from({ length: P * P }, () => [rnd(), rnd()]), blob = Array.from({ length: 64 }, rnd);
  const gx = new Float32Array(N * N), gz = new Float32Array(N * N); let m = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let sx = 0, sz = 0; for (const [kx, kz, ph, a] of W) { const c = Math.cos(TAU * (kx * i + kz * j) / N + ph) * a * TAU; sx += c * kx; sz += c * kz; } const q = j * N + i; gx[q] = sx; gz[q] = sz; m = Math.max(m, Math.abs(sx), Math.abs(sz)); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const q = j * N + i, x = i / N * P, z = j / N * P; let f1 = 9, f2 = 9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ci = Math.floor(x) + a, cj = Math.floor(z) + b, p = pts[((cj + P) % P) * P + (ci + P) % P], r = Math.hypot(ci + p[0] - x, cj + p[1] - z); if (r < f1) { f2 = f1; f1 = r; } else if (r < f2) f2 = r; }
    const bx = i / 32, bz = j / 32, bi = Math.floor(bx), bj = Math.floor(bz), u = bx - bi, v = bz - bj, B = (a, b) => blob[((b) % 8) * 8 + (a % 8)], uu = u * u * (3 - 2 * u), vv = v * v * (3 - 2 * v);
    d[q * 4] = 128 + gx[q] / m * 127; d[q * 4 + 1] = 128 + gz[q] / m * 127; d[q * 4 + 2] = 255 * sat(1 - (f2 - f1) * 1.7);
    d[q * 4 + 3] = 255 * ((B(bi, bj) * (1 - uu) + B(bi + 1, bj) * uu) * (1 - vv) + (B(bi, bj + 1) * (1 - uu) + B(bi + 1, bj + 1) * uu) * vv);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// a square grid, fine in the middle and coarser to the rim (no seams between levels, because there are none)
function gridGeo(n, fine, R) {
  const at = new Float32Array(n + 1), gap = new Float32Array(n + 1), a = fine * n / 2, b = R - a;
  for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, m = Math.abs(u); at[i] = Math.sign(u) * (a * m + b * m * m * m); gap[i] = (a + 3 * b * m * m) * 2 / n; }
  const pos = new Float32Array((n + 1) * (n + 1) * 3), idx = new (n > 250 ? Uint32Array : Uint16Array)(n * n * 6);
  for (let j = 0, q = 0; j <= n; j++) for (let i = 0; i <= n; i++, q++) { pos[q * 3] = at[i]; pos[q * 3 + 1] = Math.max(gap[i], gap[j]); pos[q * 3 + 2] = at[j]; }
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i; idx.set([q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2], o); o += 6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const N = new Int8Array(pos.length); for (let i = 1; i < N.length; i += 3) N[i] = 127; g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
  return g;
}

// ---------- shaders ----------
const COMMON = `
uniform vec4 uWA[6]; uniform float uPh[6]; uniform float uAmp; uniform vec2 uGust; uniform sampler2D tSdf, tRip; uniform vec4 uWin, uRip; uniform vec3 uCentre;
float gustAt(vec2 p){ vec2 q=p-uGust; return .5+.5*sin(q.x*.071+sin(q.y*.053)*2.1)*sin(q.y*.083+sin(q.x*.047)*1.7); }
// shore distance, shelter, current
vec4 field(vec2 p){ vec2 u=(p-uWin.xy)*uWin.z; if(u.x<.004||u.y<.004||u.x>.996||u.y>.996) return vec4(16.,1.,-.3,-.06); vec4 t=texture2D(tSdf,u); return vec4(t.r*24.-8., t.g, t.b*2.-1.0039, t.a*2.-1.0039); }
float ampAt(vec2 p, vec4 f){ return uAmp*(.55+.9*gustAt(p))*smoothstep(-.3,2.6,f.x)*f.y; }
vec3 ripple(vec2 p){ if(uRip.w<.5) return vec3(0.); vec2 u=(p-uRip.xy)*uRip.z; if(u.x<.01||u.y<.01||u.x>.99||u.y>.99) return vec3(0.); float k=smoothstep(0.,.06,min(min(u.x,u.y),min(1.-u.x,1.-u.y))); return texture2D(tRip,u).rgb*k; }
`;
const NEAR_V = `
uniform float uR; varying vec3 vW3; varying vec2 vP;
${COMMON}
void waves(vec2 p, float gap, float amp, out vec3 d){
  d=vec3(0.);
  for(int i=0;i<6;i++){ vec4 w=uWA[i]; float len=6.2832/w.z, see=smoothstep(gap*2.,gap*4.,len), ph=w.z*dot(w.xy,p)+uPh[i], a=w.w*amp*see; d.xz+=w.xy*(${QS}*a*cos(ph)); d.y+=a*sin(ph); }
}`;
const NEAR_BEGIN = `
vec2 wp=position.xz+uCentre.xy; float gap=position.y;
vec4 fl=field(wp); float rim=1.-smoothstep(.72,.97,max(abs(position.x),abs(position.z))/uR);
vec3 wd; waves(wp,gap,ampAt(wp,fl)*rim,wd);
vec3 transformed=vec3(wp.x+wd.x, ${LEVEL.toFixed(3)}+wd.y+ripple(wp).x*rim, wp.y+wd.z);
transformed.y=max(transformed.y,.035);
vW3=transformed; vP=wp;`;

const SURF_F = `
uniform float uT, uR, uRain, uRefl, uFar, uUnder, uClear; uniform sampler2D tN; uniform vec4 uRoad[8]; uniform float uRoadW[8]; uniform vec3 uSkyC; uniform vec2 uFlowOff; uniform vec4 uSee[3];
varying vec3 vW3; varying vec2 vP;
${COMMON}
vec2 ringN(vec2 p,float t){ vec2 c=floor(p), f=fract(p)-.5; float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453), k=t+h*7., n=floor(k), a=k-n; vec2 o=(vec2(fract(h*13.7+n*.37),fract(h*29.3+n*.71))-.5)*.56, d=f-o; float l=length(d)+1e-4, w=(l-a*.4)*34.; return d/l*sin(w)*exp(-w*w*.09)*(1.-a)*(1.-a); }
float wFoam, wBody, wDepth, wRough, wFace; vec3 wN;
void surface(){
  vec2 p=vP;
  for(int i=0;i<8;i++){ if(uRoadW[i]<=0.) break; vec2 a=uRoad[i].xy, b=uRoad[i].zw-a, q=vW3.xz-a; if(length(q-b*clamp(dot(q,b)/max(dot(b,b),1e-4),0.,1.))<uRoadW[i]) discard; }
  vec4 fl=field(p);
  #ifdef LAKE_FAR
  if(max(abs(vW3.x-uCentre.x),abs(vW3.z-uCentre.y))<uR*uCentre.z) discard;
  #endif
  float dist=length(cameraPosition-vW3);
  vec4 big=texture2D(tN,p*.021+uT*vec2(.006,.003)), mid=texture2D(tN,p*.13-uT*vec2(.011,.007));
  // the waterline wanders, and laps up and back
  float s=fl.x+(mid.a-.5)*.45+(big.a-.5)*.4+sin(uT*1.1+big.a*9.)*.1-.05;
  #ifndef LAKE_FAR
  // Low draws no bed: there the last film runs on to the sand, or the flat paint of the ground shows between them
  if(s<0.){ if(uClear>.5||fl.x<-.25) discard; s=-s; }
  #endif
  float gust=gustAt(p), amp=ampAt(p,fl);
  vec2 px=fwidth(vW3.xz); float foot=max(px.x,px.y);
  vec3 n=vec3(0.,1.,0.); float lost=0., crest=0.;
  for(int i=0;i<6;i++){ vec4 w=uWA[i]; float len=6.2832/w.z, see=1.-smoothstep(len*.12,len*.45,foot), ph=w.z*dot(w.xy,p)+uPh[i], ka=w.w*amp*w.z, c=cos(ph), sn=sin(ph); n.xz-=w.xy*(ka*c*see); n.y-=${QS}*ka*sn*see; lost+=(1.-see)*ka; crest+=w.w*amp*sn; }
  // small ripples carried by the current: two copies, each drifts a while and starts again as the other takes over
  float near=1.-smoothstep(25.,140.,dist);
  vec2 flow=fl.zw*1.5;
  float t0=fract(uT*.33), t1=fract(uT*.33+.5), k0=1.-abs(t0*2.-1.), k1=1.-k0;
  vec2 q=p-uFlowOff;
  vec2 d0=texture2D(tN,q*.37-flow*t0*1.1).rg+texture2D(tN,q*.37-flow*t1*1.1+.5).rg-1.;
  mat2 turn=mat2(.799,.602,-.602,.799);
  vec2 d1=(texture2D(tN,turn*(q-flow*t0*3.)*.93+vec2(.31,.77)).gr-.5)*k0+(texture2D(tN,turn*(q-flow*t1*3.)*.93+vec2(.11,.23)).gr-.5)*k1;
  vec2 d2=texture2D(tN,vec2(q.y,-q.x)*.071+uT*vec2(.019,.012)).rg-.5;
  float chop=(.7+1.0*smoothstep(.35,.85,gust))*(.6+min(uAmp,1.3)*.6)*mix(.5,1.,smoothstep(0.,3.,fl.x))*(.6+.4*fl.y);
  vec2 d3=texture2D(tN,turn*(turn*q)*2.6+uT*vec2(.07,-.05)).gr-.5;
  n.xz-=(d0*.22+d1*.24*near+d2*.13+d3*.15*near*near)*chop;
  // wakes and splashes
  vec3 rp=ripple(p);
  if(uRip.w>.5){ float e=1./uRip.z/256.; vec2 g=vec2(ripple(p+vec2(e,0.)).x-ripple(p-vec2(e,0.)).x, ripple(p+vec2(0.,e)).x-ripple(p-vec2(0.,e)).x)/(2.*e); n.xz-=g*1.25; }
  if(uRain>.02 && dist<40.) n.xz+=(ringN(p*1.9,uT*1.8)+ringN(p*2.7+19.,uT*2.1))*.35*min(1.,uRain*1.5)*(1.-smoothstep(14.,40.,dist));
  // rough water never mirrors the horizon itself: the faces we see lean our way and show the bluer sky above it
  vec3 Ve=normalize(cameraPosition-vW3); wFace=dot(n.xz,Ve.xz/max(length(Ve.xz),1e-4))*(1.-smoothstep(60.,260.,dist)); n.xz+=Ve.xz/max(length(Ve.xz),1e-4)*.17*(1.-smoothstep(.04,.34,Ve.y))*step(0.,Ve.y);
  wN=normalize(n);
  wRough=.035+lost*.9+(1.-near)*.10+smoothstep(.55,.9,gust)*.06*uAmp+foot*.02;
  // foam: lines that roll in to the bank, the edge itself, breaking crests in a wind, and what wakes leave
  vec2 warp=mid.rg-.5;
  float lace=texture2D(tN,q*.83+warp*.35+fl.zw*uT*.1).b*.55+texture2D(tN,q*2.3+warp*.9-uT*vec2(.02,.015)).b*.45;
  float roll=fract(s*.42+uT*.19+big.a*1.3), torn=smoothstep(.42,.72,texture2D(tN,p*.19+uT*vec2(.013,-.009)).a);
  float shore=smoothstep(.74,.94,roll)*(1.-smoothstep(.95,1.,roll))*(1.-smoothstep(.5,3.2,s))*torn*.8+(1.-smoothstep(.02,.34,s+(lace-.5)*.3))*(.45+.55*torn);
  float cap=smoothstep(.052,.085,crest)*smoothstep(.6,.95,uAmp)*smoothstep(.4,.7,mid.a);
  wFoam=clamp(shore*smoothstep(.40,.92,lace+mid.a*.25)*.85+cap*smoothstep(.45,.75,lace)+rp.z*smoothstep(.3,.75,lace+rp.z*.35),0.,1.);
  #ifdef LAKE_FAR
  wFoam*=0.;
  #endif
  wDepth=s<2.?max(s,0.)*.2:min(5.,.4+(s-2.)*.354);
}
`;

// Fills in the standard material: its own lighting does the sky's mirror image, the sun's glitter and the lamps.
function surfMaterial(U, far) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .06, metalness: 0, side: THREE.DoubleSide });
  // the water lays over what is under it (bed, a sinking car); the alpha left behind tells the mirror pass "this is wet"
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.ConstantAlphaFactor; m.blendAlpha = .30;
  if (far) m.defines = { ...m.defines, LAKE_FAR: '' };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = far ? 'varying vec3 vW3; varying vec2 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW3=position; vP=position.xz;')
      : NEAR_V + '\n' + sh.vertexShader.replace('#include <begin_vertex>', NEAR_BEGIN);
    sh.fragmentShader = SURF_F + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        surface();
        float shallow=1.-smoothstep(.2,2.6,wDepth);
        vec3 deep=mix(vec3(.008,.045,.058),vec3(.030,.095,.072),shallow);
        #ifdef LAKE_FAR
        deep=vec3(.008,.046,.060);
        #endif
        diffuseColor.rgb=mix(mix(deep,vec3(.13,.115,.07),shallow*shallow*(1.-uClear)),vec3(.46,.50,.50),wFoam);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(clamp(wRough,.03,.45),.75,wFoam);')
      .replace('#include <normal_fragment_begin>', 'float faceDirection=(gl_FrontFacing||uUnder<.5)?1.:-1.; vec3 normal=normalize((viewMatrix*vec4(wN*faceDirection,0.)).xyz); vec3 nonPerturbedNormal=normal;')
      .replace('#include <normal_fragment_maps>', '')
      .replace('#include <opaque_fragment>', `
        vec3 V=normalize(cameraPosition-vW3); float cv=clamp(dot(V,wN),0.,1.);
        float F=.022+.978*pow(1.-max(cv,.04),5.);
        float path=wDepth/max(.28,abs(V.y));
        float body=mix(1.,1.-exp(-path*.55),uClear);
        #ifdef LAKE_FAR
        body=1.;
        #endif
        body=max(body, smoothstep(26.,46.,length(cameraPosition-vW3)));
        body=max(body,wFoam*.9);
        // a body or a car in the water: the bed behind it is deep, the body is not. How deep it is at this pixel comes from the
        // eye's ray and the upright plane through its middle (q.w metres nearer, for a long car): clear at the surface, dark green below
        // the swimmer (0) comes last and has the last word: beside a car the legs are as deep as they are
        float bed0=body; for(int i=2;i>=0;i--){ vec4 q=uSee[i]; if(q.z>0.){
          vec2 D=-V.xz, to=q.xy-vW3.xz; float t=dot(to,D)/max(dot(D,D),.02), side=length(to-D*t);
          float under=max(.05,(t-q.w)*abs(V.y)), way=under/sqrt(1.-(1.-V.y*V.y)*.565);   // the ray bends down as it enters
          float m=(1.-smoothstep(q.z*.55,q.z,side))*smoothstep(-q.z,-q.z*.6,t)*(1.-wFoam)*mix(.6,1.,uClear);
          body=mix(body,min(bed0,1.-exp(-way*2.7)),m); } }
        float edge=clamp(smoothstep(0.,.42,wDepth)+wFoam+(1.-uClear),0.,1.);   // no bed drawn (phones): nothing lies behind the water, so it is solid to the line
        #ifdef LAKE_FAR
        edge=1.;
        #endif
        // the sky at a grazing angle is what makes water read as water: the material's own mirror term, lifted
        // wave faces turned to the eye show the deep, faces turned away the bright low sky: what draws the waves
        vec3 spec=reflectedLight.indirectSpecular*uRefl*vec3(.56,.70,.82)*clamp(1.-wFace*2.2,.5,1.5)+min(reflectedLight.directSpecular*1.3,vec3(4.));
        vec3 diff=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*(1.-F*(1.-wFoam));
        float al=(F+(1.-F)*body)*edge;
        gl_FragColor=vec4(diff*body+spec*edge, al);
        if(!gl_FrontFacing&&uUnder>.5){ // from below: the sky shows in a round window overhead, outside it the water mirrors the deep
          float c=clamp(dot(V,-wN),0.,1.), win=smoothstep(.60,.72,c);
          gl_FragColor=vec4(mix(vec3(.008,.045,.05), uSkyC*(.75+.5*pow(c,6.)), win)+spec*.2, 1.);
        }`)
      .replace('#include <fog_fragment>', `
        // the game's own haze (sky.js), on the colour before it is weighed by the alpha, so far water matches the land
        float al0=max(gl_FragColor.a,.02); gl_FragColor.rgb/=al0;
        #include <fog_fragment>
        gl_FragColor.rgb*=al0;`);
  };
  m.customProgramCacheKey = () => 'lake-surf-1' + (far ? 'f' : 'n');
  return m;
}

function bedMaterial(U) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `uniform float uR; varying vec3 vW3; varying vec2 vP; uniform sampler2D tN;\n${COMMON}` + sh.vertexShader.replace('#include <begin_vertex>', `
      vec2 wp=position.xz+uCentre.xy; vec4 fl=field(wp); float s=fl.x;
      float dp=s<2.?max(s,0.)*.2:min(5.,.4+(s-2.)*.354);
      float bump=(texture2D(tN,wp*.045).a-.5)*.5+(texture2D(tN,wp*.19).a-.5)*.18;
      vec3 transformed=vec3(wp.x, .02-dp*.82+bump*smoothstep(.2,1.5,dp), wp.y);
      vW3=transformed; vP=wp;`);
    sh.fragmentShader = `varying vec3 vW3; varying vec2 vP; uniform sampler2D tN; uniform float uT, uSun, uUnder;\n${COMMON}` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 fl=field(vP); if(fl.x<-.55) discard;
        float dp=max(0.,.02-vW3.y)/.82;
        // the surface's waves bend what is seen through them
        vec2 bend=vec2(0.);
        for(int i=0;i<4;i++){ vec4 w=uWA[i]; bend+=w.xy*cos(w.z*dot(w.xy,vP)+uPh[i])*w.w*w.z; }
        bend+=(texture2D(tN,vP*.29+uT*vec2(.05,.03)).rg-.5)*.45;
        vec2 bp=vP+bend*min(dp,2.5)*.35*(1.-uUnder);
        vec4 a=texture2D(tN,bp*.9), b=texture2D(tN,bp*.23+.37), c=texture2D(tN,bp*.047+.11), st=texture2D(tN,bp*.41+.61);
        vec3 sand=mix(vec3(.20,.165,.095),vec3(.36,.30,.185),b.a)*(.82+.36*a.a);
        float ripl=sin((bp.x*.92+bp.y*.39)*17.+b.a*9.)*.5+.5; sand*=.9+.18*ripl*(1.-smoothstep(.5,2.,dp));
        // stones: round, lit on one side, dark under
        float stone=smoothstep(.62,.35,st.b)*smoothstep(.50,.66,c.a);
        sand=mix(sand,mix(vec3(.075,.07,.062),vec3(.27,.25,.21),a.a)*(1.+(st.r-.5)*.9),stone);
        float weed=smoothstep(.56,.72,texture2D(tN,bp*.071+.7).a+(a.b-.5)*.25)*smoothstep(.35,1.2,dp);
        sand=mix(sand,mix(vec3(.022,.052,.016),vec3(.075,.12,.030),a.a)*(.7+.6*texture2D(tN,bp*vec2(2.2,.7)+sin(uT*.7+b.a*5.)*.03).b),weed);
        sand=mix(sand,vec3(.055,.052,.035),smoothstep(1.8,4.2,dp)*.8);
        sand*=mix(.48,1.,smoothstep(0.,.5,dp));
        // the water keeps the red first
        sand*=exp(-vec3(.52,.19,.23)*dp*1.15);
        float ca=texture2D(tN,bp*.31+uT*vec2(.031,.017)+bend*.04).b, cb=texture2D(tN,bp*.37-uT*vec2(.023,.029)).b;
        float caus=pow(clamp(1.-abs(ca-cb)*1.6,0.,1.),7.)*exp(-dp*.55)*smoothstep(.03,.4,dp)*uSun;
        diffuseColor.rgb=sand*(1.+caus*1.6);`);
  };
  m.customProgramCacheKey = () => 'lake-bed-1';
  return m;
}

// ---------- ripples ----------
// height now, height a step ago, foam. A step spreads each height to its neighbours; land sends it back.
class Ripples {
  constructor(r, U, size = 256, span = 38.4) {
    this.r = r; this.size = size; this.span = span; this.cell = span / size; this.acc = 0; this.q = [];
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.a = new THREE.WebGLRenderTarget(size, size, o); this.b = new THREE.WebGLRenderTarget(size, size, o);
    this.x0 = this.z0 = 0; this.U = U;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, uShift: { value: new THREE.Vector2() }, uImp: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uN: { value: 0 }, uOrg: { value: new THREE.Vector3() }, tSdf: U.tSdf, uWin: U.uWin, uRainK: { value: 0 }, uSeed: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D t, tSdf; uniform vec2 uShift; uniform vec4 uImp[16]; uniform int uN; uniform vec3 uOrg; uniform vec4 uWin; uniform float uRainK, uSeed;
        float land(vec2 w){ vec2 u=(w-uWin.xy)*uWin.z; return step(texture2D(tSdf,u).r*24.-8.,0.); }
        void main(){
          float px=1./${size}.0; vec2 u=v+uShift, w=uOrg.xy+v*uOrg.z;
          if(land(w)>.5){ gl_FragColor=vec4(0.); return; }
          vec4 c=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec4(0.):texture2D(t,u);
          float sum=0., fs=0.;
          vec2 o[4]; o[0]=vec2(px,0.); o[1]=vec2(-px,0.); o[2]=vec2(0.,px); o[3]=vec2(0.,-px);
          for(int i=0;i<4;i++){ vec4 n=texture2D(t,clamp(u+o[i],0.,1.)); sum+=mix(n.r,c.r,land(w+o[i]*uOrg.z)); fs+=n.b; }
          float h=(sum*.5-c.g)*.986;
          h=mix(h,(sum*.25),.012);
          float foam=mix(c.b,fs*.25,.08)*.988;
          for(int i=0;i<16;i++){ if(i>=uN) break; vec4 m=uImp[i]; float d=length(w-m.xy)/m.z; if(d<1.){ float k=cos(d*1.5708); h+=m.w*k*k; foam+=abs(m.w)*k*2.2; } }
          if(uRainK>0.){ vec2 cl=floor(v*${size}.0); float r=fract(sin(dot(cl,vec2(12.9898,78.233))+uSeed)*43758.5453); if(r<uRainK*.00035) h-=.022; }
          float edge=smoothstep(0.,.05,min(min(v.x,v.y),min(1.-v.x,1.-v.y)));
          gl_FragColor=vec4(clamp(h,-.12,.12)*edge, c.r*edge, clamp(foam,0.,1.)*edge, 1.);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.tri.frustumCulled = false; this.scene.add(this.tri);
    const keep = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(); r.setClearColor(0x000000, 0);
    for (const t of [this.a, this.b]) { r.setRenderTarget(t); r.clear(); } r.setClearColor(col, al); r.setRenderTarget(this.a); r.render(this.scene, this.cam); r.setRenderTarget(keep);
  }
  // a push on the water: where, how wide, how far down (metres)
  drop(x, z, rad, amp) { if (this.q.length < 48) this.q.push(x, z, Math.max(rad, this.cell * 1.6), amp); }
  step(dt, x, z, rain) {
    this.acc = Math.min(this.acc + dt, 3 / 50);
    const r = this.r, keep = r.getRenderTarget(), u = this.mat.uniforms, c = this.cell;
    while (this.acc >= 1 / 50) {
      this.acc -= 1 / 50;
      const nx = Math.round((x - this.span / 2) / c) * c, nz = Math.round((z - this.span / 2) / c) * c;
      u.uShift.value.set((nx - this.x0) / this.span, (nz - this.z0) / this.span); this.x0 = nx; this.z0 = nz;
      const n = Math.min(16, this.q.length / 4); for (let i = 0; i < n; i++) u.uImp.value[i].fromArray(this.q, i * 4); this.q.splice(0, n * 4);
      u.uN.value = n; u.uOrg.value.set(nx, nz, this.span); u.t.value = this.a.texture; u.uRainK.value = rain; u.uSeed.value = (u.uSeed.value + 17.31) % 1000;
      r.setRenderTarget(this.b); r.render(this.scene, this.cam);
      const t = this.a; this.a = this.b; this.b = t;
    }
    r.setRenderTarget(keep);
    this.U.tRip.value = this.a.texture; this.U.uRip.value.set(this.x0, this.z0, 1 / this.span, 1);
  }
}

// ---------- the lake ----------
export class Lake {
  constructor(G) {
    this.G = G; this.t = 0; this.amp = .7; this.seen = false; this._f = [0, 1, 0, 0]; this._s = { y: LEVEL, nx: 0, nz: 0, fx: 0, fz: 0, s: -16, depth: 0 };
    const thin = this.thin = G.thin || LEAN;
    this.shore = new Shore(G.ices || [], G.M?.edges || []);
    this.field = new Field(this.shore, thin ? 160 : 256, thin ? 1.25 : 1);
    const R = this.R = thin ? 48 : 64, n = thin ? 84 : 150, fine = this.fine = thin ? .8 : .34;
    const U = this.U = {
      uWA: { value: WAVES.map(w => new THREE.Vector4(Math.cos(Math.atan2(WIND[1], WIND[0]) + w[2]), Math.sin(Math.atan2(WIND[1], WIND[0]) + w[2]), TAU / w[0], w[1])) },
      uPh: { value: WAVES.map(w => w[3]) }, uAmp: { value: .7 }, uGust: { value: new THREE.Vector2() }, uFlowOff: { value: new THREE.Vector2() },
      tSdf: { value: this.field.tex }, uWin: { value: this.field.win }, tRip: { value: null }, uRip: { value: new THREE.Vector4(0, 0, 1, 0) }, uCentre: { value: new THREE.Vector3(0, 0, 1) },
      tN: { value: detailTex() }, uR: { value: R }, uT: { value: 0 }, uRain: { value: 0 }, uRefl: { value: 1.5 }, uUnder: { value: 0 }, uClear: { value: thin ? 0 : 1 }, uSun: { value: 1 }, uFar: { value: 0 },
      uSkyC: { value: new THREE.Color('#6f95c4') }, uSee: { value: Array.from({ length: 3 }, () => new THREE.Vector4()) }, uRoad: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uRoadW: { value: new Array(8).fill(0) },
    };
    const geo = gridGeo(n, fine, R);
    this.group = new THREE.Group(); this.group.name = 'lake';
    const near = this.near = new THREE.Mesh(geo, surfMaterial(U, false)); near.name = 'lake-near'; near.renderOrder = 4; near.frustumCulled = false; near.receiveShadow = true;
    const bed = this.bed = new THREE.Mesh(thin ? gridGeo(56, 1.3, R) : gridGeo(96, .5, R * .8), bedMaterial(U)); bed.name = 'lake-bed'; bed.renderOrder = 3; bed.frustumCulled = false; bed.receiveShadow = true;
    this.group.add(bed, near);
    // the far water: each outline, flat
    const farMat = surfMaterial(U, true); this.far = [];
    for (const a of G.ices || []) {
      const c = []; for (let i = 0; i < a.p.length; i += 2) c.push(new THREE.Vector2(a.p[i], a.p[i + 1]));
      let tri; try { tri = THREE.ShapeUtils.triangulateShape(c, []); } catch { continue; }
      const pos = new Float32Array(c.length * 3), nor = new Float32Array(c.length * 3), idx = [];
      c.forEach((q, i) => { pos[i * 3] = q.x; pos[i * 3 + 1] = LEVEL; pos[i * 3 + 2] = q.y; nor[i * 3 + 1] = 1; });
      // every triangle faces up, whichever way the outline was drawn
      for (const f of tri) { const [A, B, C] = f.map(i => c[i]), down = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0; idx.push(f[0], f[down ? 2 : 1], f[down ? 1 : 2]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, farMat); m.name = 'lake-far'; m.renderOrder = 4; m.receiveShadow = false; m.matrixAutoUpdate = false; m.userData.box = boxOf(a); this.far.push(m); this.group.add(m);
    }
    G.scene.add(this.group);
    if (!thin && G.r && this.far.length) { try { this.rip = new Ripples(G.r, U); U.tRip.value = this.rip.a.texture; } catch (e) { console.warn('ripples off', e); } }
    this.group.visible = false;
    this._roadT = 0;
  }

  // metres of water at a place; 0 on land, on a bridge and when frozen
  depth(x, z) {
    if (SZ.sno.value > .5) return this.ice ? this.ice.depth(x, z) : 0; // ice, but for a hole in it
    const s = this.shore.dist(x, z, 16);
    if (s <= 0) return 0;
    for (const e of this.shore.roads) if (segD2(x, z, e) < (e[4] - .7) ** 2) return 0;
    return depthOf(s);
  }

  push(x, z, rad, amp) { this.rip?.drop(x, z, rad, amp); }

  _raw(x, z, out) {
    const f = this.field.at(x, z, this._f);
    if (f) return f;
    out[0] = this.shore.dist(x, z, 16); out[1] = 1; out[2] = -.3; out[3] = -.06; return out;
  }

  // the surface at a place, as drawn: height, slope, current, distance to the shore
  sample(x, z, out = this._s) {
    if (SZ.sno.value > .5) { out.y = HOLE_Y; out.nx = out.nz = out.fx = out.fz = 0; out.s = 16; out.depth = this.ice?.depth(x, z) || 0; return out; }
    const f = this._raw(x, z, this._f), s = f[0], U = this.U, W = U.uWA.value, ph = U.uPh.value, g = U.uGust.value;
    const qx = x - g.x, qz = z - g.y, gust = .5 + .5 * Math.sin(qx * .071 + Math.sin(qz * .053) * 2.1) * Math.sin(qz * .083 + Math.sin(qx * .047) * 1.7);
    const amp = U.uAmp.value * (.55 + .9 * gust) * smooth(-.3, 2.6, s) * f[1];
    let px = x, pz = z, h = 0, nx = 0, nz = 0, ny = 1;
    for (let it = 0; it < 3; it++) { let dx = 0, dz = 0; for (let i = 0; i < 6; i++) { const w = W[i], c = Math.cos(w.z * (w.x * px + w.y * pz) + ph[i]) * QS * w.w * amp; dx += w.x * c; dz += w.y * c; } px = x - dx; pz = z - dz; }
    for (let i = 0; i < 6; i++) { const w = W[i], a = w.z * (w.x * px + w.y * pz) + ph[i], sn = Math.sin(a), c = Math.cos(a), ka = w.w * amp * w.z; h += w.w * amp * sn; nx -= w.x * ka * c; nz -= w.y * ka * c; ny -= QS * ka * sn; }
    out.y = LEVEL + h; out.nx = nx / ny; out.nz = nz / ny; out.fx = f[2]; out.fz = f[3]; out.s = s; out.depth = depthOf(s);
    return out;
  }

  update(dt) {
    const G = this.G, U = this.U, on = SZ.sno.value <= .5 && !G.inside && this.far.length > 0;
    const sky = G.sky, w = sky?.w;
    this.t += dt;
    const wind = w?.wind ?? .25, k = Math.min(2.5, .55 + 2.2 * wind ** 1.5);   // flat on a still day, 20 cm and more in a wind
    this.amp += (k - this.amp) * Math.min(1, dt * .5); U.uAmp.value = this.amp;
    for (let i = 0; i < 6; i++) { const W = WAVES[i], om = Math.sqrt(G0 * TAU / W[0]); U.uPh.value[i] = ((W[3] - om * this.t * .92) % TAU + TAU) % TAU; }
    U.uGust.value.set((this.t * WIND[0] * (1.5 + wind * 4)) % 4000, (this.t * WIND[1] * (1.5 + wind * 4)) % 4000);
    U.uFlowOff.value.set((this.t * -.22) % 200, (this.t * -.045) % 200);
    U.uT.value = this.t % 3600; U.uRain.value = w?.rain ?? 0;
    if (!on) { this.group.visible = false; this.seen = this.under = false; const lid = G.city?.ground?.mat; if (lid) lid.visible = true; return; }
    const cam = G.cam.position, fx = G.focus?.x ?? cam.x, fz = G.focus?.z ?? cam.z;
    // where the grid sits: a little ahead of the camera, never far from the player
    const e = G.cam.matrixWorld.elements; let dx = -e[8], dz = -e[10]; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    const far = Math.hypot(cam.x - fx, cam.z - fz) > 90, ox = far ? fx : cam.x, oz = far ? fz : cam.z;
    this.field.follow(ox, oz, this.field.x0 > 1e8);
    const step = this.fine, cx = Math.round((ox + dx * this.R * .25) / step) * step, cz = Math.round((oz + dz * this.R * .25) / step) * step;
    const F = this.field, wet = F.wet;
    U.uCentre.value.set(cx, cz, wet ? 1 : 0);
    let any = wet;
    for (const m of this.far) { const b = m.userData.box, d = Math.hypot(Math.max(b[0] - cam.x, 0, cam.x - b[2]), Math.max(b[1] - cam.z, 0, cam.z - b[3])); m.visible = d < 1600; any ||= m.visible; }
    this.group.visible = any; this.seen = any && (wet || this.far.some(m => m.visible && Math.hypot((m.userData.box[0] + m.userData.box[2]) / 2 - cam.x, (m.userData.box[1] + m.userData.box[3]) / 2 - cam.z) < 500));
    this.near.visible = wet;
    this.under = cam.y < LEVEL + .02 && this.depth(cam.x, cam.z) > 0 && cam.y < this.sample(cam.x, cam.z).y;
    U.uUnder.value = this.under ? 1 : 0;
    // under the water the flat ground is a lid over the eye: it is not drawn then
    const lid = G.city?.ground?.mat; if (lid) lid.visible = !this.under;
    // Low draws the water solid from above, so the bed is only needed once the eye is under it
    this.bed.visible = wet && (!this.thin || this.under);
    U.uClear.value = this.thin ? (this.under ? 1 : 0) : 1;
    // bridges near by, cut out of the water
    if ((this._roadT -= dt) < 0) {
      this._roadT = .5;
      const L = this.shore.roads.map(r => [segD2(cam.x, cam.z, r), r]).sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < 8; i++) { const r = L[i]?.[1]; if (r && L[i][0] < 700 * 700) { U.uRoad.value[i].set(r[0], r[1], r[2], r[3]); U.uRoadW.value[i] = r[4] - .5; } else U.uRoadW.value[i] = 0; }
    }
    if (sky) { U.uSkyC.value.copy(sky.horizon?.isColor ? sky.horizon : G.scene.fog.color).multiplyScalar(1.1); U.uSun.value = sat((sky.sunDir.y - .02) * 3) * sat(1.2 - (w?.cloud ?? .3)); U.uRefl.value = 1.15 / Math.max(.35, G.scene.environmentIntensity || 1); }
    if (this.rip && wet && this.near.visible && Math.abs(F.at(fx, fz, this._f)?.[0] ?? 16) < 40) this.rip.step(dt, fx, fz, U.uRain.value);
  }
}
