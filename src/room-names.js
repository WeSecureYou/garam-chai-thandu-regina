// Shops whose name does not say what they sell, or says the wrong thing: which room they open, and what is on their list.
// A row is [room, menu, names]; a name matches from its start. Checked with: NAMES=1 node studio/shopcheck.mjs .
const T = [
  ['leaf', 'leaf', "canna|the joint cannabis|g's cannabis|green dreams|the stash spot|the weed store|fire & flower|tokyo smoke|value buds|lucid cannabis|farmer jane|5buds|cost cannabis|omagakii|albert st vapes|vapexcape|drb vapes|vaping the way|unique smoke"],
  ['book', 'books', "spafford books|the book |indigo|coles$|comic ?readers|eb games|redline hobby|nut man"], ['pets', 'pet', "petland|pet valu|pat's pets|metro pet|the cathedral pet|posh paws|house of paws|the bone & biscut|prairie aquatics"],
  ['nails', 'gift', "nam nu|nails by|regina nail|downtown nail|p&l nails|châu lệ|venus nails|anna nails|tammy's nails|kim's nails|think pink|sunle nail|mandala massage|pür indulgence|slayed|refine studios|his and her spa|en vogue day spa"],
  // filed under the wrong trade on the map
  ['pub', 'diner', "brown'?s social"], ['auto', 'hardware', 'capital (automotive|ford)'], ['desk', 'office', 'jack staples|co-op refinery|quickbit'], ['clothes', 'clothes', "colin o'brian|thee lingerie|boss$"], ['home', 'furn', 'ashley home'], ['mini', 'mini', 'italian star|takeaway gourmet'], ['thrift', 'clothes', 'cashopolis'],
  ['clothes', 'clothes', "lovisa|ricki's|melanie lyne|la vie en rose|penningtons|carter's|urban planet|nico lady|suzanne's|mr\\. big and tall|warehouse one|uformia|bellezza moda|premium label|infiniti leather|moores|below the belt|bluenotes|claire's|cleo$|jersey city|lammle's|madame yes|boathouse|empire$|roots$|cho's alterations|we stitch"],
  ['clothes', 'sport', 'havik|atmosphere|olympic super'],
  ['thrift', 'clothes', "plato's closet|the salvation army|secondhand wonderland|happy jack's|smart cash pawn"],
  ['tech', 'elec', 'jump\\.ca|the source$|prairiemobile|nanotech|smartloop|cell style'],
  ['home', 'furn', 'sleep country|structube|urban barn|bouclair|jysk|budget furnishings|coast appliances|canadian appliance|sleepyhum|regal flooring|flooring superstore|mortise|vintage iron'],
  ['home', 'home', 'bed bath|twb home'],
  ['grocery', 'grocery', "freshco|wholesale club|jackson's independent|klein's$"], ['mini', 'mini', 'indian market'],
  ['gas', 'fuel', 'circle k|regina discount gas|prairie gas|co-op (gas|propane|cardlock)|mobil @'], ['gas', 'mini', 'lucky 33|cost can liq|willow park wine|urban cellars|sobeys liquor|co-op liquor'],
  ['barn', 'hardware', "cabela's|sherwin|u-haul|dutch growers|plant ranch|west 25th|unique gardens|nutrien|brandt peter|derkson|cowtown|village rv|johnny's hot tub|co-op home centre|superstore garden"], ['barn', 'sport', 'golf town|western cycle|dutch cycle|fresh air exp'],
  ['auto', 'hardware', "rudy's breaks|midas|micro tune|wow cars|tri's dent|crestview|kia$|vy infinity|wheaton|taylor volks|regina motor|adas|partsource|co-op car ?wash"],
  ['gift', 'gift', "lindt|crocus and ivy|victoria jew|spirit halloween|bentley|barker's|pink rose|long & mcquade|burns - hanley|hillberg|tiger tiger|stuffy riders|fabricland|succulicious|sephora"],
  ['salon', 'gift', "instyle|scissors & spice|tommy gun's|tan fx|fabutan|cosmo prof"],
  ['clinic', 'pharm', 'fyidoctors|spectrum eye|pasqua hospital|regina general hospital'],
  ['spice', 'indian', "dawat|india palace|taste of pakistan|dosa and|rasoi|tandoori|i dine indian|da india|tamarind|little nepal|ginger garlic|afghan cuisine|marhaban|regency palace|turkish express"],
  ['diner', 'diner', "smitty's|denny's|ihop|perkins|cora$|mr breakfast|breakfast bistro|oeb breakfast|ricky's|fandoms diner|sparky's|chuck e|copper kettle|cravings all day|the everyday kitchen|tim's kitchen|k family|cozy haus|applebee's|chester's|c\\.w\\. kitchen|j & a|o\\.b\\. kitchen"],
  ['grill', 'diner', "the keg|chop$|montana's|smokin'|fired up|caraway|mr mikes|original joe's|cow and potato|fireside|the chimney|rock creek$|the lakeshore|golf's|the diplomat|the m:eating|seven oaks|the lazy owl"],
  ['taverna', 'diner', "olive garden|bonzzini's|east side mario|blanco cantina|guac mexi|agave|chachalacas|marokena|luna$|les chats|wally b's|fresh carnival|chapoy's|rosemary and|park street garden|the willow on|fola$|africa jazz|selam"],
  ['restaurant', 'diner', "joey's only|fin city"], ['noodle', 'asian', "kuya wayne's|wasabi$|hana kitchen|mekong|hung kitchen"],
  ['pub', 'diner', "four seasons|4 seasons|the canadian brewhouse|lancaster taphouse|birmingham's|the broken rack|barley mill|the open tap|rock creek tap|gabriel's brewhouse|broadway's lounge"],
  ['pizza', 'pizza', "baba's dough|little caesars|panago|papa john's|red swan|famoso"],
  ['cafe', 'cafe', 'cobs bread|gong cha|so tealicious|the french press|le macaron|brewed awak'], ['cafe', 'dq', "dandy's artisan|polar palace"],
  ['fast', 'burger', "five guys|fuddruckers|carl's jr|meltwich"], ['fast', 'taco', 'taco time|taco del mar|barburrito'], ['fast', 'chicken', 'jollibee|wing-o|wingz'], ['sub', 'wrap', 'opa!|freshii'], ['sub', 'subs', 'bánh mì'],
  ['desk', 'office', 'little free|storagemart'],
].map(([room, menu, s]) => [room, menu, new RegExp('^(' + s + ')', 'i')]);
export const known = name => T.find(t => t[2].test(name || ''));
