import { LEAN } from './lean.js';
import { Exhaust, SOUNDS } from './exhaust.js';
// Garam Chai, Thandu Regina — fully synthesised WebAudio soundscape.
// Everything here is generated live: no samples, no network, no known tunes.
// All melodies / rhythms are original generative patterns.

export const HORN_IDS = ['rickshaw', 'car', 'truck', 'bus', 'scooter', 'police'];
export const ENGINE_IDS = ['rickshaw', 'scooter', 'bike', 'car', 'truck', 'bus'];
export const SFX_NAMES = ['nos',
  'step_snow', 'step_soft', 'thunder', 'step_floor', 'door', 'crash', 'punch', 'coin', 'chai_pour', 'slurp', 'munch', 'sizzle', 'skid', 'splash',
  'siren_start', 'siren_stop', 'phone', 'mission_pass', 'mission_fail', 'bell',
];

/* ------------------------------------------------------------------ utils */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
const semis = (base, s) => base * Math.pow(2, s / 12);

function V() {
  return { nodes: [], sources: [], end: 0, lastEnd: -1, lastSrc: null };
}
function reg(v, n) {
  v.nodes.push(n);
  return n;
}
function src(v, s, t0, t1, offset) {
  const a = Math.max(0, t0), b = Math.max(a + 0.012, t1);
  v.sources.push(s);
  if (b > v.lastEnd) { v.lastEnd = b; v.lastSrc = s; }
  if (b > v.end) v.end = b;
  if (offset != null) s.start(a, offset); else s.start(a);
  s.stop(b);
  return s;
}
function disposeVoice(v) {
  if (!v) return;
  for (const s of v.sources) { try { s.onended = null; s.stop(); } catch (_) {} }
  for (const n of v.nodes) { try { n.disconnect(); } catch (_) {} }
  v.sources.length = 0; v.nodes.length = 0;
}
function osc(ctx, type, f) {
  const o = ctx.createOscillator();
  o.type = type; o.frequency.value = f;
  return o;
}
function gn(ctx, val) {
  const g = ctx.createGain();
  g.gain.value = val;
  return g;
}
function bq(ctx, type, f, q = 0.7, gain = 0) {
  const b = ctx.createBiquadFilter();
  b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain;
  return b;
}
function noiseSrc(kit) {
  const s = kit.ctx.createBufferSource();
  s.buffer = kit.noise; s.loop = true;
  return s;
}
function perc(param, t, peak, attack, decay, floor = 0.0006) {
  param.setValueAtTime(0.0001, t);
  param.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  param.exponentialRampToValueAtTime(floor, t + attack + decay);
}
// attack -> hold(level*peak) -> release. Returns the time the tail ends.
function hold(param, t, dur, peak, attack, release, sustain = 0.85, decay = 0.1) {
  const p = Math.max(0.0002, peak), s = Math.max(0.0002, peak * sustain);
  const off = Math.max(t + dur, t + attack + 0.03);
  param.setValueAtTime(0.0001, t);
  param.exponentialRampToValueAtTime(p, t + attack);
  param.exponentialRampToValueAtTime(s, Math.min(off, t + attack + decay));
  param.setValueAtTime(s, off);
  param.exponentialRampToValueAtTime(0.0001, off + release);
  return off + release;
}

/* ----------------------------------------------------------- buffers + master */

function makeNoise(ctx, seconds = 2) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function makeBrownNoise(ctx, level = 0.6, seconds = 2) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.035 * w) / 1.035;
    d[i] = clamp(last * 3.4, -1, 1) * level;
  }
  return buf;
}

function softCurve(k = 1.4, ceiling = 0.95) {
  const n = 2049, c = new Float32Array(n), d = Math.tanh(k);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = (ceiling * Math.tanh(k * x)) / d;
  }
  return c;
}
function driveCurve(k = 3) {
  const n = 1025, c = new Float32Array(n), d = Math.tanh(k);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = Math.tanh(k * x) / d;
  }
  return c;
}

// master: input -> compressor -> limiter -> soft-clip safety shaper -> output gain
function buildMaster(ctx, outGain = 0.85) {
  const input = gn(ctx, 1);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 4;
  comp.attack.value = 0.004; comp.release.value = 0.16;
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20;
  lim.attack.value = 0.001; lim.release.value = 0.06;
  const shaper = ctx.createWaveShaper();
  shaper.curve = softCurve(1.35, 0.95); shaper.oversample = '2x';
  const out = gn(ctx, outGain);
  // Everything but speech goes through `bed`, so the whole city can step back while somebody talks.
  const bed = gn(ctx, 1), voice = gn(ctx, 1), clear = bq(ctx, 'highpass', 110, 0.7), vc = ctx.createDynamicsCompressor();
  vc.threshold.value = -20; vc.ratio.value = 3; vc.attack.value = 0.005; vc.release.value = 0.15;
  bed.connect(input); voice.connect(clear); clear.connect(vc); vc.connect(out);
  input.connect(comp); comp.connect(lim); lim.connect(shaper); shaper.connect(out);
  return { input: bed, bed, voice, comp, lim, shaper, out };
}

/* ------------------------------------------------------------- percussion */

function vDhol(kit, dest, t, stroke = 'dha', vel = 1, pitch = 1) {
  const { ctx } = kit, v = V();
  if (stroke === 'dha' || stroke === 'dhin') {
    const f0 = 57 * pitch;
    const o = reg(v, osc(ctx, 'sine', f0 * 2));
    o.frequency.setValueAtTime(f0 * 2.05, t);
    o.frequency.exponentialRampToValueAtTime(f0, t + 0.05);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.8, t + 0.3);
    const g = reg(v, gn(ctx, 0));
    perc(g.gain, t, 0.78 * vel, 0.006, stroke === 'dhin' ? 0.26 : 0.33);
    o.connect(g); g.connect(dest); src(v, o, t, t + 0.42);
    const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', stroke === 'dhin' ? 2150 : 1650, 0.9)), ng = reg(v, gn(ctx, 0));
    perc(ng.gain, t, 0.24 * vel, 0.002, 0.05);
    ns.connect(bp); bp.connect(ng); ng.connect(dest); src(v, ns, t, t + 0.075, kit.rand() * 1.5);
    const c = reg(v, osc(ctx, 'triangle', 250)), cg = reg(v, gn(ctx, 0));
    c.frequency.setValueAtTime(280, t); c.frequency.exponentialRampToValueAtTime(190, t + 0.05);
    perc(cg.gain, t, 0.15 * vel, 0.002, 0.055);
    c.connect(cg); cg.connect(dest); src(v, c, t, t + 0.08);
  } else {
    const hi = stroke === 'na' ? 1.22 : 1;
    const c = reg(v, osc(ctx, 'triangle', 430 * hi * pitch));
    c.frequency.setValueAtTime(452 * hi * pitch, t);
    c.frequency.exponentialRampToValueAtTime(352 * hi * pitch, t + 0.045);
    const cg = reg(v, gn(ctx, 0));
    perc(cg.gain, t, 0.33 * vel, 0.002, 0.065);
    c.connect(cg); cg.connect(dest); src(v, c, t, t + 0.09);
    const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 2750 * hi, 1.3)), ng = reg(v, gn(ctx, 0));
    perc(ng.gain, t, 0.27 * vel, 0.002, 0.045);
    ns.connect(bp); bp.connect(ng); ng.connect(dest); src(v, ns, t, t + 0.07, kit.rand() * 1.5);
  }
  return v;
}

function vDholak(kit, dest, t, stroke = 'dha', vel = 1, pitch = 1) {
  const { ctx } = kit, v = V();
  const body = (f0, f1, peak, dec, wob = 0.8) => {
    const o = reg(v, osc(ctx, 'sine', f0));
    o.frequency.setValueAtTime(f0 * 1.5, t);
    o.frequency.exponentialRampToValueAtTime(f0, t + 0.04);
    o.frequency.exponentialRampToValueAtTime(f0 * wob, t + dec);
    const g = reg(v, gn(ctx, 0));
    perc(g.gain, t, peak * vel, 0.005, dec);
    o.connect(g); g.connect(dest); src(v, o, t, t + dec + 0.1);
  };
  const noise = (f, q, peak, dec) => {
    const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', f, q)), ng = reg(v, gn(ctx, 0));
    perc(ng.gain, t, peak * vel, 0.002, dec);
    ns.connect(bp); bp.connect(ng); ng.connect(dest); src(v, ns, t, t + dec + 0.025, kit.rand() * 1.5);
  };
  const treble = (f, peak, dec, end = 0.88) => {
    const o = reg(v, osc(ctx, 'triangle', f));
    o.frequency.setValueAtTime(f * 1.06, t);
    o.frequency.exponentialRampToValueAtTime(f * end, t + dec * 0.8);
    const g = reg(v, gn(ctx, 0));
    perc(g.gain, t, peak * vel, 0.003, dec);
    o.connect(g); g.connect(dest); src(v, o, t, t + dec + 0.05);
  };
  if (stroke === 'dha') {
    body(122 * pitch, 0, 0.56, 0.2, 0.84);
    treble(392 * pitch, 0.2, 0.055);
    noise(1150, 0.9, 0.17, 0.035);
  } else if (stroke === 'ge') {
    body(93 * pitch, 0, 0.5, 0.21, 0.95);
    noise(520, 0.7, 0.1, 0.03);
  } else if (stroke === 'ta') {
    treble(640 * pitch, 0.24, 0.04, 0.83);
    noise(2700, 1.6, 0.23, 0.028);
  } else { // na
    treble(500 * pitch, 0.34, 0.105, 0.9);
    noise(1800, 1.3, 0.24, 0.038);
  }
  return v;
}

function tablaDayan(ctx, v, dest, t, F, vel, ring) {
  const o = reg(v, osc(ctx, 'sine', F));
  o.frequency.setValueAtTime(F * 1.015, t);
  o.frequency.exponentialRampToValueAtTime(F, t + 0.025);
  const g = reg(v, gn(ctx, 0));
  perc(g.gain, t, 0.56 * vel, 0.003, ring);
  o.connect(g); g.connect(dest); src(v, o, t, t + ring + 0.06);
  const h = reg(v, osc(ctx, 'triangle', F * 2));
  const hg = reg(v, gn(ctx, 0));
  perc(hg.gain, t, 0.19 * vel, 0.002, ring * 0.42);
  h.connect(hg); hg.connect(dest); src(v, h, t, t + ring * 0.42 + 0.06);
  const k = reg(v, osc(ctx, 'sine', F * 3.01));
  const kg = reg(v, gn(ctx, 0));
  perc(kg.gain, t, 0.08 * vel, 0.001, ring * 0.16);
  k.connect(kg); kg.connect(dest); src(v, k, t, t + ring * 0.16 + 0.05);
}
function tablaClick(ctx, v, kit, dest, t, vel, freq = 3200) {
  const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', freq, 1.2)), ng = reg(v, gn(ctx, 0));
  perc(ng.gain, t, 0.17 * vel, 0.001, 0.028);
  ns.connect(bp); bp.connect(ng); ng.connect(dest); src(v, ns, t, t + 0.05, kit.rand() * 1.5);
}
function tablaBayan(ctx, v, dest, t, B, vel, ring = 0.38) {
  const o = reg(v, osc(ctx, 'sine', B * 0.86));
  o.frequency.setValueAtTime(B * 0.84, t);
  o.frequency.exponentialRampToValueAtTime(B * 1.06, t + 0.11);
  o.frequency.exponentialRampToValueAtTime(B * 0.99, t + 0.3);
  const g = reg(v, gn(ctx, 0));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.7 * vel, t + 0.022);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022 + ring);
  o.connect(g); g.connect(dest); src(v, o, t, t + ring + 0.08);
  const h = reg(v, osc(ctx, 'triangle', B * 2));
  const hg = reg(v, gn(ctx, 0));
  perc(hg.gain, t, 0.1 * vel, 0.004, 0.09);
  h.connect(hg); hg.connect(dest); src(v, h, t, t + 0.15);
}
function tablaDry(ctx, v, kit, dest, t, vel) {
  const c = reg(v, osc(ctx, 'triangle', 740));
  const cg = reg(v, gn(ctx, 0));
  perc(cg.gain, t, 0.2 * vel, 0.001, 0.032);
  c.connect(cg); cg.connect(dest); src(v, c, t, t + 0.05);
  tablaClick(ctx, v, kit, dest, t, vel * 0.85, 2400);
}
function vTabla(kit, dest, t, bol = 'dha', vel = 1, tune = 1) {
  const { ctx } = kit, v = V(), F = 293.66 * tune, B = 98 * tune;
  switch (bol) {
    case 'dha': tablaDayan(ctx, v, dest, t, F, vel * 0.9, 0.17); tablaBayan(ctx, v, dest, t, B, vel * 0.9, 0.34); break;
    case 'dhin': tablaDayan(ctx, v, dest, t, F, vel * 0.85, 0.5); tablaBayan(ctx, v, dest, t, B, vel * 0.85, 0.42); break;
    case 'tin': tablaDayan(ctx, v, dest, t, F, vel, 0.5); break;
    case 'na': tablaDayan(ctx, v, dest, t, F, vel, 0.16); tablaClick(ctx, v, kit, dest, t, vel, 3400); break;
    case 'ge': case 'ghe': tablaBayan(ctx, v, dest, t, B, vel, 0.38); break;
    default: tablaDry(ctx, v, kit, dest, t, vel);
  }
  return v;
}

function vManjira(kit, dest, t, vel = 1, ring = 0.2, pitch = 1) {
  const { ctx } = kit, v = V();
  const p1 = reg(v, osc(ctx, 'square', 2760 * pitch)), g1 = reg(v, gn(ctx, 0));
  p1.frequency.setValueAtTime(2760 * pitch, t);
  p1.frequency.exponentialRampToValueAtTime(2840 * pitch, t + ring * 0.6);
  perc(g1.gain, t, 0.04 * vel, 0.002, ring * 0.75);
  p1.connect(g1); g1.connect(dest); src(v, p1, t, t + ring * 0.75 + 0.06);
  const p2 = reg(v, osc(ctx, 'triangle', 4310 * pitch)), g2 = reg(v, gn(ctx, 0));
  perc(g2.gain, t, 0.065 * vel, 0.002, ring);
  p2.connect(g2); g2.connect(dest); src(v, p2, t, t + ring + 0.06);
  const ns = reg(v, noiseSrc(kit)), hp = reg(v, bq(ctx, 'highpass', 5200, 0.8)), ng = reg(v, gn(ctx, 0));
  perc(ng.gain, t, 0.065 * vel, 0.001, 0.045);
  ns.connect(hp); hp.connect(ng); ng.connect(dest); src(v, ns, t, t + 0.07, kit.rand() * 1.5);
  return v;
}

function vClap(kit, dest, t, vel = 1) {
  const { ctx } = kit, v = V();
  const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 1150, 0.9)), g = reg(v, gn(ctx, 0));
  ns.connect(bp); bp.connect(g); g.connect(dest);
  const p = g.gain;
  p.setValueAtTime(0.0001, t);
  for (let i = 0; i < 3; i++) {
    const tt = t + i * 0.012;
    p.setValueAtTime(0.0001, tt);
    p.exponentialRampToValueAtTime(0.24 * vel * (0.8 + i * 0.1), tt + 0.002);
    p.exponentialRampToValueAtTime(0.03, tt + 0.011);
  }
  p.exponentialRampToValueAtTime(0.0001, t + 0.17);
  src(v, ns, t, t + 0.21, kit.rand() * 1.5);
  return v;
}

function vKick(kit, dest, t, vel = 1) {
  const { ctx } = kit, v = V();
  const o = reg(v, osc(ctx, 'sine', 150));
  o.frequency.setValueAtTime(155, t);
  o.frequency.exponentialRampToValueAtTime(46, t + 0.1);
  o.frequency.exponentialRampToValueAtTime(40, t + 0.26);
  const g = reg(v, gn(ctx, 0));
  perc(g.gain, t, 0.76 * vel, 0.003, 0.27);
  o.connect(g); g.connect(dest); src(v, o, t, t + 0.34);
  const ns = reg(v, noiseSrc(kit)), hp = reg(v, bq(ctx, 'highpass', 1500, 0.7)), ng = reg(v, gn(ctx, 0));
  perc(ng.gain, t, 0.09 * vel, 0.001, 0.02);
  ns.connect(hp); hp.connect(ng); ng.connect(dest); src(v, ns, t, t + 0.04, kit.rand() * 1.5);
  return v;
}

/* ----------------------------------------------------------- melodic voices */

function vHarmonium(kit, dest, t, freq, dur, vel = 0.09) {
  const { ctx } = kit, v = V();
  const o1 = reg(v, osc(ctx, 'sawtooth', freq)); o1.detune.value = -5;
  const o2 = reg(v, osc(ctx, 'square', freq)); o2.detune.value = 6;
  const lp = reg(v, bq(ctx, 'lowpass', clamp(freq * 6.5, 900, 2800), 1.6));
  const hp = reg(v, bq(ctx, 'highpass', Math.max(50, freq * 0.6), 0.7));
  const g = reg(v, gn(ctx, 0));
  o1.connect(lp); o2.connect(lp); lp.connect(hp); hp.connect(g); g.connect(dest);
  const end = hold(g.gain, t, dur, vel, 0.045, 0.12, 0.82, 0.12) + 0.04;
  src(v, o1, t, end); src(v, o2, t, end);
  return v;
}

function vBansuri(kit, dest, t, freq, dur, vel = 0.12) {
  const { ctx } = kit, v = V();
  const o1 = reg(v, osc(ctx, 'sine', freq));
  o1.frequency.setValueAtTime(freq * 0.955, t);
  o1.frequency.exponentialRampToValueAtTime(freq, t + 0.085);
  const o2 = reg(v, osc(ctx, 'triangle', freq * 2));
  const g2 = reg(v, gn(ctx, 0.16));
  const lfo = reg(v, osc(ctx, 'sine', 5.1));
  const lg = reg(v, gn(ctx, 5.5));
  lfo.connect(lg); lg.connect(o1.detune); lg.connect(o2.detune);
  const ns = reg(v, noiseSrc(kit));
  const bp = reg(v, bq(ctx, 'bandpass', clamp(freq * 2.1, 800, 6200), 2.0));
  const ng = reg(v, gn(ctx, 0));
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(0.75, t + 0.06);
  ng.gain.setValueAtTime(0.75, Math.max(t + 0.07, t + dur));
  ng.gain.exponentialRampToValueAtTime(0.0001, Math.max(t + 0.07, t + dur) + 0.1);
  const g = reg(v, gn(ctx, 0));
  const end = hold(g.gain, t, dur, vel, 0.075, 0.11, 0.86, 0.09) + 0.05;
  o1.connect(g); o2.connect(g2); g2.connect(g); ns.connect(bp); bp.connect(ng); ng.connect(g); g.connect(dest);
  src(v, o1, t, end); src(v, o2, t, end); src(v, lfo, t, end); src(v, ns, t, end, kit.rand() * 1.5);
  return v;
}

function vTanpura(kit, dest, t, freq, vel = 0.08, dur = 3.2) {
  const { ctx } = kit, v = V();
  const o1 = reg(v, osc(ctx, 'sawtooth', freq));
  const o2 = reg(v, osc(ctx, 'triangle', freq * 2.004)); o2.detune.value = 4;
  const lp = reg(v, bq(ctx, 'lowpass', 3000, 2.1));
  lp.frequency.setValueAtTime(Math.min(6500, freq * 16), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 3.2), t + dur);
  const g = reg(v, gn(ctx, 0));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vel, t + 0.05);
  g.gain.setTargetAtTime(0.0001, t + 0.08, dur / 5.2);
  g.gain.setValueAtTime(0.0001, t + dur);
  o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(dest);
  src(v, o1, t, t + dur + 0.02); src(v, o2, t, t + dur + 0.02);
  return v;
}

function vBass(kit, dest, t, freq, dur, vel = 0.24, cut = 620, type = 'sawtooth') {
  const { ctx } = kit, v = V();
  const o1 = reg(v, osc(ctx, type, freq)), o2 = reg(v, osc(ctx, 'square', freq * 0.5));
  const lp = reg(v, bq(ctx, 'lowpass', cut * 2.2, 4));
  lp.frequency.setValueAtTime(cut * 2.2, t);
  lp.frequency.exponentialRampToValueAtTime(cut, t + Math.min(0.25, Math.max(0.05, dur)));
  const g = reg(v, gn(ctx, 0));
  const off = t + Math.max(0.04, dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.008);
  g.gain.setValueAtTime(vel, off);
  g.gain.exponentialRampToValueAtTime(0.0001, off + 0.08);
  o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(dest);
  src(v, o1, t, off + 0.1); src(v, o2, t, off + 0.1);
  return v;
}

function vPluck(kit, dest, t, freq, dur = 0.3, vel = 0.1, type = 'triangle', cut = 2400) {
  const { ctx } = kit, v = V();
  const o = reg(v, osc(ctx, type, freq)), o2 = reg(v, osc(ctx, 'sine', freq * 2));
  const lp = reg(v, bq(ctx, 'lowpass', cut, 1.3));
  lp.frequency.setValueAtTime(cut, t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(300, cut * 0.3), t + Math.min(dur, 0.25));
  const g = reg(v, gn(ctx, 0));
  perc(g.gain, t, vel, 0.006, dur);
  const g2 = reg(v, gn(ctx, 0.18));
  o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(dest);
  src(v, o, t, t + dur + 0.09); src(v, o2, t, t + dur + 0.09);
  return v;
}

function vKeys(kit, dest, t, freq, dur = 0.9, vel = 0.08) {
  const { ctx } = kit, v = V();
  const o1 = reg(v, osc(ctx, 'sine', freq)), o2 = reg(v, osc(ctx, 'triangle', freq * 2.001));
  o2.detune.value = 4;
  const o3 = reg(v, osc(ctx, 'sine', freq * 3));
  const g2 = reg(v, gn(ctx, 0.22)), g3 = reg(v, gn(ctx, 0));
  perc(g3.gain, t, 0.14, 0.004, 0.24);
  const g = reg(v, gn(ctx, 0));
  const end = hold(g.gain, t, dur * 0.3, vel, 0.012, Math.max(0.16, dur * 0.65), 0.62, 0.18) + 0.04;
  o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g); g.connect(dest);
  src(v, o1, t, end); src(v, o2, t, end); src(v, o3, t, end);
  return v;
}

function vFolk(kit, dest, t, freq, vel = 0.09, dur = 1.1) {
  const { ctx } = kit, v = V();
  const o1 = reg(v, osc(ctx, 'triangle', freq)), o2 = reg(v, osc(ctx, 'sawtooth', freq * 1.003));
  const o3 = reg(v, osc(ctx, 'sine', freq * 2));
  const lp = reg(v, bq(ctx, 'lowpass', 2600, 1.5));
  lp.frequency.setValueAtTime(2800, t);
  lp.frequency.exponentialRampToValueAtTime(480, t + dur * 0.7);
  const g = reg(v, gn(ctx, 0));
  perc(g.gain, t, vel, 0.004, dur);
  const g2 = reg(v, gn(ctx, 0.3)), g3 = reg(v, gn(ctx, 0.25));
  o1.connect(g2); o2.connect(g3); g2.connect(lp); g3.connect(lp); o3.connect(lp); lp.connect(g); g.connect(dest);
  src(v, o1, t, t + dur + 0.08); src(v, o2, t, t + dur + 0.08); src(v, o3, t, t + dur + 0.08);
  return v;
}

function vCrackle(kit, dest, t, vel = 0.05) {
  const { ctx } = kit, v = V();
  const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 1500 + kit.rand() * 2500, 1.2)), g = reg(v, gn(ctx, 0));
  const d = 0.014 + kit.rand() * 0.03;
  perc(g.gain, t, vel, 0.001, d);
  ns.connect(bp); bp.connect(g); g.connect(dest); src(v, ns, t, t + d + 0.03, kit.rand() * 1.5);
  return v;
}

/* ------------------------------------------------------------------ horns */

const HORN_DUR = { rickshaw: 0.42, car: 0.32, truck: 1.25, bus: 0.9, scooter: 0.34, police: 0.5 };

const curveCache = new Map();
function getDriveCurve(k) {
  const key = Math.round(k * 20) / 20;
  let c = curveCache.get(key);
  if (!c) { c = driveCurve(key); curveCache.set(key, c); }
  return c;
}

// One reed / air-horn note: oscillators -> drive shaper -> bandpass -> highpass -> [lowpass] -> envelope
function hornReed(ctx, v, out, t, dur, freqs, opt = {}) {
  const {
    drive = 2.8, bp = 1400, q = 0.8, hp = 260, lp = 0, peak = 0.34, attack = 0.012, release = 0.035,
  } = opt;
  const shaper = reg(v, ctx.createWaveShaper());
  shaper.curve = getDriveCurve(drive); shaper.oversample = '2x';
  const f1 = reg(v, bq(ctx, 'bandpass', bp, q));
  const f2 = reg(v, bq(ctx, 'highpass', hp, 0.7));
  const g = reg(v, gn(ctx, 0));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.setValueAtTime(peak, Math.max(t + attack + 0.004, t + dur - release));
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  shaper.connect(f1); f1.connect(f2);
  if (lp) { const l = reg(v, bq(ctx, 'lowpass', lp, 0.7)); f2.connect(l); l.connect(g); } else f2.connect(g);
  g.connect(out);
  const end = t + dur + 0.03;
  for (const f of freqs) {
    const o = reg(v, osc(ctx, f.type || 'sawtooth', f.f));
    o.detune.value = f.det || 0;
    o.frequency.setValueAtTime(f.f * 0.965, t);
    o.frequency.exponentialRampToValueAtTime(f.f, t + Math.min(0.045, dur * 0.4));
    if (dur > 0.24) {
      o.frequency.setValueAtTime(f.f, t + dur - 0.06);
      o.frequency.exponentialRampToValueAtTime(f.f * 0.972, t + dur);
    }
    const og = reg(v, gn(ctx, f.gain == null ? 0.6 : f.gain));
    o.connect(og); og.connect(shaper); src(v, o, t, end);
  }
  return end;
}

function mergeVoice(v, w) {
  v.nodes.push(...w.nodes); v.sources.push(...w.sources);
  if (w.lastEnd > v.lastEnd) { v.lastEnd = w.lastEnd; v.lastSrc = w.lastSrc; }
  if (w.end > v.end) v.end = w.end;
  return v;
}
function hornAir(kit, v, out, t, { peak = 0.14, dur = 0.075, f = 2600, q = 0.8 } = {}) {
  const { ctx } = kit;
  const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', f, q)), g = reg(v, gn(ctx, 0));
  perc(g.gain, t, peak, 0.004, dur);
  ns.connect(bp); bp.connect(g); g.connect(out);
  src(v, ns, t, t + dur + 0.03, kit.rand() * 1.5);
}

function hornRickshaw(ctx, v, out, t, dur) {
  const d = dur || HORN_DUR.rickshaw;
  const peeps = d < 0.28 ? [[0, d * 0.88]] : [[0, d * 0.36], [d * 0.5, d * 0.36]];
  for (const [dt, len] of peeps) {
    hornReed(ctx, v, out, t + dt, Math.max(0.06, len), [
      { f: 592, type: 'sawtooth', gain: 0.68 }, { f: 598, type: 'square', gain: 0.42, det: 8 },
    ], { drive: 3.6, bp: 1500, q: 0.9, hp: 480, peak: 0.36, attack: 0.009, release: 0.028 });
  }
}
function hornScooter(ctx, v, out, t, dur) {
  const d = dur || HORN_DUR.scooter;
  const peeps = d < 0.24 ? [[0, d * 0.88]] : [[0, d * 0.3], [d * 0.47, d * 0.3]];
  for (const [dt, len] of peeps) {
    hornReed(ctx, v, out, t + dt, Math.max(0.05, len), [
      { f: 835, type: 'sawtooth', gain: 0.5 }, { f: 840, type: 'triangle', gain: 0.6, det: -5 },
    ], { drive: 2.5, bp: 2400, q: 1.25, hp: 700, peak: 0.3, attack: 0.008, release: 0.025 });
  }
}
function hornCar(ctx, v, out, t, dur) {
  const d = dur || HORN_DUR.car;
  const beeps = d < 0.62 ? [[0, d * 0.96]] : [[0, d * 0.4], [d * 0.5, d * 0.42]];
  for (const [dt, len] of beeps) {
    hornReed(ctx, v, out, t + dt, Math.max(0.08, len), [
      { f: 418, type: 'sawtooth', gain: 0.6 }, { f: 506, type: 'sawtooth', gain: 0.52, det: 6 },
      { f: 836, type: 'square', gain: 0.16 },
    ], { drive: 2.7, bp: 1150, q: 0.7, hp: 240, peak: 0.37, attack: 0.014, release: 0.04 });
  }
}
// Original multi-tone air-horn phrase: rising triad then stepping back down.
const TRUCK_PHRASE = [[0, 1], [4, 0.8], [7, 1.1], [5, 0.8], [2, 0.8], [0, 2.2]];
function hornTruck(ctx, v, out, t, dur, kit) {
  const d = dur || HORN_DUR.truck;
  const base = 293.66; // D4
  const play = (f, start, len) => hornReed(ctx, v, out, start, len, [
    { f, type: 'sawtooth', gain: 0.52 }, { f: f * 1.26, type: 'sawtooth', gain: 0.38, det: 5 },
    { f: f * 1.5, type: 'sawtooth', gain: 0.4, det: -4 },
  ], { drive: 2.25, bp: 1050, q: 0.6, hp: 180, peak: 0.32, attack: 0.014, release: 0.03 });
  if (d < 0.3) hornAir(kit, v, out, t, { peak: 0.12, dur: 0.08, f: 2800 });
  if (d < 0.45) { play(base, t, Math.max(0.1, d * 0.94)); return; }
  const sum = TRUCK_PHRASE.reduce((a, p) => a + p[1], 0);
  const usable = d * 0.9, unit = usable / sum;
  let at = t;
  for (const [s, w] of TRUCK_PHRASE) {
    const len = w * unit;
    play(semis(base, s), at, Math.max(0.07, len));
    at += len;
  }
}
function hornBus(kit, v, out, t, dur) {
  const { ctx } = kit;
  const d = dur || HORN_DUR.bus;
  const len = Math.max(0.1, d * 0.94);
  hornReed(ctx, v, out, t, len, [
    { f: 174.61, type: 'sawtooth', gain: 0.62 }, { f: 220, type: 'sawtooth', gain: 0.5, det: 5 },
    { f: 261.63, type: 'square', gain: 0.3, det: -6 },
  ], { drive: 4.0, bp: 760, q: 0.6, hp: 130, lp: 2600, peak: 0.42, attack: 0.03, release: 0.11 });
  const ns = reg(v, noiseSrc(kit)), lp = reg(v, bq(ctx, 'lowpass', 900, 0.8)), g = reg(v, gn(ctx, 0));
  perc(g.gain, t, 0.2, 0.012, 0.11);
  ns.connect(lp); lp.connect(g); g.connect(out);
  src(v, ns, t, t + 0.16, kit.rand() * 1.5);
}
function hornPolice(ctx, v, out, t, dur) {
  const d = dur || HORN_DUR.police;
  const tones = d < 0.3 ? [[698.46, 0, d * 0.92]] : [
    [698.46, 0, d / 3 * 0.86], [523.25, d / 3, d / 3 * 0.86], [698.46, d * 2 / 3, d / 3 * 0.86],
  ];
  for (const [f, dt, len] of tones) {
    hornReed(ctx, v, out, t + dt, Math.max(0.07, len), [
      { f, type: 'sawtooth', gain: 0.55 }, { f: f * 2, type: 'square', gain: 0.25, det: 5 },
    ], { drive: 3.1, bp: 1750, q: 0.95, hp: 500, peak: 0.33, attack: 0.01, release: 0.03 });
  }
}

function scheduleHorn(kit, out, t, id, dur) {
  const { ctx } = kit;
  const v = V();
  const d = typeof dur === 'number' && isFinite(dur) && dur > 0.02 ? clamp(dur, 0.05, 6) : 0;
  switch (id) {
    case 'rickshaw': hornRickshaw(ctx, v, out, t, d); break;
    case 'scooter': hornScooter(ctx, v, out, t, d); break;
    case 'truck': hornTruck(ctx, v, out, t, d, kit); break;
    case 'bus': hornBus(kit, v, out, t, d); break;
    case 'police': hornPolice(ctx, v, out, t, d); break;
    case 'car': default: hornCar(ctx, v, out, t, d); break;
  }
  return v;
}

/* -------------------------------------------------------------------- sfx */

function scheduleSfx(kit, out, t, name) {
  const { ctx } = kit, v = V();
  const noise = (type, f, q, peak, attack, dec, rate = 1) => {
    const ns = reg(v, noiseSrc(kit));
    ns.playbackRate.value = rate;
    const flt = reg(v, bq(ctx, type, f, q)), g = reg(v, gn(ctx, 0));
    perc(g.gain, t, peak, attack, dec);
    ns.connect(flt); flt.connect(g); g.connect(out);
    src(v, ns, t, t + attack + dec + 0.03, kit.rand() * 1.5);
    return flt;
  };
  const tone = (type, f0, f1, peak, attack, dec, rampTime) => {
    const o = reg(v, osc(ctx, type, f0));
    if (f1 !== f0) {
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + (rampTime || attack + dec));
    }
    const g = reg(v, gn(ctx, 0));
    perc(g.gain, t, peak, attack, dec);
    o.connect(g); g.connect(out);
    src(v, o, t, t + attack + dec + 0.03);
    return o;
  };
  switch (name) {
    case 'step_floor': {
      const ns = reg(v, noiseSrc(kit)); ns.playbackRate.value = 0.5 + kit.rand() * 0.15;
      const lp = reg(v, bq(ctx, 'lowpass', 420 + kit.rand() * 160, 0.7)), g = reg(v, gn(ctx, 0));
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      ns.connect(lp); lp.connect(g); g.connect(out); src(v, ns, t, t + 0.11, kit.rand() * 1.5);
      break;
    }
    case 'step_soft': {
      noise('lowpass', 520 + kit.rand() * 180, 0.7, 0.2, 0.004, 0.06);
      noise('bandpass', 2600, 0.6, 0.05, 0.004, 0.05);
      break;
    }
    case 'thunder': {
      noise('lowpass', 1900, 0.6, 0.5, 0.004, 0.16);
      for (let i = 0; i < 4; i++) { // the crack, then the roll coming back off the prairie
        const at = t + 0.08 + i * (0.32 + kit.rand() * 0.3), ns = reg(v, noiseSrc(kit)), lp = reg(v, bq(ctx, 'lowpass', 210 - i * 32, 0.8)), g = reg(v, gn(ctx, 0));
        ns.playbackRate.value = 0.5; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.85 / (1 + i * 0.5), at + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.3);
        ns.connect(lp); lp.connect(g); g.connect(out); src(v, ns, at, at + 1.35, kit.rand());
      }
      break;
    }
    case 'step_snow': {
      const ns = reg(v, noiseSrc(kit));
      ns.playbackRate.value = 0.85 + kit.rand() * 0.35;
      const bp = reg(v, bq(ctx, 'bandpass', 1050 + kit.rand() * 350, 0.6)), g = reg(v, gn(ctx, 0));
      const p = g.gain;
      p.setValueAtTime(0.0001, t);
      p.exponentialRampToValueAtTime(0.48, t + 0.006);
      p.exponentialRampToValueAtTime(0.11, t + 0.035);
      p.exponentialRampToValueAtTime(0.27, t + 0.056);
      p.exponentialRampToValueAtTime(0.0001, t + 0.155);
      ns.connect(bp); bp.connect(g); g.connect(out);
      src(v, ns, t, t + 0.19, kit.rand() * 1.5);
      break;
    }
    case 'door': {
      tone('sine', 98, 52, 0.5, 0.005, 0.16, 0.09);
      noise('lowpass', 720, 0.8, 0.22, 0.003, 0.055);
      noise('bandpass', 2300, 1.6, 0.12, 0.001, 0.016);
      const o = reg(v, osc(ctx, 'triangle', 330));
      const g = reg(v, gn(ctx, 0)); perc(g.gain, t, 0.1, 0.002, 0.03);
      o.connect(g); g.connect(out); src(v, o, t, t + 0.06);
      break;
    }
    case 'crash': {
      tone('sine', 105, 38, 0.52, 0.004, 0.3, 0.22);
      noise('bandpass', 760, 0.5, 0.48, 0.003, 0.3);
      noise('highpass', 3600, 0.7, 0.2, 0.002, 0.11);
      const w = V();
      // second crunch slightly later
      const ns = reg(w, noiseSrc(kit)), bp = reg(w, bq(ctx, 'bandpass', 1500, 0.8)), g = reg(w, gn(ctx, 0));
      perc(g.gain, t + 0.07, 0.22, 0.004, 0.16);
      ns.connect(bp); bp.connect(g); g.connect(out); src(w, ns, t + 0.07, t + 0.26, kit.rand() * 1.5);
      mergeVoice(v, w);
      break;
    }
    case 'punch': {
      tone('sine', 165, 55, 0.66, 0.003, 0.115, 0.07);
      noise('lowpass', 950, 0.8, 0.3, 0.002, 0.035);
      break;
    }
    case 'coin': {
      const mk = (f, at, peak, dec) => {
        const o = reg(v, osc(ctx, 'triangle', f)), g = reg(v, gn(ctx, 0));
        perc(g.gain, at, peak, 0.003, dec);
        o.connect(g); g.connect(out); src(v, o, at, at + dec + 0.05);
      };
      mk(987.77, t, 0.24, 0.1);
      mk(1318.51, t + 0.065, 0.28, 0.26);
      mk(2637.02, t + 0.065, 0.07, 0.14);
      break;
    }
    case 'chai_pour': {
      const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 520, 3.2)), g = reg(v, gn(ctx, 0));
      bp.frequency.setValueAtTime(520, t);
      bp.frequency.exponentialRampToValueAtTime(1150, t + 1.1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.36, t + 0.09);
      g.gain.setValueAtTime(0.33, t + 1.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
      ns.connect(bp); bp.connect(g); g.connect(out); src(v, ns, t, t + 1.5, kit.rand() * 1.5);
      noise('bandpass', 2500, 0.9, 0.045, 0.05, 1.25);
      const bub = (f0, f1, at, peak, dec) => {
        const o = reg(v, osc(ctx, 'sine', f0)), bg = reg(v, gn(ctx, 0));
        o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dec);
        perc(bg.gain, at, peak, 0.005, dec);
        o.connect(bg); bg.connect(out); src(v, o, at, at + dec + 0.04);
      };
      bub(280, 430, t + 0.34, 0.12, 0.055);
      bub(340, 520, t + 0.82, 0.1, 0.05);
      bub(300, 470, t + 1.12, 0.07, 0.045);
      break;
    }
    case 'munch': {
      for (let i = 0; i < 4; i++) { const w = V(), at = t + i * 0.27 + kit.rand() * 0.04, ns = reg(w, noiseSrc(kit)), bp = reg(w, bq(ctx, 'bandpass', 900 + kit.rand() * 900 - i * 120, 1.4)), g = reg(w, gn(ctx, 0)); perc(g.gain, at, i ? 0.13 : 0.24, 0.006, i ? 0.07 : 0.11); ns.connect(bp); bp.connect(g); g.connect(out); src(w, ns, at, at + 0.16, kit.rand() * 1.5); mergeVoice(v, w); }
      break;
    }
    case 'slurp': {
      const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 380, 5.5)), g = reg(v, gn(ctx, 0));
      bp.frequency.setValueAtTime(380, t);
      bp.frequency.exponentialRampToValueAtTime(1400, t + 0.42);
      bp.frequency.exponentialRampToValueAtTime(600, t + 0.72);
      const p = g.gain;
      p.setValueAtTime(0.0001, t);
      p.exponentialRampToValueAtTime(0.4, t + 0.09);
      p.exponentialRampToValueAtTime(0.14, t + 0.2);
      p.exponentialRampToValueAtTime(0.42, t + 0.36);
      p.exponentialRampToValueAtTime(0.08, t + 0.5);
      p.exponentialRampToValueAtTime(0.3, t + 0.62);
      p.exponentialRampToValueAtTime(0.0001, t + 0.8);
      ns.connect(bp); bp.connect(g); g.connect(out); src(v, ns, t, t + 0.84, kit.rand() * 1.5);
      break;
    }
    case 'sizzle': {
      const ns = reg(v, noiseSrc(kit)), hp = reg(v, bq(ctx, 'highpass', 3600, 0.8)), g = reg(v, gn(ctx, 0));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.13, t + 0.14);
      g.gain.setValueAtTime(0.12, t + 1.55);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      ns.connect(hp); hp.connect(g); g.connect(out); src(v, ns, t, t + 1.95, kit.rand() * 1.5);
      noise('bandpass', 2300, 1.6, 0.035, 0.12, 1.62);
      break;
    }
    case 'nos': {
      noise('highpass', 2600, 0.7, 0.2, 0.02, 0.5);
      noise('bandpass', 900, 1.1, 0.16, 0.03, 0.42);
      break;
    }
    case 'skid': {
      const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 1250, 2.4)), g = reg(v, gn(ctx, 0));
      bp.frequency.setValueAtTime(1300, t);
      bp.frequency.exponentialRampToValueAtTime(1000, t + 0.5);
      bp.frequency.exponentialRampToValueAtTime(880, t + 0.85);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.03);
      g.gain.setValueAtTime(0.33, t + 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.86);
      ns.connect(bp); bp.connect(g); g.connect(out); src(v, ns, t, t + 0.9, kit.rand() * 1.5);
      const o = reg(v, osc(ctx, 'triangle', 980)), og = reg(v, gn(ctx, 0));
      o.frequency.setValueAtTime(980, t);
      o.frequency.exponentialRampToValueAtTime(760, t + 0.6);
      o.frequency.exponentialRampToValueAtTime(720, t + 0.85);
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(0.085, t + 0.04);
      og.gain.setValueAtTime(0.07, t + 0.55);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.86);
      o.connect(og); og.connect(out); src(v, o, t, t + 0.9);
      break;
    }
    case 'splash': {
      const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 1700, 0.7)), g = reg(v, gn(ctx, 0));
      bp.frequency.setValueAtTime(1700, t);
      bp.frequency.exponentialRampToValueAtTime(450, t + 0.5);
      perc(g.gain, t, 0.5, 0.006, 0.55);
      ns.connect(bp); bp.connect(g); g.connect(out); src(v, ns, t, t + 0.62, kit.rand() * 1.5);
      noise('highpass', 3000, 0.7, 0.2, 0.003, 0.12);
      tone('sine', 320, 170, 0.1, 0.006, 0.12, 0.12);
      break;
    }
    case 'phone': {
      const o = reg(v, osc(ctx, 'square', 1318.5)), bp = reg(v, bq(ctx, 'bandpass', 1850, 0.8)), g = reg(v, gn(ctx, 0));
      g.gain.setValueAtTime(0.0001, t);
      for (const b0 of [0, 0.42]) {
        const tb = t + b0;
        g.gain.setValueAtTime(0.0001, tb);
        g.gain.exponentialRampToValueAtTime(0.19, tb + 0.006);
        g.gain.setValueAtTime(0.17, tb + 0.3);
        g.gain.exponentialRampToValueAtTime(0.0001, tb + 0.35);
        for (let k = 0; k < 4; k++) {
          o.frequency.setValueAtTime(1318.5, tb + k * 0.08);
          o.frequency.setValueAtTime(1046.5, tb + k * 0.08 + 0.04);
        }
      }
      o.connect(bp); bp.connect(g); g.connect(out); src(v, o, t, t + 0.8);
      break;
    }
    case 'mission_pass': {
      // Original little victory arpeggio (D major shape) + shimmer
      const notes = [[293.66, 0, 0.16], [369.99, 0.085, 0.16], [440, 0.17, 0.18], [587.33, 0.255, 0.2]];
      for (const [f, dt, dec] of notes) mergeVoice(v, vPluck(kit, out, t + dt, f, dec, 0.16, 'triangle', 3200));
      for (const f of [587.33, 880, 1174.66]) mergeVoice(v, vPluck(kit, out, t + 0.34, f, 0.62, f === 587.33 ? 0.16 : 0.1, 'triangle', 3600));
      mergeVoice(v, vManjira(kit, out, t + 0.34, 0.9, 0.45, 1.08));
      break;
    }
    case 'mission_fail': {
      // Original descending three-note "aww" with a drooping last note
      const sad = (f, dt, dur, bend) => {
        const t0 = t + dt;
        const o = reg(v, osc(ctx, 'sawtooth', f)), o2 = reg(v, osc(ctx, 'sawtooth', f * 1.003));
        const lp = reg(v, bq(ctx, 'lowpass', 900, 1.2)), g = reg(v, gn(ctx, 0));
        lp.frequency.setValueAtTime(1000, t0);
        lp.frequency.exponentialRampToValueAtTime(320, t0 + dur);
        const end = hold(g.gain, t0, dur * 0.72, 0.2, 0.025, 0.09, 0.8, 0.08);
        if (bend) {
          for (const oo of [o, o2]) {
            oo.frequency.setValueAtTime(f, t0 + dur * 0.3);
            oo.frequency.exponentialRampToValueAtTime(f * 0.94, end);
          }
        }
        o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out);
        src(v, o, t0, end + 0.03); src(v, o2, t0, end + 0.03);
      };
      sad(220, 0, 0.2, false);
      sad(196, 0.22, 0.2, false);
      sad(174.61, 0.44, 0.56, true);
      break;
    }
    case 'bell': {
      const parts = [[660, 0.3, 1.9], [1327, 0.15, 1.25], [1736, 0.11, 0.95], [2258, 0.07, 0.65], [2990, 0.045, 0.42]];
      for (const [f, peak, dec] of parts) {
        const o = reg(v, osc(ctx, 'sine', f)), g = reg(v, gn(ctx, 0));
        perc(g.gain, t, peak, 0.004, dec);
        o.connect(g); g.connect(out); src(v, o, t, t + dec + 0.1);
      }
      noise('bandpass', 3200, 1.2, 0.12, 0.001, 0.03);
      break;
    }
    default: break;
  }
  return v;
}

/* ---------------------------------------------------------------- engines */

const ENGINE_SPEC = {
  // f0 = firing frequency at idle-ish, f1 = at redline; o2 ratio & waveform; noise level
  rickshaw: { f0: 24, f1: 82, t1: 'sawtooth', t2: 'square', r2: 0.5, ftype: 'lowpass', cut: 820, q: 1.5, noise: 0.55, gain: 1.0 },
  scooter: { f0: 48, f1: 135, t1: 'sawtooth', t2: 'triangle', r2: 4.02, ftype: 'bandpass', cut: 800, q: 1.0, noise: 0.4, gain: 0.95 },
  bike: { f0: 25, f1: 94, t1: 'square', t2: 'triangle', r2: 0.5, ftype: 'lowpass', cut: 640, q: 1.6, noise: 0.5, gain: 1.0 },
  car: { f0: 40, f1: 128, t1: 'sawtooth', t2: 'triangle', r2: 2.0, ftype: 'lowpass', cut: 950, q: 1.0, noise: 0.24, gain: 0.85 },
  truck: { f0: 18, f1: 62, t1: 'sawtooth', t2: 'square', r2: 0.5, ftype: 'lowpass', cut: 700, q: 1.4, noise: 0.85, gain: 1.05 },
  bus: { f0: 15, f1: 50, t1: 'sawtooth', t2: 'square', r2: 0.5, ftype: 'lowpass', cut: 540, q: 1.25, noise: 0.72, gain: 1.05 },
};
export const ENGINE_ALIASES = {
  hatch: 'car', sedan: 'car', suv: 'car', tempo: 'car', police: 'car', plow: 'truck',
  chakdo: 'bike', citybus: 'bus', auto: 'rickshaw', rick: 'rickshaw', motorcycle: 'bike', cycle: 'bike',
};
export function normalizeEngineId(id) {
  if (ENGINE_SPEC[id]) return id;
  const a = ENGINE_ALIASES[id];
  return a && ENGINE_SPEC[a] ? a : 'car';
}

/* ------------------------------------------------------------------ radio */
// Four original generative stations. No existing melody, devotional tune or film
// song is quoted: the phrases below were written for this game and never leave
// their own pentatonic / folk scales.

const TONIC = 293.66; // D4 — common Sa for all stations
const semiF = (s, base = TONIC) => base * Math.pow(2, s / 12);

/* -- 1. Garba Raas 91.1 : dhol + dholak + claps + manjira in 6/8, harmonium, bansuri */
const GARBA_STEP = 0.19;
const GARBA_MELODY = [
  [0, 7, 3], [3, 9, 2], [5, 10, 2], [7, 7, 3], [10, 5, 2],
  [12, 4, 3], [15, 5, 2], [17, 7, 2], [19, 9, 5],
  [24, 10, 2], [26, 9, 2], [28, 7, 3], [31, 5, 2], [33, 4, 3],
  [36, 2, 2], [38, 4, 2], [40, 0, 6], [46, 2, 2],
];
const GARBA_MAP = new Map(GARBA_MELODY.map(m => [m[0], m]));
function scheduleGarba(kit, dest, t, step, emit) {
  const s = step % 12, bar = Math.floor(step / 12), b4 = bar % 4;
  if (s === 0) { emit(vDhol(kit, dest, t, 'dha', 1.0)); emit(vDholak(kit, dest, t, 'dha', 0.8)); }
  if (s === 2) { emit(vClap(kit, dest, t, 0.9)); emit(vDhol(kit, dest, t, 'ta', 0.7)); }
  if (s === 3) emit(vDhol(kit, dest, t, 'na', 0.34));
  if (s === 4) { emit(vDhol(kit, dest, t, 'dha', 0.86)); emit(vDholak(kit, dest, t, 'na', 0.6)); emit(vManjira(kit, dest, t, 0.7, 0.17, 1.04)); }
  if (s === 6) { emit(vDhol(kit, dest, t, 'dhin', 0.92)); emit(vClap(kit, dest, t, 0.95)); }
  if (s === 7) emit(vDhol(kit, dest, t, 'na', 0.36));
  if (s === 8) { emit(vDhol(kit, dest, t, 'dha', 0.88)); emit(vDholak(kit, dest, t, 'na', 0.68)); emit(vManjira(kit, dest, t, 0.58, 0.15, 1.0)); }
  if (s === 9 && bar % 2 === 1) emit(vDholak(kit, dest, t, 'ta', 0.5));
  if (s === 10) { emit(vClap(kit, dest, t, 0.85)); emit(vDhol(kit, dest, t, 'ta', 0.78)); emit(vDholak(kit, dest, t, 'dha', 0.6)); }
  if (s === 11) { emit(vDhol(kit, dest, t, 'na', 0.34)); if (b4 === 3) emit(vDholak(kit, dest, t, 'ta', 0.55)); }
  if (s === 0) {
    const freqs = b4 % 2 === 0 ? [146.83, 220, 293.66] : [146.83, 220, 329.63];
    for (const f of freqs) emit(vHarmonium(kit, dest, t, f, 2.05, 0.05));
    if (b4 === 2) emit(vHarmonium(kit, dest, t + 6 * GARBA_STEP, 349.23, 0.9, 0.042));
  }
  const m = GARBA_MAP.get(step % 48);
  if (m) emit(vBansuri(kit, dest, t, semiF(m[0]), m[1] * GARBA_STEP * 0.9, 0.105));
}

/* -- 2. Chai Lo-Fi 94.3 : tabla, tanpura, mellow keys, soft bass, crackle */
const LOFI_STEP = 0.39;
const LOFI_CHORDS = [[146.83, 220], [123.47, 185.0], [98.0, 146.83, 196.0], [110.0, 164.81, 220.0]];
const LOFI_ROOTS = [73.42, 61.74, 98.0, 110.0];
const LOFI_KEYS = [
  [0, 7, 0.65, 0.09], [2, 9, 0.45, 0.075], [3, 7, 0.45, 0.07], [5, 4, 0.7, 0.085],
  [8, 2, 0.55, 0.08], [10, 4, 0.5, 0.075], [11, 7, 0.8, 0.08], [14, 4, 0.5, 0.07],
  [16, 9, 0.6, 0.09], [18, 7, 0.5, 0.075], [19, 4, 0.55, 0.075], [21, 2, 0.75, 0.08],
  [24, 0, 0.9, 0.085], [26, 2, 0.5, 0.07], [27, 4, 0.5, 0.07], [29, 7, 0.55, 0.075], [30, 9, 0.5, 0.07],
];
const LOFI_KEYS_MAP = new Map(LOFI_KEYS.map(k => [k[0], k]));
const LOFI_BOLS_A = ['dha', 'ge', 'na', 'tin', 'ka', 'na', 'dhin', 'ge'];
const LOFI_BOLS_B = ['dha', 'ge', 'na', 'tin', 'ka', 'tin', 'dhin', 'na'];
const LOFI_VELS_A = [0.92, 0.58, 0.72, 0.82, 0.42, 0.58, 0.86, 0.5];
const LOFI_VELS_B = [0.88, 0.56, 0.7, 0.78, 0.42, 0.62, 0.8, 0.52];
function scheduleLofi(kit, dest, t, step, emit) {
  const s = step % 8, bar = Math.floor(step / 8), b4 = bar % 4, odd = bar % 2 === 1;
  emit(vTabla(kit, dest, t, (odd ? LOFI_BOLS_B : LOFI_BOLS_A)[s], (odd ? LOFI_VELS_B : LOFI_VELS_A)[s], 1.0));
  if (s === 1 || s === 5) emit(vTabla(kit, dest, t + 0.13, 'ka', 0.26, 1.0));
  if (s === 0) emit(vTanpura(kit, dest, t, 110.0, 0.085, 3.2));
  if (s === 4) emit(vTanpura(kit, dest, t, 146.83, 0.08, 3.0));
  if (s === 0) {
    for (const f of LOFI_CHORDS[b4]) emit(vHarmonium(kit, dest, t, f, 2.55, 0.046));
    const root = LOFI_ROOTS[b4];
    emit(vBass(kit, dest, t, root, 0.5, 0.15, 300, 'triangle'));
    emit(vBass(kit, dest, t + 3 * LOFI_STEP, root * 1.5, 0.24, 0.11, 260, 'triangle'));
    emit(vBass(kit, dest, t + 6 * LOFI_STEP, root, 0.38, 0.13, 280, 'triangle'));
    if (odd) emit(vManjira(kit, dest, t + 4 * LOFI_STEP, 0.24, 0.5, 0.8));
  }
  const k = LOFI_KEYS_MAP.get(step % 32);
  if (k) emit(vKeys(kit, dest, t, semiF(k[1]), k[2], k[3]));
  if (s === 2 || s === 5 || (s === 7 && bar % 2 === 0)) emit(vCrackle(kit, dest, t + 0.05, 0.03 + (s === 5 ? 0.015 : 0)));
}

/* -- 3. Prairie Bhajan Folk 98.7 : tanpura, harmonium, bansuri, folk arpeggio, soft dholak */
const FOLK_STEP = 0.44;
const FOLK_ROOTS = [130.81, 103.83, 116.54, 130.81]; // C3, Ab2, Bb2, C3 (Kafi-flavoured, original)
const FOLK_FIFTHS = [196.0, 155.56, 174.61, 196.0]; // G3, Eb3, F3, G3
const FOLK_ARP = { 0: 1, 2: 1.5, 3: 2, 4: 1.5, 5: 1, 6: 1.5, 7: 2 };
const FOLK_MELODY = [
  [0, 7, 3], [3, 8, 2], [5, 7, 2],
  [8, 5, 2], [10, 3, 3], [13, 5, 1], [14, 7, 2],
  [16, 8, 2], [18, 10, 2], [20, 8, 2], [22, 7, 2],
  [24, 5, 2], [26, 3, 2], [28, 0, 4.5],
];
const FOLK_MAP = new Map(FOLK_MELODY.map(m => [m[0], m]));
function scheduleBhajan(kit, dest, t, step, emit) {
  const s = step % 8, bar = Math.floor(step / 8), b4 = bar % 4;
  const root = FOLK_ROOTS[b4];
  if (s === 0) emit(vTanpura(kit, dest, t, 98.0, 0.085, 3.5));
  if (s === 4) emit(vTanpura(kit, dest, t, 130.81, 0.08, 3.3));
  if (s === 0) {
    for (const f of [root, FOLK_FIFTHS[b4], root * 2]) emit(vHarmonium(kit, dest, t, f, 3.0, 0.045));
    emit(vBass(kit, dest, t, root * 0.5, 1.5, 0.15, 240, 'triangle'));
    emit(vDholak(kit, dest, t, 'dha', b4 === 0 ? 0.5 : 0.44, 0.94));
    if (b4 === 0) emit(vManjira(kit, dest, t, 0.5, 0.55, 0.86));
  }
  if (s === 4) emit(vDholak(kit, dest, t, 'na', 0.42, 0.94));
  if (s === 6 && b4 % 2 === 1) emit(vDholak(kit, dest, t, 'ge', 0.34, 0.94));
  const mult = FOLK_ARP[s];
  if (mult) emit(vFolk(kit, dest, t, root * mult, s === 0 || s === 4 ? 0.08 : 0.06, 0.85));
  const m = FOLK_MAP.get(step % 32);
  if (m) emit(vBansuri(kit, dest, t, semiF(m[1], 261.63), Math.min(m[2], 6) * FOLK_STEP * 0.9, 0.108));
}

/* -- 4. Dhol Techno 105.5 : four-on-the-floor kick, dhol groove, acid-ish bass, pluck lead */
const TECHNO_STEP = 60 / 126 / 4;
const TECHNO_BASS = [[0, 0, 2], [3, 0, 2], [6, 3, 1.5], [8, 0, 1.5], [10, 7, 1.5], [11, 5, 1.5], [13, 3, 1.5], [14, 1, 2]];
const TECHNO_LEAD = [
  [0, 12, 1.5], [2, 10, 1], [3, 7, 1.5], [6, 5, 1], [7, 3, 1.5], [10, 5, 1], [11, 7, 2], [14, 10, 1.5],
  [16, 12, 1.5], [18, 15, 1], [19, 14, 1], [20, 12, 1.5], [23, 10, 1], [24, 7, 1.5], [26, 5, 1], [27, 3, 1], [28, 0, 2], [30, 2, 1.5],
];
const TECHNO_BASS_MAP = new Map(TECHNO_BASS.map(e => [e[0], e]));
const TECHNO_LEAD_MAP = new Map(TECHNO_LEAD.map(e => [e[0], e]));
function scheduleTechno(kit, dest, t, step, emit) {
  const s = step % 16, bar = Math.floor(step / 16);
  if (s % 4 === 0) emit(vKick(kit, dest, t, 1));
  if (s === 4 || s === 12) emit(vClap(kit, dest, t, 0.62));
  switch (s) {
    case 0: emit(vDhol(kit, dest, t, 'dha', 0.82)); break;
    case 2: emit(vDhol(kit, dest, t, 'ta', 0.5)); break;
    case 3: emit(vDhol(kit, dest, t, 'ta', 0.56)); break;
    case 6: emit(vDhol(kit, dest, t, 'dha', 0.72)); break;
    case 7: emit(vDhol(kit, dest, t, 'na', 0.42)); break;
    case 8: emit(vDhol(kit, dest, t, 'ta', 0.62)); break;
    case 10: emit(vDhol(kit, dest, t, 'dha', 0.78)); break;
    case 11: emit(vDhol(kit, dest, t, 'ta', 0.5)); break;
    case 13: emit(vDhol(kit, dest, t, 'na', 0.4)); break;
    case 14: emit(vDhol(kit, dest, t, 'ta', 0.56)); break;
    case 15: emit(vDhol(kit, dest, t, 'na', 0.4)); break;
    default: break;
  }
  if (bar % 2 === 1 && s === 14) emit(vDhol(kit, dest, t, 'dha', 0.5));
  if (s === 2 || s === 6 || s === 10 || s === 14) emit(vManjira(kit, dest, t, 0.62, 0.1, 1.3));
  else if (s === 5 || s === 13) emit(vManjira(kit, dest, t, 0.34, 0.06, 1.45));
  const b = TECHNO_BASS_MAP.get(s);
  if (b) emit(vBass(kit, dest, t, semiF(b[1], 73.42), b[2] * TECHNO_STEP * 0.9, 0.19, 680, 'sawtooth'));
  const l = TECHNO_LEAD_MAP.get(step % 32);
  if (l) emit(vPluck(kit, dest, t, semiF(l[1]), Math.max(0.13, l[2] * TECHNO_STEP * 0.95), 0.085, 'square', 2400));
}

const STATIONS = [
  { id: 'garba', name: 'Garba Raas 91.1', nameGu: 'ગરબા રાસ 91.1', tagline: '6/8 dhol, dholak, claps and bansuri', stepDur: GARBA_STEP, schedule: scheduleGarba, tone: { type: 'lowpass', freq: 15000, q: 0.7 } },
  { id: 'lofi', name: 'Chai Lo-Fi 94.3', nameGu: 'ચા લો-ફાઇ 94.3', tagline: 'Tabla, tanpura, mellow keys and steam', stepDur: LOFI_STEP, swing: 0.055, schedule: scheduleLofi, tone: { type: 'lowpass', freq: 2700, q: 0.9 } },
  { id: 'bhajan', name: 'Prairie Bhajan Folk 98.7', nameGu: 'પ્રેઇરી ભજન ફોક 98.7', tagline: 'Harmonium, bansuri and snow-light folk', stepDur: FOLK_STEP, schedule: scheduleBhajan, tone: { type: 'lowpass', freq: 9000, q: 0.7 } },
  { id: 'techno', name: 'Dhol Techno 105.5', nameGu: 'ઢોલ ટેકનો 105.5', tagline: 'Four-on-the-floor kick with dhol', stepDur: TECHNO_STEP, schedule: scheduleTechno, tone: { type: 'lowpass', freq: 13000, q: 0.7 } },
];
export const RADIO_STATIONS = STATIONS.map(s => Object.freeze({ id: s.id, name: s.name, nameGu: s.nameGu, tagline: s.tagline, stepDur: s.stepDur }));

/* --------------------------------------------------- adaptive score (musicState) */
// Low-key bed that plays only while the radio is off. calm / chase / win are
// three original generative loops using the same instrument kit.

const CALM_STEP = 0.5;
const CALM_MELODY = [[0, 7, 4], [5, 8, 3], [10, 7, 3], [16, 5, 4], [21, 3, 4], [26, 5, 3], [28, 0, 4.5]];
const CALM_MAP = new Map(CALM_MELODY.map(m => [m[0], m]));
function scheduleCalm(kit, dest, t, step, emit) {
  const s = step % 8, bar = Math.floor(step / 8), b4 = bar % 4;
  const root = FOLK_ROOTS[b4];
  if (s === 0) {
    emit(vTanpura(kit, dest, t, 98.0, 0.075, 3.6));
    emit(vHarmonium(kit, dest, t, root, 3.4, 0.04));
    emit(vHarmonium(kit, dest, t, FOLK_FIFTHS[b4], 3.4, 0.034));
    emit(vHarmonium(kit, dest, t, root * 2, 3.4, 0.028));
  }
  if (s === 4) emit(vTanpura(kit, dest, t, 130.81, 0.07, 3.4));
  if (s === 6 && b4 % 2 === 1) emit(vHarmonium(kit, dest, t, FOLK_ROOTS[(b4 + 1) % 4] * 2, 0.7, 0.03));
  const m = CALM_MAP.get(step % 32);
  if (m) emit(vBansuri(kit, dest, t, semiF(m[1], 261.63), Math.min(m[2], 6) * CALM_STEP * 0.9, 0.08));
}

const CHASE_STEP = 0.132;
const CHASE_BASS = [0, null, 0, null, 3, null, 0, null, 7, null, 5, null, 3, null, 1, null];
const CHASE_LEAD = new Map([[0, 12], [3, 13], [6, 12], [10, 10], [12, 12], [16, 12], [19, 13], [22, 15], [24, 14], [27, 13], [30, 12]]);
function scheduleChase(kit, dest, t, step, emit) {
  const s = step % 16;
  if (s % 4 === 0) { emit(vKick(kit, dest, t, 0.85)); emit(vDhol(kit, dest, t, 'dha', 0.8)); }
  if (s % 4 === 2) { emit(vDhol(kit, dest, t, 'ta', 0.55)); emit(vManjira(kit, dest, t, 0.4, 0.08, 1.25)); }
  if (s === 3 || s === 7 || s === 11 || s === 15) emit(vDhol(kit, dest, t, 'na', 0.34));
  if (s === 5 || s === 13) emit(vDholak(kit, dest, t, 'na', 0.55));
  const r = CHASE_BASS[s];
  if (r != null) emit(vBass(kit, dest, t, semiF(r, 73.42), 0.15, 0.2, 720, 'sawtooth'));
  const l = CHASE_LEAD.get(step % 32);
  if (l != null) emit(vPluck(kit, dest, t, semiF(l), 0.2, 0.075, 'sawtooth', 2000));
}

const WIN_STEP = 0.15;
const WIN_MELODY = [[0, 12, 2], [2, 14, 2], [4, 12, 2], [6, 16, 3], [9, 14, 2], [11, 12, 1], [12, 9, 2], [14, 10, 2], [16, 12, 3], [19, 9, 2], [21, 7, 2]];
const WIN_MAP = new Map(WIN_MELODY.map(m => [m[0], m]));
function scheduleWin(kit, dest, t, step, emit) {
  const s = step % 12, bar = Math.floor(step / 12), b4 = bar % 4;
  if (s === 0) { emit(vDhol(kit, dest, t, 'dha', 1)); emit(vDholak(kit, dest, t, 'dha', 0.8)); }
  if (s === 2) { emit(vClap(kit, dest, t, 0.9)); emit(vDhol(kit, dest, t, 'ta', 0.72)); }
  if (s === 3) emit(vDhol(kit, dest, t, 'na', 0.36));
  if (s === 4) { emit(vDhol(kit, dest, t, 'dha', 0.9)); emit(vDholak(kit, dest, t, 'na', 0.62)); emit(vManjira(kit, dest, t, 0.75, 0.17, 1.04)); }
  if (s === 6) { emit(vClap(kit, dest, t, 0.92)); emit(vDhol(kit, dest, t, 'dhin', 0.95)); }
  if (s === 8) { emit(vDhol(kit, dest, t, 'dha', 0.9)); emit(vDholak(kit, dest, t, 'na', 0.66)); emit(vManjira(kit, dest, t, 0.62, 0.15, 1.0)); }
  if (s === 9) emit(vDhol(kit, dest, t, 'na', 0.36));
  if (s === 10) { emit(vClap(kit, dest, t, 0.86)); emit(vDhol(kit, dest, t, 'ta', 0.8)); emit(vDholak(kit, dest, t, 'dha', 0.6)); }
  if (s === 11) emit(vManjira(kit, dest, t, 0.55, 0.15, 1.1));
  if (s === 0) {
    const chord = b4 % 2 === 0 ? [146.83, 220, 293.66, 369.99] : [146.83, 220, 329.63, 440];
    for (const f of chord) emit(vHarmonium(kit, dest, t, f, 1.65, 0.048));
  }
  const m = WIN_MAP.get(step % 24);
  if (m) emit(vBansuri(kit, dest, t, semiF(m[0]), m[1] * WIN_STEP * 0.9, 0.11));
}

const SCORE_SPECS = {
  calm: { stepDur: CALM_STEP, level: 0.62, schedule: scheduleCalm },
  chase: { stepDur: CHASE_STEP, level: 0.64, schedule: scheduleChase },
  win: { stepDur: WIN_STEP, level: 0.68, schedule: scheduleWin },
};

/* ---------------------------------------------------------------- GameAudio */

// voice colours the player can choose in Settings
const TONE = { warm: [['lowshelf', 260, 5], ['highshelf', 3400, -4]], bright: [['lowshelf', 220, -4], ['peaking', 2900, 4, .9], ['highshelf', 5200, 4]], radio: [['highpass', 420, 0, .9], ['lowpass', 2900, 0, .9], ['peaking', 1500, 6, 1.1]] };
// makes a recording longer (k > 1) or shorter without changing its pitch, by overlapping matching slices
function stretch(ctx, b, k) {
  if (Math.abs(k - 1) < .015) return b; const x = b.getChannelData(0), sr = b.sampleRate, F = Math.round(sr * .03), H = F >> 1, R = Math.round(sr * .009), n = Math.floor(x.length * k), o = ctx.createBuffer(1, Math.max(F, n), sr), y = o.getChannelData(0); let prev = 0;
  for (let t = 0; t + F < n; t += H) { let p = Math.round(t / k); if (t) { const want = prev + H; let bs = -1e9, bp = p; for (let q = Math.max(0, p - R); q <= p + R && q + F < x.length; q += 6) { let c = 0, e = 1e-6; for (let i = 0; i < H; i += 9) { c += x[want + i] * x[q + i]; e += x[q + i] * x[q + i]; } c /= Math.sqrt(e); if (c > bs) { bs = c; bp = q; } } p = bp; } if (p + F >= x.length) break; prev = p; for (let i = 0; i < F; i++) y[t + i] += x[p + i] * (.5 - .5 * Math.cos(6.283185 * i / F)); } return o;
}
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.masterLevel = 0.85;
    this._unlocked = false;
    this._failed = false;
    this._listener = { x: 0, z: 0, yaw: 0 };
    this._engines = new Set();
    this._voices = new Set();
    this._amb = { wind: 0, traffic: 0, snow: 0, rain: 0, indoor: 0 };
    this._ambNodes = null;
    this._musicState = null;
    this._wantScore = false;
    this._scoreLoop = null;
    this._scoreToken = 0;
    this._radioIndex = -1;
    this._wantRadio = -1;
    this._radioLoop = null;
    this._radioToken = 0;
    this._siren = null;
    this._speechUtter = null;
    this._speechWait = null;
    this._kit = { ctx: null, noise: null, rand: Math.random };
    const self = this;
    this.radio = {
      next() { return self._radioNext(); },
      off() { self._radioOff(); },
      play(i) { self._radioIndex = self._wantRadio = i; if (self.ready) { self._pauseScore(); self._radioPlay(i); } },
      get index() { return self._radioLoop || self._wantRadio >= 0 ? self._radioIndex : -1; },
      get name() { return self._radioIndex >= 0 ? STATIONS[self._radioIndex].name : ''; },
      get nameGu() { return self._radioIndex >= 0 ? STATIONS[self._radioIndex].nameGu : ''; },
      get station() { return self._radioIndex >= 0 ? RADIO_STATIONS[self._radioIndex] : null; },
      get on() { return !!self._radioLoop; },
    };
  }

  get unlocked() { return !!(this._unlocked && this.ctx && this.ctx.state === 'running'); }
  get ready() { return !!(this.ctx && this.master); }
  get musicStateName() { return this._musicState || ''; }

  /* ---------------------------------------------------------------- lifecycle */

  async unlock() {
    try {
      if (!this.ctx) {
        const g = typeof globalThis !== 'undefined' ? globalThis : {};
        const AC = g.AudioContext || g.webkitAudioContext;
        if (!AC) { this._failed = true; return false; }
        const ctx = new AC({ latencyHint: 'interactive' });
        try {
          this.master = buildMaster(ctx, this.masterLevel);
          this.master.out.connect(ctx.destination);
          this._noise = makeNoise(ctx);
          this._brown = makeBrownNoise(ctx, 0.7);
          this._engineNoise = {};
          this._kit = { ctx, noise: this._noise, rand: Math.random };
          this.ctx = ctx;
          this._buildAmbience();
          this._radioBus = gn(ctx, 0); this._radioTone = bq(ctx, 'lowpass', 16000, 0.7);
          this._radioVol = gn(ctx, this.radioLevel ?? 0.8); this._scoreVol = gn(ctx, this.scoreLevel ?? 0.7); this._radioBus.connect(this._radioTone); this._radioTone.connect(this._radioVol); this._radioVol.connect(this.master.input);
          this._scoreBus = gn(ctx, 0); this._scoreBus.connect(this._scoreVol); this._scoreVol.connect(this.master.input);
          this._unlocked = true;
        } catch (err) {
          try { ctx.close(); } catch (_) {}
          this.ctx = null; this.master = null; this._unlocked = false; this._failed = true;
          return false;
        }
        for (const h of this._engines) { if (h instanceof Exhaust) { h.start(); continue; } this._startEngine(h); this._applyEngine(h); }
        if (this._wantRadio >= 0) this._radioPlay(this._wantRadio);
        else if (this._wantScore && this._musicState) this._startScore();
      }
      const ctx = this.ctx;
      if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
        try { await ctx.resume(); } catch (_) {}
      }
      return !!(this.ctx && this.master);
    } catch (err) {
      this._failed = true;
      return false;
    }
  }

  setMaster(v) {
    const n = typeof v === 'number' && isFinite(v) ? clamp(v, 0, 1) : 0.85;
    this.masterLevel = n;
    if (!this.ready) return;
    try {
      const now = this.ctx.currentTime;
      this.master.out.gain.cancelScheduledValues(now);
      this.master.out.gain.setTargetAtTime(n, now, 0.025);
    } catch (_) {}
  }

  setLevels(radio, score) { this.radioLevel = radio; this.scoreLevel = score; if (!this.ready) return; const t = this.ctx.currentTime; this._radioVol.gain.setTargetAtTime(radio, t, 0.03); this._scoreVol.gain.setTargetAtTime(this._ducked ? 0 : score, t, 0.03); }
  // ----- speech: recorded clips on their own bus
  static key(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
  async loadVoices(url = '/voice/') { this._vurl = url; try { const r = await fetch(url + 'index.json'); if (r.ok) this._clips = await r.json(); } catch { /* subtitles still work */ } }
  clipTime(text) { return (this._clips?.[GameAudio.key(text)] || 0) / 10; }
  _clip(text) {
    const k = GameAudio.key(text), C = this._buf ||= new Map(); if (!this._clips?.[k] || !this.ready) return null;
    let p = C.get(k); if (p) { C.delete(k); C.set(k, p); return p; }
    p = fetch(`${this._vurl}${k}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)).catch(() => { C.delete(k); return null; });
    C.set(k, p); if (C.size > (LEAN ? 14 : 48)) C.delete(C.keys().next().value); return p;
  }
  preload(list) { for (const t of list) if (t) this._clip(t); }
  // Plays the recording of a line. Returns its length in seconds, or 0 when there is none.
  say(text, { rate = 1, volume = 1, speed = 1, pitch = 1, tone = 'natural' } = {}) {
    this.hush(); const p = this._clip(text); if (!p) return 0; speed *= rate; rate *= pitch; const id = this._sayId, len = this.clipTime(text) / speed; this._sayEnd = performance.now() + len * 1000 + 600;
    p.then(b => { if (!b || id !== this._sayId || !this.ready) { if (id === this._sayId) this._sayEnd = 0; return; } b = stretch(this.ctx, b, rate / speed); const s = this.ctx.createBufferSource(), g = gn(this.ctx, volume * 1.25); s.buffer = b; s.playbackRate.value = rate; let out = s; for (const [type, f, v, q] of TONE[tone] || []) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = v; if (q) n.Q.value = q; out.connect(n); out = n; } out.connect(g); g.connect(this.master.voice); s.start(); this._sayEnd = performance.now() + b.duration / rate * 1000 + 150; this._saySrc = s; s.onended = () => { g.disconnect(); if (this._saySrc === s) { this._saySrc = null; this._sayEnd = 0; } }; });
    return len;
  }
  get speaking() { return performance.now() < (this._sayEnd || 0) || !!this._speechUtter; }
  // 1 = the city at full level, 0 = silent
  bed(level) { if (!this.ready || this._bed === level) return; const down = level < (this._bed ?? 1); this._bed = level; this.master.bed.gain.setTargetAtTime(level, this.ctx.currentTime, down ? 0.06 : 0.45); }
  duck(on) { this._ducked = on; this.setLevels(this.radioLevel ?? 0.8, this.scoreLevel ?? 0.7); }

  setListener(x, z, yaw = 0) {
    const l = this._listener;
    if (typeof x === 'number' && isFinite(x)) l.x = x;
    if (typeof z === 'number' && isFinite(z)) l.z = z;
    if (typeof yaw === 'number' && isFinite(yaw)) l.yaw = yaw;
    if (this.ready && this._engines.size) {
      for (const h of this._engines) if (h instanceof Exhaust) { if (h.buf) h.apply(); } else if (h._nodes) this._applyEngine(h);
    }
  }

  /* ------------------------------------------------------------ positioning */

  // 2D pan + distance falloff from the listener. Listener yaw follows Three.js:
  // yaw 0 looks down -Z, right is +X; forward = (-sin yaw, -cos yaw).
  _spatial(x, z) {
    const l = this._listener;
    const px = typeof x === 'number' && isFinite(x) ? x : l.x;
    const pz = typeof z === 'number' && isFinite(z) ? z : l.z;
    const dx = px - l.x, dz = pz - l.z;
    const d = Math.hypot(dx, dz);
    const fall = d < 1e-3 ? 1 : 1 / (1 + Math.pow(d / 9, 1.35));
    const fade = d > 160 ? 0 : d > 120 ? (160 - d) / 40 : 1;
    const rx = Math.cos(l.yaw), rz = -Math.sin(l.yaw);
    const pan = d < 0.05 ? 0 : clamp((dx * rx + dz * rz) / Math.max(2.2, d * 0.8), -0.9, 0.9);
    return { gain: fall * fade, pan, dist: d };
  }

  // Arm a one-shot voice: it is stopped at its scheduled end, disconnected when
  // its last source ends, and has a timer fallback in case onended never fires.
  _armVoice(v) {
    const ctx = this.ctx;
    let done = false, fb = null;
    const entry = { voice: v, cleanup: null };
    const cleanup = () => {
      if (done) return;
      done = true;
      if (fb != null) clearTimeout(fb);
      this._voices.delete(entry);
      disposeVoice(v);
    };
    entry.cleanup = cleanup;
    const remaining = Math.max(0.05, (v.end || 0) - (ctx ? ctx.currentTime : 0));
    fb = setTimeout(cleanup, remaining * 1000 + 300);
    this._voices.add(entry);
    if (v.lastSrc) { try { v.lastSrc.onended = cleanup; } catch (_) {} }
  }

  /* -------------------------------------------------------------------- horns */

  horn(id, opts = {}, dur) {
    if (!this.ready) return;
    try {
      const hid = HORN_IDS.includes(id) ? id : 'car';
      const o = opts && typeof opts === 'object' ? opts : {};
      const sp = this._spatial(o.x, o.z);
      if (sp.gain < 0.0005) return;
      const ctx = this.ctx, now = ctx.currentTime + 0.006;
      const bus = gn(ctx, sp.gain), pan = ctx.createStereoPanner();
      pan.pan.value = sp.pan;
      bus.connect(pan); pan.connect(this.master.input);
      const voice = scheduleHorn(this._kit, bus, now, hid, dur);
      voice.nodes.push(bus, pan);
      this._armVoice(voice);
    } catch (_) {}
  }

  /* ---------------------------------------------------------------------- sfx */

  sfx(name, opts = {}) {
    if (!this.ready || typeof name !== 'string') return;
    try {
      const o = opts && typeof opts === 'object' ? opts : {};
      if (name === 'siren_start' || name === 'siren_on' || (name === 'siren' && o.on !== false)) { this._sirenStart(o.x, o.z); return; }
      if (name === 'siren_stop' || name === 'siren_off' || (name === 'siren' && o.on === false)) { this._sirenStop(); return; }
      if (!SFX_NAMES.includes(name)) return;
      const sp = this._spatial(o.x, o.z);
      if (sp.gain < 0.0005) return;
      const ctx = this.ctx, now = ctx.currentTime + 0.006;
      const bus = gn(ctx, sp.gain), pan = ctx.createStereoPanner();
      pan.pan.value = sp.pan;
      bus.connect(pan); pan.connect(this.master.input);
      const voice = scheduleSfx(this._kit, bus, now, name);
      voice.nodes.push(bus, pan);
      if (voice.sources.length) this._armVoice(voice);
      else { bus.disconnect(); pan.disconnect(); }
    } catch (_) {}
  }

  _sirenStart(x, z) {
    if (!this.ready) return;
    try {
      const ctx = this.ctx, now = ctx.currentTime, sp = this._spatial(x, z);
      const target = Math.max(0.0002, sp.gain * 0.2);
      if (this._siren) {
        const s = this._siren;
        s.base = target;
        s.pan.pan.setTargetAtTime(sp.pan, now, 0.04);
        s.g.gain.setTargetAtTime(target, now, 0.06);
        return;
      }
      const o = osc(ctx, 'sawtooth', 760), lfo = osc(ctx, 'triangle', 0.75);
      const depth = gn(ctx, 170);
      lfo.connect(depth); depth.connect(o.frequency);
      const shaper = ctx.createWaveShaper();
      shaper.curve = getDriveCurve(2.0); shaper.oversample = '2x';
      const bp = bq(ctx, 'bandpass', 1150, 0.85), g = gn(ctx, 0), pan = ctx.createStereoPanner();
      pan.pan.value = sp.pan;
      o.connect(shaper); shaper.connect(bp); bp.connect(g); g.connect(pan); pan.connect(this.master.input);
      o.start(now); lfo.start(now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(target, now + 0.3);
      this._siren = { o, lfo, depth, shaper, bp, g, pan, nodes: [o, lfo, depth, shaper, bp, g, pan] };
    } catch (_) {}
  }

  _sirenStop() {
    const s = this._siren;
    if (!s || !this.ready) { this._siren = null; return; }
    this._siren = null;
    try {
      const now = this.ctx.currentTime, end = now + 0.36;
      s.g.gain.cancelScheduledValues(now);
      s.g.gain.setTargetAtTime(0.0001, now, 0.07);
      for (const so of [s.o, s.lfo]) { try { so.stop(end); } catch (_) {} }
      const v = { nodes: s.nodes, sources: [s.o, s.lfo], end, lastEnd: end, lastSrc: s.o };
      this._armVoice(v);
    } catch (_) {}
  }

  /* ------------------------------------------------------------------ engines */

  engine(id) {
    if (SOUNDS.includes(id)) { const e = new Exhaust(this, id, this.engine('car')); this._engines.add(e); const stop = e.stop.bind(e); e.stop = () => { this._engines.delete(e); stop(); }; return e; }
    const key = normalizeEngineId(id);
    const spec = ENGINE_SPEC[key];
    const self = this;
    const h = {
      id: key,
      _spec: spec,
      _p: { rpm: 0.12, throttle: 0, x: this._listener.x, z: this._listener.z },
      _nodes: null,
      _stopped: false,
      mod(o) { h._mod = { ...h._mod, ...o }; },
      crack() {},
      set(p) {
        if (h._stopped) return;
        p = p && typeof p === 'object' ? p : {};
        const q = h._p;
        const rpm = p.rpm0to1 != null ? p.rpm0to1 : p.rpm;
        if (typeof rpm === 'number' && isFinite(rpm)) q.rpm = clamp(rpm, 0, 1);
        if (typeof p.throttle === 'number' && isFinite(p.throttle)) q.throttle = clamp(p.throttle, 0, 1);
        if (typeof p.x === 'number' && isFinite(p.x)) q.x = p.x;
        if (typeof p.z === 'number' && isFinite(p.z)) q.z = p.z;
        if (self.ready) {
          if (!h._nodes) self._startEngine(h);
          if (h._nodes) self._applyEngine(h);
        }
      },
      stop() {
        if (h._stopped) return;
        h._stopped = true;
        self._engines.delete(h);
        if (h._nodes) self._stopEngine(h);
      },
    };
    this._engines.add(h);
    if (this.ready) { this._startEngine(h); this._applyEngine(h); }
    return h;
  }

  // 6 nodes per engine: 2 oscillators + looping noise -> filter -> gain -> panner
  _startEngine(h) {
    if (h._nodes || h._stopped || !this.ready) return;
    try {
      const ctx = this.ctx, spec = h._spec;
      let nb = this._engineNoise[h.id];
      if (!nb) { nb = makeBrownNoise(ctx, spec.noise, 1.5); this._engineNoise[h.id] = nb; }
      const o1 = osc(ctx, spec.t1, spec.f0), o2 = osc(ctx, spec.t2, spec.f0 * spec.r2);
      const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true;
      const flt = bq(ctx, spec.ftype, spec.cut, spec.q);
      const g = gn(ctx, 0), p = ctx.createStereoPanner();
      o1.connect(flt); o2.connect(flt); ns.connect(flt); flt.connect(g); g.connect(p); p.connect(this.master.input);
      const now = ctx.currentTime;
      o1.start(now); o2.start(now); ns.start(now, Math.random() * 1.0);
      h._nodes = { o1, o2, ns, flt, g, p };
      this._applyEngine(h, true);
    } catch (_) { h._nodes = null; }
  }

  _applyEngine(h, hard = false) {
    if (!h._nodes || !this.ready) return;
    try {
      const now = this.ctx.currentTime, n = h._nodes, q = h._p, spec = h._spec, tau = hard ? 0.01 : 0.045;
      const rpm = q.rpm, thr = q.throttle;
      const f = lerp(spec.f0, spec.f1, Math.pow(rpm, 1.15));
      const cut = spec.cut * (h._mod?.loud ?? 1) * (0.6 + 0.62 * rpm + 0.36 * thr);
      const sp = this._spatial(q.x, q.z);
      const vol = 0.55 * (h._mod?.loud ?? 1) * spec.gain * sp.gain * (0.055 + 0.09 * thr + 0.06 * rpm);
      n.o1.frequency.setTargetAtTime(f, now, tau);
      n.o2.frequency.setTargetAtTime(f * spec.r2, now, tau);
      n.flt.frequency.setTargetAtTime(cut, now, tau + 0.01);
      n.g.gain.setTargetAtTime(vol, now, tau + 0.02);
      n.p.pan.setTargetAtTime(sp.pan, now, tau + 0.01);
    } catch (_) {}
  }

  _stopEngine(h) {
    const n = h._nodes;
    h._nodes = null;
    if (!n || !this.ready) return;
    try {
      const ctx = this.ctx, now = ctx.currentTime, end = now + 0.14;
      n.g.gain.cancelScheduledValues(now);
      n.g.gain.setTargetAtTime(0.0001, now, 0.025);
      let done = false;
      const fin = () => {
        if (done) return; done = true;
        for (const s of [n.o1, n.o2, n.ns]) { try { s.onended = null; s.disconnect(); } catch (_) {} }
        for (const x of [n.flt, n.g, n.p]) { try { x.disconnect(); } catch (_) {} }
      };
      for (const s of [n.o1, n.o2, n.ns]) { try { s.stop(end); } catch (_) {} }
      try { n.o1.onended = fin; } catch (_) {}
      setTimeout(fin, 320);
    } catch (_) {}
  }

  /* ----------------------------------------------------------------- ambience */

  ambience(levels) {
    if (!levels || typeof levels !== 'object') return;
    for (const k of ['wind', 'traffic', 'snow', 'rain', 'indoor']) {
      const v = levels[k];
      if (typeof v === 'number' && isFinite(v)) this._amb[k] = clamp(v, 0, 1);
    }
    this._applyAmbience(0.3);
  }

  // 12 persistent nodes: wind (noise + bandpass + gain + LFO + 2 depths),
  // traffic rumble (noise + lowpass + gain), snow hiss (noise + highpass + gain).
  _buildAmbience() {
    const ctx = this.ctx, inp = this.master.input;
    const send = (src, filter, gain) => { src.connect(filter); filter.connect(gain); gain.connect(inp); };
    const windSrc = ctx.createBufferSource(); windSrc.buffer = this._noise; windSrc.loop = true;
    const bp = bq(ctx, 'bandpass', 420, 0.85), gW = gn(ctx, 0);
    send(windSrc, bp, gW);
    const lfo = osc(ctx, 'sine', 0.13), dAmp = gn(ctx, 0), dFreq = gn(ctx, 0);
    lfo.connect(dAmp); dAmp.connect(gW.gain); lfo.connect(dFreq); dFreq.connect(bp.frequency);
    const trSrc = ctx.createBufferSource(); trSrc.buffer = this._brown; trSrc.loop = true;
    const lp = bq(ctx, 'lowpass', 170, 0.6), gT = gn(ctx, 0);
    send(trSrc, lp, gT);
    const snSrc = ctx.createBufferSource(); snSrc.buffer = this._noise; snSrc.loop = true;
    const hp = bq(ctx, 'highpass', 4200, 0.8), gS = gn(ctx, 0);
    send(snSrc, hp, gS);
    const t0 = ctx.currentTime;
    windSrc.start(t0); lfo.start(t0); trSrc.start(t0); snSrc.start(t0, 0.4);
    this._ambNodes = { windSrc, trSrc, snSrc, lfo, gW, gT, gS, bp, lp, hp, dAmp, dFreq };
    this._applyAmbience(0.02);
  }

  _applyAmbience(tau = 0.25) {
    const n = this._ambNodes;
    if (!this.ready || !n) return;
    try {
      const a = this._amb, now = this.ctx.currentTime, damp = 1 - 0.8 * a.indoor;
      const wind = a.wind * damp, traffic = a.traffic * damp * damp, snow = a.snow * (1 - 0.7 * a.indoor);
      const st = (p, v) => p.setTargetAtTime(v, now, tau);
      st(n.gW.gain, wind * 0.2);
      st(n.dAmp.gain, wind * 0.13);
      st(n.dFreq.gain, wind * 170);
      st(n.bp.frequency, 340 + wind * 190 + (1 - a.indoor) * 40);
      st(n.gT.gain, traffic * 0.24);
      st(n.lp.frequency, 150 + traffic * 110 - a.indoor * 60);
      const rain = (a.rain || 0) * (1 - 0.6 * a.indoor);
      st(n.gS.gain, Math.max(snow * 0.035, rain * 0.13));
      st(n.hp.frequency, rain > 0.05 ? 1500 - a.indoor * 500 : 4200);
    } catch (_) {}
  }

  /* ------------------------------------------------------------ look-ahead loops */
  // Shared look-ahead scheduler for radio + score. Notes are placed ~0.3 s ahead
  // on the WebAudio clock; finished voices are disconnected on every tick.

  _startLoop(loop) {
    const ctx = this.ctx;
    loop.nextTime = Math.max(ctx.currentTime + 0.08, loop.nextTime || 0);
    loop.tick = () => {
      if (this.ctx !== ctx) return;
      if (loop !== (loop.kind === 'radio' ? this._radioLoop : this._scoreLoop)) return;
      const now = ctx.currentTime;
      if (loop.nextTime < now - 0.3) loop.nextTime = now + 0.06;
      const horizon = now + 0.3;
      let guard = 0;
      while (loop.nextTime < horizon && guard++ < 64) {
        const t = loop.nextTime + (loop.spec.swing && loop.step % 2 === 1 ? loop.spec.swing : 0);
        try {
          loop.spec.schedule(this._kit, loop.bus, t, loop.step, (w) => { if (w) loop.bag.push(w); });
        } catch (_) {}
        loop.step++;
        loop.nextTime += loop.spec.stepDur;
      }
      const cut = now - 0.06;
      for (let i = loop.bag.length - 1; i >= 0; i--) {
        const w = loop.bag[i];
        if (w.end < cut) { disposeVoice(w); loop.bag.splice(i, 1); }
      }
    };
    loop.timer = setInterval(loop.tick, 45);
    loop.tick();
  }

  /* -------------------------------------------------------------------- radio */

  _radioNext() {
    const next = this._radioIndex < 0 ? 0 : (this._radioIndex + 1) % STATIONS.length;
    this._radioIndex = next;
    this._wantRadio = next;
    if (this.ready) {
      this._pauseScore();
      this._radioPlay(next);
    }
    return this.radio.name;
  }

  _radioOff() {
    this._radioIndex = -1;
    this._wantRadio = -1;
    this._radioToken++;
    if (!this.ready) return;
    const prev = this._radioLoop;
    if (prev) {
      if (prev.timer) clearInterval(prev.timer);
      prev.timer = null;
      this._radioLoop = null;
      const bag = prev.bag, now = this.ctx.currentTime;
      try {
        this._radioBus.gain.cancelScheduledValues(now);
        this._radioBus.gain.setTargetAtTime(0.0001, now, 0.035);
      } catch (_) {}
      setTimeout(() => { for (const w of bag) disposeVoice(w); bag.length = 0; }, 160);
    }
    if (this._wantScore && this._musicState) this._startScore();
  }

  _radioPlay(index) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const idx = ((index % STATIONS.length) + STATIONS.length) % STATIONS.length;
    const prev = this._radioLoop;
    if (prev) {
      if (prev.timer) clearInterval(prev.timer);
      prev.timer = null;
      this._radioLoop = null;
      const bag = prev.bag;
      setTimeout(() => { for (const w of bag) disposeVoice(w); bag.length = 0; }, 130);
    }
    const token = ++this._radioToken;
    const now = ctx.currentTime;
    try {
      this._radioBus.gain.cancelScheduledValues(now);
      this._radioBus.gain.setTargetAtTime(0.0001, now, 0.03);
    } catch (_) {}
    setTimeout(() => {
      if (token !== this._radioToken || !this.ready || this.ctx !== ctx) return;
      try {
        const st = STATIONS[idx], tnow = ctx.currentTime;
        const tone = st.tone || { type: 'lowpass', freq: 18000, q: 0.7 };
        this._radioTone.type = tone.type;
        this._radioTone.frequency.setTargetAtTime(tone.freq, tnow, 0.01);
        this._radioTone.Q.setTargetAtTime(tone.q, tnow, 0.01);
        this._radioBus.gain.cancelScheduledValues(tnow);
        this._radioBus.gain.setValueAtTime(0.0001, tnow);
        this._radioBus.gain.linearRampToValueAtTime(0.9, tnow + 0.1);
        const loop = { kind: 'radio', spec: st, bus: this._radioBus, bag: [], step: 0, nextTime: tnow + 0.1, timer: null };
        this._radioLoop = loop;
        this._startLoop(loop);
      } catch (_) {}
    }, prev ? 110 : 0);
  }

  /* -------------------------------------------------------------- adaptive score */

  musicState(state) {
    if (state !== 'calm' && state !== 'chase' && state !== 'win') return;
    this._musicState = state;
    this._wantScore = true;
    if (this.ready && this._radioIndex < 0 && !this._radioLoop) this._startScore();
  }

  _startScore() {
    if (!this.ready || !this._musicState) return;
    const spec = SCORE_SPECS[this._musicState];
    if (!spec) return;
    if (this._scoreLoop && this._scoreLoop.spec === spec) return;
    const ctx = this.ctx, prev = this._scoreLoop;
    if (prev) {
      if (prev.timer) clearInterval(prev.timer);
      prev.timer = null;
      this._scoreLoop = null;
      const bag = prev.bag;
      setTimeout(() => { for (const w of bag) disposeVoice(w); bag.length = 0; }, 160);
    }
    const tnow = ctx.currentTime;
    const loop = { kind: 'score', spec, bus: this._scoreBus, bag: [], step: 0, nextTime: tnow + 0.13, timer: null };
    this._scoreLoop = loop;
    try {
      this._scoreBus.gain.cancelScheduledValues(tnow);
      this._scoreBus.gain.setValueAtTime(0.0001, tnow);
      this._scoreBus.gain.exponentialRampToValueAtTime(spec.level, tnow + 0.14);
    } catch (_) {}
    this._startLoop(loop);
  }

  _pauseScore() {
    const prev = this._scoreLoop;
    if (!prev) return;
    if (prev.timer) clearInterval(prev.timer);
    prev.timer = null;
    this._scoreLoop = null;
    const bag = prev.bag, now = this.ctx.currentTime;
    try {
      this._scoreBus.gain.cancelScheduledValues(now);
      this._scoreBus.gain.setTargetAtTime(0.0001, now, 0.04);
    } catch (_) {}
    setTimeout(() => { for (const w of bag) disposeVoice(w); bag.length = 0; }, 190);
  }

  /* -------------------------------------------------------------------- speech */

  // Speech engines read stray punctuation aloud ("exclamation mark"), so only letters, marks, digits and spaces reach them.
  static spoken(text) {
    const t = String(text).replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
    return t;
  }
  hush() { this._sayId = (this._sayId || 0) + 1; this._sayEnd = 0; try { this._saySrc?.stop(); } catch (_) {} this._saySrc = null; try { globalThis.speechSynthesis?.cancel(); } catch (_) {} }

  speak(text, opts = {}) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const onend = typeof o.onend === 'function' ? o.onend : null;
    let done = false, fallback = null;
    const finish = () => {
      if (done) return;
      done = true;
      if (fallback != null) clearTimeout(fallback);
      if (onend) { try { onend(); } catch (_) {} }
    };
    try {
      const g = typeof globalThis !== 'undefined' ? globalThis : {};
      const syn = g.speechSynthesis, Utt = g.SpeechSynthesisUtterance;
      if (!syn || !Utt || typeof syn.speak !== 'function' || typeof text !== 'string' || !text.trim()) {
        if (onend) setTimeout(finish, 0);
        return;
      }
      const norm = (v) => String((v && v.lang) || '').toLowerCase().replace(/_/g, '-');
      const go = (voices) => {
        try {
          if (done) return;
          const list = Array.isArray(voices) ? voices : [];
          const voice = list.find(v => norm(v).startsWith('gu')); // any other language turns Gujarati into nonsense
          if (!voice) { finish(); return; } // subtitles only
          const say = GameAudio.spoken(text).slice(0, 500), vol = clamp(num(o.volume, 1), 0, 1);
          if (!say || !vol) { finish(); return; }
          const u = new Utt(say);
          u.voice = voice;
          u.lang = norm(voice);
          u.pitch = clamp(num(o.pitch, 1), 0.1, 2);
          u.rate = clamp(num(o.rate, 1), 0.5, 2);
          u.volume = vol;
          this._speechUtter = u;
          const ended = () => { if (this._speechUtter === u) this._speechUtter = null; finish(); };
          u.onend = ended;
          u.onerror = ended;
          fallback = setTimeout(ended, Math.min(25000, (text.length * 110) / Math.max(0.5, u.rate) + 3500));
          try { syn.cancel(); } catch (_) {}
          syn.speak(u);
        } catch (_) { finish(); }
      };
      let voices = [];
      try { voices = typeof syn.getVoices === 'function' ? syn.getVoices() : []; } catch (_) { voices = []; }
      if (voices && voices.length) { go(voices); return; }
      // Some browsers populate voices asynchronously (voiceschanged). Wait briefly once.
      let settled = false;
      const onvc = () => {
        if (settled) return;
        settled = true;
        try { syn.removeEventListener && syn.removeEventListener('voiceschanged', onvc); } catch (_) {}
        let vs = [];
        try { vs = syn.getVoices() || []; } catch (_) {}
        go(vs);
      };
      try { syn.addEventListener && syn.addEventListener('voiceschanged', onvc); } catch (_) {}
      try { clearTimeout(this._speechWait); } catch (_) {}
      this._speechWait = setTimeout(onvc, 350);
    } catch (_) { finish(); }
  }

  /* -------------------------------------------------------------- diagnostics */

  debugCounts() {
    const engines = [...this._engines].filter(h => h._nodes).length;
    const ambience = this._ambNodes ? 12 : 0;
    return {
      engines,
      engineNodes: engines * 6,
      ambienceNodes: ambience,
      ambienceEngineTotal: engines * 6 + ambience,
      oneShotVoices: this._voices.size,
      radioVoices: this._radioLoop ? this._radioLoop.bag.length : 0,
      scoreVoices: this._scoreLoop ? this._scoreLoop.bag.length : 0,
      radioOn: !!this._radioLoop,
      scoreState: this._musicState || '',
    };
  }

  dispose() {
    try {
      this._wantScore = false;
      this._musicState = null;
      this._radioOff();
      if (this._scoreLoop) this._pauseScore();
      for (const h of [...this._engines]) { try { h.stop(); } catch (_) {} }
      if (this._siren) this._sirenStop();
      for (const e of [...this._voices]) { try { e.cleanup(); } catch (_) {} }
      const ctx = this.ctx;
      this._unlocked = false;
      this.ctx = null;
      this.master = null;
      this._ambNodes = null;
      this._speechUtter = null;
      if (ctx) setTimeout(() => { try { ctx.close(); } catch (_) {} }, 500);
    } catch (_) {}
  }
}

/* ------------------------------------------------------------ offline rendering */
// Renders the exact same synthesis paths into an OfflineAudioContext. Used by the
// dev page and the test harness to verify non-silent, non-clipping output.

export async function renderOffline(kind, id, opts = {}) {
  const OAC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!OAC) throw new Error('OfflineAudioContext unavailable');
  const o = opts || {};
  const sr = clamp(Math.round(num(o.sampleRate, 44100)), 8000, 96000);
  const def = kind === 'radio' ? 6 : kind === 'score' ? 6 : kind === 'sfx' ? 2 : 2;
  const seconds = clamp(num(o.seconds, def), 0.25, 30);
  const ctx = new OAC(2, Math.ceil(seconds * sr), sr);
  const noise = makeNoise(ctx);
  const kit = { ctx, noise, rand: Math.random };
  const gain = clamp(num(o.gain, 0.9), 0, 1);
  const master = buildMaster(ctx, gain);
  master.out.connect(ctx.destination);
  const t0 = 0.03, stopAt = seconds - 0.14;
  try {
    if (kind === 'horn') {
      const bus = gn(ctx, 1), pan = ctx.createStereoPanner();
      pan.pan.value = clamp(num(o.pan, 0), -1, 1);
      bus.connect(pan); pan.connect(master.input);
      scheduleHorn(kit, bus, t0, HORN_IDS.includes(id) ? id : 'car', num(o.dur, 0));
    } else if (kind === 'sfx') {
      const bus = gn(ctx, 1), pan = ctx.createStereoPanner();
      pan.pan.value = clamp(num(o.pan, 0), -1, 1);
      bus.connect(pan); pan.connect(master.input);
      scheduleSfx(kit, bus, t0, id);
    } else if (kind === 'radio') {
      const idx = clamp(Math.round(num(id, 0)), 0, STATIONS.length - 1);
      const st = STATIONS[idx];
      const bus = gn(ctx, 0.9);
      const tone = st.tone || { type: 'lowpass', freq: 18000, q: 0.7 };
      const tf = bq(ctx, tone.type, tone.freq, tone.q);
      bus.connect(tf); tf.connect(master.input);
      let t = t0, step = 0;
      while (t < stopAt) {
        const tt = t + (st.swing && step % 2 === 1 ? st.swing : 0);
        try { st.schedule(kit, bus, tt, step, () => {}); } catch (_) {}
        step++; t += 0.0001 + st.stepDur - 0.0001;
      }
    } else if (kind === 'score') {
      const st = SCORE_SPECS[id] || SCORE_SPECS.calm;
      const bus = gn(ctx, st.level);
      bus.connect(master.input);
      let t = t0, step = 0;
      while (t < stopAt) {
        try { st.schedule(kit, bus, t, step, () => {}); } catch (_) {}
        step++; t += st.stepDur;
      }
    } else if (kind === 'engine') {
      const spec = ENGINE_SPEC[normalizeEngineId(id)];
      const nb = makeBrownNoise(ctx, spec.noise, 1.5);
      const o1 = osc(ctx, spec.t1, spec.f0), o2 = osc(ctx, spec.t2, spec.f0 * spec.r2);
      const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true;
      const flt = bq(ctx, spec.ftype, spec.cut, spec.q), g = gn(ctx, 0.0);
      o1.connect(flt); o2.connect(flt); ns.connect(flt); flt.connect(g); g.connect(master.input);
      const end = seconds - 0.15;
      o1.start(t0); o2.start(t0); ns.start(t0, 0.2);
      o1.frequency.setValueAtTime(spec.f1, t0); o2.frequency.setValueAtTime(spec.f1 * spec.r2, t0);
      flt.frequency.setValueAtTime(spec.cut * 1.58, t0);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.19 * spec.gain, t0 + 0.1);
      o1.stop(end); o2.stop(end); ns.stop(end);
    }
  } catch (_) {}
  // clean tail fade so previews never click
  try {
    master.out.gain.setValueAtTime(gain, Math.max(0.02, seconds - 0.12));
    master.out.gain.linearRampToValueAtTime(0.0001, Math.max(0.03, seconds - 0.01));
  } catch (_) {}
  return ctx.startRendering();
}
