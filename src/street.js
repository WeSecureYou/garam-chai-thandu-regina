// Life on the wrong side of the law: a police record that costs you real jobs, dealers and buyers around the city, and coins.
import { X } from './lifeui.js';
import { money, STOCKS } from './life.js';
import { clamp, pick, rnd } from './actors.js';
import { setLod } from './lod.js';
export const GOODS = { daru: ['દેશી દારૂ', 'Desi daru', 30, .05], bhang: ['ભાંગની ગોળી', 'Bhang', 18, .04], weed: ['ગાંજો', 'Weed', 42, .06], phones: ['ચોરીના ફોન', 'Hot phones', 170, .08], pills: ['પાર્ટીની ગોળી', 'Party pills', 90, .1], powder: ['પાઉડર', 'Powder', 260, .15] };
const SPOTS = { warehouse: ['ગોડાઉનવાળો મુન્નો', 'Munno, Warehouse District'], dhaba: ['ધાબા પાછળ પપ્પુ', 'Pappu, behind the dhaba'], brandt: ['સ્ટેડિયમનો સલીમ', 'Salim, by the stadium'], broadway: ['બ્રોડવેની બેબી', 'Baby, Broadway'] };
export const COINS = ['BTC', 'ETH', 'DOGE', 'CHAI', 'JLB'], MAX = 40;
const WHO = ['બંટી', 'રોકી', 'ચિન્ટુ', 'ટોની', 'લાલો', 'જેકી'], EN = ['Bunty', 'Rocky', 'Chintu', 'Tony', 'Lalo', 'Jackie'];
const HI = [X('માલ લાવ્યો? જલદી કર, કોઈ જોઈ જશે.', 'Got the stuff? Quick, someone will see.'), X('આટલું ધીમું? મારી ચા ઠંડી થઈ ગઈ!', 'So slow? My chai went cold!'), X('શ્શ્શ... ધીમે બોલ. લે પૈસા.', 'Shh, keep it down. Here is the money.')], COP = X('હાથ ઉપર! હું પોલીસ છું!', 'Hands up! I am a police officer!');
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); };
export class Street {
  constructor(G) { this.G = G; this.buyer = null; this.men = {}; this.t = 0; }
  get s() { const s = this.G.life.s; s.bag ||= {}; s.ord ||= []; s.rec ??= 0; s.rep ??= 0; return s; }
  // ----- the police record: 0 clean, 1.5 known, 4 nobody will hire you, 6.5 even your boss lets you go
  add(v) { const s = this.s, was = s.rec; s.rec = clamp(s.rec + v, 0, 10); if (was < 4 && s.rec >= 4) this.G.hud.note(X('પોલીસ રેકોર્ડ ખરાબ: હવે સીધી નોકરી નહીં મળે', 'Your police record is bad. No honest job will take you now'), 'bad'); if (was < 6.5 && s.rec >= 6.5 && s.jobs.length) { s.jobs = []; this.G.hud.note(X('બોસને રેકોર્ડની ખબર પડી. નોકરી ગઈ!', 'Your boss saw your record. You are fired!'), 'bad'); } }
  busted(n) { const s = this.s; this.add(n * .9); s.bag = {}; s.ord = []; this.clear(); }
  day() { const s = this.s; s.rec = Math.max(0, s.rec - .22); }
  level() { const r = this.s.rec; return r >= 6.5 ? X('મોટો ગુનેગાર', 'Notorious') : r >= 4 ? X('ગુનેગાર', 'Criminal') : r >= 1.5 ? X('પોલીસની નજરમાં', 'Known to police') : X('ચોખ્ખો', 'Clean'); }
  get n() { return Object.values(this.s.bag).reduce((a, q) => a + q.n, 0); }
  price(spot, g) { const i = Object.keys(SPOTS).indexOf(spot), k = Object.keys(GOODS).indexOf(g); return Math.max(2, Math.round(GOODS[g][2] * (.68 + .72 * hash(this.s.d + i * 7.3, k * 3.1 + i)))); }
  near() { const P = this.G.player; for (const k in SPOTS) { const p = this.G.places[k]; if (p && Math.hypot(p.x - P.x, p.z - P.z) < 16) return k; } return null; }
  // people who want something, a few minutes' drive away
  orders() { const G = this.G, s = this.s, now = s.d * 24 + G.sky.time; s.ord = s.ord.filter(o => o.on || o.exp > now); for (let i = 0; s.ord.length < 4 && i < 12; i++) { const a = rnd(6.28), r = rnd(1100, 260), q = G.roads.near(G.player.x + Math.sin(a) * r, G.player.z + Math.cos(a) * r, e => e.c > 0 && e.main, 4); if (!q) continue; const K = Object.keys(GOODS), g = K[Math.min(5, Math.floor(rnd(3 + Math.min(3, s.rep / 4))))], n = 1 + Math.floor(rnd(2 + Math.min(6, s.rep / 3))), w = Math.floor(rnd(6)), j = Math.max(1, q.e.cum.findIndex(c => c >= q.s)), dx = q.e.p[j * 2] - q.e.p[j * 2 - 2], dz = q.e.p[j * 2 + 1] - q.e.p[j * 2 - 1], l = Math.hypot(dx, dz) || 1, o = q.e.w / 2 + 1.7; s.ord.push({ id: Math.floor(rnd(1e6)), g, n, w, pay: Math.round(GOODS[g][2] * n * rnd(2.1, 1.45)), x: q.x - dz / l * o, z: q.z + dx / l * o, exp: now + rnd(7, 3) }); } }
  clear() { if (this.buyer) { this.G.scene.remove(this.buyer.ch.group); this.G.giveChar(this.buyer.ch); this.buyer = null; } }
  man(seed, x, z) { const G = this.G, ch = G.takeChar(null, seed, l => (l.age || 30) < 50); ch.group.position.set(x, 0, z); G.scene.add(ch.group); return { ch, x, z, k: 0 }; }
  stand(m, dt, st) { const G = this.G, g = m.ch.group, d = Math.hypot(G.player.x - m.x, G.player.z - m.z); g.rotation.y = d < 12 ? Math.atan2(G.player.x - m.x, G.player.z - m.z) : m.yaw ||= rnd(6); g.position.set(m.x, 0, m.z); setLod(g, d < 14 ? 0 : d < 36 ? 1 : 2, [.028, .06]); m.ch.update(dt, { speed: 0, state: st, talking: st === 'talk' }); }
  update(dt) {
    const G = this.G, P = G.player; if (G.demo || G.inside) return; const s = this.s; if ((this.t -= dt) < 0) { this.t = 5; this.orders(); }
    for (const k in SPOTS) { const p = G.places[k], d = p ? Math.hypot(p.x - P.x, p.z - P.z) : 1e9, m = this.men[k]; if (d < 80 && !m) this.men[k] = this.man(700 + k.length, p.x + (p.dz || 0) * 1.6, p.z - (p.dx || 0) * 1.6); else if (m && d > 110) { G.scene.remove(m.ch.group); G.giveChar(m.ch); delete this.men[k]; } else if (m) this.stand(m, dt, d < 5 ? 'talk' : 'text'); }
    const o = s.ord.find(o => o.on), d = o ? Math.hypot(o.x - P.x, o.z - P.z) : 1e9; if (!o || d > 130) this.clear(); else if (!this.buyer) this.buyer = this.man(o.id, o.x, o.z); if (this.buyer) this.stand(this.buyer, dt, this.deal ? 'talk' : d < 14 ? 'wave' : 'idle');
    if (this.deal) { this.deal.t -= dt; if (d > 9) { this.deal = null; G.hud.note(X('સોદો અધૂરો રહ્યો', 'You walked away from the deal'), 'warn'); } else if (this.deal.t < 0) { this.deal = null; this.done(o); } return; }
    if (G.act || G.talk || G.race.on || P.ride || P.car && Math.abs(P.car.speed) > 3) return;
    if (o && d < 6) { const have = s.bag[o.g]?.n || 0; if (have < o.n) return G.hud.hint('E', X(`માલ ઓછો છે (${have}/${o.n})`, `Not enough on you (${have}/${o.n})`)); if (G.police.stars) return; G.hud.hint('E', X(`સોદો કરો: ${GOODS[o.g][0]} ×${o.n}`, `Make the deal: ${GOODS[o.g][1]} ×${o.n}`)); G.act = () => { this.deal = { t: 2.6 }; G.bark(this.buyer, pick(HI)); }; return; }
    const k = this.near(); if (k && Math.hypot(this.G.places[k].x - P.x, this.G.places[k].z - P.z) < 6) { G.hud.hint('E', X(`${SPOTS[k][0]}: ધંધાની વાત`, `Talk business with ${SPOTS[k][1].split(',')[0]}`)); G.act = () => { G.phone.open('street'); G.phone.arg = 'deal'; G.phone.render(); }; }
  }
  done(o) {
    const G = this.G, s = this.s, q = s.bag[o.g]; s.ord = s.ord.filter(p => p !== o); G.waypoint = null; if (!q || q.n < o.n) return; const p = GOODS[o.g][3] * (1 + s.rec / 7) * (.7 + o.n * .12);
    if (Math.random() < p) { G.bark(this.buyer, COP); q.n -= o.n; this.add(.4); G.crime(2); G.hud.note(X('એ તો પોલીસ હતી! ભાગ!', 'It was an undercover cop. Run!'), 'bad'); G.persist(); return; }
    q.n -= o.n; if (!q.n) delete s.bag[o.g]; s.rep++; this.add(.05 + GOODS[o.g][3] * .6); G.life.earn(o.pay, X('રસ્તાનો ધંધો', 'Street deal')); G.hud.big(X('સોદો પાક્કો!', 'Deal done!'), `+${money(o.pay)}`, false, 2.4); if (Math.random() < .12) G.crime(1);
  }
  blips(full) { const o = [], s = this.s, G = this.G; const a = s.ord.find(q => q.on); if (a) o.push({ x: a.x, z: a.z, kind: 'mission', color: '#58e08a', edge: true }); if (full) for (const k in SPOTS) if (G.places[k]) o.push({ x: G.places[k].x + 14, z: G.places[k].z, kind: 'place', color: '#58e08a', label: SPOTS[k][G.set.lang === 'en' ? 1 : 0] }); return o; }
  // ----- the app
  page(ph) {
    const G = this.G, s = this.s, b = o => ph.b(o), nm = g => X(GOODS[g][0], GOODS[g][1]);
    if (ph.arg === 'coins') return ph.head('ચાકોઈન એક્સચેન્જ', 'ChaiCoin Exchange') + (G.life.bank ? `<p class="mut">${b(X('ભાવ બહુ ઝડપથી ઉપર-નીચે થાય છે. બધું ડૂબી પણ શકે!', 'Prices jump wildly. You can lose it all.'))}</p>` + COINS.map(k => { const h = s.mk[k], p = h.at(-1), ch = (p / h[Math.max(0, h.length - 13)] - 1) * 100, q = s.inv[k]?.n || 0; return `<button class="rw st" data-a="arg:coin/${k}"><span class="tx">${k}<em>${STOCKS[k][0]}${q ? ' · ' + money(q * p) : ''}</em></span>${ph.spark(h.slice(-25), 70, 26)}<span class="rt">${money(p)}<em class="${ch >= 0 ? 'pos' : 'neg'}">${ch >= 0 ? '+' : ''}${ch.toFixed(1)}%</em></span></button>`; }).join('') + `<p class="fine">${b(X('રમતના ભાવ છે, સાચા બજારના નથી.', 'Game prices, not the real market.'))}</p>` : `<p class="mut">${b(X('પહેલાં બેંકમાં ખાતું ખોલાવ.', 'Open a bank account first.'))}</p>`);
    if (ph.arg?.startsWith('coin/')) { const a = ph.arg; ph.arg = a.slice(5); const h = ph.invest(); ph.arg = a; return h; }
    const at = this.near(); if (ph.arg === 'deal') { if (!at) return ph.head('ડીલર', 'Dealers') + `<p class="mut">${b(X('ડીલર પાસે જઈને જ ખરીદી-વેચાણ થાય. દરેકના ભાવ રોજ બદલાય: સસ્તું લે, મોંઘું વેચ.', 'You buy and sell face to face. Every dealer has different prices each day: buy low here, sell high there.'))}</p><div class="cell">${Object.keys(SPOTS).map(k => ph.row(b(X(SPOTS[k][0], SPOTS[k][1])), Object.keys(GOODS).slice(0, 6).map(g => `${b(nm(g))} ${money(this.price(k, g))}`).join(' · '), '', `dzway:${k}`)).join('')}</div>`;
      return ph.head(SPOTS[at][0], SPOTS[at][1]) + `<p class="mut">${b(X('ઝોળી', 'Bag'))}: ${this.n}/${MAX}</p>` + Object.keys(GOODS).map(g => { const p = this.price(at, g), q = s.bag[g]?.n || 0, L = MAX - this.n; return `<div class="cell">${ph.row(b(nm(g)), q ? `${b(X('તારી પાસે', 'You have'))} ${q}` : '', money(p))}<div class="chips">${[1, 5, 10].map(n => `<button data-a="dzbuy:${g}:${n}" ${n > L || !ph.L.can(p * n) ? 'disabled' : ''}>+${n}</button>`).join('')}<button data-a="dzsell:${g}" ${q ? '' : 'disabled'}>${b(X('બધું વેચ', 'Sell all'))} ${q ? money(Math.round(p * .92 * q)) : ''}</button></div></div>`; }).join(''); }
    const bag = Object.entries(s.bag).filter(q => q[1].n);
    return ph.head('ધંધો', 'Street') + `<div class="hero"><small>${b(X('પોલીસ રેકોર્ડ', 'Police record'))}</small><b>${b(this.level())}</b><p>${b(s.rec >= 4 ? X('સીધી નોકરી નહીં મળે. વકીલ રાખ કે થોડા દિવસ શાંત રહે.', 'No honest job will take you. Get a lawyer or lie low for some days.') : X('ગુના કરીશ તો નોકરી મળવી અઘરી થશે.', 'The more crime, the harder it is to get a job.'))}</p></div>` + (s.rec >= 1 ? ph.btn(`વકીલ રાખો · ${money(this.fee)}`, `Hire a lawyer · ${money(this.fee)}`, 'dzlaw', { k: 'cta alt', off: !ph.L.can(this.fee) || s.law === s.d }) : '') +
      `<h4>${b(X('ઓર્ડર', 'Orders'))}</h4><div class="cell">${s.ord.map(o => ph.row(`${esc(G.hud.lang() === 'en' ? EN[o.w] : WHO[o.w])}: ${b(nm(o.g))} ×${o.n}`, `${(Math.hypot(o.x - G.player.x, o.z - G.player.z) / 1000).toFixed(1)} km · ${o.on ? b(X('નકશા પર છે', 'On your map')) : b(X('અડવાથી સ્વીકાર', 'Tap to accept'))}`, money(o.pay), `dzord:${o.id}`)).join('')}</div><h4>${b(X('ઝોળી', 'Bag'))} ${this.n}/${MAX}</h4>` + (bag.length ? `<div class="cell">${bag.map(([g, q]) => ph.row(b(nm(g)), '', `×${q.n}`)).join('')}</div>` : `<p class="mut">${b(X('ખાલી છે. ડીલર પાસેથી માલ લે.', 'Empty. Get something from a dealer.'))}</p>`) + ph.btn('ડીલર અને ભાવ', 'Dealers and prices', 'arg:deal') + ph.btn('ક્રિપ્ટો', 'Crypto', 'arg:coins', { k: 'cta alt' });
  }
  get fee() { return 400 + Math.round(this.s.rec) * 450; }
  do(ph, f, a) {
    const G = this.G, s = this.s, at = this.near(); if (f === 'dzway') { const p = G.places[a[0]]; return ph.way(p); }
    if (f === 'dzbuy' && at && GOODS[a[0]]) { const n = +a[1], p = this.price(at, a[0]) * n; if (this.n + n <= MAX && G.life.spend(p, X('માલ ખરીદ્યો', 'Street goods'))) { const q = s.bag[a[0]] ||= { n: 0 }; q.n += n; this.add(.02 * n * GOODS[a[0]][3] * 5); G.sfx('coin'); } }
    else if (f === 'dzsell' && at && s.bag[a[0]]) { const v = Math.round(this.price(at, a[0]) * .92 * s.bag[a[0]].n); delete s.bag[a[0]]; G.life.earn(v, X('માલ વેચ્યો', 'Goods sold')); }
    else if (f === 'dzord') { const o = s.ord.find(o => o.id === +a[0]); if (o) { for (const q of s.ord) q.on = 0; o.on = 1; o.exp = 1e9; this.clear(); return ph.way(o); } }
    else if (f === 'dzlaw' && s.law !== s.d && G.life.spend(this.fee, X('વકીલની ફી', 'Lawyer'))) { s.law = s.d; s.rec = Math.max(0, s.rec - 2.5); G.hud.note(X('વકીલે રેકોર્ડ હળવો કરાવ્યો', 'Your lawyer got part of the record cleared'), 'ok'); }
    G.persist(); ph.render();
  }
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
