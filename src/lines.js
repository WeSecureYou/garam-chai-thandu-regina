// Picks what gets said: only lines that fit the season, the weather and the hour, and never the same few again and again.
import { now } from './season.js';
import { WARM } from './warm.js';
import { STREET, HELD, CRASH, STOLEN, RIDE, CHASE } from './barks.js';
import { PED_LINES, DRIVER_RAGE, PASSENGER_LINES, POLICE_LINES } from './story.js';

const W = /\b(snow\w*|ice|icy|iced|winter\w*|cold(er|est)?|freez\w*|frozen|froze|frost\w*|blizzard\w*|toque\w*|beanie|mitts?|mittens|gloves?|parka\w*|plow\w*|shovel\w*|block heater|minus|wind ?chill|muffler|scarf|sweater\w*|snowbank\w*|skat\w*|heater|january|february|december|april|march|shiver\w*|numb|wool\w*|night falls at five|zero actual heat|starts dancing|jacket|nose turned)\b|-\d\d/i, WG = /બરફ|શિયાળ|માઇનસ|સ્નો|થીજ|મફલર|હીટર|વિન્ટર|સ્વેટર|જેકેટ/, NOT = /ice cream|going cold|cold (drink|chaas|lemonade|water)/i, memo = new WeakMap();
export const wintry = l => { let v = memo.get(l); if (v === undefined) memo.set(l, v = W.test(String(l.en || '').replace(NOT, '')) || WG.test(l.gu)); return v; };
export const wintertime = G => now.snowy || now.id === 'winter' || (G?.sky?.w?.temp ?? 5) < -2;
// lines written for the snow have a second version for the rest of the year
export function fit(l, G) { if (!l || typeof l !== 'object' || !WARM.has(l.gu) || wintertime(G)) return l; const w = WARM.get(l.gu); return { ...l, gu: w[0], en: w[1] }; }
export const fitGu = (gu, G) => WARM.has(gu) && !wintertime(G) ? WARM.get(gu)[0] : gu;

const day = h => h > 7 && h < 20, NEED = {
  sun: (w, h) => !w.rain && !w.fall && w.cloud < .5 && day(h), dry: w => !w.rain && !w.fall, day: (w, h) => day(h) && !w.rain, warm: w => w.temp > 17 && !w.rain, hot: w => w.temp > 29,
  rain: w => w.rain > .15, storm: w => w.rain > .85, night: (w, h) => h > 21.5 || h < 4, morning: (w, h) => h > 5 && h < 10.5, evening: (w, h) => h > 18 && h < 22.5,
};
const at = (L, ...I) => I.map(i => L[i]);
export const POOL = {
  street: [...PED_LINES.map((l, i) => i % 2 ? Object.assign(l, { f: 1 }) : l).filter((l, i) => i !== 74), ...STREET],
  held: [...HELD, ...at(DRIVER_RAGE, 5, 10, 16, 20, 22, 24, 27, 29)], green: at(DRIVER_RAGE, 5, 11, 16, 29),
  crash: [...CRASH, ...at(DRIVER_RAGE, 4, 7, 12, 21, 24, 27, 31, 33)], stolen: STOLEN,
  board: at(PASSENGER_LINES, 8, 9), ride: [...RIDE, ...at(PASSENGER_LINES, 1, 3, 5, 11, 15, 16, 19, 20).filter(l => !/drifted/.test(l.en))], arrive: at(PASSENGER_LINES, 12, 17, 21),
  wanted: [...CHASE, ...at(POLICE_LINES, 0, 5)], chase: [...CHASE, ...at(POLICE_LINES, 1, 4, 5, 6, 7, 10)], lost: at(POLICE_LINES, 16),
};
export const TO = { victoriapark: PASSENGER_LINES[0], university: PASSENGER_LINES[2], cornwall: PASSENGER_LINES[4], cityhall: PASSENGER_LINES[6], dhaba: PASSENGER_LINES[10], station: PASSENGER_LINES[13] };

const KEY = 'gctr-heard'; let heard = []; try { heard = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* starts empty */ }
export class Lines {
  constructor(G) { this.G = G; }
  ok(l, o) {
    const G = this.G, S = G.sky, w = S?.w || {}, h = S?.time ?? 12;
    if (o && (!!l.f !== !!o.f && o.f !== undefined || l.car && !G.player.car || l.foot && G.player.car)) return false;
    if (l.s && !l.s.includes(now.id) || l.w && !NEED[l.w](w, h)) return false;
    return !wintry(l) || WARM.has(l.gu) || wintertime(G);
  }
  // a line that fits, out of the ones heard longest ago
  pick(pool, o) {
    let L = (POOL[pool] || pool).filter(l => this.ok(l, o)); if (!L.length) return null;
    const V = L.filter(l => this.G.audio.clipTime(fit(l, this.G).gu)); if (V.length > 2) L = V; // ones with a recording first
    const age = l => { const i = heard.lastIndexOf(l.gu); return i < 0 ? -1 : i; }, S = L.map(l => [age(l), Math.random(), l]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), n = Math.max(1, Math.ceil(S.length * .4)), l = S[Math.floor(Math.random() * n)][2];
    heard.push(l.gu); if (heard.length > 240) heard.splice(0, 60); clearTimeout(this.sv); this.sv = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(heard)); } catch { /* full */ } }, 3000);
    return fit(l, this.G);
  }
}
