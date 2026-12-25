// The car's own sound system, heard from inside a closed car. Virtual speakers sit at fixed places in the
// cabin and are rendered for two ears (HRTF), so turning the head leaves the music where it is. Three inputs:
//   music: seven speakers round the cabin, four in the roof and a subwoofer with its own amplifier (the 7.1.4 layout)
//   fx:    the car itself: engine from the front, exhaust from behind
//   at():  one sound in the street, placed where it really is, outside the glass
const SPK = { // x right, y up, z back, in metres from the driver's head: seven round the cabin, four overhead
  FL: [-.55, -.12, -.85], C: [.38, -.18, -.95], FR: [1.15, -.12, -.8],
  SL: [-.62, -.25, .12], SR: [1.2, -.25, .15], RL: [-.5, 0, 1.25], RR: [1.15, 0, 1.25],
  TL: [-.4, .7, -.45], TR: [1, .7, -.45], UL: [-.4, .7, .6], UR: [1, .7, .6],
};
const curve = k => { const n = 1024, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; a[i] = Math.tanh(x * k + .16) - Math.tanh(.16); } return a; };
export class Surround {
  constructor(ctx, bed, lean) {
    this.ctx = ctx; this.lean = lean; this.on = false; this.yaw = 0;
    const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const f = (type, hz, q, to, db) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; if (db) n.gain.value = db; if (to) n.connect(to); return n; };
    const dl = (s, to) => { const n = ctx.createDelay(.1); n.delayTime.value = s; n.connect(to); return n; };
    this.out = g(0, bed); this.music = g(1); this.fx = g(1); this.dryM = f('lowshelf', 95, .7, bed); this.dryG = g(1, this.dryM); this.dryF = g(1, bed); this.pan = {};
    for (const k in SPK) { if (lean && /^[TU]/.test(k)) continue; const p = this.place(SPK[k]); p.connect(this.out); this.pan[k] = p; }
    const P = this.pan, split = (from) => { const s = ctx.createChannelSplitter(2); const st = ctx.createGain(); st.channelCount = 2; st.channelCountMode = 'explicit'; from.connect(st); st.connect(s); return s; };
    // The subwoofer. Lows are taken out of the small speakers (two slopes that add up flat at 90 Hz) and get their own
    // amplifier: a compressor that keeps the punch even, and gentle overtones so the notes are heard on laptop and phone speakers too.
    const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -20; cp.knee.value = 14; cp.ratio.value = 3.2; cp.attack.value = .012; cp.release.value = .16; cp.connect(this.out);
    this.sub = g(1, cp); const lfe = g(1, f('highpass', 27, .7, this.sub)), sh = ctx.createWaveShaper(); sh.curve = curve(3.4); sh.connect(f('highpass', 82, .7, f('lowpass', 260, .7, this.over = g(.3, this.out)))); lfe.connect(sh);
    const punch = f('peaking', 56, 1.1, lfe, 4), lo = f('lowpass', 90, .707, f('lowpass', 90, .707, punch)), mono = g(.7, lo); mono.channelCount = 1; mono.channelCountMode = 'explicit'; this.music.connect(mono);
    // everything above it: a clean middle, open highs
    const eq = f('highshelf', 7800, .7, null, 3.2), cut = f('peaking', 310, .9, eq, -2.5), pres = f('peaking', 3100, .8, cut, 1.2), hp = f('highpass', 90, .707, f('highpass', 90, .707, pres)); this.music.connect(hp);
    const m = split(eq), L = g(1), R = g(1); m.connect(L, 0); m.connect(R, 1);
    L.connect(g(.64, P.FL)); R.connect(g(.64, P.FR)); L.connect(g(.19, P.C)); R.connect(g(.19, P.C));
    // What differs between left and right is the room of the recording: that goes round and above the listener. Each
    // pair is smeared a little in phase, so the back and the roof wrap round instead of sounding like four more boxes.
    const sL = g(1), sR = g(1), smear = (hz, to) => { let n = to; for (const k of [1, 2.7, 6.1]) n = f('allpass', hz * k, .6, n); return n; }; L.connect(sL); R.connect(g(-.66, sL)); R.connect(sR); L.connect(g(-.66, sR));
    for (const [s, d, side, rear, top, up, a] of [[sL, L, P.SL, P.RL, P.TL, P.UL, 1], [sR, R, P.SR, P.RR, P.TR, P.UR, 1.31]]) {
      s.connect(dl(.007 * a, smear(420 * a, g(.5, side)))); d.connect(g(.2, side)); const back = dl(.015 * a, smear(310 * a, f('lowpass', 7500, .6, g(.52, rear)))); s.connect(back); d.connect(g(.45, back));
      if (top) { const hi = f('highpass', 1800, .6, g(1)); s.connect(hi); d.connect(g(.22, hi)); hi.connect(dl(.010 * a, g(.42, top))); hi.connect(dl(.019 * a, smear(900 * a, g(.36, up)))); }
    }
    // leather, glass and carpet: the first bounces off the side windows and the roof, then a very short dark tail
    if (!lean) { const n = Math.floor(ctx.sampleRate * .19), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const a = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((Math.random() * 2 - 1) - y) * (.75 - .5 * t); a[i] = i < ctx.sampleRate * .009 ? 0 : y * .8 * Math.pow(1 - t, 3.4); } for (const [ms, v] of c ? [[2.6, .5], [4.9, -.38], [7.7, .26], [11.3, -.2]] : [[3.4, .5], [5.6, -.36], [8.9, .28], [12.7, -.18]]) a[Math.floor(ms / 1000 * ctx.sampleRate)] += v; } const cv = ctx.createConvolver(); cv.buffer = b; cv.connect(g(.2, this.out)); eq.connect(cv); }
    // the car itself
    const e = split(this.fx), eL = g(1), eR = g(1); e.connect(eL, 0); e.connect(eR, 1);
    eL.connect(g(.5, P.FL)); eR.connect(g(.5, P.FR)); eL.connect(g(.22, P.SL)); eR.connect(g(.22, P.SR));
    const ex = f('lowpass', 1500, .6, dl(.008, g(1))); const exo = g(.42); ex.connect(exo); exo.connect(P.RL); exo.connect(P.RR); eL.connect(ex); eR.connect(ex); this.fx.connect(f('lowpass', 80, .8, this.rumble = g(.5, lfe))); // the engine and the bumps come up through the seat
    // the street, through closed windows
    this.street = f('lowpass', 2300, .5, this.fxVol = g(1, this.out));
  }
  place([x, y, z], hq = !this.lean) { const p = this.ctx.createPanner(); p.panningModel = hq ? 'HRTF' : 'equalpower'; p.distanceModel = 'linear'; p.rolloffFactor = 0; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); return p; }
  // a sound at (dx, dz) metres from the driver, in map directions
  at(dx, dz) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), d = Math.hypot(dx, dz) || 1, p = this.place([(-dx * c + dz * s) / d * 3, .15, -(dx * s + dz * c) / d * 3], true); p.connect(this.street); return p; }
  // how much bass, 0 to 1
  bass(v) { const t = this.ctx.currentTime; this.sub.gain.setTargetAtTime(.25 + v * v * 2.4, t, .05); this.over.gain.setTargetAtTime(.08 + v * .5, t, .05); this.rumble.gain.setTargetAtTime(.25 + v * .5, t, .05); this.dryM.gain.setTargetAtTime(Math.max(-3, (v - .35) * 9), t, .05); }
  // the speakers stay where they are in the car; the listener may sit in any seat: metres right of and behind the driver
  spot(x, z) { if (this.sx === x && this.sz === z) return; this.sx = x; this.sz = z; for (const k in this.pan) { const p = this.pan[k], [a, b, c] = SPK[k]; if (p.positionX) { p.positionX.value = a - x; p.positionY.value = b; p.positionZ.value = c - z; } else p.setPosition(a - x, b, c - z); } }
  // called every frame; `head` is how far the driver has turned, left positive
  set(on, yaw, head) {
    const t = this.ctx.currentTime; this.yaw = yaw;
    if (on !== this.on) { this.on = on; for (const [n, v] of [[this.out, on ? .72 : 0], [this.dryG, on ? 0 : 1], [this.dryF, on ? 0 : 1]]) n.gain.setTargetAtTime(v, t, .09); }
    if (!on) head = 0;
    if (Math.abs(head - (this.head ?? 9)) < .004) return; this.head = head;
    const l = this.ctx.listener, x = -Math.sin(head), z = -Math.cos(head);
    if (l.forwardX) { l.forwardX.setTargetAtTime(x, t, .03); l.forwardZ.setTargetAtTime(z, t, .03); } else l.setOrientation(x, 0, z, 0, 1, 0);
  }
}
