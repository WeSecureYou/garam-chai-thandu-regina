// A fist fight in the real game: real clicks (or the Hit button on a phone), one picture on the contact frame of each
// blow, and the longest frames while it lasts. usage, like stops.mjs:
//   sh studio/mac.sh env DPR=1 QL=med node ~/.t3/garam-tools/speed/play.mjs <dir> <abs path of this file> d|l
export default async ({ page, E, wait, shot }) => {
  await wait(9000); // the fight clips come behind the walks
  const ready = await E(() => {
    G.dial.fed = true; G.dial.god = false; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; const P = G.player, L = G.peds.list.filter(p => p.c?._avatar && p.st !== 'fall').sort((a, b) => a.dist - b.dist), p = window.P0 = L[0]; if (!p) return 'nobody about';
    p.x = P.x + Math.sin(P.yaw) * 1.5; p.z = P.z + Math.cos(P.yaw) * 1.5; p.st = 'walk'; p.path = null; p.seed = 6; G.cy = P.yaw;
    let t = performance.now(), n = G.r.info.programs.length; window.F = []; window.HITS = []; const take = G.fight.take.bind(G.fight); G.fight.take = (f, a, k, s) => { HITS.push([G.time, f === P.fi ? 'you' : 'they', k, !!s]); return take(f, a, k, s); };
    const f = () => { const q = performance.now(), m = G.r.info.programs.length; F.push([q - t, m - n]); t = q; n = m; requestAnimationFrame(f); }; requestAnimationFrame(f);
    return `clips ${Object.keys(P.fi ? {} : G.me._avatar.anims.clips).filter(k => k.includes('fg_')).length}`;
  });
  console.log('ready:', ready);
  const phone = await E(() => !!document.querySelector('[data-k="Hit"]') && matchMedia('(pointer: coarse)').matches), box = phone && await page.evaluate(() => { const r = document.querySelector('[data-k="Hit"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; });
  if (phone) console.log('Hit button', box.map(Math.round).join(' '));
  const hit = () => phone ? page.touchscreen.tap(box[0], box[1]) : page.mouse.click(680, 380);
  for (let i = 0; i < 9; i++) { const n = await E(() => HITS.length); await hit(); try { await page.waitForFunction(n => HITS.length > n, n, { timeout: 1500, polling: 'raf' }); } catch { /* missed */ } if (i < 7) await shot('fight-' + (phone ? 'phone-' : '') + i); await wait(260); }
  await wait(1500); await shot('fight-' + (phone ? 'phone-' : '') + 'end');
  console.log(await E(() => { const b = F.map(v => v[0]).sort((a, c) => c - a), sh = F.reduce((q, v) => q + Math.max(0, v[1]), 0); return `blows ${HITS.map(h => h[1] + ':' + h[2] + (h[3] ? '(blocked)' : '')).join(' ')}\nother: ${P0.st} ${P0.fi?.mode} hp ${P0.fi?.hp.toFixed(0)}, you hp ${G.player.hp.toFixed(0)}\nlongest frames ${b.slice(0, 5).map(Math.round).join(' ')} ms, middle ${b[b.length >> 1].toFixed(1)} ms of ${b.length}, new shaders ${sh}`; }));
};
