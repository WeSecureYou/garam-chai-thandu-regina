import * as THREE from 'three';
import { Sky as DaySky } from 'three/addons/objects/Sky.js';

// Prairie sky & volumetric clouds built inside the existing Sky.js dome shader.
// Reuses Sky.js's single baked mipmapped noiseMap texture (zero new render targets or passes).
const prairie = (lean) => `
  ${lean ? '#define LEAN_SKY 1' : ''}
  uniform vec3 uHorizon, uMoon, uBolt;
  uniform float uGold, uDusk, uDark, uIce, uOvercast, uRain, uHaze;
  uniform float uCumulus, uStratus, uStorm, uTorn, uCrisp, uAurora, uFlash, uFogK;

  // Compact 2D fBM using the baked mipmapped noiseMap (no extra textures).
  float fbmCloud(vec2 p, float evolve, float level, int octaves) {
    float v = 0.0;
    float a = 0.54;
    vec2 q = p;
    for (int i = 0; i < 4; i++) {
      if (i >= octaves) break;
      v += a * noise(q, level + float(i) * OCTAVE_LEVEL);
      q = nextOctave(q, evolve * (0.65 + 0.15 * float(i)));
      a *= 0.48;
    }
    return v * 0.5 + 0.5;
  }

  vec3 prairieSky(vec3 d, vec3 sun, vec3 daylight, vec3 disc) {
    float y = max(d.y, 0.0);
    float facing = clamp(dot(d, sun), -1.0, 1.0);
    float belt = exp(-y * 9.0);
    float west = pow(max(facing, 0.0), 3.2);
    float anti = pow(max(-facing, 0.0), 1.6);

    // Deeper cobalt-cerulean zenith, slightly paler and warmer near the horizon.
    float lum = dot(daylight, vec3(0.2126, 0.7152, 0.0722));
    vec3 skyBase = daylight / (1.0 + lum * 0.06);
    float sunUp = smoothstep(0.02, 0.35, sun.y);
    // Richer upper-sky Rayleigh blue (stronger on clear & crisp winter days).
    vec3 zenithBlue = mix(vec3(0.065, 0.195, 0.52), vec3(0.045, 0.155, 0.56), uCrisp);
    vec3 midBlue = mix(vec3(0.20, 0.40, 0.72), vec3(0.16, 0.35, 0.74), uCrisp);
    float zGrad = pow(y, 0.55);
    vec3 clearGrad = mix(midBlue, zenithBlue, smoothstep(0.08, 0.72, zGrad));
    // Blend physical Preetham output with deep prairie blue so noon never washes out to grey-white.
    skyBase = mix(skyBase, clearGrad, (0.68 + 0.14 * uCrisp) * sunUp * (1.0 - uOvercast * 0.92) * (1.0 - uHaze * 0.85));
    // Subtle warm band right near the horizon on clear days.
    skyBase = mix(skyBase, mix(uHorizon, vec3(0.86, 0.84, 0.80), 0.22), exp(-y * 10.5) * 0.42 * sunUp * (1.0 - uOvercast * 0.8));

    // Sunset / sunrise: orange-pink glow toward the sun, mauve/purple away from the sun.
    vec3 sunsetHor = mix(vec3(0.26, 0.15, 0.34), vec3(1.22, 0.42, 0.14), west);
    sunsetHor = mix(sunsetHor, vec3(0.68, 0.30, 0.42), anti * 0.45 * (1.0 - west));
    vec3 afterglow = mix(vec3(0.022, 0.055, 0.19), sunsetHor, exp(-y * 5.2));
    vec3 sky = mix(skyBase, afterglow, uDusk * 0.90 * (1.0 - 0.80 * uRain));
    sky += vec3(0.62, 0.22, 0.055) * uGold * west * exp(-y * 3.2) * (1.0 - uOvercast * 0.85);

    // Golden-hour band along the horizon under a deeper blue zenith.
    float low = uGold * (1.0 - uOvercast * 0.85) * (1.0 - uHaze);
    if (low > 0.001) {
      sky *= mix(vec3(1.0), vec3(0.62, 0.76, 1.06), low * smoothstep(0.06, 0.45, y));
      vec3 goldBand = mix(vec3(0.68, 0.44, 0.48), vec3(1.18, 0.62, 0.26), west);
      sky = mix(sky, goldBand, low * 0.68 * exp(-y * 8.0));
      sky += vec3(0.68, 0.36, 0.12) * low * pow(max(facing, 0.0), 8.0) * exp(-y * 1.8);
    }

    // Wildfire smoke: murky amber sky.
    if (uHaze > 0.01) {
      vec3 smokeSky = mix(vec3(0.26, 0.16, 0.10), uHorizon * vec3(1.06, 0.92, 0.78), 0.45 + 0.55 * belt);
      sky = mix(sky, smokeSky, uHaze * 0.76 * (1.0 - 0.7 * uDark));
      sky += vec3(0.95, 0.30, 0.05) * pow(max(facing, 0.0), 18.0) * uHaze * (1.0 - uDark) * 0.55;
    }

    // Night sky: deep indigo-black zenith + subtle city glow at horizon.
    vec3 night = mix(vec3(0.004, 0.009, 0.026), uHorizon * 0.82, belt);
    sky = mix(sky, night, uDark);
    sky += vec3(0.075, 0.044, 0.028) * max(uDark, uDusk * 0.45) * exp(-y * 9.5) * (1.0 - uHaze);
    sky *= mix(vec3(1.0), vec3(0.58, 0.72, 1.12), uDusk * (1.0 - uDark) * (1.0 - uOvercast) * smoothstep(0.03, 0.38, y));

    // Tight horizon haze that matches uHorizon (scene.fog.color) so there is no line at the horizon.
    float hazeBand = 0.52 * exp(-y * 14.0) * (1.0 - uDark) * (1.0 - 0.55 * max(uGold, uDusk));
    sky = mix(sky, uHorizon * (1.0 + 0.04 * (1.0 - uDark)), min(1.0, 0.78 * exp(-y * 32.0) + hazeBand));

    // Overcast & storm sky background behind the cloud deck.
    vec3 overcastSky = mix(uHorizon * (0.68 + 0.32 * belt), vec3(0.11, 0.145, 0.185) * (0.48 + 0.52 * belt), uStorm * 0.88);
    sky = mix(sky, overcastSky, uOvercast * 0.78 + 0.22 * smoothstep(0.72, 0.98, uOvercast));

    // Solar disc (kept in HDR).
    vec3 discCol = mix(min(disc, vec3(24.0, 22.0, 18.0)), min(disc, vec3(14.0, 10.0, 6.0)) * vec3(1.55, 0.40, 0.07), uHaze);
    float discVis = mix(1.0 - 0.985 * uOvercast, 0.75, uHaze * (1.0 - uOvercast * 0.7));
    sky += discCol * discVis;

    // Ice-fog sun dogs and corona.
    if (uIce > 0.01) {
      float a = (acos(facing) - 0.384) / 0.013;
      float dogs = exp(-abs(d.y - sun.y) * 34.0);
      float corona = pow(max(facing, 0.0), 14.0);
      sky += vec3(1.0, 0.86, 0.66) * uIce * (exp(-a * a) * (0.07 + 0.42 * dogs) + corona * 0.28);
    }

    // Night: Milky Way band, varied-brightness stars, soft moon glow, and aurora.
    if (uDark > 0.001) {
      float lunar = clamp(dot(d, uMoon), 0.0, 1.0);
      float mare = 0.78 + 0.22 * vnoise(d.xy * 110.0 + d.z * 90.0);
      // Soft gaussian moon glow instead of a sharp ring halo.
      vec3 moon = vec3(0.78, 0.86, 1.0) * (
        3.0 * mare * smoothstep(0.99988, 0.999935, lunar)
        + 0.24 * pow(lunar, 64.0)
        + 0.075 * pow(lunar, 10.0)
      );

      // Subtle tilted Milky Way band arching overhead.
      float mwCoord = d.x * 0.52 + d.y * 0.42 - d.z * 0.74;
      float mwBand = exp(-mwCoord * mwCoord * 14.0) * smoothstep(0.05, 0.38, y);
      #ifndef LEAN_SKY
      float mwDust = 0.5 + 0.5 * vnoise(d.xz / (y + 0.35) * 6.5 + vec2(3.1, 1.7));
      float mwRift = 0.65 + 0.35 * vnoise(d.xz / (y + 0.35) * 14.0 - vec2(1.4, 2.3));
      vec3 milkyWay = mix(vec3(0.032, 0.042, 0.075), vec3(0.068, 0.064, 0.088), mwDust) * mwBand * mwRift * 0.85;
      #else
      vec3 milkyWay = vec3(0.038, 0.046, 0.074) * mwBand * 0.7;
      #endif

      // Multi-tier stars with varying brightness and subtle color temperature.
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

      // Northern lights: emerald-violet curtains with vertical rays on clear winter nights.
      vec3 veil = vec3(0.0);
      if (uAurora > 0.01 && -d.z > 0.05) {
        float az = atan(d.x, -d.z);
        float drift = time * 0.028;
        float fold1 = 0.22 + 0.09 * sin(az * 2.8 + drift) + 0.06 * vnoise(vec2(az * 3.4, drift * 0.8));
        float rays = 0.45 + 0.55 * vnoise(vec2(az * 42.0 + sin(drift) * 2.0, drift * 1.1));
        float hA = y - fold1;
        float curtain = smoothstep(-0.035, 0.018, hA) * exp(-max(0.0, hA) * 6.5);
        float upper = smoothstep(0.02, 0.14, hA) * exp(-max(0.0, hA - 0.06) * 8.0);
        veil = (vec3(0.06, 0.48, 0.28) * curtain + vec3(0.19, 0.08, 0.34) * upper) * rays * smoothstep(0.05, 0.78, -d.z) * uAurora;
      }
      sky += uDark * (1.0 - uOvercast * 0.94) * (moon + milkyWay + starCol * stars + veil);
    }

    sky = mix(sky, uHorizon, uFogK * exp(-max(y, 0.0) * 2.6));
    return mix(uHorizon * 0.65, sky, smoothstep(-0.1, 0.005, d.y));
  }
`;

export function createAtmosphere(sun, moon, horizon, lean = false) {
  const dome = new DaySky();
  dome.frustumCulled = false;
  dome.renderOrder = 4.8; // after the city, so only the open sky is worked out
  const m = dome.material;
  Object.assign(m.uniforms, {
    sunPosition: { value: sun }, uMoon: { value: moon }, uHorizon: { value: horizon },
    uBolt: { value: new THREE.Vector3(0.2, 0.25, -0.9) },
    uGold: { value: 0 }, uDusk: { value: 0 }, uDark: { value: 0 },
    uOvercast: { value: 0 }, uIce: { value: 0 }, uRain: { value: 0 }, uHaze: { value: 0 }, uFogK: { value: 0 },
    uCumulus: { value: 0 }, uStratus: { value: 0 }, uStorm: { value: 0 },
    uTorn: { value: 0 }, uCrisp: { value: 0 }, uAurora: { value: 0 }, uFlash: { value: 0 },
  });

  // Center on each camera, including the six offscreen reflection cameras.
  m.vertexShader = m.vertexShader
    .replace('vWorldPosition = worldPosition.xyz;', 'vWorldPosition = position + cameraPosition;')
    .replace('projectionMatrix * modelViewMatrix * vec4( position, 1.0 )', 'projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)');

  // Replace the volumetric cloud slab and append screen-space dither to eliminate banding.
  const cloudStart = '// Volumetric Cloud Slab';
  const cloudEnd = 'gl_FragColor = vec4( texColor, 1.0 );';
  const frag = m.fragmentShader;
  const sIdx = frag.indexOf(cloudStart);
  const eIdx = frag.indexOf(cloudEnd);

  const newCloudBlock = `
    // ---- Layer 1: High thin cirrus wisps ----
    if (direction.y > 0.025 && uDark < 0.94 && uStorm < 0.85) {
      float cy = max(direction.y, 0.025);
      vec2 cuv = direction.xz / (cy + 0.14) * 1.45 + vec2(time * 0.00055, time * 0.00018);
      vec2 cw = vec2(cuv.x * 1.9 + cuv.y * 0.45, cuv.y * 0.65 - cuv.x * 0.22);
      float cMask = smoothstep(0.32, 0.72, noise(cuv * 2.6 + vec2(4.2, 1.9), 0.6) * 0.5 + 0.5);
      #ifndef LEAN_SKY
      float c1 = noise(cw * 7.5, 0.8);
      float c2 = noise(cw * 16.0 + vec2(3.1, -1.7) + c1 * 1.1, 1.6);
      float cirrus = smoothstep(0.12, 0.78, (c1 * 0.62 + c2 * 0.38) * 0.5 + 0.5) * cMask;
      #else
      float cirrus = smoothstep(0.18, 0.80, noise(cw * 7.5, 1.0) * 0.5 + 0.5) * cMask;
      #endif
      float cirVis = cirrus * smoothstep(0.025, 0.18, cy) * (1.0 - uOvercast * 0.88) * mix(0.22, 0.42, uCrisp);
      vec3 cirCol = mix(vec3(0.95, 0.97, 1.0), vec3(1.18, 0.68, 0.46), clamp(uGold * 0.72 + uDusk * 0.55, 0.0, 1.0));
      cirCol *= (1.0 - 0.85 * uDark);
      texColor = mix(texColor, max(texColor, cirCol * 0.92), cirVis * (1.0 - uDark * 0.85));
    }

    // ---- Layer 2: Soft billowy cumulus / overcast / storm deck ----
    if (direction.y > 0.008 && cloudCoverage > 0.01) {
      float cy = max(direction.y, 0.008);
      // Curved planetary projection: clouds shrink and flatten toward the horizon.
      float proj = 1.0 / (cy + 0.115);
      vec2 baseUV = direction.xz * proj * 1.08 + vec2(time * cloudSpeed * 52.0, time * cloudSpeed * 18.0);
      float evolve = time * cloudSpeed * 85.0;
      float lod = clamp(log2(proj * 0.85) + 0.2, 0.0, 3.2);

      // Gentle domain warp for rounded billowy edges (no stretched/torn streaks).
      vec2 warp = vec2(
        noise(baseUV * 0.72 + vec2(1.7, 3.1), lod + 0.8),
        noise(baseUV * 0.72 + vec2(5.2, 1.3), lod + 0.8)
      ) * mix(0.42, 0.22, uStratus);

      #ifdef LEAN_SKY
      float n = fbmCloud(baseUV * 1.15 + warp, evolve, lod, 3);
      #else
      float n = fbmCloud(baseUV * 1.15 + warp, evolve, lod, 4);
      #endif

      // Per-weather coverage curve: sparse on crisp winter, puffy cumulus in summer, full deck in overcast/storm.
      float cov = clamp(cloudCoverage, 0.0, 1.0);
      float thr = mix(0.64, 0.24, cov);
      thr = mix(thr, 0.14, uOvercast * 0.85 + uStorm * 0.35);
      thr = mix(thr, 0.66, uCrisp * (1.0 - uOvercast) * 0.55);
      float softness = mix(0.18, 0.28, uStratus + uOvercast * 0.4);
      float density = smoothstep(thr, thr + softness, n);

      // Fade smoothly into the horizon haze so there is no hard edge or line.
      float horFade = smoothstep(0.008, 0.11, cy);
      float alpha = density * horFade;

      if (alpha > 0.002) {
        // Multi-step light marching toward the sun (3 steps High, 2 steps Low).
        vec2 sunDir2 = normalize(vSunDirection.xz + vec2(1e-4, 0.0));
        float stepLen = 0.075 + 0.045 * (1.0 - max(0.0, vSunDirection.y));
        float shadow = 0.0;
        #ifdef LEAN_SKY
        float s1 = fbmCloud(baseUV * 1.15 + warp + sunDir2 * stepLen, evolve, lod + 0.4, 2);
        float s2 = fbmCloud(baseUV * 1.15 + warp + sunDir2 * (stepLen * 2.4), evolve, lod + 0.8, 2);
        shadow = (smoothstep(thr, thr + softness, s1) * 0.55 + smoothstep(thr, thr + softness, s2) * 0.45);
        #else
        float s1 = fbmCloud(baseUV * 1.15 + warp + sunDir2 * stepLen, evolve, lod + 0.3, 3);
        float s2 = fbmCloud(baseUV * 1.15 + warp + sunDir2 * (stepLen * 2.1), evolve, lod + 0.6, 2);
        float s3 = fbmCloud(baseUV * 1.15 + warp + sunDir2 * (stepLen * 3.8), evolve, lod + 1.0, 2);
        shadow = (smoothstep(thr, thr + softness, s1) * 0.44 + smoothstep(thr, thr + softness, s2) * 0.34 + smoothstep(thr, thr + softness, s3) * 0.22);
        #endif

        float lit = clamp(1.0 - shadow * mix(0.95, 0.55, uOvercast), 0.0, 1.0);
        // Sun-facing silver-lining rim around thin edges.
        float rim = pow(max(dot(direction, vSunDirection), 0.0), 6.0) * (1.0 - density * 0.65) * (1.0 - uOvercast * 0.85);
        float dayFactor = smoothstep(-0.08, 0.12, vSunDirection.y);
        float topHeight = smoothstep(thr + 0.04, thr + softness + 0.16, n);

        // Bright sunlit tops, grey-blue shaded bases.
        vec3 baseCol = mix(vec3(0.46, 0.53, 0.65), vec3(0.32, 0.38, 0.48), uStratus);
        vec3 topCol  = mix(vec3(1.02, 1.01, 0.99), vec3(0.76, 0.80, 0.86), uOvercast * 0.72);
        vec3 cloudCol = mix(baseCol, topCol, clamp(lit * 0.68 + topHeight * 0.42, 0.0, 1.0));
        cloudCol += vec3(0.95, 0.92, 0.86) * rim * 0.58 * dayFactor;

        // Sunset & sunrise: orange/pink lit cloud bases toward the sun, purple away from the sun.
        float duskAmt = max(uGold * 0.85, uDusk) * (1.0 - uOvercast * 0.78);
        if (duskAmt > 0.01) {
          float toward = pow(max(dot(direction, vSunDirection), 0.0), 1.8);
          vec3 warmBase = mix(vec3(0.42, 0.26, 0.42), vec3(1.18, 0.50, 0.26), toward);
          vec3 warmTop  = mix(vec3(0.55, 0.38, 0.54), vec3(1.25, 0.76, 0.48), toward);
          vec3 duskCloud = mix(warmBase, warmTop, clamp(lit * 0.55 + rim * 0.8, 0.0, 1.0));
          cloudCol = mix(cloudCol, duskCloud, duskAmt * 0.88);
        }

        // Overcast: soft rolling luminance structure (never one flat grey).
        if (uOvercast > 0.01) {
          float roll = smoothstep(0.22, 0.88, n);
          vec3 ovCol = mix(vec3(0.36, 0.40, 0.46), vec3(0.72, 0.76, 0.81), roll);
          cloudCol = mix(cloudCol, ovCol * mix(0.22, 1.0, dayFactor), uOvercast * 0.78 * (1.0 - uStorm * 0.6));
        }

        // Storm: heavy dark slate bases, strong contrast, lightning flash inside.
        if (uStorm > 0.01) {
          float roll = smoothstep(0.18, 0.86, n);
          vec3 stormCol = mix(vec3(0.06, 0.08, 0.115), vec3(0.24, 0.29, 0.35), roll * (0.45 + 0.55 * lit));
          if (uFlash > 0.005) {
            float prox = exp(-length(direction - normalize(uBolt)) * 2.8);
            stormCol += vec3(0.48, 0.68, 1.0) * uFlash * (prox * 1.9 + 0.16);
          }
          cloudCol = mix(cloudCol, stormCol * mix(0.28, 1.0, dayFactor), uStorm * 0.90);
        }

        // Night clouds: dark silhouettes softly rimmed by moonlight & city glow.
        if (uDark > 0.001) {
          float moonRim = pow(max(dot(direction, uMoon), 0.0), 8.0) * (1.0 - density * 0.5);
          vec3 nightCloud = mix(uHorizon * 0.55, vec3(0.020, 0.030, 0.055), topHeight) + vec3(0.16, 0.22, 0.34) * moonRim;
          cloudCol = mix(cloudCol, nightCloud, uDark);
        }

        // Blend clouds into the horizon haze color for seamless aerial perspective.
        vec3 aerialCloud = mix(uHorizon, cloudCol, smoothstep(0.008, 0.22, cy));
        float finalAlpha = alpha * mix(0.92, 0.98, uOvercast + uStorm);
        texColor = mix(texColor, aerialCloud, finalAlpha);
      }
    }

    // Tiny screen-space dither to prevent gradient banding in zenith, sunset, and night sky.
    texColor += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.004;
  `;

  m.fragmentShader = frag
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
