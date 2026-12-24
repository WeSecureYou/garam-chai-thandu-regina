// The car's own sound system, heard from the driver's seat only. Virtual speakers sit at fixed places in the
// cabin and are rendered for two ears (HRTF), so turning the head leaves the music where it is. Three inputs:
//   music: spread over dash, doors, rear deck and roof, with a subwoofer and a small, soft cabin around it
//   fx:    the car itself: engine from the front, exhaust from behind
//   at():  one sound in the street, placed where it really is, outside the glass
const SPK = { // x right, y up, z back, in metres from the driver's head
  FL: [-.55, -.12, -.85], C: [.38, -.18, -.95], FR: [1.15, -.12, -.8],
  SL: [-.62, -.3, .1], SR: [1.2, -.3, .15], RL: [-.45, 0, 1.25], RR: [1.1, 0, 1.25], TL: [-.35, .75, -.1], TR: [.95, .75, -.1],
};
export class Surround {
  constructor(ctx, bed, lean) {
    this.ctx = ctx; this.lean = lean; this.on = false; this.yaw = 0;
    const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const f = (type, hz, q, to, db) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; if (db) n.gain.value = db; if (to) n.connect(to); return n; };
    const dl = (s, to) => { const n = ctx.createDelay(.1); n.delayTime.value = s; n.connect(to); return n; };
    this.out = g(0, bed); this.music = g(1); this.fx = g(1); this.dryM = g(1, bed); this.dryF = g(1, bed); this.pan = {};
    for (const k in SPK) { if (lean && k[0] === 'T') continue; const p = this.place(SPK[k]); p.connect(this.out); this.pan[k] = p; }
    const P = this.pan, split = (from) => { const s = ctx.createChannelSplitter(2); const st = ctx.createGain(); st.channelCount = 2; st.channelCountMode = 'explicit'; from.connect(st); st.connect(s); return s; };
    // music: a warm, tight low end, a clean middle and open highs
    const eq = f('highshelf', 8500, .7, null, 3.5), cut = f('peaking', 330, .9, eq, -2.5), warm = f('lowshelf', 110, .7, cut, 3); this.music.connect(warm);
    const sub = f('lowpass', 85, .8, g(.75, this.out)); warm.connect(sub);
    const m = split(eq), L = g(1), R = g(1); m.connect(L, 0); m.connect(R, 1);
    L.connect(g(.62, P.FL)); R.connect(g(.62, P.FR)); L.connect(g(.2, P.C)); R.connect(g(.2, P.C));
    // what differs between left and right is the room of the recording: that goes round and above the listener
    const sL = g(1), sR = g(1); L.connect(sL); R.connect(g(-.6, sL)); R.connect(sR); L.connect(g(-.6, sR));
    for (const [s, d, side, rear, top] of [[sL, L, P.SL, P.RL, P.TL], [sR, R, P.SR, P.RR, P.TR]]) {
      s.connect(dl(.009, g(.42, side))); d.connect(g(.2, side)); const back = dl(.017, f('lowpass', 7000, .6, g(.45, rear))); s.connect(back); d.connect(g(.55, back)); if (top) s.connect(dl(.013, f('highpass', 2600, .6, g(.4, top))));
    }
    // leather, glass and carpet: a very short, dark room
    if (!lean) { const n = Math.floor(ctx.sampleRate * .16), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const a = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((Math.random() * 2 - 1) - y) * (.75 - .5 * t); a[i] = i < ctx.sampleRate * .003 ? 0 : y * Math.pow(1 - t, 3.2); } } const cv = ctx.createConvolver(); cv.buffer = b; cv.connect(g(.2, this.out)); eq.connect(cv); }
    // the car itself
    const e = split(this.fx), eL = g(1), eR = g(1); e.connect(eL, 0); e.connect(eR, 1);
    eL.connect(g(.5, P.FL)); eR.connect(g(.5, P.FR)); eL.connect(g(.22, P.SL)); eR.connect(g(.22, P.SR));
    const ex = f('lowpass', 1500, .6, dl(.008, g(1))); const exo = g(.42); ex.connect(exo); exo.connect(P.RL); exo.connect(P.RR); eL.connect(ex); eR.connect(ex); this.fx.connect(f('lowpass', 95, .7, g(.45, this.out)));
    // the street, through closed windows
    this.street = f('lowpass', 2300, .5, this.fxVol = g(1, this.out));
  }
  place([x, y, z], hq = !this.lean) { const p = this.ctx.createPanner(); p.panningModel = hq ? 'HRTF' : 'equalpower'; p.distanceModel = 'linear'; p.rolloffFactor = 0; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); return p; }
  // a sound at (dx, dz) metres from the driver, in map directions
  at(dx, dz) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), d = Math.hypot(dx, dz) || 1, p = this.place([(-dx * c + dz * s) / d * 3, .15, -(dx * s + dz * c) / d * 3], true); p.connect(this.street); return p; }
  // called every frame; `head` is how far the driver has turned, left positive
  set(on, yaw, head) {
    const t = this.ctx.currentTime; this.yaw = yaw;
    if (on !== this.on) { this.on = on; for (const [n, v] of [[this.out, on ? .72 : 0], [this.dryM, on ? 0 : 1], [this.dryF, on ? 0 : 1]]) n.gain.setTargetAtTime(v, t, .09); }
    if (!on) head = 0;
    if (Math.abs(head - (this.head ?? 9)) < .004) return; this.head = head;
    const l = this.ctx.listener, x = -Math.sin(head), z = -Math.cos(head);
    if (l.forwardX) { l.forwardX.setTargetAtTime(x, t, .03); l.forwardZ.setTargetAtTime(z, t, .03); } else l.setOrientation(x, 0, z, 0, 1, 0);
  }
}
