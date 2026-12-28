import { movements, channel, loadInstruments, sting } from './score.js';
import { LEAN } from './lean.js';
import { Exhaust, SOUNDS } from './exhaust.js';
import { SZ } from './season.js';
// Garam Chai, Thandu Regina — WebAudio soundscape: real recorded footsteps, engines, pops and tyres, the rest synthesised live.
// Recorded files ship in public/engine (credits in public/models/CREDITS.md); no network, all melodies / rhythms are original generative patterns.

// a horn can be asked for by vehicle model or by the older horn family name
const HORN_KIND = { rickshaw: 'rickshaw', car: 'car', hatch: 'car', sedan: 'car', suv: 'car', scooter: 'scooter', bike: 'scooter', chakdo: 'tempo', tempo: 'tempo', truck: 'truck', plow: 'plow', bus: 'bus', citybus: 'bus', police: 'police', m5: 'lux', m3c: 'lux', m4c: 'lux', m2c: 'lux', x5m: 'lux', gt63: 'lux', rs6: 'lux', g63: 'g63', p911: 'sport', huracan: 'sport', c7: 'sport', gtr: 'sport', r8: 'sport', urus: 'lux', ghost: 'lux' };
export const HORN_IDS = Object.keys(HORN_KIND);
export const ENGINE_IDS = ['rickshaw', 'scooter', 'bike', 'car', 'truck', 'bus'];
export const SFX_NAMES = ['nos',
  'step_snow', 'step_soft', 'thunder', 'step_floor', 'door', 'crash', 'punch', 'coin', 'chai_pour', 'slurp', 'munch', 'sizzle', 'skid', 'splash', 'splash_car', 'swim_stroke', 'cough', 'breath_in', 'ice_crack', 'ice_break', 'gurgle', 'water_gulp',
  'siren_start', 'siren_stop', 'phone', 'mission_pass', 'mission_fail', 'bell',
  'step_concrete', 'step_grass', 'step_tile', 'step_wood', 'door_heavy', 'door_truck', 'door_bus', 'door_rick', 'thump', 'tick',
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

// A short built-in room / street canyon: early slaps off the facades, then a dark tail (deterministic, so every run sounds the same).
function makeImpulse(ctx, seconds = 1.05, seed = 7) {
  const sr = ctx.sampleRate, n = Math.max(1, Math.floor(sr * seconds)), b = ctx.createBuffer(2, n, sr);
  let s = seed; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const taps = [[0.023, .5], [0.041, -.36], [0.067, .28], [0.089, -.2], [0.131, .14]];
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let a = 0, c = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, env = Math.exp(-t * 4.6) * Math.min(1, t / 0.012), w = rnd() * 2 - 1;
      a += (w - a) * (0.36 - 0.26 * Math.min(1, t / seconds)); c += (a - c) * 0.055; d[i] = c * env * 3.2;
    }
    for (const [t, g] of taps) { const i0 = Math.floor((t + ch * .004) * sr), len = Math.floor(sr * .004); for (let k = 0; k < len && i0 + k < n; k++) d[i0 + k] += g * (rnd() * 2 - 1) * (1 - k / len) * .45; }
    // unit energy per channel, so the wet gain is a true ratio and not a loudness accident
    let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; const g = 1 / Math.sqrt(Math.max(e, 1e-9)); for (let i = 0; i < n; i++) d[i] *= g;
  }
  return b;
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
  // Everything but speech goes through `bed`; exterior-only city sounds go through `ext` so getting in a vehicle isolates them.
  const world = gn(ctx, 1), ext = gn(ctx, 1), cab = bq(ctx, 'lowpass', 20000, 0.5), bed = gn(ctx, 1), fx = gn(ctx, 1), voice = gn(ctx, 1), clear = bq(ctx, 'highpass', 110, 0.7), vc = ctx.createDynamicsCompressor();
  vc.threshold.value = -20; vc.ratio.value = 3; vc.attack.value = 0.005; vc.release.value = 0.15;
  // a little convolution room on the world bus: walls between tall buildings and indoors, set in _applyAmbience
  const rev = ctx.createConvolver(), revWet = gn(ctx, 0.08), revLp = bq(ctx, 'lowpass', 6000, 0.5);
  rev.normalize = false; rev.buffer = makeImpulse(ctx, LEAN ? 0.6 : 1.05);
  ext.connect(world); world.connect(cab); cab.connect(fx); fx.connect(bed); bed.connect(input); voice.connect(clear); clear.connect(vc); vc.connect(out);
  cab.connect(revLp); revLp.connect(rev); rev.connect(revWet); revWet.connect(fx);
  input.connect(comp); comp.connect(lim); lim.connect(shaper); shaper.connect(out);
  return { input: world, ext, cab, fx, bed, voice, comp, lim, shaper, out, rev, revWet };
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
    if (opt.dop) { o.detune.setValueAtTime((f.det || 0) + opt.dop[0], t); o.detune.linearRampToValueAtTime((f.det || 0) + opt.dop[1], t + dur); }
    o.frequency.setValueAtTime(f.f * 0.965, t);
    o.frequency.exponentialRampToValueAtTime(f.f, t + Math.min(0.045, dur * 0.4));
    if (f.to) o.frequency.exponentialRampToValueAtTime(f.to, t + dur);
    else if (dur > 0.24) {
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

/* Horn plans are plain data (times in seconds, pitches in Hz) so they can be checked without a sound card. */
// Five trumpets, five highway-style tunes of our own: [pipe, seconds]
export const TRUCK_PIPES = [370, 415, 494, 554, 622];
export const TRUCK_TUNES = [
  [[0, .14], [2, .14], [4, .14], [2, .14], [3, .28], [1, .14], [0, .4]],
  [[4, .16], [4, .1], [3, .16], [2, .16], [3, .1], [4, .56]],
  [[0, .1], [1, .1], [2, .1], [3, .1], [4, .3], [3, .1], [4, .1], [3, .1], [2, .45]],
  [[2, .22], [4, .22], [1, .22], [3, .22], [0, .22], [2, .22], [4, .5]],
  [[3, .12], [1, .12], [3, .12], [1, .12], [4, .24], [2, .12], [0, .12], [2, .12], [4, .24], [3, .66]],
];
const TONES = {
  car: { f: [420, 500], len: .34, held: 1, tone: { drive: 2.4, bp: 1150, q: .7, hp: 240, peak: .36, attack: .014, release: .045 } },
  lux: { f: [400, 505, 802], len: .38, held: 1, tone: { drive: 2.2, bp: 1000, q: .55, hp: 200, lp: 5200, peak: .4, attack: .016, release: .06 } },
  sport: { f: [500, 626, 1000], len: .34, held: 1, tone: { drive: 3, bp: 1600, q: .8, hp: 380, peak: .34, attack: .01, release: .04 } },
  g63: { f: [300, 375], len: .42, held: 1, tone: { drive: 2.8, bp: 820, q: .6, hp: 150, lp: 3800, peak: .42, attack: .02, release: .08 } },
  plow: { f: [146.8, 185, 220], len: 1.1, held: 1, tone: { drive: 3.6, bp: 640, q: .5, hp: 100, lp: 2400, peak: .44, attack: .05, release: .16 } },
  scooter: { f: [400, 404], len: .3, held: 1, tone: { drive: 4.5, bp: 2100, q: 1.3, hp: 650, peak: .26, attack: .006, release: .02 } },
  tempo: { f: [520, 541], len: .14, twice: .2, tone: { drive: 3.4, bp: 1500, q: 2, hp: 500, peak: .34, attack: .008, release: .025 } },
  rickshaw: { f: [232, 236], len: .16, tone: { drive: 2, bp: 620, q: 1.4, hp: 180, lp: 1800, peak: .4, attack: .045, release: .06 } },
  bus: { f: [185, 233], len: .18, held: 1, tone: { drive: 4, bp: 760, q: .6, hp: 130, lp: 2600, peak: .42, attack: .03, release: .07 } },
  police: { f: [277, 349, 415], len: .45, tone: { drive: 3, bp: 900, q: .55, hp: 200, peak: .4, attack: .03, release: .08 } },
  truck: { f: [370, 494], tone: { drive: 2.3, bp: 1150, q: .55, hp: 220, peak: .34, attack: .018, release: .03 } },
};
export const TRAIN_CHORD = [311, 370, 415, 494, 622];
export const TRAIN_PATTERN = [[0, 1.4], [1.75, 1.4], [3.45, .45], [4.2, 2.4]]; // long long short long
export function hornPlan(id, seed = 0, dur = 0) {
  const kind = HORN_KIND[id] || 'car', T = TONES[kind], notes = [], add = (at, len, f, to) => notes.push({ at, len, f, to });
  let air = 0, held = !!T.held;
  if (kind === 'truck') {
    air = 1;
    if (dur > 0 && dur < .4) add(0, Math.max(.16, dur), T.f);
    else { let at = .03; const tune = TRUCK_TUNES[Math.abs(Math.floor(seed)) % TRUCK_TUNES.length]; tune.forEach(([p, len], i) => { const f = TRUCK_PIPES[p]; add(at, len, i === tune.length - 1 ? [f, TRUCK_PIPES[(p + 2) % 5]] : [f]); at += len; }); }
  } else if (kind === 'bus') {
    air = 1;
    if (dur > .7) { add(0, dur * .45, [277, 349]); add(dur * .47, dur * .53, [220, 277]); } else { add(0, T.len, T.f); add(.27, T.len + .04, T.f); }
  } else if (kind === 'police') { air = 1; add(0, T.len, T.f); for (let i = 0; i < 4; i++) add(.52 + i * .19, .17, [650], 1500); }
  else if (kind === 'rickshaw') { add(0, T.len, T.f); add(.26, .14, [852, 858]); }
  else { const len = clamp(dur || T.len, .08, 3); if (T.twice) { add(0, T.len, T.f); add(T.twice, T.len, T.f); } else add(0, len, T.f); }
  return { kind, notes, air, held, tone: T.tone, length: Math.max(...notes.map(n => n.at + n.len)) };
}
// how far a moving source is shifted, in cents; positive speed means drawing away
export const dopplerCents = away => 1200 * Math.log2(343 / (343 + clamp(away, -80, 80)));
export const airCutoff = d => clamp(16000 / (1 + d / 30), 1200, 16000);

function scheduleHorn(kit, out, t, id, dur, seed = 0, dop = null) {
  const { ctx } = kit, v = V(), P = hornPlan(id, seed, typeof dur === 'number' && isFinite(dur) && dur > 0.02 ? clamp(dur, 0.05, 6) : 0);
  const at = d => dop ? dop[0] + (dop[1] - dop[0]) * d : 0;
  for (const n of P.notes) {
    const freqs = []; for (const f of n.f) { const g = .62 / Math.sqrt(n.f.length); freqs.push({ f, to: n.to, type: P.kind === 'scooter' || P.kind === 'tempo' ? 'square' : 'sawtooth', gain: g }, { f: f * 1.006, to: n.to && n.to * 1.006, type: 'sawtooth', gain: g * .6, det: -4 }); }
    hornReed(ctx, v, out, t + n.at, n.len, freqs, { ...P.tone, dop: dop && [at(n.at / P.length), at((n.at + n.len) / P.length)] });
  }
  if (P.air) { // the valve snaps open, air hisses into the trumpets, and it snaps shut
    hornAir(kit, v, out, t, { peak: .13, dur: .09, f: 2900 }); hornAir(kit, v, out, t, { peak: .2, dur: .008, f: 5200, q: 2 }); hornAir(kit, v, out, t + P.length, { peak: .1, dur: .012, f: 4200, q: 2 });
  }
  return v;
}

/* -------------------------------------------------------------------- sfx */

// Lazy-loaded real crash sprite (6 impacts) and real skid loops (asphalt, gravel, snow)
const CRASH_SLICES = [[0, .65], [.75, .60], [1.45, .65], [2.20, .85], [3.15, .95], [4.20, 1.35]];
let crashBuf = null, crashWait = 0;
function loadCrashes(ctx) {
  if (crashBuf || crashWait) return; crashWait = 1;
  fetch('engine/crashes.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).then(b => { crashBuf = b; }).catch(() => { crashWait = -1; });
}
const skidBufs = {}, skidWait = {};
function loadSkid(ctx, kind) {
  if (skidBufs[kind] || skidWait[kind]) return skidBufs[kind] || null;
  skidWait[kind] = 1;
  fetch(`engine/skid_${kind}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).then(b => { skidBufs[kind] = b; }).catch(() => { skidWait[kind] = -1; });
  return null;
}

// Real footstep recordings (Kenney "Impact Sounds" CC0; BigSoundBank 0179 tiling and 3363 snow, CC0).
// Loaded once in idle time after unlock, decoded once and reused; a surface with no buffer yet keeps the old synthesis.
export const STEP_SETS = { snow: 5, snowcold: 5, concrete: 5, tile: 5, grass: 5, wood: 5 };
const STEP_GAIN = { snow: 0.6, snowcold: 1.05, concrete: 1.9, tile: 0.8, grass: 2.0, wood: 0.9 };
const stepBufs = {}, stepLoad = {}, stepLast = {}, stepLog = []; let stepLogOn = false;
function loadSteps(ctx, only) {
  const out = [];
  for (const kind of only ? [only] : Object.keys(STEP_SETS)) {
    if (stepBufs[kind]) continue;
    if (!stepLoad[kind]) {
      stepLoad[kind] = Promise.all(Array.from({ length: STEP_SETS[kind] }, (_, i) =>
        fetch(`engine/steps/${kind}_${i}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).catch(() => null)))
        .then(list => { const ok = list.filter(Boolean); if (ok.length) stepBufs[kind] = ok; delete stepLoad[kind]; });
    }
    out.push(stepLoad[kind]);
  }
  return out;
}
function stepSurface(name) {
  return name === 'step_snow' ? 'snow' : name === 'step_concrete' ? 'concrete' : name === 'step_tile' ? 'tile'
    : name === 'step_grass' || name === 'step_soft' ? 'grass' : name === 'step_wood' || name === 'step_floor' ? 'wood' : null;
}
// One recorded footstep: never the same take twice running, small pitch and level change per step,
// and a different take/rate/weight for walking, running and landing.
function playStep(kit, v, out, t, name, motion) {
  const { ctx } = kit, surface = stepSurface(name);
  if (!surface) return false;
  const kinds = surface === 'snow' ? ['snow', 'snowcold'] : [surface];
  for (const k of kinds) if (!stepBufs[k]?.length && !stepLoad[k]) loadSteps(ctx, k);
  const avail = kinds.filter(k => stepBufs[k]?.length);
  if (!avail.length) return false;
  const prev = stepLast[surface] || (stepLast[surface] = []);
  const mode = motion?.mode || 'walk', vol = clamp(num(motion?.gain, 1), 0.25, 1.7);
  let pick = null;
  for (let k = 0; k < 8 && !pick; k++) {
    const kind = avail[Math.floor(kit.rand() * avail.length)], list = stepBufs[kind], i = Math.floor(kit.rand() * list.length);
    if (!prev.includes(kind + i)) pick = { kind, buf: list[i], id: kind + i };
  }
  if (!pick) { // every take in reach was just used: take any other one
    const kind = avail[Math.floor(kit.rand() * avail.length)], list = stepBufs[kind];
    const i = list.findIndex((_, j) => !prev.includes(kind + j));
    const j = i >= 0 ? i : Math.floor(kit.rand() * list.length);
    pick = { kind, buf: list[j], id: kind + j };
  }
  prev.push(pick.id); if (prev.length > 2) prev.shift();
  const rate = ({ walk: 0.97, run: 1.1, land: 0.86 })[mode] * (1 + (kit.rand() - 0.5) * 0.065) * (pick.kind === 'snowcold' ? 1.04 : 1);
  const loud = ({ walk: 0.78, run: 1.12, land: 1.45 })[mode] * (STEP_GAIN[pick.kind] || 0.7) * Math.pow(10, (kit.rand() - 0.5) * 3 / 20) * vol;
  if (stepLogOn) stepLog.push({ surface, id: pick.id, mode, rate: +rate.toFixed(3), loud: +loud.toFixed(3) });
  const bs = reg(v, ctx.createBufferSource()), g = reg(v, gn(ctx, clamp(loud, 0.0002, 2.4)));
  bs.buffer = pick.buf; bs.playbackRate.value = rate; bs.connect(g); g.connect(out);
  src(v, bs, t, t + pick.buf.duration / rate + 0.02);
  if (mode === 'land') { // the weight of the body behind the foot
    const o = reg(v, osc(ctx, 'sine', 76)), og = reg(v, gn(ctx, 0));
    o.frequency.setValueAtTime(76, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.12);
    perc(og.gain, t, 0.2 * vol, 0.004, 0.11);
    o.connect(og); og.connect(out); src(v, o, t, t + 0.18);
  }
  return true;
}

function scheduleSfx(kit, out, t, name, intensity, motion) {
  const { ctx } = kit, v = V();
  if (name.startsWith('step_') && playStep(kit, v, out, t, name, motion)) return v;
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
    case 'step_concrete': noise('lowpass', 900 + kit.rand() * 200, .7, .2, .003, .05); noise('bandpass', 3100, 1, .07, .002, .03); break;
    case 'step_grass': noise('bandpass', 1500 + kit.rand() * 900, .5, .09, .02, .11); noise('lowpass', 300, .7, .14, .008, .08); break;
    case 'step_tile': noise('highpass', 2400, .7, .11, .001, .025); noise('bandpass', 760 + kit.rand() * 90, 4, .2, .002, .06); break;
    case 'step_wood': noise('bandpass', 210 + kit.rand() * 50, 5, .5, .003, .09); noise('lowpass', 1200, .7, .08, .002, .03); break;
    case 'thump': noise('lowpass', 120, 1, .5, .006, .14); noise('bandpass', 640, 2, .07, .004, .08); break;
    case 'tick': noise('bandpass', 3300, 3, .14, .001, .012); noise('bandpass', 1400, 4, .08, .001, .016); break;
    case 'door_heavy': noise('lowpass', 210, 1.2, .6, .004, .2); noise('lowpass', 800, .8, .2, .003, .07); noise('bandpass', 1900, 2, .1, .001, .02); break;
    case 'door_truck': noise('lowpass', 320, 1, .55, .003, .16); noise('bandpass', 880, 9, .4, .002, .28); noise('bandpass', 2400, 3, .14, .001, .03); break;
    case 'door_bus': noise('highpass', 2500, .7, .16, .03, .5); noise('lowpass', 260, 1, .35, .01, .2); break;
    case 'door_rick': noise('bandpass', 1300, 6, .3, .002, .07); noise('bandpass', 2100, 7, .2, .001, .1); noise('lowpass', 500, .8, .18, .003, .05); break;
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
      // 6 distinct layered impacts chosen by speed/intensity, never the same twice, with deep body thump
      const k = clamp(num(intensity, .35 + kit.rand() * .65), .08, 1);
      const bucket = clamp(Math.floor(k * 5.99), 0, 5), pick = clamp(bucket + (kit.rand() < .35 ? (kit.rand() < .5 ? -1 : 1) : 0), 0, 5);
      // Always layer a deep body thump so collisions feel weighty
      tone('sine', 78 + k * 42 + kit.rand() * 14, 28 + kit.rand() * 10, .38 + .42 * k, .003, .18 + .2 * k, .14 + .12 * k);
      if (crashBuf) {
        const [off, dur] = CRASH_SLICES[pick], bs = reg(v, ctx.createBufferSource()), g = reg(v, gn(ctx, 0));
        bs.buffer = crashBuf; bs.playbackRate.value = .9 + kit.rand() * .2;
        const lv = .48 + .52 * k;
        g.gain.setValueAtTime(lv, t); g.gain.setValueAtTime(lv, t + Math.max(.05, dur - .08)); g.gain.exponentialRampToValueAtTime(.0002, t + dur);
        bs.connect(g); g.connect(out);
        v.sources.push(bs); if (t + dur > v.lastEnd) { v.lastEnd = t + dur; v.lastSrc = bs; } if (t + dur > v.end) v.end = t + dur;
        bs.start(t, Math.min(off, Math.max(0, crashBuf.duration - .1)), Math.min(dur, Math.max(.05, crashBuf.duration - off)));
      } else {
        // Multi-tier procedural fallback: light scrape -> plastic crack -> bumper thud -> hard metal crunch + glass
        if (pick <= 1) {
          noise('bandpass', 1800 + kit.rand() * 1400, 1.4, .18 + k * .15, .002, .12 + kit.rand() * .1);
          noise('highpass', 3200, .9, .1 + k * .1, .001, .04);
        } else {
          noise('bandpass', 520 + kit.rand() * 520, .55, .36 + k * .32, .002, .22 + k * .18);
          noise('bandpass', 1300 + kit.rand() * 800, 1.1, .2 + k * .22, .004, .18 + k * .16);
          if (pick >= 4) for (let i = 0; i < 3; i++) {
            const w = V(), at = t + .04 + i * (.04 + kit.rand() * .07), ns = reg(w, noiseSrc(kit)), hp = reg(w, bq(ctx, 'highpass', 3600 + kit.rand() * 2400, 1.2)), g = reg(w, gn(ctx, 0));
            perc(g.gain, at, .14 + kit.rand() * .12, .001, .04 + kit.rand() * .08); ns.connect(hp); hp.connect(g); g.connect(out); src(w, ns, at, at + .18, kit.rand() * 1.5); mergeVoice(v, w);
          }
        }
      }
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
      // Person splash: soft thump, mid splash burst, light spray
      tone('sine', 165, 58, 0.24, 0.005, 0.16, 0.12);
      const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 1500, 0.7)), g = reg(v, gn(ctx, 0));
      bp.frequency.setValueAtTime(1600, t);
      bp.frequency.exponentialRampToValueAtTime(420, t + 0.45);
      perc(g.gain, t, 0.42, 0.006, 0.48);
      ns.connect(bp); bp.connect(g); g.connect(out); src(v, ns, t, t + 0.56, kit.rand() * 1.5);
      noise('highpass', 2800, 0.7, 0.18, 0.004, 0.14);
      break;
    }
    case 'splash_car': {
      // Car splash: deep water thump, heavy mid splash, then falling spray
      tone('sine', 110, 32, 0.62, 0.006, 0.28, 0.22);
      const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 900, 0.6)), g = reg(v, gn(ctx, 0));
      bp.frequency.setValueAtTime(1100, t);
      bp.frequency.exponentialRampToValueAtTime(240, t + 0.68);
      perc(g.gain, t, 0.68, 0.008, 0.72);
      ns.connect(bp); bp.connect(g); g.connect(out); src(v, ns, t, t + 0.8, kit.rand() * 1.5);
      // falling spray shortly after impact
      const ns2 = reg(v, noiseSrc(kit)), hp = reg(v, bq(ctx, 'highpass', 2400, 0.65)), g2 = reg(v, gn(ctx, 0));
      perc(g2.gain, t + 0.16, 0.26, 0.04, 0.65);
      ns2.connect(hp); hp.connect(g2); g2.connect(out); src(v, ns2, t + 0.16, t + 0.9, kit.rand() * 1.5);
      break;
    }
    case 'swim_stroke': {
      // Quiet water stroke while swimming
      const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 720, 0.9)), g = reg(v, gn(ctx, 0));
      bp.frequency.setValueAtTime(520, t);
      bp.frequency.exponentialRampToValueAtTime(1250, t + 0.14);
      bp.frequency.exponentialRampToValueAtTime(420, t + 0.36);
      perc(g.gain, t, 0.14, 0.05, 0.32);
      ns.connect(bp); bp.connect(g); g.connect(out); src(v, ns, t, t + 0.42, kit.rand() * 1.5);
      break;
    }
    case 'cough': {
      // air forced past a closed throat: a hard start, a rough tail, the voice cracking under it. Two or three in a row
      const n = 2 + (kit.rand() < .5 ? 1 : 0);
      for (let i = 0; i < n; i++) { const at = t + i * (.26 + kit.rand() * .08), k = 1 - i * .22, f = 700 + kit.rand() * 260;
        for (const [fr, q, pk] of [[f, 1.6, .34], [f * 2.3, 1.9, .2], [f * 4.4, .8, .1]]) { const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', fr, q)), g = reg(v, gn(ctx, 0)); bp.frequency.setValueAtTime(fr * 1.25, at); bp.frequency.exponentialRampToValueAtTime(fr * .72, at + .17); perc(g.gain, at, pk * k, .006, .13 + kit.rand() * .05); ns.connect(bp); bp.connect(g); g.connect(out); src(v, ns, at, at + .22, kit.rand() * 1.5); }
        const o = reg(v, osc(ctx, 'sawtooth', 190)), lp = reg(v, bq(ctx, 'bandpass', 620, 1.4)), g = reg(v, gn(ctx, 0)); o.frequency.setValueAtTime(210 + kit.rand() * 40, at); o.frequency.exponentialRampToValueAtTime(105, at + .13); perc(g.gain, at + .012, .10 * k, .01, .1); o.connect(lp); lp.connect(g); g.connect(out); src(v, o, at, at + .16); }
      break;
    }
    case 'ice_crack': case 'ice_break': {
      // a sheet of ice sings: the high part of the crack arrives first and slides down; then the snap; going through adds a wet crunch
      const br = name === 'ice_break', o = reg(v, osc(ctx, 'sine', 2600)), g = reg(v, gn(ctx, 0)), f0 = 2200 + kit.rand() * 1400; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(130 + kit.rand() * 60, t + .24); perc(g.gain, t, .22, .003, .3); o.connect(g); g.connect(out); src(v, o, t, t + .4);
      for (let i = 0, n = br ? 9 : 3; i < n; i++) { const at = t + (br ? kit.rand() * .5 : i * .05 + kit.rand() * .05), ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 900 + kit.rand() * 3600, 2.2)), h = reg(v, gn(ctx, 0)); perc(h.gain, at, (br ? .34 : .2) * (.5 + kit.rand() * .5), .001, .03 + kit.rand() * .07); ns.connect(bp); bp.connect(h); h.connect(out); src(v, ns, at, at + .13, kit.rand() * 1.5); }
      if (br) { const ns = reg(v, noiseSrc(kit)), lp = reg(v, bq(ctx, 'lowpass', 520, .8)), h = reg(v, gn(ctx, 0)); perc(h.gain, t + .06, .5, .02, .6); ns.connect(lp); lp.connect(h); h.connect(out); src(v, ns, t, t + .8, kit.rand()); }
      break;
    }
    case 'breath_in': {
      // a mouthful of air after a dive
      const ns = reg(v, noiseSrc(kit)), bp = reg(v, bq(ctx, 'bandpass', 900, 1.3)), g = reg(v, gn(ctx, 0)); bp.frequency.setValueAtTime(800, t); bp.frequency.exponentialRampToValueAtTime(2300, t + .42);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .2); g.gain.exponentialRampToValueAtTime(.0001, t + .5); ns.connect(bp); bp.connect(g); g.connect(out); src(v, ns, t, t + .52, kit.rand() * 1.5);
      break;
    }
    case 'gurgle': {
      // water finding its way into the cabin: a run of small rising blips over a wet trickle
      noise('bandpass', 1700, 1.1, .09, .08, .7);
      for (let k = 0; k < 9; k++) { const o = reg(v, osc(ctx, 'sine', 200)), g = reg(v, gn(ctx, 0)), at = t + k * .11 + kit.rand() * .07, f = 170 + kit.rand() * 260;
        o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 2.3, at + .07); perc(g.gain, at, .1, .006, .08); o.connect(g); g.connect(out); src(v, o, at, at + .11); }
      break;
    }
    case 'water_gulp': {
      // the roof goes under: a deep swallow, the air bursting out, then big bubbles
      tone('sine', 96, 34, .55, .02, .5, .4);
      noise('lowpass', 520, .8, .42, .02, .6);
      noise('bandpass', 2100, .9, .16, .05, .45);
      for (let k = 0; k < 12; k++) { const o = reg(v, osc(ctx, 'sine', 120)), g = reg(v, gn(ctx, 0)), at = t + .18 + k * .13 + kit.rand() * .08, f = 90 + kit.rand() * 170;
        o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 2.6, at + .1); perc(g.gain, at, .2 * (1 - k / 16), .008, .12); o.connect(g); g.connect(out); src(v, o, at, at + .16); }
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
  hatch: 'car', sedan: 'car', suv: 'car', tempo: 'truck', police: 'car', plow: 'truck', diesel: 'truck',
  chakdo: 'bike', citybus: 'bus', auto: 'rickshaw', rick: 'rickshaw', motorcycle: 'bike', cycle: 'bike',
  accord: 'car', explorer: 'car', f150: 'car', nano: 'car', bullet: 'bike', m3: 'car',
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
  ...movements,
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
import { Surround } from './surround.js';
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
      play(i) { self._radioIndex = self._wantRadio = i; if (self.ready) { self._radioPlay(i); self._syncMix(); } },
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

  // Asking the machine for a sound output takes 50 ms or more, felt as a stop if it is left for the press of Play: a
  // laptop asks while the game opens. It stays silent until unlock() resumes it from a real click or key.
  early() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC || this.ctx || this._early) return;
    try { this._early = new AC({ latencyHint: .035 }); this._early.suspend().catch(() => {}); } catch { this._early = null; }
  }

  async unlock() {
    try {
      if (!this.ctx) {
        const g = typeof globalThis !== 'undefined' ? globalThis : {};
        const AC = g.AudioContext || g.webkitAudioContext;
        if (!AC) { this._failed = true; return false; }
        // a slightly longer run-up than the shortest the browser offers: a busy moment in the game is not heard as a click
        const ctx = this._early || new AC({ latencyHint: .035 }); this._early = null;
        try {
          this.master = buildMaster(ctx, this.masterLevel);
          this.master.out.connect(ctx.destination);
          this._noise = makeNoise(ctx);
          this._brown = makeBrownNoise(ctx, 0.7);
          this._engineNoise = {};
          this._kit = { ctx, noise: this._noise, rand: Math.random };
          this.ctx = ctx;
          this._buildAmbience();
          const warm = () => loadSteps(ctx); if (globalThis.requestIdleCallback) globalThis.requestIdleCallback(warm, { timeout: 2500 }); else setTimeout(warm, 900);
          this._radioBus = gn(ctx, 0); this._radioTone = bq(ctx, 'lowpass', 16000, 0.7);
          this._radioVol = gn(ctx, this.radioLevel ?? 0.8); this._scoreVol = gn(ctx, this.scoreLevel ?? 0.7); this._radioBus.connect(this._radioTone); this._radioTone.connect(this._radioVol); this.sur = new Surround(ctx, this.master.bed, matchMedia('(pointer: coarse)').matches); this._radioVol.connect(this.sur.dryG); this.sur.bass(this.bassLevel ?? .6); this._radioVol.connect(this.sur.music); this.master.fx.disconnect(); this.master.fx.connect(this.sur.dryF); this.master.fx.connect(this.sur.fx);
          this.master.fx.gain.value = this.fxLevel ?? 1; this._stingBus = channel(ctx, this._scoreVol);
          loadInstruments(this._kit).catch(e => console.warn('Score instruments', e)); this._scoreVol.connect(this.master.bed);
          this._unlocked = true;
        } catch (err) {
          try { ctx.close(); } catch (_) {}
          this.ctx = null; this.master = null; this._unlocked = false; this._failed = true;
          return false;
        }
        for (const h of this._engines) { if (h instanceof Exhaust) { h.start(); continue; } this._startEngine(h); this._applyEngine(h); }
        if (this._wantRadio >= 0) this._radioPlay(this._wantRadio);
        this._syncMix();
      }
      const ctx = this.ctx;
      if (this._rest?.size) { try { await ctx.suspend(); } catch (_) {} }
      else if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
        try { await ctx.resume(); } catch (_) {}
      }
      return !!(this.ctx && this.master);
    } catch (err) {
      this._failed = true;
      return false;
    }
  }

  // Switches the whole sound engine off while there is a reason to: the volume is at zero, the tab is in the background,
  // or the game is playing in another tab. Nothing can be heard then, whatever the individual sounds are doing.
  rest(why, on) {
    const R = this._rest ||= new Set(), was = R.size; on ? R.add(why) : R.delete(why); if (on) this.hush(); if (!this.ctx || !was === !R.size) return;
    clearTimeout(this._restT); if (R.size) this._restT = setTimeout(() => { if (R.size) this.ctx?.suspend().catch(() => {}); }, 120); else this.ctx.resume().catch(() => {});
  }
  setMaster(v) {
    const n = typeof v === 'number' && isFinite(v) ? clamp(v, 0, 1) : 0.85;
    this.masterLevel = n; this.rest('vol', n < .0005);
    if (!this.ready) return;
    try {
      const now = this.ctx.currentTime;
      this.master.out.gain.cancelScheduledValues(now);
      this.master.out.gain.setTargetAtTime(n, now, 0.025);
    } catch (_) {}
  }

  // While music plays, from the radio or YouTube, the cars and the street step well back.
  mix() { if (this.ready && this.sur) this.sur.fxVol.gain.setTargetAtTime((this.fxLevel ?? 1) * (this._ducked || this._radioLoop ? .4 : 1), this.ctx.currentTime, .25); if (this.ready) this.master.fx.gain.setTargetAtTime((this.fxLevel ?? 1) * (this._ducked || this._radioLoop ? .4 : 1), this.ctx.currentTime, .25); }
  // Squared, so half way down the slider sounds like half as loud and the bottom is silence.
  setLevels(radio, score, fx = this.fxLevel ?? 1) { this.radioLevel = radio; this.scoreLevel = score; this.fxLevel = fx; if (!this.ready) return; const t = this.ctx.currentTime; this.mix(); this._radioVol.gain.setTargetAtTime(this.priority ? 0 : radio, t, .09); this._scoreVol.gain.setTargetAtTime(this._ducked && !this.priority ? 0 : score, t, 0.03); }
  // ----- speech: recorded clips on their own bus
  static key(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
  async loadVoices(url = '/voice/') { this._vurl = url; try { const r = await fetch(url + 'index.json?4'); if (r.ok) this._clips = await r.json(); } catch { /* subtitles still work */ } }
  get talking() { return performance.now() < (this._sayEnd || 0); }
  // half a tenth on top of the length marks a clip from the studio voices, which already speak at a natural pace
  quick(text, her) { const k = GameAudio.key(text), v = her && this._clips?.['f_' + k] || this._clips?.[k] || 0; return v > 0 && v % 1 === 0; }
  clipTime(text, her) { const k = GameAudio.key(text); return (her && this._clips?.['f_' + k] || this._clips?.[k] || 0) / 10; }
  _clip(text, her) {
    let k = GameAudio.key(text); if (her && this._clips?.['f_' + k]) k = 'f_' + k; const C = this._buf ||= new Map(); if (!this._clips?.[k] || !this.ready) return null;
    let p = C.get(k); if (p) { C.delete(k); C.set(k, p); return p; }
    p = fetch(`${this._vurl}${k}.mp3?3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)).catch(() => { C.delete(k); return null; });
    C.set(k, p); if (C.size > (LEAN ? 14 : 48)) C.delete(C.keys().next().value); return p;
  }
  preload(list) { for (const t of list) if (t) this._clip(t); }
  // Plays the recording of a line. Returns its length in seconds, or 0 when there is none.
  // A line nobody recorded, spoken by the voice service (api/say.js). Fetched once and kept.
  live(text, voice, sig) {
    if (!this.ready || performance.now() < (this._liveOff || 0) || navigator.onLine === false || !/[a-z\u0a80-\u0aff]/i.test(text) || text.length > 320) return null;
    const k = voice + '|' + text, C = this._buf ||= new Map(); let p = C.get(k); if (p) { C.delete(k); C.set(k, p); return p; }
    p = fetch(`/api/say?v=${voice}&t=${encodeURIComponent(text)}${sig ? '&k=' + sig : ''}`, { signal: AbortSignal.timeout?.(8000) }).then(r => { if (!r.ok) { if (r.status !== 400) this._liveOff = performance.now() + (r.status === 429 ? 6e5 : r.status === 404 || r.status === 403 ? 36e5 : 6e4); throw r.status; } return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)).catch(() => { C.delete(k); return null; });
    C.set(k, p); if (C.size > (LEAN ? 14 : 48)) C.delete(C.keys().next().value); return p;
  }
  // clip: a sound already on its way (see live); miss runs when it does not arrive
  say(text, { rate = 1, volume = 1, speed = 1, pitch = 1, tone = 'natural', clip, miss, her } = {}) {
    this.hush(); const p = clip || this._clip(text, her); if (!p) return 0; speed *= rate; rate *= pitch; const id = this._sayId, len = (clip ? .7 + text.length * .068 : this.clipTime(text, her)) / speed; this._sayEnd = performance.now() + len * 1000 + (clip ? 5000 : 600);
    p.then(b => { if (!b || id !== this._sayId || !this.ready) { if (id === this._sayId) { this._sayEnd = 0; if (!b) miss?.(); } return; } b = stretch(this.ctx, b, rate / speed); const s = this.ctx.createBufferSource(), g = gn(this.ctx, volume * 1.25); s.buffer = b; s.playbackRate.value = rate; let out = s; for (const [type, f, v, q] of TONE[tone] || []) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = v; if (q) n.Q.value = q; out.connect(n); out = n; } out.connect(g); g.connect(this.master.voice); s.start(); this._sayEnd = performance.now() + b.duration / rate * 1000 + 150; this._saySrc = s; if (this._ambNodes) this._applyAmbience(0.16); s.onended = () => { g.disconnect(); if (this._saySrc === s) { this._saySrc = null; this._sayEnd = 0; if (this._ambNodes) this._applyAmbience(0.3); } }; });
    return len;
  }
  get speaking() { return performance.now() < (this._sayEnd || 0) || !!this._speechUtter; }
  // 1 = the city at full level, 0 = silent
  bed(level) { if (!this.ready || this._bed === level) return; const down = level < (this._bed ?? 1); this._bed = level; this.master.bed.gain.setTargetAtTime(level, this.ctx.currentTime, down ? 0.06 : 0.45); }
  // music from outside the engine (the player's own files, the YouTube window) joins the radio's path: same slider, same car speakers
  musicIn(make) { if (!this.ready) return null; this._tubeIn ||= gn(this.ctx, .85); if (!this._tubeIn.on) { this._tubeIn.on = 1; this._tubeIn.connect(this._radioVol); } const n = make(this.ctx); n.connect(this._tubeIn); return n; }
  duck(on) { this._ducked = on; this.setLevels(this.radioLevel ?? 0.8, this.scoreLevel ?? 0.7); }

  setListener(x, z, yaw = 0) {
    const l = this._listener, t = performance.now() / 1000, dt = t - (l.t || 0);
    if (dt > .05) { if (dt < .5 && isFinite(x) && isFinite(z)) { l.vx = clamp((x - l.px) / dt, -90, 90); l.vz = clamp((z - l.pz) / dt, -90, 90); } else l.vx = l.vz = 0; l.t = t; l.px = x; l.pz = z; }
    if (typeof x === 'number' && isFinite(x)) l.x = x;
    if (typeof z === 'number' && isFinite(z)) l.z = z;
    if (typeof yaw === 'number' && isFinite(yaw)) l.yaw = yaw;
    if (this.ready && this._engines.size) {
      for (const h of this._engines) if (h instanceof Exhaust) { if (h.buf) h.apply(); } else if (h._nodes) this._applyEngine(h);
    }
    // Fade exterior sounds back in smoothly once the player leaves a vehicle
    if (this.ready && this.master?.ext) {
      const now = this.ctx.currentTime, inCar = now < (this._inCarUntil || 0);
      if (inCar !== !!this._inCar) {
        this._inCar = inCar;
        this.master.ext.gain.cancelScheduledValues(now);
        this.master.ext.gain.setTargetAtTime(inCar ? 0 : 1, now, inCar ? .09 : .18);
        this._applyAmbience(inCar ? .1 : .25);
      }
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
      const o = opts && typeof opts === 'object' ? opts : {}, sp = this._spatial(o.x, o.z);
      if (sp.gain < 0.0005) return;
      const ctx = this.ctx, now = ctx.currentTime + 0.006, l = this._listener, own = sp.dist < 2.5 || o.held;
      // drivers round you take turns: never more than two at once within earshot
      const busy = this._honks = (this._honks || []).filter(e => e > now);
      if (!own && sp.dist < 60 && busy.length >= 2) return;
      const bus = gn(ctx, sp.gain), lp = bq(ctx, 'lowpass', airCutoff(sp.dist), 0.6), pan = ctx.createStereoPanner(), extra = [bus, lp, pan];
      pan.pan.value = sp.pan;
      bus.connect(lp); lp.connect(pan); const place = this.sur?.on && !own && sp.dist > 2.5 ? this.sur.at(o.x - l.x, o.z - l.z) : null; if (place) { pan.pan.value = 0; pan.connect(place); extra.push(place); } else pan.connect(own ? this.master.input : this.master.ext);
      const seed = num(o.seed, 0), P = hornPlan(id, seed, dur);
      if (o.held && P.held) return this._heldHorn(P, bus, extra);
      // tall buildings downtown throw the sound back
      const echo = !own && sp.dist > 8 && Math.hypot(o.x, o.z) < 650;
      if (echo) { const d = ctx.createDelay(.5), eg = gn(ctx, .24), el = bq(ctx, 'lowpass', 1700, .6); d.delayTime.value = .11 + (sp.dist % 17) / 140; lp.connect(d); d.connect(el); el.connect(eg); eg.connect(pan); extra.push(d, eg, el); }
      let dop = null; const vx = num(o.vx, 0), vz = num(o.vz, 0);
      if (sp.dist > 2.5 && (vx || vz || l.vx || l.vz)) { const away = k => { const dx = o.x - l.x + (vx - (l.vx || 0)) * k, dz = o.z - l.z + (vz - (l.vz || 0)) * k, d = Math.hypot(dx, dz) || 1; return ((vx - (l.vx || 0)) * dx + (vz - (l.vz || 0)) * dz) / d; }; dop = [dopplerCents(away(0)), dopplerCents(away(P.length))]; }
      const voice = scheduleHorn(this._kit, bus, now, id, dur, seed, dop);
      voice.nodes.push(...extra);
      if (echo) { voice.end += .4; voice.lastSrc = null; }
      if (!own && sp.dist < 60) busy.push(voice.end);
      this._armVoice(voice);
    } catch (_) {}
  }

  // electric and pressure horns sound for as long as the button stays down
  _heldHorn(P, bus, extra) {
    const ctx = this.ctx, now = ctx.currentTime + .006, T = P.tone, v = V(), g = gn(ctx, 0), sh = ctx.createWaveShaper(), bp = bq(ctx, 'bandpass', T.bp, T.q), hp = bq(ctx, 'highpass', T.hp, .7);
    sh.curve = getDriveCurve(T.drive); sh.connect(bp); bp.connect(hp); hp.connect(g); g.connect(bus);
    for (const f of P.notes[0].f) for (const [m, k] of [[1, .6], [1.006, .35]]) { const o = osc(ctx, 'sawtooth', f * m), og = gn(ctx, k / Math.sqrt(P.notes[0].f.length)); o.connect(og); og.connect(sh); o.start(now); v.sources.push(o); v.nodes.push(og); }
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(T.peak, now + T.attack);
    v.nodes.push(g, sh, bp, hp, ...extra);
    let off = false; const stop = () => { if (off) return; off = true; clearTimeout(fuse); globalThis.removeEventListener?.('keyup', up); globalThis.removeEventListener?.('blur', stop); for (const n of ['pointerup', 'pointercancel']) globalThis.removeEventListener?.(n, lift, true); if (!this.ready) return; const t = Math.max(ctx.currentTime, now + .16); g.gain.setValueAtTime(T.peak, t); g.gain.linearRampToValueAtTime(0, t + T.release); for (const o of v.sources) o.stop(t + T.release + .02); v.end = t + T.release + .02; v.lastSrc = v.sources[0]; this._armVoice(v); };
    // the touch button sends no key event, so its own release counts too
    const up = e => { if (e.code === 'KeyH') stop(); }, lift = e => { if (e.target?.closest?.('[data-k=KeyH]')) stop(); }, fuse = setTimeout(stop, 8000);
    globalThis.addEventListener?.('keyup', up); globalThis.addEventListener?.('blur', stop); for (const n of ['pointerup', 'pointercancel']) globalThis.addEventListener?.(n, lift, true);
    return { stop };
  }

  // a long way off, a train is still loud; it only loses its edge
  _far(x, z, ref, max) { const sp = this._spatial(x, z), d = sp.dist; return { pan: sp.pan, dist: d, gain: d > max ? 0 : Math.min(1, (max - d) / (max * .25)) / (1 + Math.pow(d / ref, 1.2)) }; }
  _chain(...n) { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); return n; }

  trainHorn(pos = {}) {
    if (!this.ready || this.ctx.currentTime < (this._trainUntil || 0)) return;
    const sp = this._far(pos.x, pos.z, 90, 900); if (sp.gain <= 0) return;
    const ctx = this.ctx, now = ctx.currentTime + .02, v = V(), [bus, lp, pan] = this._chain(gn(ctx, sp.gain), bq(ctx, 'lowpass', airCutoff(sp.dist / 4), .6), ctx.createStereoPanner(), this.master.ext);
    pan.pan.value = sp.pan;
    for (const [at, len] of TRAIN_PATTERN) hornReed(ctx, v, bus, now + at, len, TRAIN_CHORD.map((f, i) => ({ f, type: 'sawtooth', gain: .28, det: (i - 2) * 3 })), { drive: 2, bp: 850, q: .4, hp: 200, peak: .5, attack: .09, release: .18 });
    v.nodes.push(bus, lp, pan); this._trainUntil = v.end; this._armVoice(v);
  }

  crossingBell(pos = {}, on = true) {
    const B = this._bells ||= new Map(), k = Math.round(pos.x / 5) + ',' + Math.round(pos.z / 5);
    if (!on) { B.delete(k); return; }
    B.set(k, { x: pos.x, z: pos.z, until: performance.now() + 90000 });
    this._bellTimer ||= setInterval(() => {
      let best = null, bg = 0; for (const [key, b] of B) { if (performance.now() > b.until) { B.delete(key); continue; } const sp = this._far(b.x, b.z, 30, 250); if (sp.gain > bg) { bg = sp.gain; best = sp; } }
      if (!B.size) { clearInterval(this._bellTimer); this._bellTimer = 0; return; }
      if (!best || !this.ready) return;
      const ctx = this.ctx, t = ctx.currentTime + .01, v = V(), [bus, pan] = this._chain(gn(ctx, best.gain), ctx.createStereoPanner(), this.master.ext); pan.pan.value = best.pan;
      for (const [f, peak, dec] of [[1046, .2, .34], [1580, .1, .22], [2240, .07, .16]]) { const o = reg(v, osc(ctx, 'sine', f)), g = reg(v, gn(ctx, 0)); perc(g.gain, t, peak, .003, dec); o.connect(g); g.connect(bus); src(v, o, t, t + dec + .03); }
      v.nodes.push(bus, pan); this._armVoice(v);
    }, 420);
  }

  // sustained machines: noise and tone beds whose loudness follows where they are
  _sustain(build) {
    const ctx = this.ctx, out = gn(ctx, 0), pan = ctx.createStereoPanner(), srcs = [], nodes = [out, pan]; out.connect(pan); pan.connect(this.master.input);
    const add = n => (nodes.push(n), n), noise = (buf, type, f, q) => { const s = ctx.createBufferSource(), b = add(bq(ctx, type, f, q)), g = add(gn(ctx, 0)); s.buffer = buf; s.loop = true; s.connect(b); b.connect(g); g.connect(out); s.start(); srcs.push(s); return { f: b.frequency, g: g.gain }; }, tone = (type, f) => { const o = osc(ctx, type, f), g = add(gn(ctx, 0)); o.connect(g); g.connect(out); o.start(); srcs.push(o); return { f: o.frequency, g: g.gain, o }; };
    const extra = build({ noise, tone, add, out, srcs });
    return { out, pan, extra, stop: () => { out.gain.setTargetAtTime(0, ctx.currentTime, .1); setTimeout(() => { for (const s of srcs) { try { s.stop(); } catch (_) {} s.disconnect(); } for (const n of nodes) n.disconnect(); }, 600); } };
  }

  _plane(build, shape) {
    let b = null, dead = false;
    return {
      set: p => { if (dead || !this.ready) return; b ||= this._sustain(build); const now = this.ctx.currentTime, x = num(p.x, this._listener.x), z = num(p.z, this._listener.z), sp = this._spatial(x, z), d = Math.hypot(sp.dist, num(p.y, 0)); b.pan.pan.setTargetAtTime(sp.pan, now, .1); b.out.gain.setTargetAtTime(d > 1500 ? 0 : 1 / (1 + Math.pow(d / 70, 1.25)), now, .1); shape(b.extra, clamp(num(p.rpm ?? p.rpm0to1, 0), 0, 1), clamp(num(p.throttle, 0), 0, 1), now); },
      stop: () => { dead = true; b?.stop(); b = null; },
    };
  }
  jetEngine() {
    return this._plane(({ noise, tone }) => ({ roar: noise(this._brown, 'lowpass', 400, .7), rush: noise(this._noise, 'bandpass', 1500, .6), a: tone('sine', 1200), c: tone('sine', 1900) }),
      (e, r, th, t) => { const st = (p, v) => p.setTargetAtTime(v, t, .25); st(e.a.f, 900 + 3100 * r); st(e.c.f, 1360 + 4200 * r); st(e.a.g, .02 + .03 * r); st(e.c.g, .008 + .018 * r); st(e.roar.f, 180 + 900 * th); st(e.roar.g, .12 + .5 * th); st(e.rush.f, 900 + 2000 * r); st(e.rush.g, .03 + .12 * th); });
  }
  propEngine() {
    return this._plane(({ noise, tone, add, srcs }) => { const a = tone('sawtooth', 40), c = tone('square', 80), wash = noise(this._brown, 'lowpass', 500, .7), lfo = osc(this.ctx, 'sine', 20), depth = add(gn(this.ctx, .08)); lfo.connect(depth); depth.connect(wash.g); lfo.start(); srcs.push(lfo); return { a, c, wash, lfo: lfo.frequency }; },
      (e, r, th, t) => { const st = (p, v) => p.setTargetAtTime(v, t, .15), f = 34 + 66 * r; st(e.a.f, f); st(e.c.f, f * 2.01); st(e.a.g, .1 + .16 * th); st(e.c.g, .03 + .07 * th); st(e.wash.f, 350 + 900 * r); st(e.wash.g, .1 + .2 * th); st(e.lfo, f / 2); });
  }

  // wheels on rail joints; call it while a train is near and it fades by itself when you stop
  trainRun(pos = {}, speed = 0) {
    if (!this.ready) return;
    const ctx = this.ctx, now = ctx.currentTime, v = Math.min(1, Math.abs(speed) / 25), sp = this._far(pos.x, pos.z, 25, 350);
    const b = this._run ||= this._sustain(({ noise }) => ({ low: noise(this._brown, 'lowpass', 220, .8), hiss: noise(this._noise, 'bandpass', 2400, .7) }));
    if (!b._ext && this.master?.ext) { b._ext = 1; b.pan.disconnect(); b.pan.connect(this.master.ext); }
    b.pan.pan.setTargetAtTime(sp.pan, now, .1);
    for (const [p, to] of [[b.out.gain, sp.gain * v], [b.extra.low.g, .9], [b.extra.hiss.g, .05]]) { p.cancelScheduledValues(now); p.setTargetAtTime(to, now, .15); }
    b.out.gain.setTargetAtTime(0, now + .7, .3);
    if (v > .05 && sp.gain > .01 && now >= (this._clack || 0)) { this._clack = now + clamp(12 / Math.max(1, Math.abs(speed)), .3, 2); this.sfx('thump', pos); setTimeout(() => this.sfx('thump', pos), 110); }
  }

  // the driver's seat of a closed car: its own surround system; anywhere else plain stereo
  seat(on, yaw = 0, head = 0, x = 0, z = 0) { if (!this.ready || !this.sur) return; if (on) this.sur.spot(x, z); this.sur.set(on, yaw, head); }
  setBass(v) { this.bassLevel = v; if (this.ready) this.sur?.bass(v); }
  // inside a closed car the street is muffled; 0 is out in the open
  setCabin(k) { this._cabinAmb = clamp(num(k, 0), 0, 1); this._applyCabin(0.12); }
  _applyCabin(tau = 0.12) {
    if (!this.ready) return;
    if (this._under) {
      this._cabin = -1;
      try { this.master.cab.frequency.setTargetAtTime(380, this.ctx.currentTime, 0.05); } catch (_) {}
      return;
    }
    const car = performance.now() < (this._cabinUntil || 0) ? (this._carCabin || 0) : 0;
    const k = Math.max(this._cabinAmb || 0, car);
    if (k === this._cabin) return; this._cabin = k;
    try { this.master.cab.frequency.setTargetAtTime(20000 * Math.pow(1400 / 20000, k), this.ctx.currentTime, tau); } catch (_) {}
  }

  // Update lake shore ambience (lapping waves + light wind over water), stereo pan, and underwater muffle/rumble.
  setWater(s = {}) {
    this._waterState = s;
    if (!this.ready || !this._waterNodes) return;
    const w = this._waterNodes, ctx = this.ctx, now = ctx.currentTime;
    const under = !!s.under;
    const wasUnder = !!this._under;
    this._under = under;
    if (under !== wasUnder) {
      this._cabin = -999; // force immediate frequency update
      this._applyCabin(under ? 0.05 : 0.04);
    }
    const d = typeof s.d === 'number' && isFinite(s.d) ? s.d : 999;
    const winter = !!s.winter;
    // Smooth falloff: silent beyond 45 m, clear near shore (e.g. 5 m)
    const prox = winter || under ? 0 : Math.pow(clamp(1 - d / 45, 0, 1), 1.6);
    const lapTarget = prox * 0.24;
    const windTarget = prox * 0.08;
    const underTarget = under ? 0.34 : 0;
    w.lapGain = lapTarget;
    w.windGain = windTarget;
    w.underGain = underTarget;
    w.prox = prox;
    let panVal = 0;
    if (prox > 0.001 && s.x != null && s.z != null) {
      const sp = this._spatial(s.x, s.z);
      panVal = sp.pan;
    }
    w.pan.pan.setTargetAtTime(panVal, now, 0.12);
    w.gLap.gain.setTargetAtTime(lapTarget, now, 0.18);
    w.dLap.gain.setTargetAtTime(lapTarget * 0.45, now, 0.18);
    w.gWind.gain.setTargetAtTime(windTarget, now, 0.2);
    w.gUnder.gain.setTargetAtTime(underTarget, now, under ? 0.06 : 0.05);
    // single slaps of water on the shore, only close to it: what tells it apart from wind
    if (prox > .25 && now >= (this._lapT || 0)) {
      this._lapT = now + .5 + Math.random() * 1.6;
      const n = ctx.createBufferSource(), f = bq(ctx, 'bandpass', 380 + Math.random() * 700, 1.3), g = gn(ctx, 0), at = now + .01;
      n.buffer = this._noise; f.frequency.setValueAtTime(f.frequency.value, at); f.frequency.exponentialRampToValueAtTime(f.frequency.value * .45, at + .3);
      perc(g.gain, at, prox * prox * (.05 + Math.random() * .08), .05, .34);
      n.connect(f); f.connect(g); g.connect(w.pan);
      const v = V(); v.nodes.push(n, f, g); src(v, n, at, at + .45, Math.random() * 1.5);
      this._armVoice(v);
    }
    if (under && now >= (this._bubPopT || 0)) {
      this._bubPopT = now + 0.18 + Math.random() * 0.35;
      const o = osc(ctx, 'sine', 240 + Math.random() * 260), g = gn(ctx, 0);
      o.frequency.exponentialRampToValueAtTime(620 + Math.random() * 380, now + 0.07);
      perc(g.gain, now, 0.06, 0.005, 0.075);
      o.connect(g); g.connect(this.master.bed);
      const v = V(); v.nodes.push(o, g); src(v, o, now, now + 0.1);
      this._armVoice(v);
    }
  }

  // 3D synthesised bird calls: 'crow', 'gull', 'goose', 'song'
  birdCall(kind, x, z) {
    if (!this.ready || this._inCar || this._under) return;
    const sp = this._spatial(x, z);
    if (sp.gain < 0.02) return;
    const ctx = this.ctx, t = ctx.currentTime + 0.01;
    const v = V(), pan = reg(v, ctx.createStereoPanner()), bus = reg(v, gn(ctx, sp.gain * 0.7));
    pan.pan.value = sp.pan;
    bus.connect(pan); pan.connect(this.master.ext);
    const rand = Math.random;
    if (kind === 'crow') {
      const n = rand() < 0.45 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const at = t + i * 0.36;
        const o = reg(v, osc(ctx, 'sawtooth', 680 + rand() * 80));
        o.frequency.setValueAtTime(720 + rand() * 60, at);
        o.frequency.exponentialRampToValueAtTime(510 + rand() * 40, at + 0.26);
        const bp = reg(v, bq(ctx, 'bandpass', 1200, 1.8)), g = reg(v, gn(ctx, 0));
        perc(g.gain, at, 0.08, 0.018, 0.25);
        o.connect(bp); bp.connect(g); g.connect(bus); src(v, o, at, at + 0.29);
      }
    } else if (kind === 'gull') {
      const f0 = 1550 + rand() * 250;
      const o = reg(v, osc(ctx, 'triangle', f0));
      o.frequency.setValueAtTime(f0 * 0.88, t);
      o.frequency.exponentialRampToValueAtTime(f0 * 1.18, t + 0.14);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.76, t + 0.48);
      const bp = reg(v, bq(ctx, 'bandpass', f0 * 1.1, 1.4)), g = reg(v, gn(ctx, 0));
      perc(g.gain, t, 0.075, 0.04, 0.46);
      o.connect(bp); bp.connect(g); g.connect(bus); src(v, o, t, t + 0.52);
    } else if (kind === 'goose') {
      for (let i = 0; i < 2; i++) {
        const at = t + i * 0.22;
        const f = 310 + rand() * 35;
        const o = reg(v, osc(ctx, 'sawtooth', f));
        o.frequency.setValueAtTime(f * 0.9, at);
        o.frequency.exponentialRampToValueAtTime(f * 1.2, at + 0.09);
        o.frequency.exponentialRampToValueAtTime(f * 0.85, at + 0.17);
        const bp = reg(v, bq(ctx, 'bandpass', 780, 2.2)), g = reg(v, gn(ctx, 0));
        perc(g.gain, at, 0.07, 0.012, 0.16);
        o.connect(bp); bp.connect(g); g.connect(bus); src(v, o, at, at + 0.2);
      }
    } else {
      const f = 2600 + rand() * 1900, n = 2 + Math.floor(rand() * 3);
      for (let i = 0; i < n; i++) {
        const at = t + i * (0.09 + rand() * 0.05), o = reg(v, osc(ctx, 'sine', f)), g = reg(v, gn(ctx, 0));
        o.frequency.setValueAtTime(f * (0.85 + rand() * 0.2), at);
        o.frequency.exponentialRampToValueAtTime(f * (1.05 + rand() * 0.3), at + 0.06);
        perc(g.gain, at, 0.025, 0.01, 0.06);
        o.connect(g); g.connect(bus); src(v, o, at, at + 0.09);
      }
    }
    this._armVoice(v);
  }

  // the player's own car: smooth surface-aware real skid loops, deep natural air rush & tyre roar, brakes, indicator.
  drive(s = {}) {
    if (!this.ready) return;
    const ctx = this.ctx, now = ctx.currentTime;
    this._inCarUntil = now + .35;
    if (!this._inCar && this.master?.ext) {
      this._inCar = true;
      this.master.ext.gain.cancelScheduledValues(now);
      this.master.ext.gain.setTargetAtTime(0, now, .09);
      this._applyAmbience(.1);
    }
    loadCrashes(ctx);
    const v = Math.abs(num(s.speed, 0)); this._drvSpeed = v;
    const slip = Math.max(0, num(s.slip, 0));
    const sf = String(s.surface || 'road');
    const wet = sf === 'water' || num(s.wet, 0) > .2;
    const snow = !wet && (sf === 'snow' || sf === 'ice' || (s.snow ?? SZ.sno.value) > .4);
    const gravel = !wet && !snow && /grass|dirt|gravel|park|sand/.test(sf);
    const skidKind = snow ? 'snow' : gravel ? 'gravel' : 'asphalt';
    const b = this._drv ||= this._sustain(({ noise }) => ({
      tyre: noise(this._brown, 'bandpass', 240, .65),
      tyreHi: noise(this._noise, 'bandpass', 920, .55),
      crunch: noise(this._noise, 'bandpass', 1400, .9),
      wind: noise(this._brown, 'lowpass', 280, .5),
      windAir: noise(this._noise, 'bandpass', 480, .55),
      skidFb: noise(this._noise, 'bandpass', 1450, 2.2),
    }));
    // In the cockpit view everything on the world bus (engine included) goes through a low-pass and the wind drops
    const cabin = !!s.cabin;
    this._carCabin = cabin ? 0.85 : 0; this._cabinUntil = performance.now() + 650; this._applyCabin(0.14);
    const k = clamp(v / 70, 0, 1);
    const hi = clamp((v - 16.7) / 42, 0, 1); // air rush builds from about 60 km/h
    const roll = clamp(v / 22, 0, 1);
    const windMul = cabin ? 0.3 : 1;
    const set = (p, to, tau = .09) => { p.cancelScheduledValues(now); p.setTargetAtTime(to, now, tau); p.setTargetAtTime(0, now + .35, .14); };
    b.out.gain.cancelScheduledValues(now); b.out.gain.setValueAtTime(1, now);
    // Tyre roar: dry road low rumble + patterned hiss, wet road louder spray/hiss, snow a covered rumble with a cold crunch,
    // gravel grit. All grow with speed; each surface has its own band and balance.
    b.extra.tyre.f.setTargetAtTime(wet ? 520 : snow ? 300 : gravel ? 420 : 140 + 220 * k, now, .12);
    set(b.extra.tyre.g, roll * ((wet ? .034 : snow ? .02 : gravel ? .03 : .024) + (wet ? .085 : snow ? .05 : gravel ? .07 : .062) * hi));
    b.extra.tyreHi.f.setTargetAtTime(wet ? 1900 + 700 * k : snow ? 1000 : gravel ? 1500 : 700 + 650 * k, now, .12);
    set(b.extra.tyreHi.g, roll * (wet ? .03 + .04 * hi : snow ? .012 : gravel ? .02 : .006 + .022 * hi) * (cabin ? .55 : 1));
    b.extra.crunch.f.setTargetAtTime(snow || gravel ? (snow ? 820 + 700 * roll : 1250 + 500 * roll) : 1400, now, .15);
    set(b.extra.crunch.g, (snow || gravel) ? clamp((v - 1.5) / 14, 0, 1) * (snow ? .034 + .03 * hi : .03) * (cabin ? .5 : 1) : 0);
    // Wind noise from the mirrors and pillars
    b.extra.wind.f.setTargetAtTime(160 + 360 * hi + 110 * k, now, .15);
    set(b.extra.wind.g, (hi * hi * .15 + k * .014) * windMul);
    b.extra.windAir.f.setTargetAtTime(320 + 620 * hi, now, .15);
    set(b.extra.windAir.g, hi * hi * .042 * windMul * (cabin ? .7 : 1));
    // Real continuous drift/skid loop chosen by surface (asphalt / gravel / snow)
    const skAmt = num(s.burn, 0) * .8 + clamp((slip - 1.35) / 5.5, 0, 1) * clamp((v - 2.2) / 6, 0, 1) + (s.brake && v > 4 && !wet ? .28 * clamp(v / 14, 0, 1) : 0);
    const skVol = clamp(skAmt, 0, 1) * (wet ? .35 : snow ? .55 : gravel ? .65 : 1);
    const skBuf = loadSkid(ctx, skidKind);
    const skm = this._skid ||= { cur: null, src: {}, g: {} };
    for (const kind of ['asphalt', 'gravel', 'snow']) {
      if (skidBufs[kind] && !skm.src[kind]) {
        const ss = ctx.createBufferSource(), sg = gn(ctx, 0), sf2 = bq(ctx, 'lowpass', kind === 'asphalt' ? 4200 : 2800, .6);
        ss.buffer = skidBufs[kind]; ss.loop = true; ss.connect(sf2); sf2.connect(sg); sg.connect(b.out); ss.start(now, Math.random() * Math.max(.1, skidBufs[kind].duration));
        skm.src[kind] = ss; skm.g[kind] = sg;
      }
      if (skm.g[kind]) {
        const on = kind === skidKind ? skVol * (kind === 'asphalt' ? .26 : .30) : 0;
        set(skm.g[kind].gain, on, .065);
        skm.src[kind].playbackRate.setTargetAtTime(clamp(.78 + k * .48 + slip * .03, .7, 1.45), now, .08);
      }
    }
    // Filtered fallback noise only until the real skid recording finishes loading
    b.extra.skidFb.f.setTargetAtTime(snow ? 850 + k * 450 : gravel ? 1200 + k * 700 : 1250 + slip * 80, now, .08);
    set(b.extra.skidFb.g, skBuf ? 0 : skVol * .09, .06);
    if (s.ind && now >= (this._tick || 0)) { this._tick = now + .38; this.sfx('tick'); }
    if (s.bump && now >= (this._bumpT || 0)) { this._bumpT = now + .25; this.sfx('thump'); }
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
      // voice cap: the oldest one-shot gives way, so busy moments never pile up nodes
      const cap = this._voiceCap || (this._voiceCap = LEAN || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) ? 12 : 24);
      if (this._voices.size >= cap) { for (const e of this._voices) { try { e.cleanup(); } catch (_) {} break; } }
      const ctx = this.ctx, now = ctx.currentTime + 0.006;
      const bus = gn(ctx, sp.gain), pan = ctx.createStereoPanner();
      pan.pan.value = sp.pan; const place = this.sur?.on && sp.dist > 3 ? this.sur.at(o.x - this._listener.x, o.z - this._listener.z) : null;
      bus.connect(pan); if (place) { pan.pan.value = 0; pan.connect(place); } else pan.connect(this.master.input);
      let motion;
      if (name.startsWith('step_')) {
        const v = Math.hypot(num(o.vx, 0), num(o.vz, 0)), land = !!o.rag;
        motion = { mode: land ? 'land' : v > 3.4 ? 'run' : 'walk', gain: num(o.intensity, 1) * (o.rag && o.rag.lie > 1.2 ? 1.12 : 1) };
      }
      const voice = scheduleSfx(this._kit, bus, now, name, o.intensity ?? o.v ?? (name === 'crash' && sp.dist < 5 ? clamp((this._drvSpeed || 5) / 22, .18, 1) : undefined), motion);
      voice.nodes.push(bus, pan); if (place) voice.nodes.push(place);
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

  engine(id, noLoop = false) {
    if (!noLoop && SOUNDS.includes(id)) {
      const fb = /truck|bus|tempo|plow/.test(id) ? 'truck' : /rickshaw/.test(id) ? 'rickshaw' : /scooter/.test(id) ? 'scooter' : /bullet|chakdo|bike/.test(id) ? 'bike' : 'car';
      const e = new Exhaust(this, id, this.engine(fb, true)); this._engines.add(e); const stop = e.stop.bind(e); e.stop = () => { this._engines.delete(e); stop(); }; return e;
    }
    const key = normalizeEngineId(id);
    const spec = ENGINE_SPEC[key];
    const self = this;
    const h = {
      id: key,
      _spec: spec,
      _p: { rpm: 0.12, throttle: 0, x: this._listener.x, z: this._listener.z },
      _nodes: null,
      _stopped: false,
      mod(o) { h._mod = { ...h._mod, ...o }; if (h._nodes?.p && o?.own !== undefined) { try { h._nodes.p.disconnect(); h._nodes.p.connect(h._mod.own ? self.master.input : self.master.ext); } catch (_) {} } },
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
      o1.connect(flt); o2.connect(flt); ns.connect(flt); flt.connect(g); g.connect(p); p.connect(h._mod?.own ? this.master.input : this.master.ext);
      const ind = bq(ctx, 'bandpass', 1200, 1.6), gi = gn(ctx, 0); ns.connect(ind); ind.connect(gi); gi.connect(p);
      const now = ctx.currentTime;
      o1.start(now); o2.start(now); ns.start(now, Math.random() * 1.0);
      h._nodes = { o1, o2, ns, flt, g, p, ind, gi };
      this._applyEngine(h, true);
    } catch (_) { h._nodes = null; }
  }

  _applyEngine(h, hard = false) {
    if (!h._nodes || !this.ready) return;
    try {
      const now = this.ctx.currentTime, n = h._nodes, q = h._p, spec = h._spec, tau = hard ? 0.01 : 0.045;
      const thr = q.throttle, dt = clamp(now - (h._t ?? now), 0, .1); h._t = now;
      if (q.rpm < (h._want ?? 0) - .12 && thr > .3) h._dip = now + .13;
      h._want = q.rpm; const rpm = h._rpm = hard || h._rpm === undefined ? q.rpm : h._rpm + (q.rpm - h._rpm) * (1 - Math.exp(-dt * 16));
      const f = lerp(spec.f0, spec.f1, Math.pow(rpm, 1.15));
      const cut = spec.cut * (h._mod?.loud ?? 1) * (0.6 + 0.62 * rpm + 0.36 * thr);
      const sp = this._spatial(q.x, q.z);
      const vol = 0.55 * (h._mod?.loud ?? 1) * spec.gain * sp.gain * (0.055 + 0.09 * thr + 0.06 * rpm) * (now < (h._dip || 0) ? 0.55 : 1);
      n.ind.frequency.setTargetAtTime(700 + 2600 * rpm, now, tau); n.gi.gain.setTargetAtTime(0.05 * thr * rpm * sp.gain, now, .08);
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
        for (const x of [n.flt, n.g, n.p, n.ind, n.gi]) { try { x.disconnect(); } catch (_) {} }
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
    this.setCabin(clamp(this._amb.indoor, 0, 1));
    this._applyAmbience(0.3);
    const a = this._amb;
    if (this.ready && !this._inCar && SZ.sno.value < .2 && !a.indoor && a.rain < .2 && Math.random() < .14) this._chirp();
  }

  _chirp() {
    if (this._inCar) return;
    const ctx = this.ctx, v = V(), pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - .8; pan.connect(this.master.ext); v.nodes.push(pan);
    const f = 2600 + Math.random() * 2000, n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) { const t = ctx.currentTime + .02 + i * (.09 + Math.random() * .05), o = reg(v, osc(ctx, 'sine', f)), g = reg(v, gn(ctx, 0)); o.frequency.setValueAtTime(f * (.85 + Math.random() * .2), t); o.frequency.exponentialRampToValueAtTime(f * (1.05 + Math.random() * .3), t + .06); perc(g.gain, t, .016, .012, .06); o.connect(g); g.connect(pan); src(v, o, t, t + .09); }
    this._armVoice(v);
  }

  // 12 persistent nodes: wind (noise + bandpass + gain + LFO + 2 depths),
  // traffic rumble (noise + lowpass + gain), snow hiss (noise + highpass + gain).
  _buildAmbience() {
    const ctx = this.ctx, inp = this.master.ext;
    const send = (src, filter, gain, to = inp) => { src.connect(filter); filter.connect(gain); gain.connect(to); };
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
    const roof = bq(ctx, 'bandpass', 620, 1.0), gR = gn(ctx, 0); send(snSrc, roof, gR, this.master.input);
    const crowd = bq(ctx, 'bandpass', 480, 1.4), gC = gn(ctx, 0), murmur = osc(ctx, 'sine', 3.1), dC = gn(ctx, 0); send(trSrc, crowd, gC); murmur.connect(dC); dC.connect(gC.gain);
    windSrc.start(t0); lfo.start(t0); trSrc.start(t0); snSrc.start(t0, 0.4); murmur.start(t0);
    this._ambNodes = { windSrc, trSrc, snSrc, lfo, gW, gT, gS, bp, lp, hp, dAmp, dFreq, gR, gC, dC };
    // Persistent lake shore & underwater nodes (routed to master.input so underwater muffle doesn't silence the rumble)
    const wPan = ctx.createStereoPanner();
    wPan.connect(inp);
    const lapSrc = ctx.createBufferSource(); lapSrc.buffer = this._brown; lapSrc.loop = true;
    const lapLp = bq(ctx, 'lowpass', 520, 0.7), gLap = gn(ctx, 0);
    const lapLfo = osc(ctx, 'sine', 0.22), dLap = gn(ctx, 0);
    lapLfo.connect(dLap); dLap.connect(gLap.gain);
    lapSrc.connect(lapLp); lapLp.connect(gLap); gLap.connect(wPan);
    const wwSrc = ctx.createBufferSource(); wwSrc.buffer = this._noise; wwSrc.loop = true;
    const wwBp = bq(ctx, 'bandpass', 650, 0.9), gWind = gn(ctx, 0);
    wwSrc.connect(wwBp); wwBp.connect(gWind); gWind.connect(wPan);
    const unSrc = ctx.createBufferSource(); unSrc.buffer = this._brown; unSrc.loop = true;
    const unLp = bq(ctx, 'lowpass', 140, 0.8), gUnder = gn(ctx, 0);
    unSrc.connect(unLp); unLp.connect(gUnder); gUnder.connect(this.master.bed);
    lapSrc.start(t0, 0.2); lapLfo.start(t0); wwSrc.start(t0, 0.7); unSrc.start(t0, 1.1);
    this._waterNodes = { pan: wPan, lapSrc, lapLfo, wwSrc, unSrc, gLap, dLap, gWind, gUnder, lapGain: 0, windGain: 0, underGain: 0, prox: 0 };
    this._applyAmbience(0.02);
  }

  _applyAmbience(tau = 0.25) {
    const n = this._ambNodes;
    if (!this.ready || !n) return;
    try {
      const a = this._amb, now = this.ctx.currentTime, inCar = !!this._inCar, damp = inCar ? 0 : 1 - 0.8 * a.indoor;
      const winter = SZ.sno.value; let wind = a.wind * damp * (1 + .35 * winter), traffic = a.traffic * damp * damp, snow = inCar ? 0 : a.snow * (1 - 0.7 * a.indoor);
      // a soft bed duck under speech, and a little room: more between tall buildings downtown and indoors
      const duck = this.speaking ? 0.48 : 1;
      wind *= duck; traffic *= duck; snow *= duck; const rainD = (inCar ? 0 : (a.rain || 0) * (1 - 0.6 * a.indoor)) * duck;
      const urban = clamp(1 - Math.hypot(this._listener.x, this._listener.z) / 650, 0, 1);
      if (this.master?.revWet) this.master.revWet.gain.setTargetAtTime(clamp(inCar ? 0.05 : 0.06 + 0.2 * urban * (1 - 0.7 * a.indoor) + 0.22 * a.indoor, 0, 0.4) * (this.speaking ? 0.6 : 1), now, 0.3);
      const st = (p, v) => p.setTargetAtTime(v, now, tau);
      st(n.gW.gain, wind * 0.2);
      st(n.dAmp.gain, wind * 0.13);
      st(n.dFreq.gain, wind * 170);
      st(n.bp.frequency, 340 + wind * 190 + (1 - a.indoor) * 40);
      st(n.gT.gain, traffic * 0.24);
      st(n.lp.frequency, 150 + traffic * 110 - a.indoor * 60);
      st(n.gS.gain, Math.max(snow * 0.035, rainD * 0.13));
      st(n.hp.frequency, rainD > 0.05 ? 1500 - a.indoor * 500 : 4200);
      st(n.gR.gain, (inCar ? (a.rain || 0) * 0.045 : a.indoor > 0 ? (a.rain || 0) * 0.16 : 0) * duck);
      const shop = !inCar && a.indoor >= 1 ? 1 : 0; st(n.gC.gain, shop * 0.12); st(n.dC.gain, shop * 0.06);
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
        if (loop.kind === 'score' && loop.step % (loop.spec.bars || 8) === 0 && loop.spec !== SCORE_SPECS[this._musicState]) {
          this._startScore(loop.nextTime, Math.floor(loop.step / (loop.spec.bars || 8)));
          return;
        }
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
      this._radioPlay(next); this._syncMix();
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
      this._radioLoop = null; this.mix();
      const bag = prev.bag, now = this.ctx.currentTime;
      try {
        this._radioBus.gain.cancelScheduledValues(now);
        this._radioBus.gain.setTargetAtTime(0.0001, now, 0.035);
      } catch (_) {}
      setTimeout(() => { for (const w of bag) disposeVoice(w); bag.length = 0; }, 160);
    }
    if (this._wantScore) this._syncMix();
  }

  _radioPlay(index) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const idx = ((index % STATIONS.length) + STATIONS.length) % STATIONS.length;
    const prev = this._radioLoop;
    if (prev) {
      if (prev.timer) clearInterval(prev.timer);
      prev.timer = null;
      this._radioLoop = null; this.mix();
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
        this._radioLoop = loop; this.mix();
        this._startLoop(loop);
      } catch (_) {}
    }, prev ? 110 : 0);
  }

  /* -------------------------------------------------------------- adaptive score */

  cue(id) { if (this.ready) sting(this._kit, this._stingBus, id); }

  musicState(state, priority = false) {
    if (!Object.hasOwn(SCORE_SPECS, state)) return;
    this._musicState = state;
    this.priority = priority;
    this._wantScore = true;
    if (this.ready) this._syncMix();
  }

  _syncMix() {
    this.setLevels(this.radioLevel ?? .8, this.scoreLevel ?? .7);
    if (this._radioIndex >= 0 && !this.priority) this._pauseScore();
    else if (this._wantScore && !this._scoreLoop) this._startScore();
  }

  _startScore(at = this.ctx.currentTime + .1, bar = 0) {
    const ctx = this.ctx, spec = SCORE_SPECS[this._musicState];
    this._pauseScore(at);
    const fade = gn(ctx, 0);
    fade.connect(this._scoreVol);
    fade.gain.setValueAtTime(0, at);
    fade.gain.linearRampToValueAtTime(spec.level, at + .23);
    const loop = { kind:'score', spec, fade, bus:channel(ctx, fade), bag:[],
      step:bar*(spec.bars || 8), nextTime:at, timer:null };
    this._scoreLoop = loop;
    this._startLoop(loop);
  }

  _pauseScore(at = this.ctx.currentTime) {
    const prev = this._scoreLoop;
    if (!prev) return;
    clearInterval(prev.timer);
    this._scoreLoop = null;
    prev.fade.gain.cancelAndHoldAtTime?.(at);
    prev.fade.gain.setTargetAtTime(0, at, .105);
    setTimeout(() => {
      prev.fade.disconnect();
      for (const w of prev.bag) disposeVoice(w);
    }, 1050);
  }

  /* -------------------------------------------------------------------- speech */

  // Speech engines read stray punctuation aloud ("exclamation mark"), so only letters, marks, digits and spaces reach them.
  static spoken(text) {
    const t = String(text).replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
    return t;
  }
  hush() { this._sayId = (this._sayId || 0) + 1; this._sayEnd = 0; try { this._saySrc?.stop(); } catch (_) {} this._saySrc = null; try { globalThis.speechSynthesis?.cancel(); } catch (_) {} }

  // Reads a line nobody has recorded, for answers made up on the spot. Returns roughly how long it takes, or 0 without a fitting voice.
  tts(text, { pitch = 1, rate = 1, volume = 1, female } = {}) {
    try {
      const syn = globalThis.speechSynthesis, V = syn?.getVoices?.() || [], at = l => V.filter(v => String(v.lang).toLowerCase().replace('_', '-').startsWith(l)); if (!syn) return 0;
      const guj = /[\u0a80-\u0aff]/.test(text), gu = guj && at('gu')[0], v = gu || (guj ? at('hi') : [...at('en-in'), ...at('en')]).sort((a, b) => /google|premium|enhanced/i.test(b.name) - /google|premium|enhanced/i.test(a.name))[0]; if (!v) return 0;
      // Hindi voices read Gujarati well once the letters are Devanagari; the two scripts line up one to one
      let say = GameAudio.spoken(text).slice(0, 400); if (guj && !gu) say = say.replace(/[\u0a80-\u0aff]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x180));
      this.hush(); const id = this._sayId, u = new SpeechSynthesisUtterance(say), len = 1 + say.length * .078 / rate; u.voice = v; u.lang = v.lang; u.pitch = clamp(pitch * (female ? 1.08 : .74), .1, 2); u.rate = clamp(rate, .6, 1.5); u.volume = clamp(volume, 0, 1);
      this._sayEnd = performance.now() + len * 1000 + 400; u.onend = u.onerror = () => { if (this._sayId === id) this._sayEnd = 0; }; this._speechUtter = u; syn.speak(u); return len;
    } catch (_) { return 0; }
  }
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
      clearInterval(this._bellTimer); this._bellTimer = 0; this._run?.stop(); this._drv?.stop(); this._run = this._drv = null;
      if (this._skid) { for (const s of Object.values(this._skid.src)) { try { s.stop(); s.disconnect(); } catch (_) {} } for (const g of Object.values(this._skid.g)) { try { g.disconnect(); } catch (_) {} } this._skid = null; }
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
      scheduleHorn(kit, bus, t0, id, num(o.dur, 0), num(o.seed, 0));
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
      if (movements[id]) await loadInstruments(kit);
      const gain = gn(ctx, st.level), bus = channel(ctx, gain);
      gain.connect(master.input);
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

// Offline test hooks (shots/studio/sound/measure.mjs); not used by the game.
export const __stepTest = { buildMaster, loadSteps, stepBufs, playStep, makeNoise, makeBrownNoise, voice: V, surface: stepSurface, logSteps(on) { stepLogOn = !!on; if (on) stepLog.length = 0; }, stepLog };
