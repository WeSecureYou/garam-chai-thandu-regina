// Real exhausts. Short steady loops cut from recordings are pitched and cross-faded to follow the engine speed,
// with separate loops for pulling and for lifting off, plus saturation, gunshot pops, turbo spool and air brakes.
import { LOOPS } from './exhaustdata.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, bufs = {};
export const SOUNDS = Object.keys(LOOPS);
export async function loadExhaust(ctx, id) { if (!LOOPS[id]) return null; return bufs[id] ||= fetch(`engine/${id}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(() => { delete bufs[id]; return null; }); }
let hiss = null, abBuf = null, abWait = 0;
const noise = ctx => { if (hiss) return hiss; const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return hiss = b; };
const satCurves = new Map();
function satCurve(k) {
  const key = Math.round(k * 10); if (satCurves.has(key)) return satCurves.get(key);
  const n = 1025, c = new Float32Array(n), a = 1 + k * 2.8, d = Math.tanh(a);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = k <= .01 ? x : (Math.tanh(a * (x + k * .14 * x * x)) / d); }
  satCurves.set(key, c); return c;
}
function loadAirbrake(ctx) {
  if (abBuf || abWait) return; abWait = 1;
  fetch('engine/airbrake.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).then(b => { abBuf = b; }).catch(() => { abWait = -1; });
}
export class Exhaust {
  constructor(A, id, synth) {
    this.A = A; this.id = id; this.D = LOOPS[id]; this.on = this.D.l.filter(l => l[0] === 'on'); this.off = this.D.l.filter(l => l[0] === 'off');
    this.p = { rpm: 0, throttle: 0, x: A._listener.x, z: A._listener.z, speed: 0, neutral: 0, cut: 0 };
    this.m = { loud: 1, pops: .45, turbo: 0, sat: 0, stage: 0, own: 0, firm: 0, airbrake: 0 };
    this.live = new Map(); this.thr = 0; this.rpm = 0; this.last = 0; this.popN = 0; this.syn = synth; this.wasSpd = 0; this.start();
  }
  _dest() { return this.m.own ? this.A.master.input : (this.A.master.ext || this.A.master.input); }
  async start() {
    const A = this.A; if (!A.ready || this.wait) return; this.wait = 1;
    if (this.m.airbrake) loadAirbrake(A.ctx);
    const b = await loadExhaust(A.ctx, this.id); if (this.dead) return;
    if (!b) { this.wait = 0; this.bad = 1; return; }
    const c = A.ctx, g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    this.buf = b;
    this.pan = c.createStereoPanner(); this.pan.connect(this._dest());
    this.out = g(0, this.pan);
    this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -2; this.lim.knee.value = 3; this.lim.ratio.value = 20; this.lim.attack.value = .001; this.lim.release.value = .055; this.lim.connect(this.out);
    this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 6000; this.tone.Q.value = .45; this.tone.connect(this.lim);
    this.sat = c.createWaveShaper(); this.sat.oversample = '2x'; this.sat.curve = satCurve(this.m.sat || 0); this.sat.connect(this.tone);
    this.mid = c.createBiquadFilter(); this.mid.type = 'peaking'; this.mid.frequency.value = 340; this.mid.Q.value = 1.05; this.mid.gain.value = 0; this.mid.connect(this.sat);
    this.low = c.createBiquadFilter(); this.low.type = 'lowshelf'; this.low.frequency.value = 115; this.low.gain.value = 2.5; this.low.connect(this.mid);
    this.syn?.stop(); this.syn = null; this.apply(1);
  }
  mod(o) {
    const wasOwn = this.m.own, wasSat = this.m.sat;
    Object.assign(this.m, o);
    if (this.m.airbrake && this.A.ready) loadAirbrake(this.A.ctx);
    if (this.buf) {
      if (o.own !== undefined && o.own !== wasOwn && this.pan) { try { this.pan.disconnect(); this.pan.connect(this._dest()); } catch { /* noop */ } }
      if (o.sat !== undefined && o.sat !== wasSat && this.sat) this.sat.curve = satCurve(this.m.sat || 0);
      this.apply(0);
    } else if (o.own !== undefined) this.syn?.mod?.({ own: o.own });
  }
  set(p) {
    if (this.dead) return;
    const q = this.p, r = p.rpm0to1 ?? p.rpm;
    if (Number.isFinite(r)) q.rpm = clamp(r, 0, 1.06);
    if (Number.isFinite(p.throttle)) q.throttle = clamp(p.throttle, 0, 1);
    if (Number.isFinite(p.x)) q.x = p.x;
    if (Number.isFinite(p.z)) q.z = p.z;
    if (Number.isFinite(p.speed)) q.speed = p.speed;
    if (p.neutral !== undefined) q.neutral = p.neutral ? 1 : 0;
    if (p.cut !== undefined) q.cut = p.cut ? 1 : 0;
    if (!this.buf) { this.syn?.set(p); if (!this.bad) this.start(); return; }
    this.apply(0);
  }
  voice(l, w, r, now) {
    let v = this.live.get(l);
    if (!v) {
      if (w < .02) return;
      const c = this.A.ctx, s = c.createBufferSource(), g = c.createGain();
      g.gain.value = 0; s.buffer = this.buf; s.loop = true; s.loopStart = l[2]; s.loopEnd = l[2] + l[3];
      s.connect(g); g.connect(this.low); s.start(now, l[2] + Math.random() * l[3]);
      this.live.set(l, v = { s, g, t: now });
    }
    v.s.playbackRate.setTargetAtTime(clamp(r / l[1], .32, 2.5), now, .02);
    v.g.gain.setTargetAtTime(w, now, .03);
    if (w > .02) v.t = now;
    else if (now - v.t > .5) { try { v.s.stop(); } catch { /* stopped */ } v.s.disconnect(); v.g.disconnect(); this.live.delete(l); }
  }
  blend(L, r, k, W) {
    let i = 0; while (i < L.length - 1 && L[i + 1][1] < r) i++;
    const a = L[i], b = L[i + 1];
    if (r <= L[0][1] || !b) { W.set(r <= L[0][1] ? L[0] : a, k); return; }
    const t = clamp(Math.log(r / a[1]) / Math.log(b[1] / a[1]), 0, 1);
    W.set(a, k * Math.cos(t * 1.5708)); W.set(b, k * Math.sin(t * 1.5708));
  }
  apply() {
    const A = this.A, c = A.ctx, now = c.currentTime, q = this.p, D = this.D;
    const dt = Math.min(.1, now - this.last || .016), was = this.thr; this.last = now;
    this.thr += (q.throttle - this.thr) * (1 - Math.exp(-dt * 15));
    if (q.rpm < (this.want ?? 0) - .1 && this.thr > .4 && !q.neutral) this.dip = now + .12;
    this.want = q.rpm;
    this.rpm += (q.rpm - this.rpm) * (1 - Math.exp(-dt * (q.neutral ? 24 : 18)));
    const r = D.idle + this.rpm * (D.max - D.idle), t = this.thr, W = new Map(), first = this.on[0][1], idle = r < first * 1.25;
    if (this.off.length && !idle) {
      const k = clamp(t * 1.25, 0, 1);
      this.blend(this.on, r, Math.sqrt(k), W);
      this.blend(this.off, r, Math.sqrt(1 - k) * .82, W);
    } else this.blend(this.on, r, 1, W);
    for (const l of new Set([...W.keys(), ...this.live.keys()])) this.voice(l, W.get(l) || 0, r, now);
    const sp = A._spatial(q.x, q.z), m = this.m, st = m.stage || 0;
    // Scale baseline conservatively so stage 3 (loud ~2.85) reaches ~2.5-3x RMS without clipping against the limiter.
    const gain = .095 * m.loud * sp.gain * (.48 + .32 * q.rpm + .44 * t) * (now < (this.dip || 0) ? .62 : 1) * (this.A._inCar && !m.own ? 0 : 1);
    this.out.gain.setTargetAtTime(gain, now, .04);
    this.low.gain.setTargetAtTime(2.5 + st * 2.6 + (m.firm ? 1.5 : 0), now, .06);
    this.mid.gain.setTargetAtTime(st * 1.8 + (m.firm ? 2.4 : 0), now, .06);
    this.tone.frequency.setTargetAtTime((1200 + 5400 * t + 2800 * q.rpm) * (.72 + .35 * Math.min(2.2, m.loud)), now, .045);
    this.pan.pan.setTargetAtTime(sp.pan, now, .04);
    // Intake roar under load
    if (!this.ind) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise(c); s.loop = true; f.type = 'bandpass'; f.Q.value = 1.3; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.pan); s.start(); this.ind = { s, f, g }; }
    this.ind.f.frequency.setTargetAtTime(580 + this.rpm * 2600, now, .08);
    this.ind.g.gain.setTargetAtTime(.02 * t * this.rpm * sp.gain * (.7 + st * .35), now, .08);
    // Lift-off overrun: gunshot pops and crackles scaled by tune stage and neutral state
    const lift = was > .36 && q.throttle < .18 && q.rpm > .30;
    if (lift && now > (this.popT || 0) && m.pops > .1) {
      const cd = q.neutral ? .26 : Math.max(.34, .95 - st * .18);
      this.popT = now + cd;
      const mult = (q.neutral ? 1.85 : 1) * (0.72 + Math.random() * 0.56);
      this.popN = Math.min(18, Math.round((1 + q.rpm * 4.5) * m.pops * mult));
      if (m.turbo > 0) this.flutter(m.turbo * sp.gain, now);
    }
    if (this.popN > 0 && now > (this.nextPop || 0)) {
      this.popN--;
      const rate = Math.max(.028, .088 - st * .014);
      this.nextPop = now + rate * (.45 + Math.random() * 1.45);
      const pw = clamp((.38 + Math.random() * .82) * (.55 + st * .28) * (.65 + q.rpm * .55), .2, 1.55);
      this.firePop(pw, sp.gain, now);
    }
    // Rev limiter bounce cracks in neutral or near redline
    if (q.cut && q.rpm > .88 && now > (this.limPop || 0) && m.pops > .1) {
      this.limPop = now + .055 + Math.random() * .05;
      this.firePop(clamp((.55 + Math.random() * .7) * (.6 + st * .25), .35, 1.45), sp.gain, now);
    }
    // Turbo spool whistle
    if (m.turbo > 0 && !this.wh) {
      const o = this.wh = c.createOscillator(); this.whg = c.createGain(); this.whg.gain.value = 0;
      o.type = 'sine'; o.connect(this.whg); this.whg.connect(this.pan); o.start();
    }
    if (this.wh) {
      const fBase = this.id === 'truck' || this.id === 'bus' ? 1400 : 2100;
      const fSpan = this.id === 'truck' || this.id === 'bus' ? 3800 : 6400;
      this.wh.frequency.setTargetAtTime(fBase + q.rpm * fSpan, now, .11);
      this.whg.gain.setTargetAtTime(.0065 * m.turbo * sp.gain * Math.pow(t * q.rpm, .85), now, .09);
    }
    // Air brake hiss on heavy diesel vehicles when coming to a stop
    if (m.airbrake) {
      const sAbs = Math.abs(q.speed || 0);
      if (this.wasSpd > 3.5 && sAbs < 1.1 && now > (this.abT || 0)) { this.abT = now + 2.8; this.airBrake(sp.gain, now); }
      this.wasSpd = Math.max(sAbs, this.wasSpd * (1 - dt * .35));
    }
  }
  flutter(v, now) {
    // Realistic turbo blow-off "stututu" pulses
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const at = now + i * (.065 + Math.random() * .022), lv = v * (.18 / (1 + i * .55));
      this.puffAt(at, lv, 2400 + Math.random() * 600 - i * 380, .09 + i * .03, 'bandpass', 1.8);
    }
  }
  airBrake(sg, now) {
    if (sg < .02) return;
    if (abBuf) {
      const c = this.A.ctx, s = c.createBufferSource(), g = c.createGain();
      s.buffer = abBuf; s.playbackRate.value = .94 + Math.random() * .14;
      g.gain.setValueAtTime(Math.min(.65, .36 * sg), now);
      s.connect(g); g.connect(this.pan); s.start(now, 0, Math.min(2.2, abBuf.duration));
      s.onended = () => { s.disconnect(); g.disconnect(); };
    } else {
      this.puffAt(now, .22 * sg, 3400, .45, 'highpass', .8);
      this.puffAt(now + .03, .16 * sg, 1900, .75, 'bandpass', .9);
    }
  }
  // Layered gunshot-like exhaust pop: supersonic crack + chest thump + canyon slap echo
  firePop(power, sg, now = this.A.ctx.currentTime) {
    if (!this.buf || sg < .008) return;
    const m = this.m, v = clamp(power * m.loud * sg * .34, .02, 1.35);
    const c = this.A.ctx;
    // 1. Sharp crack burst (short noise through fast downward bandpass sweep)
    const ns = c.createBufferSource(), bp = c.createBiquadFilter(), ws = c.createWaveShaper(), ng = c.createGain();
    ns.buffer = noise(c); bp.type = 'bandpass'; bp.Q.value = .65 + Math.random() * .7;
    const f0 = 1500 + Math.random() * 2600, dur = .014 + Math.random() * .022;
    bp.frequency.setValueAtTime(f0, now); bp.frequency.exponentialRampToValueAtTime(Math.max(320, f0 * .22), now + dur * 1.4);
    ws.curve = satCurve(.85); ng.gain.setValueAtTime(v, now); ng.gain.exponentialRampToValueAtTime(.0003, now + dur + .018);
    ns.connect(bp); bp.connect(ws); ws.connect(ng); ng.connect(this.pan);
    ns.start(now, Math.random() * .8, dur + .04); ns.onended = () => { ns.disconnect(); bp.disconnect(); ws.disconnect(); ng.disconnect(); };
    // 2. Low exhaust thump
    const o = c.createOscillator(), og = c.createGain(), td = .05 + Math.random() * .04;
    o.type = 'sine'; o.frequency.setValueAtTime(120 + Math.random() * 65, now); o.frequency.exponentialRampToValueAtTime(38 + Math.random() * 18, now + td);
    og.gain.setValueAtTime(v * .85, now); og.gain.exponentialRampToValueAtTime(.0003, now + td + .02);
    o.connect(og); og.connect(this.pan); o.start(now); o.stop(now + td + .03);
    o.onended = () => { o.disconnect(); og.disconnect(); };
    // 3. Subtle slap echo off nearby buildings
    const ec = .065 + Math.random() * .075;
    this.puffAt(now + ec, v * .22 * (.7 + Math.random() * .5), 850 + Math.random() * 650, .06 + Math.random() * .05, 'lowpass', .8);
    if (power > .9 && Math.random() < .5) this.puffAt(now + ec * 1.9, v * .11, 680 + Math.random() * 400, .08, 'lowpass', .7);
    this.onPop?.(power);
  }
  crack(power = 1) {
    if (!this.buf) return;
    const sp = this.A._spatial(this.p.x, this.p.z), st = this.m.stage || 0;
    this.firePop(clamp(power * (.55 + st * .32) * (.8 + Math.random() * .4), .25, 1.5), sp.gain);
  }
  puffAt(at, v, f, d, type, Q) {
    const c = this.A.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noise(c); b.type = type; b.frequency.value = f; b.Q.value = Q;
    if (d > .18) b.frequency.exponentialRampToValueAtTime(Math.max(120, f * .38), at + d);
    g.gain.setValueAtTime(Math.max(.0002, v), at); g.gain.exponentialRampToValueAtTime(.0002, at + d);
    s.connect(b); b.connect(g); g.connect(this.pan); s.start(at, Math.random() * .8, d + .03);
    s.onended = () => { s.disconnect(); b.disconnect(); g.disconnect(); };
  }
  stop() {
    if (this.dead) return; this.dead = 1; this.syn?.stop(); if (!this.buf) return;
    const now = this.A.ctx.currentTime;
    this.out.gain.cancelScheduledValues(now); this.out.gain.setTargetAtTime(0, now, .05);
    this.whg?.gain.setTargetAtTime(0, now, .03);
    setTimeout(() => {
      for (const v of this.live.values()) { try { v.s.stop(); } catch { /* stopped */ } v.s.disconnect(); v.g.disconnect(); }
      this.live.clear();
      try { this.ind?.s.stop(); } catch { /* stopped */ }
      for (const n of Object.values(this.ind || {})) n.disconnect();
      try { this.wh?.stop(); } catch { /* stopped */ }
      for (const n of [this.wh, this.whg, this.low, this.mid, this.sat, this.tone, this.lim, this.out, this.pan]) n?.disconnect();
    }, 360);
  }
}
// An automatic gearbox: which gear, neutral mode, rev limiter bounce, and short cut in power on each change.
const GEARS = { m5: 8, gt63: 9, g63: 9, rs6: 8, p911: 8, huracan: 7, m3: 6, accord: 6, explorer: 10, f150: 10 };
export class Gearbox {
  constructor(c) {
    const n = this.n = GEARS[c.id] || (c.spec.twoWheeler || c.id === 'rickshaw' || c.id === 'chakdo' ? 4 : 5), a = n > 6 ? .17 : .24;
    this.v = Array.from({ length: n }, (_, i) => a * Math.pow(1.04 / a, i / (n - 1)));
    this.g = 0; this.r = 0; this.cut = 0; this.quick = n > 6; this.neutral = false; this.limiter = false;
  }
  toggleNeutral() { this.neutral = !this.neutral; this.cut = 0; this.shift = 0; this.limiter = false; return this.neutral; }
  update(dt, speed, th, top, hb) {
    const v = Math.max(0, speed) / top, back = speed < -.5;
    this.cut = Math.max(0, this.cut - dt); this.shift = 0; this.limiter = false;
    const t = Math.max(0, th);
    if (this.neutral) {
      if (t > .06) {
        const want = Math.max(.08, t * 1.04);
        this.r += (want - this.r) * (1 - Math.exp(-dt * (5.2 + 3.4 * t)));
        if (this.r >= .965 && !this.cut) { this.r -= .06 + Math.random() * .035; this.cut = .052 + Math.random() * .025; this.limiter = true; }
      } else {
        this.r += (.03 - this.r) * (1 - Math.exp(-dt * 2.15));
      }
      // Keep gear matched to rolling speed so re-engaging drive is smooth
      let mg = 0; while (mg < this.n - 1 && v > this.v[mg] * .78) mg++; this.g = mg;
      return clamp(this.r, 0, 1.02);
    }
    let g = this.g;
    if (back) g = 0;
    else if (!this.cut) {
      const r = v / this.v[g];
      if (g < this.n - 1 && r > .52 + .44 * t) { g++; this.shift = 1; }
      else if (g > 0 && v / this.v[g - 1] < .40 + .34 * t) { g--; this.shift = -1; }
    }
    if (g !== this.g) { this.g = g; this.cut = this.quick ? .11 : .3; }
    const slip = Math.max(0, 1 - Math.abs(speed) / 6), want = Math.max(back ? Math.min(.6, -speed / 9) : v / this.v[g], slip * t * (hb ? .85 : .32));
    this.r += ((this.cut && this.shift > 0 ? this.r : want) - this.r) * (1 - Math.exp(-dt * (this.quick ? 17 : 9)));
    if (this.r >= .98 && t > .4 && !this.cut) { this.r -= .045; this.cut = .05; this.limiter = true; }
    return Math.min(1.02, this.r);
  }
  get name() { return this.neutral ? 'N' : this.g + 1; }
}
