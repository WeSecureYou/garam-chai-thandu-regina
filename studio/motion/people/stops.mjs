// The stops a player feels outside the drive: the first seconds of Play, walking up to a car and getting in, and
// winter clothes being sewn for a street that has just turned cold. Longest frames of each. usage:
//   sh studio/mac.sh env DPR=2 QL=med node ~/.t3/garam-tools/speed/play.mjs <dir> <abs path of this file> d
//   (play-wk.mjs with BR=webkit for Safari's engine; PROF=1 names what ran in the long frames, Chromium only,
//   on a build made with vite build --minify false)
export default async ({ page, E, wait }) => {
  let cdp = null;
  if (process.env.PROF) { cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); }
  await E(() => {
    G.dial.god = true; G.dial.fed = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null;
    window.__mark = performance.now(); (function stopMark() { const end = performance.now() + 30; while (performance.now() < end); })();
    let t = performance.now(), p = G.r.info.programs.length; window.F = [];
    const f = () => { const q = performance.now(), n = G.r.info.programs.length; F.push([q, q - t, n - p]); t = q; p = n; requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  const windows = [];
  const worst = async (label, ms, from) => {
    await wait(ms);
    const r = await E(from => { const a = F.filter(v => v[0] - v[1] >= from), b = [...a].sort((x, y) => y[1] - x[1]); return { n: a.length, top: b.slice(0, 4), over: b.filter(v => v[1] > 34).length }; }, from);
    console.log(`${label}: longest ${r.top.map(v => Math.round(v[1]) + (v[2] ? `(+${v[2]} shaders)` : '')).join(' ')} ms, over 34 ms ${r.over} of ${r.n}`);
    windows.push({ label, from, frames: r.top.filter(v => v[1] > 40).slice(0, 3) });
  };
  const now = () => E(() => performance.now());
  await worst('first 8 s of play', 8000, await now());
  // a car 5 m away, the player on foot: it is measured on the way
  await E(() => { const c = window.C = G.deliverCar('m5'); c.keep = true; const P = G.player; c.x = P.x + 4; c.z = P.z + 2; c.vx = c.vz = 0; c.sync?.(0); });
  await wait(6000);
  let t0 = await now();
  const sync = await E(() => { const a = performance.now(); G.getIn(C); return performance.now() - a; });
  console.log(`getting in: the call took ${sync.toFixed(0)} ms (car level ${await E(() => C.v.real?.level)}, real ${await E(() => !!C.v.real?.on)})`);
  await worst('getting in', 2500, t0);
  await E(() => G.exit(true)); await wait(2500);
  t0 = await now();
  await E(() => { G.set.season = 'winter'; G.seasons(1); G.sky.force('snow'); });
  await worst('winter turns on', 9000, t0);
  if (!cdp) return;
  const { profile } = await cdp.send('Profiler.stop'), mark = await E(() => window.__mark);
  const node = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const at = []; let us = profile.startTime;
  profile.samples.forEach((id, i) => { us += profile.timeDeltas[i] || 0; at.push(us); });
  const zero = at[profile.samples.findIndex(id => node.get(id).callFrame.functionName === 'stopMark')] / 1000 - mark;
  const name = n => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`;
  for (const w of windows) for (const [end, len] of w.frames) {
    const self = {}, chain = {};
    for (let i = 0; i < at.length; i++) {
      const t = at[i] / 1000 - zero; if (t < end - len || t > end) continue;
      const n = node.get(profile.samples[i]), d = (profile.timeDeltas[i] || 0) / 1000; self[name(n)] = (self[name(n)] || 0) + d;
      let c = n, s = []; while (c && s.length < 6) { s.push(c.callFrame.functionName || '(anon)'); c = node.get(parent.get(c.id)); } chain[s.join(' < ')] = (chain[s.join(' < ')] || 0) + d;
    }
    const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(0)}ms`).join(' · ');
    console.log(`  ${w.label} +${((end - len - w.from) / 1000).toFixed(2)} s, ${len.toFixed(0)} ms\n     self: ${top(self)}\n     path: ${top(chain)}`);
  }
};
