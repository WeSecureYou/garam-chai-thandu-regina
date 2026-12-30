// Light that sunlit snow, streets and walls throw into the shade, and the sky each spot can really see. High only.
// The idea of a world-aligned field of light probes comes from RaySynapse (MIT, see public/models/CREDITS.md).
//
// The flat ambient used to be the same everywhere: a fill lamp plus the sky picture. Here it is held back to the part of the sky
// that a spot sees, and the bounced light is added on its own. bouncework.js fills a field of 104 x 104 x 5 points, 2 m apart,
// that follows the player; each point holds the light on six faces. Every lit surface reads three of them, by its own slope.
// Off switch: BOUNCE.on = false while running, or ?bounce=0 in the address (then no shader knows about it at all).
import * as THREE from 'three';
import { blockSkin, houseSkin, hash } from './world.js';
import { SZ } from './season.js';
import { FACES, NY } from './bouncework.js';

export const BOUNCE = { on: true };
const ask = typeof location === 'undefined' ? '' : location.search, OFF = /[?&]bounce=0/.test(ask), DBG = /[?&]bouncedbg/.test(ask);
const size = 104, step = 2, span = size * step;
const pars = `
uniform highp sampler3D tBounce; uniform vec4 uBounce; uniform vec3 uBSky; // uBounce: corner x, corner z, strength, the light a full byte stands for; uBSky: colour of open shade
#define HAS_BOUNCE
vec3 bAdd = vec3( 0. ); vec3 bSky = vec3( 1. ); float bSee = 1.;
void bounceAt( const in vec3 p, const in vec3 n ) {
  // read on the air side of a wall
  vec2 q = ( p.xz + n.xz * 1.3 - uBounce.xy ) * ${(1 / span).toFixed(8)}, e = abs( q - .5 );
  float f = uBounce.z * ( 1. - smoothstep( .40, .485, max( e.x, e.y ) ) ) * ( 1. - smoothstep( 30., 60., p.y ) );
  if ( f < .002 ) return;
  float y = ( log2( max( p.y * .5 + .75, 1. ) ) + .5 ) * ${(1 / NY).toFixed(6)};
  vec3 w = n * n;
  vec4 a = textureLod( tBounce, vec3( ( q.x + ( n.x > 0. ? 0. : 1. ) ) * ${(1 / FACES).toFixed(8)}, q.y, y ), 0. );
  vec4 b = textureLod( tBounce, vec3( ( q.x + ( n.z > 0. ? 2. : 3. ) ) * ${(1 / FACES).toFixed(8)}, q.y, y ), 0. );
  vec4 c = textureLod( tBounce, vec3( ( q.x + ( n.y > 0. ? 4. : 5. ) ) * ${(1 / FACES).toFixed(8)}, q.y, y ), 0. );
  bAdd = ( a.rgb * a.rgb * w.x + b.rgb * b.rgb * w.z + c.rgb * c.rgb * w.y ) * uBounce.w * f;
  float see = a.a * w.x + b.a * w.z + c.a * w.y;
  bSee = mix( 1., see, f );
  // the flat ambient holds a share of plain ground light as well: that part is what the field replaces
  bSky = mix( vec3( 1. ), uBSky * max( see * ( .62 + .38 * n.y ), .06 ), f );
}
`;

const put = (chunk, from, to) => { const C = THREE.ShaderChunk; if (C[chunk].includes(from)) C[chunk] = C[chunk].replace(from, to); else console.error('bounce: three.js changed, look at ' + chunk); };
function install(uniforms) {
  // once, before the first shader is built: every lit material gets the same few lines, so there is no second kind of any of them
  const C = THREE.ShaderChunk;
  put('lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal );', 'irradiance += getIBLIrradiance( geometryNormal ) * bSky;');
  // a rough surface mirrors the same piece of sky; polished things keep their own reflections
  put('lights_fragment_maps', 'radiance += iblRadiance;', 'radiance += iblRadiance * mix( 1., bSee, smoothstep( .35, .85, material.roughness ) );');
  C.lights_pars_begin = pars + C.lights_pars_begin;
  C.lights_fragment_maps = `
#if defined( RE_IndirectDiffuse )
  if ( uBounce.z > 0. ) {
    bounceAt( ( vec4( - vViewPosition, 0. ) * viewMatrix ).xyz + cameraPosition, ( vec4( geometryNormal, 0. ) * viewMatrix ).xyz );
    irradiance = irradiance * bSky + bAdd;
  }
#endif
` + C.lights_fragment_maps;
  if (DBG) { // for the proof pictures only (studio/bounce-shots.mjs): 1 the bounced light alone, 2 the flat ambient that is left
    C.lights_pars_begin = 'uniform vec2 uBDbg; vec3 bAll = vec3( 0. );\n' + C.lights_pars_begin;
    C.lights_fragment_end += '\n#if defined( RE_IndirectDiffuse )\n bAll = irradiance;\n#endif\n';
    C.opaque_fragment = `#ifdef HAS_BOUNCE
  if ( uBDbg.x > .5 ) outgoingLight = ( uBDbg.x < 1.5 ? bAdd : bAll - bAdd ) * diffuseColor.rgb * RECIPROCAL_PI;
#endif
` + C.opaque_fragment;
  }
  for (const k of ['lambert', 'phong', 'toon', 'standard', 'physical']) Object.assign(THREE.ShaderLib[k].uniforms, uniforms);
}

// Use the same linear wall colours as the city builder. Glazing reflects very little diffusely.
function colour(b) {
  const r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3);
  if (b.k === 0) return houseSkin(b, r, r2, hash(b.x, b.z, 21 + b.i * .13), hash(b.z, b.x, 33 + b.i * .29)).col;
  const { col } = blockSkin(b, r, r2, b.name);
  // windows, trim and frames are part of the wall too: what comes back is paler than the brick alone
  const grey = (col[0] + col[1] + col[2]) / 3; const own = .62 - .36 * SZ.sno.value; /* on snow a full brick red reads as dirt */ return col.map(c => (c * own + grey * (1 - own)) * (b.k === 4 ? .21 : .68));
}

// Read only the nearby buckets. The walls index includes the tall landmarks and
// lazily unpacked outer blocks as well as buildings that aren't being drawn.
function* gather(G, job) {
  const { x, z, buildings, roads } = job, W = G.walls, R = G.roads, seen = new Set();
  const radius = span / 2 + 90;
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
  for (let i = Math.floor((x - span / 2 - 20) / R.C); i <= (x + span / 2 + 20) / R.C; i++) {
    for (let j = Math.floor((z - span / 2 - 20) / R.C); j <= (z + span / 2 + 20) / R.C; j++) {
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
    this.on = false; if (OFF) return;
    try { this.worker = new Worker(new URL('./bouncework.js', import.meta.url), { type: 'module' }); } catch { return; }
    const tex = new THREE.Data3DTexture(new Uint8Array(size * FACES * size * NY * 4), size * FACES, size, NY);
    tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
    tex.isTexture = false; // three copies textures when it makes a material; this one must stay shared
    this.state = new Float32Array([0, 0, 0, 1]); this.strength = 0; this.tint = new Float32Array([1, 1, 1]); this.look = new Float32Array(2); // typed arrays: three hands plain numbers and vectors to a material as copies
    this.worker.onerror = () => { this.worker.terminate(); this.worker = null; this.strength = 0; };
    this.worker.onmessage = ({ data }) => {
      tex.image.data = data.pixels; tex.needsUpdate = true; this.took = data.took;
      this.state[0] = data.x - (size - 1) * step / 2 - step / 2; this.state[1] = data.z - (size - 1) * step / 2 - step / 2; this.state[3] = data.scale;
      this.ready = true; this.busy = false;
    };
    install({ tBounce: { value: tex }, uBounce: { value: this.state }, uBSky: { value: this.tint }, ...(DBG && { uBDbg: { value: this.look } }) });
    this.on = true;
  }
  // only the street itself: faces for the phone, the garage and the shops are lit by their own lamps
  watch(scene) { if (!this.on) return; scene.onBeforeRender = () => { this.state[2] = this.strength; }; scene.onAfterRender = () => { this.state[2] = 0; }; }
  update(G, dt) {
    if (!this.worker) return;
    const { focus, sky } = G, outside = BOUNCE.on && !G.inside && !G.tune.bay.on;
    this.fade = this.ready ? Math.min(1, (this.fade || 0) + Math.min(dt || 0, .05)) : 0; // it comes in softly the first time
    this.strength = outside ? this.fade * (.6 + .4 * sky.day) : 0; // after dark the lamps rule: less is taken from the fill
    // under a clear sky the shade is lit by blue alone, and less of it: the sunlit side gives the rest. Under cloud it is neutral
    const blue = sky.day * (1 - Math.min(1, sky.w.cloud * 1.2)), hold = 1 - (.42 - .16 * SZ.sno.value) * blue; this.tint[0] = hold * (1 - .2 * blue); this.tint[1] = hold; this.tint[2] = hold * (1 + .3 * blue);
    if (!outside || this.busy) return;
    if (!this.rows) {
      const last = this.job, sun = sky.sun, hemi = sky.hemi, far = 12 + Math.min(16, G.player?.car ? Math.abs(G.player.car.speed || 0) * .5 : 0);
      const moved = !last || Math.abs(focus.x - last.x) > far || Math.abs(focus.z - last.z) > far;
      if (!moved && Math.abs(sky.time - last.time) < .04 && Math.abs(sun.intensity - last.power) < .12 && Math.abs(SZ.sno.value - last.snow) < .05 &&
          Math.abs(sky.w.cloud - last.cloud) < .03 && last.count === G.M.blds.length && last.season === sky.season) return;
      const day = sky.day, env = G.scene.environmentIntensity * Math.PI, hor = G.scene.fog.color, power = sun.intensity;
      const job = this.job = {
        x: Math.round(focus.x / step) * step, z: Math.round(focus.z / step) * step, size, step, time: sky.time, power, snow: SZ.sno.value,
        cloud: sky.w.cloud, wet: G.U.wet.value, count: G.M.blds.length, season: sky.season, buildings: [], roads: [],
        dir: sun.position.clone().sub(sun.target.position).normalize().toArray(),
        sun: sun.color.clone().multiplyScalar(power).toArray(),
        // what an open field gets from the sky: the fill lamp and the sky picture together
        sky: hemi.color.clone().multiplyScalar(hemi.intensity).add(hor.clone().multiplyScalar(env * .6)).toArray(),
        grass: SZ.gA.value.clone().lerp(SZ.gB.value, .5).toArray(), scale: 1 + 9 * day
      };
      this.rows = gather(G, job);
    }
    const end = performance.now() + .25;
    while (!this.rows.next().done) if (performance.now() >= end) return;
    this.rows = null; this.busy = true; this.worker.postMessage(this.job);
  }
}
