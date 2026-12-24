// Screen-space wet asphalt & ice reflections (SSR) + volumetric crepuscular sun shafts (God Rays) in HDR linear space.
import * as THREE from 'three';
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
      },
      defines: { SSR_STEPS: ssrSteps, RAY_STEPS: raySteps },
      vertexShader: VS,
      fragmentShader: `
        varying vec2 v;
        uniform sampler2D tC;
        uniform mat4 uCamWorld;
        uniform vec2 uSunUV;
        uniform float uSunFacing, uSunVis, uWet, uNight, uInside, uSSR, uRays;
        ${DEPTH}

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

          // 2. Screen-space wet asphalt & ice reflections (SSR)
          vec3 ssr = vec3(0.);
          if(uSSR > .01 && uInside < .5 && p.z < 115. && (uWet > .05 || uNight > .1)){
            vec3 a = P(v + vec2(px.x, 0.)) - p, b = p - P(v - vec2(px.x, 0.));
            vec3 c = P(v + vec2(0., px.y)) - p, d = p - P(v - vec2(0., px.y));
            vec3 N = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
            if(N.z > 0.) N = -N;

            vec3 wPos = (uCamWorld * vec4(p.x, p.y, -p.z, 1.0)).xyz;
            float wNy = (uCamWorld * vec4(N.x, N.y, -N.z, 0.0)).y;

            if(wNy > 0.84 && wPos.y < 0.35){
              // Opaque ground records its water film in the spare HDR alpha channel.
              float wetMask = 1. - textureLod(tC, v, 0.).a;
              if(wetMask > 0.05){
                vec3 V = normalize(p);
                vec3 R = reflect(V, N);
                if(R.z > -0.22 && R.y > 0.01){
                  float maxD = 36.0;
                  float hit = 0.;
                  vec2 hitUV = vec2(0.);
                  float prevT = 0.2;
                  for(int i = 0; i < SSR_STEPS; i++){
                    float fi = (float(i) + 0.15 + ph * 0.85) / float(SSR_STEPS);
                    float t = 0.22 + fi * fi * maxD;
                    vec3 rp = p + R * t;
                    if(rp.z <= 0.25) break;
                    vec2 ruv = (rp.xy / (pj * rp.z)) * 0.5 + 0.5;
                    if(ruv.x < 0.005 || ruv.x > 0.995 || ruv.y < 0.005 || ruv.y > 0.995) break;
                    float sz = Z(ruv);
                    float dz = rp.z - sz;
                    float thick = mix(0.45, 2.9, fi);
                    if(dz > 0.04 && dz < thick && sz < f * 0.95){
                      // 2-step binary refinement
                      float lo = prevT, hi = t;
                      for(int k = 0; k < 2; k++){
                        float mid = 0.5 * (lo + hi);
                        vec3 mp = p + R * mid;
                        vec2 muv = (mp.xy / (pj * mp.z)) * 0.5 + 0.5;
                        float mz = Z(clamp(muv, vec2(0.002), vec2(0.998)));
                        if(mp.z - mz > 0.04) hi = mid; else lo = mid;
                      }
                      vec3 fp = p + R * hi;
                      hitUV = (fp.xy / (pj * fp.z)) * 0.5 + 0.5;
                      hit = 1.0 - fi * 0.55;
                      break;
                    }
                    prevT = t;
                  }

                  if(hit > 0.){
                    vec3 rc = textureLod(tC, hitUV, 0.).rgb;
                    rc = min(rc, vec3(3.5)); // prevent single-pixel HDR fireflies
                    float edge = smoothstep(0.0, 0.14, hitUV.x) * (1.0 - smoothstep(0.86, 1.0, hitUV.x))
                               * smoothstep(0.0, 0.14, hitUV.y) * (1.0 - smoothstep(0.86, 1.0, hitUV.y));
                    float fres = 0.08 + 0.92 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 3.2);
                    float distFade = 1.0 - smoothstep(65.0, 115.0, p.z);
                    float w = hit * edge * fres * wetMask * distFade * uSSR * 0.72;
                    ssr = rc * w;
                  }
                }
              }
            }
          }

          gl_FragColor = vec4(ssr, ray);
        }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this.compMat = new THREE.ShaderMaterial({
      uniforms: {
        tC: { value: null },
        tFX: { value: null },
        px: { value: new THREE.Vector2() },
        uSunCol: { value: this.sunCol },
      },
      vertexShader: VS,
      fragmentShader: `
        varying vec2 v;
        uniform sampler2D tC, tFX;
        uniform vec2 px;
        uniform vec3 uSunCol;
        void main(){
          vec4 base = texture2D(tC, v);
          vec4 fx = texture2D(tFX, v) * 0.40
                  + texture2D(tFX, v + vec2(px.x, 0.)) * 0.15
                  + texture2D(tFX, v - vec2(px.x, 0.)) * 0.15
                  + texture2D(tFX, v + vec2(0., px.y)) * 0.15
                  + texture2D(tFX, v - vec2(0., px.y)) * 0.15;
          float refLum = clamp(dot(fx.rgb, vec3(0.3, 0.59, 0.11)), 0.0, 0.52);
          vec3 col = base.rgb * (1.0 - refLum * 0.45) + fx.rgb;
          col += uSunCol * fx.a * 0.17;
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
    this.q = new FullScreenQuad();
    this.w = 2;
    this.h = 2;
  }

  setState({ sunWorldDir, sunCol, sunVis, wet, night, inside, ssrStrength, rayStrength }) {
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

    this.q.material = this.fxMat;
    r.setRenderTarget(this.fxRT);
    this.q.render(r);

    const cu = this.compMat.uniforms;
    cu.tC.value = inp.texture;
    cu.tFX.value = this.fxRT.texture;
    cu.px.value.set(1 / this.w, 1 / this.h);

    this.q.material = this.compMat;
    r.setRenderTarget(this.renderToScreen ? null : out);
    this.q.render(r);
  }

  dispose() {
    this.fxRT.dispose();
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
        uVP: { value: new THREE.Vector2(.5, .5) },
        uCarC: { value: new THREE.Vector2(.5, .5) },
        uCarR: { value: new THREE.Vector2() },
        uCarZ: { value: new THREE.Vector2() },
        uTurn: { value: new THREE.Vector2() },
      },
      defines: { TAPS: taps },
      vertexShader: VS,
      fragmentShader: `
        varying vec2 v;
        uniform sampler2D tC, tD;
        uniform float uAmt, uTime, uFP, uN, uF, uAsp;
        uniform vec2 uVP, uCarC, uCarR, uCarZ, uTurn;
        float linZ(vec2 u){ float d = texture2D(tD, clamp(u, vec2(0.), vec2(1.))).r; return uN * uF / max(uF - d * (uF - uN), 1e-4); }
        void main(){
          vec4 base = texture2D(tC, v);
          float z = linZ(v);
          vec2 c = v - uVP;
          vec2 ca = vec2(c.x * uAsp, c.y);
          float rad = length(ca);
          vec2 dir = rad > 1e-4 ? normalize(vec2(ca.x / uAsp, ca.y)) : vec2(0., 1.);
          float radialW = smoothstep(.10, .60, rad);
          float nearW = 1. - smoothstep(2., 38., z);
          float farW = smoothstep(120., 500., z) * .35;
          float wgt = clamp(radialW * (.34 + .78 * nearW) + radialW * farW * .4, 0., 1.3);
          float sharp = 0.;
          if(uFP > .5){
            sharp = max(sharp, 1. - smoothstep(1.15, 2.2, z));
          } else if(uCarR.x > 0.){
            vec2 e = (v - uCarC) / uCarR;
            float ell = 1. - smoothstep(.62, 1., dot(e, e));
            float zin = smoothstep(uCarZ.x - 1.6, uCarZ.x + .6, z) * (1. - smoothstep(uCarZ.y - .6, uCarZ.y + 1.6, z));
            sharp = max(sharp, ell * zin);
          }
          float turnW = clamp(length(uTurn), 0., 1.) * smoothstep(.04, .5, rad);
          float edgeD = min(min(v.x, 1. - v.x), min(v.y, 1. - v.y));
          float ef = mix(.3, 1., smoothstep(0., .055, edgeD));
          vec2 tang = vec2(-dir.y, dir.x);
          vec2 off = (dir * (uAmt * wgt * .052) + (tang * uTurn.x + vec2(0., 1.) * uTurn.y) * turnW * .030) * ef * (1. - sharp);
          if(dot(off, off) < 1e-9){ gl_FragColor = base; return; }
          float ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy + vec2(mod(uTime * 47., 173.), mod(uTime * 31., 149.)), vec2(.06711056, .00583715))));
          float wb = 1. / (1. + max(base.r, max(base.g, base.b)) * 2.);
          vec3 col = base.rgb * wb;
          float ws = wb;
          vec2 px = 1. / vec2(textureSize(tD, 0)), od = normalize(off / px) * px * 1.5;
          for(int i = 0; i < TAPS; i++){
            float tt = (float(i) + ph) / float(TAPS) - .5;
            vec2 suv = (floor(clamp(v + off * tt, vec2(.0015), vec2(.9985)) / px) + .5) * px;
            float zs = max(linZ(suv), linZ(suv + od * sign(tt))); // a pixel on an edge already holds some of what is behind it
            float dw = 1. - smoothstep(2.5, 11., abs(zs - z));
            if(z > 400. && zs > 400.) dw = 1.;
            vec3 cs = texture2D(tC, suv).rgb;
            dw /= 1. + max(cs.r, max(cs.g, cs.b)) * 2.;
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

  setBlur(amt, yawRate, pitchRate, car, fp, t) {
    const u = this.material.uniforms, cam = this.cam;
    u.uAmt.value = amt;
    u.uTime.value = t;
    u.uFP.value = fp ? 1 : 0;
    u.uN.value = cam.near;
    u.uF.value = cam.far;
    u.uAsp.value = cam.aspect;
    u.uTurn.value.set(THREE.MathUtils.clamp(yawRate || 0, -3, 3) * .4, THREE.MathUtils.clamp(pitchRate || 0, -3, 3) * .4);
    const vp = u.uVP.value;
    vp.set(.5, .5);
    if (car && Math.hypot(car.vx || 0, car.vz || 0) > 1) {
      V_MB.set(car.x + car.vx * 4, cam.position.y, car.z + car.vz * 4).project(cam);
      if (V_MB.z < 1 && V_MB.z > -1 && Number.isFinite(V_MB.x)) vp.set(THREE.MathUtils.clamp(V_MB.x * .5 + .5, .12, .88), THREE.MathUtils.clamp(V_MB.y * .5 + .5, .15, .85));
    }
    const cc = u.uCarC.value, cr = u.uCarR.value, cz = u.uCarZ.value;
    cr.set(0, 0);
    if (car && !fp) {
      V_MB.set(car.x, .75, car.z);
      const dist = Math.max(1, cam.position.distanceTo(V_MB));
      const th = Math.tan(THREE.MathUtils.degToRad(cam.fov * .5));
      V_MB.project(cam);
      if (V_MB.z < 1 && Number.isFinite(V_MB.x)) {
        cc.set(V_MB.x * .5 + .5, V_MB.y * .5 + .5);
        cr.set(
          THREE.MathUtils.clamp((car.spec.width * .5 + .3) / (2 * dist * th * cam.aspect) * 1.3, .05, .5),
          THREE.MathUtils.clamp((car.spec.height * .55 + .3) / (2 * dist * th) * 1.35, .05, .5));
        cz.set(dist - car.spec.length * .75, dist + car.spec.length * .75);
      }
    }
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

const V_MB = new THREE.Vector3();
const V_FWD = new THREE.Vector3();
const V_SUN = new THREE.Vector3();
