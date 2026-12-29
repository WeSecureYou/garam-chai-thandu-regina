import { bakaView, mountBaka, askBaka, clearBaka } from './baka.js';
import { answers } from './talk.js';
// The phone: warm, colourful, living pocket device on a -30° Regina street.
import { JOBS, HOMES, BAKA_AI, CREW, PREP, CARDS, LADDERS, PROMO } from './lifedata.js';
import { MISSIONS } from './story.js';
import { VEHICLES } from './vehicles.js';
import { BANKS, STOCKS, UNITS, SITES, BILL, COURSES, WEIGHT, money } from './life.js';
import { parseLink } from './radio.js';
import { musicView, musicDo } from './music.js';
import { X } from './lifeui.js';
import { esc, TONES } from './hud.js';
import { pick, clamp } from './actors.js';
import { PN } from './missions.js';
import { keyName } from './keys.js';
import { LOGO } from './logos.js';
import { saskTelSvg } from './sasktel.js';
import { DOING } from './friends.js';
import { CONVOS, SMALL } from './talkdata.js';
import { Face } from './face.js';
import { QUICK } from './multi.js';
import { CLASS as UBER_CLASS } from './uber.js';
import { dist as navDist, mins as navMins } from './nav.js';
import {
  paintWall,
  keepPhoto,
  ownWall,
  WALLS,
  queueVehicleThumbs,
  drawFriendsTileMap,
  appIconSpec,
  DEF_CAR_COL,
  FOOD_PHOTOS,
  getFaceUrl,
  requestFace,
  UI_IC,
  weatherGlyph,
} from './phoneart.js';
import { enter, ping, railLight, dragStrip } from './phonefx.js';

const I = {
  dials: 'M5 4v7M5 15v5M12 4v3M12 11v9M19 4v9M19 17v3M5 11a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 13a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  tune: 'M14.5 4.5a4.5 4.5 0 0 0-5.7 5.7L3.5 15.5a2 2 0 0 0 0 3l1.5 1.5a2 2 0 0 0 3 0l5.3-5.3a4.5 4.5 0 0 0 5.7-5.7L16 12l-3-1-1-3z',
  race: 'M5 21V4h14v10H5M5 9h14M9.7 4v10M14.4 4v10',
  plane: 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z',
  map: 'M9 4L4 6v14l5-2 6 2 5-2V4l-5 2zM9 4v14M15 6v14',
};
const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${I[k]}"/></svg>`;
const L_ = k => `<svg viewBox="0 0 24 24" class="lg"><path d="${LOGO[k].d}"/></svg>`;
export const SYS = {
  phone: '<svg viewBox="0 0 24 24" class="lg"><path d="M6.6 2.8c.7-.5 1.7-.4 2.2.4l1.9 2.7c.5.7.4 1.6-.2 2.2L9.2 9.4c.9 2 2.8 4 5 5.2l1.4-1.3c.6-.6 1.5-.7 2.2-.2l2.7 1.9c.8.5.9 1.5.4 2.2-1.2 1.9-2.7 3-4.6 2.7C10 18.9 4.9 13.6 4 7.3c-.2-1.8.9-3.3 2.6-4.5z"/></svg>',
  video: '<svg viewBox="0 0 24 24" class="lg"><path d="M4.5 6h8.7c1.5 0 2.5 1 2.5 2.5v7c0 1.5-1 2.5-2.5 2.5H4.5C3 18 2 17 2 15.5v-7C2 7 3 6 4.5 6zM17 10.3l3.7-2.8c.6-.4 1.3 0 1.3.7v7.6c0 .7-.7 1.1-1.3.7L17 13.7z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="8" stroke-width="2.6"/><circle cx="12" cy="12" r="2.4" stroke-width="1.8"/><path d="M12 9.6V4M14.1 13.2l4.8 2.8M9.9 13.2L5.1 16" stroke-width="1.8"/><circle cx="12" cy="12" r="10" stroke-width="1.7" stroke-dasharray="2 2.2"/></svg>',
  find: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9.2" stroke-width="2.4"/><circle cx="12" cy="12" r="5.3" stroke-width="2.2" opacity=".75"/><circle cx="12" cy="12" r="1.9" fill="#0a84ff" stroke="#fff" stroke-width="1.4"/></svg>',
  heart: '<svg viewBox="0 0 24 24" class="lg"><path d="M16.5 5c-1.7 0-3 .9-3.9 2.2C11.7 5.9 10.4 5 8.7 5 6 5 4 7.1 4 9.8c0 4.5 4.6 7.5 8.6 10 4-2.5 8.6-5.5 8.6-10C21.2 7.1 19.2 5 16.5 5z"/></svg>',
  game: '<svg viewBox="0 0 24 24" class="lg"><circle cx="8" cy="8.5" r="5" fill="#ff5f8f"/><circle cx="16.5" cy="8" r="3.8" fill="#5fd0ff"/><circle cx="15" cy="16" r="5" fill="#ffc53d"/><circle cx="7.5" cy="16.5" r="3.4" fill="#69db7c"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" class="lg"><rect x="3.5" y="5" width="17" height="5" rx="1.6" fill="#3b9cff"/><rect x="3.5" y="8" width="17" height="5" rx="1.6" fill="#ffb02e"/><rect x="3.5" y="11" width="17" height="5" rx="1.6" fill="#46c263"/><path d="M3.5 13.5h5c.6 1.7 1.9 2.5 3.5 2.5s2.9-.8 3.5-2.5h5V18c0 1-.7 1.7-1.7 1.7H5.2c-1 0-1.7-.7-1.7-1.7z" fill="#e9e6df"/></svg>',
};

const APPS = [
  ['bank', 'Bank'], ['ride', 'Uber'], ['eats', 'DoorDash'],
  ['garage', 'SGI'], ['showroom', 'Showroom'], ['tune', 'Tuning'], ['race', 'Races'],
  ['jobs', 'Indeed'], ['homes', 'Kijiji'], ['invest', 'Wealthsimple'], ['compute', 'NVIDIA'],
  ['mapp', 'Maps'], ['news', 'CBC News'], ['bills', 'Wallet'],
  ['find', 'Find My'], ['street', 'Street'], ['air', 'Flights'], ['crew', 'Crew'],
  ['ai', 'બકાAI'], ['missions', 'Missions'], ['learn', 'Sask Poly'], ['multi', 'Game Center'],
  ['me', 'Health'], ['set', 'Settings'],
];
const DOCK = [['calls', 'Phone'], ['face', 'FaceTime'], ['msgs', 'WhatsApp'], ['radio2', 'Music']];
const NET = new Set(['msgs', 'jobs', 'homes', 'invest', 'compute', 'eats', 'ride', 'news', 'learn', 'face', 'multi']);
const BRAND = {
  jobs: ['indeed', 'indeed'],
  homes: [0, 'kijiji'],
  invest: [0, 'Wealthsimple'],
  compute: ['nvidia', 'NVIDIA'],
  eats: ['doordash', 'DOORDASH'],
  news: ['cbc', 'NEWS'],
  radio: [0, 'YT Music'],
  learn: [0, 'Saskatchewan Polytechnic'],
};
const FACTOR = {
  p: [X('સમયસર ચૂકવણી', 'Payment history'), X('દરેક સ્ટેટમેન્ટ અને ભાડું તારીખ પહેલાં ભર.', 'Pay every statement and bill before the due date.')],
  u: [X('ક્રેડિટ વપરાશ', 'Credit used'), X('લિમિટના ૩૦%થી નીચે રાખ, ૧૦% નીચે સૌથી સારું.', 'Keep balances under 30% of your limits. Under 10% is best.')],
  l: [X('હિસ્ટ્રીની લંબાઈ', 'Length of history'), X('જૂનું કાર્ડ બંધ ન કર. સમય સાથે વધે છે.', 'Keep your oldest card open. This grows with time.')],
  m: [X('ક્રેડિટના પ્રકાર', 'Credit mix'), X('કાર્ડ, ગાડી લોન, ભાડું રિપોર્ટિંગ: થોડી વિવિધતા મદદ કરે.', 'A card, a car loan and rent reporting together help a little.')],
  n: [X('નવી અરજીઓ', 'New credit checks'), X('થોડા સમયમાં બહુ અરજી ન કર.', 'Do not apply for many things at once.')],
};
const firm = (n, h) => n === 'SaskTel' ? saskTelSvg(h) : esc(n);
const chev = '<svg viewBox="0 0 12 20"><path d="M10 2L2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const bars = '<svg viewBox="0 0 66 14" class="sig"><rect x="0" y="9" width="3.2" height="5" rx="1"/><rect x="5" y="6.5" width="3.2" height="7.5" rx="1"/><rect x="10" y="3.5" width="3.2" height="10.5" rx="1"/><rect x="15" y="0" width="3.2" height="14" rx="1"/><path d="M31 3.2c3 0 5.7 1.2 7.7 3.1l1.3-1.4C37.7 2.7 34.5 1.3 31 1.3s-6.7 1.4-9 3.6l1.3 1.4c2-1.9 4.7-3.1 7.7-3.1zm0 4.3c1.8 0 3.4.7 4.6 1.8l1.3-1.4c-1.5-1.4-3.6-2.3-5.9-2.3s-4.4.9-5.9 2.3l1.3 1.4c1.2-1.1 2.8-1.8 4.6-1.8zM31 10c-1.1 0-2 .4-2.7 1.1L31 14l2.7-2.9C33 10.4 32.1 10 31 10z"/><rect x="44.7" y=".7" width="17.6" height="12.6" rx="3.6" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".55"/><rect x="46.5" y="2.5" width="14" height="9" rx="2.2"/><rect x="63.6" y="5" width="1.7" height="4" rx=".8" opacity=".6"/></svg>';

const firstGrapheme = str => {
  try {
    return [...new Intl.Segmenter('gu', { granularity: 'grapheme' }).segment(str || '?')][0]?.segment || '?';
  } catch { return (str || '?')[0]; }
};

// Character avatar: real cached lobby 3D portrait when available, colourful initial fallback
const av = (f, z = 44) => {
  const key = f?.look || f?.id || '';
  const url = key ? getFaceUrl(key) : null;
  const ini = esc(firstGrapheme(f?.gu || f?.en || '?'));
  const faceAttr = key ? ` data-face="${esc(key)}"` : '';
  return `<i class="av${url ? ' has-face' : ''}"${faceAttr} style="background:${f?.c || '#2f9e6e'};width:${z}px;height:${z}px;font-size:${Math.round(z * .42)}px">${url ? `<img src="${url}" alt="">` : ini}</i>`;
};

const hash4 = str => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return String(Math.abs(h) % 9000 + 1000);
};

// Pick the player's current/featured vehicle ID and colour for the Home live car tile
function featuredCar(G, s) {
  const c = G.player?.car || (G.homeCar && !G.homeCar.gone ? G.homeCar : null);
  if (c && VEHICLES[c.id]) return { id: c.id, col: c.color || DEF_CAR_COL[c.id] || '#e9ecee', live: c };
  const owned = s.cars?.find(k => VEHICLES[k]);
  if (owned) return { id: owned, col: DEF_CAR_COL[owned] || '#e9ecee', live: null };
  return { id: 'rickshaw', col: DEF_CAR_COL.rickshaw || '#198754', live: null };
}

export class Phone {
  constructor(G) { this.G = G; this.app = null; this.bell = null; this._lastOrigin = null; this._animCls = ''; }
  get touch() { return document.body.classList.contains('touch'); }
  get s() { return this.G.life.s; }
  get L() { return this.G.life; }
  t(o) { return this.G.hud.t(o, ''); }
  b(o) { o = this.G.hud.me(o); return this.G.hud.lang() === 'en' ? esc(o.en) : esc(o.gu); }

  // Populate any avatar placeholders with real lobby 3D portraits asynchronously
  hydrateFaces(root) {
    if (!root) return;
    root.querySelectorAll('.av[data-face]').forEach(el => {
      const k = el.dataset.face;
      const hit = getFaceUrl(k);
      if (hit) {
        if (!el.querySelector('img')) el.innerHTML = `<img src="${hit}" alt="">`;
        el.classList.add('has-face');
        return;
      }
      requestFace(this.G, k, url => {
        if (!el.isConnected) return;
        el.innerHTML = `<img src="${url}" alt="">`;
        el.classList.add('has-face');
      });
    });
  }

  open(app = null) {
    const G = this.G;
    if (G.dying || G.talk) return;
    const mine = G.own && this.touch;
    if (this.s.jail && mine) app = 'dials';
    else if (this.s.jail) return G.hud.note(X('ફોન કોન્સ્ટેબલે લઈ લીધો છે', 'The constable is holding your phone'), 'warn');
    this.app = app; this.arg = null; this._lastOrigin = null; this._animCls = '';
    const held = G.keys, s = G.hud.raw(`<div id="phone"><div class="ph"><div class="walls"><img alt=""><img class="soft" alt=""><i></i></div><div class="scr"></div><div class="foot"></div><div class="stat"><b></b><i class="cam-dot"></i>${bars}</div><button class="shut" aria-label="${this.b(X('બંધ કરો', 'Close'))}"><svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg></button><div class="nav"><button class="nb" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}</button><button class="bar" aria-label="${this.b(X('હોમ', 'Home'))}"><i></i>${UI_IC.house}<span>${this.b(X('હોમ', 'Home'))}</span></button></div></div></div>`, () => { this.hang(true); G.play(); });
    this.el = s; this.held = 0; this.drag(s); if (G.playing && !G.demo) { G.paused = false; G.keys = held; } // life goes on while you look at the phone, with your foot where it was
    s._esc = code => {
      if (code !== 'Escape') return false;
      const dismiss = s.querySelector('button[data-a="mus:shclose"]');
      if (dismiss) dismiss.click();
      else if (this.call) this.hang();
      else if (this.arg != null) this.do('back', []);
      else s.querySelector('.bar').click();
      if (s.isConnected && !s.contains(document.activeElement)) s.focus({ preventScroll: true });
      return true;
    };
    s.onclick = e => {
      if (e.target === s) return this.close();
      if (this.touch && G.player.car && e.target.closest('.shut')) return this.close();
      if (e.target.closest('.bar,.shut')) {
        if (this.call) return this.hang();
        if (this.app && !this.s.jail) {
          this._animCls = 'back-home'; ping(G, 'home');
          this.app = this.arg = null;
          this.render();
        } else this.close();
        return;
      }
      const wl = e.target.closest('[data-wall]');
      if (wl) { G.set.wall = wl.dataset.wall; G.persist(); ping(G, 'open'); paintWall(G, this.el); this.el.querySelectorAll('[data-wall]').forEach(q => q.classList.toggle('on', q === wl)); return; }
      const mv = e.target.closest('[data-sgm]');
      if (mv) { const R = this.el.querySelector('.sg-rail'); ping(G, 'tap'); return R.scrollBy({ left: +mv.dataset.sgm * (R.clientWidth - 20), behavior: 'smooth' }); }
      const sg = e.target.closest('[data-sg]');
      if (sg) { const R = this.el.querySelector('.sg-rail'), c = R.children[+sg.dataset.sg]; ping(G, 'tap'); return R.scrollTo({ left: c.offsetLeft - R.offsetLeft - 14, behavior: 'smooth' }); }
      const b = e.target.closest('[data-a],[data-hold]');
      if (b && !b.disabled) ping(G, b.dataset.a?.startsWith('app:') ? 'open' : 'tap');
      if (b?.dataset.a && !b.disabled) {
        if (b.dataset.a.startsWith('app:')) {
          const ph = this.el?.querySelector('.ph');
          if (ph) {
            const pr = ph.getBoundingClientRect(), br = b.getBoundingClientRect();
            this._lastOrigin = [
              Math.round((br.left + br.width / 2) - (pr.left + pr.width / 2)),
              Math.round((br.top + br.height / 2) - (pr.top + pr.height / 2)),
            ];
            this._animCls = 'open-app';
          }
        }
        const [f, ...a] = b.dataset.a.split(':');
        this.do(f, a);
      }
    };
    s.addEventListener('change', async e => {
      const f = e.target.id === 'wallpic' && e.target.files[0]; if (!f) return;
      const ok = await keepPhoto(f).catch(() => false); if (!ok) return G.hud.note(X('આ ફોટો ન ચાલ્યો, બીજો અજમાવ', 'That photo did not work, try another'), 'warn');
      G.set.wall = 'mine'; G.persist(); if (this.el?.isConnected) { paintWall(G, this.el); this.keep = 1; this.render(); }
    });
    s.addEventListener('input', e => {
      if (e.target.id === 'sgq') { this.sgq = e.target.value.slice(0, 40); return this.sgFind(); }
      if (e.target.dataset.r) return G.dials.slide(e.target);
      const k = e.target.dataset.v;
      if (k) {
        G.set[k] = +e.target.value; { const q = e.target; q.style.setProperty('--v', `${(q.value - q.min) / (q.max - q.min) * 100}%`); }
        if (k === 'vox') G.set.voice = G.set.vox > 0;
        G.levels();
        const n = e.target.nextElementSibling;
        if (n) n.textContent = Math.round(G.set[k] * 100);
        G.persist();
      }
      if (/^v(spd|pit)$/.test(k)) { clearTimeout(this.smp); this.smp = setTimeout(() => G.sample(), 350); }
      if (e.target.id === 'nick' && !G.dials.typed(e.target.value)) { G.set.name = e.target.value.slice(0, 14); G.persist(); }
    });
    paintWall(G, s);
    this._animCls = 'first';
    this.render();
    ping(G, 'rise');
    s.addEventListener('focusin', e => { if (e.target.closest('.wa .mine,.sg-find')) G.typing = true; });
    s.addEventListener('focusout', e => { if (e.target.closest('.wa .mine,.sg-find')) G.typing = false; });
    s.addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.closest('.wa .mine,.sg-find')) {
        e.stopPropagation(); e.preventDefault(); s.focus({ preventScroll: true });
      } else if (e.target.closest('.wa .mine')) e.stopPropagation(); });
    s.addEventListener('input', e => { const m = e.target.closest('.wa .mine'); if (m) { this.draft = e.target.value; if (/^p\d/.test(m.dataset.f)) G.calls.writing(m.dataset.f); } });
    s.addEventListener('submit', e => { const m = e.target.closest('.wa .mine'); if (!m) return; e.preventDefault(); const t = this.draft?.replace(/\s+/g, ' ').trim().slice(0, 200); if (!t) return; this.draft = ''; if (/^p\d/.test(m.dataset.f)) return void G.calls.text(m.dataset.f, t); G.typing = false; this.write(G.friends.by(m.dataset.f), X(t, t), -1); });
  }

  async write(f, l, i) {
    const G = this.G, T = G.friends, W = this.wait ||= {};
    if (W[f.id]) return 1;
    T.text(f.id, l, 1); W[f.id] = 1; (this.sug ||= {})[f.id] = null;
    const redraw = () => {
      if (this.el?.isConnected && this.app === 'msgs' && this.arg === f.id && !this.call) {
        const on = document.activeElement?.closest?.('.wa .mine');
        this.render();
        if (on) { const q = this.el.querySelector('.wa .mine input'); q?.focus(); q?.setSelectionRange(99, 999); }
      } else this.refresh();
    };
    redraw();
    const M = T.mind(f), w = M.who(), can = M.can(), t0 = performance.now();
    const log = T.thread(f.id).slice(-10).map(m => m.m ? { me: m.t.en } : { you: m.t.en });
    const r = await G.brain.ask({ who: w.who, now: can.length ? { ...w.now, can } : w.now, via: 'text', before: M.before, talk: log });
    setTimeout(() => {
      W[f.id] = 0;
      const here = this.app === 'msgs' && this.arg === f.id, D = f.data;
      if (r?.say) { this.sug[f.id] = r.a.length ? r.a.map(q => X(q.gu, q.en)) : null; T.bond(f, r.mood * 1.5); M.act(r.do); }
      T.text(f.id, r?.say || (i === 0 ? pick(D.at[f.join ? 'out' : f.act] || D.at.home) : pick(D.textback)), 0, here && this.el?.isConnected);
      G.sfx('phone');
      if (!this.el?.isConnected) G.hud.note(X(`${f.gu}: ${T.thread(f.id).at(-1).t.gu}`, `${f.en}: ${T.thread(f.id).at(-1).t.en}`), 'msg');
      redraw(); G.persist();
    }, Math.max(0, 900 - performance.now() + t0));
    return 1;
  }

  async shareHeist() {
    if (this.G.multi.on) return this.G.lobby.share(this.s.heist?.mode || 'loud');
    const G = this.G, M = G.multi, m = this.s.heist?.mode || 'loud';
    if (!M.on) { G.hud.note(X('રૂમ બને છે…', 'Creating a room…'), 'ok'); await M.host(); }
    if (!M.on) return;
    const u = `${location.origin}${location.pathname}?room=${M.code}&heist=${m}`;
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ url: u });
      else { await navigator.clipboard.writeText(u); G.hud.note(X('લિંક કૉપિ થઈ. મિત્રને મોકલ!', 'Link copied. Send it to a friend!'), 'ok'); }
    } catch { G.hud.note(X(`રૂમ કોડ: ${M.code}`, `Room code: ${M.code}`), 'ok'); }
    this.refresh();
  }

  close() { if (this.el?.isConnected) this.G.hud.close(); this.el = null; }
  refresh() {
    if (this.el?.isConnected && !this.call && document.activeElement?.tagName !== 'INPUT') {
      if (this.held || performance.now() - (this.scrolled || 0) < 700) {
        clearTimeout(this.later);
        this.later = setTimeout(() => this.refresh(), 800);
        return;
      }
      this.keep = 1;
      this.render();
    }
  }

  homeHtml(tm, bd) {
    const G = this.G, s = this.s, L = this.L, en = G.hud.lang() === 'en';
    const dayStr = en
      ? `${L.month[1]} ${L.dom}`
      : `${L.dom} ${L.month[0]}`;
    const street = this.streetName();
    const wxText = this.b(G.sky.info);
    const tempStr = `${String(G.sky.temp).replace('-', '−')}°`;
    const isNight = (G.sky?.time || 12) < 6.5 || (G.sky?.time || 12) > 19.5;
    const totals = L.totals();
    const bankBal = totals.chq + totals.sav;
    const hasBank = L.acctIds().length > 0;
    const moneyNum = hasBank ? money(Math.round(bankBal)) : money(Math.round(G.save.cash));
    const moneySub = hasBank
      ? `${esc(L.bank?.short || 'Bank')} · ${money(Math.round(G.save.cash))}`
      : this.b(X('રોકડ', 'Cash'));

    // Live ride tile data (real car + real SGI plate status)
    const ride = featuredCar(G, s);
    const rideSpec = VEHICLES[ride.id];
    const sgiBill = s.bills.find(b => b.k === 'sgi');
    const rideState = sgiBill
      ? this.b(X(`SGI બાકી ${money(sgiBill.a + sgiBill.fee)}`, `SGI due ${money(sgiBill.a + sgiBill.fee)}`))
      : ride.live?.plate
        ? esc(ride.live.plate)
        : this.b(s.cars.includes(ride.id) ? X('પ્લેટ ચાલુ', 'SGI active') : X('કાકાની ગાડી', 'Borrowed'));

    // Now playing tile (real radio or YouTube Music state)
    const stn = G.audio?.radio?.station;
    const yt = G.tube?.cur;
    const trackTitle = yt
      ? (G.tube.liveTitle || (en ? yt.t : yt.gu || yt.t) || 'YouTube Music')
      : stn
        ? (en ? stn.name : stn.nameGu || stn.name)
        : this.b(X('બજેલું નથી', 'YT Music'));
    const trackSub = yt
      ? this.b(X('હમણાં વાગે છે', 'Playing now'))
      : stn
        ? this.b(X('લાઇવ રેડિયો', 'Live radio'))
        : this.b(X('ગીત વગાડવા ટૅપ કરો', 'Tap to play'));

    // Next job / mission tile (real game objective or due shift)
    const curM = G.missions?.cur?.m || G.missions?.next?.();
    const jobTitle = curM
      ? this.b(curM)
      : L.due
        ? esc(L.job(L.due.id).employer)
        : this.b(X('બધાં મિશન પૂરાં', 'All caught up'));
    const jobSub = curM
      ? (G.missions?.cur ? this.b(X('ચાલુ મિશન', 'Active mission')) : `$${curM.reward} · ${this.b(X('આગળનું મિશન', 'Next mission'))}`)
      : L.due
        ? this.b(X('આજની શિફ્ટ', 'Shift waiting'))
        : this.b(X('મજા કરો', 'Free roam'));

    // Icon builder (circular ceramic-enamel medallions, NOT iOS squircles)
    const icon = ([k, n]) => {
      const spec = appIconSpec(k, k === 'bank' ? L.bank : null);
      const label = k === 'bank' && L.bank ? (L.bank.short || n) : n;
      const badge = bd[k] ? `<em>${bd[k]}</em>` : '';
      return `<button class="ap" data-a="app:${k}"><i class="med" style="background:${spec.bg};color:${spec.fg || '#fff'}">${spec.art}${badge}</i><span>${esc(label)}</span></button>`;
    };

    const extraApps = G.own && this.touch ? [['dials', 'Control']] : [];

    return `<div class="pg">
        <div class="lock-hero">
          <div class="clk-row">
            <time class="hero-clk">${tm}</time>
            <div class="clk-meta">
              <span class="clk-day">${esc(dayStr)}</span>
              <span class="clk-place">${UI_IC.pin}${esc(street)}</span>
            </div>
          </div>
        </div>
        <div class="bento">
          <button class="lt lt-map" data-a="app:find" aria-label="${this.b(X('મિત્રો શોધો', 'Find My'))}">
            <canvas class="lt-map-cv"></canvas>
            <span class="lt-pill">${this.b(X('લોકો', 'Friends'))}</span>
          </button>
          <button class="lt lt-wx${G.sky.temp <= 0 ? ' cold' : ''}${isNight ? ' night' : ''}" data-a="app:mapp" aria-label="${this.b(X('હવામાન', 'Weather'))}">
            <span class="lt-wx-top">${weatherGlyph(G.sky.kind, isNight)}<b>${tempStr}</b></span>
            <span class="lt-sub">${wxText}</span>
          </button>
          <button class="lt lt-cash${hasBank && L.bank ? ' has-bank' : ''}" data-a="app:bank" style="${hasBank && L.bank ? `--bc:${L.bank.c}` : ''}" aria-label="${this.b(X('બૅન્ક', 'Bank'))}">
            <span class="lt-k">${UI_IC.wallet}${hasBank ? esc(L.bank.short) : this.b(X('રોકડ', 'Cash'))}</span>
            <b class="lt-big">${moneyNum}</b>
            <span class="lt-sub">${hasBank ? `${this.b(X('રોકડ', 'Cash'))} ${money(Math.round(G.save.cash))}` : this.b(X('ખાતું ખોલાવો', 'Open a bank'))}</span>
          </button>
          <button class="lt lt-car" data-a="app:garage" aria-label="${this.b(X('ગાડીઓ', 'Garage'))}">
            <span class="lt-car-tx">
              <span class="lt-k">${this.b(X('તમારી ગાડી', 'Your ride'))}</span>
              <b>${esc(en ? rideSpec.en : rideSpec.gu)}</b>
              <span class="lt-plate${sgiBill ? ' due' : ''}">${rideState}</span>
            </span>
            <span class="lt-car-img"><img data-veh="${esc(ride.id)}" data-col="${esc(ride.col)}" alt=""></span>
          </button>
          <button class="lt lt-mus${stn || yt ? ' playing' : ''}" data-a="app:radio" aria-label="${this.b(X('સંગીત', 'Music'))}">
            <span class="lt-k">${UI_IC.play}${this.b(X('સંગીત', 'Audio'))}</span>
            <b class="lt-mid">${esc(trackTitle)}</b>
            <span class="lt-sub">${trackSub}</span>
          </button>
          <button class="lt lt-job" data-a="app:${curM ? 'missions' : 'jobs'}" aria-label="${this.b(X('આગળનું કામ', 'Next job'))}">
            <span class="lt-k">${UI_IC.clock}${this.b(X('આગલું', 'Up next'))}</span>
            <b class="lt-mid">${jobTitle}</b>
            <span class="lt-sub">${jobSub}</span>
          </button>
        </div>
        <div class="grid">${[...APPS, ...extraApps].map(icon).join('')}</div>
      </div>
      <div class="dock-blur"></div>
      <div class="dock">${DOCK.map(icon).join('')}</div>`;
  }

  render() {
    if (!this.el || this.call) return;
    const home = this.app && !(this.touch && this.G.player.car) && !this.s.jail;
    this.el.querySelector('.shut').setAttribute('aria-label', this.b(home ? X('હોમ', 'Home') : X('બંધ કરો', 'Close')));
    this.el.querySelector('.shut path').setAttribute('d', home ? 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' : 'M7 7l10 10M17 7L7 17');
    const G = this.G, s = this.s, h = G.sky.time;
    const tm = `${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`;
    this.el.querySelector('.stat b').textContent = tm;
    const el = this.el.querySelector('.scr'), y = el.scrollTop, pg = el.querySelector('.pg')?.scrollTop || 0, rail = el.querySelector('.sg-rail')?.scrollLeft || 0;
    const focused = document.activeElement;
    if (el.contains(focused)) queueMicrotask(() => {
      if (!el.isConnected || document.activeElement !== document.body) return;
      const action = focused.dataset.a;
      const same = action && [...el.querySelectorAll('button[data-a]')].find(q => q.dataset.a === action);
      (same || el.querySelector('button:enabled') || this.el).focus({ preventScroll: true });
    });
    const un = (G.calls.real ? 0 : s.msgs.filter(m => m.u).length) + G.calls.unread;
    const due = s.bills.filter(b => b.due <= s.d + 1).length;
    const iv = s.apps.filter(a => a.st === 'interview').length;
    const bd = { msgs: un, bills: due, jobs: iv, calls: s.missed || 0 };
    if (this.app === 'radio2') this.app = 'radio';

    const ph = this.el.querySelector('.ph');
    const bankAccent = this.app === 'bank' && this.L.bank ? (this.arg && this.L.acct(this.arg) ? this.L.bankBy(this.arg)?.c : this.L.bank.c) : '';
    if (bankAccent) ph.style.setProperty('--bank-c', bankAccent);
    else ph.style.removeProperty('--bank-c');

    // Open-from-icon / return-to-home transform animation (transform + opacity only)
    const anim = this._animCls;
    this._animCls = '';
    if (this._lastOrigin) {
      el.style.setProperty('--ox', `${this._lastOrigin[0]}px`);
      el.style.setProperty('--oy', `${this._lastOrigin[1]}px`);
    }

    const appCls = this.app ? `app a-${this.app}${this.arg !== null ? ' sub' : ''}` : 'homescr';
    el.className = `scr ${appCls}${anim ? ' ' + anim : ''}`;
    ph.className = 'ph ' + (this.app ? 'in-' + this.app : 'in-home') + (this.app && this.arg !== null ? ' deep' : '');

    ph.querySelector('.nav span').innerHTML = this.b(X('હોમ', 'Home'));
    if (!this.app) {
      el.innerHTML = this.homeHtml(tm, bd);
      if (this.keep) el.querySelector('.pg').scrollTop = pg;
      this.keep = 0;
      const mcv = el.querySelector('.lt-map-cv');
      if (mcv) requestAnimationFrame(() => drawFriendsTileMap(G, mcv));
      queueVehicleThumbs(G, el);
      if (anim === 'first') enter(el.querySelector('.pg'), 1);
      this.edges();
      return;
    }

    if (NET.has(this.app) && !this.L.online) {
      el.innerHTML = this.head('ઇન્ટરનેટ નથી', 'No internet') + `<p class="mut">${this.t(X('મોબાઇલ બિલ ભર્યું નથી એટલે ડેટા બંધ છે. Wallet માં જઈને ભર, અથવા ઘરના વાઇફાઇ પર આવ.', 'Your plan is unpaid, so data is off. Pay it in Wallet, or use the Wi-Fi at home.'))}</p><button class="cta" data-a="app:bills">${this.b(X('બિલ ભરો', 'Go to Wallet'))}</button>`;
      return;
    }

    const br = BRAND[this.app];
    const customHead = this.app === 'bank' || this.app === 'ride' || this.app === 'msgs';
    el.innerHTML = (br ? `<div class="brandbar">${this.arg !== null ? `<button class="bk" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}</button>` : ''}${br[0] ? L_(br[0]) : ''}<b>${br[1]}</b></div>` : this.arg !== null && !customHead ? `<button class="bk" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}<span>${this.b(X('પાછા', 'Back'))}</span></button>` : '') + this[this.app]();

    el.scrollTop = this.keep ? y : 0;
    if (rail) { const q = el.querySelector('.sg-rail'); if (q && this.keep) q.scrollLeft = rail; }
    if (!this.keep && !this.call) enter(el);
    this.keep = 0;
    if (this.app === 'ai') mountBaka(this);
    if (this.app === 'find') this.paint();
    if (this.app === 'race' && this.arg) { const c = el.querySelector('.crs'); if (c) G.race.draw(c, this.arg); }
    if (this.app === 'ride') this.drawRideMaps(el);
    if (this.app === 'msgs') this.hydrateFaces(el);
    if (this.app === 'msgs' && this.arg) el.scrollTop = 1e6;
    if (this.app === 'garage') { railLight(el); if (this.sgq) this.sgFind(); }
    el.querySelectorAll('.sg-rail,.sg-pick,.wl').forEach(dragStrip);
    if (this.app === 'garage' || this.app === 'ride') queueVehicleThumbs(G, el);
    this.edges();
  }

  edges() {
    const ph = this.el?.querySelector('.ph'), el = ph?.querySelector('.scr');
    if (!el) return;
    const st = ph.querySelector('.stat');
    const app = el.classList.contains('app') && !el.classList.contains('a-find') && !el.classList.contains('a-ride');
    const up = app && el.scrollTop > 8;
    st.style.background = st.style.color = '';
    if (!app) return;
    const bg = q => getComputedStyle(q).backgroundColor, base = bg(el);
    if (up) {
      const hb = el.querySelector('.brandbar,.wa .top,.wa-head,.bk-hero');
      const c = hb && !/, 0\)$/.test(bg(hb)) ? bg(hb) : base;
      const m = c.match(/[\d.]+/g);
      if (m) {
        st.style.background = c;
        st.style.color = (+m[0] * .3 + +m[1] * .59 + +m[2] * .11 > 150) ? '#111' : '#fff';
      }
    }
  }

  drag(s) {
    let d = null, v = 0, moved = 0;
    const box = e => {
      for (let q = e.target; q && q !== s; q = q.parentElement) {
        if (q.scrollHeight > q.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(q).overflowY)) return q;
      }
    };
    s.addEventListener('scroll', () => { this.scrolled = performance.now(); this.edges(); }, true);
    s.addEventListener('pointerdown', e => {
      this.held = 1; moved = 0; v = 0;
      if (e.pointerType !== 'mouse' || e.button || e.target.closest('input,canvas')) return;
      const q = box(e);
      if (q) d = { q, y: e.clientY, t: q.scrollTop, l: e.clientY };
    });
    s.addEventListener('pointermove', e => {
      if (!d) return;
      if (!e.buttons) { d = null; return; }
      if (Math.abs(e.clientY - d.y) > 6) moved = 1;
      if (moved) { d.q.scrollTop = d.t + d.y - e.clientY; v = v * .5 + (d.l - e.clientY) * .5; d.l = e.clientY; }
    });
    const up = () => {
      this.held = 0;
      if (!d) return;
      const q = d.q; d = null;
      const glide = () => { if (d || Math.abs(v) < .4 || !q.isConnected) return; q.scrollTop += v; v *= .94; requestAnimationFrame(glide); };
      glide();
    };
    s.addEventListener('pointerup', up);
    s.addEventListener('pointercancel', up);
    s.addEventListener('pointerleave', up);
    s.addEventListener('click', e => { if (moved) { moved = 0; e.stopPropagation(); e.preventDefault(); } }, true);
    s.addEventListener('dragstart', e => e.preventDefault());
  }

  head(gu, en, r = '') { return `<header><h3>${this.b(X(gu, en))}</h3>${r}</header>`; }
  row(t, d, r, a, o = {}) { return `<${a ? 'button' : 'div'} class="rw ${o.k || ''}" ${a ? `data-a="${a}"` : ''} ${o.off ? 'disabled' : ''}><span class="tx">${t}${d ? `<em>${d}</em>` : ''}</span>${r !== undefined && r !== null ? `<span class="rt">${r}</span>` : ''}</${a ? 'button' : 'div'}>`; }
  btn(gu, en, a, o = {}) { return `<button class="${o.k || 'cta'}" data-a="${a}" ${o.off ? 'disabled' : ''}>${this.b(X(gu, en))}</button>`; }
  spark(h, w = 300, H = 70, big) {
    const a = Math.min(...h), b = Math.max(...h), r = b - a || 1, up = h.at(-1) >= h[0];
    return `<svg class="sp ${up ? 'up' : 'dn'}" viewBox="0 0 ${w} ${H}" preserveAspectRatio="none"><polyline points="${h.map((v, i) => `${(i / (h.length - 1) * w).toFixed(1)},${(H - 4 - (v - a) / r * (H - 8)).toFixed(1)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="${big ? 2.5 : 2}" vector-effect="non-scaling-stroke"/></svg>`;
  }

  // ----- 1. MESSAGES (WhatsApp): real character portraits, lively emerald mood
  msgs() {
    const s = this.s, G = this.G;
    const cl = (h, d) => (d === s.d ? '' : `${esc(this.b(X('દિ', 'Day')))} ${d + 1}, `) + `${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`;
    if (this.arg) {
      const p = G.calls.by(this.arg);
      if (p) return `<button class="bk wa-bk" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}</button>` + G.calls.talk(p);
      const f = !G.calls.real && G.friends.by(this.arg);
      if (f) {
        const T = G.friends.thread(f.id);
        T.forEach(m => m.u = 0);
        return `<button class="bk wa-bk" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}</button>
          <div class="wa">
            <div class="top">${av(f, 40)}<span><b>${esc(G.friends.name(f))}</b><small>${this.b(DOING[f.join ? 'join' : f.act])}</small></span>
              <button data-a="dial:${f.id}:v" aria-label="${this.b(X('વીડિયો કૉલ કરો', 'Video call'))}">${SYS.video}</button>
              <button data-a="dial:${f.id}" aria-label="${this.b(X('કૉલ કરો', 'Call'))}">${SYS.phone}</button>
            </div>
            <div class="wa-msgs">
              ${T.map(m => `<div class="bub ${m.m ? 'mine' : ''}"><p>${this.t(m.t)}</p><small>${cl(m.h, m.d)}${m.m ? ` ${UI_IC.checks}` : ''}</small></div>`).join('') || `<p class="mut wa-empty">${this.b(X('પહેલો મેસેજ મોકલ', 'Say something first'))}</p>`}
              ${this.wait?.[f.id] ? '<div class="bub"><div class="dots"><i></i><i></i><i></i></div></div>' : ''}
            </div>
            <div class="bot">
              <div class="chips">${this.texts(f).map((q, i) => `<button data-a="send:${f.id}:${i}">${this.b(q)}</button>`).join('')}</div>
              ${G.brain.up ? `<form class="mine" data-f="${f.id}"><input maxlength="200" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" placeholder="${this.b(X('મેસેજ', 'Message'))}" value="${esc(this.draft || '')}"><button type="submit" aria-label="${this.b(X('મોકલો', 'Send'))}"><svg viewBox="0 0 24 24"><path d="M4 12 20 4l-5 16-3.5-6.5z" fill="currentColor"/></svg></button></form>` : ''}
            </div>
          </div>`;
      }
      const L = s.msgs.filter(m => m.f.en === this.arg);
      L.forEach(m => m.u = 0);
      return `<button class="bk wa-bk" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}</button><div class="wa"><div class="top">${av({ gu: L[0]?.f.gu || '?' }, 40)}<span><b>${this.b(L[0]?.f || X('ચેટ', 'Chat'))}</b></span></div><div class="wa-msgs">${[...L].reverse().map(m => `<div class="bub"><p>${this.t(m.t)}</p><small>${esc(m.d)}</small></div>`).join('')}</div></div>`;
    }
    const by = new Map();
    for (const m of s.msgs) {
      const q = by.get(m.f.en) || by.set(m.f.en, { f: m.f, l: m, u: 0 }).get(m.f.en);
      q.u += m.u;
    }
    const unread = (G.calls.real ? 0 : s.msgs.filter(m => m.u).length) + G.calls.unread;
    const line = (a, img, name, last, when, u, sub = '') => `<button class="rw cv" data-a="arg:${esc(a)}">${img}<span class="tx"><span class="cv-top"><b>${name}</b>${when ? `<time>${when}</time>` : ''}</span><span class="cv-bot"><em>${last}</em>${u ? `<i class="un">${u}</i>` : ''}</span>${sub ? `<small class="cv-tag">${sub}</small>` : ''}</span></button>`;
    const storyStrip = !G.calls.real ? `<div class="wa-strip">${G.friends.list.map(f => `<button class="wa-pin" data-a="arg:${esc(f.id)}">${av(f, 54)}<span>${esc(G.friends.name(f).split(' ')[0])}</span></button>`).join('')}</div>` : '';
    return `<div class="wa-head"><div><h3>${this.b(X('ચેટ', 'Chats'))}</h3><small>${unread ? this.b(X(`${unread} નવા મેસેજ`, `${unread} unread`)) : this.b(X('બધું વંચાઈ ગયું', 'All caught up'))}</small></div><span class="wa-badge">${L_('whatsapp')}</span></div>`
      + storyStrip
      + (G.calls.real ? G.calls.chats() : G.calls.alone())
      + `<div class="wa-list">`
      + (G.calls.real ? [] : G.friends.list).map(f => {
        const T = G.friends.thread(f.id), l = T.at(-1);
        return line(f.id, av(f, 52), esc(G.friends.name(f)), l ? this.b(l.t) : this.b(f.tag), l ? cl(l.h, l.d) : '', T.filter(m => m.u).length, this.b(DOING[f.join ? 'join' : f.act]));
      }).join('')
      + (G.calls.real ? [] : [...by.values()]).map(q => line(q.f.en, av({ gu: q.f.gu, c: '#1f8f4a' }, 52), this.b(q.f), this.b(q.l.t), esc(q.l.d), q.u)).join('')
      + `</div>`;
  }
  texts(f) { return this.sug?.[f?.id] || [X('ક્યાં છે તું?', 'Where are you?'), X('મારી પાસે આવ!', 'Come meet me!'), X('ઘરે કંઈ લાવું?', 'Need anything for the house?'), X('તું મસ્ત માણસ છે', 'You are the best'), X('ભાડું કોણ ભરશે?', 'Who is paying rent?')]; }

  // ----- phone and FaceTime
  people() {
    const G = this.G;
    return [
      ...G.friends.list.map(f => ({ id: f.id, f, n: G.friends.name(f), sub: this.b(DOING[f.join ? 'join' : f.act]) })),
      ...CONVOS.filter(c => this.s.rel[c.id]?.c).map(c => ({ id: c.id, f: { gu: c.role.gu, c: '#5c6670' }, n: this.b(c.role), sub: this.b(X('રસ્તે મળેલા', 'Met in Regina')) })),
    ];
  }
  av(f, s) { return av(f, s); }
  calls(v) {
    this.s.missed = 0;
    if (this.G.calls.real) return this.head(v ? 'FaceTime' : 'કોન્ટેક્ટ', v ? 'FaceTime' : 'Contacts') + this.G.calls.contacts(v);
    return this.head(v ? 'FaceTime' : 'કોન્ટેક્ટ', v ? 'FaceTime' : 'Contacts') + this.G.calls.alone() + `<div class="cell">${this.people().map(p => `<div class="rw ct">${av(p.f)}<button class="tx" data-a="dial:${p.id}${v ? ':v' : ''}">${esc(p.n)}<em>${p.sub}</em></button><button class="ci" data-a="dial:${p.id}" aria-label="${this.b(X('કૉલ કરો', 'Call'))}">${SYS.phone}</button><button class="ci" data-a="dial:${p.id}:v" aria-label="FaceTime">${SYS.video}</button></div>`).join('')}</div><p class="fine">${this.b(X('રસ્તે કોઈ સાથે સારી વાત કર, તો નંબર આપશે.', 'Be kind to people on the street and they may give you their number.'))}</p>`;
  }
  face() { return this.calls(true); }
  dial(id, video, answered) {
    if (/^p\d/.test(id)) return void this.G.calls.dial(id, video);
    const G = this.G, p = this.people().find(p => p.id === id);
    if (!p || this.call) return;
    if (!this.el?.isConnected) { this.open(this.app || 'calls'); if (!this.el?.isConnected) return; }
    const fr = G.friends.by(id), scr = this.el.querySelector('.scr');
    scr.className = 'scr callv' + (video ? ' vid' : '');
    this.el.querySelector('.ph').className = 'ph in-call';
    scr.innerHTML = `${video ? '<canvas></canvas>' : `<div class="who">${av(p.f, 108)}</div>`}<div class="ct"><h3>${esc(p.n)}</h3><p class="tmr">${this.b(video ? X('FaceTime કરે છે…', 'FaceTime ringing…') : X('રિંગ વાગે છે…', 'calling…'))}</p></div><div class="cap"></div><div class="ans"></div><button class="end" data-a="hang" aria-label="${this.b(X('કૉલ પૂરો કરો', 'End call'))}">${SYS.phone}</button>`;
    if (!video) this.hydrateFaces(scr);
    const c = this.call = { p, video, t: 0, live: 0, talk: 0, mine: 0 }, cap = scr.querySelector('.cap'), ans = scr.querySelector('.ans'), tmr = scr.querySelector('.tmr');
    const view = {
      show: (n, l, me) => { cap.innerHTML = `<b>${esc(n || '')}</b>${G.hud.t(l)}`; ans.innerHTML = ''; c.talk = me ? 0 : 1; c.mine = me; },
      wait: () => { cap.innerHTML = '<div class="dots"><i></i><i></i><i></i></div>'; ans.innerHTML = ''; c.talk = c.mine = 0; },
      ask: (n, l, A, sel, o = {}) => { c.talk = c.mine = 0; const B = answers(G.hud, A, sel, i => `data-a="say:${i}"`, o.load); if (!o.box) { ans.innerHTML = B; return; } cap.innerHTML = `<b>${esc(n || '')}</b>${G.hud.t(l)}`; if (o.box.parentNode !== ans) { ans.innerHTML = '<div class="opts"></div>'; ans.append(o.box); } ans.firstChild.innerHTML = B; },
      clear: () => { if (this.call === c) setTimeout(() => this.call === c && this.hang(), 500); },
    };
    if (video) try { c.face = new Face(scr.querySelector('canvas'), fr?.look || 'dhruvil', fr?.act || 'home', undefined, G.playerId, G.r); } catch (e) { console.warn('video', e.message); }
    const pick1 = () => { c.live = 1; c.t = 0; if (fr) G.friends.chat(fr, null, view, video ? 'video' : 'call'); else { const q = CONVOS.find(q => q.id === id); G.talks.start({ person: null, name: p.n, nodes: q.nodes, start: q.start || 'a', hi: q.liked, view, via: video ? 'video' : 'call', by: { vp: 1 }, ai: { ...G.talks.mind(q, null, G.talks.rel(id)), first: null }, done: b => { const r = G.talks.rel(id); r.b = clamp(r.b + b, -100, 100); } }); } };
    const no = !answered && fr?.act === 'sleep' && Math.random() < .55;
    let last = performance.now(), ring = 0;
    const wait = answered ? .2 : no ? 6 : 2.2 + Math.random() * 1.5;
    const loop = now => {
      if (this.call !== c || !scr.isConnected) return this.hang(true);
      const dt = Math.min(.05, (now - last) / 1000); last = now; c.t += dt;
      if (!c.live) { if ((ring -= dt) < 0) { ring = 2.4; G.sfx('phone'); } if (c.t > wait) { if (no) { cap.innerHTML = this.t(X('ઊંઘે છે. કોઈ જવાબ નહીં.', 'No answer. Probably asleep.')); c.live = -1; setTimeout(() => this.call === c && this.hang(), 1500); } else pick1(); } }
      else if (c.live > 0) { tmr.textContent = `${Math.floor(c.t / 60)}:${String(Math.floor(c.t % 60)).padStart(2, '0')}`; G.talks.tick(dt); }
      c.face?.render(dt, c.talk > 0 && c.live > 0, !!c.mine);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  hang(quiet) { const c = this.call; if (!c) return; this.call = null; c.face?.dispose(); if (this.G.talks.o && c.live > 0) this.G.talks.end(); this.G.audio.hush(); if (!quiet) { this.G.sfx('bell'); this.app = c.video ? 'face' : 'calls'; this.arg = null; this.render(); } }
  incoming(f, video) {
    if (this.bell || this.call || this.G.calls.c || this.el?.isConnected || this.G.talk || this.G.paused) return;
    const G = this.G, d = document.createElement('div');
    d.id = 'ring';
    d.innerHTML = `${av(f, 46)}<span><b>${esc(G.friends.name(f))}</b><small>${video ? 'FaceTime' : this.b(X('ફોન આવે છે', 'is calling you'))}</small></span><button class="no" aria-label="${this.b(X('નકારો', 'Decline'))}">${SYS.phone}<kbd>${esc(keyName('KeyN'))}</kbd></button><button class="yes" aria-label="${this.b(X('ઉપાડો', 'Answer'))}">${video ? SYS.video : SYS.phone}<kbd>${esc(keyName('KeyY'))}</kbd></button>`;
    document.body.append(d); this.hydrateFaces(d);
    let n = 0; const tm = setInterval(() => { G.sfx('phone'); if (++n > 5) this.answer(false, true); }, 2300);
    G.sfx('phone'); this.bell = { f, video, d, tm };
    d.querySelector('.yes').onclick = () => this.answer(true);
    d.querySelector('.no').onclick = () => this.answer(false);
  }
  answer(yes, missed) {
    const b = this.bell; if (!b) return;
    if (b.real) return void this.G.calls.answer(yes);
    this.bell = null; clearInterval(b.tm); b.d.remove();
    if (yes) { this.open('calls'); this.dial(b.f.id, b.video, true); return; }
    if (missed) { this.s.missed = (this.s.missed || 0) + 1; }
    const l = X(missed ? 'ફોન ઉપાડતો નથી?' : 'ફોન કાપ્યો? સારું, યાદ રાખીશ.', missed ? 'Not picking up?' : 'You hung up on me? I will remember that.');
    this.G.friends.bond(b.f, missed ? -1 : -3);
    this.G.friends.text(b.f.id, l);
  }

  // ----- where everybody is
  find() {
    const G = this.G, P = G.pos(), real = G.calls.real, sel = !real && this.arg && G.friends.by(this.arg);
    return `<div class="map"><canvas></canvas></div><div class="sheet2">${real ? G.calls.find(this.arg) : sel ? `<header>${av(sel, 52)}<h3>${esc(G.friends.name(sel))}<small>${this.b(DOING[sel.join ? 'join' : sel.act])}</small></h3></header><p class="mut">${sel.key ? esc(G.hud.lang() === 'en' ? PN[sel.key][1] : PN[sel.key][0]) : this.b(X('ઘર', 'Home'))} · ${(Math.hypot(sel.x - P.x, sel.z - P.z) / 1000).toFixed(1)} km</p><div class="acts"><button data-a="tofriend:${sel.id}">${ic('map')}${this.b(X('રસ્તો', 'Directions'))}</button><button data-a="dial:${sel.id}">${SYS.phone}${this.b(X('ફોન', 'Call'))}</button><button data-a="dial:${sel.id}:v">${SYS.video}FaceTime</button><button data-a="chat:${sel.id}">${L_('whatsapp')}${this.b(X('મેસેજ', 'Message'))}</button></div><h4>${this.b(X('આજનો દિવસ', 'Today'))}</h4><div class="cell">${sel.plan.map(e => this.row(this.b(DOING[e[1]]), e[2] ? esc(G.hud.lang() === 'en' ? PN[e[2]][1] : PN[e[2]][0]) : this.b(X('ઘર', 'Home')), `${Math.floor(e[0])}:${String(Math.round(e[0] % 1 * 60)).padStart(2, '0')}`)).join('')}</div>` : this.head('લોકો', 'People') + `<div class="cell">${G.friends.list.map(f => `<button class="rw" data-a="arg:${f.id}">${av(f)}<span class="tx">${esc(G.friends.name(f))}<em>${this.b(DOING[f.join ? 'join' : f.act])}${f.key ? ' · ' + esc(G.hud.lang() === 'en' ? PN[f.key][1] : PN[f.key][0]) : ''}</em></span><span class="rt"><em>${(Math.hypot(f.x - P.x, f.z - P.z) / 1000).toFixed(1)} km</em></span></button>`).join('')}</div>`}</div>`;
  }
  paint() {
    const G = this.G, cv = this.el.querySelector('.map canvas'), P = G.pos(), S = G.calls.real ? G.calls.spots : G.friends.list;
    const sel = this.arg && S.find(f => f.id === this.arg), L = sel ? [sel] : [...S, P];
    const xs = L.map(p => p.x), zs = L.map(p => p.z), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const span = Math.max(500, (Math.max(...xs) - Math.min(...xs)) * 1.35, (Math.max(...zs) - Math.min(...zs)) * 1.7);
    G.map.drawFull(cv, { cx, cz, scale: cv.clientWidth / span, blips: G.friendBlips(), player: { x: P.x, z: P.z, yaw: G.heading() }, labels: false });
    this.hydrateFaces(this.el);
  }

  // ----- multiplayer
  friend(id) {
    const M = this.G.multi, o = M.others.get(id);
    if (!o) { this.arg = null; return this.multi(); }
    const f = o.d, n = esc(f.n);
    return this.head(n, n) + `<div class="cell">${this.row(this.b(X('એની પાસે જાવ', 'Go to them')), this.b(X('એ ફરે તેમ રસ્તો બદલાય', 'The route follows them as they move')), this.b(X('રસ્તો', 'Route')), `mgo:${id}`)}${this.row(this.b(X('હમણાં જ એની પાસે પહોંચો', 'Join them now')), this.b(X('હા પાડે એટલે સીધા ત્યાં, જગ્યા હોય તો ગાડીમાં', 'They say yes and you are there, in their car if a seat is free')), '›', `mcome:${id}`)}${this.G.waypoint ? this.row(this.b(X('મારું ઠેકાણું મોકલો', 'Send my map pin')), '', this.b(X('મોકલો', 'Send')), `mpin:${id}`) : ''}</div><h4>${this.b(X('પૈસા મોકલો', 'Send money'))}</h4><div class="chips">${[20, 100, 500, 2000].map(v => `<button data-a="mcash:${id}:${v}" ${this.L.can(v) ? '' : 'disabled'}>${money(v)}</button>`).join('')}</div>`;
  }
  multi() {
    const G = this.G, M = this.G.multi, P = [...M.others.values()];
    if (M.state === 'wait') return this.head('જોડાય છે…', 'Connecting…') + `<p class="mut">${this.b(X('થોડી સેકન્ડ', 'This takes a few seconds'))}</p>`;
    if (M.on && this.arg) return this.friend(this.arg);
    if (M.on) return this.head('સાથે રમો', 'Play together') + `<div class="hero"><small>${this.b(X('રૂમ કોડ', 'Room code'))}</small><b class="code">${M.code}</b><p>${this.b(X('મિત્રને આ કોડ કે લિંક મોકલ', 'Send this code or the link to a friend'))}</p><button class="cta" data-a="mcopy">${this.b(X('લિંક કૉપિ કરો', 'Copy invite link'))}</button></div><h4>${P.length + 1} ${this.b(X('ખેલાડી', P.length ? 'players' : 'player'))}</h4><div class="cell">${this.row(esc(this.G.myName()), this.b(X('તું', 'You')))}${P.map(o => this.row(esc(o.d.n), o.d.i ? this.b(X('અંદર', 'Indoors')) : o.d.v ? this.b(VEHICLES[o.d.v]) : this.b(X('પગપાળા', 'On foot')), '›', `arg:${[...M.others].find(q => q[1] === o)[0]}`)).join('')}</div>${P.length ? `<h4>${this.b(X('સાથે કરો', 'Do together'))}</h4><div class="cell">${this.row(this.b(X('મારી પાસે બોલાવો', 'Call everyone to me')), this.b(X('હા પાડે તે સીધા તારી પાસે આવી જાય', 'Whoever says yes appears next to you')), '›', 'mmeet')}${this.row(this.b(X('રેસ', 'Race')), this.b(X('રસ્તો પસંદ કરો, બધાને આમંત્રણ જશે', 'Pick a course, everyone gets asked')), '›', 'app:race')}${this.row(this.b(X('લૂંટ', 'Heist')), this.b(X('પ્લાન પસંદ કરો અને ટોળકી બનાવો', 'Pick a plan and build the crew')), '›', 'app:crew')}${this.row(this.b(X('મિશન', 'Missions')), G.missions.cur && !G.missions.cur.m.job ? this.b(X('ચાલુ મિશનમાં બધાને બોલાવો', 'Bring everyone into the one you are on')) : this.b(X('મિશન શરૂ કરો, પછી બોલાવો', 'Start one, then bring them in')), '›', G.missions.cur && !G.missions.cur.m.job ? 'mjob' : 'app:missions')}</div><p class="fine">${this.b(X('મિત્રની ગાડી પાસે ઊભા રહીને સાથે બેસી શકાય. સમય, હવામાન અને ઋતુ રૂમ ખોલનારનાં ચાલે.', 'Stand by a friend’s car to ride along. Time, weather and season follow whoever opened the room.'))}</p>` : ''}<h4>${this.b(X('બધાને કહો', 'Say to everyone'))}</h4><div class="chips">${QUICK.map((q, i) => `<button data-a="msay:${i}">${this.b(q)}</button>`).join('')}<button data-a="mdance">${this.b(X('ગરબા!', 'Garba!'))}</button></div>${M.hosting ? this.btn('સાથે શું કરવું છે?', 'Start something together', 'mlob', { k: 'cta alt' }) : ''}<button class="cta alt red" data-a="mleave">${this.b(X('રૂમ છોડો', 'Leave room'))}</button>`;
    return this.head('સાથે રમો', 'Play together') + `<p class="mut">${this.t(X('મિત્રો સાથે એક જ રેજાઈનામાં ફરો. આઠ જણ સુધી.', 'Share one Regina with up to seven friends.'))}</p>${M.err ? `<p class="mut neg">${this.b(M.err)}</p>` : ''}<div class="cell"><label class="rw"><span class="tx">${this.b(X('તારું નામ', 'Your name'))}</span><input id="nick" maxlength="14" value="${esc(this.G.myName())}"></label></div><button class="cta" data-a="mhost">${this.b(X('નવો રૂમ બનાવો', 'Create a room'))}</button><h4>${this.b(X('કોડ છે?', 'Have a code?'))}</h4><form class="add" onsubmit="return false"><input id="mcode" maxlength="5" placeholder="ABCDE" autocapitalize="characters" autocomplete="off" aria-label="${this.b(X('રૂમનો કોડ', 'Room code'))}"><button type="button" class="cta" data-a="mjoin">${this.b(X('જોડાઓ', 'Join'))}</button></form><p class="fine">${this.b(X('બ્રાઉઝર સીધા જોડાય છે (PeerJS). ખેલાડીઓને તારું નામ અને રમતમાં જગ્યા દેખાય, અને કનેક્શન માટે IP એકબીજાને જાય.', 'Browsers connect directly through PeerJS. Players see your name and in-game position, and your IP address is shared with them to make the connection.'))}</p>`;
  }

  // ----- settings
  set() {
    const G = this.G, S = G.set, en = G.hud.lang() === 'en';
    const seg = (k, L, v) => `<span class="seg">${L.map(([id, t]) => `<button data-a="opt:${k}:${id}" class="${id === v ? 'on' : ''}">${t}</button>`).join('')}</span>`;
    const sl = (k, gu, e, d, lo = 0, hi = 1) => `<label class="rw vol"><span class="tx">${this.b(X(gu, e))}</span><input type="range" min="${lo}" max="${hi}" step=".05" value="${S[k] ?? d}" data-v="${k}" style="--v:${(((S[k] ?? d) - lo) / (hi - lo) * 100).toFixed(0)}%"></label>`;
    const now = G.set.wall || WALLS[0], own = ownWall();
    const walls = `<h4>${this.b(X('વૉલપેપર', 'Wallpaper'))}</h4><div class="wl"><label class="wl-add"><input id="wallpic" type="file" accept="image/*"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>${this.b(X('તારો ફોટો', 'Your photo'))}</span></label>${own ? `<button data-wall="mine" class="${now === 'mine' ? 'on' : ''}" aria-label="${this.b(X('તમારો ફોટો', 'Your photo'))}"><img src="${own}" alt=""></button>` : ''}${WALLS.map(w => `<button data-wall="${w}" class="${now === w ? 'on' : ''}" aria-label="${w}"><img src="walls/${w}-t.webp" loading="lazy" alt=""></button>`).join('')}</div>`;
    return this.head('સેટિંગ્સ', 'Settings') + walls + `<div class="cell"><label class="rw">${av({ gu: G.myName() || 'જી', c: '#ff9f0a' }, 54)}<span class="tx"><input id="nick" maxlength="26" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(G.myName())}"><em>${this.b(X('રમતનું નામ', 'Name in the game'))}</em></span></label></div><div class="cell">${this.row(this.b(X('Wi-Fi', 'Wi-Fi')), '', G.inside?.kind === 'home' && !this.s.cut.wifi ? 'SaskTel-Home' : this.b(X('જોડાયેલ નથી', 'Not connected')))}${this.row(this.b(X('મોબાઇલ ડેટા', 'Mobile data')), '', this.s.cut.phone ? this.b(X('બંધ', 'Off')) : 'SaskTel 5G')}</div><div class="cell">${sl('vol', 'કુલ અવાજ', 'Everything', .75)}${sl('radio', 'રેડિયો અને YouTube', 'Radio and YouTube', .8)}${sl('fx', 'ગાડીઓ, હોર્ન અને રસ્તો', 'Cars, horns and streets', .8)}${sl('music', 'પાછળનું સંગીત', 'Background score', .7)}${sl('vox', 'પાત્રોના અવાજ', 'Character voices', 1)}${sl('vspd', 'બોલવાની ઝડપ', 'Speaking speed', .8, .6, 1.3)}${sl('vpit', 'અવાજ ઊંચો કે જાડો', 'Voice pitch', 1, .8, 1.25)}${sl('seat', 'ગાડીમાં સીટની ઊંચાઈ', 'Seat height in cars', .5)}${sl('mblur', 'ઝડપનો બ્લર', 'Motion blur', .35)}<div class="rw"><span class="tx">${this.b(X('અવાજનો રંગ', 'Voice tone'))}</span>${seg('vtone', TONES.map(([k, g, e]) => [k, en ? e : g]), S.vtone || 'natural')}</div></div><div class="cell">${sl('bass', 'ગાડીનો બાસ', 'Car bass', .6)}<div class="rw"><span class="tx">${this.b(X('સ્મૂધનેસ', 'Frame rate'))}</span>${seg('hz', [['120', '120'], ['60', '60']], S.hz || '120')}</div><div class="rw"><span class="tx">${this.b(X('ગાડીમાં 3D સરાઉન્ડ', 'In-car 3D surround'))}</span>${seg('surr', [['on', en ? 'On' : 'ચાલુ'], ['off', en ? 'Off' : 'બંધ']], S.surr || 'on')}</div><div class="rw"><span class="tx">${this.b(X('વળાંકમાં નજર', 'Look into turns'))}</span>${seg('glance', [['on', en ? 'On' : 'ચાલુ'], ['off', en ? 'Off' : 'બંધ']], S.glance || 'on')}</div><div class="rw"><span class="tx">${this.b(X('ચાલતાં માથાનું હલનચલન', 'Head motion on foot'))}</span>${seg('bob', [['on', en ? 'Full' : 'પૂરું'], ['less', en ? 'Less' : 'ઓછું'], ['off', en ? 'Off' : 'બંધ']], S.bob || 'on')}</div></div><div class="cell"><div class="rw"><span class="tx">${this.b(X('ભાષા', 'Language'))}</span>${seg('lang', [['both', 'બન્ને'], ['gu', 'ગુજ'], ['en', 'En']], S.lang)}</div><div class="rw"><span class="tx">${this.b(X('ગ્રાફિક્સ', 'Graphics'))}</span>${seg('q', [['low', en ? 'Low' : 'ઓછું'], ['med', en ? 'Mid' : 'મધ્યમ'], ['high', en ? 'High' : 'ઊંચું']], S.q)}</div></div><p class="mut">${G.hud.qualityNote()}</p><div class="cell">${this.row(this.b(X('કંટ્રોલ્સ', 'Controls')), '', '›', 'keys')}${G.own ? this.row(this.b(X('બધા કંટ્રોલ', 'All controls')), '', '›', 'dials') : ''}</div>`;
  }

  // ----- 2. BANK: full-brand colour takeover, physical bank card, huge balance, crisp ledger
  bankCard(B, bal, label, sub = '') {
    const c = B?.c || '#0051a5';
    const isRbc = B?.id === 'rbc';
    const gold = isRbc ? '#fedf01' : 'rgba(255,255,255,.85)';
    const last4 = hash4(`${B?.id || 'bank'}:${this.G.myName()}`);
    return `<div class="bk-card" style="--bc:${c}">
      <div class="bk-card-top">
        <b>${esc(B?.name || 'Bank')}</b>
        <span class="bk-nfc">${UI_IC.nfc}</span>
      </div>
      <div class="bk-card-mid">
        ${UI_IC.chip}
        <span class="bk-digits" style="color:${gold}">•••• ${last4}</span>
      </div>
      <div class="bk-card-bot">
        <span><small>${this.b(label)}</small><strong>${money(Math.round(bal * 100) / 100)}</strong></span>
        <span class="bk-holder">${esc(this.G.myName())}${sub ? `<small>${sub}</small>` : ''}</span>
      </div>
    </div>`;
  }

  bankTxRow(t, id) {
    const L = this.L;
    const a = id && t.b2 && t.b2 === id && t.b !== id ? Math.abs(t.a) : id && t.b2 && t.b === id && t.b2 !== id ? -Math.abs(t.a) : t.a;
    const bn = !id && t.b && !t.b2 ? L.bankBy(t.b)?.short : '';
    const pos = a > 0;
    return `<div class="bk-tx">
      <i class="bk-tx-ic ${pos ? 'in' : 'out'}">${pos ? '↙' : '↗'}</i>
      <span class="tx"><b>${this.b(t)}</b><em>${esc(t.d + (bn ? ` · ${bn}` : '') + (t.k === 'card' ? ' · card' : ''))}</em></span>
      <span class="bk-tx-amt ${pos ? 'pos' : 'neg'}">${pos ? '+' : ''}${money(a)}</span>
    </div>`;
  }

  bank() {
    const s = this.s, L = this.L, G = this.G, ids = L.acctIds();
    const r2 = v => Math.round(v * 100) / 100, owe = id => L.basic(id)?.bal || 0;
    if (this.arg === 'credit') return `<button class="bk bk-light" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}<span>${this.b(X('પાછા', 'Back'))}</span></button>` + this.credit();

    // No account yet: show bold brand-colour bank chooser cards
    if (!ids.length) {
      return `<div class="bk-hero" style="--bc:#0051a5">
        <span class="bk-top-row"><b>${this.b(X('બેંક પસંદ કરો', 'Choose your bank'))}</b></span>
        <div class="bk-bal"><small>${this.b(X('તમારી રોકડ', 'Cash on hand'))}</small><strong>${money(Math.round(G.save.cash))}</strong></div>
        <p>${this.t(X('ખાતું ખોલાવવા સાચી બ્રાન્ચમાં જવું પડશે. ટૅપ કરો એટલે રસ્તો બતાવું.', 'Open an account at a real branch in Regina. Tap any bank for directions.'))}</p>
      </div>
      <div class="bk-sheet">
        <div class="bk-choices">${BANKS.map(b => `<button class="bk-pick" data-a="branch:${b.sign}" style="--bc:${b.c}">
          <span class="bk-pick-top"><b>${esc(b.name)}</b><em>$${b.fee}/mo</em></span>
          <span class="bk-pick-sub">${this.b(b)}</span>
          <span class="bk-pick-meta">${b.rate}% ${this.b(X('વ્યાજ', 'savings'))} · ${money(b.lim)} ${this.b(X('લિમિટ', 'limit'))}</span>
        </button>`).join('')}</div>
        ${this.scoreRow()}
        ${this.fine()}
      </div>`;
    }

    if (this.arg?.startsWith('close:')) {
      const id = this.arg.slice(6), B = L.bankBy(id), a = L.acct(id);
      if (!B || !a) { this.arg = null; return this.bank(); }
      const net = r2(a.chq + a.sav), toB = ids.length > 1 ? L.bankBy(s.bank === id ? ids.find(k => k !== id) : s.bank) : null;
      const blocked = owe(id) > 0 ? X(`પહેલાં ${B.short}નું કાર્ડ ભરી દે (${money(owe(id))}).`, `Pay off your ${B.short} card first (${money(owe(id))}).`) : net < 0 ? X(`પહેલાં ${B.short}નો ઓવરડ્રાફ્ટ ભર (${money(-net)}).`, `Cover the ${B.short} overdraft first (${money(-net)}).`) : null;
      return `<div class="bk-hero" style="--bc:${B.c}">
        <span class="bk-top-row"><button class="bk bk-on-brand" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}</button><b>${esc(B.name)}</b></span>
        <div class="bk-bal"><small>${this.b(X('ખાતું બંધ કરો', 'Close account'))}</small><strong>${money(net)}</strong></div>
      </div>
      <div class="bk-sheet">
        <div class="accs">
          <div class="acc"><small>${this.b(X('ચેકિંગ', 'Chequing'))}</small><b>${money(r2(a.chq))}</b></div>
          <div class="acc"><small>${this.b(X('બચત', 'Savings'))}</small><b>${money(r2(a.sav))}</b></div>
          ${owe(id) > 0 ? `<div class="acc big"><small>${this.b(X('કાર્ડ ઉધાર', 'Card balance'))}</small><b>${money(r2(owe(id)))}</b></div>` : ''}
        </div>
        ${blocked ? `<p class="mut neg">${this.t(blocked)}</p>` : `<p class="mut">${this.t(toB ? X(`${money(net)} ${toB.name} ખાતામાં જશે.`, `${money(net)} will move to ${toB.name}.`) : X(`${money(net)} રોકડા મળશે.`, `${money(net)} will move to cash.`))}</p>` + this.btn('હા, બંધ કરો', 'Confirm close', `bclose:${id}`)}
        ${this.btn('રદ કરો', 'Cancel', `arg:${id}`, { k: 'cta alt' })}
      </div>`;
    }

    if (this.arg === 'xf') {
      if (!this.xf) this.xf = { fb: s.bank, fk: 'chq', tb: ids.find(k => k !== s.bank) || s.bank, tk: ids.length > 1 ? 'chq' : 'sav' };
      const x = this.xf;
      if (!L.acct(x.fb)) x.fb = s.bank;
      if (!L.acct(x.tb)) x.tb = ids.find(k => k !== x.fb) || x.fb;
      const fa = L.acct(x.fb), ta = L.acct(x.tb), srcBal = r2(Math.max(0, fa[x.fk])), dstBal = r2(ta[x.tk]), same = x.fb === x.tb && x.fk === x.tk;
      const chip = (k, v, cur, lbl, off) => `<button data-a="xfset:${k}:${v}" class="${cur === v ? 'on' : ''}" ${off ? 'disabled' : ''}>${lbl}</button>`;
      const B = L.bankBy(x.fb) || L.bank;
      return `<div class="bk-hero compact" style="--bc:${B.c}">
        <span class="bk-top-row"><button class="bk bk-on-brand" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}</button><b>${this.b(X('પૈસા ફેરવો', 'Move money'))}</b></span>
        <p>${this.b(X('મફત અને તરત જ', 'Free, instant transfer'))}</p>
      </div>
      <div class="bk-sheet">
        <h4>${this.b(X('ક્યાંથી', 'From'))} · ${money(srcBal)}</h4>
        <div class="chips">${ids.map(id => chip('fb', id, x.fb, esc(L.bankBy(id).short))).join('')}</div>
        <div class="chips">${chip('fk', 'chq', x.fk, this.b(X('ચેકિંગ', 'Chequing')))}${chip('fk', 'sav', x.fk, this.b(X('બચત', 'Savings')))}</div>
        <h4>${this.b(X('ક્યાં', 'To'))} · ${money(dstBal)}</h4>
        <div class="chips">${ids.map(id => chip('tb', id, x.tb, esc(L.bankBy(id).short))).join('')}</div>
        <div class="chips">${chip('tk', 'chq', x.tk, this.b(X('ચેકિંગ', 'Chequing')))}${chip('tk', 'sav', x.tk, this.b(X('બચત', 'Savings')))}</div>
        ${same ? `<p class="mut neg">${this.b(X('બંને ખાતાં એક જ છે!', 'Pick two different accounts.'))}</p>` : ''}
        <h4>${this.b(X('રકમ', 'Amount'))}</h4>
        <div class="chips">${[50, 100, 250, 500, 1000].map(v => `<button data-a="xfgo:${v}" ${same || srcBal < v ? 'disabled' : ''}>$${v}</button>`).join('')}<button data-a="xfgo:all" ${same || srcBal < .01 ? 'disabled' : ''}>${this.b(X('બધા', 'All'))}</button></div>
        <form class="add" onsubmit="return false"><input id="xfamt" type="number" min="0.01" step="0.01" placeholder="${this.b(X('રકમ', 'Amount'))}" aria-label="${this.b(X('રકમ', 'Amount'))}"><button type="button" class="cta" data-a="xfgo:in" ${same || srcBal < .01 ? 'disabled' : ''}>${this.b(X('મોકલો', 'Send'))}</button></form>
        ${this.fine()}
      </div>`;
    }

    if (this.arg && L.acct(this.arg)) {
      const id = this.arg, B = L.bankBy(id), a = L.acct(id), isMain = s.bank === id;
      const mv = (gu, en, f, t, v, off) => `<button data-a="move:${f}:${t}:${v}:${id}:${id}" ${off ? 'disabled' : ''}>${this.b(X(gu, en))}</button>`;
      const list = s.tx.filter(t => t.b === id || t.b2 === id || (!t.b && isMain));
      return `<div class="bk-hero" style="--bc:${B.c}">
        <span class="bk-top-row"><button class="bk bk-on-brand" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}</button><b>${esc(B.name)}</b></span>
        ${this.bankCard(B, a.chq, X('ચેકિંગ બેલેન્સ', 'Chequing balance'), isMain ? this.b(X('મુખ્ય ખાતું', 'Main')) : '')}
        <div class="bk-split">
          <span><small>${this.b(X('બચત', 'Savings'))}</small><b>${money(r2(a.sav))}</b></span>
          <span><small>${this.b(X('કાર્ડ ઉધાર', 'Card owed'))}</small><b>${money(r2(owe(id)))}</b></span>
          <span><small>${this.b(X('રોકડ', 'Cash'))}</small><b>${money(Math.round(G.save.cash))}</b></span>
        </div>
      </div>
      <div class="bk-sheet">
        <div class="bk-qacts">
          ${mv('જમા $100', 'Deposit $100', 'cash', 'chq', 100, G.save.cash < 100)}
          ${mv('ઉપાડો $60', 'Withdraw $60', 'chq', 'cash', 60, a.chq < 60)}
          ${mv('બચતમાં $100', 'Save $100', 'chq', 'sav', 100, a.chq < 100)}
          ${mv('કાર્ડ ભરો', 'Pay card', 'chq', 'card', 'all', owe(id) < .01 || a.chq < .01)}
        </div>
        <div class="chips">
          ${mv('રોકડ જમા', 'Deposit all', 'cash', 'chq', 'all', G.save.cash < .01)}
          ${mv('ઉપાડો $200', 'Withdraw $200', 'chq', 'cash', 200, a.chq < 200)}
          ${mv('બચતમાં બધા', 'Save all', 'chq', 'sav', 'all', a.chq < .01)}
          ${mv('બચતમાંથી $100', 'Unsave $100', 'sav', 'chq', 100, a.sav < 100)}
          ${mv('બચતમાંથી બધા', 'Unsave all', 'sav', 'chq', 'all', a.sav < .01)}
        </div>
        ${isMain ? '' : this.btn('આને મુખ્ય ખાતું બનાવો', 'Make main account', `bmain:${id}`, { k: 'cta alt' })}
        ${ids.length > 1 ? this.btn('બીજા ખાતામાં પૈસા મોકલો', 'Move to another account', `xfopen:${id}`) : ''}
        <div class="cell">
          ${this.row(this.b(X('મહિનાની ફી', 'Monthly fee')), a.free > 0 ? this.b(X(`${a.free} મફત મહિના બાકી`, `${a.free} free months left`)) : '', a.free > 0 ? this.b(X('મફત', 'Free')) : `$${B.fee}/mo`)}
          ${this.row(this.b(X('બચત વ્યાજ', 'Savings rate')), '', `${B.rate}%`)}
          ${this.row(this.b(X('ક્રેડિટ લિમિટ', 'Credit limit')), '', money(L.bankLimit(id)))}
        </div>
        <h4>${this.b(X('હમણાંના વ્યવહાર', 'Recent activity'))}</h4>
        <div class="bk-ledger">${list.length ? list.map(t => this.bankTxRow(t, id)).join('') : `<p class="mut">${this.b(X('હજી કોઈ વ્યવહાર નથી', 'No activity yet'))}</p>`}</div>
        ${this.btn('ખાતું બંધ કરો', 'Close this account', `arg:close:${id}`, { k: 'cta alt' })}
        ${this.fine()}
      </div>`;
    }

    this.arg = null;
    const T = L.totals(), rest = BANKS.filter(b => !L.acct(b.id)), mainB = L.bank || L.bankBy(ids[0]);
    const mainAcct = L.acct(mainB.id);
    return `<div class="bk-hero" style="--bc:${mainB.c}">
      <span class="bk-top-row"><b>${esc(mainB.name)}</b><span class="bk-count">${ids.length}</span></span>
      <div class="bk-bal"><small>${this.b(X('કુલ બેંક બેલેન્સ', 'Total balance'))}</small><strong>${money(r2(T.chq + T.sav))}</strong></div>
      ${this.bankCard(mainB, mainAcct.chq, X('ચેકિંગ', 'Chequing'), `${this.b(X('બચત', 'Sav'))} ${money(r2(mainAcct.sav))}`)}
      <div class="bk-split">
        <span><small>${this.b(X('કુલ ચેકિંગ', 'Chequing'))}</small><b>${money(r2(T.chq))}</b></span>
        <span><small>${this.b(X('કુલ બચત', 'Savings'))}</small><b>${money(r2(T.sav))}</b></span>
        <span><small>${this.b(X('રોકડ', 'Cash'))}</small><b>${money(Math.round(G.save.cash))}</b></span>
      </div>
    </div>
    <div class="bk-sheet">
      <div class="bk-qacts">
        <button data-a="arg:${mainB.id}">${this.b(X('જમા / ઉપાડ', 'Deposit / Cash'))}</button>
        <button data-a="xfopen">${this.b(X('પૈસા ફેરવો', 'Move money'))}</button>
        <button data-a="arg:credit">${this.b(X('ક્રેડિટ સ્કોર', 'Credit'))} ${s.score}</button>
        <button data-a="app:bills">${this.b(X('બિલ ભરો', 'Bills'))}</button>
      </div>
      ${this.scoreRow()}
      <h4>${this.b(X('તારાં ખાતાં', 'Your accounts'))}</h4>
      <div class="bk-accts">${ids.map(id => {
        const B = L.bankBy(id), a = L.acct(id), main = id === s.bank;
        return `<button class="bk-acct" data-a="arg:${id}">
          <i class="bk-dot" style="background:${B.c}">${esc(B.short.slice(0, 3))}</i>
          <span class="tx"><b>${esc(B.name)}${main ? ` <em>${this.b(X('મુખ્ય', 'Main'))}</em>` : ''}</b><small>${this.b(X('ચેકિંગ', 'Chq'))} ${money(r2(a.chq))} · ${this.b(X('બચત', 'Sav'))} ${money(r2(a.sav))}</small></span>
          <span class="bk-acct-bal">${money(r2(a.chq + a.sav))}</span>
        </button>`;
      }).join('')}</div>
      <h4>${this.b(X('હમણાંના વ્યવહાર', 'Recent activity'))}</h4>
      <div class="bk-ledger">${s.tx.length ? s.tx.slice(0, 14).map(t => this.bankTxRow(t)).join('') : `<p class="mut">${this.b(X('હજી કોઈ વ્યવહાર નથી', 'No activity yet'))}</p>`}</div>
      ${rest.length ? `<h4>${this.b(X('બીજી બેંકમાં ખાતું ખોલો', 'Open another bank'))}</h4><div class="cell">${rest.map(b => this.row(`<i class="dot" style="background:${b.c}"></i>${esc(b.name)}`, b.id === 'scotia' && s.perks?.scotia ? this.b(X('સાદો હિસાબ', 'Standard account')) : this.b(b), `$${b.fee}/mo`, `branch:${b.sign}`)).join('')}</div>` : ''}
      ${this.fine()}
    </div>`;
  }

  scoreRow() {
    const s = this.s;
    return `<button class="score" data-a="arg:credit" style="width:100%;text-align:left"><span>${this.b(X('ક્રેડિટ સ્કોર', 'Credit score'))} ›</span><b>${s.score}</b><i><u style="left:${clamp((s.score - 300) / 6, 0, 100)}%"></u></i></button>`;
  }
  gauge(v) {
    const f = clamp((v - 300) / 600, 0, 1), a = Math.PI * (1 - f), c = v >= 760 ? '#1f9d48' : v >= 660 ? '#7cb518' : v >= 560 ? '#f0a020' : '#e0342b';
    const word = v >= 760 ? X('ઉત્તમ', 'Excellent') : v >= 725 ? X('બહુ સારો', 'Very good') : v >= 660 ? X('સારો', 'Good') : v >= 560 ? X('ઠીકઠાક', 'Fair') : X('નબળો', 'Poor');
    return `<div class="hero" style="text-align:center"><svg viewBox="0 0 200 116" style="width:100%;max-width:260px"><path d="M16 100A84 84 0 0 1 184 100" fill="none" stroke="var(--lift)" stroke-width="12" stroke-linecap="round"/><path d="M16 100A84 84 0 0 1 ${(100 + 84 * Math.cos(a)).toFixed(1)} ${(100 - 84 * Math.sin(a)).toFixed(1)}" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"/><text stroke="none" x="100" y="86" text-anchor="middle" font-size="38" font-weight="700" fill="currentColor">${v}</text><text stroke="none" x="100" y="106" text-anchor="middle" font-size="12" fill="${c}">${this.b(word)}</text></svg></div>`;
  }
  credit() {
    const s = this.s, L = this.L, F = L.factors(), c = s.cred, pct = v => Math.round(v * 100), h = c.hist.length > 1 ? c.hist : [s.score, s.score];
    const now = { p: X(c.bad > .5 ? 'મોડી ચૂકવણી નોંધાઈ છે' : `${c.on} સમયસર ચૂકવણી`, c.bad > .5 ? 'Late payments on file' : `${c.on} on-time payments`), u: F.use === null ? X('હજી કોઈ લિમિટ નથી', 'No credit limit yet') : X(`${pct(F.use)}% વપરાશ`, `${pct(F.use)}% used`), l: X(`સરેરાશ ${F.age} દિવસ`, `${F.age} days on average`), m: X(`${F.kinds} પ્રકાર`, `${F.kinds} kinds`), n: X(`૩૦ દિવસમાં ${F.checks} અરજી`, `${F.checks} in 30 days`) };
    const loc = s.loc;
    return this.head('ક્રેડિટ', 'Credit') + this.gauge(s.score) + `<p class="mut">${this.b(X('સ્કોર દર મહિને (૭ દિવસે) અપડેટ થાય, વધુમાં વધુ ૨૫ પોઇન્ટ.', 'Updates once a month (every 7 days), by at most 25 points.'))}</p><h4>${this.b(X('પાંચ પરિબળ', 'Five factors'))}</h4><div class="cell">${Object.keys(WEIGHT).map(k => `<div class="rw"><span class="tx">${this.b(FACTOR[k][0])} · ${pct(WEIGHT[k])}%<em>${this.b(now[k])}. ${F[k] >= .85 ? this.b(X('સરસ ચાલે છે.', 'Looking good.')) : this.b(FACTOR[k][1])}</em><div class="meter"><i style="transform:scaleX(${F[k]})"></i></div></span></div>`).join('')}</div><h4>${this.b(X('છેલ્લા ૬ મહિના', 'Last 6 months'))}</h4><div class="hero">${this.spark(h, 300, 80, 1)}<p class="mut">${h.join(' · ')}</p></div><h4>${this.b(X('શું બદલાયું', 'What changed'))}</h4>` + (c.why.length ? `<div class="cell">${c.why.map(w => this.row(this.b(FACTOR[w.k][0]), '', `<span class="${w.up ? 'pos' : 'neg'}">${w.up ? '▲' : '▼'}</span>`)).join('')}</div>` : `<p class="mut">${this.b(X('હજી કંઈ મોટો ફેર નથી.', 'No big changes yet.'))}</p>`)
      + `<h4>${this.b(X('ઉધારીની સગવડ', 'Borrowing'))}</h4><div class="cell">${this.row(this.b(X('ઓવરડ્રાફ્ટ $500', '$500 overdraft')), this.b(s.od ? X('ચાલુ છે · બંધ કરવા ટૅપ કર', 'On · tap to remove') : X('૬૦૦+ સ્કોર અને બેંક ખાતું', 'Needs 600+ and a bank account')), s.od ? '✓' : '', `cod:${s.od ? 0 : 1}`, { off: !s.od && (!s.bank || s.score < 600) })}${loc ? this.row(this.b(X('લાઇન ઑફ ક્રેડિટ', 'Line of credit')), `${money(loc.bal)} / ${money(loc.lim)} · 9.99%`, '') : this.row(this.b(X('લાઇન ઑફ ક્રેડિટ', 'Line of credit')), this.b(X('૭૦૦+ સ્કોર અને બેંક ખાતું', 'Needs 700+ and a bank account')), '›', 'cloc', { off: !s.bank || s.score < 700 })}<button class="rw" data-a="crent:${c.rent ? 0 : 1}"><span class="tx">${this.b(X('ભાડું રિપોર્ટ કરો', 'Report my rent'))}<em>${this.b(X('સમયસર ભાડું સ્કોરમાં ગણાય', 'On-time rent counts toward your score'))}</em></span><span class="tog ${c.rent ? 'on' : ''}"></span></button></div>` + (loc ? `<div class="chips">${[100, 500, 1000].map(v => `<button data-a="cdraw:${v}" ${!s.bank || loc.lim - loc.bal < v ? 'disabled' : ''}>${this.b(X('ઉપાડો', 'Draw'))} $${v}</button>`).join('')}${[100, 500, 'all'].map(v => `<button data-a="crepay:${v}" ${loc.bal > 0 ? '' : 'disabled'}>${this.b(X('ભરો', 'Repay'))} ${v === 'all' ? this.b(X('બધા', 'all')) : '$' + v}</button>`).join('')}</div>` : '') + this.fine();
  }

  // ----- 3. UBER: map IS the screen, real 3D car picture, giant bold fare
  ride() {
    const G = this.G, U = G.uber, b = o => this.b(o);
    if (U.on) {
      const D = U.D, o = U.on, ride = o === 'ride', find = o === 'find';
      const title = find ? X('ડ્રાઇવર શોધીએ છીએ', 'Finding a driver') : o === 'come' ? X('ડ્રાઇવર આવે છે', 'Driver on the way') : o === 'wait' ? X('ગાડી આવી ગઈ', 'Your ride is here') : X('રાઇડ ચાલુ છે', 'On your trip');
      const vCol = DEF_CAR_COL[D?.id] || '#e9ecee';
      return `<div class="ub-full">
        <canvas class="crs ub-map" data-r="live"></canvas>
        <div class="ub-top-pill"><b>Uber</b><span>${b(title)}</span></div>
        <div class="ub-sheet">
          ${find ? `<div class="ub-finding"><div class="dots"><i></i><i></i><i></i></div><p>${esc(U.to?.d || 'Regina')}</p></div>` : `
          <div class="ub-live-head">
            <div class="ub-veh-thumb"><img data-veh="${esc(D.id)}" data-col="${esc(vCol)}" alt=""></div>
            <div class="ub-live-tx">
              <b>${esc(U.nm(D))}</b>
              <small>${D.r} ${UI_IC.star} · ${b(VEHICLES[D.id])}</small>
              <span class="ub-plate">${esc(D.plate)}</span>
            </div>
            ${ride ? '' : `<div class="ub-pin"><small>${b(X('કોડ', 'PIN'))}</small><strong class="pin">${D.code}</strong></div>`}
          </div>
          <div class="ub-meta-row">
            <span><small>${b(X('ક્યાં જવાનું', 'Going to'))}</small><b>${esc(U.to?.d || 'Regina')}</b></span>
            <span><small>${b(X('સમય', 'ETA'))}</small><b>${b(U.eta())}</b></span>
            <span class="ub-fare-sm"><small>${b(X('ભાડું', 'Fare'))}</small><b>$${U.cost}</b></span>
          </div>`}
          ${ride
            ? `<div class="ub-acts">${this.btn('રાઇડ સ્કિપ કરો', 'Skip to the end', 'uskip')}${this.btn('અહીં જ ઉતારી દો', 'Let me out here', 'uout', { k: 'cta alt' })}</div>`
            : this.btn('ઉબેર કેન્સલ કરો', 'Cancel ride', 'ucancel', { k: 'cta ub-cancel' })}
        </div>
      </div>`;
    }

    const [k, id] = (this.arg || '').split('/');
    const all = U.places();
    if (k === 'go') {
      const p = all.find(q => q.id === id), R = p && U.quote(p);
      if (!R || R.len < 60) {
        return `<div class="ub-full">
          <canvas class="crs ub-map" data-r="pick"></canvas>
          <button class="ub-back" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}</button>
          <div class="ub-sheet">
            <h3>${b(X('નજીક જ છે!', 'Right around the corner'))}</h3>
            <p class="mut">${b(X('આટલા માટે ઉબેર? બે ડગલાં ચાલી નાખ.', 'You can walk there in a moment.'))}</p>
            ${this.btn('બીજી જગ્યા પસંદ કરો', 'Pick another spot', 'back', { k: 'cta ub-go' })}
          </div>
        </div>`;
      }
      U.qR = R;
      const selId = U.cls ||= 'x';
      const selClass = UBER_CLASS.find(c => c[0] === selId) || UBER_CLASS[1];
      const previewCar = selClass[6][0] || 'sedan';
      const priceNow = U.fare(R.len, selClass[5]);
      return `<div class="ub-full">
        <canvas class="crs ub-map" data-r="${esc(id)}"></canvas>
        <button class="ub-back" data-a="back" aria-label="${this.b(X('પાછા', 'Back'))}">${chev}</button>
        <div class="ub-top-pill dest"><b>${b(p.t)}</b><span>${b(navDist(R.len))} · ${b(navMins(R.time))}</span></div>
        <div class="ub-sheet ub-pick-sheet">
          <div class="ub-hero-ride">
            <div class="ub-hero-tx">
              <small>${b(X(selClass[1], selClass[2]))}</small>
              <strong class="ub-price">$${priceNow}</strong>
              <span>${b(X(selClass[3], selClass[4]))}</span>
            </div>
            <img class="ub-hero-car" data-veh="${esc(previewCar)}" data-col="${esc(DEF_CAR_COL[previewCar] || '#e9ecee')}" alt="">
          </div>
          <div class="ub-tiers">${UBER_CLASS.map(c => {
            const carId = c[6][0] || 'sedan';
            const pr = U.fare(R.len, c[5]);
            return `<button class="ub-tier${c[0] === selId ? ' sel' : ''}" data-a="ucls:${c[0]}">
              <img data-veh="${esc(carId)}" data-col="${esc(DEF_CAR_COL[carId] || '#e9ecee')}" alt="">
              <b>${b(X(c[1], c[2]))}</b>
              <strong>$${pr}</strong>
            </button>`;
          }).join('')}</div>
          ${G.police.stars ? `<p class="mut neg">${b(X('પોલીસ પાછળ છે, કોઈ ડ્રાઇવર નહીં આવે.', 'No driver will come while police are chasing you.'))}</p>` : ''}
          <button class="cta ub-go" data-a="uask:${esc(id)}" ${G.police.stars || !this.L.can(priceNow) ? 'disabled' : ''}>${b(X(`ઉબેર બોલાવો · $${priceNow}`, `Confirm ${selClass[2]} · $${priceNow}`))}</button>
        </div>
      </div>`;
    }

    return `<div class="ub-full">
      <canvas class="crs ub-map" data-r="pick"></canvas>
      <div class="ub-top-pill"><b>Uber</b><span>Regina</span></div>
      <div class="ub-sheet">
        <button class="ub-search" data-a="umap">${UI_IC.pin}<span>${b(G.waypoint ? X('મેપ પર પિન ખસેડો', 'Move pin on map') : X('ક્યાં જવું છે?', 'Where to?'))}</span></button>
        <div class="ub-places">${all.slice(0, 10).map(p => `<button class="ub-place${p.k ? ' sel' : ''}" data-a="arg:go/${esc(p.id)}">
          <i class="ub-p-ic">${UI_IC.pin}</i>
          <span class="tx"><b>${b(p.t)}</b><small>${esc(p.d)}</small></span>
          <span class="ub-dist">${b(navDist(Math.hypot(p.x - U.from.x, p.z - U.from.z) * 1.25))}</span>
        </button>`).join('')}</div>
      </div>
    </div>`;
  }

  drawRideMaps(el) {
    const G = this.G, U = G.uber;
    const cv = el.querySelector('canvas.crs[data-r]');
    if (!cv || !cv.clientWidth) return;
    const id = cv.dataset.r;
    if (id === 'pick') {
      const f = U.from;
      const pts = U.places().slice(0, 6);
      const xs = [f.x, ...pts.map(p => p.x)], zs = [f.z, ...pts.map(p => p.z)];
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      const span = Math.max(550, (Math.max(...xs) - Math.min(...xs)) * 1.4, (Math.max(...zs) - Math.min(...zs)) * 1.8);
      G.map.drawFull(cv, {
        cx, cz, scale: cv.clientWidth / span,
        blips: pts.map(p => ({ x: p.x, z: p.z, kind: 'waypoint' })),
        player: { x: f.x, z: f.z, yaw: G.heading() },
        labels: false, own: 1,
      });
      return;
    }
    U.draw(el);
  }

  // ----- 4. DOORDASH: real CC-BY food photos, vibrant scarlet mood, zero text-only rows
  eats() {
    const s = this.s;
    const M = [
      [X('પંજાબી થાળી', 'Punjabi thali'), 24, 70, 'Punjabi thali', '18 min'],
      [X('ઢોસા', 'Masala dosa'), 19, 52, 'Masala dosa', '15 min'],
      [X('ડોનેર', 'Donair'), 17, 50, 'Donair', '14 min'],
      [X('પિઝા', 'Pizza'), 26, 78, 'Pizza', '22 min'],
      [X('ફો', 'Pho'), 18, 48, 'Pho', '16 min'],
    ];
    return `<div class="dd-head">
      <h3>${this.b(X('ખાવાનું મંગાવો', 'Order hot food'))}</h3>
      <p>${this.b(X('ડિલિવરી ફી અને ટિપ સાથે · −30°માં ગરમ પહોંચશે', 'Delivery and tip included'))}</p>
      <div class="dd-hunger"><span>${this.b(X('ભૂખ', 'Hunger'))}</span><b>${Math.round(s.hunger)}%</b><div class="meter"><i style="transform:scaleX(${clamp(s.hunger / 100, 0, 1)})"></i></div></div>
    </div>
    <div class="dd-grid">${M.map(([t, c, h, key, eta]) => {
      const can = this.L.can(c);
      return `<button class="dd-card${can ? '' : ' off'}" data-a="eat:${c}:${h}" ${can ? '' : 'disabled'}>
        <div class="dd-photo">
          <img src="${FOOD_PHOTOS[key]}" alt="${esc(t.en)}" loading="eager">
          <span class="dd-eta">${eta}</span>
          <span class="dd-price">${money(c)}</span>
        </div>
        <div class="dd-info">
          <b>${this.b(t)}</b>
          <span class="dd-gain">+${h} ${this.b(X('ભૂખ', 'food'))}</span>
        </div>
      </button>`;
    }).join('')}</div>
    <button class="dd-gig" data-a="gig" ${this.G.missions.cur ? 'disabled' : ''}>
      <span><small>${this.b(X('ડ્રાઇવર બનો', 'Dash on the side'))}</small><b>${this.b(X('૪ ઓર્ડર પહોંચાડો', 'Deliver 4 orders'))}</b><em>${this.b(X('કોઈ ઇન્ટરવ્યુ નહીં', 'No interview needed'))}</em></span>
      <strong>$48+</strong>
    </button>
    <p class="fine">${this.b(X('ફોટો: Wikimedia Commons / Openverse (CC BY), CREDITS.md જુઓ.', 'Photos: Wikimedia Commons / Openverse (CC BY), see CREDITS.md.'))}</p>`;
  }

  // ----- 5. GARAGE / SGI: frosted glass over the street, one car at a time, then what is for sale
  garage() {
    const G = this.G, s = this.s, b = x => this.b(x);
    const all = Object.entries(VEHICLES).filter(([k]) => !['police', 'rickshaw', 'plow', 'citybus'].includes(k));
    const now = featuredCar(G, s), bill = s.bills.find(q => q.k === 'sgi');
    const mine = [...all.filter(([k]) => s.cars.includes(k)), ['rickshaw', VEHICLES.rickshaw]].sort((x, y) => (y[0] === now.id) - (x[0] === now.id));
    const pic = k => `<img data-veh="${esc(k)}" alt="">`;
    const kmh = v => Math.round(v.topSpeed * 3.6), find = v => `${v.en} ${v.gu}`.toLowerCase(), many = mine.length > 1;
    const plate = k => { let h = 7; for (const c of k + (s.name || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return k === now.id && now.live?.plate || `${[h, h >> 5, h >> 10].map(q => 'ABCDEFGHJKLMNPRSTVWXYZ'[(q >>> 0) % 22]).join('')} ${100 + h % 900}`; };
    const car = ([k, v], i) => {
      const free = k === 'rickshaw', due = bill && !free;
      return `<article class="sg-car" id="sg${i}" data-n="${esc(find(v))}">
        <div class="sg-pic">${pic(k)}<i></i></div>
        <h2>${b(v)}</h2>
        <div class="sg-row">
          <span class="sg-plate"><small>Saskatchewan</small><b>${esc(plate(k))}</b></span>
          <span class="sg-stat"><b>${kmh(v)}</b><small>km/h</small></span>
          <span class="sg-stat"><b>${free ? '$0' : money(40 + Math.round(v.topSpeed))}</b><small>${b(X('મહિને', 'a month'))}</small></span>
        </div>
        <div class="sg-acts">
          <button class="sg-go" data-a="call:${k}">${b(X('અહીં લાવો', 'Bring it here'))}</button>
          ${due ? `<button class="sg-due" data-a="app:bills">${b(X('વીમો બાકી', 'Pay plates'))} ${money(bill.a + bill.fee)}</button>` : ''}
        </div>
      </article>`;
    };
    const sale = all.filter(([k]) => !s.cars.includes(k)).sort((x, y) => this.price(x[1]) - this.price(y[1]));
    return `<header class="sg-top"><h3>${b(X('ગાડીઓ', 'Garage'))}</h3><span class="sg-chip${bill ? ' due' : ''}">${bill ? b(X('SGI બાકી', 'SGI due')) : `${UI_IC.check}${b(X('SGI ચાલુ', 'SGI active'))}`}</span></header>
      <label class="sg-find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.500"/></svg><input id="sgq" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="${b(X('ગાડી શોધો', 'Search cars'))}" value="${esc(this.sgq || '')}"></label>
      <div class="sg-wrap"><div class="sg-rail">${mine.map(car).join('')}</div>${many ? `<button class="sg-mv l" data-sgm="-1" aria-label="${b(X('પાછલી ગાડી', 'Previous car'))}"><svg viewBox="0 0 24 24"><path d="M14.5 5.5L8 12l6.5 6.500"/></svg></button><button class="sg-mv r" data-sgm="1" aria-label="${b(X('આગલી ગાડી', 'Next car'))}"><svg viewBox="0 0 24 24"><path d="M9.5 5.5L16 12l-6.5 6.500"/></svg></button>` : ''}</div>
      ${many ? `<div class="sg-pick">${mine.map(([k, v], i) => `<button data-sg="${i}" data-n="${esc(find(v))}" aria-label="${esc(v.en)}">${pic(k)}</button>`).join('')}</div>` : ''}
      <h4 class="sg-h">${b(X('નવી ગાડી લેવી છે?', 'Want another one?'))}</h4>
      <div class="sg-sale">${sale.map(([k, v]) => { const c = this.price(v), can = this.L.can(c); return `<button class="sg-buy" data-n="${esc(find(v))}" data-a="buycar:${k}" ${can ? '' : 'disabled'}><span class="sg-pic">${pic(k)}</span><b>${b(v)}</b><span class="sg-line"><strong>${money(c)}</strong><small>${kmh(v)} km/h</small></span></button>`; }).join('')}</div><p class="sg-none" hidden>${b(X('આ નામની ગાડી નથી.', 'No car by that name.'))}</p>`;
  }
  // hides what does not match; the page itself stays, so the keyboard does too
  sgFind() {
    const el = this.el?.querySelector('.scr'), R = el?.querySelector('.sg-rail'); if (!R) return; const w = (this.sgq || '').toLowerCase().split(/\s+/).filter(Boolean), n = [0, 0];
    for (const q of el.querySelectorAll('[data-n]')) { q.hidden = !w.every(t => q.dataset.n.includes(t)); if (!q.hidden) n[q.matches('.sg-buy') ? 1 : 0]++; }
    el.querySelector('.sg-wrap').hidden = !n[0]; el.querySelector('.sg-wrap').classList.toggle('one', n[0] < 2); el.querySelector('.sg-h').hidden = !n[1]; el.querySelector('.sg-none').hidden = !!(n[0] + n[1]); R.dispatchEvent(new Event('scroll'));
  }
  price(v) { return v.price || Math.round((v.topSpeed * v.topSpeed * 3.4 + v.mass * .5) / 50) * 50; }

  // ----- other apps (preserved intact, styled cleanly inside the new shell)
  cardPage() {
    const s = this.s, L = this.L, c = L.cardBy(this.arg.slice(5));
    if (!c) { this.arg = null; return this.bills(); }
    const I = L.cardInfo(c), lim = L.cardLim(c), def = s.payCard === c.id;
    return this.head(I.gu, I.en) + `<div class="hero" style="background:${I.c};color:#fff"><small style="color:#fff">${this.b(I)}</small><b>${money(c.bal)}</b><p style="color:#fff">${this.b(X('બાકી રકમ', 'Balance'))} · ${this.b(X('ઉપલબ્ધ', 'available'))} ${money(L.room(c))} / ${money(lim)}</p></div><div class="cell">${this.row(this.b(X('સ્ટેટમેન્ટ', 'Statement balance')), '', money(c.stmt))}${this.row(this.b(X('ઓછામાં ઓછું', 'Minimum payment')), c.due ? this.b(c.due >= s.d ? X(`${c.due - s.d} દિવસમાં`, `due in ${c.due - s.d} days`) : X('મોડું', 'late')) : '', money(c.min))}${this.row(this.b(X('વ્યાજ દર', 'Interest rate')), this.b(X('આખું ભર તો વ્યાજ નહીં', 'None if paid in full')), `${I.apr}%`)}${I.cb ? this.row(this.b(X('કૅશબૅક બાકી', 'Cash back earned')), `${I.cb}%`, money(c.cb)) : ''}${I.fee ? this.row(this.b(X('વાર્ષિક ફી', 'Annual fee')), '', money(I.fee)) : ''}${this.row(this.b(X('લેટ ચૂકવણી', 'Late payments')), '', c.late)}<button class="rw" data-a="cdef:${c.id}"><span class="tx">${this.b(X('ખરીદી આ કાર્ડથી', 'Pay with this card'))}<em>${this.b(X('દુકાનોમાં પહેલાં આ વપરાશે', 'Used first when you buy things'))}</em></span><span class="tog ${def ? 'on' : ''}"></span></button></div><div class="chips">${[['min', X('ઓછામાં ઓછું ભરો', 'Pay minimum'), c.min], ['stmt', X('સ્ટેટમેન્ટ ભરો', 'Pay statement'), c.stmt], ['all', X('બધું ભરો', 'Pay all'), c.bal]].map(([k, t, v]) => `<button data-a="cpay:${k}:${c.id}" ${v > 0 ? '' : 'disabled'}>${this.b(t)} ${money(v)}</button>`).join('')}</div>` + (c.k === 'basic' ? '' : this.btn('કાર્ડ બંધ કરો', 'Close this card', `cclose:${c.id}`, { k: 'cta alt', off: c.bal > 0 })) + this.fine();
  }
  cards() {
    const s = this.s, L = this.L;
    return `<h4>${this.b(X('મારાં કાર્ડ', 'My cards'))}</h4>` + (s.cards.length ? `<div class="cell">${s.cards.map(c => { const I = L.cardInfo(c); return this.row(`<i class="dot" style="background:${I.c}"></i>${this.b(I)}${s.payCard === c.id ? ' ✓' : ''}`, `${this.b(X('ઉપલબ્ધ', 'Available'))} ${money(L.room(c))}${c.min ? ` · ${this.b(X('ભરવાનું', 'due'))} ${money(c.min)}` : ''}`, `${money(c.bal)} ›`, `arg:card:${c.id}`); }).join('')}</div>` : `<p class="mut">${this.b(X('હજી કોઈ કાર્ડ નથી.', 'No cards yet.'))}</p>`) + this.btn('નવા કાર્ડ માટે અરજી', 'Apply for a card', 'arg:apply', { k: 'cta alt' });
  }
  applyPage() {
    const L = this.L;
    return this.head('કાર્ડ અરજી', 'Apply for a card') + `<p class="mut">${this.b(X('દરેક અરજી પર ક્રેડિટ ચેક થાય: સ્કોર −૫, ૩૦ દિવસે પાછા.', 'Every application is a hard check: −5 points, back after 30 days.'))} ${this.b(X('સ્કોર', 'Score'))} ${this.s.score}</p><div class="cell">${CARDS.map(q => { const why = L.cardWhy(q); return this.row(`<i class="dot" style="background:${q.c}"></i>${this.b(q)}`, `${this.b(q.blurb)} · ${q.apr}%<br>${why.length ? `<strong class="st-no">${this.b(why[0])}</strong>` : `<strong class="st-interview">${this.b(X('મંજૂરીની શક્યતા સારી', 'Likely approved'))}</strong>`}`, L.cardBy(q.id) ? '✓' : '›', `capply:${q.id}`, { off: !!L.cardBy(q.id) }); }).join('')}</div>` + this.fine();
  }
  career(j, p) {
    const L = this.L, rank = p.rank, avg = L.avg(p), next = rank < 4 ? LADDERS[j.id][rank + 1] : null, need = PROMO.need[rank], done = Math.min(p.n - p.since, need);
    return `<div class="hero"><small>${this.b(X('હોદ્દો', 'Position'))} · ${'★'.repeat(rank + 1)}${'☆'.repeat(4 - rank)}</small><b>${this.b(L.title(j.id))}</b><div class="meter"><i style="transform:scaleX(${(rank + 1) / 5})"></i></div><p>${money(L.wage(j.id))}/h · ${this.b(X('સરેરાશ', 'average'))} ${p.hist.length ? avg : '–'}/100</p></div><div class="cell">${this.row(this.b(X('શિફ્ટ · સળંગ સારી', 'Shifts · good streak')), '', `${p.n} · ${p.streak}`)}${this.row(this.b(X('ગેરહાજરી', 'Missed days')), '', p.miss)}${this.row(this.b(X('બોસ અને સાથીઓ', 'Boss and coworkers')), '', `${Math.round(p.rel)}/100`)}${p.eom ? this.row(this.b(X('મહિનાનો શ્રેષ્ઠ', 'Employee of the month')), '', '★ ' + p.eom) : ''}${p.warn ? this.row(`<strong class="st-no">${this.b(X('ચેતવણી', 'Warnings'))}</strong>`, '', `${p.warn}/2`) : ''}</div>` + (next ? `<h4>${this.b(X('આગળનું પ્રમોશન', 'Next promotion'))}: ${this.b(next)}</h4><div class="cell">${this.row(this.b(X('શિફ્ટ', 'Shifts')), '', `${done}/${need} ${done >= need ? '✓' : ''}`)}${this.row(this.b(X('સરેરાશ', 'Average')), '', `${avg}/${PROMO.min[rank]} ${avg >= PROMO.min[rank] ? '✓' : ''}`)}${this.row(this.b(X('કોઈ ચેતવણી નહીં', 'No warnings')), '', p.warn ? '✗' : '✓')}</div>${L.ready(p) ? `<p class="mut pos">${this.b(X('બોસ રાહ જુએ છે: કામ પર જઈ રિવ્યૂ આપ.', 'Your boss is waiting: go to work and take the review.'))}</p>` : ''}` : '') + (p.log.length ? `<h4>${this.b(X('ઇતિહાસ', 'History'))}</h4><div class="cell">${p.log.map(l => this.row(this.b(l), '', esc(l.d))).join('')}</div>` : '');
  }
  fine() { return `<p class="fine">${this.b(X('આ રમતનું ખાતું છે, સાચી બેંક નથી. ફી અને વ્યાજ કાલ્પનિક છે.', 'A pretend account inside a game. Not connected to any real bank; fees and rates are invented.'))}</p>`; }
  jobs() {
    const s = this.s, FT = f => f ? X('ફુલ ટાઇમ', 'Full-time') : X('પાર્ટ ટાઇમ', 'Part-time');
    if (this.arg) { const j = JOBS.find(j => j.id === this.arg), a = s.apps.find(a => a.id === j.id), p = this.L.post(j.id), mine = !!p, other = this.L.ft && this.L.ft !== p; return `<header><h3>${firm(j.employer, 26)}</h3></header>` + `<div class="hero"><b>${this.t(j.title)}</b><p>${this.t(j.blurb)}</p><div class="tags"><span>${money(j.wage)}/h</span><span>${mine ? this.b(FT(p.ft)) + ' · ' + this.L.hrs(j.id) + ' h' : this.b(X('ફુલ ટાઇમ કે પાર્ટ ટાઇમ', 'Full-time or part-time'))}</span><span>${this.b(X('આવડત', 'Skill'))} ${j.skill}/5</span></div></div>` + (mine ? this.career(j, p) : '') + (s.skill < j.skill && !mine ? `<p class="mut">${this.t(X(`તારી આવડત ${s.skill.toFixed(1)} છે. પહેલાં Sask Polytechમાં કોર્સ કર.`, `Your skill is ${s.skill.toFixed(1)}. Take a course at Sask Polytech first.`))}</p>` : '') + (mine ? this.btn(...(p.ft ? ['પાર્ટ ટાઇમ કરો (૪ કલાક)', 'Switch to part-time (4 h)'] : ['ફુલ ટાઇમ કરો (૮ કલાક)', 'Switch to full-time (8 h)']), `jobft:${j.id}:${p.ft ? 0 : 1}`, { off: !p.ft && !!other }) + (!p.ft && other ? `<p class="mut">${this.b(X(`${this.L.job(this.L.ft.id).employer}માં ફુલ ટાઇમ છે. પહેલાં એ છોડ.`, `You are full-time at ${this.L.job(this.L.ft.id).employer}. Leave that first.`))}</p>` : '') + this.btn('રાજીનામાનો પત્ર આપી છોડો', 'Resign with a letter', `quit:${j.id}`, { k: 'cta alt' }) : a?.st === 'interview' ? `<p class="mut">${this.t(X('ઇન્ટરવ્યુ માટે બોલાવ્યો છે! દિવસે ત્યાં પહોંચ.', 'You have an interview. Go there in person.'))}</p>` : a?.st === 'sent' ? this.btn('અરજી મોકલાઈ ગઈ', 'Application sent', 'x', { off: 1 }) : this.btn('અરજી કરો', 'Apply now', `apply:${j.id}`)) + this.btn('રસ્તો બતાવો', 'Directions', `go:${j.tie}`, { k: 'cta alt' }); }
    return this.head('નોકરી શોધો', 'Find jobs', `<span class="rt">${this.b(X('આવડત', 'Skill'))} ${s.skill.toFixed(1)}</span>`) + (s.rec >= 1.5 ? `<div class="hero" data-a="app:street"><small>${this.b(X('પોલીસ રેકોર્ડ', 'Police record'))}</small><b>${this.b(this.G.hustle.level())}</b><p>${this.b(s.rec >= 4 ? X('કોઈ કંપની નોકરી નહીં આપે. વકીલ રાખ અથવા રસ્તાનો ધંધો કર.', 'No company will hire you. Get a lawyer, or make money on the street.') : X('ઘણી કંપનીઓ ના પાડશે.', 'Many companies will turn you down.'))}</p></div>` : '') + s.jobs.map(p => { const j0 = this.L.job(p.id); return `<div class="hero" data-a="arg:${p.id}"><small>${this.b(FT(p.ft))}</small><b>${firm(j0.employer, 20)}</b><p>${this.b(this.L.title(p.id))} · ${money(this.L.wage(p.id))}/h · ${p.last === s.d ? this.b(X('આજની શિફ્ટ પૂરી', 'Shift done today')) : this.b(X('આજે શિફ્ટ બાકી', 'Shift waiting today'))}</p><button class="cta" data-a="go:${j0.tie}">${this.b(X('કામે જાવ', 'Go to work'))}</button></div>`; }).join('') + (s.jobs.length ? `<p class="mut">${this.b(X('એક ફુલ ટાઇમ અને એક પાર્ટ ટાઇમ નોકરી સાથે ચાલે.', 'You can hold one full-time and one part-time job.'))}</p>` : '') + JOBS.map(j => { const a = s.apps.find(a => a.id === j.id); return this.row(firm(j.employer, 17), `${this.b(j.title)}${a ? ` · <strong class="st-${a.st}">${this.b({ sent: X('મોકલી', 'Applied'), interview: X('ઇન્ટરવ્યુ!', 'Interview!'), no: X('ના પાડી', 'Declined') }[a.st])}</strong>` : ''}`, `${money(j.wage)}`, `arg:${j.id}`, { k: s.skill < j.skill ? 'dim' : '' }); }).join('') + (s.slips.length ? `<h4>${this.b(X('T4 સ્લિપ', 'T4 slips'))}</h4><div class="cell">${s.slips.map(t => this.row(`T4 · ${Math.floor(t.y)}`, `${this.b(X('આવકવેરો', 'Tax'))} ${money(Math.round(t.tax))} · CPP ${money(Math.round(t.cpp))} · EI ${money(Math.round(t.ei))}`, money(Math.round(t.inc)))).join('')}</div>` : '') + (s.ref ? `<p class="mut">${this.b(X('જૂના બોસનો રેફરન્સ છે: ઇન્ટરવ્યુમાં ફાયદો.', 'You have a reference letter: it helps at interviews.'))}</p>` : '') + `<p class="fine">${this.b(X('આ નોકરીઓ રમતની છે, સાચી જાહેરાત નથી.', 'Game postings only. These employers are not really hiring here.'))}</p>`;
  }
  homes() {
    const s = this.s, L = this.L;
    if (this.arg) { const h = HOMES.find(h => h.id === this.arg), d = L.spot(h.id), M = h.mates.length; return this.head(h.area, h.area) + `<div class="hero"><b>${this.t(h.type)}</b><p>${esc(d.st)} · ${'★'.repeat(h.comfort)}${'☆'.repeat(5 - h.comfort)}</p><p>${this.t(h.blurb)}</p><p>${this.t(h.catchLine)}</p><div class="tags"><span>${money(h.rent)}/mo</span><span>${this.b(X('ડિપોઝિટ', 'Deposit'))} ${money(h.deposit)}</span><span>${M ? `${M} ${this.b(X('રૂમમેટ', M > 1 ? 'room-mates' : 'room-mate'))}` : this.b(X('એકલા', 'Private'))}</span>${h.parking ? `<span>${this.b(X('પાર્કિંગ', 'Parking'))}</span>` : ''}${h.wifiIncluded ? '<span>Wi-Fi</span>' : ''}</div></div>` + (s.home === h.id ? this.btn('આ તારું ઘર છે', 'You live here', 'x', { off: 1 }) : this.btn('જોવા જાવ', 'Book a viewing', `view:${h.id}`)); }
    return this.head('ભાડાનાં ઘર', 'Homes for rent') + `<div class="hero"><small>${this.b(X('હમણાં રહે છે', 'You live at'))}</small><b>${this.b(L.home.type)}</b><p>${esc(L.home.area)} · ${money(L.home.rent)}/mo</p><button class="cta" data-a="gohome">${this.b(X('ઘરનો રસ્તો', 'Directions home'))}</button></div>` + HOMES.map(h => this.row(this.b(h.type), `${esc(h.area)} · ${h.mates.length ? h.mates.length + ' ' + this.b(X('રૂમમેટ', 'mates')) : this.b(X('એકલા', 'private'))}`, money(h.rent), `arg:${h.id}`)).join('') + `<p class="fine">${this.b(X('કાલ્પનિક જાહેરાતો. મકાનો રમત પસંદ કરે છે.', 'Invented listings. The houses are picked by the game, not really for rent.'))}</p>`;
  }
  bills() {
    const s = this.s, L = this.L;
    if (this.arg === 'apply') return this.applyPage();
    if (this.arg?.startsWith('card:')) return this.cardPage();
    return this.head('બિલ', 'Bills', `<span class="rt">${money(L.owing())}</span>`) + `<p class="mut">${this.t(X(`આજે ${L.date.gu}. બિલ દર સાત દિવસે આવે છે.`, `Today is ${L.date.en}. Bills come around every seven days.`))}</p>` + this.cards() + `<h4>${this.b(X('ભરવાનાં બિલ', 'Bills to pay'))}</h4>` + (s.bills.length ? s.bills.map((b, i) => { const d = b.due - s.d, q = BILL[b.k]; return this.row(`<i class="dot" style="background:${q.c}"></i>${this.b(q)}`, `${firm(q.who === 'Bank' ? L.bank?.short || 'Bank' : q.who, 13)} · ${d < 0 ? this.b(X(`${-d} દિવસ મોડું`, -d === 1 ? '1 day late' : `${-d} days late`)) : d ? this.b(X(`${d} દિવસમાં`, d === 1 ? 'due in 1 day' : `due in ${d} days`)) : this.b(X('આજે', 'due today'))}${b.fee ? ` · +${money(b.fee)}` : ''}`, `<span class="payb">${money(b.a + b.fee)}</span>`, `pay:${i}`, { k: d < 0 ? 'late' : '' }); }).join('') : `<p class="mut">${this.b(X('બધું ભરાઈ ગયું. શાબાશ!', 'All paid up.'))}</p>`) + `<h4>${this.b(X('દર મહિને', 'Every month'))}</h4>` + Object.entries(BILL).map(([k, q]) => { const a = k === 'card' ? 0 : L.amount(k); return a ? this.row(this.b(q), firm(q.who === 'Bank' ? L.bank?.short || '' : q.who, 13) + (s.cut[k] ? ` · <strong class="st-no">${this.b(X('કપાયેલું', 'cut off'))}</strong>` : ''), money(a)) : ''; }).join('') + `<button class="rw" data-a="auto"><span class="tx">${this.b(X('આપોઆપ ભરો', 'Pay automatically'))}<em>${this.b(X('ચેકિંગમાં પૈસા હોય તો', 'When chequing has enough'))}</em></span><span class="tog ${s.auto ? 'on' : ''}"></span></button>`;
  }
  invest() {
    const s = this.s, L = this.L;
    if (!L.bank) return this.head('રોકાણ', 'Invest') + `<p class="mut">${this.t(X('પહેલાં બેંકમાં ખાતું ખોલાવ.', 'Open a bank account first.'))}</p>` + this.btn('બેંક શોધો', 'Find a bank', 'app:bank');
    if (this.arg) { const k = this.arg, h = s.mk[k], p = h.at(-1), q = s.inv[k], ch = (p / h[Math.max(0, h.length - 25)] - 1) * 100; return this.head(k, k) + `<p class="mut">${esc(STOCKS[k][0])}</p><div class="px"><b>${money(p)}</b><span class="${ch >= 0 ? 'pos' : 'neg'}">${ch >= 0 ? '+' : ''}${ch.toFixed(1)}%</span></div>${this.spark(h, 300, 130, 1)}<div class="chips">${[50, 250, 1000].map(v => `<button data-a="trade:${k}:${v}" ${s.chq < v ? 'disabled' : ''}>${this.b(X('ખરીદો', 'Buy'))} $${v}</button>`).join('')}${q ? `<button data-a="trade:${k}:-99999999">${this.b(X('બધું વેચો', 'Sell all'))}</button><button data-a="trade:${k}:${-(q.n * p / 2)}">${this.b(X('અડધું વેચો', 'Sell half'))}</button>` : ''}</div>${q ? `<div class="hero"><small>${this.b(X('તારી પાસે', 'You own'))}</small><b>${money(Math.round(q.n * p))}</b><p class="${q.n * p >= q.c ? 'pos' : 'neg'}">${money(Math.round(q.n * p - q.c))}</p></div>` : ''}<p class="mut">${this.b(X('ચેકિંગમાં', 'In chequing'))} ${money(Math.round(s.chq))}</p>`; }
    return this.head('રોકાણ', 'Invest') + `<div class="px"><b>${money(Math.round(L.portfolio()))}</b><span>${this.b(X('પોર્ટફોલિયો', 'portfolio'))}</span></div>` + Object.keys(STOCKS).filter(k => !/^(ETH|DOGE|CHAI|JLB)$/.test(k)).map(k => { const h = s.mk[k], ch = (h.at(-1) / h[Math.max(0, h.length - 25)] - 1) * 100; return `<button class="rw st" data-a="arg:${k}"><span class="tx">${k}<em>${esc(STOCKS[k][0])}</em></span>${this.spark(h.slice(-25), 70, 26)}<span class="rt">${money(h.at(-1))}<em class="${ch >= 0 ? 'pos' : 'neg'}">${ch >= 0 ? '+' : ''}${ch.toFixed(1)}%</em></span></button>`; }).join('') + `<p class="fine">${this.b(X('ભાવ રમત બનાવે છે, સાચા બજારના નથી. રોકાણની સલાહ નથી.', 'Prices are generated by the game, not real quotes. Not investment advice.'))}</p>`;
  }
  compute() {
    const s = this.s, u = s.gpu, S = SITES[u.site], raw = u.g * UNITS.g.hr + u.h * UNITS.h.hr + u.r * UNITS.r.hr, down = s.cut.wifi || s.cut.power || s.cut.colo;
    return this.head('કમ્પ્યુટ ધંધો', 'Compute business') + `<div class="hero dark"><small>${this.b(S)}</small><b>${money(Math.round(raw * (this.G.life.gpuP || 1)))}<small>/h</small></b><p>${this.b(X('આજે', 'Today'))} ${money(Math.round(u.today))} · ${this.b(X('ગઈકાલે', 'yesterday'))} ${money(Math.round(u.last))}</p>${down ? `<p class="neg">${this.b(X('બિલ બાકી છે એટલે સર્વર બંધ!', 'Offline: a bill is unpaid'))}</p>` : ''}</div>` + Object.entries(UNITS).map(([k, q]) => this.row(`${this.b(q)} × ${u[k]}`, `~${money(q.hr)}/h · ${q.kw} kW · ${this.b(X('જગ્યા', 'room for'))} ${S.cap[k]}`, money(q.cost), `unit:${k}`, { off: u[k] >= S.cap[k] || !this.L.can(q.cost) })).join('')
      + `<h4>${this.b(X('શું ચલાવવું?', 'What should they run?'))}</h4><div class="chips"><button data-a="mode:rent" class="${u.mode === 'rent' ? 'on' : ''}">${this.b(X('GPU ભાડે આપો', 'Rent out GPUs'))}</button><button data-a="mode:train" class="${u.mode === 'train' ? 'on' : ''}" ${u.live || !raw || u.p >= 100 ? 'disabled' : ''}>${this.b(X('AI મોડેલ શીખવો', 'Train my AI'))}</button></div><button class="cta alt" data-a="baka:training">${this.b(X('બકા AI તાલીમ', 'Baka AI training'))}</button><div class="hero"><b>ChaiGPT</b>${u.live ? `<p>${u.users.toLocaleString('en-CA')} ${this.b(X('ગ્રાહક', 'subscribers'))} · ${money(Math.round(u.users * .011))}/h</p>` : `<div class="meter"><i style="transform:scaleX(${u.p / 100})"></i></div><p>${u.p.toFixed(0)}% ${this.b(X('શીખ્યું', 'trained'))}</p>${u.p >= 100 ? this.btn('લોન્ચ કરો!', 'Launch it', 'launch') : ''}`}</div><h4>${this.b(X('સર્વર ક્યાં રાખવા', 'Where they live'))}</h4>` + Object.entries(SITES).map(([k, q]) => this.row(this.b(q), `${q.cap.g} GPU · ${q.cap.h} ${this.b(X('સર્વર', 'servers'))} · ${q.cap.r} ${this.b(X('રેક', 'racks'))} · ${money(q.rent)}/mo`, u.site === k ? '✓' : q.cost ? money(q.cost) : '', `site:${k}`, { off: u.site === k || k === 'bed' && (u.h || u.r) || !this.L.can(q.cost) })).join('') + this.btn('ડેટા સેન્ટર જોવા જાવ', 'Visit the data centre', 'go:Research and Innovation Centre', { k: 'cta alt' });
  }
  ai() { return bakaView(this); }
  streetName() {
    const G = this.G, p = G.pos(), q = G.roads.near(p.x, p.z, e => e.n >= 0);
    return G.inside?.kind || (q && q.d < 60 && G.M.names[q.e.n]) || 'Regina';
  }
  bakaFacts(level) {
    const G = this.G, s = this.s, L = this.L, u = s.gpu, t = L.totals(), cash = money(G.save.cash);
    const m = G.missions.cur?.m || G.missions.target(), at = this.streetName(), c = G.player.car?.spec;
    const due = [...s.bills].sort((a, b) => a.due - b.due), first = due[0], owed = money(L.owing());
    const weather = G.sky.info, temp = G.sky.temp, pct = Math.floor(u.p), site = SITES[u.site];
    const paused = s.cut.wifi || s.cut.power || s.cut.colo;
    const raw = u.g * UNITS.g.hr + u.h * UNITS.h.hr + u.r * UNITS.r.hr;
    const status = !raw ? X('હજી GPU નથી', 'no GPUs yet') : paused ? X('બિલ બાકી એટલે બંધ', 'offline due to bills') : u.live ? X('ચાGPT ચાલુ છે', 'ChaiGPT live') : pct >= 100 ? X('લોન્ચ માટે તૈયાર', 'ready to launch') : u.mode === 'train' ? X('તાલીમ ચાલુ', 'training') : X('ભાડે આપેલ', 'renting');
    const balance = money(G.save.cash + t.chq + t.sav - L.owing());
    const local = {
      now: this.advice(),
      money: X(`રોકડ ${cash}, બેંકમાં ${money(t.chq + t.sav)}.`, `You have ${cash} in cash and ${money(t.chq + t.sav)} in the bank.`),
      rent: first ? X(`કુલ ${owed} બાકી. પહેલાં ${BILL[first.k].gu} ભર, ${money(first.a + first.fee)}.`, `You owe ${owed}. First up is ${BILL[first.k].en} for ${money(first.a + first.fee)}.`) : X('બધાં બિલ ભરાઈ ગયાં, બકા!', 'All paid up, baka!'),
      mission: m ? X(`${m.gu}. ${G.missions.cur?.s?.gu || PN[m.placeAt]?.[0] || ''}`, `${m.en}. ${G.missions.cur?.s?.en || PN[m.placeAt]?.[1] || ''}`) : X('બધાં મિશન પૂરાં!', 'You finished every mission!'),
      place: X(`તું અત્યારે અહીં છે — ${at}.`, `You're at ${at}.`),
      car: c || X('તું અત્યારે ગાડીમાં નથી.', 'You’re out of the car.'),
      cold: X(`${weather.gu}, ${temp}°C. ${temp < 0 ? 'ગરમ કોટ પહેરજે.' : 'ચા તો ચાલે ને?'}`, `${weather.en}, ${temp}°C. ${temp < 0 ? 'Wear a parka.' : 'Still time for chai.'}`),
      gpu: X(`${site.gu}, ${status.gu}. તાલીમ ${pct}%.`, `${site.en}, ${status.en}. Training at ${pct}%.`),
      job: s.jobs.length ? L.title(s.jobs[0].id) : pick(BAKA_AI.job), idle: pick(BAKA_AI.idle), crime: pick(BAKA_AI.crime), invest: pick(BAKA_AI.invest),
    };
    const now = {
      money: local.money.en, bills: [local.rent.en, ...due.map(b => `${BILL[b.k].en} ${money(b.a + b.fee)} due in ${b.due - s.d} days`)].join(', '),
      mission: local.mission.en, weather: `${weather.en} ${temp}°C`, place: at, car: c?.en || 'on foot',
      server: `${local.gpu.en} ${u.g} cards, ${u.h} 8-GPU servers, ${u.r} racks. ${G.calls.real ? 'Multiplayer' : 'Solo'}`,
      needs: `Food ${Math.round(s.hunger)}, energy ${Math.round(s.energy)}, health ${Math.round(G.player.hp)}, warmth ${Math.round(G.player.warm)} out of 100`,
      work: s.jobs.map(j => L.job(j.id).employer).join(', ') || 'unemployed',
    };
    if (level >= 1) local.budget = X(`બિલ ભર્યા પછી ${balance} રહેશે.`, `After bills, your cash and bank balance would total ${balance}.`);
    if (level >= 2) { const h = Math.ceil((100 - u.p) * 95 / raw); local.eta = pct === 100 || !raw ? local.gpu : X(`હજી ${h} કલાકની તાલીમ બાકી છે.`, `You need ${h} more training hours at this capacity.`); }
    if (level >= 3) { const rate = money(raw * (L.gpuP || 1) + u.users * .011); local.plan = !u.live || paused ? local.gpu : X(`GPU ભાડે આપીને અને ગ્રાહકો પાસેથી કલાકના આશરે ${rate} મળશે.`, `Rent the GPUs alongside subscriptions for about ${rate} per hour.`); }
    for (const k of ['budget', 'eta', 'plan']) if (local[k]) now[k] = local[k].en;
    return { now, local };
  }
  advice() {
    const s = this.s, L = this.L, late = s.bills.find(b => b.due <= s.d), iv = s.apps.find(a => a.st === 'interview');
    if (s.hunger < 25) return X('પહેલાં ખા! નજીકની લારી કે ઘરનું ફ્રિજ.', 'Eat first. Nearest food cart, or your fridge.');
    if (s.energy < 20) return X('ઊંઘ આવે છે તને. ઘેર જા.', 'You need sleep. Go home.');
    if (late) return X(`${BILL[late.k].gu} ભર: ${money(late.a + late.fee)}.`, `Pay your ${BILL[late.k].en.toLowerCase()}: ${money(late.a + late.fee)}.`);
    if (iv) { const j = L.job(iv.id); return X(`${j.employer}માં ઇન્ટરવ્યુ છે. જલદી જા!`, `You have an interview at ${j.employer}. Go!`); }
    if (!L.bank) return X('બેંકમાં ખાતું ખોલાવ. ચેકના ૫% બચશે.', 'Open a bank account and stop losing 5% on cheques.');
    if (!s.jobs.length) return X('Indeed ખોલ અને અરજી કર. Tim Hortonsથી શરૂઆત કર.', 'Open Indeed and apply. Tim Hortons is a good start.');
    if (L.due) { const e = L.job(L.due.id).employer; return X(`${e}માં આજની શિફ્ટ બાકી છે.`, `Your shift at ${e} is waiting.`); }
    if (s.home === 'couch') return X('હવે સોફો છોડ. Kijiji પર રૂમ જો.', 'Time to leave the couch. Look at rooms on Kijiji.');
    if (!s.gpu.g && s.chq > 1200) return X('એક જૂનું GPU લે અને ભાડે ચડાવ.', 'Buy one used GPU and rent it out.');
    return X('બધું સરસ છે. એક મિશન કર કે ગરબા!', 'Life is good. Do a mission, or dance.');
  }
  fare(p, P) { return Math.round(6 + Math.hypot(p.x - P.x, p.z - P.z) / 130); }
  radio() { return musicView(this); }
  learn() {
    const s = this.s;
    return this.head('ભણો', 'Take a course', `<span class="rt">${this.b(X('આવડત', 'Skill'))} ${s.skill.toFixed(1)}</span>`) + `<p class="mut">${this.t(X('દરેક કોર્સ ત્રણ કલાક લે છે અને થકવે છે.', 'Each course takes three hours and some energy.'))}</p>` + COURSES.map((c, i) => this.row(this.b(c), `${this.b(X('આવડત', 'Skill'))} → ${c.s}`, s.skill >= c.s ? '✓' : money(c.cost), `course:${i}`, { off: s.skill >= c.s || s.skill < c.s - 1 || !this.L.can(c.cost) || s.energy < 20 })).join('');
  }
  missions() {
    const G = this.G, nx = G.missions.next();
    return this.head('મિશન', 'Missions', `<span class="rt">${G.save.done.length}/${MISSIONS.length}</span>`) + (G.missions.cur ? (G.multi.others.size && !G.missions.cur.m.job ? this.btn('મિત્રોને આ મિશનમાં બોલાવો', 'Bring friends into this mission', 'mjob') : '') + this.btn('ચાલુ મિશન છોડો', 'Quit this mission', 'mquit', { k: 'cta alt' }) : '') + MISSIONS.map((m, i) => { const d = G.save.done.includes(m.id), on = d || m === nx; return this.row(on ? this.b(m) : '• • •', on && G.hud.lang() === 'both' ? esc(m.en) : '', (d ? '✓ ' : '') + '$' + m.reward, `mission:${i}`, { off: !on, k: m === nx ? 'hot' : '' }); }).join('');
  }
  team(h) {
    const G = this.G, M = G.multi, C = h ? h.crew ||= [] : [], P = [...M.others], now = performance.now();
    const W = G.calls.real ? G.calls.list.filter(p => p.on && !p.key) : [];
    if (G.calls.real) return `<h4>${this.b(X('ઑનલાઇન ખેલાડીઓ', 'Playing right now'))} · ${P.length + W.length}</h4>` + (P.length + W.length ? `<div class="cell">${P.map(([id, o]) => { const p = G.calls.from(id) || { en: o.d.n, on: 1 }, inn = !!h && M.crew.has(id), sent = now - (M.sentInv?.get(id) || -1e9) < 22000; return this.row(esc(o.d.n) + G.calls.tag({ on: 1 }), this.b(inn ? X('ટોળકીમાં છે', 'In the crew') : sent ? X('જવાબની રાહ…', 'Waiting for an answer…') : G.calls.doing(p)), !h ? null : inn ? '✓' : sent ? '…' : this.b(X('બોલાવો', 'Invite')), !h || inn || sent ? '' : `hask:${id}`); }).join('') + W.map(p => this.row(esc(p.en) + G.calls.tag(p), this.b(X('જોડાય છે…', 'Connecting to them…')))).join('')}</div>` + (h && P.some(([id]) => !M.crew.has(id)) ? this.btn('બધાને બોલાવો', 'Invite everyone', 'hcall') : '') : `<p class="mut">${this.b(X('હમણાં બીજું કોઈ ઑનલાઇન નથી. લિંક મોકલ.', 'Nobody else is online right now. Send them the link.'))}</p>`) + this.btn('લૂંટનું આમંત્રણ કૉપિ કરો', 'Copy heist invite link', 'hlink', { k: 'cta alt' }) + `<p class="fine">${this.b(X('દરેક સાથી એક થેલો વધારે ઉપાડે અને તાળામાં વધુ સમય મળે.', 'Each partner carries extra bags and buys you more time at the locks.'))}</p>`;
    return `<h4>${this.b(X('ટોળકીમાં બોલાવો', 'Invite people to the job'))}</h4><div class="cell">${G.friends.list.map(f => { const on = C.includes(f.id); return this.row(esc(G.friends.name(f)), this.b(on ? X('સાથે છે', 'In the crew') : DOING[f.act]), this.b(on ? X('કાઢો', 'Drop') : X('બોલાવો', 'Invite')), `hinv:${f.id}`); }).join('')}</div><h4>${this.b(X('સાચા મિત્રો (ઓનલાઇન)', 'Real friends online'))}</h4>` + (M.on ? (P.length ? `<div class="cell">${P.map(([id, o]) => this.row(esc(o.d.n), this.b(M.crew.has(id) ? X('તૈયાર છે', 'Ready') : X('રૂમમાં છે', 'In your room')), M.crew.has(id) ? '✓' : '')).join('')}</div>` + this.btn('બધાને લૂંટમાં બોલાવો', 'Invite everyone to the heist', 'hcall') : `<p class="mut">${this.b(X('હજી કોઈ આવ્યું નથી. લિંક મોકલ.', 'Nobody has joined yet. Send them the link.'))}</p>`) : '') + this.btn('લૂંટનું આમંત્રણ કૉપિ કરો', 'Copy heist invite link', 'hlink', { k: 'cta alt' }) + `<p class="fine">${this.b(X('દરેક સાથી એક થેલો વધારે ઉપાડે અને તાળામાં વધુ સમય મળે.', 'Each partner carries extra bags and buys you more time at the locks.'))}</p>`;
  }
  // a mission already running never locks the heist: say what happens to it instead
  parks() { const c = this.G.missions.cur; return c && c.m.id !== 'prep' ? `<p class="mut">${this.b(X(`ચાલુ મિશન “${c.m.gu}” બાજુ પર મુકાશે.`, `Your current mission, “${c.m.en}”, will be put aside for later.`))}</p>` : ''; }
  prepCard(h) {
    const c = this.G.missions.cur, on = c?.m.id === 'prep', p = PREP[h.prep], q = p.steps[0];
    return `<div class="cell">${this.row(this.b(p), this.b(q), this.b(on ? X('ચાલુ છે', 'Under way') : X('બાકી', 'To do')))}</div>` + (on ? this.btn('કામ પર પાછા જાવ', 'Back to the job', 'prepgo') + this.btn('આ તૈયારી ફરી શરૂ કરો', 'Start this prep again', 'prep', { k: 'cta alt' }) : this.parks() + this.btn('આ તૈયારી શરૂ કરો', 'Start this prep job', 'prep'));
  }
  crew() {
    const s = this.s, h = s.heist;
    return this.head('ટોળકી', 'The crew') + `<div class="hero dark"><small>${this.b(X('કાળા પૈસા', 'Dirty cash'))}</small><b>${money(s.dirty)}</b><p>${this.t(X('કીર્તિ શેઠના મિની માર્ટમાં ધોળા થાય.', "Kirti Seth's Mini Mart can clean it."))}</p></div><h4>${this.b(X('ખજાનો વૉલ્ટ', 'The Khajano Vault job'))}</h4>` + (h ? `<p class="mut">${this.b(X('પ્લાન', 'Plan'))}: ${this.b(h.mode === 'quiet' ? X('શાંત', 'Quiet') : X('ધમાકેદાર', 'Loud'))} · ${this.b(X('તૈયારી', 'prep'))} ${h.prep}/2</p>` + (h.prep < 2 ? this.prepCard(h) : this.btn('વૉલ્ટ પર જાવ', 'Go to the vault', 'go:Khajano Vault Co.')) + this.team(h) + this.btn('પ્લાન રદ કરો', 'Call it off', 'noheist', { k: 'cta alt' }) : `<p class="mut">${this.t(pick(CREW.plan))}</p>` + this.parks() + this.row(this.b(X('શાંત પ્લાન', 'Quiet plan')), this.b(X('રાત્રે, બે પેનલ અને ડાયલ, ઓછી પોલીસ', 'At night: two panels and the dial, fewer police')), '→', 'heist:quiet') + this.row(this.b(X('ધમાકેદાર પ્લાન', 'Loud plan')), this.b(X('ગમે ત્યારે, એક પેનલ, ચાર સ્ટાર', 'Any time: one panel, four stars')), '→', 'heist:loud') + (this.G.calls.real ? this.team(null) : '')) + `<h4>${this.b(X('નાનું કામ', 'Small jobs'))}</h4>` + this.row(this.b(X('મિની માર્ટનો ગલ્લો', 'Mini Mart till')), this.b(X('નજીકની દુકાન', 'Nearest branch')), '→', "go:Kirti Seth's Mini Mart") + `<p class="fine">${this.b(X('બન્ને ધંધા કાલ્પનિક છે. સાચી દુકાનો અને બેંકો લૂંટી શકાતી નથી.', 'Both targets are fictional. Real shops and banks in the game cannot be robbed.'))}</p>`;
  }
  me() {
    const s = this.s, P = this.G.player, b = s.meds?.bandages || 0, flu = Math.ceil((s.fluT || 0) / 60);
    const m = (n, v, c) => `<div class="hm"><span>${this.b(n)}</span><b>${Math.round(v)}</b><div class="meter"><i style="transform:scaleX(${v / 100});background:${c}"></i></div></div>`;
    return this.head('જીગો', 'Jigo') + `<div class="hero">${m(X('તબિયત', 'Health'), P.hp, '#e2446a')}${m(X('ગરમાવો', 'Warmth'), P.warm, '#f5a524')}${m(X('પેટ', 'Food'), s.hunger, '#53b86f')}${m(X('ઊર્જા', 'Energy'), s.energy, '#4b9bea')}${m(X('મૂડ', 'Mood'), s.mood, '#a87be8')}</div>` + this.row(this.b(X('સસ્કેચવન હેલ્થ કાર્ડ', 'Sask. Health Card')), s.hc ? this.b(X('હોસ્પિટલ ઈલાજ મફત ($0)', 'Hospital care free ($0)')) : this.b(X('હોસ્પિટલ રિસેપ્શનથી મફત લો', 'Free at hospital reception')), s.hc ? '✓' : '–') + this.row(this.b(X('પટ્ટી કિટ', 'Bandage kits')), b ? this.b(X('વાપરવા ટૅપ કરો · અથવા B દબાવો', 'Tap to use · or press B')) : this.b(X('હોસ્પિટલ ફાર્મસીમાંથી લો', 'Buy at hospital pharmacy')), `${b}/3`, b && P.hp < 100 ? 'useband' : '') + (flu > 0 ? this.row(this.b(X('શરદી-ખાંસીની સિરપ', 'Cold & flu syrup')), this.b(X('ઠંડી અડધી લાગશે', 'Cold drains half as fast')), `${flu}m`) : '') + this.row(this.b(X('દિવસ', 'Days in Regina')), '', s.d + 1) + this.row(this.b(X('સૌથી વધુ મિલકત', 'Best net worth')), '', money(Math.round(s.best))) + this.row(this.b(X('કરિયાણું', 'Groceries')), '', s.food) + this.row(this.b(X('જાડો કોટ', 'Winter parka')), '', s.coat ? '✓' : '–') + this.row(this.b(X('ઇન્ટરવ્યુનાં કપડાં', 'Interview outfit')), '', s.suit ? '✓' : '–');
  }
  news() {
    const n = this.s.news;
    return this.head('રેજાઈના ન્યૂઝ', 'Regina news') + [0, 1, 2, 3, 4].map(i => { this.s.news = n + i; const h = this.L.headline(); return `<div class="bub"><p>${this.t(h)}</p></div>`; }).join('') + ((this.s.news = n), `<p class="fine">${this.b(X('મજાકનાં સમાચાર', 'Joke headlines'))}</p>`);
  }

  // ----- actions
  act2(f, a) {
    const G = this.G, M = G.multi;
    switch (f) {
      case 'back': this.arg = this.app === 'bank' && this.arg?.startsWith('close:') ? this.arg.slice(6) : this.app === 'showroom' && this.arg?.startsWith('loan:') ? this.arg.slice(5) : null; this.render(); return 1;
      case 'dial': this.dial(a[0], a[1] === 'v'); return 1;
      case 'rsay': G.calls.quick(a[0], +a[1]); return 1;
      case 'hang': this.hang(); return 1;
      case 'say': G.talks.pick(+a[0]); return 1;
      case 'chat': this.app = 'msgs'; this.arg = a[0]; this.render(); return 1;
      case 'send': { const f = G.friends.by(a[0]), i = +a[1], T = G.friends; if (G.brain.up) return this.write(f, this.texts(f)[i], i); T.text(f.id, this.texts()[i], 1); const bk = i === 0 ? pick(f.data.at[f.join ? 'out' : f.act] || f.data.at.home) : i === 1 ? pick(f.act === 'sleep' || T.bond(f) < 30 ? SMALL.busy : SMALL.yes) : i === 3 ? pick(SMALL.thanks) : pick(f.data.textback); setTimeout(() => { T.text(f.id, bk, 0, this.app === 'msgs' && this.arg === f.id); G.sfx('phone'); if (i === 1 && f.act !== 'sleep' && T.bond(f) >= 30 && !f.join) T.invite(f); if (i === 3) T.bond(f, 2); G.persist(); }, 1300); return 1; }
      case 'tofriend': { const f = G.friends.by(a[0]); this.way(f); return 1; }
      case 'keys': G.hud.keys(() => this.open('set')); return 1;
      case 'dials': if (this.touch) { this.app = 'dials'; this.arg = null; this.render(); return 1; } this.close(); G.dials.open(); return 1;
      case 'dl': G.dials.tap(this, a[0], a.slice(1).join(':')); return 1;
      case 'opt': if (a[0] === 'q' && G.set.q !== a[1]) { G.set.auto = false; return G.pickQuality(a[1]), 1; } if (a[0] === 'vtone') { G.set.vtone = a[1]; G.sample(); } if (a[0] === 'surr' || a[0] === 'glance' || a[0] === 'bob' || a[0] === 'hz') G.set[a[0]] = a[1]; if (a[0] === 'lang') { G.set.lang = a[1]; G.hud.cache = {}; G.hud.money(); } G.persist(); this.keep = 1; this.render(); return 1;
      case 'mhost': M.host(); return 1;
      case 'sjoin': this.close(); a[0] ? G.lobby.goServer('enter', { id: a[0] }) : G.lobby.open(); return 1;
      case 'mjob': M.callJob(); return 1;
      case 'mmeet': M.meet(); this.close(); return 1;
      case 'mpin': if (G.waypoint) { M.tell('way', { x: G.waypoint.x, z: G.waypoint.z }, a[0]); G.hud.note(X('મોકલ્યું', 'Sent'), 'ok'); } return 1;
      case 'mcash': { const v = +a[1], o = M.others.get(a[0]); if (o && v > 0 && this.L.spend(v, X(`${o.d.n}ને મોકલ્યા`, `Sent to ${o.d.n}`))) { M.tell('cash', { v }, a[0]); G.hud.note(X(`${money(v)} મોકલ્યા`, `Sent ${money(v)}`), 'ok'); this.keep = 1; this.render(); } return 1; }
      case 'mjoin': M.join(this.el.querySelector('#mcode').value); document.activeElement?.blur(); return 1;
      case 'mleave': M.bye(); this.render(); return 1;
      case 'mlob': this.close(); G.lobby.open(); return 1;
      case 'mcopy': if (matchMedia('(pointer:coarse)').matches) { G.lobby.share(); return 1; } { const u = `${location.origin}${location.pathname}?room=${M.code}`; navigator.clipboard?.writeText(u).then(() => G.hud.note(X('લિંક કૉપિ થઈ ગઈ', 'Invite link copied'), 'ok'), () => G.hud.note(X(M.code, 'Room code: ' + M.code), 'ok')); return 1; }
      case 'msay': M.say(+a[0]); return 1;
      case 'mdance': M.emote = G.time + 8; this.close(); G.dance = G.time + 8; return 1;
      case 'mgo': { const id = a.join(':'), o = M.others.get(id); if (o) { this.way(o.d); G.waypoint.who = id; } return 1; } case 'mcome': M.comeTo(a.join(':')); this.close(); return 1;
    }
  }
  go(name) { const G = this.G, p = G.shops.find(name); if (!p) return; this.way(p); }
  way(p) { const G = this.G; G.waypoint = { x: p.x, z: p.z, r: 3.2 }; G.routeT = 0; G.hud.note(X('નકશા પર રસ્તો મૂકી દીધો', 'Route set on your map'), 'ok'); this.close(); }
  dials() { return this.G.own ? this.G.dials.page(this) : ''; }
  showroom() { return this.G.showroom.page(this); }
  air() { return this.G.airport.page(this); }
  race() { return this.G.race.page(this); }
  street() { return this.G.hustle.page(this); }
  do(f, a) {
    if (f === 'ask') return askBaka(this, '', a[0]);
    if (f === 'baka') { if (a[0] === 'clear') return clearBaka(this); this.app = 'ai'; this.arg = a[0] === 'training' ? 'training' : null; this.chart = null; return this.render(); }
    if (f === 'plot') { this.chart = a[0]; return this.render(); }
    if (/^dz/.test(f)) { this.keep = 1; return this.G.hustle.do(this, f, a); }
    if (/^r(go|inv|quit|k)$/.test(f)) return this.G.race.do(this, f, a);
    if (f === 'app' && a[0] === 'tune') { this.close(); return this.G.tune.open(null); }
    if (/^air/.test(f)) return this.G.airport.do(this, f, a);
    if (/^sh/.test(f)) return this.G.showroom.do(this, f, a);
    if (f === 'mus') return musicDo(this, a);
    if (this.act2(f, a)) return;
    const G = this.G, L = this.L, s = this.s; this.keep = 1;
    if (f === 'x') return;
    if (f === 'app') { if (a[0] === 'mapp') { this.close(); return G.hud.full(() => G.play()); } this.app = a[0]; this.arg = null; this.keep = 0; return this.render(); }
    if (f === 'arg') { this.arg = a.join(':'); this.keep = 0; return this.render(); }
    if (f === 'go' || f === 'branch') return this.go(a.join(':'));
    if (f === 'gohome') return this.way(L.spot(L.home.id));
    if (f === 'view') { const h = HOMES.find(h => h.id === a[0]); G.viewing = h; return this.way(L.spot(h.id)); }
    else if (f === 'useband') { G.hosp.useBandage(); }
    else if (f === 'move') L.move(a[0], a[1], a[2] === 'all' ? 'all' : +a[2], a[3] || s.bank, a[4] || a[3] || s.bank);
    else if (f === 'bmain') L.switchBank(a[0]);
    else if (f === 'bclose') { if (L.close(a[0])) { this.arg = null; this.keep = 0; } }
    else if (f === 'xfopen') { const ids = L.acctIds(), fb = a[0] && L.acct(a[0]) ? a[0] : s.bank; this.xf = { fb, fk: 'chq', tb: ids.find(k => k !== fb) || fb, tk: ids.length > 1 ? 'chq' : 'sav' }; this.arg = 'xf'; this.keep = 0; }
    else if (f === 'xfset') { if (this.xf) this.xf[a[0]] = a[1]; }
    else if (f === 'xfgo') { if (this.xf) { const v = a[0] === 'all' ? 'all' : a[0] === 'in' ? +this.el.querySelector('#xfamt')?.value : +a[0]; if (L.move(this.xf.fk, this.xf.tk, v, this.xf.fb, this.xf.tb)) G.sfx('coin'); } }
    else if (f === 'pay') L.payBill(+a[0]);
    else if (f === 'auto') s.auto = !s.auto;
    else if (f === 'apply') L.apply(a[0]);
    else if (f === 'quit') L.quit(a[0], true);
    else if (f === 'capply') { if (L.applyCard(a[0])) { this.arg = null; this.keep = 0; } }
    else if (f === 'cpay') L.payCard(a.slice(1).join(':'), a[0]);
    else if (f === 'cdef') { const id = a.join(':'); s.payCard = s.payCard === id ? null : id; }
    else if (f === 'cclose') { if (L.closeCard(a.join(':'))) { this.arg = null; this.keep = 0; } }
    else if (f === 'cod') L.overdraft(a[0] === '1');
    else if (f === 'cloc') L.openLoc();
    else if (f === 'cdraw') L.drawLoc(+a[0]);
    else if (f === 'crepay') L.repayLoc(a[0] === 'all' ? Infinity : +a[0]);
    else if (f === 'crent') L.setRent(a[0] === '1');
    else if (f === 'jobft') L.hours(a[0], a[1] === '1');
    else if (f === 'trade') L.trade(a[0], +a[1]);
    else if (f === 'unit') L.buyUnit(a[0]);
    else if (f === 'site') L.setSite(a[0]);
    else if (f === 'mode') s.gpu.mode = a[0];
    else if (f === 'launch') { this.close(); return L.launch(); }
    else if (f === 'eat') { if (L.spend(+a[0], X('DoorDash', 'DoorDash'))) { G.serve.door(+a[0], +a[1]); return; } }
    else if (f === 'gig') { this.close(); if (G.inside) G.leave(true); G.missions.gig({ id: 'skip', job: 1, gu: 'ડિલિવરી', en: 'Food delivery', reward: 0, outro: [], steps: [{ type: 'deliver', place: pick(['victoriapark', 'cathedral', 'broadway', 'warehouse']), count: 4, time: 170, gu: 'ગરમ ખાવાનું પહોંચાડો', en: 'Deliver it while it is hot' }], done: left => { const v = 48 + Math.round(Math.min(40, left * .4)); L.earn(v, X('ડિલિવરીની કમાણી', 'Courier earnings')); G.hud.big(X('બધું પહોંચી ગયું', 'All delivered'), `+${money(v)}`); }, lost: () => {} }); return; }
    else if (/^u(cls|map|ask|cancel|skip|out)$/.test(f)) { if (G.missions.cur?.m.job && f === 'uask' && G.missions.cur.s?.vehicle) return G.hud.note(X('આ કામ પહેલાં પૂરું કર', 'Finish this job first'), 'warn'); if (G.uber.do(f, a, this) === 2) return; }
    else if (f === 'call') { this.close(); if (G.inside) return G.hud.note(X('પહેલાં બહાર નીકળ', 'Go outside first'), 'warn'); const c = G.deliverCar(a[0]); c.mine = 1; G.homeCar = c; G.tune.fit(c); return G.hud.note(X('ગાડી નજીક આવી ગઈ', 'Your ride is parked nearby'), 'ok'); }
    else if (f === 'buycar') { if (L.spend(this.price(VEHICLES[a[0]]), VEHICLES[a[0]])) { s.cars.push(a[0]); G.sfx('mission_pass'); } }
    else if (f === 'stn') { G.tube.stop(); G.audio.unlock(); G.audio.radio.play(+a[0]); G.buds = 1; }
    else if (f === 'roff') { G.tube.stop(); G.audio.radio.off(); }
    else if (f === 'tube') { G.audio.unlock(); G.tube.play(G.tube.list()[+a[0]]); }
    else if (f === 'untube') { const q = s.tube.splice(+a[0], 1)[0]; if (q && G.tube.cur === q) G.tube.stop(); }
    else if (f === 'addtube') { const i = this.el.querySelector('#ytl'), q = parseLink(i.value); if (!q) { G.hud.note(X('આ YouTube લિંક નથી', 'That is not a YouTube link'), 'bad'); return; } const had = s.tube.find(o => o.id === q.id && (o.list || '') === q.list); if (!had) { q.t = 'YouTube ' + (q.list ? 'playlist' : q.id); s.tube.push(q); } G.audio.unlock(); G.tube.play(had || q); }
    else if (f === 'course') { const c = COURSES[+a[0]]; if (L.spend(c.cost, c)) { s.skill = Math.max(s.skill, c.s); s.energy = clamp(s.energy - 16, 0, 100); L.pass(3); G.sfx('mission_pass'); G.hud.note(X(`${c.gu}: પાસ!`, `${c.en}: passed`), 'ok'); } }
    else if (f === 'mission') { this.close(); if (G.inside) G.leave(true); G.missions.goTo(MISSIONS[+a[0]]); return; }
    else if (f === 'mquit') { this.close(); G.missions.fail(); return; }
    else if (f === 'heist') return G.crimes.plan(a[0]);
    else if (f === 'prepgo') { this.close(); G.routeT = 0; return G.play(); }
    else if (f === 'prep') { if (G.inside) G.leave(true); return G.crimes.prep(); }
    else if (f === 'noheist') G.crimes.callOff();
    else if (f === 'hinv') return G.crimes.invite(a[0]);
    else if (f === 'hcall') return G.multi.askHeist();
    else if (f === 'hask') return G.multi.askHeist(a.join(':'));
    else if (f === 'hlink') { this.shareHeist(); return; }
    G.persist();
    this.render();
  }
}
