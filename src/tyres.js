// What tyres leave behind: rubber on the road, white smoke, and points for a clean drift.
import * as THREE from 'three';
import { LEAN } from './lean.js';
import { SZ } from './season.js';
import { X } from './lifeui.js';
import { money } from './life.js';
const N = LEAN ? 500 : 2200, r = (a, b) => a + Math.random() * (b - a);
export class Tyres {
  constructor(G) {
    this.G = G; this.i = 0; const g = this.g = new THREE.BufferGeometry(), ix = new Uint16Array(N * 6); for (let i = 0; i < N; i++) ix.set([0, 1, 2, 2, 1, 3].map(k => k + i * 4), i * 6);
    this.p = new THREE.BufferAttribute(new Float32Array(N * 12), 3).setUsage(THREE.DynamicDrawUsage); this.a = new THREE.BufferAttribute(new Float32Array(N * 12), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('a', this.a); g.setIndex(new THREE.BufferAttribute(ix, 1));
    this.u = { t: { value: 0 }, k: { value: 1 } }; // a: when it was laid, how dark, side of the tyre
    const m = this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'attribute vec3 a; varying vec3 v; varying vec2 w; void main(){ v=a; w=position.xz; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float t,k; varying vec3 v; varying vec2 w; float h(vec2 p){return fract(sin(dot(floor(p),vec2(127.1,311.7)))*43758.5);} void main(){ float s=abs(v.z)*2.,e=smoothstep(1.,.72,s)*(.72+.28*smoothstep(.25,.4,abs(fract(s*2.)-.5))),al=v.y*e*k*(1.-smoothstep(70.,120.,t-v.x))*(.72+.28*h(w*55.)); if(al<.01)discard; gl_FragColor=vec4(.012,.012,.013,al); }' }));
    m.frustumCulled = false; m.renderOrder = 6.4; G.scene.add(m); this.last = new Map(); this.pts = 0; this.sT = 0; this.grace = 0;
    const el = this.el = document.createElement('div'); el.id = 'drift'; el.style.cssText = 'position:fixed;left:50%;top:22%;transform:translate(-50%,0) scale(.92);opacity:0;transition:opacity .25s,transform .25s;text-align:center;color:#fff6e2;text-shadow:0 2px 10px rgba(0,0,0,.65);pointer-events:none;font-weight:800;z-index:6;line-height:1'; el.innerHTML = '<div style="font-size:clamp(30px,5vw,52px);font-variant-numeric:tabular-nums"></div><div style="font-size:clamp(13px,1.6vw,17px);margin-top:6px;font-weight:700;opacity:.92"></div>'; this.live = false;
  }
  lay(c, k, x, z, w, dark) { // one short piece of rubber from where this wheel last was
    const id = c.uid * 4 + k, L = this.last.get(id), t = this.G.time; if (!L || t - L.t > .25) { this.last.set(id, { x, z, t }); return; } const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz); if (d < .16) { L.t = t; return; } if (d > 3) { L.x = x; L.z = z; L.t = t; L.n = 0; return; }
    const nx = dz / d * w, nz = -dx / d * w, ax = L.n ? L.ax : nx, az = L.n ? L.az : nz, i = this.i = (this.i + 1) % N, P = this.p.array, A = this.a.array, o = i * 12, y = .012; P.set([L.x - ax, y, L.z - az, L.x + ax, y, L.z + az, x - nx, y, z - nz, x + nx, y, z + nz], o); const d0 = L.n ? L.d : dark * .3; A.set([t, d0, -.5, t, d0, .5, t, dark, -.5, t, dark, .5], o);
    this.p.addUpdateRange(o, 12); this.a.addUpdateRange(o, 12); this.dirty = 1; L.x = x; L.z = z; L.t = t; L.n = 1; L.ax = nx; L.az = nz; L.d = dark;
  }
  update(dt) {
    const G = this.G, F = G.focus, me = G.player.car, snow = SZ.sno.value > .4, wet = Math.max(G.sky.w.rain, G.sky.damp > .6 ? .5 : 0), all = !me || G.traffic.cars.includes(me) ? G.traffic.cars : [...G.traffic.cars, me]; this.u.t.value = G.time; this.u.k.value = snow ? .25 : 1 - wet * .55; this.p.clearUpdateRanges(); this.a.clearUpdateRanges(); this.dirty = 0;
    if (!G.inside) for (const c of all) {
      const s = c.slip || 0, b = c.burn || 0, v = Math.hypot(c.vx || 0, c.vz || 0), lock = c === me && c.brake && v > 7 && !c.ds ? .35 : 0; if (s < 2.2 && !b && !lock || c.spec.twoWheeler) continue; const d = Math.hypot(c.x - F.x, c.z - F.z); if (d > 110) continue; const sf = G.surface(c.x, c.z); if (sf.k === 'grass' && !G.paved(c.x, c.z)) continue;
      const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), wb = c.spec.wheelbase / 2, tr = c.r * .8, k = Math.min(1, Math.max(b, (s - 2) / 4)), dk = Math.max(lock, .3 + .55 * k);
      for (const [n, f, l] of [[0, -wb, tr], [1, -wb, -tr], ...lock ? [[2, wb, tr], [3, wb, -tr]] : []]) this.lay(c, n, c.x + sn * f + cs * l, c.z + cs * f - sn * l, .13, dk);
      if (snow || wet > .3 || k <= 0) continue; // cold wet rubber hardly smokes
      const n = dt * (12 + 46 * k) * (d < 40 ? 1 : .5) * (LEAN ? .4 : 1); for (let i = Math.floor(n + Math.random()); i > 0; i--) { const q = Math.random() < .5 ? 1 : -1; G.fx.emit(c.x - sn * wb + cs * tr * q, .16, c.z - cs * wb - sn * tr * q, c.vx * .22 - sn * b * 1.6 + r(-.9, .9), r(.25, 1) + k * .5, c.vz * .22 - cs * b * 1.6 + r(-.9, .9), r(.55, .95) + k * .5, r(1, 1.7) + k * 1.1, .10 + .17 * k, 5, -.16); }
    }
    if (this.dirty) this.p.needsUpdate = this.a.needsUpdate = true;
    this.score(dt, me);
  }
  score(dt, c) {
    const G = this.G, on = c && !G.paused && (c.ds && c.slip > 2.4 || c.burn > .5); if (c && this.car === c && c.crashT !== this.cr && this.pts > 0) { this.cr = c.crashT; this.pts = 0; this.sT = 0; this.show(X('ભટકાયો! પોઇન્ટ ગયા', 'Crashed! Points lost'), '0'); this.grace = 1; this.lost = 1; } if (c) { this.car = c; this.cr = c.crashT; }
    if (on) { this.lost = 0; const v = Math.hypot(c.vx, c.vz); this.sT += dt; this.grace = 1.1; this.pts += dt * (c.ds ? v * Math.abs(c.ds) * 24 : 45 + Math.abs(c.yr) * 40); this.mul = Math.min(5, 1 + Math.floor(this.sT / 2.5)); if (this.sT > .35 && (this.hT = (this.hT || 0) - dt) < 0) { this.hT = .06; const l = c.ds ? X('ડ્રિફ્ટ', 'Drift') : Math.abs(c.yr) > .8 ? X('ડોનટ', 'Donut') : X('બર્નઆઉટ', 'Burnout'); this.show(X(`${l.gu} ×${this.mul}`, `${l.en} ×${this.mul}`), Math.round(this.pts * this.mul).toLocaleString('en-CA')); } }
    else if (this.grace > 0 && (this.grace -= dt) <= 0) { const p = Math.round(this.pts * (this.mul || 1)), win = this.lost ? 0 : Math.min(300, Math.floor(p / 45)); if (win > 4) { const s = G.life.s, best = p > (s.drift || 0); if (best) s.drift = p; G.life.earn(win, X('ડ્રિફ્ટના પૈસા', 'Drift money')); this.show(best ? X(`નવો રેકોર્ડ · +${money(win)}`, `New best · +${money(win)}`) : X(`+${money(win)}`, `+${money(win)}`), p.toLocaleString('en-CA')); this.last_ = p; G.nights?.cheer(p); this.hide = 1.6; } else this.hide = .1; this.pts = 0; this.sT = 0; }
    if (this.hide > 0 && !on && (this.hide -= dt) <= 0) { this.live = false; this.el.style.opacity = 0; this.el.style.transform = 'translate(-50%,0) scale(.92)'; }
  }
  show(l, n) { if (!this.el.parentNode) (document.querySelector('#ui') || document.body).appendChild(this.el); const [a, b] = this.el.children; a.textContent = n; b.textContent = l[this.G.hud.lang()] || l.en; if (!this.live) { this.live = true; this.el.style.opacity = 1; this.el.style.transform = 'translate(-50%,0) scale(1)'; } }
}
