// Other people for play.mjs: eight different walkers go past a side camera (summer, then winter), then the player is
// knocked down and gets up. usage:
//   sh studio/mac.sh env OUT=<dir> node ~/.t3/garam-tools/speed/play.mjs <abs dist> <abs path of this file> d
import path from 'node:path';
export default async ({ page, E, wait }) => {
  const OUT = process.env.OUT;
  await E(() => {
    G.dial.god = G.dial.fed = true; G.dial.stop = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; G.scenes.t = 1e9;
    G.set.season = 'summer'; G.seasons(1); G.sky.force('sunny'); G.sky.time = 13;
    let best; for (const e of G.M.edges) { if (e.c !== 3 || e.len < 90 || e.p.length !== 4) continue; const d = Math.hypot(e.p[0], e.p[1]); if (!best || d < best.d) best = { e, d }; }
    const p = best.e.p, dx = p[2] - p[0], dz = p[3] - p[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, nx = -uz, nz = ux;
    window.W = { ux, uz, nx, nz, x: p[0] + ux * 35, z: p[1] + uz * 35, yaw: Math.atan2(ux, uz) };
    G.peds.update = () => {}; for (let i = G.peds.list.length - 1; i >= 0; i--) G.peds.remove(i);
    G.traffic.update = () => {}; for (const c of G.traffic.cars) { c.x = c.z = 1e5; c.v.group.position.set(1e5, 0, 1e5); }
    document.head.insertAdjacentHTML('beforeend', '<style>body>*:not(canvas){opacity:0!important}</style>');
    const cam = G.camera.bind(G);
    window.VIEW = null;
    G.camera = dt => { cam(dt); const v = window.VIEW; if (!v) return; G.cam.position.set(...v.from); G.cam.lookAt(...v.to); if (G.cam.fov !== v.fov) { G.cam.fov = v.fov; G.cam.updateProjectionMatrix(); } };
    const P = G.player; P.x = W.x - W.ux * 14; P.z = W.z - W.uz * 14; P.yaw = G.cy = W.yaw;
  });
  await wait(2000);
  const kinds = [
    { walk: 'slow', sp: .85, stoop: .12, chin: .05, arms: 'behind', age: 70 }, { walk: 'quick', sp: 1.65, stoop: -.02, chin: -.04, arms: 'swing', age: 22 },
    { walk: 'easy', sp: 1.05, stoop: .03, chin: .2, arms: 'phone', age: 24 }, { walk: 'straight', sp: 1.35, arms: 'bag', age: 40 },
    { walk: 'easy', sp: 1.2, stoop: .09, chin: .14, arms: 'pockets', age: 27 }, { walk: 'heavy', sp: .9, stoop: .2, chin: .1, arms: 'swing', age: 62 },
    { walk: 'proud', sp: 1.3, stoop: -.06, chin: -.07, wide: .09, arms: 'call', age: 29 }, { walk: 'brisk', sp: 1.5, stoop: .06, chin: .05, arms: 'hug', age: 36 },
  ];
  await E(async kinds => {
    window.WALKERS = [];
    let seed = 101;
    for (const [i, k] of kinds.entries()) {
      const c = G.takeChar(null, seed += 37, l => Math.abs((l.age || 32) - k.age) < 9 && l.gender === (i % 2 ? 'f' : 'm') && !l.top?.police); G.scene.add(c.group); await c._avatarReady;
      const av = c._avatar; av.style = { stoop: 0, chin: 0, wide: 0, glance: 0, ...k }; av.gait = k.walk; if (av.prop) { av.prop.removeFromParent(); av.prop = null; }
      c.group.userData.lod = 0; WALKERS.push({ c, sp: k.sp, i });
    }
    window.place = () => { for (const w of WALKERS) { const back = (w.i % 4) * 1.25 - 2.6, lane = w.i < 4 ? -1 : .8; w.x = W.x + W.ux * back + W.nx * lane; w.z = W.z + W.uz * back + W.nz * lane; w.c.group.position.set(w.x, 0, w.z); w.c.group.rotation.set(0, W.yaw, 0); } };
    place(); let t0 = performance.now();
    const f = t => { const dt = Math.min(.05, (t - t0) / 1000); t0 = t; for (const w of WALKERS) { w.x += W.ux * w.sp * dt; w.z += W.uz * w.sp * dt; w.c.group.position.set(w.x, 0, w.z); w.c.update(dt, { speed: w.sp, state: 'walk' }); } requestAnimationFrame(f); }; requestAnimationFrame(f);
  }, kinds);
  const film = async (name, n, every, clip = { x: 0, y: 130, width: 1360, height: 560 }) => { for (let i = 0; i < n; i++) { if (OUT) await page.screenshot({ path: path.join(OUT, `${name}-${String(i).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 82, clip }); await wait(every); } };
  const lane = async (name, side, season, weather) => {
    await E(([season, weather]) => { G.set.season = season; G.seasons(1); G.sky.force(weather); G.sky.time = 13; }, [season, weather]); await wait(1500);
    await E(side => { place(); const along = 1.0; window.VIEW = { fov: 30, from: [W.x + W.ux * along + W.nx * side * 9, 1.5, W.z + W.uz * along + W.nz * side * 9], to: [W.x + W.ux * along, .95, W.z + W.uz * along] }; }, side);
    await wait(900); await film(name, 4, 260);
  };
  await lane('summer-l', -1, 'summer', 'sunny');
  await lane('winter-l', -1, 'winter', 'snow');
  // a car's blow, at town speed, from the front and from behind
  await E(() => { for (const w of WALKERS) w.c.group.visible = false; G.set.season = 'summer'; G.seasons(1); G.sky.force('sunny'); G.sky.time = 13; });
  for (const [name, vx] of [['fall-face', 1], ['fall-back', -1]]) {
    await E(vx => { const P = G.player; P.x = W.x; P.z = W.z; P.y = 0; P.vx = P.vz = 0; P.rag = null; P.st = 'idle'; P.yaw = W.yaw; G.cy = W.yaw; window.VIEW = { fov: 36, from: [W.x + W.nx * 4.6 + W.ux * vx, 1.25, W.z + W.nz * 4.6 + W.uz * vx], to: [W.x + W.ux * vx, .6, W.z + W.uz * vx] }; setTimeout(() => G.peds.hurt(P, W.ux * vx * 5, W.uz * vx * 5), 600); }, vx);
    await wait(650); await film(name, 30, 120, { x: 330, y: 130, width: 700, height: 520 });
    await wait(2500);
  }
  console.log('others filmed');
};
