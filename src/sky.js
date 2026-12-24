// Prairie winter sky, physically-inspired scattering, volumetric clouds, weather and falling snow.
import { SZ, SEASONS, tell } from './season.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { daylight, smooth as ss } from './daylight.js';
import { LAMPS } from './lights.js';
import { createAtmosphere } from './atmosphere.js';

const mix = THREE.MathUtils.lerp;
const sat = x => Math.max(0, Math.min(1, x));

export const WEATHER = {
  clear: { gu: 'ચોખ્ખું આકાશ', en: 'Clear and cold', cloud: .22, fog: .00048, fall: 0, wind: .25, temp: -31, cover: .0, icon: 'sun' },
  flurries: { gu: 'હળવો બરફ', en: 'Flurries', cloud: .62, fog: .00105, fall: .35, wind: .3, temp: -17, cover: .15, icon: 'snow' },
  snow: { gu: 'બરફ પડે છે', en: 'Snow', cloud: .92, fog: .0023, fall: .8, wind: .45, temp: -14, cover: .5, icon: 'snow' },
  blizzard: { gu: 'બરફનું તોફાન', en: 'Blizzard', cloud: 1, fog: .0076, fall: 1, wind: 1, temp: -29, cover: .85, icon: 'storm' },
  icefog: { gu: 'બરફીલું ધુમ્મસ', en: 'Ice fog', cloud: .5, fog: .0054, fall: .08, wind: .05, temp: -38, cover: .1, icon: 'fog' },
  mild: { gu: 'ખુશનુમા તડકો', en: 'Mild and sunny', cloud: .28, fog: .0005, wind: .25, temp: 13, icon: 'sun' },
  sunny: { gu: 'તડકો', en: 'Sunny', cloud: .16, fog: .00042, wind: .15, temp: 26, icon: 'sun' },
  hot: { gu: 'કાળઝાળ ગરમી', en: 'Heat wave', cloud: .06, fog: .0006, wind: .1, temp: 35, icon: 'sun' },
  crisp: { gu: 'ઠંડો ચોખ્ખો દિવસ', en: 'Crisp and clear', cloud: .24, fog: .0005, wind: .25, temp: 9, leaf: .1, icon: 'sun' },
  windy: { gu: 'પવન અને પાંદડાં', en: 'Windy, leaves flying', cloud: .5, fog: .0006, wind: .85, temp: 6, leaf: .3, icon: 'wind' },
  cloudy: { gu: 'વાદળછાયું', en: 'Cloudy', cloud: .8, fog: .0008, wind: .3, temp: 14, leaf: .05, icon: 'cloud' },
  drizzle: { gu: 'ઝરમર વરસાદ', en: 'Drizzle', cloud: .86, fog: .0018, wind: .3, temp: 8, rain: .28, icon: 'rain' },
  rain: { gu: 'વરસાદ', en: 'Rain', cloud: .95, fog: .0026, wind: .5, temp: 12, rain: .62, icon: 'rain' },
  storm: { gu: 'ગાજવીજ સાથે વરસાદ', en: 'Thunderstorm', cloud: 1, fog: .0034, wind: .9, temp: 18, rain: 1, icon: 'storm' },
  mist: { gu: 'સવારનું ધુમ્મસ', en: 'Mist', cloud: .6, fog: .0058, wind: .05, temp: 5, icon: 'fog' },
  smoke: { gu: 'જંગલની આગનો ધુમાડો', en: 'Wildfire smoke', cloud: .42, fog: .0048, wind: .2, temp: 27, haze: 1, icon: 'fog' },
  firstsnow: { gu: 'પહેલો બરફ', en: 'First snow', cloud: .85, fog: .0016, fall: .45, wind: .25, temp: -3, dust: .44, icon: 'snow' },
};
const KEYS = ['cloud', 'fog', 'fall', 'wind', 'temp', 'cover', 'rain', 'leaf', 'haze', 'dust'];
for (const w of Object.values(WEATHER)) for (const k of KEYS) w[k] ??= 0;

const C = h => new THREE.Color(h);

// Rain comes in spells on some days of the warm seasons, not as a random slide on the weather wheel.
const SPELLS = { spring: [.32, ['rain', 'rain', 'storm']], summer: [.3, ['storm', 'storm', 'rain']], fall: [.35, ['drizzle', 'drizzle', 'rain']] };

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
    this.season = 'winter'; this.dec = SEASONS.winter.dec; this.damp = 0; this.flash = 0; this.boltT = 8;
    this.roofs = []; this.spell = null; this.forced = false; this.lastTime = startHour;

    this.moonDir = new THREE.Vector3();
    this.horizon = new THREE.Color();
    this.dome = createAtmosphere(this.sunDir, this.moonDir, this.horizon);
    this.u = this.dome.material.uniforms;
    this.u.cloudSpeed.value = .000017;
    this.u.cloudScale.value = .00042;
    this.u.sunSize.value = .86;
    this.u.rayleigh.value = 1.08;
    this.u.mieDirectionalG.value = .79;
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
          vec3 snowBounce = mix(uGr * 1.5, mix(vec3(.56, .62, .72), uHor * .88, .55), uSn) * (1. - .88 * uNight);
          vec3 roadBounce = vec3(.14, .15, .17) * (1. - .94 * uNight) + uNight * vec3(.13, .061, .021) * road;
          vec3 col = mix(roadBounce, snowBounce, road * .72);
          col = mix(col, uHor * .78, smoothstep(.45, 1., r));
          col += uSunCol * .08 * (1. - uNight);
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

    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, .5);
    scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0xffffff, .001);
    this.fogMul = 1;

    // Snowflakes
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
      vertexShader: `attribute float k; uniform vec3 uO; uniform float uT,uA,uPx,uLf; uniform vec2 uW; varying float vA,vK,vR;
        void main(){ vK=fract(k*61.7); vR=uT*(1.5+vK*4.)+k*40.; vec3 B=vec3(46.,26.,46.); vec3 q=position*B; q.y-=uT*(1.3+k*1.6); q.xz+=uW*uT*(.7+k*.6)+vec2(sin(uT*.9+k*40.),cos(uT*.7+k*60.))*.5; q=mod(q-uO,B)-B*.5+uO; vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; float z=-v.z; gl_PointSize=clamp(uPx*(.028+k*.035)*(1.+uLf*(1.6+vK*2.))/z,1.,26.+uLf*20.); vA=step(k,uA)*smoothstep(.4,2.,z)*(1.-smoothstep(12.,24.,z))*.85; }`,
      fragmentShader: `uniform vec3 uCol; uniform float uLf; varying float vA,vK,vR;
        void main(){ vec2 p=gl_PointCoord-.5; if(uLf>.5){ float a=vR; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; p.y*=1.9+1.4*sin(vR*.7); }
          float d=length(p); if(vA<.01||d>.5)discard;
          vec3 lc=mix(vec3(.62,.30,.05),vec3(.42,.09,.03),vK);
          gl_FragColor=vec4(uLf>.5?lc*uCol:uCol,vA*(uLf>.5?1.-smoothstep(.40,.47,d):1.-smoothstep(.12,.5,d)));
#include <colorspace_fragment>
}`,
    }));
    this.snow.frustumCulled = false;
    this.snow.renderOrder = 20;
    scene.add(this.snow);

    // Rain: ribbons in three depth layers (near, middle, far), slanted by the wind
    const RN = Math.round(N * 1.7), quad = () => { const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); return q; };
    const seeds = n => { const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return new THREE.InstancedBufferAttribute(a, 4); };
    const rg = quad(); rg.setAttribute('k', seeds(RN)); rg.instanceCount = RN;
    this.ru = { uO: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uW: { value: new THREE.Vector2() }, uV: { value: new THREE.Vector3() }, uLP: U.lampP, uLC: U.lampC, uLN: U.lampN, uNight: U.night, uHead: { value: new THREE.Vector4() }, uCol: { value: C('#c8d4e0') }, uRoof: { value: new THREE.Vector4(1, 1, 0, 0) }, uRoofY: { value: 0 }, uPx1: { value: .001 } };
    const ROOF = 'uniform vec4 uRoof; uniform float uRoofY; float dry(vec3 q){ return q.x>uRoof.x&&q.x<uRoof.z&&q.z>uRoof.y&&q.z<uRoof.w&&q.y<uRoofY?0.:1.; }';
    this.rainM = new THREE.Mesh(rg, new THREE.ShaderMaterial({
      uniforms: this.ru, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 k; uniform vec3 uO; uniform float uT,uA,uNight; uniform vec2 uW; uniform float uPx1; uniform vec3 uV; uniform vec4 uLP[${LAMPS}],uLC[${LAMPS}],uHead; uniform int uLN; varying float vA; varying float vX; varying vec3 vL; ${ROOF}
        void main(){ float L = k.w<.3 ? 0. : k.w<.72 ? 1. : 2.; vec3 B = L<.5 ? vec3(12.,9.,12.) : L<1.5 ? vec3(34.,17.,34.) : vec3(80.,28.,80.);
          vec3 v0 = vec3(uW.x*.62, -(12.+fract(k.w*37.)*5.), uW.y*.62); vec3 q = k.xyz*B + v0*uT; q = mod(q-uO, B) - B*.5 + uO;
          float len = L<.5 ? .022 : L<1.5 ? .034 : .055; vec3 rel = v0 - uV; vec3 p = q + rel*len*position.y; vec3 side = normalize(cross(rel, p-cameraPosition));
          float w0 = (L<.5 ? .0011 : L<1.5 ? .0042 : .013)/(1.+length(uV)*.03), dz = distance(p, cameraPosition), w1 = max(w0, dz*uPx1*.62); p += side*position.x*w1;
          // by night a drop only shows where a lamp or the headlights catch it
          vL = vec3(0.); if(uNight>.04){ for(int i=0;i<uLN;i++){ vec3 d = uLP[i].xyz-q; float r2 = dot(d,d); if(r2<420.) vL += uLC[i].rgb*uLP[i].w*step(-.4,d.y)*9./(6.+r2); }
            if(uHead.w>.1){ vec2 h = q.xz-uHead.xy; vec2 f = vec2(sin(uHead.z),cos(uHead.z)); float w = dot(h,f), b = abs(h.x*f.y-h.y*f.x); vL += vec3(1.,.93,.8)*uHead.w*smoothstep(1.,3.,w)*(1.-smoothstep(.4*w,.4*w+1.,b))*smoothstep(3.2,1.,q.y)*2.2/(1.+w*.12); } vL *= uNight; }
          vec4 v = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; float z = -v.z, far = L<.5 ? 6. : L<1.5 ? 17. : 40.;
          vA = step(fract(k.w*91.3), uA) * smoothstep(.6, 1.8, z) * (1.-smoothstep(far*.6, far, z)) * (L<.5 ? .30 : L<1.5 ? .42 : .40)*sqrt(w0/w1) * (1.-position.y*.8) * (1. + min(1.2, dot(vL,vec3(.4)))) * dry(q); vX = position.x; }`,
      fragmentShader: `uniform vec3 uCol; varying float vA; varying float vX; varying vec3 vL;
        void main(){ float a = vA*(1.-vX*vX); if(a<.01)discard; gl_FragColor=vec4(uCol+vL,a);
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

    // Diamond dust (glittering ice crystals suspended in -30C air near camera)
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
          float tw=pow(max(0.,sin(uT*(3.2+k*5.4)+k*97.)), 8.);
          gl_PointSize=clamp(uPx*(.018+k*.018)/z, 1., 6.5);
          vA=uA*tw*smoothstep(.8,2.2,z)*smoothstep(14.,5.,z); }`,
      fragmentShader: `uniform vec3 uCol; varying float vA;
        void main(){ vec2 p=gl_PointCoord-.5; float d=abs(p.x)+abs(p.y); float s=smoothstep(.45,.05,d);
          if(vA*s<.02)discard; gl_FragColor=vec4(uCol*1.6, vA*s);\n#include <colorspace_fragment>\n}`,
    }));
    this.dust.frustumCulled = false; this.dust.renderOrder = 21;
    scene.add(this.dust);

    // Blowing ground snow (drifting low spindrift streaming across roads and prairie in wind)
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
        void main(){ vec3 B=vec3(56., 1.8, 56.); vec3 q=position*B;
          q.xz+=uW*uT*(1.1+k*1.25);
          q.x=mod(q.x-uO.x,B.x)-B.x*.5+uO.x;
          q.z=mod(q.z-uO.z,B.z)-B.z*.5+uO.z;
          q.y=.08+pow(k,1.4)*1.35+.12*sin(uT*2.2+q.x*.35+k*30.);
          vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; float z=max(.2,-v.z);
          gl_PointSize=clamp(uPx*(.38+k*.45)/z, 6., 96.);
          vA=uA*smoothstep(1.5,5.,z)*smoothstep(29.,13.,z)*(.22+k*.18);
          vAng=atan(uW.y,uW.x); }`,
      fragmentShader: `uniform vec3 uCol; varying float vA; varying float vAng;
        void main(){ vec2 p=gl_PointCoord-.5;
          float s=sin(vAng), c=cos(vAng); vec2 rp=vec2(p.x*c-p.y*s, (p.x*s+p.y*c)*4.2);
          float d=length(rp); float a=smoothstep(.5,.08,d)*vA*.72;
          if(a<.01)discard; gl_FragColor=vec4(uCol,a);\n#include <colorspace_fragment>\n}`,
    }));
    this.drift.frustumCulled = false; this.drift.renderOrder = 19;
    scene.add(this.drift);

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
    // a wet spell lasts one to three game hours (a game hour is a real minute)
    this.next = WEATHER[kind].rain ? 60 + Math.random() * 120 : 200 + Math.random() * 260;
    if (snap) { Object.assign(this.w, WEATHER[kind]); this.w.temp = this.tempOf(kind); this.damp = this.w.rain; this.envT = 0; }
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
    if (snap) { this.dec = SEASONS[id].dec; SZ.sno.value = this.snoTo; this.damp = 0; this.tint(1); this.envT = 0; }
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
    if (!freeze) this.time = (this.time + dt / 60) % 24;
    this.next -= dt;
    if (this.time < this.lastTime - 12) this.plan();
    this.lastTime = this.time;
    const sp = this.spell;
    if (sp && !this.forced && this.time >= sp.at) { this.spell = null; this.set(sp.kind); }
    if (this.next < 0) {
      const wet = SPELLS[this.season];
      const o = SEASONS[this.season].wx.filter(k => k !== this.kind && !(wet && WEATHER[k].rain));
      this.set(o[Math.floor(Math.random() * o.length)]);
    }
    const t = WEATHER[this.kind], k = 1 - Math.exp(-dt * .12);
    for (const n of KEYS) this.w[n] = mix(this.w[n], n === 'temp' ? this.tempOf(this.kind) : t[n], k);
    const s = SEASONS[this.season], to = this.snoTo, q = SZ.sno.value; // a whole city of snow melts in about twelve seconds
    if (q !== to) SZ.sno.value = Math.abs(to - q) < .004 ? to : q + Math.sign(to - q) * Math.min(Math.abs(to - q), dt / 12);
    this.dec = mix(this.dec, s.dec, k); this.tint(1 - Math.exp(-dt * .3)); SZ.time.value += dt * (.5 + this.w.wind * 1.6);
    this.damp = Math.max(sat(this.w.rain * 1.4), this.damp - dt / 70, SZ.sno.value > .02 && SZ.sno.value < .98 ? .6 : 0);
    if (this.w.rain > .8 && (this.boltT -= dt) < 0) { this.boltT = 5 + Math.random() * 14; this.flash = 1; this.thunder?.(Math.random()); }
    this.flash = Math.max(0, this.flash - dt * (this.flash > .55 ? 7 : 1.7));
    this.apply(dt, focus);
    if (cam) {
      if (dt > 0) { // how fast the camera moves: rain streaks lean into it, and a jump (a new place, a new view) does not count
        W.copy(cam.position).sub(this.camO ||= cam.position.clone()).divideScalar(Math.max(dt, 1 / 120)); this.camO.copy(cam.position); W.y = 0; const v = W.length(); if (!(v < 75)) W.setScalar(0); if (!Number.isFinite(this.camO.x)) this.camO = null; this.ru.uV.value.lerp(W, 1 - Math.exp(-dt * 9)); }
      this.su.uO.value.copy(cam.position); this.ru.uO.value.copy(cam.position);
      this.su.uPx.value = this.r.domElement.height / Math.tan(cam.fov * Math.PI / 360) * .5;
      const px = this.su.uPx.value; this.ru.uPx1.value = 1 / px;
      this.du.uO.value.copy(cam.position); this.du.uPx.value = px;
      this.bu.uO.value.copy(focus); this.bu.uPx.value = px;
      // Hide ground drift & diamond dust if camera is indoors (far away near OX/OZ)
      const indoor = Math.abs(cam.position.x) > 9000 || !this.snow.visible;
      this.rainM.visible = this.splash.visible = !indoor && this.ru.uA.value > .02;
      this.pu.uO.value.copy(focus);
      // the roof the camera is under, if any, keeps its patch dry
      let roof = null; for (const r of this.roofs) if (cam.position.x > r[0] - 8 && cam.position.x < r[2] + 8 && cam.position.z > r[1] - 8 && cam.position.z < r[3] + 8) { roof = r; break; }
      if (roof) { this.ru.uRoof.value.set(roof[0], roof[1], roof[2], roof[3]); this.ru.uRoofY.value = roof[4]; } else this.ru.uRoofY.value = -1;
      const under = roof && cam.position.y < roof[4] && cam.position.x > roof[0] && cam.position.x < roof[2] && cam.position.z > roof[1] && cam.position.z < roof[3];

      this.dust.visible = !indoor && this.du.uA.value > .02;
      this.drift.visible = !indoor && this.bu.uA.value > .02;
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
    this.U.night.value = mix(lamps, 1, ss(.0045, .008, w.fog) * .5);
    const sno = SZ.sno.value;
    this.U.snow.value = w.cover * sno;
    // water that a shower left behind: patches in the low spots that dry up within a few minutes
    this.left = Math.max(sat(w.rain * 1.5), (this.left || 0) - dt / 260); if (this.U.pool) this.U.pool.value = (1 - ss(0, .3, sno)) * ss(0, .45, this.left) * .92;
    this.U.wet.value = mix(sat(this.damp * .95), sat(.62 - w.cover * .92), sno);

    const hor = this.horizon.set('#20304b').lerp(C('#bfdcf6'), day)
      .lerp(C('#f7a065'), gold * .78).lerp(C('#a76978'), twilight * .56 * (1 - .9 * w.rain))
      .lerp(C('#262d3b').lerp(C('#c3cdd6'), day), overcast * .93)
      .lerp(C('#3a2a22').lerp(C('#d9ab78'), day), w.haze * .8).lerp(C('#66737f').multiplyScalar(.12 + .88 * day), w.rain * .62).lerp(C('#dfe6ff'), this.flash * .35);
    u.uGold.value = gold;
    u.uDusk.value = twilight;
    u.uDark.value = night;
    u.uOvercast.value = overcast; u.uRain.value = w.rain;
    u.uIce.value = day * (1 - overcast) * ss(-28, -36, w.temp - 4);
    // Integrate cloud drift so wind changes do not shift the whole sky at once.
    u.time.value += dt * (.8 + w.wind * .8);
    u.cloudCoverage.value = .355 + w.cloud * .615;
    u.cloudDensity.value = .32 + w.cloud * .33;
    u.mieCoefficient.value = .0035 + w.cloud * .003;
    this.scene.fog.color.copy(hor);
    this.scene.fog.density = w.fog * this.fogMul * (1 + .32 * twilight + .14 * gold);

    const lunar = y < -.024;
    const dir = lunar ? V.copy(this.moonDir) : V.set(x0, Math.max(.032, y0), z0).normalize();
    if (lunar) this.sun.color.set('#a6c2ff');
    else this.sun.color.set('#ff7a34').lerp(C('#ffbd7a'), ss(.01, .24, y))
      .lerp(C('#ffd9ab'), ss(.20, .50, y)).lerp(C('#ffeed6'), ss(.48, .85, y)).lerp(C('#eef4ff'), overcast * .66);
    this.groundEnvU.uSunCol.value.copy(this.sun.color);
    if (w.haze > .01) this.sun.color.lerp(C('#ff8a3c'), w.haze * .5);
    const clouds = 1 - overcast * .86 - w.cloud * .11 * (.5 + .5 * Math.sin(u.time.value * .09));
    // a clear day without snow: strong sun, deep shade. Snow throws light back everywhere, so winter stays soft.
    const clear = this.clear = day * (1 - overcast) * (1 - .75 * sno) * (1 - w.rain) * ss(.04, .25, y);
    this.sun.intensity = (sun * (1.36 + 1.25 * clear) + moon) * clouds;
    this.sunVisibility = ss(-.01, .06, y) * clouds * (1 - w.cloud * .48);
    this.exposure = .92 + .21 * gold + .28 * twilight + .33 * night + .15 * overcast - .24 * w.rain * day + .06 * clear;

    const px = this.range * 2 / this.sun.shadow.mapSize.x * 4;
    const fx = Math.round(focus.x / px) * px;
    const fz = Math.round(focus.z / px) * px;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.set(fx + dir.x * 240, dir.y * 240, fz + dir.z * 240);

    // Cool skylight on the shaded side and warm snow bounce on downward-facing surfaces.
    this.hemi.color.set('#7b94c5').lerp(C('#b6d5ff'), day).lerp(C('#879ecf'), twilight)
      .lerp(C('#d9e5f5'), overcast * .65);
    this.groundEnvU.uGr.value.set(SEASONS[this.season].bounce).multiplyScalar(.42);
    this.hemi.groundColor.set('#555f7c').lerp(C(SEASONS[this.season].bounce).multiplyScalar(mix(.62, 1, sno)), day)
      .lerp(C('#e0a878'), Math.max(gold, clear * .75) * .6).multiplyScalar(.80);
    this.hemi.intensity = .57 + .52 * day + .65 * overcast * day * (1 - w.rain * .55) + .12 * twilight - .40 * clear + this.flash * 2.2;

    this.wOff.set(1.2 + w.wind * 9, w.wind * 4);
    this.su.uW.value.copy(this.wOff);
    this.su.uT.value += dt;
    const leaves = w.leaf > w.fall; this.su.uLf.value = leaves ? 1 : 0;
    this.su.uA.value = leaves ? w.leaf * .3 : w.fall;
    this.ru.uW.value.copy(this.wOff); this.ru.uT.value += dt; this.ru.uA.value = w.rain; this.ru.uCol.value.set('#c4d0de').multiplyScalar(mix(.17, 1, day) + this.flash);
    this.su.uCol.value.set('#ffffff').lerp(this.sun.color, .22 * day).multiplyScalar(mix(.52, 1, day));

    this.du.uW.value.copy(this.wOff);
    this.du.uT.value += dt;
    this.du.uA.value = ss(-15, -28, this.temp) * (.35 + .65 * day);
    this.du.uCol.value.copy(this.sun.color).lerp(C('#fff8ed'), .65).multiplyScalar(mix(.45, 1.0, day));

    this.bu.uW.value.copy(this.wOff);
    this.bu.uT.value += dt;
    this.bu.uA.value = sat((w.wind - .10) * 1.15) * sat(sno * 1.6 - .6);
    this.bu.uCol.value.copy(hor).lerp(C('#ffffff'), .52).multiplyScalar(mix(.35, 1.0, day));

    this.envT -= dt;
    if (this.envT <= 0 || force || Math.abs(this.time - this.envHour) > .12) {
      this.envT = mix(2.8, 1.2, Math.max(gold, twilight));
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
    this.scene.environmentIntensity = mix(.75, .33 + .15 * overcast - .03 * this.clear, day);
  }
}

const V = new THREE.Vector3(), W = new THREE.Vector3();
