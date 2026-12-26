// Screen-space GTAO + sun contact shadows: half resolution, edge-aware bilateral blur, cool shadow bounce.
import * as THREE from 'three';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = 'uniform highp sampler2D tD;uniform float n,f;uniform vec2 px,pj;float Z(vec2 u){float d=textureLod(tD,u,0.).r;return n*f/(f-d*(f-n));}vec3 P(vec2 u){float z=Z(u);return vec3((u*2.-1.)*pj*z,z);}';

// Capture the scene once. Later passes must keep this depth attachment even as
// EffectComposer alternates between its two colour buffers.
const V0 = new THREE.Vector3();

// Contact shade under people and cars. Screen-space AO only sees what is on screen and reaches a few dozen
// centimetres, so tyres and feet in open shade floated. The nearest few get a soft footprint on the ground below them.
const NC = 16;
const CONTACT = `uniform mat4 uCamW; uniform vec4 uC[${NC}], uE[${NC}]; uniform int uCN;
  float contact(vec3 w){
    float open = 1.;
    for(int i = 0; i < ${NC}; i++){
      if(i >= uCN) break;
      vec3 d = w - uC[i].xyz; vec4 e = uE[i]; float R = e.x + e.y + .7; if(d.y > .7 || d.y < -.4 || dot(d.xz, d.xz) > R * R) continue; // R grows with a bus
      float sn = uC[i].w, cs = e.w; // the way it faces
      vec2 q = abs(vec2(d.x * cs - d.z * sn, d.x * sn + d.z * cs)); // across and along
      float r = e.z > .5 ? .4 : min(e.x, e.y); vec2 o = q - (e.xy - r);
      float sd = length(max(o, 0.)) + min(max(o.x, o.y), 0.) - r, k;
      if(e.z > .5){
        vec2 wq = q - vec2(e.x - .16, e.y * .63); // the four places where rubber meets the ground
        k = max(.86 * (1. - smoothstep(-.4, .6, sd)), .97 * exp(-dot(wq, wq) * 8.)) * (1. - smoothstep(.12, .7, d.y));
      } else k = .9 * (1. - smoothstep(-.14, .42, sd)) * (1. - smoothstep(.08, .4, d.y));
      open *= 1. - k;
    }
    return open;
  }`;

export class Occlusion extends RenderPass {
  constructor(scene, cam, samples, taps = 12) {
    super(scene, cam);
    this.needsSwap = true;
    this.capture = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType, samples, stencilBuffer: true, resolveStencilBuffer: false, // the ground is shaded once per pixel with it
      depthTexture: Object.assign(new THREE.DepthTexture(4, 4, THREE.UnsignedInt248Type), { format: THREE.DepthStencilFormat }),
    });
    this.cam = cam;
    this.sunView = new THREE.Vector3(0, 1, 0);
    this.sunVis = 1;
    this.lamp = new THREE.Vector4(); // the nearest street lamp, seen from the camera, and how strongly it throws shadows

    const u = () => ({
      tD: { value: null },
      tA: { value: null },
      tC: { value: null },
      n: { value: .1 },
      f: { value: 1 },
      px: { value: new THREE.Vector2() },
      pj: { value: new THREE.Vector2() },
      dir: { value: new THREE.Vector2() },
      uSunV: { value: this.sunView },
      uSunVis: { value: 1 },
      uNt: { value: 0 },
      uLamp: { value: this.lamp },
    });

    const m = (fs, D) => new THREE.ShaderMaterial({
      uniforms: u(),
      vertexShader: VS,
      fragmentShader: fs,
      ...(D ? { defines: D } : {}),
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this.ao = m(`varying vec2 v; uniform vec3 uSunV; uniform vec4 uLamp; uniform float uSunVis; ${DEPTH} ${CONTACT}
      void main(){
        vec3 p = P(v);
        if(p.z > 165.){ gl_FragColor = vec4(1., 1., 0., 1.); return; }
        vec3 a = P(v + vec2(px.x, 0.)) - p, b = p - P(v - vec2(px.x, 0.));
        vec3 c = P(v + vec2(0., px.y)) - p, d = p - P(v - vec2(0., px.y));
        vec3 N = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
        if(N.z > 0.) N = -N;

        // Interleaved gradient noise for jittering taps cleanly
        float ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        float an0 = ph * 6.283185;
        float o = 0.;
        for(int i = 0; i < TAPS; i++){
          float t = (float(i) + .5) / float(TAPS);
          // Spend more of the same spiral inside a kerb width. Keep the outer reach for vehicles.
          float R = mix(.065, 1.6, t * t);
          float an = an0 + float(i) * 2.399963;
          vec2 q = v + vec2(cos(an), sin(an)) * R / (pj * p.z * 2.);
          vec3 w = P(q) - p;
          float l2 = dot(w, w);
          float fall = 1. - smoothstep(R * R * .85, R * R * 3.4, l2);
          float nd = max(0., dot(w, N) - .018 - .0012 * p.z);
          o += nd / (l2 + .029) * fall * (.54 + R * .43);
        }
        float ao = pow(clamp(1. - o * 2.8 / float(TAPS), 0., 1.), 1.2);
        ao = mix(ao, 1., smoothstep(95., 165., p.z));
        ao = mix(1., ao, mix(.5, 1., smoothstep(.8, 2.6, p.z))); // inside a car everything is close: half strength there

        // Screen-space sun contact shadow raymarch (tight, millimeter-accurate wheel/foot/curb grounding)
        float cs = 1.;
        if(uSunVis > .02 && p.z < 75.){
          float maxLen = mix(.65, 1.15, clamp(p.z / 40., 0., 1.));
          float hit = 0.;
          for(int i = 0; i < 6; i++){
            float st = (float(i) + .25 + ph * .75) / 6.0 * maxLen;
            vec3 rp = p + uSunV * st;
            if(rp.z <= .15) break;
            vec2 ruv = (rp.xy / (pj * rp.z)) * .5 + .5;
            if(ruv.x < 0. || ruv.x > 1. || ruv.y < 0. || ruv.y > 1.) break;
            float dz = rp.z - Z(ruv);
            float bias = .018 + .0018 * rp.z;
            float thick = .22 + .012 * rp.z;
            if(dz > bias && dz < thick){
              hit = max(hit, 1. - float(i) / 6.5);
            }
          }
          cs = 1. - hit * uSunVis * (1. - smoothstep(45., 75., p.z));
        }

        // By night the nearest street lamp throws the shadow instead: longer, and softer the further it falls
        if(uLamp.w > .02 && p.z < 60.){
          vec3 tl = uLamp.xyz - p; float ld = length(tl), k = uLamp.w * (1. - smoothstep(9., 24., ld)) * max(0., dot(N, vec3(tl.xy, tl.z) / ld)) ; tl /= ld;
          if(k > .02){ float hit = 0.; for(int i = 0; i < 10; i++){
            float fi = (float(i) + .2 + ph * .8) / 10., st = fi * fi * min(3.6, ld * .8) + .03; vec3 rp = p + tl * st; if(rp.z <= .15) break;
            vec2 ruv = rp.xy / (pj * rp.z) * .5 + .5; if(ruv.x < 0. || ruv.x > 1. || ruv.y < 0. || ruv.y > 1.) break;
            float dz = rp.z - Z(ruv); if(dz > .02 + .0025 * rp.z && dz < .5 + .05 * rp.z){ hit = 1. - fi * .45; break; }
          } cs = min(cs, 1. - hit * min(1., k * 1.5)); }
        }

        if(p.z < 60.) ao *= contact((uCamW * vec4(p.x, p.y, -p.z, 1.)).xyz);

        gl_FragColor = vec4(ao, cs, 0., 1.);
      }`, { TAPS: taps });

    this.bl = m(`varying vec2 v; uniform sampler2D tA; uniform vec2 dir; ${DEPTH}
      void main(){
        float z = Z(v), w = 0.;
        vec2 s = vec2(0.);
        for(int i = -3; i <= 3; i++){
          vec2 u = v + dir * float(i);
          float k = exp(-float(i * i) * .15) * exp(-abs(Z(u) - z) * 7. / (.35 + z * .05));
          s += texture2D(tA, u).rg * k;
          w += k;
        }
        gl_FragColor = vec4(s / max(w, 1e-4), 0., 1.);
      }`);

    this.mx = m(`varying vec2 v; uniform sampler2D tC, tA; uniform float uSunVis, uNt;
      void main(){
        vec4 c = texture2D(tC, v);
        vec2 oc = texture2D(tA, v).rg;
        float ao = oc.r;
        float cs = mix(1., oc.g, .56 * uSunVis);
        float l = dot(c.rgb, vec3(.3, .59, .11));
        vec3 aoTint = mix(mix(vec3(.17, .155, .15), vec3(.11, .15, .23), uNt), vec3(1.), ao);
        float strength = .92 - .36 * smoothstep(1.2, 3.2, l);
        vec3 res = c.rgb * mix(vec3(1.), aoTint, strength) * cs;
        gl_FragColor = vec4(res, c.a);
      }`);

    this.far = new Float32Array(NC); this.nc = 0;
    Object.assign(this.ao.uniforms, { uCamW: { value: new THREE.Matrix4() }, uCN: { value: 0 }, uC: { value: Array.from({ length: NC }, () => new THREE.Vector4()) }, uE: { value: Array.from({ length: NC }, () => new THREE.Vector4()) } });

    const T = () => new THREE.WebGLRenderTarget(4, 4, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: false });
    this.a = T();
    this.b = T();
    this.q = new FullScreenQuad();
  }

  // lamp: the nearest street lamp at night, or nothing
  setSun(sunWorldDir, vis, lamp, k = 0) {
    if (lamp && k > .02) { V0.set(lamp.x, lamp.y, lamp.z).applyMatrix4(this.cam.matrixWorldInverse); this.lamp.set(V0.x, V0.y, -V0.z, k); } else this.lamp.w = 0;
    this.sunVis = vis; this.shade = Math.max(vis, k);
    if (vis > 0.01) {
      const v = V0.copy(sunWorldDir).transformDirection(this.cam.matrixWorldInverse);
      this.sunView.set(v.x, v.y, -v.z).normalize();
    }
  }

  // keep the NC nearest to the camera. kind: 0 a person, 1 a car
  touch(x, y, z, yaw, w, l, kind, reach) {
    const e = this.cam.matrixWorld.elements, d = (x - e[12]) ** 2 + (z - e[14]) ** 2;
    if (d > reach * reach) return;
    const far = this.far; let i = this.nc;
    if (i >= NC) { i = 0; for (let k = 1; k < NC; k++) if (far[k] > far[i]) i = k; if (d >= far[i]) return; } else this.nc++;
    far[i] = d; this.ao.uniforms.uC.value[i].set(x, y, z, Math.sin(yaw)); this.ao.uniforms.uE.value[i].set(w, l, kind, Math.cos(yaw));
  }

  // every frame, with nothing new allocated: who is standing near enough to need shade underneath
  contacts(G) {
    this.nc = 0;
    if (!G.inside) {
      const me = G.me?.group; if (me?.visible && !G.player.car) this.touch(me.position.x, me.position.y, me.position.z, 0, .17, .17, 0, 30);
      for (const p of G.peds.list) { const g = p.c?.group; if (g?.visible) this.touch(g.position.x, g.position.y, g.position.z, 0, .17, .17, 0, 30); }
      for (const c of G.traffic.cars) { if (c === G.player.car && G.fp) continue; const s = c.spec; if (s.twoWheeler) this.touch(c.x, c.y || 0, c.z, c.yaw, .22, s.length * .46, 0, 40); else this.touch(c.x, c.y || 0, c.z, c.yaw, s.width * .5, s.length * .5, 1, 55); }
      const lots = G.props.clutter?.lots;
      for (const id in lots) {
        const L = lots[id]; if (!L.n) continue;
        if (!L.half) { const g = L.near.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; L.half = [Math.min(1.2, (b.max.x - b.min.x) / 2), Math.min(3.4, (b.max.z - b.min.z) / 2)]; }
        for (let i = 0, o = 0; i < L.n; i++, o += 16) this.touch(L.m[o + 12], L.m[o + 13], L.m[o + 14], Math.atan2(L.m[o + 8], L.m[o + 10]), L.half[0], L.half[1], 1, 55);
      }
    }
    this.ao.uniforms.uCN.value = this.nc;
  }

  setSize(w, h) {
    this.capture.setSize(w, h);
    this.w = Math.max(2, w >> 1);
    this.h = Math.max(2, h >> 1);
    this.a.setSize(this.w, this.h);
    this.b.setSize(this.w, this.h);
  }

  render(r, out) {
    const inp = this.capture;
    this.onScene?.(true); super.render(r, out, inp); this.onScene?.(false);
    const c = this.cam, d = inp.depthTexture, th = Math.tan(c.fov * Math.PI / 360);
    for (const m of [this.ao, this.bl]) {
      const u = m.uniforms;
      u.tD.value = d;
      u.n.value = c.near;
      u.f.value = c.far;
      u.px.value.set(1 / this.w, 1 / this.h);
      u.pj.value.set(th * c.aspect, th);
    }
    this.ao.uniforms.uSunVis.value = this.sunVis; this.ao.uniforms.uCamW.value.copy(c.matrixWorld);
    this.mx.uniforms.uSunVis.value = this.shade ?? this.sunVis; this.mx.uniforms.uNt.value = this.night || 0;

    const go = (m, t) => { this.q.material = m; r.setRenderTarget(t); this.q.render(r); };
    go(this.ao, this.a);
    this.bl.uniforms.tA.value = this.a.texture;
    this.bl.uniforms.dir.value.set(1 / this.w, 0);
    go(this.bl, this.b);
    this.bl.uniforms.tA.value = this.b.texture;
    this.bl.uniforms.dir.value.set(0, 1 / this.h);
    go(this.bl, this.a);
    if (this.direct) return; // the finishing pass applies it
    this.mx.uniforms.tC.value = inp.texture;
    this.mx.uniforms.tA.value = this.a.texture;
    go(this.mx, this.renderToScreen ? null : out);
  }

  dispose() {
    for (const o of [this.capture, this.a, this.b, this.ao, this.bl, this.mx, this.q]) o.dispose();
  }
}

