// The Music app inside the phone: Home, Search, Library, Radio and Now playing, all driving the one
// YouTube player in radio.js. The video itself is never inside this markup (moving the iframe would
// restart it); a placeholder here lends its rectangle to the fixed player box.
import './music.css';
import { TUBE, parseLink, picOf, fmtLen } from './radio.js';
import { RADIO_STATIONS } from './audio.js';
import { esc } from './hud.js';
import { X } from './lifeui.js';
import { mySongs, addSongs, dropSong } from './mysongs.js';

export const PL_MAX = 20;
export const PL_ITEMS_MAX = 100;
export const LIB_MAX = 60;
export const PL_NAME_MAX = 40;
const TITLE_MAX = 120;
const BY_MAX = 80;
const PIC_MAX = 300;
const ID_MAX = 40;
const LIST_MAX = 80;
const FILE_MAX = 60;
const RECENT_MAX = 10;

const escQ = s => esc(s).replace(/"/g, '&quot;');
const cut = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
export const cleanName = s => cut(s, PL_NAME_MAX);
export const sameTrack = (a, b) => a && b && (a.id || '') === (b.id || '') && (a.list || '') === (b.list || '') && (a.file || '') === (b.file || '');
export const normTrack = t => {
  const o = { id: cut(t?.id, ID_MAX), t: cut(t?.t, TITLE_MAX), by: cut(t?.by || (t?.file ? '' : 'YouTube'), BY_MAX) };
  if (t?.list) o.list = cut(t.list, LIST_MAX);
  if (t?.file) o.file = cut(t.file, FILE_MAX);
  if (t?.gu) o.gu = cut(t.gu, TITLE_MAX);
  if (t?.pic) o.pic = String(t.pic).trim().slice(0, PIC_MAX);
  const len = Math.max(0, Math.round(+t?.len || 0));
  if (len) o.len = len;
  return o;
};

export const IC = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2.5v14H6zM20 5v14L9.5 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 5H18v14h-2.5zM4 5v14l10.5-7z"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h4l10 12h3M21 6h-4l-2.4 2.9M14.6 12l2.4 3M4 18h4l2.4-2.9M17 3l4 3-4 3M17 15l4 3-4 3"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4M3 11v-1a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v1a3 3 0 0 1-3 3H3"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-8 9 8v10H14v-6h-4v6H3z"/></svg>',
  lib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>',
  radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9h14v11H5zM8 9l9-5M9.5 14.5h.1M13 13h4M13 16h4"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
  vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l7 4V6L7 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 17.5A2.8 2.8 0 1 1 6.2 14.7c.5 0 1 .1 1.4.3V4.8L20 2.5v12.7a2.8 2.8 0 1 1-2.8-2.8c.5 0 1 .1 1.4.3V5.6L9.6 7.3v10.2z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z"/></svg>',
  queue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h12M4 11h12M4 16h8M17 14v6M14 17h6"/></svg>',
};

// Always return a valid { recent, playlists } shape; every write replaces the arrays/object so cloud.js notices.
export function musicStore(G) {
  const s = G.life.s;
  if (!s.music || typeof s.music !== 'object') s.music = { recent: [], playlists: [] };
  if (!Array.isArray(s.music.recent)) s.music = { ...s.music, recent: [] };
  if (!Array.isArray(s.music.playlists)) s.music = { ...s.music, playlists: [] };
  return s.music;
}
function saveMusic(G, next) {
  G.life.s.music = next;
  G.persist?.();
  G.cloud?.own?.();
}

export function inLib(G, t) {
  if (!t || t.file) return false;
  return (G.life.s.tube || []).some(q => sameTrack(q, t));
}
export function addToLib(G, t) {
  if (!t || t.file) return { ok: false, why: 'file' };
  const s = G.life.s, cur = Array.isArray(s.tube) ? s.tube : [];
  if (cur.some(q => sameTrack(q, t))) return { ok: false, why: 'dup' };
  if (cur.length >= LIB_MAX) return { ok: false, why: 'full' };
  s.tube = [...cur, normTrack(t)];
  G.persist?.(); G.cloud?.own?.();
  return { ok: true };
}
export function removeFromLib(G, t) {
  const s = G.life.s, cur = Array.isArray(s.tube) ? s.tube : [];
  if (!cur.some(q => sameTrack(q, t))) return false;
  s.tube = cur.filter(q => !sameTrack(q, t));
  G.persist?.(); G.cloud?.own?.();
  return true;
}

export function createPlaylist(G, rawName, initialItems = []) {
  const m = musicStore(G);
  const name = cleanName(rawName);
  if (!name) return { ok: false, why: 'name' };
  if (m.playlists.length >= PL_MAX) return { ok: false, why: 'full' };
  const seen = [];
  for (const t of initialItems) {
    if (!t || (!t.id && !t.list && !t.file)) continue;
    const nt = normTrack(t);
    if (!seen.some(q => sameTrack(q, nt)) && seen.length < PL_ITEMS_MAX) seen.push(nt);
  }
  const playlists = [...m.playlists, { name, items: seen }];
  saveMusic(G, { ...m, playlists });
  return { ok: true, index: playlists.length - 1, name, count: seen.length };
}
export function renamePlaylist(G, idx, rawName) {
  const m = musicStore(G), name = cleanName(rawName);
  if (!name) return { ok: false, why: 'name' };
  if (!m.playlists[idx]) return { ok: false, why: 'missing' };
  const playlists = m.playlists.map((p, i) => i === idx ? { ...p, name, items: [...p.items] } : p);
  saveMusic(G, { ...m, playlists });
  return { ok: true, name };
}
export function deletePlaylist(G, idx) {
  const m = musicStore(G);
  if (!m.playlists[idx]) return false;
  const playlists = m.playlists.filter((_, i) => i !== idx);
  saveMusic(G, { ...m, playlists });
  return true;
}
export function toggleTrackInPlaylist(G, plIdx, track) {
  const m = musicStore(G), p = m.playlists[plIdx];
  if (!p || !track) return { ok: false, why: 'missing' };
  const nt = normTrack(track);
  const has = p.items.some(q => sameTrack(q, nt));
  if (!has && p.items.length >= PL_ITEMS_MAX) return { ok: false, why: 'full' };
  const items = has ? p.items.filter(q => !sameTrack(q, nt)) : [...p.items, nt];
  const playlists = m.playlists.map((pl, i) => i === plIdx ? { ...pl, items } : pl);
  saveMusic(G, { ...m, playlists });
  return { ok: true, added: !has, name: p.name };
}
export function removePlaylistItem(G, plIdx, itemIdx) {
  const m = musicStore(G), p = m.playlists[plIdx];
  if (!p || !p.items[itemIdx]) return false;
  const items = p.items.filter((_, i) => i !== itemIdx);
  const playlists = m.playlists.map((pl, i) => i === plIdx ? { ...pl, items } : pl);
  saveMusic(G, { ...m, playlists });
  return true;
}
export function movePlaylistItem(G, plIdx, itemIdx, dir) {
  const m = musicStore(G), p = m.playlists[plIdx];
  const j = itemIdx + dir;
  if (!p || !p.items[itemIdx] || !p.items[j]) return false;
  const items = [...p.items];
  [items[itemIdx], items[j]] = [items[j], items[itemIdx]];
  const playlists = m.playlists.map((pl, i) => i === plIdx ? { ...pl, items } : pl);
  saveMusic(G, { ...m, playlists });
  return true;
}
export function saveQueueAsPlaylist(G, rawName) {
  const q = G.tube?.queue || [];
  if (!q.length) return { ok: false, why: 'empty' };
  return createPlaylist(G, rawName, q);
}
export function importPlaylistLink(G, rawLink, rawName) {
  const q = parseLink(rawLink);
  if (!q) return { ok: false, why: 'link' };
  const entry = normTrack({ id: q.id || '', list: q.list || '', t: 'YouTube ' + (q.list ? 'playlist ' + q.list.slice(0, 10) : q.id), by: 'YouTube' });
  const name = cleanName(rawName) || (q.list ? 'YouTube Playlist' : 'YouTube');
  const res = createPlaylist(G, name, [entry]);
  if (!res.ok) return res;
  return { ...res, entry, isList: !!q.list };
}

export function plTotalLen(p) {
  let s = 0;
  for (const t of p?.items || []) s += Math.max(0, Math.round(+t?.len || 0));
  return s;
}
export function plCoverHtml(p, cls = 'mus-picwrap') {
  const pics = [];
  for (const t of p?.items || []) {
    const u = picOf(t);
    if (u && !pics.includes(u)) pics.push(u);
    if (pics.length >= 4) break;
  }
  if (pics.length >= 2) {
    const cells = [];
    for (let i = 0; i < 4; i++) cells.push(pics[i] ? `<img src="${escQ(pics[i])}" alt="" loading="lazy" onerror="this.remove()">` : `<i>${IC.note}</i>`);
    return `<span class="${cls} pl-grid">${cells.join('')}</span>`;
  }
  if (pics.length === 1) return `<span class="${cls}"><i>${IC.note}</i><img src="${escQ(pics[0])}" alt="" loading="lazy" onerror="this.remove()"></span>`;
  return `<span class="${cls}"><i>${IC.note}</i></span>`;
}

const same = sameTrack;
const norm = normTrack;
const store = musicStore;
const st = phone => phone._mus ||= {
  tab: 'home', q: '', results: null, state: 'idle', err: '',
  menu: -1, lmenu: -1, plView: -1, link: '',
  sheet: null, sheetNew: '', // { track }
  plNewName: '', plRenameOpen: false, plRenameVal: '', plDelArm: -1,
  qSaveOpen: false, qSaveName: '',
  impLink: '', impName: '', impOpen: false,
};

export async function searchYouTube(q) {
  let r;
  try { r = await fetch('/api/yt?q=' + encodeURIComponent(q), { headers: { accept: 'application/json' } }); }
  catch { const e = new Error('offline'); e.code = 'offline'; throw e; }
  const b = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(b.error || 'busy'); e.code = b.error === 'limit' ? 'limit' : b.error === 'off' ? 'off' : 'busy'; throw e; }
  return Array.isArray(b.items) ? b.items : [];
}

function plMeta(phone, p) {
  const n = p?.items?.length || 0;
  const dur = fmtLen(plTotalLen(p));
  const songs = phone.b(X(`${n} ગીત`, `${n} ${n === 1 ? 'song' : 'songs'}`));
  return dur ? `${songs} · ${dur}` : songs;
}
function isTypingTarget(el) { return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'); }

function bind(phone) {
  const G = phone.G, S = st(phone);
  if (!phone._musTubeBound) {
    phone._musTubeBound = 1;
    G.tube.listeners.add(T => {
      if (T.cur && phone._musCur !== T.cur) {
        phone._musCur = T.cur;
        const m = store(G), q = norm(T.cur);
        saveMusic(G, { ...m, recent: [q, ...m.recent.filter(x => !same(x, q))].slice(0, RECENT_MAX) });
      }
      if (phone.el?.isConnected && phone.app === 'radio' && !isTypingTarget(document.activeElement) && !S.sheet) phone.refresh();
    });
  }
  const root = phone.el; if (!root || root._musBound) return; root._musBound = 1;
  root.addEventListener('focusin', e => {
    if (isTypingTarget(e.target) && e.target.closest('.mus, .mus-sheet-wrap')) G.typing = true;
  });
  root.addEventListener('focusout', e => {
    if (isTypingTarget(e.target) && e.target.closest('.mus, .mus-sheet-wrap') && !root.contains(e.relatedTarget)) G.typing = false;
  });
  root.addEventListener('keydown', e => {
    if (isTypingTarget(e.target) && e.target.closest('.mus, .mus-sheet-wrap')) {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); e.target.blur(); return; }
      if (e.key === 'Enter') {
        if (e.target.id === 'musq') { e.preventDefault(); doSearch(phone); }
        else if (e.target.id === 'muspl') { e.preventDefault(); musicDo(phone, ['newpl']); }
        else if (e.target.id === 'mussheetpl') { e.preventDefault(); musicDo(phone, ['shnew']); }
        else if (e.target.id === 'musplren') { e.preventDefault(); musicDo(phone, ['plren']); }
        else if (e.target.id === 'musqsave') { e.preventDefault(); musicDo(phone, ['qsave']); }
        else if (e.target.id === 'muslink') { e.preventDefault(); musicDo(phone, ['addlink']); }
        else if (e.target.id === 'musimpname' || e.target.id === 'musimplink') { e.preventDefault(); musicDo(phone, ['impdo']); }
      }
    }
  });
  root.addEventListener('input', e => {
    const id = e.target.id;
    if (id === 'musq') S.q = e.target.value;
    else if (id === 'muslink') S.link = e.target.value;
    else if (id === 'muspl') S.plNewName = e.target.value;
    else if (id === 'mussheetpl') S.sheetNew = e.target.value;
    else if (id === 'musplren') S.plRenameVal = e.target.value;
    else if (id === 'musqsave') S.qSaveName = e.target.value;
    else if (id === 'musimplink') S.impLink = e.target.value;
    else if (id === 'musimpname') S.impName = e.target.value;
    if (e.target.dataset?.musSeek !== undefined) S.seeking = 1;
  });
  root.addEventListener('change', e => {
    if (e.target.dataset?.musSeek !== undefined) { G.tube.seekFrac(+e.target.value / 1000); S.seeking = 0; }
  });
  root.addEventListener('pointerdown', e => { if (e.target.dataset?.musSeek !== undefined) S.seeking = 1; });
  root.addEventListener('pointerup', e => { if (e.target.dataset?.musSeek !== undefined) S.seeking = 0; });
}

function sheetHtml(phone) {
  const G = phone.G, S = st(phone), t = S.sheet?.track;
  if (!t) return '';
  const m = store(G), saved = inLib(G, t), b = (gu, en) => phone.b(X(gu, en));
  const title = phone.b({ gu: t.gu || t.t || '', en: t.t || t.gu || '' });
  const sub = esc(t.by || (t.file ? b('મારું ગીત', 'My song') : 'YouTube'));
  const libRow = t.file
    ? `<div class="mus-sh-row mut"><span class="mus-sh-ic">${IC.note}</span><span class="mus-tx"><b>${b('મારું ગીત (આ ડિવાઇસ પર)', 'My song (on this device)')}</b></span></div>`
    : `<button class="mus-sh-row${saved ? ' on' : ''}" data-a="mus:shlib"><span class="mus-sh-ic">${saved ? IC.check : IC.plus}</span><span class="mus-tx"><b>${saved ? b('લાઈબ્રેરીમાં છે (કાઢવા ટેપ કરો)', 'In library (tap to remove)') : b('લાઈબ્રેરીમાં ઉમેરો', 'Add to library')}</b></span></button>`;
  const pls = m.playlists.map((p, i) => {
    const has = p.items.some(q => same(q, t));
    return `<button class="mus-sh-row${has ? ' on' : ''}" data-a="mus:shtog:${i}">${plCoverHtml(p, 'mus-sh-cov')}<span class="mus-tx"><b>${esc(p.name)}</b><em>${plMeta(phone, p)}</em></span><span class="mus-sh-tick">${has ? IC.check : IC.plus}</span></button>`;
  }).join('');
  return `<div class="mus-sheet-wrap" data-a="mus:shclose"><div class="mus-sheet" role="dialog" aria-label="${escQ(b('પ્લેલિસ્ટમાં ઉમેરો', 'Add to playlist'))}" data-hold>
    <div class="mus-sh-head">${picHtml(t)}<div class="mus-tx"><b>${title}</b><em>${sub}</em></div><button class="mus-sq" data-a="mus:shclose" aria-label="${phone.b(X('બંધ કરો', 'Close'))}">✕</button></div>
    <div class="mus-sh-body">
      <div class="mus-sh-quick"><button data-a="mus:shnext">${b('પછી વગાડો', 'Play next')}</button><button data-a="mus:shqueue">${b('કતારમાં ઉમેરો', 'Add to queue')}</button></div>
      ${libRow}
      <div class="mus-sh-sec">${b('પ્લેલિસ્ટ', 'Playlists')} · ${m.playlists.length}/${PL_MAX}</div>
      ${pls || `<p class="mut">${b('હજી કોઈ પ્લેલિસ્ટ નથી. નીચે બનાવો.', 'No playlists yet. Create one below.')}</p>`}
      <form class="mus-sh-new" onsubmit="return false">
        <input id="mussheetpl" type="text" maxlength="${PL_NAME_MAX}" placeholder="${escQ(b('નવી પ્લેલિસ્ટનું નામ', 'New playlist name'))}" value="${escQ(S.sheetNew || '')}" aria-label="${phone.b(X('નવી પ્લેલિસ્ટનું નામ', 'New playlist name'))}">
        <button type="button" class="cta" data-a="mus:shnew">${b('બનાવો', 'Create')}</button>
      </form>
    </div>
  </div></div>`;
}

function syncSheetMount(phone) {
  const ph = phone.el?.querySelector('.ph');
  if (!ph) return;
  const S = st(phone);
  const old = ph.querySelector('.mus-sheet-wrap');
  if (!S.sheet?.track || phone.app !== 'radio') {
    if (old) old.remove();
    return;
  }
  const html = sheetHtml(phone);
  if (old) {
    const sc = old.querySelector('.mus-sh-body')?.scrollTop || 0;
    old.outerHTML = html;
    const nw = ph.querySelector('.mus-sheet-wrap .mus-sh-body');
    if (nw) nw.scrollTop = sc;
  } else {
    ph.insertAdjacentHTML('beforeend', html);
  }
}

function afterRender(phone) {
  bind(phone);
  const G = phone.G, S = st(phone);
  syncSheetMount(phone);
  requestAnimationFrame(() => {
    if (!phone.el?.isConnected) return;
    const slot = phone.el.querySelector('[data-mus-slot]');
    if (slot && !S.sheet?.track) G.tube.claimSlot(slot, 'phone'); else G.tube.releaseSlot('phone');
    G.tube.syncSlot();
  });
  if (!phone._musTimer) phone._musTimer = setInterval(() => {
    if (!phone.el?.isConnected || phone.app !== 'radio') {
      clearInterval(phone._musTimer); phone._musTimer = null;
      G.typing = false;
      phone.el?.querySelector('.mus-sheet-wrap')?.remove();
      G.tube.releaseSlot('phone');
      return;
    }
    G.tube.syncSlot();
    if (S.seeking) return;
    const T = G.tube, { t, d } = T.getPos(), pc = d ? Math.min(100, t / d * 100) : 0;
    const sk = phone.el.querySelector('[data-mus-seek]'); if (sk && document.activeElement !== sk) sk.value = Math.round(pc * 10);
    const lab = phone.el.querySelector('[data-mus-cur]'); if (lab) lab.textContent = fmtLen(t) || '0:00';
    const dl = phone.el.querySelector('[data-mus-dur]'); if (dl) dl.textContent = fmtLen(d);
  }, 400);
}

const titleOf = (phone, t) => phone.b({ gu: t?.gu || t?.t || '', en: t?.t || t?.gu || '' });
const picHtml = t => `<span class="mus-picwrap"><i>${IC.note}</i>${picOf(t) ? `<img src="${escQ(picOf(t))}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
const addBtn = (phone, src, idx, extra = '') => `<button class="mus-sq mus-add" data-a="mus:sh:${src}:${idx}" aria-label="${phone.b(X('પ્લેલિસ્ટમાં ઉમેરો', 'Add to playlist'))}" title="${phone.b(X('પ્લેલિસ્ટમાં ઉમેરો', 'Add to playlist'))}">${IC.plus}</button>${extra}`;
function trackRow(phone, t, main, extra = '') {
  const T = phone.G.tube, cur = same(T.cur, t);
  return `<div class="mus-row${cur ? ' cur' : ''}"><button class="mus-main" data-a="mus:${main}">${picHtml(t)}<span class="mus-tx"><b>${titleOf(phone, t)}</b><em>${esc(t.by || (t.file ? phone.b(X('મારું ગીત', 'My song')) : 'YouTube'))}${t.len ? ' · ' + fmtLen(t.len) : ''}</em></span>${cur ? `<span class="mus-eq">${IC.note}</span>` : ''}</button>${extra}</div>`;
}

function foot(phone) {
  const G = phone.G, S = st(phone), T = G.tube, cur = T.cur;
  const tabs = [['home', 'ઘર', 'Home', IC.home], ['search', 'શોધ', 'Search', IC.search], ['library', 'લાઈબ્રેરી', 'Library', IC.lib], ['radio', 'રેડિયો', 'Radio', IC.radio]];
  const mini = cur && S.tab !== 'now' ? `<button class="mus-mini" data-a="mus:tab:now">${picHtml({ ...cur, t: T.liveTitle || cur.t })}
    <span class="mus-tx"><b>${esc(T.liveTitle || (phone.G.hud.lang() === 'en' ? cur.t : cur.gu || cur.t) || 'YouTube')}</b><em>${esc(T.liveAuthor || cur.by || 'YouTube')}</em></span>
    <span class="mus-minibtn" data-a="mus:toggle" role="button" aria-label="${phone.b(X('વગાડો કે રોકો', 'Play or pause'))}">${T.isPlaying() ? IC.pause : IC.play}</span></button>` : '';
  return `<div class="mus-foot">${mini}<nav class="mus-tabs" aria-label="${phone.b(X('સંગીત', 'Music'))}">${tabs.map(([k, gu, en, i]) => `<button data-a="mus:tab:${k}" class="${S.tab === k ? 'on' : ''}" aria-label="${en}">${i}<span>${phone.b(X(gu, en))}</span></button>`).join('')}</nav></div>`;
}

// how the music reaches the car: YouTube through its own window (laptops), the player's own files everywhere
function speakers(phone) {
  const G = phone.G, T = G.tube, L = mySongs(), b = (gu, en) => phone.b(X(gu, en));
  return `<h4>${b('ગાડીનાં સ્પીકર', 'Car speakers')}</h4>` + (T.win ? `<p class="mut">${b('YouTube ગાડીનાં સ્પીકરમાં વાગે છે ✓', 'YouTube is playing through the car’s speakers ✓')}</p><button class="cta alt" data-a="mus:winoff">${b('પાછું સાદું કરો', 'Back to the normal player')}</button>`
    : T.canLink ? `<p class="mut">${b('ગીત સીધું ગાડીનાં સ્પીકરમાંથી સંભળાશે. એક નાની બારી ખૂલશે; એમાં શરૂ કરો દબાવી આ ટેબ શેર કરવાની હા પાડો.', 'Hear YouTube from the car itself. A small window opens: press Start there and allow sharing that tab.')}</p><button class="cta" data-a="mus:win">${b('YouTube ગાડીનાં સ્પીકરમાં', 'YouTube through the car’s speakers')}</button>`
    : `<p class="mut">${b('આ બ્રાઉઝર YouTube નો અવાજ ગેમને આપતું નથી. નીચે ઉમેરેલાં તમારાં ગીતો અને રેડિયો ગાડીનાં સ્પીકરમાં વાગશે.', 'This browser does not let the game shape YouTube’s sound. Your own songs below, and the radio, do play through the car’s speakers.')}</p>`)
    + `<h4>${b('મારાં ગીતો', 'My songs')}${L.length ? ' · ' + L.length : ''}</h4>` + L.map((t, i) => trackRow(phone, t, `my:${i}`, addBtn(phone, 'my', i, `<button class="mus-sq" data-a="mus:mydel:${i}" aria-label="${phone.b(X('દૂર કરો', 'Remove'))}">✕</button>`))).join('')
    + `<button class="cta${L.length ? ' alt' : ''}" data-a="mus:myadd">${b('મારી ગીતની ફાઇલ ઉમેરો', 'Add my music files')}</button><p class="fine">${b('ફાઇલ આ ડિવાઇસ પર જ રહે છે.', 'Files stay on this device.')}</p>`;
}

function plRow(phone, p, i, extra = '') {
  return `<div class="mus-row"><button class="mus-main" data-a="mus:plopen:${i}">${plCoverHtml(p)}<span class="mus-tx"><b>${esc(p.name)}</b><em>${plMeta(phone, p)}</em></span></button><button class="mus-sq" data-a="mus:plplay:${i}" aria-label="${phone.b(X('વગાડો', 'Play'))}">${IC.play}</button>${extra}</div>`;
}

function home(phone) {
  const G = phone.G, m = store(G), T = G.tube;
  const rec = m.recent.slice(0, 6);
  const pls = m.playlists;
  return `<h4>${phone.b(X('ગુજરાતી સંગ્રહ · YouTube', 'Gujarati collections · YouTube'))}</h4>
  <div class="mus-cards">${TUBE.map((t, i) => `<div class="mus-card"><button class="mus-cardtap" data-a="mus:col:${i}"><span class="mus-cardpic">${picHtml(t)}</span><b>${titleOf(phone, t)}</b><em>${esc(t.by || 'YouTube')}</em></button><button class="mus-cardadd" data-a="mus:sh:col:${i}" aria-label="${phone.b(X('પ્લેલિસ્ટમાં ઉમેરો', 'Add to playlist'))}">${IC.plus}</button></div>`).join('')}</div>
  ${rec.length ? `<h4>${phone.b(X('આગળ સાંભળો', 'Continue listening'))}</h4>` + rec.map((t, i) => trackRow(phone, t, `rec:${i}`, addBtn(phone, 'rec', i))).join('') : ''}
  ${speakers(phone)}
  <h4>${phone.b(X('તમારી પ્લેલિસ્ટ', 'Your playlists'))}${pls.length ? ' · ' + pls.length : ''}</h4>
  ${pls.length ? pls.map((p, i) => plRow(phone, p, i)).join('') : `<p class="mut">${phone.b(X('હજી કોઈ પ્લેલિસ્ટ નથી. લાઈબ્રેરીમાં બનાવો.', 'No playlists yet. Make one in Library.'))}</p>`}
  <h4>${phone.b(X('રમતનાં સ્ટેશન', 'Game stations'))}</h4>
  <div class="cell">${RADIO_STATIONS.slice(0, 4).map((q, n) => phone.row(esc(phone.G.hud.lang() === 'en' ? q.name : q.nameGu), esc(q.tagline), (G.audio.radio?.index === n && !T.on) ? '♪' : '▶', `mus:stn:${n}`)).join('')}</div>
  <p class="fine">${phone.b(X('ગીતો YouTube પરથી વાગે છે. કવર પર "YouTube" લખેલું નામ કંપનીનું છે.', 'Songs play from YouTube. Anything marked YouTube belongs to YouTube.'))}</p>`;
}

function searchView(phone) {
  const S = st(phone);
  let body = '';
  if (S.state === 'short') body = `<p class="mut">${phone.b(X('ઓછામાં ઓછા બે અક્ષર લખો, પછી શોધો દબાવો.', 'Type at least two letters, then tap Search.'))}</p>`;
  else if (S.state === 'load') body = `<p class="mut">${phone.b(X('YouTube પર શોધીએ છીએ…', 'Searching YouTube…'))}</p>`;
  else if (S.state === 'err') {
    body = S.err === 'limit'
      ? `<p class="mut">${phone.b(X('આજની શોધની મર્યાદા પૂરી થઈ છે. લિંક, લાઈબ્રેરી અને રેડિયો હજી ચાલુ છે.', 'Today’s search limit is reached. Links, your library and radio still work.'))}</p>`
      : S.err === 'off'
        ? `<p class="mut">${phone.b(X('શોધ હાલ બંધ છે. લિંક ચોંટાડીને ગીત ઉમેરો, અથવા લાઈબ્રેરી અને રેડિયો વાપરો.', 'Search is not available right now. Paste a link to add a song, or use your library and radio.'))}</p>`
        : `<p class="mut">${phone.b(X('ઇન્ટરનેટ નથી કે YouTube મળતું નથી. લિંક, લાઈબ્રેરી અને રેડિયો હજી ચાલુ છે.', 'No connection, or YouTube could not be reached. Links, your library and radio still work.'))}</p>`;
  } else if (S.state === 'done' && S.results?.length === 0) body = `<p class="mut">${phone.b(X(`“${S.q}” માટે કોઈ ગીત મળ્યું નથી. બીજા શબ્દો અજમાવો.`, `No songs found for “${S.q}”. Try other words.`))}</p>`;
  else if (S.state === 'done') body = S.results.map((t, i) => {
    const menu = S.menu === i ? `<div class="mus-menu"><button data-a="mus:nextres:${i}">${phone.b(X('પછી વગાડો', 'Play next'))}</button><button data-a="mus:queueres:${i}">${phone.b(X('કતારમાં ઉમેરો', 'Add to queue'))}</button><button data-a="mus:sh:res:${i}">${phone.b(X('પ્લેલિસ્ટમાં ઉમેરો', 'Add to playlist'))}</button><button data-a="mus:addres:${i}">${phone.b(X('લાઈબ્રેરીમાં ઉમેરો', 'Add to library'))}</button></div>` : '';
    return trackRow(phone, t, `playres:${i}`, addBtn(phone, 'res', i, `<button class="mus-sq" data-a="mus:menu:${i}" aria-label="${phone.b(X('વધુ', 'More'))}">${IC.dots}</button>`)) + menu;
  }).join('');
  else body = `<p class="mut">${phone.b(X('ગીતનું નામ કે ગાયક લખો, પછી શોધો દબાવો અથવા Enter દબાવો.', 'Type a song or singer, then tap Search or press Enter.'))}</p>
    <div class="chips">${['Praful Dave', 'Hemu Gadhvi', 'Gujarati bhajan', 'Old Gujarati film songs'].map(q => `<button data-a="mus:try:${escQ(q)}">${esc(q)}</button>`).join('')}</div>`;
  return `<form class="mus-search" onsubmit="return false"><span class="mus-sic">${IC.search}</span><input id="musq" type="search" autocomplete="off" autocapitalize="off" enterkeyhint="search" placeholder="${escQ(phone.b(X('ગીતો શોધો', 'Search songs')))}" value="${escQ(S.q)}" aria-label="${phone.b(X('શોધો', 'Search'))}"><button type="button" class="mus-go" data-a="mus:search">${phone.b(X('શોધો', 'Search'))}</button></form>
  ${body}
  <h4>${phone.b(X('લિંકથી ઉમેરો', 'Add from a link'))}</h4>
  <form class="add" onsubmit="return false"><input type="url" inputmode="url" id="muslink" placeholder="youtube.com/watch?v=…" value="${escQ(S.link || '')}" aria-label="${phone.b(X('YouTube લિંક', 'YouTube link'))}"><button type="button" class="cta" data-a="mus:addlink">${phone.b(X('ઉમેરો', 'Add'))}</button></form>
  <p class="fine">YouTube</p>`;
}

function plDetailView(phone, p, idx) {
  const S = st(phone), b = (gu, en) => phone.b(X(gu, en));
  const delArmed = S.plDelArm === idx;
  const renForm = S.plRenameOpen ? `<form class="add mus-inline" onsubmit="return false"><input id="musplren" type="text" maxlength="${PL_NAME_MAX}" value="${escQ(S.plRenameVal)}" placeholder="${escQ(b('નવું નામ', 'New name'))}" aria-label="${phone.b(X('પ્લેલિસ્ટનું નામ બદલો', 'Rename playlist'))}"><button type="button" class="cta" data-a="mus:plren">${b('સાચવો', 'Save')}</button></form>` : '';
  const items = p.items.length
    ? p.items.map((t, i) => trackRow(phone, t, `plitem:${idx}:${i}`,
      `<button class="mus-sq mus-sm" data-a="mus:plup:${idx}:${i}" ${i ? '' : 'disabled'} aria-label="${phone.b(X('ઉપર ખસેડો', 'Move up'))}">${IC.up}</button>`
      + `<button class="mus-sq mus-sm" data-a="mus:pldn:${idx}:${i}" ${i < p.items.length - 1 ? '' : 'disabled'} aria-label="${phone.b(X('નીચે ખસેડો', 'Move down'))}">${IC.down}</button>`
      + addBtn(phone, `pl:${idx}`, i, `<button class="mus-sq mus-sm" data-a="mus:plrm:${idx}:${i}" aria-label="${phone.b(X('દૂર કરો', 'Remove'))}">✕</button>`))).join('')
    : `<p class="mut">${b('આ પ્લેલિસ્ટ ખાલી છે. કોઈ પણ ગીત પર + દબાવીને અહીં ઉમેરો.', 'This playlist is empty. Tap + on any song to add it here.')}</p>`;
  return `<button class="mus-back" data-a="mus:plclose">${b('‹ લાઈબ્રેરી', '‹ Library')}</button>
    <div class="mus-plhead">${plCoverHtml(p, 'mus-plcov')}<div class="mus-plmeta"><h3>${esc(p.name)}</h3><em>${plMeta(phone, p)} · ${p.items.length}/${PL_ITEMS_MAX}</em></div></div>
    <div class="mus-placts">
      <button class="cta" data-a="mus:plplay:${idx}" ${p.items.length ? '' : 'disabled'}>${IC.play}<span>${b('વગાડો', 'Play')}</span></button>
      <button class="cta alt" data-a="mus:plshuf:${idx}" ${p.items.length ? '' : 'disabled'}>${IC.shuffle}<span>${b('શફલ', 'Shuffle')}</span></button>
    </div>
    <div class="chips">
      ${p.items.length ? `<button data-a="mus:plnext:${idx}">${b('પછી વગાડો', 'Play next')}</button><button data-a="mus:plq:${idx}">${b('કતારમાં ઉમેરો', 'Add to queue')}</button>` : ''}
      <button data-a="mus:plrenopen:${idx}">${IC.edit} ${b('નામ બદલો', 'Rename')}</button>
      <button class="${delArmed ? 'mus-danger' : ''}" data-a="mus:pldel:${idx}">${IC.trash} ${delArmed ? b('ખાતરી કરો: ડિલીટ', 'Tap again to delete') : b('ડિલીટ', 'Delete')}</button>
    </div>
    ${renForm}
    ${items}`;
}

function library(phone) {
  const G = phone.G, s = G.life.s, m = store(G), S = st(phone), b = (gu, en) => phone.b(X(gu, en));
  const saved = s.tube || [];
  if (S.plView >= 0 && m.playlists[S.plView]) return plDetailView(phone, m.playlists[S.plView], S.plView);
  const head = `<h4>${b('સાચવેલાં ગીતો', 'Saved songs')} · ${saved.length}/${LIB_MAX}</h4>`;
  const rows = saved.length ? saved.map((t, i) => trackRow(phone, t, `lib:${i}`, addBtn(phone, 'lib', i, `<button class="mus-sq" data-a="mus:lmenu:${i}" aria-label="${phone.b(X('વધુ', 'More'))}" aria-expanded="${S.lmenu === i}">${IC.dots}</button>`))
    + (S.lmenu === i ? `<div class="mus-menu"><button data-a="mus:up:${i}" ${i ? '' : 'disabled'} aria-label="${phone.b(X('ઉપર ખસેડો', 'Move up'))}">↑ ${b('ઉપર', 'Up')}</button><button data-a="mus:down:${i}" ${i < saved.length - 1 ? '' : 'disabled'} aria-label="${phone.b(X('નીચે ખસેડો', 'Move down'))}">↓ ${b('નીચે', 'Down')}</button><button data-a="mus:nextlib:${i}">${b('પછી વગાડો', 'Play next')}</button><button data-a="mus:qlib:${i}">${b('કતારમાં ઉમેરો', 'Add to queue')}</button><button data-a="mus:del:${i}">${b('કાઢો', 'Remove')}</button></div>` : '')).join('')
    : `<p class="mut">${b('હજી કોઈ ગીત સાચવ્યું નથી. કોઈ પણ ગીત પર + દબાવો.', 'Nothing saved yet. Tap + on any song to save it.')}</p>`;
  const pls = m.playlists.map((p, i) => {
    const armed = S.plDelArm === i;
    return plRow(phone, p, i, `<button class="mus-sq${armed ? ' mus-danger' : ''}" data-a="mus:pldel:${i}" aria-label="${armed ? 'Confirm delete playlist' : 'Delete playlist'}">${armed ? '✓' : '✕'}</button>`);
  }).join('');
  const impForm = S.impOpen ? `<form class="mus-imp" onsubmit="return false">
    <input id="musimplink" type="url" inputmode="url" placeholder="youtube.com/playlist?list=…" value="${escQ(S.impLink || '')}" aria-label="${phone.b(X('YouTube પ્લેલિસ્ટની લિંક', 'YouTube playlist link'))}">
    <input id="musimpname" type="text" maxlength="${PL_NAME_MAX}" placeholder="${escQ(b('પ્લેલિસ્ટનું નામ', 'Playlist name'))}" value="${escQ(S.impName || '')}" aria-label="${phone.b(X('પ્લેલિસ્ટનું નામ', 'Playlist name'))}">
    <div class="chips"><button type="button" data-a="mus:impdo">${b('ઉમેરો', 'Import')}</button><button type="button" data-a="mus:imptog">${b('રદ કરો', 'Cancel')}</button></div>
    <p class="fine">${b('YouTube શોધ API પ્લેલિસ્ટનાં ગીતોની યાદી નથી આપતું; આ લિંક આખી પ્લેલિસ્ટ તરીકે ઉમેરાશે.', 'The YouTube search API does not list songs inside a playlist; the link is saved as a playable playlist item.')}</p>
  </form>` : '';
  return `<h4>${b('પ્લેલિસ્ટ', 'Playlists')} · ${m.playlists.length}/${PL_MAX}</h4>
  ${pls || `<p class="mut">${b('હજી કોઈ પ્લેલિસ્ટ નથી.', 'No playlists yet.')}</p>`}
  <form class="add" onsubmit="return false"><input id="muspl" type="text" maxlength="${PL_NAME_MAX}" placeholder="${escQ(b('નવી પ્લેલિસ્ટનું નામ', 'New playlist name'))}" value="${escQ(S.plNewName || '')}" aria-label="${phone.b(X('પ્લેલિસ્ટનું નામ', 'Playlist name'))}"><button type="button" class="cta" data-a="mus:newpl">${b('બનાવો', 'Create')}</button></form>
  <div class="chips"><button data-a="mus:imptog">${b('YouTube પ્લેલિસ્ટ લિંક ઉમેરો', 'Import YouTube playlist link')}</button></div>
  ${impForm}
  ${head}${rows}
  <p class="fine">${b('કોઈ પણ ગીત પર + દબાવીને તેને લાઈબ્રેરી કે પ્લેલિસ્ટમાં ઉમેરો.', 'Tap + on any song to add it to your library or a playlist.')}</p>`;
}

function radioView(phone) {
  const G = phone.G, i = G.audio.radio?.index ?? -1, T = G.tube, S = G.set;
  const sl = (k, gu, en, d) => `<label class="vol"><span>${phone.b(X(gu, en))}</span><input type="range" min="0" max="1" step=".05" value="${S[k] ?? d}" data-v="${k}"><b>${Math.round((S[k] ?? d) * 100)}</b></label>`;
  return `<div class="hero">${sl('vol', 'કુલ અવાજ', 'Everything', .75)}${sl('radio', 'રેડિયો અને YouTube', 'Radio and YouTube', .8)}${sl('fx', 'ગાડીઓ, હોર્ન અને રસ્તો', 'Cars, horns and streets', .8)}${sl('music', 'પાછળનું સંગીત', 'Background score', .7)}${sl('vox', 'પાત્રોના અવાજ', 'Voices', 1)}</div>
  <h4>${phone.b(X('રમતનાં સ્ટેશન', 'Game stations'))}</h4>
  ${RADIO_STATIONS.map((q, n) => phone.row(esc(G.hud.lang() === 'en' ? q.name : q.nameGu), esc(q.tagline), i === n && !T.on ? '♪' : '▶', `mus:stn:${n}`)).join('')}
  ${(T.on || i >= 0) ? `<button class="cta alt" data-a="mus:stop">${phone.b(X('બંધ કરો', 'Stop'))}</button>` : ''}`;
}

function nowView(phone) {
  const G = phone.G, T = G.tube, cur = T.cur, S = st(phone), b = (gu, en) => phone.b(X(gu, en));
  if (!cur) return `<div class="mus-slot" data-mus-slot><span>${b('હાલ કંઈ વાગતું નથી', 'Nothing is playing')}</span></div><p class="mut">${b('ઘર, શોધ કે લાઈબ્રેરીમાંથી ગીત પસંદ કરો.', 'Pick a song from Home, Search or Library.')}</p>`;
  const { t, d } = T.getPos(), pc = d ? Math.min(1000, Math.round(t / d * 1000)) : 0, saved = inLib(G, cur);
  const title = T.liveTitle || (G.hud.lang() === 'en' ? cur.t : cur.gu || cur.t) || 'YouTube';
  const qSaveForm = S.qSaveOpen && T.queue.length ? `<form class="add mus-inline" onsubmit="return false"><input id="musqsave" type="text" maxlength="${PL_NAME_MAX}" placeholder="${escQ(b('પ્લેલિસ્ટનું નામ', 'Playlist name'))}" value="${escQ(S.qSaveName || '')}" aria-label="${phone.b(X('પ્લેલિસ્ટનું નામ', 'Playlist name'))}"><button type="button" class="cta" data-a="mus:qsave">${b('સાચવો', 'Save')}</button></form>` : '';
  return `<div class="mus-np"><div class="mus-slot" data-mus-slot>${T.win || cur.file ? `<span>${b(cur.file ? 'ગાડીનાં સ્પીકરમાં વાગે છે' : 'મ્યુઝિકની બારીમાં વાગે છે', cur.file ? 'Playing through the car’s speakers' : 'Playing in the music window')}</span>` : ''}</div><div>
  <div class="mus-nowt"><h3>${esc(title)}</h3><p>${cur.file ? esc(cur.by || b('મારું ગીત', 'My song')) : esc(T.liveAuthor || cur.by || 'YouTube') + ' · YouTube'}</p></div>
  <input type="range" class="mus-seek" min="0" max="1000" step="1" value="${pc}" data-mus-seek aria-label="${phone.b(X('ગીતમાં આગળ કે પાછળ જાઓ', 'Seek'))}">
  <div class="mus-times"><span data-mus-cur>${fmtLen(t) || '0:00'}</span><span data-mus-dur>${fmtLen(d || cur.len)}</span></div>
  <div class="mus-ctl">
    <button data-a="mus:shuffle" class="${T.shuffle ? 'on' : ''}" aria-label="${phone.b(X('આડાઅવળા ક્રમમાં વગાડો', 'Shuffle'))}">${IC.shuffle}</button>
    <button data-a="mus:prev" aria-label="${phone.b(X('પાછલું ગીત', 'Previous'))}">${IC.prev}</button>
    <button class="big" data-a="mus:toggle" aria-label="${phone.b(X('વગાડો કે રોકો', 'Play or pause'))}">${T.isPlaying() ? IC.pause : IC.play}</button>
    <button data-a="mus:next" aria-label="${phone.b(X('આગલું ગીત', 'Next'))}">${IC.next}</button>
    <button data-a="mus:repeat" class="${T.repeat !== 'off' ? 'on' : ''}" aria-label="${phone.b(X('ફરી વગાડો', 'Repeat'))}">${IC.repeat}<small>${T.repeat === 'one' ? '1' : T.repeat === 'all' ? b('બધું', 'All') : b('બંધ', 'Off')}</small></button>
  </div></div></div>
  <label class="mus-vol"><span class="mus-vic">${IC.vol}</span><input type="range" min="0" max="1" step=".05" value="${G.set.radio ?? .8}" data-v="radio"><b>${Math.round((G.set.radio ?? .8) * 100)}</b></label>
  <div class="chips"><button data-a="mus:sh:cur:0">${IC.plus} ${b('પ્લેલિસ્ટમાં ઉમેરો', 'Add to playlist')}</button>${cur.file ? '' : saved ? `<button disabled>${b('લાઈબ્રેરીમાં છે ✓', 'In library ✓')}</button>` : `<button data-a="mus:addcur">${b('લાઈબ્રેરીમાં ઉમેરો', 'Add to library')}</button>`}<button data-a="mus:stop">${b('બંધ કરો', 'Stop')}</button></div>
  <h4>${b('કતાર', 'Queue')}${T.queue.length ? ' · ' + T.queue.length : ''}</h4>
  ${T.queue.length ? T.queue.map((q, i) => trackRow(phone, q, `qplay:${i}`, addBtn(phone, 'q', i, `<button class="mus-sq" data-a="mus:qrm:${i}" aria-label="${phone.b(X('યાદીમાંથી દૂર કરો', 'Remove from queue'))}">✕</button>`))).join('')
    + `<div class="chips"><button data-a="mus:qsaveopen">${b('કતાર પ્લેલિસ્ટ તરીકે સાચવો', 'Save queue as playlist')}</button><button data-a="mus:qclear">${b('કતાર ખાલી કરો', 'Clear queue')}</button></div>${qSaveForm}`
    : `<p class="mut">${b('કતાર ખાલી છે. કોઈ પણ ગીત પર + દબાવીને ઉમેરો.', 'Queue is empty. Tap + on any song to add one.')}</p>`}`;
}

export function musicView(phone) {
  const S = st(phone);
  bind(phone);
  const body = S.tab === 'now' ? nowView(phone) : S.tab === 'search' ? searchView(phone) : S.tab === 'library' ? library(phone) : S.tab === 'radio' ? radioView(phone) : home(phone);
  const html = `<div class="mus">${body}${foot(phone)}</div>`;
  afterRender(phone);
  return html;
}

function rerender(phone) { phone.keep = 1; phone.render(); }
function addLibrary(G, t) {
  const r = addToLib(G, t);
  if (r.ok) return true;
  if (r.why === 'dup') G.hud.note(X('લાઈબ્રેરીમાં પહેલેથી છે', 'Already in your library'), 'ok');
  else if (r.why === 'full') G.hud.note(X('લાઈબ્રેરી ભરાઈ છે (૬૦). પહેલાં એક ગીત કાઢો.', 'Library is full (60). Remove a song first.'), 'bad');
  return false;
}
function trackBySrc(phone, src, idx) {
  const G = phone.G, S = st(phone), m = store(G);
  if (src === 'cur') return G.tube.cur ? { ...G.tube.cur, t: G.tube.liveTitle || G.tube.cur.t, by: G.tube.liveAuthor || G.tube.cur.by } : null;
  if (src === 'res') return S.results?.[idx] || null;
  if (src === 'rec') return m.recent[idx] || null;
  if (src === 'lib') return (G.life.s.tube || [])[idx] || null;
  if (src === 'col') return TUBE[idx] || null;
  if (src === 'my') return mySongs()[idx] || null;
  if (src === 'q') return G.tube.queue[idx] || null;
  if (src.startsWith('pl:')) return m.playlists[+src.slice(3)]?.items?.[idx] || null;
  return null;
}
async function doSearch(phone) {
  const S = st(phone);
  const inp = phone.el?.querySelector('#musq');
  const q = cut(inp?.value ?? S.q, 80);
  S.q = q;
  if (q.length < 2) { S.state = 'short'; rerender(phone); return; }
  S.state = 'load'; S.menu = -1; rerender(phone);
  try { S.results = await searchYouTube(q); S.state = 'done'; }
  catch (e) { S.state = 'err'; S.err = e.code || 'busy'; S.results = null; }
  if (phone.el?.isConnected && phone.app === 'radio') rerender(phone);
}
function playTrack(phone, t, list, i) { const G = phone.G; G.audio.unlock(); G.tube.play(t, list ? { context: list, index: i } : {}); }

function toastCreateErr(G, why) {
  if (why === 'name') G.hud.note(X('પ્લેલિસ્ટનું નામ લખો', 'Name the playlist'), 'warn');
  else if (why === 'full') G.hud.note(X(`વધુમાં વધુ ${PL_MAX} પ્લેલિસ્ટ`, `Limit is ${PL_MAX} playlists`), 'bad');
  else if (why === 'empty') G.hud.note(X('કતાર ખાલી છે', 'Queue is empty'), 'warn');
  else if (why === 'link') G.hud.note(X('આ YouTube લિંક નથી', 'That is not a YouTube link'), 'bad');
}

export function musicDo(phone, a) {
  const G = phone.G, S = st(phone), T = G.tube, m = store(G), s = G.life.s;
  const k = a[0];
  if (k === 'tab') { S.tab = a[1]; if (a[1] !== 'library') S.plView = -1; S.plDelArm = -1; S.plRenameOpen = false; rerender(phone); const sc = phone.el?.querySelector('.scr'); if (sc) sc.scrollTop = 0; return 1; }
  if (k === 'toggle') { T.toggle(); setTimeout(() => phone.el?.isConnected && phone.refresh(), 60); return 1; }
  if (k === 'prev') { T.prev(); return 1; }
  if (k === 'next') { T.next(); return 1; }
  if (k === 'shuffle') { T.setShuffle(); rerender(phone); return 1; }
  if (k === 'repeat') { T.cycleRepeat(); rerender(phone); return 1; }
  if (k === 'stop') { T.stop(); G.audio.radio.off(); rerender(phone); return 1; }
  if (k === 'stn') { T.stop(); G.audio.unlock(); G.audio.radio.play(+a[1]); G.buds = 1; rerender(phone); return 1; }
  if (k === 'win') { T.openWindow(); return 1; }
  if (k === 'winoff') { T.closeWindow(); rerender(phone); return 1; }
  if (k === 'my') { const L = mySongs(), t = L[+a[1]]; if (t) { playTrack(phone, t, L, +a[1]); if (G.multi?.jam?.mates().length) G.hud.note(X('તારી પોતાની ફાઇલ મિત્રોને નહીં સંભળાય', 'Friends in the car cannot hear your own files'), 'warn'); } return 1; }
  if (k === 'mydel') { const t = mySongs()[+a[1]]; if (t) { if (same(T.cur, t)) T.stop(); saveMusic(G, { ...m, recent: m.recent.filter(q => !same(q, t)) }); dropSong(t.file); } rerender(phone); return 1; }
  if (k === 'myadd') {
    const f = document.createElement('input'); f.type = 'file'; f.multiple = true; f.accept = 'audio/*,.mp3,.m4a,.aac,.flac,.wav,.ogg,.opus';
    f.onchange = async () => { const r = await addSongs([...f.files]); G.hud.note(r.n ? X(`${r.n} ગીત ઉમેર્યાં`, `${r.n} ${r.n === 1 ? 'song' : 'songs'} added`) : r.why === 'space' ? X('ડિવાઇસમાં જગ્યા નથી', 'No room left on this device') : r.why === 'full' ? X('૧૦૦ ગીતની મર્યાદા પૂરી', 'The limit is 100 songs') : X('આ ગીતની ફાઇલ નથી', 'That is not a music file'), r.n ? 'ok' : 'bad'); if (phone.el?.isConnected && phone.app === 'radio') rerender(phone); };
    f.click(); return 1;
  }
  if (k === 'search') { doSearch(phone); return 1; }
  if (k === 'try') { S.q = a.slice(1).join(':'); doSearch(phone); return 1; }
  if (k === 'lmenu') { S.lmenu = S.lmenu === +a[1] ? -1 : +a[1]; rerender(phone); return 1; }
  if (k === 'menu') { S.menu = S.menu === +a[1] ? -1 : +a[1]; rerender(phone); return 1; }
  if (k === 'playres') { const r = S.results?.[+a[1]]; if (r) playTrack(phone, r, S.results, +a[1]); return 1; }
  if (k === 'nextres') { const r = S.results?.[+a[1]]; if (r) { T.playNext(norm(r)); G.hud.note(X('પછી વાગશે', 'Plays next'), 'ok'); } rerender(phone); return 1; }
  if (k === 'queueres') { const r = S.results?.[+a[1]]; if (r) { T.enqueue(norm(r)); G.hud.note(X('કતારમાં ઉમેર્યું', 'Added to queue'), 'ok'); } rerender(phone); return 1; }
  if (k === 'addres') { const r = S.results?.[+a[1]]; if (r && addLibrary(G, r)) G.hud.note(X('લાઈબ્રેરીમાં ઉમેર્યું', 'Added to library'), 'ok'); rerender(phone); return 1; }
  if (k === 'nextlib') { const r = (s.tube || [])[+a[1]]; if (r) { T.playNext(norm(r)); G.hud.note(X('પછી વાગશે', 'Plays next'), 'ok'); } rerender(phone); return 1; }
  if (k === 'qlib') { const r = (s.tube || [])[+a[1]]; if (r) { T.enqueue(norm(r)); G.hud.note(X('કતારમાં ઉમેર્યું', 'Added to queue'), 'ok'); } rerender(phone); return 1; }
  if (k === 'addlink') {
    const inp = phone.el?.querySelector('#muslink'), q = parseLink(inp?.value ?? S.link ?? '');
    if (!q) { G.hud.note(X('આ YouTube લિંક નથી', 'That is not a YouTube link'), 'bad'); return 1; }
    q.t = 'YouTube ' + (q.list ? 'playlist' : q.id); q.by = 'YouTube';
    const had = (s.tube || []).find(o => same(o, q));
    if (!had) addLibrary(G, q);
    S.link = ''; playTrack(phone, had || norm(q), null, 0); return 1;
  }
  if (k === 'addcur') { if (T.cur && addLibrary(G, T.cur)) G.hud.note(X('લાઈબ્રેરીમાં ઉમેર્યું', 'Added to library'), 'ok'); rerender(phone); return 1; }
  if (k === 'col') { const t = TUBE[+a[1]]; if (t) playTrack(phone, t, TUBE, +a[1]); return 1; }
  if (k === 'rec') { const t = m.recent[+a[1]]; if (t) playTrack(phone, t, m.recent, +a[1]); return 1; }
  if (k === 'lib') { const t = (s.tube || [])[+a[1]]; if (t) playTrack(phone, t, s.tube, +a[1]); return 1; }
  if (k === 'qplay') { const t = T.queue[+a[1]]; if (t) { T.queue.splice(+a[1], 1); T.play(t, { keepContext: true }); } return 1; }
  if (k === 'qrm') { T.removeQueue(+a[1]); rerender(phone); return 1; }
  if (k === 'qclear') { T.clearQueue(); S.qSaveOpen = false; rerender(phone); return 1; }
  if (k === 'qsaveopen') { S.qSaveOpen = !S.qSaveOpen; rerender(phone); if (S.qSaveOpen) requestAnimationFrame(() => phone.el?.querySelector('#musqsave')?.focus()); return 1; }
  if (k === 'qsave') {
    const inp = phone.el?.querySelector('#musqsave');
    const r = saveQueueAsPlaylist(G, inp?.value ?? S.qSaveName);
    if (!r.ok) { toastCreateErr(G, r.why); return 1; }
    S.qSaveOpen = false; S.qSaveName = '';
    G.hud.note(X(`“${r.name}” બની (${r.count} ગીત)`, `Saved “${r.name}” (${r.count} songs)`), 'ok');
    rerender(phone); return 1;
  }
  if (k === 'up' || k === 'down') {
    const i = +a[1], j = k === 'up' ? i - 1 : i + 1, arr = s.tube || [];
    if (arr[i] && arr[j]) { const next = [...arr]; [next[i], next[j]] = [arr[j], arr[i]]; s.tube = next; S.lmenu = j; G.persist?.(); G.cloud?.own?.(); }
    rerender(phone); return 1;
  }
  if (k === 'del') { const q = (s.tube || [])[+a[1]]; s.tube = (s.tube || []).filter((_, i) => i !== +a[1]); S.lmenu = -1; if (q && same(T.cur, q)) T.stop(); G.persist?.(); G.cloud?.own?.(); rerender(phone); return 1; }
  // --- Add-to-playlist sheet ---
  if (k === 'sh') {
    const t = a[1] === 'pl' ? trackBySrc(phone, `pl:${a[2]}`, +a[3]) : trackBySrc(phone, a[1], +a[2]);
    if (!t) return 1;
    S.sheet = { track: norm(t) }; S.sheetNew = '';
    syncSheetMount(phone);
    G.tube.releaseSlot('phone');
    return 1;
  }
  if (k === 'shclose') {
    S.sheet = null; S.sheetNew = ''; G.typing = false;
    syncSheetMount(phone);
    requestAnimationFrame(() => { const slot = phone.el?.querySelector('[data-mus-slot]'); if (slot) { G.tube.claimSlot(slot, 'phone'); G.tube.syncSlot(); } });
    return 1;
  }
  if (k === 'shlib') {
    const t = S.sheet?.track; if (!t || t.file) return 1;
    if (inLib(G, t)) { removeFromLib(G, t); G.hud.note(X('લાઈબ્રેરીમાંથી કાઢ્યું', 'Removed from library'), 'ok'); }
    else if (addLibrary(G, t)) G.hud.note(X('લાઈબ્રેરીમાં ઉમેર્યું', 'Added to library'), 'ok');
    syncSheetMount(phone); if (S.tab === 'library' || S.tab === 'now') rerender(phone); return 1;
  }
  if (k === 'shnext') {
    const t = S.sheet?.track; if (t) { T.playNext(norm(t)); G.hud.note(X('પછી વાગશે', 'Plays next'), 'ok'); }
    musicDo(phone, ['shclose']); return 1;
  }
  if (k === 'shqueue') {
    const t = S.sheet?.track; if (t) { T.enqueue(norm(t)); G.hud.note(X('કતારમાં ઉમેર્યું', 'Added to queue'), 'ok'); }
    musicDo(phone, ['shclose']); return 1;
  }
  if (k === 'shtog') {
    const t = S.sheet?.track; if (!t) return 1;
    const r = toggleTrackInPlaylist(G, +a[1], t);
    if (!r.ok) { if (r.why === 'full') G.hud.note(X(`પ્લેલિસ્ટ ભરાઈ છે (${PL_ITEMS_MAX})`, `Playlist is full (${PL_ITEMS_MAX})`), 'bad'); return 1; }
    G.hud.note(r.added ? X(`“${r.name}” માં ઉમેર્યું`, `Added to “${r.name}”`) : X(`“${r.name}” માંથી કાઢ્યું`, `Removed from “${r.name}”`), 'ok');
    syncSheetMount(phone); if (S.tab === 'library' || S.tab === 'home') rerender(phone); return 1;
  }
  if (k === 'shnew') {
    const t = S.sheet?.track; if (!t) return 1;
    const inp = phone.el?.querySelector('#mussheetpl');
    const r = createPlaylist(G, inp?.value ?? S.sheetNew, [t]);
    if (!r.ok) { toastCreateErr(G, r.why); return 1; }
    S.sheetNew = '';
    G.hud.note(X(`“${r.name}” બની અને ગીત ઉમેર્યું`, `Created “${r.name}” and added song`), 'ok');
    syncSheetMount(phone); if (S.tab === 'library' || S.tab === 'home') rerender(phone); return 1;
  }
  // --- Playlists ---
  if (k === 'newpl') {
    const inp = phone.el?.querySelector('#muspl');
    const r = createPlaylist(G, inp?.value ?? S.plNewName);
    if (!r.ok) { toastCreateErr(G, r.why); return 1; }
    S.plNewName = ''; G.hud.note(X(`“${r.name}” બની`, `Created “${r.name}”`), 'ok'); rerender(phone); return 1;
  }
  if (k === 'imptog') { S.impOpen = !S.impOpen; rerender(phone); return 1; }
  if (k === 'impdo') {
    const l = phone.el?.querySelector('#musimplink')?.value ?? S.impLink;
    const n = phone.el?.querySelector('#musimpname')?.value ?? S.impName;
    const r = importPlaylistLink(G, l, n);
    if (!r.ok) { toastCreateErr(G, r.why); return 1; }
    S.impOpen = false; S.impLink = ''; S.impName = ''; S.plView = r.index;
    G.hud.note(X(`“${r.name}” માં લિંક ઉમેરી`, `Added link to “${r.name}”`), 'ok'); rerender(phone); return 1;
  }
  if (k === 'plopen') { S.tab = 'library'; S.plView = +a[1]; S.plDelArm = -1; S.plRenameOpen = false; rerender(phone); const sc = phone.el?.querySelector('.scr'); if (sc) sc.scrollTop = 0; return 1; }
  if (k === 'plclose') { S.plView = -1; S.plDelArm = -1; S.plRenameOpen = false; rerender(phone); return 1; }
  if (k === 'plplay') { const p = m.playlists[+a[1]]; if (p?.items?.length) { G.audio.unlock(); G.tube.playList(p.items, 0); } else G.hud.note(X('પ્લેલિસ્ટ ખાલી છે', 'Playlist is empty'), 'warn'); return 1; }
  if (k === 'plshuf') { const p = m.playlists[+a[1]]; if (p?.items?.length) { G.audio.unlock(); G.tube.playList(p.items, 0, { shuffle: true, randomStart: true }); } else G.hud.note(X('પ્લેલિસ્ટ ખાલી છે', 'Playlist is empty'), 'warn'); return 1; }
  if (k === 'plnext') { const p = m.playlists[+a[1]]; if (p?.items?.length) { const n = T.enqueueList(p.items, true); G.hud.note(X(`${n} ગીત પછી વાગશે`, `${n} songs will play next`), 'ok'); } return 1; }
  if (k === 'plq') { const p = m.playlists[+a[1]]; if (p?.items?.length) { const n = T.enqueueList(p.items, false); G.hud.note(X(`${n} ગીત કતારમાં ઉમેર્યાં`, `Added ${n} songs to queue`), 'ok'); } return 1; }
  if (k === 'plrenopen') { const p = m.playlists[+a[1]]; if (p) { S.plRenameOpen = !S.plRenameOpen; S.plRenameVal = p.name; S.plDelArm = -1; } rerender(phone); if (S.plRenameOpen) requestAnimationFrame(() => phone.el?.querySelector('#musplren')?.focus()); return 1; }
  if (k === 'plren') {
    const inp = phone.el?.querySelector('#musplren');
    const r = renamePlaylist(G, S.plView, inp?.value ?? S.plRenameVal);
    if (!r.ok) { toastCreateErr(G, r.why); return 1; }
    S.plRenameOpen = false; G.hud.note(X(`નામ બદલ્યું: “${r.name}”`, `Renamed to “${r.name}”`), 'ok'); rerender(phone); return 1;
  }
  if (k === 'plitem') { const p = m.playlists[+a[1]], t = p?.items[+a[2]]; if (t) playTrack(phone, t, p.items, +a[2]); return 1; }
  if (k === 'plup') { movePlaylistItem(G, +a[1], +a[2], -1); rerender(phone); return 1; }
  if (k === 'pldn') { movePlaylistItem(G, +a[1], +a[2], 1); rerender(phone); return 1; }
  if (k === 'plrm') { removePlaylistItem(G, +a[1], +a[2]); rerender(phone); return 1; }
  if (k === 'pldel') {
    const i = +a[1];
    if (S.plDelArm !== i) { S.plDelArm = i; rerender(phone); return 1; }
    deletePlaylist(G, i);
    S.plDelArm = -1;
    if (S.plView === i) S.plView = -1;
    else if (S.plView > i) S.plView--;
    G.hud.note(X('પ્લેલિસ્ટ ડિલીટ થઈ', 'Playlist deleted'), 'ok');
    rerender(phone); return 1;
  }
  return 1;
}
export { IC as MUS_ICONS, picOf, fmtLen };
