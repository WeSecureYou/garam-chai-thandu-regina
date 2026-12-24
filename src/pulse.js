// Counts what is used and how smoothly the game runs, and reports it every few minutes for the owner's numbers page.
// No names, no texts and no places on a map: a random id for this device, play time, frame rate, counters and errors.
import { LEAN } from './lean.js';
import { fell, LITE } from './power.js';
const EVERY = 180, ua = navigator.userAgent;
export class Pulse {
  constructor(G) {
    this.G = G; this.c = {}; this.e = new Map(); this.fr = []; this.n = this.ms = this.secs = 0; this.at = 15; this.first = 1; let id, was; try { id = localStorage.getItem('gctr-p'); if (!id) localStorage.setItem('gctr-p', id = crypto.randomUUID()); was = +localStorage.getItem('gctr-up'); localStorage.removeItem('gctr-up'); } catch { id = crypto.randomUUID(); } this.id = id;
    if (was && Date.now() - was < 6 * 36e5) this.crash = 1; // the last visit never said goodbye: the page was killed while playing
    addEventListener('error', e => this.err(e.message, `${e.filename || ''}:${e.lineno || 0}:${e.colno || 0}`)); addEventListener('unhandledrejection', e => this.err(e.reason?.message || String(e.reason || 'rejected'), (e.reason?.stack || '').split('\n').find(l => /\.js/.test(l))?.trim() || '')); document.getElementById('c')?.addEventListener('webglcontextlost', () => this.err('graphics chip gave up', (G.set?.q || '') + ' step ' + LITE));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.mark(0); this.send(); } else this.mark(1); }); addEventListener('pagehide', () => { this.mark(0); this.send(); }); this.hook(); if (fell) this.err(fell, 'opening');
  }
  mark(on) { try { on && this.G.playing ? localStorage.setItem('gctr-up', Date.now()) : localStorage.removeItem('gctr-up'); } catch { /* private mode */ } }
  add(k, n = 1) { this.c[k] = (this.c[k] || 0) + n; }
  err(m, w) { m = String(m || '').slice(0, 180); if (!m || /^Script error|ResizeObserver/.test(m)) return; const q = this.e.get(m); q ? q.n++ : this.e.size < 6 && this.e.set(m, { m, w: String(w).slice(-90), n: 1 }); }
  // watch what gets used without touching the parts themselves
  hook() {
    const G = this.G, on = (o, f, fn) => { const was = o?.[f]; if (typeof was !== 'function') return; o[f] = function (...a) { try { fn(...a); } catch { /* only counting */ } return was.apply(this, a); }; };
    on(G, 'enterNow', (k, o) => this.add('in:' + (o?.name || k))); on(G, 'getIn', c => this.add('car:' + (c?.spec?.en || c?.id))); on(G.missions, 'pass', () => this.add('mission:' + (G.missions.cur?.m?.en || 'Side job'))); on(G, 'whiteout', o => this.add('do:' + (o?.en || 'fainted'))); on(G.multi, 'begin', () => this.add(G.multi.srv ? 'do:Played on a server' : 'do:Played in a room')); on(G.talks, 'open', o => this.add(o?.via ? 'do:Phone and video talks' : 'do:Street talks')); on(G.talks, 'tell', c => this.add(c?.own ? 'do:Own words typed' : 'do:Replies picked')); on(G.audio, 'say', (t, o) => this.add(o?.clip ? 'v:live' : 'v:recorded'));
    on(G.crimes, 'plan', () => this.add('do:Heists planned')); on(G.crimes, 'opened', () => this.add('do:Vaults opened')); on(G.race, 'start', () => this.add('do:Races started')); on(G.phone, 'open', a => typeof a === 'string' && this.add('app:' + a));
  }
  frame(ms) {
    const G = this.G; if (G.demo || !G.playing || G.paused || document.hidden || ms > 1000) return; this.n++; this.ms += ms; if (this.ms < 1000) return; this.fr.push(this.n * 1000 / this.ms); this.secs += this.ms / 1000; this.n = this.ms = 0; if (this.secs % 12 < 1.02) this.mark(1); if (this.secs >= this.at) { this.at = EVERY; this.send(); }
  }
  send() {
    const e = [...this.e.values()], F = this.fr; if (this.secs < 5 && !e.length && !(this.first && this.crash)) return; F.sort((a, b) => a - b); const mac = /Mac OS X/.test(ua), touch = navigator.maxTouchPoints > 1;
    const b = JSON.stringify({ id: this.id, s: Math.round(this.secs), fps: F.length ? +(F.reduce((a, q) => a + q, 0) / F.length).toFixed(1) : 0, low: F.length ? +F[Math.floor(F.length * .1)].toFixed(1) : 0, first: this.first, crash: this.crash, c: this.c, e, d: { dev: LEAN ? 'phone' : 'laptop', q: this.G.set?.q, os: /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || mac && touch ? 'iPad' : /Android/.test(ua) ? 'Android' : mac ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : 'Linux', app: /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Other' } });
    this.first = this.crash = 0; this.c = {}; this.e.clear(); this.fr = []; this.secs = 0; fetch('/api/pulse', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: b }).catch(() => { /* a missing number, nothing more */ });
  }
}
