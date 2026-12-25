// The car's own sound system, heard from inside a closed car. Virtual speakers sit at fixed places in the
// cabin and are rendered for two ears (HRTF), so turning the head leaves the music where it is. Three inputs:
//   music: seven speakers round the cabin, four in the roof and a subwoofer with its own amplifier (the 7.1.4 layout)
//   fx:    the car itself: engine from the front, exhaust from behind
//   at():  one sound in the street, placed where it really is, outside the glass
// Nothing in that room changes while you sit still, so it is not worked out live: it is rendered once, away from the sound
// thread, into a short recording of itself (what each ear gets from the left and the right channel) and then played as a
// single filter. Same sound, about a tenth of the work, which keeps clicks and static out when the game is busy.
const SPK = { // x right, y up, z back, in metres from the driver's head: seven round the cabin, four overhead
  FL: [-.55, -.12, -.85], C: [.38, -.18, -.95], FR: [1.15, -.12, -.8],
  SL: [-.62, -.25, .12], SR: [1.2, -.25, .15], RL: [-.5, 0, 1.25], RR: [1.15, 0, 1.25],
  TL: [-.4, .7, -.45], TR: [1, .7, -.45], UL: [-.4, .7, .6], UR: [1, .7, .6],
};
const curve = k => { const n = 1024, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; a[i] = Math.tanh(x * k + .16) - Math.tanh(.16); } return a; };
const kit = ctx => {
  const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const f = (type, hz, q, to, db) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; if (db) n.gain.value = db; if (to) n.connect(to); return n; };
  const dl = (s, to) => { const n = ctx.createDelay(.1); n.delayTime.value = s; n.connect(to); return n; };
  const split = from => { const s = ctx.createChannelSplitter(2), st = ctx.createGain(); st.channelCount = 2; st.channelCountMode = 'explicit'; from.connect(st); st.connect(s); return s; };
  return { g, f, dl, split };
};
const place = (ctx, [x, y, z]) => { const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.rolloffFactor = 0; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); return p; };
// the rooms: what a sound going in at `inp` does on its way to the ears
const ROOM = {
  music(ctx, inp, P, out) {
    const { g, f, dl, split } = kit(ctx); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    // everything above it: a clean middle, open highs
    const eq = f('highshelf', 7800, .7, null, 3.2), cut = f('peaking', 310, .9, eq, -2.5), pres = f('peaking', 3100, .8, cut, 1.2), hp = f('highpass', 90, .707, f('highpass', 90, .707, pres)); inp.connect(hp);
    const m = split(eq), L = g(1), R = g(1); m.connect(L, 0); m.connect(R, 1);
    L.connect(g(.64, P.FL)); R.connect(g(.64, P.FR)); L.connect(g(.19, P.C)); R.connect(g(.19, P.C));
    // What differs between left and right is the room of the recording: that goes round and above the listener. Each
    // pair is smeared a little in phase, so the back and the roof wrap round instead of sounding like four more boxes.
    const sL = g(1), sR = g(1), smear = (hz, to) => { let n = to; for (const k of [1, 2.7, 6.1]) n = f('allpass', hz * k, .6, n); return n; }; L.connect(sL); R.connect(g(-.66, sL)); R.connect(sR); L.connect(g(-.66, sR));
    for (const [s, d, side, rear, top, up, a] of [[sL, L, P.SL, P.RL, P.TL, P.UL, 1], [sR, R, P.SR, P.RR, P.TR, P.UR, 1.31]]) {
      s.connect(dl(.007 * a, smear(420 * a, g(.5, side)))); d.connect(g(.2, side)); const back = dl(.015 * a, smear(310 * a, f('lowpass', 7500, .6, g(.52, rear)))); s.connect(back); d.connect(g(.45, back));
      { const hi = f('highpass', 1800, .6, g(1)); s.connect(hi); d.connect(g(.22, hi)); hi.connect(dl(.010 * a, g(.42, top))); hi.connect(dl(.019 * a, smear(900 * a, g(.36, up)))); }
    }
    // leather, glass and carpet: the first bounces off the side windows and the roof, then a very short dark tail
    { const n = Math.floor(ctx.sampleRate * .19), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const a = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((rnd() * 2 - 1) - y) * (.75 - .5 * t); a[i] = i < ctx.sampleRate * .009 ? 0 : y * .8 * Math.pow(1 - t, 3.4); } for (const [ms, v] of c ? [[2.6, .5], [4.9, -.38], [7.7, .26], [11.3, -.2]] : [[3.4, .5], [5.6, -.36], [8.9, .28], [12.7, -.18]]) a[Math.floor(ms / 1000 * ctx.sampleRate)] += v; } const cv = ctx.createConvolver(); cv.buffer = b; cv.connect(g(.2, out)); eq.connect(cv); }
  },
  fx(ctx, inp, P) {
    const { g, f, dl, split } = kit(ctx), e = split(inp), eL = g(1), eR = g(1); e.connect(eL, 0); e.connect(eR, 1);
    eL.connect(g(.5, P.FL)); eR.connect(g(.5, P.FR)); eL.connect(g(.22, P.SL)); eR.connect(g(.22, P.SR));
    const ex = f('lowpass', 1500, .6, dl(.008, g(1))); const exo = g(.42); ex.connect(exo); exo.connect(P.RL); exo.connect(P.RR); eL.connect(ex); eR.connect(ex);
  },
};
const LONG = { music: .26, fx: .09 }, STEP = .3;
// one room as heard from a seat with the head turned: a click in the left channel, then one in the right
async function record(kind, rate, x, z, head) {
  const n = Math.ceil(LONG[kind] * rate), c = new (globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext)(2, n * 2, rate), b = c.createBuffer(2, n * 2, rate); b.getChannelData(0)[0] = 1; b.getChannelData(1)[n] = 1;
  const l = c.listener, fx = -Math.sin(head), fz = -Math.cos(head); if (l.forwardX) { l.forwardX.value = fx; l.forwardZ.value = fz; } else l.setOrientation(fx, 0, fz, 0, 1, 0);
  const s = c.createBufferSource(), P = {}; s.buffer = b; for (const k in SPK) { const [a, h, d] = SPK[k]; P[k] = place(c, [a - x, h, d - z]); P[k].connect(c.destination); }
  ROOM[kind](c, s, P, c.destination); s.start(); const r = await c.startRendering(), o = c.createBuffer(4, n, rate); for (let e = 0; e < 2; e++) { const a = r.getChannelData(e); o.getChannelData(e).set(a.subarray(0, n)); o.getChannelData(2 + e).set(a.subarray(n, n * 2)); } return o;
}
export class Surround {
  constructor(ctx, bed, lean) {
    this.ctx = ctx; this.lean = lean; this.on = false; this.yaw = 0; this.sx = this.sz = 0; this.bank = new Map(); const { g, f } = kit(ctx);
    this.out = g(0, bed); this.music = g(1); this.fx = g(1); this.dryM = f('lowshelf', 95, .7, bed); this.dryG = g(1, this.dryM); this.dryF = g(1, bed);
    // The subwoofer. Lows are taken out of the small speakers (two slopes that add up flat at 90 Hz) and get their own
    // amplifier: a compressor that keeps the punch even, and gentle overtones so the notes are heard on laptop and phone speakers too.
    const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -20; cp.knee.value = 14; cp.ratio.value = 3.2; cp.attack.value = .012; cp.release.value = .16; cp.connect(this.out);
    this.sub = g(1, cp); const lfe = g(1, f('highpass', 27, .7, this.sub)), sh = ctx.createWaveShaper(); sh.curve = curve(3.4); sh.connect(f('highpass', 82, .7, f('lowpass', 260, .7, this.over = g(.3, this.out)))); lfe.connect(sh);
    const punch = f('peaking', 56, 1.1, lfe, 4), lo = f('lowpass', 90, .707, f('lowpass', 90, .707, punch)), mono = g(.7, lo); mono.channelCount = 1; mono.channelCountMode = 'explicit'; this.music.connect(mono);
    this.fx.connect(f('lowpass', 80, .8, this.rumble = g(.5, lfe))); // the engine and the bumps come up through the seat
    // the street, through closed windows
    this.street = f('lowpass', 2300, .5, this.fxVol = g(1, this.out));
  }
  // the recorded room for this seat and head position, made the first time it is asked for
  room(k) { const id = `${this.sx}|${this.sz}|${k}`; let q = this.bank.get(id); if (!q) { this.bank.set(id, q = { id }); if (this.bank.size > 24) this.bank.delete(this.bank.keys().next().value); Promise.all(['music', 'fx'].map(n => record(n, this.ctx.sampleRate, this.sx, this.sz, k * STEP))).then(b => { q.b = b; this.turn(); }, () => { q.bad = 1; this.turn(); }); } return q; }
  // moves over to the filter for where the head points now; the old one fades out and is unplugged
  turn() {
    if (!this.on) return; const want = this.room(this.k || 0), t = this.ctx.currentTime; if (want.bad) return this.fade(false); if (!want.b || this.live?.id === want.id) return;
    const { g } = kit(this.ctx), mk = (from, b) => { const c = this.ctx.createConvolver(), v = g(this.live ? 0 : 1, this.out); c.normalize = false; c.channelCount = 2; c.channelCountMode = 'explicit'; c.buffer = b; from.connect(c); c.connect(v); v.gain.setTargetAtTime(1, t, .04); return { from, c, v }; };
    this.unplug(); this.live = { id: want.id, n: [mk(this.music, want.b[0]), mk(this.fx, want.b[1])] }; this.fade(true);
  }
  unplug() { const o = this.live; this.live = null; if (!o) return; const t = this.ctx.currentTime; for (const q of o.n) q.v.gain.setTargetAtTime(0, t, .04); setTimeout(() => { for (const q of o.n) { q.from.disconnect(q.c); q.c.disconnect(); q.v.disconnect(); } }, 400); }
  fade(on) { if (on === !!this.wet) return; this.wet = on; const t = this.ctx.currentTime; for (const [n, v] of [[this.out, on ? .72 : 0], [this.dryG, on ? 0 : 1], [this.dryF, on ? 0 : 1]]) n.gain.setTargetAtTime(v, t, .09); }
  // a sound at (dx, dz) metres from the driver, in map directions
  at(dx, dz) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), d = Math.hypot(dx, dz) || 1, p = place(this.ctx, [(-dx * c + dz * s) / d * 3, .15, -(dx * s + dz * c) / d * 3]); p.connect(this.street); return p; }
  // how much bass, 0 to 1
  bass(v) { const t = this.ctx.currentTime; this.sub.gain.setTargetAtTime(.25 + v * v * 2.4, t, .05); this.over.gain.setTargetAtTime(.08 + v * .5, t, .05); this.rumble.gain.setTargetAtTime(.25 + v * .5, t, .05); this.dryM.gain.setTargetAtTime(0, t, .05); }
  // the speakers stay where they are in the car; the listener may sit in any seat: metres right of and behind the driver
  spot(x, z) { if (this.sx === x && this.sz === z) return; this.sx = x; this.sz = z; this.turn(); }
  // called every frame; `head` is how far the driver has turned, left positive
  set(on, yaw, head) {
    this.yaw = yaw; if (on !== this.on) { this.on = on; if (on) this.turn(); else { this.fade(false); this.unplug(); } }
    if (!on) head = 0; const k = Math.max(-4, Math.min(4, Math.round(head / STEP))); if (k !== (this.k || 0) && Math.abs(head / STEP - (this.k || 0)) > .65) { this.k = k; this.turn(); }
    if (Math.abs(head - (this.head ?? 9)) < .03) return; this.head = head;
    const l = this.ctx.listener, x = -Math.sin(head), z = -Math.cos(head);
    if (l.forwardX) { l.forwardX.value = x; l.forwardZ.value = z; } else l.setOrientation(x, 0, z, 0, 1, 0);
  }
}
