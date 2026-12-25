// Real exhausts. Short steady loops cut from recordings are pitched and cross-faded to follow the engine speed,
// with separate loops for pulling and for lifting off, plus saturation, recorded backfires, turbo spool and air brakes.
import { LOOPS, POPS } from './exhaustdata.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, bufs = {};
export const SOUNDS = Object.keys(LOOPS);
export async function loadExhaust(ctx, id) { if (!LOOPS[id]) return null; return bufs[id] ||= fetch(`engine/${id}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(() => { delete bufs[id]; return null; }); }
const SPORT = new Set(['m5', 'gt63', 'g63', 'rs6', 'p911', 'huracan', 'm3c', 'm4c', 'm2c', 'c7', 'gtr', 'r8', 'urus']);
// never burble: heavy diesels, buses, three-wheelers and EVs (sporty cars are the SPORT set; a tuned exhaust makes them louder)
const NEVER_POP = new Set(['bus', 'truck', 'rickshaw', 'tempo', 'chakdo', 'scooter', 'bullet', 'ghost', 'electric', 'ev']);
let popBuf = null, popWait = 0, popPromise = null, hiss = null, abBuf = null, abWait = 0;
const noise = ctx => { if (hiss) return hiss; const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return hiss = b; };
const satCurves = new Map();
function satCurve(k) {
  const key = Math.round(k * 100); if (satCurves.has(key)) return satCurves.get(key);
  const n = 1025, c = new Float32Array(n), a = 1 + k * 2.8, d = Math.tanh(a);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = k <= .01 ? x : (Math.tanh(a * (x + k * .14 * x * x)) / d); }
  satCurves.set(key, c); return c;
}
function loadAirbrake(ctx) {
  if (abBuf || abWait) return; abWait = 1;
  fetch('engine/airbrake.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).then(b => { abBuf = b; }).catch(() => { abWait = -1; });
}
function loadPops(ctx) { if (popBuf) return Promise.resolve(popBuf); if (popPromise) return popPromise; popWait = 1; return popPromise = fetch('engine/pops.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).then(b => { popBuf = b; return b; }).catch(() => { popWait = 0; popPromise = null; return null; }); }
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
    if (this.m.airbrake) loadAirbrake(A.ctx); if (this.poppy()) loadPops(A.ctx);
    const b = await loadExhaust(A.ctx, this.id); if (this.dead) return;
    if (!b) { this.wait = 0; this.bad = 1; return; }
    const c = A.ctx, g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    this.buf = b;
    this.pan = c.createStereoPanner(); this.pan.connect(this._dest());
    this.out = g(0, this.pan);
    this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -2; this.lim.knee.value = 3; this.lim.ratio.value = 20; this.lim.attack.value = .001; this.lim.release.value = .055; this.lim.connect(this.out);
    this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 6000; this.tone.Q.value = .45; this.tone.connect(this.lim);
    // Leave room for overlapping loops. Shape once, before the bass shelf so
    // turning up the low end doesn't flatten the rest of the recording.
    this.phone = matchMedia('(pointer: coarse)').matches;
    this.sat = c.createWaveShaper(); this.sat.oversample = '2x'; this.sat.curve = this.engineCurve();
    this.low = c.createBiquadFilter(); this.low.type = 'lowshelf'; this.low.frequency.value = 150; this.low.gain.value = 3;
    this.mid = c.createBiquadFilter(); this.mid.type = 'peaking'; this.mid.frequency.value = this.phone ? 270 : 340; this.mid.Q.value = 1.05;
    this.sat.connect(this.low); this.low.connect(this.mid); this.mid.connect(this.tone);
    this.syn?.stop(); this.syn = null; this.apply(1);
  }
  engineCurve() {
    // A little extra harmonic content on speakers that roll off below 150 Hz.
    return satCurve((this.phone ? .22 : .06) + .75 * this.m.sat);
  }
  mod(o) {
    const wasOwn = this.m.own, wasSat = this.m.sat;
    Object.assign(this.m, o);
    if (this.m.airbrake && this.A.ready) loadAirbrake(this.A.ctx);
    if (this.buf) {
      if (o.own !== undefined && o.own !== wasOwn && this.pan) { try { this.pan.disconnect(); this.pan.connect(this._dest()); } catch { /* noop */ } }
      if (o.sat !== undefined && o.sat !== wasSat && this.sat) this.sat.curve = this.engineCurve();
      if (this.poppy()) loadPops(this.A.ctx);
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
    if (Number.isFinite(p.shift)) q.shift = p.shift;
    if (!this.buf) { this.syn?.set(p); if (!this.bad) this.start(); return; }
    this.apply(0);
  }
  voice(l, w, r, now) {
    let v = this.live.get(l);
    if (!v) {
      if (w < .02) return;
      const c = this.A.ctx, s = c.createBufferSource(), g = c.createGain();
      g.gain.value = 0; s.buffer = this.buf; s.loop = true; s.loopStart = l[2]; s.loopEnd = l[2] + l[3];
      s.connect(g); g.connect(this.sat); s.start(now, l[2] + Math.random() * l[3]);
      this.live.set(l, v = { s, g, t: now });
    }
    v.s.playbackRate.setTargetAtTime(clamp(r / l[1], .32, 2.5), now, .02);
    v.g.gain.setTargetAtTime(.64 * w, now, .03);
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
  // How much overrun burble this car is allowed: sporty cars only (the SPORT list above, chosen from the exhaust data),
  // always a little on stock pipes and more with a tuned exhaust (stage / burble map 0-3).
  // Never buses, trucks, rickshaws, scooters or EVs, tuned or not.
  popLevel() {
    const m = this.m, st = Math.round(clamp(m.stage || 0, 0, 3)), bur = Math.round(clamp(m.burble ?? 0, 0, 3));
    if (NEVER_POP.has(this.id) || !SPORT.has(this.id)) return 0;
    return clamp(Math.max(1, st, bur), 0, 3);
  }
  poppy() { return this.popLevel() > 0; }
  apply() {
    const A = this.A, c = A.ctx, now = c.currentTime, q = this.p, D = this.D;
    const dt = Math.min(.1, now - this.last || .016), was = this.thr; this.last = now;
    this.thr += (q.throttle - this.thr) * (1 - Math.exp(-dt * 15));
    const t = this.thr;
    // gear shift: the gearbox reports shift ±1 on the frame it changes -> a short cut in level and brightness
    if (q.shift && !q.neutral) { if (q.shift > 0 && t > .35) this.dip = now + (this.m.quick ? .075 : .105); else if (q.shift < 0) this.dip = now + .055; }
    q.shift = 0;
    this.rpm += (q.rpm - this.rpm) * (1 - Math.exp(-dt * (q.neutral ? 24 : 18)));
    const r = D.idle + this.rpm * (D.max - D.idle), W = this._W || (this._W = new Map()); W.clear();
    const first = this.on[0][1], idle = r < first * 1.25;
    if (this.off.length && !idle) {
      const k = clamp(t * 1.25, 0, 1);
      this.blend(this.on, r, Math.sqrt(k), W);
      this.blend(this.off, r, Math.sqrt(1 - k) * .82, W);
    } else this.blend(this.on, r, 1, W);
    for (const l of this.on) this.voice(l, W.get(l) || 0, r, now);
    for (const l of this.off) this.voice(l, W.get(l) || 0, r, now);
    const sp = A._spatial(q.x, q.z), m = this.m, st = m.stage || 0, cutting = now < (this.dip || 0);
    // level: revs + load, with a short cut on every shift
    const gain = .11 * m.loud * sp.gain * (.5 + .32 * this.rpm + .44 * t) * (cutting ? .64 : 1) * (A._inCar && !m.own ? 0 : 1);
    this.out.gain.setTargetAtTime(gain, now, cutting ? .012 : .04);
    this.low.gain.setTargetAtTime(3.8 + st * 1.65 + t * 1.6 + (m.firm ? 1.5 : 0), now, .05);
    this.mid.gain.setTargetAtTime((this.phone ? 2 : 0) + st * .85 + t * .6 + (m.firm ? 2.2 : 0), now, .05);
    const cut = ((650 + 2500 * this.rpm) * (1 - .5 * t) + t * (2500 + 3600 * this.rpm)) * (.72 + .35 * Math.min(2.2, m.loud)) * (cutting ? .55 : 1);
    this.tone.frequency.setTargetAtTime(cut, now, cutting ? .015 : .045);
    this.pan.pan.setTargetAtTime(sp.pan, now, .04);
    // Intake roar under load: band rises with revs, level follows throttle squared
    if (!this.ind) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise(c); s.loop = true; f.type = 'bandpass'; f.Q.value = 1.3; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.pan); s.start(); this.ind = { s, f, g }; }
    this.ind.f.frequency.setTargetAtTime(520 + this.rpm * 2900, now, .08);
    this.ind.g.gain.setTargetAtTime(.014 * t * t * (.15 + .85 * this.rpm) * Math.sqrt(m.loud) * sp.gain * (cutting ? .35 : 1), now, .07);
    // Lift-off: unburnt fuel burning in the pipes. Irregular clusters of small soft pops for 0.5 to 1.5 s,
    // dying with the revs; stronger with a tuned exhaust. Sporty cars only.
    const bl = this.popLevel(), lift = was > .45 && q.throttle < .15 && q.rpm > .4;
    if (q.throttle > .3) this.ovr = this.popN = 0;
    if (lift && now > (this.popT || 0)) {
      this.popT = now + [2.4, 1.9, 1.6, 1.4][bl] + Math.random() * .4;
      if (bl > 0 && sp.gain > .05 && (m.own || sp.gain > .2)) {
        const hot = clamp((q.rpm - .4) / .6, 0, 1);
        this.ovr = this.ovr0 = clamp([.55, .84, 1.08, 1.3][bl] * (.78 + .38 * hot) * (.88 + Math.random() * .24), .5, 1.5);
        this.nextB = now + .06 + Math.random() * .07;
        if (Math.random() < [0, .68, .94, 1][bl] * (.55 + .45 * hot)) {
          this.popN = Math.min(4, 1 + Math.floor(Math.random() * [0, 1.7, 2.75, 4.65][bl]));
          this.nextPop = now + .08 + Math.random() * .3;
        }
      }
      if (m.turbo > 0) this.flutter(m.turbo * sp.gain, now);
    }
    if (this.ovr > 0) {
      this.ovr -= dt; const left = clamp(this.ovr / this.ovr0, 0, 1);
      for (let k = 0; k < 4 && now + .03 > this.nextB && this.ovr > 0; k++) {
        this.grain(Math.max(now, this.nextB), (.34 + Math.random() * Math.random() * .72) * (.32 + .68 * left) * [.3, .55, .72, .85][bl], sp.gain);
        // uneven, like cylinders that catch or miss: quick pairs and threes, then a breath
        this.nextB = Math.max(now, this.nextB) + (Math.random() < .62 ? .024 + Math.random() * .038 : .06 + Math.random() * .15) * (1.25 - .3 * this.rpm) * [1, .82, .74, .68][bl];
      }
    }
    if (this.popN > 0 && now > this.nextPop && now >= (this.quietUntil || 0)) {
      this.popN--; this.nextPop = now + .19 + Math.random() * .28;
      this.firePop(clamp((.45 + Math.random() * .6) * (.4 + bl * .18), .18, .95), sp.gain, now);
    }
    // Bouncing off the limiter: a single crack at times, tuned exhausts only
    if (q.cut && bl > 1 && q.rpm > .9 && now > (this.limPop || 0)) { this.limPop = now + .3 + Math.random() * .7; this.firePop(.4 + Math.random() * .5, sp.gain, now); for (let i = 0; i < 3; i++) this.grain(now + .04 + i * .045 * (.7 + Math.random() * .6), .4 + Math.random() * .4, sp.gain); }
    // Turbo spool whistle
    if (m.turbo > 0 && !this.wh) {
      const o = this.wh = c.createOscillator(); this.whg = c.createGain(); this.whg.gain.value = 0;
      o.type = 'sine'; o.connect(this.whg); this.whg.connect(this.pan); o.start();
    }
    if (this.wh) {
      const fBase = this.id === 'truck' || this.id === 'bus' ? 1400 : 2100;
      const fSpan = this.id === 'truck' || this.id === 'bus' ? 3800 : 6400;
      this.wh.frequency.setTargetAtTime(fBase + q.rpm * fSpan, now, .11);
      this.whg.gain.setTargetAtTime(.0022 * m.turbo * sp.gain * Math.pow(t * q.rpm, .85), now, .09);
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
  // One recorded backfire. power picks how big a bang, with a little change in pitch so no two are alike.
  firePop(power, sg, now = this.A.ctx.currentTime) {
    if (!this.buf || sg < .008 || now < (this.quietUntil || 0)) return;
    if (!popBuf) return loadPops(this.A.ctx);
    this.quietUntil = now + .18;
    const c = this.A.ctx, n = POPS.length; let i = clamp(Math.floor((power / 1.1 * .75 + Math.random() * .25) * n), 0, n - 1); if (i === this.lastPop) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n; this.lastPop = i;
    const [at, len] = POPS[i], s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), rate = .74 + Math.random() * .2, loud = Math.min(1.2, .75 + this.m.loud * .16) * sg, bus = this.popBus();
    s.buffer = popBuf; s.playbackRate.value = rate;
    f.type = 'lowpass'; f.frequency.value = (2300 + 3900 * power) * (.45 + .55 * Math.min(1, sg));
    // Keep the recorded attack. Fade out the baked-in tail before the street reflection.
    g.gain.setValueAtTime((.43 + power * .5) * loud, now);
    g.gain.setTargetAtTime(0, now + .035 + .02 * power, .021);
    s.connect(f); f.connect(g); g.connect(bus); s.start(now, at, Math.min(len, .17 * rate));
    s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
    const o = c.createOscillator(), h = c.createGain(), v = (.19 + .24 * power) * loud;
    o.type = this.phone ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(122 + 38 * Math.random(), now);
    o.frequency.exponentialRampToValueAtTime(58, now + .075);
    h.gain.setValueAtTime(0, now); h.gain.linearRampToValueAtTime(v, now + .004);
    h.gain.exponentialRampToValueAtTime(v * .48, now + .038);
    h.gain.exponentialRampToValueAtTime(.0002, now + .12);
    o.connect(h); h.connect(bus); o.start(now); o.stop(now + .13);
    o.onended = () => { o.disconnect(); h.disconnect(); };
    this.onPop?.(power);
  }
  // One soft burble: the body of a recorded bang, slowed down, cut short and without its sharp edge.
  grain(at, v, sg) {
    if (!popBuf) return loadPops(this.A.ctx); if (!this.buf || sg < .03) return;
    const c = this.A.ctx, n = Math.floor(POPS.length * .7); let i = Math.floor(Math.random() * n); if (i === this.lastGrain) i = (i + 1 + Math.floor(Math.random() * Math.max(1, n - 1))) % n; this.lastGrain = i;
    const [p, len] = POPS[i], s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), d = .045 + Math.random() * .055 + v * .03, a = v * .52 * Math.min(1.2, .75 + this.m.loud * .16) * sg;
    s.buffer = popBuf; s.playbackRate.value = .5 + Math.random() * .3; f.type = 'lowpass'; f.Q.value = .8; f.frequency.value = 520 + 1500 * v * Math.min(1, sg + .3);
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(a, at + .004); g.gain.setTargetAtTime(0, at + .014, d * .32);
    s.connect(f); f.connect(g); g.connect(this.popBus()); s.start(at, p, Math.min(len, d * 2)); s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
    if (v > .8 && (this.m.stage || 0) > 1.5 && Math.random() < .3) this.onPop?.(.3);
  }
  // Every bang goes through the same pipe: a warm low end, no harsh top, gentle saturation so it is loud without clipping,
  // and one short answer from the houses across the street.
  popBus() {
    if (this.pb) return this.pb[0]; const c = this.A.ctx, bq = (t, f, g, q) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.gain.value = g; if (q) b.Q.value = q; return b; };
    const a = c.createGain(), lo = bq('peaking', 118, 5, .8), md = bq('peaking', 420, 2.2, .9), hi = bq('highshelf', 4200, -6), sh = c.createWaveShaper(), out = c.createGain(), dl = c.createDelay(.3), dq = bq('lowpass', 1300, 0), dg = c.createGain();
    // A static curve avoids compressor startup attenuation on the first crack.
    sh.oversample = '2x'; sh.curve = satCurve(.19); out.gain.value = .88;
    dl.delayTime.value = .082; dg.gain.value = .12;
    a.connect(lo); lo.connect(md); md.connect(hi); hi.connect(sh); sh.connect(out); out.connect(this.pan);
    out.connect(dl); dl.connect(dq); dq.connect(dg); dg.connect(this.pan);
    this.pb = [a, lo, md, hi, sh, out, dl, dq, dg]; return a;
  }
  // The gearbox sends .78 on downshifts and 1 on full-throttle upshifts.
  crack(power = 1) {
    if (!this.buf) return; const now = this.A.ctx.currentTime, lv = this.popLevel(); if (!lv || now < (this.crT || 0)) return;
    const down = power < 1;
    if (now < (this.quietUntil || 0) || Math.random() > (down ? [0, .56, .77, .96] : [0, .45, .62, .78])[lv]) return;
    this.crT = now + 1.4; const sg = this.A._spatial(this.p.x, this.p.z).gain;
    for (let i = 0; i < lv; i++) this.grain(now + .045 + i * (.032 + Math.random() * .03), .34 + Math.random() * .34, sg);
    if (Math.random() < [0, .5, .68, .85][lv]) this.firePop(clamp(power * (.3 + lv * .16) * (.8 + Math.random() * .4), .2, .9), sg, now);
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
      for (const n of [...(this.pb || []), this.wh, this.whg, this.low, this.mid, this.sat, this.tone, this.lim, this.out, this.pan]) n?.disconnect();
    }, 360);
  }
}
// An automatic gearbox: which gear, neutral mode, rev limiter bounce, and short cut in power on each change.
const GEARS = { c7: 7, gtr: 6, r8: 7, urus: 8, ghost: 8, f1: 8, m5: 8, m3c: 7, m2c: 7, m4c: 8, x5m: 8, gt63: 9, g63: 9, rs6: 8, p911: 8, huracan: 7, m3: 6, accord: 6, explorer: 10, f150: 10 };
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

// Offline test hook (shots/studio/sound/measure.mjs); not used by the game.
export const __exTest = { loadExhaust, loadPops, SPORT, NEVER_POP };
