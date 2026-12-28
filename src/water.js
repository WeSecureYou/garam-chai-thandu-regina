// What happens in the water: wading and swimming, a car that floats, fills and goes down, splashes and wakes,
// bubbles, the light under the surface, and drowning. lake.js draws the lake, float.js is the car's physics,
// splash.js the thrown water, swim.js the poses. In winter the lake is ice and none of this runs.
import * as THREE from 'three';
import { pip, boxOf } from './world.js';
import { SZ } from './season.js';
import { Lake, LEVEL } from './lake.js';
import { Splash } from './splash.js';
import { floatSpec, floatStart, floatStep, COLUMNS, BED } from './float.js';
import { swimPose, soak } from './swim.js';

const MAX_BREATH = 20.0;    // seconds of air with the head under
const SWIM_DEPTH = 1.35;    // water this deep: the feet leave the bed
const CAR_FLOAT_D = .62;    // water this deep at the middle of a car and it is afloat
const BUBBLES = 256;

const DROWNED_TITLE = { gu: 'ડૂબી ગયા', en: 'Drowned', wet: 1 };
const DROWNED_SUB = { gu: 'કોઈએ તમને તળાવમાંથી બહાર કાઢ્યા.', en: 'Someone pulled you out of the lake.' };
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);

// one round bubble: a bright rim and a small glint
function bubbleDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  q.addColorStop(0, 'rgba(255,255,255,.08)'); q.addColorStop(.7, 'rgba(255,255,255,.18)'); q.addColorStop(.9, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(24, 23, 4, 0, 7); g.fill();
  return new THREE.CanvasTexture(c);
}

// what hangs in the water round the eye: drifting specks and shafts of light from the surface
function deepThings(noise, thin) {
  const uni = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uLit: { value: 1 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, tN: { value: noise } };
  const group = new THREE.Group(); group.name = 'under-water';
  const N = thin ? 160 : 450, off = new Float32Array(N * 3); for (let i = 0; i < off.length; i++) off[i] = Math.random() * 40;
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(off, 3));
  const specks = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT; uniform vec3 uCam; varying float vA;
      void main(){ vec3 box=vec3(9.,5.,9.); vec3 p=uCam+mod(position+vec3(uT*-.11,sin(uT*.3+position.x)*.15,uT*-.03)-uCam,box)-box*.5;
        vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float d=-mv.z;
        gl_PointSize=clamp((6.+mod(position.x*7.,9.))/max(d,.3),1.,9.);
        vA=p.y>${(LEVEL - .1).toFixed(2)}?0.:smoothstep(.2,.8,d)*(1.-smoothstep(2.5,4.5,d)); }`,
    fragmentShader: `uniform float uLit; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=(1.-smoothstep(.2,1.,r))*vA*.32*uLit; if(a<.004) discard; gl_FragColor=vec4(.55,.75,.62,a); }`,
  }));
  specks.frustumCulled = false; specks.renderOrder = 8;
  const S = thin ? 10 : 22, q = new THREE.PlaneGeometry(1, 1, 1, 6); q.translate(0, -.5, 0);
  const sg = new THREE.InstancedBufferGeometry(); sg.index = q.index; sg.setAttribute('position', q.attributes.position);
  const so = new Float32Array(S * 4); for (let i = 0; i < S; i++) so.set([Math.random() * 40, Math.random() * 40, rnd(.18, .7), Math.random() * 6.28], i * 4);
  sg.setAttribute('at', new THREE.InstancedBufferAttribute(so, 4)); sg.instanceCount = S;
  const shafts = new THREE.Mesh(sg, new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 at; uniform float uT; uniform vec3 uCam, uSun; varying vec2 vU; varying float vA; varying float vP;
      void main(){ vec2 box=vec2(14.); vec2 c=uCam.xz+mod(at.xy+vec2(uT*-.09,0.)-uCam.xz,box)-box*.5;
        float len=4.5; vec3 axis=normalize(vec3(-uSun.x*.6,-1.,-uSun.z*.6));
        vec3 top=vec3(c.x,${LEVEL.toFixed(2)},c.y), p=top+axis*(-position.y)*len;
        vec3 side=normalize(cross(axis,p-uCam)); p+=side*position.x*at.z*(1.+(-position.y)*.9);
        vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vU=vec2(position.x+.5,-position.y); vP=at.w;
        vA=smoothstep(.8,2.5,-mv.z)*(1.-smoothstep(5.,7.,length(c-uCam.xz))); }`,
    fragmentShader: `uniform float uT, uLit; uniform sampler2D tN; varying vec2 vU; varying float vA; varying float vP;
      void main(){ float x=abs(vU.x-.5)*2.; float a=(1.-x*x)*(1.-x*x)*(1.-vU.y)*(1.-vU.y)*vA*uLit;
        a*=.35+.9*texture2D(tN,vec2(vU.x*.35+vP,uT*.06+vU.y*.08)).a*(.6+.4*sin(uT*1.7+vP*5.));
        if(a<.003) discard; gl_FragColor=vec4(.45,.85,.72,a*.17); }`,
  }));
  shafts.frustumCulled = false; shafts.renderOrder = 8;
  // the deep itself: beyond the bed there is only dark water, never the sky or the land
  const back = new THREE.Mesh(new THREE.SphereGeometry(36, 16, 10), new THREE.MeshBasicMaterial({ color: 0x03100f, side: THREE.BackSide }));
  back.frustumCulled = false; back.renderOrder = 4.5;
  group.add(back, shafts, specks); group.visible = false; group.userData.uni = uni; group.userData.back = back; return group;
}

// The bank: sand and mud on the land side of every shore, and the swash: each wave that arrives runs a thin sheet up
// the sand with a torn lip of foam, slides back, and leaves the sand dark until the next. lake.js draws the water.
function shoreStrip(lake) {
  const pos = [], at = [], idx = [];
  for (const [x0, z0, x1, z1] of lake.shore.edges) {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < .05) continue;
    let nx = -dz / l, nz = dx / l; if (lake.shore.inside((x0 + x1) / 2 + nx * .3, (z0 + z1) / 2 + nz * .3)) { nx = -nx; nz = -nz; } // now points at the land
    const o = pos.length / 3, ux = dx / l, uz = dz / l;
    // a little long at both ends, so the bends close up
    for (const [x, z, e] of [[x0, z0, -.7], [x1, z1, .7]]) for (const [d, y] of [[-.5, .17], [.55, .15], [2.4, .012]]) { pos.push(x + ux * e + nx * d, y, z + uz * e + nz * d); at.push(d, e < 0 ? e : l + e); }
    idx.push(o, o + 1, o + 3, o + 3, o + 1, o + 4, o + 1, o + 2, o + 4, o + 4, o + 2, o + 5);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('shore', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(idx);
  const N = new Float32Array(pos.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), open = { value: 1 };
  m.onBeforeCompile = sh => {
    const U = lake.U; sh.uniforms.uT = U.uT; sh.uniforms.tN = U.tN; sh.uniforms.uAmp = U.uAmp; sh.uniforms.uSkyC = U.uSkyC; sh.uniforms.uOpen = open;
    sh.vertexShader = 'attribute vec2 shore; varying vec2 vS; varying vec2 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=shore; vP=position.xz;');
    sh.fragmentShader = `varying vec2 vS; varying vec2 vP; uniform float uT, uOpen, uAmp; uniform sampler2D tN; uniform vec3 uSkyC;
      float sh1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
      float sn1(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sh1(i),sh1(i+vec2(1,0)),f.x),mix(sh1(i+vec2(0,1)),sh1(i+vec2(1,1)),f.x),f.y); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float big=texture2D(tN,vP*.021+uT*vec2(.006,.003)).a, mid=sn1(vP*1.3), fin=sn1(vP*7.), peb=sn1(vP*19.);
        // the same clock as the foam lines on the water: one arrives, runs up fast, slides back slowly
        float cyc=uT*.19+big*1.3-.8, ph=fract(cyc), nth=floor(cyc);
        float top=(.5+.8*sn1(vP*.21+nth*3.7))*(.7+.3*min(uAmp,2.4));
        float up=ph<.3?sin(ph*5.236):pow(max(0.,1.-(ph-.3)/.7),1.5);
        float d=vS.x+(sn1(vP*.45)-.5)*.5;                    // metres up the bank
        float rag=(mid-.5)*.3+(fin-.5)*.09;
        float front=.12+up*top+rag;
        float film=1.-smoothstep(front-.05,front+.01,d);
        float soaked=ph<.3?front:.12+top+rag;
        float wet=max((1.-smoothstep(soaked-.03,soaked+.12,d))*(ph<.3?1.:1.-(ph-.3)*.8), 1.-smoothstep(.1,.6,d));
        vec3 dry=mix(vec3(.17,.14,.095),vec3(.29,.245,.165),fin)*(.85+.3*peb);
        vec3 col=mix(dry,vec3(.062,.052,.036)*(.8+.5*peb),wet);
        col=mix(col,vec3(.085,.068,.042)+uSkyC*.055,film*.6);    // a film of water keeps the sand brown and takes a little sky
        vec2 q=vP+(vec2(sn1(vP*1.9),sn1(vP*2.3+7.))-.5)*.5;
        float c=texture2D(tN,q*.85).b*.55+texture2D(tN,q*2.5+.3).b*.45;
        // thick here, gone there: the lip is never one even line
        float patchy=smoothstep(.28,.72,sn1(vP*.8+nth*1.7));
        float lip=(1.-smoothstep(.02,.08+.16*patchy,abs(d-front+.08)))*smoothstep(.30,.70,c+(fin-.5)*.55)*(.35+.65*smoothstep(.02,.3,up))*(.35+.65*patchy);
        float left=film*smoothstep(.70,.95,c+(sn1(vP*2.7)-.5)*.6)*patchy*(ph>.3?max(0.,1.-(ph-.3)*1.3):.55);
        float foam=clamp(lip*1.15+left*.8,0.,1.);
        diffuseColor.rgb=mix(col,vec3(.66,.70,.70),foam);
        // sand only on the land side; out over the lake there is nothing of this but the thinning sheet and its foam
        float sandA=(1.-smoothstep(.75,2.1,d+(fin-.5)*.55))*smoothstep(.02,.4,vS.x+(mid-.5)*.2);
        float a=max(sandA, max(film*mix(.08,.5,smoothstep(0.,.5,vS.x)), foam*.92));
        diffuseColor.a=a*smoothstep(-.5,-.05,vS.x)*(1.-smoothstep(2.0,2.35,vS.x))*uOpen;`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);');
  };
  m.customProgramCacheKey = () => 'shore6';
  const mesh = new THREE.Mesh(g, m); mesh.name = 'lake-shore'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.renderOrder = 2; g.computeBoundingSphere(); mesh.userData.open = open; return mesh;
}

export class Water {
  constructor(G) {
    this.G = G;
    this.cars = new Map();     // Car -> what the water is doing to it
    this.breath = MAX_BREATH;
    this.inWater = this.swimming = this.sinking = this.under = false;
    this.sinkY = this.dive = this.depthNow = this.camY = this.crawl = this.wet = 0;
    this.eyeY = null;
    this.t = 0;
    this._shore = { d: 999, x: 0, z: 0, inWater: false };
    this._shoreT = this._swimSfxT = this._legT = this._bubT = 0;
    this._wasUnder = false;
    this._a = {}; this._b = {}; this._c = new THREE.Color();

    const lake = this.lake = new Lake(G);
    this.fx = new Splash(G.scene, lake.U.tN.value, G.thin);
    if (G.ices?.length) { this.shore = shoreStrip(lake); G.scene.add(this.shore); }

    this._bub = Array.from({ length: BUBBLES }, () => ({ x: 0, y: -999, z: 0, vy: .8, age: 0, life: 0 })); this._bubI = 0; this._bubLive = 0;
    const bg = new THREE.BufferGeometry(); this._bubPos = new Float32Array(BUBBLES * 3).fill(-999); bg.setAttribute('position', new THREE.BufferAttribute(this._bubPos, 3));
    this.bubbles = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xcff5ff, size: .085, map: bubbleDot(), transparent: true, opacity: .7, depthWrite: false }));
    this.bubbles.frustumCulled = false; this.bubbles.renderOrder = 8; this.bubbles.visible = false; G.scene.add(this.bubbles);
    this.deep = deepThings(lake.U.tN.value, G.thin); G.scene.add(this.deep);

    // the edges of the eye under water: no render target, nothing on any side
    this.el = document.createElement('div');
    this.el.id = 'underwater';
    this.el.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity 0.18s linear;' +
      'background:radial-gradient(ellipse at 50% 40%, rgba(20,110,110,0.10) 25%, rgba(8,62,70,0.38) 70%, rgba(2,22,30,0.78) 100%);';
    this.breathEl = document.createElement('div');
    this.breathEl.id = 'water-breath';
    this.breathEl.style.cssText = 'position:fixed;left:50%;top:36%;transform:translateX(-50%);pointer-events:none;z-index:9;display:none;' +
      'color:#e6f9ff;font:600 13px/1.2 "Hind Vadodara",system-ui,sans-serif;text-shadow:0 1px 4px rgba(0,0,0,0.75);letter-spacing:0.03em;';
    // right above the picture and under every text of the game
    G.r.domElement.after(this.el); document.body.append(this.breathEl);
  }

  // metres of water at (x, z); 0 on land, on a bridge, indoors and when the lake is ice
  depth(x, z) { return this.G.inside ? 0 : this.lake.depth(x, z); }
  surfaceY(x, z) { return this.lake.sample(x, z, this._a).y; }

  // Nearest edge point of any open water. Reuses `out` (zero allocations).
  nearestShore(x, z, out = this._shore) {
    out.d = 999; out.x = x; out.z = z; out.inWater = false;
    const G = this.G;
    if (G.inside || SZ.sno.value > .5 || !G.ices?.length) return out;
    let minD2 = 999 * 999;
    for (const a of G.ices) {
      const b = boxOf(a);
      const cx = x < b[0] ? b[0] : x > b[2] ? b[2] : x, cz = z < b[1] ? b[1] : z > b[3] ? b[3] : z;
      if ((x - cx) ** 2 + (z - cz) ** 2 > minD2) continue;
      const p = a.p, n = p.length;
      if (pip(x, z, p)) out.inWater = true;
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n, x0 = p[i], z0 = p[i + 1], dx = p[j] - x0, dz = p[j + 1] - z0;
        const t = sat(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)), px = x0 + dx * t, pz = z0 + dz * t, d2 = (x - px) ** 2 + (z - pz) ** 2;
        if (d2 < minD2) { minD2 = d2; out.x = px; out.z = pz; }
      }
    }
    out.d = Math.sqrt(minD2);
    return out;
  }

  // drops thrown up where something small strikes the surface
  spray(x, z, n, up, out, vx = 0, vz = 0, big = .06) {
    const y = LEVEL + .03;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = out * (.3 + Math.random() * .7);
      this.fx.drop(x + Math.cos(a) * .1, y, z + Math.sin(a) * .1, Math.cos(a) * q + vx, up * (.35 + Math.random() * .65), Math.sin(a) * q + vz, i % 5 ? rnd(.015, big) : rnd(.08, .2), rnd(.45, .9), i % 5 ? 0 : 1); }
  }

  // a person, or anything that size, hits the water
  splash(x, z, power = 1) {
    const p = Math.max(.3, Math.min(2.4, power));
    this.lake.push(x, z, .45, -.05 * p);
    this.fx.impact(x, z, 0, 0, p * 1.5, p * 2.5, 80, .5, .5);
    if (!this.G.demo) this.G.sfx('splash', { x, z, vx: 0, vz: 0 });
  }

  bubble(x, y, z, count = 1, spread = .8) {
    for (let i = 0; i < count; i++) {
      const b = this._bub[this._bubI++ % BUBBLES];
      b.x = x + (Math.random() - .5) * spread; b.y = y + (Math.random() - .5) * .25; b.z = z + (Math.random() - .5) * spread;
      b.vy = .55 + Math.random() * .85; b.age = 0; b.life = 1.2 + Math.random() * 2.2;
      this._bubLive = Math.max(this._bubLive, b.life);
    }
  }

  drown() {
    const G = this.G;
    if (G.dying) return;
    this.sinking = true;
    G.hosp.whiteout(DROWNED_TITLE, DROWNED_SUB);
  }

  reset() {
    this.breath = MAX_BREATH;
    this.inWater = this.swimming = this.sinking = this.under = false;
    this.sinkY = this.dive = this.depthNow = this.camY = 0; this.eyeY = null; this.wet = 0;
    this.el.style.opacity = '0';
    this.breathEl.style.display = 'none';
    this._stand();
    const P = this.G.player;
    if (P) P.y = 0;
    // a car that is in the lake stays lost: the player steps out of it first
    for (const c of [...this.cars.keys()]) this._removeCar(c);
  }

  _stand() { const g = this.G.me?.group; if (g && (g.rotation.x || g.rotation.z) && !this.G.player?.car) g.rotation.set(0, g.rotation.y, 0); if (this.G.me) soak(this.G.me, Math.round(this.wet * 10) / 10); }

  _removeCar(c) {
    const G = this.G;
    this.cars.delete(c);
    if (G.homeCar === c) G.homeCar = null;
    if (G.player.car === c) G.exit(true);
    if (G.traffic?.cars) { const i = G.traffic.cars.indexOf(c); if (i >= 0) G.traffic.cars.splice(i, 1); }
    if (!c.gone) c.remove();
  }

  // ---------- cars ----------
  _enter(c) {
    const G = this.G, S = floatSpec(c.spec), v = Math.hypot(c.vx, c.vz), s = floatStart(S, v, c.y);
    const q = { S, s, st: 'float', open: c.spec.open ? 2 : (c.dmg || 0) > 40 ? 1 : 0, yr: (c.yr || 0) * .5, t: 0, fizz: 0, tail: v > 4 ? .28 : 0, under: 0, told: 0, inside: G.player.car === c, key: 1 };
    this.cars.set(c, q);
    c.dead = 1; c.wet = 1; if (q.inside) G.eng?.stop?.();
    const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), dx = v > .5 ? c.vx / v : sn, dz = v > .5 ? c.vz / v : cs;
    const nx = c.x + dx * S.L * .42, nz = c.z + dz * S.L * .42;
    this.fx.impact(nx, nz, dx, dz, v, -s.vy, S.m, S.W, S.L * .5);
    for (let i = -1; i <= 1; i++) this.lake.push(nx + cs * i * S.W * .4, nz - sn * i * S.W * .4, 1.3, -.05 - Math.min(.07, v * .004));
    if (!G.demo) { G.sfx('splash_car', { x: nx, z: nz, vx: 0, vz: 0 }); G.jolt?.(3 + v * .8, -dx, -dz); }
    if (q.inside && q.open !== 2) G.hud.note?.({ gu: 'ગાડી તરે છે. F દબાવીને બહાર નીકળ, Space થી બારી ખોલ.', en: 'The car is floating. F to get out, Space to open the windows.' }, 'warn');
    return q;
  }

  _car(c, q, dt) {
    const G = this.G, lake = this.lake, { S, s } = q, P = G.player, inside = P.car === c;
    if (q.inside && !inside) { q.open = 2; q.inside = false; } // the door was opened on the way out, and stays open
    if (inside) { q.inside = true; const k = !!G.keys?.Space; if (k && !q.key && !q.open) { q.open = 1; G.sfx('door', c); G.hud.note?.({ gu: 'બારી ખુલ્લી: પાણી ઝડપથી અંદર આવશે.', en: 'Windows down: the water comes in faster.' }); } q.key = k; }
    q.t += dt;
    const here = lake.sample(c.x, c.z, this._a), surf = here.y, wet = Math.min(1, (s.wet || 0) * 3 + .25);
    // the water holds it back hard, and the current takes what is left
    const v = Math.hypot(c.vx, c.vz);
    if (v > .01) { const k = Math.max(0, v - (.075 * v * v + .6 * v) * dt * wet) / v; c.vx *= k; c.vz *= k; }
    if (s.bed) { c.vx *= Math.exp(-dt * 4); c.vz *= Math.exp(-dt * 4); q.yr *= Math.exp(-dt * 4); }
    else { const k = dt * .3 * wet; c.vx += (here.fx * .5 - c.vx) * k; c.vz += (here.fz * .5 - c.vz) * k; }
    c.x += c.vx * dt; c.z += c.vz * dt; c.yaw += q.yr * dt; q.yr *= Math.exp(-dt * .9);
    G.walls?.push(c, c.r * .8);
    const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw);
    const spot = (lx, lz) => [c.x + sn * lz + cs * lx, c.z + cs * lz - sn * lx];
    const events = floatStep(S, s, dt, q.open, i => { const [a, b] = COLUMNS[i], [x, z] = spot(a * S.W * .36, b * S.L * .33), d = lake.depth(x, z); return [d > 0 ? lake.sample(x, z, this._b).y : -20, d]; });
    c.y = s.y; c.pitch = s.pitch; c.lean = s.roll; c.frequency = 0; c.bp = c.bl = c.heave = c.hopHeight = 0; c.dead = 1; c.speedShown = 0;
    if (inside) { P.x = c.x; P.z = c.z; P.vx = c.vx; P.vz = c.vz; }

    // the back comes down a moment after the nose
    if (q.tail > 0 && (q.tail -= dt) <= 0) { const [x, z] = spot(0, -S.L * .4); this.fx.impact(x, z, sn, cs, 2, 1.8, S.m * .35, S.W, 1); lake.push(x, z, 1.1, -.05); }
    // waves off the body while any of it is at the surface
    const roof = s.y + S.H * .93, afloat = roof > surf - .15;
    if (afloat) for (const [lx, lz, ph] of [[-.5, .45, 0], [.5, .45, 2], [-.5, -.45, 4], [.5, -.45, 1]]) { const [x, z] = spot(lx * S.W, lz * S.L); lake.push(x, z, .55, -(.0035 + Math.min(.02, Math.abs(s.vy) * .03)) * Math.sin(q.t * 5.3 + ph) - .002 * Math.min(4, v)); }
    // air leaving the engine bay and the cabin
    q.fizz -= dt;
    if (q.fizz <= 0) {
      q.fizz = .12;
      if (s.engine < .98 && s.engine > .02) { const [x, z] = spot(rnd(-.3, .3) * S.W, S.L * rnd(.42, .56)); this.fx.boil(x, z, .4, .4, .35); lake.push(x, z, .45, rnd(-.035, .035)); this.bubble(x, Math.min(surf - .2, s.y + .4), z, 2, .5); }
      if (afloat && s.cabin > .05 && s.cabin < .98) { const [x, z] = spot((Math.random() < .5 ? -.55 : .55) * S.W, rnd(-.2, .15) * S.L); this.fx.boil(x, z, .15, .7, .3); lake.push(x, z, .4, rnd(-.03, .03)); }
      if (!afloat && q.under < 9) { const [x, z] = spot(rnd(-.45, .45) * S.W, rnd(-.3, .3) * S.L); this.bubble(x, roof - .2, z, 4, .4); if (q.under < 4) this.fx.boil(x, z, .5, .5, .55 * (1 - q.under / 5)); }
    }
    if (s.under) q.under += dt;
    for (const e of events) {
      if (e === 'sill') G.sfx('gurgle', c);
      if (e === 'gulp') { this.fx.boil(c.x, c.z, S.W, S.L * .6, 2.3); lake.push(c.x, c.z, 1.6, .07); this.bubble(c.x, s.y + S.H * .8, c.z, 60, S.W); G.sfx('water_gulp', c); }
      if (e === 'bed') { this.bubble(c.x, s.y + S.H * .5, c.z, 30, S.L * .8); G.sfx('thump', c); }
    }
    q.st = s.cabin > .42 || s.y < -(.95 + S.H * .05) ? 'sink' : 'float';
    // grazed the shallows and drove out again, still dry
    if (inside && q.t > .6 && s.cabin < .12 && s.engine < .35 && lake.depth(c.x, c.z) < .34 && lake.depth(...spot(0, S.L * .4)) < .45 && lake.depth(...spot(0, -S.L * .4)) < .45) {
      c.y = 0; c.pitch = 0; c.lean = 0; c.dead = 0; c.wet = 0; this.cars.delete(c); c.sync(dt); return;
    }
    c.sync(dt);
    // the driver: air runs short once the head is under
    if (inside) {
      const head = s.y + (c.spec.driver?.y ?? .8) + .5;
      if (head < surf && s.cabin > .5) { this.breath = Math.max(0, this.breath - dt * 2.4); if (Math.random() < dt * 5) this.bubble(c.x, head, c.z, 2, .5); if (this.breath <= 0) this.drown(); }
    } else if (s.under && (Math.hypot(c.x - P.x, c.z - P.z) > 150 || q.under > 120)) this._removeCar(c);
  }

  // ---------- the player on foot ----------
  _foot(dt, d) {
    const G = this.G, P = G.player, lake = this.lake;
    const here = lake.sample(P.x, P.z, this._a), surf = here.y, v = Math.hypot(P.vx, P.vz), sn = Math.sin(P.yaw), cs = Math.cos(P.yaw);
    if (!this.inWater) { this.inWater = true; if (v > 3 || P.y > .5) this.splash(P.x, P.z, .6 + v * .1 + Math.max(0, P.y) * .4); else this.spray(P.x, P.z, 10, 1.4, .8); }
    this._legT -= dt;
    if (d < SWIM_DEPTH && !this.sinking) {
      // wading: slower the deeper it gets, feet on the bed
      this.swimming = false; this.dive = 0; this.crawl = 0;
      this.breath = Math.min(MAX_BREATH, this.breath + dt * 5);
      const slow = Math.max(.42, 1 - d / SWIM_DEPTH * .55); P.vx *= slow; P.vz *= slow;
      P.y = Math.min(0, BED(d)); P.jumpT = P.landT = P.vy = 0; // no jumping out of water
      if (v > .25) {
        lake.push(P.x + sn * .15, P.z + cs * .15, .3, -.011 * Math.min(2.5, v));
        if (this._legT <= 0) { this._legT = Math.max(.14, .34 - v * .05); const sd = (this._foot_ = -(this._foot_ || 1)); this.spray(P.x + cs * .14 * sd + sn * .2, P.z - sn * .14 * sd + cs * .2, Math.round(4 + v * 3), .7 + v * .42, .5 + v * .25, P.vx * .5, P.vz * .5, .045); }
      }
      this.wet = Math.max(this.wet, sat(d * 1.2));
      G.me.group.position.set(P.x, P.y, P.z);
      this.eyeY = Math.max(.75, P.y + 1.52);
      return;
    }
    // deep: afloat, chest at the surface; hold jump to dive
    this.swimming = true;
    this.wet = 1;
    const down = !this.sinking && !G.dying && (G.keys?.Space || G.pad?.jump);
    const floor = Math.max(0, surf - .5 - (BED(d) + .75));
    this.dive = down ? Math.min(floor, this.dive + dt * 1.25) : Math.max(0, this.dive - dt * (this.dive > 1 ? .95 : .7));
    const k = Math.exp(-dt * 26); P.vx *= .7 + .3 * k; P.vz *= .7 + .3 * k; P.vy = P.jumpT = P.landT = 0;
    P.x += here.fx * dt * .6; P.z += here.fz * dt * .6;
    this.crawl += (sat((v - .15) / 1.1) - this.crawl) * Math.min(1, dt * 3.5);
    if (this.sinking) this.sinkY -= dt * .8; else this.sinkY = 0;
    const under = sat((this.dive - .1) / .7);
    const bob = Math.sin(this.t * 2.7) * .045 * (1 - this.crawl);
    const hipY = Math.max(BED(d) + .35, surf - mix(.56, .13, this.crawl) - this.dive + bob + this.sinkY);
    P.y = hipY - .95;
    swimPose(G.me, P.x, hipY, P.z, P.yaw, this.t, this.sinking ? 0 : this.crawl, this.sinking ? 0 : under * (down ? 1 : .35), v);
    this.eyeY = surf + .62 - this.dive * 1.5 - sat(this.dive / .6) * .55 + this.sinkY * 1.4;
    // strokes and kicks at the surface
    if (this.dive < .3 && !this.sinking) {
      lake.push(P.x + sn * .25, P.z + cs * .25, .42, -.006 * (1 + Math.sin(this.t * 6.8)) - .006 * this.crawl);
      if (this.crawl > .3 && this._legT <= 0) {
        this._legT = .46; const sd = (this._foot_ = -(this._foot_ || 1));
        this.spray(P.x + sn * .75 + cs * .27 * sd, P.z + cs * .75 - sn * .27 * sd, 9, 1.5, .8, P.vx * .4, P.vz * .4, .05);
        this.spray(P.x - sn * .85, P.z - cs * .85, 7, 1.7, .5, 0, 0, .05);
        lake.push(P.x + sn * .75 + cs * .27 * sd, P.z + cs * .75 - sn * .27 * sd, .35, -.04);
        if (!G.demo) G.sfx('swim_stroke', { x: P.x, z: P.z, vx: 0, vz: 0 });
      }
    }
    // air
    this._bubT -= dt;
    if (this.dive > .32 || this.sinking) {
      this.breath = Math.max(0, this.breath - dt);
      if (this._bubT <= 0) { this._bubT = this.breath < 5 ? rnd(.1, .3) : rnd(.7, 1.5); this.bubble(P.x + sn * .5, hipY + mix(.75, .3, under), P.z + cs * .5, this.breath < 5 ? 6 : 4, .18); }
      if (this.breath <= 0) this.drown();
    } else this.breath = Math.min(MAX_BREATH, this.breath + dt * 6);
  }

  // ---------- other players ----------
  carState(c) { return this.cars.has(c) ? { wy: +c.y.toFixed(2), wp: +c.pitch.toFixed(3), wr: +c.lean.toFixed(3) } : null; }
  // called by multi.js after it has placed another player: o their record, d what they last sent
  other(o, d, dt) {
    if (o.v) {
      const g = o.v.group;
      if (d.wy !== undefined) {
        const S = o.wS?.id === d.v ? o.wS : (o.wS = { id: d.v, ...floatSpec(o.f.spec) });
        if (o.wY === undefined) { o.wY = 0; o.wP = 0; o.wR = 0; const v = Math.hypot(o.vx, o.vz), dx = v > .5 ? o.vx / v : Math.sin(o.yaw), dz = v > .5 ? o.vz / v : Math.cos(o.yaw); this.fx.impact(o.x + dx * S.L * .42, o.z + dz * S.L * .42, dx, dz, v, 1.5, S.m, S.W, S.L * .5); this.lake.push(o.x, o.z, 1.6, -.09); this.G.sfx('splash_car', o); o.wUnder = false; }
        const k = Math.min(1, dt * 8); o.wY += (d.wy - o.wY) * k; o.wP += (d.wp - o.wP) * k; o.wR += (d.wr - o.wR) * k;
        g.position.y = o.wY; g.rotation.set(o.wP, o.yaw, o.wR, 'YXZ');
        const roof = o.wY + S.H * .93;
        if (roof > -.2) { if (Math.random() < dt * 14) this.lake.push(o.x + rnd(-1, 1), o.z + rnd(-1.5, 1.5), .6, rnd(-.012, .012)); }
        else { if (!o.wUnder) { o.wUnder = true; this.fx.boil(o.x, o.z, S.W, S.L * .6, 2.3); this.bubble(o.x, roof, o.z, 50, S.W); this.G.sfx('water_gulp', o); } else if (Math.random() < dt * 9) this.bubble(o.x, roof - .2, o.z, 3, S.W); }
      } else if (o.wY !== undefined) { o.wY = undefined; g.rotation.set(0, o.yaw, 0); }
      return;
    }
    if (o.in || !o.c) return;
    const g = o.c.group, depth = d.i ? 0 : this.depth(o.x, o.z);
    if (depth >= SWIM_DEPTH) {
      const surf = this.surfaceY(o.x, o.z), dive = Math.max(0, surf - 1.45 - o.y), crawl = sat((o.sp - .15) / 1.1);
      o.wSwim = true;
      swimPose(o.c, o.x, o.y + .95, o.z, o.yaw, this.t + (o.x % 7), crawl, sat((dive - .1) / .7), o.sp);
      if (dive < .3 && Math.random() < dt * 8) this.lake.push(o.x, o.z, .42, rnd(-.02, .01));
    } else if (o.wSwim) { o.wSwim = false; g.rotation.set(0, o.yaw, 0); }
  }

  // the camera stays off the bed, and never sits half in and half out of the surface
  clampCam(cam) {
    if (!this.lake.group.visible) return;
    const p = cam.position;
    if (p.y > 1) return;
    const d = this.depth(p.x, p.z);
    if (d <= 0) return;
    const s = this.surfaceY(p.x, p.z), bed = Math.min(s - .25, BED(d) + .3);
    if (p.y < bed) p.y = bed;
    // well under or clear above: just under the surface the flat ground beyond the lake would show as a slab
    if (p.y < s + .13 && p.y > s - .45) p.y = p.y < s - .12 && bed <= s - .45 ? s - .45 : s + .13;
    cam.updateMatrixWorld();
  }

  update(dt) {
    this.lake.update(Math.max(0, dt || 0));
    if (this.shore) { const o = Math.max(0, 1 - SZ.sno.value * 2); this.shore.userData.open.value = o; this.shore.visible = o > 0; }
    if (!(dt > 0)) return;
    const G = this.G, P = G.player, lake = this.lake;
    this.t += dt;

    // 1. the player's car drives into the water (computer cars never do)
    const pc = P?.car;
    if (pc && !G.inside && !G.demo && !this.cars.has(pc)) {
      const d = this.depth(pc.x, pc.z);
      if (d > CAR_FLOAT_D && (pc.y || 0) < .5) this._enter(pc);
      else if (d > .06) {
        // the shallows drag at the wheels, which throw water out to the sides
        const k = Math.exp(-dt * (.7 + d * 2.4)); pc.vx *= k; pc.vz *= k;
        const v = Math.hypot(pc.vx, pc.vz);
        if (v > 1.5) for (const sd of [-1, 1]) {
          const x = pc.x + Math.cos(pc.yaw) * sd * pc.spec.width * .48 + Math.sin(pc.yaw) * pc.spec.length * .3, z = pc.z - Math.sin(pc.yaw) * sd * pc.spec.width * .48 + Math.cos(pc.yaw) * pc.spec.length * .3;
          lake.push(x, z, .5, -.008 * Math.min(5, v));
          if (Math.random() < dt * 40) this.spray(x, z, Math.min(8, v | 0), .5 + v * .3, .4 + v * .12, pc.vx * .4 + Math.cos(pc.yaw) * sd * v * .2, pc.vz * .4 - Math.sin(pc.yaw) * sd * v * .2);
        }
      }
    }

    // 2. every car in the water
    for (const [c, q] of this.cars) {
      if (c.gone) { this.cars.delete(c); continue; }
      if (SZ.sno.value > .5) { this._removeCar(c); continue; }
      this._car(c, q, dt);
    }

    // 3. the player on foot
    let d = 0;
    if (P && !P.car && !P.ride && !G.inside && !G.demo && !G.plane?.on && !G.rail?.riding) {
      d = this.depth(P.x, P.z);
      if (d > .05) this._foot(dt, d);
      else {
        if (this.inWater) { this.inWater = this.swimming = false; this.dive = 0; this.eyeY = null; this.breath = MAX_BREATH; if (!this.sinking) P.y = 0; this._stand(); }
        this.breath = Math.min(MAX_BREATH, this.breath + dt * 6);
      }
    } else {
      if (this.inWater) { this.inWater = this.swimming = false; this.dive = 0; if (P.car) G.me.group.rotation.set(0, 0, 0); }
      this.eyeY = null;
      if (!P?.car || !this.cars.has(pc)) this.breath = Math.min(MAX_BREATH, this.breath + dt * 6);
    }
    this.depthNow = pc ? this.depth(pc.x, pc.z) : d;

    // wet clothes dry in a minute and a half
    if (!this.inWater) this.wet = Math.max(0, this.wet - dt / 90);
    if (G.me) soak(G.me, Math.ceil(this.wet * 10) / 10);
    if (this.wet > .5 && !this.inWater && !P.car && Math.random() < dt * 7 * (this.wet - .4)) this.fx.drop(P.x + rnd(-.2, .2), P.y + rnd(.4, 1.4), P.z + rnd(-.2, .2), 0, -.2, 0, .02, .5, 0);

    const car = pc && this.cars.get(pc);
    const sunk = car ? Math.min(0, pc.y + .6) * 2.6 : this.swimming ? Math.min(0, this.eyeY - .6) : 0;
    this.camY += (sunk - this.camY) * (1 - Math.exp(-dt * 3));

    // where to let the eye see through the surface to what is just under it
    const see = lake.U.uSee.value;
    see[0].set(P.x, P.z, this.inWater ? 1.5 : 0, .62);
    let n = 1; for (const c of this.cars.keys()) { if (n > 2) break; see[n++].set(c.x, c.z, c.spec.length * .75, .5); } while (n < 3) see[n++].set(0, 0, 0, 0);

    this._below(dt);
    this._bubbleStep(dt);
    this.fx.update(dt, G.sky.sun.color, Math.min(1.6, G.sky.sun.intensity * .5), lake.U.uSkyC.value);

    // the lake is heard whenever it is near (nearest shore worked out at most 4 times a second)
    this._shoreT -= dt;
    const flip = lake.under !== this._wasUnder; this._wasUnder = lake.under;
    if ((this._shoreT <= 0 || flip) && G.audio?.setWater) {
      this._shoreT = .25;
      const fx = G.focus?.x ?? P.x, fz = G.focus?.z ?? P.z, sh = this.nearestShore(fx, fz, this._shore);
      G.audio.setWater({ d: sh.inWater ? 0 : sh.d, x: sh.x, z: sh.z, under: lake.under, swimming: this.swimming, winter: SZ.sno.value > .5 });
    }

    const short = this.breath < MAX_BREATH - .5 && (this.inWater || car);
    if (short && !G.dying) {
      this.breathEl.style.display = 'block';
      const sec = Math.ceil(this.breath);
      this.breathEl.textContent = G.set?.lang === 'en' ? `Breath ${sec}s` : `શ્વાસ ${sec} સે`;
    } else this.breathEl.style.display = 'none';
  }

  // the eye under the surface: the light goes green and dim the deeper it is, the air is full of specks
  _below(dt) {
    const G = this.G, lake = this.lake, under = this.under = lake.under, sky = G.sky;
    this.el.style.opacity = under ? '1' : '0';
    this.deep.visible = under;
    // (Low draws straight to the page, where Safari shows a see-through pixel as black: there the water leaves none)
    for (const m of [lake.near.material, lake.far[0]?.material]) if (m) m.blendAlpha = under || !G.comp ? 1 : .3;
    if (!under) return;
    const cam = G.cam.position, dep = Math.max(0, Math.min(6, this.surfaceY(cam.x, cam.z) - cam.y)), day = 1 - (G.U?.night.value || 0) * .88;
    const f = G.scene.fog; f.color.setRGB(.016, .095, .092).multiplyScalar(day * Math.exp(-dep * .22)); f.density = .14 + dep * .012;
    sky.sun.intensity *= Math.exp(-dep * .3); sky.hemi.intensity *= .95 * Math.exp(-dep * .14);
    sky.hemi.color.lerp(this._c.setRGB(.12, .55, .55), .65); sky.hemi.groundColor.lerp(this._c.setRGB(.03, .16, .14), .7);
    this.deep.userData.back.position.copy(cam);
    const u = this.deep.userData.uni; u.uT.value = this.t; u.uCam.value.copy(cam); u.uSun.value.copy(sky.sunDir); u.uLit.value = day * Math.exp(-dep * .2) * (.35 + .65 * sat(sky.sunDir.y * 2) * (1 - (sky.w?.cloud ?? .3) * .7));
    lake.U.uSkyC.value.multiplyScalar(day);
  }

  _bubbleStep(dt) {
    if (this._bubLive <= 0) { this.bubbles.visible = false; return; }
    this._bubLive -= dt; this.bubbles.visible = true;
    const P = this._bubPos;
    for (let i = 0; i < BUBBLES; i++) {
      const b = this._bub[i];
      if (b.age >= b.life) continue;
      b.age += dt; b.y += b.vy * dt; b.x += Math.sin(this.t * 4 + i) * dt * .2; b.z += Math.cos(this.t * 3.3 + i) * dt * .14;
      // one that reaches the top pops
      if (b.age >= b.life || b.y > LEVEL - .06) { b.age = b.life = 0; P[i * 3 + 1] = -999; continue; }
      P[i * 3] = b.x; P[i * 3 + 1] = b.y; P[i * 3 + 2] = b.z;
    }
    this.bubbles.geometry.attributes.position.needsUpdate = true;
  }
}
