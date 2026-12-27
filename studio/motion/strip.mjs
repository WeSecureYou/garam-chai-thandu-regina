// The car in the real game, stepped a frame at a time so two builds can be laid side by side.
// sh studio/mac.sh env TAG=after node ~/.t3/garam-tools/speed/play.mjs <dist> studio/motion/strip.mjs l
// Writes <TAG>-<moment>.jpg next to this file (ignored by git) and prints what the body is doing.
export default async ({ page, E, wait, shot }) => {
  const tag = process.env.TAG || 'after', car = process.env.CAR || 'suv';
  await E(() => {
    G.dial.god = true; G.dial.fed = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; G.set.season = 'winter'; G.seasons(true); G.sky.force('clear'); G.sky.time = 14; G.camMode = 0;
    // a long straight street with pavements, out of the centre
    let best = null; for (const e of G.M.edges) { if (e.c !== 2 && e.c !== 3 || e.len < 150 || e.p.length < 4) continue; const n = e.p.length / 2, dx = e.p[n * 2 - 2] - e.p[0], dz = e.p[n * 2 - 1] - e.p[1], straight = Math.hypot(dx, dz) / e.len; if (straight < .998) continue; const d = Math.hypot(e.p[0], e.p[1]); if (!best || Math.abs(d - 700) < best.d) best = { d: Math.abs(d - 700), e, yaw: Math.atan2(dx, dz), x: e.p[0], z: e.p[1] }; }
    window.R = best;
    // s metres along the street, o metres to the left of its middle
    window.spot = (s, o) => [R.x + Math.sin(R.yaw) * s + Math.cos(R.yaw) * o, R.z + Math.cos(R.yaw) * s - Math.sin(R.yaw) * o];
    const [x, z] = spot(30, 0); G.player.x = x; G.player.z = z; G.traffic.spawnAI = () => null; for (const c of [...G.traffic.cars]) { c.remove(); } G.traffic.cars.length = 0; G.traffic.park = () => {};
  });
  await wait(3500);
  await E(car => { const rnd = Math.random; Math.random = () => .3; const c = window.C = G.deliverCar(car); Math.random = rnd; c.keep = true; const [x, z] = spot(30, -R.e.w * .22); c.x = x; c.z = z; c.yaw = R.yaw; G.player.x = x; G.player.z = z; G.getIn(c); }, car);
  await wait(4500);
  await E(() => {
    const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = () => 0; window.__raf = raf;
    window.step = (n, keys) => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) G.keys[k] = keys.includes(k); for (let i = 0; i < n; i++) G.frame(1 / 60); };
    window.say = () => { const c = C, d = 57.2958; return `v ${(c.speed * 3.6).toFixed(0)} km/h pitch ${(c.pitch * d).toFixed(2)} roll ${(c.lean * d).toFixed(2)} heave ${((c.heave || 0) * 100).toFixed(1)} cm wheels ${c.ride?.up ? c.ride.up.map(u => (u * 100).toFixed(1)).join('/') : '-'}`; };
    window.put = (s, o, turn, v) => { const [x, z] = spot(s, o), y = R.yaw + turn; C.x = x; C.z = z; C.yaw = y; C.vx = Math.sin(y) * v; C.vz = Math.cos(y) * v; C.yr = 0; C.steer = 0; C.ds = 0; G.player.x = x; G.player.z = z; G.cy = y; C.ride?.forget(); };
    const cam = G.camera.bind(G);
    // a view from beside the car, level with it: what the body and each wheel do can be seen there
    window.side = on => { G.camera = on ? () => { const c = C, s = Math.sin(c.yaw), k = Math.cos(c.yaw), r = c.spec.length * 1.5; G.cam.position.set(c.x - k * r, .9, c.z + s * r); G.cam.lookAt(c.x, .7, c.z); G.cam.fov = 40; G.cam.updateProjectionMatrix(); } : cam; };
  });
  const take = async (name, n = 1, keys = []) => { await E(([n, keys]) => step(n, keys), [n, keys]); await shot(tag + '-' + name); console.log(name.padEnd(12), await E(() => say())); };
  await take('rest', 60);
  await take('launch', 50, ['KeyW']);
  await E(() => step(150, ['KeyW']));
  await take('brake', 22, ['KeyS']);
  await E(() => { for (let i = 0; i < 600 && C.speed > .25; i++) step(1, ['KeyS']); });
  await take('rockback', 14);
  await E(() => put(20, -R.e.w * .22, 0, 14));
  await take('corner', 34, ['KeyW', 'KeyA']);
  // onto the kerb and the snow bank at a shallow angle
  await E(() => { put(40, -(R.e.w / 2 - 2.2), -.2, 7); side(false); });
  await take('kerb', 26);
  await take('kerb2', 10);
  await E(() => side(true));
  await E(() => put(40, -(R.e.w / 2 - 2.2), -.2, 7));
  await take('side-kerb', 26);
  await E(() => put(30, 0, 0, 24));
  await take('side-brake', 24, ['KeyS']);
  await E(() => side(false));
  await E(() => put(30, 0, 0, 27));
  await take('speed', 60, ['KeyW']);
  await E(() => put(60, 0, 0, 0));
  await E(() => step(90, ['KeyW', 'Space', 'KeyA']));
  await take('donut', 45, ['KeyW', 'Space', 'KeyA']);
  await E(() => { step(1, []); G.set.season = 'summer'; G.seasons(true); G.sky.force('rain'); G.sky.damp = 1; put(30, -R.e.w * .22, 0, 8); step(200, []); put(30, -R.e.w * .22, 0, 8); });
  await E(() => put(60, 0, 0, 0));
  await E(() => step(100, ['KeyW', 'Space', 'KeyA']));
  await take('donut-rain', 45, ['KeyW', 'Space', 'KeyA']);
  await E(() => { step(1, []); G.sky.force('clear'); G.sky.damp = 0; put(60, 0, 0, 0); step(100, ['KeyW', 'Space', 'KeyA']); });
  await take('donut-dry', 45, ['KeyW', 'Space', 'KeyA']);
  await E(() => { step(1, []); G.sky.force('rain'); G.sky.damp = 1; put(30, -R.e.w * .22, 0, 8); step(60, []); put(30, -R.e.w * .22, 0, 8); });
  await take('wheels-slow', 6);
  await E(() => put(20, -R.e.w * .22, 0, 25));
  await take('rain', 70, ['KeyW']);
};
