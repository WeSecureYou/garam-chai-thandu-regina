// Read-only view of the job. The puzzle clock continues while the world is paused.
export class Soundtrack {
  constructor(G) { this.G = G; }
  update() {
    const G = this.G, s = G.life.s, h = s.heist, I = G.inside, vault = I?.kind === 'vault';
    const job = G.missions.cur?.m.id, stars = G.police.stars, r = G.race.on;
    const now = performance.now(), car = G.player.car, p = car || G.player;
    if (h !== this.plan) {
      this.plan = h;
      this.target = h && G.shops.find('Khajano Vault Co.');
      this.intro = now + 12000;
      this.arrived = false;
    }
    const near = h && h.prep >= 2 && (vault || (!I && this.target && Math.hypot(p.x-this.target.x,p.z-this.target.z)<32));
    if (near && !this.arrived) { this.arrived = true; G.moment('arrival',this.target); }
    const open = vault && !!I.job, alarm = vault && !!h && stars >= 2;
    if (alarm && !this.alarm) G.moment('alarm');
    if (open && !this.open) G.moment('vault');
    if (stars && !this.stars && !vault && !G.dying) G.moment('wanted');
    this.alarm = alarm; this.open = open; this.stars = stars;
    const escaping = job === 'getaway';
    if (escaping && !this.escaping) { this.vehicle = null; G.moment('getaway'); }
    if (escaping && car && !this.vehicle) { this.vehicle = car; G.moment('getaway',car); }
    if (this.escaping && !escaping && !stars && !G.dying && s.dirty >= this.dirty) {
      G.moment('escaped', s.dirty-this.dirty);
      this.victory = now + 4200;
    }
    this.dirty = s.dirty; this.escaping = escaping;
    let state, priority = true;
    if (r?.me) {
      if (r !== this.race) { G.moment('grid'); this.finish = this.last = false; this.rankAt = 0; }
      const left = r.L.len-r.me.d, laps = r.C.free || (r.C.loop && r.C.laps) || 1;
      if (!r.hold && left < Math.max(15,Math.abs(r.me.c.speed)*1.3) && !this.finish) {
        this.finish = true; G.moment('finish');
      }
      if (!this.last && laps>1 && left <= r.L.len/laps) { this.last = true; G.audio.cue('lap'); }
      if (now >= this.rankAt) {
        this.rankAt = now + 250;
        this.trailing = G.race.rank().indexOf(r.me)>0;
      }
      state = r.hold ? 'grid' : this.last ? 'last' : r.me.c.speed > (this.trailing ? 14 : 28) ? 'boost' : 'race';
    } else if (escaping || vault && I.after) state = 'getaway';
    else if (this.victory > now) state = 'win';
    else if (vault && h) {
      const S = G.crimes.shared;
      if (alarm || open && S && !S.q) state = 'loud';
      else if (open) state = S && (S.taken.size >= S.n/2 || S.end-G.time < 15) ? 'breach' : 'drill';
      else if (G.crimes.busy) {
        const step = G.hud.sheet?.querySelector('.dev .stat b')?.textContent;
        state = parseInt(step)>1 ? 'breach' : 'drill';
      } else state = 'quiet';
    } else if (near || h && (job === 'prep' || this.intro > now || h.prep>=2 && G.waypoint && this.target && G.waypoint.x===this.target.x)) state = 'plan';
    else { priority = false; state = stars ? 'heat'+Math.min(5,stars) : G.mood==='win' ? 'win' : 'calm'; }
    this.race = r?.me ? r : null;
    if (state !== G.audio.musicStateName || G.audio.priority !== priority) {
      G.audio.musicState(state,priority);
      G.tube.vol();
    }
  }
}
