import * as THREE from 'three';
import { Sky as DaySky } from 'three/addons/objects/Sky.js';

// Sky dome, kept cloud picture, prairie cumulus/cumulonimbus volumetric bake, and internal cloud lightning.
// Kept equirectangular cloud picture updated in horizontal strips beside the shown one,
// dual-lobe Mie droplet scattering, multi-stroke lightning envelope, cloud-internal cleft glow,
// and procedural branched bolt channel adapted to WebGL2 GLSL from Overclock.js (MIT):
// https://github.com/Cookiebubba/Overclock.js (engine/src/clouds/{still,still-look,paint,light-wgsl,lightning,flash-wgsl,bolt}.js).
// Interleaved gradient noise dithering from DeerRT (src/main.ts, MIT).

// Build ONE tiling 256x256 RGBA periodic texture once at load:
// R: macro billow Worley + fBM (cohesive prairie cumulus & storm cell footprints)
// G: medium cauliflower Worley turrets (rounded boiling domes & anvil edges)
// B: fine fBM erosion detail
// A: smooth domain-warped wispy cirrus streaks
let _cloudTex = null;
function getCloudNoiseTex() {
  if (_cloudTex) return _cloudTex;
  const size = 256;
  const data = new Uint8Array(size * size * 4);

  const hash2 = (x, y, p, seed = 0) => {
    const wx = ((x % p) + p) % p;
    const wy = ((y % p) + p) % p;
    const h = Math.sin(wx * 127.1 + wy * 311.7 + p * 17.3 + seed * 53.7) * 43758.5453123;
    return h - Math.floor(h);
  };
  const hash2b = (x, y, p, seed = 0) => {
    const wx = ((x % p) + p) % p;
    const wy = ((y % p) + p) % p;
    const h = Math.sin(wx * 269.5 + wy * 183.3 + p * 41.7 + seed * 97.3) * 28461.713;
    return h - Math.floor(h);
  };
  const vnoise = (u, v, p) => {
    const x = u * p, y = v * p;
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, p);
    const b = hash2(ix + 1, iy, p);
    const c = hash2(ix, iy + 1, p);
    const d = hash2(ix + 1, iy + 1, p);
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  };
  const fbm = (u, v, baseP, octs) => {
    let sum = 0, amp = 0.5, norm = 0, p = baseP;
    for (let i = 0; i < octs; i++) {
      sum += vnoise(u, v, p) * amp;
      norm += amp;
      amp *= 0.5;
      p *= 2;
    }
    return sum / norm;
  };
  // Strictly periodic inverted Worley cellular domes (wraps cleanly mod p).
  const worley = (u, v, p, seed) => {
    const x = u * p, y = v * p;
    const ix = Math.floor(x), iy = Math.floor(y);
    let md = 9.0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = ix + dx, cy = iy + dy;
        const jx = hash2(cx, cy, p, seed) * 0.76 + 0.12;
        const jy = hash2b(cx, cy, p, seed) * 0.76 + 0.12;
        const rx = cx + jx - x;
        const ry = cy + jy - y;
        const d2 = rx * rx + ry * ry;
        if (d2 < md) md = d2;
      }
    }
    const d = Math.min(1.0, Math.sqrt(md));
    return 1.0 - d * d * (3.0 - 2.0 * d);
  };

  const nPix = size * size;
  const raw = [new Float32Array(nPix), new Float32Array(nPix), new Float32Array(nPix), new Float32Array(nPix)];
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      // R: cohesive macro clumps blending Worley domes with periodic fBM
      const wr1 = worley(u, v, 4, 3);
      const wr2 = worley(u + 0.37, v + 0.19, 8, 7);
      const fb1 = fbm(u, v, 4, 3);
      raw[0][i] = fb1 * 0.50 + wr1 * 0.36 + wr2 * 0.14;
      // G: puffy cauliflower turrets (Worley domes + fBM)
      const wg1 = worley(u + 0.13, v + 0.51, 10, 13);
      const wg2 = worley(u + 0.67, v + 0.29, 20, 19);
      const fg1 = fbm(u + 0.31, v + 0.17, 8, 3);
      raw[1][i] = wg1 * 0.46 + wg2 * 0.28 + fg1 * 0.26;
      // B: fine edge erosion detail
      raw[2][i] = fbm(u + 0.73, v + 0.59, 16, 3);
      // A: smooth domain-warped wispy cirrus filaments (strictly periodic in u and v)
      const wx = fbm(u + 0.21, v + 0.63, 4, 2) - 0.5;
      const wy = fbm(u + 0.57, v + 0.14, 4, 2) - 0.5;
      raw[3][i] = fbm(u + wx * 0.18, v + wy * 0.09 + 0.43, 8, 3);
    }
  }
  // Normalize each channel to full [0..1] dynamic range for crisp cloud shapes & blue gaps
  for (let c = 0; c < 4; c++) {
    const arr = raw[c];
    let mn = 1e9, mx = -1e9;
    for (let i = 0; i < nPix; i++) { if (arr[i] < mn) mn = arr[i]; if (arr[i] > mx) mx = arr[i]; }
    const inv = 1 / Math.max(1e-4, mx - mn);
    for (let i = 0; i < nPix; i++) {
      data[i * 4 + c] = Math.max(0, Math.min(255, Math.round((arr[i] - mn) * inv * 255)));
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  _cloudTex = tex;
  return tex;
}

// Horizon-concentrated equirectangular elevation mapping (bottom 17 deg gets ~48% of rows).
const STILL_LOW = -0.025;
const STILL_SPAN = 1.0 - STILL_LOW;
const STILL_UV_GLSL = `
  vec2 stillDirToUv(vec3 d) {
    float u = atan(d.z, d.x + 1e-6) * 0.15915494309 + 0.5;
    float t = clamp((d.y - ${STILL_LOW.toFixed(4)}) / ${STILL_SPAN.toFixed(4)}, 0.0, 1.0);
    float v = (-0.35 + sqrt(0.1225 + 2.6 * t)) * 0.76923076923;
    return vec2(u, v);
  }
  vec3 stillUvToDir(vec2 uv) {
    float az = (uv.x - 0.5) * 6.28318530718;
    float y = ${STILL_LOW.toFixed(4)} + ${STILL_SPAN.toFixed(4)} * uv.y * (0.35 + 0.65 * uv.y);
    float r = sqrt(max(0.0, 1.0 - y * y));
    return vec3(cos(az) * r, y, sin(az) * r);
  }
`;

// Dual-lobe Henyey-Greenstein droplet phase (narrow Mie silver-lining peak + broad forward + soft back-scatter)
// Ported from Overclock.js light-wgsl.js (MIT).
const PHASE_GLSL = `
  float hgPhaseCloud(float mu, float g) {
    float g2 = g * g;
    return 0.07957747 * (1.0 - g2) / pow(max(1.0 + g2 - 2.0 * g * mu, 1e-3), 1.5);
  }
  float cloudDroplets(float mu) {
    return min(hgPhaseCloud(mu, 0.90) * 0.36 + hgPhaseCloud(mu, 0.68) * 0.52 + hgPhaseCloud(mu, -0.32) * 0.12, 2.8);
  }
`;

// Shared prairie sky base + sun + moon + stars + aurora (always evaluated at screen res for sharp discs & stars).
const prairie = (lean, useStill) => `
  ${lean ? '#define LEAN_SKY 1' : ''}
  ${useStill ? '#define USE_STILL_CLOUD 1' : ''}
  uniform sampler2D uCloudNoise;
  ${useStill ? 'uniform sampler2D uCloudFront, uCloudBack; uniform float uCloudMix;' : ''}
  uniform vec3 uHorizon, uMoon, uBolt;
  uniform float uGold, uDusk, uDark, uIce, uOvercast, uRain, uHaze;
  uniform float uPale, uCumulus, uStratus, uStorm, uTorn, uCrisp, uAurora, uFlash, uLimb, uBoltSeed, uFogK;
  ${useStill ? STILL_UV_GLSL : ''}

  vec3 prairieSky(vec3 d, vec3 sun, vec3 daylight, vec3 disc) {
    float y = max(d.y, 0.0);
    float facing = clamp(dot(d, sun), -1.0, 1.0);
    float belt = exp(-y * 10.0);
    float west = pow(max(facing, 0.0), 3.2);
    float anti = pow(max(-facing, 0.0), 1.6);
    float sunUp = smoothstep(0.02, 0.35, sun.y);

    // Clear deep blue overhead: summer ~(0.06, 0.19, 0.52), harder/darker blue in winter.
    vec3 zenithBlue = mix(vec3(0.06, 0.19, 0.52), vec3(0.04, 0.14, 0.46), uCrisp);
    vec3 midBlue    = mix(vec3(0.14, 0.33, 0.66), vec3(0.10, 0.27, 0.62), uCrisp);
    // Pale only in the lowest ~10 degrees (y < 0.18).
    float horizonLow = exp(-y * 13.5);
    vec3 clearSky = mix(midBlue, zenithBlue, smoothstep(0.10, 0.68, y));
    clearSky = mix(clearSky, uHorizon, horizonLow * 0.78);

    vec3 skyBase = mix(daylight * 0.65, clearSky, (0.86 + 0.10 * uCrisp) * sunUp * (1.0 - uOvercast * 0.94) * (1.0 - uHaze * 0.85));

    // Sunset / sunrise: warm orange-amber toward sun, mauve/indigo-purple away.
    // On partly-to-mostly cloudy non-storm evenings, let low-sun colour reach the sky behind the cloud towers.
    float sunLowSky = smoothstep(-0.08, 0.04, sun.y) * (1.0 - smoothstep(0.14, 0.34, sun.y)) * (1.0 - uStorm * 0.85) * (1.0 - uRain * 0.72);
    float goldSky = max(uGold, sunLowSky * 0.88);
    vec3 sunsetHor = mix(vec3(0.24, 0.14, 0.34), vec3(1.28, 0.44, 0.13), west);
    sunsetHor = mix(sunsetHor, vec3(0.68, 0.28, 0.44), anti * 0.45 * (1.0 - west));
    vec3 afterglow = mix(vec3(0.020, 0.052, 0.185), sunsetHor, exp(-y * 4.8));
    vec3 sky = mix(skyBase, afterglow, max(uDusk, sunLowSky * 0.55) * 0.92 * (1.0 - 0.78 * uRain));
    sky += vec3(0.68, 0.24, 0.058) * goldSky * west * exp(-y * 3.0) * (1.0 - uOvercast * 0.50);

    // Golden-hour horizon band under a deep blue zenith.
    float low = goldSky * (1.0 - uOvercast * 0.45) * (1.0 - uHaze);
    if (low > 0.001) {
      sky *= mix(vec3(1.0), vec3(0.58, 0.74, 1.06), low * smoothstep(0.08, 0.46, y));
      vec3 goldBand = mix(vec3(0.64, 0.40, 0.48), vec3(1.26, 0.64, 0.25), west);
      sky = mix(sky, goldBand, low * 0.72 * exp(-y * 6.8));
      sky += vec3(0.66, 0.34, 0.10) * low * pow(max(facing, 0.0), 10.0) * exp(-y * 2.1);
    }

    // Wildfire smoke.
    if (uHaze > 0.01) {
      vec3 smokeSky = mix(vec3(0.26, 0.16, 0.10), uHorizon * vec3(1.06, 0.92, 0.78), 0.45 + 0.55 * belt);
      sky = mix(sky, smokeSky, uHaze * 0.76 * (1.0 - 0.7 * uDark));
      sky += vec3(0.95, 0.30, 0.05) * pow(max(facing, 0.0), 22.0) * uHaze * (1.0 - uDark) * 0.45;
    }

    // Night sky.
    vec3 night = mix(vec3(0.004, 0.009, 0.026), uHorizon * 0.82, belt);
    sky = mix(sky, night, uDark);
    sky += vec3(0.075, 0.044, 0.028) * max(uDark, uDusk * 0.45) * exp(-y * 9.5) * (1.0 - uHaze);

    // Exact match to fog colour (uHorizon) at the horizon so there is zero line.
    float horMatch = exp(-y * 28.0);
    sky = mix(sky, uHorizon, horMatch * (1.0 - uDark * 0.25));

    // Overcast & storm sky background — anchored to uHorizon so far buildings melt seamlessly into the sky behind them.
    if (uOvercast > 0.01) {
      vec3 ovBase = mix(mix(vec3(0.32, 0.37, 0.44) * uPale, uHorizon * 0.86, 0.55), uHorizon, exp(-y * 5.2));
      float stBreak = smoothstep(0.16, 0.36, y);
      vec3 stBase = mix(uHorizon, mix(uHorizon * 1.38, uHorizon * 1.62 + vec3(0.03, 0.04, 0.055), stBreak), smoothstep(0.06, 0.28, y));
      stBase = mix(stBase, mix(uHorizon * 0.88, uHorizon, exp(-y * 4.4)), uDark);
      vec3 overcastSky = mix(ovBase, stBase, uStorm * 0.92);
      // Warm glow peeks through distant horizon breaks during golden-hour cloudy skies.
      overcastSky = mix(overcastSky, sky, goldSky * (1.0 - uStorm) * exp(-y * 2.8) * 0.72);
      float ovWeight = (uOvercast * 0.78 + 0.20 * smoothstep(0.72, 0.98, uOvercast)) * (1.0 - goldSky * (1.0 - uStorm) * 0.62);
      sky = mix(sky, overcastSky, clamp(ovWeight, 0.0, 1.0));
    }

    // Small bright sun with a tight halo (no giant white wash).
    float sunDot = max(dot(d, sun), 0.0);
    float tightHalo = pow(sunDot, 220.0) * 0.55 + pow(sunDot, 1600.0) * 2.2;
    vec3 discCol = mix(min(disc, vec3(18.0, 17.0, 14.0)), min(disc, vec3(12.0, 9.0, 5.0)) * vec3(1.5, 0.42, 0.08), uHaze);
    float discVis = mix(1.0 - 0.985 * uOvercast, 0.75, uHaze * (1.0 - uOvercast * 0.7));
    sky += (discCol + vec3(1.0, 0.94, 0.82) * tightHalo) * discVis * (1.0 - uDark);

    // Ice-fog sun dogs.
    if (uIce > 0.01) {
      float a = (acos(facing) - 0.384) / 0.013;
      float dogs = exp(-abs(d.y - sun.y) * 34.0);
      sky += vec3(1.0, 0.86, 0.66) * uIce * exp(-a * a) * (0.07 + 0.42 * dogs);
    }

    // Night: Milky Way, varied-brightness stars, soft moon glow, aurora.
    if (uDark > 0.001) {
      float lunar = clamp(dot(d, uMoon), 0.0, 1.0);
      float mare = 0.78 + 0.22 * texture2D(uCloudNoise, d.xy * 1.4 + d.z, 0.0).g;
      vec3 moon = vec3(0.78, 0.86, 1.0) * (
        3.0 * mare * smoothstep(0.99988, 0.999935, lunar)
        + 0.22 * pow(lunar, 64.0)
        + 0.065 * pow(lunar, 10.0)
      );

      float mwCoord = d.x * 0.52 + d.y * 0.42 - d.z * 0.74;
      float mwBand = exp(-mwCoord * mwCoord * 14.0) * smoothstep(0.05, 0.38, y);
      float mwDust = texture2D(uCloudNoise, d.xz / (y + 0.35) * 0.8, 0.0).r;
      vec3 milkyWay = mix(vec3(0.025, 0.036, 0.068), vec3(0.065, 0.060, 0.085), mwDust) * mwBand * 0.82;

      vec2 p1 = d.xz / (1.0 + y) * 190.0;
      float s1 = hash(floor(p1));
      float b1 = pow(smoothstep(0.976, 1.0, s1), 1.8) * (0.45 + 1.35 * fract(s1 * 37.7));
      float pt1 = 1.0 - smoothstep(0.02, 0.24, length(fract(p1) - 0.5));
      float tw = 0.82 + 0.18 * sin(time * 2.2 + s1 * 90.0);
      float stars = b1 * pt1 * tw * smoothstep(0.03, 0.24, y);
      #ifndef LEAN_SKY
      vec2 p2 = d.xz / (1.0 + y) * 340.0 + 17.3;
      float s2 = hash(floor(p2));
      float b2 = pow(smoothstep(0.978, 1.0, s2), 1.4) * (0.28 + 0.75 * fract(s2 * 23.1));
      float pt2 = 1.0 - smoothstep(0.02, 0.22, length(fract(p2) - 0.5));
      stars += b2 * pt2 * smoothstep(0.05, 0.30, y) * (0.75 + 0.65 * mwBand);
      #endif
      vec3 starCol = mix(vec3(0.76, 0.87, 1.0), vec3(1.0, 0.89, 0.74), fract(s1 * 19.3));

      vec3 veil = vec3(0.0);
      if (uAurora > 0.01 && -d.z > 0.05) {
        float az = atan(d.x, -d.z);
        float drift = time * 0.028;
        float fold1 = 0.22 + 0.09 * sin(az * 2.8 + drift) + 0.06 * texture2D(uCloudNoise, vec2(az * 0.5, drift * 0.2), 0.0).r;
        float rays = 0.45 + 0.55 * texture2D(uCloudNoise, vec2(az * 3.5 + sin(drift) * 0.2, drift * 0.3), 0.0).b;
        float hA = y - fold1;
        float curtain = smoothstep(-0.035, 0.018, hA) * exp(-max(0.0, hA) * 6.5);
        float upper = smoothstep(0.02, 0.14, hA) * exp(-max(0.0, hA - 0.06) * 8.0);
        veil = (vec3(0.06, 0.48, 0.28) * curtain + vec3(0.19, 0.08, 0.34) * upper) * rays * smoothstep(0.05, 0.78, -d.z) * uAurora;
      }
      sky += uDark * (1.0 - uOvercast * 0.94) * (moon + milkyWay + starCol * stars + veil);
    }

    return mix(uHorizon, sky, smoothstep(-0.02, 0.02, d.y));
  }

  ${useStill ? `
  float boltHash(float n) { return fract(sin(n * 127.1 + uBoltSeed * 311.7) * 43758.5453); }

  // Cloud-internal lightning illumination + branched bolt channel.
  // Kept separate from the baked cloud picture so it flickers instantaneously with zero rebake.
  // Ported method from Overclock.js clouds/flash-wgsl.js & bolt.js (MIT).
  vec3 applyLightning(vec3 skyCol, vec4 cloudPremul, vec3 d) {
    if (uFlash < 0.005 || d.y < 0.0) return skyCol;
    vec3 bDir = normalize(uBolt);
    float dAng = length(d - bDir);
    float cAlpha = cloudPremul.a;
    float cLum = dot(cloudPremul.rgb / max(cAlpha, 0.02), vec3(0.3, 0.59, 0.11));

    // Internal cloud cleft diffusion: tight localized electric glow around the bolt while outer storm clouds stay dark & dramatic.
    vec2 nUv = d.xz / (max(d.y, 0.05) + 0.14) * 0.45;
    float cleft = texture2D(uCloudNoise, nUv * 1.3 + vec2(uBoltSeed * 0.17, 0.11), 0.0).g;
    float fine = texture2D(uCloudNoise, nUv * 3.1 - vec2(0.07, uBoltSeed * 0.23), 0.0).b;
    float cavity = pow(smoothstep(0.22, 0.78, cleft * 0.68 + fine * 0.32), 1.45);
    float thinEdge = mix(0.85, 0.14 + 1.25 * cavity, clamp(cAlpha, 0.0, 1.0));
    // Lower storm undersides near the bolt scatter strongest; outer cloud bank keeps its dark brooding silhouette.
    float baseGlow = exp(-max(0.0, d.y - bDir.y * 0.62) * 5.2) * (0.35 + 0.65 * (1.0 - smoothstep(0.05, 0.48, cLum)));
    float spread = exp(-dAng * 4.2) * 2.15 + exp(-dAng * 12.5) * 2.8 + 0.035;
    // Keep outer upper storm clouds dark while leaving the horizon band matched to uHorizon/fogColor.
    vec3 darkKeep = skyCol * mix(1.0, 0.56, clamp(uFlash * 0.7, 0.0, 1.0) * smoothstep(0.18, 0.65, dAng) * smoothstep(0.08, 0.26, d.y));
    vec3 glowCol = vec3(0.50, 0.72, 1.10) * uFlash * spread * thinEdge * baseGlow * smoothstep(0.0, 0.04, d.y);
    glowCol += vec3(0.24, 0.38, 0.70) * uFlash * exp(-dAng * 2.8) * 0.26 * (1.0 - cAlpha * 0.48);

    // Branched lightning bolt descending out of the dark cloud base along bDir
    vec3 refUp = abs(bDir.y) > 0.98 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    vec3 right = normalize(cross(refUp, bDir));
    vec3 up = cross(bDir, right);
    vec2 p = vec2(dot(d - bDir, right), dot(d - bDir, up));
    // Trunk runs from inside cloud (y = +0.08) down toward horizon/buildings (y = -bDir.y)
    float yTop = 0.09;
    float yBot = -max(0.08, bDir.y - 0.015);
    float t = clamp((yTop - p.y) / max(yTop - yBot, 0.01), 0.0, 1.0);
    float inY = smoothstep(yTop + 0.015, yTop - 0.012, p.y) * smoothstep(yBot - 0.01, yBot + 0.02, p.y);
    // Deterministic multi-scale kinks (after Overclock bolt.js recursive split)
    float kink = (sin(t * 17.0 + uBoltSeed * 19.3) * 0.018
                + sin(t * 43.0 + uBoltSeed * 7.1) * 0.0085
                + sin(t * 97.0 + uBoltSeed * 31.7) * 0.0038
                + (boltHash(floor(t * 28.0)) - 0.5) * 0.012) * smoothstep(0.0, 0.14, t);
    float trunkX = (boltHash(1.0) - 0.5) * 0.02 + kink;
    float distT = abs(p.x - trunkX);
    float boltMask = (exp(-distT * 780.0) * 2.6 + exp(-distT * 180.0) * 0.72) * inY;
    // Two downward side branches visible primarily on the first stroke (uLimb)
    if (uLimb > 0.04) {
      float b1Start = 0.20 + boltHash(3.0) * 0.16;
      float b1Side = boltHash(4.0) > 0.5 ? 1.0 : -1.0;
      float b1t = clamp((t - b1Start) / 0.38, 0.0, 1.0);
      float b1On = step(b1Start, t) * step(t, b1Start + 0.38) * (1.0 - b1t * 0.68);
      float b1x = trunkX + b1Side * b1t * 0.072 + sin(b1t * 31.0 + uBoltSeed * 13.0) * 0.007;
      boltMask += (exp(-abs(p.x - b1x) * 980.0) * 1.6 + exp(-abs(p.x - b1x) * 220.0) * 0.36) * b1On * inY * uLimb;

      float b2Start = 0.42 + boltHash(6.0) * 0.16;
      float b2Side = -b1Side;
      float b2t = clamp((t - b2Start) / 0.34, 0.0, 1.0);
      float b2On = step(b2Start, t) * step(t, b2Start + 0.34) * (1.0 - b2t * 0.72);
      float b2x = trunkX + b2Side * b2t * 0.056 + sin(b2t * 27.0 + uBoltSeed * 23.0) * 0.006;
      boltMask += (exp(-abs(p.x - b2x) * 1020.0) * 1.35 + exp(-abs(p.x - b2x) * 240.0) * 0.30) * b2On * inY * uLimb;
    }
    float shroud = smoothstep(0.0, 0.20, t);
    vec3 boltCol = mix(vec3(0.48, 0.72, 1.0), vec3(2.8, 2.95, 3.4), clamp(boltMask * 0.62, 0.0, 1.0)) * boltMask * uFlash * (0.35 + 0.65 * shroud);
    return darkKeep + glowCol + boltCol;
  }
  ` : ''}
`;

// Volumetric prairie cloud bake shader (renders into front/back RGBA16F equirectangular picture).
// Called in 1 horizontal strip per frame during normal updates -> ultra cheap per frame!
const CLOUD_BAKE_VERT = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const CLOUD_BAKE_FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D uCloudNoise;
  uniform vec3 uBakeSun, uBakeHorizon;
  uniform float uBakeTime, uBakeSpeed, uBakeCov, uBakeDens;
  uniform float uBakeGold, uBakeDusk, uBakeDark, uBakeOvercast, uBakeRain, uBakeHaze;
  uniform float uBakePale, uBakeCumulus, uBakeStratus, uBakeStorm, uBakeTorn, uBakeCrisp;
  uniform vec2 uBakeSize;
  ${STILL_UV_GLSL}
  ${PHASE_GLSL}

  void main() {
    vec2 uv = gl_FragCoord.xy / uBakeSize;
    vec3 dir = stillUvToDir(uv);
    float cy = max(dir.y, 0.008);

    vec3 outRgb = vec3(0.0);
    float outA = 0.0;

    // ---- Layer 1: High thin ice clouds (cirrus) — delicate prairie wisps ----
    if (dir.y > 0.03 && uBakeDark < 0.94 && uBakeStorm < 0.88) {
      vec2 cuv = dir.xz / (cy + 0.20) * 0.40 + vec2(uBakeTime * 0.00034, uBakeTime * 0.00010);
      vec2 cwarp = texture2D(uCloudNoise, cuv * 0.32 + vec2(0.11, 0.47), 0.2).rg - 0.5;
      vec2 streakUV = vec2(cuv.x * 1.25 + cwarp.x * 0.48, cuv.y * 0.52 + cwarp.y * 0.36);
      float cMask = smoothstep(0.42, 0.78, texture2D(uCloudNoise, cuv * 0.48 + vec2(0.17, 0.63), 0.4).r);
      float cStreak = texture2D(uCloudNoise, streakUV * 0.78, 0.2).a * 0.62
                    + texture2D(uCloudNoise, streakUV * 1.65 + vec2(0.3, 0.1), 0.5).a * 0.38;
      float cirrus = smoothstep(0.48, 0.82, cStreak) * cMask;
      float cirAmt = mix(0.14, 0.28, uBakeCrisp) * smoothstep(0.03, 0.22, cy) * (1.0 - uBakeOvercast * 0.88);
      vec3 cirCol = mix(vec3(0.95, 0.98, 1.02), vec3(1.38, 0.72, 0.44), clamp(uBakeGold * 0.85 + uBakeDusk * 0.62, 0.0, 1.0));
      cirCol *= (1.0 - 0.85 * uBakeDark);
      float aC = clamp(cirrus * cirAmt * (1.0 - uBakeDark * 0.85), 0.0, 1.0);
      outRgb = cirCol * aC;
      outA = aC;
    }

    // ---- Layer 2: Towering volumetric prairie cumulus / storm cumulonimbus / layered rain ----
    if (dir.y > 0.004 && uBakeCov > 0.01) {
      float distBase = 1.0 / (cy + 0.11);
      // Slight horizon LOD to prevent shimmer on far silhouettes
      float lod = clamp((1.0 - cy) * 1.6, 0.0, 1.8);
      vec2 drift = vec2(uBakeTime * uBakeSpeed * 26.0, uBakeTime * uBakeSpeed * 10.0);
      vec2 baseXZ = dir.xz * distBase * 0.56;
      // Taller ray step span in storms & golden-hour towers so vertical cumulus height reads clearly!
      float sunLowG = smoothstep(-0.08, 0.04, uBakeSun.y) * (1.0 - smoothstep(0.14, 0.34, uBakeSun.y)) * (1.0 - uBakeRain * 0.72);
      float sunsetTowers = max(max(uBakeGold, uBakeDusk * 0.85), sunLowG * 0.92) * (1.0 - uBakeStorm * 0.5);
      float tallFactor = mix(1.0, 1.95, max(uBakeStorm, sunsetTowers * 0.72));
      vec2 stepXZ = dir.xz * distBase * (0.095 * tallFactor);
      vec2 sunDir2 = normalize(uBakeSun.xz + vec2(1e-4, 0.0));

      float cov = clamp(uBakeCov, 0.0, 1.0);
      float thr = mix(0.68, 0.28, cov);

      // Keep crisp winter clear skies clean (no puffy summer cumulus clutter),
      // while letting sunny summer & sunset show strong distinct prairie towers!
      float winterClean = uBakeCrisp * (1.0 - uBakeCumulus * 0.65) * (1.0 - uBakeOvercast);
      thr = mix(thr, 0.88, winterClean);

      // Sunset / golden hour: break up solid flat stratus into dramatic towering banks with lit edges!
      float goldenBreak = max(max(uBakeGold, uBakeDusk * 0.7), sunLowG * 0.92) * (1.0 - uBakeStorm);
      float full = clamp(max(uBakeOvercast * (1.0 - goldenBreak * 0.68), uBakeStorm) * 1.08, 0.0, 1.0);

      // Storm / rain macro modulation: distinct storm cell walls, anvil heads & brooding bases (not flat soup!)
      float frontWave = texture2D(uCloudNoise, baseXZ * 0.14 + drift * 0.35 + vec2(0.23, 0.61), lod + 0.6).r;
      float cellWave = texture2D(uCloudNoise, baseXZ * 0.30 - drift * 0.22 + vec2(0.51, 0.17), lod + 0.3).r;
      float stormBias = uBakeStorm * (smoothstep(0.26, 0.78, frontWave) * 0.26 + 0.10);
      // In plain rain/overcast keep varied light lanes so clouds read as sculpted rolls, not uniform grey.
      // Above the horizon band (cy > 0.10), widen rain-deck contrast without disturbing the horizon haze match.
      float upperRain = smoothstep(0.10, 0.28, cy) * uBakeRain * (1.0 - uBakeStorm);
      float deckMix = smoothstep(0.28, 0.76, frontWave * 0.60 + cellWave * 0.40);
      float deckThr = mix(mix(-0.18, 0.16, deckMix), mix(0.06, 0.44, deckMix), upperRain);
      thr = mix(thr, deckThr, full * (1.0 - uBakeStorm * 0.35));
      thr = mix(thr, mix(0.48, 0.38, uBakeOvercast) - stormBias * 0.35, goldenBreak * 0.78);
      // Ensure dramatic prairie supercell / towering storm banks have flat dark shelf bases with torn lighter gaps above ~12 deg (cy ~ 0.21)
      float upperStorm = smoothstep(0.16, 0.30, cy) * uBakeStorm;
      if (uBakeStorm > 0.05) {
        float tearN = texture2D(uCloudNoise, baseXZ * 0.62 - drift * 0.18 + vec2(0.73, 0.29), lod + 0.1).g;
        float gapMask = smoothstep(0.36, 0.74, frontWave * 0.48 + cellWave * 0.34 + tearN * 0.18);
        float lowThr = mix(-0.08, 0.24, gapMask);
        float hiThr = mix(0.14, 0.62, gapMask);
        thr = mix(thr, mix(lowThr, hiThr, upperStorm), uBakeStorm * 0.88);
      }

      const int STEPS = 16;
      const float INV_STEPS = 1.0 / 16.0;
      float dayFactor = smoothstep(-0.10, 0.14, uBakeSun.y);
      // High clouds catch low-sun golden/coral fire even on partly-to-mostly cloudy evenings (unless a closed storm).
      float sunLow = smoothstep(-0.08, 0.04, uBakeSun.y) * (1.0 - smoothstep(0.14, 0.34, uBakeSun.y));
      float duskAmt = max(max(uBakeGold * 0.92, uBakeDusk), sunLow * 0.92 * (1.0 - uBakeRain * 0.72)) * (1.0 - uBakeStorm * 0.85);
      float mu = clamp(dot(dir, uBakeSun), -1.0, 1.0);
      float phase = cloudDroplets(mu);
      float towardSun = pow(max(mu, 0.0), 2.4);
      float antiSun = pow(max(-mu, 0.0), 1.5);
      float rimTight = pow(max(mu, 0.0), 9.0);

      // Ambient hemisphere lighting (Overclock dome_at idea: cool blue zenith, warm horizon on sun side, plum anti-sun)
      vec3 skyAbove = mix(vec3(0.40, 0.54, 0.78), vec3(0.18, 0.22, 0.38), duskAmt * 0.7);
      vec3 horWarm = mix(vec3(0.88, 0.93, 1.00), vec3(1.52, 0.68, 0.28), duskAmt);
      vec3 horCool = mix(vec3(0.56, 0.66, 0.82), vec3(0.56, 0.32, 0.54), duskAmt);
      vec3 horAmb = mix(horCool, horWarm, towardSun);
      // Cool-neutral prairie bounce (avoids muddy brown-grey undersides on sunny summer cumulus)
      vec3 groundBounce = mix(vec3(0.32, 0.38, 0.48), vec3(0.46, 0.52, 0.62), dayFactor * (1.0 - uBakeStorm * 0.7));

      // Fixed subtle blue-noise-like vertical offset per azimuth column (static in world space -> zero shimmer)
      float jitter = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) * 0.35 + 0.32;

      vec3 colAccum = vec3(0.0);
      float trans = 1.0;
      float optDepth = 0.0;

      for (int i = 0; i < STEPS; i++) {
        if (trans < 0.015) break;
        float h = (float(i) + jitter) * INV_STEPS;
        vec2 p = baseXZ + stepXZ * h;

        // Vertical anvil flare at the top of prairie storm towers!
        float anvil = smoothstep(0.60, 0.90, h) * uBakeStorm * 0.30;
        // Lean towers slightly with high-altitude shear
        vec2 shear = vec2(h * h * 0.14 * uBakeStorm, h * 0.05);
        vec2 ps = p + shear;

        float macro = texture2D(uCloudNoise, ps * 0.42 + drift, lod).r;
        float turret = texture2D(uCloudNoise, ps * 1.15 + vec2(h * 0.22, -h * 0.16) + drift * 1.25, lod).g;
        float erode = texture2D(uCloudNoise, ps * 3.10 + vec2(-h * 0.19, h * 0.33) + drift * 1.65, lod).b;

        // Flat condensation base (sharp cut near h = 0) + billowing domed top profile
        float baseCut = smoothstep(0.0, 0.11, h);
        float profile = h * h * mix(0.46, 0.28, uBakeStorm * smoothstep(0.45, 0.85, h));
        float shape = macro * 0.72 + turret * 0.28 + anvil;
        float edgeErode = mix(0.28, 0.18, uBakeStorm * (1.0 - h)) * (erode - 0.45);
        float dRaw = shape - thr - profile - edgeErode;
        float dStep = smoothstep(0.0, 0.095, dRaw) * (0.22 + 0.78 * baseCut);

        // Low ragged scud wisps drifting beneath storm/rain bases
        float scud = 0.0;
        if (uBakeTorn > 0.05 && h < 0.22) {
          float sN = texture2D(uCloudNoise, p * 1.85 + drift * 2.1 + vec2(0.4, 0.2), lod).g;
          scud = smoothstep(0.62, 0.86, sN) * (1.0 - h * 4.5) * uBakeTorn * 0.42;
          dStep = max(dStep, scud);
        }

        if (dStep > 0.004) {
          // 3-step self-shadowing toward sun (Overclock sun_depth idea: close lump + mid tower + far anvil)
          float s1 = texture2D(uCloudNoise, (ps + sunDir2 * 0.075) * 0.42 + drift, lod).r;
          float s2 = texture2D(uCloudNoise, (ps + sunDir2 * 0.20) * 0.42 + drift, lod).r;
          float s3 = texture2D(uCloudNoise, (ps + sunDir2 * 0.38) * 0.42 + drift, lod + 0.4).r;
          // At golden hour/sunset high tops stay lit longer than ground bases!
          float topSunBonus = smoothstep(0.35, 0.92, h) * duskAmt * 0.42;
          float occl = clamp((s1 - thr - profile) * 2.2, 0.0, 1.0) * 0.45
                     + clamp((s2 - thr - profile) * 1.9, 0.0, 1.0) * 0.33
                     + clamp((s3 - thr - profile) * 1.6, 0.0, 1.0) * 0.22;
          // Fair-weather prairie cumulus transmit bright white light on flanks/tops while keeping a soft cool blue-grey base.
          float tauScale = mix(1.0, 1.75, uBakeStorm);
          float tau = (occl * 1.85 + (1.0 - h) * 0.92) * tauScale * (1.0 - topSunBonus);
          float directTrans = exp(-tau);

          // Beer-powder multi-scattering (keeps thick clouds sculpted instead of flat white/grey)
          float powder = mix(1.0 - 0.35 * exp(-optDepth * 2.0), 1.0, smoothstep(0.2, 0.9, mu));
          float multi = 0.72 / (1.0 + 0.28 * tau);
          float sunLit = directTrans * (0.55 + 0.45 * powder) + multi * 0.55;

          // Long rolling billows on overcast/rain decks
          float roll = mix(1.0, 0.66 + 0.40 * smoothstep(0.22, 0.78, cellWave) + 0.24 * smoothstep(0.25, 0.75, turret), full * (1.0 - uBakeStorm * 0.25));

          // Direct sun color (warm golden-orange at sunset, bright crisp white at noon)
          vec3 directCol = mix(vec3(1.18, 1.18, 1.16), vec3(1.62, 0.72, 0.26), duskAmt);
          directCol = mix(directCol, vec3(0.95, 0.52, 0.28), uBakeHaze * 0.65);

          // Fair-weather prairie cumulus: light cool blue-grey flat base, BRIGHT crisp white sunlit tops!
          float litCurve = smoothstep(0.06, 0.76, (1.0 - occl * 0.78) * (0.34 + 0.66 * h));
          vec3 baseCol = mix(vec3(0.46, 0.56, 0.72), vec3(0.32, 0.40, 0.52), uBakeStratus);
          vec3 topCol  = vec3(1.24, 1.24, 1.22);
          vec3 stepCol = mix(baseCol, topCol, litCurve);
          // Blend in subtle physical ambient/multi-scatter lift on thick sunny towers so sunlit faces always read bright white.
          vec3 physLift = mix(groundBounce, mix(skyAbove, horAmb, 0.55), clamp(h * 0.8 + 0.2, 0.0, 1.0)) * 0.18 + directCol * sunLit * (0.18 + 0.22 * phase * (1.0 - uBakeOvercast * 0.65));
          stepCol = mix(stepCol, stepCol + physLift * 0.45, 0.65 * dayFactor) * mix(0.22, 1.0, dayFactor);

          // Silver/gold forward-scattered rim around thin cloud edges facing the sun
          float thinRim = (1.0 - smoothstep(0.12, 0.82, dStep)) * (0.35 + 0.65 * h);
          vec3 rimCol = mix(vec3(1.22, 1.20, 1.15), vec3(2.25, 0.88, 0.28), duskAmt);
          stepCol += rimCol * (rimTight * 0.85 + pow(max(mu, 0.0), 3.6) * 0.30) * thinRim * (0.35 + 0.65 * dayFactor) * (1.0 - uBakeStorm * 0.65);

          // Sunset / golden hour: deep indigo-plum bases + blazing fiery amber/coral sunlit edges & anti-solar pink
          if (duskAmt > 0.01) {
            vec3 warmBase = mix(vec3(0.18, 0.13, 0.30), vec3(0.58, 0.22, 0.20), towardSun * 0.85);
            vec3 warmMid  = mix(vec3(0.52, 0.26, 0.42), vec3(1.48, 0.52, 0.18), towardSun);
            vec3 warmTop  = mix(vec3(0.78, 0.40, 0.52), vec3(2.05, 0.92, 0.32), towardSun);
            vec3 duskCol = mix(warmBase, mix(warmMid, warmTop, smoothstep(0.32, 0.90, h)), smoothstep(0.08, 0.80, directTrans * 0.60 + h * 0.50));
            duskCol += vec3(0.92, 0.38, 0.48) * antiSun * h * 0.26;
            duskCol += vec3(2.35, 0.94, 0.26) * thinRim * pow(max(mu, 0.0), 2.8) * (0.42 + 0.78 * directTrans);
            stepCol = mix(stepCol, duskCol, duskAmt * 0.92);
          }

          // Layered overcast / rain / snow / blizzard / ice fog: anchored to uBakeHorizon so far buildings melt cleanly!
          if (uBakeOvercast > 0.01) {
            float rainDay = upperRain * dayFactor;
            float ovShade = clamp(directTrans * mix(0.48, 0.56, rainDay) + h * mix(0.42, 0.48, rainDay) + (frontWave * 0.45 + cellWave * 0.55 - 0.5) * mix(0.36, 0.68, rainDay) + (turret - 0.5) * (0.28 * rainDay), 0.0, 1.0);
            vec3 ovDark = uBakeHorizon * mix(mix(0.78, 0.64, uBakeRain), 0.40, rainDay);
            vec3 ovLit  = mix(uBakeHorizon * mix(1.12, 1.38, rainDay), vec3(0.74, 0.78, 0.84) * mix(1.0, 1.24, rainDay) * uBakePale * mix(0.22, 1.0, dayFactor), mix(0.32, 0.46, rainDay));
            vec3 ovCol = mix(ovDark, ovLit, smoothstep(mix(0.08, 0.18, rainDay), mix(0.92, 0.82, rainDay), ovShade));
            stepCol = mix(stepCol, ovCol, uBakeOvercast * 0.86 * (1.0 - uBakeStorm * 0.65) * (1.0 - goldenBreak * 0.82));
          }

          // Saskatchewan prairie thunderstorm: anchored to uBakeHorizon at the horizon haze so far buildings melt cleanly,
          // rising into brooding heavy dark flat bases and torn silver-lit gaps/anvil tops above ~12 deg!
          if (uBakeStorm > 0.01) {
            float coreDark = smoothstep(0.22, 0.76, frontWave * 0.58 + cellWave * 0.42);
            float heavyBase = (1.0 - smoothstep(0.06, 0.46, h)) * (0.45 + 0.55 * coreDark);
            vec3 stBase = mix(uBakeHorizon * 0.56, uBakeHorizon * 0.22, coreDark);
            vec3 stMid  = mix(uBakeHorizon * 0.96, uBakeHorizon * 0.44, coreDark);
            vec3 stTop  = mix(uBakeHorizon * 1.48, mix(uBakeHorizon * 2.15, vec3(0.88, 0.92, 0.96), 0.46), smoothstep(0.24, 0.84, directTrans));
            float towerLit = smoothstep(0.08, 0.82, directTrans * 0.62 + h * 0.52);
            vec3 stCol = mix(stBase, mix(stMid, stTop, smoothstep(0.30, 0.86, towerLit)), smoothstep(0.06, 0.72, h * 0.68 + directTrans * 0.44));
            stCol = mix(stCol, uBakeHorizon * mix(0.38, 0.20, coreDark), heavyBase * 0.55 * upperStorm);
            stCol += mix(uBakeHorizon * 1.65, vec3(0.95, 0.95, 0.92), 0.45) * thinRim * (0.28 + 0.48 * towardSun) * smoothstep(0.14, 0.76, h) * (0.4 + 0.6 * upperStorm);
            // At night keep stCol smoothly tied to uBakeHorizon
            stCol = mix(stCol, mix(uBakeHorizon * 0.96, uBakeHorizon * 0.54, h), uBakeDark);
            stepCol = mix(stepCol, stCol, uBakeStorm * 0.96);
          }

          // Night clouds (including night rain): anchored to uBakeHorizon so far city silhouettes blend naturally.
          if (uBakeDark > 0.001) {
            vec3 nCol = mix(uBakeHorizon * 0.98, uBakeHorizon * 0.58 + vec3(0.006, 0.010, 0.020), h);
            stepCol = mix(stepCol, nCol, uBakeDark);
          }

          float aStep = clamp(dStep * mix(0.36, mix(0.52, 0.42, upperStorm), max(uBakeOvercast, uBakeStorm)) * (10.0 * INV_STEPS), 0.0, 0.88);
          optDepth += aStep * 1.4;
          stepCol *= roll;
          colAccum += trans * aStep * stepCol;
          trans *= (1.0 - aStep);
        }
      }

      float cloudAlpha = (1.0 - trans) * smoothstep(0.004, 0.08, cy);
      if (cloudAlpha > 0.002) {
        vec3 cloudFinal = colAccum / max(1.0 - trans, 1e-4);
        // Subtle dark rain curtains / virga descending beneath heavy storm bases near the horizon
        if (uBakeRain > 0.25 && cy < 0.16) {
          float shaftN = texture2D(uCloudNoise, vec2(dir.x * 3.8 + dir.z * 2.4, 0.25) + drift * 0.3, lod + 0.6).r;
          float virga = smoothstep(0.38, 0.78, shaftN) * (1.0 - smoothstep(0.03, 0.16, cy)) * uBakeRain * 0.32;
          cloudFinal = mix(cloudFinal, uBakeHorizon * 0.82, virga);
        }
        // Seamless aerial perspective blend into uBakeHorizon so far buildings melt cleanly into the sky behind them.
        vec3 aerialCloud = mix(uBakeHorizon, cloudFinal, smoothstep(0.015, mix(0.22, 0.12, goldenBreak * 0.6), cy));
        vec3 cPremul = aerialCloud * cloudAlpha;
        // Over composite onto Layer 1 cirrus (both premultiplied)
        outRgb = cPremul + outRgb * (1.0 - cloudAlpha);
        outA = cloudAlpha + outA * (1.0 - cloudAlpha);
      }
    }

    gl_FragColor = vec4(clamp(outRgb, 0.0, 12.0), clamp(outA, 0.0, 1.0));
  }
`;

// Overclock-style incremental kept cloud picture (front + back equirectangular HalfFloat targets).
// Updates in 1 horizontal strip/frame during play so frame cost stays minimal with zero weather hitch.
class StillCloudBaker {
  constructor(uniforms, tier) {
    this.u = uniforms;
    this.w = tier === 2 ? 2048 : 1024;
    this.h = tier === 2 ? 512 : 256;
    this.strips = 32;
    this.stripH = this.h / this.strips;
    const opt = {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    };
    this.front = new THREE.WebGLRenderTarget(this.w, this.h, opt);
    this.back = new THREE.WebGLRenderTarget(this.w, this.h, opt);

    // Baked snapshot uniforms (frozen for the duration of one 32-strip panorama)
    this.bu = {
      uCloudNoise: uniforms.uCloudNoise,
      uBakeSun: { value: new THREE.Vector3(0, 1, 0) },
      uBakeHorizon: { value: new THREE.Color('#b3c3d4') },
      uBakeTime: { value: 0 },
      uBakeSpeed: { value: 0.000017 },
      uBakeCov: { value: 0.4 },
      uBakeDens: { value: 0.4 },
      uBakeGold: { value: 0 },
      uBakeDusk: { value: 0 },
      uBakeDark: { value: 0 },
      uBakeOvercast: { value: 0 },
      uBakeRain: { value: 0 },
      uBakeHaze: { value: 0 },
      uBakePale: { value: 1 },
      uBakeCumulus: { value: 0 },
      uBakeStratus: { value: 0 },
      uBakeStorm: { value: 0 },
      uBakeTorn: { value: 0 },
      uBakeCrisp: { value: 0 },
      uBakeSize: { value: new THREE.Vector2(this.w, this.h) },
    };

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.bu,
      vertexShader: CLOUD_BAKE_VERT,
      fragmentShader: CLOUD_BAKE_FRAG,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.NoBlending,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.built = false;
    this.baking = false;
    this.row = 0;
    this.fading = false;
    this.fadeT = 0;
    this.fadeDur = 2.0;
    this.lastSnap = null;
    this.lastSun = new THREE.Vector3(0, 1, 0);
    this.lastTime = -999;

    this.vp = new THREE.Vector4();
    this.sc = new THREE.Vector4();

    // Wire display material to front/back initially
    uniforms.uCloudFront.value = this.front.texture;
    uniforms.uCloudBack.value = this.back.texture;
    uniforms.uCloudMix.value = 0;
  }

  snapshot(sun) {
    const u = this.u;
    this.bu.uBakeSun.value.copy(sun).normalize();
    this.bu.uBakeHorizon.value.copy(u.uHorizon.value);
    this.bu.uBakeTime.value = u.time.value;
    this.bu.uBakeSpeed.value = u.cloudSpeed.value;
    this.bu.uBakeCov.value = u.cloudCoverage.value;
    this.bu.uBakeDens.value = u.cloudDensity.value;
    this.bu.uBakeGold.value = u.uGold.value;
    this.bu.uBakeDusk.value = u.uDusk.value;
    this.bu.uBakeDark.value = u.uDark.value;
    this.bu.uBakeOvercast.value = u.uOvercast.value;
    this.bu.uBakeRain.value = u.uRain.value;
    this.bu.uBakeHaze.value = u.uHaze.value;
    this.bu.uBakePale.value = u.uPale.value;
    this.bu.uBakeCumulus.value = u.uCumulus.value;
    this.bu.uBakeStratus.value = u.uStratus.value;
    this.bu.uBakeStorm.value = u.uStorm.value;
    this.bu.uBakeTorn.value = u.uTorn.value;
    this.bu.uBakeCrisp.value = u.uCrisp.value;
  }

  recordState(sun) {
    const u = this.u;
    this.lastSun.copy(sun).normalize();
    this.lastTime = u.time.value;
    this.lastSnap = {
      cov: u.cloudCoverage.value,
      ov: u.uOvercast.value,
      st: u.uStorm.value,
      rain: u.uRain.value,
      gold: u.uGold.value,
      dusk: u.uDusk.value,
      dark: u.uDark.value,
      crisp: u.uCrisp.value,
      haze: u.uHaze.value,
      cum: u.uCumulus.value,
      str: u.uStratus.value,
      pale: u.uPale.value,
      hr: u.uHorizon.value.r,
      hg: u.uHorizon.value.g,
      hb: u.uHorizon.value.b,
    };
  }

  isStale(sun) {
    if (!this.built || !this.lastSnap) return true;
    const u = this.u, s = this.lastSnap;
    const turnLim = Math.abs(sun.y) < 0.16 ? 0.004 : 0.009;
    const sunDot = Math.max(-1, Math.min(1, this.lastSun.dot(sun)));
    if (sunDot < Math.cos(turnLim)) return true;
    if (Math.abs(u.time.value - this.lastTime) > 14.0) return true;
    if (Math.abs(u.cloudCoverage.value - s.cov) > 0.015) return true;
    if (Math.abs(u.uOvercast.value - s.ov) > 0.02) return true;
    if (Math.abs(u.uStorm.value - s.st) > 0.02) return true;
    if (Math.abs(u.uRain.value - s.rain) > 0.025) return true;
    if (Math.abs(u.uGold.value - s.gold) > 0.02) return true;
    if (Math.abs(u.uDusk.value - s.dusk) > 0.02) return true;
    if (Math.abs(u.uDark.value - s.dark) > 0.02) return true;
    if (Math.abs(u.uCrisp.value - s.crisp) > 0.025) return true;
    if (Math.abs(u.uHaze.value - s.haze) > 0.025) return true;
    if (Math.abs(u.uCumulus.value - s.cum) > 0.04) return true;
    if (Math.abs(u.uStratus.value - s.str) > 0.04) return true;
    if (Math.abs(u.uPale.value - s.pale) > 0.06) return true;
    if (Math.abs(u.uHorizon.value.r - s.hr) + Math.abs(u.uHorizon.value.g - s.hg) + Math.abs(u.uHorizon.value.b - s.hb) > 0.055) return true;
    return false;
  }

  drawStrip(renderer, target, y0, h, useScissor) {
    const prevRT = renderer.getRenderTarget();
    const prevFace = renderer.getActiveCubeFace();
    const prevMip = renderer.getActiveMipmapLevel();
    const prevAutoClear = renderer.autoClear;
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    const prevScTest = renderer.getScissorTest();
    renderer.getViewport(this.vp);
    renderer.getScissor(this.sc);

    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    renderer.setRenderTarget(target);
    renderer.setViewport(0, 0, this.w, this.h);
    if (useScissor) {
      renderer.setScissor(0, y0, this.w, h);
      renderer.setScissorTest(true);
    } else {
      renderer.setScissorTest(false);
    }
    renderer.render(this.mesh, this.cam);

    renderer.setRenderTarget(prevRT, prevFace, prevMip);
    renderer.setViewport(this.vp);
    renderer.setScissor(this.sc);
    renderer.setScissorTest(prevScTest);
    renderer.autoClear = prevAutoClear;
    renderer.xr.enabled = prevXr;
    renderer.shadowMap.autoUpdate = prevShadow;
  }

  // Call once per frame from Sky.apply(). Immediate full bake only on startup or force/snap.
  update(renderer, dt, sun, force = false) {
    if (!renderer) return;
    if (!this.built || force) {
      this.snapshot(sun);
      this.recordState(sun);
      this.drawStrip(renderer, this.front, 0, this.h, false);
      this.built = true;
      this.baking = false;
      this.fading = false;
      this.fadeT = 0;
      this.u.uCloudFront.value = this.front.texture;
      this.u.uCloudBack.value = this.back.texture;
      this.u.uCloudMix.value = 0;
      return;
    }

    if (this.fading) {
      this.fadeT += Math.max(dt, 0.001);
      const k = Math.min(1, this.fadeT / this.fadeDur);
      this.u.uCloudMix.value = k * k * (3 - 2 * k);
      if (k >= 1) {
        // Swap front and back
        const tmp = this.front;
        this.front = this.back;
        this.back = tmp;
        this.fading = false;
        this.fadeT = 0;
        this.u.uCloudFront.value = this.front.texture;
        this.u.uCloudBack.value = this.back.texture;
        this.u.uCloudMix.value = 0;
      }
      return;
    }

    if (!this.baking && this.isStale(sun)) {
      this.snapshot(sun);
      this.recordState(sun);
      this.baking = true;
      this.row = 0;
    }

    if (this.baking) {
      const y0 = this.row * this.stripH;
      this.drawStrip(renderer, this.back, y0, this.stripH, true);
      this.row++;
      if (this.row >= this.strips) {
        this.baking = false;
        this.fading = true;
        this.fadeT = 0;
        this.u.uCloudBack.value = this.back.texture;
        this.u.uCloudMix.value = 0;
      }
    }
  }

  dispose() {
    this.front.dispose();
    this.back.dispose();
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

export function createAtmosphere(sun, moon, horizon, lean = false, tier = 2, renderer = null) {
  const dome = new DaySky();
  dome.frustumCulled = false;
  dome.renderOrder = 4.8; // after the city, so only the open sky is worked out
  const m = dome.material;
  const useStill = !lean && tier > 0 && !!renderer;

  Object.assign(m.uniforms, {
    uCloudNoise: { value: getCloudNoiseTex() },
    sunPosition: { value: sun }, uMoon: { value: moon }, uHorizon: { value: horizon },
    uBolt: { value: new THREE.Vector3(0.2, 0.25, -0.9) },
    uGold: { value: 0 }, uDusk: { value: 0 }, uDark: { value: 0 },
    uOvercast: { value: 0 }, uIce: { value: 0 }, uRain: { value: 0 }, uHaze: { value: 0 }, uFogK: { value: 0 },
    uPale: { value: 1 }, uCumulus: { value: 0 }, uStratus: { value: 0 }, uStorm: { value: 0 },
    uTorn: { value: 0 }, uCrisp: { value: 0 }, uAurora: { value: 0 },
    uFlash: { value: 0 }, uLimb: { value: 0 }, uBoltSeed: { value: 1 },
  });

  if (useStill) {
    m.uniforms.uCloudFront = { value: null };
    m.uniforms.uCloudBack = { value: null };
    m.uniforms.uCloudMix = { value: 0 };
    dome.userData.cloudBaker = new StillCloudBaker(m.uniforms, tier);
  }

  // Center on each camera, including the six offscreen reflection cameras.
  m.vertexShader = m.vertexShader
    .replace('vWorldPosition = worldPosition.xyz;', 'vWorldPosition = position + cameraPosition;')
    .replace('projectionMatrix * modelViewMatrix * vec4( position, 1.0 )', 'projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)');

  const cloudStart = '// Volumetric Cloud Slab';
  const cloudEnd = 'gl_FragColor = vec4( texColor, 1.0 );';
  const frag = m.fragmentShader;
  const sIdx = frag.indexOf(cloudStart);
  const eIdx = frag.indexOf(cloudEnd);

  // Fast display path for High & Medium: ONE texture read (two only during 2s crossfade) + separate instant lightning.
  const stillCloudBlock = `
    // ---- Kept equirectangular cloud picture (Overclock.js still.js method, MIT) ----
    vec4 cloudPremul = vec4(0.0);
    if (direction.y > ${STILL_LOW.toFixed(4)}) {
      vec2 cuv = stillDirToUv(direction);
      cloudPremul = texture2D(uCloudFront, cuv, 0.0);
      if (uCloudMix > 0.002) {
        cloudPremul = mix(cloudPremul, texture2D(uCloudBack, cuv, 0.0), uCloudMix);
      }
      texColor = texColor * (1.0 - cloudPremul.a) + cloudPremul.rgb;
    }
    if (uFlash > 0.005) {
      texColor = applyLightning(texColor, cloudPremul, direction);
    }
  `;

  // Original lean/Low path — kept 100% unchanged so Low phones & desktop Low keep their exact look and speed.
  const lowCloudBlock = `
    // ---- Layer 1: High thin ice clouds (cirrus) — very subtle wispy streaks ----
    if (direction.y > 0.05 && uDark < 0.94 && uStorm < 0.85) {
      float cy = max(direction.y, 0.05);
      vec2 cuv = direction.xz / (cy + 0.18) * 0.42 + vec2(time * 0.00038, time * 0.00012);
      // Slight warp so cirrus never reads as straight parallel warp-speed lines.
      vec2 cwarp = texture2D(uCloudNoise, cuv * 0.35 + vec2(0.11, 0.47)).rg - 0.5;
      vec2 streakUV = vec2(cuv.x * 1.15 + cwarp.x * 0.45, cuv.y * 0.55 + cwarp.y * 0.35);
      float cMask = smoothstep(0.46, 0.78, texture2D(uCloudNoise, cuv * 0.52 + vec2(0.17, 0.63)).r);
      float cStreak = texture2D(uCloudNoise, streakUV * 0.85).r * 0.58 + texture2D(uCloudNoise, streakUV * 1.7 + vec2(0.3, 0.1)).g * 0.42;
      float cirrus = smoothstep(0.56, 0.86, cStreak) * cMask;
      // Very faint in summer, delicate sparse ice wisps in winter.
      float cirAmt = mix(0.08, 0.24, uCrisp) * smoothstep(0.05, 0.22, cy) * (1.0 - uOvercast * 0.92);
      vec3 cirCol = mix(vec3(0.92, 0.96, 1.0), vec3(1.16, 0.68, 0.46), clamp(uGold * 0.75 + uDusk * 0.55, 0.0, 1.0));
      cirCol *= (1.0 - 0.85 * uDark);
      texColor = mix(texColor, max(texColor, cirCol * 0.92), cirrus * cirAmt * (1.0 - uDark * 0.85));
    }

    // ---- Layer 2: Ray-marched thin slab for volumetric cumulus / overcast / storm ----
    if (direction.y > 0.01 && cloudCoverage > 0.01) {
      float cy = max(direction.y, 0.01);
      float distBase = 1.0 / (cy + 0.12);
      vec2 drift = vec2(time * cloudSpeed * 28.0, time * cloudSpeed * 11.0);
      vec2 baseXZ = direction.xz * distBase * 0.62;
      vec2 stepXZ = direction.xz * distBase * 0.095;
      vec2 sunDir2 = normalize(vSunDirection.xz + vec2(1e-4, 0.0));

      float cov = clamp(cloudCoverage, 0.0, 1.0);
      float thr = mix(0.56, 0.24, cov);
      float full = clamp(max(uOvercast, uStorm) * 1.15, 0.0, 1.0);
      thr = mix(thr, -0.30, full);
      thr = mix(thr, 0.78, uCrisp * (1.0 - uOvercast));

      float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.45 + 0.5;
      #ifdef LEAN_SKY
      const int STEPS = 5;
      const float INV_STEPS = 0.2;
      #else
      const int STEPS = 10;
      const float INV_STEPS = 0.1;
      #endif

      float dayFactor = smoothstep(-0.08, 0.12, vSunDirection.y);
      float duskAmt = max(uGold * 0.85, uDusk) * (1.0 - uOvercast * 0.78);
      float towardSun = pow(max(dot(direction, vSunDirection), 0.0), 2.2);
      float rimPow = pow(max(dot(direction, vSunDirection), 0.0), 7.0);

      vec3 colAccum = vec3(0.0);
      float trans = 1.0;

      for (int i = 0; i < STEPS; i++) {
        if (trans < 0.02) break;
        float h = (float(i) + dither) * INV_STEPS;
        vec2 p = baseXZ + stepXZ * h;

        float shape = texture2D(uCloudNoise, p * 0.44 + drift).r;
        float det = texture2D(uCloudNoise, p * 2.64 + vec2(h * 0.32, h * 0.21) + drift * 1.35).g * 0.65
                  + texture2D(uCloudNoise, p * 5.28 + vec2(-h * 0.22, h * 0.41) + drift * 1.7).b * 0.35;
        float profile = h * h * 0.44;
        float dStep = smoothstep(0.0, 0.12, shape - thr - profile - 0.30 * (det - 0.46));

        if (dStep > 0.004) {
          float roll = mix(1.0, 0.66 + 0.40 * smoothstep(0.25, 0.75, texture2D(uCloudNoise, p * vec2(0.71, 1.13) + drift * 1.2).r) + 0.34 * smoothstep(0.3, 0.7, det) * 0.6, full);
          float s1 = texture2D(uCloudNoise, (p + sunDir2 * 0.11) * 0.44 + drift).r;
          #ifndef LEAN_SKY
          float s2 = texture2D(uCloudNoise, (p + sunDir2 * 0.26) * 0.44 + drift).r;
          float occl = clamp((s1 - thr - profile) * 2.2, 0.0, 1.0) * 0.62
                     + clamp((s2 - thr - profile) * 2.0, 0.0, 1.0) * 0.38;
          #else
          float occl = clamp((s1 - thr - profile) * 2.4, 0.0, 1.0);
          #endif

          float lit = clamp((1.0 - occl * 0.92) * (0.28 + 0.72 * h), 0.0, 1.0);
          lit = smoothstep(0.12, 0.86, lit);

          vec3 baseCol = mix(vec3(0.30, 0.39, 0.55), vec3(0.22, 0.28, 0.38), uStratus);
          vec3 topCol  = vec3(1.06, 1.04, 1.01);
          vec3 stepCol = mix(baseCol, topCol, lit);
          stepCol += vec3(1.0, 0.95, 0.86) * rimPow * (1.0 - dStep * 0.55) * 0.55 * dayFactor;

          if (duskAmt > 0.01) {
            vec3 warmBase = mix(vec3(0.38, 0.24, 0.42), vec3(1.18, 0.48, 0.24), towardSun);
            vec3 warmTop  = mix(vec3(0.58, 0.38, 0.54), vec3(1.26, 0.74, 0.46), towardSun);
            stepCol = mix(stepCol, mix(warmBase, warmTop, lit), duskAmt * 0.88);
          }

          if (uOvercast > 0.01) {
            vec3 ovCol = mix(vec3(0.32, 0.36, 0.42), vec3(0.70, 0.74, 0.79), clamp(lit * 0.85 + h * 0.25, 0.0, 1.0));
            stepCol = mix(stepCol, ovCol * uPale * mix(0.24, 1.0, dayFactor), uOvercast * 0.78 * (1.0 - uStorm * 0.6));
          }

          if (uStorm > 0.01) {
            float sContrast = smoothstep(0.08, 0.85, lit * 0.72 + h * 0.35);
            vec3 stCol = mix(vec3(0.035, 0.048, 0.072), vec3(0.28, 0.34, 0.42), sContrast);
            if (uFlash > 0.005) {
              float prox = exp(-length(direction - normalize(uBolt)) * 2.8);
              stCol += vec3(0.48, 0.68, 1.0) * uFlash * (prox * 1.9 + 0.16);
            }
            stepCol = mix(stepCol, stCol * mix(0.26, 1.0, dayFactor), uStorm * 0.94);
          }

          if (uDark > 0.001) {
            float moonRim = pow(max(dot(direction, uMoon), 0.0), 8.0) * (1.0 - dStep * 0.5);
            vec3 nCol = mix(uHorizon * 0.55, vec3(0.020, 0.030, 0.055), h) + vec3(0.16, 0.22, 0.34) * moonRim;
            stepCol = mix(stepCol, nCol, uDark);
          }

          float aStep = dStep * mix(0.44, 0.58, uOvercast + uStorm) * (float(10) * INV_STEPS);
          aStep = clamp(aStep, 0.0, 0.92);
          stepCol *= roll; colAccum += trans * aStep * stepCol;
          trans *= (1.0 - aStep);
        }
      }

      float cloudAlpha = (1.0 - trans) * smoothstep(0.01, 0.10, cy);
      if (cloudAlpha > 0.002) {
        vec3 cloudFinal = colAccum / max(1.0 - trans, 1e-4);
        vec3 aerialCloud = mix(uHorizon, cloudFinal, smoothstep(0.01, 0.20, cy));
        texColor = mix(texColor, aerialCloud, cloudAlpha);
      }
    }
  `;

  // drawn straight to the screen (phones): noise of one of its 256 steps hides the lines between them; the big picture gets the
  // same in finish.js. Method from DeerRT (src/main.ts, MIT).
  m.fragmentShader = frag
    .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
      #ifdef TONE_MAPPING
        gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.;
      #endif`)
    .replace('void main() {', prairie(lean, useStill) + '\nvoid main() {')
    .replace('vec3 texColor = skyInscatter + L0 * 0.04 + sundiscColor;',
      'vec3 texColor = prairieSky(direction, vSunDirection, skyInscatter + L0 * .04, sundiscColor);');

  if (sIdx !== -1 && eIdx !== -1) {
    const pre = m.fragmentShader.slice(0, m.fragmentShader.indexOf(cloudStart));
    const post = m.fragmentShader.slice(m.fragmentShader.indexOf(cloudEnd));
    m.fragmentShader = pre + (useStill ? stillCloudBlock : lowCloudBlock) + '\n' + post;
  }

  return dome;
}
