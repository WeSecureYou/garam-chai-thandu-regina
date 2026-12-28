// Everything people do, in the real game: a fist fight with real clicks (or the Hit button on a phone), getting in and
// out of a car, footsteps, and first person on foot. Each part runs once for the longest frames and new shaders and
// once more for pictures, because taking a picture stops the game. usage, like stops.mjs:
//   sh studio/mac.sh env DPR=1 QL=med node ~/.t3/garam-tools/speed/play.mjs <dir> <abs path of this file> d|l
export default async ({ page, E, wait, shot }) => {
  await E(() => Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => document.getElementById('c') })); // a browser without a window cannot hold the mouse, and a click only hits while it is held
  await wait(8000); // the fight clips come behind the walks
  const phone = await E(() => matchMedia('(pointer: coarse)').matches), pre = phone ? 'phone-' : '', now = () => E(() => performance.now());
  console.log(await E(() => {
    G.dial.fed = true; G.dial.god = false; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; let t = performance.now(), n = G.r.info.programs.length; window.F = []; window.HITS = []; window.STEPS = [];
    const take = G.fight.take.bind(G.fight); G.fight.take = (f, a, k, s) => { HITS.push([G.time, f === G.player.fi ? 'you' : 'they', k, !!s]); return take(f, a, k, s); };
    const sfx = G.audio.sfx.bind(G.audio); G.audio.sfx = (k, o) => { if (/^step_|punch/.test(k)) STEPS.push([performance.now(), k]); return sfx(k, o); };
    const f = () => { const q = performance.now(), m = G.r.info.programs.length; F.push([q, q - t, m - n]); t = q; n = m; requestAnimationFrame(f); }; requestAnimationFrame(f);
    window.foe = () => { const P = G.player, p = window.P0 = G.peds.list.filter(p => p.c?._avatar && p.st !== 'fall' && p !== window.P0).sort((a, b) => a.dist - b.dist)[0]; if (!p) return 0; P.yaw = G.cy; p.x = P.x + Math.sin(P.yaw) * 1.5; p.z = P.z + Math.cos(P.yaw) * 1.5; p.st = 'walk'; p.path = null; p.seed = 6; return 1; };
    return `fight clips ${Object.keys(G.me._avatar.anims.clips).filter(k => k.includes('fg_')).length}`;
  }));
  const worst = async (label, from) => console.log(await E(([l, from]) => { const a = F.filter(v => v[0] - v[1] >= from), b = [...a].sort((x, y) => y[1] - x[1]); return `${l}: longest ${b.slice(0, 4).map(v => Math.round(v[1]) + (v[2] ? `(+${v[2]} shaders)` : '')).join(' ')} ms, middle ${b[b.length >> 1][1].toFixed(1)}, over 34 ms ${b.filter(v => v[1] > 34).length} of ${a.length}`; }, [label, from]));
  const until = async (f, a, ms = 4000) => { try { await page.waitForFunction(f, a, { timeout: ms, polling: 'raf' }); return true; } catch { return false; } }, key = (k, v) => E(([k, v]) => { G.keys[k] = v; }, [k, v]);

  // the fight
  if (!await E(() => foe())) console.log('nobody about'); await wait(900); // the Hit button is only there when somebody is near
  const box = phone && await page.evaluate(() => { const r = document.querySelector('[data-k="Hit"]')?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }); if (phone) console.log('Hit button', box ? box.map(Math.round).join(' ') : 'MISSING');
  const hit = () => box ? page.touchscreen.tap(...box) : page.mouse.click(680, 380), blow = async () => { const n = await E(() => HITS.length); await hit(); return until(n => HITS.length > n, n, 1500); };
  if (!await E(() => foe())) console.log('nobody about'); await wait(300); let t0 = await now(); for (let i = 0; i < 6; i++) { await blow(); await wait(220); } await wait(900); await worst('fight', t0);
  await E(() => { G.player.hp = 100; foe(); }); await wait(300); for (let i = 0; i < 4; i++) { await blow(); await shot(`fight-${pre}${i}`); await wait(260); } await wait(1300); await shot(`fight-${pre}end`);
  console.log(await E(() => `blows ${HITS.map(h => h[1] + ':' + h[2] + (h[3] ? '(blocked)' : '')).join(' ')}; other one ${P0.st} ${P0.fi?.mode || ''}, you hp ${G.player.hp.toFixed(0)}; blow sounds ${STEPS.filter(s => s[1] === 'punch').length}`));

  // into the car and out again
  await E(() => { G.player.hp = 100; G.dial.god = true; for (const p of G.peds.list) if (p.st === 'fight') { p.st = 'walk'; p.fi = null; } const c = window.C = G.deliverCar('m5'); c.keep = true; const P = G.player; c.x = P.x + 4; c.z = P.z + 2; c.vx = c.vz = 0; c.sync?.(0); }); await wait(5000);
  for (const pics of [0, 1]) {
    t0 = await now(); await E(() => G.getIn(C)); if (pics) for (const p of [.12, .3, .52, .66, .86]) { if (await until(p => !G.entry.mine || G.entry.mine.p >= p, p)) await shot(`enter-${pre}${Math.round(p * 100)}`); } else { await until(() => !G.entry.mine, 0, 8000); console.log(`in after ${((await now() - t0) / 1000).toFixed(1)} s`); await worst('getting in', t0); }
    await until(() => !G.entry.mine, 0, 8000); await wait(700); if (pics) await shot(`enter-${pre}in`); t0 = await now(); await E(() => G.exit()); if (pics) for (const p of [.6, .3]) { if (await until(p => !G.entry.mine || G.entry.mine.p <= p, p)) /* on the way out p runs down */ await shot(`enter-${pre}out${Math.round(p * 100)}`); } else { await until(() => !G.entry.mine, 0, 8000); console.log(`out after ${((await now() - t0) / 1000).toFixed(1)} s`); await worst('getting out', t0); } await until(() => !G.entry.mine, 0, 8000); await wait(500);
  }

  // first person on foot, and the sound of the steps
  await E(() => { G.camMode = 2; G.cp = .05; STEPS.length = 0; }); await wait(600); t0 = await now(); await key('KeyW', 1); await wait(2500); await key('ShiftLeft', 1); await wait(2500); await key('KeyW', 0); await key('KeyS', 1); await wait(1500); await key('KeyS', 0); await key('ShiftLeft', 0); await worst('first person, walk, run, back', t0);
  console.log(await E(() => { const L = STEPS.filter(s => s[1] !== 'punch'), g = L.slice(1).map((s, i) => s[0] - L[i][0]); return `${L.length} steps: ${[...new Set(L.map(s => s[1]))].join(' ')}, ${Math.round(Math.min(...g))} to ${Math.round(Math.max(...g))} ms apart`; }));
  await shot(`fp-${pre}stand`); await E(() => { G.cp = 1.1; }); await wait(400); await shot(`fp-${pre}down`); await E(() => { G.cp = .7; G.cy += Math.PI; }); await key('KeyW', 1); await wait(1200); await shot(`fp-${pre}walk`); await E(() => { G.cp = .12; }); await key('ShiftLeft', 1); await wait(1200); for (const i of [0, 1, 2]) { await wait(130); await shot(`fp-${pre}run${i}`); } await key('KeyW', 0); await key('ShiftLeft', 0);
  await E(() => { G.camMode = 0; }); await wait(600); await shot(`tp-${pre}after`); console.log(await E(() => `head back on: ${G.me._avatar.lod0.filter(m => m.visible).map(m => m.geometry.drawRange.count).join(' ')}`));
};
