// Room chat: everyone in the room reads the same messages. T opens it on a keyboard, the bubble button on a phone.
import { X } from './lifeui.js';
import { esc } from './hud.js';
import { stopRequest } from './passenger.js';
import { QUICK } from './multi.js';
const COL = ['#ffc65c', '#8fd8ff', '#9ff0b5', '#ffa8c5', '#d3b8ff', '#ffd9a0', '#a6f2ea', '#f5f08c'];
const clean = t => String(t ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
export class Chat {
  constructor(G) {
    this.G = G; this.log = []; this.open = false; this.unread = 0; const el = this.el = document.createElement('div'); el.id = 'chat'; el.hidden = true;
    el.innerHTML = `<div class="ls" aria-live="polite"></div><div class="qk"></div><form><input maxlength="140" autocomplete="off" autocapitalize="sentences" enterkeyhint="send"><button type="submit" class="sd" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M4 12 20 4l-5 16-3.500-6.500z" fill="currentColor"/></svg></button><button type="button" class="cl" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg></button></form>`;
    document.body.append(el); this.ls = el.querySelector('.ls'); this.inp = el.querySelector('input'); el.querySelector('form').onsubmit = e => { e.preventDefault(); const t = this.inp.value; this.inp.value = ''; if (t.trim()) this.send(t); if (!G.pad) this.shut(); }; el.querySelector('.cl').onclick = () => this.shut();
    el.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); this.shut(); } }; this.inp.onkeyup = e => e.stopPropagation(); el.querySelector('.qk').onclick = e => { const i = e.target.closest('button')?.dataset.i; if (i !== undefined && QUICK[i]) { this.send(QUICK[i][G.hud.lang() === 'en' ? 'en' : 'gu']); this.shut(); } }; setInterval(() => this.fade(), 1000);
  }
  col(id) { let h = 0; for (const c of String(id)) h = h * 31 + c.charCodeAt(0) >>> 0; return COL[h % COL.length]; }
  show() { const G = this.G, M = G.multi; if (!M.on) return G.hud.note(X('પહેલાં મિત્રો સાથે રૂમમાં જોડાઓ', 'Join a room with friends first'), 'warn'); if (this.open) return; this.open = true; this.unread = 0; G.typing = true; G.lockT = performance.now(); G.keys = {}; G.pad?.reset(); if (document.pointerLockElement) document.exitPointerLock(); const en = G.hud.lang() === 'en';
    this.el.querySelector('.sd').setAttribute('aria-label', en ? 'Send' : 'મોકલો');
    this.el.querySelector('.cl').setAttribute('aria-label', en ? 'Close' : 'બંધ કરો');
    this.inp.setAttribute('aria-label', en ? 'Room message' : 'રૂમમાં મેસેજ');
    this.inp.placeholder = en ? 'Message everyone, or /me waves' : 'બધાને મેસેજ કરો'; this.el.querySelector('.qk').innerHTML = QUICK.map((q, i) => `<button type="button" data-i="${i}">${esc(G.hud.lang() === 'en' ? q.en : q.gu)}</button>`).join(''); this.draw(); this.inp.focus(); }
  shut() { if (!this.open) return; const G = this.G; this.open = false; G.typing = false; this.inp.blur(); this.draw(); if (G.playing && !G.paused && !G.hud.sheet?.isConnected) G.play(); }
  send(t) { const G = this.G, M = G.multi; t = clean(t); if (!t || !M.on) return; const now = performance.now(); if (now - (this.last || -1e9) < 450) return; this.last = now; M.tell('chat', { m: t }); this.add(M.me, G.myName(), t, 1); }
  // text from another player: cleaned, shortened, and slowed down if someone floods
  heard(id, o, t) { const now = performance.now(); o.ct = (o.ct || []).filter(q => now - q < 6000); if (o.ct.length > 7) return; o.ct.push(now); t = clean(t); if (!t) return; const G = this.G;
    G.sfx('coin');
    if (G.player.car && o.d.o === G.multi.me && (t === stopRequest.en || t === stopRequest.gu)) {
      // Keep the request in history, but show it only once on the road.
      this.sys(X(`${o.d.n}: ${stopRequest.gu}`, `${o.d.n}: ${stopRequest.en}`));
      if (!this.open) G.hud.note({ gu: `${o.d.n}ને ઊતરવું છે, ગાડી રોકો.`, en: `${o.d.n} asks you to stop`, stop: true }, 'msg');
      return;
    }
    this.add(id, o.d.n, t);
    if (!t.startsWith('/')) { o.bub = t.length > 46 ? t.slice(0, 44) + '…' : t; o.bubT = now + 5500; this.G.multi.untag(o); } }
  // what was said on a server before you came
  past(L) { if (!Array.isArray(L)) return; for (const q of L.slice(-25)) if (Array.isArray(q)) this.log.push({ id: 'past:' + clean(q[0]).slice(0, 14), n: clean(q[0]).slice(0, 14), t: clean(q[1]), act: !!q[2], past: 1, at: -1e9 }); if (this.log.length > 60) this.log.splice(0, this.log.length - 60); }
  sys(l) { this.add('', '', this.G.hud.lang() === 'en' ? l.en : l.gu); }
  add(id, n, t, me) { const act = /^\/me\s+/i.test(t); this.log.push({ id, n, t: act ? t.replace(/^\/me\s+/i, '') : t, act, me, at: performance.now() }); if (this.log.length > 60) this.log.shift(); if (!this.open && !me && id) this.unread++; this.draw(); }
  fade() { const n = performance.now(); if (this.open && !this.G.multi.on) this.shut(); if (!this.open && this.log.some(q => q.on && n - q.at > 9000)) this.draw(); const b = document.getElementById('chb'); if (b) { const on = this.G.multi.on; if (b.hidden === on) b.hidden = !on; const u = this.unread ? String(Math.min(9, this.unread)) : ''; if (b.dataset.u !== u) b.dataset.u = u; } }
  draw() { const n = performance.now(), L = this.open ? this.log : this.log.filter(q => q.on = !!q.id && n - q.at < 9000).slice(-5); this.el.hidden = !this.G.multi.on || !this.open && !L.length; this.el.classList.toggle('op', this.open); this.ls.innerHTML = L.map(q => `<p>${!q.id ? `<i>${esc(q.t)}</i>` : q.act ? `<i style="color:${this.col(q.id)}">${esc(q.n)} ${esc(q.t)}</i>` : `<b style="color:${this.col(q.id)}">${esc(q.n)}</b> ${esc(q.t)}`}</p>`).join('') || (this.open ? `<p><i>${this.G.hud.lang() === 'en' ? 'Say hi to the room' : 'રૂમમાં બધાને હાય કહો'}</i></p>` : ''); this.ls.scrollTop = 1e6; }
}
