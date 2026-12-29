// The workshop: one full screen for everything that can be done to a car. The car stands in a lit studio, a tap fits a part
// at once, and whatever is not owned yet goes on a single bill. Nothing on the page is redrawn while choosing, so the list
// stays where the player left it.
import * as THREE from 'three';
import { VEHICLES, createVehicle } from './vehicles.js';
import { SOUNDS } from './exhaust.js';
import { CREDITS } from './exhaustdata.js';
import { LEAN } from './lean.js';
import { setLod } from './lod.js';
import { matrices } from './fast.js';
import { X } from './lifeui.js';
import { money } from './life.js';
import { clamp } from './actors.js';
import { bench } from './setup.js';
import { PARTS, GLOWS, ALL_PAINTS, BODY_KEYS, soundLabel, tuner } from './tune.js';
import { BODY_CATS, FINISHES, STRIPES, RIMS, RIM_COLS, CAL_COLS, TINTS, HEAD_COLS, RIDE_STEPS, SPACERS, RIM_SVG, cleanPlate, cleanHex } from './parts.js';
import './workshop.css';

const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = {
  x: I('M6 6l12 12M18 6L6 18'), lamp: I('M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.500L15 16H9z'), ear: I('M4 10v4h4l5 4V6l-5 4zM16 9a4 4 0 0 1 0 6M18.5 6.500a8 8 0 0 1 0 11'), fix: I('M14.5 6.500a4 4 0 0 0-5 5L4 17l3 3 5.5-5.500a4 4 0 0 0 5-5L15 12l-3-3z'),
};
const TABS = [
  ['paint', X('રંગ', 'Paint'), I('M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.3-2.8 2-2.800H18a3 3 0 0 0 3-3C21 7 17 3 12 3zM7.5 11h.01M10.5 7.500h.01M15 8h.01'), 'q3'],
  ['body', X('બોડી', 'Body'), I('M3 15l2-1 2-4h7l4 4 3 1v2H3zM7 17a1.5 1.5 0 1 0 .01 0M17 17a1.5 1.5 0 1 0 .01 0M4 8h5'), 'rear'],
  ['carbon', X('કાર્બન', 'Carbon'), I('M4 4h16v16H4zM4 12h8V4M12 20v-8h8M8 4v4H4M16 12v4h4'), 'front'],
  ['wheels', X('વ્હીલ્સ', 'Wheels'), I('M12 3a9 9 0 1 0 .01 0M12 10a2 2 0 1 0 .01 0M12 3v7M12 14v7M3 12h7M14 12h7'), 'wheel'],
  ['lights', X('લાઇટ', 'Lights'), I('M10 6c5 0 8 3 8 6s-3 6-8 6zM10 9H4M10 12H3M10 15H4'), 'front'],
  ['power', X('પાવર', 'Power'), I('M13 3L5 14h6l-1 7 8-11h-6z'), 'q3'],
  ['sound', X('અવાજ', 'Sound'), ICON.ear, 'rear'],
  ['setup', X('સેટિંગ', 'Setup'), I('M4 7h9M17 7h3M15 5v4M4 12h3M11 12h9M9 10v4M4 17h11M19 17h1M17 15v4'), 'q3'],
];
const SHOP_DOES = { all: X('બધું જ', 'Everything'), exh: X('એક્ઝોસ્ટ, અવાજ, બ્રેક', 'Exhaust, sound, brakes'), body: X('બોડી, રંગ અને લાઇટ', 'Body, paint and lights'), garage: X('એન્જિન, બ્રેક, ટાયર', 'Engine, brakes, tyres'), gear: X('એન્જિન અને ટર્બો', 'Engine and turbo') };
const ANG = { q3: [.66, .15, 1], front: [.24, .12, .92], rear: [Math.PI - .42, .16, .95], side: [Math.PI / 2, .07, 1], top: [.6, .78, 1.05], wheel: [1.2, .05, .34] };
let KEYS; // tune.js and this page need each other, so its lists are read when the first workshop is made
const field = k => k === 'paint' ? 'col' : k, V = new THREE.Vector3();

export class Workshop {
  constructor(G, tune) { KEYS = [...Object.keys(PARTS), 'paint', 'glow', 'note', ...BODY_KEYS]; this.G = G; this.tn = tune; this.on = false; this.tab = 'paint'; this.at = {}; this.cam = { a: .66, p: .15, d: 1, f: 0, ta: .66, tp: .15, td: 1, tf: 0, va: 0 }; }
  b(o) { return this.en ? o.en : o.gu; }

  // ---------- coming and going
  open(id) {
    const G = this.G, tn = this.tn; if (this.on || G.dying || G.talk) return; const ids = tn.list_(); if (!ids.includes(id)) id = ids[0]; this.en = G.hud.lang() === 'en'; const b = o => this.b(o);
    const s = G.hud.raw(`<div id="ws" role="dialog" aria-label="${b(X('વર્કશોપ', 'Workshop'))}"><div class="ws-view"></div>
      <div class="ws-top"><button class="ws-ic" data-w="x" aria-label="${this.b(X('બંધ કરો', 'Close'))}">${ICON.x}</button><div class="ws-cars">${ids.map(k => `<button data-w="car:${k}">${b(VEHICLES[k])}</button>`).join('')}</div></div>
      <div class="ws-tools"><button data-w="ang:front">${b(X('આગળ', 'Front'))}</button><button data-w="ang:side">${b(X('બાજુ', 'Side'))}</button><button data-w="ang:rear">${b(X('પાછળ', 'Rear'))}</button><button data-w="ang:wheel">${b(X('વ્હીલ', 'Wheel'))}</button><button class="ws-ic" data-w="lamp" aria-label="${b(X('લાઇટ', 'Lights'))}">${ICON.lamp}</button><button class="ws-ic" data-w="rev" aria-label="${b(X('રેવ', 'Rev'))}">${ICON.ear}</button></div>
      <aside class="ws-panel"><nav class="ws-tabs">${TABS.map(([k, n, ic]) => `<button data-w="tab:${k}">${ic}<span>${b(n)}</span></button>`).join('')}</nav><div class="ws-stat"></div><div class="ws-body"></div><footer class="ws-order"></footer></aside><div class="ws-ask" hidden></div></div>`, () => this.leave());
    this.el = s.firstElementChild; this.body = this.el.querySelector('.ws-body'); this.view = this.el.querySelector('.ws-view'); document.body.classList.add('bay');
    s._esc = () => { if (!this.ask.hidden) this.ask.hidden = true; else this.quit(); return true; }; this.ask = this.el.querySelector('.ws-ask');
    this.el.addEventListener('click', e => this.click(e)); this.el.addEventListener('input', e => this.typed(e)); this.wire(); this.studio(); this.on = true; G.typing = false; this.id = null; this.pick(id); this.show(this.tab);
  }
  // the close button, Escape: anything unpaid is asked about once
  quit() { if (Object.keys(this.draft).length) this.asking(); else this.G.hud.close(); }
  asking() {
    const b = o => this.b(o), sum = this.sum(), ok = this.G.life.can(sum); this.ask.hidden = false;
    this.ask.innerHTML = `<div class="ws-box"><h3>${b(X('પાર્ટ્સના પૈસા બાકી છે', 'You have not paid for these parts'))}</h3>${this.lines()}<button class="ws-go" data-w="payx" ${ok ? '' : 'disabled'}>${ok ? b(X('ચૂકવો અને લગાવો', 'Pay and fit')) : b(X('પૂરતા પૈસા નથી', 'Not enough money'))} · ${money(sum)}</button><button data-w="drop">${b(X('આ પાર્ટ્સ વગર નીકળો', 'Leave without them'))}</button><button data-w="stay">${b(X('ટ્યુનિંગ ચાલુ રાખો', 'Keep tuning'))}</button></div>`;
  }
  leave() {
    const G = this.G; this.on = false; this.bench?.stop(); this.bench = null; this.draft = {}; this.tn.pv = null; this.tn.rv?.(); this.put(); this.strike(); document.body.classList.remove('bay'); clearTimeout(this.saveT); this.el = null; G.persist(); G.play();
  }

  // ---------- the car on show: the player's own one when it is about, otherwise the same model from the garage
  pick(id) {
    if (this.id === id) return; const G = this.G, tn = this.tn; this.put(); this.id = tn.id = id; this.draft = {}; tn.pv = { id, patch: this.draft };
    let c = tn.car(id); this.own = !!c; if (!c) { const P = G.player, v = createVehicle(id, { seed: 7 }); v.solo = 1; G.scene.add(v.group); c = { id, spec: VEHICLES[id], v, x: P.x, y: 0, z: P.z, yaw: P.yaw, mine: 1, dmg: 0, made: 1 }; }
    this.car = c; c.mine = 1; this.was = { seen: c.v.group.visible, st: c.steer }; this.fit(); this.hide(); this.place();
    if (G.me.group.parent === c.v.group) { this.me = G.me.group.visible; G.me.group.visible = false; }
    for (const q of this.el.querySelectorAll('.ws-cars button')) { const on = q.dataset.w === 'car:' + id; q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); if (on) q.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    this.wake(3);
  }
  put() { const c = this.car, G = this.G; if (!c) return; this.car = null; this.tn.pv = null; if (this.me !== undefined) { G.me.group.visible = this.me; this.me = undefined; } if (c.made) { G.scene.remove(c.v.group); c.v.dispose(); } else { c.v.group.visible = this.was.seen; c.lk = null; if (c.v.glow) c.v.glow.material.opacity = .3 + .7 * G.U.night.value; this.tn.fit(c); c.sync?.(0); } }
  fit() {
    const c = this.car; this.tn.fit(c); const g = c.v.group; g.visible = true; if (!((c.dmg || 0) > .02)) setLod(g, 0); if (c.sync) c.sync(0); else { g.position.set(c.x, -(c.kit?.low || 0), c.z); g.rotation.set(0, c.yaw, 0, 'YXZ'); }
    this.lamps(); this.wake(1.2);
  }

  // ---------- the studio: the city is put out of sight, so the only thing to draw is the car
  studio() {
    const G = this.G, S = G.scene, sky = G.sky; G.cockpit.leave(); G.fp = 0;
    this.keep = { bg: S.background, env: S.environment, ei: S.environmentIntensity, er: S.environmentRotation.y, fog: S.fog.color.clone(), fd: S.fog.density, range: sky.range, sun: sky.sun.intensity, sc: sky.sun.color.clone(), sp: sky.sun.position.clone(), st: sky.sun.target.position.clone(), hemi: sky.hemi.intensity, auto: G.r.shadowMap.autoUpdate, lights: [], off: [] };
    if (!this.set) {
      // softboxes overhead and to the sides: long clean reflections along the bodywork
      const E = new THREE.Scene(), panel = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 1.03), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, .6, 0); E.add(m); };
      E.add(new THREE.Mesh(new THREE.BoxGeometry(24, 9, 24).translate(0, 3.4, 0), new THREE.MeshBasicMaterial({ color: '#23272d', side: THREE.BackSide }))); panel(3.2, 11, 0, 7, 0, 9); panel(1.1, 9, -4.4, 5.4, 0, 6); panel(1.1, 9, 4.4, 5.4, 0, 6); panel(7, 1.5, 0, 3, 9.5, 5); panel(7, 1.5, 0, 3, -9.5, 5); panel(9, .5, 10, 1.6, 0, 3.5); panel(9, .5, -10, 1.6, 0, 3.5);
      const pt = G.r.patient; G.r.patient = false; const env = sky.pm.fromScene(E, .012, .1, 60).texture; G.r.patient = pt; /* this picture is taken once: nothing in it may be left out because its shader is still on the way */ E.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
      const g = new THREE.CircleGeometry(15, 72, 0, Math.PI * 2).rotateX(-Math.PI / 2), R = new THREE.RingGeometry(.01, 15, 72, 14).rotateX(-Math.PI / 2), p = R.attributes.position, col = new Float32Array(p.count * 4); g.dispose();
      for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)) / 15; col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = 1; col[i * 4 + 3] = clamp(1.25 - r * 1.35, 0, 1) ** 1.4; } R.setAttribute('color', new THREE.BufferAttribute(col, 4));
      const floor = new THREE.Mesh(R, new THREE.MeshStandardMaterial({ color: '#4a4e55', roughness: .42, metalness: .1, vertexColors: true, transparent: true })); floor.receiveShadow = true; floor.renderOrder = -5; const grp = new THREE.Group(); grp.add(floor);
      // the dark patch where the tyres stand and the soft one under the body, without which a car seems to hover
      const tex = new THREE.DataTexture(new Uint8Array(64 * 128 * 4), 64, 128); tex.magFilter = tex.minFilter = THREE.LinearFilter; const pad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); pad.position.y = .006; pad.renderOrder = -4; grp.add(pad); this.set = { env, grp, floor, pad };
    }
    S.add(this.set.grp); S.background = this.bg ||= new THREE.Color(); S.environment = this.set.env; S.fog.density = 0; G.r.shadowMap.autoUpdate = false; sky.setShadowSize(5.5); if (this.dim === undefined) this.dim = false; this.mood();
    this.scale = G.scale; if ((G.scale || 1) < 1) { G.scale = 1; G.resize(); }
  }
  // two moods: a bright studio, or the lights turned down to see headlights and underglow
  mood() { const G = this.G, S = G.scene, d = this.dim, sky = G.sky; S.background.set(d ? '#07090c' : '#1b1f25'); S.fog.color.copy(S.background); S.environmentIntensity = d ? .2 : .66; sky.sun.intensity = d ? .2 : 1.5; sky.sun.color.set(d ? '#9db8ff' : '#fff6ea'); sky.hemi.intensity = d ? .05 : .2; this.set.floor.material.color.set(d ? '#2b2e34' : '#4a4e55'); this.lamps(); this.wake(); }
  lamps() { const c = this.car, G = this.G; if (!c) return; c.lk = null; c.v.setLights({ head: this.dim ? 1 : 0, brake: 0, indicator: 0, beacon: 0 }); if (c.v.glow) c.v.glow.material.opacity = this.dim ? 1 : .55;
    const s = Math.sin(c.yaw), k = Math.cos(c.yaw), f = c.spec.length / 2; G.hl.position.set(c.x + s * f, .8, c.z + k * f); G.hl.target.position.set(c.x + s * (f + 9), 0, c.z + k * (f + 9)); G.hl.intensity = this.dim ? 26 : 0; }
  hide() {
    const S = this.G.scene, K = this.keep, sky = this.G.sky, fl = this.tn.flames, mine = new Set([this.car.v.group, this.set.grp, sky.sun, sky.sun.target, sky.hemi, fl.m, fl.light, this.G.hl, this.G.hl.target]);
    const lit = o => { if (o.isLight) return true; for (const c of o.children) if (lit(c)) return true; return false; };
    // lamps stay "on" at nothing: taking one away would rebuild every material
    const go = o => { if (mine.has(o) || !o.visible) return; if (o.isLight) { if (o.intensity) { K.lights.push([o, o.intensity]); o.intensity = 0; } return; } if (lit(o)) { for (const c of o.children) go(c); return; } K.off.push(o); o.visible = false; };
    for (const o of S.children) go(o);
  }
  strike() {
    const G = this.G, S = G.scene, K = this.keep, sky = G.sky; for (const o of K.off) o.visible = true; for (const [l, i] of K.lights) l.intensity = i; S.remove(this.set.grp);
    S.background = K.bg; S.environment = K.env; S.environmentIntensity = K.ei; S.environmentRotation.y = K.er; S.fog.color.copy(K.fog); S.fog.density = K.fd; sky.setShadowSize(K.range); sky.sun.intensity = K.sun; sky.sun.color.copy(K.sc); sky.sun.position.copy(K.sp); sky.sun.target.position.copy(K.st); sky.hemi.intensity = K.hemi; G.hl.intensity = 0; G.r.shadowMap.autoUpdate = K.auto; G.shDirty = true;
    G.cam.clearViewOffset(); G.cam.fov = 62; G.cam.updateProjectionMatrix(); if (this.scale !== undefined && this.scale !== G.scale) { G.scale = this.scale; G.resize(); } this.keep = null;
  }
  place() { this.ground(); const c = this.car, sun = this.G.sky.sun, y = (c.y || 0) - (this.floorLow() || 0), s = Math.sin(c.yaw), k = Math.cos(c.yaw), l = [-3.4, 8, 3]; this.set.grp.position.set(c.x, y + .004, c.z); this.G.scene.environmentRotation.y = c.yaw; sun.target.position.set(c.x, 0, c.z); sun.position.set(c.x + (k * l[0] + s * l[2]) * 12, l[1] * 12, c.z + (-s * l[0] + k * l[2]) * 12); }
  // drawn anew for each car, from where its wheels are
  ground() {
    const c = this.car, pad = this.set.pad, t = pad.material.map, D = t.image.data, W = c.spec.width + 1, L = c.spec.length + 1.2, w2 = c.spec.width / 2 - .12, l2 = c.spec.length / 2 - .25, wh = c.v.real?.wheels.map(w => [w.h.c.x, w.h.c.z, w.h.w * .5, w.h.r * .3]) || []; pad.rotation.y = c.yaw; pad.scale.set(W, 1, L);
    for (let j = 0, i = 3; j < 128; j++) for (let k = 0; k < 64; k++, i += 4) { // rows run from the tail (0) to the nose
      const x = ((k + .5) / 64 - .5) * W, z = (.5 - (j + .5) / 128) * L, d = Math.hypot(Math.max(0, Math.abs(x) - w2 + .3), Math.max(0, Math.abs(z) - l2 + .3)); let lit = 1 - .74 * clamp(1 - d / .72, 0, 1) ** 1.4;
      for (const q of wh) { const e = Math.hypot(Math.max(0, Math.abs(x - q[0]) - q[2]), Math.max(0, Math.abs(z - q[1]) - q[3])); lit *= 1 - .94 * clamp(1 - e / .3, 0, 1) ** 1.7; } D[i] = 255 * (1 - lit);
    }
    t.needsUpdate = true; this.padFor = c.v.real?.wheels;
  }
  floorLow() { return this.car.v.real ? 0 : this.car.kit?.low || 0; }

  // ---------- the camera
  wire() {
    const v = this.view, C = this.cam, pts = new Map(); let gap = 0, lt = 0;
    v.addEventListener('pointerdown', e => { v.setPointerCapture(e.pointerId);
      this.el.querySelector('.ws-tools [aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
      pts.set(e.pointerId, [e.clientX, e.clientY]); C.va = 0; gap = 0; });
    v.addEventListener('pointermove', e => {
      const q = pts.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; this.wake();
      if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) C.td = clamp(C.td * gap / d, .42, 1.5); gap = d; return; }
      const k = 5.2 / Math.max(420, Math.min(innerWidth, 1100)), now = performance.now(); C.ta -= dx * k; C.tp = clamp(C.tp + dy * k * .7, .02, 1.25); const dt = Math.max(8, now - lt); lt = now; C.va = C.va * .5 + -dx * k / dt * 500;
    });
    const up = e => { if (!pts.delete(e.pointerId)) return; gap = 0; if (performance.now() - lt > 80) C.va = 0; C.va = clamp(C.va, -4, 4); this.held = pts.size; this.wake(); };
    v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up); this.pts = pts;
    v.addEventListener('wheel', e => { e.preventDefault(); C.td = clamp(C.td * Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0012)), .42, 1.5); this.wake(); }, { passive: false });
  }
  angle(k) {
    const C = this.cam, A = ANG[k]; if (!A) return;
    for (const q of this.el.querySelectorAll('[data-w^="ang:"]')) q.setAttribute('aria-pressed', q.dataset.w === 'ang:' + k);
    let a = A[0]; const now = C.ta; a += Math.round((now - a) / (Math.PI * 2)) * Math.PI * 2; if (k !== 'top') { const m = -A[0] + Math.round((now + A[0]) / (Math.PI * 2)) * Math.PI * 2; if (k !== 'wheel' && Math.abs(m - now) < Math.abs(a - now)) a = m; } C.ta = a; C.tp = A[1]; C.td = A[2]; C.tf = k === 'wheel' ? 1 : 0; C.va = 0; this.wake(); }
  wake(t = .5) { this.hot = Math.max(this.hot || 0, t); }
  // called by the game's own loop. Draws at full speed while something moves and rests when nothing does.
  frame(dt) {
    const G = this.G, C = this.cam, c = this.car, cam = G.cam; if (!c) return; dt = Math.min(dt, .05); if (this.padFor !== c.v.real?.wheels) { this.ground(); this.wake(); }
    if (!this.pts.size && C.va) { C.ta += C.va * dt; C.va *= Math.exp(-dt * 4.2); if (Math.abs(C.va) < .01) C.va = 0; }
    const k = 1 - Math.exp(-dt * (this.pts.size ? 26 : 9)); let mv = 0; for (const q of ['a', 'p', 'd', 'f']) { const e = C['t' + q] - C[q]; mv += Math.abs(e); C[q] += Math.abs(e) < 2e-5 ? e : e * k; } if (mv > 1e-3 || C.va) this.wake(.15);
    const fl = this.tn.flames; if (fl.m.visible || fl.list.length) { fl.update(dt); this.wake(.1); }
    this.rest = (this.rest || 0) + dt; if (this.hot > 0) this.hot -= dt; else if (this.rest < .3) return; this.rest = 0;
    const W = innerWidth, H = innerHeight, box = this.view.getBoundingClientRect(), fov = 32, tan = Math.tan(fov * Math.PI / 360), L = c.spec.length, half = c.spec.width / 2, tv = tan * box.height / H, th = tan * W / H * box.width / W;
    // near enough to fill the free part of the screen, whatever its shape
    const wide = Math.abs(Math.sin(C.a)) * L / 2 + Math.abs(Math.cos(C.a)) * half, near = Math.abs(Math.cos(C.a)) * L / 2 + Math.abs(Math.sin(C.a)) * half, all = Math.max(wide * 1.1 / th, (c.spec.height || 1.5) * .78 / tv) + near * .8, R = Math.max(1.7, all * C.d), f = C.f * c.spec.wheelbase / 2 || 0, side = Math.sin(C.a) >= 0 ? 1 : -1;
    const s = Math.sin(c.yaw), q = Math.cos(c.yaw), lx = C.f * side * half * .8, lz = f, y0 = this.set.grp.position.y, ty = y0 + (c.spec.height || 1.5) * .43 * (1 - C.f) + .36 * C.f, a = c.yaw + C.a, tx = c.x + q * lx + s * lz, tz = c.z - s * lx + q * lz;
    cam.position.set(tx + Math.sin(a) * Math.cos(C.p) * R, Math.max(y0 + .16, ty + Math.sin(C.p) * R), tz + Math.cos(a) * Math.cos(C.p) * R); cam.up.set(0, 1, 0); cam.lookAt(tx, ty, tz); cam.fov = fov; cam.aspect = W / H;
    cam.setViewOffset(W, H, W / 2 - (box.left + box.width / 2), H / 2 - (box.top + box.height / 2), W, H); cam.updateMatrixWorld();
    G.r.info.reset(); G.shDirty = true; G.sky.cascade.rest(); matrices(G.scene, G.city.group); G.scene.matrixWorldAutoUpdate = false; G.r.shadowMap.needsUpdate = G.sky.sun.shadow.needsUpdate = true; G.U.sunDir.value.copy(V.copy(G.sky.sun.position).sub(G.sky.sun.target.position).normalize());
    if (G.comp) {
      const o = G.occ, u = G.grade.uniforms; G.cinematic.enabled = G.blur.enabled = false; G.bloom.enabled = this.dim; G.bloom.strength = .09; G.bloom.threshold = 1; o.direct = !this.dim; o.needsSwap = !o.direct; o.night = 0; o.setSun(G.sky.sunDir, 0, null, 0); u.uDof.value = 0; u.uN.value = 0; u.uT.value = 0; u.uNear.value = cam.near; u.uFar.value = cam.far; u.uPx.value.set(1 / Math.max(1, G.r.inner * cam.aspect), 1 / Math.max(1, G.r.inner));
      G.r.toneMappingExposure = 1; G.comp.render(dt);
    } else { G.r.toneMappingExposure = .85; G.r.render(G.scene, cam); }
    G.scene.matrixWorldAutoUpdate = true;
  }

  // ---------- choosing
  rec() { return { ...this.tn.of(this.id), ...this.draft }; }
  price(k, v) { const t = this.tn.of(this.id); return this.tn.isOwned(t, k, v) ? 0 : this.tn.cost(this.id, k, k === 'paint' ? 0 : v); }
  sum() { return KEYS.reduce((n, k) => n + (field(k) in this.draft ? this.price(k, this.draft[field(k)]) : 0), 0); }
  name(k, v) { const b = o => this.b(o), at = (L, i = 0) => { const p = L.find(p => p[0] === v); return p ? b(X(p[1 + i], p[2 + i])) : String(v).toUpperCase(); };
    if (PARTS[k]) return b(PARTS[k].l[v]); if (BODY_CATS[k]) return b(BODY_CATS[k].l[v]); const T = { fin: FINISHES, strp: STRIPES, rim: RIMS, ride: RIDE_STEPS, spc: SPACERS, tint: TINTS, hl: HEAD_COLS }[k]; if (T) return b(T[v]);
    if (k === 'paint') return at(ALL_PAINTS); if (k === 'glow') return at(GLOWS); if (k === 'rcol') return at(RIM_COLS); if (k === 'cal') return at(CAL_COLS); if (k === 'note') return v ? b(soundLabel(v)) : b(X('પોતાનો', 'Its own')); return v === 1 ? b(X('હા', 'Yes')) : String(v); }
  // owned and free things go on for good right away; the rest waits on the bill
  choose(list, keepOn) {
    const tn = this.tn, t = tn.of(this.id), free = [];
    for (let [k, v] of list) {
      const f = field(k); v = tn.parseVal(k, v); if (!tn.validVal(k, v)) continue; if (!keepOn && String(this.draft[f]) === String(v)) { delete this.draft[f]; continue; }
      if (String(t[f] ?? '') === String(v)) delete this.draft[f]; else if (tn.isOwned(t, k, v)) { delete this.draft[f]; free.push([k, v]); } else this.draft[f] = v;
    }
    if (free.length) tn.order(this.id, free); this.changed();
  }
  changed() { this.fit(); this.place(); this.marks(); if (this.tab === 'setup') this.bench?.draw(); }
  pay() {
    const list = KEYS.filter(k => field(k) in this.draft).map(k => [k, this.draft[field(k)]]); if (!list.length) return true; if (!this.tn.order(this.id, list)) return false;
    for (const k in this.draft) delete this.draft[k]; this.G.sfx('mission_pass'); this.G.hud.money?.(); this.changed(); return true;
  }

  // ---------- the page
  has(k) { return this.tn.does(k) && (!!this.car.v.real || !BODY_KEYS.includes(k)); }
  show(tab) {
    if (this.body.dataset.t) this.at[this.body.dataset.t] = this.body.scrollTop; this.bench?.stop(); this.bench = null; this.tab = tab; this.body.dataset.t = tab; if (this.dim && tab !== 'lights') { this.dim = false; this.mood(); } const b = o => this.b(o), T = (gu, en) => b(X(gu, en)), A = TABS.find(t => t[0] === tab);
    for (const q of this.el.querySelectorAll('.ws-tabs button')) { const on = q.dataset.w === 'tab:' + tab; q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); if (on) q.scrollIntoView({ block: 'nearest', inline: 'center' }); } this.angle(A[3]);
    const opt = (k, v, l, sub = '') => `<button class="ws-opt" data-k="${k}" data-v="${v}"><b>${l}</b>${sub ? `<small>${sub}</small>` : ''}<em></em></button>`, sec = (k, h, inner, cls = 'ws-grid', o = {}) => this.has(k) ? `<section data-s="${k}" ${o.ang ? `data-ang="${o.ang}"` : ''}><h4>${h}</h4><div class="${cls}">${inner}</div>${o.after || ''}</section>` : '';
    const list = (k, h, L, o) => sec(k, h, L.map((p, i) => opt(k, i, b(p), p.d ? b(p.d) : '')).join(''), 'ws-grid', o), sw = (k, h, L, o, blank = '#8f969e') => sec(k, h, L.map(([c, gu, en]) => `<button class="ws-sw" data-k="${k}" data-v="${c}"><i style="background:${c || blank}"></i><span>${b(X(gu, en))}</span><em></em></button>`).join(''), 'ws-sws', o), own = (k, v) => `<label class="ws-any"><input type="color" data-c="${k}" value="${cleanHex(v) || '#1b3f7a'}"><span>${T('પોતાનો રંગ બનાવો', 'Mix your own colour')}</span></label>`, cats = ks => ks.map(k => list(k, b(X(BODY_CATS[k].gu, BODY_CATS[k].en)), BODY_CATS[k].l, { ang: BODY_CATS[k].cam })).join('');
    const t = this.rec(), part = k => list(k, b(PARTS[k]), PARTS[k].l, { ang: { brk: 'wheel', tyr: 'wheel', exh: 'rear' }[k] });
    let h = '';
    if (tab === 'paint') h = sw('paint', T('રંગ', 'Colour'), [['', 'કંપનીનો', 'Factory'], ...ALL_PAINTS], { after: own('paint', t.col) }) + list('fin', T('ફિનિશ', 'Finish'), FINISHES) + list('strp', T('પટ્ટા અને ટુ-ટોન', 'Stripes and two-tone'), STRIPES, { after: own('col2', t.col2) });
    else if (tab === 'body') h = cats(['wing', 'rwing', 'front', 'skirt', 'diff', 'tip']);
    else if (tab === 'carbon') h = this.has('cbon') ? `<button class="ws-all" data-w="carbon">${T('ચારેય કાર્બન પેનલ', 'All four carbon panels')}</button>` + cats(['cbon', 'croof', 'cboot', 'cmir']) : '';
    else if (tab === 'wheels') h = sec('rim', T('રિમ ડિઝાઇન', 'Rim design'), RIMS.map((r, i) => `<button class="ws-opt ws-rim" data-k="rim" data-v="${i}">${RIM_SVG[i]}<b>${b(r)}</b><em></em></button>`).join(''), 'ws-grid ws-3') + sw('rcol', T('રિમનો રંગ', 'Rim colour'), RIM_COLS) + sw('cal', T('બ્રેક કૅલિપર', 'Brake calipers'), CAL_COLS) + list('ride', T('રાઇડ હાઇટ', 'Ride height'), RIDE_STEPS) + list('spc', T('વ્હીલ સ્પેસર', 'Wheel spacers'), SPACERS) + sec('tlet', T('ટાયર પર લખાણ', 'Tyre lettering'), opt('tlet', 0, T('બંધ', 'Off')) + opt('tlet', 1, T('સફેદ અક્ષર', 'White letters')));
    else if (tab === 'lights') h = list('tint', T('કાચની ટિન્ટ', 'Window tint'), TINTS, { ang: 'side' }) + list('hl', T('હેડલાઇટનો રંગ', 'Headlight colour'), HEAD_COLS, { ang: 'front' }) + sw('glow', T('અન્ડરગ્લો', 'Underglow'), GLOWS, { ang: 'side' }, '#2a3038') + (this.has('plate') ? `<section data-s="plate" data-ang="rear"><h4>${T('નંબર પ્લેટ', 'Number plate')} <em class="ws-pp"></em></h4><div class="ws-plate"><input maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="REGINA1" value="${cleanPlate(t.plate)}" aria-label="${T('નંબર પ્લેટ', 'Number plate')}"></div></section>` : '');
    else if (tab === 'power') h = ['eng', 'tur', 'nos', 'brk', 'tyr', 'sus'].map(part).join('') + (this.tn.shop ? '' : `<section><h4>${T('રેજાઈનાની ગેરેજ (15% સસ્તું)', 'Garages in Regina (15% off)')}</h4><div class="ws-shops">${this.tn.shops().map(q => `<button data-w="way:${q.id}"><b>${q.name}</b><small>${b(SHOP_DOES[tuner(q.name)])}</small></button>`).join('')}</div></section>`);
    else if (tab === 'sound') h = `<button class="ws-all" data-w="rev">${T('અવાજ સાંભળો', 'Rev it')}</button>` + part('exh') + sec('note', T('એન્જિનનો અવાજ', 'Engine note'), ['', ...SOUNDS].map(n => opt('note', n, n ? b(soundLabel(n)) : T('પોતાનો અવાજ', 'Its own sound'))).join('')) + `<details><summary>${T('સાચાં રેકોર્ડિંગ', 'Real recordings')}</summary>${CREDITS.map(c => `<p>${c[0]}: ${c[1]} (${c[2]})</p>`).join('')}</details>`;
    this.body.innerHTML = tab === 'setup' ? '<div></div>' : h || `<p class="ws-none">${this.tn.shop && this.car.v.real ? T('આ દુકાન આ કામ કરતી નથી.', 'This shop does not do this kind of work.') : T('આ ગાડી માટે આવા પાર્ટ્સ બનતા નથી. રંગ, પાવર, અવાજ અને સેટિંગ ચાલશે.', 'Nobody makes these parts for this one. Paint, power, sound and setup all work.')}</p>`;
    if (tab === 'setup') this.bench = bench(this.body.firstElementChild, this.G, this.id, { rec: () => this.rec(), write: p => this.write(p), choose: l => this.choose(l, true), price: (k, v) => this.price(k, v), name: (k, v) => this.name(k, v) });
    this.body.scrollTop = this.at[tab] || 0; this.marks();
  }
  // setup numbers are free: they are kept as they are set
  write(p) { const tn = this.tn, t = tn.of(this.id); Object.assign(t, p); tn.s[this.id] = t; clearTimeout(this.saveT); this.saveT = setTimeout(() => this.G.persist(), 700); if ('su' in p) { this.fit(); this.place(); } }
  // only the marks change, never the page
  marks() {
    const t = this.rec(), saved = this.tn.of(this.id), b = o => this.b(o), own = b(X('તારું', 'Owned')), on_ = b(X('લાગેલું', 'Fitted')), std = b(X('મફત', 'Free'));
    for (const q of this.body.querySelectorAll('button[data-k]')) { const k = q.dataset.k, v = this.tn.parseVal(k, q.dataset.v), f = field(k), on = String(t[f] ?? '') === String(v), had = String(saved[f] ?? '') === String(v), p = this.price(k, v), stock = v === '' || v === 0; q.classList.toggle('on', on); q.classList.toggle('due', on && !!p); q.setAttribute('aria-pressed', on); const e = q.lastElementChild, s = p ? money(p) : had ? on_ : stock ? std : own; if (e.textContent !== s) e.textContent = s; }
    const pp = this.body.querySelector('.ws-pp'); if (pp) { const v = cleanPlate(t.plate), p = v ? this.price('plate', v) : 0; pp.textContent = p ? money(p) : ''; }
    const a = this.tn.stats(this.id, saved), z = this.tn.stats(this.id, t);
    const stat = (label, value, previous) => {
      const delta = value - previous;
      const change = delta ? `<em class="${delta < 0 ? 'loss' : ''}">${delta > 0 ? '+' : ''}${delta}</em>` : '';
      return `<p><span>${label}</span><b>${value}</b>${change}</p>`;
    };
    const rating = (label, key) => stat(label, Math.round(z[key] * 100), Math.round(a[key] * 100));
    this.el.querySelector('.ws-stat').innerHTML = stat('hp', z.hp, a.hp) + stat('km/h', z.top, a.top) +
      rating(b(X('બ્રેક', 'Brakes')), 'brake') + rating(b(X('પકડ', 'Grip')), 'grip');
    const n = Object.keys(this.draft).length, sum = this.sum(), ok = this.G.life.can(sum), c = this.car, fix = this.own && c && (c.dmg > .02 || c.dead);
    this.el.querySelector('.ws-order').innerHTML = n ? `<button class="ws-list" data-w="bill">${n} ${b(n > 1 ? X('નવા પાર્ટ્સ', 'new parts') : X('નવો પાર્ટ', 'new part'))}</button><button data-w="undo">${b(X('બધું રદ', 'Reset all'))}</button><button class="ws-go" data-w="pay" ${ok ? '' : 'disabled'}>${ok ? b(X('ચૂકવો', 'Pay')) : b(X('પૈસા ઓછા', 'Need funds'))} ${money(sum)}</button>` : `<span>${b(X('ખિસ્સામાં', 'You have'))} ${money(Math.max(0, this.G.life.availChq() + Math.max(0, this.G.save.cash)))}</span>${fix ? `<button data-w="fix">${ICON.fix}${b(X('રિપેર', 'Repair'))}</button>` : ''}<button class="ws-go" data-w="x">${b(X('થઈ ગયું', 'Done'))}</button>`;
  }
  lines() { return `<ul>${KEYS.filter(k => field(k) in this.draft).map(k => { const v = this.draft[field(k)]; return `<li><span>${this.b(this.tn.labelFor(k, v))}<small>${this.name(k, v)}</small></span><b>${money(this.price(k, v))}</b><button data-w="out:${k}" aria-label="${this.b(X('દૂર કરો', 'Remove'))}">${ICON.x}</button></li>`; }).join('')}</ul>`; }
  bill() { const b = o => this.b(o), sum = this.sum(), ok = this.G.life.can(sum); if (!Object.keys(this.draft).length) { this.ask.hidden = true; return; } this.ask.hidden = false; this.ask.innerHTML = `<div class="ws-box"><h3>${b(X('બિલ', 'The bill'))}</h3>${this.lines()}<button class="ws-go" data-w="pay" ${ok ? '' : 'disabled'}>${b(X('ચૂકવો', 'Pay'))} ${money(sum)}</button><button data-w="stay">${b(X('પાછા', 'Back'))}</button></div>`; }
  click(e) {
    const o = e.target.closest('button[data-k]'); if (o) { const s = o.closest('section')?.dataset.ang; if (s) this.angle(s); else if (this.tab === 'wheels') this.angle('wheel'); if (o.dataset.k === 'hl' || o.dataset.k === 'glow' && o.dataset.v) { if (!this.dim) { this.dim = true; this.mood(); } } else if (this.dim && /paint|fin|strp/.test(o.dataset.k)) { this.dim = false; this.mood(); } this.choose([[o.dataset.k, o.dataset.v]]); if (o.dataset.k === 'note' || o.dataset.k === 'exh') this.tn.rev(this.id, this.car); return; }
    if (e.target === this.ask) { this.ask.hidden = true; return; } const w = e.target.closest('[data-w]'); if (!w || w.disabled) return; const [a, ...r] = w.dataset.w.split(':'), v = r.join(':');
    if (a === 'x') this.quit(); else if (a === 'tab') this.show(v); else if (a === 'ang') this.angle(v); else if (a === 'lamp') { this.dim = !this.dim; this.mood(); } else if (a === 'rev') this.tn.rev(this.id, this.car);
    else if (a === 'car') { if (v === this.id) return; if (Object.keys(this.draft).length) return this.asking(); this.undo(); this.pick(v); this.show(this.tab); } else if (a === 'carbon') this.choose([['cbon', 1], ['croof', 1], ['cboot', 1], ['cmir', 1]], true);
    else if (a === 'undo') { this.undo(); this.changed(); this.refill(); } else if (a === 'pay' || a === 'payx') { if (this.pay()) { this.ask.hidden = true; if (a === 'payx') this.G.hud.close(); } } else if (a === 'bill') this.bill(); else if (a === 'out') { delete this.draft[field(v)]; this.changed(); this.refill(); this.bill(); } else if (a === 'stay') this.ask.hidden = true; else if (a === 'drop') { this.undo(); this.G.hud.close(); }
    else if (a === 'fix') { this.tn.repair(this.car); this.changed(); } else if (a === 'way') { const s = this.tn.shops().find(s => s.id === v); if (s) { this.undo(); this.G.hud.close(); this.G.phone.way(s); } }
  }
  undo() { for (const k in this.draft) delete this.draft[k]; }
  refill() { const p = this.body.querySelector('.ws-plate input'); if (p) p.value = cleanPlate(this.rec().plate); }
  typed(e) {
    const k = e.target.dataset.c; if (k) { const v = e.target.value; if (k === 'col2' && !this.rec().strp) this.draft.strp = 1; clearTimeout(this.colT); this.colT = setTimeout(() => { if (this.on) this.choose([[k, v]], true); }, 60); return; }
    if (e.target.closest('.ws-plate')) { const v = cleanPlate(e.target.value); if (e.target.value !== v) e.target.value = v; this.angle('rear'); clearTimeout(this.colT); this.colT = setTimeout(() => { if (this.on) this.choose([['plate', v]], true); }, 160); }
  }
}
