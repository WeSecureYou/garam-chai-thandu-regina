// What a shop sounds like while you stand in it: a steady bed (fridges, air, a low murmur of people) and now and then
// something from a place in the room: a scanner, a cup, a plate, a trolley. Everything is made here, nothing is loaded.
const ROOMS = {
  //        air  fridge  voices  tune  [sound, seconds between, loudness]...
  cafe:   [.10, .05, .34, 0, ['cup', 3.2, .5], ['steam', 17, .5], ['drawer', 13, .4], ['beep', 9, .25]],
  store:  [.16, .12, .22, 0, ['beep', 1.5, .5], ['trolley', 10, .5], ['pack', 4, .4], ['drawer', 16, .3]],
  quiet:  [.12, .02, .10, 0, ['beep', 7, .3], ['keys', 6, .4], ['paper', 8, .5]],
  fridge: [.08, .38, .05, 0, ['beep', 7, .5], ['drawer', 15, .5], ['pack', 8, .4]],
  music:  [.08, 0, .14, 1, ['hanger', 5, .45], ['beep', 13, .3]],
  hum:    [.14, .05, .16, .45, ['beep', 9, .3], ['keys', 7, .3], ['pack', 11, .3]],
  casino: [.09, .02, .42, .5, ['chime', 1.5, .3], ['spin', 4, .35], ['chips', 5, .45]],
  dining: [.07, .02, .5, .3, ['plate', 2.6, .5], ['glass', 6, .45], ['steam', 21, .25]],
};
const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 69]], hz = n => 440 * 2 ** ((n - 69) / 12);

export class RoomSound {
  constructor(A, kind, places) {
    this.A = A; this.R = ROOMS[kind]; this.places = places; this.live = []; if (!A?.ready || !this.R) return;
    const c = this.c = A.ctx, t = c.currentTime, [air, fr, vo, tune] = this.R; this.out = c.createGain(); this.out.gain.setValueAtTime(0, t); this.out.gain.linearRampToValueAtTime(1, t + 1.2); this.out.connect(A.master.input);
    if (air) this.noise(A._brown, 'lowpass', 340, .5, air * .5); if (fr) { for (const [f, g] of [[60, 1], [120, .55], [181, .22], [240, .12]]) { const o = this.osc('sine', f, fr * g * .05); o.detune.value = Math.random() * 8 - 4; } this.noise(A._noise, 'bandpass', 900, .6, fr * .012); }
    // a room full of people: three vowel bands, each opening and closing at the pace of speech
    if (vo) for (const [f, q, g, a, b] of [[420, 2.2, 1, 2.7, .31], [980, 3, .4, 3.9, .47], [2100, 3.5, .13, 4.7, .23]]) { const n = this.noise(A._noise, 'bandpass', f, q, vo * g * .045); for (const w of [a, b]) { const l = this.osc('sine', w, vo * g * .02, n.gain); l.detune.value = Math.random() * 300; } }
    this.wait = this.R.slice(4).map(q => Math.random() * q[1] + .6); this.bar = tune ? t + 1.5 : Infinity; this.n = 0;
  }
  noise(buf, type, f, q, g) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.value = g; s.connect(b); b.connect(v); v.connect(this.out); s.start(0, Math.random()); this.live.push(s); return v; }
  osc(type, f, g, to = this.out) { const c = this.c, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.value = f; v.gain.value = g; o.connect(v); v.connect(to); o.start(); this.live.push(o); return o; }
  // one short note or breath of noise: f from, f to, how long, how loud
  hit(to, t, type, f, f2, len, g, q = 1) { const c = this.c, v = c.createGain(); let s; if (type === 'noise') { s = c.createBufferSource(); s.buffer = this.A._noise; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(b); b.connect(v); } else { s = c.createOscillator(); s.type = type; s.frequency.setValueAtTime(f, t); if (f2 !== f) s.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(v); } v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + Math.min(.02, len * .2)); v.gain.exponentialRampToValueAtTime(.0004, t + len); v.connect(to); s.start(t, type === 'noise' ? Math.random() : undefined); s.stop(t + len + .02); s.onended = () => v.disconnect(); }
  play(name, loud) {
    const c = this.c, t = c.currentTime + .03, r = Math.random, [x, z] = this.places[name === 'beep' || name === 'drawer' || name === 'keys' || name === 'steam' ? 0 : r() * this.places.length | 0] || [], sp = this.A._spatial(x, z), o = c.createGain(), p = c.createStereoPanner(), g = loud * .16; o.gain.value = sp.gain; p.pan.value = sp.pan; o.connect(p); p.connect(this.out); setTimeout(() => p.disconnect(), 4000);
    const ring = (at, f, len, v) => { for (const [k, a] of [[1, 1], [2.76, .5], [5.4, .22]]) this.hit(o, at, 'sine', f * k, f * k, len / k ** .6, v * a); };
    if (name === 'beep') this.hit(o, t, 'square', 2350, 2350, .08, g * .35);
    if (name === 'cup') { ring(t, 1500 + r() * 700, .1, g * .7); if (r() < .5) ring(t + .07 + r() * .05, 1900 + r() * 500, .08, g * .4); }
    if (name === 'plate') { const f = 900 + r() * 700; ring(t, f, .16, g * .6); for (let k = 1; k < 1 + r() * 4; k++) ring(t + k * (.09 + r() * .09), f * (1.3 + r() * .5), .09, g * .35); }
    if (name === 'glass') { const f = 2300 + r() * 900; ring(t, f, .5, g * .35); ring(t + .04, f * 1.07, .5, g * .25); }
    if (name === 'steam') { this.hit(o, t, 'noise', 3200, 5200, 1.7, g * .5, .7); this.hit(o, t + .1, 'noise', 700, 420, 1.5, g * .5, 2); }
    if (name === 'drawer') { this.hit(o, t, 'noise', 1200, 500, .09, g, 1); ring(t + .05, 2600, .3, g * .3); this.hit(o, t + .9, 'noise', 420, 180, .12, g * 1.4, 1); }
    if (name === 'trolley') for (let k = 0; k < 16; k++) this.hit(o, t + k * .13 + r() * .05, 'noise', 1500 + r() * 2200, 1200, .05, g * (.2 + r() * .4) * Math.sin((k + 1) / 17 * Math.PI), 3);
    if (name === 'pack') for (let k = 0; k < 5; k++) this.hit(o, t + k * .06 + r() * .04, 'noise', 3800 + r() * 2500, 3000, .05, g * (.2 + r() * .4), .8);
    if (name === 'paper') this.hit(o, t, 'noise', 2600, 5200, .28, g * .45, .6);
    if (name === 'keys') for (let k = 0, at = t; k < 5 + r() * 7; k++, at += .08 + r() * .12) this.hit(o, at, 'noise', 2200 + r() * 900, 1500, .025, g * .5, 1.5);
    if (name === 'chime') { const k = [72, 76, 79, 84, 88], b = r() * 3 | 0; for (let q = 0; q < 3 + r() * 5; q++) this.hit(o, t + q * .085, 'triangle', hz(k[(b + q) % 5]), hz(k[(b + q) % 5]), .16, g * .4); }
    if (name === 'spin') { for (let q = 0; q < 14; q++) this.hit(o, t + q * .07, 'noise', 1400, 1100, .02, g * .35, 5); for (let q = 0; q < 3; q++) this.hit(o, t + 1.05 + q * .22, 'noise', 500, 220, .06, g, 1.4); }
    if (name === 'chips') for (let q = 0; q < 4 + r() * 6; q++) ring(t + q * (.045 + r() * .02), 3300 + r() * 900, .035, g * .4);
    if (name === 'hanger') { this.hit(o, t, 'noise', 3600, 2600, .16, g * .4, 4); ring(t + .14, 3100 + r() * 600, .09, g * .3); }
  }
  // ceiling speakers: slow electric-piano chords, a soft bass and a brushed beat, all under a low-pass
  music(t) { const T = this.R[3], ch = CHORDS[this.n++ % 4], b = .62, c = this.c, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.connect(this.out); setTimeout(() => lp.disconnect(), 9000); for (let k = 0; k < 4; k++) { for (const n of ch) if (k === 0 || k === 2 && this.n % 2) this.hit(lp, t + k * b + (k ? b * .5 : 0), 'triangle', hz(n), hz(n), 2.1, .011 * T); this.hit(lp, t + k * b, 'sine', hz(ch[0] - 24 + (k === 3 ? 7 : 0)), hz(ch[0] - 24 + (k === 3 ? 7 : 0)), .5, .035 * T); if (k % 2) this.hit(lp, t + k * b, 'noise', 1800, 1400, .12, .014 * T, .7); for (const e of [0, .5]) this.hit(lp, t + (k + e) * b, 'noise', 5200, 5200, .04, .012 * T, 1); } return t + 4 * b; }
  tick(dt) { if (!this.out) return; this.wait.forEach((w, i) => { if ((this.wait[i] -= dt) > 0) return; const [name, every, loud] = this.R[4 + i]; this.wait[i] = every * (.4 + Math.random() * 1.3); this.play(name, loud); }); if (this.c.currentTime > this.bar - .4) this.bar = this.music(Math.max(this.bar, this.c.currentTime + .05)); }
  stop() { if (!this.out) return; const t = this.c.currentTime, o = this.out; this.out = null; o.gain.cancelScheduledValues(t); o.gain.setTargetAtTime(0, t, .12); for (const s of this.live) s.stop(t + .7); setTimeout(() => o.disconnect(), 900); }
}
