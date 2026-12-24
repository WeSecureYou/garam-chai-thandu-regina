import * as THREE from 'three';
import { Sky as DaySky } from 'three/addons/objects/Sky.js';

// Keep the Three.js Preetham atmosphere and its noise texture, cloud depth
// integration and self-shadowing. Add winter twilight *behind* that cloud deck.
const winter = `
  uniform vec3 uHorizon, uMoon;
  uniform float uGold, uDusk, uDark, uIce, uOvercast, uRain;

  vec3 prairieSky(vec3 d, vec3 sun, vec3 daylight, vec3 disc) {
    float y = max(d.y, 0.);
    float facing = clamp(dot(d, sun), -1., 1.);
    float belt = exp(-y * 7.);
    float west = pow(max(facing, 0.), 4.);
    vec3 night = mix(vec3(.003, .007, .021), uHorizon, belt);
    // Warm afterglow toward the setting sun, mauve earth shadow opposite.
    vec3 sunset = mix(vec3(.27, .108, .13), vec3(1.36, .33, .063), west);
    vec3 afterglow = mix(vec3(.017, .041, .125), sunset, exp(-y * 6.));
    // Roll off the broad Mie aureole before it enters bloom and the reflections.
    float peak = max(daylight.r, max(daylight.g, daylight.b));
    vec3 sky = mix(daylight / (1. + peak * .15), afterglow, uDusk * .84 * (1. - .85 * uRain));
    sky += vec3(.55, .178, .036) * uGold * west * exp(-y * 3.);
    sky = mix(sky, night, uDark);
    sky = mix(sky, uHorizon, .62 * exp(-y * 27.));
    sky = mix(sky, uHorizon * (.55 + .45 * belt), uOvercast * .75);
    // Keep the solar disk in HDR without baking a second sun into the PMREM.
    sky += min(disc, vec3(24., 22., 18.)) * (1. - .99 * uOvercast);

    if (uIce > .01) {
      float a = (acos(facing) - .384) / .011;
      float dogs = exp(-abs(d.y - sun.y) * 40.);
      sky += vec3(1., .81, .56) * uIce * exp(-a*a) * (.042 + .33 * dogs);
    }
    if (uDark > .001) {
      float lunar = clamp(dot(d, uMoon), 0., 1.);
      vec3 moon = vec3(.58, .72, 1.) * (3. * smoothstep(.99993, .999961, lunar)
        + .135 * pow(lunar, 45.) + .026 * pow(lunar, 6.));
      vec2 p = d.xz / (1. + y) * 225.;
      float seed = hash(floor(p));
      float point = 1. - smoothstep(.015, .24, length(fract(p) - .5));
      float stars = smoothstep(.986, 1., seed) * point * smoothstep(.07, .32, y);
      // Dim curtains over the northern horizon on cold, clear nights.
      float az = atan(d.x, -d.z);
      float drift = time * .028;
      float band = .31 + .08 * sin(az * 4. + drift) + .07 * vnoise(vec2(az * 3., drift));
      float rays = .65 + .3 * vnoise(vec2(az * 72., drift));
      float aurora = smoothstep(-.03, .018, y - band) * exp(-max(0., y - band) * 10.);
      vec3 veil = vec3(.015, .11, .073) * aurora * rays * smoothstep(.36, .94, -d.z);
      sky += uDark * (1. - uOvercast) * (moon + vec3(.82,.9,1.) * stars + veil);
    }
    return mix(uHorizon * .65, sky, smoothstep(-.1, .005, d.y));
  }
`;

export function createAtmosphere(sun, moon, horizon) {
  const dome = new DaySky();
  dome.frustumCulled = false;
  dome.renderOrder = 4.8; // after the city, so only the open sky is worked out
  const m = dome.material;
  Object.assign(m.uniforms, {
    sunPosition: { value: sun }, uMoon: { value: moon }, uHorizon: { value: horizon },
    uGold: { value: 0 }, uDusk: { value: 0 }, uDark: { value: 0 },
    uOvercast: { value: 0 }, uIce: { value: 0 }, uRain: { value: 0 },
  });
  // Center on each camera, including the six offscreen reflection cameras.
  m.vertexShader = m.vertexShader.replace('vWorldPosition = worldPosition.xyz;',
    'vWorldPosition = position + cameraPosition;')
    .replace('projectionMatrix * modelViewMatrix * vec4( position, 1.0 )',
      'projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)');
  m.fragmentShader = m.fragmentShader
    .replace('void main() {', winter + '\nvoid main() {')
    .replace('vec3 texColor = skyInscatter + L0 * 0.04 + sundiscColor;', `
      vec3 texColor = prairieSky(direction, vSunDirection, skyInscatter + L0 * .04, sundiscColor);
    `)
    .replace('texColor = mix( texColor, aerialCloud, alpha );', `
      // Moonlight and the city's reflected light keep the cloud base visible after sunset.
      vec3 nightCloud = mix(uHorizon, vec3(.021, .028, .054), hEff);
      aerialCloud += nightCloud * uDark + vec3(.20,.071,.045) * uDusk * heightBounce * (1. - .9 * uRain);
      aerialCloud = mix(aerialCloud, uHorizon * (.55 + .75 * hEff), uRain * .85);
      texColor = mix(texColor, aerialCloud, alpha);
    `);
  return dome;
}
