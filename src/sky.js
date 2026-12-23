// Prairie winter sky, sun, weather and falling snow.
import * as THREE from 'three';
const mix = THREE.MathUtils.lerp, sat = x => Math.max(0, Math.min(1, x)), ss = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const WEATHER = {
  clear: { gu: 'ચોખ્ખું આકાશ', en: 'Clear and cold', cloud: .22, fog: .00055, fall: 0, wind: .25, temp: -31, cover: .0, icon: 'sun' },
  flurries: { gu: 'હળવો બરફ', en: 'Flurries', cloud: .62, fog: .0012, fall: .35, wind: .3, temp: -17, cover: .15, icon: 'snow' },
  snow: { gu: 'બરફ પડે છે', en: 'Snow', cloud: .92, fog: .0026, fall: .8, wind: .45, temp: -14, cover: .5, icon: 'snow' },
  blizzard: { gu: 'બરફનું તોફાન', en: 'Blizzard', cloud: 1, fog: .0085, fall: 1, wind: 1, temp: -29, cover: .85, icon: 'storm' },
  icefog: { gu: 'બરફીલું ધુમ્મસ', en: 'Ice fog', cloud: .5, fog: .0062, fall: .08, wind: .05, temp: -38, cover: .1, icon: 'fog' },
};
const C = h => new THREE.Color(h);
export class Sky {
  constructor(scene, renderer, U, q) {
    this.scene = scene; this.r = renderer; this.U = U; this.time = 10.2; this.w = { ...WEATHER.clear }; this.kind = 'clear'; this.next = 240; this.sunDir = new THREE.Vector3(0, 1, 0); this.day = 1;
    this.u = { uSun: { value: this.sunDir }, uTop: { value: C('#2f6fb8') }, uHor: { value: C('#cfe2f0') }, uGlow: { value: C('#ffd9a0') }, uCloud: { value: .2 }, uNight: { value: 0 }, uT: { value: 0 }, uAur: { value: 0 }, uDog: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: true,
      vertexShader: 'varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 vD; uniform vec3 uSun,uTop,uHor,uGlow; uniform float uCloud,uNight,uT,uAur,uDog;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<6;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
      void main(){vec3 d=normalize(vD); float y=max(d.y,0.); float sd=dot(d,uSun); vec3 c=mix(uHor,uTop,pow(y,.48)); float low=exp(-y*5.); c+=uGlow*(pow(max(sd,0.),6.)*.35*low+pow(max(sd,0.),64.)*.35)*(1.-uNight*.9);
        float ang=acos(clamp(sd,-1.,1.)); float disk=smoothstep(.0135,.0115,ang); c+=vec3(1.,.9,.72)*disk*14.*(1.-uCloud*.8)*step(-.02,uSun.y);
        float halo=exp(-pow((ang-.384)/.012,2.)); float side=pow(max(0.,1.-abs(d.y-uSun.y)*7.),3.); c+=uDog*(vec3(1.,.93,.85)*halo*.05+vec3(1.,.72,.45)*halo*side*.4);
        if(d.y>.0){ vec2 q=d.xz/(d.y+.16); 
          if(uNight>.05){ vec2 g=d.xz/(d.y+1.)*330.; vec2 id=floor(g); float s=h(id); float tw=.6+.4*sin(uT*2.+s*90.); c+=uNight*(1.-uCloud)*step(.988,s)*smoothstep(.34,.0,length(fract(g)-.5))*tw*(.12+pow((s-.988)*83.,4.))*1.5*vec3(.9,.95,1.);
            if(uAur>.01){ float az=atan(d.x,-d.z); float a=0.; for(int i=0;i<3;i++){float fi=float(i); float base=.17+.1*fi+.09*sin(az*2.3+uT*.05+fi*2.)+.12*(fb(vec2(az*2.4+fi*4.,uT*.03))-.5); float rays=.45+.75*n(vec2(az*34.+uT*.5,fi*9.+uT*.1)); float v=d.y-base; a+=smoothstep(-.012,.02,v)*exp(-max(v,0.)*(6.5+fi*2.))*rays;} float k=smoothstep(1.9,.4,abs(az)); c+=uAur*uNight*k*a*mix(vec3(.12,.95,.45),vec3(.62,.22,.85),smoothstep(.22,.62,d.y))*.62; } }
          vec2 wq=q*1.15+uT*.006; wq+=(vec2(n(wq*2.1),n(wq*2.1+9.3))-.5)*.55; float f=fb(wq)+(n(wq*37.)-.5)*.03; float cv=smoothstep(1.-uCloud*.95,1.25-uCloud*.75,f+.22); vec3 lit=mix(uHor*1.02,vec3(1.)*(.12+.9*(1.-uNight)),.35)+uGlow*pow(max(sd,0.),5.)*.5*(1.-uNight); vec3 dk=uHor*vec3(.56,.60,.68); vec3 cc=mix(lit,dk,smoothstep(.45,.85,f)); c=mix(c,cc,cv*smoothstep(.0,.14,d.y)*.92); }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), m); this.dome.frustumCulled = false; this.dome.renderOrder = -20; scene.add(this.dome);
    this.envScene = new THREE.Scene(); const ed = new THREE.Mesh(this.dome.geometry, m); this.envScene.add(ed); this.groundEnv = new THREE.Mesh(new THREE.CircleGeometry(90, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); this.groundEnv.position.y = -6; this.envScene.add(this.groundEnv);
    this.pm = new THREE.PMREMGenerator(renderer); this.envT = 0;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(q.shadow, q.shadow); const s = this.sun.shadow.camera; s.near = 1; s.far = 520; this.setShadowSize(q.range); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .06; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, .5); scene.add(this.hemi); scene.fog = new THREE.FogExp2(0xffffff, .001); this.fogMul = 1;
    // snow
    const N = q.flakes, p = new Float32Array(N * 3), k = new Float32Array(N); for (let i = 0; i < N; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); k[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
    this.su = { uO: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uW: { value: new THREE.Vector2() }, uCol: { value: C('#fff') }, uPx: { value: 1 } };
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.su, transparent: true, depthWrite: false, vertexShader: `attribute float k; uniform vec3 uO; uniform float uT,uA,uPx; uniform vec2 uW; varying float vA; void main(){ vec3 B=vec3(46.,26.,46.); vec3 q=position*B; q.y-=uT*(1.3+k*1.6); q.xz+=uW*uT*(.7+k*.6)+vec2(sin(uT*.9+k*40.),cos(uT*.7+k*60.))*.5; q=mod(q-uO,B)-B*.5+uO; vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; float z=-v.z; gl_PointSize=clamp(uPx*(.028+k*.035)/z,1.,26.); vA=step(k,uA)*smoothstep(.4,2.,z)*smoothstep(24.,12.,z)*.85; }`, fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ float d=length(gl_PointCoord-.5); if(vA<.01||d>.5)discard; gl_FragColor=vec4(uCol,vA*smoothstep(.5,.12,d)); #include <colorspace_fragment>\n }`.replace('; #include', ';\n#include') })); this.snow.frustumCulled = false; this.snow.renderOrder = 20; scene.add(this.snow);
    this.wOff = new THREE.Vector2(); this.apply(0, new THREE.Vector3(), true);
  }
  setShadowSize(r) { const s = this.sun.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.updateProjectionMatrix(); this.range = r; }
  set(kind, snap) { this.kind = kind; this.next = 200 + Math.random() * 260; if (snap) Object.assign(this.w, WEATHER[kind]); }
  get temp() { return Math.round(this.w.temp - 5 * (1 - this.day) + 2 * Math.sin(this.time)); }
  get windchill() { const v = 8 + this.w.wind * 45, t = this.temp, p = Math.pow(v, .16); return Math.round(13.12 + .6215 * t - 11.37 * p + .3965 * t * p); }
  update(dt, focus, cam) {
    this.time = (this.time + dt / 60) % 24; this.next -= dt; if (this.next < 0) { const o = ['clear', 'clear', 'flurries', 'snow', 'blizzard', 'icefog'].filter(k => k !== this.kind); this.set(o[Math.floor(Math.random() * o.length)]); }
    const t = WEATHER[this.kind], k = 1 - Math.exp(-dt * .12); for (const n of ['cloud', 'fog', 'fall', 'wind', 'temp', 'cover']) this.w[n] = mix(this.w[n], t[n], k); this.apply(dt, focus); if (cam) { this.su.uO.value.copy(cam.position); this.su.uPx.value = this.r.domElement.height / Math.tan(cam.fov * Math.PI / 360) * .5; }
  }
  apply(dt, focus, force) {
    const T = this.time, w = this.w; const ha = (T - 13) / 24 * Math.PI * 2, lat = .8805, dec = -.27; // solar noon near 13:00 local, slightly lifted December sun
    const sy = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha), x = -Math.cos(dec) * Math.sin(ha), z = Math.cos(lat) * Math.sin(dec) * -1 + Math.sin(lat) * Math.cos(dec) * Math.cos(ha); this.sunDir.set(x, sy, z).normalize();
    const e = this.sunDir.y, day = ss(-.1, .12, e), gold = ss(-.12, .02, e) * (1 - ss(.08, .26, e)); this.day = day; const n = 1 - day; this.U.night.value = ss(.1, -.04, e) + (1 - ss(.1, -.04, e)) * ss(.0045, .008, w.fog) * .5; this.U.snow.value = w.cover; this.U.wet.value = sat(.55 - w.cover);
    const ov = ss(.45, 1, w.cloud); const top = C('#060a1c').lerp(C('#1f63c4'), day).lerp(C('#5a5f86'), gold * .35).lerp(C(n > .5 ? '#1a1d28' : '#a9b5c0'), ov * .85), hor = C('#121a33').lerp(C('#b4d8f5'), day).lerp(C('#f2a56a'), gold * .72).lerp(C('#c4ccd4').multiplyScalar(.16 + .84 * day), ov * .85);
    this.u.uTop.value.copy(top); this.u.uHor.value.copy(hor); this.u.uGlow.value.set('#ffb066').lerp(C('#ffe6bd'), ss(.1, .3, e)).multiplyScalar(day * (1 - ov * .8)); this.u.uCloud.value = w.cloud; this.u.uNight.value = n; this.u.uT.value += dt; this.u.uAur.value = this.kind === 'clear' ? 1 : .25; this.u.uDog.value = day * (1 - ov) * ss(-28, -36, w.temp - 4);
    this.scene.fog.color.copy(hor).lerp(top, .08); this.scene.fog.density = w.fog * this.fogMul;
    const moon = e < -.03; const dir = moon ? V.set(-x * .5 + .3, .75, -z * .4 + .35).normalize() : V.copy(this.sunDir); if (!moon) dir.y = Math.max(dir.y, .07); dir.normalize();
    this.sun.color.set(moon ? '#8fa9ff' : '#ff9d57').lerp(C('#fff0d8'), moon ? 0 : ss(.02, .3, e)); this.sun.intensity = (moon ? 1.15 : 4.3 * ss(-.03, .1, e)) * (1 - ov * .82);
    const px = this.range * 2 / this.sun.shadow.mapSize.x * 4, fx = Math.round(focus.x / px) * px, fz = Math.round(focus.z / px) * px; this.sun.target.position.set(fx, 0, fz); this.sun.position.set(fx + dir.x * 240, dir.y * 240, fz + dir.z * 240);
    this.hemi.color.copy(top).lerp(hor, .6).lerp(C('#ffffff'), .5 * day).lerp(C('#6f80b4'), .55 * n); this.hemi.groundColor.copy(hor).lerp(C('#fff4e6'), .6 * day).lerp(C('#4a5680'), .5 * n).multiplyScalar(.8); this.hemi.intensity = mix(1.7, 1.25, day);
    this.groundEnv.material.color.copy(hor).multiplyScalar(.8);
    this.wOff.set(1.2 + w.wind * 9, w.wind * 4); this.su.uW.value.copy(this.wOff); this.su.uT.value += dt; this.su.uA.value = w.fall; this.su.uCol.value.set('#ffffff').multiplyScalar(mix(.5, 1, day));
    this.envT -= dt; if (this.envT <= 0 || force) { this.envT = 6; const o = this.env; this.env = this.pm.fromScene(this.envScene, .02, .1, 200); this.scene.environment = this.env.texture; if (o) o.dispose(); } this.scene.environmentIntensity = mix(.6, .62, day);
  }
}
const V = new THREE.Vector3();
