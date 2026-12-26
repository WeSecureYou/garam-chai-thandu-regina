// Pure life-sim, job, housing, roommate, phone, banking, and world-flavour data for Garam Chai, Thandu Regina.
// Zero imports. Every visible string is { gu, en } in warm Vadodara/Charotari Gujarati and crisp English.

export const JOBS = [
  {
    id: 'tim_hortons',
    employer: 'Tim Hortons',
    title: { gu: 'કાઉન્ટર અને કોફી ટિલ', en: 'Counter & Coffee Till' },
    kind: 'till',
    wage: 15.70,
    skill: 0,
    tie: 'Tim Hortons',
    blurb: {
      gu: 'સવારે ૬ વાગ્યાથી ડબલ-ડબલ અને ટિમબિટ્સની લાઈન સાચવવાની. ઠંડીમાં ગરમ કોફીની સુગંધ વચ્ચે મસ્ત શરૂઆત!',
      en: 'Handle the 6 AM Double-Double and Timbits rush. A warm, busy first gig right out of the Regina freeze.'
    },
    questions: [
      {
        q: { gu: 'સવારના રશમાં બે ગ્રાહકોનો ઓર્ડર ભેગો થઈ જાય તો શું કરશો?', en: 'During the morning rush, two orders get mixed up. What do you do?' },
        a: [
          { t: { gu: 'સોરી કહીને તરત સાચો ઓર્ડર ફરી બનાવી આપીશ અને લાઈન આગળ ચલાવીશ.', en: 'Apologize politely, remake the right order right away, and keep the line moving.' }, s: 2 },
          { t: { gu: 'ગ્રાહકને કહીશ કે આ નવો સરપ્રાઈઝ ફ્લેવર છે, ટ્રાય કરી જુઓ.', en: 'Tell the customer it is a surprise flavour and ask them to try it.' }, s: 0 },
          { t: { gu: 'પહેલા બિલની રસીદ ચેક કરીશ, પછી જે વધારાનું હોય એ બાજુમાં મૂકી દઈશ.', en: 'Check the receipt first, then set the extra cup aside quietly.' }, s: 1 }
        ]
      },
      {
        q: { gu: 'સવારે ૬ વાગ્યે -૩૫ ડીગ્રીમાં શિફ્ટ પર ટાઈમસર કેવી રીતે પહોંચશો?', en: 'How will you make it on time for a 6 AM shift in -35°C weather?' },
        a: [
          { t: { gu: 'રાત્રે જ કપડાં તૈયાર રાખીશ અને ૨૦ મિનિટ વહેલો નીકળીશ જેથી બસ કે ચાલવામાં મોડું ન થાય.', en: 'Prep my gear the night before and leave 20 minutes early for winter transit.' }, s: 2 },
          { t: { gu: 'જો સવારે ઠંડી વધારે લાગે તો ૫ મિનિટ પહેલાં મેસેજ કરી દઈશ.', en: 'Text five minutes before if the morning feels too cold.' }, s: 1 },
          { t: { gu: 'બસ ચાલુ થાય એની રાહ જોઈશ, ઠંડીમાં બોસ સમજી જાય ને!', en: 'Wait until the bus warms up; the manager will understand in winter.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'રજિસ્ટર પર કેશ ગણતી વખતે ૫ ડોલર ઓછા દેખાય તો?', en: 'Your till count comes up $5 short at the end of a shift. What now?' },
        a: [
          { t: { gu: 'કહીશ કે ઠંડીથી સિક્કા સંકોચાઈ ગયા હશે, કાલે વધી જશે.', en: 'Claim the coins probably shrank in the cold and will bounce back tomorrow.' }, s: 0 },
          { t: { gu: 'સીધું સુપરવાઈઝરને જણાવીશ અને રસીદો સાથે ફરી ગણતરી કરાવીશ.', en: 'Report it honestly to the supervisor and recount with the receipts.' }, s: 2 },
          { t: { gu: 'મારા ખિસ્સામાંથી ૫ ડોલર મૂકી દઈશ અને કોઈને કહીશ જ નહીં.', en: 'Slip $5 from my own pocket and say nothing about it.' }, s: 1 }
        ]
      },
      {
        q: { gu: 'એક ગ્રાહક પૂછે છે કે કયા ડોનટમાં બદામ કે નટ્સ નથી — શું જવાબ આપશો?', en: 'A customer asks which donuts are nut-free due to an allergy. How do you respond?' },
        a: [
          { t: { gu: 'એલર્જીની ચોક્કસ માહિતી માટે મેનેજર કે એલર્જન ગાઈડ ચેક કરીને કહીશ અને ક્રોસ-કોન્ટેક્ટની વાત જણાવીશ.', en: 'Check the official allergen guide with my manager and explain cross-contact honestly.' }, s: 2 },
          { t: { gu: 'મારા હિસાબે બધા સરખા જ લાગે છે, ખાઈ જુઓ વાંધો નહીં આવે.', en: 'They all look safe to me, go ahead and try one.' }, s: 0 },
          { t: { gu: 'બસ ચોકલેટ વગરનો આપી દઈશ એટલે સુરક્ષિત રહે.', en: 'Hand over a plain one without chocolate just to be safe.' }, s: 1 }
        ]
      },
      {
        q: { gu: 'કાઉન્ટર ખાલી હોય અને આગળ કોઈ ગ્રાહક ન હોય ત્યારે તમે શું કરશો?', en: 'When the counter is quiet with no customers in line, what should you do?' },
        a: [
          { t: { gu: 'ખુરશી ખેંચીને બાજુના ડોનટ કાઉન્ટર પાસે બેસી રહીશ.', en: 'Pull up a stool near the display case and rest my feet.' }, s: 1 },
          { t: { gu: 'કપ, નેપકિન અને કોફી સ્ટેશન સાફ કરી સ્ટોક ભરી દઈશ.', en: 'Restock cups and napkins, wipe the counter, and check coffee freshness.' }, s: 2 },
          { t: { gu: 'ફોન પર મમ્મીને વડોદરા વિડીયો કોલ કરી દઈશ.', en: 'Video-call Mom back in Vadodara until someone walks in.' }, s: 0 }
        ]
      }
    ]
  },
  {
    id: 'safeway',
    employer: 'Safeway',
    title: { gu: 'સ્ટોક અને શેલ્ફ ક્રૂ', en: 'Grocery Stock Clerk' },
    kind: 'stock',
    wage: 16.00,
    skill: 0,
    tie: 'Safeway',
    blurb: {
      gu: 'દૂધ, બ્રેડ, ફ્રોઝન આઈટમ અને શાકભાજી ગોઠવવાનું કામ. અંદર ગરમી પણ રહે છે અને કસરત પણ થઈ જાય!',
      en: 'Keep aisles stocked from dairy to frozen foods. Indoors, steady hours, and great daily steps.'
    },
    questions: [
      {
        q: { gu: 'શેલ્ફ ગોઠવતી વખતે એક્સપાયરી ડેટ નજીક હોય એવી વસ્તુઓ ક્યાં મૂકશો?', en: 'When stocking shelves, where do items with the earliest expiry date go?' },
        a: [
          { t: { gu: 'બધું પાછળ ઠેલી દઈશ જેથી નવા બોક્સ સરળતાથી દેખાય.', en: 'Push older boxes to the back so the newest packs show upfront.' }, s: 0 },
          { t: { gu: 'ગમે ત્યાં મૂકી દઈશ, ગ્રાહક જાતે જ જોઈ લેશે.', en: 'Place them wherever there is space; shoppers check dates anyway.' }, s: 1 },
          { t: { gu: 'આગળની લાઈનમાં (FIFO) મૂકીશ જેથી જૂનો સ્ટોક પહેલા વેચાય.', en: 'Rotate older dates to the front (FIFO) so nothing spoils on the shelf.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'એક ભારે બોક્સ ઉપાડતી વખતે કમર ન દુખે એ માટે કેવી રીતે ઉપાડશો?', en: 'How do you lift a heavy produce crate safely without hurting your back?' },
        a: [
          { t: { gu: 'ઘૂંટણ વાળી, પીઠ સીધી રાખી, બોક્સ શરીરની નજીક રાખીને ઉપાડીશ.', en: 'Bend at the knees, keep my back straight, and hold the load close.' }, s: 2 },
          { t: { gu: 'કમર ઝુકાવીને એક જ ઝાટકે ઉપાડી લઈશ, વડોદરામાં પણ એમ જ કરતા.', en: 'Bend from the waist and yank it up fast in one swing.' }, s: 0 },
          { t: { gu: 'બોક્સને પગથી ધક્કો મારીને ગલી સુધી સરકાવી દઈશ.', en: 'Slide it down the aisle with my boot to avoid lifting it.' }, s: 1 }
        ]
      },
      {
        q: { gu: 'ગલી નંબર ૪ માં ઓલિવ ઓઈલની બોટલ ફૂટી જાય તો પહેલું કામ શું?', en: 'A bottle of cooking oil shatters in Aisle 4. What is your first move?' },
        a: [
          { t: { gu: 'બ્રેકનો ટાઈમ છે એટલે પહેલા ચા પીને પછી આવીશ.', en: 'Finish my break first and deal with it afterwards.' }, s: 1 },
          { t: { gu: 'ઉપર કાર્ડબોર્ડ મૂકી દઈશ એટલે કોઈનો પગ ન દેખાય.', en: 'Toss a flattened cardboard box over it and walk off.' }, s: 0 },
          { t: { gu: 'જગ્યા સુરક્ષિત કરી ભીના ફ્લોરનું બોર્ડ મૂકીશ અને તરત સાફ કરાવીશ.', en: 'Guard the spill, put out a wet-floor sign, and clean it safely right away.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'કોઈ વડીલ ગ્રાહક ઉપરના શેલ્ફ પરથી મધની બોટલ માંગે તો?', en: 'An elderly shopper cannot reach a honey jar on the top shelf. What do you do?' },
        a: [
          { t: { gu: 'શેલ્ફ લેબલ વાંચીને કહીશ કે આ બોટલ બહુ મોંઘી છે.', en: 'Read the price tag out loud and warn them it is pricey.' }, s: 1 },
          { t: { gu: 'હાથથી ઈશારો કરી કહીશ કે થોડું કૂદીને લઈ લો.', en: 'Point upward and suggest using the shopping cart edge.' }, s: 0 },
          { t: { gu: 'કામ અટકાવીને પ્રેમથી બોટલ ઉતારી આપીશ અને બીજું કંઈ જોઈએ છે કે નહીં પૂછીશ.', en: 'Pause my cart, hand it down politely, and ask if they need anything else.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'ફ્રોઝન ટ્રક અનલોડ કરતી વખતે ઠંડો માલ કેટલી વાર બહાર રાખી શકાય?', en: 'When unloading a frozen delivery, how should you handle cold-chain items?' },
        a: [
          { t: { gu: 'બહાર જ રહેવા દઈશ, રેજાઈનામાં તો દુકાનની બહાર પણ ફ્રીઝર જેવું જ છે.', en: 'Leave them out—Regina is practically a freezer anyway.' }, s: 0 },
          { t: { gu: 'ઠંડા માલને પહેલા ફ્રીઝરમાં લઈ જઈશ જેથી તાપમાન બગડે નહીં.', en: 'Prioritize frozen and chilled pallets straight into cold storage first.' }, s: 2 },
          { t: { gu: 'પહેલા બિસ્કિટના બોક્સ ગોઠવીશ, પછી આઈસ્ક્રીમ જોઈશું.', en: 'Stock the dry biscuits first and get to the ice cream later.' }, s: 1 }
        ]
      }
    ]
  },
  {
    id: 'shoppers_drug_mart',
    employer: 'Shoppers Drug Mart',
    title: { gu: 'ફ્રન્ટ સ્ટોર કેશિયર', en: 'Front Store Cashier' },
    kind: 'till',
    wage: 16.50,
    skill: 1,
    tie: 'Shoppers Drug Mart',
    blurb: {
      gu: 'દવાખાનાની આગળના સ્ટોરમાં ટિલ, પોસ્ટ ઓફિસ પાર્સલ અને વિટામિનના શેલ્ફ. શિયાળામાં કફ સિરપની ડિમાન્ડ ફુલ!',
      en: 'Front-store till, winter cold remedies, and parcel pickup. Clean, warm, and steady shifts.'
    },
    questions: [
      {
        q: { gu: 'ગ્રાહક પોઈન્ટ્સ કાર્ડ સ્કેન કરવાનું ભૂલી જાય અને બિલ બની જાય તો?', en: 'A customer forgets to scan their loyalty card before paying. How do you help?' },
        a: [
          { t: { gu: 'મારું પોતાનું કાર્ડ સ્કેન કરીને પોઈન્ટ્સ મારા ખાતામાં લઈ લઈશ.', en: 'Scan my personal rewards card so the points do not go to waste.' }, s: 0 },
          { t: { gu: 'નિયમ મુજબ સુપરવાઈઝરની મદદથી એડજસ્ટમેન્ટ અથવા રસીદ પરની રીત સમજાવીશ.', en: 'Follow store policy for a post-purchase adjustment or point them to receipt support.' }, s: 2 },
          { t: { gu: 'કહીશ કે હવે કાંઈ ન થાય, આવતા જન્મે પોઈન્ટ્સ લેજો.', en: 'Say nothing can be done now—better luck next visit.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'કોઈ ઉતાવળમાં ઘૂસીને કફ સિરપની સલાહ પૂછે તો કેશિયર તરીકે શું કરશો?', en: 'Someone rushes in asking which cough syrup works best with their medication. What do you do?' },
        a: [
          { t: { gu: 'અંદાજે સૌથી મોંઘી બોટલ પકડાવી દઈશ.', en: 'Hand them the most expensive bottle on the shelf.' }, s: 1 },
          { t: { gu: 'મારી મમ્મીનો આદુ-મરીનો ઉકાળો પીવાની સલાહ આપી દઈશ.', en: 'Write down my mom’s ginger-pepper kadha recipe instead.' }, s: 0 },
          { t: { gu: 'દવાની સલાહ માટે વિનમ્રતાથી ફાર્મસી કાઉન્ટર પર ફાર્માસિસ્ટ પાસે મોકલીશ.', en: 'Politely direct them to the pharmacist at the dispensary counter for medical advice.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'ગ્રાહક લોટરી ટિકિટ કે ઉંમર-મર્યાદાવાળી વસ્તુ લેવા આવે તો ID ક્યારે જોશો?', en: 'When do you ask for photo ID on age-restricted items or parcel pickups?' },
        a: [
          { t: { gu: 'જો વ્યક્તિ નાની લાગતી હોય કે સ્ટોરના નિયમ મુજબ ID જરૂરી હોય ત્યારે દરેક વખતે.', en: 'Every time required by store policy or whenever someone appears underage.' }, s: 2 },
          { t: { gu: 'માત્ર સોમવાર અને શુક્રવારે જ પૂછીશ.', en: 'Only on Mondays and Fridays when managers are watching.' }, s: 0 },
          { t: { gu: 'જો ગ્રાહક હસીને વાત કરે તો ID વગર જ આપી દઈશ.', en: 'Skip the ID check if they seem friendly and in a hurry.' }, s: 1 }
        ]
      },
      {
        q: { gu: 'ગ્રાહક એક સાથે મોટી રકમના ગિફ્ટ કાર્ડ ગભરાઈને ખરીદતો દેખાય તો?', en: 'A nervous customer is trying to buy $800 in gift cards while on a phone call. What do you do?' },
        a: [
          { t: { gu: 'ફટાફટ બિલ કાપી દઈશ, સેલ્સ વધે એ જ સારું ને!', en: 'Ring it through fast—big sales look good on my shift.' }, s: 0 },
          { t: { gu: 'બીજા ગ્રાહકોને કહીશ કે જલ્દી લાઈન જુઓ.', en: 'Tell the rest of the line to step back and watch.' }, s: 1 },
          { t: { gu: 'ધીમેથી પૂછીશ કે કોઈ છેતરપિંડી કે ધમકીભર્યો કોલ તો નથી ને, અને સુપરવાઈઝરને બોલાવીશ.', en: 'Gently check if someone on the phone is pressuring them and involve my supervisor.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'પોસ્ટ ઓફિસ કાઉન્ટર પર પાર્સલ લેવા આવેલા ગ્રાહકનું નામ ID થી થોડું અલગ હોય તો?', en: 'At the parcel desk, a customer’s pickup slip name does not match their photo ID. What now?' },
        a: [
          { t: { gu: 'વડોદરાનો ભાઈ લાગતો હોય તો સહી વગર આપી દઈશ.', en: 'Hand it over anyway if they promise it is for their cousin.' }, s: 1 },
          { t: { gu: 'નિયમ પ્રમાણે સરનામું અને અધિકૃતતા ચેક કરીશ, ન મળે તો સુપરવાઈઝરની સલાહ લઈશ.', en: 'Verify address and authorization rules first, and check with a supervisor if unclear.' }, s: 2 },
          { t: { gu: 'બોક્સ ખોલીને અંદર શું છે એ જોઈ લઈશ.', en: 'Open the parcel right there to see if it looks like theirs.' }, s: 0 }
        ]
      }
    ]
  },
  {
    id: 'dollarama',
    employer: 'Dollarama',
    title: { gu: 'શેલ્ફ અને કેશ એસોસિએટ', en: 'Store & Stock Associate' },
    kind: 'stock',
    wage: 15.70,
    skill: 0,
    tie: 'Dollarama',
    blurb: {
      gu: 'હેન્ડ વોર્મર, ગ્લોવ્ઝ, મોજાં અને ઘરવખરીના ઢગલાબંધ બોક્સ. સસ્તામાં આખું રેજાઈના અહીંથી જ શિયાળો કાઢે છે!',
      en: 'Hand warmers, mittens, snacks, and endless boxes of household gear. Half of Regina gears up here.'
    },
    questions: [
      {
        q: { gu: 'સિઝનલ ગ્લોવ્ઝ અને ટોપીના બોક્સ આવે ત્યારે શેલ્ફ પર કેવી રીતે ગોઠવશો?', en: 'Boxes of winter gloves and toques just arrived. How should you display them?' },
        a: [
          { t: { gu: 'બધું એક મોટી ટોપલીમાં ઊંધું ઠાલવી દઈશ.', en: 'Dump the whole crate into one giant bin and let fate decide.' }, s: 0 },
          { t: { gu: 'સાઈઝ અને પ્રાઈસ ટેગ મુજબ વ્યવસ્થિત અને સાફ ગોઠવીશ જેથી ગ્રાહક સરળતાથી શોધી શકે.', en: 'Sort neatly by size and price tag so shoppers find pairs easily without tangles.' }, s: 2 },
          { t: { gu: 'જે મને ગમે એ ૨ જોડી મારી બેગમાં બાજુ પર મૂકી દઈશ.', en: 'Set my two favourite pairs aside near the staff door first.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ગ્રાહક તૂટેલું મગ લઈને રિફંડ માંગે અને રસીદ ન હોય તો?', en: 'A customer asks for a refund on a chipped mug without a receipt. How do you handle it?' },
        a: [
          { t: { gu: 'ગુસ્સે થઈને મગ ડસ્ટબિનમાં ફેંકી દઈશ.', en: 'Toss the mug in the bin and tell them to leave.' }, s: 0 },
          { t: { gu: 'કહીશ કે ઘરે જઈને ફેવિકોલથી ચોંટાડી દો.', en: 'Tell them to grab superglue from Aisle 2 and fix it at home.' }, s: 0 },
          { t: { gu: 'વિનમ્રતાથી સ્ટોરની ઓલ-સેલ્સ-ફાઈનલ/એક્સચેન્જ પોલિસી સમજાવીશ અને જરૂર પડે તો મેનેજરને બોલાવીશ.', en: 'Politely explain the store policy and offer to call the manager if they want a review.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'વિકેન્ડ પર લાઈન લાંબી હોય અને એક જ ટિલ ચાલુ હોય ત્યારે શું કરશો?', en: 'The checkout line gets long on Saturday while you are stocking shelves. What do you do?' },
        a: [
          { t: { gu: 'કાર્ટ સુરક્ષિત બાજુમાં મૂકી તરત બીજું રજિસ્ટર ખોલવા મદદ કરીશ.', en: 'Park my stock cart safely out of the aisle and hop onto the second till.' }, s: 2 },
          { t: { gu: 'લાઈનમાં ઊભેલા લોકોને ગીત સંભળાવીશ જેથી બોર ન થાય.', en: 'Sing Gujarati garba songs so people enjoy the wait.' }, s: 1 },
          { t: { gu: 'નજર નીચી કરીને ગોડાઉનમાં છુપાઈ જઈશ.', en: 'Duck into the back storage room until the line clears.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'બેટરી અને લાઈટર જેવી વસ્તુઓ સ્ટોક કરતી વખતે શું ધ્યાન રાખશો?', en: 'What matters when stocking items like batteries, cleaners, or lighters?' },
        a: [
          { t: { gu: 'ખાવા-પીવાની વસ્તુઓથી અલગ, સુરક્ષિત ઊંચાઈ પર અને લીક ન હોય એ ચેક કરીને મૂકીશ.', en: 'Keep cleaners away from food shelves and check for leaks or damaged packaging.' }, s: 2 },
          { t: { gu: 'ચોકલેટની બાજુમાં જ મૂકી દઈશ જેથી જગ્યા બચે.', en: 'Stack them right beside the chocolate bars to save shelf space.' }, s: 0 },
          { t: { gu: 'દરેક લાઈટર બે વાર સળગાવીને ટેસ્ટ કરીશ.', en: 'Click and test every single lighter before hanging it up.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'શેલ્ફ પર ભાવ ૩ ડોલર લખ્યો હોય અને સ્કેનરમાં ૪ ડોલર આવે તો?', en: 'A shelf tag reads $3.00, but the item scans at $4.00 at the till. What do you do?' },
        a: [
          { t: { gu: 'કહીશ કે મોંઘવારી બહુ છે ભાઈ, ૪ ડોલર તો આપવા જ પડશે.', en: 'Shrug and blame inflation—$4 is $4.' }, s: 0 },
          { t: { gu: 'ગ્રાહકને જાતે જ જઈને ટેગ ફાડી આવવા કહીશ.', en: 'Ask the customer to walk back and tear off the old tag.' }, s: 1 },
          { t: { gu: 'સ્ટોર નિયમ મુજબ પ્રાઈસ ચેક કરી સુપરવાઈઝર પાસે કરેક્શન કરાવીશ અને ટેગ અપડેટ કરીશ.', en: 'Verify the shelf tag, apply the store price policy with a supervisor, and fix the tag.' }, s: 2 }
        ]
      }
    ]
  },
  {
    id: 'rbc',
    employer: 'RBC',
    title: { gu: 'ક્લાયન્ટ એડવાઈઝર (ટેલર)', en: 'Client Advisor (Teller)' },
    kind: 'teller',
    wage: 22.50,
    skill: 2,
    tie: 'RBC',
    blurb: {
      gu: 'ટાય અને ગરમ બ્લેઝર પહેરીને બેંક કાઉન્ટર પર કેશ, ડ્રાફ્ટ અને એકાઉન્ટ સેવાઓ. મમ્મીને કહેવા લાયક રોફદાર નોકરી!',
      en: 'Sharp blazer, clean desk, and handling deposits, drafts, and client care. The kind of job Mom brags about.'
    },
    questions: [
      {
        q: { gu: 'કોઈ વ્યક્તિ બીજાના ખાતામાં કેટલા પૈસા છે એ ફોન પર પૂછે તો શું કહેશો?', en: 'Someone calls asking for the balance of their spouse’s solo account. What do you say?' },
        a: [
          { t: { gu: 'બેલેન્સ ન કહું પણ ખાલી એટલું કહીશ કે પાર્ટી થઈ શકે એમ છે.', en: 'Skip the number, just hint whether they can afford dinner.' }, s: 0 },
          { t: { gu: 'પ્રાઈવસી નિયમ મુજબ ખાતાધારકની ઓળખ અને મંજૂરી વગર કોઈ માહિતી ન આપી શકાય.', en: 'Politely decline—under privacy rules, no account info can be shared without verification.' }, s: 2 },
          { t: { gu: 'નામ સરખું લાગે તો ફટાફટ બેલેન્સ જણાવી દઈશ.', en: 'If the last name matches, give a quick ballpark figure.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'કોઈ વડીલ ગ્રાહક ઈ-ટ્રાન્સફર છેતરપિંડીથી ડરીને આવે તો પહેલું પગલું શું?', en: 'An older client arrives worried they clicked a fake e-Transfer link. What is step one?' },
        a: [
          { t: { gu: 'હસીને કહીશ કે હવે ફોન વાપરવાનું બંધ કરી દો.', en: 'Laugh gently and suggest giving up smartphones altogether.' }, s: 0 },
          { t: { gu: 'શાંતિથી સાંભળી તરત ફ્રોડ ટીમ / કાર્ડ લોક પ્રોસેસ શરૂ કરીશ અને પાસવર્ડ બદલવા મદદ કરીશ.', en: 'Listen calmly, start fraud/card-lock steps right away, and help secure their login.' }, s: 2 },
          { t: { gu: 'બ્રાન્ચ બંધ થાય પછી આવતીકાલે આવવા કહીશ.', en: 'Tell them to come back tomorrow afternoon when it is quieter.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ગ્રાહક મોટો ચેક જમા કરાવે અને તરત આખી રકમ કેશ માંગે તો?', en: 'A new client deposits a large personal cheque and wants full cash immediately. How do you explain?' },
        a: [
          { t: { gu: 'કહીશ કે આ ચેક અસલી છે એના સોગંદ ખાઓ તો આપું.', en: 'Ask them to swear it is real and then release half.' }, s: 1 },
          { t: { gu: 'ચેક પર વડોદરાની સહી જેવું લાગે તો તરત રોકડા આપી દઈશ.', en: 'Hand over the cash if the signature looks confident.' }, s: 0 },
          { t: { gu: 'નમ્રતાથી ફંડ્સ હોલ્ડ પોલિસી સમજાવીશ કે ચેક ક્લિયર થતાં થોડા બિઝનેસ દિવસ લાગે છે.', en: 'Explain cheque-hold rules clearly—funds take business days to clear.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'નવો સ્ટુડન્ટ ખાતું ખોલાવવા આવે તો કયા કાગળો ચેક કરશો?', en: 'An international student comes in to open a first bank account. What do you verify?' },
        a: [
          { t: { gu: 'માન્ય પાસપોર્ટ, સ્ટડી પરમિટ અને કેનેડાનું સરનામું જેવા મૂળ ઓળખપત્રો.', en: 'Valid original ID such as passport, study permit, and proof of local address.' }, s: 2 },
          { t: { gu: 'એક સેલ્ફી પાડીને ખાતું ખોલી આપીશ.', en: 'Snap a quick selfie with them and call it verified.' }, s: 0 },
          { t: { gu: 'ફક્ત ઈન્સ્ટાગ્રામ પ્રોફાઈલ અને યુનિવર્સિટી ટી-શર્ટ જોઈ લઉં.', en: 'Just check their Instagram profile and university hoodie.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'દિવસના અંતે તમારી કેશ ડ્રોઅરમાં ૨૦ ડોલર વધારે નીકળે તો?', en: 'At closing, your cash drawer is $20 over. What is the right action?' },
        a: [
          { t: { gu: 'ચા-નાસ્તા માટે સાઈડ પર મૂકી દઈશ.', en: 'Set the $20 aside for team chai and samosas.' }, s: 0 },
          { t: { gu: 'મેનેજરને જાણ કરી ઓવર-શોર્ટ લોગમાં નોંધીશ અને ટ્રાન્ઝેક્શન ચેક કરીશ.', en: 'Log the overage with the manager and review recent transactions to balance it.' }, s: 2 },
          { t: { gu: 'છેલ્લા ગ્રાહકને ફોન કરીને ઘરે બોલાવીશ.', en: 'Call the last customer to ask if they dropped a twenty.' }, s: 1 }
        ]
      }
    ]
  },
  {
    id: 'td',
    employer: 'TD',
    title: { gu: 'કસ્ટમર એક્સપિરિયન્સ એસોસિએટ', en: 'Customer Experience Associate' },
    kind: 'teller',
    wage: 22.00,
    skill: 2,
    tie: 'TD',
    blurb: {
      gu: 'સાંજ સુધી ખુલ્લી રહેતી બેંક બ્રાન્ચ, ગ્રાહકોને ATM, ફોરેક્સ અને બિલ પેમેન્ટમાં મદદ કરવાની.',
      en: 'Extended evening hours helping clients with everyday banking, currency exchange, and digital tools.'
    },
    questions: [
      {
        q: { gu: 'ગ્રાહકનું ડેબિટ કાર્ડ ATM મશીનમાં અટવાઈ જાય તો શું કરશો?', en: 'A client says the branch ATM swallowed their debit card. What do you do?' },
        a: [
          { t: { gu: 'કહીશ કે મશીનને બે ધક્કા મારી જુઓ, નીકળી જશે.', en: 'Suggest giving the ATM a solid bump on the side.' }, s: 0 },
          { t: { gu: 'કહીશ કે ઉનાળામાં બરફ પીગળે એટલે નીકળશે.', en: 'Tell them to wait until spring thaw.' }, s: 0 },
          { t: { gu: 'ઓળખ ચકાસી કાર્ડ તરત બ્લોક/કેન્સલ કરી નવું કાર્ડ ઈશ્યૂ કરવાની પ્રક્રિયા કરીશ.', en: 'Verify their ID, secure/cancel the card right away, and issue a replacement per policy.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'કોઈ ગ્રાહક બહુ ગુસ્સામાં લાઈન વિશે ફરિયાદ કરતો હોય તો?', en: 'A customer reaches your wicket angry about waiting 15 minutes in line. How do you respond?' },
        a: [
          { t: { gu: 'મારો લંચ ટાઈમ છે કહીને બાજુના કાઉન્ટર તરફ આંગળી કરીશ.', en: 'Put up a closed sign and point to the next wicket.' }, s: 0 },
          { t: { gu: 'ધૈર્યથી માફી માંગી, ધ્યાનથી વાત સાંભળી અને એમનું કામ ઝડપથી અને ચોકસાઈથી પૂરું કરીશ.', en: 'Acknowledge the wait calmly, listen actively, and resolve their transaction accurately.' }, s: 2 },
          { t: { gu: 'સામે કહીશ કે ઠંડીમાં બહાર ઊભા રહેવા કરતાં અંદર તો ગરમી છે ને!', en: 'Remind them it is warmer in here than outside.' }, s: 1 }
        ]
      },
      {
        q: { gu: 'ગ્રાહક ભારત પૈસા મોકલવા વાયર ટ્રાન્સફર વિશે પૂછે તો શું જણાવશો?', en: 'A client wants to wire money abroad and asks about fees and exchange rates. What do you do?' },
        a: [
          { t: { gu: 'કહીશ કે રૂપિયા મને આપો, મારો ભાઈ વડોદરામાં આપી આવશે.', en: 'Offer to let my cousin in Vadodara deliver it in person.' }, s: 0 },
          { t: { gu: 'આજનો સત્તાવાર એક્સચેન્જ રેટ, ફી અને લાગતો સમય સ્પષ્ટ સમજાવીશ.', en: 'Clearly share today’s official exchange rate, wire fee, and expected delivery window.' }, s: 2 },
          { t: { gu: 'અંદાજે રેટ બોલીને પછી ફી કાપી લઈશ.', en: 'Guess the exchange rate and mention fees only after sending.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'બેંકમાં કોમ્પ્યુટર સ્ક્રીન ખુલ્લી મૂકીને પાણી પીવા જઈ શકાય?', en: 'Can you step away for water while leaving your teller screen unlocked?' },
        a: [
          { t: { gu: 'હા, માઉસ હલાવતો રહીશ એટલે બંધ ન થાય.', en: 'Yes, I wiggle the mouse so it stays awake.' }, s: 0 },
          { t: { gu: 'જો બાજુવાળો દોસ્ત ઊભો હોય તો વાંધો નહીં.', en: 'It is fine as long as a coworker is nearby.' }, s: 1 },
          { t: { gu: 'ના, એક સેકન્ડ માટે પણ ઉઠું તો સ્ક્રીન ફરજિયાત લોક કરીને જ જઈશ.', en: 'Never—always lock the workstation before stepping away, even for seconds.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'કોઈ વ્યક્તિ "હું ટેક્સ ઓફિસમાંથી બોલું છું, હમણાં ગિફ્ટ કાર્ડથી દંડ ભરો" એવા કોલની વાત કરે તો?', en: 'A client says someone claiming to be from CRA demanded payment in gift cards. Your advice?' },
        a: [
          { t: { gu: 'સમજાવીશ કે CRA ક્યારેય ગિફ્ટ કાર્ડ કે ધમકીથી પૈસા નથી માંગતું—આ સ્કેમ છે, ટ્રાન્ઝેક્શન રોકીશ.', en: 'Explain clearly that the CRA never demands gift cards or threats; halt the payment.' }, s: 2 },
          { t: { gu: 'માત્ર અડધા પૈસા મોકલવા કહીશ.', en: 'Suggest sending half now and half later.' }, s: 0 },
          { t: { gu: 'કહીશ કે સરકારનું કામ છે, જલ્દી પતાવી દો.', en: 'Tell them to pay quickly so they do not get in trouble.' }, s: 0 }
        ]
      }
    ]
  },
  {
    id: 'conexus',
    employer: 'Conexus Credit Union',
    title: { gu: 'મેમ્બર સર્વિસ રિપ્રેઝન્ટેટિવ', en: 'Member Service Representative' },
    kind: 'teller',
    wage: 23.00,
    skill: 2,
    tie: 'Conexus Credit Union',
    blurb: {
      gu: 'સસ્કેચવનની લોકલ ક્રેડિટ યુનિયન! ખેડૂતો, સ્ટુડન્ટ્સ અને નાના વેપારીઓ સાથે પ્રેમથી વાત કરીને કામ કરવાનું.',
      en: 'Saskatchewan’s own credit union! Warm community vibe helping students, families, and local shops.'
    },
    questions: [
      {
        q: { gu: 'બેંક અને ક્રેડિટ યુનિયન વચ્ચે મુખ્ય ફરક શું સમજાવશો?', en: 'How would you explain a credit union like Conexus to a newcomer?' },
        a: [
          { t: { gu: 'ક્રેડિટ યુનિયન સભ્યોની માલિકીનું સહકારી માળખું છે જે સ્થાનિક સમુદાય પર ધ્યાન આપે છે.', en: 'It is member-owned and cooperative, focused on serving local members and community.' }, s: 2 },
          { t: { gu: 'અહીં ફક્ત ખેડૂતોને જ ખાતું ખોલવા દેવાય છે.', en: 'Only tractor owners are allowed to open accounts.' }, s: 0 },
          { t: { gu: 'બંને એકદમ સરખાં છે, ખાલી બોર્ડનો કલર અલગ છે.', en: 'Exact same thing, just different paint on the sign.' }, s: 1 }
        ]
      },
      {
        q: { gu: 'કોઈ નવો મેમ્બર મોબાઈલ એપથી ચેક ડિપોઝિટ કરતાં મૂંઝાય તો?', en: 'A member is confused about mobile cheque deposit on their phone. How do you help?' },
        a: [
          { t: { gu: 'કહીશ કે ફોન મને આપો, હું મારો પાસવર્ડ નાખીને કરી આપું.', en: 'Take their phone and type in my own employee password.' }, s: 0 },
          { t: { gu: 'કહીશ કે એપ ન વાપરો, રોજ બરફમાં બ્રાન્ચ આવજો.', en: 'Tell them to skip the app and drive in every week instead.' }, s: 1 },
          { t: { gu: 'એમના ફોન પર સ્ટેપ-બાય-સ્ટેપ બતાવીશ અને ચેક થોડા દિવસ સાચવવાનું કહીશ.', en: 'Walk them through it step by step and remind them to keep the paper cheque until cleared.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'TFSA અને સાદા સેવિંગ્સ એકાઉન્ટ વિશે કોઈ સવાલ પૂછે તો?', en: 'A young worker asks about opening a TFSA versus a regular savings account. What do you do?' },
        a: [
          { t: { gu: 'ઓશીકા નીચે કેશ રાખવાની સલાહ આપીશ.', en: 'Recommend hiding cash under the mattress instead.' }, s: 0 },
          { t: { gu: 'સાદી માહિતી આપીશ કે TFSA માં વ્યાજ/વધારો ટેક્સ-ફ્રી હોય છે અને ફાઈનાન્સિયલ એડવાઈઝર સાથે બુકિંગ કરાવી આપીશ.', en: 'Share the tax-free basics and connect them with a licensed advisor for tailored advice.' }, s: 2 },
          { t: { gu: 'કહીશ કે બધા પૈસા મારા દોસ્તના ક્રિપ્ટોમાં નાખી દો.', en: 'Tell them to put everything into my friend’s memecoin.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'એક જ એકાઉન્ટમાં શંકાસ્પદ રીતે વારંવાર મોટી કેશ જમા થાય તો?', en: 'You notice unusual, repeated cash deposits structured just under reporting limits. What do you do?' },
        a: [
          { t: { gu: 'સીધું બૂમ પાડીને પૂછીશ કે ક્યાંથી લાવ્યા આટલા પૈસા?!', en: 'Demand loudly across the lobby where they got the cash.' }, s: 0 },
          { t: { gu: 'ગ્રાહક સાથે ઝઘડો કર્યા વગર આંતરિક કમ્પ્લાયન્સ/સુપરવાઈઝરને રિપોર્ટ કરીશ.', en: 'Stay polite with the member and report it internally through compliance channels.' }, s: 2 },
          { t: { gu: 'અવગણી દઈશ, કદાચ દિવાળીના કવર હશે.', en: 'Ignore it—probably just Diwali gift envelopes.' }, s: 1 }
        ]
      },
      {
        q: { gu: 'બ્રાન્ચમાં શિયાળાના વાવાઝોડાને લીધે સ્ટાફ ઓછો હોય ત્યારે ટીમવર્ક કેવું રાખશો?', en: 'A snowstorm leaves the branch short-staffed. How do you support the team?' },
        a: [
          { t: { gu: 'ઓછો સ્ટાફ જોઈને હું પણ અડધો દિવસ રજા મૂકી દઈશ.', en: 'Take a half-day off too so it feels fair.' }, s: 0 },
          { t: { gu: 'ફક્ત મારા જ કાઉન્ટરનું કામ કરીશ, બાકી કોઈને મદદ નહીં કરું.', en: 'Stick strictly to my chair and let the other queue pile up.' }, s: 1 },
          { t: { gu: 'ફ્રન્ટ ડેસ્ક, લાઈન મેનેજમેન્ટ અને સાફ-સફાઈમાં જ્યાં જરૂર હોય ત્યાં હાથ લંબાવીશ.', en: 'Step in across greeting, queue triage, and teller support wherever needed most.' }, s: 2 }
        ]
      }
    ]
  },
  {
    id: 'sasktel',
    employer: 'SaskTel',
    title: { gu: 'ટેક સપોર્ટ સ્પેશિયાલિસ્ટ', en: 'Customer Tech Support' },
    kind: 'support',
    wage: 24.50,
    skill: 2,
    tie: 'SaskTel',
    blurb: {
      gu: 'સસ્કેચવનની ઓફિસમાં બેસીને Wi-Fi, મોબાઈલ ડેટા અને ફાઈબર ઈન્ટરનેટના કોલ ઉકેલવાના. ચાના કપ સાથે મસ્ત ગરમ ઓફિસ!',
      en: 'Solve internet, Wi-Fi, and mobile tickets from a cozy office. Great pay and warm radiators.'
    },
    questions: [
      {
        q: { gu: 'ગ્રાહક ફોન પર કહે છે "મારું ઈન્ટરનેટ બિલકુલ ચાલતું નથી" — પહેલો સવાલ શું?', en: 'A caller says "My internet is completely dead!" What is your first troubleshooting step?' },
        a: [
          { t: { gu: 'શાંતિથી મોડેમ/રાઉટરની લાઈટ્સ કયા રંગની છે અને પાવર કેબલ જોડાયેલો છે કે નહીં પૂછીશ.', en: 'Calmly ask which lights are blinking on the modem and check power/cable connections.' }, s: 2 },
          { t: { gu: 'તાત્કાલિક નવો ૨૦૦ ડોલરનો પ્લાન વેચી દઈશ.', en: 'Immediately pitch a $200 upgrade plan before checking.' }, s: 0 },
          { t: { gu: 'કહીશ કે રાઉટર પર ગરમ પાણી છાંટી દો, ઠંડીથી થીજી ગયું હશે.', en: 'Tell them to pour warm water on the router in case it froze.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ગ્રાહકનું વાઈફાઈ પાસવર્ડ ભૂલાઈ ગયું હોય તો સુરક્ષિત રીતે શું કરશો?', en: 'A caller forgot their Wi-Fi password and asks for it over the phone. What do you do?' },
        a: [
          { t: { gu: 'પહેલા એકાઉન્ટ ઓનરની ઓળખ વેરીફાય કરી, પછી એપ કે મોડેમ રિસેટની રીત સમજાવીશ.', en: 'Verify account ownership first, then guide them through the app or router label.' }, s: 2 },
          { t: { gu: 'ઓળખ પૂછ્યા વગર ગમે તે પાસવર્ડ બોલી દઈશ.', en: 'Read out account details before verifying who is calling.' }, s: 0 },
          { t: { gu: 'કહીશ કે પડોશીનું વાઈફાઈ વાપરી લો થોડા દિવસ.', en: 'Suggest borrowing the neighbour’s Wi-Fi for a week.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'વડીલ ગ્રાહકને ટેકનિકલ શબ્દો સમજાતા ન હોય તો કેવી રીતે સમજાવશો?', en: 'An elderly caller struggles with technical jargon. How do you guide them?' },
        a: [
          { t: { gu: 'DNS, DHCP અને IPv6 ની લાંબી સ્પીચ આપી દઈશ.', en: 'Lecture them on DNS, DHCP, and packet loss until they hang up.' }, s: 0 },
          { t: { gu: 'કહીશ કે કોઈ નાના છોકરાને ફોન આપી દો.', en: 'Tell them to hand the phone to their grandchild.' }, s: 1 },
          { t: { gu: 'ધીમેથી, સરળ શબ્દોમાં એક-એક સ્ટેપ કહીશ અને કલર કે આકારથી ઓળખ આપીશ.', en: 'Use plain, patient language one step at a time, referring to button colours or shapes.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'જ્યારે આખા વિસ્તારમાં બરફના વાવાઝોડાને લીધે નેટવર્ક ડાઉન હોય ત્યારે શું કહેશો?', en: 'A winter storm caused a neighbourhood outage. How do you handle angry callers?' },
        a: [
          { t: { gu: 'સસ્કેચવનની ઠંડીને ગાળો આપીને કોલ પૂરો કરીશ.', en: 'Blame the snow for five minutes and disconnect.' }, s: 1 },
          { t: { gu: 'એમની મુશ્કેલી સમજીને સાચી સ્થિતિ જણાવીશ, અંદાજિત સમય આપીશ અને અપડેટ લિંક મોકલીશ.', en: 'Empathize, confirm the known outage honestly, share the ETA, and offer status alerts.' }, s: 2 },
          { t: { gu: 'જૂઠું બોલી દઈશ કે ૫ મિનિટમાં ચાલુ થઈ જશે.', en: 'Promise it will be fixed in five minutes just to end the call.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'દિવસમાં ૪૦ કોલ આવ્યા પછી પણ મગજ શાંત રાખવા શું કરશો?', en: 'After 40 tough support calls in one shift, how do you keep your tone warm?' },
        a: [
          { t: { gu: 'પાછલા ગ્રાહકનો ગુસ્સો નવા ગ્રાહક પર ઉતારીશ.', en: 'Carry the frustration from the last call into the next one.' }, s: 0 },
          { t: { gu: 'દરેક કોલ વચ્ચે ઊંડો શ્વાસ લઈ, પાણી પીને નવા ગ્રાહકને ફ્રેશ અવાજથી આવકારીશ.', en: 'Take a breath between calls, hydrate, and greet each new caller fresh.' }, s: 2 },
          { t: { gu: 'માઈક મ્યૂટ કરીને ડેસ્ક પર માથું ઢાળી દઈશ.', en: 'Put callers on hold for 10 minutes while I nap.' }, s: 0 }
        ]
      }
    ]
  },
  {
    id: 'casino_regina',
    employer: 'Casino Regina',
    title: { gu: 'ગેસ્ટ સર્વિસીસ ડેસ્ક', en: 'Guest Services Desk' },
    kind: 'support',
    wage: 19.50,
    skill: 1,
    tie: 'Casino Regina',
    blurb: {
      gu: 'જૂના રેલવે સ્ટેશનના ભવ્ય મકાનમાં ગેસ્ટ વેલકમ, રિવોર્ડ કાર્ડ અને શો ટિકિટ્સની મદદ. રાતની રોશની એકદમ ઝગમગાટ!',
      en: 'Inside the historic Union Station building: guest welcome, loyalty cards, and show tickets.'
    },
    questions: [
      {
        q: { gu: 'વધારે પડતું પીને આવેલો મહેમાન ગેમિંગ ફ્લોર પર જવાની જીદ કરે તો?', en: 'An intoxicated guest insists on entering the gaming floor. What do you do?' },
        a: [
          { t: { gu: 'એમની સામે બૂમો પાડીને મજાક ઉડાવીશ.', en: 'Argue loudly at the entrance so everyone watches.' }, s: 0 },
          { t: { gu: 'કહીશ કે ફક્ત બે મિનિટ રમીને નીકળી જાઓ.', en: 'Let them slip in for just five minutes if they promise to behave.' }, s: 0 },
          { t: { gu: 'વિનમ્ર પણ મક્કમ અવાજે નિયમ જણાવીશ અને તરત સુરક્ષા/સુપરવાઈઝરની મદદ લઈશ.', en: 'Stay calm and respectful, decline entry per policy, and involve security/supervisor.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'મહેમાન પોતાની ટોકન/રસીદ મશીનમાં ભૂલી ગયા હોવાનું કહે તો?', en: 'A guest says they left a payout voucher inside a machine. What is the right procedure?' },
        a: [
          { t: { gu: 'સમય અને મશીન નંબર નોંધી, ગ્રાહકને સાથે રાખી ફ્લોર અટેન્ડન્ટ/સિક્યુરિટીને તપાસ માટે બોલાવીશ.', en: 'Log the time and machine number and alert floor staff/security to verify.' }, s: 2 },
          { t: { gu: 'કહીશ કે જેને મળ્યું એનું થઈ ગયું!', en: 'Tell them finders keepers is the house rule.' }, s: 0 },
          { t: { gu: 'મારા ખિસ્સામાંથી ૨૦ ડોલર આપીને રવાના કરીશ.', en: 'Hand them $20 from the till to wrap it up fast.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'મહેમાન ગેમિંગના બ્રેક કે લિમિટ મૂકવા અંગે માહિતી માંગે તો?', en: 'A guest quietly asks how to set spending limits or take a break from gaming. How do you respond?' },
        a: [
          { t: { gu: 'કોઈ જજમેન્ટ વગર, ગૌરવ સાથે રિસ્પોન્સિબલ ગેમિંગ રિસોર્સ અને સેલ્ફ-એક્સક્લુઝન માહિતી આપીશ.', en: 'Respond warmly without judgement and provide responsible-gaming resources privately.' }, s: 2 },
          { t: { gu: 'હસીને કહીશ કે અરે હજી તો સાંજ શરૂ થઈ છે, રમો ને!', en: 'Laugh it off and encourage them to keep playing.' }, s: 0 },
          { t: { gu: 'માઈક પર એનાઉન્સ કરીશ કે ભાઈને ઘરે જવું છે.', en: 'Call out over the desk speaker so nearby staff can hear.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'શો થિયેટરની સીટ અને ડાઈનિંગ વિશે પ્રવાસી પૂછે તો કેવો અનુભવ આપશો?', en: 'Out-of-town visitors ask where the Show Lounge and coat check are. What do you do?' },
        a: [
          { t: { gu: 'આંગળી બતાવીને કહીશ કે આગળ જઈને કોઈને પૂછી લેજો.', en: 'Point vaguely down the hall and tell them to follow the crowd.' }, s: 1 },
          { t: { gu: 'ગૂગલ મેપ ખોલી લેવાની સલાહ આપીશ.', en: 'Tell them to look it up on their phone.' }, s: 0 },
          { t: { gu: 'સ્મિત સાથે સ્પષ્ટ રસ્તો બતાવીશ, શો ટાઈમ જણાવીશ અને બીજી કોઈ મદદની જરૂર છે કે નહીં પૂછીશ.', en: 'Greet warmly, give clear directions, confirm showtime, and offer coat-check info.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'લાઈનમાં ઊભેલા મહેમાનની ID ની એક્સપાયરી ડેટ પૂરી થઈ ગઈ હોય તો?', en: 'A guest presents an expired driver’s licence for age verification. What do you do?' },
        a: [
          { t: { gu: 'આધાર કાર્ડ કે સ્કૂલ આઈડી માન્ય ગણી લઈશ.', en: 'Take a gym membership card instead.' }, s: 0 },
          { t: { gu: 'વિનમ્રતાથી સમજાવીશ કે માન્ય સરકારી ID જ ચાલે છે અને બીજું વેલિડ ID હોય તો માંગીશ.', en: 'Politely explain only valid, unexpired government photo ID is accepted and ask for another.' }, s: 2 },
          { t: { gu: 'ફોટો સરખો દેખાય છે એટલે જવા દઈશ.', en: 'Accept it anyway since the photo still looks like them.' }, s: 0 }
        ]
      }
    ]
  },
  {
    id: 'regina_transit',
    employer: 'Regina Transit',
    title: { gu: 'સિટી બસ ઓપરેટર', en: 'City Bus Operator' },
    kind: 'bus',
    wage: 27.50,
    skill: 3,
    tie: 'Regina Transit Garage',
    blurb: {
      gu: 'વિક્ટોરિયા એવન્યુથી યુનિવર્સિટી સુધી બરફ ચીરીને બસ દોડાવવાની. સારા પગાર, યુનિયન બેનિફિટ્સ અને આખા શહેરના સલામ!',
      en: 'Drive city routes from downtown to U of R through blizzards. Great pay, solid benefits, and city-wide respect.'
    },
    questions: [
      {
        q: { gu: 'બરફવાળા રસ્તા પર સ્ટોપ પાસે ઊભેલા મુસાફર માટે બસ કેવી રીતે રોકશો?', en: 'How do you brake safely when approaching an icy bus stop?' },
        a: [
          { t: { gu: 'છેલ્લી ઘડીએ જોરથી બ્રેક મારીશ એટલે બસ સરકીને બરાબર સ્ટોપ પર આવે!', en: 'Wait until the last metre and slam the brakes so it slides into place.' }, s: 0 },
          { t: { gu: 'વહેલા, ધીમે અને સરળ બ્રેક મારીશ, અને આગળ રેતી/બરફની સ્થિતિ જોઈ સુરક્ષિત જગ્યાએ થોભાવીશ.', en: 'Brake early and smoothly well before the stop, leaving space for black ice.' }, s: 2 },
          { t: { gu: 'સ્ટોપ છોડીને સીધું વળાંક પર જ ઊભી રાખીશ.', en: 'Roll past the pole and stop halfway around the corner.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'સવારે શિફ્ટ શરૂ કરતાં પહેલાં "પ્રી-ટ્રિપ ઇન્સ્પેક્શન" માં શું તપાસશો?', en: 'What do you check during your pre-trip bus inspection in winter?' },
        a: [
          { t: { gu: 'જો બસ સ્ટાર્ટ થઈ જાય તો બાકી બધું ઓટોમેટિક સારું જ હોય.', en: 'If the engine turns over, everything else is fine.' }, s: 0 },
          { t: { gu: 'માત્ર રેડિયો અને ચા મુકવાનું સ્ટેન્ડ ચેક કરીશ.', en: 'Just the radio reception and my cup holder.' }, s: 0 },
          { t: { gu: 'બ્રેક્સ, ટાયર, લાઈટ્સ, વાઈપર, હીટર/ડીફ્રોસ્ટર, રેમ્પ અને ઇમરજન્સી દરવાજા.', en: 'Brakes, tires, lights, wipers, defroster, wheelchair ramp, and emergency exits.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'વ્હીલચેર પર આવેલા મુસાફર માટે રેમ્પ ખોલતી વખતે શું ધ્યાન રાખશો?', en: 'A passenger using a wheelchair waits at the stop. How do you assist safely?' },
        a: [
          { t: { gu: 'બસને કર્બની નજીક લાવી, બસ નીચી કરી રેમ્પ ઉતારીશ અને સુરક્ષિત લોક કરવાની મદદ કરીશ.', en: 'Pull close to the curb, kneel the bus, deploy the ramp, and ensure they are secured.' }, s: 2 },
          { t: { gu: 'ટાઈમ લેટ થાય છે એટલે આગળની બસ માટે ઈશારો કરીશ.', en: 'Wave them onto the next bus to stay on schedule.' }, s: 0 },
          { t: { gu: 'એમની સાથે આવેલા મિત્રને કહીશ કે ઉંચકીને ચડાવી દો.', en: 'Ask bystanders to lift the chair up the front steps.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'બસ સ્ટોપ તરફ કોઈ દોડતું આવતું દેખાય અને તમે હજી ડોર બંધ કર્યા હોય તો?', en: 'You just closed the doors at a stop and see someone running through the snow toward the bus. What do you do?' },
        a: [
          { t: { gu: 'ટ્રાફિક સુરક્ષિત હોય અને હજી રવાના ન થયા હોઈએ તો દરવાજો ખોલી મુસાફરને ચઢાવી લઈશ.', en: 'If still safely curbed and not merged into traffic, reopen the door and let them board.' }, s: 2 },
          { t: { gu: 'એમને હાથ હલાવી "આવજો" કહીને નીકળી જઈશ.', en: 'Smile, wave goodbye, and pull away fast.' }, s: 0 },
          { t: { gu: 'વચ્ચે રોડ પર બ્રેક મારીને બસ રોકી દઈશ.', en: 'Stop suddenly in the middle of the traffic lane two blocks later.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ગુસ્સે ભરાયેલો મુસાફર ભાડા બાબતે દલીલ કરે તો બસ ડ્રાઈવર તરીકે શું કરશો?', en: 'A passenger refuses to pay the fare and starts yelling. How should you respond?' },
        a: [
          { t: { gu: 'બસ ઊભી રાખીને મારું જેકેટ ઉતારી લડવા જઈશ.', en: 'Park the bus, take off my jacket, and challenge them.' }, s: 0 },
          { t: { gu: 'ફરિયાદ કરનાર બધાને ફ્રી પાસ આપી દઈશ.', en: 'Tell everyone on the bus today’s rides are free.' }, s: 1 },
          { t: { gu: 'શાંત રહી વિવાદ વધાર્યા વગર નિયમ મુજબ ડિસ્પેચને જાણ કરીશ, મુસાફરોની સુરક્ષા પ્રથમ રાખીશ.', en: 'Stay calm, avoid escalating, notify Transit Dispatch if needed, and keep driving safely.' }, s: 2 }
        ]
      }
    ]
  },
  {
    id: 'city_snow_crew',
    employer: 'City of Regina',
    title: { gu: 'સ્નો પ્લો અને રોડ ક્રૂ', en: 'Winter Snow Plow Operator' },
    kind: 'plow',
    wage: 26.00,
    skill: 2,
    tie: 'Regina City Hall',
    blurb: {
      gu: 'વહેલી સવારે મોટા બ્લેડવાળા ટ્રકથી રસ્તા પરનો બરફ સાફ કરવાનો અને મીઠું-રેતી છાંટવાની. રેજાઈનાના અસલી હીરો!',
      en: 'Clear main arteries and spread salt-sand before dawn. True winter heroes of Regina.'
    },
    questions: [
      {
        q: { gu: 'રસ્તા પરથી બરફ ખસેડતી વખતે પાર્ક કરેલી ગાડીઓ અને પોલથી બચવા શું ધ્યાન રાખશો?', en: 'What matters most when plowing residential or arterial streets with parked cars?' },
        a: [
          { t: { gu: 'કાન પર મોટા હેડફોન લગાવી મ્યુઝિક સાંભળતો રહીશ.', en: 'Put on noise-cancelling headphones and cruise.' }, s: 0 },
          { t: { gu: 'યોગ્ય સ્પીડ રાખી, બ્લેડનું એંગલ અને મિરર સતત ચેક કરી સુરક્ષિત અંતર જાળવીશ.', en: 'Maintain safe plowing speed, watch blade clearance in mirrors, and avoid throwing heavy ice at cars.' }, s: 2 },
          { t: { gu: 'ફુલ સ્પીડે જઈશ એટલે બરફ સીધો ફૂટપાથ પાર થઈ જાય!', en: 'Floor it so the snow flies clean over parked SUVs.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ખૂબ -૩૦ ડિગ્રીમાં રસ્તા પર મીઠું (રોડ સોલ્ટ) કેમ ઓછું કામ કરે છે?', en: 'Why does standard road salt lose effectiveness below -15°C to -20°C?' },
        a: [
          { t: { gu: 'કારણ કે ટ્રકને ગળામાં ખારાશ થઈ જાય છે.', en: 'Because the truck’s hopper gets too salty.' }, s: 0 },
          { t: { gu: 'અતિશય ઠંડીમાં સાદું મીઠું બરફ ઓગાળી શકતું નથી, એટલે રેતી કે ખાસ બ્રાઈન મિશ્રણ વપરાય છે.', en: 'Extreme cold prevents regular salt from melting ice, so sand for traction or treated brine is used.' }, s: 2 },
          { t: { gu: 'કારણ કે મીઠું હવામાં ઉડીને ચંપામાસીની ચા માં પડી જાય.', en: 'Because winter wind blows all the salt into chai stalls.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ઓવરટાઈમ સ્નો-ઈમરજન્સી શિફ્ટમાં થાક લાગે ત્યારે શું નિયમ પાળશો?', en: 'During a heavy 12-hour blizzard shift, you feel dangerously drowsy. What do you do?' },
        a: [
          { t: { gu: 'ક્રૂઝ કંટ્રોલ ચાલુ કરી બે મિનિટ આંખ મીંચી દઈશ.', en: 'Set cruise control and close my eyes for a quick blink.' }, s: 0 },
          { t: { gu: 'બારી ખોલી મોઢા પર બરફ લગાવી ચલાવ્યે રાખીશ.', en: 'Roll down the window, rub snow on my face, and push through.' }, s: 1 },
          { t: { gu: 'સલામત જગ્યાએ ટ્રક પાર્ક કરી સુપરવાઈઝરને જણાવી બ્રેક કે રિલીફ લઈશ.', en: 'Pull over safely, alert my supervisor, and follow fatigue-management rest rules.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'કોઈ નાગરિક ગુસ્સામાં આવીને કહે કે "તમારા પ્લોએ મારા ડ્રાઈવવે આગળ બરફ નાખ્યો" — શું કહેશો?', en: 'A resident yells that your plow left a windrow across their driveway. How do you handle it?' },
        a: [
          { t: { gu: 'શાંતિથી સમજાવીશ કે રોડ સાફ કરતી વખતે આવું થાય છે અને ફરિયાદ માટે સિટી 311/સર્વિસ નંબર આપીશ.', en: 'Stay calm, explain road-clearing limits respectfully, and share the City’s service line.' }, s: 2 },
          { t: { gu: 'ગાડીમાંથી ઉતરીને પાવડો માંગીને લડીશ.', en: 'Hop out and argue over who owns the curb.' }, s: 0 },
          { t: { gu: 'કહીશ કે બીજી ટ્રિપમાં આખો બરફ તમારા ફ્રન્ટ ડોર પર મૂકી જઈશ.', en: 'Threaten to push double snow there on the return pass.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'સૌથી પહેલા કયા રસ્તાઓ સાફ કરવાની પ્રાથમિકતા હોય છે?', en: 'Which routes get cleared first during a major Regina snow event?' },
        a: [
          { t: { gu: 'હોસ્પિટલ રૂટ, હાઈવે, મુખ્ય બસ રૂટ અને ઈમરજન્સી રસ્તાઓ.', en: 'Priority 1 arteries: hospital routes, emergency corridors, expressways, and main transit roads.' }, s: 2 },
          { t: { gu: 'પહેલા મારી પોતાની ગલી અને મારા રૂમમેટની પાર્કિંગ!', en: 'My own cul-de-sac and my roommate’s parking spot first.' }, s: 0 },
          { t: { gu: 'જે રસ્તા પર સૌથી ઓછી ગાડીઓ હોય ત્યાં.', en: 'Empty back alleys where nobody drives.' }, s: 0 }
        ]
      }
    ]
  },
  {
    id: 'canada_post',
    employer: 'Canada Post',
    title: { gu: 'મેઈલ અને પાર્સલ ડિલિવરી', en: 'Mail & Parcel Carrier' },
    kind: 'deliver',
    wage: 21.50,
    skill: 1,
    tie: 'Canada Post',
    blurb: {
      gu: 'ટપાલ, પાર્સલ અને ભારતથી આવેલા મમ્મીના થેપલાના બોક્સ ઘરે-ઘરે પહોંચાડવાના! રસ્તે ચાલવામાં બરફથી બચવું જરૂરી.',
      en: 'Deliver letters, Amazon boxes, and care packages across snowy streets. Solid pay and fresh air.'
    },
    questions: [
      {
        q: { gu: 'કોઈ ઘરના પગથિયાં એકદમ બરફથી લપસણાં હોય અને ચાલવું જોખમી હોય તો?', en: 'A home’s front steps are coated in glare ice with no safe footing. What do you do?' },
        a: [
          { t: { gu: 'પાર્સલ બારી તરફ બોલની જેમ ફેંકી દઈશ.', en: 'Launch the parcel toward the porch like a cricket sixer.' }, s: 0 },
          { t: { gu: 'બરફ પર સ્કેટિંગ કરીને જેમ તેમ ચડી જઈશ.', en: 'Run and slide up the icy steps on a prayer.' }, s: 0 },
          { t: { gu: 'સુરક્ષા પ્રથમ — જોખમ ન ઉઠાવું, સેફટી નોટિસ કે ડોર નોકર મૂકી સુપરવાઈઝરને લોગ કરીશ.', en: 'Never risk a fall; hold delivery safely, log the hazard, and leave a pickup notice if reachable.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'મોટું પાર્સલ આવે અને ઘરે કોઈ ન હોય તથા "સહી જરૂરી" લખ્યું હોય તો?', en: 'A parcel requires a signature, and nobody is home. What is the right step?' },
        a: [
          { t: { gu: 'સામેના ઘરના કૂતરા પાસે મૂકી દઈશ.', en: 'Leave it with a stranger walking by on the sidewalk.' }, s: 0 },
          { t: { gu: 'પાર્સલ સુરક્ષિત રાખીશ અને નજીકના પોસ્ટ ઓફિસથી લેવા માટે ડિલિવરી નોટિસ કાર્ડ મૂકીશ.', en: 'Leave a Delivery Notice Card with pickup details and keep the parcel secure.' }, s: 2 },
          { t: { gu: 'હું પોતે જ એમની સહી કરીને દરવાજા બહાર મૂકી દઈશ.', en: 'Sign their name myself and leave it on the snowy doormat.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ઘરના આંગણામાં ખુલ્લો અને ભસતો કૂતરો દેખાય તો શું કરશો?', en: 'You approach a gate and see an unleashed dog barking aggressively. What do you do?' },
        a: [
          { t: { gu: 'કૂતરા સામે જોરથી ભસીને ડરાવી દઈશ.', en: 'Bark back louder to establish dominance.' }, s: 0 },
          { t: { gu: 'અંદર નહીં જાઉં, ગેટ બંધ રાખી સુરક્ષિત અંતરે રહીશ અને હઝાર્ડ રિપોર્ટ કરીશ.', en: 'Do not enter the yard; keep a barrier between us and report the dog hazard.' }, s: 2 },
          { t: { gu: 'ઝડપથી દોડીને પગથિયાં ચડી જઈશ.', en: 'Sprint past the dog and hope I am faster.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'દિવાળીનું પોસ્ટકાર્ડ પડોશીના નંબર પર ભૂલથી ન જતું રહે એ માટે શું કરશો?', en: 'How do you keep mail accuracy high across dozens of similar street numbers?' },
        a: [
          { t: { gu: 'નામ વાંચ્યા વગર ઝડપથી નાખતો જઈશ.', en: 'Toss envelopes without looking to beat my route clock.' }, s: 1 },
          { t: { gu: 'બધાને થોડી થોડી ટપાલ વહેંચી દઈશ એટલે કોઈ નારાજ ન થાય.', en: 'Divide the stack evenly so every porch gets something.' }, s: 0 },
          { t: { gu: 'બંને વખત — મેઈલ બેગમાંથી કાઢતી વખતે અને મેઈલબોક્સ પર નંબર તથા નામ મેચ કરીશ.', en: 'Double-check house number and street name before placing mail in every box.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'પાર્સલ ટ્રકમાં લોડ કરતી વખતે કયા બોક્સ નીચે અને કયા ઉપર મૂકશો?', en: 'How do you organize parcels inside your delivery van?' },
        a: [
          { t: { gu: 'રૂટ મુજબ ક્રમમાં, ભારે બોક્સ નીચે અને નાજુક બોક્સ સુરક્ષિત ઉપર મૂકીશ.', en: 'Sort in route order with heavy boxes low/secured and fragile items protected on top.' }, s: 2 },
          { t: { gu: 'નાજુક કાચના બોક્સ પર હું બેસીને આરામ કરીશ.', en: 'Use the widest fragile box as a lunch seat.' }, s: 0 },
          { t: { gu: 'બધું ઢગલો કરી દઈશ, દર સ્ટોપ પર ખજાનો શોધીશ.', en: 'Pile everything randomly and dig at every house.' }, s: 0 }
        ]
      }
    ]
  },
  {
    id: 'rasoi_kitchen',
    employer: 'Rasoi Indian Restaurant',
    title: { gu: 'કિચન લાઈન અને તંદૂર હેલ્પર', en: 'Kitchen Prep & Line Cook' },
    kind: 'kitchen',
    wage: 17.50,
    skill: 1,
    tie: 'Rasoi Indian Restaurant',
    blurb: {
      gu: 'ગરમાગરમ બટર ચિકન, નાન અને તડકાની સુગંધ! કામના કલાકોમાં ઠંડી તો ભૂલી જ જવાય અને જમવાનું પણ મસ્ત મળે.',
      en: 'Sizzling tandoor, fresh naan, and aromatic tadka. Stay warm all shift and eat like royalty.'
    },
    questions: [
      {
        q: { gu: 'ફ્રિજમાં કાચું ચિકન અને તૈયાર પનીર શાક ક્યાં મૂકશો?', en: 'In the walk-in cooler, how do you store raw chicken and cooked paneer?' },
        a: [
          { t: { gu: 'કાચું ચિકન હંમેશા સૌથી નીચેના શેલ્ફ પર ઢાંકીને, અને તૈયાર ખાવાનું ઉપરના શેલ્ફ પર.', en: 'Raw chicken sealed on the bottom shelf; cooked ready-to-eat dishes above it.' }, s: 2 },
          { t: { gu: 'બંને એક જ મોટા તપેલામાં ભેગું રાખીશ જેથી વાસણ ઓછા ધોવા પડે.', en: 'Store them in the same tub to save dishes.' }, s: 0 },
          { t: { gu: 'કાચું ચિકન ઉપર મૂકીશ જેથી નીચેનું પણ જલ્દી ઠંડું થાય.', en: 'Put raw chicken on the top shelf so cold air hits it first.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'શુક્રવાર રાત્રે ૧૨ ટેબલના ઓર્ડર એકસાથે આવે તો કિચનમાં કેવી રીતે કામ કરશો?', en: 'Twelve dinner tickets print at once on Friday night. How do you handle the rush?' },
        a: [
          { t: { gu: 'કડાઈ મૂકીને બાથરૂમમાં ૧૦ મિનિટ સંતાઈ જઈશ.', en: 'Walk out to the alley for a 10-minute breather.' }, s: 0 },
          { t: { gu: 'બધા ટેબલ પર ખાલી પાપડ મોકલી દઈશ એટલે ૧ કલાક શાંતિ રહે.', en: 'Send out endless papadum baskets and cook whenever.' }, s: 1 },
          { t: { gu: 'ચેફ સાથે કોલ-આઉટ રાખી, ટિકિટ ક્રમ મુજબ પ્રેપ કરીશ અને સ્ટેશન સાફ રાખીશ.', en: 'Communicate clearly with the chef, batch prep in ticket order, and keep my station clean.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'ગ્રાહક "નટ એલર્જી" લખાવે તો મસાલા કે ગ્રેવીમાં શું ધ્યાન રાખશો?', en: 'A ticket says "SEVERE NUT ALLERGY." What steps must the kitchen take?' },
        a: [
          { t: { gu: 'ઉપર વધારે મરચું નાખી દઈશ એટલે એલર્જી દબાઈ જાય.', en: 'Add extra chili so they do not taste any nuts.' }, s: 0 },
          { t: { gu: 'નવા સાફ વાસણ, તાજા ગ્લોવ્ઝ અને કાજુ/બદામ વગરની અલગ ગ્રેવી વાપરીશ, ચેફને ડબલ ચેક કરાવીશ.', en: 'Use sanitized pans and utensils, fresh gloves, nut-free base, and double-check with the chef.' }, s: 2 },
          { t: { gu: 'ગ્રેવીમાંથી કાજુનો ટુકડો ચમચીથી કાઢી નાખીશ.', en: 'Just fish the visible cashew pieces out with a spoon.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'હાથ ધોયા પછી અને કાચું શાક સમારતાં પહેલાં શું ખાસ કરશો?', en: 'When do you wash your hands and switch gloves during food prep?' },
        a: [
          { t: { gu: 'સવારે ઘરેથી નાહીને આવ્યા હોઈએ એટલે પૂરું!', en: 'Once before leaving home in the morning is plenty.' }, s: 0 },
          { t: { gu: 'કાચા મીટ પછી, બાથરૂમ કે કચરા પછી અને દર નવા ટાસ્ક પહેલાં ૨૦ સેકન્ડ સાબુથી હાથ ધોઈશ.', en: 'After raw proteins, waste handling, or breaks, and before touching ready food—20s soap wash.' }, s: 2 },
          { t: { gu: 'ગ્લોવ્ઝ ઉપર જ જૂનો સાફ લૂછણિયો ફેરવી દઈશ.', en: 'Wipe the same gloves on my apron and keep chopping.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ગરમ તેલમાં પાણીનું ટીપું ન પડે કે આગ ન લાગે તે માટે શું તકેદારી રાખશો?', en: 'How do you prevent grease fires or oil splashes on the line?' },
        a: [
          { t: { gu: 'તેલ ઉડે તો એની સાથે સેલ્ફી પાડીશ.', en: 'Step back and film it for social media.' }, s: 0 },
          { t: { gu: 'ભડકો થાય તો ફટાફટ પાણીની ડોલ રેડી દઈશ.', en: 'Dump a pitcher of cold water straight onto a pan flare-up.' }, s: 0 },
          { t: { gu: 'શાક સૂકું રાખીશ, હેન્ડલ અંદર રાખીશ અને ગ્રીસ આગ પર ક્યારેય પાણી ન નાખીશ (ઢાંકણ/બેકિંગ સોડા/એક્સટિંગ્વિશર).', en: 'Keep food dry, turn pot handles inward, and never pour water on grease—smother or use Class K.' }, s: 2 }
        ]
      }
    ]
  },
  {
    id: 'wascana_compute',
    employer: 'Wascana Compute',
    title: { gu: 'GPU રેક અને સર્વર ટેક્નિશિયન', en: 'GPU Rack & Data Centre Tech' },
    kind: 'rack',
    wage: 38.00,
    skill: 3,
    tie: 'Research and Innovation Centre',
    blurb: {
      gu: 'સસ્કેચવનના હાઈ-ટેક AI ડેટા સેન્ટરમાં GPU સર્વરની સારસંભાળ! બહાર -૪૦ હોય તોય સર્વરની ગરમીથી હાથ શેકી શકાય અને પગાર પણ ટોપ!',
      en: 'Maintain liquid-cooled GPU racks at Regina’s AI data centre. Top pay, warm hot-aisles, and zero snow shovelling.'
    },
    questions: [
      {
        q: { gu: 'એક GPU નોડના ટેમ્પરેચર સેન્સરમાં અચાનક ૯૨°C એલર્ટ આવે તો પહેલું પગલું શું?', en: 'A GPU node triggers a 92°C thermal alert. What is your first move?' },
        a: [
          { t: { gu: 'કૂલિંગ લૂપ ફ્લો, ફેન RPM અને વર્કલોડ થ્રોટલ ચેક કરી રનબુક મુજબ નોડ ડ્રેઈન કરીશ.', en: 'Check coolant flow, fan telemetry, and gracefully drain workloads per runbook.' }, s: 2 },
          { t: { gu: 'લાલ લાઈટ પર કાળું ટેપ ચોંટાડી દઈશ એટલે એલર્ટ દેખાય નહીં.', en: 'Put black tape over the warning LED so nobody stresses.' }, s: 0 },
          { t: { gu: 'બારી ખોલી બહારથી એક ડોલ બરફ સર્વર પર નાખી દઈશ.', en: 'Scoop a bucket of Regina snow onto the rack.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'રેકોર્ડ કરેલા ફાઈબર ઓપ્ટિક કેબલ બદલતી વખતે શું ખાસ ધ્યાન રાખશો?', en: 'What matters when patching and routing fibre-optic cables in a dense rack?' },
        a: [
          { t: { gu: 'બેન્ડ રેડિયસ જાળવી, બંને છેડા લેબલ કરી અને ટિપ્સ સાફ કરીને કનેક્ટ કરીશ.', en: 'Respect bend radius, clean connectors, and label both ends cleanly.' }, s: 2 },
          { t: { gu: 'જગ્યા ન હોય તો કેબલને ૯૦ ડિગ્રીએ વાળીને ઝિપ-ટાઈથી ખેંચી દઈશ.', en: 'Crease the fibre at a sharp 90-degree angle and crank the zip-tie tight.' }, s: 0 },
          { t: { gu: 'ધૂળ લાગે તો મોઢેથી ફૂંક મારીને લગાવી દઈશ.', en: 'Blow dust off the optical tip and snap it in.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'સર્વર રૂમમાં "કોલ્ડ આઈલ" અને "હોટ આઈલ" કેમ અલગ રાખવામાં આવે છે?', en: 'Why do data centres separate cold aisles and hot aisles?' },
        a: [
          { t: { gu: 'જેથી ઉનાળામાં કર્મચારીઓ ઠંડી બાજુ અને શિયાળામાં ગરમ બાજુ લંચ કરી શકે.', en: 'So staff have a summer lunch zone and a winter lunch zone.' }, s: 0 },
          { t: { gu: 'ખાલી રંગબેરંગી લાઈટો સારી દેખાય એ માટે.', en: 'Just to match the blue and red LED aesthetic.' }, s: 0 },
          { t: { gu: 'જેથી ગરમ હવા ફરી સર્વરની આગળના ઈન્ટેકમાં ન ભળે અને કૂલિંગ કાર્યક્ષમ રહે.', en: 'To stop hot exhaust air from recirculating into intakes, keeping cooling efficient.' }, s: 2 }
        ]
      },
      {
        q: { gu: 'કોઈ નવો વિઝિટર "હું સીઈઓનો મિત્ર છું" કહી બેજ વગર સર્વર હોલમાં આવવા માંગે તો?', en: 'A visitor without a security badge claims to know the CEO and asks you to hold the server-hall door. What do you do?' },
        a: [
          { t: { gu: 'મારું પોતાનું બેજ એમને ઉધાર આપી દઈશ.', en: 'Lend them my own badge for ten minutes.' }, s: 0 },
          { t: { gu: 'વિનમ્રતાથી ના પાડીશ — ટેઈલગેટિંગ પ્રતિબંધિત છે, એમને સિક્યુરિટી ડેસ્ક પર ચેક-ઈન કરવા કહીશ.', en: 'Politely refuse tailgating and direct them to security check-in for an escorted badge.' }, s: 2 },
          { t: { gu: 'ચા પીવડાવવા અંદર બોલાવી લઈશ, ગુજરાતી મહેમાનગતિ સૌથી મોટી!', en: 'Hold the door open—hospitality comes first!' }, s: 0 }
        ]
      },
      {
        q: { gu: 'કોઈ GPU બ્લેડ બદલતાં પહેલાં ઈલેક્ટ્રોસ્ટેટિક ડિસ્ચાર્જ (ESD) થી કેવી રીતે બચશો?', en: 'How do you protect expensive GPU hardware from static electricity (ESD) during a swap?' },
        a: [
          { t: { gu: 'ઊનનું સ્વેટર ઘસીને કાર્પેટ પર ચાલીને સીધું ચિપને અડીશ.', en: 'Shuffle across carpet in wool socks and touch the gold pins first.' }, s: 0 },
          { t: { gu: 'એન્ટિ-સ્ટેટિક રિસ્ટ સ્ટ્રેપ બાંધી, ગ્રાઉન્ડ થઈને જ પાર્ટ્સને એજથી પકડીશ.', en: 'Wear a grounded ESD wrist strap and handle boards by the edges.' }, s: 2 },
          { t: { gu: 'રબરના બૂટ ઉતારીને ખુલ્લા પગે કામ કરીશ.', en: 'Kick off my winter boots and work barefoot.' }, s: 0 }
        ]
      }
    ]
  },
  {
    id: 'hospital_porter',
    employer: 'Regina General Hospital',
    title: { gu: 'હોસ્પિટલ પોર્ટર (પાર્ટ ટાઇમ)', en: 'Hospital Porter (Part-time)' },
    kind: 'stock',
    wage: 18.50,
    skill: 1,
    tie: 'Regina General Hospital',
    blurb: {
      gu: 'વોર્ડ વચ્ચે દવા, સ્ટ્રેચર અને સામાન પહોંચાડવાનું કામ. શિયાળામાં અંદર ગરમી અને સારું પાર્ટ ટાઇમ કામ!',
      en: 'Move supplies, linens, and gear smoothly between reception, pharmacy, and exam rooms. Warm indoor shifts.'
    },
    questions: [
      {
        q: { gu: 'દર્દીને વ્હીલચેરમાં લઈ જતી વખતે પહેલી કાળજી શું રાખશો?', en: 'When pushing a patient in a wheelchair, what comes first?' },
        a: [
          { t: { gu: 'બ્રેક લોક કરીને દર્દીને શાંતિથી બેસાડીશ અને ધીમેથી ચલાવીશ.', en: 'Lock the brakes for boarding, confirm comfort, and move smoothly.' }, s: 2 },
          { t: { gu: 'રેસની જેમ ફટાફટ કોરિડોરમાં ભગાવીશ એટલે ટાઇમ બચે.', en: 'Sprint down the hallway to save time.' }, s: 0 },
          { t: { gu: 'ચા પીતા પીતા એક હાથે ચલાવીશ.', en: 'Push with one hand while holding my chai.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'કોરિડોરમાં પાણી ઢોળાયેલું દેખાય તો શું કરશો?', en: 'You spot a water spill near the exam rooms. What do you do?' },
        a: [
          { t: { gu: 'ઉપરથી કૂદીને આગળ નીકળી જઈશ.', en: 'Step over it and keep walking.' }, s: 0 },
          { t: { gu: 'તરત વોર્નિંગ બોર્ડ મૂકીને સફાઈ ટીમને જાણ કરીશ.', en: 'Flag the hazard with a wet-floor sign and call housekeeping right away.' }, s: 2 },
          { t: { gu: 'કોઈ લપસે પછી જોઈ લેશું.', en: 'Wait until someone reports a slip.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ફાર્મસીમાંથી બે અલગ વોર્ડનાં બોક્સ ભેગાં ન થાય એ માટે શું કરશો?', en: 'How do you avoid mixing up supply boxes between exam rooms and pharmacy?' },
        a: [
          { t: { gu: 'અંદાજે જે રૂમ ખાલી હોય ત્યાં મૂકી દઈશ.', en: 'Drop boxes at whichever door is closest.' }, s: 0 },
          { t: { gu: 'દરેક બોક્સનું લેબલ અને રૂમ નંબર બે વાર ચેક કરીશ.', en: 'Double-check every label and room number before leaving the cart.' }, s: 2 },
          { t: { gu: 'બધું રિસેપ્શન પર જ ઢગલો કરી દઈશ.', en: 'Leave everything piled at reception.' }, s: 1 }
        ]
      },
      {
        q: { gu: 'ઈમરજન્સીમાં કોરિડોરમાંથી સ્ટ્રેચર આવે તો?', en: 'An emergency stretcher rushes down the hall toward you. Your move?' },
        a: [
          { t: { gu: 'મારી ગાડી તરત બાજુમાં કરીને રસ્તો ખુલ્લો કરી આપીશ.', en: 'Pull my cart tightly against the wall and clear the lane immediately.' }, s: 2 },
          { t: { gu: 'વચ્ચે ઊભા રહીને પૂછીશ કે શું થયું.', en: 'Stop in the middle and ask what happened.' }, s: 0 },
          { t: { gu: 'મારો માલ પહેલાં પહોંચાડીશ.', en: 'Keep moving because my delivery is timed.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'કોઈ દર્દીના પરિવારજન રસ્તો પૂછે તો કેવી રીતે જવાબ આપશો?', en: 'A worried visitor asks where the pharmacy counter is. How do you help?' },
        a: [
          { t: { gu: 'હાથથી આમતેમ બતાવીને જતો રહીશ.', en: 'Wave vaguely down the hall and walk off.' }, s: 1 },
          { t: { gu: 'શાંતિથી સાચો રસ્તો સમજાવીશ અને જરૂર પડે તો ત્યાં સુધી મૂકી આવીશ.', en: 'Give calm, clear directions—or walk them right to the counter.' }, s: 2 },
          { t: { gu: 'કહીશ કે હું તો ખાલી સામાન ઉપાડું છું.', en: 'Tell them I only move boxes.' }, s: 0 }
        ]
      }
    ]
  },
  {
    id: 'ward_clerk',
    employer: 'Pasqua Hospital',
    title: { gu: 'વોર્ડ ક્લાર્ક (ફુલ ટાઇમ)', en: 'Ward Clerk (Full-time)' },
    kind: 'support',
    wage: 22.75,
    skill: 2,
    tie: 'Pasqua Hospital',
    blurb: {
      gu: 'રિસેપ્શન ડેસ્ક પર હેલ્થ કાર્ડ, ટિકિટ, ફોન અને દર્દીઓના રજિસ્ટર સાચવવાનું જવાબદાર કામ.',
      en: 'Run the ward desk: check health cards, log triage tickets, answer calls, and keep patient info private.'
    },
    questions: [
      {
        q: { gu: 'કોઈ ફોન કરીને બીજા દર્દીની તબિયત વિશે પૂછે તો શું કહેશો?', en: 'A caller asks for details about another patient’s test results. What do you say?' },
        a: [
          { t: { gu: 'ઓળખ અને મંજૂરી વગર દર્દીની કોઈ માહિતી ન આપી શકાય.', en: 'Patient info is private—I cannot share details without proper consent and verification.' }, s: 2 },
          { t: { gu: 'ધીમેથી કાનમાં કહી દઈશ.', en: 'Whisper the quick summary so nobody hears.' }, s: 0 },
          { t: { gu: 'નામ સારું લાગે તો ફાઇલ વાંચી સંભળાવીશ.', en: 'Read the chart if they sound friendly.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ત્રણ દર્દી એક સાથે આવે અને એકને છાતીમાં દુખાવો હોય તો પહેલાં કોને મોકલશો?', en: 'Three people walk in at once; one reports chest pain. Who goes to triage first?' },
        a: [
          { t: { gu: 'લાઇનમાં પહેલો ઊભો હોય એને જ.', en: 'Whoever stood in line first.' }, s: 0 },
          { t: { gu: 'છાતીના દુખાવાવાળા દર્દીને તરત નર્સ પાસે મોકલીશ.', en: 'Alert the triage nurse right away so the chest-pain patient is seen immediately.' }, s: 2 },
          { t: { gu: 'બધાને ચા પીને આવવા કહીશ.', en: 'Ask all three to grab chai and come back.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'નવા દર્દી પાસે સસ્કેચવન હેલ્થ કાર્ડ ન હોય તો શું કરશો?', en: 'A newcomer arrives without a Saskatchewan Health Card yet. How do you handle it?' },
        a: [
          { t: { gu: 'બહાર મોકલી દઈશ.', en: 'Turn them away at the door.' }, s: 0 },
          { t: { gu: 'શાંતિથી નામ નોંધીશ અને કાર્ડ બનાવવાની સાચી પ્રક્રિયા સમજાવીશ.', en: 'Check them in calmly for care and explain how to register for a health card.' }, s: 2 },
          { t: { gu: 'મારું પોતાનું કાર્ડ વાપરી લઈશ.', en: 'Put it under my own health card.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'ડેસ્ક પરથી થોડી વાર ઊઠો ત્યારે કમ્પ્યુટર સ્ક્રીનનું શું કરશો?', en: 'You step away from the reception desk for one minute. What about your screen?' },
        a: [
          { t: { gu: 'ખુલ્લું જ રહેવા દઈશ, હમણાં જ આવું છું.', en: 'Leave it open since I will be right back.' }, s: 0 },
          { t: { gu: 'હંમેશાં સ્ક્રીન લોક કરીને જ ઊઠીશ.', en: 'Always lock the workstation before stepping away.' }, s: 2 },
          { t: { gu: 'ફક્ત મોનિટર પર કાગળ મૂકી દઈશ.', en: 'Tape a sheet of paper over the monitor.' }, s: 0 }
        ]
      },
      {
        q: { gu: 'દર્દીનું નામ અને જન્મતારીખ ક્યારે સરખાવશો?', en: 'When should you confirm a patient’s full name and date of birth?' },
        a: [
          { t: { gu: 'ફાઇલ ખોલતાં, ટિકિટ આપતાં અને દવા/લેબ મોકલતાં દર વખતે.', en: 'Every single time before checking in, printing labels, or updating records.' }, s: 2 },
          { t: { gu: 'ખાલી પહેલી વાર જ.', en: 'Only if they look unfamiliar.' }, s: 1 },
          { t: { gu: 'ક્યારેય નહીં, સમય બગડે છે.', en: 'Never—it slows down the desk.' }, s: 0 }
        ]
      }
    ]
  }
];

export const HOMES = [
  {
    id: 'heritage_bunk',
    type: { gu: 'શેર્ડ રૂમ (૧૩મી એવન્યૂ)', en: 'Shared Room (Heritage)' },
    area: 'Heritage',
    near: 'victoriapark',
    rent: 480,
    deposit: 480,
    comfort: 1,
    mates: ['pratik', 'tunde'],
    parking: false,
    wifiIncluded: true,
    blurb: {
      gu: 'સૌથી સસ્તું ઠેકાણું! વિક્ટોરિયા પાર્કની ચાની લારીથી ચાલીને ૫ મિનિટ, બે રૂમમેટ સાથે હળવું-મળવું જીવન.',
      en: 'Cheapest roof in town—five minutes on foot from Victoria Park chai and lively roommates.'
    },
    catchLine: {
      gu: 'ફ્લોર થોડો ત્રાંસો છે — જો બોટલ મૂકો તો સીધી રસોડામાં રગડીને પહોંચે!',
      en: 'The floor leans slightly—drop a chapati rolling pin and it rolls straight to the fridge.'
    }
  },
  {
    id: 'hillsdale_shared',
    type: { gu: 'યુનિવર્સિટી પાસે શેર્ડ રૂમ', en: 'Shared Student Room' },
    area: 'Hillsdale',
    near: 'university',
    rent: 640,
    deposit: 640,
    comfort: 2,
    mates: ['marco', 'harpreet', 'olena'],
    parking: true,
    wifiIncluded: true,
    blurb: {
      gu: 'યુનિવર્સિટી કેમ્પસ અને બસ સ્ટોપ એકદમ નજીક. રસોડામાં હંમેશા કોઈને કોઈ ગરમ ચા કે કઢી બનાવતું જ હોય.',
      en: 'Steps from U of R buses and campus. Someone is always brewing chai or simmering dinner.'
    },
    catchLine: {
      gu: 'ચાર જણ માટે ફક્ત એક જ બાથરૂમ — સવારે ૭ વાગ્યે ટાઈમટેબલ યુદ્ધ જેવું હોય!',
      en: 'Four roommates sharing one bathroom—7 AM runs on Olympic relay timing.'
    }
  },
  {
    id: 'cathedral_basement',
    type: { gu: 'કેથેડ્રલ બેઝમેન્ટ સ્યુટ', en: 'Cathedral Basement Suite' },
    area: 'Cathedral',
    near: 'cathedral',
    rent: 890,
    deposit: 890,
    comfort: 3,
    mates: ['cole'],
    parking: true,
    wifiIncluded: true,
    blurb: {
      gu: '૧૩મી એવન્યૂની કેફે ગલીઓ અને બેકરી પાસે મસ્ત શાંત બેઝમેન્ટ. નીચે પોતાનું કિચન અને બ્લોક હીટર પ્લગ.',
      en: 'Cozy basement near 13th Ave coffee shops with your own kitchen and a block-heater outlet.'
    },
    catchLine: {
      gu: 'ઉપરના મકાનમાલિકના કૂતરાની દોડધામથી એવું લાગે જાણે છત પર બુલેટ ટ્રેન ચાલે છે!',
      en: 'The upstairs landlord’s golden retriever sounds like a bowling alley at midnight.'
    }
  },
  {
    id: 'broadway_basement',
    type: { gu: 'બ્રોડવે ગાર્ડન બેઝમેન્ટ', en: 'Broadway Basement Suite' },
    area: 'Broadway',
    near: 'broadway',
    rent: 1020,
    deposit: 1000,
    comfort: 3,
    mates: ['pratik'],
    parking: true,
    wifiIncluded: false,
    blurb: {
      gu: 'મોટી બારીઓ અને સાફસુથરું બાથરૂમ. બસ સ્ટોપ અને કરિયાણાની દુકાન ફૂટપાથ પર જ છે.',
      en: 'Bright windows, clean floors, and steps from groceries and transit.'
    },
    catchLine: {
      gu: 'ફર્નેસ ચાલુ થાય ત્યારે જૂના ટ્રેક્ટર જેવો અવાજ આવે — પણ ગરમી ફર્સ્ટ ક્લાસ આપે છે!',
      en: 'The furnace fires up like a vintage tractor—loud, proud, and gloriously warm.'
    }
  },
  {
    id: 'warehouse_loft',
    type: { gu: 'વેરહાઉસ વન-બેડ લોફ્ટ', en: 'Warehouse 1-Bed Loft' },
    area: 'Warehouse District',
    near: 'warehouse',
    rent: 1260,
    deposit: 1260,
    comfort: 4,
    mates: [],
    parking: true,
    wifiIncluded: true,
    blurb: {
      gu: 'ઈંટોની દીવાલ, ઊંચી છત અને આખો ફ્લેટ ફક્ત તમારો! કોઈનું નસકોરાં કે બૂમબરાડા નહીં.',
      en: 'Exposed brick, tall ceilings, and total privacy. No roommate snoring or dish pileups.'
    },
    catchLine: {
      gu: 'બહાર ટ્રેનની સિટી રાત્રે ૨ વાગ્યે એવી વાગે કે સપનામાં પણ વડોદરા સ્ટેશન યાદ આવે!',
      en: 'The 2 AM freight train whistle is so crisp you will dream you are back at Vadodara Junction.'
    }
  },
  {
    id: 'museum_onebed',
    type: { gu: 'લેકવ્યૂ વન-બેડ એપાર્ટમેન્ટ', en: 'Lakeview 1-Bed Apartment' },
    area: 'Lakeview',
    near: 'museum',
    rent: 1380,
    deposit: 1380,
    comfort: 4,
    mates: [],
    parking: true,
    wifiIncluded: true,
    blurb: {
      gu: 'રોયલ મ્યુઝિયમ અને વસ્કાના પાર્કની નજીક એકદમ મસ્ત ઘર. બાલ્કનીમાંથી બરફીલું સરોવર દેખાય.',
      en: 'Quiet brick apartment near the Museum and Wascana Park with snowy lake views.'
    },
    catchLine: {
      gu: 'લિફ્ટ થોડી શરમાળ છે — શિયાળામાં ત્રીજા માળ સુધી સીડીઓ ચડીને કસરત ફ્રી મળે!',
      en: 'The old elevator takes winter days off—free third-floor stair cardio included.'
    }
  },
  {
    id: 'brandt_house',
    type: { gu: 'બ્રાન્ડ્ટ પાસે ૩-બેડ હાઉસ', en: '3-Bed House near Brandt' },
    area: 'Rosemont',
    near: 'brandt',
    rent: 1950,
    deposit: 1950,
    comfort: 5,
    mates: ['harpreet', 'cole', 'olena'],
    parking: true,
    wifiIncluded: false,
    blurb: {
      gu: 'પોતાનો ગેરેજ, આગળ-પાછળ લોન અને મોટો લિવિંગ રૂમ! દિવાળી અને મેચ નાઈટ માટે બેસ્ટ જગ્યા.',
      en: 'Attached garage, full living room, and backyard. Built for Riders watch parties and Diwali.'
    },
    catchLine: {
      gu: 'કોર્નર પ્લોટ છે એટલે બંને બાજુનો બરફ આપણે જ સાફ કરવાનો — પાવડો તૈયાર રાખજો!',
      en: 'Corner lot means double sidewalk shovelling after every Saskatchewan blizzard.'
    }
  },
  {
    id: 'legislature_house',
    type: { gu: 'વસ્કાના વ્યૂ ફુલ હાઉસ', en: 'Wascana View Full House' },
    area: 'Wascana View',
    near: 'legislature',
    rent: 2380,
    deposit: 2000,
    comfort: 5,
    mates: ['marco', 'tunde'],
    parking: true,
    wifiIncluded: true,
    blurb: {
      gu: 'ડબલ હીટેડ ગેરેજ, ડીશવોશર, બે ફુલ બાથરૂમ અને લેજિસ્લેચર ગ્રાઉન્ડથી નજીક. રાજવી ઠાઠ!',
      en: 'Heated double garage, dishwasher, two baths, and close to Wascana trails. True Regina luxury.'
    },
    catchLine: {
      gu: 'પાછળના આંગણામાં સસલાં અને હંસ એવા ફરે જાણે ભાડું એ લોકો આપતા હોય!',
      en: 'Wascana geese patrol the driveway like they own the mortgage.'
    }
  }
];

export const ROOMMATES = {
  pratik: {
    gu: 'પ્રતીક પટેલ',
    en: 'Pratik Patel',
    from: { gu: 'આણંદ, ગુજરાત', en: 'Anand, Gujarat' },
    job: { gu: 'એકાઉન્ટિંગ ક્લાર્ક અને વિકેન્ડ ગાર્ડ', en: 'Accounting Clerk' },
    vibe: { gu: 'ક્રિકેટનો દીવાનો, ફરસાણનો ખજાનો રાખે અને રોજ રાત્રે હિસાબ લખે.', en: 'Cricket fanatic who keeps an emergency farsan stash and logs every penny.' },
    greet: [
      { gu: 'આવ બકા! ચંપલ કાઢી નાખજે, અત્યારે જ પોતું માર્યું છે.', en: 'Come on in, buddy! Kick off your boots—I just mopped.' },
      { gu: 'શું વાત છે જીગો, આજે ચહેરા પર મોટી સ્માઈલ છે ને કાંઈ!', en: 'Look at that grin, Jigo—good news today or free samosas?' },
      { gu: 'એલા જીગો, ચાનું પાણી મૂકું છું, આદુ છૂંદી લાય ફટાફટ.', en: 'Hey Jigo, putting water on for chai—grab the ginger!' },
      { gu: 'કેવું ચાલે બહાર? કાન લાલ થઈ ગયા લાગે છે તારા!', en: 'How is it out there? Your ears look frozen red!' }
    ],
    morning: [
      { gu: 'ગુડ મોર્નિંગ ભઈ! મારી ગણતરી પ્રમાણે આજે થર્મોસ્ટેટ ૨૧ પર જ રહેશે.', en: 'Morning bro! By my math, the thermostat stays firmly at 21°C today.' },
      { gu: 'ચા પી લે, પછી બસ સ્ટોપ સુધી સાથે દોડીએ.', en: 'Grab a quick cup, then we sprint to the bus stop together.' },
      { gu: 'કાલે રાત્રે મમ્મીએ મેસેજ કર્યો કે જીગોને ખાખરા આપજે — ડબ્બો ટેબલ પર છે.', en: 'Mom texted to share the khakhra with you—tin is on the table.' },
      { gu: 'ફોનમાં હવામાન જોઈને નીકળજે, પવન આજે સુપડા સાફ કરી દે એવો છે.', en: 'Check the windchill before heading out, it is fierce today.' }
    ],
    night: [
      { gu: 'આજે તો ઇન્ડિયાની હાઈલાઈટ્સ જોઈને જ સુવું છે ભલે કાલે સવાર પડે.', en: 'Staying up for the cricket highlights even if morning hurts.' },
      { gu: 'ભઈ, આ મહિનાનું બિલ એક્સેલમાં મૂકી દીધું છે, સવારે જોઈ લેજે.', en: 'Logged this month’s utilities in the sheet—check it tomorrow.' },
      { gu: 'આજે બહારથી ફક્ત -૨૦ લાગે છે, તો કેવું હલકું લાગે છે ને?', en: 'Only -20 tonight—practically beach weather now, right?' },
      { gu: 'શુભ રાત્રિ બકા, હીટર ચેક કરીને સુજે.', en: 'Good night buddy, make sure the space heater is off before bed.' }
    ],
    moneyAsk: [
      { gu: 'જીગો, પાવર બિલ આવી ગયું છે — તારા હિસ્સાના $65 ટ્રાન્સફર કરી દેજે ને.', en: 'Jigo, power bill landed—mind sending your $65 share when you can?' },
      { gu: 'ભાઈ, મોટો તેલનો ડબ્બો અને લોટ ખતમ થઈ ગયો છે, કરિયાણાના $30 કાઢજે.', en: 'Bro, cooking oil and atta are out—need $30 for the grocery run.' },
      { gu: 'મકાનમાલિક સવારથી બે વાર ફોન કરી ગયો, ભાડાની તારીખ નજીક છે ભઈ.', en: 'Landlord called twice already—rent day is right around the corner.' }
    ],
    thanks: [
      { gu: 'વાહ મારો ભાઈ! તું છે તો અહીં આણંદ-વડોદરા જેવી જ હૂંફ રહે છે.', en: 'My man! With you around it feels just like home.' },
      { gu: 'એકદમ ફર્સ્ટ ક્લાસ કામ કર્યું જીગો, દિલ ખુશ થઈ ગયું!', en: 'First-class move, Jigo—you saved the day!' },
      { gu: 'લે આ ખાખરા અને ચેવડાનો આખો ડબ્બો આજે તારા નામે!', en: 'Take the whole chevdo tin today—you earned it!' }
    ],
    angry: [
      { gu: 'અલ્યા જીગો, ગેસ ચાલુ મૂકીને કોણ જાય? આખું ઘર ધુમાડો થઈ ગયું!', en: 'Jigo man, who walks away with the stove on? The whole kitchen smoked up!' },
      { gu: 'ત્રણ દિવસથી તારું કઢાઈ સિંકમાં પડ્યું છે બકા, હવે તો ધોઈ નાખ!', en: 'Your frying pan has been soaking in the sink for three days, wash it!' },
      { gu: 'પાછા થર્મોસ્ટેટને ૨૬ પર કોણે ફેરવ્યું? શું આપણે સાઉના ચલાવીએ છીએ?', en: 'Who cranked the thermostat to 26°C again? Are we running a sauna?' }
    ]
  },
  harpreet: {
    gu: 'હરપ્રીત ગિલ',
    en: 'Harpreet Gill',
    from: { gu: 'જલંધર, પંજાબ', en: 'Jalandhar, Punjab' },
    job: { gu: 'ટ્રક મિકેનિક અને પાર્ટ્સ ટેક', en: 'Truck Mechanic' },
    vibe: { gu: 'દિલદાર દોસ્ત, સવારમાં ભંગડા અને બટર પરાઠા, રાઈડર્સ ફૂટબોલનો પાક્કો ફેન.', en: 'Big-hearted mechanic with booming bhangra, buttery parathas, and Riders pride.' },
    greet: [
      { gu: 'ઓ બાલે બાલે જીગો બ્રો! આજા આજા, ગરમ ચા બની રહી છે!', en: 'O balle Jigo bro! Come in, fresh chai is on the stove!' },
      { gu: 'શું હાલ છે ગુજરાત ટાઈગર? આજે કેટલી કમાણી થઈ?', en: 'How goes it, Gujarat Tiger? How was the hustle today?' },
      { gu: 'અરે યાર, તારી ગાડીનો સાદ તો મને ગેરેજમાંથી સંભળાઈ ગયો!', en: 'Man, I heard your ride rattling from down the block!' },
      { gu: 'ચાલ હાથ ગરમ કર, બહાર તો હવા કાતર જેવી વાગે છે.', en: 'Warm your hands up—that wind outside cuts like scissors.' }
    ],
    morning: [
      { gu: 'ઉઠી જા ભઈ! મેં તારા માટે પણ બે આલૂ પરાઠા શેકી રાખ્યા છે.', en: 'Wake up bro! I fried two extra aloo parathas for you.' },
      { gu: 'ગાડીનો બ્લોક હીટર મેં સવારે ૫ વાગ્યે જ લગાવી દીધો’તો, ટેન્શન ન લેતો.', en: 'Plugged your block heater in at 5 AM—should start right up.' },
      { gu: 'સસ્કેચવનની ઠંડીમાં જ્યાં સુધી ચા ન પીએ ત્યાં સુધી એન્જિન સ્ટાર્ટ જ ન થાય!', en: 'In Saskatchewan winter, neither engines nor humans start before chai.' },
      { gu: 'આજે ટાયરમાં હવા ચેક કરી લેજે, ઠંડીમાં પ્રેશર ઘટી જાય છે.', en: 'Check your tire pressure today—cold weather drops it fast.' }
    ],
    night: [
      { gu: 'કાલે રાત્રે ગેરેજમાં પાર્ટી નથી, ખાલી શાંતિથી મેચ જોઈશું અને રાજમા-ચાવલ ખાઈશું.', en: 'Quiet night tonight—just rajma-chawal and the game replay.' },
      { gu: 'જીગો, બૂટ હીટર પાસે ન મૂકતો, સોલ પીગળી જશે યાર!', en: 'Jigo, do not put your boots right against the vent—soles will warp!' },
      { gu: 'ઘરનો દરવાજો ડબલ લોક કરી દીધો છે, આરામથી ઊંઘી જા.', en: 'Front deadbolt is locked tight—sleep easy, bro.' },
      { gu: 'વિકેન્ડ પર હું બરફ સાફ કરી દઈશ, તું તારી ચા પાર્ટી સંભાળજે.', en: 'I will clear the driveway this weekend; you handle the chai duty.' }
    ],
    moneyAsk: [
      { gu: 'બ્રો, ઈન્ટરનેટ અને વિન્ટર સોલ્ટની થેલી માટે $40 થયા છે, ગૂગલ પે/ઈ-ટ્રાન્સફર મારજે.', en: 'Bro, internet plus sidewalk salt came to $40 each—send an e-Transfer when free.' },
      { gu: 'ભાઈ, ગેરેજમાં શેર કરેલા ટૂલ્સના $25 બાકી છે, આ મહિને કવર કરી લેજે.', en: 'Hey, still $25 for the shared snow shovel and jumper cables.' },
      { gu: 'ભાડું કાલે સવારે જમા કરાવવાનું છે જીગો, ખિસ્સું તૈયાર રાખજે.', en: 'Rent goes out tomorrow morning, Jigo—have your share ready!' }
    ],
    thanks: [
      { gu: 'શાબાશ બકા! તારી દોસ્તી લાખ ડોલરની છે!', en: 'Respect, buddy! Friendship like yours is worth a million.' },
      { gu: 'થેન્ક્સ જીગો યાર! આવતા રવિવારે સ્પેશિયલ પનીર ટીક્કા મારા તરફથી!', en: 'Thanks Jigo! Next Sunday’s paneer tikka is on me!' },
      { gu: 'તું ના હોત તો આ ઠંડીમાં અડધી મજા ઓછી હોત ભઈ!', en: 'Winter would be half as fun without you around, bro!' }
    ],
    angry: [
      { gu: 'ઓ યાર, મારા ફ્રીઝ કરેલા બૂટ પર તેં ગરમ કઢી કેમ ઢોળી?!', en: 'Man, how did curry spill right into my winter work boots?!' },
      { gu: 'આખો ડ્રાઈવવે મેં સાફ કર્યો ને તેં કચરાનો થેલો ત્યાં જ ફોડી નાખ્યો!', en: 'I just shoveled the whole path and you ripped a garbage bag across it!' },
      { gu: 'ભાઈ, રાત્રે ૨ વાગ્યે મિક્સર ચલાવવું જરૂરી હતું? આખો મહોલ્લો જાગી ગયો!', en: 'Did you really need to blend chutney at 2 AM? The block woke up!' }
    ]
  },
  marco: {
    gu: 'માર્કો સાન્તોસ',
    en: 'Marco Santos',
    from: { gu: 'સેબુ, ફિલિપાઈન્સ', en: 'Cebu, Philippines' },
    job: { gu: 'નર્સિંગ સ્ટુડન્ટ અને કેર એઈડ', en: 'Nursing Student & Care Aide' },
    vibe: { gu: 'સુઘડ, હંમેશા હસતો રહે, ચિકન એડોબો અને કરાઓકે નાઈટનો ઉસ્તાદ.', en: 'Always cheerful, super tidy, and unbeatable at chicken adobo and karaoke.' },
    greet: [
      { gu: 'કુમુસ્તા જીગો! તારો થેપલાનો ડબ્બો સુરક્ષિત છે, મેં ચાખ્યો પણ નથી!', en: 'Kumusta Jigo! Your thepla tin is untouched, I swear!' },
      { gu: 'આવ આવ, હોસ્પિટલમાંથી ફ્રેશ થઈને હમણાં જ આવ્યો છું.', en: 'Come in! Just got back from my care-aide shift.' },
      { gu: 'બહાર બરફ વરસતો હતો ને? લે આ ગરમ ટુવાલ, ચહેરો લૂછી લે.', en: 'Snowing hard out there? Here is a dry towel for your coat.' },
      { gu: 'આજે તો જમાવટ છે ને? કિચનમાં સરસ સુગંધ આવે છે!', en: 'Good day today? The kitchen already smells amazing!' }
    ],
    morning: [
      { gu: 'ગુડ મોર્નિંગ જીગો! કોફી અને ગાર્લિક રાઈસ તૈયાર છે, થોડું ખાઈને જજે.', en: 'Morning Jigo! Fresh coffee and garlic rice—grab a plate before you go.' },
      { gu: 'મારી ૬ વાગ્યાની શિફ્ટ છે, બાથરૂમ ૧૦ મિનિટમાં ખાલી કરી દઈશ.', en: 'I have a 6 AM shift—bathroom will be all yours in ten minutes.' },
      { gu: 'વિટામિન ડી લેવાનું ભૂલતો નહીં બકા, અહીં સૂરજ બપોરે ૪ વાગ્યે છુપાઈ જાય છે!', en: 'Do not forget your Vitamin D, buddy—sunset at 4 PM sneaks up on you!' },
      { gu: 'શું પ્લાન છે આજે? સાંજે કરાઓકે માઈક કાઢવો છે?', en: 'Big plans today? Should we break out the karaoke mic tonight?' }
    ],
    night: [
      { gu: 'નર્સિંગના ચોપડા વાંચીને આંખો દુખી ગઈ, હવે એક કપ હળદરવાળું દૂધ પીવું છે.', en: 'Textbooks melted my eyes—making warm milk with turmeric before bed.' },
      { gu: 'મેં રસોડું સાફ કરી દીધું છે, કાલે સવારે ચમકતું મળશે!', en: 'Kitchen counters are wiped clean for tomorrow morning!' },
      { gu: 'જો તારું ઊંઘવાનું ન હોય તો અવાજ ધીમો રાખજે, કાલે પ્રેક્ટિકલ છે.', en: 'Keep the volume low if you stay up late—early lab tomorrow.' },
      { gu: 'બહાર લપસણું છે, કાલે રબર-ગ્રીપવાળા બૂટ પહેરજે જીગો.', en: 'Sidewalks iced over tonight—wear your grippy boots tomorrow, Jigo.' }
    ],
    moneyAsk: [
      { gu: 'હે જીગો, ડિશ સોપ, ટોઈલેટ પેપર અને પેપર ટોવેલના $22 મોકલી આપજે.', en: 'Hey Jigo, household supplies (soap, paper towels) came to $22 each.' },
      { gu: 'ફોન અને વાઈફાઈનું બિલ શુક્રવારે કપાય છે, તારા $35 રેડી રાખજે.', en: 'Wi-Fi auto-pays Friday—could you transfer your $35 share?' },
      { gu: 'માર્કેટમાંથી ભાત અને ડુંગળીની થેલી લાવ્યો છું, $18 હિસાબમાં લખી લેજે.', en: 'Picked up rice and onions for the house—$18 when you have a moment.' }
    ],
    thanks: [
      { gu: 'સલામત પો, જીગો! તું સાચે જ બેસ્ટ રૂમમેટ છે!', en: 'Salamat po, Jigo! Truly the best roommate on this block!' },
      { gu: 'વાહ, રસોડું એકદમ ક્લીન કરી નાખ્યું! આ વિકેન્ડ તારા માટે સ્પેશિયલ એડોબો પાક્કો.', en: 'Wow, you deep-cleaned the kitchen! Special adobo dinner this weekend is on me.' },
      { gu: 'થેન્ક યુ જીગો! તેં સમયસર મદદ કરી દીધી.', en: 'Thank you Jigo! Really appreciate you stepping in on time.' }
    ],
    angry: [
      { gu: 'જીગો પ્લીઝ, કાંઈ પણ ખાઈને ટેબલ પર એઠું ન મૂકો — મારે હમણાં જ ભણવા બેસવાનું છે.', en: 'Jigo please, do not leave sticky plates on the study table right before my exam!' },
      { gu: 'બાથરૂમની લાઈટ અને પંખો આખો દિવસ ચાલુ રહી ગયો, બિલ વધે છે યાર!', en: 'Bathroom fan and lights stayed on all day again—our power bill is climbing!' },
      { gu: 'ભીના બૂટ કાર્પેટ પર ન મૂક, મેં હમણાં જ વેક્યુમ કર્યું છે!', en: 'Please leave wet boots on the tray, not the carpet I just vacuumed!' }
    ]
  },
  cole: {
    gu: 'કોલ મિલર',
    en: 'Cole Miller',
    from: { gu: 'મૂસ જૉ, સસ્કેચવન', en: 'Moose Jaw, Saskatchewan' },
    job: { gu: 'એગ્રી-ટેક સ્ટુડન્ટ અને સ્નો શવલર', en: 'Agri-Tech Student' },
    vibe: { gu: 'શાંત સસ્કેચવન ગામડાનો છોકરો, ટ્રેક્ટર અને સ્નો-ટાયરનું ચાલતું-ફરતું એન્સાઈક્લોપીડિયા.', en: 'Steady farm kid who knows every snow trick, winter tire tread, and block heater rule.' },
    greet: [
      { gu: 'કેમ છો જીગો! બહાર હવા તો બરાબર મૂસ જૉ જેવી વાગે છે ને?', en: 'Howdy Jigo! Wind out there feels right out of Moose Jaw, eh?' },
      { gu: 'આવ બકા, ફ્રેશ બ્લેક કોફી પોટમાં છે, પ્યાલો ભરી લે.', en: 'Come on in—fresh coffee in the pot if you need a thaw.' },
      { gu: 'તારા જેકેટની ઝિપ બરાબર લાગતી નથી, મારી પાસે વધારાનું મફલર છે લે.', en: 'Your zipper looks frozen—grab my spare fleece neck-warmer.' },
      { gu: 'હેંડો જીગો, આજે ટ્રક સાફ કરવામાં મજા આવી ગઈ!', en: 'Hey Jigo, got the driveway cleared down to bare concrete!' }
    ],
    morning: [
      { gu: 'સવારના ૬ વાગ્યે પવન દક્ષિણ તરફથી છે, એનો મતલબ બપોર સુધીમાં બરફનું તોફાન આવશે.', en: 'South wind at 6 AM—means snow drifts by noon. Dress in layers, buddy.' },
      { gu: 'આજે શૂઝમાં વધારાના મોજાં પહેરજે, અંગૂઠા થીજી ન જાય!', en: 'Double-sock day today—do not let those toes go numb.' },
      { gu: 'પાછળના શેડમાં પાવડો મૂક્યો છે, પહેલા નીકળે તો બે ડગલાં સાફ કરતો જજે.', en: 'Shovel is by the back steps if you head out before me.' },
      { gu: 'મમ્મીએ ફાર્મ પરથી મધની બરણી મોકલી છે — ચામાં નાખી જોજે, મસ્ત લાગશે.', en: 'Mom sent raw Saskatchewan honey from the farm—try it in your tea.' }
    ],
    night: [
      { gu: 'કાલે રાત્રે પાઈપ ન જામે એટલે સિંક નીચેનું કેબિનેટ થોડું ખુલ્લું રાખીશું.', en: 'Leave the sink cabinet cracked tonight so the pipes catch warm air.' },
      { gu: 'બપોરે રસ્તા પર બ્લેક આઈસ જામી ગયો છે, કાલે બ્રેક વહેલા મારજે.', en: 'Black ice on Albert Street tonight—brake early tomorrow.' },
      { gu: 'હું ૯ વાગ્યે સુઈ જાઉં છું બકા, કાલે સવારે ૫ વાગ્યે બરફ હટાવવાનો છે.', en: 'Hitting the hay by 9—snow clearing starts at 5 AM.' },
      { gu: 'તારા મસાલાવાળા ચણા બહુ જોરદાર હતા જીગો, ફરી ક્યારે બનાવે છે?', en: 'Those spiced chickpeas you made were unreal, Jigo—making them again soon?' }
    ],
    moneyAsk: [
      { gu: 'જીગો, ગાડીના જમ્પર કેબલ અને આઈસ મેલ્ટની ડોલ માટે $20 અપાવજે.', en: 'Jigo, $20 each for the heavy-duty ice melt bucket and jumper cables.' },
      { gu: 'શિયાળાનું ગેસ બિલ જરા વધારે આવ્યું છે, તારા હિસ્સાના $55 જોઈ લેજે.', en: 'Heating gas bill jumped this freeze—$55 for your third.' },
      { gu: 'ગાર્બેજ બિન અને રિસાયક્લિંગ ટૅગ્સના $15 બાકી છે ભઈ.', en: 'City bin fee and bags came to $15 each, buddy.' }
    ],
    thanks: [
      { gu: 'થેન્ક્સ બકા! તું તો અહીંનો અસલી સસ્કેચવન-વાળો બની ગયો!', en: 'Much obliged, buddy! You are basically a Saskatchewan local now!' },
      { gu: 'તેં એકલા એ આખો ફૂટપાથ સાફ કરી દીધો? ખરા અર્થમાં હીરો છે જીગો!', en: 'You shoveled the whole corner walk yourself? Absolute legend, Jigo!' },
      { gu: 'તારી મદદથી ટ્રક ધક્કો મારીને બહાર નીકળી ગયો, થેન્ક્સ યાર!', en: 'That push got the truck out of the drift—owe you one!' }
    ],
    angry: [
      { gu: 'અલ્યા જીગો, કોઈએ મારો પાવડો બરફ નીચે દાટી દીધો ને એની ઉપર ગાડી ચડાવી દીધી!', en: 'Hey Jigo, someone buried my snow shovel in the drift and backed over it!' },
      { gu: 'ગેરેજનો દરવાજો ૨ કલાક ખુલ્લો રાખ્યો એટલે અંદર બધું થીજી ગયું!', en: 'Leaving the garage door cracked two hours froze the spare water jugs!' },
      { gu: 'ફ્રિજમાં મારા બીફ સ્ટ્યૂ પર કોણે અથાણું નાખ્યું? અરે પૂછીને તો મૂકવું હતું!', en: 'Wait—did someone dump mango pickle into my leftover stew?' }
    ]
  },
  tunde: {
    gu: 'તુંડે અદેયેમી',
    en: 'Tunde Adeyemi',
    from: { gu: 'લાગોસ, નાઈજીરિયા', en: 'Lagos, Nigeria' },
    job: { gu: 'એન્જિનિયરિંગ સ્ટુડન્ટ', en: 'Engineering Student' },
    vibe: { gu: 'ઘરમાં બે હૂડી પહેરીને ફરે, લાલ-તીખા જોલોફ રાઈસનો રાજા અને જબરદસ્ત સેન્સ ઓફ હ્યુમર.', en: 'Wears two hoodies indoors, makes fiery jollof rice, and cracks jokes through -40°C.' },
    greet: [
      { gu: 'બકા જીગો! બહાર તો લાગે છે જાણે ફ્રિજનો દરવાજો ખુલ્લો રહી ગયો હોય!', en: 'Jigo my guy! Outside feels like somebody left the giant freezer door wide open!' },
      { gu: 'આવો આવો, આપણા બેમાંથી કોનો મસાલો વધારે તીખો છે એ આજે નક્કી કરી દઈએ!', en: 'Step in! Today we settle whose spice hits harder—Vadodara or Lagos!' },
      { gu: 'શું ચાલે છે બોસ? તારી ટોપી તો એકદમ મસ્ત લાગે છે!', en: 'What is good, boss? That knit topi is doing serious work today!' },
      { gu: 'મારા પગ તો ટ્રેન્ટોન જેવા ઠંડા છે, ચાલ ફટાફટ ચા પીએ.', en: 'My toes are solid ice cubes—pour some hot chai, quick!' }
    ],
    morning: [
      { gu: 'હું લાગોસમાં +૩૫ થી આવ્યો અને અહીં -૩૫ માં છું — આ ગણિત બરાબર નથી!', en: 'I came from +35 in Lagos to -35 in Regina—the math does not add up!' },
      { gu: 'જો તું પહેલા ક્લાસ કે કામે જાય છે, તો હીટર ચાલુ કરતો જજે.', en: 'If you head out first, keep the hall vent clear for me!' },
      { gu: 'મેં સવારના નાસ્તામાં કેળા અને મસાલા ઓમલેટ બનાવી છે, ખાવી હોય તો આવ!', en: 'Made plantains and spiced omelette—grab a plate before it vanishes!' },
      { gu: 'આજે લાઈબ્રેરીમાં પ્રોજેક્ટ છે, સાંજે એકસાથે ડિનર કરીશું.', en: 'Engineering lab all afternoon—let us split dinner tonight.' }
    ],
    night: [
      { gu: 'તારી મારી વાતોમાં ને વાતોમાં રાતનો ૧ વાગી ગયો! એસાઈનમેન્ટ હજી બાકી છે.', en: 'We talked until 1 AM again and my circuit lab is still half-done!' },
      { gu: 'જોલોફ રાઈસનો તપેલો ફ્રિજમાં છે, ભૂખ લાગે તો ગરમ કરીને ખાઈ લેજે.', en: 'Extra jollof in the red container—heat it up if you get late-night hungry.' },
      { gu: 'મારું ઊનનું બ્લેન્કેટ આજે પણ કામમાં આવશે, ગુડ નાઈટ ભાઈ!', en: 'Triple-blanket night again—sleep warm, brother!' },
      { gu: 'કાલે મંગળવાર છે, કચરાનો ડબ્બો બહાર મૂકવાનો આપણો વારો છે યાદ રાખજે.', en: 'Reminder: tomorrow is bin day—do not let the snow bury our cart.' }
    ],
    moneyAsk: [
      { gu: 'ભાઈ, થર્મલ ઈનર અને સ્પેસ હીટર શેરિંગના $30 આપવાના છે.', en: 'Bro, $30 for your half of the hallway space heater we grabbed.' },
      { gu: 'જોલોફ અને તારી દાળ માટે મસાલા, ટામેટાં અને ડુંગળીના $25 મોકલજે.', en: 'Shared spices, tomatoes, and onions came to $25 each.' },
      { gu: 'ઈલેક્ટ્રિસિટી બિલ આ વખતે થોડું જોરદાર આવ્યું છે — $60 તૈયાર રાખજે.', en: 'SaskPower bill bit hard this month—$60 for your share, my guy.' }
    ],
    thanks: [
      { gu: 'અરે જીગો તું તો ભાઈ છે મારો! મજા આવી ગઈ!', en: 'Jigo, you are a real brother! Saved me big time!' },
      { gu: 'તારી આદુવાળી ચા પીને મારું દિમાગ તરત ૧૦૦% પર આવી ગયું!', en: 'Your ginger chai took my brain from frozen to 100% in two sips!' },
      { gu: 'થેન્ક યુ સો મચ બકા, આ અહેસાન ડબલ જોલોફથી ચૂકવીશ!', en: 'Thank you so much, buddy—paying this back in extra jollof!' }
    ],
    angry: [
      { gu: 'અરે યાર, મારા ચાર્જરનો એડેપ્ટર કોણ લઈ ગયું? મારી બેટરી ૨% પર છે!', en: 'Yo, who borrowed my laptop charger? I am at 2% before my deadline!' },
      { gu: 'ફ્રીઝરમાં એટલો સામાન ભરી દીધો કે મારો બ્રેડ પિઝા બનીને ચપટો થઈ ગયો!', en: 'You crammed the freezer so tight my bread turned into a pancake!' },
      { gu: 'મેં સ્પેશિયલ તીખો સોસ બનાવેલો એ કોણે સાફ કરી નાખ્યો?!', en: 'Who finished my whole jar of pepper sauce without leaving a spoonful?!' }
    ]
  },
  olena: {
    gu: 'ઓલેના કોવાલેન્કો',
    en: 'Olena Kovalenko',
    from: { gu: 'લ્વીવ, યુક્રેન', en: 'Lviv, Ukraine' },
    job: { gu: 'ગ્રાફિક ડિઝાઈનર અને બેકરી હેલ્પર', en: 'Graphic Designer & Bakery Aide' },
    vibe: { gu: 'હની કેક બેક કરે, -૩૫માં પણ સ્ટાઈલિશ સ્કાર્ફ સાથે હસતી ફરે, સૌની સંભાળ રાખે.', en: 'Bakes dreamy honey cake, rocks a stylish scarf in -35°C, and keeps the house sane.' },
    greet: [
      { gu: 'પ્રિવિટ જીગો! બેકરીમાંથી તાજા ક્રોસાં લાવી છું, ગરમ કરીને ખાઈ લે!', en: 'Pryvit Jigo! Brought fresh croissants from the bakery—warm one up!' },
      { gu: 'તારું સ્વેટર બહુ કલરફુલ છે! રેજાઈનાના સફેદ બરફમાં ચમકી ઉઠે છે.', en: 'Love your colourful sweater—really stands out against Regina snow!' },
      { gu: 'કેવું રહ્યું આજનું કામ? પગ જરા સુકાવીને બેસ.', en: 'How was your day? Sit down and warm your feet by the vent.' },
      { gu: 'હેંડો જીગો, આજે ચા સાથે મારી મેડોવિક હની કેક ટેસ્ટ કરવાની છે!', en: 'Come on Jigo, time to taste-test my Medovik honey cake with chai!' }
    ],
    morning: [
      { gu: 'મારા દેશમાં પણ શિયાળો જોરદાર પડે, પણ રેજાઈનાનો પવન તો અલગ જ લેવલનો છે!', en: 'We know real winter back home, yet Regina wind still deserves an award!' },
      { gu: 'બસ ટાઈમસર આવવાની છે, ચાલ સાથે જ નીકળીએ.', en: 'Bus is on schedule—let us walk to the stop together.' },
      { gu: 'મેં ડાઈનિંગ ટેબલ પર તાજા ફૂલો મૂક્યા છે, સવાર સારી લાગે ને!', en: 'Put fresh flowers on the table—makes winter mornings brighter.' },
      { gu: 'તું તારા મોજાં હીટર પર સુકવજે, ભીના મોજાં પહેરીને ન જતો.', en: 'Dry those socks on the rack—do not step out in damp wool!' }
    ],
    night: [
      { gu: 'આજે ડિઝાઈન પ્રોજેક્ટ પૂરો થયો, હવે શાંતિથી ચમોમાઈલ ટી પીવી છે.', en: 'Finished my client poster at last—making chamomile tea and reading.' },
      { gu: 'કાલે હું ડમ્પલિંગ્સ (વેરેનિકી) બનાવું છું, તું પણ મદદ કરવા આવજે!', en: 'Making varenyky dumplings tomorrow—come help fold a batch!' },
      { gu: 'બારીનો પડદો બરાબર ખેંચી દેજે, એનાથી રૂમ ૨ ડિગ્રી વધારે ગરમ રહે છે.', en: 'Pull the heavy curtains shut tonight—keeps the room two degrees warmer.' },
      { gu: 'શુભ રાત્રિ જીગો, કાલે સૂરજ નીકળશે તો મજા આવી જશે.', en: 'Good night Jigo, tomorrow’s forecast looks sunny at least!' }
    ],
    moneyAsk: [
      { gu: 'જીગો, લોટ, મધ અને આપણા કોમન નાસ્તા માટે $25 હિસાબમાં થયા છે.', en: 'Jigo, $25 each for baking staples and our shared pantry snacks.' },
      { gu: 'વોશિંગ મશીન કાર્ડ રિચાર્જ કરાવ્યું છે, $15 મોકલી આપજે.', en: 'Reloaded the shared laundry card—could you send $15?' },
      { gu: 'વીજળી અને પાણીનું બિલ આવી ગયું, તારા ભાગના $50 ટ્રાન્સફર કરી દેજે.', en: 'Power and water came in—$50 for your share when convenient.' }
    ],
    thanks: [
      { gu: 'દ્યાકુયુ જીગો! તું સાચો જેન્ટલમેન છે!', en: 'Dyakuyu Jigo! You are such a thoughtful friend!' },
      { gu: 'મારા ભારે બોક્સ ઉપર લાવી આપ્યા એ બદલ બહુ બહુ આભાર બકા!', en: 'Thank you for hauling my heavy supply boxes up the stairs!' },
      { gu: 'આ ઘર તારા કારણે હંમેશા હસતું-રમતું રહે છે, થેન્ક્સ!', en: 'This house stays cheerful because of you—thank you!' }
    ],
    angry: [
      { gu: 'જીગો, મારા કેક બેટર પાસે તેં લસણ-ડુંગળી કેમ વઘારી?! હવે કેકમાં તડકાની વાસ આવશે!', en: 'Jigo! Why did you fry garlic right next to my cooling honey cake?!' },
      { gu: 'વૉશરમાંથી કપડાં કાઢ્યા વગર બે દિવસ છોડી દીધા એટલે બધામાં ભેજ થઈ ગયો!', en: 'Leaving laundry in the washer for two days made the whole basket musty!' },
      { gu: 'મારા ડિઝાઈન પ્રિન્ટ્સ પર કોણે ચાનો કપ મૂક્યો?! એમાં રિંગ પડી ગઈ!', en: 'Who set a wet chai mug right on my client prints?!' }
    ]
  }
};

export const EVENTS = [
  {
    id: 'missing_thepla',
    text: {
      gu: 'સવારથી વડોદરાથી મમ્મીએ મોકલેલા મેથીના થેપલાનો ડબ્બો ગાયબ છે! રસોડામાં કોઈના મોઢા પર અથાણાનો ડાઘ દેખાય છે.',
      en: 'Mom’s tin of methi thepla from Vadodara has vanished! Someone in the kitchen has suspicious mango pickle smudges.'
    },
    choices: [
      {
        t: { gu: 'હસીને બધા સાથે ચા મૂકીને પૂછું કે "જેણે ખાધાં એ અડધા પાછા કાઢે!"', en: 'Put on chai, laugh it off, and call a truce to share the last two.' },
        cash: 0,
        mood: 10,
        bond: 12,
        reply: { gu: 'બધા ખડખડાટ હસી પડ્યા અને પ્રતીકે છુપાવેલું નવું અથાણું કાઢી આપ્યું!', en: 'Everyone cracks up, and Pratik pulls out a secret jar of chhundo to share!' }
      },
      {
        t: { gu: 'ફ્રિજ પર "જીગોનો થેપલા ઝોન" એવું મોટું લોક-સ્ટીકર ચોંટાડી દઉં.', en: 'Slap a bright "JIGO THEPLA ZONE — DO NOT TOUCH" label across the pantry.' },
        cash: -5,
        mood: -4,
        bond: -6,
        reply: { gu: 'રૂમમેટ્સ થોડા ચુપ થઈ ગયા, પણ તારા નાસ્તાને હવે કોઈ અડતું નથી.', en: 'The house goes quiet for an hour, though nobody touches your snacks again.' }
      },
      {
        t: { gu: 'બધા માટે ઈન્ડિયન સ્ટોરમાંથી ગરમ સમોસા લઈ આવું.', en: 'Swing by the Indian grocery and bring back hot samosas for everyone.' },
        cash: -22,
        mood: 15,
        bond: 15,
        reply: { gu: 'આખું ઘર "જીગો ઝિંદાબાદ" બોલી ઉઠ્યું! બદલામાં કાલે ડિનર તારા વગર બની જશે.', en: 'The whole house cheers! You are officially off dish duty for three days.' }
      }
    ]
  },
  {
    id: 'thermostat_war',
    text: {
      gu: 'ઘરમાં થર્મોસ્ટેટ યુદ્ધ ફાટી નીકળ્યું છે! અડધા લોકોને ૨૪°C જોઈએ છે અને બાકીના બિલ જોઈને ૧૮°C પર અડગ છે.',
      en: 'Thermostat war! Half the house wants 24°C tropical bliss while the budget squad insists on 18°C.'
    },
    choices: [
      {
        t: { gu: 'બધાને સમજાવી ૨૦.૫°C પર સંમતિ કરાવું અને મોજાં પહેરવાની સલાહ આપું.', en: 'Broker a 20.5°C peace treaty plus wool socks for all.' },
        cash: 0,
        mood: 6,
        bond: 10,
        reply: { gu: 'મામલો શાંત પડ્યો! બિલ પણ કાબૂમાં અને હાથ પણ નથી થીજતા.', en: 'Peace restored—the bill stays sane and nobody’s nose freezes.' }
      },
      {
        t: { gu: 'મારા રૂમ માટે ૨૫ ડોલરનું નાનું હીટર લઈ આવું અને મુખ્ય હીટ ઓછી રાખું.', en: 'Buy a $25 personal space heater for my room and drop the main dial.' },
        cash: -25,
        mood: 8,
        bond: 4,
        reply: { gu: 'મારો રૂમ તો ઉનાળો બની ગયો! પણ બીજા રૂમવાળા શિયાળામાં ઠૂંઠવાય છે.', en: 'Your bedroom turns into tropical Goa while the hallway stays crisp.' }
      },
      {
        t: { gu: 'રાત્રે ચૂપચાપ ૨૪°C કરી દઉં — કોને ખબર પડવાની છે!', en: 'Sneak it up to 24°C at midnight when everyone is asleep.' },
        cash: -45,
        mood: 10,
        bond: -10,
        reply: { gu: 'રાતે તો મસ્ત ઊંઘ આવી, પણ મહિનાના અંતે પાવર બિલ જોઈ બધાનો પારો ચડી ગયો!', en: 'Great sleep, until the $45 extra power charge hits the group chat.' }
      }
    ]
  },
  {
    id: 'shovelling_turn',
    text: {
      gu: 'રાત્રે એક ફૂટ બરફ પડ્યો છે અને સવારે પાવડો ઉપાડવા બાબતે બધા એકબીજા સામે જોઈ રહ્યા છે.',
      en: 'A foot of snow dumped overnight, and everyone is staring awkwardly at the front-door shovel.'
    },
    choices: [
      {
        t: { gu: 'પેલા જ કેપ્સ-ટોપી પહેરી હું અડધો ફૂટપાથ સાફ કરવા નીકળી પડું.', en: 'Pull on my toque first and start clearing the walkway.' },
        cash: 0,
        mood: 8,
        bond: 14,
        reply: { gu: 'તું બહાર ગયો કે તરત બે રૂમમેટ શરમાઈને બીજા પાવડા સાથે મદદ કરવા આવી ગયા!', en: 'Seeing you out there, two roommates rush out with spare shovels in five minutes.' }
      },
      {
        t: { gu: 'બાજુના છોકરાને ૨૦ ડોલર આપી આખો ડ્રાઈવવે સાફ કરાવી દઉં.', en: 'Pay the neighbour’s teen $20 to shovel the whole driveway.' },
        cash: -20,
        mood: 12,
        bond: 5,
        reply: { gu: 'બધાએ બારીમાંથી ગરમ ચા પીતાં-પીતાં સાફ થતો રસ્તો જોયો!', en: 'Everyone watches a spotless path appear while sipping hot chai indoors.' }
      },
      {
        t: { gu: 'સાંજે આવીને કરીશું કહીને ચાલતો થઈ જાઉં.', en: 'Say I will get it tonight and hop over the snowbank.' },
        cash: 0,
        mood: -5,
        bond: -12,
        reply: { gu: 'સાંજ સુધી બરફ જામીને પથ્થર થઈ ગયો અને રૂમમેટ્સના મોઢા ચડેલા રહ્યા.', en: 'By evening the drift froze solid, and the roommates are definitely salty.' }
      }
    ]
  },
  {
    id: 'wifi_password',
    text: {
      gu: 'સવારે ઉઠતાં જ ખબર પડી કે કોઈએ વાઈફાઈનું નામ બદલીને "PaiseAapo_PachiInternet" રાખી દીધું છે!',
      en: 'Someone changed the house Wi-Fi name to "PayRentFirst_NoFreeBytes" and locked the router!'
    },
    choices: [
      {
        t: { gu: 'બિલનો બાકી હિસ્સો તરત ચૂકવી દઉં અને પાસવર્ડ સરખું કરાવું.', en: 'Settle my overdue bill share right away and get the router back online.' },
        cash: -35,
        mood: 6,
        bond: 10,
        reply: { gu: 'વાઈફાઈ પાછું ચાલુ થયું અને ઘરમાં વડોદરાના વિડીયો કોલની ગુંજ આવી!', en: 'Wi-Fi comes right back and group calls are booming again.' }
      },
      {
        t: { gu: 'રાઉટરનું રીસેટ બટન દબાવીને પાછું ડિફોલ્ટ સેટ કરી દઉં.', en: 'Factory-reset the router with a paperclip and restore the old password.' },
        cash: 0,
        mood: 4,
        bond: -8,
        reply: { gu: 'નેટ તો ચાલ્યું, પણ જેણે બિલ ભર્યું’તું એ હજી ગુસ્સામાં છે.', en: 'Internet works again, though whoever paid the bill is glaring at you.' }
      }
    ]
  },
  {
    id: 'loud_garba',
    text: {
      gu: 'શુક્રવાર રાત્રે તારા મનમાં જોરદાર ગરબા પ્રેક્ટિસ કરવાનો ઉમંગ જાગ્યો છે — સ્પીકર ફુલ વોલ્યુમ પર છે!',
      en: 'Friday night hits and you crank up full-volume garba tracks in the living room!'
    },
    choices: [
      {
        t: { gu: 'બધા રૂમમેટ્સને તાલી અને દાંડિયા શીખવું — ૨૦ મિનિટ મિની નવરાત્રિ!', en: 'Teach every roommate the three-clap step—20-minute living-room Navratri!' },
        cash: 0,
        mood: 18,
        bond: 15,
        reply: { gu: 'તુન્ડે, માર્કો અને ઓલેના એવા ઘૂમ્યા કે બાજુવાળા પડોશી પણ તાળી પાડવા આવ્યા!', en: 'Tunde, Marco, and Olena nail the spins—even the neighbour applauds!' }
      },
      {
        t: { gu: 'રાત્રે ૧૦ વાગ્યા પછી હેડફોન લગાવી ધીમેથી પ્રેક્ટિસ કરું.', en: 'Switch to headphones after 10 PM so nobody loses sleep.' },
        cash: 0,
        mood: 8,
        bond: 8,
        reply: { gu: 'બધા ખુશ — બીજા દિવસે સવારે કોફી ટેબલ પર તારા વખાણ થયા!', en: 'Considerate move—everyone thanks you over morning coffee.' }
      },
      {
        t: { gu: 'રાત્રે ૧૨ વાગ્યા સુધી ઢોલ-શરણાઈ ફુલ ચાલુ રાખું!', en: 'Keep the dhol bass thumping past midnight!' },
        cash: 0,
        mood: 12,
        bond: -15,
        reply: { gu: 'મજા તો આવી, પણ પડોશીએ દીવાલ પર થપથપાવીને પોલીસ બોલાવવાની ધમકી આપી.', en: 'Epic solo dance, until the neighbour bangs on the wall and threatens a noise ticket.' }
      }
    ]
  },
  {
    id: 'breaker_trips',
    text: {
      gu: 'એક સાથે એર ફ્રાયર, માઈક્રોવેવ, ચાનું ઈન્ડક્શન અને બે હીટર ચાલુ થયા — ધડામ! આખા ઘરની લાઈટ જતી રહી!',
      en: 'Air fryer, microwave, kettle, and two space heaters ran at once—SNAP! The main breaker tripped!'
    },
    choices: [
      {
        t: { gu: 'ફોનની ટોર્ચ લઈ બેઝમેન્ટમાં જઈ, સાચો બ્રેકર શોધી પાછો ચાલુ કરું.', en: 'Grab my phone flashlight, head to the basement panel, and flip the tripped breaker.' },
        cash: 0,
        mood: 5,
        bond: 10,
        reply: { gu: 'પાવર પાછો આવ્યો અને હવે બધા વારાફરતી રસોઈ બનાવે છે.', en: 'Power returns, and everyone agrees to stagger the air fryer and kettle.' }
      },
      {
        t: { gu: 'ડરીને ઈલેક્ટ્રિશિયનને ઈમરજન્સી કોલ કરી દઉં.', en: 'Panic and call an after-hours electrician immediately.' },
        cash: -85,
        mood: -8,
        bond: -4,
        reply: { gu: 'ઈલેક્ટ્રિશિયને આવીને એક જ સ્વિચ દબાવી અને ૮૫ ડોલરનું બિલ પકડાવ્યું!', en: 'He flipped one single switch and handed over an $85 invoice.' }
      }
    ]
  },
  {
    id: 'power_bill_shock',
    text: {
      gu: 'જાન્યુઆરી મહિનાનું SaskPower બિલ ખોલ્યું કે બધાના હાથમાંથી ચાનો કપ છટકી ગયો — સામાન્ય કરતાં બમણું આવ્યું છે!',
      en: 'The January SaskPower bill arrives at double the normal amount—everyone drops their mugs!'
    },
    choices: [
      {
        t: { gu: 'બધા સરખે ભાગે વધારાના પૈસા કાઢી બારીઓ પર વિન્ટર પ્લાસ્ટિક સીલ લગાવીએ.', en: 'Split the spike fairly and buy window insulation film so it never happens again.' },
        cash: -55,
        mood: -4,
        bond: 10,
        reply: { gu: 'બારીએ પ્લાસ્ટિક લગાવ્યા પછી ઘરમાં ગરમી મસ્ત ટકી રહી!', en: 'After sealing the drafty frames, the house stays noticeably warmer.' }
      },
      {
        t: { gu: 'મારો હિસ્સો ઓછો ગણવા દલીલ કરું કે હું તો આખો દિવસ બહાર હોઉં છું.', en: 'Argue I should pay less because I am out working all day.' },
        cash: -30,
        mood: -10,
        bond: -12,
        reply: { gu: '૨૫ ડોલર તો બચ્યા, પણ આખું અઠવાડિયું કોઈ સીધું બોલ્યું નહીં.', en: 'Saved $25, though the kitchen goes frosty for a full week.' }
      }
    ]
  },
  {
    id: 'diwali_party',
    text: {
      gu: 'ઘરમાં નાની દિવાળી પાર્ટી રાખવાનો પ્લાન છે — ગુલાબજાંબુ, રંગોળી અને આખા ફ્લોરના દોસ્તો!',
      en: 'Time to throw a house Diwali party—gulab jamun, rangoli, and friends from across Regina!'
    },
    choices: [
      {
        t: { gu: 'મોટા દિલથી બધા માટે મીઠાઈ અને ગરમ મસાલા ચાની વ્યવસ્થા કરું.', en: 'Go all-in with homemade sweets, LED diyas, and spiced chai for the crew.' },
        cash: -45,
        mood: 20,
        bond: 15,
        reply: { gu: 'યાદગાર સાંજ! બધાએ એકબીજાના શહેરની વાર્તાઓ કહી અને ફોટા મમ્મીને મોકલ્યા!', en: 'Unforgettable night! Everyone swaps stories and sends Mom the happiest group photo.' }
      },
      {
        t: { gu: 'બધા પાસેથી ૧૦-૧૦ ડોલર ફાળો લઈ પોટલક (દરેક એક ડિશ લાવે) રાખું.', en: 'Host a potluck where every friend brings one dish and a $10 chip-in.' },
        cash: -10,
        mood: 15,
        bond: 12,
        reply: { gu: 'ટેબલ પર થેપલા, જોલોફ, લુમ્પિયા અને હની કેક — મિની વર્લ્ડ ફેસ્ટિવલ બની ગયો!', en: 'Thepla, jollof, lumpia, and honey cake—an instant international feast!' }
      },
      {
        t: { gu: 'માત્ર એક દીવો પ્રગટાવી શાંતિથી મોબાઈલ પર વડોદરા વાત કરી લઉં.', en: 'Light one quiet LED candle and call Vadodara from my room.' },
        cash: 0,
        mood: 4,
        bond: -2,
        reply: { gu: 'મમ્મીનો અવાજ સાંભળી દિલ હલકું થયું, પણ ઘર થોડું ખાલી લાગ્યું.', en: 'Hearing Mom brings peace, though the living room feels a bit quiet.' }
      }
    ]
  },
  {
    id: 'frozen_pipes',
    text: {
      gu: 'સવારે -૪૧ ડિગ્રીમાં કિચનનો નળ ખોલ્યો તો પાણી જ નથી આવતું — પાઈપ જામી ગઈ લાગે છે!',
      en: 'At -41°C outside, you turn the kitchen tap and nothing comes out—a pipe might be freezing!'
    },
    choices: [
      {
        t: { gu: 'તરત મકાનમાલિકને ફોન કરી, કેબિનેટ ખોલી હેર ડ્રાયરથી નરમ ગરમી આપું.', en: 'Alert the landlord right away, open the cabinet, and gently warm the pipe with a hairdryer.' },
        cash: 0,
        mood: 6,
        bond: 12,
        reply: { gu: '૧૫ મિનિટમાં પાણી ધીમે-ધીમે ચાલુ થયું — મકાનમાલિકે તારી સમજદારીના વખાણ કર્યા!', en: 'Water trickles back in 15 minutes—the landlord actually thanks you for preventing a burst!' }
      },
      {
        t: { gu: 'પાઈપ પર ઉકળતું પાણી રેડીને ફટાફટ પીગળાવવા જાઉં.', en: 'Pour a kettle of boiling water straight onto the frozen copper pipe.' },
        cash: -90,
        mood: -18,
        bond: -10,
        reply: { gu: 'તાપમાનના આઘાતથી જોઈન્ટ લીક થયો અને પ્લમ્બરના બિલનો હિસ્સો ભરવો પડ્યો!', en: 'Thermal shock cracks a joint—cleanup duty and a nasty plumbing fee follow.' }
      }
    ]
  },
  {
    id: 'parents_visiting',
    text: {
      gu: 'એક રૂમમેટના મમ્મી-પપ્પા અચાનક ઘર જોવા આવી રહ્યા છે, અને લિવિંગ રૂમમાં સોફા પર મોજાંનો પહાડ પડ્યો છે!',
      en: 'A roommate’s parents are arriving in 20 minutes, and the living room sofa is buried under socks and pizza boxes!'
    },
    choices: [
      {
        t: { gu: '૧૫ મિનિટનું ફાસ્ટ ક્લીન-અપ મિશન શરૂ કરી, બધાને ચા પીરસવાની તૈયારી કરું.', en: 'Lead a 15-minute blitz cleanup and put a fresh kettle on for the guests.' },
        cash: -10,
        mood: 10,
        bond: 15,
        reply: { gu: 'મમ્મી-પપ્પાએ ઘરની ચોખ્ખાઈ જોઈને જીગોને ખાસ આશીર્વાદ અને મીઠાઈ આપી!', en: 'The parents are amazed at how tidy the place is and leave extra homemade treats!' }
      },
      {
        t: { gu: 'બધો કચરો મારા કબાટમાં ઠૂંસીને સોફા સાફ કરી દઉં.', en: 'Shove every stray sock and box into the hallway closet and close it tight.' },
        cash: 0,
        mood: 4,
        bond: 4,
        reply: { gu: 'સોફો તો ચમક્યો, પણ પછી કોઈએ કબાટ ખોલ્યું ત્યારે મોજાંનો ધોધ પડ્યો!', en: 'Sofa looks spotless until someone opens the coat closet for their jacket.' }
      }
    ]
  },
  {
    id: 'smoke_alarm_tadka',
    text: {
      gu: 'તેલમાં રાઈ, હિંગ અને લાલ મરચાનો જોરદાર વઘાર મૂક્યો કે તરત જ છતનું સ્મોક એલાર્મ ટીં-ટીં-ટીં ચીસો પાડવા લાગ્યું!',
      en: 'You drop mustard seeds and chili into hot oil for tadka—BEEP BEEP BEEP! The hallway smoke detector goes wild!'
    },
    choices: [
      {
        t: { gu: 'વિન્ડો થોડી ખોલી, ટુવાલ ફેરવી ધુમાડો હટાવું અને બધાને દાળ ખવડાવું.', en: 'Crack the window, wave a towel by the sensor, and serve hot dal to apologize.' },
        cash: 0,
        mood: 10,
        bond: 8,
        reply: { gu: 'એલાર્મ બંધ થયું અને દાળના પહેલા ચમચે જ બધાની ફરિયાદ ઓગળી ગઈ!', en: 'Alarm stops and one spoonful of your tadka dal wins over the entire house.' }
      },
      {
        t: { gu: 'ખુરશી પર ચડીને સેન્સરની બેટરી કાઢી નાખું.', en: 'Stand on a chair and pull the battery right out of the detector.' },
        cash: -30,
        mood: -10,
        bond: -12,
        reply: { gu: 'માર્કોએ તરત ના પાડી અને સેફ્ટી ચેકનો નાનો દંડ લાગ્યો.', en: 'Marco immediately calls it unsafe and landlord safety check fines the house.' }
      }
    ]
  },
  {
    id: 'mystery_tiffin',
    text: {
      gu: 'ફ્રિજના સૌથી પાછળના ખૂણામાં એક એવું પ્લાસ્ટિક બોક્સ મળ્યું છે જેને કોઈ ૩ અઠવાડિયાથી ઓળખતું નથી!',
      en: 'Deep in the back of the fridge sits a mystery container nobody claims—it might be forming its own civilization.'
    },
    choices: [
      {
        t: { gu: 'ગ્લોવ્ઝ પહેરી, બોક્સ ખાલી કરી, ધોઈને ફ્રિજ સાફ કરી દઉં.', en: 'Put on gloves, toss the science project, wash the box, and wipe the shelf.' },
        cash: 0,
        mood: 6,
        bond: 12,
        reply: { gu: 'આખા ઘરે રાહતનો શ્વાસ લીધો — ફ્રિજ ખોલતી વખતે હવે નાક બંધ નથી કરવું પડતું!', en: 'Everyone breathes easy again—no more holding your breath at the fridge door!' }
      },
      {
        t: { gu: 'બોક્સ પર કાગળ મૂકી દઉં "અડશો નહીં — મારું પ્રયોગશાળા પ્રોજેક્ટ".', en: 'Tape a note on it: "School Biology Project — Do Not Open."' },
        cash: 0,
        mood: 5,
        bond: -8,
        reply: { gu: 'સસ્તો હ્યુમર તો ચાલ્યો, પણ ફ્રિજની દુર્ગંધ હજી ત્યાં જ છે!', en: 'Good laugh for five minutes, yet the smell lingers for another week.' }
      }
    ]
  },
  {
    id: 'block_heater_cord',
    text: {
      gu: 'સવારે જોયું તો કોઈએ તારી ગાડીનું બ્લોક હીટર એક્સટેન્શન કોર્ડ ખેંચીને પોતાના રૂમના ગેમિંગ પીસીમાં લગાવી દીધું છે!',
      en: 'Someone unplugged your car’s block heater cord overnight to use the extension cable indoors!'
    },
    choices: [
      {
        t: { gu: 'દોડતા જઈને એક્સ્ટ્રા આઉટડોર કોર્ડ લઈ આવું અને બે રંગના ટેગ લગાવી દઉં.', en: 'Grab an extra outdoor-rated cord from hardware and colour-tag both plugs.' },
        cash: -18,
        mood: 4,
        bond: 8,
        reply: { gu: 'હવે ગાડી પણ સ્ટાર્ટ થાય છે અને કોઈનો કોર્ડ પણ નથી ખેંચાતો!', en: 'Engine starts smooth at -32°C and no more cord tug-of-war.' }
      },
      {
        t: { gu: 'બધાને ગ્રુપમાં કડક મેસેજ લખી દઉં કે ઠંડીમાં આ મજાક નથી!', en: 'Send a stern group chat warning that unplugging a block heater in -30°C is no joke.' },
        cash: 0,
        mood: -8,
        bond: -5,
        reply: { gu: 'જવાબદાર રૂમમેટે તરત સોરી કહી કોર્ડ પાછો લગાવી દીધો.', en: 'The culprit apologizes fast and promises never to touch the outdoor plug again.' }
      }
    ]
  },
  {
    id: 'snowed_in_game_night',
    text: {
      gu: 'બહાર એટલું જોરદાર બ્લિઝાર્ડ છે કે બસો બંધ થઈ ગઈ છે — આખું ઘર આજે અંદર જ ફસાયું છે!',
      en: 'A full Saskatchewan blizzard shuts down transit—everyone is snowed in together all evening!'
    },
    choices: [
      {
        t: { gu: 'કેરમ/તાશ કાઢીને ચા, ભજિયા અને ગાજરના હલવા સાથે ટુર્નામેન્ટ શરૂ કરું.', en: 'Break out cards and carrom with hot pakoras and chai for an all-night tournament.' },
        cash: -15,
        mood: 20,
        bond: 15,
        reply: { gu: 'બ્લિઝાર્ડની ખબર પણ ન પડી! જીગો કેરમ ચેમ્પિયન જાહેર થયો!', en: 'You forgot the storm completely—Jigo wins the house carrom crown!' }
      },
      {
        t: { gu: 'જૂની ગુજરાતી અને બોલિવૂડ કોમેડી ફિલ્મ પ્રોજેક્ટર/ટીવી પર ચલાવીએ.', en: 'Put on a classic comedy movie marathon with salted popcorn.' },
        cash: -8,
        mood: 14,
        bond: 10,
        reply: { gu: 'અડધી કોમેડી અંગ્રેજી સબટાઈટલથી સમજાવી — બધા પેટ પકડીને હસ્યા!', en: 'Translating Gujarati punchlines on the fly gets the whole couch howling.' }
      }
    ]
  },
  {
    id: 'milk_and_groceries',
    text: {
      gu: 'ચા બનાવવા ફ્રિજ ખોલ્યું તો છેલ્લું ટીપું દૂધ પણ કોઈ કોર્નફ્લેક્સમાં વાપરી ગયું છે અને ખાલી ડબ્બો પાછો ફ્રિજમાં મૂક્યો છે!',
      en: 'You reach for milk for morning chai—only to find an empty carton sitting neatly back inside the fridge!'
    },
    choices: [
      {
        t: { gu: 'કાળી ચા કે આદુ-તુલસીનો ઉકાળો બનાવી લઉં અને કોમન ગ્રોસરી લિસ્ટ ફ્રિજ પર ચોંટાડું.', en: 'Brew black masala tea and start a shared fridge whiteboard for items running low.' },
        cash: 0,
        mood: 6,
        bond: 10,
        reply: { gu: 'વાહ, વ્હાઈટબોર્ડ આઈડિયા મસ્ત ચાલ્યો — બીજા દિવસે બે બોટલ દૂધ આવી ગયું!', en: 'The fridge whiteboard works magic—two fresh jugs show up by next evening.' }
      },
      {
        t: { gu: 'દુકાન સુધી ઠંડીમાં ચાલીને મારું અલગ દૂધ અને બિસ્કિટ લાવું.', en: 'Trudge through the snow to buy my own milk and stash it in a corner.' },
        cash: -9,
        mood: -4,
        bond: -4,
        reply: { gu: 'ચા તો મળી, પણ ફ્રિજ પર બે નામવાળા ડબ્બા જોઈ વાતાવરણ થોડું ઓફિસ જેવું થઈ ગયું.', en: 'You got your chai, though labelling cartons makes the kitchen feel stiff.' }
      }
    ]
  },
  {
    id: 'rent_inspection',
    text: {
      gu: 'મકાનમાલિકે કાલે સવારે ૧૦ વાગ્યે ૨૪ કલાકની નોટિસ સાથે સેફ્ટી અને હીટિંગ ઈન્સ્પેક્શન માટે આવવાનો મેસેજ મોકલ્યો છે!',
      en: 'The landlord texted a 24-hour notice for a morning heating and smoke-alarm inspection!'
    },
    choices: [
      {
        t: { gu: 'બધા ભેગા મળી કચરો ફેંકી, વેક્યુમ કરી ઘરને એકદમ ચકાચક બનાવી દઈએ.', en: 'Rally everyone for a quick sweep, vacuum, and clear all hallway exits.' },
        cash: 0,
        mood: 8,
        bond: 14,
        reply: { gu: 'મકાનમાલિક ખુશ થઈ ગયા અને આ વર્ષે ભાડું ન વધારવાનું વચન આપી ગયા!', en: 'The landlord is impressed and promises no rent bump at renewal!' }
      },
      {
        t: { gu: 'ફક્ત મારો પોતાનો ખૂણો સાફ કરું, કોમન એરિયાની જવાબદારી મારી એકલાની નથી.', en: 'Only tidy my bedroom corner—common areas are everyone else’s problem.' },
        cash: 0,
        mood: -6,
        bond: -10,
        reply: { gu: 'મકાનમાલિકે હોલવેની હાલત જોઈ ક્લીનિંગ નોટિસ થમાવી દીધી!', en: 'The landlord leaves a warning notice over the messy hallway.' }
      }
    ]
  }
];

export const MESSAGES = [
  {
    from: { gu: 'મમ્મી (વડોદરા)', en: 'Mom (Vadodara)' },
    when: 'morning',
    text: { gu: 'ગુડ મોર્નિંગ જીગો! ત્યાં કેનેડામાં -૩૦ છે એવું ટીવીમાં જોયું, બે સ્વેટર અને ટોપી પહેર્યા વગર ઘરની બહાર પગ ન મૂકતો હો!', en: 'Good morning Jigo! Saw -30 on TV for Canada—do not step outside without two sweaters and your wool cap!' }
  },
  {
    from: { gu: 'હેતલબેન', en: 'Hetalben' },
    when: 'morning',
    text: { gu: 'ચા પી લીધી બકા? આજે શિયાળાની સવાર એકદમ ચોખ્ખી છે, રસ્તા પર બ્લેક આઈસ સાચવીને નીકળજે.', en: 'Had your chai, buddy? Crisp winter morning today—watch for black ice on the turns.' }
  },
  {
    from: { gu: 'ધ્રુવિલ', en: 'Dhruvil' },
    when: 'morning',
    text: { gu: 'ભાઈ જલ્દી ઉઠજે, કેમ્પસમાં આજે ફ્રી પિઝા કે ભજિયા સ્ટોલ છે કે શું? મને મેસેજ કરજે!', en: 'Wake up bro, heard anything about free snacks at campus today? Ping me!' }
  },
  {
    from: { gu: 'ચંપામાસી', en: 'Champakmasi' },
    when: 'evening',
    text: { gu: 'જીગો દીકરા, લારી બંધ કરું છું. વઘારેલા મમરા વધ્યા છે, રસ્તે નીકળે તો ડબ્બો લેતો જજે!', en: 'Closing the chai stall, Jigo. Got extra spiced murmura left—swing by and grab a box!' }
  },
  {
    from: { gu: 'પ્રતીક (રૂમમેટ)', en: 'Pratik (Roommate)' },
    when: 'evening',
    text: { gu: 'આજે સાંજે રસોઈમાં ખીચડી-કઢી બનાવી છે, આવતી વખતે દહીંનું ડબલું લેતો આવજે ને.', en: 'Made khichdi-kadhi for dinner tonight—grab a tub of yogurt on your way home.' }
  },
  {
    from: { gu: 'મકાનમાલિક', en: 'Landlord' },
    when: 'rentdue',
    text: { gu: 'હેલો જીગો, પહેલી તારીખ આવી ગઈ છે. આ મહિનાનું ભાડું આજે સાંજ સુધીમાં મોકલી આપવા વિનંતી.', en: 'Hi Jigo, it is the first of the month. Friendly reminder that rent is due by tonight.' }
  },
  {
    from: { gu: 'પ્રતીક (રૂમમેટ)', en: 'Pratik (Roommate)' },
    when: 'rentdue',
    text: { gu: 'ભઈ, ભાડાની તારીખ આવી ગઈ છે! બધાએ ઈ-ટ્રાન્સફર કરી દીધું છે, તારું બાકી છે.', en: 'Bro, rent day! Everyone else sent their e-Transfer—just waiting on yours.' }
  },
  {
    from: { gu: 'મકાનમાલિક', en: 'Landlord' },
    when: 'late',
    text: { gu: 'જીગો, ભાડું હજી જમા થયું નથી. પ્લીઝ આજે જ પતાવો નહીં તો લેટ નોટિસ મોકલવી પડશે.', en: 'Jigo, rent still has not come through. Please settle today before we issue a late notice.' }
  },
  {
    from: { gu: 'મમ્મી (વડોદરા)', en: 'Mom (Vadodara)' },
    when: 'late',
    text: { gu: 'બેટા, ચિંતા થાય છે — બધું બરાબર છે ને? ભાડામાં કે ખાવામાં તકલીફ હોય તો શરમાયા વગર કહેજે.', en: 'Son, checking in—is everything okay? Do not hide it if rent or groceries are tight.' }
  },
  {
    from: { gu: 'HR ટીમ', en: 'Hiring Manager' },
    when: 'hired',
    text: { gu: 'અભિનંદન જીગો! તમારું ઈન્ટરવ્યુ અમને ખૂબ ગમ્યું. આવતી શિફ્ટથી તમારી નોકરી પાક્કી! વેલકમ ટુ ધ ટીમ.', en: 'Congrats Jigo! Great interview—you are officially hired! Check your schedule for shift one.' }
  },
  {
    from: { gu: 'મમ્મી (વડોદરા)', en: 'Mom (Vadodara)' },
    when: 'hired',
    text: { gu: 'વાહ મારો દીકરો!! પપ્પા હમણાં જ અડધી સોસાયટીમાં પેંડા વહેંચવા નીકળ્યા છે! પહેલી સેલેરીથી મંદિરમાં પ્રસાદ ધરાવજે.', en: 'Bravo my son!! Dad already went out distributing pedas in the society! Celebrate your first paycheque well.' }
  },
  {
    from: { gu: 'ધ્રુવિલ', en: 'Dhruvil' },
    when: 'hired',
    text: { gu: 'પાર્ટી ક્યારે છે બોસ?! નવી નોકરીના ખુશીમાં આજે સાંજે ચા અને સમોસા તારા તરફથી!', en: 'When is the treat, boss?! New job means chai and samosas on you tonight!' }
  },
  {
    from: { gu: 'રિક્રુટમેન્ટ ડેસ્ક', en: 'Recruitment Desk' },
    when: 'rejected',
    text: { gu: 'આભાર જીગો. આ વખતે અમે બીજા ઉમેદવાર સાથે આગળ વધ્યા છીએ, પણ હિંમત ન હારશો — ફરી એપ્લાય કરજો.', en: 'Thanks for interviewing, Jigo. We went with another applicant this round—keep polishing and apply again!' }
  },
  {
    from: { gu: 'ભૂપતકાકા', en: 'Bhupat Kaka' },
    when: 'rejected',
    text: { gu: 'અરે બકા, એક નાની નોકરી ગઈ તો શું થયું? વડોદરાના છોકરાઓ એમ થોડા હારી જાય! ચા પીને ફરી જા!', en: 'Hey buddy, one rejection is nothing! Vadodara kids do not fold that easy—have chai and go again!' }
  },
  {
    from: { gu: 'બેંક એલર્ટ', en: 'Bank Alert' },
    when: 'broke',
    text: { gu: 'તમારું બેલેન્સ અત્યંત ઓછું છે. બિલ અને ભાડા પહેલાં તાત્કાલિક કામ કે ડિલિવરી શિફ્ટ પકડવાની સલાહ છે.', en: 'Low balance alert: funds are critically low. Grab a shift or delivery run before bills hit.' }
  },
  {
    from: { gu: 'મમ્મી (વડોદરા)', en: 'Mom (Vadodara)' },
    when: 'broke',
    text: { gu: 'જીગો, બહારના પીઝા-બર્ગર બંધ કરીને ઘરે દાળ-ભાત બનાવજે — પૈસા પણ બચે અને તબિયત પણ રહે!', en: 'Jigo, skip pricey takeout and cook simple dal-rice at home—saves cash and keeps you strong!' }
  },
  {
    from: { gu: 'ધ્રુવિલ', en: 'Dhruvil' },
    when: 'broke',
    text: { gu: 'ખિસ્સું ખાલી છે ને? ચાલ મારા હોસ્ટેલ મેસમાં એક થાળીમાંથી બે જણા ખાઈ લઈશું, ચિંતા ન કર.', en: 'Running dry? Swing by my place, we will split a giant plate of khichdi—no stress.' }
  },
  {
    from: { gu: 'પ્રતીક (રૂમમેટ)', en: 'Pratik (Roommate)' },
    when: 'rich',
    text: { gu: 'ઓહો શેઠ જીગો! બેંક બેલેન્સ જોરદાર ઉછળ્યું છે ને કાંઈ — હવે તો વન-બેડ ફ્લેટ કે નવી ગાડી જોવાની?', en: 'Look at Seth Jigo! Account balance is glowing—shopping for a solo loft or new wheels?' }
  },
  {
    from: { gu: 'મમ્મી (વડોદરા)', en: 'Mom (Vadodara)' },
    when: 'rich',
    text: { gu: 'શું વાત છે દીકરા, પપ્પા કહે છે થોડી બચત TFSA માં મૂકજે અને મગજ શાંત રાખજે. ગર્વ છે તારા પર!', en: 'Proud of you, beta! Dad says tuck some savings safely away and stay grounded.' }
  },
  {
    from: { gu: 'ઓલેના (રૂમમેટ)', en: 'Olena (Roommate)' },
    when: 'newhome',
    text: { gu: 'નવા ઘરની ખૂબ ખૂબ શુભેચ્છાઓ જીગો! ગૃહપ્રવેશની ચા ક્યારે રાખે છે?', en: 'Happy new home, Jigo! When are you hosting the housewarming chai?' }
  },
  {
    from: { gu: 'મમ્મી (વડોદરા)', en: 'Mom (Vadodara)' },
    when: 'newhome',
    text: { gu: 'નવા ઘરના ફોટા મોકલજે! પહેલા દૂધ ઉકાળીને રસોડાની શરૂઆત કરજે અને હીટર ચેક કરી લેજે.', en: 'Send photos of the new place! Boil milk on the stove first for good luck and check the heater.' }
  },
  {
    from: { gu: 'વસ્કાના કમ્પ્યુટ ટેક', en: 'Wascana Compute Ops' },
    when: 'compute',
    text: { gu: 'રેક ૪ માં GPU ટેમ્પરેચર સ્ટેબલ છે અને આજનો ટ્રેનિંગ રન ૯૯.૮% અપટાઈમ સાથે ચાલે છે — જોરદાર કામ!', en: 'Rack 4 GPU thermals are green and today’s training run hit 99.8% uptime—sharp work!' }
  },
  {
    from: { gu: 'ધ્રુવિલ', en: 'Dhruvil' },
    when: 'compute',
    text: { gu: 'અલ્યા તું તો AI સર્વર સંભાળતો થઈ ગયો! મારું કોલેજ અસાઈનમેન્ટ પણ એ સુપરકોમ્પ્યુટર પર રન કરાવી દે ને!', en: 'Bro is managing AI supercomputers now! Sneak my college code onto one of those GPUs!' }
  },
  {
    from: { gu: 'હેતલબેન', en: 'Hetalben' },
    when: 'crime',
    text: { gu: 'જીગો, પોલીસ રેડિયો પર તારા જેવા જેકેટવાળાનું વર્ણન સાંભળ્યું... મહેરબાની કરીને સીધો રસ્તો પકડ, બકા!', en: 'Jigo, heard a dispatch matching your coat... please keep your head down and stay out of trouble!' }
  },
  {
    from: { gu: 'ધ્રુવિલ', en: 'Dhruvil' },
    when: 'crime',
    text: { gu: 'ભાઈ, શહેરમાં સાયરન વાગે છે — મેં તને કીધું’તું ખોટા ચક્કરમાં ન પડ, હવે જલ્દી ગાયબ થા!', en: 'Bro, sirens are echoing downtown—stay clear of hot zones and lay low right now!' }
  },
  {
    from: { gu: 'મમ્મી (વડોદરા)', en: 'Mom (Vadodara)' },
    when: 'any',
    text: { gu: 'બેટા, ત્યાંના બધા લોકો સાથે પ્રેમથી રહેજે અને રોજ એક ગ્લાસ ગરમ પાણી પીજે.', en: 'Be kind to everyone around you there, beta, and drink warm water every morning.' }
  },
  {
    from: { gu: 'ચંપામાસી', en: 'Champakmasi' },
    when: 'any',
    text: { gu: 'આજે વિક્ટોરિયા પાર્કમાં હલકો તડકો નીકળ્યો છે, બપોરે આવીને આદુ-ફુદીનાની ચા પી જા!', en: 'A sliver of sun peeked out at Victoria Park—drop by for fresh ginger-mint chai!' }
  },
  {
    from: { gu: 'ભૂપતકાકા', en: 'Bhupat Kaka' },
    when: 'any',
    text: { gu: 'હેંડો જીગો, કાલે સવારે મારા ટ્રકના ટાયર પર હવા ભરાવી આપજે, બદલામાં કાકાના ઢાબાના ભજિયા પાક્કા!', en: 'Hey Jigo, help me check my truck tires tomorrow morning and Kaka’s dhaba pakoras are on me!' }
  },
  {
    from: { gu: 'કોલ (રૂમમેટ)', en: 'Cole (Roommate)' },
    when: 'any',
    text: { gu: 'આજે રાઈડર્સના પ્રેક્ટિસ સેશનમાં ગયો’તો — આ વર્ષે સ્ટેડિયમ ગજાવી દેવાના છીએ!', en: 'Caught Riders practice today—this season is going to shake Mosaic Stadium!' }
  },
  {
    from: { gu: 'તુંડે (રૂમમેટ)', en: 'Tunde (Roommate)' },
    when: 'any',
    text: { gu: 'જીગો, તારા વડોદરાના આઈસ ગોલા અને સસ્કેચવનના બરફમાં શું ફરક છે? અહીં સીરપ નાખવાનું ભૂલી ગયા છે!', en: 'Jigo, difference between Vadodara ice gola and Regina snow? They forgot the mango syrup here!' }
  }
];

export const SUPPORT_CALLS = [
  {
    q: { gu: 'ગ્રાહક કહે છે: "મારા Wi-Fi નું સિગ્નલ બેઝમેન્ટમાં બિલકુલ નથી આવતું, ઉપર બરાબર ચાલે છે."', en: 'Customer: "My Wi-Fi works fine upstairs, but drops to zero in the basement."' },
    a: [
      { t: { gu: 'જવાબ આપીશ કે શિયાળામાં સિગ્નલ બરફ થઈને નીચે બેસી જતું નથી.', en: 'Explain that Wi-Fi waves freeze solid below floor level.' }, ok: false },
      { t: { gu: 'કહીશ કે ફ્લોરમાં કાણું પાડીને કેબલ નીચે ઉતારી દો.', en: 'Tell them to drill a big hole through the living room floor.' }, ok: false },
      { t: { gu: 'રાઉટરનું સ્થાન વચ્ચેના માળે ખસેડવા અથવા મેશ એક્સટેન્ડર વાપરવાની સલાહ આપીશ.', en: 'Suggest centering the router or adding a mesh Wi-Fi pod for basement coverage.' }, ok: true }
    ]
  },
  {
    q: { gu: 'ગ્રાહક કહે છે: "ભૂલથી રોમિંગ પેકેજ વગર યુ.એસ. બોર્ડર પર પહોંચી ગયો ને બિલ વધારે દેખાય છે."', en: 'Customer: "I crossed near the US border without a travel add-on and got roaming charges!"' },
    a: [
      { t: { gu: 'એકાઉન્ટ ચેક કરી, ડેટા રોમિંગ બંધ કરાવીશ અને વન-ટાઈમ ક્રેડિટ/ટ્રાવેલ પાસ વિકલ્પ જોઈશ.', en: 'Review the usage, guide them to toggle off roaming, and check one-time credit or travel pass options.' }, ok: true },
      { t: { gu: 'ફોનને એલ્યુમિનિયમ ફોઈલમાં વીંટાળી દેવા કહીશ.', en: 'Tell them to wrap the phone in kitchen foil next time.' }, ok: false },
      { t: { gu: 'કહીશ કે હવે અમેરિકામાં જ રહી જાઓ એટલે બિલ સસ્તું પડે.', en: 'Advise them to just stay in North Dakota permanently.' }, ok: false }
    ]
  },
  {
    q: { gu: 'કસિનો ગેસ્ટ પૂછે છે: "મારું પ્લેયર્સ રિવોર્ડ કાર્ડ ખોવાઈ ગયું છે, મારા પોઈન્ટ્સ તો જતા નહીં રહે ને?"', en: 'Casino Guest: "I lost my Players Rewards card—did I lose all my points?!"' },
    a: [
      { t: { gu: 'બિલકુલ નહીં! તમારું માન્ય ફોટો ID બતાવો, પોઈન્ટ્સ એકાઉન્ટમાં સુરક્ષિત છે — હમણાં જ નવું કાર્ડ પ્રિન્ટ કરી આપું.', en: 'Not at all! Show valid photo ID—your points stay on your profile and I can print a replacement right away.' }, ok: true },
      { t: { gu: 'હા, જેને કાર્ડ મળ્યું એને બધા પોઈન્ટ્સ ભેટમાં મળી ગયા!', en: 'Yes, whoever picks it up gets your entire balance!' }, ok: false },
      { t: { gu: 'નવા પોઈન્ટ્સ કમાવા ફરીથી ૨૦૦ ડોલર જમા કરાવવા પડશે.', en: 'You have to start from zero with a $200 reset fee.' }, ok: false }
    ]
  },
  {
    q: { gu: 'ગ્રાહક કહે છે: "મારા બિલમાં એક વધારાનો ટીવી સ્પોર્ટ્સ ચેનલ ચાર્જ દેખાય છે જે મેં ચાલુ જ નથી કરાવ્યો."', en: 'Customer: "My monthly bill shows a sports channel add-on I never ordered."' },
    a: [
      { t: { gu: 'કહીશ કે રાઈડર્સની મેચ આવે છે એટલે જોઈ લો ને મફતમાં શું ફરક પડે છે!', en: 'Tell them Riders season is coming anyway so just keep paying for it.' }, ok: false },
      { t: { gu: 'જવાબ આપીશ કે તમારા ઘરની બિલાડીએ રિમોટ દબાવ્યું હશે, અમારી ભૂલ નથી.', en: 'Blame their cat for stepping on the remote and refuse a fix.' }, ok: false },
      { t: { gu: 'ઓર્ડર હિસ્ટ્રી તપાસીશ, અજાણ્યો ચાર્જ હટાવીશ અને બિલિંગ એડજસ્ટમેન્ટ/પિન લોક ગોઠવી આપીશ.', en: 'Audit the order log, remove the unwanted add-on, credit the charge if unauthorized, and set a purchase PIN.' }, ok: true }
    ]
  },
  {
    q: { gu: 'ગ્રાહક ફોન પર કહે છે: "નવો મોબાઈલ લીધો છે, મારું જૂનું નંબર ચાલુ જ રાખવું છે — શું કરવું?"', en: 'Customer: "I bought a new phone and want to keep my exact Saskatchewan phone number."' },
    a: [
      { t: { gu: 'બધા કોન્ટેક્ટ્સને નવો નંબર પોસ્ટકાર્ડથી મોકલવાની સલાહ આપીશ.', en: 'Suggest mailing postcards to everyone with a brand-new number.' }, ok: false },
      { t: { gu: 'નવું સિમ/eSIM એક્ટિવેટ કરી નંબર પોર્ટિંગ પ્રક્રિયા સમજાવીશ — જૂનો નંબર બંધ ન કરવા જણાવીશ.', en: 'Guide them through SIM/eSIM activation and number porting while keeping the old line active until transfer completes.' }, ok: true },
      { t: { gu: 'જૂનો સિમ કાર્ડ કાતરથી કાપીને નવા ફોનમાં નાખવા કહીશ.', en: 'Tell them to trim the old SIM with kitchen scissors to fit.' }, ok: false }
    ]
  },
  {
    q: { gu: 'કસિનો ગેસ્ટ પૂછે છે: "શું હું મારા રૂમમેટના રિવોર્ડ કાર્ડથી ડિનર ડિસ્કાઉન્ટ લઈ શકું?"', en: 'Casino Guest: "Can I use my roommate’s Players card for a dining discount since he is sick?"' },
    a: [
      { t: { gu: 'ચોક્કસ, ખાલી એનો અવાજ કાઢીને સહી કરી દો.', en: 'Sure, just mimic their signature on the slip.' }, ok: false },
      { t: { gu: 'સોરી, નિયમ મુજબ કાર્ડ અને પોઈન્ટ્સ ફક્ત કાર્ડધારક પોતે હાજર હોય અને ID બતાવે ત્યારે જ વપરાય.', en: 'Sorry, program rules require the cardholder to be present with valid ID to redeem perks.' }, ok: true },
      { t: { gu: 'જો મને ૨૦ ટિપ આપો તો ચાલી જશે.', en: 'Slip me $20 and I will look the other way.' }, ok: false }
    ]
  },
  {
    q: { gu: 'ગ્રાહક કહે છે: "મારા ફોનમાં સતત સ્કેમ ટેક્સ્ટ આવે છે કે કેનેડા પોસ્ટનું પાર્સલ અટક્યું છે, લિંક પર ક્લિક કરું?"', en: 'Customer: "I keep getting texts saying a parcel is held and asking for a link click and $3 fee. Is it you?"' },
    a: [
      { t: { gu: 'એ નંબર પર સામે ગાળો લખીને મોકલી દો.', en: 'Reply with your full name and address to confirm.' }, ok: false },
      { t: { gu: 'હા, ફટાફટ તમારો ક્રેડિટ કાર્ડ નંબર નાખી દો.', en: 'Yes, pay the $3 quickly before your box ships back.' }, ok: false },
      { t: { gu: 'ના! એ ફિશિંગ સ્કેમ છે — લિંક પર ક્લિક ન કરશો, મેસેજ 7726 પર ફોરવર્ડ કરી ડિલીટ કરો.', en: 'Do not click! That is phishing—never enter card info; forward the spam text to 7726 and delete it.' }, ok: true }
    ]
  },
  {
    q: { gu: 'ગ્રાહક કહે છે: "મારો ઈન્ટરનેટ સ્પીડ પ્લાન ૧ જીબી છે પણ જૂના લેપટોપમાં માત્ર ૯૦ એમબી આવે છે!"', en: 'Customer: "I pay for 1 Gbps fibre, but my 10-year-old laptop only gets 90 Mbps!"' },
    a: [
      { t: { gu: 'નમ્રતાથી સમજાવીશ કે જૂના વાઈફાઈ કાર્ડ કે ૧૦૦ એમબી કેબલ સ્પીડ મર્યાદિત કરે છે; 5GHz કે નવો એડેપ્ટર ટેસ્ટ કરાવીશ.', en: 'Explain hardware limits kindly (old Wi-Fi card or Cat5 cable) and test on 5GHz or a newer device.' }, ok: true },
      { t: { gu: 'તમારું લેપટોપ કચરામાં નાખી નવું મોડેમ ખરીદવા કહીશ.', en: 'Tell them to throw out the laptop before hanging up.' }, ok: false },
      { t: { gu: 'કહીશ કે ઠંડીમાં ઈલેક્ટ્રોન ધીમા દોડે છે, એપ્રિલમાં ફાસ્ટ થશે.', en: 'Say electrons slow down in winter and speed up in April.' }, ok: false }
    ]
  },
  {
    q: { gu: 'કસિનો શો ટિકિટ ડેસ્ક પર કોઈ ગ્રાહક પૂછે છે: "મારા ફ્રેન્ડ વ્હીલચેર વાપરે છે, સીટની વ્યવસ્થા છે?"', en: 'Guest at Show Desk: "My friend uses a wheelchair—do you have accessible seating for tonight’s show?"' },
    a: [
      { t: { gu: 'જી બિલકુલ! અમારી પાસે એક્સેસિબલ સીટ્સ અને સાથે બેસવાની સીટ ઉપલબ્ધ છે, હમણાં જ બુક કરી આપું.', en: 'Yes, absolutely! Let me book accessible seating plus companion seats right near the level entrance.' }, ok: true },
      { t: { gu: 'પહેલા સીડીઓ ચડી જાવ પછી ઉપર જગ્યા શોધીશું.', en: 'We only have upper balcony stairs tonight, sorry.' }, ok: false },
      { t: { gu: 'દરવાજા બહાર લોબીમાંથી જ શો સાંભળવો પડશે.', en: 'They will have to listen from the lobby speakers.' }, ok: false }
    ]
  },
  {
    q: { gu: 'ગ્રાહક કહે છે: "મારા ઘરમાં ૨ દિવસથી લેન્ડલાઈન અને મોડેમ બંને બંધ છે અને મેં કેબલ ચેક કરી લીધા છે."', en: 'Customer: "My landline and modem have been out for two days even after a full reboot and cord check."' },
    a: [
      { t: { gu: 'આવતા મહિના સુધી રાહ જોવા કહીશ, કદાચ જાતે જ ચાલુ થઈ જાય.', en: 'Ask them to wait till next month to see if it heals itself.' }, ok: false },
      { t: { gu: 'મોડેમને તડકામાં બહાર મૂકી દેવા કહીશ.', en: 'Suggest setting the modem out on the balcony for fresh air.' }, ok: false },
      { t: { gu: 'લાઈન ટેસ્ટ રન કરીશ, એરિયા આઉટેજ ચેક કરીશ અને જરૂર પડે તો ટેક્નિશિયન વિઝિટ શેડ્યૂલ કરીશ.', en: 'Run a remote line test, verify local outages, and book a technician dispatch window immediately.' }, ok: true }
    ]
  },
  {
    q: { gu: 'ગ્રાહક ગુસ્સામાં છે: "મારા ખાતામાંથી ડબલ પેમેન્ટ કપાઈ ગયું છે! અત્યારે જ પૈસા પાછા આપો!"', en: 'Customer (upset): "Your system charged my bank twice this month! Fix this right now!"' },
    a: [
      { t: { gu: 'લાઈન ખરાબ છે એવું નાટક કરીને ફોન મૂકી દઈશ.', en: 'Pretend the call is breaking up and hang up.' }, ok: false },
      { t: { gu: 'માફી માંગી બિલિંગ લેજર ચેક કરીશ; જો ડબલ ચાર્જ હોય તો તરત રિફંડ ટિકિટ અને રેફરન્સ નંબર આપીશ.', en: 'Apologize calmly, verify the duplicate ledger entry, process the refund immediately, and share a reference ID.' }, ok: true },
      { t: { gu: 'કહીશ કે આવતા મહિના માટે એડવાન્સ ગણી લો ને, શું ફરક પડે!', en: 'Tell them to treat it as next month’s advance and relax.' }, ok: false }
    ]
  },
  {
    q: { gu: 'કસિનો ગેસ્ટ પૂછે છે: "મેં હમણાં જ એક ખાવા-પીવાનું પાકીટ ફ્લોર પર પડ્યું જોયું, ક્યાં આપું?"', en: 'Guest: "I just found a wallet near the lobby restrooms—what should I do with it?"' },
    a: [
      { t: { gu: 'મારા ડેસ્ક નીચે મૂકી દો, કોઈ પૂછવા આવે તો જોઈશું.', en: 'Leave it under my stool; I will hold onto it casually.' }, ok: false },
      { t: { gu: 'ખૂબ આભાર! હું એને લોસ્ટ-એન્ડ-ફાઉન્ડ લોગમાં નોંધી સિક્યુરિટીને સોંપું છું જેથી માલિકને સુરક્ષિત મળી જાય.', en: 'Thank you so much! Let us log it immediately with Security Lost & Found so the owner gets it intact.' }, ok: true },
      { t: { gu: 'અંદરથી ચાના પૈસા કાઢીને બાકીનું પાછું મૂકી દો.', en: 'Keep the cash as a finder’s tip and hand me the ID.' }, ok: false }
    ]
  },
  {
    q: { gu: 'ગ્રાહક કહે છે: "હું નવું એપાર્ટમેન્ટ બદલી રહ્યો છું — મારું ઈન્ટરનેટ નવા સરનામે કેવી રીતે ટ્રાન્સફર કરવું?"', en: 'Customer: "I am moving across Regina next Friday—how do I move my internet service?"' },
    a: [
      { t: { gu: 'જૂનું મોડેમ પાછળના ભાડૂતને ભેટ આપી દેવા કહીશ.', en: 'Tell them to leave the rented modem behind as a gift.' }, ok: false },
      { t: { gu: 'વાઈફાઈનું તાર લાંબું કરીને જૂના ઘરથી ખેંચી લાવવા કહીશ.', en: 'Tell them to buy a 4-kilometre extension cord from the old place.' }, ok: false },
      { t: { gu: 'નવું સરનામું અને તારીખ નોંધી સર્વિસ મૂવ-ઓર્ડર બુક કરીશ અને મોડેમ સાથે લઈ જવાનું સમજાવીશ.', en: 'Book a move-service order for their move date, verify availability at the new address, and confirm gear transport.' }, ok: true }
    ]
  },
  {
    q: { gu: 'કસિનો ગેસ્ટ કહે છે: "મારી ગાડીનું પાર્કિંગ ટિકિટ મશીનમાં સ્કેન થતું નથી અને બહાર લાઈન લાગેલી છે."', en: 'Guest: "My parking validation ticket is not scanning at the gate and cars are lined up behind me."' },
    a: [
      { t: { gu: 'શાંતિથી ગેસ્ટ સર્વિસ/સિક્યુરિટીને કોલ કરી ગેટ અપ કરાવીશ અને ટિકિટ મેન્યુઅલી વેલિડેટ કરી આપીશ.', en: 'Stay calm, radio Security to lift the barrier safely, and manually validate their ticket.' }, ok: true },
      { t: { gu: 'કહીશ કે સવાર સુધી પાર્કિંગમાં જ સુઈ જાઓ.', en: 'Tell them to park again and sleep inside till morning.' }, ok: false },
      { t: { gu: 'કહીશ કે બેરિયર તોડીને નીકળી જાઓ, સસ્તું પડશે.', en: 'Suggest driving straight through the wooden gate arm.' }, ok: false }
    ]
  }
];

export const TELLER = [
  {
    q: { gu: 'એક નિયમિત ગ્રાહક પોતાનું માન્ય કેનેડિયન પાસપોર્ટ અને ડેબિટ કાર્ડ બતાવી ૨૦૦ ડોલર ઉપાડવા આવે છે.', en: 'A regular client presents their valid Canadian passport and debit card with PIN to withdraw $200.' },
    ok: true,
    why: { gu: 'સંપૂર્ણ ચકાસણી (ફોટો ID + કાર્ડ + PIN) પૂરી છે — એકદમ સુરક્ષિત અને સામાન્ય ઉપાડ.', en: 'Proper ID, valid card, and PIN verified—clean, standard withdrawal.' }
  },
  {
    q: { gu: 'એક દાદી ગભરાઈને કહે છે: "ફોન પર પોલીસવાળો કહે છે કે પૌત્ર જેલમાં છે, અત્યારે જ $2,500 ના એપલ ગિફ્ટ કાર્ડ કે વાયર મોકલવા છે!"', en: 'A panicked grandmother says a caller claiming to be police demanded $2,500 immediately to bail out her grandson.' },
    ok: false,
    why: { gu: 'આ ક્લાસિક "ગ્રાન્ડપેરેન્ટ સ્કેમ" છે! પોલીસ કે કોર્ટ ક્યારેય તાત્કાલિક વાયર કે ગિફ્ટ કાર્ડ માંગતી નથી — ટ્રાન્ઝેક્શન રોકો.', en: 'Classic emergency/grandparent scam! Police never demand secret wire transfers or gift cards—halt and protect the client.' }
  },
  {
    q: { gu: 'ગ્રાહક પોતાના નામે આવેલો $400 નો સરકારી ટેક્સ-રિફંડ ચેક જમા કરાવવા આવે છે અને ID બતાવે છે.', en: 'A client brings a $400 Government of Canada refund cheque payable to them with matching valid photo ID.' },
    ok: true,
    why: { gu: 'નામ મેચ થાય છે, માન્ય ID છે અને સરકારી ચેક છે — નિયમ મુજબ સ્વીકારી શકાય.', en: 'Payee matches valid government ID and it is a legitimate government cheque—approve deposit.' }
  },
  {
    q: { gu: 'કોઈ અજાણ્યો વ્યક્તિ કહે છે: "મારા મિત્રનું કાર્ડ અને PIN મારી પાસે છે, એ બહાર ગાડીમાં છે — મને $800 આપી દો."', en: 'A stranger presents someone else’s debit card and says, "My buddy gave me his PIN from the parking lot—give me $800."' },
    ok: false,
    why: { gu: 'કાર્ડ અને PIN શેરિંગ નિયમ વિરુદ્ધ છે અને ખાતાધારકની હાજરી કે ફોટો ID વગર રોકડ આપી ન શકાય.', en: 'Third-party debit withdrawal without the account holder present and verified ID is unauthorized—refuse.' }
  },
  {
    q: { gu: 'ગ્રાહક પૂછે છે: "મને ઈન્ટરનેટ પર અજાણ્યા માણસે $3,000 નો ચેક મોકલ્યો છે, એમાંથી $2,000 એને પાછા ઈ-ટ્રાન્સફર કરી દઉં?"', en: 'A client deposits a $3,000 cheque from an online stranger who asked them to e-Transfer $2,000 back immediately.' },
    ok: false,
    why: { gu: 'આ નકલી ચેક સ્કેમ છે! ચેક થોડા દિવસે બાઉન્સ થશે અને ઈ-ટ્રાન્સફરના પૈસા પાછા નહીં આવે — ચેતવણી આપો અને હોલ્ડ રાખો.', en: 'Classic overpayment/fake-cheque scam! The cheque will bounce later while the e-Transfer is irreversible.' }
  },
  {
    q: { gu: 'એક સ્ટુડન્ટ પોતાનું પાસપોર્ટ અને સ્ટડી પરમિટ લાવીને અલગ સેવિંગ્સ ખાતું ખોલાવવા માંગે છે.', en: 'A university student arrives with original passport, study permit, and local address proof to open a savings account.' },
    ok: true,
    why: { gu: 'બધા મૂળ કેનેડિયન KYC ઓળખપત્રો પૂર્ણ છે — ખાતું ખોલવાની પ્રક્રિયા આગળ વધારો.', en: 'Original primary and secondary identification meets Canadian KYC rules—approve.' }
  },
  {
    q: { gu: 'કોઈ વ્યક્તિ બસ પોતાના ફોનના ફોટામાં પાસપોર્ટ બતાવીને $1,500 કેશ ઉપાડવાની જીદ કરે છે.', en: 'Someone shows only a blurry photo of a passport on their phone screen and insists on withdrawing $1,500 cash.' },
    ok: false,
    why: { gu: 'ઓળખ ચકાસણી માટે મૂળ, અસલી અને માન્ય સરકારી ID જ જરૂરી છે — ફોનનો ફોટો માન્ય નથી.', en: 'Photos on a phone are never valid primary ID for cash withdrawals—require physical original ID.' }
  },
  {
    q: { gu: 'ગ્રાહક પોતાના જ ચેકિંગમાંથી પોતાના જ બિઝનેસ સેવિંગ્સમાં $500 ટ્રાન્સફર કરવા માંગે છે, ID ચકાસાયેલું છે.', en: 'A verified client transfers $500 from their personal chequing account into their linked joint household account.' },
    ok: true,
    why: { gu: 'અધિકૃત માલિકનું આંતરિક ટ્રાન્સફર અને સંપૂર્ણ વેરિફિકેશન — મંજૂર.', en: 'Verified owner transferring between linked authorized accounts—approve.' }
  },
  {
    q: { gu: 'એક ગ્રાહક કહે છે: "મેં ક્યારેય ન મળેલા ઓનલાઈન પ્રેમી માટે કસ્ટમ ફી ભરવા $4,000 વાયર મોકલવા છે."', en: 'A client wants to wire $4,000 to an online partner they have never met in person to pay "customs release fees."' },
    ok: false,
    why: { gu: 'આ રોમાન્સ સ્કેમનું સ્પષ્ટ લક્ષણ છે — વિનમ્રતાથી રોકી ફ્રોડ ગાઈડન્સ અને સુપરવાઈઝરની મદદ આપો.', en: 'Clear romance-scam red flags—pause the wire, explain gently, and involve a branch manager.' }
  },
  {
    q: { gu: 'એક ગ્રાહક બિઝનેસ બિલ ચૂકવવા માટે સત્તાવાર બેંક ડ્રાફ્ટ બનાવવા માંગે છે અને પૂરતું બેલેન્સ છે.', en: 'A verified client with cleared funds requests an official bank draft for their apartment security deposit.' },
    ok: true,
    why: { gu: 'ક્લિયર્ડ ફંડ્સ, વેરિફાઈડ ગ્રાહક અને ભાડાની ડિપોઝિટ માટે સુરક્ષિત બેંક ડ્રાફ્ટ — મંજૂર.', en: 'Cleared balance, verified client, and standard landlord deposit draft—approve.' }
  },
  {
    q: { gu: 'કોઈ વ્યક્તિ બિલકુલ ખરચડાયેલી અને વોટરમાર્ક વગરની $100 ની નોટ આપી નાની નોટો માંગે છે.', en: 'Someone hands over a mismatched, waxy-feeling $100 polymer bill missing transparent window holograms for change.' },
    ok: false,
    why: { gu: 'નકલી નોટના લક્ષણો છે (વોટરમાર્ક/હોલોગ્રામ મિસિંગ) — એક્સચેન્જ ન કરો અને બેંકની કાઉન્ટરફિટ પ્રોસેસ અનુસરો.', en: 'Suspected counterfeit currency missing polymer security features—refuse exchange and follow bank protocol.' }
  },
  {
    q: { gu: 'વડીલ ગ્રાહક ઓળખપત્ર બતાવીને કહે છે કે "મારા ફોન પર અજાણ્યા કોલ પછી પાસવર્ડ શેર થઈ ગયો, પ્લીઝ મારું ખાતું લોક કરી નવું કાર્ડ આપો."', en: 'A verified senior client asks to immediately freeze their compromised online banking and reissue their debit card after a scam call.' },
    ok: true,
    why: { gu: 'તાત્કાલિક ફ્રોડ પ્રોટેક્શન માટે કાર્ડ અને લોગિન બ્લોક કરવું બિલકુલ યોગ્ય અને તાકીદનું પગલું છે.', en: 'Locking compromised access and reissuing credentials immediately protects the client—approve right away.' }
  },
  {
    q: { gu: 'એક ઉતાવળિયો ગ્રાહક બીજાના નામે લખેલો ચેક, પાછળ કોઈ સહી વગર પોતાના ખાતામાં નાખવા માંગે છે.', en: 'Someone tries to deposit a personal cheque written out solely to another person with no endorsement or authorization.' },
    ok: false,
    why: { gu: 'થર્ડ-પાર્ટી ચેક માન્ય એન્ડોર્સમેન્ટ અને હાજરી વગર જમા થઈ ન શકે — જોખમ અને ફ્રોડ અટકાવવા ના પાડો.', en: 'Unendorsed third-party cheques cannot be accepted—refuse to prevent fraud.' }
  },
  {
    q: { gu: 'એક દુકાનદાર પોતાની આખા અઠવાડિયાની રોકડ વેચાણની રકમ ગણીને બિઝનેસ ખાતામાં જમા કરાવે છે.', en: 'An authorized business owner deposits counted daily register cash into their registered business account with ID.' },
    ok: true,
    why: { gu: 'માન્ય બિઝનેસ ઓનર, ચોખ્ખી ગણતરી અને ઓળખ વેરિફાઈડ — મંજૂર.', en: 'Verified business signatory making a standard register deposit—approve.' }
  }
];

export const BAKA_AI = {
  intro: [
    { gu: 'હેલ્લો બકા! હું છું બકાAI — વડોદરાના દિમાગ અને રેજાઈનાના જીપીએસનો સંગમ!', en: 'Hey buddy! I am BakaAI—Vadodara street smarts meets Regina GPS!' },
    { gu: 'આવ બકા! પૂછ શું કામ છે? નોકરી, ભાડું, કે શિયાળાથી બચવાના જુગાડ?', en: 'Yo buddy! What do we tackle today—jobs, rent, or surviving -35°C?' },
    { gu: 'બકાAI ઓનલાઈન છે! તારા ફોનની બેટરી ગમે તેટલી ઠંડી હોય, મારી વાતો ગરમાગરમ રહેશે.', en: 'BakaAI online! No matter how cold your battery gets, my tips stay piping hot.' },
    { gu: 'જય શ્રી કૃષ્ણ જીગો! આજનો મિશન મોડ ચાલુ કરીએ કે પહેલા ચા પીવી છે?', en: 'What is good, Jigo! Launching hustle mode today, or chai stop first?' },
    { gu: 'તારું ડિજિટલ ગુરુ બકાAI હાજર છે — બસ ખાલી ખિસ્સા પર મારો ઈલાજ નથી, એના માટે કામ કરવું પડશે!', en: 'BakaAI at your service—I can calculate everything except printing cash out of thin air!' }
  ],
  broke: [
    { gu: 'અલ્યા બકા, બેંક બેલેન્સ જોઈને મારું પણ પ્રોસેસર થંભી ગયું! ફટાફટ કોઈ શિફ્ટ પકડ.', en: 'Buddy, looking at your balance froze my processor! Grab a shift right now.' },
    { gu: 'તારા વોલેટમાં અત્યારે હવા સિવાય કાંઈ નથી! ચાલ ટિમ હોર્ટન્સ કે ડિલિવરી પર ઉપડ.', en: 'Your wallet is echoing right now! Time to hit a till or delivery run.' },
    { gu: 'ઓ ભાઈ, ૨૦ ડોલરના થેપલા બચાવે એવા દિવસો આવી ગયા છે — ખર્ચા બંધ કર!', en: 'Bro, we are in emergency-thepla territory—cut non-essential spending!' },
    { gu: 'જ્યારે ખિસ્સું ખાલી હોય ત્યારે મોંઘા બર્ગર નહીં, ચંપામાસીની ચા જ સહારો આપે.', en: 'When funds hit zero, skip fancy takeout and stick to homemade dal and chai.' },
    { gu: 'મારા AI અલ્ગોરિધમ મુજબ તારે અત્યારે તરત પગારવાળું કામ શોધવું પડશે બકા!', en: 'My algorithm sees a 100% chance you need a paycheque before sunset!' }
  ],
  rent: [
    { gu: 'મકાનમાલિકના મેસેજની રાહ ન જોતો બકા — ભાડાના પૈસા પહેલા સાઈડ પર મૂકી દે.', en: 'Do not wait for the landlord’s knock—set your rent cash aside first!' },
    { gu: 'જો ભાડું ભારે લાગતું હોય તો શેર્ડ રૂમ કે રૂમમેટ સાથે રહેવું અક્કલનું કામ છે.', en: 'If rent eats your whole week, sharing a place with roommates is pure wisdom.' },
    { gu: 'સસ્કેચવનમાં પહેલી તારીખ બહુ જલ્દી આવે છે! કેલેન્ડર ચેક કરી લેજે.', en: 'The 1st of the month sneaks up faster than a blizzard in Saskatchewan!' },
    { gu: 'ભાડું ટાઈમસર આપીશ તો ક્રેડિટ સ્કોર પણ ચમકશે અને ઘરની ચાવી પણ સુરક્ષિત રહેશે.', en: 'Pay rent on time and both your peace of mind and credit record stay golden.' },
    { gu: 'ધ્યાન રાખજે, જો બહાર ઠંડીમાં નીકળવું ન હોય તો ભાડું પહેલા ભરી દેવું સારું!', en: 'Pro tip: indoor radiators beat sleeping in a rickshaw, so cover rent early!' }
  ],
  job: [
    { gu: 'કોઈ કામ નાનું નથી હોતું જીગો! શરૂઆત ટિલથી થાય અને પછી સીધો GPU ડેટા સેન્ટર પર પહોંચાય!', en: 'No honest job is too small, Jigo—start at the counter and climb straight to GPU racks!' },
    { gu: 'ઈન્ટરવ્યુમાં ખોટું ફેંકવા કરતાં સાચી મહેનત અને કેનેડિયન સેફ્ટી નિયમ બોલીશ તો નોકરી પાક્કી.', en: 'Skip wild bluffs in interviews—solid safety, honesty, and teamwork win every time.' },
    { gu: 'બસ અને સ્નો પ્લો જેવા કામ માટે પહેલા અનુભવ અને સ્કિલ વધારજે, પગાર બમણો મળશે!', en: 'Build your skills up to Transit or Plow crews—the hourly jump is massive!' },
    { gu: 'વસ્કાના કમ્પ્યુટમાં કલાકના $38 મળે છે — બસ થોડી ટેક સ્કિલ પાક્કી કરી લે.', en: 'Wascana Compute pays $38/hr—level up those tech skills and claim your rack!' },
    { gu: 'શિફ્ટ પર ૧૫ મિનિટ વહેલો જઈશ તો બોસ તારું નામ સોનાના અક્ષરે લખશે!', en: 'Show up 15 minutes early in -30°C and managers remember your name forever!' }
  ],
  invest: [
    { gu: 'બધો પગાર ચા-નાસ્તામાં ન ઉડાડતો! થોડો ભાગ બચાવીને આગળ મોટા પ્રોજેક્ટમાં લગાવજે.', en: 'Do not spend every dollar on snacks—save a cushion for bigger upgrades!' },
    { gu: 'બકા, TFSA અને સેવિંગ્સ જેવું ભરોસાપાત્ર રસ્તો પકડ; રાતોરાત ડબલ કરનારાથી દૂર રહેજે!', en: 'Stick to steady savings and real skills—run far from "double your cash overnight" traps!' },
    { gu: 'સારા શિયાળાના બૂટ અને સ્કિલ કોર્સ એ તારું સૌથી મોટું રોકાણ છે.', en: 'Warm winter boots and job skills yield the highest return in Regina!' },
    { gu: 'વધારાના પૈસા હાથમાં આવે ત્યારે એક મહિનાનું ઈમરજન્સી ફંડ હંમેશા તૈયાર રાખ.', en: 'Before splurging, lock in a one-month emergency buffer first.' },
    { gu: 'પ્રતીકની જેમ હિસાબ રાખતા શીખ બકા — જ્યાં હિસાબ છે ત્યાં જ બરકત છે!', en: 'Track your expenses like Pratik—every dollar tracked works twice as hard!' }
  ],
  cold: [
    { gu: 'બહાર -૩૫ છે બકા! આંખના પલકારા પણ થીજી જાય એ પહેલાં ગરમ જેકેટ ચડાવી લે.', en: 'It is -35 out there! Zip that parka to the chin before your eyelashes freeze!' },
    { gu: 'વડોદરામાં આપણે ક્યારેય "વિન્ડ-ચિલ" શબ્દ સાંભળ્યો નહોતો — અહીં પવન માણસને ઉડાડી દે છે!', en: 'Back in Vadodara nobody warned us about "windchill"—it feels ten degrees colder!' },
    { gu: 'બ્લોક હીટર લગાવવાનું ભૂલ્યો ને, તો સવારે એન્જિન ખાલી "ટિક-ટિક" ગાશે!', en: 'Forget the block heater cord and your engine will only sing "click-click" at dawn!' },
    { gu: 'ઠંડીમાં લોખંડના દરવાજાને જીભ કે ભીના હાથે ન અડતો — મેં વોર્નિંગ આપી દીધી છે!', en: 'Do not touch bare metal railings with wet hands—consider this your official AI warning!' },
    { gu: 'ત્રણ લેયર કપડાં, ઊનના મોજાં અને મમ્મીની ટોપી — આ જ છે સસ્કેચવનનો સુપરહીરો સ્યૂટ!', en: 'Three layers, wool socks, and Mom’s knit topi—your true Saskatchewan superhero suit!' }
  ],
  crime: [
    { gu: 'અલ્યા બકા, આ ખોટા ધંધા અને ચેઝ-બાજીમાં જીવ જોખમમાં ન નાખ! સીધો રસ્તો સુખ આપે.', en: 'Buddy, shortcuts and sirens never end well—honest grind keeps your freedom!' },
    { gu: 'રેજાઈના પોલીસની વિન્ટર ટાયર તારા કરતાં વધારે ફાસ્ટ છે — પકડાઈ જઈશ!', en: 'Regina Police run better winter tires than you—do not test your luck!' },
    { gu: 'ધ્રુવિલની ઊંધી-ચત્તી વાતોમાં આવીને કોઈ સાયરન વગાડતો નહીં હો!', en: 'Do not let Dhruvil talk you into any crazy capers that bring sirens!' },
    { gu: 'સારા નાગરિક બનીને પૈસા કમાઈશ તો રાત્રે શાંતિની ઊંઘ આવશે, બાકી દર અવાજે ચમકવું પડશે.', en: 'Earn clean money and sleep easy; hot cash keeps one eye open all night.' },
    { gu: 'મેં ચેતવણી આપી દીધી છે બકા — જેલનું ખાવાનું વડોદરાના સેવ-ઉસળ જેવું નહીં હોય!', en: 'Fair warning, buddy—remand food has zero Sev Usal!' }
  ],
  idle: [
    { gu: 'શું વિચારે છે બકા? આખો દિવસ ફોન તાક્યા વગર રસ્તે નીકળ, ક્યાંક નવો મોકો રાહ જોતો હશે!', en: 'Whatcha staring at, buddy? Hit the street—opportunity is waiting somewhere!' },
    { gu: 'એક કપ આદુવાળી ચા પી લે, તારો મૂડ તરત પ્લસ ૨૦ થઈ જશે.', en: 'Grab one hot ginger chai—guaranteed +20 mood boost!' },
    { gu: 'યાદ કર, છેલ્લી વાર તેં મમ્મીને વિડીયો કોલ ક્યારે કર્યો’તો?', en: 'Quick check—when did you last call Mom back home?' },
    { gu: 'રેજાઈનાનું આકાશ આજે સાફ દેખાય છે, વસ્કાના લેક બાજુ લટાર મારી આવ.', en: 'Sky looks crisp today—take a spin past Wascana Lake.' },
    { gu: 'મારી બેટરી ૯૮% છે, તારી એનર્જી કેટલી છે જીગો?', en: 'My battery is at 98%—what is your energy bar looking like, Jigo?' },
    { gu: 'જો તું અત્યારે ગણતરી કરે કે દિવસમાં કેટલા "બકા" બોલ્યો, તો રેકોર્ડ બની જાય!', en: 'If I counted how many times you said "baka" today, we would break the server!' },
    { gu: 'બપોરે સૂરજ દેખાય એટલે વિટામિન ડી લઈ લેજે — શિયાળામાં એ સોના જેવો છે!', en: 'Catch that afternoon sun while it lasts—winter daylight is pure gold!' },
    { gu: 'આજે કોઈ રૂમમેટ સાથે હસીને વાત કરી? ઘરની ખુશી સૌથી મોટી કમાણી છે.', en: 'Checked in with your roommates today? Good house vibes beat extra cash.' },
    { gu: 'કોઈ નવી સ્કિલ શીખવાનો સમય આવી ગયો છે — કાલે પગાર વધારો જ જોઈએ!', en: 'Good time to level up a skill—tomorrow’s paycheque will thank you!' },
    { gu: 'હું સ્લીપ મોડમાં જાઉં તે પહેલાં કહી દઉં: તું મસ્ત રમી રહ્યો છે બકા!', en: 'Before I nap in your pocket: you are crushing Regina life, buddy!' }
  ]
};

export const CREW = {
  plan: [
    { who: 'dhruvil', gu: 'સાંભળ જીગોભાઈ! આ ખજાનો વોલ્ટ કંપનીવાળાએ આપણા શહેરની જૂની કોમેડી ટ્રોફી અને ચાનું સિક્રેટ રેસીપી બોક્સ અંદર બંધ કરી દીધું છે!', en: 'Listen Jigobhai! Those Khajano Vault folks locked away our community’s heirloom chai recipe box and golden trophy!' },
    { who: 'jigo', gu: 'ખજાનો વોલ્ટ?! અલ્યા ધ્રુવિલ, એ તો અસલી ફિલ્મી લૂંટ જેવું લાગે છે — આપણે તો બસ કોમેડી પ્લાન બનાવીએ છીએ ને?', en: 'Khajano Vault?! Dhruvil man, this sounds straight out of a Bollywood caper—keep it smart and safe!' },
    { who: 'hetal', gu: 'બે વિકલ્પ છે: કાં તો બહારના સ્નો-બંપર વાપરતા ગેટથી ફાસ્ટ ધમાકો, અથવા રાતના શાંત શિફ્ટમાં બિન-ચકરાવો!', en: 'Two ways into Khajano Vault: loud and fast through the snow-plow gate, or quiet and sneaky during shift change!' },
    { who: 'bhupatkaka', gu: 'મારા જૂના છકડામાં નકલી કેટરિંગ બિલ અને ખાલી ટિફિન કેરેટ મૂકી દઈએ — કોઈ પૂછશે જ નહીં!', en: 'Pack my old truck with decoy catering crates and empty tiffins—nobody questions hot food delivery!' },
    { who: 'pratik', gu: 'મેં ટાઈમિંગ ગણી લીધું છે: ગાર્ડ જ્યારે ટિમ હોર્ટન્સની કોફી લેવા જાય ત્યારે બરાબર ૪ મિનિટનો ગેપ મળે છે.', en: 'I timed the shift: when the night guard walks out for coffee, we get a clean four-minute window.' },
    { who: 'dhruvil', gu: 'રેડી થઈ જાઓ ટીમ! "ઓપરેશન ગરમ ચા, ઠંડો ખજાનો" હવે લોન્ચ થાય છે — મોઢે મફલર અને હાથમાં મસ્ત કોન્ફિડન્સ!', en: 'Gear up crew! Operation Garam Chai, Thando Khajano goes live—mufflers up and confidence high!' }
  ],
  loud: [
    { who: 'dhruvil', gu: 'બસ દરવાજા પાસે મોટું હોર્ન વગાડી ધ્યાન ભટકાવ — હું મેઈન લોબીમાંથી સીધો ભાગું છું!', en: 'Blast the horn by the loading bay to draw attention—I am dashing straight past the lobby!' },
    { who: 'bhupatkaka', gu: 'મારો ટ્રક રિવર્સમાં આવે છે! "ઢીશૂમ" નહીં થાય, ખાલી સ્નોબેંક ઉડીને ગેટ અટકાવી દેશે!', en: 'Backing the truck in now! No damage, just piling a snowdrift across the side gate!' },
    { who: 'jigo', gu: 'ઓ ભાઈ, બધા એલાર્મ વાગી ગયા છે! મોટા સ્પીકરમાંથી ગરબા વગાડો એટલે કોઈને કાંઈ સમજાય જ નહીં!', en: 'Whoa, every alarm just went off! Crank the garba playlist so nobody can think straight!' },
    { who: 'hetal', gu: 'સાયરન દૂરથી આવતી સંભળાય છે — બોક્સ પકડો ને ૯૦ સેકન્ડમાં લોબી ખાલી કરો!', en: 'Sirens two blocks out—grab the Khajano Vault crate and clear the lobby in 90 seconds!' },
    { who: 'dhruvil', gu: 'આ લો બોક્સ હાથમાં આવી ગયું! હવે લાલ લાઈટો આવે એ પહેલાં ફટાફટ બહાર કૂદો!', en: 'Got the Khajano crate in hand! Leap out before the flashing lights block the lane!' }
  ],
  quiet: [
    { who: 'hetal', gu: 'શ્શ્શ! બધા ધીમા પગલે — કેમેરા હમણાં ડાબી બાજુ ફર્યો છે, ૧૨ સેકન્ડમાં કોરિડોર પાર કરો.', en: 'Shhh! Soft footsteps—the hallway camera just panned left, cross in 12 seconds.' },
    { who: 'pratik', gu: 'મારી પાસે કેટરિંગ ડિલિવરીનો બોર્ડ છે; કોઈ પૂછે તો કહીશું કે "સમોસા રિસેપ્શનમાં જાય છે".', en: 'Holding the catering clipboard—if anyone spots us, we are delivering emergency samosas.' },
    { who: 'jigo', gu: 'મારા બૂટ બરફથી ચરર-ચરર થાય છે! ધીમે ચાલો નહીં તો સિક્યુરિટીવાળો જાગી જશે.', en: 'My wet boots are squeaking on the tile! Tiptoe or the desk guard will hear us!' },
    { who: 'dhruvil', gu: 'ગાર્ડ એના ફોનમાં ક્રિકેટ સ્કોર જોવામાં વ્યસ્ત છે — ખજાનો વોલ્ટનું ટેબલ હવે ખુલ્લું છે!', en: 'Guard is glued to cricket highlights on his phone—the Khajano Vault shelf is wide open!' },
    { who: 'champakmasi', gu: 'લ્યો, સહી વગરનું રિસીપ્ટ બોક્સ ઉપાડી લીધું અને એક અવાજ પણ ન થયો — વાહ મારા બચ્ચાઓ!', en: 'Got the heirloom box without waking a single mouse—smooth as warm ghee, kids!' }
  ],
  escape: [
    { who: 'bhupatkaka', gu: 'બધા પાછળ કૂદી પડો! મારો જૂનો ટ્રક સીધો બરફની ગલીમાંથી વેરહાઉસ બાજુ વળે છે!', en: 'Jump in the back! Taking the snowy alley shortcut straight toward the Warehouse District!' },
    { who: 'jigo', gu: 'પાછળ બે ફ્લેશલાઈટ દેખાય છે! ડાબી બાજુની ગલીમાં વળીને હેડલાઈટ બંધ કરો!', en: 'Two patrol lights two blocks behind! Cut left into the back lane and kill the brights!' },
    { who: 'dhruvil', gu: 'અલ્યા મારી કેપ ઊડી ગઈ! ના ના, રહેવા દે — પકડાવા કરતાં ટોપી જાય એ સારું!', en: 'Whoa, my cap flew off! Leave it—losing a toque beats losing our freedom!' },
    { who: 'hetal', gu: 'સામે રેલવે ક્રોસિંગનો ફાટક ખુલ્લો છે — હમણાં નીકળી જઈશું તો કોન્સ્ટેબલની ગાડી પાછળ રહી જશે!', en: 'Rail crossing ahead is still open—slip across now and the cruiser gets stuck behind the train!' },
    { who: 'pratik', gu: 'હાશ! વિક્ટોરિયા પાર્કની લારી પાછળ સુરક્ષિત પહોંચી ગયા — ચાલો હવે ખજાનો ખોલીને ચા પીએ!', en: 'Safe behind Victoria Park! Pop open the box and pour victory chai for the whole crew!' }
  ]
};

export const SHOP_LINES = [
  { gu: 'આવો આવો જીગોભાઈ! આજે શું જોઈએ છે — ગરમ કે ઠંડું?', en: 'Welcome in, Jigobhai! Looking for something hot or cold today?' },
  { gu: 'બહાર તો ફ્રીઝર ચાલુ છે ને? અંદર આવીને બે મિનિટ હાથ શેકી લો!', en: 'Deep freeze out there, eh? Take two minutes by the counter to thaw out!' },
  { gu: 'નમસ્તે! નવો તાજો માલ હમણાં જ આવ્યો છે, જોઈ જુઓ.', en: 'Hello! Fresh stock just landed on the shelves—have a look around.' },
  { gu: 'હેંડો બકા, કાર્ડથી આપશો કે રોકડા? બંને ચાલે છે!', en: 'Step right up, buddy—tap, debit, or cash, we take it all!' },
  { gu: 'આજે ગરમ સમોસા અને મસાલા બિસ્કિટ પર સ્પેશિયલ ઓફર ચાલે છે હો!', en: 'Special deal today on hot samosas and spiced biscuits!' },
  { gu: 'ટોપી તો જોરદાર પહેરી છે! કઈ બાજુથી આવ્યા આટલી હવામાં?', en: 'Sharp winter hat! Which side of town did you brave the wind from?' },
  { gu: 'મારા ભાઈ, જે જોઈએ એ લઈ લો — ગ્રાહક ખુશ તો દુકાન ખુશ!', en: 'Grab whatever you need, my friend—happy customer, happy shop!' },
  { gu: 'થોડું જલ્દી કરજો, બપોર પછી બરફનું તોફાન આવવાની આગાહી છે.', en: 'Stocking up early? Smart—big snowfall is forecast after noon.' },
  { gu: 'ઓહો, આજે તો આખું લિસ્ટ લઈને આવ્યા છો કે શું?', en: 'Whoa, looks like you brought the full roommate grocery list today!' },
  { gu: 'પોઈન્ટ્સ કાર્ડ સ્કેન કરવાનું ભૂલતા નહીં, દરેક ડોલર કામ લાગે છે.', en: 'Do not forget to scan your rewards—every point counts in winter!' },
  { gu: 'કોફી, ચા, સ્નેક્સ કે હેન્ડ-વોર્મર — બોલો શું પેક કરી આપું?', en: 'Coffee, snacks, or pocket hand-warmers—what can I pack up?' },
  { gu: 'શુભ દિવસ જીગો! રસ્તામાં લપસ્યા વગર સંભાળીને જજો.', en: 'Have a great one, Jigo! Watch those icy curb corners outside!' }
];

export const ROBBED_LINES = [
  { gu: 'અરે ભાઈ, રજિસ્ટરના પૈસા તો લઈ જા, પણ બાજુનું આદુવાળું થર્મોસ ના લઈ જતો પ્લીઝ!', en: 'Take the till cash if you must, bro, just please leave my ginger chai thermos!' },
  { gu: 'ઓ ભગવાન! હમણાં જ મેં નોટો ગણીને મૂકી’તી — અમારી માસીને શું જવાબ આપીશ?!', en: 'Oh no! I literally just finished counting those twenties—what do I tell the boss?!' },
  { gu: 'અલ્યા તું તો પેલો વડોદરાવાળો જીગો લાગે છે ને?! મોઢું મફલરમાં છુપાવવાથી અવાજ નહીં બદલાય!', en: 'Wait—is that Jigo?! Wrapping a muffler over your nose does not hide that accent!' },
  { gu: 'પોલીસ સ્ટેશન અહીંથી બે જ બ્લોક દૂર છે ભઈ, તારી બસ આવે એ પહેલાં સાયરન આવી જશે!', en: 'Police HQ is two blocks away, buddy—sirens will beat your getaway bus!' },
  { gu: 'લે લઈ જા કેશ, પણ ઓછામાં ઓછો ગેટ તો બંધ કરતો જજે, અંદર -૩૦ હવા આવે છે!', en: 'Fine, grab the cash, just close the door behind you—you are letting -30°C inside!' },
  { gu: 'મારા બધા સિક્કા પણ લઈ ગયો?! હવે સવારે કસ્ટમરને છૂટ્ટામાં શું ટિમબિટ્સ આપીશ?!', en: 'You took the loonies and toonies too?! How do I make change tomorrow?!' },
  { gu: 'હેલ્પ! કોઈ સિટી હોલને ફોન કરો! આ ભાઈ તો મારી કાઉન્ટરની બોલપેન પણ લઈ ગયો!', en: 'Help! Somebody call dispatch—he even pocketed the chained counter pen!' },
  { gu: 'તું આટલી ઉતાવળમાં બહાર દોડ્યો છે, પગથિયાંના બરફ પર લપસી ન જતો — બાકી બિલ વધી જશે!', en: 'Running out that fast, watch the black ice on my porch steps!' },
  { gu: 'સીસીટીવીમાં તારી કેસરી ટોપી ફુલ એચડીમાં આવી ગઈ છે બકા, મારે બીજું કાંઈ કહેવું જ નથી!', en: 'Your bright orange topi is on 4K CCTV already, buddy—good luck explaining that!' },
  { gu: 'અરે યાર, લૂંટવા જ આવ્યો’તો તો બે ડોનટ પણ લેતો જા, ખાલી હાથે સારું નથી લાગતું!', en: 'Man, if you are robbing the place, at least take a stale donut for the road!' }
];

export const NEWS = [
  { gu: 'હવામાન અપડેટ: રેજાઈનામાં આજે પવન સાથે -૩૬°C, કારના બ્લોક હીટર લગાવવાનું ચૂકશો નહીં.', en: 'WEATHER: -36°C windchill across Regina today—check those block heater cords!' },
  { gu: 'સિટી ન્યૂઝ: વિક્ટોરિયા એવન્યુના ખાડા (પોટહોલ્સ) એટલા ઊંડા છે કે ગઈકાલે એક નાની કાર છુપાઈ ગઈ!', en: 'CITY DESK: Victoria Ave potholes now deep enough to hide a compact sedan.' },
  { gu: 'રમતગમત: સસ્કેચવન રફરાઈડર્સે વિન્ટર ટ્રેનિંગ કેમ્પમાં નવી ધમાકેદાર પ્લે-બુક જાહેર કરી!', en: 'SPORTS: Saskatchewan Roughriders unveil bold winter playbook ahead of new season.' },
  { gu: 'બિઝનેસ: વસ્કાના કમ્પ્યુટ ડેટા સેન્ટરની ગરમીથી બાજુના ફૂટપાથનો બરફ જાતે જ પીગળી ગયો!', en: 'TECH: Wascana Compute GPU exhaust accidentally melts sidewalk snow two blocks wide.' },
  { gu: 'રિયલ એસ્ટેટ: રેજાઈનામાં ૧-બેડરૂમનું ભાડું વધીને $1,300 પાર; રૂમમેટ્સની માંગમાં ભારે ઉછાળો.', en: 'HOUSING: Average 1-bed Regina rents cross $1,300—roommate listings surge.' },
  { gu: 'શહેરનો સ્વાદ: વિક્ટોરિયા પાર્કની લારી પર ગરમ આદુ-એલચી ચા માટે સવારના ૭ વાગ્યે લાંબી લાઈન!', en: 'LOCAL EATS: 7 AM lineup forms at Victoria Park stall for extra-ginger masala chai.' },
  { gu: 'ટ્રાફિક: આલ્બર્ટ સ્ટ્રીટ પર બરફ સાફ કરતા પ્લો ટ્રકોને જગ્યા આપવા પોલીસની ખાસ અપીલ.', en: 'TRAFFIC: Give snow plows wide clearance on Albert Street during today’s clearing push.' },
  { gu: 'ટેકનોલોજી: નવા AI ક્લસ્ટરમાં ૫૦૦ GPU જોડાતા સસ્કેચવનના ટેક એન્જિનિયરોની ભરતી તેજ.', en: 'COMPUTE: Local data centre adds 500 new GPU nodes, boosting tech hiring across Regina.' },
  { gu: 'ફૂટબોલ ફીવર: મોઝેક સ્ટેડિયમની બહાર લીલા રંગની ટોપીઓ અને તરબૂચ-હેલ્મેટનો જમાવડો.', en: 'RIDERS: Green toques and watermelon helmets spotted early outside Mosaic Stadium.' },
  { gu: 'પાલિકા સમાચાર: સિટી હોલે પોટહોલ રિપોર્ટ માટે નવી એપ શરૂ કરી — ફોટો પાડો અને રાહ જુઓ.', en: 'CIVIC: City Hall launches new pothole-reporting portal—snap a photo and cross your fingers.' },
  { gu: 'મોંઘવારી મીટર: શિયાળાના પાવર અને ગેસ બિલથી બચવા ઘરોમાં ઊનના મોજાંનું વેચાણ ત્રણ ગણું વધ્યું.', en: 'ECONOMY: Wool sock sales triple as households battle January heating bills.' },
  { gu: 'ટ્રાન્ઝિટ: રેજાઈના ટ્રાન્ઝિટની બસો આજે બરફના વાવાઝોડામાં પણ ૯૬% ટાઈમસર દોડી!', en: 'TRANSIT: Regina Transit buses hit 96% on-time marks despite morning snow squalls.' },
  { gu: 'વિશેષ અહેવાલ: ભારતીય સ્ટોરમાં તાજા ખાખરા, થેપલા અને મેથી મસાલાનું મોટું કન્ટેનર ઉતર્યું!', en: 'COMMUNITY: Fresh shipment of khakhra, spices, and mango pickle lands at local grocers.' },
  { gu: 'સાયબર સલામતી: બેંકોની ચેતવણી — નકલી ટેક્સ કે પાર્સલ મેસેજમાં કોઈ લિંક ખોલશો નહીં.', en: 'SECURITY: Canadian banks warn residents against fake parcel and CRA gift-card texts.' },
  { gu: 'યુનિવર્સિટી: એક્ઝામ વીકમાં લાયબ્રેરીની કોફી અને ચા મશીનો ૨૪ કલાક ધમધમી રહ્યા છે.', en: 'CAMPUS: U of R library coffee machines run nonstop as winter midterms kick off.' },
  { gu: 'આશ્ચર્ય: વેરહાઉસ ડિસ્ટ્રિક્ટમાં એક ભાડૂતે રસ્તાના ખાડામાં માછલી પકડવાની લાકડી નાખી વિરોધ નોંધાવ્યો!', en: 'VIRAL: Warehouse District resident stages playful ice-fishing protest in giant street pothole.' },
  { gu: 'રેડિયો ટિપ: ગાડી ગરમ કરતી વખતે ચાવી અંદર મૂકીને લોક ન મારશો — આ અઠવાડિયે ૪૦ કોલ આવ્યા!', en: 'AUTO: Locksmiths report 40 calls this week from drivers locking keys in warming cars.' },
  { gu: 'મેચ અપડેટ: રાઈડર્સના નવા કિકરે -૨૫ ડીગ્રીમાં ૫૫ યાર્ડનો ફીલ્ડ ગોલ ફટકારી ચાહકોને ઝુમાવ્યા!', en: 'SPORTS: Roughriders kicker drills 55-yard practice boot in -25°C wind!' },
  { gu: 'ગુજરાતી સમાજ: આગામી શનિવારે કોનેક્સસ આર્ટ્સ સેન્ટરમાં શિયાળુ સાંસ્કૃતિક મેળાવડો અને ગરબા!', en: 'ARTS: Winter cultural showcase and garba night set for Conexus Arts Centre this Saturday.' },
  { gu: 'પાવર અપડેટ: સસ્કપાવર જણાવે છે કે પીક ટાઈમ સાંજે ૫ થી ૮ માં મોટા ઉપકરણો સાચવીને વાપરો.', en: 'GRID: SaskPower reminds households to stagger dryers and ovens during 5–8 PM peak freeze.' },
  { gu: 'બજાર ભાવ: રેજાઈનામાં એપાર્ટમેન્ટ શોધનારાઓ માટે બેઝમેન્ટ સ્યુટ સૌથી લોકપ્રિય વિકલ્પ બન્યો.', en: 'RENTAL WATCH: Cozy basement suites top demand for newcomers balancing winter budgets.' },
  { gu: 'શિયાળુ ફૂડ: ઠંડી વધતાં જ શહેરભરમાં મસાલા ચા, પકોડા અને તંદૂરી નાનની ડિલિવરી ૪૦% વધી!', en: 'FOOD: Orders for masala chai, hot pakoras, and fresh naan jump 40% during cold snap.' },
  { gu: 'ટેક બઝ: સર્વર રૂમમાં કામ કરતા યુવાનો કહે છે કે "અંદર ટી-શર્ટ અને બહાર પફર જેકેટ — એ જ જીવન!"', en: 'TECH LIFE: Data centre techs joke about wearing T-shirts at work and parkas in the parking lot.' },
  { gu: 'રેજાઈના રેડિયો: ભલે ગમે તેટલો બરફ પડે, પાડોશીઓની મદદથી શહેરનું દિલ હંમેશા ગરમ રહે છે!', en: 'COMMUNITY: No matter how deep the drifts, Regina neighbours keep shovelling each other out.' }
];

// ----- credit cards (invented products; rates and fees are made up for the game)
const L2 = (gu, en) => ({ gu, en });
export const CARDS = [
  { id: 'secured', ...L2('સિક્યોર્ડ સ્ટાર્ટર કાર્ડ', 'Prairie Secured Starter'), blurb: L2('$300 ડિપોઝિટ મૂકો, સ્કોર વગર મળે', '$300 refundable deposit, no score needed'), c: '#5b6470', apr: 19.99, lim: 300, score: 0, income: 0, age: 0, cb: 0, fee: 0, dep: 300 },
  { id: 'student', ...L2('સ્ટુડન્ટ કાર્ડ', 'Campus Student Card'), blurb: L2('નવા આવેલા અને વિદ્યાર્થી માટે', 'For students and newcomers'), c: '#2f7cf6', apr: 19.99, lim: 600, score: 600, income: 0, age: 0, cb: .5, fee: 0 },
  { id: 'cash', ...L2('ફ્રી કૅશબૅક કાર્ડ', 'No-Fee Cash Back'), blurb: L2('૧% પાછા, કોઈ વાર્ષિક ફી નહીં', '1% back, no annual fee'), c: '#1f8f4a', apr: 20.99, lim: 1500, score: 660, income: 400, age: 0, cb: 1, fee: 0 },
  { id: 'travel', ...L2('ટ્રાવેલ કાર્ડ', 'Northern Skies Travel'), blurb: L2('૨% પાછા, $120 વાર્ષિક ફી', '2% back, $120 a year'), c: '#0c4a66', apr: 20.99, lim: 3000, score: 700, income: 700, age: 7, cb: 2, fee: 120 },
  { id: 'gold', ...L2('પ્રીમિયમ ગોલ્ડ', 'Premium Gold'), blurb: L2('૨.૫% પાછા, ૭૪૦+ સ્કોર', '2.5% back, needs a 740+ score'), c: '#a57c1b', apr: 20.99, lim: 8000, score: 740, income: 1000, age: 14, cb: 2.5, fee: 150 },
  { id: 'store', ...L2('સ્ટોર કાર્ડ', 'Home Hardware Store Card'), blurb: L2('દુકાનનું કાર્ડ, ૧.૫% પાછા', 'Shop card with 1.5% back'), c: '#d32f3a', apr: 20.99, lim: 700, score: 580, income: 100, age: 0, cb: 1.5, fee: 0 },
  { id: 'app', ...L2('ઍપ કાર્ડ', 'Neo-style App Card'), blurb: L2('ફોનથી તરત, બેંક ખાતું જોઈએ', 'Instant in the app, needs a bank account'), c: '#111114', apr: 20.49, lim: 1000, score: 560, income: 100, age: 0, cb: 1, fee: 0, bank: 1 },
];

// ----- careers: five rungs for every job
const R = (...a) => a.map(([gu, en]) => ({ gu, en }));
const RETAIL = R(['ટ્રેઇની', 'Trainee'], ['એસોસિએટ', 'Associate'], ['શિફ્ટ લીડ', 'Shift lead'], ['આસિસ્ટન્ટ મેનેજર', 'Assistant manager'], ['મેનેજર', 'Manager']);
const BANK = R(['ટ્રેઇની ટેલર', 'Trainee teller'], ['ટેલર', 'Teller'], ['સિનિયર ટેલર', 'Senior teller'], ['ફાઇનાન્શિયલ એડવાઇઝર', 'Financial advisor'], ['બ્રાન્ચ મેનેજર', 'Branch manager']);
const DESK = R(['ટ્રેઇની', 'Trainee'], ['એજન્ટ', 'Agent'], ['સિનિયર એજન્ટ', 'Senior agent'], ['ટીમ લીડ', 'Team lead'], ['સર્વિસ મેનેજર', 'Service manager']);
export const LADDERS = {
  tim_hortons: R(['ટ્રેઇની', 'Trainee'], ['ટીમ મેમ્બર', 'Team member'], ['શિફ્ટ લીડ', 'Shift lead'], ['આસિસ્ટન્ટ મેનેજર', 'Assistant manager'], ['રેસ્ટોરન્ટ મેનેજર', 'Restaurant manager']),
  safeway: RETAIL, shoppers_drug_mart: RETAIL, dollarama: RETAIL, rbc: BANK, td: BANK, conexus: BANK, sasktel: DESK, casino_regina: DESK,
  regina_transit: R(['ટ્રેઇની ડ્રાઇવર', 'Trainee operator'], ['બસ ઓપરેટર', 'Bus operator'], ['સિનિયર ઓપરેટર', 'Senior operator'], ['રૂટ સુપરવાઇઝર', 'Route supervisor'], ['ડેપો મેનેજર', 'Depot manager']),
  city_snow_crew: R(['ટ્રેઇની', 'Trainee'], ['પ્લો ઓપરેટર', 'Plow operator'], ['લીડ ઓપરેટર', 'Lead operator'], ['ક્રૂ ફોરમેન', 'Crew foreman'], ['રોડ્સ સુપરવાઇઝર', 'Roads supervisor']),
  canada_post: R(['રિલીફ કેરિયર', 'Relief carrier'], ['લેટર કેરિયર', 'Letter carrier'], ['રૂટ કેરિયર', 'Route carrier'], ['ડિલિવરી સુપરવાઇઝર', 'Delivery supervisor'], ['પોસ્ટમાસ્ટર', 'Postmaster']),
  rasoi_kitchen: R(['કિચન હેલ્પર', 'Kitchen helper'], ['લાઇન કૂક', 'Line cook'], ['તંદૂર કૂક', 'Tandoor cook'], ['સૂ શેફ', 'Sous chef'], ['હેડ શેફ', 'Head chef']),
  wascana_compute: R(['જુનિયર ટેક', 'Junior tech'], ['ડેટા સેન્ટર ટેક', 'Data centre tech'], ['ડેવલપર', 'Developer'], ['સિનિયર ડેવલપર', 'Senior developer'], ['ઇન્ફ્રા લીડ', 'Infrastructure lead']),
  hospital_porter: R(['ટ્રેઇની પોર્ટર', 'Trainee porter'], ['પોર્ટર', 'Porter'], ['સિનિયર પોર્ટર', 'Senior porter'], ['ટીમ લીડ', 'Team lead'], ['લોજિસ્ટિક્સ સુપરવાઇઝર', 'Logistics supervisor']),
  ward_clerk: R(['જુનિયર ક્લાર્ક', 'Junior clerk'], ['વોર્ડ ક્લાર્ક', 'Ward clerk'], ['સિનિયર ક્લાર્ક', 'Senior clerk'], ['યુનિટ કોઓર્ડિનેટર', 'Unit coordinator'], ['ઓફિસ મેનેજર', 'Office manager']),
};
export const PROMO = { need: [5, 8, 12, 16], min: [65, 70, 75, 80] };
export const REVIEW = [
  L2('બોસ: "તને અહીં કેવું લાગે છે?"', 'Boss: "How do you find it here?"'),
  L2('બોસ: "આગળની જવાબદારી કેમ તને આપું?"', 'Boss: "Why should the next role be yours?"'),
  L2('બોસ: "પગારની વાત કરીએ?"', 'Boss: "Shall we talk about pay?"'),
];
export const REVIEW_A = [
  [L2('શીખવા મળે છે, આભાર. વધારે જવાબદારી લેવી ગમશે.', 'I am learning a lot, thank you. I would like more responsibility.'), L2('મારા છેલ્લા શિફ્ટના આંકડા જુઓ.', 'Look at my numbers from the last shifts.'), L2('ચા સારી નથી, બાકી બધું ઠીક.', 'The chai is bad. Otherwise fine.')],
  [L2('હું સમયસર આવું છું અને ટીમને મદદ કરું છું.', 'I turn up on time and help the team.'), L2('ફરિયાદ ઘટી છે અને કામ ઝડપી થયું છે.', 'Fewer complaints and faster work since I started.'), L2('કારણ કે બીજા બધા ઊંઘે છે.', 'Because everyone else is asleep.')],
  [L2('જો યોગ્ય લાગે તો થોડો વધારો મળે તો સારું.', 'If you think it is fair, a raise would mean a lot.'), L2('મારા કામ પ્રમાણે બજાર ભાવ આપો.', 'Pay me the market rate for this work.'), L2('પગાર વધારો, નહીં તો સમોસાની લારી ખોલીશ!', 'Raise it, or I open a samosa cart!')],
];
export const HOLIDAYS = { '1-22': L2('ફેમિલી ડે', 'Family Day'), '4-24': L2('વિક્ટોરિયા ડે', 'Victoria Day'), '6-31': L2('સસ્કેચવન ડે', 'Saskatchewan Day'), '9-8': L2('થેંક્સગિવિંગ', 'Thanksgiving') };
const C = (gu, en, o) => ({ t: L2(gu, en), ...o });
export const WORK_EVENTS = [
  { id: 'cover', text: L2('સાથી: "આજે મારી શિફ્ટ થોડી સંભાળી લઈશ? દીકરીને લેવા જવું છે."', 'Coworker: "Could you cover part of my shift? I have to pick up my daughter."'), a: [C('હા, ચોક્કસ', 'Yes, of course', { rel: 12, energy: -10 }), C('સોરી, આજે નહીં', 'Sorry, not today', { rel: -6 })] },
  { id: 'politics', text: L2('સાથી: "મેનેજર પેલા પર વધારે મહેરબાન છે, નહીં?"', 'Coworker: "The manager plays favourites, don’t you think?"'), a: [C('હું કામ પર ધ્યાન આપું છું', 'I just focus on my work', { rel: 6 }), C('સાચી વાત, બહુ ખોટું છે', 'So true, it is unfair', { rel: -8, mood: 4 })] },
  { id: 'chai', text: L2('ચા બ્રેક: બધા ભેગા થયા છે.', 'Chai break: everyone has gathered.'), a: [C('બધાને મસાલા ચા પીવડાવો ($8)', 'Stand everyone a masala chai ($8)', { rel: 14, mood: 8, cash: -8 }), C('એકલા ફોન જુઓ', 'Scroll your phone alone', { rel: -4, energy: 6 })] },
  { id: 'mistake', text: L2('નવા છોકરાની ભૂલ પકડાઈ. બોસ પૂછે છે કોણે કર્યું.', 'The new hire made a mistake. The boss asks who did it.'), a: [C('અમે સાથે સુધારી લઈશું', 'We will fix it together', { rel: 10, mood: 4 }), C('એણે કર્યું', 'They did it', { rel: -12 })] },
  { id: 'potluck', text: L2('શુક્રવારે પોટલક છે.', 'There is a potluck on Friday.'), a: [C('થેપલાં લઈ જાઓ ($6)', 'Bring theplas ($6)', { rel: 12, mood: 6, cash: -6 }), C('ખાલી હાથે જાઓ', 'Turn up empty-handed', { rel: -3 })] },
  { id: 'overtime', text: L2('બોસ: "એક કલાક વધારે રોકાઈશ?"', 'Boss: "Can you stay one more hour?"'), a: [C('હા, રોકાઈશ (+$22)', 'Yes, I will stay (+$22)', { rel: 8, energy: -8, cash: 22 }), C('આજે ઘેર જવું છે', 'I need to get home', { rel: -2, mood: 3 })] },
];
// the two preparations before the vault
export const PREP = [{ gu: 'ભાગવાની ગાડી', en: 'Getaway van', steps: [{ type: 'drive', place: 'warehouse', vehicle: 'tempo', gu: 'ટેમ્પો વેરહાઉસ પહોંચાડો', en: 'Bring the van to the Warehouse District' }] }, { gu: 'ઓજાર ભેગાં કરો', en: 'Collect the kit', steps: [{ type: 'collect', near: 'warehouse', count: 4, gu: 'ચાર બોક્સ શોધો', en: 'Find the four boxes' }] }];
