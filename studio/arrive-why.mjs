// Which frame is long when you arrive at the lake, and what is in it: every draw, upload, shader link and update is timed.
// usage: TAG=new QL=low sh studio/mac.sh node <play-wk.mjs> <dist> studio/arrive-why.mjs d
export default async ({ E }) => {
  const L = { x: -164.45, z: 1168.2, ux: -.0653, uz: .9979 };
  const out = await E(async L => {
    const r = G.r, gl = r.getContext(), F = []; let c = null; const seen = new Set(), add = (k, t) => { if (c && t > .25) { const o = c.w[k] ||= [0, 0]; o[0] += t; o[1]++; } };
    const wrap = (o, k, n = k) => { const f = o[k]; if (typeof f !== 'function') return; o[k] = function (...a) { const t = performance.now(), q = f.apply(this, a); add(typeof n === 'function' ? n(...a) : n, performance.now() - t); return q; }; };
    for (const k of ['linkProgram', 'compileShader', 'getProgramParameter', 'getProgramInfoLog', 'getShaderParameter', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'bufferData', 'bufferSubData', 'generateMipmap', 'readPixels', 'finish', 'getError', 'getActiveUniform', 'drawElementsInstanced', 'drawElements']) wrap(gl, k, 'gl.' + k);
    // a mesh's first draw is where a driver builds its pipeline
    { const f = r.renderBufferDirect; r.renderBufferDirect = function (cam, sc, geo, mat, obj, grp) { const t = performance.now(); f.call(this, cam, sc, geo, mat, obj, grp); const d = performance.now() - t, k = obj.uuid + mat.uuid; if (!seen.has(k)) { seen.add(k); if (c) c.first++; if (c && /lake|under|water|shore/.test(obj.name || '')) c.lake.push(obj.name + ' ' + d.toFixed(1)); } add('draw ' + (obj.name || obj.parent?.name || obj.type) + '/' + (mat.name || mat.type), d); }; }
    const names = ['water', 'traffic', 'streets', 'city', 'peds', 'sky', 'stalls', 'fx', 'props', 'multi', 'skylife', 'life', 'audio', 'comp', 'pieces', 'street']; for (const n of names) if (G[n]?.update) wrap(G[n], 'update', 'upd ' + n); if (G.comp?.render) wrap(G.comp, 'render', 'comp.render'); wrap(r, 'render', 'render'); if (G.water?.lake?.field) wrap(G.water.lake.field, 'follow', 'lake field'); if (G.water?.nearestShore) wrap(G.water, 'nearestShore', 'nearestShore'); if (G.audio?.setWater) wrap(G.audio, 'setWater', 'setWater');
    const fr = G.frame.bind(G); G.frame = dt => { const i = r.info, b = [i.programs.length, i.memory.geometries, i.memory.textures]; c = { w: {}, first: 0, lake: [], cpu: 0 }; const t = performance.now(); fr(dt); c.cpu = performance.now() - t; c.d = [i.programs.length - b[0], i.memory.geometries - b[1], i.memory.textures - b[2]]; c.last = 1; F.cur = c; };
    G.dial.god = true; G.missions.cur = null; G.set.season = 'summer'; G.seasons(true); G.sky.force('sunny'); G.sky.time = 13.5; G.player.x = L.x - L.ux * 5; G.player.z = L.z - L.uz * 5; G.player.yaw = G.cy = Math.atan2(L.ux, L.uz);
    await new Promise(ok => { let t = performance.now(); const t0 = t, f = () => { const q = performance.now(); F.push({ at: q - t0, ms: q - t, c: F.cur }); F.cur = null; t = q; G.cy = Math.atan2(-.0653, .9979) + Math.sin((q - t0) / 1500) * .7; q - t0 < 5000 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
    const top = [...F].sort((a, b) => b.ms - a.ms).slice(0, 7).map(q => `  at ${q.at.toFixed(0)} ms: ${q.ms.toFixed(0)} ms, cpu ${q.c?.cpu.toFixed(0)}, +prog/geo/tex ${q.c?.d}, first draws ${q.c?.first} ${q.c?.lake.join(', ')} | ` + Object.entries(q.c?.w || {}).sort((a, b) => b[1][0] - a[1][0]).slice(0, 9).map(([k, [t, n]]) => `${k} ${t.toFixed(1)}x${n}`).join('; '));
    const lake = F.filter(q => q.c?.lake.length).map(q => `  lake first drawn at ${q.at.toFixed(0)} ms, that frame ${q.ms.toFixed(0)}: ${q.c.lake.join(', ')}`);
    return [...top, ...lake].join('\n');
  }, L);
  console.log('ARRIVE', process.env.TAG + '\n' + out);
};
