// The Music app inside the phone: Home, Search, Library, Radio and Now playing, all driving the one
// YouTube player in radio.js. The video itself is never inside this markup (moving the iframe would
// restart it); a placeholder here lends its rectangle to the fixed player box.
import './music.css';
import { TUBE, parseLink, picOf, fmtLen } from './radio.js';
import { RADIO_STATIONS } from './audio.js';
import { esc } from './hud.js';
import { X } from './lifeui.js';
import { mySongs, addSongs, dropSong } from './mysongs.js';

const escQ = s => esc(s).replace(/"/g, '&quot;');
const same = (a, b) => a && b && a.id === b.id && (a.list || '') === (b.list || '') && (a.file || '') === (b.file || '');
const norm = t => { const o = { id: t.id || '', t: t.t || '', by: t.by || 'YouTube' }; if (t.list) o.list = t.list; if (t.file) o.file = t.file; if (t.gu) o.gu = t.gu; if (t.pic) o.pic = t.pic; if (t.len) o.len = +t.len || 0; return o; };
const IC = {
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
};
const store = G => { const s = G.life.s; s.music ||= { recent: [], playlists: [] }; s.music.recent ||= []; s.music.playlists ||= []; return s.music; };
const st = phone => phone._mus ||= { tab: 'home', q: '', results: null, state: 'idle', err: '', menu: -1, lmenu: -1, plView: -1, link: '' };

export async function searchYouTube(q) {
  let r;
  try { r = await fetch('/api/yt?q=' + encodeURIComponent(q), { headers: { accept: 'application/json' } }); }
  catch { const e = new Error('offline'); e.code = 'offline'; throw e; }
  const b = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(b.error || 'busy'); e.code = b.error === 'limit' ? 'limit' : b.error === 'off' ? 'off' : 'busy'; throw e; }
  return Array.isArray(b.items) ? b.items : [];
}

function bind(phone) {
  const G = phone.G, S = st(phone);
  if (!phone._musTubeBound) {
    phone._musTubeBound = 1;
    G.tube.listeners.add(T => {
      if (T.cur && phone._musCur !== T.cur) {
        phone._musCur = T.cur;
        const m = store(G), q = norm(T.cur);
        m.recent = [q, ...m.recent.filter(x => !same(x, q))].slice(0, 10);
        G.persist?.();
      }
      if (phone.el?.isConnected && phone.app === 'radio' && document.activeElement?.tagName !== 'INPUT') phone.refresh();
    });
  }
  const root = phone.el; if (!root || root._musBound) return; root._musBound = 1;
  root.addEventListener('keydown', e => {
    if (e.target.id === 'musq' && e.key === 'Enter') { e.preventDefault(); doSearch(phone); }
  });
  root.addEventListener('input', e => {
    if (e.target.id === 'musq') S.q = e.target.value;
    if (e.target.id === 'muslink') S.link = e.target.value;
    if (e.target.dataset?.musSeek !== undefined) S.seeking = 1;
  });
  root.addEventListener('change', e => {
    if (e.target.dataset?.musSeek !== undefined) { G.tube.seekFrac(+e.target.value / 1000); S.seeking = 0; }
  });
  root.addEventListener('pointerdown', e => { if (e.target.dataset?.musSeek !== undefined) S.seeking = 1; });
  root.addEventListener('pointerup', e => { if (e.target.dataset?.musSeek !== undefined) S.seeking = 0; });
}

function afterRender(phone) {
  bind(phone);
  const G = phone.G, S = st(phone);
  requestAnimationFrame(() => {
    if (!phone.el?.isConnected) return;
    const slot = phone.el.querySelector('[data-mus-slot]');
    if (slot) G.tube.claimSlot(slot, 'phone'); else G.tube.releaseSlot('phone');
    G.tube.syncSlot();
  });
  if (!phone._musTimer) phone._musTimer = setInterval(() => {
    if (!phone.el?.isConnected || phone.app !== 'radio') { clearInterval(phone._musTimer); phone._musTimer = null; G.tube.releaseSlot('phone'); return; }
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
function trackRow(phone, t, main, extra = '') {
  const T = phone.G.tube, cur = same(T.cur, t);
  return `<div class="mus-row${cur ? ' cur' : ''}"><button class="mus-main" data-a="mus:${main}">${picHtml(t)}<span class="mus-tx"><b>${titleOf(phone, t)}</b><em>${esc(t.by || (t.file ? phone.b(X('મારું ગીત', 'My song')) : 'YouTube'))}${t.len ? ' · ' + fmtLen(t.len) : ''}</em></span>${cur ? `<span class="mus-eq">${IC.note}</span>` : ''}</button>${extra}</div>`;
}

function foot(phone) {
  const G = phone.G, S = st(phone), T = G.tube, cur = T.cur;
  const tabs = [['home', 'ઘર', 'Home', IC.home], ['search', 'શોધ', 'Search', IC.search], ['library', 'લાઈબ્રેરી', 'Library', IC.lib], ['radio', 'રેડિયો', 'Radio', IC.radio]];
  const mini = cur && S.tab !== 'now' ? `<button class="mus-mini" data-a="mus:tab:now">${picHtml({ ...cur, t: T.liveTitle || cur.t })}
    <span class="mus-tx"><b>${esc(T.liveTitle || (phone.G.hud.lang() === 'en' ? cur.t : cur.gu || cur.t) || 'YouTube')}</b><em>${esc(T.liveAuthor || cur.by || 'YouTube')}</em></span>
    <span class="mus-minibtn" data-a="mus:toggle" role="button" aria-label="Play or pause">${T.isPlaying() ? IC.pause : IC.play}</span></button>` : '';
  return `<div class="mus-foot">${mini}<nav class="mus-tabs" aria-label="Music">${tabs.map(([k, gu, en, i]) => `<button data-a="mus:tab:${k}" class="${S.tab === k ? 'on' : ''}" aria-label="${en}">${i}<span>${phone.b(X(gu, en))}</span></button>`).join('')}</nav></div>`;
}

// how the music reaches the car: YouTube through its own window (laptops), the player's own files everywhere
function speakers(phone) {
  const G = phone.G, T = G.tube, L = mySongs(), b = (gu, en) => phone.b(X(gu, en));
  return `<h4>${b('ગાડીનાં સ્પીકર', 'Car speakers')}</h4>` + (T.win ? `<p class="mut">${b('YouTube ગાડીનાં સ્પીકરમાં વાગે છે ✓', 'YouTube is playing through the car’s speakers ✓')}</p><button class="cta alt" data-a="mus:winoff">${b('પાછું સાદું કરો', 'Back to the normal player')}</button>`
    : T.canLink ? `<p class="mut">${b('ગીત સીધું ગાડીનાં સ્પીકરમાંથી સંભળાશે. એક નાની બારી ખૂલશે; એમાં શરૂ કરો દબાવી આ ટેબ શેર કરવાની હા પાડો.', 'Hear YouTube from the car itself. A small window opens: press Start there and allow sharing that tab.')}</p><button class="cta" data-a="mus:win">${b('YouTube ગાડીનાં સ્પીકરમાં', 'YouTube through the car’s speakers')}</button>`
    : `<p class="mut">${b('આ બ્રાઉઝર YouTube નો અવાજ ગેમને આપતું નથી. નીચે ઉમેરેલાં તમારાં ગીતો અને રેડિયો ગાડીનાં સ્પીકરમાં વાગશે.', 'This browser does not let the game shape YouTube’s sound. Your own songs below, and the radio, do play through the car’s speakers.')}</p>`)
    + `<h4>${b('મારાં ગીતો', 'My songs')}${L.length ? ' · ' + L.length : ''}</h4>` + L.map((t, i) => trackRow(phone, t, `my:${i}`, `<button class="mus-sq" data-a="mus:mydel:${i}" aria-label="Remove">✕</button>`)).join('')
    + `<button class="cta${L.length ? ' alt' : ''}" data-a="mus:myadd">${b('મારી ગીતની ફાઇલ ઉમેરો', 'Add my music files')}</button><p class="fine">${b('ફાઇલ આ ડિવાઇસ પર જ રહે છે.', 'Files stay on this device.')}</p>`;
}
function home(phone) {
  const G = phone.G, m = store(G), T = G.tube;
  const rec = m.recent.slice(0, 6);
  const pls = m.playlists;
  return `<h4>${phone.b(X('ગુજરાતી સંગ્રહ · YouTube', 'Gujarati collections · YouTube'))}</h4>
  <div class="mus-cards">${TUBE.map((t, i) => `<button class="mus-card" data-a="mus:col:${i}"><span class="mus-cardpic">${picHtml(t)}</span><b>${titleOf(phone, t)}</b><em>${esc(t.by || 'YouTube')}</em></button>`).join('')}</div>
  ${rec.length ? `<h4>${phone.b(X('આગળ સાંભળો', 'Continue listening'))}</h4>` + rec.map((t, i) => trackRow(phone, t, `rec:${i}`)).join('') : ''}
  ${speakers(phone)}
  <h4>${phone.b(X('તમારી પ્લેલિસ્ટ', 'Your playlists'))}</h4>
  ${pls.length ? pls.map((p, i) => `<div class="mus-row"><button class="mus-main" data-a="mus:plopen:${i}"><span class="mus-picwrap"><i>${IC.note}</i></span><span class="mus-tx"><b>${esc(p.name)}</b><em>${p.items.length} ${phone.b(X('ગીતો', 'songs'))}</em></span></button><button class="mus-sq" data-a="mus:plplay:${i}" aria-label="Play">${IC.play}</button></div>`).join('') : `<p class="mut">${phone.b(X('હજી કોઈ પ્લેલિસ્ટ નથી. લાઈબ્રેરીમાં બનાવો.', 'No playlists yet. Make one in Library.'))}</p>`}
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
    const menu = S.menu === i ? `<div class="mus-menu"><button data-a="mus:nextres:${i}">${phone.b(X('પછી વગાડો', 'Play next'))}</button><button data-a="mus:queueres:${i}">${phone.b(X('કતારમાં ઉમેરો', 'Add to queue'))}</button><button data-a="mus:addres:${i}">${phone.b(X('લાઈબ્રેરીમાં ઉમેરો', 'Add to library'))}</button></div>` : '';
    return trackRow(phone, t, `playres:${i}`, `<button class="mus-sq" data-a="mus:menu:${i}" aria-label="More">${IC.dots}</button>`) + menu;
  }).join('');
  else body = `<p class="mut">${phone.b(X('ગીતનું નામ કે ગાયક લખો, પછી શોધો દબાવો અથવા Enter દબાવો.', 'Type a song or singer, then tap Search or press Enter.'))}</p>
    <div class="chips">${['Praful Dave', 'Hemu Gadhvi', 'Gujarati bhajan', 'Old Gujarati film songs'].map(q => `<button data-a="mus:try:${escQ(q)}">${esc(q)}</button>`).join('')}</div>`;
  return `<form class="mus-search" onsubmit="return false"><span class="mus-sic">${IC.search}</span><input id="musq" type="search" autocomplete="off" autocapitalize="off" enterkeyhint="search" placeholder="${escQ(phone.b(X('ગીતો શોધો', 'Search songs')))}" value="${escQ(S.q)}" aria-label="Search"><button type="button" class="mus-go" data-a="mus:search">${phone.b(X('શોધો', 'Search'))}</button></form>
  ${body}
  <h4>${phone.b(X('લિંકથી ઉમેરો', 'Add from a link'))}</h4>
  <form class="add" onsubmit="return false"><input type="url" inputmode="url" id="muslink" placeholder="youtube.com/watch?v=…" value="${escQ(S.link || '')}" aria-label="YouTube link"><button type="button" class="cta" data-a="mus:addlink">${phone.b(X('ઉમેરો', 'Add'))}</button></form>
  <p class="fine">YouTube</p>`;
}

function library(phone) {
  const G = phone.G, s = G.life.s, m = store(G), S = st(phone);
  const saved = s.tube || [];
  let head = `<h4>${phone.b(X('સાચવેલાં ગીતો', 'Saved songs'))} · ${saved.length}/60</h4>`;
  if (S.plView >= 0 && m.playlists[S.plView]) {
    const p = m.playlists[S.plView];
    return `<button class="mus-back" data-a="mus:plclose">${phone.b(X('‹ લાઈબ્રેરી', '‹ Library'))}</button>
    <h4>${esc(p.name)} · ${p.items.length}</h4>
    ${p.items.length ? p.items.map((t, i) => trackRow(phone, t, `plitem:${S.plView}:${i}`, `<button class="mus-sq" data-a="mus:plrm:${S.plView}:${i}" aria-label="Remove">✕</button>`)).join('') + `<button class="cta" data-a="mus:plplay:${S.plView}">${phone.b(X('આખી પ્લેલિસ્ટ વગાડો', 'Play the whole playlist'))}</button>` : `<p class="mut">${phone.b(X('આ પ્લેલિસ્ટ ખાલી છે. શોધમાંથી ગીત સાચવો, પછી અહીં ઉમેરો.', 'This playlist is empty. Save songs from Search, then add them here.'))}</p>`}`;
  }
  const rows = saved.length ? saved.map((t, i) => trackRow(phone, t, `lib:${i}`, `<button class="mus-sq" data-a="mus:lmenu:${i}" aria-label="More" aria-expanded="${S.lmenu === i}">${IC.dots}</button>`)
    + (S.lmenu === i ? `<div class="mus-menu"><button data-a="mus:up:${i}" ${i ? '' : 'disabled'} aria-label="Move up">↑ ${phone.b(X('ઉપર', 'Up'))}</button><button data-a="mus:down:${i}" ${i < saved.length - 1 ? '' : 'disabled'} aria-label="Move down">↓ ${phone.b(X('નીચે', 'Down'))}</button><button data-a="mus:pladd:${i}">${phone.b(X('પ્લેલિસ્ટમાં', 'To playlist'))}</button><button data-a="mus:del:${i}">${phone.b(X('કાઢો', 'Remove'))}</button></div>` : '')).join('')
    : `<p class="mut">${phone.b(X('હજી કોઈ ગીત સાચવ્યું નથી. શોધમાંથી “લાઈબ્રેરીમાં ઉમેરો” દબાવો.', 'Nothing saved yet. Use “Add to library” in Search.'))}</p>`;
  const pls = m.playlists.map((p, i) => `<div class="mus-row"><button class="mus-main" data-a="mus:plopen:${i}"><span class="mus-picwrap"><i>${IC.note}</i></span><span class="mus-tx"><b>${esc(p.name)}</b><em>${p.items.length} ${phone.b(X('ગીતો', 'songs'))}</em></span></button><button class="mus-sq" data-a="mus:pldel:${i}" aria-label="Delete playlist">✕</button></div>`).join('');
  return head + rows + `<h4>${phone.b(X('પ્લેલિસ્ટ', 'Playlists'))}</h4>
  ${pls || `<p class="mut">${phone.b(X('હજી કોઈ પ્લેલિસ્ટ નથી.', 'No playlists yet.'))}</p>`}
  <form class="add" onsubmit="return false"><input id="muspl" type="text" maxlength="30" placeholder="${escQ(phone.b(X('નવી પ્લેલિસ્ટનું નામ', 'New playlist name')))}" aria-label="Playlist name"><button type="button" class="cta" data-a="mus:newpl">${phone.b(X('બનાવો', 'Create'))}</button></form>
  <p class="fine">${phone.b(X('ગીત પાસેનાં ત્રણ ટપકાંથી ક્રમ બદલો કે પહેલી પ્લેલિસ્ટમાં ઉમેરો.', 'Use the three dots to reorder a song or add it to your first playlist.'))}</p>`;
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
  const G = phone.G, T = G.tube, cur = T.cur, s = G.life.s;
  if (!cur) return `<div class="mus-slot" data-mus-slot><span>${phone.b(X('હાલ કંઈ વાગતું નથી', 'Nothing is playing'))}</span></div><p class="mut">${phone.b(X('ઘર, શોધ કે લાઈબ્રેરીમાંથી ગીત પસંદ કરો.', 'Pick a song from Home, Search or Library.'))}</p>`;
  const { t, d } = T.getPos(), pc = d ? Math.min(1000, Math.round(t / d * 1000)) : 0, inLib = (s.tube || []).some(q => same(q, cur));
  const title = T.liveTitle || (G.hud.lang() === 'en' ? cur.t : cur.gu || cur.t) || 'YouTube';
  return `<div class="mus-np"><div class="mus-slot" data-mus-slot>${T.win || cur.file ? `<span>${phone.b(cur.file ? X('ગાડીનાં સ્પીકરમાં વાગે છે', 'Playing through the car’s speakers') : X('મ્યુઝિકની બારીમાં વાગે છે', 'Playing in the music window'))}</span>` : ''}</div><div>
  <div class="mus-nowt"><h3>${esc(title)}</h3><p>${cur.file ? esc(cur.by || phone.b(X('મારું ગીત', 'My song'))) : esc(T.liveAuthor || cur.by || 'YouTube') + ' · YouTube'}</p></div>
  <input type="range" class="mus-seek" min="0" max="1000" step="1" value="${pc}" data-mus-seek aria-label="Seek">
  <div class="mus-times"><span data-mus-cur>${fmtLen(t) || '0:00'}</span><span data-mus-dur>${fmtLen(d || cur.len)}</span></div>
  <div class="mus-ctl">
    <button data-a="mus:shuffle" class="${T.shuffle ? 'on' : ''}" aria-label="Shuffle">${IC.shuffle}</button>
    <button data-a="mus:prev" aria-label="Previous">${IC.prev}</button>
    <button class="big" data-a="mus:toggle" aria-label="Play or pause">${T.isPlaying() ? IC.pause : IC.play}</button>
    <button data-a="mus:next" aria-label="Next">${IC.next}</button>
    <button data-a="mus:repeat" class="${T.repeat !== 'off' ? 'on' : ''}" aria-label="Repeat">${IC.repeat}<small>${T.repeat === 'one' ? '1' : T.repeat === 'all' ? phone.b(X('બધું', 'All')) : phone.b(X('બંધ', 'Off'))}</small></button>
  </div></div></div>
  <label class="mus-vol"><span class="mus-vic">${IC.vol}</span><input type="range" min="0" max="1" step=".05" value="${G.set.radio ?? .8}" data-v="radio"><b>${Math.round((G.set.radio ?? .8) * 100)}</b></label>
  <div class="chips">${cur.file ? '' : inLib ? `<button disabled>${phone.b(X('લાઈબ્રેરીમાં છે ✓', 'In library ✓'))}</button>` : `<button data-a="mus:addcur">${phone.b(X('લાઈબ્રેરીમાં ઉમેરો', 'Add to library'))}</button>`}<button data-a="mus:stop">${phone.b(X('બંધ કરો', 'Stop'))}</button></div>
  <h4>${phone.b(X('કતાર', 'Queue'))}${T.queue.length ? ' · ' + T.queue.length : ''}</h4>
  ${T.queue.length ? T.queue.map((q, i) => trackRow(phone, q, `qplay:${i}`, `<button class="mus-sq" data-a="mus:qrm:${i}" aria-label="Remove from queue">✕</button>`)).join('') + `<button class="cta alt" data-a="mus:qclear">${phone.b(X('કતાર ખાલી કરો', 'Clear queue'))}</button>` : `<p class="mut">${phone.b(X('કતાર ખાલી છે. શોધમાંથી “પછી વગાડો” દબાવો.', 'Queue is empty. Use “Play next” in Search.'))}</p>`}`;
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
  const s = G.life.s; s.tube ||= [];
  if (s.tube.some(q => same(q, t))) { G.hud.note(X('લાઈબ્રેરીમાં પહેલેથી છે', 'Already in your library'), 'ok'); return false; }
  if (s.tube.length >= 60) { G.hud.note(X('લાઈબ્રેરી ભરાઈ છે (૬૦). પહેલાં એક ગીત કાઢો.', 'Library is full (60). Remove a song first.'), 'bad'); return false; }
  // a new list every time: cloud.js compares with the list it kept, so changing that one in place is never noticed
  s.tube = [...s.tube, norm(t)]; G.persist?.(); G.cloud?.own?.(); return true;
}
async function doSearch(phone) {
  const G = phone.G, S = st(phone);
  const inp = phone.el?.querySelector('#musq');
  const q = (inp?.value ?? S.q).replace(/\s+/g, ' ').trim().slice(0, 80);
  S.q = q;
  if (q.length < 2) { S.state = 'short'; rerender(phone); return; }
  S.state = 'load'; S.menu = -1; rerender(phone);
  try { S.results = await searchYouTube(q); S.state = 'done'; }
  catch (e) { S.state = 'err'; S.err = e.code || 'busy'; S.results = null; }
  if (phone.el?.isConnected && phone.app === 'radio') rerender(phone);
}
function playTrack(phone, t, list, i) { const G = phone.G; G.audio.unlock(); G.tube.play(t, list ? { context: list, index: i } : {}); }

export function musicDo(phone, a) {
  const G = phone.G, S = st(phone), T = G.tube, m = store(G), s = G.life.s;
  const k = a[0];
  if (k === 'tab') { S.tab = a[1]; if (a[1] !== 'library') S.plView = -1; rerender(phone); const sc = phone.el?.querySelector('.scr'); if (sc) sc.scrollTop = 0; return 1; } // a new tab starts at its top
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
  if (k === 'mydel') { const t = mySongs()[+a[1]]; if (t) { if (same(T.cur, t)) T.stop(); m.recent = m.recent.filter(q => !same(q, t)); dropSong(t.file); } rerender(phone); return 1; }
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
  if (k === 'qclear') { T.clearQueue(); rerender(phone); return 1; }
  if (k === 'up' || k === 'down') {
    const i = +a[1], j = k === 'up' ? i - 1 : i + 1, arr = s.tube || [];
    if (arr[i] && arr[j]) { const next = [...arr]; [next[i], next[j]] = [arr[j], arr[i]]; s.tube = next; S.lmenu = j; G.persist?.(); G.cloud?.own?.(); }
    rerender(phone); return 1;
  }
  if (k === 'del') { const q = (s.tube || [])[+a[1]]; s.tube = (s.tube || []).filter((_, i) => i !== +a[1]); S.lmenu = -1; if (q && same(T.cur, q)) T.stop(); G.persist?.(); G.cloud?.own?.(); rerender(phone); return 1; }
  if (k === 'pladd') {
    const t = (s.tube || [])[+a[1]];
    if (!m.playlists.length) G.hud.note(X('પહેલાં પ્લેલિસ્ટ બનાવો', 'Make a playlist first'), 'warn');
    else if (t) { const p = m.playlists[0]; if (!p.items.some(q => same(q, t))) p.items.push(norm(t)); G.persist?.(); G.hud.note(X(`“${p.name}” માં ઉમેર્યું`, `Added to “${p.name}”`), 'ok'); }
    rerender(phone); return 1;
  }
  if (k === 'newpl') {
    const inp = phone.el?.querySelector('#muspl'), name = (inp?.value || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (!name) { G.hud.note(X('પ્લેલિસ્ટનું નામ લખો', 'Name the playlist'), 'warn'); return 1; }
    m.playlists.push({ name, items: [] }); G.persist?.(); rerender(phone); return 1;
  }
  if (k === 'plopen') { S.tab = 'library'; S.plView = +a[1]; rerender(phone); return 1; }
  if (k === 'plclose') { S.plView = -1; rerender(phone); return 1; }
  if (k === 'plplay') { const p = m.playlists[+a[1]]; if (p?.items?.length) { G.audio.unlock(); G.tube.playList(p.items, 0); } else G.hud.note(X('પ્લેલિસ્ટ ખાલી છે', 'Playlist is empty'), 'warn'); return 1; }
  if (k === 'plitem') { const p = m.playlists[+a[1]], t = p?.items[+a[2]]; if (t) playTrack(phone, t, p.items, +a[2]); return 1; }
  if (k === 'plrm') { const p = m.playlists[+a[1]]; if (p) { p.items.splice(+a[2], 1); G.persist?.(); } rerender(phone); return 1; }
  if (k === 'pldel') { m.playlists.splice(+a[1], 1); if (S.plView >= m.playlists.length) S.plView = -1; G.persist?.(); rerender(phone); return 1; }
  return 1;
}
export { IC as MUS_ICONS, picOf, fmtLen };
