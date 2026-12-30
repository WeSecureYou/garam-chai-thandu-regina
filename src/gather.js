// Draws small, shows large: the camera is moved by a fraction of a pixel each frame, and the last frames, moved along with
// the picture, are gathered into one of the screen's own size. Four steps:
// 1. how every spot moved since the last frame: from the depth and the two cameras, for cars and people from their own way;
//    also what was hidden before, and how long each spot has been gathered (at the small size);
// 2. what has no depth of its own (snow, rain, spray) is marked, so that it neither fades nor leaves a trail;
// 3. the new small picture is laid into the big one (Lanczos), the old one held to the colours around the spot;
// 4. fine contrast is brought back on the way to the screen.
// The weights of step 3, the box that holds the old picture and the nearest-depth motion are after AMD's FSR 3.1 (FidelityFX SDK,
// (c) Advanced Micro Devices, Inc., MIT) as ported in RaySynapse (MIT); the check for what was hidden is after three.js' TRAANode (MIT)
// and Overclock.js (MIT), rewritten for WebGL2.
// The one switch: G.share. ?gather=0 is the picture without it, ?gather=0.8 draws at that share. Only on fine screens, never on Low.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const ask = new URLSearchParams(location.search).get('gather');
export const SHARE = ask === null ? .67 : Math.min(1, +ask || 0); // 0: off

const PH = 32, JX = new Float32Array(PH), JY = new Float32Array(PH), MOST = 64, W = 52; // people and cars at most, numbers for each
{ const h = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }; for (let i = 0; i < PH; i++) { JX[i] = h(i + 1, 2) - .5; JY[i] = h(i + 1, 3) - .5; } }

const VS = 'void main(){gl_Position=vec4(position.xy,0.,1.);}', RAW = { depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending };
// what a spot of this frame was in the last one. xy: way back in the picture, z: how far away (below nothing: moves by itself), w: share of the new picture (1: nothing older)
const WAY = `uniform highp sampler2D tD, tP; uniform vec2 s, j, nf; uniform vec3 uK; uniform float uOld; uniform mat4 uRe;
  float lin(float d){ return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
  float near(out vec4 at){ // the nearest of five: an edge moves with what is in front
    ivec2 i = ivec2(gl_FragCoord.xy), e = ivec2(s) - 1, o = ivec2(0); float d = texelFetch(tD, i, 0).r, q;
    q = texelFetch(tD, clamp(i + ivec2(-1, -1), ivec2(0), e), 0).r; if(q < d){ d = q; o = ivec2(-1, -1); }
    q = texelFetch(tD, clamp(i + ivec2(1, -1), ivec2(0), e), 0).r; if(q < d){ d = q; o = ivec2(1, -1); }
    q = texelFetch(tD, clamp(i + ivec2(-1, 1), ivec2(0), e), 0).r; if(q < d){ d = q; o = ivec2(-1, 1); }
    q = texelFetch(tD, clamp(i + ivec2(1, 1), ivec2(0), e), 0).r; if(q < d){ d = q; o = ivec2(1, 1); }
    at = vec4((gl_FragCoord.xy + vec2(o)) / s * 2. - 1., d * 2. - 1., 1.); return d;
  }
  vec4 way(vec4 at, vec4 was, float d, float least){
    float z = lin(d), z0 = was.w * z; vec2 u = gl_FragCoord.xy / s - j / s, mv = was.xy / was.w * .5 + .5 - (at.xy * .5 + .5 - j / s), h = u + mv;
    float n = 0.;
    if(was.w > 0. && h.x > 0. && h.y > 0. && h.x < 1. && h.y < 1.){
      n = 6.;
      if(uOld > .5){
        vec2 q = h * s - .5; ivec2 i = ivec2(floor(q)), e = ivec2(s) - 1;
        vec2 a = texelFetch(tP, clamp(i, ivec2(0), e), 0).zw, b = texelFetch(tP, clamp(i + ivec2(1, 0), ivec2(0), e), 0).zw, c = texelFetch(tP, clamp(i + ivec2(0, 1), ivec2(0), e), 0).zw, k = texelFetch(tP, clamp(i + 1, ivec2(0), e), 0).zw;
        vec2 f = q - vec2(i); float w = f.x < .5 ? (f.y < .5 ? a.y : c.y) : (f.y < .5 ? b.y : k.y);
        n = 1. / max(w, .01); float zp = max(max(abs(a.x), abs(b.x)), max(abs(c.x), abs(k.x)));
        if(z0 > zp * 1.05 + .12){ // everything seen there was nearer: this spot was hidden, if what hid it moved against it. A leaf the shake just missed did not (after Overclock's history.js, MIT)
          vec4 g = uRe * vec4(at.xy, (nf.y - nf.x * nf.y / zp) / (nf.y - nf.x) * 2. - 1., 1.);
          if(min(min(a.x, b.x), min(c.x, k.x)) < 0. || g.w <= 0. || length((g.xy / g.w - was.xy / was.w) * .5 * s) > .4) n = 0.;
        }
      }
    }
    float go = length(mv * uK.xy); n = min(n, mix(uK.z, 7., clamp(go / 16., 0., 1.)));
    return vec4(clamp(mv, -2., 2.), min(z, 9000.), max(1. / (n + 1.), least));
  }`;
const MOVE = `${WAY} uniform float uGlass;
  void main(){ vec4 at; float d = near(at); gl_FragColor = way(at, uRe * at, d, lin(d) > 1.5 ? uGlass : 0.); }`;
const BOXV = `attribute vec4 a0,a1,a2,a3,b0,b1,b2,b3,c0,c1,c2,c3,h; flat varying mat4 vA, vB; flat varying vec4 vH;
  void main(){ vA = mat4(a0,a1,a2,a3); vB = mat4(b0,b1,b2,b3); vH = h; gl_Position = mat4(c0,c1,c2,c3) * vec4(position.x * h.x, (position.y + 1.) * h.y + .02, position.z * h.z, 1.); gl_Position.z = 0.; }`;
const BOXF = `flat varying mat4 vA, vB; flat varying vec4 vH; ${WAY}
  void main(){ vec4 at; float d = near(at); vec4 p = vA * at; vec3 q = p.xyz / p.w, a = abs(q - vec3(0., vH.y + .04, 0.)) - vH.xyz;
    if(max(a.x, max(a.y, a.z)) > 0.) discard;
    float least = vH.w < .5 ? .16 : vH.w < 1.5 ? (q.y < .74 && abs(q.x) > vH.x - .5 ? .28 : 0.) : .14; // limbs, wheels, and hands and wipers in the cabin have a way of their own
    gl_FragColor = way(at, vB * at, d, least); gl_FragColor.z *= -1.; }`; // below nothing: something that moves by itself

const LAY = `uniform sampler2D tC, tH; uniform highp sampler2D tM; uniform vec2 s, j, o; uniform float uN, uB;
  vec3 Y(vec3 c){ return vec3(dot(c, vec3(.25, .5, .25)), .5 * (c.r - c.b), dot(c, vec3(-.25, .5, -.25))); }
  vec3 R(vec3 c){ float t = c.x - c.z; return vec3(t + c.y, c.x + c.z, t - c.y); }
  float L2(float x){ x = min(x, 4.); float a = .4 * x - 1., b = .25 * x - 1.; return (1.5625 * a * a - .5625) * b * b; }
  vec3 old(vec2 u){ // Catmull-Rom in five reads
    vec2 p = u * o, b = floor(p - .5) + .5, f = p - b, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f);
    vec2 w = w1 + w2, m = (b + w2 / w) / o, a = (b - 1.) / o, z = (b + 2.) / o; float k0 = w.x * w0.y, k1 = w0.x * w.y, k2 = w.x * w.y, k3 = w3.x * w.y, k4 = w.x * w3.y;
    return max((textureLod(tH, vec2(m.x, a.y), 0.).rgb * k0 + textureLod(tH, vec2(a.x, m.y), 0.).rgb * k1 + textureLod(tH, m, 0.).rgb * k2 + textureLod(tH, vec2(z.x, m.y), 0.).rgb * k3 + textureLod(tH, vec2(m.x, z.y), 0.).rgb * k4) / (k0 + k1 + k2 + k3 + k4), 0.);
  }
  void main(){
    vec2 v = gl_FragCoord.xy / o, p = v * s; ivec2 e = ivec2(s) - 1, c = clamp(ivec2(floor(p + j)), ivec2(0), e); vec2 d0 = vec2(c) + .5 - j - p;
    vec4 m = texelFetch(tM, c, 0); float n = 1. / m.w - 1., young = 1. - clamp(n * .25, 0., 1.), go = length(m.xy * o), b = mix(uB, 1.15, max(young, clamp(go / 3., 0., 1.))), ws = 0., vs = 0.;
    vec3 col = vec3(0.), m1 = vec3(0.), m2 = vec3(0.), lo = vec3(9.), hi = vec3(-9.);
    for(int i = 0; i < 5; i++){ // the spot and its four neighbours; all nine looked the same and cost 0.9 ms more
      ivec2 k = i == 0 ? ivec2(0) : i < 3 ? ivec2(i * 2 - 3, 0) : ivec2(0, i * 2 - 7);
      vec3 t = Y(texelFetch(tC, clamp(c + k, ivec2(0), e), 0).rgb); vec2 d = d0 + vec2(k); float q = dot(d, d), w = L2(q * b * b), g = exp(-2.3 * q);
      col += t * w; ws += w; m1 += t * g; m2 += t * t * g; vs += g; lo = min(lo, t); hi = max(hi, t);
    }
    m1 /= vs; vec3 sd = sqrt(max(m2 / vs - m1 * m1, 0.)); float conf = max(ws, 0.);
    col = mix(conf > .02 ? clamp(col / ws, lo, hi) : m1, m1, young * .8); // nothing older: the soft mean, or leaves and twigs get a rim of lone dots
    if(n > .001){
      float tight = max(young, clamp(go / 14., 0., 1.)); vec3 h = Y(old(v + m.xy)), k = max(sd, .0015) * vec3(1.5, 1., 1.) * mix(3., 1.35, tight), t = (h - m1) / k; float l = length(t);
      if(l > 1.) h = mix(h, m1 + t / l * k, max(tight, 1. - .75 * smoothstep(6., 14., n))); // a line thinner than a pixel is missed by every other frame: standing still it is let go slowly, what really changed is gone in a tenth of a second
      col = mix(h, col, conf / (conf + n * uN));
    }
    float ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy + j * 91., vec2(.06711056, .00583715)))) - .5;
    gl_FragColor = vec4(clamp(R(col), 0., 1.) + ph / 1023., 1.);
  }`;
const SHOW = `uniform sampler2D t; uniform float uS, uF;
  void main(){
    ivec2 i = ivec2(gl_FragCoord.xy), e = textureSize(t, 0) - 1; vec3 c = texelFetch(t, i, 0).rgb, a = texelFetch(t, min(i + ivec2(1, 0), e), 0).rgb, b = texelFetch(t, max(i - ivec2(1, 0), ivec2(0)), 0).rgb, u = texelFetch(t, min(i + ivec2(0, 1), e), 0).rgb, d = texelFetch(t, max(i - ivec2(0, 1), ivec2(0)), 0).rgb;
    const vec3 K = vec3(.299, .587, .114); float m = dot(c, K), la = dot(a, K), lb = dot(b, K), lu = dot(u, K), ld = dot(d, K), lo = min(m, min(min(la, lb), min(lu, ld))), hi = max(max(m, 1e-3), max(max(la, lb), max(lu, ld)));
    float w = -uS * sqrt(clamp(min(lo, 1. - hi) / hi, 0., 1.)), l = (m + w * (la + lb + lu + ld)) / (1. + 4. * w);
    float ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uF * 5.588, vec2(.06711056, .00583715)))) - .5;
    gl_FragColor = vec4(c + clamp(l - m, -.1, .1) + ph / 255., 1.);
  }`;

// A picture drawn small picks its surfaces' small copies too, and no gathering brings back what was never read. While this is on,
// every material built reads one step finer (as AMD and Epic ask for); the shake turns the sparkle of that into detail.
let finer = 0;
const args = (s, i) => { const cut = []; let d = 1; for (; i < s.length; i++) { const c = s[i]; if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') { if (!--d) return [cut, i]; } else if (c === ',' && d === 1) cut.push(i); } return [cut, -1]; };
export function fine(src, by) {
  const re = /\btexture(2D|Grad)?\(\s*(\w+)/g, b = by.toFixed(2), k = (2 ** by).toFixed(3), put = []; let m;
  while ((m = re.exec(src))) {
    if (/shadow/i.test(m[2])) continue; const [cut, end] = args(src, m.index + m[0].indexOf('(') + 1); if (end < 0) continue;
    if (m[1] === 'Grad') { if (cut.length === 3) put.push([cut[1] + 1, k + '*('], [cut[2], ')'], [cut[2] + 1, k + '*('], [end, ')']); } else if (cut.length === 1) put.push([end, ',' + b]);
  }
  if (!put.length) return src; put.sort((p, q) => p[0] - q[0]); let out = '', at = 0; for (const [i, t] of put) { out += src.slice(at, i) + t; at = i; } return out + src.slice(at);
}
function hook(gl) { if (gl.__finer) return; gl.__finer = 1; const set = gl.shaderSource; gl.shaderSource = (s, t) => set.call(gl, s, finer && t.includes('#define varying in') ? fine(t, finer) : t); }

const M = new THREE.Matrix4(), A = new THREE.Matrix4(), B = new THREE.Matrix4(), CP = new THREE.Vector3(), CQ = new THREE.Quaternion(), SC = new THREE.Vector3();

export class Gather extends Pass {
  // G: the game; its Occlusion pass owns the picture and the depth this one reads
  constructor(G) {
    super(); hook(G.r.getContext()); finer = Math.max(-1.2, Math.log2(G.share) - .1); this.G = G; this.cam = G.cam; this.needsSwap = false; this.f = 0; this.fresh = 1; this.warm = 0; this.jx = this.jy = 0; this.w = this.h = 1;
    this.was = { p: new THREE.Vector3(), q: new THREE.Quaternion(), vp: new THREE.Matrix4(), fp: 0, inside: null, fov: 0 }; this.vp = new THREE.Matrix4(); this.vj = new THREE.Matrix4(); this.ji = new THREE.Matrix4(); this.pi = new THREE.Matrix4(); this.seen = new WeakMap();
    const mv = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    const big = () => { const t = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); t.texture.internalFormat = 'RGB10_A2'; t.texture.type = 'UNSIGNED_INT_2_10_10_10_REV'; return t; }; // ten bits: with eight, slow changes stop short and leave bands
    this.m = [mv(), mv()]; this.o = [big(), big()];
    const s = { value: new THREE.Vector2(4, 4) }, j = { value: new THREE.Vector2() }, way = { tD: { value: null }, tP: { value: null }, s, j, nf: { value: new THREE.Vector2(.1, 100) }, uK: { value: new THREE.Vector3(4, 4, 32) }, uOld: { value: 0 }, uRe: { value: new THREE.Matrix4() } }; this.way = way;
    const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ ...RAW, vertexShader: VS, fragmentShader, uniforms });
    this.move = mat(MOVE, { ...way, uGlass: { value: 0 } });
    this.lay = mat(LAY, { tC: { value: null }, tH: { value: null }, tM: { value: null }, s, j, o: { value: new THREE.Vector2(4, 4) }, uN: { value: .28 }, uB: { value: 1.9 } });
    this.show = mat(SHOW, { t: { value: null }, uS: { value: .15 }, uF: { value: 0 } });
    // one box for each moving car or person: only the part of the picture it covers is touched
    const box = new THREE.BoxGeometry(2, 2, 2), g = new THREE.InstancedBufferGeometry(); g.index = box.index; g.setAttribute('position', box.attributes.position);
    this.buf = new THREE.InstancedInterleavedBuffer(this.arr = new Float32Array(MOST * W), W, 1).setUsage(THREE.DynamicDrawUsage); let at = 0; for (const n of 'a0,a1,a2,a3,b0,b1,b2,b3,c0,c1,c2,c3,h'.split(',')) { g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, at)); at += 4; } g.instanceCount = 1;
    this.boxes = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...RAW, vertexShader: BOXV, fragmentShader: BOXF, uniforms: way, side: THREE.BackSide })); this.boxes.frustumCulled = false;
    // the weather's own shapes once more, into the share alone
    this.air = new THREE.Scene(); this.air.matrixWorldAutoUpdate = false; this.pairs = []; const S = G.sky;
    for (const o of [S.snow, S.rainM, S.splash, S.dust, S.drift]) {
      if (!o) continue; const a = o.material, i = a.fragmentShader.lastIndexOf('}');
      const c = new o.constructor(o.geometry, new THREE.ShaderMaterial({ uniforms: { ...a.uniforms, tDz: way.tD }, vertexShader: a.vertexShader, side: a.side, depthTest: false, depthWrite: false, toneMapped: false, transparent: true,
        fragmentShader: 'uniform highp sampler2D tDz;\n' + a.fragmentShader.slice(0, i) + '\nif(gl_FragCoord.z > texelFetch(tDz, ivec2(gl_FragCoord.xy), 0).r) discard; gl_FragColor = vec4(0., 0., 0., min(.85, gl_FragColor.a * 1.6));\n}',
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, blendEquation: THREE.AddEquation, blendEquationAlpha: THREE.MaxEquation }));
      c.frustumCulled = false; this.air.add(c); this.pairs.push([o, c]);
    }
    this.q = new FullScreenQuad();
  }
  setSize(w, h) { w = Math.floor(w); h = Math.floor(h); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.fresh = 1; for (const t of this.m) t.setSize(w, h); this.way.s.value.set(w, h); }

  // around the drawing of the scene itself: a step to the side of less than a pixel. Everything after it works with the still camera.
  shake(on) {
    const c = this.cam, P = c.projectionMatrix, e = P.elements;
    if (!on) { P.elements[8] = this.e8; P.elements[9] = this.e9; c.projectionMatrixInverse.copy(this.pi); return; }
    const k = this.G.r.domElement.height / this.h, i = this.f % Math.max(8, Math.min(PH, Math.ceil(8 * k * k))); this.jx = JX[i]; this.jy = JY[i];
    this.vp.multiplyMatrices(P, c.matrixWorldInverse); this.pi.copy(c.projectionMatrixInverse); this.e8 = e[8]; this.e9 = e[9];
    this.tilt(e); c.projectionMatrixInverse.copy(P).invert(); this.ji.copy(c.projectionMatrixInverse); this.vj.multiplyMatrices(P, c.matrixWorldInverse);
  }
  tilt(e) { e[8] -= 2 * this.jx / this.w; e[9] -= 2 * this.jy / this.h; }

  // kind 0: a person, 1: a car, 2: the car you sit in
  add(g, hx, hy, hz, kind) {
    const now = g.matrixWorld.elements; let s = this.seen.get(g); if (!s) this.seen.set(g, s = { m: new THREE.Matrix4(), f: -9 });
    const was = s.m.elements, on = s.f === this.f - 1; let d = 0; if (on) for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(now[i] - was[i]));
    s.f = this.f;
    if (on && d > 1e-4 && d < 12 && this.n < MOST) {
      const k = this.n++ * W, a = this.arr; M.copy(g.matrixWorld).invert().multiply(this.cam.matrixWorld).multiply(this.ji); M.toArray(a, k);
      A.multiplyMatrices(this.was.vp, s.m).multiply(M).toArray(a, k + 16); B.multiplyMatrices(this.vj, g.matrixWorld).toArray(a, k + 32); a[k + 48] = hx; a[k + 49] = hy; a[k + 50] = hz; a[k + 51] = kind;
    }
    s.m.copy(g.matrixWorld);
  }
  who(c) { if (c?.group?.visible) this.add(c.group, .62, .98, .62, 0); }
  car(c, mine) { const g = c.v?.group, S = c.spec; if (!g || !S || c.gone) return; const x = c.x - CP.x, z = c.z - CP.z; if (x * x + z * z > 26000) return; this.add(g, S.width / 2 + .16, Math.max(S.height, S.width < 1.2 ? 1.95 : 0) / 2 + .08, S.length / 2 + .2, mine ? 2 : 1); }
  movers() {
    const G = this.G, own = G.player.car; this.n = 0; if (own) this.car(own, G.fp);
    for (const c of G.traffic.cars) if (c !== own) this.car(c, false);
    for (const o of G.multi.others.values()) { if (o.v && o.f) this.car(o.f, false); else this.who(o.c); }
    if (!own) this.who(G.me); for (const p of G.peds.list) if (p.dist < 60) this.who(p.c);
  }

  render(r, out, inp) {
    const G = this.G, c = this.cam, cv = r.domElement, W2 = cv.width, H2 = cv.height, w = this.was, way = this.way, m = this.m[this.f & 1], pm = this.m[1 - (this.f & 1)]; let to = this.o[this.f & 1], from = this.o[1 - (this.f & 1)];
    if (to.width !== W2 || to.height !== H2) { to.setSize(W2, H2); from.setSize(W2, H2); w.n = 0; }
    c.matrixWorld.decompose(CP, CQ, SC); const cut = !w.n || CP.distanceTo(w.p) > 9 || CQ.angleTo(w.q) > .6 || w.fp !== !!G.fp || w.inside !== G.inside || Math.abs(w.fov - c.fov) > 12; if (cut) w.vp.copy(this.vp);
    way.tD.value = G.occ.capture.depthTexture; way.tP.value = pm.texture; way.j.value.set(this.jx, this.jy); way.nf.value.set(c.near, c.far); way.uK.value.set(W2, H2, cut ? 0 : 32); way.uOld.value = this.fresh ? 0 : 1;
    way.uRe.value.multiplyMatrices(w.vp, c.matrixWorld).multiply(this.ji); this.move.uniforms.uGlass.value = G.fp && G.player.car && Math.max(G.sky.w.rain || 0, G.sky.w.fall || 0) > .03 ? .2 : 0;
    this.movers(); const first = !this.warm; this.warm = 1; if (first) this.arr.fill(0);
    const auto = r.autoClear; r.autoClear = false;
    this.q.material = this.move; r.setRenderTarget(m); this.q.render(r);
    this.boxes.geometry.instanceCount = first ? 1 : this.n; if (this.n || first) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, Math.max(1, this.n) * W); this.buf.needsUpdate = true; r.render(this.boxes, c); }
    let any = first; for (const p of this.pairs) { const v = p[0].visible && !G.inside; p[1].visible = first || v; if (v) any = true; } // all once behind the loading screen: no shader is built later
    if (any) { const e = c.projectionMatrix.elements; this.tilt(e); r.render(this.air, c); e[8] = this.e8; e[9] = this.e9; }
    const u = this.lay.uniforms; u.tC.value = inp.texture; u.tH.value = from.texture; u.tM.value = m.texture; u.o.value.set(W2, H2); const k = Math.min(1.9, Math.max(1.05, H2 / this.h)); u.uB.value = k; u.uN.value = 1 / (k * k);
    this.q.material = this.lay; r.setRenderTarget(to); this.q.render(r);
    this.show.uniforms.t.value = to.texture; this.show.uniforms.uF.value = this.f % 64; this.q.material = this.show; r.setRenderTarget(this.renderToScreen ? null : out); this.q.render(r);
    r.autoClear = auto; w.p.copy(CP); w.q.copy(CQ); w.vp.copy(this.vp); w.fp = !!G.fp; w.inside = G.inside; w.fov = c.fov; w.n = 1; this.fresh = 0; this.f++;
  }
  dispose() { finer = 0; for (const t of [...this.m, ...this.o, this.move, this.lay, this.show, this.boxes.geometry, this.boxes.material, this.q]) t.dispose(); for (const [, c] of this.pairs) c.material.dispose(); }
}
