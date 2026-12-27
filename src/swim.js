// Swimming poses, laid over the standing clip bone by bone: treading water, crawl, and going down.
// Also wet clothes: darker and shinier after a swim, drying over a minute or two.
import { applyCharEuler } from './avatars.js';

const HIP = .95; // the hips above the feet of a standing person

// mode: mix of 'crawl' (0..1, how much the person is swimming along) and 'dive' (0..1, head down)
export function swimPose(c, x, hipY, z, yaw, t, crawl, dive, kick) {
  const g = c.group, av = c._avatar;
  const lean = .22 + crawl * 1.12 + dive * (2.25 - crawl * 1.34 - .22);
  const k = HIP * (av?.scale || 1), sn = Math.sin(lean) * k;
  g.rotation.set(lean, yaw, Math.sin(t * 3.4) * .26 * crawl * (1 - dive), 'YXZ');
  g.position.set(x - Math.sin(yaw) * sn, hipY - Math.cos(lean) * k, z - Math.cos(yaw) * sn);
  if (!av || av.root.userData.skipBones) return;
  const B = av.bones, R = av.root, turn = (n, a, b, d) => applyCharEuler(B.get('Bip01_' + n), R, a, b, d);
  const ph = t * 3.4, down = dive;
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const p = (ph + (side > 0 ? 0 : Math.PI)) % (Math.PI * 2);
    // crawl: the whole arm goes round, elbow high on the way forward
    const crawlArm = -p, recover = Math.max(0, Math.sin(p - Math.PI)) * crawl;
    // treading: arms out to the sides, sculling in small eights
    const scull = Math.sin(t * 4.1 + (side > 0 ? 0 : .6));
    // under water: a breast stroke, both arms together
    const br = (Math.sin(t * 2.6) + 1) / 2;
    const ax = (1 - down) * (crawl * crawlArm + (1 - crawl) * (-.75 + scull * .22)) + down * (-2.9 + br * 2.0);
    const az = side * ((1 - down) * (crawl * .22 + (1 - crawl) * (.75 + .28 * Math.cos(t * 4.1))) + down * (.15 + Math.sin(br * Math.PI) * .9));
    turn(s + '_UpperArm', ax, 0, az);
    turn(s + '_Forearm', -(1 - down) * (crawl * (.25 + recover * 1.3) + (1 - crawl) * (.65 + scull * .18)) - down * (1 - br) * .2, side * (1 - crawl) * scull * .3, 0);
    // legs: a quick flutter in the crawl, slow round kicks treading
    const f = Math.sin(t * (crawl > .5 || down > .5 ? 9 : 3.6) + (side > 0 ? 0 : Math.PI));
    turn(s + '_Thigh', f * (.20 + .14 * kick) * Math.max(crawl, down) - (1 - crawl) * (1 - down) * (.45 + f * .3), 0, side * (1 - crawl) * (1 - down) * .22);
    turn(s + '_Calf', (.18 + Math.max(0, -f) * .32) * Math.max(crawl, down) + (1 - crawl) * (1 - down) * (.85 + Math.cos(t * 3.6 + (side > 0 ? 0 : Math.PI)) * .35), 0, 0);
  }
  turn('Spine1', -(crawl * .12) * (1 - down), Math.sin(ph) * .16 * crawl, 0);
  // the head stays up to see and breathe
  turn('Neck', -lean * .38 * (1 - down), -Math.max(0, Math.sin(ph)) * .35 * crawl, 0);
  turn('Head', -lean * .34 * (1 - down), -Math.max(0, Math.sin(ph)) * .45 * crawl, 0);
}

// k: 0 dry .. 1 soaked. The person's own materials are copied once, so nobody else in the same coat gets wet.
export function soak(c, k) {
  if ((c.soak || 0) === k) return;
  if (!c._avatar) return;
  c.soak = k;
  c.group.traverse(o => {
    if (!o.isMesh) return;
    if (!o.userData.dry) {
      const own = m => { const n = m.clone(); n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; return n; };
      o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
      o.userData.dry = [].concat(o.material).map(m => [m.color?.clone(), m.roughness]);
    }
    [].concat(o.material).forEach((m, i) => { const [col, r] = o.userData.dry[i]; if (col) m.color.copy(col).multiplyScalar(1 - .42 * k); if (r !== undefined) m.roughness = r * (1 - .55 * k); });
  });
}
