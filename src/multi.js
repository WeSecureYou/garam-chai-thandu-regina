// Play with friends: one person hosts a room, others join by code, browsers talk to each other directly.
import { Sprite, SpriteMaterial, CanvasTexture, SRGBColorSpace } from 'three';
import { VEHICLES, createVehicle } from './vehicles.js';
import { createCharacter } from './characters.js';
import { angd, clamp } from './actors.js';
import { X } from './talk.js';
import { setLod } from './lod.js';
import { MISSIONS } from './story.js';
import { SEASONS, seasonOf } from './season.js';
import { WEATHER } from './sky.js';
import { SOUNDS } from './exhaust.js';
import { PAINTS, GLOWS, underglow } from './tune.js';
import { applyParts, disposeParts, packLook, unpackLook, lookLow } from './parts.js';
import { CABS } from './carmodels.js';
import { WHO, who } from './lobby.js';
import { money } from './life.js';
import { Together } from './together.js';
import { Car, COLORS } from './actors.js';
import { COURSES } from './race.js';
import { Ride } from './ride.js';
import { LEAN } from './lean.js';
import { packFall, checkFall, fallOf, friendSteps, inPlace, climbsOut, leaving, drop, sitsDown, standsUp, boards, alights } from './seen.js';
import { limpOf } from './limp.js';
const PRE = 'gctr-regina-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ST = ['idle', 'walk', 'run', 'jump', 'punch', 'garba', 'wave', 'talk', 'drinkchai', 'fall', 'sit', 'fight'];
export const QUICK = [X('કેમ છો!', 'Kem cho!'), X('ચા પીવા આવો', 'Come for chai'), X('મારી પાછળ આવો', 'Follow me'), X('રેસ લગાવીએ?', 'Want to race?'), X('પોલીસ આવી!', 'Police!'), X('મસ્ત!', 'Nice one!')];
const num = (v, d = 0) => Number.isFinite(v) ? v : d;
export class Multi {
  constructor(G) { this.G = G; document.addEventListener('visibilitychange', () => { if (!document.hidden) { const n = performance.now(); for (const o of this.others.values()) o.seen = Math.max(o.seen || 0, n - 4000); if (this.led_) this.led_ = n; if (this.jam?.following) this.jam.heardT = n; this.pkDirty = 1; if (this.p) { if (this.srv) { this.heardT = Math.max(this.heardT || 0, n - 7000); if (this.hosting) this.hold_(); } this.back?.(); if (this.on) this.send(); } } }); this.others = new Map(); this.code = null; this.state = 'off'; this.crew = new Set(); this.team = new Set(); this.raceOk = new Map(); this.myParked = []; this.pkCars = new Map(); this.pkSig = ''; this.pkT = 0; this.pkDirty = 0; this.lastCar = null; this.reRide = null; this.sid = Math.floor(Math.random() * 1e9); try { this.sid = +(sessionStorage.gctrSid ||= this.sid); } catch { /* private mode */ } }
  // in hand before a new version replaces the files on the server, and set up behind the loading screen: its first run stops the
  // picture for 60 ms, and while shaders are built until they are done
  ready() { import('peerjs').catch(() => {}); }
  get me() { return this.hosting ? 'host' : this.p?.id; }
  get on() { return this.state === 'on'; }
  set(s, e) { this.state = s; this.err = e; this.refresh(); }
  refresh() { this.G.phone.refresh(); this.G.lobby?.refresh(); this.G.cloud?.badge(); }
  get here() { const I = this.G.inside; return I ? `${I.kind}:${I.o?.id || I.o?.home?.id || I.o?.name || ''}`.slice(0, 60) : ''; }
  async peer(id) { const { Peer } = await import('peerjs'); return new Promise((ok, no) => { const p = this.p = id ? new Peer(id) : new Peer(); p.on('call', m => this.G.calls.media(m)); const t = setTimeout(() => no(new Error('timeout')), 12000), back = () => setTimeout(() => { if (this.p === p && !p.destroyed && p.disconnected) p.reconnect(); }, 900); p.on('disconnected', back); this.back = back; p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no(e); if (this.on && e.type !== 'peer-unavailable') this.G.hud.note(X('કનેક્શનમાં તકલીફ', 'Connection trouble'), 'warn'); }); }); }
  async host(again) { this.srv = null; this.leave(); this.set('wait'); const fresh = () => Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''); let code = again || fresh(); try { let p; for (let i = 0; !p; i++) try { p = await this.peer(PRE + code); } catch (e) { if (!again || i > 5 || e.type !== 'unavailable-id') throw e; await new Promise(r => setTimeout(r, 1500)); } this.code = code; this.serve(p); } catch { this.fail(); } }
  // take in other players
  serve(p) { this.hosting = true; this.conns = new Map(); p.on('connection', c => { if (this.conns.size >= 7) { c.on('open', () => { c.send({ k: 'full' }); setTimeout(() => c.close(), 300); }); return; } c.on('open', () => { if (this.conns.size >= 7) { c.send({ k: 'full' }); setTimeout(() => c.close(), 300); return; } this.conns.set(c.peer, c); }); c.on('data', d => this.recv(c.peer, d)); c.on('close', () => { if (this.conns.get(c.peer) === c) { this.conns.delete(c.peer); this.gone(c.peer); this.cast({ k: 'x', id: c.peer }); } }); }); this.begin(); }
  // connect to the player who runs the room
  link(p, id, lost) { return new Promise((ok, no) => { const c = this.up = p.connect(id, { reliable: false }); const t = setTimeout(() => no(new Error('no room')), 12000); p.on('error', no); c.on('open', () => { clearTimeout(t); p.off?.('error', no); ok(); }); c.on('data', d => { if (this.up !== c) return; this.heardT = performance.now(); this.recv('host', d); }); c.on('close', () => { if (this.on && this.up === c) lost(); }); }); }
  async join(code, heist) { code = String(code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (code.length !== 5) return this.set('off', X('હોસ્ટનો પાંચ અક્ષર કે અંકનો કોડ નાખો', 'Enter the host’s five-character code')); if (code === this.mineBefore) { this.mineBefore = null; return this.host(code); } this.srv = null; this.leave(); this.set('wait'); try { const p = await this.peer(); await this.link(p, PRE + code, () => this.again(code)); this.code = code; this.hosting = false; this.begin(); if (heist) { const g = this.gen; setTimeout(() => { if (this.on && this.gen === g) { this.G.crimes.joinPlan(heist, 0); this.heist('yes', heist); } }, 1500); } } catch { this.fail(); } }
  // a phone that was asleep, or a network change: try the same room again before giving up
  async again(code) { this.hold(); let g = this.gen; for (let i = 0; i < 7; i++) { this.G.hud.note(X('ફરી જોડાય છે…', 'Reconnecting…'), 'warn'); await new Promise(r => setTimeout(r, 1200 + i * 1300)); if (g !== this.gen) return; const p = this.join(code); g = this.gen; await p; if (this.on) return; if (g + 1 === this.gen) g = this.gen; else if (g !== this.gen) return; } this.err = null; this.G.hud.note(X('રૂમ બંધ થયો. હોસ્ટ પાસેથી નવો કોડ લઈને ફરી જોડાઓ.', 'Room closed. Ask the host for a new code and rejoin.'), 'warn'); this.refresh(); }
  fail() { this.leave(); this.set('off', X('જોડાયું નહીં. કોડ અને ઇન્ટરનેટ તપાસો.', 'Could not connect. Check the code and your internet.')); }
  // ----- named servers: whoever is in runs it, and when that player goes someone else takes over (see host in api/cloud.js)
  async enter(S, W = {}) {
    this.bye(); this.out = 0; this.srv = S; this.wld = W; this.ruled = {}; this.pick = W.s === 'auto' || Object.hasOwn(SEASONS, W.s) ? W.s : ''; const G = this.G; this.sid = G.cloud.me?.n || this.sid; if (Array.isArray(W.chat) && !G.chat.log.length) G.chat.past(W.chat);
    this.day = { w: num(W.d), l: G.life.s.d }; this.old = { crew: G.life.s.heist && Array.isArray(W.crew) ? W.crew : [], team: G.missions.cur || G.cloud.mi ? Array.isArray(W.team) ? W.team : [] : [], t: performance.now() }; this.first = 1; await this.open();
  }
  async open(dead = '') {
    if (this.opening || !this.srv) return; this.opening = 1; const S = this.srv, run = this.run = (this.run || 0) + 1, nap = t => new Promise(r => setTimeout(r, t)); if (dead) await nap(200 + this.sid % 900); let miss = '';
    for (let i = 0; i < 12 && this.srv === S && this.run === run; i++) {
      this.leave(); this.set('wait'); let p; try { p = await this.peer(); } catch { await nap(1500 + i * 500); continue; } if (this.srv !== S || this.run !== run) { p.destroy(); break; }
      const r = await this.G.cloud.call('host', { id: S.id, peer: p.id, dead }); if (this.srv !== S || this.run !== run) { p.destroy(); break; } if (r.error) { if (r.error === 'nosrv') break; await nap(2500); continue; }
      if (r.host === p.id) { this.code = S.name; if (this.first) this.world_(this.wld); this.first = 0; this.kept = this.old; this.serve(p); this.beatT = setInterval(() => this.hold_(), 25000); this.opening = 0; return; }
      try { this.kept = this.old; await this.link(p, r.host, () => { this.hold(); this.old = this.kept; this.open(r.host); }); this.code = S.name; this.hosting = false; this.first = 0; this.heardT = performance.now(); this.hostId = r.host; this.begin(); this.opening = 0; return; } catch (e) { if (e?.type === 'peer-unavailable' || miss === r.host) dead = r.host; miss = r.host; await nap(300 + Math.random() * 700); }
    }
    this.opening = 0; if (this.srv === S && this.run === run) { this.leave(); this.set('off', X('સર્વર સાથે જોડાયું નહીં. તારી ગેમ ચાલુ છે, થોડી વારમાં ફરી જોડાશે.', 'Could not reach the server. Your game goes on, and it will try again shortly.')); this.retry = setTimeout(() => this.srv === S && !this.on && this.open(), 20000); }
  }
  // the one running the server tells the database it is still there and what the shared world looks like
  shared() { const G = this.G, ids = s => [...s].map(id => this.others.get(id)?.d.id).concat(this.sid).filter(Boolean); return { h: +G.sky.time.toFixed(2), w: G.cloud.trouble.weather(), s: this.pick || 0, d: this.today, on: this.others.size + 1, chat: G.chat.log.filter(q => q.id || q.past).slice(-25).map(q => [q.n, q.t.slice(0, 140), q.act ? 1 : 0]), crew: this.crew.size ? ids(this.crew) : G.life.s.heist && this.wld?.crew || [], team: this.team.size ? ids(this.team) : G.missions.cur && this.wld?.team || [] }; }
  async hold_() { const S = this.srv, p = this.p; if (!S || !this.hosting || !this.on) return; const w = this.wld = this.shared(), r = await this.G.cloud.call('host', { id: S.id, peer: p.id, world: w }); if (this.srv === S && this.p === p && r.host && r.host !== p.id) { this.hold(); this.old = this.kept; this.open(); } }
  unhost(keep) { if (this.srv && this.hosting && this.p?.id) this.G.cloud.call('unhost', { id: this.srv.id, peer: this.p.id, world: this.shared() }, keep); }
  world_(W) { const G = this.G; if (!W) return; if (Number.isFinite(W.h)) { G.sky.time = clamp(W.h, 0, 23.99); G.life.last = G.sky.time; } if (Object.hasOwn(WEATHER, W.w)) G.sky.set(W.w, true); }
  // the day on the server, counted by whoever runs it, sets the season for everyone
  get today() { return Math.max(0, Math.floor((this.day?.w || 0) + this.G.life.s.d - (this.day?.l || 0))); }
  keep() { try { const P = this.G.player, o = P?.ride && this.others.get(P.rideId); if (o?.d.id) sessionStorage.gctrSeat = `${o.d.id}:${P.seat || 0}:${Date.now()}`; } catch { /* private mode */ } if (this.srv) return; try { sessionStorage.gctrRoom = `${this.code}:${Date.now()}${this.hosting ? ':h' : ''}`; } catch { /* private mode */ } }
  begin() { try { const [pid, seat, t] = (sessionStorage.gctrSeat || '').split(':').map(Number); delete sessionStorage.gctrSeat; if (pid && Date.now() - t < 18e4) this.reRide = { pid, seat, until: performance.now() + 15000 }; } catch { /* private mode */ } this.keep(); this.set('on'); const beat = () => { this.send(); const n = this.others.size; this.tm = setTimeout(beat, n < 3 ? 45 : n < 5 ? 60 : 85); }; clearTimeout(this.tm); beat(); if (this.hosting) this.wt = setInterval(() => this.world(), 3000); if (SEASONS[this.G.set.season] && !this.pick) setTimeout(() => this.wish({ s: this.G.set.season, soft: 1 }), 1500); this.G.hud.note(this.srv ? X(`${this.srv.name} સર્વર ચાલુ`, `You are on ${this.srv.name}`) : X(`રૂમ ${this.code} ચાલુ`, `Room ${this.code} is live`), 'ok'); this.G.sfx('bell'); }
  // who was in the crew and the mission team, by their lasting id, so a dropped connection does not split them up
  hold() { this.remember(); this.G.calls.hold(); }
  remember() { const n = performance.now(), K = this.kept && n - this.kept.t < 12e4 ? this.kept : null, L = s => [...new Set([...[...this[s]].map(id => this.others.get(id)?.d.id).filter(Boolean), ...(K?.[s] || [])])]; this.kept = { crew: L('crew'), team: L('team'), t: n }; }
  bye() { const was = this.srv || this.on; /* a page that is only starting up keeps the seat you had */ if (this.srv) { this.unhost(); this.srv = null; this.run = (this.run || 0) + 1; this.opening = 0; clearTimeout(this.retry); this.leave(); this.G.chat.log = []; } this.kept = null; this.pick = ''; try { delete sessionStorage.gctrRoom; if (was) delete sessionStorage.gctrSeat; } catch { /* private mode */ } this.leave(); }
  leave() { this.gen = (this.gen || 0) + 1; this.late = null; clearTimeout(this.tm); clearInterval(this.wt); clearInterval(this.beatT); clearTimeout(this.lobby?.t); clearTimeout(this.lobby?.r); this.lobby = this.sentGo = this.raceSaid = null; this.raceOk?.clear(); this.reRide = null; this.asked = null; this.told = null; this.G.inv?.dropRoom?.(); if (this.jam?.following) this.jam.hush(); this.getOff(1); this.dropAllParked(); this.myParked = []; this.lastCar = null; this.pkSig = ''; this.pkT = 0; this.pkDirty = 0; this.season = null; this.led = 0; this.G.sky && (this.G.sky.led = 0); this.team.clear(); this.crew.clear(); for (const id of [...this.others.keys()]) this.gone(id); try { this.p?.destroy(); } catch { /* already closed */ } this.p = this.up = null; this.hosting = false; this.hostId = null; this.conns = new Map(); this.code = null; this.state = 'off'; this.err = null; }
  mine() { const G = this.G, P = G.player, c = P.car || (P.ride?.trip && P.ride), q = G.pos(); return { k: 's', w: Math.round((this.G.now || performance.now()) * 10) / 10, id: this.sid, vx: +(P.vx || 0).toFixed(2), vz: +(P.vz || 0).toFixed(2), n: G.myName().slice(0, 14), x: +q.x.toFixed(2), z: +q.z.toFixed(2), y: +(G.inside ? 0 : P.y).toFixed(2), a: +(c ? c.yaw : P.yaw).toFixed(3), v: c ? c.id : 0, s: ST.indexOf(this.emote > G.time ? 'garba' : { eat: 'drinkchai', tumble: 'fall' }[G.anim] || G.anim || 'idle'), i: this.here, ...(G.inside ? { ix: +(P.x - 9000).toFixed(2), iz: +(P.z - 9000).toFixed(2), ia: +P.yaw.toFixed(2) } : {}), c: G.set.char || 0, l: G.set.seed ||= 1 + Math.floor(Math.random() * 9e4), ...(c ? this.carState(c) : G.water?.meState()), ...packFall(P.rag?.pose), ...(P.limp > 0 ? { lm: +limpOf(P).toFixed(1) } : {}), ...(P.car?.doorsLocked === true ? { dl: 1 } : {}), o: P.ride && !G.inside ? P.rideId : 0, os: P.ride && P.rideId ? P.seat || 0 : 0, q: G.race.on?.me ? Math.round(G.race.on.me.d) : 0 }; }
  // what a friend needs to see and hear this car properly
  carState(c) { const G = this.G, t = c.kit?.t, n = G.tune.note(c), lk = packLook(t); return { vx: +c.vx.toFixed(2), vz: +c.vz.toFixed(2), sa: +c.steer.toFixed(2), r: +(c.rpm || 0).toFixed(2), t: +(c.th || 0).toFixed(1), ...this.G.water?.carState(c), b: c.brake ? 1 : 0, h: c.hornH && G.keys.KeyH ? 1 : 0, dd: c.dead ? 1 : 0, ...(c.dmg > .02 ? { dm: Math.round(c.dmg * 20) / 20, ...(c.v.hurt ? { sc: c.v.scars() } : {}) } : {}), p: t?.col ? PAINTS.findIndex(p => p[0] === t.col) : -1, vc: c.v.col ?? -1, g: t?.glow ? GLOWS.findIndex(p => p[0] === t.glow) : 0, e: SOUNDS.indexOf(n), u: t ? t.exh * 3 + t.tur : 0, ...(lk ? { lk } : {}) }; }
  crowded(c) { return (c?.dataChannel?.bufferedAmount || 0) > 32768; }
  cast(d, skip) { const st = d && (d.k === 's' || d.k === 'w'); for (const [id, c] of this.conns) if (id !== skip && c.open && !(st && this.crowded(c))) c.send(d); }
  send() { if (this.srv && !this.hosting && this.on && performance.now() - this.heardT > 13000) { this.hold(); this.old = this.kept; return this.open(this.hostId); } const m = this.mine(); if (this.hosting) this.cast({ k: 'w', p: [['host', m], ...[...this.others].filter(([, o]) => o.d !== o.sent).map(([id, o]) => [id, o.sent = o.d])] }); else if (this.up?.open && !this.crowded(this.up)) this.up.send(m); }
  say(i) { if (this.on) return this.G.chat.send(QUICK[i][this.G.hud.lang() === 'en' ? 'en' : 'gu']); const d = { k: 'c', i, id: this.p?.id }; this.hosting ? this.cast({ ...d, id: 'host' }) : this.up?.send(d); this.G.hud.note(QUICK[i], 'msg'); }
  // One account is one player: the window opened last plays, and an older one steps out of the server and stays out.
  moved() { const l = X('આ એકાઉન્ટ હવે બીજી વિન્ડોમાં રમે છે, એટલે અહીં સર્વર બંધ થયું.', 'This account is now playing in another window, so this one left the server.'); this.bye(); this.out = 1; this.set('off', l); this.G.hud.note(l, 'warn'); }
  recv(id, d) { if (!d || typeof d !== 'object' || this.late?.has(id)) return; if (d.k === 'twin' && !this.hosting) return this.moved(); if (d.k === 'full') { this.fail(); return this.set('off', X('રૂમ ભરાઈ ગયો છે. કોઈ નીકળે પછી ફરી જોડાઓ.', 'Room full. Try again when someone leaves.')); } if (d.k === 'm') { this.hosting ? this.route(id, d) : this.got(String(d.id), d); return; } if (d.k === 't' && !this.hosting) return this.sync(d); if (this.hosting) { if (d.k === 's') { this.put(id, d); const o = this.others.get(id); if (o && this.conns.size > 1 && (document.hidden || this.conns.size < 6) && o.d !== o.sent) { o.sent = o.d; this.cast({ k: 'w', p: [[id, o.d]] }, id); } } if (d.k === 'c' && QUICK[d.i]) { this.heard(id, d.i); this.cast({ k: 'c', i: d.i, id }, id); } if (d.k === 'h') { this.gotHeist(id, d); this.cast({ k: 'h', t: String(d.t).slice(0, 4), m: d.m === 'quiet' ? 'quiet' : 'loud', id }, id); } return; } if (d.k === 'w' && Array.isArray(d.p)) { for (const q of d.p.slice(0, 9)) if (Array.isArray(q) && q[0] !== this.p?.id && q[1]) this.put(String(q[0]).slice(0, 60), q[1]); } if (d.k === 'x') this.gone(d.id); if (d.k === 'c' && QUICK[d.i]) this.heard(d.id, d.i); if (d.k === 'h') this.gotHeist(d.id, d); }
  // heist messages: inv(ite), yes, no, go (the door is being cracked), in (it is open)
  heist(t, m, to) { if (!this.on) return; if (to) return this.tell('hst', { h: t, m: m === 'quiet' ? 'quiet' : 'loud', p: this.G.life.s.heist?.prep ?? 2 }, to); const d = { k: 'h', t, m: m === 'quiet' ? 'quiet' : 'loud', id: this.p?.id }; this.hosting ? this.cast({ ...d, id: 'host' }) : this.up?.open && this.up.send(d); }
  gotHeist(id, d) { const o = this.others.get(id), G = this.G; if (!o || !['inv', 'yes', 'no', 'go', 'prep'].includes(d.t)) return; if (d.t === 'prep') { if (G.life.s.heist) this.crew.add(id), G.crimes.prepped(clamp(Math.floor(num(d.p)), 0, 2), o.d.n); return; } const n = o.d.n, m = d.m === 'quiet' ? 'quiet' : 'loud'; if (d.t === 'inv') { if (this.asked === id && performance.now() - this.askT < 20000 || G.life.s.jail || G.dying) return; this.asked = id; this.askT = performance.now(); G.crimes.invited(n, m, ok => { if (ok) { this.crew.add(id); this.hop(id); } this.heist(ok ? 'yes' : 'no', m, id); G.phone.refresh(); }, clamp(Math.floor(num(d.p, 2)), 0, 2)); } else if (d.t === 'yes') { this.sentInv?.delete(id); for (const q of this.crew) if (q !== id) { this.tell('mate', { p: id }, q); this.tell('mate', { p: q }, id); } this.crew.add(id); if (!G.life.s.heist) G.crimes.joinPlan(m, 0); this.heist('prep', m, id); G.crimes.recall(id); G.hud.note(X(`${n} લૂંટમાં જોડાયા!`, `${n} joined the heist!`), 'ok'); G.sfx('bell'); G.phone.refresh(); } else if (d.t === 'no') { this.sentInv?.delete(id); G.hud.note(X(`${n}એ ના પાડી`, `${n} said no`), 'warn'); G.phone.refresh(); } else if (this.crew.has(id)) { G.hud.note(X(`${n} તાળું તોડે છે. વૉલ્ટ પર પહોંચ!`, `${n} is on the lock. Get to the vault!`), 'ok'); } }
  prepped() { const h = this.G.life.s.heist; for (const id of this.crew) this.heist('prep', h?.mode, id); }
  // ask one player, or everyone who is not in yet
  askHeist(to) { const G = this.G, L = to ? [to] : [...this.others.keys()].filter(id => !this.crew.has(id)), S = this.sentInv ||= new Map(), now = performance.now(); let n = 0; for (const id of L) { if (!this.others.has(id) || now - (S.get(id) || -1e9) < 20000) continue; S.set(id, now); this.heist('inv', G.life.s.heist?.mode, id); n++; } if (n) { G.hud.note(X('આમંત્રણ મોકલ્યું', 'Invitation sent'), 'ok'); setTimeout(() => G.phone.refresh(), 23000); } G.phone.refresh(); }
  heard(id, i) { const o = this.others.get(id); if (!o) return; this.G.hud.say(o.d.n, QUICK[i], 3.5); this.G.sfx('bell'); }
  put(id, d) { // everything from the network is checked before use
    d = { w: num(d.w), id: Math.floor(num(d.id)), n: String(d.n || '?').slice(0, 14), x: clamp(num(d.x), -8000, 8000), z: clamp(num(d.z), -8000, 8000), y: clamp(num(d.y), -8, 500), wm: clamp(Math.floor(num(d.wm)), 0, 7), ...(d.wy === undefined ? {} : { wy: clamp(num(d.wy), -8, 2), wp: clamp(num(d.wp), -2, 2), wr: clamp(num(d.wr), -2, 2) }), ...checkFall(d.rg), lm: clamp(num(d.lm), 0, 1), a: num(d.a), v: Object.hasOwn(VEHICLES, d.v) ? d.v : 0, s: ST[d.s] ? d.s : 0, i: d.i ? String(d.i).slice(0, 60) : 0, ix: clamp(num(d.ix), -40, 40), iz: clamp(num(d.iz), -40, 40), ia: num(d.ia), c: WHO[d.c] ? d.c : 0, l: Math.abs(Math.floor(num(d.l, 1))) % 1e5, vx: clamp(num(d.vx), -90, 90), vz: clamp(num(d.vz), -90, 90), sa: clamp(num(d.sa), -1, 1), r: clamp(num(d.r), 0, 1.05), t: clamp(num(d.t), 0, 1), b: d.b ? 1 : 0, h: d.h ? 1 : 0, dd: d.dd ? 1 : 0, p: PAINTS[d.p] ? d.p : -1, vc: COLORS[num(d.vc, -1)] ? num(d.vc, -1) : -1, g: GLOWS[d.g] ? d.g : 0, e: SOUNDS[d.e] ? d.e : -1, u: clamp(Math.floor(num(d.u)), 0, 11), lk: typeof d.lk === 'string' && d.lk.length <= 220 ? d.lk : '', o: typeof d.o === 'string' ? d.o.slice(0, 60) : 0, os: clamp(Math.floor(num(d.os)), 0, 8), dm: clamp(num(d.dm), 0, 1), sc: typeof d.sc === 'string' && d.sc.length <= 61 ? d.sc : '', dl: d.dl === 1 || d.dl === true, q: clamp(num(d.q), 0, 1e5) }; if (d.id && d.id === this.sid) { /* nobody ever meets themselves */ if (this.hosting && this.srv) this.moved(); return; } let o = this.others.get(id); if (this.hosting) this.claim(id, d); if (!o) { if (d.id) for (const [k, q] of this.others) if (q.d.id === d.id) { const cr = this.crew.has(k), tm = this.team.has(k), wasRide = this.G.player.rideId === k, rSeat = this.G.player.seat || 0; if (this.lobby) { if (this.lobby.wait.delete(k)) this.lobby.wait.add(id); if (this.lobby.in.delete(k)) this.lobby.in.add(id); } if (this.asked === k) this.asked = id; for (const ok of this.raceOk.values()) if (ok.by === k) ok.by = id; if (this.jam) { if (this.jam.dj === k) this.jam.dj = id; if (this.jam.was === k) this.jam.was = id; } this.gone(k, 1); if (this.hosting) { const c = this.conns.get(k); (this.late ||= new Set()).add(k); this.conns.delete(k); if (c?.open) { c.send({ k: 'twin' }); setTimeout(() => c.close(), 400); } } if (wasRide) this.reRide = { id, pid: d.id, seat: rSeat, until: performance.now() + 6000 }; if (tm) this.team.add(id); if (cr) { this.crew.add(id); setTimeout(() => { if (this.others.has(id) && this.crew.has(id)) { this.tell('crew', {}, id); this.G.crimes.recall(id); } }, 900); } if (this.hosting) this.cast({ k: 'x', id: k }); } if (this.reRide && d.id && this.reRide.pid === d.id && performance.now() < this.reRide.until) this.reRide.id = id; if (this.kept && performance.now() - this.kept.t < 12e4) { const G = this.G; if (this.kept.team.includes(d.id)) this.team.add(id); if ((G.life.s.heist || G.crimes.shared) && this.kept.crew.includes(d.id)) { this.crew.add(id); setTimeout(() => this.crew.has(id) && G.crimes.recall(id), 900); } } this.others.set(id, o = { id_: id, buf: [], x: d.x, z: d.z, y: d.y, yaw: d.a, d, sp: 0 }); this.G.race.back(id, o); this.G.calls.back(id, o); this.pkDirty = 1; { const l = X(`${d.n} રમતમાં આવ્યા`, `${d.n} joined`); this.G.hud.note(l, 'ok'); this.G.chat.sys(l); } this.refresh(); } if (o.d.c !== d.c && o.c) { o.c.group.parent?.remove(o.c.group); o.c.dispose(); o.c = null; } const re = o.d.c !== d.c || o.d.n !== d.n; if (o.d.n !== d.n && o.tag) { this.untag(o); } o.d = d; o.seen = performance.now(); if (re) this.G.lobby?.refresh(); this.stamp(o, d); }
  // One character, one player. The host decides: first come, first served, and anyone who asks for a taken one gets the next free one.
  claim(id, d) { const G = this.G, o = this.others.get(id), used = new Set([G.set.char || 0]); for (const [k, q] of this.others) if (k !== id && q.d.id !== d.id) used.add(q.d.c); if (!used.has(d.c)) return; const c = o && !used.has(o.d.c) ? o.d.c : WHO.findIndex((w, i) => !used.has(i)); d.c = Math.max(0, c); const now = performance.now(), q = this.told ||= {}; if (now - (q[id] || -1e9) > 700) { q[id] = now; const cn = this.conns.get(id); if (cn?.open) cn.send({ k: 'm', t: 'char', c: d.c, id: 'host' }); } }
  // Each player's updates carry their own clock. We keep the last few and play them back a moment late, so motion between them is smooth.
  stamp(o, d) { const now = performance.now(), s = now - d.w, b = o.buf; if (b.length && d.w <= b.at(-1).w) return; if (o.off === undefined || Math.abs(s - o.off) > 4000) { o.off = o.os = s; o.jit = 20; b.length = 0; } o.os ??= o.off; const e = s - o.off; o.off += e * (e < 0 ? .3 : .012); o.jit += (Math.abs(e) - o.jit) * .06; o.gap = b.length ? (o.gap || 60) + (Math.min(400, d.w - b.at(-1).w) - (o.gap || 60)) * .1 : 60; const I = !!d.i; b.push({ w: d.w, i: d.i, x: I ? 9000 + d.ix : d.x, z: I ? 9000 + d.iz : d.z, y: d.y, a: I ? d.ia : d.a, vx: d.vx, vz: d.vz, sa: d.sa }); if (b.length > 14) b.shift(); }
  // where a player is right now: a curve through the two nearest updates, or a short glide ahead if the network is late
  pose(o, now, dt) {
    if (!o.buf.length) return null; o.os += (o.off - o.os) * Math.min(1, dt * 2.5); // the clock drifts into place, so a late or early message never makes the car twitch
    const want = Math.min(280, Math.max(85, o.gap * 1.35 + o.jit * 2.2)); o.lag = o.lag === undefined ? want : o.lag + (want - o.lag) * Math.min(1, dt * .8); const q = this.curve(o.buf, o.at = now - o.os - o.lag, this.q ||= {}), P = o.raw ||= { x: q.x, z: q.z, a: q.a, vx: q.vx || 0, vz: q.vz || 0, yr: 0, ex: 0, ez: 0, ea: 0 };
    // after a hiccup on the line the true place can jump in any direction: absorb the jump into a decaying offset so motion stays smooth
    const jmp = Math.hypot(q.x - P.x, q.z - P.z), ex = q.x - P.x - P.vx * dt, ez = q.z - P.z - P.vz * dt, da = angd(P.a + P.yr * dt, q.a);
    if (jmp > 14) { P.ex = P.ez = P.ea = 0; }
    else { if (Math.hypot(ex, ez) > .05) { P.ex -= ex; P.ez -= ez; } if (Math.abs(da) > .02) P.ea = angd(0, P.ea - da); }
    const f = Math.exp(-dt * 6); P.ex *= f; P.ez *= f; P.ea *= f;
    P.yr += (clamp(angd(P.a, q.a) / Math.max(dt, .004), -3, 3) - P.yr) * Math.min(1, dt * 10);
    P.x = q.x; P.z = q.z; P.a = q.a; P.vx = q.vx || 0; P.vz = q.vz || 0;
    q.x += P.ex; q.z += P.ez; q.a = angd(0, q.a + P.ea); return q;
  }
  curve(b, t, q) {
    const L = b.at(-1); let k = b.length - 1; while (k > 0 && b[k - 1].w > t) k--; const B = b[k], A = b[k - 1];
    if (t >= L.w || !A) {
      const s0 = Math.min(.7, Math.max(0, (t - L.w) / 1000)), d = Math.max(0, s0 - .25), s = Math.min(s0, .25) + d - d * d / .9, P = t >= L.w ? L : B;
      const P0 = t >= L.w && b.length > 1 ? b.at(-2) : null, dw = P0 ? L.w - P0.w : 0;
      const yr = P0 && dw > 15 && dw < 300 && P0.i === L.i && Math.hypot(L.vx, L.vz) > 1 ? clamp(angd(P0.a, L.a) / (dw / 1000), -3, 3) : 0;
      const ang = yr * s, ha = ang * .5, ch = Math.cos(ha), sh = Math.sin(ha), sc = Math.abs(ang) > 1e-3 ? Math.sin(ha) / ha * s : s;
      q.x = P.x + (P.vx * ch + P.vz * sh) * sc; q.z = P.z + (-P.vx * sh + P.vz * ch) * sc; q.y = P.y; q.a = P.a + ang; q.sa = P.sa;
      const cs = Math.cos(ang), sn = Math.sin(ang); q.vx = P.vx * cs + P.vz * sn; q.vz = -P.vx * sn + P.vz * cs; return q;
    }
    const T = (B.w - A.w) / 1000, u = clamp((t - A.w) / (B.w - A.w), 0, 1); if (A.i !== B.i || Math.hypot(B.x - A.x, B.z - A.z) > 30) { Object.assign(q, u < .5 ? A : B); return q; } const u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2; q.x = h0 * A.x + h1 * T * A.vx + h2 * B.x + h3 * T * B.vx; q.z = h0 * A.z + h1 * T * A.vz + h2 * B.z + h3 * T * B.vz; q.y = A.y + (B.y - A.y) * u; q.a = A.a + angd(A.a, B.a) * u; q.sa = A.sa + (B.sa - A.sa) * u; q.vx = A.vx + (B.vx - A.vx) * u; q.vz = A.vz + (B.vz - A.vz) * u; return q;
  }
  // The name stays over the car for everybody in it, driver and passengers, one above the other with the driver's lowest.
  // It is never lower than over somebody standing, and glides from the person to the car instead of jumping.
  tagAt(o, d, dt, P) {
    const c = o.v ? o.f : d.o ? d.o === this.me ? P.car : this.others.get(d.o)?.f : null, k = c ? c.uid || (c.uid = 1e6 + Math.floor(Math.random() * 1e6)) : 0, p = o.tag.position, s = o.tagOff ||= { x: 0, y: 0, z: 0 };
    const x = c ? c.x : o.x, y = c ? (c.v?.group.position.y || 0) + Math.max(2, c.spec.height + .5) : o.y + 2.15, z = c ? c.z : o.z;
    if (o.tagOn !== undefined && o.tagOn !== k) { s.x = o.tagX - x; s.y = o.tagY - y; s.z = o.tagZ - z; if (Math.hypot(s.x, s.z) > 6) s.x = s.y = s.z = 0; } o.tagOn = k;
    const f = Math.exp(-dt * 7); s.x *= f; s.y *= f; s.z *= f; p.set(o.tagX = x + s.x, o.tagY = y + s.y, o.tagZ = z + s.z); o.tagUp = c && !o.v ? (d.os || 0) + (d.o === this.me ? 0 : 1) : 0;
  }
  untag(o) { if (!o.tag) return; o.tag.parent?.remove(o.tag); o.tag.material.map.dispose(); o.tag.material.dispose(); o.tag = null; }
  strip(o) { if (o.left) drop(this, o.left); if (o.c) { o.c.group.parent?.remove(o.c.group); o.c.dispose(); o.c = null; } this.unCar(o); this.untag(o); }
  unCar(o, keep) { if (!o.v) return; if (!keep && this.G.player.ride === o.f) this.getOff(); if (o.c?.group.parent === o.v.group) o.v.group.remove(o.c.group); this.scrap(o.v, o.f.spec); o.v = o.f = null; o.eng?.stop(); o.eng = null; }
  scrap(v, sp) { underglow(v, sp, ''); disposeParts(v); this.G.scene.remove(v.group); v.dispose?.(); }
  gone(id, soft) { if (this.hosting) { const c = this.conns.get(id); if (c && (!c.open || !soft)) { this.conns.delete(id); try { c.close(); } catch { /* already closed */ } } if (this.told) delete this.told[id]; } const o = this.others.get(id); if (!o) return; this.G.race.lost(id, o, soft); if (!soft && o.d.id && (this.crew.has(id) || this.team.has(id))) this.remember(); /* a silent friend goes after 9 s, a new host is looked for only after 13 */ const rr = !soft && this.G.player.rideId === id && o.d.id ? { pid: o.d.id, seat: this.G.player.seat || 0, until: performance.now() + 6000 } : null; this.strip(o); if (rr) this.reRide = rr; this.dropParked(id); this.others.delete(id); this.crew.delete(id); this.team.delete(id); if (this.asked === id) this.asked = null; for (const [ck, ok] of this.raceOk) if (ok.by === id) this.raceOk.delete(ck); if (!soft) { this.G.inv?.dropFrom?.(id); if (this.lobby && (this.lobby.wait.delete(id) || this.lobby.in.delete(id)) && !this.lobby.wait.size) this.flag(); const R = this.G.race.on; if (R?.mates && R.lead === id) { const alive = [this.me, ...R.mates.filter(q => q !== id && this.others.has(q))].sort(); if (alive.length) this.G.race.takeLead(alive[0]); } } if (this.on && !soft) { const l = X(`${o.d.n} નીકળી ગયા`, `${o.d.n} left`); this.G.hud.note(l, 'warn'); this.G.chat.sys(l); } this.refresh(); }
  label(t, say) { const c = document.createElement('canvas'); if (say) { c.width = 512; c.height = 128; const g = c.getContext('2d'); g.font = '600 27px "Hind Vadodara",sans-serif'; const w = Math.min(500, Math.max(g.measureText(say).width, 90) + 40); g.fillStyle = 'rgba(255,248,234,.96)'; g.beginPath(); g.roundRect(256 - w / 2, 18, w, 92, 24); g.fill(); g.textAlign = 'center'; g.fillStyle = '#b4531a'; g.font = '700 23px "Hind Vadodara",sans-serif'; g.fillText(t, 256, 50, 460); g.fillStyle = '#16202c'; g.font = '600 27px "Hind Vadodara",sans-serif'; g.fillText(say, 256, 86, 470); const m = new CanvasTexture(c); m.colorSpace = SRGBColorSpace; const s = new Sprite(new SpriteMaterial({ map: m, depthTest: false, transparent: true, fog: false })); s.renderOrder = 31; return s; } c.width = 256; c.height = 64; const g = c.getContext('2d'); g.font = '700 32px "Hind Vadodara",sans-serif'; const w = Math.min(240, g.measureText(t).width + 30); g.fillStyle = 'rgba(11,20,32,.78)'; g.beginPath(); g.roundRect(128 - w / 2, 8, w, 48, 16); g.fill(); g.fillStyle = '#fff4e0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 34, 220); const m = new CanvasTexture(c); m.colorSpace = SRGBColorSpace; const s = new Sprite(new SpriteMaterial({ map: m, depthTest: false, transparent: true, fog: false })); s.scale.set(1.5, .375, 1); s.renderOrder = 30; return s; }
  update(dt) {
    (this.jam ||= new Together(this.G, this)).beat(dt); this.trackParked(); if (this.on) this.sendParked(dt); if (!this.others.size) return; const G = this.G, S = G.scene, F = G.focus, P = G.player, now = G.now || performance.now(), night = G.U.night.value > .3 ? 1 : 0, here = this.here, loud = []; let made = 0;
    if (this.reRide && (performance.now() > this.reRide.until || P.car || G.inside)) this.reRide = null; { const o = this.reRide?.id && this.others.get(this.reRide.id); if (o?.d.v && !o.v && !P.ride) { P.x = o.d.x; P.z = o.d.z; } } // your friend drove on while your page opened: their car is only built near you
    for (const [id, o] of this.others) {
      const d = o.d; if (performance.now() - o.seen > 9000) { this.gone(id); continue; } const same = d.i && d.i === here, q0 = this.pose(o, now, dt), ox = o.x, oz = o.z;
      if (q0) { o.x = q0.x; o.z = q0.z; o.y = q0.y; o.yaw = q0.a; o.vx = q0.vx; o.vz = q0.vz; o.sa = q0.sa; inPlace(o); } o.sp += (Math.hypot(o.x - ox, o.z - oz) / Math.max(dt, .001) - o.sp) * .15; const dist = o.dist = Math.hypot(o.x - F.x, o.z - F.z);
      if (dist > (o.c ? 340 : 270) && P.rideId !== id || (d.i || here) && !same) { if (P.ride && P.ride === o.f && d.i && !same) G.hud.note(X(`${d.n} અંદર ગયા`, `${d.n} went inside`), 'warn'); if (o.c || o.v) this.strip(o); continue; } if (!o.c) { if (made++) continue; // one newcomer a frame: building two at once shows as a hitch
        o.c = createCharacter(who(d.c)[0], 1); S.add(o.c.group); } if (o.bub && now > o.bubT) { o.bub = null; this.untag(o); } if (!o.tag) S.add(o.tag = this.label(d.n, o.bub));
      const key = d.v ? `${d.v}:${d.p}:${d.vc}:${d.g}` : 0; if ((o.v?.key || 0) !== key && (d.v || !climbsOut(this, id, o))) { const on = !!(P.ride && P.ride === o.f && d.v); if (on) S.add(G.me.group); this.unCar(o, on); o.ddNote = 0; if (d.v) { const sp = VEHICLES[d.v]; o.v = createVehicle(d.v, { color: d.p >= 0 ? PAINTS[d.p][0] : COLORS[d.vc], seed: d.l }); o.v.key = key; o.v.lkSig = ''; S.add(o.v.group); underglow(o.v, sp, GLOWS[d.g][0]); o.f = this.fake(d.v, sp); o.f.v = o.v; o.f.x = o.x; o.f.z = o.z; o.f.yaw = o.yaw; if (on) { P.ride = o.f; P.rideId = id; const L = this.seats(sp), used = [...this.others].some(([k, q]) => k !== this.me && q.d.o === id && q.d.os === (P.seat || 0)); if ((P.seat || 0) >= L.length || used) { const n = this.free(id, sp); if (n < 0) { this.getOff(); G.hud.note(X('ગાડીમાં જગ્યા નથી', 'There is no seat left in that car'), 'warn'); } else { P.seat = n; this.send(); } } } } else if (!d.o) S.add(o.c.group); }
      if (o.v && o.v.lkSig !== (d.lk || '')) { o.v.lkSig = d.lk || ''; const look = unpackLook(d.lk); o.look = look; applyParts(o.v, d.v, look || {}); o.f.kit = { low: lookLow(look) }; } if (o.v && (o.v.scSig || '') !== d.sc) { o.v.scSig = d.sc; o.v.scar(d.sc, d.dm); }
      const g = o.c.group;
      if (o.v) { const f = o.f, q = f.spec; f.yr += (angd(f.yaw, o.yaw) / Math.max(dt, .004) - f.yr) * Math.min(1, dt * 9); f.x = o.x; f.z = o.z; f.yaw = o.yaw; f.vx = o.vx; f.vz = o.vz; f.steer = o.sa || 0; f.rpm += (d.r - f.rpm) * Math.min(1, dt * 14); f.th = d.t; f.brake = !!d.b; f.dead = !!d.dd; f.uid ||= 1e6 + Math.floor(Math.random() * 1e6); f.burn = Math.abs(f.yr) > 1.3 && Math.abs(f.speed) < 7.5 && d.t > .4 ? 1 : 0; f.slip = f.burn * 6; o.v.spin?.(f.speed * dt, dt, f.burn ? 18 * dt : f.speed * dt); this.stand(o, dist, dt); if (o.v.glow) o.v.glow.material.opacity = .3 + .7 * G.U.night.value; const lk = night * 2 + d.b; if (lk !== o.lk) { o.lk = lk; o.v.setLights?.({ head: night, brake: d.b, indicator: 0, beacon: 0 }); } setLod(o.v.group, dist < 22 ? 0 : dist < 50 ? 1 : dist < 110 ? 2 : 3, [.05, .11, .24]); if (g.parent !== o.v.group) { const fresh = g.parent === S && dist < 30, from = { x: g.position.x, z: g.position.z }, fy = g.rotation.y; o.v.group.add(g); g.position.set(q.driver.x, q.driver.y, q.driver.z); g.rotation.set(0, 0, 0); if (fresh && Math.hypot(from.x - o.x, from.z - o.z) < 6) G.entry.start(f, o.c, false, from, fy); } if (o.v.hurt?.eng > .2 && dist < 70) G.traffic.steam(f, dt); if (d.dd) { if (dist < 180 && Math.random() < dt * 14) G.fx.emit(o.x + Math.sin(o.yaw) * q.length * .35, 1, o.z + Math.cos(o.yaw) * q.length * .35, (Math.random() - .5) * .8, 1.6, (Math.random() - .5) * .8, .6, 1.8, .4, 3); if (P.ride === o.f && !o.ddNote) { o.ddNote = 1; G.hud.note(X('ગાડી ઠપ થઈ ગઈ! ઉતરી જા.', 'This car is wrecked! Get out.'), 'warn'); } } else o.ddNote = 0; if (dist < 70) loud.push([dist, o]); else if (o.eng) { o.eng.stop(); o.eng = null; } if (d.h && !o.h) G.audio.horn(q.horn, { x: o.x, z: o.z }, .5); o.h = d.h; if (d.dm !== f.dmg) { f.dmg = d.dm; o.v.setDamage?.(d.dm); } if (P.car && !P.car.gone && dist < 14) this.knock(id, o, P.car, f); }
      else { const h = d.o ? d.o === this.me ? P.car : this.others.get(d.o)?.f : null; o.in = h?.v; if (h) { sitsDown(G, o, h); if (g.parent !== h.v.group) h.v.group.add(g); if (!G.entry.has(o.c)) this.seat(g, h.spec, d.os, h.v); } else if (!(o.left && G.entry.has(o.c)) && !standsUp(G, o)) { if (g.parent !== S) S.add(g); g.position.set(o.x, o.y, o.z); g.rotation.set(0, o.yaw, 0); } }
      const ride = o.v || o.in, w = o.v ? VEHICLES[d.v] : null; const rag = fallOf(o, dt); if (!G.entry.has(o.c)) o.c.update(dt, { speed: o.sp, rag, state: o.v ? (w?.twoWheeler ? 'ride' : 'drive') : ride ? 'sit' : rag ? 'tumble' : G.fight.net(o, dt) ? 'fight' : d.s === 11 ? 'idle' : ST[d.s], talking: false, fight: o.fi, hurt: o.fi || o.v ? 0 : d.lm, cabin: !!o.in && d.os === 0 });
      friendSteps(G, o);
      // Foot planting runs at the closest level of detail.
      const near = !ride && G.snowTracks?.active ? 20 : 16;
      setLod(g, dist < near ? 0 : dist < 40 ? 1 : 2, [.028, .06]); G.water?.other(o, d, dt); this.tagAt(o, d, dt, P); const cz = clamp(o.tag.position.distanceTo(G.cam.position) / 6, .2, 1.5); if (o.tagUp) o.tag.position.y += .4 * cz * o.tagUp; o.tag.scale.set((o.bub ? 3 : 1.5) * cz, (o.bub ? .75 : .375) * cz, 1);
    }
    if (this.reRide?.id && !P.ride && !P.car && !G.inside) { const o = this.others.get(this.reRide.id); if (o?.v) { const rr = this.reRide; this.reRide = null; this.getOn(rr.id, rr.seat, 1); } }
    loud.sort((a, b) => a[0] - b[0]).forEach(([, o], i) => { const d = o.d; const mine = !!P.ride && P.rideId === o.id_; if (i > 1 && !mine) { o.eng?.stop(); o.eng = null; return; } const id = d.e >= 0 ? SOUNDS[d.e] : VEHICLES[d.v].engine; if (o.eng?.key !== id) { o.eng?.stop(); o.eng = G.audio.engine(id); o.eng.key = id; o.own = undefined; } if (o.own !== mine) { o.own = mine; o.eng.mod?.({ own: mine ? 1 : 0 }); } o.eng.mod?.({ loud: [1, 1.12, 1.28, 1.5][Math.floor(d.u / 3)], pops: [.45, .7, 1.25, 1.9][Math.floor(d.u / 3)], turbo: [0, .7, 1.2][d.u % 3] }); o.eng.set({ rpm0to1: o.eng.D ? d.r : clamp(.13 + d.r * .8, 0, 1), throttle: d.t, speed: o.f.speed, x: o.x, z: o.z }); }); this.street(dt); this.updateParked(); leaving(this, dt);
    this.company(dt); if (P.ride && !P.ride.trip) { const o = this.others.get(P.rideId); if (!o?.v) this.getOff(); else { P.x = o.x; P.z = o.z; P.vx = o.vx; P.vz = o.vz; P.yaw = o.yaw; if (G.me.group.parent !== o.v.group) o.v.group.add(G.me.group); this.shuffle(); if (!G.entry.mine) this.seat(G.me.group, o.f.spec, P.seat || 0, o.v); } }
  }
  // twice a second: a route to a friend follows them, a car shares one map pin, and whoever was let in takes a free seat
  company(dt) {
    if ((this.coT = (this.coT || 0) - dt) > 0) return; this.coT = .5; const G = this.G, P = G.player; let W = G.waypoint;
    if (W?.who) { const o = this.others.get(W.who), q = G.pos(); if (!o || Math.hypot(o.d.x - q.x, o.d.z - q.z) < 14) { W = G.waypoint = null; G.routeT = 0; } else if (Math.hypot(o.d.x - W.x, o.d.z - W.z) > 12) { W.x = o.d.x; W.z = o.d.z; G.routeT = 0; } }
    const A = this.aboard; if (A) { const o = this.others.get(A.id); if (!o?.d.v || P.car || P.ride || G.inside || performance.now() > A.until) this.aboard = null; else if (o.v) { this.aboard = null; this.getOn(A.id); } }
    const L = this.jam.mates(); if (!L.length) { this.pinS = undefined; return; } const sig = W && !W.who ? `${Math.round(W.x)},${Math.round(W.z)}` : '', all = L.sort().join(), fresh = this.pinS === undefined || all !== this.pinL; this.pinL = all;
    if (sig !== this.pinS && !(this.pinS === undefined && P.ride) || fresh && P.car) { if (sig) for (const id of L) this.tell('pin', { x: +W.x.toFixed(1), z: +W.z.toFixed(1) }, id); } this.pinS = sig;
  }
  // two friends' cars touch: whoever sees it first works it out and tells the other, so both screens show the same crash and it counts once
  knock(id, o, c, f) {
    const G = this.G, n = performance.now(), vx = c.vx, vz = c.vz; if (o.kT > n) { f.vx += o.kx; f.vz += o.kz; } else o.kx = o.kz = 0; G.traffic.pair(c, f); f.vx = o.vx; f.vz = o.vz;
    const x = c.vx - vx, z = c.vz - vz; if (Math.hypot(x, z) < 1) return; const k = -c.spec.mass / f.spec.mass; this.took(o, x, z); o.kx += x * k; o.kz += z * k; o.kT = n + 350; this.tell('bump', { x: +(x * k).toFixed(2), z: +(z * k).toFixed(2), mx: +x.toFixed(2), mz: +z.toFixed(2) }, id);
  }
  took(o, x, z) { const n = performance.now(); if (!(o.gT > n)) o.gx = o.gz = 0; o.gx += x; o.gz += z; o.gT = n + 600; }
  // the push a friend worked out for my car, less what my own screen has already given it
  bumped(o, d) {
    const G = this.G, c = G.player.car, f = o?.f; if (!c || c.gone || !o.v || G.inside || G.dying || Math.hypot(o.x - c.x, o.z - c.z) > c.rad + f.rad + 9) return; const x = clamp(num(d.x), -30, 30), z = clamp(num(d.z), -30, 30), w = Math.hypot(x, z), n = performance.now(); if (w < 1) return;
    const nx = x / w, nz = z / w, v = w - (o.gT > n ? Math.max(0, o.gx * nx + o.gz * nz) : 0); o.kx = clamp(num(d.mx), -30, 30); o.kz = clamp(num(d.mz), -30, 30); o.kT = n + 350; if (v < .5) return;
    c.vx += nx * v; c.vz += nz * v; this.took(o, nx * v, nz * v); const h = Math.abs(nx * Math.sin(c.yaw) + nz * Math.cos(c.yaw)) > .7 ? c.spec.length / 2 : c.spec.width / 2; c.hit(v * .95, c.x - nx * h, c.z - nz * h, nx, nz);
  }
  // may I come over? Their yes brings you to them, and into their car when a seat is free
  comeTo(id) { const G = this.G, o = this.others.get(id); if (!o) return; this.asks = { id, t: performance.now() }; this.tell('jn', {}, id); G.hud.note(X(`${o.d.n}ને પૂછ્યું`, `Asked ${o.d.n}`), 'ok'); }
  // the cars friends are driving, for spray, smoke and snow
  driven(all) { let out = all; for (const o of this.others.values()) if (o.v && o.f) { if (out === all) out = [...all]; out.push(o.f); } return out; }
  // a friend's car on its four springs, worked out here from how it moves
  stand(o, dist, dt) {
    const f = o.f, g = o.v.group, low = f.kit?.low || 0; let R = o.ride, b = null;
    if (dist < (LEAN ? 30 : 60) && dt > 0) { if (!R || R.id !== o.d.v) R = o.ride = new Ride(o.d.v, f.spec); R.feel(f.speed, o.yaw, dt); b = R.update(this.G, o.x, o.z, o.yaw, dt, R.ax, f.spec.twoWheeler ? 0 : R.ay); } else R?.forget();
    const heave = b ? b[0] : 0, pitch = b ? b[1] : 0, roll = b && !f.spec.twoWheeler ? b[2] : 0;
    g.position.set(o.x, heave - low, o.z); g.rotation.set(pitch, o.yaw, roll, 'YXZ'); o.v.setSteer?.(o.sa, pitch, roll, low - heave, b ? R.up : null, low);
  }
  // stands in for a friend's car when ours touches it, and for the camera while riding in it
  fake(id, sp) { const w = sp.width / 2, n = Math.max(1, Math.ceil(sp.length / sp.width)); return { id, net: 1, spec: sp, mode: 'net', steer: 0, rpm: 0, th: 0, brake: false, ds: 0, raged: 1, dmg: 0, x: 0, z: 0, yaw: 0, vx: 0, vz: 0, yr: 0, r: w, rad: sp.length / 2 + .3, cs: Array.from({ length: n }, (_, i) => n === 1 ? 0 : -sp.length / 2 + w + (sp.length - 2 * w) * i / (n - 1)), hit() {}, get speed() { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); } }; }
  // The seats besides the driver's, in the order they fill up: beside the driver first, then the back row.
  seats(sp) {
    if (sp.riders) return sp.riders; const d = sp.driver, side = Math.abs(d.x) > .2, id = Object.keys(VEHICLES).find(k => VEHICLES[k] === sp); let L;
    if (sp.track || id === 'f1') L = []; else if (sp.twoWheeler) L = [[0, d.y + .05, d.z - .5]]; else if (!side) L = [0, .34, -.34].map(x => [x, d.y, d.z - .72]);
    else { L = [[-d.x, d.y, d.z]]; if (/bus/.test(id)) for (let i = 0; i < 3; i++) for (const s of [1, -1]) L.push([s * .58, d.y, d.z - 1.3 - i * .95]); else if (/truck|plow|tempo/.test(id)) L.push([0, d.y, d.z]); else if (id !== 'huracan') L.push([d.x, d.y + .02, d.z - .86], [-d.x, d.y + .02, d.z - .86], [0, d.y + .04, d.z - .86]); }
    return sp.riders = L;
  }
  // the seats of a car with its own real bodywork sit where that car has them (measured driver's eye), not where the plain shape has them
  seat(g, sp, n, v) { const L = this.seats(sp), q = L[Math.min(n || 0, L.length - 1)] || [0, sp.driver.y, sp.driver.z - .7], R = v?.real, K = R?.on && CABS[R.name], d = sp.driver, x = q[0]; g.position.set(K && Math.abs(Math.abs(x) - Math.abs(d.x)) < .01 ? Math.sign(x) * Math.abs(K.eye[0]) : x, q[1] + (K ? K.eye[1] - .74 - d.y : 0), q[2] + (K ? K.eye[2] - .12 - d.z : 0)); g.rotation.set(0, 0, 0); }
  // the first free seat in somebody's car, or -1
  free(id, sp) { const used = new Set(); for (const [k, q] of this.others) if (q.d.o === id && k !== this.me) used.add(q.d.os); return this.seats(sp).findIndex((_, i) => !used.has(i)); }
  // two people got in at the same moment and took the same seat: one of them moves over
  shuffle() { const P = this.G.player; for (const [k, q] of this.others) if (q.d.o === P.rideId && q.d.os === (P.seat || 0) && String(k) < String(this.me)) { const n = this.free(P.rideId, P.ride.spec); if (n < 0) return this.getOff(); P.seat = n; this.send(); return; } }
  // ----- riding along in a friend's car
  hints() { const G = this.G, P = G.player; G.lift = null; if (P.ride) { return G.race.on || Math.abs(P.ride.speed) > 4 ? 0 : G.hud.hint('F', X('ઉતરો', 'Get out')); } if (P.car || G.act || G.talk || G.inside) return; for (const [id, o] of this.others) if (o.v && !(o.wY < -.3) /* going down in the lake */ && Math.hypot(o.x - P.x, o.z - P.z) < o.f.spec.length / 2 + 2 && Math.abs(o.f.speed) < 4) { G.lift = id; if (o.d.dl) G.hud.hint('', X(`${o.d.n}ની ગાડી લૉક છે`, `${o.d.n}'s car is locked`)); else G.hud.hint('F', X(`${o.d.n}ની ગાડીમાં બેસો`, `Ride with ${o.d.n}`)); return; } }
  // back: you were in this car already (the page or the link was renewed), so a locked door does not count
  getOn(id, prefSeat, back) { const G = this.G, P = G.player, o = this.others.get(id); if (!o?.v || P.car || P.ride || G.inside) return; if (o.d.dl && !back) return G.hud.note(X(`${o.d.n}ની ગાડી લૉક છે`, `${o.d.n}'s car is locked`), 'warn'); const L = this.seats(o.f.spec); let n = -1; if (prefSeat !== undefined && prefSeat >= 0 && prefSeat < L.length && ![...this.others].some(([k, q]) => k !== this.me && q.d.o === id && q.d.os === prefSeat)) n = prefSeat; else n = this.free(id, o.f.spec); if (n < 0) return G.hud.note(X('ગાડીમાં જગ્યા નથી', 'There is no seat left in that car'), 'warn'); P.seat = n; P.ride = o.f; P.rideId = id; this.keep(); G.lift = null; G.cr = undefined; if (back || !boards(G, o.f)) { G.cy = o.yaw; G.sfx('door', o); } }
  // walk: they get out on their own, through the door; anything else that ends the ride puts them there at once
  getOff(shut, walk) { this.reRide = null; if (!shut && this.G.player?.ride) try { delete sessionStorage.gctrSeat; } catch { /* private mode */ } const G = this.G, P = G.player, f = P?.ride; if (!f) return; const was = this.others.get(P.rideId); if (was?.eng) { was.own = false; was.eng.mod?.({ own: 0 }); } const n = P.seat || 0, at = this.seats(f.spec)[n]; P.ride = null; P.rideId = null; P.seat = 0; this.unled(); const s = (f.r + .6) * (at?.[0] < 0 ? -1 : 1), /* out by their own door */ cs = Math.cos(f.yaw), sn = Math.sin(f.yaw); let q = { x: f.x + cs * s, z: f.z - sn * s }; if (G.walls.push({ ...q }, .4)) q = { x: f.x - cs * s, z: f.z + sn * s }; P.x = q.x; P.z = q.z; P.yaw = f.yaw; P.vx = P.vz = P.vy = P.y = 0; G.me.group.visible = true; G.cr = undefined; if (!walk || !alights(G, f, n, q)) { G.scene.add(G.me.group); G.sfx('door', P); } }
  riding(dt) { const G = this.G, P = G.player, f = P.ride; G.me.group.visible = true; if (!G.entry.mine) G.me.update(dt, { speed: Math.abs(f.speed), state: 'sit', talking: G.talk?.who === 'jigo', cabin: !P.seat && !f.trip }); G.audio.drive({ speed: f.speed, slip: 0, burn: 0, id: f.id, inCar: 1, surface: G.surface(f.x, f.z).k, wet: G.sky.w.rain, brake: f.brake, ind: 0, bump: false }); }
  // ----- cars friends drove and parked (up to 2 per player, shown within 250 m as mode 'net' cars)
  trackParked() {
    const P = this.G.player; if (!P) return;
    const cur = P.car && !P.car.gone && !P.car.net ? P.car : null;
    if (this.lastCar && this.lastCar !== cur) {
      const lc = this.lastCar;
      if (!lc.gone && !lc.net && lc.mode === 'parked') {
        this.myParked = [lc, ...this.myParked.filter(c => c !== lc)].slice(0, 2);
      }
    }
    this.lastCar = cur;
    this.myParked = this.myParked.filter(c => c && c !== cur && !c.gone && !c.net && c.mode === 'parked');
  }
  packParked() {
    return this.myParked.map(c => {
      const t = c.kit?.t, wet = this.G.water?.cars.has(c), r = (v, s) => Math.round(v / s) * s; /* in the lake: rounded, so drifting does not send it every tick */ if (wet) return [c.uid, c.id, t?.col ? PAINTS.findIndex(p => p[0] === t.col) : -1, t?.glow ? GLOWS.findIndex(p => p[0] === t.glow) : 0, r(c.x, .5), r(c.z, .5), +r(c.yaw, .1).toFixed(1), c.v?.col ?? -1, packLook(t), [+r(c.y, .2).toFixed(1), +r(c.pitch, .1).toFixed(1), +r(c.lean, .1).toFixed(1)], c.dmg > .02 && c.v?.hurt ? c.v.scars() : ''];
      return [c.uid, c.id, t?.col ? PAINTS.findIndex(p => p[0] === t.col) : -1, t?.glow ? GLOWS.findIndex(p => p[0] === t.glow) : 0, +c.x.toFixed(2), +c.z.toFixed(2), +c.yaw.toFixed(3), c.v?.col ?? -1, packLook(t), c.dmg > .02 && c.v?.hurt ? c.v.scars() : ''];
    });
  }
  sendParked(dt) {
    this.pkT = (this.pkT || 0) - dt;
    const list = this.packParked(), sig = JSON.stringify(list);
    const changed = sig !== this.pkSig;
    if ((changed || this.pkDirty || (this.pkT <= 0 && (list.length || this.pkSig && this.pkSig !== '[]'))) && this.others.size) {
      this.pkSig = sig; this.pkDirty = 0; this.pkT = 4;
      this.tell('pk', { c: list });
    }
  }
  gotParked(id, d) {
    const o = this.others.get(id); if (!o || !Array.isArray(d.c)) return;
    const list = [];
    for (const a of d.c.slice(0, 2)) {
      if (!Array.isArray(a) || !Object.hasOwn(VEHICLES, a[1])) continue;
      list.push([clamp(Math.floor(num(a[0])), 0, 1e9), a[1], PAINTS[a[2]] ? a[2] : -1, GLOWS[a[3]] ? a[3] : 0, clamp(num(a[4]), -8000, 8000), clamp(num(a[5]), -8000, 8000), num(a[6]), COLORS[a[7]] ? a[7] : -1, typeof a[8] === 'string' && a[8].length <= 220 ? a[8] : '', typeof (Array.isArray(a[9]) ? a[10] : a[9]) === 'string' ? (Array.isArray(a[9]) ? a[10] : a[9]).slice(0, 61) : '', Array.isArray(a[9]) ? [clamp(num(a[9][0]), -8, 2), clamp(num(a[9][1]), -2, 2), clamp(num(a[9][2]), -2, 2)] : 0]);
    }
    o.pk = list; o.pkSeen = performance.now();
  }
  dropParked(id) {
    for (const [k, e] of this.pkCars) if (e.owner === id) { if (e.c.mode === 'net') { underglow(e.c.v, e.c.spec, ''); disposeParts(e.c.v); this.bin(e.c); } this.pkCars.delete(k); }
  }
  dropAllParked() {
    for (const e of this.pkCars.values()) if (e.c.mode === 'net') { underglow(e.c.v, e.c.spec, ''); disposeParts(e.c.v); this.bin(e.c); }
    this.pkCars.clear();
  }
  updateParked() {
    const G = this.G, T = G.traffic, F = G.focus, night = G.U.night.value, keep = new Set();
    for (const [id, o] of this.others) {
      if (!Array.isArray(o.pk)) continue;
      for (const [u, vid, p, g, x, z, yaw, vc, lk, dm, wet] of o.pk) {
        const k = `${id}:${u}`, d = Math.hypot(x - F.x, z - F.z), cur = this.pkCars.get(k);
        if (d > (cur ? 265 : 250)) continue;
        keep.add(k);
        const vkey = `${vid}:${p}:${g}:${vc}:${lk || ''}`;
        if (cur && (cur.c.gone || cur.c.mode !== 'net' || cur.vkey !== vkey)) {
          if (!cur.c.gone && cur.c.mode === 'net') { underglow(cur.c.v, cur.c.spec, ''); disposeParts(cur.c.v); this.bin(cur.c); }
          this.pkCars.delete(k);
        }
        let e = this.pkCars.get(k);
        if (!e) {
          const col = p >= 0 ? PAINTS[p][0] : vc >= 0 ? COLORS[vc] : undefined;
          const c = new Car(vid, x, z, yaw, 'net', G, { color: col, seed: u % 1e5 });
          c.keep = true; c.dist = d;
          if (g > 0) underglow(c.v, c.spec, GLOWS[g][0]);
          const look = unpackLook(lk); if (look) { applyParts(c.v, vid, look); c.kit = { low: lookLow(look) }; }
          T.cars.push(c);
          this.pkCars.set(k, e = { c, owner: id, u, vkey, g });
        }
        if ((e.dm || '') !== (dm || '')) { e.dm = dm; e.c.v.scar(dm); }
        if (wet && G.water) G.water.adrift(e.c, x, z, yaw, wet); else { e.c.x = x; e.c.z = z; e.c.yaw = yaw; e.c.vx = e.c.vz = 0; } e.c.dist = d;
        if (e.c.v.glow) e.c.v.glow.material.opacity = .3 + .7 * night;
        e.c.sync(0);
      }
    }
    for (const [k, e] of this.pkCars) if (!keep.has(k)) { if (e.c.mode === 'net') { underglow(e.c.v, e.c.spec, ''); disposeParts(e.c.v); this.bin(e.c); } this.pkCars.delete(k); }
  }
  // ----- the same street for everyone in the car: the driver's traffic is shown to the passengers instead of their own
  street(dt) {
    const G = this.G, P = G.player, T = G.traffic; if (P.car && (this.tfT = (this.tfT || 0) - dt) <= 0) { this.tfT = .1; const L = []; for (const [id, o] of this.others) if (o.d.o === this.me) L.push(id);
      if (L.length) { const c = []; for (const q of T.cars) if (q !== P.car && !q.gone && !q.net && q.mode !== 'net' && q.dist < 170) c.push(q); c.sort((a, b) => a.dist - b.dist); const list = c.slice(0, 18).map(q => [q.uid, q.id, q.v.col ?? -1, +q.x.toFixed(2), +q.z.toFixed(2), +q.yaw.toFixed(3), +q.vx.toFixed(1), +q.vz.toFixed(1), (q.brake ? 1 : 0) + (q.siren ? 2 : 0) + ((q.ind || 0) + 1) * 4, ...(q.dmg > .02 && q.v.hurt ? [q.v.scars()] : [])]); for (const id of L) this.tell('tf', { w: Math.round((G.now || 0) * 10) / 10, c: list }, id); } }
    if (!this.led_ || !P.ride) return; const o = this.others.get(P.rideId), now = performance.now(); if (!o || now - this.led_ > 2500) return this.unled(); const q = this.tq ||= {};
    for (const [u, n] of this.net) { if (now - n.seen > 700) { this.net.delete(u); this.bin(n.c); continue; } const c = n.c; if (!c.gone && o.at !== undefined && this.curve(n.buf, o.at, q)) { c.x = q.x; c.z = q.z; c.yaw = q.a; c.vx = q.vx; c.vz = q.vz; const v = c.speed; c.v.spin(v * dt, dt); c.sync(dt); } }
  }
  bin(c) { const T = this.G.traffic, i = T.cars.indexOf(c); if (i >= 0) T.cars.splice(i, 1); if (!c.gone) c.remove(); }
  gotStreet(d) {
    const G = this.G, T = G.traffic, now = performance.now(); if (!Array.isArray(d.c)) return; this.net ||= new Map(); if (!this.led_) { for (const c of [...T.cars]) if (['ai', 'loose', 'parked'].includes(c.mode) && !c.keep && c !== G.homeCar && c !== G.tune.last && !c.trip) this.bin(c); } this.led_ = T.led = now; let made = 0;
    for (const [u, n] of this.net) if (n.c.gone) this.net.delete(u); for (const a of d.c.slice(0, 18)) { if (!Array.isArray(a) || !Object.hasOwn(VEHICLES, a[1])) continue; const u = Math.floor(num(a[0])), [x, z, y, vx, vz] = a.slice(3, 8).map(v => clamp(num(v), -9000, 9000)), f = clamp(Math.floor(num(a[8])), 0, 15); let n = this.net.get(u);
      if (n && n.c.id !== a[1]) { this.bin(n.c); this.net.delete(u); n = null; } if (!n) { if (this.net.size >= 24 || made++ > 1) continue; const P = G.pool[a[1]] || [], i = P.findIndex(v => v.col === a[2]); if (i >= 0) P.push(...P.splice(i, 1)); const c = new Car(a[1], x, z, y, 'net', G); c.dist = 0; if (c.spec.open) c.addDriver(null, u % 1e5); T.cars.push(c); this.net.set(u, n = { c, buf: [] }); }
      n.seen = now; const dm = typeof a[9] === 'string' ? a[9] : ''; if (dm !== (n.dm || '')) { n.dm = dm; n.c.v.scar(dm); } n.c.brake = !!(f & 1); n.c.siren = !!(f & 2); n.c.ind = (f >> 2) - 1; const w = num(d.w); if (n.buf.length && w <= n.buf.at(-1).w) continue; n.buf.push({ w, i: 0, x, z, y: 0, a: y, vx: clamp(vx, -90, 90), vz: clamp(vz, -90, 90), sa: 0 }); if (n.buf.length > 8) n.buf.shift(); }
  }
  // out of the car: those cars become ordinary traffic here
  unled() { if (!this.led_) return; this.led_ = this.G.traffic.led = 0; for (const n of this.net.values()) { const c = n.c; if (c.gone) continue; if (c.siren || c.id === 'police') { this.bin(c); continue; } if (Math.abs(c.speed) < .5) c.mode = 'parked'; else { c.mode = 'loose'; c.t = 2.5; c.path = 1; } } this.net.clear(); }
  // straight to a friend: used when an invitation is accepted
  hop(id) {
    const G = this.G, P = G.player, o = this.others.get(id); if (!o || G.race.on || G.life.s.jail || G.dying || Math.hypot(o.d.x - G.pos().x, o.d.z - G.pos().z) < 60 && !G.inside) return; if (G.uber.on) G.uber.cancel?.(); if (P.ride) this.getOff();
    G.lifeui.fade(() => { if (G.life.s.jail || G.dying || G.race.on) return; const to = (this.others.get(id) || o).d; if (G.inside) G.leaveNow(true); for (let i = 0; i < 24 && G.city.update(to.x, to.z, 2) > 20; i++); G.props.update(to.x, to.z, 0); const c = P.car, D = G.dials, bx = to.x - Math.sin(to.a) * 12, bz = to.z - Math.cos(to.a) * 12, p = (c ? D.lane(bx, bz, c.spec, 60) || D.ground(bx, bz, c.spec.length / 2) : D.ground(to.x, to.z, .5, 1.5)) || { x: to.x, z: to.z }; if (c) { c.x = p.x; c.z = p.z; c.vx = c.vz = c.yr = 0; c.yaw = p.yaw ?? to.a; } P.x = p.x; P.z = p.z; P.y = 0; P.vx = P.vz = P.vy = 0; G.routeT = 0; G.cy = to.a; for (let i = 0; i < 16 && G.city.update(P.x, P.z, 2) > 20; i++); this.send(); });
  }
  meet() { this.tell('meet'); this.G.hud.note(X('બધાને બોલાવ્યા', 'Everyone has been asked to come over'), 'ok'); }
  grid(c, ids, ai = 0, seed = 1, slot = ids.indexOf(this.me)) { const G = this.G, me = ids.indexOf(this.me); if (me >= 0 && !G.race.start(c, ids.filter(q => q !== this.me), slot, c === 'gp', { ai, seed, lead: ids[0] })) this.tell('fin', { v: 9e6 }); }
  allowRace(c, by) { const now = performance.now(); for (const [k, v] of this.raceOk) if (now - v.at > 60000) this.raceOk.delete(k); this.raceOk.set(c, { by, at: now }); }
  // ----- shared clock, weather and season: whoever opened the room decides
  world() { const G = this.G; if (this.srv || this.pick) { const s = SEASONS[this.pick] ? this.pick : this.srv ? seasonOf(this.today) : seasonOf(G.life.s.d); if (this.season !== s) { this.season = s; G.seasons(); } } this.cast({ k: 't', h: +G.sky.time.toFixed(3), w: G.sky.kind, s: G.sky.season, p: this.pick || 0, n: this.wxN || 0, g: +(G.time + (G.sigT || 0)).toFixed(2) }); }
  // anyone may change the season, the weather or the hour for the whole room, and a server remembers the season.
  // soft: somebody's own setting, used only while nobody has picked a season here
  wish(o) { if (!o.soft) { this.wishT = performance.now() + 2500; if (this.srv) this.G.cloud.now({ w: o.w, s: o.s, h: o.h }); } if (!this.on) return; if (this.hosting) this.wish_(o); else this.tell('wx', o, 'host'); }
  wish_(o) { const G = this.G; if ((o.s === 'auto' || Object.hasOwn(SEASONS, o.s)) && !(o.soft && this.pick)) this.pick = o.s; if (Object.hasOwn(WEATHER, o.w)) G.sky.set(o.w, true); const h = num(o.h, -1); if (h >= 0 && h < 24) { G.sky.time = h; G.life.last = h; } this.wxN = (this.wxN || 0) + 1; this.world(); }
  // the same choices as the server has them, for when the word did not come from a friend's browser. Each choice counts once.
  rule(R, t, mine) {
    const G = this.G, L = this.ruled ||= {}, o = {}; if (!R || typeof R !== 'object') return; for (const k of ['w', 's', 'h']) { const q = R[k]; if (!q || !Number.isFinite(q.n) || q.n <= (L[k] || 0)) continue; L[k] = q.n; if (!mine && t - q.n < 9e4) o[k] = q.v; }
    if (o.h !== undefined) { const h = num(o.h, -1) + (t - R.h.n) / 6e4, e = Math.abs(h - G.sky.time); if (h < 0 || h >= 24 || Math.min(e, 24 - e) < .2) delete o.h; else o.h = h; } if (o.w === G.sky.kind) delete o.w; if (o.s === (this.pick || this.season)) delete o.s; if (!Object.keys(o).length) return; if (this.hosting) return this.wish_(o);
    if (Object.hasOwn(WEATHER, o.w)) { const storm = G.cloud.trouble.storm; storm ? storm.was = o.w : G.sky.set(o.w, true); } if (o.s === 'auto' || Object.hasOwn(SEASONS, o.s)) { this.pick = o.s; this.season = SEASONS[o.s] ? o.s : seasonOf(this.today); G.seasons(); } if (o.h !== undefined) { G.sky.time = o.h; G.life.last = o.h; }
  }
  // n goes up when somebody chose the weather: then it changes at once here too, instead of drifting over
  sync(d) { const G = this.G, h = num(d.h, -1), n = num(d.n), chosen = this.led && n !== this.heardN, first = !this.led || chosen; if (h < 0 || h >= 24) return; G.sky.led = performance.now(); if (!chosen && this.led && performance.now() < (this.wishT || 0)) return; this.led = 1; this.heardN = n; if (chosen) this.wishT = 0; if (Number.isFinite(d.g) && Math.abs(d.g - G.time - (G.sigT || 0)) > .4) G.sigT = d.g - G.time; if (d.p !== undefined) this.pick = d.p === 'auto' || Object.hasOwn(SEASONS, d.p) ? d.p : ''; if (Object.hasOwn(SEASONS, d.s) && this.season !== d.s) { this.season = d.s; G.seasons(); } const storm = G.cloud.trouble.storm; if (storm) { if (Object.hasOwn(WEATHER, d.w)) storm.was = d.w; } else if (Object.hasOwn(WEATHER, d.w) && (first || G.sky.kind !== d.w)) G.sky.set(d.w, !!first); const e = Math.abs(h - G.sky.time); if (Math.min(e, 24 - e) > .08) { G.sky.time = h; G.life.last = h; } }
  // ----- messages between players: to one person, or to everyone
  tell(t, o = {}, to) { if (!this.on) return; const d = { ...o, k: 'm', t, to, id: this.me }; if (!this.hosting) { if (this.up?.open) this.up.send(d); } else if (to) { const c = this.conns.get(to); if (c?.open) c.send(d); } else this.cast(d); }
  route(id, d) { d = { ...d, id }; const to = d.to && String(d.to); if (!to || to === 'host') this.got(id, d); if (!to) this.cast(d, id); else if (to !== 'host') { const c = this.conns.get(to); if (c?.open) c.send(d); } }
  busy() { const G = this.G; return G.life.s.jail || G.dying || G.race.on || G.inside?.job || G.demo; }
  ask(o, title, yes, no, sub = '') { const G = this.G; if (this.busy()) return no(); G.inv.ask({ icon: o.icon || 'mission', key: o.key, title, sub, yes: X('હા, ચાલ!', "I'm in!"), on: v => { if (v && this.busy()) { G.hud.note(X('હમણાં નહીં જવાય', 'Not right now'), 'warn'); return no(); } v ? yes() : no(); } }); }
  got(id, d) {
    if (d.t === 'char' && id === 'host' && !this.hosting && WHO[d.c]) { const G = this.G, w = who(d.c), was = who(G.set.char || 0); if ((G.set.char || 0) !== d.c) { G.setChar(d.c); G.hud.note(X(`${was[1]} કોઈએ લઈ લીધું છે. તું હવે ${w[1]}.`, `${was[2]} is taken in this room. You are ${w[2]} now.`), 'warn'); G.lobby.refresh(); this.send(); } return; }
    const o = this.others.get(id), G = this.G, n = o?.d.n; if (!o) return; const C = G.race.course(d.c, d.trk), i = Math.floor(num(d.i, -1)), M = MISSIONS[i], cur = G.missions.cur;
    if (d.t === 'ft' || d.t === 'fh') return G.fight.got(id, d); if (d.t === 'fr') return G.fight.seen(id, d);
    if (d.t === 'chat') return G.chat.heard(id, o, d.m); if (d.t === 'mus' || d.t === 'musq') return this.jam?.got(id, d); if (d.t === 'box') return void G.cloud.box(); if (/^(dm|dma|dmt|ring|rok|rend)$/.test(d.t) || d.t === 'rnc') return G.calls.got(id, d); if (d.t === 'wx') return void (this.hosting && this.wish_(d));
    if (d.t === 'tf') return void (G.player.ride && id === G.player.rideId && this.gotStreet(d)); if (d.t === 'pk') return this.gotParked(id, d); if (d.t === 'rai') return G.race.gotAi(id, d); if (/^(meet|chase|ev|evy)$/.test(d.t)) return G.inv.got(id, o, d); if (d.t === 'evn') return G.hud.note(X('બીજું કોઈ આવ્યું નહીં. રેસ ફરી થશે.', 'Nobody else signed up. There will be another one.'), 'warn');
    if (d.t === 'bump') return this.bumped(this.others.get(id), d);
    if (d.t === 'pin') { if (this.jam?.mates().includes(id)) { const W = G.waypoint = G.edge.clamp({ x: clamp(num(d.x), -8000, 8000), z: clamp(num(d.z), -8000, 8000) }), sig = `${Math.round(W.x)},${Math.round(W.z)}`; G.routeT = 0; if (sig !== this.pinS) G.hud.note(X(`${n}એ ગાડી માટે ઠેકાણું મૂક્યું`, `${n} set the way for this car`), 'msg'); this.pinS = sig; } return; }
    if (d.t === 'jn') { if (this.busy()) return this.tell('jnn', {}, id); return G.inv.ask({ icon: 'meet', key: 'meet:join' + id, ttl: 25, title: X(`${n} તારી પાસે આવવા માગે છે`, `${n} wants to join you`), sub: X('ગાડીમાં જગ્યા હોય તો સીધા અંદર', 'Straight into your car if a seat is free'), yes: X('આવી જા!', 'Come over!'), on: v => this.tell(v ? 'jny' : 'jnn', {}, id) }); }
    if (d.t === 'jny' || d.t === 'jnn') { const q = this.asks; if (q?.id !== id || performance.now() - q.t > 45000) return; this.asks = null; if (d.t === 'jnn' || this.busy()) return G.hud.note(X(`${n} પાસે હમણાં નહીં જવાય`, `You cannot join ${n} right now`), 'warn'); if (!G.player.car) this.aboard = { id, until: performance.now() + 9000 }; return this.hop(id); }
    if (d.t === 'rinv' && C) this.askedToRace(id, n, C, Math.floor(num(d.k)));
    else if (d.t === 'rgot') this.lobby?.got.add(id);
    else if (d.t === 'rgok') this.sentGo?.ok.add(id);
    // the caller has stopped waiting (rok and rend belong to the phone calls): a card still on the screen would lead nowhere
    else if (d.t === 'rgone') { G.inv.drop('race:' + id, true); if (this.raceSaid?.by === id && this.raceSaid.v) G.hud.note(X('રેસ શરૂ થઈ ગઈ, આ વખતે રહી ગયું', 'That race has already started'), 'warn'); this.raceSaid = null; }
    else if (d.t === 'radd') { const R = G.race.on, q = String(d.p).slice(0, 60); if (R?.mates && R.lead === id && this.others.has(q) && !R.mates.includes(q)) { const f = this.others.get(q); f.fin = 0; R.mates.push(q); } }
    else if (d.t === 'ryes' && !this.lobby) this.lateRacer(id);
    else if ((d.t === 'ryes' || d.t === 'rno') && this.lobby) { const L = this.lobby; if (!L.wait.delete(id)) return; if (d.t === 'ryes') { L.in.add(id); G.hud.note(X(`${n} તૈયાર`, `${n} is in`), 'ok'); } else if (d.b) G.hud.note(X(`${n} હમણાં બીજા કામમાં છે`, `${n} is busy right now`), 'warn'); else G.hud.note(X(`${n}એ ના પાડી`, `${n} said no`), 'warn'); if (!L.wait.size) this.flag(); }
    else if (d.t === 'rgo' && G.race.on?.mates && G.race.on.lead === id && G.race.on.aiSeed === Math.floor(num(d.seed))) this.tell('rgok', {}, id); // sent again because our answer had not arrived yet
    else if (d.t === 'rgo' && C && Array.isArray(d.ids)) { const ok = this.raceOk.get(C.id); if (!ok || performance.now() - ok.at > 60000 || (ok.by && ok.by !== id)) return; this.raceOk.delete(C.id); const ids = [...new Set(d.ids.slice(0, 8).map(String))], me = ids.indexOf(this.me); this.raceSaid = null; this.tell('rgok', {}, id); if (me >= 0) this.grid(C.id, ids, clamp(Math.floor(num(d.ai)), 0, 6), clamp(Math.floor(num(d.seed, 1)), 1, 1e6), d.sl == null ? me : clamp(Math.floor(num(d.sl)), 0, 7)); }
    else if (d.t === 'start' && (id === 'host' || this.srv)) { const ids = ['host', ...this.others.keys()].filter((q, i, a) => a.indexOf(q) === i && q !== this.me), m = ['free', 'loud', 'quiet', 'race'].includes(d.m) ? d.m : 'free', h = num(d.h, -1); if (h >= 0 && h < 24) { G.sky.time = h; G.life.last = h; } if (m === 'race') this.allowRace(COURSES[0].id, id); G.lobby.begin(m, { x: clamp(num(d.x), -8000, 8000), z: clamp(num(d.z), -8000, 8000) }, 1 + [this.me, ...ids].sort().indexOf(this.me)); }
    else if (d.t === 'crew' && G.life.s.heist) this.crew.add(id);
    else if (d.t === 'hst') this.gotHeist(id, { t: d.h, m: d.m, p: d.p });
    else if (d.t === 'mate' && this.crew.has(id) && this.others.has(String(d.p))) { this.crew.add(String(d.p)); G.phone.refresh(); }
    else if (d.t === 'rcancel') G.hud.note(X('રેસ રદ થઈ', 'The race was called off'), 'warn');
    else if (d.t === 'vin' && this.crew.has(id)) { if (G.crimes.opened({ by: String(d.by || id).slice(0, 60), seed: Math.floor(num(d.seed)), n: clamp(Math.floor(num(d.n)), 1, 24), q: !!d.q, left: clamp(num(d.left), 5, 90), got: (Array.isArray(d.got) ? d.got : []).slice(0, 24).map(i => Math.floor(num(i, -1))) })) G.hud.note(X(`${n}એ વૉલ્ટ ખોલ્યો!`, `${n} opened the vault!`), 'ok'); }
    else if (d.t === 'bag' && this.crew.has(id)) G.crimes.bagged(Math.floor(num(d.i, -1)), num(d.s, -1));
    else if (d.t === 'fin') { if (G.race.on?.mates && !G.race.on.mates.includes(id)) return; const v = clamp(num(d.v, 9e6), 1, 9e6); if (v >= 9e6 && o.fin > 0 && o.fin < 9e6) return; o.fin = v; if (G.race.on?.mates?.includes(id) && o.fin < 9e6) G.hud.note(X(`${n} પહોંચી ગયા!`, `${n} finished!`), 'msg'); }
    else if (d.t === 'cash') { const now = performance.now(); o.ct_ = (o.ct_ || []).filter(q => now - q < 10000); if (o.ct_.length >= 5) return; const v = Math.floor(clamp(num(d.v), 0, 2000)); if (v) { o.ct_.push(now); G.life.earn(v, X(`${n} તરફથી`, `From ${n}`)); G.hud.note(X(`${n}એ ${money(v)} મોકલ્યા`, `${n} sent you ${money(v)}`), 'ok'); } }
    else if (d.t === 'way') { G.waypoint = G.edge.clamp({ x: clamp(num(d.x), -8000, 8000), z: clamp(num(d.z), -8000, 8000) }); G.routeT = 0; G.hud.note(X(`${n}એ ઠેકાણું મોકલ્યું. નકશા પર છે.`, `${n} sent a place. It is on your map.`), 'msg'); }
    else if (d.t === 'job' && M) { if (cur) return this.tell('jno', {}, id); this.ask({ icon: 'mission', key: 'job:' + id }, X(`${n} મિશનમાં બોલાવે છે`, `${n} needs you on a mission`), () => { if (G.missions.cur) return this.tell('jno', {}, id); if (G.inside) G.leave(true); this.team.clear(); this.team.add(id); this.tell('jyes', {}, id); this.hop(id); this.quiet = 1; G.missions.join(M, clamp(Math.floor(num(d.n)), 0, M.steps.length - 1)); this.quiet = 0; }, () => this.tell('jno', {}, id), M); }
    else if (d.t === 'jyes') { if (cur && !cur.m.job) { this.team.add(id); G.hud.note(X(`${n} મિશનમાં જોડાયા`, `${n} joined the mission`), 'ok'); this.tell('step', { i: MISSIONS.indexOf(cur.m), n: cur.i }, id); } }
    else if (d.t === 'jno') G.hud.note(X(`${n}થી હમણાં નહીં અવાય`, `${n} cannot come right now`), 'warn');
    else if (d.t === 'step' && this.team.has(id) && cur && cur.m === M && num(d.n) > cur.i && !G.talk) { cur.i = Math.min(M.steps.length, Math.floor(num(d.n))) - 1; this.quiet = 1; G.missions.step(); this.quiet = 0; }
  }
  // whoever finishes a step first moves the whole team on
  stepped(c) { const i = MISSIONS.indexOf(c.m); if (i < 0) { this.team.clear(); return; } if (!this.quiet) for (const id of this.team) this.tell('step', { i, n: c.i }, id); if (c.i >= c.m.steps.length) this.team.clear(); }
  callJob() { const G = this.G, c = G.missions.cur; if (!c) return; this.tell('job', { i: MISSIONS.indexOf(c.m), n: c.i }); G.hud.note(X('આમંત્રણ મોકલ્યું', 'Invitation sent'), 'ok'); G.phone.close(); }
  // Everyone in the room gets the card, and it is sent again to whoever has not shown it yet, so nobody is left out.
  callRace(c, ai) {
    if (!this.others.size) return; const G = this.G; if (this.lobby) this.closeLobby(); const seed = 1 + Math.floor(Math.random() * 999999), trk = G.race.pack(c), L = this.lobby = { c, ai: G.race.aiCount(this.others.size + 1, ai), seed, wait: new Set(this.others.keys()), in: new Set(), got: new Set(), t: setTimeout(() => this.flag(), 32000) };
    const ring = () => { if (this.lobby !== L) return; for (const id of L.wait) if (!L.got.has(id)) this.tell('rinv', { c, trk, k: seed }, id); L.r = setTimeout(ring, 2200); }; ring();
    G.hud.note(X(`${L.wait.size} મિત્રને આમંત્રણ મોકલ્યું. જવાબની રાહ…`, `Invitation sent to ${L.wait.size} ${L.wait.size === 1 ? 'friend' : 'friends'}. Waiting for answers…`), 'ok');
  }
  closeLobby() { const L = this.lobby; if (!L) return; clearTimeout(L.t); clearTimeout(L.r); this.lobby = null; for (const id of L.wait) this.tell('rgone', {}, id); return L; }
  flag() {
    const G = this.G, L = this.closeLobby(); if (!L) return; const ids = [...L.in].filter(id => this.others.has(id)); if (!ids.length) return G.hud.note(X('કોઈ આવ્યું નહીં. હરીફો સાથે રમી લે.', 'Nobody could make it. Try the rivals instead.'), 'warn');
    const ai = G.race.aiCount(ids.length + 1, L.ai); if (!G.race.start(L.c, ids, 0, L.c === 'gp', { ai, seed: L.seed, lead: this.me })) { for (const id of ids) this.tell('rcancel', {}, id); return; }
    this.sendGo(L.c, [this.me, ...ids], ai, L.seed);
  }
  // the word to start goes to each racer until that racer has answered
  sendGo(c, ids, ai, seed, late = {}, ok = new Set()) { const S = this.sentGo = { c, ids, ai, seed, late, ok, n: 0 }, trk = this.G.race.pack(c), go = () => { if (this.sentGo !== S || !this.on) return; let left = 0; for (const id of S.ids) if (id !== this.me && !S.ok.has(id) && this.others.has(id)) { left++; this.tell('rgo', { c, ids: S.ids, ai, seed, trk, sl: S.late[id] }, id); } if (left && ++S.n < 7) setTimeout(go, 800); }; go(); }
  // said yes just after the flag: still let in during the first seconds, else told so
  lateRacer(id) {
    const R = this.G.race.on, S = this.sentGo; if (S?.ids.includes(id)) return; if (!S || !R?.mates || !R.isLead || R.aiSeed !== S.seed || R.t > 6 || S.ids.length + S.ai > 7) return this.tell('rgone', {}, id);
    const o = this.others.get(id); if (!o) return; for (const q of S.ids) if (q !== this.me) this.tell('radd', { p: id }, q); o.fin = 0; R.mates.push(id); this.sendGo(S.c, [...S.ids, id], S.ai, S.seed, { ...S.late, [id]: S.ids.length + S.ai }, S.ok);
  }
  // k: which call this is. The same call can arrive more than once; a new one replaces an old card.
  askedToRace(id, n, C, k) {
    const G = this.G, key = 'race:' + id, was = this.raceSaid, I = G.inv, away = () => G.life.s.jail || G.dying || G.race.on || G.demo; this.tell('rgot', {}, id);
    if (k && was?.by === id && was.k === k) return this.tell(was.v ? 'ryes' : 'rno', {}, id); if (away()) return this.tell('rno', { b: 1 }, id);
    if (I.cur?.o.key === key && I.cur.o.k === k || I.q.some(q => q.key === key && q.k === k)) return; I.drop(key, true);
    I.ask({ icon: 'race', key, k, first: 1, ttl: 27, title: X(`${n}: રેસ થઈ જાય?`, `${n} wants to race`), sub: C, yes: X('હા, ચાલ!', "I'm in!"), on: v => { if (v && away()) { G.hud.note(X('હમણાં નહીં જવાય', 'Not right now'), 'warn'); v = 0; } this.raceSaid = { by: id, k, v }; if (!v) return this.tell('rno', {}, id); this.allowRace(C.id, id); this.tell('ryes', {}, id); G.hud.note(X('બધા તૈયાર થાય એટલે રેસ શરૂ', 'Starting when everyone is ready'), 'ok'); } });
  }
}
