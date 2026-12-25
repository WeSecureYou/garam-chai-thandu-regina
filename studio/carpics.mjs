// Makes public/cars/<id>.webp, the car pictures on the phone, from the game's own models. Run again after changing a car.
// usage: sh studio/mac.sh node studio/carpics.mjs [id,id]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const only = process.argv[2]?.split(',');
mkdirSync('public/cars', { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let b;
try {
  await server.listen();
  b = await chromium.launch({ headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
  const p = await b.newPage({ viewport: { width: 1000, height: 640 } });
  await p.goto(server.resolvedUrls.local[0] + '?q=high&season=summer&time=day');
  await p.waitForSelector('.sheet.main', { timeout: 90000 });
  const ids = await p.evaluate(async () => { const { VEHICLES } = await import('/src/vehicles.js'); return Object.keys(VEHICLES); });
  await p.evaluate(() => { G.set.season = 'summer'; G.sky.setSeason('summer', true); G.seasons?.(1); }); await p.waitForTimeout(4000);
  let sum = 0;
  for (const id of ids) {
    if (only && !only.includes(id)) continue;
    const url = await p.evaluate(async id => (await import('/src/phoneart.js')).renderCarPic(window.G, id), id);
    if (!url) { console.log('NO PICTURE', id); continue; }
    const d = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(`public/cars/${id}.webp`, d); sum += d.length;
  }
  console.log('pictures', (sum / 1024).toFixed(0), 'KB');
} finally { await b?.close(); await server.close(); }
