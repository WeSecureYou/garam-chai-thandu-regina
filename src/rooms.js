// Which walk-in room a shop gets. Each has its own file, plan, lamps and goods; what is not listed here is still built
// by the older shared rooms in inside.js.
import { timsRoom } from './room-tims.js';
import { groceryRoom } from './room-grocery.js';
import { pharmacyRoom } from './room-pharmacy.js';
import { gasRoom } from './room-gas.js';
import { clothesRoom, thriftRoom } from './room-clothes.js';
import { techRoom } from './room-tech.js';
import { restaurantRoom } from './room-restaurant.js';
import { bankRoom } from './room-bank.js';

const ROOM = { coffee: timsRoom, pharmacy: pharmacyRoom, fuelshop: gasRoom, electronics: techRoom, restaurant: restaurantRoom };
export function roomFor(theme, kind, o) {
  if (o.fake) return null; const menu = o.brand?.menu, name = o.name || '';
  if (kind === 'bank') return bankRoom;
  if (theme === 'supermarket') return !menu || menu === 'grocery' || menu === 'mini' ? groceryRoom : null;
  if (theme === 'clothing') return /value village|thrift|salvation|second|consign|mission|old fashion/i.test(name) ? thriftRoom : clothesRoom;
  return ROOM[theme] || null;
}
