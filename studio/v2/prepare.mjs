// Turns an exported copy of the game into the v2 preview (served at /v2/ on the live address, or on its own).
// Only the copy is changed, so merging this branch can never change the live game. Usage: node prepare.mjs <copy>
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
const dir = process.argv[2]; if (!dir) throw Error('usage: node prepare.mjs <copy>');
const LIVE = ['garam-chai-thandu-regina.vercel.app'];
function put(file, from, to) {
  const p = join(dir, file), s = readFileSync(p, 'utf8');
  if (s.split(from).length !== 2) throw Error(`${file} changed, look at studio/v2/prepare.mjs: ${from}`);
  writeFileSync(p, s.replace(from, () => to));
}
const shim = `<meta name="robots" content="noindex,nofollow"><script>${readFileSync(new URL('./shim.js', import.meta.url), 'utf8')}</script>`;
const label = '<p class="v2" style="margin:8px 0 0;font-size:14px;color:#aab3bd">v2 preview</p>';
// the shim first, before anything else on the page
put('index.html', '<head><meta charset="utf-8">', '<head><meta charset="utf-8">' + shim);
put('public/stats.html', '<meta charset="utf-8">', '<meta charset="utf-8">' + shim);
put('index.html', '<i><b id="lb"></b></i>', label + '<i><b id="lb"></b></i>');
put('src/menu.js', "${title.replace(', ', ',<br>')}</span>", "${title.replace(', ', ',<br>')} v2</span>");
// saves, accounts and numbers go to this project's own functions; say, talk and yt stay absolute (the live ones)
put('src/cloud.js', "fetch('/api/cloud'", "fetch('api/cloud'");
put('src/pulse.js', "fetch('/api/pulse'", "fetch('api/pulse'");
put('src/baka.js', "fetch('/api/baka'", "fetch('api/baka'");
put('public/stats.html', "fetch('/api/pulse'", "fetch('api/pulse'");
// files that were asked for from the top of the address
put('src/boards.js', "B = '/models/street/signs_'", "B = import.meta.env.BASE_URL + 'models/street/signs_'");
put('src/audio.js', "loadVoices(url = '/voice/')", "loadVoices(url = import.meta.env.BASE_URL + 'voice/')");
put('src/dials.js', "open('/stats.html'", "open('stats.html'");
put('public/app.webmanifest', '"start_url": "/"', '"start_url": "./"');
// room codes of their own: a v2 player and a live player never meet
put('src/multi.js', "PRE = 'gctr-regina-'", "PRE = 'gctr-v2-'");
// under /v2 the page's origin is the live site while the function answers for this project
for (const f of ['api/cloud.js', 'api/pulse.js']) put(f, "new URL(from).host !== req.headers.get('host')", `![req.headers.get('host'), ...${JSON.stringify(LIVE)}].includes(new URL(from).host)`);
put('api/baka.js', "new URL(req.headers.get('origin')).host !== req.headers.get('host')", `![req.headers.get('host'), ...${JSON.stringify(LIVE)}].includes(new URL(req.headers.get('origin')).host)`);
for (const f of ['say.js', 'talk.js', 'yt.js', '_say.js']) rmSync(join(dir, 'api', f));
const v = JSON.parse(readFileSync(join(dir, 'vercel.json'), 'utf8'));
v.headers.push({ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] });
v.git = { deploymentEnabled: false };
writeFileSync(join(dir, 'vercel.json'), JSON.stringify(v, null, 2));
console.log('v2 copy ready in', dir);
