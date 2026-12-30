import * as THREE from 'three';
import { Sky as DaySky } from 'three/addons/objects/Sky.js';

// Build ONE tiling 256x256 RGBA noise texture once at load (4 periodic octaves in R,G,B,A).
// Mipmapped + RepeatWrapping so the ray-marched cloud slab uses fast texture reads only.
let _cloudTex = null;
function getCloudNoiseTex() {
  if (_cloudTex) return _cloudTex;
  const size = 256;
  const data = new Uint8Array(size * size * 4);

  const hash2 = (x, y, p) => {
    const wx = ((x % p) + p) % p;
    const wy = ((y % p) + p) % p;
    const h = Math.sin(wx * 127.1 + wy * 311.7 + p * 17.3) * 43758.5453123;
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

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      // R: soft round billow macro shapes (1-2 km cumulus clumps)
      const r = fbm(u, v, 4, 3);
      // G: medium cauliflower turrets
      const g = fbm(u + 0.31, v + 0.17, 8, 3);
      // B: fine edge erosion detail
      const b = fbm(u + 0.73, v + 0.59, 16, 2);
      // A: wispy cirrus streak noise
      const a = vnoise(u + 0.11, v + 0.43, 32);
      data[idx]     = Math.max(0, Math.min(255, Math.round(r * 255)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
      data[idx + 3] = Math.max(0, Math.min(255, Math.round(a * 255)));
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

const prairie = (lean) => `
  ${lean ? '#define LEAN_SKY 1' : ''}
  uniform sampler2D uCloudNoise;
  uniform vec3 uHorizon, uMoon, uBolt;
  uniform float uGold, uDusk, uDark, uIce, uOvercast, uRain, uHaze;
  uniform float uPale, uCumulus, uStratus, uStorm, uTorn, uCrisp, uAurora, uFlash, uFogK;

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

    // Sunset / sunrise: warm orange-pink toward sun, mauve/purple away.
    vec3 sunsetHor = mix(vec3(0.26, 0.15, 0.34), vec3(1.22, 0.42, 0.14), west);
    sunsetHor = mix(sunsetHor, vec3(0.68, 0.30, 0.42), anti * 0.45 * (1.0 - west));
    vec3 afterglow = mix(vec3(0.022, 0.055, 0.19), sunsetHor, exp(-y * 5.2));
    vec3 sky = mix(skyBase, afterglow, uDusk * 0.90 * (1.0 - 0.80 * uRain));
    sky += vec3(0.62, 0.22, 0.055) * uGold * west * exp(-y * 3.2) * (1.0 - uOvercast * 0.85);

    // Golden-hour horizon band under a deep blue zenith.
    float low = uGold * (1.0 - uOvercast * 0.85) * (1.0 - uHaze);
    if (low > 0.001) {
      sky *= mix(vec3(1.0), vec3(0.62, 0.76, 1.06), low * smoothstep(0.06, 0.45, y));
      vec3 goldBand = mix(vec3(0.68, 0.44, 0.48), vec3(1.18, 0.62, 0.26), west);
      sky = mix(sky, goldBand, low * 0.68 * exp(-y * 8.0));
      sky += vec3(0.60, 0.32, 0.10) * low * pow(max(facing, 0.0), 12.0) * exp(-y * 2.2);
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

    // Overcast & storm sky background — matches uHorizon seamlessly at the bottom.
    if (uOvercast > 0.01) {
      vec3 ovBase = mix(vec3(0.28, 0.33, 0.39) * uPale, uHorizon, exp(-y * 6.0));
      vec3 stBase = mix(vec3(0.09, 0.12, 0.155), uHorizon, exp(-y * 5.0));
      vec3 overcastSky = mix(ovBase, stBase, uStorm * 0.92);
      sky = mix(sky, overcastSky, uOvercast * 0.82 + 0.18 * smoothstep(0.72, 0.98, uOvercast));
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
      float mare = 0.78 + 0.22 * texture2D(uCloudNoise, d.xy * 1.4 + d.z).g;
      vec3 moon = vec3(0.78, 0.86, 1.0) * (
        3.0 * mare * smoothstep(0.99988, 0.999935, lunar)
        + 0.22 * pow(lunar, 64.0)
        + 0.065 * pow(lunar, 10.0)
      );

      float mwCoord = d.x * 0.52 + d.y * 0.42 - d.z * 0.74;
      float mwBand = exp(-mwCoord * mwCoord * 14.0) * smoothstep(0.05, 0.38, y);
      float mwDust = texture2D(uCloudNoise, d.xz / (y + 0.35) * 0.8).r;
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
        float fold1 = 0.22 + 0.09 * sin(az * 2.8 + drift) + 0.06 * texture2D(uCloudNoise, vec2(az * 0.5, drift * 0.2)).r;
        float rays = 0.45 + 0.55 * texture2D(uCloudNoise, vec2(az * 3.5 + sin(drift) * 0.2, drift * 0.3)).b;
        float hA = y - fold1;
        float curtain = smoothstep(-0.035, 0.018, hA) * exp(-max(0.0, hA) * 6.5);
        float upper = smoothstep(0.02, 0.14, hA) * exp(-max(0.0, hA - 0.06) * 8.0);
        veil = (vec3(0.06, 0.48, 0.28) * curtain + vec3(0.19, 0.08, 0.34) * upper) * rays * smoothstep(0.05, 0.78, -d.z) * uAurora;
      }
      sky += uDark * (1.0 - uOvercast * 0.94) * (moon + milkyWay + starCol * stars + veil);
    }

    // Clamp to uHorizon right at and below the horizon so there is never a seam.
    return mix(uHorizon, sky, smoothstep(-0.02, 0.02, d.y));
  }
`;

export function createAtmosphere(sun, moon, horizon, lean = false) {
  const dome = new DaySky();
  dome.frustumCulled = false;
  dome.renderOrder = 4.8; // after the city, so only the open sky is worked out
  const m = dome.material;
  Object.assign(m.uniforms, {
    uCloudNoise: { value: getCloudNoiseTex() },
    sunPosition: { value: sun }, uMoon: { value: moon }, uHorizon: { value: horizon },
    uBolt: { value: new THREE.Vector3(0.2, 0.25, -0.9) },
    uGold: { value: 0 }, uDusk: { value: 0 }, uDark: { value: 0 },
    uOvercast: { value: 0 }, uIce: { value: 0 }, uRain: { value: 0 }, uHaze: { value: 0 }, uFogK: { value: 0 },
    uPale: { value: 1 }, uCumulus: { value: 0 }, uStratus: { value: 0 }, uStorm: { value: 0 },
    uTorn: { value: 0 }, uCrisp: { value: 0 }, uAurora: { value: 0 }, uFlash: { value: 0 },
  });

  // Center on each camera, including the six offscreen reflection cameras.
  m.vertexShader = m.vertexShader
    .replace('vWorldPosition = worldPosition.xyz;', 'vWorldPosition = position + cameraPosition;')
    .replace('projectionMatrix * modelViewMatrix * vec4( position, 1.0 )', 'projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)');

  const cloudStart = '// Volumetric Cloud Slab';
  const cloudEnd = 'gl_FragColor = vec4( texColor, 1.0 );';
  const frag = m.fragmentShader;
  const sIdx = frag.indexOf(cloudStart);
  const eIdx = frag.indexOf(cloudEnd);

  const newCloudBlock = `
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
      // Curved projection: clouds get smaller and flatter toward the horizon.
      float distBase = 1.0 / (cy + 0.12);
      vec2 drift = vec2(time * cloudSpeed * 28.0, time * cloudSpeed * 11.0);
      vec2 baseXZ = direction.xz * distBase * 0.62;
      vec2 stepXZ = direction.xz * distBase * 0.095;
      vec2 sunDir2 = normalize(vSunDirection.xz + vec2(1e-4, 0.0));

      // Coverage threshold:
      // Winter crisp -> very high threshold (sparse / no puffy cumulus, mostly cirrus above).
      // Summer sunny -> clear separate round cumulus with blue gaps.
      // Overcast / storm -> full continuous deck.
      float cov = clamp(cloudCoverage, 0.0, 1.0);
      float thr = mix(0.56, 0.24, cov);
      float full = clamp(max(uOvercast, uStorm) * 1.15, 0.0, 1.0);
      thr = mix(thr, -0.30, full); // a closed deck: no holes
      thr = mix(thr, 0.78, uCrisp * (1.0 - uOvercast));

      // Stable screen-space dither (softened to avoid edge stipple) offsets ray start.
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
        // Detail erodes the edges as h increases -> crisp cauliflower tops.
        float det = texture2D(uCloudNoise, p * 2.64 + vec2(h * 0.32, h * 0.21) + drift * 1.35).g * 0.65
                  + texture2D(uCloudNoise, p * 5.28 + vec2(-h * 0.22, h * 0.41) + drift * 1.7).b * 0.35;
        // Flat base at h=0 (profile=0), curving up to rounded domes at top (profile grows).
        float profile = h * h * 0.44;
        float dStep = smoothstep(0.0, 0.12, shape - thr - profile - 0.30 * (det - 0.46));

        if (dStep > 0.004) {
          // a closed deck has long soft rolls of light and dark instead of edges
          float roll = mix(1.0, 0.66 + 0.40 * smoothstep(0.25, 0.75, texture2D(uCloudNoise, p * vec2(0.71, 1.13) + drift * 1.2).r) + 0.34 * smoothstep(0.3, 0.7, det) * 0.6, full);
          // 1-2 light samples toward the sun per step.
          float s1 = texture2D(uCloudNoise, (p + sunDir2 * 0.11) * 0.44 + drift).r;
          #ifndef LEAN_SKY
          float s2 = texture2D(uCloudNoise, (p + sunDir2 * 0.26) * 0.44 + drift).r;
          float occl = clamp((s1 - thr - profile) * 2.2, 0.0, 1.0) * 0.62
                     + clamp((s2 - thr - profile) * 2.0, 0.0, 1.0) * 0.38;
          #else
          float occl = clamp((s1 - thr - profile) * 2.4, 0.0, 1.0);
          #endif

          // Stronger sunlit-top vs cool grey-blue base contrast for clear cumulus volume.
          float lit = clamp((1.0 - occl * 0.92) * (0.28 + 0.72 * h), 0.0, 1.0);
          lit = smoothstep(0.12, 0.86, lit);

          // Clear grey-blue base, near-white sunlit tops, bright rim toward the sun.
          vec3 baseCol = mix(vec3(0.30, 0.39, 0.55), vec3(0.22, 0.28, 0.38), uStratus);
          vec3 topCol  = vec3(1.06, 1.04, 1.01);
          vec3 stepCol = mix(baseCol, topCol, lit);
          stepCol += vec3(1.0, 0.95, 0.86) * rimPow * (1.0 - dStep * 0.55) * 0.55 * dayFactor;

          // Sunset/sunrise tint on bases & rims toward sun, purple away.
          if (duskAmt > 0.01) {
            vec3 warmBase = mix(vec3(0.38, 0.24, 0.42), vec3(1.18, 0.48, 0.24), towardSun);
            vec3 warmTop  = mix(vec3(0.58, 0.38, 0.54), vec3(1.26, 0.74, 0.46), towardSun);
            stepCol = mix(stepCol, mix(warmBase, warmTop, lit), duskAmt * 0.88);
          }

          // Overcast soft structure.
          if (uOvercast > 0.01) {
            vec3 ovCol = mix(vec3(0.32, 0.36, 0.42), vec3(0.70, 0.74, 0.79), clamp(lit * 0.85 + h * 0.25, 0.0, 1.0));
            stepCol = mix(stepCol, ovCol * uPale * mix(0.24, 1.0, dayFactor), uOvercast * 0.78 * (1.0 - uStorm * 0.6));
          }

          // Storm: heavy dark bases, strong contrast, lightning flash inside.
          if (uStorm > 0.01) {
            float sContrast = smoothstep(0.08, 0.85, lit * 0.72 + h * 0.35);
            vec3 stCol = mix(vec3(0.035, 0.048, 0.072), vec3(0.28, 0.34, 0.42), sContrast);
            if (uFlash > 0.005) {
              float prox = exp(-length(direction - normalize(uBolt)) * 2.8);
              stCol += vec3(0.48, 0.68, 1.0) * uFlash * (prox * 1.9 + 0.16);
            }
            stepCol = mix(stepCol, stCol * mix(0.26, 1.0, dayFactor), uStorm * 0.94);
          }

          // Night clouds: dark silhouettes softly rimmed by moonlight.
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
        // Seamless blend into fog/horizon color (uHorizon) near the horizon.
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
    .replace('void main() {', prairie(lean) + '\nvoid main() {')
    .replace('vec3 texColor = skyInscatter + L0 * 0.04 + sundiscColor;',
      'vec3 texColor = prairieSky(direction, vSunDirection, skyInscatter + L0 * .04, sundiscColor);');

  if (sIdx !== -1 && eIdx !== -1) {
    const pre = m.fragmentShader.slice(0, m.fragmentShader.indexOf(cloudStart));
    const post = m.fragmentShader.slice(m.fragmentShader.indexOf(cloudEnd));
    m.fragmentShader = pre + newCloudBlock + '\n' + post;
  }

  return dome;
}
