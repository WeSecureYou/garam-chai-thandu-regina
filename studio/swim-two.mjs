// Two players: does a friend see you swim, dive, wade, sink in a car and go through the ice?
// usage: sh studio/mac.sh node <two.mjs> <dist> studio/swim-two.mjs   (pictures land next to this file)
export default async ({ P: [A, B], wait }) => {
  let bad = 0; const say = (ok, n, v) => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', n, JSON.stringify(v)); };
  const until = async (p, f, ms) => { for (let t = 0; t < ms; t += 150) { if (await p.E(f)) return true; await wait(150); } return false; };
  for (const p of [A, B]) await p.E(() => { G.missions.cur = null; G.sky.force('sunny'); G.sky.time = 13; window.L = { x: -164.45, z: 1168.2, ux: -.0653, uz: .9979 }; window.at = d => { const P = G.player; if (P.car) G.exit(true); P.x = L.x + L.ux * d; P.z = L.z + L.uz * d; P.vx = P.vz = 0; P.yaw = G.cy = Math.atan2(L.ux, L.uz) + 1.4; }; window.him = () => { const o = [...G.multi.others.values()][0]; return o ? { m: o.body?.mode, on: +(o.body?.on || 0).toFixed(2), y: +o.y.toFixed(2), wY: o.wY === undefined ? null : +o.wY.toFixed(2), d: Math.round(o.dist), wm: o.d.wm } : null; }; });
  const watch = d => B.E(d => { at(d); G.player.x += 5; const q = [...G.multi.others.values()][0]; if (q) G.cy = G.player.yaw = Math.atan2(q.x - G.player.x, q.z - G.player.z); G.cp = .12; }, d);
  // one season for the whole server, chosen the way a player there chooses it
  const season = async (n, ice) => { await A.E(n => G.multi.wish({ s: n }), n); for (const p of [A, B]) say(ice ? await until(p, () => G.water.ice.frozen, 15000) : await until(p, () => !G.water.ice.frozen, 15000), p.n + ': ' + n, 0); }; await season('summer', false);
  await A.E(() => at(10)); await B.E(() => at(-3)); await wait(5000); await watch(2.5); await wait(1000);
  say(await until(B, () => him()?.m === 'tread' && him().on > .8, 6000), 'friend treads water', await B.E(() => him())); await watch(2.5); await wait(400); await B.shot('two-1-tread');
  await A.page.keyboard.down('Shift'); await A.page.keyboard.down('w'); say(await until(B, () => him()?.m === 'crawl', 6000), 'friend swims the crawl', await B.E(() => him())); await watch(2.5); await wait(300); await B.shot('two-2-crawl'); await A.page.keyboard.up('w'); await A.page.keyboard.up('Shift');
  await A.page.keyboard.down('q'); say(await until(B, () => him()?.y < -1.9, 7000), 'friend dives', await B.E(() => him())); await A.page.keyboard.up('q');
  await A.E(() => at(3.6)); say(await until(B, () => him()?.wm === 1, 6000), 'friend wades', await B.E(() => him())); await watch(1); await wait(500); await B.shot('two-3-wade');
  await A.E(() => { at(-20); const c = G.deliverCar('rs6'), P = G.player; c.keep = true; c.x = L.x - L.ux * 10; c.z = L.z - L.uz * 10; c.yaw = Math.atan2(L.ux, L.uz); c.vx = L.ux * 18; c.vz = L.uz * 18; P.x = c.x; P.z = c.z; G.getIn(c); });
  say(await until(B, () => him()?.wY < -.6, 20000), 'friend sees the car go down', await B.E(() => him())); await watch(1); await wait(400); await B.shot('two-4-car');
  // the driver climbs out: the car goes on sinking on the friend's screen, it does not stand on the lake
  await A.E(() => { G.exit(true); }); const left = () => B.E(() => { const e = [...G.multi.pkCars.values()][0]; return e ? { y: +e.c.y.toFixed(2), pitch: +e.c.pitch.toFixed(2) } : null; });
  await until(B, () => G.multi.pkCars.size > 0, 8000); await wait(700); const l0 = await left(); say(l0 && l0.y < -.4, 'the car its driver left is in the water, not on it', l0); await watch(1); await wait(300); await B.shot('two-5-left');
  await wait(6000); const l1 = await left(); say(l1 && l1.y <= l0?.y, 'and goes on down', l1);
  // B rides along into the lake
  await A.E(() => at(-20)); await wait(1500); await A.E(() => { const c = G.deliverCar('rs6'), P = G.player; c.keep = true; c.x = L.x - L.ux * 24; c.z = L.z - L.uz * 24; c.yaw = Math.atan2(L.ux, L.uz); P.x = c.x; P.z = c.z; G.getIn(c); window.C2 = c; });
  await B.E(() => { const o = [...G.multi.others.values()][0]; at(-24); }); await until(B, () => !!([...G.multi.others.values()][0]?.v), 8000); const seat = await B.E(() => { const [id] = [...G.multi.others.keys()]; G.multi.rideWith?.(id) ?? G.multi.getOn?.(id); return !!G.player.ride; });
  say(seat, 'friend sits in the car', seat); await A.E(() => { C2.vx = L.ux * 19; C2.vz = L.uz * 19; }); if (seat) { say(await until(B, () => !G.player.ride && G.water.swimming, 45000), 'the passenger gets out by the window and swims', await B.E(() => ({ ride: !!G.player.ride, m: G.water.body.mode, y: +G.player.y.toFixed(2), dying: !!G.dying }))); await wait(900); await B.shot('two-6-passenger'); }
  await A.E(() => { G.exit(true); at(-6); }); await season('winter', true);
  await A.E(() => { at(14); G.water.ice.open(G.player.x, G.player.z, 1.15); }); await B.E(() => at(9)); await wait(2500); await watch(11);
  say(await until(B, () => G.water.ice.holes.length > 0 && him()?.on > .8, 7000), 'friend is in a hole in the ice on my screen too', await B.E(() => ({ ...him(), holes: G.water.ice.holes.length }))); await wait(600); await B.shot('two-7-ice'); await A.shot('two-7-ice');
  console.log(bad ? bad + ' BAD' : 'TWO OK');
};
