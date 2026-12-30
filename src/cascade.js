// A second, tight sun shadow around what the camera is looking at. The wide map covers the city at about 6 cm a pixel;
// this one covers the few dozen metres ahead at under 2 cm, so rails, spokes and twigs cast shadows you can read.
// It is a second directional light with no light in it: its shadow map stands in for the sun's wherever it reaches.
// Only desktop Mid and High switch it on (power.js: sunNear, sunNearMap).
import * as THREE from 'three';

const chunks = THREE.ShaderChunk;
const put = (name, from, to) => { if (chunks[name].includes(from)) chunks[name] = chunks[name].replace(from, to); else console.error('cascade: three.js changed, no tight shadows in ' + name); };

chunks.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && defined( SHADOWMAP_TYPE_PCF )
  #define SUN_CASCADE
  float getCascadeShadow() {
    DirectionalLightShadow wide = directionalLightShadows[ 0 ], tight = directionalLightShadows[ 1 ];
    vec3 p = vDirectionalShadowCoord[ 1 ].xyz / vDirectionalShadowCoord[ 1 ].w;
    float edge = max( abs( p.x - .5 ), abs( p.y - .5 ) ) * 2.;
    float k = tight.shadowIntensity * ( 1. - smoothstep( .78, .96, edge ) ) * step( p.z, 1. );
    float a = k < 1. ? getShadow( directionalShadowMap[ 0 ], wide.shadowMapSize, wide.shadowIntensity, wide.shadowBias, wide.shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.;
    if ( k <= 0. ) return a;
    return mix( a, getShadow( directionalShadowMap[ 1 ], tight.shadowMapSize, 1., tight.shadowBias, tight.shadowRadius, vDirectionalShadowCoord[ 1 ] ), k );
  }
#endif
`;

const sunShadow = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
// A face turned away from the sun gets nothing from it, whatever the shadow map says: five to ten reads saved on every such
// wall, roof and car side. Leaves let the sun through and are left out; a coat of varnish has a normal of its own.
put('lights_fragment_begin', sunShadow, `
		#if defined( STANDARD ) && ! defined( SUN_LEAF )
		if ( ! ( dot( geometryNormal, directLight.direction ) > 0.
			#ifdef USE_CLEARCOAT
			|| dot( geometryClearcoatNormal, directLight.direction ) > 0.
			#endif
			) || directLight.color.r + directLight.color.g + directLight.color.b <= 0. ) directLight.color = vec3( 0. ); else
		#endif
		#if defined( SUN_CASCADE ) && ( UNROLLED_LOOP_INDEX == 0 )
		directLight.color *= ( directLight.visible && receiveShadow ) ? getCascadeShadow() : 1.0;
		#else
		${sunShadow}
		#endif`);
// the second light is black: skip its sums altogether
{ const s = chunks.lights_fragment_begin, at = s.indexOf('getDirectionalLightInfo( directionalLight, directLight );'), call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', i = s.indexOf(call, at);
  if (at >= 0 && i >= 0) chunks.lights_fragment_begin = s.slice(0, i) + `#if defined( SUN_LEAF ) && ( UNROLLED_LOOP_INDEX == 0 )
		sunLeaf = directLight.color; // the sun with its shadow, for the light that shines through leaves
		#endif
		#if !( defined( SUN_CASCADE ) && ( UNROLLED_LOOP_INDEX == 1 ) )
		${call}
		#endif` + s.slice(i + call.length); }

// A lamp that is off, out of reach or in full shadow adds nothing: skip its sums. By day that is five street lamps and the
// headlight for every pixel of every surface. Everything RE_Direct adds is a multiple of the light's colour, so the picture is
// the same to the bit. (ALL_LIGHTS in a material's defines brings the old way back, to time one against the other.)
{ const call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', s = chunks.lights_fragment_begin;
  if (s.includes(call)) chunks.lights_fragment_begin = s.replaceAll(call, `#ifndef ALL_LIGHTS
		if ( directLight.color.r + directLight.color.g + directLight.color.b > 0. )
		#endif
		${call}`); else console.error('cascade: three.js changed, dark lamps are worked out again'); }
// and by day not even how far away it is, and in which direction
for (const k of ['point', 'spot']) {
  const from = `${k}Light = ${k}Lights[ i ];`, end = '#pragma unroll_loop_end', s = chunks.lights_fragment_begin, a = s.indexOf(from), z = s.lastIndexOf('}', s.indexOf(end, a));
  if (a >= 0 && z > a) chunks.lights_fragment_begin = s.slice(0, a) + `${from}
		if ( ${k}Light.color.r + ${k}Light.color.g + ${k}Light.color.b > 0. ) {` + s.slice(a + from.length, z) + '}\n\t' + s.slice(z); else console.error('cascade: three.js changed, lamps that are off are worked out again');
}

const f = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), c = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

export class Cascade {
  // add it after the sun: the shaders take the first shadowed light to be the sun and the second to be this one
  constructor(scene) {
    const l = this.light = new THREE.DirectionalLight(0x000000, 0);
    l.castShadow = true; l.visible = false;
    const s = l.shadow; s.bias = -.00006; s.normalBias = .014; s.radius = 1.5; s.camera.near = 1; s.camera.far = 520;
    scene.add(l, l.target);
    this.half = 0;
  }
  // half is half the width in metres; 0 switches it off
  size(half = 0, map = 2048) {
    this.half = half; this.light.visible = half > 0;
    if (!half) return;
    const s = this.light.shadow, k = s.camera;
    if (s.mapSize.x !== map) { s.mapSize.set(map, map); s.map?.dispose(); s.map = null; }
    k.left = k.bottom = -half; k.right = k.top = half; k.updateProjectionMatrix();
  }
  // switched off without rebuilding any shader: indoors and in the workshop the sun is somewhere else
  rest() { this.light.shadow.intensity = 0; }
  // Never redrawn on the same frame as the wide map, so a frame pays for one shadow pass at most. Above about
  // 70 km/h the fine detail cannot be seen and the frame has none to spare: it fades out and stops being drawn.
  // The caller leaves the renderer's shadow map updating every frame; this says which of the two maps that means.
  schedule(sun, wide, all, speed = 0) {
    const s = this.light.shadow;
    s.intensity *= 1 - THREE.MathUtils.smoothstep(speed, 18, 24);
    sun.shadow.autoUpdate = wide || all;
    s.autoUpdate = false;
    s.needsUpdate = !s.map || s.intensity > 0 && (all || !wide); // drawn once even when resting: the shader reads it
  }
  follow(focus, cam, dir, moon) {
    if (!this.half) return;
    // nothing to gain from the air, where its pixels are too small to see, or by moonlight, where it only deepens black
    if (moon || cam && cam.position.y > 30) return this.rest();
    this.light.shadow.intensity = 1;
    if (cam) { cam.getWorldDirection(f); const l = Math.hypot(f.x, f.z) || 1; c.set(cam.position.x + f.x / l * this.half * .7, 0, cam.position.z + f.z / l * this.half * .7); }
    else c.set(focus.x, 0, focus.z);
    // move in whole shadow pixels, or edges crawl as you walk
    right.crossVectors(Y, dir).normalize(); up.crossVectors(dir, right);
    const t = this.half * 2 / this.light.shadow.mapSize.x;
    for (const a of [right, up]) { const d = c.dot(a); c.addScaledVector(a, Math.round(d / t) * t - d); }
    this.light.target.position.copy(c);
    this.light.position.copy(c).addScaledVector(dir, 240);
  }
}
