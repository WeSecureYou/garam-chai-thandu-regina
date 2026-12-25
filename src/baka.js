// Tiny in-game training simulation. One run is the existing 9,500 compute units.
// Keep the game's launch economy and use its clock (including shifts and sleep).
const PRE = 760, END = 1000;
const step = u => Math.floor(u.p * 10);
const lr = i => i <= PRE ? .0003 * (1 - .9 * i / PRE) : .00002;
const round = v => +v.toFixed(4);
export function trainHour(u, raw, units) {
  const start = step(u);
  // Old saves continue at their original percentage. Never fabricate a history.
  const run = u.run ||= { loss: [], reward: [], kwh: 0, start, value: 1.1 + 4.9 * Math.exp(-start / 185), policy: .08 };
  const hours = Math.min(1, (100 - u.p) * 95 / raw);
  u.p = Math.min(100, u.p + raw / 95);
  const kw = u.g * units.g.kw + u.h * units.h.kw + u.r * units.r.kw;
  const util = .98 - .06 * (step(u) / END) - (start >= PRE ? .11 : 0);
  run.use = Math.round(util * 100);
  run.heat = Math.round(26 + (u.site === 'bed' ? 57 : u.r ? 36 : 47) * util);
  run.kwh += kw * hours * util;
  for (let i = start + 1; i <= step(u); i++) {
    // One stochastic update per step. Subsample loss to bound save size, keep every RL episode.
    const noise = Math.random() + Math.random() - 1;
    if (i <= PRE) {
      run.value -= (run.value - 1.1) * 34 * lr(i);
      if (i % 4 === 0 || i === start + 1 && !run.loss.length) run.loss.push([i, round(run.value + noise * .17)]);
    } else {
      const reward = Math.min(1, Math.max(0, run.policy + noise * .24));
      run.policy += (1 - run.policy) * (.007 + reward * .012);
      run.reward.push([i - PRE, round(reward)]);
    }
  }
}
