// After a heavy crash nobody wakes up in hospital: you sit stunned behind the wheel for a moment, and when the car is finished
// you climb out hurt, walk slowly for a while and leave the wreck smoking where it stands.
import { clamp, rnd } from './actors.js';
import { X } from './lifeui.js';
const LOW = 9, SAY = [X('ઓય મા... માથું ફરે છે.', 'Oh man... my head is spinning.'), X('બચી ગયો, ભગવાનનો પાડ!', 'Still alive, thank God.'), X('આહ... કમર ગઈ!', 'Ahh... my back!')];
// v: the speed at which a solid wall would have done the same
export function crashed(G, v) {
  const P = G.player; if (v <= 9) return; if (!G.can('god')) { P.hp = Math.max(Math.min(P.hp, LOW), P.hp - (v - 9) * 2.2); P.hurtT = Math.min(1, .5 + (v - 9) * .05); }
  if (v > 12.5 && !G.race.on) { P.daze = Math.max(P.daze || 0, clamp((v - 8) * .22, 1.2, 3.6)); P.limp = Math.max(P.limp || 0, clamp((v - 9) * 2, 6, 26)); }
}
// knocked down by a car on foot: never below the last bit of health
export function struck(G, v) { const P = G.player; if (!G.can('god')) P.hp = Math.max(Math.min(P.hp, LOW), P.hp - Math.max(0, v - 3) * 3.4); P.limp = Math.max(P.limp || 0, clamp(v * 1.6, 3, 22)); }
export const pace = P => P.limp > 0 ? .42 + .4 * clamp(1 - P.limp / 9, 0, 1) : 1; // how much of the normal walking speed is left
export function dazed(G, dt) {
  const P = G.player, c = P.car; if (P.limp > 0 && !c) P.limp -= dt; if (!(P.daze > 0)) return false;
  P.daze -= dt; P.hurtT = Math.max(P.hurtT || 0, .35 + .25 * Math.sin(G.time * 5)); if (P.daze > 0) return true;
  if (P.limp > 9 && Math.random() < .7) G.bark(null, SAY[Math.floor(rnd(SAY.length))], 'jigo');
  // the car is finished: out of it, as soon as it has stopped
  if (c?.dead) P.out = 6; return false;
}
export function climbOut(G, dt) {
  const P = G.player, c = P.car; if (!(P.out > 0)) return; P.out -= dt; if (!c || !c.dead || G.talk || G.race.on) { P.out = 0; return; } if (Math.abs(c.speed) < .6 && Math.hypot(c.vx, c.vz) < .8 && !G.entry.mine) { P.out = 0; G.exit(); }
}
