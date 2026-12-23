// Ordering out loud: what the player asks for, what the seller answers, and what ends up in the hand.
// prop: chai | glass | bowl | bun | stick | bite. Lines are spoken, so numbers are written as words.
const L = (o, oe, v, ve, prop) => ({ o: { gu: o, en: oe }, v: { gu: v, en: ve }, prop });
export const ORDERS = {
  chai: [
    L('માસી, એક આદુ ઇલાયચીવાળી ચા આપજો ને!', 'Masi, one ginger cardamom chai please!', 'એક આદુ ઇલાયચી ચા, હમણાં જ ઉકાળી આપું બેટા!', 'One ginger cardamom chai, brewing it right now, dear!', 'chai'),
    L('માસી, એક કડક મસાલા ચા, ખાંડ ઓછી હોં!', 'Masi, one strong masala chai, easy on the sugar!', 'કડક મસાલા ચા, ખાંડ ઓછી. સમજી ગઈ, બે મિનિટ!', 'Strong masala chai, less sugar. Got it, two minutes!', 'chai'),
    L('એક મસ્કા બન આપો ને, મસ્કો વધારે!', 'One butter bun please, extra butter!', 'એક મસ્કા બન, મસ્કો ડબલ! લે, ગરમ ગરમ છે.', 'One butter bun, double butter! Here, it is nice and hot.', 'bun'),
    L('જીરા બિસ્કિટ આપજો, ચામાં બોળવા.', 'Jeera biscuits please, for dunking.', 'લો, જીરા બિસ્કિટ! એકદમ ક્રિસ્પી છે.', 'Here, jeera biscuits! Properly crisp.', 'bite')],
  sevusal: [
    L('કાકા, એક પ્લેટ તરીવાળું સેવ ઉસળ બનાવો!', 'Uncle, one plate of sev usal with tari!', 'એક સેવ ઉસળ, તરી મારીને! હમણાં આપું.', 'One sev usal, loaded with tari! Coming up.', 'bowl'),
    L('ડબલ પાઉં સાથે ઉસળ આપો, બહુ ભૂખ લાગી છે!', 'Usal with double pav, I am starving!', 'ડબલ પાઉં ઉસળ! આજે તો પેટ ભરાઈ જશે, જોજે.', 'Double pav usal! You will be full today, just watch.', 'bowl'),
    L('કાકા, એક્સ્ટ્રા તીખી તરી નાખજો, આજે તો થઈ જાય!', 'Uncle, extra spicy tari, let us do this!', 'એક્સ્ટ્રા તીખી? હિંમત છે તારામાં! લે, પાણી બાજુમાં રાખજે.', 'Extra spicy? You are brave! Here, keep some water close.', 'bowl'),
    L('એક મસાલા છાશ આપો ને કાકા.', 'One spiced buttermilk please, uncle.', 'એક મસાલા છાશ, જીરું નાખીને. લે ભાઈ!', 'One spiced buttermilk with cumin. Here you go!', 'glass')],
  dabeli: [
    L('ભાઈ, એક બટર દાબેલી, મસાલો બરાબર ભરજો!', 'Brother, one butter dabeli, fill it up properly!', 'એક બટર દાબેલી! દાડમ અને શીંગ વધારે નાખું છું.', 'One butter dabeli! Adding extra pomegranate and peanuts.', 'bun'),
    L('એક ચીઝ દાબેલી આપજો ભાઈ!', 'One cheese dabeli please, brother!', 'ચીઝ દાબેલી, ચીઝ ઉપરથી ખમણીને! બસ, શેકાય એટલી વાર.', 'Cheese dabeli, grated on top! Just while it toasts.', 'bun'),
    L('એક મસાલા પાઉં શેકી આપો ને.', 'Toast me one masala pav, please.', 'એક મસાલા પાઉં, તવા પર કડક! આ રહ્યું.', 'One masala pav, crisp off the pan! Here it is.', 'bun'),
    L('મસાલા શીંગનું એક પડીકું આપજો.', 'One packet of masala peanuts, please.', 'લો શીંગનું પડીકું! ચાલતા ચાલતા ખાજો.', 'Here is your packet of peanuts! Good for the walk.', 'bite')],
  khaman: [
    L('કાકા, વાટી દાળના ખમણ આપો, ચટણી સાથે!', 'Uncle, vati dal khaman please, with chutney!', 'એક પ્લેટ ખમણ, લીલી ચટણી ને મરચાં સાથે! લો.', 'One plate of khaman with green chutney and chillies! Here.', 'bowl'),
    L('એક સેવ ખમણી આપજો, લીંબુ નિચોવીને.', 'One sev khamani please, with a squeeze of lemon.', 'સેવ ખમણી, ઉપર લીંબુ અને દાડમ! તૈયાર છે.', 'Sev khamani with lemon and pomegranate! Ready.', 'bowl'),
    L('ગરમાગરમ બટર લોચો આપો ને કાકા!', 'A piping hot butter locho please, uncle!', 'બટર લોચો, વરાળ નીકળે છે જો! ફૂંક મારીને ખાજે.', 'Butter locho, look at that steam! Blow on it first.', 'bowl'),
    L('તળેલાં મરચાં અને કઢી આપજો.', 'Fried chillies and kadhi, please.', 'મરચાં ને ગરમ કઢી! આ ઠંડીમાં આનાથી સારું કંઈ નહીં.', 'Chillies and hot kadhi! Nothing better in this cold.', 'bowl')],
  panipuri: [
    L('ભાઈ, એક પ્લેટ પાણીપુરી, એકદમ તીખી!', 'Brother, one plate of panipuri, really spicy!', 'તીખી પાણીપુરી, છ નંગ! મોઢું મોટું ખોલજો, હોં!', 'Spicy panipuri, six pieces! Open wide!', 'bite'),
    L('એક દહીં સેવ પુરી બનાવો ને.', 'Make me one dahi sev puri.', 'એક દહીં સેવ પુરી, મીઠી ચટણી વધારે! લો.', 'One dahi sev puri, extra sweet chutney! Here.', 'bowl'),
    L('ગરમ રગડા પુરી આપજો ભાઈ.', 'Hot ragda puri please, brother.', 'રગડો એકદમ ગરમ છે! આ રહી તમારી પુરી.', 'The ragda is piping hot! Here is your puri.', 'bowl'),
    L('ભાઈ, એક સૂકી પુરી તો આપો, હક છે આપણો!', 'Brother, a dry puri at least, it is our right!', 'હા હા હા! લો, સૂકી પુરી. એના વગર તો મજા જ ન આવે!', 'Ha ha ha! Here, a dry puri. No fun without it!', 'bite')],
  vadapav: [
    L('એક બટર વડાપાઉં, લસણની ચટણી વધારે!', 'One butter vadapav, extra garlic chutney!', 'એક બટર વડાપાઉં, ચટણી મારીને! તેલમાંથી સીધું.', 'One butter vadapav with plenty of chutney! Straight from the oil.', 'bun'),
    L('ચીઝ બટાકા વડા આપો ભાઈ, ગરમ હોય તે.', 'Cheese batata vada brother, the hot ones.', 'ચીઝ વડા, હમણાં જ ઊતર્યા! સાચવજો, દાઝશો.', 'Cheese vada, fresh out! Careful, they are hot.', 'bite'),
    L('મરચાંનાં ભજિયાં આપજો, ઠંડી ઉડાડવી છે!', 'Chilli bhajiya please, I want to chase this cold away!', 'મરચાંનાં ભજિયાં! એક ખાશો એટલે કાનમાંથી ધુમાડો!', 'Chilli bhajiya! One bite and smoke comes out of your ears!', 'bite'),
    L('એક લસણ ચટણી પાઉં આપો ને.', 'One garlic chutney pav, please.', 'લસણ ચટણી પાઉં! કોઈને મળવા જવાનું હોય તો વિચારી લેજો!', 'Garlic chutney pav! Think twice if you are meeting someone!', 'bun')],
  paan: [
    L('બનારસી મીઠું પાન બનાવો, ગુલકંદ વધારે!', 'One sweet Banarasi paan, extra gulkand!', 'એક મીઠું પાન, ગુલકંદ ડબલ! સીધું મોઢામાં મૂકી દો.', 'One sweet paan, double gulkand! Pop it straight in.', 'bite'),
    L('ચોકલેટ પાન છે? એક આપો ને!', 'Got chocolate paan? One please!', 'ચોકલેટ પાન! આજકાલ બધા એ જ માંગે છે. લો.', 'Chocolate paan! Everyone asks for it these days. Here.', 'bite'),
    L('વડોદરાનો સ્પેશિયલ મુખવાસ આપજો.', 'Your Vadodara special mukhwas, please.', 'આ લો મુખવાસ! ઘરની યાદ આવી જશે.', 'Here is the mukhwas! It will remind you of home.', 'bite'),
    L('એક લીંબુ મસાલા સોડા, ફટાક અવાજ થાય એવી!', 'One lemon masala soda, the kind that pops!', 'લીંબુ મસાલા સોડા... ફટાક! પી જાઓ, ગેસ બધો બહાર.', 'Lemon masala soda... pop! Drink up.', 'glass')],
  dhaba: [
    L('મામા, સેવ ટામેટાનું શાક અને રોટલી આપો!', 'Mama, sev tameta and rotli please!', 'એક સેવ ટામેટા, કાઠિયાવાડી તીખાશ સાથે! બેસો, આવે છે.', 'One sev tameta, Kathiyawadi hot! Have a seat, it is coming.', 'bowl'),
    L('તંદૂરી રોટી અને દાળ તડકા, ઘી મારીને!', 'Tandoori roti and dal tadka, with ghee!', 'રોટી અને દાળ તડકા! ઘીમાં કંજૂસી નહીં કરું, હોં.', 'Roti and dal tadka! I will not be stingy with the ghee.', 'bowl'),
    L('બાજરાનો રોટલો અને લસણની ચટણી આપો મામા!', 'Bajra rotlo and garlic chutney, mama!', 'ગરમ રોટલો, માખણ ને લસણ ચટણી! ગામડાની મજા.', 'Hot rotlo, butter and garlic chutney! A taste of the village.', 'bun'),
    L('બે ગુલાબજાંબુ આપો, ગરમ હોં!', 'Two gulab jamun, hot ones!', 'બે ગરમ ગુલાબજાંબુ! ચાસણીમાં ડૂબેલાં છે, લો.', 'Two hot gulab jamun, soaked in syrup! Here.', 'bowl')],
  kulfi: [
    L('એક કેસર પિસ્તા કુલ્ફી આપો ને!', 'One kesar pista kulfi please!', 'કેસર પિસ્તા કુલ્ફી! આ ઠંડીમાં? વાહ, શોખીન છો!', 'Kesar pista kulfi! In this cold? A true fan!', 'stick'),
    L('એક માવા મલાઈ કુલ્ફી આપજો.', 'One mawa malai kulfi please.', 'માવા મલાઈ, માટલામાંથી સીધી! લો સાહેબ.', 'Mawa malai, straight from the matka! Here, sir.', 'stick'),
    L('રોઝ ફાલુદા કુલ્ફી બનાવો, સેવ વધારે!', 'A rose falooda kulfi, extra vermicelli!', 'રોઝ ફાલુદા! જીભ જામી જાય તો મને ના કહેતા!', 'Rose falooda! Do not blame me if your tongue freezes!', 'glass'),
    L('કાલાખટ્ટા બરફનો ગોળો આપો, જે થાય તે!', 'A kala khatta ice gola, come what may!', 'માઇનસ ત્રીસમાં બરફનો ગોળો?! ગાંડો થયો છે? લે ત્યારે!', 'An ice gola at minus thirty?! Are you mad? Fine, here!', 'stick')],
  undhiyu: [
    L('કાકા, ઊંધિયું અને પૂરી આપો, સુરતી સ્ટાઇલ!', 'Uncle, undhiyu and puri, Surti style!', 'માટલાનું ઊંધિયું ને ગરમ પૂરી! ઉત્તરાયણ યાદ આવી જશે.', 'Matka undhiyu and hot puri! It will remind you of Uttarayan.', 'bowl'),
    L('ગરમ કેસર જલેબી આપો ને કાકા!', 'Hot kesar jalebi please, uncle!', 'જલેબી, કડાઈમાંથી સીધી! ચોંટે નહીં, ધ્યાન રાખજો.', 'Jalebi straight from the pan! Mind the sticky fingers.', 'bite'),
    L('ઊંધિયું જલેબીનો કોમ્બો બનાવો, આજે ઉજવણી છે!', 'The undhiyu jalebi combo, we are celebrating!', 'અરે વાહ, કોમ્બો! જે ઉજવણી હોય, મને પણ યાદ રાખજો!', 'Oh nice, the combo! Whatever the party is, remember me too!', 'bowl'),
    L('બે લીલવાની કચોરી આપજો.', 'Two lilva kachori, please.', 'લીલવાની કચોરી, એકદમ ખસ્તા! આ લો.', 'Lilva kachori, perfectly flaky! Here you go.', 'bite')],
};
// Shop, cafe and restaurant counters, keyed by the English item name
export const COUNTER = {
  'Hot samosa': L('એક ગરમ સમોસું આપજો ને.', 'One hot samosa, please.', 'એક સમોસું, ચટણી સાથે. બીજું કંઈ?', 'One samosa with chutney. Anything else?', 'bite'),
  'Glucose biscuits': L('એક બિસ્કિટનું પેકેટ આપજો.', 'One packet of biscuits, please.', 'બિસ્કિટનું પેકેટ, આ રહ્યું!', 'A packet of biscuits, here you go!', 'bite'),
  'Energy drink': L('એક એનર્જી ડ્રિંક આપો ને.', 'One energy drink, please.', 'એનર્જી ડ્રિંક, આ લો. રાતની શિફ્ટ છે કે શું?', 'Energy drink, here. Night shift, is it?', 'glass'),
  'Double double coffee': L('એક ડબલ ડબલ કોફી, પ્લીઝ!', 'One double double, please!', 'એક ડબલ ડબલ! ઢાંકણું બરાબર બંધ છે, સાચવજો.', 'One double double! The lid is on tight, mind yourself.', 'cup'),
  'Masala chai': L('એક મસાલા ચા મળશે?', 'Could I get a masala chai?', 'મળશે જ ને! એક મસાલા ચા, ગરમાગરમ.', 'Of course! One masala chai, piping hot.', 'cup'),
  'Doughnut': L('એક ડોનટ આપજો, ચોકલેટવાળું!', 'One doughnut please, the chocolate one!', 'એક ચોકલેટ ડોનટ! છેલ્લું જ હતું, નસીબદાર છો.', 'One chocolate doughnut! It was the last one, lucky you.', 'bite'),
  'Soup and bread': L('એક ગરમ સૂપ અને બ્રેડ આપજો.', 'One hot soup and bread, please.', 'સૂપ અને બ્રેડ, હમણાં લાવું. બહાર બહુ ઠંડી છે ને?', 'Soup and bread, coming up. Cold out there, right?', 'bowl'),
  'Full plate meal': L('એક આખું ભાણું આપજો, બહુ ભૂખ લાગી છે!', 'A full plate please, I am so hungry!', 'એક આખું ભાણું! પેટ ભરીને જમજો, હોં.', 'One full plate! Eat your fill.', 'bowl'),
  'Light bite': L('કંઈક હળવો નાસ્તો આપો ને.', 'Something light, please.', 'હળવો નાસ્તો, તાજો જ છે. આ લો.', 'A light bite, freshly made. Here.', 'bite'),
  'Hot drink': L('કંઈક ગરમ પીવાનું આપો ને, થીજી ગયો!', 'Something hot to drink please, I am frozen!', 'અરે બેસો બેસો! ગરમ પીણું તરત આપું.', 'Oh, sit down! A hot drink right away.', 'cup'),
};
// brand menus have too many dishes to script one by one, so the order is built from the dish's name
export const orderFor = i => L(`એક ${i.gu} આપજો ને!`, `One ${i.en}, please!`, `એક ${i.gu}, હમણાં જ આપું!`, `One ${i.en}, coming right up!`, i.prop);
// said when the food is handed over
export const SERVED = [
  { gu: 'લો, તૈયાર છે! મજા માણો.', en: 'Here you are, ready! Enjoy.' },
  { gu: 'આ રહ્યો તમારો ઓર્ડર! ભાવે તો પાછા આવજો.', en: 'Here is your order! Come back if you like it.' },
  { gu: 'ગરમ છે, ધીમે ધીમે ખાજો!', en: 'It is hot, take it slowly!' }];
export const YUM = [
  { gu: 'વાહ! શું સ્વાદ છે યાર, મજા પડી ગઈ!', en: 'Wow! What a taste, that hit the spot!' },
  { gu: 'આહા... જાણે વડોદરા પહોંચી ગયો!', en: 'Ahh... it is like being back in Vadodara!' },
  { gu: 'ઓહો, એકદમ ગરમાગરમ! જીવ આવ્યો.', en: 'Ooh, piping hot! I feel alive again.' },
  { gu: 'બસ, હવે ઠંડીની ઐસી તૈસી!', en: 'Right, the cold can get lost now!' }];
export const DOOR = {
  order: { gu: 'હેલો, એક ઓર્ડર લખો ને, જલદી મોકલજો હોં!', en: 'Hello, take down an order please, and send it quickly!' },
  ok: { gu: 'ઓર્ડર મળી ગયો! પંદર મિનિટમાં પહોંચાડીએ છીએ.', en: 'Got your order! We will have it there in fifteen minutes.' },
  here: { gu: 'ડિલિવરી! તમારું ગરમ ખાવાનું આવી ગયું.', en: 'Delivery! Your hot food is here.' } };
// inviting people to the vault job
export const HEIST_TALK = {
  ask: { gu: 'સાંભળ, ખજાનો વૉલ્ટનું કામ છે. મારી સાથે આવીશ?', en: 'Listen, there is a job at the Khajano Vault. Are you in?' },
  yes: [{ gu: 'હું તૈયાર છું! ભાગ સરખો, હોં!', en: 'I am in! Equal shares, mind you!' }, { gu: 'અરે વાહ, ફિલ્મ જેવું! ચાલ, નીકળીએ!', en: 'Oh wow, just like the movies! Come on, let us go!' }, { gu: 'મમ્મીને ના કહેતો... પણ હું આવું છું!', en: 'Do not tell Mum... but I am coming!' }],
  no: [{ gu: 'ના ભાઈ ના! મારે પીઆરનું ફોર્મ બાકી છે, જેલમાં નથી જવું!', en: 'No way! My PR application is pending, I am not going to jail!' }, { gu: 'અત્યારે નહીં યાર, કામ પર છું.', en: 'Not now, I am at work.' }],
  hack: [{ gu: 'તું સ્ક્રીન પર ધ્યાન રાખ, હું દરવાજો જોઉં છું!', en: 'You watch the screen, I will watch the door!' }, { gu: 'શાંતિથી કર, ઉતાવળ નથી. પેટર્ન યાદ રાખ!', en: 'Take it easy, no rush. Remember the pattern!' }],
  in: [{ gu: 'ખૂલી ગયું! જલદી, થેલા ભરો!', en: 'It is open! Quick, fill the bags!' }, { gu: 'બાપ રે, આટલું બધું સોનું?!', en: 'Oh my, all this gold?!' }],
  grab: [{ gu: 'આ થેલો મારો! ચાલો ચાલો!', en: 'I have got this bag! Move, move!' }, { gu: 'જલદી કરો, પોલીસ આવતી હશે!', en: 'Hurry up, the police must be coming!' }],
  bad: [{ gu: 'અરે ખોટું બટન! ફરીથી કર, જલદી!', en: 'Wrong button! Do it again, quickly!' }] };
