import * as THREE from 'three';
import { Sky as DaySky } from 'three/addons/objects/Sky.js';

// Keep the Three.js Preetham atmosphere and its noise texture, cloud depth integration
// and self-shadowing. Add prairie sky color, cirrus, moon halo, aurora, and weather cloud styles.
const prairie = (lean) => `
  ${lean ? '#define LEAN_SKY 1' : ''}
  uniform vec3 uHorizon, uMoon, uBolt;
  uniform float uGold, uDusk, uDark, uIce, uOvercast, uRain, uHaze;
  uniform float uCumulus, uStratus, uStorm, uTorn, uCrisp, uAurora, uFlash, uFogK;

  vec3 prairieSky(vec3 d, vec3 sun, vec3 daylight, vec3 disc) {
    float y = max(d.y, 0.);
    float facing = clamp(dot(d, sun), -1., 1.);
    float belt = exp(-y * 7.);
    float west = pow(max(facing, 0.), 4.);
    vec3 night = mix(vec3(.003, .007, .021), uHorizon, belt);
    // Warm afterglow toward the setting sun, mauve earth shadow opposite.
    vec3 sunset = mix(vec3(.13, .10, .19), vec3(1.30, .37, .09), west);
    vec3 afterglow = mix(vec3(.012, .045, .15), sunset, exp(-y * 8.));
    // Preserve deep prairie zenith blue while rolling off extreme highlight peaks.
    float lum = dot(daylight, vec3(.2126, .7152, .0722));
    vec3 skyBase = daylight / (1. + lum * .14);
    float sunUp = smoothstep(.02, .38, sun.y);
    skyBase += vec3(.006, .032, .11) * pow(y, .55) * sunUp * (1. - uOvercast * .9) * (1. - uHaze * .85);
    // a winter sky is a thin, greyed blue, not a poster one
    skyBase = mix(vec3(dot(skyBase, vec3(.2126, .7152, .0722))), skyBase, 1. - .2 * sunUp);
    vec3 sky = mix(skyBase, afterglow, uDusk * .84 * (1. - .85 * uRain));
    sky += vec3(.55, .178, .036) * uGold * west * exp(-y * 3.) * (1. - uOvercast * .85);
    // low sun: a warm band along the whole horizon under a deeper blue, and a soft glow in the air toward the sun
    float low = uGold * (1. - uOvercast * .85) * (1. - uHaze);
    if (low > .001) {
      sky *= mix(vec3(1.), vec3(.66, .78, 1.02), low * smoothstep(.04, .42, y));
      sky = mix(sky, mix(vec3(.74, .50, .40), vec3(1.18, .70, .30), west), low * .72 * exp(-y * 9.));
      sky += vec3(.62, .34, .12) * low * pow(max(facing, 0.), 9.) * exp(-y * 1.6);
    }
    // Wildfire smoke: murky amber sky with a glowing orange solar disc.
    if (uHaze > .01) {
      vec3 smokeSky = mix(vec3(.26, .16, .10), uHorizon * vec3(1.06, .92, .78), .45 + .55 * belt);
      sky = mix(sky, smokeSky, uHaze * .76 * (1. - .7 * uDark));
      sky += vec3(.95, .30, .05) * pow(max(facing, 0.), 18.) * uHaze * (1. - uDark) * .55;
    }
    sky = mix(sky, night, uDark);
    // the town's own light on the air low over the horizon
    sky += vec3(.052, .030, .022) * max(uDark, uDusk * .5) * exp(-y * 11.) * (1. - uHaze);
    sky *= mix(vec3(1.), vec3(.55, .72, 1.12), uDusk * (1. - uDark) * (1. - uOvercast) * smoothstep(.02, .35, y));
    // pale haze standing on the horizon, thinning upward; thinner toward a sunset so its colour stays
    float hazeBand = .46 * exp(-y * 6.5) * (1. - uDark) * (1. - .6 * max(uGold, uDusk));
    sky = mix(sky, uHorizon * (1. + .1 * (1. - uDark)), min(1., .58 * exp(-y * 26.) + hazeBand));
    // Neutral cool overcast & dark green-blue storm sky behind the cloud deck.
    vec3 overcastSky = mix(uHorizon * (.62 + .38 * belt), vec3(.17, .205, .225) * (.55 + .45 * belt), uStorm * .78);
    sky = mix(sky, overcastSky, uOvercast * .78 + .2 * smoothstep(.72, .98, uOvercast)); // under full cloud no blue is left

    // Keep the solar disk in HDR; turn it deep orange in smoke and keep an icy bloom in ice fog.
    vec3 discCol = mix(min(disc, vec3(24., 22., 18.)), min(disc, vec3(14., 10., 6.)) * vec3(1.55, .40, .07), uHaze);
    float discVis = mix(1. - .985 * uOvercast, .75, uHaze * (1. - uOvercast * .7));
    sky += discCol * discVis;

    if (uIce > .01) {
      float a = (acos(facing) - .384) / .013;
      float dogs = exp(-abs(d.y - sun.y) * 34.);
      float corona = pow(max(facing, 0.), 14.);
      sky += vec3(1., .86, .66) * uIce * (exp(-a * a) * (.07 + .42 * dogs) + corona * .28);
    }
    #ifndef LEAN_SKY
    if (uCrisp > .02 && y > .03 && uDark < .92) {
      vec2 cuv = d.xz / (y + .18) * .62 + vec2(time * .00035, time * .00012);
      vec2 cw = vec2(cuv.x * 2.1 + cuv.y * .85, cuv.y * .42 - cuv.x * .25);
      float c1 = noise(cw * vec2(9., 30.), 1.2);
      float c2 = noise(cw * vec2(19., 70.) + vec2(4.1, -1.6) + c1 * 2.2, 2.0);
      float patches = smoothstep(.34, .72, noise(cuv * 5. + 7.3, .5));
      float cirrus = smoothstep(.3, .92, c1 * .6 + c2 * .4) * patches * smoothstep(.03, .22, y) * (1. - uOvercast);
      vec3 cirCol = mix(vec3(.88, .93, 1.0), vec3(1.15, .70, .44), clamp(uGold * .75 + uDusk * .5, 0., 1.)) * (1. - .82 * uDark);
      sky = mix(sky, max(sky, cirCol * .80), cirrus * uCrisp * .34);
    }
    #endif
    if (uDark > .001) {
      float lunar = clamp(dot(d, uMoon), 0., 1.);
      float mare = .76 + .24 * vnoise(d.xy * 110. + d.z * 90.);
      float lRing = (acos(lunar) - .384) / .028;
      vec3 moon = vec3(.72, .82, 1.) * (3.2 * mare * smoothstep(.99989, .999935, lunar)
        + .18 * pow(lunar, 55.) + .042 * pow(lunar, 7.))
        + vec3(.36, .48, .70) * exp(-lRing * lRing) * .042;
      vec2 p1 = d.xz / (1. + y) * 215.;
      float s1 = hash(floor(p1));
      float pt1 = 1. - smoothstep(.015, .23, length(fract(p1) - .5));
      float tw = .80 + .20 * sin(time * 2.1 + s1 * 90.);
      float stars = smoothstep(.982, 1., s1) * pt1 * tw * smoothstep(.04, .28, y);
      #ifndef LEAN_SKY
      vec2 p2 = d.xz / (1. + y) * 365. + 17.3;
      float s2 = hash(floor(p2));
      float pt2 = 1. - smoothstep(.015, .21, length(fract(p2) - .5));
      stars += .45 * smoothstep(.986, 1., s2) * pt2 * smoothstep(.08, .34, y);
      #endif
      vec3 starCol = mix(vec3(.78, .88, 1.), vec3(1., .90, .78), fract(s1 * 19.3));
      // Faint emerald-violet curtains over the northern horizon on clear winter nights.
      vec3 veil = vec3(0.);
      if (uAurora > .01 && -d.z > .12) {
        float az = atan(d.x, -d.z);
        float drift = time * .032;
        float band = .26 + .08 * sin(az * 3.6 + drift) + .06 * vnoise(vec2(az * 3.2, drift));
        float rays = .55 + .45 * vnoise(vec2(az * 48., drift * 1.4));
        float hA = y - band;
        float aurora = smoothstep(-.035, .02, hA) * exp(-max(0., hA) * 7.5);
        float upper = smoothstep(.02, .14, hA) * exp(-max(0., hA - .06) * 9.);
        veil = (vec3(.04, .32, .19) * aurora + vec3(.13, .05, .22) * upper) * rays * smoothstep(.12, .82, -d.z) * uAurora;
      }
      sky += uDark * (1. - uOvercast * .94) * (moon + starCol * stars + veil);
    }
    sky = mix(sky, uHorizon, uFogK * exp(-max(y, 0.) * 2.6));
    return mix(uHorizon * .65, sky, smoothstep(-.1, .005, d.y));
  }
`;

export function createAtmosphere(sun, moon, horizon, lean = false) {
  const dome = new DaySky();
  dome.frustumCulled = false;
  dome.renderOrder = 4.8; // after the city, so only the open sky is worked out
  const m = dome.material;
  Object.assign(m.uniforms, {
    sunPosition: { value: sun }, uMoon: { value: moon }, uHorizon: { value: horizon },
    uBolt: { value: new THREE.Vector3(.2, .25, -.9) },
    uGold: { value: 0 }, uDusk: { value: 0 }, uDark: { value: 0 },
    uOvercast: { value: 0 }, uIce: { value: 0 }, uRain: { value: 0 }, uHaze: { value: 0 }, uFogK: { value: 0 },
    uCumulus: { value: 0 }, uStratus: { value: 0 }, uStorm: { value: 0 },
    uTorn: { value: 0 }, uCrisp: { value: 0 }, uAurora: { value: 0 }, uFlash: { value: 0 },
  });
  // Center on each camera, including the six offscreen reflection cameras.
  m.vertexShader = m.vertexShader.replace('vWorldPosition = worldPosition.xyz;',
    'vWorldPosition = position + cameraPosition;')
    .replace('projectionMatrix * modelViewMatrix * vec4( position, 1.0 )',
      'projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)');
  m.fragmentShader = m.fragmentShader
    .replace('void main() {', prairie(lean) + '\nvoid main() {')
    .replace('vec3 texColor = skyInscatter + L0 * 0.04 + sundiscColor;', `
      vec3 texColor = prairieSky(direction, vSunDirection, skyInscatter + L0 * .04, sundiscColor);
    `)
    .replace('float slabThickness = 0.26 * mix( 0.45, 1.0, smoothstep( 0.02, 0.20, direction.y ) );', `
      float slabThickness = mix(0.26, 0.42, uCumulus) * mix(1.0, 0.68, uTorn) * mix( 0.45, 1.0, smoothstep( 0.02, 0.20, direction.y ) );
    `)
    .replace('vec2 uvTop = direction.xz * ( shellTop / elevation ) * cloudScale + driftUV + vec2( 0.75, 0.3 ) * cloudScale;', `
      vec2 uvTop = direction.xz * ( shellTop / elevation ) * cloudScale + driftUV + vec2( 0.75, 0.3 ) * cloudScale;
      if (uTorn > 0.01) { uvBase += vec2(direction.x * .08, -direction.z * .04) * uTorn * cloudScale * 40.; uvTop += vec2(direction.x * .16, -direction.z * .08) * uTorn * cloudScale * 40.; }
    `)
    .replace('float weather = covEnv > 0.005 ? vnoise( ( uvBase + uvTop ) * 75.0 + vec2( 2.1, 1.3 ) ) : 0.0;', `
      float weather = covEnv > 0.005 ? vnoise( ( uvBase + uvTop ) * 75.0 + vec2( 2.1, 1.3 ) ) : 0.0;
      float rolls = (uStratus + uStorm + uTorn) > 0.01 ? vnoise( vec2( (uvBase.x + uvBase.y) * 55., (uvBase.y - uvBase.x) * 145. ) + vec2(evolve * .12, 0.) ) : 0.0;
    `)
    .replace('float localCov = clamp( cloudCoverage + weather * covEnv * 0.65, 0.0, 1.0 );', `
      float rollMod = rolls * (uStratus * .22 + uStorm * .18 + uTorn * .26);
      float localCov = clamp( cloudCoverage + weather * covEnv * 0.65 + rollMod, 0.0, 1.0 );
    `)
    .replace('micro = mix( wispy * 0.09, billow * 0.16, bodyMask );', `
      micro = mix( wispy * mix(0.035, 0.16, uTorn), billow * mix(0.09, 0.2, uCumulus), bodyMask );
    `)
    .replace('float baseAlbedo = mix( 0.42, 0.20, cloudDensity );', `
      float baseAlbedo = mix( 0.36, 0.14, clamp(cloudDensity + uStratus * .25 + uStorm * .35, 0., 1.) );
    `)
    .replace('vec3 cloudColor = ( skyAmbientTop * heightBounce + sunColor * scatter ) * dayFactor;', `
      vec3 baseShade = mix(vec3(1.), vec3(.72, .82, 1.04), (1. - hEff) * (.65 + .25 * uCumulus));
      float topLit = mix(.78, 1.34, hEff * uCumulus + (1. - uCumulus) * .5);
      float rollShade = 1. + rolls * (uStratus * .28 + uStorm * .24);
      vec3 cloudColor = ( skyAmbientTop * baseShade * heightBounce * rollShade + sunColor * scatter * topLit ) * dayFactor;
      if (uStorm > .01) {
        float wall = smoothstep(-.2, .7, dot(normalize(direction.xz + 1e-4), normalize(uBolt.xz + vec2(.3, .7))));
        vec3 stormCol = vec3(.065, .095, .118) * (.55 + .85 * hEff) * (1. - .38 * wall) * rollShade;
        cloudColor = mix(cloudColor, stormCol * mix(.28, 1., dayFactor), uStorm * .82);
        if (uFlash > .005) {
          float prox = exp(-length(direction - normalize(uBolt)) * 3.1);
          float inside = prox * (1.15 - .65 * hEff) * (1.25 - .5 * clamp(tau * .14, 0., 1.));
          cloudColor += vec3(.44, .64, 1.) * uFlash * (inside * 2.1 + .20);
        }
      }
    `)
    .replace('texColor = mix( texColor, aerialCloud, alpha );', `
      // Moonlight and the city's reflected light keep the cloud base visible after sunset.
      vec3 nightCloud = mix(uHorizon * .55, vec3(.018, .026, .048), hEff);
      aerialCloud += nightCloud * uDark + vec3(.07,.052,.085) * uDusk * heightBounce * (1. - .9 * uRain);
      aerialCloud = mix(aerialCloud, uHorizon * (.48 + .72 * hEff) * (1. + rolls * .22), uRain * (1. - uStorm * .65) * .80);
      aerialCloud = mix(aerialCloud, vec3(.10, .14, .17) * (.65 + .65 * hEff) + uFlash * vec3(.30, .44, .75), uStorm * .45);
      texColor = mix(texColor, aerialCloud, alpha);
    `);
  return dome;
}
