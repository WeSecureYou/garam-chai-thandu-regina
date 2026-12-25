// CarPlay: the car's centre screen drawn on canvas (map + now-playing card), and the large HTML panel
// opened from the driver's seat. Covers load cross-origin; a picture that would dirty the canvas is
// never drawn, a made-up cover from the title takes its place.
import { mySongs } from './mysongs.js';
import './music.css';
import { navScreen } from './cabins.js';
import { searchYouTube, MUS_ICONS as IC } from './music.js';
import { picOf, fmtLen, parseLink } from './radio.js';
import { RADIO_STATIONS } from './audio.js';
import { esc } from './hud.js';
import { X } from './lifeui.js';
import { keyName } from './keys.js';

const F = '"DIN Alternate","Hind Vadodara","Baloo Bhai 2",sans-serif';
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const fit = (g, t, w) => { t = String(t || ''); if (g.measureText(t).width <= w) return t; while (t.length > 2 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; };
const sym = (g, cx, cy, s, kind, col) => {
  g.fillStyle = col; g.beginPath();
  if (kind === 'play') { g.moveTo(cx - s * .45, cy - s * .7); g.lineTo(cx + s * .65, cy); g.lineTo(cx - s * .45, cy + s * .7); g.closePath(); g.fill(); }
  else if (kind === 'pause') { g.fillRect(cx - s * .55, cy - s * .65, s * .4, s * 1.3); g.fillRect(cx + s * .15, cy - s * .65, s * .4, s * 1.3); }
  else if (kind === 'prev') { g.fillRect(cx - s * .7, cy - s * .65, s * .28, s * 1.3); g.moveTo(cx + s * .7, cy - s * .7); g.lineTo(cx - s * .1, cy); g.lineTo(cx + s * .7, cy + s * .7); g.closePath(); g.fill(); }
  else { g.fillRect(cx + s * .42, cy - s * .65, s * .28, s * 1.3); g.moveTo(cx - s * .7, cy - s * .7); g.lineTo(cx + s * .1, cy); g.lineTo(cx - s * .7, cy + s * .7); g.closePath(); g.fill(); }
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
function genCover(g, x, y, s, title) {
  let h = 7; for (const ch of String(title || '♪')) h = (h * 31 + ch.codePointAt(0)) % 360;
  const gr = g.createLinearGradient(x, y, x + s, y + s); gr.addColorStop(0, `hsl(${h} 52% 38%)`); gr.addColorStop(1, `hsl(${(h + 55) % 360} 58% 20%)`);
  g.fillStyle = gr; g.fillRect(x, y, s, s);
  g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(x + s * .82, y + s * .16, s * .3, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = s * .03;
  g.beginPath(); g.arc(x + s * .24, y + s * .74, s * .16, 0, 7); g.stroke(); g.beginPath(); g.arc(x + s * .24, y + s * .74, s * .07, 0, 7); g.stroke();
  const ini = String(title || '♪').split(/\s+/).filter(Boolean).slice(0, 2).map(w => [...w][0]).join('').toUpperCase() || '♪';
  g.fillStyle = 'rgba(255,255,255,.92)'; g.font = `800 ${s * .4}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ini, x + s / 2, y + s * .52);
}
function drawCover(g, x, y, s, t, title) {
  const r = Math.min(18, s * .12);
  g.save(); rr(g, x, y, s, s, r); g.clip();
  const e = t ? cover(picOf(t)) : null;
  if (e?.ok && e.img?.width) {
    const iw = e.img.width, ih = e.img.height, m = Math.min(iw, ih);
    try { g.drawImage(e.img, (iw - m) / 2, (ih - m) / 2, m, m, x, y, s, s); } catch { genCover(g, x, y, s, title); }
  } else genCover(g, x, y, s, title);
  g.restore();
}
function appIcon(g, cx, cy, s, kind, active) {
  g.fillStyle = active ? '#fff' : '#232b36'; rr(g, cx - s / 2, cy - s / 2, s, s, s * .28); g.fill();
  const col = active ? '#11151b' : '#cfe0f2'; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * .09; g.lineCap = 'round';
  if (kind === 'music') {
    g.beginPath(); g.moveTo(cx + s * .08, cy + s * .16); g.lineTo(cx + s * .08, cy - s * .26); g.lineTo(cx + s * .3, cy - s * .31); g.lineTo(cx + s * .3, cy + s * .12); g.stroke();
    g.beginPath(); g.arc(cx - s * .02, cy + s * .18, s * .11, 0, 7); g.fill(); g.beginPath(); g.arc(cx + s * .2, cy + s * .14, s * .11, 0, 7); g.fill();
  } else if (kind === 'nav') {
    g.beginPath(); g.moveTo(cx, cy - s * .3); g.lineTo(cx + s * .24, cy + s * .18); g.lineTo(cx, cy + s * .06); g.lineTo(cx - s * .24, cy + s * .18); g.closePath(); g.fill();
  } else {
    g.beginPath(); g.arc(cx, cy, s * .13, 0, 7); g.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(cx + Math.cos(a) * s * .18, cy + Math.sin(a) * s * .18); g.lineTo(cx + Math.cos(a) * s * .3, cy + Math.sin(a) * s * .3); g.stroke(); }
  }
}

export function drawCarPlay(G, g, x, y, W, H) {
  if (!G || !g || !W || !H) return;
  const en = G.set?.lang === 'en', T = G.tube, cur = T?.cur || null;
  const stn = !cur && G.audio?.radio?.on ? G.audio.radio.station : null;
  const title = cur ? (T.liveTitle || (en ? cur.t : cur.gu || cur.t) || 'YouTube') : stn ? (en ? stn.name : stn.nameGu) : (en ? 'Nothing playing' : 'કંઈ વાગતું નથી');
  const artist = cur ? (T.liveAuthor || cur.by || 'YouTube') : stn ? stn.tagline : (en ? 'Open Music' : 'મ્યુઝિક ખોલો');
  const { t: pos, d: dur } = T?.getPos?.() || { t: 0, d: 0 }, playing = !!T?.isPlaying?.();
  g.save(); g.translate(x, y); g.fillStyle = '#0b0f14'; g.fillRect(0, 0, W, H);
  g.textBaseline = 'middle';
  if (W < 430 || H < 190) { // small centre screen: map plus a title strip
    const sh = Math.max(36, H * .17);
    navScreen(G, g, 0, 0, W, H - sh, 1);
    g.fillStyle = '#141a22'; g.fillRect(0, H - sh, W, sh);
    const fs = Math.max(12, sh * .42); g.font = `700 ${fs}px ${F}`; g.textAlign = 'left'; g.fillStyle = '#f2f5f8';
    g.fillText(fit(g, '♪ ' + title, W * .55), 10, H - sh / 2);
    const cy = H - sh / 2, s = sh * .3;
    sym(g, W * .68, cy, s, 'prev', '#9fb2c8'); sym(g, W * .8, cy, s * 1.15, playing ? 'pause' : 'play', '#fff'); sym(g, W * .92, cy, s, 'next', '#9fb2c8');
    g.restore(); return;
  }
  const pad = Math.max(10, W * .022), gap = pad, colW = Math.max(48, W * .088), innerW = W - 2 * pad - colW - 2 * gap;
  const mapW = innerW * .54, cardX = pad + mapW + gap, cardW = innerW - mapW;
  g.save(); rr(g, pad, pad, mapW, H - 2 * pad, 16); g.clip(); navScreen(G, g, pad, pad, mapW, H - 2 * pad, 1); g.restore();
  // now-playing card
  g.save(); rr(g, cardX, pad, cardW, H - 2 * pad, 18); g.fillStyle = '#161d27'; g.fill(); g.clip();
  // stacked up from the bottom, so the controls are whole on a wide low screen too; the cover takes the rest
  const cy2 = H - pad - H * .09, py2 = cy2 - H * .16, ay2 = py2 - H * .065, ty = ay2 - H * .075, ly = ty - H * .085;
  const py = pad + H * .045, sPic = Math.min(cardW * .62, ly - H * .055 - py), px = cardX + (cardW - sPic) / 2;
  drawCover(g, px, py, sPic, cur, title);
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#8fa2ba'; g.font = `600 ${Math.max(10, H * .042)}px ${F}`;
  g.fillText(en ? 'NOW PLAYING' : 'હવે વાગે છે', cardX + 14, ly); g.textAlign = 'right'; g.fillText(cur?.file ? '' : 'YouTube', cardX + cardW - 14, ly); g.textAlign = 'left';
  g.fillStyle = '#fff'; g.font = `700 ${Math.max(14, H * .068)}px ${F}`; g.fillText(fit(g, title, cardW - 28), cardX + 14, ty);
  g.fillStyle = '#9fb2c8'; g.font = `500 ${Math.max(11, H * .05)}px ${F}`; g.fillText(fit(g, artist, cardW - 28), cardX + 14, ay2);
  g.restore();
  const bw = cardW - 28, bx = cardX + 14;
  g.fillStyle = '#2a3442'; rr(g, bx, py2, bw, Math.max(5, H * .022), 4); g.fill();
  const pc = dur ? Math.min(1, pos / dur) : 0;
  if (pc > 0) { g.fillStyle = '#fff'; rr(g, bx, py2, Math.max(8, bw * pc), Math.max(5, H * .022), 4); g.fill(); }
  g.fillStyle = '#8fa2ba'; g.font = `500 ${Math.max(10, H * .04)}px ${F}`; g.textAlign = 'left'; g.fillText(fmtLen(pos) || '0:00', bx, py2 + H * .055);
  g.textAlign = 'right'; g.fillText(fmtLen(dur), bx + bw, py2 + H * .055); g.textAlign = 'left';
  const cs = H * .045;
  const dim = !cur && !stn ? 'rgba(160,175,195,.45)' : '#cfe0f2';
  sym(g, cardX + cardW * .3, cy2, cs, 'prev', dim);
  g.fillStyle = dim === '#cfe0f2' ? '#fff' : '#39434f'; g.beginPath(); g.arc(cardX + cardW * .5, cy2, H * .062, 0, 7); g.fill();
  sym(g, cardX + cardW * .5, cy2, cs * 1.2, playing ? 'pause' : 'play', dim === '#cfe0f2' ? '#11151b' : '#8fa2ba');
  sym(g, cardX + cardW * .7, cy2, cs, 'next', dim);
  // slim right column: clock, temperature, apps
  const colX = cardX + cardW + gap;
  g.fillStyle = '#fff'; g.font = `700 ${Math.max(13, colW * .4)}px ${F}`; g.textAlign = 'center';
  const hh = Math.floor(G.sky?.time || 10), mm = String(Math.floor((G.sky?.time || 10) % 1 * 60)).padStart(2, '0');
  g.fillText(`${hh}:${mm}`, colX + colW / 2, pad + H * .06);
  g.fillStyle = '#f0b44a'; g.font = `700 ${Math.max(12, colW * .34)}px ${F}`;
  const temp = G.sky?.temp ?? G.sky?.w?.temp ?? '';
  g.fillText(temp === '' ? '' : `${temp}°`, colX + colW / 2, pad + H * .145);
  g.fillStyle = '#8fa2ba'; g.font = `500 ${Math.max(9, colW * .2)}px ${F}`;
  const date = G.life?.date ? (en ? G.life.date.en : G.life.date.gu) : '';
  g.fillText(fit(g, date, colW - 4), colX + colW / 2, pad + H * .205);
  const sz = colW * .74, ay = pad + H * .315;
  appIcon(g, colX + colW / 2, ay, sz, 'music', !!cur);
  appIcon(g, colX + colW / 2, ay + sz * 1.25, sz, 'nav', false);
  appIcon(g, colX + colW / 2, ay + sz * 2.5, sz, 'gear', false);
  g.textAlign = 'center'; g.fillStyle = '#66788c'; g.font = `600 ${Math.max(9, colW * .2)}px ${F}`; if (!document.body.classList.contains('touch')) g.fillText(fit(g, keyName('KeyU'), colW), colX + colW / 2, ay + sz * 3.45); // opens the large panel
  g.restore();
}

// ---------- the large panel ----------
const same = (a, b) => a && b && a.id === b.id && (a.list || '') === (b.list || '') && (a.file || '') === (b.file || '');
export function createCarPlayPanel(G) {
  const T = G.tube, en = () => G.hud.lang() === 'en';
  const L = (gu, enS) => en() ? esc(enS) : esc(gu);
  const st = { q: '', results: null, state: 'idle', err: '', menu: -1, seeking: 0 };
  const el = document.createElement('div'); el.id = 'carplay'; el.hidden = true;
  document.body.append(el);
  let timer = null, pending = false, car = null;
  const inPanelInput = () => el.contains(document.activeElement) && document.activeElement?.tagName === 'INPUT';
  function titleOf(t) { return en() ? (t.t || t.gu || '') : (t.gu || t.t || ''); }
  function row(t, main, extra = '') {
    const cur = same(T.cur, t);
    return `<div class="cp-row${cur ? ' cur' : ''}"><button class="pic" data-cp="${main}" aria-label="Play"><span>${IC.note}</span>${picOf(t) ? `<img src="${esc(picOf(t)).replace(/"/g, '&quot;')}" alt="" loading="lazy" onerror="this.remove()">` : ''}</button><button class="tx" data-cp="${main}" style="text-align:left"><b>${esc(titleOf(t))}</b><em>${esc(t.by || (t.file ? L('મારું ગીત', 'My song') : 'YouTube'))}${t.len ? ' · ' + fmtLen(t.len) : ''}</em></button>${extra}</div>`;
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
    if (st.state === 'done') return st.results.map((t, i) => row(t, `playres:${i}`, `<button class="cp-sq" data-cp="menu:${i}" aria-label="More">${IC.dots}</button>`)
      + (st.menu === i ? `<div class="cp-menu"><button data-cp="nextres:${i}">${L('પછી વગાડો', 'Play next')}</button><button data-cp="queueres:${i}">${L('કતારમાં ઉમેરો', 'Add to queue')}</button><button data-cp="addres:${i}">${L('લાઈબ્રેરીમાં ઉમેરો', 'Add to library')}</button></div>` : '')).join('');
    return `<div class="cp-chips">${['Praful Dave', 'Hemu Gadhvi', 'Gujarati bhajan'].map(q => `<button data-cp="try:${esc(q)}">${esc(q)}</button>`).join('')}</div>`;
  }
  function render() {
    if (el.hidden) return;
    const cur = T.cur, { t: pos, d: dur } = T.getPos(), pc = dur ? Math.round(pos / dur * 1000) : 0, s = G.life.s;
    const inLib = cur && (s.tube || []).some(q => same(q, cur));
    el.innerHTML = `<div class="cp-box" role="dialog" aria-label="CarPlay">
      <div class="cp-head"><b>CarPlay</b><span>${esc(keyName('KeyU'))} · ${L('બંધ કરવા ફરી દબાવો', 'press again to close')}</span><button class="cp-x" data-cp="close" aria-label="Close">✕</button></div>
      <div class="cp-grid"><div>
        <div class="cp-slot" data-cp-slot>${T.win && cur || cur?.file ? `<span>${L('ગાડીનાં સ્પીકરમાં વાગે છે', 'Playing through the car’s speakers')}</span>` : cur ? '' : `<span>${L('હાલ કંઈ વાગતું નથી', 'Nothing is playing')}</span>`}</div>
        ${cur ? `<div class="cp-now"><h3>${esc(T.liveTitle || titleOf(cur))}</h3><p>${cur.file ? esc(cur.by || L('મારું ગીત', 'My song')) : esc(T.liveAuthor || cur.by || 'YouTube') + ' · YouTube'}</p></div>
        <input type="range" class="cp-seek" min="0" max="1000" step="1" value="${pc}" data-cp-seek aria-label="Seek">
        <div class="cp-times"><span data-cp-cur>${fmtLen(pos) || '0:00'}</span><span data-cp-dur>${fmtLen(dur || cur.len)}</span></div>` : `<p class="cp-note">${L('રેડિયો સ્ટેશન પસંદ કરો અથવા શોધમાંથી ગીત વગાડો.', 'Pick a radio station, or play a song from Search.')}</p>`}
        <div class="cp-ctl">
          <button data-cp="shuffle" class="${T.shuffle ? 'on' : ''}" aria-label="Shuffle">${IC.shuffle}</button>
          <button data-cp="prev" aria-label="Previous">${IC.prev}</button>
          <button class="big" data-cp="toggle" aria-label="Play or pause">${T.isPlaying() ? IC.pause : IC.play}</button>
          <button data-cp="next" aria-label="Next">${IC.next}</button>
          <button data-cp="repeat" class="${T.repeat !== 'off' ? 'on' : ''}" aria-label="Repeat">${IC.repeat}<small>${T.repeat === 'one' ? '1' : T.repeat === 'all' ? L('બધું', 'All') : L('બંધ', 'Off')}</small></button>
        </div>
        ${cur ? `<div class="cp-vol"><span class="cp-vic">${IC.vol}</span><input type="range" min="0" max="1" step=".05" value="${G.set.radio ?? .8}" data-cp-vol aria-label="Volume"><b data-cp-volb>${Math.round((G.set.radio ?? .8) * 100)}</b></div>` : ''}
        <div class="cp-chips">${T.win ? `<button data-cp="winoff">${L('સાદા પ્લેયરમાં', 'Normal player')}</button>` : T.canLink ? `<button data-cp="win">${L('ગાડીનાં સ્પીકરમાં', 'Through the car’s speakers')}</button>` : ''}${cur?.file ? '' : inLib ? `<button disabled>${L('લાઈબ્રેરીમાં છે ✓', 'In library ✓')}</button>` : cur ? `<button data-cp="addcur">${L('લાઈબ્રેરીમાં ઉમેરો', 'Add to library')}</button>` : ''}<button data-cp="stop">${L('બંધ કરો', 'Stop')}</button></div>
        <div class="cp-sec">${L('કતાર', 'Queue')}${T.queue.length ? ' · ' + T.queue.length : ''}</div>
        ${T.queue.length ? T.queue.map((q, i) => row(q, `qplay:${i}`, `<button class="cp-sq" data-cp="qrm:${i}" aria-label="Remove">✕</button>`)).join('') + `<div class="cp-chips"><button data-cp="qclear">${L('કતાર ખાલી કરો', 'Clear queue')}</button></div>` : `<p class="cp-note">${L('કતાર ખાલી છે.', 'Queue is empty.')}</p>`}
      </div><div>
        <div class="cp-sec" style="margin-top:2px">${L('YouTube પર શોધો', 'Search YouTube')}</div>
        <form class="cp-search" onsubmit="return false"><input id="cpq" type="search" autocomplete="off" enterkeyhint="search" placeholder="${L('ગીતો શોધો', 'Search songs')}" value="${esc(st.q).replace(/"/g, '&quot;')}" aria-label="Search"><button type="button" class="cp-go" data-cp="search">${L('શોધો', 'Search')}</button></form>
        ${searchBody()}
        <form class="cp-search" onsubmit="return false"><input id="cplink" type="url" inputmode="url" placeholder="${L('YouTube લિંક ચોંટાડો', 'Paste a YouTube link')}" aria-label="YouTube link"><button type="button" class="cp-go" data-cp="addlink">${L('ઉમેરો', 'Add')}</button></form>
        ${mySongs().length ? `<div class="cp-sec">${L('મારાં ગીતો', 'My songs')}</div>` + mySongs().map((t, i) => row(t, `my:${i}`)).join('') : ''}
        <div class="cp-sec">${L('રમતનાં સ્ટેશન', 'Game stations')}</div>
        ${RADIO_STATIONS.map((q, n) => `<button class="cp-row" data-cp="stn:${n}"><span class="tx"><b>${esc(en() ? q.name : q.nameGu)}</b><em>${esc(q.tagline)}</em></span><span>${G.audio.radio?.index === n && !T.on ? '♪' : '▶'}</span></button>`).join('')}
      </div></div></div>`;
    requestAnimationFrame(() => { const sl = el.querySelector('[data-cp-slot]'); if (sl) { T.claimSlot(sl, 'carplay'); T.syncSlot(); } });
  }
  function addLibrary(t) {
    const s = G.life.s; s.tube ||= [];
    if (s.tube.some(q => same(q, t))) { G.hud.note(X('લાઈબ્રેરીમાં પહેલેથી છે', 'Already in your library'), 'ok'); return; }
    if (s.tube.length >= 60) { G.hud.note(X('લાઈબ્રેરી ભરાઈ છે (૬૦).', 'Library is full (60).'), 'bad'); return; }
    const o = { id: t.id || '', t: t.t || '', by: t.by || 'YouTube' }; if (t.list) o.list = t.list; if (t.pic) o.pic = t.pic; if (t.len) o.len = +t.len || 0;
    s.tube = [...s.tube, o]; G.persist?.(); G.cloud?.own?.(); G.hud.note(X('લાઈબ્રેરીમાં ઉમેર્યું', 'Added to library'), 'ok');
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
    if (k === 'close') return close();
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
    if (k === 'nextres') { const t = st.results?.[+a[0]]; if (t) T.playNext(t); render(); return; }
    if (k === 'queueres') { const t = st.results?.[+a[0]]; if (t) T.enqueue(t); render(); return; }
    if (k === 'addres') { const t = st.results?.[+a[0]]; if (t) addLibrary(t); render(); return; }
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
    if (k === 'qclear') { T.clearQueue(); render(); return; }
    if (k === 'stn') { T.stop(); G.audio.unlock(); G.audio.radio.play(+a[0]); G.buds = 1; render(); return; }
  }
  el.addEventListener('click', e => {
    if (e.target === el) return close();
    const b = e.target.closest('[data-cp]'); if (!b) return;
    const [k, ...a] = b.dataset.cp.split(':'); act(k, a);
  });
  el.addEventListener('input', e => {
    if (e.target.id === 'cpq') st.q = e.target.value;
    if (e.target.dataset.cpVol !== undefined) { G.set.radio = +e.target.value; const bb = el.querySelector('[data-cp-volb]'); if (bb) bb.textContent = Math.round(G.set.radio * 100); G.levels(); G.persist(); }
    if (e.target.dataset.cpSeek !== undefined) st.seeking = 1;
  });
  el.addEventListener('change', e => { if (e.target.dataset.cpSeek !== undefined) { T.seekFrac(+e.target.value / 1000); st.seeking = 0; } });
  el.addEventListener('pointerdown', e => { if (e.target.dataset.cpSeek !== undefined) st.seeking = 1; });
  el.addEventListener('pointerup', e => { if (e.target.dataset.cpSeek !== undefined) st.seeking = 0; });
  el.addEventListener('keydown', e => { if (e.target.id === 'cpq' && e.key === 'Enter') { e.preventDefault(); doSearch(); } });
  el.addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') G.typing = true; });
  el.addEventListener('focusout', e => { if (e.target.tagName === 'INPUT' && !el.contains(e.relatedTarget)) { G.typing = false; if (pending) { pending = false; render(); } } });
  addEventListener('keydown', e => { if (!el.hidden && e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }, true);
  T.listeners.add(() => { if (el.hidden) return; if (inPanelInput()) { pending = true; return; } render(); });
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
    el.hidden = true; T.releaseSlot('carplay'); G.typing = false;
    if (!matchMedia('(pointer:coarse)').matches && G.playing && !G.paused) { const p = document.getElementById('c')?.requestPointerLock?.(); p?.catch?.(() => {}); }
  }
  return { el, open, close, toggle: () => el.hidden ? open() : close(), render, get isOpen() { return !el.hidden; } };
}
