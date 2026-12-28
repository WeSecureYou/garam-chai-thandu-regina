// Notifications you can answer: a friend asks you along (heist, race, mission, meet-up), or the game offers to bring
// friends into what you are starting. The game keeps running; nothing covers the road. Y and N answer from the keyboard.
import { X } from './talk.js';
import { esc } from './hud.js';
import { keyName } from './keys.js';
import { COURSES } from './race.js';
export class Invites {
  constructor(G) { this.G = G; this.q = []; this.cur = null; this.t = 8; this.evT = 260; this.offered = {}; }
  b(o) { return esc(this.G.hud.lang() === 'en' ? o.en : o.gu); }
  // why a player cannot answer right now, if they cannot
  get busy() { const G = this.G; return !!(G.life.s.jail || G.dying || G.race.on || G.inside?.job || G.demo); }
  // o: icon, title, sub, yes, no, key (one at a time per key), ttl, on(answer)
  ask(o) {
    if (o.key && (this.cur?.o.key === o.key || this.q.some(q => q.key === o.key))) return; if (o.first) { // someone is waiting on the start line for this answer: it goes ahead of the card that is up, which comes back after
      const c = this.cur; this.q.unshift(o); if (c && !c.o.first) { clearInterval(c.tm); c.d.remove(); this.cur = null; this.q.splice(1, 0, { ...c.o, ttl: Math.max(8, Math.ceil((c.end - performance.now()) / 1000)) }); } if (!this.cur) this.next(); return;
    }
    if (this.q.length > 3) return o.on?.(0); this.q.push(o); if (!this.cur) this.next();
  }
  next() {
    const o = this.q.shift(); if (!o) return; const G = this.G, ttl = o.ttl || 22, d = document.createElement('div'), k = !document.body.classList.contains('touch'); d.className = 'inv'; d.setAttribute('role', 'alertdialog');
    const shortcut = code => k ? `<kbd>${esc(keyName(code))}</kbd>` : '';
    const seconds = n => `${n} ${G.hud.lang() === 'en' ? 's' : 'સે.'}`;
    const race = o.key?.startsWith('race:');
    const late = race ? this.b(X('મોડી એન્ટ્રી માટે જગ્યા જોઈએ.', 'Late entry depends on space.')) : '';
    d.innerHTML = `<div class="tx"><b>${this.b(o.title)}</b>${o.sub ? `<span>${this.b(o.sub)}${late ? ' · ' + late : ''}</span>` : ''}</div>
      <em role="timer">${seconds(ttl)}</em>
      <div class="bt"><button data-v="0">${shortcut('KeyN')}${this.b(o.no || X('હમણાં નહીં', 'Not now'))}</button>
        <button class="y" data-v="1">${shortcut('KeyY')}${this.b(o.yes || X('ચાલ!', 'Join'))}</button></div>`;
    d.setAttribute('aria-label', G.hud.lang() === 'en' ? o.title.en : o.title.gu);
    document.body.append(d); const c = this.cur = { o, d, end: performance.now() + ttl * 1000 }; d.onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v !== undefined) this.answer(+v); }; G.sfx('phone'); const em = d.querySelector('em'); c.tm = setInterval(() => { const l = Math.ceil((c.end - performance.now()) / 1000); if (l > 0 && em.textContent !== seconds(l)) em.textContent = seconds(l); if (l <= 0) this.answer(0, 1); }, 250);
  }
  answer(v, late, silent) { const c = this.cur; if (!c) return; clearInterval(c.tm); this.cur = null; c.d.classList.add('out'); setTimeout(() => c.d.remove(), 260); if (v && !late && !silent) this.G.sfx('bell'); if (!silent) c.o.on?.(v);
    if (v && !silent && c.o.key?.startsWith('race:') && this.G.multi.raceSaid?.v) {
      this.waitForGrid = { by: c.o.key.slice(5), until: c.end + 6000 };
    }
    setTimeout(() => !this.cur && this.next(), 500); }
  // Y or N while a card is up
  key(k) { if (this.G.phone.bell || !this.cur || k !== 'KeyY' && k !== 'KeyN') return false; this.answer(k === 'KeyY' ? 1 : 0); return true; }
  drop(key, silent) { this.q = this.q.filter(q => q.key !== key); if (this.cur?.o.key === key) this.answer(0, 1, silent); }
  dropFrom(id) { const suf = ':' + id; this.q = this.q.filter(q => !(q.key && q.key.endsWith(suf))); if (this.cur?.o.key?.endsWith(suf)) this.answer(0, 1, true); }
  dropRoom() { const re = /^(meet|chase|race|job):|^(heist|ev)$/; this.q = this.q.filter(q => !(q.key && re.test(q.key))); if (this.cur?.o.key && re.test(this.cur.o.key)) this.answer(0, 1, true); }
  // ----- the player started something: offer to bring friends. In a room everyone is asked; on your own you get a link to send.
  offer(kind, c) {
    const G = this.G, M = G.multi, on = M.on && M.others.size, T = { heist: X('લૂંટ', 'the heist'), race: X('રેસ', 'the race'), mission: X('મિશન', 'the mission') }[kind]; if (!on && this.offered[kind]) return; this.offered[kind] = 1;
    this.ask({ icon: kind, key: 'offer', ttl: 16, title: X(`${T.gu}માં મિત્રોને બોલાવવા છે?`, `Bring friends into ${T.en}?`), sub: on ? X(`${M.others.size} મિત્ર ઓનલાઇન છે`, `${M.others.size} online right now`) : X('લિંક મોકલ, સાથે રમો', 'Send them a link and play it together'), yes: X('બોલાવો', 'Invite'), on: v => { if (v) this.send(kind, c); } });
  }
  async send(kind, c) {
    const G = this.G, M = G.multi; if (!M.on || !M.others.size) { if (!M.on) { G.hud.note(X('રૂમ બને છે…', 'Opening a room…'), 'ok'); await M.host(); } if (M.on) G.lobby.share(kind === 'heist' ? G.life.s.heist?.mode || 'loud' : ''); return; }
    if (kind === 'heist') M.askHeist(); else if (kind === 'race') M.callRace(c); else if (kind === 'mission') M.callJob(); else M.meet();
  }
  // ----- from the network (see got in multi.js)
  got(id, o, d) {
    const G = this.G, M = G.multi, n = o.d.n, from = `${d.t}:${id}`, spot = { x: Math.max(-8000, Math.min(8000, +d.x || 0)), z: Math.max(-8000, Math.min(8000, +d.z || 0)) };
    if (d.t === 'meet') { if (!this.busy) this.ask({ icon: 'meet', key: from, title: X(`${n} તને બોલાવે છે`, `${n} wants you to come over`), sub: X('હા પાડે તો સીધો તેની પાસે', 'Say yes and you are there'), on: v => { if (v && this.busy) return G.hud.note(X('હમણાં નહીં જવાય', 'Not right now'), 'warn'); if (v) M.hop(id); } }); return; }
    if (d.t === 'chase') { if (!this.busy && !G.police.stars) this.ask({ icon: 'chase', key: from, ttl: 14, title: X(`${n} પાછળ પોલીસ પડી છે!`, `The police are after ${n}!`), sub: X('નકશા પર રસ્તો જોઈએ?', 'Want the route on your map?'), yes: X('મદદે જાઉં', 'Go help'), on: v => { if (v && this.busy) return G.hud.note(X('હમણાં નહીં જવાય', 'Not right now'), 'warn'); if (v) { G.waypoint = { ...spot, r: 6 }; G.routeT = 0; } } }); return; }
    // a race put on for the whole server: whoever says yes in time is on the grid
    if (d.t === 'ev' && id === 'host') return this.event(d.c); if (d.t === 'evy' && M.hosting && this.ev) this.ev.in.add(id);
  }
  event(c) { const C = COURSES.find(q => q.id === c), G = this.G; if (!C || this.busy || G.missions.cur || G.uber.on || G.police.stars || G.player.ride) return; this.ask({ icon: 'race', key: 'ev', ttl: 20, title: X('સર્વર રેસ શરૂ થાય છે', 'A server race is starting'), sub: X(`${C.gu}, એન્ટ્રી મફત`, `${C.en}, free entry`), on: v => { if (!v) return; if (this.busy || G.missions.cur || G.uber.on || G.police.stars || G.player.ride) return G.hud.note(X('હમણાં રેસમાં નહીં જોડાય', 'Cannot join the race right now'), 'warn'); const M = G.multi; M.allowRace(c, 'host'); if (M.hosting) { if (this.ev?.c === c) this.ev.in.add('host'); } else M.tell('evy', {}, 'host'); G.hud.note(X('નામ લખાયું. થોડી વારમાં શરૂ!', 'You are on the list. Starting shortly!'), 'ok'); } }); }
  // called about once a second by the frame
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 1; const G = this.G, M = G.multi, on = M.on && M.others.size; if (!on) { if (this.ev) { this.ev = null; this.drop('ev', true); } return; }
    const st = G.police.stars; if (st >= 3 && !(this.was >= 3) && performance.now() - (this.chT || -1e9) > 12e4) { this.chT = performance.now(); const p = G.pos(); M.tell('chase', { x: +p.x.toFixed(1), z: +p.z.toFixed(1) }); } this.was = st;
    if (!M.hosting) return; if (this.ev) { if ((this.ev.t -= 1) <= 0) { const E = this.ev; this.ev = null; const ids = [...E.in].filter(q => q === 'host' || M.others.has(q)); if (ids.length > 1) { const ai = G.race.aiCount(ids.length, C_AI(E.c)), seed = 1 + Math.floor(Math.random() * 999999); M.tell('rgo', { c: E.c, ids, ai, seed }); if (ids.includes('host')) M.grid(E.c, ids, ai, seed); } else if (ids.length) { const w = X('બીજું કોઈ આવ્યું નહીં. રેસ ફરી થશે.', 'Nobody else signed up. There will be another one.'); ids[0] === 'host' ? G.hud.note(w, 'warn') : M.tell('evn', {}, ids[0]); } } return; }
    if ((this.evT -= 1) > 0) return; this.evT = 600; const L = COURSES.filter(q => q.id !== this.last), C = L[Math.floor(Math.random() * L.length)]; this.last = C.id; this.ev = { c: C.id, t: 23, in: new Set() }; M.tell('ev', { c: C.id }); this.event(C.id);
  }
}
const C_AI = id => COURSES.find(q => q.id === id)?.free ? 3 : 2;
