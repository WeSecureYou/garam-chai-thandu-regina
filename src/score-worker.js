// One mono sample per instrument. Pitch and articulation are set by the sequencer.
const rate = 24000, bank = {};
let seed = 793;
const noise = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2147483648 - 1);
function sample(name, seconds, synth) {
  const a = bank[name] = new Float32Array(rate * seconds);
  let low = 0;
  for (let i = 0; i < a.length; i++) {
    const t = i / rate, n = noise();
    low += .32 * (n - low);
    a[i] = synth(t, 2 * Math.PI * 110 * t, low, n - low) * Math.min(1, (seconds - t) * 32, t * 3500);
  }
}
const { sin, exp, tanh } = Math;
sample('nylon', 1.6, (t,x,n) => (.54*sin(x) + .32*sin(2.002*x)*exp(-4*t) + .19*sin(3.005*x)*exp(-7*t) + .24*n*exp(-75*t))*exp(-3*t));
sample('pizz', 1, (t,x,n) => (.6*sin(x + .22*sin(2*x)) + .24*sin(2*x) + .16*n*exp(-40*t))*exp(-6*t));
sample('sub', 1.4, (t,x) => tanh(1.5*sin(x + .38*exp(-12*t)*sin(x)) + .18*sin(2*x))*exp(-2.8*t));
sample('brass', 2, (t,x) => {
  const swell = Math.min(1,t*2.8)*exp(-1.5*t);
  return swell*(tanh(2.5*sin(x + .8*swell*sin(x))) + .52*sin(.994*x) + .32*sin(2.01*x));
});
sample('bell', 1, (t,x) => .6*sin(x + 1.1*exp(-14*t)*sin(1.48*x))*exp(-5*t));
sample('kick', .55, t => sin(2*Math.PI*(49*t + 2.15*(1-exp(-43*t))))*exp(-9*t));
sample('clap', .32, (t,x,n,h) => (.8*n+.28*h)*(t<.044 ? exp(-160*(t%.015)) : .65*exp(-17*(t-.044))));
sample('hat', .14, (t,x,n,h) => h*exp(-42*t));
sample('tick', .09, (t,x,n) => (n + .32*sin(12*x))*exp(-80*t));
sample('rise', .98, (t,x,n) => t*t*(.6*n + .18*sin(x*(1+t*.5))));
self.postMessage(bank, Object.values(bank).map(a => a.buffer));
