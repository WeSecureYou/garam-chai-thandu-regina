// Coming to the lake the way a player does: 150 m of land at 14 m/s up to the shore, then a look round. Frame times in ms.
// usage: TAG=new BR=webkit QL=low node <play-wk.mjs> <dist> studio/arrive-ride.mjs d
export default async ({ E, wait }) => {
  const L = { x: -164.45, z: 1168.2, ux: -.0653, uz: .9979 };
  await E(L => { window.go = d => { const P = G.player; P.x = L.x + L.ux * d; P.z = L.z + L.uz * d; P.y = 0; P.vx = P.vz = 0; P.yaw = G.cy = Math.atan2(L.ux, L.uz) + Math.sin(d / 25) * .3; }; G.dial.god = true; G.missions.cur = null; G.set.season = 'summer'; G.seasons(true); G.sky.force('sunny'); G.sky.time = 13.5; go(-150); }, L);
  await wait(6000); // the jump itself does not count
  console.log('RIDE', process.env.TAG, await E(() => new Promise(ok => {
    const a = [], slow = []; let t = performance.now(); const t0 = t, end = 14000, f = () => { const q = performance.now(), s = (q - t0) / 1000; a.push(q - t); if (q - t > 25) slow.push(s.toFixed(1)); t = q; go(Math.min(-2, -150 + 14 * s)); if (s > 10.6) G.cy += Math.sin((s - 10.6) * 1.8) * .7; if (q - t0 < end) return requestAnimationFrame(f); a.sort((x, y) => y - x);
      ok(`avg ${(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1)} p99 ${a[Math.floor(a.length * .01)].toFixed(0)} longest ${a.slice(0, 6).map(v => v.toFixed(0)).join(' ')} | >50: ${a.filter(v => v > 50).length} >25: ${a.filter(v => v > 25).length} | slow at ${slow.join(' ')}`); }; requestAnimationFrame(f);
  })));
};
