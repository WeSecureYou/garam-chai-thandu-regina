// Real blades of grass around you. Low clumps are planted on a fixed grid, so a lawn looks the same when you come back;
// they shrink away with distance and are gone where the ground is paved, driven on, built on or under water.
import * as THREE from 'three';
import { hash, paved, pip, TILE } from './world.js';
import { SZ, onSeason } from './season.js';
import { FOLIAGE_SSS } from './nature.js';
const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

const STEP = .5;
function clump() { // twenty bent blades, each a thin triangle strip
  const P = [], N = [], C = [], r = rng(907);
  for (let i = 0; i < 20; i++) {
    const a = r() * 6.283, q = Math.sqrt(r()) * .34, x = Math.cos(a) * q, z = Math.sin(a) * q, h = .055 + r() * .085, d = r() * 6.283, w = .006 + r() * .005, bx = Math.cos(d), bz = Math.sin(d), l = (.25 + r() * .6) * h, tone = .75 + r() * .5;
    const at = (t, s) => [x + bx * l * t * t + bz * w * s * (1 - t), h * t * (1 - .15 * t), z + bz * l * t * t - bx * w * s * (1 - t)], A = at(0, -1), B = at(0, 1), D = at(.55, -1), E = at(.55, 1), T = at(1, 0);
    for (const v of [A, B, E, A, E, D, D, E, T]) { P.push(...v); N.push(bz * .25, 1, -bx * .25); const k = tone * (.42 + 7 * v[1]); C.push(k * (1 + v[1] * 1.2), k, k * .7); }
  }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return g;
}

export class Meadow {
  constructor(G) {
    this.G = G; const v = G.q.view || 700; this.R = v > 900 ? 17 : v > 600 ? 12 : 0; if (!this.R) return;
    this.max = Math.ceil(Math.PI * (this.R / STEP) ** 2); this.cells = new Map(); this.o = { value: new THREE.Vector3() };
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uO: this.o, uR: { value: this.R }, uGA: SZ.gA, uGB: SZ.gB, uT: SZ.time, uSno: SZ.sno });
      s.vertexShader = 'uniform vec3 uO,uGA,uGB; uniform float uR,uT,uSno; varying vec3 vG; varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vH=clamp(position.y/.10,0.,1.);
        vec2 gp=instanceMatrix[3].xz; float gh=fract(sin(dot(floor(gp*7.),vec2(12.99,78.23)))*43758.55), gd=distance(gp,uO.xz);
        transformed*=(1.-smoothstep(uR*.55,uR,gd+gh*2.))*(1.-smoothstep(0.,.3,uSno));
        transformed.xz+=vec2(sin(uT*1.7+gp.x*.8+gp.y*.3),cos(uT*1.4+gp.y*.7))*.22*transformed.y;
        vG=mix(uGA,uGB,gh)*1.9;`);
      s.fragmentShader = 'varying vec3 vG; varying float vH;\n' + FOLIAGE_SSS + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=vG;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90=0.; material.specularColorBlended*=.3;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        {
          vec3 sssTint = diffuseColor.rgb * vec3(1.35, 1.18, .82);
          reflectedLight.directDiffuse += foliageSSS(sssTint, geometryNormal, geometryViewDir, directionalLights[0].direction, directionalLights[0].color, .20, .06, 2.5, 1.15, .25 + .75 * vH);
        }
        #endif`);
    };
    m.customProgramCacheKey = () => 'meadow-sss1';
    this.m = new THREE.InstancedMesh(clump(), m, this.max); this.m.count = 0; this.m.frustumCulled = false; this.m.receiveShadow = true; G.scene.add(this.m); this.lx = this.lz = 1e9;
    onSeason(({ snowy }) => { this.m.visible = !snowy; });
  }
  ok(x, z) {
    const G = this.G; if (paved(x, z)) return false; if (!G.roads.open(G.M, x, z)) return false;
    // Keep 3D grass tufts off the Victoria Park round concrete/brick dance floor right up to the curb (r = 11.00 m).
    const gv = G.U?.garba?.value; if (gv && Math.hypot(x - gv.x, z - gv.y) < 11.30) return false;
    // Keep 3D grass tufts off the truck stop asphalt pad (30 x 22 m rotated by yaw).
    const tv = G.U?.truck?.value; if (tv && Math.abs(x - tv.x) < 22 && Math.abs(z - tv.y) < 22) { const dx = x - tv.x, dz = z - tv.y, cy = Math.cos(tv.z), sy = Math.sin(tv.z); if (Math.abs(dx * cy - dz * sy) < 15.25 && Math.abs(dx * sy + dz * cy) < 11.25) return false; }
    // house driveways and patios are laid by the clutter; until that block is planted, ask again later
    const C = G.props.clutter; if (C?.tiles) { const i = Math.floor(x / TILE), j = Math.floor(z / TILE); if (!C.tiles.has(i + ',' + j)) return; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const d of C.tiles.get((i + a) + ',' + (j + b))?.items.driveway || []) { const dx = x - d.x, dz = z - d.z, s = Math.sin(d.ry), c = Math.cos(d.ry); if (Math.abs(dx * c - dz * s) < 1.75 && Math.abs(dx * s + dz * c) < 3.35 * (d.sz || 1)) return false; } }
    for (const a of G.M.areasIn(Math.floor(x / TILE) + ',' + Math.floor(z / TILE))) if (a.k !== 'p' && pip(x, z, a.p)) return false;
    return !G.paved?.(x, z) && !G.onIce(x, z) && !G.walls.push({ x, z }, .25) && !G.walls.inside(G.M, x, z);
  }
  drop() { if (this.m) { this.G.scene.remove(this.m); this.m.dispose(); this.m.geometry.dispose(); } }
  update(x, z) {
    if (!this.R || !this.m.visible) return; const G = this.G; this.m.count = G.inside ? 0 : this.n || 0; if (G.inside) return; this.o.value.set(x, 0, z);
    if (Math.hypot(x - this.lx, z - this.lz) > 1.6) { // plan the next patch, nearest first
      this.lx = x; this.lz = z; const c = this.R / STEP | 0, i0 = Math.round(x / STEP), j0 = Math.round(z / STEP); this.todo = [];
      this.ring ||= (() => { const a = []; for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) if (i * i + j * j <= c * c) a.push([i, j]); return a.sort((p, q) => p[0] * p[0] + p[1] * p[1] - q[0] * q[0] - q[1] * q[1]); })();
      this.list = this.ring.map(([i, j]) => [i0 + i, j0 + j]); this.at = 0; this.w = 0; if (this.cells.size > 30000) this.cells.clear();
    }
    if (!this.list || G.player.car && Math.hypot(G.player.car.vx, G.player.car.vz) > 14) return; const end = performance.now() + .9, A = this.m.instanceMatrix.array;
    while (this.at < this.list.length) { // under a millisecond per frame; places seen before are free
      const [i, j] = this.list[this.at], k = i * 131072 + j; let q = this.cells.get(k);
      if (q === undefined) { if (performance.now() > end) return; const h = hash(i, j, 3), X = (i + h - .5) * STEP, Z = (j + hash(j, i, 4) - .5) * STEP; const y = this.ok(X, Z); q = y ? [X, Z, h * 6.283, .7 + hash(i, j, 5) * .8] : null; if (y === undefined) this.lx = 1e9; else this.cells.set(k, q); }
      this.at++; if (!q) continue; const o = this.w++ * 16, c = Math.cos(q[2]) * q[3], s = Math.sin(q[2]) * q[3];
      A[o] = c; A[o + 1] = 0; A[o + 2] = -s; A[o + 3] = 0; A[o + 4] = 0; A[o + 5] = q[3]; A[o + 6] = 0; A[o + 7] = 0; A[o + 8] = s; A[o + 9] = 0; A[o + 10] = c; A[o + 11] = 0; A[o + 12] = q[0]; A[o + 13] = -.03; A[o + 14] = q[1]; A[o + 15] = 1;
    }
    if (this.at === this.list.length) { this.at++; this.n = this.m.count = this.w; this.m.instanceMatrix.needsUpdate = true; }
  }
}
