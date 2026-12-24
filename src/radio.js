// Plays YouTube links through YouTube's own embedded player, which stays visible while it plays.
export const TUBE = [
  { id: 'LqN5TsZSPiU', t: 'Praful Dave jukebox', by: 'Tips Gujarati', gu: 'પ્રફુલ દવેનાં ગીતો' },
  { id: 'fiEVu20getY', t: 'Praful Dave bhajans', by: 'T-Series Gujarati', gu: 'પ્રફુલ દવેનાં ભજન' },
  { id: 'h4vCSiN_FDw', t: 'Golden era film songs', by: 'Old Gujarati Songs', gu: 'સોનેરી યુગનાં ફિલ્મી ગીતો' },
  { id: 'qWxXYcfua7w', t: 'Hemu Gadhvi jukebox', by: 'Old Gujarati Songs', gu: 'હેમુ ગઢવીનાં લોકગીતો' },
  { id: 'qlhUwwrN5qY', t: 'Golden era love songs', by: 'Old Gujarati Songs', gu: 'જૂનાં પ્રેમગીતો' }];
export function parseLink(s) { s = String(s).trim(); const l = s.match(/[?&]list=([\w-]{10,60})/)?.[1], v = s.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live)\/)([\w-]{11})(?![\w-])/)?.[1] || s.match(/^([\w-]{11})$/)?.[1]; if (/^https?:/i.test(s) && !/^https?:\/\/([\w-]+\.)*(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(s)) return null; return v || l ? { id: v || '', list: l || '' } : null; }
let api; const ready = () => api ||= new Promise((ok, no) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; no(new Error('offline')); }; document.head.append(s); });
export class Tube {
  constructor(G) { this.G = G; this.cur = null; }
  get on() { return !!this.cur; }
  async play(o) {
    const G = this.G; this.stop(); this.cur = o; G.audio.radio?.off(); G.audio.duck(true); const d = this.el = document.createElement('div'); d.id = 'tube'; d.innerHTML = `<div class="bar"><span></span><button data-go="-1" aria-label="Previous">⏮</button><button data-go="1" aria-label="Next">⏭</button><button data-x aria-label="Stop">✕</button></div><div class="v"><div></div></div>`; d.querySelector('span').textContent = o.gu || o.t || 'YouTube'; document.body.append(d); d.querySelector('[data-x]').onclick = () => { this.stop(); G.phone.refresh(); }; for (const q of d.querySelectorAll('[data-go]')) q.onclick = () => this.skip(+q.dataset.go); const b = d.querySelector('.bar'); b.onpointerdown = e => { if (e.target.closest('button')) return; b.setPointerCapture(e.pointerId); const r = d.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; b.onpointermove = m => { d.style.left = Math.max(0, Math.min(innerWidth - r.width, m.clientX - x)) + 'px'; d.style.top = Math.max(0, Math.min(innerHeight - r.height, m.clientY - y)) + 'px'; d.style.right = 'auto'; }; b.onpointerup = () => b.onpointermove = null; };
    try { await ready(); } catch { if (this.cur === o) { this.stop(); G.hud.note({ gu: 'YouTube ખૂલતું નથી. ઇન્ટરનેટ જોઈ લે.', en: 'YouTube did not load. Check your connection.' }, 'bad'); } return; } if (this.cur !== o) return;
    this.p = new YT.Player(d.querySelector('.v>div'), { width: '100%', height: '100%', ...(o.id ? { videoId: o.id } : {}), playerVars: { autoplay: 1, playsinline: 1, rel: 0, ...(o.list ? { listType: 'playlist', list: o.list } : {}) }, events: { onReady: e => { this.vol(); e.target.playVideo(); }, onStateChange: e => { this.vol(); if (e.data === 1) { this.bad = 0; const t = e.target.getVideoData?.().title; if (t && !o.gu) { d.querySelector('span').textContent = t; if (!o.list) o.t = t; else if (!/·/.test(o.t)) o.t = 'Playlist · ' + t; G.persist(); } } if (e.data === 0 && !o.list) this.next(); }, onError: () => {
      // one song in a playlist that may not be played outside YouTube is skipped, not the end of the list
      if (o.list && this.p?.getPlaylist?.()?.length > 1 && (this.bad = (this.bad || 0) + 1) < 12) { this.p.nextVideo(); return; } this.stop(); G.hud.note({ gu: 'આ વીડિયો બીજી સાઇટ પર ચલાવવાની મનાઈ છે', en: 'The owner does not allow this video outside YouTube' }, 'bad'); } } });
  }
  list() { return [...TUBE, ...this.G.life.s.tube]; }
  skip(n) { if (!this.cur) return; if (this.cur.list && this.p?.nextVideo) return n > 0 ? this.p.nextVideo() : this.p.previousVideo(); const L = this.list(), i = L.indexOf(this.cur); this.play(L[(i + n + L.length) % L.length]); }
  next() { const L = this.list(), i = L.findIndex(q => q.id === this.cur?.id && (q.list || '') === (this.cur?.list || '')); this.play(L[(i + 1) % L.length]); }
  level() { const S = this.G.set; return Math.round(100 * (S.radio ?? .8) * S.vol * (this.low ? .15 : 1)); }
  hold(on) { if (on !== !!this.low) { this.low = on; this.vol(); } }
  // iPhones ignore the volume of a web player, but silence works there too
  vol() { const p = this.p, v = this.level(); if (!p?.setVolume) return; p.setVolume(v); v < 1 ? p.mute() : p.unMute(); }
  stop() { try { this.p?.destroy?.(); } catch { /* already gone */ } this.p = null; this.el?.remove(); this.el = null; if (this.cur) { this.cur = null; this.G.audio.duck(false); } }
}
