// Pure narrative, world-flavour, and UI string data for Garam Chai, Thandu Regina.
// Zero imports. All dialogue is original Vadodara street Gujarati with natural English subtitles.

export const MISSIONS = [
  {
    id: 'm01_thandi_sharuat',
    gu: 'બ્લોક હીટર અને બરફની સવાર',
    en: 'Block Heater & Frozen Morning',
    giver: 'hetal',
    placeAt: 'victoriapark',
    intro: [
      { who: 'hetal', gu: 'ગુડ મોર્નિંગ જીગો! જાગ્યો કે હજી ધાબળામાં વડોદરાના સપના જોવે છે?', en: 'Good morning Jigo! Are you awake or still dreaming of Vadodara under your blanket?' },
      { who: 'jigo', gu: 'હેતલબેન, બહાર -૩૮ ડિગ્રી છે! મારી રિક્ષાનું એન્જિન તો કારેલીબાગના બરફના ગોળા જેવું થઈ ગયું છે.', en: 'Hetalben, it is -38 outside! My rickshaw engine turned into a Karelibaug ice gola.' },
      { who: 'hetal', gu: 'કાલે રાતે બ્લોક હીટરનો પ્લગ ભરાવવાનું ભૂલી ગયો ને? એ તો મને ખબર જ હતી બકા!', en: 'Forgot to plug in the block heater last night, right? I knew it, buddy!' },
      { who: 'jigo', gu: 'અરે ભઈ, અહીં કારને પણ વીજળીની ચાર્જિંગ આપવી પડે એ વડોદરામાં કોને ખબર હોય!', en: 'Man, back in Vadodara nobody tells you that even fuel vehicles need an electric blanket plug here!' },
      { who: 'hetal', gu: 'સારું, પહેલા ચંપામાસીની લારીએ જઈને થોડી ગરમાવો લે, પછી કોર્નવોલથી ધ્રુવિલને ઉપાડી યુનિવર્સિટી મૂકી આવ.', en: 'Alright, go warm up at Champakmasi’s stall first, then pick up Dhruvil from Cornwall and drop him at the university.' }
    ],
    steps: [
      {
        type: 'warm',
        seconds: 10,
        gu: 'ચંપામાસીની ચાની લારી પાસે જઈને ૧૦ સેકન્ડ ગરમાવો લો',
        en: 'Warm up near Champakmasi’s chai stall for 10 seconds',
        lines: [
          { who: 'champakmasi', gu: 'આય જીગો! લે આ આદુવાળી ચા પકડ, હાડકાંમાં જીવ આવી જશે.', en: 'Come here Jigo! Grab this ginger chai, it will bring life back to your bones.' }
        ]
      },
      {
        type: 'drive',
        vehicle: 'rickshaw',
        place: 'cornwall',
        gu: 'ઓટો રિક્ષા લઈને કોર્નવોલ સેન્ટર પહોંચો',
        en: 'Drive the auto rickshaw to Cornwall Centre'
      },
      {
        type: 'honk',
        count: 3,
        place: 'cornwall',
        gu: 'ધ્રુવિલને બહાર બોલાવવા ૩ વાર હોર્ન વગાડો',
        en: 'Honk 3 times at Cornwall Centre to call Dhruvil out',
        lines: [
          { who: 'dhruvil', gu: 'આવ્યો ભાઈ આવ્યો! મારી બંને આંખના ચશ્માં પર ઝાકળ જામી ગઈ છે, કાંઈ દેખાતું નથી!', en: 'Coming bro, coming! My glasses are completely fogged over, I cannot see a thing!' }
        ]
      },
      {
        type: 'goto',
        place: 'university',
        radius: 12,
        gu: 'ધ્રુવિલને યુનિવર્સિટી કેમ્પસ ઉતારો',
        en: 'Drop Dhruvil off at the University campus'
      }
    ],
    outro: [
      { who: 'dhruvil', gu: 'થેન્ક્સ જીગોભાઈ! આ રિક્ષાનું હીટર તો મારા હોસ્ટેલના રૂમ કરતાં વધારે મસ્ત ગરમ છે.', en: 'Thanks Jigobhai! This rickshaw heater is cozier than my dorm room.' },
      { who: 'jigo', gu: 'પૈસા પછી આપજે ધ્રુવિલ, પણ કેમ્પસમાં કાંઈ નવી ખબર હોય તો કહેજે.', en: 'Pay me later Dhruvil, just tell me if you hear any news around campus.' },
      { who: 'dhruvil', gu: 'એક લોચો છે ભાઈ—કીર્તિ શેઠ કાલે વિક્ટોરિયા પાર્કની લારીઓ માપતો હતો, માસીનું ભાડું વધારવાની ફિરાકમાં લાગે છે.', en: 'There is trouble, bro—Kirti Sheth was measuring the stalls at Victoria Park yesterday, looks like he is plotting to hike Masi’s rent.' }
    ],
    reward: 120
  },
  {
    id: 'm02_chai_ni_chinta',
    gu: 'કીર્તિ શેઠનો નવો હપ્તો',
    en: 'Kirti Sheth’s Winter Tax',
    giver: 'champakmasi',
    placeAt: 'chaistall',
    intro: [
      { who: 'champakmasi', gu: 'જીગો, આજે સવારથી મારું મગજ બહેર મારી ગયું છે દીકરા.', en: 'Jigo, my head has been spinning since morning, son.' },
      { who: 'jigo', gu: 'શું થયું માસી? કોઈએ ચામાં ખાંડ ઓછી કીધી કે શું?', en: 'What happened Masi? Did someone complain there is not enough sugar in the chai?' },
      { who: 'champakmasi', gu: 'અરે ચાની વાત છોડ, પેલો કીર્તિ શેઠ આયો’તો. કે છે કે બરફ હટાવવાનો અને પાવરનો ખર્ચો વધી ગયો છે, એટલે આજ રાત સુધીમાં ૫૦૦ ડોલર વધારે આપવા પડશે!', en: 'Forget the chai, that Kirti Sheth came by. He claims snow-clearing and power costs went up, so I must pay 500 extra dollars by tonight!' },
      { who: 'jigo', gu: '૫૦૦ ડોલર?! આ ફૂટપાથનો બરફ તો આપણે હાથે સાફ કરીએ છીએ! એ સાલો લૂંટવા બેઠો છે.', en: '500 dollars?! We shovel this sidewalk ourselves! That guy is running a daylight robbery.' },
      { who: 'champakmasi', gu: 'તમે જુવાનિયાઓ ઝઘડો ના કરશો, મારે બસ આજની કમાણી પૂરી કરવી છે. શહેરમાં ગરમ ચાની ડિલિવરી કરી આપ.', en: 'You youngsters don’t pick a fight, I just need to cover today’s bill. Help me deliver hot chai orders across town.' }
    ],
    steps: [
      {
        type: 'collect',
        item: 'masala_ginger_crates',
        count: 3,
        near: 'cornwall',
        gu: 'કોર્નવોલ માર્કેટ પાસેથી આદુ અને એલચીના ૩ બોક્સ લઈ આવો',
        en: 'Collect 3 boxes of fresh ginger and cardamom near Cornwall'
      },
      {
        type: 'deliver',
        item: 'office_chai_flask',
        place: 'cityhall',
        count: 3,
        time: 120,
        gu: 'સિટી હોલના કર્મચારીઓ માટે ૩ થર્મોસ ગરમ ચા સમયસર પહોંચાડો',
        en: 'Deliver 3 flasks of hot chai to City Hall staff before it cools',
        lines: [
          { who: 'jigo', gu: 'આ લો ફર્સ્ટ ક્લાસ આદુ-ફુદીનાની ચા, ફાઈલો પણ ગરમાગરમ ચાલશે!', en: 'Here is first-class ginger-mint chai, even your paperwork will move faster!' }
        ]
      },
      {
        type: 'deliver',
        item: 'student_chai_flask',
        place: 'library',
        count: 3,
        time: 110,
        gu: 'પરીક્ષાની તૈયારી કરતા છોકરાઓ માટે લાયબ્રેરીમાં ૩ થર્મોસ ચા આપો',
        en: 'Deliver 3 flasks of chai to students studying at the Library'
      },
      {
        type: 'talk',
        who: 'champakmasi',
        place: 'chaistall',
        gu: 'ચંપામાસીને દિવસની કમાણીનો હિસાબ આપો',
        en: 'Report the day’s earnings back to Champakmasi'
      }
    ],
    outro: [
      { who: 'champakmasi', gu: 'વાહ મારો વાઘ! આટલા ઠંડા પવનમાં પણ તેં એક ટીપું ચા ઠંડી ના થવા દીધી.', en: 'Bravo my tiger! Even in this freezing wind you didn’t let a single drop turn cold.' },
      { who: 'jigo', gu: 'માસી, આજની રકમ તો ભેગી થઈ ગઈ, પણ કીર્તિ શેઠને આમ જ પૈસા આપતા રહીશું તો લારી કેમ ચાલશે?', en: 'Masi, today’s amount is sorted, but if we keep paying Kirti Sheth like this, how will the stall survive?' },
      { who: 'hetal', gu: 'ચિંતા ના કર જીગો, ડિસ્પેચ પર મેં કંઈક ગડબડ જોઈ છે. શેઠના માણસોનું ચક્કર ક્યાંક બીજે ચાલે છે.', en: 'Don’t worry Jigo, I spotted something fishy on dispatch. Sheth’s crew is up to something elsewhere.' }
    ],
    reward: 200
  },
  {
    id: 'm03_bhupatkaka_no_chakdo',
    gu: 'ભૂપતકાકાનો છકડો ગાયબ',
    en: 'Bhupatkaka’s Impounded Chakdo',
    giver: 'bhupatkaka',
    placeAt: 'dhaba',
    intro: [
      { who: 'bhupatkaka', gu: 'અરે જીગલા! મારો જીવ અડધો થઈ ગયો છે, આમ આય જલ્દી!', en: 'Hey Jigo! My heart just dropped in half, get over here quick!' },
      { who: 'jigo', gu: 'શું થયું કાકા? ઢાબાના તંદૂરમાં રોટલી ચોંટી ગઈ કે શું?', en: 'What happened Kaka? Did the rotis stick to the dhaba tandoor?' },
      { who: 'bhupatkaka', gu: 'રોટલીને ગોળી માર, મારો વાહલો છકડો કીર્તિ શેઠના ગુંડાઓ વેરહાઉસ બાજુ ખેંચી ગયા! કે છે કે મારા પર પાર્કિંગનો દંડ બાકી છે!', en: 'Forget the rotis, Kirti Sheth’s goons towed my beloved chakdo over to the warehouse yard! Claiming I owe fake parking fines!' },
      { who: 'jigo', gu: 'હેં?! કાકાના છકડા પર હાથ નાખ્યો?! એમને ખબર નથી કે છકડાની કિકમાં કેટલો પાવર હોય છે!', en: 'What?! They touched Kaka’s chakdo?! They have no idea how much kick that three-wheeler packs!' },
      { who: 'bhupatkaka', gu: 'વેરહાઉસથી મારો છકડો પાછો લઈ આવ દીકરા, પણ ધ્યાન રાખજે—ત્યાં પેટ્રોલિંગ ફરતું હોય છે.', en: 'Bring my chakdo back from the warehouse, son, but watch out—patrols cruise around there.' }
    ],
    steps: [
      {
        type: 'goto',
        place: 'warehouse',
        radius: 14,
        gu: 'વેરહાઉસના યાર્ડમાં પહોંચીને છકડો શોધો',
        en: 'Head to the warehouse yard to locate the chakdo'
      },
      {
        type: 'drive',
        vehicle: 'chakdo',
        place: 'brandt',
        gu: 'છકડો ચાલુ કરીને બ્રાન્ડ્ટ સેન્ટર બાજુ નીકળી જાઓ',
        en: 'Start the chakdo and drive out toward Brandt Centre',
        lines: [
          { who: 'jigo', gu: 'ફટફટફટ! હાલો, કાકાનો રાજા રસ્તા પર આવી ગયો!', en: 'Phut-phut-phut! Let’s roll, Kaka’s king of the road is back!' }
        ]
      },
      {
        type: 'escape',
        stars: 2,
        gu: 'શેઠના ફોનથી આવેલી પોલીસની નજરથી બચીને શાંત થાઓ',
        en: 'Lose the 2-star police alert triggered by Sheth’s false report'
      },
      {
        type: 'talk',
        who: 'bhupatkaka',
        place: 'dhaba',
        gu: 'છકડો ઢાબે સુરક્ષિત મૂકીને ભૂપતકાકાને મળો',
        en: 'Park the chakdo safely at the Dhaba and talk to Bhupatkaka'
      }
    ],
    outro: [
      { who: 'bhupatkaka', gu: 'આય હાય! મારો છકડો પાછો આવી ગયો! એક નાનો ઘસરકો પણ નથી લાગ્યો!', en: 'Oh joy! My chakdo is back! Not even a tiny scratch on it!' },
      { who: 'jigo', gu: 'બસ બરફ પર થોડું સ્લાઈડ થયું કાકા, બાકી તો વડોદરાના રીંગ રોડ જેવું જ ચલાવ્યું.', en: 'It slid a bit on the ice Kaka, otherwise I drove it just like Vadodara Ring Road.' },
      { who: 'bhupatkaka', gu: 'જીગો, કીર્તિ શેઠે ખાલી મારો છકડો નહોતો પકડ્યો—એ હેતલના કસ્ટમરો પણ તોડવાની કોશિશ કરી રહ્યો છે.', en: 'Jigo, Kirti Sheth didn’t just grab my chakdo—he is also trying to poach Hetal’s dispatch customers.' }
    ],
    reward: 250
  },
  {
    id: 'm04_sev_usal_race',
    gu: 'સેવ ઉસળ એક્સપ્રેસ',
    en: 'Sev Usal Express',
    giver: 'hetal',
    placeAt: 'broadway',
    intro: [
      { who: 'hetal', gu: 'જીગો! ઈમરજન્સી કોલ છે! કોનેક્સસ આર્ટ્સ સેન્ટરમાં મોટો શિયાળુ કાર્યક્રમ છે અને ૫૦ પ્લેટ સેવ ઉસળનો ઓર્ડર આવ્યો છે.', en: 'Jigo! Emergency dispatch! There is a huge winter showcase at Conexus Arts Centre and an order for 50 plates of Sev Usal just dropped.' },
      { who: 'jigo', gu: 'ઓહો! આપણા વડોદરાનું સેવ ઉસળ?! કેનેડાના લોકોને આજે અસલી તરીનો સ્વાદ ચખાડી દઈએ!', en: 'Whoa! Our Vadodara Sev Usal?! Today we will let the folks in Regina taste real spicy tari!' },
      { who: 'hetal', gu: 'પણ સાંભળ, કીર્તિ શેઠના ભાઈબંધે પોતાની મોંઘી કાર લઈને એ જ કોન્ટ્રાક્ટ છીનવવાની શરત લગાવી છે.', en: 'Listen though, Kirti Sheth’s buddy took a fast car and bet he can steal that catering contract before us.' },
      { who: 'jigo', gu: 'કારવાળાઓને બરફના વળાંક પર આપણી રિક્ષાનો ટર્નિંગ રેડિયસ ખબર નથી હેતલબેન! હું ટાઈમ પહેલાં પહોંચી જઈશ.', en: 'Those car guys don’t know our rickshaw’s turning radius on snowy corners, Hetalben! I will beat the clock.' }
    ],
    steps: [
      {
        type: 'drive',
        vehicle: 'rickshaw',
        place: 'broadway',
        gu: 'બ્રોડવે એવન્યુ પર ગરમાગરમ સેવ ઉસળની પેટીઓ લોડ કરો',
        en: 'Bring the rickshaw to Broadway Avenue to load the hot Sev Usal crates'
      },
      {
        type: 'race',
        places: ['broadway', 'wascanalake', 'sciencecentre', 'conexus'],
        time: 140,
        gu: 'વસ્કાના લેક અને સાયન્સ સેન્ટર થઈને શેઠના હરીફ કરતાં પહેલાં કોનેક્સસ પહોંચો',
        en: 'Race past Wascana Lake and Science Centre to reach Conexus before Sheth’s rival',
        lines: [
          { who: 'hetal', gu: 'શાબાશ જીગો! રસ્તામાં કાળો બરફ છે, વળાંક પર હોર્ન મારીને સ્પીડ સંભાળજે!', en: 'Go Jigo! There is black ice ahead, tap the horn and hold your drift on the corners!' }
        ]
      },
      {
        type: 'deliver',
        item: 'sev_usal_boxes',
        place: 'conexus',
        count: 4,
        time: 90,
        gu: '૪ મોટા સેવ ઉસળના ડબ્બા સ્ટેજ પાછળ ડિલિવર કરો',
        en: 'Deliver 4 big boxes of Sev Usal to the Conexus stage entrance'
      }
    ],
    outro: [
      { who: 'hetal', gu: 'ભૂકા કાઢી નાખ્યા જીગો! કોનેક્સસના મેનેજરે પહેલો ચમચો ખાધો ને તરત બીજા વીકનો પણ ઓર્ડર લખાવી દીધો!', en: 'You crushed it Jigo! The Conexus manager took one spoonful and immediately booked us for next week too!' },
      { who: 'jigo', gu: 'પેલો કારવાળો હજી વસ્કાના પાસે બરફમાં ટાયર ઘસતો હશે! વડોદરાના સેવ ઉસળની સામે કોઈ ના ટકે.', en: 'That car guy is probably still spinning his tires by Wascana! Nothing beats Vadodara Sev Usal.' },
      { who: 'dhruvil', gu: 'હેતલબેન, જીગોભાઈ—જલ્દી યુનિવર્સિટી આવો! મેં સિટી રેકોર્ડ્સમાં કીર્તિ શેઠનું મોટું કૌભાંડ પકડ્યું છે!', en: 'Hetalben, Jigobhai—come to the University fast! I uncovered a massive scam by Kirti Sheth in city records!' }
    ],
    reward: 320
  },
  {
    id: 'm05_sheth_no_hisaab',
    gu: 'નકલી લીઝનો ખેલ',
    en: 'The Forged Lease Papers',
    giver: 'dhruvil',
    placeAt: 'university',
    intro: [
      { who: 'dhruvil', gu: 'જીગોભાઈ, મારા અર્બન પ્લાનિંગ પ્રોજેક્ટ માટે મેં વિક્ટોરિયા પાર્કની જમીનનો નકશો કાઢ્યો ને આંખો ફાટી ગઈ!', en: 'Jigobhai, for my urban planning project I pulled the Victoria Park land map and my eyes popped out!' },
      { who: 'jigo', gu: 'કેમ, ત્યાં નીચે કોઈ ખજાનો દટાયેલો છે કે શું?', en: 'Why, is there buried treasure down there or something?' },
      { who: 'dhruvil', gu: 'ખજાનો નહીં, કીર્તિ શેઠની ચાલાકી! ચંપામાસીની લારી જે જગ્યાએ ઉભી છે એ સીટીની હેરિટેજ પબ્લિક જગ્યા છે—શેઠની માલિકીની જ નથી!', en: 'Not treasure, Kirti Sheth’s scam! The spot where Champakmasi’s stall stands is city public heritage land—Sheth doesn’t own it at all!' },
      { who: 'jigo', gu: 'તો એ સાલો આટલા મહિનાથી માસી જોડેથી નકલી ભાડું વસૂલતો હતો?! એની તો...', en: 'So he has been collecting fake rent from Masi for months?! Wait till I...' },
      { who: 'dhruvil', gu: 'ધીરજ રાખો! શેઠનો એકાઉન્ટન્ટ એની કાળી એસયુવીમાં અસલી અને નકલી લીઝના કાગળિયાં લઈને ફરે છે. એને આંતરવો પડશે!', en: 'Hold on! Sheth’s accountant is driving around in a black SUV carrying the real and forged lease files. We need to intercept him!' }
    ],
    steps: [
      {
        type: 'talk',
        who: 'dhruvil',
        place: 'university',
        gu: 'ધ્રુવિલ પાસેથી શેઠની ગાડીનો રૂટ સમજી લો',
        en: 'Get the accountant’s SUV route details from Dhruvil'
      },
      {
        type: 'chase',
        vehicle: 'suv',
        route: ['legislature', 'cathedral', 'brandt'],
        gu: 'લેજિસ્લેચરથી કેથેડ્રલ થઈને શેઠના એકાઉન્ટન્ટની એસયુવીનો પીછો કરો',
        en: 'Chase Sheth’s accountant’s SUV from Legislature past Cathedral to Brandt',
        lines: [
          { who: 'jigo', gu: 'ઓ ભાઈ! ગાડી સાઈડમાં લે, એ ફાઈલ મારી માસીના ભવિષ્યની છે!', en: 'Hey buddy! Pull that SUV over, that folder holds my Masi’s future!' }
        ]
      },
      {
        type: 'collect',
        item: 'fake_lease_pages',
        count: 3,
        near: 'brandt',
        gu: 'ગાડીમાંથી બરફમાં ઉડેલા ૩ નકલી લીઝના પાનાં ભેગા કરો',
        en: 'Collect the 3 forged lease pages scattered in the snow near Brandt'
      },
      {
        type: 'goto',
        place: 'chaistall',
        radius: 10,
        gu: 'પુરાવા લઈને ચંપામાસીની ચાની લારીએ પાછા ફરો',
        en: 'Bring the evidence back to Champakmasi’s chai stall'
      }
    ],
    outro: [
      { who: 'champakmasi', gu: 'હેં ભગવાન! એટલે એ લાલચુ માણસ મને ખોટા કાગળો બતાવીને ડરાવતો હતો?', en: 'Oh heavens! So that greedy man was scaring me with forged papers all along?' },
      { who: 'dhruvil', gu: 'હા માસી, હવે આ પાનાં આપણે સિટી કાઉન્સિલમાં બતાવીશું એટલે એનો ખેલ ખતમ!', en: 'Yes Masi, once we show these pages to City Council his whole game is over!' },
      { who: 'jigo', gu: 'પણ એકાઉન્ટન્ટ ભાગીને શેઠને કહી દેશે કે આપણે કાગળ પકડી લીધા છે. માસી, આજ રાતે લારી પર ધ્યાન રાખવું પડશે.', en: 'But the accountant escaped and will warn Sheth we got the papers. Masi, we must guard the stall tonight.' }
    ],
    reward: 350
  },
  {
    id: 'm06_baraf_no_bhoom',
    gu: 'બરફનો પહાડ અને સ્નો પ્લો',
    en: 'Snowbank Ambush',
    giver: 'bhupatkaka',
    placeAt: 'dhaba',
    intro: [
      { who: 'bhupatkaka', gu: 'જીગો! ગજબ થઈ ગયો! વહેલી સવારે કીર્તિ શેઠે ભાડાના મજૂરો મોકલીને વિક્ટોરિયા પાર્કની લારી આગળ ૬ ફૂટ બરફનો ઢગલો ખડકી દીધો છે!', en: 'Jigo! Disaster! Early this morning Kirti Sheth hired a crew to dump a 6-foot wall of packed snow right around the Victoria Park stall!' },
      { who: 'jigo', gu: 'શું વાત કરે છે?! માસીની લારી બરફમાં દબાઈ ગઈ?', en: 'Are you serious?! Masi’s stall is snowed in?' },
      { who: 'bhupatkaka', gu: 'હા! ના કોઈ ગ્રાહક અંદર જઈ શકે છે, ના કોઈ ગાડી નીકળી શકે છે. નાના પાવડાથી સાફ કરતા તો સાંજ પડી જશે!', en: 'Yes! No customer can get in and no cart can move. Digging that out with small shovels will take until evening!' },
      { who: 'jigo', gu: 'પાવડા કોણ મારે કાકા? સ્ટેશન યાર્ડમાં સિટીનું સ્નો પ્લો ઊભું છે, મારો એક ઓળખીતો ત્યાં ચા પીવા આવે છે—લાવો એ જ દોડાવીને બરફ સાફ કરી દઉં!', en: 'Who needs shovels, Kaka? There is a city snow plow parked at the Station yard—let me bring that beast over and clear the block in one sweep!' },
      { who: 'bhupatkaka', gu: 'જલ્દી કર દીકરા, પવન બહુ તેજ છે, લારીમાં માસીનું સ્ટવ પણ ઠંડું પડી જશે!', en: 'Hurry son, the wind is brutal and Masi’s stove will freeze over!' }
    ],
    steps: [
      {
        type: 'goto',
        place: 'station',
        radius: 14,
        gu: 'રેલવે સ્ટેશન યાર્ડમાં જઈને સ્નો પ્લો ટ્રક મેળવો',
        en: 'Head to the Station yard to borrow the snow plow truck'
      },
      {
        type: 'drive',
        vehicle: 'plow',
        place: 'chaistall',
        gu: 'સ્નો પ્લો ચલાવીને ચાની લારી સુધીનો બરફ સાફ કરો',
        en: 'Drive the snow plow all the way to the chai stall to clear the blockade',
        lines: [
          { who: 'jigo', gu: 'આય હાય! આ તો આખું વડોદરાનું બુલડોઝર લાગે છે! હટો બધો બરફ સાઈડમાં!', en: 'Oh yeah! This feels like a massive Vadodara bulldozer! Clear out, snowbanks!' }
        ]
      },
      {
        type: 'honk',
        count: 5,
        place: 'chaistall',
        gu: 'રસ્તો ખૂલ્લો થયો છે એ જણાવવા ૫ વાર જોરદાર હોર્ન વગાડો',
        en: 'Honk 5 times at the chai stall to signal that the lane is open again'
      },
      {
        type: 'warm',
        seconds: 15,
        gu: 'બરફ સાફ કર્યા પછી ૧૫ સેકન્ડ ચા પીને શરીર ગરમ કરો',
        en: 'Warm up for 15 seconds with hot chai after clearing the snow'
      }
    ],
    outro: [
      { who: 'champakmasi', gu: 'ઓ મારો લાડકો! આખી શેરી ચમકાવી દીધી તેં તો, બરફનો કણ ના રહ્યો!', en: 'Oh my dear! You polished the whole street clean, not a speck of blocked snow left!' },
      { who: 'bhupatkaka', gu: 'અને જો—રસ્તો ખૂલતાં જ દસ ગ્રાહકો તો લાઈનમાં ઊભા રહી ગયા!', en: 'And look—the moment the lane opened, ten customers lined up right away!' },
      { who: 'constable', gu: 'ઓ જીગોભાઈ, સ્નો પ્લો યાર્ડમાં પાછું મૂક્યા પહેલાં એક મિનિટ પોલીસ સ્ટેશન બાજુ આવો, મોટી વાત કરવી છે.', en: 'Hey Jigobhai, before returning that plow, swing by Police HQ for a minute—we have something big to discuss.' }
    ],
    reward: 300
  },
  {
    id: 'm07_constable_ni_khabar',
    gu: 'કોન્સ્ટેબલની સિક્રેટ ટીપ',
    en: 'Constable’s Secret Tip-Off',
    giver: 'constable',
    placeAt: 'policehq',
    intro: [
      { who: 'jigo', gu: 'સાહેબ, સ્નો પ્લો તો હું ઉધાર લાવ્યો હતો, માસીનો રસ્તો ખોલવા બસ દસ મિનિટ માટે!', en: 'Officer, I only borrowed that snow plow for ten minutes to dig out Masi’s stall!' },
      { who: 'constable', gu: 'શાંતિ રાખો ભાઈ, હું ટિકિટ ફાડવા નથી બોલાવ્યો. ઊલટાનું, ચંપામાસીની આદુ-એલચી ચા વગર મારી નાઈટ શિફ્ટ નથી નીકળતી!', en: 'Relax, I didn’t call you for a ticket. Truth is, I can’t survive a night shift without Champakmasi’s ginger-cardamom chai!' },
      { who: 'jigo', gu: 'હેં?! મતલબ તમે પણ અમારી ટીમમાં છો?', en: 'Wait, really?! That means you are on our side?' },
      { who: 'constable', gu: 'કાયદાની હદમાં રહીને! અમને શંકા છે કે કીર્તિ શેઠ વેરહાઉસમાં જૂની તારીખનું દૂધ-માવો અને નકલી પરવાના વાળો સામાન સંતાડે છે. મને પુરાવા જોઈએ છે.', en: 'Within the law! We suspect Kirti Sheth stashes expired dairy crates and forged permit stock at the warehouse. Bring me hard proof.' }
    ],
    steps: [
      {
        type: 'talk',
        who: 'constable',
        place: 'policehq',
        gu: 'કોન્સ્ટેબલ પાસેથી સીલ કરેલા ગોદામની માહિતી લો',
        en: 'Get the warehouse lockup details from the Constable'
      },
      {
        type: 'goto',
        place: 'warehouse',
        radius: 14,
        gu: 'વેરહાઉસ જઈને કીર્તિ શેઠના માલની તપાસ કરો',
        en: 'Go to the warehouse and inspect Kirti Sheth’s stash'
      },
      {
        type: 'collect',
        item: 'smuggled_crates',
        count: 4,
        near: 'warehouse',
        gu: '૪ શંકાસ્પદ એક્સપાયર્ડ માલના બોક્સ પુરાવા તરીકે ભેગા કરો',
        en: 'Collect 4 suspicious expired-stock crates near the warehouse as evidence',
        lines: [
          { who: 'jigo', gu: 'અરે બાપ રે, ૨૦૧૯નો માવો અને નકલી સ્ટેમ્પ! આ શેઠ તો આખા શહેરને બીમાર પાડત!', en: 'Good grief, expired dairy from 2019 and fake stamps! Sheth would have poisoned the whole town!' }
        ]
      },
      {
        type: 'drive',
        vehicle: 'tempo',
        place: 'policehq',
        gu: 'પુરાવા ભરેલો ટેમ્પો પોલીસ હેડક્વાર્ટર પહોંચાડો',
        en: 'Drive the loaded tempo back to Police HQ'
      }
    ],
    outro: [
      { who: 'constable', gu: 'બસ જીગો, હવે કીર્તિ શેઠ પર વોરંટ નીકળવાની તૈયારી થઈ ગઈ સમજો!', en: 'That does it Jigo, consider the warrant on Kirti Sheth practically signed!' },
      { who: 'jigo', gu: 'એકદમ ફર્સ્ટ ક્લાસ કામ થયું સાહેબ! પણ કાયદાકીય પ્રોસેસમાં થોડા દિવસ લાગે તો ત્યાં સુધી માસીના વકીલની ફીનું શું?', en: 'First-class work officer! But if legal paperwork takes a few days, what about Masi’s legal filing fees until then?' },
      { who: 'hetal', gu: 'મેં એનો જોરદાર પ્લાન બનાવી દીધો છે! આજે સાંજે વસ્કાના લેકના બરફ પર આપણે રેજાઈનાનું પહેલું વિન્ટર ગરબા ફંડરેઝર કરીએ છીએ!', en: 'I already have a killer plan! Tonight on frozen Wascana Lake we are throwing Regina’s first Winter Garba fundraiser!' }
    ],
    reward: 400
  },
  {
    id: 'm08_garba_on_ice',
    gu: 'વસ્કાના પર વિન્ટર ગરબા',
    en: 'Garba on Wascana Ice',
    giver: 'hetal',
    placeAt: 'wascanalake',
    intro: [
      { who: 'hetal', gu: 'હાલ જીગો, આખું રેજાઈના આજે તાળીઓ પાડવાનું છે! મારી સાઉન્ડ સિસ્ટમવાળી ટ્રક લોડ છે.', en: 'Come on Jigo, all of Regina is going to clap tonight! My truck with the big speakers is loaded.' },
      { who: 'jigo', gu: 'હેતલબેન, -૩૫માં દાંડિયા કેવી રીતે રમીશું? લાકડી હાથમાંથી સરકીને સીધી બરફમાં ખૂંપી જશે!', en: 'Hetalben, how do we play dandiya at -35? The sticks will slip out of our mittens straight into the snow!' },
      { who: 'hetal', gu: 'અરે બધાએ બે-બે સ્વેટર અને ગ્લોવ્ઝ પહેર્યા છે! જયારે ઢોલ વાગશે ને ત્યારે ઠંડી આપોઆપ ભાગી જશે.', en: 'Everyone is wearing double sweaters and gloves! Once the dhol drops, the cold will run away on its own.' },
      { who: 'jigo', gu: 'સાચી વાત! વડોદરાના યુનાઈટેડ વે જેવો માહોલ વસ્કાના લેક પર જમાવી દઈએ!', en: 'True that! Let’s bring Vadodara Navratri energy straight onto Wascana Lake!' },
      { who: 'hetal', gu: 'પહેલા ટ્રક લઈને લેક પર આવ, જોરદાર હોર્ન વગાડીને ભીડ ભેગી કર, અને વિક્ટોરિયા પાર્કમાં દાંડિયાના બંડલ પહોંચાડ.', en: 'First drive the truck to the lake, blast the horn to gather the crowd, and deliver the dandiya bundles over at Victoria Park.' }
    ],
    steps: [
      {
        type: 'drive',
        vehicle: 'truck',
        place: 'wascanalake',
        gu: 'મ્યુઝિક ટ્રક લઈને વસ્કાના લેકના મેદાનમાં પહોંચો',
        en: 'Drive the sound-system truck to Wascana Lake'
      },
      {
        type: 'honk',
        count: 6,
        place: 'wascanalake',
        gu: 'આસપાસના બધા લોકોને ગરબામાં બોલાવવા ૬ વાર ટ્રકનો મધુર હોર્ન વગાડો',
        en: 'Blast the musical truck horn 6 times to call the crowd for Garba',
        lines: [
          { who: 'hetal', gu: 'એ હાલો! હોકી જર્સીવાળા કેનેડિયન ભાઈઓ પણ ગોળ ઘૂમવા લાઈનમાં આવી ગયા છે!', en: 'Let’s go! Even the local hockey-jersey folks jumped into the garba circle!' }
        ]
      },
      {
        type: 'deliver',
        item: 'dandiya_bundles',
        place: 'victoriapark',
        count: 5,
        time: 110,
        gu: 'વિક્ટોરિયા પાર્કના એન્ટ્રી ગેટ પર ૫ બંડલ દાંડિયા અને ગરમ પાસ પહોંચાડો',
        en: 'Deliver 5 bundles of dandiya sticks to the Victoria Park gathering point'
      },
      {
        type: 'warm',
        seconds: 12,
        gu: 'તાળીઓ વચ્ચે ૧૨ સેકન્ડ ગરમ ચા પીને તાજગી મેળવો',
        en: 'Take a 12-second chai warm-up break between rounds'
      }
    ],
    outro: [
      { who: 'hetal', gu: 'જબરું ફંડ ભેગું થયું જીગો! માસીની વકીલ ફી તો શું, નવા સોલાર હીટરના પણ પૈસા આવી ગયા!', en: 'Massive funds raised, Jigo! Not only are Masi’s legal fees covered, we even have enough for new stall heaters!' },
      { who: 'jigo', gu: 'મજા આવી ગઈ! પેલા ગોરા અંકલે તો ત્રણ તાળી ગરબામાં આખા બરફ પર ચક્કર મારી દીધું!', en: 'What a blast! That local uncle spun three circles on the ice without dropping a beat!' },
      { who: 'champakmasi', gu: 'જીગો, જલ્દી આવ—કોઈએ મારી લારીના નામે મ્યુઝિયમ આગળ ખરાબ કુલ્ફી અને નકલી પરવાના ફેલાવ્યા છે!', en: 'Jigo, come quick—someone is using my stall’s name to push fake frozen kulfi carts near the Museum!' }
    ],
    reward: 420
  },
  {
    id: 'm09_kulfi_no_khel',
    gu: 'શિયાળામાં કુલ્ફીનું ષડયંત્ર',
    en: 'The Winter Kulfi Frame-Up',
    giver: 'champakmasi',
    placeAt: 'chaistall',
    intro: [
      { who: 'champakmasi', gu: 'આ માણસ હદ બહાર નીકળી ગયો છે જીગો! -૩૦ ડિગ્રીમાં કોઈ કુલ્ફી વેચે?!', en: 'This man has crossed every line, Jigo! Who sells frozen kulfi at -30 degrees?!' },
      { who: 'jigo', gu: 'માસી, શિયાળામાં કુલ્ફી તો શોખથી લોકો ખાય છે, પણ એમાં લફડું શું છે?', en: 'Masi, some people eat winter kulfi for fun, but what is the scam here?' },
      { who: 'champakmasi', gu: 'કીર્તિ શેઠના છોકરાઓ મ્યુઝિયમ અને સાયન્સ સેન્ટર પાસે મારી લારીનું બોર્ડ લગાવીને વાસી કુલ્ફી વહેંચે છે, ને ઉપરથી હેલ્થ ઈન્સ્પેક્ટરને ફોન કર્યો છે!', en: 'Kirti Sheth’s boys put my stall’s signboard near the Museum and Science Centre, handing out stale kulfi, and then phoned the health inspector!' },
      { who: 'jigo', gu: 'ઓહો, એટલે ઈન્સ્પેક્ટર તમારી ચાની લારી બંધ કરી દે એવો પ્લાન છે! માસી તમે ચા ઉકાળો, હું એ સ્કૂટરવાળાઓને પકડું છું.', en: 'Aha, so his plan is to get the inspector to shut your chai stall down! Masi keep the kettle boiling, I am catching those scooter riders.' }
    ],
    steps: [
      {
        type: 'talk',
        who: 'champakmasi',
        place: 'chaistall',
        gu: 'ચંપામાસી પાસેથી નકલી બોર્ડની ઓળખ જાણી લો',
        en: 'Confirm the fake signboard details with Champakmasi'
      },
      {
        type: 'chase',
        vehicle: 'scooter',
        route: ['museum', 'sciencecentre', 'wascanalake'],
        gu: 'મ્યુઝિયમથી સાયન્સ સેન્ટર થઈને ભાગતા નકલી કુલ્ફી સ્કૂટરનો પીછો કરો',
        en: 'Chase the decoy kulfi scooter from Museum past Science Centre toward Wascana Lake',
        lines: [
          { who: 'jigo', gu: 'અલ્યા ઠંડીમાં સ્કૂટર પર ક્યાં ભાગે છે? તારી કુલ્ફી તો રસ્તામાં જ પથ્થર થઈ જશે!', en: 'Hey, where are you speeding on a scooter in this freeze? Your kulfi is already solid granite!' }
        ]
      },
      {
        type: 'collect',
        item: 'fake_permits',
        count: 3,
        near: 'sciencecentre',
        gu: 'સાયન્સ સેન્ટર પાસે ફેંકેલા ૩ નકલી ફૂડ પરવાના જપ્ત કરો',
        en: 'Collect the 3 forged food permits dropped near Science Centre'
      },
      {
        type: 'escape',
        stars: 2,
        gu: 'ખોટી ફરિયાદ પર દોડી આવેલી પેટ્રોલ ગાડીથી બચીને શાંતિથી નીકળી જાઓ',
        en: 'Evade the 2-star patrol alert from the false disturbance call'
      },
      {
        type: 'goto',
        place: 'library',
        radius: 12,
        gu: 'સીટી ઓફિસના ક્લાર્કને લાયબ્રેરી બહાર નકલી પરવાના સોંપી દો',
        en: 'Deliver the fake permits to the city clerk outside the Library'
      }
    ],
    outro: [
      { who: 'dhruvil', gu: 'જીગોભાઈ, ક્લાર્કે તરત જ રિપોર્ટમાં લખી દીધું કે ચંપામાસીની લારી ૧૦૦% અસલી અને ચોખ્ખી છે!', en: 'Jigobhai, the clerk immediately filed in the report that Champakmasi’s stall is 100% genuine and spotless!' },
      { who: 'jigo', gu: 'ને પેલા શેઠનો સ્કૂટરવાળો ડરીને માસીની માફી માંગતો હતો! હવે એનો છેલ્લો દાવ પણ ઊંધો પડ્યો.', en: 'And Sheth’s scooter guy panicked and apologized to Masi! His last dirty trick backfired too.' }
    ],
    reward: 450
  },
  {
    id: 'm10_highway_dhamal',
    gu: 'કાકાની ટ્રક અને અસલી દસ્તાવેજ',
    en: 'Kaka’s Truck & The Heritage Deed',
    giver: 'bhupatkaka',
    placeAt: 'dhaba',
    intro: [
      { who: 'bhupatkaka', gu: 'જીગો, તૈયાર થઈ જા—આજે મારા જૂના સપનાની ટ્રક મેદાનમાં ઉતારવાની છે!', en: 'Jigo, get ready—today we bring my pride-and-joy highway truck onto the field!' },
      { who: 'jigo', gu: 'વાહ કાકા! "વડોદરા થી રેજાઈના" લખેલી મોટી ટ્રક?! શું લઈ જવાનું છે?', en: 'Whoa Kaka! The big decorated truck?! What are we hauling?' },
      { who: 'bhupatkaka', gu: 'રેલવે ફ્રેઈટ ડેપોથી માસીના જૂના હેરિટેજ સ્ટોલ રજિસ્ટ્રેશનના અસલી કાગળો અને વડોદરાના મસાલા આવ્યા છે. પણ સિટી હોલમાં ૪ વાગ્યા પહેલાં જમા ના કરાવ્યા તો કાલે સુનાવણી અટકી જશે!', en: 'Masi’s original heritage stall registration papers and fresh Vadodara spices arrived at the rail freight depot. If we don’t submit them at City Hall before 4 PM, tomorrow’s hearing gets delayed!' },
      { who: 'jigo', gu: 'પણ બહાર રસ્તાઓ પર ભારે બરફ છે, અને શેઠના ગુંડા ટ્રાફિક જામ કરાવવા ઊભા હશે!', en: 'Wait, the roads are icy and Sheth’s thugs will try to box us in at intersections!' },
      { who: 'bhupatkaka', gu: 'એટલે જ તો મારી ૧૦ ટનવાળી ટ્રક આપી રહ્યો છું! એનું હોર્ન વગાડજે એટલે રસ્તો આપોઆપ ખૂલી જશે!', en: 'That is why I am handing you my 10-ton rig! Hit that air horn and traffic will part like magic!' }
    ],
    steps: [
      {
        type: 'drive',
        vehicle: 'truck',
        place: 'dhaba',
        gu: 'ઢાબાથી શણગારેલી મોટી ટ્રક બહાર કાઢો',
        en: 'Take the decorated highway truck out from the Dhaba'
      },
      {
        type: 'race',
        places: ['dhaba', 'station', 'brandt', 'cityhall'],
        time: 160,
        gu: 'સ્ટેશન અને બ્રાન્ડ્ટ થઈને સમય પૂરો થાય તે પહેલાં સિટી હોલ પહોંચો',
        en: 'Race through Station and Brandt to reach City Hall before time runs out',
        lines: [
          { who: 'bhupatkaka', gu: 'ધીમે ચલાવજે પણ રોકાતો નહીં જીગો! મોટા વળાંક પહેલાં બ્રેક મારજે!', en: 'Keep rolling steady Jigo, don’t stop! Brake early before the wide turns!' }
        ]
      },
      {
        type: 'honk',
        count: 4,
        place: 'cityhall',
        gu: 'ધ્રુવિલને બોલાવવા સિટી હોલ આગળ ૪ વાર ટ્રકનો હોર્ન વગાડો',
        en: 'Sound the truck horn 4 times outside City Hall to signal Dhruvil'
      },
      {
        type: 'talk',
        who: 'dhruvil',
        place: 'cityhall',
        gu: 'ધ્રુવિલને હેરિટેજ દસ્તાવેજો સોંપી દો',
        en: 'Hand over the heritage registration documents to Dhruvil'
      }
    ],
    outro: [
      { who: 'dhruvil', gu: 'એન્ટ્રી થઈ ગઈ જીગોભાઈ! સિટી હોલે કીર્તિ શેઠના બધા બેંક ખાતા અને નકલી કોન્ટ્રાક્ટ ફ્રીઝ કરી દીધા!', en: 'Filed and stamped, Jigobhai! City Hall just froze Kirti Sheth’s fake contracts and accounts!' },
      { who: 'bhupatkaka', gu: 'હાશ! હવે એ બૂટ પહેરીને ભાગવાની તૈયારીમાં હશે. કોન્સ્ટેબલને ખબર આપી દો!', en: 'Phew! Now he will probably lace up his boots and try to skip town. Alert the Constable!' }
    ],
    reward: 500
  },
  {
    id: 'm11_sheth_ni_bhagdod',
    gu: 'કીર્તિ શેઠની ભાગદોડ',
    en: 'Kirti Sheth’s Getaway',
    giver: 'constable',
    placeAt: 'legislature',
    intro: [
      { who: 'constable', gu: 'જીગો, અલર્ટ! અમને સમાચાર મળ્યા છે કે કીર્તિ શેઠે પોતાની બધી કેશ અને ડિસ્પેચનો રોકડ બોક્સ ગાડીમાં ભરીને શહેર છોડવાની તૈયારી કરી છે!', en: 'Jigo, red alert! We got word Kirti Sheth packed his cash and the stolen dispatch cashbox into his sedan and is making a run for the edge of town!' },
      { who: 'jigo', gu: 'એ ડિસ્પેચના પૈસા હેતલબેનના ડ્રાઈવરોના પગારના હતા! એને શહેરની બહાર પગ મૂકવા નહીં દઉં!', en: 'That dispatch cashbox was wages for Hetalben’s drivers! I won’t let him set one tire outside Regina!' },
      { who: 'constable', gu: 'મારી બેકઅપ જીપ બ્લોક થઈ ગઈ છે બરફમાં—તું કોર્નવોલ પાસેથી ૪x૪ એસયુવી લઈને એની સેડાનને ઘેર!', en: 'My backup cruiser is stuck behind a snowdrift—grab the 4x4 SUV at Cornwall and cut off his sedan!' },
      { who: 'jigo', gu: 'હા સાહેબ! આજે તો બરફ પર પણ વડોદરાના ટ્રાફિક જેવો કટ મારીને શેઠને ઊભો રાખીશ!', en: 'Yes sir! Today I will pull a Vadodara-traffic overtake right on the snow and box Sheth in!' }
    ],
    steps: [
      {
        type: 'talk',
        who: 'constable',
        place: 'legislature',
        gu: 'લેજિસ્લેચર પાસે કોન્સ્ટેબલ પાસેથી શેઠની ગાડીનો નંબર લો',
        en: 'Get Sheth’s sedan plate info from the Constable at the Legislature'
      },
      {
        type: 'drive',
        vehicle: 'suv',
        place: 'cornwall',
        gu: '૪x૪ એસયુવી લઈને કોર્નવોલ જંક્શન પર નાકાબંધી કરો',
        en: 'Drive the 4x4 SUV to intercept at Cornwall junction'
      },
      {
        type: 'chase',
        vehicle: 'sedan',
        route: ['cornwall', 'broadway', 'cathedral', 'station'],
        gu: 'કોર્નવોલથી સ્ટેશન સુધી કીર્તિ શેઠની સેડાનનો પીછો કરીને તેને રોકો',
        en: 'Chase Kirti Sheth’s sedan from Cornwall through Broadway and Cathedral to the Station',
        lines: [
          { who: 'kirtiseth', gu: 'અરે એ ઓટોવાળા, મારી પાછળથી હટ! તને ખબર નથી હું કોણ છું?!', en: 'Hey rickshaw boy, get off my bumper! Do you know who I am?!' },
          { who: 'jigo', gu: 'તમે જે હો એ શેઠ, પણ માસીની ચા અને હેતલના પૈસા પાછા આપ્યા વગર જવા નહીં દઉં!', en: 'Whoever you are Sheth, you aren’t leaving without returning Masi’s peace and Hetal’s cash!' }
        ]
      },
      {
        type: 'escape',
        stars: 3,
        gu: 'અફરાતફરી વચ્ચે ખોટા સિગ્નલના ૩ સ્ટાર ચેઝથી બચીને નીકળી જાઓ',
        en: 'Clear the 3-star pursuit heat after the high-speed downtown chase'
      },
      {
        type: 'goto',
        place: 'policehq',
        radius: 12,
        gu: 'જપ્ત કરેલું કેશબોક્સ લઈને પોલીસ હેડક્વાર્ટર પહોંચો',
        en: 'Deliver the recovered cashbox to Police HQ'
      }
    ],
    outro: [
      { who: 'constable', gu: 'સલામ છે જીગો! કીર્તિ શેઠ સ્ટેશન પાસે બરફમાં ફસાઈ ગયો અને અમે હથકડી પહેરાવી દીધી!', en: 'Salute to you, Jigo! Kirti Sheth spun out in a snowbank by the Station and we cuffed him right there!' },
      { who: 'kirtiseth', gu: 'મારો વકીલ બધાને જોઈ લેશે... અરે બાપ રે, આ ઠંડીમાં પોલીસ વાનનું હીટર તો ચાલુ કરો!', en: 'My lawyer will deal with all of you... oh good grief, at least turn on the heater in this police van!' },
      { who: 'jigo', gu: 'હવે જેલની કોફી પીજો શેઠ, અમારી લારીની મસાલા ચા તમારા નસીબમાં નથી!', en: 'Enjoy jailhouse coffee now Sheth, our stall’s masala chai isn’t in your destiny!' }
    ],
    reward: 650
  },
  {
    id: 'm12_garam_chai_jindabad',
    gu: 'ગરમ ચા જિંદાબાદ!',
    en: 'Long Live Garam Chai!',
    giver: 'champakmasi',
    placeAt: 'victoriapark',
    intro: [
      { who: 'champakmasi', gu: 'જીગો! આજે આખું વિક્ટોરિયા પાર્ક હસે છે દીકરા! સિટી કાઉન્સિલે આપણી ચાની લારીને હેરિટેજ લાયસન્સ આપી દીધું!', en: 'Jigo! All of Victoria Park is smiling today, son! City Council officially granted our chai stall a heritage permit!' },
      { who: 'jigo', gu: 'જય હો માસી! અને સાંભળ્યું કે જજે કીર્તિ શેઠને ૨૦૦ કલાક પાર્કનો બરફ સાફ કરવાની કોમ્યુનિટી સર્વિસ આપી છે?', en: 'Victory, Masi! And did you hear the judge gave Kirti Sheth 200 hours of community service shoveling park snow?' },
      { who: 'hetal', gu: 'હા હા! કાલે સવારે એ પાવડો લઈને આપણી સામે ઊભો હશે! આજે તો આખી ટીમની મોટી પાર્ટી બને છે.', en: 'Haha! Tomorrow morning he will be out here with a shovel! Today calls for a giant team celebration.' },
      { who: 'bhupatkaka', gu: 'ઢાબા પર મેં જલેબી અને ફાફડા તૈયાર રાખ્યા છે! જીગો, તારી વાહલી રિક્ષા લઈ આવ ને બધો જલસો વિક્ટોરિયા પાર્ક લઈ આવ!', en: 'I kept fresh jalebi and fafda ready at the Dhaba! Jigo, bring your trusty rickshaw and haul the feast over to Victoria Park!' }
    ],
    steps: [
      {
        type: 'drive',
        vehicle: 'rickshaw',
        place: 'dhaba',
        gu: 'તમારી ઓળખ સમી લીલી-પીળી રિક્ષા લઈને ભૂપતકાકાના ઢાબા પર જાઓ',
        en: 'Drive your iconic green-and-yellow rickshaw to Bhupatkaka’s Dhaba'
      },
      {
        type: 'collect',
        item: 'jalebi_fafda_trays',
        count: 4,
        near: 'dhaba',
        gu: 'ઢાબા પાસેથી ૪ ટ્રે ગરમાગરમ જલેબી-ફાફડા લોડ કરો',
        en: 'Collect 4 trays of fresh jalebi and fafda near the Dhaba'
      },
      {
        type: 'deliver',
        item: 'victory_chai',
        place: 'victoriapark',
        count: 6,
        time: 120,
        gu: 'વિક્ટોરિયા પાર્કની જીતની ઉજવણીમાં ૬ ગરમ પાર્સલ સમયસર પહોંચાડો',
        en: 'Deliver all 6 celebration feast parcels to Victoria Park on time',
        lines: [
          { who: 'jigo', gu: 'ખસી જાઓ રેજાઈના, વડોદરાની જીતની સવારી આવી રહી છે!', en: 'Make way Regina, Vadodara’s victory parade is rolling through!' }
        ]
      },
      {
        type: 'honk',
        count: 8,
        place: 'chaistall',
        gu: 'ચંપામાસીની લારી આગળ ૮ વાર ખુશીથી હોર્ન વગાડો',
        en: 'Honk 8 celebratory times in front of Champakmasi’s chai stall'
      },
      {
        type: 'warm',
        seconds: 15,
        gu: 'મિત્રો સાથે લારીની ગરમાગરમ ચા અને તાપણીનો ૧૫ સેકન્ડ આનંદ માણો',
        en: 'Enjoy 15 seconds of hot chai and warmth around the stall with everyone'
      },
      {
        type: 'talk',
        who: 'champakmasi',
        place: 'chaistall',
        gu: 'ચંપામાસીના આશીર્વાદ લો',
        en: 'Talk to Champakmasi to wrap up the victory'
      }
    ],
    outro: [
      { who: 'champakmasi', gu: 'જીગો, તું ભણવા આયો’તો ને અમારા આખા પરિવારનું દિલ જીતી ગયો. તારા વગર આ લારી ના બચી હોત.', en: 'Jigo, you came here to study and ended up winning our whole family’s heart. This stall wouldn’t have survived without you.' },
      { who: 'hetal', gu: 'અને ડિસ્પેચમાં હવે રિક્ષાઓની પૂરી ફ્લીટ ચાલશે! ભાઈ, રેજાઈનાની ઠંડી પણ આપણા જુસ્સા આગળ હારી ગઈ!', en: 'And dispatch is expanding to a whole fleet of rickshaws! Even Regina’s winter surrendered to our spirit!' },
      { who: 'jigo', gu: 'બહાર -૪૦ હોય કે વડોદરાનું +૪૫, જ્યાં સુધી હાથમાં કુલ્હડમાં ગરમ ચા અને સાથમાં પોતાના માણસો છે—ત્યાં સુધી મોજ જ મોજ છે!', en: 'Whether it is -40 outside or +45 in Vadodara, as long as there is hot chai in hand and your people beside you—life is pure joy!' }
    ],
    reward: 1000
  }
];

export const PED_LINES = [
  { gu: 'અરે ભઈ, આટલી ઠંડીમાં તો નાકનું ટેરવું પણ બરફ થઈ ગયું!', en: 'Man, in this cold even the tip of my nose turned into an ice cube!' },
  { gu: 'કાં બકા, ચંપામાસીની લારીએ ચા ઉકળે છે કે નહીં?', en: 'Hey buddy, is the chai boiling at Champakmasi’s stall or what?' },
  { gu: 'વડોદરામાં પંખો ફૂલ પર ચાલતો, ને અહીં હીટર ફૂલ પર ચાલે છે!', en: 'In Vadodara the ceiling fan ran on full blast, and here the heater runs on full blast!' },
  { gu: 'આજે તો હવામાં એટલો ઠંડો પવન છે કે દાઢી પણ કડક થઈ ગઈ.', en: 'The wind is so biting today even my beard froze stiff.' },
  { gu: 'મારા બૂટ બરફમાં ચીપકી ગયા છે, જરા ધક્કો મારજે ને ભઈ!', en: 'My boots are stuck in a snowbank, give me a hand bro!' },
  { gu: 'રેજાઈનામાં બે જ સીઝન હોય છે: શિયાળો અને શિયાળાની તૈયારી!', en: 'Regina only has two seasons: winter and getting ready for winter!' },
  { gu: 'શું કે છે ભાઈ? આજે સાંજે સેવ ઉસળ ખાવા જવું છે?', en: 'What’s up bro? Want to go grab Sev Usal this evening?' },
  { gu: 'અલ્યા, બ્લોક હીટરનો વાયર કોણ ખેંચી ગયું મારી ગાડીમાંથી?!', en: 'Hey, who unplugged the block heater cord from my car?!' },
  { gu: 'એક કપ કડક ચા મળી જાય તો હમણાં જ વડોદરા સુધી ચાલી જાઉં!', en: 'Give me one cup of strong chai and I could walk all the way to Vadodara!' },
  { gu: 'જો ને, આ બરફમાં પણ હંસલા કેવા આરામથી ફરે છે!', en: 'Look at that, even the geese strut around like bosses in this snow!' },
  { gu: 'મારી મમ્મી વિડિયો કોલમાં પૂછતી હતી કે ત્યાં બરફ ખાંડ જેવો ગળ્યો હોય છે?', en: 'My mom asked on video call if the snow here tastes sweet like sugar!' },
  { gu: 'એકદમ ફર્સ્ટ ક્લાસ તડકો નીકળ્યો છે, પણ તાપ તો જરાય નથી લાગતો!', en: 'First-class sunshine outside, yet zero actual heat!' },
  { gu: 'વસ્કાના તળાવ પર આજે તો સીધી સ્કેટિંગ થાય એમ લાગે છે.', en: 'Looks like you could ice-skate straight across Wascana Lake today.' },
  { gu: 'ભાઈ, વિક્ટોરિયા પાર્કની લારીએ કઈ બાજુથી જવાનું?', en: 'Bro, which way is the stall at Victoria Park?' },
  { gu: 'મારો ફોન ૮૦ ટકા બેટરી પર ઠંડીથી બંધ થઈ ગયો!', en: 'My phone shut down from the cold at 80 percent battery!' },
  { gu: 'ઓટો રિક્ષા જોઈને તો જાણે ફતેહગંજમાં પાછો આવી ગયો એવું લાગ્યું!', en: 'Seeing an auto rickshaw made me feel like I am back in Fatehgunj!' },
  { gu: 'આ ગાયને સ્વેટર કોણે પહેરાવ્યું? મસ્ત લાગે છે હોં!', en: 'Who put a knitted sweater on that cow? Looks awesome though!' },
  { gu: 'સવારના સાત વાગ્યે બસની રાહ જોવી એ મોટી તપસ્યા છે ભાઈ.', en: 'Waiting for the bus at seven in the morning is pure penance, bro.' },
  { gu: 'ભઈ, જરાક સાઈડમાં ચાલજો, નીચે કાળો બરફ છે!', en: 'Brother, step carefully, there is black ice right underneath!' },
  { gu: 'આજે તો ઢાબાના સરસોં શાક અને રોટલા યાદ આવી ગયા.', en: 'Today I am seriously craving hot dhaba rotis and curry.' },
  { gu: 'કોણે કીધું હતું કે કેનેડામાં ખાલી સફેદ બરફ જ હોય—અહીં તો મસ્ત ખમણ પણ મળે છે!', en: 'Who said Canada is only white snow—we even get fluffy khaman right here!' },
  { gu: 'હું પાંચ મિનિટ પહેલાં ઘરેથી નીકળ્યો ને મારી મફલર લોખંડ જેવી કડક થઈ ગઈ.', en: 'I left home five minutes ago and my muffler froze stiff like iron.' },
  { gu: 'મારો રૂમમેટ -૩૫માં પણ આઈસ ક્રીમ ઓર્ડર કરે છે, બોલો!', en: 'My roommate orders ice cream even at -35, can you believe it!' },
  { gu: 'પરીક્ષાનું ટેન્શન ઓછું હતું તે અહીં વિન્ડચિલ -૪૫ આવ્યું!', en: 'As if exam stress wasn’t enough, now windchill hit -45!' },
  { gu: 'અરે બેન, તમારો સ્વેટર મસ્ત છે, ક્યાંથી લીધો?', en: 'Hey sister, lovely sweater, where did you pick it up?' },
  { gu: 'કાલે રાતે બરફ એટલો પડ્યો કે મારી સાયકલ તો ગુમ જ થઈ ગઈ!', en: 'It snowed so much last night my bicycle completely vanished!' },
  { gu: 'ચાલો ભાઈ, જલ્દી પગ ઉપાડો, દાબેલીવાળાની ભીડ વધી જશે.', en: 'Come on bro, pick up the pace before the dabeli line gets huge.' },
  { gu: 'સુરસાગરના કિનારે સાંજે બેસવાની મજા અહીં વસ્કાનામાં મળે છે.', en: 'That evening breeze by Sursagar Lake back home—I get the same vibe at Wascana.' },
  { gu: 'આ ટોપી કાન પર બરાબર ખેંચી લો, પવન સીધો મગજમાં ઘૂસે છે.', en: 'Pull that beanie over your ears properly, the wind goes straight into your skull.' },
  { gu: 'મારી દાદી કે છે કે ત્રણ જોડી મોજા પહેરો તો જ સાચો શિયાળો જીતાય.', en: 'My grandma says you need three pairs of socks to survive a real winter.' },
  { gu: 'અહીંના રસ્તા સીધા તો છે, પણ વળાંક પર ગાડી ડાન્સ કરવા માંડે છે!', en: 'The streets here are straight enough, until your car starts dancing on a turn!' },
  { gu: 'કીર્તિ શેઠ બધાને હેરાન કરે છે, કોઈક એનો ઈલાજ લાવો યાર.', en: 'Kirti Sheth bothers everyone around here, someone needs to sort him out.' },
  { gu: 'કોનેક્સસમાં આજે મસ્ત પ્રોગ્રામ છે, ચાલ જોવા જઈએ?', en: 'There is a great show at Conexus tonight, want to head over?' },
  { gu: 'મફલર બાંધીને બોલું છું એટલે મારો અવાજ રેડિયો જેવો લાગે છે!', en: 'Talking through my scarf makes my voice sound like an old radio!' },
  { gu: 'ભાઈ, પાણીપુરી ખાવી છે પણ તીખું પાણી ઠંડું લાગે તો કેવું લાગશે?', en: 'Bro, I crave panipuri, though spicy cold water at -30 feels wild!' },
  { gu: 'વડોદરાના ખમણનો સ્વાદ આખા સસ્કેચવનમાં ફેમસ થઈ ગયો છે.', en: 'Vadodara khaman has become famous across all of Saskatchewan.' },
  { gu: 'જો ને પેલી બસ કેવી ધીમે ધીમે સરકે છે, જાણે લગ્નનો વરઘોડો!', en: 'Look how slowly that bus is creeping, like a wedding procession!' },
  { gu: 'બસ હવે એપ્રિલ આવે તો થોડો પરસેવો જોવા મળે!', en: 'Just waiting for April so we remember what sweating feels like!' },
  { gu: 'હેતલબેનના ગરબા ક્લાસમાં મારું નામ લખાવ્યું કે નહીં?', en: 'Did you put your name down for Hetalben’s Garba class yet?' },
  { gu: 'મારો હાથ ગ્લોવ્ઝમાં પણ ઠંડો છે, હવે બે કપ ચા પીવી જ પડશે.', en: 'My hands are freezing even inside gloves, gotta drink two cups of chai now.' },
  { gu: 'સાયન્સ સેન્ટર આગળ તો બરફનું પૂતળું પણ કાંપતું હોય એવું લાગે છે.', en: 'Even the snow sculpture outside the Science Centre looks like it’s shivering.' },
  { gu: 'એ ભાઈ, રિક્ષામાં બેસીશું? પગ તો ચાલવાની ના પાડે છે.', en: 'Hey bro, should we take the rickshaw? My legs refuse to walk.' },
  { gu: 'સાંજે પાંચ વાગ્યે જ રાત પડી જાય એ કેવું ગજબ કહેવાય!', en: 'How crazy is it that night falls at five in the evening!' },
  { gu: 'મારા પાડોશીએ આજે બરફના ઢગલામાં પોતાની કાર ચાલુ રાખીને ભૂલી ગયો.', en: 'My neighbor left his car idling in a snowbank and forgot where he parked it.' },
  { gu: 'તમે એમ.એસ.યુ.માં હતા? હું પણ ફતેહગંજની ચા પીને મોટો થયો છું!', en: 'You went to MSU? I grew up drinking Fatehgunj chai too!' },
  { gu: 'શું મસ્ત સુગંધ આવે છે! નક્કી ક્યાંક ઊંધિયું બને છે!', en: 'What an incredible aroma! Someone is definitely cooking undhiyu nearby!' },
  { gu: 'બસ આ મંકી કેપ ઉતારવાનું મન જ નથી થતું માર્ચ સુધી.', en: 'Honestly I don’t feel like taking off this monkey cap until March.' },
  { gu: 'જીગો, આજે તારી રિક્ષાનો હોર્ન એકદમ ટનાટન વાગે છે હોં!', en: 'Jigo, your rickshaw horn sounds extra crisp today!' },
  { gu: 'આ રોડ પર સ્નો પ્લો વાળા કાકા અસલી સુપરહીરો છે.', en: 'The snow plow drivers on this road are the real superheroes.' },
  { gu: 'ભાઈ, એક મસાલા પાન ખાઈ લઈએ એટલે ગળામાં થોડી ગરમી આવે.', en: 'Bro, let’s grab a masala paan so our throats warm up a bit.' },
  { gu: 'જો ને, બિલ્ડિંગના કાચ પર સવારનો તડકો કેવો સોના જેવો ચમકે છે.', en: 'Look how the morning sun shines like gold on the glass buildings.' },
  { gu: 'મારો ભાઈબંધ પહેલી વાર બરફ જોઈને તરત સેલ્ફી લેવા ગયો ને લપસી પડ્યો!', en: 'My friend saw snow for the first time, went for a selfie, and immediately slipped!' },
  { gu: 'જલ્દી ઘરે જા, મમ્મીએ ગરમાગરમ ખીચડી-કઢી બનાવી છે.', en: 'Head home quick, mom made piping hot khichdi and kadhi.' },
  { gu: 'કાં ભાઈ, આજે ડિસ્પેચમાં બહુ ઓર્ડર ચાલે છે ને?', en: 'Hey bro, lots of dispatch rides coming in today?' },
  { gu: 'કેથેડ્રલ એરિયામાં કોફી કરતાં આપણી કીટલીની ચા વધારે ચાલે છે.', en: 'Even in the Cathedral area, our kettle chai beats fancy coffee.' },
  { gu: 'ભૂપતકાકાની વાતો સાંભળીને તો અડધી ઠંડી એમ જ ઉડી જાય છે.', en: 'Listening to Bhupatkaka’s stories melts half the winter chill right away.' },
  { gu: 'મારું નાક લાલ ટામેટા જેવું થઈ ગયું છે, હસતો નહીં હોં!', en: 'My nose turned as red as a tomato, don’t you dare laugh!' },
  { gu: 'લાયબ્રેરીમાં હીટર બહુ મસ્ત છે, આખો દિવસ બહાર નીકળવાનું મન જ નથી થતું.', en: 'The library heater is so nice, makes you never want to step outside all day.' },
  { gu: 'અરે વાહ, રસ્તા પર કેવા મસ્ત રંગબેરંગી તોરણ બાંધ્યા છે!', en: 'Oh nice, look at those colorful torans strung across the street!' },
  { gu: 'તમે અલકાપુરી બાજુના છો? ચાલો, ચાની પાર્ટી મારા તરફથી!', en: 'You are from the Alkapuri side? Come on, chai treat is on me!' },
  { gu: 'આટલી ઠંડીમાં દોડવું એના કરતાં વડાપાંઉ ખાઈને બેસવું સારું.', en: 'Instead of jogging in this freeze, better to sit and eat a vadapav.' },
  { gu: 'સાંભળ્યું છે કે રાતે બરફનું તોફાન આવવાનું છે, જલ્દી ઘરે પહોંચજો.', en: 'Heard a blizzard might roll in tonight, get home safe and early.' },
  { gu: 'રેજાઈનાની પોલીસ પણ બહુ પોલાઈટ છે ભાઈ, હસીને વાત કરે છે!', en: 'Even the police in Regina are polite bro, they talk with a smile!' },
  { gu: 'આ ગલીમાં ગરમ ગાંઠિયાની દુકાન ખોલીએ તો લાઈન લાગે!', en: 'If someone opens a hot ganthiya shop on this lane, there would be a line around the block!' },
  { gu: 'મેં તો ચપ્પલમાં પણ ઊનના મોજા પહેરવાનું ચાલુ કરી દીધું છે—ક્રેઝ ના સમજતો!', en: 'I started wearing wool socks with sandals—don’t judge the winter fashion!' },
  { gu: 'બોર્ડ પર ગુજરાતી લખેલું વાંચીને જ આંખોને ટાઢક વળી ગઈ.', en: 'Just reading Gujarati on the shop signs brings joy to the eyes.' },
  { gu: 'અરે જીગો, આજે કોલેજ બાજુ જતો હોય તો મને પણ ઉતારતો જજે ને.', en: 'Hey Jigo, if you’re heading toward campus, drop me off on the way.' },
  { gu: 'બધું બરાબર છે ને ભઈ? બસ હસતા રહો એટલે -૪૦ પણ +૨૦ લાગે!', en: 'Everything good, brother? Keep smiling and even -40 feels like +20!' },
  { gu: 'ઘરે જઈને બ્લેન્કેટમાં ઘૂસી જવું છે, દુનિયા ભલે બરફ બને!', en: 'Just want to crawl under a blanket at home, let the world freeze!' },
  { gu: 'વાહ, રસ્તા પર પાકેલી મકાઈ અને શેકેલા સીંગદાણાની યાદ આવી ગઈ!', en: 'Man, suddenly missing roasted corn and peanuts on street corners!' },
  { gu: 'બ્રાન્ડ્ટ સેન્ટરમાં હોકી મેચ પછી બધા ચાની લારીએ જ ભેગા થાય છે.', en: 'After the hockey game at Brandt Centre, everybody gathers at the chai stall.' },
  { gu: 'કારેલીબાગથી સીધો અહીં ઉતર્યો છું, પહેલા દિવસે જ સ્વેટર ઓછું પડ્યું!', en: 'Landed straight from Karelibaug, and on day one my jacket felt like paper!' },
  { gu: 'ચંપામાસી જેવી હિંમત કોઈનામાં નથી, બરફમાં પણ લારી ધમધમે છે!', en: 'Nobody has grit like Champakmasi—even in a blizzard her stall stays humming!' },
  { gu: 'અલ્યા, આ સ્નો-મેનને પણ કોઈએ ગુજરાતી ટોપી પહેરાવી દીધી છે!', en: 'Whoa, somebody even put a Gujarati topi on that snowman!' },
  { gu: 'તારું આ સાહસ જોઈને તો મજા પડી ગઈ ભાઈ, આગળ વધ!', en: 'Watching you pull through like this is awesome bro, keep going!' }
];

export const VENDOR_LINES = {
  chai: [
    { gu: 'આવો આવો બકા! ગરમાગરમ આદુ-ફુદીનાની ચા તૈયાર છે!', en: 'Step right up! Piping hot ginger-mint chai is ready!' },
    { gu: 'થરમસમાં ભરી દઉં કે કુલ્હડમાં પીશો? ફૂંક મારીને પીજો હોં!', en: 'Should I fill a flask or pour a clay cup? Blow on it first!' },
    { gu: 'કીર્તિ શેઠ ભલે બૂમો પાડે, આપણી ચાનો ઉકાળો ક્યારેય નહીં અટકે!', en: 'Let Kirti Sheth yell all he wants, our kettle will never stop boiling!' },
    { gu: 'બહાર -૪૦ હોય ત્યારે આ એક કપ ચા જ અસલી હીટર છે દીકરા!', en: 'When it is -40 outside, one cup of this chai is the real heater, kid!' },
    { gu: 'થોડી વધારે પત્તી અને એલચી નાખી છે, પીને મોજ પડી જશે!', en: 'Added extra tea leaves and cardamom today, you will love it!' }
  ],
  sevusal: [
    { gu: 'વડોદરાનું અસલી સેવ ઉસળ! તરી એવી કે બરફ પણ ઓગળી જાય!', en: 'Authentic Vadodara Sev Usal! Spicy tari so hot it melts the snow!' },
    { gu: 'પાવ વધારે આપું કે ડુંગળી? તીખાશ તમારા હિસાબે બોલો!', en: 'Extra pav or extra chopped onion? Tell me your spice level!' },
    { gu: 'એક પ્લેટ ખાઈ લેશો તો સાંજ સુધી સ્વેટર કાઢી નાખવાનું મન થશે!', en: 'Eat one plate and you will want to take off your sweater until evening!' },
    { gu: 'ગરમ વટાણા અને ક્રિસ્પી સેવ—ફતેહગંજની યાદ તાજી થઈ જશે!', en: 'Steaming white peas and crispy sev—brings Fatehgunj right back!' },
    { gu: 'ઉતાવળ ના કરજો, બધાને ભરપૂર રસો મળશે!', en: 'No rush folks, everyone gets plenty of hot gravy!' }
  ],
  dabeli: [
    { gu: 'મીઠી-તીખી દાબેલી, મસાલા સીંગ અને દાડમના દાણા સાથે!', en: 'Sweet-and-spicy Dabeli, packed with masala peanuts and pomegranate!' },
    { gu: 'બટરમાં એવી શેકી છે કે હાથમાં પકડતા જ ગરમાવો આવી જાય!', en: 'Toasted in butter so well it warms your mittens the moment you hold it!' },
    { gu: 'વધારાની લાલ ચટણી લગાવું ભાઈ? શિયાળામાં મસ્ત લાગશે!', en: 'Want extra red garlic chutney, bro? Hits different in winter!' },
    { gu: 'બે ખાશો તો ત્રીજી મનથી માંગી લેશો, એવી મારી ગેરંટી!', en: 'Eat two and your heart will beg for a third, guaranteed!' },
    { gu: 'ગરમાગરમ દાબેલી—ટિફિન માટે પાર્સલ પણ બાંધી આપીશ!', en: 'Piping hot dabeli—I can pack some for your lunchbox too!' }
  ],
  khaman: [
    { gu: 'નરમ અને પોચા નાયલોન ખમણ! વઘારની રાઈ હજી તતડે છે!', en: 'Soft, fluffy nylon khaman! The mustard-seed tempering is still sizzling!' },
    { gu: 'લીલી મરચાની ચટણી અને તળેલા મરચા સાથે ખમણનો રંગ જામ્યો છે!', en: 'Paired with green chutney and fried chilies, these khaman hit the spot!' },
    { gu: 'સવારના નાસ્તામાં ખમણ વગર તો દિવસ જ અધૂરો લાગે ને!', en: 'A morning without khaman feels incomplete, doesn’t it!' },
    { gu: 'વરાળ નીકળતા ખમણ છે ભાઈ, બરફના મોસમમાં સ્વર્ગ જેવું લાગશે!', en: 'Steaming straight out of the tray bro, pure heaven in snowy weather!' },
    { gu: 'લો પચીસ રૂપિયા નહીં, અહીં ડોલરમાં પણ એ જ વડોદરાનો પ્રેમ મળે છે!', en: 'Even priced in dollars here, you still get the exact same Vadodara love!' }
  ],
  panipuri: [
    { gu: 'પાણીપુરી ખાવી છે? ફુદીનાનું પાણી થોડું હુંફાળું રાખ્યું છે ઠંડી માટે!', en: 'Craving panipuri? I kept the mint water slightly warm for the freeze!' },
    { gu: 'તીખું જોઈએ કે ગળ્યું? છેલ્લે સૂકી પુરી તો પાક્કી જ મળશે!', en: 'Spicy or sweet? And of course you get the dry masala puri at the end!' },
    { gu: 'ક્રિસ્પી રગડા વાળી પુરી—સોગંદ ખાઈને કહું, હાથ રોકાશે જ નહીં!', en: 'Crispy ragda-filled puris—promise you won’t be able to stop!' },
    { gu: 'શિયાળામાં પણ પાણીપુરીનો ચટકો ઓછો ના થવો જોઈએ!', en: 'Even winter shouldn’t slow down a proper panipuri craving!' },
    { gu: 'આવો બેન, લાઈનમાં ઉભા રહો, પ્લેટ હમણાં જ ભરાઈ જશે!', en: 'Come on sister, step up, your plate will be ready in seconds!' }
  ],
  vadapav: [
    { gu: 'બટાકાવડું હમણાં જ તળીને કાઢ્યું છે—અવાજ સાંભળો ચરરર!', en: 'Just pulled the batata vada out of the fryer—hear that sizzle!' },
    { gu: 'લસણની સૂકી ચટણી સાથે વડાપાંઉ ખાઓ એટલે ભૂખ ભાગી જાય!', en: 'One vadapav with dry garlic chutney and hunger vanishes instantly!' },
    { gu: 'હોસ્ટેલના છોકરાઓ માટે તો આ જ સવાર-સાંજનો સહારો છે!', en: 'For the dorm students, this is morning-to-night fuel!' },
    { gu: 'તળેલું મરચું જોડે મૂકું? નાક ખૂલી જશે એકદમ!', en: 'Should I tuck a fried chili on the side? Clears your sinuses right up!' },
    { gu: 'ગરમ પાંઉ, મસ્ત વડું—આવો ફટાફટ લઈ જાઓ!', en: 'Warm bun, crispy vada—grab yours while it’s sizzling!' }
  ],
  paan: [
    { gu: 'મીઠું પાન, કલકત્તી કે બનારસી—ગળાને રાહત આપી દે એવું!', en: 'Sweet paan, crisp leaf—soothes the winter throat right away!' },
    { gu: 'આ ગુલકંદ અને વરિયાળીનું પાન ખાધા પછી જમવાનું બરાબર પચી જશે.', en: 'One bite of this gulkand and fennel paan settles any heavy meal.' },
    { gu: 'ઠંડીમાં ગળું ખરાબ થયું હોય તો લવિંગ-એલચીવાળું સાદું પાન ટ્રાય કરો!', en: 'Throat scratchy from the wind? Try my clove-and-cardamom plain paan!' },
    { gu: 'મુખવાસ અને સૂકા મેવા સાથે જબરું પાન બનાવી આપું ભઈ!', en: 'Let me fold a loaded dry-fruit paan for you, bro!' },
    { gu: 'લારી નાની છે પણ સ્વાદ આખા રેજાઈનામાં મશહૂર છે!', en: 'Tiny booth, but the flavour is famous all over Regina!' }
  ],
  dhaba: [
    { gu: 'પધારો ભૂપતકાકાના હાઈવે ઢાબે! અહીં તંદૂર ક્યારેય ઠંડું નથી પડતું!', en: 'Welcome to Bhupatkaka’s Highway Dhaba! The tandoor never goes cold here!' },
    { gu: 'તંદૂરી રોટી, માખણવાળી દાળ ને કડક છાશ—ખાઈને વજનદાર ઊંઘ આવશે!', en: 'Tandoori roti, buttery dal, and spiced buttermilk—you will sleep like a king!' },
    { gu: 'ખાટલા પર બેસો, પગ લાંબા કરો, અહીં હાઈવે જેવો જ આરામ મળશે.', en: 'Sit on the charpai, stretch your legs, pure highway comfort right here.' },
    { gu: 'ટ્રક ડ્રાઈવરો માટે સ્પેશિયલ ગરમાગરમ થાળી હાજર છે!', en: 'Special steaming highway thali ready for all drivers!' },
    { gu: 'બહાર બરફ વરસતો હોય ને અંદર તંદૂરની ગરમી—આનાથી રૂડું બીજું શું!', en: 'Snow falling outside and tandoor warmth inside—what could beat this!' }
  ],
  kulfi: [
    { gu: 'હા હા! સાચું વાંચ્યું—બહાર -૩૫ છે ને હું કુલ્ફી વેચું છું!', en: 'Haha! You read that right—it is -35 outside and I am selling kulfi!' },
    { gu: 'અમારે ફ્રિજનું લાઈટ બિલ જ ઝીરો આવે છે! કુદરત ખુદ ઠંડું રાખે છે!', en: 'Our freezer electricity bill is zero! Nature keeps everything chilled for free!' },
    { gu: 'કેસર-પિસ્તા અને માવા મલાઈ—ના ખાધી હોય તો એક ટેસ્ટ તો કરો!', en: 'Saffron-pistachio and rich malai—try a bite if you dare!' },
    { gu: 'હોંશિયાર લોકો શિયાળામાં જ આઈસક્રીમ અને કુલ્ફીની મજા લે છે!', en: 'True connoisseurs enjoy kulfi right in the middle of winter!' },
    { gu: 'બરફ કરતાં મારી કુલ્ફી વધારે મીઠી અને ગરમાવો આપે એવી છે, આવો!', en: 'Sweeter than snowfall and surprisingly comforting—step right up!' }
  ],
  undhiyu: [
    { gu: 'શિયાળાનો અસલી રાજા—ગરમાગરમ સુરતી-વડોદરા સ્ટાઈલ ઊંધિયું અને પૂરી!', en: 'The true king of winter—piping hot Undhiyu and fluffy puris!' },
    { gu: 'મેથીના મુઠિયા, રતાળુ, પાપડી અને લીલું લસણ—એક નંબર કોમ્બિનેશન!', en: 'Methi muthiya, purple yam, flat beans, and green garlic—top-tier combo!' },
    { gu: 'ઠંડી પડે એટલે ઊંધિયું ખાધા વગર ગુજરાતીનું મન ભરાય જ નહીં!', en: 'Once winter hits, a Gujarati soul isn’t satisfied without hot undhiyu!' },
    { gu: 'સાથે જલેબીનું પેકેટ પણ બાંધી દઉં? બંનેની જોડી અતૂટ છે!', en: 'Should I pack a box of crispy jalebi with it? That duo is inseparable!' },
    { gu: 'કેનેડાની શાકભાજીથી પણ વડોદરાનો અસલી સ્વાદ ઉતારી દીધો છે, ચાખી જુઓ!', en: 'Even with prairie veggies we nailed the authentic Vadodara taste—have a bite!' }
  ]
};

export const DRIVER_RAGE = [
  { gu: 'અલ્યા એય! ઈન્ડિકેટર તારા દાદાજી આવીને ચાલુ કરશે?!', en: 'Hey! Is your grandpa supposed to come turn on your blinker?!' },
  { gu: 'બરફમાં બ્રેક મારતા ના આવડતી હોય તો ઘરે જઈને ચા બનાય ને!', en: 'If you don’t know how to brake on ice, stay home and brew tea!' },
  { gu: 'હોર્ન વગાડવાનું બંધ કર, રિક્ષા શું ઉડીને આગળ નીકળશે?!', en: 'Stop laying on the horn, do you think my rickshaw can fly over you?!' },
  { gu: 'મારી લેનમાં કેમ ઘૂસે છે, આ વડોદરાનું ગેંડા સર્કલ નથી!', en: 'Why are you cutting into my lane, this isn’t Vadodara’s Genda Circle!' },
  { gu: 'વિન્ટર ટાયર નથી નખાવ્યા કે શું? ગાડી ભમરડા જેવી ફરે છે!', en: 'Did you skip winter tires or what? Your car is spinning like a top!' },
  { gu: 'આગળ જો ને ભઈ, ફોનમાંથી મોઢું બહાર કાઢ!', en: 'Look ahead bro, pull your face out of your phone!' },
  { gu: 'આટલો બધો ટ્રાફિક? કેનેડામાં પણ સીટી મારવી પડશે કે શું?!', en: 'This much traffic? Do I need a traffic whistle in Canada too?!' },
  { gu: 'અરે બાપ રે, સહેજમાં બચી ગયા! તારી બ્રેક ફેલ છે કે મગજ?', en: 'Good grief, that was close! Are your brakes failing or your brain?' },
  { gu: 'પાર્કિંગમાં જગ્યા ના હોય તો મારી છત પર પાર્ક કરીશ?!', en: 'If there is no parking spot, are you planning to park on my roof?!' },
  { gu: 'ધીમે ચલાવ ભાઈ, આ રેસ ટ્રેક નથી, કાળો બરફ છે નીચે!', en: 'Slow down buddy, this isn’t a race track, there’s black ice underneath!' },
  { gu: 'લોચો પડી ગયો! સ્નો પ્લો વાળા કાકા બધો બરફ મારી ગાડી આગળ ફેંકી ગયા!', en: 'Oh great! The snow plow pushed a fresh wall right in front of my bumper!' },
  { gu: 'આગળ વધ ને મારા બાપ! લીલી લાઈટ થઈ ગઈ છે પાંચ સેકન્ડથી!', en: 'Move it, buddy! The light has been green for five seconds!' },
  { gu: 'મારી સાઈડ મિરર તોડી નાખીશ કે શું?! જરા દૂર રાખજે!', en: 'Are you trying to clip my side mirror?! Keep some distance!' },
  { gu: 'આ ઓટોવાળો ક્યાંથી ઘૂસી આવ્યો આટલી મોટી ગાડીઓ વચ્ચે!', en: 'Where did this auto rickshaw squeeze in between all these giant SUVs!' },
  { gu: 'તારું હેડલાઈટ બંધ કર ને ભઈ, આંખો અંજાઈ ગઈ છે!', en: 'Turn off your high beams man, you are blinding everybody!' },
  { gu: 'સ્લિપ થઈ ગઈ ગાડી! બધા ભગવાનનું નામ લો!', en: 'The car is sliding! Everybody pray!' },
  { gu: 'હાલ ને હવે, મારી ચા ઠંડી થઈ જશે તારા ચક્કરમાં!', en: 'Come on move, my chai is going cold because of you!' },
  { gu: 'રોડ પર કોણે તેલ ઢોળ્યું? કે આ બધું થીજી ગયેલું પાણી છે?', en: 'Who spilled oil on the road? Or is this just solid frozen slush?' },
  { gu: 'જમણે વળવું હોય તો ડાબે કેમ દબાવે છે?!', en: 'If you want to turn right, why are you drifting left?!' },
  { gu: 'આજે તો મારા એન્જિને પણ હાથ ઊંચા કરી દીધા ઠંડીથી!', en: 'Even my engine threw its hands up from this cold today!' },
  { gu: 'રોડ વચ્ચે ઊભો રહીને બરફની ફોટા પાડે છે?! ચલાવ આગળ!', en: 'Stopping in the middle of the road to photograph snow?! Keep driving!' },
  { gu: 'અરે મારી બમ્પરને અડાડી દીધું! બહાર નીકળ જોઉં!', en: 'Hey, you tapped my bumper! Step out and look at this!' },
  { gu: 'ટ્રેક્ટરની સ્પીડથી ચલાવવું હોય તો પાછળની લેનમાં જા ને!', en: 'If you want to crawl at tractor speed, get in the right lane!' },
  { gu: 'બરફના ખાડામાં ટાયર ગયું! આખો કમરનો મણકો હલી ગયો!', en: 'Hit a frozen pothole! My whole spine just rattled!' },
  { gu: 'લાઈસન્સ શું દિવાળીની ખરીદીમાં મફત મળ્યું છે તને?!', en: 'Did you get your driver’s license free with Diwali shopping?!' },
  { gu: 'બે મિનિટ શાંતિ રાખ, હું રિવર્સ લઈને નીકળી જાઉં છું!', en: 'Hold on two seconds, I’m backing out to clear the way!' },
  { gu: 'કેવું અજબનું શહેર છે, પગ મૂકો ત્યાં સ્કેટિંગ ચાલુ!', en: 'What a wild city, step anywhere and instant ice-skating begins!' },
  { gu: 'ભાઈ તું ગાડી ચલાવે છે કે વિડિયો ગેમ રમે છે?!', en: 'Dude are you driving a car or playing a video game?!' },
  { gu: 'એ હાર્યો નહીં, એ સરકી ગયો! મારી ભૂલ નહોતી!', en: 'I didn’t crash, I drifted! It wasn’t my fault!' },
  { gu: 'જલ્દી હટો ભઈ, મારે છોકરાઓને સ્કૂલેથી લેવા જવાનું છે!', en: 'Clear out quick, I gotta pick the kids up from school!' },
  { gu: 'આ છકડાવાળો તો બધાથી આગળ નીકળી ગયો બોલો!', en: 'Look at that chakdo driver overtaking everybody on the snow!' },
  { gu: 'સોરી ભાઈ, મારી વિન્ડશીલ્ડ પર બરફ જામી ગયો એટલે ના દેખાયું!', en: 'Sorry bro, frost covered my windshield so I didn’t see you!' },
  { gu: 'આ ઠંડીમાં ટાયરમાં હવા પણ જામી ગઈ લાગે છે!', en: 'In this cold even the air inside my tires feels frozen!' },
  { gu: 'સારું થયું એરબેગ ના ખૂલ્યો, નહીંતર રિક્ષામાં બેસવાની જગ્યા ના બચત!', en: 'Good thing no airbag popped, or there would be no room left inside!' }
];

export const POLICE_LINES = [
  { gu: 'રેજાઈના પોલીસ! ગાડી સાઈડમાં ઊભી રાખો અને હાથ દેખાય એ રીતે રાખો!', en: 'Regina Police! Pull over and keep your hands where we can see them!' },
  { gu: 'ભાઈ, બરફના રસ્તા પર આટલી સ્પીડ સારી નહીં—શાંતિથી રોકાઈ જાઓ.', en: 'Buddy, that speed on icy roads isn’t safe—slow down and stop gently.' },
  { gu: 'કૃપા કરીને રિક્ષાનું એન્જિન બંધ કરો, આપણે શાંતિથી વાત કરીએ.', en: 'Please shut off the rickshaw engine, let’s talk calmly.' },
  { gu: 'તમે સ્ટોપ સાઈન સીધું ઉડાવી દીધું! બરફ પર લપસ્યા કે ઉતાવળમાં હતા?', en: 'You blew straight past a stop sign! Did you slide on ice or were you rushing?' },
  { gu: 'વોન્ટેડ લેવલ વધી રહ્યું છે—હવે બેકઅપ બોલાવવું પડશે!', en: 'Wanted level is rising—we are calling in winter backup!' },
  { gu: 'જવા દઈશું નહીં ભાઈ, સીધા પોલીસ હેડક્વાર્ટર ચાલો!', en: 'No escaping this time, straight to Police HQ with you!' },
  { gu: 'ગાડી રોકો, નહીં તો તમારી હોટ ચા ઠંડી થઈ જશે ત્યાં સુધી ઊભા રાખીશું!', en: 'Stop the vehicle, or we’ll hold you until your hot chai freezes solid!' },
  { gu: 'અમારી પેટ્રોલ એસયુવીમાં સ્નો ટાયર છે, ભાગવાનો ફાયદો નથી!', en: 'Our patrol SUV has studded snow tires, no point trying to outrun us!' },
  { gu: 'લાયસન્સ, વીમો અને બ્લોક હીટરની સ્થિતિ—બધું ચેક કરવું પડશે!', en: 'License, registration, and block heater cord check—let’s see it all!' },
  { gu: 'તમે કીર્તિ શેઠના વિસ્તારમાં શંકાસ્પદ રીતે ફરી રહ્યા હતા, મામલો શું છે?', en: 'You were cruising suspiciously near Kirti Sheth’s block—what’s going on?' },
  { gu: 'બસ હવે, શાંતિથી શરણે થઈ જાઓ—દંડ ભરીને નીકળી જશો.', en: 'Enough now, step out peacefully—pay the fine and clear it up.' },
  { gu: 'હેલ્લો? જીગોભાઈ, ફરીથી કોઈ મિશનના ચક્કરમાં સિગ્નલ તોડ્યું?', en: 'Hello? Jigobhai, ran another red light for a mission again?' },
  { gu: 'ઓલ યુનિટ્સ, લીલી-પીળી ઓટો રિક્ષા બ્રોડવે તરફ ભાગી રહી છે!', en: 'All units, a green-and-yellow auto rickshaw is fleeing toward Broadway!' },
  { gu: 'ચંપામાસીની લારી પાસે કાયદો અને વ્યવસ્થા જાળવવા વિનંતી છે.', en: 'Please maintain law and order near Champakmasi’s chai stall.' },
  { gu: 'પકડાઈ ગયા! ચાલો હવે જીપમાં બેસો, અંદર હીટર ચાલુ છે.', en: 'Busted! Hop into the patrol SUV, at least the heater is on inside.' },
  { gu: 'ધ્યાન રાખજો, ફૂટપાથ પર ગાડી ચલાવવી અહીં ગેરકાયદેસર છે!', en: 'Watch it, driving up onto the sidewalk is illegal here!' },
  { gu: 'ઠીક છે, અમને શંકાસ્પદ વ્યક્તિ દેખાતો નથી—પેટ્રોલિંગ ચાલુ રાખો.', en: 'All clear, lost visual on the suspect—resuming regular patrol.' },
  { gu: 'સોરી ભાઈ, મારી ફરજ છે એટલે ટિકિટ તો આપવી જ પડશે!', en: 'Sorry buddy, duty calls so I still have to write this ticket!' },
  { gu: 'જો ફરીથી સ્નો-બેન્કમાં ડ્રિફ્ટ મારી તો લાયસન્સ સસ્પેન્ડ થશે!', en: 'Drift into another snowbank like that and your license is getting suspended!' },
  { gu: 'બરાબર છે, આગળ ધ્યાનથી ચલાવજો—શુભ રાત્રી!', en: 'Alright then, drive safely ahead—have a good night!' }
];

export const COLD_LINES = [
  { gu: 'દાંત કડકડે છે ભાઈ! આટલી ઠંડી તો મેં ફ્રીજની અંદર પણ નથી જોઈ!', en: 'My teeth are chattering, bro! I haven’t felt cold like this even inside a freezer!' },
  { gu: 'ગરમાવો ઓછો થઈ રહ્યો છે—જલ્દી કોઈ ચાની લારી કે ઢાબો શોધ!', en: 'Warmth is dropping fast—find a chai stall or dhaba quickly!' },
  { gu: 'આંગળીઓ બહેર મારી ગઈ છે, હવે તો સ્ટીયરિંગ પણ પકડાતું નથી!', en: 'My fingers are going numb, I can barely grip the steering wheel!' },
  { gu: 'અરે બાપ રે, હવા જાણે સોયની જેમ ગાલમાં વાગે છે!', en: 'Oh man, the wind feels like needles poking straight into my cheeks!' },
  { gu: 'જો પાંચ મિનિટમાં ગરમ ચા ના મળી તો જીગો બરફનું પૂતળું બની જશે!', en: 'If I don’t get hot chai in five minutes, Jigo will become an ice statue!' },
  { gu: 'આંખની પાંપણ પર પણ ઝાકળ થીજી ગઈ છે, બોલો!', en: 'Even my eyelashes have frost forming on them, unbelievable!' },
  { gu: 'મફલર બરાબર લપેટી લે, નહીંતર ગળું જામ થઈ જશે!', en: 'Wrap that muffler tighter, or your throat will freeze shut!' },
  { gu: 'રિક્ષાની બારીમાંથી સીધો બર્ફીલો પવન ઘૂસી રહ્યો છે!', en: 'Freezing prairie wind is blowing straight through the rickshaw curtain!' },
  { gu: 'ભઈ, આટલી ઠંડીમાં તો મારું સ્વેટર પણ કાંપવા લાગ્યું છે!', en: 'Brother, in this freeze even my sweater started shivering!' },
  { gu: 'જલ્દી કોઈ વાહનમાં બેસી જા અથવા તાપણી પાસે ઊભો રહે!', en: 'Hop inside a heated vehicle or stand near a stove fire fast!' },
  { gu: 'પગના તળિયા બરફના ટુકડા જેવા થઈ ગયા છે!', en: 'The soles of my feet feel like solid blocks of ice!' },
  { gu: 'વડોદરાનું ૪૫ ડિગ્રી તડકો આજે સ્વર્ગ જેવો યાદ આવે છે!', en: 'Vadodara’s 45-degree summer heat feels like paradise in my memories today!' },
  { gu: 'કાન તો લાલચોળ થઈ ગયા છે—હવે ચાનો ઘૂંટડો જ બચાવી શકે!', en: 'My ears are bright red—only a sip of boiling chai can save me now!' },
  { gu: 'શ્વાસ લઉં છું તો મોઢામાંથી સીધો ધુમાડો નીકળે છે, જાણે રેલવેનું એન્જિન!', en: 'Every breath comes out like steam from a railway engine!' },
  { gu: 'તબિયત બગડે એ પહેલાં સેવ ઉસળ કે ગરમ ચા ખાઈ લે!', en: 'Grab hot Sev Usal or chai before your health starts dropping!' },
  { gu: 'બાપ રે બાપ, વિન્ડચિલ -૪૨ પર પહોંચી ગયું લાગે છે!', en: 'Whoa, windchill must have dropped past -42!' },
  { gu: 'જો હજી બહાર ફરીશ તો હોસ્પિટલમાં ગ્લુકોઝના બાટલા ચડશે!', en: 'Keep wandering outside like this and you’ll wake up in the hospital!' },
  { gu: 'મારી ટોપી પણ કડક થઈ ગઈ છે, હવે અંદર જવાની જરૂર છે!', en: 'Even my knit cap froze stiff, gotta get somewhere warm!' },
  { gu: 'ઓ ભાઈ, હવે ડગલું પણ આગળ ભરવું ભારે પડે છે!', en: 'Oh man, taking even one more step feels heavy in this cold!' },
  { gu: 'ગરમ ખમણ અને કડક ચા—દિમાગમાં બીજું કાંઈ દેખાતું જ નથી!', en: 'Hot khaman and strong chai—nothing else exists in my mind right now!' }
];

export const PASSENGER_LINES = [
  { gu: 'ઓ જીગોભાઈ! જલ્દી વિક્ટોરિયા પાર્ક બાજુ લઈ લો, કાન થીજી ગયા છે!', en: 'Hey Jigobhai! Take me toward Victoria Park quick, my ears are freezing!' },
  { gu: 'અરે વાહ, રિક્ષામાં હીટર પણ ચાલુ છે? મજા પડી ગઈ ભઈ!', en: 'Oh awesome, the rickshaw even has a heater running? This is luxury, bro!' },
  { gu: 'યુનિવર્સિટી પહોંચાડી દો, મારો લેક્ચર પાંચ મિનિટમાં શરૂ થાય છે!', en: 'Drop me at the University, my lecture starts in five minutes!' },
  { gu: 'વડોદરાની રિક્ષા જેવો જ અવાજ છે—દિલ ખુશ થઈ ગયું!', en: 'Sounds just like a Vadodara rickshaw—made my whole day!' },
  { gu: 'આગળ કોર્નવોલના ગેટ પાસે ઉતારી દેજો, ત્યાં ગરમ ખમણ લેવાના છે.', en: 'Drop me near the Cornwall entrance ahead, gotta pick up hot khaman.' },
  { gu: 'જરા સંભાળીને ચલાવજો ભઈ, અહીં આગળ બરફનો મોટો ખાડો છે.', en: 'Drive carefully buddy, there is a big icy dip right ahead.' },
  { gu: 'સિટી હોલ જવાનું છે—મીટર પ્રમાણે કે સીધું ૨૫ ડોલર?', en: 'Need to go to City Hall—by the meter or flat 25 bucks?' },
  { gu: 'બસ અહીં સાયન્સ સેન્ટર આગળ ઊભી રાખો, આ લો તમારું ભાડું!', en: 'Stop right here by the Science Centre, here is your fare!' },
  { gu: 'મારી જોડે બે મોટી બેગ છે કરિયાણાની, પાછળ મૂકાઈ જશે ને?', en: 'I have two big grocery bags, will they fit in the back?' },
  { gu: 'તમારો હોર્ન સાંભળીને જ હું બહાર દોડી આવ્યો, બસ તો અડધો કલાક લેટ હતી!', en: 'I ran outside the second I heard your horn—the city bus was half an hour late!' },
  { gu: 'ભૂપતકાકાના ઢાબા પર જવાનું છે, ભૂખથી પેટમાં ઉંદર દોડે છે!', en: 'Take me to Bhupatkaka’s Dhaba, I am starving!' },
  { gu: 'વાહ! બરફ પર પણ તમે એવી કટ મારી કે મારી ચા ઢોળાઈ નહીં!', en: 'Whoa! You drifted on ice so smoothly my chai didn’t even spill!' },
  { gu: 'આ લો ભાડું અને ઉપરથી ૫ ડોલર ટીપ ગરમ ચા પીવા માટે!', en: 'Here is the fare plus an extra 5-dollar tip for hot chai!' },
  { gu: 'અરે ભાઈ, સ્ટેશન પર ટ્રેનનો ટાઈમ થઈ ગયો છે, જરા સ્પીડ વધારજો!', en: 'Hey bro, train time at the Station is close, step on it a bit!' },
  { gu: 'બ્રોડવે પર મારી બહેનની દુકાન છે, ત્યાં ઉતારી દેજો.', en: 'My sister’s shop is on Broadway, drop me off right there.' },
  { gu: 'હેતલબેનના ડિસ્પેચનો નંબર બહુ કામ આવે છે, રાતે બીજી કોઈ સવારી મળતી જ નથી.', en: 'Hetalben’s dispatch number is a lifesaver, nothing else shows up late at night.' },
  { gu: 'આ લેક વ્યૂ રોડ પરથી જાઓ ને, વસ્કાનાનો બરફ જોવાની મજા આવે છે.', en: 'Take the lakefront road, the frozen Wascana view looks gorgeous.' },
  { gu: 'ચાલો પતી ગયું, બહુ મસ્ત સફર રહી—ગુજરાતી ગીતો તો વગાડ્યા જ નહીં!', en: 'All right we’re here, great ride—though you forgot to crank up the radio!' },
  { gu: 'પોલીસ હેડક્વાર્ટર બહાર મૂકી દો, મારે પાસપોર્ટના કાગળ પર સહી કરાવવાની છે.', en: 'Drop me outside Police HQ, need to get a document signed.' },
  { gu: 'ફરીથી કોલ કરીશ, તમારી ડ્રાઈવિંગ એકદમ વિશ્વાસપાત્ર છે!', en: 'I will call your dispatch again, your driving feels super safe!' },
  { gu: 'અલ્યા જરા ધીમે, મારા હાથમાં ગરમ દાબેલીનું પાર્સલ છે!', en: 'Easy on the bumps, I’m holding a hot parcel of dabeli!' },
  { gu: 'ખૂબ ખૂબ આભાર જીગોભાઈ, ફરી મળીશું ચાની લારીએ!', en: 'Many thanks Jigobhai, see you again at the chai stall!' }
];

export const SIGNS = [
  { gu: 'શ્રીનાથજી સેવ ઉસળ હાઉસ', en: 'Shrinathji Sev Usal House' },
  { gu: 'અલકાપુરી ઓટો ગેરેજ અને બ્લોક હીટર', en: 'Alkapuri Auto Garage & Block Heater' },
  { gu: 'ફતેહગંજ ફરસાણ માર્ટ', en: 'Fatehgunj Farsan Mart' },
  { gu: 'સયાજી વિન્ટર સ્વેટર એમ્પોરિયમ', en: 'Sayaji Winter Sweater Emporium' },
  { gu: 'ચંપામાસીની કીટલી ચા', en: 'Champakmasi’s Kettle Chai' },
  { gu: 'વડોદરા વાઘોડિયા ઢાબા', en: 'Vadodara Waghodia Dhaba' },
  { gu: 'હેતલ ફાસ્ટ ડિસ્પેચ સર્વિસ', en: 'Hetal Fast Dispatch Service' },
  { gu: 'માંડવી મસાલા ભંડાર', en: 'Mandvi Spice Bazaar' },
  { gu: 'કારેલીબાગ કૂલ કુલ્ફી કોર્નર', en: 'Karelibaug Cool Kulfi Corner' },
  { gu: 'બરોડા બેકરી એન્ડ ખારી બિસ્કિટ', en: 'Baroda Bakery & Khari Biscuits' },
  { gu: 'સુરસાગર સ્નો બૂટ્સ એન્ડ મોજા', en: 'Sursagar Snow Boots & Socks' },
  { gu: 'ભૂપતકાકા ટ્રાન્સપોર્ટ એન્ડ છકડા વર્કસ', en: 'Bhupatkaka Transport & Chakdo Works' },
  { gu: 'વિશ્વામિત્રી વેધર પ્રૂફિંગ', en: 'Vishwamitri Weather Proofing' },
  { gu: 'ગાંધીનગર ગાંઠિયા ગલ્લો', en: 'Gandhinagar Ganthiya Corner' },
  { gu: 'રેજાઈના રંગીલા પાન પાર્લર', en: 'Regina Rangila Paan Parlour' },
  { gu: 'કમાટીબાગ કિરાણા સ્ટોર', en: 'Kamatibaug Grocery Store' },
  { gu: 'ધ્રુવિલ સ્ટુડન્ટ ઝેરોક્સ અને ચા', en: 'Dhruvil Student Print & Chai' },
  { gu: 'નિઝામપુરા નાસ્તા હાઉસ', en: 'Nizampura Snack House' },
  { gu: 'ગોત્રી ગરમ ઊંધિયું પોઈન્ટ', en: 'Gotri Hot Undhiyu Point' },
  { gu: 'તરસાલી ટાયર અને ચેઈન ફિટિંગ', en: 'Tarsali Tire & Snow-Chain Fitting' },
  { gu: 'પ્રતાપગંજ પંજાબી તડકા', en: 'Pratapgunj Punjabi Tadka' },
  { gu: 'દાંડિયા બજાર ઢોલ એન્ડ સ્ટિક્સ', en: 'Dandiya Bazaar Dhol & Sticks' },
  { gu: 'અકોટા ઈલેક્ટ્રિક બ્લેન્કેટ રિપેર', en: 'Akota Electric Blanket Repair' },
  { gu: 'રાવપુરા રોયલ ટેલર (મફલર સ્પેશિયાલિસ્ટ)', en: 'Raopura Royal Tailor (Muffler Specialist)' },
  { gu: 'મકરપુરા મિકેનિક એન્ડ વેલ્ડિંગ', en: 'Makarpura Mechanic & Welding' },
  { gu: 'ન્યાય મંદિર નમકીન ઘર', en: 'Nyay Mandir Namkeen House' },
  { gu: 'લાલબાગ લસ્સી અને ગરમ દૂધ', en: 'Lalbagh Lassi & Hot Milk' },
  { gu: 'માંજલપુર મીઠાઈ મહેલ', en: 'Manjalpur Sweet Palace' },
  { gu: 'સોમા તળાવ સ્નો-શોવેલ સ્ટોર', en: 'Soma Talav Snow-Shovel Store' },
  { gu: 'સયાજીગંજ સ્ટુડન્ટ કન્સલ્ટન્સી', en: 'Sayajigunj Student Hub' },
  { gu: 'અટલાદરા અથાણું અને પાપડ', en: 'Atladara Pickles & Papad' },
  { gu: 'છાણી જકાતનાકા ચા-નાસ્તો', en: 'Chhani Naka Chai & Snacks' },
  { gu: 'વાસણા રોડ વિન્ટર જેકેટ્સ', en: 'Vasna Road Winter Jackets' },
  { gu: 'વડસર વાયરિંગ અને હીટર', en: 'Vadsar Wiring & Heaters' },
  { gu: 'સુભાનપુરા સુપર માર્કેટ', en: 'Subhanpura Super Market' },
  { gu: 'ગોરવા ગરમ વડાપાંઉ', en: 'Gorwa Hot Vadapav' },
  { gu: 'સેવાસી સેન્ડવીચ એન્ડ ટોસ્ટ', en: 'Sevasi Sandwich & Toast' },
  { gu: 'હરણી એરપોર્ટ કાર્ગો સેન્ટર', en: 'Harni Cargo Centre' },
  { gu: 'પાદરા પાણીપુરી પેલેસ', en: 'Padra Panipuri Palace' },
  { gu: 'કરજણ કપાસ અને રજાઈ હાઉસ', en: 'Karjan Cotton & Quilt House' },
  { gu: 'ડભોઈ દાબેલી દરબાર', en: 'Dabhoi Dabeli Durbar' },
  { gu: 'સાવલી સ્પાઈસી ખીચું', en: 'Savli Spicy Khichu' },
  { gu: 'જાંબુઆ જલેબી જંક્શન', en: 'Jambua Jalebi Junction' },
  { gu: 'રેજાઈના ગુજરાતી મિત્ર મંડળ', en: 'Regina Gujarati Friends Club' }
];

export const TRUCK_SLOGANS = [
  { gu: 'ધીમે ચલાવો, ઘરે ચા ઠંડી થતી હશે!', en: 'Drive slow, chai is cooling at home!' },
  { gu: 'બરફમાં નજર ના લગાવશો, પાછળ હોર્ન વગાડીને હસો!', en: 'No evil eye on the snow, honk and smile behind me!' },
  { gu: 'વડોદરાનું દિલ, રેજાઈનાનું બરફ—બંને એક નંબર!', en: 'Vadodara’s heart, Regina’s snow—both number one!' },
  { gu: 'હોર્ન મારશો તો મસ્ત ગરબાનું ટોન વાગશે!', en: 'Honk once and hear a sweet garba tune!' },
  { gu: 'આગળ ઢાબો છે, પાછળ કાકાનો ભરોસો છે!', en: 'Dhaba ahead, Kaka’s blessing behind!' },
  { gu: '-૪૦ ડિગ્રીમાં પણ મારું ડીઝલ ગરમ છે!', en: 'Even at -40 degrees my diesel runs warm!' },
  { gu: 'દૂરથી પસાર થજો, ટાયર નીચે બરફ ઉડે છે!', en: 'Pass with space, snow kicks up under these tires!' },
  { gu: 'જલ્દી શું છે ભાઈ? જિંદગી અને સેવ ઉસળ શાંતિથી જ મજા આવે!', en: 'What’s the rush bro? Life and Sev Usal are best enjoyed slowly!' },
  { gu: 'બ્લોક હીટર લગાવ્યું છે, નજર ના લગાડતા!', en: 'Block heater plugged in, don’t jinx my battery!' },
  { gu: 'અંતર જાળવો, અહીં બ્રેક મારતા ગાડી સ્કેટિંગ કરે છે!', en: 'Keep distance, hitting brakes here turns into figure skating!' },
  { gu: 'માતાજીની કૃપા અને વિન્ટર ટાયરનો સથવારો!', en: 'Grace above and winter tires below!' },
  { gu: 'સપના વડોદરાના, રોજગાર સસ્કેચવનનો!', en: 'Dreams from Vadodara, hustle in Saskatchewan!' },
  { gu: 'ઓવરટેક કરતાં પહેલાં મફલર સંભાળી લેજો!', en: 'Hold onto your scarf before overtaking!' },
  { gu: 'જેને ઉતાવળ હોય એ આકાશના રસ્તે ઊડી જાય!', en: 'Anyone in a huge hurry can take the sky lane!' },
  { gu: 'ચા પીને ચલાવજો, બરફમાં ઊંઘ આવી જશે!', en: 'Drink chai before driving, snow makes you sleepy!' },
  { gu: 'ગાંધીનગરથી સીધો ગ્રાન્ટ રોડ—નોનસ્ટોપ સફર!', en: 'Nonstop spirit from Gujarat to the prairies!' },
  { gu: 'દુશ્મનનું મોઢું કાળું, અમારી ટ્રકનો રંગ ગુલાબી!', en: 'Haters frown while our truck shines bright pink!' },
  { gu: 'પાવર ફુલ છે, પણ સ્પીડ કંટ્રોલમાં છે!', en: 'Full of power, always under control!' },
  { gu: 'સંગત સારી હોય તો લાંબો હાઈવે પણ ટૂંકો લાગે!', en: 'With good company, even an endless highway feels short!' },
  { gu: 'કીર્તિ શેઠનું ટેન્શન લ્યો નહીં, ભગવાન બેઠો છે!', en: 'Don’t sweat Kirti Sheth, truth wins out!' },
  { gu: 'ટ્રક મોટી છે, પણ અંદર બેઠેલાનું દિલ નરમ છે!', en: 'Big rig outside, soft heart inside!' },
  { gu: 'બરફનું તોફાન ભલે આવે, ડીલીવરી સમયસર જશે!', en: 'Bring on the blizzard, this delivery arrives on time!' },
  { gu: 'રાતે લાઈટ નીચે રાખજો, સામે પણ ભાઈબંધ આવે છે!', en: 'Dim your lights at night, your buddy is coming the other way!' },
  { gu: 'ખમણ ખાઓ, મસ્ત રહો, ટ્રાફિકમાં ચીડાશો નહીં!', en: 'Eat khaman, stay chill, don’t rage in traffic!' },
  { gu: 'અસલી હીરો એ જ જે બરફમાં બીજાને ધક્કો મારે!', en: 'Real heroes push strangers’ cars out of snowbanks!' },
  { gu: 'એન્જિન ગરમ અને ઈરાદા મજબૂત!', en: 'Warm engine and rock-solid spirit!' },
  { gu: 'પાછળ જોઈને હસી લેજો, આગળ મોજ જ મોજ છે!', en: 'Read the back and smile, pure joy lies ahead!' },
  { gu: 'જ્યાંથી ગુજરાતી નીકળે ત્યાં ઢાબો અને ચા બની જ જાય!', en: 'Wherever Gujaratis roll through, a dhaba and chai kettle appear!' }
];

export const ADS = [
  { gu: 'ચંપામાસીની આદુ ચા — -૪૦°માં પણ પરસેવો વળી જશે!', en: 'Champakmasi’s Ginger Chai — Sweat even at -40°!' },
  { gu: 'હેતલ ઓટો ડિસ્પેચ — જ્યાં મોટી કાર ફસાય ત્યાં અમારી રિક્ષા નીકળે!', en: 'Hetal Auto Dispatch — Where big cars get stuck, our rickshaws glide through!' },
  { gu: 'વડોદરાનું ફેમસ સેવ ઉસળ — એક ચમચો, અને બધો બરફ ગાયબ!', en: 'Famous Vadodara Sev Usal — One spoonful, and winter disappears!' },
  { gu: 'ભૂપતકાકા ટાયર એન્ડ બ્લોક હીટર — સવારે પહેલી કિકમાં ગાડી ચાલુ!', en: 'Bhupatkaka Tires & Block Heaters — Starts on the very first kick!' },
  { gu: 'કીર્તિ શેઠના સસ્તા મકાન? સાવધાન! પહેલા નકલી લીઝ ચેક કરો!', en: 'Kirti Sheth’s "Cheap" Leases? Beware! Check the fine print first!' },
  { gu: 'રેજાઈના વિન્ટર ગરબા નાઈટ — સ્વેટર સાથે દાંડિયા મફત!', en: 'Regina Winter Garba Night — Free dandiya sticks with every sweater!' },
  { gu: 'કારેલીબાગ વિન્ટર કુલ્ફી — ફ્રીજર બંધ, કુદરત ચાલુ!', en: 'Karelibaug Winter Kulfi — Freezers off, nature takes over!' },
  { gu: 'રેજાઈના કોલેજ આઈટી ક્લબ — વાઈફાઈ ફાસ્ટ, ચા વધુ ફાસ્ટ!', en: 'Regina Student Tech Club — Fast Wi-Fi, faster chai!' },
  { gu: 'માત્ર બરફથી ડરશો નહીં — ડબલ મફલર પહેરીને નીકળી પડો!', en: 'Don’t fear the frost — double up the muffler and roll out!' },
  { gu: 'ગરમ ખમણ અને દાબેલી — હોસ્ટેલના રાતના ભોજનનો શ્રેષ્ઠ ઉપાય!', en: 'Hot Khaman & Dabeli — The ultimate cure for late-night dorm hunger!' },
  { gu: 'સ્નો પ્લો હેલ્પલાઈન — તમારો છકડો ફસાઈ જાય તો અમને બોલાવો!', en: 'Snow Plow Helpline — Stuck in a drift? We haul out chakdos too!' },
  { gu: 'સસ્કેચવન સિલ્ક સાડી હાઉસ — સાડી ઉપર પાર્કા જેકેટ ફ્રી મેચિંગ!', en: 'Prairie Silk Sari House — Free matching winter parka styling!' },
  { gu: 'રેજાઈના ફૂડ ઈન્સ્પેક્શન — અસલી મસાલા લાવો, નકલી બોર્ડથી બચો!', en: 'Regina Food Safety — Keep real spices, avoid bogus knockoff signs!' },
  { gu: 'ઢાબા નાઈટ્સ — તંદૂરી રોટલા સાથે બરફનું દ્રશ્ય!', en: 'Dhaba Nights — Steaming tandoori rotis with a snowy highway view!' },
  { gu: 'રેડિયો ગરમ-ઠંડું ૯૯.૯ એફએમ — ૨૪ કલાક ઢોલ અને લો-ફાઈ તબલા!', en: 'Radio Garam-Thandu 99.9 FM — 24/7 Dhol & Tabla Lo-Fi!' },
  { gu: 'વસ્કાના બોટ ક્લબ (શિયાળુ આવૃત્તિ) — અત્યારે ફક્ત બરફ ચાલવાની પ્રેક્ટિસ!', en: 'Wascana Boat Club (Winter Edition) — Currently offering walking-on-ice practice!' },
  { gu: 'દાંડિયા ફિટનેસ — ૩૦ મિનિટ ગરબા = ૩૦૦ કેલરી બર્ન + ફુલ ગરમાવો!', en: 'Dandiya Fitness — 30 mins of Garba = 300 calories burned + instant warmth!' },
  { gu: 'જીગો ઓટો ટૂર્સ — વડોદરાના ગપ્પાં સાથે રેજાઈનાનું દર્શન!', en: 'Jigo Auto Tours — Regina sightseeing with authentic Vadodara stories!' }
];

export const RADIO_DJ = [
  { station: 0, gu: 'નમસ્તે રેજાઈના! તમે સાંભળી રહ્યા છો ગરબા બીટ્સ પર ઢોલ-ધામાલ, જ્યાં બરફમાં પણ પગ થિરકે છે!', en: 'Namaste Regina! You are tuned into Garba Beats with Dhol-Dhamal, where feet dance even in snow!' },
  { station: 0, gu: 'અલ્યા ભાઈ, બહાર -૩૮ હોય કે -૪૫, છ માત્રાનો તાલ ચાલુ રહે એટલે દિલ ગરમ જ રહે!', en: 'Hey folks, whether it is -38 or -45 outside, keep that 6/8 beat rolling and your heart stays warm!' },
  { station: 0, gu: 'આજનું સ્પેશિયલ ગીત આપણા રિક્ષાવાળા મિત્રો માટે—સ્નોમાં પણ ડ્રિફ્ટ મારતા રહો!', en: 'This next track goes out to all our rickshaw drivers—keep drifting smoothly through the snow!' },
  { station: 0, gu: 'કોણે કીધું નવરાત્રિ વર્ષમાં એક જ વાર આવે? વિક્ટોરિયા પાર્કની લારીએ રોજ ગરબા છે!', en: 'Who said Navratri only comes once a year? At Victoria Park’s stall it is Garba every night!' },
  { station: 0, gu: 'બે તાળી, ત્રણ તાળી, ને હવે વિન્ટર જેકેટ સાથે ચાર તાળી! ચાલો વોલ્યુમ વધારો!', en: 'Two claps, three claps, and now four claps in winter parkas! Turn the volume up!' },
  { station: 0, gu: 'હવે આગળ આવી રહ્યો છે તાબડતોડ ઢોલનો નવો રાઉન્ડ—સીટ બેલ્ટ બાંધી રાખજો!', en: 'Coming up next is an all-new rapid dhol solo—keep your seatbelts fastened!' },
  { station: 0, gu: 'હેતલબેન તરફથી બધા ડ્રાઈવરોને શુભેચ્છા—આજે ટિપ ડબલ મળે એવી પ્રાર્થના!', en: 'Shoutout from Hetalben to all drivers—wishing everyone double tips today!' },
  { station: 1, gu: 'શાંત સાંજ, બરફના ધીમા ટીપાં, અને તબલા લો-ફાઈ—ચાનો કપ લઈને આનંદ માણો.', en: 'Quiet evening, drifting snowflakes, and Tabla Lo-Fi—grab a cup of chai and unwind.' },
  { station: 1, gu: 'લાયબ્રેરીમાં વાંચતા બધા વિદ્યાર્થીઓ માટે આ ધીમી તબલાની થાપ—ટેન્શન છોડી દો.', en: 'For every student studying late at the Library, let these gentle tabla rhythms ease the stress.' },
  { station: 1, gu: 'અડધી રાતનો વિન્ડચિલ અને રસ્તાની લાઈટો—તમે સાંભળો છો રેજાઈના લો-ફાઈ સ્ટુડિયો.', en: 'Midnight windchill and glowing streetlamps—you are listening to Regina Lo-Fi Studio.' },
  { station: 1, gu: 'ફોકસ કરો મિત્રો, સવાર થતા સુધીમાં તો બધી અસાઈનમેન્ટ પૂરી થઈ જશે.', en: 'Stay focused friends, by sunrise every last assignment will be finished.' },
  { station: 1, gu: 'અરે વાહ, કોઈકે લખ્યું છે કે આ મ્યુઝિક સાંભળતા એમના બ્લેન્કેટમાં ઉનાળો આવી ગયો!', en: 'Haha, a listener wrote in saying this beat brought summer right under their blanket!' },
  { station: 1, gu: 'ધીમા તાલે ગાડી ચલાવો, વળાંક પર કાળો બરફ છે ભાઈઓ અને બહેનો.', en: 'Cruise nice and slow, watch for black ice on the turns, brothers and sisters.' },
  { station: 1, gu: 'તબલાની ગુંજ અને ગરમ દાળ-ભાતની યાદ—બસ એ જ આપણું સુખ છે.', en: 'The hum of tabla and memories of warm home-cooked meals—that is pure peace.' },
  { station: 2, gu: 'પધારો પ્રેરી ભજન અને ફોક રેડિયો પર! આજે સૂરજ જલ્દી આથમ્યો છે, પણ આશાની જ્યોત અખંડ છે.', en: 'Welcome to Prairie Bhajan & Folk Radio! The sun set early today, yet hope shines bright.' },
  { station: 2, gu: 'સુરસાગરથી વસ્કાના સુધીની લાંબી મુસાફરી—તંબૂરાના તાર પર સાંભળો શાંતિના સૂર.', en: 'A long journey from Sursagar to Wascana—hear peaceful acoustic melodies right here.' },
  { station: 2, gu: 'ભૂપતકાકાના ઢાબા તરફથી આ ભજન બધા હાઈવે ટ્રક ડ્રાઈવરોને અર્પણ છે.', en: 'Dedicated by Bhupatkaka’s Dhaba to every hardworking highway driver out in the cold.' },
  { station: 2, gu: 'જ્યારે રસ્તો મુશ્કેલ લાગે ત્યારે એક ઊંડો શ્વાસ લો અને સવારની રાહ જુઓ.', en: 'When the road feels tough, take a deep breath and trust the morning sun.' },
  { station: 2, gu: 'ગુજરાતી લોકસંગીત અને કેનેડિયન ગિટારનો આ અનોખો સંગમ સાંભળતા રહો.', en: 'Keep enjoying this one-of-a-kind blend of Gujarati folk and prairie acoustic guitar.' },
  { station: 2, gu: 'ચંપામાસી કહે છે—જે બીજાની મદદ કરે છે એનું સ્ટવ ક્યારેય બુઝાતું નથી!', en: 'Champakmasi says—the stove of those who help others never burns out!' },
  { station: 2, gu: 'સાંજના આકાશમાં તારા ચમકી રહ્યા છે, શાંતિથી ઘરે પહોંચો.', en: 'Stars are sparkling across the twilight sky, drive home safe and peacefully.' },
  { station: 3, gu: 'બૂમ! ઢોલ ટેક્નો પર તમારું સ્વાગત છે—અત્યારે બેઝ એટલો ભારે છે કે કાર પરનો બરફ પણ ખરી જશે!', en: 'BOOM! Welcome to Dhol Techno—the bass is so heavy it will shake the snow right off your hood!' },
  { station: 3, gu: 'સ્ટેયરિંગ પકડી રાખો! ૧૩૫ બીપીએમ પર વડોદરાના ઢોલ અને સિન્થેસાઈઝરનો ધમાકો!', en: 'Grip that wheel! Vadodara dhol meets full-throttle synth at 135 BPM!' },
  { station: 3, gu: 'જો તમને ઊંઘ આવતી હોય તો આ ટ્રેક તરત જાગૃત કરી દેશે—અવાજ ફૂલ કરો!', en: 'Feeling drowsy on shift? This drop will wake up the whole block—crank it!' },
  { station: 3, gu: 'કીર્તિ શેઠના કાન ફાટી જાય એવો સુપર બીટ આવી રહ્યો છે—રેડી રહો!', en: 'Here comes a beat loud enough to rattle Kirti Sheth’s windows—get ready!' },
  { station: 3, gu: 'યુનિવર્સિટીના છોકરાઓ પાર્ટી મોડમાં આવી ગયા છે! બરફમાં નાચવા તૈયાર થઈ જાઓ!', en: 'Campus crowd just hit party mode! Get ready to dance in your snow boots!' },
  { station: 3, gu: 'નાઈટ શિફ્ટના બધા ભાઈઓ-બહેનો માટે નોનસ્ટોપ ઢોલ ઈલેક્ટ્રો મિક્સ!', en: 'Nonstop Dhol Electro Mix for all night-shift legends out there!' },
  { station: 3, gu: 'લાસ્ટ ડ્રોપ માટે તૈયાર? રિક્ષાનો હોર્ન વગાડીને સાથ આપો!', en: 'Ready for the final drop? Lay on that rickshaw horn along with the beat!' }
];

export const TIPS = [
  { gu: 'લારી પાસે ઊભા રહો અથવા ગરમ ચા-નાસ્તો ખરીદો એટલે તમારો ગરમાવો અને તબિયત તરત વધશે!', en: 'Stand near a stall or buy hot chai and snacks to restore both Warmth and Health fast!' },
  { gu: 'રિક્ષામાં બેસીને હોર્ન [H] વગાડશો તો નજીકના મુસાફરો ભાડા માટે આવશે—રોકડા કમાવાનો મસ્ત રસ્તો!', en: 'Honk [H] in your rickshaw near pedestrians to pick up paying fares—great way to earn cash!' },
  { gu: 'બરફના રસ્તા પર તીવ્ર વળાંક લેતા પહેલાં સ્પીડ થોડી ઓછી કરો અથવા Space થી હેન્ડબ્રેક ડ્રિફ્ટ મારો.', en: 'Ease off the gas or tap Space for a handbrake drift before tight snowy turns.' },
  { gu: 'જો ગરમાવો શૂન્ય થઈ જશે તો ઠંડીથી બેભાન થઈ જશો અને સીધા હોસ્પિટલ પહોંચશો!', en: 'If your Warmth hits zero, hypothermia knocks you out and lands you in the hospital!' },
  { gu: 'પોલીસ વોન્ટેડ સ્ટાર લાગે ત્યારે ગલીઓમાં છુપાઈ જાઓ અથવા રસ્તો બદલી નાખો.', en: 'When you have Wanted stars, duck into side streets and stay out of police sight until it cools down.' },
  { gu: 'તમારી ઓટો રિક્ષા નાની હોવાથી ટ્રાફિક અને સાંકડી ગલીઓમાંથી સહેલાઈથી નીકળી જાય છે.', en: 'Your auto rickshaw is compact—use it to weave cleanly through traffic and tight alleys.' },
  { gu: 'રેડિયો [R] બદલીને ગરબા, તબલા લો-ફાઈ, ભજન ફોક કે ઢોલ ટેક્નોની મજા માણો!', en: 'Cycle radio stations [R] for Garba, Tabla Lo-Fi, Prairie Bhajan Folk, or Dhol Techno!' },
  { gu: 'ફોન [P] ખોલીને હેતલના ડિસ્પેચ મિશન અને બાકીની પ્રગતિ ગમે ત્યારે જોઈ શકો છો.', en: 'Open your Phone [P] anytime to check Hetal’s dispatch missions and track progress.' },
  { gu: 'ગેરેજમાં જઈને તમે અનલોક કરેલા વાહનો બહાર કાઢી શકો છો—અહીં બધાનું બ્લોક હીટર લાગેલું હોય છે!', en: 'Visit the Garage to spawn any unlocked vehicle—everything there stays plugged into a block heater!' },
  { gu: 'દરેક લારી પર અલગ-અલગ વસ્તુ મળે છે: ચા સૌથી વધુ ગરમાવો આપે છે, સેવ ઉસળ અને ઊંધિયું તબિયત વધારે છે.', en: 'Each stall specializes: chai gives max warmth, while Sev Usal and Undhiyu boost health big time.' },
  { gu: 'મોટા ટ્રક અને સ્નો પ્લો ભારે છે—એનાથી રસ્તાની વસ્તુઓ ખસેડવી સહેલી પડે છે.', en: 'Heavy trucks and snow plows carry massive momentum—great for clearing obstacles.' },
  { gu: 'નકશો [M] ખોલીને રેજાઈનાના બધા મહત્વના સ્થળો અને મિશનના નિશાન જોઈ લો.', en: 'Open the Map [M] to spot landmarks across Regina and locate active mission markers.' },
  { gu: 'રાત્રે અને બરફના તોફાનમાં ગરમાવો વધારે ઝડપથી ઘટે છે, એટલે લારીઓ પર નજર રાખજો!', en: 'Warmth drains faster at night and during blizzards—keep an eye on nearby food stalls!' },
  { gu: 'વસ્કાના લેક અને વિક્ટોરિયા પાર્ક આસપાસ સૌથી વધુ મુસાફરો મળી રહે છે.', en: 'Wascana Lake and Victoria Park are prime hotspots for finding rickshaw fares.' },
  { gu: 'ચાની લારીએ કીર્તિ શેઠના ગુંડાઓ દેખાય તો સાવચેત રહેજો, મિશન પહેલાં તૈયારી કરી લો.', en: 'Keep your eyes peeled around the chai stall when Kirti Sheth’s crew is on the move.' },
  { gu: 'સ્કૂટર અને બાઈક બરફ પર ખૂબ ઝડપી છે પણ અથડામણમાં જલ્દી સરકી જાય છે!', en: 'Scooters and bikes zip through traffic fast, though they slide quickly on collisions!' },
  { gu: 'તમારી પાસે પૂરતા પૈસા હોય ત્યારે ભૂપતકાકાના ઢાબાની આખી થાળી જરૂર ટ્રાય કરજો.', en: 'When your pockets are full, swing by Bhupatkaka’s Dhaba for a full hearty meal.' },
  { gu: 'રેજાઈનામાં દરેક ચોક પર નાનું નામ બોર્ડ છે—દિશા ભૂલી જાઓ તો બોર્ડ વાંચી લેજો!', en: 'Look out for bilingual street signs and shop boards if you lose your bearings!' }
];

export const UI = {
  title: { gu: 'ગરમ ચા, ઠંડું રેજાઈના', en: 'Garam Chai, Thandu Regina' },
  subtitle: { gu: 'વડોદરાની ધમાલ, -૪૦° સસ્કેચવનમાં!', en: 'Vadodara Street Life in -40° Saskatchewan!' },
  menu: { gu: 'મેનુ', en: 'Menu' },
  start: { gu: 'નવી રમત શરૂ કરો', en: 'Start New Game' },
  resume: { gu: 'ચાલુ રાખો', en: 'Resume Game' },
  restart: { gu: 'ફરીથી શરૂ કરો', en: 'Restart' },
  quit: { gu: 'મુખ્ય મેનુ', en: 'Main Menu' },
  settings: { gu: 'સેટિંગ્સ', en: 'Settings' },
  quality: { gu: 'ગ્રાફિક્સ ક્વોલિટી', en: 'Graphics Quality' },
  qualityLow: { gu: 'લો (હલકું)', en: 'Low' },
  qualityMedium: { gu: 'મીડિયમ (મધ્યમ)', en: 'Medium' },
  qualityHigh: { gu: 'હાઈ (જબરું)', en: 'High' },
  sound: { gu: 'અવાજ અને સંગીત', en: 'Sound & Audio' },
  masterVolume: { gu: 'મુખ્ય અવાજ', en: 'Master Volume' },
  radioVolume: { gu: 'રેડિયો અવાજ', en: 'Radio Volume' },
  sfxVolume: { gu: 'ઈફેક્ટ્સ અવાજ', en: 'SFX Volume' },
  mute: { gu: 'મ્યુટ (અવાજ બંધ)', en: 'Mute Audio' },
  subtitles: { gu: 'ભાષા અને સબટાઇટલ', en: 'Language & Subtitles' },
  subtitlesBoth: { gu: 'ગુજરાતી + અંગ્રેજી', en: 'Gujarati + English' },
  subtitlesGu: { gu: 'ફક્ત ગુજરાતી', en: 'Gujarati Only' },
  subtitlesEn: { gu: 'ફક્ત અંગ્રેજી', en: 'English Only' },
  controls: { gu: 'કંટ્રોલ્સ', en: 'Controls' },
  controlsMove: { gu: 'ચાલવું / દોડવું: W A S D / તીર', en: 'Walk / Run: W A S D / Arrows' },
  controlsDrive: { gu: 'વાહન ચલાવો / બ્રેક: W A S D / તીર', en: 'Drive / Brake: W A S D / Arrows' },
  controlsHandbrake: { gu: 'હેન્ડબ્રેક ડ્રિફ્ટ: Space', en: 'Handbrake Drift: Space' },
  controlsEnterExit: { gu: 'વાહનમાં બેસો / ઉતરો: F', en: 'Enter / Exit Vehicle: F' },
  controlsHorn: { gu: 'હોર્ન / મુસાફર બોલાવો: H', en: 'Horn / Hail Fare: H' },
  controlsInteract: { gu: 'વાત કરો / લારી / ખરીદી: E', en: 'Talk / Stall / Buy: E' },
  controlsRadio: { gu: 'રેડિયો સ્ટેશન બદલો: R', en: 'Next Radio Station: R' },
  controlsMap: { gu: 'નકશો ખોલો: M', en: 'Open Map: M' },
  controlsPhone: { gu: 'ફોન અને મિશન: P', en: 'Phone & Missions: P' },
  controlsGarage: { gu: 'ગેરેજ ખોલો: G', en: 'Open Garage: G' },
  close: { gu: 'બંધ કરો', en: 'Close' },
  back: { gu: 'પાછા જાઓ', en: 'Back' },
  save: { gu: 'સેવ કરો', en: 'Save' },
  map: { gu: 'રેજાઈના નકશો', en: 'Regina Map' },
  missions: { gu: 'મિશન', en: 'Missions' },
  activeMission: { gu: 'ચાલુ મિશન', en: 'Active Mission' },
  missionSelect: { gu: 'મિશન પસંદ કરો', en: 'Select Mission' },
  objective: { gu: 'હાલનું કામ', en: 'Objective' },
  reward: { gu: 'ઈનામ', en: 'Reward' },
  completed: { gu: 'પૂર્ણ થયું', en: 'Completed' },
  locked: { gu: 'લોક છે', en: 'Locked' },
  freeRoam: { gu: 'મન ફાવે તેમ ફરો (ફ્રી રોમ)', en: 'Free Roam' },
  wanted: { gu: 'પોલીસ વોન્ટેડ', en: 'Wanted Level' },
  warmth: { gu: 'ગરમાવો', en: 'Warmth' },
  freezing: { gu: 'ઠૂંઠવાઈ રહ્યા છો! ચા પીઓ!', en: 'Freezing! Find Heat or Chai!' },
  money: { gu: 'રોકડા', en: 'Cash' },
  health: { gu: 'તબિયત', en: 'Health' },
  radio: { gu: 'રેડિયો', en: 'Radio' },
  radioOff: { gu: 'રેડિયો બંધ', en: 'Radio Off' },
  weather: { gu: 'હવામાન', en: 'Weather' },
  weatherClear: { gu: 'ખૂલ્લો ઠંડો તડકો', en: 'Crisp Winter Sun' },
  weatherSnow: { gu: 'હળવી બરફવર્ષા', en: 'Snowfall' },
  weatherBlizzard: { gu: 'તોફાની બરફનું વાવાઝોડું', en: 'Prairie Blizzard' },
  time: { gu: 'સમય', en: 'Time' },
  speed: { gu: 'ઝડપ', en: 'Speed' },
  enterVehicle: { gu: 'વાહનમાં બેસો [F]', en: 'Enter Vehicle [F]' },
  exitVehicle: { gu: 'વાહનમાંથી ઉતરો [F]', en: 'Exit Vehicle [F]' },
  horn: { gu: 'હોર્ન વગાડો [H]', en: 'Honk Horn [H]' },
  talk: { gu: 'વાત કરો', en: 'Talk' },
  eat: { gu: 'ખાઓ / પીઓ', en: 'Eat / Drink' },
  buy: { gu: 'ખરીદો', en: 'Buy' },
  payFare: { gu: 'ભાડું વસૂલો / મુસાફર ઉતારો', en: 'Collect Fare / Drop Off' },
  pickupFare: { gu: 'મુસાફર બેસાડો [H]', en: 'Pick Up Fare [H]' },
  fareEarned: { gu: 'ભાડું મળ્યું!', en: 'Fare Earned!' },
  warmUp: { gu: 'લારી પાસે તાપણી / ગરમાવો લો', en: 'Warm Up Here' },
  busted: { gu: 'પકડાઈ ગયા! પોલીસ ચોકી!', en: 'BUSTED!' },
  bustedSub: { gu: 'કોન્સ્ટેબલે દંડ ફાડ્યો ને હાથમાં ઠંડી કોફી પકડાવી દીધી.', en: 'Constable wrote a fine and confiscated your contraband.' },
  frozen: { gu: 'બરફમાં થીજી ગયા!', en: 'FROZEN OUT!' },
  hospital: { gu: 'રેજાઈના જનરલ હોસ્પિટલ', en: 'Regina General Hospital' },
  hospitalSub: { gu: 'ડોક્ટરોએ ગરમ ધાબળા અને સૂપ આપીને પાછા ભાનમાં લાવ્યા.', en: 'Doctors thawed you out with hot soup and heavy blankets.' },
  wasted: { gu: 'બેભાન થઈ ગયા! હોસ્પિટલ!', en: 'KNOCKED OUT!' },
  missionPassed: { gu: 'મિશન ફતેહ! ભૂકા કાઢી નાખ્યા!', en: 'MISSION PASSED!' },
  missionFailed: { gu: 'મિશન નિષ્ફળ ગયું!', en: 'MISSION FAILED!' },
  tryAgain: { gu: 'ફરી પ્રયત્ન કરો', en: 'Try Again' },
  continueGame: { gu: 'આગળ વધો', en: 'Continue' },
  phone: { gu: 'ફોન', en: 'Phone' },
  phoneDispatch: { gu: 'હેતલ ડિસ્પેચ', en: 'Hetal Dispatch' },
  phoneContacts: { gu: 'સંપર્કો', en: 'Contacts' },
  phoneMessages: { gu: 'સંદેશા', en: 'Messages' },
  phoneCall: { gu: 'કોલ કરો', en: 'Call' },
  garage: { gu: 'ગેરેજ અને બ્લોક હીટર', en: 'Garage & Block Heater' },
  garageSelect: { gu: 'વાહન પસંદ કરો', en: 'Select Vehicle' },
  garagePlugged: { gu: 'બ્લોક હીટર પ્લગ ચાલુ છે', en: 'Block Heater Plugged In' },
  garageSpawn: { gu: 'બહાર લાવો', en: 'Spawn Vehicle' },
  stallMenu: { gu: 'લારીનું મેનુ', en: 'Stall Menu' },
  notEnoughMoney: { gu: 'ખિસ્સામાં પૂરા પૈસા નથી ભઈ!', en: 'Not enough cash, bro!' },
  timeLeft: { gu: 'બાકી સમય', en: 'Time Left' },
  distance: { gu: 'અંતર', en: 'Distance' },
  skipIntro: { gu: 'સ્કિપ [Space]', en: 'Skip [Space]' },
  nextLine: { gu: 'આગળ [Space / Click]', en: 'Next [Space / Click]' }
};
