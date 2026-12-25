// sh studio/mac.sh node studio/car-test.mjs. Bundle the actual game modules, no map/server/GPU needed.
import { build } from 'vite';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
const entry = fileURLToPath(new URL('./car-test.mjs', import.meta.url));
const [bundle] = await build({ logLevel: 'error', configFile: false,
  plugins: [{name:'drive-test',load(id){ if (id === entry) return 'import { Tune } from "../src/tune.js"; import { predict, fields } from "../src/setup.js"; (' + run.toString() + ')(Tune, predict, fields)'; }}],
  build: { write:false, minify:false, lib:{ entry, formats:['iife'], name:'DriveTest' } }
});
const b = await chromium.launch({args:['--mute-audio','--disable-gpu']});
try {
  const page = await b.newPage({deviceScaleFactor:1});
  page.on('console', m => { if (m.type() === 'log') console.log(m.text()); });
  await page.evaluate(bundle.output.find(f=>f.type==='chunk' && f.isEntry).code);
} finally { await b.close(); }
function run(Tune, predict, fields) {
const G = { life: { s: {} }, player: {} };
G.tune = Object.assign(Object.create(Tune.prototype), { G });
const id = 'gt63', stock = G.tune.of(id), built = { ...stock, eng:3, tur:2, brk:3, sus:2, exh:3 };
function test(name, t, snow=false) {
  const p = predict(G,id,t,snow);
  console.log(name.padEnd(20), ...[p.a,p.br,p.top,p.g40,p.g150].map(v=>v?.toFixed(3).padStart(8) || '       —'));
  return p;
}
console.log(id.padEnd(20), ' 0–100 s  100–0 m top km/h  g at 40 g at 150');
for (let dm=0;dm<4;dm++) test('Mode '+dm,{...stock,dm});
test('Snow',stock,true);
for(const k of ['eng','tur','brk','tyr','sus','exh']) for(const v of [0,k==='tur'||k==='sus'?2:3]) test(k+' '+v,{...stock,[k]:v});
for(const f of fields(id,built)) for(const v of [f.min,f.max]) test(f.k+' '+v,{...built,su:{own:1,[f.k]:v}});
}
