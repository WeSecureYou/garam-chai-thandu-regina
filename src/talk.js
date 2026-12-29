// Conversations where the player picks the answer. The same engine drives street chats, phone calls and FaceTime.
import { esc } from './hud.js';
import { clamp, pick } from './actors.js';
import { CONVOS } from './talkdata.js';
import { fit, fitGu } from './lines.js';
import { Brain } from './ai.js';
import { voiceOf } from './voices.js';
import { keyName } from './keys.js';
const X = (gu, en) => ({ gu, en });
const clean = t => String(t ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
const BYE = X('ચાલો, પછી મળીએ!', 'Alright, see you later!'), HUH = X('શું કીધું? બરાબર સંભળાયું નહીં.', 'What was that? I did not catch it.'), LATE = X('ચાલો, મારે મોડું થાય છે. પછી વાત કરીએ!', 'I am running late. Let us talk later!');
// the answers: suggestions first, then short ones that do something in the game
const answers = (h, n, sel, tag, load) => { const B = (a, i) => `<button ${tag(i)} class="${i === sel ? 'on' : ''}${a.k ? ' k' : ''}"><kbd>${i + 1}</kbd><span>${h.t(a.t)}</span></button>`, L = n.map(B), K = L.filter((_, i) => n[i].k); return `${load ? '<div class="dots"><i></i><i></i><i></i></div>' : ''}${L.filter((_, i) => !n[i].k).join('')}${K.length ? `<div class="ks">${K.join('')}</div>` : ''}`; };
// "let's go", "ok", "bye": nothing more to settle
const GO = /\b(let'?s (go|roll|move|do it|hit)|come (with|along)|shall we go|chalo|chaal)\b|ચાલો|ચાલ[, !.]|જઈએ/i, AGREE = /^(?=.{0,60}$).*(\b(let'?s (go|roll|move|do it)|ok(ay)?|sure|done|deal|cool|great|alright|bye|see you|chalo|coming)\b|ચાલો|જઈએ|ઓકે|ડન|પાક્કું|આવજો)/i;
const words = t => new Set(String(t).toLowerCase().replace(/[^a-z0-9\u0a80-\u0aff ]/g, ' ').split(/\s+/).filter(w => w.length > 2)), same = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return false; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size) > .74 && Math.min(A.size, B.size) > 1 || n && n === A.size && n === B.size; };
const OUT = [X('બસ બસ, હવે વધારે બોલીશું તો ચા ઠંડી થઈ જશે. આવજે!', 'Enough, any more talking and the chai goes cold. Bye!'), X('આપણે બે તો રેડિયોની જેમ એક જ ગીત વગાડીએ છીએ. ચાલ, મળ્યા!', 'We two are like a radio stuck on one song. Right, see you!'), X('મમ્મીનો ફોન આવે છે. ન ઉપાડું તો ચપ્પલ કેનેડા સુધી આવશે. ભાગું!', 'Mum is calling. If I do not pick up, her slipper will reach Canada. Bye!'), X('વાતોથી પેટ ભરાતું હોત તો આપણે બે ગોળમટોળ હોત. ચાલ, આવજે!', 'If talking filled the belly we would both be round by now. Bye!'), X('અલ્યા, આટલી વાત તો મેં મારા લગ્નમાં પણ નહોતી કરી. આવજે!', 'Hey, I did not talk this much at my own wedding. Bye!'), X('મારા ફોનમાં બે ટકા બેટરી છે અને મારામાં એક ટકો. પછી મળીએ!', 'My phone has two percent battery and I have one. Catch you later!'), X('ચાલ, હું નીકળું. ઘરે ખીચડી મારી રાહ જુએ છે, અને ખીચડી કોઈની રાહ નથી જોતી!', 'I am off. The khichdi is waiting at home, and khichdi waits for nobody!'), X('બહુ થયું જ્ઞાન. હવે ઘરે જઈને થેપલાં પર ધ્યાન આપું. આવજે!', 'Enough wisdom. Time to go home and focus on thepla. Bye!')];
const dur = l => 1.5 + Math.max(l.gu.length * .058, l.en.length * .046);
class WorldView { // subtitles plus a numbered list of replies
  constructor(G) { this.G = G; }
  show(name, l, me) { this.G.hud.sub_(name, l, true); this.G.hud.cache.choose = null; this.G.hud.put('choose', ''); if (this.G.talk) { this.G.talk.who = me ? 'jigo' : 'npc'; } }
  ask(name, l, A, sel, o = {}) {
    const h = this.G.hud, el = h.choose, B = answers(h, A, sel, i => `data-i="${i}"`, o.load); h.put('sub', '');
    if (!o.box) return h.put('choose', `<p>${name ? `<b>${esc(name)}</b>` : ''}${h.t(l)}</p>${B}`);
    const top = `${name ? `<b>${esc(name)}</b>` : ''}${h.t(l)}`; if (o.box.parentNode !== el || !el.children.length) { h.put('choose', '<p></p><div class="opts"></div>'); h.cache.choose = null; el.append(o.box); } el.firstChild.innerHTML = top; el.children[1].innerHTML = B; // the box stays put, so half-written words are never lost
  }
  clear() { this.G.hud.put('sub', ''); this.G.hud.cache.choose = null; this.G.hud.put('choose', ''); this.G.talk = null; }
}
// who each conversation suits: gender, youngest, oldest
const WHO = { student: ['m', 16, 32], hockey_mom: ['f', 24, 58], farmer: ['m', 50, 99], bus_driver: ['m', 28, 65], nurse: ['f', 22, 60], uncle: ['m', 42, 80], trucker: ['m', 25, 62], barista: ['f', 17, 40], shoveler: ['m', 14, 28], caregiver: ['f', 22, 62], artist: ['m', 22, 70], baker: ['f', 40, 80], realtor: ['f', 28, 60], jogger: ['f', 18, 45], chess_senior: ['m', 56, 99], tourist: ['m', 20, 70] };
export class Talk {
  constructor(G) { this.G = G; this.world = new WorldView(G); G.hud.choose.addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.i) this.pick(+b.dataset.i); }); for (const k of ['pointerover', 'pointerdown']) document.addEventListener(k, e => { if (this.mode !== 'ask' || !this.o?.ai) return; const i = e.target.closest?.('button')?.querySelector('kbd')?.textContent; if (i) this.warm(this.cur?.a[i - 1]); }, { passive: true }); this.form(); }
  // the box for writing your own answer; the same one sits under street talks and calls
  form() {
    const G = this.G, f = this.box = document.createElement('form'); f.className = 'mine'; f.innerHTML = `<input maxlength="160" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" aria-label="${G.hud.lang() === 'en' ? 'Reply' : 'જવાબ'}"><button type="submit" aria-label="${G.hud.lang() === 'en' ? 'Send' : 'મોકલો'}"><svg viewBox="0 0 24 24"><path d="M4 12 20 4l-5 16-3.500-6.500z" fill="currentColor"/></svg></button>`; const i = this.inp = f.firstChild;
    i.onfocus = () => { G.typing = true; G.keys = {}; G.pad?.reset(); if (document.pointerLockElement) { G.lockT = performance.now(); document.exitPointerLock(); } };
    i.onblur = () => { G.typing = false; G.lockT = performance.now(); if (this.v === this.world && this.o && G.playing && !G.paused && !G.hud.sheet?.isConnected) G.play(); };
    i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); i.blur(); } }; i.onkeyup = e => e.stopPropagation();
    f.onsubmit = e => { e.preventDefault(); const t = clean(i.value); if (!t || !this.o?.ai || this.mode !== 'ask') return; i.value = ''; i.blur(); this.tell({ t: { gu: t, en: t, live: 1 }, own: 1 }); };
  }
  get on() { return !!this.o; }
  // o: { person, name, nodes, start, hi, voice, view, done(bond) }
  open(o) { const G = this.G; this.o = o; this.v = o.view || this.world; this.bond = 0; this.age = 0; if (this.v === this.world) { G.talk = { chat: 1, person: o.person, who: 'npc', age: 0, t: 0 }; G.player.vx = G.player.vz = 0; G.hud.hint(); } }
  // a fixed exchange: L is [{ me, l, run }]
  script(L, o) { this.open(o); this.G.audio.preload(L.map(q => q.l.gu)); let i = 0; const next = () => { const q = L[i++]; if (!q) return this.end(); q.run?.(); q.me ? this.me(q.l, next) : this.npc(q.l, next); }; next(); }
  me(l, then) { const G = this.G; this.mode = 'me'; this.age = 0; this.t = dur(l) * .8; this.v.show(G.me_, l, true); const d = G.voice('jigo', l.gu, { live: l.live, sig: l.k }); if (d) this.t = d + .3; this.then = then; }
  // ----- live talks: the other person answers what was really said (see ai.js). When that is not possible the written talk takes over.
  // o.ai: { who(): { who, now }, can(): [], before: [], fixed: [], first: a written first question, keep(notes), act(what) }
  live(o) {
    this.open(o); this.log = []; this.cap = o.via ? 4 : 3; const f = o.ai.first; this.inp.value = '';
    if (f) { const go = () => { this.hear(f.say); this.npc(f.say, () => this.offer(f.say, f.a)); }; if (!o.hi) return go(); this.hear(o.hi); return this.npc(o.hi, go); }
    const l = o.hi || (typeof o.start === 'string' ? o.nodes[o.start] : o.start).say; this.hear(l); const P = this.think(); this.npc(l, () => this.offer(l, null, P));
  }
  hear(l) { this.log.push({ you: fit(l, this.G).en }); }
  think() { const A = this.o.ai, w = A.who(), can = A.can?.() || []; return this.G.brain.ask({ who: w.who, now: can.length ? { ...w.now, can } : w.now, via: this.o.via, before: A.before, turn: this.said, last: this.said >= this.cap, talk: this.log }); }
  get said() { return this.log.filter(q => q.me !== undefined).length; }
  // the replies to choose from: written ones, ones still on their way, or ones that just came in
  offer(l, a, P) {
    const o = this.o, F = (o.ai.fixed || []).filter(q => !q.ok || q.ok()).concat({ t: BYE, k: 1, fn: t => t.end() }), show = (L, load) => { this.cur = { say: l, a: [...L, ...F], load }; this.mode = 'ask'; this.sel = L.length ? 0 : -1; this.age = 0; const en = this.G.hud.lang() === 'en', tk = keyName('KeyT'); this.inp.placeholder = matchMedia('(pointer:coarse)').matches || this.v !== this.world ? en ? 'Say anything…' : 'તારું પોતાનું લખ…' : en ? `Press ${tk} and say anything…` : `${tk} દબાવીને પોતાનું લખ…`; this.draw(); };
    show(a || [], !!P); if (a) { this.G.audio.preload(a.map(q => q.t.gu)); } P?.then(r => { if (this.o !== o || this.mode !== 'ask' || !this.cur.load) return; const L = (r?.a || []).map(q => ({ t: { gu: q.gu, en: q.en, k: q.k, live: 1 }, b: q.b })); if (!r && document.activeElement !== this.inp && !this.inp.value) return this.lost(); show(L); });
  }
  // only the reply the player is about to pick is fetched: voices for the other two would be paid for and never heard
  warm(q) { const G = this.G; if (!q?.t?.live || G.set.vox === 0 || G.set.vol === 0) return; const her = G.her; G.audio.live(fitGu(q.t.gu, G), voiceOf('jigo', null, her), q.t.k); }
  draw() { const c = this.cur; this.v.ask(this.o.name, c.say, c.a, this.sel, { box: this.o.ai ? this.box : null, load: c.load }); }
  // the player says something, picked or typed; the answer is already being worked out while the line is spoken
  tell(c) {
    const o = this.o, s = this.G.life.s; this.log.push({ me: c.own ? c.t.en : fit(c.t, this.G).en }); this.bond = clamp(this.bond + (c.bond ?? (c.b || 0) * .5), -24, 24); if (c.mood) s.mood = clamp(s.mood + c.mood, 0, 100); const P = this.think(); let got, done; P.then(r => { got = r; done = 1; if (this.o === o && this.mode === 'wait') this.answer(r); });
    this.me(c.t, () => { if (done) return this.answer(got); this.mode = 'wait'; this.age = 0; this.v.wait ? this.v.wait(o.name) : this.G.hud.put('sub', `<div class="w">${esc(o.name || '')}</div><div class="dots"><i></i><i></i><i></i></div>`); });
  }
  answer(r) {
    if (!r?.say) return this.lost(1); const o = this.o, me = this.log.at(-1)?.me || '', go = GO.test(me), was = this.log.filter(q => q.you).map(q => q.you), can = o.ai.can?.() || []; let say = r.say, act = r.do, end = r.end || this.said >= this.cap;
    // the plan is made, or somebody starts repeating themselves: that is where a real talk ends
    if (go && can.includes('join') && r.mood >= 0) { act = 'join'; end = true; } if (AGREE.test(me) && (AGREE.test(say.en) || was.some(q => AGREE.test(q)))) end = true; if (was.some(q => same(q, say.en)) || same(me, say.en)) { const q = pick(OUT); say = { gu: q.gu, en: q.en }; end = true; }
    if (end && /\?\s*$/.test(say.en) && !act) act = 'none'; const l = { gu: say.gu, en: say.en, k: say.k, live: 1 }; this.bond = clamp(this.bond + r.mood * 2.5, -24, 24); this.hear(l);
    this.npc(l, () => { if (act !== 'none' && o.ai.act?.(act)) return this.end(); if (end) return this.end(); this.offer(l, (r.a || []).filter(q => !this.log.some(p => p.me && same(p.me, q.en))).map(q => ({ t: { gu: q.gu, en: q.en, k: q.k, live: 1 }, b: q.b }))); });
  }
  // no answer came: early on the written talk starts, later the other person has to go
  lost(said) { const o = this.o; if (this.log.length > 3) return this.npc(LATE, () => this.end()); this.keep(); o.ai = null; said ? this.npc(HUH, () => this.node(o.start)) : this.node(o.start); }
  keep() { const A = this.o?.ai; if (A && this.log.length > 2) A.keep?.(Brain.note(this.log)); }
  start(o) { if (o.ai && this.G.brain.up) return this.live(o); o.ai = null; this.open(o); o.hi ? this.npc(o.hi, () => this.node(o.start)) : this.node(o.start); }
  npc(l, then) { this.mode = 'say'; this.then = then; this.line = l; this.t = dur(l); this.age = 0; this.v.show(this.o.name, l, false); const d = this.G.voice(this.o.voice || 'ped', l.gu, { by: this.o.by || this.o.person || undefined, live: l.live, sig: l.k }); if (d) this.t = d + .45; this.o.speak?.(this.t); }
  node(k) { const n = typeof k === 'string' ? this.o.nodes[k] : k; if (!n) return this.end(); this.cur = n; this.npc(n.say, () => this.ask(n)); }
  ask(n) { this.G.audio.preload(n.a.map(a => a.t.gu)); this.mode = 'ask'; this.sel = 0; this.age = 0; this.draw(); }
  pick(i) { const c = this.cur?.a[i], G = this.G, s = G.life.s; if (this.mode !== 'ask' || !c) return; if (this.o.ai && !c.fn) return this.tell(c); this.bond += c.bond || 0; if (c.mood) s.mood = clamp(s.mood + c.mood, 0, 100); if (c.cash) c.cash > 0 ? G.pay(c.cash) : G.life.can(-c.cash) && G.life.spend(-c.cash, X('મદદ', 'Helping out')); this.mode = 'me'; this.age = 0; this.t = dur(c.t) * .72; this.v.show(G.me_, c.t, true); const d = G.voice('jigo', c.t.gu, { live: c.t.live, sig: c.t.k }); if (d) this.t = d + .3; if (c.reply) G.audio.preload([c.reply.gu]); this.then = () => { const go = () => c.next ? this.node(c.next) : this.end(c.act); c.fn ? c.fn(this) : c.reply && !c.next ? this.npc(c.reply, go) : go(); }; }
  key(k) { if (this.mode === 'wait') return; if (this.mode === 'ask' && this.o.ai && k === 'KeyT') return setTimeout(() => this.inp.focus(), 0); if (this.mode !== 'ask') { if (this.age > .25 && /^(KeyE|Space|Enter)$/.test(k)) this.then(); return; } const n = this.cur.a.length, d = /^(?:Digit|Numpad)(\d)$/.exec(k); if (d) return this.pick(d[1] - 1); if (/^(KeyS|ArrowDown)$/.test(k)) this.sel = (this.sel + 1) % n; else if (/^(KeyW|ArrowUp)$/.test(k)) this.sel = (this.sel + n - 1) % n; else if (/^(KeyE|Enter|Space)$/.test(k)) return this.pick(this.sel); else return; this.draw(); }
  tick(dt) { if (!this.o) return; this.age += dt; if (this.G.talk) this.G.talk.age = this.age; if (this.mode !== 'ask' && this.mode !== 'wait' && (this.t -= dt) < 0 && !(this.t > -7 && this.G.audio.talking)) this.then(); }
  end(act) { const o = this.o, b = this.bond; if (!o) return; this.keep(); this.o = null; if (document.activeElement === this.inp) this.inp.blur(); this.mode = ''; this.v.clear(); o.done?.(b, act); this.G.persist(); }
  // ----- people on the street
  rel(k) { return this.G.life.s.rel[k] ||= { b: 0, n: 0 }; }
  role(p) { if (p.cv) return p.cv; const l = p.c?.look || {}, L = CONVOS.filter(c => { const q = WHO[c.id]; return !q || (!q[0] || q[0] === l.gender) && l.age >= q[1] && l.age <= q[2]; }); return p.cv = L[(p.seed || 0) % L.length]; }
  // the first talk opens with the written question; after that every talk goes its own way
  mind(c, p, r) { const f = c.nodes[c.start || 'a']; return { who: () => this.G.brain.person(c, p), before: r.log, keep: n => r.log = n, first: r.n ? null : f }; }
  street(p) {
    const G = this.G, c = this.role(p), r = this.rel(c.id), en = G.hud.lang() === 'en'; p.st = 'talk'; p.t = 999; p.ch = p.c; if (r.day === G.life.s.d && r.n && !G.brain.up) { p.t = 3.5; G.barkT = 0; return G.bark(p, r.b < -5 ? c.hated : c.liked); }
    this.start({ person: p, name: en ? c.role.en : c.role.gu, nodes: c.nodes, start: c.start || 'a', ai: this.mind(c, p, r), hi: r.n ? r.b < -5 ? c.hated : r.b > 5 ? c.liked : c.hi : c.hi, done: b => { r.n++; r.day = G.life.s.d; r.b = clamp(r.b + b, -100, 100); if (b <= -10) { p.st = 'flee'; p.t = 5; G.sfx('mission_fail'); if (r.b < -30) G.crime(.5); G.hud.note(X(`${c.role.gu} નારાજ થઈ ગયા`, `${c.role.en}: now annoyed with you`), 'bad'); } else if (b > 8) { p.st = 'garba'; p.t = 4; setTimeout(() => p.st === 'garba' && (p.st = 'walk'), 4500); G.life.s.mood = clamp(G.life.s.mood + 4, 0, 100); if (r.b >= 24 && !r.c) { r.c = 1; G.hud.note(X(`${c.role.gu}એ નંબર આપ્યો. ફોનમાં છે.`, `${c.role.en}: number saved to your contacts`), 'ok'); G.sfx('bell'); } else G.hud.note(X(`${c.role.gu} ખુશ થઈ ગયા`, `${c.role.en}: likes you more`), 'ok'); } else { p.st = 'walk'; p.t = 0; } } });
  }
}
export { X, answers };
