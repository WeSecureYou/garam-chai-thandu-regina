// Sky screenshot harness: run with
//   TAG=after sh studio/mac.sh node ~/.t3/garam-tools/speed/play.mjs <abs dist> <abs studio/sky-shot.mjs>
// Env: TAG=before|after  QL=high|low
export default async ({ page, E, wait, shot }) => {
  const T = process.env.TAG || 'shot';
  const QL = process.env.QL || 'high';
  const out = (name) => `sky-shots/${T}-${QL}-${name}`;

  await E(() => {
    G.dial.god = true;
    G.missions.cur = null;
    G.seasons = () => {};
    G.set.auto = false;
    window.V = null;
    const o = G.camera.bind(G);
    G.camera = dt => {
      o(dt);
      if (window.V) {
        const c = G.cam;
        c.position.set(...window.V.p);
        c.lookAt(...window.V.t);
        c.fov = window.V.fov || 58;
        c.updateProjectionMatrix();
      }
    };
  });
  await page.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas.main)){opacity:0!important}' });
  await wait(4500);
  await E(() => { if (G.me?.group) G.me.group.visible = false; });

  const LAKE = { x: -164.45, z: 1168.2, ux: -0.0653, uz: 0.9979 };
  const atL = (d, s, h) => [LAKE.x + LAKE.ux * d + LAKE.uz * s, h, LAKE.z + LAKE.uz * d - LAKE.ux * s];
  const views = {
    // Default lake view looking across at the Legislature
    lake:   { p: atL(-5, 0, 1.7), t: atL(45, 0, 11.5), fov: 58 },
    // North-east view so summer noon doesn't stare straight into the sun
    ne:     { p: atL(-5, 0, 1.7), t: [LAKE.x + 35, 13.5, LAKE.z - 35], fov: 58 },
    street: { p: [0, 1.7, 0],     t: [0, 10.5, 50],    fov: 58 },
    up40:   { p: atL(-5, 0, 1.7), t: [LAKE.x + 30, 35.3, LAKE.z - 30], fov: 62 },
  };

  const setState = async (season, weather, hour, holdMs = 1400) => {
    await E(({ season, weather, hour }) => {
      G.sky.setSeason(season, true);
      G.sky.force(weather);
      G.sky.time = hour;
      G.sky.envT = 0;
      G.sky.apply(0, G.cam ? G.cam.position : { x: 0, y: 0, z: 0 }, true);
    }, { season, weather, hour });
    await wait(holdMs);
  };

  const setView = async (v) => {
    await E(v => { window.V = v; }, v);
    await wait(450);
  };

  if (QL === 'low') {
    await setState('summer', 'sunny', 13.0, 1400);
    await setView(views.ne);   await shot(out('summer_noon_lake'));
    await setView(views.up40); await shot(out('summer_noon_up40'));

    await setState('summer', 'sunny', 20.4, 1600);
    await setView(views.lake); await shot(out('sunset_lake'));
    return;
  }

  // High quality: full set
  await setState('summer', 'sunny', 13.0, 1400);
  await setView(views.ne);     await shot(out('summer_noon_lake'));
  await setView(views.street); await shot(out('summer_noon_street'));
  await setView(views.up40);   await shot(out('summer_noon_up40'));

  await setState('summer', 'sunny', 17.0, 1400);
  await setView(views.ne);     await shot(out('summer_1700_lake'));

  await setState('winter', 'clear', 12.5, 1400);
  await setView(views.lake);   await shot(out('winter_noon_lake'));

  await setState('summer', 'cloudy', 13.0, 1400);
  await setView(views.lake);   await shot(out('overcast_lake'));

  await setState('summer', 'storm', 14.0, 1400);
  await setView(views.lake);   await shot(out('storm_lake'));

  await setState('summer', 'sunny', 20.4, 1600);
  await setView(views.lake);   await shot(out('sunset_lake'));

  await setState('winter', 'clear', 23.5, 1600);
  await setView(views.lake);   await shot(out('night_lake'));
};
