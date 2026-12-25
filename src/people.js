// The owner's page for helping other players: money, cars, health, freedom, and lasting powers. Everything goes through
// the database (api/cloud.js checks that the owner's account is asking) and each player's own game picks it up.
import { VEHICLES } from './vehicles.js';
import { X } from './talk.js';
import { esc } from './hud.js';
const LUX = () => Object.keys(VEHICLES).filter(k => VEHICLES[k].lux), num = v => Number.isFinite(+v) ? +v : 0, cash = v => (num(v) < 0 ? '−$' : '$') + Math.abs(Math.round(num(v))).toLocaleString('en-CA');
export class People {
  constructor(D) { this.D = D; this.G = D.G; this.list = null; this.who = null; }
  b(o) { return this.D.b(o); }
  async load() { if (this.busy) return; this.busy = 1; const r = await this.G.cloud.call('people'); this.busy = 0; this.err = r.error || null; if (!r.error) this.list = r.people || []; this.at = Date.now(); this.D.redraw(); }
  name(p) { return p.nick || p.name || (this.G.hud.lang() === 'en' ? 'Guest' : 'મહેમાન'); }
  get servers() { const m = new Map(); for (const p of this.list || []) if (p.srv) m.set(p.srv, p.server); return m; }
  body(phone) {
    if (!this.list && !this.err || Date.now() - (this.at || 0) > 30000) this.load(); const en = this.G.hud.lang() === 'en', a = phone ? 'data-a="dl:' : 'data-m="', B = (m, gu, e, on) => `<button ${a}${m}" class="${on ? 'on' : ''}">${this.b(X(gu, e))}</button>`, raw = (m, t, on) => `<button ${a}${m}" class="${on ? 'on' : ''}">${esc(t)}</button>`, gr = q => `<div class="${phone ? 'chips dlc' : 'gr'}">${q}</div>`, h = (gu, e) => `<h4>${this.b(X(gu, e))}</h4>`;
    if (this.err) return `<p>${this.err === 'auth' || this.err === 'boss' ? this.b(X('આ માટે તારા પોતાના એકાઉન્ટથી સાઇન ઇન કર.', 'Sign in with your own account to use this.')) : this.b(X('યાદી આવી નહીં.', 'The list did not load.'))}</p>${gr(B('pp:again', 'ફરી કર', 'Try again'))}`;
    if (!this.list) return `<p>${this.b(X('લોડ થાય છે…', 'Loading…'))}</p>`; const p = this.list.find(q => q.id === this.who), all = !p && this.who?.startsWith('srv.') ? this.servers.get(this.who.slice(4)) : null;
    if (!p && !all) { const line = q => `${esc(this.name(q))} · ${q.srv ? esc(q.server) : this.b(X('પોતાની ગેમ', 'own game'))} · ${cash(q.cash)}${q.on ? ' · ' + this.b(X('હમણાં રમે છે', 'playing now')) : ''}`; return h('આખું સર્વર', 'A whole server') + gr([...this.servers].map(([id, n]) => raw('pp:srv.' + id, (en ? 'Everyone on ' : 'બધા: ') + n)).join('')) + h('ખેલાડીઓ', 'Players') + `<div class="${phone ? 'cell' : 'pl'}">${this.list.map(q => phone ? `<button class="rw" data-a="dl:pp:${q.id}"><span class="tx">${line(q)}</span><span class="rt">›</span></button>` : `<button class="ln2" data-m="pp:${q.id}"><span>${line(q)}</span><span>›</span></button>`).join('') || this.b(X('હજી કોઈ નથી', 'Nobody yet'))}</div>`; }
    const pow = p?.pow || {}, tog = (k, gu, e) => all ? gr(B(`pw:${k}:1`, gu + ': બધાને ચાલુ', e + ': on for all') + B(`pw:${k}:0`, 'બંધ', 'Off for all')) : phone ? `<button class="rw" data-a="dl:pw:${k}"><span class="tx">${this.b(X(gu, e))}</span><i class="tog ${pow[k] ? 'on' : ''}"></i></button>` : `<button class="ln2" data-m="pw:${k}"><span>${this.b(X(gu, e))}</span><span class="tog ${pow[k] ? 'on' : ''}"></span></button>`;
    const T = tog('god', 'ક્યારેય મરે નહીં', 'Cannot be hurt') + tog('calm', 'પોલીસ ભૂલી જાય', 'Police ignore them') + tog('fed', 'ભૂખ, થાક, ઠંડી નહીં', 'No hunger, tiredness or cold');
    // trouble: the same buttons for one player or a whole server (which asks for a second tap)
    const label = (k, gu, e) => this.arm?.k === k ? en ? 'Sure? Tap again' : 'પાક્કું? ફરી દબાવ' : en ? e : gu, T2 = (k, gu, e = gu) => raw('tr:' + k, label(k, gu, e), this.arm?.k === k), sm = (gu, e) => `<p class="mut">${this.b(X(gu, e))}</p>`, amt2 = en ? 'Amount' : 'રકમ';
    const bad = h('હેરાન કરો', 'Trouble')
      + sm('શરીર', 'Body') + gr(T2('kill', 'પતાવી દો', 'Kill') + T2('starve', 'ભૂખે મારો', 'Starve') + T2('freeze', 'ઠંડીથી થીજવો', 'Freeze (cold)'))
      + sm('પૈસા', 'Money') + gr([1e3, 1e4, 1e5].map(v => T2('debt:' + v, cash(-v))).join('') + T2('nobank', 'બેંક ખાલી કરો', 'Empty the bank'))
      + gr(`<input data-debt type="number" inputmode="numeric" min="1" max="1000000" step="100" value="${num(this.debt) || ''}" placeholder="${amt2}" aria-label="${en ? 'Debt amount' : 'દેવાની રકમ'}">` + T2('debt:amt', 'દેવું ચડાવો', 'Put in debt'))
      + sm('પોલીસ', 'Police') + gr(T2('stars', '૫ સ્ટાર', '5 stars') + T2('caught', 'હમણાં પકડો', 'Caught now') + T2('jail:8', 'જેલ ૮ કલાક', 'Jail 8 h') + T2('jail:24', 'જેલ ૧ દિવસ', 'Jail 1 day') + T2('jail:72', 'જેલ ૩ દિવસ', 'Jail 3 days'))
      + sm('ગાડી', 'Car') + gr(T2('broke', 'એન્જિન બંધ', 'Break down') + T2('flat', 'પંચર', 'Flat tyre') + T2('dry', 'પેટ્રોલ ખલાસ', 'Out of fuel') + T2('rickshaw', 'રિક્ષા પકડાવો', 'Swap for rickshaw'))
      + sm('મસ્તી', 'Mischief') + gr(T2('sky', 'આકાશમાંથી ફેંકો', 'Drop from the sky') + T2('launch', 'હવામાં ઉડાડો', 'Launch up') + T2('far', 'દૂર મોકલો', 'Send far away') + T2('blizzard', 'ખાનગી તોફાન (૨ મિનિટ)', 'Private blizzard (2 min)'))
      + gr(B('tr:undo', 'બધી તકલીફ પાછી લો', 'Undo all trouble'));
    return gr(B('pp:', '‹ બધા ખેલાડીઓ', '‹ All players')) + `<div class="${phone ? 'hero' : 'big'}">${phone ? `<small>${esc(all ? (en ? 'Everyone on ' : 'બધા: ') + all : this.name(p))}</small><b>${all ? '' : cash(p.cash)}</b>` : `<b>${esc(all ? (en ? 'Everyone on ' : 'બધા: ') + all : `${this.name(p)} · ${cash(p.cash)} · ${p.cars} ${en ? 'cars' : 'ગાડી'}`)}</b>`}</div>`
      + h('પૈસા આપો', 'Give money') + gr([1e3, 1e4, 1e5, 1e6].map(v => raw('gv:cash:' + v, '+' + cash(v))).join('') + B('gv:cash:-all', 'રોકડ $0 કરો', 'Set cash to $0'))
      + gr(`<input data-amt type="number" inputmode="numeric" min="1" step="100" placeholder="${en ? 'Other amount' : 'બીજી રકમ'}" aria-label="${en ? 'Other amount' : 'બીજી રકમ'}">` + B('gv:amt', 'આપો', 'Give'))
      + h('પાવર્સ', 'Powers') + (phone && !all ? `<div class="cell">${T}</div>` : T)
      + h('મદદ', 'Help') + gr(B('gv:heal', 'બધું ૧૦૦%', 'Heal') + B('gv:clear', 'પોલીસ હટાવો', 'Clear police') + B('gv:free', 'જેલમાંથી છોડો', 'Out of jail') + B('gv:fix', 'ગાડી રિપેર', 'Repair their car') + B('gv:bills', 'બિલ ભરો', 'Clear bills') + B('gv:here', 'મારી પાસે બોલાવો', 'Bring to me'))
      + bad
      + h('ગાડી આપો', 'Give a car') + gr(B('gv:cars', 'બધી પ્રીમિયમ', 'Every premium car') + LUX().concat(Object.keys(VEHICLES).filter(k => !VEHICLES[k].lux && !/^(police|rickshaw|plow|citybus|f1)$/.test(k))).map(k => raw('gv:car:' + k, en ? VEHICLES[k].en : VEHICLES[k].gu)).join(''));
  }
  async do(f, a = '') {
    const G = this.G, [k, v] = a.split(':'); if (f === 'pp') { if (k === 'again') { this.err = null; this.list = null; } else this.who = k || null; if (!k || k === 'again') this.at = 0; return this.D.redraw(); }
    const p = this.list?.find(q => q.id === this.who), to = p ? { id: p.id } : this.who?.startsWith('srv.') ? { srv: this.who.slice(4) } : null; if (!to || this.sending) return; let act = null;
    if (f === 'tr') {
      if (v === 'amt') this.debt = Math.round(Math.abs(num(document.querySelector('[data-debt]')?.value))); const n = v === 'amt' ? this.debt : num(v); if (v === 'amt' && !n) return; act = { bad: k, ...(n ? { n } : {}) };
      if (to.srv && k !== 'undo' && !(this.arm?.k === a && Date.now() - this.arm.at < 6000)) { this.arm = { k: a, at: Date.now() }; clearTimeout(this.armT); this.armT = setTimeout(() => { this.arm = null; this.D.redraw(); }, 6000); return this.D.redraw(); }
      this.arm = null; clearTimeout(this.armT);
    }
    if (f === 'gv') { const amt = Math.round(num(document.querySelector('[data-amt]')?.value)), P = G.player, q = G.pos(); act = k === 'cash' ? v === '-all' ? { cash: -1e12 } : { cash: num(v) } : k === 'amt' ? amt ? { cash: amt } : null : k === 'cars' ? { cars: LUX() } : k === 'car' ? { cars: [v] } : k === 'here' ? { tp: [Math.round((P.car || q).x + 3), Math.round((P.car || q).z + 3)] } : /^(heal|clear|free|fix|bills)$/.test(k) ? { [k]: 1 } : null; if (!act) return; }
    this.sending = 1; const r = await G.cloud.call(f === 'pw' ? 'power' : 'give', f === 'pw' ? { ...to, k, on: v !== undefined ? v === '1' : !p?.pow?.[k] } : { ...to, act }); this.sending = 0;
    if (r.error) return G.hud.note(X('થયું નહીં. ફરી કર.', 'That did not go through. Try again.'), 'bad'); G.multi.tell('box'); if (!to.id || p.id === G.cloud.slot.id) G.cloud.box();
    G.hud.note(X(`મોકલ્યું: ${r.n} ખેલાડી`, `Sent to ${r.n} ${r.n === 1 ? 'player' : 'players'}`), 'ok'); await this.load(); setTimeout(() => this.load(), 4000);
  }
}
