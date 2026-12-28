// The lake in summer: a car sinks and its driver comes up out of air and gets to the bank, nobody drowns; get out and swim ashore; walk in, dive; winter is ice.
// usage: sh studio/mac.sh node <play.mjs> <dist> studio/water-test.mjs   (pictures go to studio/water/)
export default async ({ page, E, wait, shot }) => {
  let bad = 0; const say = (ok, name, v) => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', name, JSON.stringify(v)); };
  await E(() => {
    // a shader that does not compile draws nothing and breaks no other check: collect what three.js says
    window.ERRS = []; const say0 = console.error; console.error = (...a) => { ERRS.push(a.map(String).join(' ').slice(0, 600)); say0(...a); }; G.r.debug.checkShaderErrors = true;
    for (const m of [G.water.lake.near, G.water.lake.far[0], G.water.lake.bed, G.water.fx.drops, G.water.fx.sheets, ...G.water.deep.children, G.water.shore, G.water.ice.star, G.water.ice.pool[0].w, G.water.ice.pool[0].rim, G.water.ice.pool[0].s]) { const k = m.material.customProgramCacheKey(); m.material.customProgramCacheKey = () => k + 'test'; m.material.needsUpdate = true; }
    G.dial.god = true; G.missions.cur = null; G.sky.time = 13.5; G.set.season = 'summer'; G.seasons(true);
    // a real shore: grass or road 14 m outside, deep water 25 m inside, no wall in the run-up
    let best = null;
    for (const a of G.ices) { const p = a.p, n = p.length; if (n < 16) continue;
      for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], l = Math.hypot(dx, dz); if (l < 4) continue;
        for (const s of [1, -1]) { const ux = -dz / l * s, uz = dx / l * s, x = (p[i] + p[j]) / 2, z = (p[i + 1] + p[j + 1]) / 2;
          if (G.water.depth(x + ux * 25, z + uz * 25) < 4.9 || G.water.depth(x + ux * 50, z + uz * 50) < 4.9) continue;
          let dry = 1; for (let d = 2; d < 30; d += 4) if (G.surface(x - ux * d, z - uz * d).k === 'water') dry = 0; if (!dry) continue;
          const f = Math.hypot(x, z); if (!best || f < best.f) best = { f, x, z, ux, uz, yaw: Math.atan2(ux, uz) }; } } }
    window.L = best;
    window.put = (d, v) => { if (G.player.car) G.exit(true); const c = G.deliverCar('rs6'), P = G.player; c.keep = true; c.x = L.x + L.ux * d; c.z = L.z + L.uz * d; c.yaw = L.yaw; c.vx = L.ux * v; c.vz = L.uz * v; P.x = c.x; P.z = c.z; P.yaw = L.yaw; P.y = 0; G.getIn(c); window.C = c; };
    window.st = () => { const P = G.player; return { d: +G.water.depth(P.x, P.z).toFixed(1), car: G.water.cars.get(C)?.st, cy: +C.y.toFixed(2), pit: +C.pitch.toFixed(2), in: !!P.car, y: +P.y.toFixed(2), swim: G.water.swimming, air: +G.water.breath.toFixed(1), cam: +G.cam.position.y.toFixed(2), under: G.water.under, dying: !!G.dying, big: document.body.innerText.includes('Drowned') || document.body.innerText.includes('DROWNED') }; };
  });
  say(await E(() => !!L), 'shore found', await E(() => L));
  await E(() => { G.player.x = L.x - L.ux * 6; G.player.z = L.z - L.uz * 6; }); await wait(1500);
  say(await E(() => !!G.water.lake.seen), 'lake is drawn', await E(() => ({ seen: !!G.water.lake.seen, ql: G.set.ql })));
  const until = async (f, ms) => { for (let t = 0; t < ms; t += 150) { if (await E(f)) return true; await wait(150); } return false; };
  await E(() => { G.player.x = L.x - L.ux * 25; G.player.z = L.z - L.uz * 25; }); await wait(5000);
  await E(() => put(-14, 19)); await wait(350); await shot('water/01-before');
  say(await until(() => G.water.cars.has(C), 8000), 'car reaches deep water', await E(() => st())); await wait(260); await shot('water/02-splash');
  await wait(1400); say(await E(() => G.water.cars.get(C)?.st === 'float' && C.y > -.9), 'floats', await E(() => st())); await shot('water/03-float');
  say(await until(() => C.pitch > .09 && C.y < -.5, 12000), 'goes down nose first', await E(() => st())); await shot('water/04-sinking');
  say(await until(() => G.water.under, 20000), 'camera under water', await E(() => st())); await shot('water/05-under');
  await E(() => { G.water.breath = Math.min(G.water.breath, 3); }); say(await until(() => !G.player.car && G.water.weak, 25000), 'out of air: leaves the car', await E(() => st())); await wait(2500); await shot('water/06-comes-up');
  say(await until(() => { window.D = window.D || st().big || G.dying; return !G.player.car && !G.water.inWater && G.water.depth(G.player.x, G.player.z) === 0; }, 70000), 'gets to the bank by itself', await E(() => st())); say(await E(() => !D && !G.inside), 'no Drowned, no hospital', 0);
  await wait(1500); const a = await E(() => [G.player.x, G.player.z]); await page.keyboard.down('w'); await wait(1500); await page.keyboard.up('w');
  say(await E(a => Math.hypot(G.player.x - a[0], G.player.z - a[1]) > 1 && document.getElementById('underwater').style.opacity === '0', a), 'can walk after', await E(() => st()));
  // out while it floats, swim back
  await E(() => { if (G.inside) G.leaveNow(true); G.player.x = L.x - L.ux * 25; G.player.z = L.z - L.uz * 25; }); await wait(4000); await E(() => put(-8, 17));
  await until(() => G.water.cars.has(C), 8000); await wait(600); await page.keyboard.press('f');
  say(await until(() => !G.player.car && G.water.swimming, 5000), 'out and swimming', await E(() => st())); await wait(500); await shot('water/07-swim');
  await E(() => { window.SW = setInterval(() => { G.player.vx = -L.ux * 3; G.player.vz = -L.uz * 3; }, 16); });
  say(await until(() => G.water.depth(G.player.x, G.player.z) === 0, 16000), 'back on shore', await E(() => st())); await E(() => { clearInterval(SW); });
  await wait(500); say(await E(() => G.player.y === 0 && !G.water.inWater && !G.dying), 'stands on land', await E(() => st()));
  // on foot, then too long in the water
  await E(() => { G.player.x = L.x + L.ux * 2.5; G.player.z = L.z + L.uz * 2.5; }); await wait(600); say(await E(() => G.water.inWater && !G.water.swimming), 'wades', await E(() => st())); await shot('water/08-wade');
  await E(() => { G.player.x = L.x + L.ux * 24; G.player.z = L.z + L.uz * 24; }); await wait(1200);
  say(await E(() => G.water.swimming && !G.water.under && G.water.breath > 19), 'swims with the head out', await E(() => st())); await shot('water/09-tread');
  await page.keyboard.down('q');
  say(await until(() => G.water.under, 8000), 'dives', await E(() => st())); await wait(900); await shot('water/10-dive');
  await page.keyboard.up('q'); await page.keyboard.down('Space');
  say(await until(() => !G.water.under, 8000), 'comes up again', await E(() => st())); await page.keyboard.up('Space');
  await E(() => { G.water.breath = 2; }); await page.keyboard.down('q');
  say(await until(() => G.water.weak, 8000), 'out of breath', await E(() => st())); await page.keyboard.up('q'); await wait(1500); await shot('water/11-coughs');
  say(await until(() => !G.water.inWater, 60000) && await E(() => !G.dying && !G.inside), 'on the bank again', await E(() => st()));
  await E(() => { if (G.inside) G.leaveNow(true); G.seasons = () => {}; G.iceC = null; G.sky.setSeason('winter', true); }); await wait(600);
  say(await E(() => G.water.depth(L.x + L.ux * 25, L.z + L.uz * 25) === 0 && G.surface(L.x + L.ux * 25, L.z + L.uz * 25).k === 'ice'), 'winter is ice', await E(() => G.surface(L.x + L.ux * 25, L.z + L.uz * 25)));
  say(await E(() => !ERRS.some(e => /THREE\.WebGL/.test(e))), 'every shader compiles', await E(() => ERRS.find(e => /THREE\.WebGL/.test(e)) || 0));
  console.log(bad ? bad + ' BAD' : 'WATER OK');
};
