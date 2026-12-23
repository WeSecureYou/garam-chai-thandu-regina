// Real exhausts. Short steady loops cut from recordings are pitched and cross-faded to follow the engine speed,
// with separate loops for pulling and for lifting off, plus pops, turbo whistle and blow-off on top.
import { LOOPS } from './exhaustdata.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, bufs = {};
export const SOUNDS = Object.keys(LOOPS);
export async function loadExhaust(ctx, id) { if (!LOOPS[id]) return null; return bufs[id] ||= fetch(`engine/${id}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(() => { delete bufs[id]; return null; }); }
let hiss = null;
const noise = ctx => { if (hiss) return hiss; const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return hiss = b; };
export class Exhaust {
  constructor(A, id, synth) {
    this.A = A; this.id = id; this.D = LOOPS[id]; this.on = this.D.l.filter(l => l[0] === 'on'); this.off = this.D.l.filter(l => l[0] === 'off'); this.p = { rpm: 0, throttle: 0, x: A._listener.x, z: A._listener.z }; this.m = { loud: 1, pops: .5, turbo: 0 };
    this.live = new Map(); this.thr = 0; this.rpm = 0; this.last = 0; this.popN = 0; this.syn = synth; this.start();
  }
  async start() {
    const A = this.A; if (!A.ready || this.wait) return; this.wait = 1; const b = await loadExhaust(A.ctx, this.id); if (this.dead) return; if (!b) { this.wait = 0; this.bad = 1; return; }
    const c = A.ctx, g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }; this.buf = b; this.pan = c.createStereoPanner(); this.pan.connect(A.master.input); this.out = g(0, this.pan); this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 6000; this.tone.Q.value = .4; this.tone.connect(this.out); this.low = c.createBiquadFilter(); this.low.type = 'lowshelf'; this.low.frequency.value = 140; this.low.gain.value = 3; this.low.connect(this.tone); this.syn?.stop(); this.syn = null; this.apply(1);
  }
  mod(o) { Object.assign(this.m, o); }
  set(p) { if (this.dead) return; const q = this.p, r = p.rpm0to1 ?? p.rpm; if (Number.isFinite(r)) q.rpm = clamp(r, 0, 1.05); if (Number.isFinite(p.throttle)) q.throttle = clamp(p.throttle, 0, 1); if (Number.isFinite(p.x)) q.x = p.x; if (Number.isFinite(p.z)) q.z = p.z; if (!this.buf) { this.syn?.set(p); if (!this.bad) this.start(); return; } this.apply(0); }
  voice(l, w, r, now) { // a loop only runs while it can be heard
    let v = this.live.get(l); if (!v) { if (w < .02) return; const c = this.A.ctx, s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0; s.buffer = this.buf; s.loop = true; s.loopStart = l[2]; s.loopEnd = l[2] + l[3]; s.connect(g); g.connect(this.low); s.start(now, l[2] + Math.random() * l[3]); this.live.set(l, v = { s, g, t: now }); }
    v.s.playbackRate.setTargetAtTime(clamp(r / l[1], .3, 2.6), now, .02); v.g.gain.setTargetAtTime(w, now, .035); if (w > .02) v.t = now; else if (now - v.t > .5) { try { v.s.stop(); } catch { /* already stopped */ } v.s.disconnect(); v.g.disconnect(); this.live.delete(l); }
  }
  blend(L, r, k, W) { let i = 0; while (i < L.length - 1 && L[i + 1][1] < r) i++; const a = L[i], b = L[i + 1]; if (r <= L[0][1] || !b) { W.set(r <= L[0][1] ? L[0] : a, k); return; } const t = clamp(Math.log(r / a[1]) / Math.log(b[1] / a[1]), 0, 1); W.set(a, k * Math.cos(t * 1.5708)); W.set(b, k * Math.sin(t * 1.5708)); }
  apply() {
    const A = this.A, c = A.ctx, now = c.currentTime, q = this.p, D = this.D, dt = Math.min(.1, now - this.last || .016), was = this.thr; this.last = now; this.thr += (q.throttle - this.thr) * (1 - Math.exp(-dt * 14)); if (q.rpm < (this.want ?? 0) - .1 && this.thr > .4) this.dip = now + .13; this.want = q.rpm; this.rpm += (q.rpm - this.rpm) * (1 - Math.exp(-dt * 18)); const r = D.idle + this.rpm * (D.max - D.idle), t = this.thr, W = new Map(), first = this.on[0][1], idle = r < first * 1.25;
    if (this.off.length && !idle) { this.blend(this.on, r, Math.sqrt(clamp(t * 1.25, 0, 1)), W); this.blend(this.off, r, Math.sqrt(1 - clamp(t * 1.25, 0, 1)) * .8, W); } else this.blend(this.on, r, 1, W);
    for (const l of new Set([...W.keys(), ...this.live.keys()])) this.voice(l, W.get(l) || 0, r, now);
    const sp = A._spatial(q.x, q.z), m = this.m; this.out.gain.setTargetAtTime(.115 * m.loud * sp.gain * (.5 + .34 * q.rpm + .42 * t) * (now < (this.dip || 0) ? .6 : 1), now, .05); this.tone.frequency.setTargetAtTime((1100 + 5200 * t + 2600 * q.rpm) * (.75 + .3 * m.loud), now, .05); this.pan.pan.setTargetAtTime(sp.pan, now, .05);
    // induction: the breath of the intake under load
    if (!this.ind) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise(c); s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.pan); s.start(); this.ind = { s, f, g }; }
    this.ind.f.frequency.setTargetAtTime(600 + this.rpm * 2400, now, .08); this.ind.g.gain.setTargetAtTime(.022 * t * this.rpm * sp.gain, now, .08);
    if (was > .55 && q.throttle < .15 && q.rpm > .45 && now > (this.popT || 0)) { this.popT = now + 1.1; this.popN = Math.round((1 + q.rpm * 5) * m.pops); if (m.turbo) this.puff(.16 * m.turbo * sp.gain, 2600, .28, 'bandpass', 1.2); }
    if (this.popN > 0 && now > (this.nextPop || 0)) { this.popN--; this.nextPop = now + .045 + Math.random() * .13; this.puff((.12 + Math.random() * .3) * m.loud * sp.gain, 380 + Math.random() * 900, .035 + Math.random() * .05, 'lowpass', 1); this.onPop?.(); }
    if (m.turbo && !this.wh) { const o = this.wh = c.createOscillator(); this.whg = c.createGain(); this.whg.gain.value = 0; o.connect(this.whg); this.whg.connect(this.pan); o.start(); } if (this.wh) { this.wh.frequency.setTargetAtTime(2200 + q.rpm * 6200, now, .12); this.whg.gain.setTargetAtTime(.0055 * m.turbo * sp.gain * t * q.rpm, now, .1); }
  }
  crack() { if (this.buf) this.puff(.2 * this.m.loud * this.m.pops * this.A._spatial(this.p.x, this.p.z).gain, 900, .05, 'lowpass', 1); }
  puff(v, f, d, type, Q) { const c = this.A.ctx, now = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise(c); b.type = type; b.frequency.value = f; b.Q.value = Q; if (d > .2) b.frequency.exponentialRampToValueAtTime(f * .4, now + d); g.gain.setValueAtTime(Math.max(.0002, v), now); g.gain.exponentialRampToValueAtTime(.0002, now + d); s.connect(b); b.connect(g); g.connect(this.pan); s.start(now, Math.random() * .8, d + .02); s.onended = () => { s.disconnect(); b.disconnect(); g.disconnect(); }; }
  stop() { if (this.dead) return; this.dead = 1; this.syn?.stop(); if (!this.buf) return; const now = this.A.ctx.currentTime; this.out.gain.cancelScheduledValues(now); this.out.gain.setTargetAtTime(0, now, .06); this.whg?.gain.setTargetAtTime(0, now, .04); setTimeout(() => { for (const v of this.live.values()) { try { v.s.stop(); } catch { /* already stopped */ } v.s.disconnect(); v.g.disconnect(); } this.live.clear(); try { this.ind?.s.stop(); } catch { /* already stopped */ } for (const n of Object.values(this.ind || {})) n.disconnect(); try { this.wh?.stop(); } catch { /* already stopped */ } for (const n of [this.wh, this.whg, this.low, this.tone, this.out, this.pan]) n?.disconnect(); }, 400); }
}
// An automatic gearbox: which gear, how fast the engine turns, and the short cut in power on each change.
const GEARS = { m5: 8, gt63: 9, g63: 9, rs6: 8, p911: 8, huracan: 7 };
export class Gearbox {
  constructor(c) { const n = this.n = GEARS[c.id] || (c.spec.twoWheeler || c.id === 'rickshaw' || c.id === 'chakdo' ? 4 : 5), a = n > 6 ? .17 : .24; this.v = Array.from({ length: n }, (_, i) => a * Math.pow(1.04 / a, i / (n - 1))); this.g = 0; this.r = 0; this.cut = 0; this.quick = n > 6; }
  update(dt, speed, th, top, hb) {
    const v = Math.max(0, speed) / top, back = speed < -.5; this.cut = Math.max(0, this.cut - dt); this.shift = 0; let g = this.g; if (back) g = 0; else if (!this.cut) { const r = v / this.v[g], t = Math.max(0, th); if (g < this.n - 1 && r > .52 + .44 * t) { g++; this.shift = 1; } else if (g > 0 && v / this.v[g - 1] < .40 + .34 * t) { g--; this.shift = -1; } }
    if (g !== this.g) { this.g = g; this.cut = this.quick ? .11 : .3; } const t = Math.max(0, th), slip = Math.max(0, 1 - Math.abs(speed) / 6), want = Math.max(back ? Math.min(.6, -speed / 9) : v / this.v[g], slip * t * (hb ? .85 : .32)); this.r += ((this.cut && this.shift > 0 ? this.r : want) - this.r) * (1 - Math.exp(-dt * (this.quick ? 17 : 9))); return Math.min(1.02, this.r);
  }
  get name() { return this.g + 1; }
}
