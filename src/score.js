export function loadInstruments(kit) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./score-worker.js', import.meta.url), { type: 'module' });
    worker.onerror = e => { worker.terminate(); reject(e); };
    worker.onmessage = ({data}) => {
      worker.terminate();
      const bank = {};
      for (const [name, samples] of Object.entries(data)) {
        const b = kit.ctx.createBuffer(1, samples.length, 24000);
        b.copyToChannel(samples, 0);
        bank[name] = b;
      }
      kit.bank = bank;
      resolve();
    };
  });
}

// Short diffuse room, shared by the whole score. The kick bypasses its own duck.
export function channel(ctx, output) {
  const out = ctx.createGain(), music = ctx.createGain();
  music.connect(out); out.connect(output);
  for (const [delay, level] of [[.061,.13],[.103,.09],[.167,.065]]) {
    const d = ctx.createDelay(), send = ctx.createGain();
    d.delayTime.value = delay; send.gain.value = level;
    music.connect(d); d.connect(send); send.connect(out);
  }
  music.kick = out;
  return music;
}

function hit(kit, bus, time, name, volume, pitch = 45, length = 3) {
  if (!kit.bank) return;
  const {ctx, rand, bank} = kit, s = ctx.createBufferSource(), g = ctx.createGain();
  const kick = name === 'kick', t = time + (kick ? 0 : rand() * .012);
  s.buffer = bank[name]; s.playbackRate.value = 2 ** ((pitch - 45)/12);
  if (kick) {
    bus.gain.setTargetAtTime(.46,t,.005);
    bus.gain.setTargetAtTime(1,t+.04,.084);
  }
  g.gain.setValueAtTime(volume*(.88+.12*rand()), t);
  g.gain.setTargetAtTime(0,t+length*.7,length*.075);
  s.connect(g); g.connect(kick ? bus.kick : bus);
  s.start(t); s.stop(t+length);
}

export function sting(kit, bus, id) {
  const t = kit.ctx.currentTime + .012;
  const notes = {start:[45,52,57], passed:[50,57,62,66], escaped:[38,50,57,62,69],
    win:[45,52,57,61,64], lose:[52,48,45], busted:[46,45,38], wasted:[50,45,37],
    keys:[50,54,57,64], money:[64,69,73], lap:[45,57,64], go:[38,50,57]}[id];
  if (!notes) {
    if (id >= 1 && id <= 3) {
      hit(kit,bus,t,'rise',.19,46);
      hit(kit,bus,t,'pizz',.36,57-2*id);
      hit(kit,bus,t,'kick',.33);
    }
    return;
  }
  const down = ['lose','wasted','busted'].includes(id);
  if (id !== 'money') hit(kit,bus,t,'kick',.39,down ? 40 : 45);
  notes.forEach((n,i) => {
    const at = t+i*(down ? .23 : .073);
    hit(kit,bus,at,'nylon',.22,n);
    hit(kit,bus,at,'brass',.15,n-(down ? 5 : 0));
  });
}

// Four bars in D minor. Displaced treble answers against a descending bass.
function pattern(style, energy, bpm) {
  return {stepDur:15/bpm, level:.8, bars:16, schedule(kit,bus,t,step) {
    const i = step%16, bar = step>>4 & 3, race = style === 'race', cops = style === 'police';
    const bass = [38,34,36,33][bar], root = bass+12, e = energy;
    const play = (name,v,n,len) => hit(kit,bus,t,name,v,n,len);
    if (!race && !cops) {
      if (!(i%(e >= 2 ? 2 : 4))) play('tick',.17,i%4 ? 43 : 49);
      const fret = [[0,7,15,12,7,14,15,7],[0,12,16,7,12,19,16,7],
        [0,7,16,14,7,12,16,19],[0,7,13,16,12,7,16,13]][bar][i>>1];
      if ([0,6,12].includes(i) || e && !(i%2)) play('nylon',i%6 ? .145 : .21,root+fret,e===1 ? .16 : .65);
      if (i===0 || e && [3,10].includes(i)) play('pizz',.21,bass);
      if (!e) return;
    }
    if (race && [0,3,6,10,12,15].includes(i)) {
      play('bell',.135,root+[12,7,15,7,12,19][[0,3,6,10,12,15].indexOf(i)],.22);
    }
    if (i===0 || i===8 || (e>=2 && i===6) || (e>=3 && [4,12,14].includes(i))) play('kick',.37);
    if ([0,8].includes(i) || e>1 && [6,14].includes(i)) play('sub',.215,bass-12+(i===14 ? 12 : 0),.48);
    if ((race || e>=2) && i%8===4) play('clap',.235);
    if ((race || cops || e>=2) && (i%4===2 || e>=3 && i%2 || e>=4 && i>11)) play('hat',.091,45+i%3);
    if (cops && !(i%(e>2 ? 2 : 4))) play('pizz',.17,root+(i%4 ? 7 : 0));
    if (e>=3 && (i===0 || i===10)) {
      play('brass',.18,root); play('brass',.115,root+7);
    }
    if (e>=2 && bar===3 && i===12) play('rise',.16,53);
  }};
}
export const movements = {
  plan:pattern('job',0,96), quiet:pattern('job',1,96), drill:pattern('job',2,108),
  breach:pattern('job',3,116), loud:pattern('job',4,128), getaway:pattern('job',4,150),
  grid:pattern('race',1,120), race:pattern('race',2,136), boost:pattern('race',3,144), last:pattern('race',4,154),
  ...Object.fromEntries([1,2,3,4,5].map(n => ['heat'+n,pattern('police',n,104+n*9)]))
};
