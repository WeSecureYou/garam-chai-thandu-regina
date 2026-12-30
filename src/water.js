// What happens in the water: wading, swimming and diving, a car that floats, fills and goes down, splashes and wakes,
// bubbles, the light under the surface. Nobody drowns: out of air you come up coughing and make it to the bank, weak
// and cold. lake.js draws the lake, float.js is the car's physics, splash.js the thrown water, swim.js the strokes.
import * as THREE from 'three';
import { pip, boxOf } from './world.js';
import { SZ } from './season.js';
import { Lake, LEVEL, SHORE_MATH } from './lake.js';
import { Splash } from './splash.js';
import { floatSpec, floatStart, floatStep, sphereBuoyancy, COLUMNS, BED } from './float.js';
import { Swimmer, MODES, soak } from './swim.js';
import { Ice } from './ice.js';

const MAX_BREATH = 20.0;    // seconds of air with the head under
const SWIM_IN = 1.38, SWIM_OUT = 1.16; // water this deep: the feet leave the bed; this shallow: they find it again
const CAR_FLOAT_D = .62;    // water this deep at the middle of a car and it is afloat
const BUBBLES = 256;

const sat = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a), sm = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// wading: how high the water stands on the body [m], how much of the pace is left, the fastest anybody gets through it
const WADE = [[0, 1, 9], [.16, .92, 5.4], [.50, .64, 2.5], [.95, .42, 1.15], [1.30, .28, .72]];
const wade = (h, k) => { let i = 1; while (i < WADE.length - 1 && WADE[i][0] < h) i++; const a = WADE[i - 1], b = WADE[i]; return mix(a[k], b[k], sat((h - a[0]) / (b[0] - a[0]))); };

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

// The far bank: low sand/wet-rim strip continuing past lake-bed's radius (never floating above the water, no overlapping segment seams).
// Near the player, lake-bed + lake-near in src/lake.js handle the entire continuous sand-to-bed transition seamlessly.
function shoreStrip(lake) {
  const pos = [], at = [], idx = [];
  for (const [x0, z0, x1, z1] of lake.shore.edges) {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < .05) continue;
    let nx = -dz / l, nz = dx / l; if (lake.shore.inside((x0 + x1) / 2 + nx * .3, (z0 + z1) / 2 + nz * .3)) { nx = -nx; nz = -nz; } // now points at the land
    const o = pos.length / 3;
    for (const [x, z, s] of [[x0, z0, 0], [x1, z1, l]]) for (const [d, y] of [[-.25, -.005], [.15, .022], [1.2, .004], [2.8, -.030]]) { pos.push(x + nx * d, y, z + nz * d); at.push(d, s); }
    idx.push(o, o + 1, o + 4, o + 4, o + 1, o + 5, o + 1, o + 2, o + 5, o + 5, o + 2, o + 6, o + 2, o + 3, o + 6, o + 6, o + 3, o + 7);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('shore', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(idx);
  const N = new Float32Array(pos.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), open = { value: 1 };
  m.onBeforeCompile = sh => {
    const U = lake.U; sh.uniforms.uT = U.uT; sh.uniforms.uAmp = U.uAmp; sh.uniforms.uOpen = open; sh.uniforms.uCentre = U.uCentre; sh.uniforms.uR = U.uR; sh.uniforms.tN = U.tN; sh.uniforms.tBed = U.tBed;
    sh.vertexShader = 'attribute vec2 shore; varying vec2 vS; varying vec2 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=shore; vP=position.xz;');
    sh.fragmentShader = `varying vec2 vS; varying vec2 vP; uniform float uT, uOpen, uAmp, uR; uniform vec3 uCentre; uniform sampler2D tN, tBed;
      ${SHORE_MATH}
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        // Fade out inside lake-bed's coverage so near the player only the continuous lake-bed renders (zero double-blend seams).
        float farK=smoothstep(uR*.66,uR*.86,max(abs(vP.x-uCentre.x),abs(vP.y-uCentre.y)));
        if(farK<.01||uOpen<.01) discard;
        float sGeo=-vS.x+shoreWarp(tN,vP);
        vec3 sw=swashAt(tN,vP,uT,uAmp);
        vec3 col=texture2D(tBed,vP*.32).rgb;
        float wetBand=smoothstep(-sw.y-.22,-sw.y+.18,sGeo);
        col=mix(col,col*.42,wetBand);
        diffuseColor.rgb=col;
        float bankA=smoothstep(-.20,.18,vS.x)*(1.-smoothstep(1.2,2.6,vS.x));
        diffuseColor.a=bankA*farK*uOpen;`);
  };
  m.customProgramCacheKey = () => 'shore10';
  const mesh = new THREE.Mesh(g, m); mesh.name = 'lake-shore'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.renderOrder = 5.45; g.computeBoundingSphere(); mesh.userData.open = open; return mesh;
}

// Sparse natural tufts of reeds, sedge and shore grass placed patchily along the lake bank (summer/autumn only).
function shoreReeds(lake, thin) {
  const sRng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const h2 = (x, z, k = 0) => { const v = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  const r = sRng(419);
  const P = [], N = [], C = [];
  const blade = (ox, oz, h, w, yaw, lean, isPlume) => {
    const bx = Math.sin(yaw), bz = Math.cos(yaw), sx = bz, sz = -bx;
    const tone = .68 + r() * .48;
    const pt = (t, side) => {
      const tw = w * (1 - t * .86);
      const l = lean * t * t;
      return [ox + bx * l + sx * tw * side, h * t * (1 - .08 * t), oz + bz * l + sz * tw * side];
    };
    const A = pt(0, -1), B = pt(0, 1), D = pt(.52, -1), E = pt(.52, 1), T = pt(1, 0);
    const colAt = y => {
      const k = Math.max(0, Math.min(1, y / Math.max(h, .1)));
      if (isPlume && k > .72) return [.24 * tone, .14 * tone, .06 * tone];
      return [(.28 + .42 * k) * tone, (.38 + .32 * k) * tone, (.16 + .10 * k) * tone];
    };
    for (const v of [A, B, E, A, E, D, D, E, T]) {
      P.push(...v);
      N.push(sx * .22, .96, sz * .22);
      C.push(...colAt(v[1]));
    }
  };
  for (let i = 0; i < 8; i++) {
    const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * .28;
    const tall = i < 3;
    blade(Math.cos(a) * rad, Math.sin(a) * rad, tall ? .46 + r() * .38 : .22 + r() * .26, tall ? .012 + r() * .006 : .009 + r() * .005, r() * Math.PI * 2, (.06 + r() * .13) * (tall ? 1.05 : .78), tall && i < 2 && r() < .65);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: SZ.time, uGA: SZ.gA, uGB: SZ.gB });
    s.vertexShader = 'uniform float uT; uniform vec3 uGA, uGB; varying vec3 vTint;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 ip=vec2(0.);
      #ifdef USE_INSTANCING
      ip=instanceMatrix[3].xz;
      #endif
      float h=fract(sin(dot(floor(ip*3.),vec2(12.99,78.23)))*43758.55);
      float sway=max(0.,position.y);
      transformed.xz+=vec2(sin(uT*1.35+ip.x*.45+ip.y*.27),cos(uT*1.12+ip.y*.41))*sway*sway*.12;
      vTint=mix(uGA,uGB,h)*1.55+.22;`);
    s.fragmentShader = 'varying vec3 vTint;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=vTint;');
  };
  mat.customProgramCacheKey = () => 'lake-reeds-1';

  const mats = [], step = thin ? 3.2 : 1.7, maxN = thin ? 360 : 1400;
  const o = new THREE.Object3D();
  // Prioritize Wascana Lake shores so the park shoreline always has sparse natural reed/sedge clumps.
  const edges = lake.shore.edges.slice().sort((a, b) => {
    const da = Math.hypot((a[0] + a[2]) * .5, (a[1] + a[3]) * .5 - 1400);
    const db = Math.hypot((b[0] + b[2]) * .5, (b[1] + b[3]) * .5 - 1400);
    return da - db;
  });
  for (const [x0, z0, x1, z1] of edges) {
    if (mats.length >= maxN) break;
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 1.2) continue;
    let nx = -dz / l, nz = dx / l; if (lake.shore.inside((x0 + x1) / 2 + nx * .3, (z0 + z1) / 2 + nz * .3)) { nx = -nx; nz = -nz; }
    for (let s = .6; s < l - .4 && mats.length < maxN; s += step) {
      const px = x0 + dx * s / l, pz = z0 + dz * s / l;
      // Keep reeds patchy (open sandy/pebble beaches between clumps).
      const cluster = h2(Math.floor(px / 8), Math.floor(pz / 8), 11);
      if (cluster < .54) continue;
      if (h2(px, pz, 23) < .35) continue;
      const off = -.25 + h2(px, pz, 31) * 1.55;
      const X = px + nx * off + (h2(pz, px, 41) - .5) * .6, Z = pz + nz * off + (h2(px, pz, 43) - .5) * .6;
      // Avoid planting directly on top of roads/bridges
      if (lake.shore.roads.some(e => { const ex = e[2] - e[0], ez = e[3] - e[1], t = sat(((X - e[0]) * ex + (Z - e[1]) * ez) / (ex * ex + ez * ez || 1)); return Math.hypot(X - e[0] - ex * t, Z - e[1] - ez * t) < e[4] + 1.5; })) continue;
      const sc = .68 + h2(px, pz, 57) * .68;
      o.position.set(X, off < 0 ? -.02 : -.012, Z);
      o.rotation.set(0, h2(px, pz, 61) * 6.283, 0);
      o.scale.set(sc, sc * (.82 + h2(pz, px, 71) * .45), sc);
      o.updateMatrix();
      mats.push(o.matrix.clone());
    }
  }
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, mats.length));
  mesh.name = 'lake-reeds';
  mesh.count = mats.length;
  mats.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}

// Loose things that bob in the lake (driftwood logs, park marker buoys, weathered plank bits) using
// sphereBuoyancy ported from three-waterworks (src/buoyancy.ts, MIT). Reuses MeshStandardMaterial so no
// new shader is built in play; zero per-frame allocations.
class Bobbers {
  constructor(G, lake, thin) {
    this.G = G; this.lake = lake; this.thin = thin;
    this.group = new THREE.Group(); this.group.name = 'lake-bobbers';
    this.items = [];
    this._s0 = {}; this._s1 = {}; this._f = [0, 0, 0, 0];
    this._tmp = new THREE.Object3D();
    this._count = thin ? 8 : 18;
    const seed = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const rnd0 = seed(733);

    const logGeo = new THREE.CylinderGeometry(.055, .085, 1.35, 7); logGeo.rotateX(Math.PI / 2);
    // Give each driftwood log a subtle organic bend so it never reads as a straight cylinder
    { const p = logGeo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setX(i, p.getX(i) + Math.sin(z * 2.4) * .035); p.setY(i, p.getY(i) + Math.cos(z * 1.9) * .018); } logGeo.computeVertexNormals(); }
    const buoyGeo = new THREE.SphereGeometry(.145, 10, 8); buoyGeo.scale(1, 1.18, 1);
    const bandGeo = new THREE.CylinderGeometry(.149, .149, .055, 10); bandGeo.translate(0, .02, 0);
    const plankGeo = new THREE.BoxGeometry(.22, .036, .88);
    const logMat = new THREE.MeshStandardMaterial({ color: '#42352a', roughness: .78, metalness: 0 });
    const buoyMat = new THREE.MeshStandardMaterial({ color: '#b5492b', roughness: .38, metalness: 0 });
    const bandMat = new THREE.MeshStandardMaterial({ color: '#d0d5da', roughness: .34, metalness: 0 });
    const plankMat = new THREE.MeshStandardMaterial({ color: '#5f5346', roughness: .76, metalness: 0 });

    const nLog = Math.floor(this._count * .4), nBuoy = Math.max(2, Math.floor(this._count * .35)), nPlank = this._count - nLog - nBuoy;
    this.mLog = new THREE.InstancedMesh(logGeo, logMat, nLog);
    this.mBuoy = new THREE.InstancedMesh(buoyGeo, buoyMat, nBuoy);
    this.mBand = new THREE.InstancedMesh(bandGeo, bandMat, nBuoy);
    this.mPlank = new THREE.InstancedMesh(plankGeo, plankMat, Math.max(1, nPlank));
    for (const m of [this.mLog, this.mBuoy, this.mBand, this.mPlank]) { m.castShadow = !thin; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); }
    this.mPlank.count = nPlank;

    // Place loose props gracefully off the shore (clear of the direct car drop lane) so they float & bob in view
    const spots = [
      [-172.5, 1176.2], [-156.8, 1175.8], [-175.0, 1181.5], [-153.2, 1180.4], [-170.2, 1184.0],
      [-158.6, 1183.2], [-178.4, 1177.5], [-150.5, 1176.8], [-168.8, 1187.5], [-160.2, 1188.0],
    ];
    const edges = lake.shore.edges;
    for (let i = 0; i < edges.length && spots.length < 36; i += Math.max(1, Math.floor(edges.length / 40))) {
      const [x0, z0, x1, z1] = edges[i], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
      if (l < 3) continue;
      let nx = -dz / l, nz = dx / l;
      if (!lake.shore.inside((x0 + x1) * .5 + nx * .5, (z0 + z1) * .5 + nz * .5)) { nx = -nx; nz = -nz; }
      const d = 5 + rnd0() * 11;
      spots.push([(x0 + x1) * .5 + nx * d, (z0 + z1) * .5 + nz * d]);
    }
    let li = 0, bi = 0, pi = 0;
    for (let idx = 0; idx < this._count; idx++) {
      const kind = idx < nLog ? 0 : idx < nLog + nBuoy ? 1 : 2;
      const slot = kind === 0 ? li++ : kind === 1 ? bi++ : pi++;
      const sp = spots[idx % spots.length];
      let x = sp[0], z = sp[1];
      if (lake.depth(x, z) < .48) { x = -172.5 + (rnd0() - .5) * 10; z = 1179.0 + rnd0() * 8; }
      const yaw = rnd0() * Math.PI * 2;
      const sc = kind === 0 ? .85 + rnd0() * .38 : kind === 1 ? .90 + rnd0() * .22 : .85 + rnd0() * .32;
      // Scale mass with volume (sc^3) and keep density well under water (~0.45-0.58) so nothing ever sinks!
      const sc3 = sc * sc * sc;
      const mass = (kind === 0 ? 7.5 + rnd0() * 3.0 : kind === 1 ? 3.8 : 2.6 + rnd0() * 1.4) * sc3;
      const r = kind === 0 ? .135 : kind === 1 ? .16 : .12;
      const halfL = kind === 0 ? .48 : kind === 1 ? 0 : .32;
      this.items.push({ kind, slot, x, y: LEVEL, z, ax: x, az: z, vx: 0, vy: 0, vz: 0, yaw, yr: 0, pitch: 0, pv: 0, roll: 0, rv: 0, r, mass, halfL, sc, wreck: idx >= this._count - 2 });
    }
    this.count = this.items.length;
    this._syncAll();
    G.scene.add(this.group);
  }
  _syncAll() {
    const o = this._tmp;
    for (const it of this.items) {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.pitch, it.yaw, it.roll, 'YXZ');
      o.scale.setScalar(it.sc);
      o.updateMatrix();
      if (it.kind === 0) this.mLog.setMatrixAt(it.slot, o.matrix);
      else if (it.kind === 1) { this.mBuoy.setMatrixAt(it.slot, o.matrix); this.mBand.setMatrixAt(it.slot, o.matrix); }
      else this.mPlank.setMatrixAt(it.slot, o.matrix);
    }
    for (const m of [this.mLog, this.mBuoy, this.mBand, this.mPlank]) m.instanceMatrix.needsUpdate = true;
  }
  // Nudge spare floating debris beside a car plunging into the lake
  popNear(x, z, dx, dz) {
    let n = 0;
    for (const it of this.items) {
      if (!it.wreck) continue;
      const sd = n % 2 ? 1 : -1;
      it.x = x + dz * sd * (2.1 + n * .4) - dx * (.5 + n * .35);
      it.z = z - dx * sd * (2.1 + n * .4) - dz * (.5 + n * .35);
      it.y = LEVEL + .12; it.vx = dz * sd * 1.4; it.vz = -dx * sd * 1.4; it.vy = 1.1;
      it.pv = (Math.random() - .5) * 2.2; it.rv = (Math.random() - .5) * 2.4; it.yr = (Math.random() - .5) * 1.2;
      if (++n >= 3) break;
    }
  }
  update(dt, focusX, focusZ, cars, player, inWater) {
    if (SZ.sno.value > .5) { this.group.visible = false; return; }
    this.group.visible = true;
    const lake = this.lake, f = this._f, s0 = this._s0, s1 = this._s1, o = this._tmp;
    const h = Math.min(dt, .033);
    let moved = false;
    for (const it of this.items) {
      if (Math.hypot(it.x - focusX, it.z - focusZ) > 95) continue;
      moved = true;
      const sn = Math.sin(it.yaw), cs = Math.cos(it.yaw);
      let fy = -it.mass * 9.81, fx = 0, fz = 0, tp = 0, tr = 0;
      if (it.halfL > 0) {
        const halfM = it.mass * .5, L = it.halfL * it.sc;
        const p0x = it.x + sn * L, p0z = it.z + cs * L, p1x = it.x - sn * L, p1z = it.z - cs * L;
        lake.sample(p0x, p0z, s0);
        lake.sample(p1x, p1z, s1);
        const sp = Math.sin(it.pitch);
        const y0 = it.y - L * sp, y1 = it.y + L * sp;
        const v0 = it.vy - L * it.pv, v1 = it.vy + L * it.pv;
        sphereBuoyancy(it.r * it.sc, y0, it.vx, v0, it.vz, s0.y, s0.fx * .45, s0.fz * .45, halfM, h, f);
        fy += f[1]; fx += f[0]; fz += f[2]; tp -= f[1] * L;
        sphereBuoyancy(it.r * it.sc, y1, it.vx, v1, it.vz, s1.y, s1.fx * .45, s1.fz * .45, halfM, h, f);
        fy += f[1]; fx += f[0]; fz += f[2]; tp += f[1] * L;
        // Subtle wave-slope roll torque
        tr += (s0.nx * cs - s0.nz * sn) * it.mass * 2.4;
      } else {
        lake.sample(it.x, it.z, s0);
        sphereBuoyancy(it.r * it.sc, it.y, it.vx, it.vy, it.vz, s0.y, s0.fx * .35, s0.fz * .35, it.mass, h, f);
        fx = f[0]; fy += f[1]; fz = f[2];
        // Buoy tilts with the surface slope and stays softly moored near its anchor
        tp += (s0.nx * sn + s0.nz * cs) * it.mass * 1.8 - it.pitch * it.mass * 4.5;
        tr += (s0.nx * cs - s0.nz * sn) * it.mass * 1.8 - it.roll * it.mass * 4.5;
        if (!it.wreck) { fx += (it.ax - it.x) * 4.5; fz += (it.az - it.z) * 4.5; }
      }
      // Two-way push from player or cars moving in the lake
      if (inWater && player) {
        const dx = it.x - player.x, dz = it.z - player.z, d = Math.hypot(dx, dz), minD = .75 + it.r;
        if (d > .02 && d < minD) { const k = (minD - d) * 14; fx += dx / d * k; fz += dz / d * k; it.vy -= .15 * h; it.pv += .4 * h; }
      }
      for (const c of cars.keys()) {
        const dx = it.x - c.x, dz = it.z - c.z, d = Math.hypot(dx, dz), minD = (c.spec.width || 2) * .72 + it.r + .6;
        if (d > .02 && d < minD) { const k = (minD - d) * 28 * it.mass * .08; fx += dx / d * k + (c.vx || 0) * 1.2; fz += dz / d * k + (c.vz || 0) * 1.2; it.vy += .35 * h; it.rv += (Math.random() - .5) * .6 * h; }
      }
      it.vx += (fx / it.mass) * h; it.vy += (fy / it.mass) * h; it.vz += (fz / it.mass) * h;
      const damp = Math.exp(-h * 2.2), angD = Math.exp(-h * 2.6);
      it.vx *= damp; it.vz *= damp; it.vy *= Math.exp(-h * 1.4);
      it.pv = (it.pv + (tp / Math.max(.2, it.mass * .45)) * h) * angD;
      it.rv = (it.rv + (tr / Math.max(.2, it.mass * .45)) * h) * angD;
      it.x += it.vx * h; it.y += it.vy * h; it.z += it.vz * h;
      it.pitch = Math.max(-.75, Math.min(.75, it.pitch + it.pv * h));
      it.roll = Math.max(-.65, Math.min(.65, it.roll + it.rv * h));
      it.yaw += it.yr * h; it.yr *= angD;
      // Keep loose props in water (gentle soft push back from shore)
      const dp = lake.depth(it.x, it.z);
      if (dp < .25) { it.vx += (it.ax - it.x) * h * .8; it.vz += (it.az - it.z) * h * .8; }
      if (Math.abs(it.vy) > .14 && Math.random() < h * 5) lake.push(it.x, it.z, it.r * 1.6, -Math.min(.012, Math.abs(it.vy) * .018));
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.pitch, it.yaw, it.roll, 'YXZ');
      o.scale.setScalar(it.sc);
      o.updateMatrix();
      if (it.kind === 0) this.mLog.setMatrixAt(it.slot, o.matrix);
      else if (it.kind === 1) { this.mBuoy.setMatrixAt(it.slot, o.matrix); this.mBand.setMatrixAt(it.slot, o.matrix); }
      else this.mPlank.setMatrixAt(it.slot, o.matrix);
    }
    if (moved) for (const m of [this.mLog, this.mBuoy, this.mBand, this.mPlank]) m.instanceMatrix.needsUpdate = true;
  }
}

export class Water {
  constructor(G) {
    this.G = G;
    this.cars = new Map();     // Car -> what the water is doing to it
    this.breath = MAX_BREATH;
    this.inWater = this.swimming = this.under = this.rise = false;
    this.dive = this.vd = this.depthNow = this.camY = this.wet = this.chill = this.weakT = this.fall = 0;
    this.weak = '';            // '' | 'gasp' just up from the last of the air | 'weary' making for the bank
    this.slow = 1; this.cap = 99; // what the water leaves of a walk
    this.body = new Swimmer(); this.bank = null; this._bankT = 0; this._last = { x: 0, z: 0 };
    this.eyeY = null;
    this.t = 0;
    this._shore = { d: 999, x: 0, z: 0, inWater: false };
    this._shoreT = this._swimSfxT = this._legT = this._bubT = 0;
    this._wasUnder = false;
    this._a = {}; this._b = {}; this._c = new THREE.Color(); this._wCol = [0, 0];

    const lake = this.lake = new Lake(G); this.ice = lake.ice = new Ice(G, lake); this.hold = 0;
    this.fx = new Splash(G.scene, lake.U.tN.value, G.thin);
    this.fx.onLand = (x, z, r, amp) => { lake.push(x, z, r, -.018 * amp); lake.foam(x, z, r * 1.45, Math.min(.82, .30 + amp * .42)); };
    this.bobbers = G.ices?.length ? new Bobbers(G, lake, G.thin) : null;
    if (G.ices?.length) { this.shore = shoreStrip(lake); G.scene.add(this.shore); this.reeds = shoreReeds(lake, G.thin); G.scene.add(this.reeds); }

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
    this.lake.push(x, z, .52, -.055 * p);
    this.lake.foam(x, z, .78, Math.min(.75, .36 * p));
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

  reset() {
    this.breath = MAX_BREATH;
    this.inWater = this.swimming = this.under = this.rise = false; this.weak = '';
    this.dive = this.vd = this.depthNow = this.camY = this.chill = this.fall = 0; this.eyeY = null; this.wet = 0; this.slow = 1; this.cap = 99; this.body.on = this.body.wade = 0;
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
    this.bobbers?.popNear(nx, nz, dx, dz);
    // Zero-net-volume Mexican-hat splash displacement across the bow + drifting foam ribbon behind
    for (let i = -1; i <= 1; i++) {
      const px = nx + cs * i * S.W * .42, pz = nz - sn * i * S.W * .42;
      this.lake.push(px, pz, 1.35, -.058 - Math.min(.072, v * .0042));
      this.lake.foam(px - dx * .6, pz - dz * .6, 1.5, .55 + Math.min(.35, v * .02));
    }
    if (!G.demo) { G.sfx('splash_car', { x: nx, z: nz, vx: 0, vz: 0 }); G.jolt?.(3 + v * .8, -dx, -dz); }
    return q;
  }

  _car(c, q, dt) {
    const G = this.G, lake = this.lake, { S, s } = q, P = G.player, inside = P.car === c;
    if (q.inside && !inside) { q.inside = false; if (!q.byWindow) q.open = 2; this._outOfCar(c, q); } // a door opened on the way out stays open
    if (inside && q.out > 0 && (q.out -= dt) <= 0) { q.byWindow = 1; G.exit(true); return; }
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
    if (SZ.sno.value > .5) { const h = this.ice.hole(c.x, c.z, 3); if (h) { h.t = 0; const X = c.x - h.x, Z = c.z - h.z, l = Math.hypot(X, Z), m = Math.max(.2, h.r - S.L * .5); if (l > m) { c.x = h.x + X / l * m; c.z = h.z + Z / l * m; c.vx *= .5; c.vz *= .5; } } }
    const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw);
    const events = floatStep(S, s, dt, q.open, (i, out) => {
      const col = COLUMNS[i], lx = col[0] * S.W * .36, lz = col[1] * S.L * .33;
      const x = c.x + sn * lz + cs * lx, z = c.z + cs * lz - sn * lx, d = lake.depth(x, z);
      out[0] = d > 0 ? lake.sample(x, z, this._b).y : -20; out[1] = d;
    });
    c.y = s.y; c.pitch = s.pitch; c.lean = s.roll; c.frequency = 0; c.bp = c.bl = c.heave = c.hopHeight = 0; c.dead = 1; c.speedShown = 0;
    if (inside) { P.x = c.x; P.z = c.z; P.vx = c.vx; P.vz = c.vz; }

    // the back comes down a moment after the nose
    if (q.tail > 0 && (q.tail -= dt) <= 0) {
      const tx = c.x - sn * S.L * .4, tz = c.z - cs * S.L * .4;
      this.fx.impact(tx, tz, sn, cs, 2, 1.8, S.m * .35, S.W, 1); lake.push(tx, tz, 1.1, -.05);
    }
    // waves & spreading V-wake off the hull (bow shoulders + stern foam, from three-waterworks interaction.ts, MIT)
    const roof = s.y + S.H * .93, afloat = roof > surf - .15;
    if (afloat) {
      const bx0 = c.x + sn * S.L * .40, bz0 = c.z + cs * S.L * .40;
      const sx0 = c.x - sn * S.L * .46, sz0 = c.z - cs * S.L * .46;
      const spd = Math.min(1, v / 6);
      for (const sd of [-1, 1]) {
        const wx = bx0 + cs * sd * S.W * .48, wz = bz0 - sn * sd * S.W * .48;
        lake.push(wx, wz, .62, -(.005 + Math.min(.022, Math.abs(s.vy) * .032)) * Math.sin(q.t * 5.3 + sd) - .008 * spd);
        if (spd > .12 && Math.random() < dt * 18) lake.foam(wx, wz, .95, .26 * spd + .08);
      }
      if (spd > .08 && Math.random() < dt * 22) {
        lake.foam(sx0 + cs * rnd(-.25, .25) * S.W, sz0 - sn * rnd(-.25, .25) * S.W, 1.05 + .5 * spd, .34 * spd + .12);
      }
      // Gentle draining waterline foam along submerged bow/sill columns
      if (q.t > .5 && Math.random() < dt * 8) {
        const lx = rnd(-.52, .52) * S.W, lz = rnd(-.35, .52) * S.L;
        lake.foam(c.x + sn * lz + cs * lx, c.z + cs * lz - sn * lx, .82, .18 + .16 * Math.min(1, s.pitch * 3));
      }
    }
    // air leaving the engine bay and the cabin (zero-alloc local transform)
    q.fizz -= dt;
    if (q.fizz <= 0) {
      q.fizz = .12;
      if (s.engine < .98 && s.engine > .02) { const lx = rnd(-.3, .3) * S.W, lz = S.L * rnd(.42, .56), x = c.x + sn * lz + cs * lx, z = c.z + cs * lz - sn * lx; this.fx.boil(x, z, .4, .4, .35); lake.push(x, z, .45, rnd(-.035, .035)); this.bubble(x, Math.min(surf - .2, s.y + .4), z, 2, .5); }
      if (afloat && s.cabin > .05 && s.cabin < .98) { const lx = (Math.random() < .5 ? -.55 : .55) * S.W, lz = rnd(-.2, .15) * S.L, x = c.x + sn * lz + cs * lx, z = c.z + cs * lz - sn * lx; this.fx.boil(x, z, .15, .7, .3); lake.push(x, z, .4, rnd(-.03, .03)); }
      if (!afloat && q.under < 9) { const lx = rnd(-.45, .45) * S.W, lz = rnd(-.3, .3) * S.L, x = c.x + sn * lz + cs * lx, z = c.z + cs * lz - sn * lx; this.bubble(x, roof - .2, z, 4, .4); if (q.under < 4) this.fx.boil(x, z, .5, .5, .55 * (1 - q.under / 5)); }
    }
    if (s.under) q.under += dt;
    for (const e of events) {
      if (e === 'sill') G.sfx('gurgle', c);
      if (e === 'gulp') { this.fx.boil(c.x, c.z, S.W, S.L * .6, 2.3); lake.push(c.x, c.z, 1.6, .07); this.bubble(c.x, s.y + S.H * .8, c.z, 60, S.W); G.sfx('water_gulp', c); }
      if (e === 'bed') { this.bubble(c.x, s.y + S.H * .5, c.z, 30, S.L * .8); G.sfx('thump', c); }
    }
    q.st = s.cabin > .42 || s.y < -(.95 + S.H * .05) ? 'sink' : 'float';
    // grazed the shallows and drove out again, still dry
    if (inside && q.t > .6 && s.cabin < .12 && s.engine < .35 && lake.depth(c.x, c.z) < .34 && lake.depth(c.x + sn * S.L * .4, c.z + cs * S.L * .4) < .45 && lake.depth(c.x - sn * S.L * .4, c.z - cs * S.L * .4) < .45) {
      c.y = 0; c.pitch = 0; c.lean = 0; c.dead = 0; c.wet = 0; this.cars.delete(c); c.sync(dt); return;
    }
    c.sync(dt);
    // the driver: air runs short once the head is under
    if (inside) {
      const head = s.y + (c.spec.driver?.y ?? .8) + .5;
      this.short = head < surf && s.cabin > .5;
      if (this.short) { this.breath = Math.max(0, this.breath - dt * 1.3); if (Math.random() < dt * 5) this.bubble(c.x, head, c.z, 2, .5); if (this.breath <= 0) { q.open ||= 1; q.byWindow = 1; G.exit(true); this._spent(); } }
    } else if (s.under && (Math.hypot(c.x - P.x, c.z - P.z) > 150 || q.under > 120)) this._removeCar(c);
  }

  // F in a car that is in the water. Afloat, the water holds the door shut: the window goes down and the driver climbs
  // out through it. Once the cabin is full the pressure is even and the door opens. True: the water sees to it.
  holds(c) {
    const q = this.cars.get(c), G = this.G; if (!q) return false;
    if (q.open === 2 || LEVEL - (q.s.y + .3) < .12 || q.s.cabin > .82) { G.exit(true); return true; }
    if (!(q.out > 0)) { if (!q.open) { q.open = 1; G.sfx('door', c); } q.out = 1.5; }
    return true;
  }
  _outOfCar(c, q) {
    const P = this.G.player, d = this.depth(P.x, P.z); if (d < SWIM_IN) return;
    const surf = this.surfaceY(P.x, P.z); this.inWater = this.swimming = this.rise = true; this.body.on = .6; this.dive = Math.max(0, surf - .3 - (c.y + .9)); this.vd = 0; this.wet = 1; this._last.x = P.x; this._last.z = P.z;
    this.eyeY = null; if (this.dive > .5) this.bubble(P.x, surf - this.dive, P.z, 14, .5); else this.splash(P.x, P.z, .5);
  }

  // ---------- the player on foot ----------
  // what the water, or the cold after it, leaves of a pace on foot (asked by walk() in main.js)
  pace(sp) { this.pushed = sp > 0; return Math.min(sp * this.slow, this.cap); }

  // Swimming: walk() hands over to this while the feet are off the bed. x, y: the stick, as for walking.
  swim(dt, [x, y]) {
    const G = this.G, P = G.player, K = G.keys, B = this.body, l = Math.min(1, Math.hypot(x, y)), fast = !!(K.ShiftLeft || K.ShiftRight || G.pad?.dash), weak = this.weak;
    const here = this.lake.sample(P.x, P.z, this._a), surf = here.y, v = Math.hypot(P.vx, P.vz), d = Math.max(this.depthNow, .5);
    P.punch = P.jumpT = P.landT = P.vy = 0; if (P.eat > 0) P.eat = 0;
    const hole = SZ.sno.value > .5 ? this.ice.hole(P.x, P.z, .6) : null, below = this.dive > .35, down = !weak && !hole && K.KeyQ, up = !weak && K.Space;
    let go = l, head = G.cy + Math.atan2(x, y), top = below ? (fast ? 1.6 : 1.15) : fast ? 2.1 : 1.15;
    if (weak === 'gasp') top = .2;
    else if (weak) {
      top = .95; // too tired to choose much: without a push of the stick the body makes for the nearest bank by itself
      if ((this._bankT -= dt) < 0) { this._bankT = .5; this.bank = this._bankNear(P.x, P.z); }
      if (l < .05 && this.bank) { go = 1; head = Math.atan2(this.bank.x - P.x, this.bank.z - P.z); }
    }
    if (hole) top = Math.min(top, .7);
    // a body in water turns slowly, gathers way with each stroke and glides on
    const err = go > .05 ? turn(P.yaw, head) : 0, sp = go > .05 ? top * go * Math.max(.2, Math.cos(err)) * B.surge : 0, k = 1 - Math.exp(-dt * (sp > v ? 2.4 : 1.1));
    P.yaw += Math.max(-2.3, Math.min(2.3, err * 3.2)) * dt;
    P.vx += (Math.sin(P.yaw) * sp - P.vx) * k; P.vz += (Math.cos(P.yaw) * sp - P.vz) * k;
    // up and down. Under water the way is where the camera looks; let go and you rise by yourself, slowly
    const want = weak || this.rise && !down ? -1.5 : down ? 1.15 : up ? -1.4 : below && l > .05 ? Math.sin(G.cp - .16) * v * 1.1 : below ? -.45 : -.8;
    this.vd += (want - this.vd) * (1 - Math.exp(-dt * 3.2));
    const room = Math.max(0, surf - B.off - (BED(d) + .42)), was = this.dive; this.dive = Math.min(room, this.dive + this.vd * dt);
    if (this.dive <= 0) { this.dive = 0; if (this.vd < 0) { if (was > 0 && this.vd < -.6) { this.spray(P.x, P.z, 16, 1.6, 1); this.lake.push(P.x, P.z, .6, .05); if (this.gulp) G.sfx('breath_in', P); } this.vd = 0; this.gulp = 0; } this.rise = false; }
    else if (this.dive >= room && this.vd > 0) this.vd = 0;
    if (this.dive > .6) this.gulp = 1;
    P.x += (P.vx + here.fx * .6) * dt; P.z += (P.vz + here.fz * .6) * dt; G.walls.push(P, .34, P.y);
    for (const [c, q] of this.cars) { // not through a car that is still up here
      const X = P.x - c.x, Z = P.z - c.z, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), H = q.S.L / 2 + .3, W = q.S.W / 2 + .3; let f = X * sn + Z * cs, r = X * cs - Z * sn; const hip = surf - B.off - this.dive;
      if (Math.abs(f) < H && Math.abs(r) < W && hip < c.y + q.S.H && hip > c.y - .3) { if (H - Math.abs(f) < W - Math.abs(r)) f = Math.sign(f) * H; else r = Math.sign(r) * W; P.x = c.x + sn * f + cs * r; P.z = c.z + cs * f - sn * r; }
    }
    // out of a hole in the ice: arms up on the edge, kick, and roll out. It takes a moment, and the edge breaks once more
    if (hole) {
      hole.t = 0; const X = P.x - hole.x, Z = P.z - hole.z, r = Math.hypot(X, Z) || 1, m = hole.r - .32, out = r > m - .12 && go > .05 && (Math.sin(head) * X + Math.cos(head) * Z) / r > .3 && this.dive < .1;
      if (r > m) { P.x = hole.x + X / r * m; P.z = hole.z + Z / r * m; }
      this.hold = out ? this.hold + dt : Math.max(0, this.hold - dt * 2);
      if (out && (this._kick = (this._kick || 0) - dt) < 0) { this._kick = .34; this.spray(P.x - X / r * .8, P.z - Z / r * .8, 9, 1.7, .6, 0, 0, .05); if (!G.demo) G.sfx('swim_stroke', { x: P.x, z: P.z, vx: 0, vz: 0 }); }
      if (this.hold > 1.7) { this.hold = 0; this.weak ||= 'weary'; const q = hole.r * 1.16 + .5; P.x = hole.x + X / r * q; P.z = hole.z + Z / r * q; P.vx = P.vz = 0; P.y = -.55; this.depthNow = 0; }
    }
    G.anim = 'idle'; G.me.update(dt, { speed: 0, state: 'swim' });
  }
  _bankNear(x, z) { const h = SZ.sno.value > .5 && this.ice.hole(x, z, 1); if (h) { const X = x - h.x, Z = z - h.z, r = Math.hypot(X, Z), a = r > .15 ? Math.atan2(X, Z) : this.G.player.yaw; return { x: h.x + Math.sin(a) * (h.r + 2), z: h.z + Math.cos(a) * (h.r + 2) }; } let b = null, bd = 1e9; for (const e of this.lake.shore.edges) { const dx = e[2] - e[0], dz = e[3] - e[1], t = sat(((x - e[0]) * dx + (z - e[1]) * dz) / (dx * dx + dz * dz || 1)), px = e[0] + dx * t, pz = e[1] + dz * t, d = (x - px) ** 2 + (z - pz) ** 2; if (d < bd) { bd = d; b = { x: px, z: pz }; } } return b; }

  // the last of the air is gone: up, coughing, then to the bank. No black screen, nobody is carried anywhere.
  _spent() {
    if (this.weak) return; this.weak = 'gasp'; this.weakT = 0; this._cough = 0; this.breath = .01;
    const P = this.G.player; this.bubble(P.x, P.y + 1.5, P.z, 26, .4);
  }
  _tired(dt) {
    const G = this.G, P = G.player; if (this.dive > .05) return;
    this.weakT += dt; this.breath = Math.min(MAX_BREATH, this.breath + dt * 3);
    if ((this._cough -= dt) < 0) { this._cough = this.weak === 'gasp' ? 1.15 : rnd(3, 6); G.sfx('cough', P); this.spray(P.x + Math.sin(P.yaw) * .3, P.z + Math.cos(P.yaw) * .3, 5, .9, .5, 0, 0, .03); }
    if (this.weak === 'gasp' && this.weakT > 4) this.weak = 'weary';
    if (this.weakT > 60) this.weak = '';
  }

  _foot(dt, d) {
    const G = this.G, P = G.player, lake = this.lake, B = this.body;
    // jumped in: still in the air
    if (!this.inWater && P.y > .03 && P.vy < 0) { this.fall = P.vy; return; }
    if (!this.inWater && P.y > .03) return;
    const here = lake.sample(P.x, P.z, this._a), surf = here.y, v = Math.hypot(P.vx, P.vz), sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), fall = -this.fall; this.fall = 0;
    if (!this.inWater) { this.inWater = true; if (v > 3 || fall > 1.5) this.splash(P.x, P.z, .5 + v * .08 + fall * .16); else this.spray(P.x, P.z, 8, 1, .6); if (fall > 1.5 && d > SWIM_IN) { this.vd = fall * .55; this.dive = .1; } }
    this._legT -= dt; this._last.x = P.x; this._last.z = P.z; P.stepD = 0;
    const tread = !this.swimming && d > SWIM_IN;
    if (tread) { this.swimming = true; if (this.dive !== .1) this.dive = this.vd = 0; }
    else if (this.swimming && d < SWIM_OUT && this.dive < .2) { this.swimming = false; this.dive = this.vd = 0; }
    this.wet = Math.max(this.wet, this.swimming ? 1 : sat(d * 1.1));
    if (this.weak) this._tired(dt);
    if (P.warm > 40) P.warm -= dt * (SZ.sno.value > .5 ? 4 : .5); // a prairie lake is never warm
    if (!this.swimming) {
      // wading: feet on the bed, slower the higher the water stands on the legs
      const h = LEVEL - BED(d), y = Math.min(0, BED(d)); P.y += Math.max(-4 * dt, Math.min(2.4 * dt, y - P.y)); P.jumpT = P.landT = P.vy = 0;
      this.slow = wade(h, 1) * (this.weak ? .7 : 1); this.cap = wade(h, 2) * (this.weak ? .6 : 1); this.breath = Math.min(MAX_BREATH, this.breath + dt * 5); this.short = false;
      // still worn out: with the feet on the bottom the body keeps on to the bank by itself
      if (this.weak === 'weary' && !this.pushed && !G.talk) { if ((this._bankT -= dt) < 0 || !this.bank) { this._bankT = .5; this.bank = this._bankNear(P.x, P.z); } const b = this.bank; if (b) { const w = Math.atan2(b.x - P.x, b.z - P.z), go = Math.min(.62, this.cap) + 15 * dt; /* walk() brakes a body without a stick by 15 m/s2 */ P.yaw += Math.max(-1.6 * dt, Math.min(1.6 * dt, turn(P.yaw, w))); P.vx = Math.sin(w) * go; P.vz = Math.cos(w) * go; } }
      if (v > .25) {
        lake.push(P.x + sn * .15, P.z + cs * .15, .3, -.011 * Math.min(2.5, v));
        if (this._legT <= 0) { this._legT = Math.max(.2, .62 - v * .09); const sd = (this._foot_ = -(this._foot_ || 1)); this.spray(P.x + cs * .14 * sd + sn * .2, P.z - sn * .14 * sd + cs * .2, Math.round(3 + v * 3), .5 + v * .42, .4 + v * .25, P.vx * .5, P.vz * .5, .045); if (!G.demo) G.sfx('swim_stroke', { x: P.x, z: P.z, vx: 0, vz: 0 }); }
      }
      B.step(dt, '', v); this._place(P.y + .3); B.stand(G.me, dt, d, v);
      this._eye(dt, Math.max(.75, P.y + 1.52)); return;
    }
    // afloat
    const under = this.dive > .3, moving = v > .22, steep = Math.atan2(this.vd, Math.max(v, .3));
    const mode = this.weak || (this.dive > .35 || this.vd > .35 ? (moving || Math.abs(this.vd) > .3 ? 'under' : 'tread') : v > 1.3 ? 'crawl' : moving ? 'breast' : 'tread');
    B.step(dt, mode, v, 1.5 + Math.max(-1.15, Math.min(1.05, steep)));
    const bob = Math.sin(this.t * 2.7) * .03 * (B.w.tread + B.w.gasp) * (1 - sat(this.dive)), hip = Math.max(BED(d) + .42, surf - B.off - this.dive + bob);
    P.y = hip - .95; this._place(hip);
    this._eye(dt, mix(surf + .62, hip + .25, sm(.2, .9, this.dive)));
    // hands and feet at the surface: V-wake ripples + trailing drifting foam
    if (!under) {
      const spd = Math.min(2.2, v);
      lake.push(P.x + sn * .28, P.z + cs * .28, .44, -.006 - .006 * spd - .004 * Math.sin(B.ph * 12.57));
      if (v > .25 && Math.random() < dt * 16) lake.foam(P.x - sn * .52 + cs * rnd(-.2, .2), P.z - cs * .52 - sn * rnd(-.2, .2), .55, .18 + .14 * Math.min(1, v * .5));
      if (B.beat && mode !== 'tread') {
        const sd = Math.floor(B.ph * 2) & 1 ? 1 : -1, cr = B.w.crawl;
        if (cr > .5) { const hx = P.x + sn * 1.0 + cs * .22 * sd, hz = P.z + cs * 1.0 - sn * .22 * sd; this.spray(hx, hz, 8, 1.15, .72, P.vx * .5 + cs * sd * .65, P.vz * .5 - sn * sd * .65, .042); lake.push(hx, hz, .36, -.038); lake.foam(hx, hz, .52, .34); this.spray(P.x - sn * .85, P.z - cs * .85, 8, 1.5, .58, -sn * .4, -cs * .4, .05); }
        else { this.spray(P.x + sn * .5, P.z + cs * .5, 5, .65, .78, P.vx, P.vz, .035); lake.foam(P.x - sn * .35, P.z - cs * .35, .48, .22); }
        if (!G.demo && (cr > .5 || sd > 0)) G.sfx('swim_stroke', { x: P.x, z: P.z, vx: 0, vz: 0 });
      }
    }
    // air
    this.short = under && !this.weak; this._bubT -= dt;
    if (this.short) {
      this.breath = Math.max(0, this.breath - dt * (v > 1.3 ? 1.4 : 1));
      if (this._bubT <= 0) { this._bubT = this.breath < 5 ? rnd(.1, .3) : rnd(.7, 1.5); this.bubble(P.x + sn * .6, hip + .15 + .3 * Math.cos(B.q[0]), P.z + cs * .6, this.breath < 5 ? 6 : 4, .18); }
      if (this.breath <= 0) this._spent();
    } else if (!this.weak) this.breath = Math.min(MAX_BREATH, this.breath + dt * 6);
  }
  // the body where it swims, or where it stands while the last stroke fades out
  _place(hip) { const P = this.G.player, B = this.body; if (B.on > 0) B.pose(this.G.me, P.x, hip, P.z, P.yaw, this.swimming ? hip - .95 : P.y); }
  _eye(dt, y) { if (this.eyeY === null) this.eyeY = this.G.player.y > -.3 ? 1.52 + this.G.player.y : y; this.eyeY += (y - this.eyeY) * (1 - Math.exp(-dt * 5)); }

  // out of the water: up the bank, or up the side of a road that crosses the lake
  _ashore(dt) {
    const G = this.G, P = G.player;
    if (this.inWater) {
      if (this.dive > .6 && this.swimming) { P.x = this._last.x; P.z = this._last.z; P.vx *= -.2; P.vz *= -.2; this.depthNow = this.depth(P.x, P.z); return this._foot(dt, this.depthNow); } // a causeway goes all the way down
      this.inWater = this.swimming = this.rise = this.short = false; this.dive = this.vd = 0; this.gulp = 0;
      if (this.weak) { this.weak = ''; this.chill = 1; this.out = SZ.sno.value > .5 ? 0 : 1.7; P.warm = Math.min(P.warm, 26); G.sfx('cough', P); G.hud.note?.({ gu: 'બહાર આવી ગયા. ભીના, ઠંડા અને થાકેલા.', en: 'Out of the water: wet, cold and worn out.' }, 'warn'); }
    }
    if (P.y < 0) { P.y = Math.min(0, P.y + dt * 1.5); this.slow = .35; this.cap = 1; } else { const k = 1 - sm(.25, 1, this.chill); this.slow = .45 + .55 * k; this.cap = this.chill > 0 ? 1.3 + 7 * k : 99; }
    if (this.out > 0) { this.out -= dt; if (this.pushed || G.talk) this.out = 0; else { const go = .7 + 15 * dt; P.vx = Math.sin(P.yaw) * go; P.vz = Math.cos(P.yaw) * go; } } // a few steps on, out of the wash
    if (this.chill > 0) { this.chill = Math.max(0, this.chill - dt / 24); if (this.chill > .7 && (this._cough -= dt) < 0) { this._cough = rnd(1.6, 3); G.sfx('cough', P); } }
    this.breath = Math.min(MAX_BREATH, this.breath + dt * 6);
    const B = this.body; if (B.on > 0 || B.wade > .01 || this.chill > 0) { B.step(dt, '', 0); this._place(P.y + .5); if (B.wade > .01) B.stand(G.me, dt, 0, 0); if (this.chill > 0) B.shiver(G.me, sm(0, .35, this.chill)); }
    if (this.eyeY !== null) { this._eye(dt, P.y + 1.52); if (Math.abs(this.eyeY - P.y - 1.52) < .02) this.eyeY = null; }
  }

  // ---------- other players ----------
  carState(c) { return this.cars.has(c) ? { wy: +c.y.toFixed(2), wp: +c.pitch.toFixed(3), wr: +c.lean.toFixed(3) } : null; }
  // a car a friend has left in the water, as they last told it: [height, nose down, roll]. It goes on sinking here too
  adrift(c, x, z, yaw, w) {
    const dt = this.dt || 0, k = c._adrift ? 1 - Math.exp(-dt * 2.5) : 1, H = (c.spec.height || 1.45) * .93, was = c.y; c._adrift = 1;
    c.x += (x - c.x) * k; c.z += (z - c.z) * k; c.yaw += turn(c.yaw, yaw) * k; c.y += (w[0] - c.y) * k; c.pitch += (w[1] - c.pitch) * k; c.lean += (w[2] - c.lean) * k; c.vx = c.vz = 0; c.dead = c.wet = 1;
    if (SZ.sno.value > .5) { const h = this.ice.hole(x, z, 1) || this.lake.shore.dist(x, z, 16) > 0 && this.ice.open(x, z, 3.6, 1); if (h) h.t = 0; }
    if (c.y + H > -.2) { if (Math.random() < dt * 10) this.lake.push(c.x + rnd(-1, 1), c.z + rnd(-1.5, 1.5), .6, rnd(-.01, .01)); }
    else if (was + H > -.2) { this.fx.boil(c.x, c.z, c.spec.width, c.spec.length * .6, 2.3); this.bubble(c.x, c.y + H, c.z, 50, c.spec.width); this.G.sfx('water_gulp', c); }
  }
  // called by multi.js after it has placed another player: o their record, d what they last sent
  other(o, d, dt) {
    if (SZ.sno.value > .5) { const car = d.wy !== undefined && d.wy < -.25; if ((car || d.wm > 1) && o.dist < 120) { const h = this.ice.hole(o.x, o.z, .4) || this.ice.lake.shore.dist(o.x, o.z, 16) > 0 && this.ice.open(o.x, o.z, car ? 3.6 : 1.15); if (h) h.t = 0; } }
    if (o.v) {
      const g = o.v.group;
      if (d.wy !== undefined) {
        const S = o.wS?.id === d.v ? o.wS : (o.wS = { id: d.v, ...floatSpec(o.f.spec) });
        if (o.wY === undefined) { o.wY = 0; o.wP = 0; o.wR = 0; const v = Math.hypot(o.vx, o.vz), dx = v > .5 ? o.vx / v : Math.sin(o.yaw), dz = v > .5 ? o.vz / v : Math.cos(o.yaw); this.fx.impact(o.x + dx * S.L * .42, o.z + dz * S.L * .42, dx, dz, v, 1.5, S.m, S.W, S.L * .5); this.lake.push(o.x, o.z, 1.6, -.09); this.G.sfx('splash_car', o); o.wUnder = false; }
        const k = Math.min(1, dt * 8); o.wY += (d.wy - o.wY) * k; o.wP += (d.wp - o.wP) * k; o.wR += (d.wr - o.wR) * k;
        g.position.y = o.wY; g.rotation.set(o.wP, o.yaw, o.wR, 'YXZ');
        const roof = o.wY + S.H * .93, P = this.G.player;
        // I sit in it: out through the window before the roof goes under, whatever the driver does
        if (roof < .5 && P.ride && P.ride === o.f) { this.G.multi.getOff(); this._outOfCar({ y: o.wY }); this.G.hud.note?.({ gu: 'ગાડી ડૂબે છે. બારીમાંથી બહાર નીકળ્યા.', en: 'The car is going down. Out through the window.' }, 'warn'); }
        if (roof > -.2) {
          const spd = Math.hypot(o.vx, o.vz);
          if (Math.random() < dt * 14) { this.lake.push(o.x + rnd(-1, 1), o.z + rnd(-1.5, 1.5), .65, rnd(-.014, .014)); this.lake.foam(o.x + rnd(-.8, .8), o.z + rnd(-1.2, 1.2), 1.0, .22 + Math.min(.25, spd * .03)); }
        }
        else { if (!o.wUnder) { o.wUnder = true; this.fx.boil(o.x, o.z, S.W, S.L * .6, 2.3); this.bubble(o.x, roof, o.z, 50, S.W); this.G.sfx('water_gulp', o); } else if (Math.random() < dt * 9) this.bubble(o.x, roof - .2, o.z, 3, S.W); }
      } else if (o.wY !== undefined) { o.wY = undefined; g.rotation.set(0, o.yaw, 0); }
      return;
    }
    if (o.in || !o.c) return;
    const m = MODES[d.wm] || '', B = o.body; if (!m && !(B && (B.on > 0 || B.wade > .01))) return;
    const S = o.body ||= new Swimmer(), vy = o.yWas === undefined ? 0 : (o.y - o.yWas) / Math.max(dt, .004); o.yWas = o.y; o.vUp = (o.vUp || 0) + (vy - (o.vUp || 0)) * Math.min(1, dt * 5);
    S.step(dt, m, o.sp, 1.5 + Math.max(-1.15, Math.min(1.05, Math.atan2(-o.vUp, Math.max(o.sp, .3)))));
    if (S.on > 0) S.pose(o.c, o.x, o.y + .95, o.z, o.yaw, o.y); S.stand(o.c, dt, m === 'wade' ? this.depth(o.x, o.z) : 0, o.sp);
    if (o.y > -1.7 && m) { this.lake.push(o.x, o.z, .42, -.004 - .004 * Math.sin(S.ph * 12.57)); if (S.beat && (m === 'crawl' || m === 'wade' && o.sp > .3)) { this.spray(o.x + Math.sin(o.yaw) * .8, o.z + Math.cos(o.yaw) * .8, 7, 1.2, .6, 0, 0, .04); if (o.dist < 40) this.G.sfx('swim_stroke', o); } }
  }
  // what friends need to know about me in the water: which stroke
  meState() { return this.inWater ? { wm: MODES.indexOf(this.swimming ? this.body.mode : 'wade') } : null; }

  // the camera stays off the bed, and never sits half in and half out of the surface
  clampCam(cam) {
    if (!this.lake.group.visible) return;
    const p = cam.position;
    if (p.y > 1) return;
    let d = this.depth(p.x, p.z); const c = this.G.player.car;
    // the driver is under water and the eye still over the shallows: it comes closer, to where it is deep enough to go under too
    if (this.pull > 0 && c && d < .85) {
      const x = p.x, z = p.z, far = Math.hypot(c.x - x, c.z - z), most = 1 - Math.min(1, 3.4 / Math.max(far, .1));
      for (let k = .1; k < 1.05 && d < .85; k += .1) { const t = most * k * this.pull; p.x = x + (c.x - x) * t; p.z = z + (c.z - z) * t; d = this.depth(p.x, p.z); }
    }
    if (d <= 0) return;
    const s = this.surfaceY(p.x, p.z), bed = Math.min(s - .25, BED(d) + .3);
    if (p.y < bed) p.y = bed;
    // well under or clear above: just under the surface the flat ground beyond the lake would show as a slab
    if (p.y < s + .13 && p.y > s - .45) p.y = p.y < s - .12 && bed <= s - .45 ? s - .45 : s + .13;
    cam.updateMatrixWorld();
  }

  update(dt) {
    this.lake.update(Math.max(0, dt || 0));
    if (this.shore) { const o = Math.max(0, Math.min(1, (.5 - SZ.sno.value) * 12)); /* the sand is there as soon as the water is, or a bare strip shows between them all through the thaw */ this.shore.userData.open.value = o; this.shore.visible = o > 0; if (this.reeds) this.reeds.visible = o > 0; }
    if (!(dt > 0)) return;
    const G = this.G, P = G.player, lake = this.lake;
    this.t += dt; this.dt = dt;

    // 1. the player's car drives into the water (computer cars never do)
    const pc = P?.car, cold = SZ.sno.value > .5; if (P) this.ice.update(dt, P.x, P.z);
    // the ice under a car, or under the feet
    if (cold && P && !G.inside && !G.demo && !G.paused && !this.inWater && !G.plane?.on && !G.rail?.riding && !P.ride && !(pc && this.cars.has(pc))) {
      if (pc ? (pc.y || 0) < .3 : P.y < .05) { const m = pc ? floatSpec(pc.spec) : null; this.ice.press(dt, P.x, P.z, m ? m.m + 90 : 85, Math.hypot(P.vx, P.vz), m ? m.L * .78 : 1.15); }
    }
    if (pc && !G.inside && !G.demo && !this.cars.has(pc)) {
      const d = this.depth(pc.x, pc.z);
      if (d > CAR_FLOAT_D && (pc.y || 0) < .5) this._enter(pc);
      else if (d > .06) {
        // the shallows drag at the wheels, which throw water out to the sides
        const k = Math.exp(-dt * (.7 + d * 2.4)); pc.vx *= k; pc.vz *= k;
        const v = Math.hypot(pc.vx, pc.vz);
        if (v > 1.5) for (const sd of [-1, 1]) {
          const x = pc.x + Math.cos(pc.yaw) * sd * pc.spec.width * .48 + Math.sin(pc.yaw) * pc.spec.length * .3, z = pc.z - Math.sin(pc.yaw) * sd * pc.spec.width * .48 + Math.cos(pc.yaw) * pc.spec.length * .3;
          lake.push(x, z, .55, -.011 * Math.min(5, v));
          lake.foam(x - Math.sin(pc.yaw) * .5, z - Math.cos(pc.yaw) * .5, .75, Math.min(.55, .14 + v * .03));
          if (Math.random() < dt * 44) this.spray(x, z, Math.min(10, v | 0), .55 + v * .32, .48 + v * .16, pc.vx * .4 + Math.cos(pc.yaw) * sd * v * .28, pc.vz * .4 - Math.sin(pc.yaw) * sd * v * .28);
        }
      }
    }

    // 2. every car in the water
    for (const [c, q] of this.cars) {
      if (c.gone) { this.cars.delete(c); continue; }
      if (SZ.sno.value > .5 && !this.ice.hole(c.x, c.z, 3)) { this._removeCar(c); continue; } // frozen over
      this._car(c, q, dt);
    }

    // 3. the player on foot
    let d = 0;
    if (P && !P.car && !P.ride && !G.inside && !G.demo && !G.plane?.on && !G.rail?.riding) {
      d = this.depthNow = this.depth(P.x, P.z);
      if (cold && d > 0) { const h = this.ice.hole(P.x, P.z); if (h) h.t = 0; } // somebody is in it: it is not taken for another
      if (d > .05) this._foot(dt, d); else this._ashore(dt);
    } else {
      if (this.inWater) { this.inWater = this.swimming = false; this.dive = this.vd = 0; if (P.car) G.me.group.rotation.set(0, 0, 0); }
      this.eyeY = null; this.weak = ''; this.body.on = this.body.wade = 0; this.slow = 1; this.cap = 99; if (!P?.car) this.short = false;
      if (!P?.car || !this.cars.has(pc)) this.breath = Math.min(MAX_BREATH, this.breath + dt * 6);
    }
    this.depthNow = pc ? this.depth(pc.x, pc.z) : d;

    // the cold after a swim slows and shakes you, it does not carry you off: no hospital from the water, not even an hour later by frost
    if (this.swimming) this.soaked = 240; else if (this.soaked > 0) this.soaked = P.warm > 50 ? 0 : this.soaked - dt;
    if (this.soaked > 0 && P.warm < 9) P.warm = 9;

    // wet clothes dry in a minute and a half
    if (!this.inWater) this.wet = Math.max(0, this.wet - dt / 90);
    if (G.me) soak(G.me, Math.ceil(this.wet * 10) / 10);
    if (this.wet > .5 && !this.inWater && !P.car && Math.random() < dt * 7 * (this.wet - .4)) this.fx.drop(P.x + rnd(-.2, .2), P.y + rnd(.4, 1.4), P.z + rnd(-.2, .2), 0, -.2, 0, .02, .5, 0);

    const car = pc && this.cars.get(pc);
    const sunk = car ? Math.min(0, pc.y + .6) * 2.6 : this.swimming && this.eyeY !== null ? Math.min(0, this.eyeY - .6) : 0;
    this.camY += ((cold ? 0 : sunk) - this.camY) * (1 - Math.exp(-dt * 3));
    const low = car && !cold && pc.y + (pc.spec.height || 1.45) * .93 < -.3; this.pull = Math.max(0, Math.min(1, (this.pull || 0) + (low ? dt : -dt) * 1.2));

    // where to let the eye see through the surface to what is just under it
    const see = lake.U.uSee.value;
    see[0].set(P.x, P.z, this.inWater ? 1.5 : 0, .1);
    let n = 1; for (const c of this.cars.keys()) { if (n > 2) break; see[n++].set(c.x, c.z, c.spec.length * .75, c.spec.length * .2); }
    if (n < 3 && G.multi?.others) for (const o of G.multi.others.values()) { if (n > 2) break; if (o.d?.wm && !o.v && o.dist < 40) see[n++].set(o.x, o.z, 1.5, .1); } // friends too
    while (n < 3) see[n++].set(0, 0, 0, 0);

    this._below(dt);
    this._bubbleStep(dt);
    this.bobbers?.update(dt, G.focus?.x ?? P.x, G.focus?.z ?? P.z, this.cars, P, this.inWater);
    this.fx.update(dt, G.sky.sun.color, Math.min(1.6, G.sky.sun.intensity * .5), lake.U.uSkyC.value);

    // the lake is heard whenever it is near (nearest shore worked out at most 4 times a second)
    this._shoreT -= dt;
    const flip = lake.under !== this._wasUnder; this._wasUnder = lake.under;
    if ((this._shoreT <= 0 || flip) && G.audio?.setWater) {
      this._shoreT = .25;
      const fx = G.focus?.x ?? P.x, fz = G.focus?.z ?? P.z, sh = this.nearestShore(fx, fz, this._shore);
      G.audio.setWater({ d: sh.inWater ? 0 : sh.d, x: sh.x, z: sh.z, under: lake.under, swimming: this.swimming, winter: SZ.sno.value > .5 });
    }

    // the air that is left is only shown with the head under water
    if (this.short && this.breath < MAX_BREATH - .5) {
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
