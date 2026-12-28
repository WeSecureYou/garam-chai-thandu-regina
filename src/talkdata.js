// Street conversations, roommate chatter, random scenarios, and short reactions for Garam Chai, Thandu Regina.
// Plain ES module, data only, zero imports. Every line is { gu, en } <= 110 chars, no emoji.

export const CONVOS = [
  {
    id: 'student',
    role: { gu: 'આંતરરાષ્ટ્રીય વિદ્યાર્થી', en: 'International Student' },
    hi: { gu: 'હેલ્લો ભાઈ! કેમ્પસ બાજુથી આવો છો કે શું?', en: 'Hey bro! Heading back from campus?' },
    liked: { gu: 'અરે જીગો ભાઈ! તમને જોઈને ચા પીવાનું મન થઈ ગયું!', en: 'Hey Jigo! Seeing you always makes me crave chai!' },
    hated: { gu: 'અરે યાર, આજે મૂડ ખરાબ ન કરતા પ્લીઝ.', en: 'Hey man, please do not ruin my mood today.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'આ રેજાઈનાના -૩૦માં અસાઇનમેન્ટ કરવા સવારમાં કઈ રીતે ઉઠવું?', en: 'How do I even wake up at 7 AM in -30C for a class quiz?' },
        a: [
          { t: { gu: 'રાત્રે આદુ-એલચીવાળી ચાનો થર્મોસ બેડ પાસે રાખ, સવાર મસ્ત જશે.', en: 'Keep a thermos of ginger chai by your bed—best winter alarm.' }, bond: 10, mood: 4, next: 'b' },
          { t: { gu: 'રજાઈમાંથી જ લેપટોપ ખોલીને હાજરી ભરી દેવાની, બકા!', en: 'Open the laptop from under three blankets and claim wifi lag!' }, bond: 6, mood: 5, next: 'c' },
          { t: { gu: 'એલાર્મ મૂકતા ના આવડે તો ઘરે પાછો જતો રહે ને.', en: 'If you cannot handle an alarm, maybe fly back home.' }, bond: -14, mood: -4, reply: { gu: 'ઓ ભાઈ, થોડી સહાનુભૂતિ રાખો. બાય!', en: 'Whoa man, keep the attitude. Bye!' } }
        ]
      },
      b: {
        say: { gu: 'સાચી વાત! પણ પાછું આ મેસેજ-ગુરુ જેવું પાર્ટ-ટાઈમ કામ ક્યાં શોધવું?', en: 'Smart tip! Any idea where I can snag an easy part-time shift?' },
        a: [
          { t: { gu: 'કોર્નવોલ સેન્ટરની ફૂડ કોર્ટમાં ટ્રાય કર, જમવાનુંય ફ્રી મળશે.', en: 'Try the Cornwall food court—tips plus a free hot meal.' }, bond: 12, mood: 4, next: 'd' },
          { t: { gu: 'મારા માટે સ્નો સાફ કર, હું સમોસામાં પગાર આપીશ!', en: 'Shovel my driveway—I pay strictly in hot samosas!' }, bond: 8, mood: 6, reply: { gu: 'હાહા, બે સમોસા એડવાન્સમાં રાખજે! ચલ મળીએ.', en: 'Haha, keep two samosas ready as deposit! Catch you later.' } },
          { t: { gu: 'રેઝ્યુમે બનાવતા શીખ પહેલા, મને શું પૂછે છે?', en: 'Learn to write a resume first, why ask me?' }, bond: -10, reply: { gu: 'ઠીક છે ભાઈ, જાતે જ શોધી લઈશ.', en: 'Alright bro, I will figure it out myself.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા પ્રોફેસર પકડી લેશે! પણ ઘરનું જમવાનું બહુ યાદ આવે છે યાર.', en: 'Haha prof would catch me! Still, I miss home food bad.' },
        a: [
          { t: { gu: 'ચિંતા ન કર, સાંજે ઘરે આવ—આપણે ગરમ ખીચડી-કઢી બનાવીશું.', en: 'Drop by tonight—we are making steaming khichdi and kadhi.' }, bond: 14, mood: 6, reply: { gu: 'સાચે?! તું તો મોટો ભાઈ નીકળ્યો યાર!', en: 'For real?! You are an absolute lifesaver, bro!' } },
          { t: { gu: 'ફોનમાં મમ્મીના વિડીયો કોલ સામે મેગી ખાઈ લે, ફીલ આવી જશે.', en: 'Eat instant noodles on video call with Mum—instant nostalgia.' }, bond: 6, mood: 4, reply: { gu: 'આ આઈડિયા મસ્ત છે! ટ્રાય કરું છું.', en: 'Okay that actually works! Trying that tonight.' } },
          { t: { gu: 'બ્રેડ ખાઈને ચલાવ, અહીં કોઈ લાડવા નથી આપતું.', en: 'Eat plain bread and deal with it, nobody serves feasts here.' }, bond: -10, reply: { gu: 'વાહ, કેટલી મીઠી સલાહ આપી. આવજે.', en: 'Wow, super warm advice. Later.' } }
        ]
      },
      d: {
        say: { gu: 'થેન્ક્સ જીગો! તને કોફી પીવડાવું કે આ ૫ ડોલરની ટીપ રાખીશ?', en: 'Thanks Jigo! Can I grab you coffee or pass you five bucks?' },
        a: [
          { t: { gu: 'ના રે બકા, સ્ટુડન્ટના પૈસા ન લેવાય. ખાલી ખુશ રહે!', en: 'No way buddy, keep your cash. Just crush that exam!' }, bond: 12, mood: 6, reply: { gu: 'દિલ જીતી લીધું ભાઈ! ફરી મળીશું.', en: 'Heart of gold, bro! See you around.' } },
          { t: { gu: '૫ ડોલરમાં બે ચા આવશે, લાવ હમણાં જ ઉડાવીએ!', en: 'Five bucks buys two chais—hand it over, let us split!' }, bond: 8, cash: 5, mood: 4, reply: { gu: 'હાહા, ડબલ-ડબલ ચા પાક્કી! બાય!', en: 'Haha double chai it is! Take care!' } },
          { t: { gu: 'આટલામાં શું થાય? વીસ હોય તો વાત કર.', en: 'What does five bucks buy? Come back with twenty.' }, bond: -15, reply: { gu: 'સોરી ભાઈ, ભૂલ થઈ ગઈ.', en: 'Sorry I offered, man.' } }
        ]
      }
    }
  },
  {
    id: 'hockey_mom',
    role: { gu: 'હોકી મોમ', en: 'Hockey Mom' },
    hi: { gu: 'અરે હેલ્લો! રીંક પાસે પાર્કિંગ જોઈ છે કે બધું ફુલ છે?', en: 'Hi there! Did you see any open spots near the rink?' },
    liked: { gu: 'ઓહ જીગો! અમારા ટીમ ચીયર લીડર પાછા આવી ગયા!', en: 'Oh Jigo! Our favourite sideline cheerleader is back!' },
    hated: { gu: 'આજે સવારે મારી સાથે ઠેકડી ન કરતા હો.', en: 'Do not start with your jokes this morning.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'સવારના ૫ વાગ્યે છોકરાઓને હોકી પ્રેક્ટિસમાં લાવીને થાકી ગઈ—તમે કેમ જાગ્યા?', en: 'Up at 5 AM for kids hockey practice—what got you out so early?' },
        a: [
          { t: { gu: 'ગરમ ચા અને સસ્કેચવનની તાજી હવા મને ખેંચી લાવી મેમ.', en: 'Hot chai and that crisp prairie sunrise pulled me out, maam.' }, bond: 10, mood: 4, next: 'b' },
          { t: { gu: 'મારા રૂમમેટે કીધું બહાર વડાપાંવ મળે છે, અફવા નીકળી!', en: 'Roommate swore a vadapav cart opened at dawn—total scam!' }, bond: 8, mood: 6, next: 'c' },
          { t: { gu: 'તમારી ગાડીના હોર્નથી આખો રોડ જાગી ગયો એટલે!', en: 'Your loud minivan horn woke up half of Regina!' }, bond: -12, mood: -4, reply: { gu: 'એક્સક્યુઝ મી! મારું હોર્ન એકદમ નોર્મલ છે.', en: 'Excuse me! My horn is completely polite.' } }
        ]
      },
      b: {
        say: { gu: 'હાહા, તારે ત્યાં વડોદરામાં પણ છોકરાઓ આવી ઠંડીમાં રમે છે કે શું?', en: 'Haha, do kids in Vadodara play sports in freezing weather too?' },
        a: [
          { t: { gu: 'ના, અમારે ૩૮ ડીગ્રીમાં સ્ટ્રીટ ક્રિકેટ રમીએ છીએ—અલગ જ મજા છે!', en: 'Nope, we play street cricket at 38C—sweat instead of frostbite!' }, bond: 10, mood: 4, next: 'd' },
          { t: { gu: 'ત્યાં ૧૫ ડીગ્રીમાં તો મમ્મી મંકી કેપ પહેરાવી દે છે!', en: 'At 15C back home, mothers force wool monkey-caps on everyone!' }, bond: 10, mood: 6, reply: { gu: 'ઓહ હું એ જ કરું છું! સરસ લાગ્યું મળીને!', en: 'Oh I am totally that mom! Lovely chatting!' } },
          { t: { gu: 'આઈસ હોકી બોરિંગ લાગે છે, અમારું ક્રિકેટ બેસ્ટ.', en: 'Ice hockey looks boring anyway, cricket is way better.' }, bond: -12, reply: { gu: 'ભઈ, અહીં હોકીની મજાક ન કરાય!', en: 'Careful now, never insult hockey in Saskatchewan!' } }
        ]
      },
      c: {
        say: { gu: 'વડાપાંવ તો નથી, પણ મારી પાસે થર્મોસમાં હોટ ચોકલેટ છે—પીવી છે?', en: 'No vadapav here, but I have spare hot chocolate—want a cup?' },
        a: [
          { t: { gu: 'ચોક્કસ મેમ, આ ઠંડીમાં તો એ અમૃત જેવું લાગશે!', en: 'Yes please maam, in this wind that is liquid gold!' }, bond: 12, mood: 6, reply: { gu: 'લે, હાથ ગરમ કર! ગો રફરાઈડર્સ!', en: 'Here, warm those fingers! Have a great day!' } },
          { t: { gu: 'જો એમાં આદુ નાખેલું હોય તો ડબલ કપ આપો!', en: 'Only if you sneaked some ginger in—make it a double!' }, bond: 8, mood: 5, reply: { gu: 'હાહા, આવતી વખતે મસાલો લઈ આવીશ. બાય!', en: 'Haha, I will bring spice next game. Bye!' } },
          { t: { gu: 'ના, બહુ મીઠું હશે—મારો ડાયટ બગડી જશે.', en: 'No thanks, probably too sugary for me.' }, bond: -8, reply: { gu: 'સારું, તારી મરજી. ચાલ જાઉં.', en: 'Suit yourself then. Bye.' } }
        ]
      },
      d: {
        say: { gu: 'મારા દીકરાને ક્રિકેટ શીખવું છે—વિકેન્ડમાં બેટ પકડતા શીખવીશ?', en: 'My kid wants to try cricket—could you show him a grip sometime?' },
        a: [
          { t: { gu: 'હા બિલકુલ! પાર્કમાં ટેનિસ બોલથી મસ્ત બેટિંગ કરાવીશ.', en: 'Anytime! A tennis ball in the park and he will be hitting sixes.' }, bond: 14, cash: 10, mood: 6, reply: { gu: 'વાહ, આ કોફીના ૧૦ ડોલર રાખ! થેન્ક યુ!', en: 'Awesome, take $10 for coffee—see you Saturday!' } },
          { t: { gu: 'પેલા સ્નોમાં હેલ્મેટ પહેરીને ઊભા રહેવું પડશે હો!', en: 'Only if he wears his hockey helmet against my fast spin!' }, bond: 10, mood: 5, reply: { gu: 'હાહા, પાક્કું! બહુ મજા આવશે.', en: 'Haha deal! He is going to love it.' } },
          { t: { gu: 'મારો ટાઈમ મોંઘો છે, ફી વગર નહીં આવું.', en: 'My coaching time is expensive, pay up first.' }, bond: -14, reply: { gu: 'ભઈ તારી ફી તારી પાસે રાખ. બાય.', en: 'Keep your coaching then. Goodbye.' } }
        ]
      }
    }
  },
  {
    id: 'farmer',
    role: { gu: 'નિવૃત્ત ખેડૂત', en: 'Retired Farmer' },
    hi: { gu: 'નમસ્તે દીકરા! આજે સસ્કેચવનનો પવન કેવો લાગે છે?', en: 'Morning son! How is that prairie wind treating you?' },
    liked: { gu: 'આવ ભાઈ જીગો! મારા અસલી ગુજરાતી દોસ્ત!', en: 'There is Jigo! My favourite Vadodara fella!' },
    hated: { gu: 'ઓહ, શહેરનો પેલો ઉતાવળિયો છોકરો આવ્યો.', en: 'Oh, the impatient city kid again.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'મેં ૪૦ વર્ષ ઘઉં અને કેનોલા ઉગાડ્યા—તારા વડોદરામાં શું પાકે છે?', en: 'I farmed wheat and canola forty years—what grows back in Vadodara?' },
        a: [
          { t: { gu: 'કાકા, અમારે ત્યાં કપાસ, તમાકુ અને મીઠી કેરીઓ પાકે છે!', en: 'Sir, we grow cotton, tobacco, and the sweetest mangoes!' }, bond: 10, mood: 4, next: 'b' },
          { t: { gu: 'મારા મામાના ખેતરમાં તો કૂતરાં અને બકરીઓ વધારે ઉગે છે!', en: 'On my uncles farm, mostly stray goats and mischief!' }, bond: 8, mood: 6, next: 'c' },
          { t: { gu: 'મને ખેતીમાં જરાય રસ નથી, આઈટીનો જમાનો છે.', en: 'Farming sounds dull, everything is tech now.' }, bond: -14, mood: -4, reply: { gu: 'કમ્પ્યુટર ખાઈને પેટ નહીં ભરાય દીકરા. ચાલ!', en: 'Try eating a laptop for supper, kid. Good day!' } }
        ]
      },
      b: {
        say: { gu: 'મીઠી કેરી! કદી અહીં સફરજનના બગીચા જોયા છે કે ખાલી સ્નો જ જોયો?', en: 'Fresh mangoes! Have you seen prairie orchards or just snowbanks?' },
        a: [
          { t: { gu: 'હજી બરફ જ જોયો છે કાકા, ઉનાળામાં જરૂર જોઈશ.', en: 'Only snowbanks so far sir, cannot wait for summer.' }, bond: 10, mood: 4, next: 'd' },
          { t: { gu: 'આઈસ-ક્યુબની ખેતી કરવી હોય તો અહીં બેસ્ટ જમીન છે!', en: 'If I ever farm ice cubes, Regina is prime real estate!' }, bond: 8, mood: 5, reply: { gu: 'હાહા, સારી મજાક કરી! ખુશ રહે દીકરા.', en: 'Haha good one! Stay warm out there, son.' } },
          { t: { gu: 'બધું સરખું જ લાગે છે, સફરજનમાં શું જોવાનું?', en: 'Trees are trees, nothing exciting about apples.' }, bond: -10, reply: { gu: 'ઉતાવળમાં દુનિયા નથી દેખાતી ભાઈ.', en: 'You miss a lot rushing around, fella.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા, બકરીઓ તો ટ્રેક્ટર કરતાય વધારે તોફાની હોય! ચા પીવી છે?', en: 'Haha goats cause more trouble than old tractors! Want coffee?' },
        a: [
          { t: { gu: 'ચોક્કસ કાકા, વાતો કરતા કરતા ગરમ કપ પીએ.', en: 'Would love one sir, always time for a farm story.' }, bond: 12, mood: 6, reply: { gu: 'વાહ! જાળવીને ચાલજે, બરફ લપસણો છે.', en: 'Good lad! Watch the ice on that corner.' } },
          { t: { gu: 'કોફી સાથે થોડા દાળવડા મળી જાય તો સ્વર્ગ!', en: 'Throw in fried fritters and I am moving to your farm!' }, bond: 8, mood: 5, reply: { gu: 'મારી પત્નીએ બેક કરેલા મફિન ચાલશે ને? આવજે!', en: 'Best I can do is fresh bran muffins! Take care!' } },
          { t: { gu: 'અહીં ઉભા રહેવાનો ટાઈમ નથી, બાય.', en: 'No time to stand around chatting, bye.' }, bond: -10, reply: { gu: 'સારું, તારું કામ પતાવ ત્યારે.', en: 'Alright then, off you go.' } }
        ]
      },
      d: {
        say: { gu: 'ઉનાળામાં મારા દીકરાના ફાર્મ પર કૂદકો મારજે—ટ્રેક્ટર ચલાવતા શીખવું?', en: 'Come out to my sons farm this July—wanna steer a tractor?' },
        a: [
          { t: { gu: 'અરે વાહ કાકા, સપનું પૂરું થઈ જશે! જરૂર આવીશ.', en: 'Seriously?! That would be a dream, count me in!' }, bond: 14, mood: 8, reply: { gu: 'પાક્કું રહ્યું દીકરા! સરસ દિવસ જાય.', en: 'It is a date, son! Have a fine day.' } },
          { t: { gu: 'ટ્રેક્ટર પર વડોદરાના ડીજે ગીતો વગાડી શકાય ને?', en: 'Only if we blast Gujarati garba from the tractor cab!' }, bond: 10, mood: 6, reply: { gu: 'હાહા, ગાયોય નાચવા લાગશે! મળીએ!', en: 'Haha the cows will dance! See you then!' } },
          { t: { gu: 'ટ્રેક્ટર ધીમું ચાલે, મને તો સ્પોર્ટ્સ કાર ગમે.', en: 'Tractors are way too slow, I only drive fast.' }, bond: -8, reply: { gu: 'તો ધીરે ચલાવજે બરફમાં, બકા!', en: 'Careful with that speed on black ice, kid!' } }
        ]
      }
    }
  },
  {
    id: 'bus_driver',
    role: { gu: 'બ્રેક પર બસ ડ્રાઈવર', en: 'Bus Driver on Break' },
    hi: { gu: 'હેય મિત્ર! બસ પકડવી છે કે ખાલી હવા ખાવા નીકળ્યો?', en: 'Hey buddy! Catching Route 7 or just enjoying the freeze?' },
    liked: { gu: 'ઓય વડોદરા બસ-માસ્ટર! કેમ ચાલે છે સફર?', en: 'Hey there Vadodara! How are the streets treating you?' },
    hated: { gu: 'અલ્યા, બસ આગળથી સાઈડમાં હટજે હો આજે.', en: 'Just stay clear of my bus lane today, pal.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'આજે સ્નોમાં બ્રેક મારવી એટલે સ્કેટિંગ જેવું છે—તું ગાડી કેમ ચલાવે છે?', en: 'Braking in this slush feels like curling—how do you drive here?' },
        a: [
          { t: { gu: 'ધીરે ધીરે અને આગળની ગાડીથી ડબલ જગ્યા રાખીને ભઈ.', en: 'Slow and steady, leaving double space ahead, boss.' }, bond: 10, mood: 3, next: 'b' },
          { t: { gu: 'ભગવાનનું નામ લઈને અને બે હાથે સ્ટીયરિંગ પકડીને!', en: 'One prayer, both hands on the wheel, and pure vibes!' }, bond: 8, mood: 6, next: 'c' },
          { t: { gu: 'હું તો ફુલ સ્પીડમાં ચલાવું, બસવાળા બધા રસ્તો રોકી રાખે છે.', en: 'I drive fast—city buses are the ones blocking everyone.' }, bond: -14, mood: -4, reply: { gu: 'એલા ૪૦ ફૂટની બસ તારા માટે ઉડી નહીં શકે. બાય!', en: 'This 40-foot bus cannot sprout wings for you. Later!' } }
        ]
      },
      b: {
        say: { gu: 'વાહ, સમજદાર છોકરો! આ શિયાળાની ટ્રીપમાં સૌથી વધુ શું ગમ્યું?', en: 'Smart driver! What is your favourite spot along the bus routes?' },
        a: [
          { t: { gu: 'વસ્કાના લેક પાસેનો સૂર્યાસ્ત, સાચે જ ફિલ્મી લાગે છે.', en: 'Sunset over Wascana Lake—looks straight out of a movie.' }, bond: 12, mood: 5, reply: { gu: 'એકદમ સાચી વાત! મારો બ્રેક પત્યો, ચાલ બાય!', en: 'Nothing beats that view! Back on shift—see ya!' } },
          { t: { gu: 'દરેક સ્ટોપ પાસે રહેલી ગરમ ચાની દુકાન!', en: 'Whichever stop drops me closest to hot samosas!' }, bond: 8, mood: 4, reply: { gu: 'હાહા, મને પણ એ જ સ્ટોપ ગમે છે! આવજે.', en: 'Haha same here, pal! Ride safe!' } },
          { t: { gu: 'કંઈ ખાસ નહીં, બધું સફેદ સફેદ જ દેખાય છે.', en: 'Nothing really, everything just looks flat and white.' }, bond: -8, reply: { gu: 'તારી આંખોને રંગીન ચશ્માની જરૂર છે ભાઈ.', en: 'Need brighter sunglasses then, buddy.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા, સાચું કીધું! બાય ધ વે, મારી બસમાં કોઈ ભૂલેલું છત્રી મળ્યું—લેવું છે?', en: 'Haha honest! Hey, someone left a spare umbrella—need one?' },
        a: [
          { t: { gu: 'ખોવાયેલી વસ્તુ લોસ્ટ-એન્ડ-ફાઉન્ડમાં જ રાખો ભઈ, માલિક આવશે.', en: 'Keep it in lost-and-found boss, its owner might come back.' }, bond: 12, mood: 4, reply: { gu: 'સાચો માણસ છે તું! સલામ ભાઈ.', en: 'Good heart, man! Respect.' } },
          { t: { gu: 'આ સ્નોમાં છત્રી ઉડીને કેનેડા પાર કરી જશે!', en: 'In Regina wind an umbrella would carry me clean across Canada!' }, bond: 8, mood: 6, reply: { gu: 'હાહા, એય વાત સાચી! ધ્યાન રાખજે.', en: 'Haha true, you would land in Winnipeg! Later!' } },
          { t: { gu: 'લાવ આપી દે, વરસાદમાં કામ લાગશે.', en: 'Sure hand it over, nobody checks lost-and-found.' }, bond: -12, reply: { gu: 'એલા મજાક કરતો હતો, બીજાનું ન લેવાય!', en: 'I was kidding man, I cannot just give it away!' } }
        ]
      }
    }
  },
  {
    id: 'nurse',
    role: { gu: 'નાઈટ શિફ્ટ પછીની નર્સ', en: 'Post-Shift Nurse' },
    hi: { gu: 'ગુડ મોર્નિંગ... આઈ થીંક મોર્નિંગ જ છે ને?', en: 'Good morning... it is morning right now, right?' },
    liked: { gu: 'અરે જીગો! તને જોઈને થોડી ઊંઘ ઉડી ગઈ!', en: 'Hey Jigo! Your grin actually woke me up a bit!' },
    hated: { gu: 'પ્લીઝ ધીમે બોલ, ૧૨ કલાકની શિફ્ટ પતાવી છે.', en: 'Please keep it down, I just worked twelve hours.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: '૧૨ કલાકની નાઈટ શિફ્ટ પછી હવે ઊંઘવા જાઉં કે નાસ્તો કરું?', en: 'Twelve-hour night shift done—crash straight to bed or eat first?' },
        a: [
          { t: { gu: 'ગરમ સૂપ કે પૌંઆ ખાઈને સુઈ જાવ, ખાલી પેટે ઊંઘ નહીં આવે.', en: 'Have a warm bite first—you will sleep way better fed.' }, bond: 12, mood: 4, next: 'b' },
          { t: { gu: 'ઓશીકું દેખાય ત્યાં જ ઢળી પડો, નાસ્તો સાંજે થશે!', en: 'Faceplant onto the nearest pillow, breakfast can wait till dusk!' }, bond: 6, mood: 5, next: 'c' },
          { t: { gu: 'ડબલ કોફી પીને ફરી કામે લાગી જાવ, ઊંઘ શું છે?', en: 'Chug two espressos and keep going, sleep is overrated.' }, bond: -12, mood: -4, reply: { gu: 'મેડિકલ સાયન્સ ના પાડે છે ભાઈ. બાય.', en: 'Medical science strongly disagrees. Bye.' } }
        ]
      },
      b: {
        say: { gu: 'તારી વાત માની! બસ ઈમરજન્સીમાં બધાને તારી જેવી સ્માઈલ મળે તો અડધી દવા થઈ જાય.', en: 'Good call! If patients had half your energy, my job would be easy.' },
        a: [
          { t: { gu: 'તમે લોકો તો અસલી હીરો છો બેન, આરામ કરજો હવે.', en: 'You nurses are the real heroes—go get proper rest.' }, bond: 14, mood: 6, reply: { gu: 'થેન્ક યુ જીગો, દિલ ખુશ કરી દીધું!', en: 'Thank you Jigo, that honestly made my week!' } },
          { t: { gu: 'દવા કડવી ન આપો તો હું દરરોજ હસવા આવીશ!', en: 'Promise no bitter shots and I will visit for moral support!' }, bond: 8, mood: 5, reply: { gu: 'હાહા, કેન્ડી રાખીશ તારા માટે! બાય!', en: 'Haha deal, I will keep lollipops ready! Bye!' } },
          { t: { gu: 'બસ હવે વધારે વખાણ ન કરો, હું મોડો પડું છું.', en: 'Alright save the speech, I am running late.' }, bond: -10, reply: { gu: 'સોરી ભાઈ, તારો ટાઈમ બગાડ્યો.', en: 'Sorry to hold you up then.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા સાચી વાત! બસ ટેક્સી રાહ જુએ છે—મારી ઊંઘ ન ઉડે એવું કંઈક કે ને.', en: 'Too real! Waiting on my cab—give me one tip to stay awake till home.' },
        a: [
          { t: { gu: 'બારી થોડી ખુલ્લી રાખજો, -૩૦ની હવા એલાર્મ વગાડી દેશે!', en: 'Crack the car window—one blast of -30C wakes anybody!' }, bond: 10, mood: 4, reply: { gu: 'ઓહ બહુ સ્માર્ટ! આવજે ભાઈ!', en: 'Smart move! Have a great day!' } },
          { t: { gu: 'ડ્રાઈવરને કહો રેજાઈનાના ખાડાવાળા રસ્તે ચલાવે!', en: 'Ask the cabbie to hit every pothole on Albert Street!' }, bond: 8, mood: 6, reply: { gu: 'હાહા એનાથી તો કમર જાગી જશે! બાય!', en: 'Haha that will wake my spine too! Bye!' } },
          { t: { gu: 'સુઈ જાવ ટેક્સીમાં, ડ્રાઈવર ઉતારી દેશે.', en: 'Just pass out in the cab, driver will kick you out.' }, bond: -10, reply: { gu: 'અરે યાર, એટલી રિસ્ક ન લેવાય.', en: 'Yeah no thanks, bad idea.' } }
        ]
      }
    }
  },
  {
    id: 'uncle',
    role: { gu: 'નવા આવેલા ગુજરાતી કાકા', en: 'Fresh-Off-Flight Uncle' },
    hi: { gu: 'અલ્યા બેટા, આ ગોરાઓના ગામમાં કોઈ દેસી માણસ તો મળ્યો!', en: 'Oh son, finally a familiar face in this snowy town!' },
    liked: { gu: 'આવ મારા દીકરા! વડોદરાની યાદ અપાવી દે છે તું!', en: 'Come here son! Talking to you feels like home!' },
    hated: { gu: 'આજના છોકરાઓને વડીલોની કદર જ નથી રહી.', en: 'Young folks these days have zero patience for elders.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'અલ્યા, અહીં સૂરજ સાંજે ૪ વાગ્યે કેમ આથમી જાય છે? ભૂલી ગયો કે શું?', en: 'Why does the sun set at 4 PM here? Did it forget its shift?' },
        a: [
          { t: { gu: 'કાકા, ઠંડીમાં સૂરજ પણ જલ્દી રજાઈ ઓઢી લે છે!', en: 'Uncle, even the sun ducks under a blanket in winter!' }, bond: 12, mood: 6, next: 'b' },
          { t: { gu: 'આપણે અહીં ઉત્તર બાજુ છીએ ને કાકા, ઉનાળામાં રાતે ૧૦ સુધી રહેશે.', en: 'We are far north, Uncle—in July it stays bright past 10 PM.' }, bond: 10, mood: 4, next: 'c' },
          { t: { gu: 'કાકા ભૂગોળ નથી ભણ્યા કે શું? આ નોર્મલ છે.', en: 'Did you skip geography class, Uncle? That is basic.' }, bond: -15, mood: -5, reply: { gu: 'વડીલો જોડે આમ બોલાય? શરમ કર.', en: 'Is that how you speak to elders? Shame.' } }
        ]
      },
      b: {
        say: { gu: 'બરાબર કીધું બકા! પણ અહીં તાજા શાકભાજી ને મેથી-કોથમીર ક્યાં મળે?', en: 'Ha, true! Now tell me, where do I find fresh fenugreek and cilantro?' },
        a: [
          { t: { gu: 'વિક્ટોરિયા એવન્યુ પર ઇન્ડિયન ગ્રોસરીમાં બધું ફ્રેશ મળે છે કાકા.', en: 'The Indian grocery on Victoria Ave stocks fresh greens, Uncle.' }, bond: 12, mood: 4, next: 'd' },
          { t: { gu: 'બરફ ખોદીને નહીં નીકળે કાકા, હું તમને લિસ્ટ મોકલી આપીશ!', en: 'Not under the snowbanks, Uncle—I will text you the shop spots!' }, bond: 10, mood: 6, reply: { gu: 'શાબાશ બેટા! તારો નંબર લખાવજે.', en: 'Good boy! Bless you, son!' } },
          { t: { gu: 'હવે અહીં પિઝા-બર્ગર ખાતા શીખો, મેથી ભૂલી જાવ.', en: 'Forget methi now, start eating burgers like everyone else.' }, bond: -12, reply: { gu: 'અરે બાપ રે, હું તો મારા ઢેબરાં જ ખાઈશ!', en: 'No chance, I am sticking to my theplas!' } }
        ]
      },
      c: {
        say: { gu: 'વાહ ભણેલો છોકરો! તો મને કે, અહીં સ્વેટર પર કોટ પહેરવો કે કોટ પર સ્વેટર?', en: 'Smart lad! Tell me, do I layer sweater under jacket or over?' },
        a: [
          { t: { gu: 'અંદર થર્મલ, પછી સ્વેટર, અને બહાર વિન્ડ-પ્રૂફ જેકેટ કાકા.', en: 'Thermal base, then sweater, then windproof parka outside, Uncle.' }, bond: 12, mood: 4, reply: { gu: 'બરાબર! મારો દીકરો આવું જ કહેતો હતો. ખુશ રહે!', en: 'Got it! Just like my son said. Stay blessed!' } },
          { t: { gu: 'બંને પહેરી લો, ઉપરથી એક ગમછો બાંધી દો એટલે વડોદરા સ્ટાઈલ!', en: 'Wear both and tie a muffler on top—pure Vadodara swagger!' }, bond: 8, mood: 6, reply: { gu: 'હાહા, આપણો ટોપી-મફલર તો જોરદાર જ છે!', en: 'Haha our muffler style is unbeatable!' } },
          { t: { gu: 'જે હાથમાં આવે એ ચડાવી દો ને, ફેશન શો છે?', en: 'Throw on whatever fits, it is not a fashion show.' }, bond: -10, reply: { gu: 'સારું ભાઈ, પૂછ્યું એ જ ભૂલ થઈ.', en: 'Alright then, sorry I asked.' } }
        ]
      },
      d: {
        say: { gu: 'બહુ સરસ! મારા ઘરેથી માજીએ મગજ અને લાડુ મોકલ્યા છે—ચાખવા છે?', en: 'Wonderful! Grandma packed homemade laddus—would you like one?' },
        a: [
          { t: { gu: 'અરે કાકા, ઘરના લાડુ કોણ ના પાડે! ખુબ ખુબ આભાર!', en: 'Homemade laddus?! Never say no to that—thank you!' }, bond: 14, mood: 10, reply: { gu: 'લે બકા, માજીને યાદ કરજે! જય શ્રી કૃષ્ણ!', en: 'Enjoy, son! Give my best to your family!' } },
          { t: { gu: 'બે આપજો કાકા, એક મારા ભાઈ માટે લઈ જઈશ!', en: 'Make it two Uncle—one for my brother at home!' }, bond: 12, mood: 8, reply: { gu: 'અરે આખો ડબ્બો જાણે તારો જ છે દીકરા!', en: 'Take two gladly, good boy!' } },
          { t: { gu: 'બહુ ઘી હશે એમાં, અહીં કોલેસ્ટ્રોલ વધશે.', en: 'Too much ghee in those, bad for cholesterol.' }, bond: -14, reply: { gu: 'ચોખ્ખા ઘીની કદર નથી તને, જા!', en: 'Zero respect for pure ghee, move along!' } }
        ]
      }
    }
  },
  {
    id: 'trucker',
    role: { gu: 'પંજાબી ટ્રક ડ્રાઈવર', en: 'Punjabi Truck Driver' },
    hi: { gu: 'ઓ સત શ્રી અકાલ શેરા! ગાડી બરાબર ચાલે છે ને?', en: 'Sat Sri Akal, champ! Engine purring smooth today?' },
    liked: { gu: 'ઓ બાલે બાલે જીગો! મારો ગુજરાતી ટાઈગર!', en: 'O balle Jigo! My Gujarat tiger is here!' },
    hated: { gu: 'ઓ ભાઈ, હાઈવે પર આમ ન વર્તતો હો.', en: 'Hey man, keep that attitude off the highway.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'કાલગરીથી હાઈવે-૧ પર ચલાવીને આવ્યો—તારે ત્યાં હાઈવે પર ચા ક્યાં મસ્ત મળે?', en: 'Hauled from Calgary on Highway 1—where is the best roadside chai?' },
        a: [
          { t: { gu: 'હાઈવે ઢાબા પર જાવ ભાઈ, અસલી પટિયાલા અદરકવાળી ચા મળશે!', en: 'Hit the Highway Dhaba paaji, real ginger chai waiting there!' }, bond: 12, mood: 5, next: 'b' },
          { t: { gu: 'મારા બૂટમાં ગરમ થર્મોસ છે—અહીં જ પ્યાલી કાઢું?', en: 'Got a thermos in my trunk—want a tailgate cup right here?' }, bond: 8, mood: 6, next: 'c' },
          { t: { gu: 'મને શું ખબર, ટિમ હોર્ટન્સમાં લાઈન લગાવી દો ને.', en: 'How would I know, just queue at Tims like everyone.' }, bond: -12, mood: -4, reply: { gu: 'અરે યાર, ઢાબાની ચા સામે કોફી કંઈ ન કહેવાય.', en: 'Man, drive-thru coffee cannot touch dhaba chai.' } }
        ]
      },
      b: {
        say: { gu: 'વાહ! મારી ટ્રકના બમ્પર પર શું નવું સ્લોગન લખાવું? કંઈક જોરદાર બોલ!', en: 'Beauty! Need a fresh bumper slogan for my rig—got a winner?' },
        a: [
          { t: { gu: '"હસીને રસ્તો આપો, નહીંતર ચા પર મળીએ!" — કેવું લાગ્યું?', en: '"Smile and pass, or stop for chai!"—how is that?' }, bond: 12, mood: 6, next: 'd' },
          { t: { gu: '"બર્ફીલી સડક, ગરમ દિલ, રેજાઈના એક્સપ્રેસ!"', en: '"Frozen road, warm heart, Regina Express!"' }, bond: 10, mood: 5, reply: { gu: 'ચક દે ફટ્ટે! આ જ પેઈન્ટ કરાવીશ!', en: 'Chak de! Painting that on tomorrow!' } },
          { t: { gu: '"પાછળ જ રહેજો, મારી બ્રેક ખરાબ છે" લખી દો.', en: 'Write "Stay back, my brakes are sketchy" and scare folks.' }, bond: -10, reply: { gu: 'અરે પાગલ, હાઈવે પોલીસ તરત પકડી લેશે!', en: 'Crazy man, highway patrol would impound me!' } }
        ]
      },
      c: {
        say: { gu: 'હાહા દિલદાર માણસ! તારી પાસે ટ્રકના ટાયરની સાંકળ ચેક કરવાનું જ્ઞાન છે?', en: 'Big heart! Hey, ever chained up truck tires in a blizzard?' },
        a: [
          { t: { gu: 'ના પાજી, પણ શીખવા તૈયાર છું—કામ આવશે!', en: 'Not yet paaji, but teach me—always good to know!' }, bond: 10, mood: 4, reply: { gu: 'આવતી વખતે ટૂલબોક્સ બતાવીશ. મસ્ત રહેજે!', en: 'Next stop I will show you the chains. Keep rolling!' } },
          { t: { gu: 'હું તો સાયકલની સાંકળ માંડ ચડાવું છું, ટ્રકની તો દૂરની વાત!', en: 'I barely fix my bicycle chain, forget an eighteen-wheeler!' }, bond: 8, mood: 6, reply: { gu: 'હાહા ઈમાનદારી ગમી! બાય બકા!', en: 'Haha love the honesty! See you around!' } },
          { t: { gu: 'એ તમારું કામ છે, મારે શું શીખીને કરવું?', en: 'That is your job, why would I learn it?' }, bond: -10, reply: { gu: 'વાત તો સાચી, પણ શીખવામાં શું જાય છે.', en: 'Fair enough, never hurts to know though.' } }
        ]
      },
      d: {
        say: { gu: 'દિલ ખુશ કરી દીધું ભાઈ! લે આ મિક્સ્ડ ડ્રાયફ્રુટ્સ અને બદામ—રસ્તામાં ખાજે.', en: 'You nailed it, brother! Grab this roasted almond snack for the road.' },
        a: [
          { t: { gu: 'અરે પાજી, તમે તો મોટા ભાઈ છો! ખૂબ આભાર!', en: 'Paaji you are pure gold! Thanks a ton!' }, bond: 14, mood: 8, reply: { gu: 'રબ રાખા ભાઈ! હોર્ન મારીને હેલ્લો કહેજે!', en: 'Rab rakha bro! Honk when you see my rig!' } },
          { t: { gu: 'બદામથી મારું મગજ આખું રેજાઈના જીતી લેશે!', en: 'With these almonds my brain is conquering all of Regina!' }, bond: 10, mood: 6, reply: { gu: 'હાહા જીતી લે શેરા! સલામ!', en: 'Haha go get it, tiger! Safe drives!' } },
          { t: { gu: 'ના રે, ખુલ્લું પેકેટ હું નથી ખાતો.', en: 'Nah, I do not eat opened snack bags.' }, bond: -12, reply: { gu: 'હેલ્થ ફ્રીક! ઠીક છે, હું જ ખાઈ જઈશ.', en: 'Suit yourself, more almonds for me.' } }
        ]
      }
    }
  },
  {
    id: 'barista',
    role: { gu: 'કોફી બારિસ્ટા', en: 'Coffee Barista' },
    hi: { gu: 'હાય! આજે ડબલ-ડબલ કે કંઈક ફેન્સી ટ્રાય કરવું છે?', en: 'Hey! Feeling a classic Double-Double or something fancy?' },
    liked: { gu: 'હેય જીગો! તારો ઓર્ડર હજી સ્પેશિયલ જ ને?', en: 'Hey Jigo! Usual extra-hot spice mood today?' },
    hated: { gu: 'ઓર્ડર જલ્દી બોલજો, પાછળ લાઈન લાંબી છે.', en: 'Keep the order quick please, line is backing up.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'આજે સિક્રેટ મેનૂમાં કયું નવું ડ્રિંક ઉમેરું? કોઈ ફ્રેશ આઈડિયા આપ!', en: 'Adding one winter drink to our secret board—what should I name it?' },
        a: [
          { t: { gu: '"રેજાઈના મસાલા લટ્ટે"—તજ, એલચી અને આદુનો ટચ!', en: '"Regina Masala Latte"—cinnamon, cardamom, and ginger kick!' }, bond: 12, mood: 5, next: 'b' },
          { t: { gu: '"વડોદરા વ્હાઈટઆઉટ"—દૂધ જેવો સફેદ અને ચટપટો!', en: '"Vadodara Whiteout"—extra foamy like a prairie blizzard!' }, bond: 10, mood: 6, next: 'c' },
          { t: { gu: 'જે આપવું હોય એ આપો, બધી કોફી સરખી જ લાગે છે.', en: 'Whatever, all coffee tastes like burnt beans anyway.' }, bond: -14, mood: -4, reply: { gu: 'ઓચ! મારા એસ્પ્રેસો મશીનનું અપમાન ન કર.', en: 'Ouch! Do not insult my espresso machine like that.' } }
        ]
      },
      b: {
        say: { gu: 'ઓહ એ તો સાચે હિટ થશે! બાય ધ વે, લોગ કપ પર નામ ખોટું લખે ત્યારે તને ગમે?', en: 'Ooh that will actually sell out! Do you care if I misspell names?' },
        a: [
          { t: { gu: 'બિલકુલ નહીં, "જીગો"નું "જીગ્સ" થાય તોય સ્માઈલ આવે!', en: 'Not at all—turning Jigo into Jiggs makes my morning!' }, bond: 12, mood: 5, reply: { gu: 'હાહા ડીલ! હવેથી તું અમારો VIP છે!', en: 'Haha deal! VIP status unlocked!' } },
          { t: { gu: 'બસ "મહારાજા જીગો" લખી દેજે, કોઈ ભૂલ નહીં પડે!', en: 'Just write "King Jigo" and spelling stays 100% safe!' }, bond: 8, mood: 6, reply: { gu: 'ઓકે મહારાજા, નેક્સ્ટ કપ પર પાક્કું!', en: 'Got it, Your Majesty—on your next cup!' } },
          { t: { gu: 'નામ સરખું ન લખી શકો તો નોકરી કેમ કરો છો?', en: 'If you cannot spell a four-letter name, why work here?' }, bond: -12, reply: { gu: 'સોરી સર, રોબોટ નથી હજી હું.', en: 'Sorry sir, still human here.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા મસ્ત નામ છે! આજે ફ્રી સેમ્પલ સ્કોન વધ્યા છે—કયો ફ્લેવર ચાખવો છે?', en: 'Haha great name! Got leftover sample scones—which flavour?' },
        a: [
          { t: { gu: 'બ્લુબેરી વાળો આપો ને, એલચી સાથે મસ્ત જામશે!', en: 'Blueberry please, pairs awesome with spiced tea!' }, bond: 10, mood: 6, reply: { gu: 'આ લો, ગરમ કરીને આપ્યો છે! એન્જોય!', en: 'Warmed it up for you! Enjoy!' } },
          { t: { gu: 'જે કોઈ ખાતું ન હોય એ આપો, મારે બિચારાની દયા આવે છે!', en: 'Give me the lonely ugly one nobody picked—I adopt misfits!' }, bond: 12, mood: 8, reply: { gu: 'આહાહા તું બેસ્ટ કસ્ટમર છે! લે બે લઈ જા!', en: 'Haha best customer ever! Take two!' } },
          { t: { gu: 'વાસી સ્કોન કોઈ ખાય? ફ્રેશ હોય તો જ આપો.', en: 'Leftovers? No thanks, only fresh bakery for me.' }, bond: -10, reply: { gu: 'ઠીક છે, બીજા ખુશીથી લઈ જશે.', en: 'Alright, plenty of folks want them.' } }
        ]
      }
    }
  },
  {
    id: 'shoveler',
    role: { gu: 'બરફ સાફ કરતો ટીનેજર', en: 'Snow-Shovel Teen' },
    hi: { gu: 'યો બ્રો! ડ્રાઈવવે સાફ કરાવવો હોય તો ફક્ત વીસ બક્સ!', en: 'Yo bro! Driveway cleared in ten minutes for twenty bucks!' },
    liked: { gu: 'યો જીગો! મારો ફેવરિટ ક્લાયન્ટ આવી ગયો!', en: 'Yo Jigo! My favourite winter VIP is here!' },
    hated: { gu: 'શું છે? મારી પાવડાની લાઈન ન બગાડતો.', en: 'What? Do not mess up my clean snow edge.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'આ બરફ સાફ કરીને નવા ગેમિંગ કન્સોલના પૈસા ભેગા કરું છું—તેં કદી શવલિંગ કર્યું?', en: 'Shoveling my way to a new console—ever cleared a drift yourself?' },
        a: [
          { t: { gu: 'હા બકા, પહેલા દિવસે જ કમર પકડાઈ ગયેલી પણ મજા આવી!', en: 'Yep buddy, threw out my back day one, still proud!' }, bond: 10, mood: 4, next: 'b' },
          { t: { gu: 'ના, હું તો ગરમ ચા લઈને બારીમાંથી જોતો હોઉં છું!', en: 'Nah, I supervise from the window holding hot chai!' }, bond: 6, mood: 5, next: 'c' },
          { t: { gu: 'પાવડાથી કોણ કરે? બધા પાસે સ્નો-બ્લોઅર હોય છે હવે.', en: 'Who uses a shovel anymore? Get a snowblower, kid.' }, bond: -12, mood: -3, reply: { gu: 'એલા પૈસા કમાવા મહેનત કરું છું, જ્ઞાન ન આપ!', en: 'I am hustling here, keep the lecture!' } }
        ]
      },
      b: {
        say: { gu: 'કમર સાચવજે! મારી પાસે બે પાવડા છે—૧૦ મિનિટમાં બાજુની શેરી પતાવવી છે?', en: 'Watch that back! Got a spare shovel—help me clear this walk?' },
        a: [
          { t: { gu: 'લાવ પાવડો, બે જણા મળીને ૫ મિનિટમાં ચમકાવી દઈએ!', en: 'Pass it here, two of us will knock it out in five!' }, bond: 14, cash: 10, mood: 6, reply: { gu: 'યો લે તારા હિસ્સાના ૧૦ બક્સ! તું લેજન્ડ છે!', en: 'Yo here is your $10 split! Total legend!' } },
          { t: { gu: 'આજે તો હાથ થીજી ગયા છે ભાઈ, કાલે ડબલ સ્પીડથી આવીશ!', en: 'Fingers are ice today bro, double speed tomorrow!' }, bond: 6, mood: 2, reply: { gu: 'ચાલશે બ્રો, હેન્ડ-વોર્મર લેતો આવજે!', en: 'All good bro, grab hand-warmers next time!' } },
          { t: { gu: 'મફતમાં હું કોઈની મજૂરી નથી કરતો.', en: 'Not doing manual labour for free, kid.' }, bond: -10, reply: { gu: 'મેં શેર કરવાનું કીધું હતું, છોડ હવે.', en: 'I was gonna split the pay, never mind.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા, કાશ મારેય એવી જોબ હોત! તારું સિક્રેટ ટિપ શું છે ઠંડી રોકવા?', en: 'Haha wish I had that gig! What is your top cold-weather hack?' },
        a: [
          { t: { gu: 'ડબલ મોજાં અને ગરદન પર મફલર—પછી પવનનું કંઈ ન ચાલે.', en: 'Double wool socks and a tight scarf—wind stands zero chance.' }, bond: 10, mood: 4, reply: { gu: 'નોટ કરી લીધું બ્રો! થેન્ક્સ!', en: 'Noted bro! Catch you next snowfall!' } },
          { t: { gu: 'ગરમ મરચાવાળા ભજીયા ખાઈ લે, અંદરથી હીટર ચાલુ!', en: 'Eat spicy pakoras—internal furnace stays at 100%!' }, bond: 8, mood: 6, reply: { gu: 'ઓહ એ તો ટ્રાય કરવું પડશે! બાય બ્રો!', en: 'Okay I gotta try those! Later bro!' } },
          { t: { gu: 'ઘરમાં જ બેસી રહેવાનું, બહાર નીકળવાની જરૂર જ નથી.', en: 'Just stay indoors and stop complaining.' }, bond: -10, reply: { gu: 'તો કમાશે કોણ? ચાલ બાય.', en: 'Easy to say, bills do not pay themselves.' } }
        ]
      }
    }
  },
  {
    id: 'caregiver',
    role: { gu: 'ફિલિપિનો કેરગીવર', en: 'Filipino Caregiver' },
    hi: { gu: 'કુમુસ્તા જીગો! આજે તારો ચહેરો ફ્રેશ લાગે છે!', en: 'Kumusta Jigo! Looking bright and warm today!' },
    liked: { gu: 'અરે મારો નાનો ભાઈ! કેમ ચાલે છે?', en: 'Hey little brother! How is life treating you?' },
    hated: { gu: 'આજે બહુ વાતો કરવાનો મૂડ નથી જીગો.', en: 'Not really up for chatter today, Jigo.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'અમારે ત્યાં શનિવારે કરાઓકે નાઈટ છે—તું કયું ગીત ગાઈશ?', en: 'We are hosting karaoke Saturday—what song are you picking?' },
        a: [
          { t: { gu: 'કોઈ જૂનું ગુજરાતી ગરબા કે બોલિવૂડ ટ્રેક—આખું ઘર નાચશે!', en: 'An upbeat Gujarati garba track—the whole living room will dance!' }, bond: 12, mood: 6, next: 'b' },
          { t: { gu: 'મારો અવાજ સાંભળીને પાડોશીની બિલાડીઓ ભાગી જશે!', en: 'Once I grab the mic, even the snowplows will speed away!' }, bond: 8, mood: 6, next: 'c' },
          { t: { gu: 'કરાઓકે બહુ ઘોંઘાટિયું લાગે છે, હું નથી આવવાનો.', en: 'Karaoke is noisy and cheesy, count me out.' }, bond: -12, mood: -4, reply: { gu: 'અરે એમાં મજા તો હોય છે, વાંધો નહીં.', en: 'Aww that is half the fun, suit yourself.' } }
        ]
      },
      b: {
        say: { gu: 'વાહ! અને અમારા પેન્સિટ નૂડલ્સ સામે તું કઈ ડીશ લાવીશ?', en: 'Yes! And against our pancit noodles, what dish are you bringing?' },
        a: [
          { t: { gu: 'ગરમાગરમ વડોદરાના ખમણ અને ચટણી—એકદમ પોચા!', en: 'Steaming Vadodara khaman with tangy chutney—fluffy perfection!' }, bond: 12, mood: 5, next: 'd' },
          { t: { gu: 'હું ખાલી મોટી પ્લેટ અને સારી ભૂખ લઈને આવીશ!', en: 'I am bringing a giant plate and world-class appetite!' }, bond: 8, mood: 6, reply: { gu: 'હાહા અમને ખવડાવવું ગમે જ છે! આવજે!', en: 'Haha we always overcook anyway! See you Saturday!' } },
          { t: { gu: 'બહારથી ચિપ્સનું પેકેટ લઈ આવીશ, રાંધવાનો ટાઈમ નથી.', en: 'A bag of plain chips, too busy to cook.' }, bond: -8, reply: { gu: 'સારું ભાઈ, કંઈક તો લાવીશ ને!', en: 'Alright, snacks still count I guess.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા, ચિંતા ન કર—તાળીઓ પાડીશું! તું ઘરે ફેમિલીને કેટલી વાર ફોન કરે?', en: 'Haha no stress—we clap for everyone! How often do you call home?' },
        a: [
          { t: { gu: 'રોજ સાંજે મમ્મી સાથે વિડીયો કોલ પાક્કો, બહુ હિંમત મળે.', en: 'Video-call Mum every evening—keeps my spirits sky high.' }, bond: 12, mood: 5, reply: { gu: 'બહુ સરસ! મારા તરફથી આન્ટીને નમસ્તે કહેજે!', en: 'So sweet! Say hi to your mom for me!' } },
          { t: { gu: 'દર રવિવારે—જ્યારે મમ્મી પૂછે "પૈસા બચાવ્યા કે નહીં?"', en: 'Every Sunday—right when Mum asks if I saved money!' }, bond: 8, mood: 5, reply: { gu: 'હાહા મમ્મીઓ બધે સરખી જ હોય છે!', en: 'Haha moms are identical in every timezone!' } },
          { t: { gu: 'બહુ ફોન નથી કરતો, બિલ વધી જાય.', en: 'Rarely call, wastes too much time and data.' }, bond: -10, reply: { gu: 'અરે વાઇફાઇ તો ફ્રી છે ને, ક્યારેક કરજે.', en: 'Wifi is free though, give them a ring.' } }
        ]
      },
      d: {
        say: { gu: 'ખમણ! સિક્રેટ રેસિપી શીખવીશ કે ખાલી બનાવીને ખવડાવીશ?', en: 'Khaman! Will you share the secret recipe or keep us guessing?' },
        a: [
          { t: { gu: 'આખો વઘાર સાથે શીખવીશ—પછી અહીં ફિલિપિનો-ગુજરાતી ફ્યુઝન!', en: 'Full tempering tutorial—time for Filipino-Gujarati fusion!' }, bond: 14, mood: 6, reply: { gu: 'સલામત પો! શનિવાર રાહ જોવાય છે!', en: 'Salamat po! Cannot wait for Saturday!' } },
          { t: { gu: 'સિક્રેટ ફ્રીમાં ન અપાય, એક કરાઓકે ગીત ગાવું પડશે!', en: 'Recipe costs one duet performance from you!' }, bond: 10, mood: 6, reply: { gu: 'ડન ડીલ જીગો! માઈક રેડી રાખ!', en: 'Done deal Jigo! Warm up those vocals!' } },
          { t: { gu: 'રેસિપીથી શું થશે, તમારાથી સરખા નહીં બને.', en: 'No point sharing, you probably could not pull it off.' }, bond: -14, reply: { gu: 'ઓહ, સારું તો રહેવા દે ભાઈ.', en: 'Oh, okay then. Keep your secret.' } }
        ]
      }
    }
  },
  {
    id: 'artist',
    role: { gu: 'ક્રી ચિત્રકાર', en: 'Cree Print Artist' },
    hi: { gu: 'તાન્સી! સસ્કેચવનનો સૂરજ જોયો કે નહીં આજે?', en: 'Tansi! Catching that winter light over the snow today?' },
    liked: { gu: 'ફરી મળી ગયા મિત્ર! આર્ટમાં રસ જાગ્યો લાગે છે.', en: 'Good to see you again, friend! Drawn to the art?' },
    hated: { gu: 'મારા સ્ટોલથી થોડા દૂર ઊભા રહો તો સારું.', en: 'Please give my prints a little space today.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'આ બધી પ્રિન્ટ મેં સ્થાનિક પ્રકૃતિ અને વાર્તાઓ પરથી બનાવી—કેવી લાગી?', en: 'I painted these prints from prairie skies and elder stories—what do you see?' },
        a: [
          { t: { gu: 'બહુ શાંત અને જીવંત રંગો છે, જાણે આકાશ બોલતું હોય!', en: 'The colours feel so alive—like the sky is telling a story!' }, bond: 12, mood: 5, next: 'b' },
          { t: { gu: 'આ શિયાળ તો મારા રૂમમેટ જેવો જ ઠંડીમાં લપાઈને બેઠો છે!', en: 'That winter fox looks just like my brother hiding under blankets!' }, bond: 8, mood: 5, next: 'c' },
          { t: { gu: 'ખાલી લીટા દોર્યા છે, આના શું આટલા પૈસા આપવાના?', en: 'Looks like basic lines to me, why is it priced so high?' }, bond: -16, mood: -5, reply: { gu: 'કળાની કિંમત આંખથી નહીં, દિલથી થાય ભાઈ. આવજે.', en: 'Art takes heart to see, not just eyes. Goodbye.' } }
        ]
      },
      b: {
        say: { gu: 'ખૂબ સરસ સમજણ છે! તારા વડોદરામાં પણ સ્થાનિક ચિત્રકળા હોય છે ને?', en: 'You have a sharp eye! Does Vadodara have strong local folk art too?' },
        a: [
          { t: { gu: 'હા! અમારે ત્યાં મહેંદી, રંગોળી અને પિથોરા ચિત્રોની પરંપરા છે.', en: 'Yes! We have rangoli floor art, henna, and Pithora wall murals.' }, bond: 14, mood: 6, next: 'd' },
          { t: { gu: 'અમારે તો દુકાનોના બોર્ડ પર પણ રંગબેરંગી કળા દેખાય છે!', en: 'Even street signs and trucks back home are painted like galleries!' }, bond: 8, mood: 5, reply: { gu: 'વાહ, રંગોથી દુનિયા જોડાય છે! ખુશ રહે મિત્ર.', en: 'Love that—colour connects everywhere! Take care, friend.' } },
          { t: { gu: 'મને ચિત્રોની ખબર નથી, ખાલી ફોટા પાડું છું.', en: 'No clue about local art, I just take selfies.' }, bond: -8, reply: { gu: 'ક્યારેક મ્યુઝિયમ જઈ આવજે, મજા આવશે.', en: 'Worth exploring sometime, take care.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા, શિયાળ ખરેખર સમજદાર છે! સ્ટુડિયો માટે નાની પ્રિન્ટ લેવી છે?', en: 'Haha, winter foxes know how to stay cozy! Want a small postcard print?' },
        a: [
          { t: { gu: 'ચોક્કસ, મારી દિવાલ પર રાખીશ—૫ ડોલરમાં આપી દો.', en: 'Yes please, going right on my wall—here is $5!' }, bond: 12, cash: -5, mood: 8, reply: { gu: 'થેન્ક યુ મિત્ર! આ તારી જગ્યાને ગરમાવો આપશે.', en: 'Thank you friend! May it warm your room!' } },
          { t: { gu: 'પગાર આવે પછી પહેલો ગ્રાહક હું જ હોઈશ, પ્રોમિસ!', en: 'Right after payday I am your first customer, promise!' }, bond: 8, mood: 4, reply: { gu: 'કોઈ ઉતાવળ નથી ભાઈ, વાતો પણ કીમતી છે!', en: 'No rush at all, good conversation counts too!' } },
          { t: { gu: 'મફતમાં આપો તો લઉં, નહીંતર રહેવા દો.', en: 'Only if it is free, otherwise pass.' }, bond: -12, reply: { gu: 'કલાકારોનેય ચા-નાસ્તો જોઈએ ભાઈ. બાય.', en: 'Artists gotta eat too, buddy. Bye.' } }
        ]
      },
      d: {
        say: { gu: 'પિથોરા કળા વિશે સાંભળ્યું છે! કોઈ દિવસ સ્કેચબુકમાં શેર કરીશ?', en: 'I have heard of Pithora murals! Wanna swap sketches sometime?' },
        a: [
          { t: { gu: 'દિલથી તૈયાર છું! રંગોની આપ-લેમાં મજા આવશે.', en: 'I would love that! Swapping patterns would be amazing.' }, bond: 14, mood: 8, reply: { gu: 'એકદમ સાચું! બાય મિત્ર, સરસ દિવસ જાય.', en: 'Truly looking forward to it! Ekosani, my friend.' } },
          { t: { gu: 'મારા દોરેલા મોર તો કૂતરા જેવા દેખાય છે, પણ ટ્રાય કરીશ!', en: 'My peacocks look like confused pigeons, yet I will try!' }, bond: 10, mood: 6, reply: { gu: 'હાહા દિલથી દોરેલું બધું સુંદર હોય! મળીએ!', en: 'Haha anything drawn with joy is good! Later!' } },
          { t: { gu: 'મારી પાસે સ્કેચબુક માટે ફાલતુ સમય નથી.', en: 'Too busy for sketching hobbies, sorry.' }, bond: -10, reply: { gu: 'સમજી ગયો, તારું કામ પતાવ ભાઈ.', en: 'Fair enough, good luck with your hustle.' } }
        ]
      }
    }
  },
  {
    id: 'baker',
    role: { gu: 'યુક્રેનિયન બેકર', en: 'Ukrainian Baker' },
    hi: { gu: 'પ્રિવિટ! ગરમ પાયરોગી કે હની કેકની સુગંધ ખેંચી લાવી?', en: 'Pryvit! Did the fresh honey cake smell pull you in?' },
    liked: { gu: 'ઓહ જીગો! મારી બેકરીનો સનશાઈન આવી ગયો!', en: 'Oh Jigo! My favourite sunshine customer is here!' },
    hated: { gu: 'બ્રેડને અડ્યા વગર બહારથી જ બોલજે પ્લીઝ.', en: 'Please do not poke the loaves today.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'આજે બે ફ્લેવર બનાવ્યા—મેડોવિક હની કેક કે પોપી-સીડ રોલ, કયો બેસ્ટ?', en: 'Baked two batches today—Medovik honey cake or poppy roll?' },
        a: [
          { t: { gu: 'હની કેક બેન! ચા સાથે તો એનાથી બેસ્ટ કોઈ સાથી નથી.', en: 'Honey cake for sure! Nothing pairs with chai better.' }, bond: 12, mood: 5, next: 'b' },
          { t: { gu: 'બંનેનું મિક્સ સેન્ડવિચ બનાવી દો, હું ટેસ્ટ-જજ બની જાઉં!', en: 'Stack both together and appoint me official quality judge!' }, bond: 8, mood: 6, next: 'c' },
          { t: { gu: 'તમારી કેક બહુ ગળી હોય છે, સાદી બ્રેડ જ સારી.', en: 'Your cakes are way too sweet, plain bread is better.' }, bond: -12, mood: -4, reply: { gu: 'મારા દાદીની રેસિપી છે! એને મીઠી જ કહેવાય!', en: 'That is my grandmothers recipe! Watch it!' } }
        ]
      },
      b: {
        say: { gu: 'સાચો પારખું છે તું! વડોદરામાં તહેવાર પર શું મીઠાઈ બને છે?', en: 'True connoisseur! What sweets do you bake or make back in Vadodara?' },
        a: [
          { t: { gu: 'મોહનથાળ અને ગરમાગરમ જલેબી બેન—સુગંધથી જ ભૂખ લાગી જાય!', en: 'Mohanthal and crisp jalebi—the smell alone fills the street!' }, bond: 12, mood: 6, next: 'd' },
          { t: { gu: 'ઘી-ગોળના ચૂરમાના લાડુ, ખાઈને બે કલાક ઊંઘ આવી જાય!', en: 'Churma laddus dripping in ghee—instant two-hour food coma!' }, bond: 10, mood: 6, reply: { gu: 'ઓહ મારે પણ એ ચાખવા છે! થેન્ક્સ જીગો!', en: 'Ooh I need to try those! Bye Jigo!' } },
          { t: { gu: 'હવે તો બધા દુકાનમાંથી જ લાવે છે, ઘરે કોણ બનાવે?', en: 'Everyone just buys boxes now, nobody cooks at home.' }, bond: -8, reply: { gu: 'ઘરે બનાવેલી મીઠાઈની વાત જ અલગ છે ભાઈ.', en: 'Homemade always tastes warmer though.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા, જજ સાહેબ! એક સ્લાઈસ ફ્રી ટેસ્ટિંગ કરાવું—બીજાને ભલામણ કરીશ?', en: 'Haha Judge Jigo! Take a warm test slice—will you spread the word?' },
        a: [
          { t: { gu: 'મારા બધા રૂમમેટ્સને હમણાં જ મેસેજ કરી દઉં છું!', en: 'Texting all my roommates right now—line starts at noon!' }, bond: 14, mood: 8, reply: { gu: 'દ્યાકુયુ જીગો! તું સાચે જ લાખોમાં એક છે!', en: 'Dyakuyu Jigo! You are one in a million!' } },
          { t: { gu: 'જો બીજી સ્લાઈસ આપો તો રસ્તા વચ્ચે બૂમો પાડીને પ્રચાર કરું!', en: 'Add a second slice and I will shout ads on the corner!' }, bond: 8, mood: 6, reply: { gu: 'હાહા રહેવા દે, ગળું બેસી જશે! લે બીજી!', en: 'Haha save your throat, take another slice anyway!' } },
          { t: { gu: 'ટેસ્ટ કરીશ, પણ વખાણની કોઈ ગેરંટી નહીં.', en: 'I will eat it, zero promises on recommendations.' }, bond: -10, reply: { gu: 'ઠીક છે, પ્રામાણિક જજ નીકળ્યો તું તો.', en: 'Tough critic today, alright then.' } }
        ]
      },
      d: {
        say: { gu: 'મારી બેકરીમાં દિવાળી પર જલેબી ટ્રાય કરીએ તો લોકો આવશે?', en: 'If I put fresh jalebi in the bakery window for Diwali, will folks buy?' },
        a: [
          { t: { gu: 'અડધું રેજાઈના લાઈન લગાવશે બેન, હું પહેલો ઊભો રહીશ!', en: 'Half of Regina will line up outside—I will be first!' }, bond: 14, mood: 6, reply: { gu: 'ડન! દિવાળી પર સ્પેશિયલ પ્લાન કરીશું!', en: 'Done! Counting on you as head taste-tester!' } },
          { t: { gu: 'જોડે ગાંઠિયા રાખજો એટલે ગુજરાતીઓ તૂટી પડશે!', en: 'Pair it with fafda and every Gujarati in town will rush!' }, bond: 10, mood: 6, reply: { gu: 'નામ લખી લીધું—ફાફડા-જલેબી! બાય!', en: 'Writing that down—fafda and jalebi! Bye!' } },
          { t: { gu: 'તમારાથી કડક જલેબી નહીં વળે, રહેવા દો.', en: 'Probably too hard to pipe crisp jalebi, skip it.' }, bond: -12, reply: { gu: 'મારી બેકરીની સ્કીલ પર શક ન કર બકા!', en: 'Never doubt a baker with ten years experience!' } }
        ]
      }
    }
  },
  {
    id: 'realtor',
    role: { gu: 'રિયલ એસ્ટેટ એજન્ટ', en: 'Real-Estate Agent' },
    hi: { gu: 'હેલ્લો સર! આ બ્લોક પર પ્રોપર્ટીના ભાવ સાંભળ્યા?', en: 'Hello there! Seen the latest listings on this block?' },
    liked: { gu: 'આવો આવો જીગો ભાઈ! આપણા ટાઉનના નેક્સ્ટ બિઝનેસ ટાયકૂન!', en: 'Ah Jigo! Regina’s sharpest young investor!' },
    hated: { gu: 'વિન્ડો-શોપિંગ કરનારા માટે ટાઈમ નથી મારી પાસે.', en: 'No time for window-shoppers right now.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'મારી પાસે એક બેઝમેન્ટ સ્ટુડિયો છે—બજેટ કેટલું રાખ્યું છે ભાઈ?', en: 'Got a cozy basement suite open—what monthly budget are you eyeing?' },
        a: [
          { t: { gu: 'હું અને ભાઈ હજી બચત કરીએ છીએ, સારો સ્ટુડિયો સસ્તામાં હોય તો કેજો.', en: 'Me and my brother are saving up—ping me if a fair deal pops up.' }, bond: 10, mood: 3, next: 'b' },
          { t: { gu: 'બજેટ તો ૫૦૦ ડોલર છે, પણ સ્વિમિંગ પૂલ ગરમ જોઈએ હો!', en: 'Budget is $500, must include a heated indoor pool!' }, bond: 8, mood: 6, next: 'c' },
          { t: { gu: 'તમારા જેવા બ્રોકરોએ જ ભાડા આસમાને ચડાવ્યા છે!', en: 'Agents like you are why rent costs a kidney!' }, bond: -15, mood: -5, reply: { gu: 'માર્કેટની સમજ વગર આક્ષેપ ન કરો, બાય.', en: 'Learn basic market supply before yelling, bye.' } }
        ]
      },
      b: {
        say: { gu: 'સમજદાર ઇન્વેસ્ટર! ઘર લેતી વખતે સૌથી પહેલું શું ચેક કરો?', en: 'Smart savers! What is the first thing you check in a winter house?' },
        a: [
          { t: { gu: 'હીટિંગ ફર્નેસ અને બારીઓ—નહીંતર ઠંડીમાં બિલ મારી નાખે!', en: 'The furnace age and window seals—drafts ruin your heating bill!' }, bond: 12, mood: 4, reply: { gu: 'વાહ, પ્રોફેશનલ જેવું બોલ્યા! લ્યો મારું કાર્ડ!', en: 'Spoken like a true pro! Keep my card handy!' } },
          { t: { gu: 'ફ્રિજ કેટલું મોટું છે—થેપલા-અથાણા સમાવા જોઈએ ને!', en: 'Fridge space—gotta fit at least six jars of mango pickle!' }, bond: 8, mood: 6, reply: { gu: 'હાહા ડબલ-ડોર ફ્રિજ શોધી આપીશ! મળીએ!', en: 'Haha double-door fridge noted! Catch you later!' } },
          { t: { gu: 'કંઈ નહીં, સસ્તું મળે એટલે ઘૂસી જવાનું.', en: 'Nothing really, whichever dump is cheapest works.' }, bond: -8, reply: { gu: 'સસ્તામાં પછી પસ્તાવું પડે, ધ્યાન રાખજે.', en: 'Cheap leaks end up pricey, watch out.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા ૫૦૦માં તો સ્નોનું ઇગ્લૂ મળશે! સારો સોદો મળે તો જલ્દી જણાવીશ, ઓકે?', en: 'Haha $500 buys an ice igloo! Seriously though, want alerts on deals?' },
        a: [
          { t: { gu: 'હા પ્લીઝ, કેથેડ્રલ એરિયામાં કંઈ સારું હોય તો મોકલજો.', en: 'Yes please, send anything affordable near Cathedral!' }, bond: 10, mood: 4, reply: { gu: 'પાક્કું, વોટ્સએપ કરી દઈશ! ગુડ લક!', en: 'You got it, texting you first! Good luck!' } },
          { t: { gu: 'જો ઇગ્લૂમાં ફ્રી વાઇફાઇ હોય તો હું તૈયાર છું!', en: 'If the igloo gets fast wifi, draw up the lease!' }, bond: 8, mood: 6, reply: { gu: 'હાહા, વાઇફાઇ રાઉટર થીજી ન જાય તો પાક્કું!', en: 'Haha only if the router survives frostbite! Bye!' } },
          { t: { gu: 'તમારી બોગસ ડીલ તમારી પાસે જ રાખો.', en: 'Keep your spam alerts to yourself.' }, bond: -12, reply: { gu: 'સારું, તારી મરજી. ગુડ ડે.', en: 'Suit yourself then. Good day.' } }
        ]
      }
    }
  },
  {
    id: 'jogger',
    role: { gu: '-૩૫ માં જોગિંગ કરનાર', en: '−35°C Jogger' },
    hi: { gu: 'હાંફ... હાંફ... મોર્નિંગ! આજે કેવી મસ્ત કસરત થઈ!', en: 'Huff... puff... morning! Gorgeous weather for a sprint!' },
    liked: { gu: 'અરે જીગો! મારી સાથે બે કિલોમીટર દોડવા આવીશ?', en: 'Hey Jigo! Ready to join me for two kilometres?' },
    hated: { gu: 'રસ્તો ખાલી રાખો ભાઈ, મારી પેસ તૂટી જશે.', en: 'Clear the sidewalk man, breaking my pace.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: '-૩૫માં દોડવાથી ફાયદો શું થાય એ ખબર છે તને?', en: 'Guess why running in -35C actually feels incredible?' },
        a: [
          { t: { gu: 'બર્ફીલી હવાથી મગજ એકદમ ફ્રેશ અને એલર્ટ થઈ જાય છે ને?', en: 'That icy air wakes up every nerve in your brain, right?' }, bond: 10, mood: 4, next: 'b' },
          { t: { gu: 'પાછળ રીંછ કે પોલીસ દોડતી હોય એવી સ્પીડ આવી જાય છે!', en: 'You run faster just trying not to freeze into a statue!' }, bond: 8, mood: 6, next: 'c' },
          { t: { gu: 'કંઈ ફાયદો નહીં, ખાલી પાગલપન કહેવાય આને.', en: 'Zero benefits, honestly sounds completely crazy to me.' }, bond: -12, mood: -4, reply: { gu: 'જે દોડે એ જ જાણે બકા. ટાટા!', en: 'Only runners get it, pal. Later!' } }
        ]
      },
      b: {
        say: { gu: 'એક્ઝેક્ટલી! વસ્કાના લેક ફરતેનો રાઉન્ડ પૂરો કર્યો—તું કેવી રીતે ફિટ રહે છે?', en: 'Spot on! Just looped Wascana Lake—how do you stay fit in winter?' },
        a: [
          { t: { gu: 'સવારે ઘરમાં જ સૂર્યનમસ્કાર અને સાંજે રૂમમેટ સાથે જીમ.', en: 'Morning stretches at home and hitting the gym with my roomie.' }, bond: 12, mood: 5, reply: { gu: 'મસ્ત રૂટિન છે! ચાલતા રહેજે!', en: 'Solid routine! Keep crushing it!' } },
          { t: { gu: 'બસ પકડવા રોજ ૪૦૦ મીટરની ઓલિમ્પિક સ્પ્રિન્ટ મારું છું!', en: 'Full 400-metre Olympic sprint every morning to catch my bus!' }, bond: 10, mood: 6, reply: { gu: 'હાહા એ સૌથી બેસ્ટ કાર્ડિયો છે! બાય!', en: 'Haha best cardio in Regina! Keep running!' } },
          { t: { gu: 'ફિટનેસનું શું છે, આરામ જિંદગી છે.', en: 'Who needs fitness, resting indoors is great.' }, bond: -8, reply: { gu: 'ઠીક છે, બ્લેન્કેટ એન્જોય કર ત્યારે!', en: 'Alright, enjoy the couch then!' } }
        ]
      },
      c: {
        say: { gu: 'હાહા હાલત એવી જ છે—મારી આંખના પાંપણ પર બરફ જામી ગયો! કેવો દેખાઉં છું?', en: 'Haha literally—my eyelashes froze white! How ridiculous do I look?' },
        a: [
          { t: { gu: 'ફિલ્મી વિન્ટર એક્સપ્લોરર જેવા લાગો છો ભાઈ, જબરદસ્ત!', en: 'Like an Arctic explorer in a movie—total badass!' }, bond: 12, mood: 6, reply: { gu: 'ઓહ થેન્ક્સ! હવે ગરમ શાવર લેવા દોડું!', en: 'Ha love it! Sprinting home for a hot shower!' } },
          { t: { gu: 'સાન્તાક્લોઝના નાના ભાઈ જેવા લાગો છો!', en: 'Like Santa Claus forgot his sleigh and jogged instead!' }, bond: 8, mood: 6, reply: { gu: 'હાહા હો-હો-હો! ખુશ રહે બકા!', en: 'Haha ho-ho-ho! Stay warm buddy!' } },
          { t: { gu: 'જોકર જેવા લાગો છો, અંદર જતા રહો.', en: 'Like a frostbitten clown, go inside already.' }, bond: -12, reply: { gu: 'વાહ, આભાર તારી કોમેન્ટનો. બાય.', en: 'Wow, thanks for the kindness. Bye.' } }
        ]
      }
    }
  },
  {
    id: 'tourist',
    role: { gu: 'ભૂલો પડેલો પ્રવાસી', en: 'Lost Tourist' },
    hi: { gu: 'એક્સક્યુઝ મી! ફોન ઠંડીથી બંધ થઈ ગયો, મદદ કરશો?', en: 'Excuse me! The cold killed my phone battery, help!' },
    liked: { gu: 'અરે મારો રેજાઈના ગાઈડ પાછો મળી ગયો!', en: 'Oh hey, my favourite Regina tour guide!' },
    hated: { gu: 'તમારી પાસેથી રસ્તો નથી પૂછવો, રહેવા દો.', en: 'Never mind asking you for directions.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'મારે લેજિસ્લેચર બિલ્ડિંગ જોવું છે—કઈ બાજુ જવું અને ત્યાં શું ખાસ છે?', en: 'Trying to find the Legislature building—which way, and is it cool?' },
        a: [
          { t: { gu: 'સીધા દક્ષિણ તરફ વસ્કાના પાર્કમાં જાવ—ગુંબજ અને તળાવ અદ્ભુત છે!', en: 'Head straight south to Wascana Park—the dome and lake are stunning!' }, bond: 12, mood: 4, next: 'b' },
          { t: { gu: 'બસ જ્યાંથી ઠંડો પવન મોઢા પર વાગે ત્યાં ચાલો, સામે જ આવશે!', en: 'Walk straight into the sharpest wind—the dome sits right behind it!' }, bond: 8, mood: 6, next: 'c' },
          { t: { gu: 'ત્યાં ખાલી પથ્થરની ઈમારત છે, ગુગલ મેપ ચાર્જ કરીને જાતે શોધો.', en: 'Just an old stone building, charge your phone and figure it out.' }, bond: -14, mood: -4, reply: { gu: 'ઓકે, કેટલા ફ્રેન્ડલી લોકો છે અહીં... બાય.', en: 'Okay, super friendly local vibe here... bye.' } }
        ]
      },
      b: {
        say: { gu: 'થેન્ક યુ! અને ફોટો પાડ્યા પછી ગરમ થવા ક્યાં જવું બેસ્ટ રહેશે?', en: 'Thank you! And where should I warm up with good food after photos?' },
        a: [
          { t: { gu: 'વિકટોરિયા પાર્ક પાસે અમારો ચાનો સ્ટોલ છે—ગરમાગરમ સમોસા ચાખજો!', en: 'Hit the chai stall by Victoria Park—hot samosas will thaw you!' }, bond: 12, mood: 5, next: 'd' },
          { t: { gu: 'જે પેલું રેસ્ટોરન્ટ બતાવશે ત્યાં ઘૂસી જાવ, રેજાઈનામાં બધે હીટર ફુલ હોય!', en: 'Any cafe with steam on the windows—heaters here work overtime!' }, bond: 8, mood: 4, reply: { gu: 'બહુ મસ્ત ટિપ! થેન્ક્સ દોસ્ત!', en: 'Awesome tip! Thanks so much, friend!' } },
          { t: { gu: 'મોલમાં જતા રહો, અહીં ખાવાનું બહુ મોંઘું છે.', en: 'Go to the mall, street spots cost too much.' }, bond: -8, reply: { gu: 'ઠીક છે, જોઈ લઈશ. આભાર.', en: 'Alright, I will check it out. Thanks.' } }
        ]
      },
      c: {
        say: { gu: 'હાહા, મારું નાક તો હમણાં જ પડશે! અહીંના લોકો આટલા મજાકિયા હોય છે?', en: 'Haha my nose is about to fall off! Is everyone here this funny?' },
        a: [
          { t: { gu: 'ઠંડીમાં હસવું જરૂરી છે, નહીંતર મોઢું જામી જાય!', en: 'Gotta keep smiling in -30C or your face freezes stuck!' }, bond: 12, mood: 6, reply: { gu: 'સાચી વાત! હવે સારું લાગ્યું. બાય!', en: 'So true! Warmed me right up. Bye!' } },
          { t: { gu: 'ખાલી ગુજરાતી લોકો વધારે જોક્સ મારે છે—વેલકમ ટુ રેજાઈના!', en: 'Mostly the Vadodara crew—welcome to snowy Regina!' }, bond: 10, mood: 6, reply: { gu: 'ઓહ મજા આવી ગઈ! હેવ એ ગ્રેટ ડે!', en: 'Love the mix here! Have a great day!' } },
          { t: { gu: 'જોક્સ માર્યા વગર રસ્તો બતાવો ને, થાક્યો છું.', en: 'No jokes needed, just walk faster.' }, bond: -8, reply: { gu: 'ઓકે, સોરી બોસ. ચાલ જાઉં.', en: 'Okay, sorry. Heading off then.' } }
        ]
      },
      d: {
        say: { gu: 'ચા અને સમોસા! તમે રસ્તો બતાવ્યો એ બદલ આ ૫ ડોલરની ટીપ લો ને!', en: 'Chai and samosas! Please take $5 for saving my frozen afternoon!' },
        a: [
          { t: { gu: 'ના રે ભાઈ, મહેમાન પાસેથી પૈસા ન લેવાય! મજા કરજો!', en: 'No way, guests never pay for directions! Enjoy Regina!' }, bond: 14, mood: 6, reply: { gu: 'વાહ! બેસ્ટ સિટી એવર! ખુબ ખુબ આભાર!', en: 'Best hospitality ever! Thank you so much!' } },
          { t: { gu: 'ચાલો અડધા-અડધા—તમે સમોસા ખાવ ને હું ચા પી લઉં!', en: 'Deal—you buy a samosa and I will grab a chai with this!' }, bond: 10, cash: 5, mood: 5, reply: { gu: 'હાહા પરફેક્ટ! ચીયર્સ ભાઈ!', en: 'Haha perfect trade! Cheers, friend!' } },
          { t: { gu: 'પાંચ જ? મારો ગાઈડ ચાર્જ તો વીસ છે.', en: 'Only five? My tour guide rate starts at twenty.' }, bond: -15, reply: { gu: 'તારું નાટક રાખ તારી પાસે, બાય.', en: 'Keep your five bucks then, bye.' } }
        ]
      }
    }
  },
  {
    id: 'chess_senior',
    role: { gu: 'ચેસ રમતા વડીલ', en: 'Chess-Playing Senior' },
    hi: { gu: 'આવો યુવાન! બોર્ડ સામે બેસીશ કે ચાલતો થઈશ?', en: 'Step up, young man! Care for a quick match?' },
    liked: { gu: 'મારો હોશિયાર હરીફ પાછો આવ્યો! સફેદ લઈશ કે કાળા?', en: 'My sharpest rival returns! White pieces or black?' },
    hated: { gu: 'જેને ધીરજ ન હોય એ ચેસ ન રમી શકે.', en: 'No patience means no chess at my table.' },
    start: 'a',
    nodes: {
      a: {
        say: { gu: 'બોર્ડ પર પહેલી ચાલ કઈ ચાલવી જોઈએ—હું તારી બુદ્ધિ જોઉં!', en: 'White to move—what is your opening philosophy, kid?' },
        a: [
          { t: { gu: 'રાજાના પ્યાદાને બે ઘર આગળ—સીધો મધ્યમાં કંટ્રોલ દાદા.', en: 'King pawn up two squares—control the centre early, sir.' }, bond: 10, mood: 4, next: 'b' },
          { t: { gu: 'ઘોડો કૂદાવીને સામેવાળાને કન્ફ્યુઝ કરી દેવાનો, ચા-બિસ્કિટની જેમ!', en: 'Hop the knight out first and confuse everyone like chess-chai!' }, bond: 8, mood: 6, next: 'c' },
          { t: { gu: 'ઘરડા લોકોની ધીમી ગેમ છે, હું તો વિડીયો ગેમ રમું.', en: 'Slow grandpa game, I would rather play something fast.' }, bond: -14, mood: -4, reply: { gu: 'બુદ્ધિની રમત સમજતા વાર લાગશે બકા. જા.', en: 'Takes brains to enjoy slow thinking, kid. Shoo.' } }
        ]
      },
      b: {
        say: { gu: 'શાબાશ, બોબી ફિશર જેવી ચાલ! હવે જો હું ઘોડાથી એટેક કરું તો શું કરીશ?', en: 'Classic Fischer spirit! Now if my knight forks your pawns, what next?' },
        a: [
          { t: { gu: 'બિશપથી લાઈન બ્લોક કરીને કેસલિંગ કરી લઈશ, રાજા સુરક્ષિત!', en: 'Pin with the bishop and castle early—keep the king safe!' }, bond: 12, mood: 5, next: 'd' },
          { t: { gu: 'વાતોમાં ભોળવીને તમારું ધ્યાન હટાવીશ ને રાણી બચાવી લઈશ!', en: 'Distract you with samosa talk while sneaking my queen away!' }, bond: 8, mood: 6, reply: { gu: 'હાહા તું ચેટિંગમાં માસ્ટર છે! સરસ રમ્યો!', en: 'Haha master of table talk! Good match!' } },
          { t: { gu: 'બોર્ડ ઉલટાવી દઈશ એટલે ડ્રો ગણાય!', en: 'Flip the board and call it an automatic draw!' }, bond: -12, reply: { gu: 'અલ્યા હાર પચાવતા શીખો ભાઈ!', en: 'Learn to take a loss with grace, kid!' } }
        ]
      },
      c: {
        say: { gu: 'હાહા, જરા ટેઢો ખેલાડી! પણ જિંદગી અને ચેસમાં શું સરખું લાગે છે તને?', en: 'Haha tricky player! Tell me, how is Regina life like a chess game?' },
        a: [
          { t: { gu: 'પ્યાદું પણ ધીમે ધીમે ચાલીને રાણી બની શકે—બસ હિંમત જોઈએ દાદા.', en: 'Even a tiny pawn can become queen with steady steps, sir.' }, bond: 14, mood: 6, reply: { gu: 'વાહ! બહુ ઊંડી વાત કરી દીધી દીકરા! સલામ!', en: 'Brilliant! That gave me chills, son. Well said!' } },
          { t: { gu: 'ક્યારે બ્લેક આઈસનો ચેકમેટ આવી જાય ખબર ન પડે!', en: 'One step on black ice and boom—instant checkmate!' }, bond: 10, mood: 6, reply: { gu: 'હાહા બૂટમાં ગ્રિપ રાખજે પ્યાદા! બાય!', en: 'Haha keep grippy boots on, pawn! Later!' } },
          { t: { gu: 'કંઈ સરખું નથી, બંનેમાં મગજની દહીં થાય છે.', en: 'Both just give me a massive headache.' }, bond: -10, reply: { gu: 'તો ચા પીને આરામ કર ભાઈ.', en: 'Go drink some tea and rest then.' } }
        ]
      },
      d: {
        say: { gu: 'જોરદાર! પાંચ ડોલરની શરત લગાવવી છે એક બ્લિટ્ઝ ગેમ પર?', en: 'Impressive! Fancy a friendly $5 blitz match right now?' },
        a: [
          { t: { gu: 'મંજૂર દાદા! હારું કે જીતું, મજા બરાબરની આવશે!', en: 'You are on, sir! Win or lose, it is going to be fun!' }, bond: 12, cash: 5, mood: 6, reply: { gu: 'અરે વાહ, છેલ્લી સેકન્ડે જીતી ગયો! લે ૫ ડોલર!', en: 'Whoa, flagged me by one second! Here is your $5!' } },
          { t: { gu: 'પૈસા રહેવા દો, હારે એ સામેવાળાને ગરમ ચા પીવડાવે!', en: 'Skip cash—loser buys the next hot cup of chai!' }, bond: 14, mood: 6, reply: { gu: 'ડન! આ ચાની શરત સૌથી મસ્ત છે!', en: 'Deal! Best kind of wager in winter!' } },
          { t: { gu: '૫ ડોલરના ભિખારી નથી, ૧૦૦ની રમવી હોય તો બોલો.', en: 'Five bucks is pennies, play for a hundred or skip.' }, bond: -14, reply: { gu: 'મારા માટે આ મજા છે, જુગાર નથી. બાય.', en: 'Chess is joy, not a casino. Goodbye.' } }
        ]
      }
    }
  }
];

export const ROOMIE = {
  brother: {
    vibe: {
      gu: 'સગો મોટો ભાઈ—ખૂબ ખેંચાઈ કરે, પણ મમ્મી-પપ્પાની અને તારી સૌથી વધુ ચિંતા રાખે.',
      en: 'Your actual older brother—teases nonstop, yet secretly looks out for you and Mum.'
    },
    pickup: [
      { gu: 'હા બોલ નાના, આટલી સવારમાં કઈ નવી ઉપાધિ આવી?', en: 'Yeah lil bro, what new trouble did you find this early?' },
      { gu: 'બોલ જીગો, મમ્મીને કહેવાનું હોય તો સીધો મુદ્દે આવ!', en: 'Speak up Jigo—if Mum needs an alibi, make it quick!' },
      { gu: 'શું થયું લ્યા? પાછો બસ ચૂકી ગયો કે ચા ઢોળી?', en: 'What happened man? Missed the bus or spilled chai again?' },
      { gu: 'હેલ્લો! બહાર સ્વેટર પહેર્યું છે ને? નહીંતર મમ્મીને કહી દઈશ!', en: 'Yo! Got your sweater on? Otherwise I am snitching to Mum!' }
    ],
    video: [
      { gu: 'ઓય, તારા વાળ કેવા ઊભા છે! વિડીયોમાં માથું તો ઓળ!', en: 'Whoa, fix that bedhead before showing up on FaceTime!' },
      { gu: 'અરે મમ્મીની યાદ આવી ગઈ ને એટલે વિડીયો કર્યો?', en: 'Aww missing Mum today, is that why you video-called?' },
      { gu: 'લે જો, મારું મોઢું જરાય ઠંડીથી બગડ્યું નથી—તારું કેમ લાલ છે?', en: 'Look at my flawless face—why are your cheeks so red?' },
      { gu: 'કેમેરો જરા નીચો રાખ લ્યા, ખાલી તારી ટોપી દેખાય છે!', en: 'Tilt the camera down, all I see is your wool cap!' }
    ],
    cold: [
      { gu: 'તું પહેલા તારી ભૂલ માન, પછી મોટો ભાઈ વાત કરશે.', en: 'Admit you messed up first, then your big brother listens.' },
      { gu: 'મમ્મીનો ફોન આવશે ત્યારે હું કંઈ બચાવ કરવાનો નથી આ વખતે.', en: 'When Mum calls tonight, I am not covering for you this time.' },
      { gu: 'જા તારું કામ કર, મારા કબાટમાંથી સ્વેટર ન ઉઠાવતો.', en: 'Go do your thing, and stay out of my hoodie drawer.' }
    ],
    bye: [
      { gu: 'ધ્યાન રાખજે નાના, પૈસા ઉડાડતો નહીં! ચલ બાય.', en: 'Stay safe lil bro, do not blow your cash! Later.' },
      { gu: 'ઘરે ટાઈમસર આવજે, મમ્મી પૂછતી હતી. બાય!', en: 'Get home on time, Mum was asking about you. Bye!' },
      { gu: 'ચાલ રાખું છું, રસ્તા પર લપસતો નહીં!', en: 'Gotta run, watch the black ice out there!' }
    ],
    at: {
      home: [
        { gu: 'ઘરે બેસીને મમ્મી સાથે વડોદરાના ગપ્પાં મારું છું.', en: 'At home catching up with Mum on Vadodara gossip.' },
        { gu: 'સોફા પર ચા પીતા પીતા તારી જગ્યા સાફ કરું છું!', en: 'On the couch drinking chai and picking up your mess!' },
        { gu: 'ઘરમાં છું, રજાઈ ઓઢીને જૂના ફોટા જોઉં છું.', en: 'Home under a blanket scrolling through family photos.' },
        { gu: 'દાળ ચડાવી છે, ઘરે આવ તો ટિફિન ભરી દઉં.', en: 'At the stove making dal—swing by for a plate.' }
      ],
      sleep: [
        { gu: 'હમ્મ... હજી અડધો ઊંઘમાં છું લ્યા, પાછળથી કર...', en: 'Mmm... still half-asleep man, call me later...' },
        { gu: 'ઝઝઝ... શું છે યાર, સવાર પડવા દેને...', en: 'Zzz... what now, let me catch five more minutes...' }
      ],
      work: [
        { gu: 'શિફ્ટ પર છું નાના, બોસ બાજુમાં ઊભો છે.', en: 'At work lil bro, manager is hovering nearby.' },
        { gu: 'કાઉન્ટર પર ગ્રાહકોની લાઈન છે, બ્રેકમાં કોલ કરું.', en: 'Rush at the counter right now, calling on break.' },
        { gu: 'દુકાનના સ્ટોક ગણું છું, જલ્દી બોલજે.', en: 'Counting inventory at work, make it quick.' }
      ],
      gym: [
        { gu: 'જીમમાં પગની કસરત ચાલે છે, ધ્રૂજી ગયો છું!', en: 'Leg day at the gym, my knees are shaking!' },
        { gu: 'ટ્રેડમિલ પર દોડીને વડાપાંવની કેલરી બાળું છું!', en: 'On the treadmill burning off yesterday’s samosas!' }
      ],
      uni: [
        { gu: 'લાઈબ્રેરીમાં બેઠો છું, ચારે બાજુ સન્નાટો છે.', en: 'In the campus library, dead quiet in here.' },
        { gu: 'ક્લાસમાંથી બહાર નીકળ્યો હમણાં જ, કોરિડોરમાં છું.', en: 'Just stepped out of lecture into the hallway.' },
        { gu: 'પ્રોફેસરને અસાઇનમેન્ટ સમજાવું છું, બે મિનિટ.', en: 'Talking to my prof about an assignment, two mins.' }
      ],
      food: [
        { gu: 'મસ્ત ભાખરી અને અથાણું ખાઈ રહ્યો છું!', en: 'Destroying crispy bhakri and mango pickle right now!' },
        { gu: 'નાસ્તાની લારી પર ગરમ ચા-સમોસાની મજા લઉં છું.', en: 'At the snack counter grabbing hot chai and samosas.' },
        { gu: 'ભૂખ લાગી હતી તો ખીચડી વઘારી છે, આવવું છે?', en: 'Got hungry so I whipped up khichdi—want a bowl?' }
      ],
      drive: [
        { gu: 'ગાડી ચલાવું છું, રેડ લાઈટ પર સ્પીકર ફોન પર છું.', en: 'Driving right now, caught you at a red light.' },
        { gu: 'ટ્રાફિકમાં અટવાયો છું લ્યા, રસ્તા પર બરફ છે.', en: 'Stuck in slow winter traffic, icy lanes everywhere.' },
        { gu: 'સ્ટોર તરફ જઈ રહ્યો છું, કંઈ લાવવું હોય તો બોલ.', en: 'Driving toward the grocery store, need anything?' }
      ],
      out: [
        { gu: 'બહાર વોક પર નીકળ્યો છું, હાથ ખિસ્સામાં જ છે.', en: 'Out for a brisk walk, hands buried deep in pockets.' },
        { gu: 'કોર્નવોલ મોલ બાજુ આંટો મારું છું.', en: 'Hanging around Cornwall Centre killing time.' },
        { gu: 'ટપાલ નાખવા પોસ્ટ બોક્સ સુધી આવ્યો છું.', en: 'Stepped out to drop a parcel at the post office.' }
      ]
    },
    talks: [
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'મમ્મીનો મેસેજ આવ્યો—પૂછે છે કે તારો નાનો ભાઈ સરખું જમે છે ને?', en: 'Mum texted asking if my little brother is eating proper meals—what do I say?' },
            a: [
              { t: { gu: 'કહી દે હા, હમણાં જ લીલા શાકભાજી અને દાળ ખાધી!', en: 'Tell her yes—just had fresh veggies and dal!' }, bond: 10, mood: 4, next: 'b' },
              { t: { gu: 'બોલ કે ભાઈ તો સમોસા-ડાયટ પર એકદમ ફિટ છે!', en: 'Say your brother thrives strictly on the samosa diet!' }, bond: 6, mood: 6, next: 'c' },
              { t: { gu: 'મમ્મીને કેવું પડે, ખાલી બર્ગર પર જીવું છું.', en: 'Tell her I live off frozen burgers, stop lying.' }, bond: -12, reply: { gu: 'અલ્યા એમ કહીશ તો મમ્મી કાલે જ ફ્લાઈટ પકડશે!', en: 'Say that and Mum will book a flight tonight!' } }
            ]
          },
          b: {
            say: { gu: 'હાહા બરાબર! હવે મમ્મી માટે ફોટો મોકલવો છે—સાથે કેવો પોઝ આપીશ?', en: 'Haha smart! Mum wants a selfie of us—what pose are we doing?' },
            a: [
              { t: { gu: 'ખભે હાથ મૂકીને હસતો ફોટો, એમને શાંતિ થશે!', en: 'Arms round shoulders smiling big—gives her peace of mind!' }, bond: 12, mood: 6, reply: { gu: 'વાહ નાના, મારું મોઢું સાફ કરીને રેડી થા!', en: 'Good call lil bro, smile big!' } },
              { t: { gu: 'બે મોટા કડછા હાથમાં લઈને રસોઈયાનો પોઝ!', en: 'Hold two giant cooking spoons like master chefs!' }, bond: 10, mood: 6, reply: { gu: 'હાહા મમ્મી હસી હસીને લોટપોટ થઈ જશે!', en: 'Haha Mum is gonna lose it laughing!' } },
              { t: { gu: 'ફોટો નથી પડાવવો, જૂનો મોકલી દે ને.', en: 'Skip the selfie, send her an old one.' }, bond: -8, reply: { gu: 'મમ્મી તારી શર્ટ ઓળખી જાય છે બકા!', en: 'Mum tracks your shirts, she will catch it!' } }
            ]
          },
          c: {
            say: { gu: 'સમોસાનું નામ સાંભળી મમ્મી ટેન્શનમાં આવશે! તો આજે રાત્રે શું બનાવીએ?', en: 'Samosas will stress Mum out! What should we actually cook tonight?' },
            a: [
              { t: { gu: 'વઘારેલી ખીચડી અને પાપડ—બેસ્ટ કોમ્બો!', en: 'Spiced khichdi and crispy papad—unbeatable!' }, bond: 12, mood: 5, reply: { gu: 'મોઢામાં પાણી આવી ગયું! હું ઘી કાઢું છું.', en: 'Mouth watering already! Grabbing the ghee.' } },
              { t: { gu: 'સેવ-ટમેટાનું શાક તું બનાવ, રોટલી હું વણીશ!', en: 'You make sev-tomato curry, I will roll the rotis!' }, bond: 10, mood: 6, reply: { gu: 'તારી ગોળ નહીં નકશા જેવી રોટલી પણ ચાલશે!', en: 'Even your map-shaped rotis work tonight!' } },
              { t: { gu: 'બહારથી ઓર્ડર કરી દે ને, મહેનત કોણ કરે.', en: 'Just order takeout, too lazy to cook.' }, bond: -8, reply: { gu: 'પૈસા ઝાડ પર નથી ઉગતા નાના!', en: 'Cash does not grow on snowbanks, lil bro!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'પપ્પાએ વડોદરાથી પૂછ્યું કે બંને ભાઈઓમાંથી વધારે હોશિયાર કોણ?', en: 'Dad asked from Vadodara which brother is the sharper one—your answer?' },
            a: [
              { t: { gu: 'તું જ મોટો અને હોશિયાર, હું તો ખાલી નસીબદાર છું!', en: 'You are the brains, I just got the charm and luck!' }, bond: 12, mood: 5, next: 'b' },
              { t: { gu: 'હું, કેમ કે તને અહીં ટિફિન સંભાળતા મેં જ શીખવ્યું!', en: 'Me, since I taught you how to survive winter!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'બંનેમાંથી કોઈ નહીં, બસ ટાઈમપાસ ચાલે છે.', en: 'Neither of us, we are both just winging it.' }, bond: -10, reply: { gu: 'મારા વતી ન બોલ, હું મહેનત કરું છું.', en: 'Speak for yourself, I actually grind.' } }
            ]
          },
          b: {
            say: { gu: 'અરે વાહ, આજે આટલા નમ્ર કઈ રીતે? શું કામ પડ્યું બોલ!', en: 'Whoa, why so sweet today? What favour do you need?' },
            a: [
              { t: { gu: 'કંઈ નહીં યાર, ખાલી મોટા ભાઈની કદર કરું છું!', en: 'Nothing man, just appreciate my big bro!' }, bond: 14, mood: 8, reply: { gu: 'તું મારો દિલનો ટુકડો છે નાના. ખુશ રહે!', en: 'You are the best lil bro. Stay golden!' } },
              { t: { gu: 'ખાલી તારું સફેદ જેકેટ બે કલાક પહેરવું છે!', en: 'Just wanna borrow your white parka for two hours!' }, bond: 6, mood: 4, reply: { gu: 'હાહા ખબર જ હતી! ડાઘ ન પાડતો બસ.', en: 'Haha knew it! Just do not spill chai on it.' } },
              { t: { gu: 'પૈસા જોઈએ છે થોડા, આપવાના છે?', en: 'Need some cash, you spotting me or not?' }, bond: -12, reply: { gu: 'સીધું કહી દેવાય ને! વિચારીશ.', en: 'Just ask straight next time! Maybe.' } }
            ]
          },
          c: {
            say: { gu: 'હાહા, ઉલટા ચોર કોટવાલને દંડે! તો ચા બનાવતા કોણે શીખવ્યું?', en: 'Haha look who is talking! Who taught you how to brew masala chai then?' },
            a: [
              { t: { gu: 'એ તો તેં જ શીખવ્યું મોટા ભાઈ, ક્રેડિટ તારી!', en: 'Okay, you taught me that one big bro, full credit!' }, bond: 12, mood: 6, reply: { gu: 'બસ આમ જ માન રાખતો રહેજે! ખુશ રહે!', en: 'That is more like it! Keep the respect flowing!' } },
              { t: { gu: 'યુટ્યુબ અને મમ્મીના વિડીયો કોલે—તું તો ખાલી ચાખતો હતો!', en: 'Mum on video call—you just stood there taste-testing!' }, bond: 8, mood: 6, reply: { gu: 'ટેસ્ટ-ક્વોલિટી ચેક કરવી પણ મોટું કામ છે હો!', en: 'Quality control is serious work, lil bro!' } },
              { t: { gu: 'ચા બનાવવામાં શું મોટી રોકેટ સાયન્સ છે.', en: 'Boiling tea leaves is hardly rocket science.' }, bond: -8, reply: { gu: 'જોઈશું કાલે તારી પાણી જેવી ચા પીને!', en: 'Wait till you taste your own watery brew!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'ઘરમાં વડોદરાથી મમ્મીએ મોકલેલા ખાખરા ખતમ થવા આવ્યા—શું પ્લાન?', en: 'Mum’s homemade khakhra stash is down to the last pack—plan?' },
            a: [
              { t: { gu: 'છેલ્લા બે પેકેટ અડધા-અડધા વહેંચીને સાચવીને ખાઈએ!', en: 'Split the last two packs fair and square and ration them!' }, bond: 12, mood: 4, next: 'b' },
              { t: { gu: 'વહેલા ઉઠે એનો ખાખરો—રેસ લગાવવી છે?', en: 'Whoever wakes up first claims the tin—race on?' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'મારા હિસ્સાના મેં સંતાડી દીધા છે, તું તારું સંભાળ.', en: 'I hid my half already, good luck finding yours.' }, bond: -12, reply: { gu: 'દગાબાઝ! હું આખો ડબ્બો શોધી કાઢીશ!', en: 'Traitor! I am tearing the kitchen apart!' } }
            ]
          },
          b: {
            say: { gu: 'સાચો ભાઈ! નેક્સ્ટ પાર્સલમાં મમ્મીને શું મોકલવાનું કહીએ?', en: 'Fair brother! What should we beg Mum to pack in the next parcel?' },
            a: [
              { t: { gu: 'ગરમ મસાલા અને સુખડી—ઠંડીમાં તાકાત મળશે!', en: 'Fresh spice mix and sukhdi—pure winter fuel!' }, bond: 12, mood: 6, reply: { gu: 'સુખડી! નામ સાંભળીને જ ગરમી આવી ગઈ!', en: 'Sukhdi! Just hearing that warms me up!' } },
              { t: { gu: 'નવા મંકી-કેપ અને લસણવાળી ચટણી!', en: 'Fresh monkey-caps and dry garlic chutney!' }, bond: 10, mood: 6, reply: { gu: 'બરાબર, બંનેની અહીં સખત જરૂર છે!', en: 'Perfect, both are lifesavers here!' } },
              { t: { gu: 'કંઈ નહીં, બધું અહીં મળી જ રહે છે.', en: 'Nothing, skip the parcel hassle.' }, bond: -6, reply: { gu: 'મમ્મીને મોકલવામાં ખુશી મળે છે બકા.', en: 'Sending snacks makes Mum happy though.' } }
            ]
          },
          c: {
            say: { gu: 'હાહા ૫ વાગ્યાનું એલાર્મ! જો હું જીતું તો તું શું બનાવશે નાસ્તામાં?', en: 'Haha 5 AM alarm set! If I win the tin, what are you cooking me?' },
            a: [
              { t: { gu: 'મસ્ત પૌંઆ બટાકા અને ગરમાગરમ ચા—ડન!', en: 'Fluffy spiced poha and hot ginger chai—deal!' }, bond: 12, mood: 6, reply: { gu: 'ડન! હવે હારીશ તોય મજા છે!', en: 'Deal! Even losing sounds delicious!' } },
              { t: { gu: 'વધેલા ખાખરા પર ચીઝ-મરચું મૂકીને પીઝા બનાવીશ!', en: 'Melting cheese and chilli on the last khakhra!' }, bond: 8, mood: 6, reply: { gu: 'હાહા બેચલર શેફ સ્પેશિયલ! મંજૂર!', en: 'Haha bachelor chef special! Approved!' } },
              { t: { gu: 'ખાખરા જીતે તો બ્રેડ જાતે શેકી લેજે.', en: 'Win the tin and toast your own bread.' }, bond: -6, reply: { gu: 'સારું, રેસમાં હરાવીને બતાવીશ!', en: 'Fine, beating you at 5 AM anyway!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'કાલે રાત્રે તું મોડો આવ્યો ત્યારે પપ્પાનો વિડીયો ચાલુ હતો—બચાવી લીધો!', en: 'You got back late last night during Dad’s call—I covered for you!' },
            a: [
              { t: { gu: 'થેન્ક્સ ભાઈ, તું છે તો જ હું અહીં નિશ્ચિંત છું!', en: 'Thanks bro, you always have my back!' }, bond: 14, mood: 6, next: 'b' },
              { t: { gu: 'શું બહાનું કાઢ્યું? "જીગો બરફ સાફ કરે છે"?', en: 'What excuse did you use? "Jigo is shoveling charity driveways"?' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'મારી જાસૂસી કરવાની જરૂર નથી, હું નાનો નથી.', en: 'Stop covering or tracking me, I am grown.' }, bond: -14, reply: { gu: 'ઠીક છે મોટા સાહેબ, હવે જાતે સમજાવજે!', en: 'Alright big shot, explain to Dad yourself next time!' } }
            ]
          },
          b: {
            say: { gu: 'બસ ભાઈઓ વચ્ચે આટલું જ હોય! હવે રવિવારે શું પ્રોગ્રામ?', en: 'That is what brothers do! Got any Sunday plans?' },
            a: [
              { t: { gu: 'બંને ભાઈઓ વસ્કાના પાર્કમાં વોક અને ગરમ ચા પીવા જઈએ.', en: 'Just us two walking Wascana Park with hot thermos chai.' }, bond: 14, mood: 6, reply: { gu: 'સોલિડ પ્લાન! રવિવાર પાક્કો!', en: 'Solid plan! Sunday locked in!' } },
              { t: { gu: 'નાસ્તો બનાવીને ક્રિકેટ મેચ જોઈએ!', en: 'Big breakfast and cricket highlights!' }, bond: 10, mood: 5, reply: { gu: 'ચાલશે, સમોસા હું લાવીશ!', en: 'Deal, samosas are on me!' } },
              { t: { gu: 'મારા અલગ પ્લાન છે, દોસ્તો સાથે છું.', en: 'Got plans with my own friends, maybe later.' }, bond: -6, reply: { gu: 'વાંધો નહીં, મજા કરજે.', en: 'All good, have fun.' } }
            ]
          },
          c: {
            say: { gu: 'હાહા, મેં કીધું "લાઈબ્રેરીમાં એક્સ્ટ્રા સ્ટડી કરે છે"—એના માટે શું આપીશ?', en: 'Haha I said "extra study hours at the library"—what is my cut?' },
            a: [
              { t: { gu: 'આખો અઠવાડિયાના વાસણ ધોવાની ડ્યુટી મારી!', en: 'I will take dish duty all week!' }, bond: 12, mood: 6, reply: { gu: 'વાહ! બેસ્ટ ડીલ એવર!', en: 'Boom! Best trade ever!' } },
              { t: { gu: 'આ લે ૫ ડોલર, મનગમતી કોફી પી લેજે!', en: 'Here is $5, grab yourself a coffee!' }, bond: 10, cash: -5, mood: 5, reply: { gu: 'સાચો રાજા છે તું! થેન્ક્સ નાના!', en: 'You are a king! Thanks lil bro!' } },
              { t: { gu: 'કંઈ નહીં, સગો ભાઈ છું ભાઈ!', en: 'Nothing, brotherly love is free!' }, bond: -4, reply: { gu: 'જોઈશું હવે આવતી વખતે!', en: 'We will see next time Dad calls!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'સચોટ બોલ, રેજાઈના આવીને તને સૌથી મોટો ફેરફાર કયો લાગ્યો?', en: 'Be honest—what was the biggest shock moving from Vadodara to Regina?' },
            a: [
              { t: { gu: 'ઠંડી તો ખરી જ, પણ અહીં શાંતિ અને સ્વચ્છતા બહુ ગમી.', en: 'The freeze is wild, yet how quiet and clean the streets are.' }, bond: 10, mood: 4, next: 'b' },
              { t: { gu: 'રાત્રે ૯ વાગ્યે બધું બંધ થઈ જાય! વડોદરામાં તો ત્યારે દિવસ શરૂ થાય!', en: 'Shops closing at 9 PM! In Vadodara, street life wakes up at 9!' }, bond: 10, mood: 6, next: 'c' },
              { t: { gu: 'કંઈ સારું નથી અહીં, બધું બોરિંગ લાગે છે.', en: 'Nothing good here, whole place feels dead.' }, bond: -10, reply: { gu: 'થોડો ટાઈમ આપ બકા, ગમવા લાગશે.', en: 'Give it a little time bro, it grows on you.' } }
            ]
          },
          b: {
            say: { gu: 'એકદમ સાચી વાત! આવતા મહિને પપ્પાની એનિવર્સરી છે—શું ગિફ્ટ મોકલીએ?', en: 'True that! Parents anniversary is next month—what gift should we send?' },
            a: [
              { t: { gu: 'અહીંની સારી વિન્ટર શાલ અને આપણો ફ્રેમ કરેલો ફોટો!', en: 'Warm Canadian wool shawls and a framed photo of us!' }, bond: 14, mood: 6, reply: { gu: 'મમ્મી તો રડી પડશે ખુશીથી! બેસ્ટ આઈડિયા!', en: 'Mum is gonna tear up happy! Best idea!' } },
              { t: { gu: 'કોઈ સ્માર્ટ વોચ મોકલીએ જેથી પપ્પા રોજ ચાલે!', en: 'A fitness watch so Dad actually hits his daily steps!' }, bond: 10, mood: 5, reply: { gu: 'હાહા પપ્પા રેકોર્ડ તોડશે! ચાલ શેર કરીએ!', en: 'Haha Dad will beat my step count! Let us split it!' } },
              { t: { gu: 'ફોન પર વિશ કરી દઈશું, પાર્સલ બહુ મોંઘું પડે.', en: 'Just wish them on video, shipping costs too much.' }, bond: -10, reply: { gu: 'ભઈ, મમ્મી-પપ્પા માટે આટલું તો કરાય જ ને.', en: 'Come on man, they deserve something special.' } }
            ]
          },
          c: {
            say: { gu: 'હાહા, માંડવીના ફાફડા-ભજીયા યાદ આવી ગયા! રાતે ૯ પછી અહીં શું કરીએ?', en: 'Haha missing late-night Mandvi snacks! What do we do past 9 PM here?' },
            a: [
              { t: { gu: 'ઘરમાં જ બધા બેસીને ચા ને કેરમ રમીએ—વડોદરા ફીલ!', en: 'Carrom board and hot chai indoors—instant Vadodara vibes!' }, bond: 14, mood: 6, reply: { gu: 'વાહ! કાલે જ કેરમ બોર્ડ કાઢીએ!', en: 'Yes! Pulling out the carrom board tomorrow!' } },
              { t: { gu: 'જલ્દી સુઈને સવારે વહેલા ઉઠી જઈએ, ડાહ્યા છોકરા બનીને!', en: 'Sleep early and become disciplined morning birds!' }, bond: 10, mood: 4, reply: { gu: 'એક દિવસ તો ટ્રાય કરી જોઈએ! હાહા!', en: 'Worth trying for at least one day! Haha!' } },
              { t: { gu: 'બસ ફોન સ્ક્રોલ કરીને રાત કાઢીએ છીએ.', en: 'Scroll phones until morning, nothing else.' }, bond: -6, reply: { gu: 'બહાર જલ્દી જઈએ ક્યારેક વીકેન્ડમાં!', en: 'We need weekend plans soon then!' } }
            ]
          }
        }
      }
    ],
    texts: [
      { gu: 'ઘરે આવતા દૂધની થેલી લેતો આવજે, મમ્મીનો ફોન આવશે હમણાં.', en: 'Grab milk on your way home, Mum is calling soon.' },
      { gu: 'અરે વડોદરાથી કાકાના મેસેજ આવ્યા, તને યાદ કરતા હતા!', en: 'Uncle messaged from Vadodara asking how you are doing!' },
      { gu: 'બહાર -૨૮ છે, જો મફલર ભૂલ્યો તો કાન લાલ થઈ જશે!', en: 'It is -28C out—if you forgot your scarf, ears are toast!' },
      { gu: 'તારું આલૂ પરોઠા ટિફિન ફ્રિજમાં ઉપરના ખાનામાં મૂક્યું છે.', en: 'Left your aloo paratha lunch box on the top fridge shelf.' },
      { gu: 'કિચનમાંથી તારો કપ ઉપાડી લેજે, નહીંતર હું ચા બનાવી નાખીશ!', en: 'Move your mug off the counter or I am claiming it!' },
      { gu: 'મમ્મી પૂછે છે નવા બૂટ લીધા કે જૂના સ્નીકરમાં ફરે છે?', en: 'Mum wants proof you bought winter boots and not sneakers.' },
      { gu: 'રાત્રે ૮ વાગ્યે સાથે જમવું છે ને? દાળ-ભાત રેડી છે.', en: 'Dinner at 8 together? Dal-bhaat is simmering.' },
      { gu: 'કોઈ મુશ્કેલી હોય તો મોટા ભાઈને કહેજે, એકલો ટેન્શન ન લેતો.', en: 'Need anything, tell your big bro—do not stress solo.' }
    ],
    textback: [
      { gu: 'સારું નાના, ધ્યાન રાખજે અને પહોંચીને મેસેજ કરજે.', en: 'Got it lil bro, stay safe and text when you arrive.' },
      { gu: 'હાહા તું નહીં સુધરે! પાછળથી વાત કરીએ.', en: 'Haha you never change! Catch you later.' },
      { gu: 'ઓકે, હું મમ્મીને જણાવી દઉં છું. ટેન્શન ન લે!', en: 'Okay, I will update Mum. No stress!' },
      { gu: 'બરાબર, ઘરે આવીને ગરમ ચા પી લઈએ આપણે.', en: 'Sounds good, we will grab hot chai when you are back.' },
      { gu: 'પાક્કું ભાઈ, મારી ઉપર છોડી દે!', en: 'Consider it handled, lil bro!' },
      { gu: 'અરે વાહ, સાંજે મળીને ઉજવીએ!', en: 'Awesome, let us celebrate tonight!' }
    ]
  },

  planner: {
    vibe: {
      gu: 'ઘરનો મેનેજર—ભાડાની સ્પ્રેડશીટ, સાફસફાઈનું ટાઈમટેબલ અને મસ્ત રસોઈનો ઉસ્તાદ.',
      en: 'House organizer—runs the rent spreadsheet, chore calendar, and feeds everyone properly.'
    },
    pickup: [
      { gu: 'હેલ્લો જીગો! બિલની તારીખ નજીક છે કે જમવાનું પૂછવું છે?', en: 'Hey Jigo! Calling about the grocery list or tonight’s dinner?' },
      { gu: 'બોલ ભાઈ, કેલેન્ડર ખુલ્લું જ છે—કયું કામ અટક્યું?', en: 'Talk to me—calendar is open, what needs sorting?' },
      { gu: 'હા જીગો! બે મિનિટ, દાળનો વઘાર કરી લઉં પછી બોલું.', en: 'Hey Jigo! Hold on, tempering the dal—okay go ahead!' },
      { gu: 'ઓહો જીગો! આજે ટાઈમસર કોલ કર્યો એ જાદુ કેમ થયો?', en: 'Whoa Jigo! Calling right on schedule—miracles happen!' }
    ],
    video: [
      { gu: 'અરે વાહ! આ જો મારું નવું કલર-કોડેડ ચોર્સ બોર્ડ!', en: 'Look! Showing off our brand-new colour-coded chore board!' },
      { gu: 'હાઈ જીગો! તું બહારથી ડુંગળીની થેલી બતાવજે સાઈઝ ચેક કરવી છે!', en: 'Hi Jigo! Show me the onion bag size before you buy!' },
      { gu: 'કિચન એકદમ ચમકે છે પાછળ જોયું? ક્રેડિટ મને જાય છે!', en: 'See that spotless kitchen behind me? Pure teamwork, mostly me!' },
      { gu: 'વિડીયો બરાબર છે, ખાલી તારા પાછળ સિંકમાં કપ ન દેખાય તો સારું!', en: 'Video is crisp—just hoping your mug is not still in the sink!' }
    ],
    cold: [
      { gu: 'ભાડાની સ્પ્રેડશીટમાં તારો કોલમ હજી લાલ રંગમાં છે, જરા જોજે.', en: 'Your column on the rent sheet is still bright red, just saying.' },
      { gu: 'મેં ત્રણ વાર કીધું ભીનો ટુવાલ સોફા પર ન મૂક, હવે જાતે સાફ કર.', en: 'Asked three times about wet towels on the sofa—handle it yourself.' },
      { gu: 'આજે તારી માટે અલગ ટિફિન નથી બનાવ્યું, પ્લાનિંગ વગર એવું જ થાય.', en: 'Did not pack extra lunch today—no planning, no perks.' }
    ],
    bye: [
      { gu: 'ઓકે ડન, કેલેન્ડરમાં લખી નાખું છું! ટાટા!', en: 'Noted on the schedule! Talk soon!' },
      { gu: 'ચલ મળીએ, દરવાજો લોક કરતા જજે!', en: 'See ya, remember to double-check the front lock!' },
      { gu: 'બાય! રસીદ ફોટો પાડીને મોકલવાનું ભૂલતો નહીં!', en: 'Bye! Snap a photo of the receipt for the sheet!' }
    ],
    at: {
      home: [
        { gu: 'ઘરે રસોડામાં રવિવારનું મીલ-પ્રેપ ચાલી રહ્યું છે.', en: 'At home meal-prepping curries for the whole week.' },
        { gu: 'લિવિંગ રૂમમાં બધા બિલ અને રસીદોનું હિસાબ કરું છું.', en: 'In the living room reconciling utility bills and receipts.' },
        { gu: 'ઘરમાં જ છું, આખા ઘરની બારીઓ ચેક કરું છું હવા ન આવે.', en: 'Home checking weather strips on every window.' },
        { gu: 'નવો ટોસ્ટર સાફ કરું છું—કોઈકે એમાં ચીઝ ગરમ કર્યું હતું!', en: 'Scrubbing the toaster—someone tried melting cheese in it!' }
      ],
      sleep: [
        { gu: 'દસ વાગ્યે લાઈટ ઓફનો રૂલ છે... ગુડ નાઈટ...', en: 'Lights-out schedule was at ten... good night...' },
        { gu: 'અરે યાર, ઊંઘના ૮ કલાક બગાડીશ નહીં, સવારે મળીએ...', en: 'Come on, do not break my eight-hour sleep streak...' }
      ],
      work: [
        { gu: 'ઓફિસમાં ફાઈલો અને ડેટા એન્ટ્રી પૂરી કરું છું.', en: 'At the office finishing spreadsheets and client files.' },
        { gu: 'બપોરની શિફ્ટમાં છું, બોસ સાથે મીટિંગ ચાલે છે.', en: 'Mid-shift meeting right now, text if urgent.' },
        { gu: 'ડેસ્ક પરથી જ બોલું છું, બે મિનિટમાં ફ્રી થાઉં.', en: 'At my desk wrapping up a report, two mins.' }
      ],
      gym: [
        { gu: 'કાર્ડિયોના ૪૦ મિનિટ ટાઈમર પર ચાલે છે!', en: 'Forty-minute cardio block locked on the timer!' },
        { gu: 'જીમમાં સ્ટ્રેચિંગ કરું છું, શેડ્યૂલ મુજબ!', en: 'At the gym hitting scheduled stretch routine!' }
      ],
      uni: [
        { gu: 'ગ્રુપ પ્રોજેક્ટની સ્લાઈડ્સ હું જ ગોઠવું છું અત્યારે.', en: 'Organizing everyone’s messy group project slides on campus.' },
        { gu: 'લેક્ચર હોલમાં આગળની સીટ પર બેઠો છું!', en: 'Front row in the lecture hall taking crisp notes!' },
        { gu: 'કેમ્પસ બુકસ્ટોર પાસે ઊભો છું, સસ્તી નોટબુક શોધું છું.', en: 'Outside the campus bookstore hunting discounted planners.' }
      ],
      food: [
        { gu: 'મેથીના થેપલા અને દહીં બનાવીને બેઠો છું!', en: 'Sitting down to fresh methi thepla and yogurt!' },
        { gu: 'સલાડ અને સૂપ ખાઈ રહ્યો છું—બેલેન્સ્ડ ડાયટ!', en: 'Eating warm soup and salad—keeping house nutrition high!' },
        { gu: 'કિચનમાં ઊભા ઊભા જ પાસ્તા ચાખું છું, નમક ચેક કરું.', en: 'Taste-testing pasta sauce at the stove right now.' }
      ],
      drive: [
        { gu: 'બલ્ક સ્ટોરમાંથી ૫૦ કિલો લોટ લઈને આવું છું!', en: 'Driving back from wholesale with a giant flour sack!' },
        { gu: 'ગાડીમાં છું, સિગ્નલ પર અટક્યો—પાંચ મિનિટમાં ઘરે.', en: 'Driving home, stopped at a light—back in five.' },
        { gu: 'કચરાની બેગ અને સોલ્ટ લેવા હાર્ડવેર સ્ટોર જાઉં છું.', en: 'Headed to the hardware store for sidewalk salt.' }
      ],
      out: [
        { gu: 'બેંકમાં ઓટો-પે સેટ કરાવવા આવ્યો છું.', en: 'At the bank setting up automatic utility payments.' },
        { gu: 'બહાર ફૂટપાથ પર મીઠું છાંટું છું જેથી કોઈ લપસે નહીં.', en: 'Outside salting the front steps so nobody slips.' },
        { gu: 'ફાર્મસીમાં વિટામિન ડીની બોટલ લેવા નીકળ્યો છું.', en: 'Out picking up Vitamin D bottles for the house.' }
      ]
    },
    talks: [
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'આ મહિનાના કરિયાણાની સ્પ્રેડશીટ બનાવી—અચાનક સ્નેક્સ બજેટ ડબલ કેમ થયું?', en: 'Updated the grocery sheet—why did our snack spend double this week?' },
            a: [
              { t: { gu: 'સોરી યાર, ઠંડીમાં ગરમ ભજીયા-મમરા વધારે ખવાઈ ગયા—મારા $10 લઈ લે.', en: 'My bad, winter cravings hit hard—put an extra $10 on my tab.' }, bond: 12, cash: -10, mood: 4, next: 'b' },
              { t: { gu: 'આંકડા ખોટા હશે, મારું પેટ તો બિચારું નિર્દોષ છે!', en: 'Excel has a cold-weather bug, my stomach is innocent!' }, bond: 6, mood: 6, next: 'c' },
              { t: { gu: 'દરેક બિસ્કિટની ગણતરી બંધ કર ને, ઘર છે કે ઓફિસ?', en: 'Stop auditing every cookie, this is a home not a bank!' }, bond: -14, reply: { gu: 'હિસાબ ન રાખું તો ભાડા વખતે બધા રડશો!', en: 'Without a sheet, rent day turns into chaos!' } }
            ]
          },
          b: {
            say: { gu: 'એકદમ ઈમાનદાર! ચાલ, આવતા અઠવાડિયાના મેનૂમાં તારી ફેવરિટ ડીશ બોલ!', en: 'Appreciate the honesty! Pick one dish for next week’s meal plan!' },
            a: [
              { t: { gu: 'પાલક પનીર અને જીરા રાઈસ—બધા ખુશ થઈ જશે!', en: 'Palak paneer and jeera rice—whole house will cheer!' }, bond: 12, mood: 6, reply: { gu: 'પાલક લિસ્ટમાં લખાઈ ગઈ! થેન્ક્સ ભાઈ!', en: 'Spinach added to the list! Thanks man!' } },
              { t: { gu: 'ઊંધિયું ટ્રાય કરીએ? બધી શાકભાજી આવી જશે!', en: 'Let us try undhiyu—clears out every veggie in the fridge!' }, bond: 10, mood: 6, reply: { gu: 'વાહ, ફ્રિજ ક્લીન-અપ અને જલસો બંને!', en: 'Genius—fridge cleanout plus feast!' } },
              { t: { gu: 'જે સસ્તું પડે એ બનાવી દે, મને બધું ચાલે.', en: 'Whatever is cheapest works, I do not care.' }, bond: -4, reply: { gu: 'તો દાળ-ભાત ફાઈનલ!', en: 'Dal-rice locked in then!' } }
            ]
          },
          c: {
            say: { gu: 'હાહા બગ! સારું, એક્સેલ ઠીક કરવા મદદ કરીશ કે રસોડામાં વાસણ ગોઠવીશ?', en: 'Haha spreadsheet bug! Fine, help with dish drying or grocery run?' },
            a: [
              { t: { gu: 'વાસણ હું ગોઠવી દઈશ, તું તારી ચા પી!', en: 'I will stack all the dishes, go drink your chai!' }, bond: 12, mood: 5, reply: { gu: 'વાહ, આ જ સ્પિરિટ જોઈએ! થેન્ક્સ!', en: 'That is the house spirit! Thanks!' } },
              { t: { gu: 'બોલો કરિયાણામાં શું ખૂટે છે, હું ૫ મિનિટમાં લાવું!', en: 'Text me what is missing, I will dash to the store!' }, bond: 10, mood: 4, reply: { gu: 'ફટાફટ લિસ્ટ મોકલું છું! બેસ્ટ!', en: 'Sending the list right now! Awesome!' } },
              { t: { gu: 'બંનેમાંથી કંઈ નહીં, મારે બહાર જવું છે.', en: 'Neither right now, heading out.' }, bond: -10, reply: { gu: 'ચાલશે, પણ નામ બોર્ડ પર લખીશ હો!', en: 'Fine, logging you on weekend duty!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'કચરાની ટ્રક કાલે સવારે આવે છે—કયો ડબ્બો બહાર મૂકવાનો વારો છે?', en: 'Bin truck comes tomorrow morning—blue recycling or brown garbage?' },
            a: [
              { t: { gu: 'બ્લુ રીસાયક્લિંગ! મેં કેલેન્ડરમાં ચેક કરેલું—હું મૂકી દઉં?', en: 'Blue recycling! Checked the schedule—want me to roll it out?' }, bond: 14, mood: 5, next: 'b' },
              { t: { gu: 'બંને મૂકી દો ને, જે ખાલી થાય એ સારું!', en: 'Roll out both bins and let fate pick!' }, bond: 6, mood: 5, next: 'c' },
              { t: { gu: 'મને શું ખબર, બધા ઘરમાં રહે છે તો બીજું કોઈ મૂકશે.', en: 'No idea, someone else can figure it out.' }, bond: -10, reply: { gu: 'બસ બધા બીજા પર જ ઢોળે છે...', en: 'Yeah everyone always assumes someone else...' } }
            ]
          },
          b: {
            say: { gu: 'દિલ ખુશ કરી દીધું! તને ઘરના હિસાબમાં કોઈ નવું ટૂલ વાપરવું ગમશે?', en: 'You actually checked! Should we try a new bill-splitting app?' },
            a: [
              { t: { gu: 'તારી સ્પ્રેડશીટ જ બેસ્ટ છે યાર, એમાં કોઈ ભૂલ નથી હોતી.', en: 'Your spreadsheet is already foolproof, keep it!' }, bond: 14, mood: 6, reply: { gu: 'થેન્ક્સ બકા, આ જ વાત સાંભળવી હતી!', en: 'Finally someone respects the spreadsheet! Thanks!' } },
              { t: { gu: 'ગમે તે વાપર, બસ પાઈ-પાઈનો હિસાબ ક્લિયર રહેવો જોઈએ.', en: 'Any app works, just keep every dollar transparent.' }, bond: 8, mood: 4, reply: { gu: '૧૦૦% ક્લિયર જ રહેશે! ગુડ નાઈટ!', en: '100% crystal clear always! Good night!' } },
              { t: { gu: 'એપના પૈસા ન બગાડતા, કાગળ પર લખો.', en: 'Do not pay for apps, use scrap paper.' }, bond: -6, reply: { gu: 'સ્પ્રેડશીટ ફ્રી જ છે ભઈ!', en: 'Spreadsheets are free anyway, buddy!' } }
            ]
          },
          c: {
            say: { gu: 'હાહા, તો બરફમાંથી ડબ્બો કોણ ખેંચી લાવશે કાલે સાંજે?', en: 'Haha, and who is digging the uncollected bin out of the snowdrift?' },
            a: [
              { t: { gu: 'હું અને તું સાથે લાવીશું—અડધું અડધું કામ!', en: 'You and me together—half the weight, zero hassle!' }, bond: 12, mood: 5, reply: { gu: 'ચાલશે, ટીમવર્ક બેસ્ટ છે!', en: 'Deal, teamwork makes it painless!' } },
              { t: { gu: 'જે જલ્દી ઘરે આવે એ ડબ્બો અંદર લાવે—નવો નિયમ!', en: 'First person home rolls it back—new house rule!' }, bond: 8, mood: 5, reply: { gu: 'ઓકે, રફ આઈડિયા મસ્ત છે!', en: 'Okay, fair house rule!' } },
              { t: { gu: 'પવન પોતે જ ખસેડી દેશે ચિંતા ન કર.', en: 'Prairie wind will blow it up the driveway anyway.' }, bond: -8, reply: { gu: 'એટલે તો પાડોશીઓ પાસેથી શોધવા જવું પડે છે!', en: 'Yeah three doors down in a blizzard!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'હીટર ૨૪ પર કોણે સેટ કર્યું? આપણું ગેસ બિલ આ વખતે ફાટી જશે!', en: 'Who cranked the thermostat to 24C? Our gas bill is gonna explode!' },
            a: [
              { t: { gu: 'સોરી, સવારમાં બહુ ઠંડી હતી એટલે મેં કર્યું—હવે ૨૦ કરી દઉં.', en: 'My bad, froze this morning—dropping it back to 20C now.' }, bond: 10, mood: 4, next: 'b' },
              { t: { gu: 'ઘરમાં આપણે ટ્રોપિકલ વડોદરા સિમ્યુલેશન ચલાવીએ છીએ!', en: 'Just running a Vadodara tropical summer simulation indoors!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'ઠંડી લાગે તો વધારું જ ને, બિલમાં ભાગ તો આપું છું.', en: 'I pay my share, I will run the heat how I want.' }, bond: -12, reply: { gu: 'પછી $200 આવે ત્યારે આંખો પહોળી ન કરતો.', en: 'Fine, do not blink when the $200 bill drops.' } }
            ]
          },
          b: {
            say: { gu: 'સમજી ગયો! ગરમ રહેવા થોડા મોટા સ્વેટર લાવ્યા—એક લેશો?', en: 'Fair enough! Grabbed heavy fleece socks on sale—want a pair?' },
            a: [
              { t: { gu: 'હા ભાઈ, ગેસ પણ બચશે અને પગ પણ ગરમ રહેશે!', en: 'Yes please, saves gas and saves my toes!' }, bond: 12, mood: 6, reply: { gu: 'આ લે, મસ્ત ગરમ મોજાં! સ્માર્ટ બચત!', en: 'Here ya go, warm toes and lower bills!' } },
              { t: { gu: 'લાવ, એની ઉપર હું જાડું ધાબળું પણ ઓઢીશ!', en: 'Hand them over, pairing them with triple blankets!' }, bond: 8, mood: 5, reply: { gu: 'બસ એ જ રસ્તો છે! શાબાશ!', en: 'Now you are thinking like a local!' } },
              { t: { gu: 'ના, મારી પાસે ઘણા છે.', en: 'Nah, I have plenty.' }, bond: -4, reply: { gu: 'ઓકે, કોઈ વાંધો નહીં.', en: 'All good, spare pair stays in the closet.' } }
            ]
          },
          c: {
            say: { gu: 'હાહા, તો સમર સિમ્યુલેશનમાં નાળિયેર પાણી પણ વહેંચીશ કે શું?', en: 'Haha, does your summer simulation include handing out coconuts?' },
            a: [
              { t: { gu: 'લીંબુ શરબત બનાવી આપું—અડધો વડોદરા ફીલ આવી જશે!', en: 'I can whip up chilled nimbu pani—instant Gujarat vibes!' }, bond: 12, mood: 6, reply: { gu: 'ડીલ! શરબત અને ૨૦ ડીગ્રી હીટર, ડબલ વિન!', en: 'Deal! Lemonade plus 20C thermostat, double win!' } },
              { t: { gu: 'ફક્ત શોર્ટ્સમાં ફરીને ગરમીનો અહેસાસ કરીએ!', en: 'Just wearing shorts indoors is half the battle!' }, bond: 8, mood: 5, reply: { gu: 'હાહા બિલ ઓછું આવે તો શોર્ટ્સ પણ ચાલે!', en: 'Haha whatever saves the gas bill works!' } },
              { t: { gu: 'બસ ગેસ ચાલુ રાખ, બિલની ચિંતા છોડ.', en: 'Just leave the heat high, forget the bill.' }, bond: -8, reply: { gu: 'તારું ખિસ્સું ભારે લાગે છે આજે!', en: 'Must be nice having endless cash!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'આપણા ફ્રિજમાં ત્રણ બોટલ કેચઅપ છે—નવી ખરીદી કરતા પહેલા ચેક કરીશ?', en: 'We have three half-used ketchup bottles—can you check the fridge before shopping?' },
            a: [
              { t: { gu: 'પાક્કું! નીકળતા પહેલા ફ્રિજનો ફોટો પાડીને જ જઈશ.', en: 'Deal! I will snap a fridge photo before every grocery run.' }, bond: 12, mood: 5, next: 'b' },
              { t: { gu: 'કેચઅપનો સ્વિમિંગ પૂલ બનાવીએ સમોસા માટે!', en: 'We are building a ketchup reserve for emergency samosas!' }, bond: 6, mood: 6, next: 'c' },
              { t: { gu: 'ત્રણ બોટલથી શું નુકસાન થયું? આટલી કચકચ ન કર.', en: 'Who cares about three bottles, stop micromanaging.' }, bond: -12, reply: { gu: 'જગ્યા બચાવવી પડે ને ભાઈ, ફ્રિજ નાનું છે!', en: 'Fridge space is tiny, man!' } }
            ]
          },
          b: {
            say: { gu: 'ફોટો આઈડિયા મસ્ત છે! આ વિકેન્ડ ડીપ-ક્લીન કરવા ૧ કલાક કાઢીશ?', en: 'Fridge photo is genius! Spare one hour Saturday for a quick house clean?' },
            a: [
              { t: { gu: 'હા બકા, મ્યુઝિક ચલાવીને આખું ઘર ચમકાવી દઈએ!', en: 'Count me in, crank up music and knock it out fast!' }, bond: 14, mood: 6, reply: { gu: 'પરફેક્ટ! શનિવારે સવારે ૧૦ વાગ્યે!', en: 'Perfect! Saturday 10 AM sharp!' } },
              { t: { gu: 'બાથરૂમ હું સાફ કરીશ, ફર્શ પર તું પોતું મારજે!', en: 'I will scrub the sink, you handle the broom!' }, bond: 10, mood: 4, reply: { gu: 'ડીલ ડન! સુપર ટીમ!', en: 'Deal done! Dream team!' } },
              { t: { gu: 'શનિવારે ઊંઘવું છે, મારાથી નહીં થાય.', en: 'Sleeping in Saturday, do it without me.' }, bond: -10, reply: { gu: 'બસ પછી હું એકલો જ ઘસતો રહીશ...', en: 'Right, guess I am scrubbing solo again...' } }
            ]
          },
          c: {
            say: { gu: 'હાહા, તો સમોસા સાથે લીલી કે આમલીની ચટણી પણ લાવવી છે ને?', en: 'Haha, should I add tamarind chutney to the emergency reserve list?' },
            a: [
              { t: { gu: 'લીલી ફુદીનાની ચટણી! હું ઘરે બનાવીશ—મિક્સર રેડી રાખ!', en: 'Fresh mint chutney! I will blend it myself—prep the jar!' }, bond: 14, mood: 6, reply: { gu: 'બસ હવે ગરમાગરમ સમોસાની જ રાહ છે!', en: 'Now we just need piping hot samosas!' } },
              { t: { gu: 'હા બંને! થેપલા સાથેય જામી જશે!', en: 'Both! Goes great with breakfast theplas too!' }, bond: 10, mood: 5, reply: { gu: 'ફ્રિજમાં જગ્યા બનાવી દીધી તારા માટે!', en: 'Cleared a shelf just for chutney jars!' } },
              { t: { gu: 'ના, કેચઅપથી જ ચલાવી લઈશું.', en: 'Nah, ketchup is fine for everything.' }, bond: -4, reply: { gu: 'ચટણી વગર સમોસું? દુઃખ થયું!', en: 'Samosas with plain ketchup? Sacrilege!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'આ રવિવારે ઘરમાં બધા માટે સ્પેશિયલ લંચ રાખ્યું છે—કંઈ મદદ કરીશ?', en: 'Planning a big house lunch Sunday—can you help with prep?' },
            a: [
              { t: { gu: 'હા યાર, ડુંગળી-ટામેટાં હું કાપી દઈશ અને સલાડ બનાવીશ!', en: 'For sure, I will chop onions, tomatoes, and toss the salad!' }, bond: 12, mood: 5, next: 'b' },
              { t: { gu: 'હું સ્પીકર પર ગરબા વગાડીને શેફનું મનોરંજન કરીશ!', en: 'I will DJ upbeat garba tracks to boost chef morale!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'ખાવા માટે બોલાવજે, રસોડામાં ભીડ નથી કરવી.', en: 'Call me when food hits the table, no crowd in the kitchen.' }, bond: -10, reply: { gu: 'બરાબર, મોટા લાટસાહેબ આવી ગયા!', en: 'Alright, royal guest has spoken!' } }
            ]
          },
          b: {
            say: { gu: 'બેસ્ટ! મીઠાઈમાં શું રાખીએ—ગાજરનો હલવો કે ફ્રૂટ કસ્ટર્ડ?', en: 'Awesome! Dessert pick: warm carrot halwa or chilled fruit custard?' },
            a: [
              { t: { gu: 'બહાર સ્નો છે એટલે ગરમ ગાજરનો હલવો જ જામે!', en: 'Snow outside calls for steaming carrot halwa!' }, bond: 12, mood: 6, reply: { gu: 'એકદમ સાચી પસંદ! ગાજર લઈ આવીશ!', en: 'Right choice! Grabbing fresh carrots!' } },
              { t: { gu: 'કસ્ટર્ડમાં ગરમ ગુલાબજાંબુ—નવું ફ્યુઝન!', en: 'Hot gulab jamun over custard—legendary combo!' }, bond: 10, mood: 6, reply: { gu: 'ઓહો, મોઢામાં પાણી લાવી દીધું!', en: 'Whoa, mouth watering already!' } },
              { t: { gu: 'મીઠાઈ રહેવા દે, ખર્ચો વધશે.', en: 'Skip dessert, save the cash.' }, bond: -4, reply: { gu: 'ક્યારેક ઉજવણી તો બને છે ભાઈ!', en: 'Live a little on Sunday, man!' } }
            ]
          },
          c: {
            say: { gu: 'હાહા, તો ડીજે સાહેબ બટાકાની છાલ પણ ઉતારશે ને તાલ પર?', en: 'Haha, will DJ Jigo also peel potatoes on beat?' },
            a: [
              { t: { gu: 'ચોક્કસ! ફુલ સ્પીડમાં બટાકા છોલી દઈશ!', en: 'You bet! Peeling spuds at 120 beats per minute!' }, bond: 12, mood: 6, reply: { gu: 'સોલિડ! સવારે ૧૧ વાગ્યે રસોડામાં રિપોર્ટ કરજે!', en: 'Solid! Report to the kitchen at 11 AM!' } },
              { t: { gu: 'હું ચમચી વગાડીને મ્યુઝિક અને વઘાર બંને સંભાળીશ!', en: 'I will drum on steel plates and stir the curry!' }, bond: 10, mood: 6, reply: { gu: 'હાહા આખો મહોલ્લો તાળી પાડશે!', en: 'Haha whole block will clap along!' } },
              { t: { gu: 'ડીજે મજૂરી ન કરે ભાઈ, સમજજે.', en: 'DJs do not do prep work, man.' }, bond: -8, reply: { gu: 'તો ખાલી જમવા ટાઈમે મ્યુઝિક વગાડજે!', en: 'Fine, stick to dinner background tracks!' } }
            ]
          }
        }
      }
    ],
    texts: [
      { gu: 'રિમાઈન્ડર: કાલે વાઈફાઈ બિલનો છેલ્લો દિવસ છે, શેર મોકલજે.', en: 'Reminder: wifi bill due tomorrow, send your share.' },
      { gu: 'ફ્રિજમાં તાજું દૂધ અને બ્રેડ મૂક્યા છે, પહેલા તારીખ ચેક કરજે.', en: 'Fresh milk and bread in the fridge—use the older loaf first.' },
      { gu: 'ઘરમાં ડિશ સોપ પતી ગયો છે, રસ્તામાં મળે તો લેતો આવજે.', en: 'Out of dish soap at home—grab a bottle if you pass a store.' },
      { gu: 'શનિવારે સાફસફાઈનો સ્લોટ ૧૧ વાગ્યાનો રાખ્યો છે, રેડી રહેજે.', en: 'House cleanup slot locked for Saturday 11 AM, be ready.' },
      { gu: 'આજના લંચનું બોક્સ ગરમ કરી લેજે, અંદર પનીર શાક છે.', en: 'Warm up your lunch tin, packed paneer curry for you.' },
      { gu: 'કોઈએ રસોડાની લાઈટ આખી રાત ચાલુ રાખેલી—ધ્યાન રાખો બધા!', en: 'Someone left the kitchen light on all night—watch the switch!' },
      { gu: 'હિસાબની શીટ અપડેટ કરી દીધી છે, તારો બેલેન્સ બરાબર છે.', en: 'Updated the expense sheet, your balance is all squared up.' },
      { gu: 'સાંજે ૭ વાગ્યે બધા સાથે જમીશું, મોડું થાય તો કહી દેજે.', en: 'House dinner at 7 PM sharp, text if you are stuck out.' }
    ],
    textback: [
      { gu: 'નોટ કરી લીધું! થેન્ક્સ જણાવવા બદલ.', en: 'Noted in the sheet! Thanks for the heads-up.' },
      { gu: 'પરફેક્ટ, સાંજે ઘરે મળીને ફાઈનલ કરીએ.', en: 'Perfect, we will finalize when you get back.' },
      { gu: 'શાબાશ, બિલની રસીદ સાચવીને રાખજે.', en: 'Nice job, hold onto the receipt.' },
      { gu: 'અરે વાહ, તું તો ધીમે ધીમે પ્રો બની ગયો!', en: 'Whoa, look at you turning super organized!' },
      { gu: 'ઓકે ડન, જમવાનું ગરમ જ રાખીશ.', en: 'All set, keeping your plate warm.' },
      { gu: 'કોઈ વાંધો નહીં, કાલના લિસ્ટમાં ઉમેરી દઈશ.', en: 'No problem, adding it to tomorrow’s list.' }
    ]
  },

  gym: {
    vibe: {
      gu: 'જીમ અને ગાડીનો દીવાનો—પ્રોટીન શેક, વિન્ટર ટાયર અને બોડી બિલ્ડિંગનો ક્રેઝી દોસ્ત.',
      en: 'Gym and car buff—lives on protein shakes, horsepower specs, and snow-tire grip.'
    },
    pickup: [
      { gu: 'યો બ્રો! શું ચાલે છે? વજન ઉઠાવવા જવું છે કે ડ્રાઈવ પર?', en: 'Yo bro! Hitting heavy iron or going for a spin?' },
      { gu: 'બોલ ચીતા! ગાડીનો અવાજ તો બરાબર આવે છે ને?', en: 'Speak up, champ! Engine sounding clean today?' },
      { gu: 'હેય ભાઈ! પ્રિ-વર્કઆઉટ ચાલુ છે, સ્પીડથી બોલજે!', en: 'Hey man! Pre-workout just kicked in, talk fast!' },
      { gu: 'વોટ્સ અપ બડી! કેટલા પુશ-અપ્સ માર્યા આજે?', en: 'What is good buddy! How many push-ups today?' }
    ],
    video: [
      { gu: 'ઓય! બાયસેપ્સ ચેક કર, મસ્ત પંપ આવ્યો છે ને?!', en: 'Yo check this bicep pump—looking massive or what?!' },
      { gu: 'હેય બ્રો, કેમેરો થોડો દૂર રાખ—બેબી પ્રિન્ટ્સ ન દેખાડ!', en: 'Bro zoom out, I am flexing my winter gains!' },
      { gu: 'ગાડીનો બમ્પર સાફ કરીને બેઠો છું—જુઓ કેવી ચમકે છે!', en: 'Just waxed the bumper in the garage—shine check!' },
      { gu: 'ફેસટાઈમ મસ્ત છે પણ પહેલા બોલ: પ્રોટીન લીધું કે નહીં?', en: 'Great video quality—first tell me, did you hit your protein?' }
    ],
    cold: [
      { gu: 'મારા ડમ્બેલને અડતો નહીં ભાઈ, મૂડ ખરાબ છે આજે.', en: 'Stay away from my dumbbells today, mood is off.' },
      { gu: 'ગાડીની ચાવી હવે ભીખ માંગે તોય નહીં આપું.', en: 'Not handing over the car keys after that stunt.' },
      { gu: 'કાર્ડિયો કર જા, મારી સાથે વાત કરવાની જરૂર નથી.', en: 'Go run laps, we are not talking right now.' }
    ],
    bye: [
      { gu: 'મોટા બનતા રહેજો ભાઈ! બૂમ બૂમ બાય!', en: 'Stay swole and drive smooth! Catch ya!' },
      { gu: 'ચલ બ્રો, ટાયર પ્રેશર ચેક રાખજે! લેટર!', en: 'Later bro, keep those winter tires pumped!' },
      { gu: 'ફુલ પાવરમાં રહેજે! મળીએ જીમમાં!', en: 'Keep that energy high! See you at the rack!' }
    ],
    at: {
      home: [
        { gu: 'ઘરમાં ગેરેજની અંદર ગાડીનું ઓઈલ લેવલ ચેક કરું છું.', en: 'In the garage checking engine oil and wiper fluid.' },
        { gu: 'સોફા પર બેસીને આગામી કાર રેસની ક્લિપ જોઉં છું.', en: 'On the couch watching winter rally highlights.' },
        { gu: 'ઘરમાં પ્રોટીન પેનકેક બનાવું છું, સ્મેલ તો મસ્ત આવે છે!', en: 'Flipping protein pancakes at home right now!' },
        { gu: 'લંજ મારતો મારતો ઘર સાફ કરું છું—ડબલ ફાયદો!', en: 'Doing walking lunges across the hallway—double gains!' }
      ],
      sleep: [
        { gu: 'મસલ્સ રિકવરી માટે ૯ કલાક ઊંઘ ચાલે છે... શશશ...', en: 'Muscle recovery sleep cycle active... zzz...' },
        { gu: 'કાલે સવારે ડેડલિફ્ટ છે બ્રો... ઊંઘવા દે...', en: 'Heavy deadlifts at 6 AM bro... let me sleep...' }
      ],
      work: [
        { gu: 'સિક્યુરિટી ગેટ પર ડ્યુટી ચાલે છે, કડક લુકમાં છું!', en: 'On security shift looking huge by the front gate!' },
        { gu: 'વર્કશોપમાં ટાયર બદલવામાં મદદ કરું છું.', en: 'At the shop swapping winter tires onto rims.' },
        { gu: 'શિફ્ટ ચાલુ છે બ્રો, બ્રેકમાં શેક પીને કોલ કરું.', en: 'Mid-shift right now, calling after my shake.' }
      ],
      gym: [
        { gu: 'બેન્ચ પ્રેસ પર નવો રેકોર્ડ તોડવાની તૈયારીમાં છું!', en: 'About to crush a brand-new bench press PR!' },
        { gu: 'સ્ક્વોટ રેક પર છું, પગ આગ પકડી રહ્યા છે!', en: 'Locked in the squat rack, legs are on fire!' }
      ],
      uni: [
        { gu: 'સ્પોર્ટ્સ મેનેજમેન્ટની ક્લાસમાં બેઠો છું—બહુ ઊંઘ આવે છે.', en: 'Sitting in sports management class trying not to yawn.' },
        { gu: 'કેમ્પસ ટ્રેક પર ૧૦ રાઉન્ડ દોડવા જઈ રહ્યો છું.', en: 'At the campus indoor track knocking out ten laps.' },
        { gu: 'જીમ સાયન્સની બુક વાંચું છું, થોડા ડાયાગ્રામ મસ્ત છે.', en: 'Studying kinesiology notes between protein snacks.' }
      ],
      food: [
        { gu: 'એક કિલો પનીર અને બાફેલા ચણા ઉડાવી રહ્યો છું!', en: 'Demolishing a giant bowl of paneer and chickpeas!' },
        { gu: 'ડબલ ચીઝ વગરનું હેલ્ધી ઓમલેટ ખાઈ રહ્યો છું.', en: 'Eating a six-egg white omelette, pure fuel!' },
        { gu: 'શેકરમાં કેળા-બદામનો શેક ઘૂમે છે, મસ્ત ટેસ્ટ!', en: 'Blending peanut-banana shake right now!' }
      ],
      drive: [
        { gu: 'રિંગ રોડ પર ગાડીની સ્મૂધ ટેસ્ટ ડ્રાઈવ લઉં છું.', en: 'Cruising Ring Road testing out the new brake pads.' },
        { gu: 'કાર વોશમાં મીઠું ધોવડાવવા જઈ રહ્યો છું.', en: 'Driving to the car wash to blast off road salt.' },
        { gu: 'હમણાં જ પાર્કિંગમાં આવ્યો, ગાડી ગરમ થવા દઉં છું.', en: 'Just pulled out, letting the engine warm up first.' }
      ],
      out: [
        { gu: 'સ્પોર્ટ્સ શોપમાં નવા ગ્લોવ્ઝ જોવા આવ્યો છું.', en: 'At the gear shop checking out heavy lifting straps.' },
        { gu: 'પાર્કિંગ લોટમાં કારના શોક-અપ્સ ચેક કરું છું.', en: 'Outside inspecting tire tread depth in the lot.' },
        { gu: 'બહાર દોડીને વોર્મ-અપ કરું છું, -૨૫ કંઈ નથી!', en: 'Jogging down the block—minus 25 is light cardio!' }
      ]
    },
    talks: [
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'બ્રો, આજનું જીમ સેશન મિસ કરવું છે કે મારી સાથે ચેસ્ટ-ડે મારવો છે?', en: 'Bro, skipping today or hitting chest day with me at 6?' },
            a: [
              { t: { gu: 'ચાલ આવી ગયો! તારી જોડે સ્પોટિંગ કરીશ, રેકોર્ડ તોડાવીશ!', en: 'Count me in! I will spot your heaviest set!' }, bond: 14, mood: 6, next: 'b' },
              { t: { gu: 'મારું ચેસ્ટ-ડે તો પનીર ભુરજી ઉઠાવવામાં જ થઈ જાય છે!', en: 'My chest workout is lifting heavy plates of paneer!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'રોજ લોખંડ ઊંચકીને શું મળશે, આરામ કર ને.', en: 'Lifting iron every day is pointless, chill out.' }, bond: -12, reply: { gu: 'આયર્ન નહીં સમજે તું બકા, ચાલ હું એકલો ગયો!', en: 'You would not understand the grind, going solo!' } }
            ]
          },
          b: {
            say: { gu: 'બૂમ! અને જીમ પછી પ્રોટીન શેકમાં કેળું નાખવું છે કે પીનટ બટર?', en: 'Boom! Post-workout shake: banana or extra peanut butter?' },
            a: [
              { t: { gu: 'બંને નાખ બ્રો, સાથે થોડી કોફી—ટેસ્ટ જબરદસ્ત આવશે!', en: 'Both bro, plus a splash of espresso—unreal flavour!' }, bond: 12, mood: 6, reply: { gu: 'માસ્ટર શેફ! જીમમાં ધમાલ મચાવી દઈએ!', en: 'Shake master! Let us crush this session!' } },
              { t: { gu: 'પીનટ બટર બેસ્ટ, એનર્જી ફુલ રહે!', en: 'Peanut butter all the way, pure winter fuel!' }, bond: 10, mood: 4, reply: { gu: 'ડન! શેકર રેડી રાખ!', en: 'Done! Get your shaker bottle ready!' } },
              { t: { gu: 'હું શેક નથી પીતો, ચા પીશ.', en: 'Skip the shake, I want regular chai.' }, bond: -4, reply: { gu: 'ચાલશે, ચામાં પ્રોટીન સ્કૂપ નહીં નાખું પ્રોમિસ!', en: 'Fair, promise I will not scoop whey into your chai!' } }
            ]
          },
          c: {
            say: { gu: 'હાહા, તો ચાલ ઓછામાં ઓછું ગાડી પરથી બરફ ખોતરવામાં મદદ કર—કસરત જ છે!', en: 'Haha fine, help scrape ice off the windshield—counts as arms!' },
            a: [
              { t: { gu: 'લાવ સ્ક્રેપર, બે મિનિટમાં કાચ અરીસા જેવો કરી દઉં!', en: 'Pass the scraper, mirror-clear in two minutes!' }, bond: 12, mood: 5, reply: { gu: 'ઓય શાબાશ બ્રો! હાથમાં જોર તો છે!', en: 'Yes bro! Look at that forearm power!' } },
              { t: { gu: 'ગરમ ચા છાંટવી નથી ને કાચ પર? ખાલી મજાક હો!', en: 'Nobody pour boiling chai on glass—kidding, scraping now!' }, bond: 8, mood: 6, reply: { gu: 'અરે બાપ રે, કાચ ફૂટી જાય! થેન્ક્સ મદદ માટે!', en: 'Whoa never boiling water! Thanks for helping!' } },
              { t: { gu: 'તારી ગાડી તું જાતે સાફ કર ભાઈ.', en: 'Your car, your ice—scrape it yourself.' }, bond: -10, reply: { gu: 'ઓકે, પછી લિફ્ટ ન માંગતો બસ!', en: 'Cool, do not ask for a ride when it snows!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'ગાડીમાં વિન્ટર ટાયર ચડાવવાના છે—સ્નો ગ્રિપ કે ઓલ-સીઝન ચલાવું?', en: 'Swapping tires today—dedicated studded snows or all-seasons?' },
            a: [
              { t: { gu: '૧૦૦% વિન્ટર ટાયર બ્રો, રેજાઈનાના બરફ સામે રિસ્ક ન લેવાય!', en: 'Full winter tires bro, never gamble with Regina ice!' }, bond: 12, mood: 4, next: 'b' },
              { t: { gu: 'ટ્રેક્ટરના ટાયર લગાવી દે, સીધો સ્નોબેંક પરથી ચડી જઈશું!', en: 'Slap tractor tires on and drive straight over snowbanks!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'ખોટો ખર્ચો ન કર, જૂના ટાયર ચાલી જશે.', en: 'Waste of cash, bald old tires are fine.' }, bond: -12, reply: { gu: 'અલ્યા બ્રેક નહીં વાગે તો દિવાલમાં ઘૂસીશું!', en: 'Bald tires in January? Asking for a fender bender!' } }
            ]
          },
          b: {
            say: { gu: 'રાઈટ! જૂના ટાયર ભોંયરામાં મૂકવા છે—હાથ લગાવશે કે ચા પીશે?', en: 'Smart call! Help me haul the old set to the basement?' },
            a: [
              { t: { gu: 'ચાલ ઉપાડીએ, બાયસેપ્સની કસરત મફતમાં!', en: 'Let us lift them, free bicep curls!' }, bond: 14, mood: 6, reply: { gu: 'બોડીબિલ્ડર બની ગયો તું તો! થેન્ક્સ બ્રો!', en: 'Look at that hustle! Appreciate it, bro!' } },
              { t: { gu: 'તું ઉપાડ, હું દરવાજો પકડીને કોચિંગ આપીશ!', en: 'You carry, I will hold the door and shout motivation!' }, bond: 6, mood: 5, reply: { gu: 'હાહા આળસુ કોચ! ચાલ દરવાજો ખોલ.', en: 'Haha lazy coach! Hold that door wide.' } },
              { t: { gu: 'મારા કપડા ગંદા થશે, સોરી.', en: 'Gonna smudge my jacket, pass.' }, bond: -10, reply: { gu: 'માત્ર ૩૦ સેકન્ડનું કામ હતું યાર.', en: 'It was thirty seconds of work, man.' } }
            ]
          },
          c: {
            say: { gu: 'હાહા, તો માઈલેજ બરબાદ થશે એના પૈસા કોણ આપશે?', en: 'Haha, and who is paying the gas bill for monster tractor tires?' },
            a: [
              { t: { gu: 'આપણે પાંચ બ્લોક ધક્કા મારીને ચલાવીશું—મફત લેગ-ડે!', en: 'We will push it half the block—free leg day workout!' }, bond: 12, mood: 6, reply: { gu: 'ઓય લેગ-ડે આઈડિયા મસ્ત છે! બૂમ!', en: 'Yo free leg day is elite! Boom!' } },
              { t: { gu: 'ચાલો નોર્મલ વિન્ટર ટાયર જ નાખીએ, હું મદદ કરું છું!', en: 'Alright stick to normal snow tires, I will help swap them!' }, bond: 10, mood: 5, reply: { gu: 'સોલિડ બ્રો, લાવ જેક લઈ આવ!', en: 'Solid bro, grab the tire jack!' } },
              { t: { gu: 'તારી ગાડી છે, તું સમજી લેજે.', en: 'Your ride, your gas bill.' }, bond: -6, reply: { gu: 'ઓકે, નોર્મલ ટાયર જ બેસ્ટ.', en: 'Fair, regular winter rubber it is.' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'ડ્રીમ કાર લેવી હોય તો કઈ પસંદ કરું—પાવરફુલ મસલ કાર કે ૪x૪ ટ્રક?', en: 'Dream ride pick: roaring muscle car or lifted 4x4 truck?' },
            a: [
              { t: { gu: 'સસ્કેચવન માટે ૪x૪ ટ્રક બેસ્ટ, કોઈ બરફ રોકી ન શકે!', en: 'For Saskatchewan winters, 4x4 truck—unstoppable anywhere!' }, bond: 12, mood: 5, next: 'b' },
              { t: { gu: 'જો મસલ કારના છાપરા પર ચાનો કેરીયર લાગે તો મસલ કાર!', en: 'Muscle car, if we mount a chai thermos rack on the hood!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'બંને પેટ્રોલ પીનારા રાક્ષસ છે, સાયકલ સારી.', en: 'Both guzzle gas like monsters, get a bicycle.' }, bond: -10, reply: { gu: '-૩૫માં સાયકલ ચલાવીને બતાવજે પહેલા!', en: 'Try pedaling in -35C first, buddy!' } }
            ]
          },
          b: {
            say: { gu: 'એક્ઝેક્ટલી! અને પેસેન્જર સીટ પર બ્લૂટૂથ કંટ્રોલ કોની પાસે રહેશે?', en: 'Facts! And who gets aux-cord control on road trips?' },
            a: [
              { t: { gu: 'ડ્રાઈવરની મરજી, હું તો પાછળથી તાળી પાડીશ!', en: 'Driver picks the playlist, I am hypeman from passenger!' }, bond: 12, mood: 6, reply: { gu: 'બસ પાક્કી સીટ તારી નામ થઈ ગઈ!', en: 'Shotgun seat permanently reserved for you!' } },
              { t: { gu: 'પહેલા મારું ગરબા, પછી તારો જીમ-બેઝ ડ્રોપ!', en: 'One garba track, one heavy bass track—fair swap!' }, bond: 10, mood: 6, reply: { gu: 'ઓય ગરબા-રીમિક્સ પર બેન્ચ મારીશું!', en: 'Garba remix while cruising—legendary!' } },
              { t: { gu: 'બિલકુલ મારો કંટ્રોલ, તારી પ્લેલિસ્ટ ઘોંઘાટ છે.', en: 'Strictly me, your workout music hurts my ears.' }, bond: -10, reply: { gu: 'બેસ ત્યારે પાછળની સીટે બકા!', en: 'Back seat for you then, pal!' } }
            ]
          },
          c: {
            say: { gu: 'હાહા રેજાઈનાની પહેલી ચા-ટર્બો કાર! એમાં કલર કયો રાખીએ?', en: 'Haha Regina’s first chai-turbo coupe! What paint colour?' },
            a: [
              { t: { gu: 'કેસરી અને સફેદ પટ્ટા—દૂરથી જ ચમકે બરફમાં!', en: 'Bright saffron with white racing stripes—pops in snow!' }, bond: 12, mood: 6, reply: { gu: 'જોરદાર લુક આવશે! બૂમ બૂમ!', en: 'That paint job is gonna turn heads! Boom!' } },
              { t: { gu: 'માટી-ચા જેવો ગોલ્ડન બ્રાઉન, જેથી બધે સુગંધ આવે!', en: 'Masala-chai bronze—classy and smooth!' }, bond: 10, mood: 5, reply: { gu: 'ઓહ ચમકતો બ્રાઉન! સ્ટાઈલિશ!', en: 'Metallic chai bronze! Super sleek!' } },
              { t: { gu: 'જે સસ્તો મળે એ લગાવી દે.', en: 'Whichever paint is cheapest.' }, bond: -4, reply: { gu: 'મજા બગાડી દીધી બકા!', en: 'Way to kill the dream, buddy!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'વડોદરાના ફરસાણમાં પ્રોટીન વધારે કે મારા વે-શેકમાં?', en: 'Real talk: more gains in Vadodara snacks or my whey shake?' },
            a: [
              { t: { gu: 'મગની દાળના ખમણમાં ભરપૂર પ્રોટીન છે બકા—ટેસ્ટ સાથે તાકાત!', en: 'Lentil khaman packs real protein plus flavour, buddy!' }, bond: 12, mood: 5, next: 'b' },
              { t: { gu: 'સમોસા ઉઠાવવાથી હાથ મજબૂત થાય અને ખાવાથી દિલ!', en: 'Lifting heavy samosa boxes builds wrists and spirit!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'તારો પાવડર તો ચોક જેવો લાગે છે, ખાવાની મજા ન આવે.', en: 'Your chalky powder tastes like drywall dust.' }, bond: -12, reply: { gu: 'એક્સક્યુઝ મી! વેનીલા આઈસ-ક્રીમ ફ્લેવર છે આ!', en: 'Excuse me! This is gourmet vanilla swirl!' } }
            ]
          },
          b: {
            say: { gu: 'ઓહ મગના ખમણ! એક ચીટ-મીલમાં કેટલા ખાઈ શકાય?', en: 'Lentil khaman! How many pieces can I smash on cheat day?' },
            a: [
              { t: { gu: 'પાંચ-છ ટુકડા આરામથી, લીલી ચટણી સાથે!', en: 'Five or six easy with fresh green chutney!' }, bond: 10, mood: 5, reply: { gu: 'રવિવારે ખમણ-બેન્ચ-ડે જાહેર કર્યો!', en: 'Sunday declared official Khaman-and-Bench day!' } },
              { t: { gu: 'તારા જેવા હલ્ક માટે તો આખી પ્લેટ નાની પડે!', en: 'For a tank like you, one tray is barely warm-up!' }, bond: 12, mood: 6, reply: { gu: 'હાહા સમજી ગયો મારી તાકાત! થેન્ક્સ!', en: 'Haha you respect the appetite! Boom!' } },
              { t: { gu: 'બે થી વધારે ખાશે તો ફૂલી જશે.', en: 'More than two and you will bloat up.' }, bond: -6, reply: { gu: 'મારા એબ્સ આટલી જલ્દી નથી જતા બ્રો.', en: 'My abs do not vanish over two snacks, bro.' } }
            ]
          },
          c: {
            say: { gu: 'હાહા ચીટ-ડે ના બહાના માસ્ટર! બાય ધ વે, સમોસા ખાધા પછી શું કરવું?', en: 'Haha cheat-day king! What workout burns off three samosas best?' },
            a: [
              { t: { gu: 'ચાલીને ઘર સુધી આવવું અને ૨૦ સીડી ચડવી!', en: 'Walk home briskly and take the stairs two at a time!' }, bond: 12, mood: 5, reply: { gu: 'બેસ્ટ! કાલથી પગપાળા જ જઈશું!', en: 'Smart! Walking to the stall tomorrow!' } },
              { t: { gu: 'ખાલી હસો—હસવાથીય એબ્સની કસરત થાય છે બકા!', en: 'Just laugh harder—counts as an ab crunch!' }, bond: 8, mood: 6, reply: { gu: 'હાહા ચાલ તો હસીને જ સિક્સ-પેક બનાવીએ!', en: 'Haha six-pack via jokes, let us go!' } },
              { t: { gu: 'સુઈ જવાનું, કશું બાળવાની જરૂર નથી.', en: 'Take a nap, zero cardio needed.' }, bond: -4, reply: { gu: 'તો પછી શર્ટ ટાઈટ થઈ જશે બકા!', en: 'Careful, shirts shrink fast like that!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'સાંભળ, ગેરેજમાં પંચિંગ બેગ લટકાવવી છે—ઘરમાં કોઈ ના પાડશે?', en: 'Thinking of hanging a heavy punching bag in the garage—cool with you?' },
            a: [
              { t: { gu: 'જબરદસ્ત આઈડિયા! બધાનો ઠંડીનો ગુસ્સો ત્યાં ઉતરશે!', en: 'Sick idea! Best way to punch out winter stress!' }, bond: 14, mood: 6, next: 'b' },
              { t: { gu: 'બસ એના પર મારી ટોપી ન લટકાવી દેતો પ્રેક્ટિસ વખતે!', en: 'Just do not draw my face on it when I forget dishes!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'ઘરમાં ધમધમ અવાજ થશે, બિલકુલ ના.', en: 'Too noisy rattling the wall, hard no.' }, bond: -12, reply: { gu: 'ઠીક છે યાર, ખાલી સૂકો પૂછ્યું હતું.', en: 'Chill man, just asking nicely.' } }
            ]
          },
          b: {
            say: { gu: 'યસ! શનિવારે ફર્સ્ટ રાઉન્ડ તારા હાથે—ગ્લોવ્ઝ પહેરીશ ને?', en: 'Yes! You get first round Saturday—got wrist wraps?' },
            a: [
              { t: { gu: 'તારી પાસેથી બેઝિક પંચ શીખીશ—બહુ મજા આવશે!', en: 'Teach me a proper jab-cross—gonna be awesome!' }, bond: 12, mood: 6, reply: { gu: 'પાક્કું બ્રો! ચેમ્પિયન બનાવી દઈશ!', en: 'You got it bro! Training starts Saturday!' } },
              { t: { gu: 'સાવ સાદું મફલર બાંધીને બોક્સિંગ સ્ટાર બની જઈશ!', en: 'Wrap my hands in kitchen towels and go full champ!' }, bond: 8, mood: 6, reply: { gu: 'ના રે, મારા એક્સ્ટ્રા ગ્લોવ્ઝ આપું છું!', en: 'Nah man, borrow my spare gloves!' } },
              { t: { gu: 'જોઈશ, હાથ દુખે તો નથી મારવું.', en: 'Maybe, if my knuckles hurt I am out.' }, bond: -4, reply: { gu: 'કોઈ પ્રેશર નહીં, શેડો બોક્સિંગ કરજે.', en: 'No pressure, shadow-box anytime.' } }
            ]
          },
          c: {
            say: { gu: 'હાહા, તો ગેરેજમાં બેગ લગાવવા સ્ક્રૂ-ડ્રાઈવર ક્યાંથી લાવું?', en: 'Haha deal! Where did we store the heavy drill for the ceiling beam?' },
            a: [
              { t: { gu: 'હું પાડોશી પાસેથી બોરો કરી લાવું છું, ચિંતા ન કર!', en: 'I will borrow the stud finder from next door, easy!' }, bond: 12, mood: 5, reply: { gu: 'તું તો અસલી ટીમમેટ છે! થેન્ક્સ બ્રો!', en: 'Clutch teammate right here! Thanks bro!' } },
              { t: { gu: 'મેં ટૂલબોક્સમાં જ જોઈ હતી હમણાં, લાવી આપું!', en: 'Saw it in the red toolbox earlier—grabbing it now!' }, bond: 10, mood: 4, reply: { gu: 'બસ પાંચ મિનિટમાં બેગ હવામાં હશે!', en: 'Bag will be hanging in five minutes!' } },
              { t: { gu: 'મને શું ખબર, જાતે શોધી લે.', en: 'No clue, go search the shed.' }, bond: -6, reply: { gu: 'ચાલશે, હું શોધી કાઢું છું.', en: 'Fine, I will hunt it down.' } }
            ]
          }
        }
      }
    ],
    texts: [
      { gu: 'બ્રો જીમમાં આવું છે કે આળસ જીતી ગઈ આજે?', en: 'Bro hitting the gym or did the blanket win today?' },
      { gu: 'ગાડી બ્લોક હીટરમાં પ્લગ કરી દીધી છે, ટેન્શન નહીં.', en: 'Plugged the block heater in for you, cold start solved.' },
      { gu: 'રાસ્તેથી કેળા અને પીનટ બટર લેતો આવજે, શેક બનાવવો છે.', en: 'Grab bananas and peanut butter on your way, shake time.' },
      { gu: 'આજે નવો બેન્ચ પ્રેસ પીઆર માર્યો—બાયસેપ્સ ફાટું ફાટું થાય છે!', en: 'Crushed a new bench PR today—sleeves barely fit!' },
      { gu: 'ગેરેજનો દરવાજો બરાબર બંધ કરજે, ઠંડો પવન અંદર આવે છે.', en: 'Make sure the garage latch clicks shut, wind blows in.' },
      { gu: 'સંડે ક્રૂઝ પર નીકળવું છે? ગાડી ચમકાવીને રાખી છે.', en: 'Down for a Sunday cruise? Just washed off all the salt.' },
      { gu: 'પાણી પીધું ને બ્રો? ઠંડીમાં પણ હાઈડ્રેશન જરૂરી છે!', en: 'Drinking enough water bro? Cold weather still dries you out!' },
      { gu: 'નવા ટાયરનું પ્રેશર ચેક કરી લેજે, -૩૦માં ઘટી જાય છે.', en: 'Check tire PSI today, -30C drops pressure fast.' }
    ],
    textback: [
      { gu: 'બૂમ! એ જ ફિટનેસ એનર્જી જોઈએ!', en: 'Boom! That is the champion mindset!' },
      { gu: 'હાહા સોલિડ બ્રો! રસ્તા પર ધ્યાન રાખજે.', en: 'Haha solid bro! Drive safe out there.' },
      { gu: 'થેન્ક્સ મશીન! કાલે જીમમાં મળીએ.', en: 'Thanks beast! Catch you at the squat rack.' },
      { gu: 'પરફેક્ટ, પ્રિ-વર્કઆઉટ રેડી રાખું છું!', en: 'Perfect, mixing the pre-workout now!' },
      { gu: 'કોઈ વાંધો નહીં, કાલે ડબલ સેટ મારીશું.', en: 'All good, double sets tomorrow then.' },
      { gu: 'ઓય શાબાશ! મસલ ગેઈન્સ પાક્કા!', en: 'Respect! Major gains incoming!' }
    ]
  },

  coder: {
    vibe: {
      gu: 'રાતનો ઉજાગરો કરનાર—કોડિંગ, ક્રિકેટ સ્કોર અને અડધી રાતની ચાનો શોખીન.',
      en: 'Certified night owl—lives on dark mode, live cricket scores, and 2 AM ginger chai.'
    },
    pickup: [
      { gu: 'હેલ્લો... એક મિનિટ, કોડ કમ્પાઈલ થાય છે... હા બોલ!', en: 'Hello... hold on, build is compiling... okay go!' },
      { gu: 'ઓય જીગો! મેચ જોવે છે કે ખાલી બોર થયો?', en: 'Yo Jigo! Watching the score or just bored?' },
      { gu: 'શું થયું ભાઈ? વાઈફાઈ ગયું કે ચા ખૂટી?', en: 'What happened man? Did wifi drop or did we run out of tea?' },
      { gu: 'બોલ દોસ્ત, મારું કીબોર્ડ થોડી વાર આરામ પર છે.', en: 'Talk to me pal, giving my keyboard a two-minute rest.' }
    ],
    video: [
      { gu: 'લાઈટ બંધ છે ભાઈ, ડાર્ક-મોડમાં ખાલી ચશ્મા ચમકે છે મારા!', en: 'Room is pitch dark bro, only my glasses glow in dark mode!' },
      { gu: 'અરે રૂકો, બીજી સ્ક્રીન પર લાઈવ સ્કોર ચાલુ છે—બતાવું?', en: 'Wait, live cricket ticker is on monitor two—wanna see?' },
      { gu: 'આ ચાનો મગ જો, આજનો ચોથો કપ છે!', en: 'Peep this chai mug—cup number four since midnight!' },
      { gu: 'બેકગ્રાઉન્ડ બ્લર કર્યું છે, પાછળ વાયરોનું જંગલ છે!', en: 'Blurred my background—pure cable jungle behind me!' }
    ],
    cold: [
      { gu: 'અત્યારે મેં તને મ્યુટ પર મૂક્યો છે મારા મગજમાં.', en: 'Put your notifications on mute in my head right now.' },
      { gu: 'મારી ચા પૂરી કરી નાખી ને? જા હવે કોફી પી.', en: 'You finished the last ginger root, right? Go drink water.' },
      { gu: 'બગ ફિક્સ કરું છું, ફાલતુ વાતોનો ટાઈમ નથી.', en: 'Debugging right now, zero bandwidth for nonsense.' }
    ],
    bye: [
      { gu: 'ઓકે, પાછો કોડમાં ઘૂસું છું. બાય બકા!', en: 'Alright, diving back into VS Code. Later buddy!' },
      { gu: 'રાતે ચા પાર્ટી રાખીએ! સી યુ!', en: 'Late-night chai session tonight! Catch ya!' },
      { gu: 'પીંગ કરજે ફ્રી થાય એટલે. ટાટા!', en: 'Ping me when you are free. Peace!' }
    ],
    at: {
      home: [
        { gu: 'ઘરમાં ત્રણ સ્ક્રીન સામે બેસીને એપ ટેસ્ટ કરું છું.', en: 'At home running app tests across three monitors.' },
        { gu: 'ચા ઉકાળીને ક્રિકેટ હાઈલાઈટ્સનું રી-પ્લે જોઉં છું.', en: 'Boiling chai while rewatching yesterday’s final over.' },
        { gu: 'મારા રૂમમાં વાયર સરખા કરું છું, પૂછ નહીં કેટલા છે!', en: 'Untangling desk cables in my room, do not ask how many!' },
        { gu: 'સોફા પર લેપટોપ લઈને બેઠો છું, બહાર બહુ ઠંડી છે.', en: 'Laptop on my lap on the sofa, too cold to move.' }
      ],
      sleep: [
        { gu: 'સવારના ૧૧ વાગ્યા છે... મારી રાત હજી ચાલુ છે...', en: 'It is 11 AM... my night shift ended at dawn...' },
        { gu: 'બ્લોક-માર્ક મૂક્યું છે, બપોરે ઉઠીશ ભાઈ...', en: 'Brain in sleep mode, rebooting after noon...' }
      ],
      work: [
        { gu: 'રિમોટ વર્ક ચાલુ છે, ઝૂમ મીટિંગમાં માઈક મ્યુટ છે.', en: 'Working remote, mic muted on a long standup call.' },
        { gu: 'સર્વર લોગ ચેક કરું છું, કંઈક લાલ એરર દેખાઈ!', en: 'Scanning server logs—spotting a sneaky red bug!' },
        { gu: 'ક્લાયન્ટનો બગ ઉકેલું છું, બસ પાંચ મિનિટ.', en: 'Squashing a production bug right now, five mins.' }
      ],
      gym: [
        { gu: 'હાથના કાંડા અને પીઠ સીધી કરવા સ્ટ્રેચિંગ કરું છું.', en: 'Stretching wrists and back after twelve desk hours.' },
        { gu: 'જીમમાં સાયકલ ચલાવતા ચલાવતા પોડકાસ્ટ સાંભળું છું.', en: 'Pedaling the stationary bike listening to tech podcasts.' }
      ],
      uni: [
        { gu: 'કમ્પ્યુટર લેબમાં સર્વર રન થાય છે, બેઠો છું.', en: 'In the CS lab waiting for my build to finish.' },
        { gu: 'કેમ્પસ કેફેમાં ફ્રી વાઈફાઈ પર કોડ પુશ કરું છું.', en: 'Camping in the campus cafe riding free gigabit wifi.' },
        { gu: 'હેકાથોનની ટીમ સાથે પિઝા ખાઈને પ્લાન બનાવું છું.', en: 'Planning a weekend hackathon project with my team.' }
      ],
      food: [
        { gu: 'કીબોર્ડ પર ક્રમ્બ્સ ન પડે એમ ધીમેથી ખાખરા ખાઉં છું.', en: 'Carefully eating khakhra miles away from my keyboard.' },
        { gu: 'રાતનું ઠંડું સમોસું ગરમ કરીને મસ્ત ચા પીવું છું.', en: 'Reheating a samosa with fresh cardamom chai.' },
        { gu: 'મસાલા મેગીમાં ચીઝ નાખીને કોડર-સ્પેશિયલ બનાવ્યું છે!', en: 'Cooking cheesy masala noodles—classic late-night coder fuel!' }
      ],
      drive: [
        { gu: 'ઈલેક્ટ્રોનિક્સ સ્ટોર પરથી નવો માઉસ લેવા જાઉં છું.', en: 'Driving to pick up a silent mechanical mouse.' },
        { gu: 'ગાડીમાં ડેશબોર્ડની લાઈટ્સ જોઈને ટેક-રીવ્યૂ આપું છું.', en: 'In traffic rating this car’s dashboard UI.' },
        { gu: 'રાતનો નાસ્તો લેવા ડ્રાઈવ-થ્રુ લાઈનમાં છું.', en: 'Sitting in the drive-thru lane grabbing midnight snacks.' }
      ],
      out: [
        { gu: 'બહાર તાજી હવા ખાવા નીકળ્યો, આંખો સ્ક્રીનથી થાકી હતી.', en: 'Stepped outside to rest my eyes from screen glare.' },
        { gu: 'લાઈબ્રેરીની બાજુમાં બેન્ચ પર શાંતિથી બેઠો છું.', en: 'Sitting outside the library catching crisp air.' },
        { gu: 'ફોન ચાર્જિંગ કેબલ લેવા કોર્નર સ્ટોર આવ્યો છું.', en: 'At the corner store grabbing a braided USB cable.' }
      ]
    },
    talks: [
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'રાતના ૨ વાગ્યા છે—કોડમાં એરર પકડાતી નથી, બ્રેકમાં ચા બનાવું?', en: '2 AM and this bug refuses to die—break for ginger chai?' },
            a: [
              { t: { gu: 'હા યાર, હું આદુ છૂંદું છું—ચા પીને એરર આપમેળે દેખાશે!', en: 'Yes! I will crush the ginger—chai unlocks bug vision!' }, bond: 14, mood: 6, next: 'b' },
              { t: { gu: 'એક સેમિકોલન ભૂલી ગયો હશે બકા, ચા મૂક એટલે યાદ આવશે!', en: 'Bet you missed one semicolon—brew chai and watch it glow!' }, bond: 10, mood: 6, next: 'c' },
              { t: { gu: 'અત્યારે સુઈ જા, સવારમાં વાંદરાની જેમ સ્ક્રીન ન તાક.', en: 'Go to bed, staring at screens at 2 AM is dumb.' }, bond: -10, reply: { gu: 'સુઈ જઈશ તો સપનામાં એરર આવશે યાર!', en: 'If I sleep now, the bug haunts my dreams!' } }
            ]
          },
          b: {
            say: { gu: 'ચા પીતા મગજ ચાલ્યું—ચાલ ગેમિંગ આઈડિયા બોલ: રેજાઈના પર એપ બનાવીએ?', en: 'Chai worked! Pitch me a fun winter app idea for Regina!' },
            a: [
              { t: { gu: '"ચા-ટ્રેકર": નજીકમાં ગરમ ચા અને સમોસા ક્યાં મળે એ બતાવે!', en: '"ChaiRadar": maps the closest hot samosas and chai!' }, bond: 14, mood: 6, reply: { gu: 'ઓય મિલિયન ડોલર આઈડિયા! કોડ ચાલુ કરું!', en: 'Million-dollar app right there! Spinning up the repo!' } },
              { t: { gu: 'પાર્કિંગમાં જ્યાં બરફ ઓછો હોય એ જગ્યાનું મેપ!', en: 'Live map showing which street corners actually got plowed!' }, bond: 10, mood: 5, reply: { gu: 'આખું શહેર ડાઉનલોડ કરશે ભાઈ! સોલિડ!', en: 'Whole city would install that day one! Solid!' } },
              { t: { gu: 'કોઈ નવી એપની જરૂર નથી, બધું પહેલેથી છે.', en: 'Everything already exists, save your typing.' }, bond: -8, reply: { gu: 'તું ક્રિએટિવિટીનો દુશ્મન છે લ્યા!', en: 'Way to kill the 2 AM hype, man!' } }
            ]
          },
          c: {
            say: { gu: 'અરે સાચે જ એક કોમા ખોટો હતો! તારી પાસે કંઈ લકી ટ્રિક છે?', en: 'Whoa it actually was a missing comma! Got any other magic luck?' },
            a: [
              { t: { gu: 'બસ અડધી રાતે ભાઈને ચા પાવી, બધું સેટ થઈ જાય!', en: 'Always pour your roommate half a cup, instant good karma!' }, bond: 12, mood: 6, reply: { gu: 'હાહા તું આજીવન ફ્રી ચા-બડી બની ગયો!', en: 'Haha lifelong chai-partner status locked!' } },
              { t: { gu: 'જમણો હાથ કીબોર્ડ પર રાખી ગણેશજીનું નામ લે!', en: 'Tap Ctrl+S three times like a lucky charm!' }, bond: 8, mood: 5, reply: { gu: 'સાચી વાત, Ctrl+S જ જીવન છે!', en: 'Ctrl+S is the only religion in code!' } },
              { t: { gu: 'મારા વગર તારું કંઈ ચાલતું નથી, પૈસા આપ!', en: 'You owe me a debugging fee now, pay up!' }, bond: -8, reply: { gu: 'લે ચાના પૈસા કાપી લેજે બિલમાંથી!', en: 'Fine, bill me one cup of chai!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'આજે ટી-૨૦ મેચની સુપર ઓવર છે—કઈ ટીમ જીતશે બોલ!', en: 'T20 match down to a super over—who is taking it tonight?' },
            a: [
              { t: { gu: 'છેલ્લા બોલે સિક્સ લાગશે, ઇન્ડિયા પાક્કું જીતશે!', en: 'Last-ball sixer incoming—India takes it clean!' }, bond: 12, mood: 6, next: 'b' },
              { t: { gu: 'મારું દિલ ક્યારેય ખોટું નથી પડતું, પણ ટીવી સામે ડાન્સ પાક્કો!', en: 'Whoever wins, living-room celebration dance is guaranteed!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'ફિક્સ લાગે છે બધું, આ બધું બંધ કર ને.', en: 'Cricket feels scripted lately, turn it off.' }, bond: -14, reply: { gu: 'ઓય, ક્રિકેટની સામે આવું ન બોલ ભાઈ!', en: 'Whoa, never insult a super over in this room!' } }
            ]
          },
          b: {
            say: { gu: 'જીતી ગયા!! બોલ, વિનિંગ સ્નેક તરીકે શું લાવું?', en: 'THEY WON!! Victory snack time—what are we grabbing?' },
            a: [
              { t: { gu: 'ગરમ મસાલા-મેગી અને બે કપ અદરક ચા!', en: 'Steaming masala noodles and double ginger chai!' }, bond: 14, mood: 8, reply: { gu: 'હું પાણી મૂકું છું, તું મસાલો કાઢ!', en: 'Water is boiling, grab the spice packets!' } },
              { t: { gu: 'ફ્રીઝમાંથી આઈસક્રીમ—બહાર -૩૦ હોય તો શું થયું!', en: 'Ice cream straight from the tub—who cares it is -30C!' }, bond: 10, mood: 6, reply: { gu: 'હાહા વિન્ટર વિક્ટરી કૂલ્ફી! ચીયર્સ!', en: 'Haha winter victory scoop! Cheers!' } },
              { t: { gu: 'મને ઊંઘ આવે છે, તું એકલો ખા.', en: 'I am crashing, celebrate solo.' }, bond: -6, reply: { gu: 'ચાલશે, બધો નાસ્તો મારો!', en: 'Fine, double portions for me!' } }
            ]
          },
          c: {
            say: { gu: 'હાહા ઘરનો અવાજ સાંભળી પાડોશી જાગશે! કયા સોંગ પર ડાન્સ કરીશ?', en: 'Haha neighbours will wake up! What track are we blasting?' },
            a: [
              { t: { gu: 'વડોદરાનો દાંડિયા-બીટ! બે ચમચા લઈને નાચીશું!', en: 'Vadodara dandiya beats—grabbing two wooden spoons!' }, bond: 14, mood: 8, reply: { gu: 'ઓય જમાવટ! ફુલ વોલ્યુમ પર ચલાવું!', en: 'Unreal hype! Cranking it up now!' } },
              { t: { gu: 'પહેલા બોલરને ચીયર, પછી ભંગડા-ગરબા ફ્યુઝન!', en: 'Quick victory cheer, then bhangra-garba mashup!' }, bond: 10, mood: 6, reply: { gu: 'મસ્ત પ્લાન! સોફો સાઈડમાં ખસેડ!', en: 'Love it! Push the coffee table aside!' } },
              { t: { gu: 'માત્ર તાળી પાડીને બેસી રહીશ, પગ દુખે છે.', en: 'Just clapping from the sofa, legs are tired.' }, bond: -2, reply: { gu: 'ચાલશે, તાળીનો સાઉન્ડ પણ ચાલે!', en: 'All good, hype claps still count!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'વાઈફાઈ રાઉટર રિબૂટ કરવું પડશે—તારો કોઈ મોટો ડાઉનલોડ ચાલે છે?', en: 'Router needs a quick reboot—you downloading anything huge?' },
            a: [
              { t: { gu: 'ના ના, કરી નાખ રિબૂટ—ખાલી મેસેજ જોતો હતો.', en: 'All clear, reboot away—just scrolling chats.' }, bond: 10, mood: 4, next: 'b' },
              { t: { gu: 'મમ્મીની લાંબી વોટ્સએપ વિડીયો ચાલુ છે, બે મિનિટ ખમ!', en: 'Hold on two mins, Mum’s Good-Morning clip is still loading!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'મારી ગેમ ચાલુ છે, અડ્યો તો ખબર પડશે!', en: 'Mid-match right now, touch that plug and regret it!' }, bond: -12, reply: { gu: 'સોરી ગેમર બોસ, પાંચ મિનિટ પછી પૂછીશ!', en: 'Easy gamer boss, waiting five minutes!' } }
            ]
          },
          b: {
            say: { gu: 'ચકાચક ફાસ્ટ થઈ ગયું! તારા લેપટોપમાં એન્ટિ-વાયરસ કે અપડેટ બાકી છે?', en: 'Back at lightning speed! Need me to check your laptop updates?' },
            a: [
              { t: { gu: 'હા યાર, મારું બ્રાઉઝર અટકે છે—જોઈ આપજે ને!', en: 'Please! My browser lags nonstop—work your magic!' }, bond: 12, mood: 5, reply: { gu: 'પાંચ મિનિટમાં રોકેટ બનાવી દઉં, લાવ!', en: 'Running like a rocket in five mins, pass it!' } },
              { t: { gu: 'તું છે તો મારો પ્રાઈવેટ ટેક-સપોર્ટ ફ્રી છે!', en: 'Having in-house tech support saves my life!' }, bond: 10, mood: 6, reply: { gu: 'ફી તરીકે એક કપ ચા પાક્કી રાખજે!', en: 'Support fee is strictly one hot chai!' } },
              { t: { gu: 'મારા લેપટોપને હાથ ન લગાડતો.', en: 'Hands off my laptop, I am fine.' }, bond: -8, reply: { gu: 'સારું ભાઈ, સ્લો ચાલવા દે ત્યારે.', en: 'Alright, enjoy the lag then.' } }
            ]
          },
          c: {
            say: { gu: 'હાહા મમ્મીની વિડીયો ફર્સ્ટ! ડાઉનલોડ પતે એટલે સિગ્નલ આપું?', en: 'Haha Mum’s video gets priority! Give the signal when it finishes?' },
            a: [
              { t: { gu: 'પતી ગયું ભાઈ! હવે રાઉટરને નવો જીવ આપી દે!', en: 'All done bro! Reboot that router now!' }, bond: 12, mood: 5, reply: { gu: 'રિબૂટ ડન! સ્પીડ રોકેટ જેવી થઈ ગઈ!', en: 'Rebooted! Back to gigabit speed!' } },
              { t: { gu: 'મમ્મીનો આભાર માનું, પૂરો ફૂલ-HD લાડુનો વિડીયો હતો!', en: 'Thank Mum—that was a 4K video of fresh laddus!' }, bond: 10, mood: 6, reply: { gu: 'ઓય લાડુ ઝૂમ કરીને બતાવજે મનેય!', en: 'Whoa zoom in on those laddus for me too!' } },
              { t: { gu: 'પાંચ મિનિટ રાહ જો ને, ઉતાવળ શું છે.', en: 'Wait five minutes, what is the rush.' }, bond: -6, reply: { gu: 'સારું ભાઈ, બગ પછી ફિક્સ કરીશ.', en: 'Alright man, pushing my fix later.' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'આજે સવારથી બ્લેક કોફી પીધી છે—કેવી લાગે છે ટેસ્ટમાં, કહું?', en: 'Tried plain black coffee all morning—wanna guess how I feel?' },
            a: [
              { t: { gu: 'મોઢું બગડી ગયું હશે! ચાલ હું મસાલા ચા બનાવું તારા માટે.', en: 'Probably bitter as heartbreak! Let me brew real masala chai.' }, bond: 14, mood: 6, next: 'b' },
              { t: { gu: 'કાળું પાણી પીને પ્રોગ્રામર દેખાવું છે ને? ચા પાછી આવશે!', en: 'Trying the dark-mode coffee look? You will be back on chai by noon!' }, bond: 8, mood: 6, next: 'c' },
              { t: { gu: 'કોફી બેસ્ટ છે, ચા પીવાનું બંધ કર હવે.', en: 'Coffee is superior, quit drinking sweet tea.' }, bond: -10, reply: { gu: 'ગુજરાતી થઈને ચાની બુરાઈ?! અરે બાપ રે!', en: 'Dissing chai as a Gujarati?! Wild take!' } }
            ]
          },
          b: {
            say: { gu: 'તું ભગવાન માણસ છે! ચામાં એલચી વધારે નાખીશ કે ફુદીનો?', en: 'Hero! Heavy cardamom in the pot or a hint of fresh mint?' },
            a: [
              { t: { gu: 'એલચી અને આદુનો જોરદાર તડકો—શિયાળાનું અમૃત!', en: 'Crushed cardamom and ginger—liquid winter magic!' }, bond: 12, mood: 6, reply: { gu: 'દિલ ગાર્ડન ગાર્ડન થઈ ગયું! બે કપ રેડી!', en: 'Pure bliss! Pouring two steaming mugs!' } },
              { t: { gu: 'આજે થોડો ફુદીનો ટ્રાય કરીએ, ફ્રેશ લાગશે!', en: 'Drop two mint leaves in today, refreshing twist!' }, bond: 10, mood: 5, reply: { gu: 'વાહ નવું વર્ઝન ૨.૦ ચા! મસ્ત!', en: 'Chai v2.0! Love the patch notes!' } },
              { t: { gu: 'બસ જલ્દી ઉકાળી દે, કંઈ પણ ચાલશે.', en: 'Just boil it quick, whatever is easiest.' }, bond: -2, reply: { gu: 'ઓકે, પ્લેન આદુ ચા આવી રહી છે!', en: 'Plain ginger chai coming right up!' } }
            ]
          },
          c: {
            say: { gu: 'પકડી પાડ્યો! બપોર પહેલા જ ચાનો ટાઈમ થઈ ગયો—બિસ્કિટ કયા લઉં?', en: 'Busted! Surrendering back to chai before noon—what snack with it?' },
            a: [
              { t: { gu: 'પાર્લે-જી કે ક્રિસ્પી ખારી—પાક્કું કોમ્બો!', en: 'Crispy khari puffs or classic dunking biscuits!' }, bond: 12, mood: 6, reply: { gu: 'ખારી બોક્સ ખુલી ગયું! ચાલ પીએ!', en: 'Khari box is open! Come grab a mug!' } },
              { t: { gu: 'ઠંડા ખાખરા પર થોડું ઘી લગાવીને, મજા આવી જશે!', en: 'Warm khakhra brushed with ghee—next level!' }, bond: 10, mood: 6, reply: { gu: 'ઓહો જીનિયસ ટેક-સ્નેક! રેડી!', en: 'Ooh elite snack upgrade! Ready!' } },
              { t: { gu: 'ખાલી ચા પી લે, નાસ્તો ખાલી થઈ ગયો છે.', en: 'Drink it plain, pantry snacks are out.' }, bond: -4, reply: { gu: 'કાંઈ નહીં, ખાલી ચા પણ ચાલશે!', en: 'No worries, plain masala chai still wins!' } }
            ]
          }
        }
      },
      {
        start: 'a',
        nodes: {
          a: {
            say: { gu: 'કાલે રજા છે—આખી રાત ગેમિંગ મેરેથોન રાખીએ કે મુવી નાઈટ?', en: 'Day off tomorrow—all-night co-op gaming or movie marathon?' },
            a: [
              { t: { gu: 'કો-ઓપ ગેમિંગ! આપણે બે મળીને લીડરબોર્ડ તોડી નાખીએ!', en: 'Co-op gaming! Let us wreck the leaderboard together!' }, bond: 12, mood: 6, next: 'b' },
              { t: { gu: 'કોમેડી ગુજરાતી મુવી અને સાથે ગરમ પોપકોર્ન!', en: 'Gujarati comedy marathon with buttery popcorn!' }, bond: 10, mood: 6, next: 'c' },
              { t: { gu: 'બંનેમાં આંખો બળે છે, હું સુઈ જવાનો છું.', en: 'Both hurt my eyes, just gonna crash early.' }, bond: -8, reply: { gu: 'ચાલશે, હું એકલા જ બોસ હરાવીશ!', en: 'Alright, soloing the boss fight then!' } }
            ]
          },
          b: {
            say: { gu: 'નક્કી! તું અટેકર બનીશ કે ટીમ સાચવનાર સપોર્ટ?', en: 'Locked in! Going front-line striker or team support?' },
            a: [
              { t: { gu: 'હું સપોર્ટ—તું સ્ટ્રાઈક કર, હું પાછળથી બચાવી લઈશ!', en: 'I will play support—you rush in, I got your health!' }, bond: 14, mood: 6, reply: { gu: 'અણમોલ જોડી! કોઈ જીતી નહીં શકે આપણને!', en: 'Unbeatable duo! Nobody touches us!' } },
              { t: { gu: 'હું સીધો ધસી જઈશ, તું ફટાફટ રીવાઈવ કરતો રહેજે!', en: 'Full rush mode—just keep reviving me nonstop!' }, bond: 8, mood: 6, reply: { gu: 'હાહા હીલર બટન તૂટી જશે મારું!', en: 'Haha gonna break my heal key tonight!' } },
              { t: { gu: 'સપોર્ટ બોરિંગ છે, હું જ બધા પોઈન્ટ્સ લઈશ.', en: 'Support is boring, I want all the glory.' }, bond: -6, reply: { gu: 'ઠીક છે, પણ એકલા મરતો નહીં!', en: 'Fine, just do not wander off solo!' } }
            ]
          },
          c: {
            say: { gu: 'હાહા પેટ પકડીને હસવાનું પાક્કું! પોપકોર્નમાં કયો ફ્લેવર નાખીએ?', en: 'Haha comedy marathon locked! What seasoning on the popcorn?' },
            a: [
              { t: { gu: 'ચાટ મસાલો અને બટર—એકદમ થિયેટર જેવું લાગશે!', en: 'Chaat masala and melted butter—pure theatre magic!' }, bond: 14, mood: 6, reply: { gu: 'ઓય મોઢામાં પાણી આવી ગયું! તું પોપકોર્ન લાવ!', en: 'Mouth watering already! Popping kernels now!' } },
              { t: { gu: 'હળદર-નમક વાળા સિંગચણા ભેળવી દઈએ અંદર!', en: 'Toss salted peanuts straight into the bowl!' }, bond: 10, mood: 5, reply: { gu: 'વડોદરા સિનેમા સ્પેશિયલ! મજા આવી જશે!', en: 'Vadodara cinema mix! Let us roll!' } },
              { t: { gu: 'ખાલી સાદું મીઠું નાખ ને, જાજુ નાટક નહીં.', en: 'Just plain salt, keep it simple.' }, bond: -2, reply: { gu: 'ચાલશે, સિમ્પલ અને ક્રન્ચી!', en: 'Fair enough, simple and crunchy!' } }
            ]
          }
        }
      }
    ],
    texts: [
      { gu: 'અરે વાઈફાઈ સ્લો લાગે છે, તારે ત્યાં સ્પીડ બરાબર છે?', en: 'Wifi feels sluggish, streaming fine on your end?' },
      { gu: 'ચા મૂકી છે રસોડામાં, જાગતો હોય તો આવી જા.', en: 'Kettle is whistling in the kitchen, come grab a mug if up.' },
      { gu: 'ઇન્ડિયાની મેચમાં છેલ્લી ૫ ઓવર બાકી છે, જલ્દી આવ!', en: 'Last five overs of the match, hurry up!' },
      { gu: 'મારું ચાર્જર હજી તારા રૂમમાં પડ્યું છે કે શું?', en: 'Did my USB-C brick migrate into your room again?' },
      { gu: 'બસ પાંચ મિનિટમાં કોડ પતી જશે, પછી જમવાનું ગરમ કરીએ.', en: 'Five more mins on this script, then let us heat dinner.' },
      { gu: 'તારું લેપટોપ ટેબલ પર ખુલ્લું રહી ગયું છે, લોક કરી દીધું મેં.', en: 'Saw your laptop unlocked on the table, locked it for you.' },
      { gu: 'કાલે સવારે મારી ૧૦ વાગ્યાની મીટિંગ છે, અવાજ ધીમો રાખજે.', en: 'Got a 10 AM video call tomorrow, keep hallway quiet.' },
      { gu: 'આજે ઠંડીમાં સર્વર ફ્રીઝ થઈ ગયા, ભારે કોમેડી થઈ!', en: 'Servers ran cooler than Regina outside today—hilarious!' }
    ],
    textback: [
      { gu: 'કોપી ધેટ! પાંચ મિનિટમાં રીપ્લાય કરું.', en: 'Copy that! Ping you back in five.' },
      { gu: 'હાહા સોલિડ લોજિક ભાઈ!', en: 'Haha solid logic, bro!' },
      { gu: 'બગ-ફ્રી જવાબ! થેન્ક્સ!', en: 'Zero-bug answer! Thanks!' },
      { gu: 'પરફેક્ટ, ચાનો કપ તૈયાર રાખું છું.', en: 'Awesome, keeping a mug ready for you.' },
      { gu: 'માનેલું ભાઈ, સિસ્ટમ અપડેટેડ!', en: 'Got it, status updated!' },
      { gu: 'વાહ, રાત્રે મેચ સમયે મળીએ!', en: 'Nice, catch you for the match tonight!' }
    ]
  }
};

export const SCENES = [
  {
    id: 'stuck_car',
    title: { gu: 'બરફમાં ફસાયેલી ગાડી', en: 'Car Stuck in a Snowdrift' },
    who: { gu: 'ચિંતિત ડ્રાઈવર', en: 'Stranded Driver' },
    say: { gu: 'ભાઈ મારા ટાયર બરફમાં ફસાઈ ગયા છે, મદદ કરીશ?', en: 'Man, my tires are spinning helplessly in this drift—help?' },
    a: [
      { t: { gu: 'ચિંતા ન કર, ગાડીની પાછળથી જોર લગાવીને ધક્કો મારું છું!', en: 'No worries, I will get behind the bumper and push!' }, act: 'push', reply: { gu: 'વાહ ભાઈ, ચાલ ૧-૨-૩ બોલીને ધક્કો મારીએ!', en: 'Legend! On three, let us rock her out!' }, bond: 14, cash: 15, mood: 8 },
      { t: { gu: 'બરફમાં ફ્લોર મેટ નીચે મૂકો, તરત ગ્રિપ પકડી લેશે!', en: 'Tuck your floor mats under the tires for instant traction!' }, act: 'none', reply: { gu: 'અરે વાહ, આ તો જીનિયસ ટ્રિક છે! થેન્ક્સ!', en: 'Whoa that actually worked! Genius hack, thanks!' }, bond: 10, cash: 5, mood: 5 },
      { t: { gu: 'પચાસ ડોલર કાઢ તો હાથ લગાડું, મફતમાં ઠંડી ન ખવાય.', en: 'Hand over fifty bucks first, I do not freeze for free.' }, act: 'none', reply: { gu: 'રેવા દે ભાઈ, આવો લાલચુ માણસ પહેલી વાર જોયો.', en: 'Forget it pal, zero winter spirit on you.' }, bond: -14, mood: -4 }
    ]
  },
  {
    id: 'found_wallet',
    title: { gu: 'રસ્તામાં પડેલું પાકીટ', en: 'Dropped Wallet on the Curb' },
    who: { gu: 'ચિંતિત રાહદારી', en: 'Panicked Pedestrian' },
    say: { gu: 'ઓય ભાઈ, બરફ પાસે ચામડાનું કાળું પાકીટ જોયું? બધા કાર્ડ એમાં છે!', en: 'Hey! Did you spot a black wallet by the snowbank? All my IDs!' },
    a: [
      { t: { gu: 'આ રહ્યું તમારું પાકીટ! હમણાં જ જમીન પરથી ઉઠાવ્યું!', en: 'Right here! Just picked it up off the curb for you!' }, act: 'none', reply: { gu: 'ભગવાન ભલું કરે તારું! ચા પીવા માટે આ ૨૦ રાખ!', en: 'Lifesaver! Please take $20 for warm chai!' }, bond: 16, cash: 20, mood: 10 },
      { t: { gu: 'જોયું તો નથી, પણ સાથે શોધવામાં મદદ કરું ચાલો!', en: 'Did not spot it yet, let us retrace your steps together!' }, act: 'none', reply: { gu: 'અરે એ તારી બેન્ચ નીચે જ મળ્યું! બહુ મોટો ઉપકાર!', en: 'Found it under that bench! Thank you so much!' }, bond: 10, mood: 6 },
      { t: { gu: 'કંઈ નથી જોયું... (ખિસ્સામાં સેરવી લેવું)', en: 'Nope, empty snow... (slip the wallet into your pocket)' }, act: 'none', reply: { gu: 'એલા તારા ખિસ્સામાંથી મારો આઈડી ડોકિયું કરે છે! પોલીસ!', en: 'Wait—that is my bright blue card sticking out! Officer!' }, bond: -20, cash: 10, mood: -8, police: 1 }
    ]
  },
  {
    id: 'lost_dog',
    title: { gu: 'ખોવાયેલું ગલુડિયું', en: 'Lost Puppy in the Park' },
    who: { gu: 'રડતો કૂતરા માલિક', en: 'Worried Dog Owner' },
    say: { gu: 'મારું નાનું પપી સ્નોમાં ભાગી ગયું—પટ્ટો અને બિસ્કિટ શોધવામાં મદદ કરશો?', en: 'My pup bolted into the park—help me find his dropped gear to lure him?' },
    a: [
      { t: { gu: 'હું આજુબાજુથી એના ત્રણ રમકડાં અને પટ્ટો શોધી લાવું છું!', en: 'I will sweep the block and grab his three scattered tags and treats!' }, act: 'fetch', reply: { gu: 'થેન્ક યુ! ઘંટડી વાળો કોલર દેખાય તો લઈ આવજો!', en: 'Thank you! Grab the collar, ball, and treat pouch!' }, bond: 15, cash: 15, mood: 10 },
      { t: { gu: 'જો સીટી વગાડો, પપી અવાજ સાંભળીને તરત આવશે!', en: 'Try whistling loud—pups always follow a familiar whistle!' }, act: 'none', reply: { gu: 'ઓય જો ત્યાં ઝાડ પાછળથી પૂંછડી હલાવતો આવ્યો! થેન્ક્સ!', en: 'Look, wagging right out from behind that spruce! Thanks!' }, bond: 10, mood: 6 },
      { t: { gu: 'શિયાળામાં પાલતુ કેમ રાખો છો? મારે જવું છે.', en: 'Why even walk dogs in January? Not my problem.' }, act: 'none', reply: { gu: 'દિલ વગરનો માણસ છે તું તો. હટ!', en: 'Heart of ice, man. Move along.' }, bond: -12, mood: -4 }
    ]
  },
  {
    id: 'garba_mob',
    title: { gu: 'અચાનક ગરબા ફ્લેશ મોબ', en: 'Sidewalk Garba Flash Mob' },
    who: { gu: 'ઉત્સાહી ગરબા લીડર', en: 'Hype Garba Leader' },
    say: { gu: 'તાલી પાડો બધા! -૨૦માં ગરબાના ત્રણ તાલ પર કોણ ઉતરશે?', en: 'Clap along everyone! Who is jumping into a minus-20C garba circle?' },
    a: [
      { t: { gu: 'આવો! બરફ પર પણ વડોદરાના ત્રણ તાલ ચમકાવી દઈએ!', en: 'Step aside! Bringing pure Vadodara three-clap energy to the snow!' }, act: 'none', reply: { gu: 'ઓય જમાવટ જીગો! લોકો વિડીયો ઉતારવા લાગ્યા!', en: 'Unreal moves, Jigo! Whole block is cheering!' }, bond: 14, cash: 10, mood: 12 },
      { t: { gu: 'હું પાછળ ઊભા રહીને ઢોલની તાલી વગાડું, મસ્ત તાલ મળશે!', en: 'I will keep the dhol beat steady from the side—keep spinning!' }, act: 'none', reply: { gu: 'તાલ મસ્ત જામ્યો! લે ગરમ ચા તારા માટે!', en: 'That beat locked everyone in! Hot chai for you!' }, bond: 10, mood: 8 },
      { t: { gu: 'આ સ્પીકર અહીંથી બંધ કરો નહીંતર વાયર ખેંચી લઉં!', en: 'Kill that speaker right now or I am yanking the plug!' }, act: 'none', reply: { gu: 'અરે પોલીસ બોલાવો, કોઈ અમારું સ્પીકર તોડે છે!', en: 'Hey, someone is wrecking our street permit—call cops!' }, bond: -18, mood: -6, police: 1 }
    ]
  },
  {
    id: 'momo_cart',
    title: { gu: 'અટકેલી મોમોની લારી', en: 'Frozen Momo Cart' },
    who: { gu: 'પરસેવે રેબઝેબ લારીવાળો', en: 'Stressed Momo Vendor' },
    say: { gu: 'મારી મોમોની લારી બરફના ઢગલામાં ખૂંપી ગઈ—શેરી સુધી લાવવી છે!', en: 'My heavy momo cart sank in this slush—gotta get it to the lit corner!' },
    a: [
      { t: { gu: 'લાવો હું આગળથી ખેંચું ને પાછળથી ધક્કો મારું—ચાલશે!', en: 'Stand clear, I will put my shoulder in and push it up the slope!' }, act: 'push', reply: { gu: 'દમ લગાકે હૈશા! અસલી બળિયો નીકળ્યો તું તો!', en: 'Heave ho! You saved the evening momo rush!' }, bond: 15, cash: 20, mood: 10 },
      { t: { gu: 'મારી પાસે મીઠું છે, પૈડાં આગળ નાખી દઈએ એટલે સરકશે!', en: 'Got sidewalk salt—sprinkle a trail under those wheels!' }, act: 'none', reply: { gu: 'વાહ, સરસ રસ્તો બની ગયો! લે ચટણી મોમો ફ્રી!', en: 'Smooth roll! Take a steaming plate on the house!' }, bond: 10, mood: 6 },
      { t: { gu: 'એક પ્લેટ મફત આપતો હોય તો જ હાથ અડાડું.', en: 'Free platter upfront or push it yourself.' }, act: 'none', reply: { gu: 'ધંધો ઠપ છે ને મફત ખાવાની પડી છે? જા!', en: 'Cart is stuck and you want freebies? Beat it!' }, bond: -12, mood: -4 }
    ]
  },
  {
    id: 'street_race',
    title: { gu: 'રેસની ખુલ્લી ચેલેન્જ', en: 'Midnight Dash Challenge' },
    who: { gu: 'સ્પોર્ટ્સ કાર ચાલક', en: 'Cocky Street Racer' },
    say: { gu: 'ઓય વડોદરા! તારી ગાડીમાં દમ હોય તો બ્લોક ચેકપોઈન્ટ રેસ લગાવ!', en: 'Hey Vadodara! Think your ride has grip? Race me through the checkpoints!' },
    a: [
      { t: { gu: 'ચાલ બતાવી દઉં બરફમાં ડ્રિફ્ટ કોને કહેવાય—રેસ ઓન!', en: 'Let me show you real prairie ice control—race is on!' }, act: 'race', reply: { gu: 'સ્ટાર્ટ લાઈન પર આવ! સાયરન વાગે એ પહેલા પતાવ!', en: 'Line up! Beat every checkpoint before the cops hear us!' }, bond: 10, cash: 20, mood: 10, police: 1 },
      { t: { gu: 'રસ્તા પર લોકો ચાલે છે, રેસ ટ્રેક પર કરજે દોસ્ત.', en: 'Folks walk on these sidewalks, save speed for a track.' }, act: 'none', reply: { gu: 'સાચી વાત છે, સ્નોમાં રિસ્ક વધારે છે. સેફ ડ્રાઈવ!', en: 'Fair point, black ice is no joke. Drive safe!' }, bond: 8, mood: 2 },
      { t: { gu: 'તારી ખટારા ગાડીમાં સાયકલ કરતાય ઓછી તાકાત છે!', en: 'Your rattling bucket has less torque than a scooter!' }, act: 'none', reply: { gu: 'ઓય મારી ગાડીને ખટારો કીધી?! બસ કર હવે!', en: 'Did you just call my coupe a bucket?! Watch it!' }, bond: -14, mood: -4 }
    ]
  },
  {
    id: 'aunty_groceries',
    title: { gu: 'વજનદાર થેલીવાળા બા', en: 'Aunty with Heavy Groceries' },
    who: { gu: 'વૃદ્ધ ગુજરાતી બા', en: 'Elderly Aunty' },
    say: { gu: 'બેટા, આ લોટ-તેલની થેલીઓ ઉંચકાતી નથી ને બસ ચૂકી ગઈ!', en: 'Son, these flour sacks weigh a ton and I missed my bus!' },
    a: [
      { t: { gu: 'બા, મારી ગાડીમાં બેસો—હું તમને ઘરે મૂકી આવું છું!', en: 'Hop right in Aunty—I will drive you and the bags home!' }, act: 'ride', reply: { gu: 'ભગવાન તારું ભલું કરે દીકરા! ચાલ ધીરે ચલાવજે.', en: 'Bless your kind heart, son! Let us roll gently.' }, bond: 18, cash: 10, mood: 12 },
      { t: { gu: 'ફૂટપાથ પરના બાંકડે બેસો બા, હું બસ આવતા જ સામાન ચડાવું.', en: 'Rest on the bench Aunty, I will load the next bus for you.' }, act: 'none', reply: { gu: 'બહુ મદદ કરી તેં! લે આ ગોળપાપડીનો ટુકડો!', en: 'So sweet of you! Here, have a warm piece of golpapdi!' }, bond: 12, mood: 8 },
      { t: { gu: 'આટલો બધો સામાન કેમ ખરીદ્યો? મારી પાસે ટાઈમ નથી.', en: 'Why buy so much at once? Cannot stop right now.' }, act: 'none', reply: { gu: 'કંઈ નહીં, અહીં કોઈને ઉતાવળ સિવાય શું છે.', en: 'Fine, everybody is always rushing.' }, bond: -14, mood: -4 }
    ]
  },
  {
    id: 'wedding_car',
    title: { gu: 'બગડેલી જાનની ગાડી', en: 'Stalled Wedding Car' },
    who: { gu: 'ઘભરાયેલો વરરાજા', en: 'Panicked Groom' },
    say: { gu: 'ભાઈ ૧૫ મિનિટમાં લગ્નનું મુહૂર્ત છે ને ગાડી સ્નોમાં ખૂંપી ગઈ!', en: 'Bro my wedding ceremony starts in fifteen minutes and the car is stuck!' },
    a: [
      { t: { gu: 'વરરાજા ટેન્શન ન લો, હું આખી ગાડી ધક્કો મારીને બહાર કાઢું!', en: 'Relax groom, I am pushing this decorated ride right out!' }, act: 'push', reply: { gu: 'શાબાશ! ટાઈમસર મંડપમાં પહોંચી જઈશું તો મિઠાઈ પાક્કી!', en: 'Hero! Get us moving and double sweets are yours!' }, bond: 16, cash: 20, mood: 10 },
      { t: { gu: 'ગાડી અહીં મૂકો, મારી રીક્ષામાં બેસીને એન્ટ્રી મારો—વાયરલ થશે!', en: 'Leave the car, ride in with me—epic grand entrance!' }, act: 'none', reply: { gu: 'હાહા, કન્યા ખુશ થઈ ગઈ આઈડિયાથી! શુભમંગળ!', en: 'Haha bride loved the idea! Catch you at the reception!' }, bond: 10, mood: 8 },
      { t: { gu: 'લગ્ન મોડા પડે તો સારું, શાંતિ રહેશે થોડી વાર!', en: 'Good, stay single an extra hour and enjoy the quiet!' }, act: 'none', reply: { gu: 'મજાકનો ટાઈમ છે આ?! હટ આગળથી!', en: 'Not the moment for jokes, man! Move!' }, bond: -14, mood: -4 }
    ]
  },
  {
    id: 'moose_road',
    title: { gu: 'રસ્તા વચ્ચે વિશાળ મૂસ', en: 'Giant Moose on the Road' },
    who: { gu: 'ગભરાયેલો પગપાળા મુસાફર', en: 'Startled Walker' },
    say: { gu: 'ઓ ભાઈ, સામે રસ્તા વચ્ચે વિશાળ મૂસ ઊભો છે—મારે પેલી બાજુ જવું છે!', en: 'Whoa, huge moose blocking the crossing—I need to get safely past!' },
    a: [
      { t: { gu: 'ચૂપચાપ ગાડીમાં બેસી જાવ, હું બાજુના રસ્તેથી સુરક્ષિત ઉતારી દઉં!', en: 'Stay calm and hop in—I will drive you around the safe detour!' }, act: 'ride', reply: { gu: 'અરે જીવ બચાવ્યો! હોર્ન ન મારતો બસ, શાંતિથી ચલાવ!', en: 'Thank goodness! No honking, let us cruise around!' }, bond: 14, cash: 10, mood: 8 },
      { t: { gu: 'અહીં જ દુકાન પાસે ઊભા રહો, મૂસ જાતે ચાલ્યો જશે!', en: 'Step inside this doorway and give it space—it will wander off!' }, act: 'none', reply: { gu: 'હા સાચી વાત, વાઈલ્ડલાઈફને જગ્યા આપવી બેસ્ટ!', en: 'Smart call, always give Saskatchewan moose room!' }, bond: 10, mood: 4 },
      { t: { gu: 'પથ્થર મારીને ભગાડી દઉં હમણાં જો!', en: 'Watch me honk and toss a snowball to shoo it!' }, act: 'none', reply: { gu: 'પાગલ થયો છે?! રેન્જર અને પોલીસને બોલાવું છું!', en: 'Are you crazy?! Calling wildlife patrol on you!' }, bond: -18, mood: -6, police: 1 }
    ]
  },
  {
    id: 'power_cut',
    title: { gu: 'અંધારામાં પાવર કટ', en: 'Block-Wide Power Outage' },
    who: { gu: 'સ્થાનિક દુકાનદાર', en: 'Corner Shopkeeper' },
    say: { gu: 'આખા બ્લોકની લાઈટ ગઈ—બેકઅપ માટે ત્રણ ટોર્ચ અને બેટરી જોઈએ છે!', en: 'Grid just tripped on the whole block—need three backup torches fast!' },
    a: [
      { t: { gu: 'હું આજુબાજુના સ્ટોલમાંથી ત્રણ ઈમરજન્સી ટોર્ચ શોધી લાવું છું!', en: 'I will scout nearby spots and grab three emergency lights!' }, act: 'fetch', reply: { gu: 'જલ્દી જા ભાઈ, કૈશ કાઉન્ટર અંધારામાં છે!', en: 'Hurry buddy, grab all three lanterns!' }, bond: 14, cash: 15, mood: 8 },
      { t: { gu: 'મારા ફોનની ફ્લેશલાઈટ ચાલુ રાખું ત્યાં સુધી મીણબત્તી સળગાવો.', en: 'I will hold my phone torch steady while you light candles.' }, act: 'none', reply: { gu: 'ખૂબ આભાર! લાઈટ આવી ગઈ, લો ગરમ બિસ્કિટ!', en: 'Lights are back! Huge help—grab a biscuit!' }, bond: 10, mood: 5 },
      { t: { gu: 'અંધારું હોય તો કાઉન્ટર પરથી માલ સાફ કરવાનો ચાન્સ છે!', en: 'Blackout? Sounds like free-snack hour in the dark!' }, act: 'none', reply: { gu: 'ચોરીની વાતો કરે છે? સિક્યુરિટી એલાર્મ વાગે છે!', en: 'Trying to swipe snacks?! Backup alarm still works, cops coming!' }, bond: -18, mood: -6, police: 1 }
    ]
  },
  {
    id: 'cheap_phone',
    title: { gu: 'શંકાસ્પદ સસ્તો આઈફોન', en: 'Suspiciously Cheap iPhone' },
    who: { gu: 'ઉતાવળિયો ગલીનો વેપારી', en: 'Shady Alley Seller' },
    say: { gu: 'શશશ ભાઈ, ફક્ત ૮૦ ડોલરમાં લેટેસ્ટ આઈફોન—બોક્સ કે બિલ ન પૂછતો!', en: 'Psst bro, brand-new iPhone for $80 cash—no receipt, no questions!' },
    a: [
      { t: { gu: 'બિલ વગરનો ફોન ચોરીનો હોઈ શકે, ભાઈ—સીધા રસ્તે ચાલો.', en: 'No receipt means stolen goods, man—not touching it.' }, act: 'none', reply: { gu: 'ઓકે સાધુ મહારાજ, બીજાને આપી દઈશ!', en: 'Alright Saint Jigo, someone else will grab it!' }, bond: 10, mood: 4 },
      { t: { gu: 'લાવ ૮૦માં દે, આ તો લોટરી લાગી ગઈ!', en: 'Take eighty bucks and pass it quick—bargain of the year!' }, act: 'none', reply: { gu: 'ઓહ સામે પોલીસની જીપ આવે છે—તારી પાસે ફોન છે, ભાગ!', en: 'Whoa cruiser rounding the corner—you are holding it, run!' }, bond: -14, cash: -10, mood: -4, police: 1 },
      { t: { gu: '૮૦ શું, ૫ ડોલરમાં સાબુની ગોટી નીકળશે અંદરથી!', en: 'Eighty bucks? Bet there is a bar of soap taped inside!' }, act: 'none', reply: { gu: 'અરે મારો ધંધો બગાડતો નહીં, નીકળ અહીંથી!', en: 'Hey keep your voice down, killjoy! Scram!' }, bond: 4, mood: 6 }
    ]
  },
  {
    id: 'film_extra',
    title: { gu: 'ફિલ્મ શૂટિંગમાં એક્સ્ટ્રા રોલ', en: 'Indie Film Crew Needs an Extra' },
    who: { gu: 'વ્યસ્ત ડિરેક્ટર', en: 'Frantic Film Director' },
    say: { gu: 'કટ! મારો એક એક્ટર ટ્રાફિકમાં ફસાયો—સમોસા પકડીને શેરીમાં ચાલીશ?', en: 'Cut! My background actor missed his bus—can you walk past holding chai?' },
    a: [
      { t: { gu: 'રેડી સર! નેચરલ વડોદરા સ્વેગ સાથે શૂટ પૂરું કરી આપું!', en: 'Ready boss! Serving authentic Vadodara street swagger on camera!' }, act: 'none', reply: { gu: 'પરફેક્ટ વન-ટેક! બોલિવૂડમાં તૈયાર થા જીગો, લે ૨૦ બક્સ!', en: 'Nailed it in one take! Star quality, here is $20!' }, bond: 14, cash: 20, mood: 10 },
      { t: { gu: 'ખાલી ચાલું કે કેમેરા સામે આંખ મારીને "મસ્ત ચા" બોલું?', en: 'Just walk past, or wink at the lens and plug hot chai?' }, act: 'none', reply: { gu: 'હાહા કોમેડી સીન માટે મસ્ત છે! ચેક લેજે!', en: 'Haha director’s cut! Love the improv, take $15!' }, bond: 10, cash: 15, mood: 8 },
      { t: { gu: 'મારો ચહેરો મોંઘો છે, હજાર ડોલર વગર કેમેરા સામે નહીં આવું.', en: 'My face is premium talent, no camera under a grand.' }, act: 'none', reply: { gu: 'ઓકે સુપરસ્ટાર, અહીં મફત કોફીવાળા ઘણા છે. નેક્સ્ટ!', en: 'Sure superstar, plenty of folks want free craft snacks. Next!' }, bond: -10, mood: -4 }
    ]
  },
  {
    id: 'blizzard_student',
    title: { gu: 'તોફાનમાં અટવાયેલો વિદ્યાર્થી', en: 'Blizzard-Stranded Student' },
    who: { gu: 'ધ્રૂજતો વિદ્યાર્થી', en: 'Shivering Student' },
    say: { gu: 'બસ કેન્સલ થઈ ગઈ અને -૩૮માં ચાલી શકાય એમ નથી—લિફ્ટ મળશે?', en: 'Last bus cancelled and my ears are numb in -38C—need a ride!' },
    a: [
      { t: { gu: 'અંદર બેસ ભાઈ, હીટર ફુલ કરી દીધું છે—હમણાં ઘરે પહોંચાડું!', en: 'Jump in bro, heater is blasting—getting you home warm!' }, act: 'ride', reply: { gu: 'દિલથી આભાર યાર, તું ન હોત તો જામી જાત!', en: 'Thank you so much man, seriously saved me!' }, bond: 18, cash: 10, mood: 12 },
      { t: { gu: 'આ મારા એક્સ્ટ્રા મફલર અને ગ્લોવ્ઝ રાખ, બાજુના કેફેમાં બેસી જા.', en: 'Take my spare scarf and gloves, duck inside that warm cafe.' }, act: 'none', reply: { gu: 'વાહ, કેટલો સારો માણસ છે તું! થેન્ક યુ!', en: 'Whoa, pure kindness! Thank you so much!' }, bond: 12, mood: 6 },
      { t: { gu: 'પગ તો ચાલે છે ને, દોડીને ઘરે જા ગરમી આવી જશે.', en: 'Legs still work, sprint home and warm up.' }, act: 'none', reply: { gu: 'આવી ઠંડીમાં આવું બોલાય? ભગવાન જોવે છે.', en: 'Ice-cold response, man. Literally.' }, bond: -14, mood: -5 }
    ]
  },
  {
    id: 'parking_ticket',
    title: { gu: 'પાર્કિંગ ટિકિટનો જંગ', en: 'Parking Ticket Standoff' },
    who: { gu: 'કડક પાર્કિંગ ઓફિસર', en: 'Strict Bylaw Officer' },
    say: { gu: 'તમારો મીટર પાંચ મિનિટ પહેલા પૂરો થયો—ગાડી હટાવો છો કે દંડ લખું?', en: 'Your meter expired five minutes ago—moving it now or taking the ticket?' },
    a: [
      { t: { gu: 'માફ કરજો સર, બસ ચેકપોઈન્ટ ફરીને હમણાં જ પાર્કિંગ બદલું છું!', en: 'My bad officer, let me loop the block and move it cleanly!' }, act: 'race', reply: { gu: 'ઠીક છે, બે મિનિટમાં ગાડી હટાવી દેજે તો દંડ માફ!', en: 'Alright, clear these three corners fast and no ticket!' }, bond: 10, mood: 4 },
      { t: { gu: 'ભૂલ મારી છે સર, રસીદ આપી દો—નિયમ બધા માટે સરખા.', en: 'Fair catch officer, my fault—I will pay the small fine.' }, act: 'none', reply: { gu: 'તમારી સભ્યતા ગમી! આજે ખાલી વોર્નિંગ આપું છું!', en: 'Appreciate the respect! Letting you off with a warning!' }, bond: 14, mood: 6 },
      { t: { gu: 'આ લખાણ ફાડીને હવામાં ઉડાડી દઉં—મારી ગાડીને અડતા નહીં!', en: 'Rip up that ticket right now and stay away from my bumper!' }, act: 'none', reply: { gu: 'સરકારી નોટિસ ફાડી?! ચાલો હવે પોલીસ સ્ટેશન!', en: 'Destroying a municipal citation?! Police unit en route!' }, bond: -20, cash: -10, mood: -6, police: 1 }
    ]
  },
  {
    id: 'samosa_contest',
    title: { gu: 'ફ્રી સમોસા સ્પીડ ચેલેન્જ', en: 'Free Samosa Dash Contest' },
    who: { gu: 'સ્ટોલનો એનાઉન્સર', en: 'Stall Promoter' },
    say: { gu: 'જે બે મિનિટમાં બ્લોકના ત્રણ પોસ્ટર ટચ કરીને આવશે એને ૧૦ ફ્રી સમોસા!', en: 'First runner to tag all three winter checkpoints wins ten hot samosas!' },
    a: [
      { t: { gu: 'ટાઈમર ચાલુ કરો! સમોસા માટે હું ચિત્તાની જેમ દોડીશ!', en: 'Start the clock! Nobody outruns me for free samosas!' }, act: 'race', reply: { gu: 'થ્રી, ટુ, વન—ભાગ જીગો! ગરમ ચટણી રાહ જુએ છે!', en: 'Three, two, go Jigo! Mint chutney is waiting!' }, bond: 12, cash: 10, mood: 10 },
      { t: { gu: 'રેસ રહેવા દો, હું ખરીદીને બાજુના ભૂખ્યા મિત્રને ખવડાવું!', en: 'Skip the dash, let me buy a plate for the cold student nearby.' }, act: 'none', reply: { gu: 'વાહ મોટા દિલવાળો નીકળ્યો તું તો! ડબલ પ્લેટ લે!', en: 'Heart of gold! Take an extra plate free!' }, bond: 14, cash: -5, mood: 10 },
      { t: { gu: 'બરફમાં દોડાવીને પગ તોડાવવા છે? ફ્રીમાં એમનેમ આપ!', en: 'Trying to make folks slip on ice? Just hand them over!' }, act: 'none', reply: { gu: 'મફતિયા લોકો દૂર રહો ભાઈ, મજા સમજતા નથી!', en: 'Zero fun allowed with you, eh? Keep walking!' }, bond: -10, mood: -4 }
    ]
  },
  {
    id: 'cricket_ball',
    title: { gu: 'બરફમાં ખોવાયેલો ક્રિકેટ સામાન', en: 'Snow-Buried Cricket Kit' },
    who: { gu: 'નિરાશ ક્રિકેટ કેપ્ટન', en: 'Bummed Cricket Captain' },
    say: { gu: 'છેલ્લા શોટમાં અમારો બોલ, વિકેટ અને ટેપ બધું સ્નોમાં ઉડી ગયું!', en: 'Big sixer sent our last tennis ball, bails, and tape into the snow!' },
    a: [
      { t: { gu: 'ખેલાડી ટેન્શન ન લે, હું ત્રણેય વસ્તુઓ હમણાં શોધી લાવું છું!', en: 'Hold the match, I will hunt down all three kit pieces nearby!' }, act: 'fetch', reply: { gu: 'શાબાશ! પાર્કની આસપાસ ચમકતો લાલ બોલ જોજે!', en: 'Legend! Grab the ball, bails, and grip tape!' }, bond: 15, cash: 10, mood: 10 },
      { t: { gu: 'ચાલો બરફના ગોળાથી જ બે ઓવર રમીએ, સ્પેશિયલ વિન્ટર રૂલ!', en: 'Roll snowballs and play two overs—Saskatchewan winter rules!' }, act: 'none', reply: { gu: 'હાહા, કેચ પકડતા હાથ થીજી જશે પણ મજા આવશે!', en: 'Haha frozen hands, pure fun! Love that spirit!' }, bond: 10, mood: 8 },
      { t: { gu: 'આટલી ઠંડીમાં ક્રિકેટ કોણ રમે? ઘરે બેસો.', en: 'Who plays cricket in a snowbank? Grow up.' }, act: 'none', reply: { gu: 'ક્રિકેટ માટે હવામાન ન જોવાય બકા! જા તું.', en: 'True fans never check the thermometer, pal!' }, bond: -10, mood: -4 }
    ]
  }
];

export const FACE = {
  happy: [
    { gu: 'મોઢા પર ૧૦૦ વોલ્ટની સ્માઈલ આવી ગઈ!', en: 'Pure hundred-watt smile right there!' },
    { gu: 'આજે તો જમાવટ છે ભાઈ, ફુલ ખુશી!', en: 'Full good vibes today, bro!' },
    { gu: 'દિલ ગાર્ડન ગાર્ડન થઈ ગયું યાર!', en: 'Heart is feeling sunny even in snow!' },
    { gu: 'વાહ, આ સમાચાર સાંભળીને ઠંડી ગાયબ થઈ ગઈ!', en: 'That news just melted the winter chill!' },
    { gu: 'એકદમ ફર્સ્ટ ક્લાસ મૂડ બની ગયો!', en: 'Mood shot straight to first class!' },
    { gu: 'બસ આમ જ હસતા રહો બકા, જિંદગી મસ્ત છે!', en: 'Keep grinning like that, life is sweet!' }
  ],
  laugh: [
    { gu: 'હાહાહા! પેટમાં દુખવા લાગ્યું હસી હસીને!', en: 'Hahaha! My stomach hurts from laughing!' },
    { gu: 'અરે બાપ રે, આ જોક તો માસ્ટરપીસ હતો!', en: 'Oh man, that punchline was gold!' },
    { gu: 'રોકી રાખો કોઈ, હસવું અટકતું જ નથી!', en: 'Somebody stop me, cannot quit laughing!' },
    { gu: 'વડોદરાનું હ્યુમર અહીં પણ સુપરહિટ છે!', en: 'Vadodara comedy stays undefeated!' },
    { gu: 'હાહા, તું તો સ્ટેન્ડ-અપ કોમેડિયન નીકળ્યો!', en: 'Haha, straight up stand-up comic energy!' },
    { gu: 'ખડખડાટ હસવાથી શરીર ગરમ થઈ ગયું!', en: 'Laughing that hard actually warmed me up!' }
  ],
  wow: [
    { gu: 'ઓય હોય! આ શું જોઈ લીધું મેં?!', en: 'Whoa! Did that really just happen?!' },
    { gu: 'આંખો પહોળી થઈ ગઈ ભાઈ, ગજબ કહેવાય!', en: 'Jaw literally hit the snowbank!' },
    { gu: 'બાપ રે બાપ, આ તો ફિલ્મી સીન થઈ ગયો!', en: 'Wild! Straight out of an action movie!' },
    { gu: 'ના હોય! સાચે જ આવું થઈ શકે?!', en: 'No way! How did you pull that off?!' },
    { gu: 'દિમાગના બધા તાર હલી ગયા યાર!', en: 'Mind completely blown right now!' },
    { gu: 'અવિશ્વસનીય! તાળીઓ થઈ જાય આના પર!', en: 'Unbelievable! Round of applause for that!' }
  ],
  sad: [
    { gu: 'અરે યાર, આજે જરા મૂડ ઉતરી ગયો છે...', en: 'Aww man, feeling a little low today...' },
    { gu: 'આટલી મહેનત પછીય વાત ન બની, દુખ થયું.', en: 'Put all that work in and still came short.' },
    { gu: 'ઘરની અને મમ્મીના હાથના જમવાની યાદ આવી ગઈ.', en: 'Really missing home and Mum’s cooking right now.' },
    { gu: 'ચા ઠંડી થઈ ગઈ ને દિવસ પણ ભારે લાગે છે.', en: 'Chai went cold and the day feels heavy.' },
    { gu: 'થોડું નિરાશ લાગે છે, પણ કાલે નવો દિવસ છે.', en: 'Bit bummed out, though tomorrow is fresh.' },
    { gu: 'બસ શાંતિથી બેસવું છે થોડી વાર.', en: 'Just need a quiet minute to thaw out.' }
  ],
  angry: [
    { gu: 'અલ્યા ભાઈ, મગજની નસ ખેંચાઈ ગઈ આ જોઈને!', en: 'Man, that seriously pushed every button!' },
    { gu: 'સવાર સવારમાં આવો બકવાસ કોણ કરે યાર?!', en: 'Who pulls a stunt like that before noon?!' },
    { gu: 'લોહી ઉકળી ગયું, -૩૦માં પણ પરસેવો વળી ગયો!', en: 'Blood is boiling—sweating even in -30C!' },
    { gu: 'હદ થઈ ગઈ હવે, સહનશક્તિ પૂરી થઈ!', en: 'Way over the line now, patience is gone!' },
    { gu: 'મારી સામે આવી ચાલાકી ન ચાલે સમજ્યો?', en: 'Do not try that slick nonsense with me!' },
    { gu: 'ઠંડો પવન ઓછો હતો તે આ નવો માથાનો દુખાવો આવ્યો!', en: 'As if prairie wind was not headache enough!' }
  ],
  cool: [
    { gu: 'એકદમ કૂલ અંદાજ—ગમે તે સ્થિતિમાં શાંત!', en: 'Ice-cold composure—smooth under pressure!' },
    { gu: 'ચશ્મા ચડાવીને સ્ટાઈલથી નીકળ્યા આપણે!', en: 'Shades on, cruising through Regina in style!' },
    { gu: 'ટેન્શન નહીં લેવાનું, જીગો બધું સંભાળી લેશે.', en: 'Zero panic—Jigo handles everything smooth.' },
    { gu: 'સોલિડ એન્ટ્રી, સોલિડ એક્ઝિટ—પ્રો લેવલ!', en: 'Clean entrance, cleaner exit—pro level!' },
    { gu: 'બરફ હોય કે ટ્રાફિક, આપણો સ્વેગ અટકે નહીં!', en: 'Snow or gridlock, the swagger never stalls!' },
    { gu: 'શાંતિથી ગેમ રમાય છે બકા, નો હાર્ટબ્રેક!', en: 'Playing it calm and steady, zero sweat!' }
  ]
};

export const SMALL = {
  yes: [
    { gu: 'હા બકા, બિલકુલ પાક્કું!', en: 'Yeah buddy, count me in!' },
    { gu: 'ડન ડીલ! ચાલો કરી દઈએ!', en: 'Done deal! Let us roll!' },
    { gu: 'ચોક્કસ ભાઈ, ના કેમ પડાય?', en: 'For sure bro, how could I say no?' },
    { gu: 'સો ટકા હા! રેડી જ છું!', en: 'One hundred percent yes!' },
    { gu: 'મંજૂર છે બોસ, બોલો ક્યારે?', en: 'Sounds great boss, say when!' },
    { gu: 'હા જી, એકદમ તૈયાર!', en: 'Yep, ready right now!' }
  ],
  no: [
    { gu: 'ના રે ભાઈ, આજે મેળ નહીં પડે.', en: 'Nah man, cannot swing it today.' },
    { gu: 'સોરી બકા, આ વખતે પાસ કરું છું.', en: 'Sorry buddy, gotta pass this time.' },
    { gu: 'માફ કરજે, એ શક્ય નથી અત્યારે.', en: 'Apologies, not doable right now.' },
    { gu: 'રહેવા દો ને, બીજી વાર જોઈશું.', en: 'Let us skip it, maybe next round.' },
    { gu: 'બિલકુલ નહીં, બીજો રસ્તો શોધીએ.', en: 'No chance, let us try another plan.' },
    { gu: 'ના ભાઈ, હું એમાં નથી પડવાનો.', en: 'Nope, staying clear of that one.' }
  ],
  thanks: [
    { gu: 'ખૂબ ખૂબ આભાર ભાઈ, દિલ જીતી લીધું!', en: 'Huge thanks bro, you made my day!' },
    { gu: 'થેન્ક યુ સો મચ! સાચો દોસ્ત છે તું!', en: 'Thank you so much! Real friend!' },
    { gu: 'આભાર બકા, ચા મારા તરફથી પાક્કી!', en: 'Thanks buddy, next chai is on me!' },
    { gu: 'શુક્રાના! ખૂબ મોટી મદદ થઈ ગઈ!', en: 'Appreciate it heaps! Saved me!' },
    { gu: 'વાહ, આ અહેસાન યાદ રહેશે!', en: 'Awesome, I owe you one big time!' },
    { gu: 'દિલથી થેન્ક્સ! ભગવાન ભલું કરે!', en: 'Heartfelt thanks! Stay blessed!' }
  ],
  busy: [
    { gu: 'હમણાં જરા કામમાં છું, થોડી વારે મળું!', en: 'Swamped right now, catch you in a bit!' },
    { gu: 'દોડધામ ચાલે છે ભાઈ, પાછળથી કોલ કરું!', en: 'Running errands bro, ring you later!' },
    { gu: 'બે મિનિટ હો, હાથમાં સામાન ભારે છે!', en: 'Hold up, hands are completely full!' },
    { gu: 'મોડું થાય છે બકા, સાંજે નિરાંતે બોલીએ!', en: 'Running late buddy, chat tonight!' },
    { gu: 'અત્યારે ટાઈમ ટાઈટ છે, ફ્રી થઈને મેસેજ કરું.', en: 'Super tight schedule now, texting soon.' },
    { gu: 'સોરી, હમણાં જ બસ પકડવાની છે!', en: 'Sorry, gotta sprint for my bus!' }
  ]
};
