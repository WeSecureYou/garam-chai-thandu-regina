// A knocked-down body: hands go out to break the fall, it lies and rolls on whatever is touching the ground, then
// pushes up, gets a knee under itself and stands. Nothing floats and nothing sinks: whatever part is lowest rests on the floor.
import * as THREE from 'three';
import { applyCharEuler } from './avatars.js';

const { min, max, abs, sin, cos, PI } = Math;
const sm = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// getting up, key by key: how far through, body pitch, back, head, then each side's arm (pitch, out), elbow, thigh and knee
//                 u     pitch  back  head   armL       elbL  armR       elbR  thighL calfL thighR calfR
const FRONT = [
  [0, 1.57, 0, -.35, [-2.5, .5], -1.5, [-2.5, .5], -1.5, 0, .15, -.1, .35],     // flat, hands by the shoulders
  [.28, 1.2, -.35, -.3, [-1.35, .25], -.15, [-1.35, .25], -.15, -.15, .45, -.3, .9], // arms straight, chest off the ground
  [.55, .42, .3, -.25, [-.75, .12], -.55, [-.45, .2], -.35, -1.75, 1.75, -.35, 1.75], // one knee down, one foot planted
  [.8, .42, .25, -.2, [-.35, .12], -.5, [-.2, .15], -.35, -1.05, 1.25, -.55, 1.0], // driving up off the front leg
  [1, 0, 0, 0, [0, 0], 0, [0, 0], 0, 0, 0, 0, 0],
];
const BACK = [
  [0, -1.57, 0, .25, [.1, .7], -.2, [.05, .75], -.2, -.25, .35, -.1, .2],
  [.3, -.55, .75, .2, [.75, .35], -.15, [.55, .4], -.3, -1.15, 1.45, -.85, 1.2], // sat up on one hand
  [.55, .3, .45, -.15, [-.5, .2], -.4, [.25, .35], -.3, -1.75, 2.1, -1.55, 1.95], // over the feet in a squat
  [.8, .3, .3, -.15, [-.35, .12], -.4, [-.25, .15], -.3, -.85, 1.15, -.7, 1.0],
  [1, 0, 0, 0, [0, 0], 0, [0, 0], 0, 0, 0, 0, 0],
];
const LOW = [['Head', .11], ['Pelvis', .12], ['Spine2', .13], ['L_Calf', .065], ['R_Calf', .065], ['L_Foot', .085], ['R_Foot', .085], ['L_Toe0', .03], ['R_Toe0', .03]];
const P = new THREE.Vector3(), G = new THREE.Vector3(), T = new THREE.Vector3(), E = new THREE.Vector3(), Q = new THREE.Quaternion();

export function fallPose(av, rag, group) {
  const B = av.bones, root = av.root, u = rag.up, front = rag.a > 0, lying = sm(.2, 1.35, abs(rag.a));
  const set = (n, x, y = 0, z = 0) => applyCharEuler(B.get('Bip01_' + n), root, x, y, z);
  const wild = (q) => sin(rag.t * (5.2 + q * 1.7) + q * 2.1) * rag.e * (1 - sm(0, .15, u));
  let pitch = rag.a, roll = rag.roll * abs(sin(rag.a)) * (1 - sm(0, .12, u));
  if (u <= 0) {
    // going down: the hands reach for the ground on the side being fallen to, the knees give, the chin tucks or lifts
    const brace = sm(.08, .55, abs(rag.a)) * (1 - sm(1.25, 1.57, abs(rag.a))), flat = sm(1.3, 1.57, abs(rag.a));
    set('Spine1', wild(1) * .3 + (front ? -.12 : .3) * brace, wild(2) * .25, wild(3) * .15);
    set('Head', wild(4) * .3 + (front ? -.35 : .3) * lying * (front ? 1 : 1 - flat * .85), wild(5) * .35 + .45 * flat);
    for (const [s, sg, q] of [['L', 1, 6], ['R', -1, 9]]) {
      const reach = front ? -1.75 : .9; // forwards under the chest, or back behind the hips
      set(`${s}_UpperArm`, wild(q) * .8 + reach * brace + (front ? -2.3 : .15) * flat * (sg > 0 ? 1 : .35), 0, sg * ((front ? .25 : .4) * brace + (.6 + wild(q + 1) * .4) * flat));
      set(`${s}_Forearm`, -(front ? .45 : .25) * brace - abs(wild(8)) * .7 - (sg > 0 ? 1.2 : .35) * flat * (front ? 1 : .3), 0, 0);
      const bent = sg > 0 ? 1 : .35; // one leg folds more than the other
      // flat on the face the thighs lie straight and a shin may kick up; on the back a knee stands up with its heel down
      set(`${s}_Thigh`, wild(q - 1) * .5 - .55 * brace * bent + (front ? .02 : -.6) * flat * bent, 0, sg * .14 * flat);
      set(`${s}_Calf`, abs(wild(q - 3)) * .7 + 1.0 * brace * bent + (front ? .55 * bent : .2 + .95 * bent) * flat, 0, 0);
    }
  } else {
    const T = front ? FRONT : BACK; let i = 0; while (i < T.length - 2 && u > T[i + 1][0]) i++;
    const a = T[i], b = T[i + 1], f = sm(a[0], b[0], u), from = sm(0, .14, u);
    // the first moments carry on from however it was lying
    const lie = [rag.a, 0, (front ? -.35 : .3), [front ? -2.3 : .15, .6], front ? -1.2 : -.25, [front ? -.8 : .15, .6], front ? -.35 : -.25, front ? .02 : -.6, front ? .55 : 1.15, front ? .01 : -.21, front ? .2 : .53];
    const val = (j, c) => { const x = c === undefined ? a[j] : a[j][c], y = c === undefined ? b[j] : b[j][c], k = x + (y - x) * f, z = c === undefined ? lie[j - 1] : lie[j - 1][c]; return z + (k - z) * from; };
    pitch = val(1); set('Spine1', val(2) * .65); set('Spine2', val(2) * .45); set('Head', val(3));
    for (const [s, sg, arm, el, th, cf] of [['L', 1, 4, 5, 8, 9], ['R', -1, 6, 7, 10, 11]]) {
      set(`${s}_UpperArm`, val(arm, 0), 0, sg * val(arm, 1)); set(`${s}_Forearm`, val(el)); set(`${s}_Thigh`, val(th), 0, sg * .08 * (1 - f)); set(`${s}_Calf`, val(cf));
    }
  }
  root.rotation.x = pitch; root.rotation.y = roll;
  const h0 = .93 * av.scale; root.position.set(0, 0, -h0 * sin(pitch) * .55);
  // rest the lowest part on the floor
  root.updateWorldMatrix(true, true); group.getWorldPosition(G); let low = Infinity;
  for (const [n, r] of LOW) { const b = B.get('Bip01_' + n); if (b) low = min(low, b.getWorldPosition(P).y - G.y - r * av.scale); }
  if (low < Infinity) root.position.y = -low * sm(0, .5, abs(pitch) + sm(0, .1, u));
  if (u > .9) root.position.y *= 1 - sm(.9, 1, u);
  // hands go on the floor, never through it: flat or pushing up they stay planted, elbows out to the sides
  root.updateWorldMatrix(true, true); group.getWorldQuaternion(Q);
  const planted = lying * (u <= 0 ? 1 : 1 - sm(front ? .4 : .3, front ? .55 : .45, u));
  for (const [s, sg] of [['L', 1], ['R', -1]]) {
    const hand = B.get(`Bip01_${s}_Hand`); if (!hand) continue; hand.getWorldPosition(T);
    const floor = G.y + .035 * av.scale, y = max(floor, T.y + (floor - T.y) * planted * sm(.9, 1.35, abs(pitch)));
    if (abs(y - T.y) < .005) continue;
    T.y = y; av.ik(s, T, E.set(sg, .5, 0).applyQuaternion(Q));
  }
}
