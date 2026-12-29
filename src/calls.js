// The phone with real people in it. While you are in a room or on a server, contacts, messages and calls are the other
// players: texts go straight to them (or wait on the server until they are back), and a call is a real voice call between
// the two browsers. On FaceTime you see each other's character; no camera is ever used.
import { X } from './talk.js';
import { esc } from './hud.js';
import { SYS } from './phone.js';
import { WHO, who } from './lobby.js';
import { keyName } from './keys.js';
import { Face } from './face.js';
const clean = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const QK = [X('ક્યાં છે?', 'Where are you?'), X('મને લેવા આવ', 'Come pick me up'), X('આવું છું!', 'On my way!'), X('ચા પીવા આવ', 'Come for chai')];
const COL = ['#f08a24', '#2f9e6e', '#d8405c', '#5a6fe0', '#8a5cf6', '#0f9bb0', '#c2710c', '#be3f8c'], num = (v, d = 0) => Number.isFinite(v) ? v : d, tm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export class Calls {
  constructor(G) { this.G = G; this.c = null; this.typed = {}; }
  // with other people the phone is about them; alone it is the story's own cast
  get real() { const M = this.G.multi; return !!(M && (M.on || M.srv || this.G.cloud?.slot?.srv)); }
  // in the solo game the phone says so, with the way to the others
  alone() { const S = this.G.cloud.servers || []; return `<p class="mut">${this.b(X('તું અત્યારે એકલો રમે છે. નીચે વાર્તાનાં પાત્રો છે. મિત્રો સાથે રમવા સર્વરમાં જા.', 'You are in your solo game, so these are story characters. Join a server to play with real people.'))}</p>${S.slice(0, 3).map(q => `<button class="cta" data-a="sjoin:${q.id}">${this.b(X('સર્વર', 'Join'))} ${esc(q.name)}</button>`).join('') || `<button class="cta" data-a="sjoin">${this.b(X('મિત્રો સાથે રમો', 'Play with friends'))}</button>`}`; }
  get list() { // only people who are playing right now, each of them once
    const G = this.G, M = G.multi, L = new Map(), mine = new Set([M.sid, G.cloud.me?.n]), names = new Set([G.myName('en').slice(0, 14).toLowerCase()]), col = n => COL[Math.abs(Math.floor(n)) % COL.length], P = this.book;
    for (const [key, o] of M.others) { const id = 'p' + o.d.id; if (mine.has(o.d.id)) continue; P[id] = o.d.n; names.add(o.d.n.toLowerCase()); L.set(id, { id, n: o.d.id, gu: o.d.n, en: o.d.n, c: col(o.d.id), key, o, on: 1, x: o.x, z: o.z }); }
    if (M.srv) for (const q of G.cloud.who || []) { const id = 'p' + q.n, k = String(q.nick || '').toLowerCase(); if (!q.on || !k || mine.has(q.n) || L.has(id) || names.has(k)) continue; names.add(k); P[id] = q.nick; L.set(id, { id, n: q.n, gu: q.nick, en: q.nick, c: col(q.n), t: q.t, on: 1 }); }
    return [...L.values()].sort((a, b) => !!b.key - !!a.key || num(b.t) - num(a.t));
  }
  get book() { return this.G.life.s.book ||= {}; }
  by(id) { if (!/^p\d+$/.test(id || '')) return null; return this.list.find(p => p.id === id) || (this.book[id] ? { id, n: +id.slice(1), gu: this.book[id], en: this.book[id], c: COL[+id.slice(1) % COL.length] } : null); }
  from(key) { const o = this.G.multi.others.get(key); return o ? this.by('p' + o.d.id) : null; }
  doing(p) { const o = p.o; return !o ? p.on ? X('રમે છે', 'Playing now') : X('હમણાં ઑફલાઇન', 'Offline right now') : this.typed[p.id] > performance.now() ? X('લખે છે…', 'typing…') : o.d.i ? X('અંદર છે', 'Indoors') : o.d.v ? X('ગાડી ચલાવે છે', 'Driving') : o.d.o ? X('કોઈની ગાડીમાં', 'Riding along') : X('પગે ફરે છે', 'On foot'); }
  // a green Online or a grey Offline next to the name
  tag(p) { return `<i class="onl${p.on ? '' : ' off'}">${this.b(p.on ? X('ઑનલાઇન', 'Online') : X('ઑફલાઇન', 'Offline'))}</i>`; }
  // ----- messages
  thread(id) { return this.G.life.s.chat[id] ||= []; }
  when(m) { const d = new Date(m.at || Date.now()), t = d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? t : d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) + ' ' + t; }
  put(id, m) { const T = this.thread(id); T.push(m); if (T.length > 60) T.shift(); this.G.persist(); this.show(id); return m; }
  show(id) { const ph = this.G.phone; if (!ph.el?.isConnected) return; if (ph.app === 'msgs' && (ph.arg === id || !ph.arg) && !ph.call) { const on = document.activeElement?.closest?.('.wa .mine'); ph.render(); if (on) { const q = ph.el.querySelector('.wa .mine input'); q?.focus(); q?.setSelectionRange(999, 999); } } else ph.refresh(); }
  async text(id, t) {
    const G = this.G, p = this.by(id); t = clean(t, 300); if (!p || !t) return; const now = performance.now(); if (now - (this.lastT || -1e9) < 300) return; this.lastT = now; const k = Math.random().toString(36).slice(2, 10), m = this.put(id, { m: 1, t: X(t, t), at: Date.now(), k, ok: 0 });
    if (p.key) { G.multi.tell('dm', { m: t, q: k }, p.key); await new Promise(r => setTimeout(r, 6000)); if (m.ok) return; }
    // not here, or no answer: the server keeps it for them
    if (!G.multi.srv) { m.ok = -1; return this.show(id); } const r = await G.cloud.call('text', { srv: G.multi.srv.id, to: p.n, m: t, k, by: G.myName().slice(0, 14) }); m.ok = r.error ? -1 : 1; if (r.error) G.hud.note(X('મેસેજ ગયો નહીં', 'That message was not sent'), 'bad'); G.persist(); this.show(id);
  }
  writing(id) { const p = this.by(id), now = performance.now(); if (!p?.key || now - (this.wT || -1e9) < 1800) return; this.wT = now; this.G.multi.tell('dmt', {}, p.key); }
  land(id, n, t, k, at) {
    const G = this.G, T = this.thread(id), ph = G.phone; t = clean(t, 300); if (!t || k && T.some(m => m.k === k)) return; if (n) this.book[id] = clean(n, 14); const open = ph.el?.isConnected && ph.app === 'msgs' && ph.arg === id; this.typed[id] = 0;
    this.put(id, { m: 0, t: X(t, t), at, k, u: open ? 0 : 1 }); G.sfx(open ? 'bell' : 'phone'); if (!open) G.hud.note(X(`${this.book[id]}: ${t}`, `${this.book[id]}: ${t}`), 'msg');
  }
  // a message that waited on the server
  stored(m, age) { const n = Math.floor(num(m.n)); if (n > 0) this.land('p' + n, String(m.by || '?'), m.m, String(m.k || '').slice(0, 12), Date.now() - num(age) * 1000); }
  got(key, d) {
    const p = this.from(key), G = this.G, now = performance.now(); if (!p) return; const o = p.o;
    if (d.t === 'dm') { o.mt = (o.mt || []).filter(q => now - q < 6000); if (o.mt.length > 7) return; o.mt.push(now); const k = String(d.q || '').slice(0, 12); this.land(p.id, p.en, d.m, k, Date.now()); G.multi.tell('dma', { q: k }, key); }
    else if (d.t === 'dma') { const m = this.thread(p.id).find(q => q.m && q.k === d.q); if (m) { m.ok = 1; this.show(p.id); } }
    else if (d.t === 'dmt') { this.typed[p.id] = now + 2600; if (G.phone.app === 'msgs' && G.phone.arg === p.id) { this.show(p.id); clearTimeout(this.tyT); this.tyT = setTimeout(() => this.show(p.id), 2700); } }
    else if (d.t === 'ring') d.b && !this.c && !G.phone.bell ? this.rejoined(p) : this.ringing(p, !!d.v);
    else if (this.c?.p.key === key) { if (d.t === 'rok' && this.c.st === 'out') this.join(); if (d.t === 'rnc' && this.c.st === 'out') this.end(d.b ? X('લાઇન વ્યસ્ત છે', 'Line busy') : X('ફોન કાપી નાખ્યો', 'Call declined'), 1); if (d.t === 'rend') this.end(X('ફોન પૂરો', 'Call ended'), 1); }
    else if (d.t === 'rend' && G.phone.bell?.real?.key === key) this.unring(true);
  }
  // ----- calls
  async mic() { try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch { /* older phones */ } try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch { this.G.hud.note(X('માઇક બંધ છે. તું સાંભળી શકીશ, બોલી નહીં શકે. બ્રાઉઝરમાં માઇકની છૂટ આપ.', 'The microphone is off, so you can listen but not speak. Allow it in your browser.'), 'warn'); return null; } }
  // a call always needs a sound track: a silent one when there is no microphone
  hush() { this.G.audio.unlock(); return this.G.audio.ctx.createMediaStreamDestination().stream; }
  dial(id, video) {
    const G = this.G, p = this.by(id); if (!p || this.c || G.phone.bell) return; if (!p.key) { G.hud.note(X(`${p.gu} હમણાં ઑફલાઇન છે. મેસેજ મૂકી દે.`, `${p.en} is offline. Leave a message.`), 'warn'); G.phone.app = 'msgs'; G.phone.arg = id; G.phone.render(); return; }
    const c = this.c = { p, video, st: 'out', t: 0 }; this.card(); G.phone.close(); this.open(c); // it rings while the microphone opens
    G.multi.tell('ring', { v: video ? 1 : 0 }, p.key); c.tone = setInterval(() => { G.sfx('phone'); c.st === 'out' && G.multi.tell('ring', { v: video ? 1 : 0 }, p.key); }, 2600); G.sfx('phone'); c.out = setTimeout(() => this.c === c && c.st !== 'on' && this.end(X('કોઈએ ઉપાડ્યો નહીં', 'No answer')), 28000);
  }
  // their side said yes: connect the voices
  async join() { const c = this.c, M = this.G.multi; c.st = 'link'; clearInterval(c.tone); this.draw(); await this.open(c); if (this.c !== c) return; const to = c.p.key === 'host' ? M.up?.peer : c.p.key, m = to && M.p?.call(to, c.me); if (!m) return this.end(X('જોડાયું નહીં', 'Could not connect')); this.wire(m); }
  media(m) { const c = this.c, M = this.G.multi, key = m.peer === M.up?.peer && !M.hosting ? 'host' : m.peer; if (!c || c.st !== 'link' || c.p.key !== key || c.m) return m.close(); m.answer(c.me); this.wire(m); }
  wire(m) {
    const c = this.c, G = this.G; c.m = m; m.on('stream', s => { if (this.c !== c || c.st === 'on') return; c.st = 'on'; c.t = c.t0 || 0; clearTimeout(c.out); clearInterval(c.tone); const a = c.a = new Audio(); a.srcObject = s; a.autoplay = true; a.playsInline = true; this.level(); a.play().catch(() => addEventListener('pointerdown', () => a.play().catch(() => {}), { once: true })); try { const x = G.audio.ctx, n = c.an = x.createAnalyser(); n.fftSize = 512; x.createMediaStreamSource(s).connect(n); c.buf = new Float32Array(512); } catch { /* only the moving mouth is lost */ } G.sfx('bell'); this.draw(); });
    m.on('close', () => this.c === c && this.end(X('ફોન પૂરો', 'Call ended'), 1)); m.on('error', () => this.c === c && this.end(X('લાઇન કપાઈ ગઈ', 'The line dropped')));
  }
  // The host left and the room opens again under a new one, which cuts every line: who was talking is kept, and once both are
  // back the one with the lower lasting id calls and the other picks up without being asked.
  hold() { const c = this.c, pid = c?.p.o?.d.id; if (c?.st !== 'on' || !pid) return; this.was = { pid, video: c.video, t: c.t, at: performance.now() }; this.end(X('લાઇન કપાઈ ગઈ', 'The line dropped'), 1); }
  kept(pid) { const w = this.was; if (!w || w.pid !== pid) return null; this.was = null; return performance.now() - w.at < 45000 && !this.c && !this.G.phone.bell && !this.G.dying && !this.G.life.s.jail ? w : null; }
  back(key, o) {
    const M = this.G.multi; if (!this.was || !(M.sid < o.d.id)) return; const w = this.kept(o.d.id), p = w && this.from(key); if (!p) return; const c = this.c = { p, video: w.video, st: 'out', t: 0, t0: w.t }, ring = () => c.st === 'out' && M.tell('ring', { v: w.video ? 1 : 0, b: 1 }, key);
    this.card(); this.open(c); ring(); c.tone = setInterval(ring, 2000); c.out = setTimeout(() => this.c === c && c.st !== 'on' && this.end(X('જોડાયું નહીં', 'Could not connect')), 15000);
  }
  rejoined(p) { const w = this.kept(p.o.d.id); if (!w) return this.G.multi.tell('rend', {}, p.key); const c = this.c = { p, video: w.video, st: 'mic', t: 0, t0: w.t }; this.card(); this.open(c); this.say_(c); }
  level() { const c = this.c, S = this.G.set; if (c?.a) c.a.volume = Math.min(1, Math.max(0, (S.vol ?? 1) * (S.vox ?? 1))); }
  ringing(p, video) {
    const G = this.G, ph = G.phone, c = this.c; if (ph.bell?.real?.key === p.key) return; if (c?.p.key === p.key) { // a repeat, or both of you rang at once
      if (c.st === 'link' && c.said) G.multi.tell('rok', {}, p.key); else if (c.st === 'out' && String(G.multi.me) < String(p.key)) this.say_(c); return; }
    if (c || ph.bell || ph.call || G.life.s.jail || G.demo || G.dying) return G.multi.tell('rnc', { b: 1 }, p.key); const d = document.createElement('div'); d.id = 'ring';
    d.innerHTML = `${ph.av(p, 46)}<span><b>${esc(p.en)}</b><small>${video ? 'FaceTime' : ph.b(X('ફોન આવે છે', 'is calling you'))}</small></span><button class="no" aria-label="${this.G.phone.b(X('નકારો', 'Decline'))}">${SYS.phone}<kbd>${esc(keyName('KeyN'))}</kbd></button><button class="yes" aria-label="${this.G.phone.b(X('ઉપાડો', 'Answer'))}">${video ? SYS.video : SYS.phone}<kbd>${esc(keyName('KeyY'))}</kbd></button>`; document.body.append(d); let n = 0; const t = setInterval(() => { G.sfx('phone'); if (++n > 10) this.unring(true); }, 2400); G.sfx('phone');
    ph.bell = { real: p, video, d, tm: t }; d.querySelector('.yes').onclick = () => ph.answer(true); d.querySelector('.no').onclick = () => ph.answer(false);
  }
  unring(missed) { const G = this.G, b = G.phone.bell; if (!b?.real) return; G.phone.bell = null; clearInterval(b.tm); b.d.remove(); if (missed) { G.life.s.missed = (G.life.s.missed || 0) + 1; this.put(b.real.id, { m: 0, t: X('📞 મિસ્ડ કૉલ', '📞 Missed call'), at: Date.now(), u: 1 }); G.hud.note(X(`${b.real.gu}નો મિસ્ડ કૉલ`, `Missed call from ${b.real.en}`), 'msg'); } }
  answer(yes) {
    const G = this.G, b = G.phone.bell, p = b.real; this.unring(); if (!yes) return G.multi.tell('rnc', {}, p.key); const c = this.c = { p, video: b.video, st: 'mic', t: 0 }; this.card(); this.open(c); this.say_(c);
  }
  open(c) { return c.mic ||= this.mic().then(s => { if (this.c !== c) return this.drop(s); c.me = s || this.hush(); c.mute = c.deaf = !s; this.draw(); }); }
  // yes, talk to me
  async say_(c) { clearInterval(c.tone); if (c.st === 'out') c.st = 'mic'; await this.open(c); if (this.c !== c || c.st === 'link') return; c.st = 'link'; c.said = 1; clearInterval(c.tone); clearTimeout(c.out); this.draw(); this.G.multi.tell('rok', {}, c.p.key); c.out = setTimeout(() => this.c === c && c.st !== 'on' && this.end(X('જોડાયું નહીં', 'Could not connect')), 15000); }
  drop(s) { for (const t of s?.getTracks() || []) t.stop(); }
  end(why, quiet) { const c = this.c, G = this.G; if (!c) return; this.c = null; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older phones */ } clearInterval(c.tone); clearTimeout(c.out); if (!quiet) G.multi.tell('rend', {}, c.p.key); try { c.m?.close(); } catch { /* already closed */ } this.drop(c.me); if (c.a) { c.a.pause(); c.a.srcObject = null; } c.face?.dispose(); c.el?.remove(); if (why) G.hud.note(X(`${c.p.gu}: ${why.gu}${c.t > 1 ? ' · ' + tm(c.t) : ''}`, `${c.p.en}: ${why.en}${c.t > 1 ? ' · ' + tm(c.t) : ''}`), 'msg'); }
  // a small card at the top, so you can walk and drive while you talk
  card() {
    const c = this.c, G = this.G, d = c.el = document.createElement('div'); d.id = 'oncall'; d.className = c.video ? 'vid' : ''; d.innerHTML = `${c.video ? '<canvas></canvas>' : G.phone.av(c.p, 42)}<span><b>${esc(c.p.en)}</b><small></small></span><button data-c="mute" aria-label="${this.G.phone.b(X('માઇક બંધ કરો', 'Mute'))}"><svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path class="x" d="M4 4l16 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button><button data-c="end" aria-label="${this.G.phone.b(X('કૉલ પૂરો કરો', 'End call'))}">${SYS.phone}</button>`;
    document.body.append(d); d.onclick = e => { const k = e.target.closest('[data-c]')?.dataset.c; if (k === 'end') this.end(X('ફોન પૂરો', 'Call ended')); if (k === 'mute' && this.c === c && c.me && !c.deaf) { c.mute = !c.mute; for (const t of c.me.getAudioTracks()) t.enabled = !c.mute; this.draw(); } };
    if (c.video) try { c.face = new Face(d.querySelector('canvas'), who(WHO[c.p.o.d.c] ? c.p.o.d.c : 0)[0], 'home', undefined, G.playerId, G.r); } catch (e) { console.warn('video', e.message); } this.draw();
  }
  draw() { const c = this.c; if (!c?.el) return; const l = c.st === 'on' ? tm(c.t) : this.G.phone.b(c.st === 'mic' ? X('માઇક ખૂલે છે…', 'Opening the microphone…') : c.st === 'out' ? X('રિંગ વાગે છે…', 'Ringing…') : X('જોડાય છે…', 'Connecting…')), s = c.el.querySelector('small'); if (s.textContent !== l) s.textContent = l; c.el.querySelector('[data-c=mute]').classList.toggle('on', !!c.mute); }
  update(dt) {
    const c = this.c, b = this.G.phone.bell; if (b?.real && !this.G.multi.others.has(b.real.key)) this.unring(true); if (!c) return; c.t += dt; if (!this.G.multi.others.has(c.p.key)) { this.hold(); return this.end(X('લાઇન કપાઈ ગઈ', 'The line dropped'), 1); }
    if (c.an && (c.lt = (c.lt || 0) - dt) < 0) { c.lt = .08; c.an.getFloatTimeDomainData(c.buf); let s = 0; for (const v of c.buf) s += v * v; c.talk = Math.sqrt(s / c.buf.length) > .012; this.level(); } this.draw(); if (c.face && (c.ft = (c.ft || 0) + dt) > .033) { c.face.render(c.ft, !!c.talk && c.st === 'on', false); c.ft = 0; }
  }
  // ----- the screens
  b(o) { return this.G.phone.b(o); }
  empty() { return `<p class="mut">${this.b(X('હજી કોઈ જોડાયું નથી. મિત્રોને લિંક મોકલ.', 'Nobody else is here yet. Send your friends the link.'))}</p>`; }
  chats() { const ph = this.G.phone, L = this.list, seen = new Set(L.map(p => p.id)); for (const id in this.G.life.s.chat) if (/^p\d+$/.test(id) && !seen.has(id) && this.G.life.s.chat[id].some(m => m.u)) { const p = this.by(id); if (p) L.push(p); } return L.map(p => { const T = this.thread(p.id), l = T.at(-1), u = T.filter(m => m.u).length; return `<button class="rw cv" data-a="arg:${p.id}">${ph.av(p)}<span class="tx">${esc(p.en)}${this.tag(p)}<em>${l && !(this.typed[p.id] > performance.now()) ? esc(l.t.en) : this.b(this.doing(p))}</em></span><span class="rt"><em>${l ? this.when(l) : ''}</em>${u ? `<i class="un">${u}</i>` : ''}</span></button>`; }).join('') || this.empty(); }
  talk(p) {
    const ph = this.G.phone, T = this.thread(p.id), Q = QK; T.forEach(m => m.u = 0); return `<div class="wa"><div class="top">${ph.av(p, 36)}<span><b>${esc(p.en)}${this.tag(p)}</b><small>${this.b(this.doing(p))}</small></span><button data-a="dial:${p.id}:v" aria-label="${this.G.phone.b(X('વીડિયો કૉલ કરો', 'Video call'))}">${SYS.video}</button><button data-a="dial:${p.id}" aria-label="${this.G.phone.b(X('કૉલ કરો', 'Call'))}">${SYS.phone}</button></div>${T.map(m => `<div class="bub ${m.m ? 'mine' : ''}"><p>${esc(m.t.en === m.t.gu ? m.t.en : this.G.hud.lang() === 'en' ? m.t.en : m.t.gu)}</p><small>${this.when(m)}${m.m ? m.ok === 1 ? ' ✓✓' : m.ok === -1 ? ' ' + this.b(X('ગયો નહીં', 'not sent')) : ' ✓' : ''}</small></div>`).join('') || `<p class="mut">${this.b(X('પહેલો મેસેજ મોકલ', 'Say something first'))}</p>`}${this.typed[p.id] > performance.now() ? '<div class="bub"><div class="dots"><i></i><i></i><i></i></div></div>' : ''}<div class="bot"><div class="chips">${Q.map((q, i) => `<button data-a="rsay:${p.id}:${i}">${this.b(q)}</button>`).join('')}</div><form class="mine" data-f="${p.id}"><input maxlength="300" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" placeholder="${this.b(X('મેસેજ', 'Message'))}" value="${esc(ph.draft || '')}"><button type="submit" aria-label="${this.G.phone.b(X('મોકલો', 'Send'))}"><svg viewBox="0 0 24 24"><path d="M4 12 20 4l-5 16-3.500-6.500z" fill="currentColor"/></svg></button></form></div></div>`;
  }
  quick(id, i) { const q = QK[i]; if (q) this.text(id, this.G.hud.lang() === 'en' ? q.en : q.gu); }
  contacts(v) { const ph = this.G.phone, L = this.list; return `<div class="cell">${L.map(p => `<div class="rw ct">${ph.av(p)}<button class="tx" data-a="dial:${p.id}${v ? ':v' : ''}">${esc(p.en)}${this.tag(p)}<em>${this.b(this.doing(p))}</em></button><button class="ci" data-a="dial:${p.id}" aria-label="${this.G.phone.b(X('કૉલ કરો', 'Call'))}">${SYS.phone}</button><button class="ci" data-a="dial:${p.id}:v" aria-label="FaceTime">${SYS.video}</button></div>`).join('')}</div>${L.length ? '' : this.empty()}<p class="fine">${this.b(X('આ સાચા ખેલાડીઓ છે. ફોન માઇકથી ચાલે, કૅમેરા ક્યારેય નહીં. ફોન પર ચાલતાં ચલાવતાં વાત કરી શકાય.', 'These are real players. Calls use your microphone, never your camera, and you can walk and drive while you talk.'))}</p>`; }
  // where everybody is
  find(arg) {
    const G = this.G, ph = G.phone, P = G.pos(), sel = this.by(arg), km = p => p.o ? (Math.hypot(p.o.d.x - P.x, p.o.d.z - P.z) / 1000).toFixed(1) + ' km' : ''; if (sel) return `<header>${ph.av(sel, 52)}<h3>${esc(sel.en)}<small>${this.b(this.doing(sel))}</small></h3></header>${sel.o ? `<p class="mut">${km(sel)}</p>` : ''}<div class="acts">${sel.o ? `<button data-a="mgo:${esc(sel.key)}"><svg viewBox="0 0 24 24"><path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="2"/></svg>${this.b(X('રસ્તો', 'Directions'))}</button>` : ''}<button data-a="dial:${sel.id}">${SYS.phone}${this.b(X('ફોન', 'Call'))}</button><button data-a="dial:${sel.id}:v">${SYS.video}FaceTime</button><button data-a="chat:${sel.id}">${this.b(X('મેસેજ', 'Message'))}</button></div>`;
    return ph.head('લોકો', 'People') + `<div class="cell">${this.list.map(p => `<button class="rw" data-a="arg:${p.id}">${ph.av(p)}<span class="tx">${esc(p.en)}${this.tag(p)}<em>${this.b(this.doing(p))}</em></span><span class="rt"><em>${km(p)}</em></span></button>`).join('')}</div>${this.list.length ? '' : this.empty()}`;
  }
  get spots() { return this.list.filter(p => p.o).map(p => ({ id: p.id, x: p.o.d.x, z: p.o.d.z })); }
  get unread() { let n = 0; const C = this.G.life.s.chat, real = this.real; for (const id in C) if (/^p\d+$/.test(id) === real) for (const m of C[id]) n += m.u ? 1 : 0; return n; }
}
