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
    return en ? `Car sinking · Press ${exit} now` : `ગાડી ડૂબે છે · હમણાં ${exit} દબાવો`;
  }
  return null;
}
