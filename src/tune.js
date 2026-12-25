// Tuning. Real Regina garages on the map do the kind of work they are known for; the phone app orders the same parts.
// Prices and parts are made up for the game.
import * as THREE from 'three';
import { scans } from './scans.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VEHICLES, createVehicle } from './vehicles.js';
import { SOUNDS } from './exhaust.js';
import { CREDITS } from './exhaustdata.js';
import { LEAN } from './lean.js';
import { SZ } from './season.js';
import { X } from './lifeui.js';
import { clamp, rnd } from './actors.js';
import { apply, openBench } from './setup.js';
import { money } from './life.js';
import {
  BODY_CATS, FINISHES, STRIPES, EXTRA_PAINTS, RIMS, RIM_COLS, CAL_COLS,
  TINTS, HEAD_COLS, RIDE_STEPS, SPACERS, LOOK_NEW, cleanPlate, cleanHex,
  applyParts, PreviewCam, RIM_SVG, PREVIEW_ANGLES, bodyPrice, lookLow,
} from './parts.js';
const TOP_GAIN = 0.095; // shared top-speed factor: max tune gains ~7.1% (GT 63 S ~339 km/h)
const EXHAUST_MAP = { m3: 'm3c', x5m: 'm5', sedan: 'accord', suv: 'explorer', police: 'explorer', pickup: 'f150', hatch: 'nano', bike: 'bullet', citybus: 'bus', plow: 'truck' };
const SOUND_LABELS = {
  m3: X('BMW M3 (E36) I6', 'BMW M3 (E36) I6'),
  accord: X('હોન્ડા એકોર્ડ I4', 'Honda Accord I4'),
  explorer: X('ફોર્ડ એક્સપ્લોરર V6', 'Ford Explorer EcoBoost V6'),
  f150: X('ફોર્ડ F-150 V8', 'Ford F-150 V8'),
  nano: X('નાની 2-સિલિન્ડર હેચબેક', 'Small 2-cyl hatch'),
  truck: X('ભારે ડીઝલ ટ્રક', 'Heavy diesel truck'),
  bus: X('ડીઝલ બસ', 'Diesel bus'),
  rickshaw: X('ઓટો રિક્ષા', 'Auto rickshaw'),
  scooter: X('સ્કૂટર', 'Scooter'),
  bullet: X('રોયલ એનફીલ્ડ બુલેટ', 'Royal Enfield Bullet'),
  chakdo: X('છકડો ડીઝલ', 'Chakdo single-cyl diesel'),
  tempo: X('ટેમ્પો ડીઝલ', 'Tempo small diesel'),
};
const soundLabel = n => SOUND_LABELS[n] || VEHICLES[n] || X(n, n);
// Exhaust tip positions [x, y, zOff, sideYaw] in vehicle local space (+Z forward, -Z rear)
const EXHAUST_TIPS = {
  m5: [[-.58, .33, -.02, 0], [-.44, .33, -.02, 0], [.44, .33, -.02, 0], [.58, .33, -.02, 0]],
  gt63: [[-.62, .38, -.02, 0], [-.49, .38, -.02, 0], [.49, .38, -.02, 0], [.62, .38, -.02, 0]],
  m3c: [[-.37, .31, -.02, 0], [-.28, .31, -.02, 0], [.28, .31, -.02, 0], [.37, .31, -.02, 0]],
  m4c: [[-.42, .33, -.02, 0], [-.3, .33, -.02, 0], [.3, .33, -.02, 0], [.42, .33, -.02, 0]],
  x5m: [[-.64, .32, -.02, 0], [-.52, .32, -.02, 0], [.52, .32, -.02, 0], [.64, .32, -.02, 0]],
  rs6: [[-.63, .35, -.02, 0], [.63, .35, -.02, 0]],
  p911: [[-.46, .32, -.02, 0], [.46, .32, -.02, 0]],
  huracan: [[-.67, .39, -.02, 0], [-.54, .39, -.02, 0], [.54, .39, -.02, 0], [.67, .39, -.02, 0]],
  g63: [[-.94, .31, 1.55, 1.32], [.94, .31, 1.55, -1.32]],
  m3: [[-.46, .28, -.02, 0], [-.35, .28, -.02, 0]],
  sedan: [[-.48, .28, -.02, 0], [.48, .28, -.02, 0]],
  suv: [[-.54, .34, -.02, 0], [.54, .34, -.02, 0]],
  police: [[-.54, .34, -.02, 0], [.54, .34, -.02, 0]],
  pickup: [[.68, .38, -.02, .25]],
  bike: [[.22, .34, -.02, 0]],
  scooter: [[.18, .26, -.02, 0]],
};
const L = (gu, en, c, d) => ({ gu, en, c, d });
export const PARTS = {
  eng: { gu: 'એન્જિન', en: 'Engine', at: 'power', l: [L('કંપનીનું', 'Stock', 0), L('ECU ટ્યુન', 'ECU tune', 900, X('+10% પાવર', '+10% power')), L('સ્ટેજ 2, કૅમ અને ઇન્ટેક', 'Stage 2, cams and intake', 2400, X('+20% પાવર', '+20% power')), L('ફોર્જ્ડ એન્જિન', 'Forged build', 5200, X('+34% પાવર', '+34% power'))] },
  tur: { gu: 'ટર્બો', en: 'Turbo', at: 'power', l: [L('કંપનીનું', 'Stock', 0), L('હાઇબ્રિડ ટર્બો', 'Hybrid turbo', 1900, X('+12% પાવર, સીટી વાગે', '+12% power, you hear it spool')), L('મોટું ટર્બો', 'Big turbo', 4300, X('+25% પાવર', '+25% power'))] },
  exh: { gu: 'એક્ઝોસ્ટ', en: 'Exhaust', at: 'sound', l: [L('કંપનીનું', 'Stock', 0), L('કેટ-બેક', 'Cat-back', 500, X('ઘેરો અવાજ', 'Deeper note')), L('વાલ્વવાળું ટાઇટેનિયમ', 'Valved titanium', 1300, X('ઊંચો અવાજ, ફટાકા', 'Louder, with pops')), L('સીધો પાઇપ', 'Straight pipe', 2200, X('આખું રેજાઈના જાગે', 'All of Regina wakes up'))] },
  brk: { gu: 'બ્રેક', en: 'Brakes', at: 'brakes', l: [L('કંપનીની', 'Stock', 0), L('સ્પોર્ટ પેડ', 'Sport pads', 400, X('+12% બ્રેક', '+12% braking')), L('છ-પિસ્ટન કૅલિપર', 'Six-piston calipers', 1500, X('+25% બ્રેક', '+25% braking')), L('કાર્બન સિરામિક', 'Carbon ceramic', 3800, X('+40% બ્રેક', '+40% braking'))] },
  tyr: { gu: 'ટાયર', en: 'Tyres', at: 'tyres', l: [L('ઑલ-સીઝન', 'All-season', 0), L('શિયાળાનાં ટાયર', 'Winter tyres', 600, X('બરફ પર મજબૂત પકડ', 'Bites on snow and ice')), L('સ્પોર્ટ ટાયર', 'Sport tyres', 900, X('સૂકા રોડ પર +10%', '+10% grip on dry road')), L('સેમી-સ્લિક', 'Semi-slicks', 1900, X('સૂકામાં +20%, બરફમાં લપસે', '+20% dry, hopeless on snow'))] },
  sus: { gu: 'સસ્પેન્શન', en: 'Suspension', at: 'tyres', l: [L('કંપનીનું', 'Stock', 0), L('લોઅરિંગ સ્પ્રિંગ', 'Lowering springs', 500, X('નીચી ગાડી, ઓછો ઝોલ', 'Sits lower, rolls less')), L('કૉઇલઓવર', 'Coilovers', 1700, X('+6% પકડ', '+6% grip'))] },
  nos: { gu: 'નાઇટ્રો', en: 'Nitrous', at: 'power', l: [L('નથી', 'None', 0), L('નાની બાટલી', 'Small bottle', 1100, X('2.5 સેકન્ડનો ધક્કો', '2.5 seconds of shove')), L('મોટી બાટલી', 'Big bottle', 2600, X('5 સેકન્ડનો ધક્કો', '5 seconds of shove'))] } };
export const PAINTS = [['#e9ecee', 'સફેદ', 'White'], ['#0b0c0e', 'કાળો', 'Black'], ['#5b6066', 'ગ્રે', 'Grey'], ['#1b3f7a', 'મરીના ભૂરો', 'Marina blue'], ['#0a72c9', 'આસમાની', 'Bright blue'], ['#a31219', 'લાલ', 'Red'], ['#f0c312', 'પીળો', 'Yellow'], ['#e5580e', 'કેસરી', 'Saffron'], ['#0f5a34', 'લીલો', 'Green'], ['#6ab01e', 'પોપટી', 'Lime'], ['#5a2a86', 'જાંબલી', 'Purple'], ['#d2487f', 'ગુલાબી', 'Pink'], ['#8a5a2a', 'કાંસ્ય', 'Bronze'], ['#3a4334', 'લશ્કરી', 'Army green']];
export const GLOWS = [['', 'બંધ', 'Off'], ['#ff7a18', 'કેસરી', 'Saffron'], ['#19c8ff', 'ભૂરો', 'Blue'], ['#ff2f7d', 'ગુલાબી', 'Pink'], ['#48e05a', 'લીલો', 'Green'], ['#a04bff', 'જાંબલી', 'Purple'], ['#ffffff', 'સફેદ', 'White']];
const BODY_KEYS = ['wing', 'rwing', 'front', 'skirt', 'diff', 'tip', 'cbon', 'croof', 'cboot', 'cmir', 'fin', 'strp', 'col2', 'rim', 'rcol', 'cal', 'tlet', 'ride', 'spc', 'tint', 'hl', 'plate'];
const ALL_PAINTS = [...PAINTS, ...EXTRA_PAINTS];
const DOES = { all: ['eng', 'tur', 'exh', 'brk', 'tyr', 'sus', 'nos', 'paint', 'glow', 'note', 'body', 'wheels', 'stance', 'lights', ...BODY_KEYS], exh: ['exh', 'note', 'brk', 'tip'], body: ['paint', 'glow', 'body', 'wheels', 'stance', 'lights', ...BODY_KEYS], garage: ['eng', 'brk', 'tyr', 'sus', 'ride', 'spc'], gear: ['eng', 'tur'] };
export const TUNERS = [[/^Queen City Performance$/, 'all'], [/^Minute Muffler$/, 'exh'], [/auto ?body/i, 'body'], [/^(Star Automotive & Equipment Centre|Roadway Auto Service|Rev Auto Group|MCS Auto Group|General Lube)$/, 'garage'], [/^Downtown Automatic Transmission LTD$/, 'gear']];
export const tuner = n => TUNERS.find(([r]) => r.test(n))?.[1];
const REV = [
  [[0, .03, 0], [.35, .55, 1], [.6, .08, 0], [1, .6, 1], [1.25, .1, 0], [1.6, .98, 1], [2.3, .03, 0]],
  [[0, .03, 0], [.4, .99, 1], [2.4, .04, 0]],
  [[0, .03, 0], [.3, .45, .6], [1.7, .7, .8], [2.7, .96, 1], [3.3, .3, 0], [3.7, .85, 1], [4.1, .03, 0]],
  [[0, .03, 0], [.3, .7, 1], [.5, .3, 0], [.75, .75, 1], [.95, .35, 0], [1.2, .8, 1], [1.4, .4, 0], [1.65, .99, 1], [2.9, .03, 0]],
  [[0, .03, 0], [.3, .5, .5], [1.9, .52, .4], [2.3, .98, 1], [2.75, .05, 0]]];
const NEW = () => ({ eng: 0, tur: 0, exh: 0, brk: 0, tyr: 0, sus: 0, nos: 0, col: '', glow: '', note: '', ...LOOK_NEW() });
let GT = null, front = null;
// Real layered volumetric exhaust flames: 1 InstancedMesh (crossed quads) + 1 shared PointLight, hidden when idle.
class ExhaustFlames {
  constructor(G) {
    this.G = G; const N = this.N = 48; this.list = [];
    // 3 crossed jet planes around the -Z exhaust axis so flame reads full and volumetric from any angle (1 draw call)
    const parts = [0, 1.0472, 2.0944].map(a => {
      const p = new THREE.PlaneGeometry(1, 1);
      p.rotateX(-Math.PI / 2); // width along X, uv.y from 0 (+Z/pipe exit) to 1 (-Z/outer tip)
      p.rotateZ(a);
      p.translate(0, 0, -.5);
      return p;
    });
    const geo = mergeGeometries(parts);
    this.u = { uTime: { value: 0 }, uNight: { value: 0 } };
    this.aLife = new Float32Array(N * 2); // [age0to1, seed]
    geo.setAttribute('aLife', new THREE.InstancedBufferAttribute(this.aLife, 2));
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: `
        attribute vec2 aLife; varying vec2 vUv; varying vec2 vL;
        void main(){
          vUv = uv; vL = aLife;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform float uTime, uNight; varying vec2 vUv; varying vec2 vL;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
        void main(){
          float t = vL.x, seed = vL.y; if (t <= 0. || t >= 1.) discard;
          // Jet axis: a = 0 at pipe exit, 1 at outer fiery tip; b = centered width [-1, 1]
          float a = clamp(vUv.y, 0., 1.); float b = (vUv.x - .5) * 2.;
          float turb = n2(vec2(a * 4.5 - uTime * 36. + seed * 19., b * 2.4 + seed * 7.)) * .55
                     + n2(vec2(a * 10. - uTime * 58. + seed * 13., b * 5.2 + seed * 3.)) * .45;
          float width = mix(.56, .10, pow(a, .68)) * (.72 + .52 * turb);
          float r = abs(b) / max(.04, width);
          float radial = exp(-r * r * 2.1) * smoothstep(1.15, .45, r);
          float shape = radial * smoothstep(0., .12, a) * smoothstep(1., .36, a);
          float env = sin(clamp(t, 0., 1.) * 3.14159) * (1. - .22 * t);
          float alpha = clamp(shape * env * (.85 + .45 * turb), 0., 1.);
          if (alpha < .02) discard;
          // Physical flame gradient: blue-white core -> incandescent yellow-white -> orange tongue -> deep red tip
          vec3 blueCore = vec3(.58, 1.15, 2.9);
          vec3 hotCore = vec3(3.4, 2.6, 1.45);
          vec3 orange = vec3(3.2, .92, .06);
          vec3 redTip = vec3(1.15, .14, .01);
          vec3 col = mix(blueCore, hotCore, smoothstep(.05, .24, a));
          col = mix(col, orange, smoothstep(.20, .58, a + (turb - .5) * .24));
          col = mix(col, redTip, smoothstep(.56, .96, a));
          float gain = mix(1.35, 1.85, uNight);
          gl_FragColor = vec4(col * gain * alpha, alpha);
        }`
    });
    this.m = new THREE.InstancedMesh(geo, mat, N);
    this.m.frustumCulled = false; this.m.renderOrder = 22; this.m.visible = false; this.m.count = 0;
    this.light = new THREE.PointLight('#ff7e29', 0, 8.5, 2); this.light.castShadow = false;
    this.lt = 0; this.lmax = .09; this.lpeak = 0;
    G.scene.add(this.m, this.light);
    this.M4 = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.V = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  burst(c, power = 1) {
    if (!c || c.gone) return;
    const G = this.G, tips = EXHAUST_TIPS[c.id] || [[-c.r * .52, .30, -.02, 0], [c.r * .52, .30, -.02, 0]];
    const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), rear = -c.spec.length / 2;
    const exh = c.kit?.t?.exh || 0, big = clamp(power * (.68 + exh * .18), .3, 1.55);
    const lenBase = Math.min(.84, (.28 + .36 * big) * (.78 + Math.random() * .48));
    const widBase = .17 + .14 * big;
    const nTips = tips.length;
    for (let i = 0; i < nTips; i++) {
      // On softer pops sometimes fire half the pipes for natural variation
      if (nTips > 2 && power < .8 && Math.random() < .35) continue;
      const [tx, ty, tz, sy] = tips[i];
      const z = rear + tz;
      const wx = c.x + sn * z + cs * tx, wy = (c.y || 0) + ty - (c.kit?.low || 0), wz = c.z + cs * z - sn * tx;
      const len = lenBase * (.72 + Math.random() * .56);
      const life = .06 + Math.random() * .08; // 60-140 ms
      if (this.list.length >= this.N) this.list.shift();
      this.list.push({ x: wx, y: wy, z: wz, yaw: c.yaw + (sy || 0) + (Math.random() - .5) * .08, len, wid: widBase * (.8 + Math.random() * .4), t: 0, l: life, seed: Math.random(), vx: c.vx || 0, vz: c.vz || 0 });
      // Subtle dark smoke wisp trailing the flame
      G.fx.emit(wx - sn * .28, wy, wz - cs * .28, (c.vx || 0) * .6 - sn * (1.8 + Math.random()), .3 + Math.random() * .25, (c.vz || 0) * .6 - cs * (1.8 + Math.random()), .13 + Math.random() * .08, .22 + Math.random() * .16, .11, 0, -.25);
      // Occasional bright sparks on big bangs
      if (big > .85 && Math.random() < .55) {
        const spk = 1 + Math.floor(Math.random() * 3);
        for (let k = 0; k < spk; k++) G.fx.emit(wx, wy, wz, (c.vx || 0) * .5 - sn * (3 + Math.random() * 4) + rnd(1.5, -1.5), .6 + Math.random() * 1.4, (c.vz || 0) * .5 - cs * (3 + Math.random() * 4) + rnd(1.5, -1.5), .035, .18 + Math.random() * .16, .95, 1, 7.5);
      }
      if (i === 0) {
        const lx = wx - sn * .28, lz = wz - cs * .28;
        this.light.position.set(lx, Math.max(.25, wy + .05), lz);
        this.lpeak = Math.min(28, (6 + 15 * big) * (.45 + .55 * G.U.night.value));
        this.lt = 0; this.lmax = life * 1.15;
      }
    }
    this.m.visible = this.list.length > 0;
  }
  update(dt) {
    if (!this.list.length && this.light.intensity <= 0.01) return;
    this.u.uTime.value = this.G.time; this.u.uNight.value = this.G.U.night.value;
    let w = 0;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i]; f.t += dt;
      if (f.t >= f.l) { this.list.splice(i, 1); continue; }
      f.x += f.vx * dt; f.z += f.vz * dt;
      const p = f.t / f.l;
      this.Q.setFromEuler(this.E.set(0, f.yaw, f.seed * 6.283));
      this.M4.compose(this.V.set(f.x, f.y, f.z), this.Q, this.S.set(f.wid, f.wid, f.len * (.65 + .35 * Math.sin(p * 3.14159))));
      this.m.setMatrixAt(w, this.M4);
      this.aLife[w * 2] = p; this.aLife[w * 2 + 1] = f.seed;
      w++;
    }
    this.m.count = w; this.m.visible = w > 0;
    if (w) { this.m.instanceMatrix.needsUpdate = true; this.m.geometry.attributes.aLife.needsUpdate = true; }
    if (this.lt < this.lmax) {
      this.lt += dt; const k = 1 - clamp(this.lt / this.lmax, 0, 1);
      this.light.intensity = this.lpeak * k * k;
    } else this.light.intensity = 0;
  }
}
// LED tubes under the sills and the light they throw on the road: strongest right below the edge of the car, gone within a
// step, and it lights the grain of the asphalt instead of covering it.
export function underglow(v, spec, col) {
  if (v.glow) { v.group.remove(v.glow); v.glow.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); v.glow = null; } if (!col) return;
  const c = new THREE.Color(col), w = spec.width / 2, l = spec.length / 2, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { c: { value: c }, k: { value: 1 }, h: { value: new THREE.Vector2(w - .16, l - .3) }, tSC: scans.col },
    vertexShader: 'varying vec2 q; varying vec3 w; void main(){ q=position.xy; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray tSC; uniform vec3 c; uniform vec2 h; uniform float k; varying vec2 q; varying vec3 w;
      void main(){ vec2 d=abs(q)-h; float o=length(max(d,0.))+min(max(d.x,d.y),0.); // metres from the line of tubes, on the road
        float f=.021/(.028+o*o)*smoothstep(1.25,.25,o); f*=mix(.55,1.,smoothstep(-.9,0.,o));
        float g=dot(texture(tSC,vec3(w.xz/2.6,2.)).rgb,vec3(.33)); g=mix(.55,1.6,smoothstep(.03,.24,g));
        gl_FragColor=vec4(c*f*g*k,0.); }` });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(spec.width + 2.4, spec.length + 2.2), m); p.rotation.x = -Math.PI / 2; p.position.y = .045; p.renderOrder = 6.5; m.opacity = 1; p.onBeforeRender = () => { m.uniforms.k.value = m.opacity * .62; };
  const led = new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(2.6) }), y = Math.max(.13, (spec.driver?.y || .5) * .3), tube = (sx, sz, x, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, .018, sz), led); b.position.set(x, -z, y - .045); b.rotation.x = Math.PI / 2; p.add(b); };
  for (const s of [-1, 1]) { tube(.022, l * .98, s * (w - .13), 0); tube(w * 1.1, .022, 0, s * (l - .34)); }
  v.group.add(p); v.glow = p;
}
function workshop() {
  if (!front) { const G = [], box = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); G.push(g); }, tyre = (x, y, z) => { const g = new THREE.TorusGeometry(.25, .1, 8, 18).rotateX(Math.PI / 2).translate(x, y, z), n = g.attributes.position.count, a = new Float32Array(n * 3).fill(.012); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); G.push(g); };
    for (const s of [-1, 1]) box(.14, 2.9, .3, s * 1.72, 1.45, .12, '#c9a12a'); box(3.58, .18, .3, 0, 2.95, .12, '#c9a12a'); for (let i = 0; i < 4; i++) box(3.3, .13, .05, 0, 2.82 - i * .14, .16, i % 2 ? '#8f979e' : '#a9b1b8');
    for (let i = 0; i < 4; i++) { tyre(-2.35, .1 + i * .2, .5); if (i < 3) tyre(-2.95, .1 + i * .2, .55); } box(.75, .95, .45, 2.4, .52, .4, '#a3151b'); for (let i = 0; i < 4; i++) box(.66, .02, .01, 2.4, .26 + i * .2, .63, '#d6dade'); box(.8, .04, .5, 2.4, 1.01, .4, '#1b1d20');
    const back = new THREE.PlaneGeometry(3.3, 2.86).translate(0, 1.43, .05), c = document.createElement('canvas'); c.width = 330; c.height = 286; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 286); q.addColorStop(0, '#f7e9c6'); q.addColorStop(.35, '#b99f72'); q.addColorStop(1, '#4a4238'); g.fillStyle = q; g.fillRect(0, 0, 330, 286); g.fillStyle = '#5b5145'; g.fillRect(0, 200, 330, 86); g.fillStyle = '#fffbe9'; for (const x of [40, 130, 220]) g.fillRect(x, 26, 70, 7); g.fillStyle = '#2c3036'; g.fillRect(70, 60, 12, 175); g.fillRect(250, 60, 12, 175); g.fillStyle = '#7d1b20'; g.beginPath(); g.moveTo(84, 140); g.lineTo(112, 108); g.lineTo(212, 108); g.lineTo(248, 140); g.lineTo(248, 160); g.lineTo(84, 160); g.fill(); g.fillStyle = '#15171a'; for (const x of [116, 216]) { g.beginPath(); g.arc(x, 162, 15, 0, 7); g.fill(); } g.fillStyle = '#39332b'; for (let i = 0; i < 7; i++) g.fillRect(14 + i * 8, 90 + i % 3 * 9, 4, 30); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    front = { g: mergeGeometries(G), m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .2 }), b: back, bm: new THREE.MeshBasicMaterial({ map: t }) }; }
  const o = new THREE.Group(), a = new THREE.Mesh(front.g, front.m); a.castShadow = a.receiveShadow = true; o.add(a, new THREE.Mesh(front.b, front.bm)); return o;
}
export class Tune {
  constructor(G) { this.G = G; this.tank = 1; this.on = 0; this.flames = new ExhaustFlames(G); this.trEng = new Map(); this.pv = null; this.pvCam = new PreviewCam(G, () => { if (this.pv) this.clearPreview(this.pv.id); }); }
  get s() { return this.G.life.s.tune ||= {}; }
  of(id) { return { ...NEW(), ...this.s[id] }; }
  own(id) { return id === 'rickshaw' || this.G.life.s.cars.includes(id) || this.ride()?.id === id; }
  ride() { const G = this.G, P = G.player, ok = c => c && !c.gone && !c.net && !c.trip && VEHICLES[c.id] && c.id !== 'police'; if (P.ride) return null; if (ok(P.car)) return P.car; const h = G.homeCar; if (ok(h) && Math.hypot(h.x - P.x, h.z - P.z) < 40) return h; const l = this.last; return ok(l) && Math.hypot(l.x - P.x, l.z - P.z) < 25 ? l : null; }
  list_() { const L = ['rickshaw', ...this.G.life.s.cars.filter(k => VEHICLES[k])], r = this.ride()?.id; if (r) return [r, ...L.filter(k => k !== r)]; return L; }
  shops() { return this.list ||= this.G.shops.list.filter(s => s.kind === 'tune'); }
  fit(c) {
    if (!c?.v || !(c.mine || c === this.G.homeCar)) return;
    const t = this.of(c.id), k = c.kit ||= {};
    const look = this.pv && this.pv.id === c.id ? { ...t, ...this.pv.patch } : t;
    k.t = t;
    k.power = (1 + [0, .1, .2, .34][t.eng]) * (1 + [0, .12, .25][t.tur]) * (1 + t.exh * .015);
    k.top = 1 + (k.power - 1) * TOP_GAIN;
    k.brake = [1, 1.12, 1.25, 1.4][t.brk];
    k.roll = [1, .7, .5][t.sus];
    k.low = [0, .035, .055][t.sus] + lookLow(look);
    this.grip(c); apply(c, this.G);
    if (c.v.real) {
      c.painted = look.col;
      applyParts(c.v, c.id, look, c.dmg || 0);
    } else if (c.painted !== look.col) {
      c.painted = look.col;
      if (look.col) this.repaint(c, look.col);
    }
    if (c.lit !== look.glow) { c.lit = look.glow; underglow(c.v, c.spec, look.glow); }
  }
  applyLook(c, look) {
    if (!c?.v) return;
    if (c.v.real) applyParts(c.v, c.id, look, c.dmg || 0);
  }
  grip(c) { const t = c.kit?.t; if (!t) return; const w = SZ.sno.value, d = [1, .97, 1.1, 1.2][t.tyr], s = [1, 1.3, .94, .8][t.tyr]; c.kit.grip = (d + (s - d) * w) * [1, 1.02, 1.06][t.sus]; }
  repaint(c, col) { const G = this.G, old = c.v, v = createVehicle(c.id, { color: col, seed: 7 }), kids = [G.me.group, c.driver?.group].filter(g => g && g.parent === old.group); G.scene.remove(old.group); for (const g of kids) v.group.add(g); underglow(old, c.spec, ''); c.v = v; v.solo = 1; v.setDamage(c.dmg); G.scene.add(v.group); c.lk = null; c.lit = undefined; c.sync(0); old.dispose(); }
  note(c) {
    const t = c.kit?.t, mapped = EXHAUST_MAP[c.id];
    const own = SOUNDS.includes(c.id) ? c.id : mapped && SOUNDS.includes(mapped) ? mapped : c.spec.engine;
    return t?.note && SOUNDS.includes(t.note) ? t.note : own;
  }
  mod(c, own = 0) {
    const t = c.kit?.t || NEW(), heavy = c.id === 'truck' || c.id === 'plow', bus = c.id === 'bus' || c.id === 'citybus';
    return {
      // With low-end boost (+7.8 dB) + mid bark + saturation, loud=1.18 hits ~2.6-2.9x measured RMS vs stock.
      loud: [1, 1.06, 1.12, 1.18][t.exh] * (c.id === 'police' ? 1.12 : 1),
      pops: [.45, 1.0, 2.2, 3.6][t.exh],
      sat: [0, .06, .14, .24][t.exh],
      stage: t.exh,
      burble: c.kit?.burble,
      turbo: Math.max([0, .75, 1.35][t.tur], heavy ? .75 : bus ? .35 : 0),
      airbrake: heavy || bus ? 1 : 0,
      firm: c.id === 'police' ? 1 : 0,
      own: own ? 1 : 0,
    };
  }
  hp(id, t = this.of(id)) { const v = VEHICLES[id]; return Math.round(v.mass * v.accel * v.topSpeed * .24 / 746 * (1 + [0, .1, .2, .34][t.eng]) * (1 + [0, .12, .25][t.tur]) * (1 + t.exh * .015)); }
  stats(id) { const v = VEHICLES[id], t = this.of(id), p = this.hp(id) / this.hp(id, NEW()), top = v.topSpeed * (1 + (p - 1) * TOP_GAIN) * 3.6; return { hp: this.hp(id), top: Math.round(top), power: clamp(this.hp(id) / 1000, .02, 1), speed: clamp(top / 420, .02, 1), brake: clamp((.5 + v.grip * .4) * [1, 1.12, 1.25, 1.4][t.brk] / 1.5, 0, 1), grip: clamp((.4 + v.grip * .4) * [1, 1.04, 1.1, 1.2][t.tyr] * [1, 1.02, 1.06][t.sus] / 1.2, 0, 1) }; }
  cost(id, k, i) {
    const v = VEHICLES[id], m = v.lux ? 1.7 : v.mass > 4000 ? 1.5 : v.mass < 700 ? .6 : 1;
    const base = k === 'paint' ? 350 : k === 'glow' ? 260 : k === 'note' ? 1400 : PARTS[k] ? PARTS[k].l[i].c : bodyPrice(k, i);
    return Math.round(base * m * (this.shop ? .85 : 1) / 10) * 10;
  }
  isOwned(t, k, v) {
    if (PARTS[k]) return +v <= (t.max?.[k] || t[k]);
    if (v === '' || v === 0 || v === '0') return true;
    const own = t.own?.[k];
    return Array.isArray(own) ? own.includes(String(v)) : String(t[k]) === String(v);
  }
  does(k) { return !this.shop || DOES[tuner(this.shop.name)].includes(k); }
  labelFor(k, v) {
    if (PARTS[k]) return X(PARTS[k].gu, PARTS[k].en);
    if (BODY_CATS[k]) return X(BODY_CATS[k].gu, BODY_CATS[k].en);
    const M = { paint: ['નવો રંગ', 'Paint job'], glow: ['અન્ડરગ્લો', 'Underglow'], note: ['નવો અવાજ', 'Engine note'], fin: ['ફિનિશ', 'Finish'], strp: ['સ્ટ્રાઇપ્સ', 'Stripes'], col2: ['બીજો રંગ', 'Second colour'], rim: ['રિમ ડિઝાઇન', 'Rim design'], rcol: ['રિમ રંગ', 'Rim colour'], cal: ['બ્રેક કૅલિપર', 'Brake calipers'], tlet: ['ટાયર લેટરિંગ', 'Tyre lettering'], ride: ['રાઇડ હાઇટ', 'Ride height'], spc: ['વ્હીલ સ્પેસર', 'Wheel spacers'], tint: ['વિન્ડો ટિન્ટ', 'Window tint'], hl: ['હેડલાઇટ રંગ', 'Headlight colour'], plate: ['નંબર પ્લેટ', 'Number plate'] }[k];
    return M ? X(M[0], M[1]) : X(k, k);
  }
  setPreview(id, k, v) {
    const val = this.parseVal(k, v);
    this.pv = { id, k, v: val, patch: { [k === 'paint' ? 'col' : k]: val } };
    const c = this.car(id); if (c) { c.mine = 1; this.fit(c); }
    const camKey = BODY_CATS[k]?.cam || (k === 'rim' || k === 'rcol' || k === 'cal' || k === 'tlet' || k === 'spc' || k === 'ride' ? 'wheel' : k === 'hl' ? 'front' : k === 'plate' ? 'rear' : null);
    if (camKey) this.pvCam?.angle(camKey);
  }
  clearPreview(id) {
    this.pv = null;
    const c = this.car(id || this.id); if (c) this.fit(c);
  }
  parseVal(k, v) {
    if (PARTS[k] || BODY_CATS[k] || ['fin', 'strp', 'rim', 'tlet', 'ride', 'spc', 'tint', 'hl'].includes(k)) return +v || 0;
    if (k === 'plate') return cleanPlate(v);
    if (k === 'paint' || k === 'col2' || k === 'rcol' || k === 'cal') return cleanHex(v);
    return v;
  }
  validVal(k, v) {
    if (PARTS[k]) return !!PARTS[k].l[+v];
    if (BODY_CATS[k]) return !!BODY_CATS[k].l[+v];
    if (k === 'paint') return !v || ALL_PAINTS.some(p => p[0] === v) || !!cleanHex(v);
    if (k === 'glow') return GLOWS.some(p => p[0] === v);
    if (k === 'note') return !v || SOUNDS.includes(v);
    if (k === 'fin') return !!FINISHES[+v];
    if (k === 'strp') return !!STRIPES[+v];
    if (k === 'col2' || k === 'rcol' || k === 'cal') return !v || !!cleanHex(v);
    if (k === 'rim') return !!RIMS[+v];
    if (k === 'tlet') return v === 0 || v === 1;
    if (k === 'ride') return !!RIDE_STEPS[+v];
    if (k === 'spc') return !!SPACERS[+v];
    if (k === 'tint') return !!TINTS[+v];
    if (k === 'hl') return !!HEAD_COLS[+v];
    if (k === 'plate') return cleanPlate(v).length <= 8;
    return false;
  }
  buy(id, k, raw) {
    const G = this.G, t = this.of(id), v = this.parseVal(k, raw);
    if (!this.validVal(k, v)) return false;
    const isStock = v === '' || v === 0;
    const free = isStock || this.isOwned(t, k, v);
    const price = this.cost(id, k, k === 'paint' ? 0 : v);
    if (!free && !G.life.spend(price, this.labelFor(k, v))) return false;
    const mine = this.ride(); if (mine?.id === id) mine.mine = 1;
    if (PARTS[k]) { t[k] = v; t.max = { ...t.max, [k]: Math.max(v, t.max?.[k] || 0) }; }
    else {
      const tk = k === 'paint' ? 'col' : k;
      t[tk] = v;
      if (!isStock && BODY_KEYS.includes(k)) {
        const prev = Array.isArray(t.own?.[k]) ? t.own[k] : [];
        if (!prev.includes(String(v))) t.own = { ...t.own, [k]: [...prev, String(v)] };
      }
    }
    this.pv = null; this.s[id] = t;
    const c = this.car(id); if (c) this.fit(c);
    if (G.player.car === c && c && (k === 'exh' || k === 'note' || k === 'tur')) this.sound(c);
    G.sfx('mission_pass'); G.persist(); return true;
  }
  car(id) { const G = this.G, a = G.player.car; const r = this.ride(); return a?.id === id && !a.net ? a : r?.id === id ? r : G.homeCar?.id === id && !G.homeCar.gone ? G.homeCar : null; }
  sound(c) { const G = this.G; G.eng?.stop?.(); G.eng = G.audio.engine(this.note(c)); G.eng.mod?.(this.mod(c, 1)); G.box = null; if (G.eng) G.eng.onPop = p => this.flame(c, p); }
  flame(c, power = 1) { this.flames?.burst(c, power); }
  // Revs the car that is really here, from where it stands. Each tap plays a different pattern, never the same twice in a row.
  async rev(id, show) {
    const G = this.G, car = this.ride(), here = show || (car?.id === id ? car : null); if (!here) return G.hud.note(X('ગાડી અહીં નથી. પહેલાં ગાડી પાસે જા અથવા ગેરેજમાંથી બોલાવ.', 'That car is not here. Walk up to it, or call it from Garage.'), 'warn');
    this.rv?.(); let done = 0; const run = this.rv = () => { done = 1; }; await G.audio.unlock?.(); if (done) return; const c = { id, spec: VEHICLES[id], kit: { t: this.of(id) } }, e = G.audio.engine(this.note(c)), m = this.mod(c, 1), P = show || car; e.mod?.(m); e.onPop = p => car && P === car && this.flame(car, p);
    const k = this.pat = ((this.pat ?? Math.floor(Math.random() * REV.length)) + 1 + Math.floor(Math.random() * (REV.length - 1))) % REV.length, R = REV[k], q = .92 + Math.random() * .16; let r = .03, last = performance.now(); const t0 = last, end = R.at(-1)[0] * q + .9;
    const T = setInterval(() => { const now = performance.now(), t = (now - t0) / 1000, dt = Math.min(.1, (now - last) / 1000); last = now; let a = R[0]; for (const s of R) if (t >= s[0] * q) a = s; const up = a[1] > r; r += (a[1] - r) * (1 - Math.exp(-dt * (up ? 5.2 + this.hp(id) / 220 : 2.6))); const cut = r > .95 && a[1] > .97 && Math.sin(now / 28) > 0; e.set({ rpm0to1: cut ? r - .05 : r, throttle: cut ? 0 : a[2], cut, neutral: 1, x: P.x, z: P.z }); if (t > end || done) { clearInterval(T); e.stop(); if (this.rv === run) this.rv = null; } }, 33);
  }
  nitro(c) { return !!c?.kit?.t?.nos; }
  // Nitrous on KeyX: acceleration shove only (~1.2x), refills by itself.
  boost(c, dt, th) { const n = c.kit?.t?.nos; if (!n) return 1; const want = this.G.keys.KeyX && th > 0 && this.tank > 0 && !this.dry; if (want) { this.tank = Math.max(0, this.tank - dt / (n > 1 ? 5 : 2.5)); if (!this.tank) this.dry = 1; } else { this.tank = Math.min(1, this.tank + dt / 14); if (this.tank > .25) this.dry = 0; } if (want && !this.on) this.G.sfx('nos', c); this.on = want ? 1 : 0; if (want && Math.random() < dt * 28) this.flame(c, 1.15); return want ? 1.2 : 1; }
  repair(c) { const G = this.G, v = Math.round((80 + c.dmg * 900) * (c.spec.lux ? 2 : 1) / 10) * 10; if (c.dmg < .02 && !c.dead) return G.hud.note(X('ગાડી એકદમ બરાબર છે', 'Nothing to fix'), 'ok'); if (!G.life.spend(v, X('ગાડી રિપેર', 'Car repair'))) return; c.dmg = 0; c.dead = 0; c.v.setDamage(0); G.sfx('mission_pass'); }
  open(s) { const G = this.G; this.shop = s; this.id = this.ride()?.id || null; if (G.player.car?.id === 'police') G.hud.note(X('પોલીસની ગાડી ટ્યુન ન થાય!', 'Nobody here will touch a police car!'), 'warn'); G.phone.open('tune'); }
  // Nearby traffic car real-loop engines (max 4 on desktop, 2 on phones; silent while player is inside a vehicle)
  trafficAudio() {
    const G = this.G, P = G.player, T = this.trEng;
    if (P.car || G.inside) { if (T.size) { for (const e of T.values()) e.stop(); T.clear(); } return; }
    const cap = LEAN ? 2 : 4, F = G.focus, near = [];
    for (const c of G.traffic.cars) {
      if (c === P.car || c.gone || c.mode === 'parked') continue;
      const d = Math.hypot(c.x - F.x, c.z - F.z);
      if (d < 55 && Math.abs(c.sp ?? c.speed) > .5) near.push([d, c]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const keep = new Set(near.slice(0, cap).map(([, c]) => c));
    for (const [c, e] of [...T]) if (!keep.has(c)) { e.stop(); T.delete(c); }
    for (const [, c] of near.slice(0, cap)) {
      let e = T.get(c);
      if (!e) { e = G.audio.engine(this.note(c)); e.mod?.(this.mod(c, 0)); T.set(c, e); }
      const sp = Math.abs(c.sp ?? c.speed), r = clamp(sp / Math.max(8, c.spec.topSpeed * .55), 0, .92);
      e.set({ rpm0to1: r, throttle: c.brake ? 0 : clamp((c.acc || 0) * .25 + .25, .15, .85), speed: sp, x: c.x, z: c.z });
    }
  }
  update(dt) {
    const G = this.G, P = G.player, c = P.car, F = G.focus;
    this.flames?.update(dt);
    // Attach real exhaust flame triggers to nearby multiplayer cars
    if (G.multi?.others?.size) for (const o of G.multi.others.values()) if (o.eng && !o.eng._fh && o.f) { o.eng._fh = 1; o.eng.onPop = p => o.f && this.flame(o.f, p); }
    this.trafficAudio();
    if ((this.t = (this.t || 0) - dt) < 0) { this.t = .5; if (c) this.grip(c); const g = G.homeCar?.v?.glow; if (g) g.material.opacity = .3 + .7 * G.U.night.value; for (const s of this.shops()) { const d = Math.hypot(s.x - F.x, s.z - F.z); if (d < 230 && !s.g) { s.g = workshop(); s.g.position.set(s.x - Math.sin(s.yaw) * 1.62, 0, s.z - Math.cos(s.yaw) * 1.62); s.g.rotation.y = s.yaw; G.scene.add(s.g); } else if (d > 270 && s.g) { G.scene.remove(s.g); s.g = null; } } }
    if (G.act || G.talk || G.race?.on || P.ride) return; for (const s of this.shops()) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < (c ? 17 : 3.4) && (!c || Math.abs(c.speed) < 4)) { G.hud.hint('E', { gu: `${s.name}: ગાડી ટ્યુન કરાવો`, en: `${s.name}: tune your car` }); G.act = () => this.open(s); return; } }
  }
  wire(ph) {
    const el = ph?.el; if (!el || el._pWired) return; el._pWired = 1;
    el.addEventListener('input', e => {
      const id = this.id;
      if (e.target.id === 'pcol') {
        const hex = cleanHex(e.target.value); if (hex) this.setPreview(id, 'paint', hex);
        const btn = el.querySelector('[data-pcol-go]'); if (btn) { btn.dataset.a = `tbuy:paint:${hex}`; btn.disabled = !hex; }
      } else if (e.target.id === 'pcol2') {
        const hex = cleanHex(e.target.value); if (hex) this.setPreview(id, 'col2', hex);
        const btn = el.querySelector('[data-pcol2-go]'); if (btn) { btn.dataset.a = `tbuy:col2:${hex}`; btn.disabled = !hex; }
      } else if (e.target.id === 'pplate') {
        const clean = cleanPlate(e.target.value);
        if (e.target.value !== clean) e.target.value = clean;
        const pv = el.querySelector('.p-plate b'); if (pv) pv.textContent = clean || 'SK';
        this.setPreview(id, 'plate', clean);
      }
    });
    el.addEventListener('keydown', e => {
      if (e.target.id === 'pplate') {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); this.buy(this.id, 'plate', e.target.value); ph.keep = 1; ph.render(); }
        else if (e.key === 'Escape') e.target.blur();
      }
    });
  }
  pvBar(ph, id, t) {
    const b = o => ph.b(o), pv = this.pv && this.pv.id === id ? this.pv : null;
    const c = this.car(id);
    if (c) this.pvCam.start(c, ph); else this.pvCam.stop();
    const curAng = this.pvCam.preset || 'q3';
    const top = c
      ? `<div class="p-prev"><div class="p-bar"><small>${b(X('લાઇવ પ્રીવ્યુ · બહાર ડ્રેગ કરી ફેરવો', 'Live preview · drag outside to orbit'))}</small></div><div class="p-ang">${PREVIEW_ANGLES.map(([k, gu, en]) => `<button class="${curAng === k ? 'on' : ''}" data-a="tcar:__ang:${k}">${b(X(gu, en))}</button>`).join('')}</div></div>`
      : `<div class="p-prev"><small>${b(X('લાઇવ જોવા માટે ગાડી ગેરેજમાંથી બોલાવો', 'Call this car from Garage to preview it live'))}</small></div>`;
    if (!pv) return top;
    const isStock = pv.v === '' || pv.v === 0;
    const own = isStock || this.isOwned(t, pv.k, pv.v);
    const price = this.cost(id, pv.k, pv.k === 'paint' ? 0 : pv.v);
    const canPay = own || ph.L.can(price);
    const tag = isStock ? b(X('કાઢી નાખો (મફત)', 'Remove (Free)')) : own ? b(X('લગાવો (મફત)', 'Fit (Owned)')) : money(price);
    return top + `<div class="p-pvnote"><span><b>${b(X('પ્રીવ્યુ:', 'Preview:'))}</b> ${b(this.labelFor(pv.k, pv.v))}</span><span class="p-pvbtns"><button class="no" data-a="tcar:__no">${b(X('રદ', 'Revert'))}</button><button class="go" data-a="tcar:__ok" ${canPay ? '' : 'disabled'}>${tag}</button></span></div>`;
  }
  page(ph) {
    this.wire(ph);
    const G = this.G, ids = this.list_(), b = o => ph.b(o);
    if (!ids.includes(this.id)) this.id = this.ride()?.id || ids.at(-1);
    const id = this.id, t = this.of(id), S = this.stats(id);
    if (this.pv && this.pv.id !== id) this.clearPreview(this.pv.id);
    const pv = this.pv && this.pv.id === id ? this.pv : null;
    const bar = (gu, en, v) => `<div class="hm"><span>${b(X(gu, en))}</span><div class="meter"><i style="transform:scaleX(${v.toFixed(3)})"></i></div></div>`;
    const badge = (has, isPv, own, price) => has
      ? `<span class="p-badge">✓ ${b(X('લાગેલું', 'Fitted'))}</span>`
      : isPv ? `<span class="p-badge pv">${b(X('પ્રીવ્યુ', 'Preview'))}</span>`
      : own ? `<span class="p-badge own">${b(X('મફત', 'Owned'))}</span>`
      : money(price);
    const optRow = (k, v, lbl, sub = '') => {
      const tk = k === 'paint' ? 'col' : k;
      const has = String(t[tk]) === String(v);
      const isPv = pv && pv.k === k && String(pv.v) === String(v);
      const isStock = v === '' || v === 0;
      const own = isStock || this.isOwned(t, k, v);
      const price = this.cost(id, k, k === 'paint' ? 0 : v);
      return ph.row(lbl, sub, badge(has, isPv, own, price), has ? '' : `tcar:__pv:${k}:${v}`, { k: has ? 'p-fit' : isPv ? 'p-sel' : '' });
    };

    // Performance parts subpages
    if (ph.arg && PARTS[ph.arg]) {
      const k = ph.arg, q = PARTS[k];
      return ph.head(q.gu, q.en) + `<div class="cell">${q.l.map((p, i) => {
        const has = t[k] === i, paid = i <= (t.max?.[k] || 0), price = this.cost(id, k, i);
        return ph.row(b(p), p.d ? b(p.d) : '', has ? `<span class="p-badge">✓</span>` : paid ? `<span class="p-badge own">${b(X('લગાવો', 'Fit'))}</span>` : money(price), has ? '' : `tbuy:${k}:${i}`, { k: has ? 'p-fit' : '', off: !has && !paid && !ph.L.can(price) });
      }).join('')}</div>` + (k === 'exh' ? ph.btn('અવાજ સાંભળો', 'Rev it', 'trev') : '');
    }

    // Engine note subpage
    if (ph.arg === 'note') return ph.head('એન્જિનનો અવાજ', 'Engine note') + `<p class="mut">${ph.t(X('બીજી ગાડીનું સાચું રેકોર્ડિંગ તારી ગાડીમાં. રિક્ષામાં V10 પણ ચાલે!', 'Put the recorded sound of another car in yours. Yes, even a V10 rickshaw.'))}</p><div class="cell">${['', ...SOUNDS].map(n => ph.row(n ? b(soundLabel(n)) : b(X('પોતાનો અવાજ', 'Its own sound')), '', t.note === n ? `<span class="p-badge">✓</span>` : n ? money(this.cost(id, 'note')) : b(X('લગાવો', 'Fit')), t.note === n ? '' : `tbuy:note:${n}`, { k: t.note === n ? 'p-fit' : '', off: t.note !== n && !!n && !ph.L.can(this.cost(id, 'note')) })).join('')}</div>` + ph.btn('અવાજ સાંભળો', 'Rev it', 'trev') + `<h4>${b(X('સાચાં રેકોર્ડિંગ · Wikimedia Commons / Freesound', 'Real recordings · Wikimedia Commons / Freesound'))}</h4>${CREDITS.map(c => `<p class="fine">${c[0]}: ${c[1]} (${c[2]})</p>`).join('')}`;

    // Body kit & Carbon subpages
    if (ph.arg && BODY_CATS[ph.arg]) {
      const k = ph.arg, q = BODY_CATS[k];
      return ph.head(q.gu, q.en) + this.pvBar(ph, id, t)
        + `<div class="cell">${q.l.map((p, i) => optRow(k, i, b(p), i === 0 ? b(X('કાઢી નાખો / કંપનીનું', 'Remove / stock')) : '')).join('')}</div>`
        + (k === 'tip' ? ph.btn('અવાજ સાંભળો', 'Rev it', 'trev') : '');
    }

    // Carbon bundle overview
    if (ph.arg === 'carbon') {
      const keys = ['cbon', 'croof', 'cboot', 'cmir'];
      return ph.head('કાર્બન ફાઇબર', 'Carbon fibre') + this.pvBar(ph, id, t)
        + `<p class="mut">${b(X('2×2 ટ્વિલ વીવ · ગાડીની સાચી સપાટી પર ફિટ', '2×2 twill weave · fitted to your car\'s exact surface'))}</p>`
        + `<div class="cell">${keys.map(k => { const q = BODY_CATS[k], on = !!t[k]; return ph.row(b(X(q.gu, q.en)), on ? b(X('2×2 કાર્બન લાગેલું', '2×2 carbon fitted')) : b(X('રંગનું', 'Painted')), on ? `<span class="p-badge">✓ ${b(X('કાઢો', 'Off'))}</span>` : money(this.cost(id, k, 1)), `tcar:__pv:${k}:${on ? 0 : 1}`, { k: on ? 'p-fit' : pv?.k === k ? 'p-sel' : '' }); }).join('')}</div>`;
    }

    // Paint + Finish + Stripes + Free Colour Picker
    if (ph.arg === 'paint') {
      const curHex = pv?.k === 'paint' ? pv.v : t.col;
      const pickVal = cleanHex(curHex) || '#1b3f7a';
      const curStrp = pv?.k === 'strp' ? pv.v : t.strp;
      const curCol2 = pv?.k === 'col2' ? pv.v : t.col2 || '#111418';
      return ph.head('રંગ અને ફિનિશ', 'Paint & finish') + this.pvBar(ph, id, t)
        + `<h4>${b(X('રંગ પસંદ કરો', 'Colour'))} · ${money(this.cost(id, 'paint'))}</h4>`
        + `<div class="p-pick"><input id="pcol" type="color" value="${pickVal}"><span>${b(X('મનપસંદ રંગ', 'Custom colour'))}</span><button data-pcol-go data-a="tbuy:paint:${pickVal}">${b(X('ખરીદો', 'Apply'))}</button></div>`
        + `<div class="tsw">${ALL_PAINTS.map(([c, gu, en]) => {
          const on = t.col === c, isPv = pv?.k === 'paint' && pv.v === c;
          return `<button class="${on ? 'on' : isPv ? 'pv' : ''}" data-a="tcar:__pv:paint:${c}"><i style="background:${c}">${on ? '✓' : ''}</i><span>${b(X(gu, en))}</span></button>`;
        }).join('')}</div>`
        + `<h4>${b(X('ફિનિશ', 'Finish'))}</h4><div class="cell">${FINISHES.map((f, i) => optRow('fin', i, b(f), '')).join('')}</div>`
        + `<h4>${b(X('સ્ટ્રાઇપ્સ / ટુ-ટોન', 'Stripes & two-tone'))}</h4><div class="cell">${STRIPES.map((st, i) => optRow('strp', i, b(st), '')).join('')}</div>`
        + (curStrp > 0 ? `<div class="p-pick"><input id="pcol2" type="color" value="${cleanHex(curCol2) || '#111418'}"><span>${b(X('બીજો રંગ', 'Second colour'))}</span><button data-pcol2-go data-a="tbuy:col2:${cleanHex(curCol2) || '#111418'}">${b(X('લગાવો', 'Apply'))}</button></div>` : '');
    }

    // Underglow
    if (ph.arg === 'glow') {
      const now = t.glow;
      return ph.head('અન્ડરગ્લો', 'Underglow') + this.pvBar(ph, id, t)
        + `<p class="mut">${money(this.cost(id, 'glow'))}</p>`
        + `<div class="tsw">${GLOWS.map(([c, gu, en]) => `<button class="${now === c ? 'on' : pv?.k === 'glow' && pv.v === c ? 'pv' : ''}" data-a="tcar:__pv:glow:${c}"><i style="background:${c || 'transparent'}">${now === c ? '✓' : ''}</i><span>${b(X(gu, en))}</span></button>`).join('')}</div>`;
    }

    // Wheels (rim design, colour/finish, calipers, tyre lettering)
    if (ph.arg === 'wheels') {
      const curRim = t.rim || 0;
      return ph.head('વ્હીલ્સ અને બ્રેક', 'Wheels & brakes') + this.pvBar(ph, id, t)
        + `<h4>${b(X('રિમ ડિઝાઇન', 'Rim design'))}</h4>`
        + `<div class="p-rims">${RIMS.map((r, i) => {
          const on = curRim === i, isPv = pv?.k === 'rim' && pv.v === i, own = i === 0 || this.isOwned(t, 'rim', i);
          return `<button class="p-rim ${on ? 'on' : isPv ? 'pv' : ''}" data-a="tcar:__pv:rim:${i}">${RIM_SVG[i]}<span>${b(r)}</span><small>${on ? '✓' : own ? b(X('મફત', 'Free')) : money(this.cost(id, 'rim', i))}</small></button>`;
        }).join('')}</div>`
        + `<h4>${b(X('રિમનો રંગ', 'Rim colour & finish'))}</h4>`
        + `<div class="tsw">${RIM_COLS.map(([c, gu, en]) => {
          const on = (t.rcol || '') === c, isPv = pv?.k === 'rcol' && pv.v === c;
          return `<button class="${on ? 'on' : isPv ? 'pv' : ''}" data-a="tcar:__pv:rcol:${c}"><i style="background:${c || '#8f969e'}">${on ? '✓' : ''}</i><span>${b(X(gu, en))}</span></button>`;
        }).join('')}</div>`
        + `<h4>${b(X('બ્રેક કૅલિપર', 'Brake calipers'))}</h4>`
        + `<div class="tsw">${CAL_COLS.map(([c, gu, en]) => {
          const on = (t.cal || '') === c, isPv = pv?.k === 'cal' && pv.v === c;
          return `<button class="${on ? 'on' : isPv ? 'pv' : ''}" data-a="tcar:__pv:cal:${c}"><i style="background:${c || 'transparent'}">${on ? '✓' : ''}</i><span>${b(X(gu, en))}</span></button>`;
        }).join('')}</div>`
        + `<h4>${b(X('ટાયર લેટરિંગ', 'Tyre lettering'))}</h4>`
        + `<div class="cell">${optRow('tlet', 0, b(X('બંધ', 'Off')))}${optRow('tlet', 1, b(X('સફેદ સ્પોર્ટ લખાણ', 'White sport letters')))}</div>`;
    }

    // Stance (ride height + wheel spacers)
    if (ph.arg === 'stance') {
      return ph.head('સ્ટાન્સ', 'Stance') + this.pvBar(ph, id, t)
        + `<h4>${b(X('રાઇડ હાઇટ', 'Ride height'))}</h4><div class="cell">${RIDE_STEPS.map((r, i) => optRow('ride', i, b(r))).join('')}</div>`
        + `<h4>${b(X('વ્હીલ સ્પેસર', 'Wheel spacers'))}</h4><div class="cell">${SPACERS.map((s, i) => optRow('spc', i, b(s))).join('')}</div>`;
    }

    // Glass & Lights (window tint + headlight colour)
    if (ph.arg === 'lights') {
      return ph.head('કાચ અને લાઇટ', 'Tint & lights') + this.pvBar(ph, id, t)
        + `<h4>${b(X('વિન્ડો ટિન્ટ', 'Window tint'))}</h4>`
        + `<div class="p-tintbar">${TINTS.map((x, i) => `<span style="opacity:${(.32 + i * .17).toFixed(2)};filter:brightness(${(1.1 - i * .22).toFixed(2)})"></span>`).join('')}</div>`
        + `<div class="cell">${TINTS.map((x, i) => optRow('tint', i, b(x))).join('')}</div>`
        + `<h4>${b(X('હેડલાઇટ રંગ', 'Headlight colour'))}</h4>`
        + `<div class="cell">${HEAD_COLS.map((x, i) => optRow('hl', i, b(x))).join('')}</div>`;
    }

    // Number plate
    if (ph.arg === 'plate') {
      const cur = cleanPlate(pv?.k === 'plate' ? pv.v : t.plate);
      const price = this.cost(id, 'plate', cur);
      return ph.head('નંબર પ્લેટ', 'Number plate') + this.pvBar(ph, id, t)
        + `<div class="p-platewrap"><div class="p-plate"><small>SASKATCHEWAN · SK</small><b>${cur || 'REGINA'}</b></div>`
        + `<div class="p-platein"><input id="pplate" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="REGINA1" value="${cur}"><button data-a="tcar:__plate">${cur ? (this.isOwned(t, 'plate', cur) ? b(X('લગાવો', 'Fit')) : money(price)) : b(X('કાઢો', 'Clear'))}</button></div></div>`
        + `<p class="fine">${b(X('વધુમાં વધુ 8 અક્ષર (A–Z, 0–9). બધા મિત્રોને દેખાશે.', 'Up to 8 letters or digits (A–Z, 0–9). Visible to friends.'))}</p>`;
    }

    // Main hub page
    const c = this.car(id), can = k => this.does(k), sh = this.shop;
    const line = (k, gu, en, v) => ph.row(b(X(gu, en)), v, can(k) ? '›' : b(X('અહીં નહીં', 'Not here')), can(k) ? `arg:${k}` : '', { off: !can(k) });
    const tile = (k, gu, en, sub, on) => `<button class="p-cat${can(k) ? '' : ' off'}" data-a="${can(k) ? `arg:${k}` : ''}" ${can(k) ? '' : 'disabled'}><div class="p-ctop"><b>${b(X(gu, en))}</b><i class="p-dot${on ? ' on' : ''}"></i></div><em>${sub}</em></button>`;
    const cCount = ['cbon', 'croof', 'cboot', 'cmir'].filter(k => t[k]).length;
    const paintName = t.col ? (ALL_PAINTS.find(p => p[0] === t.col) ? b(X(...ALL_PAINTS.find(p => p[0] === t.col).slice(1))) : t.col.toUpperCase()) : b(X('કંપનીનો', 'Factory'));
    return ph.head(sh ? sh.name : 'બોડી શોપ અને ટ્યુનિંગ', sh ? sh.name : 'Tuning & body shop')
      + (ids.length > 1 ? `<div class="chips">${ids.map(k => `<button class="${k === id ? 'on' : ''}" data-a="tcar:${k}">${b(VEHICLES[k])}</button>`).join('')}</div>` : '')
      + this.pvBar(ph, id, t)
      + `<div class="hero"><small>${b(VEHICLES[id])}</small><b>${S.hp} hp · ${S.top} km/h</b>${bar('પાવર', 'Power', S.power)}${bar('ટોપ સ્પીડ', 'Top speed', S.speed)}${bar('બ્રેક', 'Braking', S.brake)}${bar('પકડ', 'Grip', S.grip)}</div>`
      + ph.btn('ટ્યુનિંગ બેન્ચ · બારીક સેટિંગ', 'Tuning bench · fine setup', 'tcar:__bench')
      + ph.btn('અવાજ સાંભળો', 'Rev it', 'trev')
      + `<h4>${b(X('બોડી કિટ અને કાર્બન', 'Body kit & carbon'))}</h4><div class="p-cats">`
      + tile('wing', 'સ્પોઇલર', 'Rear wing', b(BODY_CATS.wing.l[t.wing || 0]), !!t.wing)
      + tile('rwing', 'રૂફ સ્પોઇલર', 'Roof spoiler', b(BODY_CATS.rwing.l[t.rwing || 0]), !!t.rwing)
      + tile('front', 'ફ્રન્ટ એરો', 'Front aero', b(BODY_CATS.front.l[t.front || 0]), !!t.front)
      + tile('skirt', 'સાઇડ સ્કર્ટ', 'Side skirts', b(BODY_CATS.skirt.l[t.skirt || 0]), !!t.skirt)
      + tile('diff', 'ડિફ્યુઝર', 'Rear diffuser', b(BODY_CATS.diff.l[t.diff || 0]), !!t.diff)
      + tile('tip', 'એક્ઝોસ્ટ ટિપ્સ', 'Exhaust tips', b(BODY_CATS.tip.l[t.tip || 0]), !!t.tip)
      + tile('carbon', 'કાર્બન પેનલ્સ', 'Carbon panels', cCount ? `${cCount}/4` : b(X('રંગના', 'Painted')), cCount > 0)
      + tile('plate', 'નંબર પ્લેટ', 'Number plate', t.plate ? cleanPlate(t.plate) : b(X('કંપનીની', 'Stock')), !!t.plate)
      + `</div>`
      + `<h4>${b(X('રંગ, વ્હીલ્સ અને સ્ટાન્સ', 'Paint, wheels & stance'))}</h4><div class="p-cats">`
      + tile('paint', 'રંગ અને ફિનિશ', 'Paint & finish', `${paintName} · ${b(FINISHES[t.fin || 0])}`, !!(t.col || t.fin || t.strp))
      + tile('wheels', 'વ્હીલ્સ અને બ્રેક', 'Wheels & brakes', b(RIMS[t.rim || 0]), !!(t.rim || t.rcol || t.cal || t.tlet))
      + tile('stance', 'સ્ટાન્સ', 'Stance', `${b(RIDE_STEPS[t.ride || 0])}`, !!(t.ride || t.spc))
      + tile('lights', 'ટિન્ટ અને લાઇટ', 'Tint & lights', `${b(TINTS[t.tint || 0])}`, !!(t.tint || t.hl))
      + `</div>`
      + `<h4>${b(X('પર્ફોર્મન્સ પાર્ટ્સ', 'Performance'))}</h4><div class="cell">${Object.entries(PARTS).map(([k, q]) => line(k, q.gu, q.en, b(q.l[t[k]]))).join('')}</div>`
      + `<h4>${b(X('લાઇટ અને અવાજ', 'Glow & sound'))}</h4><div class="cell">${line('glow', 'અન્ડરગ્લો', 'Underglow', b(X(...(GLOWS.find(p => p[0] === t.glow) || GLOWS[0]).slice(1))))}${line('note', 'એન્જિનનો અવાજ', 'Engine note', b(t.note ? soundLabel(t.note) : X('પોતાનો', 'Its own')))}</div>`
      + (c ? ph.btn('ગાડી રિપેર કરો', 'Repair the car', 'tfix', { k: 'cta alt' }) : '')
      + (sh ? '' : `<h4>${b(X('રેજાઈનાની ગેરેજ · 15% સસ્તું', 'Garages in Regina · 15% off'))}</h4><div class="cell">${this.shops().slice().sort((a, b) => (tuner(b.name) === 'all') - (tuner(a.name) === 'all')).map(q => ph.row(q.name, b({ all: X('બધું જ', 'Everything'), exh: X('એક્ઝોસ્ટ, અવાજ, બ્રેક', 'Exhaust, sound, brakes'), body: X('બોડી, રંગ અને લાઇટ', 'Body, paint & lights'), garage: X('એન્જિન, બ્રેક, ટાયર', 'Engine, brakes, tyres'), gear: X('એન્જિન અને ટર્બો', 'Engine and turbo') }[tuner(q.name)]), b(X('રસ્તો', 'Route')), `tgo:${q.id}`)).join('')}</div>`)
      + `<p class="fine">${b(X('દુકાનો સાચી છે. ભાવ અને પાર્ટ્સ રમત માટે બનાવેલા છે.', 'The shops are real. Prices and parts are made up for the game.'))}</p>`;
  }
  do(ph, f, a) {
    if (f === 'tcar' && a[0] === '__bench') f = 'tbench';
    if (f === 'tcar') {
      const cmd = a[0];
      if (cmd === '__ang') { this.pvCam.angle(a[1]); ph.keep = 1; ph.render(); return; }
      if (cmd === '__pv') { this.setPreview(this.id, a[1], a.slice(2).join(':')); ph.keep = 1; ph.render(); return; }
      if (cmd === '__ok') { if (this.pv && this.pv.id === this.id) this.buy(this.id, this.pv.k, this.pv.v); ph.keep = 1; ph.render(); return; }
      if (cmd === '__no') { this.clearPreview(this.id); ph.keep = 1; ph.render(); return; }
      if (cmd === '__plate') {
        const inp = ph.el?.querySelector('#pplate');
        const txt = cleanPlate(inp ? inp.value : this.pv?.v || '');
        this.buy(this.id, 'plate', txt); ph.keep = 1; ph.render(); return;
      }
      this.clearPreview(this.id); this.id = cmd; ph.arg = null;
    } else if (f === 'tbuy') this.buy(this.id, a[0], a.slice(1).join(':'));
    else if (f === 'trev') { this.rev(this.id); return; }
    else if (f === 'tbench') { this.clearPreview(this.id); this.pvCam.stop(); ph.close(); openBench(this.G, this.id); return; }
    else if (f === 'tfix') { const c = this.car(this.id); if (c) this.repair(c); }
    else if (f === 'tgo') { const s = this.shops().find(s => s.id === a.join(':')); if (s) { this.clearPreview(this.id); this.pvCam.stop(); return ph.way(s); } }
    ph.keep = 1; ph.render();
  }
}
