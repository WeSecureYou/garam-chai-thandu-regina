// Whole fights in plain node: the player clicks about twice a second at many different people, then two linked players.
// Prints how each one took it (fights, hands up, runs), blows landed both ways, blocks, falls and rises, and looks for
// anything that is not a number, a body inside another, or a foot under the floor. usage: node studio/motion/people/fight-modes.mjs [out.png]
import { THREE, Still } from './still.mjs';
import { world } from './fight-world.mjs';
const out = process.argv[2], S = out && new Still(210 * 9, 230 * 4), WHO = ['m_office', 'f_hetal', 'm_dhruvil'], say = [], sum = { fight: 0, up: 0, run: 0, down: 0 }, bad = [];
const V = () => new THREE.Vector3(), pos = (q, n) => q.av.bones.get('Bip01_' + n).getWorldPosition(V()), want = ['up', 'block', 'fall', 'rise'], rows = {};
for (let s = 0; s < 14; s++) {
  const age = [30, 24, 50, 64][s % 4], w = await world(1.4, WHO[s % 3], s * 37 + 5, { age, gender: s % 3 === 1 ? 'f' : 'm' }), { G, p, a, b, step, scene } = w, F0 = G.fight.me, seen = new Set(), c = { out: 0, got: 0, block: 0, slip: 0, fell: 0, me: 0 }; let next = .5, clip = null, near = 9, low = 9, was = 100, hp = 100, st = '', max = 0, rag = false, lp = null;
  for (let i = 0; i < 60 * 14; i++) {
    if (G.time > next && G.player.hp > 0) { if (p.st !== 'flee') G.fight.press(); next = G.time + .35 + (i * 7919 % 100) / 220; } if (G.player.hp <= 0) G.player.hp = 100;
    step(); const f = p.fi; if (f?.mode) seen.add(f.mode); if (p.st === 'flee' && st === 'fight') seen.add('run'); if (p.st === 'fall' && st !== 'fall') c.fell++; if (G.player.rag && !rag) c.me++; rag = !!G.player.rag; if (f && f.hp < hp) c.out++; hp = f?.hp ?? 100; if (G.player.hp < was) c.got++; was = G.player.hp; if (f && f.clip !== clip) { if (/block/.test(f.clip)) c.block++; if (f.clip === 'slip') c.slip++; } clip = f?.clip;
    for (const q of [a, b]) { const h = pos(q, 'Head'); if (![h.x, h.y, h.z].every(Number.isFinite)) bad.push(`${s} not a number at ${G.time.toFixed(2)}`); }
    if (bad.length > 4) break; if (!rag && p.st !== 'fall') { near = Math.min(near, Math.hypot(p.x - G.player.x, p.z - G.player.z)); for (const q of [a, b]) for (const n of ['L_Toe0', 'R_Toe0']) low = Math.min(low, pos(q, n).y); } const hh = pos(b, 'Head'); if (lp && p.st === 'fight' && st === 'fight') max = Math.max(max, hh.distanceTo(lp)); lp = hh; st = p.st;
    const now = f?.up > .3 ? 'up' : /block/.test(f?.clip) ? 'block' : p.st === 'fall' ? 'fall' : G.player.rag ? 'rise' : null; if (S && now && (rows[now]?.s ?? s) === s) { const r = rows[now] ||= { s, n: 0, t: 0 }, gap = { up: .3, block: .07, fall: .32, rise: .32 }[now]; if (r.n < 9 && G.time >= r.t) { S.draw(scene, [r.n * 210, want.indexOf(now) * 230, 210, 230], { at: [0, .95, (G.player.z + p.z) / 2], angle: 90, span: 2.4 }); r.n++; r.t = G.time + gap; } }
  }
  for (const m of ['fight', 'up', 'run']) if (seen.has(m)) sum[m]++; if (c.fell) sum.down++;
  say.push(`${String(s).padStart(2)} ${WHO[s % 3].padEnd(9)} age ${age}: ${[...seen].join(' > ').padEnd(24)} landed ${c.out}, taken ${c.got}, blocks ${c.block}, slips ${c.slip}, they fell ${c.fell}, you fell ${c.me}, ends ${p.st}, closest ${near.toFixed(2)} m, lowest toe ${(low * 100).toFixed(1)} cm, head moved at most ${(max * 100).toFixed(0)} cm in a frame`);
}
console.log(say.join('\n')); console.log('of 14:', sum, bad.length ? 'BROKEN ' + bad.slice(0, 4).join('; ') : 'nothing broken');
if (S) S.save(out);
// two players: what one sends arrives at the other 80 ms later
const A = await world(9), B = await world(9), mail = [], link = (me, other, id, oid) => { const G = me.G; const o = { c: G.peds.list[0].c, x: 0, z: 1.2, yaw: Math.PI, d: { v: 0, s: 11 }, dist: 1 }; G.peds.list.length = 0; G.multi = { on: true, others: new Map([[oid, o]]), tell: (t, d, to) => mail.push([other.G.time + .08, other.G, id, { ...d, t }]) }; me.o = o; };
link(A, B, 'A', 'B'); link(B, A, 'B', 'A'); let n = { A: 0, B: 0, ft: 0, fh: 0, fr: 0 }, h = [100, 100];
for (let i = 0; i < 60 * 12; i++) {
  if (i % 31 === 0) A.G.fight.press(); if (i % 47 === 20) B.G.fight.press();
  for (const [me, he] of [[A, B], [B, A]]) { me.o.x = -he.G.player.x; me.o.z = 1.2 - he.G.player.z; me.o.yaw = he.G.player.yaw + Math.PI; me.o.b = he.G.player.rag; }
  for (const me of [A, B]) { me.step(); me.G.fight.net(me.o, 1 / 60); } for (let j = mail.length; j--;) if (mail[j][0] <= mail[j][1].time) { const [, G, id, d] = mail.splice(j, 1)[0]; n[d.t]++; if (Number.isFinite(d.y)) d.y += Math.PI; if (d.t === 'fr') G.fight.seen(id, d); else G.fight.got(id, d); }
  [A, B].forEach((m, k) => { const v = m.G.player.hp; if (v < h[k]) n['AB'[k]]++; h[k] = v; if (v < 20) h[k] = m.G.player.hp = 100; if (!Number.isFinite(m.G.player.x)) throw Error('not a number'); });
}
console.log('two players, 12 s: A was hurt', n.A, 'times, B', n.B, '| messages: blow started', n.ft, ', landed', n.fh, ', shown to others', n.fr);
