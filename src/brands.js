// The shops of Regina: how each one is recognised on the map, what its sign looks like and what it sells.
// Every mark is drawn here with crisp vector canvas paths and lettering, except the SaskTel logo, which has its own file.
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
  art: [I('નાનું ચિત્ર', 'Small print', 34.99, { m: 12 }), I('મૂળ ચિત્ર', 'Original painting', 280, { m: 26 }), I('રંગ પેટી', 'Paint set', 24.99, { m: 10 })],
  flowers: [I('ગુલાબનો ગુચ્છો', 'Bunch of roses', 34.99, { m: 14 }), I('ટ્યુલિપ', 'Tulips', 18.99, { m: 10 }), I('કૂંડું', 'Potted plant', 22.99, { m: 9 })],
  music: [I('ગિટારના તાર', 'Guitar strings', 14.99, { m: 4 }), I('ડ્રમ સ્ટિક', 'Drumsticks', 12.99, { m: 6 }), I('રેકોર્ડ', 'Record', 27.99, { m: 14 })],
  travel: [I('મુસાફરી ઓશીકું', 'Travel pillow', 19.99, { m: 5 }), I('નકશો', 'Map', 9.99, { m: 4 })],
  baker: [eat('તાજી બ્રેડ', 'Fresh loaf', 5.5, 26), eat('ક્રોસાં', 'Croissant', 3.75, 18, { m: 4 }), eat('કેકનો ટુકડો', 'Slice of cake', 6.25, 24, { m: 10 }), sip('મસાલા ચા', 'Masala chai', 3.5, 24, { e: 8 })],
  choc: [eat('ચોકલેટ', 'Chocolates', 9.99, 14, { m: 12 }), eat('મેકરોન', 'Macarons', 12.5, 16, { m: 12 }), sip('ગરમ ચોકલેટ', 'Hot chocolate', 4.75, 26, { m: 6 })],
  scoop: [cold('આઇસક્રીમ', 'Ice cream cone', 4.99, { h: 12, m: 10 }), cold('કેરીનો સન્ડે', 'Mango sundae', 7.5, { h: 18, m: 12 }), cold('મિલ્કશેક', 'Milkshake', 6.75, { h: 18, m: 8 })],
  boba: [cold('બબલ ટી', 'Bubble tea', 6.5, { h: 12, m: 8 }), sip('મસાલા ચા', 'Masala chai', 3.75, 24, { e: 8 }), cold('કેરી ચા', 'Mango green tea', 6.25, { h: 10, e: 8 })],
  bottles: [I('વાઇનની બોટલ', 'Bottle of wine', 18.99, { m: 6 }), I('બિયરનો ડબ્બો', 'Case of beer', 27.99, { m: 6 }), I('વ્હિસ્કી', 'Whisky', 39.99, { m: 6 }), eat('ચિપ્સ', 'Chips', 2.49, 10, { m: 3 })],
  kids: [I('બાળકનું સ્વેટર', 'Child\'s sweater', 24.99, { m: 8 }), I('ટેડી', 'Teddy bear', 19.99, { m: 14 }), I('ગરમ ટોપી', 'Toque', 14.99, { w: 20 })],
  suits: [I('સૂટ', 'Wool suit', 399, { m: 22, w: 10 }), I('શર્ટ', 'Dress shirt', 69.99, { m: 8 }), I('ટાઈ', 'Tie', 34.99, { m: 6 }), I('મફલર', 'Scarf', 39.99, { w: 14 })],
  garden: [I('લાલ ફૂલનું કૂંડું', 'Poinsettia', 14.99, { m: 12 }), I('છોડનું કૂંડું', 'Potted plant', 9.99, { m: 8 }), I('બીજ', 'Seeds', 3.49, { m: 4 }), I('રોડ સોલ્ટ, વીસ કિલો', 'Ice salt, 20 kg', 11.99)],
  bikes: [I('સાઇકલનું તાળું', 'Bike lock', 39.99), I('હેલ્મેટ', 'Helmet', 59.99, { m: 4 }), I('ગરમ મોજાં', 'Winter gloves', 34.99, { w: 16 })],
  sushi: [eat('વેજ સુશી', 'Veggie sushi', 8.99, 28), eat('સૅમન નિગિરી', 'Salmon nigiri', 11.5, 32), bowl('મિસો સૂપ', 'Miso soup', 4.5, 18, { w: 18 }), sip('ગ્રીન ટી', 'Green tea', 2.49, 18)],
  pho: [bowl('ગરમ ફો', 'Hot pho', 14.5, 56, { w: 24 }), eat('સ્પ્રિંગ રોલ', 'Spring rolls', 7.25, 24), bowl('થાઈ કરી', 'Thai curry', 15.5, 54, { w: 16 }), sip('બરફવાળી કોફી', 'Vietnamese coffee', 5.25, 6, { e: 18 })],
  paan: [eat('મીઠું પાન', 'Sweet paan', 4.5, 8, { m: 14 }), eat('બનારસી પાન', 'Banarasi paan', 5.5, 8, { m: 16, e: 6 }), eat('કાજુ કતરી', 'Kaju katli', 8.99, 20, { m: 12 }), cold('લીંબુ સોડા', 'Lime soda', 3.75, { e: 8 })],
  jewel: [I('ચાંદીની વીંટી', 'Silver ring', 79.99, { m: 14 }), I('સોનાની ચેન', 'Gold chain', 349, { m: 24 }), I('બુટ્ટી', 'Earrings', 39.99, { m: 10 }), I('ઘડિયાળ', 'Watch', 189, { m: 16 })],
  leaf: [I('લાકડાની ટ્રે', 'Wooden tray', 16.99, { m: 4 }), sip('હેમ્પ ચા', 'Hemp tea', 6.99, 8, { m: 8 }), I('સુગંધી મીણબત્તી', 'Scented candle', 14.99, { m: 8 }), I('ટોપી', 'Shop toque', 24.99, { w: 20 })],
  books: [I('નવલકથા', 'Novel', 21.99, { m: 16 }), I('કોમિક', 'Comic', 5.99, { m: 8 }), I('બોર્ડ ગેમ', 'Board game', 44.99, { m: 22 }), I('બુકમાર્ક', 'Bookmark', 3.49, { m: 2 })],
  gift: [I('ભેટ', 'Small gift', 18, { m: 15 }), I('કાર્ડ', 'Greeting card', 5.99, { m: 4 }), I('ચોકલેટ બોક્સ', 'Box of chocolates', 16.99, { m: 10, h: 8 }), I('પુસ્તક', 'Paperback', 21.99, { m: 14 })],
};

// ----- lettering helpers
const F = {
  round: '"Baloo Bhai 2","Trebuchet MS",sans-serif',
  heavy: '"Arial Black",Impact,"Baloo Bhai 2",sans-serif',
  cond: 'Impact,"Arial Narrow","Arial Black",sans-serif',
  sans: '"Helvetica Neue",Arial,sans-serif',
  serif: 'Georgia,"Times New Roman",serif',
  script: '"Brush Script MT","Snell Roundhand",cursive',
  guj: '"Baloo Bhai 2","Hind Vadodara",sans-serif',
};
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

// Crisp vector brand marks drawn in a square of half-size r around x, y
const SYM = {
  // True tapered golden arches M
  arches(g, x, y, r) {
    g.save();
    g.fillStyle = '#ffc72c';
    const drawHalf = (dir) => {
      g.beginPath();
      g.moveTo(x + dir * r * .94, y + r * .82);
      g.bezierCurveTo(x + dir * r * .90, y - r * .94, x + dir * r * .16, y - r * .96, x, y - r * .08);
      g.lineTo(x, y + r * .46);
      g.lineTo(x + dir * r * .14, y + r * .46);
      g.bezierCurveTo(x + dir * r * .22, y - r * .44, x + dir * r * .64, y - r * .44, x + dir * r * .70, y + r * .82);
      g.closePath();
      g.fill();
    };
    drawHalf(-1); drawHalf(1);
    g.restore();
  },
  bk(g, x, y, r) {
    disc(g, x, y, r, '#f5ebdc');
    g.save(); g.beginPath(); g.arc(x, y, r * .92, 0, 7); g.clip();
    disc(g, x, y - r * .18, r * .84, '#ff8732', r * .62);
    g.fillStyle = '#f5ebdc'; g.fillRect(x - r, y - r * .18, r * 2, r * .62);
    disc(g, x, y + r * .54, r * .84, '#ff8732', r * .28);
    g.restore();
    word(g, 'BURGER', x, y - r * .06, r * .4, '#d62300', { font: 'round', max: r * 1.56 });
    word(g, 'KING', x, y + r * .28, r * .4, '#d62300', { font: 'round', max: r * 1.44 });
  },
  wendy(g, x, y, r) {
    disc(g, x, y, r, '#fff');
    g.strokeStyle = '#c8102e'; g.lineWidth = r * .07; g.beginPath(); g.arc(x, y, r * .95, 0, 7); g.stroke();
    for (const s of [-1, 1]) { disc(g, x + s * r * .62, y + r * .05, r * .24, '#c8102e', r * .38, s * .45); disc(g, x + s * r * .45, y - r * .1, r * .09, '#2f7fc1'); }
    disc(g, x, y + r * .08, r * .44, '#f7d0b0');
    disc(g, x, y - r * .34, r * .48, '#c8102e', r * .26);
    for (const s of [-1, 1]) disc(g, x + s * r * .16, y + r * .02, r * .055, '#2b2b2b');
    line(g, '#a3212b', r * .06, x - r * .17, y + r * .26, x, y + r * .34, x + r * .17, y + r * .26);
  },
  aw(g, x, y, r) {
    disc(g, x, y, r, '#fff', r * .88);
    disc(g, x, y, r * .92, '#f58220', r * .8);
    word(g, 'A&W', x, y + r * .02, r * .76, '#fff', { max: r * 1.55, stroke: '#5a2d0c', sw: r * .14 });
  },
  bucket(g, x, y, r) {
    poly(g, '#fff', x - r * .88, y - r * .8, x + r * .88, y - r * .8, x + r * .6, y + r * .88, x - r * .6, y + r * .88);
    for (const s of [-.6, 0, .6]) poly(g, '#e4002b', x + (s - .15) * r, y - r * .8, x + (s + .15) * r, y - r * .8, x + (s * .7 + .1) * r, y + r * .88, x + (s * .7 - .1) * r, y + r * .88);
    word(g, 'KFC', x, y + r * .06, r * .62, '#111', { stroke: '#fff', sw: r * .15, max: r * 1.5 });
  },
  bell(g, x, y, r) {
    disc(g, x, y, r * .94, '#5e2b97');
    g.fillStyle = '#fff'; g.beginPath();
    g.moveTo(x - r * .72, y + r * .38); g.quadraticCurveTo(x - r * .46, y + r * .28, x - r * .42, y - r * .2);
    g.quadraticCurveTo(x - r * .32, y - r * .72, x, y - r * .72);
    g.quadraticCurveTo(x + r * .32, y - r * .72, x + r * .42, y - r * .2);
    g.quadraticCurveTo(x + r * .46, y + r * .28, x + r * .72, y + r * .38); g.fill();
    disc(g, x, y + r * .52, r * .16, '#fff');
  },
  siren(g, x, y, r) {
    disc(g, x, y, r, '#fff');
    disc(g, x, y, r * .9, '#00704a');
    g.strokeStyle = '#fff'; g.lineWidth = r * .045; g.beginPath(); g.arc(x, y, r * .82, 0, 7); g.stroke();
    // Stylized crown & star
    poly(g, '#fff', x - r * .28, y - r * .44, x - r * .34, y - r * .64, x - r * .14, y - r * .52, x, y - r * .72, x + r * .14, y - r * .52, x + r * .34, y - r * .64, x + r * .28, y - r * .44);
    for (let i = 1; i <= 3; i++) for (const s of [-1, 1]) {
      g.strokeStyle = '#fff'; g.lineWidth = r * .065; g.beginPath();
      for (let k = 0; k <= 8; k++) { const px = x + s * (r * .17 * i + Math.sin(k * 1.4) * r * .06), py = y - r * .24 + k * r * .115; k ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.stroke();
    }
    disc(g, x, y - r * .02, r * .24, '#fff', r * .32);
    disc(g, x, y + r * .08, r * .14, '#00704a', r * .1);
  },
  roof(g, x, y, r) {
    poly(g, '#e4002b', x - r * 1.08, y + r * .26, x - r * .48, y - r * .64, x + r * .48, y - r * .64, x + r * 1.08, y + r * .26, x + r * .5, y - r * .02, x - r * .5, y - r * .02);
  },
  domino(g, x, y, r) {
    g.save(); g.translate(x, y); g.rotate(-.785); const s = r * .76;
    rrect(g, -s, -s, s, s * 2, r * .12, '#e31837');
    rrect(g, 0, -s, s, s * 2, r * .12, '#006491');
    g.fillStyle = '#fff'; g.fillRect(-r * .03, -s, r * .06, s * 2);
    disc(g, -s / 2, 0, r * .16, '#fff');
    disc(g, s / 2, -s * .45, r * .16, '#fff');
    disc(g, s / 2, s * .45, r * .16, '#fff');
    g.restore();
  },
  slice(g, x, y, r) {
    poly(g, '#f2b13a', x - r * .8, y - r * .62, x + r * .8, y - r * .62, x, y + r * .92);
    line(g, '#b86b23', r * .2, x - r * .8, y - r * .65, x, y - r * .82, x + r * .8, y - r * .65);
    for (const [a, b] of [[-.28, -.28], [.28, -.22], [0, .24]]) disc(g, x + a * r, y + b * r, r * .14, '#c22a1e');
  },
  swoosh(g, x, y, r) {
    disc(g, x, y, r * 1.04, '#fff', r * .7, -.1);
    disc(g, x, y, r * .95, '#d8232a', r * .62, -.1);
    word(g, 'DQ', x, y + r * .02, r * .82, '#fff', { it: 1 });
    g.strokeStyle = '#f58220'; g.lineWidth = r * .1; g.beginPath(); g.ellipse(x, y, r, r * .68, -.1, 3.5, 5.4); g.stroke();
  },
  spark(g, x, y, r) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 - 1.571;
      g.save(); g.translate(x, y); g.rotate(a);
      rrect(g, r * .32, -r * .11, r * .58, r * .22, r * .11, '#ffc220');
      g.restore();
    }
  },
  depot(g, x, y, r) {
    g.fillStyle = '#f96302'; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.strokeStyle = '#fff'; g.lineWidth = r * .07; g.strokeRect(x - r * .92, y - r * .92, r * 1.84, r * 1.84);
    g.save(); g.translate(x, y); g.rotate(-.65);
    ['THE', 'HOME', 'DEPOT'].forEach((t, i) => word(g, t, 0, (i - 1) * r * .44, r * .42, '#fff', { font: 'cond', max: r * 1.66 }));
    g.restore();
  },
  house(g, x, y, r, b) { poly(g, b.acc, x - r, y - r * .1, x, y - r * .95, x + r, y - r * .1, x + r * .68, y - r * .1, x + r * .68, y + r * .8, x - r * .68, y + r * .8, x - r * .68, y - r * .1); },
  // Iconic Canadian Tire inverted red triangle with white inner bevel and green maple leaf
  maple(g, x, y, r) {
    poly(g, '#111', x - r * 1.04, y - r * .72, x + r * 1.04, y - r * .72, x, y + r * 1.02);
    poly(g, '#d71920', x - r * .96, y - r * .66, x + r * .96, y - r * .66, x, y + r * .94);
    poly(g, '#fff', x - r * .7, y - r * .5, x + r * .7, y - r * .5, x, y + r * .64);
    leaf(g, x, y - r * .18, r * .36, '#1b7a3d');
  },
  // Safeway stylized swooping S emblem in red rounded square
  safewayS(g, x, y, r) {
    rrect(g, x - r * .92, y - r * .92, r * 1.84, r * 1.84, r * .44, '#e8262d');
    g.strokeStyle = '#fff'; g.lineWidth = r * .24; g.lineCap = 'round';
    g.beginPath();
    g.arc(x, y - r * .26, r * .34, Math.PI * .2, Math.PI * 1.55);
    g.arc(x, y + r * .26, r * .34, -Math.PI * .8, Math.PI * .55);
    g.stroke();
  },
  // Dollarama green/yellow $ coin emblem
  dollar(g, x, y, r) {
    disc(g, x, y, r * .94, '#ffd200');
    disc(g, x, y, r * .8, '#00694b');
    word(g, '$', x, y + r * .04, r * 1.24, '#ffd200', { font: 'heavy' });
  },
  // Sobeys stylized green sunburst leaf mark
  sobeysLeaf(g, x, y, r) {
    for (let i = -2; i <= 2; i++) {
      g.save(); g.translate(x, y + r * .48); g.rotate(i * .38);
      g.fillStyle = i === 0 ? '#00724c' : (Math.abs(i) === 1 ? '#3d9946' : '#85c441');
      g.beginPath(); g.ellipse(0, -r * .58, r * .19, r * .56, 0, 0, 7); g.fill();
      g.restore();
    }
    disc(g, x, y + r * .5, r * .24, '#00724c');
  },
  // Shoppers Drug Mart stylized S/mortar mark
  shoppersMark(g, x, y, r) {
    disc(g, x, y, r * .94, '#fff');
    disc(g, x, y, r * .82, '#e31937');
    word(g, 'S', x, y + r * .04, r * 1.15, '#fff', { font: 'sans', wt: 900, it: 1 });
    disc(g, x + r * .38, y - r * .38, r * .16, '#fff');
  },
  // Petro-Canada iconic red maple leaf on white trapezoid
  petroLeaf(g, x, y, r) {
    poly(g, '#d71920', x - r * .96, y + r * .76, x - r * .58, y - r * .78, x + r * .96, y - r * .78, x + r * .58, y + r * .76);
    leaf(g, x + r * .02, y + r * .02, r * .58, '#fff');
  },
  // RBC royal blue crest shield with golden lion/sunburst
  rbcShield(g, x, y, r) {
    g.fillStyle = '#005daa';
    g.beginPath();
    g.moveTo(x - r * .76, y - r * .86); g.lineTo(x + r * .76, y - r * .86);
    g.lineTo(x + r * .76, y + r * .12); g.quadraticCurveTo(x + r * .76, y + r * .76, x, y + r * .96);
    g.quadraticCurveTo(x - r * .76, y + r * .76, x - r * .76, y + r * .12); g.closePath(); g.fill();
    g.strokeStyle = '#fedf01'; g.lineWidth = r * .07; g.stroke();
    // Stylized golden globe arc & crown crest
    g.fillStyle = '#fedf01';
    g.beginPath(); g.arc(x - r * .08, y + r * .24, r * .46, Math.PI * .9, Math.PI * 2.05); g.fill();
    star(g, x + r * .12, y - r * .34, r * .3, '#fedf01', 7, .55);
  },
  // TD iconic green square monogram
  tdBox(g, x, y, r) {
    g.fillStyle = '#008a00'; g.fillRect(x - r * .92, y - r * .92, r * 1.84, r * 1.84);
    g.strokeStyle = '#fff'; g.lineWidth = r * .08; g.strokeRect(x - r * .84, y - r * .84, r * 1.68, r * 1.68);
    word(g, 'TD', x, y + r * .06, r * 1.02, '#fff', { font: 'heavy', max: r * 1.5 });
  },
  // Scotiabank flying S-globe
  scotiaS(g, x, y, r) {
    disc(g, x, y, r * .82, '#fff');
    disc(g, x, y, r * .62, '#ec111a');
    g.strokeStyle = '#fff'; g.lineWidth = r * .22; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x - r * .65, y - r * .25); g.bezierCurveTo(x + r * .65, y - r * .75, x - r * .65, y + r * .75, x + r * .65, y + r * .25);
    g.stroke();
  },
  // Co-op shield ring
  coopMark(g, x, y, r) {
    disc(g, x, y, r * .9, '#c8102e');
    disc(g, x, y, r * .72, '#fff');
    disc(g, x, y, r * .52, '#00843d');
    word(g, 'C', x, y + r * .04, r * .76, '#fff', { font: 'heavy' });
  },
  // Tim Hortons subtle red maple/coffee emblem
  timLeaf(g, x, y, r) {
    disc(g, x, y, r * .86, '#fff');
    leaf(g, x, y + r * .02, r * .62, '#c8102e');
  },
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
  shell(g, x, y, r) {
    g.fillStyle = '#fbce07'; g.beginPath(); g.moveTo(x - r * .35, y + r * .7); g.lineTo(x - r * .95, y);
    for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8; g.quadraticCurveTo(x + Math.cos(a - .2) * r * 1.12, y + Math.sin(a - .2) * r * 1.02, x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .9); }
    g.lineTo(x + r * .35, y + r * .7); g.fill();
    g.strokeStyle = '#dd1d21'; g.lineWidth = r * .11; g.stroke();
    for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; line(g, '#dd1d21', r * .08, x, y + r * .55, x + Math.cos(a) * r * .68, y + Math.sin(a) * r * .68); }
  },
  seven(g, x, y, r) {
    g.fillStyle = '#fff'; g.fillRect(x - r, y - r, r * 2, r * 2);
    poly(g, '#f58220', x - r * .75, y - r * .82, x + r * .75, y - r * .82, x + r * .72, y - r * .42, x - r * .75, y - r * .42);
    poly(g, '#e4002b', x + r * .75, y - r * .5, x + r * .1, y + r * .85, x - r * .36, y + r * .85, x + r * .24, y - r * .42);
    g.fillStyle = '#007a33'; g.fillRect(x - r * .9, y - r * .14, r * 1.8, r * .44);
    word(g, 'ELEVEn', x, y + r * .08, r * .34, '#fff', { max: r * 1.6 });
  },
  scissors(g, x, y, r, b) {
    g.strokeStyle = b.acc; g.lineWidth = r * .14;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * .3, y + r * .42, r * .22, 0, 7); g.stroke(); line(g, b.acc, r * .14, x + s * r * .16, y + r * .22, x - s * r * .45, y - r * .68); }
  },
  lotus(g, x, y, r, b) {
    g.fillStyle = b.acc;
    g.beginPath(); g.moveTo(x, y - r * .72); g.quadraticCurveTo(x + r * .38, y, x, y + r * .52); g.quadraticCurveTo(x - r * .38, y, x, y - r * .72); g.fill();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, y + r * .52); g.quadraticCurveTo(x + s * r * .82, y - r * .22, x + s * r * .65, y + r * .44); g.quadraticCurveTo(x + s * r * .28, y + r * .64, x, y + r * .52); g.fill(); }
  },
  wrench(g, x, y, r, b) {
    g.save(); g.translate(x, y); g.rotate(-.75);
    line(g, b.acc, r * .28, -r * .65, 0, r * .4, 0);
    disc(g, r * .5, 0, r * .28, b.acc); disc(g, r * .65, 0, r * .14, b.bg);
    g.restore();
  },
  starMark(g, x, y, r, b) { star(g, x, y, r * .78, b.acc, 6, .45); },
  dumbbell(g, x, y, r, b) {
    g.save(); g.translate(x, y); g.rotate(-.32);
    g.fillStyle = b.acc; g.fillRect(-r * .82, -r * .11, r * 1.64, r * .22);
    for (const d of [-1, 1]) {
      rrect(g, d * r * .5 - r * .11, -r * .58, r * .22, r * 1.16, r * .07, b.acc);
      rrect(g, d * r * .76 - r * .08, -r * .42, r * .16, r * .84, r * .05, b.fg);
    }
    g.restore();
  },
  shield(g, x, y, r, b) {
    g.fillStyle = b.acc; g.beginPath();
    g.moveTo(x - r * .68, y - r * .78); g.lineTo(x + r * .68, y - r * .78);
    g.lineTo(x + r * .68, y + r * .1); g.quadraticCurveTo(x + r * .68, y + r * .66, x, y + r * .88);
    g.quadraticCurveTo(x - r * .68, y + r * .66, x - r * .68, y + r * .1); g.closePath(); g.fill();
    g.strokeStyle = b.fg; g.lineWidth = r * .07; g.stroke();
    line(g, b.bg, r * .14, x - r * .28, y + r * .04, x - r * .04, y + r * .28, x + r * .34, y - r * .22);
  },
  medical(g, x, y, r, b) {
    disc(g, x, y, r * .84, b.acc);
    g.fillStyle = b.fg;
    g.fillRect(x - r * .18, y - r * .52, r * .36, r * 1.04);
    g.fillRect(x - r * .52, y - r * .18, r * 1.04, r * .36);
  },
  keyHome(g, x, y, r, b) {
    poly(g, b.acc, x - r * .86, y - r * .08, x, y - r * .8, x + r * .86, y - r * .08, x + r * .6, y - r * .08, x + r * .6, y + r * .72, x - r * .6, y + r * .72, x - r * .6, y - r * .08);
    g.fillStyle = b.bg; g.fillRect(x - r * .18, y + r * .16, r * .36, r * .56);
    g.fillRect(x - r * .22, y - r * .28, r * .44, r * .28);
  },
  letter(g, x, y, r, b) { disc(g, x, y, r * .86, b.acc); word(g, b.name[0], x, y + r * .04, r * 1.05, b.bg, {}); },
};

// ----- the table: [id, name, pattern, theme, fascia, letters, accent, options]
const R = [];
const B = (id, name, re, theme, bg, fg, acc, o = {}) => R.push({ id, name, re, theme, bg, fg, acc, show: name, font: 'heavy', wt: 900, hours: [8, 21], uni: [bg, acc], ...o, chain: 1 });
const food = (...a) => { const o = a[7] || {}; a[7] = { drive: false, hours: [10, 23], pylon: true, ...o }; B(...a); };

food('mcd', "McDonald's", /mc ?donald'?s/i, 'fastfood', '#c8102e', '#fff', '#ffc72c', { sym: 'arches', menu: 'mcd', drive: true, hours: [5, 24], uni: ['#1f1f1f', '#c8102e'], solo: true, signType: 'channel' });
food('bk', 'Burger King', /burger king/i, 'fastfood', '#502314', '#f5ebdc', '#d62300', { sym: 'bk', font: 'round', menu: 'bk', drive: true, hours: [7, 24], uni: ['#d62300', '#502314'], signType: 'channel' });
food('wendys', "Wendy's", /wendy'?s/i, 'fastfood', '#c8102e', '#fff', '#2f7fc1', { sym: 'wendy', font: 'script', wt: 700, menu: 'wendy', drive: true, hours: [10, 24], signType: 'channel' });
food('aw', 'A&W', /\ba ?& ?w\b/i, 'fastfood', '#5a2d0c', '#fff', '#f58220', { sym: 'aw', menu: 'aw', drive: true, hours: [6, 23], uni: ['#f58220', '#5a2d0c'], sub: 'BURGERS & ROOT BEER', signType: 'lightbox' });
food('kfc', 'KFC', /\bkfc\b|kentucky/i, 'fastfood', '#e4002b', '#fff', '#111111', { sym: 'bucket', menu: 'chicken', drive: true, show: 'KFC', signType: 'channel' });
food('tacobell', 'Taco Bell', /taco bell/i, 'fastfood', '#38096c', '#fff', '#a77bca', { sym: 'bell', menu: 'taco', drive: true, show: 'TACO BELL', font: 'cond', signType: 'channel' });
food('subway', 'Subway', /^subway/i, 'fastfood', '#005a2b', '#fff', '#ffc600', { show: 'SUBWAY', arrows: true, menu: 'subs', hours: [8, 22], uni: ['#008938', '#ffc600'], signType: 'lightbox' });
food('tims', 'Tim Hortons', /tim horton/i, 'coffee', '#c8102e', '#fff', '#f7f2ea', { sym: 'timLeaf', show: 'Tim Hortons', sub: 'CAFE & BAKE SHOP', subColor: '#f7e6c4', font: 'script', wt: 700, menu: 'coffee', drive: true, hours: [5, 24], uni: ['#2b2b2b', '#c8102e'], signType: 'channel' });
food('starbucks', 'Starbucks', /starbucks/i, 'coffee', '#1e3932', '#fff', '#00704a', { sym: 'siren', show: 'STARBUCKS', sub: 'COFFEE', subColor: '#cce0d8', font: 'sans', wt: 800, menu: 'sbux', drive: true, hours: [6, 21], uni: ['#222222', '#00704a'], signType: 'channel' });
food('pizzahut', 'Pizza Hut', /pizza hut/i, 'pizza', '#f4f1ea', '#111111', '#e4002b', { sym: 'roof', show: 'Pizza Hut', font: 'round', it: 1, menu: 'pizza', uni: ['#111111', '#e4002b'], roof: true, signType: 'channel' });
food('dominos', "Domino's", /domino'?s/i, 'pizza', '#006491', '#fff', '#e31837', { sym: 'domino', menu: 'pizza', uni: ['#006491', '#e31837'], signType: 'lightbox' });
food('pizza73', 'Pizza 73', /pizza 73/i, 'pizza', '#d2232a', '#fff', '#ffd200', { sym: 'slice', menu: 'pizza', signType: 'lightbox' });
food('pizza241', '241 Pizza', /241 pizza/i, 'pizza', '#ffd200', '#c8102e', '#111111', { sym: 'slice', menu: 'pizza', show: '241 PIZZA', signType: 'lightbox' });
food('bostonpizza', 'Boston Pizza', /boston pizza|boston's/i, 'restaurant', '#14213d', '#fff', '#c8102e', { font: 'serif', wt: 700, menu: 'pizza', show: 'BOSTON PIZZA', hours: [11, 24], signType: 'wood_gilt' });
food('houston', 'Houston Pizza', /houston pizza/i, 'pizza', '#1d4f2a', '#fff6dc', '#d2232a', { sym: 'slice', font: 'serif', wt: 700, it: 1, menu: 'pizza', signType: 'wood_gilt' });
food('westernpizza', 'Western Pizza', /western pizza/i, 'pizza', '#8a1c1c', '#ffe9b0', '#e0a33a', { sym: 'slice', font: 'serif', wt: 700, menu: 'pizza', signType: 'wood_gilt' });
food('trifons', "Trifon's Pizza", /trifon/i, 'pizza', '#b3202a', '#fff', '#f3c65a', { sym: 'slice', font: 'round', menu: 'pizza', signType: 'wood_gilt' });
food('dq', 'Dairy Queen', /dairy queen|\bdq\b/i, 'fastfood', '#f4f1ea', '#d8232a', '#f58220', { sym: 'swoosh', menu: 'dq', drive: true, show: 'Dairy Queen', font: 'round', hours: [11, 22], uni: ['#d8232a', '#23408e'], signType: 'channel' });
food('popeyes', 'Popeyes', /popeye'?s/i, 'fastfood', '#f47b20', '#fff', '#c41230', { font: 'round', menu: 'chicken', drive: true, show: 'POPEYES', signType: 'channel' });
food('marybrowns', "Mary Brown's", /mary brown/i, 'fastfood', '#d2232a', '#fff', '#ffcb05', { sym: 'dot', font: 'round', menu: 'chicken', drive: true, signType: 'lightbox' });
food('harveys', "Harvey's", /harvey'?s/i, 'fastfood', '#f26a21', '#fff', '#3a2313', { sym: 'ring', font: 'round', menu: 'burger', drive: true, signType: 'lightbox' });
food('arbys', "Arby's", /arby'?s/i, 'fastfood', '#d3112a', '#fff', '#ffffff', { sym: 'ring', font: 'script', wt: 700, menu: 'burger', drive: true, signType: 'channel' });
food('tripleos', "Triple O's", /triple o'?s/i, 'fastfood', '#b5121b', '#fff', '#ffffff', { sym: 'ring', menu: 'burger', signType: 'lightbox' });
food('fatburger', 'Fatburger', /fatburger/i, 'fastfood', '#e2231a', '#fff', '#ffd100', { font: 'cond', menu: 'burger', show: 'FATBURGER', signType: 'lightbox' });
food('edo', 'Edo Japan', /edo japan/i, 'fastfood', '#b5121b', '#fff', '#111111', { sym: 'dot', menu: 'asian', show: 'edo japan', font: 'round', signType: 'lightbox' });
food('quiznos', 'Quiznos', /quiznos/i, 'fastfood', '#00694e', '#fff', '#d2232a', { sym: 'ring', menu: 'subs', show: 'QUIZNOS', signType: 'lightbox' });
food('mrsub', 'Mr. Sub', /mr\.? ?sub\b/i, 'fastfood', '#00573f', '#ffd200', '#d2232a', { menu: 'subs', show: 'Mr.Sub', font: 'round', signType: 'lightbox' });
food('booster', 'Booster Juice', /booster juice/i, 'coffee', '#f4f1ea', '#00a651', '#f58220', { sym: 'leaf', font: 'round', menu: 'juice', signType: 'lightbox' });
food('jugo', 'Jugo Juice', /jugo juice/i, 'coffee', '#4c9a2a', '#fff', '#ffd200', { sym: 'leaf', font: 'round', menu: 'juice', signType: 'lightbox' });
food('secondcup', 'Second Cup', /second cup/i, 'coffee', '#3b1f14', '#f7ead2', '#c8102e', { sym: 'cup', font: 'serif', wt: 700, menu: 'cafe', signType: 'wood_gilt' });
food('robins', "Robin's Donuts", /robin'?s donut/i, 'coffee', '#7a3b12', '#fff', '#f58220', { sym: 'cup', font: 'round', menu: 'coffee', drive: true, signType: 'lightbox' });
food('smittys', "Smitty's", /smitty'?s/i, 'restaurant', '#0b3d91', '#fff', '#d2232a', { font: 'serif', wt: 700, it: 1, menu: 'diner', hours: [6, 22], signType: 'wood_gilt' });
food('dennys', "Denny's", /denny'?s/i, 'restaurant', '#ffc20e', '#c8102e', '#111111', { sym: 'dot', menu: 'diner', hours: [0, 24], signType: 'lightbox' });
food('montanas', "Montana's", /montana'?s/i, 'restaurant', '#3a2a1c', '#f3d9a4', '#b5121b', { sym: 'flag', font: 'serif', wt: 700, menu: 'diner', show: "MONTANA'S", signType: 'wood_gilt' });
food('keg', 'The Keg', /^the keg/i, 'restaurant', '#17120f', '#e8d3a2', '#8a1c1c', { font: 'serif', wt: 700, menu: 'diner', show: 'THE KEG', hours: [16, 24], pylon: false, signType: 'wood_gilt' });
food('earls', 'Earls', /^earls/i, 'restaurant', '#111111', '#ffffff', '#c9a24a', { font: 'sans', wt: 300, menu: 'diner', show: 'E A R L S', hours: [11, 24], signType: 'channel' });
food('oj', "Original Joe's", /original joe/i, 'restaurant', '#1b1b1b', '#fff', '#c8102e', { sym: 'ring', font: 'cond', menu: 'diner', show: "ORIGINAL JOE'S", hours: [11, 24], signType: 'wood_gilt' });

const shop = (...a) => { a[7] = { pylon: false, ...a[7] }; B(...a); };
const big = (...a) => { a[7] = { pylon: true, big: true, ...a[7] }; B(...a); };
big('superstore', 'Real Canadian Superstore', /superstore/i, 'supermarket', '#ffd100', '#111111', '#d2232a', { show: 'Superstore', sub: 'REAL CANADIAN', menu: 'grocery', hours: [7, 23], trolley: '#f2c200', cage: true, uni: ['#1f3a8a', '#ffd100'], signType: 'channel' });
big('walmart', 'Walmart', /wal-?mart/i, 'supermarket', '#0071ce', '#fff', '#ffc220', { sym: 'spark', after: true, font: 'sans', wt: 800, menu: 'grocery', hours: [7, 23], trolley: '#1d6fd1', uni: ['#0071ce', '#ffc220'], signType: 'channel' });
big('safeway', 'Safeway', /safeway/i, 'supermarket', '#f4f1ea', '#e8262d', '#e8262d', { sym: 'safewayS', font: 'sans', wt: 900, menu: 'grocery', hours: [7, 23], trolley: '#c4262e', uni: ['#1f1f1f', '#e8262d'], signType: 'channel' });
big('sobeys', 'Sobeys', /sobeys/i, 'supermarket', '#f4f1ea', '#00724c', '#6cb33f', { sym: 'sobeysLeaf', font: 'round', menu: 'grocery', hours: [8, 22], trolley: '#1c7a52', signType: 'channel' });
big('saveon', 'Save-On-Foods', /save[- ]on/i, 'supermarket', '#ffd200', '#d2232a', '#111111', { font: 'round', menu: 'grocery', hours: [7, 23], trolley: '#c4262e', signType: 'channel' });
big('nofrills', 'No Frills', /no frills/i, 'supermarket', '#ffdd00', '#111111', '#111111', { show: 'no frills', menu: 'grocery', hours: [8, 22], trolley: '#f2c200', signType: 'lightbox' });
big('coop', 'Co-op', /\bco-op\b/i, 'supermarket', '#f4f1ea', '#c8102e', '#00843d', { sym: 'coopMark', show: 'CO-OP', menu: 'grocery', hours: [7, 23], trolley: '#b31f2d', cage: true, uni: ['#c8102e', '#111111'], signType: 'channel' });
big('costco', 'Costco', /costco/i, 'supermarket', '#f4f1ea', '#e31837', '#005daa', { show: 'COSTCO', sub: 'WHOLESALE', subColor: '#005daa', it: 1, menu: 'grocery', hours: [9, 21], trolley: '#8d959d', signType: 'channel' });
shop('gianttiger', 'Giant Tiger', /giant tiger/i, 'supermarket', '#f4f1ea', '#e31b23', '#111111', { font: 'round', menu: 'grocery', signType: 'lightbox' });
shop('dollarama', 'Dollarama', /dollarama/i, 'supermarket', '#00694b', '#fff', '#ffd200', { sym: 'dollar', font: 'cond', menu: 'mini', hours: [9, 21], uni: ['#00694b', '#ffd200'], signType: 'channel' });
shop('shoppers', 'Shoppers Drug Mart', /shoppers drug/i, 'pharmacy', '#e31937', '#fff', '#ffffff', { sym: 'shoppersMark', show: 'SHOPPERS', sub: 'DRUG MART', font: 'sans', wt: 800, menu: 'pharm', hours: [8, 24], signType: 'channel' });
shop('rexall', 'Rexall', /rexall/i, 'pharmacy', '#f4f1ea', '#00539b', '#f58220', { sym: 'cross', font: 'round', menu: 'pharm', signType: 'lightbox' });
shop('seven', '7-Eleven', /7[- ]eleven/i, 'fuelshop', '#f4f1ea', '#007a33', '#f58220', { sym: 'seven', show: '7-ELEVEn', menu: 'fuel', hours: [0, 24], stripes: ['#f58220', '#007a33', '#e4002b'], pylon: true, signType: 'lightbox' });

big('homedepot', 'Home Depot', /home depot/i, 'bigbox', '#f96302', '#fff', '#ffffff', { sym: 'depot', show: 'THE HOME DEPOT', font: 'cond', menu: 'hardware', hours: [7, 21], trolley: '#f96302', cage: true, signType: 'channel' });
big('rona', 'RONA', /\brona\b/i, 'bigbox', '#0a3f8f', '#fff', '#d2232a', { sym: 'dot', after: true, show: 'RONA', it: 1, menu: 'hardware', hours: [7, 21], trolley: '#0a3f8f', cage: true, signType: 'channel' });
big('lowes', "Lowe's", /lowe'?s/i, 'bigbox', '#004990', '#fff', '#ffffff', { sym: 'house', show: "Lowe's", menu: 'hardware', hours: [7, 21], trolley: '#004990', cage: true, signType: 'channel' });
big('cantire', 'Canadian Tire', /canadian tire/i, 'bigbox', '#f4f1ea', '#d71920', '#1b7a3d', { sym: 'maple', show: 'CANADIAN TIRE', font: 'cond', menu: 'hardware', hours: [8, 21], trolley: '#c4262e', cage: true, uni: ['#d71920', '#111111'], signType: 'channel' });
big('bestbuy', 'Best Buy', /best buy/i, 'electronics', '#0046be', '#fff', '#ffe000', { sym: 'tag', show: 'BEST BUY', solo: true, menu: 'elec', hours: [10, 21], uni: ['#0046be', '#ffe000'], signType: 'channel' });
big('staples', 'Staples', /staples/i, 'electronics', '#cc0000', '#fff', '#ffffff', { sym: 'staple', show: 'STAPLES', font: 'cond', menu: 'office', signType: 'channel' });
big('ikea', 'IKEA pick-up', /\bikea\b/i, 'furniture', '#0058a3', '#ffdb00', '#ffdb00', { show: 'IKEA', menu: 'home', signType: 'channel' });
big('winners', 'Winners', /winners/i, 'clothing', '#111111', '#fff', '#c8102e', { show: 'WINNERS', font: 'sans', wt: 800, menu: 'clothes', signType: 'channel' });
big('marshalls', 'Marshalls', /marshalls/i, 'clothing', '#00539b', '#fff', '#ffffff', { font: 'serif', wt: 700, show: 'Marshalls', menu: 'clothes', signType: 'channel' });
big('homesense', 'HomeSense', /home ?sense/i, 'furniture', '#5c2d91', '#fff', '#ffffff', { font: 'sans', wt: 600, menu: 'home', signType: 'channel' });
big('sportchek', 'Sport Chek', /sport ?chek/i, 'clothing', '#111111', '#fff', '#e31937', { sym: 'flag', show: 'SPORTCHEK', it: 1, menu: 'sport', signType: 'channel' });
big('marks', "Mark's", /^mark'?s\b/i, 'clothing', '#f4f1ea', '#004b87', '#d71920', { show: "Mark's", menu: 'clothes', signType: 'channel' });
big('princess', 'Princess Auto', /princess auto/i, 'bigbox', '#0b2f6b', '#fff', '#d71920', { show: 'PRINCESS AUTO', font: 'cond', menu: 'hardware', signType: 'channel' });
big('peavey', 'Peavey Mart', /peavey/i, 'bigbox', '#c8102e', '#fff', '#ffd200', { show: 'Peavey Mart', menu: 'hardware', signType: 'lightbox' });
big('petsmart', 'PetSmart', /pet ?smart/i, 'supermarket', '#f4f1ea', '#0067b1', '#e31937', { font: 'round', show: 'PetSmart', menu: 'pet', signType: 'channel' });
big('michaels', 'Michaels', /michaels/i, 'clothing', '#f4f1ea', '#cf142b', '#111111', { font: 'serif', wt: 700, menu: 'gift', signType: 'channel' });
big('leons', "Leon's", /leon'?s\b/i, 'furniture', '#00205b', '#fff', '#c8102e', { font: 'serif', wt: 700, it: 1, menu: 'furn', signType: 'channel' });
big('brick', 'The Brick', /the brick/i, 'furniture', '#111111', '#fff', '#e31937', { show: 'THE BRICK', menu: 'furn', signType: 'channel' });
big('valuevillage', 'Value Village', /value village/i, 'clothing', '#f4f1ea', '#c8102e', '#00843d', { show: 'VALUE VILLAGE', font: 'round', menu: 'clothes', signType: 'lightbox' });

const pump = (...a) => { a[7] = { pylon: true, menu: 'fuel', hours: [0, 24], cage: true, prices: ['154.9', '169.9', '179.9'], signType: 'lightbox', ...a[7] }; B(...a); };
pump('petrocan', 'Petro-Canada', /petro[- ]?canada/i, 'fuelshop', '#f4f1ea', '#d71920', '#d71920', { sym: 'petroLeaf', show: 'PETRO-CANADA', it: 1 });
pump('esso', 'Esso', /^esso\b|^mobil\b/i, 'fuelshop', '#f4f1ea', '#0033a0', '#e4002b', { show: 'Esso', font: 'round', it: 1, ring: '#e4002b' });
pump('shell', 'Shell', /^shell\b/i, 'fuelshop', '#fbce07', '#dd1d21', '#dd1d21', { sym: 'shell' });
pump('husky', 'Husky', /^husky\b/i, 'fuelshop', '#c8102e', '#fff', '#111111', { show: 'HUSKY', font: 'cond' });
pump('fasgas', 'Fas Gas', /fas gas/i, 'fuelshop', '#ffd200', '#c8102e', '#111111', { show: 'FAS GAS' });

shop('hm', 'H&M', /\bh ?& ?m\b/i, 'clothing', '#f4f1ea', '#cc071e', '#cc071e', { font: 'script', wt: 700, menu: 'clothes', signType: 'channel' });
shop('bootlegger', 'Bootlegger', /bootlegger/i, 'clothing', '#1c1c1c', '#fff', '#c9a24a', { show: 'BOOTLEGGER', font: 'cond', menu: 'clothes', signType: 'wood_gilt' });
shop('ardene', 'Ardene', /ardene/i, 'clothing', '#111111', '#fff', '#ff5fa2', { show: 'ardene', font: 'round', menu: 'clothes', signType: 'channel' });
shop('oldnavy', 'Old Navy', /old navy/i, 'clothing', '#003764', '#fff', '#ffffff', { show: 'OLD NAVY', font: 'sans', wt: 800, menu: 'clothes', signType: 'channel' });
shop('reitmans', 'Reitmans', /reitmans/i, 'clothing', '#f4f1ea', '#1a1a1a', '#b5121b', { show: 'REITMANS', font: 'serif', wt: 400, menu: 'clothes', signType: 'channel' });
shop('lululemon', 'Lululemon', /lululemon/i, 'clothing', '#f4f1ea', '#d31334', '#d31334', { sym: 'ring', show: 'lululemon', font: 'sans', wt: 600, menu: 'sport', signType: 'channel' });
shop('dynamite', 'Dynamite', /dynamite/i, 'clothing', '#f4f1ea', '#111111', '#111111', { show: 'DYNAMITE', font: 'sans', wt: 300, menu: 'clothes', signType: 'channel' });
shop('rwco', 'RW&CO.', /rw ?& ?co/i, 'clothing', '#111111', '#fff', '#ffffff', { font: 'sans', wt: 700, menu: 'clothes', signType: 'channel' });
shop('west49', 'West 49', /west 49/i, 'clothing', '#111111', '#fff', '#e31937', { show: 'WEST 49', font: 'cond', menu: 'sport', signType: 'channel' });
shop('jd', 'JD Sports', /jd sports/i, 'clothing', '#111111', '#fff', '#ffd200', { show: 'JD SPORTS', it: 1, menu: 'sport', signType: 'channel' });
shop('hottopic', 'Hot Topic', /hot topic/i, 'clothing', '#111111', '#fff', '#d2232a', { show: 'HOT TOPIC', font: 'cond', menu: 'clothes', signType: 'channel' });
shop('childrens', "The Children's Place", /children's place/i, 'clothing', '#f4f1ea', '#e4002b', '#0067b1', { font: 'round', menu: 'clothes', signType: 'channel' });
shop('miniso', 'Miniso', /miniso/i, 'boutique', '#d4111e', '#fff', '#ffffff', { show: 'MINISO', font: 'round', menu: 'gift', signType: 'lightbox' });
shop('bathbody', 'Bath & Body Works', /bath ?& ?body/i, 'boutique', '#f4f1ea', '#00295b', '#00295b', { font: 'serif', wt: 400, menu: 'gift', signType: 'wood_gilt' });
shop('riderstore', 'Rider Store', /rider store/i, 'clothing', '#006341', '#fff', '#ffffff', { show: 'RIDER STORE', font: 'cond', menu: 'sport', signType: 'channel' });
shop('runningroom', 'Running Room', /running room/i, 'clothing', '#f4f1ea', '#0b3d91', '#d2232a', { sym: 'flag', menu: 'sport', signType: 'lightbox' });

shop('sasktel', 'SaskTel', /sasktel/i, 'electronics', '#ffffff', '#29567f', '#29567f', { logo: saskTel, uni: ['#17324d', '#29567f'], show: 'SaskTel', font: 'round', menu: 'elec', hours: [9, 19], signType: 'channel' });
shop('telus', 'Telus', /telus/i, 'electronics', '#f4f1ea', '#4b286d', '#66cc00', { sym: 'leaf', show: 'TELUS', font: 'sans', wt: 800, menu: 'elec', hours: [9, 19], signType: 'channel' });
shop('rogers', 'Rogers', /^rogers/i, 'electronics', '#da291c', '#fff', '#ffffff', { sym: 'ring', show: 'ROGERS', font: 'sans', wt: 800, menu: 'elec', hours: [9, 19], signType: 'channel' });
shop('bell', 'Bell', /^bell$/i, 'electronics', '#00549a', '#fff', '#ffffff', { font: 'sans', wt: 800, menu: 'elec', hours: [9, 19], signType: 'channel' });
shop('wirelessage', 'The Wireless Age', /wireless age/i, 'electronics', '#111111', '#fff', '#f58220', { font: 'sans', wt: 700, menu: 'elec', signType: 'lightbox' });

const bank = (id, name, re, bg, fg, acc, o) => shop(id, name, re, 'bank', bg, fg, acc, { drive: true, hours: [8, 20], font: 'sans', wt: 800, signType: 'channel', ...o });
bank('rbc', 'RBC', /^rbc\b/i, '#005daa', '#fff', '#fedf01', { sym: 'rbcShield', show: 'RBC', sub: 'ROYAL BANK', subColor: '#fedf01' });
bank('td', 'TD', /^td$/i, '#008a00', '#fff', '#ffffff', { sym: 'tdBox', show: 'TD BANK' });
bank('scotia', 'ScotiaBank', /scotia ?bank/i, '#ec111a', '#fff', '#ffffff', { sym: 'scotiaS', show: 'Scotiabank' });
bank('bmo', 'BMO', /^bmo$/i, '#0079c1', '#fff', '#d9272e', { sym: 'dot', show: 'BMO' });
bank('cibc', 'CIBC', /^cibc$/i, '#8b1d41', '#fff', '#f5b335', { sym: 'flag', after: true, show: 'CIBC' });
bank('conexus', 'Conexus Credit Union', /conexus credit/i, '#00a3ad', '#fff', '#ffffff', { sym: 'ring', show: 'conexus', font: 'round' });
bank('affinity', 'Affinity Credit Union', /affinity credit/i, '#00558c', '#fff', '#8dc63f', { sym: 'leaf', show: 'Affinity' });
bank('cwb', 'Canadian Western Bank', /canadian western bank/i, '#5b2a86', '#fff', '#f3b61f', { show: 'CWB' });
bank('tangerine', 'Tangerine', /^tangerine$/i, '#f28500', '#fff', '#ffffff', { sym: 'dot', show: 'Tangerine', font: 'round' });
export const BRANDS = R;

// ----- independents: each gets a rich deterministic palette, typography pairing, icon and layout style
const KINDS = [
  [/pharm|drug|medicine|medical shoppe|remedy/i, 'pharmacy', 'pharm'], [/pizza|papizza/i, 'pizza', 'pizza'],
  [/mattress|furniture|carpet|cabinet|lighting|haus\b|eq3/i, 'furniture', 'furn'],
  [/coffee|caf[eé]|cafe|donut|\btea\b|bakery|sweet|cake|chocolat|dessart|juice|paan|cuppa|bean|press'd/i, 'coffee', 'cafe'],
  [/india|dosa|rasoi|dawat|tandoor|pakistan|curry|bazaar|chai|gujarat|patel|sharma/i, 'restaurant', 'indian'], [/donair|wrap|pita|shawarma|kebab/i, 'fastfood', 'wrap'], [/\bsubs\b/i, 'fastfood', 'subs'],
  [/ramen|sushi|japan|china|chinese|korea|kimchi|viet|thai|wok|pho|dragon|bulalo|saigon|peking|filipin|asian|miso|izakaya|teppan/i, 'restaurant', 'asian'],
  [/burger|chicken|pretzel|poutine/i, 'fastfood', 'burger'], [/bbq|grill|steak|restaurant|bistro|kitchen|pub|tavern|brew|lounge|bar\b|diner|breakfast/i, 'restaurant', 'diner'],
  [/computer|\bPC\b|wireless|audio|photo|vacuum/i, 'electronics', 'elec'],
  [/cloth|boutique|bridal|thrift|footwear|shoe|dress|fashion|tailor|jeans|wear\b|hockey|sport|jewel|goldsmith|threads?\b/i, 'clothing', 'clothes'],
  [/plumbing|automotive|supply|hardware|metals|glass|paint|depot|performance|garage|auto/i, 'bigbox', 'hardware'],
  [/fitness|\bgym\b|yoga|crossfit|pilates|wellness|athletic|training/i, 'boutique', 'gift'],
  [/insurance|financial|account|tax\b|law\b|legal|wealth|mortgage|invest|consulting|broker/i, 'bank', 'office'],
  [/dental|dentist|clinic|medical|chiro|physio|optom|optical|vision|health|hearing/i, 'pharmacy', 'pharm'],
  [/realty|real estate|property|homes\b|apartments|terrace|court|plaza|manor|suite/i, 'boutique', 'office'],
  [/barber|salon|hair|beauty|nail|spa\b|lash|brow|tattoo|cabello/i, 'boutique', 'gift'],
  [/market|mart\b|grocer|foods|meats|fish|halal|bazaar|confection|convenience|c-store|korner|liquor|food\b|\bstore\b/i, 'fuelshop', 'mini'],
];
const WALLS = [
  ['#6e1f1c', '#fff4df', '#e8b44c'], // heritage oxblood + cream + antique gold
  ['#0f3d28', '#f9f3e2', '#e8b94d'], // British racing green + ivory + brass
  ['#132a47', '#f5f1e6', '#d9a441'], // midnight navy + parchment + gold
  ['#1c1f24', '#f7f3e9', '#d4823a'], // matte charcoal + warm white + copper
  ['#f4edde', '#7a1c1c', '#1f5e3b'], // cream enamel + burgundy + forest
  ['#4e2a17', '#ffeed4', '#e09b3d'], // walnut espresso + warm cream + amber
  ['#0b4d4d', '#f7f5ed', '#f2b13a'], // peacock teal + cream + marigold
  ['#3d1d45', '#f9eefc', '#f0b429'], // royal plum + blush + gold
  ['#1d323e', '#fff2dc', '#cf5c36'], // slate blue + cream + terracotta
  ['#2a3326', '#f2e8cf', '#c96f32'], // deep olive + linen + rust
];
const LOCAL_STYLES = ['heritage_gilt', 'truck_art', 'bistro_badge', 'modern_split', 'wood_gilt'];
const num = s => { let h = 0; for (const c of s) h = h * 31 + c.charCodeAt(0) >>> 0; return h; };
const cache = new Map();

export function brandFor(name, t = 1) {
  const key = name + '|' + t; if (cache.has(key)) return cache.get(key);
  let b = R.find(b => b.re.test(name)) || null;
  if (!b) {
    const k = KINDS.find(k => k[0].test(name));
    const theme = k?.[1] || (t === 2 ? 'restaurant' : t === 3 ? 'bank' : t === 4 ? 'pharmacy' : 'boutique');
    const menu = k?.[2] || (t === 2 ? 'diner' : t === 4 ? 'pharm' : 'gift');
    const h = num(name);
    const [bg, fg, acc] = WALLS[h % WALLS.length];
    const isDesi = /india|dosa|rasoi|dawat|tandoor|paan|bazaar|chai|kirti|khajano|curry|saree|sweet|masala|gujarat/i.test(name);
    const style = isDesi ? 'truck_art' : LOCAL_STYLES[(h >> 3) % LOCAL_STYLES.length];
    const isFit = /fitness|\bgym\b|yoga|crossfit|pilates|athletic/i.test(name), isIns = /insurance|financial|account|tax\b|law\b|legal|wealth|mortgage|invest|broker/i.test(name), isClin = /dental|dentist|clinic|medical|chiro|physio|optom|optical|vision/i.test(name), isReal = /realty|real estate|property|terrace|court|apartments/i.test(name), isSalon = /barber|salon|hair|beauty|nail|spa\b|cabello/i.test(name);
    const sym = isFit ? 'dumbbell' : isIns ? 'shield' : isClin ? 'medical' : isReal ? 'keyHome' : isSalon ? 'scissors' : theme === 'coffee' ? 'cup' : theme === 'pizza' ? 'slice' : theme === 'pharmacy' ? 'cross' : theme === 'bigbox' ? 'wrench' : isDesi ? 'lotus' : 'starMark';
    const font = style === 'heritage_gilt' || style === 'wood_gilt' ? 'serif' : style === 'truck_art' ? 'round' : ['heavy', 'round', 'serif', 'sans', 'cond'][(h >> 5) % 5];
    const signType = style === 'heritage_gilt' || style === 'wood_gilt' ? 'wood_gilt' : style === 'truck_art' ? 'lightbox' : (h & 1) ? 'channel' : 'lightbox';
    const sub = isFit ? 'FITNESS & TRAINING' : isIns ? 'INSURANCE & ADVISORY' : isClin ? 'HEALTH & CARE' : isReal ? 'REGINA · PROPERTIES' : isSalon ? 'HAIR & GROOMING' : isDesi ? 'REGINA · EST. LOCAL' : theme === 'coffee' ? 'COFFEE & PASTRY' : theme === 'pizza' ? 'FRESH DOUGH · DAILY' : theme === 'restaurant' ? 'KITCHEN & DINING' : theme === 'pharmacy' ? 'PHARMACY & HEALTH' : theme === 'bigbox' ? 'SALES & SERVICE' : 'LOCAL REGINA';
    b = { id: 'x' + h.toString(36), name, show: name, theme, menu, bg, fg, acc, chain: 0, font, wt: 700, sym, style, sub, signType, hours: theme === 'restaurant' ? [11, 23] : theme === 'coffee' ? [6, 21] : theme === 'fuelshop' ? [7, 23] : [9, 20], uni: [bg, acc], pylon: false };
  }
  cache.set(key, b); return b;
}

export function signTypeFor(b) {
  if (b.signType) return b.signType;
  if (b.chain && (b.big || b.theme === 'bank' || b.theme === 'pharmacy')) return 'channel';
  if (/restaurant|coffee|boutique/.test(b.theme) && !b.chain) return 'wood_gilt';
  return 'lightbox';
}

// Local shop ornament & layout frame drawn behind lettering
function drawLocalOrnament(g, w, h, b) {
  const st = b.style;
  if (!st || b.chain) return;
  g.save();
  if (st === 'heritage_gilt' || st === 'wood_gilt') {
    g.strokeStyle = b.acc; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40);
    for (const [cx, cy] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) {
      poly(g, b.acc, cx, cy - 10, cx + 10, cy, cx, cy + 10, cx - 10, cy);
    }
  } else if (st === 'truck_art') {
    // Ornate full double frame with corner medallions
    g.strokeStyle = b.acc; g.lineWidth = 6; g.beginPath(); g.roundRect(10, 10, w - 20, h - 20, 18); g.stroke();
    g.strokeStyle = b.fg; g.globalAlpha = .55; g.lineWidth = 2; g.beginPath(); g.roundRect(20, 20, w - 40, h - 40, 12); g.stroke(); g.globalAlpha = 1;
    for (const [cx, cy] of [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]]) { disc(g, cx, cy, 8, b.acc); disc(g, cx, cy, 4, b.bg); }
  } else if (st === 'modern_split') {
    g.strokeStyle = b.acc; g.lineWidth = 5; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 12); g.stroke();
  } else if (st === 'bistro_badge') {
    g.strokeStyle = b.acc; g.globalAlpha = 0.55; g.lineWidth = 4;
    g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 28); g.stroke();
  }
  g.restore();
}

// the sign's lettering and symbol on a see-through background (or with subtle ornamental framing for local shops)
export function drawSign(g, w, h, b) {
  if (b.logo) return b.logo(g, w / 2, h / 2, Math.min(w * .82, h * 4.4));
  g.save();
  drawLocalOrnament(g, w, h, b);
  const pad = 18, name = b.show, sym = b.sym && SYM[b.sym], r = h * (b.solo ? .45 : .36), symW = sym ? r * 2.15 : 0, mid = h / 2;
  if (b.arrows) {
    // True Subway split-colour lockup with vector chevron arrows
    const sz = h * .58;
    g.font = `italic 900 ${sz}px ${F.heavy}`;
    const W = Math.min(w - h * 1.1, g.measureText('SUBWAY').width);
    const leftX = w / 2 - W / 2, rightX = w / 2 + W / 2;
    word(g, 'SUB', leftX + W * .25, mid, sz, '#ffc600', { it: 1, max: W * .48 });
    word(g, 'WAY', leftX + W * .75, mid, sz, '#ffffff', { it: 1, max: W * .48 });
    // Left yellow chevron pointing left
    poly(g, '#ffc600', leftX - 58, mid, leftX - 10, mid - 38, leftX - 10, mid - 14, leftX - 30, mid, leftX - 10, mid + 14, leftX - 10, mid + 38);
    // Right white chevron pointing right
    poly(g, '#ffffff', rightX + 58, mid, rightX + 10, mid - 38, rightX + 10, mid - 14, rightX + 30, mid, rightX + 10, mid + 14, rightX + 10, mid + 38);
    g.restore(); return;
  }
  if (b.solo) {
    if (b.id === 'mcd') {
      sym(g, w * .19, mid, r, b);
      word(g, name, w * .6, mid, h * .42, b.fg, { font: 'round', max: w * .56 });
    } else sym(g, w / 2, mid, r, b);
    g.restore(); return;
  }
  const opt = { font: b.font, wt: b.wt, it: b.it, max: w - symW - pad * 4 };
  const size = h * (b.font === 'script' ? .66 : .48);
  const ty = b.sub ? h * .44 : b.roof ? h * .66 : mid;
  if (b.roof) {
    sym(g, w / 2, h * .3, h * .34, b);
    word(g, name, w / 2, h * .72, h * .44, b.fg, opt);
    g.restore(); return;
  }
  g.font = `${b.it ? 'italic ' : ''}${b.wt} ${size}px ${F[b.font]}`;
  const tw = Math.min(opt.max, g.measureText(name).width);
  const total = tw + symW + (sym ? pad : 0);
  let x = (w - total) / 2;
  if (sym && !b.after) { sym(g, x + r, mid, r, b); x += symW + pad; }
  if (b.ring) {
    g.strokeStyle = b.ring; g.lineWidth = 14;
    g.beginPath(); g.ellipse(x + tw / 2, mid, tw / 2 + 54, h * .4, 0, 0, 7); g.stroke();
  }
  word(g, name, x + tw / 2, ty, b.sub ? h * .42 : size, b.fg, opt);
  if (b.sub) {
    const sy = b.id === 'superstore' || b.id === 'shoppers' ? h * .76 : h * .77;
    word(g, b.sub, x + tw / 2, sy, h * .16, b.subColor || b.acc || b.fg, { font: 'sans', wt: 700, track: 5, max: tw * 1.05 });
  }
  if (sym && b.after) sym(g, x + tw + pad + r, mid, r, b);
  g.restore();
}

// Full sign cabinet face with enamel gradient, anodized bezel, corner fasteners & soft lit-edge sheen
export function drawCabinet(g, w, h, b, subText) {
  g.save();
  // Anodized aluminum outer cabinet housing
  g.fillStyle = '#1b1f25';
  g.fillRect(0, 0, w, h);
  const pad = Math.max(4, Math.round(h * 0.055));
  const ix = pad, iy = pad, iw = w - pad * 2, ih = h - pad * 2;
  // Base fascia with vertical enamel gradient so it never reads as flat colour
  const gr = g.createLinearGradient(0, iy, 0, iy + ih);
  gr.addColorStop(0, b.bg);
  gr.addColorStop(0.55, b.bg);
  gr.addColorStop(1, b.bg);
  g.fillStyle = gr;
  g.beginPath(); g.roundRect(ix, iy, iw, ih, Math.max(3, h * 0.04)); g.fill();
  // Subtle top highlight & bottom shade for curved acrylic/metal depth
  const sheen = g.createLinearGradient(0, iy, 0, iy + ih);
  sheen.addColorStop(0, 'rgba(255,255,255,0.16)');
  sheen.addColorStop(0.32, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(0.72, 'rgba(0,0,0,0.04)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.22)');
  g.fillStyle = sheen;
  g.beginPath(); g.roundRect(ix, iy, iw, ih, Math.max(3, h * 0.04)); g.fill();
  // Inner lit bezel rim
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = Math.max(1.5, h * 0.014);
  g.beginPath(); g.roundRect(ix + 1, iy + 1, iw - 2, ih - 2, Math.max(2, h * 0.035)); g.stroke();
  // Draw brand artwork inside cabinet padding
  g.save();
  g.beginPath(); g.roundRect(ix, iy, iw, ih, Math.max(3, h * 0.04)); g.clip();
  g.translate(ix, iy);
  const drawB = subText ? { ...b, sub: subText } : b;
  drawSign(g, iw, ih, drawB);
  g.restore();
  // Corner mounting rivets
  const rr = Math.max(1.6, h * 0.018);
  g.fillStyle = 'rgba(220,226,235,0.45)';
  for (const [rx, ry] of [[ix + rr * 3, iy + rr * 3], [ix + iw - rr * 3, iy + rr * 3], [ix + rr * 3, iy + ih - rr * 3], [ix + iw - rr * 3, iy + ih - rr * 3]]) {
    g.beginPath(); g.arc(rx, ry, rr, 0, 7); g.fill();
  }
  g.restore();
}

// staff and the drive-thru speaker say these
export const PROMOS = [X('આજની ઑફર: એક પર બીજું અડધા ભાવે!', 'Today: second one half price!'), X('અહીં ગુજરાતી પણ બોલાય છે 🙏', 'Gujarati spoken here 🙏'), X('માઇનસ ત્રીસ? અંદર આવો, ગરમાવો!', 'Minus thirty? Come in and warm up!'), X('નોકરી જોઈએ છે? અંદર પૂછો', 'Now hiring, ask inside'), X('ગરમ ચા જેવી ગરમ ડીલ!', 'Deals as hot as chai!'), X('બરફ ખંખેરીને આવજો!', 'Stamp the snow off first!')];
export const hoursText = h => h[1] - h[0] >= 24 ? X('૨૪ કલાક ખુલ્લું', 'OPEN 24 HOURS') : X(`રોજ ${h[0]}:00 થી ${h[1]}:00`, `DAILY ${h[0]}:00 – ${h[1]}:00`);
export const isOpen = (h, t) => t >= h[0] && t < h[1];
// the themes inside.js must be able to build
export const THEMES = ['fastfood', 'coffee', 'pizza', 'restaurant', 'supermarket', 'bigbox', 'electronics', 'pharmacy', 'clothing', 'fuelshop', 'furniture', 'boutique'];
