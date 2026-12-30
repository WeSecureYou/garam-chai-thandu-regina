import { keyName } from './keys.js';

// Return null for ordinary interaction hints, '' to leave the prompt clear.
// Read the simulation state each time so urgent advice cannot outlive the event.
export function encounterHint(G) {
  const P = G.player, c = P.car, W = G.water;
  if (c?.wet) {
    const q = W.cars.get(c);
    if (!q) return null;
    const en = G.set.lang === 'en';
    if (q.out > 0) return en ? 'Climbing out of the window…' : 'બારીમાંથી બહાર નીકળી રહ્યા છીએ…';
    if (Math.abs(c.speed) > 6) return en ? 'Car in water · Wait for it to slow' : 'ગાડી પાણીમાં છે · ધીમી થવા દો';
    const exit = G.pad ? (en ? 'Get out' : 'ઉતરો') : keyName('KeyF');
    return en ? `Car sinking · ${exit} now` : `ગાડી ડૂબે છે · ${exit} દબાવો`;
  }
  if (W?.ice.frozen) {
    const en = G.set.lang === 'en';
    if (W.swimming) {
      if (W.dive > .1) return en ? 'Rising to the hole in the ice…' : 'બરફના ખાડામાં ઉપર આવી રહ્યા છીએ…';
      if (W.hold > 0) return en ? 'Keep pushing to climb out' : 'બહાર ચડવા આગળ વધતા રહો';
      return G.pad
        ? (en ? 'Hold the stick toward the ice edge' : 'સ્ટિક બરફની ધાર તરફ રાખો')
        : (en ? 'Keep swimming against the edge to climb out' : 'બહાર ચડવા બરફની ધાર તરફ તરતા રહો');
    }
    if (W.ice.load > .05) return en ? 'Ice cracking · Keep moving!' : 'બરફ તૂટે છે · આગળ વધતા રહો!';
  }
  if (W?.swimming) {
    const en = G.set.lang === 'en';
    if (W.weak === 'gasp') return en ? 'Catching your breath…' : 'શ્વાસ લઈ રહ્યા છીએ…';
    if (W.weak) return G.pad
      ? (en ? 'Release the stick to swim ashore' : 'કિનારે જવા સ્ટિક છોડી દો')
      : (en ? 'Release movement keys to swim ashore' : 'કિનારે જવા ચાલવાની કી છોડી દો');
    if (W.dive > .35) {
      G.hud.swimTipEnd = 0;
      const up = G.pad ? (en ? 'Up' : 'ઉપર') : keyName('Space');
      return en ? `Release dive · Hold ${up} to surface` : `ડૂબકી છોડો · ઉપર આવવા ${up} દબાવી રાખો`;
    }
    G.hud.swimTipEnd ??= G.time + 5;
    if (G.time >= G.hud.swimTipEnd) return '';
    if (G.pad) return en ? 'Move with the stick · Hold Dive' : 'સ્ટિકથી તરો · ડૂબકી દબાવી રાખો';
    const fast = keyName('ShiftLeft'), dive = keyName('KeyQ');
    return en ? `${fast} to swim faster · Hold ${dive} to dive` : `ઝડપથી તરવા ${fast} · ડૂબકી માટે ${dive} દબાવી રાખો`;
  }
  if (c && P.daze > 0) {
    const en = G.set.lang === 'en';
    return c.dead ? (en ? 'Dazed · You’ll get out at a stop' : 'ચક્કર આવે છે · અટકતાં ઊતરશો')
      : (en ? 'Dazed · Steering will return shortly' : 'ચક્કર આવે છે · થોડી વારમાં ગાડી ચલાવી શકશો');
  }
  if (c?.dead && !G.race.on) {
    const en = G.set.lang === 'en';
    if (P.out > 0) return en ? 'Broken down · Waiting for the car to stop' : 'ગાડી બગડી · ગાડી અટકે ત્યાં સુધી રાહ જુઓ';
    if (Math.abs(c.speed) < 6) {
      const exit = G.pad ? (en ? 'Get out' : 'ઉતરો') : keyName('KeyF');
      return en ? `Broken down · ${exit} to leave · Repair: Phone > Workshop` : `ગાડી બગડી · બહાર નીકળવા ${exit} · રિપેર: ફોન > ગેરેજ`;
    }
    return '';
  }
  const show = G.nights?.show;
  if (show && !show.raid && !G.inside && !P.ride && !G.race.on) {
    const en = G.set.lang === 'en';
    if (Math.hypot(P.x - show.x, P.z - show.z) >= 60) {
      if (!show.told && show.t < 3.5) return en ? 'Burnout show at a nearby junction' : 'નજીકના ચોકમાં બર્નઆઉટ શો';
    } else if (show.t < show.tipUntil) {
      if (!c) return en ? 'Burnout show · Watch or bring a car' : 'બર્નઆઉટ શો · જુઓ અથવા ગાડી લાવો';
      if (Math.hypot(c.vx, c.vz) >= 7.5) return en ? 'Burnout show · Slow down to join' : 'બર્નઆઉટ શો · ગાડી ધીમી કરો';
      const combo = G.pad ? (en ? 'Gas + Drift' : 'ગેસ + ડ્રિફ્ટ') : `${keyName('KeyW')} + ${keyName('Space')}`;
      return en ? `Burnout · Hold ${combo} and steer` : `બર્નઆઉટ · ${combo} દબાવી રાખી વાળો`;
    }
  }
  return null;
}
