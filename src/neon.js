// The big-city look after dark: neon over the doors, blade signs down the walls, LED billboards on the tall blocks, lit
// rooflines, and steam from the manholes. One picture sheet and three small meshes; every sign also throws its colour on
// the wall, the pavement and the wet road.
import * as THREE from 'three';
import { LEAN, leanTex } from './lean.js';
import { hash } from './world.js';
import { Boards, market, WIDE, TALL } from './boards.js';
const FLAT = [['ગરમ ચા 24H', '#ff8a1f'], ['OPEN LATE', '#ff2f6d'], ['ફાફડા જલેબી', '#ffd21f'], ['BAR & GRILL', '#ff3b30'], ['KARAOKE', '#b45cff'], ['PIZZA SLICE', '#29e07a'], ['પાન હાઉસ', '#3ddc84'], ['TATTOO', '#19c8ff'], ['LIVE MUSIC', '#ff4fd8'], ['MOBILE REPAIR', '#4aa8ff'], ['ગરબા CLUB', '#ff5a1f'], ['ARCADE', '#8f6bff']];
const BLADE = [['HOTEL', '#ff3b30'], ['DINER', '#19c8ff'], ['CLUB', '#ff2fb0'], ['CHAI', '#ff9a1f'], ['PAAN', '#3ddc84'], ['LOANS', '#ffd21f'], ['DHABA', '#ff5a1f'], ['CINEMA', '#b45cff']];
const W = LEAN ? 1024 : 2048, FN = '"Baloo Bhai 2","Hind Vadodara",system-ui,sans-serif';
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
function sheet() { // 2048 square: 3x4 flat signs (each 682x170), 8 blades (170x520), 6 billboards (682x410)
  const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'); g.scale(W / 2048, W / 2048); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const tube = (fn, col, w) => { for (const [b, a, k] of [[34, .55, w * 1.6], [16, .8, w * 1.2], [0, 1, w]]) { g.save(); g.shadowColor = col; g.shadowBlur = b; g.globalAlpha = a; g.strokeStyle = g.fillStyle = col; g.lineWidth = k; fn(); g.restore(); } g.save(); g.strokeStyle = g.fillStyle = '#fff'; g.globalAlpha = .82; g.lineWidth = w * .34; fn(1); g.restore(); };
  FLAT.forEach(([t, col], i) => { const x = (i % 3) * 682 + 341, y = Math.floor(i / 3) * 170 + 85; let s = 92; g.font = `800 ${s}px ${FN}`; while (g.measureText(t).width > 560) g.font = `800 ${s -= 4}px ${FN}`; tube(() => g.strokeText(t, x, y + 8), col, 6); if (i % 2) tube(() => { g.beginPath(); g.roundRect(x - 312, y - 66, 624, 132, 30); g.stroke(); }, FLAT[(i + 5) % 12][1], 5); else tube(() => { g.beginPath(); g.moveTo(x - 250, y + 62); g.lineTo(x + 250, y + 62); g.stroke(); }, FLAT[(i + 3) % 12][1], 5); });
  BLADE.forEach(([t, col], i) => { const x = i * 170 + 85, y = 700; g.fillStyle = '#0b0c12'; g.beginPath(); g.roundRect(x - 70, y + 8, 140, 504, 22); g.fill(); tube(() => { g.beginPath(); g.roundRect(x - 62, y + 16, 124, 488, 18); g.stroke(); }, col, 5); const n = t.length, h = 440 / n; g.font = `800 ${Math.min(92, h * 1.02)}px ${FN}`; for (let k = 0; k < n; k++) tube(() => g.strokeText(t[k], x, y + 44 + h * (k + .5) + 6), k % 2 ? '#ffe9c9' : col, 6); });
  const bill = (i, a, b, fn) => { const x = (i % 3) * 682, y = 1228 + Math.floor(i / 3) * 410; g.save(); g.beginPath(); g.rect(x + 2, y + 2, 678, 406); g.clip(); const q = g.createLinearGradient(x, y, x + 682, y + 410); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, y, 682, 410); g.translate(x + 341, y + 205); fn(); g.restore(); }, txt = (t, s, y, col, w = 620) => { g.font = `800 ${s}px ${FN}`; while (g.measureText(t).width > w) g.font = `800 ${s -= 4}px ${FN}`; g.fillStyle = col; g.fillText(t, 0, y); };
  bill(0, '#ff7a18', '#c21f3a', () => { txt('ગરમ ચા', 150, -40, '#fff4d8'); txt('ઠંડું રેજાઈના', 74, 92, '#ffe08a'); });
  bill(1, '#12082b', '#5a1bd1', () => { txt('GARBA', 170, -58, '#ffd21f'); txt('ALL NIGHT · આખી રાત', 60, 82, '#ff7ad9'); for (let k = 0; k < 40; k++) { g.fillStyle = `hsl(${k * 37},95%,65%)`; g.beginPath(); g.arc(-330 + (k * 97 % 660), 135 + (k * 53 % 55), 5, 0, 7); g.fill(); } });
  bill(2, '#021a2e', '#0a7ac9', () => { txt('વડોદરા → REGINA', 82, -60, '#ffffff'); txt('DAILY FLIGHTS', 62, 40, '#7fe3ff'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-190, 128); g.lineTo(150, 100); g.quadraticCurveTo(200, 104, 196, 120); g.lineTo(-180, 150); g.fill(); g.beginPath(); g.moveTo(-30, 120); g.lineTo(-90, 180); g.lineTo(-60, 180); g.lineTo(50, 116); g.fill(); });
  bill(3, '#0a0a0c', '#2a0508', () => { txt('DRIFT NIGHT', 118, -50, '#ff2a2a'); txt('રાત્રે 12 વાગે', 74, 54, '#ffffff'); g.strokeStyle = '#ff2a2a'; g.lineWidth = 10; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-290, 130 + k * 20); g.bezierCurveTo(-80, 70 + k * 20, 60, 200 + k * 10, 290, 110 + k * 22); g.stroke(); } });
  bill(4, '#f6f6f3', '#ffe3cf', () => { g.fillStyle = '#e3122d'; g.beginPath(); g.moveTo(20, -10); g.bezierCurveTo(-70, -80, -60, -165, 0, -165); g.quadraticCurveTo(20, -165, 20, -135); g.quadraticCurveTo(20, -165, 45, -165); g.bezierCurveTo(105, -165, 110, -80, 20, -10); g.fill(); g.font = `800 170px ${FN}`; g.fillStyle = '#141414'; g.fillText('I', -110, -78); txt('REGINA', 170, 100, '#141414'); });
  bill(5, '#00261c', '#00a86b', () => { txt('સેવ ઉસળ', 140, -56, '#fff6d2'); txt('તીખું. મસાલેદાર. 24H', 64, 62, '#ffd21f'); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return leanTex(t);
}
export class Neon {
  constructor(G) { this.G = G; this.lamps = []; this.st = 0; this.steam = []; this.build(); }
  build() {
    const G = this.G, M = G.M, cx = G.places.cornwall?.x ?? 0, cz = G.places.cornwall?.z ?? 0, P = [], U = [], K = [], I = [], hp = [], hc = [], hu = [], hi = []; let n = 0; const max = LEAN ? 170 : 760;
    const quad = (o, a, b, w, h, uv, kind, seed) => { const i = P.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(o[0] + a[0] * s * w / 2 + b[0] * t * h / 2, o[1] + a[1] * s * w / 2 + b[1] * t * h / 2, o[2] + a[2] * s * w / 2 + b[2] * t * h / 2); U.push(s < 0 ? uv[0] : uv[2], t < 0 ? uv[1] : uv[3]); K.push(kind, seed); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const halo = (o, a, b, w, h, col, k) => { const i = hp.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { hp.push(o[0] + a[0] * s * w / 2 + b[0] * t * h / 2, o[1] + a[1] * s * w / 2 + b[1] * t * h / 2, o[2] + a[2] * s * w / 2 + b[2] * t * h / 2); hu.push(s, t); hc.push(col[0] * k, col[1] * k, col[2] * k); } hi.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const BD = this.boards = new Boards(G);
    for (const b of M.blds) if (b.h > 4.4 && market(b.x, b.z) || b.h > 4.4 && [0, 1, 2, 3].some(i => market(b.x + [24, -24, 0, 0][i], b.z + [0, 0, 24, -24][i]))) { const p = b.p, m = p.length / 2; for (let f = 0; f < m; f++) { // the night market: every wall on those two streets
      const j = (f + 1) % m, x0 = p[f * 2], z0 = p[f * 2 + 1], le = Math.hypot(p[j * 2] - x0, p[j * 2 + 1] - z0); if (le < 3) continue; const tx = (p[j * 2] - x0) / le, tz = (p[j * 2 + 1] - z0) / le, mx = (x0 + p[j * 2]) / 2 + tz * 7, mz = (z0 + p[j * 2 + 1]) / 2 - tx * 7; if (!market(mx, mz)) continue; const q = G.roads.near(mx, mz, null, 1); if (!q || q.d > 9) continue; BD.wall(x0, z0, tx, tz, le, b.h); } }
    const L = M.blds.filter(b => (b.k === 2 || b.k === 3 && b.h > 8 || b.k === 4) && b.h > 3.6).map(b => ({ b, d: Math.hypot(b.x - cx, b.z - cz) })).sort((p, q) => p.d - q.d), UP = [0, 1, 0];
    for (const { b, d } of L) {
      if (n >= max) break; const r = hash(b.x, b.z, 71), r2 = hash(b.z, b.x, 72), p = b.p, m = p.length / 2; if (r > (d < 650 ? .9 : d < 1500 ? .34 : .18)) continue; let wall = 0;
      for (let f = 0; f < m; f++) { const j = (f + 1) % m, x0 = p[f * 2], z0 = p[f * 2 + 1], le = Math.hypot(p[j * 2] - x0, p[j * 2 + 1] - z0); if (le < 5 || wall > 3 || market((x0 + p[j * 2]) / 2 + (p[j * 2 + 1] - z0) / le * 7, (z0 + p[j * 2 + 1]) / 2 - (p[j * 2] - x0) / le * 7) && !(b.k !== 2 && b.h > 22 && le > 13)) continue; if (f !== b.f) { if (d > 900) continue; const ox = (p[j * 2 + 1] - z0) / le, oz = -(p[j * 2] - x0) / le, q = G.roads.near((x0 + p[j * 2]) / 2 + ox * 9, (z0 + p[j * 2 + 1]) / 2 + oz * 9, e => e.main, 1); if (!q || q.d > 11) continue; } wall++;
      const slots = d < 700 ? Math.min(3, 1 + Math.floor(le / 15)) : 1; for (let sl = 0; sl < slots; sl++) this.sign(b, d, f, sl, slots, { r: hash(b.x + f * 3.1, b.z + sl * 7.7, 71), r2: hash(b.z + sl, b.x + f, 72), x0, z0, le, tx: (p[j * 2] - x0) / le, tz: (p[j * 2 + 1] - z0) / le, m, p, quad, halo, UP, first: wall === 1 && !sl }), n++; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('kd', new THREE.Float32BufferAttribute(K, 2)); { const c = new Float32Array(P.length); g.setAttribute('rc', new THREE.BufferAttribute(c, 3)); this.rc(g, K, U, c); } g.setIndex(I);
    this.u = { m: { value: sheet() }, t: G.U.time, k: { value: 0 }, fc: { value: new THREE.Color() }, fd: { value: 0 } };
    this.signs = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'attribute vec2 kd; attribute vec3 rc; varying vec2 u,q; varying vec3 c; varying float z; void main(){ u=uv; q=kd; c=rc; vec4 v=viewMatrix*vec4(position,1.); z=-v.z; gl_Position=projectionMatrix*v; }',
      fragmentShader: `uniform sampler2D m; uniform float t,k,fd; uniform vec3 fc; varying vec2 u,q; varying vec3 c; varying float z;
        void main(){ vec4 o; float on=mix(.34,1.,k);
          if(q.x<-.5){ o=vec4(c*2.6*k,1.); if(k<.03)discard; }
          else if(q.x>.5){ float n=q.x-1.+t/7.+q.y, a=floor(n), f=fract(n), i=mod(a,6.); // six ads, one wiped over the other
            if(f>.94&&u.x<(f-.94)/.06)i=mod(i+1.,6.); vec2 p=vec2((mod(i,3.)+u.x*.992+.004)/3.,1.-(1228.+410.*(floor(i/3.)+1.-u.y*.985-.007))/2048.); o=vec4(texture2D(m,p).rgb,1.); o.rgb*=mix(.55,1.9,k);
            vec2 g=fract(u*vec2(240.,144.))-.5; float far=smoothstep(26.,9.,z); o.rgb*=mix(1.,1.5*smoothstep(.62,.2,length(g)),far); vec2 e=min(u,1.-u); if(min(e.x*1.66,e.y)<.012)o.rgb=vec3(.015); }
          else { o=texture2D(m,u); float bad=step(.86,fract(q.y*37.)), fl=1.-bad*step(.55,sin(t*31.)*sin(t*7.3+q.y*50.))*.8; o.rgb*=on*mix(.8,2.5,k)*fl/max(o.a,.3); if(o.a<.02)discard; float gy=dot(o.rgb,vec3(.3,.59,.11)); o.rgb=mix(vec3(gy)*.7+o.rgb*.3,o.rgb,k); o.a*=mix(smoothstep(.45,.95,o.a),1.,k); } // by day only the unlit tubes show
          float h=exp(-z*z*fd*fd); gl_FragColor=abs(q.x)>.5?vec4(mix(fc,o.rgb,h),1.):vec4(o.rgb,o.a*h);
          #include <colorspace_fragment>
        }` }));
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(hu, 2)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.setIndex(hi);
    this.halo = new THREE.Mesh(hg, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'attribute vec3 color; varying vec2 u; varying vec3 c; varying float z; void main(){ u=uv; c=color; vec4 v=viewMatrix*vec4(position,1.); z=-v.z; gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform float k,fd; varying vec2 u; varying vec3 c; varying float z; void main(){ float d=1.-min(1.,length(u)); gl_FragColor=vec4(c*d*d*(.35+.65*d)*k*.5*exp(-z*z*fd*fd),0.); }' }));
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
