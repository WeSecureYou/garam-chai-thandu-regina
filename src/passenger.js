import { keyName } from './keys.js';

export const stopRequest = { en: 'Please stop so I can get out.', gu: 'મારે ઊતરવું છે, ગાડી રોકો.' };

// The car already shares a pin and tracks occupied seats. Never board a second time.
export class Passenger {
  constructor(G, ui) {
    this.G = G;
    const panel = this.panel = document.createElement('section');
    panel.id = 'passenger';
    panel.hidden = true;
    panel.innerHTML = '<strong></strong><span></span><button data-ride="seat"></button><button data-ride="stop"></button><button data-ride="out"></button>';
    panel.onclick = e => this.action(e.target.closest('button')?.dataset.ride);
    ui.append(panel);
  }
  nextSeat() {
    const { player: P, multi: M } = this.G;
    const count = M.seats(P.ride.spec).length;
    const taken = new Set();
    for (const o of M.others.values()) if (o.d.o === P.rideId) taken.add(o.d.os);
    for (let i = 1; i < count; i++) {
      const n = (P.seat + i) % count;
      if (!taken.has(n)) return n;
    }
    return -1;
  }
  action(which) {
    const G = this.G, P = G.player, M = G.multi;
    if (!P.ride || !P.rideId || !M.on || G.dying || G.paused || G.typing || G.phone.el?.isConnected) return;
    if (which === 'out') return M.getOff(0, 1);
    if (which === 'stop' && !(performance.now() < this.sent)) {
      const m = G.hud.lang() === 'en' ? stopRequest.en : stopRequest.gu;
      M.tell('chat', { m }, P.rideId);
      this.sent = performance.now() + 5000;
    }
    if (which === 'seat') {
      const seat = this.nextSeat();
      // Already aboard. Normal seat sync resolves simultaneous moves.
      if (seat >= 0) { P.seat = seat; M.send(); }
    }
    this.refresh = 0;
    this.update(0);
  }
  update(dt) {
    const G = this.G, P = G.player, M = G.multi, panel = this.panel;
    const driver = P.rideId && M.others.get(P.rideId);
    if (!driver || !P.ride || P.ride.trip) {
      if (!panel.hidden) { panel.hidden = true; this.sent = 0; this.refresh = 0; }
      return;
    }
    if ((this.refresh = (this.refresh || 0) - dt) > 0) return;
    this.refresh = .3;
    const t = (gu, en) => G.hud.lang() === 'en' ? en : gu;
    const [who, where, seat, stop, out] = panel.children;
    const write = (el, text) => { if (el.textContent !== text) el.textContent = text; };
    const key = k => G.pad ? '' : keyName(k) + ' · ';
    if (panel.hidden) panel.hidden = false;
    write(who, t(`${driver.d.n} ચલાવે છે · સીટ ${P.seat + 1}`, `${driver.d.n} driving · Seat ${P.seat + 1}`));
    const pin = G.waypoint;
    if (this.pin !== pin || this.lang !== G.hud.lang()) {
      this.pin = pin; this.lang = G.hud.lang();
      const road = pin && G.roads.near(pin.x, pin.z, e => e.n >= 0, 3);
      write(where, pin ? t('પિન', 'Pin') + ' · ' + (road ? G.M.names[road.e.n] : 'Regina') : t('પિન મૂકેલી નથી', 'No pin set'));
    }
    const full = this.nextSeat() < 0;
    if (seat.disabled !== full) seat.disabled = full;
    const asked = performance.now() < this.sent;
    if (stop.disabled !== asked) stop.disabled = asked;
    write(seat, full ? t('સીટ ખાલી નથી','No free seat') : key('KeyN') + t('સીટ બદલો','Change seat'));
    write(stop, stop.disabled ? t('કહી દીધું','Asked') : key('KeyH') + t('રોકવા કહો','Ask to stop'));
    write(out, key('KeyF') + t('ઊતરો','Get out'));
  }
}
