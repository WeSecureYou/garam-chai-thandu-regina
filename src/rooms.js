// Which walk-in room a shop gets. Each has its own file, plan, lamps and goods; what is not listed here is still built
// by the older shared rooms in inside.js.
import { brandFor } from './brands.js';
import { timsRoom } from './room-tims.js';
import { groceryRoom } from './room-grocery.js';
import { pharmacyRoom } from './room-pharmacy.js';
import { gasRoom } from './room-gas.js';
import { clothesRoom, thriftRoom } from './room-clothes.js';
import { techRoom } from './room-tech.js';
import { restaurantRoom } from './room-restaurant.js';
import { fastRoom } from './room-fastfood.js';
import { pizzaRoom } from './room-pizza.js';
import { salonRoom, autoRoom } from './room-salon.js';
import { cafeRoom } from './room-cafe.js';
import { barnRoom } from './room-bigbox.js';
import { homeRoom } from './room-home.js';
import { giftRoom, dollarRoom, receptionRoom } from './room-gift.js';
import { bankRoom } from './room-bank.js';

const ROOM = { coffee: timsRoom, pharmacy: pharmacyRoom, fuelshop: gasRoom, electronics: techRoom, restaurant: restaurantRoom, fastfood: fastRoom, pizza: pizzaRoom, bigbox: barnRoom, furniture: homeRoom };
const DOLLAR = /dollar|giant tiger|party|bulk barn|toys/i, DESK = /realty|insur|clinic|dental|dentist|law|legal|account|tax|financ|travel|agency|consult|physio|chiro|optical|medical|centre for|services?\b|studio|school|academy|fitness|gym|yoga/i;
const SALON = /barber|salon|hair|beauty|nail|\bspa\b|lash|brow|tattoo|cabello|cuts|clips|chatters/i, AUTO = /\btires?\b|\bauto(?!graph)|\blube|oil change|muffler|transmission|speedy glass|collision|battery|car ?wash/i;
// what sells things over a counter, against offices, clinics, halls and flats, which get a reception
const SHOP = /shop|store|gift|books?\b|comic|records|music|gallery|art\b|arts\b|antique|curio|collect|goods|umbrella|florals?|flower|pets?\b|paws|cannabis|canna|vape|weed|hydro|cards?\b|jewel|bead|candle|chocolat|candy|deli|gourmet|outfitters|optical|spex|quilt|wool|yarn|sewing|craft|hobby|game|supplement|boss|treasure|emporium|house of|traditions|design/i, CLINIC = /dental|clinic|medical specialists|health|therapeutic|medicine unit|association|authority/i, DRUGS = /drug|pharm|rx\b|shoppe|supplies/i;
export function roomFor(theme, kind, o) {
  if (o.fake) return null; const name = o.name || '', b = o.brand || (theme || kind === 'mart') && name && brandFor(name, 1), menu = b?.menu;
  if (kind === 'mart' && !theme) { theme = b?.theme; if (!theme || theme === 'bank') return receptionRoom; }
  if (theme === 'pharmacy' && CLINIC.test(name) && !DRUGS.test(name)) return receptionRoom;
  if (kind === 'bank') return bankRoom;
  if (kind === 'office') return receptionRoom;
  if (DOLLAR.test(name)) return dollarRoom;
  if (theme === 'supermarket') return !menu || menu === 'grocery' || menu === 'mini' ? groceryRoom : null;
  if (theme === 'clothing') return /value village|thrift|salvation|second|consign|mission|old fashion/i.test(name) ? thriftRoom : clothesRoom;
  if (AUTO.test(name) && !/canadian tire/i.test(name) && /boutique|bigbox|fuelshop|supermarket/.test(theme)) return autoRoom;
  if (theme === 'coffee') return /tim horton|robin|donut|doughnut/i.test(name) ? timsRoom : cafeRoom;
  if (theme === 'boutique') return SALON.test(name) ? salonRoom : menu === 'office' || DESK.test(name) || !b?.chain && !SHOP.test(name) ? receptionRoom : giftRoom;
  return ROOM[theme] || null;
}
