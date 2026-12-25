// Makes src/facades.bin, the wall pictures painted by src/citytex.js, so laptops need not paint them at every start.
//   node tools/facades.mjs          paint, write the file, and read it back through the game's own unpacker to compare
//   node tools/facades.mjs --check  fail if the painter has changed since the file was made (the build runs this)
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const at = f => new URL('../' + f, import.meta.url), read = f => fs.readFileSync(at(f), 'utf8'), OUT = 'src/facades.bin';
const tex = read('src/citytex.js'), cut = tex.indexOf('export function facadeArrays'); if (cut < 0) throw Error('citytex.js: facadeArrays is gone, look at tools/facades.mjs');
const painter = tex.slice(0, cut), mark = createHash('sha1').update(painter).digest('hex');

if (process.argv.includes('--check')) {
  let was; try { const b = fs.readFileSync(at(OUT)); was = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))).mark; } catch { was = 'no file'; }
  if (was !== mark) { console.error(`\nSTALE WALL PICTURES: the painter in src/citytex.js has changed since ${OUT} was made.\nRun: node tools/facades.mjs   and commit the new file.\n`); process.exit(1); }
  process.exit(0);
}

const { chromium } = await import('playwright');
const plain = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const b = await chromium.launch({ args: ['--mute-audio'] }), page = await b.newPage();
const r = await page.evaluate(async ({ painter, packer, worker, mark }) => {
  const layers = new Function(packer + painter + ';return LAYERS;')(), S = 1024, n = layers.length, c = new OffscreenCanvas(S, S), g = c.getContext('2d');
  const pack = new Function(packer + ';return pack;')(), A = new Uint8Array(S * S * 4 * n), M = new Uint8Array(S * S * 4 * n), blobs = [];
  for (let k = 0; k < n; k++) {
    const [cd, hd, md] = layers[k](S).map(x => x.getImageData(0, 0, S, S).data);
    pack(k, cd, hd, md, S, A, M);
    for (const d of [cd, hd, md]) { const solid = new Uint8ClampedArray(d); for (let i = 3; i < solid.length; i += 4) solid[i] = 255; g.putImageData(new ImageData(solid, S, S), 0, 0); blobs.push(await c.convertToBlob({ type: 'image/webp', quality: 1 })); }
  }
  const head = new TextEncoder().encode(JSON.stringify({ mark, S, n, sizes: blobs.map(x => x.size) })), len = new Uint8Array(4); new DataView(len.buffer).setUint32(0, head.length, true);
  const file = new Blob([len, head, ...blobs]), url = URL.createObjectURL(file), w = new Worker(URL.createObjectURL(new Blob([packer, worker], { type: 'text/javascript' })));
  const back = await new Promise((ok, no) => { w.onmessage = e => ok(e.data); w.onerror = e => no(Error(e.message)); w.postMessage(url); });
  if (back.bad) throw Error(back.bad);
  let off = 0; for (let i = 0; i < A.length; i++) off += (A[i] !== back.A[i]) + (M[i] !== back.M[i]);
  const text = await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(file); });
  return { off, of: A.length + M.length, text };
}, { painter: plain(painter), packer: plain(read('src/facadepack.js')), worker: plain(read('src/facadework.js')), mark });
await b.close();
if (r.off) { console.error(`NOT THE SAME PICTURE: ${r.off} of ${r.of} bytes differ; nothing written`); process.exit(1); }
const bin = Buffer.from(r.text, 'base64'); fs.writeFileSync(at(OUT), bin);
console.log(`${OUT}: ${(bin.length / 1e6).toFixed(2)} MB, all ${r.of} bytes of both texture arrays identical to the painter's`);
