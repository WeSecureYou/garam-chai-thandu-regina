import { fit } from './lines.js';
import { WEATHER } from './sky.js';
import { SEASONS, YEAR } from './season.js';
import { UI, MISSIONS, TIPS } from './story.js';
import { VEHICLES } from './vehicles.js';
import { TIMES, periodAt } from './daylight.js';
import { TOUCH_HTML } from './touch.js';
import { openBigMap } from './bigmap.js';
import { keyName, codeFromShort } from './keys.js';
import { openControls } from './controls.js';
const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
export const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.200l2.900 6.100 6.700.900-4.900 4.600 1.200 6.600L12 17.200l-5.900 3.200 1.200-6.600-4.900-4.600 6.700-.900z" fill="currentColor"/></svg>';
const VI = { hp: 'M12 20C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 12 19 15 12 20z', warm: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.500-6.500C10 8.500 11 9.500 11 10.500 12.500 8.500 13 6 12 3z', food: 'M4 12h16a8 8 0 0 1-16 0zM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4', nrg: 'M13 3L5 14h6l-1 7 8-11h-6z' };
const vital = k => `<div class="vt" id="${k}"><svg viewBox="0 0 24 24"><path d="${VI[k]}"/></svg><i><b></b></i></div>`;
export const TONES = [['natural', 'કુદરતી', 'Natural'], ['warm', 'ઊંડો', 'Warm'], ['bright', 'તીણો', 'Bright'], ['radio', 'રેડિયો', 'Radio']];
// key names mean nothing on a phone, so they are replaced or left out there
const coarse = matchMedia('(pointer:coarse)').matches;
const cut = s => String(s).replace(/\s*\[(?:[A-Z]|Space(?:\s*\/\s*Click)?)\]/g, '').replace(/  +/g, ' ').trim();
const touchify = s => cut(s).replace(/\btap Space\b/gi, 'tap Drift').replace(/\bSpace\b/g, 'Drift').replace(/\bW A S D\b/g, 'the stick').replace(/\bY\s*\/\s*N\b/g, 'Answer / Decline');
const tap = o => coarse ? { ...o, gu: touchify(o.gu), en: touchify(o.en) } : o;
export class Hud {
  constructor(G) {
    this.G = G; const ui = this.ui = document.getElementById('ui'); ui.innerHTML = `<div id="frost"></div><div id="hurt"></div><div id="mini"><canvas></canvas></div>
    <div id="bars">${['hp', 'warm', 'food', 'nrg'].map(vital).join('')}</div>
    <div id="top"><div id="cash"></div><div id="gain"></div><div id="clock"></div><div id="stars">${STAR.repeat(5)}</div></div><div id="obj"></div><div id="sub"></div><div id="choose"></div><div id="prompt" hidden></div><div id="speed" hidden><div class="v"></div><div class="u">km/h</div><div class="rpm"><b></b></div><div class="rpm nosm" hidden><b></b></div><div class="c"></div></div><div id="radio" hidden></div><div id="street"></div><div id="nav"></div><button id="trip"></button><div id="toast" hidden></div>
    ${TOUCH_HTML}`;
    for (const k of ['mini', 'hp', 'warm', 'food', 'nrg', 'cash', 'gain', 'clock', 'stars', 'obj', 'sub', 'choose', 'prompt', 'speed', 'street', 'nav', 'trip', 'toast', 'frost', 'hurt', 'radio']) this[k + (k === 'gain' ? 'El' : '')] = ui.querySelector('#' + k); this.starEl = this.stars; this.starEl.hidden = true; this.stars = n => { this.starEl.hidden = !n; [...this.starEl.children].forEach((s, i) => s.classList.toggle('on', i < n)); }; this.mc = this.mini.querySelector('canvas'); this.sheet = null; this.cache = {}; this.rpm = this.speed.querySelector('.rpm b');
    this.spV = this.speed.querySelector('.v'); this.spC = this.speed.querySelector('.c'); this.spU = this.speed.querySelector('.u'); this.spN = this.speed.querySelector('.nosm'); this.spNb = this.spN.firstChild;
    this.barB = {}; for (const k of ['hp', 'warm', 'food', 'nrg']) this.barB[k] = this[k].querySelector('b');
    this.notes = $('<div id="notes" aria-live="polite"></div>'); document.body.append(this.notes);
  }
  lang() { return this.G.set.lang; }
  // people call the player by the name of the character they picked
  me(o) { const G = this.G; o = fit(o, G); if (!o || !G.set.char || !/જીગ|Jigo/.test(o.gu + o.en)) return o; const g = G.myName('gu'), e = G.myName('en'); return { ...o, gu: String(o.gu).replace(/જીગો(ભાઈ)?/g, g), en: String(o.en).replace(/Jigo(bhai)?/g, e) }; }
  t(o, sep = '<br>') { o = this.me(tap(o)); const l = o.gu === o.en ? 'en' : this.lang(); return l === 'en' ? esc(o.en) : l === 'gu' ? esc(o.gu) : esc(o.gu) + sep + '<small>' + esc(o.en) + '</small>'; }
  put(k, v, el = this[k]) { if (this.cache[k] !== v) { this.cache[k] = v; el.innerHTML = v; } }
  cool(v) { if (this._c !== v) { this._c = v; this.starEl.classList.toggle('cool', v); } }
  money(d) { const L = this.G.life, s = L?.s; this.put('cash', `<b>${this.G.save.cash < 0 ? '−' : ''}$${Math.abs(Math.floor(this.G.save.cash)).toLocaleString('en-CA')}</b>${s?.bank ? `<span>${esc(L.bank.short)} $${Math.floor(s.chq).toLocaleString('en-CA')}</span>` : ''}`); if (d) this.gain(d); }
  gain(d, label = '') { this.money(); d = Math.round(d * 100) / 100; this.gainEl.innerHTML = `${d > 0 ? '+' : '−'}$${Math.abs(d).toLocaleString('en-CA')}${label ? ` <small>${esc(label)}</small>` : ''}`; this.gainEl.className = d > 0 ? 'on up' : 'on'; clearTimeout(this.mt); this.mt = setTimeout(() => this.gainEl.className = '', 2400); }
  note(o, k = 'ok') { const n = $(`<div class="nt ${k}"><i>${{ ok: '<path d="M6 12l4 4 8-9"/>', warn: '<path d="M12 6v8M12 17.500v.5"/>', bad: '<path d="M7 7l10 10M17 7L7 17"/>', msg: '<path d="M4 6h16v10H10l-4 4v-4H4z"/>' }[k].replace(/^/, '<svg viewBox="0 0 24 24">') + '</svg>'}</i><p>${this.t(o)}</p></div>`); for (const q of this.notes.children) if (q.textContent === n.textContent) q.remove(); this.notes.append(n); while (this.notes.children.length > (coarse ? 1 : 3)) this.notes.firstChild.remove(); n.onpointerdown = e => { const y = e.clientY; n.setPointerCapture(e.pointerId); n.onpointermove = v => { n.style.transform = `translateY(${Math.min(8, v.clientY - y)}px)`; }; n.onpointerup = n.onpointercancel = () => { n.onpointermove = null; n.classList.add('out'); setTimeout(() => n.remove(), 250); }; }; const ms = coarse ? (document.body.classList.contains('nav') ? 2600 : 3400) : 3000 + Math.min(4200, (o.en || '').length * 45); setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 300); }, ms); }
  nowPlaying(tr) { if (!tr?.t) return; for (const q of this.notes.querySelectorAll('.nt.now')) q.remove(); const n = $(`<div class="nt now msg"><i>${tr.pic ? `<img src="${esc(tr.pic).replace(/"/g, '&quot;')}" alt="" style="width:30px;height:30px;border-radius:50%;object-fit:cover;display:block" onerror="this.remove()">` : '<svg viewBox="0 0 24 24"><path d="M9 17.5A2.8 2.8 0 1 1 6.2 14.7c.5 0 1 .1 1.4.3V4.8L20 2.5v12.7a2.8 2.8 0 1 1-2.8-2.8c.5 0 1 .1 1.4.3V5.6L9.6 7.3v10.2z" fill="currentColor"/></svg>'}</i><p>${esc(tr.t)}<small>${esc(tr.by || 'YouTube')} · YouTube</small></p></div>`); this.notes.append(n); while (this.notes.children.length > (matchMedia('(pointer:coarse)').matches ? 1 : 3)) this.notes.firstChild.remove(); setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 300); }, 3000); }
  tick(dt) {
    const G = this.G, P = G.player, s = G.sky, L = G.life, h = Math.floor(s.time), m = Math.floor(s.time % 1 * 60), m5 = m - m % 5, c = this.lang();
    const bar = (k, v) => { const e = this[k]; if (Math.abs((e._v ?? -9) - v) > .4) { e._v = v; this.barB[k].style.transform = `scaleX(${Math.max(0, v) / 100})`; e.classList.toggle('low', v < 25); } };
    bar('hp', P.hp); bar('warm', P.warm); bar('food', L.s.hunger); bar('nrg', L.s.energy);
    const fr = Math.max(0, 1 - P.warm / 38) * .95, frQ = fr < .002 ? 0 : Math.round(fr * 200) / 200;
    if (this._fr !== frQ) { this._fr = frQ; this.frost.style.opacity = frQ; }
    const hu = Math.max(0, P.hurtT) * .7, huQ = hu < .002 ? 0 : Math.round(hu * 200) / 200;
    if (this._hu !== huQ) { this._hu = huQ; this.hurt.style.opacity = huQ; }
    const ck = `${h}:${m5}|${c}|${s.temp}|${s.windchill}|${L.date.en}`;
    if (this._ck !== ck) { this._ck = ck; this.put('clock', `<b>${h}:${String(m5).padStart(2, '0')}</b><span>${esc(c === 'en' ? L.date.en : L.date.gu)}</span><span>${String(s.temp).replace('-', '−')}°C, ${c === 'en' ? 'feels' : 'લાગે'} ${String(s.windchill).replace('-', '−')}°</span>`); }
    const car = P.car || (P.ride?.net ? P.ride : null), spH = !car;
    if (this.speed.hidden !== spH) this.speed.hidden = spH;
    if (car) {
      this.put('sv', String(Math.round(Math.abs(car.speed) * 3.6)), this.spV);
      this.put('sc', esc(c === 'en' ? car.spec.en : car.spec.gu), this.spC);
      const rp = Math.min(1, .08 + (car.rpm || 0) * .92).toFixed(2);
      if (this._rp !== rp) { this._rp = rp; this.rpm.style.transform = `scaleX(${rp})`; }
      const gName = G.box && P.car ? (car.speed < -.5 ? 'R' : G.box.name) : '';
      if (this._gu !== gName) { this._gu = gName; this.put('su', `km/h${gName ? `<em>${gName}</em>` : ''}`, this.spU); }
      const ni = !(P.car && G.tune.nitro(car));
      if (this.spN.hidden !== ni) this.spN.hidden = ni;
      if (!ni) { const nt = G.tune.tank.toFixed(2); if (this._nt !== nt) { this._nt = nt; this.spNb.style.transform = `scaleX(${nt})`; } }
    }
    const rn = G.tube.on ? '' : G.audio.radio?.nameGu || '', rH = !rn;
    if (this.radio.hidden !== rH) this.radio.hidden = rH;
    this.put('radio', esc(rn));
    if (this.subT > 0 && (this.subT -= dt) <= 0) this.put('sub', ''); G.pad?.update();
  }
  sub_(who, l, k) { l = this.me(l); if (k) this.subT = 0; const c = l.gu === l.en ? 'en' : this.lang(); this.put('sub', `<div class="w">${esc(who || '')}</div>${c !== 'en' ? `<div class="g">${esc(l.gu)}</div>` : ''}${c !== 'gu' ? `<div class="${c === 'en' ? 'g' : 'e'}">${esc(l.en)}</div>` : ''}${k ? `<div class="k">${coarse ? (c === 'en' ? 'Tap to continue' : 'આગળ વધવા ટેપ કરો') : `<kbd>${esc(keyName('KeyE'))}</kbd>${c === 'en' ? 'next' : 'આગળ'}`}</div>` : ''}`); }
  say(who, l, t = 3.6) { if (this.G.talk) return; this.sub_(who, l); this.subT = t; }
  objective(t, o, n) { t = this.me(t); o = this.me(o); const c = this.lang(); this.put('obj', o ? `${t ? `<div class="t">${esc(c === 'en' ? t.en : t.gu)}</div>` : ''}<div class="o">${esc(c === 'en' ? o.en : o.gu)}</div>${c === 'both' ? `<div class="e">${esc(o.en)}</div>` : ''}${n ? `<div class="n">${n}</div>` : ''}` : ''); }
  hint(k, o) { if (o) o = { gu: cut(o.gu), en: cut(o.en) }; if (!o) { if (!this.prompt.hidden) this.prompt.hidden = true; return; } const dc = codeFromShort(k), lbl = dc ? keyName(dc) : k; this.put('prompt', `<kbd data-k="${esc(dc || k)}">${esc(lbl)}</kbd>${esc(this.lang() === 'en' ? o.en : o.gu)}${this.lang() === 'both' && !coarse ? ' · ' + esc(o.en) : ''}`); this.prompt.hidden = false; }
  big(a, b, bad, t = 3.6) { a = this.me(a); this.toast.hidden = true; void this.toast.offsetWidth; this.toast.className = 'sh' + (bad ? ' bad' : ''); this.toast.innerHTML = `<div class="a">${esc(this.lang() === 'en' ? a.en : a.gu)}</div><div class="b">${b || ''}</div>`; this.toast.hidden = false; clearTimeout(this.bt); this.bt = setTimeout(() => this.toast.hidden = true, t * 1000); }
  close() { this.sheet?.remove(); this.sheet = null; this.bk = null; const f = this.onClose; this.onClose = null; f?.(); }
  // a centred panel over the game; lock hides the close button until the task is finished
  card({ title, sub, body = '', close, cls = '', lock }) { const s = this.raw(`<div class="card ${cls}" role="dialog"><header><h3>${typeof title === 'string' ? esc(title) : this.t(title, '')}</h3>${lock ? '' : '<button class="x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'}</header>${sub ? `<div class="sub">${sub}</div>` : ''}${body}</div>`, close || (() => this.G.play())); s.locked = lock; const x = s.querySelector('.x'); if (x) x.onclick = () => this.close(); s.onclick = e => { if (e.target === s && !lock) this.close(); }; return s; }
  raw(html, onClose) { const s = this.open(html, onClose); s.className = 'over'; document.activeElement?.blur(); return s; }
  escape(code) { const s = this.sheet; if (!s) return; if (s._esc?.(code)) return; if (this.bk?.isConnected) this.bk.click(); else if (s.locked) return; else if (s.className === 'over') this.close(); }
  open(html, onClose) { this.sheet?.remove(); this.sheet = $(`<div class="sheet">${html}</div>`); document.body.append(this.sheet); this.onClose = onClose; this.bk = null; this.G.unlock(); this.sheet.querySelector('button:not([disabled])')?.focus({ preventScroll: true }); return this.sheet; }
  ownBtn() { return `<button data-a="dials">${this.m({ gu: 'કંટ્રોલ', en: 'Control' })}</button>`; }
  title(first) { const G = this.G, u = UI, L = G.life, has = G.save.done.length || G.save.cash !== 60 || L.s.d > 0, slot = G.cloud.slot.srv?.name || G.cloud.slot.name; const s = this.open(`<div class="home"><div class="logo"><b>ગરમ ચા,</b><b class="ic">ઠંડું રેજાઈના</b></div><p class="tag">${this.t(u.subtitle)}</p><nav class="menu"><button class="go" data-a="go">${this.m(first && !has ? u.start : u.resume)}${has && slot ? `<em>${esc(slot)}</em>` : ''}</button><button class="mpb" data-a="mp">${this.m({ gu: 'મિત્રો સાથે રમો', en: 'Play with friends' })}</button><button data-a="saves">${this.m({ gu: 'સેવ કરેલી અને નવી ગેમ', en: 'Load or new game' })}</button><button data-a="acct">${G.cloud.named ? esc(G.cloud.me.name) : this.m({ gu: 'એકાઉન્ટ', en: 'Account' })}</button><button data-a="who">${this.m({ gu: 'પાત્ર પસંદ કરો', en: 'Choose character' })}</button><button data-a="phone">${this.m({ gu: 'ફોન', en: 'Phone' })}</button><button data-a="missions">${this.m(u.missions)}</button><button data-a="map">${this.m(u.map)}</button><button data-a="set">${this.m(u.settings)}</button><button data-a="keys">${this.m(u.controls)}</button>${G.own ? this.ownBtn() : ''}</nav></div>${has ? `<div class="stand"><span>${this.t(L.date, ' · ')}</span><b>$${Math.round(L.worth).toLocaleString('en-CA')}</b><span>${this.t(L.home.type, ' · ')}</span></div>` : ''}<div class="credit">${this.t(TIPS[Math.floor(Math.random() * TIPS.length)])}<br>Map © OpenStreetMap contributors · <a href="models/CREDITS.md" target="_blank" rel="noopener" style="color:inherit;pointer-events:auto">3D models: credits</a></div>`); s.classList.add('main'); if (first) s.classList.add('first'); this.bk = first ? null : s.querySelector('.go');
    s.onclick = e => { const b = e.target.closest('button'), a = b?.dataset.a; if (!a) return; G.audio.unlock(); if (a === 'go') { if (!has && !G.playing && G.set.char === undefined) { G.set.char = 0; return G.lobby.open('solo'); } if (G.cloud.slot.srv && !G.multi.srv) G.cloud.server('enter', { id: G.cloud.slot.srv.id }).then(r => { if (r.error) this.note({ gu: 'સર્વર સાથે જોડાણ નથી. એકલા રમી શકે છે.', en: 'The server cannot be reached. You are playing on your own for now.' }, 'warn'); }); this.close(); G.play(); } else if (a === 'saves') G.cloud.list(); else if (a === 'acct') G.cloud.account(); else if (a === 'mp') G.lobby.open(); else if (a === 'who') G.lobby.open('solo'); else if (a === 'phone') { this.close(); G.play(); G.phone.open(); } else if (a === 'dials') { this.close(); G.play(); G.phone.touch ? G.phone.open('dials') : G.dials.open(); } else if (a === 'missions') this.missions(() => this.title(first)); else if (a === 'map') this.full(() => this.title(first)); else if (a === 'set') this.settings(() => this.title(first)); else if (a === 'keys') this.keys(() => this.title(first)); }; }
  m(o) { const l = this.lang(); return l === 'en' ? esc(o.en) : esc(o.gu) + (l === 'both' ? `<small>${esc(o.en)}</small>` : ''); }
  back(s, fn) { const b = $(`<button class="back">${esc(this.lang() === 'en' ? UI.back.en : UI.back.gu)}</button>`); b.onclick = () => { this.close(); fn(); }; s.append(b); this.bk = b; }
  missions(back) { const G = this.G, nx = G.missions.next(); const s = this.open(`<h2>${this.lang() === 'en' ? UI.missions.en : UI.missions.gu}</h2><div class="rows">${MISSIONS.map((m, i) => { const d = G.save.done.includes(m.id), on = d || m === nx; return `<button class="row" data-i="${i}" ${on ? '' : 'disabled'}><span>${on ? this.t(m, '') : esc(this.lang() === 'en' ? UI.locked.en : UI.locked.gu)}</span><span class="p">${d ? '✓ ' : ''}$${m.reward}</span></button>`; }).join('')}</div>`); s.onclick = e => { const b = e.target.closest('.row'); if (!b) return; G.audio.unlock(); this.close(); G.play(); G.missions.goTo(MISSIONS[b.dataset.i]); }; this.back(s, back); }
  settings(back) {
    const G = this.G, S = G.set, u = UI, seg = (k, l, opts, v) => `<div class="row"><span>${this.t(l, '')}</span><span class="seg">${opts.map(([id, t]) => `<button data-k="${k}" data-v="${id}" class="${id === v ? 'on' : ''}">${esc(t)}</button>`).join('')}</span></div>`;
    const vol = (k, gu, en, d, lo = 0, hi = 1) => `<label class="row vol"><span>${this.t({ gu, en }, '')}</span><input type="range" min="${lo}" max="${hi}" step=".05" value="${S[k] ?? d}" data-v="${k}"><b>${Math.round((S[k] ?? d) * 100)}</b></label>`;
    const dr = () => {
      const en = this.lang() === 'en', n = o => en ? o.en : o.gu, yn = [['on', n({ gu: 'ચાલુ', en: 'On' })], ['off', n({ gu: 'બંધ', en: 'Off' })]], tab = this.setTab ||= 'pic';
      const T = {
        pic: [{ gu: 'દેખાવ', en: 'Picture' }, () => seg('q', u.quality, [['low', n(u.qualityLow)], ['med', n(u.qualityMedium)], ['high', n(u.qualityHigh)]], S.q) + seg('hz', { gu: 'સ્મૂધનેસ', en: 'Frame rate' }, [['120', '120'], ['60', '60']], S.hz || '120') + vol('mblur', 'ઝડપનો બ્લર', 'Motion blur', coarse ? .35 : .6) + seg('lang', u.subtitles, [['both', 'ગુજ + En'], ['gu', 'ગુજરાતી'], ['en', 'English']], S.lang)],
        snd: [{ gu: 'અવાજ', en: 'Sound' }, () => vol('vol', 'કુલ અવાજ', 'Everything', .75) + vol('fx', 'ગાડીઓ, હોર્ન અને રસ્તો', 'Cars, horns and streets', .8) + vol('radio', 'રેડિયો અને YouTube', 'Radio and YouTube', .8) + vol('music', 'પાછળનું સંગીત', 'Background score', .7) + vol('vox', 'પાત્રોના અવાજ', 'Character voices', 1)],
        car: [{ gu: 'ગાડી', en: 'In the car' }, () => vol('seat', 'સીટની ઊંચાઈ', 'Seat height', .5) + seg('glance', { gu: 'વળાંકમાં નજર', en: 'Look into turns' }, yn, S.glance || 'on') + seg('surr', { gu: '3D સરાઉન્ડ', en: '3D surround' }, yn, S.surr || 'on') + vol('bass', 'બાસ', 'Bass', .6)],
        vox: [{ gu: 'બોલી', en: 'Voices' }, () => vol('vspd', 'બોલવાની ઝડપ', 'Speaking speed', .8, .6, 1.3) + vol('vpit', 'અવાજ ઊંચો કે જાડો', 'Voice pitch', 1, .8, 1.25) + seg('vtone', { gu: 'અવાજનો રંગ', en: 'Voice tone' }, TONES.map(([k, gu, e]) => [k, n({ gu, en: e })]), S.vtone || 'natural')],
        sky: [{ gu: 'દુનિયા', en: 'World' }, () => seg('time', { gu: 'સમય', en: 'Time of day' }, Object.entries(TIMES).map(([id, t]) => [id, n(t)]), periodAt(G.sky.time)) + seg('season', { gu: 'ઋતુ', en: 'Season' }, [['auto', n({ gu: 'આપમેળે', en: 'Auto' })], ...YEAR.map(k => [k, n(SEASONS[k])])], G.multi.on && G.multi.pick || S.season || 'auto') + seg('wx', u.weather, G.sky.kinds.map(k => [k, n(WEATHER[k])]), G.sky.kind)],
      };
      const s = this.open(`<h2>${n(u.settings)}</h2><div class="tabs">${Object.entries(T).map(([k, [l]]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${esc(n(l))}</button>`).join('')}</div><div class="rows">${T[tab][1]()}</div>`); s.classList.add('set');
      s.oninput = e => { const k = e.target.dataset.v; if (!k) return; S[k] = +e.target.value; if (k === 'vox') S.voice = S.vox > 0; e.target.nextElementSibling.textContent = Math.round(S[k] * 100); G.levels(); G.persist(); };
      s.onchange = e => { if (/^v(spd|pit|ox)$/.test(e.target.dataset.v)) G.sample(); };
      s.onclick = e => {
        const t = e.target.closest('[data-t]'); if (t) { this.setTab = t.dataset.t; return dr(); } const b = e.target.closest('.seg button'); if (!b) return; const k = b.dataset.k, v = b.dataset.v;
        if (k === 'q' && S.q !== v) { S.q = v; S.auto = false; G.setQuality(v); } if (k === 'lang') { S.lang = v; this.cache = {}; this.money(); } if (k === 'vtone') { S.vtone = v; G.sample(); } if (k === 'surr' || k === 'glance' || k === 'hz') S[k] = v; if (k === 'time') G.setTime(TIMES[v].hour);
        if (k === 'wx') { G.sky.set(v, true); G.multi.wish({ w: v }); } if (k === 'season') { S.season = v; G.multi.wish({ s: v }); G.seasons(); } G.persist(); dr();
      };
      this.back(s, back);
    }; dr();
  }
  keys(back) { openControls(this, back, coarse ? 'pad' : 'keys'); }
  pads(back) { openControls(this, back, 'pad'); }
  stall(st, buy) { const G = this.G, s = this.open(`<h2>${esc(this.lang() === 'en' ? st.spec.en : st.spec.gu)}</h2><div class="rows">${st.spec.menu.map((m, i) => `<button class="row" data-i="${i}" ${G.life.can(m.price) ? '' : 'disabled'}><span>${this.t(m, '')}</span><span class="p">$${m.price}</span></button>`).join('')}</div>`, () => G.play()); s.onclick = e => { const b = e.target.closest('.row'); if (!b) return; this.close(); buy(st.spec.menu[b.dataset.i]); }; this.back(s, () => {}); }
  full(back) { openBigMap(this, back); }
}
