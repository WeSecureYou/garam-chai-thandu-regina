// People who answer what you really said. The talking itself happens in /api/talk; this file gathers what is going on
// in the game right now, and steps aside for the written conversations whenever the service cannot answer.
import { wintertime, wintry, fit } from './lines.js';
import { now, SEASONS } from './season.js';
import { WEATHER } from './sky.js';
import { pick } from './actors.js';

const FRIEND = {
  brother: 'The player’s real older brother, 23, lives with him. Works at Cornwall Centre. Teases the player nonstop, secretly looks after the player, always quotes Mum.',
  planner: 'Roommate, 25, the organiser of the flat. Works at City Hall. Keeps the rent spreadsheet and the chore list, cooks well, hates mess and late rent.',
  gym: 'Roommate, 26, gym and car fanatic. Works at a warehouse. Talks in reps, protein and horsepower, loud and loyal.',
  coder: 'Roommate, 24, computer science student and night owl. Codes, follows cricket scores, runs on midnight chai, dry jokes.',
};
const MOOD = ['busy and a bit tired', 'in a great mood', 'worried about something small at work', 'hungry', 'full of gossip', 'bored and wants to talk', 'excited about a plan for the weekend', 'annoyed by the traffic today'];
const cut = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);

export class Brain {
  constructor(G) { this.G = G; this.off = 0; this.seen = []; }
  get up() { return performance.now() > this.off && navigator.onLine !== false && this.G.set.live !== false; }
  // something the people you talk to could bring up
  did(en) { const L = this.seen, t = performance.now(); if (L.at(-1)?.en === en) { L.at(-1).t = t; return; } L.push({ en, t }); if (L.length > 5) L.shift(); }
  facts(o) {
    const G = this.G, S = G.sky, w = S.w, P = G.player, h = S.time, t = performance.now(), W = WEATHER[S.kind], n = {};
    n.talking = o.via === 'video' ? 'on a video call' : o.via === 'call' ? 'on the phone' : o.via === 'text' ? 'by text message' : G.inside ? 'face to face, indoors' : 'face to face on the street';
    n.time = `${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; n.season = SEASONS[now.id]?.en || now.id; n.weather = `${W?.en || S.kind}, ${Math.round(w.temp)} C`; n.ground = now.snowy ? 'snow on the ground' : now.id === 'summer' ? 'dry and green, trees full of leaves' : 'no snow';
    n.player_is = P.car ? `driving a ${P.car.spec.en || 'car'}` : P.ride ? 'riding along in a car' : 'on foot'; const st = G.hud.cache.street; if (st && !G.inside) n.near = cut(String(st).replace(/<[^>]*>/g, ' '), 60);
    if (P.hp < 45) n.player_looks = 'hurt'; else if (G.life.s.hunger < 25) n.player_looks = 'very hungry'; if (G.police.stars) n.police = 'the police are chasing the player right now';
    const L = this.seen.filter(q => t - q.t < 36e4).map(q => `${q.en} (${t - q.t < 6e4 ? 'just now' : Math.round((t - q.t) / 6e4) + ' min ago'})`); if (L.length) n.just_happened = L;
    return { ...n, ...o.now };
  }
  friend(f) { return { who: FRIEND[f.id] || 'Roommate of the player.', now: { you_are: f.join ? 'walking around with the player' : { sleep: 'just woken up by this', home: 'at home', work: 'at work', gym: 'at the gym', uni: 'on campus', food: 'getting food', drive: 'on the way somewhere', out: 'out dancing garba' }[f.act] || 'at home', bond: (b => b < 28 ? 'annoyed with the player' : b > 70 ? 'very close' : 'good friends')(this.G.friends.bond(f)) } }; }
  person(c, p) { const l = p?.c?.look, r = this.G.talks.rel(c.id); p && (p.moodAi ??= pick(MOOD)); return { who: `${c.role.en}${l ? `, ${l.gender === 'f' ? 'woman' : 'man'}, about ${l.age}` : ''}, Gujarati, lives in Regina, met by chance.`, now: { you_feel: p?.moodAi || pick(MOOD), bond: r.b < -5 ? 'dislikes the player from before' : r.n ? 'has met the player before' : 'stranger' } }; }
  // null when there is no answer, so the caller can use what is written in the game
  async ask(o) {
    // asking for the computer's own voices starts five programs on a Mac, so not before somebody actually talks
    if (!this.voices) { this.voices = 1; try { speechSynthesis.getVoices(); } catch { /* no reading voices */ } }
    if (!this.up) return null; const C = new AbortController(), T = setTimeout(() => C.abort(), 13000);
    try {
      const r = await fetch('/api/talk', { method: 'POST', signal: C.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ who: o.who, now: this.facts(o), before: o.before, turn: o.turn, last: o.last, talk: o.talk }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); this.off = performance.now() + Math.min(900, j.wait || (r.status === 404 || r.status === 403 ? 900 : 40)) * 1000; return null; }
      const d = await r.json(), bad = l => !l || wintry(l) && !wintertime(this.G); if (d.say && bad(d.say)) return null; d.a = (d.a || []).filter(q => !bad(q)); return d;
    } catch { this.off = performance.now() + 15000; return null; } finally { clearTimeout(T); }
  }
  static note(talk) { return talk.slice(-4).map(q => q.me !== undefined ? `player: ${cut(q.me, 130)}` : `you: ${cut(q.you, 130)}`); }
}
export { cut, fit };
