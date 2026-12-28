// One play session on foot and in every kind of vehicle, the same steps in any build, so two builds can be paired:
// walk, run, stop, across a kerb and back, a fight with somebody who hits back, in and out of a sedan, a truck, a bike,
// the rickshaw and a bus, first person on and off. Prints the frames of each part and says when something is stuck.
// PICS=1 then takes four pictures from the player's camera, with time held still. usage, like stops.mjs (d only), env LIMIT=230000
export default async ({ page, E, wait, shot }) => {
  await wait(7000); const until = async (f, a, ms = 7000) => { try { await page.waitForFunction(f, a, { timeout: ms, polling: 'raf' }); return true; } catch { return false; } }, now = () => E(() => performance.now()), keys = k => E(k => { G.keys = k; }, k);
  await E(() => {
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => document.getElementById('c') }); // a browser without a window cannot hold the mouse
    G.dial.fed = G.dial.god = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; let t = performance.now(), n = G.r.info.programs.length; window.F = []; window.ALL = [];
    const f = () => { const q = performance.now(), m = G.r.info.programs.length; F.push([q, q - t, m - n]); t = q; n = m; requestAnimationFrame(f); }; requestAnimationFrame(f);
    const fr = G.frame.bind(G); G.frame = dt => fr(window.HOLD ? 1e-4 : dt);
    window.at = () => [G.player.x, G.player.z]; window.gone = a => Math.hypot(G.player.x - a[0], G.player.z - a[1]).toFixed(1);
  });
  const part = async (label, from, more = '') => console.log(await E(([l, from, more]) => { const a = F.filter(v => v[0] - v[1] >= from), b = a.map(v => v[1]).sort((x, y) => y - x), sh = a.reduce((q, v) => q + Math.max(0, v[2]), 0); ALL.push(...a.map(v => v[1])); return `${l.padEnd(16)} longest ${b.slice(0, 3).map(Math.round).join(' ')} ms, middle ${b[b.length >> 1].toFixed(1)}, over 25 ms ${b.filter(v => v > 25).length} of ${b.length}${sh ? `, NEW SHADERS ${sh}` : ''} ${more}`; }, [label, from, more]));
  const open = () => E(() => { const P = G.player; let best = null; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, d = Math.min(30, G.walls.ray(P.x, P.z, Math.sin(a), Math.cos(a), 30)); if (!best || d > best[1]) best = [a, d]; } G.cy = P.yaw = best[0]; });

  await open(); let t0 = await now(), a = await E(() => at()); await keys({ KeyW: 1 }); await wait(2500); await part('walk', t0, `went ${await E(a => gone(a), a)} m`);
  t0 = await now(); a = await E(() => at()); await keys({ KeyW: 1, ShiftLeft: 1 }); await wait(2500); await keys({}); const v = await E(a => gone(a), a); await wait(900); await part('run and stop', t0, `went ${v} m, then speed ${await E(() => Math.hypot(G.player.vx, G.player.vz).toFixed(2))}`);
  // over the kerb: from the lane to the pavement and back
  const kerb = await E(() => { const P = G.player, q = G.dials.lane?.(P.x, P.z, { width: 2, length: 5 }, 90); if (!q) return 0; for (const c of G.traffic.cars) if (Math.hypot(c.x - q.x, c.z - q.z) < 40) c.quit = 1; P.x = q.x; P.z = q.z; P.vx = P.vz = 0; G.cy = P.yaw = q.yaw - Math.PI / 2; return 1; }); await wait(400);
  if (kerb) { t0 = await now(); a = await E(() => at()); await keys({ KeyW: 1 }); await wait(3600); const g = await E(a => gone(a), a); await E(() => { G.cy += Math.PI; }); await wait(2500); await keys({}); await part('over the kerb', t0, `went ${g} m, height ${await E(() => G.player.y.toFixed(2))}`); }

  const foe = seed => E(seed => { const P = G.player, p = window.P0 = G.peds.list.filter(p => p.c?._avatar && p.st !== 'fall' && p !== window.P0).sort((a, b) => a.dist - b.dist)[0]; if (!p) return 0; P.hp = 100; P.yaw = G.cy; p.x = P.x + Math.sin(P.yaw) * 1.5; p.z = P.z + Math.cos(P.yaw) * 1.5; p.st = 'walk'; p.path = null; p.seed = seed; return 1; }, seed);
  await E(() => { G.dial.god = false; window.HIT = []; const s = G.audio.sfx.bind(G.audio); G.audio.sfx = (k, o) => { if (k === 'punch') { HIT.push(G.time); if (window.CATCH) { window.HOLD = 1; window.CATCH = 0; } } return s(k, o); }; });
  const some = await foe(6); await wait(900); t0 = await now(); for (let i = 0; i < 9; i++) { await page.mouse.click(680, 380); await wait(620); } await wait(1500);
  await part('fight', t0, some ? `${await E(() => HIT.length)} blows heard, you ${await E(() => G.player.hp.toFixed(0))} hp, they ${await E(() => `${P0.fi?.hp?.toFixed(0) ?? P0.hp ?? '?'} ${P0.st}`)}` : 'NOBODY ABOUT');
  await E(() => { G.dial.god = true; G.player.hp = 100; if (P0) { P0.st = 'walk'; P0.fi = null; } }); await until(() => !G.player.rag, 0, 6000);

  const bring = id => E(id => { const P = G.player; for (const c of [...G.traffic.cars]) if (Math.hypot(c.x - P.x, c.z - P.z) < 60) c.quit = 1; const q = G.dials.lane?.(P.x, P.z, { width: 3, length: 11 }, 90) || P, c = window.C = G.deliverCar(id, false, q); c.keep = true; c.sync?.(0); const s = Math.sign(c.spec.driver.x) || 1, r = c.r + 1.6, z = c.spec.driver.z - .6; P.x = c.x + Math.cos(c.yaw) * r * s + Math.sin(c.yaw) * z; P.z = c.z - Math.sin(c.yaw) * r * s + Math.cos(c.yaw) * z; P.yaw = c.yaw; P.vx = P.vz = 0; }, id);
  for (const id of ['sedan', 'truck', 'bike', 'rickshaw', 'bus']) try {
    await bring(id); await wait(2600); t0 = await now(); await E(() => G.getIn(C)); const done = await until(() => !G.entry.mine, 0, 9000), i = (await now() - t0) / 1000; a = await E(() => at()); await keys({ KeyW: 1 }); await wait(1500); await keys({ KeyS: 1 }); await until(() => Math.abs(C.speed) < .5, 0, 5000); await keys({}); const d = await E(a => gone(a), a), seated = await E(() => G.player.car === C);
    const t1 = await now(); await E(() => { C.vx = C.vz = C.speed = 0; G.exit(); }); const off = await until(() => !G.entry.mine && !G.player.car, 0, 9000), o = (await now() - t1) / 1000; await wait(300);
    const end = await E(() => ({ street: G.me.group.parent === G.scene, wall: !!G.walls.push({ x: G.player.x, z: G.player.z }, .3), y: G.player.y.toFixed(2) })); a = await E(() => at()); await open(); await keys({ KeyW: 1 }); await wait(700); await keys({}); const w = await E(a => gone(a), a);
    await part(id, t0, `in ${i.toFixed(1)} s, drove ${d} m, out ${o.toFixed(1)} s, walked off ${w} m ${done && off && seated && end.street && !end.wall && w > .5 ? 'ok' : 'STUCK ' + JSON.stringify({ done, off, seated, ...end })}`); await E(() => { C.keep = false; C.quit = 1; });
  } catch (e) { console.log('FAIL', id, e.message.slice(0, 200)); }

  await open(); t0 = await now(); await page.keyboard.press('KeyC'); await page.keyboard.press('KeyC'); const fp = await E(() => G.camMode); await keys({ KeyW: 1 }); await wait(1500); await keys({ KeyW: 1, ShiftLeft: 1 }); await wait(1800); await keys({ KeyS: 1 }); await wait(900); await keys({}); await page.keyboard.press('KeyC'); await wait(600); await part('first person', t0, `camera ${fp} then ${await E(() => G.camMode)}, body shown ${await E(() => G.me.group.visible)}`);
  console.log(await E(() => { const b = ALL.sort((x, y) => y - x); return `ALL PARTS: longest ${b.slice(0, 5).map(Math.round).join(' ')} ms, middle ${b[b.length >> 1].toFixed(1)}, over 25 ms ${(100 * b.filter(v => v > 25).length / b.length).toFixed(2)} %, over 34 ms ${b.filter(v => v > 34).length} of ${b.length}`; }));
  if (!process.env.PICS) return;

  const n = process.env.PICS, snap = async name => { await E(() => { window.HOLD = 1; }); await wait(250); await shot(`${n}-${name}`); await E(() => { window.HOLD = 0; }); };
  await E(() => { G.set.lang = 'en'; }); await keys({ KeyW: 1 }); await wait(1700); await snap('walk'); await keys({});
  await foe(6); await wait(900); await E(() => { G.cy = G.player.yaw - .9; G.cp = .1; }); await page.mouse.click(680, 380); await wait(1000); await E(() => { window.CATCH = 1; }); await page.mouse.click(680, 380); if (await until(() => window.HOLD, 0, 2500)) { await wait(250); await shot(`${n}-punch`); } else console.log('no blow caught'); await E(() => { window.HOLD = window.CATCH = 0; if (P0) { P0.st = 'walk'; P0.fi = null; } G.player.fi = null; });
  await bring('sedan'); await wait(2600); await E(() => { G.getIn(C); }); for (const p of [.3, .57, .7]) { if (await until(p => !G.entry.mine || G.entry.mine.p >= p, p)) await snap(`car${Math.round(p * 100)}`); } await until(() => !G.entry.mine, 0, 9000); await wait(300); await E(() => G.exit()); await until(() => !G.entry.mine, 0, 9000);
  await open(); await E(() => { G.camMode = 2; G.cp = .12; }); await keys({ KeyW: 1, ShiftLeft: 1 }); await wait(1300); for (const i of [0, 1, 2]) { await until(() => { const q = G.me._avatar.bones.get('Bip01_L_Hand'), r = G.me._avatar.bones.get('Bip01_R_Hand'), s = Math.sin(G.cy), c = Math.cos(G.cy), e = [q, r].map(b => { const m = b.matrixWorld.elements; return (m[12] - G.player.x) * s + (m[14] - G.player.z) * c; }); return Math.max(...e) > .52; }, 0, 1500); await snap(`first-person${i}`); await wait(180); } await keys({});
};
