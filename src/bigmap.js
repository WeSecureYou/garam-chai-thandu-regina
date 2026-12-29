// Full GTA-style city map: unified POI registry, cached vector blips, clustering, legend/search, place cards & radar helpers.
import './bigmap.css';
import { PN } from './missions.js';
import { FAKE } from './shops.js';
import { hoursText, isOpen } from './brands.js';
import { guide, dist, mins } from './nav.js';
import { esc } from './hud.js';
import { UI } from './story.js';

const X = (gu, en) => ({ gu, en });

// Known Gujarati names for major Regina shops (keeps map readable in Gujarati mode)
const GU_NAMES = {
  'Tim Hortons': 'ટિમ હોર્ટન્સ', 'Subway': 'સબવે', 'Dollarama': 'ડોલરામા', 'Safeway': 'સેફવે',
  'Shoppers Drug Mart': 'શોપર્સ ડ્રગ માર્ટ', '7-Eleven': 'સેવન ઇલેવન', 'Starbucks': 'સ્ટારબક્સ',
  'Cornwall Centre': 'કોર્નવોલ સેન્ટર', 'Brandt Centre': 'બ્રાન્ડ્ટ સેન્ટર',
  'Regina City Hall': 'રેજાઈના સિટી હોલ', 'Casino Regina': 'કસિનો રેજાઈના',
  'Regina Public Library Central Branch': 'રેજાઈના પબ્લિક લાઇબ્રેરી',
  'Globe Theatre': 'ગ્લોબ થિયેટર', 'Royal Saskatchewan Museum': 'રોયલ સસ્કેચવન મ્યુઝિયમ',
  'Conexus Arts Centre': 'કોનેક્સસ આર્ટ્સ સેન્ટર', 'Saskatchewan Science Centre': 'સાયન્સ સેન્ટર',
  'Value Village': 'વેલ્યુ વિલેજ', 'Rasoi Indian Restaurant': 'રસોઈ રેસ્ટોરન્ટ',
  'Caraway Grill': 'કેરાવે ગ્રિલ', 'Dawat India': 'દાવત ઇન્ડિયા', 'Royal Paan': 'રોયલ પાન',
  'Spice Bazaar': 'સ્પાઇસ બજાર', 'Tandoori Kebab': 'તંદૂરી કબાબ', 'Canada Post': 'કેનેડા પોસ્ટ',
  'Hotel Saskatchewan Radisson Plaza': 'હોટેલ સસ્કેચવન',
  'Holy Rosary Cathedral': 'હોલી રોઝરી કેથેડ્રલ', 'Western Pizza': 'વેસ્ટર્ન પિઝા',
  'Houston Pizza': 'હ્યુસ્ટન પિઝા', 'Italian Star Deli': 'ઇટાલિયન સ્ટાર ડેલી',
  'A&W': 'એ એન્ડ ડબલ્યુ', "McDonald's": 'મેકડોનાલ્ડ્સ', 'Bushwakker Brewing': 'બુશવેકર',
  'Esso': 'એસો', 'Petro-Canada': 'પેટ્રો કેનેડા', "Domino's": 'ડોમિનોઝ',
  'Burger King': 'બર્ગર કિંગ', "Smitty's": 'સ્મિટીઝ',
  '13th Ave Coffee House': '૧૩મી એવન્યુ કોફી હાઉસ',
  'Saskatchewan Legislative Building': 'સસ્કેચવન લેજિસ્લેચર',
  'Regina Police Service HQ': 'રેજાઈના પોલીસ હેડક્વાર્ટર',
  'Regina Halal Market': 'રેજાઈના હલાલ માર્કેટ',
  'Real Canadian Superstore': 'સુપરસ્ટોર', 'Walmart': 'વોલમાર્ટ', 'Sobeys': 'સોબીઝ',
  'Save-On-Foods': 'સેવ-ઓન-ફૂડ્સ', 'No Frills': 'નો ફ્રિલ્સ', 'Co-op': 'કો-ઓપ', 'Costco': 'કોસ્ટકો',
  'Best Buy': 'બેસ્ટ બાય', 'Staples': 'સ્ટેપલ્સ', 'Canadian Tire': 'કેનેડિયન ટાયર',
  'The Home Depot': 'હોમ ડેપો', 'Home Depot': 'હોમ ડેપો', 'RONA': 'રોના', "Wendy's": 'વેન્ડીઝ',
  'KFC': 'કેએફસી', 'Taco Bell': 'ટાકો બેલ', 'Popeyes': 'પોપાઈઝ', 'Dairy Queen': 'ડેરી ક્વીન',
  'Pizza Hut': 'પિઝા હટ', 'Pizza 73': 'પિઝા ૭૩', 'Boston Pizza': 'બોસ્ટન પિઝા',
  'RBC': 'RBC બેંક', 'TD': 'TD બેંક', 'ScotiaBank': 'સ્કોશિયા બેંક', 'BMO': 'BMO બેંક',
  'CIBC': 'CIBC બેંક', 'Conexus Credit Union': 'કોનેક્સસ ક્રેડિટ યુનિયન',
  'Affinity Credit Union': 'એફિનિટી ક્રેડિટ યુનિયન', 'SaskTel': 'સસ્કટેલ',
  'Queen City Performance': 'ક્વીન સિટી પરફોર્મન્સ',
  'Research and Innovation Centre': 'રિસર્ચ એન્ડ ઇનોવેશન સેન્ટર',
  'Regina Transit Garage': 'રેજાઈના ટ્રાન્ઝિટ ગેરેજ',
  [FAKE.mart.en]: FAKE.mart.gu, [FAKE.vault.en]: FAKE.vault.gu,
};

// Category definitions: calm, readable GTA-style palette; imp=1 never clusters & stays above clusters
export const CATS = [
  { id: 'home', gu: 'ઘર', en: 'Home', color: '--t0', ink: '--on-light', glyph: 'house', imp: 1 },
  { id: 'mission', gu: 'મિશન', en: 'Missions', color: '--warn', ink: '--on-light', glyph: 'star', imp: 1 },
  { id: 'hospital', gu: 'હોસ્પિટલ', en: 'Hospitals', color: '--bad', ink: '--t0', glyph: 'cross', imp: 1 },
  { id: 'police', gu: 'પોલીસ સ્ટેશન', en: 'Police', color: '--cold', ink: '--on-light', glyph: 'shield', imp: 1 },
  { id: 'airport', gu: 'એરપોર્ટ', en: 'Airport', color: '--t0', ink: '--on-light', glyph: 'plane', imp: 1 },
  { id: 'station', gu: 'રેલવે સ્ટેશન', en: 'Train station', color: '--t0', ink: '--on-light', glyph: 'train', imp: 1 },
  { id: 'dealer', gu: 'કાર શોરૂમ', en: 'Car dealer', color: '--t0', ink: '--on-light', glyph: 'car', imp: 1 },
  { id: 'mall', gu: 'મોલ', en: 'Malls', color: '--t0', ink: '--on-light', glyph: 'bag', imp: 1 },
  { id: 'vault', gu: 'ખજાનો / લૂંટ', en: 'Vault / heist', color: '--t0', ink: '--on-light', glyph: 'lock', imp: 1 },
  { id: 'landmark', gu: 'જાણીતી જગ્યાઓ', en: 'Landmarks', color: '--t0', ink: '--on-light', glyph: 'monument', imp: 1 },
  { id: 'friend', gu: 'મિત્રો', en: 'Friends', color: '--good', ink: '--on-light', glyph: 'person', imp: 1 },
  { id: 'car', gu: 'તારી ગાડી', en: 'Your car', color: '--t0', ink: '--on-light', glyph: 'car', imp: 1 },
  { id: 'stall', gu: 'ચા અને નાસ્તાની લારી', en: 'Chai & food stalls', color: '--g2', ink: '--warn', glyph: 'chai', imp: 0 },
  { id: 'food', gu: 'રેસ્ટોરન્ટ અને ફાસ્ટ ફૂડ', en: 'Restaurants & food', color: '--g2', ink: '--warn', glyph: 'burger', imp: 0 },
  { id: 'cafe', gu: 'કાફે અને બેકરી', en: 'Cafes & bakeries', color: '--g2', ink: '--warn', glyph: 'cup', imp: 0 },
  { id: 'mart', gu: 'કરિયાણું અને સ્ટોર', en: 'Groceries & shops', color: '--g2', ink: '--t0', glyph: 'cart', imp: 0 },
  { id: 'pharm', gu: 'દવાની દુકાન', en: 'Pharmacy', color: '--g2', ink: '--cold', glyph: 'pill', imp: 0 },
  { id: 'bank', gu: 'બેંક અને ATM', en: 'Banks', color: '--g2', ink: '--cold', glyph: 'bank', imp: 0 },
  { id: 'wear', gu: 'કપડાં અને સ્પોર્ટ્સ', en: 'Clothes', color: '--g2', ink: '--t0', glyph: 'shirt', imp: 0 },
  { id: 'tech', gu: 'ઇલેક્ટ્રોનિક્સ', en: 'Electronics', color: '--g2', ink: '--t0', glyph: 'plug', imp: 0 },
  { id: 'hardware', gu: 'ઘર અને હાર્ડવેર', en: 'Home & hardware', color: '--g2', ink: '--t0', glyph: 'hammer', imp: 0 },
  { id: 'tune', gu: 'ટ્યુનિંગ ગેરેજ', en: 'Tuning shops', color: '--g2', ink: '--t0', glyph: 'wrench', imp: 0 },
  { id: 'job', gu: 'ઓફિસ અને નોકરી', en: 'Jobs & offices', color: '--g2', ink: '--cold', glyph: 'briefcase', imp: 0 },
];
export const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
// Colours come from ui.css, read once: light plates are places that matter, dark plates everyday shops.
let ink;
function tones() {
  if (ink) return ink;
  const css = getComputedStyle(document.documentElement), v = k => css.getPropertyValue(k).trim();
  for (const c of CATS) { c.color = v(c.color); c.ink = v(c.ink); }
  return ink = { g0: v('--g0'), g2: v('--g2'), g3: v('--g3'), t0: v('--t0'), t1: v('--t1'), dark: v('--on-light'), flare: v('--flare'), onFlare: v('--on-flare'), good: v('--good') };
}

// Simple crisp 24x24 glyphs drawn identically on canvas and inline SVG
const GLYPHS = {
  house: g => { g.beginPath(); g.moveTo(0, -6.5); g.lineTo(6.8, -0.5); g.lineTo(4.8, -0.5); g.lineTo(4.8, 5.8); g.lineTo(1.5, 5.8); g.lineTo(1.5, 1.8); g.lineTo(-1.5, 1.8); g.lineTo(-1.5, 5.8); g.lineTo(-4.8, 5.8); g.lineTo(-4.8, -0.5); g.lineTo(-6.8, -0.5); g.closePath(); g.fill(); },
  star: g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 3.1 : 6.9; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); },
  cross: g => { g.fillRect(-2.1, -6.2, 4.2, 12.4); g.fillRect(-6.2, -2.1, 12.4, 4.2); },
  shield: g => { g.beginPath(); g.moveTo(0, -6.8); g.lineTo(5.6, -4.4); g.lineTo(5.2, 0.8); g.quadraticCurveTo(4.6, 4.9, 0, 7); g.quadraticCurveTo(-4.6, 4.9, -5.2, 0.8); g.lineTo(-5.6, -4.4); g.closePath(); g.fill(); },
  plane: g => { g.beginPath(); g.moveTo(0, -7); g.lineTo(1.5, -2.4); g.lineTo(6.8, 1); g.lineTo(6.8, 2.7); g.lineTo(1.5, 1.2); g.lineTo(1.2, 4.6); g.lineTo(3.2, 6); g.lineTo(3.2, 7.1); g.lineTo(0, 6); g.lineTo(-3.2, 7.1); g.lineTo(-3.2, 6); g.lineTo(-1.2, 4.6); g.lineTo(-1.5, 1.2); g.lineTo(-6.8, 2.7); g.lineTo(-6.8, 1); g.lineTo(-1.5, -2.4); g.closePath(); g.fill(); },
  train: g => { g.beginPath(); g.roundRect(-4.6, -6.2, 9.2, 9.8, 2); g.fill(); g.fillStyle = 'rgba(13,27,42,.55)'; g.fillRect(-3.1, -4.2, 6.2, 3.2); g.fillStyle = g._ink; g.beginPath(); g.arc(-2.2, 1.5, .95, 0, 7); g.arc(2.2, 1.5, .95, 0, 7); g.fill(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-3.2, 3.8); g.lineTo(-4.6, 6.6); g.moveTo(3.2, 3.8); g.lineTo(4.6, 6.6); g.stroke(); },
  car: g => { g.beginPath(); g.moveTo(-5.4, -0.5); g.lineTo(-3.6, -4.6); g.lineTo(3.6, -4.6); g.lineTo(5.4, -0.5); g.lineTo(6.2, -0.1); g.lineTo(6.2, 4.2); g.lineTo(4.8, 4.2); g.lineTo(4.8, 5.7); g.lineTo(3.0, 5.7); g.lineTo(3.0, 4.2); g.lineTo(-3.0, 4.2); g.lineTo(-3.0, 5.7); g.lineTo(-4.8, 5.7); g.lineTo(-4.8, 4.2); g.lineTo(-6.2, 4.2); g.lineTo(-6.2, -0.1); g.closePath(); g.fill(); g.fillStyle = g._bg; g.beginPath(); g.moveTo(-3.5, -0.9); g.lineTo(-2.4, -3.2); g.lineTo(2.4, -3.2); g.lineTo(3.5, -0.9); g.closePath(); g.fill(); g.fillRect(-4.6, 1.2, 2.2, 1.3); g.fillRect(2.4, 1.2, 2.2, 1.3); },
  bag: g => { g.beginPath(); g.roundRect(-5.2, -2.2, 10.4, 8.2, 1.5); g.fill(); g.lineWidth = 1.7; g.beginPath(); g.arc(0, -2.2, 2.8, Math.PI, 0); g.stroke(); },
  lock: g => { g.lineWidth = 1.8; g.beginPath(); g.arc(0, -2.2, 3.1, Math.PI, 0); g.stroke(); g.beginPath(); g.roundRect(-5, -1.6, 10, 7.6, 1.6); g.fill(); g.fillStyle = g._bg; g.beginPath(); g.arc(0, 1.8, 1.3, 0, 7); g.fill(); g.fillRect(-.6, 2.4, 1.2, 2); },
  monument: g => { g.beginPath(); g.moveTo(0, -6.9); g.lineTo(2.4, -3.4); g.lineTo(2.8, 4.2); g.lineTo(-2.8, 4.2); g.lineTo(-2.4, -3.4); g.closePath(); g.fill(); g.fillRect(-5.4, 4.5, 10.8, 2); },
  person: g => { g.beginPath(); g.arc(0, -2.8, 2.8, 0, 7); g.fill(); g.beginPath(); g.moveTo(-5.2, 6); g.quadraticCurveTo(-5, 0.8, 0, 0.8); g.quadraticCurveTo(5, 0.8, 5.2, 6); g.closePath(); g.fill(); },
  chai: g => { g.beginPath(); g.moveTo(-4.8, -1.8); g.lineTo(4.8, -1.8); g.lineTo(3.4, 6); g.lineTo(-3.4, 6); g.closePath(); g.fill(); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-2, -3.6); g.quadraticCurveTo(-0.5, -5.2, -2, -6.7); g.moveTo(2, -3.6); g.quadraticCurveTo(3.5, -5.2, 2, -6.7); g.stroke(); },
  cup: g => { g.beginPath(); g.moveTo(-4.8, -2.8); g.lineTo(3.4, -2.8); g.lineTo(2.6, 4.4); g.lineTo(-4, 4.4); g.closePath(); g.fill(); g.lineWidth = 1.6; g.beginPath(); g.arc(3.6, 0.4, 2.1, -1.35, 1.45); g.stroke(); g.fillRect(-5.6, 5, 9.6, 1.4); },
  burger: g => { g.beginPath(); g.arc(0, -1, 5.8, Math.PI, 0); g.closePath(); g.fill(); g.fillRect(-6, 0.2, 12, 1.9); g.beginPath(); g.roundRect(-5.6, 3.2, 11.2, 2.5, 1.2); g.fill(); },
  cart: g => { g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6.2, -5.2); g.lineTo(-4.2, -5.2); g.lineTo(-2.6, 2.2); g.lineTo(4.8, 2.2); g.lineTo(6, -2.8); g.lineTo(-3.6, -2.8); g.stroke(); g.beginPath(); g.arc(-1.8, 5, 1.4, 0, 7); g.arc(3.8, 5, 1.4, 0, 7); g.fill(); },
  pill: g => { g.save(); g.rotate(-Math.PI / 4); g.lineWidth = 1.5; g.beginPath(); g.roundRect(-6.2, -2.8, 12.4, 5.6, 2.8); g.stroke(); g.beginPath(); g.roundRect(-6.2, -2.8, 6.2, 5.6, [2.8, 0, 0, 2.8]); g.fill(); g.restore(); },
  bank: g => { g.beginPath(); g.moveTo(0, -6.5); g.lineTo(6.4, -2.6); g.lineTo(-6.4, -2.6); g.closePath(); g.fill(); for (const x of [-4.4, -.9, 2.6]) g.fillRect(x, -1.6, 1.8, 5.5); g.fillRect(-6.2, 4.6, 12.4, 1.8); },
  shirt: g => { g.beginPath(); g.moveTo(-2.8, -5.8); g.lineTo(-6.6, -3.2); g.lineTo(-5.2, -.2); g.lineTo(-3.6, -1.2); g.lineTo(-3.6, 5.8); g.lineTo(3.6, 5.8); g.lineTo(3.6, -1.2); g.lineTo(5.2, -.2); g.lineTo(6.6, -3.2); g.lineTo(2.8, -5.8); g.quadraticCurveTo(0, -3.6, -2.8, -5.8); g.closePath(); g.fill(); },
  plug: g => { g.lineWidth = 1.7; g.beginPath(); g.moveTo(-2.4, -6.2); g.lineTo(-2.4, -2.6); g.moveTo(2.4, -6.2); g.lineTo(2.4, -2.6); g.moveTo(0, 2.6); g.lineTo(0, 6.4); g.stroke(); g.beginPath(); g.moveTo(-4.6, -2.6); g.lineTo(4.6, -2.6); g.lineTo(4.6, -.6); g.arc(0, -.6, 4.6, 0, Math.PI); g.closePath(); g.fill(); },
  hammer: g => { g.save(); g.rotate(-Math.PI / 4); g.fillRect(-1.2, -2, 2.4, 8.8); g.beginPath(); g.roundRect(-4.6, -5.6, 9.2, 3.8, 1); g.fill(); g.restore(); },
  wrench: g => { g.save(); g.rotate(-Math.PI / 4); g.fillRect(-1.4, -2.2, 2.8, 8.8); g.beginPath(); g.arc(0, -3.4, 3.6, -.7, Math.PI + .7, false); g.lineTo(-1.3, -1.8); g.lineTo(-1.3, -4.6); g.lineTo(1.3, -4.6); g.lineTo(1.3, -1.8); g.closePath(); g.fill(); g.restore(); },
  briefcase: g => { g.beginPath(); g.roundRect(-5.8, -2.8, 11.6, 8.4, 1.5); g.fill(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-2.4, -2.8); g.lineTo(-2.4, -5); g.lineTo(2.4, -5); g.lineTo(2.4, -2.8); g.stroke(); g.fillStyle = g._bg; g.fillRect(-5.8, .3, 11.6, 1.1); },
  waypoint: g => { g.beginPath(); g.arc(0, -1.8, 4.4, Math.PI * .82, Math.PI * .18, false); g.lineTo(0, 6.4); g.closePath(); g.fill(); g.fillStyle = g._bg; g.beginPath(); g.arc(0, -1.8, 1.8, 0, 7); g.fill(); },
};

// SVG versions for HTML legend & place card (crisp at any DPI)
const SVG_PATHS = {
  house: '<path d="M12 4 3.5 11.5H6.5V20h3.5v-5h4v5h3.5v-8.5h3L12 4z" fill="currentColor"/>',
  star: '<path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="currentColor"/>',
  cross: '<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z" fill="currentColor"/>',
  shield: '<path d="M12 3l7 3v5.5c0 4.6-3 8.1-7 9.5-4-1.4-7-4.9-7-9.5V6l7-3z" fill="currentColor"/>',
  plane: '<path d="M12 2.5l2 6.5 6.5 4v2.2l-6.5-2-.4 4.3 2.5 1.8V21l-4.1-1.3L7.9 21v-1.7l2.5-1.8-.4-4.3-6.5 2V13l6.5-4 2-6.5z" fill="currentColor"/>',
  train: '<rect x="6" y="3.5" width="12" height="12.5" rx="2.5" fill="currentColor"/><rect x="8.2" y="6" width="7.6" height="4" rx=".6" fill="var(--icbg,#0b1420)"/><path d="M8 16.5L6 20.5M16 16.5l2 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  car: '<path d="M5.5 11.2l2-5.2h9l2 5.2 1 .5v5.2h-1.8v1.6h-2.2v-1.6H8.5v1.6H6.3v-1.6H4.5v-5.2l1-.5z" fill="currentColor"/><path d="M7.8 10.6l1.3-3h5.8l1.3 3H7.8z" fill="var(--icbg,#0b1420)"/>',
  bag: '<rect x="5" y="9" width="14" height="11" rx="2" fill="currentColor"/><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="currentColor" stroke-width="2"/>',
  lock: '<path d="M8.2 10V7.6a3.8 3.8 0 0 1 7.6 0V10" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5.5" y="10" width="13" height="10" rx="2" fill="currentColor"/>',
  monument: '<path d="M12 3l3 4.5.5 10h-7l.5-10L12 3zM5.5 18h13v2.5h-13z" fill="currentColor"/>',
  person: '<circle cx="12" cy="8.2" r="3.4" fill="currentColor"/><path d="M5.5 19.5c.4-4.2 3-6.5 6.5-6.5s6.1 2.3 6.5 6.5z" fill="currentColor"/>',
  chai: '<path d="M6.2 9.5h11.6L16 19.5H8L6.2 9.5z" fill="currentColor"/><path d="M9.5 7Q11 5.2 9.5 3.5M14.5 7Q16 5.2 14.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  cup: '<path d="M5.5 8.5h10l-1 8.5h-8l-1-8.5z" fill="currentColor"/><path d="M15.5 10h1.5a2.2 2.2 0 0 1 0 4.4h-1.8M4.5 19.2h12.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  burger: '<path d="M4.5 11.2a7.5 6 0 0 1 15 0z" fill="currentColor"/><rect x="4" y="12.6" width="16" height="2.4" rx="1" fill="currentColor"/><rect x="4.6" y="16.2" width="14.8" height="3.2" rx="1.6" fill="currentColor"/>',
  cart: '<path d="M3.5 5.5H6l2 9.5h9.5l1.6-6.5H6.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.2" cy="18.2" r="1.7" fill="currentColor"/><circle cx="16.4" cy="18.2" r="1.7" fill="currentColor"/>',
  pill: '<g transform="rotate(-45 12 12)"><rect x="4.5" y="8.2" width="15" height="7.6" rx="3.8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.3 8.2H12v7.6H8.3a3.8 3.8 0 0 1 0-7.6z" fill="currentColor"/></g>',
  bank: '<path d="M12 3.8L3.8 8.8h16.4L12 3.8zM5.6 10.2h2.4v7H5.6zm5.2 0h2.4v7h-2.4zm5.2 0h2.4v7H16zm-12 8.2h16v2.2H4z" fill="currentColor"/>',
  shirt: '<path d="M8.5 4.5L3.5 8l2 3.6L7.5 10.3V20h9v-9.7l2 1.3 2-3.6-5-3.5C14 6.5 10 6.5 8.5 4.5z" fill="currentColor"/>',
  plug: '<path d="M8.5 4v4.5M15.5 4v4.5M12 15v5.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M6.5 8.5h11v2.5a5.5 5.5 0 0 1-11 0V8.5z" fill="currentColor"/>',
  hammer: '<g transform="rotate(-45 12 12)"><rect x="10.4" y="9" width="3.2" height="11.5" rx="1" fill="currentColor"/><rect x="6" y="4.5" width="12" height="4.8" rx="1.2" fill="currentColor"/></g>',
  wrench: '<path d="M15.5 4.5a4.5 4.5 0 0 0-5.4 5.9L4.3 16.2a2 2 0 1 0 2.8 2.8l5.8-5.8a4.5 4.5 0 0 0 5.9-5.4l-2.6 2.6-2.8-2.8 2.6-2.6z" fill="currentColor"/>',
  briefcase: '<rect x="4" y="8" width="16" height="11.5" rx="2" fill="currentColor"/><path d="M9 8V5.8A1.3 1.3 0 0 1 10.3 4.5h3.4A1.3 1.3 0 0 1 15 5.8V8" fill="none" stroke="currentColor" stroke-width="2"/>',
  waypoint: '<path d="M12 3a6.5 6.5 0 0 0-6.5 6.5c0 4.8 6.5 11.5 6.5 11.5s6.5-6.7 6.5-11.5A6.5 6.5 0 0 0 12 3zm0 8.8a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6z" fill="currentColor"/>',
};

export function iconSvg(catId, sz = 22) {
  const I = tones(), c = CAT[catId] || { color: I.flare, ink: I.onFlare, glyph: catId === 'waypoint' ? 'waypoint' : 'monument' };
  return `<span class="fm-ic" style="width:${sz}px;height:${sz}px;background:${c.color};color:${c.ink};--icbg:${c.color}"><svg viewBox="0 0 24 24" width="${Math.round(sz * .72)}" height="${Math.round(sz * .72)}">${SVG_PATHS[c.glyph] || SVG_PATHS.monument}</svg></span>`;
}

// Offscreen cached marker canvases per category + pixel size (smooth 60 fps blitting)
const iconCache = new Map();
function getIconCanvas(catId, pxSize, dtBadge, selected) {
  const sz = Math.max(12, Math.round(pxSize));
  const key = `${catId}:${sz}:${dtBadge ? 1 : 0}:${selected ? 1 : 0}`;
  let c = iconCache.get(key);
  if (c) return c;
  const pad = Math.ceil(sz * 0.24) + (selected ? 6 : 2);
  const full = sz + pad * 2;
  c = document.createElement('canvas');
  c.width = c.height = full;
  const g = c.getContext('2d');
  const cx = full / 2, cy = full / 2, r = sz / 2;
  const I = tones(), base = catId === 'waypoint' ? { color: I.flare, ink: I.onFlare, glyph: 'waypoint' }
    : catId === 'taxi' ? { color: I.good, ink: I.dark, glyph: 'car' }
      : CAT[catId] || CAT.landmark;
  const cat = selected ? { ...base, color: I.flare, ink: I.onFlare } : base;

  // Soft drop outline + filled rounded-square GTA blip
  g.save();
  g.translate(cx, cy);
  const rr = Math.max(2, r * 0.26);
  g.fillStyle = I.g0;
  g.beginPath();
  g.roundRect(-r - 1.8, -r - 1.8, (r + 1.8) * 2, (r + 1.8) * 2, rr + 1.4);
  g.fill();
  g.fillStyle = cat.color;
  g.beginPath();
  g.roundRect(-r, -r, r * 2, r * 2, rr);
  g.fill();

  // Crisp inner glyph
  const gs = r / 8.8;
  g.scale(gs, gs);
  g.fillStyle = cat.ink;
  g.strokeStyle = cat.ink;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g._bg = cat.color;
  g._ink = cat.ink;
  (GLYPHS[cat.glyph] || GLYPHS.monument)(g);
  g.restore();

  if (iconCache.size > 400) iconCache.clear();
  iconCache.set(key, c);
  return c;
}

const clusterCache = new Map();
function getClusterCanvas(count, color, pxSize) {
  const sz = Math.max(20, Math.round(pxSize));
  const label = count > 99 ? '99+' : String(count);
  const key = `${label}:${color}:${sz}`;
  let c = clusterCache.get(key);
  if (c) return c;
  const pad = 4, full = sz + pad * 2;
  c = document.createElement('canvas');
  c.width = c.height = full;
  const g = c.getContext('2d');
  const cx = full / 2, cy = full / 2, r = sz / 2;
  const I = tones();
  g.fillStyle = I.t0;
  g.strokeStyle = I.g0;
  g.lineWidth = sz * .2;
  g.lineJoin = 'round';
  g.font = `700 ${Math.round(sz * .74)}px Anek,system-ui,sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.strokeText(label, cx, cy + .6);
  g.fillText(label, cx, cy + .6);
  if (clusterCache.size > 300) clusterCache.clear();
  clusterCache.set(key, c);
  return c;
}

// Classify every G.shops.list entry into a legend category (never drops a shop)
function shopCat(s) {
  if (s.kind === 'vault') return 'vault';
  if (s.kind === 'bank') return 'bank';
  if (s.kind === 'cafe') return 'cafe';
  if (s.kind === 'food') return 'food';
  if (s.kind === 'pharm') return 'pharm';
  if (s.kind === 'tech') return 'tech';
  if (s.kind === 'wear') return 'wear';
  if (s.kind === 'mall') return 'mall';
  if (s.kind === 'tune') return 'tune';
  if (s.kind === 'office' || s.kind === 'dc') return 'job';
  const th = s.theme || s.brand?.theme;
  if (th === 'bigbox' || th === 'furniture') return 'hardware';
  if (/home depot|rona|lowe|canadian tire|princess auto|peavey|brick|leon|ikea|homesense|hardware|furniture|mattress|carpet|cabinet|lighting|plumbing|metals|paint|depot/i.test(s.name)) return 'hardware';
  return 'mart';
}

function streetOf(G, x, z) {
  const q = G.roads?.near(x, z, e => e.n >= 0, 3);
  return q ? G.M.names[q.e.n] : 'Regina';
}

function guName(en, fallback) {
  return fallback || GU_NAMES[en] || en;
}

// Hours helper for any POI
function hoursFor(p) {
  if (p.hours) return p.hours;
  if (p.cat === 'bank') return [8, 20];
  if (['home', 'hospital', 'police', 'airport', 'station', 'vault', 'stall', 'car', 'friend', 'mission', 'landmark'].includes(p.cat)) return [0, 24];
  return [8, 22];
}

// Build unified list of every usable place from real game data (never hand-typed coordinates)
export function pois(G) {
  const out = [];
  const seen = new Set();
  const add = p => {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) return;
    if (seen.has(p.id)) return;
    seen.add(p.id);
    out.push(p);
  };
  const t = G.sky?.time ?? 12;

  // 1. Home
  if (G.life?.home) {
    const h = G.life.spot(G.life.home.id);
    if (h) {
      const sub = h.st || streetOf(G, h.x, h.z);
      add({
        id: 'home:' + G.life.home.id,
        cat: 'home',
        gu: G.life.home.type?.gu || 'ઘર',
        en: G.life.home.type?.en || 'Home',
        x: h.x, z: h.z, open: true, sub, hours: [0, 24], imp: 1,
      });
    }
  }

  // 2. Hospitals (hooked cleanly for G.hospitals?.() returning [{id,gu,en,x,z}])
  const hosps = typeof G.hospitals === 'function' ? (G.hospitals() || []) : [];
  for (const h of hosps) {
    add({
      id: 'hosp:' + (h.id || `${Math.round(h.x)},${Math.round(h.z)}`),
      cat: 'hospital',
      gu: h.gu || 'હોસ્પિટલ',
      en: h.en || 'Hospital',
      x: h.x, z: h.z, open: true, sub: h.sub || streetOf(G, h.x, h.z), hours: [0, 24], imp: 1,
    });
  }

  // 3. Airport
  const air = G.airport?.blip?.();
  if (air) {
    add({
      id: 'airport:yqr',
      cat: 'airport',
      gu: 'રેજાઈના એરપોર્ટ (YQR)',
      en: 'Regina Airport (YQR)',
      x: air.x, z: air.z, open: true, sub: streetOf(G, air.x, air.z), hours: [0, 24], imp: 1,
    });
  }

  // 4. Car dealer (Raja Motors)
  const dealer = G.showroom?.blip?.();
  if (dealer) {
    add({
      id: 'dealer:raja',
      cat: 'dealer',
      gu: 'રાજા મોટર્સ',
      en: 'Raja Motors',
      x: dealer.x, z: dealer.z, open: true, sub: streetOf(G, dealer.x, dealer.z), hours: [0, 24], imp: 1,
    });
  }

  // 5. Train station
  const stDoor = G.rail?.station?.door;
  if (stDoor) {
    add({
      id: 'station:regina',
      cat: 'station',
      gu: 'રેજાઈના રેલવે સ્ટેશન',
      en: 'Regina Station',
      x: stDoor.x, z: stDoor.z, open: true, sub: streetOf(G, stDoor.x, stDoor.z), hours: [0, 24], imp: 1,
    });
  }

  // 6. All real shop doors in G.shops.list (guaranteed every entry present!)
  let hasMallCornwall = false;
  for (const s of G.shops?.list || []) {
    const cat = shopCat(s);
    if (cat === 'mall' && s.name === 'Cornwall Centre') hasMallCornwall = true;
    const hours = s.kind === 'bank' ? [8, 20] : s.kind === 'vault' ? [0, 24] : (s.brand?.hours || [5, 24]);
    const open = G.shops.open ? !!G.shops.open(s) : isOpen(hours, t);
    const sub = s._st ||= streetOf(G, s.x, s.z);
    add({
      id: 'shop:' + s.id,
      shopId: s.id,
      cat,
      gu: s.fake ? FAKE.mart.gu : s.kind === 'vault' ? FAKE.vault.gu : guName(s.name),
      en: s.name,
      x: s.x, z: s.z, open, sub, hours,
      drivethru: !!s.brand?.drive,
      imp: CAT[cat].imp ? 1 : 0,
    });
  }

  // 7. Chai and food stalls
  for (let i = 0; i < (G.stalls?.list?.length || 0); i++) {
    const s = G.stalls.list[i];
    const sub = s._st ||= streetOf(G, s.x, s.z);
    const gu = s.main && s.id === 'chai' ? PN.chaistall[0] : s.main && s.id === 'dhaba' ? PN.dhaba[0] : (s.spec?.gu || 'લારી');
    const en = s.main && s.id === 'chai' ? PN.chaistall[1] : s.main && s.id === 'dhaba' ? PN.dhaba[1] : (s.spec?.en || 'Food stall');
    add({
      id: `stall:${s.id}:${i}`,
      cat: 'stall',
      gu, en,
      x: s.x, z: s.z, open: true, sub, hours: [0, 24], imp: s.main ? 1 : 0,
    });
  }

  // 8. Landmarks & Police HQ from G.places + PN
  for (const [k, p] of Object.entries(G.places || {})) {
    if (!PN[k] || k === 'chaistall' || k === 'dhaba') continue;
    if (k === 'cornwall' && hasMallCornwall) continue;
    const cat = k === 'policehq' ? 'police' : 'landmark';
    const sub = p._st ||= (p.road || streetOf(G, p.x, p.z));
    add({
      id: 'place:' + k,
      cat,
      gu: PN[k][0],
      en: PN[k][1],
      x: p.x, z: p.z, open: true, sub, hours: [0, 24], imp: 1,
    });
  }

  // 9. Active mission / next mission giver & scene (stays visible even when a custom waypoint is set)
  const isTarget = !!(G.missions?.cur || G.missions?.fare);
  const mg = G.missions?.goal?.() || (!isTarget && G.missions?.target?.() ? G.missions.person(G.missions.target().giver, G.missions.target().placeAt) : null);
  if (mg && Number.isFinite(mg.x) && Number.isFinite(mg.z)) {
    const cur = G.missions.cur?.m || G.missions.target?.();
    add({
      id: 'mission:goal',
      cat: 'mission',
      gu: isTarget ? (cur?.gu || 'ચાલુ મિશન') : (cur?.gu ? `મિશન: ${cur.gu}` : 'આગલું મિશન'),
      en: isTarget ? (cur?.en || 'Active objective') : (cur?.en ? `Mission: ${cur.en}` : 'Next mission'),
      x: mg.x, z: mg.z, open: true, sub: streetOf(G, mg.x, mg.z), hours: [0, 24], imp: 1,
    });
  }
  if (G.scenes?.cur?.p) {
    const sp = G.scenes.cur.p;
    add({
      id: 'mission:scene',
      cat: 'mission',
      gu: 'બનાવની જગ્યા',
      en: 'Street event',
      x: sp.x, z: sp.z, open: true, sub: streetOf(G, sp.x, sp.z), hours: [0, 24], imp: 1,
    });
  }

  // 10. Friends & online players
  for (const f of G.friends?.list || []) {
    add({
      id: 'friend:' + f.id,
      cat: 'friend',
      gu: f.gu,
      en: f.en,
      x: f.x, z: f.z, open: true, sub: streetOf(G, f.x, f.z), hours: [0, 24], imp: 1,
    });
  }
  for (const [id, o] of G.multi?.others || []) {
    if (!o?.d) continue;
    add({
      id: 'player:' + id,
      cat: 'friend',
      gu: o.d.n || 'મિત્ર',
      en: o.d.n || 'Player',
      x: o.d.x, z: o.d.z, open: true, sub: streetOf(G, o.d.x, o.d.z), hours: [0, 24], imp: 1,
    });
  }

  // 11. Your car (if parked away from player)
  if (G.homeCar && !G.homeCar.gone && G.homeCar !== G.player?.car) {
    add({
      id: 'car:mine',
      cat: 'car',
      gu: G.homeCar.spec?.gu || 'તારી ગાડી',
      en: G.homeCar.spec?.en || 'Your car',
      x: G.homeCar.x, z: G.homeCar.z, open: true, sub: streetOf(G, G.homeCar.x, G.homeCar.z), hours: [0, 24], imp: 1,
    });
  }

  return out;
}

// Fast throttled nearby-shops lookup for the round radar (250 m, max 14, nearest first)
let radarCache = { x: 1e9, z: 1e9, t: -9, out: [] };
export function nearbyShopBlips(G, x, z, r = 250, max = 14) {
  const now = G.time || 0;
  if (Math.hypot(x - radarCache.x, z - radarCache.z) < 18 && now - radarCache.t < 0.45 && radarCache.t >= 0) {
    return radarCache.out;
  }
  const S = G.shops;
  if (!S?.grid) return [];
  const cs = Math.ceil(r / 20), cx = Math.floor(x / 20), cz = Math.floor(z / 20), r2 = r * r;
  const found = [];
  for (let i = -cs; i <= cs; i++) {
    for (let j = -cs; j <= cs; j++) {
      const cell = S.grid.get((cx + i) + ',' + (cz + j));
      if (!cell) continue;
      for (const s of cell) {
        if (s.kind === 'tune') continue; // already shown by tune blips
        const d2 = (s.x - x) ** 2 + (s.z - z) ** 2;
        if (d2 <= r2) found.push([d2, s]);
      }
    }
  }
  found.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (let i = 0; i < found.length && i < max; i++) {
    const s = found[i][1], cat = shopCat(s);
    out.push({ x: s.x, z: s.z, kind: 'poi', cv: getIconCanvas(cat, 13, false, false) });
  }
  radarCache = { x, z, t: now, out };
  return out;
}

// Spatial grid for fast screen-space culling and hit testing
class SpatialGrid {
  constructor(items, cell = 140) {
    this.cell = cell;
    this.m = new Map();
    for (const p of items) {
      const k = Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell);
      let a = this.m.get(k);
      if (!a) this.m.set(k, a = []);
      a.push(p);
    }
  }
  query(x0, z0, x1, z1, out) {
    const c = this.cell;
    const i0 = Math.floor(x0 / c), i1 = Math.floor(x1 / c);
    const j0 = Math.floor(z0 / c), j1 = Math.floor(z1 / c);
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const a = this.m.get(i + ',' + j);
        if (!a) continue;
        for (let k = 0; k < a.length; k++) out.push(a[k]);
      }
    }
    return out;
  }
}

const nameOf = (lang, o) => lang === 'en' ? o.en : o.gu;
const bothOf = (lang, o) => o.gu === o.en ? esc(o.en) : lang === 'en' ? esc(o.en) : lang === 'gu' ? esc(o.gu) : `${esc(o.gu)} <small>${esc(o.en)}</small>`;

const $ = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

export function openBigMap(hud, back) {
  const G = hud.G;
  G.unlock();
  hud.sheet?.remove();
  hud.onClose = null;

  const lang = () => G.set.lang || 'both';
  const enMode = () => lang() === 'en';
  const t = (o) => enMode() ? o.en : o.gu;
  const hiddenSet = new Set(Array.isArray(G.set.mapHide) ? G.set.mapHide : []);
  const saveHidden = () => { G.set.mapHide = [...hiddenSet]; G.persist(); };

  const allPois = pois(G);
  const grid = new SpatialGrid(allPois, 160);
  const me = G.pos();
  const BB = G.M.bounds;
  const lo = Math.min(innerWidth / (BB[2] - BB[0]), innerHeight / (BB[3] - BB[1])) * 1.02;
  const v = { cx: me.x, cz: me.z, scale: 0.42 };

  // Build category stats & sorted lists for jumping nearest -> next nearest
  const byCat = new Map();
  for (const c of CATS) byCat.set(c.id, []);
  for (const p of allPois) byCat.get(p.cat)?.push(p);
  for (const list of byCat.values()) list.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
  const jumpIdx = new Map();

  let selected = null;
  let routeInfo = null; // { len, time } for current G.waypoint
  let sheetOpen = false;
  let searchQ = '';
  let activeCatJump = null;
  let drawList = []; // hit-test list of { x, y, r, poi?, cluster? }

  const isMobile = () => innerWidth <= 760 || innerHeight <= 560;

  tones();
  const s = hud.sheet = $(`<div id="full" class="fm">
    <canvas aria-label="${t(X('રેજાઈનાનો નકશો', 'Regina map'))}"></canvas>
    <aside class="fm-leg" id="fm-leg" aria-label="${esc(t(X('નકશાની સૂચિ', 'Places')))}">
      <div class="fm-top"><button class="back fm-back" type="button">${esc(enMode() ? UI.close.en : UI.close.gu)}</button></div>
      <div class="fm-find">
        <button class="fm-handle" type="button" aria-expanded="false" aria-controls="fm-body">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m5 15 7-7 7 7"/></svg>
          ${esc(t(X('જગ્યાઓ', 'Places')))}
        </button>
        <div class="fm-search-wrap">
        <input id="fm-q" type="text" inputmode="search" autocomplete="off" spellcheck="false" placeholder="${esc(t(X('ક્યાં જવું છે?', 'Where to?')))}" aria-label="${esc(t(X('જગ્યા શોધો', 'Search places')))}">
        <button id="fm-q-clr" type="button" hidden aria-label="${esc(t(X('ભૂંસો', 'Clear')))}"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 5l14 14M5 19 19 5"/></svg></button>
      </div>
      </div>
      <div class="fm-body" id="fm-body" role="list"></div>
      <div class="fm-tools">
        <button type="button" data-bulk="all">${esc(t(X('બધું બતાવો', 'Show all')))}</button>
        <button type="button" data-bulk="none">${esc(t(X('બધું છુપાવો', 'Hide all')))}</button>
      </div>
    </aside>
    <div class="fm-pill" id="fm-status" role="status"></div>
    <div class="zm fm-zm">
      <button data-z="2" class="w" type="button">${esc(t(X('હું', 'Me')))}</button>
      <button data-z="0" class="w" type="button">${esc(t(X('આખું શહેર', 'Whole city')))}</button>
      <button data-z="-1" type="button" aria-label="${t(X('નાનું કરો', 'Zoom out'))}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 12h16"/></svg></button>
      <button data-z="1" type="button" aria-label="${t(X('મોટું કરો', 'Zoom in'))}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 12h16M12 4v16"/></svg></button>
    </div>
    <div class="fm-card" id="fm-card" hidden></div>
  </div>`);
  document.body.append(s);

  const cv = s.querySelector('canvas');
  const statusEl = s.querySelector('#fm-status');
  const cardEl = s.querySelector('#fm-card');
  const legEl = s.querySelector('#fm-leg');
  const handleEl = s.querySelector('.fm-handle');
  const bodyEl = s.querySelector('#fm-body');
  const qEl = s.querySelector('#fm-q');
  const qClr = s.querySelector('#fm-q-clr');
  const backBtn = s.querySelector('.fm-back');
  hud.bk = backBtn;
  backBtn.focus({ preventScroll: true });

  function calcRoute(p) {
    if (!p) return null;
    const f = G.pos();
    const R = G.router?.route(f.x, f.z, p.x, p.z);
    if (R) {
      const gr = guide(G.M, R);
      return { len: gr.len, time: gr.time };
    }
    const d = Math.hypot(p.x - f.x, p.z - f.z) * 1.25;
    return { len: d, time: d / 10 };
  }

  function updateStatus() {
    if (G.waypoint) {
      const info = routeInfo || (routeInfo = calcRoute(G.waypoint));
      const d = dist(info.len), m = mins(info.time);
      statusEl.innerHTML = `<b>${esc(t(m))}</b><span>${esc(t(d))}</span>`;
      statusEl.classList.add('has-rt');
    } else {
      statusEl.textContent = t(X('જગ્યા પસંદ કરો કે ખાલી નકશા પર ટેપ કરો', 'Pick a place, or tap the map to drop a pin'));
      statusEl.classList.remove('has-rt');
    }
  }

  function setSheet(open) {
    if (!open) qEl.blur();
    sheetOpen = !!open;
    legEl.classList.toggle('open', sheetOpen);
    handleEl.setAttribute('aria-expanded', String(sheetOpen));
    s.classList.toggle('sheet-open', sheetOpen);
  }

  function renderCard(p) {
    if (!p) {
      cardEl.hidden = true;
      cardEl.innerHTML = '';
      s.classList.remove('has-card');
      return;
    }
    const cat = CAT[p.cat] || X('મૂકેલી પિન', 'Map pin');
    const isWp = !!(G.waypoint && Math.hypot(G.waypoint.x - p.x, G.waypoint.z - p.z) < 12);
    const info = calcRoute(p);
    const d = dist(info.len), m = mins(info.time);
    const driving = !!G.player?.car;
    const hrs = p.cat === 'waypoint' ? null : hoursText(hoursFor(p));
    const statusHtml = p.cat === 'waypoint' ? '' :
      `<span class="fm-badge ${p.open ? 'ok' : 'no'}">${esc(t(p.open ? X('ખુલ્લું છે', 'Open now') : X('બંધ છે', 'Closed')))}</span>` +
      (hrs ? `<span class="fm-hrs">${esc(t(hrs))}</span>` : '');
    const dtHtml = p.drivethru ? `<span class="fm-badge dt">${esc(t(X('ડ્રાઇવ-થ્રુ', 'Drive-thru')))}</span>` : '';

    cardEl.innerHTML = `
      <button class="fm-cx" type="button" aria-label="${esc(t(X('બંધ', 'Close')))}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 5l14 14M5 19 19 5"/></svg></button>
      <h3>${bothOf(lang(), p)}</h3>
      <p class="fm-sub">${esc(t(cat))}${p.sub ? `, ${esc(p.sub)}` : ''}</p>
      <div class="fm-meta"><span class="fm-dist"><b>${esc(t(m))}</b> ${esc(t(d))}</span><span>${statusHtml}</span>${dtHtml}</div>
      <div class="fm-acts">
        <button class="fm-btn pri" type="button" data-act="go">${esc(t(X('રસ્તો બતાવો', 'Directions')))}</button>
        ${driving ? '' : `<button class="fm-btn" type="button" data-act="cab">${esc(t(X('ટેક્સી બોલાવો', 'Call a cab')))}</button>`}
        ${isWp ? `<button class="fm-btn warn" type="button" data-act="unpin">${esc(t(X('પિન હટાવો', 'Remove pin')))}</button>` : ''}
      </div>`;
    cardEl.hidden = false;
    s.classList.add('has-card');
  }

  function selectPoi(p, pan = false) {
    selected = p;
    if (p && pan) {
      v.cx = p.x;
      v.cz = p.z;
      if (v.scale < 0.72) v.scale = Math.min(1.15, Math.max(v.scale, 0.82));
    }
    if (p && isMobile() && sheetOpen) setSheet(false);
    renderCard(p);
    dr(false);
  }

  function setWaypointAt(x, z, silent) {
    const q = G.edge.clamp({ x, z });
    G.waypoint = q;
    G.routeT = 0;
    G.navigate(0, true);
    routeInfo = calcRoute(q);
    updateStatus();
    if (!silent) G.hud.note(X('નકશા પર રસ્તો મૂકી દીધો', 'Route set on your map'), 'ok');
  }

  function clearWaypoint() {
    G.waypoint = null;
    G.routeT = 0;
    G.navigate(0, true);
    routeInfo = null;
    updateStatus();
  }

  function callCabAt(p) {
    setWaypointAt(p.x, p.z, true);
    cleanup();
    hud.sheet?.remove();
    hud.sheet = null;
    hud.bk = null;
    hud.onClose = null;
    G.play();
    G.phone.open('ride');
    G.phone.arg = 'go/pin';
    G.phone.render();
  }

  // Render legend categories or search results inside #fm-body
  function renderLegend() {
    const q = searchQ.trim().toLowerCase();
    qClr.hidden = !q;
    if (q) {
      // "Park" should find Victoria Park before a business on Park Street.
      const hits = [];
      for (const p of allPois) {
        const cat = CAT[p.cat], en = p.en.toLowerCase(), gu = p.gu.toLowerCase();
        const rank = en === q || gu === q ? 0
          : en.split(/\s+/).includes(q) || gu.split(/\s+/).includes(q) ? 1
          : en.includes(q) || gu.includes(q) ? 2
          : cat.en.toLowerCase().includes(q) || cat.gu.toLowerCase().includes(q) ? 3
          : p.sub?.toLowerCase().includes(q) ? 4 : -1;
        if (rank >= 0) hits.push({ p, rank, distance: Math.hypot(p.x - me.x, p.z - me.z) });
      }
      hits.sort((a, b) => a.rank - b.rank || a.distance - b.distance);
      const shown = hits.slice(0, 80);
      bodyEl.innerHTML = shown.length
        ? `<div class="fm-rcnt">${hits.length} ${esc(t(X('પરિણામ', 'results')))}</div>` +
          shown.map(({ p, distance }) => {
            const d = dist(distance);
            return `<button class="fm-row fm-res" type="button" data-pid="${esc(p.id)}" role="listitem">
              ${iconSvg(p.cat, 26)}
              <span class="fm-rn"><b>${bothOf(lang(), p)}</b><em>${esc(p.sub)}</em></span>
              <span class="fm-rd">${esc(t(d))}</span>
            </button>`;
          }).join('')
        : `<div class="fm-empty">${esc(t(X('કંઈ મળ્યું નહીં', 'No matching places')))}</div>`;
      return;
    }

    const rows = CATS.filter(c => (byCat.get(c.id)?.length || 0) > 0);
    bodyEl.innerHTML = rows.map(c => {
      const list = byCat.get(c.id);
      const off = hiddenSet.has(c.id);
      const d = dist(Math.hypot(list[0].x - me.x, list[0].z - me.z));
      const eye = off
        ? '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M6.7 6.7C4.7 8 3.2 9.8 2 12c2.2 4 5.9 6.5 10 6.5 1.8 0 3.5-.4 5-1.3M10 5.7A9.7 9.7 0 0 1 12 5.5c4.1 0 7.8 2.5 10 6.5-.7 1.3-1.6 2.4-2.7 3.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
        : '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M2 12s3.7-6.5 10-6.5S22 12 22 12s-3.7 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/></svg>';
      return `<div class="fm-lrow${off ? ' off' : ''}${activeCatJump === c.id ? ' act' : ''}" role="listitem">
        <button class="fm-cat" type="button" data-cat="${c.id}">
          ${iconSvg(c.id, 26)}
          <span class="fm-rn"><b>${esc(t(c))}</b>${lang() === 'both' ? `<em>${esc(c.en)}</em>` : ''}</span>
          <span class="fm-meta-r"><b>${list.length}</b><em>${esc(t(d))}</em></span>
        </button>
        <button class="fm-eye" type="button" data-tog="${c.id}" aria-pressed="${!off}" aria-label="${esc(t(c))} ${off ? 'hidden' : 'shown'}">${eye}</button>
      </div>`;
    }).join('');
  }

  function jumpToCat(catId) {
    const list = byCat.get(catId);
    if (!list?.length) return;
    if (hiddenSet.has(catId)) {
      hiddenSet.delete(catId);
      saveHidden();
    }
    const idx = ((jumpIdx.get(catId) ?? -1) + 1) % list.length;
    jumpIdx.set(catId, idx);
    activeCatJump = catId;
    const p = list[idx];
    selectPoi(p, true);
    renderLegend();
  }

  function clampCenter() {
    const pad = 180;
    v.cx = Math.max(BB[0] - pad, Math.min(BB[2] + pad, v.cx));
    v.cz = Math.max(BB[1] - pad, Math.min(BB[3] + pad, v.cz));
  }

  // Draw map base via MapView (reusing fast slid picture) then draw cached POI icons, clusters, labels & player arrow
  function dr(fast) {
    if (hud.sheet !== s) return;
    clampCenter();
    const o = G.pos();
    G.map.drawFull(cv, {
      ...v,
      fast,
      baseOnly: true,
      route: G.route?.pts,
      blips: [],
      player: { x: o.x, z: o.z, yaw: G.heading() },
      labels: false,
    });
    const mv = G.map.v;
    if (!mv) return;
    const g = cv.getContext('2d');
    const W = cv.width, H = cv.height, d = mv.d, sc = mv.s, ox = mv.ox, oy = mv.oy;
    const Xw = (x, z) => [x * sc + ox, z * sc + oy];
    const x0 = -ox / sc - 60, z0 = -oy / sc - 60, x1 = (W - ox) / sc + 60, z1 = (H - oy) / sc + 60;

    // Gather only on-screen visible POIs from spatial grid
    const vis = grid.query(x0, z0, x1, z1, []);
    const imps = [], regs = [];
    for (let i = 0; i < vis.length; i++) {
      const p = vis[i];
      if (hiddenSet.has(p.cat) && selected !== p) continue;
      if (p.imp) imps.push(p);
      else regs.push(p);
    }

    drawList = [];
    const basePx = (v.scale > 0.65 ? 25 : v.scale > 0.3 ? 22 : v.scale > 0.14 ? 19 : 17) * d;
    const impPx = (v.scale > 0.65 ? 28 : v.scale > 0.3 ? 25 : 22) * d;
    const clusterOff = v.scale >= 1.1;

    // 1. Regular POIs (screen-space clustered when zoomed out)
    const labelCands = [];
    if (clusterOff) {
      for (const p of regs) {
        const [ax, ay] = Xw(p.x, p.z);
        const sel = selected === p;
        const ic = getIconCanvas(p.cat, sel ? basePx + 4 * d : basePx, p.drivethru, sel);
        g.drawImage(ic, ax - ic.width / 2, ay - ic.height / 2);
        drawList.push({ x: ax, y: ay, r: basePx * 0.65, poi: p });
        if (v.scale > 0.58 || sel) labelCands.push({ p, ax, ay, pri: sel ? 3 : 1, off: basePx * 0.55 + 10 * d });
      }
    } else {
      const cell = (v.scale < 0.12 ? 48 : v.scale < 0.3 ? 40 : 34) * d;
      const buckets = new Map();
      for (const p of regs) {
        const [ax, ay] = Xw(p.x, p.z);
        if (selected === p) {
          imps.push(p); // selected never clusters
          continue;
        }
        const k = Math.floor(ax / cell) + ',' + Math.floor(ay / cell);
        let b = buckets.get(k);
        if (!b) buckets.set(k, b = { sx: 0, sy: 0, items: [], cats: {} });
        b.sx += ax; b.sy += ay; b.items.push(p);
        b.cats[p.cat] = (b.cats[p.cat] || 0) + 1;
      }
      for (const b of buckets.values()) {
        const n = b.items.length, ax = b.sx / n, ay = b.sy / n;
        if (n === 1) {
          const p = b.items[0];
          const ic = getIconCanvas(p.cat, basePx, p.drivethru && v.scale > 0.35, false);
          g.drawImage(ic, ax - ic.width / 2, ay - ic.height / 2);
          drawList.push({ x: ax, y: ay, r: basePx * 0.65, poi: p });
          if (v.scale > 0.62) labelCands.push({ p, ax, ay, pri: 1, off: basePx * 0.55 + 10 * d });
        } else {
          let topCat = 'mart', topN = 0;
          for (const k in b.cats) if (b.cats[k] > topN) { topN = b.cats[k]; topCat = k; }
          const cSz = (n > 15 ? 30 : n > 5 ? 27 : 24) * d;
          const cc = getClusterCanvas(n, topCat, cSz);
          g.drawImage(cc, ax - cc.width / 2, ay - cc.height / 2);
          drawList.push({ x: ax, y: ay, r: cSz * 0.65, cluster: b.items, cx: ax, cy: ay });
        }
      }
    }

    // 2. Dynamic traffic blips (active Uber car & police cars, never cluttering legend)
    if (G.uber?.c && !G.uber.c.gone) {
      const [ax, ay] = Xw(G.uber.c.x, G.uber.c.z);
      const ic = getIconCanvas('taxi', 21 * d, false, false);
      g.drawImage(ic, ax - ic.width / 2, ay - ic.height / 2);
    }
    if (G.traffic?.cars) {
      const pIc = getIconCanvas('police', 16 * d, false, false);
      for (const c of G.traffic.cars) {
        if (c.mode !== 'police') continue;
        const [ax, ay] = Xw(c.x, c.z);
        if (ax > -20 && ay > -20 && ax < W + 20 && ay < H + 20) g.drawImage(pIc, ax - pIc.width / 2, ay - pIc.height / 2);
      }
    }

    // 3. Important POIs (never clustered, drawn above clusters)
    for (const p of imps) {
      const [ax, ay] = Xw(p.x, p.z);
      const sel = selected === p;
      const ic = getIconCanvas(p.cat, sel ? impPx + 5 * d : impPx, false, sel);
      g.drawImage(ic, ax - ic.width / 2, ay - ic.height / 2);
      drawList.push({ x: ax, y: ay, r: impPx * 0.7, poi: p });
      if (v.scale > 0.2 || sel || ['home', 'airport', 'hospital', 'mission', 'station', 'dealer'].includes(p.cat)) {
        labelCands.push({ p, ax, ay, pri: sel ? 4 : 2, off: impPx * 0.55 + 11 * d });
      }
    }

    // 4. Current waypoint pin (if not identical to an already drawn selected POI)
    if (G.waypoint) {
      const [wx, wy] = Xw(G.waypoint.x, G.waypoint.z);
      const wSel = !!(selected && selected.cat === 'waypoint');
      const wc = getIconCanvas('waypoint', (wSel ? 32 : 27) * d, false, wSel);
      g.drawImage(wc, wx - wc.width / 2, wy - wc.height / 2);
      if (!drawList.some(q => q.poi && Math.hypot(q.poi.x - G.waypoint.x, q.poi.z - G.waypoint.z) < 12)) {
        drawList.push({
          x: wx, y: wy, r: 19 * d,
          poi: { id: 'waypoint', cat: 'waypoint', gu: 'મૂકેલી પિન', en: 'Map pin', x: G.waypoint.x, z: G.waypoint.z, open: true, sub: streetOf(G, G.waypoint.x, G.waypoint.z) },
        });
      }
    }

    // 5. Non-overlapping labels (skipped during fast drag for silky 60 fps)
    if (!fast && labelCands.length) {
      labelCands.sort((a, b) => b.pri - a.pri);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.font = `600 ${Math.round(14 * d)}px Anek,system-ui,sans-serif`;
      const placed = [];
      for (const c of labelCands) {
        const txt = nameOf(lang(), c.p);
        const tw = Math.min(180 * d, g.measureText(txt).width + 10 * d), th = 16 * d;
        const lx = c.ax, ly = c.ay + c.off;
        if (lx - tw / 2 < 8 || lx + tw / 2 > W - 8 || ly - th / 2 < 8 || ly + th / 2 > H - 8) continue;
        if (placed.some(q => Math.abs(q[0] - lx) < (q[2] + tw) / 2 && Math.abs(q[1] - ly) < (q[3] + th) / 2)) continue;
        placed.push([lx, ly, tw, th]);
        g.lineWidth = 4 * d;
        g.strokeStyle = tones().g0;
        g.strokeText(txt, lx, ly, 180 * d);
        g.fillStyle = c.pri >= 2 ? tones().t0 : tones().t1;
        g.fillText(txt, lx, ly, 180 * d);
      }
    }

    // 6. Player arrow ALWAYS on top
    const [px, py] = Xw(o.x, o.z);
    g.save();
    g.translate(px, py);
    g.rotate(Math.PI - G.heading());
    g.fillStyle = tones().flare;
    g.strokeStyle = tones().t0;
    g.lineWidth = 3 * d;
    g.beginPath();
    g.moveTo(0, -14 * d); g.lineTo(9 * d, 11 * d); g.lineTo(0, 6 * d); g.lineTo(-9 * d, 11 * d);
    g.closePath();
    g.stroke(); g.fill();
    g.restore();
  }

  let raf = 0, still = 0;
  const move = () => {
    raf ||= requestAnimationFrame(() => { raf = 0; dr(true); });
    clearTimeout(still);
    still = setTimeout(() => { cancelAnimationFrame(raf); raf = 0; dr(false); }, 160);
  };

  function hitTest(clientX, clientY) {
    const r = cv.getBoundingClientRect();
    const d = G.map.v?.d || 1;
    const sx = (clientX - r.left) * d, sy = (clientY - r.top) * d;
    let best = null, bd = 1e9;
    // Search top-most drawn items first (important & waypoint win ties)
    for (let i = drawList.length - 1; i >= 0; i--) {
      const q = drawList[i];
      const distPx = Math.hypot(q.x - sx, q.y - sy);
      const hr = Math.max(q.r, 18 * d);
      if (distPx <= hr && distPx < bd) {
        bd = distPx;
        best = q;
        if (q.poi?.imp || q.poi?.cat === 'waypoint') break;
      }
    }
    return best;
  }

  // Pointer pan, pinch zoom & tap
  const pt = new Map();
  let mv = 0, pd = 0;
  cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId);
    pt.set(e.pointerId, [e.clientX, e.clientY]);
    mv = 0; pd = 0;
    s.classList.add('grab');
  };
  cv.onpointermove = e => {
    const p = pt.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    mv += Math.abs(dx) + Math.abs(dy);
    pt.set(e.pointerId, [e.clientX, e.clientY]);
    if (pt.size === 1) {
      v.cx -= dx / v.scale;
      v.cz -= dy / v.scale;
    } else {
      const [a, b] = [...pt.values()];
      const distP = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pd) {
        const s0 = v.scale;
        v.scale = Math.max(lo, Math.min(3.5, s0 * distP / pd));
        const r = cv.getBoundingClientRect();
        const mx = (a[0] + b[0]) / 2 - r.left - r.width / 2;
        const my = (a[1] + b[1]) / 2 - r.top - r.height / 2;
        v.cx += mx / s0 - mx / v.scale - dx / 2 / v.scale;
        v.cz += my / s0 - my / v.scale - dy / 2 / v.scale;
      }
      pd = distP;
    }
    move();
  };
  cv.onpointerup = e => {
    pt.delete(e.pointerId);
    pd = 0;
    if (!pt.size) s.classList.remove('grab');
    if (mv < 8) {
      const hit = hitTest(e.clientX, e.clientY);
      if (hit?.poi) {
        selectPoi(hit.poi, false);
      } else if (hit?.cluster) {
        const r = cv.getBoundingClientRect();
        const [wx, wz] = G.map.screenToWorld(e.clientX - r.left, e.clientY - r.top);
        v.cx = wx; v.cz = wz;
        v.scale = Math.min(3.5, Math.max(v.scale * 1.9, 1.15));
        dr(false);
      } else {
        // Tap empty map -> drop or toggle waypoint, close place card
        if (selected) selectPoi(null, false);
        const r = cv.getBoundingClientRect();
        const [x, z] = G.map.screenToWorld(e.clientX - r.left, e.clientY - r.top);
        if (G.waypoint && Math.hypot(G.waypoint.x - x, G.waypoint.z - z) < 16 / v.scale) clearWaypoint();
        else setWaypointAt(x, z, true);
        dr(false);
      }
    }
  };
  cv.onpointercancel = e => { pt.delete(e.pointerId); pd = 0; s.classList.remove('grab'); };

  cv.onwheel = e => {
    e.preventDefault();
    const k = Math.exp(-e.deltaY * 0.0015), s0 = v.scale;
    v.scale = Math.max(lo, Math.min(3.5, s0 * k));
    const r = cv.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    v.cx += dx / s0 - dx / v.scale;
    v.cz += dy / s0 - dy / v.scale;
    move();
  };

  // Zoom controls
  s.querySelector('.fm-zm').onclick = e => {
    const z = e.target.closest('button')?.dataset?.z;
    if (z === undefined) return;
    const q = G.pos();
    if (z === '0') Object.assign(v, { cx: (BB[0] + BB[2]) / 2, cz: (BB[1] + BB[3]) / 2, scale: lo });
    else if (z === '2') Object.assign(v, { cx: q.x, cz: q.z, scale: 0.42 });
    else v.scale = Math.max(lo, Math.min(3.5, v.scale * (z > 0 ? 1.7 : 1 / 1.7)));
    dr(false);
  };

  // Place card actions
  cardEl.onclick = e => {
    if (e.target.closest('.fm-cx')) return selectPoi(null, false);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act || !selected) return;
    if (act === 'go') {
      setWaypointAt(selected.x, selected.z, false);
      renderCard(selected);
      dr(false);
    } else if (act === 'cab') {
      callCabAt(selected);
    } else if (act === 'unpin') {
      clearWaypoint();
      if (selected.cat === 'waypoint') selectPoi(null, false);
      else renderCard(selected);
      dr(false);
    }
  };

  // Legend & search interactions
  qEl.addEventListener('blur', () => bodyEl.querySelector('.foc')?.classList.remove('foc'));
  qEl.addEventListener('focus', () => { if (isMobile()) setSheet(true); });
  let dragged = false;
  handleEl.onclick = e => { if (!dragged || !e.detail) setSheet(!sheetOpen); dragged = false; };
  let dragY = null;
  handleEl.onpointerdown = e => {
    dragged = false;
    dragY = e.clientY;
    handleEl.setPointerCapture(e.pointerId);
  };
  handleEl.onpointercancel = () => { dragY = null; };
  handleEl.onpointerup = e => {
    if (dragY === null) return;
    const dy = e.clientY - dragY;
    dragY = null;
    if (Math.abs(dy) > 24) { dragged = true; setSheet(dy < 0); }
  };

  qEl.addEventListener('input', () => {
    bodyEl.scrollTop = 0;
    searchQ = qEl.value;
    renderLegend();
  });
  qClr.onclick = () => {
    searchQ = '';
    qEl.value = '';
    renderLegend();
    qEl.focus();
  };

  s.querySelector('.fm-tools').onclick = e => {
    const bulk = e.target.closest('[data-bulk]')?.dataset.bulk;
    if (!bulk) return;
    if (bulk === 'all') hiddenSet.clear();
    else for (const c of CATS) hiddenSet.add(c.id);
    saveHidden();
    renderLegend();
    dr(false);
  };

  bodyEl.onclick = e => {
    const tog = e.target.closest('[data-tog]')?.dataset.tog;
    if (tog) {
      if (hiddenSet.has(tog)) hiddenSet.delete(tog);
      else hiddenSet.add(tog);
      saveHidden();
      renderLegend();
      dr(false);
      return;
    }
    const cat = e.target.closest('[data-cat]')?.dataset.cat;
    if (cat) {
      jumpToCat(cat);
      return;
    }
    const pid = e.target.closest('[data-pid]')?.dataset.pid;
    if (pid) {
      const p = allPois.find(q => q.id === pid);
      if (p) {
        if (hiddenSet.has(p.cat)) { hiddenSet.delete(p.cat); saveHidden(); }
        selectPoi(p, true);
      }
    }
  };

  // Keyboard: arrows/WASD pan, +/- zoom, Up/Down in legend, Enter select, Esc/M close
  function onKey(e) {
    if (hud.sheet !== s) return;
    const inInput = e.target === qEl;
    if (e.isComposing) return;
    if (e.target.closest('#fm-leg') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      const rows = [...bodyEl.querySelectorAll('.fm-res,.fm-lrow')];
      if (!rows.length || !bodyEl.getClientRects().length) return;
      e.preventDefault(); e.stopPropagation();
      const current = inInput ? bodyEl.querySelector('.foc') : e.target.closest('.fm-res,.fm-lrow');
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const i = current ? rows.indexOf(current) : step > 0 ? -1 : 0;
      const next = rows[(i + step + rows.length) % rows.length];
      current?.classList.remove('foc');
      if (inInput) next.classList.add('foc');
      else (next.querySelector('.fm-cat') || next).focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (inInput) {
      if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (qEl.value) { searchQ = ''; qEl.value = ''; renderLegend(); }
        else backBtn.focus({ preventScroll: true });
      } else if (e.key === 'Enter') {
        const row = bodyEl.querySelector('.foc') || bodyEl.querySelector('.fm-res,.fm-lrow');
        const first = row?.querySelector('.fm-cat') || row;
        if (first) { e.preventDefault(); first.click(); qEl.blur(); }
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      if (selected) { selectPoi(null, false); return; }
      if (isMobile() && sheetOpen) { setSheet(false); return; }
      closeMap();
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault(); e.stopPropagation();
      closeMap();
      return;
    }
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      v.scale = Math.max(lo, Math.min(3.5, v.scale * 1.45));
      dr(false);
      return;
    }
    if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      v.scale = Math.max(lo, Math.min(3.5, v.scale / 1.45));
      dr(false);
      return;
    }
    if (e.key === '/' ) {
      e.preventDefault();
      qEl.focus();
      return;
    }

    // Map panning (arrows / WASD)
    const step = 130 / v.scale;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); v.cx -= step; move(); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); v.cx += step; move(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); v.cz -= step; move(); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); v.cz += step; move(); }
  }

  // Mobile browsers can pan the visual viewport without resizing the layout
  // viewport. Keep results within the space above the software keyboard.
  const viewport = window.visualViewport;
  function fitSearch() {
    const typing = isMobile() && document.activeElement === qEl && viewport &&
      viewport.scale === 1 && innerHeight - viewport.height > 90;
    legEl.classList.toggle('typing', !!typing);
    if (!typing) return;
    legEl.style.setProperty('--visible-h', viewport.height + 'px');
    legEl.style.setProperty('--keyboard', Math.max(0, innerHeight - viewport.height - viewport.offsetTop) + 'px');
  }
  // Keep the keyboard still until the tap reaches the intended result.
  bodyEl.addEventListener('mousedown', e => {
    if (legEl.classList.contains('typing')) e.preventDefault();
  });
  qEl.addEventListener('focus', fitSearch);
  qEl.addEventListener('blur', fitSearch);
  viewport?.addEventListener('resize', fitSearch);
  viewport?.addEventListener('scroll', fitSearch);
  function onResize() { fitSearch(); dr(false); }

  let cleaned = false;
  function cleanup() {
    if (cleaned) return;
    cleaned = true;
    cancelAnimationFrame(raf);
    clearTimeout(still);
    removeEventListener('keydown', onKey, true);
    removeEventListener('resize', onResize);
    viewport?.removeEventListener('resize', fitSearch);
    viewport?.removeEventListener('scroll', fitSearch);
  }
  function closeMap() {
    cleanup();
    hud.close();
    back?.();
  }

  s._esc = code => {
    if (code === 'Escape' && selected) { selectPoi(null, false); return true; }
    if (code === 'Escape' && isMobile() && sheetOpen) { setSheet(false); return true; }
    return false;
  };
  hud.onClose = cleanup;
  backBtn.onclick = closeMap;
  addEventListener('keydown', onKey, true);
  addEventListener('resize', onResize);

  // Initial render
  updateStatus();
  renderLegend();
  dr(false);
}
