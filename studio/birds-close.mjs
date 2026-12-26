// Standing crows with the player far enough away not to scare them, and the gulls from close by.
export default async ({ page, E, wait, shot }) => {
  await page.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas.main)){opacity:0!important}' });
  await E(() => { G.dial.god = true; G.missions.cur = null; G.sky.time = 11; window.V = null; const o = G.camera.bind(G); G.camera = dt => { o(dt); if (V) { const c = G.cam; c.position.set(...V.p); c.lookAt(...V.t); c.fov = V.f; c.updateProjectionMatrix(); } }; });
  await wait(4000);
  const show = async (kind, x, z, name) => { await E(([kind, x, z]) => { const cl = G.props.clutter, g = cl.gbGroups[0]; cl._placeGroup(g, kind, x, z, g.birds.length, false); let i = 0; for (const b of g.birds) if (b.active) { b.x = x + (i % 3) * .9 - .6; b.z = z + (i / 3 | 0) * .9; b.y = 0; b.yaw = 1 + i * 1.3; b.st = 0; i++; } G.me.group.visible = false; V = { p: [x + 1.5, .6, z - 1.7], t: [x + .1, .2, z + .3], f: 42 }; }, [kind, x, z]); await wait(350); console.log(name, await E(() => JSON.stringify(G.props.clutter.gbGroups[0].birds.filter(b => b.active).map(b => [b.st, +b.y.toFixed(2)])))); await shot('birds/' + name); };
  const p = await E(() => [G.player.x, G.player.z]); await show('crow', p[0] - 9, p[1] - 9, 'c1-crows'); await wait(1200); await shot('birds/c1b-crows');
  await E(() => { G.player.x = -164.45; G.player.z = 1155; }); await wait(5000); await show('gull', -156, 1163, 'c2-gulls'); await show('crow', -156, 1163, 'c3-crows');
};
