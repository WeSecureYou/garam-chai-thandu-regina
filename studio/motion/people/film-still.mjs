// People filming, texting and calling, as grey stills in plain node: does the thing they look at sit in the hand?
// usage: node studio/motion/people/film-still.mjs <out.png> [film|text|call]
import { person, Still, THREE } from './still.mjs';
const [out = 'film.png', state = 'film'] = process.argv.slice(2), ids = process.env.IDS?.split(',') || ['m_dhruvil', 'f_hetal'], T = [.7, 2, 5, 8, 11.5], C = 260, H = 400, S = new Still(C * T.length * 2, H * ids.length);
for (const [row, id] of ids.entries()) {
  const { av, group } = await person(id); let t = 0;
  for (const [i, at] of T.entries()) {
    for (; t < at; t += 1 / 30) { group.updateMatrixWorld(true); av.update(1 / 30, { speed: 0, state }); } group.updateMatrixWorld(true);
    const p = n => av.bones.get(n).getWorldPosition(new THREE.Vector3()), r = p('Bip01_R_Hand'), l = p('Bip01_L_Hand'), h = p('Bip01_Head'), f = v => v.toArray().map(q => q.toFixed(2)).join(' ');
    console.log(id, at, 'right', f(r), '| left', f(l), '| head', f(h));
    for (const [k, angle] of [[0, 0], [1, 90]]) S.draw(group, [(i * 2 + k) * C, row * H, C, H], { angle, span: 1.15, at: [0, 1.35, 0], floor: false });
  }
}
S.save(out);
