// A world-aligned field like RaySynapse's diffuse probes (MIT, see public/models/CREDITS.md).
// The street needs only one layer. Ground and wall irradiance have different angular
// responses, so keep them side by side in a single, bilinearly filtered RGBA8 texture.
import * as THREE from 'three';
import { blockSkin, houseSkin, hash } from './world.js';
import { SZ } from './season.js';

const size = 72, step = 1.5, span = size * step;
const light = `
#if defined( RE_IndirectDiffuse )
  if (uBounce.z > 0.) {
    vec3 bp = (vec4(-vViewPosition,0.) * viewMatrix).xyz + cameraPosition;
    vec3 bn = (vec4(geometryNormal,0.) * viewMatrix).xyz;
    // Sample on the air side of a wall. Solid probes have zero weight, even when
    // the bilinear footprint overlaps a wall. Fall back to the sky above the street.
    vec2 bq = (bp.xz + 1.35 * bn.xz - uBounce.xy) / ${span}.0;
    vec2 bd = bp.xz - cameraPosition.xz;
    float bf = uBounce.z * (1. - smoothstep(4., 16., bp.y))
             * (1. - smoothstep(400., 1296., dot(bd, bd)))
             * (1. - smoothstep(.42, .48, max(abs(bq.x), abs(bq.y))));
    if (bf > .001) {
      vec2 uvB = (bq + .5) * vec2(.5, 1.);
      vec4 floorB = textureLod(tBounce, uvB, 0.);
      vec4 wallB = textureLod(tBounce, uvB + vec2(.5, 0.), 0.);
      float downB = .5 - .5 * bn.y;
      // Displace the constant hemisphere fill where buildings hide the sky. Keep
      // the original PMREM, emissives, direct sun and local lights independent.
      irradiance *= 1. - bf * (.42 * wallB.a + .18 * downB * floorB.a);
      // The worker encodes four units of ground irradiance and two of wall light per channel.
      irradiance += bf * (floorB.rgb * (3.8 * downB) + wallB.rgb * (2.1 + .4 * bn.y));
    }
  }
#endif
`;

function install(tex, state) {
  // Once, before the warm-up room. Changing the clock or entering a shop only
  // changes the uniform. Like glow.js, all materials must share the same texture.
  tex.isTexture = false;
  const chunks = THREE.ShaderChunk;
  chunks.lights_pars_begin = 'uniform sampler2D tBounce; uniform vec3 uBounce;\n' + chunks.lights_pars_begin;
  chunks.lights_fragment_maps = light + chunks.lights_fragment_maps;
  for (const k of ['lambert', 'phong', 'toon', 'standard', 'physical']) {
    Object.assign(THREE.ShaderLib[k].uniforms, { tBounce: { value: tex }, uBounce: { value: state } });
  }
}

// Use the same linear wall colours as the city builder. Glazing reflects very little diffusely.
function colour(b) {
  const r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3);
  if (b.k === 0) return houseSkin(b, r, r2, hash(b.x, b.z, 21 + b.i * .13), hash(b.z, b.x, 33 + b.i * .29)).col;
  const { col } = blockSkin(b, r, r2, b.name);
  return col.map(c => c * (b.k === 4 ? .21 : .68));
}

// Read only the nearby buckets. The walls index includes the tall landmarks and
// lazily unpacked outer blocks as well as buildings that aren't being drawn.
function* gather(G, job) {
  const { x, z, buildings, roads } = job, W = G.walls, R = G.roads, seen = new Set();
  const radius = span / 2 + 18 + 90;
  for (let i = Math.floor((x - radius) / W.C); i <= (x + radius) / W.C; i++) {
    for (let j = Math.floor((z - radius) / W.C); j <= (z + radius) / W.C; j++) {
      const bucket = W.g.get(W.key(i, j));
      if (!bucket) continue;
      for (const s of bucket) {
        const b = s[5];
        if (!b?.p || seen.has(b)) continue;
        seen.add(b);
        buildings.push({ p: b.p, h: b.h, col: colour(b) });
      }
    }
    yield;
  }
  for (let i = Math.floor((x - 95) / R.C); i <= (x + 95) / R.C; i++) {
    for (let j = Math.floor((z - 95) / R.C); j <= (z + 95) / R.C; j++) {
      const bucket = R.g.get(i + ',' + j);
      if (!bucket) continue;
      for (const [e, k] of bucket) {
        if (e.c > 3) continue;
        const p = e.p;
        roads.push([p[k*2-2], p[k*2-1], p[k*2], p[k*2+1], e.w / 2]);
      }
    }
    yield;
  }
}

export class Bounce {
  constructor() {
    const tex = new THREE.DataTexture(new Uint8Array(size * size * 8), size * 2, size);
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    this.state = new Float32Array(3);
    try {
      this.worker = new Worker(new URL('./bouncework.js', import.meta.url), { type: 'module' });
    } catch { return; }
    this.worker.onerror = () => { this.worker.terminate(); this.worker = null; this.state[2] = 0; };
    this.worker.onmessage = ({ data }) => {
      tex.image.data = data.pixels;
      tex.needsUpdate = true;
      this.state[0] = data.x; this.state[1] = data.z;
      this.ready = true; this.busy = false;
    };
    install(tex, this.state);
  }
  update(G) {
    if (!this.worker) return;
    const { focus, sky } = G;
    const outside = !G.inside && !G.tune.bay.on && (focus.y ?? 0) < 25;
    this.state[2] = this.ready && outside ? .18 + .82 * sky.day : 0;
    if (!outside || this.busy) return;
    if (!this.rows) {
      const last = this.job, sun = sky.sun, hemi = sky.hemi;
      const moved = !last || Math.abs(focus.x - last.x) > 9 || Math.abs(focus.z - last.z) > 9;
      if (!moved && Math.abs(sky.time - last.time) < .012 && Math.abs(sun.intensity - last.power) < .12 &&
          Math.abs(SZ.sno.value - last.snow) < .025 && Math.abs(sky.w.cloud - last.cloud) < .02 &&
          last.count === G.M.blds.length && last.season === sky.season) return;
      const job = this.job = {
        x: Math.round(focus.x / step) * step, z: Math.round(focus.z / step) * step, size, step,
        time: sky.time, power: sun.intensity, snow: SZ.sno.value, cloud: sky.w.cloud, wet: G.U.wet.value,
        count: G.M.blds.length, season: sky.season, buildings: [], roads: [],
        dir: sun.position.clone().sub(sun.target.position).normalize().toArray(),
        sun: sun.color.clone().multiplyScalar(sun.intensity).toArray(),
        sky: hemi.color.clone().multiplyScalar(hemi.intensity).toArray(),
        grass: SZ.gA.value.clone().lerp(SZ.gB.value, .5).toArray()
      };
      this.rows = gather(G, job);
    }
    const end = performance.now() + .25;
    while (!this.rows.next().done) if (performance.now() >= end) return;
    this.rows = null;
    this.busy = true;
    this.worker.postMessage(this.job);
  }
}
