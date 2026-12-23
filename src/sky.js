// Prairie winter sky, physically-inspired scattering, volumetric clouds, weather and falling snow.
import * as THREE from 'three';

const mix = THREE.MathUtils.lerp;
const sat = x => Math.max(0, Math.min(1, x));
const ss = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export const WEATHER = {
  clear: { gu: 'ચોખ્ખું આકાશ', en: 'Clear and cold', cloud: .22, fog: .00048, fall: 0, wind: .25, temp: -31, cover: .0, icon: 'sun' },
  flurries: { gu: 'હળવો બરફ', en: 'Flurries', cloud: .62, fog: .00105, fall: .35, wind: .3, temp: -17, cover: .15, icon: 'snow' },
  snow: { gu: 'બરફ પડે છે', en: 'Snow', cloud: .92, fog: .0023, fall: .8, wind: .45, temp: -14, cover: .5, icon: 'snow' },
  blizzard: { gu: 'બરફનું તોફાન', en: 'Blizzard', cloud: 1, fog: .0076, fall: 1, wind: 1, temp: -29, cover: .85, icon: 'storm' },
  icefog: { gu: 'બરફીલું ધુમ્મસ', en: 'Ice fog', cloud: .5, fog: .0054, fall: .08, wind: .05, temp: -38, cover: .1, icon: 'fog' },
};

const C = h => new THREE.Color(h);

export class Sky {
  constructor(scene, renderer, U, q) {
    this.scene = scene;
    this.r = renderer;
    this.U = U;
    this.time = 10.2;
    this.w = { ...WEATHER.clear };
    this.kind = 'clear';
    this.next = 240;
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this.day = 1;

    this.u = {
      uSun: { value: this.sunDir },
      uTop: { value: C('#1a5bb8') },
      uMid: { value: C('#5c96d8') },
      uHor: { value: C('#cfe2f0') },
      uGlow: { value: C('#ffd9a0') },
      uCloud: { value: .2 },
      uNight: { value: 0 },
      uGold: { value: 0 },
      uT: { value: 0 },
      uAur: { value: 0 },
      uDog: { value: 0 },
    };

    const m = new THREE.ShaderMaterial({
      uniforms: this.u,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: true,
      vertexShader: 'varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww;}',
      fragmentShader: `
        varying vec3 vD;
        uniform vec3 uSun, uTop, uMid, uHor, uGlow;
        uniform float uCloud, uNight, uGold, uT, uAur, uDog;

        float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float n(vec2 p){
          vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);
        }
        float fb(vec2 p){
          float a=.5, v=0.;
          mat2 rot = mat2(.80,.60,-.60,.80);
          for(int i=0;i<6;i++){ v+=a*n(p); p=rot*p*2.04+vec2(7.1,3.7); a*=.5; }
          return v;
        }
        float hg(float c, float g){
          float g2 = g*g;
          return (1.-g2)/(4.*3.14159*pow(max(1.+g2-2.*g*c, .001), 1.5));
        }

        void main(){
          vec3 d = normalize(vD);
          float y = max(d.y, 0.);
          float sd = dot(d, uSun);

          // Physically-inspired Rayleigh gradient + ozone/horizon optical depth
          float air = pow(1. - y, 2.35);
          vec3 sky = mix(uMid, uTop, smoothstep(.08, .72, y));
          sky = mix(sky, uHor, air * .88 + exp(-y * 14.) * .22);

          // Mie forward scattering corona + wide golden/arctic aureole
          float mieWide = hg(sd, .32) * 1.6;
          float mieTight = hg(sd, .82) * 0.42;
          float horBoost = 1. + exp(-y * 6.) * (1.1 + uGold * 1.4);
          vec3 scatterCol = mix(uGlow, vec3(1., .64, .34), uGold * .65);
          sky += scatterCol * (mieWide * .28 + mieTight * .48) * horBoost * (1. - uNight * .92) * (1. - uCloud * .55);

          // Crisp solar disc with limb darkening
          float ang = acos(clamp(sd, -1., 1.));
          float disk = smoothstep(.0145, .0110, ang);
          float limb = mix(.72, 1.15, smoothstep(.012, .002, ang));
          vec3 sunCol = mix(vec3(1., .92, .76), vec3(1., .62, .28), uGold * .7);
          sky += sunCol * disk * limb * 20. * (1. - uCloud * .84) * step(-.035, uSun.y);

          // Moon disc & cool lunar aureole at night
          vec3 moonDir = normalize(vec3(-uSun.x * .5 + .3, .75, -uSun.z * .4 + .35));
          float msd = dot(d, moonDir);
          float mAng = acos(clamp(msd, -1., 1.));
          float mDisk = smoothstep(.012, .0095, mAng);
          sky += uNight * (1. - uCloud * .82) * (vec3(.78, .86, 1.) * mDisk * 3.8 + vec3(.32, .45, .75) * pow(max(msd, 0.), 24.) * .42);

          // 22-degree arctic ice-crystal halo & spectral parhelia (sun dogs)
          float halo = exp(-pow((ang - .384) / .013, 2.));
          float side = pow(max(0., 1. - abs(d.y - uSun.y) * 6.5), 3.);
          vec3 iceSpec = mix(vec3(1., .68, .44), vec3(.75, .88, 1.), smoothstep(.368, .398, ang));
          sky += uDog * (iceSpec * halo * .09 + vec3(1., .76, .48) * halo * side * .52);

          if(d.y > -.02){
            float cy = max(d.y, .025);
            vec2 q = d.xz / (cy + .15);

            // Stars & northern aurora borealis
            if(uNight > .03){
              vec2 g = d.xz / (cy + 1.) * 360.;
              vec2 id = floor(g);
              float s = h(id);
              float tw = .65 + .35 * sin(uT * 2.2 + s * 95.);
              float starMask = uNight * (1. - uCloud * .92) * smoothstep(.02, .22, d.y);
              vec3 starCol = mix(vec3(.82, .90, 1.), vec3(1., .92, .78), fract(s * 31.7));
              sky += starMask * step(.986, s) * smoothstep(.32, .0, length(fract(g) - .5)) * tw * (.14 + pow((s - .986) * 72., 3.5)) * 1.65 * starCol;

              if(uAur > .01){
                float az = atan(d.x, -d.z);
                float a = 0.;
                for(int i=0;i<3;i++){
                  float fi = float(i);
                  float base = .16 + .10 * fi + .09 * sin(az * 2.3 + uT * .05 + fi * 2.) + .12 * (fb(vec2(az * 2.4 + fi * 4., uT * .03)) - .5);
                  float rays = .45 + .8 * n(vec2(az * 36. + uT * .5, fi * 9. + uT * .1));
                  float v = d.y - base;
                  a += smoothstep(-.014, .022, v) * exp(-max(v, 0.) * (6.2 + fi * 2.)) * rays;
                }
                float k = smoothstep(1.9, .35, abs(az));
                sky += uAur * uNight * k * a * mix(vec3(.10, .95, .48), vec3(.58, .22, .88), smoothstep(.20, .62, d.y)) * .68 * (1. - uCloud * .7);
              }
            }

            // High-altitude wispy cirrus veil
            vec2 cq = q * 0.68 + vec2(uT * .0035, -uT * .0018);
            float cir = fb(cq * vec2(1.4, 2.8) + fb(cq * 2.2) * .45);
            float cirMask = smoothstep(.54, .82, cir) * (1. - uCloud * .5) * smoothstep(.01, .22, d.y);
            vec3 cirCol = mix(uHor * 1.05, vec3(1., .84, .68), uGold * .7) * (.18 + .82 * (1. - uNight));
            sky = mix(sky, cirCol + scatterCol * pow(max(sd, 0.), 6.) * .32 * (1. - uNight), cirMask * .36);

            // Main volumetric-style cloud deck with directional sun self-shadowing
            vec2 wq = q * 1.12 + vec2(uT * .0065, uT * .002);
            wq += (vec2(n(wq * 2.0), n(wq * 2.0 + 9.3)) - .5) * .52;
            float f = fb(wq) + (n(wq * 34.) - .5) * .028;
            float thLo = 1.02 - uCloud * .96;
            float thHi = 1.28 - uCloud * .76;
            float cv = smoothstep(thLo, thHi, f + .22);

            if(cv > .005){
              vec2 sunStep = normalize(uSun.xz + vec2(1e-4, 1e-4)) * .065;
              float f1 = fb(wq + sunStep) + .22;
              float f2 = fb(wq + sunStep * 2.4) + .22;
              float occ = smoothstep(thLo - .1, thHi + .15, (f1 * .6 + f2 * .4));
              float trans = exp(-occ * 1.9);

              float silver = pow(max(sd, 0.), 9.) * (1. - cv * .55) * 1.25;
              vec3 ambLight = mix(uHor * .82, uTop * 1.05, .3) * (.14 + .86 * (1. - uNight));
              vec3 directLit = mix(vec3(1., .97, .92), vec3(1., .72, .45), uGold * .78) * (1. - uNight * .92);
              vec3 cloudLit = ambLight * (.55 + .45 * trans) + directLit * (trans * .68 + silver * .65);
              cloudLit += uNight * vec3(.22, .28, .44) * (.35 + .65 * pow(max(msd, 0.), 6.));
              vec3 cloudBase = mix(uHor * vec3(.48, .53, .62), vec3(.14, .17, .24), uNight * .85);
              vec3 cc = mix(cloudBase, cloudLit, clamp(.28 + trans * .72 - smoothstep(.52, .92, f) * .35, 0., 1.));
              sky = mix(sky, cc, cv * smoothstep(-.01, .13, d.y) * .94);
            }
          }

          // Horizon ground-bounce mist below 0
          float sub = smoothstep(.01, -.14, d.y);
          sky = mix(sky, uHor * (.55 + .35 * (1. - uNight)), sub * .85);

          gl_FragColor = vec4(sky, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });

    this.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), m);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -20;
    scene.add(this.dome);

    // Richer IBL environment scene: sky dome + textured snowy/urban ground bounce disc
    this.envScene = new THREE.Scene();
    const ed = new THREE.Mesh(this.dome.geometry, m);
    this.envScene.add(ed);

    this.groundEnvU = {
      uHor: this.u.uHor,
      uNight: this.u.uNight,
      uSunCol: { value: C('#ffe4b8') },
    };
    const groundEnvMat = new THREE.ShaderMaterial({
      uniforms: this.groundEnvU,
      side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
        varying vec2 vP;
        uniform vec3 uHor, uSunCol;
        uniform float uNight;
        void main(){
          float r = length(vP) / 90.;
          float road = smoothstep(.18, .55, abs(sin(vP.x * .16) * cos(vP.y * .16)));
          vec3 snowBounce = mix(vec3(.56, .62, .72), uHor * .88, .55);
          vec3 roadBounce = vec3(.14, .15, .17) + uNight * vec3(.32, .20, .09) * road;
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
    this.sun.shadow.bias = -.00025;
    this.sun.shadow.normalBias = .038;
    this.sun.shadow.radius = 2.2;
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
    this.su = { uO: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uW: { value: new THREE.Vector2() }, uCol: { value: C('#fff') }, uPx: { value: 1 } };
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.su,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float k; uniform vec3 uO; uniform float uT,uA,uPx; uniform vec2 uW; varying float vA;
        void main(){ vec3 B=vec3(46.,26.,46.); vec3 q=position*B; q.y-=uT*(1.3+k*1.6); q.xz+=uW*uT*(.7+k*.6)+vec2(sin(uT*.9+k*40.),cos(uT*.7+k*60.))*.5; q=mod(q-uO,B)-B*.5+uO; vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; float z=-v.z; gl_PointSize=clamp(uPx*(.028+k*.035)/z,1.,26.); vA=step(k,uA)*smoothstep(.4,2.,z)*smoothstep(24.,12.,z)*.85; }`,
      fragmentShader: `uniform vec3 uCol; varying float vA;
        void main(){ float d=length(gl_PointCoord-.5); if(vA<.01||d>.5)discard; gl_FragColor=vec4(uCol,vA*smoothstep(.5,.12,d));
#include <colorspace_fragment>
}`,
    }));
    this.snow.frustumCulled = false;
    this.snow.renderOrder = 20;
    scene.add(this.snow);

    this.wOff = new THREE.Vector2();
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
    if (snap) Object.assign(this.w, WEATHER[kind]);
  }

  get temp() { return Math.round(this.w.temp - 5 * (1 - this.day) + 2 * Math.sin(this.time)); }

  get windchill() {
    const v = 8 + this.w.wind * 45, t = this.temp, p = Math.pow(v, .16);
    return Math.round(13.12 + .6215 * t - 11.37 * p + .3965 * t * p);
  }

  update(dt, focus, cam) {
    this.time = (this.time + dt / 60) % 24;
    this.next -= dt;
    if (this.next < 0) {
      const o = ['clear', 'clear', 'flurries', 'snow', 'blizzard', 'icefog'].filter(k => k !== this.kind);
      this.set(o[Math.floor(Math.random() * o.length)]);
    }
    const t = WEATHER[this.kind], k = 1 - Math.exp(-dt * .12);
    for (const n of ['cloud', 'fog', 'fall', 'wind', 'temp', 'cover']) this.w[n] = mix(this.w[n], t[n], k);
    this.apply(dt, focus);
    if (cam) {
      this.su.uO.value.copy(cam.position);
      this.su.uPx.value = this.r.domElement.height / Math.tan(cam.fov * Math.PI / 360) * .5;
    }
  }

  apply(dt, focus, force) {
    const T = this.time, w = this.w;
    const ha = (T - 13) / 24 * Math.PI * 2, lat = .8805, dec = -.27;
    const sy = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha);
    const x = -Math.cos(dec) * Math.sin(ha);
    const z = Math.cos(lat) * Math.sin(dec) * -1 + Math.sin(lat) * Math.cos(dec) * Math.cos(ha);
    this.sunDir.set(x, sy, z).normalize();

    const e = this.sunDir.y;
    const day = ss(-.1, .12, e);
    const gold = ss(-.12, .02, e) * (1 - ss(.08, .26, e));
    this.day = day;
    const n = 1 - day;

    this.U.night.value = ss(.1, -.04, e) + (1 - ss(.1, -.04, e)) * ss(.0045, .008, w.fog) * .5;
    this.U.snow.value = w.cover;
    this.U.wet.value = sat(.62 - w.cover * .92);

    const ov = ss(.45, 1, w.cloud);
    const top = C('#050919').lerp(C('#1a53ae'), day).lerp(C('#45517a'), gold * .42).lerp(C(n > .5 ? '#181c28' : '#96a5b4'), ov * .86);
    const mid = C('#0b142c').lerp(C('#4d89cc'), day).lerp(C('#9c6e78'), gold * .45).lerp(C(n > .5 ? '#1d2230' : '#aebbc7'), ov * .86);
    const hor = C('#121a35').lerp(C('#b9dcf6'), day).lerp(C('#f39c5d'), gold * .78).lerp(C('#c4ccd4').multiplyScalar(.16 + .84 * day), ov * .86);

    this.u.uTop.value.copy(top);
    this.u.uMid.value.copy(mid);
    this.u.uHor.value.copy(hor);
    this.u.uGlow.value.set('#ff9e52').lerp(C('#ffe8c4'), ss(.08, .28, e)).multiplyScalar(day * (1 - ov * .75));
    this.u.uCloud.value = w.cloud;
    this.u.uNight.value = n;
    this.u.uGold.value = gold;
    this.u.uT.value += dt;
    this.u.uAur.value = this.kind === 'clear' ? 1 : .25;
    this.u.uDog.value = day * (1 - ov) * ss(-28, -36, w.temp - 4);

    // Subtle aerial perspective fog tinted with horizon + golden scattering
    this.scene.fog.color.copy(hor).lerp(mid, .14).lerp(this.u.uGlow.value, gold * .18 * (1 - ov));
    this.scene.fog.density = w.fog * this.fogMul;

    const moon = e < -.03;
    const dir = moon ? V.set(-x * .5 + .3, .75, -z * .4 + .35).normalize() : V.copy(this.sunDir);
    if (!moon) dir.y = Math.max(dir.y, .07);
    dir.normalize();

    this.sun.color.set(moon ? '#8da9ff' : '#ff944d').lerp(C('#fff2dc'), moon ? 0 : ss(.02, .28, e));
    this.groundEnvU.uSunCol.value.copy(this.sun.color);

    // Subtle moving cloud shadow modulation when partly cloudy
    const cloudMod = 1 - ov * .80 - w.cloud * .12 * (.5 + .5 * Math.sin(this.u.uT.value * .09));
    this.sun.intensity = (moon ? 1.15 : 4.55 * ss(-.03, .1, e)) * Math.max(.14, cloudMod);

    const px = this.range * 2 / this.sun.shadow.mapSize.x * 4;
    const fx = Math.round(focus.x / px) * px;
    const fz = Math.round(focus.z / px) * px;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.set(fx + dir.x * 240, dir.y * 240, fz + dir.z * 240);

    this.hemi.color.copy(top).lerp(hor, .62).lerp(C('#ffffff'), .45 * day).lerp(C('#6a7db5'), .55 * n);
    this.hemi.groundColor.copy(hor).lerp(C('#eaf1fb'), .55 * day).lerp(C('#455178'), .55 * n).multiplyScalar(.82);
    this.hemi.intensity = mix(1.6, 1.28, day);

    this.wOff.set(1.2 + w.wind * 9, w.wind * 4);
    this.su.uW.value.copy(this.wOff);
    this.su.uT.value += dt;
    this.su.uA.value = w.fall;
    this.su.uCol.value.set('#ffffff').lerp(this.sun.color, .22 * day).multiplyScalar(mix(.52, 1, day));

    this.envT -= dt;
    if (this.envT <= 0 || force) {
      this.envT = 2.8;
      const o = this.env;
      this.env = this.pm.fromScene(this.envScene, .014, .1, 200);
      this.scene.environment = this.env.texture;
      if (o) o.dispose();
    }
    this.scene.environmentIntensity = mix(.66, .74, day);
  }
}

const V = new THREE.Vector3();
