// CarPlay: the car's centre screen drawn on canvas (map + now-playing card), and the large HTML panel
// opened from the driver's seat. Covers load cross-origin; a picture that would dirty the canvas is
// never drawn, a made-up cover from the title takes its place.
import { mySongs } from './mysongs.js';
import './music.css';
import { navScreen } from './cabins.js';
import { carTabHTML, handleCarAction, saveCarCfg, carCfg, resolveAmbient, speedLimitAt } from './cabinfx.js';
import {
  searchYouTube, MUS_ICONS as IC, PL_MAX, PL_ITEMS_MAX, PL_NAME_MAX,
  sameTrack, normTrack, musicStore, plTotalLen, plCoverHtml,
  inLib, addToLib, removeFromLib, createPlaylist, renamePlaylist,
  deletePlaylist, toggleTrackInPlaylist, removePlaylistItem,
  movePlaylistItem, saveQueueAsPlaylist, importPlaylistLink,
} from './music.js';
import { picOf, fmtLen, parseLink } from './radio.js';
import { RADIO_STATIONS } from './audio.js';
import { esc } from './hud.js';
import { X } from './lifeui.js';
import { keyName } from './keys.js';

let _tk = null;
function tk() {
  if (_tk) return _tk;
  const s = typeof document !== 'undefined' ? getComputedStyle(document.documentElement) : null;
  const v = (k, d) => (s?.getPropertyValue(k).trim()) || d;
  _tk = {
    g0: v('--g0', '#0a0c0d'), g1: v('--g1', '#121516'), g2: v('--g2', '#1b1f21'), g3: v('--g3', '#282e30'),
    smoke: v('--smoke', 'rgba(12,14,15,.66)'), smoke2: v('--smoke-2', 'rgba(12,14,15,.86)'),
    veil: v('--veil', 'rgba(236,243,244,.08)'), veil2: v('--veil-2', 'rgba(236,243,244,.15)'),
    t0: v('--t0', '#f1f5f5'), t1: v('--t1', '#b4bebf'), t2: v('--t2', '#7f8a8c'), onLight: v('--on-light', '#0d1011'),
    flare: v('--flare', '#ff5a26'), onFlare: v('--on-flare', '#160500'),
    cold: v('--cold', '#9fd6e8'), bad: v('--bad', '#ff3b4e'), warn: v('--warn', '#ffc94a'),
    f: v('--f', '"Anek","Hind Vadodara",system-ui,sans-serif'),
  };
  return _tk;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const fit = (g, t, w) => { t = String(t || ''); if (g.measureText(t).width <= w) return t; while (t.length > 2 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; };
const sym = (g, cx, cy, s, kind, col) => {
  g.fillStyle = col; g.beginPath();
  if (kind === 'play') { g.moveTo(cx - s * .42, cy - s * .68); g.lineTo(cx + s * .65, cy); g.lineTo(cx - s * .42, cy + s * .68); g.closePath(); g.fill(); }
  else if (kind === 'pause') { g.fillRect(cx - s * .54, cy - s * .64, s * .38, s * 1.28); g.fillRect(cx + s * .16, cy - s * .64, s * .38, s * 1.28); }
  else if (kind === 'prev') { g.fillRect(cx - s * .68, cy - s * .64, s * .26, s * 1.28); g.moveTo(cx + s * .68, cy - s * .68); g.lineTo(cx - s * .1, cy); g.lineTo(cx + s * .68, cy + s * .68); g.closePath(); g.fill(); }
  else { g.fillRect(cx + s * .42, cy - s * .64, s * .26, s * 1.28); g.moveTo(cx - s * .68, cy - s * .68); g.lineTo(cx + s * .1, cy); g.lineTo(cx - s * .68, cy + s * .68); g.closePath(); g.fill(); }
};
const covers = new Map();
function cover(url) {
  if (!url) return null;
  let e = covers.get(url); if (e) return e;
  e = { bad: 1 }; covers.set(url, e);
  if (covers.size > 16) covers.delete(covers.keys().next().value);
  const img = new Image(); img.crossOrigin = 'anonymous'; e.img = img;
  img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 4; const q = c.getContext('2d'); q.drawImage(img, 0, 0, 4, 4); q.getImageData(1, 1, 1, 1); e.ok = 1; e.bad = 0; } catch { e.bad = 1; } };
  img.onerror = () => { e.bad = 1; };
  img.src = url; return e;
}
function genCover(g, x, y, s, title, empty = false) {
  const c = tk();
  g.fillStyle = c.g2; g.fillRect(x, y, s, s);
  g.strokeStyle = c.veil2; g.lineWidth = Math.max(1, s * .025);
  g.beginPath(); g.arc(x + s * .5, y + s * .5, s * .34, 0, Math.PI * 2); g.stroke();
  if (empty) {
    const cx = x + s * .5, cy = y + s * .5;
    g.strokeStyle = c.t1; g.fillStyle = c.t1; g.lineWidth = Math.max(1.8, s * .045); g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(cx - s * .04, cy + s * .11); g.lineTo(cx - s * .04, cy - s * .14); g.lineTo(cx + s * .12, cy - s * .17); g.lineTo(cx + s * .12, cy + s * .08); g.stroke();
    g.beginPath(); g.arc(cx - s * .09, cy + s * .12, s * .055, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx + s * .07, cy + s * .09, s * .055, 0, Math.PI * 2); g.fill();
    return;
  }
  g.beginPath(); g.arc(x + s * .5, y + s * .5, s * .11, 0, Math.PI * 2); g.stroke();
  const ini = String(title || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => [...w][0]).join('').toUpperCase() || '';
  if (ini) {
    g.fillStyle = c.t0; g.font = `800 ${Math.round(s * .32)}px ${c.f}`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ini, x + s / 2, y + s * .52);
  }
}
function drawCover(g, x, y, s, t, title, empty = false) {
  const r = Math.min(8, s * .08);
  g.save(); rr(g, x, y, s, s, r); g.clip();
  const e = t ? cover(picOf(t)) : null;
  if (e?.ok && e.img?.width) {
    const iw = e.img.width, ih = e.img.height, m = Math.min(iw, ih);
    try { g.drawImage(e.img, (iw - m) / 2, (ih - m) / 2, m, m, x, y, s, s); } catch { genCover(g, x, y, s, title, empty); }
  } else genCover(g, x, y, s, title, empty);
  g.restore();
}
function appIcon(g, cx, cy, s, kind, active) {
  const c = tk();
  g.fillStyle = active ? c.t0 : c.g2;
  rr(g, cx - s / 2, cy - s / 2, s, s, s * .16); g.fill();
  const col = active ? c.onLight : c.t1;
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(1.6, s * .08); g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'music') {
    g.beginPath(); g.moveTo(cx + s * .08, cy + s * .16); g.lineTo(cx + s * .08, cy - s * .24); g.lineTo(cx + s * .28, cy - s * .29); g.lineTo(cx + s * .28, cy + s * .12); g.stroke();
    g.beginPath(); g.arc(cx - s * .02, cy + s * .18, s * .1, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx + s * .18, cy + s * .14, s * .1, 0, Math.PI * 2); g.fill();
  } else if (kind === 'nav') {
    g.beginPath(); g.moveTo(cx, cy - s * .28); g.lineTo(cx + s * .23, cy + s * .18); g.lineTo(cx, cy + s * .06); g.lineTo(cx - s * .23, cy + s * .18); g.closePath(); g.fill();
  } else {
    g.beginPath(); g.arc(cx, cy, s * .13, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * s * .19, cy + Math.sin(a) * s * .19);
      g.lineTo(cx + Math.cos(a) * s * .29, cy + Math.sin(a) * s * .29); g.stroke();
    }
  }
}

export function drawCarPlay(G, g, x, y, W, H) {
  if (!G || !g || !W || !H) return;
  const c = tk();
  const en = G.set?.lang === 'en', T = G.tube, cur = T?.cur || null;
  const stn = !cur && G.audio?.radio?.on ? G.audio.radio.station : null;
  const title = cur ? (T.liveTitle || (en ? cur.t : cur.gu || cur.t) || 'YouTube') : stn ? (en ? stn.name : stn.nameGu) : (en ? 'Nothing playing' : 'કંઈ વાગતું નથી');
  const artist = cur ? (T.liveAuthor || cur.by || 'YouTube') : stn ? stn.tagline : (en ? 'Open Music' : 'મ્યુઝિક ખોલો');
  const { t: pos, d: dur } = T?.getPos?.() || { t: 0, d: 0 }, playing = !!T?.isPlaying?.();
  const car = G.player?.car;
  const kmh = Math.round((car?.speed || 0) * 3.6);
  const gear = String(G.box?.label || G.cockpit?._last?.gear || (kmh > 0 ? 'D' : 'P'));
  const nav = G.nav?.now?.();
  const lim = car ? speedLimitAt(G, car.x || 0, car.z || 0) : 0;

  g.save(); g.translate(x, y); g.fillStyle = c.g0; g.fillRect(0, 0, W, H);
  g.textBaseline = 'middle';

  // Small centre screen: full map + driving chip + compact bottom media bar
  if (W < 430 || H < 190) {
    const sh = Math.max(40, H * .2);
    navScreen(G, g, 0, 0, W, H - sh, 1);
    // Driving overlay chip (top-left)
    const ch = Math.max(34, (H - sh) * .24), cw = Math.min(W * .56, 168);
    g.fillStyle = c.smoke2; rr(g, 8, 8, cw, ch, 6); g.fill();
    if (nav) {
      g.save(); g.translate(8 + ch * .48, 8 + ch / 2); g.rotate(nav.ang * Math.PI / 180);
      g.strokeStyle = c.flare; g.lineWidth = Math.max(2.5, ch * .09); g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(0, ch * .24); g.lineTo(0, -ch * .22); g.moveTo(-ch * .18, -ch * .06); g.lineTo(0, -ch * .23); g.lineTo(ch * .18, -ch * .06); g.stroke();
      g.restore();
      g.fillStyle = c.t0; g.font = `800 ${Math.max(14, ch * .46)}px ${c.f}`; g.textAlign = 'left';
      g.fillText(fit(g, en ? nav.d.en : nav.d.gu, cw - ch - 6), 8 + ch, 8 + ch / 2);
    } else {
      g.fillStyle = c.t0; g.font = `800 ${Math.max(18, ch * .62)}px ${c.f}`; g.textAlign = 'left';
      g.fillText(String(kmh), 16, 8 + ch / 2);
      g.fillStyle = c.t1; g.font = `600 ${Math.max(11, ch * .32)}px ${c.f}`;
      g.fillText('km/h', 16 + g.measureText(String(kmh)).width * 1.45, 8 + ch * .56);
    }
    // Bottom bar
    g.fillStyle = c.g1; g.fillRect(0, H - sh, W, sh);
    const fs = Math.max(13, sh * .38); g.font = `700 ${fs}px ${c.f}`; g.textAlign = 'left'; g.fillStyle = c.t0;
    g.fillText(fit(g, title, W * .56), 12, H - sh / 2);
    const cy = H - sh / 2, s = sh * .28;
    const dim = !cur && !stn ? c.t2 : c.t0;
    sym(g, W * .7, cy, s, 'prev', dim);
    sym(g, W * .82, cy, s * 1.15, playing ? 'pause' : 'play', c.t0);
    sym(g, W * .93, cy, s, 'next', dim);
    g.restore(); return;
  }

  // Standard 2026 display: slim left app rail | large map surface | compact now-playing panel
  const pad = Math.max(10, W * .018), gap = pad;
  const railW = Math.max(54, W * .095);
  const innerW = W - 2 * pad - railW - 2 * gap;
  const mapW = innerW * .64;
  const cardW = innerW - mapW;
  const mapX = pad + railW + gap;
  const cardX = mapX + mapW + gap;
  const innerH = H - 2 * pad;

  // 1. Slim left app rail: time, temp, apps
  g.fillStyle = c.g1; rr(g, pad, pad, railW, innerH, 8); g.fill();
  const hh = Math.floor(G.sky?.time || 10), mm = String(Math.floor((G.sky?.time || 10) % 1 * 60)).padStart(2, '0');
  const cxRail = pad + railW / 2;
  g.fillStyle = c.t0; g.font = `800 ${Math.max(14, railW * .34)}px ${c.f}`; g.textAlign = 'center';
  g.fillText(`${hh}:${mm}`, cxRail, pad + innerH * .08);
  const temp = G.sky?.temp ?? G.sky?.w?.temp ?? '';
  if (temp !== '') {
    g.fillStyle = temp < 0 ? c.cold : c.t1; g.font = `700 ${Math.max(13, railW * .29)}px ${c.f}`;
    g.fillText(`${temp}°`, cxRail, pad + innerH * .17);
  }
  const sz = Math.min(railW * .68, innerH * .14);
  const ay = pad + innerH * .36;
  appIcon(g, cxRail, ay, sz, 'nav', true);
  appIcon(g, cxRail, ay + sz * 1.32, sz, 'music', !!cur || !!stn);
  appIcon(g, cxRail, ay + sz * 2.64, sz, 'gear', false);
  if (!document.body.classList.contains('touch')) {
    g.fillStyle = c.t2; g.font = `700 ${Math.max(10, railW * .22)}px ${c.f}`;
    g.fillText(fit(g, keyName('KeyU'), railW - 6), cxRail, H - pad - innerH * .07);
  }

  // 2. Main map surface
  g.save(); rr(g, mapX, pad, mapW, innerH, 8); g.clip();
  navScreen(G, g, mapX, pad, mapW, innerH, 1);

  // Big readable driving overlay on top-left of map
  const ovPad = Math.max(10, innerH * .045);
  const ovH = Math.max(54, innerH * .24);
  const ovW = Math.min(mapW - ovPad * 2, nav ? mapW * .76 : Math.max(168, mapW * .48));
  g.fillStyle = c.smoke2; rr(g, mapX + ovPad, pad + ovPad, ovW, ovH, 6); g.fill();
  if (nav) {
    const ax = mapX + ovPad + ovH * .52, aY = pad + ovPad + ovH / 2, as = ovH * .26;
    g.save(); g.translate(ax, aY); g.rotate(nav.ang * Math.PI / 180);
    g.strokeStyle = c.flare; g.lineWidth = Math.max(3, ovH * .085); g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, as); g.lineTo(0, -as * .9); g.moveTo(-as * .7, -as * .2); g.lineTo(0, -as); g.lineTo(as * .7, -as * .2); g.stroke();
    g.restore();
    const tx = mapX + ovPad + ovH;
    g.textAlign = 'left'; g.fillStyle = c.t0; g.font = `800 ${Math.max(18, ovH * .4)}px ${c.f}`;
    g.fillText(fit(g, en ? nav.d.en : nav.d.gu, ovW - ovH - 12), tx, pad + ovPad + ovH * .38);
    g.fillStyle = c.t1; g.font = `550 ${Math.max(12, ovH * .25)}px ${c.f}`;
    g.fillText(fit(g, nav.name || (en ? nav.say.en : nav.say.gu), ovW - ovH - 12), tx, pad + ovPad + ovH * .72);
  } else {
    g.textAlign = 'left'; g.fillStyle = c.t0; g.font = `800 ${Math.max(28, ovH * .66)}px ${c.f}`;
    const spTxt = String(kmh);
    g.fillText(spTxt, mapX + ovPad + 14, pad + ovPad + ovH * .52);
    const spW = g.measureText(spTxt).width;
    g.fillStyle = c.t1; g.font = `600 ${Math.max(12, ovH * .24)}px ${c.f}`;
    g.fillText('km/h', mapX + ovPad + 20 + spW, pad + ovPad + ovH * .62);
    // Gear badge
    const gs = Math.max(26, ovH * .48), gx = mapX + ovPad + ovW - gs - 12, gy = pad + ovPad + (ovH - gs) / 2;
    g.fillStyle = c.g2; rr(g, gx, gy, gs, gs, 4); g.fill();
    g.fillStyle = c.t0; g.font = `800 ${Math.max(14, gs * .56)}px ${c.f}`; g.textAlign = 'center';
    g.fillText(gear, gx + gs / 2, gy + gs * .52);
    if (lim) {
      const ls = gs, lx = gx - ls - 8;
      g.fillStyle = c.t0; g.beginPath(); g.arc(lx + ls / 2, gy + ls / 2, ls / 2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = c.bad; g.lineWidth = Math.max(2.5, ls * .11); g.stroke();
      g.fillStyle = c.onLight; g.font = `800 ${Math.max(11, ls * .42)}px ${c.f}`;
      g.fillText(String(lim), lx + ls / 2, gy + ls * .53);
    }
  }
  g.restore();

  // 3. Compact right now-playing column
  g.save(); rr(g, cardX, pad, cardW, innerH, 8); g.fillStyle = c.g1; g.fill(); g.clip();
  const cp = Math.max(12, cardW * .08);
  const cy2 = H - pad - innerH * .11;
  const py2 = cy2 - innerH * .15;
  const ay2 = py2 - innerH * .085;
  const ty = ay2 - innerH * .095;
  const sPic = Math.min(cardW - cp * 2, Math.max(40, ty - pad - innerH * .09));
  const px = cardX + (cardW - sPic) / 2;
  drawCover(g, px, pad + cp, sPic, cur, title, !cur && !stn);
  g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillStyle = c.t0; g.font = `750 ${Math.max(14, innerH * .068)}px ${c.f}`;
  g.fillText(fit(g, title, cardW - cp * 2), cardX + cp, ty);
  g.fillStyle = c.t1; g.font = `500 ${Math.max(11.5, innerH * .048)}px ${c.f}`;
  g.fillText(fit(g, artist, cardW - cp * 2), cardX + cp, ay2);
  const bw = cardW - cp * 2, bx = cardX + cp, bh = Math.max(4, innerH * .018);
  g.fillStyle = c.g3; rr(g, bx, py2, bw, bh, 2); g.fill();
  const pc = dur ? Math.min(1, pos / dur) : 0;
  if (pc > 0) { g.fillStyle = c.t0; rr(g, bx, py2, Math.max(6, bw * pc), bh, 2); g.fill(); }
  g.fillStyle = c.t2; g.font = `600 ${Math.max(10, innerH * .038)}px ${c.f}`;
  g.textAlign = 'left'; g.fillText(fmtLen(pos) || '0:00', bx, py2 + innerH * .05);
  g.textAlign = 'right'; g.fillText(fmtLen(dur), bx + bw, py2 + innerH * .05);
  const cs = Math.max(8, innerH * .044);
  const dim = !cur && !stn ? c.t2 : c.t0;
  sym(g, cardX + cardW * .26, cy2, cs, 'prev', dim);
  const pr = Math.max(16, innerH * .068);
  g.fillStyle = (cur || stn) ? c.t0 : c.g3;
  g.beginPath(); g.arc(cardX + cardW * .5, cy2, pr, 0, Math.PI * 2); g.fill();
  sym(g, cardX + cardW * .5, cy2, cs * 1.15, playing ? 'pause' : 'play', (cur || stn) ? c.onLight : c.t1);
  sym(g, cardX + cardW * .74, cy2, cs, 'next', dim);
  g.restore();

  g.restore();
}

// ---------- the large panel ----------
const same = sameTrack;
const escQ = s => esc(s).replace(/"/g, '&quot;');
const isTypingTarget = el => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');

export function createCarPlayPanel(G) {
  const T = G.tube, en = () => G.hud.lang() === 'en';
  const L = (gu, enS) => en() ? esc(enS) : esc(gu);
  const st = {
    q: '', results: null, state: 'idle', err: '', menu: -1, seeking: 0,
    plView: -1, plNewName: '', plRenameOpen: false, plRenameVal: '', plDelArm: -1,
    qSaveOpen: false, qSaveName: '',
    impOpen: false, impLink: '', impName: '',
    sheet: null, sheetNew: '', tab: 'music',
  };
  const el = document.createElement('div'); el.id = 'carplay'; el.hidden = true;
  document.body.append(el);
  let timer = null, pending = false, car = null;
  const inPanelInput = () => el.contains(document.activeElement) && isTypingTarget(document.activeElement);
  function titleOf(t) { return en() ? (t?.t || t?.gu || '') : (t?.gu || t?.t || ''); }
  function plMeta(p) {
    const n = p?.items?.length || 0;
    const dur = fmtLen(plTotalLen(p));
    const songs = L(`${n} ગીત`, `${n} ${n === 1 ? 'song' : 'songs'}`);
    return dur ? `${songs} · ${dur}` : songs;
  }
  const addBtn = (src, idx, extra = '') => `<button class="cp-sq cp-add" data-cp="sh:${src}:${idx}" aria-label="${L('પ્લેલિસ્ટમાં ઉમેરો', 'Add to playlist')}">${IC.plus}</button>${extra}`;
  function row(t, main, extra = '') {
    const cur = same(T.cur, t);
    return `<div class="cp-row${cur ? ' cur' : ''}"><button class="pic" data-cp="${main}" aria-label="${L('વગાડો', 'Play')}"><span>${IC.note}</span>${picOf(t) ? `<img src="${escQ(picOf(t))}" alt="" loading="lazy" onerror="this.remove()">` : ''}</button><button class="tx" data-cp="${main}" style="text-align:left"><b>${esc(titleOf(t))}</b><em>${esc(t.by || (t.file ? L('મારું ગીત', 'My song') : 'YouTube'))}${t.len ? ' · ' + fmtLen(t.len) : ''}</em></button>${extra}</div>`;
  }
  function searchBody() {
    if (st.state === 'load') return `<p class="cp-note">${L('YouTube પર શોધીએ છીએ…', 'Searching YouTube…')}</p>`;
    if (st.state === 'short') return `<p class="cp-note">${L('ઓછામાં ઓછા બે અક્ષર લખો.', 'Type at least two letters.')}</p>`;
    if (st.state === 'err') return st.err === 'limit'
      ? `<p class="cp-note">${L('આજની શોધની મર્યાદા પૂરી થઈ છે. લિંક, કતાર અને રેડિયો ચાલુ છે.', 'Today’s search limit is reached. Links, queue and radio still work.')}</p>`
      : st.err === 'off'
        ? `<p class="cp-note">${L('શોધ હાલ બંધ છે. લિંક ચોંટાડો, અથવા રેડિયો વગાડો.', 'Search is not available right now. Paste a link, or play radio.')}</p>`
        : `<p class="cp-note">${L('ઇન્ટરનેટ નથી કે YouTube મળતું નથી.', 'No connection, or YouTube could not be reached.')}</p>`;
    if (st.state === 'done' && !st.results?.length) return `<p class="cp-note">${L(`“${st.q}” માટે કોઈ ગીત મળ્યું નથી.`, `No songs found for “${st.q}”.`)}</p>`;
    if (st.state === 'done') return st.results.map((t, i) => row(t, `playres:${i}`, addBtn('res', i, `<button class="cp-sq" data-cp="menu:${i}" aria-label="${L('વધુ', 'More')}">${IC.dots}</button>`))
      + (st.menu === i ? `<div class="cp-menu"><button data-cp="nextres:${i}">${L('પછી વગાડો', 'Play next')}</button><button data-cp="queueres:${i}">${L('કતારમાં ઉમેરો', 'Add to queue')}</button><button data-cp="sh:res:${i}">${L('પ્લેલિસ્ટમાં ઉમેરો', 'Add to playlist')}</button><button data-cp="addres:${i}">${L('લાઈબ્રેરીમાં ઉમેરો', 'Add to library')}</button></div>` : '')).join('');
    return `<div class="cp-chips">${['Praful Dave', 'Hemu Gadhvi', 'Gujarati bhajan'].map(q => `<button data-cp="try:${escQ(q)}">${esc(q)}</button>`).join('')}</div>`;
  }
  function playlistsSection() {
    const m = musicStore(G);
    if (st.plView >= 0 && m.playlists[st.plView]) {
      const idx = st.plView, p = m.playlists[idx], armed = st.plDelArm === idx;
      const renForm = st.plRenameOpen ? `<form class="cp-search" onsubmit="return false"><input id="cpplren" type="text" maxlength="${PL_NAME_MAX}" value="${escQ(st.plRenameVal)}" placeholder="${L('નવું નામ', 'New name')}" aria-label="${L('પ્લેલિસ્ટનું નામ બદલો', 'Rename playlist')}"><button type="button" class="cp-go" data-cp="plren">${L('સાચવો', 'Save')}</button></form>` : '';
      return `<button class="cp-back" data-cp="plclose">${L('‹ બધી પ્લેલિસ્ટ', '‹ All playlists')}</button>
        <div class="cp-plhead">${plCoverHtml(p, 'cp-plcov')}<div class="tx"><b>${esc(p.name)}</b><em>${plMeta(p)} · ${p.items.length}/${PL_ITEMS_MAX}</em></div></div>
        <div class="cp-chips">
          <button class="on" data-cp="plplay:${idx}" ${p.items.length ? '' : 'disabled'}>${L('વગાડો', 'Play')}</button>
          <button data-cp="plshuf:${idx}" ${p.items.length ? '' : 'disabled'}>${L('શફલ', 'Shuffle')}</button>
          ${p.items.length ? `<button data-cp="plnext:${idx}">${L('પછી વગાડો', 'Play next')}</button><button data-cp="plq:${idx}">${L('કતારમાં ઉમેરો', 'Add to queue')}</button>` : ''}
          <button data-cp="plrenopen:${idx}">${L('નામ બદલો', 'Rename')}</button>
          <button class="${armed ? 'cp-danger' : ''}" data-cp="pldel:${idx}">${armed ? L('ખાતરી કરો: ડિલીટ', 'Tap again to delete') : L('ડિલીટ', 'Delete')}</button>
        </div>
        ${renForm}
        ${p.items.length ? p.items.map((t, i) => row(t, `plitem:${idx}:${i}`,
          `<button class="cp-sq cp-sm" data-cp="plup:${idx}:${i}" ${i ? '' : 'disabled'} aria-label="${L('ઉપર ખસેડો', 'Move up')}">${IC.up}</button>`
          + `<button class="cp-sq cp-sm" data-cp="pldn:${idx}:${i}" ${i < p.items.length - 1 ? '' : 'disabled'} aria-label="${L('નીચે ખસેડો', 'Move down')}">${IC.down}</button>`
          + addBtn(`pl:${idx}`, i, `<button class="cp-sq cp-sm" data-cp="plrm:${idx}:${i}" aria-label="${L('દૂર કરો', 'Remove')}">✕</button>`))).join('')
          : `<p class="cp-note">${L('આ પ્લેલિસ્ટ ખાલી છે. કોઈ પણ ગીત પર + દબાવીને અહીં ઉમેરો.', 'This playlist is empty. Tap + on any song to add it here.')}</p>`}`;
    }
    const rows = m.playlists.map((p, i) => {
      const armed = st.plDelArm === i;
      return `<div class="cp-row"><button class="pic" data-cp="plopen:${i}" aria-label="${L('ખોલો', 'Open')}">${plCoverHtml(p, 'cp-piccov')}</button><button class="tx" data-cp="plopen:${i}" style="text-align:left"><b>${esc(p.name)}</b><em>${plMeta(p)}</em></button><button class="cp-sq" data-cp="plplay:${i}" aria-label="${L('વગાડો', 'Play')}">${IC.play}</button><button class="cp-sq${armed ? ' cp-danger' : ''}" data-cp="pldel:${i}" aria-label="${L('કાઢી નાખો', 'Delete')}">${armed ? '✓' : '✕'}</button></div>`;
    }).join('');
    const impForm = st.impOpen ? `<form class="cp-imp" onsubmit="return false">
      <input id="cpimplink" type="url" inputmode="url" placeholder="youtube.com/playlist?list=…" value="${escQ(st.impLink)}" aria-label="${L('YouTube પ્લેલિસ્ટની લિંક', 'YouTube playlist link')}">
      <input id="cpimpname" type="text" maxlength="${PL_NAME_MAX}" placeholder="${L('પ્લેલિસ્ટનું નામ', 'Playlist name')}" value="${escQ(st.impName)}" aria-label="${L('પ્લેલિસ્ટનું નામ', 'Playlist name')}">
      <div class="cp-chips"><button type="button" data-cp="impdo">${L('ઉમેરો', 'Import')}</button><button type="button" data-cp="imptog">${L('રદ કરો', 'Cancel')}</button></div>
      <p class="cp-note">${L('YouTube શોધ API પ્લેલિસ્ટનાં ગીતોની યાદી નથી આપતું; આ લિંક આખી પ્લેલિસ્ટ તરીકે ઉમેરાશે.', 'The YouTube search API does not list songs inside a playlist; the link is saved as a playable playlist item.')}</p>
    </form>` : '';
    return `<div class="cp-sec">${L('પ્લેલિસ્ટ', 'Playlists')} ${m.playlists.length}/${PL_MAX}</div>
      ${rows || `<p class="cp-note">${L('હજી કોઈ પ્લેલિસ્ટ નથી.', 'No playlists yet.')}</p>`}
      <form class="cp-search" onsubmit="return false"><input id="cppl" type="text" maxlength="${PL_NAME_MAX}" placeholder="${L('નવી પ્લેલિસ્ટનું નામ', 'New playlist name')}" value="${escQ(st.plNewName)}" aria-label="${L('પ્લેલિસ્ટનું નામ', 'Playlist name')}"><button type="button" class="cp-go" data-cp="newpl">${L('બનાવો', 'Create')}</button></form>
      <div class="cp-chips"><button data-cp="imptog">${L('YouTube પ્લેલિસ્ટ લિંક ઉમેરો', 'Import YouTube playlist link')}</button></div>${impForm}`;
  }
  function sheetHtml() {
    const t = st.sheet?.track;
    if (!t) return '';
    const m = musicStore(G), saved = inLib(G, t);
    const libRow = t.file
      ? `<div class="cp-sh-row mut"><span class="cp-sh-ic">${IC.note}</span><span class="tx"><b>${L('મારું ગીત (આ ડિવાઇસ પર)', 'My song (on this device)')}</b></span></div>`
      : `<button class="cp-sh-row${saved ? ' on' : ''}" data-cp="shlib"><span class="cp-sh-ic">${saved ? IC.check : IC.plus}</span><span class="tx"><b>${saved ? L('લાઈબ્રેરીમાં છે (કાઢવા ટેપ કરો)', 'In library (tap to remove)') : L('લાઈબ્રેરીમાં ઉમેરો', 'Add to library')}</b></span></button>`;
    const pls = m.playlists.map((p, i) => {
      const has = p.items.some(q => same(q, t));
      return `<button class="cp-sh-row${has ? ' on' : ''}" data-cp="shtog:${i}">${plCoverHtml(p, 'cp-sh-cov')}<span class="tx"><b>${esc(p.name)}</b><em>${plMeta(p)}</em></span><span class="cp-sh-tick">${has ? IC.check : IC.plus}</span></button>`;
    }).join('');
    return `<div class="cp-sheet-wrap" data-cp="shclose"><div class="cp-sheet" role="dialog" aria-label="${L('પ્લેલિસ્ટમાં ઉમેરો', 'Add to playlist')}" data-hold>
      <div class="cp-sh-head"><div class="pic">${picOf(t) ? `<img src="${escQ(picOf(t))}" alt="" onerror="this.remove()">` : `<span>${IC.note}</span>`}</div><div class="tx"><b>${esc(titleOf(t))}</b><em>${esc(t.by || (t.file ? L('મારું ગીત', 'My song') : 'YouTube'))}</em></div><button class="cp-sq" data-cp="shclose" aria-label="${L('બંધ કરો', 'Close')}">✕</button></div>
      <div class="cp-sh-body">
        <div class="cp-chips"><button data-cp="shnext">${L('પછી વગાડો', 'Play next')}</button><button data-cp="shqueue">${L('કતારમાં ઉમેરો', 'Add to queue')}</button></div>
        ${libRow}
        <div class="cp-sec" style="margin-top:10px">${L('પ્લેલિસ્ટ', 'Playlists')} · ${m.playlists.length}/${PL_MAX}</div>
        ${pls || `<p class="cp-note">${L('હજી કોઈ પ્લેલિસ્ટ નથી. નીચે બનાવો.', 'No playlists yet. Create one below.')}</p>`}
        <form class="cp-search" onsubmit="return false"><input id="cpsheetpl" type="text" maxlength="${PL_NAME_MAX}" placeholder="${L('નવી પ્લેલિસ્ટનું નામ', 'New playlist name')}" value="${escQ(st.sheetNew)}" aria-label="${L('નવી પ્લેલિસ્ટનું નામ', 'New playlist name')}"><button type="button" class="cp-go" data-cp="shnew">${L('બનાવો', 'Create')}</button></form>
      </div>
    </div></div>`;
  }
  function render() {
    if (el.hidden) return;
    const carIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 16l1.5-5h11L19 16v3h-2v-1H7v1H5v-3z"/><circle cx="8" cy="14" r="1"/><circle cx="16" cy="14" r="1"/></svg>';
    const closeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const rail = `<aside class="cp-rail" aria-label="CarPlay">
      <div class="cp-brand"><b>CarPlay</b></div>
      <nav class="cp-tabs" aria-label="${L('CarPlay ટૅબ', 'CarPlay tabs')}">
        <button type="button" class="${st.tab === 'music' ? 'on' : ''}" aria-pressed="${st.tab === 'music'}" data-cp="tab:music">${IC.note}<span>${L('સંગીત', 'Music')}</span></button>
        <button type="button" class="${st.tab === 'car' ? 'on' : ''}" aria-pressed="${st.tab === 'car'}" data-cp="tab:car">${carIcon}<span>${L('ગાડી', 'Car')}</span></button>
      </nav>
      <div class="cp-rail-foot">
        <span class="cp-key">${esc(keyName('KeyU'))}</span>
        <button type="button" class="cp-x" data-cp="close" aria-label="${L('બંધ કરો', 'Close')}">${closeIcon}</button>
      </div>
    </aside>`;
    if (st.tab === 'car') { // colours, drive mode, climate and switches of this car
      const at = el.querySelector('.cp-main')?.scrollTop || 0;
      el.innerHTML = `<div class="cp-box" role="dialog" aria-label="CarPlay">${rail}<main class="cp-main">${carTabHTML(G, car, G.cockpit?._int?.real)}</main></div>`;
      el.querySelector('.cp-main').scrollTop = at; T.releaseSlot('carplay'); return;
    }
    const cur = T.cur, { t: pos, d: dur } = T.getPos(), pc = dur ? Math.round(pos / dur * 1000) : 0;
    const saved = cur && inLib(G, cur);
    const qSaveForm = st.qSaveOpen && T.queue.length ? `<form class="cp-search" onsubmit="return false"><input id="cpqsave" type="text" maxlength="${PL_NAME_MAX}" placeholder="${L('પ્લેલિસ્ટનું નામ', 'Playlist name')}" value="${escQ(st.qSaveName)}" aria-label="${L('પ્લેલિસ્ટનું નામ', 'Playlist name')}"><button type="button" class="cp-go" data-cp="qsave">${L('સાચવો', 'Save')}</button></form>` : '';
    const m = musicStore(G);
    el.innerHTML = `<div class="cp-box" role="dialog" aria-label="CarPlay">${rail}
      <main class="cp-main"><div class="cp-grid"><div>
        <div class="cp-slot" data-cp-slot>${T.win && cur || cur?.file ? `<span>${L('ગાડીનાં સ્પીકરમાં વાગે છે', 'Playing through the car’s speakers')}</span>` : cur ? '' : `<span>${L('હાલ કંઈ વાગતું નથી', 'Nothing is playing')}</span>`}</div>
        ${cur ? `<div class="cp-now"><h3>${esc(T.liveTitle || titleOf(cur))}</h3><p>${cur.file ? esc(cur.by || L('મારું ગીત', 'My song')) : esc(T.liveAuthor || cur.by || 'YouTube') + ' / YouTube'}</p></div>
        <input type="range" class="cp-seek" min="0" max="1000" step="1" value="${pc}" data-cp-seek aria-label="${L('ગીતમાં આગળ કે પાછળ જાઓ', 'Seek')}">
        <div class="cp-times"><span data-cp-cur>${fmtLen(pos) || '0:00'}</span><span data-cp-dur>${fmtLen(dur || cur.len)}</span></div>` : `<p class="cp-note">${L('રેડિયો સ્ટેશન પસંદ કરો અથવા શોધમાંથી ગીત વગાડો.', 'Pick a radio station, or play a song from Search.')}</p>`}
        <div class="cp-ctl">
          <button data-cp="shuffle" class="${T.shuffle ? 'on' : ''}" aria-label="${L('આડાઅવળા ક્રમમાં વગાડો', 'Shuffle')}">${IC.shuffle}</button>
          <button data-cp="prev" aria-label="${L('પાછલું ગીત', 'Previous')}">${IC.prev}</button>
          <button class="big" data-cp="toggle" aria-label="${L('વગાડો કે રોકો', 'Play or pause')}">${T.isPlaying() ? IC.pause : IC.play}</button>
          <button data-cp="next" aria-label="${L('આગલું ગીત', 'Next')}">${IC.next}</button>
          <button data-cp="repeat" class="${T.repeat !== 'off' ? 'on' : ''}" aria-label="${L('ફરી વગાડો', 'Repeat')}">${IC.repeat}<small>${T.repeat === 'one' ? '1' : T.repeat === 'all' ? L('બધું', 'All') : L('બંધ', 'Off')}</small></button>
        </div>
        ${cur ? `<div class="cp-vol"><span class="cp-vic">${IC.vol}</span><input type="range" min="0" max="1" step=".05" value="${G.set.radio ?? .8}" data-cp-vol aria-label="${L('અવાજ', 'Volume')}"><b data-cp-volb>${Math.round((G.set.radio ?? .8) * 100)}</b></div>` : ''}
        <div class="cp-chips">${cur ? `<button data-cp="sh:cur:0">${L('+ પ્લેલિસ્ટમાં ઉમેરો', '+ Add to playlist')}</button>` : ''}${T.win ? `<button data-cp="winoff">${L('સાદા પ્લેયરમાં', 'Normal player')}</button>` : T.canLink ? `<button data-cp="win">${L('ગાડીનાં સ્પીકરમાં', 'Through the car’s speakers')}</button>` : ''}${cur?.file ? '' : saved ? `<button disabled>${L('લાઈબ્રેરીમાં છે', 'In library')}</button>` : cur ? `<button data-cp="addcur">${L('લાઈબ્રેરીમાં ઉમેરો', 'Add to library')}</button>` : ''}<button data-cp="stop">${L('બંધ કરો', 'Stop')}</button></div>
        <div class="cp-sec">${L('કતાર', 'Queue')}${T.queue.length ? ' ' + T.queue.length : ''}</div>
        ${T.queue.length ? T.queue.map((q, i) => row(q, `qplay:${i}`, addBtn('q', i, `<button class="cp-sq" data-cp="qrm:${i}" aria-label="${L('દૂર કરો', 'Remove')}">✕</button>`))).join('') + `<div class="cp-chips"><button data-cp="qsaveopen">${L('કતાર પ્લેલિસ્ટ તરીકે સાચવો', 'Save queue as playlist')}</button><button data-cp="qclear">${L('કતાર ખાલી કરો', 'Clear queue')}</button></div>${qSaveForm}` : `<p class="cp-note">${L('કતાર ખાલી છે.', 'Queue is empty.')}</p>`}
        ${m.recent.length ? `<div class="cp-sec">${L('આગળ સાંભળો', 'Recent')}</div>` + m.recent.slice(0, 5).map((t, i) => row(t, `rec:${i}`, addBtn('rec', i))).join('') : ''}
      </div><div>
        <div class="cp-sec cp-sec-top">${L('YouTube પર શોધો', 'Search YouTube')}</div>
        <form class="cp-search" onsubmit="return false"><input id="cpq" type="search" autocomplete="off" enterkeyhint="search" placeholder="${L('ગીતો શોધો', 'Search songs')}" value="${escQ(st.q)}" aria-label="${L('શોધો', 'Search')}"><button type="button" class="cp-go" data-cp="search">${L('શોધો', 'Search')}</button></form>
        ${searchBody()}
        <form class="cp-search" onsubmit="return false"><input id="cplink" type="url" inputmode="url" placeholder="${L('YouTube લિંક ચોંટાડો', 'Paste a YouTube link')}" aria-label="${L('YouTube લિંક', 'YouTube link')}"><button type="button" class="cp-go" data-cp="addlink">${L('ઉમેરો', 'Add')}</button></form>
        ${playlistsSection()}
        ${mySongs().length ? `<div class="cp-sec">${L('મારાં ગીતો', 'My songs')}</div>` + mySongs().map((t, i) => row(t, `my:${i}`, addBtn('my', i))).join('') : ''}
        <div class="cp-sec">${L('રમતનાં સ્ટેશન', 'Game stations')}</div>
        ${RADIO_STATIONS.map((q, n) => `<button class="cp-row" data-cp="stn:${n}"><span class="tx"><b>${esc(en() ? q.name : q.nameGu)}</b><em>${esc(q.tagline)}</em></span><span class="cp-sq-ind">${G.audio.radio?.index === n && !T.on ? IC.note : IC.play}</span></button>`).join('')}
      </div></div></main></div>${sheetHtml()}`;
    requestAnimationFrame(() => {
      const sl = el.querySelector('[data-cp-slot]');
      if (sl && !st.sheet?.track) { T.claimSlot(sl, 'carplay'); T.syncSlot(); } else T.releaseSlot('carplay');
    });
  }
  function addLibrary(t) {
    const r = addToLib(G, t);
    if (r.ok) G.hud.note(X('લાઈબ્રેરીમાં ઉમેર્યું', 'Added to library'), 'ok');
    else if (r.why === 'dup') G.hud.note(X('લાઈબ્રેરીમાં પહેલેથી છે', 'Already in your library'), 'ok');
    else if (r.why === 'full') G.hud.note(X('લાઈબ્રેરી ભરાઈ છે (૬૦).', 'Library is full (60).'), 'bad');
  }
  function toastCreateErr(why) {
    if (why === 'name') G.hud.note(X('પ્લેલિસ્ટનું નામ લખો', 'Name the playlist'), 'warn');
    else if (why === 'full') G.hud.note(X(`વધુમાં વધુ ${PL_MAX} પ્લેલિસ્ટ`, `Limit is ${PL_MAX} playlists`), 'bad');
    else if (why === 'empty') G.hud.note(X('કતાર ખાલી છે', 'Queue is empty'), 'warn');
    else if (why === 'link') G.hud.note(X('આ YouTube લિંક નથી', 'That is not a YouTube link'), 'bad');
  }
  function trackBySrc(src, idx) {
    const m = musicStore(G);
    if (src === 'cur') return T.cur ? { ...T.cur, t: T.liveTitle || T.cur.t, by: T.liveAuthor || T.cur.by } : null;
    if (src === 'res') return st.results?.[idx] || null;
    if (src === 'rec') return m.recent[idx] || null;
    if (src === 'my') return mySongs()[idx] || null;
    if (src === 'q') return T.queue[idx] || null;
    if (src.startsWith('pl:')) return m.playlists[+src.slice(3)]?.items?.[idx] || null;
    return null;
  }
  async function doSearch() {
    const inp = el.querySelector('#cpq'), q = (inp?.value ?? st.q).replace(/\s+/g, ' ').trim().slice(0, 80);
    st.q = q;
    if (q.length < 2) { st.state = 'short'; render(); return; }
    st.state = 'load'; st.menu = -1; render();
    try { st.results = await searchYouTube(q); st.state = 'done'; } catch (e) { st.state = 'err'; st.err = e.code || 'busy'; st.results = null; }
    if (!el.hidden) render();
  }
  function act(k, a) {
    const m = musicStore(G);
    if (k === 'close') return close();
    if (k === 'tab') { st.tab = a[0]; render(); return; }
    if (k === 'toggle') { T.toggle(); setTimeout(render, 80); return; }
    if (k === 'prev') return T.prev();
    if (k === 'next') return T.next();
    if (k === 'shuffle') { T.setShuffle(); render(); return; }
    if (k === 'repeat') { T.cycleRepeat(); render(); return; }
    if (k === 'stop') { T.stop(); G.audio.radio.off(); render(); return; }
    if (k === 'search') return doSearch();
    if (k === 'try') { st.q = a.join(':'); return doSearch(); }
    if (k === 'menu') { st.menu = st.menu === +a[0] ? -1 : +a[0]; render(); return; }
    if (k === 'playres') { const t = st.results?.[+a[0]]; if (t) { G.audio.unlock(); T.play(t, { context: st.results, index: +a[0] }); } return; }
    if (k === 'nextres') { const t = st.results?.[+a[0]]; if (t) { T.playNext(normTrack(t)); G.hud.note(X('પછી વાગશે', 'Plays next'), 'ok'); } render(); return; }
    if (k === 'queueres') { const t = st.results?.[+a[0]]; if (t) { T.enqueue(normTrack(t)); G.hud.note(X('કતારમાં ઉમેર્યું', 'Added to queue'), 'ok'); } render(); return; }
    if (k === 'addres') { const t = st.results?.[+a[0]]; if (t) addLibrary(t); render(); return; }
    if (k === 'rec') { const t = m.recent[+a[0]]; if (t) { G.audio.unlock(); T.play(t, { context: m.recent, index: +a[0] }); } return; }
    if (k === 'win') return T.openWindow();
    if (k === 'winoff') { T.closeWindow(); render(); return; }
    if (k === 'my') { const M = mySongs(), t = M[+a[0]]; if (t) { G.audio.unlock(); T.play(t, { context: M, index: +a[0] }); } return; }
    if (k === 'addcur') { if (T.cur) addLibrary(T.cur); render(); return; }
    if (k === 'addlink') {
      const inp = el.querySelector('#cplink');
      const q = parseLink(inp?.value || '');
      if (!q) { G.hud.note(X('આ YouTube લિંક નથી', 'That is not a YouTube link'), 'bad'); return; }
      q.t = 'YouTube ' + (q.list ? 'playlist' : q.id); q.by = 'YouTube';
      const had = (G.life.s.tube || []).find(o => same(o, q));
      if (!had) addLibrary(q);
      G.audio.unlock(); T.play(had || q, {}); return;
    }
    if (k === 'qplay') { const t = T.queue[+a[0]]; if (t) { T.queue.splice(+a[0], 1); T.play(t, { keepContext: true }); } return; }
    if (k === 'qrm') { T.removeQueue(+a[0]); render(); return; }
    if (k === 'qclear') { T.clearQueue(); st.qSaveOpen = false; render(); return; }
    if (k === 'qsaveopen') { st.qSaveOpen = !st.qSaveOpen; render(); if (st.qSaveOpen) requestAnimationFrame(() => el.querySelector('#cpqsave')?.focus()); return; }
    if (k === 'qsave') {
      const r = saveQueueAsPlaylist(G, el.querySelector('#cpqsave')?.value ?? st.qSaveName);
      if (!r.ok) { toastCreateErr(r.why); return; }
      st.qSaveOpen = false; st.qSaveName = '';
      G.hud.note(X(`“${r.name}” બની (${r.count} ગીત)`, `Saved “${r.name}” (${r.count} songs)`), 'ok');
      render(); return;
    }
    // --- sheet ---
    if (k === 'sh') {
      const t = a[0] === 'pl' ? trackBySrc(`pl:${a[1]}`, +a[2]) : trackBySrc(a[0], +a[1]);
      if (!t) return;
      st.sheet = { track: normTrack(t) }; st.sheetNew = ''; render(); return;
    }
    if (k === 'shclose') { st.sheet = null; st.sheetNew = ''; G.typing = false; render(); return; }
    if (k === 'shlib') {
      const t = st.sheet?.track; if (!t || t.file) return;
      if (inLib(G, t)) { removeFromLib(G, t); G.hud.note(X('લાઈબ્રેરીમાંથી કાઢ્યું', 'Removed from library'), 'ok'); }
      else addLibrary(t);
      render(); return;
    }
    if (k === 'shnext') { const t = st.sheet?.track; if (t) { T.playNext(normTrack(t)); G.hud.note(X('પછી વાગશે', 'Plays next'), 'ok'); } st.sheet = null; render(); return; }
    if (k === 'shqueue') { const t = st.sheet?.track; if (t) { T.enqueue(normTrack(t)); G.hud.note(X('કતારમાં ઉમેર્યું', 'Added to queue'), 'ok'); } st.sheet = null; render(); return; }
    if (k === 'shtog') {
      const t = st.sheet?.track; if (!t) return;
      const r = toggleTrackInPlaylist(G, +a[0], t);
      if (!r.ok) { if (r.why === 'full') G.hud.note(X(`પ્લેલિસ્ટ ભરાઈ છે (${PL_ITEMS_MAX})`, `Playlist is full (${PL_ITEMS_MAX})`), 'bad'); return; }
      G.hud.note(r.added ? X(`“${r.name}” માં ઉમેર્યું`, `Added to “${r.name}”`) : X(`“${r.name}” માંથી કાઢ્યું`, `Removed from “${r.name}”`), 'ok');
      render(); return;
    }
    if (k === 'shnew') {
      const t = st.sheet?.track; if (!t) return;
      const r = createPlaylist(G, el.querySelector('#cpsheetpl')?.value ?? st.sheetNew, [t]);
      if (!r.ok) { toastCreateErr(r.why); return; }
      st.sheetNew = '';
      G.hud.note(X(`“${r.name}” બની અને ગીત ઉમેર્યું`, `Created “${r.name}” and added song`), 'ok');
      render(); return;
    }
    // --- playlists ---
    if (k === 'newpl') {
      const r = createPlaylist(G, el.querySelector('#cppl')?.value ?? st.plNewName);
      if (!r.ok) { toastCreateErr(r.why); return; }
      st.plNewName = ''; G.hud.note(X(`“${r.name}” બની`, `Created “${r.name}”`), 'ok'); render(); return;
    }
    if (k === 'imptog') { st.impOpen = !st.impOpen; render(); return; }
    if (k === 'impdo') {
      const l = el.querySelector('#cpimplink')?.value ?? st.impLink;
      const n = el.querySelector('#cpimpname')?.value ?? st.impName;
      const r = importPlaylistLink(G, l, n);
      if (!r.ok) { toastCreateErr(r.why); return; }
      st.impOpen = false; st.impLink = ''; st.impName = ''; st.plView = r.index;
      G.hud.note(X(`“${r.name}” માં લિંક ઉમેરી`, `Added link to “${r.name}”`), 'ok'); render(); return;
    }
    if (k === 'plopen') { st.plView = +a[0]; st.plDelArm = -1; st.plRenameOpen = false; render(); return; }
    if (k === 'plclose') { st.plView = -1; st.plDelArm = -1; st.plRenameOpen = false; render(); return; }
    if (k === 'plplay') { const p = m.playlists[+a[0]]; if (p?.items?.length) { G.audio.unlock(); T.playList(p.items, 0); } else G.hud.note(X('પ્લેલિસ્ટ ખાલી છે', 'Playlist is empty'), 'warn'); return; }
    if (k === 'plshuf') { const p = m.playlists[+a[0]]; if (p?.items?.length) { G.audio.unlock(); T.playList(p.items, 0, { shuffle: true, randomStart: true }); } else G.hud.note(X('પ્લેલિસ્ટ ખાલી છે', 'Playlist is empty'), 'warn'); return; }
    if (k === 'plnext') { const p = m.playlists[+a[0]]; if (p?.items?.length) { const n = T.enqueueList(p.items, true); G.hud.note(X(`${n} ગીત પછી વાગશે`, `${n} songs will play next`), 'ok'); } return; }
    if (k === 'plq') { const p = m.playlists[+a[0]]; if (p?.items?.length) { const n = T.enqueueList(p.items, false); G.hud.note(X(`${n} ગીત કતારમાં ઉમેર્યાં`, `Added ${n} songs to queue`), 'ok'); } return; }
    if (k === 'plrenopen') { const p = m.playlists[+a[0]]; if (p) { st.plRenameOpen = !st.plRenameOpen; st.plRenameVal = p.name; st.plDelArm = -1; } render(); if (st.plRenameOpen) requestAnimationFrame(() => el.querySelector('#cpplren')?.focus()); return; }
    if (k === 'plren') {
      const r = renamePlaylist(G, st.plView, el.querySelector('#cpplren')?.value ?? st.plRenameVal);
      if (!r.ok) { toastCreateErr(r.why); return; }
      st.plRenameOpen = false; G.hud.note(X(`નામ બદલ્યું: “${r.name}”`, `Renamed to “${r.name}”`), 'ok'); render(); return;
    }
    if (k === 'plitem') { const p = m.playlists[+a[0]], t = p?.items?.[+a[1]]; if (t) { G.audio.unlock(); T.play(t, { context: p.items, index: +a[1] }); } return; }
    if (k === 'plup') { movePlaylistItem(G, +a[0], +a[1], -1); render(); return; }
    if (k === 'pldn') { movePlaylistItem(G, +a[0], +a[1], 1); render(); return; }
    if (k === 'plrm') { removePlaylistItem(G, +a[0], +a[1]); render(); return; }
    if (k === 'pldel') {
      const i = +a[0];
      if (st.plDelArm !== i) { st.plDelArm = i; render(); return; }
      deletePlaylist(G, i); st.plDelArm = -1;
      if (st.plView === i) st.plView = -1;
      else if (st.plView > i) st.plView--;
      G.hud.note(X('પ્લેલિસ્ટ ડિલીટ થઈ', 'Playlist deleted'), 'ok'); render(); return;
    }
    if (k === 'stn') { T.stop(); G.audio.unlock(); G.audio.radio.play(+a[0]); G.buds = 1; render(); return; }
  }
  el.addEventListener('click', e => {
    if (e.target === el) return close();
    const c = e.target.closest('[data-cfx]'); if (c) { const [k, ...a] = c.dataset.cfx.split(':'); handleCarAction(G, car, k, a); render(); return; }
    const b = e.target.closest('[data-cp],[data-hold]'); if (!b?.dataset.cp || b.disabled) return;
    const [k, ...a] = b.dataset.cp.split(':'); act(k, a);
  });
  el.addEventListener('input', e => {
    const id = e.target.id, d = e.target.dataset;
    if (d.cfxB !== undefined) { saveCarCfg(G, car, { ambb: +e.target.value }); e.target.nextElementSibling.textContent = Math.round(e.target.value * 100) + '%'; }
    if (d.cfxC !== undefined) { const c = resolveAmbient(carCfg(G, car).amb, car.id).slice(0, 2); c[+d.cfxC] = e.target.value; saveCarCfg(G, car, { amb: c }); G.cockpit?.applyCarCfg(car); }
    if (id === 'cpq') st.q = e.target.value;
    else if (id === 'cppl') st.plNewName = e.target.value;
    else if (id === 'cpplren') st.plRenameVal = e.target.value;
    else if (id === 'cpqsave') st.qSaveName = e.target.value;
    else if (id === 'cpsheetpl') st.sheetNew = e.target.value;
    else if (id === 'cpimplink') st.impLink = e.target.value;
    else if (id === 'cpimpname') st.impName = e.target.value;
    if (e.target.dataset.cpVol !== undefined) { G.set.radio = +e.target.value; const bb = el.querySelector('[data-cp-volb]'); if (bb) bb.textContent = Math.round(G.set.radio * 100); G.levels(); G.persist(); }
    if (e.target.dataset.cpSeek !== undefined) st.seeking = 1;
  });
  el.addEventListener('change', e => { if (e.target.dataset.cfxC !== undefined) { e.target.blur(); render(); } if (e.target.dataset.cpSeek !== undefined) { T.seekFrac(+e.target.value / 1000); st.seeking = 0; } });
  el.addEventListener('pointerdown', e => { if (e.target.dataset.cpSeek !== undefined) st.seeking = 1; });
  el.addEventListener('pointerup', e => { if (e.target.dataset.cpSeek !== undefined) st.seeking = 0; });
  el.addEventListener('keydown', e => {
    if (isTypingTarget(e.target)) {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); e.target.blur(); return; }
      if (e.key === 'Enter') {
        const id = e.target.id;
        if (id === 'cpq') { e.preventDefault(); doSearch(); }
        else if (id === 'cppl') { e.preventDefault(); act('newpl', []); }
        else if (id === 'cpplren') { e.preventDefault(); act('plren', []); }
        else if (id === 'cpqsave') { e.preventDefault(); act('qsave', []); }
        else if (id === 'cpsheetpl') { e.preventDefault(); act('shnew', []); }
        else if (id === 'cplink') { e.preventDefault(); act('addlink', []); }
        else if (id === 'cpimplink' || id === 'cpimpname') { e.preventDefault(); act('impdo', []); }
      }
    }
  });
  el.addEventListener('focusin', e => { if (isTypingTarget(e.target)) G.typing = true; });
  el.addEventListener('focusout', e => { if (isTypingTarget(e.target) && !el.contains(e.relatedTarget)) { G.typing = false; if (pending) { pending = false; render(); } } });
  addEventListener('keydown', e => {
    if (el.hidden || e.code !== 'Escape') return;
    e.preventDefault(); e.stopPropagation();
    if (isTypingTarget(document.activeElement) && el.contains(document.activeElement)) { document.activeElement.blur(); return; }
    if (st.sheet) { st.sheet = null; render(); return; }
    close();
  }, true);
  T.listeners.add(() => { if (el.hidden) return; if (inPanelInput() || st.sheet) { pending = true; return; } render(); });
  function open() {
    if (!G.player?.car) return false; // the driver's own car only
    car = G.player.car; el.hidden = false; render();
    if (!matchMedia('(pointer:coarse)').matches && document.pointerLockElement) { G.lockT = performance.now(); try { document.exitPointerLock(); } catch { /* already out */ } }
    clearInterval(timer);
    timer = setInterval(() => {
      if (el.hidden) { clearInterval(timer); timer = null; return; }
      if (G.player?.car !== car || G.paused || G.talk || G.phone.el?.isConnected) { close(); return; } // another car, on foot, or another screen is up
      T.syncSlot();
      if (st.seeking) return;
      const { t: pos, d: dur } = T.getPos(), pc = dur ? Math.round(pos / dur * 1000) : 0;
      const sk = el.querySelector('[data-cp-seek]'); if (sk && document.activeElement !== sk) sk.value = pc;
      const c = el.querySelector('[data-cp-cur]'); if (c) c.textContent = fmtLen(pos) || '0:00';
      const dd = el.querySelector('[data-cp-dur]'); if (dd) dd.textContent = fmtLen(dur);
    }, 400);
    return true;
  }
  function close() {
    if (el.hidden) return;
    el.hidden = true; st.sheet = null; st.plDelArm = -1; T.releaseSlot('carplay'); G.typing = false;
    if (!matchMedia('(pointer:coarse)').matches && G.playing && !G.paused) { const p = document.getElementById('c')?.requestPointerLock?.(); p?.catch?.(() => {}); }
  }
  return { el, open, close, toggle: () => el.hidden ? open() : close(), render, get isOpen() { return !el.hidden; } };
}
