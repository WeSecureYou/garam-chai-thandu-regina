// Music in a shared car. Whoever touched the music last plays it; everyone else in that car hears the same song at the
// same place, each at their own volume. Nothing but the song's id and the position travels between the players.
import { X } from './talk.js';
import { clamp } from './actors.js';
import { RADIO_STATIONS } from './audio.js';
const num = (v, d = 0) => Number.isFinite(v) ? v : d;
export class Together {
  constructor(G, M) { this.G = G; this.M = M; this.dj = null; this.tk = 0; this.was = 0; this.t = 0; this.sentT = 0; G.tube.listeners.add(() => this.dj === 'me' && this.soon(250)); }
  // a car is known by the player who drives it
  get car() { const P = this.G.player, M = this.M; return !M.on || !P ? 0 : P.car ? M.me : P.ride && !P.ride.trip ? P.rideId || 0 : 0; }
  mates(car = this.car) { const L = []; if (car) for (const [id, o] of this.M.others) if (id === car || o.d.o === car) L.push(id); return L; }
  get following() { return !!this.dj && this.dj !== 'me'; }
  // the player did something to the music with their own hands
  touch() { if (this.remote || !this.car || !this.mates().length) return; this.dj = 'me'; this.tk++; this.soon(80); }
  soon(ms) { clearTimeout(this.st); this.st = setTimeout(() => this.send(), ms); }
  state() {
    const T = this.G.tube, r = this.G.audio.radio; if (T.cur?.file) return 0; if (T.cur) { let d = {}; try { d = T.p?.getVideoData?.() || {}; } catch { /* player not ready */ } const y = d.video_id || T.cur.id; return y ? { y, t: String(T.liveTitle || T.cur.t || '').slice(0, 120), by: String(T.liveAuthor || T.cur.by || '').slice(0, 80), s: +T.getPos().t.toFixed(1), p: T.state === 2 || T.state === 0 ? 0 : 1 } : null; }
    return r?.index >= 0 ? { r: r.index } : 0;
  }
  send(to) { const car = this.car; if (this.dj !== 'me' || !car) return; const v = this.state(); if (v === null) return; this.sentT = performance.now(); this.M.tell('mus', { car, tk: this.tk, v }, to); }
  got(id, d) {
    const car = this.car, o = this.M.others.get(id); if (!car || String(d.car) !== car || !this.mates(car).includes(id)) return;
    if (d.t === 'musq') { if (this.dj === 'me') this.send(id); return; }
    const tk = clamp(Math.floor(num(d.tk)), 0, 1e9); if (this.dj && this.dj !== id && (tk < this.tk || tk === this.tk && (this.dj === 'me' ? this.M.me : this.dj) <= id)) return;
    const first = this.dj !== id; this.dj = id; this.tk = tk; this.heardT = performance.now(); const v = d.v; if (first && v) this.G.hud.note(X(`${o.d.n} ગાડીમાં ગીત વગાડે છે`, `${o.d.n} is playing music in the car`), 'msg');
    this.remote = 1; try { this.apply(v && typeof v === 'object' ? v : 0); } finally { this.remote = 0; }
  }
  apply(v) {
    const G = this.G, T = G.tube, R = G.audio.radio, now = performance.now();
    if (RADIO_STATIONS[v.r]) { if (T.cur) T.stop(); if (R.index !== v.r) { G.audio.unlock(); R.play(v.r); } this.rad = R.index; return; }
    if (!/^[\w-]{11}$/.test(v.y || '')) { if (T.cur) T.stop(); if (R.index >= 0) R.off(); this.rad = R.index; return; }
    const s = clamp(num(v.s), 0, 86400); let y = T.cur?.id; try { y = T.cur && T.p?.getVideoData?.()?.video_id || y; } catch { /* player not ready */ }
    if (!T.cur || y !== v.y && T.cur.id !== v.y) { T.play({ id: v.y, t: String(v.t || 'YouTube').slice(0, 120), by: String(v.by || '').slice(0, 80), start: s }); this.seekT = this.newT = now; this.told = 0; this.rad = R.index; return; }
    if (!v.p) { if (T.state === 1 || T.state === 3) T.p?.pauseVideo?.(); return; }
    if (T.state === 2) T.p?.playVideo?.();
    if (T.state === 1) { if (Math.abs(T.getPos().t - s) > 1.6 && now - (this.seekT || 0) > 6000) { this.seekT = now; T.seek(s + .2); } }
    // some phones only start sound after a touch
    else if (T.state !== 3 && now - (this.newT || 0) > 5000 && !this.told) { this.told = 1; G.hud.note(X('સાથે સાંભળવા સ્ક્રીન પર એક વાર અડો', 'Tap the screen once to listen along'), 'warn'); addEventListener('pointerdown', () => this.following && T.cur && T.p?.playVideo?.(), { once: true }); }
  }
  hush() { const T = this.G.tube, R = this.G.audio.radio; this.dj = null; this.tk = 0; this.remote = 1; try { if (T.cur) T.stop(); if (R.index >= 0) R.off(); } finally { this.remote = 0; } this.rad = R.index; }
  beat(dt) {
    if ((this.t -= dt) > 0) return; this.t = .5; const car = this.car, now = performance.now(), R = this.G.audio.radio;
    if (car !== this.was) { if (this.following) this.hush(); this.dj = null; this.tk = 0; this.was = car; this.inT = now; this.heardT = now; if (car) this.M.tell('musq', { car }); }
    if (!car) { this.rad = R.index; return; } const L = this.mates(car);
    if (this.following) { if (now - this.heardT > 11000 || !L.includes(this.dj) && now - this.heardT > 5000) this.hush(); }
    if (R.index !== this.rad) { this.rad = R.index; this.touch(); }
    if (!L.length) { if (this.dj === 'me') this.dj = null; return; }
    // someone already had music on when the others got in: the driver's goes first
    if (!this.dj && (this.G.tube.cur || R.index >= 0) && (this.G.player.car || now - this.inT > 3000)) { this.dj = 'me'; this.tk = 1; this.send(); }
    if (this.dj === 'me' && now - this.sentT > 3500) this.send();
  }
}
