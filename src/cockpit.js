// First-person view: on foot at head height, and a real built cabin in every driven vehicle.
// Exported maths (needle/wheel) stay pure so they can be unit-tested in Node without a DOM.
import { FootCam } from './footcam.js';
import * as THREE from 'three';
import { carView } from './carreflection.js';
import { GLASS } from './lights.js';
import { weak } from './power.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEAN } from './lean.js';
import { SZ } from './season.js';
import { CABS } from './carmodels.js';
import { cabinOf, cabin, cabinNight, fitCabin, instruments, navScreen, paintF1Wheel, AMB } from './cabins.js';
import { CabinFX, carCfg, resolveAmbient, driveModeNames } from './cabinfx.js';
import { drawCarPlay } from './carplay.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const angd = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const FONT = '"Hind Vadodara","Baloo Bhai 2",sans-serif';

// ---- pure maths (tested in Node) ----
// Speedometer needle sweeps 270 degrees from the lower-left stop (135 degrees in canvas polar angle, y down).
export function needleAngle01(t01) { return (135 + 270 * clamp(t01)) * Math.PI / 180; }
// Road-wheel steer (radians, about 0.62 at full lock) maps to a steering wheel turning up to 450 degrees each way.
export const WHEEL_MAX = Math.PI * 2.5; // 450 degrees
// Two gloved hands on the F1 grips, merged into one mesh per material: fingers curl round the front, thumbs rest on top.
function gloveParts(black, pad, seam, suit) {
  const M = new Map(), put = (m, g) => { if (!M.has(m)) M.set(m, []); M.get(m).push(g); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const s of [-1, 1]) {
    const P = (x, y, z) => V(s * x, y, z), tube = (m, pts, r, n = 14) => put(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 8)), ball = (m, p, r) => put(m, new THREE.SphereGeometry(r, 8, 6).translate(p.x, p.y, p.z));
    const limb = (m, a, b, r0, r1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 14); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); put(m, g); };
    put(black, new THREE.CapsuleGeometry(.022, .042, 4, 12).scale(1, 1, .8).rotateZ(s * .14).translate(s * .152, -.01, -.012));
    for (let f = 0; f < 4; f++) {
      const y = .022 - f * .0168, r = .0082 - (f === 3 ? .0008 : 0), pts = [P(.156, y - .006, -.02), P(.143, y, -.033), P(.126, y + .001, -.035), P(.111, y, -.025)];
      tube(black, pts, r); ball(black, pts[3], r);
      ball(pad, P(.149, y - .002, -.0345), .0062); // knuckle
      tube(seam, [P(.141, y + .0062, -.038), P(.127, y + .0068, -.0405), P(.116, y + .0055, -.036)], .0008, 8);
    }
    const thumb = [P(.152, .016, -.022), P(.136, .04, -.028), P(.118, .047, -.026), P(.102, .043, -.018)];
    tube(black, thumb, .0098); ball(black, thumb[3], .0098);
    tube(seam, [P(.155, .024, -.028), P(.137, .048, -.035), P(.119, .056, -.033)], .0009);
    tube(pad, [P(.163, .02, -.024), P(.171, -.008, -.026), P(.166, -.038, -.026)], .0055);
    tube(seam, [P(.156, .024, -.029), P(.163, -.006, -.033), P(.156, -.034, -.031)], .0009);
    limb(black, P(.154, -.032, -.016), P(.166, -.056, -.034), .022, .023);
    limb(pad, P(.166, -.056, -.034), P(.178, -.08, -.058), .0265, .027);
    limb(seam, P(.1775, -.079, -.057), P(.1795, -.083, -.061), .0282, .0282);
    limb(suit, P(.178, -.08, -.058), P(.245, -.19, -.21), .029, .045);
  }
  return [...M].map(([m, list]) => { const g = mergeGeometries(list); for (const x of list) x.dispose(); return [m, g]; });
}
export function wheelAngle(steer, lock = 0.62, maxWheel = WHEEL_MAX) { return clamp(steer / (lock || .62), -1, 1) * maxWheel; }
// Rev counter already idles part-way up; keep that floor so a stopped engine still reads alive.
export function rev01(rpm) { return clamp(0.12 + 0.88 * clamp(rpm)); }
export function speedKmh(speedMs) { return Math.abs(speedMs || 0) * 3.6; }
export function speed01(speedMs, topMs) { return clamp(speedKmh(speedMs) / Math.max(20, speedKmh(topMs || 40))); }

// ---- shared procedural painters ----
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function speckle(g, w, h, n, a, seed = 7) {
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = `rgba(255,255,255,${a})`;
  for (let i = 0; i < n; i++) g.fillRect(rnd() * w, rnd() * h, 1.4, 1.4);
  g.fillStyle = `rgba(0,0,0,${a + .04})`;
  for (let i = 0; i < n; i++) g.fillRect(rnd() * w, rnd() * h, 1.4, 1.4);
}
// One small atlas shared by every cabin: dash vinyl, seat cloth, roof liner, carbon, wood, rickshaw pattern, stickers, door cloth.
function makeAtlas() {
  const S = LEAN ? 512 : 1024, c = makeCanvas(S, S / 2), g = c.getContext('2d'), T = S / 4;
  const tile = (i, fn) => { g.save(); g.translate((i % 4) * T, ((i / 4) | 0) * T); g.beginPath(); g.rect(0, 0, T, T); g.clip(); fn(); g.restore(); };
  tile(0, () => { g.fillStyle = '#3b3e45'; g.fillRect(0, 0, T, T); speckle(g, T, T, 900, .05); });
  tile(1, () => { g.fillStyle = '#34383f'; g.fillRect(0, 0, T, T); g.strokeStyle = 'rgba(255,255,255,.06)'; for (let y = 0; y < T; y += 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(T, y); g.stroke(); } speckle(g, T, T, 500, .04, 11); });
  tile(2, () => { g.fillStyle = '#b5b0a4'; g.fillRect(0, 0, T, T); speckle(g, T, T, 400, .05, 13); });
  tile(3, () => { g.fillStyle = '#15161a'; g.fillRect(0, 0, T, T); g.fillStyle = 'rgba(255,255,255,.10)'; for (let y = -T; y < T; y += 14) for (let x = 0; x < T; x += 14) if (((x + y) / 14) % 2 < 1) g.fillRect(x, y, 7, 7); });
  tile(4, () => { g.fillStyle = '#6a4325'; g.fillRect(0, 0, T, T); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${30 + i * 3},18,8,.35)`; g.lineWidth = 1 + (i % 3); g.beginPath(); const y = (i * 37) % T; g.moveTo(0, y); g.bezierCurveTo(T * .3, y + 6, T * .7, y - 6, T, y + 3); g.stroke(); } });
  tile(5, () => { g.fillStyle = '#7c1f3d'; g.fillRect(0, 0, T, T); for (let y = 12; y < T; y += 36) for (let x = ((y / 36) % 2) * 18; x < T; x += 36) { g.fillStyle = '#e9b44c'; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 8, y); g.lineTo(x, y + 8); g.lineTo(x - 8, y); g.fill(); } });
  tile(6, () => {
    g.fillStyle = '#22242a'; g.fillRect(0, 0, T, T);
    const cols = ['#e2483d', '#f2b32b', '#2f9e63', '#3b82c4', '#e9eef4'];
    for (let i = 0; i < 5; i++) { g.fillStyle = cols[i]; g.beginPath(); g.arc(28 + i * 48, 42, 17, 0, 7); g.fill(); }
    g.font = `700 ${T * .13}px ${FONT}`; g.textAlign = 'center';
    g.fillStyle = '#f2b32b'; g.fillText('REGINA', T / 2, T * .48);
    g.fillStyle = '#e9eef4'; g.font = `700 ${T * .1}px ${FONT}`; g.fillText('★ CHAI ★', T / 2, T * .66);
    g.fillStyle = '#e2483d'; for (let x = 16; x < T; x += 32) { g.beginPath(); g.moveTo(x, T * .82); g.lineTo(x + 9, T * .94); g.lineTo(x - 9, T * .94); g.fill(); }
  });
  tile(7, () => { g.fillStyle = '#2d3036'; g.fillRect(0, 0, T, T); g.strokeStyle = 'rgba(0,0,0,.4)'; for (let y = 6; y < T; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(T, y); g.stroke(); } speckle(g, T, T, 400, .04, 17); });
  const tex = canvasTex(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; return tex;
}
function atlasMat(atlas, tile, rough = .9, metal = 0) {
  const t = atlas.clone(); t.needsUpdate = true; t.repeat.set(.25, .5); t.offset.set((tile % 4) * .25, 1 - (((tile / 4) | 0) + 1) * .5);
  return new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: metal });
}
// Glass-edge weather sheets: droplets everywhere, frost creeping in from the edges only.
// Rain on the windscreen. Every bead is a small lens that shows the road upside down. The shader knows the path of each wiper
// blade, so a drop is gone the moment the blade passes and new ones land behind it; outside the wiped arcs the water stays
// and runs off slowly. size: the sheet in metres. wipers: pivot x, pivot y (from the sheet's lower left middle), rest angle, end angle.
const UPY = new THREE.Vector3(0, 1, 0);
function rainGlass(size, wipers) {
  const w = wipers.map(q => new THREE.Vector4(...q));
  return new THREE.ShaderMaterial({
    uniforms: { uS: GLASS.uS, uHas: GLASS.uHas, uRes: GLASS.uRes, uSz: { value: new THREE.Vector2(...size) }, uW0: { value: w[0] }, uW1: { value: w[1] }, uR: { value: new THREE.Vector2(size[1] * .12, size[1] * .93) }, uPh: { value: 0 }, uHz: { value: .6 }, uT: { value: 0 }, uA: { value: 0 }, uF: { value: 0 }, uN: { value: 0 }, uV: { value: 0 }, uHit: { value: 99 }, uHk: { value: 0 }, uHs: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uS; uniform float uHit, uHk, uHs, uHas, uPh, uHz, uT, uA, uF, uN, uV; uniform vec2 uRes, uSz, uR; uniform vec4 uW0, uW1; varying vec2 vU;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      // seconds since a blade last crossed this spot, 99 where none reaches
      float swept(vec2 p, vec4 w){ vec2 d = p - w.xy; float r = length(d), q = (atan(-d.x, d.y) - w.z) / (w.w - w.z); if(r < uR.x || r > uR.y || q < 0. || q > 1.) return 99.;
        float f = acos(1. - 2. * q) / 6.28319; return min(fract(uPh - f), fract(uPh + f)) / uHz; }
      float dryFor(vec2 p){ return min(swept(p, uW0), swept(p, uW1)); }
      vec3 scene(vec2 s){ if(uHas > .5) { vec3 q = texture2D(uS, clamp(s, .01, .99)).rgb; return uHas > 1.5 ? pow(q, vec3(2.2)) : q; } return mix(mix(vec3(.10, .11, .11), vec3(.62, .68, .73), smoothstep(.42, .62, s.y)), mix(vec3(.02), vec3(.05, .055, .07), smoothstep(.42, .62, s.y)), uN); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      // a sheet of water thrown up by a tyre: it bursts, runs down in ropes and stays until the blade takes it
      float sheet(vec2 p){ p.y += uHit * .05; p += uHs * 17.; return vn(p * vec2(7., 4.)) * .5 + vn(p * vec2(26., 11.) + 5.) * .32 + vn(p * vec2(70., 42.)) * .18; }
      // x, y: which way the drop's skin leans; z: how much of the pixel it covers
      vec3 bead(vec2 p, float cell, float fill, float sd, float px){
        vec2 g = p / cell, c = floor(g); float a = h(c + sd), b = h(c + sd + 5.7), k = h(c + sd + 11.3); if(a > fill) return vec3(0.);
        vec2 o = c + .5 + (vec2(b, k) - .5) * .5; float s = dryFor(o * cell), born, r;
        if(s < 50.) { born = b * 1.9 + .08; if(s < born) return vec3(0.); r = min(1., .45 + (s - born) * 1.4) * (.12 + .16 * k); }
        else { float life = 6. + 9. * b, t = fract(uT / life + k); r = smoothstep(0., .12, t) * (.17 + .17 * k); o.y += (uV - .55) * smoothstep(.72, 1., t) * 2.2 * k; r *= 1. - smoothstep(.93, 1., t); }
        vec2 d = (g - o) / max(r, .001); d.x += .16 * sin(d.y * 2.3 + a * 40.); d.y *= .86; float l = length(d), e = px / (cell * max(r, .001)); return vec3(d, 1. - smoothstep(1. - min(e, .6), 1. + e * .3, l)); }
      // snow on warm glass: a flake lands as a soft star, sits a moment and melts; many land in the time between two wipes
      float flake(vec2 p, float cell, float fill, float sd, float px){
        vec2 c = floor(p / cell); float m = 0.; float s = dryFor((c + .5) * cell), k = h(c + sd + 3.1), a = h(c + sd + floor(s > 50. ? uT / (3. + 3. * k) + k : uPh)); if(a > fill) return 0.;
        float age = s > 50. ? fract(uT / (3. + 3. * k) + k) * 6. : s - h(c + sd + 7.7) * 1.5; if(age < 0.) return 0.;
        vec2 d = p / cell - c - .5 - (vec2(h(c + sd), h(c + sd + 9.)) - .5) * .45; float l = length(d), an = atan(d.y, d.x), r = (.17 + .20 * k) * (.86 + .14 * cos(an * 6. + k * 6.)) * smoothstep(0., .06, age), e = px / cell;
        return (1. - smoothstep(r * .45, r + e, l)) * (1. - .75 * smoothstep(1.2, 5., age)); }
      void main(){
        vec2 p = vec2((vU.x - .5) * uSz.x, vU.y * uSz.y), s = gl_FragCoord.xy / uRes; float px = max(length(dFdx(p)), length(dFdy(p))), on = min(1., uA * 1.5), t = dryFor(p);
        vec3 col = vec3(0.); float al = 0.;
        // the thin wet trail right behind the blade, and the blurred film where no blade reaches
        if(t < .34) { vec2 q = p - (swept(p, uW0) < swept(p, uW1) ? uW0.xy : uW1.xy); float r = length(q), n = h(vec2(floor(r * 210.), 3.)) - .5; al = (1. - t / .34) * on * (.16 + .5 * abs(n)); col = scene(s + vec2(n * .02, .008 + n * .03)); }
        else if(t > 50.) { al = .30 * on; col = scene(s + (vec2(h(floor(p * 300.)), h(floor(p * 300.) + 7.)) - .5) * .02); }
        if(uHas < .5) on *= .8; vec3 b = bead(p, .0085, on * .46, 1.3, px); vec3 b2 = bead(p + .31, .0150, on * .30, 4.1, px); if(b2.z > .01) b = b2; b2 = bead(p + .77, .0270, on * (t > 50. ? .34 : .10), 8.6, px); if(b2.z > .01) b = b2;
        if(b.z > .01) { float l = min(1., length(b.xy)), l2 = l * l; vec2 lean = b.xy * (.35 + .65 * l2);
          vec3 q = scene(s - lean * vec2(.075, .17)); q = q * mix(1.12, .48, smoothstep(.62, 1., l)) + scene(vec2(s.x, .8)) * .35 * smoothstep(.35, .8, -b.y) * (1. - smoothstep(.8, 1., l));
          float c = b.z * (uHas > .5 ? .92 : .30 + .45 * smoothstep(.5, 1., l)); col = mix(col * al, q, c) / max(.001, al * (1. - c) + c); al = al * (1. - c) + c; }
        if(uF > .02){
          vec3 white = mix(vec3(.80, .85, .91), vec3(.105, .125, .165), uN); float w = max(max(flake(p, .011, uF * .62, 21.3, px), flake(p + .19, .019, uF * .50, 44.7, px)), flake(p + .53, .034, uF * .26, 71.9, px));
          // where no blade reaches it packs up, thickest along the edges; behind the blades it is swept into a ridge
          if(t > 50.) { float ed = 1. - min(min(vU.x, 1. - vU.x) * uSz.x, min(vU.y, 1. - vU.y) * uSz.y) / .16, n = vn(p * 46.) * .6 + vn(p * 130.) * .4; float k = mix(.80, .52, smoothstep(.25, .9, uF)); w = max(w, smoothstep(k, k + .22, n * .55 + ed * .62) * smoothstep(.08, .45, uF)); }
          w *= .93; col = mix(col * al, white, w) / max(.001, al * (1. - w) + w); al = al * (1. - w) + w; }
        if(uHit < 5. && t > uHit){
          float th = mix(.62, .40, uHk) + uHit * .07, n = sheet(p), m = smoothstep(th, th + .07, n) * smoothstep(5., 3., uHit) * smoothstep(0., .07, uHit + .02);
          if(m > .01){ vec2 gr = vec2(sheet(p + vec2(.004, 0.)) - n, sheet(p + vec2(0., .004)) - n) * 26.; vec3 q = scene(s + clamp(gr * .05, -.14, .14)) * (1. - .34 * smoothstep(.0, 1.1, length(gr)) * (1. - smoothstep(th + .05, th + .14, n))) + scene(vec2(s.x, .85)) * .30 * smoothstep(.25, .9, dot(gr, vec2(-.4, .9))); float c = m * .94; col = mix(col * al, q, c) / max(.001, al * (1. - c) + c); al = al * (1. - c) + c; }
        }
        if(al < .01) discard; gl_FragColor = vec4(col, al);
        #include <colorspace_fragment>
      }`,
  });
}
function glassSheet(frost) {
  const W = LEAN ? 256 : 512, H = W / 2, c = makeCanvas(W, H), g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  let s = frost ? 31 : 47; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  if (frost) {
    const edge = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(232,240,248,${a})`); gr.addColorStop(1, 'rgba(232,240,248,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    for (let i = 0; i < 90; i++) edge(rnd() * W, rnd() * H * .16, 12 + rnd() * 30, .5);
    for (let i = 0; i < 70; i++) edge(rnd() * W, H - rnd() * H * .24, 12 + rnd() * 34, .55);
    for (let i = 0; i < 46; i++) edge(rnd() * W * .12, rnd() * H, 10 + rnd() * 24, .45);
    for (let i = 0; i < 46; i++) edge(W - rnd() * W * .12, rnd() * H, 10 + rnd() * 24, .45);
    // ice grows as needles and ferns, so the soft bank is cut up by thousands of fine clear and bright strokes
    for (const [op, n, a] of [['destination-out', 5200, .5], ['source-atop', 2600, .55]]) { g.globalCompositeOperation = op; g.strokeStyle = `rgba(246,250,255,${a})`; for (let i = 0; i < n * (LEAN ? .4 : 1); i++) { const x = rnd() * W, y = rnd() * H, d = Math.floor(rnd() * 6) * 1.047 + .3 + rnd() * .25, l = 2 + rnd() * rnd() * 16; g.lineWidth = .5 + rnd() * 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l); g.stroke(); } }
    g.globalCompositeOperation = 'source-over';
  } else {
    for (let i = 0; i < (LEAN ? 260 : 700); i++) {
      const x = rnd() * W, y = rnd() * H, r = .8 + rnd() * 2.4;
      g.fillStyle = `rgba(215,232,245,${.25 + rnd() * .5})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - r * .3, y - r * .3, r * .35, 0, 7); g.fill();
    }
  }
  return canvasTex(c);
}
// ---- instrument painters (called at 15 Hz) ----
function dial(g, cx, cy, r, t01, label, sub, nums, needleCol = '#e8563c') {
  g.fillStyle = '#0a0c0f'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = '#596270'; g.lineWidth = Math.max(2, r * .03); g.beginPath(); g.arc(cx, cy, r * .98, 0, 7); g.stroke();
  g.font = `700 ${Math.max(11, r * .2)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i <= 10; i++) {
    const a = needleAngle01(i / 10), big = i % 5 === 0, x0 = cx + Math.cos(a) * r * (big ? .8 : .86), y0 = cy + Math.sin(a) * r * (big ? .8 : .86);
    g.strokeStyle = i >= 8 && label === 'REV' ? '#e8563c' : '#c8d2de'; g.lineWidth = big ? 3 : 1.6;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(cx + Math.cos(a) * r * .95, cy + Math.sin(a) * r * .95); g.stroke();
    if (big && nums) { g.fillStyle = '#dfe6ee'; g.fillText(String(nums[i / 5]), cx + Math.cos(a) * r * .64, cy + Math.sin(a) * r * .64); }
  }
  const a = needleAngle01(t01);
  g.strokeStyle = needleCol; g.lineWidth = Math.max(3, r * .05); g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - Math.cos(a) * r * .12, cy - Math.sin(a) * r * .12); g.lineTo(cx + Math.cos(a) * r * .8, cy + Math.sin(a) * r * .8); g.stroke();
  g.fillStyle = '#20242b'; g.beginPath(); g.arc(cx, cy, r * .11, 0, 7); g.fill(); g.strokeStyle = '#8a94a4'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#aeb9c8'; g.font = `700 ${Math.max(10, r * .14)}px ${FONT}`; g.fillText(label, cx, cy + r * .38);
  if (sub) { g.fillStyle = '#7d8798'; g.font = `${Math.max(9, r * .11)}px ${FONT}`; g.fillText(sub, cx, cy + r * .56); }
}
function lightsRow(g, cx, cy, st, scale = 1) {
  const blink = (st.t * 1.6) % 1 < .55;
  const dot = (x, col, on) => { g.fillStyle = on ? col : 'rgba(120,130,145,.25)'; g.beginPath(); g.arc(cx + x, cy, 6 * scale, 0, 7); g.fill(); };
  dot(-38 * scale, '#47d977', st.ind < 0 && blink); dot(-19 * scale, '#e8563c', !!st.brake); dot(0, '#ffb02e', st.siren && blink); dot(19 * scale, '#47d977', st.ind > 0 && blink); dot(38 * scale, '#4aa3ff', st.night > .4);
}
function drawDigital(g, W, H, st, ox = 0, cw = W) {
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#0b1220'); grad.addColorStop(1, '#05080d');
  g.fillStyle = grad; g.fillRect(ox, 0, cw, H);
  // rev bar across the top, lit segments like a modern cluster
  const n = 18, lit = Math.round(n * rev01(st.rpm));
  for (let i = 0; i < n; i++) { g.fillStyle = i < lit ? (i > n * .78 ? '#e8563c' : i > n * .55 ? '#ffb02e' : '#41d98d') : 'rgba(110,125,145,.22)'; g.fillRect(ox + cw * .06 + i * cw * .89 / n, H * .07, cw * .8 / n, H * .07); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#f2f6fb'; g.font = `800 ${H * .52}px ${FONT}`;
  g.fillText(String(Math.round(st.kmh)), ox + cw * .5, H * .52);
  g.fillStyle = '#8fa2ba'; g.font = `700 ${H * .11}px ${FONT}`; g.fillText(st.lang === 'en' ? 'km/h' : 'કિમી/કલાક', ox + cw * .5, H * .8);
  g.fillStyle = '#0d2b1e'; g.fillRect(ox + cw * .8, H * .62, cw * .15, H * .25);
  g.fillStyle = '#41d98d'; g.font = `800 ${H * .2}px ${FONT}`; g.fillText(st.gear, ox + cw * .875, H * .75);
  lightsRow(g, ox + cw * .22, H * .8, st, Math.max(.7, cw / 512));
  g.fillStyle = '#5f718a'; g.font = `${H * .09}px ${FONT}`; g.textAlign = 'left'; g.fillText(st.odo, ox + cw * .04, H * .93);
}
function drawMap(g, x, y, w, h, st) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#0c1219'; g.fillRect(x, y, w, h);
  g.translate(x + w / 2, y + h / 2); g.rotate(-st.yaw);
  const sc = w / 170; // about 170 m across
  g.strokeStyle = '#2c3949'; g.lineWidth = 7 / sc; g.lineCap = 'round';
  const ox = -((st.x % 55) + 55) % 55, oz = -((st.z % 55) + 55) % 55;
  for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo((ox + i * 55) * sc, -h); g.lineTo((ox + i * 55) * sc, h); g.stroke(); g.beginPath(); g.moveTo(-w, (oz + i * 55) * sc); g.lineTo(w, (oz + i * 55) * sc); g.stroke(); }
  g.strokeStyle = '#48586e'; g.lineWidth = 3 / sc;
  for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo((ox + 27 + i * 55) * sc, -h); g.lineTo((ox + 27 + i * 55) * sc, h); g.stroke(); }
  g.strokeStyle = '#e9b44c'; g.lineWidth = 4 / sc; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -46 * sc / sc * .9); g.stroke();
  g.restore();
  g.fillStyle = '#e9b44c'; g.beginPath(); g.arc(x + w / 2, y + h / 2, Math.max(3, w * .012), 0, 7); g.fill();
  g.fillStyle = '#cfe0f2'; g.font = `700 ${Math.max(11, h * .08)}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top';
  g.fillText(st.lang === 'en' ? 'MAP' : 'નકશો · MAP', x + 10, y + 8);
  g.fillStyle = '#7d92ac'; g.font = `${Math.max(10, h * .06)}px ${FONT}`; g.fillText(st.titleHint, x + 10, y + h - h * .13);
}
function drawRadio(g, W, H, st) {
  const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, '#241016'); grad.addColorStop(1, '#0d1220');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let title = st.title || '';
  g.font = `800 ${H * .26}px ${FONT}`;
  while (title.length > 2 && g.measureText(title).width > W * .9) { g.font = `800 ${parseFloat(g.font) * .92}px ${FONT}`; }
  g.fillStyle = '#ffd9a8'; g.fillText(title, W / 2, H * .42);
  g.fillStyle = '#9fb2c8'; g.font = `700 ${H * .1}px ${FONT}`; g.fillText(st.lang === 'en' ? 'Now playing' : 'હવે વાગે છે', W / 2, H * .66);
  for (let i = 0; i < 9; i++) { const bh = H * (.08 + .1 * Math.abs(Math.sin(st.t * 3 + i * 1.3))); g.fillStyle = i % 2 ? '#e8563c' : '#e9b44c'; g.fillRect(W * .3 + i * W * .045, H * .88 - bh, W * .02, bh); }
}
function paintCluster(g, W, H, st) {
  const square = Math.abs(W - H) < 4;
  if (st.id === 'p911') {
    g.fillStyle = '#07090c'; g.fillRect(0, 0, W, H);
    dial(g, W * .5, H * .5, H * .4, rev01(st.rpm), 'REV', 'x1000', [0, 2, 4, 6, 8]);
    dial(g, W * .17, H * .34, H * .19, st.s01, 'LT', '', null, '#dfe6ee');
    dial(g, W * .83, H * .34, H * .19, st.s01, 'KM/H', '', null, '#dfe6ee');
    dial(g, W * .17, H * .76, H * .19, .65, 'FUEL', '', null, '#dfe6ee');
    dial(g, W * .83, H * .76, H * .19, .45, 'TEMP', '', null, '#dfe6ee');
  } else if (st.id === 'huracan' || (st.lux && st.id !== 'g63')) {
    if (st.id === 'huracan') { // hexagonal centre like the car it imitates
      g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#10151d'; g.beginPath();
      const cx = W / 2, cy = H / 2, R = H * .72;
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R * .62; i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.closePath(); g.fill(); g.strokeStyle = '#5a6678'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#e8563c'; const n = 20, lit = Math.round(n * rev01(st.rpm));
      for (let i = 0; i < n; i++) g.fillRect(W * .08 + i * W * .84 / n, H * .1, W * .75 / n, H * .08);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `800 ${H * .42}px ${FONT}`; g.fillText(String(Math.round(st.kmh)), cx, cy - H * .05);
      g.fillStyle = '#8fa2ba'; g.font = `700 ${H * .1}px ${FONT}`; g.fillText('km/h', cx, cy + H * .24);
    } else drawDigital(g, W, H, st);
  } else if (square) { // two-wheeler pod
    g.fillStyle = '#08090b'; g.fillRect(0, 0, W, H);
    const mx = Math.round(st.topKmh / 20) * 20 || 60;
    dial(g, W / 2, H / 2, W * .46, st.s01, 'km/h', `${st.odo}`, [0, mx * .25, mx * .5, mx * .75, mx]);
  } else if (st.id === 'rickshaw' || st.id === 'chakdo') {
    g.fillStyle = '#0a0c0a'; g.fillRect(0, 0, W, H);
    dial(g, W * .26, H * .5, H * .44, st.s01, 'km/h', '', [0, 15, 30, 45, 60]);
    g.fillStyle = '#f2b32b'; g.fillRect(W * .52, H * .18, W * .44, H * .64);
    g.fillStyle = '#141005'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${H * .11}px ${FONT}`; g.fillText(st.lang === 'en' ? 'FARE' : 'ભાડું', W * .74, H * .34);
    g.font = `800 ${H * .34}px ${FONT}`; g.fillText(`₹${Math.max(25, Math.round(st.fare))}`, W * .74, H * .6);
    lightsRow(g, W * .74, H * .9, st, .8);
  } else { // ordinary twin dials, with extra small gauges on heavy dashboards
    const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#0a0d11'); grad.addColorStop(1, '#05070a');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    const mx = Math.round(st.topKmh / 20) * 20 || 180;
    dial(g, W * .27, H * .5, H * .43, st.s01, 'km/h', '', [0, mx * .25, mx * .5, mx * .75, mx]);
    dial(g, W * (st.heavy ? .58 : .72), H * .5, H * .43, rev01(st.rpm), 'REV', st.heavy ? 'x1000' : '', st.heavy ? [0, 1, 2, 3, 4] : [0, 2, 4, 6, 8]);
    if (st.heavy) { // fuel and temperature as plain bars under the twin dials
      g.fillStyle = 'rgba(160,175,195,.25)'; g.fillRect(W * .8, H * .28, W * .16, H * .07); g.fillRect(W * .8, H * .44, W * .16, H * .07);
      g.fillStyle = '#41d98d'; g.fillRect(W * .8, H * .28, W * .16 * .7, H * .07);
      g.fillStyle = '#4aa3ff'; g.fillRect(W * .8, H * .44, W * .16 * .5, H * .07);
      g.fillStyle = '#8fa2ba'; g.font = `${H * .09}px ${FONT}`; g.textAlign = 'center'; g.fillText('F', W * .88, H * .2); g.fillText('T', W * .88, H * .62);
    }
    g.fillStyle = '#0d2b1e'; g.fillRect(W * .47, H * .78, W * .07, H * .17);
    g.fillStyle = '#41d98d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${H * .14}px ${FONT}`; g.fillText(st.gear, W * .505, H * .87);
    lightsRow(g, W * (st.heavy ? .42 : .5), H * .14, st, .85);
    g.fillStyle = '#5f718a'; g.font = `${H * .09}px ${FONT}`; g.textAlign = 'left'; g.fillText(st.odo, W * .03, H * .93);
  }
}
function paintCentre(g, W, H, st) {
  if (st.title) drawRadio(g, W, H, st); else drawMap(g, 0, 0, W, H, st);
}
function paintWide(g, W, H, st) {
  g.fillStyle = '#05080d'; g.fillRect(0, 0, W, H);
  drawDigital(g, W, H, st, 0, W * .34);
  g.fillStyle = '#1c2635'; g.fillRect(W * .34, 0, 3, H);
  drawMap(g, W * .34 + 3, 0, W * .66 - 3, H, st);
}
function paintLaptop(g, W, H, st) {
  g.fillStyle = '#0a1410'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#132a1e'; g.fillRect(0, 0, W, H * .18);
  g.fillStyle = '#7dffb0'; g.font = `700 ${H * .11}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(st.lang === 'en' ? 'DISPATCH' : 'ડિસ્પેચ', W * .06, H * .1);
  g.font = `${H * .1}px monospace`;
  const lines = ['REGINA PD · UNIT 7', 'SIDEBAR: 13TH AVE', 'TRAFFIC: CLEAR', '------', 'STATUS: PATROL'];
  lines.forEach((s, i) => { g.fillStyle = i === 4 ? '#ffb02e' : '#8fe8b0'; g.fillText(s, W * .06, H * (.3 + i * .15)); });
}

const STYLES = {
  rickshaw: { kind: 'rick' }, scooter: { kind: 'bike' }, bike: { kind: 'bike' }, chakdo: { kind: 'rick' },
  hatch: { kind: 'car' }, sedan: { kind: 'car' }, suv: { kind: 'suv' },
  tempo: { kind: 'tempo' }, truck: { kind: 'truck' }, bus: { kind: 'bus' }, citybus: { kind: 'bus' },
  police: { kind: 'police' }, plow: { kind: 'truck' },
  m5: { kind: 'lux', wide: 1 }, m3c: { kind: 'lux', wide: 1 }, m4c: { kind: 'lux', wide: 1 }, m2c: { kind: 'lux', wide: 1 }, x5m: { kind: 'lux', wide: 1 }, gt63: { kind: 'lux', wide: 1 }, rs6: { kind: 'lux', wide: 1 },
  c7: { kind: 'lux', wide: 1 }, gtr: { kind: 'lux', wide: 1 }, r8: { kind: 'lux', wide: 1 }, urus: { kind: 'lux', wide: 1 }, ghost: { kind: 'lux', wide: 1 },
  huracan: { kind: 'lux' }, p911: { kind: 'lux' }, g63: { kind: 'lux' },
};
const INDIAN = new Set(['rickshaw', 'chakdo', 'tempo', 'truck', 'bus', 'scooter', 'bike']);
// open machines: sit a little back and look down enough to see the bars [up, forward, pitch]
const SIT = { rickshaw: [-.05, -.2, .25], scooter: [.05, -.22, .27], bike: [.05, -.24, .27], chakdo: [.02, -.16, .24] };
const _size = new THREE.Vector3(), _eye = { x: 0, z: 0 };
const _v = new THREE.Vector3(), _t = new THREE.Vector3(), _c = new THREE.Color();

const _mv = new THREE.Matrix4(), _mf = new THREE.Frustum(), _ms = new THREE.Sphere();
// Part of the centre screen that is really in sight in each cabin (left, top, width, height): the bezel covers the rest.
const SAFE = { audi: [.185, .02, .635, .96], lambo: [.035, .03, .93, .94] };
export class Cockpit {
  constructor(G) {
    this.G = G; this._on = false; this._car = null; this._int = null; this._shell = null;
    this._ph = 0; this._wp = 0; this._scrT = 0; this._fr = 0; this._pv = 0; this._ax = 0; this._lat = 0;
    this._fare = 25; this._dist = 0; this._rt = null; this._rear = null; this._atlas = null; this._eyeW = new THREE.Vector3(); this.fx = new CabinFX(G); this._fxv = null;
  }
  active() { const G = this.G; return !!G && (G.camMode || 0) === 2 && !G.demo && !G.plane?.on; }
  // Restore every borrowed thing: head bones, shell visibility, camera near plane, cabin geometry.
  leave() {
    const P = this.G?.player, car = P && (P.car || (P.ride?.v ? P.ride : null));
    if (car && car === this._car && this._int && !this._int.f1) this._park(); else this._clearCar(); this._setHead(false); this._restoreCam(); if (this.foot) this.foot.fresh = true; this._on = false;
    if (this.G?.me?.group) this.G.me.group.visible = true;
  }
  // Back to the outside view: the finished cabin stays with the car, out of sight, so looking inside again costs nothing.
  _park() {
    if (this._parked) return; this.fx.hud.hide(); this._letGo(); if (this._shell) for (const m of this._shell) m.visible = m.userData._cv !== false;
    this._shell = null; this._int.group.visible = false; this._parked = 1; GLASS.want = 0;
  }
  _unpark() { this._endWarm(); this._parked = 0; this._int.group.visible = true; this._hide(this._car); this._scrT = 0; this._ry = undefined; this._pv = this._car.speed || 0; this._ax = this._lat = 0; }
  // Made ready while you are still outside, one small step per picture: file, measurements, cabin, shaders, then every part
  // drawn once as a single triangle so that its shape and pictures are already on the graphics card.
  _warm(car, dt) {
    const G = this.G; let w = this._w; if (this._car && this._car !== car) this._clearCar();
    if (!car) { if (this._car) this._clearCar(); this._w = null; return; }
    if (w?.car !== car) { this._endWarm(); w = this._w = { car, t: 0, n: this._car === car && this._int && !car.v.fresh ? 9 : 0 }; }
    if (w.n > 5) { if (w.n < 99 && (this._car !== car || car.v.fresh)) this._w = null; return; }
    w.t += dt; if (w.t < .35 && !this._rush || G.paused) return; if (car.id === 'f1') { w.n = 99; return; }
    // An exterior shot can wait for speculative cabin construction and
    // compilation. Finish uploads in progress and honour first-person input.
    if (!this._rush && G.director?.shot && w.n < 4) return;
    // a real car still on its way has no cabin yet; built ones (rickshaw, truck, bike) need no file and start at the cabin step
    const real = cabinOf(car), K = real && CABS[car.v.real?.name]; if (real && !K && w.t < 6) return;
    const e = K && cabin(real[0]); if (e && !e.t && !e.bad) return; if ((!e || e.bad) && w.n < 2) w.n = 2;
    if (w.n === 0) { if (!this._size(e.t)) w.n = 1; }
    else if (w.n === 1) { if (car.v.real) this._bonnet(car, this._cowlZ(K, this._drv(car), real, e.t)); w.n = 2; }
    else if (w.n === 2) { car.v.fresh = 0; if (this._car) this._clearCar(); this._w = w; try { this._build(car); } catch (err) { console.warn('cockpit build failed', err?.message); this._clearCar(); this._w = w; w.n = 99; return; } if (!this._int) { w.n = 99; return; } this._back(car); this._park(); w.n = 3; }
    else if (w.n === 3) {
      w.n = 4; const g = this._int.group, r = G.r, was = r.getRenderTarget(), next = () => { if (this._w === w && w.n === 4) w.n = 5; };
      try { if (G.comp) r.setRenderTarget(G.occ.capture); r.compileAsync(g, G.cam, G.scene).then(next, next); } catch { next(); } finally { r.setRenderTarget(was); } setTimeout(next, 12000);
    } else if (w.n === 5) {
      const it = this._int; if (!it || !this._parked) { w.n = 9; return; }
      if (!w.list) { w.list = []; it.group.traverse(o => { if (o.isMesh && o.layers.mask) { w.list.push([o, o.layers.mask, o.frustumCulled]); o.layers.mask = 0; } }); w.i = 0; it.group.visible = true; }
      if (w.cur) { this._shut(w.cur); w.cur = null; } const q = w.list[w.i++]; if (!q) { this._endWarm(); w.n = 9; return; }
      const o = q[0]; o.layers.mask = q[1]; o.frustumCulled = false; if (o.geometry.index?.count > 60) o.geometry.setDrawRange(0, 3); w.cur = q;
    }
  }
  // The rear bench is only made for someone who sits there.
  _back(car) {
    const P = this.G.player; if (P.car || P.ride !== car || this._int?.kind !== 'cab' || this._int.rear) return;
    const L = this.G.multi.seats(car.spec), k = car.spec.driver, q = L[Math.min(P.seat || 0, L.length - 1)]; if (!q || q[2] >= k.z - .3) return;
    const d0 = this._drv(car); try { this._int.group.add(this._int.rear = this._rearCabin(car, d0, d0.z - (this.rz || 0))); } catch (err) { console.warn('rear cabin', err?.message); }
  }
  // Whose cabin to prepare: the car you are in, else the one you stand next to, else the one that was just brought to you.
  _next(dt) {
    const G = this.G, P = G.player, c = P.car || (P.ride?.v ? P.ride : null); if (c) return c; if (G.inside || G.plane?.on) return null;
    if ((this._look = (this._look || 0) - dt) < 0) {
      this._look = .3; const H = G.homeCar, n = G.entry?.mine?.car || G.nearCar?.(), far = q => !q || q.gone || !q.v || Math.hypot(q.x - P.x, q.z - P.z) > 90;
      this._soon = n?.v ? n : !far(this._soon) ? this._soon : !far(H) ? H : null;
    }
    return this._soon?.gone ? null : this._soon;
  }
  // The view moves inside only when nothing is left to load or to build. Until then the outside view goes on, without a stop.
  _wait(car, dt) {
    if (this._car === car && !car.v.fresh && this._int && (!this._parked || !this._w || this._w.n > 5)) { this._rushT = 0; return false; }
    if (car.id === 'f1' || (this._rushT = (this._rushT || 0) + dt) > 9) return false;
    this._rush = 1; this._warm(car, dt); this._rush = 0; const w = this._w; if (w && w.n > 5) { this._rushT = 0; return false; } return true;
  }
  ready(dt) { const G = this.G, P = G.player; if (!P.car && !P.ride?.v) this.fx.reset(); else { this.fx.hud.hide(); if (P.car && P.car.dm === undefined) P.car.dm = carCfg(G, P.car).dm; } if (!G.demo && !G.talk) this._warm(this._next(dt), dt); }
  _shut(q) { q[0].layers.mask = 0; q[0].frustumCulled = q[2]; q[0].geometry.setDrawRange(0, Infinity); }
  _endWarm() { const w = this._w; if (!w || w.n > 5) return; if (w.cur) this._shut(w.cur); if (w.list) { for (const [o, m] of w.list) o.layers.mask = m; if (this._int && this._parked) this._int.group.visible = false; } w.list = w.cur = null; w.n = 9; }
  // a round meter low in the middle of the view: the key hint moves up, clear of it
  _low(on) { if (this._lowOn !== on) document.body.classList.toggle('bars', this._lowOn = on); }
  _restoreCam() { this._low(false); const C = this.G?.cam; if (C && Math.abs(C.near - .12) > 1e-4) { C.near = .12; C.updateProjectionMatrix(); } }
  _headBones() {
    const me = this.G?.me, out = [];
    const b = me?.rig?.bones?.find(x => x.name === 'head'); if (b) out.push(b);
    const av = me?._avatar?.bones?.get?.('Bip01_Head'); if (av) out.push(av);
    return out;
  }
  _setHead(hidden) { for (const b of this._headBones()) b.scale.setScalar(hidden ? .001 : 1); }
  _shellMeshes(car) {
    const out = [];
    for (const o of [...car.v.group.children, ...(car.v.shell?.visible === false ? [] : car.v.shell?.children || [])]) if (o.isMesh) out.push(o);
    for (const o of car.v.real?.root.children || []) out.push(o); // body and wheels; a cut-off bonnet takes its place
    // body/art/glass/lamps: the merged shell. The built-in wheels and fork stay.
    return out;
  }
  // measured from the real car shapes; procedural vehicles have none and use their own numbers
  _cab(car) { const R = car.v.real; return R?.on && R.root.visible !== false && CABS[R.name] || null; }
  _drv(car) { const K = this._cab(car), d = car.spec.driver; return K ? { x: K.eye[0], y: K.eye[1] - .74, z: K.eye[2] - .12 } : d; }
  // the front of the real bodywork, from the windscreen base forward
  _bonnet(car, z0) {
    const f90 = car.v.real?.name === 'f90', key = 'nose' + z0.toFixed(3), out = [], v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3();
    for (const o of car.v.real.root.children) {
      if (!o.isMesh || o.material?.transparent || !o.geometry.index) continue; const g = o.geometry, P = g.attributes.position, I = g.index, keep = [], isC = f90 && o.material?.name === 'tex_carbon', put = n => { const m = new THREE.Mesh(n, o.material); m.userData.shared = m.userData.keep = 1; m.receiveShadow = true; out.push(m); };
      // only the skin of the bonnet: grille slats, wiper stalks and engine-bay edges would stick up over the dashboard as loose splinters
      if (!f90 && o.userData.k !== 'paint') continue;
      if (f90 && o.userData.k !== 'paint' && !isC) continue;
      if (g.userData[key] !== undefined) { if (g.userData[key]) put(g.userData[key]); continue; } g.userData[key] = null;
      for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); v.fromBufferAttribute(P, a); let x = v.x, z = v.z, y = v.y; w.fromBufferAttribute(P, b); x += w.x; z += w.z; y += w.y; w.sub(v); u.fromBufferAttribute(P, c); x += u.x; z += u.z; y += u.y; u.sub(v); if (f90 ? (z / 3 > z0 && y / 3 > .72 && y / 3 < 1.06 && Math.abs(x / 3) < .92) : (z / 3 > z0 && y > 1.65)) { w.cross(u); if (f90 ? (Math.abs(w.y) > .62 * w.length()) : (Math.abs(w.y) > .55 * w.length())) keep.push(a, b, c); } }
      if (!keep.length) continue; const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(keep); g.userData[key] = n; put(n);
    }
    return out.length ? out : null;
  }
  // A cabin taken from a real car file, set around the driver's eye. Same fields as the built one, so the rest of the class does not care.
  _real(car, K, d, [name, kind, grey, up = 0], t) {
    const G = this.G, eye = [d.x, d.y + .74 + up, d.z + .12], group = new THREE.Group(), own = []; group.name = 'cockpit:' + car.id;
    const mir = this.mirrorMaterial();
    const screenMats = [], tx = {}, W0 = LEAN ? 420 : 768, scr = (k, w, h) => { const c = makeCanvas(W0, Math.max(64, Math.round(W0 * h / w))), x = tx[k] = canvasTex(c); x.flipY = false; const m = new THREE.MeshBasicMaterial({ map: x, side: THREE.DoubleSide }); Object.defineProperty(m, 'emissiveIntensity', { set: v => m.color.setScalar(v), get: () => m.color.r }); screenMats.push(m); own.push(x, m); return m; };
    const pm = car.v.real?.root.children.find(o => o.userData.k === 'paint')?.material, paint = new THREE.MeshStandardMaterial({ color: pm?.color || '#5a6068', metalness: .35, roughness: .34, envMapIntensity: 1.1, side: THREE.DoubleSide }); own.push(paint);
    const F = fitCabin(t, name, grey, { scr, mir, paint }); F.group.position.set(...eye); group.add(F.group);
    const mesh = (g, m, x, y, z, rx = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); group.add(o); return o; }, dark = new THREE.MeshStandardMaterial({ color: '#0c0d0f', roughness: .8 });
    if (!F.mirror) { mesh(new RoundedBoxGeometry(.25, .068, .02, 3, .01), dark, eye[0] - .36, eye[1] + .1, eye[2] + .56, -.08, .3); mesh(new THREE.PlaneGeometry(.236, .054), mir, eye[0] - .357, eye[1] + .1, eye[2] + .548, 0, Math.PI + .3); }
    let laptopTex = null; if (car.id === 'police') { const lc = makeCanvas(320, 200); laptopTex = canvasTex(lc); const lm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: laptopTex, emissiveIntensity: .8, roughness: .3 }); own.push(laptopTex, lm); mesh(new THREE.PlaneGeometry(.27, .17), lm, eye[0] - .36, eye[1] - .4, eye[2] + .43, -.3, Math.PI - .45); mesh(new RoundedBoxGeometry(.29, .19, .014, 2, .006), dark, eye[0] - .357, eye[1] - .4, eye[2] + .44, -.3, Math.PI - .45); mesh(new RoundedBoxGeometry(.29, .016, .2, 2, .006), dark, eye[0] - .4, eye[1] - .49, eye[2] + .32, 0, Math.PI - .45); }
    // the car's own bonnet starts where the dashboard ends, with the black scuttle panel between them
    while (this._size(t)); const zc = this._cowlZ(K, d, [name, kind, grey, up], t), nose = car.v.real && this._bonnet(car, zc); if (nose) group.add(...nose); mesh(new THREE.BoxGeometry(K.hw * 1.86, .02, .5), dark, 0, Math.min(K.cowl[0], eye[1] + t.userData.top) - .05, zc - .1);
    const seat = this._seat(t, F.wheel, eye[1]);
    // rain and frost on the glass, wipers that show up only when it is wet
    const a = [K.cowl[0], Math.max(K.cowl[1], zc - .1)], b = [Math.max(K.top[0] - .03, eye[1] + .24), K.top[1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), tilt = Math.atan2(b[1] - a[1], b[0] - a[0]), WP = [.1, -1].map(sx => [sx * -K.hw * .62, -.02 * Math.cos(tilt) + .03 * Math.sin(tilt), 1.42, -.12]), sheet = frost => { const tex = frost ? glassSheet(true) : null, m = !frost ? rainGlass([(K.hw + K.rw) * .92, len], WP) : new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); own.push(tex || m); mesh(new THREE.PlaneGeometry((K.hw + K.rw) * .92, len), m, 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, tilt); return m; };
    const glassRain = sheet(false), glassFrost = sheet(true), wipers = []; for (const sx of [.1, -1]) { const pv = new THREE.Group(); pv.position.set(sx * -K.hw * .62, a[0] - .02, a[1] + .03); pv.rotation.set(tilt, 0, 1.42); const arm = new THREE.Mesh(new THREE.BoxGeometry(.01, len * .5, .008), dark), bl = new THREE.Mesh(new THREE.BoxGeometry(.012, len * .81, .012), dark); arm.position.y = len * .25; bl.position.set(0, len * .525, .01); pv.add(arm, bl); pv.visible = false; group.add(pv); wipers.push({ pv, sx: 1, both: 1 }); }
    const ambLights = [], side = Math.sign(d.x) || 1; let starMesh = null, starMat = null; // side: towards the driver's own door
    if (car.id === 'ghost' && F.amb2.length) { starMat = F.amb2[0]; starMat.color.set('#20242c'); starMat.emissive.set('#eef4ff'); starMat.transparent = true; starMesh = []; F.group.traverse(o => { if (o.material === starMat) starMesh.push(o); }); own.push(...F.amb2); F.amb2 = []; }
    if (F.amb.length || F.amb2.length) {
      const lamp = (x, y, z) => ({ color: new THREE.Color(), intensity: .08, p: new THREE.Vector3(eye[0] + x, eye[1] + y, eye[2] + z) });
      ambLights.push(lamp(-side * .22, -.24, .46), lamp(side * .27, -.34, .16)); own.push(...F.amb, ...F.amb2);
    }
    // roof light: a small lens above the mirror that glows, plus the third lamp of the cabin shaders
    const domeMat = new THREE.MeshStandardMaterial({ color: '#3a3c40', emissive: '#ffe6bf', emissiveIntensity: 0, roughness: .4 }), domeP = new THREE.Vector3(eye[0] - side * .18, eye[1] + .03, eye[2] + .2); own.push(domeMat);
    mesh(new THREE.PlaneGeometry(.11, .04), domeMat, eye[0] - side * .34, eye[1] + t.userData.roof - .008, eye[2] + .2, Math.PI / 2);
    this._aimMirrors(group, mir, new THREE.Vector3(eye[0], eye[1] + (seat?.up || 0), eye[2] + .07));
    car.v.group.add(group); this._hide(car); this._intKind = 'cab';
    this._int = { group, wipers, glassRain, glassFrost, screenMats, clusterTex: tx.cluster, centreTex: tx.map, laptopTex, style: { kind: 'real' }, kind: 'cab', id: car.id, real: kind, up, seat, wheel: F.wheel, lit: F.lit, amb: F.amb, amb2: F.amb2, ambLights, own, domeMat, domeP, starMesh, starMat, aGlow: .7, n: 0 };
    this._car = car; this._dist = 0; this._scrT = 0; this._fxv = null; this.applyCarCfg(car); if (laptopTex) paintLaptop(laptopTex.image.getContext('2d'), 320, 200, this._state(car)); this._drawScreens(car); this._drawScreens(car);
  }
  // Procedural textures for the rear cabin: pebble leather grain + bump, stitched panel, speaker grille, woven headliner, ribbed carpet.
  _rearTex() {
    if (this._rTex) return this._rTex;
    const S = LEAN ? 256 : 512, rep = (c, rx, ry) => { const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = LEAN ? 2 : 4; return t; };
    const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    // 1. Leather pebble bump map
    const bc = makeCanvas(S / 2, S / 2), bg = bc.getContext('2d'), R = rng(19);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, S / 2, S / 2);
    for (let i = 0; i < (LEAN ? 1400 : 3800); i++) {
      const x = R() * S / 2, y = R() * S / 2, r = .7 + R() * 1.9, hi = i % 2;
      bg.fillStyle = hi ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.18)';
      bg.beginPath(); bg.arc(x, y, r, 0, TAU); bg.fill();
    }
    const bump = rep(bc, 6, 4);
    // 2. Stitched leather panel (fine grain + subtle pleated seams + contrast twin-stitching)
    const lc = makeCanvas(S, S), lg = lc.getContext('2d'), R2 = rng(31);
    lg.fillStyle = '#3b3e47'; lg.fillRect(0, 0, S, S);
    for (let i = 0; i < (LEAN ? 1800 : 5200); i++) {
      lg.fillStyle = i % 2 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.075)';
      lg.fillRect(R2() * S, R2() * S, 1.8, 1.8);
    }
    // subtle diagonal diamond quilt / flute shading
    lg.strokeStyle = 'rgba(0,0,0,.24)'; lg.lineWidth = Math.max(1.5, S * .006);
    for (let i = -S; i < S * 2; i += S / 8) {
      lg.beginPath(); lg.moveTo(i, 0); lg.lineTo(i + S, S); lg.stroke();
      lg.beginPath(); lg.moveTo(i, S); lg.lineTo(i + S, 0); lg.stroke();
    }
    // crisp light dashed stitch border
    const st = S * .045;
    lg.strokeStyle = 'rgba(216,222,234,.68)'; lg.lineWidth = Math.max(1.4, S * .0055); lg.setLineDash([S * .018, S * .014]);
    lg.strokeRect(st, st, S - st * 2, S - st * 2);
    lg.strokeRect(st * 1.55, st * 1.55, S - st * 3.1, S - st * 3.1);
    lg.setLineDash([]);
    const stitch = rep(lc, 1, 1);
    // 3. Door/seat hide leather diffuse (subtle pebble grain + matte sheen variation)
    const hc = makeCanvas(S / 2, S / 2), hg = hc.getContext('2d'), R3 = rng(43);
    hg.fillStyle = '#41444e'; hg.fillRect(0, 0, S / 2, S / 2);
    for (let i = 0; i < (LEAN ? 1200 : 3400); i++) {
      hg.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)';
      hg.beginPath(); hg.arc(R3() * S / 2, R3() * S / 2, .6 + R3() * 1.4, 0, TAU); hg.fill();
    }
    const hideTex = rep(hc, 4, 3);
    // 4. Woven light headliner fabric
    const rc = makeCanvas(S / 2, S / 2), rg = rc.getContext('2d'), R4 = rng(59);
    rg.fillStyle = '#92959d'; rg.fillRect(0, 0, S / 2, S / 2);
    rg.strokeStyle = 'rgba(255,255,255,.07)'; rg.lineWidth = 1;
    for (let y = 0; y < S / 2; y += 4) { rg.beginPath(); rg.moveTo(0, y); rg.lineTo(S / 2, y); rg.stroke(); }
    rg.strokeStyle = 'rgba(0,0,0,.06)';
    for (let x = 0; x < S / 2; x += 4) { rg.beginPath(); rg.moveTo(x, 0); rg.lineTo(x, S / 2); rg.stroke(); }
    for (let i = 0; i < (LEAN ? 700 : 1800); i++) { rg.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.05)'; rg.fillRect(R4() * S / 2, R4() * S / 2, 1.5, 1.5); }
    const roofTex = rep(rc, 5, 4);
    // 5. Speaker grille (radial perforated mesh inside a dark ring)
    const gc = makeCanvas(S / 2, S / 2), gg = gc.getContext('2d'), mid = S / 4;
    gg.fillStyle = '#14161a'; gg.fillRect(0, 0, S / 2, S / 2);
    const grd = gg.createRadialGradient(mid, mid, S * .02, mid, mid, S * .23);
    grd.addColorStop(0, '#2c3038'); grd.addColorStop(.82, '#1d2026'); grd.addColorStop(1, '#0e1014');
    gg.fillStyle = grd; gg.beginPath(); gg.arc(mid, mid, S * .24, 0, TAU); gg.fill();
    gg.fillStyle = '#07080a';
    const step = Math.max(5, S / 30);
    for (let y = step; y < S / 2; y += step) for (let x = step; x < S / 2; x += step) {
      const dx = x - mid, dy = y - mid, r = Math.hypot(dx, dy);
      if (r < S * .205 && r > S * .03) { gg.beginPath(); gg.arc(x + ((Math.round(y / step) % 2) * step * .5), y, step * .24, 0, TAU); gg.fill(); }
    }
    // subtle metallic speaker centre cap & ring
    gg.strokeStyle = '#6c7380'; gg.lineWidth = Math.max(2, S * .014);
    gg.beginPath(); gg.arc(mid, mid, S * .215, 0, TAU); gg.stroke();
    const spkTex = canvasTex(gc);
    // 6. Ribbed automotive carpet
    const fc = makeCanvas(S / 2, S / 2), fg = fc.getContext('2d'), R5 = rng(73);
    fg.fillStyle = '#1c1e23'; fg.fillRect(0, 0, S / 2, S / 2);
    for (let x = 0; x < S / 2; x += 6) { fg.fillStyle = 'rgba(255,255,255,.03)'; fg.fillRect(x, 0, 2, S / 2); }
    for (let i = 0; i < (LEAN ? 700 : 1800); i++) { fg.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.08)'; fg.fillRect(R5() * S / 2, R5() * S / 2, 1.5, 1.5); }
    const floorTex = rep(fc, 6, 6);
    this._rTex = { bump, stitch, hideTex, roofTex, spkTex, floorTex };
    return this._rTex;
  }
  // Hide leftover cabin GLB triangles behind the front seats (only while a rear passenger is on board; never changes driver/front view).
  // Uses exact plane-triangle slicing where triangles cross the cut line so edges stay razor-straight (no saw-tooth comb spikes).
  _applyRearClip(it, bk, car, d0) {
    if (!it?.real || it.rearClip === bk) return;
    it.rearClip = bk;
    const rn = car.v.real?.name || '', K = this._cab(car), hw = K ? K.hw : car.spec.width / 2 - .12, ex = d0.x;
    const isF150 = rn === 'suv' || rn === 'pickup' || rn === 'police';
    const isM = rn === 'f90' || rn === 'm4c' || rn === 'm2c' || rn === 'x5m';
    const isG = rn === 'g63' || rn === 'gt634';
    const isP = rn === 'p911', isClean = isF150 || rn === 'hatch';
    // Conservative per-zone Z cuts (in cabin-GLB space where driver eye is z=0):
    // - backZ: strictly behind ALL front seat backs & headrests so zero seats get bitten.
    // - sideZ: outer side door/window wedges behind the B-pillar (|carX| > outerX).
    // - roofZ: overhead roof panel (y > roofY) behind the windshield header/visors.
    const backZ = isClean ? -.62 : -.52;
    const sideZ = isM || isG || isP ? -.10 : -.52;
    const outerX = isM || isG ? .66 : Math.min(.64, hw - .12);
    const roofY = isF150 || rn === 'rs6' || rn === 'hatch' ? .19 : .14;
    const roofZ = isClean ? -.48 : -.16;
    const cacheKey = `${rn}|v6`;
    it.group.traverse(o => {
      if (!o.isMesh || !o.userData.keep) return;
      if (it.rear && (o === it.rear || o.parent === it.rear)) return;
      if (!bk) {
        if (o.userData._origGeo) o.geometry = o.userData._origGeo;
        return;
      }
      const g = o.userData._origGeo ||= o.geometry;
      if (!g?.index || !g.attributes?.position) return;
      if (it.wheel && o.parent === it.wheel) return;
      let rg = g.userData._rearGeoKey === cacheKey ? g.userData._rearGeo : undefined;
      if (rg === undefined) {
        const P = g.attributes.position, I = g.index, mw = o.matrix, e = mw.elements;
        const attrs = Object.keys(g.attributes).filter(k => g.attributes[k].itemSize <= 4);
        const out = {}; for (const k of attrs) out[k] = [];
        let changed = 0;
        const tx = i => e[0] * P.getX(i) + e[4] * P.getY(i) + e[8] * P.getZ(i) + e[12];
        const ty = i => e[1] * P.getX(i) + e[5] * P.getY(i) + e[9] * P.getZ(i) + e[13];
        const tz = i => e[2] * P.getX(i) + e[6] * P.getY(i) + e[10] * P.getZ(i) + e[14];
        const getA = (k, i) => { const a = g.attributes[k], s = a.itemSize, r = new Float32Array(s); for (let j = 0; j < s; j++) r[j] = j === 0 ? a.getX(i) : j === 1 ? a.getY(i) : j === 2 ? a.getZ(i) : a.getW(i); return r; };
        const lerpA = (A, B, t) => { const r = {}; for (const k of attrs) { const a = A[k], b = B[k], s = a.length, c = new Float32Array(s); for (let j = 0; j < s; j++) c[j] = a[j] + (b[j] - a[j]) * t; r[k] = c; } return r; };
        const pushV = v => { for (const k of attrs) for (let j = 0; j < v[k].length; j++) out[k].push(v[k][j]); };
        const sliceZ = (poly, zc) => {
          const res = [];
          for (let i = 0; i < poly.length; i++) {
            const A = poly[i], B = poly[(i + 1) % poly.length], da = A.z - zc, db = B.z - zc;
            if (da >= 0) res.push(A);
            if ((da >= 0) !== (db >= 0)) {
              const t = da / (da - db);
              res.push({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, z: zc, a: lerpA(A.a, B.a, t) });
            }
          }
          return res;
        };
        for (let i = 0; i < I.count; i += 3) {
          const ia = I.getX(i), ib = I.getX(i + 1), ic = I.getX(i + 2);
          const v0 = { x: tx(ia) + ex, y: ty(ia), z: tz(ia) };
          const v1 = { x: tx(ib) + ex, y: ty(ib), z: tz(ib) };
          const v2 = { x: tx(ic) + ex, y: ty(ic), z: tz(ic) };
          const minZ = Math.min(v0.z, v1.z, v2.z), maxZ = Math.max(v0.z, v1.z, v2.z);
          if (minZ >= roofZ) { // fast path: completely ahead of every cut plane
            for (const idx of [ia, ib, ic]) { const a = {}; for (const k of attrs) a[k] = getA(k, idx); pushV(a); }
            continue;
          }
          const avgX = Math.abs((v0.x + v1.x + v2.x) / 3);
          const avgY = (v0.y + v1.y + v2.y) / 3;
          const maxY = Math.max(v0.y, v1.y, v2.y);
          // Pick the tightest applicable cut plane for this triangle's zone
          let zc = backZ;
          if (avgX > outerX) zc = Math.max(zc, sideZ);
          if ((isM || isG) && avgX > .56 && avgY > -.24) zc = Math.max(zc, -.31);
          if ((isM || isG) && avgX > .50 && avgY > .04) zc = Math.max(zc, -.12);
          if ((isM || isG) && avgX > .62 && avgY > -.24) zc = Math.max(zc, -.10);
          if (!isClean && maxY > roofY && avgY > roofY - .05) zc = Math.max(zc, roofZ);
          // Hide small loose red/dark leftover splinters right behind front seats on M5/M4/X5M outer seat zone
          const maxE = Math.max(Math.hypot(v1.x - v0.x, v1.y - v0.y, v1.z - v0.z), Math.hypot(v2.x - v1.x, v2.y - v1.y, v2.z - v1.z), Math.hypot(v0.x - v2.x, v0.y - v2.y, v0.z - v2.z));
          if (isM && maxE < .08 && avgX > .56 && maxZ < -.34) { changed++; continue; }
          if (minZ >= zc) {
            for (const idx of [ia, ib, ic]) { const a = {}; for (const k of attrs) a[k] = getA(k, idx); pushV(a); }
            continue;
          }
          changed++;
          if (maxZ <= zc) continue;
          const mk = (v, idx) => { const a = {}; for (const k of attrs) a[k] = getA(k, idx); return { ...v, a }; };
          const clipped = sliceZ([mk(v0, ia), mk(v1, ib), mk(v2, ic)], zc);
          for (let j = 1; j < clipped.length - 1; j++) { pushV(clipped[0].a); pushV(clipped[j].a); pushV(clipped[j + 1].a); }
        }
        if (changed > 0 && out.position.length > 0) {
          rg = new THREE.BufferGeometry();
          for (const k of attrs) rg.setAttribute(k, new THREE.Float32BufferAttribute(out[k], g.attributes[k].itemSize));
          rg.computeBoundingSphere();
          g.userData._rearGeo = rg;
          g.userData._rearGeoKey = cacheKey;
        } else {
          g.userData._rearGeo = false;
          g.userData._rearGeoKey = cacheKey;
          rg = null;
        }
      }
      if (rg) o.geometry = rg;
    });
  }
  // The back of the cabin, built only when somebody rides there: bench, sculpted doors with handles/speakers/switches, pillars, lighter roof lining, shelf.
  _rearCabin(car, d0, zs) {
    const sp = car.spec, rn = car.v.real?.name, K = this._cab(car) || { cowl: [d0.y + .56], top: [d0.y + 1.03], hw: sp.width / 2 - .12, rw: sp.width / 2 - .28 };
    const g = new THREE.Group(), ey = d0.y + .74, ze = zs, top = K.top[0] + .018, fl = ey - .98, hw = K.hw - .03, rw = K.rw, z0 = d0.z + .04, z1 = ze - .44;
    const belt = clamp(K.cowl[0] + .02, ey - .25, ey - .14);
    const TX = this._rearTex();
    const isSport = rn === 'f90' || rn === 'm3c' || rn === 'm4c' || rn === 'm2c' || rn === 'x5m' || rn === 'gt634' || rn === 'g63' || rn === 'p911';
    const isM = rn === 'f90' || rn === 'm3c' || rn === 'm4c' || rn === 'm2c' || rn === 'x5m';
    const isRS6 = rn === 'rs6';
    const M = (color, roughness, o) => { const m = new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: .85, ...o }); if (o?.map || o?.bumpMap) m.userData.sharedTex = 1; return m; };
    const hide = M('#41444e', .52, { map: TX.hideTex, emissive: '#111217', bumpMap: TX.bump, bumpScale: .009 });
    const soft = M('#383b44', .7, { map: TX.stitch, emissive: '#0e1014', bumpMap: TX.bump, bumpScale: .007 });
    const roof = M(isSport ? '#8e929c' : '#a8abb2', .94, { map: TX.roofTex, emissive: isSport ? '#464852' : '#52545d', emissiveIntensity: 1, bumpMap: TX.bump, bumpScale: .003 });
    const floor = M('#22242a', .98, { map: TX.floorTex, emissive: '#050608' });
    const trim = M('#7c8492', .26, { metalness: .74, envMapIntensity: 1.25 });
    const spkM = M('#d4d8e0', .55, { map: TX.spkTex, metalness: .35 });
    const accent = isM ? M('#962426', .5) : isRS6 ? M('#6f4c36', .56, { map: TX.hideTex, bumpMap: TX.bump, bumpScale: .007 }) : trim;
    if (this._int) this._int.rearRoof = roof;
    const parts = new Map(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), seg = LEAN ? 1 : 2;
    const push = (m, gg) => { const L = parts.get(m); L ? L.push(gg.index ? gg.toNonIndexed() : gg) : parts.set(m, [gg.index ? gg.toNonIndexed() : gg]); };
    const box = (m, w, h, l, x, y, z, rx = 0, ry = 0, rz = 0, r = .018, sg = seg) => {
      const b = r > 0 ? new RoundedBoxGeometry(w, h, l, sg, Math.min(r, w / 2.05, h / 2.05, l / 2.05)) : new THREE.BoxGeometry(w, h, l);
      b.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one));
      push(m, b);
    };
    const cyl = (m, r, h, x, y, z, rx = 0, ry = 0, rz = 0, ns = 14) => {
      const b = new THREE.CylinderGeometry(r, r, h, ns);
      b.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one));
      push(m, b);
    };
    const beam = (m, w, t, a, b) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = B.clone().sub(A), L = n.length();
      if (L < .005) return;
      const gg = new RoundedBoxGeometry(t, L, w, 1, Math.min(t / 2.2, w / 2.2, L / 2.2)), look = new THREE.Matrix4(), up = n.normalize();
      const ref = Math.abs(up.z) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
      const rt = new THREE.Vector3().crossVectors(up, ref).normalize(), fw = new THREE.Vector3().crossVectors(rt, up);
      look.makeBasis(rt, up, fw).setPosition(A.add(B).multiplyScalar(.5));
      gg.applyMatrix4(look);
      push(m, gg);
    };
    const zl = z0 - z1, zm = (z0 + z1) / 2;
    // Continuous carpet floorpan + central tunnel closing tightly under front seats to rear parcel shelf
    box(floor, hw * 2.12, .05, zl + 1.45, 0, fl, zm + .35, 0, 0, 0, 0);
    box(floor, .26, .18, zl + .55, 0, fl + .09, zm + .22, 0, 0, 0, .035, 1);
    for (const s of [1, -1]) {
      // Lower door card backing + upper shoulder rail + sculpted leather pad + stitched inset + armrest
      const dx = s * hw, dw = zl + .22;
      box(hide, .055, belt - fl + .06, dw, dx, (belt + fl) / 2 - .01, zm + .04, 0, 0, 0, 0);
      box(hide, .06, .16, zl * .86, s * (hw - .025), belt - .10, zm + .01, 0, 0, s * .05, .02);
      box(soft, .042, Math.max(.18, (belt - fl) * .38), zl * .72, s * (hw - .042), belt - .25, zm, 0, 0, 0, .016, 1);
      box(hide, .095, .052, zl * .56, s * (hw - .062), belt - .31, zm - .03, 0, 0, 0, .02, 1);
      box(accent, .014, .014, zl * .78, s * (hw - .056), belt - .05, zm + .01, 0, 0, 0, 0);
      box(hide, .08, .032, dw + .04, s * (hw - .008), belt + .01, zm + .04, 0, 0, 0, .012, 1); // beltline seal
      // Door map pocket lip along the bottom
      box(soft, .068, .12, zl * .62, s * (hw - .042), fl + .15, zm, 0, 0, 0, .02, 1);
      // Brushed interior door handle + recessed pull cup
      box(floor, .024, .056, .145, s * (hw - .056), belt - .12, z0 - .22, 0, 0, 0, .006, 1);
      box(trim, .018, .02, .115, s * (hw - .072), belt - .12, z0 - .22, 0, 0, 0, .006, 1);
      // Window switch bezel & tiny toggle on the armrest
      box(floor, .052, .016, .11, s * (hw - .07), belt - .282, z0 - .26, 0, 0, 0, .004, 1);
      box(trim, .022, .018, .036, s * (hw - .07), belt - .276, z0 - .25, -.08, 0, 0, .003, 1);
      // Lower door speaker woofer grille + metallic ring bezel + upper tweeter
      const sy = fl + .26, sz = z0 - .26;
      cyl(trim, .084, .022, s * (hw - .052), sy, sz, 0, 0, Math.PI / 2, 16);
      cyl(spkM, .072, .026, s * (hw - .054), sy, sz, 0, 0, Math.PI / 2, 16);
      cyl(trim, .029, .018, s * (hw - .058), belt - .11, z0 - .11, 0, 0, Math.PI / 2, 12);
      cyl(spkM, .022, .022, s * (hw - .06), belt - .11, z0 - .11, 0, 0, Math.PI / 2, 12);
      // Sleek B, C, D pillars & side roof rails closing neatly without blocking the side glass
      beam(hide, .10, .048, [dx, belt, z0 + .02], [s * rw, top, z0 - .04]);
      beam(trim, .016, .014, [s * (hw - .03), belt + .16, z0 + .01], [s * (rw + .01), top - .1, z0 - .03]); // seatbelt strap hint
      beam(hide, .14, .052, [dx, belt, z1 - .08], [s * rw, top, z1 + .10]);
      beam(hide, .16, .052, [dx, belt, z1 - .44], [s * rw, top, z1 - .04]);
      beam(roof, .055, .052, [s * (rw - .008), top - .015, z0 + .16], [s * (rw - .008), top - .015, z1 - .02]);
      // Rear quarter lower wall closing cleanly floor-to-belt
      box(hide, .055, belt - fl + .06, .88, dx, (belt + fl) / 2 - .01, z1 - .36, 0, 0, 0, 0);
      // Contoured rear bench seat: cushion, reclined backrest, stitched flute insert, side bolster, headrest, accent piping
      box(hide, .52, .15, .52, s * hw * .5, ey - .64, ze + .02, -.1, 0, 0, .05);
      box(hide, .52, .56, .13, s * hw * .5, ey - .4, ze - .31, -.24, 0, 0, .05);
      box(soft, .34, .41, .035, s * hw * .5, ey - .4, ze - .235, -.24, 0, 0, .012, 1);
      box(hide, .09, .48, .12, s * (hw * .5 + .23), ey - .42, ze - .27, -.24, s * -.12, 0, .03, 1); // outer bolster
      box(hide, .26, .15, .09, s * hw * .5, ey - .06, ze - .4, -.14, 0, 0, .036, 1);
      box(accent, .48, .014, .014, s * hw * .5, ey - .12, ze - .32, 0, 0, 0, 0);
      // Overhead grab handle running lengthwise along the roof rail (Z axis) with mounting feet
      box(trim, .022, .014, .12, s * (rw - .042), top - .045, zm + .04, 0, 0, 0, .005, 1);
      for (const fz of [-.048, .048]) box(hide, .024, .036, .022, s * (rw - .042), top - .026, zm + .04 + fz, 0, 0, 0, .004, 1);
    }
    // Centre bench section & folding armrest hint
    box(hide, .28, .14, .5, 0, ey - .63, ze + .01, -.1, 0, 0, .04);
    box(hide, .28, .52, .11, 0, ey - .41, ze - .31, -.24, 0, 0, .04);
    box(soft, .22, .26, .04, 0, ey - .44, ze - .24, -.24, 0, 0, .012, 1);
    // Lighter textured headliner extending seamlessly forward past the B-pillar, plus subtle rear header & dome lamp trim
    box(roof, rw * 2.08, .036, z0 - z1 + .38, 0, top + .014, zm + .14, 0, 0, 0, 0);
    box(roof, rw * 2.08, .055, .10, 0, top - .008, z1 - .02, 0, 0, 0, 0);
    box(trim, .12, .014, .06, 0, top - .012, zm + .08, 0, 0, 0, .004, 1); // overhead dome bezel
    // Rear parcel shelf closing tightly to rear walls
    box(hide, hw * 2.08, .045, .68, 0, belt - .015, z1 - .32, 0, 0, 0, 0);
    // RS6 (a7b.glb) front seats have no backs behind z=-0.35; align cleanly to exact seat cushion bounds (carX +/-0.40, back at d0.z-0.25)
    if (isRS6) for (const s of [1, -1]) {
      const x = s * (Math.abs(d0.x) + .02), z = d0.z - .25;
      box(hide, .48, .60, .09, x, ey - .42, z, -.18, 0, 0, .04);
      box(soft, .36, .34, .028, x, ey - .44, z - .052, -.18, 0, 0, .01, 1);
      box(accent, .46, .022, .085, x, ey - .14, z + .005, -.18, 0, 0, .008, 1);
      box(hide, .23, .14, .08, x, ey - .05, z + .02, -.14, 0, 0, .032, 1);
      // Map pocket lip
      box(accent, .32, .14, .018, x, ey - .52, z - .062, -.18, 0, 0, .005, 1);
    }
    this._int.group.traverse(o => { const m = o.isMesh && o.material; if (m && !Array.isArray(m) && !m.transparent && m.side === THREE.FrontSide) { m.side = THREE.DoubleSide; m.needsUpdate = true; } });
    for (const [m, L] of parts) { const o = new THREE.Mesh(mergeGeometries(L), m); o.receiveShadow = true; g.add(o); for (const b of L) b.dispose(); }
    return g;
  }
  // the two strip colours of this car, as the player chose them
  setAmbient(c1, c2) {
    const it = this._int; if (!it) return;
    for (const [list, c] of [[it.amb, c1], [it.amb2, c2]]) for (const m of list || []) { m.color.set(c).multiplyScalar(.2); m.emissive.set(c); }
    if (it.ambLights?.[0]) it.ambLights[0].color.set(c1);
    if (it.ambLights?.[1]) it.ambLights[1].color.set(c1).lerp(_c.set(c2), .25);
  }
  applyCarCfg(car) {
    if (!car) return; const cfg = carCfg(this.G, car); car.dm = cfg.dm;
    if (this._car === car && this._int?.kind === 'cab') { const [c1, c2] = resolveAmbient(cfg.amb, car.id); this.setAmbient(c1, c2); this._scrT = 0; }
  }
  _cowlZ(K, d, r, t) { return Math.max(K.cowl[1], d.z + .12 + t.userData.front - .14); }
  // one pass over a cabin's points, a slice at a time: top edge of the dashboard, roof, front end. True while there is more to do.
  _size(t) {
    const U = t.userData; if (U.top !== undefined) return false; let q = U.size;
    if (!q) { t.updateMatrixWorld(true); q = U.size = { L: [], i: 0, front: -9, top: new Map(), dash: -9, roof: .3 }; t.traverse(o => { const p = o.geometry?.attributes.position; if (!p) return; let a = o, w = 0, c = 0; while (a) { if (a.name === 'wheel') w = 1; if (a.name === 'cabin') c = 1; a = a.parent; } q.L.push([p, o.matrixWorld, w, c]); }); return true; }
    const e = q.L[q.i], v = _size; if (e) {
      const [p, M, wheel, cab] = e; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); const x = Math.abs(v.x);
        if (cab) { if (v.z > q.front) q.front = v.z; if (x < .7 && v.y < 0 && v.z > .2) { const k = Math.round(v.z * 50); if (v.y > (q.top.get(k) ?? -9)) q.top.set(k, v.y); } }
        if (v.y > .03 && x < .2 && v.z > -.12 && v.z < .3) q.roof = Math.min(q.roof, v.y); else if (!wheel && v.y < .02 && x < .22 && v.z > .35) q.dash = Math.max(q.dash, v.y + v.z * .115); }
      q.i++; return true;
    }
    U.front = q.front; let y = -9; for (const [k, h] of q.top) if (k / 50 > q.front - .22) y = Math.max(y, h); U.top = y; U.roof = q.roof; U.lift = q.dash; delete U.size; return false;
  }
  // How far to raise the eye so the road shows over the wheel and the dashboard, without putting the head in the roof
  _seat(t, w, h) {
    const U = t.userData; while (this._size(t));
    let need = U.lift; if (w) { const u = w.userData; need = Math.max(need, w.position.y + u.up.y * (u.r + .02) + (w.position.z + u.up.z * u.r) * .15); }
    return { up: clamp(need, 0, Math.max(0, Math.min(.16, U.roof - .06))), top: Math.max(0, U.roof - .04) };
  }
  // a three-wheeler is its own cabin: only its windscreen glass goes, the body, bars and canopy stay around the driver
  _hide(car) { this._shell = STYLES[car.id]?.kind === 'rick' ? this._shellMeshes(car).filter(m => m.material?.transparent && m.renderOrder === 2) : this._shellMeshes(car); for (const m of this._shell) { m.userData._cv = m.visible; m.visible = false; } }
  // the driver's hands on the rim, following it round until they have to slide (3 cm inside it, so that the palm lies on it and not only the fingertips)
  _hold(it, turn) {
    const me = this.G.me, av = me?._avatar, w = it.wheel; if (!av?.grip || !w) return; const u = w.userData, h = clamp(turn, -.75, .75), V = this._hv ||= [0, 1, 2, 3, 4].map(() => new THREE.Vector3()), q = it.group.getWorldQuaternion(this._hq ||= new THREE.Quaternion()), d = this._drv(this._car);
    me.group.position.set(d.x, d.y, d.z + clamp(w.position.z - .29, 0, .4)); me.group.updateMatrixWorld(true); // lean in far enough to reach
    const two = Math.abs(turn) > .5 || Math.abs(this._car.speed) > 24 ? 1 : 0, r = it.rh = (it.rh ?? 0) + (two - (it.rh ?? 0)) * .09;
    for (const [s, k] of [['L', -1], ['R', 1]]) {
      const a = k * 1.36 - h, sn = Math.sin(a), cs = Math.cos(a); V[0].copy(w.position).addScaledVector(u.up, cs * (u.r - .03)); V[0].x -= sn * (u.r - .03); if (k > 0 && r < .995) { const e = r * r * (3 - 2 * r); V[4].set(w.position.x - .33, w.position.y - .27, w.position.z - .17); V[4].y += Math.sin(e * Math.PI) * .06; V[0].lerp(V[4], 1 - e); } w.parent.localToWorld(V[0]);
      V[1].copy(u.ax).multiplyScalar(-1); V[1].x += k * .45; V[1].applyQuaternion(q); V[2].copy(u.up).multiplyScalar(sn * k); V[2].x += cs * k; V[2].applyQuaternion(q); V[3].set(-k * .55, -1, -.25).applyQuaternion(q); av.grip(s, V[0], V[1], V[2], V[3]);
    }
  }
  _letGo() {
    if (this._int?.wheel) { const G = this.G, g = G.me?.group; G.me?._avatar?.release?.(); if (this._car && G.player?.car === this._car && g) { const d = this._car.spec.driver; g.position.set(d.x, d.y, d.z); } }
  }
  _clearCar() {
    this._endWarm(); this.fx.hud.hide(); this._w = null; if (!this._parked) this._letGo(); this._parked = 0;
    if (this._visor) { this._visor.parent?.remove(this._visor); this._visor.geometry?.dispose?.(); this._visor.material?.dispose?.(); this._visor = null; }
    if (this._car && this._shell) for (const m of this._shell) m.visible = m.userData._cv !== false;
    this._shell = null;
    if (this._int) {
      const it = this._int; this._int = null;
      it.group.parent?.remove(it.group);
      if (it.own) for (const x of it.own) x.dispose();
      it.group.traverse(o => {
        if (o.userData._origGeo) { o.geometry = o.userData._origGeo; }
        if (o.userData.keep) return; o.geometry?.dispose?.(); if (o.userData.shared) return;
        for (const m of [].concat(o.material || [])) { if (m.userData?.rt) continue; if (!m.userData?.sharedTex) { m.map?.dispose?.(); if (m.emissiveMap && m.emissiveMap !== m.map) m.emissiveMap.dispose?.(); } m.dispose?.(); }
      });
    }
    this._ry = undefined; this._car = null; this._pv = 0; this._ax = 0; this._lat = 0;
  }
  _bodyColour(car) {
    // The shell is one merged mesh with vertex colours; average its front half to tint the fake bonnet.
    const spec = car.spec, L = spec.length;
    for (const o of car.v.group.children) {
      if (!o.isMesh) continue;
      const col = o.geometry?.attributes?.color, pos = o.geometry?.attributes?.position;
      if (!col || !pos) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < pos.count; i++) { if (pos.getZ(i) < L * .12) continue; r += col.getX(i); g += col.getY(i); b += col.getZ(i); if (++n > 4000) break; }
      if (n > 40) { const c = new THREE.Color(r / n, g / n, b / n); if (c.getHSL({}).l > .02) return c; }
    }
    return new THREE.Color('#5a6068');
  }
  _build(car) {
    if (car.id === 'f1') return this._f1(car);
    const real = cabinOf(car), K0 = real && CABS[car.v.real?.name];
    if (K0) { // the real one; for the moment it takes to load, just the open road
      const e = cabin(real[0]); if (e.t) return this._real(car, K0, this._drv(car), real, e.t);
      if (!e.bad) { this._hide(car); this._car = car; e.p.then(() => { if (this._car === car && !this._int) this._clearCar(); }); return; }
    }
    const G = this.G, id = car.id, spec = car.spec, K = this._cab(car), d = this._drv(car), style = STYLES[id] || { kind: 'car' };
    const W = K ? K.hw * 2 : spec.width, RW = K ? K.rw * 2 : W, Hh = spec.height, L = spec.length;
    const atlas = this._atlas ||= makeAtlas();
    const bodyCol = this._bodyColour(car);
    const group = new THREE.Group(); group.name = 'cockpit:' + id;
    const plain = (c, r = .85, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMapIntensity: .7 });
    const M = {
      dash: atlasMat(atlas, 0, .95), seat: atlasMat(atlas, INDIAN.has(id) ? 5 : 1, .98), roof: atlasMat(atlas, 2, 1),
      door: atlasMat(atlas, 7, .95), carbon: atlasMat(atlas, 3, .45, .25), wood: atlasMat(atlas, 4, .55),
      sticker: atlasMat(atlas, 6, .6), trim: plain('#15161a', .5, .2), rubber: plain('#101114', 1),
      metal: plain('#9aa2ad', .3, .85), pillar: plain('#a8a397', .95), body: new THREE.MeshStandardMaterial({ color: bodyCol, roughness: .32, metalness: .3, envMapIntensity: 1.1 }),
      red: plain('#b3231b', .4), orange: plain('#e06a1e', .6), gold: plain('#c9972e', .35, .8),
      screenOff: plain('#0a0c0f', .3, .2),
    };
    if (style.kind === 'lux') M.trim = M.carbon; else if (INDIAN.has(id)) M.trim = M.wood;
    // static parts merge by material so a whole cabin is a handful of draw calls
    const buckets = new Map(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const gg = geo.clone(); gg.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one));
      if (!buckets.has(mat)) buckets.set(mat, []); buckets.get(mat).push(gg.index ? gg.toNonIndexed() : gg);
    };
    const box = (w, h, dep, mat, x, y, z, rx = 0, ry = 0, rz = 0, r = 0) => put(r ? new RoundedBoxGeometry(w, h, dep, 2, Math.min(r, w / 2.02, h / 2.02, dep / 2.02)) : new THREE.BoxGeometry(w, h, dep), mat, x, y, z, rx, ry, rz);
    const cyl = (rt, rb, h, mat, x, y, z, rx = 0, ry = 0, rz = 0, seg = 14) => put(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, rx, ry, rz);
    const sph = (r, mat, x, y, z) => put(new THREE.SphereGeometry(r, 12, 9), mat, x, y, z);
    const finish = () => { for (const [mat, list] of buckets) { if (!list.length) continue; const merged = mergeGeometries(list, false); for (const gg of list) gg.dispose(); const m = new THREE.Mesh(merged, mat); m.receiveShadow = true; group.add(m); } buckets.clear(); };

    const open2 = style.kind === 'bike', rick = style.kind === 'rick';
    const dashDist = K ? clamp(K.cowl[1] - d.z - .3, .62, .84) : style.kind === 'truck' || style.kind === 'bus' || style.kind === 'tempo' ? .62 : style.kind === 'lux' ? .58 : .62;
    const dashTopY = K ? Math.min(K.cowl[0], d.y + .54) : d.y + (style.kind === 'truck' || style.kind === 'bus' ? .52 : style.kind === 'lux' ? .38 : .42);
    const floorY = clamp(d.y - .5, .16, d.y - .3);
    const dashZ = d.z + dashDist;
    const roofY = K ? K.top[0] - .05 : Math.max(dashTopY + .42, Math.min(Hh - .09, d.y + 1.04));
    const wsBaseZ = K ? K.cowl[1] : dashZ + .1, wsTopZ = K ? K.top[1] : wsBaseZ - (style.kind === 'truck' || style.kind === 'bus' || style.kind === 'tempo' ? .05 : .22);
    const wsDy = roofY - dashTopY, wsDz = wsTopZ - wsBaseZ, wsLen = Math.hypot(wsDy, wsDz), wsTilt = Math.atan2(wsDz, wsDy);
    const slant = (w, dep, mat, a, b, rr = 0) => { const v = new THREE.Vector3().subVectors(b, a), len = v.length(), gg = rr ? new RoundedBoxGeometry(w, len, dep, 2, rr) : new THREE.BoxGeometry(w, len, dep); gg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); put(gg, mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };

    let spin = null, barSpin = null; const wipers = []; let glassRain = null, glassFrost = null, screenMats = [], clusterTex = null, centreTex = null, wideTexs = null, laptopTex = null;
    const scr = LEAN ? 256 : 512;
    const screenMat = tex => { const m = new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .5, roughness: .35, metalness: 0 }); screenMats.push(m); return m; };
    const plane = (w, h, mat, x, y, z, ry = Math.PI, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); group.add(m); return m; };
    const mirrorMat = this.mirrorMaterial();

    if (open2 || rick) {
      // open machines: floor, seat, cowl/leg shield, bars that turn with the fork, one round pod
      if (!rick) {
      box(spec.width * .8, .05, 1.5, M.rubber, 0, floorY, d.z + .25, 0, 0, 0, .02);
      box(.5, .14, .46, M.seat, d.x, d.y - .16, d.z - .12, 0, 0, 0, .06);
      box(.5, .42, .1, M.seat, d.x, d.y + .05, d.z - .38, -.18, 0, 0, .05);
      if (id === 'bike') box(.3, .17, .48, M.body, 0, d.y + .02, d.z + .34, -.12, 0, 0, .06); // tank between knees
      if (id !== 'scooter') box(.62, .34, .1, M.body, 0, d.y - .12, d.z + .62, -.3, 0, 0, .05); // front cowl
      else box(.52, .58, .09, M.body, 0, d.y - .08, d.z + .56, -.28, 0, 0, .05); // leg shield
      }
      if (id === 'none') { // canopy roof and its rear posts; the front stays open as built
        box(1.34, .04, 1.75, M.body, 0, 1.86, d.z - .62, .04, 0, 0, .02);
        for (const sx of [-1, 1]) cyl(.025, .025, 1.05, M.metal, sx * .63, 1.32, d.z - 1.32, .12, 0, sx * .06);
        box(1.2, .16, .06, M.seat, 0, d.y + .12, d.z - .52, 0, 0, 0, .04); // passenger bench hint behind
      }
      barSpin = new THREE.Group(); barSpin.position.set(0, d.y + .3, d.z + .5); barSpin.rotation.x = -.18; group.add(barSpin); if (rick) barSpin.userData.rest = [barSpin.position.clone(), barSpin.quaternion.clone()];
      const bput = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); barSpin.add(m); return m; };
      const barW = id === 'rickshaw' || id === 'chakdo' ? .56 : .62;
      if (!rick) { // the three-wheelers keep their own bars, mirrors and meter
      bput(new THREE.CylinderGeometry(.016, .016, barW, 10), M.metal, 0, 0, 0, 0, 0, Math.PI / 2);
      bput(new THREE.CylinderGeometry(.02, .02, .34, 10), M.metal, 0, -.17, .09, .5, 0, 0);
      for (const sx of [-1, 1]) bput(new THREE.CylinderGeometry(.021, .021, .13, 10), M.rubber, sx * (barW / 2 - .04), 0, -.01, 0, 0, Math.PI / 2);
      bput(new THREE.BoxGeometry(.17, .015, .03), M.metal, barW * .28, -.05, .07, .3, 0, .2); // lever hint
      }
      const podC = makeCanvas(256, 256); clusterTex = canvasTex(podC);
      bput(new THREE.CylinderGeometry(.074, .066, .06, 28), M.trim, 0, .073, -.022, Math.PI / 2 + .35, 0, 0).rotation.x += Math.PI; bput(new THREE.TorusGeometry(.07, .005, 8, 32), M.metal, 0, .0845, -.0535, .35, 0, 0); bput(new THREE.CylinderGeometry(.011, .014, .22, 10), M.trim, 0, -.045, -.03, .3, 0, 0);
      const pod = bput(new THREE.CircleGeometry(.066, 24), screenMat(clusterTex), 0, .085, -.055, -.35, Math.PI, 0); pod.rotation.order = 'YXZ';
      if (!rick) for (const sx of [-1, 1]) { // round stalk mirrors ride with the bars
        bput(new THREE.CylinderGeometry(.006, .006, .22, 6), M.metal, sx * .3, .12, -.02, 0, 0, sx * -.5);
        const hm = bput(new THREE.CylinderGeometry(.058, .05, .022, 20), M.rubber, sx * .36, .22, -.028, Math.PI / 2);
        const mf = bput(new THREE.CircleGeometry(.051, 20), mirrorMat, sx * .36, .22, -.04, 0, Math.PI, 0); mf.rotation.order = 'YXZ'; hm.castShadow = false;
      }
      this._intKind = 'open';
    } else {
      // ----- closed cab -----
      const cabW = W * .94;
      box(cabW, .05, L * .62, M.rubber, 0, floorY, d.z - .2); // floor under seats
      box(cabW, .17, .3, M.dash, 0, dashTopY - .1, dashZ, -.1, 0, 0, .05); // dash top with binnacle shelf built in below
      box(cabW * .98, .3, .2, M.dash, 0, dashTopY - .3, dashZ + .03, 0, 0, 0, .04);
      box(.4, .028, .2, M.dash, d.x, dashTopY + .085, dashZ - .1, .12, 0, 0, .012); for (const sx of [-1, 1]) box(.03, .13, .18, M.dash, d.x + sx * .2, dashTopY + .03, dashZ - .1, 0, 0, 0, .012); // cluster hood
      for (const sx of [-1, 1]) { // A-pillars, door tops and inner door panels
        slant(.065, .09, M.pillar, new THREE.Vector3(sx * (W / 2 - .05), dashTopY - .04, wsBaseZ), new THREE.Vector3(sx * (RW / 2 - .02), roofY + .02, wsTopZ), .02);
        if (K) { slant(.07, .1, M.pillar, new THREE.Vector3(sx * (W / 2 - .04), dashTopY - .1, d.z - .3), new THREE.Vector3(sx * (RW / 2 - .02), roofY, d.z - .42), .02); slant(.05, .06, M.pillar, new THREE.Vector3(sx * (RW / 2 - .02), roofY, wsTopZ + .02), new THREE.Vector3(sx * (RW / 2 - .02), roofY, d.z - 1.2)); }
        box(.09, .1, 1.25, M.dash, sx * (W / 2 - .05), dashTopY - .12, d.z - .05, 0, 0, 0, .03);
        box(.05, .55, 1.25, M.door, sx * (W / 2 - .07), dashTopY - .42, d.z - .05, 0, 0, 0, .02);
        cyl(.014, .014, .18, M.metal, sx * (W / 2 - .16), dashTopY - .2, d.z + .32, 0, 0, Math.PI / 2);
      }
      if (K) { box(cabW, .03, Math.max(.05, wsBaseZ - dashZ + .06), M.dash, 0, dashTopY - .035, (wsBaseZ + dashZ) / 2 + .02); box(RW * .98, .06, .07, M.pillar, 0, roofY, wsTopZ, 0, 0, 0, .02); }
      box(RW * .98, .035, wsTopZ - (d.z - 1.25), M.roof, 0, roofY, (wsTopZ + d.z - 1.25) / 2, 0, 0, 0, .01); // roof liner
      for (const sx of [-1, 1]) box(.3, .015, .13, M.roof, sx * RW * .25, roofY - .035, wsTopZ - .1, .12, 0, 0); // sun visors
      // seats: driver, passenger, rear bench (rows on buses)
      const seat = (x, z, wide = .52) => { box(wide, .13, .5, M.seat, x, d.y - .2, z, 0, 0, 0, .06); box(wide, .55, .11, M.seat, x, d.y + .08, z - .3, -.22, 0, 0, .06); box(wide * .5, .13, .07, M.seat, x, d.y + .42, z - .4, -.22, 0, 0, .03); };
      seat(d.x, d.z);
      const px = Math.abs(d.x) > .05 ? -d.x : W * .22;
      if (style.kind === 'bus') { box(.9, .16, .7, M.trim, px + (d.x < 0 ? .55 : -.55), floorY + .45, d.z + .3, 0, 0, 0, .03); seat(px, d.z); for (let i = 0; i < 3; i++) { seat(-.58, d.z - 1.3 - i * .95, .55); seat(.58, d.z - 1.3 - i * .95, .55); } }
      else if (style.kind === 'truck' || style.kind === 'tempo') box(1.5, .16, .55, M.seat, -d.x * .3, d.y - .18, d.z - .08, 0, 0, 0, .06);
      else { seat(px, d.z); box(1.25, .14, .5, M.seat, 0, d.y - .22, d.z - 1.05, 0, 0, 0, .06); box(1.25, .5, .1, M.seat, 0, d.y + .02, d.z - 1.32, -.2, 0, 0, .06); }
      // centre console, gear lever, pedals
      const cx = d.x * .45;
      box(.26, .2, .75, M.dash, cx, floorY + .28, d.z + .05, 0, 0, 0, .04);
      cyl(.011, .013, .17, M.metal, cx + (d.x < 0 ? .04 : -.04), d.y - .18, d.z + .3, .35, 0, 0);
      sph(.022, M.trim, cx + (d.x < 0 ? .04 : -.04), d.y - .1, d.z + .33);
      for (const off of [-.09, .03]) box(.09, .015, .14, M.rubber, d.x + off, floorY + .06, dashZ - .18, -.7, 0, 0);
      // vents: hexagonal on the Huracan, plain slots elsewhere
      const ventX = [d.x - .34, cx, -d.x * .6].filter((v, i, a) => a.indexOf(v) === i);
      for (const vx of ventX) {
        if (id === 'huracan') cyl(.045, .045, .03, M.trim, vx, dashTopY - .05, dashZ - .14, Math.PI / 2, 0, Math.PI / 6, 6);
        else box(.13, .045, .03, M.trim, vx, dashTopY - .06, dashZ - .14, .2, 0, 0, .01);
      }
      if (id === 'huracan') cyl(.028, .028, .02, M.red, d.x + .3, dashTopY - .02, dashZ - .12, Math.PI / 2.6, 0, 0, 16); // red start cover
      if (id === 'g63') { // passenger grab handle across the squared dash
        cyl(.016, .016, .34, M.metal, px, dashTopY + .01, dashZ - .16, 0, 0, Math.PI / 2);
        for (const sx of [-1, 1]) cyl(.014, .014, .07, M.metal, px + sx * .16, dashTopY - .02, dashZ - .13, .6, 0, 0);
      }
      if (style.kind === 'police') {
        box(.3, .07, .24, M.trim, cx, d.y - .02, d.z + .28, 0, 0, 0, .02);
        const lc = makeCanvas(256, 160); laptopTex = canvasTex(lc);
        plane(.27, .17, screenMat(laptopTex), cx + (d.x < 0 ? .02 : -.02), d.y + .1, d.z + .22, Math.PI + (d.x < 0 ? -.18 : .18), -.25);
        box(.2, .05, .12, M.trim, cx, dashTopY - .18, dashZ - .1, 0, 0, 0, .01);
        sph(.012, M.red, cx - .05, dashTopY - .14, dashZ - .13); sph(.012, plain('#2f6fd0', .4), cx + .05, dashTopY - .14, dashZ - .13);
      }
      if (INDIAN.has(id)) {
        // small idol on the dash and a marigold garland under the mirror
        box(.09, .025, .06, M.gold, 0, dashTopY + .01, wsBaseZ - .14);
        sph(.026, M.orange, 0, dashTopY + .055, wsBaseZ - .14); sph(.017, M.gold, 0, dashTopY + .095, wsBaseZ - .14);
        const pts = [new THREE.Vector3(-.1, 0, 0), new THREE.Vector3(-.075, -.13, 0), new THREE.Vector3(0, -.18, -.01), new THREE.Vector3(.075, -.13, 0), new THREE.Vector3(.1, 0, 0)];
        put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, .006, 5), M.orange, 0, roofY - .16, wsTopZ - .08);
        for (let i = 0; i <= 10; i++) { const p = new THREE.CatmullRomCurve3(pts).getPoint(i / 10); sph(.009, i % 2 ? M.gold : plain('#c22e4a', .6), p.x, roofY - .16 + p.y, wsTopZ - .08 + p.z); }
        if (style.kind === 'truck' || style.kind === 'tempo' || style.kind === 'bus') for (let i = -2; i <= 2; i++) { // tassels off the header rail
          cyl(.003, .003, .13, plain(i % 2 ? '#2f9e63' : '#e2483d', .8), i * .16, roofY - .1, wsTopZ - .05, 0, 0, i * .06, 5);
          put(new THREE.ConeGeometry(.012, .035, 8), M.gold, i * .16 + i * .004, roofY - .18, wsTopZ - .05, Math.PI, 0, 0);
        }
      }
      // bonnet: a body-coloured panel from the dash base to the nose (the real shell is hidden)
      const noseZ = L / 2 - .06, noseY = style.kind === 'bus' ? dashTopY - .55 : dashTopY - .2;
      const bLen = Math.hypot(noseZ - wsBaseZ, noseY - dashTopY);
      const nose = K && this._bonnet(car, wsBaseZ); if (nose) group.add(...nose); else if (!K?.flat) box(W * .84, .035, bLen, M.body, 0, (dashTopY + noseY) / 2 - .01, (noseZ + wsBaseZ) / 2, Math.atan2(-(noseY - dashTopY), noseZ - wsBaseZ), 0, 0, .01);
      // windshield weather sheets just inside the glass
      const mkGlass = frost => { const tex = frost ? glassSheet(true) : null; const m = !frost ? rainGlass([(W + RW) * .46, wsLen], [-1, 1].map(sx => [sx * W * .16, -.03, sx * -1.42, sx * .22])) : new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); const mesh = new THREE.Mesh(new THREE.PlaneGeometry((W + RW) * .46, wsLen), m); mesh.position.set(0, (dashTopY + roofY) / 2, (wsBaseZ + wsTopZ) / 2 - .012); mesh.rotation.x = K ? Math.atan2(wsTopZ - wsBaseZ, wsDy) : wsTilt; mesh.renderOrder = 3; group.add(mesh); return m; };
      glassRain = mkGlass(false); glassFrost = mkGlass(true);
      // wipers parked along the base
      for (const sx of [-1, 1]) {
        const pv = new THREE.Group(); pv.position.set(sx * W * .16, dashTopY - .03, wsBaseZ + .04); pv.rotation.set(wsTilt, 0, sx * -1.42); group.add(pv);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(.012, wsLen * .55, .008), M.trim); arm.position.y = wsLen * .27; pv.add(arm);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(.014, wsLen * .81, .012), M.rubber); blade.position.set(0, wsLen * .525, .008); pv.add(blade);
        wipers.push({ pv, sx });
      }
      // steering column and wheel (spin group turns with the road wheels)
      const wheelY = d.y + .4, wheelZ = Math.min(d.z + .62, dashZ - .24), wheelR = style.kind === 'truck' || style.kind === 'bus' ? .24 : style.kind === 'tempo' || style.kind === 'suv' ? .205 : .19;
      cyl(.022, .022, .34, M.trim, d.x, (wheelY + dashTopY - .18) / 2, (wheelZ + dashZ) / 2, 1.05, 0, 0);
      spin = new THREE.Group(); spin.position.set(d.x, wheelY, wheelZ); spin.rotation.x = style.kind === 'bus' || style.kind === 'truck' ? .22 : .42; group.add(spin);
      const spinG = new THREE.Group(); spin.add(spinG); spin.userData.turn = spinG;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelR, .017, 10, 30), M.trim); spinG.add(rim);
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(wheelR * 2, .032, .018), M.trim); spinG.add(spoke);
      const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(.032, wheelR * 1.05, .018), M.trim); spoke2.position.y = -wheelR * .48; spinG.add(spoke2);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(.052, .052, .05, 16), M.trim); hub.rotation.x = Math.PI / 2; spinG.add(hub);
      const hornPad = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, .012, 16), style.kind === 'lux' ? M.carbon : M.dash); hornPad.rotation.x = Math.PI / 2; hornPad.position.z = -.03; spinG.add(hornPad);
      // mirrors that belong to the cab
      const mirGlass = (w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mirrorMat);
      for (const sx of [-1, 1]) {
        box(.03, .03, .2, M.trim, sx * (W / 2 + .02), dashTopY + .1, wsBaseZ + .1, 0, 0, 0);
        box(.17, .11, .03, M.trim, sx * (W / 2 + .09), dashTopY + .1, wsBaseZ + .12, 0, 0, 0, .015);
        const mf = mirGlass(.15, .09); mf.position.set(sx * (W / 2 + .09), dashTopY + .1, wsBaseZ + .1); mf.rotation.set(0, Math.PI, 0, 'YXZ'); group.add(mf);
      }
      // interior rear-view mirror over the windshield top
      box(.27, .075, .025, M.trim, 0, roofY - .09, wsTopZ - .05, -.12, 0, 0, .01);
      const rm = mirGlass(.245, .055); rm.position.set(0, roofY - .09, wsTopZ - .065); rm.rotation.set(-.12, Math.PI, 0, 'YXZ'); group.add(rm);
      // screens
      const cScr = makeCanvas(scr, scr / 2); clusterTex = canvasTex(cScr); this._clusterCanvas = cScr;
      const cCen = makeCanvas(scr, scr / 2); centreTex = canvasTex(cCen); this._centreCanvas = cCen;
      if (style.wide) {
        const wc = makeCanvas(scr, Math.round(scr * .36)); const base = canvasTex(wc); this._wideCanvas = wc; wideTexs = [];
        const R = .95, cz = dashZ - .19 + R;
        [-.42, 0, .42].forEach((a, i) => {
          const tx = base.clone(); tx.needsUpdate = true; tx.repeat.set(1 / 3, 1); tx.offset.set(i / 3, 0); wideTexs.push(tx);
          const mm = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .5, roughness: .3 }); screenMats.push(mm);
          plane(.3, .2, mm, R * Math.sin(a), dashTopY + .02, cz - R * Math.cos(a), Math.PI - a, -.12);
        });
      } else {
        const cw = style.kind === 'tempo' || style.kind === 'truck' || style.kind === 'bus' ? .3 : .34;
        plane(cw, cw / 2, screenMat(clusterTex), d.x, dashTopY + .005, dashZ - .178, Math.PI, -.2);
        box(cw + .03, cw / 2 + .03, .025, M.trim, d.x, dashTopY + .005, dashZ - .16, -.2, 0, 0);
        const cenW = style.kind === 'bus' ? .26 : .32;
        plane(cenW, cenW / 2, screenMat(centreTex), 0, dashTopY - .02, dashZ - .185, Math.PI, -.25); box(cenW + .03, cenW / 2 + .03, .02, M.trim, 0, dashTopY - .02, dashZ - .165, -.25, 0, 0);
      }
      this._intKind = 'cab';
    }
    finish();
    this._aimMirrors(group, mirrorMat, new THREE.Vector3(d.x, d.y + .74, d.z + .19));
    car.v.group.add(group);
    this._hide(car);
    this._int = { group, spin, barSpin, wipers, glassRain, glassFrost, screenMats, clusterTex, centreTex, wideTexs, laptopTex, style, kind: this._intKind, id };
    this._car = car; this._fare = 25; this._dist = 0; this._scrT = 0;
    if (laptopTex) paintLaptop(laptopTex.image.getContext('2d'), laptopTex.image.width, laptopTex.image.height, this._state(car));
  }
  _state(car) {
    const G = this.G, kmh = speedKmh(car.speed);
    let gear = '1';
    try { if (G.box?.name) gear = String(G.box.name); } catch { /* gearbox not built yet */ }
    if (car.speed < -.5) gear = 'R'; else if (Math.abs(car.speed) < .4) gear = 'N';
    let title = '';
    try { if (G.tube?.on && G.tube.cur) title = G.tube.cur.gu || G.tube.cur.t || ''; else if (G.audio?.radio?.on) title = G.audio.radio.nameGu || G.audio.radio.name || ''; } catch { /* audio not ready */ }
    return {
      id: car.id, kmh, s01: speed01(car.speed, car.spec.topSpeed), topKmh: speedKmh(car.spec.topSpeed),
      rpm: car.rpm ?? rev01(Math.abs(car.speed) / Math.max(1, car.spec.topSpeed)), gear,
      night: G.sky?.U?.night?.value || 0, rain: G.sky?.w?.rain || 0, snow: SZ.sno.value, temp: G.sky?.w?.temp ?? 10,
      t: G.time || 0, yaw: car.yaw, x: car.x, z: car.z, fare: this._fare,
      brake: !!car.brake, ind: car.ind || 0, siren: !!car.siren, lux: !!car.spec.lux, heavy: /truck|bus|tempo|plow/.test(car.id),
      lang: G.set?.lang === 'en' ? 'en' : 'gu', odo: `${Math.round(120000 + this._dist / 1000)} km`,
      title, titleHint: title ? '' : (G.set?.lang === 'en' ? 'R: radio' : 'R · રેડિયો'),
    };
  }
  // Open-cockpit F1 view: real car stays visible (nose, halo, front wishbones, spinning & steering tyres, front wing tips).
  // No roof, no windscreen, no wipers, no big centre mirror. Only side mirrors, F1 wheel with shift LEDs + OLED, gloved hands, visor-edge rain.
  _f1(car) {
    const G = this.G, group = new THREE.Group(), own = []; group.name = 'cockpit:f1';
    const carb = new THREE.MeshStandardMaterial({ color: '#17191f', roughness: .36, metalness: .22, envMapIntensity: 1.0 });
    const grip = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: .92, metalness: .02 });
    const metal = new THREE.MeshStandardMaterial({ color: '#8f98a6', roughness: .28, metalness: .88 });
    const glove = new THREE.MeshStandardMaterial({ color: '#15181e', roughness: .88, metalness: .04 });
    const cuff = new THREE.MeshStandardMaterial({ color: '#f28a16', roughness: .62, metalness: .06 });
    const dark = new THREE.MeshStandardMaterial({ color: '#0c0e12', roughness: .6, metalness: .15 });
    own.push(carb, grip, metal, glove, cuff, dark);
    const mir = this.mirrorMaterial();
    // Small live side mirrors perched on the car's mirror pods (left & right), facing the driver
    const mirHousing = new RoundedBoxGeometry(.134, .07, .016, 2, .008);
    for (const sx of [-1, 1]) {
      const mx = sx * .485, my = .842, mz = .9, ry = sx * .44; // on the driver's side of the car's own mirror pods
      const box = new THREE.Mesh(mirHousing, carb); box.position.set(mx, my, mz); box.rotation.set(-.04, ry, 0); group.add(box);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(.12, .056), mir);
      gl.position.set(mx - Math.sin(ry) * .0095, my, mz - Math.cos(ry) * .0095); gl.rotation.set(-.04, Math.PI + ry, 0, 'YXZ'); group.add(gl);
    }
    // Steering column shaft reaching forward into the tub bulkhead
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.016, .018, .28, 12), carb);
    shaft.position.set(0, .66, .515); shaft.rotation.x = Math.PI / 2 - .24; group.add(shaft);
    // Rectangular F1 steering wheel pivot
    const spin = new THREE.Group(); spin.position.set(0, .678, .39); spin.rotation.x = .32; group.add(spin);
    const sg = new THREE.Group(); spin.add(sg); spin.userData.turn = sg;
    const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); sg.add(m); return m; };
    // Carbon butterfly faceplate + upper/lower brow bars
    put(new RoundedBoxGeometry(.256, .134, .016, 2, .01), carb, 0, 0, 0);
    put(new RoundedBoxGeometry(.175, .022, .018, 2, .006), carb, 0, .064, -.002);
    put(new RoundedBoxGeometry(.165, .020, .016, 2, .006), carb, 0, -.062, -.001);
    // Sculpted side grips (ergonomic matte alcantara)
    for (const sx of [-1, 1]) {
      put(new RoundedBoxGeometry(.032, .112, .030, 3, .012), grip, sx * .128, -.004, -.006, 0, 0, sx * .1);
      put(new RoundedBoxGeometry(.028, .034, .026, 2, .009), grip, sx * .115, .048, -.004, 0, 0, sx * -.35);
      // Shift paddle behind the grip
      put(new THREE.BoxGeometry(.044, .024, .005), metal, sx * .095, .012, .016, 0, 0, sx * -.12);
    }
    // racing gloves: black with saffron knuckle pad and cuff, pale seams, navy sleeves; they turn with the wheel
    const pale = new THREE.MeshStandardMaterial({ color: '#c9ced6', roughness: .7 }), suit = new THREE.MeshStandardMaterial({ color: '#16264d', roughness: .9 }); own.push(pale, suit);
    for (const [mat, geo] of gloveParts(glove, cuff, pale, suit)) sg.add(new THREE.Mesh(geo, mat));
    // Bright OLED display face (512x256)
    const cW = LEAN ? 256 : 512, cH = cW / 2, cScr = makeCanvas(cW, cH), clusterTex = canvasTex(cScr);
    const scrMat = new THREE.MeshBasicMaterial({ map: clusterTex, toneMapped: false }); own.push(clusterTex, scrMat);
    const scrMesh = put(new THREE.PlaneGeometry(.124, .062), scrMat, 0, .012, -.0125, 0, Math.PI, 0);
    scrMesh.rotation.order = 'YXZ';
    put(new RoundedBoxGeometry(.132, .07, .006, 2, .004), dark, 0, .012, -.0075);
    // 15 individual glowing shift-light LEDs across top edge (5 green, 5 red, 5 blue)
    const shiftLeds = [];
    for (let i = 0; i < 15; i++) {
      const hex = i < 5 ? '#1ce060' : i < 10 ? '#ff2a22' : '#269dff';
      const lm = new THREE.MeshBasicMaterial({ color: '#14171c', toneMapped: false }); own.push(lm);
      const led = put(new THREE.BoxGeometry(.0072, .008, .005), lm, .063 - i * .009, .062, -.0125);
      shiftLeds.push({ mat: lm, onCol: new THREE.Color(hex), offCol: new THREE.Color('#14171c') });
      void led;
    }
    // Coloured tactile push buttons flanking the display
    const btns = [
      [-.084, .034, '#e02820'], [-.078, .010, '#2a78f0'], [-.084, -.016, '#f2c820'], [-.072, -.038, '#28c858'],
      [.084, .034, '#24c8e8'], [.078, .010, '#e87818'], [.084, -.016, '#f2f4f8'], [.072, -.038, '#e02820'],
    ];
    for (const [bx, by, bc] of btns) {
      const bm = new THREE.MeshStandardMaterial({ color: bc, emissive: bc, emissiveIntensity: .18, roughness: .35 }); own.push(bm);
      put(new THREE.CylinderGeometry(.0065, .007, .008, 12), bm, bx, by, -.010, Math.PI / 2, 0, 0);
    }
    // 3 rotary encoder knobs along the bottom face
    for (const [kx, kc] of [[-.036, '#e02820'], [0, '#2a98f0'], [.036, '#f28a16']]) {
      const km = new THREE.MeshStandardMaterial({ color: kc, roughness: .38, metalness: .2 }); own.push(km);
      put(new THREE.CylinderGeometry(.011, .012, .011, 14), km, kx, -.040, -.011, Math.PI / 2, 0, 0);
      put(new THREE.BoxGeometry(.003, .014, .004), dark, kx, -.040, -.017);
    }
    // our own halo for this view: the model's one is cut away, the hoop rides above the eye line, the centre pillar stays thin
    const halo = new THREE.Group(); group.add(halo);
    const hoop = new THREE.CatmullRomCurve3([[-.34, -.22, -.3], [-.37, -.06, 0], [-.31, -.01, .36], [-.17, 0, .56], [0, 0, .62], [.17, 0, .56], [.31, -.01, .36], [.37, -.06, 0], [.34, -.22, -.3]].map(q => new THREE.Vector3(...q)));
    halo.add(new THREE.Mesh(new THREE.TubeGeometry(hoop, 48, .024, 10), carb));
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, -.5, 0), carb); pillar.position.z = .62; halo.add(pillar);
    const cut = this._noHalo(car); group.add(...cut.add);
    // Visor-edge rain drops ring attached to camera (clear centre, drops only at helmet visor edge)
    const vm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { uT: { value: 0 }, uA: { value: 0 }, uV: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4((uv * 2. - 1.), 0., 1.); }',
      fragmentShader: `uniform float uT, uA, uV; varying vec2 vU;
        float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        void main(){
          if (uA < .03) discard;
          vec2 p = vU * 2. - 1.; float r = length(p * vec2(.88, 1.05));
          float edge = smoothstep(.68, 1.02, r);
          if (edge < .01) discard;
          vec2 dir = normalize(p + 1e-4);
          vec2 flow = p - dir * uT * (.05 + uV * .24);
          vec2 g = flow * vec2(18., 11.); vec2 c = floor(g), f = fract(g) - .5;
          float a = h(c); if (a < .62) { gl_FragColor = vec4(0.); discard; }
          float rad = .12 + .16 * h(c + 3.1); float d = length(f * vec2(1., .65));
          float drop = (1. - smoothstep(rad * .5, rad, d)) * edge * min(1., uA * 1.4);
          float spec = pow(max(0., 1. - length(f - vec2(-.04, .05)) / (rad * .7)), 3.) * drop;
          gl_FragColor = vec4(vec3(.78, .86, .95) * .65 + vec3(spec * .8), drop * .46);
        }`,
    });
    const visor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), vm);
    visor.frustumCulled = false; visor.renderOrder = 10; visor.visible = false;
    G.cam.add(visor); this._visor = visor;
    this._shell = cut.hide; for (const m of cut.hide) { m.userData._cv = m.visible; m.visible = false; }
    const driver = this._drv(car);
    this._aimMirrors(group, mir, new THREE.Vector3(driver.x, driver.y + .74, driver.z + .12));
    car.v.group.add(group); this._intKind = 'f1';
    this._int = { group, spin, halo, pillar, shiftLeds, visorMat: vm, clusterTex, screenMats: [], style: { kind: 'f1' }, kind: 'f1', id: 'f1', own, f1: 1, seat: { up: 0, top: .14 } };
    this._car = car; this._dist = 0; this._scrT = 0; this._drawScreens(car);
  }
  // copies of the real bodywork without the halo triangles, so the rest of the car stays in view
  _noHalo(car) {
    const hide = [], add = [];
    for (const o of car.v.real?.root.children || []) {
      if (!o.isMesh || !o.geometry.index) continue; const g = o.geometry;
      if (g.userData.noHalo === undefined) {
        const P = g.attributes.position, I = g.index.array, keep = [];
        for (let i = 0; i < I.length; i += 3) {
          const a = I[i], b = I[i + 1], c = I[i + 2], x = Math.abs(P.getX(a) + P.getX(b) + P.getX(c)) / 3, y = (P.getY(a) + P.getY(b) + P.getY(c)) / 3, z = (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3;
          const loop = x < (z > .85 ? .4 : .46) && y > .665 && y < .97 && z > -.3 && z < 1.3 && !(z < -.06 && x < .24), post = x < .08 && y > .62 && y < .97 && z > .2 && z < 1.3;
          if (!loop && !post) keep.push(a, b, c);
        }
        let n = null; if (keep.length < I.length) { n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(keep); n.computeBoundingSphere(); }
        g.userData.noHalo = n;
      }
      if (!g.userData.noHalo) continue;
      const m = new THREE.Mesh(g.userData.noHalo, o.material); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.userData.keep = m.userData.shared = 1; m.receiveShadow = true; m.castShadow = o.castShadow;
      // the car group may carry the real model under an offset, so place the copy in the car's own space
      o.updateWorldMatrix(true, false); car.v.group.updateWorldMatrix(true, false); m.matrix.copy(car.v.group.matrixWorld).invert().multiply(o.matrixWorld).decompose(m.position, m.quaternion, m.scale);
      hide.push(o); add.push(m);
    }
    return { hide, add };
  }
  _drawScreens(car) {
    const it = this._int; if (!it) return;
    const st = this._state(car), fx = this._fxv, s = SAFE[it.real], centre = (g, w, h) => {
      if (!s) return drawCarPlay(this.G, g, 0, 0, w, h);
      const W = w * s[2], H = h * s[3], k = Math.min(1, W / 470, H / 210); // never the small layout on a wide screen
      g.fillStyle = '#05070b'; g.fillRect(0, 0, w, h); g.save(); g.translate(w * s[0], h * s[1]); g.scale(k, k); drawCarPlay(this.G, g, 0, 0, W / k, H / k); g.restore();
    };
    if (fx) { st.rpm = fx.rpm; st.kmh = fx.kmh; st.dm = fx.cfg.dm; st.dmName = driveModeNames(car.id, it.real)[st.dm]; }
    if (it.f1) {
      const a = it.clusterTex?.image; if (a) { paintF1Wheel(a.getContext('2d'), a.width, a.height, st); it.clusterTex.needsUpdate = true; }
      return;
    }
    if (it.real) { // small phones draw one of the two screens at a time
      it.n++; const a = it.clusterTex?.image, b = it.centreTex?.image, nav = (g, x, y, w, h) => navScreen(this.G, g, x, y, w, h, 1);
      if (a && (!LEAN || it.n & 1)) { instruments(it.real, a.getContext('2d'), a.width, a.height, st, nav); it.clusterTex.needsUpdate = true; }
      if (b && (!LEAN || !(it.n & 1))) { centre(b.getContext('2d'), b.width, b.height); it.centreTex.needsUpdate = true; }
    } else if (it.kind === 'open') { const c = it.clusterTex.image; paintCluster(c.getContext('2d'), c.width, c.height, st); it.clusterTex.needsUpdate = true; }
    else if (it.wideTexs) { const c = it.wideTexs[0].image; paintWide(c.getContext('2d'), c.width, c.height, st); for (const t of it.wideTexs) t.needsUpdate = true; }
    else {
      const a = it.clusterTex.image; paintCluster(a.getContext('2d'), a.width, a.height, st); it.clusterTex.needsUpdate = true;
      const b = it.centreTex.image; centre(b.getContext('2d'), b.width, b.height); it.centreTex.needsUpdate = true;
    }
    if (it.real) cabinNight(st.night);
    const glow = it.real ? 1.9 - st.night * .95 : .45 + st.night * 1.15;
    for (const m of it.screenMats) m.emissiveIntensity = glow;
    for (const m of it.lit || []) m.emissiveIntensity = it.real === 'bmwm' ? (.65 + st.night * .95) : (.7 - st.night * .25);
    it.aGlow = .62 + st.night * .3; // soft, so the strips keep their colour instead of burning out
    for (const l of it.ambLights || []) l.intensity = .05 + st.night * .4;
    if (it.rearRoof) it.rearRoof.emissiveIntensity = 1 - st.night * .75;
    if (it.glassRain) { const u = it.glassRain.uniforms; const fall = this.G.sky?.w?.fall || 0; u.uF.value = clamp(fall * 1.05); u.uA.value = Math.max(clamp(st.rain * 1.1), fall > .1 ? .12 + fall * .16 : 0); u.uN.value = st.night; }
    if (it.glassFrost) { it.heat = Math.min(1, (it.heat || 0) + 1 / 900); it.glassFrost.opacity = clamp(st.snow * clamp((3 - st.temp) / 10, 0, 1) * (.6 - .42 * it.heat)); it.glassFrost.color.setScalar(1 - .72 * (st.night ?? this.G.sky?.U?.night?.value ?? 0)); } // the heater slowly clears it
  }
  // The mirror picture must have the very same format as the main picture (colour type, samples, depth and stencil). With any other
  // format the graphics card builds every shader of the city a second time, and the game stood still for three seconds.
  // One rear camera for all three pieces of glass. Project rays in car space:
  // +X is the driver's left and the right of the rear camera. This also handles
  // imported mirrors with reversed UVs or a negative scale on one side.
  _aimMirrors(group, mat, eye) {
    const p = new THREE.Vector3(), center = new THREE.Vector3(), ray = new THREE.Vector3();
    const normal = new THREE.Vector3(), out = new THREE.Vector3();
    group.updateMatrixWorld(true);
    this._fr = 0;
    const glass = group.userData.glass = [];
    group.traverse(o => {
      if (o.material !== mat) return;
      glass.push(o);
      if (o.userData.keep) {
        o.geometry = o.geometry.clone();
        o.userData.keep = false;
      }
      const geo = o.geometry, pos = geo.attributes.position;
      const uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
      geo.computeBoundingBox();
      geo.boundingBox.getCenter(center).applyMatrix4(o.matrixWorld);
      const side = Math.abs(center.x) > .3 ? Math.sign(center.x) : 0;
      out.set(.285 * side, side ? -.047 : -.012, -1).normalize();
      // Aim the bisector at the seated driver. Convex side mirrors cover
      // the next lane even when the passenger mirror is farther away.
      normal.subVectors(eye, center).normalize().add(out).normalize();
      const spread = side ? Math.min(4, 2.85 * center.distanceTo(eye)) : 1.6;
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        ray.subVectors(p, eye).normalize().reflect(normal);
        ray.sub(out).multiplyScalar(spread).add(out);
        const depth = Math.max(.4, -ray.z);
        uv.setXY(i, .5 + ray.x / (1.44 * depth), .5 + (ray.y / depth + .06) / .54);
      }
      geo.setAttribute('uv', uv);
    });
  }
  mirrorMaterial() {
    const G = this.G, main = G.occ?.capture, n = main?.samples || 0;
    if (this._rt && this._rt.samples === n && !!main === this._rt.like) return this._mirror;
    this._rt?.dispose();
    if (main) {
      this._rt = main.clone();
      this._rt.setSize(LEAN ? 512 : 1024, LEAN ? 192 : 384);
      G.r.initRenderTarget(this._rt);
    } else {
      // Low renders straight to the screen. Copy a small scissored view in
      // the same framebuffer so the driver never switches pipeline formats.
      const texture = new THREE.FramebufferTexture(256, 96);
      texture.minFilter = texture.magFilter = THREE.LinearFilter;
      this._rt = { texture, samples: 0, dispose: () => texture.dispose() };
    }
    this._rt.like = !!main;
    const m = this._mirror ||= new THREE.MeshBasicMaterial({ color: 0xe2ebee, toneMapped: false, side: THREE.DoubleSide });
    m.map = this._rt.texture;
    m.needsUpdate = true;
    m.onBeforeCompile = THREE.Material.prototype.onBeforeCompile;
    m.customProgramCacheKey = THREE.Material.prototype.customProgramCacheKey;
    m.userData.rt = 1;
    if (!main) {
      m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = sRGBTransferEOTF(diffuseColor).rgb;'); };
      m.customProgramCacheKey = () => 'mir-screen';
    }
    return m;
  }
  // The mirror picture is the whole street drawn once more. A rickshaw has no mirror glass at all, and looking to the
  // side leaves none on screen: then there is nothing to draw it for.
  _seesMirror(it, C) {
    const g = it?.group?.userData.glass; if (!g) return true;
    if (!g.length) return false;
    C.updateMatrixWorld(); it.group.updateWorldMatrix(true, false);
    _mv.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); _mf.setFromProjectionMatrix(_mv);
    for (const o of g) {
      const G0 = o.geometry; if (!G0.boundingSphere) G0.computeBoundingSphere();
      o.updateWorldMatrix(true, false); _ms.copy(G0.boundingSphere).applyMatrix4(o.matrixWorld); _ms.radius += .04;
      if (_mf.intersectsSphere(_ms)) return true;
    }
    return false;
  }
  _rearView(car) {
    const G = this.G;
    this.mirrorMaterial(); // Quality may have changed while seated.
    const rt = this._rt;
    const cam = this._rear ||= new THREE.PerspectiveCamera(2 * Math.atan(.27) * 180 / Math.PI, 8 / 3, .16, 110);
    const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    cam.position.set(car.x, this._eyeW.y, car.z);
    cam.lookAt(car.x - fx, cam.position.y - .06, car.z - fz);
    carView(G, car, cam, rt.like ? rt : null, rt.like ? null : rt.texture);
  }
  camera(dt) {
    const G = this.G;
    if (!G?.cam || G.demo || G.plane?.on) { if (this._on) this.leave(); return false; }
    if ((G.camMode || 0) !== 2) { if (this._on) this.leave(); return false; }
    const P = G.player, C = G.cam, car = P.car || (P.ride?.v ? P.ride : null); // the driver, or a passenger in any seat
    // a face-to-face talk keeps its own shot; hand the camera back cleanly
    if (!car && G.talk?.person && Math.hypot(G.talk.person.x - P.x, G.talk.person.z - P.z) < 9 && !G.inside) {
      if (this._on) { this._clearCar(); this._setHead(false); this._restoreCam(); this._on = false; }
      return false;
    }
    if (car && this._wait(car, dt)) { if (this._on) { this._setHead(false); this._restoreCam(); this._on = false; } return false; }
    if (!car) { this.fx.reset(); this._warm(this._next(dt), dt); }
    this._on = true; this._low(!!(car && SIT[car.id]));
    const wantFov = C.aspect < .8 ? 68 : 72;
    G.cp = clamp(G.cp || 0, -1.3, 1.3);
    let handled = false;
    if (car) handled = this._carCam(dt, P, C, car); else handled = this._footCam(dt, P, C);
    if (handled) {
     
      if (Math.abs(C.fov - wantFov) > .05) { C.fov += (wantFov - C.fov) * (1 - Math.exp(-dt * 4)); }
      if (Math.abs(C.near - .05) > 1e-4) C.near = .05;
      C.updateProjectionMatrix();
      // main.js decays its shake in its own camera body, which we replaced: own it here
      if (G.shake > 0) {
        G.shake = Math.max(0, G.shake - dt * 1.7);
        const s = G.shake * G.shake, t = (G.time || 0) * 34, J = G.jd || [0, 0];
        C.position.x += (Math.sin(t) * .035 + J[0] * .16) * s; C.position.y += Math.sin(t * 1.31) * .045 * s; C.position.z += (Math.cos(t * .87) * .035 + J[1] * .16) * s;
        C.rotateZ(Math.sin(t * .7) * .014 * s);
      }
      return true;
    }
    return false;
  }
  _footCam(dt, P, C) {
    const G = this.G;
    if (this._car && !this._parked && this._car !== this._soon) this._clearCar(); else if (this._car && !this._parked && this._int) this._park();
    if (G.me?.group) G.me.group.visible = true;
    this._setHead(false); if ((this.foot ||= new FootCam(this)).update(dt, P, C)) return true; // the plain view below is for a body that has not loaded
    this._setHead(true);
    const speed = Math.hypot(P.vx || 0, P.vz || 0);
    // turn the body to face the look once the neck would have to twist past sixty degrees
    if (speed < .4 && !P.rag && !G.dial?.fly && !G.talk) {
      const dd = angd(P.yaw || 0, G.cy || 0);
      if (Math.abs(dd) > Math.PI / 3) P.yaw += dd * (1 - Math.exp(-dt * 5));
    }
    const stepLen = lerp(.72, 1.25, clamp((speed - 2.6) / 3.6));
    this._ph += speed * dt / stepLen * TAU;
    const moving = clamp(speed / 3, 0, 1);
    const bob = moving > .02 ? Math.sin(this._ph * 2) * lerp(.012, .026, clamp((speed - 2) / 4)) : 0;
    const breath = Math.sin((G.time || 0) * 1.6) * .004 * (1 - moving * .7);
    const headY = clamp(G.me?.headY || 1.62, 1.3, 1.78);
    let eyeY = (P.y || 0) + headY + bob + breath;
    if (G.inside) eyeY = Math.min(eyeY, G.inside.h - .22);
    const fx = Math.sin(G.cy || 0), fz = Math.cos(G.cy || 0), cp = clamp(G.cp || 0, -1.3, 1.3);
    _eye.x = P.x + fx * .08; _eye.z = P.z + fz * .08;
    // keep the eye out of walls and inside furniture instead of clipping through them
    if (G.walls) { const p = { x: _eye.x, z: _eye.z }; G.walls.push(p, .25, 1.05); _eye.x = p.x; _eye.z = p.z; }
    C.position.set(_eye.x, eyeY, _eye.z);
    const co = Math.cos(cp);
    _t.set(_eye.x + fx * co * 10, eyeY - Math.sin(cp) * 10, _eye.z + fz * co * 10);
    C.lookAt(_t);
    const sway = moving > .02 ? Math.sin(this._ph) * .012 * moving : 0;
    C.rotateZ(sway + Math.sin((G.time || 0) * .9) * .0015);
    G.headPos?.set(P.x, (P.y || 0) + headY, P.z);
    return true;
  }
  _carCam(dt, P, C, car) {
    const G = this.G, spec = car.spec, d0 = this._drv(car), R = !P.car; let d = d0, bk = 0;
    if (R) { const L = G.multi.seats(spec), q = L[Math.min(P.seat || 0, L.length - 1)] || [spec.driver.x, spec.driver.y, spec.driver.z - .7], k = spec.driver, back = q[2] < k.z - .3; d = { x: Math.abs(q[0] + k.x) < .01 ? -d0.x : Math.abs(q[0] - k.x) < .01 ? d0.x : q[0], y: d0.y + (back ? .04 : 0), z: d0.z + q[2] - k.z }; bk = back && !spec.twoWheeler; if (bk && this._cab(car)) { const K = this._cab(car), rn = car.v.real?.name; d.x *= .5; d.z += .1; d.y = Math.min(d0.y + (rn === 'hatch' ? .07 : .04), K.top[0] - .145 - .74); } this.rx = d0.x - d.x; this.rz = d0.z - d.z; }
    if (car.v.fresh) { car.v.fresh = 0; this._clearCar(); this._car = null; }
    if (this._parked && this._car === car) this._unpark(); else if (this._car !== car) { this._clearCar(); try { this._build(car); } catch (err) { console.warn('cockpit build failed', err?.message); this._car = car; this._int = null; } }
    if (this._int?.kind === 'cab') { const it = this._int; if (bk && !it.rear) { try { it.group.add(it.rear = this._rearCabin(car, d0, d0.z - (this.rz || 0))); } catch (err) { console.warn('rear cabin', err?.message); it.rear = new THREE.Group(); } } if (it.rear) it.rear.visible = !!bk; this._applyRearClip(it, !!bk, car, d0); }
    const isF1 = this._int?.f1;
    this._setHead(true);
    if (G.me?.group) G.me.group.visible = !isF1; // F1 uses sculpted gloved hands on the wheel grips so the torso never clips the low eye
    const speed = car.speed || 0;
    this._dist += Math.abs(speed) * dt;
    if (car.id === 'rickshaw' || car.id === 'chakdo') this._fare += Math.abs(speed) * dt * .018;
    // look recentres on the road 1.5 s after the last drag (G.lookT is set by the look input)
    G.lookT = Math.max(0, (G.lookT || 0) - dt);
    if (R) { // a passenger looks where they like and the view turns with the car; it comes back to the road after a while
      if (this._ry !== undefined) G.cy = (G.cy || 0) + angd(this._ry, car.yaw); this._ry = car.yaw; this._idle = G.lookT ? 0 : (this._idle || 0) + dt; if (this._idle > 3.5) { G.cy += angd(G.cy, car.yaw) * (1 - Math.exp(-dt * 1.1)); G.cp += (.08 - (G.cp || 0)) * (1 - Math.exp(-dt * 1.1)); }
    } else if (!G.lookT) {
      const rest = isF1 ? .06 : (SIT[car.id]?.[2] ?? (this._int?.seat ? .1 : .14)); const target = speed < -2 ? car.yaw + Math.PI : car.yaw;
      G.cy += angd(G.cy || 0, target) * (1 - Math.exp(-dt * 2.2));
      G.cp += (rest - (G.cp || 0)) * (1 - Math.exp(-dt * 1.6));
    }
    const accel = dt > 0 ? clamp((speed - this._pv) / dt, -14, 14) : 0; this._pv = speed;
    this._ax += (accel - this._ax) * (1 - Math.exp(-dt * (isF1 ? 9 : 3.2)));
    const lat = clamp((car.yr || 0) * speed, -10, 10); this._lat += (lat - this._lat) * (1 - Math.exp(-dt * (isF1 ? 9 : 6)));
    const kerb = isF1 ? clamp((car.bp || 0) * .18, -.018, .018) : 0;
    const localX = d.x + clamp(-this._lat * (isF1 ? .008 : .005), -.05, .05);
    const sit = R ? [0, 0] : SIT[car.id] || [0, 0]; const localZ = d.z + .12 + sit[1] + (this._int?.kind === 'cab' ? .07 : 0) + clamp(-this._ax * (isF1 ? .005 : .004), -.045, .045);
    const sp01 = clamp(Math.abs(speed) / (isF1 ? 75 : 12), 0, 1);
    const vib = isF1 ? (Math.sin((G.time || 0) * 39) * .0024 + Math.sin((G.time || 0) * 71) * .0014) * sp01 + kerb : Math.sin((G.time || 0) * 27) * .0004 * sp01;
    const st = this._int?.seat, lift = isF1 ? ((G.set?.seat ?? .5) - .5) * .08 : bk ? ((G.set?.seat ?? .5) - .5) * .08 : (st ? clamp(st.up + ((G.set?.seat ?? .5) - .5) * .16, -.06, st.top) : ((G.set?.seat ?? .5) - .5) * .12);
    const eyeY = d.y + .74 + (this._int?.up || 0) + sit[0] + lift + vib + clamp(-this._ax * (isF1 ? .0025 : .002), -.02, .02);
    const sn = Math.sin(car.yaw), cs = Math.cos(car.yaw);
    const ex = car.x + localX * cs + localZ * sn, ez = car.z - localX * sn + localZ * cs;
    C.position.set(ex, eyeY + (car.y || 0), ez);
    this._eyeW.copy(C.position);
    // the driver glances into a bend: a few degrees, slow to come and slow to go, off while looking round or going slowly
    const bend = R || G.lookT || speed < 1.5 || G.set?.glance === 'off' ? 0 : clamp((car.steer || 0) * .1 + (car.yr || 0) * .16, -.15, .15) * clamp((speed - 1.5) / 5) * (1 - .45 * clamp((speed - 14) / 25));
    this._gl = (this._gl || 0) + (bend - (this._gl || 0)) * (1 - Math.exp(-dt * (Math.abs(bend) > Math.abs(this._gl || 0) ? 2.4 : 1.8))); const look = (G.cy || 0) + this._gl;
    const cp = clamp(G.cp || 0, -1.3, 1.3) + (isF1 ? clamp(-this._ax * .0035, -.025, .028) : 0), fx = Math.sin(look), fz = Math.cos(look), co = Math.cos(cp);
    this.head = angd(car.yaw, look);
    _t.set(ex + fx * co * 10, C.position.y - Math.sin(cp) * 10, ez + fz * co * 10);
    C.lookAt(_t);
    C.rotateZ(clamp(-this._lat * (isF1 ? .011 : .006), -.05, .05) - this._gl * .12 + (isF1 ? kerb * .8 : 0));
    // the head moves with the car: pitch, roll and bumps tilt the road outside, while the dashboard stays still in front of you
    if (!isF1 && !spec.twoWheeler) { const g = car.v.group, q = this._rq ||= new THREE.Quaternion(), y = this._yq ||= new THREE.Quaternion(), v = this._rv ||= new THREE.Vector3(); if (Math.abs(g.rotation.x) + Math.abs(g.rotation.z) > 2e-4) { q.copy(g.quaternion).multiply(y.setFromAxisAngle(UPY, -g.rotation.y)); v.set(ex - car.x, eyeY, ez - car.z).applyQuaternion(q); C.position.set(car.x + v.x, v.y + (car.y || 0), car.z + v.z); C.quaternion.premultiply(q); this._eyeW.copy(C.position); } }
    G.headPos?.set(ex, C.position.y, ez);
    const it = this._int;
    if (it) { // needle sweep, mood lighting, head-up display
      if (!R) this.fx.onEnter(car);
      const s = this._state(car); s.rider = R; const v = this._fxv = this.fx.step(dt, car, it, s, this.head, this._ax, this._lat);
      for (const m of it.amb || []) m.emissiveIntensity = it.aGlow * v.ambMult;
      for (const m of it.amb2 || []) m.emissiveIntensity = it.aGlow * v.ambMult;
      for (const c of AMB.uAC.value) c.setRGB(0, 0, 0);
      if (it.domeP) {
        C.updateMatrixWorld(); it.group.updateWorldMatrix(true, false);
        const at = (i, p) => AMB.uAP.value[i].copy(p).applyMatrix4(it.group.matrixWorld).applyMatrix4(C.matrixWorldInverse);
        AMB.uAU.value.set(0, 1, 0).transformDirection(it.group.matrixWorld).transformDirection(C.matrixWorldInverse);
        it.ambLights.forEach((l, i) => { at(i, l.p); AMB.uAC.value[i].copy(l.color).multiplyScalar(l.intensity * v.ambMult); });
        at(2, it.domeP); if (v.cfg?.dome) AMB.uAC.value[2].setRGB(.16, .13, .09);
      }
    }
    if (it) {
      if (it.spin?.userData?.turn) it.spin.userData.turn.rotation.z = -wheelAngle(car.steer || 0, spec.twoWheeler ? .5 : .62, it.f1 ? Math.PI * .62 : WHEEL_MAX);
      if (it.shiftLeds) {
        const rpm = clamp(car.rpm ?? rev01(Math.abs(speed) / Math.max(1, spec.topSpeed))), lit = Math.round(15 * rpm), flash = rpm > .95 && ((G.time || 0) * 14 % 2 < 1);
        for (let i = 0; i < it.shiftLeds.length; i++) { const q = it.shiftLeds[i]; q.mat.color.copy(flash || i < lit ? q.onCol : q.offCol); }
      }
      if (it.halo) { // hoop's lower edge near the top tenth of the picture, pillar 3% of its width, on any screen
        const tv = Math.tan(C.fov * Math.PI / 360), h = .58 * Math.tan(Math.atan(.9 * tv) - .06), top = d.y + .74 + sit[0] + lift + h;
        it.halo.position.y = top; const r = .015 * 2 * .58 * tv * C.aspect; it.pillar.scale.set(Math.min(.024, r), top - .6, Math.min(.024, r));
      }
      const rest = it.barSpin?.userData.rest, own = car.v.group.userData.bars?.[4];
      if (rest && own) { it.barSpin.position.copy(rest[0]).sub(own.position).applyQuaternion(own.quaternion).add(own.position); it.barSpin.quaternion.copy(own.quaternion).multiply(rest[1]); } // the meter goes round with the three-wheeler's own bars
      else if (it.barSpin) it.barSpin.rotation.y = (car.steer || 0) * 1.15;
      if (it.wheel) { const a = wheelAngle(car.steer || 0, .62); it.wheel.quaternion.setFromAxisAngle(it.wheel.userData.ax, a); if (!R) this._hold(it, a); }
      const rain = G.sky?.w?.rain || 0;
      if (it.visorMat) { it.visorMat.uniforms.uT.value = (G.time || 0) % 3600; it.visorMat.uniforms.uA.value = clamp(rain * 1.1); it.visorMat.uniforms.uV.value = clamp(Math.abs(speed) / 60); this._visor.visible = rain > .05; }
      if (it.glassRain) { const u = it.glassRain.uniforms; u.uT.value = (G.time || 0) % 3600; u.uV.value = Math.min(1, Math.hypot(car.vx || 0, car.vz || 0) / 26); u.uHit.value += dt; if (G.wetHit && u.uHit.value > 1.6) { u.uHit.value = 0; u.uHk.value = G.wetHit; u.uHs.value = Math.random(); if (rain <= .08) this._wp = Math.max(this._wp, .001); } G.wetHit = 0; it.glassRain.visible = u.uA.value > .03 || u.uF.value > .03 || u.uHit.value < 5; GLASS.want = it.glassRain.visible ? 1 : 0; }
      const fall = G.sky?.w?.fall || 0, wetG = rain > .08 || fall > .2; const hz = rain > .75 || fall > .9 ? .95 : .62, wn = this._wp + dt * hz; this._wp = wetG ? wn % 1000 : this._wp && Math.floor(wn) === Math.floor(this._wp) ? wn : 0; const wiping = wetG || this._wp > 0; const sweep = (1 - Math.cos(this._wp * Math.PI * 2)) / 2; if (it.glassRain) { it.glassRain.uniforms.uPh.value = this._wp; it.glassRain.uniforms.uHz.value = hz; }
      for (const w of it.wipers || []) {
        if (w.both) { w.pv.visible = wiping; w.pv.rotation.z = lerp(1.42, -.12, sweep); continue; }
        w.pv.rotation.z = lerp(w.sx * -1.42, w.sx * .22, sweep);
      }
      if ((this._scrT -= dt) <= 0) { this._scrT = 1 / 15; this._drawScreens(car); }
      if (this._rt) { if (!this._seesMirror(it, C)) this._fr = 0; else if (this._fr++ % (G.set.q === 'low' ? 6 : G.ft > 19 ? 4 : 3) === 0) this._rearView(car); } // the mirrors give way first when time is short
    }
    return true;
  }
}
