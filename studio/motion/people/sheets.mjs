// Two pictures to judge by eye, for play.mjs: six walkers of different ages and moods from the side (three moments
// each), and the player knocked down and getting up, on the face and on the back, from the player's own camera. usage:
//   sh studio/mac.sh env OUT=<dir> QL=high node ~/.t3/garam-tools/speed/play.mjs <abs dist> <abs path of this file> d
import fs from 'node:fs';
import path from 'node:path';
export default async ({ page, E, wait }) => {
  await E(() => {
    G.dial.god = G.dial.fed = true; G.dial.stop = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; G.scenes.t = 1e9;
    G.set.season = 'summer'; G.seasons(1); G.sky.force('sunny'); G.sky.time = 13;
    let best; for (const e of G.M.edges) { if (e.c !== 3 || e.len < 90 || e.p.length !== 4) continue; const d = Math.hypot(e.p[0], e.p[1]); if (!best || d < best.d) best = { e, d }; }
    const p = best.e.p, dx = p[2] - p[0], dz = p[3] - p[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, nx = -uz, nz = ux, o = Math.min(1.6, best.e.w / 2 - 1);
    window.W = { ux, uz, nx, nz, x: p[0] + ux * 30 + nx * o, z: p[1] + uz * 30 + nz * o, yaw: Math.atan2(ux, uz) };
    G.peds.update = () => {}; for (let i = G.peds.list.length - 1; i >= 0; i--) G.peds.remove(i);
    G.traffic.update = () => {}; for (const c of G.traffic.cars) { c.x = c.z = 1e5; c.v.group.position.set(1e5, 0, 1e5); }
    document.head.insertAdjacentHTML('beforeend', '<style>body>*:not(canvas){opacity:0!important}</style>');
    const P = G.player; P.x = W.x - W.ux * 25; P.z = W.z - W.uz * 25; P.yaw = G.cy = W.yaw;
  });
  await wait(2000);
  const save = (name, url) => fs.writeFileSync(path.join(process.env.OUT, name), Buffer.from(url.split(',')[1], 'base64'));
  const walkers = await E(async () => {
    const kinds = [
      ['man 72, slow, hands behind', { walk: 'slow', sp: .85, stoop: .12, chin: .05, arms: 'behind' }, 72, 'm'],
      ['woman 66, heavy, with a bag', { walk: 'heavy', sp: .9, stoop: .18, chin: .1, arms: 'bag' }, 66, 'f'],
      ['man 22, quick', { walk: 'quick', sp: 1.7, stoop: -.02, chin: -.04, arms: 'swing' }, 22, 'm'],
      ['woman 24, on the phone', { walk: 'easy', sp: 1.05, stoop: .03, chin: .2, arms: 'phone' }, 24, 'f'],
      ['man 27, hands in pockets', { walk: 'easy', sp: 1.2, stoop: .09, chin: .14, arms: 'pockets' }, 27, 'm'],
      ['woman 36, proud, taking a call', { walk: 'proud', sp: 1.3, stoop: -.06, chin: -.07, arms: 'call' }, 36, 'f'],
    ];
    const view = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const CW = 320, CH = 440, sheet = document.createElement('canvas'); sheet.width = CW * 6; sheet.height = CH * 3; const X = sheet.getContext('2d');
    const sleep = s => new Promise(r => setTimeout(r, s * 1000)), frame = () => new Promise(r => requestAnimationFrame(r));
    let who = null; const cam = G.camera.bind(G);
    G.camera = dt => { cam(dt); if (!who) return; who.x += W.ux * who.sp * dt; who.z += W.uz * who.sp * dt; const g = who.c.group; g.position.set(who.x, 0, who.z); g.rotation.set(0, W.yaw, 0); who.c.update(dt, { speed: who.sp, state: 'walk' });
      G.cam.position.set(who.x - W.nx * 4.6, 1.05, who.z - W.nz * 4.6); G.cam.lookAt(who.x, .9, who.z); if (G.cam.fov !== 30) { G.cam.fov = 30; G.cam.updateProjectionMatrix(); } };
    let seed = 101;
    for (const [i, [label, style, age, sex]] of kinds.entries()) {
      const c = G.takeChar(null, seed += 37, l => Math.abs((l.age || 32) - age) < 9 && (l.gender || 'm') === sex && !l.top?.police); G.scene.add(c.group); await c._avatarReady;
      const av = c._avatar; av.style = { stoop: 0, chin: 0, wide: 0, glance: 0, ...style }; av.gait = style.walk; if (av.prop) { av.prop.removeFromParent(); av.prop = null; } c.group.userData.lod = 0;
      who = { c, sp: style.sp, x: W.x, z: W.z }; await sleep(1.8);
      for (let row = 0; row < 3; row++) {
        await sleep(.27); await frame(); const h = view.height * .92, w = h * CW / CH; X.drawImage(view, (view.width - w) / 2, (view.height - h) / 2, w, h, i * CW, row * CH, CW, CH);
        if (!row) { X.fillStyle = 'rgba(12,16,22,.78)'; X.fillRect(i * CW + 6, 6, CW - 12, 30); X.fillStyle = '#fff'; X.font = '600 16px system-ui'; X.fillText(label, i * CW + 14, 27); }
      }
      c.group.visible = false; who = null;
    }
    G.camera = cam; G.cam.fov = 0;
    return sheet.toDataURL('image/jpeg', .86);
  });
  save('walkers.jpg', walkers);
  const falls = await E(async () => {
    const view = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const CW = 360, CH = 300, sheet = document.createElement('canvas'); sheet.width = CW * 5; sheet.height = CH * 4; const X = sheet.getContext('2d');
    const sleep = s => new Promise(r => setTimeout(r, s * 1000)), frame = () => new Promise(r => requestAnimationFrame(r));
    const P = G.player, out = [];
    for (const [row, [name, dir]] of [['on the face', 1], ['on the back', -1]].entries()) {
      P.x = W.x; P.z = W.z; P.y = 0; P.vx = P.vz = 0; P.rag = null; P.st = 'idle'; P.hp = 100; P.yaw = W.yaw + Math.PI / 2; G.cy = W.yaw; G.cp = .22;
      await sleep(2.2);
      const fx = Math.sin(P.yaw) * dir, fz = Math.cos(P.yaw) * dir; G.peds.hurt(P, fx * 5, fz * 5);
      let n = 0, up = 0; const t0 = performance.now();
      const shot = label => { const h = view.height * .7, w = h * CW / CH, x = (n % 5) * CW, y = (row * 2 + (n / 5 | 0)) * CH; X.drawImage(view, (view.width - w) / 2, view.height * .27, w, h, x, y, CW, CH); X.fillStyle = 'rgba(12,16,22,.78)'; X.fillRect(x + 6, y + 6, 190, 28); X.fillStyle = '#fff'; X.font = '600 15px system-ui'; X.fillText(`${name} · ${label}`, x + 13, y + 25); n++; };
      const marks = [['falling', r => Math.abs(r.a) > .25], ['reaching out', r => Math.abs(r.a) > .8], ['landing', r => Math.abs(r.a) > 1.45], ['lying', r => r.down > .7], ...[.14, .32, .5, .68, .86].map(u => [`up ${Math.round(u * 100)}%`, r => r.up > u])];
      while (n < 10 && performance.now() - t0 < 12000) {
        await frame(); const r = P.rag;
        if (n < 9) { if (r && marks[n][1](r)) shot(marks[n][0]); }
        else if (!r) { up ||= performance.now(); if (performance.now() - up > 350) shot('standing'); }
      }
      out.push(`${name}: ${n} frames`);
    }
    return { url: sheet.toDataURL('image/jpeg', .86), out };
  });
  save('falls.jpg', falls.url);
  console.log(falls.out.join(' · '));
};
