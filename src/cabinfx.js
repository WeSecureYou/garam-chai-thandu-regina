// Cabin features: per-car settings, drive modes, ambient light animation,
// engine start needle sweep, projected windscreen HUD, and the Car settings tab.
// Zero real Three.js lights and zero new materials after cabin build (no stalls).
import './cabinfx.css';
import { AMBIENT_PRESETS, defaultAmbientOf } from './cabins.js';
import { X } from './lifeui.js';
import { esc } from './hud.js';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const HEX_RE = /^#[0-9a-f]{6}$/i;

// These calibrations change response, available torque, the automatic and chassis together.
// Position zero remains the original road setting in older saves.
const profile = (power, pedal, lag, up, shift, steering, grip, slip, roll, valve, pop, drop) =>
  ({ power, pedal, lag, up, shift, steering, grip, slip, roll, valve, pop, drop });
const eco = profile(.76, 1.7, .25, .72, 1.5, .82, .95, .16, 1.12, .64, 0, 0);
const road = profile(1, 1.15, .11, .89, 1, 1, 1, .52, 1, .82, 1, 0);
const sport = profile(1.045, .83, .056, .955, .72, 1.21, 1.044, .86, .82, 1.05, 2, .012);
const plus = profile(1.07, .68, .035, .98, .56, 1.33, 1.065, 1.09, .72, 1.14, 2, .018);
const track = profile(1.1, .57, .02, .995, .4, 1.48, 1.088, 1.36, .62, 1.22, 3, .024);
const standard = profile(1, 1, .075, .96, 1, 1, 1, 1, 1, 1, 1, 0);
const modes = (names, ...maps) => ({ names: names ? names.split('/'): [], maps });
const bm = modes('Comfort/Sport/Sport Plus/Efficient', road, sport, plus, eco);
const lambo = modes('Strada/Sport/Corsa', road, sport, track);
const none = modes('', standard);
const programs = {
  sedan: modes('Normal/Econ/Sport', road, eco, sport), suv: modes('Normal/Eco/Sport', road, eco, sport),
  pickup: modes('Normal/Eco/Sport', road, eco, sport),
  m2c: bm, m3c: bm, m4c: bm, m5: bm, x5m: bm,
  gt63: modes('Comfort/Sport/Sport+/Race', road, sport, plus, track),
  g63: modes('Comfort/Sport/Sport+', road, sport, plus),
  rs6: modes('Comfort/Dynamic/RS 1/RS 2', road, sport, plus, track),
  r8: modes('Comfort/Dynamic/Performance', road, sport, track),
  p911: modes('Normal/Sport/Sport+', road, sport, track),
  gtr: modes('Normal/R/Save', road, track, eco), huracan: lambo, urus: lambo,
  c7: modes('Tour/Sport/Track/Eco', road, sport, track, eco),
};
export const driveModeNames = id => (programs[id] || none).names;
export const driveIndex = (id, dm) => Number.isInteger(dm) && driveModeNames(id)[dm] ? dm : 0;
export const driveProfile = (id, dm) => (programs[id] || none).maps[driveIndex(id, dm)];

// What each real car left the factory with: a ambient light you can set, h head-up display, s heated seats, c climate control, t star roof.
// The menu and the cabin only ever offer these; anything not listed (rickshaw, scooter, race car) has none of them.
const HAS = { m5: 'ahsc', m3: 'sc', m3c: 'ahsc', m4c: 'ahsc', x5m: 'ahsc', gt63: 'ahsc', g63: 'asc', rs6: 'ahsc', p911: 'asc', huracan: 'sc', m2c: 'sc', c7: 'hsc', gtr: 'sc', r8: 'sc', urus: 'ahsc', ghost: 'ahsct',
  sedan: 'sc', suv: 'sc', pickup: 'sc', police: 'c', hatch: 'c', truck: '', bus: '', citybus: 'c', plow: 'c' };
export const has = (id, f) => (HAS[id] || '').includes(f);

export function resolveAmbient(amb, carId) {
  if (Array.isArray(amb) && amb.length >= 2 && HEX_RE.test(amb[0]) && HEX_RE.test(amb[1])) {
    return [amb[0], amb[1], 'Custom'];
  }
  const idx = Number.isInteger(amb) && amb >= 0 && amb < AMBIENT_PRESETS.length
    ? amb
    : defaultAmbientOf(carId);
  return AMBIENT_PRESETS[idx] || AMBIENT_PRESETS[0];
}

// Read persisted per-car interior configuration (safe against missing G.life.s.tune)
export function carCfg(G, car) {
  const id = car?.id || 'sedan';
  const tune = G?.life?.s?.tune?.[id] || {};
  const defAmb = defaultAmbientOf(id);
  const amb = (Array.isArray(tune.amb) && tune.amb.length >= 2 && HEX_RE.test(tune.amb[0]) && HEX_RE.test(tune.amb[1]))
    ? [tune.amb[0], tune.amb[1]]
    : (Number.isInteger(tune.amb) && tune.amb >= 0 && tune.amb < AMBIENT_PRESETS.length ? tune.amb : defAmb);
  const ambb = typeof tune.ambb === 'number' ? clamp(tune.ambb, 0, 1.5) : 1, lit = has(id, 'a');
  const ambm = tune.ambm === 'breathe' || tune.ambm === 'music' ? tune.ambm : 'solid';
  const dm = driveIndex(id, tune.dm);
  const hud = has(id, 'h') && tune.hud !== false;
  const dome = !!car?._dome;
  const seatH = has(id, 's') && Number.isInteger(tune.seatH) ? clamp(tune.seatH, 0, 3) : 0;
  const hvac = typeof tune.hvac === 'number' ? clamp(Math.round(tune.hvac), 16, 28) : 21;
  const lock = !!car?._lock;
  const star = has(id, 't') && tune.star !== false;
  return { amb, ambb: lit ? ambb : 0, ambm, dm, hud, dome, seatH, hvac, lock, star };
}

export function saveCarCfg(G, car, patch) {
  if (!car?.id) return;
  const id = car.id;
  if (G?.life?.s) {
    G.life.s.tune ||= {};
    const cur = G.life.s.tune[id] ||= {};
    for (const k of ['amb', 'ambb', 'ambm', 'dm', 'hud', 'seatH', 'hvac', 'star']) {
      if (k in patch) cur[k] = patch[k];
    }
  }
  if ('dm' in patch) { car.dm = driveIndex(id, patch.dm); G.tune.fit(car); }
  if ('dome' in patch) car._dome = !!patch.dome;
  if ('lock' in patch) car._lock = !!patch.lock;
  if ('haz' in patch) {
    car._haz = !!patch.haz;
    car._indMan = car._haz ? 2 : 0;
    car.ind = car._haz ? 2 : 0;
  }
  if ('indMan' in patch) {
    car._indMan = patch.indMan | 0;
    car._haz = car._indMan === 2;
    car.ind = car._indMan;
  }
  try { G?.persist?.(); } catch { /* ignore */ }
}

// Speed limit (km/h) from the class of the road under the car; 0 when off road
const _lim = { x: 1e9, z: 1e9, v: 0 };
const CLASS_LIMIT = [60, 60, 50, 40];
export function speedLimitAt(G, x, z) {
  if (Math.hypot(x - _lim.x, z - _lim.z) < 12) return _lim.v;
  _lim.x = x; _lim.z = z;
  const q = G?.roads?.near?.(x, z);
  _lim.v = !q || q.d > 14 ? 0 : q.e._xpw ? 100 : CLASS_LIMIT[q.e.c] ?? 50;
  return _lim.v;
}

// Lazy, read-only audio energy sampler for "music" ambient mode
let _ana = null, _anaData = null, _anaTried = false;
function musicEnergy(G, t, rpm) {
  const A = G?.audio;
  const radioOn = !!(A?.radio?.on && !G?.tube?.on);
  const tubePlaying = !!G?.tube?.isPlaying?.();
  if (A?.ctx && A.ctx.state === 'running' && A._radioVol && !_anaTried) {
    _anaTried = true;
    try {
      const an = A.ctx.createAnalyser();
      an.fftSize = 64;
      an.smoothingTimeConstant = 0.72;
      A._radioVol.connect(an);
      _ana = an;
      _anaData = new Uint8Array(an.frequencyBinCount);
    } catch { _ana = null; }
  }
  if (_ana && _anaData && radioOn) {
    _ana.getByteFrequencyData(_anaData);
    let bass = 0;
    for (let i = 0; i < 6; i++) bass += _anaData[i];
    const v = bass / (6 * 255);
    if (v > 0.02) return clamp(0.28 + v * 1.15, 0.25, 1.35);
  }
  if (tubePlaying || radioOn) {
    // Smooth rhythmic envelope (covers cross-origin YouTube iframe audio)
    const beat = Math.pow(0.5 + 0.5 * Math.sin(t * 7.5), 2.2);
    const sub = 0.5 + 0.5 * Math.sin(t * 3.1 + 1.1);
    return 0.35 + beat * 0.62 + sub * 0.25;
  }
  // Subtle rev-reactive shimmer when music is off
  return 0.55 + clamp(rpm || 0) * 0.45;
}

// Projected windscreen HUD manager
export class WindscreenHUD {
  constructor(G) {
    this.G = G;
    this.el = null;
    this._last = {};
    this._px = 0;
    this._py = 0;
  }
  _ensure() {
    if (this.el) return this.el;
    if (typeof document === 'undefined') return null;
    const el = document.createElement('div');
    el.id = 'cab-hud';
    el.hidden = true;
    const bars = Array.from({ length: 12 }, () => '<i></i>').join('');
    el.innerHTML = `<div class="ch-rev">${bars}</div>
      <div class="ch-row">
        <div class="ch-spd"><b>0</b><small>km/h</small></div>
        <div class="ch-gear">N</div>
        <div class="ch-lim" hidden>50</div>
      </div>
      <div class="ch-nav" hidden>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span></span>
      </div>
      <div class="ch-ind"><span class="sig l">◄</span><span class="dm"></span><span class="sig r">►</span></div>`;
    document.body.appendChild(el);
    this.el = el;
    this._bars = [...el.querySelectorAll('.ch-rev i')];
    this._spd = el.querySelector('.ch-spd b');
    this._gear = el.querySelector('.ch-gear');
    this._lim = el.querySelector('.ch-lim');
    this._nav = el.querySelector('.ch-nav');
    this._navSvg = this._nav.querySelector('svg');
    this._navTxt = this._nav.querySelector('span');
    this._sigL = el.querySelector('.ch-ind .sig.l');
    this._sigR = el.querySelector('.ch-ind .sig.r');
    this._dm = el.querySelector('.ch-ind .dm');
    return el;
  }
  hide() {
    if (this.el && !this.el.hidden) this.el.hidden = true;
  }
  update(show, st, cfg, kind, headYaw = 0, ax = 0, lat = 0) {
    if (!show || !cfg?.hud || (st?.rain || 0) > 0.65 || this.G?.paused || this.G?.talk || this.G?.phone?.el?.isConnected || document.getElementById('carplay')?.hidden === false) {
      this.hide();
      return;
    }
    const el = this._ensure();
    if (!el) return;
    if (el.hidden) el.hidden = false;

    const dm = cfg.dm | 0;
    if (this._last.dm !== dm) {
      this._last.dm = dm;
      el.classList.toggle('mode-1', dm === 1);
      el.classList.toggle('mode-2', dm === 2);
    }

    // Subtle parallax depth shift with driver glance & acceleration
    const tx = clamp(-headYaw * 24 - lat * 1.4, -22, 22);
    const ty = clamp(ax * 0.6, -6, 6);
    if (Math.abs(tx - this._px) > 0.15 || Math.abs(ty - this._py) > 0.15) {
      this._px = tx; this._py = ty;
      el.style.transform = `translate(calc(-50% + ${tx.toFixed(1)}px), ${ty.toFixed(1)}px)`;
    }

    const sp = Math.round(st.kmh || 0);
    if (this._last.sp !== sp) { this._last.sp = sp; this._spd.textContent = String(sp); }

    const gear = String(st.gear || 'N');
    const hot = (st.rpm || 0) > 0.86;
    if (this._last.gear !== gear || this._last.hot !== hot) {
      this._last.gear = gear; this._last.hot = hot;
      this._gear.textContent = gear;
      this._gear.classList.toggle('hot', hot);
    }

    const lit = Math.round(clamp(st.rpm || 0) * 12);
    if (this._last.lit !== lit) {
      this._last.lit = lit;
      for (let i = 0; i < 12; i++) {
        const cls = i < lit ? (i >= 9 ? 'on r' : i >= 6 ? 'on y' : 'on g') : '';
        if (this._bars[i].className !== cls) this._bars[i].className = cls;
      }
    }

    const lim = speedLimitAt(this.G, st.x || 0, st.z || 0);
    if (this._last.lim !== lim) {
      this._last.lim = lim;
      this._lim.hidden = !lim;
      if (lim) this._lim.textContent = String(lim);
    }

    const nav = this.G?.nav?.now?.();
    const en = st.lang === 'en';
    const navKey = nav ? `${nav.ang}|${en ? nav.d.en : nav.d.gu}` : '';
    if (this._last.navKey !== navKey) {
      this._last.navKey = navKey;
      this._nav.hidden = !nav;
      if (nav) {
        this._navSvg.style.transform = `rotate(${nav.ang}deg)`;
        this._navTxt.textContent = en ? nav.d.en : nav.d.gu;
      }
    }

    const blink = ((st.t || 0) * 1.6) % 1 < 0.55;
    const indL = (st.ind < 0 || st.ind === 2) && blink;
    const indR = (st.ind > 0) && blink;
    if (this._last.indL !== indL) { this._last.indL = indL; this._sigL.classList.toggle('on', indL); }
    if (this._last.indR !== indR) { this._last.indR = indR; this._sigR.classList.toggle('on', indR); }

    const names = driveModeNames(st.id);
    const dmTxt = names[dm] || '';
    if (this._last.dmTxt !== dmTxt) { this._last.dmTxt = dmTxt; this._dm.textContent = dmTxt; }
  }
}

// Per-cockpit runtime living effects: sweep, smoothing, ambient fade/pulse, paddles, heater
export class CabinFX {
  constructor(G) {
    this.G = G;
    this.hud = new WindscreenHUD(G);
    this._sweptCar = null;
    this._sweepT = 0;
    this._sRpm = 0;
    this._sKmh = 0;
  }
  onEnter(car) {
    if (this._sweptCar !== car) {
      this._sweptCar = car;
      this._sweepT = 1.35; // 1.35s needle sweep + ambient strip fade-in
      this._sRpm = 0;
      this._sKmh = 0;
    }
  }
  reset() {
    this._sweptCar = null;
    this._sweepT = 0;
    this.hud.hide();
  }
  // Called every frame while inside a car (first-person)
  step(dt, car, it, st, headYaw = 0, ax = 0, lat = 0) {
    const G = this.G;
    if (!car) return { rpm: 0, kmh: 0, ambFade: 1, ambMult: 1 };
    const cfg = carCfg(G, car);
    car.dm = cfg.dm;

    // 1. Engine start sweep + ambient fade-in
    let sweepK = 0, ambFade = 1;
    if (this._sweepT > 0) {
      this._sweepT = Math.max(0, this._sweepT - dt);
      const u = 1 - this._sweepT / 1.35; // 0..1
      // Smooth bell curve: sweep up to 100%, settle cleanly back to actual
      sweepK = u < 0.45 ? Math.sin((u / 0.45) * (Math.PI / 2)) : Math.cos(((u - 0.45) / 0.55) * (Math.PI / 2));
      ambFade = clamp((u - 0.08) / 0.65, 0, 1);
      ambFade = ambFade * ambFade * (3 - 2 * ambFade);
    }

    // 2. Smooth needles (exponential damping eliminates jitter at 15 Hz canvas refresh)
    const rawRpm = clamp(st.rpm || 0);
    const rawKmh = Math.max(0, st.kmh || 0);
    const kRpm = 1 - Math.exp(-dt * 12);
    const kKmh = 1 - Math.exp(-dt * 10);
    this._sRpm += (rawRpm - this._sRpm) * kRpm;
    this._sKmh += (rawKmh - this._sKmh) * kKmh;
    const dispRpm = sweepK > 0.01 ? Math.max(this._sRpm, sweepK * 0.96) : this._sRpm;
    const dispKmh = sweepK > 0.01 ? Math.max(this._sKmh, sweepK * (st.topKmh || 240) * 0.85) : this._sKmh;

    // 3. Ambient mode modulation (solid / breathe / music)
    const t = G?.time || 0;
    let mod = 1;
    if (cfg.ambm === 'breathe') {
      mod = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * 1.15));
    } else if (cfg.ambm === 'music') {
      mod = musicEnergy(G, t, rawRpm);
    }
    const ambMult = cfg.ambb * mod * ambFade;

    // 4. Heater / seat heating gentle warmth effect on G.player.warm (closed cabs only)
    if (G?.player && !car.spec?.open && !car.spec?.twoWheeler) {
      const hvacDelta = (cfg.hvac - 20) * 0.08;
      const seatDelta = cfg.seatH * 0.24;
      if (hvacDelta || seatDelta) {
        G.player.warm = clamp((G.player.warm ?? 85) + (hvacDelta + seatDelta) * dt, 0, 100);
      }
      if (it && cfg.hvac >= 23 && it.heat !== undefined) {
        it.heat = Math.min(1, it.heat + dt * 0.008 * (cfg.hvac - 22));
      }
    }

    // 5. Indicators and hazards chosen on the car's screen (the driving code sets car.ind from the steering each frame)
    if (car._indMan && !st.rider) car.ind = st.ind = car._indMan;

    // 6. Star roof for the Rolls-Royce (ghost)
    if (it?.starMesh) {
      for (const m of it.starMesh) m.visible = !!cfg.star;
      it.starMat.opacity = clamp((0.35 + (st.night || 0) * 0.65) * (0.86 + 0.14 * Math.sin(t * 2.1)));
    }

    // 7. Dome / roof light toggle (pre-built emissive lens, zero real Three.js lights)
    if (it?.domeMat) {
      it.domeMat.emissiveIntensity = cfg.dome ? (1.2 + (st.night || 0) * 1.4) : 0;
    }

    // 9. Update projected windscreen HUD (skip open bikes & F1 halo cockpit)
    const showHud = !it?.f1 && it?.kind === 'cab' && !st.rider;
    this.hud.update(showHud, sweepK > 0.01 ? { ...st, rpm: dispRpm } : st, cfg, it?.real || '', headYaw, ax, lat);

    return { rpm: dispRpm, kmh: dispKmh, ambFade, ambMult, cfg };
  }
}

// ---------- Car settings tab HTML + handlers (mounted into CarPlay) ----------
export function carTabHTML(G, car, kind = '') {
  const en = G.hud?.lang?.() === 'en';
  const L = (gu, enS) => en ? esc(enS) : esc(gu);
  const cfg = carCfg(G, car);
  const [c1, c2, ambName] = resolveAmbient(cfg.amb, car?.id);
  const modes = driveModeNames(car?.id);
  const isCustom = Array.isArray(cfg.amb);
  const it = G.cockpit?._int, noStrips = it?.kind === 'cab' && it.id === car?.id && !it.ambLights?.length;

  const swatches = AMBIENT_PRESETS.map((p, i) => {
    const on = !isCustom && cfg.amb === i;
    return `<button type="button" class="cp-sw${on ? ' on' : ''}" data-cfx="amb:${i}" title="${esc(p[2])}" aria-label="${esc(p[2])}" style="background:linear-gradient(135deg,${p[0]} 48%,${p[1]} 52%)"></button>`;
  }).join('');

  const id = car?.id, M = driveProfile(id, cfg.dm), pct = v => `${v > 1 ? '+' : ''}${Math.round((v - 1) * 100)}%`;
  const feel = [[L('તાકાત', 'Power'), pct(M.power)], [L('પકડ', 'Grip'), pct(M.grip)], [L('સ્ટિયરિંગ', 'Steering'), pct(M.steering)], [L('ગિયર સમય', 'Shift time'), pct(M.shift)], [L('એક્ઝોસ્ટ', 'Exhaust'), pct(M.valve)]];
  const hvacPct = Math.round(((cfg.hvac - 16) / 12) * 100);
  return `<div class="cp-car">
    ${modes.length > 1 ? `<section class="cp-secblk">
      <div class="cp-sechd"><h4>${L('ડ્રાઇવ મોડ', 'Drive mode')}</h4><b>${esc(modes[cfg.dm])}</b></div>
      <div class="cp-seg" role="group" aria-label="${L('ડ્રાઇવ મોડ', 'Drive mode')}">
        ${modes.map((m, i) => `<button type="button" class="${cfg.dm === i ? 'on' : ''}" aria-pressed="${cfg.dm === i}" data-cfx="dm:${i}">${esc(m)}</button>`).join('')}
      </div>
      <dl class="cp-feel">${feel.map(([n, v]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl>
    </section>` : ''}
    ${has(id, 'c') ? `<section class="cp-secblk">
      <div class="cp-sechd"><h4>${has(id, 's') ? L('ક્લાઇમેટ અને સીટ', 'Climate and seats') : L('ક્લાઇમેટ', 'Climate')}</h4><b>${cfg.hvac}°C</b></div>
      <div class="cp-hvac">
        <button type="button" data-cfx="hvac:-1" aria-label="${L('ઠંડું કરો', 'Cooler')}">−</button>
        <div class="cp-hvac-mid">
          <strong>${cfg.hvac}°</strong>
          <div class="cp-hvac-bar" aria-hidden="true"><i style="width:${hvacPct}%"></i></div>
          <div class="cp-hvac-rng"><span>16°C</span><span>28°C</span></div>
        </div>
        <button type="button" data-cfx="hvac:1" aria-label="${L('ગરમ કરો', 'Warmer')}">+</button>
      </div>
      ${has(id, 's') ? `<div class="cp-seg cp-steps" role="group" aria-label="${L('સીટ હીટિંગ', 'Seat heating')}">
        ${[0, 1, 2, 3].map(v => `<button type="button" class="${cfg.seatH === v ? 'on' : ''}" aria-pressed="${cfg.seatH === v}" data-cfx="seatH:${v}">${v ? L('સીટ ' + v, 'Level ' + v) : L('સીટ બંધ', 'Off')}</button>`).join('')}
      </div>` : ''}
    </section>` : ''}
    ${has(id, 'a') && !noStrips ? `<section class="cp-secblk">
      <div class="cp-sechd"><h4>${L('એમ્બિયન્ટ લાઇટ', 'Ambient lighting')}</h4><b>${esc(ambName)}</b></div>
      <div class="cp-swatches">${swatches}</div>
      <div class="cp-hexrow">
        <label>${L('પટ્ટી ૧', 'Primary')} <input type="color" data-cfx-c="0" value="${esc(c1)}"></label>
        <label>${L('પટ્ટી ૨', 'Secondary')} <input type="color" data-cfx-c="1" value="${esc(c2)}"></label>
        <div class="cp-vol cp-amb-vol">
          <span>${L('તેજ', 'Brightness')}</span>
          <input type="range" min="0" max="1.5" step="0.05" value="${cfg.ambb}" data-cfx-b aria-label="${L('અંદરની લાઇટનું તેજ', 'Ambient brightness')}">
          <b>${Math.round(cfg.ambb * 100)}%</b>
        </div>
      </div>
      <div class="cp-seg" role="group" aria-label="${L('લાઇટ મોડ', 'Light mode')}">
        <button type="button" class="${cfg.ambm === 'solid' ? 'on' : ''}" aria-pressed="${cfg.ambm === 'solid'}" data-cfx="ambm:solid">${L('સ્થિર', 'Solid')}</button>
        <button type="button" class="${cfg.ambm === 'breathe' ? 'on' : ''}" aria-pressed="${cfg.ambm === 'breathe'}" data-cfx="ambm:breathe">${L('શ્વાસ', 'Breathe')}</button>
        <button type="button" class="${cfg.ambm === 'music' ? 'on' : ''}" aria-pressed="${cfg.ambm === 'music'}" data-cfx="ambm:music">${L('સંગીત', 'Music')}</button>
      </div>
    </section>` : ''}
    <section class="cp-secblk">
      <div class="cp-sechd"><h4>${L('ગાડીના નિયંત્રણો', 'Vehicle controls')}</h4></div>
      <div class="cp-toggles">
        ${has(id, 'h') ? `<button type="button" class="cp-tog${cfg.hud ? ' on' : ''}" aria-pressed="${cfg.hud}" data-cfx="hud"><span>${L('હેડ-અપ ડિસ્પ્લે', 'Head-up display')}</span><b>${cfg.hud ? L('ચાલુ', 'On') : L('બંધ', 'Off')}</b></button>` : ''}
        <button type="button" class="cp-tog${cfg.dome ? ' on' : ''}" aria-pressed="${cfg.dome}" data-cfx="dome"><span>${L('છતની લાઇટ', 'Roof light')}</span><b>${cfg.dome ? L('ચાલુ', 'On') : L('બંધ', 'Off')}</b></button>
        <button type="button" class="cp-tog${cfg.lock ? ' on' : ''}" aria-pressed="${cfg.lock}" data-cfx="lock"><span>${L('દરવાજા લોક', 'Door locks')}</span><b>${cfg.lock ? L('લોક', 'Locked') : L('ખુલ્લા', 'Open')}</b></button>
        <button type="button" class="cp-tog warn${car._haz ? ' on' : ''}" aria-pressed="${!!car._haz}" data-cfx="haz"><span>${L('હેઝાર્ડ લાઇટ', 'Hazard lights')}</span><b>${car._haz ? L('ચાલુ', 'On') : L('બંધ', 'Off')}</b></button>
        <button type="button" class="cp-tog${car._indMan === -1 ? ' on' : ''}" aria-pressed="${car._indMan === -1}" data-cfx="ind:-1"><span>◄&nbsp;${L('ડાબું ઇન્ડિકેટર', 'Left signal')}</span><b>${car._indMan === -1 ? L('ચાલુ', 'On') : L('બંધ', 'Off')}</b></button>
        <button type="button" class="cp-tog${car._indMan === 1 ? ' on' : ''}" aria-pressed="${car._indMan === 1}" data-cfx="ind:1"><span>${L('જમણું ઇન્ડિકેટર', 'Right signal')}&nbsp;►</span><b>${car._indMan === 1 ? L('ચાલુ', 'On') : L('બંધ', 'Off')}</b></button>
        ${has(id, 't') ? `<button type="button" class="cp-tog${cfg.star ? ' on' : ''}" aria-pressed="${cfg.star}" data-cfx="star"><span>${L('સ્ટાર રૂફ', 'Star roof')}</span><b>${cfg.star ? L('ચાલુ', 'On') : L('બંધ', 'Off')}</b></button>` : ''}
      </div>
    </section>
  </div>`;
}

export function handleCarAction(G, car, k, a) {
  const cfg = carCfg(G, car);
  if (k === 'amb') saveCarCfg(G, car, { amb: +a[0] });
  else if (k === 'ambm') saveCarCfg(G, car, { ambm: a[0] });
  else if (k === 'dm') saveCarCfg(G, car, { dm: +a[0] });
  else if (k === 'hud') saveCarCfg(G, car, { hud: !cfg.hud });
  else if (k === 'dome') saveCarCfg(G, car, { dome: !cfg.dome });
  else if (k === 'lock') {
    saveCarCfg(G, car, { lock: !cfg.lock });
    G.hud?.note?.(X(!cfg.lock ? 'દરવાજા લોક થયા' : 'દરવાજા ખૂલ્યા', !cfg.lock ? 'Doors locked' : 'Doors unlocked'), 'ok');
  } else if (k === 'haz') {
    saveCarCfg(G, car, { haz: !car._haz });
  } else if (k === 'ind') {
    const dir = +a[0];
    saveCarCfg(G, car, { indMan: car._indMan === dir ? 0 : dir });
  } else if (k === 'hvac') {
    saveCarCfg(G, car, { hvac: clamp(cfg.hvac + (+a[0]), 16, 28) });
  } else if (k === 'seatH') {
    saveCarCfg(G, car, { seatH: +a[0] });
  } else if (k === 'star') {
    saveCarCfg(G, car, { star: !cfg.star });
  }
  G.cockpit?.applyCarCfg?.(car);
}
