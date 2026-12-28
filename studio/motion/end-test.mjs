// What you see of two cars that reach the end of a one-way road that leads nowhere (Pasqua Street, 2 km out): one line every 5 s,
// a picture after each has arrived, then you walk away and the distance at which they go is printed.
// sh studio/mac.sh env TAG=after OUT=<folder> node ~/.t3/garam-tools/speed/play.mjs <dist> studio/motion/end-test.mjs d
import path from 'node:path';
export default async ({ page, E, wait }) => {
  const tag = process.env.TAG || 'after', out = process.env.OUT || '.';
  await E(() => {
    G.dial.god = true; G.dial.fed = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; G.set.season = 'summer'; G.seasons(true); G.sky.force('clear'); G.sky.time = 14;
    let b = null; for (const e of G.M.edges) if (e.one && e.main && e.c === 3 && G.M.adj[e.b].length === 1 && e.len > 100) { const n = e.p.length, d = Math.hypot(e.p[n - 2], e.p[n - 1]); if (!b || d < b.d) b = { d, e }; }
    const e = window.EE = b.e, n = e.p.length, dx = e.p[n - 2] - e.p[n - 4], dz = e.p[n - 1] - e.p[n - 3], l = Math.hypot(dx, dz); window.X = [e.p[n - 2], e.p[n - 1], dx / l, dz / l];
    window.stand = back => { G.player.x = X[0] - X[2] * back + X[3] * 9; G.player.z = X[1] - X[3] * back - X[2] * 9; }; stand(18);
    G.traffic.park = () => {}; window.sp = G.traffic.spawnAI; 
  });
  await wait(7000);
  await E(() => {
    window.requestAnimationFrame = () => 0; const T = G.traffic; for (const c of [...T.cars]) c.remove(); T.cars.length = 0; window.MY = [];
    // the game's own way of putting a car on the road, held to this one
    const near = G.roads.near.bind(G.roads);
    window.send = back => { const e = EE, was = G.roads.near; G.roads.near = () => ({ e, s: e.len - back, x: 0, z: 0, d: 0 }); for (const k of ['noWay', 'noWayS']) if (G.M[k]) window['_' + k] = G.M[k], G.M[k] = new Set(); let c = null; for (let i = 0; i < 40 && !c; i++) c = sp.call(T, 0, 1, null, 1); G.roads.near = was; for (const k of ['noWay', 'noWayS']) if (window['_' + k]) G.M[k] = window['_' + k]; if (c) { c.nm = 'car ' + (MY.length + 1); MY.push(c); } return !!c; }; T.spawnAI = () => null;
    window.run = n => { for (let i = 0; i < n; i++) G.frame(1 / 30); };
    window.tell = () => MY.map(c => { if (!T.cars.includes(c)) return `${c.nm} gone`; const f = (X[0] - c.x) * X[2] + (X[1] - c.z) * X[3], o = (X[0] - c.x) * X[3] - (X[1] - c.z) * X[2]; return `${c.nm} ${c.id} ${c.mode}${c.brake ? ' braking' : ''}${c.ind ? ' lights ' + c.ind : ''} ${Math.hypot(c.vx, c.vz).toFixed(1)} m/s, nose ${(f - c.spec.length / 2).toFixed(1)} m before the end, ${Math.abs(o).toFixed(1)} m off the middle (road ${EE.w} m wide)`; }).join(' | ');
  });
  const view = () => E(() => { G.camera = () => { G.cam.position.set(X[0] - X[2] * 34 + X[3] * 3, 5.5, X[1] - X[3] * 34 - X[2] * 3); G.cam.lookAt(X[0] - X[2] * 6, .5, X[1] - X[3] * 6); G.cam.fov = 45; G.cam.updateProjectionMatrix(); }; });
  await view(); console.log('sent', await E(() => send(85))); for (let i = 1; i <= 6; i++) { await E(() => run(150)); console.log(`${i * 5} s:`, await E(() => tell())); }
  await page.screenshot({ path: path.join(out, `end-${tag}-1.jpg`), type: 'jpeg', quality: 84 }); console.log('second sent', await E(() => send(85)));
  for (let i = 7; i <= 14; i++) { await E(() => run(150)); if (i % 2 === 0) console.log(`${i * 5} s:`, await E(() => tell())); }
  await page.screenshot({ path: path.join(out, `end-${tag}-2.jpg`), type: 'jpeg', quality: 84 });
  console.log('walking away:', await E(() => { const seen = {}; for (let d = 20; d < 260; d += 4) { stand(d); G.traffic.lx = G.player.x; G.traffic.lz = G.player.z; run(6); for (const c of MY) if (!seen[c.nm] && !G.traffic.cars.includes(c)) seen[c.nm] = `${c.nm} goes when you are ${d} m away`; } return Object.values(seen).join(', ') || 'both still there at 260 m'; }));
};
