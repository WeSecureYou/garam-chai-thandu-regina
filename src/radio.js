// Plays YouTube links through YouTube's own embedded player. One player lives for the whole session in a
// fixed box on <body>; the box is never moved in the DOM (that would reload it), it only slides over a
// placeholder in the Music app or the CarPlay panel. With no placeholder open nothing is on screen.
import { FilePlayer } from './mysongs.js';
export const TUBE = [
  { id: 'LqN5TsZSPiU', t: 'Praful Dave jukebox', by: 'Tips Gujarati', gu: 'પ્રફુલ દવેનાં ગીતો' },
  { id: 'fiEVu20getY', t: 'Praful Dave bhajans', by: 'T-Series Gujarati', gu: 'પ્રફુલ દવેનાં ભજન' },
  { id: 'h4vCSiN_FDw', t: 'Golden era film songs', by: 'Old Gujarati Songs', gu: 'સોનેરી યુગનાં ફિલ્મી ગીતો' },
  { id: 'qWxXYcfua7w', t: 'Hemu Gadhvi jukebox', by: 'Old Gujarati Songs', gu: 'હેમુ ગઢવીનાં લોકગીતો' },
  { id: 'qlhUwwrN5qY', t: 'Golden era love songs', by: 'Old Gujarati Songs', gu: 'જૂનાં પ્રેમગીતો' }];
export function parseLink(s) { s = String(s).trim(); const l = s.match(/[?&]list=([\w-]{10,60})/)?.[1], v = s.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live)\/)([\w-]{11})(?![\w-])/)?.[1] || s.match(/^([\w-]{11})$/)?.[1]; if (/^https?:/i.test(s) && !/^https?:\/\/([\w-]+\.)*(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(s)) return null; return v || l ? { id: v || '', list: l || '' } : null; }
export const picOf = t => t?.pic || (t?.id ? `https://i.ytimg.com/vi/${t.id}/mqdefault.jpg` : '');
export const fmtLen = s => { s = Math.round(+s || 0); if (!s) return ''; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' : '') + (h ? String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
let api; const ready = () => api ||= new Promise((ok, no) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; no(new Error('offline')); }; document.head.append(s); });
const same = (a, b) => a && b && a.id === b.id && (a.list || '') === (b.list || '') && (a.file || '') === (b.file || '');
export class Tube {
  constructor(G) {
    this.G = G; this.cur = null; this.p = null; this.state = -1;
    this.queue = []; this.context = []; this.ctxIdx = -1; this.history = [];
    this.shuffle = false; this.repeat = 'off'; this.bad = 0; this.errRun = 0;
    this.liveTitle = ''; this.liveAuthor = ''; this.lastToast = '';
    this.listeners = new Set(); this.slots = new Map(); this.stack = [];
    this.host();
    // The music window: a small window of ours holds the YouTube player and hands its sound to the game, which plays it
    // through the car's speakers. Only browsers that can share a tab's sound have it, and only when the player asks.
    window.gctMusic = { link: (s, p) => this.link(s, p), unlink: () => this.unlink(), state: e => this.win && this.p === this.win.p && this.onState(e), error: e => this.win && this.p === this.win.p && this.onErr(e) };
    addEventListener('resize', () => this.syncSlot());
    addEventListener('scroll', () => this.syncSlot(), true);
    addEventListener('visualViewport', () => this.syncSlot());
  }
  get on() { return !!this.cur; }
  get canLink() { return !matchMedia('(pointer: coarse)').matches && !!navigator.mediaDevices?.getDisplayMedia && /Chrom(e|ium)\//.test(navigator.userAgent); }
  openWindow() { this.G.audio.unlock(); const w = this.pop && !this.pop.closed ? this.pop : window.open('./player.html', 'gct-music', 'popup,width=480,height=430'); if (!w) return this.G.hud.note({ gu: 'બ્રાઉઝરે બારી રોકી. આ સાઇટ માટે પોપ-અપ ચાલુ કર.', en: 'The browser blocked the window. Allow pop-ups for this site.' }, 'bad'); this.pop = w; try { w.focus(); } catch { /* it is there */ } }
  closeWindow() { const w = this.pop; this.unlink(); this.pop = null; try { w?.close(); } catch { /* already closed */ } }
  // where the song is now, to carry on from there in the other player
  spot() { const c = this.cur; if (!c || c.file) return null; let i = 0; try { i = c.list ? this.p?.getPlaylistIndex?.() || 0 : 0; } catch { /* gone */ } return { ...c, start: this.getPos().t, index: i }; }
  link(stream, p) {
    const src = this.G.audio.musicIn(c => c.createMediaStreamSource(stream)); if (!src) return; const at = this.spot(); this.win?.src.disconnect(); this.win = { p, src, stream }; try { this.yt?.stopVideo(); } catch { /* not made yet */ }
    try { p.setVolume(100); p.unMute(); } catch { /* not ready */ }
    if (!this.cur?.file) { this.p = p; if (at) this.loadTrack(at); } this.syncSlot(); this.notify(); this.G.hud.note({ gu: 'YouTube હવે ગાડીનાં સ્પીકરમાં', en: 'YouTube now plays through the car’s speakers' }, 'ok');
  }
  unlink() { const w = this.win; if (!w) return; const at = this.p === w.p ? this.spot() : null; this.win = null; w.src.disconnect(); w.stream.getTracks().forEach(t => t.stop()); if (this.p === w.p) this.p = this.yt || null; if (at) this.ensurePlayer(at).then(() => { if (this.cur) this.loadTrack(at); }, () => {}); this.syncSlot(); this.notify(); }
  // a song file that is no longer on this device
  lost() { this.G.hud.note({ gu: 'આ ગીતની ફાઇલ આ ડિવાઇસ પર નથી', en: 'This song’s file is not on this device' }, 'bad'); if (++this.errRun > 8 || this.context.length < 2 || !this.advance(true)) this.stop(); }
  host() {
    if (this.el?.isConnected) return this.el;
    const d = document.createElement('div'); d.id = 'tube'; d.innerHTML = '<div class="tv"><div></div></div>';
    document.body.append(d); return this.el = d;
  }
  // the box slides over el (a placeholder in the phone Music app or the CarPlay panel); owners stack, last claimed wins
  claimSlot(el, owner = 'x') { if (!el) return; this.host(); this.slots.set(owner, el); this.stack = this.stack.filter(o => o !== owner).concat(owner); this.syncSlot(); }
  releaseSlot(owner) { this.slots.delete(owner); this.stack = this.stack.filter(o => o !== owner); this.syncSlot(); }
  syncSlot() {
    const d = this.el; if (!d?.isConnected) return;
    let el = null; if (this.win || this.cur?.file) { d.classList.remove('on'); d.style.left = '-10000px'; return; }
    for (let i = this.stack.length - 1; i >= 0 && !el; i--) { const q = this.slots.get(this.stack[i]); if (q?.isConnected && q.getBoundingClientRect().width > 2) el = q; }
    if (!el) { d.classList.remove('on'); d.style.left = '-10000px'; d.style.top = '-10000px'; d.style.width = '320px'; d.style.height = '180px'; return; }
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) { d.classList.remove('on'); return; }
    d.classList.add('on'); d.style.left = r.left + 'px'; d.style.top = r.top + 'px'; d.style.width = r.width + 'px'; d.style.height = r.height + 'px';
    // the box floats above the page, so cut it where the screen it belongs to would hide its placeholder
    let t = r.top, b = r.bottom;
    for (let q = el.parentElement; q && q !== document.body; q = q.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(q).overflowY)) { const c = q.getBoundingClientRect(); t = Math.max(t, c.top); b = Math.min(b, c.bottom); }
    const ph = el.closest('.ph'); if (ph) { for (const q of ph.querySelectorAll('.stat, .brandbar')) t = Math.max(t, q.getBoundingClientRect().bottom); const f = ph.querySelector('.mus-foot > *'); if (f) b = Math.min(b, f.getBoundingClientRect().top - 4); }
    const rad = getComputedStyle(el).borderTopLeftRadius;
    d.style.clipPath = `inset(${Math.max(0, t - r.top)}px 0 ${Math.max(0, r.bottom - b)}px 0 round ${rad})`;
  }
  notify() { for (const f of this.listeners) { try { f(this); } catch { /* a screen of ours */ } } }
  async ensurePlayer(first) {
    if (first?.file) { try { this.yt?.stopVideo(); this.win?.p.stopVideo(); } catch { /* not ready */ } return this.p = this.fp ||= new FilePlayer(this); }
    if (this.fp && this.p === this.fp) { this.p = null; this.fp.stopVideo(); }
    if (this.win) return this.p = this.win.p;
    await ready(); if (this.yt?.playVideo) return this.p = this.yt;
    this._pReady ||= new Promise(ok => {
      this.p = this.yt = new YT.Player(this.el.querySelector('.tv>div'), {
        width: '100%', height: '100%', ...(first?.id && !first?.list ? { videoId: first.id } : first?.list && first?.id ? { videoId: first.id } : {}),
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1, ...(first?.list ? { listType: 'playlist', list: first.list } : {}) },
        events: {
          onReady: e => { this.vol(); if (this.cur && this.p === this.yt) e.target.playVideo(); ok(this.yt); },
          onStateChange: e => this.p === this.yt && this.onState(e), onError: e => this.p === this.yt && this.onErr(e),
        } });
    });
    return this._pReady;
  }
  loadTrack(o) {
    const p = this.p; if (!p) return;
    if (o.file) p.loadVideoById({ file: o.file, startSeconds: o.start || 0 });
    else if (o.list) p.loadPlaylist?.({ listType: 'playlist', list: o.list, index: o.index || 0, startSeconds: o.start || 0, ...(o.id ? { suggestedFirstVideoId: o.id } : {}) });
    else p.loadVideoById?.({ videoId: o.id, startSeconds: o.start || 0 });
    this.vol();
  }
  async play(o, opts = {}) {
    if (!o || (!o.id && !o.list && !o.file)) return; this.jam?.touch();
    const G = this.G;
    if (opts.context) { this.context = [...opts.context]; const i = opts.index ?? this.context.findIndex(q => same(q, o)); this.ctxIdx = i >= 0 ? i : 0; }
    else if (!opts.keepContext) { this.context = [o]; this.ctxIdx = 0; }
    else if (opts.index != null) this.ctxIdx = opts.index;
    else { const i = this.context.findIndex(q => same(q, o)); if (i >= 0) this.ctxIdx = i; }
    if (opts.fromQueue) { /* the context index stays where it was: after the queue, play carries on from there */ }
    if (this.cur && this.cur !== o && !opts.noHist) this.history.push(this.cur);
    this.history = this.history.slice(-50);
    this.cur = o; this.liveTitle = ''; this.liveAuthor = ''; this.lastToast = ''; this.bad = 0;
    G.audio.radio?.off(); G.audio.duck(true); this.notify();
    try { await this.ensurePlayer(o); } catch { if (this.cur === o) { this.stop(); G.hud.note({ gu: 'YouTube ખૂલતું નથી. ઇન્ટરનેટ જોઈ લે.', en: 'YouTube did not load. Check your connection.' }, 'bad'); } return; }
    if (this.cur !== o) return;
    // the player was just made with this very track in the first-play case; loading again is harmless there
    this.loadTrack(o); if (!o.file) this.p?.playVideo?.(); this.syncSlot();
  }
  playList(list, i = 0, opts = {}) {
    if (!list?.length) return;
    let idx = i;
    if (opts.shuffle) { this.shuffle = true; if (opts.randomStart && list.length > 1) idx = Math.floor(Math.random() * list.length); }
    const t = list[idx]; if (t) return this.play(t, { ...opts, context: list, index: idx });
  }
  enqueue(t, front = false) { if (!t || same(t, this.cur)) return; front ? this.queue.unshift(t) : this.queue.push(t); this.notify(); }
  enqueueList(list, front = false) {
    const items = (list || []).filter(t => t && (t.id || t.list || t.file));
    if (!items.length) return 0;
    this.queue = front ? [...items, ...this.queue] : [...this.queue, ...items];
    this.notify(); return items.length;
  }
  playNext(t) { this.enqueue(t, true); }
  removeQueue(i) { this.queue.splice(i, 1); this.notify(); }
  clearQueue() { this.queue = []; this.notify(); }
  onState(e) {
    this.state = e.data; this.vol();
    if (e.data === 1) {
      this.errRun = 0;
      let d = {}; try { d = this.p?.getVideoData?.() || {}; } catch { /* player gone */ }
      const title = d.title || '';
      if (title && this.cur) {
        this.liveTitle = title; this.liveAuthor = d.author || this.cur.by || '';
        if (!this.cur.list && (this.cur.t !== title || d.author && this.cur.by !== d.author)) this.rename(title, d.author || this.cur.by);
        if (title !== this.lastToast) { this.lastToast = title; this.G.hud.nowPlaying?.({ t: title, by: this.liveAuthor, pic: this.cur.pic }); }
      }
      this.notify();
    } else if (e.data === 2 || e.data === 3) this.notify();
    else if (e.data === 0) this.ended();
  }
  // a pasted link learns its real name; saved lists are replaced in new arrays so cloud.js notices
  rename(t, by) {
    const old = this.cur, s = this.G.life.s, to = { ...old, t, by };
    this.cur = to; this.context = this.context.map(q => q === old || same(q, old) ? to : q);
    let dirty = false;
    if (s.tube?.some(q => same(q, old))) { s.tube = s.tube.map(q => same(q, old) ? { ...q, t, by } : q); dirty = true; }
    if (s.music?.recent?.some(q => same(q, old))) { s.music = { ...s.music, recent: s.music.recent.map(q => same(q, old) ? { ...q, t, by } : q) }; dirty = true; }
    if (s.music?.playlists?.some(p => p?.items?.some(q => same(q, old)))) {
      s.music = { ...s.music, playlists: s.music.playlists.map(p => p?.items?.some(q => same(q, old)) ? { ...p, items: p.items.map(q => same(q, old) ? { ...q, t, by } : q) } : p) };
      dirty = true;
    }
    if (dirty) { this.G.persist?.(); this.G.cloud?.own?.(); }
  }
  // in a friend's car the music follows whoever is playing it
  get jam() { return this.G.multi?.jam; }
  onErr(e) {
    if (this.jam?.following) return this.G.hud.note({ gu: 'આ ગીત તારા ડિવાઇસ પર નથી વાગતું', en: 'This song cannot play on your device' }, 'bad');
    // one song in a playlist that may not be played outside YouTube is skipped, not the end of the list
    if (this.cur?.list && this.p?.getPlaylist?.()?.length > 1 && (this.bad = (this.bad || 0) + 1) < 12) { this.p.nextVideo(); return; }
    if (++this.errRun > 8 || !this.advance(true)) { this.G.hud.note({ gu: 'આ વીડિયો બીજી સાઇટ પર ચલાવવાની મનાઈ છે', en: 'The owner does not allow this video outside YouTube' }, 'bad'); this.stop(); }
  }
  ended() {
    if (!this.cur || this.jam?.following) return;
    if (this.repeat === 'one' && !this.cur.list) { this.p?.seekTo?.(0, true); this.p?.playVideo?.(); return; }
    if (this.cur.list) {
      if (this.queue.length) return this.advance(true);
      if (this.repeat === 'all') { try { this.p.playVideoAt?.(0); } catch { this.p?.playVideo?.(); } return; }
      return this.stop();
    }
    this.advance(true);
  }
  jump(t, index) { return this.play(t, { keepContext: true, index }); }
  advance(auto = false) {
    if (!this.cur) return false;
    if (this.queue.length) { const t = this.queue.shift(); this.jump(t); return true; }
    const L = this.context; if (!L.length) return false;
    if (L.length === 1) {
      if (this.repeat === 'all' || !auto) { if (this.cur.list) { try { this.p.playVideoAt?.(0); return true; } catch { /* fall through */ } } const j = this.ctxIdx >= 0 ? L[this.ctxIdx] : this.cur; this.jump(j, this.ctxIdx >= 0 ? this.ctxIdx : 0); return true; }
      this.stop(); return false;
    }
    if (this.shuffle) { let j = this.ctxIdx; for (let k = 0; k < 12 && j === this.ctxIdx; k++) j = Math.floor(Math.random() * L.length); this.jump(L[j], j); return true; }
    let i = this.ctxIdx + 1;
    if (i >= L.length) { if (auto && this.repeat !== 'all') { this.stop(); return false; } i = 0; }
    this.jump(L[i], i); return true;
  }
  next() {
    if (!this.cur) return; this.jam?.touch();
    if (this.queue.length) return this.advance(false);
    if (this.cur.list && this.p?.nextVideo) { this.p.nextVideo(); return; }
    this.advance(false);
  }
  prev() {
    if (!this.cur) return; this.jam?.touch();
    if (this.getPos().t > 3) { this.seek(0); return; }
    if (this.history.length) { const t = this.history.pop(); const i = this.context.findIndex(q => same(q, t)); this.play(t, { keepContext: true, index: i >= 0 ? i : undefined, noHist: true }); return; }
    if (this.cur.list && this.p?.previousVideo) { this.p.previousVideo(); return; }
    let i = this.ctxIdx - 1;
    if (i < 0 && this.repeat === 'all' && this.context.length) i = this.context.length - 1;
    if (i >= 0 && this.context[i]) return this.jump(this.context[i], i);
    this.seek(0);
  }
  // left/right of the old box, kept for callers that still use skip()
  skip(n) { return n > 0 ? this.next() : this.prev(); }
  toggle() { if (!this.cur || !this.p) return; this.jam?.touch(); let s = -1; try { s = this.p.getPlayerState?.(); } catch { /* gone */ } s === 1 ? this.p.pauseVideo?.() : this.p.playVideo?.(); }
  isPlaying() { try { return this.p?.getPlayerState?.() === 1; } catch { return false; } }
  getPos() { let t = 0, d = this.cur?.len || 0; try { t = this.p?.getCurrentTime?.() || 0; d = this.p?.getDuration?.() || d; } catch { /* not ready */ } return { t: Math.max(0, +t || 0), d: Math.max(0, +d || 0) }; }
  seek(sec) { this.jam?.touch(); try { this.p?.seekTo?.(Math.max(0, +sec || 0), true); } catch { /* not ready */ } }
  seekFrac(f) { const d = this.getPos().d; if (d) this.seek(f * d); }
  setShuffle(on) { this.shuffle = on !== undefined ? !!on : !this.shuffle; this.notify(); }
  cycleRepeat() { this.repeat = this.repeat === 'off' ? 'all' : this.repeat === 'all' ? 'one' : 'off'; this.notify(); return this.repeat; }
  keyControl(k) { if (k === 'KeyJ') this.prev(); else if (k === 'KeyK') this.toggle(); else if (k === 'KeyL') this.next(); }
  async toggleCarPlay() {
    try {
      this._cp ||= (await import('./carplay.js')).createCarPlayPanel(this.G);
      this._cp.toggle();
    } catch (e) { console.warn('carplay', e?.message); }
  }
  list() { return [...TUBE, ...this.G.life.s.tube]; }
  level() { if (this.G.audio.priority) return 0; const S = this.G.set; return Math.round(100 * (S.radio ?? .8) * S.vol * (this.low ? .15 : 1)); }
  hold(on) { if (on !== !!this.low) { this.low = on; this.vol(); } }
  // iPhones ignore the volume of a web player, but silence works there too
  vol() { const p = this.p, v = this.level(); if (p && p !== this.yt) { try { if (p.setVolume && p.getVolume() !== 100) p.setVolume(100); if (p.isMuted?.()) p.unMute(); } catch { /* not ready */ } return; } if (!p?.setVolume) return; // the sound engine sets the loudness of the other two
    try { p.setVolume(v); v < 1 ? p.mute() : p.unMute(); } catch { /* not ready */ } }
  stop() {
    if (this.cur) this.jam?.touch();
    try { this.p?.stopVideo?.(); } catch { /* already gone */ }
    this.state = -1; this.cur = null; this.context = []; this.ctxIdx = -1; this.queue = []; this.history = []; this.liveTitle = ''; this.liveAuthor = ''; this.lastToast = '';
    this.G.audio.duck(false); this.notify();
  }
}
