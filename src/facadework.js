// Unpacks the ready made wall pictures (facades.bin, made by tools/facades.mjs) in a background thread while the game opens.
// The file: 4 bytes of header length, the header, then three lossless WebP pictures a layer: colour, height, material.
// None has see-through parts, so no channel is changed by the way the browser stores transparency.
import { pack } from './facadepack.js';

onmessage = async ({ data: url }) => {
  try {
    const res = await fetch(url); if (!res.ok) throw Error('facades.bin ' + res.status);
    const buf = await res.arrayBuffer(), len = new DataView(buf).getUint32(0, true), { S, n, sizes } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
    let at = 4 + len; const parts = sizes.map(z => { const b = new Blob([new Uint8Array(buf, at, z)], { type: 'image/webp' }); at += z; return b; });
    const A = new Uint8Array(S * S * 4 * n), M = new Uint8Array(S * S * 4 * n), g = new OffscreenCanvas(S, S).getContext('2d', { willReadFrequently: true });
    const open = p => createImageBitmap(p, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    for (let first = 0; first < n; first += 4) {
      const pics = await Promise.all(parts.slice(first * 3, (first + 4) * 3).map(open));
      for (let j = 0; j < pics.length; j += 3) { const [cd, hd, md] = pics.slice(j, j + 3).map(p => { g.drawImage(p, 0, 0); p.close(); return g.getImageData(0, 0, S, S).data; }); pack(first + j / 3, cd, hd, md, S, A, M); }
    }
    postMessage({ S, n, A, M }, [A.buffer, M.buffer]);
  } catch (e) { postMessage({ bad: String(e?.message || e) }); }
};
