// Trouble the server owner sends from their page (src/people.js). Each one goes through the game's own death, arrest,
// jail, needs, driving and weather. It waits in the saved game until it can happen without leaving the player stuck,
// and what it took is remembered so "Undo all trouble" can give it back.
import { UI } from './story.js';
import { knock } from './ragdoll.js';
import { money } from './life.js';
import { X } from './talk.js';

const WAITS = /^(debt|nobank|jail|undo)$/; // these still happen for somebody who was away; the rest go stale
const FREE = /^(debt|nobank|broke|flat|dry|blizzard|stars|undo)$/; // nothing to get the player out of first
const NOT_IN_JAIL = /^(stars|caught|broke|flat|dry|sky|launch|far|rickshaw)$/;
const SAID = {
  kill: ['તને પતાવી દીધો', 'finished you off'], starve: ['તને ભૂખ્યો કરી દીધો. જલદી કંઈ ખા!', 'emptied your stomach. Eat something!'], freeze: ['તને ઠંડીમાં થીજવી દીધો', 'is freezing you'],
  debt: ['તારા પર દેવું ચડાવ્યું', 'put you in debt'], nobank: ['તારું બેંક ખાતું ખાલી કર્યું', 'emptied your bank'], stars: ['પોલીસ તારી પાછળ લગાડી', 'set the police on you'], caught: ['તને પકડાવી દીધો', 'had you arrested'], jail: ['તને જેલમાં નાખ્યો', 'put you in jail'],
  broke: ['તારી ગાડી બગાડી. રિપેર કરાવ (ફોન > ગેરેજ).', 'broke your car down. Get it repaired (Phone > Workshop).'], flat: ['તારી ગાડીમાં પંચર પાડ્યું', 'gave you a flat tyre'], dry: ['તારી ગાડીનું પેટ્રોલ કાઢી લીધું', 'drained your fuel'],
  sky: ['તને આકાશમાંથી ફેંક્યો', 'dropped you from the sky'], launch: ['તને હવામાં ઉડાડ્યો', 'launched you into the air'], far: ['તને દૂર મોકલી દીધો', 'sent you far away'], rickshaw: ['તારી ગાડી બદલીને રિક્ષા આપી', 'swapped your ride for a rickshaw'], blizzard: ['તારા માટે બરફનું તોફાન મોકલ્યું', 'sent you a private blizzard'], undo: ['બધી તકલીફ પાછી લઈ લીધી', 'took all the trouble back'],
};

export class Trouble {
  constructor(G) { this.G = G; this.storm = null; this.air = 0; }
  get s() { return this.G.life.s; }
  get queue() { return Array.isArray(this.s.trq) ? this.s.trq : this.s.trq = []; }
  // the weather everybody else has: a private blizzard is never saved or passed on to friends
  weather() { return this.storm?.was || this.G.sky.kind; }
  take(g) {
    if (!Object.hasOwn(SAID, g.bad)) return; const at = Date.now() - (+g.age || 0) * 1000;
    if (g.bad === 'undo') this.s.trq = [];
    this.queue.push({ do: g.bad, n: Math.round(+g.n) || 0, at }); if (this.queue.length > 24) this.queue.shift();
  }
  drop(re) { this.s.trq = this.queue.filter(q => !re.test(q.do)); }
  // ----- the owner's other helps end the matching trouble
  healed() { const a = this.s.ail; if (a) { delete a.starve; delete a.freeze; } this.drop(/^(kill|starve|freeze)$/); }
  freed() { if (this.s.ail) delete this.s.ail.jail; this.drop(/^(jail|caught)$/); }
  fixed() { const a = this.s.ail; if (a) for (const k of ['car', 'broke', 'flat', 'dry']) delete a[k]; this.drop(/^(broke|flat|dry)$/); const c = this.G.homeCar; if (c && !c.gone) { c.dmg = c.dead = 0; c.v.setDamage(0); } }
  revived() { const a = this.s.ail; if (!a) return; if (a.starve) this.s.hunger = Math.max(this.s.hunger, 40); delete a.starve; delete a.freeze; }
  // falling onto the ground after the sky drop or the launch
  landed(v) {
    if (!this.air) return; this.air = 0; if (v > -12) return; const G = this.G, P = G.player;
    if (!G.can('god')) P.hp = Math.max(5, P.hp - 55); P.hurtT = 1; G.jolt(14, 0, 0); G.sfx('crash', P, .6); knock(P, Math.sin(P.yaw) * 6, Math.cos(P.yaw) * 6);
  }
  busy() { const G = this.G, P = G.player; return !G.playing || G.demo || G.paused || G.dying || G.busy || G.tune.bay.on || !!P.rag || this.air; }
  // out of whatever they are in: menu, talk, race, ride, plane, train, car, building
  ground(keepCar) {
    const G = this.G, P = G.player; G.hud.close(); if (G.talk) G.talks.clear(); if (G.race.on) G.race.end(X('રેસ છોડી દીધી', 'Race abandoned')); if (G.uber.on) G.uber.end(); G.thru.clear(); G.multi.getOff();
    if (G.plane.on) G.plane.exit(); if (G.rail.riding) { G.rail.riding = null; this.s.rail = null; G.me.group.visible = true; [P.x, P.z] = G.rail.station.w(0, 5); }
    if (G.inside) G.leaveNow(true); if (P.car && !keepCar) G.exit(true); P.vx = P.vz = P.vy = P.y = 0;
  }
  die(title) {
    const G = this.G, P = G.player, jailed = !!this.s.jail; this.revived(); this.ground(); P.hp = 0; P.warm = 100;
    if (jailed) G.whiteout(title, UI.hospitalSub, 'policehq', 0, () => { P.hp = 60; G.enterNow('jail', {}); }); else {
      const w = this.s.was ||= {}, card = this.s.hc && G.hosp.nearest(P.x, P.z); if (!card) w.cash = (w.cash || 0) + Math.max(0, Math.min(40, G.save.cash)); // the hospital's bill, given back by undo
      G.hosp.whiteout(title, UI.hospitalSub);
    }
  }
  car() { const G = this.G, c = G.player.car || G.homeCar; return c && !c.gone ? c : null; }
  // the player's own car goes and a rickshaw (or the car they had) stands in its place
  swap(id) {
    const G = this.G, P = G.player, driving = !!P.car; if (driving) G.exit(true); const old = G.homeCar;
    if (old && !old.gone) { old.quit = 1; old.mode = 'ai'; old.path = null; old.mine = 0; }
    const c = G.homeCar = G.deliverCar(id, true); c.mine = 1; G.tune.fit(c); if (driving) { if (old) { c.x = old.x; c.z = old.z; c.yaw = old.yaw; c.sync(0); } G.getIn(c); }
  }
  run(q) {
    const G = this.G, P = G.player, s = this.s, L = G.life, k = q.do;
    if (s.jail && NOT_IN_JAIL.test(k)) return; if (!FREE.test(k) && k !== 'kill' && k !== 'jail') this.ground(k === 'far');
    const a = s.ail ||= {}, was = s.was ||= {}, here = () => { const p = G.pos(); was.pos ||= { x: Math.round(p.x), z: Math.round(p.z) }; };
    let extra = '';
    if (k === 'kill') this.die(UI.wasted);
    else if (k === 'starve') { s.hunger = 0; a.starve = 1; }
    else if (k === 'freeze') { P.warm = 0; a.freeze = 1; }
    else if (k === 'debt') { const n = Math.max(1, Math.min(1e6, q.n || 1000)), before = G.save.cash; G.save.cash = -n; was.cash = (was.cash || 0) + before + n; extra = ` (${money(-n)})`; }
    else if (k === 'nobank') { const B = was.bank ||= {}; for (const id of L.acctIds()) { const c = L.acct(id), w = B[id] ||= [0, 0], x = Math.max(0, c.chq), y = Math.max(0, c.sav); w[0] += x; w[1] += y; c.chq -= x; c.sav -= y; } }
    else if (k === 'stars') G.police.set(5);
    else if (k === 'caught') { G.police.set(Math.max(3, G.police.stars)); G.busted(true); }
    else if (k === 'jail') {
      if (s.jail && !a.jail) was.jail = { h: s.jail.h, full: s.jail.full }; // a sentence of their own: undo goes back to it
      const h = Math.max(1, Math.min(72, q.n || 24)), cell = () => { L.s.jail.h = L.s.jail.full = h; }; a.jail = 1;
      if (s.jail) cell(); else { this.ground(); G.police.clear(); G.whiteout(UI.busted, X('સર્વરના માલિકનો હુકમ.', 'By order of the server owner.'), 'policehq', 0, () => { G.lifeui.jailed(3); cell(); G.enterNow('jail', {}); }); }
      extra = ` (${h}h)`;
    }
    else if (k === 'broke' || k === 'flat' || k === 'dry') {
      const c = this.car(); if (a.car !== c?.id) { delete a.broke; delete a.flat; delete a.dry; } a.car = c?.id || 'rickshaw'; a[k] = 1;
      if (c) { c.dmg = Math.max(c.dmg, k === 'broke' ? .8 : .05); if (k === 'broke') c.dead = 1; c.v.setDamage(c.dmg); }
    }
    else if (k === 'sky' || k === 'launch') { here(); this.air = 1; if (k === 'sky') { P.y = 120; P.vy = -.1; } else { P.y = .1; P.vy = 40; G.sfx('crash', P, .5); G.jolt(10, 0, 0); } }
    else if (k === 'far') { here(); const from = G.pos(); let to = null; for (let i = 0; i < 12; i++) { const p = G.anywhere(); if (!p) continue; to = p; if (Math.hypot(p.x - from.x, p.z - from.z) > 1500) break; } if (to) G.dials.tp(to); }
    else if (k === 'rickshaw') { const c = G.homeCar; if ((P.car || c)?.id !== 'rickshaw') { if (c && !c.gone) was.car ||= c.id; this.swap('rickshaw'); } }
    else if (k === 'blizzard') this.storm = { was: this.storm?.was || G.sky.kind, left: 120 };
    else if (k === 'undo') this.undo();
    const en = G.hud.lang() === 'en'; G.hud.money(); G.hud.note(X(`સર્વરના માલિકે ${SAID[k][0]}${extra}`, `The server owner ${SAID[k][1]}${en ? extra : ''}`), k === 'undo' ? 'ok' : 'warn');
  }
  undo() {
    const G = this.G, P = G.player, s = this.s, a = s.ail || {}, was = s.was || {};
    if (this.storm) { G.sky.set(this.storm.was); this.storm = null; }
    this.healed(); s.hunger = Math.max(s.hunger, 60); P.warm = 100; P.hp = 100; this.fixed(); G.police.clear();
    if (was.cash) G.save.cash = Math.round((G.save.cash + was.cash) * 100) / 100;
    for (const [id, [x, y]] of Object.entries(was.bank || {})) { const c = G.life.acct(id); if (c) { c.chq = Math.round((c.chq + x) * 100) / 100; c.sav = Math.round((c.sav + y) * 100) / 100; } else G.save.cash = Math.round((G.save.cash + x + y) * 100) / 100; } // account closed since: as cash
    if (was.car) { this.ground(); this.swap(was.car); }
    if (s.jail && a.jail && was.jail) { s.jail.h = Math.max(.1, was.jail.h - (s.jail.full - s.jail.h)); s.jail.full = was.jail.full; }
    else if (s.jail && a.jail) G.lifeui.free(X('તું આઝાદ છે!', 'You are free!')); else if (was.pos && !s.jail) { this.ground(); G.dials.tp(was.pos); }
    s.ail = {}; s.was = {};
  }
  tick(dt) {
    const G = this.G, P = G.player, s = this.s; if (G.paused || G.demo) return;
    if (P.rag && (P.car || P.ride || G.plane.on || G.rail.riding)) P.rag = null; // a knock-down only plays out on foot
    if (this.air) { P.vy = Math.max(P.vy, -34); if (P.car || G.inside || P.y <= 0 && P.vy <= 0 || this.G.dial.fly) this.air = 0; }
    const t = this.storm; if (t) { if (G.sky.kind !== 'blizzard') { t.was = G.sky.kind; G.sky.set('blizzard'); } if ((t.left -= dt) <= 0) { this.storm = null; G.sky.set(t.was); } }
    const a = s.ail;
    if (a && (a.starve || a.freeze) && !G.dying) {
      if (a.starve && s.hunger > 0) delete a.starve;
      if (a.freeze && (G.can('god') || G.can('fed'))) delete a.freeze;
      if (a.freeze) P.warm = 0; if (a.starve || a.freeze) P.hp -= dt * (a.freeze ? 3 : 4);
      if (P.hp <= 0 && !this.busy()) this.die(a.freeze ? UI.frozen : UI.wasted);
    }
    const q = s.trq?.[0]; if (!q) return;
    if (!WAITS.test(q.do) && Date.now() - q.at > 18e4) return void s.trq.shift();
    if (this.busy()) return; s.trq.shift(); this.run(q); G.persist();
  }
}
