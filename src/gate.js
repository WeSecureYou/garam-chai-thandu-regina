// Things that appear while you drive (a shopfront, a car, a sign) may need a shader the graphics card has not built yet.
// Drawing them straight away stops the picture until it is built: 15 to 50 ms, felt as a jerk at speed. So a newcomer waits
// out of sight while its shaders are built in the background, usually a few frames, and then shows.
import { WebGLRenderTarget } from 'three';
export function gate(G) {
  const S = G.scene, r = G.r, add = S.add.bind(S), known = new WeakSet(); if (!r.extensions.get('KHR_parallel_shader_compile')) return;
  const rt = new WebGLRenderTarget(1, 1), kind = (m, o) => o.isInstancedMesh ? 1 : o.isSkinnedMesh ? 2 : 0;
  const seen = o => { for (const m of [].concat(o.material)) { const k = m.userData.gk ||= {}; if (!known.has(m) || !k[kind(m, o)]) return false; } return true; };
  const mark = o => { for (const m of [].concat(o.material)) { known.add(m); (m.userData.gk ||= {})[kind(m, o)] = 1; } };
  S.traverse(o => { if (o.material) mark(o); });
  S.add = (...L) => {
    add(...L); if (G.demo || G.inside || G.paused) return S;
    for (const g of L) {
      if (g.isLight || g === G.me?.group) continue; const wait = []; g.traverse(o => { if (o.material && o.layers.mask && !seen(o)) wait.push(o); }); if (!wait.length) continue;
      for (const o of wait) { mark(o); o.userData.lm = o.layers.mask; o.layers.mask = 0; } let done = 0;
      const show = () => { if (done) return; done = 1; for (const o of wait) { o.layers.mask = o.userData.lm; delete o.userData.lm; } };
      // the same kind of target the game draws into, or the card would build a different shader
      const was = r.getRenderTarget(); try { if (G.comp) r.setRenderTarget(rt); r.compileAsync(g, G.cam, S).then(show, show); } catch { show(); } finally { r.setRenderTarget(was); } setTimeout(show, 1500);
    }
    return S;
  };
}
