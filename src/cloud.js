// Saved games, accounts and named servers. Everything is kept on this device first, then copied to the database (api/cloud.js),
// so the game still works without a connection and carries on from the same moment on any other device.
import { esc } from './hud.js';
import { brand, icon } from './menu.js';
import { who } from './lobby.js';
import { MISSIONS } from './story.js';
import { VEHICLES } from './vehicles.js';
import { WEATHER } from './sky.js';
import { clamp } from './actors.js';
import { Trouble } from './trouble.js';

const X = (gu, en) => ({ gu, en });
const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(36).padStart(2, '0')).join(''), nap = t => new Promise(r => setTimeout(r, t));
const KEEP = ['vol', 'radio', 'fx', 'music', 'vox', 'vspd', 'vpit', 'vtone', 'lang', 'name', 'season', 'seat', 'live', 'voice', 'mblur', 'surr', 'glance', 'bob', 'keys', 'pad'], MAX = 6;
const num = (v, d = 0) => Number.isFinite(v) ? v : d;
const ERR = {
  name: X('નામ ૩ થી ૨૦ અક્ષરનું, જગ્યા વગર', 'A name needs 3 to 20 letters or numbers, no spaces'), pass: X('પાસવર્ડ ઓછામાં ઓછો ૬ અક્ષરનો', 'The password needs at least 6 characters'), taken: X('આ નામ વપરાય છે. બીજું નામ પસંદ કરો.', 'That name is taken. Choose another.'), login: X('નામ કે પાસવર્ડ ખોટો છે. ફરી તપાસો અથવા રિકવરી કોડ વાપરો.', 'Check your name and password or use your recovery code.'), code: X('નામ અને રિકવરી કોડ તપાસીને ફરી પ્રયાસ કરો.', 'Check your name and recovery code, then try again.'),
  sname: X('સર્વરનું નામ ૩ થી ૨૪ અક્ષરનું', 'A server name needs 3 to 24 letters or numbers'), staken: X('આ નામનું સર્વર છે જ. બીજું નામ આપ.', 'A server with that name exists. Pick another name.'), nosrv: X('સર્વર મળ્યું નથી. મિત્રને સાચું નામ પૂછો.', 'Server not found. Ask your friend for the exact name.'), needpass: X('આ સર્વરને પાસવર્ડ જોઈએ', 'This server needs a password'), spass: X('પાસવર્ડ ખોટો છે. હોસ્ટને પાસવર્ડ પૂછીને ફરી પ્રયાસ કરો.', 'Wrong server password. Check with the host and try again.'), sfull: X('સર્વર ભરાઈ ગયું છે. જગ્યા થાય ત્યારે ફરી જોડાઓ.', 'Server full. Try again when someone leaves.'), many: X('તારાં ઘણાં સર્વર છે. એક કાઢી નાખ.', 'You have a lot of servers. Delete one first.'),
  full: X('છ ગેમ થઈ ગઈ. એક કાઢી નાખ.', 'You have six saved games. Delete one first.'), slow: X('થોડી વાર પછી ફરી કર', 'Too many tries. Wait a bit.'), gone: X('આ ગેમ હવે નથી. બીજી સેવ કરેલી ગેમ પસંદ કરો.', 'That game is gone. Choose a different save.'), net: X('જોડાણ તૂટી ગયું. ઇન્ટરનેટ તપાસીને ફરી પ્રયાસ કરો.', 'Connection lost. Check your internet and try again.'), busy: X('સર્વર જવાબ નથી આપતું. ફરી કર.', 'The server is not answering. Try again.'), auth: X('ફરી સાઇન ઇન કર', 'Please sign in again'), off: X('ઑનલાઇન સેવ બંધ છે. થોડી વાર પછી ફરી પ્રયાસ કરો.', 'Online saving is unavailable. Try again later.'),
};
export const why = r => ERR[r?.error] || ERR.busy;
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 2 ? X('હમણાં જ', 'just now') : m < 60 ? X(`${m} મિનિટ પહેલાં`, `${m} min ago`) : m < 1440 ? X(`${Math.round(m / 60)} કલાક પહેલાં`, `${Math.round(m / 60)} h ago`) : X(`${Math.round(m / 1440)} દિવસ પહેલાં`, `${Math.round(m / 1440)} days ago`); };

export class Cloud {
  constructor(G) {
    this.G = G; this.trouble = new Trouble(G); this.tok = LS.get('gctr-acct', null); this.me = LS.get('gctr-me', null); this.dev = LS.get('gctr-dev', null); if (!this.dev) LS.set('gctr-dev', this.dev = newId());
    this.saves = []; this.servers = []; this.slot = LS.get('gctr-slot', null) || { id: newId(), name: '', rev: 0 }; this.prefs = LS.get('gctr-prefs', {}); this.t = 0; this.sent = ''; this.off = 0; this.known = 0; this.last = LS.get('gctr-solo', null);
    // the saved data carries the game it belongs to; if the label next to it says something else, the data is right
    const own = G.save.own; delete G.save.own; if (own?.id && own.id !== this.slot.id) this.slot = { id: own.id, name: own.name || '', rev: own.rev || 0, srv: own.srv || undefined, t: 0 };
    // the same game open in two windows: the one started last plays
    try { this.bc = new BroadcastChannel('gctr-game'); this.bc.onmessage = e => { if (e.data?.id === this.slot.id && G.playing && !G.demo && this.slot.stop !== 2) this.yield_(); }; } catch { /* old browser */ }
    const bye = () => { if (!G.demo && G.playing) { this.stash(); this.push(true); } }; document.addEventListener('visibilitychange', () => document.hidden && bye()); addEventListener('pagehide', () => { bye(); G.multi?.unhost(true); if (G.multi?.srv && this.tok) this.call('now', { srv: G.multi.srv.id, bye: 1 }, true); }); setInterval(() => this.now(), 3000);
  }
  get named() { return !!this.me?.name; }
  // ----- talking to the server
  async call(op, o = {}, keep) {
    if (performance.now() < this.off && op !== 'guest') return { error: 'off' };
    try {
      const r = await fetch('/api/cloud', { method: 'POST', keepalive: !!keep, headers: { 'content-type': 'application/json', ...(this.tok ? { authorization: 'Bearer ' + this.tok } : {}) }, body: JSON.stringify({ op, ...o }), signal: keep ? undefined : AbortSignal.timeout?.(12000) });
      const j = await r.json().catch(() => ({ error: 'off' })); if (r.status === 404 && !j.error || j.error === 'off') this.off = performance.now() + 12e4; if (r.status === 401 && j.error === 'auth') { this.tok = null; LS.set('gctr-acct', null); if (this.named) this.lapsed = 1; } return j;
    } catch { return { error: 'net' }; }
  }
  // a guest account is made quietly the first time there is something to keep; a name and password can be added later
  async need() { if (this.tok) return true; if (this.lapsed) return false; const r = await (this.making ||= this.call('guest').finally(() => { this.making = null; })); if (r.error) return false; this.sign(r); return true; }
  sign(r) { if (r.token) { this.tok = r.token; LS.set('gctr-acct', r.token); this.lapsed = 0; } this.fill(r); }
  fill(r) { if (!r?.me) return; this.known = 1; this.me = { name: r.me.name, n: r.me.n, own: r.me.own }; this.G.owns(); LS.set('gctr-me', this.me); this.saves = r.saves || []; this.servers = r.servers || []; if (r.me.prefs && !this.prefs.t) this.take(r.me.prefs); else if (num(r.me.prefs?.t) > num(this.prefs.t)) this.take(r.me.prefs); else if (num(this.prefs.t) > num(r.me.prefs?.t)) this.newPrefs = 1; }
  // ----- settings, playlists and what was done to each car belong to the player, not to one saved game
  take(p) { const G = this.G, o = this.prefs; this.prefs = p; for (const k of ['tune', 'music', 'tube']) if (!p[k] && o[k]) p[k] = o[k]; LS.set('gctr-prefs', p); for (const k of KEEP) if (p.set?.[k] !== undefined) G.set[k] = p.set[k]; if (Array.isArray(p.tube)) G.life.s.tube = p.tube.slice(0, 60); this.join(); G.levels?.(); G.applyKeys?.(); G.persist(); }
  // Put the player's own tuning and playlists into the open game. The first time a saved game meets them the better-equipped car wins.
  join() {
    const G = this.G, s = G.life.s, p = this.prefs, is = v => v && typeof v === 'object' && !Array.isArray(v), first = !s.joined; s.joined = 1; const T = is(s.tune) ? s.tune : s.tune = {};
    const worth = t => { let n = 0; for (const k in t) { const v = t[k]; n += typeof v === 'number' ? Math.abs(v) : is(v) || Array.isArray(v) ? Object.keys(v).length : v ? 1 : 0; } return n; };
    for (const [id, t] of Object.entries(is(p.tune) ? p.tune : {})) { if (!is(t) || !VEHICLES[id]) continue; if (!first || !is(T[id]) || worth(t) >= worth(T[id])) T[id] = structuredClone(t); }
    if (is(p.music)) { const m = structuredClone(p.music), L = m.playlists = Array.isArray(m.playlists) ? m.playlists : []; m.recent = Array.isArray(m.recent) ? m.recent : []; if (first) for (const q of s.music?.playlists || []) if (q && !L.some(v => v.id && v.id === q.id || v.name === q.name)) L.push(q); s.music = m; }
    if (G.tune) for (const c of new Set([G.homeCar, G.player?.car])) if (c && !c.gone && !c.net) G.tune.fit(c);
  }
  own() { const G = this.G, set = {}; for (const k of KEEP) if (G.set[k] !== undefined) set[k] = G.set[k]; const s = G.life.s, tube = s.tube || [], tune = s.tune || {}, music = s.music, p = this.prefs; if (!s.joined) this.join(); if (JSON.stringify([set, tube, tune, music]) !== JSON.stringify([p.set, p.tube, p.tune, p.music])) { this.prefs = structuredClone({ set, tube, tune, music, t: Date.now() }); LS.set('gctr-prefs', this.prefs); this.newPrefs = 1; } }
  // ----- the game as it is right now
  where() {
    const G = this.G, q = G.pos(), P = G.player, c = P.car, away = G.plane?.on || G.rail?.riding; if (away && this.slot.at) return this.slot.at;
    return { x: +num(q.x).toFixed(1), z: +num(q.z).toFixed(1), yaw: +num(q.yaw).toFixed(2), hp: Math.max(20, Math.round(P.hp)), warm: Math.round(P.warm), h: +G.sky.time.toFixed(2), w: this.trouble.weather(), car: c && c === G.homeCar || !c && G.homeCar && !G.homeCar.gone && Math.hypot(G.homeCar.x - q.x, G.homeCar.z - q.z) < 60 ? G.homeCar.id : 0, in: c && c === G.homeCar ? 1 : 0 };
  }
  data() { const G = this.G, c = G.missions.cur, i = c ? MISSIONS.indexOf(c.m) : -1; return { v: 1, save: G.save, at: this.where(), char: G.set.char || 0, mi: i >= 0 ? { i, n: Math.max(0, c.i) } : null }; }
  sum() { const G = this.G, s = G.life.s; return { d: s.d, cash: Math.round(G.life.worth), done: G.save.done.length, char: G.set.char || 0, min: Math.round(num(G.save.st?.min)), km: Math.round(num(G.save.st?.km)), dev: this.dev, t: Date.now() }; }
  fresh() { const G = this.G; return !(G.save.done.length || G.save.cash !== 60 || G.life.s.d > 0 || num(G.save.st?.min) > 2); }
  // what goes into the browser next to the game itself, and a game another window kept there is put on the shelf, not lost
  mark() {
    const S = this.slot, k = 'gctr-own', o = LS.get(k, null); if (o && o !== S.id) { const v = LS.get('gctr-save', null), l = LS.get('gctr-slot', null), m = l?.id === o ? l : {}; if (v?.own?.id === o && Array.isArray(v.done) && (v.done.length || v.cash !== 60)) { const { own, ...save } = v; this.shelf(o, { id: o, name: own.name || '', srv: own.srv, rev: own.rev || 0, sum: m.sum || null, t: num(m.t) || Date.now(), data: { v: 1, save, at: m.at, char: m.char, mi: m.mi } }); } }
    if (o !== S.id) LS.set(k, S.id); return { id: S.id, name: S.name || '', rev: S.rev || 0, ...(S.srv ? { srv: S.srv } : {}) };
  }
  claim() { try { this.bc?.postMessage({ id: this.slot.id }); } catch { /* closed */ } }
  // another window took this game over
  yield_() {
    const G = this.G; this.slot.stop = 2; G.multi.bye(); G.multi.out = 1; G.phone.close?.(); G.playing = false; const s = G.hud.open(`<main class="lob-main"><h1>${this.b(X('આ ગેમ બીજી વિન્ડોમાં ખુલ્લી છે', 'This game is open in another window'))}</h1><p class="say">${this.b(X('ત્યાં ચાલુ રાખ, કે અહીં રમવું હોય તો નીચે દબાવ.', 'Carry on there, or press below to play here instead.'))}</p><button class="go" data-a="here">${this.b(X('અહીં રમો', 'Play here'))}</button></main>`); s.classList.add('main', 'lob'); s.locked = 1; s._esc = () => true; document.exitPointerLock?.(); s.onclick = e => { if (e.target.closest('[data-a]')) this.reload(); };
  }
  reload() { try { sessionStorage.gctrBack = JSON.stringify({ t: Date.now(), room: '', q: 1 }); } catch { /* private mode */ } location.reload(); }
  // before the first step in: is what this window holds still the newest copy, and has the server let us in?
  ready() {
    const G = this.G, S = this.slot, l = LS.get('gctr-slot', null); this.claim(); if (S.stop === 2 || l?.id === S.id && num(l.t) > num(S.t) + 1500) { this.reload(); return false; }
    if (S.srv && !G.multi.srv) { this.gate(); return false; } return true;
  }
  // a server's game opens only on its server: it never quietly turns into a game alone
  async gate() {
    if (this.gateB) return; this.gateB = 1; const G = this.G, h = G.hud, S = this.slot, srv = S.srv, sh = (t, x) => { const s = h.open(`<main class="lob-main"><h1>${esc(srv.name)}</h1><p class="say">${this.b(t)}</p>${x || ''}</main>`); s.classList.add('main', 'lob'); return s; };
    sh(X('સર્વરમાં જોડાય છે…', 'Joining the server…')); const r = await this.server('enter', { id: srv.id }); this.gateB = 0; if (!r.error) { h.close(); return G.play(); }
    const s = sh(why(r), `<button class="go" data-a="again">${this.b(X('ફરી પ્રયત્ન કર', 'Try again'))}</button><div class="two"><button class="quiet" data-a="solo">${this.b(X('મારી એકલાની ગેમ', 'My solo game'))}</button><button class="quiet" data-a="menu">${this.b(X('મેનૂ', 'Menu'))}</button></div>`);
    s.onclick = async e => { const b = e.target.closest('[data-a]'), a = b?.dataset.a; if (!a || b.disabled) return; b.disabled = true; if (a === 'again') this.gate(); else if (a === 'solo') { await this.home(); h.close(); G.play(); } else h.title(true); };
  }
  // on this device
  stash() { const G = this.G; if (this.slot.stop === 2) return; G.persist(); const d = this.data(); this.slot = { ...this.slot, at: d.at, mi: d.mi, char: d.char, sum: this.sum(), t: Date.now(), dirty: 1 }; G.localWrite('slot', LS.set('gctr-slot', this.slot)); this.own(); }
  tick(dt) {
    const G = this.G; if (G.demo || !G.playing) return; this.trouble.tick(dt); const st = G.save.st ||= { min: 0, km: 0 }, P = G.player; if (!G.paused) { st.min = num(st.min) + dt / 60; if (P.car) st.km = num(st.km) + Math.abs(P.car.speed) * dt / 1000; }
    if ((this.st = (this.st || 0) + dt) > 5) { this.st = 0; this.stash(); if (this.newPrefs && this.tok) this.sendPrefs(); } if (!G.paused && (this.t += dt) > (this.slot.rev ? 60 : 45)) { this.t = 0; this.push(); }
  }
  async sendPrefs(keep) { if (keep && JSON.stringify(this.prefs).length > 3e4) keep = 0; this.newPrefs = 0; const r = await this.call('prefs', { prefs: this.prefs }, keep); if (r.error && r.error !== 'size') this.newPrefs = 1; }
  saveError(error) {
    if (this.saveWarning === error) return;
    this.saveWarning = error;
    const message = error === 'full' ? ERR.full
      : error === 'auth' ? X('ઑનલાઇન સેવ ન થયું. ફરી સાઇન ઇન કરો.', 'Cloud save failed. Sign in again.')
      : error === 'size' ? X('ગેમ ઑનલાઇન સેવ કરવા માટે બહુ મોટી છે. આ જ ઉપકરણ પર રમો.', 'Too large to save online. Keep playing on this device.')
      : X('ઑનલાઇન સેવ ન થયું. ઇન્ટરનેટ તપાસો. ફરી આપમેળે પ્રયાસ થશે.', 'Cloud save failed. Check your connection. We’ll retry automatically.');
    this.G.hud.note(message, 'warn');
  }
  // to the database. keep: the page is closing, so nobody waits for the answer
  async push(keep) {
    const G = this.G, S = this.slot; if (this.newPrefs && this.tok) this.sendPrefs(keep); if (this.busy && !keep || this.gateB || S.stop || this.fresh() && !S.srv) return; const d = this.data(), js = JSON.stringify(d); if (js === this.sent) return; if (!this.tok && (keep || !await this.need())) {
      if (!keep && this.lapsed) this.saveError('auth');
      return;
    }
    if (keep && js.length > 6e4) return; this.busy = 1; const body = { id: S.id, name: S.name || '', srv: S.srv?.id, data: d, sum: this.sum(), rev: S.rev }; let r;
    if (this.newPrefs) this.sendPrefs(keep); r = await this.call('save', body, keep); this.busy = 0; if (S !== this.slot && S.id !== this.slot.id) return;
    if (r.rev && !r.conflict) { this.saveWarning = null; this.sent = js; this.slot.rev = r.rev; this.slot.dirty = 0; LS.set('gctr-slot', this.slot); this.shelf(S.id, null); this.take_(r); }
    else if (r.conflict) { const c = await this.call('load', { id: S.id }); if (!c.save || c.save.sum?.dev === this.dev) this.slot.rev = r.rev; else { this.slot.stop = 1; G.hud.note(X('આ ગેમ બીજા ડિવાઇસ પર ચાલુ છે. હવે ત્યાંની ગેમ સેવ થશે.', 'This game is being played on another device. That one is being saved now.'), 'warn'); } }
    else if (r.error === 'gone') { this.slot.rev = 0; this.slot.id = newId(); } else if (r.error === 'srv') { await this.refresh(); this.heal(); } else if (r.error === 'member') { S.stop = 2; G.hud.note(X(`તું હવે ${S.srv?.name || 'એ'} સર્વરમાં નથી. તારી એકલાની ગેમ ખૂલે છે.`, `You are no longer on ${S.srv?.name || 'that server'}. Opening your solo game.`), 'warn'); await this.home(); }
    else if (!keep && r.error) this.saveError(r.error);
  }
  // money, cars, help and powers sent to this saved game; each one is taken once
  take_(r) {
    const G = this.G, s = G.life.s, L = [...(this.slot.srv && r?.gift ? [r.gift] : []), ...(r?.gives || [])].filter(g => g?.id && !(s.got ||= []).includes(g.id)), P = G.player; if (r?.pow) { const o = this.slot.pow || {}; this.slot.pow = r.pow; if (r.pow.calm && !o.calm) G.police.clear(); if ((r.pow.god && !o.god || r.pow.calm && !o.calm || r.pow.fed && !o.fed) && !G.demo) G.hud.note(X('તને નવો પાવર મળ્યો!', 'You have been given a new power!'), 'ok'); }
    if (!L.length) return; const en = G.hud.lang() === 'en', W = []; for (const g of L) {
      s.got.push(g.id); if (g.msg) { G.calls.stored(g.msg, g.age); continue; } if (g.cash) { const v = num(g.cash); const had = num(G.save.cash); G.save.cash = v <= -1e12 ? 0 : Math.round(Math.max(Math.min(0, had), had + v) * 100) / 100; W.push(v < 0 ? en ? 'cash changed' : 'રોકડ બદલાઈ' : '$' + v.toLocaleString('en-CA')); }
      const C = (g.cars || []).filter(k => VEHICLES[k] && !s.cars.includes(k)); if (C.length) { s.cars.push(...C); W.push(C.length === 1 ? en ? VEHICLES[C[0]].en : VEHICLES[C[0]].gu : `${C.length} ${en ? 'cars (Phone > Garage)' : 'ગાડી (ફોન > ગાડીઓ)'}`); }
      if (g.bad) { this.trouble.take(g); continue; } if (g.heal) { this.trouble.healed(); P.hp = P.warm = s.hunger = s.energy = s.mood = 100; W.push(en ? 'full health' : 'પૂરી તબિયત'); } if (g.clear) { G.police.clear(); W.push(en ? 'police called off' : 'પોલીસ હટી ગઈ'); } if (g.bills) { s.bills = []; s.cut = {}; W.push(en ? 'bills paid' : 'બિલ ભરાઈ ગયાં'); } if (g.fix && (P.car || s.ail?.car)) { this.trouble.fixed(); if (P.car) { P.car.dmg = 0; P.car.dead = 0; P.car.v.setDamage(0); } W.push(en ? 'car repaired' : 'ગાડી રિપેર'); }
      if (g.free) this.trouble.freed(); if (g.free && s.jail) { G.lifeui.free(X('તું આઝાદ છે!', 'You are free!')); W.push(en ? 'out of jail' : 'જેલમાંથી આઝાદી'); } if (Array.isArray(g.tp) && num(g.age) < 120 && !s.jail && !G.dying) { G.multi.getOff(); G.dials.tp(G.edge.clamp({ x: num(g.tp[0]), z: num(g.tp[1]) })); }
    } s.got = s.got.slice(-300); this.stash(); G.hud.money(); this.t = 1e3; if (W.length) G.hud.note(X(`તને મળ્યું: ${W.join(', ')}`, `You received: ${W.join(', ')}`), 'ok');
  }
  // who is on this server right now, and what somebody chose for its weather, season or hour (wx: what this player just chose)
  // always on the screen: which game this is, and how many are in it
  badge() {
    const G = this.G, M = G.multi, el = this.bel ||= document.getElementById('net');
    if (!el || !M) return;
    const S = M.srv || this.slot.srv, n = M.others.size + 1;
    const linked = M.on && (M.hosting || M.up?.open);
    const name = S?.name || M.code || this.roomName;
    const waiting = M.state === 'wait' || M.on && !linked || S && !M.on;
    if (linked) this.roomName = name;
    else if (!waiting) this.roomName = null;
    const text = linked ? `${name} · ${this.b(X(`${n} ઑનલાઇન`, `${n} online`))}`
      : waiting ? [name, this.b(this.roomName ? X('ફરી જોડાય છે…','Reconnecting…') : X('જોડાય છે…','Connecting…'))].filter(Boolean).join(' · ')
      : this.b(X('એકલા રમે છે', 'Solo game'));
    if (el.textContent !== text) el.textContent = text;
  }
  async now(wx) {
    this.badge();
    const G = this.G, M = G.multi, S = M?.srv; if (!S && M) this.rejoin(); if (!S || !this.tok || G.demo && !wx || this.nowB && !wx) return; this.nowB = 1; const r = await this.call('now', { srv: S.id, wx }); this.nowB = 0; if (r.error || M.srv !== S || !Array.isArray(r.who)) return;
    const sig = L => (L || []).map(q => `${q.n}${q.nick}${q.on ? 1 : 0}`).sort().join(), was = sig(this.who); this.who = r.who; M.rule(r.rule, num(r.t), !!wx); if (r.box) this.box(); if (sig(r.who) !== was) M.refresh();
  }
  // is anything waiting? asked when another player says so, and when play starts
  // a server's game is only ever played on that server: however play was started, and after a bad connection, it goes back in by itself
  async rejoin() { const G = this.G, M = G.multi, s = this.slot.srv, t = performance.now(); if (!s || !G.playing || G.demo || M.srv || M.out || M.state !== 'off' || this.joinB || t < (this.joinT || 0)) return; this.joinB = 1; const r = await this.server('enter', { id: s.id }); this.joinB = 0; this.joinT = performance.now() + (['nosrv', 'member', 'auth'].includes(r.error) ? 6e4 : 6000); }
  async box() { const S = this.slot; if (!this.tok || !S.rev || this.boxT && performance.now() - this.boxT < 900) return; this.boxT = performance.now(); const r = await this.call('box', { id: S.id, got: (this.G.life.s.got || []).slice(-300) }); if (!r.error && this.slot.id === S.id) this.take_(r); }
  // saved games that could not be copied to the database yet wait here
  shelf(id, v) { const L = LS.get('gctr-shelf', {}); if (v === undefined) return id ? L[id] : L; if (v === null) { if (!L[id]) return; delete L[id]; } else L[id] = v; LS.set('gctr-shelf', L); }
  // at the start, before the city around the player is built
  begin() { const S = this.slot; if (S.at) this.put(S.at); this.mi = S.mi; if (this.prefs.tube) this.G.life.s.tube = this.prefs.tube.slice(0, 60); this.join(); if (S.srv) this.G.multi.srvWait = S.srv; }
  put(at) {
    const G = this.G, P = G.player; if (!at || !Number.isFinite(at.x + at.z) || G.life.s.jail) return; const q = G.edge.clamp({ x: at.x, z: at.z }); if (!at.in) G.walls.push(q, .5); P.x = q.x; P.z = q.z; P.yaw = G.cy = num(at.yaw); P.vx = P.vz = P.vy = P.y = 0; P.hp = clamp(num(at.hp, 100), 20, 100); P.warm = clamp(num(at.warm, 85), 30, 100); G.places.start = { x: P.x, z: P.z, yaw: P.yaw, dx: 1, dz: 0 };
    if (Number.isFinite(at.h)) G.sky.time = clamp(at.h, 0, 23.99); if (Object.hasOwn(WEATHER, at.w)) G.sky.set(at.w, true);
    this.sat = null; if (G.homeCar) { const c = G.homeCar, own = at.car && VEHICLES[at.car] && (at.car === 'rickshaw' || G.life.s.cars.includes(at.car)), spot = at.in && own && !P.car ? { x: q.x, z: q.z, yaw: P.yaw } : null; if (spot || Math.hypot(c.x - P.x, c.z - P.z) > 40 || at.car && at.car !== c.id) { c.quit = 1; c.mode = 'ai'; c.path = null; c.mine = 0; if (spot && Math.hypot(c.x - q.x, c.z - q.z) < 9) G.multi.bin(c); const n = G.homeCar = G.deliverCar(own ? at.car : 'rickshaw', true, spot); n.mine = 1; G.tune.fit(n); if (spot) { this.sat = n; const s = n.spec.width / 2 + .7; P.x += Math.cos(P.yaw) * s; P.z -= Math.sin(P.yaw) * s; } } }
  }
  // a mission that was under way carries on at the same step
  resume() { const G = this.G, m = this.mi, c = this.sat; this.mi = this.sat = null; if (c && c === G.homeCar && !c.gone && !G.player.car && !G.inside && !G.life.s.jail && Math.hypot(c.x - G.player.x, c.z - G.player.z) < 40) { G.getIn(c); G.entry.stop(G.me); } // the page was opened again at the wheel: you sit there still
    if (m && MISSIONS[m.i] && !G.missions.cur && !G.life.s.jail && !G.save.done.includes(MISSIONS[m.i].id)) setTimeout(() => { if (!G.missions.cur && !G.demo) G.missions.join(MISSIONS[m.i], clamp(num(m.n), 0, MISSIONS[m.i].steps.length - 1)); }, 1200); }
  // ----- after the title is up: is there a newer version of this game from another device?
  async boot() {
    if (!this.tok) return; const r = await this.call('me'); if (r.error) return; this.fill(r); await this.fresher(); this.redraw();
  }
  async fresher() {
    this.heal();
    const G = this.G, S = this.slot, c = this.saves.find(v => v.id === S.id); if (!c) { if (S.rev) { S.rev = 0; S.id = newId(); } if (this.fresh() && !G.playing) { const L = this.saves.filter(v => !v.srv)[0]; if (L) await this.open(L.id, true); } return; }
    if (c.rev === S.rev) return; if (c.sum?.dev === this.dev) { S.rev = c.rev; return; } if (G.playing) return;
    if (S.dirty && num(S.t) > num(c.t)) { S.rev = c.rev; return; } if (S.dirty && !S.srv && !this.fresh() && this.saves.filter(v => !v.srv).length < MAX) { const id = newId(); this.shelf(id, { id, name: (S.name || 'Game') + ' (2)', rev: 0, sum: S.sum, t: S.t, data: this.data() }); } await this.open(S.id, true);
  }
  // the database knows which games belong to a server; a label that lost it gets it back
  srvOf(id) { const c = this.saves.find(v => v.id === id); if (!c?.srv) return c ? undefined : this.shelf(id)?.srv; const s = this.servers.find(q => q.id === c.srv); return { id: c.srv, name: s?.name || c.name || '', mine: s?.mine }; }
  heal() { const S = this.slot, srv = this.srvOf(S.id); if (srv && !S.srv) { S.srv = srv; LS.set('gctr-slot', S); if (this.G.playing) this.gate(); } if (this.last && this.srvOf(this.last)) { this.last = this.saves.find(v => !v.srv)?.id || null; LS.set('gctr-solo', this.last); } }
  redraw() { const G = this.G; if (G.hud.sheet?.querySelector('.home') && !G.playing) G.hud.title(true); else G.lobby?.refresh(); }
  // ----- moving between games
  games() { const L = new Map(); for (const v of this.saves) if (!v.srv) L.set(v.id, v); for (const v of Object.values(this.shelf())) if (!v.srv && (!L.has(v.id) || v.t > L.get(v.id).t)) L.set(v.id, v); const S = this.slot; if (!S.srv && !this.fresh()) L.set(S.id, { ...L.get(S.id), id: S.id, name: S.name, sum: this.sum(), t: Date.now(), on: 1 }); return [...L.values()].sort((a, b) => (b.on || 0) - (a.on || 0) || b.t - a.t); }
  // put the current game away safely
  async away() { const G = this.G; if (G.playing) this.own(); if (G.demo && !G.playing || this.fresh() && !this.slot.srv) { if (this.fresh()) return; } if (G.playing) this.stash(); const S = this.slot, d = { ...this.data(), at: S.at || this.where() }; if (S.stop) return; this.shelf(S.id, { id: S.id, name: S.name, srv: S.srv, rev: S.rev, sum: this.sum(), t: Date.now(), data: d }); await Promise.race([this.push(), nap(5000)]); if (!S.srv) { this.last = S.id; LS.set('gctr-solo', S.id); } }
  // start the given data as the current game
  wear(meta, d) {
    const G = this.G; G.multi.bye(); this.slot = { id: meta.id, name: meta.name || '', rev: meta.rev || 0, srv: meta.srv || undefined, at: d?.at, mi: d?.mi }; this.sent = ''; this.t = 0; this.toldFull = 0; const tube = this.prefs.tube || G.life.s.tube;
    G.adopt(d?.save && typeof d.save === 'object' ? structuredClone(d.save) : null); if (tube?.length) G.life.s.tube = tube.slice(0, 60); if (who(d?.char) && Number.isInteger(d?.char) && d.char !== (G.set.char || 0)) G.setChar(d.char); if (d?.at) this.put(d.at); this.join(); this.mi = d?.mi; this.slot.t = Date.now(); LS.set('gctr-own', this.slot.id); G.persist(); LS.set('gctr-slot', this.slot); G.settle?.(); if (G.playing) this.claim();
  }
  async open(id, quiet) {
    if (!quiet) await this.away(); const local = this.shelf(id), c = this.saves.find(v => v.id === id); let v = null; if (!local || c && c.t > local.t + 3000) v = (await this.call('load', { id })).save; if (!v && local) v = local; if (!v) { if (!quiet) this.G.hud.note(ERR.net, 'bad'); return false; }
    const srv = this.srvOf(id) || (v.srv?.id ? v.srv : undefined); this.wear({ id, name: srv?.name || v.name, rev: c?.rev || v.rev || 0, srv }, v.data); return true;
  }
  async fresh_(name) { await this.away(); this.wear({ id: newId(), name }, null); this.last = this.slot.id; }
  async drop(id) { this.shelf(id, null); this.saves = this.saves.filter(v => v.id !== id); if (this.tok) await this.call('drop', { id }); }
  // back from a server to your own game
  async home() { let id = this.last; if (id && this.srvOf(id)) id = this.saves.find(v => !v.srv)?.id; await this.away(); if (id && (this.shelf(id) || this.saves.some(v => v.id === id))) { if (await this.open(id, true)) return; } this.wear({ id: newId(), name: '' }, null); }
  // ----- servers
  async refresh() { if (!this.tok) return; const r = await this.call('me'); if (!r.error) { this.fill(r); this.G.lobby.refresh(); } }
  async server(op, o) { // make, join or enter
    if (!await this.need()) return { error: this.lapsed ? 'auth' : navigator.onLine === false ? 'net' : 'busy' }; const G = this.G, S = this.slot; if (S.srv?.id !== o.id || !o.id) await this.away(); const r = await this.call(op, { ...o, nick: G.myName('en').slice(0, 14) }); if (r.error) return r;
    const srv = { id: r.srv.id, name: r.srv.name, mine: r.srv.mine }, v = r.save; if (this.slot.srv?.id === srv.id && G.playing) { this.slot.srv = srv; } else if (this.slot.srv?.id === srv.id && (!v || v.rev <= this.slot.rev || v.sum?.dev === this.dev)) { this.slot.srv = srv; if (v) this.slot.rev = v.rev; LS.set('gctr-slot', this.slot); }
    else { const L = v && this.shelf(v.id), use = L && L.rev >= v.rev ? L : v; this.wear({ id: v?.id || newId(), name: srv.name, rev: v?.rev || 0, srv }, use?.data); }
    if (!this.servers.some(q => q.id === srv.id)) this.servers.unshift({ ...srv, t: Date.now(), n: r.who.length, who: r.who.map(q => q.nick).filter(Boolean), live: false }); this.who = r.who.filter(q => q.nick); G.multi.enter(srv, r.srv.world || {}); this.take_(r); return r;
  }

  // ----- screens
  b(o) { return this.G.lobby.b(o); }
  line(v) { const s = v.sum || {}, en = this.G.hud.lang() === 'en'; return `${this.b(X(`દિવસ ${num(s.d) + 1}`, `Day ${num(s.d) + 1}`))}, $${num(s.cash).toLocaleString('en-CA')}, ${this.b(X(`${num(s.done)} મિશન`, `${num(s.done)} missions`))}${s.min ? `, ${s.min < 60 ? s.min + (en ? ' min' : ' મિનિટ') : Math.round(s.min / 6) / 10 + (en ? ' h played' : ' કલાક')}` : ''}`; }
  list() {
    const G = this.G, h = G.hud, L = this.games(), row = v => `<li><div><b>${esc(v.name || (h.lang() === 'en' ? 'My game' : 'મારી ગેમ'))}</b><span>${this.line(v)}<br>${esc(who(v.sum?.char)[h.lang() === 'en' ? 2 : 1])}, ${v.on ? this.b(X('હમણાં આ ચાલુ છે', 'open now')) : this.b(ago(v.t))}</span></div>${v.on ? '' : `<button data-a="del:${v.id}" class="lk">${this.b(X('કાઢો', 'Delete'))}</button>`}<button data-a="${v.on ? 'go' : `load:${v.id}`}" class="${v.on ? 'go' : 'quiet'}">${v.on ? this.b(X('ચાલુ રાખો', 'Continue')) : this.b(X('ખોલો', 'Load'))}</button></li>`;
    const s = h.open(`<header class="lob-head"></header><main class="lob-main"><h1>${this.b(X('એકલાની ગેમ', 'Solo games'))}</h1>${L.length ? `<ul class="srvs">${L.map(row).join('')}</ul>` : `<p class="say">${this.b(X('હજી કોઈ ગેમ નથી', 'No saved games yet'))}</p>`}
      <form class="jn"><label><span>${this.b(X('નવી ગેમનું નામ', 'Name for a new game'))}</span><input maxlength="30" autocomplete="off"></label><button class="quiet">${this.b(X('નવી ગેમ', 'New game'))}</button></form><p class="fine">${this.named ? this.b(X('બધું તારા એકાઉન્ટમાં સેવ થાય છે. કોઈ પણ ડિવાઇસ પર સાઇન ઇન કર.', 'Saved to your account. Sign in on any device to carry on.')) : this.b(X('બીજા ફોન કે કમ્પ્યૂટર પર રમવા માટે મેનૂમાં એકાઉન્ટ બનાવ.', 'Make an account from the menu to carry on from another phone or computer.'))}</p></main>`); s.classList.add('main', 'lob');
    h.back(s, () => h.title(!G.playing)); s.querySelector('.lob-head').prepend(h.bk); const f = s.querySelector('form'), play = () => { h.close(); G.play(); };
    f.onsubmit = async e => { e.preventDefault(); if (this.games().length >= MAX) return G.hud.note(ERR.full, 'warn'); f.lastChild.disabled = true; await this.fresh_(f.querySelector('input').value.trim().slice(0, 30) || `${G.hud.lang() === 'en' ? 'Game' : 'ગેમ'} ${this.games().length + 1}`); play(); };
    s.onclick = async e => { const b = e.target.closest('[data-a]'); if (!b) return; const [a, id] = b.dataset.a.split(':'); G.audio.unlock(); if (a === 'go') return play(); if (a === 'load') { b.disabled = true; b.textContent = '…'; if (await this.open(id)) play(); else this.list(); } if (a === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = this.G.hud.lang() === 'en' ? 'Sure?' : 'પાક્કું?'; return; } await this.drop(id); this.list(); } };
  }
  account(mode, msg, code) {
    const G = this.G, h = G.hud, en = h.lang() === 'en', t = (gu, english) => en ? english : gu;
    const guest = !this.named && !this.fresh();
    mode ||= this.named && this.tok ? 'in' : guest ? 'new' : 'log';
    const signed = mode === 'in', log = mode === 'log', rec = mode === 'rec', create = mode === 'new';
    const label = log ? t('સાઇન ઇન','Sign in') : create ? t('એકાઉન્ટ બનાવો','Create account') : t('પાસવર્ડ બદલો','Reset password');
    const field = (name, title, type, auto, hint = '') =>
      `<div class="accountField"><label><span>${title}${hint ? `<small>${hint}</small>` : ''}</span>
        <input type="${type}" name="${name}" autocomplete="${auto}" autocapitalize="off" spellcheck="false" required
          maxlength="${name === 'pass' ? 100 : 24}" aria-describedby="account-error"></label>
        ${type === 'password' ? `<button type="button" data-a="reveal">${t('બતાવો', 'Show')}</button>` : ''}</div>`;
    const finish = () => G.roomLink || G.serverLink ? G.lobby.open() : h.title(!G.playing);
    const language = `<button type="button" class="quiet" data-a="lang">${en ? 'ગુજરાતી' : 'English'}</button>`;
    let body;
    if (code) {
      body = `<h1>${t('રિકવરી કોડ','Recovery code')}</h1>
        <p>${t('હમણાં જ આ કોડ સાચવી રાખ. પાસવર્ડ ભૂલી જાય તો આ એક જ રસ્તો છે. કોડ ફરી નહીં દેખાય.', 'Save this code now. It only appears once, and it’s the only way to reset your password.')}</p>
        <div class="recovery"><strong class="code">${esc(code.replace(/(.{4})(?=.)/g, '$1-'))}</strong>
        <button type="button" class="quiet" data-a="copy">${icon('copy')}${t('કૉપિ','Copy')}</button></div>
        <button type="button" class="go primary" data-a="ok">${t('કોડ સાચવી લીધો','I saved my code')}</button>`;
    } else if (signed) {
      body = `<h1>${esc(this.me.name)}</h1>
        <p class="snapshot">${this.line({ sum: this.sum() })}${G.save.st?.km >= 1 ? ` <span>${Math.round(G.save.st.km)} km</span>` : ''}</p>
        <div class="accountLinks">
          <button type="button" class="quiet" data-a="saves">${icon('saves')}${t('એકલાની ગેમ','Solo games')} <b>${this.games().length}</b></button>
          <button type="button" class="quiet" data-a="mp">${icon('server')}${t('સર્વર','Servers')} <b>${this.servers.length}</b></button>
          <button type="button" class="quiet" data-a="out">${t('સાઇન આઉટ','Sign out')}</button>
        </div>`;
    } else {
      body = `<div class="accountHeading"><h1>${label}</h1>
        ${log && !this.lapsed ? `<button type="button" class="quiet" data-a="m:new">${t('એકાઉન્ટ બનાવો','Create account')}</button>` : ''}</div>
        ${guest && create ? `<p>${t('એકાઉન્ટ બનાવવાથી તારી અત્યારની ગેમ પણ સાચવાશે.', 'Create an account to keep the game on this device.')}</p>` : ''}
        <form class="ac">
          ${field('name',t('નામ','Name'),'text','username', create ? t('૩–૨૦ અક્ષર, જગ્યા વગર','3–20 characters, no spaces') : '')}
          ${rec ? field('code',t('રિકવરી કોડ','Recovery code'),'text','off') : ''}
          ${field('pass',rec ? t('નવો પાસવર્ડ','New password') : t('પાસવર્ડ','Password'),'password',log ? 'current-password' : 'new-password', log ? '' : t('ઓછામાં ઓછા ૬ અક્ષર','At least 6 characters'))}
          <p role="alert" class="bad" id="account-error">${msg ? this.b(msg) : ''}</p>
          <button type="submit" class="go primary">${label}</button>
        </form>
        <div class="accountOptions">
          ${log ? `<button type="button" data-a="m:rec">${t('પાસવર્ડ ભૂલી ગયો?', 'Forgot password?')}</button>` : `<button type="button" data-a="m:log">${t('સાઇન ઇન','Sign in')}</button>`}
        </div>`;
    }
    const privacy = `<details><summary>${t('શું સેવ થાય છે?', 'What gets saved?')}</summary><p>${t('નામ, સુરક્ષિત પાસવર્ડ, ગેમની પ્રગતિ, પૈસા, સેટિંગ્સ, પ્લેલિસ્ટ અને સર્વર. ઇમેઇલ કે ઘરનું સરનામું નહીં.', 'Your account stores your name, password hash, progress, money, settings, playlists and servers. No email or home address.')}</p>
      ${this.tok ? `<button type="button" class="danger" data-a="forget">${t('મારું બધું ડિલીટ કરો','Delete my account and all data')}</button>` : ''}</details>`;
    const s = h.open(`<div class="accountPage"><header>${brand(h)}${language}</header>
      <section class="acct">${body}<p class="connectivity" role="status"></p>${!code && !rec ? privacy : ''}</section></div>`);
    s.classList.add('main','access');
    if (signed && !code) { h.back(s, finish); s.querySelector('header').prepend(h.bk); }
    else {
      s.locked = true;
      s._esc = key => {
        if (key !== 'Escape' || s.getAttribute('aria-busy') === 'true') return true;
        const details = s.querySelector('details[open]');
        if (details) { details.open = false; details.querySelector('summary').focus(); }
        else if (!code && !log) s.querySelector('[data-a="m:log"]')?.click();
        return true;
      };
    }
    const f = s.querySelector('form');
    if (f && this.named) f.elements.name.value = this.me.name;
    h.connection();
    const busy = on => {
      s.setAttribute('aria-busy', String(on));
      for (const el of s.querySelectorAll('button,input')) el.disabled = on;
      if (f) f.querySelector('.go').textContent = on ? label + '…' : label;
    };
    if (f) f.onsubmit = async e => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(f));
      const fail = r => {
        busy(false);
        f.querySelector('[role=alert]').textContent = this.b(why(r));
        const k = ['name','taken'].includes(r.error) ? 'name' : r.error === 'code' ? 'code' : 'pass';
        const input = f.elements[k];
        input.setAttribute('aria-invalid','true'); input.focus();
        input.oninput = () => { input.removeAttribute('aria-invalid'); f.querySelector('[role=alert]').textContent = ''; };
      };
      if (navigator.onLine === false) return fail({ error:'net' });
      if (create && !/^[\p{L}\p{M}\p{N}_.-]{3,20}$/u.test(v.name.trim())) return fail({error:'name'});
      if (!log && v.pass.length < 6) return fail({error:'pass'});
      busy(true);
      let r; const had = !this.fresh() && !this.slot.srv;

      if (mode === 'new') { if (!await this.need()) r = { error: 'busy' }; else { r = await this.call('signup', v); if (!r.error) { this.fill(r); this.push(); return r.code ? this.account('in', null, r.code) : finish(); } } }
      else { if (had && G.playing) this.stash(); const old = this.tok; if (old) await this.push(); r = await this.call(mode === 'log' ? 'login' : 'recover', v); if (!r.error) { this.prefs.t = 0; const S = this.slot; this.saves = []; this.sign(r); if (this.saves.some(q => q.id === S.id)) await this.fresher(); else if (had) { this.slot = { ...S, id: newId(), rev: 0, srv: undefined }; this.sent = ''; LS.set('gctr-slot', this.slot); await this.push(); await this.refresh(); G.hud.note(X('આ ડિવાઇસની ગેમ પણ તારા એકાઉન્ટમાં ઉમેરાઈ', 'The game on this device was added to your account'), 'ok'); } else { const L = this.saves.filter(q => !q.srv)[0]; if (L) await this.open(L.id, true); else { this.slot = { id: newId(), name: '', rev: 0 }; LS.set('gctr-slot', this.slot); } } return r.code ? this.account('in', null, r.code) : finish(); } }
      if (!r.error) return finish();
      fail(r);
    };
    s.onclick = async e => {
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled) return;
      const [a, x] = b.dataset.a.split(':');
      if (a === 'reveal') {
        const input = f.elements.pass, show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        b.textContent = show ? t('છુપાવો', 'Hide') : t('બતાવો', 'Show');
        return;
      }
      if (a === 'm' || a === 'lang') {
        const v = f && new FormData(f);
        if (a === 'lang') { G.set.lang = en ? 'gu' : 'en'; G.persist(); }
        this.account(x || mode, null, code);
        const form = h.sheet.querySelector('form');
        if (form && v) for (const k of ['name','code',...(a === 'lang' ? ['pass'] : [])]) {
          if (form.elements[k]) form.elements[k].value = v.get(k) || '';
        }
      } else if (a === 'copy') {
        const el = s.querySelector('.code');
        try {
          await navigator.clipboard.writeText(el.textContent);
          b.innerHTML = icon('check') + t('કૉપિ થઈ','Copied');
        } catch {
          const range = document.createRange(); range.selectNodeContents(el);
          const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
          h.note(X('કોડ પસંદ કર્યો છે. કૉપિ કરી લે.', 'Code selected. Use your device’s Copy command.'), 'warn');
        }
      } else if (a === 'ok') finish();
      else if (a === 'saves') this.list();
      else if (a === 'mp') G.lobby.open();
      else if (a === 'out') {
        busy(true); s.locked = true; h.bk = null;
        await this.away(); await this.call('logout'); this.leaveAll(); this.account('log');
      } else if (a === 'forget') {
        if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('પાછું નહીં આવે. ડિલીટ કરવા ફરી દબાવ.', 'This cannot be undone. Press again to delete.'); return; }
        busy(true);
        const r = await this.call('forget');
        if (r.error) { busy(false); return h.note(why(r), 'bad'); }
        this.leaveAll(); h.note(X('બધું ડિલીટ થઈ ગયું', 'Everything was deleted'), 'ok'); h.title(true);
      }
    };
  }
  // sign out or delete: this device starts clean
  leaveAll() { const G = this.G; this.tok = null; this.me = null; G.owns(); this.saves = []; this.servers = []; this.last = null; this.lapsed = 0; for (const k of ['gctr-acct', 'gctr-me', 'gctr-shelf', 'gctr-solo', 'gctr-prefs']) LS.set(k, null); this.prefs = {}; G.life.s.tube = []; this.wear({ id: newId(), name: '' }, null); G.demo = true; G.playing = false; }
}
