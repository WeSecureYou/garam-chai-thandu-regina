// Builds the city's squares in a background thread, so that driving into a new part of town never holds up the picture.
import './workenv.js';
import { shape } from './world.js';
import { sortBlocks, cellFor, clusterBounds } from './blocklod.js';

let nr = null, detail = 0, clusters = false;
const pack = q => ({ attr: [['position', q.p], ['normal', q.n], ['color', q.c], ['aT', q.t]].map(([n, a]) => [n, new Float32Array(a)]) });
onmessage = ({ data: d }) => {
  if (d.nr) { nr = d.nr; detail = d.detail; clusters = d.clusters; return; }
  try {
    const it = shape(d.k, d, nr, d.zones, detail, d.near); let r; do r = it.next(); while (!r.done);
    const { g, bk, meta } = r.value, out = { k: d.k, meta }, send = [];
    if (bk.i.length) {
      const o = out.bk = pack(bk), P = o.attr[0][1], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; o.ix = new Uint32Array(bk.i);
      for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
      o.ball = [0, 1, 2].map(k => (lo[k] + hi[k]) / 2).concat(Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2); send.push(o.ix.buffer);
    }
    if (g.i.length) { const o = out.g = pack(g); o.bins = sortBlocks(o.attr[0][1], g.i, cellFor(g.i.length), o.attr[3][1]); for (const b of o.bins) { send.push(b.ix.buffer); if (b.walls) send.push(b.walls.buffer); } }
    for (const o of [out.bk, out.g]) if (o) for (const [, a] of o.attr) send.push(a.buffer);
    if (clusters && out.g) for (const b of out.g.bins) {
      b.bounds = clusterBounds(out.g.attr[0][1], b.ix);
      if (b.bounds) send.push(b.bounds.buffer);
    }
    postMessage(out, send);
  } catch (e) { postMessage({ k: d.k, bad: String(e?.stack || e) }); }
};
postMessage({ ready: 1 });
