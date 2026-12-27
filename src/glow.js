// The light of the city after dark. Street lamps, neon and shop windows are gathered into a small 3D grid that travels
// with you: how much light passes each spot, its colour, and where it mostly comes from. Every lit surface reads it (one
// line in the shared light code), so a sign colours the faces, cars, walls and leaves near it, and the haze in postfx.js
// glows from the same grid. The cost does not grow with the number of lamps.
import * as THREE from 'three';
import { LEAN } from './lean.js';
import { coolLamp } from './lights.js';
import { TILE } from './world.js';

const NX = LEAN ? 56 : 80, NY = 6, STEP = LEAN ? 3.6 : 3, SIZE = NX * STEP, HALF = THREE.DataUtils.toHalfFloat;
const Y = Array.from({ length: NY }, (_, k) => 2 * (2 ** (k * .8) - 1)); // 0, 1.5, 4.1, 8.6, 16.4, 30 m
const data = new Uint16Array(NX * 2 * NX * NY * 4), tex = new THREE.Data3DTexture(data, NX * 2, NX, NY);
tex.type = THREE.HalfFloatType; tex.format = THREE.RGBAFormat; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
tex.isTexture = false; // three copies textures and vectors when it makes a material; these two must stay shared
const org = new Float32Array([1e9, 1e9, 1 / SIZE, 0]); // corner x, corner z, 1/size, strength
export const GLOW = { tGG: { value: tex }, uGG: { value: org } };

// p: world position. rgb: light arriving there; dir: where it comes from (its length says how one-sided it is)
export const GLOW_GLSL = `
uniform highp sampler3D tGG; uniform vec4 uGG;
vec3 glowAt( const in vec3 p, out vec3 dir ){
  vec2 q=(p.xz-uGG.xy)*uGG.z, e=abs(q-.5); float f=uGG.w*(1.-smoothstep(.40,.485,max(e.x,e.y))); dir=vec3(0.,1.,0.);
  if(f<.001) return vec3(0.);
  float y=(log2(1.+max(p.y,0.)*.5)*1.25+.5)*${(1 / NY).toFixed(6)};
  vec4 a=textureLod(tGG,vec3(q.x*.5,q.y,y),0.), b=textureLod(tGG,vec3(q.x*.5+.5,q.y,y),0.);
  dir=b.xyz; return a.rgb*f;
}`;
const C = THREE.ShaderChunk;
C.lights_pars_begin = GLOW_GLSL + '\n' + C.lights_pars_begin;
C.lights_fragment_maps = `
#if defined( RE_IndirectDiffuse )
  if(uGG.w>.001){
    vec3 gwP=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition, gwD, gwC=glowAt(gwP,gwD), gwN=(vec4(geometryNormal,0.)*viewMatrix).xyz;
    irradiance*=1.-.47*uGG.w; // the flat sky light gives way to the city's own light
    irradiance+=gwC*max(.42+.95*dot(gwN,gwD),.06);
    #if defined( RE_IndirectSpecular ) && ! defined( NO_GLOW_SPEC )
      vec3 gwR=(vec4(reflect(-geometryViewDir,geometryNormal),0.)*viewMatrix).xyz; float gwS=1.-material.roughness, gwL=length(gwD);
      if(gwS>.25) radiance+=gwC*pow(clamp(dot(gwR,gwD/max(gwL,1e-3)),0.,1.),mix(3.,26.,gwS*gwS))*gwL*gwS*1.5;
    #endif
  }
#endif
` + C.lights_fragment_maps;
for (const k of ['lambert', 'phong', 'toon', 'standard', 'physical']) if (THREE.ShaderLib[k]) Object.assign(THREE.ShaderLib[k].uniforms, GLOW);

const LAMP = [1, .56, .22], WHITE = [.66, .80, 1], PORCH = [1, .60, .28], SHOP = [[1, .70, .40], [1, .81, .58], [.86, .94, 1]];
export class Glow {
  constructor(G) { this.G = G; this.acc = new Float32Array(NX * NX * NY * 7); this.cx = this.cz = 1e9; this.job = null; this.extra = []; this.shops = G.M.signs.map(s => { const a = s[2] / 1000; return [s[0] / 10, s[1] / 10, a, s[3] / 10]; }); }
  // every light in reach: x, y, z, colour, strength, reach, the way it faces (nx, nz) or 0,0 for all round, and 1 if it only shines down
  gather(x, z) {
    const G = this.G, R = SIZE / 2 + 14, L = [], near = (a, b) => Math.abs(a - x) < R && Math.abs(b - z) < R;
    for (const [a, b] of G.props.streetLights) if (near(a, b)) L.push([a, 6, b, coolLamp(a, b) ? WHITE : LAMP, 150, 19, 0, 0, 1]);
    // a porch light over about half the front doors of the houses on the loaded blocks
    const city = G.city; if (city?.tiles) for (let i = Math.floor((x - R) / TILE); i <= Math.floor((x + R) / TILE); i++) for (let j = Math.floor((z - R) / TILE); j <= Math.floor((z + R) / TILE); j++) { const k = i + ',' + j; if (!city.tiles.has(k)) continue; for (const h of city.T.get(k)?.b || []) { if (h.k !== 0 || !near(h.x, h.z)) continue; const t = Math.abs(Math.sin(h.x * 12.9898 + h.z * 78.233)) * 43758.5453 % 1; if (t > .55) continue; const p = h.p, n = p.length / 2, f = (h.f || 0) % n, q = (f + 1) % n, dx = p[q * 2] - p[f * 2], dz = p[q * 2 + 1] - p[f * 2 + 1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l; L.push([p[f * 2] + dx * .5 + nx * 1.3, 2.4, p[f * 2 + 1] + dz * .5 + nz * 1.3, PORCH, t < .12 ? 34 : 22, 9, 0, 0, 0]); } } // all round: it must light its own door and wall
    for (const q of G.neon.lamps) if (q.k && near(q.x, q.z)) L.push([q.gx ?? q.x, q.sy ?? q.y, q.gz ?? q.z, q.c, q.k, q.k > 40 ? 24 : 15, 0, 0, 0]);
    for (const s of this.shops) if (near(s[0], s[1])) { const nx = Math.sin(s[2]), nz = Math.cos(s[2]), c = SHOP[Math.abs(Math.round(s[0] * 7 + s[1])) % 3]; L.push([s[0] + nx * .8, 1.9, s[1] + nz * .8, c, 40, 11.5, nx, nz, 0]); }
    for (const q of G.neon.boards.lights) if (near(q[0], q[2])) L.push(q);
    for (const q of G.kit?.lights || this.extra) if (near(q[0], q[2])) L.push(q);
    return L;
  }
  update(dt) {
    const G = this.G, n = G.inside ? 0 : G.U.night.value, F = G.focus; org[3] = this.cx > 1e8 ? 0 : n; if (n < .02) { this.job = null; return; }
    if (!this.job && (Math.hypot(F.x - this.cx, F.z - this.cz) > 21 || (this.age = (this.age || 0) + dt) > 6 && this.lamps !== G.props.streetLights.length)) {
      const x = Math.round(F.x / STEP) * STEP, z = Math.round(F.z / STEP) * STEP; this.acc.fill(0); this.lamps = G.props.streetLights.length; this.age = 0; this.job = { x, z, L: this.gather(x, z), i: 0, row: 0 };
    }
    const J = this.job; if (!J) return; const end = performance.now() + (this.cx > 1e8 ? 30 : 1.3), A = this.acc, x0 = J.x - SIZE / 2, z0 = J.z - SIZE / 2;
    while (J.i < J.L.length) { if (performance.now() > end) return; this.splat(J.L[J.i++], x0, z0); }
    while (J.row < NY * NX) { // to the picture: the colour on the left half, the direction on the right half
      if (performance.now() > end) return; const o = J.row * NX * 7, w = J.row * NX * 2 * 4;
      for (let i = 0; i < NX; i++) { const a = o + i * 7, p = w + i * 4, q = p + NX * 4, l = A[a + 6] || 1, t = 1 / (1 + l / 7); data[p] = HALF(A[a] * t); data[p + 1] = HALF(A[a + 1] * t); data[p + 2] = HALF(A[a + 2] * t); data[p + 3] = 15360; data[q] = HALF(A[a + 3] / l); data[q + 1] = HALF(A[a + 4] / l); data[q + 2] = HALF(A[a + 5] / l); data[q + 3] = 15360; }
      J.row++;
    }
    tex.needsUpdate = true; this.cx = J.x; this.cz = J.z; org[0] = x0; org[1] = z0; org[3] = n; this.job = null; this.n = J.L.length;
  }
  splat([x, y, z, c, k, R, nx, nz, down], x0, z0) {
    const A = this.acc, i0 = Math.max(0, Math.ceil((x - R - x0) / STEP - .5)), i1 = Math.min(NX - 1, Math.floor((x + R - x0) / STEP - .5)), j0 = Math.max(0, Math.ceil((z - R - z0) / STEP - .5)), j1 = Math.min(NX - 1, Math.floor((z + R - z0) / STEP - .5)), R2 = R * R, lum = c[0] * .3 + c[1] * .59 + c[2] * .11;
    for (let h = 0; h < NY; h++) { const dy = y - Y[h]; if (Math.abs(dy) > R) continue; for (let j = j0; j <= j1; j++) { const dz = z - (z0 + (j + .5) * STEP); for (let i = i0; i <= i1; i++) {
      const dx = x - (x0 + (i + .5) * STEP), d2 = dx * dx + dy * dy + dz * dz; if (d2 > R2) continue; const d = Math.sqrt(d2) + .01, w = 1 - d2 / R2; let e = k * w * w / (d2 + 3.2);
      if (nx || nz) { const s = -(dx * nx + dz * nz) / d; if (s < -.12) continue; e *= .35 + .65 * Math.max(0, s); } if (down) e *= .12 + .88 * Math.max(0, dy / d) ** .7;
      const o = ((h * NX + j) * NX + i) * 7, m = e * lum; A[o] += c[0] * e; A[o + 1] += c[1] * e; A[o + 2] += c[2] * e; A[o + 3] += dx / d * m; A[o + 4] += dy / d * m; A[o + 5] += dz / d * m; A[o + 6] += m;
    } } }
  }
}
