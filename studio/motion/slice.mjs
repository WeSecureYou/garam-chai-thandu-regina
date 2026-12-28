// Spray as the phone sees it, and the chase camera's spring measured over a brake, turn and accelerate run.
// sh studio/mac.sh env TAG=new node ~/.t3/garam-tools/speed/play.mjs <dist> studio/motion/slice.mjs l   (ONLY=spray for the spray alone)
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
  // hold the car at v m/s for n frames (the pedals off), another car's lamps 14 m behind if asked
  await E(() => {
    window.hold = (n, v, B) => { for (let i = 0; i < n; i++) { const s = Math.sin(R.yaw), k = Math.cos(R.yaw); C.vx = s * v; C.vz = k * v; C.yr = 0; C.yaw = R.yaw; if (B) { B.x = C.x - s * 14; B.z = C.z - k * 14; B.yaw = R.yaw; B.vx = s * v; B.vz = k * v; B.dist = 14; } step(1, []); } };
  });
  const spray = async (name, night) => {
    await E(night => { put(20, -R.e.w * .22, 0, 22); const B = night ? window.B ||= G.deliverCar('sedan') : null; if (B) { B.keep = true; B.mode = 'race'; } hold(80, 22, B); }, night);
    await shot(tag + '-' + name); console.log(name, await E(() => say()));
  };
  // ONLY=look: the wet sheet alone, at 50 and 90 km/h by day and by night, and once from the side
  if (process.env.ONLY === 'look') {
    const look = async (name, kmh, night, beside) => {
      await E(([v, night, beside]) => { side(false); side(beside); put(20, -R.e.w * .22, 0, v); const B = night ? window.B ||= G.deliverCar('sedan') : null; if (B) { B.keep = true; B.mode = 'race'; } hold(80, v, B); }, [kmh / 3.6, night, beside]);
      await shot(tag + '-' + name); console.log(name, await E(() => say()));
    };
    await E(() => { G.set.season = 'summer'; G.seasons(true); G.sky.force('rain'); G.sky.damp = 1; step(420, []); });
    await look('day50', 50); await look('day90', 90); await look('side90', 90, 0, true);
    await E(() => { side(false); G.sky.time = 23; put(30, -R.e.w * .22, 0, 0); step(120, []); });
    await look('night50', 50, 1); await look('night90', 90, 1);
    return;
  }
  await spray('spray-snow');
  await E(() => { step(1, []); G.set.season = 'summer'; G.seasons(true); G.sky.force('rain'); G.sky.damp = 1; step(150, []); });
  await spray('spray-rain');
  await E(() => { G.sky.time = 23; put(30, -R.e.w * .22, 0, 0); step(120, []); });
  await spray('spray-night', 1);
  if (process.env.ONLY === 'spray') return;
  // the camera spring: what the car does on the screen, frame by frame (CSS pixels, 844 x 390)
  await E(() => { if (window.B) { B.remove(); G.traffic.cars.splice(G.traffic.cars.indexOf(B), 1); window.B = null; } G.set.season = 'winter'; G.seasons(true); G.sky.force('clear'); G.sky.time = 14; put(10, -R.e.w * .22, 0, 16); hold(150, 16); });
  await E(() => {
    window.log = []; window.one = () => { G.cam.updateMatrixWorld(); const p = G.cam.position.clone().set(C.x, C.spec.height, C.z).project(G.cam); log.push([(p.x + 1) * 422, (1 - p.y) * 195, G.chase.back, G.chase.side]); };
    window.run = (n, keys, v) => { for (let i = 0; i < n; i++) { if (v) hold(1, v); else step(1, keys); one(); } };
  });
  // brake, turn, accelerate: eight frames a tenth of a second apart
  for (let i = 0; i < 8; i++) { await E(i => run(6, i < 3 ? ['KeyS'] : i < 5 ? ['KeyW', 'KeyA'] : ['KeyW']), i); await shot(tag + '-cam' + i); }
  console.log(await E(() => {
    put(10, -R.e.w * .22, 0, 14); hold(150, 14); log.length = 0;
    const part = {}, mark = (k, n, keys, v) => { const a = log.length; run(n, keys, v); part[k] = log.slice(a); };
    mark('slow', 90, [], 14); mark('brake', 48, ['KeyS']); mark('left', 18, ['KeyW', 'KeyA']); mark('right', 18, ['KeyW', 'KeyD']); mark('gas', 90, ['KeyW']);
    const v = Math.hypot(C.vx, C.vz); mark('cruise', 180, [], v);
    const jit = L => { let m = 0; for (let i = 31; i < L.length; i++) m = Math.max(m, Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return m.toFixed(2); };
    const peak = (L, k) => L.reduce((m, r) => Math.abs(r[k]) > Math.abs(m) ? r[k] : m, 0), half = (L, k) => { const p = peak(L, k), i = L.findIndex(r => Math.abs(r[k]) >= Math.abs(p) / 2); return Math.round(i / 60 * 1000); };
    // overshoot: after the pedal is let go the camera must come to its place without passing it
    const g = part.gas.at(-1)[2], end = part.cruise.at(-1)[2], past = Math.max(0, ...part.cruise.map(r => (end - r[2]) * Math.sign(g - end)));
    const cm = x => (x * 100).toFixed(1) + ' cm';
    return [`camera: brake ${cm(peak(part.brake, 2))} (half in ${half(part.brake, 2)} ms), accelerate ${cm(peak(part.gas, 2))}, sideways in the weave ${cm(peak(part.left.concat(part.right), 3))}`,
      `overshoot after the pedal ${cm(past)} of ${cm(Math.abs(g - end))} (${(100 * past / Math.max(1e-6, Math.abs(g - end))).toFixed(1)}%)`,
      `frame to frame at constant speed: ${jit(part.slow)} px at 50 km/h, ${jit(part.cruise)} px at ${Math.round(v * 3.6)} km/h`].join('\n');
  }));
};
