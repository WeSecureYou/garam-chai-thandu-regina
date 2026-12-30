// Prairie sky, physically-inspired scattering, volumetric clouds, layered aerial fog, weather and precipitation.
import { SZ, SEASONS, tell } from './season.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { daylight, smooth as ss, MOOD, DULL } from './daylight.js';
import { createAtmosphere } from './atmosphere.js';
import { Cascade } from './cascade.js';
import { installShortlists } from './shortlist.js';
import { installHusks } from './husk.js';
import { wake } from './fast.js';
import { MIST_PARS, MIST_FRAGMENT, mistNow } from './mist.js';

const mix = THREE.MathUtils.lerp;
const sat = x => Math.max(0, Math.min(1, x));

// Global height-layered aerial perspective + directional sun/sky inscatter across all Three.js materials.
THREE.ShaderChunk.fog_pars_vertex = /* glsl */`
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogDir;
  varying float vFogY;
#endif
`;
THREE.ShaderChunk.fog_vertex = /* glsl */`
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogDir = mvPosition.xyz;
  vFogY = cameraPosition.y + dot( mvPosition.xyz, viewMatrix[ 1 ].xyz );
#endif
`;
THREE.ShaderChunk.fog_pars_fragment = /* glsl */`
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogDir;
  varying float vFogY;
  #ifdef FOG_EXP2
    uniform float fogDensity;
${MIST_PARS}
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif
`;
THREE.ShaderChunk.fog_fragment = /* glsl */`
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogDist = length( vFogDir );
    float fogH = mix( 26.0, 150.0, smoothstep( 0.0022, 0.0052, fogDensity ) );
    float fogY0 = max( 0.0, cameraPosition.y ) / fogH;
    float fogY1 = max( 0.0, vFogY ) / fogH;
    float fogDy = fogY1 - fogY0;
    float fogLayer = abs( fogDy ) < 1e-4 ? exp( -0.5 * ( fogY0 + fogY1 ) ) : ( exp( -fogY0 ) - exp( -fogY1 ) ) / fogDy;
    float fogGround = exp( -max( 0.0, min( cameraPosition.y, vFogY ) ) * 0.055 );
    float fogEff = fogDensity * mix( 0.72, 1.32, fogLayer * 0.72 + fogGround * 0.28 );
    // clear air thins evenly with distance; the square is only kept close by, and in snow, rain and mist, where it closes like a wall
    float fogFactor = 1.0 - exp( - fogEff * fogEff * ( fogDist * min( fogDist, mix( 230.0, 5000.0, smoothstep( 0.0011, 0.0022, fogDensity ) ) ) + 1.5 * pow( max( fogDist - 1600.0, 0.0 ), 2.0 ) ) );
${MIST_FRAGMENT}
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  vec3 fogCol = fogColor;
  #if NUM_DIR_LIGHTS > 0 && defined( RE_Direct )
    vec3 fogRay = normalize( vFogDir );
    float fogSunCos = dot( fogRay, directionalLights[ 0 ].direction );
    float fogSunLum = dot( directionalLights[ 0 ].color, vec3( 0.3, 0.59, 0.11 ) );
    float fogDaySun = smoothstep( 0.52, 1.45, fogSunLum );
    float fogFwd = pow( max( 0.0, fogSunCos ), 3.0 );
    float fogBack = max( 0.0, -fogSunCos );
    vec3 fogWarm = mix( vec3( 1.12, 0.96, 0.78 ), directionalLights[ 0 ].color / max( fogSunLum, 0.01 ), 0.5 );
    fogCol = mix( fogCol, fogCol * vec3( 0.88, 0.94, 1.08 ), fogBack * 0.36 * fogDaySun );
    fogCol = mix( fogCol, mix( fogCol, fogWarm * dot( fogCol, vec3( 0.3, 0.59, 0.11 ) ) * 1.12, 0.45 ), fogFwd * 0.55 * fogDaySun );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogCol, fogFactor );
#endif
`;

export const WEATHER = {
  clear: { gu: 'ચોખ્ખું આકાશ', en: 'Clear and cold', cloud: .18, fog: .00048, fall: 0, wind: .25, temp: -31, cover: .0, cumulus: .25, crisp: .85, icon: 'sun' },
  flurries: { gu: 'હળવો બરફ', en: 'Flurries', cloud: .62, fog: .00135, fall: .42, wind: .35, temp: -17, cover: .15, stratus: .5, snowy: .38, icon: 'snow' },
  snow: { gu: 'બરફ પડે છે', en: 'Snow', cloud: .92, fog: .0031, fall: .82, wind: .45, temp: -14, cover: .5, stratus: .75, snowy: .78, icon: 'snow' },
  blizzard: { gu: 'બરફનું તોફાન', en: 'Blizzard', cloud: 1, fog: .0078, fall: 1, wind: 1, temp: -29, cover: .85, stratus: .6, storm: .2, snowy: 1, icon: 'storm' },
  icefog: { gu: 'બરફીલું ધુમ્મસ', en: 'Ice fog', cloud: .52, fog: .0066, fall: .1, wind: .05, temp: -38, cover: .1, stratus: .35, ice: 1, icon: 'fog' },
  mild: { gu: 'ખુશનુમા તડકો', en: 'Mild and sunny', cloud: .28, fog: .00040, wind: .22, temp: 13, cumulus: .9, crisp: .6, icon: 'sun' },
  sunny: { gu: 'તડકો', en: 'Sunny', cloud: .26, fog: .00042, wind: .18, temp: 26, cumulus: 1, crisp: .25, icon: 'sun' },
  hot: { gu: 'કાળઝાળ ગરમી', en: 'Heat wave', cloud: .08, fog: .00062, wind: .1, temp: 35, cumulus: .4, crisp: .2, icon: 'sun' },
  crisp: { gu: 'ઠંડો ચોખ્ખો દિવસ', en: 'Crisp and clear', cloud: .24, fog: .00088, wind: .25, temp: 9, leaf: .32, cumulus: .45, crisp: 1, icon: 'sun' },
  windy: { gu: 'પવન અને પાંદડાં', en: 'Windy, leaves flying', cloud: .5, fog: .00105, wind: .88, temp: 6, leaf: .82, cumulus: .35, crisp: .5, icon: 'wind' },
  cloudy: { gu: 'વાદળછાયું', en: 'Cloudy', cloud: .84, fog: .00085, wind: .3, temp: 14, leaf: .1, stratus: 1, icon: 'cloud' },
  drizzle: { gu: 'ઝરમર વરસાદ', en: 'Drizzle', cloud: .86, fog: .0018, wind: .3, temp: 8, rain: .28, stratus: .45, torn: .75, icon: 'rain' },
  rain: { gu: 'વરસાદ', en: 'Rain', cloud: .95, fog: .0027, wind: .5, temp: 12, rain: .62, torn: 1, stratus: .25, icon: 'rain' },
  storm: { gu: 'ગાજવીજ સાથે વરસાદ', en: 'Thunderstorm', cloud: 1, fog: .0036, wind: .92, temp: 18, rain: 1, storm: 1, torn: .55, icon: 'storm' },
  mist: { gu: 'સવારનું ધુમ્મસ', en: 'Mist', cloud: .6, fog: .0058, wind: .05, temp: 5, stratus: .4, icon: 'fog' },
  smoke: { gu: 'જંગલની આગનો ધુમાડો', en: 'Wildfire smoke', cloud: .36, fog: .0054, wind: .2, temp: 27, haze: 1, icon: 'fog' },
  firstsnow: { gu: 'પહેલો બરફ', en: 'First snow', cloud: .85, fog: .0017, fall: .45, wind: .25, temp: -3, dust: .44, stratus: .6, snowy: .45, icon: 'snow' },
};
const KEYS = ['cloud', 'fog', 'fall', 'wind', 'temp', 'cover', 'rain', 'leaf', 'haze', 'dust', 'cumulus', 'stratus', 'storm', 'torn', 'crisp', 'ice', 'snowy'];
for (const w of Object.values(WEATHER)) for (const k of KEYS) w[k] ??= 0;

const C = h => new THREE.Color(h);

// Rain comes in spells on some days of the warm seasons, not as a random slide on the weather wheel.
const SPELLS = { spring: [.6, ['rain', 'rain', 'storm']], summer: [.5, ['storm', 'storm', 'rain']], fall: [.6, ['drizzle', 'drizzle', 'rain']] };

export class Sky {
  constructor(scene, renderer, U, q, startHour = 10.2) {
    this.scene = scene;
    this.r = renderer;
    this.U = U;
    this.time = startHour;
    this.w = { ...WEATHER.clear };
    this.kind = 'clear';
    this.next = 240;
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this.day = 1;
    this.season = 'winter'; this.dec = SEASONS.winter.dec; this.damp = 0;
    this.flash = 0; this.limb = 0; this.boltT = 8; this.boltAge = 99; this.boltStrokes = 0; this.boltPower = 0; this.boltSeed = 1;
    this.boltGaps = [0, 0.09, 0.19, 0.31]; this.boltPeaks = [1, 0.78, 0.62, 0.48];
    this.roofs = []; this.spell = null; this.forced = false; this.lastTime = startHour;
    this.tier = (q?.view || 700) > 800 ? 2 : (q?.view || 700) > 550 ? 1 : 0;
    const lean = typeof matchMedia !== 'undefined' && (matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('lean'));
    const lampsN = U?.lampP?.value?.length || 18;

    this.moonDir = new THREE.Vector3();
    this.horizon = new THREE.Color();
    this.dome = createAtmosphere(this.sunDir, this.moonDir, this.horizon, lean, this.tier, renderer);
    this.cloudBaker = this.dome.userData.cloudBaker || null;
    this.u = this.dome.material.uniforms;
    this.u.cloudSpeed.value = .000017;
    this.u.cloudScale.value = .00024;
    this.u.sunSize.value = .86;
    this.u.rayleigh.value = 1.15;
    this.u.mieDirectionalG.value = .78;
    scene.add(this.dome);

    this.envScene = new THREE.Scene();
    const ed = new THREE.Mesh(this.dome.geometry, this.dome.material);
    ed.frustumCulled = false;
    ed.renderOrder = -20;
    this.envScene.add(ed);
    this.groundEnvU = {
      uHor: this.u.uHorizon,
      uNight: this.u.uDark,
      uSunCol: { value: C('#ffe4b8') },
      uGr: { value: new THREE.Color() }, uSn: SZ.sno,
    };
    const groundEnvMat = new THREE.ShaderMaterial({
      uniforms: this.groundEnvU,
      side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
        varying vec2 vP;
        uniform vec3 uHor, uSunCol;
        uniform float uNight, uSn;
        uniform vec3 uGr;
        void main(){
          float r = length(vP) / 90.;
          float road = smoothstep(.18, .55, abs(sin(vP.x * .16) * cos(vP.y * .16)));
          vec3 snowBounce = mix(uGr * 1.5, mix(vec3(.70, .67, .63), uHor * .88, .38), uSn) * (1. - .88 * uNight);
          vec3 roadBounce = vec3(.155, .15, .148) * (1. - .94 * uNight) + uNight * vec3(.13, .061, .021) * road;
          vec3 col = mix(roadBounce, snowBounce, road * .72);
          col = mix(col, uHor * .78, smoothstep(.45, 1., r));
          col += uSunCol * .15 * (1. - uNight);
          gl_FragColor = vec4(col, 1.);
        }`,
    });
    this.groundEnv = new THREE.Mesh(new THREE.CircleGeometry(95, 32).rotateX(-Math.PI / 2), groundEnvMat);
    this.groundEnv.position.y = -4;
    this.envScene.add(this.groundEnv);

    // a skyline for the car paint: without it every body would mirror an empty horizon
    const sk = [], sr = i => { const q = Math.sin(i * 91.7) * 43758.5; return q - Math.floor(q); }; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, h = 3 + sr(i) * sr(i + 9) * 26, w = 7 + sr(i + 3) * 7; if (sr(i + 5) < .16) continue; const g = new THREE.BoxGeometry(w, h, 4).translate(0, h / 2 - 5, 0).rotateY(-a); g.translate(Math.sin(a) * 82, 0, -Math.cos(a) * 82); sk.push(g); }
    this.skyline = new THREE.Mesh(mergeGeometries(sk), new THREE.ShaderMaterial({ uniforms: { uHor: this.u.uHorizon, uNight: this.u.uDark, uSun: { value: this.sunDir } }, vertexShader: 'varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vP,vN; uniform vec3 uHor,uSun; uniform float uNight; void main(){ float w=step(.45,fract(vP.y*.5))*step(.4,fract((vP.x+vP.z)*.32)); vec3 c=uHor*(.17+.30*max(0.,dot(normalize(vN),normalize(uSun))))*mix(1.,.55,w); c=mix(c,uHor*.8,smoothstep(1.,-5.,vP.y)*.25); c+=uNight*w*vec3(.5,.34,.16)*step(.55,fract(sin(dot(floor(vec2(vP.x+vP.z,vP.y)*vec2(.32,.5)),vec2(12.9,78.2)))*4375.5)); gl_FragColor=vec4(c,1.); }' }));
    this.envScene.add(this.skyline);

    this.pm = new THREE.PMREMGenerator(renderer);
    this.pm.compileEquirectangularShader?.();
    this.envT = 0;

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(q.shadow, q.shadow);
    const s = this.sun.shadow.camera;
    s.near = 1;
    s.far = 520;
    this.setShadowSize(q.range);
    this.sun.shadow.bias = -.00012;
    this.sun.shadow.normalBias = .038;
    this.sun.shadow.radius = 1.55;
    scene.add(this.sun, this.sun.target);
    this.cascade = new Cascade(scene); this.cascade.size(q.sunNear, q.sunNearMap); installShortlists(renderer, this.cascade.light); installHusks(renderer, wake);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, .5);
    scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0xffffff, .001);
    this.fogMul = 1;

    // Snowflakes (3 depth layers: large soft near flakes -> dense small far flakes) & tumbling fall leaves
    const N = q.flakes;
    const p = new Float32Array(N * 3);
    const k = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      p[i * 3] = Math.random();
      p[i * 3 + 1] = Math.random();
      p[i * 3 + 2] = Math.random();
      k[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('k', new THREE.BufferAttribute(k, 1));
    this.su = { uO: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uW: { value: new THREE.Vector2() }, uCol: { value: C('#fff') }, uPx: { value: 1 }, uLf: { value: 0 } };
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.su,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float k; uniform vec3 uO; uniform float uT,uA,uPx,uLf; uniform vec2 uW; varying float vA,vK,vR,vPitch,vLayer;
        void main(){ vK=fract(k*61.7); vR=uT*(1.4+vK*3.8)+k*40.; vPitch=uT*(2.1+fract(k*31.3)*3.6)+k*25.;
          float L = uLf>.5 ? (k<.4 ? 0. : 1.) : (k<.22 ? 0. : k<.62 ? 1. : 2.); vLayer=L;
          vec3 B = uLf>.5 ? (L<.5 ? vec3(24.,14.,24.) : vec3(44.,20.,44.)) : (L<.5 ? vec3(15.,10.,15.) : L<1.5 ? vec3(34.,18.,34.) : vec3(74.,28.,74.));
          vec3 q = position*B;
          float fallSpd = uLf>.5 ? (.65+vK*.75) : (L<.5 ? .95+vK*.55 : L<1.5 ? 1.25+vK*.75 : 1.55+vK*.9);
          q.y -= uT * fallSpd;
          float sway = uLf>.5 ? 1.25 : (L<.5 ? .65 : .42);
          q.xz += uW*uT*(.55+vK*.65) + vec2(sin(uT*(.9+vK*.6)+k*40.), cos(uT*(.75+vK*.5)+k*60.))*sway;
          q = mod(q-uO,B)-B*.5+uO;
          vec4 v = viewMatrix*vec4(q,1.); gl_Position = projectionMatrix*v; float z = -v.z;
          float sz = uLf>.5 ? (.095+vK*.065) : (L<.5 ? .058+vK*.044 : L<1.5 ? .030+vK*.022 : .017+vK*.013);
          gl_PointSize = clamp(uPx*sz/max(z,.2), L>1.5?1.2:1.5, uLf>.5?46.:L<.5?44.:18.);
          float farCut = uLf>.5 ? 36. : (L<.5 ? 9. : L<1.5 ? 20. : 38.);
          float nearFade = L<.5 ? smoothstep(.35,1.2,z) : smoothstep(.9,3.2,z);
          vA = step(fract(k*83.7), uA) * nearFade * (1.-smoothstep(farCut*.58, farCut, z)) * (L>1.5?.72:.9); }`,
      fragmentShader: `uniform vec3 uCol; uniform float uLf; varying float vA,vK,vR,vPitch,vLayer;
        void main(){ vec2 p=gl_PointCoord-.5; if(vA<.01)discard;
          if(uLf>.5){
            float c=cos(vR), s=sin(vR); vec2 lp=mat2(c,-s,s,c)*p;
            lp.y /= max(.26, abs(cos(vPitch)));
            if(abs(lp.y)>.48)discard;
            float w = .30*smoothstep(-.48,-.04,lp.y)*(1.-smoothstep(-.04,.48,lp.y));
            float tip = abs(lp.x) - w*(1.+.22*sin(lp.y*14.));
            float stem = step(lp.y,-.40)*step(abs(lp.x),.035);
            float body = max(1.-smoothstep(-.03,.04,tip), stem);
            if(body<.04)discard;
            float vein = 1.-.28*smoothstep(.05,0.,abs(lp.x));
            vec3 lc = vK<.33 ? vec3(.78,.48,.06) : vK<.68 ? vec3(.68,.24,.05) : vec3(.48,.10,.04);
            gl_FragColor = vec4(lc*vein*uCol, vA*body*.95);
          } else {
            float d = length(p); if(d>.5)discard;
            float soft = vLayer<.5 ? exp(-d*d*10.5)*(1.-smoothstep(.35,.5,d)) : 1.-smoothstep(.12,.5,d);
            gl_FragColor = vec4(uCol, vA*soft);
          }
#include <colorspace_fragment>
}`,
    }));
    this.snow.frustumCulled = false;
    this.snow.renderOrder = 20;
    scene.add(this.snow);

    // Rain: near/mid thin varied streaks lit by lamps + distant soft misty rain curtains
    const RN = Math.round(N * 1.7), quad = () => { const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); return q; };
    const seeds = n => { const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return new THREE.InstancedBufferAttribute(a, 4); };
    const rg = quad(); rg.setAttribute('k', seeds(RN)); rg.instanceCount = RN;
    this.ru = { uO: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uW: { value: new THREE.Vector2() }, uV: { value: new THREE.Vector3() }, uLP: U.lampP, uLC: U.lampC, uLN: U.lampN, uNight: U.night, uHead: { value: new THREE.Vector4() }, uCol: { value: C('#b8c6d4') }, uRoof: { value: new THREE.Vector4(1, 1, 0, 0) }, uRoofY: { value: 0 }, uPx1: { value: .001 } };
    const ROOF = 'uniform vec4 uRoof; uniform float uRoofY; float dry(vec3 q){ return q.x>uRoof.x&&q.x<uRoof.z&&q.z>uRoof.y&&q.z<uRoof.w&&q.y<uRoofY?0.:1.; }';
    this.rainM = new THREE.Mesh(rg, new THREE.ShaderMaterial({
      uniforms: this.ru, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 k; uniform vec3 uO; uniform float uT,uA,uNight; uniform vec2 uW; uniform float uPx1; uniform vec3 uV; uniform vec4 uLP[${lampsN}],uLC[${lampsN}],uHead; uniform int uLN; varying float vA,vX,vY,vCurtain; varying vec3 vL; ${ROOF}
        void main(){ float L = k.w<.34 ? 0. : k.w<.78 ? 1. : 2.; vCurtain = step(1.5, L);
          vec3 B = L<.5 ? vec3(11.,8.,11.) : L<1.5 ? vec3(28.,16.,28.) : vec3(105.,26.,105.);
          float spd = L>1.5 ? 5.5 : (11.5+fract(k.w*37.)*5.5);
          vec3 v0 = vec3(uW.x*(L>1.5?.28:.58), -spd, uW.y*(L>1.5?.28:.58));
          vec3 q = k.xyz*B + v0*uT; q = mod(q-uO, B) - B*.5 + uO;
          float len = L<.5 ? (.008+fract(k.w*23.)*.006) : L<1.5 ? (.014+fract(k.w*31.)*.008) : (.24+fract(k.w*19.)*.16);
          vec3 rel = v0 - (L>1.5 ? vec3(0.) : uV); vec3 p = q + rel*len*position.y;
          vec3 side = normalize(cross(rel, p-cameraPosition));
          float w0 = L>1.5 ? (.95+fract(k.w*41.)*1.2) : (L<.5 ? .00065 : .0017)/(1.+length(uV)*.03);
          float dz = distance(p, cameraPosition), w1 = L>1.5 ? w0 : max(w0, dz*uPx1*.36);
          p += side*position.x*w1;
          vL = vec3(0.);
          if(L<1.5){
            for(int i=0;i<uLN;i++){ vec3 d = uLP[i].xyz-q; float r2 = dot(d,d); if(r2<440.) vL += uLC[i].rgb*uLP[i].w*step(-.6,d.y)*11./(5.+r2); }
            if(uHead.w>.1){ vec2 h = q.xz-uHead.xy; vec2 f = vec2(sin(uHead.z),cos(uHead.z)); float w = dot(h,f), b = abs(h.x*f.y-h.y*f.x); vL += vec3(1.,.93,.8)*uHead.w*smoothstep(1.,3.,w)*(1.-smoothstep(.4*w,.4*w+1.,b))*smoothstep(3.2,1.,q.y)*2.4/(1.+w*.12); }
            vL *= max(uNight, .12);
          }
          vec4 v = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; float z = -v.z;
          if(L>1.5){
            float gust = .65+.35*sin(q.x*.05+q.z*.05-uT*.6);
            vA = step(fract(k.w*91.3), uA) * smoothstep(14., 28., z) * (1.-smoothstep(48., 92., z)) * (.048+.052*uA) * gust * dry(q);
          } else {
            float far = L<.5 ? 6.5 : 16.5;
            float varA = .12 + .24*fract(k.w*53.1);
            vA = step(fract(k.w*91.3), uA) * smoothstep(.55, 1.5, z) * (1.-smoothstep(far*.55, far, z)) * varA * sqrt(w0/w1) * (1. + min(2.4, dot(vL,vec3(.55)))) * dry(q);
          }
          vX = position.x; vY = position.y; }`,
      fragmentShader: `uniform vec3 uCol; varying float vA,vX,vY,vCurtain; varying vec3 vL;
        void main(){ float endFade = sin(vY * 3.14159);
          float core = vCurtain>.5 ? exp(-vX*vX*3.2) : (1.-vX*vX);
          float a = vA * core * endFade; if(a<.008)discard;
          gl_FragColor = vec4(uCol + vL, a);
#include <colorspace_fragment>
}`,
    }));
    this.rainM.frustumCulled = false; this.rainM.renderOrder = 20; this.rainM.visible = false;
    scene.add(this.rainM);

    // Splashes and spreading ripples lying flat on the ground round the player
    const SN = q.flakes > 3000 ? 700 : 320, sg = quad(); sg.setAttribute('k', seeds(SN)); sg.instanceCount = SN;
    this.pu = { uO: { value: new THREE.Vector3() }, uT: this.ru.uT, uA: this.ru.uA, uCol: this.ru.uCol, uRoof: this.ru.uRoof, uRoofY: this.ru.uRoofY };
    this.splash = new THREE.Mesh(sg, new THREE.ShaderMaterial({
      uniforms: this.pu, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 k; uniform vec3 uO; uniform float uT,uA; varying vec2 vP; varying float vA, vAge; ${ROOF}
        void main(){ float t = uT*(1.6+k.z) + k.w*9., n = floor(t); vAge = fract(t);
          vec2 h = fract(k.xy + n*vec2(.6180339,.4142135)), q = mod(h*26. - uO.xz, 26.) - 13. + uO.xz; vP = vec2(position.x, position.y*2.-1.);
          float r = .02 + vAge*.095*(.6+k.z); vec3 p = vec3(q.x + vP.x*r, .035, q.y + vP.y*r);
          vA = step(k.w, uA) * (1.-vAge) * (1.-smoothstep(8., 13., length(q-uO.xz))) * dry(p); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform vec3 uCol; varying vec2 vP; varying float vA, vAge;
        void main(){ float d = length(vP), a = smoothstep(.55,.85,d)*(1.-smoothstep(.85,1.,d)) + (vAge<.18 ? 1.-smoothstep(0.,.5,d) : 0.); a *= vA*.34; if(a<.01)discard; gl_FragColor=vec4(uCol,a);
#include <colorspace_fragment>
}`,
    }));
    this.splash.frustumCulled = false; this.splash.renderOrder = 18; this.splash.visible = false;
    scene.add(this.splash);

    // Diamond dust (glittering ice crystals suspended in -20C..-38C air near camera)
    const DN = this.tier === 2 ? 950 : this.tier === 1 ? 520 : 220;
    const dp = new Float32Array(DN * 3), dk = new Float32Array(DN);
    for (let i = 0; i < DN; i++) {
      dp[i * 3] = Math.random(); dp[i * 3 + 1] = Math.random(); dp[i * 3 + 2] = Math.random(); dk[i] = Math.random();
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    dg.setAttribute('k', new THREE.BufferAttribute(dk, 1));
    this.du = { uO: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uW: { value: new THREE.Vector2() }, uCol: { value: C('#fff6e8') }, uPx: { value: 1 } };
    this.dust = new THREE.Points(dg, new THREE.ShaderMaterial({
      uniforms: this.du, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float k; uniform vec3 uO; uniform float uT,uA,uPx; uniform vec2 uW; varying float vA;
        void main(){ vec3 B=vec3(24.,9.,24.); vec3 q=position*B;
          q.y-=uT*(.10+k*.18); q.xz+=uW*uT*(.12+k*.10)+vec2(sin(uT*.7+k*51.),cos(uT*.5+k*37.))*.45;
          q=mod(q-uO,B)-B*.5+uO;
          vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; float z=max(.1,-v.z);
          float tw=pow(max(0.,sin(uT*(3.2+k*5.4)+k*97.)), 5.);
          gl_PointSize=clamp(uPx*(.024+k*.024)/z, 1.4, 8.5);
          vA=uA*tw*smoothstep(.6,2.0,z)*smoothstep(16.,5.,z); }`,
      fragmentShader: `uniform vec3 uCol; varying float vA;
        void main(){ vec2 p=gl_PointCoord-.5; float d=abs(p.x)+abs(p.y); float s=smoothstep(.45,.04,d);
          if(vA*s<.02)discard; gl_FragColor=vec4(uCol*1.9, vA*s);\n#include <colorspace_fragment>\n}`,
    }));
    this.dust.frustumCulled = false; this.dust.renderOrder = 21;
    scene.add(this.dust);

    // Blowing ground snow (drifting low spindrift gusts streaming across roads and prairie in wind)
    const BN = this.tier === 2 ? 750 : this.tier === 1 ? 420 : 180;
    const bp = new Float32Array(BN * 3), bk = new Float32Array(BN);
    for (let i = 0; i < BN; i++) {
      bp[i * 3] = Math.random(); bp[i * 3 + 1] = Math.random(); bp[i * 3 + 2] = Math.random(); bk[i] = Math.random();
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    bg.setAttribute('k', new THREE.BufferAttribute(bk, 1));
    this.bu = { uO: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uW: { value: new THREE.Vector2() }, uCol: { value: C('#dfe8f4') }, uPx: { value: 1 } };
    this.drift = new THREE.Points(bg, new THREE.ShaderMaterial({
      uniforms: this.bu, transparent: true, depthWrite: false,
      vertexShader: `attribute float k; uniform vec3 uO; uniform float uT,uA,uPx; uniform vec2 uW; varying float vA; varying float vAng;
        void main(){ vec3 B=vec3(54., 1.8, 54.); vec3 q=position*B;
          q.xz+=uW*uT*(1.2+k*1.4);
          q.x=mod(q.x-uO.x,B.x)-B.x*.5+uO.x;
          q.z=mod(q.z-uO.z,B.z)-B.z*.5+uO.z;
          q.y=.08+pow(k,1.4)*1.45+.14*sin(uT*2.2+q.x*.35+k*30.);
          float gust = .55+.45*sin(q.x*.09-q.z*.08+uT*1.6);
          vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; float z=max(.2,-v.z);
          gl_PointSize=clamp(uPx*(.62+k*.68)/z, 10., 140.);
          vA=uA*gust*smoothstep(1.2,4.5,z)*smoothstep(32.,14.,z)*(.28+k*.24);
          vAng=atan(uW.y,uW.x); }`,
      fragmentShader: `uniform vec3 uCol; varying float vA; varying float vAng;
        void main(){ vec2 p=gl_PointCoord-.5;
          float s=sin(vAng), c=cos(vAng); vec2 rp=vec2(p.x*c-p.y*s, (p.x*s+p.y*c)*3.6);
          float d=length(rp); float a=smoothstep(.5,.06,d)*vA*.85;
          if(a<.01)discard; gl_FragColor=vec4(uCol,a);\n#include <colorspace_fragment>\n}`,
    }));
    this.drift.frustumCulled = false; this.drift.renderOrder = 19;
    scene.add(this.drift);

    // Glowing ice-fog halos around streetlamps in freezing fog
    const hg = new THREE.InstancedBufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    hg.setIndex([0, 1, 2, 0, 2, 3]);
    const hIdx = new Float32Array(lampsN); for (let i = 0; i < lampsN; i++) hIdx[i] = i;
    hg.setAttribute('aIdx', new THREE.InstancedBufferAttribute(hIdx, 1));
    hg.instanceCount = lampsN;
    this.hu = { uLP: U.lampP, uLC: U.lampC, uLN: U.lampN, uA: { value: 0 }, uFog: { value: 0 }, uT: this.su.uT, uNight: { value: 0 } };
    this.lean = lean;
    this.iceHalo = new THREE.Mesh(hg, new THREE.ShaderMaterial({
      uniforms: this.hu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aIdx; uniform vec4 uLP[${lampsN}],uLC[${lampsN}]; uniform int uLN; uniform float uA,uFog,uNight; varying vec2 vP; varying vec3 vC;
        void main(){ int id = int(aIdx); vP = position.xy;
          // street lamps only: a signal head or a shop sign gets no cone of its own
          if(id >= uLN || max(uA, uNight) < .01 || (uA < .01 && abs(uLP[id].y - 6.2) > .05)){ gl_Position = vec4(2.,2.,2.,1.); vC = vec3(0.); return; }
          vec4 lp = uLP[id]; vec4 v = viewMatrix * vec4(lp.xyz, 1.); float z = -v.z;
          float R = 4.3; // the quad hangs below its lamp and ends at the ground
          v.xy += (position.xy - vec2(0., .42)) * R; gl_Position = projectionMatrix * v;
          vC = uLC[id].rgb * max(lp.w, .35) * smoothstep(1.5, 5., z) * exp(-z * uFog * .55); }`,
      fragmentShader: `uniform float uA,uNight; varying vec2 vP; varying vec3 vC;
        void main(){ vec2 q = vP - vec2(0., .42); float d = length(q);
          float edge = (1. - smoothstep(.75, 1., abs(vP.x))) * smoothstep(-1., -.62, vP.y) * (1. - smoothstep(.72, 1., vP.y));
          // a soft ball round the lamp and a faint cone of lit air under it
          float ball = exp(-d*d*7.) * .16 + exp(-d*d*40.) * .22;
          float w = .09 + max(0., -q.y) * .42, cone = (1. - smoothstep(w * .25, w, abs(q.x))) * smoothstep(.06, -.12, q.y) * exp(q.y * 1.25);
          float g = ball + cone * .085;
          g = g * uNight + uA * (exp(-d*d*5.5) * .45);
          if(g * edge < .002) discard;
          gl_FragColor = vec4(vC * g * edge, 1.);
#include <colorspace_fragment>
}`,
    }));
    this.iceHalo.frustumCulled = false; this.iceHalo.renderOrder = 19.6; this.iceHalo.visible = false;
    scene.add(this.iceHalo);

    this.wOff = new THREE.Vector2();
    U.uWind = { value: this.wOff };
    this.apply(0, new THREE.Vector3(), true);
  }

  setShadowSize(r) {
    const s = this.sun.shadow.camera;
    s.left = s.bottom = -r;
    s.right = s.top = r;
    s.updateProjectionMatrix();
    this.range = r;
  }

  set(kind, snap) {
    this.kind = kind;
    // a wet spell lasts two to four game hours (a game hour is a real minute)
    this.next = WEATHER[kind].rain ? 110 + Math.random() * 150 : 200 + Math.random() * 260;
    if (snap) { Object.assign(this.w, WEATHER[kind]); this.w.temp = this.tempOf(kind); this.damp = this.w.rain; this.envT = 0; this.snapPending = true; }
  }

  // Trigger a deterministic or procedural multi-stroke lightning flash aimed along (bx, by, bz).
  // Envelope adapted from Overclock.js clouds/lightning.js (MIT): first stroke strongest with side branches.
  setFlash(power = 1, bx = null, by = null, bz = null) {
    this.boltAge = 0;
    this.boltPower = Math.max(0, Math.min(1, power));
    this.boltStrokes = 2 + Math.floor(Math.random() * 3);
    this.boltSeed = 1 + Math.floor(Math.random() * 999);
    let t = 0;
    this.boltGaps = [0]; this.boltPeaks = [1];
    for (let j = 1; j < this.boltStrokes; j++) {
      t += 0.065 + Math.random() * 0.11;
      this.boltGaps.push(t);
      this.boltPeaks.push(0.55 + Math.random() * 0.42);
    }
    this.flash = this.boltPower;
    this.limb = this.boltPower;
    if (bx !== null && by !== null && bz !== null) this.u?.uBolt?.value.set(bx, by, bz).normalize();
    else this.u?.uBolt?.value.set((Math.random() - .5) * 1.4, .18 + Math.random() * .28, -1).normalize();
    if (this.u?.uBoltSeed) this.u.uBoltSeed.value = this.boltSeed;
  }

  // for testing: hold this weather until force() with nothing
  force(kind) {
    this.forced = !!kind;
    if (kind) { this.set(kind, true); this.next = Infinity; if (!this.w.rain) this.damp = 0; } else this.next = 0;
  }
  // decide whether it will rain today, and when
  plan(from = 6) {
    const s = SPELLS[this.season];
    this.spell = s && Math.random() < s[0] ? { at: from + Math.random() * Math.max(1, 21 - from), kind: s[1][Math.floor(Math.random() * s[1].length)] } : null;
  }
  get rainy() { return this.w.rain > .15; }

  // change season; snap skips the melt
  setSeason(id, snap) {
    if (id === this.season && !snap) return false;
    const old = this.season; this.season = id;
    if (old !== id || snap) { this.forced = false; this.set(SEASONS[id].wx[0], snap); this.plan(this.time); }
    if (snap) { this.dec = SEASONS[id].dec; SZ.sno.value = this.snoTo; this.damp = 0; this.tint(1); this.envT = 0; this.snapPending = true; }
    return old !== id;
  }
  tempOf(k) { return SEASONS[this.season].t?.[k] ?? WEATHER[k].temp; }
  get kinds() { return [...new Set(SEASONS[this.season].wx)]; }
  get snoTo() { return Math.max(SEASONS[this.season].sno, WEATHER[this.kind].dust); }
  tint(k) {
    const s = SEASONS[this.season]; SZ.gA.value.lerp(C(s.gA), k); SZ.gB.value.lerp(C(s.gB), k); SZ.lit.value = mix(SZ.lit.value, s.lit, k);
    SZ.lA.value.lerp(C(s.lA), k); SZ.lB.value.lerp(C(s.lB), k); tell(this.season, SZ.sno.value > .5);
  }

  get temp() { return Math.round(this.w.temp - 5 * (1 - this.day) + 2 * Math.sin(this.time)); }

  get windchill() {
    const v = 8 + this.w.wind * 45, t = this.temp; if (t > 9) return t > 24 ? t + 3 : t; const p = Math.pow(v, .16);
    return Math.round(13.12 + .6215 * t - 11.37 * p + .3965 * t * p);
  }

  update(dt, focus, cam, freeze = false) {
    this.cam = cam;
    if (!freeze) this.time = (this.time + dt / 60) % 24;
    const led = this.led && performance.now() - this.led < 15000; // a friend's game decides the weather for the room
    this.next -= dt;
    if (this.time < this.lastTime - 12) this.plan?.();
    this.lastTime = this.time;
    const sp = this.spell;
    if (sp && !led && !this.forced && this.time >= sp.at) { this.spell = null; this.set(sp.kind); }
    if (this.next < 0 && !led) {
      const wet = SPELLS[this.season];
      const o = SEASONS[this.season].wx.filter(k => k !== this.kind && !(wet && WEATHER[k].rain));
      this.set(o[Math.floor(Math.random() * o.length)]);
    }
    const t = WEATHER[this.kind], k = 1 - Math.exp(-dt * .12);
    for (const n of KEYS) this.w[n] = mix(this.w[n], n === 'temp' ? (this.tempOf ? this.tempOf(this.kind) : t[n]) : t[n], k);
    const s = SEASONS[this.season || 'winter'], to = this.snoTo ?? s.sno, q = SZ.sno.value; // a whole city of snow melts in about twelve seconds
    if (q !== to) SZ.sno.value = Math.abs(to - q) < .004 ? to : q + Math.sign(to - q) * Math.min(Math.abs(to - q), dt / 12);
    this.dec = mix(this.dec ?? s.dec, s.dec, k); this.tint?.(1 - Math.exp(-dt * .3)); SZ.time.value += dt * (.5 + this.w.wind * 1.6);
    this.damp = Math.max(sat(this.w.rain * 1.4), this.damp - dt / 70, SZ.sno.value > .02 && SZ.sno.value < .98 ? .6 : 0);
    if (this.w.rain > .8 && (this.boltT -= dt) < 0) {
      this.boltT = 5 + Math.random() * 14;
      this.setFlash(0.68 + Math.random() * 0.32);
      this.thunder?.(Math.random());
    }
    if (this.boltAge < 2.0) {
      this.boltAge += dt;
      let g = 0, l = 0;
      for (let j = 0; j < this.boltStrokes; j++) {
        const st = this.boltGaps[j] ?? 0;
        if (this.boltAge >= st) {
          const v = Math.exp((st - this.boltAge) / 0.095) * (this.boltPeaks[j] ?? 0.65);
          if (j === 0) l = v;
          if (v > g) g = v;
        }
      }
      this.flash = g * this.boltPower;
      this.limb = l * this.boltPower;
      if (this.flash < 0.004 && this.boltAge > (this.boltGaps[this.boltStrokes - 1] ?? 0) + 0.35) {
        this.flash = 0; this.limb = 0; this.boltAge = 99;
      }
    } else if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * (this.flash > .55 ? 7 : 1.7));
      this.limb = this.flash;
    }
    this.apply(dt, focus);
    if (cam) {
      if (dt > 0) { // how fast the camera moves: rain streaks lean into it, and a jump (a new place, a new view) does not count
        W.copy(cam.position).sub(this.camO ||= cam.position.clone()).divideScalar(Math.max(dt, 1 / 120)); this.camO.copy(cam.position); W.y = 0; const v = W.length(); if (!(v < 75)) W.setScalar(0); if (!Number.isFinite(this.camO.x)) this.camO = null; this.ru.uV.value.lerp(W, 1 - Math.exp(-dt * 9)); }
      this.su.uO.value.copy(cam.position); this.ru.uO.value.copy(cam.position);
      this.su.uPx.value = (this.r.inner || this.r.domElement.height) / Math.tan(cam.fov * Math.PI / 360) * .5;
      const px = this.su.uPx.value; this.ru.uPx1.value = 1 / px;
      this.du.uO.value.copy(cam.position); this.du.uPx.value = px;
      this.bu.uO.value.copy(focus); this.bu.uPx.value = px;
      // Hide outdoor particles if camera is indoors (far away near OX/OZ)
      const indoor = Math.abs(cam.position.x) > 9000 || !this.snow.visible;
      this.rainM.visible = this.splash.visible = !indoor && this.ru.uA.value > .02;
      this.pu.uO.value.copy(focus);
      let roof = null; for (const r of this.roofs) if (cam.position.x > r[0] - 8 && cam.position.x < r[2] + 8 && cam.position.z > r[1] - 8 && cam.position.z < r[3] + 8) { roof = r; break; }
      if (roof) { this.ru.uRoof.value.set(roof[0], roof[1], roof[2], roof[3]); this.ru.uRoofY.value = roof[4]; } else this.ru.uRoofY.value = -1;
      this.dust.visible = !indoor && this.du.uA.value > .02;
      this.drift.visible = !indoor && this.bu.uA.value > .02;
      this.iceHalo.visible = !indoor && Math.max(this.hu.uA.value, this.hu.uNight.value) > .02;
    }
  }

  apply(dt, focus, force) {
    const w = this.w, u = this.u;
    const { x, y, z, day, night, overcast, gold, twilight, lamps, sun, moon } = daylight(this.time, w.cloud, this.dec);
    // the noon sun is held lower than the real one: longer shadows, more shape on every wall
    const y0 = y > .34 ? .34 + (y - .34) * .52 : y, hs = Math.sqrt(Math.max(.01, 1 - y0 * y0)) / Math.max(.01, Math.hypot(x, z)), x0 = x * hs, z0 = z * hs;
    this.sunDir.set(x0, y0, z0);
    this.moonDir.set(-x * .5 + .3, .75, -z * .4 + .35).normalize();
    this.day = day;
    this.U.night.value = mix(lamps, 1, Math.max(ss(.0045, .008, w.fog) * .5, w.ice * .38));
    const sno = SZ.sno.value;
    this.U.snow.value = w.cover * sno;
    // water that a shower left behind: patches in the low spots that dry up within a few minutes
    this.left = Math.max(sat(w.rain * 1.5), (this.left || 0) - dt / 260); if (this.U.pool) this.U.pool.value = (1 - ss(0, .3, sno)) * ss(0, .45, this.left) * .92;
    this.U.wet.value = mix(sat(this.damp * .95), sat(.62 - w.cover * .92), sno);

    const isFall = this.season === 'fall' ? 1 : 0, isSpring = this.season === 'spring' ? 1 : 0;
    const hor = this.horizon.set('#2b3049').lerp(C('#b3c3d4'), day)
      .lerp(C('#efb27c'), gold * .74 * (1 - overcast * .8) * (1 - .55 * twilight)).lerp(C('#59678f'), twilight * .6 * (1 - .85 * w.rain))
      .lerp(C('#d8bf9b'), day * isFall * .24 * (1 - overcast))
      .lerp(C('#1c222b').lerp(C('#9ba8b8'), day), overcast * .92 * (1 - w.storm * .5))
      .lerp(C('#2a3444').lerp(C('#d6e1ee'), day), w.snowy * .85)
      .lerp(C('#243040').lerp(C('#c4d3e3'), day), w.ice * .85)
      .lerp(C('#2e1c13').lerp(C('#b57d4a'), day), w.haze * .88)
      .lerp(C('#26323c').lerp(C('#60707c'), day), w.rain * (1 - w.storm * .5) * .68)
      .lerp(C('#141e26').lerp(C('#4b5965'), day), w.storm * .88)
      .lerp(C('#a9c2e2'), this.flash * .18);

    const dull = day * (1 - gold * .6) * overcast * (1 - .85 * w.storm) * (1 - .45 * w.rain) * (1 - .5 * w.fall) * (1 - .7 * sno), wet = day * (1 - gold * .6) * Math.max(w.rain * .3, w.storm) * (1 - w.fall) * (1 - .7 * sno), fill = 1 + DULL.fill * dull + DULL.rain * wet, teal = w.storm * .85 * (1 - DULL.rainTone * wet); u.uPale.value = mix(1, DULL.sky, dull); hor.lerp(C('#c6cdd3'), dull * .7).lerp(C('#61707c'), DULL.rainTone * wet * w.storm * .22);
    MOOD.dusk.value = twilight * (1 - night) * (1 - overcast);
    u.uGold.value = gold;
    u.uDusk.value = twilight;
    u.uDark.value = night;
    u.uOvercast.value = overcast; u.uRain.value = w.rain; u.uHaze.value = w.haze;
    u.uIce.value = day * Math.max((1 - overcast) * ss(-28, -36, w.temp - 4), w.ice * .95);
    u.uCumulus.value = w.cumulus;
    u.uStratus.value = w.stratus;
    u.uStorm.value = w.storm;
    u.uTorn.value = w.torn;
    u.uCrisp.value = w.crisp;
    u.uAurora.value = night * (1 - overcast) * ss(.5, .9, sno) * (1 - w.snowy);
    u.uFlash.value = this.flash; u.uFogK.value = ss(.0014, .0058, w.fog);
    if (u.uLimb) u.uLimb.value = this.limb;
    if (u.uBoltSeed) u.uBoltSeed.value = this.boltSeed;

    // Integrate cloud drift so wind changes do not shift the whole sky at once.
    u.time.value += dt * (.8 + w.wind * .8);
    u.cloudCoverage.value = .22 + w.cloud * .74;
    u.cloudDensity.value = .32 + w.cloud * .36 + w.storm * .14;
    u.cloudElevation.value = mix(.56, .22, w.torn * .7 + w.storm * .4);
    u.mieCoefficient.value = .0028 + w.cloud * .0028 + w.haze * .012 + w.ice * .006 - isSpring * .0008 * (1 - overcast);
    this.scene.fog.color.copy(hor);
    // a little more air on a clear day, so the far end of a street stands back from the near one
    this.scene.fog.density = w.fog * this.fogMul * (1 + .75 * day * (1 - ss(.0006, .0012, w.fog)) + .28 * twilight + .14 * gold + isFall * .12 * (1 - overcast));
    this.mistK = mistNow(this.time, y, night, w, this.left);

    // low prairie sun: the light that reaches a wall or a snow bank late in the day is gold, and the shade stays blue
    const low = MOOD.gold.value = gold * (1 - overcast) * ss(.03, .13, y) * (1 - ss(.24, .36, y)); // gone by the time the sun touches the horizon: blue hour is blue
    const lunar = y < -.024;
    // (a touch higher than the true golden-hour sun, so some of it clears the roofs and reaches the snow)
    const dirY = lunar ? this.moonDir.y : mix(Math.max(.032, y0 + .06 * low), Math.max(.58, y0), overcast * (1 - w.storm * .6));
    const dir = lunar ? V.copy(this.moonDir) : V.set(x0, dirY, z0).normalize();
    if (lunar) this.sun.color.set('#9ec0ff');
    else this.sun.color.set('#ff7a34').lerp(C('#ffbe7c'), ss(.01, .24, y))
      .lerp(C('#ffe2be'), ss(.20, .50, y)).lerp(C('#fff5e8'), ss(.48, .85, y))
      .lerp(C('#dce6f2'), overcast * .90)
      .lerp(C('#7ca0a8'), w.storm * .75);
    this.groundEnvU.uSunCol.value.copy(this.sun.color);
    if (!lunar) this.sun.color.lerp(C('#ffa85c'), low * .38);
    if (w.haze > .01) this.sun.color.lerp(C('#ff621c'), w.haze * .72);
    const clouds = mix(1 - overcast * .82 - w.cloud * .10 * (.5 + .5 * Math.sin(u.time.value * .09)), .32, w.stratus * (1 - w.storm) * .72);
    // a clear day without snow: strong sun, deep shade. Winter keeps lower fill so low sun throws long blue shadows.
    const clear = this.clear = day * (1 - overcast) * (1 - .42 * sno) * (1 - w.rain) * ss(.04, .25, y);
    this.sun.intensity = mix(1, DULL.sun, dull) * (sun * (1.42 + 1.28 * clear) * (1 + .55 * low) + moon) * clouds + this.flash * 2.1;
    if (this.flash > 0.005) this.sun.color.lerp(C('#cfe3ff'), sat(this.flash * 0.85));
    this.sunVisibility = ss(-.01, .06, y) * clouds * (1 - w.cloud * .48);
    this.exposure = .91 + .23 * gold + .22 * twilight + .38 * night - .02 * overcast + .30 * w.storm * day - .04 * w.rain * day + .06 * clear; this.exposure *= 1 + DULL.open * dull + DULL.rainOpen * wet;

    const px = this.range * 2 / this.sun.shadow.mapSize.x * 4;
    const fx = Math.round(focus.x / px) * px;
    const fz = Math.round(focus.z / px) * px;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.set(fx + dir.x * 240, dir.y * 240, fz + dir.z * 240);
    this.cascade.follow(focus, this.cam, dir, lunar);

    // Cool skylight on the shaded side; deeper contrast under cars/awnings on cloudy & storm days.
    this.hemi.color.set('#6f8fd0').lerp(C('#bfcadb'), day).lerp(C('#849ed2'), twilight)
      .lerp(C('#7796e0'), low * .6)
      .lerp(C('#b8c8da'), overcast * .78).lerp(C('#5a7882'), teal);
    this.groundEnvU.uGr.value.set(SEASONS[this.season].bounce).multiplyScalar(.42);
    this.hemi.groundColor.set('#4c5774').lerp(C(SEASONS[this.season].bounce).multiplyScalar(mix(.58, .88, sno)), day)
      .lerp(C('#a2978b'), sno * clear * .62) // sunlit snow throws warm light back up
      .lerp(C('#3a424e'), overcast * .75)
      .lerp(C('#222e33'), teal)
      .lerp(C('#d8a070'), Math.max(gold, clear * .65) * .52 * (1 - sno * .7) * (1 - overcast)).multiplyScalar(.76);
    if (this.flash > 0.005) {
      this.hemi.color.lerp(C('#b3d0ff'), sat(this.flash * 0.85));
      this.hemi.groundColor.lerp(C('#4a6282'), sat(this.flash * 0.58));
    }
    this.hemi.intensity = fill * (.54 + .42 * day + .18 * overcast * day * (1 - w.rain * .6) + .12 * twilight - .22 * clear + .38 * night + .16 * w.storm * day - .04 * low) + this.flash * 2.6;

    this.wOff.set(1.2 + w.wind * 9, w.wind * 4);
    this.su.uW.value.copy(this.wOff);
    this.su.uT.value += dt;
    const lf = this.season === 'fall' ? w.leaf : 0, leaves = lf > w.fall; /* the weather kinds are shared by the seasons, flying leaves are not */ this.su.uLf.value = leaves ? 1 : 0;
    this.su.uA.value = leaves ? sat(lf * .95) : w.fall;
    this.ru.uW.value.copy(this.wOff); this.ru.uT.value += dt; this.ru.uA.value = w.rain;
    this.ru.uCol.value.set('#b8c6d4').multiplyScalar(mix(.12, .56, day) + this.flash * .8);
    this.su.uCol.value.set('#ffffff').lerp(this.sun.color, .18 * day * (1 - w.snowy)).multiplyScalar(mix(.48, 1, day));

    this.du.uW.value.copy(this.wOff);
    this.du.uT.value += dt;
    this.du.uA.value = Math.max(ss(-15, -28, this.temp), w.ice * .9) * (.35 + .65 * day);
    this.du.uCol.value.copy(this.sun.color).lerp(C('#fff8ed'), .65).multiplyScalar(mix(.45, 1.0, day));

    this.bu.uW.value.copy(this.wOff);
    this.bu.uT.value += dt;
    this.bu.uA.value = sat(Math.max((w.wind - .08) * 1.25, w.snowy * .75)) * sat(sno * 1.6 - .5);
    this.bu.uCol.value.copy(hor).lerp(C('#e8f1fb'), .58).multiplyScalar(mix(.35, 1.0, day));

    this.hu.uA.value = w.ice * (.85 + .35 * (1 - day));
    this.hu.uFog.value = this.scene.fog.density;
    this.hu.uNight.value = this.lean ? 0 : this.U.night.value;

    const bakeSnap = !!force || !!this.snapPending;
    this.snapPending = false;
    if (this.cloudBaker) this.cloudBaker.update(this.r, dt, this.sunDir, bakeSnap);

    this.envT -= dt;
    if (this.flash < 0.05 && ((!this.holdReflections && this.envT <= 0) || force || Math.abs(this.time - this.envHour) > .12)) {
      this.envT = mix(2.2, 1.0, Math.max(gold, twilight));
      this.envHour = this.time;
      const o = this.env;
      u.showSunDisc.value = 0;
      try {
        this.env = this.pm.fromScene(this.envScene, .014, .1, 200);
      } finally {
        u.showSunDisc.value = 1;
      }
      this.scene.environment = this.env.texture;
      if (o) o.dispose();
    }
    this.scene.environmentIntensity = mix(.72, .36 + .12 * overcast - .04 * this.clear, day) * fill;
  }
}

const V = new THREE.Vector3(), W = new THREE.Vector3();
