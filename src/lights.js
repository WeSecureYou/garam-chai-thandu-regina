// Every lamp the wet road can mirror. Each frame the street lamps and signal heads that matter most go to the ground
// shader (long streaks on the wet asphalt) and to the rain (drops light up under a lamp), and a soft glow is drawn round
// each lamp, headlight and tail light. It costs one small draw call, so phones get it too.
import * as THREE from 'three';
import { LEAN } from './lean.js';
import { LAMP_AT } from './carmodels.js';

export const LAMPS = LEAN ? 8 : 18;
const MAX = LEAN ? 70 : 150;
const vec4s = n => Array.from({ length: n }, () => new THREE.Vector4());
// uLP: x, y, z, strength · uLC: colour, and the way a signal faces (in turns; 9 shines all round) · uCarW: lamp height and half the space between a car's lamps
export const lampUniforms = () => ({ lampP: { value: vec4s(LAMPS) }, lampC: { value: vec4s(LAMPS) }, lampN: { value: 0 }, carW: { value: Array.from({ length: 8 }, () => new THREE.Vector2(.7, .6)) }, rain: { value: 0 } });

// whole districts have the newer white lamps, the rest the old sodium orange
export const coolLamp = (x, z) => ((Math.floor(x / 190) * 7 + Math.floor(z / 190) * 13) % 10 + 10) % 10 < 3;
const COOL = [.72, .84, 1], STREET = [1, .64, .29], SIG = { 0: [1, .06, .03], 1: [1, .55, .06], 2: [.10, 1, .42] }, M = new THREE.Matrix4(), V = new THREE.Vector3(), F = new THREE.Vector3();
const ss = THREE.MathUtils.smoothstep;

export class NightLights {
  constructor(G) {
    this.G = G; this.near = []; this.t = 0;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('a', this.a); g.setAttribute('c', this.c); g.instanceCount = 0; this.g = g;
    this.u = { uRain: G.U.rain, uFog: { value: 0 }, uUp: { value: LEAN ? 1.5 : 1 } };
    // a: place and size · c: colour and how wide the haze is
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 a, c; uniform float uRain, uFog; varying vec2 vP; varying vec3 vC; varying float vH;
        void main(){ vec4 v = viewMatrix * vec4(a.xyz, 1.); float z = -v.z, R = a.w * (1. + c.w * (.6 + 1.5 * uRain));
          // a far lamp keeps a small glow of its own, and the glow sits just in front of its lamp
          R = max(R, z * .0045 * step(.05, c.w)); v.xyz *= 1. - min(.075 + a.w * .12, z * .08) / max(z, .1);
          vP = position.xy; vH = c.w; vC = c.rgb * smoothstep(.5, 2.4, z) * mix(1., mix(.22, 1., smoothstep(5., 19., z)), step(.9, c.w)) * exp(-z * uFog * .7); v.xy += position.xy * R; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform float uRain, uUp; varying vec2 vP; varying vec3 vC; varying float vH;
        void main(){ float d = length(vP); if(d > 1.) discard; float e = 1. - d, core = exp(-d * d * 26.), haze = e * e * e * (.10 + .15 * uRain) * step(.05, vH);
          gl_FragColor = vec4(vC * (core * .9 + haze + e * e * .12 * step(vH, .05)) * uUp, 1.);
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 19.5; this.mesh.visible = false; G.scene.add(this.mesh);
  }

  put(x, y, z, r, R, B, C, k, haze) { const i = this.n; if (i >= MAX || k < .01) return; const a = this.a.array, c = this.c.array, o = i * 4; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = r; c[o] = R * k; c[o + 1] = B * k; c[o + 2] = C * k; c[o + 3] = haze; this.n++; }

  // which lamps are worth a place in the shader; four times a second is enough, they do not move
  pick(C) {
    const G = this.G, P = G.props, L = []; G.cam.getWorldDirection(F);
    const score = (x, z, far) => { const dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz), f = dx * F.x + dz * F.z; return d > far ? 1e9 : f < -14 ? d * 5 + 60 : d * (f < d * .5 ? 1.7 : 1); };
    for (const [x, z] of P.streetLights) { const s = score(x, z, 185); if (s < 1e9) L.push({ s, x, y: 6.2, z, c: coolLamp(x, z) ? COOL : STREET, k: 1, yaw: 9 }); }
    if (G.neon) for (const q of G.neon.lamps) { const s = score(q.x, q.z, 90); if (s < 1e9) L.push({ s: s * 1.1 + 6, x: q.x, y: q.y, z: q.z, c: q.c, k: .8, yaw: 9, neon: 1 }); }
    const sg = P.sig;
    for (const q of P.sigs) { const on = q.on ?? 0; for (let h = 0; h < q.n; h++) { sg.lamp.getMatrixAt((q.first + h) * 3 + on, M); const e = M.elements, s = score(e[12], e[14], 150); if (s > 1e8) continue; const nx = e[8], nz = e[10], fc = (C.x - e[12]) * nx + (C.z - e[14]) * nz; if (fc <= 0) continue; L.push({ s: s * 1.15 + (h ? 30 : 0), x: e[12], y: e[13], z: e[14], c: SIG[on], k: .34, yaw: Math.atan2(nx, nz), sig: 1 }); } }
    L.sort((a, b) => a.s - b.s); this.near = L.slice(0, 64);
  }

  update(dt) {
    this.G.occ?.contacts(this.G); // day and night: shade under feet and tyres
    const G = this.G, U = G.U, n = G.inside ? 0 : U.night.value, C = G.cam.position; U.rain.value = G.inside ? 0 : G.sky.w.rain;
    this.shade = null; this.mesh.visible = n > .05; U.lampN.value = 0; if (n <= .05) return;
    if ((this.t -= dt) <= 0) { this.t = .2; this.pick(C); }
    const pc = G.player.car, hb = G.sky.ru.uHead.value; if (pc && n > .25) hb.set(pc.x, pc.z, pc.yaw, 1); else hb.w = 0;
    this.u.uFog.value = G.scene.fog.density; this.n = 0; const N = this.near, cut = N[LAMPS]?.s ?? 1e9, rain = U.rain.value; let i = 0;
    for (const q of N) {
      if (i < LAMPS) { const k = (q.sig || q.neon ? q.k : 1) * n * (1 - ss(q.s, cut * .72, cut)); U.lampP.value[i].set(q.x, q.y, q.z, k); U.lampC.value[i].set(q.c[0], q.c[1], q.c[2], q.yaw); i++; }
      if (q.neon) continue;
      if (q.sig) this.put(q.x, q.y, q.z, .34, ...q.c, 1.15 * n, .5); else this.put(q.x, q.y - .05, q.z, .95, ...q.c, 1.3 * n, 1);
    }
    U.lampN.value = i;
    { // the lamp nearest to the player throws the close shadows; it fades out where the next one takes over
      const o = G.focus; let a = null, d1 = 1e9, d2 = 1e9; for (const q of N) if (!q.sig && !q.neon) { const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < d1) { d2 = d1; d1 = d; a = q; } else if (d < d2) d2 = d; }
      if (a) a.k = ss(d2 - d1, 0, 5) * (1 - ss(d1, 12, 24)); this.shade = a;
    }
    if (n > .2) for (const c of G.traffic.cars) {
      if (c.mode === 'parked' && c !== G.player.car || c.dist > 130) continue; const s = c.spec, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), dx = C.x - c.x, dz = C.z - c.z, d = Math.hypot(dx, dz) || 1, f = (dx * sn + dz * cs) / d;
      if (c === G.player.car && G.fp) continue; const L = this.at(c.id, s), [two, y, hl] = f > 0 ? L.h : L.t;
      const face = Math.abs(f) < .12 ? 0 : ss(Math.abs(f), .12, .7);
      const out = c.v.hurt?.lamps || 0; if (f > 0) { for (const o of two ? [-two, two] : [0]) if (!(out & (o < 0 ? 4 : 1))) this.put(c.x + sn * hl + cs * o, y + c.y, c.z + cs * hl - sn * o, .24, 1, .93, .80, 1.35 * n * face, .6); }
      else for (const o of two ? [-two, two] : [0]) if (!(out & (o < 0 ? 8 : 2))) this.put(c.x + sn * hl + cs * o, y + c.y, c.z + cs * hl - sn * o, .22, 1, .05, .025, (c.brake ? 1.25 : .78) * n * face, .8 + .3 * rain);
    }
    this.g.instanceCount = this.n;
    if (this.n > 0) { this.a.clearUpdateRanges(); this.a.addUpdateRange(0, this.n * 4); this.c.clearUpdateRanges(); this.c.addUpdateRange(0, this.n * 4); this.a.needsUpdate = this.c.needsUpdate = true; }
  }
  // a real car knows where its lamps are; for the rest they are worked out from the size
  at(id, s) { const L = LAMP_AT.get(id); if (L) return L; const w = s.twoWheeler ? 0 : s.width * .37, y = s.twoWheeler ? .85 : s.mass > 4000 ? .95 : Math.min(.95, s.height * .44); return s.lampAt ||= { h: [w, y, s.length * .485], t: [w, y + .1, -s.length * .49] }; }
}

// Shared by the ground: light from one lamp mirrored by a thin film of water. A rough film pulls the mirror image out into
// a long streak towards the viewer, which is what wet asphalt does at night.
export const LAMP_GLSL = `
uniform vec4 uLP[${LAMPS}], uLC[${LAMPS}]; uniform int uLN; uniform vec2 uCarW[8]; uniform float uRain;
float wspec(vec3 l, vec3 V, vec3 N, float a){
  float d2=dot(l,l); vec3 L=l*inversesqrt(d2), H=normalize(L+V); float a2=a*a, nh=clamp(dot(N,H),0.,1.), nl=max(L.y,0.), nv=max(V.y,.015), vh=clamp(dot(V,H),0.,1.);
  float q=nh*nh*(a2-1.)+1., D=a2/(3.14159*q*q), F=.03+.97*pow(1.-vh,4.6), G=.5/max(mix(2.*nl*nv,nl+nv,a),.004);
  return min(D*F*G*nl,60.)/(d2+2.);
}`;
// The last picture of the road, small: the rain drops on the windscreen bend it like tiny lenses (filled by postfx.js; phones go without).
export const GLASS = { uS: { value: null }, uHas: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, want: 0 };
