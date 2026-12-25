export const query = '?q=' + (process.env.Q || 'high');
export async function ready(page) {
  await page.waitForSelector('.sheet.main', { timeout: 180000 });
  await page.click('.menu .go');
  await page.click('[data-a="play"]', { timeout: 15000 }).catch(() => {});
  await page.waitForFunction(() => G.playing && !G.demo && !G.paused, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { G.dial ||= {}; G.dial.god = true; G.dial.stop = true; document.head.insertAdjacentHTML('beforeend', '<style>body>*:not(canvas){opacity:0!important}</style>'); });
}
export async function place(page, shot) {
  await page.evaluate(({ road, at, hour, weather }) => {
    G.sky.time = hour; G.sky.set(weather, true); G.sky.envT = 0; G.sky.apply(0, G.player, true);
    const P = G.player;
    if (road) {
      const q = G.roads.near(road[0], road[1], e => e.c <= 3, 4), dx = q.e.p[2] - q.e.p[0], dz = q.e.p[3] - q.e.p[1], l = Math.hypot(dx, dz) || 1;
      P.x = q.x + dz / l * (q.e.w / 2 + 1.4); P.z = q.z - dx / l * (q.e.w / 2 + 1.4); P.y = 0; P.yaw = G.cy = Math.atan2(dx, dz) + road[2]; G.cp = .03;
    } else { P.x = at.x; P.z = at.z; P.y = 0; P.yaw = G.cy = at.yaw; G.cp = at.cp; }
    P.vx = P.vz = 0;
  }, shot);
  await page.waitForTimeout(1500);
  await page.evaluate(() => { for (let i = 0; i < 40; i++) G.city.update(G.player.x, G.player.z, 2); G.props.update(G.player.x, G.player.z, .016); });
  await page.waitForTimeout(1500);
}
export const stats = page => page.evaluate(() => ({ tris: G.r.info.render.triangles, calls: G.r.info.render.calls }));
