// The player's own music files. They stay on this device, in the browser's own storage, and play through the game's
// sound engine, so in a car they come out of the car's speakers on every phone, tablet and laptop.
const META = 'gctr-mysongs', MAX = 100;
let list; try { list = JSON.parse(localStorage.getItem(META)) || []; } catch { list = []; }
const keep = () => { try { localStorage.setItem(META, JSON.stringify(list)); } catch { /* full */ } };
let db; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('gctr-music', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs'); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; });
const run = async (mode, fn) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('songs', mode), q = fn(t.objectStore('songs')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error || q.error); }); };
export const mySongs = () => list;
export const songBlob = id => run('readonly', s => s.get(id));
// "01 - Praful Dave - Song.mp3" becomes a title and a singer
export function nameOf(f) { const n = f.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' ').replace(/^\d{1,3}\s*[-.)]\s*/, '').replace(/\s+/g, ' ').trim(), i = n.indexOf(' - '); return i > 0 ? { t: n.slice(i + 3, i + 103), by: n.slice(0, i).slice(0, 60) } : { t: n.slice(0, 100) || 'Song', by: '' }; }
export async function addSongs(files) {
  let n = 0, why = '';
  for (const f of files) {
    if (!/^(audio|video)\//.test(f.type) && !/\.(mp3|m4a|aac|flac|wav|ogg|opus|mp4)$/i.test(f.name)) { why = 'type'; continue; }
    if (list.length >= MAX) { why = 'full'; break; }
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    try { await run('readwrite', s => s.put(f, id)); } catch { why = 'space'; break; }
    list = [...list, { id: '', file: id, ...nameOf(f.name) }]; keep(); n++;
  }
  if (n) navigator.storage?.persist?.().catch?.(() => {});
  return { n, why };
}
export async function dropSong(id) { list = list.filter(q => q.file !== id); keep(); try { await run('readwrite', s => s.delete(id)); } catch { /* already gone */ } }
// Behaves like the YouTube player as far as radio.js is concerned.
export class FilePlayer {
  constructor(T) {
    this.T = T; const a = this.a = new Audio(); a.preload = 'auto'; this.s = -1;
    for (const [e, s] of [['playing', 1], ['pause', 2], ['waiting', 3], ['ended', 0]]) a.addEventListener(e, () => { if (e === 'pause' && a.ended) return; this.say(s); });
    a.addEventListener('error', () => { if (a.src && T.p === this && a.getAttribute('src')) T.onErr({ data: 0 }); });
  }
  say(s) { this.s = s; if (this.T.p === this) this.T.onState({ data: s }); }
  async loadVideoById({ file, startSeconds = 0 }) {
    const n = this.n = (this.n || 0) + 1; this.a.pause(); await this.T.G.audio.unlock();
    if (!this.src) this.src = this.T.G.audio.musicIn(c => c.createMediaElementSource(this.a));
    let b = null; try { b = await songBlob(file); } catch { /* storage closed */ } if (n !== this.n) return;
    if (!b) return this.T.lost(); if (this.url) URL.revokeObjectURL(this.url); this.a.src = this.url = URL.createObjectURL(b); if (startSeconds) this.a.currentTime = startSeconds; this.playVideo();
  }
  playVideo() { if (this.a.getAttribute('src')) this.a.play().catch(() => {}); }
  pauseVideo() { this.a.pause(); }
  stopVideo() { this.n = (this.n || 0) + 1; this.a.pause(); this.a.removeAttribute('src'); this.a.load(); this.s = -1; }
  seekTo(s) { try { this.a.currentTime = s; } catch { /* not loaded */ } }
  getPlayerState() { return this.s; } getCurrentTime() { return this.a.currentTime || 0; } getDuration() { return Number.isFinite(this.a.duration) ? this.a.duration : 0; }
  getVideoData() { const c = this.T.cur; return { title: c?.t || '', author: c?.by || '' }; }
}
