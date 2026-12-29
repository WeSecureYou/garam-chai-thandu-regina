import { LEAN } from './lean.js';
import { encounterHint } from './encounters.js';
import { groupStatus } from './group-status.js';
import { Passenger } from './passenger.js';
import { Gauges, needsHTML, driveHTML } from './gauges.js';
import { fit } from './lines.js';
import { WEATHER } from './sky.js';
import { SEASONS, YEAR } from './season.js';
import { UI, MISSIONS } from './story.js';
import { placeName } from './missions.js';
import { home, icon } from './menu.js';
import './sheets.css';
import { TIMES, periodAt } from './daylight.js';
import { TOUCH_HTML } from './touch.js';
import { openBigMap } from './bigmap.js';
import { keyName, codeFromShort } from './keys.js';
import { openControls } from './controls.js';
const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
export const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.200l2.900 6.100 6.700.900-4.900 4.600 1.200 6.600L12 17.200l-5.900 3.200 1.200-6.600-4.900-4.600 6.700-.900z" fill="currentColor"/></svg>';
export const TONES = [['natural', 'કુદરતી', 'Natural'], ['warm', 'ઊંડો', 'Warm'], ['bright', 'તીણો', 'Bright'], ['radio', 'રેડિયો', 'Radio']];
// key names mean nothing on a phone, so they are replaced or left out there
const localTest = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && !!new URLSearchParams(location.search).get('q');
const coarse = matchMedia('(pointer:coarse)').matches;
const cut = s => String(s).replace(/\s*\[(?:[A-Z]|Space(?:\s*\/\s*Click)?)\]/g, '').replace(/  +/g, ' ').trim();
const touchify = s => cut(s).replace(/\btap Space\b/gi, 'tap Drift').replace(/\bSpace\b/g, 'Drift').replace(/\bW A S D\b/g, 'the stick').replace(/\bY\s*\/\s*N\b/g, 'Answer / Decline');
const tap = o => coarse ? { ...o, gu: touchify(o.gu), en: touchify(o.en) } : o;
export class Hud {
  constructor(G) {
    // Rebuilding a panel can leave focus on body. Catch Tab there too.
    document.addEventListener('keydown', e => {
      if (e.key !== 'Tab' || e.defaultPrevented || !this.sheet?.isConnected) return;
      const root = this.sheet.querySelector('[role="dialog"]') || this.sheet;
      const nodes = [...root.querySelectorAll('button,input,textarea,a[href],select,summary,[tabindex]')]
        .filter(q => q.tabIndex >= 0 && !q.matches(':disabled') && !q.closest('[inert]') && q.getClientRects().length);
      const i = nodes.indexOf(document.activeElement);
      if (i < 0 || (e.shiftKey ? i === 0 : i === nodes.length - 1)) {
        e.preventDefault();
        (nodes[e.shiftKey ? nodes.length - 1 : 0] || this.sheet).focus();
      }
    }, true);
    for (const event of ['offline', 'online']) addEventListener(event, () => {
      this.connection();
      if (event === 'online' && G.cloud?.tok) G.cloud.refresh().then(() => {
        if (this.sheet?.querySelector('.home')) this.title(!G.playing);
        else this.connection();
      });
    });
    this.G = G; const ui = this.ui = document.getElementById('ui'); ui.innerHTML = `<div id="frost"></div><div id="hurt"></div><div id="mini"><canvas></canvas></div>
    ${needsHTML}
    <div id="top"><div id="cash"></div><div id="gain"></div><div id="clock"></div><div id="net"></div><div id="stars">${STAR.repeat(5)}</div></div><div id="obj"></div><div id="sub"></div><div id="choose"></div><div id="prompt" hidden></div>${driveHTML}<div id="radio" hidden></div><div id="street"></div><div id="nav"></div><button id="trip"></button><div id="toast" hidden></div>
    ${TOUCH_HTML}`;
    for (const k of ['mini', 'hp', 'warm', 'food', 'nrg', 'cash', 'gain', 'clock', 'stars', 'obj', 'sub', 'choose', 'prompt', 'speed', 'street', 'nav', 'trip', 'toast', 'frost', 'hurt', 'radio']) this[k + (k === 'gain' ? 'El' : '')] = ui.querySelector('#' + k); this.starEl = this.stars; this.starEl.hidden = true; this.stars = n => { this.starEl.hidden = !n; [...this.starEl.children].forEach((s, i) => s.classList.toggle('on', i < n)); }; this.mc = this.mini.querySelector('canvas'); this.sheet = null; this.cache = {}; this.gauges = new Gauges(this);
    this.passenger = new Passenger(G, ui);
    this.doors = $('<button id="doors" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg><kbd></kbd></button>');
    (coarse ? ui.querySelector('#tm') : this.speed).append(this.doors);
    this.doors.onclick = () => { if (!G.paused && !G.typing && !G.dying) this.toggleDoors(); };
    this.notes = $('<div id="notes" aria-live="polite"></div>'); document.body.append(this.notes);
  }
  lang() { return this.G.set.lang; }
  // people call the player by the name of the character they picked
  me(o) { const G = this.G; o = fit(o, G); if (!o || !G.set.char || !/જીગ|Jigo/.test(o.gu + o.en)) return o; const g = G.myName('gu'), e = G.myName('en'); return { ...o, gu: String(o.gu).replace(/જીગો(ભાઈ)?/g, g), en: String(o.en).replace(/Jigo(bhai)?/g, e) }; }
  t(o, sep = '<br>') { o = this.me(tap(o)); const l = o.gu === o.en ? 'en' : this.lang(); return l === 'en' ? esc(o.en) : l === 'gu' ? esc(o.gu) : esc(o.gu) + sep + '<small>' + esc(o.en) + '</small>'; }
  put(k, v, el = this[k]) { if (this.cache[k] !== v) { this.cache[k] = v; el.innerHTML = v; } }
  cool(v) { if (this._c !== v) { this._c = v; this.starEl.classList.toggle('cool', v); } }
  money(d) { const L = this.G.life, s = L?.s; this.put('cash', `<b>${this.G.save.cash < 0 ? '−' : ''}$${Math.abs(Math.floor(this.G.save.cash)).toLocaleString('en-CA')}</b>${s?.bank ? `<span>${esc(L.bank.short)} $${Math.floor(s.chq).toLocaleString('en-CA')}</span>` : ''}`); if (d) this.gain(d); }
  gain(d, label = '') {
    this.money();
    d = Math.round(d * 100) / 100;
    const amount = `${d > 0 ? '+' : '−'}$${Math.abs(d).toLocaleString('en-CA')}${label ? ' ' + label : ''}`;
    this.note({ gu: amount, en: amount, payment: true }, d > 0 ? 'ok' : 'msg');
  }
  note(o, k = 'ok') {
    if (o.en === 'Reconnecting…') this.G.cloud?.badge();
    const queue = this.pendingNotes ||= [];
    // Connection and latch state can change again before a queued notice appears.
    const transient = o.stop || o.en === 'Reconnecting…' || /^Doors (locked|unlocked)$/.test(o.en);
    if (transient || (this.currentNote?.transient && !this.currentNote.o.stop)) {
      clearTimeout(this.noteTimer);
      this.currentNote = null;
      this.notes.querySelector('.nt')?.remove();
      for (let i = queue.length - 1; i >= 0; --i) if (queue[i].transient) queue.splice(i, 1);
    }
    // Discard superseded feedback, but retain distinct events during a call or invitation.
    if (!o.payment && (queue.at(-1) || this.currentNote)?.o.en === o.en) return;
    if (queue.length >= 4) queue.shift();
    const message = { o, k, transient, until: performance.now() + (transient ? 3000 : 15000) };
    if (transient) queue.unshift(message);
    else queue.push(message);
    if (!this.currentNote) this.nextNote();
  }
  nextNote() {
    clearTimeout(this.noteTimer);
    const queue = this.pendingNotes;
    while (queue.length && queue[0].until < performance.now()) queue.shift();
    if (!queue.length) return;
    if (this.rescue || this.groups?.isConnected || this.G.phone?.el?.isConnected || this.G.inv?.cur || this.G.phone?.bell || this.G.calls?.c || !this.toast.hidden) {
      this.noteTimer = setTimeout(() => this.nextNote(), 300);
      return;
    }
    const { o, k } = this.currentNote = queue.shift();
    const n = $(`<div class="nt ${k}"><i>${{ ok: '<path d="M6 12l4 4 8-9"/>', warn: '<path d="M12 6v8M12 17.500v.5"/>', bad: '<path d="M7 7l10 10M17 7L7 17"/>', msg: '<path d="M4 6h16v10H10l-4 4v-4H4z"/>' }[k].replace(/^/, '<svg viewBox="0 0 24 24">') + '</svg>'}</i><p>${this.t(o)}</p></div>`);
    this.notes.replaceChildren(n);
    const finish = () => {
      if (!n.isConnected || n.classList.contains('out')) return;
      clearTimeout(this.noteTimer);
      n.classList.add('out');
      this.noteTimer = setTimeout(() => { n.remove(); this.currentNote = null; this.nextNote(); }, 250);
    };
    n.onpointerdown = e => {
      const y = e.clientY;
      n.setPointerCapture(e.pointerId);
      n.onpointermove = v => { n.style.transform = `translateY(${Math.min(8, v.clientY - y)}px)`; };
      n.onpointerup = n.onpointercancel = finish;
    };
    this.noteTimer = setTimeout(finish, Math.min(4600, 1900 + (o.en || '').length * 32));
  }
  nowPlaying(tr) { if (!tr?.t || this.groups?.isConnected || this.notes.querySelector('.nt:not(.now)')) return; const n = $(`<div class="nt now msg"><i>${tr.pic ? `<img src="${esc(tr.pic).replace(/"/g, '&quot;')}" alt="" style="width:30px;height:30px;border-radius:50%;object-fit:cover;display:block" onerror="this.remove()">` : '<svg viewBox="0 0 24 24"><path d="M9 17.5A2.8 2.8 0 1 1 6.2 14.7c.5 0 1 .1 1.4.3V4.8L20 2.5v12.7a2.8 2.8 0 1 1-2.8-2.8c.5 0 1 .1 1.4.3V5.6L9.6 7.3v10.2z" fill="currentColor"/></svg>'}</i><p>${esc(tr.t)}<small>${esc(tr.by || 'YouTube')} · YouTube</small></p></div>`); this.notes.replaceChildren(n); setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 300); }, 3000); }
  toggleDoors() {
    const G = this.G, car = G.player.car;
    if (!car || car.spec.twoWheeler || G.talk) return;
    car.doorsLocked = !car.doorsLocked;
    this.showDoors(car);
    G.sfx(car.doorsLocked ? 'thump' : 'tick');
    this.note(car.doorsLocked ? { gu: 'દરવાજા લૉક થયા', en: 'Doors locked' } : { gu: 'દરવાજા ખૂલ્યા', en: 'Doors unlocked' });
  }
  showDoors(car) {
    const button = this.doors;
    button.hidden = !car || !!car.spec.twoWheeler;
    if (button.hidden) return;
    const locked = !!car.doorsLocked;
    button.setAttribute('aria-pressed', String(locked));
    button.setAttribute('aria-label', this.lang() === 'en' ? 'Door lock' : 'દરવાજાનું લૉક');
    button.title = button.getAttribute('aria-label');
    button.querySelector('path').setAttribute('d', locked ? 'M8 10V7a4 4 0 0 1 8 0v3M12 14v3' : 'M8 10V7a4 4 0 0 1 8 0M12 14v3');
    if (!coarse) button.lastElementChild.textContent = keyName('KeyO');
  }
  // Teach acceleration before offering an optional fare on the first outing.
  coach() {
    const G = this.G, P = G.player, drive = !!P.car;
    if (G.talk || G.dying || G.inside || G.entry.mine || G.race.on || P.ride || G.plane.on || G.phone.el?.isConnected) return false;
    if (drive && (G.pad?.gas || G.pad?.brake || G.keys.KeyW || G.keys.KeyS || Math.abs(P.car.speed) > 1)) this.learn = false;
    if (!drive && (G.stick || G.keys.KeyW || G.keys.KeyA || G.keys.KeyS || G.keys.KeyD || Math.hypot(P.vx, P.vz) > .5)) this.walked = true;
    if (!this.learn || (!drive && this.walked) || this.subT > 0 || !this.toast.hidden || G.inv.cur) return false;
    const mode = [drive, this.lang(), G.set.pad?.left].join('/');
    if (this.tip !== mode) {
      this.tip = mode;
      const left = G.set.pad?.left;
      const copy = drive ? { gu: 'ગેસ દબાવી રાખો', en: 'Hold Gas to drive' }
        : left ? { gu: 'જમણી સ્ટિક ખેંચો', en: 'Drag the right stick to walk' }
        : { gu: 'ડાબી સ્ટિક ખેંચો', en: 'Drag the left stick to walk' };
      this.tipText = coarse ? this.t(copy, '<br>') : (drive ? ['W'] : ['W','A','S','D']).map(k => `<kbd>${esc(keyName('Key' + k))}</kbd>`).join('') +
        this.t(drive ? { gu: 'ગાડી ચલાવો', en: 'Drive' } : { gu: 'ચાલો', en: 'Move' }, ' / ');
    }
    this.put('prompt', this.tipText);
    this.prompt.hidden = false;
    return true;
  }
  tick(dt) {
    const G = this.G, P = G.player, s = G.sky, L = G.life, h = Math.floor(s.time), m = Math.floor(s.time % 1 * 60), m5 = m - m % 5, c = this.lang();
    if (this.driverCar !== P.car) { this.driverCar = P.car; this.showDoors(P.car); }
    if ((G.inv?.waitForGrid || G.multi?.lobby || G.multi?.sentInv?.size || this.groups?.isConnected) && (this.groupT = (this.groupT || 0) - dt) <= 0) {
      this.groupT = .25;
      const status = groupStatus(G, performance.now());
      if (status) {
        const box = this.groups ||= $('<div id="group-status"></div>');
        if (box.textContent !== status) box.textContent = status;
        if (!box.isConnected) this.notes.append(box);
      } else this.groups?.remove();
    }
    this.gauges.tick(dt);
    if (P.ride || !this.passenger.panel.hidden) this.passenger.update(dt);
    const fr = Math.max(0, 1 - P.warm / 38) * .95, frQ = fr < .002 ? 0 : Math.round(fr * 200) / 200;
    if (this._fr !== frQ) { this._fr = frQ; this.frost.style.opacity = frQ; }
    const hu = Math.max(0, P.hurtT) * .7, huQ = hu < .002 ? 0 : Math.round(hu * 200) / 200;
    if (this._hu !== huQ) { this._hu = huQ; this.hurt.style.opacity = huQ; }
    const ck = `${h}:${m5}|${c}|${s.temp}|${s.windchill}|${L.date.en}`;
    if (this._ck !== ck) { this._ck = ck; this.put('clock', `<b>${h}:${String(m5).padStart(2, '0')}</b><span>${esc(c === 'en' ? L.date.en : L.date.gu)}</span><span>${String(s.temp).replace('-', '−')}°C, ${c === 'en' ? 'feels' : 'લાગે'} ${String(s.windchill).replace('-', '−')}°</span>`); }
    const rn = G.tube.on ? '' : G.audio.radio?.nameGu || '', rH = !rn;
    if (this.radio.hidden !== rH) this.radio.hidden = rH;
    this.put('radio', esc(rn));
    if (this.subT > 0 && (this.subT -= dt) <= 0) this.put('sub', ''); G.pad?.update();
  }
  sub_(who, l, k) { l = this.me(l); if (k) this.subT = 0; const c = l.gu === l.en ? 'en' : this.lang(); this.put('sub', `<div class="w">${esc(who || '')}</div>${c !== 'en' ? `<div class="g">${esc(l.gu)}</div>` : ''}${c !== 'gu' ? `<div class="${c === 'en' ? 'g' : 'e'}">${esc(l.en)}</div>` : ''}${k ? `<div class="k">${coarse ? (c === 'en' ? 'Tap to continue' : 'આગળ વધવા ટેપ કરો') : `<kbd>${esc(keyName('KeyE'))}</kbd>${c === 'en' ? 'next' : 'આગળ'}`}</div>` : ''}`); }
  say(who, l, t = 3.6) { if (this.G.talk) return; this.sub_(who, l); this.subT = t; }
  objective(t, o, n) { t = this.me(t); o = this.me(o); const c = this.lang(); this.put('obj', o ? `${t ? `<div class="t">${esc(c === 'en' ? t.en : t.gu)}</div>` : ''}<div class="o">${esc(c === 'en' ? o.en : o.gu)}</div>${c === 'both' ? `<div class="e">${esc(o.en)}</div>` : ''}${n ? `<div class="n">${n}</div>` : ''}` : ''); }
  hint(k, o) {
    const G = this.G, advice = encounterHint(G);
    // Keep directions and chatter off the breath counter during an escape.
    const rescue = !!(G.player.car?.wet || G.water?.short);
    if (rescue !== this.rescue) {
      this.rescue = rescue;
      this.ui.classList.toggle('rescue', rescue);
      this.notes.classList.toggle('rescue', rescue);
    }
    // Spoken reactions share the compact prompt slot. Keep the action readable.
    const guiding = !G.talk && (!!advice || k === 'P');
    if (guiding !== this.guiding) {
      this.guiding = guiding;
      this.ui.classList.toggle('guiding', guiding);
    }
    if (advice !== null) {
      if (advice) this.put('prompt', esc(advice));
      if (this.prompt.hidden !== !advice) this.prompt.hidden = !advice;
      return;
    }
    // The vendor remains usable, but the job vehicle is the next action.
    const step = o?.optional && G.missions.cur?.s;
    if (step?.type === 'drive' && step.car && !G.player.car && !G.entry.mine) {
      if (G.nearCar() === step.car) {
        k = 'F';
        o = { gu: `${step.car.spec.gu}માં બેસો`, en: `Get in: ${step.car.spec.en}` };
      } else {
        this.put('prompt', this.lang() === 'en' ? 'Walk to the marked vehicle' : 'નિશાનવાળી ગાડી પાસે જાઓ');
        this.prompt.hidden = false;
        return;
      }
    }
    if (this.learn && (!o || o.optional || o === UI.pickupFare) && this.coach()) return;
    if (coarse && o === UI.pickupFare) o = { gu: 'મુસાફર માટે હૉર્ન વગાડો', en: 'Tap Horn to pick up a fare' };
    if (o) o = { gu: cut(o.gu), en: cut(o.en) }; if (!o) { if (!this.prompt.hidden) this.prompt.hidden = true; return; } const dc = codeFromShort(k), lbl = dc ? keyName(dc) : k; this.put('prompt', `<kbd data-k="${esc(dc || k)}">${esc(lbl)}</kbd>${esc(this.lang() === 'en' ? o.en : o.gu)}${this.lang() === 'both' && !coarse ? ' · ' + esc(o.en) : ''}`); this.prompt.hidden = false; }
  big(a, b, bad, t = 3.6) { a = this.me(a); this.toast.hidden = true; void this.toast.offsetWidth; this.toast.className = 'sh' + (bad ? ' bad' : ''); this.toast.innerHTML = `<div class="a">${esc(this.lang() === 'en' ? a.en : a.gu)}</div><div class="b">${b || ''}</div>`; this.toast.hidden = false; clearTimeout(this.bt); this.bt = setTimeout(() => this.toast.hidden = true, t * 1000); }
  close() { this.tip = null; this.showDoors(this.G.player.car); this.sheet?.remove(); this.sheet = null; this.bk = null; const f = this.onClose; this.onClose = null;
    const opener = this.opener; this.opener = null;
    f?.();
    if (!this.sheet && document.activeElement === document.body) {
      (opener?.isConnected && opener !== document.body ? opener : document.getElementById('c'))?.focus({ preventScroll: true });
    }
  }
  // a centred panel over the game; lock hides the close button until the task is finished
  card({ title, sub, body = '', close, cls = '', lock }) {
    const cancel = this.lang() === 'en' ? 'Close' : 'બંધ કરો';
    const s = this.raw(`<div class="card ${cls}" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <header><h3 id="dialog-title">${typeof title === 'string' ? esc(title) : this.t(title, '')}</h3>
        ${lock ? '' : `<button class="x" aria-label="${cancel}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`}
      </header>
      ${sub ? `<div class="sub">${sub}</div>` : ''}${body}</div>`, close || (() => this.G.play()));
    s.locked = lock;
    const x = s.querySelector('.x');
    if (x) x.onclick = () => this.close();
    s.onclick = e => { if (e.target === s && !lock) this.close(); };
    (x || s.querySelector('button:enabled'))?.focus({ preventScroll: true });
    return s;
  }
  raw(html, onClose) { const s = this.open(html, onClose); s.className = 'over'; return s; }
  escape(code) { const s = this.sheet; if (!s) return; if (s._esc?.(code)) return; if (this.bk?.isConnected) this.bk.click(); else if (s.locked) return; else if (s.className === 'over') this.close(); }
  open(html, onClose) {
    if (!this.sheet) this.opener = document.activeElement;
    this.sheet?.remove();
    document.documentElement.lang = this.lang() === 'en' ? 'en' : 'gu';
    const s = this.sheet = $(`<div class="sheet" tabindex="-1">${html}</div>`);
    document.body.append(s); this.onClose = onClose; this.bk = null;
    this.G.unlock();
    s.focus({ preventScroll: true });
    queueMicrotask(() => {
      if (s.isConnected && document.activeElement === s) {
        [...s.querySelectorAll('button:enabled')].find(q => q.getClientRects().length)?.focus({ preventScroll: true });
      }
    });
    return s;
  }
  requireAccount() {
    const C = this.G.cloud;
    if (localTest || (C.tok && C.named)) return true;
    if (!this.sheet?.classList.contains('access') || this.sheet.querySelector('.accountLinks')) {
      C.account(undefined, C.lapsed ? { gu:'સેશન પૂરું થયું. ફરી સાઇન ઇન કર.', en:'Session expired. Sign in again.' } : null);
    }
    return false;
  }
  connection() {
    const G = this.G, C = G.cloud, status = this.sheet?.querySelector('.connectivity');
    if (!C) return;
    if (C.lapsed && !this.sheet?.querySelector('.ac')) return this.requireAccount();
    if (!status) return;
    const en = this.lang() === 'en', offline = navigator.onLine === false || (C.named && !C.known && C.checked) || performance.now() < C.off;
    status.textContent = !offline ? '' : C.named && C.tok
      ? (en ? 'Offline. You can play solo. Saves stay on this device until you reconnect.' : 'ઑફલાઇન. એકલા રમી શકાશે. ફરી જોડાય ત્યાં સુધી ગેમ અહીં સેવ થશે.')
      : (en ? 'Can’t reach the server. Reconnect to sign in.' : 'સર્વર સાથે જોડાણ નથી. સાઇન ઇન કરવા ફરી જોડાઓ.');
    const count = this.sheet.querySelector('.onlineCount');
    if (count && offline && !G.multi.on) count.textContent = en ? 'Server offline' : 'સર્વર ઑફલાઇન';
  }
  title(first) {
    if (!this.requireAccount()) return;
    home(this, first);
    this.connection();
  }
  m(o) { const l = this.lang(); return l === 'en' ? esc(o.en) : esc(o.gu) + (l === 'both' ? `<small>${esc(o.en)}</small>` : ''); }
  back(s, fn) { const b = $(`<button class="back">${esc(this.lang() === 'en' ? UI.back.en : UI.back.gu)}</button>`); b.onclick = () => { this.close(); fn(); }; s.append(b); this.bk = b; }
  missions(back) {
    const G = this.G, next = G.missions.next(), en = this.lang() === 'en';
    const done = MISSIONS.filter(m => G.save.done.includes(m.id));
    const row = m => `<button class="row" data-i="${MISSIONS.indexOf(m)}"><span>${this.t(m, '')}</span><span class="p">$${m.reward}</span></button>`;
    const s = this.open(`<header><h2>${en ? UI.missions.en : UI.missions.gu}</h2>
      <span>${done.length} / ${MISSIONS.length}</span></header>
      ${next ? `<section><h3>${this.t(next, '')}</h3>
        <p>${this.t(placeName(next.placeAt), '')}</p>
        <button class="u-btn main" data-i="${MISSIONS.indexOf(next)}">${en ? 'Show route' : 'રસ્તો બતાવો'}</button>
        <span>${en ? 'Reward' : 'ઇનામ'} $${next.reward}</span></section>` : ''}
      ${done.length ? `<details ${next ? '' : 'open'}><summary>${en ? 'Completed' : 'પૂરાં થયાં'} (${done.length})</summary>
        <div class="rows">${done.map(row).join('')}</div></details>` : ''}`);
    s.classList.add('briefing');
    this.back(s, back);
    s.querySelector('header').prepend(this.bk);
    s.onclick = e => {
      const button = e.target.closest('[data-i]');
      if (!button) return;
      G.audio.unlock(); this.close(); G.play(); G.missions.goTo(MISSIONS[button.dataset.i]);
    };
  }
  qualityNote() {
    const en = this.lang() === 'en';
    return LEAN ? (en ? 'Changes apply immediately.' : 'ફેરફાર તરત લાગુ થશે.')
      : (en ? 'The game reloads at this spot.' : 'ગેમ અહીં જ ફરી લોડ થશે.');
  }
  settings(back) {
    const G = this.G, S = G.set, u = UI, seg = (k, l, opts, v) => `<div class="row"><span>${this.t(l, '')}${k === 'q' ? `<small>${this.qualityNote()}</small>` : ''}</span><span class="seg">${opts.map(([id, t]) => `<button data-k="${k}" data-v="${id}" aria-pressed="${id === v}" class="${id === v ? 'on' : ''}">${esc(t)}</button>`).join('')}</span></div>`;
    const vol = (k, gu, en, d, lo = 0, hi = 1) => `<label class="row vol"><span>${this.t({ gu, en }, '')}</span><input type="range" min="${lo}" max="${hi}" step=".05" value="${S[k] ?? d}" data-v="${k}"><b>${Math.round((S[k] ?? d) * 100)}</b></label>`;
    const s = this.open('<header><h2></h2></header><nav class="tabs"></nav><div class="rows"></div>');
    s.classList.add('set');
    this.back(s, back);
    s.querySelector('header').prepend(this.bk);
    const tabs = s.querySelector('.tabs'), rows = s.querySelector('.rows');
    const dr = (key, value) => {
      const en = this.lang() === 'en', n = o => en ? o.en : o.gu, yn = [['on', n({ gu: 'ચાલુ', en: 'On' })], ['off', n({ gu: 'બંધ', en: 'Off' })]], tab = this.setTab ||= 'pic';
      const T = {
        pic: [{ gu: 'દેખાવ', en: 'Picture' }, () => seg('q', u.quality, [['auto', n({ gu: 'આપમેળે', en: 'Auto' })], ['low', en ? u.qualityLow.en : 'ઓછું'], ['med', en ? u.qualityMedium.en : 'મધ્યમ'], ['high', en ? u.qualityHigh.en : 'ઊંચું']], S.auto ? 'auto' : S.q) + seg('hz', { gu: 'સ્મૂધનેસ', en: 'Frame rate' }, [['120', '120'], ['60', '60']], S.hz || '120') + vol('mblur', 'ઝડપનો બ્લર', 'Motion blur', coarse ? .35 : .6) + seg('cinema', { gu: 'સિનેમેટિક કેમેરા', en: 'Cinematic camera' }, yn, S.cinema || 'on') + seg('lang', u.subtitles, [['both', 'ગુજ + En'], ['gu', 'ગુજરાતી'], ['en', 'English']], S.lang)],
        snd: [{ gu: 'અવાજ', en: 'Sound' }, () => vol('vol', 'કુલ અવાજ', 'Everything', .75) + vol('fx', 'ગાડીઓ, હોર્ન અને રસ્તો', 'Cars, horns and streets', .8) + vol('radio', 'રેડિયો અને YouTube', 'Radio and YouTube', .8) + vol('music', 'પાછળનું સંગીત', 'Background score', .7) + vol('vox', 'પાત્રોના અવાજ', 'Character voices', 1)],
        car: [{ gu: 'ગાડી', en: 'In the car' }, () => vol('seat', 'સીટની ઊંચાઈ', 'Seat height', .5) + seg('glance', { gu: 'વળાંકમાં નજર', en: 'Look into turns' }, yn, S.glance || 'on') + seg('surr', { gu: '3D સરાઉન્ડ', en: '3D surround' }, yn, S.surr || 'on') + vol('bass', 'બાસ', 'Bass', .6)],
        vox: [{ gu: 'બોલી', en: 'Voices' }, () => vol('vspd', 'બોલવાની ઝડપ', 'Speaking speed', .8, .6, 1.3) + vol('vpit', 'અવાજ ઊંચો કે જાડો', 'Voice pitch', 1, .8, 1.25) + seg('vtone', { gu: 'અવાજનો રંગ', en: 'Voice tone' }, TONES.map(([k, gu, e]) => [k, n({ gu, en: e })]), S.vtone || 'natural')],
        sky: [{ gu: 'દુનિયા', en: 'World' }, () => seg('time', { gu: 'સમય', en: 'Time of day' }, Object.entries(TIMES).map(([id, t]) => [id, n(t)]), periodAt(G.sky.time)) + seg('season', { gu: 'ઋતુ', en: 'Season' }, [['auto', n({ gu: 'આપમેળે', en: 'Auto' })], ...YEAR.map(k => [k, n(SEASONS[k])])], G.multi.on && G.multi.pick || S.season || 'auto') + seg('wx', u.weather, G.sky.kinds.map(k => [k, n(WEATHER[k])]), G.sky.kind)],
      };
      document.documentElement.lang = en ? 'en' : 'gu';
      this.bk.textContent = n(u.back);
      s.querySelector('h2').textContent = n(u.settings);
      tabs.innerHTML = Object.entries(T).map(([k, [l]]) =>
        `<button data-t="${k}" aria-pressed="${k === tab}" class="${k === tab ? 'on' : ''}">${esc(n(l))}</button>`).join('');
      const scroll = key ? rows.scrollTop : 0;
      rows.innerHTML = T[tab][1]();
      rows.scrollTop = scroll;
      const focus = key && [...rows.querySelectorAll('button')].find(b => b.dataset.k === key && b.dataset.v === value);
      const target = focus || tabs.querySelector('.on');
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    dr();
    s.oninput = e => { const k = e.target.dataset.v; if (!k) return; S[k] = +e.target.value; if (k === 'vox') S.voice = S.vox > 0; e.target.nextElementSibling.textContent = Math.round(S[k] * 100); G.levels(); G.persist(); };
    s.onchange = e => { if (/^v(spd|pit|ox)$/.test(e.target.dataset.v)) G.sample(); };
    s.onclick = e => {
      const t = e.target.closest('[data-t]'); if (t) { this.setTab = t.dataset.t; return dr(); } const b = e.target.closest('.seg button'); if (!b) return; const k = b.dataset.k, v = b.dataset.v;
      if (k === 'q') {
        S.auto = v === 'auto';
        if (!S.auto && S.q !== v) return G.pickQuality(v);
      }
      if (k === 'lang') { S.lang = v; this.cache = {}; this.money(); } if (k === 'vtone') { S.vtone = v; G.sample(); } if (k === 'surr' || k === 'glance' || k === 'hz' || k === 'cinema') S[k] = v; if (k === 'time') G.setTime(TIMES[v].hour);
      if (k === 'wx') { G.sky.set(v, true); G.multi.wish({ w: v }); } if (k === 'season') { S.season = v; G.multi.wish({ s: v }); G.seasons(); } G.persist(); dr(k, v);
    };

  }
  keys(back) { openControls(this, back, coarse ? 'pad' : 'keys'); }
  pads(back) { openControls(this, back, 'pad'); }
  stall(st, buy) {
    const G = this.G, en = this.lang() === 'en';
    const row = (item, i) => {
      const can = G.life.can(item.price);
      const effect = en ? `Warmth +${item.warm}, health +${item.heal}` : `ગરમી +${item.warm}, તબિયત +${item.heal}`;
      return `<button class="row" data-i="${i}" ${can ? '' : 'disabled'}>
        <span>${this.t(item, '')}<small>${can ? effect : en ? 'Not enough money' : 'પૈસા ઓછા છે'}</small></span>
        <span class="p">$${item.price}</span></button>`;
    };
    const s = this.open(`<header><h2>${esc(en ? st.spec.en : st.spec.gu)}</h2></header>
      <div class="rows">${st.spec.menu.map(row).join('')}</div>`, () => G.play());
    s.classList.add('order');
    this.back(s, () => {});
    s.querySelector('header').prepend(this.bk);
    s.onclick = e => {
      const b = e.target.closest('.row');
      if (!b || b.disabled) return;
      this.close(); buy(st.spec.menu[b.dataset.i]);
    };
  }
  full(back) { openBigMap(this, back); }
}
