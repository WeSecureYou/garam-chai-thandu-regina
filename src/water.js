// Open-water physics, car sinking, player wading/swimming, splashes, and underwater tint.
// In winter the lake surface is 'ice' and this module stays completely idle.
import * as THREE from 'three';
import { pip, boxOf } from './world.js';
import { SZ } from './season.js';

const MAX_DEPTH = 5.0;      // metres at deep water
const SHORE_SPAN = 15.0;    // metres from shore to reach MAX_DEPTH
const FLOAT_TIME = 2.6;     // seconds car floats nose-heavy before sinking
const SINK_TIME = 7.0;      // seconds car takes to sink completely
const MAX_BREATH = 20.0;    // seconds of breath in deep water / head under
const WADE_DEPTH = 1.2;     // chest depth where wading turns into swimming
const CAR_FLOAT_D = 0.55;   // water depth where a car stops touching bottom and starts floating

const RING_POOL = 8;
const DROP_POOL = 220;
const BUBBLE_POOL = 64;

const DROWNED_TITLE = { gu: 'ડૂબી ગયા', en: 'Drowned', wet: 1 };
const DROWNED_SUB = { gu: 'કોઈએ તમને તળાવમાંથી બહાર કાઢ્યા.', en: 'Someone pulled you out of the lake.' };

// a ragged ring of foam, thin outside and broken up, drawn once
function foamRing() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 1500; i++) {
    const a = i * 2.39996, n = Math.sin(a * 3 + 1) * .5 + Math.sin(a * 7 + 2) * .3, u = (i * .61803) % 1, q = 92 + n * 7 + (u - .5) * (u > .5 ? 34 : 60), s = 1 + ((i * .7548) % 1) * 3.4;
    g.fillStyle = `rgba(255,255,255,${(.08 + .32 * (1 - Math.abs(u - .5) * 2)).toFixed(3)})`;
    g.beginPath(); g.arc(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, s, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// one round bubble: a bright rim and a small glint
function bubbleDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  q.addColorStop(0, 'rgba(255,255,255,.12)'); q.addColorStop(.7, 'rgba(255,255,255,.25)'); q.addColorStop(.9, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(24, 23, 4, 0, 7); g.fill();
  return new THREE.CanvasTexture(c);
}

// The shore: a strip along every lake edge. Wet mud outside, a sandy shallow that fades into deep water, thin foam lines that roll in.
function shoreStrip(lakes, U) {
  const pos = [], at = [], idx = [], seen = new Set(), key = (a, b) => [a, b].sort().join('|');
  for (const a of lakes) for (let i = 0, p = a.p, n = p.length; i < n; i += 2) { const j = (i + 2) % n, k = key(p[i].toFixed(1) + ',' + p[i + 1].toFixed(1), p[j].toFixed(1) + ',' + p[j + 1].toFixed(1)); if (seen.has(k)) seen.add('2' + k); seen.add(k); }
  for (const a of lakes) {
    const p = a.p, n = p.length / 2; let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
    const sg = area > 0 ? 1 : -1, nor = i => { const j = (i + 1) % n, x = p[j * 2] - p[i * 2], z = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(x, z) || 1; return [-z / l * sg, x / l * sg, l]; };
    let s = 0; const first = pos.length / 3;
    for (let q = 0; q <= n; q++) {
      const i = q % n, A = nor((i + n - 1) % n), B = nor(i), mx = A[0] + B[0], mz = A[1] + B[1], ml = Math.hypot(mx, mz) || 1, m = 1 / Math.max(.6, ml / 2), x = mx / ml * m, z = mz / ml * m;
      let w = 9; while (w > 1 && !pip(p[i * 2] + x * w * 1.6, p[i * 2 + 1] + z * w * 1.6, p)) w *= .6;
      for (const d of [-1.3, 0, w]) { pos.push(p[i * 2] + x * d, .015, p[i * 2 + 1] + z * d); at.push(d < 0 ? -1 : d / w, w); }
      if (q < n) { const j = (i + 1) % n, k = key(p[i * 2].toFixed(1) + ',' + p[i * 2 + 1].toFixed(1), p[j * 2].toFixed(1) + ',' + p[j * 2 + 1].toFixed(1)); const o = first + q * 3; if (!seen.has('2' + k)) for (const e of [0, 1]) idx.push(o + e, o + e + 1, o + e + 3, o + e + 1, o + e + 4, o + e + 3); s += B[2]; }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('shore', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(idx);
  const N = new Float32Array(pos.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), open = { value: 1 };
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = U.time; sh.uniforms.uOpen = open;
    sh.vertexShader = 'attribute vec2 shore; varying vec2 vS; varying vec2 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=shore; vP=position.xz;');
    sh.fragmentShader = `varying vec2 vS; varying vec2 vP; uniform float uT; uniform float uOpen;
      float sh1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
      float sn1(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sh1(i),sh1(i+vec2(1,0)),f.x),mix(sh1(i+vec2(0,1)),sh1(i+vec2(1,1)),f.x),f.y); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float big=sn1(vP*.45), mid=sn1(vP*1.7), fin=sn1(vP*7.), far=length(vViewPosition);
        float d=vS.x<0.?vS.x*1.3:vS.x*vS.y;                       // metres from the edge, minus is on land
        float w=d+(big-.5)*1.3+(mid-.5)*.5+sin(uT*.7+big*6.)*.16; // the waterline wanders and laps
        vec3 mud=mix(vec3(.085,.070,.048),vec3(.16,.135,.095),fin), sand=mix(vec3(.15,.150,.085),vec3(.055,.10,.080),smoothstep(0.,4.,w));
        float onLand=1.-smoothstep(-.12,.10,w), al=mix((1.-smoothstep(.0,min(vS.y,7.5),w))*.88,1.,onLand)*smoothstep(-1.25,-.55,d+(fin-.5)*.5+(mid-.5)*.4);
        float lace=smoothstep(.38,.72,sn1(vP*3.1+vec2(uT*.12,0.))*.6+fin*.4), roll=fract(w*.30+uT*.11+big*.6);
        float foam=smoothstep(.86,.97,roll)*(1.-smoothstep(.985,1.,roll))*(1.-smoothstep(1.,6.,w))*lace*.75;
        foam=max(foam,(1.-smoothstep(.05,.34,abs(w-.16)))*(.35+.65*lace)*.8)*(1.-smoothstep(60.,170.,far)*.7);
        diffuseColor.rgb=mix(mix(sand,mud,onLand),vec3(.80,.85,.86),foam*(1.-onLand)); diffuseColor.a=max(al,foam*(1.-onLand))*uOpen;`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);');
  };
  m.customProgramCacheKey = () => 'shore2';
  const mesh = new THREE.Mesh(g, m); mesh.name = 'lake-shore'; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.matrixAutoUpdate = false; mesh.userData.open = open; return mesh;
}

export class Water {
  constructor(G) {
    this.G = G;
    this.cars = new Map();     // Car -> { st, t, splashT, bubbleT, bobPh, y0 }
    this.breath = MAX_BREATH;
    this.inWater = false;
    this.swimming = false;
    this.sinking = false;
    this.sinkY = 0;
    this.under = false;
    this.depthNow = 0;
    this.wasCarWater = false;
    this.t = 0;
    this._dummy = new THREE.Object3D();
    this._rings = [];
    this._drops = [];
    this._bubbles = [];
    this._ringIdx = 0;
    this._dropIdx = 0;
    this._bubIdx = 0;
    this._shore = { d: 999, x: 0, z: 0, inWater: false };
    this._shoreT = 0;
    this._swimSfxT = 0;
    this._wasUnder = false;

    this.group = new THREE.Group();
    this.group.name = 'water-fx';
    this.group.frustumCulled = false;

    // Pooled ring waves (expanding flat rings on the water surface)
    const rGeo = new THREE.PlaneGeometry(2, 2);
    rGeo.rotateX(-Math.PI / 2);
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      map: foamRing(),
    });
    this.ringMesh = new THREE.InstancedMesh(rGeo, rMat, RING_POOL);
    this.ringMesh.frustumCulled = false;
    this.ringMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < RING_POOL; i++) {
      this._rings.push({ active: false, x: 0, z: 0, age: 0, life: 1, s0: 1, s1: 4 });
      this._hideInstance(this.ringMesh, i);
    }
    this.group.add(this.ringMesh);

    // Pooled splash drops / foam crown
    const dGeo = new THREE.IcosahedronGeometry(0.032, 1);
    const dMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    this.dropMesh = new THREE.InstancedMesh(dGeo, dMat, DROP_POOL);
    this.dropMesh.frustumCulled = false;
    this.dropMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < DROP_POOL; i++) {
      this._drops.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.7, s: 1 });
      this._hideInstance(this.dropMesh, i);
    }
    this.group.add(this.dropMesh);

    // Pooled underwater bubbles / drifting specks
    const bGeo = new THREE.BufferGeometry();
    this._bubPos = new Float32Array(BUBBLE_POOL * 3);
    for (let i = 0; i < BUBBLE_POOL; i++) {
      this._bubPos[i * 3 + 1] = -999;
      this._bubbles.push({ active: false, x: 0, y: -999, z: 0, vy: 0.8, age: 0, life: 2.0 });
    }
    bGeo.setAttribute('position', new THREE.BufferAttribute(this._bubPos, 3));
    const bMat = new THREE.PointsMaterial({
      color: 0xcff5ff,
      size: 0.1,
      map: bubbleDot(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.bubblePts = new THREE.Points(bGeo, bMat);
    this.bubblePts.frustumCulled = false;
    this.group.add(this.bubblePts);

    G.scene.add(this.group); if (G.ices?.length) { this.shore = shoreStrip(G.ices, G.U); G.scene.add(this.shore); }

    // Underwater DOM tint overlay (no render target, no side/accent borders)
    this.el = document.createElement('div');
    this.el.id = 'underwater';
    this.el.style.cssText =
      'position:fixed;inset:0;pointer-events:none;opacity:0;' +
      'transition:opacity 0.18s linear;' +
      'background:radial-gradient(ellipse at 50% 0%, rgba(74,168,164,0.62) 0%, rgba(14,78,90,0.86) 48%, rgba(3,24,34,0.98) 100%);';
    this.breathEl = document.createElement('div');
    this.breathEl.id = 'water-breath';
    this.breathEl.style.cssText =
      'position:fixed;left:50%;top:36%;transform:translateX(-50%);pointer-events:none;z-index:9;' +
      'display:none;color:#e6f9ff;font:600 13px/1.2 "Hind Vadodara",system-ui,sans-serif;' +
      'text-shadow:0 1px 4px rgba(0,0,0,0.75);letter-spacing:0.03em;';
    // right above the picture and under every text of the game
    G.r.domElement.after(this.el); document.body.append(this.breathEl);
  }

  _hideInstance(mesh, i) {
    this._dummy.position.set(0, -999, 0);
    this._dummy.scale.set(0.0001, 0.0001, 0.0001);
    this._dummy.updateMatrix();
    mesh.setMatrixAt(i, this._dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }

  // Distance to nearest edge of the water polygon containing (x, z), in metres.
  // Returns 0 if not in open water (or if frozen 'ice' in winter).
  depth(x, z) {
    const G = this.G;
    if (G.inside) return 0;
    const sf = G.surface(x, z);
    if (!sf || sf.k !== 'water') return 0;
    let minD = SHORE_SPAN;
    for (const a of G.ices || []) {
      const b = boxOf(a);
      if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue;
      if (!pip(x, z, a.p)) continue;
      const p = a.p;
      const n = p.length;
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n;
        const x0 = p[i], z0 = p[i + 1];
        const dx = p[j] - x0, dz = p[j + 1] - z0;
        const len2 = dx * dx + dz * dz || 1;
        let t = ((x - x0) * dx + (z - z0) * dz) / len2;
        if (t < 0) t = 0; else if (t > 1) t = 1;
        const d = Math.hypot(x - (x0 + dx * t), z - (z0 + dz * t));
        if (d < minD) minD = d;
      }
      return Math.min(MAX_DEPTH, (minD / SHORE_SPAN) * MAX_DEPTH);
    }
    return 0;
  }

  // Nearest edge point of any open-water polygon in G.ices. Reuses `out` (zero allocations).
  nearestShore(x, z, out = this._shore) {
    out.d = 999; out.x = x; out.z = z; out.inWater = false;
    const G = this.G;
    if (G.inside || SZ.sno.value > 0.85 || !G.ices?.length) return out;
    let minD2 = 999 * 999;
    for (const a of G.ices) {
      const b = boxOf(a);
      const cx = x < b[0] ? b[0] : x > b[2] ? b[2] : x;
      const cz = z < b[1] ? b[1] : z > b[3] ? b[3] : z;
      const bx = x - cx, bz = z - cz;
      if (bx * bx + bz * bz > minD2) continue;
      const p = a.p, n = p.length;
      if (pip(x, z, p)) out.inWater = true;
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n;
        const x0 = p[i], z0 = p[i + 1];
        const dx = p[j] - x0, dz = p[j + 1] - z0;
        const len2 = dx * dx + dz * dz || 1;
        let t = ((x - x0) * dx + (z - z0) * dz) / len2;
        if (t < 0) t = 0; else if (t > 1) t = 1;
        const px = x0 + dx * t, pz = z0 + dz * t;
        const ex = x - px, ez = z - pz, d2 = ex * ex + ez * ez;
        if (d2 < minD2) { minD2 = d2; out.x = px; out.z = pz; }
      }
    }
    out.d = Math.sqrt(minD2);
    return out;
  }

  splash(x, z, power = 1, isCar = false) {
    const p = Math.max(0.4, Math.min(2.4, power));
    // Ring wave
    const r = this._rings[this._ringIdx++ % RING_POOL];
    r.active = true; r.x = x; r.z = z; r.age = 0;
    r.life = 0.8 + p * 0.45;
    r.s0 = isCar ? 1.0 : 0.45;
    r.s1 = isCar ? (3.2 + p * 2.4) : (1.4 + p * 1.1);

    // Crown of drops
    const count = Math.min(90, Math.round((isCar ? 44 : 10) * p));
    for (let i = 0; i < count; i++) {
      const d = this._drops[this._dropIdx++ % DROP_POOL];
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const spd = (isCar ? 2.4 : 1.1) * p * (0.65 + Math.random() * 0.65);
      d.active = true;
      d.x = x + Math.cos(ang) * (isCar ? 0.8 : 0.25);
      d.y = 0.12;
      d.z = z + Math.sin(ang) * (isCar ? 0.8 : 0.25);
      d.vx = Math.cos(ang) * spd;
      d.vy = (isCar ? 3.6 : 1.6) * p * (0.7 + Math.random() * 0.6);
      d.vz = Math.sin(ang) * spd;
      d.age = 0;
      d.life = 0.9 + Math.random() * 0.7;
      d.s = (isCar ? 1.25 : 0.65) * (0.7 + Math.random() * 0.6);
    }

    // a sheet of spray thrown up and out, from the game's own soft particles
    const fx = this.G.fx, m = Math.round((isCar ? 60 : 8) * p);
    for (let i = 0; i < m; i++) { const a = Math.random() * 6.283, o = isCar ? .5 + Math.random() * .8 : .2, v = (isCar ? 2.6 : .8) * p * (.4 + Math.random());
      fx.emit(x + Math.cos(a) * o, .15, z + Math.sin(a) * o, Math.cos(a) * v, (isCar ? 3.4 : 1.7) * p * (.35 + Math.random() * .75), Math.sin(a) * v, isCar ? .3 + Math.random() ** 2 * .9 : .14 + Math.random() * .14, isCar ? 1 : .6, .7, 4, 6.5); }

    // Sound: distinct car splash (deep thump + spray) vs person splash
    if (!this.G.demo) {
      this.G.sfx(isCar ? 'splash_car' : 'splash', { x, z, vx: 0, vz: 0 });
    }
  }

  bubble(x, y, z, count = 1) {
    for (let i = 0; i < count; i++) {
      const b = this._bubbles[this._bubIdx++ % BUBBLE_POOL];
      b.active = true;
      b.x = x + (Math.random() - 0.5) * 0.8;
      b.y = y + (Math.random() - 0.5) * 0.25;
      b.z = z + (Math.random() - 0.5) * 0.8;
      b.vy = 0.55 + Math.random() * 0.85;
      b.age = 0;
      b.life = 1.1 + Math.random() * 1.4;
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
    this.inWater = false;
    this.swimming = false;
    this.sinking = false;
    this.sinkY = 0;
    this.under = false;
    this.depthNow = 0;
    this.wasCarWater = false;
    this.el.style.opacity = '0';
    this.breathEl.style.display = 'none';
    const P = this.G.player;
    if (P) { P.y = 0; }
    this.camY = 0;
    // a car that is in the lake stays lost: the player steps out of it first
    for (const c of [...this.cars.keys()]) this._removeCar(c);
  }

  _removeCar(c) {
    const G = this.G;
    this.cars.delete(c);
    if (G.homeCar === c) G.homeCar = null;
    if (G.player.car === c) {
      G.exit(true);
    }
    if (G.traffic?.cars) {
      const i = G.traffic.cars.indexOf(c);
      if (i >= 0) G.traffic.cars.splice(i, 1);
    }
    if (!c.gone) c.remove();
    this.cars.delete(c);
  }

  update(dt) {
    if (this.shore) { const o = Math.max(0, 1 - SZ.sno.value * 2); this.shore.userData.open.value = o; this.shore.visible = o > 0; }
    if (!(dt > 0)) return;
    const G = this.G;
    this.t += dt;

    // 1. Track player's car if in water (AI cars never sink)
    const pc = G.player?.car;
    if (pc && !G.inside && !G.demo) {
      const d = this.depth(pc.x, pc.z);
      if (d > 0.12 && !this.cars.has(pc)) {
        const spd = Math.hypot(pc.vx, pc.vz);
        const noseX = pc.x + Math.sin(pc.yaw) * (pc.spec.length * 0.42);
        const noseZ = pc.z + Math.cos(pc.yaw) * (pc.spec.length * 0.42);
        this.splash(noseX, noseZ, Math.max(0.7, spd / 8), true);
        if (d > CAR_FLOAT_D) {
          this.cars.set(pc, { st: 'float', t: 0, bubbleT: 0, splashT: 0.35, bobPh: Math.random() * 6.28 });
          pc.dead = 1; pc.wet = 1;
          G.eng?.stop?.();
        }
      } else if (d > 0.12 && d <= CAR_FLOAT_D && !this.cars.has(pc)) {
        // Shallow edge: strong drag, still drivable back out
        const k = Math.exp(-dt * (1.1 + d * 2.2));
        pc.vx *= k; pc.vz *= k;
      }
      this.depthNow = d;
      this.wasCarWater = d > 0.12;
    }

    // 2. Update all floating / sinking cars
    for (const [c, s] of this.cars) {
      if (c.gone) { this.cars.delete(c); continue; }
      const d = this.depth(c.x, c.z);
      // If somehow driven back onto shallow land while still floating
      if (s.st === 'float' && d <= 0.1) {
        c.y = 0; c.pitch = 0; c.wet = 0;
        this.cars.delete(c);
        continue;
      }

      s.t += dt;
      // Heavy water drag
      const drag = Math.exp(-dt * (s.st === 'float' ? .55 : 1.6));
      c.vx *= drag; c.vz *= drag;
      c.x += c.vx * dt; c.z += c.vz * dt;
      c.dead = 1;
      if (G.player.car === c) {
        G.player.x = c.x; G.player.z = c.z;
        G.player.vx = c.vx; G.player.vz = c.vz;
      }

      s.bubbleT -= dt;
      s.splashT -= dt;
      const noseX = c.x + Math.sin(c.yaw) * (c.spec.length * 0.35);
      const noseZ = c.z + Math.cos(c.yaw) * (c.spec.length * 0.35);

      const v = Math.hypot(c.vx, c.vz);
      if (v > 2.5 && !c.gone) for (const sd of [-1, 1]) for (let n = Math.min(4, Math.ceil(v * dt * 14)); n--;) {
        const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), o = c.spec.width * .5, f = c.spec.length * (.46 - Math.random() * .3), q = v * (.22 + Math.random() * .2);
        G.fx.emit(c.x + sn * f + cs * o * sd, .1, c.z + cs * f - sn * o * sd, c.vx * .5 + cs * sd * q, v * (.18 + Math.random() * .22), c.vz * .5 - sn * sd * q, .26 + Math.random() ** 2 * .7, .8, .7, 4, 6.5);
      }

      if (s.st === 'float') {
        const bob = Math.sin(this.t * 2.5 + s.bobPh) * 0.08;
        c.y = -0.28 + bob;
        c.pitch = 0.22 + Math.sin(this.t * 1.9 + s.bobPh) * 0.04;
        if (s.splashT <= 0) {
          s.splashT = 0.55;
          this.splash(noseX, noseZ, 0.55, true);
        }
        if (s.t >= FLOAT_TIME) {
          s.st = 'sink';
          s.t = 0;
          this.splash(c.x, c.z, 0.85, true);
        }
      } else {
        // Sinking nose first (~6 s to be gone)
        const p = Math.min(1, s.t / SINK_TIME);
        const eased = p * p * 0.65 + p * 0.35;
        c.y = -0.28 - eased * Math.max(4.6, d + 0.6);
        c.pitch = 0.22 + eased * 0.42;
        if (s.bubbleT <= 0) {
          s.bubbleT = 0.14;
          this.bubble(noseX, c.y + 0.55, noseZ, 3);
        }
        if (p >= .72 && G.player.car === c) this.drown();
        if (p >= 1) {
          if (G.player.car === c) { c.sync(dt); continue; }   // gone when the screen is dark, see reset()
          this._removeCar(c);
          continue;
        }
      }
      c.sync(dt);
    }

    // 3. Player on foot in water
    const P = G.player;
    if (P && !P.car && !G.inside && !G.demo && !G.plane?.on && !G.rail?.riding) {
      const d = this.depth(P.x, P.z);
      this.depthNow = d;
      if (d > 0.05) {
        const wasIn = this.inWater;
        this.inWater = true;
        if (!wasIn) this.splash(P.x, P.z, 0.8, false);

        if (d < WADE_DEPTH) {
          // Wading: slow down with depth, feet on bed
          this.swimming = false;
          this.breath = Math.min(MAX_BREATH, this.breath + dt * 4);
          const slow = Math.max(0.45, 1 - (d / WADE_DEPTH) * 0.52);
          P.vx *= slow; P.vz *= slow;
          P.y = -d * 0.78;
        } else {
          // Deep water: swim slowly at surface with bob
          this.swimming = true;
          P.vx *= 0.68; P.vz *= 0.68;
          const bob = Math.sin(this.t * 2.8) * 0.08;
          if (!this.sinking) {
            P.y = -WADE_DEPTH * 0.88 + bob;
            this.breath = Math.max(0, this.breath - dt);
            if (Math.random() < dt * 2.2) this.bubble(P.x, P.y + 0.9, P.z, 1);
            if (this.breath <= 0) this.drown();
          } else {
            this.sinkY -= dt * 0.85;
            P.y = -WADE_DEPTH * 0.88 + this.sinkY;
            if (Math.random() < dt * 8) this.bubble(P.x, P.y + 1.1, P.z, 2);
          }
        }
        G.me.group.position.set(P.x, P.y, P.z);
      } else {
        if (this.inWater) {
          this.inWater = false;
          this.swimming = false;
          this.breath = MAX_BREATH;
          if (!this.sinking) P.y = 0;
        }
      }
    } else if (pc && this.cars.has(pc)) {
      const s = this.cars.get(pc);
      if (s.st === 'sink') {
        this.breath = Math.max(0, this.breath - dt * (pc.y < -1.1 ? 2.5 : 0.6));
      }
    } else if (!this.inWater) {
      this.breath = Math.min(MAX_BREATH, this.breath + dt * 6);
    }

    const sunk = pc && this.cars.has(pc) ? Math.max(pc.y - 1.6, Math.min(0, pc.y + .7) * 2.4) : this.sinking && this.swimming ? this.sinkY - 1.1 : 0;
    this.camY = (this.camY || 0) + (sunk - (this.camY || 0)) * (1 - Math.exp(-dt * 3));

    // 4. Underwater camera tint & breath indicator
    const camY = G.cam?.position?.y ?? 2;
    const inLakeCam = this.depthNow > 0.08 && camY < 0.02;
    this.under = inLakeCam;
    if (inLakeCam) {
      const k = Math.min(1, Math.max(0.8, 0.8 + (0.02 - camY) / 12));
      this.el.style.opacity = k.toFixed(2);
      if (Math.random() < dt * 10) {
        this.bubble(G.cam.position.x + (Math.random() - 0.5) * 4, camY - 1.2, G.cam.position.z + (Math.random() - 0.5) * 4, 1);
      }
    } else {
      this.el.style.opacity = '0';
    }

    // 4b. Lake ambience sound (nearest shore computed at most 4 Hz; underwater flip is immediate)
    this._shoreT -= dt;
    const underFlip = inLakeCam !== this._wasUnder;
    this._wasUnder = inLakeCam;
    if ((this._shoreT <= 0 || underFlip) && G.audio?.setWater) {
      this._shoreT = 0.25;
      const fx = G.focus?.x ?? P?.x ?? 0, fz = G.focus?.z ?? P?.z ?? 0;
      const sh = this.nearestShore(fx, fz, this._shore);
      G.audio.setWater({ d: sh.inWater ? 0 : sh.d, x: sh.x, z: sh.z, under: inLakeCam, swimming: this.swimming, winter: SZ.sno.value > 0.85 });
    }
    if (this.swimming && !this.sinking && !inLakeCam && !G.demo) {
      this._swimSfxT -= dt;
      if (this._swimSfxT <= 0) {
        this._swimSfxT = 0.85;
        G.sfx('swim_stroke', { x: P.x, z: P.z, vx: 0, vz: 0 });
      }
    } else {
      this._swimSfxT = 0.2;
    }

    if ((this.swimming || (pc && this.cars.has(pc) && this.breath < MAX_BREATH - 0.5)) && !G.dying) {
      this.breathEl.style.display = 'block';
      const sec = Math.ceil(this.breath);
      this.breathEl.textContent = G.set?.lang === 'en' ? `Breath ${sec}s` : `શ્વાસ ${sec} સે`;
    } else {
      this.breathEl.style.display = 'none';
    }

    // 5. Animate pooled rings
    let ringDirty = false;
    for (let i = 0; i < RING_POOL; i++) {
      const r = this._rings[i];
      if (!r.active) continue;
      ringDirty = true;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        this._hideInstance(this.ringMesh, i);
        continue;
      }
      const p = r.age / r.life;
      const sc = r.s0 + (r.s1 - r.s0) * p;
      this._dummy.position.set(r.x, 0.06, r.z);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.set(sc, 1, sc);
      this._dummy.updateMatrix();
      this.ringMesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (ringDirty) this.ringMesh.instanceMatrix.needsUpdate = true;

    // 6. Animate pooled splash drops
    let dropDirty = false;
    for (let i = 0; i < DROP_POOL; i++) {
      const d = this._drops[i];
      if (!d.active) continue;
      dropDirty = true;
      d.age += dt;
      if (d.age >= d.life || d.y < -0.2) {
        d.active = false;
        this._hideInstance(this.dropMesh, i);
        continue;
      }
      d.vy -= 9.8 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      const sc = d.s * (1 - d.age / d.life * 0.5);
      this._dummy.position.set(d.x, d.y, d.z);
      this._dummy.scale.set(sc, sc, sc);
      this._dummy.updateMatrix();
      this.dropMesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (dropDirty) this.dropMesh.instanceMatrix.needsUpdate = true;

    // 7. Animate pooled bubbles
    let bubDirty = false;
    for (let i = 0; i < BUBBLE_POOL; i++) {
      const b = this._bubbles[i];
      if (!b.active) continue;
      bubDirty = true;
      b.age += dt;
      if (b.age >= b.life || b.y > 0.05) {
        b.active = false;
        this._bubPos[i * 3 + 1] = -999;
        continue;
      }
      b.y += b.vy * dt;
      b.x += Math.sin(this.t * 4 + i) * dt * 0.18;
      this._bubPos[i * 3] = b.x;
      this._bubPos[i * 3 + 1] = b.y;
      this._bubPos[i * 3 + 2] = b.z;
    }
    if (bubDirty) this.bubblePts.geometry.attributes.position.needsUpdate = true;
  }
}
