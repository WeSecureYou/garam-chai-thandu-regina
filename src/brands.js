// The shops of Regina: how each one is recognised on the map, what its sign looks like and what it sells.
// Every mark is drawn here with canvas shapes and lettering, except the SaskTel logo, which has its own file.
import { saskTel } from './sasktel.js';
const X = (gu, en) => ({ gu, en });

// ----- what they sell: hunger h, warmth w, energy e, mood m, health hp; prop is what ends up in the hand
const I = (gu, en, c, o = {}) => ({ gu, en, c, ...o });
const eat = (gu, en, c, h, o) => I(gu, en, c, { h, prop: 'bite', ...o });
const sip = (gu, en, c, w, o) => I(gu, en, c, { w, prop: 'cup', ...o });
const cold = (gu, en, c, o) => I(gu, en, c, { h: 8, m: 3, prop: 'glass', ...o });
const bowl = (gu, en, c, h, o) => I(gu, en, c, { h, prop: 'bowl', ...o });
const FRIES = eat('ફ્રેન્ચ ફ્રાઈઝ', 'French fries', 3.49, 18), POP = cold('ઠંડું પીણું', 'Fountain drink', 2.29), COFFEE = sip('ગરમ કોફી', 'Hot coffee', 1.89, 14, { e: 14 }), SHAKE = cold('મિલ્કશેક', 'Milkshake', 4.79, { h: 16, m: 6 });
export const MENUS = {
  mcd: [eat('બિગ મેક', 'Big Mac', 7.89, 42), eat('મેકચિકન', 'McChicken', 6.49, 34), eat('ચિકન નગેટ્સ', 'Chicken McNuggets', 6.79, 30), FRIES, COFFEE, cold('મેકફ્લરી', 'McFlurry', 4.69, { m: 8 }), POP],
  bk: [eat('વોપર', 'Whopper', 8.29, 46), eat('ચિકન ફ્રાઈઝ', 'Chicken fries', 6.49, 30), eat('અનિયન રિંગ્સ', 'Onion rings', 3.99, 18), FRIES, SHAKE, POP],
  burger: [eat('ચીઝબર્ગર', 'Cheeseburger', 7.49, 38), eat('ચિકન બર્ગર', 'Chicken burger', 7.99, 38), eat('પૂટિન', 'Poutine', 8.49, 40, { prop: 'bowl' }), FRIES, SHAKE, POP],
  wendy: [eat('ડેવ્સ સિંગલ', "Dave's Single", 8.19, 44), bowl('ચિલી', 'Chili', 4.39, 28, { w: 16 }), cold('ફ્રોસ્ટી', 'Frosty', 3.29, { m: 8 }), FRIES, POP],
  aw: [eat('ટીન બર્ગર', 'Teen Burger', 8.49, 44), eat('પાપા બર્ગર', 'Papa Burger', 7.99, 40), cold('રૂટ બિયર (બરફવાળા મગમાં)', 'Root beer, frosty mug', 2.99, { m: 8 }), FRIES, COFFEE],
  chicken: [eat('ફ્રાઇડ ચિકન, ત્રણ પીસ', 'Three-piece fried chicken', 11.99, 55), eat('ચિકન સેન્ડવિચ', 'Chicken sandwich', 7.99, 38), bowl('ચિકન પોપકોર્ન', 'Popcorn chicken', 6.49, 30), FRIES, POP],
  taco: [eat('ક્રન્ચી ટાકો', 'Crunchy taco', 2.99, 16), eat('બીન બુરિટો', 'Bean burrito', 4.49, 30), bowl('નાચોઝ સુપ્રીમ', 'Nachos Supreme', 6.29, 32), POP],
  subs: [eat('વેજી સબ, ફૂટલોંગ', 'Footlong veggie sub', 9.99, 48), eat('ચિકન તેરિયાકી સબ', 'Chicken teriyaki sub', 11.49, 52), eat('કૂકી', 'Cookie', 1.19, 8, { m: 4 }), POP],
  wrap: [eat('ચિકન ડોનેર', 'Chicken donair', 10.99, 52), eat('ફલાફલ રેપ', 'Falafel wrap', 9.49, 44), eat('ગાર્લિક ફિંગર', 'Garlic fingers', 7.99, 30), POP],
  asian: [bowl('ચિકન તેરિયાકી બાઉલ', 'Chicken teriyaki bowl', 11.49, 52), bowl('ગરમ રામેન', 'Hot ramen', 14.49, 55, { w: 22 }), eat('વેજ સુશી', 'Veggie sushi', 8.99, 28), sip('ગ્રીન ટી', 'Green tea', 2.49, 18)],
  indian: [bowl('પનીર ટિક્કા મસાલા', 'Paneer tikka masala', 16.99, 62, { w: 14 }), bowl('વેજ બિરયાની', 'Veg biryani', 14.99, 60), eat('સમોસા પ્લેટ', 'Samosa plate', 6.99, 24), sip('મસાલા ચા', 'Masala chai', 2.99, 24, { e: 8 }), cold('મેંગો લસ્સી', 'Mango lassi', 4.99)],
  coffee: [sip('ડબલ ડબલ કોફી', 'Double double coffee', 2.09, 16, { e: 18 }), sip('ફ્રેન્ચ વેનિલા', 'French vanilla', 2.79, 18, { m: 4 }), eat('ટિમબિટ્સ, દસ નંગ', 'Box of 10 Timbits', 3.99, 20, { m: 6 }), eat('ડોનટ', 'Doughnut', 1.69, 12, { m: 3 }), eat('બેગલ', 'Bagel with cream cheese', 3.29, 22), bowl('ગરમ સૂપ', 'Hot soup', 5.49, 28, { w: 20 })],
  sbux: [sip('કાફે લાતે', 'Caffè latte', 5.45, 18, { e: 20 }), sip('કેરેમલ મકિયાટો', 'Caramel macchiato', 6.45, 18, { e: 18, m: 6 }), cold('ફ્રાપુચિનો', 'Frappuccino', 6.95, { e: 14, m: 8 }), eat('મફિન', 'Muffin', 3.95, 18), eat('સેન્ડવિચ', 'Breakfast sandwich', 6.95, 32)],
  cafe: [sip('કાપુચીનો', 'Cappuccino', 4.75, 18, { e: 18 }), sip('મસાલા ચા', 'Masala chai', 3.5, 24, { e: 8 }), eat('મફિન', 'Muffin', 3.5, 18), eat('ગ્રિલ્ડ સેન્ડવિચ', 'Grilled sandwich', 8.5, 38), bowl('ગરમ સૂપ', 'Hot soup', 6.5, 28, { w: 20 })],
  juice: [cold('મેંગો સ્મૂધી', 'Mango smoothie', 6.99, { h: 16, hp: 8 }), cold('બેરી બૂસ્ટર', 'Berry booster', 7.49, { e: 14 }), eat('પ્રોટીન બાર', 'Protein bar', 3.49, 18)],
  dq: [cold('બ્લિઝાર્ડ', 'Blizzard', 5.99, { h: 18, m: 12 }), eat('ડિલી બાર', 'Dilly bar', 2.49, 10, { m: 6, prop: 'stick' }), eat('ચીઝબર્ગર', 'Cheeseburger', 6.99, 36), FRIES],
  pizza: [eat('પેપરોની સ્લાઇસ', 'Pepperoni slice', 4.25, 24), eat('પનીર ટિક્કા પિઝા', 'Paneer tikka pizza', 18.99, 65), eat('મોટો ચીઝ પિઝા', 'Large cheese pizza', 16.99, 60), eat('ચિકન વિંગ્સ', 'Chicken wings', 12.99, 40), eat('ગાર્લિક બ્રેડ', 'Garlic bread', 5.99, 20), POP],
  diner: [bowl('ઓલ-ડે બ્રેકફાસ્ટ', 'All-day breakfast', 13.99, 58), eat('સ્ટેક અને બટેટા', 'Steak and potato', 28.99, 75, { prop: 'bowl' }), eat('ક્લબ સેન્ડવિચ', 'Clubhouse sandwich', 15.49, 50), bowl('પૂટિન', 'Poutine', 9.99, 40), sip('ગરમ ચા', 'Hot tea', 2.79, 18), POP],

  grocery: [eat('કેળાં', 'Bananas', 1.89, 10), eat('સફરજનની થેલી', 'Bag of apples', 5.99, 16, { hp: 4 }), eat('તાજી બ્રેડ', 'Fresh bread', 3.49, 24), cold('દૂધ, બે લિટર', 'Milk, 2 L', 5.29), eat('કેચપ ચિપ્સ', 'Ketchup chips', 3.99, 14, { m: 5 }), eat('મેપલ કૂકીઝ', 'Maple cookies', 4.29, 16), bowl('તૈયાર થેપલાં', 'Ready thepla pack', 7.99, 38), I('ગ્રોસરી, આખું અઠવાડિયું', 'Week of groceries', 62, { food: 6 }), I('આટો અને મસાલા', 'Atta and masala', 24, { food: 3 })],
  mini: [eat('ચિપ્સ', 'Chips', 2.49, 10, { m: 3 }), eat('ચોકલેટ', 'Chocolate bar', 1.79, 9, { m: 5 }), cold('એનર્જી ડ્રિંક', 'Energy drink', 3.99, { e: 30 }), eat('ગરમ સમોસું', 'Hot samosa', 2.5, 18), eat('ખાખરા', 'Khakhra', 4.99, 22), sip('ગરમ કોફી', 'Coffee to go', 1.99, 14, { e: 12 }), I('રાશન', 'Basic groceries', 28, { food: 3 })],
  fuel: [sip('ગરમ કોફી', 'Coffee to go', 1.99, 14, { e: 12 }), cold('સ્લર્પી', 'Slurpee', 2.49, { m: 6 }), eat('હોટ ડોગ', 'Roller hot dog', 3.49, 22), eat('ચિપ્સ', 'Chips', 2.79, 10), eat('બીફ જર્કી', 'Jerky', 7.49, 20), cold('એનર્જી ડ્રિંક', 'Energy drink', 3.99, { e: 30 }), I('વોશર ફ્લુઇડ −45°', 'Washer fluid -45°', 6.99)],
  pharm: [I('શરદીની દવા', 'Cold medicine', 13.99, { hp: 25 }), I('પાટાપીંડી કિટ', 'First-aid kit', 19.99, { hp: 45 }), I('વિટામિન ડી (શિયાળા માટે)', 'Vitamin D for winter', 9.99, { m: 8 }), I('હેન્ડ વોર્મર', 'Hand warmers', 5.49, { w: 25 }), eat('પ્રોટીન બાર', 'Protein bar', 2.99, 16), cold('પાણી', 'Water', 1.49)],
  hardware: [I('બરફ ખસેડવાનો પાવડો', 'Snow shovel', 29.99), I('રોડ સોલ્ટ, વીસ કિલો', 'Ice salt, 20 kg', 11.99), I('લાકડાના પાટિયા', 'Lumber 2x4', 4.98), I('પેઇન્ટનો ડબ્બો', 'Can of paint', 54), I('ડ્રિલ કિટ', 'Cordless drill kit', 149), I('થર્મલ મોજાં', 'Work gloves', 16.99, { w: 12 }), I('બ્લોક હીટર કોર્ડ', 'Block heater cord', 24.99), I('છોડનું કૂંડું', 'Potted plant', 14.99, { m: 8 })],
  elec: [I('ફોન ચાર્જર', 'Phone charger', 24.99), I('હેડફોન', 'Headphones', 89.99, { m: 14 }), I('વાયરલેસ માઉસ', 'Wireless mouse', 34.99), I('વિડિયો ગેમ', 'Video game', 79.99, { m: 22 }), I('પાવર બેંક', 'Power bank', 39.99), I('સ્માર્ટવોચ', 'Smartwatch', 249)],
  clothes: [I('ગરમ ટોપી', 'Toque', 14.99, { w: 20 }), I('મોજાં', 'Wool mitts', 19.99, { w: 18 }), I('હૂડી', 'Hoodie', 44.99, { w: 16, m: 8 }), I('જીન્સ', 'Jeans', 49.99, { m: 6 }), I('મફલર', 'Scarf', 17.99, { w: 14 }), I('રાઇડર્સ જર્સી', 'Green game jersey', 99.99, { m: 20 })],
  sport: [I('હૉકી સ્ટિક', 'Hockey stick', 69.99, { m: 14 }), I('સ્કેટ્સ', 'Skates', 119, { m: 12 }), I('ગરમ મોજાં', 'Thermal socks', 14.99, { w: 14 }), I('ટોપી', 'Toque', 19.99, { w: 20 }), I('પાણીની બોટલ', 'Water bottle', 12.99)],
  home: [I('ગાદી', 'Cushion', 24.99, { m: 8 }), I('ગરમ ધાબળો', 'Warm blanket', 49.99, { w: 25 }), I('ટેબલ લેમ્પ', 'Table lamp', 39.99, { m: 6 }), I('મીણબત્તી', 'Scented candle', 12.99, { m: 8 }), I('ચાની કીટલી', 'Kettle', 34.99), I('ફ્રેમ', 'Photo frame', 16.99, { m: 4 })],
  office: [I('નોટબુક', 'Notebook', 3.99), I('પેન', 'Pens', 6.49), I('રિઝ્યુમ પ્રિન્ટ', 'Resume printing', 4.5, { m: 4 }), I('બેકપેક', 'Backpack', 49.99, { m: 6 })],
  pet: [I('કૂતરાનાં બિસ્કિટ', 'Dog treats', 8.99, { m: 4 }), I('બિલાડીનું રમકડું', 'Cat toy', 6.49, { m: 4 }), I('માછલીનો ખોરાક', 'Fish food', 5.99)],
  furn: [I('આરામ ખુરશી', 'Armchair', 299, { m: 20 }), I('ગાદલું', 'Mattress', 499, { e: 30 }), I('સ્ટડી ટેબલ', 'Study desk', 179), I('લેમ્પ', 'Floor lamp', 59.99, { m: 6 }), I('ગાદી', 'Cushion', 19.99, { m: 5 })],
  gift: [I('ભેટ', 'Small gift', 18, { m: 15 }), I('કાર્ડ', 'Greeting card', 5.99, { m: 4 }), I('ચોકલેટ બોક્સ', 'Box of chocolates', 16.99, { m: 10, h: 8 }), I('પુસ્તક', 'Paperback', 21.99, { m: 14 })],
};

// ----- lettering helpers
const F = { round: '"Baloo Bhai 2","Trebuchet MS",sans-serif', heavy: '"Arial Black",Impact,"Baloo Bhai 2",sans-serif', cond: 'Impact,"Arial Narrow","Arial Black",sans-serif', sans: '"Helvetica Neue",Arial,sans-serif', serif: 'Georgia,"Times New Roman",serif', script: '"Brush Script MT","Snell Roundhand",cursive', guj: '"Baloo Bhai 2","Hind Vadodara",sans-serif' };
export function word(g, t, x, y, size, color, { font = 'heavy', wt = 900, it, max, track = 0, stroke, sw, rot = 0, align = 'center' } = {}) {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.font = `${it ? 'italic ' : ''}${wt} ${size}px ${F[font]}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  const L = track ? [...t] : [t], W = L.reduce((s, c) => s + g.measureText(c).width, 0) + track * (L.length - 1), k = max && W > max ? max / W : 1; g.scale(k, 1); let u = align === 'center' ? -W / 2 : 0;
  for (const c of L) { if (stroke) { g.lineJoin = 'round'; g.strokeStyle = stroke; g.lineWidth = sw || size * .14; g.strokeText(c, u, 0); } g.fillStyle = color; g.fillText(c, u, 0); u += g.measureText(c).width + track; }
  g.restore(); return W * k;
}
const disc = (g, x, y, r, c, ry = r, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, rot, 0, 7); g.fill(); };
const rrect = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill(); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const star = (g, x, y, r, c, n = 5, inner = .45) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * inner : r; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); } poly(g, c, ...p); };
const leaf = (g, x, y, r, c) => poly(g, c, ...[0, -1, .2, -.55, .5, -.7, .4, -.25, .95, -.3, .8, 0, 1, .15, .45, .35, .55, .6, .08, .5, .08, 1, -.08, 1, -.08, .5, -.55, .6, -.45, .35, -1, .15, -.8, 0, -.95, -.3, -.4, -.25, -.5, -.7, -.2, -.55].map((v, i) => (i % 2 ? y : x) + v * r));

// symbols, drawn in a square of half-size r around x,y
const SYM = {
  arches(g, x, y, r) { g.strokeStyle = '#ffc72c'; g.lineWidth = r * .24; g.lineCap = 'butt'; for (const s of [-1, 1]) { g.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24 * 2 - 1, px = x + s * r * .46 + u * r * .46, py = y + r * .82 - (1 - u * u * u * u * .35 - u * u * .65) * r * 1.62; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } },
  bk(g, x, y, r) { disc(g, x, y, r, '#f5ebdc'); g.save(); g.beginPath(); g.arc(x, y, r * .9, 0, 7); g.clip(); disc(g, x, y - r * .12, r * .86, '#f2a33a', r * .68); g.fillStyle = '#f5ebdc'; g.fillRect(x - r, y - r * .12, r * 2, r * .66); disc(g, x, y + r * .5, r * .86, '#f2a33a', r * .3); g.restore(); word(g, 'BURGER', x, y - r * .08, r * .4, '#d62300', { font: 'round', max: r * 1.6 }); word(g, 'KING', x, y + r * .28, r * .4, '#d62300', { font: 'round', max: r * 1.5 }); },
  wendy(g, x, y, r) { disc(g, x, y, r, '#fff'); for (const s of [-1, 1]) { disc(g, x + s * r * .66, y + r * .02, r * .26, '#c8102e', r * .4, s * .5); disc(g, x + s * r * .46, y - r * .12, r * .09, '#2f7fc1'); } disc(g, x, y + r * .08, r * .46, '#f7d0b0'); disc(g, x, y - r * .36, r * .5, '#c8102e', r * .27); for (const s of [-1, 1]) disc(g, x + s * r * .17, y + r * .02, r * .06, '#2b2b2b'); line(g, '#a3212b', r * .06, x - r * .18, y + r * .28, x, y + r * .36, x + r * .18, y + r * .28); },
  aw(g, x, y, r) { disc(g, x, y, r, '#5a2d0c'); disc(g, x, y, r * .9, '#f58220'); word(g, 'A&W', x, y, r * .82, '#fff', { max: r * 1.6, stroke: '#5a2d0c' }); },
  bucket(g, x, y, r) { poly(g, '#fff', x - r * .9, y - r * .8, x + r * .9, y - r * .8, x + r * .62, y + r * .9, x - r * .62, y + r * .9); for (const s of [-.6, 0, .6]) poly(g, '#e4002b', x + (s - .15) * r, y - r * .8, x + (s + .15) * r, y - r * .8, x + (s * .7 + .1) * r, y + r * .9, x + (s * .7 - .1) * r, y + r * .9); word(g, 'KFC', x, y + r * .05, r * .62, '#111', { stroke: '#fff', max: r * 1.6 }); },
  bell(g, x, y, r) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - r * .85, y + r * .5); g.quadraticCurveTo(x - r * .55, y + r * .4, x - r * .52, y - r * .2); g.quadraticCurveTo(x - r * .4, y - r * .85, x, y - r * .85); g.quadraticCurveTo(x + r * .4, y - r * .85, x + r * .52, y - r * .2); g.quadraticCurveTo(x + r * .55, y + r * .4, x + r * .85, y + r * .5); g.fill(); disc(g, x, y + r * .68, r * .2, '#fff'); },
  siren(g, x, y, r) { disc(g, x, y, r, '#fff'); disc(g, x, y, r * .9, '#00704a'); star(g, x, y - r * .5, r * .2, '#fff'); for (let i = 1; i < 4; i++) for (const s of [-1, 1]) { g.strokeStyle = '#fff'; g.lineWidth = r * .08; g.beginPath(); for (let k = 0; k <= 8; k++) { const px = x + s * (r * .16 * i + Math.sin(k * 1.6) * r * .07), py = y - r * .25 + k * r * .12; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } disc(g, x, y + r * .02, r * .3, '#fff', r * .38); },
  roof(g, x, y, r) { poly(g, '#e4002b', x - r * 1.05, y + r * .28, x - r * .5, y - r * .62, x + r * .5, y - r * .62, x + r * 1.05, y + r * .28, x + r * .52, y - r * .02, x - r * .52, y - r * .02); },
  domino(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(-.785); const s = r * .78; rrect(g, -s, -s, s, s * 2, r * .14, '#e31837'); rrect(g, 0, -s, s, s * 2, r * .14, '#006491'); g.fillStyle = '#e31837'; g.fillRect(0, -s, r * .06, s * 2); disc(g, -s / 2, 0, r * .17, '#fff'); disc(g, s / 2, -s * .45, r * .17, '#fff'); disc(g, s / 2, s * .45, r * .17, '#fff'); g.restore(); },
  slice(g, x, y, r) { poly(g, '#f2b13a', x - r * .8, y - r * .65, x + r * .8, y - r * .65, x, y + r * .95); line(g, '#b86b23', r * .22, x - r * .8, y - r * .68, x, y - r * .82, x + r * .8, y - r * .68); for (const [a, b] of [[-.3, -.3], [.3, -.25], [0, .2]]) disc(g, x + a * r, y + b * r, r * .15, '#c22a1e'); },
  swoosh(g, x, y, r) { disc(g, x, y, r * 1.05, '#fff', r * .72, -.12); disc(g, x, y, r * .97, '#d8232a', r * .64, -.12); word(g, 'DQ', x, y, r * .86, '#fff', { it: 1 }); g.strokeStyle = '#f58220'; g.lineWidth = r * .12; g.beginPath(); g.ellipse(x, y, r * 1.02, r * .7, -.12, 3.6, 5.3); g.stroke(); },
  spark(g, x, y, r) { for (let i = 0; i < 6; i++) { const a = i * 1.047 - 1.571, c = Math.cos(a), s = Math.sin(a); line(g, '#ffc220', r * .24, x + c * r * .42, y + s * r * .42, x + c * r * .88, y + s * r * .88); } },
  depot(g, x, y, r) { g.fillStyle = '#f96302'; g.fillRect(x - r, y - r, r * 2, r * 2); g.save(); g.translate(x, y); g.rotate(-.7); ['THE', 'HOME', 'DEPOT'].forEach((t, i) => word(g, t, 0, (i - 1) * r * .45, r * .44, '#fff', { font: 'cond', max: r * 1.7 })); g.restore(); },
  house(g, x, y, r, b) { poly(g, b.acc, x - r, y - r * .1, x, y - r * .95, x + r, y - r * .1, x + r * .68, y - r * .1, x + r * .68, y + r * .8, x - r * .68, y + r * .8, x - r * .68, y - r * .1); },
  maple(g, x, y, r) { poly(g, '#d71920', x - r, y - r * .72, x + r, y - r * .72, x, y + r * .98); poly(g, '#fff', x - r * .76, y - r * .58, x + r * .76, y - r * .58, x, y + r * .72); leaf(g, x, y - r * .2, r * .4, '#1b7a3d'); },
  leaf(g, x, y, r, b) { leaf(g, x, y, r * .9, b.acc); },
  tag(g, x, y, r) { poly(g, '#ffe000', x - r, y - r * .6, x + r * .45, y - r * .6, x + r, y, x + r * .45, y + r * .6, x - r, y + r * .6); disc(g, x + r * .55, y, r * .1, '#0046be'); word(g, 'BEST', x - r * .2, y - r * .2, r * .46, '#111', { max: r * 1.4 }); word(g, 'BUY', x - r * .2, y + r * .26, r * .46, '#111', { max: r * 1.4 }); },
  staple(g, x, y, r) { line(g, '#fff', r * .2, x - r * .8, y + r * .45, x - r * .55, y - r * .3, x + r * .55, y - r * .3, x + r * .8, y + r * .45); },
  flag(g, x, y, r, b) { poly(g, b.acc, x - r, y - r * .7, x + r * .9, y - r * .45, x + r * .55, y + r * .2, x + r * .9, y + r * .75, x - r, y + r * .55); star(g, x - r * .2, y, r * .34, b.bg); },
  dot(g, x, y, r, b) { disc(g, x, y, r * .7, b.acc); },
  ring(g, x, y, r, b) { g.strokeStyle = b.acc; g.lineWidth = r * .24; g.beginPath(); g.arc(x, y, r * .72, .5, 5.8); g.stroke(); },
  beans(g, x, y, r, b) { for (const [u, v, a] of [[-.34, -.1, -.5], [.36, .2, .5]]) { disc(g, x + u * r, y + v * r, r * .38, b.acc, r * .58, a); line(g, b.bg, r * .09, x + u * r - Math.sin(a) * r * .4, y + v * r + Math.cos(a) * r * .4, x + u * r, y + v * r, x + u * r + Math.sin(a) * r * .4, y + v * r - Math.cos(a) * r * .4); } },
  cup(g, x, y, r, b) { poly(g, b.acc, x - r * .62, y - r * .2, x + r * .42, y - r * .2, x + r * .28, y + r * .8, x - r * .48, y + r * .8); g.strokeStyle = b.acc; g.lineWidth = r * .15; g.beginPath(); g.arc(x + r * .48, y + r * .18, r * .24, -1.4, 1.6); g.stroke(); for (const u of [-.3, .12]) line(g, b.acc, r * .1, x + u * r, y - r * .38, x + (u + .14) * r, y - r * .6, x + u * r, y - r * .85); },
  cross(g, x, y, r, b) { g.fillStyle = b.acc; g.fillRect(x - r * .25, y - r * .75, r * .5, r * 1.5); g.fillRect(x - r * .75, y - r * .25, r * 1.5, r * .5); },
  heart(g, x, y, r, b) { g.fillStyle = b.acc; g.beginPath(); g.moveTo(x, y + r * .8); g.bezierCurveTo(x - r * 1.6, y - r * .3, x - r * .5, y - r * 1.15, x, y - r * .35); g.bezierCurveTo(x + r * .5, y - r * 1.15, x + r * 1.6, y - r * .3, x, y + r * .8); g.fill(); },
  shell(g, x, y, r) { g.fillStyle = '#fbce07'; g.beginPath(); g.moveTo(x - r * .35, y + r * .7); g.lineTo(x - r * .95, y); for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8; g.quadraticCurveTo(x + Math.cos(a - .2) * r * 1.12, y + Math.sin(a - .2) * r * 1.02, x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .9); } g.lineTo(x + r * .35, y + r * .7); g.fill(); g.strokeStyle = '#dd1d21'; g.lineWidth = r * .1; g.stroke(); for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; line(g, '#dd1d21', r * .08, x, y + r * .55, x + Math.cos(a) * r * .68, y + Math.sin(a) * r * .68); } },
  seven(g, x, y, r) { g.fillStyle = '#fff'; g.fillRect(x - r, y - r, r * 2, r * 2); poly(g, '#f58220', x - r * .75, y - r * .82, x + r * .75, y - r * .82, x + r * .72, y - r * .42, x - r * .75, y - r * .42); poly(g, '#e4002b', x + r * .75, y - r * .5, x + r * .1, y + r * .85, x - r * .36, y + r * .85, x + r * .24, y - r * .42); g.fillStyle = '#007a33'; g.fillRect(x - r * .9, y - r * .14, r * 1.8, r * .44); word(g, 'ELEVEN', x, y + r * .08, r * .34, '#fff', { max: r * 1.6 }); },
  letter(g, x, y, r, b) { disc(g, x, y, r * .86, b.acc); word(g, b.name[0], x, y + r * .04, r * 1.05, b.bg, {}); },
};

// ----- the table: [id, name, pattern, theme, fascia, letters, accent, options]
// options: sym, font, wt, it, lower/upper text shown, menu, drive(thru), hours [open, close], uni [shirt, cap], sub (small line), pylon
const R = [];
const B = (id, name, re, theme, bg, fg, acc, o = {}) => R.push({ id, name, re, theme, bg, fg, acc, show: name, font: 'heavy', wt: 900, hours: [8, 21], uni: [bg, acc], ...o, chain: 1 });
const food = (...a) => { const o = a[7] || {}; a[7] = { drive: false, hours: [10, 23], pylon: true, ...o }; B(...a); };

food('mcd', "McDonald's", /mc ?donald'?s/i, 'fastfood', '#c8102e', '#fff', '#ffc72c', { sym: 'arches', menu: 'mcd', drive: true, hours: [5, 24], uni: ['#1f1f1f', '#c8102e'], solo: true });
food('bk', 'Burger King', /burger king/i, 'fastfood', '#502314', '#f5ebdc', '#d62300', { sym: 'bk', font: 'round', menu: 'bk', drive: true, hours: [7, 24], uni: ['#d62300', '#502314'] });
food('wendys', "Wendy's", /wendy'?s/i, 'fastfood', '#c8102e', '#fff', '#2f7fc1', { sym: 'wendy', font: 'script', wt: 700, menu: 'wendy', drive: true, hours: [10, 24] });
food('aw', 'A&W', /\ba ?& ?w\b/i, 'fastfood', '#5a2d0c', '#fff', '#f58220', { sym: 'aw', menu: 'aw', drive: true, hours: [6, 23], uni: ['#f58220', '#5a2d0c'] });
food('kfc', 'KFC', /\bkfc\b|kentucky/i, 'fastfood', '#e4002b', '#fff', '#111111', { sym: 'bucket', menu: 'chicken', drive: true, show: 'KFC' });
food('tacobell', 'Taco Bell', /taco bell/i, 'fastfood', '#38096c', '#fff', '#a77bca', { sym: 'bell', menu: 'taco', drive: true, show: 'TACO BELL', font: 'cond' });
food('subway', 'Subway', /^subway/i, 'fastfood', '#008938', '#fff', '#ffc600', { show: 'SUBWAY', arrows: true, menu: 'subs', hours: [8, 22], uni: ['#008938', '#ffc600'] });
food('tims', 'Tim Hortons', /tim horton/i, 'coffee', '#c8102e', '#fff', '#f7f2ea', { show: 'Tim Hortons', font: 'script', wt: 700, menu: 'coffee', drive: true, hours: [5, 24], uni: ['#2b2b2b', '#c8102e'] });
food('starbucks', 'Starbucks', /starbucks/i, 'coffee', '#1e3932', '#fff', '#00704a', { sym: 'siren', show: 'STARBUCKS', font: 'sans', wt: 800, menu: 'sbux', drive: true, hours: [6, 21], uni: ['#222222', '#00704a'] });
food('pizzahut', 'Pizza Hut', /pizza hut/i, 'pizza', '#f4f1ea', '#111111', '#e4002b', { sym: 'roof', show: 'Pizza Hut', font: 'round', it: 1, menu: 'pizza', uni: ['#111111', '#e4002b'], roof: true });
food('dominos', "Domino's", /domino'?s/i, 'pizza', '#006491', '#fff', '#e31837', { sym: 'domino', menu: 'pizza', uni: ['#006491', '#e31837'] });
food('pizza73', 'Pizza 73', /pizza 73/i, 'pizza', '#d2232a', '#fff', '#ffd200', { sym: 'slice', menu: 'pizza' });
food('pizza241', '241 Pizza', /241 pizza/i, 'pizza', '#ffd200', '#c8102e', '#111111', { sym: 'slice', menu: 'pizza', show: '241 PIZZA' });
food('bostonpizza', 'Boston Pizza', /boston pizza|boston's/i, 'restaurant', '#14213d', '#fff', '#c8102e', { font: 'serif', wt: 700, menu: 'pizza', show: 'BOSTON PIZZA', hours: [11, 24] });
food('houston', 'Houston Pizza', /houston pizza/i, 'pizza', '#1d4f2a', '#fff6dc', '#d2232a', { sym: 'slice', font: 'serif', wt: 700, it: 1, menu: 'pizza' });
food('westernpizza', 'Western Pizza', /western pizza/i, 'pizza', '#8a1c1c', '#ffe9b0', '#e0a33a', { sym: 'slice', font: 'serif', wt: 700, menu: 'pizza' });
food('trifons', "Trifon's Pizza", /trifon/i, 'pizza', '#b3202a', '#fff', '#f3c65a', { sym: 'slice', font: 'round', menu: 'pizza' });
food('dq', 'Dairy Queen', /dairy queen|\bdq\b/i, 'fastfood', '#f4f1ea', '#d8232a', '#f58220', { sym: 'swoosh', menu: 'dq', drive: true, show: 'Dairy Queen', font: 'round', hours: [11, 22], uni: ['#d8232a', '#23408e'] });
food('popeyes', 'Popeyes', /popeye'?s/i, 'fastfood', '#f47b20', '#fff', '#c41230', { font: 'round', menu: 'chicken', drive: true, show: 'POPEYES' });
food('marybrowns', "Mary Brown's", /mary brown/i, 'fastfood', '#d2232a', '#fff', '#ffcb05', { sym: 'dot', font: 'round', menu: 'chicken', drive: true });
food('harveys', "Harvey's", /harvey'?s/i, 'fastfood', '#f26a21', '#fff', '#3a2313', { sym: 'ring', font: 'round', menu: 'burger', drive: true });
food('arbys', "Arby's", /arby'?s/i, 'fastfood', '#d3112a', '#fff', '#ffffff', { sym: 'ring', font: 'script', wt: 700, menu: 'burger', drive: true });
food('tripleos', "Triple O's", /triple o'?s/i, 'fastfood', '#b5121b', '#fff', '#ffffff', { sym: 'ring', menu: 'burger' });
food('fatburger', 'Fatburger', /fatburger/i, 'fastfood', '#e2231a', '#fff', '#ffd100', { font: 'cond', menu: 'burger', show: 'FATBURGER' });
food('edo', 'Edo Japan', /edo japan/i, 'fastfood', '#b5121b', '#fff', '#111111', { sym: 'dot', menu: 'asian', show: 'edo japan', font: 'round' });
food('quiznos', 'Quiznos', /quiznos/i, 'fastfood', '#00694e', '#fff', '#d2232a', { sym: 'ring', menu: 'subs', show: 'QUIZNOS' });
food('mrsub', 'Mr. Sub', /mr\.? ?sub\b/i, 'fastfood', '#00573f', '#ffd200', '#d2232a', { menu: 'subs', show: 'Mr.Sub', font: 'round' });
food('booster', 'Booster Juice', /booster juice/i, 'coffee', '#f4f1ea', '#00a651', '#f58220', { sym: 'leaf', font: 'round', menu: 'juice' });
food('jugo', 'Jugo Juice', /jugo juice/i, 'coffee', '#4c9a2a', '#fff', '#ffd200', { sym: 'leaf', font: 'round', menu: 'juice' });
food('secondcup', 'Second Cup', /second cup/i, 'coffee', '#3b1f14', '#f7ead2', '#c8102e', { sym: 'cup', font: 'serif', wt: 700, menu: 'cafe' });
food('robins', "Robin's Donuts", /robin'?s donut/i, 'coffee', '#7a3b12', '#fff', '#f58220', { sym: 'cup', font: 'round', menu: 'coffee', drive: true });
food('smittys', "Smitty's", /smitty'?s/i, 'restaurant', '#0b3d91', '#fff', '#d2232a', { font: 'serif', wt: 700, it: 1, menu: 'diner', hours: [6, 22] });
food('dennys', "Denny's", /denny'?s/i, 'restaurant', '#ffc20e', '#c8102e', '#111111', { sym: 'dot', menu: 'diner', hours: [0, 24] });
food('montanas', "Montana's", /montana'?s/i, 'restaurant', '#3a2a1c', '#f3d9a4', '#b5121b', { sym: 'flag', font: 'serif', wt: 700, menu: 'diner', show: "MONTANA'S" });
food('keg', 'The Keg', /^the keg/i, 'restaurant', '#17120f', '#e8d3a2', '#8a1c1c', { font: 'serif', wt: 700, menu: 'diner', show: 'THE KEG', hours: [16, 24], pylon: false });
food('earls', 'Earls', /^earls/i, 'restaurant', '#111111', '#ffffff', '#c9a24a', { font: 'sans', wt: 300, menu: 'diner', show: 'E A R L S', hours: [11, 24] });
food('oj', "Original Joe's", /original joe/i, 'restaurant', '#1b1b1b', '#fff', '#c8102e', { sym: 'ring', font: 'cond', menu: 'diner', show: "ORIGINAL JOE'S", hours: [11, 24] });

const shop = (...a) => { a[7] = { pylon: false, ...a[7] }; B(...a); };
const big = (...a) => { a[7] = { pylon: true, big: true, ...a[7] }; B(...a); };
big('superstore', 'Real Canadian Superstore', /superstore/i, 'supermarket', '#ffd100', '#111111', '#d2232a', { show: 'Superstore', sub: 'REAL CANADIAN', menu: 'grocery', hours: [7, 23], trolley: '#f2c200', cage: true, uni: ['#1f3a8a', '#ffd100'] });
big('walmart', 'Walmart', /wal-?mart/i, 'supermarket', '#0071ce', '#fff', '#ffc220', { sym: 'spark', after: true, font: 'sans', wt: 800, menu: 'grocery', hours: [7, 23], trolley: '#1d6fd1', uni: ['#0071ce', '#ffc220'] });
big('safeway', 'Safeway', /safeway/i, 'supermarket', '#e8262d', '#fff', '#ffffff', { sym: 'ring', font: 'round', menu: 'grocery', hours: [7, 23], trolley: '#c4262e', uni: ['#1f1f1f', '#e8262d'] });
big('sobeys', 'Sobeys', /sobeys/i, 'supermarket', '#f4f1ea', '#00724c', '#6cb33f', { sym: 'leaf', font: 'round', menu: 'grocery', hours: [8, 22], trolley: '#1c7a52' });
big('saveon', 'Save-On-Foods', /save[- ]on/i, 'supermarket', '#ffd200', '#d2232a', '#111111', { font: 'round', menu: 'grocery', hours: [7, 23], trolley: '#c4262e' });
big('nofrills', 'No Frills', /no frills/i, 'supermarket', '#ffdd00', '#111111', '#111111', { show: 'no frills', menu: 'grocery', hours: [8, 22], trolley: '#f2c200' });
big('coop', 'Co-op', /\bco-op\b/i, 'supermarket', '#f4f1ea', '#c8102e', '#00843d', { show: 'CO-OP', menu: 'grocery', hours: [7, 23], trolley: '#b31f2d', cage: true, uni: ['#c8102e', '#111111'] });
big('costco', 'Costco', /costco/i, 'supermarket', '#f4f1ea', '#e31837', '#005daa', { show: 'COSTCO', sub: 'WHOLESALE', subColor: '#005daa', it: 1, menu: 'grocery', hours: [9, 21], trolley: '#8d959d' });
shop('gianttiger', 'Giant Tiger', /giant tiger/i, 'supermarket', '#f4f1ea', '#e31b23', '#111111', { font: 'round', menu: 'grocery' });
shop('dollarama', 'Dollarama', /dollarama/i, 'supermarket', '#00694b', '#fff', '#ffd200', { font: 'cond', sym: 'dot', menu: 'mini', hours: [9, 21], uni: ['#00694b', '#ffd200'] });
shop('shoppers', 'Shoppers Drug Mart', /shoppers drug/i, 'pharmacy', '#e31937', '#fff', '#ffffff', { sym: 'heart', show: 'SHOPPERS', sub: 'DRUG MART', font: 'sans', wt: 800, menu: 'pharm', hours: [8, 24] });
shop('rexall', 'Rexall', /rexall/i, 'pharmacy', '#f4f1ea', '#00539b', '#f58220', { sym: 'cross', font: 'round', menu: 'pharm' });
shop('seven', '7-Eleven', /7[- ]eleven/i, 'fuelshop', '#f4f1ea', '#007a33', '#f58220', { sym: 'seven', show: '7-ELEVEn', menu: 'fuel', hours: [0, 24], stripes: ['#f58220', '#007a33', '#e4002b'], pylon: true });

big('homedepot', 'Home Depot', /home depot/i, 'bigbox', '#f96302', '#fff', '#ffffff', { sym: 'depot', show: 'THE HOME DEPOT', font: 'cond', menu: 'hardware', hours: [7, 21], trolley: '#f96302', cage: true });
big('rona', 'RONA', /\brona\b/i, 'bigbox', '#0a3f8f', '#fff', '#d2232a', { sym: 'dot', after: true, show: 'RONA', it: 1, menu: 'hardware', hours: [7, 21], trolley: '#0a3f8f', cage: true });
big('lowes', "Lowe's", /lowe'?s/i, 'bigbox', '#004990', '#fff', '#ffffff', { sym: 'house', show: "Lowe's", menu: 'hardware', hours: [7, 21], trolley: '#004990', cage: true });
big('cantire', 'Canadian Tire', /canadian tire/i, 'bigbox', '#f4f1ea', '#d71920', '#1b7a3d', { sym: 'maple', show: 'CANADIAN TIRE', font: 'cond', menu: 'hardware', hours: [8, 21], trolley: '#c4262e', cage: true, uni: ['#d71920', '#111111'] });
big('bestbuy', 'Best Buy', /best buy/i, 'electronics', '#0046be', '#fff', '#ffe000', { sym: 'tag', show: 'BEST BUY', solo: true, menu: 'elec', hours: [10, 21], uni: ['#0046be', '#ffe000'] });
big('staples', 'Staples', /staples/i, 'electronics', '#cc0000', '#fff', '#ffffff', { sym: 'staple', show: 'STAPLES', font: 'cond', menu: 'office' });
big('ikea', 'IKEA pick-up', /\bikea\b/i, 'furniture', '#0058a3', '#ffdb00', '#ffdb00', { show: 'IKEA', menu: 'home' });
big('winners', 'Winners', /winners/i, 'clothing', '#111111', '#fff', '#c8102e', { show: 'WINNERS', font: 'sans', wt: 800, menu: 'clothes' });
big('marshalls', 'Marshalls', /marshalls/i, 'clothing', '#00539b', '#fff', '#ffffff', { font: 'serif', wt: 700, show: 'Marshalls', menu: 'clothes' });
big('homesense', 'HomeSense', /home ?sense/i, 'furniture', '#5c2d91', '#fff', '#ffffff', { font: 'sans', wt: 600, menu: 'home' });
big('sportchek', 'Sport Chek', /sport ?chek/i, 'clothing', '#111111', '#fff', '#e31937', { sym: 'flag', show: 'SPORTCHEK', it: 1, menu: 'sport' });
big('marks', "Mark's", /^mark'?s\b/i, 'clothing', '#f4f1ea', '#004b87', '#d71920', { show: "Mark's", menu: 'clothes' });
big('princess', 'Princess Auto', /princess auto/i, 'bigbox', '#0b2f6b', '#fff', '#d71920', { show: 'PRINCESS AUTO', font: 'cond', menu: 'hardware' });
big('peavey', 'Peavey Mart', /peavey/i, 'bigbox', '#c8102e', '#fff', '#ffd200', { show: 'Peavey Mart', menu: 'hardware' });
big('petsmart', 'PetSmart', /pet ?smart/i, 'supermarket', '#f4f1ea', '#0067b1', '#e31937', { font: 'round', show: 'PetSmart', menu: 'pet' });
big('michaels', 'Michaels', /michaels/i, 'clothing', '#f4f1ea', '#cf142b', '#111111', { font: 'serif', wt: 700, menu: 'gift' });
big('leons', "Leon's", /leon'?s\b/i, 'furniture', '#00205b', '#fff', '#c8102e', { font: 'serif', wt: 700, it: 1, menu: 'furn' });
big('brick', 'The Brick', /the brick/i, 'furniture', '#111111', '#fff', '#e31937', { show: 'THE BRICK', menu: 'furn' });
big('valuevillage', 'Value Village', /value village/i, 'clothing', '#f4f1ea', '#c8102e', '#00843d', { show: 'VALUE VILLAGE', font: 'round', menu: 'clothes' });

const pump = (...a) => { a[7] = { pylon: true, menu: 'fuel', hours: [0, 24], cage: true, ...a[7] }; B(...a); };
pump('petrocan', 'Petro-Canada', /petro[- ]?canada/i, 'fuelshop', '#f4f1ea', '#d71920', '#d71920', { sym: 'leaf', show: 'PETRO-CANADA', it: 1 });
pump('esso', 'Esso', /^esso\b|^mobil\b/i, 'fuelshop', '#f4f1ea', '#0033a0', '#e4002b', { show: 'Esso', font: 'round', it: 1, ring: '#e4002b' });
pump('shell', 'Shell', /^shell\b/i, 'fuelshop', '#fbce07', '#dd1d21', '#dd1d21', { sym: 'shell' });
pump('husky', 'Husky', /^husky\b/i, 'fuelshop', '#c8102e', '#fff', '#111111', { show: 'HUSKY', font: 'cond' });
pump('fasgas', 'Fas Gas', /fas gas/i, 'fuelshop', '#ffd200', '#c8102e', '#111111', { show: 'FAS GAS' });

shop('hm', 'H&M', /\bh ?& ?m\b/i, 'clothing', '#f4f1ea', '#cc071e', '#cc071e', { font: 'script', wt: 700, menu: 'clothes' });
shop('bootlegger', 'Bootlegger', /bootlegger/i, 'clothing', '#1c1c1c', '#fff', '#c9a24a', { show: 'BOOTLEGGER', font: 'cond', menu: 'clothes' });
shop('ardene', 'Ardene', /ardene/i, 'clothing', '#111111', '#fff', '#ff5fa2', { show: 'ardene', font: 'round', menu: 'clothes' });
shop('oldnavy', 'Old Navy', /old navy/i, 'clothing', '#003764', '#fff', '#ffffff', { show: 'OLD NAVY', font: 'sans', wt: 800, menu: 'clothes' });
shop('reitmans', 'Reitmans', /reitmans/i, 'clothing', '#f4f1ea', '#1a1a1a', '#b5121b', { show: 'REITMANS', font: 'serif', wt: 400, menu: 'clothes' });
shop('lululemon', 'Lululemon', /lululemon/i, 'clothing', '#f4f1ea', '#d31334', '#d31334', { sym: 'ring', show: 'lululemon', font: 'sans', wt: 600, menu: 'sport' });
shop('dynamite', 'Dynamite', /dynamite/i, 'clothing', '#f4f1ea', '#111111', '#111111', { show: 'DYNAMITE', font: 'sans', wt: 300, menu: 'clothes' });
shop('rwco', 'RW&CO.', /rw ?& ?co/i, 'clothing', '#111111', '#fff', '#ffffff', { font: 'sans', wt: 700, menu: 'clothes' });
shop('west49', 'West 49', /west 49/i, 'clothing', '#111111', '#fff', '#e31937', { show: 'WEST 49', font: 'cond', menu: 'sport' });
shop('jd', 'JD Sports', /jd sports/i, 'clothing', '#111111', '#fff', '#ffd200', { show: 'JD SPORTS', it: 1, menu: 'sport' });
shop('hottopic', 'Hot Topic', /hot topic/i, 'clothing', '#111111', '#fff', '#d2232a', { show: 'HOT TOPIC', font: 'cond', menu: 'clothes' });
shop('childrens', "The Children's Place", /children's place/i, 'clothing', '#f4f1ea', '#e4002b', '#0067b1', { font: 'round', menu: 'clothes' });
shop('miniso', 'Miniso', /miniso/i, 'boutique', '#d4111e', '#fff', '#ffffff', { show: 'MINISO', font: 'round', menu: 'gift' });
shop('bathbody', 'Bath & Body Works', /bath ?& ?body/i, 'boutique', '#f4f1ea', '#00295b', '#00295b', { font: 'serif', wt: 400, menu: 'gift' });
shop('riderstore', 'Rider Store', /rider store/i, 'clothing', '#006341', '#fff', '#ffffff', { show: 'RIDER STORE', font: 'cond', menu: 'sport' });
shop('runningroom', 'Running Room', /running room/i, 'clothing', '#f4f1ea', '#0b3d91', '#d2232a', { sym: 'flag', menu: 'sport' });

shop('sasktel', 'SaskTel', /sasktel/i, 'electronics', '#ffffff', '#29567f', '#29567f', { logo: saskTel, uni: ['#17324d', '#29567f'], show: 'SaskTel', font: 'round', menu: 'elec', hours: [9, 19] });
shop('telus', 'Telus', /telus/i, 'electronics', '#f4f1ea', '#4b286d', '#66cc00', { sym: 'leaf', show: 'TELUS', font: 'sans', wt: 800, menu: 'elec', hours: [9, 19] });
shop('rogers', 'Rogers', /^rogers/i, 'electronics', '#da291c', '#fff', '#ffffff', { sym: 'ring', show: 'ROGERS', font: 'sans', wt: 800, menu: 'elec', hours: [9, 19] });
shop('bell', 'Bell', /^bell$/i, 'electronics', '#00549a', '#fff', '#ffffff', { font: 'sans', wt: 800, menu: 'elec', hours: [9, 19] });
shop('wirelessage', 'The Wireless Age', /wireless age/i, 'electronics', '#111111', '#fff', '#f58220', { font: 'sans', wt: 700, menu: 'elec' });

const bank = (id, name, re, bg, fg, acc, o) => shop(id, name, re, 'bank', bg, fg, acc, { drive: true, hours: [8, 20], font: 'sans', wt: 800, ...o });
bank('rbc', 'RBC', /^rbc\b/i, '#005daa', '#fff', '#fedf01', { sym: 'flag', show: 'RBC' });
bank('td', 'TD', /^td$/i, '#008a00', '#fff', '#ffffff', { show: 'TD' });
bank('scotia', 'ScotiaBank', /scotia ?bank/i, '#ec111a', '#fff', '#ffffff', { sym: 'ring', show: 'Scotiabank' });
bank('bmo', 'BMO', /^bmo$/i, '#0079c1', '#fff', '#d9272e', { sym: 'dot', show: 'BMO' });
bank('cibc', 'CIBC', /^cibc$/i, '#8b1d41', '#fff', '#f5b335', { sym: 'flag', after: true, show: 'CIBC' });
bank('conexus', 'Conexus Credit Union', /conexus credit/i, '#00a3ad', '#fff', '#ffffff', { sym: 'ring', show: 'conexus', font: 'round' });
bank('affinity', 'Affinity Credit Union', /affinity credit/i, '#00558c', '#fff', '#8dc63f', { sym: 'leaf', show: 'Affinity' });
bank('cwb', 'Canadian Western Bank', /canadian western bank/i, '#5b2a86', '#fff', '#f3b61f', { show: 'CWB' });
bank('tangerine', 'Tangerine', /^tangerine$/i, '#f28500', '#fff', '#ffffff', { sym: 'dot', show: 'Tangerine', font: 'round' });
export const BRANDS = R;

// ----- independents: the kind of shop is read from the name, the colours from the name's hash
const KINDS = [
  [/pharm|drug|medicine|medical shoppe|remedy/i, 'pharmacy', 'pharm'], [/pizza|papizza/i, 'pizza', 'pizza'],
  [/mattress|furniture|carpet|cabinet|lighting|haus\b|eq3/i, 'furniture', 'furn'],
  [/coffee|caf[eé]|cafe|donut|\btea\b|bakery|sweet|cake|chocolat|dessart|juice|paan|cuppa|bean|press'd/i, 'coffee', 'cafe'],
  [/india|dosa|rasoi|dawat|tandoor|pakistan|curry/i, 'restaurant', 'indian'], [/donair|wrap|pita|shawarma|kebab/i, 'fastfood', 'wrap'], [/\bsubs\b/i, 'fastfood', 'subs'],
  [/ramen|sushi|japan|china|chinese|korea|kimchi|viet|thai|wok|pho|dragon|bulalo|saigon|peking|filipin|asian|miso|izakaya|teppan/i, 'restaurant', 'asian'],
  [/burger|chicken|pretzel|poutine/i, 'fastfood', 'burger'], [/bbq|grill|steak|restaurant|bistro|kitchen|pub|tavern|brew|lounge|bar\b|diner|breakfast/i, 'restaurant', 'diner'],
  [/computer|\bPC\b|wireless|audio|photo|vacuum/i, 'electronics', 'elec'],
  [/cloth|boutique|bridal|thrift|footwear|shoe|dress|fashion|tailor|jeans|wear\b|hockey|sport|jewel|goldsmith|threads?\b/i, 'clothing', 'clothes'],
  [/plumbing|automotive|supply|hardware|metals|glass|paint|depot/i, 'bigbox', 'hardware'],
  [/market|mart\b|grocer|foods|meats|fish|halal|bazaar|confection|convenience|c-store|korner|liquor|food\b|\bstore\b/i, 'fuelshop', 'mini'],
];
const WALLS = [['#7b2d26', '#fff4e0'], ['#14532d', '#fff8e1'], ['#173a5e', '#f6f3ea'], ['#22252b', '#ffd76a'], ['#fbf7ee', '#a3221f'], ['#6b3f1d', '#ffe9c9'], ['#0d6e6e', '#ffffff'], ['#5a2d5e', '#f7e9ff'], ['#f3c614', '#1c1a12'], ['#33404a', '#ffffff']];
const num = s => { let h = 0; for (const c of s) h = h * 31 + c.charCodeAt(0) >>> 0; return h; };
const cache = new Map();
// t is the map's sign category: 1 shop, 2 food, 3 bank, 4 pharmacy
export function brandFor(name, t = 1) {
  const key = name + '|' + t; if (cache.has(key)) return cache.get(key);
  let b = R.find(b => b.re.test(name)) || null;
  if (!b) { const k = KINDS.find(k => k[0].test(name)), theme = k?.[1] || (t === 2 ? 'restaurant' : t === 3 ? 'bank' : t === 4 ? 'pharmacy' : 'boutique'), menu = k?.[2] || (t === 2 ? 'diner' : t === 4 ? 'pharm' : 'gift'), h = num(name), [bg, fg] = WALLS[h % WALLS.length];
    b = { id: 'x' + h.toString(36), name, show: name, theme, menu, bg, fg, acc: fg, chain: 0, font: ['heavy', 'round', 'serif', 'sans', 'script'][(h >> 4) % 5], wt: 700, sym: theme === 'coffee' ? 'cup' : theme === 'pizza' ? 'slice' : theme === 'pharmacy' ? 'cross' : null, hours: theme === 'restaurant' ? [11, 23] : theme === 'coffee' ? [6, 21] : theme === 'fuelshop' ? [7, 23] : [9, 20], uni: [bg, fg], pylon: false }; }
  cache.set(key, b); return b;
}

// the sign's lettering and symbol on a see-through background
export function drawSign(g, w, h, b) {
  if (b.logo) return b.logo(g, w / 2, h / 2, Math.min(w * .82, h * 4.4));
  g.save(); const pad = 14, name = b.show, sym = b.sym && SYM[b.sym], r = h * (b.solo ? .46 : .4), symW = sym ? r * 2.15 : 0, mid = h / 2;
  if (b.arrows) { const W = word(g, name, w / 2, mid, h * .62, '#fff', { it: 1, max: w - h }); poly(g, b.acc, w / 2 - W / 2 - 46, mid, w / 2 - W / 2 - 6, mid - 30, w / 2 - W / 2 - 6, mid + 30); poly(g, b.acc, w / 2 + W / 2 + 46, mid, w / 2 + W / 2 + 6, mid - 30, w / 2 + W / 2 + 6, mid + 30); g.globalCompositeOperation = 'source-atop'; g.fillStyle = b.acc; g.fillRect(w / 2, 0, w / 2, h); g.restore(); return; }
  if (b.solo) { if (b.id === 'mcd') { sym(g, w * .2, mid, r, b); word(g, name, w * .6, mid, h * .42, b.fg, { font: 'round', max: w * .56 }); } else sym(g, w / 2, mid, r, b); g.restore(); return; }
  const opt = { font: b.font, wt: b.wt, it: b.it, max: w - symW - pad * 3 }, size = h * (b.font === 'script' ? .7 : .52), ty = b.sub ? h * .62 : b.roof ? h * .66 : mid;
  if (b.roof) { sym(g, w / 2, h * .3, h * .34, b); word(g, name, w / 2, h * .72, h * .46, b.fg, opt); g.restore(); return; }
  g.font = `${b.wt} ${size}px ${F[b.font]}`; const tw = Math.min(opt.max, g.measureText(name).width), total = tw + symW + (sym ? pad : 0); let x = (w - total) / 2;
  if (sym && !b.after) { sym(g, x + r, mid, r, b); x += symW + pad; }
  if (b.ring) { g.strokeStyle = b.ring; g.lineWidth = 16; g.beginPath(); g.ellipse(x + tw / 2, mid, tw / 2 + 60, h * .42, 0, 0, 7); g.stroke(); }
  word(g, name, x + tw / 2, ty, b.sub ? h * .46 : size, b.fg, opt);
  if (b.sub) word(g, b.sub, x + tw / 2, h * .2, h * .22, b.subColor || b.fg, { font: 'sans', wt: 700, track: 6, max: tw });
  if (sym && b.after) sym(g, x + tw + pad + r, mid, r, b);
  g.restore();
}

// staff and the drive-thru speaker say these
export const PROMOS = [X('આજની ઑફર: એક પર બીજું અડધા ભાવે!', 'Today: second one half price!'), X('અહીં ગુજરાતી પણ બોલાય છે 🙏', 'Gujarati spoken here 🙏'), X('માઇનસ ત્રીસ? અંદર આવો, ગરમાવો!', 'Minus thirty? Come in and warm up!'), X('નોકરી જોઈએ છે? અંદર પૂછો', 'Now hiring, ask inside'), X('ગરમ ચા જેવી ગરમ ડીલ!', 'Deals as hot as chai!'), X('બરફ ખંખેરીને આવજો!', 'Stamp the snow off first!')];
export const hoursText = h => h[1] - h[0] >= 24 ? X('૨૪ કલાક ખુલ્લું', 'OPEN 24 HOURS') : X(`રોજ ${h[0]}:00 થી ${h[1]}:00`, `DAILY ${h[0]}:00 – ${h[1]}:00`);
export const isOpen = (h, t) => t >= h[0] && t < h[1];
// the themes inside.js must be able to build
export const THEMES = ['fastfood', 'coffee', 'pizza', 'restaurant', 'supermarket', 'bigbox', 'electronics', 'pharmacy', 'clothing', 'fuelshop', 'furniture', 'boutique'];
