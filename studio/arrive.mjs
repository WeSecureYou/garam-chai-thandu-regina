// The first five seconds after arriving at the lake: frame times in ms. usage: TAG=new BR=chromium QL=low node <play-wk.mjs> <dist> studio/arrive.mjs d
export default async ({ E }) => {
  const L = { x: -164.45, z: 1168.2, ux: -.0653, uz: .9979 };
  console.log('ARRIVE', process.env.TAG, await E(L => new Promise(ok => {
    let w = 0, wm = 0; const u = G.water.update.bind(G.water); G.water.update = dt => { const t = performance.now(); u(dt); w = performance.now() - t; wm = Math.max(wm, w); };
    G.dial.god = true; G.missions.cur = null; G.set.season = 'summer'; G.seasons(true); G.sky.force('sunny'); G.sky.time = 13.5; G.player.x = L.x - L.ux * 5; G.player.z = L.z - L.uz * 5; G.player.yaw = G.cy = Math.atan2(L.ux, L.uz);
    const a = []; let t = performance.now(); const t0 = t, f = () => { const q = performance.now(); a.push(q - t); t = q; G.cy = Math.atan2(-.0653, .9979) + Math.sin((q - t0) / 1500) * .7; if (q - t0 < 5000) return requestAnimationFrame(f); a.sort((x, y) => y - x); ok(`avg ${((t - t0) / a.length).toFixed(1)} p99 ${a[a.length * .01 | 0].toFixed(0)} longest ${a.slice(0, 6).map(v => v.toFixed(0)).join(' ')} | >50: ${a.filter(v => v > 50).length} >25: ${a.filter(v => v > 25).length} | water update at most ${wm.toFixed(1)}`); }; requestAnimationFrame(f);
  }), L));
};
