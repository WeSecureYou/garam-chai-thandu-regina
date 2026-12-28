// The first five seconds after arriving at the lake: frame times in ms. usage: TAG=new BR=chromium QL=low OFF=lake|birds|spread node <play-wk.mjs> <dist> studio/arrive.mjs d
export default async ({ E }) => {
  const L = { x: -164.45, z: 1168.2, ux: -.0653, uz: .9979 };
  console.log('ARRIVE', process.env.TAG, await E(([L, off]) => new Promise(ok => {
    if (off === 'lake') for (const m of [G.water.lake.near, G.water.lake.bed, G.water.lake.far[0], G.water.shore]) if (m) m.material.visible = false;
    if (off === 'birds') for (const k of Object.values(G.props.clutter.birds.mesh || {})) k.up.material.visible = k.down.material.visible = false;
    if (off === 'spread') { const F = G.water.lake.field, go = F.follow.bind(F); F.follow = (x, z) => go(x, z, true); } // the near water at once, in the arrival frame
    let w = 0, wm = 0; const u = G.water.update.bind(G.water); G.water.update = dt => { const t = performance.now(); u(dt); w = performance.now() - t; wm = Math.max(wm, w); };
    G.dial.god = true; G.missions.cur = null; G.set.season = 'summer'; G.seasons(true); G.sky.force('sunny'); G.sky.time = 13.5; G.player.x = L.x - L.ux * 5; G.player.z = L.z - L.uz * 5; G.player.yaw = G.cy = Math.atan2(L.ux, L.uz);
    const a = [], slow = []; let t = performance.now(); const t0 = t, f = () => { const q = performance.now(); a.push(q - t); if (q - t > 25) slow.push((q - t0).toFixed(0)); t = q; G.cy = Math.atan2(-.0653, .9979) + Math.sin((q - t0) / 1500) * .7; if (q - t0 < 5000) return requestAnimationFrame(f); a.sort((x, y) => y - x); ok(`avg ${((t - t0) / a.length).toFixed(1)} p99 ${a[a.length * .01 | 0].toFixed(0)} longest ${a.slice(0, 6).map(v => v.toFixed(0)).join(' ')} | >50: ${a.filter(v => v > 50).length} >25: ${a.filter(v => v > 25).length} | water update at most ${wm.toFixed(1)} | slow at ${slow.join(' ')}`); }; requestAnimationFrame(f);
  }), [L, process.env.OFF || '']));
};
