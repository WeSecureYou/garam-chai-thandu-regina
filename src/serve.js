// Buying food the way people do: you ask, they answer, it is made in front of you, and you eat it.
import { ORDERS, COUNTER, SERVED, YUM, DOOR, orderFor } from './orders.js';
import { VENDOR_LINES } from './story.js';
import { fit } from './lines.js';
const X = (gu, en) => ({ gu, en });
export class Serve {
  constructor(G) { this.G = G; }
  // what was bought, on screen, once it is paid for
  receipt(m, price) { this.G.hud.note(X(`ઓર્ડર મળ્યો: ${m.gu} · $${price}`, `Order confirmed: ${m.en} · $${price}`), 'ok'); }
  // after the first few bites
  yum() { const G = this.G; if (Math.random() < .7) setTimeout(() => { if (G.player.eat > 0 && !G.talk && !G.player.car) { G.barkT = 0; G.bark(null, G.lines.pick(YUM), 'jigo'); } }, 2400 + Math.random() * 3200); }
  stall(s) {
    const G = this.G, main = s.main && s.id === 'chai', who = main ? 'champakmasi' : 'ped', v = G.lines.pick(VENDOR_LINES[s.id] || VENDOR_LINES.chai) || fit(VENDOR_LINES.chai[0], G), hot = m => m.warm > 25; if (s.v) s.v.talk = 3; G.hud.say('', v, Math.max(4, G.voice(who, v.gu)));
    G.hud.stall(s, m => {
      const O = ORDERS[s.id]?.[s.spec.menu.indexOf(m)], P = G.player; if (!O || !G.life.can(m.price)) return; const person = { x: s.cx, z: s.cz, vendor: s };
      G.talks.script([{ me: 1, l: O.o }, { l: O.v, run: () => G.sfx(O.prop === 'chai' ? 'chai_pour' : hot(m) ? 'sizzle' : 'door') }], { person, name: G.hud.lang() === 'en' ? s.spec.en : s.spec.gu, voice: who, speak: t => { if (s.v) s.v.talk = t; }, done: () => { if (!G.life.spend(m.price, m)) return; G.life.eat(m.heal * 1.1 + 4, 4); P.hp = Math.min(100, P.hp + m.heal); P.warm = Math.min(100, Math.max(0, P.warm + m.warm)); this.receipt(m, m.price); G.consume(O.prop); this.yum(); } });
    });
  }
  // shop, cafe and restaurant counters; `give` applies the effects. Returns false when there is nothing to say for this item.
  counter(i, who, name, give) { const G = this.G, O = COUNTER[i.en] || (i.prop && orderFor(i)); if (!O || !who) return false; if (!G.life.can(i.c)) return false; G.play(); G.talks.script([{ me: 1, l: O.o }, { l: O.v, run: () => G.sfx('sizzle') }], { person: { x: who.x, z: who.z, ch: who.c, n: who }, name, voice: 'ped', speak: t => { who.talk = t; }, done: () => { if (give()) { this.receipt(i, i.c); const l = G.lines.pick(SERVED); who.talk = 3; G.barkT = 0; G.bark(who, l); G.consume(O.prop); this.yum(); } } }); return true; }
  // delivery app: call it in, hear it confirmed, then it turns up
  door(price, h) {
    const G = this.G, say = (n, l, w, then) => { const d = Math.max(2.6, G.voice(w, l.gu) + .4); G.hud.say(n, l, d); setTimeout(then, d * 1000); }; G.phone.close(); say(G.me_, DOOR.order, 'jigo', () => say('DoorDash', DOOR.ok, 'ped', () => { G.hud.note(X(`DoorDash: ઓર્ડર પાકો · $${price}`, `DoorDash: order confirmed · $${price}`), 'ok'); this.wait = { t: 14, h }; }));
  }
  update(dt) { const w = this.wait, G = this.G; if (!w || G.paused || G.talk) return; w.t -= dt; if (w.t > 0 || G.dying) return; this.wait = null; G.sfx('bell'); const d = G.voice('ped', DOOR.here.gu); G.hud.say('DoorDash', DOOR.here, Math.max(3.4, d)); G.life.eat(w.h, 6); G.player.warm = Math.min(100, G.player.warm + 20); if (!G.player.car) setTimeout(() => { G.consume('bowl'); this.yum(); }, 2600); }
}
