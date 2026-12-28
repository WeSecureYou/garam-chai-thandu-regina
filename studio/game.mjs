export const query = '?q=' + (process.env.Q || 'high');
// buildings come from a background thread and models off the network: a shot is taken only when both have stopped arriving
const busy = new WeakMap();
async function settled(page) {
  await page.waitForFunction(() => !G.city.queue.length && !G.city.job && !G.city.sent?.size && !G.city.back?.length && !G.city.kitBusy && !G.city.beyond?.busy && !G.props.wood?.busy, null, { timeout: 90000 });
  for (let quiet = 0, t = 0; quiet < 8 && t < 240; t++) { await page.waitForTimeout(250); quiet = busy.get(page).size ? 0 : quiet + 1; }
}
export async function ready(page) {
  const open = new Set(); busy.set(page, open);
  page.on('request', q => open.add(q)); page.on('requestfinished', q => open.delete(q)); page.on('requestfailed', q => open.delete(q));
  await page.waitForSelector('.sheet.main', { timeout: 180000 });
  await page.click('.menu .go');
  await page.click('[data-a="play"]', { timeout: 15000 }).catch(() => {});
  await page.waitForFunction(() => G.playing && !G.demo && !G.paused, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  // NEAR=0 takes the tight shadow layer out, for a before-and-after on the same code
  if (process.env.NEAR === '0') await page.evaluate(() => { G.q.sunNear = 0; G.sky.cascade.size(0); });
  await page.evaluate(() => { G.dial ||= {}; G.dial.god = true; G.dial.stop = true; document.head.insertAdjacentHTML('beforeend', '<style>body>*:not(canvas){opacity:0!important}</style>'); });
}
export async function place(page, shot) {
  // undo what the last shot changed: its car, its fixed camera, the hidden player
  await page.evaluate(() => { if (G.player.car) {
      const c = G.player.car;
      G.exit(true);
      const i = G.traffic.cars.indexOf(c);
      if (i >= 0) { G.traffic.cars.splice(i, 1); c.remove(); }
    } G.camMode = 0; delete G.camera; G.me.group.visible = true; });
  await page.evaluate(({ road, at, hour, weather, season = 'winter' }) => {
    if (G.sky.season !== season) { G.set.season = season; G.seasons(true); }
    G.sky.time = hour; G.sky.set(weather, true); G.sky.envT = 0; G.sky.apply(0, G.player, true);
    const P = G.player;
    if (road) {
      const q = G.roads.near(road[0], road[1], e => e.c <= 3, 4), dx = q.e.p[2] - q.e.p[0], dz = q.e.p[3] - q.e.p[1], l = Math.hypot(dx, dz) || 1;
      P.x = q.x + dz / l * (q.e.w / 2 + 1.4); P.z = q.z - dx / l * (q.e.w / 2 + 1.4); P.y = 0; P.yaw = G.cy = Math.atan2(dx, dz) + road[2]; G.cp = .03;
    } else { P.x = at.x; P.z = at.z; P.y = 0; P.yaw = G.cy = at.yaw; G.cp = at.cp; }
    P.vx = P.vz = 0;
  }, shot);
  // close-ups and the view from the air: the camera is held still where the shot says
  if (shot.face || shot.cam) await page.evaluate(({ road, face, cam }) => {
    const P = G.player;
    let from, to;
    if (cam) { from = cam.from; to = cam.to; }
    else {
      // the building side nearest the road at this spot: stand out from the middle of it and look back at it
      const q = G.roads.near(road[0], road[1], e => e.c <= 3, 4);
      let best;
      for (const h of G.city.M.blds) {
        if (Math.hypot(h.x - q.x, h.z - q.z) > 70) continue;
        for (let i = 0, n = h.p.length / 2; i < n; i++) {
          const j = (i + 1) % n, x0 = h.p[i * 2], z0 = h.p[i * 2 + 1], x1 = h.p[j * 2], z1 = h.p[j * 2 + 1], len = Math.hypot(x1 - x0, z1 - z0);
          if (len < 6) continue;
          const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; let nx = (z1 - z0) / len, nz = -(x1 - x0) / len;
          if (nx * (mx - h.x) + nz * (mz - h.z) < 0) { nx = -nx; nz = -nz; }
          const d = Math.hypot(mx - q.x, mz - q.z);
          // it has to face the road and have open ground in front
          if (nx * (q.x - mx) + nz * (q.z - mz) > 0 && (!best || d < best.d) && G.walls.ray(mx + nx * .3, mz + nz * .3, nx, nz, face.dist) >= face.dist) best = { d, mx, mz, nx, nz };
        }
      }
      if (!best) throw new Error('no building near this shot');
      const { mx, mz, nx, nz } = best, side = face.dist * .45;
      from = [mx + nx * face.dist - nz * side, face.eye, mz + nz * face.dist + nx * side]; to = [mx, face.eye + .2, mz];
      P.x = from[0]; P.z = from[2];
    }
    G.me.group.visible = false;
    G.camera = () => { G.cam.position.set(...from); G.cam.lookAt(...to); G.cam.fov = cam?.fov || 55; G.cam.updateProjectionMatrix(); };
  }, shot);
  // at the wheel of a parked car, seen from the driver's seat
  if (shot.drive) await page.evaluate(({ road, drive, exterior, color }) => {
    const q = G.roads.near(road[0], road[1], e => e.c <= 3, 4), dx = q.e.p[2] - q.e.p[0], dz = q.e.p[3] - q.e.p[1], l = Math.hypot(dx, dz) || 1;
    const Car = G.homeCar?.constructor || G.traffic.cars[0]?.constructor;
    const c = color && Car ? G.traffic.add(new Car(drive, q.x, q.z, 0, 'parked', G, { color, seed: 11 })) : G.deliverCar(drive);
    c.x = q.x - dz / l * q.e.w / 4; c.z = q.z + dx / l * q.e.w / 4; c.yaw = Math.atan2(dx, dz); c.vx = c.vz = 0;
    G.getIn(c); G.camMode = 2; G.cy = c.yaw; G.cp = .17;
    if (exterior) {
      G.camMode = 0;
      G.camera = () => {
        const [side, height, ahead] = exterior, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw);
        G.cam.position.set(c.x + cs * side + sn * ahead, height, c.z - sn * side + cs * ahead);
        G.cam.lookAt(c.x, .79, c.z); G.cam.fov = 34; G.cam.updateProjectionMatrix();
      };
    }
  }, shot);
  await page.waitForTimeout(1500);
  await page.evaluate(() => { for (let i = 0; i < 40; i++) G.city.update(G.player.x, G.player.z, 2); G.props.update(G.player.x, G.player.z, .016); });
  await settled(page);
  await page.waitForTimeout(1500);
}
export const stats = page => page.evaluate(() => ({ tris: G.r.info.render.triangles, calls: G.r.info.render.calls }));
