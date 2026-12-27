// Side-view strip for play.mjs: a slow walker, a walker and a jogger each set off, take three steps and stop, with the
// foot gap, hip drop and slide measured in the running game printed on every picture. usage:
//   sh studio/mac.sh env OUT=<file.jpg> QL=high node ~/.t3/garam-tools/speed/play.mjs <abs dist> <abs path of this file> d
import fs from 'node:fs';
export default async ({ page, E, wait }) => {
  await E(async () => {
    G.dial.god = G.dial.fed = true; G.dial.stop = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; G.scenes.t = 1e9;
    G.set.season = 'summer'; G.seasons(1); G.sky.force('sunny'); G.sky.time = 13;
    let best; for (const e of G.M.edges) { if (e.c !== 3 || e.len < 90 || e.p.length !== 4) continue; const d = Math.hypot(e.p[0], e.p[1]); if (!best || d < best.d) best = { e, d }; }
    const p = best.e.p, dx = p[2] - p[0], dz = p[3] - p[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, nx = -uz, nz = ux, o = Math.min(1.6, best.e.w / 2 - 1);
    window.W = { ux, uz, nx, nz, x: p[0] + ux * 30 + nx * o, z: p[1] + uz * 30 + nz * o, yaw: Math.atan2(ux, uz) };
    G.peds.update = () => {}; for (let i = G.peds.list.length - 1; i >= 0; i--) G.peds.remove(i);
    G.traffic.update = () => {}; for (const c of G.traffic.cars) { c.x = c.z = 1e5; c.v.group.position.set(1e5, 0, 1e5); }
    document.head.insertAdjacentHTML('beforeend', '<style>body>*:not(canvas){opacity:0!important}</style>');
    const old = G.takeChar(null, 138, q => (q.age || 32) > 60 && !q.top?.police); G.scene.add(old.group); await old._avatarReady;
    const av = old._avatar; av.style = { stoop: .12, chin: .05, wide: 0, glance: 0, walk: 'slow', sp: .85, arms: 'swing' }; av.gait = 'slow'; if (av.prop) { av.prop.removeFromParent(); av.prop = null; }
    old.group.userData.lod = 0; old.group.visible = false; window.OLD = { c: old, x: 0, z: 0, vx: 0, vz: 0, sp: 0 };
    const cam = G.camera.bind(G);
    window.WHO = null;
    G.camera = dt => {
      cam(dt); G.cy = W.yaw; if (!WHO) return;
      if (WHO === 'old') { // driven the way people in the street are: the speed eases in and out
        const k = 1 - Math.exp(-dt * 4.5); OLD.vx += (W.ux * OLD.sp - OLD.vx) * k; OLD.vz += (W.uz * OLD.sp - OLD.vz) * k; OLD.x += OLD.vx * dt; OLD.z += OLD.vz * dt;
        const v = Math.hypot(OLD.vx, OLD.vz); OLD.c.group.position.set(OLD.x, 0, OLD.z); OLD.c.group.rotation.set(0, W.yaw, 0); OLD.c.update(dt, { speed: v, state: v > .12 ? 'walk' : 'idle' });
      }
      const g = (WHO === 'old' ? OLD.c : G.me).group.position;
      G.cam.position.set(g.x - W.nx * 4.6, 1.05, g.z - W.nz * 4.6); G.cam.lookAt(g.x, .88, g.z); if (G.cam.fov !== 30) { G.cam.fov = 30; G.cam.updateProjectionMatrix(); }
    };
  });
  await wait(2000);
  const data = await E(async () => {
    const CW = 340, CH = 460, sheet = document.createElement('canvas'); sheet.width = CW * 5; sheet.height = CH * 3; const X = sheet.getContext('2d');
    const view = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const sleep = s => new Promise(r => setTimeout(r, s * 1000)), frame = () => new Promise(r => requestAnimationFrame(r));
    const out = [];
    for (const [row, [name, who, push]] of [['slow walker 0.85 m/s', 'old', .85], ['walk 1.4 m/s', 'me', .54], ['jog 2.6 m/s', 'me', 1]].entries()) {
      const c = who === 'old' ? OLD.c : G.me, av = c._avatar, P = G.player;
      G.me.group.visible = who === 'me'; OLD.c.group.visible = who === 'old';
      if (who === 'old') { OLD.x = W.x; OLD.z = W.z; OLD.vx = OLD.vz = OLD.sp = 0; P.x = W.x + W.ux * 60; P.z = W.z + W.uz * 60; } else { P.x = W.x; P.z = W.z; P.vx = P.vz = 0; P.yaw = W.yaw; }
      const go = on => { if (who === 'old') OLD.sp = on ? push : 0; else { G._axes ||= G.axes; G.axes = on ? () => [0, push] : G._axes; } };
      window.WHO = who; await sleep(1.6); await frame();
      const at = n => { const e = av.bones.get('Bip01_' + n).matrixWorld.elements; return { x: e[12], y: e[13], z: e[14] }; };
      const read = () => ({ t: performance.now() / 1000, pel: at('Pelvis').y, f: ['L', 'R'].map(s => ({ toe: at(s + '_Toe0'), ank: at(s + '_Foot') })) });
      const r0 = read(), toe0 = Math.min(r0.f[0].toe.y, r0.f[1].toe.y), ank0 = Math.min(r0.f[0].ank.y, r0.f[1].ank.y), pel0 = r0.pel;
      let max = { gap: 0, hip: 0, slide: 0 }, all = { gap: 0, hip: 0, slide: 0 };
      const was = [{ x: 0, z: 0, d: 0, down: true, up: 0 }, { x: 0, z: 0, d: 0, down: true, up: 0 }]; r0.f.forEach((q, i) => Object.assign(was[i], q.toe && { x: q.toe.x, z: q.toe.z }));
      let col = 0, steps = 0, started = null, stopped = null, lastShot = 0;
      const shot = (label, r, gap, hip) => {
        const h = view.height * .92, w = h * CW / CH; X.drawImage(view, (view.width - w) / 2, (view.height - h) / 2, w, h, col * CW, row * CH, CW, CH);
        const lines = [`${name} · ${label}`, `feet apart ${(gap * 100).toFixed(0)} cm (max ${(max.gap * 100).toFixed(0)})`, `hip drop ${(max.hip * 100).toFixed(1)} cm · slide ${(max.slide * 100).toFixed(1)} cm`];
        X.fillStyle = 'rgba(12,16,22,.78)'; X.fillRect(col * CW + 6, row * CH + 6, CW - 12, 66); X.fillStyle = '#fff'; X.font = '600 17px system-ui'; lines.forEach((s, i) => X.fillText(s, col * CW + 14, row * CH + 27 + i * 20));
        out.push(`${lines.join(' | ')}`); max = { gap: 0, hip: 0, slide: 0 }; col++; lastShot = r.t;
      };
      go(true); started = performance.now() / 1000;
      while (col < 5) {
        await frame(); const r = read(); const [a, b] = r.f;
        const gap = Math.hypot(a.ank.x - b.ank.x, a.ank.z - b.ank.z), hip = pel0 - r.pel; max.gap = Math.max(max.gap, gap); max.hip = Math.max(max.hip, hip); all.gap = Math.max(all.gap, gap); all.hip = Math.max(all.hip, hip);
        let landed = false;
        for (let i = 0; i < 2; i++) {
          const q = r.f[i], w = was[i], down = q.toe.y - toe0 < .03 || q.ank.y - ank0 < .025;
          if (down) { if (w.down && q.toe.y - toe0 < .03) { w.d += Math.hypot(q.toe.x - w.x, q.toe.z - w.z); } else if (!w.down) { w.d = 0; if (w.up >= 2) landed = true; } max.slide = Math.max(max.slide, w.d); all.slide = Math.max(all.slide, w.d); w.up = 0; } else w.up++;
          w.down = down; w.x = q.toe.x; w.z = q.toe.z;
        }
        if (landed && col < 3 && r.t - lastShot > .15) { steps++; shot(col ? `step ${steps}` : 'first step', r, gap, hip); if (col === 3) { go(false); stopped = r.t; } }
        else if (col === 3 && r.t - stopped > .22) shot('stopping', r, gap, hip);
        else if (col === 4 && r.t - stopped > 1.4) shot('stood', r, gap, hip);
        if (r.t - started > 8) break;
      }
      go(false); out.push(`${name} WORST: feet apart ${(all.gap * 100).toFixed(0)} cm, hip drop ${(all.hip * 100).toFixed(1)} cm, slide ${(all.slide * 100).toFixed(1)} cm`);
    }
    return { url: sheet.toDataURL('image/jpeg', .86), out };
  });
  fs.writeFileSync(process.env.OUT, Buffer.from(data.url.split(',')[1], 'base64'));
  console.log(data.out.join('\n'));
};
