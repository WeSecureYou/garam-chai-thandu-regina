// A real fight between two bodies in plain node: the game's own Fights, avatars and feet, no browser.
// Prints for every blow how far the fist was from the other one's face or ribs on the contact frame, whether sound and
// hurt came on that same frame, and how much the standing feet slid. usage: node studio/motion/people/fight-test.mjs [out.png] [blow blow ...]
import { THREE, Still } from './still.mjs';
import { world } from './fight-world.mjs';
const { NAMES } = await import('../../../src/fight.js'), { BLOWS } = await import('../../../src/fightdata.js');
const [out, ...list] = process.argv.slice(2), blows = list.length ? list : NAMES, W = 210, H = 230, N = 9, S = out && new Still(W * N, H * blows.length), slides = [], hits = [];
const bone = (q, n) => q.av.bones.get('Bip01_' + n).getWorldPosition(new THREE.Vector3());
function feet(q, was, sum) { for (const [i, s] of ['L', 'R'].entries()) { const t = bone(q, s + '_Toe0'), low = t.y < .04; if (low && was[i]) sum.push(Math.hypot(t.x - was[i].x, t.z - was[i].z)); was[i] = low ? t : null; } }
for (const [r, k] of blows.entries()) {
  const w = await world(+(process.env.GAP || 1.5)), { G, p, a, b, log } = w; for (let i = 0; i < 50; i++) w.step(); const F = G.fight.me; F.over = 3; for (let i = 0; i < 30; i++) w.step();
  F.foe = G.fight.ped(p); if (G.fight.short(F, k) > .24) { F.pend = k; F.pendT = .9; } else F.start(k); const m = BLOWS[k], shots = [.02, m.hit * .5, m.hit * .85, 'hit', .06, .14, .28, .5, .85]; let n = 0, at = null; const wa = [], wb = [], sa = [], sb = [];
  const draw = c => { if (S) { S.draw(w.scene, [c * W, r * H, W, H], { at: [0, .95, G.player.z + .45], tint: c === 3 ? [225, 165, 120] : undefined, angle: 90 }); } };
  for (let i = 0; i < 150; i++) {
    const before = log.length; w.step(); feet(a, wa, sa); feet(b, wb, sb);
    if (!at && F.done) { at = G.time; const L = m.limb[0], tip = bone(a, L + (m.limb[1] === 'h' ? '_Hand' : '_Foot')), t = bone(b, m.aim === 'head' ? 'Head' : 'Spine1'), d = tip.distanceTo(t); hits.push({ k, gap: d, d: Math.hypot(G.player.x - p.x, G.player.z - p.z), same: log.length > before && log.at(-1)[1] === G.time, hp: p.fi.hp, tip: tip.y }); draw(3); n = 4; }
    else if (n < 3 && F.clip === k && F.t >= shots[n]) draw(n++); else if (at && n < N && G.time - at >= shots[n]) draw(n++);
  }
  const mm = x => (x.length ? Math.max(...x) * 100 : 0).toFixed(1), tot = x => (x.reduce((q, y) => q + y, 0) * 100).toFixed(0), h = hits.at(-1); console.log(k.padEnd(6), h?.k === k ? `lands at ${h.d.toFixed(2)} m, wrist or ankle ${(h.gap * 100).toFixed(0)} cm from the ${m.aim === 'head' ? 'head joint' : 'spine'} at ${h.tip.toFixed(2)} m, sound on that frame ${h.same ? 'yes' : 'NO'}, hp ${h.hp.toFixed(0)}, then ${p.rag ? 'down' : p.st + ' ' + p.fi.mode}` : 'NEVER LANDED', `| feet on the floor moved: striker ${tot(sa)} cm (worst frame ${mm(sa)}), other ${tot(sb)} cm (${mm(sb)})`);
}
if (S) S.save(out);
