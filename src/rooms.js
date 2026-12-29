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
import { miniRoom } from './room-mini.js';
import { pubRoom } from './room-pub.js';
import { noodleRoom } from './room-noodle.js';
import { subRoom } from './room-sub.js';
import { clinicRoom, gymRoom } from './room-clinic.js';
import { casinoRoom } from './room-casino.js';
import { spiceRoom, dinerRoom, grillRoom, tavernaRoom } from './room-dine.js';
import { leafRoom, bookRoom, petRoom, nailRoom } from './room-trade.js';
import { sportRoom, shoeRoom, bridalRoom, jewelRoom, cleanRoom } from './room-wear.js';
import { artRoom, flowerRoom, musicRoom, travelRoom } from './room-craft.js';
import { bakerRoom, scoopRoom, bottleRoom } from './room-sweet.js';
import { kidsRoom, suitRoom, gardenRoom, bikeRoom } from './room-dress.js';
import { sushiRoom, phoRoom } from './room-asia.js';
import { paanRoom, parlourRoom } from './room-corner.js';
import { known } from './room-names.js';

const ROOM = { coffee: timsRoom, pharmacy: pharmacyRoom, fuelshop: gasRoom, electronics: techRoom, restaurant: restaurantRoom, fastfood: fastRoom, pizza: pizzaRoom, bigbox: barnRoom, furniture: homeRoom };
const NAMED = { clothes: clothesRoom, thrift: thriftRoom, tech: techRoom, home: homeRoom, grocery: groceryRoom, mini: miniRoom, gas: gasRoom, barn: barnRoom, auto: autoRoom, gift: giftRoom, salon: salonRoom, clinic: clinicRoom, restaurant: restaurantRoom, spice: spiceRoom, diner: dinerRoom, grill: grillRoom, taverna: tavernaRoom, noodle: noodleRoom, pub: pubRoom, pizza: pizzaRoom, cafe: cafeRoom, fast: fastRoom, sub: subRoom, desk: receptionRoom, leaf: leafRoom, book: bookRoom, pets: petRoom, nails: nailRoom, sport: sportRoom, shoes: shoeRoom, bridal: bridalRoom, jewel: jewelRoom, clean: cleanRoom, art: artRoom, flowers: flowerRoom, music: musicRoom, travel: travelRoom, baker: bakerRoom, scoop: scoopRoom, bottles: bottleRoom, kids: kidsRoom, suits: suitRoom, garden: gardenRoom, bikes: bikeRoom, sushi: sushiRoom, pho: phoRoom, paan: paanRoom, parlour: parlourRoom };
const DOLLAR = /dollar|giant tiger|party|bulk barn|toys/i, DESK = /realty|insur|clinic|dental|dentist|law|legal|account|tax|financ|travel|agency|consult|physio|chiro|optical|medical|centre for|services?\b|studio|school|academy|fitness|gym|yoga/i;
const SALON = /barber|salon|hair|beauty|nail|\bspa\b|lash|brow|tattoo|cabello|cuts|clips|chatters/i, AUTO = /\btires?\b|\bauto(?!graph)|\blube|oil change|muffler|transmission|speedy glass|collision|battery|car ?wash/i;
// what sells things over a counter, against offices, clinics, halls and flats, which get a reception
const SHOP = /shop|store|gift|books?\b|comic|records|music|gallery|art\b|arts\b|antique|curio|collect|goods|umbrella|florals?|flower|pets?\b|paws|cannabis|canna|vape|weed|hydro|cards?\b|jewel|bead|candle|chocolat|candy|deli|gourmet|outfitters|optical|spex|quilt|wool|yarn|sewing|craft|hobby|game|supplement|boss|treasure|emporium|house of|traditions|design/i, CLINIC = /dental|clinic|medical specialists|health|therapeutic|medicine unit|association|authority/i, DRUGS = /drug|pharm|rx\b|shoppe|supplies/i;
// the map files some offices, libraries and clinics under shops and restaurants; and small food markets under gas stations
const PUB = /\bpub\b|tavern|brewing|brewery|saloon|irish|jolly roger|krib|rugby/i;
const NOODLE = /sushi|ramen|izakaya|teppan|miso|arigato|noodle|japan|milu|chinese|china|viet|thai|asian|\bwok\b|\bpho\b|phomilu|dragon|korea|kimchi|peking|saigon|chop suey|mai phoung|qu.n ngon|rice guy|fusion/i;
const DOCTOR = /dent(al|ist)|orthodon|medical (clinic|specialists)|family medicine|health (professionals|authority|clinic)|animal clinic|veterin|^dr\.? |doctor |physio|chiro|optom|diagnostics|ultrasound|mental health/i, GYM = /\bgym\b|fitness|yoga|pilates|crossfit|jiu jitsu|karate|martial|dance|ballet|conditioning|steel mace|adrenaline|ymca(?! child)/i;
const PUBLIC = /passport office|hall of fame|administration centre|performance centre|public library|trustee|barrister|medical clinic|health authority|public relations|parish|^dr\.? |phoenix group|\bhospital\b|transit garage/i, BEAUTY = /beauty bar|grooming/i;
const MARKET = /made market|smart store|crescent market|fresh fish|halal|seoul mart|butcher|organic market|farmers.? market|marketplace|fine foods|independent grocer|food mart|foodservice|\bmeats?\b(?!:)|fashion foods|filipino market|spice bazaar|mini.?mart/i, GIFTS = /bead store|weed store|vintique|pet market|don's photo/i;
export function roomFor(theme, kind, o) {
  if (o.fake) return miniRoom; const name = o.name || '', b = o.brand || (theme || kind === 'mart') && name && brandFor(name, 1), menu = b?.menu;
  if (/\bcasino\b/i.test(name)) return casinoRoom; const n = known(name); if (n) return NAMED[n[0]];
  if (kind === 'mart' && !theme) { theme = b?.theme; if (!theme || theme === 'bank') return receptionRoom; }
  if (kind !== 'bank' && !/library|school\b(?! of)/i.test(name)) { if (DOCTOR.test(name) || theme === 'pharmacy' && CLINIC.test(name) && !DRUGS.test(name)) return /association/i.test(name) ? receptionRoom : clinicRoom; if (GYM.test(name)) return gymRoom; }
  if (PUBLIC.test(name)) return receptionRoom; if (BEAUTY.test(name)) return salonRoom;
  if (kind === 'bank') return bankRoom;
  if (kind === 'office') return receptionRoom;
  if (DOLLAR.test(name)) return dollarRoom; if (GIFTS.test(name)) return giftRoom; if (theme && MARKET.test(name)) return miniRoom;
  if (theme === 'supermarket') return !menu || menu === 'grocery' || menu === 'mini' ? groceryRoom : miniRoom;
  if (theme === 'clothing') return /value village|thrift|salvation|second|consign|mission|old fashion/i.test(name) ? thriftRoom : clothesRoom;
  if (AUTO.test(name) && !/canadian tire/i.test(name) && /boutique|bigbox|fuelshop|supermarket/.test(theme)) return autoRoom;
  if (theme === 'coffee') return /tim horton|robin|donut|doughnut/i.test(name) ? timsRoom : cafeRoom;
  if (theme === 'boutique') return SALON.test(name) ? salonRoom : menu === 'office' || DESK.test(name) || !b?.chain && !SHOP.test(name) ? receptionRoom : giftRoom;
  if (theme === 'fastfood' && (menu === 'subs' || /\bsubs?\b|subway|donair|pita|wrap/i.test(name))) return subRoom;
  if (theme === 'restaurant' && PUB.test(name)) return pubRoom; if (theme === 'restaurant' && NOODLE.test(name)) return noodleRoom;
  return ROOM[theme] || null;
}
