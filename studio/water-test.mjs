// Open-water sinking, swimming, underwater tint, Drowned flow, and winter ice check.
// usage: sh studio/mac.sh node <play.mjs> <dist> studio/water-test.mjs
export default async ({ page, E, wait, shot }) => {
  await E(() => {
    G.dial.god = true;
    G.missions.cur = null;
    G.sky.time = 13.5;
    G.set.season = 'summer';
    G.seasons(true);
    // Find a large lake polygon (Wascana Lake) and a point deep inside it + a shore point
    let best = null, bestLen = 0;
    for (const a of G.ices || []) {
      if (a.p.length > bestLen) { bestLen = a.p.length; best = a; }
    }
    const p = best.p;
    let cx = 0, cz = 0, n = p.length / 2;
    for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; }
    cx /= n; cz /= n;
    // Use a point near shore edge and head inward
    const sx = p[0], sz = p[1];
    const dx = cx - sx, dz = cz - sz, dl = Math.hypot(dx, dz) || 1;
    const ux = dx / dl, uz = dz / dl;
    window.WLAKE = {
      shoreX: sx - ux * 10,
      shoreZ: sz - uz * 10,
      inX: sx + ux * 22,
      inZ: sz + uz * 22,
      ux, uz,
      yaw: Math.atan2(ux, uz),
    };
    window.placeRS6 = (x, z, yaw, speed = 0) => {
      if (G.player.car) G.exit(true);
      const c = G.deliverCar('rs6');
      c.keep = true; c.dead = 0; c.y = 0; c.pitch = 0; c.lean = 0;
      c.x = x; c.z = z; c.yaw = yaw;
      c.vx = Math.sin(yaw) * speed;
      c.vz = Math.cos(yaw) * speed;
      G.player.x = x; G.player.z = z; G.player.yaw = yaw; G.player.y = 0;
      G.getIn(c);
      G.water.reset();
      return window.WCAR = c;
    };
  });

  await wait(2500);
  // 1. Before: RS6 on shore facing lake
  await E(() => {
    const w = WLAKE;
    placeRS6(w.shoreX, w.shoreZ, w.yaw, 0);
  });
  await wait(600);
  const sBefore = await E(() => ({ sf: G.surface(WLAKE.inX, WLAKE.inZ).k, d: +G.water.depth(WLAKE.inX, WLAKE.inZ).toFixed(2) }));
  console.log('summer water check:', JSON.stringify(sBefore));
  await shot('water/01-before');

  // 2. Splash: drive RS6 straight into deep water
  await E(() => {
    const w = WLAKE;
    placeRS6(w.inX, w.inZ, w.yaw, 14);
  });
  await wait(250);
  await shot('water/02-splash');

  // 3. Floating nose-heavy
  await wait(900);
  const sFloat = await E(() => ({ y: +WCAR.y.toFixed(2), pitch: +WCAR.pitch.toFixed(2), dead: WCAR.dead, st: G.water.cars.get(WCAR)?.st }));
  console.log('floating:', JSON.stringify(sFloat));
  await shot('water/03-floating');

  // 4. Half sunk
  await wait(3200);
  const sHalf = await E(() => ({ y: +WCAR.y.toFixed(2), pitch: +WCAR.pitch.toFixed(2), st: G.water.cars.get(WCAR)?.st }));
  console.log('half sunk:', JSON.stringify(sHalf));
  await shot('water/04-half-sunk');

  // 5. Under water camera
  await wait(2200);
  const sUnder = await E(() => ({ camY: +G.cam.position.y.toFixed(2), under: G.water.under, op: document.getElementById('underwater')?.style.opacity }));
  console.log('under water:', JSON.stringify(sUnder));
  await shot('water/05-under-water');

  // 6. Drowned flow
  await wait(2800);
  const sDrown = await E(() => ({ dying: G.dying, text: document.getElementById('big')?.textContent?.trim() || '' }));
  console.log('drowned:', JSON.stringify(sDrown));
  await shot('water/06-drowned');

  // Wait for respawn on land
  await wait(3200);
  const sAwake = await E(() => ({ dying: G.dying, inWater: G.water.inWater, y: +G.player.y.toFixed(2), hp: G.player.hp }));
  console.log('woke up:', JSON.stringify(sAwake));

  // 7. Get out while floating and swim back to shore
  await E(() => {
    const w = WLAKE;
    placeRS6(w.inX, w.inZ, w.yaw, 8);
  });
  await wait(600);
  await E(() => G.exit(true));
  await wait(500);
  const sSwim = await E(() => ({ inCar: !!G.player.car, inWater: G.water.inWater, swimming: G.water.swimming, y: +G.player.y.toFixed(2), breath: +G.water.breath.toFixed(1) }));
  console.log('swim after exit:', JSON.stringify(sSwim));

  // 8. Winter check: frozen ice, depth 0
  await E(() => {
    G.set.season = 'winter';
    G.seasons(true);
    G.water.reset();
  });
  await wait(400);
  const sWinter = await E(() => ({ sf: G.surface(WLAKE.inX, WLAKE.inZ).k, d: +G.water.depth(WLAKE.inX, WLAKE.inZ).toFixed(2) }));
  console.log('winter check:', JSON.stringify(sWinter));

  const ok = sBefore.sf === 'water' && sBefore.d > 1 && sFloat.st === 'float' && sWinter.sf === 'ice' && sWinter.d === 0;
  console.log(ok ? 'WATER TEST OK' : 'WATER TEST CHECK MANUALLY');
};
