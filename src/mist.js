// Low mist that knows the place: it lies over the lake and between trees at dawn, at dusk and after rain, and is gone from
// the open ground by noon. No pass of its own: one more term in the fog every surface already has. The idea (thick in the
// wood, clear on the meadow) is from DeerRT (src/main.ts, MIT); here it is one low layer, looked up along the line of sight.
import * as THREE from 'three';
import { LEAN } from './lean.js';
import { SZ } from './season.js';
import { TILE, pip } from './world.js';

const STEP = 60, CELL = 50, N = TILE / CELL; // metres between the 4 x 4 posts around the camera, and between the city's own samples
const P = new Float32Array(4), M = new Float32Array(16); // strength, drift, how thick at the camera, free; plain arrays stay shared when three copies uniforms
export const MIST = { uMist: { value: P }, uMistG: { value: M } };
for (const l of [THREE.UniformsLib.fog, ...Object.values(THREE.ShaderLib).map(s => s.uniforms)]) if (l === THREE.UniformsLib.fog || l.fogDensity) Object.assign(l, MIST);

export const MIST_PARS = /* glsl */`
  uniform vec4 uMist; uniform mat4 uMistG;
  float mistAt( const in vec2 p ) { // p: metres from the camera
    vec2 q = clamp( p * ${(1 / STEP).toFixed(6)} + 1.5, 0., 2.999 ), f = fract( q ); int i = int( q.x ), j = int( q.y ); f *= f * ( 3. - 2. * f );
    return mix( mix( uMistG[ j ][ i ], uMistG[ j ][ i + 1 ], f.x ), mix( uMistG[ j + 1 ][ i ], uMistG[ j + 1 ][ i + 1 ], f.x ), f.y );
  }
`;
// comes after fogFactor and fogDist; away from mist time it is one comparison
export const MIST_FRAGMENT = /* glsl */`
  if ( uMist.x > .0002 ) {
    vec2 mRay = ( vec4( vFogDir, 0. ) * viewMatrix ).xz, mAt = cameraPosition.xz + mRay;
    float mY0 = max( 0., cameraPosition.y ) * .34, mY1 = max( 0., vFogY ) * .34, mDy = mY1 - mY0;
    float mLow = abs( mDy ) < 1e-3 ? exp( - mY0 ) : ( exp( - mY0 ) - exp( - mY1 ) ) / mDy; // how much of the way lies in the layer
    float mPlace = ${LEAN ? '( uMist.z + 2. * mistAt( mRay * .7 ) ) * .333' : '( uMist.z + 2. * mistAt( mRay * .5 ) + mistAt( mRay ) ) * .25'};
    float mWisp = .85 + .32 * sin( mAt.x * .061 + uMist.y ) * sin( mAt.y * .073 - uMist.y * .7 ) + .16 * sin( mAt.x * .17 - mAt.y * .13 + uMist.y * 1.7 );
    fogFactor = 1. - ( 1. - fogFactor ) * max( .1, exp( - uMist.x * mPlace * mLow * mWisp * min( fogDist * fogDist / ( fogDist + 9. ), 320. ) ) ); // the first steps in front of you stay clear
  }
`;

const sat = x => Math.max(0, Math.min(1, x)), ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// how much there is by the hour and the weather. y: height of the sun; left: water a shower left behind
export const mistNow = (time, y, night, w, left) => {
  const low = (1 - ss(.10, .34, y)) * (time < 12 ? 1 : .75) * (1 - .6 * night), after = sat(left) * (1 - ss(.1, .5, w.rain)) * .7, day = ss(.003, .0058, w.fog) * .6;
  return .021 * (1 - SZ.sno.value) * (1 - w.haze) * (1 - .75 * ss(.28, .7, w.wind)) * Math.max(low, after, day);
};

export class Mist {
  constructor(G) { this.G = G; this.T = new Map(); this.k = 0; }
  // how readily mist gathers, 0 to 1, in 25 squares of one city tile: water most, then trees by their number, a park more than a street
  tile(i, j) {
    const G = this.G, k = i + ',' + j, had = this.T.get(k), list = G.props.tiles.get(k); if (had && (had.whole || !list)) return had.v;
    const v = new Float32Array(N * N), AR = G.M.areasIn(k);
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const x = i * TILE + (a + .5) * CELL, z = j * TILE + (b + .5) * CELL; let q = .06; for (const r of AR) if ((r.k === 'w' || r.k === 'p') && pip(x, z, r.p)) q = Math.max(q, r.k === 'w' ? 1 : .3); v[b * N + a] = q; }
    for (const p of list || []) if (p.id === 'elm' || p.id === 'spruce') { const a = Math.floor((p.x - i * TILE) / CELL), b = Math.floor((p.z - j * TILE) / CELL); if (a >= 0 && b >= 0 && a < N && b < N) v[b * N + a] = Math.min(1, v[b * N + a] + .075); }
    if (this.T.size > 60) this.T.delete(this.T.keys().next().value); this.T.set(k, { v, whole: !!list }); return v;
  }
  cell(a, b) { const i = Math.floor(a / N), j = Math.floor(b / N); return this.tile(i, j)[(b - j * N) * N + a - i * N]; }
  at(x, z) { const p = x / CELL - .5, q = z / CELL - .5, a = Math.floor(p), b = Math.floor(q), f = p - a, g = q - b; return (this.cell(a, b) * (1 - f) + this.cell(a + 1, b) * f) * (1 - g) + (this.cell(a, b + 1) * (1 - f) + this.cell(a + 1, b + 1) * f) * g; }
  none() { P[0] = this.k = 0; }
  update(dt, cam) {
    const G = this.G, want = G.water?.under ? 0 : G.sky.mistK || 0; P[0] = this.k = this.k + (want - this.k) * Math.min(1, dt * 2); if (this.k < .0002) return;
    P[1] = (P[1] + dt * (.05 + G.sky.w.wind * .25)) % 62.8318; const { x, z } = cam.position; P[2] = this.at(x, z);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) M[j * 4 + i] = this.at(x + (i - 1.5) * STEP, z + (j - 1.5) * STEP);
  }
}
