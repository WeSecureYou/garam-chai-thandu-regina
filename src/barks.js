// Things people call out, sorted by what is going on when they say it.
// f: said by a woman. s: seasons it fits. w: weather or hour it needs.
const L = (gu, en, o) => ({ gu, en, ...o }), W = ['spring', 'summer', 'fall'];
export const STREET = [
  L('આજે તો તડકો એવો મસ્ત છે કે ઘરે બેસવાનું મન જ નથી થતું.', 'With sun like this, who wants to sit at home?', { s: ['spring', 'summer'], w: 'sun' }),
  L('ચાલો વસ્કાના પાર્કમાં આંટો મારીએ, ઝાડ કેવાં લીલાંછમ થઈ ગયાં છે!', 'Let us walk around Wascana Park, look how green the trees are!', { f: 1, s: ['summer'], w: 'dry' }),
  L('રાતે દસ વાગ્યા સુધી અજવાળું! અહીં તો રાત પડવાનું નામ જ નથી લેતી.', 'Light until ten at night! The dark just refuses to come here.', { s: ['summer'], w: 'evening' }),
  L('મચ્છર તો એવા મોટા છે કે પોતે જ પાર્કિંગ માંગે!', 'The mosquitoes are so big they need their own parking!', { f: 1, s: ['summer'] }),
  L('ગરમીમાં એક ઠંડી છાશ મળી જાય ને, તો બસ મોજ પડી જાય.', 'One glass of cold chaas in this heat and life is good.', { s: ['summer'], w: 'warm' }),
  L('બગીચામાં ફૂલ તો જો, જાણે કમાટીબાગ અહીં આવી ગયો!', 'Look at the flowers, as if Kamati Baug moved here!', { f: 1, s: ['summer'], w: 'day' }),
  L('આજે સાંજે પાર્કમાં ક્રિકેટ રમવું છે, એક બોલર ખૂટે છે. આવીશ?', 'Cricket in the park this evening and we are one bowler short. Coming?', { s: ['spring', 'summer'], w: 'dry' }),
  L('છોકરાઓને લઈને તળાવે જવું છે, આઇસક્રીમ વગર ઘરે નહીં આવે.', 'Taking the kids to the lake. They will not come home without ice cream.', { f: 1, s: ['summer'], w: 'day' }),
  L('રસ્તાનું કામ ચાલુ થયું એટલે સમજવાનું કે ઉનાળો પાકો!', 'When the road work starts, you know it is really summer!', { s: ['summer'] }),
  L('મારા ટામેટાના છોડમાં પહેલું ટામેટું આવ્યું! આખી શેરીને બતાવ્યું.', 'My plant grew its first tomato! I showed the whole street.', { f: 1, s: ['summer'] }),
  L('સાયકલ લઈને નીકળ્યો છું, પેટ્રોલ બચે ને પેટ પણ ઘટે!', 'I am out on my bike. Saves gas and shrinks the belly!', { s: W, w: 'dry' }),
  L('અરે જો, પેલો હંસ બચ્ચાં લઈને રોડ ક્રોસ કરે છે. કેવું વહાલું લાગે છે!', 'Look, that goose is taking her babies across the road. So sweet!', { f: 1, s: ['spring', 'summer'], w: 'day' }),
  L('અહીં ઝાડ નીચે ખાટલો ઢાળીને સૂઈ જવાની મજા આવે, સાચું કહું છું.', 'A khatlo under this tree and a long nap. I mean it.', { s: ['summer'], w: 'sun' }),
  L('આ તડકામાં અથાણું મૂક્યું હોય તો બે દિવસમાં તૈયાર!', 'Put pickles out in this sun and they are ready in two days!', { f: 1, s: ['summer'], w: 'sun' }),
  L('બાપ રે, આ તો વડોદરાનો મે મહિનો અહીં આવી ગયો!', 'My goodness, Vadodara in May has followed us here!', { w: 'hot' }),
  L('પાણીની બોટલ સાથે રાખજે ભાઈ, તડકો માથે ચડી જશે.', 'Keep a water bottle with you, this sun goes to your head.', { f: 1, w: 'hot' }),
  L('એસીવાળી દુકાનમાં ખાલી જોવાના બહાને ઘૂસી જાઉં છું!', 'I walk into shops with air conditioning and pretend to look around!', { w: 'hot' }),
  L('છત્રી ઘરે ભૂલ્યો ને વરસાદ ચાલુ! મારું નસીબ જ એવું છે.', 'I left my umbrella at home and it starts raining. Just my luck!', { w: 'rain' }),
  L('આવા વરસાદમાં તો ગરમ ભજિયાં ને આદુવાળી ચા જ જોઈએ.', 'Rain like this needs hot bhajiya and ginger chai.', { f: 1, w: 'rain' }),
  L('ભીની માટીની સુગંધ આવી! સીધું ગામ યાદ આવી ગયું.', 'That smell of wet earth! Takes me straight back to my village.', { s: W, w: 'rain' }),
  L('જલ્દી ચાલો, બસ સ્ટોપ નીચે ઊભા રહી જઈએ, પલળી જવાશે.', 'Quick, get under the bus stop or we will be soaked.', { f: 1, w: 'rain' }),
  L('ખાબોચિયાંથી દૂર ચાલજે, ગાડીવાળા નવડાવી દેશે!', 'Stay away from the puddles or the cars will give you a bath!', { w: 'rain' }),
  L('ગાજવીજ બહુ છે હોં, ઝાડ નીચે ઊભા ના રહેશો.', 'That is a lot of thunder. Do not stand under a tree.', { f: 1, w: 'storm' }),
  L('જો ને, ઝાડનાં પાંદડાં કેવાં સોનેરી થઈ ગયાં છે!', 'Look how golden the leaves have turned!', { s: ['fall'], w: 'day' }),
  L('નવરાત્રિ આવે છે! મેં તો ચણિયાચોળી કાઢી જ રાખી છે.', 'Navratri is coming! My chaniya choli is already out.', { f: 1, s: ['fall'] }),
  L('પાંદડાં વાળી વાળીને કમર દુખી ગઈ, ભાઈ.', 'My back is gone from raking all these leaves.', { s: ['fall'] }),
  L('હવામાં થોડી ટાઢક આવી, હવે સાંજની ચા વધારે મીઠી લાગશે.', 'The air has a little bite now. Evening chai will taste better.', { f: 1, s: ['fall'], w: 'dry' }),
  L('છેવટે ઘાસ દેખાયું! મને તો લાગ્યું હતું કે રંગ જ ભૂલી ગયા.', 'Grass at last! I thought we had forgotten the colour.', { s: ['spring'] }),
  L('ઝાડ પર નવી કૂંપળો ફૂટી છે, કેવું તાજું લાગે છે!', 'New buds on the trees, everything feels fresh!', { f: 1, s: ['spring'], w: 'day' }),
  L('સાયકલ બહાર કાઢવાનો ટાઈમ આવી ગયો, ટાયરમાં હવા ભરી લઉં.', 'Time to bring the bike out. Let me pump up the tyres.', { s: ['spring'], w: 'dry' }),
  L('રાતે શહેર કેવું શાંત લાગે છે, ને લાઇટો કેવી ચમકે છે!', 'The city is so quiet at night, and look at those lights!', { w: 'night' }),
  L('મોડું થઈ ગયું, મમ્મીનો ફોન આવે એ પહેલાં ઘરે પહોંચું.', 'It is late. Let me get home before Mum calls.', { f: 1, w: 'night' }),
  L('સવાર સવારમાં ચા વગર વાત નહીં કરવાની, એ મારો નિયમ છે.', 'No talking before my morning chai. That is my rule.', { w: 'morning' }),
  L('આજે સવારે ઊઠી ગઈ એ જ મોટી વાત છે, બાકી બધું બોનસ!', 'I got up this morning. Everything else is a bonus!', { f: 1, w: 'morning' }),
];
// stuck behind you
export const HELD = [
  L('ભાઈ, રોડ વચ્ચે કેમ ઊભો છે? ગાડી બગડી છે કે મગજ?', 'Why are you parked in the middle of the road? Is it the car or your brain?'),
  L('સાઈડ આપ ને યાર, પાછળ આખી લાઈન લાગી છે!', 'Let us past, there is a whole line behind you!'),
  L('અહીં પાર્કિંગ નથી ભાઈ, રસ્તો છે રસ્તો!', 'This is not a parking spot, it is a road!'),
  L('પેટ્રોલ ખલાસ થયું કે શું? ધક્કો મારું?', 'Out of gas or what? Want a push?'),
];
// just hit by you
export const CRASH = [
  L('અરે મારી નવી ગાડી! હજી તો લોનનો પહેલો હપ્તો પણ નથી ભર્યો!', 'My new car! I have not even made the first payment!'),
  L('આ ડેન્ટના પૈસા કોણ આપશે? તું કે તારો વીમો?', 'Who pays for this dent? You or your insurance?'),
  L('એસજીઆઈમાં ફોન કર હવે, આખો દિવસ ફોર્મ ભરવાં પડશે!', 'Now call SGI. We will be filling out forms all day!'),
  L('જરા જોઈને ચલાવ ને ભાઈ! બ્રેક શોભા માટે નથી આપી!', 'Look where you are going! The brakes are not decoration!'),
  L('વાગ્યું તો નથી ને? ગાડી છોડ, માણસ સલામત તો બધું સલામત.', 'You are not hurt, are you? Forget the car, people matter more.'),
  L('હવે ઘરે શું કહીશ? ગાડી તો મારી વાઇફની છે!', 'What do I say at home? This is my wife’s car!'),
];
// you just took their car
export const STOLEN = [
  L('ઓય! એ મારી ગાડી છે! પાછી આપ!', 'Hey! That is my car! Give it back!'),
  L('ચોર ચોર! કોઈ પોલીસને ફોન કરો!', 'Thief! Somebody call the police!'),
  L('અરે ભાઈ, અંદર મારું ટિફિન છે, એ તો આપતો જા!', 'My lunch is in there, at least hand me that!'),
  L('હમણાં જ ધોવડાવી હતી ગાડી, અલ્યા શરમ કર!', 'I just had it washed! Have some shame!'),
  L('લઈ જા, પણ પેટ્રોલ ભરાવીને પાછી મૂકજે!', 'Fine, take it, but bring it back with a full tank!'),
  L('મારી ગાડી! હજી તો હપ્તા બાકી છે, બકા!', 'My car! I am still paying for it!'),
];
export const RIDE = [
  L('ભાઈ, આ રિક્ષા ભાડે લીધી છે કે પોતાની છે?', 'Is this rickshaw rented or your own?'),
  L('જરા ગીત વગાડો ને, મુસાફરી મજાની થઈ જાય.', 'Play a song, it will make the ride fun.'),
  L('કેટલાં વર્ષથી અહીં રિક્ષા ચલાવો છો?', 'How many years have you been driving a rickshaw here?'),
  L('ઘરે કોઈ માનશે નહીં કે રેજાઈનામાં રિક્ષા મળી! એક ફોટો પાડી લઉં.', 'Nobody at home will believe I found a rickshaw in Regina! Let me take a photo.'),
  L('આ રસ્તેથી જલ્દી પહોંચાશે કે પેલા રસ્તેથી?', 'Is this way faster, or the other one?'),
  L('બસ કરતાં આમાં હવા મસ્ત આવે છે હોં!', 'The breeze in here beats the bus!', { s: W, w: 'dry' }),
];
export const CHASE = [
  L('ભાગવાથી કંઈ નહીં વળે, ગાડી બાજુમાં લો!', 'Running will not help. Pull over!', { car: 1 }),
  L('ઊભા રહો! આખું શહેર કેમેરામાં છે, ક્યાં જશો?', 'Stop! The whole city has cameras, where will you go?'),
  L('ઊભો રહે! દોડવાનું બંધ કર, મેં હજી સવારની ચા પણ નથી પીધી!', 'Stop running! I have not even had my morning chai!', { foot: 1 }),
  L('આગળના ચાર રસ્તા બંધ કરો, એ આ બાજુ આવે છે!', 'Close the next intersection, he is coming this way!', { car: 1 }),
];
