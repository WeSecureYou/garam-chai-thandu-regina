// Bird verification shots: HUD hidden, camera fixed.
// usage: sh studio/mac.sh node ~/.t3/garam-tools/speed/play.mjs <dist> studio/birds-shot.mjs
export default async ({ page, E, wait, shot }) => {
  await page.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas.main)){opacity:0!important}' });
  await E(() => {
    G.dial.god = true; G.missions.cur = null; G.sky.time = 13.5; G.set.season = 'summer'; G.seasons(true);
    window.V = null;
    const o = G.camera.bind(G);
    G.camera = dt => {
      o(dt);
      if (window.V) {
        const c = G.cam;
        c.position.set(...V.p);
        c.lookAt(...V.t);
        c.fov = V.fov || 50;
        c.updateProjectionMatrix();
      }
    };
  });
  await wait(800);

  // Place a crow group at the player's safe downtown spot and shoot from 4 m and 1.5 m
  const crow = await E(() => {
    const cl = G.props.clutter;
    const grp = cl.gbGroups[0];
    const cx = G.player.x, cz = G.player.z;
    cl._placeGroup(grp, 'crow', cx, cz, grp.birds.length, false);
    const b = grp.birds[0];
    b.x = cx; b.z = cz; b.y = 0; b.yaw = 0.8; b.st = 0; b.mode = 0;
    G.me.group.visible = false;
    return { cx, cz, bx: b.x, bz: b.z };
  });
  await E(c => { window.V = { p: [c.cx + 2.8, 1.1, c.cz + 2.8], t: [c.cx, 0.22, c.cz], fov: 46 }; }, crow);
  await wait(500);
  await shot('birds/01-crow-group');

  await E(c => { window.V = { p: [c.bx + 0.95, 0.42, c.bz + 0.85], t: [c.bx, 0.22, c.bz], fov: 40 }; }, crow);
  await wait(400);
  await shot('birds/02-crow-close');

  // Trigger takeoff and shoot mid-flight
  await E(c => {
    const grp = G.props.clutter.gbGroups[0];
    for (let i = 0; i < grp.birds.length; i++) {
      const b = grp.birds[i];
      if (!b.active) continue;
      b.st = 1; b.t = 0.4 + i * 0.12;
      b.vx = 0.8; b.vz = -1.2; b.vy = 2.6;
      b.x = c.cx + (i - 2) * 1.1; b.z = c.cz - i * 0.4; b.y = 1.1 + i * 0.45;
      b.yaw = Math.atan2(b.vx, b.vz);
    }
    window.V = { p: [c.cx + 5.5, 2.2, c.cz + 5.5], t: [c.cx, 2.2, c.cz - 0.5], fov: 50 };
  }, crow);
  await wait(300);
  await shot('birds/03-takeoff');

  // Gulls on the shore at Wascana Lake
  const lake = { x: -164.45, z: 1168.2, ux: -0.0653, uz: 0.9979 };
  await E(L => {
    const cl = G.props.clutter;
    const grp = cl.gbGroups[1] || cl.gbGroups[0];
    cl._placeGroup(grp, 'gull', L.x - L.ux * 2.5, L.z - L.uz * 2.5, grp.birds.length, false);
    const b0 = grp.birds[0];
    b0.x = L.x - L.ux * 2.0; b0.z = L.z - L.uz * 2.0; b0.yaw = 0.9;
    window.V = { p: [L.x - L.ux * 6.5, 1.1, L.z - L.uz * 6.5 + 2.5], t: [b0.x, 0.25, b0.z], fov: 46 };
    G.player.x = L.x - L.ux * 16; G.player.z = L.z - L.uz * 16;
  }, lake);
  await wait(600);
  await shot('birds/04-gulls-shore');

  // Ducks floating on the water
  await E(L => {
    const cl = G.props.clutter;
    const grp = cl.gbGroups[2] || cl.gbGroups[0];
    const dx = L.x + L.ux * 9, dz = L.z + L.uz * 9;
    cl._placeGroup(grp, 'duck', dx, dz, grp.birds.length, true);
    window.V = { p: [L.x + L.ux * 3.5, 1.0, L.z + L.uz * 3.5 + 2.0], t: [dx, 0.15, dz], fov: 45 };
  }, lake);
  await wait(600);
  await shot('birds/05-ducks-water');

  // Normal player view downtown with birds in frame
  await E(() => {
    window.V = null;
    G.player.x = 0; G.player.z = 0;
    const cl = G.props.clutter;
    const grp = cl.gbGroups[0];
    cl._placeGroup(grp, 'crow', 0, 14, grp.birds.length, false);
  });
  await wait(700);
  await shot('birds/06-player-downtown');
};
