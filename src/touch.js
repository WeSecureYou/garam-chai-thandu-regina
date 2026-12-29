// Phone controls. Only what can be used right now is on screen: walking controls on foot, pedals and steering in a car,
// and a Talk, Get in or Get out button only when there is someone to talk to or a car to use.
import { angd, clamp } from './actors.js';
import { sampleEdge } from './world.js';
const P = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  map: 'M9 4L4 6v14l5-2 6 2 5-2V4l-5 2zM9 4v14M15 6v14', phone: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM10.500 18h3', cam: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z',
  run: 'M14 4.500a1.500 1.500 0 1 0 0 .1M7 11l4-3 3 1 2 3h3M11 8l-1 6 4 2v5M10 14l-2 3H4', jump: 'M12 20V6M6 12l6-6 6 6', talk: 'M4 5h16v11H10l-4 4v-4H4zM8 9h8M8 12h5', enter: 'M5 16v-4l2-5h10l2 5v4zM5 12h14M8 16v2M16 16v2', exit: 'M13 4H5v16h8M10 12h10M16 8l4 4-4 4',
  horn: 'M4 10v4h3l7 4V6L7 10zM17 9c1.500 1.500 1.500 4.500 0 6M19.500 6.500c3 3 3 8 0 11', drift: 'M5 7c5-3 6 4 10 2 2-1 4 0 4 0M5 13c5-3 6 4 10 2 2-1 4 0 4 0M5 19c5-3 6 4 10 2 2-1 4 0 4 0', down: 'M12 4v14M6 12l6 6 6-6', nos: 'M13 3L5 14h6l-1 7 8-11h-6z',
  fist: 'M6 12V7.500a1.500 1.500 0 0 1 3 0V11M9 10V6a1.500 1.500 0 0 1 3 0v4M12 10V6.500a1.500 1.500 0 0 1 3 0V11M15 11V8a1.500 1.500 0 0 1 3 0v6c0 4-2 6-6 6s-6-2-6-5v-3l6 1', neutral: 'M7 19V5l10 14V5', music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3z' };
const ic = k => `<svg viewBox="0 0 24 24"><path d="${P[k]}"/></svg>`;
const b = (k, i, gu, en, c = '') => `<button data-k="${k}" data-i="${i}" class="${c}" aria-label="${en}">${ic(i)}<span data-gu="${gu}" data-en="${en}">${gu}</span></button>`;
export const TOUCH_HTML = `<div id="touch"><div id="tm">${b('Escape', 'menu', 'મેનુ', 'Menu')}${b('KeyM', 'map', 'નકશો', 'Map')}${b('KeyP', 'phone', 'ફોન', 'Phone')}${b('KeyC', 'cam', 'કેમેરા', 'Camera', 'incar')}<button id="chb" data-k="KeyT" hidden aria-label="Chat"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H10l-5 4v-4H4z"/></svg></button></div>
<div id="stick" class="onfoot"><i></i></div><div id="btns" class="onfoot">${b('KeyF', 'enter', 'બેસો', 'Get in', 'act')}${b('KeyE', 'talk', 'વાત', 'Talk', 'act')}${b('Hit', 'fist', 'મારો', 'Hit', 'act')}${b('Space', 'jump', 'કૂદો', 'Jump')}${b('KeyQ', 'down', 'નીચે', 'Down', 'off')}${b('ShiftLeft', 'run', 'દોડો', 'Run', 'big')}</div>
<div id="steer" class="incar"><b>${'<svg viewBox="0 0 24 24"><path d="M15 5l-8 7 8 7z"/></svg>'}</b><i></i><b>${'<svg viewBox="0 0 24 24"><path d="M9 5l8 7-8 7z"/></svg>'}</b></div>
<div id="aux" class="incar">${b('KeyF', 'exit', 'ઉતરો', 'Get out')}${b('KeyN', 'neutral', 'N', 'Neutral')}${b('KeyX', 'nos', 'નાઇટ્રો', 'Nitro')}${b('Space', 'drift', 'ડ્રિફ્ટ', 'Drift')}${b('KeyH', 'horn', 'હોર્ન', 'Horn')}${b('KeyU', 'music', 'સંગીત', 'Music')}</div>
<div id="pedals" class="incar"><button data-p="brake" aria-label="Brake"><span data-gu="બ્રેક" data-en="Brake">બ્રેક</span></button><button data-p="gas" aria-label="Gas"><span data-gu="ગેસ" data-en="Gas">ગેસ</span></button></div></div>`;
export class Touch {
  constructor(G, press) {
    this.G = G; this.gas = this.brake = 0; this.want = this.x = 0; const T = this.el = document.getElementById('touch'), q = s => T.querySelector(s); document.body.classList.add('touch'); this.c = {}; this.act = q('#btns [data-k=KeyE]'); this.car = q('#btns [data-k=KeyF]'); this.low = q('#btns [data-k=KeyQ]'); this.fast = q('#btns [data-k=ShiftLeft]'); this.hit = q('#btns [data-k=Hit]'); this.up = q('#btns [data-k=Space] span'); this.out = q('#aux [data-k=KeyF]'); this.nos = q('#aux [data-k=KeyX]'); this.neu = q('#aux [data-k=KeyN]');
    for (const e of T.querySelectorAll('[data-k]')) { const up = () => { G.keys[e.dataset.k] = 0; if (e !== this.neu) e.classList.remove('on'); }; e.onpointerdown = v => { v.preventDefault(); if (e !== this.neu) e.classList.add('on'); press(e.dataset.k); }; e.onpointerup = e.onpointercancel = up; }
    for (const e of T.querySelectorAll('[data-p]')) { const k = e.dataset.p; e.onpointerdown = v => { v.preventDefault(); this[k] = 1; e.classList.add('on'); }; e.onpointerup = e.onpointercancel = () => { this[k] = 0; e.classList.remove('on'); }; }
    // walking stick; pushing right past the rim runs
    const st = q('#stick'), nub = st.firstElementChild; let sid = null; const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); this.dash = l > 1.3; if (l > 1) { x /= l; y /= l; } nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; G.stick = [x, y]; };
    st.onpointerdown = e => { sid = e.pointerId; st.setPointerCapture(sid); mv(e); }; st.onpointermove = e => e.pointerId === sid && mv(e); st.onpointerup = st.onpointercancel = () => { sid = null; this.dash = false; G.stick = null; nub.style.transform = ''; };
    // steering: tap an arrow, or slide the thumb for a gentler turn
    const s = q('#steer'), kn = s.querySelector('i'); let id = null; const sv = e => { const r = s.getBoundingClientRect(), sens = (G.set.pad?.steer ?? 100) / 100, v = clamp((e.clientX - r.left - r.width / 2) / (r.width * .40) * sens, -1, 1); this.want = -Math.sign(v) * Math.pow(Math.abs(v), 1.35); kn.style.transform = `translateX(${v * (s.offsetWidth || r.width) * .30}px)`; s.classList.toggle('l', v < -.12); s.classList.toggle('r', v > .12); };
    s.onpointerdown = e => { id = e.pointerId; s.setPointerCapture(id); sv(e); }; s.onpointermove = e => e.pointerId === id && sv(e); s.onpointerup = s.onpointercancel = () => { id = null; this.want = 0; kn.style.transform = ''; s.classList.remove('l', 'r'); }; this.reset = () => { id = sid = null; this.want = this.x = this.gas = this.brake = 0; this.dash = false; G.stick = null; nub.style.transform = kn.style.transform = ''; s.classList.remove('l', 'r'); for (const e of T.querySelectorAll('.on')) e.classList.remove('on'); };
    document.getElementById('mini').addEventListener('pointerdown', e => { e.preventDefault(); press('KeyM'); });
    const prompt = document.getElementById('prompt');
    // Finish the tap before opening the phone so it cannot click the new backdrop.
    prompt.addEventListener('click', () => {
      if (prompt.querySelector('kbd[data-k=KeyP]')) { press('KeyP'); G.keys.KeyP = 0; }
    });
    prompt.addEventListener('pointerdown', e => { const k = document.querySelector('#prompt kbd'), c = k?.dataset.k || (k?.textContent && 'Key' + k.textContent); if (/^Key[EFH]$/.test(c)) { e.preventDefault(); press(c); G.keys[c] = 0; } });
  }
  set(k, v, e, c = 'off') { if (this.c[k] !== v) { this.c[k] = v; e.classList.toggle(c, !v); } }
  // [turn, go] while driving: the wheel moves smoothly, and with the thumb off it the car settles along its lane
  axes(dt) {
    const G = this.G, c = G.player.car; this.x += (this.want - this.x) * (1 - Math.exp(-dt * (Math.abs(this.want) < Math.abs(this.x) ? 16 : 9))); let x = Math.abs(this.x) < .01 ? 0 : this.x; const v = c.speed;
    if (!this.want && v > 5 && !G.keys.Space && c.slip < 1.5) { const q = G.roads.near(c.x, c.z, e => e.main); if (q && q.d < q.e.w / 2) { const e = sampleEdge(q.e, q.s, {}); let d = angd(c.yaw, Math.atan2(e.dx, e.dz)); if (Math.abs(d) > 1.571) d = angd(c.yaw, Math.atan2(-e.dx, -e.dz)); if (Math.abs(d) < .4) x += clamp(d * 2.2, -.4, .4); } }
    return [x, this.brake ? -1 : this.gas];
  }
  update() {
    const G = this.G, c = G.player.car, mode = G.talk ? 'talk' : c ? 'car' : G.player.ride ? 'ride' : 'foot', B = document.body.classList; if (this.mode !== mode) { this.mode = mode; for (const m of ['talk', 'car', 'foot', 'ride']) B.toggle('t-' + m, m === mode); this.reset(); }
    const l = G.set.lang === 'en' ? 'en' : 'gu'; if (this.l !== l) {
      this.l = l;
      for (const s of this.el.querySelectorAll('span[data-gu]')) {
        s.textContent = s.dataset[l];
        s.parentElement.setAttribute('aria-label', s.textContent === 'N' ? 'ન્યુટ્રલ' : s.textContent);
      }
      this.el.querySelector('#chb').setAttribute('aria-label', l === 'en' ? 'Chat' : 'ચેટ');
    }
    const flood = c?.wet && G.water.cars.get(c);
    if (this.flood !== !!flood) {
      this.flood = !!flood;
      this.el.classList.toggle('flood', this.flood);
    }
    if (mode === 'car') { this.set('out', flood ? Math.abs(c.speed) <= 6 && !(flood.out > 0) : Math.abs(c.speed) < 6, this.out); this.set('nos', !!G.tune?.nitro(c), this.nos); this.neu?.classList.toggle('on', !!G.box?.neutral); }
    else if (mode === 'foot') {
      const W = G.water, swim = W?.swimming && !G.inside, fly = G.dial.fly && !G.inside;
      const limited = swim && (W.ice.frozen || !!W.weak);
      this.set('low', !!fly || (swim && !limited), this.low);
      this.set('up', !limited, this.up.parentElement);
      this.set('fast', !limited, this.fast);
      const labels = swim ? 'swim' : fly ? 'fly' : 'walk';
      if (this.labels !== labels || this.labelLang !== l) {
        this.labels = labels; this.labelLang = l;
        const label = (span, gu, en) => {
          Object.assign(span.dataset, { gu, en });
          span.parentElement.setAttribute('aria-label', span.textContent = span.dataset[l]);
        };
        label(this.up, swim || fly ? 'ઉપર' : 'કૂદો', swim || fly ? 'Up' : 'Jump');
        label(this.low.querySelector('span'), swim ? 'ડૂબકી' : 'નીચે', swim ? 'Dive' : 'Down');
        label(this.fast.querySelector('span'), swim ? 'ઝડપથી' : 'દોડો', swim ? 'Fast' : 'Run');
      }
      this.set('act', !swim && !!G.act, this.act);
      this.set('hit', !swim && !!G.fight?.near, this.hit);
      const nearby = !swim && !G.inside && !G.lift && G.nearCar();
      this.set('car', !swim && !G.inside && !!(G.lift || (nearby ? !nearby.dead : G.parkedCar())), this.car);
    }
  }
}
