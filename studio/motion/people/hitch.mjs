// The speed drive with a hitch recorder on top: every frame over 40 ms is printed with what was on the CPU then,
// and every shader built after the start is printed with the thing that needed it. Build unminified for real names
// (vite build --minify false --outDir <dir>). usage, with the drive's own settings (SEC, WX, CAM):
//   sh studio/mac.sh env DPR=2 QL=high SEC=7 WX=sunny node ~/.t3/garam-tools/speed/play.mjs <dir> <abs path of this file> l
import os from 'node:os';
import path from 'node:path';
export default async (ctx) => {
  const { page, E } = ctx, over = +(process.env.OVER || 40);
  const { default: drive } = await import(path.join(os.homedir(), '.t3/garam-tools/speed/real.mjs'));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
  await E(over => {
    window.__mark = performance.now(); (function hitchMark() { const end = performance.now() + 30; while (performance.now() < end); })();
    window.HITCH = []; window.BUILT = [];
    const R = G.r, info = R.info, draw = R.renderBufferDirect.bind(R);
    R.renderBufferDirect = (cam, scene, geo, mat, obj, group) => {
      const n = info.programs.length; draw(cam, scene, geo, mat, obj, group);
      if (info.programs.length > n) { let o = obj, names = []; while (o && names.length < 5) { if (o.name) names.push(o.name); o = o.parent; } BUILT.push([performance.now(), obj.type, names.join(' < '), mat.type, mat.name, info.programs.at(-1).cacheKey.slice(0, 70)]); }
    };
    let t = performance.now(), p = info.programs.length, g = info.memory.geometries, x = info.memory.textures;
    const f = () => {
      const q = performance.now();
      if (q - t > over) HITCH.push({ t0: t, t1: q, prog: info.programs.length - p, geo: info.memory.geometries - g, tex: info.memory.textures - x, people: G.peds.list.filter(o => o.c._avatar).length, scale: G.scale });
      t = q; p = info.programs.length; g = info.memory.geometries; x = info.memory.textures; requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }, over);
  // only the measured stretches count: the drive empties its long task list as each one starts
  await E(() => { window.SPANS = []; const raf = window.requestAnimationFrame.bind(window); let was = null; const watch = () => { if (window.LT && window.LT.length === 0 && was !== 0) SPANS.push(performance.now()); was = window.LT ? window.LT.length : null; raf(watch); }; raf(watch); });
  await drive(ctx);
  const { profile } = await cdp.send('Profiler.stop');
  const data = await E(() => ({ HITCH, BUILT, mark: window.__mark, spans: SPANS }));
  const node = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const at = []; let us = profile.startTime;
  profile.samples.forEach((id, i) => { us += profile.timeDeltas[i] || 0; at.push(us); });
  const m = profile.samples.findIndex(id => node.get(id).callFrame.functionName === 'hitchMark'), zero = at[m] / 1000 - data.mark;
  const name = n => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`;
  const start = data.spans[0] ?? 0, seen = data.HITCH.filter(h => h.t1 > start);
  console.log(`HITCH frames over ${over} ms while driving: ${seen.length}; shaders built while driving: ${data.BUILT.filter(b => b[0] > start).length}`);
  for (const b of data.BUILT.filter(b => b[0] > start)) console.log(`  BUILT t ${((b[0] - start) / 1000).toFixed(2)} s: ${b.slice(1).join(' | ')}`);
  for (const h of seen) {
    const self = {}, chain = {}; let all = 0;
    for (let i = 0; i < at.length; i++) {
      const t = at[i] / 1000 - zero; if (t < h.t0 || t > h.t1) continue;
      const n = node.get(profile.samples[i]), d = (profile.timeDeltas[i] || 0) / 1000; all += d; self[name(n)] = (self[name(n)] || 0) + d;
      let c = n, s = []; while (c && s.length < 5) { s.push(c.callFrame.functionName || '(anon)'); c = node.get(parent.get(c.id)); } chain[s.join(' < ')] = (chain[s.join(' < ')] || 0) + d;
    }
    const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${v.toFixed(0)}ms`).join(' · ');
    console.log(`  HITCH t ${((h.t0 - start) / 1000).toFixed(2)} s: ${(h.t1 - h.t0).toFixed(0)} ms | shaders +${h.prog} geo +${h.geo} tex +${h.tex} people ${h.people} scale ${h.scale?.toFixed(2)}\n     self: ${top(self)}\n     path: ${top(chain)}`);
  }
};
