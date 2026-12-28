// The raw fight clips on a real body, eight moments each. usage: node studio/motion/people/fight-sheet.mjs <out.png> [clip clip ...]
import { THREE, CLIPS, META, person, Still } from './still.mjs';
const [out, ...only] = process.argv.slice(2), names = only.length ? only.map(n => 'm_fg_' + n) : Object.keys(CLIPS).filter(n => n.startsWith('m_fg_')), N = 8, W = 190, H = 230, S = new Still(W * N, H * names.length);
const { av, scene } = await person();
for (const [r, n] of names.entries()) {
  const mx = new THREE.AnimationMixer(av.root), a = mx.clipAction(CLIPS[n]), m = META[n]; a.play();
  for (let i = 0; i < N; i++) { const t = m.hit !== undefined ? [0, m.hit * .5, m.hit * .8, m.hit, m.hit + .1, m.hit + .22, m.hit + .4, m.dur][i] : m.dur * i / (N - 1) * .999; mx.setTime(Math.min(t, m.dur * .999)); scene.updateMatrixWorld(true); S.draw(av.root, [i * W, r * H, W, H], { angle: +process.env.ANGLE || 90, at: [0, .92, .25], tint: i === 3 && m.hit !== undefined ? [225, 165, 120] : undefined }); }
  mx.stopAllAction(); mx.uncacheRoot(av.root);
}
S.save(out); console.log(names.join(' '));
