// Shops whose name does not say what they sell, or says the wrong thing: which room they open, and what is on their list.
// A row is [room, menu, names]; a name matches from its start. Checked with: NAMES=1 node studio/shopcheck.mjs .
const T = [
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
  ['gift', 'gift', "lindt|indigo|coles$|tokyo smoke|value buds|vaping the way|crocus and ivy|victoria jew|spirit halloween|bentley|barker's|pink rose|long & mcquade|burns - hanley|hillberg|tiger tiger|stuffy riders|fabricland|succulicious|sephora"], ['gift', 'pet', 'petland|the bone & biscut|prairie aquatics'],
  ['salon', 'gift', "mandala massage|instyle|scissors & spice|tommy gun's|tan fx|fabutan|refine studios|cosmo prof|pür indulgence|sunle nail|slayed"],
  ['clinic', 'pharm', 'fyidoctors|spectrum eye|pasqua hospital|regina general hospital'],
  ['restaurant', 'diner', "applebee's|perkins|cozy haus|joey's only|fin city"], ['noodle', 'asian', "kuya wayne's|wasabi$|hana kitchen|mekong|hung kitchen"],
  ['pub', 'diner', "four seasons|4 seasons|the canadian brewhouse|lancaster taphouse|birmingham's|the broken rack|barley mill|the open tap|rock creek tap|gabriel's brewhouse|broadway's lounge"],
  ['pizza', 'pizza', "baba's dough|little caesars|panago|papa john's|red swan|famoso"],
  ['cafe', 'cafe', 'cobs bread|gong cha|so tealicious|the french press|le macaron|brewed awak'], ['cafe', 'dq', "dandy's artisan|polar palace"],
  ['fast', 'burger', "five guys|fuddruckers|carl's jr|meltwich"], ['fast', 'taco', 'taco time|taco del mar|barburrito'], ['fast', 'chicken', 'jollibee|wing-o|wingz'], ['sub', 'wrap', 'opa!|freshii'], ['sub', 'subs', 'bánh mì'],
  ['desk', 'office', 'little free|storagemart'],
].map(([room, menu, s]) => [room, menu, new RegExp('^(' + s + ')', 'i')]);
export const known = name => T.find(t => t[2].test(name || ''));
