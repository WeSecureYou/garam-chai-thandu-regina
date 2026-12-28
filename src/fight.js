// Fist fights. One Fighter per person: which blow is running, how far it is, where it is meant to land, and how the
// body takes the blows it gets. The blows are motion capture (public/people/fight.glb). The step in is worked out so
// that the fist arrives on the other one's face or ribs on the clip's own contact frame, and the hurt, the sound and
// the jolt all happen on that frame.
import * as THREE from 'three';
import { applyCharEuler } from './avatars.js';
import { BLOWS } from './fightdata.js';
import { knock } from './ragdoll.js';

const { min, max, abs, sin, cos, atan2, hypot, exp, PI, random } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, angd = (a, b) => atan2(sin(b - a), cos(b - a)), rnd = (b, a = 0) => a + random() * (b - a);
// kind: how the force goes into the body; pow: how hard (0..1); hurt: of 100; free: seconds after contact when the next blow may start
const KIND = {
  jab: ['straight', .35, 8, .14], cross: ['straight', .7, 15, .2], hook: ['round', .8, 17, .24], rear: ['round', .9, 19, .26], upper: ['up', .95, 21, .3],
  body: ['round', .7, 15, .26], kick: ['round', .85, 20, .42], high: ['round', 1, 30, .46], push: ['straight', .9, 17, .42],
};
export const NAMES = Object.keys(KIND);
const RATE = 1.08; // the recording is of a man showing the move; in a fight it is a touch quicker
const V = () => new THREE.Vector3(), A = V(), B = V(), C = V(), D = V(), POLE = V(), Q = new THREE.Quaternion();
const HW = 13, HZ = .42; // the neck and back as damped springs

export class Fighter {
  constructor(b, c) {
    this.b = b; this.c = c; // the body that moves (x, z, yaw) and the figure that is drawn
    this.clip = null; this.t = 0; this.next = null; this.foe = null; this.over = 0; this.n = 0; this.stop = 0; this.stun = 0; this.hp = 100;
    this.kx = this.kz = 0; this.up = 0; this.reel = 0; this.p = new Float32Array(8); this.v = new Float32Array(8); this.aim = V(); this.aimed = false; this.shut = false; this.lead = 0;
  }
  get av() { return this.c()?._avatar; }
  get busy() { return !!this.clip; }
  start(k) { if (!BLOWS[k]) return; this.clip = k; this.t = 0; this.next = null; this.done = false; this.aimed = false; this.shut = false; this.over = 3.2; }
}

// where a blow should land: the front of the face, or the ribs, seen from whoever strikes
function spot(F, foe, blow, out) {
  const b = F.b, o = foe.b, av = foe.av, name = blow.aim === 'head' ? 'Bip01_Head' : 'Bip01_Spine1', bone = av?.bones.get(name), dx = o.x - b.x, dz = o.z - b.z, d = hypot(dx, dz) || 1, s = av?.scale || 1;
  if (bone) out.setFromMatrixPosition(bone.matrixWorld); else out.set(o.x, blow.aim === 'head' ? 1.6 : 1.15, o.z);
  if (abs(out.x - o.x) > 1.2 || abs(out.z - o.z) > 1.2) out.set(o.x, out.y, o.z); // not drawn this frame
  const r = (blow.aim === 'head' ? .1 : .15) * s; out.x -= dx / d * r; out.z -= dz / d * r; out.y += blow.aim === 'head' ? .05 * s : 0; return out;
}

export class Fights {
  constructor(G) { this.G = G; this.nets = new Map(); }
  of(b, c) { return b.fi ||= new Fighter(b, c); }
  get me() { const G = this.G; return this.of(G.player, () => G.me); }
  ped(p) { return this.of(p, () => p.c); }
  // friends on foot in the same place as you
  *friends() { const G = this.G, M = G.multi; if (!M?.on) return; for (const [id, o] of M.others) if (o.c && !o.v && !o.in && o.d.v === 0 && !(o.dist > 40)) { const F = this.of(o, () => o.c); F.id = id; yield F; } }
  alive(F) { const b = F.b; return !b.gone && !b.rag && b.st !== 'fall' && (F === this.G.player.fi ? !this.G.player.car && !this.G.dying : F.id ? this.G.multi.others.has(F.id) && !b.v && b.d.s !== 9 : true); }
  // whoever is nearest to where you look or face
  pick(R = 3.4) {
    const G = this.G, P = G.player; let best = null, bs = 1e9; const see = F => { const b = F.b, dx = b.x - P.x, dz = b.z - P.z, d = hypot(dx, dz); if (d > R || !this.alive(F)) return; const a = atan2(dx, dz), e = min(abs(angd(P.yaw, a)), abs(angd(G.cy, a)) + .15); if (e > 1.75 && d > 1.4) return; const s = d + e * 1.1 - (P.fi?.foe === F ? .7 : 0) - (b.fi?.mode === 'fight' ? .5 : 0); if (s < bs) { bs = s; best = F; } };
    if (!G.inside) for (const p of G.peds.list) if (p.dist < R + 3 && !G.entry?.has(p.c)) see(this.ped(p));
    for (const F of this.friends()) see(F); return best;
  }
  // a phone shows its Hit button when somebody is close enough, or while the fists are up
  get near() { const G = this.G, P = G.player; if (P.car || P.ride || P.rag || G.talk || G.dying) return false; if (P.fi?.over > 0) return true; const t = G.time; if (t < (this.nt || 0)) return this.nr; this.nt = t + .3; return this.nr = !!this.pick(2.6); }

  // ----- the player: a click throws the next blow of a run, one during a blow is kept for when it has landed
  press() {
    const G = this.G, P = G.player; if (P.car || P.ride || P.rag || G.dying || G.entry?.mine || P.y > (P.fy || 0) + .05 || P.eat > 0) return; const F = this.me; if (F.stun > .25) return;
    if (F.pend) return; if (F.clip) { if (F.t > BLOWS[F.clip].hit * .45 || !KIND[F.clip]) F.next = 1; return; }
    this.go(F);
  }
  go(F) {
    const G = this.G, P = G.player; F.foe = this.pick(); const d = F.foe ? hypot(F.foe.b.x - P.x, F.foe.b.z - P.z) : 0, weak = F.foe && F.foe.hp < 34, v = hypot(P.vx, P.vz); if (F.over <= 0) F.n = 0;
    let k; if (v > 4.4 && d > 1) k = 'push'; else if (d > 2) k = F.n % 2 ? 'push' : 'jab'; else { const run = ['jab', 'cross', 'hook', 'body', 'cross', 'hook']; k = weak && F.n > 1 ? ['high', 'upper', 'kick'][random() * 3 | 0] : F.n % 4 === 3 ? ['rear', 'upper', 'kick', 'body'][random() * 4 | 0] : run[F.n % 6]; }
    if (k === F.last && !['jab'].includes(k)) k = k === 'cross' ? 'hook' : 'cross'; F.last = k; F.n++; P.punch = .3; if (F.foe && this.short(F, k) > .24) { F.pend = k; F.pendT = .9; F.over = 3.2; } else this.throw(F, k);
  }
  throw(F, k) { F.pend = null; F.start(k); this.G.multi?.tell('ft', { a: NAMES.indexOf(k) }); }
  // how many metres are missing before blow k can arrive
  short(F, k) { const m = BLOWS[k], s = F.av?.scale || 1, T = spot(F, F.foe, m, A); return hypot(T.x - F.b.x, T.z - F.b.z) - (hypot(m.at[0], m.at[2]) + .07) * s; }
  // Moves the player while the fists are up. Returns the fighter, or null when they are down and the usual walking takes over.
  walk(dt, x, y, run, ice) {
    const G = this.G, P = G.player, F = P.fi; if (!F) return null; this.ease(F, dt); if (P.y > (P.fy || 0) + .05) { F.clip = null; F.over = 0; return null; }
    if (F.pend && (F.stun > 0 || !F.foe || (F.pendT -= dt) < 0)) F.pend = null;
    if (F.pend) { if (this.short(F, F.pend) < .24) this.throw(F, F.pend); } else if (!F.clip) { if (F.next && F.stun <= 0) { F.next = null; this.go(F); } else F.over -= dt * (run ? 6 : 1); } if (F.over <= 0 && !F.clip) { F.foe = null; F.n = 0; return null; }
    if (F.foe && (!this.alive(F.foe) || hypot(F.foe.b.x - P.x, F.foe.b.z - P.z) > 5)) F.foe = null; if (!F.foe && !F.clip && F.over > 0) { const q = this.pick(4); if (q?.mode === 'fight') F.foe = q; } if (F.foe?.mode === 'fight' && !F.clip && !run) F.over = max(F.over, 1);
    const l = min(1, hypot(x, y)), a = G.cy + atan2(x, y), foe = F.foe, sp = F.clip || F.stun > 0 ? 0 : l * (run ? 3.4 : 1.75), k = 1 - exp(-dt * (ice ? 3 : 10)); let tx = sin(a) * sp, tz = cos(a) * sp;
    if (F.clip && !F.hitDone()) { const L = this.lunge(F, dt); tx = L[0]; tz = L[1]; P.vx = tx; P.vz = tz; } else { if (F.pend) { const dx = foe.b.x - P.x, dz = foe.b.z - P.z, d = hypot(dx, dz) || 1; tx = dx / d * 3.3; tz = dz / d * 3.3; } P.vx += (tx - P.vx) * k; P.vz += (tz - P.vz) * k; }
    const to = foe ? atan2(foe.b.x - P.x, foe.b.z - P.z) - (F.clip ? F.lead : 0) : F.clip ? P.yaw : l > .1 ? a : P.yaw; P.yaw += angd(P.yaw, to) * (1 - exp(-dt * (F.clip ? 15 : 9)));
    this.run(F, dt); P.x += F.kx * dt; P.z += F.kz * dt; if (foe) this.apart(P, foe.b, .3); P.punch = F.clip ? .1 : 0; return F;
  }
  // two bodies never stand in one another
  apart(a, b, share) { const dx = a.x - b.x, dz = a.z - b.z, d = hypot(dx, dz) || .01, g = .6 - d; if (g > 0) { a.x += dx / d * g * (1 - share); a.z += dz / d * g * (1 - share); if (!b.d) { b.x -= dx / d * g * share; b.z -= dz / d * g * share; } } }
  // the speed that brings the fist to its mark on the contact frame
  lunge(F, dt) {
    const m = BLOWS[F.clip], o = this._l ||= [0, 0]; o[0] = o[1] = 0; F.lead = m.at ? atan2(m.at[0], m.at[2]) : 0; if (!F.foe || !m.at) return o; const b = F.b, s = F.av?.scale || 1, T = spot(F, F.foe, m, A), dx = T.x - b.x, dz = T.z - b.z, d = hypot(dx, dz) || 1, far = d - (hypot(m.at[0], m.at[2]) + (m.limb[1] === 'h' ? .075 : .05)) * s, left = max(dt, (m.hit - F.t) / RATE), u = F.t / m.hit; if (u < .12) return o;
    const v = clamp(far / left * (u > .8 ? 1 : .55 + u), -2.2, m.limb[1] === 'f' ? 5 : 4.2); o[0] = dx / d * v; o[1] = dz / d * v; return o;
  }
  // the clock of a blow, for anybody. The contact frame is never skipped, however long the picture took.
  run(F, dt) {
    if (!F.clip) return; const m = BLOWS[F.clip], K = KIND[F.clip]; let k = RATE; if (F.stop > 0) { F.stop -= dt; k *= .12; } const was = F.t; F.t += dt * k;
    if (m.hit !== undefined && !F.done) { if (F.foe && this.alive(F.foe) && F.t > m.hit * .5) { spot(F, F.foe, m, F.aim); F.aimed = true; } if (was < m.hit && F.t >= m.hit) { F.t = m.hit; F.done = true; if (!F.shown) this.land(F, m, K); } }
    if (F.done && F.next && F.t > m.hit + K[3] && F.b === this.G.player) { F.next = null; F.clip = null; this.go(F); } else if (F.t >= m.dur - .04) { F.clip = null; F.aimed = false; }
  }
  land(F, m, K) {
    const G = this.G, foe = F.foe; F.aimed = false; if (!foe || !this.alive(foe)) return; const b = F.b, s = F.av?.scale || 1, a = b.yaw + atan2(m.at[0], m.at[2]), r = (hypot(m.at[0], m.at[2]) + .07) * s, fx = b.x + sin(a) * r, fz = b.z + cos(a) * r; spot(F, foe, m, A); const miss = hypot(A.x - fx, A.z - fz); if (miss > .42) return;
    F.aim.copy(A); F.aimed = true; F.stop = .05; const shut = foe.shut && foe.clip, i = NAMES.indexOf(F.clip), at = { x: A.x, z: A.z };
    const thud = () => G.audio.sfx('punch', { ...at, intensity: shut ? .35 : .65 + K[1] * .5 }); if (foe.id) { thud(); G.multi.tell('fh', { a: i, y: +a.toFixed(2) }, foe.id); this.take(foe, a, F.clip, 0); return this.felt(F, K[1]); } // a friend's own game decides how much it hurt
    thud(); this.take(foe, a, F.clip, shut); if (b === G.player) this.felt(F, K[1]); this.hurt(foe, F, K, shut, a);
  }
  felt(F, pow) { this.G.jolt?.(1.2 + pow * 2.2); }
  // how the body goes: the head is thrown away from the fist, the back follows, the feet give ground
  take(F, a, clip, shut) {
    const K = KIND[clip], m = BLOWS[clip], pow = K[1] * (shut ? .35 : 1), s = m.limb[0] === 'L' ? 1 : -1, round = K[0] === 'round', fw = round ? .5 : 1, side = round ? .9 * s : .12 * s, sx = sin(a), cz = cos(a), X = sx * fw - cz * side, Z = cz * fw + sx * side, y = F.b.yaw, lz = X * sin(y) + Z * cos(y), lx = X * cos(y) - Z * sin(y), v = F.v, head = m.aim === 'head';
    const h = head ? HW * 1.9 * pow : HW * .5 * pow, c = HW * (head ? .55 : .95) * pow; v[0] += lx * h; v[1] += lz * h * (K[0] === 'up' ? 1.3 : .75) * (head ? 1 : -.6); v[2] -= lx * h * .4; v[3] += lx * c * .7; v[4] += lz * c * (head ? .6 : -.9); v[5] -= lx * c * .4; v[6] += pow * (head ? .5 : .9);
    F.stun = max(F.stun, (.16 + .5 * pow) * (shut ? .5 : 1)); F.reel = max(F.reel, pow > .6 ? pow : 0); F.kx += X * pow * (K[0] === 'straight' ? 3 : 2.2); F.kz += Z * pow * (K[0] === 'straight' ? 3 : 2.2); if (!shut && F.clip && !F.done && pow > .3 && !(BLOWS[F.clip].hit && F.t > BLOWS[F.clip].hit * .5 && pow < .75)) F.clip = null; F.over = max(F.over, 3);
  }
  // what it costs, and whether it puts them on the ground
  hurt(foe, F, K, shut, a) {
    const G = this.G, b = foe.b, P = G.player, me = b === P, cost = K[2] * (shut ? .2 : foe.mode === 'fight' || me ? 1 : 1.25) * rnd(1.15, .85);
    if (me) { if (!G.can?.('god')) { P.hp -= cost * .42; P.hurtT = .35 + K[1] * .4; } this.felt(F, K[1] * 1.6); foe.foe ||= F; if (K[1] > .84 && !shut && random() < (P.hp < 35 ? .5 : .16)) { this.fell(foe, a, 3.2); } return; }
    foe.hp -= cost; foe.took = shut ? 0 : (foe.took || 0) + 1; const first = !foe.mode; if (first) { G.crime?.(.7); G.bark?.(b, { gu: 'અરે ભાઈ, શું બગાડ્યું છે તારું મેં?!', en: 'Hey man, what did I ever do to you?!' }); G.brain?.did('the player hit someone'); foe.mode = 'dazed'; foe.wait = rnd(.75, .45); } else if (random() < .3) G.crime?.(.2);
    b.st = 'fight'; b.vx = b.vz = 0; b.path = null; b.lead = null; b.cross = false; foe.foe = F;
    if (foe.hp <= 0 || (K[1] > .84 && !shut && random() < .22)) this.fell(foe, a, foe.hp <= 0 ? 3.6 : 3.1, foe.hp <= 0);
  }
  fell(F, a, v, out) { const b = F.b; F.clip = null; F.next = null; F.kx = F.kz = 0; F.p.fill(0); F.v.fill(0); if (b !== this.G.player) b.st = 'fall'; knock(b, sin(a) * v, cos(a) * v); if (out) b.rag.lie += rnd(4, 2); if (F.id === undefined && b !== this.G.player) F.fell = 1; if (b === this.G.player) { F.over = 0; F.foe = null; } }

  // ----- the other one. Called instead of the usual walking while p.st is 'fight'; returns the speed for the legs
  mind(p, dt) {
    const G = this.G, F = p.fi, P = G.player, foe = F.foe?.b || P, dx = foe.x - p.x, dz = foe.z - p.z, d = hypot(dx, dz) || .01, bx = p.x, bz = p.z; this.ease(F, dt); F.wait -= dt;
    for (const c of G.traffic.cars) { if (abs(c.x - p.x) > 6 || abs(c.z - p.z) > 6) continue; const sn = sin(c.yaw), cs = cos(c.yaw), ux = p.x - c.x, uz = p.z - c.z, f = ux * sn + uz * cs, l = ux * cs - uz * sn; if (abs(f) < c.spec.length / 2 + .22 && abs(l) < c.r + .24) { if (hypot(c.vx, c.vz) > 1.6) { G.peds.hurt(p, c.vx, c.vz, false, c); return 0; } const s = Math.sign(l) || 1; p.x += cs * s * dt * 2; p.z -= sn * s * dt * 2; } }
    let tx = 0, tz = 0; const go = v => { tx = dx / d * v; tz = dz / d * v; }, away = P.car || P.ride || P.rag || G.dying || !this.alive(this.me);
    if (F.mode === 'dazed' && F.wait < 0) { const n = (p.seed * 7919 + 13) % 100 / 100, age = p.c.look?.age ?? 32, brave = age > 58 ? .08 : age > 45 ? .35 : p.c.look?.gender === 'f' ? .4 : .62; F.mode = n < brave && F.hp > 25 ? 'fight' : n < brave + (1 - brave) * .5 ? 'up' : 'run'; F.cool = rnd(.5, .1); F.wait = rnd(9, 6); if (F.mode === 'fight') G.bark?.(p, { gu: 'આવ, આજે તને બતાવું!', en: 'Alright, come on then!' }); else if (F.mode === 'up') G.bark?.(p, { gu: 'બસ, બસ! મારે નથી લડવું!', en: 'Okay, okay! I don\'t want to fight!' }); }
    if (F.mode === 'fight' && F.hp < 26 && !F.clip && F.stun <= 0) { F.mode = p.seed % 2 ? 'up' : 'run'; F.wait = rnd(8, 5); }
    if (F.mode === 'run') { F.mode = null; F.over = 0; p.st = 'flee'; p.t = rnd(9, 6); return 0; }
    if (F.mode === 'up' && (F.wait < 0 || d > 8)) { F.mode = null; F.over = 0; p.st = 'flee'; p.t = rnd(6, 4); return 0; }
    if (F.mode === 'fight' && (d > 15 || away && d > 4 || F.bored > 9)) { F.mode = null; F.bored = 0; F.over = 0; p.st = 'walk'; p.t = 0; return 0; }
    F.up += ((F.mode === 'up' ? 1 : 0) - F.up) * (1 - exp(-dt * 6)); F.over = F.mode === 'up' ? 0 : 1; F.bored = away || d > 6 ? (F.bored || 0) + dt : 0;
    if (F.mode === 'fight') F.cool -= dt; if (F.mode === 'fight' && (F.stun <= 0 || (F.took || 0) >= 2 && F.stun < .3)) {
      const mine = P.fi, want = 1.12, sore = (F.took || 0) >= 2;
      if (!F.clip) {
        if (mine?.clip && mine.foe === F && !mine.done && mine.saw !== mine.n) { mine.saw = mine.n; if (random() < (sore ? .75 : .3)) { F.took = 0; F.cool = .05; F.start(random() < .6 ? 'block' : 'block2'); F.shut = true; F.t = max(0, .4 - (BLOWS[mine.clip].hit - mine.t)); } else if (random() < .14) { F.start('slip'); F.t = .15; } }
        else if (d > want + .3) go(min(2.7, .7 + (d - want) * 1.6)); else if (d < .85) go(-.9); else { const s = sin(G.time * .7 + p.seed) * .35; tx = dz / d * s; tz = -dx / d * s; }
        if (!F.clip && F.cool <= 0 && d < 1.9 && !away) { let k = d > 1.5 ? ['push', 'jab', 'kick'][random() * 3 | 0] : ['jab', 'jab', 'cross', 'cross', 'hook', 'rear', 'body', 'kick', 'upper'][random() * 9 | 0]; if (k === F.last) k = k === 'jab' ? 'cross' : 'jab'; F.foe = this.me; const far = this.short(F, k) > .3; if (far && F.last === 'push' && (F.far = (F.far || 0) + dt) < 2) go(1.7); /* one push, then they come after you: never push after push */ else { if (far) k = 'push'; F.far = 0; F.last = k; F.took = 0; F.start(k); F.cool = random() < .4 ? 0 : rnd(1.7, .6); } }
      } else if (!F.hitDone()) { const L = this.lunge(F, dt); tx = L[0]; tz = L[1]; }
    }
    const k = 1 - exp(-dt * (F.clip ? 40 : 7)); p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k; p.x += (p.vx + F.kx) * dt; p.z += (p.vz + F.kz) * dt; this.apart(p, foe, 0); G.walls.push(p, .3); G.hitPost(p, .28);
    p.yaw += angd(p.yaw, atan2(dx, dz) - (F.clip ? F.lead : 0)) * (1 - exp(-dt * (F.mode === 'dazed' ? 5 : 11))); this.run(F, dt); return F.clip ? 0 : hypot(p.x - bx, p.z - bz) / max(dt, .001);
  }
  // back on their feet after a fall: most have had enough
  risen(p) { const F = p.fi; if (!F?.fell) return; F.fell = 0; F.clip = null; F.stun = .3; if (F.hp > 30 && F.mode === 'fight' || F.hp > 45 && p.seed % 3 === 0) { p.st = 'fight'; F.mode = 'fight'; F.cool = rnd(1, .4); } else { F.hp = max(F.hp, 30); F.mode = null; F.over = 0; } }
  // springs and shoves die down
  ease(F, dt) {
    const p = F.p, v = F.v, n = max(1, Math.ceil(dt / .012)), h = dt / n; for (let j = 0; j < n; j++) for (let i = 0; i < 7; i++) { v[i] += (-HW * HW * p[i] - 2 * HZ * HW * v[i]) * h; p[i] += v[i] * h; }
    const k = exp(-dt * 5.5); F.kx *= k; F.kz *= k; F.stun = max(0, F.stun - dt); F.reel *= exp(-dt * 3.4); if (F.b === this.G.player) F.up *= exp(-dt * 8);
  }

  // ----- friends: their blows are shown here, and what they land on us we feel here
  net(o, dt) { const F = o.fi; if (!F) return null; this.ease(F, dt); if (F.clip) { this.run(F, dt); } else F.over -= dt; return F.clip || F.over > 0 && o.d.s === ST_FIGHT ? F : null; }
  got(id, d) {
    const G = this.G, o = G.multi.others.get(id), k = NAMES[d.a]; if (!o?.c || !k) return; const F = this.of(o, () => o.c); F.id = id; F.shown = 1;
    if (d.t === 'ft') { F.foe = null; let near = null, bd = 2.6; const P = G.player; if (this.alive(this.me)) { const e = hypot(P.x - o.x, P.z - o.z); if (e < bd) { bd = e; near = this.me; } } for (const q of this.friends()) if (q !== F) { const e = hypot(q.b.x - o.x, q.b.z - o.z); if (e < bd) { bd = e; near = q; } } F.foe = near; F.start(k); return; }
    const P = G.player, M = this.me, now = G.time; if (d.t !== 'fh' || !this.alive(M) || hypot(P.x - o.x, P.z - o.z) > 3.2 || now < (F.last || 0) + .22) return; F.last = now;
    const a = Number.isFinite(d.y) ? d.y : atan2(P.x - o.x, P.z - o.z); G.sfx('punch', P); this.take(M, a, k, false); M.foe = F; this.hurt(M, F, KIND[k], false, a); G.multi.tell('fr', { a: d.a, y: d.y });
  }
  // somebody else was hit: everyone sees it
  seen(id, d) { const o = this.G.multi.others.get(id), k = NAMES[d.a]; if (!o?.c || !k || !Number.isFinite(d.y)) return; const F = this.of(o, () => o.c); F.id = id; F.shown = 1; if (this.G.time < (F.saw2 || 0)) return; F.saw2 = this.G.time + .2; if (this.G.player.fi?.foe !== F) this.take(F, d.y, k, false); }
}
Fighter.prototype.hitDone = function () { return this.done || BLOWS[this.clip]?.hit === undefined; };
export const ST_FIGHT = 11;

// ----- drawing: called by the avatar, first to choose the clips, then to lay the rest over them
export function fightMix(av, F, dt, speed) {
  const T = av.want, g = F.clip ? 0 : sm(.2, .9, speed), up = F.up || 0;
  if (F.clip) { T['fg_' + F.clip] = 1; return; }
  if (g > 0) { av.gaits(speed, dt); for (const k in T) T[k] *= g; } T.fg_guard = (T.fg_guard || 0) + (1 - g) * (1 - up); if (up > .01) T[av.stand] = (T[av.stand] || 0) + (1 - g) * up;
}
export function fightClock(av, F) { for (const k in av.actions) if (k.startsWith('fg_') && k !== 'fg_guard' && av.actions[k]) { const a = av.actions[k]; a.timeScale = 0; if (k === 'fg_' + F.clip) a.time = min(F.t, a.getClip().duration * .999); } }
const ARMS = ['L_Clavicle', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_Clavicle', 'R_UpperArm', 'R_Forearm', 'R_Hand']; let guard = null;
function guardPose(clips) { if (guard || !clips.m_fg_guard) return guard; guard = {}; for (const t of clips.m_fg_guard.tracks) { const [b, p] = t.name.split('.'), n = b.replace('Bip01_', ''); if (p === 'quaternion' && ARMS.includes(n)) guard[n] = new THREE.Quaternion().fromArray(t.createInterpolant().evaluate(.5)); } return guard; }
export function fightPose(av, F, dt, group, speed) {
  const B = av.bones, R = av.root, p = F.p, up = F.up || 0, g = F.clip ? 0 : sm(.2, .9, speed) * (1 - up) * (1 - sm(2.8, 3.6, speed)), bone = n => B.get('Bip01_' + n);
  if (g > .01) { const q = guardPose(av.anims.clips); if (q) for (const n in q) bone(n).quaternion.slerp(q[n], g * .92); }
  if (abs(p[0]) + abs(p[1]) + abs(p[3]) + abs(p[4]) > .004) {
    applyCharEuler(bone('Spine1'), R, clamp(p[4], -.5, .6) * .55, p[3] * .5, p[5] * .5); applyCharEuler(bone('Spine2'), R, clamp(p[4], -.5, .6) * .45, p[3] * .5, p[5] * .5);
    applyCharEuler(bone('Neck'), R, clamp(p[1], -.8, .7) * .4, clamp(p[0], -1, 1) * .4, clamp(p[2], -.5, .5) * .4); applyCharEuler(bone('Head'), R, clamp(p[1], -.8, .7) * .6, clamp(p[0], -1, 1) * .6, clamp(p[2], -.5, .5) * .6);
  }
  const r = F.reel; if (r > .02) for (const [s, k] of [['L', 1], ['R', -1]]) { applyCharEuler(bone(s + '_UpperArm'), R, .35 * r * (1 + k * sin(av.t * 11) * .3), 0, k * .75 * r); applyCharEuler(bone(s + '_Forearm'), R, .5 * r, 0, 0); }
  // hips drop under a heavy blow; the feet stay
  const dip = clamp(p[6], 0, .5) * .14 * av.scale; if (dip > .004) { const bip = B.get('Bip01'); if (!av.shifted) { (av.hip ||= V()).copy(bip.position); av.shifted = true; } bip.position.y -= dip; }
  const m = BLOWS[F.clip]; group.getWorldQuaternion(Q);
  if (m?.limb && F.aimed && av.lodLevel < 2) { // the last hand's breadth: fist or foot on the mark exactly when it counts
    const w = F.done ? exp(-(F.t - m.hit) * 22) : sm(m.hit - .11, m.hit, F.t), s = m.limb[0], leg = m.limb[1] === 'f', H = bone(s + (leg ? '_Foot' : '_Hand')); R.updateWorldMatrix(true, true); H.getWorldPosition(A); C.copy(F.aim);
    B0(s, leg, bone, C); if (A.distanceTo(C) < .45) { C.lerpVectors(A, C, w); bone(s + (leg ? '_Calf' : '_Forearm')).getWorldPosition(D); bone(s + (leg ? '_Thigh' : '_UpperArm')).getWorldPosition(POLE); POLE.add(A).multiplyScalar(-.5).add(D); if (POLE.lengthSq() < 1e-4) POLE.set(0, -1, 0); av.ik(s, C, POLE, leg ? 1 : 0); }
  }
  if (up > .02) { // hands where you can see them
    R.updateWorldMatrix(true, true); for (const [s, k] of [['L', 1], ['R', -1]]) { bone('Head').getWorldPosition(D); B1.set(k * .27, .02 + sin(av.t * 5 + k) * .008, .14).multiplyScalar(av.scale).applyQuaternion(Q); D.add(B1); bone(s + '_Hand').getWorldPosition(A); D.lerpVectors(A, D, up); POLE.set(k * .6, -1, -.1).applyQuaternion(Q); av.ik(s, D, POLE); if (up > .5) { A.set(-k * .1, 1, .12).applyQuaternion(Q).normalize(); C.set(-k, 0, .3).applyQuaternion(Q).normalize(); av.aim(s, A, C); } }
  } else if (av.lodLevel < 2) { av.fist = (av.fist ?? .4) + (1 - (av.fist ?? .4)) * (1 - exp(-dt * 22)); av.close('L', av.fist); av.close('R', av.fist); } // fists
}
const B1 = V();
// the wrist stops a knuckle's length short of the mark, the ankle a foot's thickness
function B0(s, leg, bone, T) { bone(s + (leg ? '_Thigh' : '_UpperArm')).getWorldPosition(D); D.sub(T).normalize(); T.addScaledVector(D, leg ? .05 : .085); }
