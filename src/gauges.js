import './gauges.css';
import { ink } from './minimap.js';
import { driveModeNames } from './cabinfx.js';

const vital = {
  hp: ['તબિયત', 'Health', 'M12 20C8 17 3 13 3 8.5A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 2.5C21 13 16 17 12 20Z'],
  warm: ['ગરમી', 'Warmth', 'M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0ZM12 9v8m6-12h2m-2 4h1'],
  food: ['ખોરાક', 'Food', 'M3 11h18a9 9 0 0 1-18 0ZM8 7c-2-2 2-3 0-5m6 5c-2-2 2-3 0-5M9 21h6'],
  nrg: ['શક્તિ', 'Energy', 'M14 2 4 14h7l-1 8 10-13h-7Z'],
};
const ids = Object.keys(vital);
export const needsHTML = `<div id="bars">${ids.map(k => `<span id="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${vital[k][2]}"/></svg><b></b></span>`).join('')}</div>`;
export const driveHTML = '<div id="speed" hidden><canvas></canvas></div>';

const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const clamp = x => Math.min(1, Math.max(0, x));
const digits = Array.from({length: 501}, (_, i) => String(i));
const signal = new Path2D('M0 0L12 -9V-4H25V4H12V9Z');
const gearPlate = new Path2D('M211 59H254L245 103H202Z');
const rpm = new Path2D();
for (let i = 0; i < 32; i++) {
  const x = 12 + i * 7.5, h = 6 + 19 * (i / 31) ** 2;
  rpm.moveTo(x, 45); rpm.lineTo(x+h*.37,45-h); rpm.lineTo(x+h*.37+5.2,45-h); rpm.lineTo(x+5.2,45); rpm.closePath();
}
const warning = {
  slip: ['લપસે છે','Slip'], park: ['હેન્ડબ્રેક','Handbrake'], rev: ['મર્યાદા','Limiter'],
  dry: ['ટાંકી ખાલી','Empty tank'], broke: ['એન્જિન બંધ','Engine off'], flat: ['પંચર','Flat tyre'], abs: ['ABS','ABS'],
};

export class Gauges {
  constructor(hud) {
    this.h = hud;
    this.cv = hud.speed.firstElementChild;
    this.g = this.cv.getContext('2d');
    this.need = ids.map(id => hud[id]);
    this.gas = this.brake = this.peak = this.limit = 0;
    const observer = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      if (!w) return;
      this.compact = w < 200;
      this.cv.width = Math.round(w*Math.min(2,devicePixelRatio));
      this.cv.height = Math.round(this.cv.width*192/268);
      this.scale = this.cv.width / 268;
      this.redraw = true;
    });
    observer.observe(this.cv);
    document.fonts.ready.then(() => { this.redraw = true; });
  }
  meter(i, value, hit = false) {
    const el = this.need[i], n = Math.round(clamp(value / 100) * 100);
    const lang = this.h.lang();
    if (el.value === n && el.hit === hit && el.langKey === lang) return;
    el.value = n; el.hit = hit; el.langKey = lang;
    el.lastElementChild.textContent = digits[n];
    el.classList.toggle('urgent', hit || n < (i === 1 ? 38 : 25));
    const names = vital[ids[i]];
    el.setAttribute('aria-label', (lang === 'en' ? names[1] : lang === 'gu' ? names[0] : names.join(' / ')) + ' ' + n);
  }
  tick(dt) {
    const h = this.h, G = h.G, p = G.player, s = G.life.s;
    this.meter(0,p.hp,p.hurtT > 0); this.meter(1,p.warm); this.meter(2,s.hunger); this.meter(3,s.energy);
    const car = p.car || (p.ride?.net ? p.ride : null);
    const swapped = this.car !== car;
    if (swapped) {
      this.car = car; h.speed.hidden = !car;
      this.gas = this.brake = this.peak = this.limit = 0;
      this.redraw = true;
    }
    const hand = !!(p.car && (G.keys.Space || car.burn > .3));
    const pedal = car?.brake && !hand ? clamp(car.brakePressure ?? (car.L?.throttle < 0 ? -car.L.throttle : 1)) : 0;
    const k = reduce.matches ? 1 : 1 - Math.exp(-dt * 19);
    this.brake += (pedal - this.brake) * k;
    G.map.follow(G,dt,hand ? 1 : this.brake,reduce.matches);
    if (!car || !this.scale) return;
    const box = p.car && G.box;
    this.gas += (clamp(car.th || 0) - this.gas) * k;
    this.limit = box?.limiter ? .18 : Math.max(0,this.limit-dt);
    const revs = clamp(car.rpm || 0);
    this.peak = reduce.matches ? revs : Math.max(revs, this.peak - dt*.85);
    const km = Math.round(Math.abs(car.speed)*3.6);
    const gear = !box ? '' : car.speed < -.5 ? 'R' : box.name;
    const dm = car.dm ?? s.tune?.[car.id]?.dm ?? 0, kind = G.cockpit?._int?.real;
    if (swapped || this.kind !== kind || this.dm !== dm || this.lang !== h.lang()) {
      this.mode = p.car && driveModeNames(car.id,kind)[dm] || '';
      this.kind = kind; this.dm = dm; this.lang = h.lang();
      this.redraw = true;
    }
    const ail = p.car && s.ail?.car === car.id ? s.ail : null;
    const fault = ail?.dry ? 'dry' : car.dead || ail?.broke ? 'broke' : ail?.flat ? 'flat' : hand ? 'park'
      : car.absActive ? 'abs' : this.limit ? 'rev' : car.slip > 2.5 && km > 18 ? 'slip' : '';
    const ind = car.ind && (reduce.matches || G.time % .8 < .45) ? car.ind : 0;
    const nos = p.car && G.tune.nitro(car) ? Math.round(100*G.tune.tank) : -1;
    // Quantize to actual screen pixels. A cruising or stopped car costs no canvas paint.
    const rev = Math.round(revs*240), peak = Math.round(this.peak*240);
    const gas = Math.round(this.gas*108), brake = Math.round(this.brake*108);
    if (!this.redraw && km===this.km && gear===this.gear && fault===this.fault && rev===this.rev &&
      peak===this.pk && ind===this.ind && nos===this.nos && gas===this.th && brake===this.bp) return;
    this.redraw = false; this.km=km; this.gear=gear; this.fault=fault; this.rev=rev; this.pk=peak;
    this.ind=ind; this.nos=nos; this.th=gas; this.bp=brake;
    this.paint();
  }
  paint() {
    const g = this.g, small = this.compact, gu = this.lang === 'gu', s = this.scale;
    g.setTransform(s,0,0,s,0,0); g.clearRect(0,0,268,192);
    g.fillStyle = ink['veil-2']; g.fill(rpm);
    g.save(); g.clip(rpm);
    g.fillStyle = this.limit || this.rev > 226 ? ink.bad : ink.t0;
    g.fillRect(10,16,this.rev+5,31);
    g.fillStyle = ink.warn; g.fillRect(225,16,40,31);
    if (this.pk > this.rev+5) { g.fillStyle = ink.t1; g.fillRect(12+this.pk,16,4,31); }
    g.restore();
    g.textAlign = 'left'; g.font = `650 ${small ? 20 : 15}px ${ink.f}`; g.fillStyle = ink.t0;
    g.fillText(this.mode, 14, 30, 94);
    if (this.fault) {
      g.fillStyle = this.fault === 'rev' ? ink.bad : ink.warn;
      g.fillText(warning[this.fault][gu ? 0 : 1], 110, 28, 102);
    } else if (this.ind) {
      g.save(); g.fillStyle = ink.good;
      if (this.ind !== 1) { g.translate(116,19); g.fill(signal); g.translate(-116,-19); }
      if (this.ind !== -1) { g.translate(187,19); g.scale(-1,1); g.fill(signal); }
      g.restore();
    }
    g.save(); g.translate(190,135); g.transform(.8,0,-.105,1,0,0);
    g.font = `800 119px ${ink.f}`; g.textAlign = 'right'; g.fillStyle = ink.t0;
    g.fillText(digits[this.km] ?? String(this.km),0,0,221); g.restore();
    if (this.gear !== '') {
      g.fillStyle = this.limit ? ink.bad : ink.t0; g.fill(gearPlate);
      g.textAlign = 'center'; g.fillStyle = ink.g0; g.font = `800 49px ${ink.f}`; g.fillText(this.gear,228,98,38);
    }
    g.textAlign = 'center'; g.fillStyle = ink.t0; g.font = `650 ${small ? 22 : 18}px ${ink.f}`; g.fillText('km/h',226,132);
    // Brake pressure sweeps left, accelerator right. Independent tracks allow a burnout.
    g.transform(1,0,-.3,1,42,0);
    g.fillStyle = ink['veil-2']; g.fillRect(14,145,108,7); g.fillRect(144,145,108,7);
    g.fillStyle = ink.bad; g.fillRect(122-this.bp,145,this.bp,7);
    g.fillStyle = ink.good; g.fillRect(144,145,this.th,7);
    g.fillStyle = ink.t0; g.fillRect(131,142,4,13);
    g.setTransform(s,0,0,s,0,0);
    g.font = `600 ${small ? 20 : 16}px ${ink.f}`;
    g.textAlign = 'left'; g.fillText(gu ? 'બ્રેક' : 'Brake',12,176,53);
    g.textAlign = 'right'; g.fillText(gu ? 'ગૅસ' : 'Gas',250,176,48);
    g.textAlign = 'center'; g.fillStyle = ink.t1;
    if (this.nos >= 0) { g.fillStyle = ink.cold; g.fillText(`N₂O ${this.nos}%`,133,176); }
    else g.fillText((gu ? this.car.spec.gu : this.car.spec.en) || '',133,176,132);
  }
}
