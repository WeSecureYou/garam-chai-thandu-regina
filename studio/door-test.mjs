// Every way in and out of a car: does the door always end up shut, on the car's own whole shape?
// usage: node <play.mjs> <dist> studio/door-test.mjs   env SHOTS=1: only pictures of the open door
export default async ({ page, E, wait, shot }) => {
  await E(() => {
    G.dial.god = true; G.missions.cur = null; const s = G.M.edges.find(e => e.main && e.len > 160 && e.c < 3), n = s.p.length / 2 >> 1, [x, z, x2, z2] = [s.p[n * 2 - 2], s.p[n * 2 - 1], s.p[n * 2], s.p[n * 2 + 1]];
    window.S0 = { x, z, yaw: Math.atan2(x2 - x, z2 - z) }; G.player.x = x; G.player.z = z; window.HOLES = new WeakSet(); window.SW = 0;
    const en = G.entry, sw = en.swing.bind(en); en.swing = a => { sw(a); SW++; for (const c of a.cut) HOLES.add(c.body); };
    window.state = c => { let door = 0, hole = 0; c.v.group.traverse(o => { if (o.name === 'door') door++; if (o.isMesh && HOLES.has(o.geometry)) hole++; }); return { busy: G.entry.list.length, door, hole, inCar: G.player.car === c, v: +Math.abs(c.speed).toFixed(1), swings: SW }; };
    window.put = (id, off = 2.6) => { const c = G.deliverCar(id); c.keep = true; c.x = S0.x; c.z = S0.z; c.yaw = S0.yaw; c.vx = c.vz = 0; const s = Math.sign(c.spec.driver.x) || 1; G.player.x = c.x + Math.cos(c.yaw) * s * off; G.player.z = c.z - Math.sin(c.yaw) * s * off; G.player.yaw = c.yaw; SW = 0; return window.C = c; };
  });
  await wait(4000); let bad = 0; const T = async (name, max, want) => { const t0 = Date.now(); let r; do { await wait(120); r = await E(() => state(C)); } while (r.busy && Date.now() - t0 < max); await wait(300); r = await E(() => state(C)); const ok = !r.busy && !r.door && !r.hole && r.inCar === want; if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', name.padEnd(34), ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(r)); };
  const away = () => E(() => { if (G.player.car) G.exit(true); C.x += 400; C.mode = 'parked'; });
  if (!process.env.SHOTS) {
  for (const id of ['rs6', 'm5', 'sedan', 'suv', 'pickup', 'hatch']) {
    await E(id => { put(id); }, id); await wait(1500); await E(() => G.getIn(C)); await T(id + ' in', 7000, true);
    await wait(400); await E(() => G.exit()); await T(id + ' out', 7000, false); await away();
  }
  await E(() => { put('rs6'); G.camMode = 2; }); await wait(1500); await E(() => G.getIn(C)); await T('first person in', 7000, true); await wait(1500); await E(() => G.exit()); await T('first person out', 7000, false); await E(() => { G.camMode = 0; }); await away();
  for (const [name, f] of [['sharper model loads while open', "C.v.group.userData.onLod?.(2); setTimeout(() => C.v.group.userData.onLod?.(0), 250)"], ['dented while open', "C.v.dent?.(1, 1, -1, 0, 14); C.v.setDamage(.4)"]]) {
    await E(() => { put("rs6"); }); await wait(1500); await E(() => G.getIn(C)); await wait(1100); await E(f => { (0, eval)(f); }, f); await T(name, 7000, true); await away();
  }
  for (const v of [3, 6.5]) for (const id of ['sedan', 'rs6']) { // somebody else's car, rolling
    await E(([id, v]) => { const c = put(id); c.mode = 'ai'; c.vx = Math.sin(c.yaw) * v; c.vz = Math.cos(c.yaw) * v; if ('sp' in c) c.sp = v; G.getIn(c); }, [id, v]); await T(`${id} taken at ${v * 3.6 | 0} km/h`, 7000, true);
    await E(() => { C.vx = Math.sin(C.yaw) * 2.6; C.vz = Math.cos(C.yaw) * 2.6; G.exit(); }); await T('  and out while it rolls', 7000, false); await away();
  }
  await E(() => { put('sedan'); G.getIn(C); }); await wait(700); await E(() => G.exit()); await T('changed their mind', 7000, false); await away();
  console.log(bad ? bad + ' BAD' : 'every door shut');
  } else for (const id of ['rs6', 'm5', 'sedan', 'pickup']) {
    await E(id => { put(id); G.sky.time = 13; const en = G.entry, ad = en.advance.bind(en); en.advance = (a, dt) => { if (a.p < .5 || !a.pivot) ad(a, dt); }; G.camera = () => { const c = C, s = Math.sign(c.spec.driver.x) || 1, w = c.v.group.localToWorld(G.cam.position.set(s * 3.3, 1.7, c.spec.driver.z - 1.9)), t = c.v.group.localToWorld(w.clone().set(s * .8, .85, c.spec.driver.z + .5)); G.cam.fov = 50; G.cam.updateProjectionMatrix(); G.cam.lookAt(t); }; }, id);
    await wait(2500); await E(() => G.getIn(C)); await wait(3200); console.log(id, JSON.stringify(await E(() => ({ n: G.entry.list.length, p: G.entry.list[0]?.p, ...state(C) })))); await shot('door-' + (process.env.TAG || 'a') + '-' + id); await E(() => { G.entry.stop(G.me); }); await away(); await wait(300);
  }
};
