// Real-time snow tracks: one small top-down toroidal texture around the player,
// stamped in a single instanced draw call by car wheels (player + nearby traffic)
// and alternating player footprints (in step with footsteps.js), faded as snow falls.
// Skipped completely on Low and in summer/rain (no pass, no shader read).
import * as THREE from 'three';
import { LEAN } from './lean.js';
import { SZ } from './season.js';

const RES = 1024;          // 1024x1024 RGBA8 (4 MB) -> 6.25 cm/texel
const SIZE = 64;           // 64m x 64m rolling box (32m radius around focus)
const HALF = SIZE * 0.5;
const INV = 1 / SIZE;
const TEXEL = SIZE / RES;  // 0.0625 m (exact power of two)
const MAX_STAMPS = 160;    // plenty for player + nearby traffic wheels + footprints + wrap copies
const NEUTRAL_G = 128 / 255;

function makeDummy() {
  const d = new Uint8Array([0, 128, 128, 255]);
  const t = new THREE.DataTexture(d, 1, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

const STAMP_VS = /* glsl */`
attribute vec4 aP; // x0, z0, x1, z1 (world XZ)
attribute vec4 aD; // halfW, depth, kind (0 strip, 1 cap, 2 boot), phase
attribute vec4 aT; // uOff, vOff (in tile UV), len, s0
varying vec2 vUV;
varying vec2 vDir;
varying vec2 vPerp;
varying vec4 vD;
varying float vLen;
varying float vS0;
void main() {
  vec2 p0 = aP.xy, p1 = aP.zw;
  vec2 d = p1 - p0;
  float l = max(length(d), 1e-4);
  vec2 dir = d / l;
  vec2 perp = vec2(dir.y, -dir.x);
  // position.x in [-1, 1], position.y in [0, 1]
  float halfW = aD.x;
  vec2 wxz;
  if (aD.z > 1.5) {
    // boot print centered at p0, facing dir
    wxz = p0 + perp * (position.x * halfW) + dir * ((position.y * 2.0 - 1.0) * halfW * 1.45);
  } else if (aD.z > 0.5) {
    // rounded tyre end cap centered at p0
    wxz = p0 + perp * (position.x * halfW) + dir * ((position.y * 2.0 - 1.0) * halfW);
  } else {
    // continuous tyre strip from p0 to p1
    wxz = mix(p0, p1, position.y) + perp * (position.x * halfW);
  }
  vec2 uv = wxz * ${INV.toFixed(6)} - aT.xy;
  vUV = vec2(position.x, position.y);
  vDir = dir;
  vPerp = perp;
  vD = aD;
  vLen = aT.z;
  vS0 = aT.w;
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}
`;

const STAMP_FS = /* glsl */`
varying vec2 vUV;
varying vec2 vDir;
varying vec2 vPerp;
varying vec4 vD;
varying float vLen;
varying float vS0;

float tyreH(float u, float s, float dk, out float depth) {
  float au = abs(u);
  // Crisp flat-bottomed tyre groove with twin inner rib channels + subtle winter tread hint (no wavy corrugation)
  float fl = 1.0 - smoothstep(0.40, 0.58, au);
  float rib = (cos(u * 15.5) * 0.085 + sin(s * 26.0 + au * 4.5) * 0.042) * (1.0 - smoothstep(0.36, 0.54, au));
  depth = clamp(fl * (0.94 + rib), 0.0, 1.0) * dk;
  // Softly defined pushed-up snow berms along both outer edges (no blown-out chalk edge in low sun)
  float rim = exp(-pow((au - 0.70) / 0.145, 2.0)) * 0.76 * dk;
  return rim * 0.48 - depth;
}

float bootH(vec2 p, float side, float dk, out float depth) {
  // Solid deep boot hollow (wide enough for ~3 texels so LinearFilter keeps the center dark, weak rim so no bright rings)
  float toe = length((p - vec2(side * 0.04, 0.30)) / vec2(0.58, 0.56)) - 1.0;
  float heel = length((p - vec2(-side * 0.02, -0.40)) / vec2(0.46, 0.42)) - 1.0;
  float sd = min(toe, heel);
  float lug = sin(p.y * 16.0) * 0.04 * (1.0 - smoothstep(-0.25, 0.0, sd));
  depth = clamp((1.0 - smoothstep(-0.18, 0.14, sd)) * (1.0 + lug), 0.0, 1.0) * dk;
  float rim = exp(-pow((sd - 0.16) / 0.14, 2.0)) * 0.18 * dk;
  return rim * 0.12 - depth;
}

void main() {
  float dk = vD.y, kind = vD.z, phase = vD.w;
  float d = 0.0, rim = 0.0;
  vec2 slope = vec2(0.0);

  if (kind > 1.5) {
    // Boot print (sole centered cleanly inside quad so full heel + toe read clearly at 2-8m)
    vec2 p = vec2(vUV.x, (vUV.y * 2.0 - 1.0) * 1.05);
    float d0 = 0.0, dx = 0.0, dy = 0.0;
    float h0 = bootH(p, phase, dk, d0);
    float hX = bootH(p + vec2(0.08, 0.0), phase, dk, dx);
    float hY = bootH(p + vec2(0.0, 0.08), phase, dk, dy);
    float slX = clamp(-(hX - h0) / 0.08 * 0.65, -1.0, 1.0);
    float slY = clamp(-(hY - h0) / 0.08 * 0.65, -1.0, 1.0);
    d = d0;
    float toe = length((p - vec2(phase * 0.04, 0.30)) / vec2(0.58, 0.56)) - 1.0;
    float heel = length((p - vec2(-phase * 0.02, -0.40)) / vec2(0.46, 0.42)) - 1.0;
    rim = exp(-pow((min(toe, heel) - 0.16) / 0.14, 2.0)) * 0.18 * dk;
    slope = vPerp * slX + vDir * slY;
  } else if (kind > 0.5) {
    // Soft rounded tyre end cap
    float u = vUV.x, v = vUV.y * 2.0 - 1.0;
    float r = length(vec2(u, v));
    if (r > 1.0) discard;
    float d0 = 0.0, d1 = 0.0;
    float h0 = tyreH(r, vS0, dk, d0);
    float h1 = tyreH(r + 0.04, vS0, dk, d1);
    float sl = clamp(-(h1 - h0) / 0.04 * 0.42, -1.0, 1.0);
    vec2 rad = (vPerp * u + vDir * v) / max(r, 1e-4);
    d = d0 * phase;
    rim = exp(-pow((r - 0.72) / 0.165, 2.0)) * dk * phase;
    slope = rad * sl * phase;
  } else {
    // Continuous tyre strip (no longitudinal rim, tiles seamlessly segment to segment)
    float u = vUV.x, s = vS0 + vUV.y * vLen;
    float d0 = 0.0, dL = 0.0, dR = 0.0;
    float hL = tyreH(u - 0.04, s, dk, dL);
    float hR = tyreH(u + 0.04, s, dk, dR);
    tyreH(u, s, dk, d0);
    float sl = clamp(-(hR - hL) / 0.08 * 0.46, -1.0, 1.0);
    // Subtle longitudinal slope from lug modulation
    float lugS = -cos(s * 26.0 + abs(u) * 4.5) * 0.055 * (1.0 - smoothstep(0.30, 0.52, abs(u))) * dk;
    d = d0;
    rim = exp(-pow((abs(u) - 0.72) / 0.165, 2.0)) * dk;
    slope = vPerp * sl + vDir * lugS;
  }

  float al = smoothstep(0.0, 0.15, max(d, rim * 0.85));
  if (al < 0.01) discard;
  vec2 sEnc = clamp(vec2(${NEUTRAL_G.toFixed(6)}) + slope * 0.49, 0.0, 1.0);
  gl_FragColor = vec4(clamp(d, 0.0, 1.0), sEnc.x, sEnc.y, al);
}
`;

const FADE_VS = 'void main(){gl_Position=vec4(position.xy,0.,1.);}';
const FADE_FS = `uniform float uFade; void main(){gl_FragColor=vec4(0.,${NEUTRAL_G.toFixed(6)},${NEUTRAL_G.toFixed(6)},uFade);}`;

export class SnowTracks {
  constructor(G) {
    this.G = G;
    this.dummy = makeDummy();
    this.active = false;
    this.rt = null;
    this.ix = 0;
    this.iz = 0;
    this.primed = false;
    this.fadeAcc = 0;
    this.lastW = new Map();
    this.pending = []; // queued footprints & extra stamps
    this.count = 0;
    this.savedCol = new THREE.Color();
    this.neutralCol = new THREE.Color(0, NEUTRAL_G, NEUTRAL_G);

    // Shared uniforms read by src/world.js ground shader (reuse G.U objects if already created)
    const U = G.U || {};
    this.u = {
      tTrack: U.tTrack || { value: this.dummy },
      uTrack: U.uTrack || { value: new THREE.Vector4(0, 0, INV, HALF) },
      uTrackOn: U.uTrackOn || { value: 0 },
    };
    this.u.tTrack.value = this.dummy;
    this.u.uTrack.value.set(0, 0, INV, HALF);
    this.u.uTrackOn.value = 0;
    if (G.U) Object.assign(G.U, this.u);
  }

  get allowed() {
    const G = this.G;
    return !LEAN && !G.thin && G.set?.q !== 'low';
  }

  init() {
    if (this.rt || !this.allowed) return;
    const rt = this.rt = new THREE.WebGLRenderTarget(RES, RES, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    });
    rt.texture.flipY = false;

    // Instanced unit quad for stamps
    const base = new THREE.PlaneGeometry(2, 1);
    base.translate(0, 0.5, 0); // x in [-1, 1], y in [0, 1]
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.getAttribute('position'));
    base.dispose();

    this.aP = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STAMPS * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aD = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STAMPS * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aT = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STAMPS * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aP', this.aP);
    g.setAttribute('aD', this.aD);
    g.setAttribute('aT', this.aT);
    g.instanceCount = 0;

    this.stampMat = new THREE.ShaderMaterial({
      vertexShader: STAMP_VS,
      fragmentShader: STAMP_FS,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      transparent: true,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    });
    this.stampMesh = new THREE.Mesh(g, this.stampMat);
    this.stampMesh.frustumCulled = false;
    this.stampScene = new THREE.Scene();
    this.stampScene.add(this.stampMesh);

    this.fadeMat = new THREE.ShaderMaterial({
      uniforms: { uFade: { value: 0 } },
      vertexShader: FADE_VS,
      fragmentShader: FADE_FS,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      transparent: true,
      blending: THREE.NormalBlending,
    });
    const fq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fadeMat);
    fq.frustumCulled = false;
    this.fadeScene = new THREE.Scene();
    this.fadeScene.add(fq);

    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  // Compile both tiny shaders during loading so nothing hitches during play.
  prewarm() {
    if (!this.allowed) return;
    this.init();
    const r = this.G.r;
    if (!r || !this.rt) return;
    const prevRT = r.getRenderTarget();
    const prevAuto = r.autoClear;
    const prevSc = r.getScissorTest();
    const prevA = r.getClearAlpha();
    r.getClearColor(this.savedCol);
    r.autoClear = false;
    r.setRenderTarget(this.rt);
    r.setScissorTest(false);
    r.setClearColor(this.neutralCol, 1);
    r.clear(true, false, false);
    this.count = 0;
    this.pushStamp(0, 0, 0.2, 0, 0.2, 0, 0, 1, 0);
    this.stampMesh.geometry.instanceCount = this.count;
    this.aP.needsUpdate = this.aD.needsUpdate = this.aT.needsUpdate = true;
    r.render(this.stampScene, this.cam);
    this.fadeMat.uniforms.uFade.value = 1;
    r.render(this.fadeScene, this.cam);
    // Leave completely clean neutral buffer
    r.clear(true, false, false);
    r.setScissorTest(prevSc);
    r.setClearColor(this.savedCol, prevA);
    r.autoClear = prevAuto;
    r.setRenderTarget(prevRT);
    this.count = 0;
    this.primed = false;
  }

  // Called by Footsteps when player foot hits snowy ground (foot: 0 = left, 1 = right)
  footprint(x, z, yaw, foot, strength = 0.85) {
    if (!this.active || this.G.inside || this.pending.length > 24) return;
    const side = foot === 0 ? -1 : 1; // left=-1, right=+1
    this.pending.push([x, z, yaw, side, strength]);
  }

  pushStamp(x0, z0, x1, z1, halfW, depth, kind, phase, s0) {
    const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
    const baseU = Math.floor(cx * INV), baseV = Math.floor(cz * INV);
    const len = Math.hypot(x1 - x0, z1 - z0);
    const pad = Math.max(halfW * 1.6, len * 0.55) * INV;
    const fx = cx * INV - baseU, fz = cz * INV - baseV;
    const oXs = fx < pad ? [0, -1] : fx > 1 - pad ? [0, 1] : [0];
    const oZs = fz < pad ? [0, -1] : fz > 1 - pad ? [0, 1] : [0];
    for (const ox of oXs) for (const oz of oZs) {
      if (this.count >= MAX_STAMPS) return;
      const i = this.count++ * 4;
      this.aP.array[i] = x0;
      this.aP.array[i + 1] = z0;
      this.aP.array[i + 2] = x1;
      this.aP.array[i + 3] = z1;
      this.aD.array[i] = halfW;
      this.aD.array[i + 1] = depth;
      this.aD.array[i + 2] = kind;
      this.aD.array[i + 3] = phase;
      this.aT.array[i] = baseU + ox;
      this.aT.array[i + 1] = baseV + oz;
      this.aT.array[i + 2] = len;
      this.aT.array[i + 3] = s0;
    }
  }

  // Clear wrapped texel strip [x0..x0+w, y0..y0+h] in neutral (0, 128/255, 128/255, 1)
  clearStrip(r, px, py, pw, ph) {
    if (pw <= 0 || ph <= 0) return;
    const sx = ((px % RES) + RES) % RES;
    const sy = ((py % RES) + RES) % RES;
    const xRuns = sx + pw <= RES ? [[sx, pw]] : [[sx, RES - sx], [0, sx + pw - RES]];
    const yRuns = sy + ph <= RES ? [[sy, ph]] : [[sy, RES - sy], [0, sy + ph - RES]];
    for (const [x, w] of xRuns) for (const [y, h] of yRuns) {
      r.setScissor(x, y, w, h);
      r.clear(true, false, false);
    }
  }

  update(dt) {
    const G = this.G;
    const want = this.allowed && !G.inside && SZ.sno.value > 0.08;
    if (!want) {
      if (this.active) {
        this.active = false;
        this.u.uTrackOn.value = 0;
        this.u.tTrack.value = this.dummy;
        this.lastW.clear();
        this.pending.length = 0;
        this.primed = false;
      }
      return;
    }
    this.init();
    if (!this.rt) return;

    if (!this.active) {
      this.active = true;
      this.u.tTrack.value = this.rt.texture;
      this.u.uTrackOn.value = 1;
    }

    const F = G.focus;
    const ix = Math.round(F.x / TEXEL), iz = Math.round(F.z / TEXEL);
    const cx = ix * TEXEL, cz = iz * TEXEL;
    this.u.uTrack.value.set(cx, cz, INV, HALF);

    // Collect car wheel stamps (player + nearby traffic)
    this.count = 0;
    const me = G.player.car;
    const cars = G.multi?.driven ? G.multi.driven(!me || G.traffic.cars.includes(me) ? G.traffic.cars : [...G.traffic.cars, me]) : [...G.traffic.cars, ...(me ? [me] : [])];
    const now = G.time;
    const halfBox = HALF - 1.5;

    for (const c of cars) {
      if (Math.abs(c.x - cx) > halfBox || Math.abs(c.z - cz) > halfBox) continue;
      const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw);
      const wb = (c.spec?.wheelbase || 2.6) * 0.5;
      const bike = !!c.spec?.twoWheeler;
      const tr = bike ? 0 : (c.r || (c.spec?.width || 1.8) * 0.5) * 0.8;
      const halfW = bike ? 0.13 : Math.max(0.22, Math.min(0.33, (c.spec?.width || 1.8) * 0.128));
      const dk = c === me ? 0.96 : 0.84;
      const wheels = bike ? [[0, -wb, 0], [1, wb, 0]] : [[0, -wb, tr], [1, -wb, -tr], [2, wb, tr], [3, wb, -tr]];
      const uid = c.uid || 0;
      for (const [k, f, l] of wheels) {
        const wx = c.x + sn * f + cs * l;
        const wz = c.z + cs * f - sn * l;
        const id = uid * 4 + k;
        let L = this.lastW.get(id);
        if (!L || now - L.t > 0.6 || Math.hypot(wx - L.x, wz - L.z) > 4.0) {
          this.lastW.set(id, { x: wx, z: wz, t: now, s: 0, warm: 0 });
          this.pushStamp(wx, wz, wx + sn * 0.05, wz + cs * 0.05, halfW, dk * 0.6, 1, 0.5, 0);
          continue;
        }
        const d = Math.hypot(wx - L.x, wz - L.z);
        if (d < 0.09) { L.t = now; continue; }
        // Only draw front wheels slightly lighter than rear; rear wheels deepen/pack cleanly
        const depth = (k < 2 ? dk : dk * 0.72) * Math.min(1, 0.45 + L.warm * 0.55);
        this.pushStamp(L.x, L.z, wx, wz, halfW, depth, 0, 1, L.s);
        L.x = wx; L.z = wz; L.t = now; L.s += d; L.warm = Math.min(1, L.warm + d * 0.8);
      }
    }

    // Periodically prune stale wheels
    if (this.lastW.size > 96) {
      for (const [id, L] of this.lastW) if (now - L.t > 2.0) this.lastW.delete(id);
    }

    // Player footprints from Footsteps
    for (const [x, z, yaw, side, str] of this.pending) {
      if (Math.abs(x - cx) < halfBox && Math.abs(z - cz) < halfBox) {
        const a = yaw - side * 0.10; // natural slight toe-out (yaw rotates +Z toward +X)
        const sn = Math.sin(a), cs = Math.cos(a);
        this.pushStamp(x, z, x + sn * 0.1, z + cs * 0.1, 0.155, str, 2, -side, 0);
      }
    }
    this.pending.length = 0;

    // Accumulate fade: persistent when clear (~330s), fills in gradually as snow falls (~35s in blizzard)
    const fall = G.sky?.w?.fall || 0;
    const rate = fall > 0.02 ? 0.004 + fall * 0.024 : 0.0015;
    this.fadeAcc += dt * rate;
    const doFade = this.fadeAcc >= 0.02;

    const dx = ix - this.ix, dz = iz - this.iz;
    const needClear = !this.primed || dx !== 0 || dz !== 0;
    if (!needClear && !doFade && this.count === 0) return;

    const r = G.r;
    const prevRT = r.getRenderTarget();
    const prevAuto = r.autoClear;
    const prevSc = r.getScissorTest();
    const prevA = r.getClearAlpha();
    r.getClearColor(this.savedCol);
    r.autoClear = false;
    r.setRenderTarget(this.rt);
    r.setClearColor(this.neutralCol, 1);

    if (!this.primed || Math.abs(dx) >= RES || Math.abs(dz) >= RES) {
      r.setScissorTest(false);
      r.clear(true, false, false);
      this.primed = true;
      this.fadeAcc = 0;
    } else if (dx !== 0 || dz !== 0) {
      r.setScissorTest(true);
      const half = RES >> 1;
      if (dx > 0) this.clearStrip(r, this.ix + half, iz - half, Math.min(dx, RES), RES);
      else if (dx < 0) this.clearStrip(r, ix - half, iz - half, Math.min(-dx, RES), RES);
      if (dz > 0) this.clearStrip(r, ix - half, this.iz + half, RES, Math.min(dz, RES));
      else if (dz < 0) this.clearStrip(r, ix - half, iz - half, RES, Math.min(-dz, RES));
      r.setScissorTest(false);
    }
    this.ix = ix;
    this.iz = iz;

    if (doFade) {
      this.fadeMat.uniforms.uFade.value = Math.min(0.25, this.fadeAcc);
      this.fadeAcc = 0;
      r.render(this.fadeScene, this.cam);
    }

    if (this.count > 0) {
      this.stampMesh.geometry.instanceCount = this.count;
      const n = this.count * 4;
      this.aP.clearUpdateRanges(); this.aP.addUpdateRange(0, n); this.aP.needsUpdate = true;
      this.aD.clearUpdateRanges(); this.aD.addUpdateRange(0, n); this.aD.needsUpdate = true;
      this.aT.clearUpdateRanges(); this.aT.addUpdateRange(0, n); this.aT.needsUpdate = true;
      r.render(this.stampScene, this.cam);
    }

    r.setScissorTest(prevSc);
    r.setClearColor(this.savedCol, prevA);
    r.autoClear = prevAuto;
    r.setRenderTarget(prevRT);
  }
}
