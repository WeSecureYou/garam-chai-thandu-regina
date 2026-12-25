import { trainHour } from './baka.js';
// Everyday life: calendar, bank accounts, bills, homes, room-mates, jobs, investing, computers and crime.
// All prices, fees and market moves are made up for the game, even where the company name is real.
import { calendar, YEAR, SEASON_DAYS } from './season.js';
import { fit } from './lines.js';
import { JOBS, HOMES, ROOMMATES, EVENTS, MESSAGES, NEWS, CARDS, LADDERS, PROMO, HOLIDAYS, WORK_EVENTS } from './lifedata.js';
import { hash } from './world.js';
import { pick, rnd, clamp } from './actors.js';
import { VEHICLES } from './vehicles.js';

export const BANKS = [
  { id: 'rbc', name: 'RBC Royal Bank', short: 'RBC', sign: 'RBC', c: '#1c5fc4', fee: 12, rate: .8, lim: 1200, gu: 'મોટી બેંક, મોટી ઉધારી', en: 'Bigger credit limit' },
  { id: 'td', name: 'TD Canada Trust', short: 'TD', sign: 'TD', c: '#1f8f4a', fee: 11, rate: .8, lim: 1000, gu: 'મોડે સુધી ખુલ્લી', en: 'Open late' },
  { id: 'scotia', name: 'Scotiabank', short: 'Scotiabank', sign: 'ScotiaBank', c: '#d32f3a', fee: 11, rate: 1, lim: 1000, gu: 'નવા આવેલા માટે પહેલા બે મહિના ફી માફ', en: 'Two free months for newcomers' },
  { id: 'bmo', name: 'BMO', short: 'BMO', sign: 'BMO', c: '#1787c9', fee: 10, rate: .9, lim: 900, gu: 'સીધો સાદો હિસાબ', en: 'Plain and simple' },
  { id: 'cibc', name: 'CIBC', short: 'CIBC', sign: 'CIBC', c: '#a3203f', fee: 7, rate: .9, lim: 800, gu: 'ઓછી ફી', en: 'Lower fee' },
  { id: 'conexus', name: 'Conexus Credit Union', short: 'Conexus', sign: 'Conexus Credit Union', c: '#e0731d', fee: 5, rate: 1.4, lim: 700, gu: 'રેજાઈનાની પોતાની ક્રેડિટ યુનિયન', en: "Regina's own credit union" },
  { id: 'affinity', name: 'Affinity Credit Union', short: 'Affinity', sign: 'Affinity Credit Union', c: '#4c9a3c', fee: 5, rate: 1.4, lim: 700, gu: 'સસ્કેચવનની સહકારી', en: 'Saskatchewan member-owned' },
];
export const STOCKS = { XEQT: ['iShares all-equity ETF', 38, .004], RY: ['Royal Bank', 210, .006], TD: ['TD Bank', 118, .006], CNR: ['CN Rail', 140, .006], NTR: ['Nutrien · Saskatoon', 86, .01], CCO: ['Cameco · Saskatoon', 125, .015], SHOP: ['Shopify', 190, .017], NVDA: ['NVIDIA', 185, .016], BTC: ['Bitcoin', 940, .024], ETH: ['Ethereum', 160, .032], DOGE: ['Dogecoin', 2.4, .055], CHAI: ['ChaiCoin', 5, .09], JLB: ['JalebiCoin', .8, .13] };
export const UNITS = { g: { gu: 'જૂનું ગેમિંગ GPU', en: 'Used gaming GPU', cost: 850, hr: 4.2, kw: .35 }, h: { gu: '૮-GPU સર્વર', en: '8-GPU server', cost: 14000, hr: 74, kw: 8 }, r: { gu: 'લિક્વિડ-કૂલ્ડ રેક', en: 'Liquid-cooled rack', cost: 95000, hr: 560, kw: 90 } };
export const SITES = { bed: { gu: 'બેડરૂમ', en: 'Your bedroom', cap: { g: 2, h: 0, r: 0 }, rent: 0, cost: 0 }, colo: { gu: 'ભાડાનું કોલોકેશન', en: 'Rented colocation cage', cap: { g: 8, h: 5, r: 0 }, rent: 650, cost: 1200 }, dc: { gu: 'પોતાનું ડેટા સેન્ટર', en: 'Your own data centre', cap: { g: 8, h: 20, r: 8 }, rent: 1800, cost: 48000 } };
export const BILL = {
  rent: { gu: 'ભાડું', en: 'Rent', who: 'Landlord', day: 1, c: '#e8a33d' }, wifi: { gu: 'વાઇફાઇ', en: 'Home internet', who: 'SaskTel', day: 2, c: '#29567f' }, phone: { gu: 'મોબાઇલ પ્લાન', en: 'Mobile plan', who: 'SaskTel', day: 3, c: '#4f86b8' },
  power: { gu: 'વીજળી', en: 'Electricity', who: 'SaskPower', day: 4, c: '#22c55e' }, gas: { gu: 'ગરમી (ગેસ)', en: 'Natural gas heat', who: 'SaskEnergy', day: 4, c: '#f97316' }, sgi: { gu: 'ગાડીનો વીમો', en: 'Plates and insurance', who: 'SGI', day: 5, c: '#0ea5a0' },
  card: { gu: 'ક્રેડિટ કાર્ડ', en: 'Credit card', who: 'Bank', day: 6, c: '#d81e62' }, colo: { gu: 'સર્વરની જગ્યા', en: 'Server space', who: 'Wascana Compute', day: 0, c: '#a855f7' } };
export const COURSES = [{ s: 1, gu: 'ગ્રાહક સેવા', en: 'Customer service', cost: 60 }, { s: 2, gu: 'ફૂડ સેફ્ટી + કેશ રજિસ્ટર', en: 'Food safety and point of sale', cost: 140 }, { s: 3, gu: 'IT સપોર્ટ + ક્લાઉડ', en: 'IT support and cloud', cost: 320 }, { s: 4, gu: 'ડેટા સેન્ટર ટેક્નિશિયન', en: 'Data centre technician', cost: 650 }, { s: 5, gu: 'મશીન લર્નિંગ', en: 'Machine learning', cost: 1200 }];
export const COUCH = { id: 'couch', type: { gu: 'ચંપામાસીનો સોફો', en: "Champakmasi's couch" }, area: 'Downtown', near: 'chaistall', rent: 0, deposit: 0, comfort: 1, mates: [], parking: false, wifiIncluded: false, blurb: { gu: 'મફત છે, પણ માસી સવારે પાંચ વાગ્યે ચા ઉકાળે છે.', en: 'Free, but she starts boiling chai at 5 a.m.' }, catchLine: { gu: 'પગ લાંબા કરવા હોય તો બહાર.', en: 'No room to stretch your legs.' } };
export const OURS = { id: 'ours', type: { gu: 'આપણું ઘર', en: 'Our place' }, area: 'Cathedral', near: 'cathedral', rent: 420, deposit: 420, comfort: 3, mates: ['brother', 'planner', 'gym', 'coder'], parking: true, wifiIncluded: false, blurb: { gu: 'પાંચ છોકરા, એક ફ્રિજ. ભાઈ સાથે છે એટલે ઘર જેવું લાગે.', en: 'Five guys and one fridge. Your brother lives here, so it feels like home.' }, catchLine: { gu: 'વાસણ કોણ ધોશે એ રોજનો સવાલ.', en: 'Whose turn to wash up is a daily debate.' } };
HOMES.unshift(OURS);
export const MONTHS = [['જાન્યુઆરી', 'January'], ['ફેબ્રુઆરી', 'February'], ['માર્ચ', 'March'], ['એપ્રિલ', 'April'], ['મે', 'May'], ['જૂન', 'June'], ['જુલાઈ', 'July'], ['ઑગસ્ટ', 'August'], ['સપ્ટેમ્બર', 'September'], ['ઑક્ટોબર', 'October'], ['નવેમ્બર', 'November'], ['ડિસેમ્બર', 'December']];
const round2 = v => Math.round(v * 100) / 100;
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
const avgOf = p => p.hist.length ? Math.round(p.hist.reduce((a, b) => a + b, 0) / p.hist.length) : 0;
// credit weights follow what Canadian bureaus publish: history, use, age, mix, new checks
export const WEIGHT = { p: .35, u: .3, l: .15, m: .1, n: .1 };
const NEW = () => ({ d: 0, t: 10.2, bank: null, chq: 0, sav: 0, free: 0, accts: {}, perks: {}, score: 640, cards: [], payCard: null, cred: { since: null, on: 0, bad: 0, rent: 0, hist: [], f: null, why: [] }, inq: [], od: 0, loc: null, pay: [], t4: null, slips: [], ref: 0, phoneDep: 0, home: 'ours', bonds: {}, rel: {}, chat: {}, room: {}, skill: 1, apps: [], jobs: [], bills: [], cut: {}, auto: false, plan: 45, hunger: 78, energy: 88, mood: 70, food: 2, coat: 0, suit: 0, hc: 0, meds: { bandages: 0 }, fluT: 0, inv: {}, mk: {}, gpu: { site: 'bed', g: 0, h: 0, r: 0, mode: 'rent', p: 0, live: 0, users: 0, today: 0, last: 0 }, cars: [], dirty: 0, robbed: {}, robs: 0, heist: null, tx: [], msgs: [], news: 0, ev: null, evD: -1, tube: [], best: 60 });
export const money = v => (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-CA', Math.abs(v) < 100 && v % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 });

export class Life {
  constructor(G) { this.G = G; this.load(); }
  load() {
    const d = NEW(), o = this.G.save.life;
    const s = this.s = this.G.save.life = o ? { ...d, ...o, gpu: { ...d.gpu, ...o.gpu }, accts: { ...(o.accts || {}) }, perks: { ...(o.perks || {}) }, home: o.rel ? o.home : o.home === 'couch' ? 'ours' : o.home } : d;
    s.free = num(s.free); s.score = clamp(Math.round(num(s.score, 640)), 300, 900); s.cred = { ...d.cred, ...(o?.cred || {}) }; for (const k of ['on', 'bad', 'rent']) s.cred[k] = num(s.cred[k]); s.cred.hist = Array.isArray(s.cred.hist) ? s.cred.hist : []; s.cred.why = Array.isArray(s.cred.why) ? s.cred.why : []; if (!s.cred.hist.length) s.cred.hist = [s.score];
    for (const k of ['cards', 'inq', 'pay', 'slips']) if (!Array.isArray(s[k])) s[k] = [];
    s.od = num(s.od); s.bills = (Array.isArray(s.bills) ? s.bills : []).filter(b => b && b.k !== 'card');
    if (s.job) s.jobs = [{ ...s.job, ft: true, last: s.jobLast ?? -1 }]; delete s.job; delete s.jobLast; s.jobs = (Array.isArray(s.jobs) ? s.jobs : []).filter(j => j && this.job(j.id)).slice(0, 2); s.jobs.forEach(j => this.fill(j));
    if (s.bank && s.accts[s.bank]) { const q = s.accts[s.bank]; s.chq = round2((+s.chq || 0) + (+q.chq || 0)); s.sav = round2((+s.sav || 0) + (+q.sav || 0)); s.card = round2(num(s.card) + num(q.card)); delete s.accts[s.bank]; }
    if (s.bank) s.perks[s.bank] = 1;
    for (const [k, q] of Object.entries(s.accts)) { if (!this.bankBy(k) || !q || typeof q !== 'object') { delete s.accts[k]; continue; } s.accts[k] = { chq: round2(+q.chq || 0), sav: round2(+q.sav || 0), card: round2(+q.card || 0), free: +q.free || 0 }; s.perks[k] = 1; }
    if (!s.bank) { const k = Object.keys(s.accts)[0]; if (k) { const q = s.accts[k]; s.bank = k; s.chq = q.chq; s.sav = q.sav; s.card = q.card; s.free = q.free; delete s.accts[k]; } }
    // older saves kept one card balance inside each bank account: it becomes that bank's own card
    s.cards = s.cards.filter(c => c && (c.k === 'basic' ? this.bankBy(c.bank) : CARDS.some(q => q.id === c.id))); for (const c of s.cards) for (const k of ['bal', 'min', 'stmt', 'late', 'open', 'lim', 'dep', 'cb', 'n']) c[k] = round2(num(c[k]));
    for (const id of this.acctIds()) { const a = this.acct(id), fresh = !this.basic(id), c = this.basic(id, true); if (fresh && o) { c.open = 0; if (s.cred.since === null) s.cred.since = 0; } if (a.card) { c.bal = round2(c.bal + num(a.card)); } delete a.card; } delete s.card;
    for (const [k, [, p]] of Object.entries(STOCKS)) if (!s.mk[k]) { const h = [p]; for (let i = 0; i < 40; i++) h.push(+(h.at(-1) * Math.exp(rnd(.02, -.0185))).toFixed(2)); s.mk[k] = h; }
    this.last = null; if (!o) { s.d = 0; this.msg('any'); this.makeBills(); }
  }
  // ----- calendar: every game month has seven days so rent day comes round often enough to matter
  // the date agrees with the season on the street, also when the player picked it by hand
  get cal() { return calendar(Math.max(0, YEAR.indexOf(this.G.sky?.season)) * SEASON_DAYS + this.s.d % SEASON_DAYS); }
  get dom() { return this.cal.dom; }
  get month() { return MONTHS[this.cal.month]; }
  get date() { return { gu: `${this.dom} ${this.month[0]}`, en: `${this.month[1]} ${this.dom}` }; }
  get home() { return HOMES.find(h => h.id === this.s.home) || COUCH; }
  get bank() { return this.bankBy(this.s.bank); }
  bankBy(id) { return BANKS.find(b => b.id === id); }
  acctIds() { const s = this.s; return s.bank ? [s.bank, ...Object.keys(s.accts).filter(k => k !== s.bank)] : Object.keys(s.accts); }
  acct(id) { const s = this.s; return id && id === s.bank ? s : id && s.accts[id] || null; }
  availChq() { return round2(this.acctIds().reduce((a, id) => a + Math.max(0, this.acct(id).chq), 0)); }
  totals() { return this.acctIds().reduce((t, id) => { const a = this.acct(id); return { chq: round2(t.chq + a.chq), sav: round2(t.sav + a.sav), card: t.card }; }, { chq: 0, sav: 0, card: round2(this.s.cards.reduce((a, c) => a + c.bal, 0)) }); }
  get online() { return !this.s.cut.phone || (this.G.inside?.kind === 'home' && !this.s.cut.wifi); }
  get worth() { const s = this.s, t = this.totals(); return round2(this.G.save.cash + t.chq + t.sav - t.card - (s.loc?.bal || 0) + s.cards.reduce((a, c) => a + (c.dep || 0), 0) + this.portfolio() + s.gpu.g * 500 + s.gpu.h * 9000 + s.gpu.r * 60000); }
  portfolio() { return Object.entries(this.s.inv).reduce((a, [k, q]) => a + q.n * this.s.mk[k].at(-1), 0); }
  mates() { return this.home.mates.map(id => ({ id, ...ROOMMATES[id], ...(this.G.friends?.by(id) ? { gu: this.G.friends.by(id).gu, en: this.G.friends.by(id).en } : {}) })).filter(m => m.gu); }
  // ----- money
  log(what, amt, acct, b = this.s.bank, b2) { const e = { d: this.date.en, gu: what.gu, en: what.en, a: round2(amt), k: acct }; if (b) e.b = b; if (b2) e.b2 = b2; this.s.tx.unshift(e); this.s.tx.length = Math.min(this.s.tx.length, 40); }
  earn(amt, what) { const s = this.s; amt = round2(amt); if (this.bank) { s.chq = round2(s.chq + amt); this.log(what, amt, 'chq'); this.G.hud.gain(amt, this.bank.short); this.G.sfx('coin'); } else this.G.pay(amt); this.G.persist(); }
  // ----- credit cards
  basic(bank = this.s.bank, make) { let c = this.s.cards.find(c => c.k === 'basic' && c.bank === bank); if (!c && make) { c = { id: 'basic:' + bank, k: 'basic', bank, bal: 0, lim: 0, min: 0, stmt: 0, due: null, late: 0, open: this.s.d, dep: 0, cb: 0, n: 0 }; this.s.cards.push(c); } return c || null; }
  cardBy(id) { return this.s.cards.find(c => c.id === id) || null; }
  cardInfo(c) { const q = c.k === 'basic' ? this.bankBy(c.bank) : CARDS.find(q => q.id === c.id); return c.k === 'basic' ? { gu: q.short + ' કાર્ડ', en: q.short + ' card', c: q.c, apr: 20.99, cb: 0, fee: 0 } : q; }
  cardLim(c) { return c.k === 'basic' ? this.bankLimit(c.bank) : c.lim; }
  room(c) { return c ? round2(Math.max(0, this.cardLim(c) - c.bal)) : 0; }
  cardFor(amt) { const s = this.s, main = s.bank && this.basic(s.bank); return [this.cardBy(s.payCard), main, ...s.cards].find(c => c && this.room(c) >= amt) || null; }
  charge(c, amt, what) { c.bal = round2(c.bal + amt); c.cb = round2((c.cb || 0) + amt * this.cardInfo(c).cb / 100); this.log(what, -amt, 'card', c.bank || this.s.bank); }
  settle(c, amt) { c.bal = round2(Math.max(0, c.bal - amt)); c.stmt = round2(Math.max(0, c.stmt - amt)); c.min = round2(Math.max(0, c.min - amt)); }
  // how: 'min', 'stmt' or 'all'; money comes from chequing first, then cash
  payCard(id, how = 'all') { const c = this.cardBy(id); if (!c) return 0; let amt = round2(how === 'min' ? c.min : how === 'stmt' ? c.stmt : c.bal); amt = round2(Math.min(amt, c.bal, this.availChq() + Math.max(0, this.G.save.cash))); if (!(amt > 0) || !this.spend(amt, { gu: 'કાર્ડ ચૂકવણી', en: 'Card payment' }, { nocard: true })) { this.G.hud.note({ gu: 'ભરવા જેટલા પૈસા નથી', en: 'Nothing to pay with' }, 'warn'); return 0; } this.settle(c, amt); this.G.hud.money(); this.G.persist(); return amt; }
  income() { return round2(this.s.pay.reduce((a, p) => a + (p.d > this.s.d - 7 ? p.v : 0), 0)); }
  get age() { return this.s.cred.since === null ? 0 : this.s.d - this.s.cred.since; }
  cardWhy(q) { const s = this.s, w = []; if (this.cardBy(q.id)) w.push({ gu: 'આ કાર્ડ તારી પાસે છે', en: 'You already have this card' }); if (s.score < q.score) w.push({ gu: `સ્કોર ${q.score}+ જોઈએ`, en: `Needs a ${q.score}+ score` }); if (this.income() < q.income) w.push({ gu: `અઠવાડિયે ${money(q.income)} પગાર જોઈએ`, en: `Needs ${money(q.income)} pay a week` }); if (this.age < q.age) w.push({ gu: `${q.age} દિવસની ક્રેડિટ હિસ્ટ્રી જોઈએ`, en: `Needs ${q.age} days of credit history` }); if (q.bank && !s.bank) w.push({ gu: 'બેંક ખાતું જોઈએ', en: 'Needs a bank account' }); if (q.dep && this.availChq() + this.G.save.cash < q.dep) w.push({ gu: `${money(q.dep)} ડિપોઝિટ જોઈએ`, en: `Needs a ${money(q.dep)} deposit` }); if (s.inq.length >= 4) w.push({ gu: 'હમણાં બહુ અરજીઓ થઈ છે', en: 'Too many recent applications' }); return w; }
  inquiry() { this.s.inq.push(this.s.d); this.s.score = Math.max(300, this.s.score - 5); }
  applyCard(id) {
    const s = this.s, q = CARDS.find(q => q.id === id); if (!q || this.cardBy(id)) return false; const why = this.cardWhy(q); this.inquiry();
    if (why.length || q.dep && !this.spend(q.dep, { gu: 'કાર્ડ ડિપોઝિટ', en: 'Card deposit' }, { nocard: true })) { this.G.hud.note({ gu: `અરજી નામંજૂર: ${why[0]?.gu || ''}`, en: `Declined: ${why[0]?.en || ''}` }, 'bad'); this.G.persist(); return false; }
    s.cards.push({ id, bal: 0, lim: q.dep ? q.lim : Math.round(q.lim * clamp((s.score - 500) / 200, .6, 1.5) / 50) * 50, min: 0, stmt: 0, due: null, late: 0, open: s.d, dep: q.dep || 0, cb: 0, n: 0 }); if (s.cred.since === null) s.cred.since = s.d; this.G.hud.note({ gu: `${q.gu} મંજૂર!`, en: `${q.en} approved!` }, 'ok'); this.G.sfx('bell'); this.G.persist(); return true;
  }
  closeCard(id) { const s = this.s, c = this.cardBy(id); if (!c || c.k === 'basic') return false; if (c.bal > 0) { this.G.hud.note({ gu: 'પહેલાં કાર્ડ ભરી દે', en: 'Pay the balance first' }, 'bad'); return false; } s.cards = s.cards.filter(q => q !== c); if (s.payCard === id) s.payCard = null; if (c.dep) this.earn(c.dep, { gu: 'કાર્ડ ડિપોઝિટ પાછી', en: 'Card deposit returned' }); this.G.persist(); return true; }
  // ----- overdraft and line of credit
  overdraft(on) { const s = this.s; if (on) { if (!s.bank || s.score < 600) return false; if (!s.od) { this.inquiry(); s.od = 500; } } else if (s.chq >= 0) s.od = 0; else return false; this.G.persist(); return true; }
  openLoc() { const s = this.s; if (s.loc || !s.bank || s.score < 700) return false; this.inquiry(); s.loc = { lim: Math.round((s.score - 640) * 40 / 100) * 100, bal: 0 }; this.G.persist(); return true; }
  drawLoc(amt) { const s = this.s, l = s.loc; if (!l || !s.bank) return 0; amt = round2(Math.min(amt, l.lim - l.bal)); if (!(amt > 0)) return 0; l.bal = round2(l.bal + amt); this.earn(amt, { gu: 'લાઇન ઑફ ક્રેડિટ', en: 'Line of credit advance' }); return amt; }
  repayLoc(amt) { const s = this.s, l = s.loc; if (!l) return 0; amt = round2(Math.min(amt, l.bal, this.availChq() + Math.max(0, this.G.save.cash))); if (!(amt > 0) || !this.spend(amt, { gu: 'લાઇન ઑફ ક્રેડિટ ભરી', en: 'Line of credit payment' }, { nocard: true })) return 0; l.bal = round2(l.bal - amt); this.G.persist(); return amt; }
  setRent(on) { this.s.cred.rent = on ? 1 : 0; this.G.persist(); }
  // ----- the score
  factors() {
    const s = this.s, c = s.cred, lim = s.cards.reduce((a, q) => a + this.cardLim(q), 0) + (s.loc?.lim || 0), bal = s.cards.reduce((a, q) => a + q.bal, 0) + (s.loc?.bal || 0), use = lim ? bal / lim : null;
    const ages = s.cards.map(q => s.d - q.open), age = ages.length ? ages.reduce((a, b) => a + b, 0) / ages.length : this.age;
    const kinds = (s.cards.length ? 1 : 0) + (s.loans?.length ? 1 : 0) + (s.loc ? 1 : 0) + (c.rent ? 1 : 0);
    return { use, age: Math.round(age), kinds, checks: s.inq.length, p: clamp(.78 + Math.min(c.on, 20) * .011 - c.bad * .2, 0, 1), u: use === null ? .5 : use < .1 ? 1 : use < .3 ? .85 : use < .5 ? .6 : use < .75 ? .35 : .1, l: clamp(.2 + .8 * age / 84, 0, 1), m: clamp(.3 + kinds * .25, 0, 1), n: clamp(1 - s.inq.length * .2, 0, 1) };
  }
  target() { const f = this.factors(); return Math.round(300 + 600 * Object.entries(WEIGHT).reduce((a, [k, w]) => a + f[k] * w, 0)); }
  rescore() {
    const s = this.s, c = s.cred; for (const q of s.loans || []) { const miss = num(q.miss); c.bad += Math.max(0, miss - num(q.seen)); q.seen = miss; }
    const f = this.factors(), old = s.score; s.score = clamp(old + clamp(this.target() - old, -25, 25), 300, 900);
    c.why = Object.keys(WEIGHT).filter(k => c.f && Math.abs(f[k] - c.f[k]) >= .03).map(k => ({ k, up: f[k] > c.f[k] ? 1 : 0 })); c.f = { p: f.p, u: f.u, l: f.l, m: f.m, n: f.n }; c.hist.push(s.score); while (c.hist.length > 6) c.hist.shift(); c.bad = round2(c.bad * .93);
    if (s.phoneDep && s.score >= 700) { this.earn(s.phoneDep, { gu: 'ફોન ડિપોઝિટ પાછી', en: 'Phone deposit returned' }); s.phoneDep = 0; }
  }
  // monthly statements, interest, cash back and account charges
  statements() {
    const s = this.s; for (const c of [...s.cards]) {
      const I = this.cardInfo(c), carried = c.stmt; if (carried > 0) { const it = round2(carried * I.apr / 1200); c.bal = round2(c.bal + it); this.log({ gu: `${I.gu} વ્યાજ`, en: `${I.en} interest` }, -it, 'card', c.bank || s.bank); }
      c.n++; if (I.fee && c.n % 12 === 0) c.bal = round2(c.bal + I.fee);
      if (c.cb > 0) { const back = round2(Math.min(c.cb, c.bal)); if (back > 0) { c.bal = round2(c.bal - back); c.cb = round2(c.cb - back); this.log({ gu: 'કૅશબૅક', en: 'Cash back' }, back, 'card', c.bank || s.bank); } }
      if (c.k !== 'basic' && !c.dep) c.lim = Math.max(c.lim, c.bal, c.late ? c.lim : Math.round(CARDS.find(q => q.id === c.id).lim * clamp((s.score - 500) / 200, .6, 1.5) / 50) * 50);
      c.stmt = c.bal; c.min = c.bal > 0 ? round2(Math.min(c.bal, Math.max(10, Math.ceil(c.bal * .03)))) : 0; c.due = c.bal > 0 ? s.d + 5 : null;
      if (c.due) this.G.hud.note({ gu: `${I.gu}નું સ્ટેટમેન્ટ: ${money(c.stmt)}, ૫ દિવસમાં ભરો`, en: `${I.en} statement: ${money(c.stmt)}, due in 5 days` }, 'warn');
    }
    if (s.od && s.bank && s.chq < 0) { const it = round2(-s.chq * .21 / 12); s.chq = round2(s.chq - it); this.log({ gu: 'ઓવરડ્રાફ્ટ વ્યાજ', en: 'Overdraft interest' }, -it, 'chq'); }
    if (s.loc?.bal) s.loc.bal = round2(s.loc.bal + s.loc.bal * .0999 / 12);
  }
  cardDays() {
    const s = this.s; for (const c of s.cards) {
      if (!c.due) continue; const I = this.cardInfo(c);
      if (s.auto && s.d >= c.due && c.stmt > 0 && this.availChq() >= c.stmt) this.payCard(c.id, 'stmt');
      if (s.d <= c.due) continue;
      if (c.min > 0) { c.late++; c.bal = round2(c.bal + 35); s.cred.bad += 1; this.G.hud.note({ gu: `${I.gu}: ચૂકવણી ચૂકી ગયા, $35 લેટ ફી`, en: `${I.en}: payment missed, $35 late fee` }, 'bad'); } else s.cred.on++;
      c.due = null; c.min = 0;
    }
  }
  // can a landlord approve you, and do they want a second deposit?
  approval(h) { const need = h.rent >= 900 ? 660 : h.rent >= 600 ? 620 : 0, sc = this.s.score; return { need, ok: !need || sc >= need - 60, extra: need && sc < need ? h.deposit : 0 }; }
  can(amt) { amt = round2(amt); return this.availChq() + Math.max(0, this.G.save.cash) >= amt || !!(this.bank && this.s.chq + this.s.od >= amt) || !!this.cardFor(amt); }
  bankLimit(id = this.s.bank) { const b = this.bankBy(id); return b ? Math.round(b.lim * clamp((this.s.score - 520) / 130, .3, 3) / 50) * 50 : 0; }
  get limit() { return this.bankLimit(this.s.bank); }
  spend(amt, what, o = {}) { // chosen card, main chequing, other chequing accounts, cash, overdraft, then any card
    const s = this.s, G = this.G; if (amt <= 0) return true; amt = round2(amt);
    const byCard = c => { this.charge(c, amt, what); G.hud.gain(-amt, 'Credit'); };
    const chosen = !o.nocard && !/loan|rent|deposit|bail|line of credit/i.test(what?.en || '') && this.cardBy(s.payCard);
    const mainChq = s.bank ? Math.max(0, s.chq) : 0, otherIds = Object.keys(s.accts).filter(id => id !== s.bank && s.accts[id].chq > 0), allChq = this.availChq(), cash = Math.max(0, G.save.cash);
    const draw = () => { let rem = amt; const used = []; const take = (id, a) => { const d = round2(Math.min(Math.max(0, a.chq), rem)); if (d <= 0) return; a.chq = round2(a.chq - d); rem = round2(rem - d); this.log(what, -d, 'chq', id); used.push(id); }; if (mainChq > 0) take(s.bank, s); for (const id of otherIds) { if (rem <= 0) break; take(id, s.accts[id]); } return { rem, used }; };
    let c;
    if (chosen && this.room(chosen) >= amt) byCard(chosen);
    else if (mainChq >= amt) { s.chq = round2(s.chq - amt); this.log(what, -amt, 'chq'); G.hud.gain(-amt, this.bank.short); }
    else if (allChq >= amt) { const { used } = draw(); G.hud.gain(-amt, used.length > 1 ? 'Banks' : this.bankBy(used[0])?.short || ''); }
    else if (cash >= amt) G.pay(-amt);
    else if (round2(allChq + cash) >= amt) { const { rem } = draw(); if (rem > 0) G.pay(-rem); }
    else if (this.bank && s.od && round2(s.chq + s.od) >= amt) { s.chq = round2(s.chq - amt); this.log(what, -amt, 'chq'); G.hud.gain(-amt, this.bank.short); }
    else if (!o.nocard && (c = this.cardFor(amt))) byCard(c);
    else { G.sfx('mission_fail'); G.hud.note({ gu: 'પૈસા ઓછા પડ્યા, બકા!', en: 'Not enough money.' }, 'bad'); return false; }
    G.persist(); return true;
  }
  open(id, makeMain = false) {
    const s = this.s, B = this.bankBy(id); if (!B) return false;
    if (this.acct(id)) { if (makeMain && s.bank !== id) return this.switchBank(id); return false; }
    const first = !s.perks[id], free = first && id === 'scotia' ? 2 : 0;
    if (first) { s.perks[id] = 1; s.score = Math.min(900, s.score + 10); }
    if (!s.bank) { s.bank = id; s.chq = 0; s.sav = 0; s.free = free; }
    else if (makeMain) { s.accts[s.bank] = { chq: s.chq, sav: s.sav, free: s.free }; s.bank = id; s.chq = 0; s.sav = 0; s.free = free; }
    else { s.accts[id] = { chq: 0, sav: 0, free }; }
    this.basic(id, true); if (s.cred.since === null) s.cred.since = s.d;
    this.G.hud.money(); this.G.hud.note({ gu: `${B.name}માં ખાતું ખૂલી ગયું`, en: `${B.name} account opened` }, 'ok'); this.G.sfx('bell'); this.G.persist(); return true;
  }
  switchBank(id) {
    const s = this.s; if (!id || s.bank === id || !s.accts[id]) return false;
    const next = s.accts[id];
    if (s.bank) s.accts[s.bank] = { chq: s.chq, sav: s.sav, free: s.free };
    delete s.accts[id]; s.bank = id; s.chq = next.chq; s.sav = next.sav; s.free = next.free || 0;
    this.G.hud.money(); this.G.hud.note({ gu: `${this.bank.short} હવે મુખ્ય ખાતું છે`, en: `${this.bank.short} is now your main account` }, 'ok'); this.G.persist(); return true;
  }
  close(id = this.s.bank) {
    const s = this.s, G = this.G, a = this.acct(id), B = this.bankBy(id); if (!a || !B) return false;
    const owe = this.basic(id)?.bal || 0; if (owe > 0) { G.hud.note({ gu: `પહેલાં ${B.short}નું કાર્ડ ભરી દે (${money(owe)})`, en: `Pay off your ${B.short} card first (${money(owe)})` }, 'bad'); return false; }
    const net = round2(a.chq + a.sav);
    if (net < 0) { G.hud.note({ gu: `પહેલાં ${B.short}નો ઓવરડ્રાફ્ટ ભર (${money(-net)})`, en: `Cover the ${B.short} overdraft first (${money(-net)})` }, 'bad'); return false; }
    const wasMain = s.bank === id, others = this.acctIds().filter(k => k !== id);
    if (others.length) {
      if (wasMain) { const n = s.accts[others[0]]; delete s.accts[others[0]]; s.bank = others[0]; s.chq = n.chq; s.sav = n.sav; s.free = n.free || 0; }
      else delete s.accts[id];
      s.chq = round2(s.chq + net);
      if (net > 0) this.log({ gu: `${B.short} ખાતું બંધ`, en: `Closed ${B.short} account` }, net, 'chq', s.bank);
      G.hud.note({ gu: `${B.short} ખાતું બંધ થયું${net > 0 ? `. ${money(net)} ${this.bank.short}માં ગયા` : ''}`, en: `${B.short} closed${net > 0 ? `. ${money(net)} moved to ${this.bank.short}` : ''}` }, 'ok');
    } else {
      s.bank = null; s.chq = 0; s.sav = 0; s.free = 0; s.accts = {}; s.od = 0;
      if (net > 0) G.save.cash = round2(G.save.cash + net);
      G.hud.note({ gu: `${B.short} ખાતું બંધ થયું${net > 0 ? `. ${money(net)} રોકડા મળ્યા` : ''}`, en: `${B.short} closed${net > 0 ? `. ${money(net)} moved to cash` : ''}` }, 'ok');
    }
    const gone = this.basic(id); if (gone) { s.cards = s.cards.filter(c => c !== gone); if (s.payCard === gone.id) s.payCard = null; }
    G.hud.money(); G.sfx('bell'); G.persist(); return true;
  }
  move(from, to, amt, fromBank = this.s.bank, toBank = fromBank) {
    const G = this.G, fa = from === 'cash' ? null : this.acct(fromBank), ta = to === 'cash' ? null : this.acct(toBank);
    if (from !== 'cash' && !fa || to !== 'cash' && !ta) return 0;
    if (from === to && (from === 'cash' || fromBank === toBank)) return 0;
    if (from === 'card' && to === 'card') return 0;
    const srcBal = round2(Math.max(0, from === 'cash' ? G.save.cash : from === 'card' ? this.room(this.basic(fromBank, true)) : fa[from]));
    const maxTo = to === 'card' ? round2(Math.max(0, this.basic(toBank, true).bal)) : 1e15;
    if (amt === 'all') amt = round2(Math.min(srcBal, maxTo));
    else {
      amt = round2(+amt);
      if (!(amt > 0)) return 0;
      if (amt > srcBal) { G.hud.note({ gu: 'આટલા પૈસા નથી', en: 'Not enough balance' }, 'bad'); return 0; }
      if (to === 'card' && amt > maxTo) { G.hud.note({ gu: 'કાર્ડ કરતાં વધારે રકમ છે', en: 'Amount exceeds card balance' }, 'bad'); return 0; }
    }
    if (!(amt > 0)) return 0;
    const add = (k, a, v, bank) => { if (k === 'cash') G.save.cash = round2(G.save.cash + v); else if (k === 'card') { const c = this.basic(bank, true); if (v > 0) this.settle(c, v); else c.bal = round2(c.bal - v); } else a[k] = round2(a[k] + v); };
    add(from, fa, -amt, fromBank); add(to, ta, amt, toBank);
    const lbGu = { cash: 'રોકડ', chq: 'ચેકિંગ', sav: 'બચત', card: 'કાર્ડ' }, lbEn = { cash: 'Cash', chq: 'chequing', sav: 'savings', card: 'card' };
    const cross = from !== 'cash' && to !== 'cash' && fromBank !== toBank, fb = cross ? this.bankBy(fromBank).short + ' ' : '', tb = cross ? this.bankBy(toBank).short + ' ' : '';
    const gu = cross ? `${fb}${lbGu[from]} → ${tb}${lbGu[to]}` : 'ટ્રાન્સફર', en = cross ? `${fb}${lbEn[from]} → ${tb}${lbEn[to]}` : `${lbEn[from][0].toUpperCase() + lbEn[from].slice(1)} to ${lbEn[to]}`;
    this.log({ gu, en }, cross ? -amt : (to === 'chq' || to === 'sav' ? amt : -amt), 'chq', from !== 'cash' ? fromBank : toBank, cross ? toBank : undefined);
    G.hud.money(); G.persist(); return amt;
  }
  // ----- bills
  amount(k) { const s = this.s, h = this.home, n = h.mates.length + 1, u = s.gpu; if (k === 'rent') return h.rent; if (h.id === 'couch' && /wifi|power|gas/.test(k)) return 0; if (k === 'wifi') return h.wifiIncluded ? 0 : Math.round(84 / n); if (k === 'phone') return s.plan; if (k === 'power') return Math.round((52 + h.comfort * 14) / n + (u.site === 'bed' ? (u.g * UNITS.g.kw) * 60 : 0)); if (k === 'gas') return Math.round((70 + h.comfort * 22) / n); if (k === 'sgi') return s.cars.reduce((a, c) => a + 40 + Math.round(VEHICLES[c].topSpeed), 0); if (k === 'card') return round2(s.cards.reduce((a, c) => a + c.min, 0)); if (k === 'colo') return SITES[u.site].rent; return 0; }
  makeBills() { const s = this.s; for (const [k, b] of Object.entries(BILL)) { const due = s.d + 2; if (k === 'card' || due % 7 !== b.day || due < 7 && k !== 'phone') continue; const a = this.amount(k); if (a > 0 && !s.bills.some(q => q.k === k && q.due === due)) s.bills.push({ k, a, due, fee: 0 }); } }
  payBill(i) { const s = this.s, b = s.bills[i]; if (!b) return; const t = b.a + b.fee; if (!this.spend(t, { gu: BILL[b.k].gu, en: `${BILL[b.k].who} · ${BILL[b.k].en}` })) return false; s.bills.splice(i, 1); if (b.k === 'rent' && s.cred.rent && s.d <= b.due) s.cred.on++; if (s.cut[b.k] && !s.bills.some(q => q.k === b.k && q.due < s.d)) { delete s.cut[b.k]; const dep = b.k === 'phone' && !s.phoneDep ? s.score < 560 ? 100 : s.score < 660 ? 50 : 0 : 0; if (dep && this.can(dep) && this.spend(dep, { gu: 'ફોન ડિપોઝિટ', en: 'Phone plan deposit' })) s.phoneDep = dep; this.G.hud.note({ gu: `${BILL[b.k].gu} પાછું ચાલુ`, en: `${BILL[b.k].en} is back on` }, 'ok'); } this.G.sfx('coin'); this.G.persist(); return true; }
  owing() { return this.s.bills.reduce((a, b) => a + b.a + b.fee, 0); }
  newDay() {
    this.G.hustle?.day();
    const s = this.s, G = this.G; s.d++; s.gpu.last = s.gpu.today; s.gpu.today = 0; s.hunger = Math.max(0, s.hunger - 4); this.makeBills(); if (s.auto) for (let i = s.bills.length - 1; i >= 0; i--) if (s.bills[i].due <= s.d && this.availChq() >= s.bills[i].a + s.bills[i].fee) this.payBill(i);
    if (s.d % 7 === 0) { for (const id of this.acctIds()) { const a = this.acct(id), B = this.bankBy(id); if (!B) continue; const f = a.free > 0 ? (a.free--, 0) : B.fee; if (f) { a.chq = round2(a.chq - f); this.log({ gu: `${B.short} મહિનાની ફી`, en: `${B.short} monthly fee` }, -f, 'chq', id); } const it = Math.round(a.sav * B.rate) / 100; if (it) { a.sav = round2(a.sav + it); this.log({ gu: `${B.short} વ્યાજ`, en: `${B.short} savings interest` }, it, 'sav', id); } if (a.chq < -(id === s.bank ? s.od : 0)) s.cred.bad += .4; } this.statements(); }
    this.cardDays(); s.inq = s.inq.filter(d => { if (s.d - d < 30) return true; s.score = Math.min(900, s.score + 5); return false; }); s.pay = s.pay.filter(p => p.d > s.d - 7); if (s.d % 7 === 0) this.rescore();
    for (const b of s.bills) { const l = s.d - b.due; if (l === 0) { G.hud.note({ gu: `આજે ${BILL[b.k].gu} ભરવાનું છે: ${money(b.a)}`, en: `${BILL[b.k].en} is due today: ${money(b.a)}` }, 'warn'); if (b.k === 'rent') this.msg('rentdue'); } if (l > 0) { if (l === 1) { b.fee = Math.max(10, Math.round(b.a * .05)); if (b.k === 'rent') this.msg('late'); s.cred.bad += b.k === 'rent' ? .5 : .25; s.score = Math.max(300, s.score - 8); } if (l === 2 && b.k !== 'rent') { s.cut[b.k] = 1; G.hud.note({ gu: `${BILL[b.k].gu} કપાઈ ગયું!`, en: `${BILL[b.k].en} was cut off` }, 'bad'); } if (l >= 5 && b.k === 'rent') { this.evict(); break; } } }
    if (this.home.mates.length && s.evD !== s.d && Math.random() < .6) { s.ev = pick(EVENTS).id; s.evD = s.d; } for (const id of this.home.mates) s.bonds[id] = clamp((s.bonds[id] ?? 50) - 1, 0, 100); if (Math.random() < .45) this.msg(G.save.cash + this.availChq() < 40 ? 'broke' : this.worth > 20000 ? 'rich' : pick(['morning', 'any'])); s.news++; this.workDay(); G.showroom?.day(); G.persist();
  }
  evict() { const s = this.s; this.G.hud.big({ gu: 'ઘર ખાલી કરો!', en: 'Evicted!' }, this.G.hud.t({ gu: 'ભાડું ન ભર્યું એટલે સામાન બહાર. માસીનો સોફો તો છે જ.', en: 'Five days late. At least there is still the couch.' }, ' · '), true); s.home = 'couch'; s.bills = s.bills.filter(b => !/rent|wifi|power|gas/.test(b.k)); s.score = Math.max(300, s.score - 25); s.cred.bad += 1.5; s.ev = null; s.mood -= 25; if (this.G.inside?.kind === 'home') this.G.leave(); this.spots = null; }
  msg(when) { if (this.G.calls?.real) return; const renting = this.s.home !== 'couch', mates = this.mates().map(m => m.en.split(' ')[0]), l = MESSAGES.filter(m => m.when === when && (renting || !/landlord/i.test(m.from.en)) && (!/room-?mate/i.test(m.from.en) || mates.some(n => m.from.en.includes(n)))); if (!l.length) return; const m0 = pick(l), m = { from: m0.from, text: fit(m0.text, this.G) }; this.s.msgs.unshift({ f: m.from, t: { gu: m.text.gu, en: m.text.en }, d: this.date.en, h: this.G.sky?.time || 10, u: 1 }); this.s.msgs.length = Math.min(30, this.s.msgs.length); if (!this.G.demo && this.G.hud) { this.G.hud.note({ gu: `${m.from.gu}: ${m.text.gu}`, en: `${m.from.en}: ${m.text.en}` }, 'msg'); this.G.sfx('phone'); } }
  // ----- the clock
  tick(dt) {
    const s = this.s, G = this.G, t = G.sky.time; if (this.last === null) { this.last = t; this.hr = Math.floor(t); return; } let dh = t - this.last; if (dh < -1) { this.newDay(); dh += 24; } this.last = t; s.t = t; if (dh <= 0) return; if (s.jail) G.lifeui.jailTick(dh); const away = dh > 1.5; const run = !G.player.car && Math.hypot(G.player.vx, G.player.vz) > 4;
    s.hunger = clamp(s.hunger - dh * (run ? 5 : 2.6) * (away ? .4 : 1), 0, 100); s.energy = clamp(s.energy - dh * (run ? 6 : 2.9) * (away ? 0 : 1), 0, 100); s.mood = clamp(s.mood + dh * (s.hunger < 20 || s.energy < 15 ? -3 : (this.home.comfort - 2) * .18), 0, 100); if (s.hunger <= 0) G.player.hp -= dh * 6;
    this.acc = (this.acc || 0) + dh; while (this.acc >= 1) { this.acc--; this.hour(); }
    for (const a of s.apps) if (a.st === 'sent' && s.d * 24 + t >= a.at) { const j = JOBS.find(j => j.id === a.id), p = .62 + (s.skill - j.skill) * .22; if ((s.rec || 0) < 4 && j.skill <= s.skill && Math.random() < p - (s.rec >= 1.5 ? .3 : 0) + (a.n || 0) * .2) { a.st = 'interview'; this.G.hud.note({ gu: `${j.employer}: ઇન્ટરવ્યુ માટે આવો!`, en: `${j.employer} wants to interview you` }, 'ok'); G.sfx('phone'); } else { a.st = 'no'; if (s.rec >= 1.5) G.hud.note({ gu: `${j.employer}: પોલીસ રેકોર્ડને લીધે ના પાડી`, en: `${j.employer} turned you down after a police record check` }, 'bad'); this.msg('rejected'); } }
    this.warnT = (this.warnT || 0) - dt; if (this.warnT < 0 && !G.talk) { if (s.hunger < 18) { this.warnT = 70; G.hud.note({ gu: 'પેટમાં બિલાડાં બોલે છે. કંઈ ખાઈ લે!', en: 'You are starving. Eat something.' }, 'warn'); } else if (s.energy < 14) { this.warnT = 70; G.hud.note({ gu: 'આંખો ઘેરાય છે. ઘેર જઈને ઊંઘ.', en: 'You are exhausted. Go home and sleep.' }, 'warn'); } }
  }
  hour() {
    const s = this.s, u = s.gpu; for (const [k, [, base, v]] of Object.entries(STOCKS)) { const h = s.mk[k], p = h.at(-1); h.push(+Math.max(base * .15, p * Math.exp((v > .05 && Math.random() < .035 ? rnd(.85, -.75) : 0) + (rnd(1, -1) + rnd(1, -1)) * v + .0002 + Math.log(base / p) * .002)).toFixed(2)); if (h.length > 60) h.shift(); }
    this.gpuP = clamp((this.gpuP || 1) * Math.exp(rnd(.06, -.06)) + (1 - (this.gpuP || 1)) * .06, .55, 1.7); const raw = u.g * UNITS.g.hr + u.h * UNITS.h.hr + u.r * UNITS.r.hr; if (raw && !s.cut.wifi && !s.cut.power && !s.cut.colo) { if (u.mode === 'rent') { const e = raw * this.gpuP; if (this.bank) s.chq += e; else this.G.save.cash += e; u.today += e; this.G.hud.money(); } else if (!u.live) { trainHour(u, raw, UNITS); if (u.p >= 100) { this.G.hud.note({ gu: 'મોડેલ તૈયાર! ફોનમાં જઈ લોન્ચ કર.', en: 'Your model is trained. Launch it from the phone.' }, 'ok'); u.mode = 'rent'; } } }
    if (u.live) { const cap = 400 + raw * 160; u.users = Math.max(20, Math.round(u.users + (cap - u.users) * .05 * rnd(1.3, .4))); const e = u.users * .011; if (this.bank) s.chq += e; else this.G.save.cash += e; u.today += e; }
    s.best = Math.max(s.best, this.worth);
  }
  pass(h) { const G = this.G; let n = G.sky.time + h; while (n >= 24) { G.sky.time = 23.99; this.tick(0); n -= 24; G.sky.time = 0; this.tick(0); } G.sky.time = n; this.tick(0); }
  eat(h, m = 2) { const s = this.s; s.hunger = clamp(s.hunger + h, 0, 100); s.mood = clamp(s.mood + m, 0, 100); }
  sleep() { const s = this.s, c = this.home.comfort, wake = 7, h = (wake - this.G.sky.time + 24) % 24 || 24, n = h < 4 ? h + 0 : h; this.pass(n); const q = (s.cut.power || s.cut.gas ? .55 : 1) * (.7 + c * .08); s.energy = clamp(s.energy + n * 13 * q, 0, 100); s.mood = clamp(s.mood + (c - 2) * 3, 0, 100); this.G.player.hp = 100; this.G.player.warm = s.cut.gas ? 55 : 100; this.G.persist(); return n; }
  // ----- homes on real residential streets (the exact house is chosen by the game, not a real listing)
  spot(id) { const G = this.G; this.spots ||= {}; if (this.spots[id]) return this.spots[id]; const h = HOMES.find(q => q.id === id) || COUCH, p = G.places[h.near], k = HOMES.indexOf(h); const L = G.M.blds.filter(b => (b.k === 0 || b.k === 3) && b.r > 4 && b.r < 18 && Math.hypot(b.x - p.x, b.z - p.z) < 520).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); const o0 = 4 + Math.floor(hash(k, 7) * 26); for (let i = 0; i < L.length; i++) { const d = this.door(L[(o0 + i) % L.length]); if (d) return this.spots[id] = d; } return this.spots[id] = { x: p.x, z: p.z, yaw: p.yaw, st: '' }; }
  door(b) { const G = this.G, p = b.p, n = p.length / 2, j = (b.f + 1) % n, x0 = p[b.f * 2], z0 = p[b.f * 2 + 1], dx = p[j * 2] - x0, dz = p[j * 2 + 1] - z0, l = Math.hypot(dx, dz), t = b.k === 0 ? .3 + hash(b.z, b.x, 3) * .4 : .5, nx = dz / l, nz = -dx / l, x = x0 + dx * t + nx * 2.4, z = z0 + dz * t + nz * 2.4; if (l < 3 || G.walls.push({ x, z }, .5)) return null; const q = G.roads.near(x, z, e => e.n >= 0 && e.c <= 3); if (!q || q.d > 45) return null; return { x, z, yaw: Math.atan2(nx, nz), st: G.M.names[q.e.n], rx: q.x, rz: q.z }; }
  moveIn(h) { const s = this.s, A = this.approval(h); if (!A.ok) { this.G.hud.note({ gu: `ક્રેડિટ સ્કોર ${A.need} જોઈએ, મકાનમાલિકે ના પાડી`, en: `The landlord wants a ${A.need} credit score` }, 'bad'); return false; } if (!this.spend(h.rent + h.deposit + A.extra, { gu: 'પહેલું ભાડું + ડિપોઝિટ', en: `First rent and deposit · ${h.area}` })) return false; if (this.home.deposit) this.earn(Math.round(this.home.deposit * .8), { gu: 'જૂની ડિપોઝિટ પાછી', en: 'Old deposit returned' }); s.home = h.id; s.bills = s.bills.filter(b => !/rent|wifi|power|gas/.test(b.k)); delete s.cut.wifi; delete s.cut.power; delete s.cut.gas; for (const m of h.mates) s.bonds[m] = 50; s.mood = clamp(s.mood + 15, 0, 100); s.ev = null; this.msg('newhome'); this.G.hud.big({ gu: 'નવું ઘર!', en: 'New home!' }, `${h.area} · ${money(h.rent)}`); this.G.sfx('mission_pass'); this.G.persist(); return true; }
  // ----- work
  // At most two jobs at once, and only one of them can be full-time. Full-time is an eight-hour shift, part-time is four.
  job(id = this.s.jobs[0]?.id) { return JOBS.find(j => j.id === id); }
  post(id) { return this.s.jobs.find(j => j.id === id); }
  get ft() { return this.s.jobs.find(j => j.ft); }
  get due() { return this.s.jobs.find(j => j.last !== this.s.d); }
  wage(id = this.s.jobs[0]?.id) { const q = this.job(id); return q ? round2(q.wage * (this.post(id)?.up || 1)) : 0; }
  // older saves got 6% every five shifts; that raise is kept as the starting multiplier
  fill(p) { p.n = num(p.n); p.perf = clamp(num(p.perf, 60), 0, 100); p.last = num(p.last, -1); p.rank = clamp(num(p.rank) | 0, 0, 4); p.up = num(p.up) || round2(1 + Math.floor(p.n / 5) * .06); p.hist = Array.isArray(p.hist) ? p.hist.filter(Number.isFinite).slice(-8) : []; p.streak = num(p.streak); p.miss = num(p.miss); p.warn = clamp(num(p.warn), 0, 2); p.rel = clamp(num(p.rel, 50), 0, 100); p.since = num(p.since, p.n); p.mn = num(p.mn); p.eom = num(p.eom); p.bad = num(p.bad); p.good = num(p.good); p.log = Array.isArray(p.log) ? p.log : []; return p; }
  avg(p) { return avgOf(p); }
  title(id) { return LADDERS[id]?.[this.post(id)?.rank || 0] || this.job(id)?.title; }
  note(p, o) { p.log.unshift({ d: this.date.en, gu: o.gu, en: o.en }); p.log.length = Math.min(p.log.length, 8); }
  ready(p) { return p.rank < 4 && !p.warn && p.n - p.since >= PROMO.need[p.rank] && avgOf(p) >= PROMO.min[p.rank]; }
  sms(f, t) { this.s.msgs.unshift({ f, t, d: this.date.en, h: this.G.sky?.time || 10, u: 1 }); this.s.msgs.length = Math.min(30, this.s.msgs.length); }
  workDay() {
    const s = this.s, G = this.G;
    for (const j of [...s.jobs]) if (s.d - j.last > 4) { j.perf -= 20; j.miss++; j.streak = 0; if (j.perf < 0) { G.hud.note({ gu: `કામે ન જવાથી ${this.job(j.id).employer}ની નોકરી ગઈ`, en: `You lost the ${this.job(j.id).employer} job for not showing up` }, 'bad'); this.quit(j.id); } }
    if (s.d % 7 === 0) for (const p of s.jobs) { if (p.mn >= 2 && avgOf(p) >= 85) { const v = 40 + p.rank * 20, e = this.job(p.id).employer; p.eom++; this.note(p, { gu: 'મહિનાનો શ્રેષ્ઠ કર્મચારી', en: 'Employee of the month' }); this.earn(v, { gu: `બોનસ · ${e}`, en: `Bonus · ${e}` }); G.hud.note({ gu: `${e}: તું મહિનાનો શ્રેષ્ઠ કર્મચારી! +${money(v)}`, en: `${e}: you are employee of the month! +${money(v)}` }, 'ok'); } p.mn = 0; }
    if (s.d % (SEASON_DAYS * 4) === 0 && s.t4?.inc > 0) { s.slips.unshift({ y: 2025 + s.d / (SEASON_DAYS * 4), ...s.t4 }); s.slips.length = Math.min(s.slips.length, 3); s.t4 = null; this.sms({ gu: 'CRA', en: 'CRA' }, { gu: 'તારી T4 સ્લિપ આવી ગઈ છે. Indeed ઍપમાં જો.', en: 'Your T4 slip is ready. See it in the jobs app.' }); }
  }
  review(id, pts) { // pts: what the three answers were worth, 0 to 9
    const p = this.post(id), j = this.job(id); if (!p || !this.ready(p)) return null; const total = pts + (avgOf(p) - PROMO.min[p.rank]) / 6 + (p.rel - 50) / 25;
    if (total < 5) { p.since = p.n - PROMO.need[p.rank] + 3; this.note(p, { gu: 'રિવ્યૂ: હજી થોડી મહેનત', en: 'Review: not yet' }); this.G.persist(); return { ok: false }; }
    const raise = total >= 8 ? .25 : total >= 6.5 ? .18 : .12; p.rank++; p.up = round2(p.up * (1 + raise)); p.since = p.n; const t = this.title(id);
    this.note(p, { gu: `પ્રમોશન: ${t.gu}`, en: `Promoted: ${t.en}` }); this.sms({ gu: 'મમ્મી (વડોદરા)', en: 'Mom (Vadodara)' }, { gu: `બેટા, ${t.gu} બની ગયો! આખી પોળમાં પેંડા વહેંચ્યા.`, en: `${t.en} already! I gave sweets to the whole street.` }); this.G.persist(); return { ok: true, raise, title: t, employer: j.employer };
  }
  workChoice(id, ev, i) { const s = this.s, p = this.post(id), c = WORK_EVENTS.find(e => e.id === ev)?.a[i]; if (!p || !c) return false; p.rel = clamp(p.rel + (c.rel || 0), 0, 100); s.mood = clamp(s.mood + (c.mood || 0), 0, 100); s.energy = clamp(s.energy + (c.energy || 0), 0, 100); if (c.cash > 0) this.earn(c.cash, c.t); else if (c.cash < 0 && this.can(-c.cash)) this.spend(-c.cash, c.t); this.G.persist(); return true; }
  holiday() { const c = this.cal; return HOLIDAYS[c.month + '-' + c.dom] || null; }
  hrs(id) { return this.post(id)?.ft ? 8 : 4; }
  quit(id, letter) { const p = this.post(id); if (letter && p && !p.warn && p.n >= 3) this.s.ref = 1; this.s.jobs = this.s.jobs.filter(j => j.id !== id); this.G.persist(); }
  hours(id, ft) { const j = this.post(id); if (!j || ft && this.ft && this.ft !== j) return false; j.ft = !!ft; this.G.persist(); return true; }
  place(j) { return this.G.shops.find(j.tie, j.employer); }
  apply(id) { const s = this.s, old = s.apps.find(a => a.id === id); if (old && old.st !== 'no') return; const n = old ? (old.n || 0) + 1 : 0; s.apps = s.apps.filter(a => a.id !== id); s.apps.unshift({ id, st: 'sent', at: s.d * 24 + this.G.sky.time + rnd(2.2, .8), n }); this.G.sfx('bell'); this.G.persist(); }
  hired(id, ft = true, leave) { const s = this.s; if (leave) this.quit(leave, true); if (s.jobs.length > 1 || ft && this.ft) return false; s.apps = s.apps.filter(a => a.id !== id); s.jobs.push(this.fill({ id, n: 0, perf: 60, ft, last: s.d - 1 })); s.ref = 0; s.jobs.sort((a, b) => b.ft - a.ft); this.msg('hired'); this.G.persist(); return true; }
  finish(score, id) { // one shift, with the deductions a Canadian pay stub shows
    const s = this.s, p = this.post(id), j = this.job(id), h = p.ft ? 8 : 4, w = this.wage(id), hol = this.holiday(); score = clamp(num(score), 0, 1);
    const gross = w * h * (.75 + score * .4) * (hol ? 1.5 : 1), tax = gross * (p.ft ? .098 : .061), cpp = gross * .0595, ei = gross * .0163, net = gross - tax - cpp - ei;
    const perf = Math.round(clamp(score * 100 - (s.energy < 25 || s.hunger < 20 ? 8 : 0) + (s.mood > 75 ? 4 : 0), 0, 100)), tips = /till|kitchen/.test(j.kind) || j.id === 'casino_regina' ? round2(h * 2.2 * score) : 0, was = this.ready(p);
    p.n++; p.mn++; p.perf = clamp(p.perf + score * 14 - 4, 0, 100); p.last = s.d; p.hist.push(perf); if (p.hist.length > 8) p.hist.shift(); p.streak = perf >= 60 ? p.streak + 1 : 0;
    let warned = 0, fired = false;
    if (perf < 40) { p.good = 0; if (++p.bad >= 2) { if (p.warn >= 2) fired = true; else { warned = ++p.warn; p.bad = 1; this.note(p, warned === 1 ? { gu: 'ચેતવણી', en: 'Warning' } : { gu: 'બીજી ચેતવણી', en: 'Second warning' }); } } }
    else { p.bad = 0; if (perf >= 60 && p.warn && ++p.good >= 3) { p.warn--; p.good = 0; } }
    s.skill = Math.min(5, +(s.skill + .0075 * h).toFixed(2)); s.energy = Math.max(3, s.energy - (p.ft ? 26 : 14)); s.hunger = Math.max(3, s.hunger - h * 1.75);
    const t = s.t4 || { inc: 0, tax: 0, cpp: 0, ei: 0 }; s.t4 = { inc: round2(t.inc + gross + tips), tax: round2(t.tax + tax), cpp: round2(t.cpp + cpp), ei: round2(t.ei + ei) }; s.pay.push({ d: s.d, v: round2(gross) });
    this.pass(h); let paid = net + tips; if (!this.bank) paid *= .95; this.earn(paid, { gu: `પગાર · ${j.employer}`, en: `Payroll · ${j.employer}` });
    const review = !fired && this.ready(p), ev = !fired && Math.random() < .35 ? pick(WORK_EVENTS) : null;
    if (review && !was) { this.sms({ gu: j.employer, en: j.employer }, { gu: 'તારું કામ સારું છે. કાલે આવ, રિવ્યૂ કરીએ.', en: 'Good work lately. Come in for a review.' }); this.G.hud.note({ gu: `${j.employer}: બોસ રિવ્યૂ માટે બોલાવે છે`, en: `${j.employer}: your boss wants a review` }, 'ok'); }
    if (fired) { this.quit(id); s.ref = 0; this.G.hud.note({ gu: `${j.employer}: નોકરીમાંથી છૂટા કર્યા`, en: `${j.employer} let you go` }, 'bad'); }
    this.G.persist(); return { h, gross, tax, cpp, ei, net, tips, hol, perf, avg: avgOf(p), warned, fired, review, ev, cheque: !this.bank };
  }
  // ----- investing
  trade(k, amt) { const s = this.s, p = s.mk[k].at(-1), q = s.inv[k] ||= { n: 0, c: 0 }; if (amt > 0) { if (s.chq < amt) { this.G.hud.note({ gu: 'ચેકિંગમાં પૂરતા પૈસા નથી', en: 'Not enough in chequing' }, 'bad'); return; } s.chq -= amt; q.n += amt / p; q.c += amt; this.log({ gu: `${k} ખરીદ્યું`, en: `Bought ${k}` }, -amt, 'chq'); } else { const v = Math.min(-amt, q.n * p), f = q.n ? v / (q.n * p) : 0; if (!v) return; q.c *= 1 - f; q.n -= v / p; s.chq += v; if (q.n * p < .5) delete s.inv[k]; this.log({ gu: `${k} વેચ્યું`, en: `Sold ${k}` }, v, 'chq'); } this.G.sfx('coin'); this.G.persist(); }
  buyUnit(k) { const u = this.s.gpu, S = SITES[u.site]; if (u[k] >= S.cap[k]) { this.G.hud.note({ gu: 'અહીં હવે જગ્યા નથી', en: 'No more room at this site' }, 'bad'); return; } if (this.spend(UNITS[k].cost, UNITS[k])) { u[k]++; this.msg('compute'); this.G.persist(); } }
  setSite(k) { const u = this.s.gpu; if (this.spend(SITES[k].cost, SITES[k])) { u.site = k; this.G.hud.note({ gu: `સર્વર હવે ${SITES[k].gu}માં`, en: `Servers moved to ${SITES[k].en.toLowerCase()}` }, 'ok'); } }
  launch() { const u = this.s.gpu; if (u.p < 100) return; u.live = 1; u.users = 60; this.G.hud.big({ gu: 'ચાGPT લોન્ચ!', en: 'ChaiGPT is live!' }, this.G.hud.t({ gu: 'હવે આખું સસ્કેચવન પૂછશે: ચા કેવી રીતે બનાવવી?', en: 'All of Saskatchewan can now ask how to make chai.' }, ' · ')); this.G.sfx('mission_pass'); this.G.persist(); }
  headline() { const L = NEWS.filter(l => this.G.lines.ok(l)); return L[this.s.news % L.length]; }
}
