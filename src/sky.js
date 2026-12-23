// Prairie winter sky, volumetric layered clouds, atmospheric scattering, sundogs, light pillars, weather, falling snow, diamond dust, and blowing ground snow.
import * as THREE from 'three';

const mix = THREE.MathUtils.lerp;
const sat = x => Math.max(0, Math.min(1, x));
const ss = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export const WEATHER = {
  clear: { gu: 'ચોખ્ખું આકાશ', en: 'Clear and cold', cloud: .28, fog: .00048, fall: 0, wind: .28, temp: -31, cover: .0, icon: 'sun' },
  flurries: { gu: 'હળવો બરફ', en: 'Flurries', cloud: .64, fog: .0011, fall: .35, wind: .36, temp: -17, cover: .15, icon: 'snow' },
  snow: { gu: 'બરફ પડે છે', en: 'Snow', cloud: .92, fog: .0024, fall: .8, wind: .52, temp: -14, cover: .5, icon: 'snow' },
  blizzard: { gu: 'બરફનું તોફાન', en: 'Blizzard', cloud: 1, fog: .0082, fall: 1, wind: 1, temp: -29, cover: .85, icon: 'storm' },
  icefog: { gu: 'બરફીલું ધુમ્મસ', en: 'Ice fog', cloud: .52, fog: .0056, fall: .1, wind: .08, temp: -38, cover: .1, icon: 'fog' },
};

const C = h => new THREE.Color(h);
const V = new THREE.Vector3();

// Shared GLSL noise helpers
const NOISE_GLSL = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb4(vec2 p){float a=.5,v=0.;mat2 m=mat2(.8,-.6,.6,.8);for(int i=0;i<4;i++){v+=a*n2(p);p=m*p*2.04+vec2(13.1,7.7);a*=.5;}return v;}
float fb5(vec2 p){float a=.5,v=0.;mat2 m=mat2(.8,-.6,.6,.8);for(int i=0;i<5;i++){v+=a*n2(p);p=m*p*2.03+vec2(11.3,6.9);a*=.5;}return v;}
`;

export class Sky {
  constructor(scene, renderer, U, q) {
    this.scene = scene; this.r = renderer; this.U = U;
    this.time = 10.2; this.w = { ...WEATHER.clear }; this.kind = 'clear'; this.next = 240;
    this.sunDir = new THREE.Vector3(0, 1, 0); this.day = 1;
    this.tier = (q.view || 700) > 800 ? 2 : (q.view || 700) > 550 ? 1 : 0; // 2=high, 1=med, 0=low

    // Share sky/weather uniforms on U so ground & facade shaders stay synchronized without touching main.js
    U.sunDir ||= { value: this.sunDir.clone() };
    U.uSunDir ||= U.sunDir;
    U.uTime ||= { value: 0 };
    U.uCloud ||= { value: this.w.cloud };
    U.uCloudT ||= { value: 0 };
    U.uCloudOff ||= { value: new THREE.Vector2() };
    U.uDay ||= { value: 1 };
    U.uWind ||= { value: new THREE.Vector2(3, 1.5) };
    U.uHorCol ||= { value: C('#cfe2f0') };
    U.uFogCol ||= U.uHorCol;
    U.uSunCol ||= { value: C('#ffe6bd') };
    U.uGlowCol ||= U.uSunCol;

    this.u = {
      uSun: { value: this.sunDir },
      uTop: { value: C('#1f5aa6') },
      uHor: { value: C('#cfe2f0') },
      uGlow: { value: C('#ffd9a0') },
      uAnti: { value: C('#8b9db8') },
      uCloud: { value: .28 },
      uNight: { value: 0 },
      uT: { value: 0 },
      uAur: { value: 0 },
      uDog: { value: 0 },
      uPillar: { value: 0 },
      uFog: { value: .0005 },
      uWindOff: { value: new THREE.Vector2() },
    };

    const steps = this.tier === 2 ? 10 : this.tier === 1 ? 5 : 0;
    const fs = `
      varying vec3 vD;
      uniform vec3 uSun,uTop,uHor,uGlow,uAnti;
      uniform float uCloud,uNight,uT,uAur,uDog,uPillar,uFog;
      uniform vec2 uWindOff;
      ${NOISE_GLSL}

      float hg(float c, float g){ float g2=g*g; return (1.-g2)/(4.*3.14159*pow(max(.001,1.+g2-2.*g*c),1.5)); }

      float cloudDens(vec2 p, float h, float cov){
        vec2 w = p + uWindOff;
        float shape = fb5(w*.58 + vec2(h*.14, -h*.08));
        float detail = n2(w*2.6 + shape*1.1)*.22 + n2(w*5.9 - h*.4)*.08;
        float base = mix(0.68, 0.24, cov);
        float d = smoothstep(base, base + mix(.34, .22, cov), shape + detail * .55);
        // Sculpted bottom (flatter base) and billowy rounded top
        float prof = smoothstep(0., .22, h) * smoothstep(1., .42, h);
        return d * prof;
      }

      void main(){
        vec3 d = normalize(vD);
        float y = max(d.y, 0.);
        float sd = dot(d, uSun);
        float day = 1. - uNight;

        // Physically-inspired sky dome gradient with Belt of Venus opposite the sun
        float zenithT = pow(y, .52);
        vec3 hor = mix(uAnti, uHor, smoothstep(-.35, .65, sd));
        vec3 c = mix(hor, uTop, zenithT);

        // Subtle warm alpenglow belt opposite low sun
        float antiBand = exp(-pow((y - .09) / .11, 2.)) * smoothstep(.1, -.8, sd);
        c = mix(c, uAnti * vec3(1.18, .92, .98), antiBand * .38 * day * (1. - uCloud*.5));

        // Mie forward-scattering horizon glow & solar corona
        float low = exp(-y * 4.5);
        float sunLow = 1. - smoothstep(.05, .45, max(uSun.y, 0.));
        c += uGlow * (pow(max(sd, 0.), 4.) * (.24 + .32 * sunLow) * low + pow(max(sd, 0.), 24.) * .26 + pow(max(sd, 0.), 160.) * .95) * (1. - uNight * .92) * (1. - uCloud * .58);

        // Solar disc with crisp limb darkening
        float ang = acos(clamp(sd, -1., 1.));
        float diskR = .0135;
        float disk = smoothstep(diskR, diskR * .82, ang);
        float limb = clamp(1. - (ang / diskR) * (ang / diskR), 0., 1.);
        vec3 sunDisc = mix(vec3(1., .68, .38), vec3(1., .96, .88), pow(limb, .45));
        c += sunDisc * disk * 16. * (1. - uCloud * .78) * step(-.03, uSun.y);

        // Cold-air optics: 22-degree ice-crystal halo, prismatic sundogs (parhelia), sun pillar
        float hBand = exp(-pow((ang - .384) / .013, 2.));
        float side = pow(max(0., 1. - abs(d.y - uSun.y) * 8.5), 3.) * step(.2, abs(dot(normalize(vec2(d.x, d.z) + 1e-4), normalize(vec2(-uSun.z, uSun.x) + 1e-4))));
        vec3 prism = mix(vec3(1., .48, .28), vec3(.65, .86, 1.), smoothstep(.365, .405, ang));
        float upperArc = exp(-pow((ang - .392) / .018, 2.)) * pow(max(0., (d.y - uSun.y) * 2.5), 2.) * .45;
        c += uDog * (prism * hBand * .09 + mix(vec3(1., .84, .58), prism, .65) * hBand * side * .95 + vec3(1., .9, .78) * upperArc * .22);
        // Solar vertical sun pillar near sunrise/sunset at -30C
        float azDiff = abs(dot(normalize(vec2(d.x, d.z) + 1e-4), normalize(vec2(-uSun.z, uSun.x) + 1e-4)));
        float pillar = exp(-pow(azDiff / .028, 2.)) * step(0., dot(d.xz, uSun.xz)) * smoothstep(-.01, .03, d.y) * exp(-max(0., d.y - max(uSun.y, 0.)) * 5.5) * exp(-max(0., uSun.y - d.y) * 6.5);
        c += uGlow * pillar * uDog * (.55 + .55 * sunLow);

        if (d.y > -0.02) {
          float dy = max(d.y, 0.015);
          // Stars & crisp prairie aurora at night
          if (uNight > .05) {
            vec2 g = d.xz / (dy + .85) * 340.;
            vec2 id = floor(g);
            float s = h21(id);
            float tw = .68 + .32 * sin(uT * 2.1 + s * 91.);
            vec3 sc = mix(vec3(.78, .86, 1.), vec3(1., .92, .8), h21(id + 7.1));
            c += uNight * (1. - uCloud * .92) * smoothstep(.04, .24, d.y) * step(.992, s) * smoothstep(.32, 0., length(fract(g) - .5)) * tw * (.14 + pow((s - .992) * 120., 3.2)) * 1.45 * sc;
            if (uAur > .01) {
              float az = atan(d.x, -d.z);
              float a = 0.;
              for (int i = 0; i < 3; i++) {
                float fi = float(i);
                float base = .16 + .09 * fi + .08 * sin(az * 2.2 + uT * .045 + fi * 2.1) + .11 * (fb4(vec2(az * 2.3 + fi * 3.7, uT * .025)) - .5);
                float rays = .42 + .78 * n2(vec2(az * 32. + uT * .42, fi * 8. + uT * .08));
                float v = d.y - base;
                a += smoothstep(-.014, .022, v) * exp(-max(v, 0.) * (6.2 + fi * 2.1)) * rays;
              }
              float k = smoothstep(2.0, .38, abs(az));
              c += uAur * uNight * k * a * mix(vec3(.14, .78, .44), vec3(.48, .24, .68), smoothstep(.2, .62, d.y)) * .52;
            }
          }

          // Urban light pillars at night rising over distant Regina city glow at -30C
          if (uPillar > .01 && d.y > 0. && d.y < 0.42) {
            float az = atan(d.x, d.z);
            float colId = floor(az * 34.);
            float hCol = h21(vec2(colId, 3.1));
            float cx = (fract(az * 34.) - .5);
            float colW = smoothstep(.22, .015, abs(cx));
            float hgt = .10 + hCol * .26;
            float env = exp(-pow(d.y / hgt, 1.55)) * smoothstep(.0, .015, d.y);
            float shim = .80 + .20 * sin(uT * 1.4 + colId * 7.3);
            vec3 pCol = mix(vec3(1., .64, .28), mix(vec3(1., .86, .62), vec3(.72, .88, 1.), step(.76, h21(vec2(colId, 9.7)))), step(.42, h21(vec2(colId, 5.4))));
            c += pCol * colW * env * shim * step(.58, hCol) * uPillar * .72;
          }

          // High-altitude wispy cirrus streaks (ice clouds catching winter light)
          vec2 cirUv = d.xz / (dy + .22) * 1.45 + uWindOff * .35;
          vec2 warp = vec2(fb4(cirUv * .6 + 4.1), fb4(cirUv * .6 - 2.3)) - .5;
          float cir = smoothstep(.46, .82, fb4((cirUv + warp * .9) * vec2(2.1, .68) + vec2(0., uT * .002)));
          float cirMask = smoothstep(.01, .16, d.y) * (1. - uCloud * .55);
          vec3 cirCol = mix(uHor * 1.05, vec3(1., .96, .92), .45 * day) + uGlow * pow(max(sd, 0.), 4.) * .35 * day;
          c = mix(c, cirCol, cir * .32 * cirMask * (1. - uNight * .75));

          // Volumetric-looking layered cumulus / stratus deck
          float horizonFade = smoothstep(.0, .14, d.y);
          float cov = clamp(uCloud, 0., 1.);
          ${steps > 0 ? `
          float trans = 1.;
          vec3 cloudCol = vec3(0.);
          float phase = 0.72 + 1.15 * hg(sd, 0.55);
          float thick = mix(.55, 1.05, cov);
          vec3 sunLit = mix(uHor * 1.1, vec3(1.0, .97, .93), .55 * day) + uGlow * pow(max(sd, 0.), 3.) * .52 * day;
          vec3 shadeCol = mix(uTop * .42, uHor * vec3(.56, .63, .74), .68) * (.22 + .78 * day);
          vec2 sunStep = normalize(uSun.xz + vec2(1e-4)) * .16;
          for (int i = 0; i < ${steps}; i++) {
            float h = (float(i) + .35) / ${steps}.;
            float alt = 1.0 + h * 0.42 * thick;
            vec2 pq = d.xz / (dy + .17) * alt;
            float dens = cloudDens(pq, h, cov);
            if (dens > .003) {
              // Self-shadowing sample towards the sun
              float occ = cloudDens(pq + sunStep * (1. - h*.4), min(.98, h + .22), cov)
                        + cloudDens(pq + sunStep * .5, min(.98, h + .12), cov) * .5;
              float light = exp(-occ * 2.15) * mix(.48, 1.0, h);
              float edge = (1. - dens) * .25;
              vec3 sampleCol = mix(shadeCol, sunLit * clamp(phase * (.65 + edge), .6, 2.2), clamp(light * 1.25, 0., 1.));
              float alpha = 1. - exp(-dens * ${this.tier === 2 ? '1.35' : '2.1'} * thick);
              cloudCol += trans * alpha * sampleCol;
              trans *= (1. - alpha);
              if (trans < .04) break;
            }
          }
          float cloudAlpha = (1. - trans) * horizonFade * mix(.88, .98, cov);
          vec3 finalCloud = cloudCol / max(1e-4, 1. - trans);
          // Warm low-sun underbelly bounce when golden hour
          finalCloud += uGlow * (1. - smoothstep(.05, .32, max(uSun.y, 0.))) * pow(max(sd, 0.), 2.) * .22 * day * (1. - cov * .35);
          c = mix(c, finalCloud, cloudAlpha);
          ` : `
          // Fast layered fBM clouds for low tier
          vec2 wq = d.xz / (dy + .18) * 1.22 + uWindOff;
          wq += (vec2(n2(wq * 1.9), n2(wq * 1.9 + 9.3)) - .5) * .48;
          float f = fb4(wq);
          float cv = smoothstep(1. - cov * .92, 1.28 - cov * .72, f + .22);
          vec3 lit = mix(uHor * 1.04, vec3(1.) * (.14 + .86 * day), .42) + uGlow * pow(max(sd, 0.), 5.) * .52 * day;
          vec3 dk = mix(uHor * vec3(.52, .58, .68), uTop * .48, .35) * (.2 + .8 * day);
          float sh = fb4(wq + normalize(uSun.xz + 1e-4) * .22);
          vec3 cc = mix(lit, dk, smoothstep(.35, .8, sh));
          c = mix(c, cc, cv * horizonFade * .93);
          `}
        }

        // Distant horizon aerial haze blend (matches exponential fog & softens treeline seam)
        float haze = exp(-y * mix(16., 5.5, clamp(uFog * 120., 0., 1.)));
        vec3 hazeCol = mix(uHor, mix(uHor, uGlow, .28 * day), pow(max(sd, 0.), 3.) * .55);
        c = mix(c, hazeCol, haze * .58);

        // Gentle city dome bounce on horizon at night (frosty winter haze glow)
        c += uNight * vec3(.95, .64, .34) * exp(-y * 6.5) * .16 * (1. + uCloud * 1.3);
        c += uNight * vec3(.22, .34, .62) * exp(-y * 3.2) * .12;

        c += uNight * mix(vec3(.05, .075, .15), vec3(.014, .026, .068), pow(y, .5)) * (1. - uCloud * .3); // moonlit air is never pure black
        gl_FragColor = vec4(max(c, vec3(0.)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `;

    const m = new THREE.ShaderMaterial({
      uniforms: this.u,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: true,
      vertexShader: 'varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww;}',
      fragmentShader: fs,
    });

    this.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), m);
    this.dome.frustumCulled = false; this.dome.renderOrder = -20;
    scene.add(this.dome);

    this.envScene = new THREE.Scene();
    const ed = new THREE.Mesh(this.dome.geometry, m);
    this.envScene.add(ed);
    this.groundEnv = new THREE.Mesh(new THREE.CircleGeometry(90, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    this.groundEnv.position.y = -6;
    this.envScene.add(this.groundEnv);

    this.pm = new THREE.PMREMGenerator(renderer);
    this.envT = 0;

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(q.shadow, q.shadow);
    const s = this.sun.shadow.camera;
    s.near = 1; s.far = 520;
    this.setShadowSize(q.range);
    this.sun.shadow.bias = -.0004;
    this.sun.shadow.normalBias = .06;
    scene.add(this.sun, this.sun.target);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, .5);
    scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0xffffff, .001);
    this.fogMul = 1;

    // Falling snow particles
    const N = q.flakes;
    const p = new Float32Array(N * 3), k = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); k[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('k', new THREE.BufferAttribute(k, 1));
    this.su = { uO: { value: new THREE.Vector3() }, uT: { value: 0 }, uA: { value: 0 }, uW: { value: new THREE.Vector2() }, uCol: { value: C('#fff') }, uPx: { value: 1 } };
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.su, transparent: true, depthWrite: false,
      vertexShader: `attribute float k; uniform vec3 uO; uniform float uT,uA,uPx; uniform vec2 uW; varying float vA;
        void main(){ vec3 B=vec3(46.,26.,46.); vec3 q=position*B; q.y-=uT*(1.3+k*1.6); q.xz+=uW*uT*(.7+k*.6)+vec2(sin(uT*.9+k*40.),cos(uT*.7+k*60.))*.55; q=mod(q-uO,B)-B*.5+uO;
        vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; float z=-v.z; gl_PointSize=clamp(uPx*(.028+k*.035)/z,1.,26.);
        vA=step(k,uA)*smoothstep(.4,2.,z)*smoothstep(24.,12.,z)*.85; }`,
      fragmentShader: `uniform vec3 uCol; varying float vA;
        void main(){ float d=length(gl_PointCoord-.5); if(vA<.01||d>.5)discard; gl_FragColor=vec4(uCol,vA*smoothstep(.5,.12,d));\n#include <colorspace_fragment>\n}`,
    }));
    this.snow.frustumCulled = false; this.snow.renderOrder = 20;
    scene.add(this.snow);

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
    this.cOff = new THREE.Vector2();
    this.apply(0, new THREE.Vector3(), true);
  }

  setShadowSize(r) {
    const s = this.sun.shadow.camera;
    s.left = s.bottom = -r; s.right = s.top = r;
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
      const px = this.r.domElement.height / Math.tan(cam.fov * Math.PI / 360) * .5;
      this.su.uO.value.copy(cam.position); this.su.uPx.value = px;
      this.du.uO.value.copy(cam.position); this.du.uPx.value = px;
      this.bu.uO.value.copy(focus); this.bu.uPx.value = px;
      // Hide ground drift & diamond dust if camera is indoors (far away near OX/OZ)
      const indoor = Math.abs(cam.position.x) > 9000 || !this.snow.visible;
      this.dust.visible = !indoor && this.du.uA.value > .02;
      this.drift.visible = !indoor && this.bu.uA.value > .02;
    }
  }

  apply(dt, focus, force) {
    const T = this.time, w = this.w;
    const ha = (T - 13) / 24 * Math.PI * 2, lat = .8805, dec = -.27; // solar noon near 13:00 local, low December sun
    const sy = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha);
    const x = -Math.cos(dec) * Math.sin(ha);
    const z = Math.cos(lat) * Math.sin(dec) * -1 + Math.sin(lat) * Math.cos(dec) * Math.cos(ha);
    this.sunDir.set(x, sy, z).normalize();

    const e = this.sunDir.y;
    const day = ss(-.10, .14, e);
    const gold = ss(-.12, .03, e) * (1 - ss(.07, .27, e));
    this.day = day;
    const n = 1 - day;
    this.U.night.value = ss(.1, -.04, e) + (1 - ss(.1, -.04, e)) * ss(.0045, .008, w.fog) * .5;
    this.U.snow.value = w.cover;
    this.U.wet.value = sat(.55 - w.cover);

    const ov = ss(.42, 1, w.cloud);
    const top = C('#1e315c')
      .lerp(C('#1d5ab0'), day)
      .lerp(C('#454d7a'), gold * .48)
      .lerp(C(n > .5 ? '#24304c' : '#96a5b4'), ov * .82);
    const hor = C('#314672')
      .lerp(C('#b8d6ee'), day)
      .lerp(C('#f4a25e'), gold * .86)
      .lerp(C('#bcc7d2').multiplyScalar(.22 + .78 * day), ov * .82);
    const anti = C('#273a62')
      .lerp(C('#8db4d8'), day)
      .lerp(C('#b08694'), gold * .72)
      .lerp(C('#aab5c0').multiplyScalar(.22 + .78 * day), ov * .82);
    const glow = C('#ff9f52').lerp(C('#ffe7c2'), ss(.08, .3, e)).multiplyScalar(day * (1 - ov * .75) + gold * .28);

    this.u.uTop.value.copy(top);
    this.u.uHor.value.copy(hor);
    this.u.uAnti.value.copy(anti);
    this.u.uGlow.value.copy(glow);
    this.u.uCloud.value = w.cloud;
    this.u.uNight.value = n;
    this.u.uT.value += dt;
    this.u.uFog.value = w.fog * this.fogMul;
    this.u.uAur.value = this.kind === 'clear' ? 1 : .18;
    // Cold-air sundogs & light pillars kick in naturally in Regina -30C weather
    this.u.uDog.value = day * (1 - ov * .85) * ss(-18, -28, this.temp);
    this.u.uPillar.value = n * ss(-16, -28, this.temp) * (1 - ov * .55);

    this.cOff.x += dt * (.009 + w.wind * .022);
    this.cOff.y += dt * (.004 + w.wind * .011);
    this.u.uWindOff.value.copy(this.cOff);

    // Push shared atmosphere uniforms for ground & facade shaders
    this.U.sunDir.value.copy(this.sunDir);
    this.U.uTime.value = this.u.uT.value;
    this.U.uCloud.value = w.cloud;
    this.U.uCloudT.value = this.cOff.x;
    this.U.uCloudOff.value.copy(this.cOff);
    this.U.uDay.value = day;
    this.U.uHorCol.value.copy(hor);
    this.U.uSunCol.value.copy(glow);

    // Aerial perspective fog slightly warmed towards horizon sun scatter
    const fogSun = C('#fff0db').lerp(glow, .45);
    this.scene.fog.color.copy(hor).lerp(top, .07).lerp(fogSun, .12 * day * (1 - ov * .7));
    this.scene.fog.density = w.fog * this.fogMul;

    const moon = e < -.03;
    const dir = moon ? V.set(-x * .5 + .3, .75, -z * .4 + .35).normalize() : V.copy(this.sunDir);
    if (!moon) dir.y = Math.max(dir.y, .07);
    dir.normalize();
    this.sun.color.set(moon ? '#8da8ff' : '#ff9852').lerp(C('#fff1da'), moon ? 0 : ss(.02, .3, e));
    this.sun.intensity = (moon ? 1.15 : 4.4 * ss(-.03, .1, e)) * (1 - ov * .78);

    const px = this.range * 2 / this.sun.shadow.mapSize.x * 4;
    const fx = Math.round(focus.x / px) * px, fz = Math.round(focus.z / px) * px;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.set(fx + dir.x * 240, dir.y * 240, fz + dir.z * 240);

    this.hemi.color.copy(top).lerp(hor, .62).lerp(C('#ffffff'), .45 * day).lerp(C('#6a7eb2'), .55 * n);
    this.hemi.groundColor.copy(hor).lerp(C('#fff4e6'), .58 * day).lerp(C('#44507a'), .5 * n).multiplyScalar(.82);
    this.hemi.intensity = mix(1.65, 1.28, day);
    this.groundEnv.material.color.copy(hor).multiplyScalar(.82);

    this.wOff.set(1.6 + w.wind * 9.5, .8 + w.wind * 4.4);
    this.U.uWind.value.copy(this.wOff);
    this.su.uW.value.copy(this.wOff);
    this.su.uT.value += dt;
    this.su.uA.value = w.fall;
    this.su.uCol.value.set('#ffffff').multiplyScalar(mix(.48, 1, day));

    this.du.uW.value.copy(this.wOff);
    this.du.uT.value += dt;
    this.du.uA.value = ss(-15, -28, this.temp) * (.35 + .65 * day);
    this.du.uCol.value.copy(glow).lerp(C('#fff8ed'), .65).multiplyScalar(mix(.45, 1.0, day));

    this.bu.uW.value.copy(this.wOff);
    this.bu.uT.value += dt;
    this.bu.uA.value = sat((w.wind - .10) * 1.15);
    this.bu.uCol.value.copy(hor).lerp(C('#ffffff'), .52).multiplyScalar(mix(.35, 1.0, day));

    this.envT -= dt;
    if (this.envT <= 0 || force) {
      this.envT = 6;
      const o = this.env;
      this.env = this.pm.fromScene(this.envScene, .02, .1, 200);
      this.scene.environment = this.env.texture;
      if (o) o.dispose();
    }
    this.scene.environmentIntensity = mix(.58, .64, day);
  }
}
