// The four people Jigo lives with: their day, where they are on the map, visits, calls and texts.
import { HEIST_TALK } from './orders.js';
import { CAST } from './characters.js';
import { ROOMIE, SMALL } from './talkdata.js';
import { ROOMMATES } from './lifedata.js';
import { X } from './talk.js';
import { angd, clamp, pick, rnd } from './actors.js';
import { setLod } from './lod.js';
export const FRIENDS = [
  { id: 'brother', vp: 1, gu: 'પાર્થ', en: 'Parth', tag: X('મારો ભાઈ', 'My brother'), c: '#f08a24', plan: [[0, 'sleep'], [7, 'home'], [8.6, 'work', 'cornwall'], [16.5, 'food', 'dhaba'], [18.2, 'home'], [20, 'out', 'victoriapark'], [22, 'home'], [23.4, 'sleep']] },
  { id: 'planner', vp: 1, gu: 'ક્રિશ સોલંકી', en: 'Krish Solanki', tag: X('ભાડાનો હિસાબ રાખે', 'Keeps the rent sheet'), c: '#2f9e6e', plan: [[0, 'sleep'], [6.5, 'home'], [8.2, 'work', 'cityhall'], [16, 'food', 'cathedral'], [17.6, 'home'], [23, 'sleep']] },
  { id: 'gym', vp: .93, gu: 'મિલિંદ', en: 'Milind', tag: X('જીમ અને ગાડીઓ', 'Gym and cars'), c: '#d8405c', plan: [[0, 'sleep'], [5.8, 'gym', 'conexus'], [8.4, 'work', 'warehouse'], [16.8, 'gym', 'brandt'], [19, 'home'], [22.6, 'sleep']] },
  { id: 'coder', vp: 1.07, gu: 'ક્રિશ પરમાર', en: 'Krish Parmar', tag: X('કોડ, ક્રિકેટ, ચા', 'Code, cricket, chai'), c: '#5a6fe0', plan: [[0, 'home'], [2, 'sleep'], [10, 'home'], [11.4, 'uni', 'university'], [17.4, 'food', 'chaistall'], [19.4, 'home']] },
];
export const DOING = { sleep: X('ઊંઘે છે', 'Asleep'), home: X('ઘરે છે', 'At home'), work: X('કામ પર', 'At work'), gym: X('જીમમાં', 'At the gym'), uni: X('યુનિવર્સિટીમાં', 'On campus'), food: X('નાસ્તો કરે છે', 'Getting food'), drive: X('રસ્તામાં', 'On the way'), out: X('ગરબા રમે છે', 'Dancing garba'), join: X('તારી સાથે', 'With you') };
const face = (seed, o = {}) => ({ jaw: 1, cheek: 1, noseW: 1, noseH: 1, lip: 1, brow: 1.05, eye: 1, smile: .6, seed, ...o });
Object.assign(CAST, {
  brother: { ...CAST.jigo, id: undefined, avatar: 'm_track', gu: 'પાર્થ', en: 'Parth', age: 23, height: 1.77, build: .95, skin: 1, face: face(118, { jaw: 1.02, eye: 1.04, smile: .8 }), hair: { style: 'quiff', color: '#17100d' }, moustache: undefined, stubble: .3, hat: undefined, top: { type: 'hoodie', color: '#e07b1a' }, under: '#e07b1a', vest: '#20293a', bottom: { type: 'jeans', color: '#33425c' }, muffler: undefined, boots: '#e8e4da' },
  planner: { ...CAST.dhruvil, id: undefined, avatar: 'm_office', hat: undefined, gu: 'ક્રિશ સોલંકી', en: 'Krish Solanki', age: 25, height: 1.72, build: 1, skin: 2, face: face(131, { jaw: .98, noseW: 1.04 }), hair: { style: 'slick', color: '#120d0b' }, glasses: { style: 'round', color: '#22252d' }, stubble: .15, top: { type: 'puffer', color: '#1f7a57' }, under: '#e9e2d0', vest: undefined, bottom: { type: 'jeans', color: '#24304a' }, boots: '#3b2a22', backpack: undefined },
  gym: { ...CAST.jigo, id: undefined, avatar: 'm_hoodie', gu: 'મિલિંદ', en: 'Milind', age: 26, height: 1.82, build: 1.16, skin: 3, face: face(147, { jaw: 1.12, brow: 1.2 }), hair: { style: 'short', color: '#0f0b0a' }, moustache: undefined, stubble: .7, hat: undefined, top: { type: 'hoodie', color: '#b3273f' }, under: '#b3273f', vest: undefined, bottom: { type: 'jeans', color: '#1c1f28' }, muffler: undefined, boots: '#d8d8d8' },
  coder: { ...CAST.dhruvil, id: undefined, avatar: 'm_dhruvil', gu: 'ક્રિશ પરમાર', en: 'Krish Parmar', age: 24, height: 1.7, build: .9, skin: 1, face: face(163, { cheek: .95, eye: 1.05 }), hair: { style: 'mop', color: '#15100e' }, glasses: undefined, stubble: .25, top: { type: 'hoodie', color: '#4458c9' }, under: '#4458c9', vest: undefined, bottom: { type: 'jeans', color: '#50627e' }, boots: '#2c2c33', backpack: '#22283a' },
});
for (const f of FRIENDS) { const D = ROOMIE[f.id]; ROOMMATES[f.id] = { gu: f.gu, en: f.en, from: X('વડોદરા, ગુજરાત', 'Vadodara, Gujarat'), job: f.tag, vibe: D.vibe, greet: D.at.home, morning: D.at.home, night: D.at.sleep, angry: D.cold, thanks: SMALL.thanks, moneyAsk: SMALL.yes }; }
// when a real player is playing one of them, the roommate in the flat becomes someone else for that game
const ALT = { brother: ['ભાવિન', 'Bhavin', 'm_vest', ['#3f6b8a', '#2c3140']], planner: ['નિરવ', 'Nirav', 'm_dhruvil', ['#7a2f45', '#2b2e36']], coder: ['હર્ષિલ', 'Harshil', 'm_track', ['#54703f', '#33415e']], gym: ['રાજવીર', 'Rajveer', 'm_bhupat', ['#31536b', '#24272f']] }, ROOM = X('રૂમમેટ', 'Roommate');
CAST.gym.dye = ['#a3283d', '#24272f'];
for (const [k, [gu, en, avatar, dye]] of Object.entries(ALT)) CAST[k + '2'] = { ...CAST[k], gu, en, avatar, dye };
export class Friends {
  constructor(G) { this.G = G; this.list = FRIENDS.map(f => { const A = ALT[f.id], on = () => A && G.played(f.id); return Object.defineProperties({ ...f, x: 0, z: 0, act: 'home', t: Math.random(), data: ROOMIE[f.id] }, { gu: { get: () => on() ? A[0] : f.gu }, en: { get: () => on() ? A[1] : f.en }, tag: { get: () => on() ? ROOM : f.tag }, look: { get: () => on() ? f.id + '2' : f.id } }); }); this.T = 0; }
  by(id) { return this.list.find(f => f.id === id); }
  bond(f, v = 0) { const b = this.G.life.s.bonds; b[f.id] ??= f.id === 'brother' ? 72 : 58; return b[f.id] = clamp(b[f.id] + v, 0, 100); }
  name(f) { return this.G.hud.lang() === 'en' ? f.en : f.gu; }
  spotOf(e) { const G = this.G; return e[2] ? G.places[e[2]] : G.life.spot('ours'); }
  where(f) { // schedule first, then travel along the real street route for part of an hour
    const G = this.G, t = G.sky.time, P = f.plan; let i = 0; while (i < P.length - 1 && P[i + 1][0] <= t) i++; const e = P[i], q = P[(i + P.length - 1) % P.length], to = this.spotOf(e), from = this.spotOf(q), k = clamp((t - e[0]) / .55, 0, 1); f.goal = to; f.key = e[2];
    if (k < 1 && e[2] !== q[2]) { const id = i + (e[2] || ''); if (f.rid !== id) { f.rid = id; f.route = G.router.route(from.rx ?? from.x, from.rz ?? from.z, to.rx ?? to.x, to.rz ?? to.z)?.pts; } const R = f.route; if (R && R.length > 3) { const n = R.length / 2 - 1, u = k * n, a = Math.min(n - 1, Math.floor(u)), m = u - a; f.x = R[a * 2] + (R[a * 2 + 2] - R[a * 2]) * m; f.z = R[a * 2 + 1] + (R[a * 2 + 3] - R[a * 2 + 1]) * m; f.act = 'drive'; return; } }
    const j = this.list.indexOf(f), a = (to.yaw || 0); f.x = to.x + Math.cos(a) * (1.4 + j * .5) * (j % 2 ? 1 : -1); f.z = to.z - Math.sin(a) * (1.4 + j * .5) * (j % 2 ? 1 : -1); f.yaw = a; f.act = e[1]; }
  atHome() { return this.list.filter(f => (f.act === 'home' || f.act === 'sleep') && !f.join); }
  drop(f) { if (!f.ch) return; const G = this.G; f.ch.group.parent?.remove(f.ch.group); f.ch.group.rotation.set(0, 0, 0); G.giveChar(f.ch); f.ch = null; f.car = null; }
  update(dt) {
    const G = this.G, P = G.player; this.T -= dt; if (this.T < 0) { this.T = .4; for (const f of this.list) if (!f.join) this.where(f); }
    for (const f of this.list) {
      if (f.ch && f.as !== f.look) this.drop(f);      if (f.join) { this.follow(f, dt); continue; } const d = f.d = Math.hypot(f.x - P.x, f.z - P.z), out = f.act !== 'home' && f.act !== 'sleep' && f.act !== 'drive'; if (!out || d > 85) { this.drop(f); continue; } if (d > 70) continue; if (!f.ch) { f.ch = G.takeChar(f.as = f.look, 1); G.scene.add(f.ch.group); f.gy = f.yaw; }
      const g = f.ch.group, tk = G.talk?.person === f, busy = tk || d < 6; g.position.set(f.x, 0, f.z); f.gy += angd(f.gy, busy ? Math.atan2(P.x - f.x, P.z - f.z) : f.yaw) * Math.min(1, dt * 5); g.rotation.y = f.gy; f.ch.update(dt, { speed: 0, state: tk ? 'talk' : d < 24 && d > 7 ? 'wave' : f.act === 'food' ? 'drinkchai' : f.act === 'out' ? 'garba' : 'idle', talking: tk && G.talk.who === 'npc', look: d < 8 ? G.headPos : undefined }); if (d < .6 && d > .01) { P.x += (P.x - f.x) / d * (.6 - d); P.z += (P.z - f.z) / d * (.6 - d); }
      if (d < 2.6 && P.y < 2 && !P.car && !G.act && !G.talk) { G.hud.hint('E', X(`${f.gu} સાથે વાત કરો`, `Talk to ${f.en}`)); G.act = () => this.chat(f, f); } }
  }
  follow(f, dt) { const G = this.G, P = G.player; f.join -= dt; if (f.join <= 0) { f.join = 0; this.drop(f); G.hud.say(this.name(f), pick(f.data.bye), 4); this.where(f); return; } if (!f.ch) { f.ch = G.takeChar(f.as = f.look, 1); G.scene.add(f.ch.group); if (Math.hypot(f.x - P.x, f.z - P.z) > 40) { const a = rnd(6.28); f.x = P.x + Math.sin(a) * 14; f.z = P.z + Math.cos(a) * 14; } f.gy = 0; }
    const g = f.ch.group, i = this.list.filter(q => q.join).indexOf(f), c = P.car; if (c && !i) { if (f.car !== c) { f.car = c; c.v.group.add(g); const d = c.spec.driver; g.position.set(c.spec.twoWheeler || Math.abs(d.x) < .15 ? d.x : -d.x, d.y, d.z - (c.spec.twoWheeler || Math.abs(d.x) < .15 ? .55 : 0)); g.rotation.set(0, 0, 0); } g.visible = true; f.x = c.x; f.z = c.z; f.ch.update(dt, { speed: 0, state: c.spec.twoWheeler ? 'ride' : 'sit', talking: false }); return; } if (c) { g.visible = false; f.x = c.x; f.z = c.z; f.car = c; return; }
    if (f.car) { g.parent?.remove(g); G.scene.add(g); g.visible = true; f.car = null; f.x = P.x + 1; f.z = P.z + 1; g.rotation.set(0, 0, 0); } const a = P.yaw + Math.PI + (i - .5) * .8, tx = P.x + Math.sin(a) * 1.7, tz = P.z + Math.cos(a) * 1.7, dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz); let v = d > .5 ? Math.min(6.6, d * 1.9) : 0; if (d > 60) { f.x = tx; f.z = tz; v = 0; } if (v) { f.x += dx / d * v * dt; f.z += dz / d * v * dt; G.walls.push(f, .32); } f.gy += angd(f.gy, v ? Math.atan2(dx, dz) : Math.atan2(P.x - f.x, P.z - f.z)) * Math.min(1, dt * 7); g.position.set(f.x, 0, f.z); g.rotation.y = f.gy; const tk = G.talk?.person === f; f.ch.update(dt, { speed: v, state: tk ? 'talk' : v > 3.3 ? 'run' : v > .3 ? 'walk' : 'idle', talking: tk && G.talk.who === 'npc', look: d < 5 ? G.headPos : undefined }); if (d < 1.4 && !v && !G.act && !G.talk && Math.hypot(P.vx, P.vz) < .2) { G.hud.hint('E', X(`${f.gu} સાથે વાત કરો`, `Talk to ${f.en}`)); G.act = () => this.chat(f, f); } }
  // ----- talking: in person, on the phone or on video
  menu(f, via) { const G = this.G, D = f.data, b = this.bond(f), s = G.life.s, now = pick(D.at[f.join ? 'out' : f.act] || D.at.home), A = []; const T = pick(D.talks); A.push({ t: X('કેવું ચાલે છે? વાત કર ને.', 'How is it going? Talk to me.'), bond: 2, top: 1, fn: t => { t.o.nodes = T.nodes; t.node(T.start || 'a'); } });
    if (s.heist && !(s.heist.crew ||= []).includes(f.id)) A.unshift({ t: HEIST_TALK.ask, k: 1, fn: t => { const ok = this.G.crimes.agrees(f), l = pick(ok ? HEIST_TALK.yes : HEIST_TALK.no); t.npc(l, () => { t.end(); if (ok) this.G.crimes.join(f); }); } }); if (f.join) A.push({ t: X('ચાલ હવે, તું જા. પછી મળીએ.', 'Alright, you head off. See you later.'), k: 1, fn: t => { f.join = .01; t.npc(pick(D.bye), () => t.end()); } }); else A.push({ t: X('મારી સાથે ફરવા આવ!', 'Come hang out with me!'), k: 1, fn: t => { const ok = b > 30 && f.act !== 'sleep' && !(f.act === 'work' && Math.random() < .5); t.npc(pick(ok ? SMALL.yes : SMALL.busy), () => { t.end(); if (ok) { this.invite(f); } }); } });
    A.push({ t: X('થોડા પૈસા આપીશ? $60', 'Could you lend me $60?'), k: 1, ok: () => s.lent !== s.d, fn: t => { const ok = b > 50 && s.lent !== s.d; t.npc(pick(ok ? SMALL.yes : SMALL.no), () => { t.end(); if (ok) { s.lent = s.d; G.pay(60); this.bond(f, -8); } }); } }); return { say: now, a: A }; }
  chat(f, person, view, via) { const G = this.G, D = f.data, b = this.bond(f), M = this.menu(f, via), hi = b < 28 ? pick(D.cold) : via === 'video' ? pick(D.video) : via ? pick(D.pickup) : null; if (person?.n) person.n.talk = 99; G.talks.start({ person, name: this.name(f), voice: f.id === 'planner' ? 'dhruvil' : 'jigo2', nodes: {}, start: M, hi, view, via, by: f, ai: this.mind(f, M), speak: t => { if (person?.n) person.n.talk = t; }, done: v => { this.bond(f, v); if (person?.n) person.n.talk = 0; if (Math.abs(v) > 8) G.hud.note(v > 0 ? X(`${f.gu} સાથે દોસ્તી વધી`, `${f.en}: closer than before`) : X(`${f.gu} નારાજ છે`, `${f.en}: upset with you`), v > 0 ? 'ok' : 'bad'); } }); }
  // what a live talk needs to know about a roommate, and what they can agree to
  mind(f, M) {
    const G = this.G, s = G.life.s, busy = f.act === 'sleep' || f.act === 'work' && Math.random() < .5;
    return { who: () => G.brain.friend(f), before: (s.logs ||= {})[f.id], keep: n => s.logs[f.id] = n, fixed: (M?.a || []).filter(q => !q.top), can: () => [!f.join && !busy && this.bond(f) > 30 && 'join', s.lent !== s.d && this.bond(f) > 50 && 'lend'].filter(Boolean),
      act: w => { if (w === 'join' && !f.join) { this.invite(f); return 1; } if (w === 'lend' && s.lent !== s.d) { s.lent = s.d; G.pay(60); this.bond(f, -8); } } };
  }
  invite(f) { f.join = 240; if (this.G.inside) { f.x = this.G.inside.from.x; f.z = this.G.inside.from.z; } this.G.hud.note(X(`${f.gu} આવે છે!`, `${f.en}: coming along`), 'ok'); }
  // ----- texts
  thread(id) { return this.G.life.s.chat[id] ||= []; }
  text(id, l, me, quiet) { const G = this.G, c = this.thread(id); c.push({ m: me ? 1 : 0, t: l, h: G.sky.time, d: G.life.s.d, u: me || quiet ? 0 : 1 }); if (c.length > 24) c.shift(); G.phone?.refresh(); }
  nudge() { const G = this.G, f = pick(this.list.filter(f => f.act !== 'sleep')); if (!f || G.life.s.jail) return; const l = pick(f.data.texts); this.text(f.id, l); G.hud.note(X(`${f.gu}: ${l.gu}`, `${f.en}: ${l.en}`), 'msg'); G.sfx('phone'); }
  ring() { const f = pick(this.list.filter(f => f.act !== 'sleep' && f.act !== 'drive' && !f.join)); if (f) this.G.phone.incoming(f, Math.random() < .4); }
}
