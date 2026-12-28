// Screen-space wet asphalt & ice reflections (SSR) + volumetric crepuscular sun shafts (God Rays) in HDR linear space.
import * as THREE from 'three';
import { GLASS } from './lights.js';
import { GLOW, GLOW_GLSL } from './glow.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = 'uniform highp sampler2D tD;uniform float n,f;uniform vec2 px,pj;float Z(vec2 u){float d=textureLod(tD,u,0.).r;return n*f/(f-d*(f-n));}vec3 P(vec2 u){float z=Z(u);return vec3((u*2.-1.)*pj*z,z);}';

export class CinematicPass extends Pass {
  constructor(cam, depthTex, { ssrSteps = 12, raySteps = 14 } = {}) {
    super();
    this.cam = cam;
    this.depthTex = depthTex;
    this.sunUV = new THREE.Vector2(0.5, 0.5);
    this.sunCol = new THREE.Color('#ffdca8');
    this.sunVis = 1;
    this.sunFacing = 1;
    this.wet = 0.5;
    this.night = 0;
    this.inside = 0;
    this.ssrStrength = 1;
    this.rayStrength = 1;

    this.fxMat = new THREE.ShaderMaterial({
      uniforms: {
        tC: { value: null },
        tD: { value: null },
        n: { value: .1 },
        f: { value: 1 },
        px: { value: new THREE.Vector2() },
        pj: { value: new THREE.Vector2() },
        uCamWorld: { value: new THREE.Matrix4() },
        uSunUV: { value: this.sunUV },
        uSunFacing: { value: 1 },
        uSunVis: { value: 1 },
        uWet: { value: .5 },
        uNight: { value: 0 },
        uInside: { value: 0 },
        uSSR: { value: 1 },
        uRays: { value: 1 },
        uTime: { value: 0 },
        uRain: { value: 0 },
        uSky: { value: new THREE.Color() },
        uSkyK: { value: 0 },
      },
      defines: { SSR_STEPS: ssrSteps, RAY_STEPS: raySteps },
      vertexShader: VS,
      fragmentShader: `
        varying vec2 v;
        uniform sampler2D tC;
        uniform mat4 uCamWorld;
        uniform vec2 uSunUV;
        uniform float uSunFacing, uSunVis, uWet, uNight, uInside, uSSR, uRays;
        uniform float uTime, uRain, uSkyK; uniform vec3 uSky;
        ${DEPTH}
        float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p), g = fract(p); g = g * g * (3. - 2. * g); return mix(mix(h1(i), h1(i + vec2(1., 0.)), g.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), g.x), g.y); }

        void main(){
          float ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
          vec3 p = P(v);

          // 1. Volumetric crepuscular sun shafts (God Rays)
          float ray = 0.;
          if(uRays > .01 && uInside < .5 && uSunVis > .02 && uSunFacing > .01){
            vec2 delta = uSunUV - v;
            float dl = length(delta);
            vec2 stepUV = delta / max(dl, 1e-4) * min(dl, 0.82) / float(RAY_STEPS);
            vec2 suv = v + stepUV * ph;
            float decay = 1.0;
            float acc = 0.;
            for(int i = 0; i < RAY_STEPS; i++){
              vec2 cuv = clamp(suv, vec2(0.002), vec2(0.998));
              float z = Z(cuv);
              float sky = smoothstep(f * 0.65, f * 0.94, z);
              acc += sky * decay;
              decay *= 0.915;
              suv += stepUV;
            }
            float distFade = 1. - smoothstep(0.0, 1.35, dl);
            // A nearby solid surface has little intervening air to scatter light.
            float path = smoothstep(.5, 62., p.z);
            ray = (acc / float(RAY_STEPS)) * path * distFade * uSunFacing * uSunVis * uRays;
          }

          // 2. What the wet ground mirrors. Water lies flat, so the mirror ray starts from a level surface with small
          // ripples (not from the depth picture, which is noisy) and walks the screen in even steps up to its edge.
          vec3 ssr = vec3(0.);
          float wetMask = uSSR > .01 && uInside < .5 && p.z < 900. ? 1. - textureLod(tC, v, 0.).a : 0.;
          if(wetMask > .03){
            vec3 wp = (uCamWorld * vec4(p.x, p.y, -p.z, 1.)).xyz, wv = normalize(wp - uCamWorld[3].xyz);
            bool lake = wetMask > .6 && wp.y > .03 && wp.y < .5;   // the lake is drawn just above the ground, and reaches far
            if(wv.y < (lake ? -.0012 : -.004) && (lake || p.z < 190.)){
              float nr = 1. - smoothstep(8., 60., p.z);
              vec2 rp = vec2(vn(wp.xz * 3.1 + uTime * .9) - .5, vn(wp.zx * 3.4 - uTime * .8 + 7.) - .5) * (.012 + .05 * uRain * nr);
              if(lake) rp = ((vec2(vn(wp.xz * 1.3 + uTime * .8), vn(wp.zx * 1.5 - uTime * .7 + 7.)) - .5) * .06 + (vec2(vn(wp.xz * .33 + uTime * .3), vn(wp.zx * .39 - uTime * .2)) - .5) * .035) * mix(1., .4, smoothstep(30., 250., p.z));
              // elsewhere, away from open puddles the stones ripple the water skin, so a lamp's image breaks into pieces that move with the view
              float thin = lake ? 0. : (1. - smoothstep(.78, .98, wetMask)) * nr;
              rp += (vec2(vn(wp.xz * 11.), vn(wp.zx * 12.3 + 3.)) - .5) * .030 * thin;
              vec3 N = normalize(vec3(rp.x, 1., rp.y)), wr = reflect(wv, N); wr.y = max(wr.y, .004);
              vec3 R = (vec4(wr, 0.) * uCamWorld).xyz; R.z = -R.z;
              float L = 170.; if(R.z < 0.) L = min(L, (p.z - .3) / -R.z);
              vec3 e = p + R * L; vec2 u0 = v, u1 = e.xy / (pj * e.z) * .5 + .5, du = u1 - u0; float k0 = 1. / p.z, k1 = 1. / e.z;
              // stop where the ray leaves the picture
              float tm = 1.; if(du.y > 0.) tm = min(tm, (.998 - u0.y) / du.y); else if(du.y < 0.) tm = min(tm, (.002 - u0.y) / du.y);
              if(du.x > 0.) tm = min(tm, (.998 - u0.x) / du.x); else if(du.x < 0.) tm = min(tm, (.002 - u0.x) / du.x);
              float tp = 0., zp = p.z, hit = 0.; vec2 hu = v;
              for(int i = 0; i < SSR_STEPS && p.z < 190.; i++){
                float fi = (float(i) + .1 + ph * .9) / float(SSR_STEPS), t = tm * fi * mix(fi, 1., .45); vec2 uv = u0 + du * t; float z = 1. / mix(k0, k1, t), sz = Z(uv), dz = z - sz;
                if(dz > .03 + z * .002 && dz < max(.7, (z - zp) * 1.6) && sz < f * .5){
                  float lo = tp, hi = t;
                  for(int k = 0; k < 4; k++){ float m = .5 * (lo + hi); if(1. / mix(k0, k1, m) > Z(u0 + du * m) + .03) hi = m; else lo = m; }
                  hu = u0 + du * hi; hit = 1.; break;
                }
                tp = t; zp = z;
              }
              // what the walk cannot reach: the far shore, mirrored where the wave turns the eye
              if(hit < .5 && lake && R.z > 0.){ vec2 um = R.xy / (pj * R.z) * .5 + .5; if(um.x > 0. && um.x < 1. && um.y > 0. && um.y < 1.){ float sz = Z(um); if(sz > max(45., p.z * .8) && sz < f * .5){ hu = um; hit = 1.; } } }
              if(hit > .5){
                vec4 h4 = textureLod(tC, hu, 0.); vec3 rc = h4.rgb; float l = max(rc.r, max(rc.g, rc.b));
                rc = max(vec3(0.), mix(vec3(dot(rc, vec3(.3, .59, .11))), rc, 1. + .5 * uNight)); rc *= 1. + uNight * 3.4 * smoothstep(.45, 1.3, l); // lamps and lit windows are far brighter than the screen can show
                rc = min(rc, vec3(7.));
                float edge = smoothstep(0., .05, hu.x) * (1. - smoothstep(.95, 1., hu.x)) * (1. - smoothstep(.90, 1., hu.y));
                float fr = mix(.24, .15, uNight) + mix(.76, .85, uNight) * pow(1. - clamp(-wv.y, 0., 1.), mix(3., 4.2, uNight)); fr *= mix(1.5, 1., uNight);
                if(!lake) rc = mix(vec3(dot(rc, vec3(.3, .59, .11))), rc, mix(.4, 1., uNight)); // by day a wet road shows a tree as a dark shape, not in full colour
                rc -= vec3(dot(uSky, vec3(.3, .59, .11))) * uSkyK * (lake ? 2.94 : 1.); // the ground already mirrors its share of open sky (.34 wet, all of it on ice and the lake), so only the difference counts: a tree or a wall darkens it
                ssr = rc * edge * fr * (1. - smoothstep(lake ? 600. : 120., lake ? 900. : 190., p.z)) * uSSR;
                ssr *= mix(1., .30 + 1.45 * vn(wp.xz * 2.6 + 11.), thin);
              }
            }
          }

          gl_FragColor = vec4(ssr, ray);
        }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    // Rough water: pull every mirror image out into an upright streak. Puddles stay sharp, the thin film smears a lot.
    this.smearMat = new THREE.ShaderMaterial({
      uniforms: { tC: { value: null }, tFX: { value: null }, px: { value: new THREE.Vector2() }, uTime: { value: 0 } },
      vertexShader: VS,
      fragmentShader: `
        varying vec2 v; uniform sampler2D tC, tFX; uniform vec2 px; uniform float uTime;
        void main(){
          vec4 c = texture2D(tFX, v); float m = 1. - textureLod(tC, v, 0.).a; if(m < .03){ gl_FragColor = vec4(0., 0., 0., c.a); return; }
          float ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.00583715, .06711056)))) - .5, len = mix(.115, .007, smoothstep(.42, .85, m));
          vec3 s = c.rgb; float w = 1.;
          for(int i = 0; i < 8; i++){ float t = (float(i) - 3.5 + ph) / 4., k = exp(-t * t * 2.2); vec2 u = v + vec2(px.x * ph * 1.5, t * len); if(u.y < 0. || u.y > 1.) continue; k *= step(.03, 1. - textureLod(tC, u, 0.).a); s += texture2D(tFX, u).rgb * k; w += k; }
          gl_FragColor = vec4(s / w, c.a);
        }`,
      depthTest: false, depthWrite: false, toneMapped: false,
    });

    // Air that glows: walk along the view ray through the city's light grid and add up what the haze scatters towards you.
    this.airMat = new THREE.ShaderMaterial({
      uniforms: { ...GLOW, tD: { value: null }, n: { value: .1 }, f: { value: 1 }, px: { value: new THREE.Vector2() }, pj: { value: new THREE.Vector2() }, uCamWorld: { value: new THREE.Matrix4() }, uAir: { value: 0 } },
      vertexShader: VS,
      fragmentShader: `
        varying vec2 v; uniform mat4 uCamWorld; uniform float uAir; ${GLOW_GLSL} ${DEPTH}
        void main(){
          float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 p=P(v), o=uCamWorld[3].xyz, w=(uCamWorld*vec4(p.x,p.y,-p.z,1.)).xyz-o; float L=length(w), M=min(L,75.); w/=L;
          vec3 s=vec3(0.), dir; float t0=0.;
          for(int i=0;i<9;i++){ float k=(float(i)+1.)/9., t1=M*k*k, t=mix(t0,t1,ph), dt=t1-t0; vec3 q=o+w*t; if(q.y>0.) s+=min(glowAt(q,dir),vec3(9.))*dt*exp(-q.y*.055-t*uAir*.35); t0=t1; }
          gl_FragColor=vec4(s*uAir,min(p.z,900.));
        }`, depthTest: false, depthWrite: false, toneMapped: false,
    });

    this.compMat = new THREE.ShaderMaterial({
      uniforms: {
        tC: { value: null },
        tFX: { value: null },
        px: { value: new THREE.Vector2() },
        uSunCol: { value: this.sunCol },
        tD: { value: null }, n: { value: .1 }, f: { value: 1 }, pj: { value: new THREE.Vector2() }, tAir: { value: null }, uAirOn: { value: 0 }, pa: { value: new THREE.Vector2() },
      },
      vertexShader: VS,
      fragmentShader: `
        varying vec2 v;
        uniform sampler2D tC, tFX, tAir;
        uniform vec2 pa; uniform float uAirOn; vec3 air; float airW;
        ${DEPTH}
        void tap(vec2 u, float z){ vec4 a=texture2D(tAir,u); float w=exp(-abs(a.a-z)/(z*.06+.15))+1e-4; air+=a.rgb*w; airW+=w; }
        uniform vec3 uSunCol;
        void main(){
          vec4 base = texture2D(tC, v);
          vec4 fx = texture2D(tFX, v) * 0.40
                  + texture2D(tFX, v + vec2(px.x, 0.)) * 0.15
                  + texture2D(tFX, v - vec2(px.x, 0.)) * 0.15
                  + texture2D(tFX, v + vec2(0., px.y)) * 0.15
                  + texture2D(tFX, v - vec2(0., px.y)) * 0.15;
          float m = clamp(1. - base.a, 0., 1.);
          fx.rgb *= m * 1.45;
          float refLum = clamp(dot(fx.rgb, vec3(0.3, 0.59, 0.11)), 0.0, 0.6);
          vec3 col = max(base.rgb * (1.0 - refLum * 0.6) + fx.rgb, base.rgb * .62);
          col += uSunCol * fx.a * 0.17;
          if(uAirOn > .5){ float z=min(Z(v),900.); air=vec3(0.); airW=0.; tap(v+pa*vec2(.5,1.3),z); tap(v+pa*vec2(-1.3,.5),z); tap(v+pa*vec2(-.5,-1.3),z); tap(v+pa*vec2(1.3,-.5),z); tap(v,z); col+=air/airW; }
          gl_FragColor = vec4(col, 1.);
        }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this.fxRT = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });
    this.smRT = this.fxRT.clone(); this.airRT = this.fxRT.clone();
    this.q = new FullScreenQuad();
    this.w = 2;
    this.h = 2;
  }

  setState({ air, sunWorldDir, sunCol, sunVis, wet, night, inside, ssrStrength, rayStrength, rain, time, sky, skyK }) {
    if (sky) this.fxMat.uniforms.uSky.value.copy(sky);
    this.fxMat.uniforms.uSkyK.value = skyK || 0;
    this.rain = rain || 0; this.air = air || 0;
    this.time = time || 0;
    this.sunVis = sunVis;
    this.wet = wet;
    this.night = night;
    this.inside = inside ? 1 : 0;
    this.ssrStrength = ssrStrength;
    this.rayStrength = rayStrength;
    if (sunCol) this.sunCol.copy(sunCol);

    if (sunWorldDir) {
      V_FWD.set(0, 0, -1).applyQuaternion(this.cam.quaternion);
      const dotF = V_FWD.dot(sunWorldDir);
      this.sunFacing = THREE.MathUtils.smoothstep(dotF, .25, .94);
      if (this.sunFacing > 0) {
        V_SUN.copy(this.cam.position).addScaledVector(sunWorldDir, 1000).project(this.cam);
        this.sunUV.set(V_SUN.x * 0.5 + 0.5, V_SUN.y * 0.5 + 0.5);
      }
    }
  }

  setSize(w, h) {
    this.w = Math.max(2, w >> 1);
    this.h = Math.max(2, h >> 1);
    this.fxRT.setSize(this.w, this.h);
    this.smRT.setSize(this.w, this.h); this.airRT.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2));
  }

  render(r, out, inp) {
    const c = this.cam;
    const d = this.depthTex || inp.depthTexture;
    const th = Math.tan(c.fov * Math.PI / 360);
    const fu = this.fxMat.uniforms;
    fu.tC.value = inp.texture;
    fu.tD.value = d;
    fu.n.value = c.near;
    fu.f.value = c.far;
    fu.px.value.set(1 / this.w, 1 / this.h);
    fu.pj.value.set(th * c.aspect, th);
    fu.uCamWorld.value.copy(c.matrixWorld);
    fu.uSunFacing.value = this.sunFacing;
    fu.uSunVis.value = this.sunVis;
    fu.uWet.value = this.wet;
    fu.uNight.value = this.night;
    fu.uInside.value = this.inside;
    fu.uSSR.value = this.ssrStrength;
    fu.uRays.value = this.rayStrength;
    fu.uTime.value = this.time % 600;
    fu.uRain.value = this.rain;

    if (GLASS.want) { // a small copy for the drops on the windscreen
      GLASS.want = 0; const g = this.glRT ||= new THREE.WebGLRenderTarget(400, 232, { type: THREE.HalfFloatType, depthBuffer: false }); this.q.material = this.copyMat ||= new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2(1 / 800, 1 / 464) } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ gl_FragColor = vec4(min((texture2D(t, v + px).rgb + texture2D(t, v - px).rgb + texture2D(t, v + vec2(px.x, -px.y)).rgb + texture2D(t, v - vec2(px.x, -px.y)).rgb) * .25, vec3(6.)), 1.); }', depthTest: false, depthWrite: false });
      this.copyMat.uniforms.t.value = inp.texture; r.setRenderTarget(g); this.q.render(r); GLASS.uS.value = g.texture; GLASS.uHas.value = 1; GLASS.uRes.value.set(inp.width, inp.height);
    }
    this.q.material = this.fxMat;
    r.setRenderTarget(this.fxRT);
    this.q.render(r);

    let fx = this.fxRT;
    if (this.wet > .05 && this.ssrStrength > .01 && !this.inside) {
      const su = this.smearMat.uniforms; su.tC.value = inp.texture; su.tFX.value = fx.texture; su.px.value.set(1 / this.w, 1 / this.h);
      this.q.material = this.smearMat; r.setRenderTarget(fx = this.smRT); this.q.render(r);
    }
    const cu = this.compMat.uniforms, haze = !this.inside && GLOW.uGG.value[3] > .02 && this.air > .0002; cu.uAirOn.value = haze ? 1 : 0;
    if (haze) {
      const au = this.airMat.uniforms; au.tD.value = d; au.n.value = c.near; au.f.value = c.far; au.pj.value.copy(fu.pj.value); au.uCamWorld.value.copy(c.matrixWorld); au.uAir.value = this.air * .58;
      this.q.material = this.airMat; r.setRenderTarget(this.airRT); this.q.render(r); cu.tAir.value = this.airRT.texture; cu.tD.value = d; cu.n.value = c.near; cu.f.value = c.far; cu.pa.value.set(1 / this.airRT.width, 1 / this.airRT.height);
    }
    cu.tC.value = inp.texture;
    cu.tFX.value = fx.texture;
    cu.px.value.set(1 / this.w, 1 / this.h);

    this.q.material = this.compMat;
    r.setRenderTarget(this.renderToScreen ? null : out);
    this.q.render(r);
  }

  dispose() {
    this.glRT?.dispose(); this.copyMat?.dispose(); GLASS.uHas.value = 0; GLASS.uS.value = null;
    this.fxRT.dispose();
    this.smRT.dispose(); this.airRT.dispose(); this.airMat.dispose();
    this.smearMat.dispose();
    this.fxMat.dispose();
    this.compMat.dispose();
    this.q.dispose();
  }
}

// Racing-game speed blur: streaks stream away from the vanishing point and grow towards the edges and the
// near ground, while the road ahead, the player's own car and (in first person) the cabin stay sharp. The
// mask is by depth plus the projected shape of the player's car, so nothing ghosts across the bonnet or
// the bodywork. Samples are jittered per pixel (animated) so the streaks do not band.
export class MotionBlurPass extends Pass {
  constructor(cam, depthTex, taps = 8) {
    super();
    this.cam = cam;
    this.depthTex = depthTex;
    this.needsSwap = true;
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tC: { value: null },
        tD: { value: depthTex },
        uAmt: { value: 0 },
        uTime: { value: 0 },
        uFP: { value: 0 },
        uN: { value: .12 },
        uF: { value: 6000 },
        uAsp: { value: 1 },
        uRe: { value: new THREE.Matrix4() },
        uBox: { value: new THREE.Matrix4() },
        uHalf: { value: new THREE.Vector3() },
        uRect: { value: new THREE.Vector4(2, 2, 2, 2) },
        uCars: { value: 0 }, // the nearest moving cars, each with its own path
        uReC: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) },
        uBoxC: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) },
        uHalfC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
        uRectC: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
        uGlow: { value: 0 },
      },
      defines: { TAPS: taps },
      vertexShader: VS,
      fragmentShader: `
        varying vec2 v;
        uniform sampler2D tC, tD;
        uniform float uAmt, uTime, uFP, uN, uF, uAsp, uGlow;
        uniform mat4 uRe; // where a point of this picture was in the last one
        uniform mat4 uBox; // from the picture into the car's own space
        uniform vec3 uHalf; uniform vec4 uRect; // the car's box, and the part of the picture it can be in
        uniform int uCars; uniform mat4 uReC[4], uBoxC[4]; uniform vec3 uHalfC[4]; uniform vec4 uRectC[4];
        // by day a bright pixel must not smear; in the dark that is exactly what a passing lamp does
        float lw(vec3 c){ float m = max(c.r, max(c.g, c.b)); return mix(1. / (1. + m * 2.), .5 + min(m, 5.) * .8, uGlow); }
        float raw(vec2 u){ return texture2D(tD, clamp(u, vec2(0.), vec2(1.))).r; }
        float lin(float d){ return uN * uF / max(uF - d * (uF - uN), 1e-4); }
        // 1 on the car itself, 0 on the road under and beside it
        float onCar(vec2 u, float d){ vec4 p = uBox * vec4(vec3(u, d) * 2. - 1., 1.); vec3 q = abs(p.xyz / p.w - vec3(0., uHalf.y + .05, 0.)) - uHalf; return 1. - smoothstep(-.02, .05, max(q.x, max(q.y, q.z))); }
        void main(){
          vec4 base = texture2D(tC, v);
          float d0 = raw(v), z = lin(d0);
          float sharp = 0.;
          if(uFP > .5){
            sharp = max(sharp, 1. - smoothstep(1.4, 2.8, z));
          }
          vec2 rc = max(uRect.xy - v, v - uRect.zw); bool by = uFP < .5 && max(rc.x, rc.y) < .06;
          if(by) sharp = onCar(v, d0);
          float edgeD = min(min(v.x, 1. - v.x), min(v.y, 1. - v.y));
          float ef = mix(.3, 1., smoothstep(0., .055, edgeD));
          // the streak follows the real path of this very point across the picture: forwards from the vanishing point,
          // sideways out of a side window, along the turn in a bend, and nothing at all when nothing moves
          vec4 at = vec4(vec3(v, d0) * 2. - 1., 1.), was = uRe * at;
          for(int i = 0; i < 4; i++){ // another car moves by itself: one that keeps up with you stays as sharp as yours
            if(i >= uCars) break;
            vec4 rc4 = uRectC[i]; if(v.x < rc4.x || v.y < rc4.y || v.x > rc4.z || v.y > rc4.w) continue;
            vec4 p = uBoxC[i] * at; vec3 q = abs(p.xyz / p.w - vec3(0., uHalfC[i].y + .05, 0.)) - uHalfC[i];
            if(max(q.x, max(q.y, q.z)) < .03){ was = uReC[i] * at; break; }
          }
          vec2 off = was.w > 0. ? (v - (was.xy / was.w * .5 + .5)) * uAmt : vec2(0.);
          float ol = length(off * vec2(uAsp, 1.));
          off *= min(1., .055 / max(ol, 1e-5)) * smoothstep(.0008, .003, ol) * ef * (1. - sharp);
          if(dot(off, off) < 1e-9){ gl_FragColor = base; return; }
          float ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy + vec2(mod(uTime * 47., 173.), mod(uTime * 31., 149.)), vec2(.06711056, .00583715))));
          float wb = lw(base.rgb);
          vec3 col = base.rgb * wb;
          float ws = wb;
          vec2 px = 1. / vec2(textureSize(tD, 0)), od = normalize(off / px) * px * 1.5;
          for(int i = 0; i < TAPS; i++){
            float tt = (float(i) + ph) / float(TAPS) - .5;
            vec2 suv = (floor(clamp(v + off * tt, vec2(.0015), vec2(.9985)) / px) + .5) * px;
            float ds = raw(suv), zs = lin(max(ds, raw(suv + od * sign(tt)))); // a pixel on an edge already holds some of what is behind it
            float dw = 1. - smoothstep(2.5, 11., abs(zs - z));
            if(z > 400. && zs > 400.) dw = 1.;
            if(by) dw *= 1. - onCar(suv, ds); // the car does not run out into the road
            vec3 cs = texture2D(tC, suv).rgb;
            dw *= lw(cs);
            col += cs * dw;
            ws += dw;
          }
          gl_FragColor = vec4(col / ws, base.a);
        }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.q = new FullScreenQuad();
  }

  // look: how much of the camera's own turning counts (little while the player looks around)
  setBlur(amt, car, fp, t, glow = 0, dt = 1 / 60, look = 1, cars = null) {
    const u = this.material.uniforms, cam = this.cam, was = this.was ||= { p: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4(), n: 0 };
    u.uGlow.value = glow;
    u.uTime.value = t;
    u.uFP.value = fp ? 1 : 0;
    u.uN.value = cam.near;
    u.uF.value = cam.far;
    u.uAsp.value = cam.aspect;
    cam.matrixWorld.decompose(MB_P, MB_Q, MB_S);
    const cut = !was.n || !(dt > 0) || MB_P.distanceTo(was.p) > 8 || MB_Q.angleTo(was.q) > .5; this.moves = !cut;
    if (!cut) { // half a frame of open shutter at 60 pictures a second, however long this one took
      u.uAmt.value = amt * .85 * Math.min(1.5, 1 / 60 / dt);
      MB_R.copy(MB_Q).slerp(was.q, look);
      const last = u.uRe.value.compose(was.p, MB_R, MB_S.set(1, 1, 1)).invert().premultiply(was.m), L = this.near ||= [], P = MB_P; L.length = 0;
      if (cars) for (const c of cars) { if (c === car || c.gone || !c.v?.group || Math.abs(c.vx) + Math.abs(c.vz) < 3) continue; const d = c._mb = (c.x - P.x) ** 2 + (c.z - P.z) ** 2; if (d < 4900) L.push(c); }
      L.sort((a, b) => a._mb - b._mb); let n = 0;
      for (const c of L) { // out of sight ones take no place
        if (!this.box(c, u.uRectC.value[n], u.uHalfC.value[n], u.uBoxC.value[n])) continue;
        u.uReC.value[n].copy(last).multiply(MB_M.makeTranslation(-c.vx * dt, 0, -c.vz * dt)).multiply(cam.matrixWorld).multiply(cam.projectionMatrixInverse); if (++n > 3) break;
      }
      u.uCars.value = n; last.multiply(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
    }
    was.p.copy(MB_P); was.q.copy(MB_Q); was.m.copy(cam.projectionMatrix); was.n = 1;
    if (!car || fp || !this.box(car, u.uRect.value, u.uHalf.value, u.uBox.value)) u.uRect.value.set(2, 2, 2, 2);
  }

  // a car's box: its half size, the way from the picture into its own space, and the part of the picture it covers. False when out of sight
  box(car, re, h, m) {
    const g = car.v?.group, S = car.spec, cam = this.cam; if (!g) return false;
    h.set(S.width / 2 + .14, Math.max(S.height, S.width < 1.2 ? 1.9 : 0) / 2 + .06, S.length / 2 + .16);
    m.copy(g.matrixWorld).invert().multiply(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
    re.set(1, 1, 0, 0); let behind = 0;
    for (let i = 0; i < 8; i++) {
      V_MB.set(i & 1 ? h.x : -h.x, i & 2 ? h.y * 2 : 0, i & 4 ? h.z : -h.z).applyMatrix4(g.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
      if (V_MB.z > -cam.near) { behind++; continue; }
      V_MB.applyMatrix4(cam.projectionMatrix); const x = V_MB.x * .5 + .5, y = V_MB.y * .5 + .5;
      re.set(Math.min(re.x, x), Math.min(re.y, y), Math.max(re.z, x), Math.max(re.w, y));
    }
    if (behind === 8) return false; if (behind) re.set(0, 0, 1, 1);
    return re.x < 1 && re.y < 1 && re.z > 0 && re.w > 0;
  }

  render(r, out, inp) {
    const u = this.material.uniforms;
    u.tC.value = inp.texture;
    u.tD.value = this.depthTex;
    this.q.material = this.material;
    r.setRenderTarget(this.renderToScreen ? null : out);
    this.q.render(r);
  }

  dispose() {
    this.material.dispose();
    this.q.dispose();
  }
}

const V_MB = new THREE.Vector3(), MB_P = new THREE.Vector3(), MB_S = new THREE.Vector3(), MB_Q = new THREE.Quaternion(), MB_R = new THREE.Quaternion(), MB_M = new THREE.Matrix4();
const V_FWD = new THREE.Vector3();
const V_SUN = new THREE.Vector3();
