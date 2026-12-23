// Conversations where the player picks the answer. The same engine drives street chats, phone calls and FaceTime.
import { esc } from './hud.js';
import { clamp, pick } from './actors.js';
import { CONVOS } from './talkdata.js';
const X = (gu, en) => ({ gu, en });
const dur = l => 1.5 + Math.max(l.gu.length * .058, l.en.length * .046);
class WorldView { // subtitles plus a numbered list of replies
  constructor(G) { this.G = G; }
  show(name, l, me) { this.G.hud.sub_(name, l, true); this.G.hud.put('choose', ''); if (this.G.talk) { this.G.talk.who = me ? 'jigo' : 'npc'; } }
  ask(name, l, A, sel) { const h = this.G.hud; h.put('sub', ''); h.put('choose', `<p>${name ? `<b>${esc(name)}</b>` : ''}${h.t(l)}</p>${A.map((a, i) => `<button data-i="${i}" class="${i === sel ? 'on' : ''}"><kbd>${i + 1}</kbd><span>${h.t(a.t)}</span></button>`).join('')}`); }
  clear() { this.G.hud.put('sub', ''); this.G.hud.put('choose', ''); this.G.talk = null; }
}
// who each conversation suits: gender, youngest, oldest
const WHO = { student: ['m', 16, 32], hockey_mom: ['f', 24, 58], farmer: ['m', 50, 99], bus_driver: ['m', 28, 65], nurse: ['f', 22, 60], uncle: ['m', 42, 80], trucker: ['m', 25, 62], barista: ['f', 17, 40], shoveler: ['m', 14, 28], caregiver: ['f', 22, 62], artist: ['m', 22, 70], baker: ['f', 40, 80], realtor: ['f', 28, 60], jogger: ['f', 18, 45], chess_senior: ['m', 56, 99], tourist: ['m', 20, 70] };
export class Talk {
  constructor(G) { this.G = G; this.world = new WorldView(G); G.hud.choose.addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.pick(+b.dataset.i); }); }
  get on() { return !!this.o; }
  // o: { person, name, nodes, start, hi, voice, view, done(bond) }
  open(o) { const G = this.G; this.o = o; this.v = o.view || this.world; this.bond = 0; this.age = 0; if (this.v === this.world) { G.talk = { chat: 1, person: o.person, who: 'npc', age: 0, t: 0 }; G.player.vx = G.player.vz = 0; G.hud.hint(); } }
  // a fixed exchange: L is [{ me, l, run }]
  script(L, o) { this.open(o); this.G.audio.preload(L.map(q => q.l.gu)); let i = 0; const next = () => { const q = L[i++]; if (!q) return this.end(); q.run?.(); q.me ? this.me(q.l, next) : this.npc(q.l, next); }; next(); }
  me(l, then) { const G = this.G; this.mode = 'me'; this.age = 0; this.t = dur(l) * .8; this.v.show(G.me_, l, true); const d = G.voice('jigo', l.gu); if (d) this.t = d + .3; this.then = then; }
  start(o) { this.open(o); o.hi ? this.npc(o.hi, () => this.node(o.start)) : this.node(o.start); }
  npc(l, then) { this.mode = 'say'; this.then = then; this.line = l; this.t = dur(l); this.age = 0; this.v.show(this.o.name, l, false); const d = this.G.voice(this.o.voice || 'ped', l.gu); if (d) this.t = d + .45; this.o.speak?.(this.t); }
  node(k) { const n = typeof k === 'string' ? this.o.nodes[k] : k; if (!n) return this.end(); this.cur = n; this.npc(n.say, () => this.ask(n)); }
  ask(n) { this.G.audio.preload(n.a.map(a => a.t.gu)); this.mode = 'ask'; this.sel = 0; this.age = 0; this.v.ask(this.o.name, n.say, n.a, 0); }
  pick(i) { const c = this.cur?.a[i], G = this.G, s = G.life.s; if (this.mode !== 'ask' || !c) return; this.bond += c.bond || 0; if (c.mood) s.mood = clamp(s.mood + c.mood, 0, 100); if (c.cash) c.cash > 0 ? G.pay(c.cash) : G.life.can(-c.cash) && G.life.spend(-c.cash, X('મદદ', 'Helping out')); this.mode = 'me'; this.age = 0; this.t = dur(c.t) * .72; this.v.show(G.me_, c.t, true); const d = G.voice('jigo', c.t.gu); if (d) this.t = d + .3; if (c.reply) G.audio.preload([c.reply.gu]); this.then = () => { const go = () => c.next ? this.node(c.next) : this.end(c.act); c.fn ? c.fn(this) : c.reply && !c.next ? this.npc(c.reply, go) : go(); }; }
  key(k) { if (this.mode !== 'ask') { if (this.age > .25 && /^(KeyE|Space|Enter)$/.test(k)) this.then(); return; } const n = this.cur.a.length, d = /^(?:Digit|Numpad)(\d)$/.exec(k); if (d) return this.pick(d[1] - 1); if (/^(KeyS|ArrowDown)$/.test(k)) this.sel = (this.sel + 1) % n; else if (/^(KeyW|ArrowUp)$/.test(k)) this.sel = (this.sel + n - 1) % n; else if (/^(KeyE|Enter|Space)$/.test(k)) return this.pick(this.sel); else return; this.v.ask(this.o.name, this.cur.say, this.cur.a, this.sel); }
  tick(dt) { if (!this.o) return; this.age += dt; if (this.G.talk) this.G.talk.age = this.age; if (this.mode !== 'ask' && (this.t -= dt) < 0) this.then(); }
  end(act) { const o = this.o, b = this.bond; if (!o) return; this.o = null; this.mode = ''; this.v.clear(); o.done?.(b, act); this.G.persist(); }
  // ----- people on the street
  rel(k) { return this.G.life.s.rel[k] ||= { b: 0, n: 0 }; }
  role(p) { if (p.cv) return p.cv; const l = p.c?.look || {}, L = CONVOS.filter(c => { const q = WHO[c.id]; return !q || (!q[0] || q[0] === l.gender) && l.age >= q[1] && l.age <= q[2]; }); return p.cv = L[(p.seed || 0) % L.length]; }
  street(p) {
    const G = this.G, c = this.role(p), r = this.rel(c.id), en = G.hud.lang() === 'en'; p.st = 'talk'; p.t = 999; p.ch = p.c; if (r.day === G.life.s.d && r.n) { p.t = 3.5; G.barkT = 0; return G.bark(p, r.b < -5 ? c.hated : c.liked); }
    this.start({ person: p, name: en ? c.role.en : c.role.gu, nodes: c.nodes, start: c.start || 'a', hi: r.n ? r.b < -5 ? c.hated : r.b > 5 ? c.liked : c.hi : c.hi, done: b => { r.n++; r.day = G.life.s.d; r.b = clamp(r.b + b, -100, 100); if (b <= -10) { p.st = 'flee'; p.t = 5; G.sfx('mission_fail'); if (r.b < -30) G.crime(.5); G.hud.note(X(`${c.role.gu} નારાજ થઈ ગયા`, `${c.role.en}: now annoyed with you`), 'bad'); } else if (b > 8) { p.st = 'garba'; p.t = 4; setTimeout(() => p.st === 'garba' && (p.st = 'walk'), 4500); G.life.s.mood = clamp(G.life.s.mood + 4, 0, 100); if (r.b >= 24 && !r.c) { r.c = 1; G.hud.note(X(`${c.role.gu}એ નંબર આપ્યો. ફોનમાં છે.`, `${c.role.en}: number saved to your contacts`), 'ok'); G.sfx('bell'); } else G.hud.note(X(`${c.role.gu} ખુશ થઈ ગયા`, `${c.role.en}: likes you more`), 'ok'); } else { p.st = 'walk'; p.t = 0; } } });
  }
}
export { X };
