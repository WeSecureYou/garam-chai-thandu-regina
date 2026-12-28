// Written by studio/motion/people/fight-clips.mjs. Seconds and metres: when a blow lands, with which limb, how far out and how high.
export const BLOWS = {
  guard: { dur: 1.567 },
  jab: { dur: 0.667, hit: 0.233, limb: 'Lh', aim: 'head', at: [0.023, 1.404, 0.872] },
  cross: { dur: 0.733, hit: 0.3, limb: 'Rh', aim: 'head', at: [-0.254, 1.428, 0.867] },
  hook: { dur: 1.167, hit: 0.4, limb: 'Lh', aim: 'head', at: [0.127, 1.361, 0.678] },
  rear: { dur: 1.467, hit: 0.433, limb: 'Rh', aim: 'head', at: [-0.126, 1.322, 0.698] },
  upper: { dur: 1.533, hit: 0.467, limb: 'Rh', aim: 'head', at: [0.03, 1.385, 0.555] },
  body: { dur: 1.6, hit: 0.467, limb: 'Rh', aim: 'body', at: [-0.129, 1.078, 0.714] },
  kick: { dur: 1.433, hit: 0.433, limb: 'Rf', aim: 'body', at: [-0.212, 0.93, 0.921] },
  high: { dur: 1.567, hit: 0.4, limb: 'Rf', aim: 'head', at: [-0.207, 1.188, 0.943] },
  push: { dur: 1.567, hit: 0.433, limb: 'Lf', aim: 'body', at: [-0.164, 1.283, 1.15] },
  block: { dur: 1.067 },
  block2: { dur: 1.133 },
  slip: { dur: 1.333 },
};
