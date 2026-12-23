// Prairie winter sky, physically-inspired scattering, volumetric clouds, weather and falling snow.
import { SZ, SEASONS, tell } from './season.js';
import * as THREE from 'three';
import { daylight, smooth as ss } from './daylight.js';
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
  rain: { gu: 'વરસાદ', en: 'Rain', cloud: .95, fog: .0021, wind: .35, temp: 12, rain: .6, icon: 'rain' },
  storm: { gu: 'ગાજવીજ સાથે વરસાદ', en: 'Thunderstorm', cloud: 1, fog: .0032, wind: .8, temp: 18, rain: 1, icon: 'storm' },
  mist: { gu: 'સવારનું ધુમ્મસ', en: 'Mist', cloud: .6, fog: .0058, wind: .05, temp: 5, icon: 'fog' },
  smoke: { gu: 'જંગલની આગનો ધુમાડો', en: 'Wildfire smoke', cloud: .42, fog: .0048, wind: .2, temp: 27, haze: 1, icon: 'fog' },
  firstsnow: { gu: 'પહેલો બરફ', en: 'First snow', cloud: .85, fog: .0016, fall: .45, wind: .25, temp: -3, dust: .44, icon: 'snow' },
};
const KEYS = ['cloud', 'fog', 'fall', 'wind', 'temp', 'cover', 'rain', 'leaf', 'haze', 'dust'];
for (const w of Object.values(WEATHER)) for (const k of KEYS) w[k] ??= 0;

const C = h => new THREE.Color(h);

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

    this.moonDir = new THREE.Vector3();
    this.horizon = new THREE.Color();
    this.dome = createAtmosphere(this.sunDir, this.moonDir, this.horizon);
    this.u = this.dome.material.uniforms;
    this.u.cloudSpeed.value = .000017;
    this.u.cloudScale.value = .00095;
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

    // Rain: short streaks that wrap around the camera
    const RN = Math.round(N * .8), rp = new Float32Array(RN * 6), rk = new Float32Array(RN * 4);
    for (let i = 0; i < RN; i++) {
      const x = Math.random(), y = Math.random(), z = Math.random(), k2 = Math.random();
      for (const e of [0, 1]) { rp.set([x, y, z], i * 6 + e * 3); rk.set([k2, e], i * 4 + e * 2); }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('k', new THREE.BufferAttribute(rk, 2));
    this.ru = { uO: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uW: { value: new THREE.Vector2() }, uCol: { value: C('#c8d4e0') } };
    this.rainM = new THREE.LineSegments(rg, new THREE.ShaderMaterial({
      uniforms: this.ru, transparent: true, depthWrite: false,
      vertexShader: `attribute vec2 k; uniform vec3 uO; uniform float uT,uA; uniform vec2 uW; varying float vA;
        void main(){ vec3 B=vec3(34.,17.,34.), v0=vec3(uW.x*.55,-(13.+k.x*5.),uW.y*.55); vec3 q=position*B+v0*uT; q=mod(q-uO,B)-B*.5+uO;
          q+=v0*k.y*.045; vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; float z=-v.z;
          vA=step(k.x,uA)*smoothstep(.6,2.5,z)*(1.-smoothstep(9.,17.,z))*(.5-.32*k.y); }`,
      fragmentShader: `uniform vec3 uCol; varying float vA;
        void main(){ if(vA<.01)discard; gl_FragColor=vec4(uCol,vA);
#include <colorspace_fragment>
}`,
    }));
    this.rainM.frustumCulled = false; this.rainM.renderOrder = 20; this.rainM.visible = false;
    scene.add(this.rainM);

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
    this.next = 200 + Math.random() * 260;
    if (snap) { Object.assign(this.w, WEATHER[kind]); this.w.temp = this.tempOf(kind); this.damp = this.w.rain; this.envT = 0; }
  }

  // change season; snap skips the melt
  setSeason(id, snap) {
    if (id === this.season && !snap) return false;
    const old = this.season; this.season = id;
    if (old !== id || snap) { this.set(SEASONS[id].wx[0], snap); }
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
    if (this.next < 0) {
      const o = SEASONS[this.season].wx.filter(k => k !== this.kind);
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
      this.su.uO.value.copy(cam.position); this.ru.uO.value.copy(cam.position);
      this.su.uPx.value = this.r.domElement.height / Math.tan(cam.fov * Math.PI / 360) * .5;
      const px = this.su.uPx.value;
      this.du.uO.value.copy(cam.position); this.du.uPx.value = px;
      this.bu.uO.value.copy(focus); this.bu.uPx.value = px;
      // Hide ground drift & diamond dust if camera is indoors (far away near OX/OZ)
      const indoor = Math.abs(cam.position.x) > 9000 || !this.snow.visible;
      this.rainM.visible = !indoor && this.ru.uA.value > .02;
      this.dust.visible = !indoor && this.du.uA.value > .02;
      this.drift.visible = !indoor && this.bu.uA.value > .02;
    }
  }

  apply(dt, focus, force) {
    const w = this.w, u = this.u;
    const { x, y, z, day, night, overcast, gold, twilight, lamps, sun, moon } = daylight(this.time, w.cloud, this.dec);
    this.sunDir.set(x, y, z);
    this.moonDir.set(-x * .5 + .3, .75, -z * .4 + .35).normalize();
    this.day = day;
    this.U.night.value = mix(lamps, 1, ss(.0045, .008, w.fog) * .5);
    const sno = SZ.sno.value;
    this.U.snow.value = w.cover * sno;
    this.U.wet.value = mix(sat(this.damp * .95), sat(.62 - w.cover * .92), sno);

    const hor = this.horizon.set('#20304b').lerp(C('#bfdcf6'), day)
      .lerp(C('#f7a065'), gold * .78).lerp(C('#a76978'), twilight * .56)
      .lerp(C('#3c4355').lerp(C('#c3cdd6'), day), overcast * .93)
      .lerp(C('#3a2a22').lerp(C('#d9ab78'), day), w.haze * .8).lerp(C('#dfe6ff'), this.flash * .35);
    u.uGold.value = gold;
    u.uDusk.value = twilight;
    u.uDark.value = night;
    u.uOvercast.value = overcast;
    u.uIce.value = day * (1 - overcast) * ss(-28, -36, w.temp - 4);
    // Integrate cloud drift so wind changes do not shift the whole sky at once.
    u.time.value += dt * (.8 + w.wind * .8);
    u.cloudCoverage.value = .32 + w.cloud * .65;
    u.cloudDensity.value = .32 + w.cloud * .33;
    u.mieCoefficient.value = .0035 + w.cloud * .003;
    this.scene.fog.color.copy(hor);
    this.scene.fog.density = w.fog * this.fogMul * (1 + .32 * twilight + .14 * gold);

    const lunar = y < -.024;
    const dir = lunar ? V.copy(this.moonDir) : V.set(x, Math.max(.032, y), z).normalize();
    if (lunar) this.sun.color.set('#a6c2ff');
    else this.sun.color.set('#ff803b').lerp(C('#ffd199'), ss(.01, .22, y))
      .lerp(C('#fff6e9'), ss(.18, .41, y)).lerp(C('#eef4ff'), overcast * .66);
    this.groundEnvU.uSunCol.value.copy(this.sun.color);
    if (w.haze > .01) this.sun.color.lerp(C('#ff8a3c'), w.haze * .5);
    const clouds = 1 - overcast * .86 - w.cloud * .11 * (.5 + .5 * Math.sin(u.time.value * .09));
    this.sun.intensity = (sun * 1.16 + moon) * clouds;
    this.sunVisibility = ss(-.01, .06, y) * clouds * (1 - w.cloud * .48);
    this.exposure = .92 + .21 * gold + .28 * twilight + .33 * night + .15 * overcast;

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
      .lerp(C('#ffceab'), gold * .55).multiplyScalar(.77);
    this.hemi.intensity = .57 + .52 * day + .65 * overcast * day + .12 * twilight + this.flash * 2.2;

    this.wOff.set(1.2 + w.wind * 9, w.wind * 4);
    this.su.uW.value.copy(this.wOff);
    this.su.uT.value += dt;
    const leaves = w.leaf > w.fall; this.su.uLf.value = leaves ? 1 : 0;
    this.su.uA.value = leaves ? w.leaf * .3 : w.fall;
    this.ru.uW.value.copy(this.wOff); this.ru.uT.value += dt; this.ru.uA.value = w.rain; this.ru.uCol.value.set('#c4d0de').multiplyScalar(mix(.3, 1, day));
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
    this.scene.environmentIntensity = mix(.75, .33 + .15 * overcast, day);
  }
}

const V = new THREE.Vector3();
