// The sound of the player's own feet: one real step each time the drawn foot comes down, left and right, by the ground
// under it. feet.js says when (av.touch: 1 left, 2 right; 4 and 8 the same for a small step on the spot).
import { SZ } from './season.js';

const { hypot, min, max, random } = Math;
export class Footsteps {
  constructor(G) { this.G = G; this.last = [-9, -9]; this.air = false; this.beat = 0; }
  ground(x, z) {
    const G = this.G; if (G.inside) return 'step_tile'; const k = G.surface(x, z).k; if (k === 'water') return 'splash'; if (k === 'ice') return 'step_ice';
    const q = G.roads.near(x, z, null), paved = q && q.d < q.e.w / 2 + 2.6; if (SZ.sno.value > .4) return paved ? 'step_ice' : 'step_snow'; // on the street the snow is trodden hard
    return paved ? 'step_concrete' : 'step_grass';
  }
  step(foot, gain, land) {
    const G = this.G, P = G.player, now = G.time; if (G.demo || now - this.last[foot] < .2 || now - max(...this.last) < .09) return; this.last[foot] = now;
    const E = G.entry?.mine, g = G.me.group, p = E ? E.group.localToWorld(g.position.clone()) : P, name = this.ground(p.x, p.z), v = hypot(P.vx, P.vz);
    G.audio.sfx(name, { x: p.x, z: p.z, vx: E ? 1 : P.vx, vz: E ? 0 : P.vz, foot, intensity: name === 'splash' ? undefined : gain, rag: land ? {} : undefined });
    const wet = name === 'splash'; if (wet || v > 4 && !G.inside && SZ.sno.value > .4) { const r = () => random() * 1.2 - .6; G.fx.emit(p.x, .05, p.z, r(), .6, r(), .22, .5, .3, wet ? 4 : 0, 2); }
    if (!G.inside && !wet && SZ.sno.value > .08 && G.snowTracks?.active && !E) {
      const av = G.me?._avatar, pf = av?.feet?.f?.[foot];
      if (pf?.on) G.snowTracks.footprint(pf.x - Math.sin(pf.yaw) * .08, pf.z - Math.cos(pf.yaw) * .08, pf.yaw, foot, land ? 1.0 : min(1, .68 + gain * .22));
      else { const sd = (foot === 0 ? -1 : 1) * .12, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw); G.snowTracks.footprint(p.x + cs * sd, p.z - sn * sd, P.yaw, foot, land ? 1.0 : min(1, .68 + gain * .22)); }
    }
  }
  update() {
    const G = this.G, P = G.player, av = G.me?._avatar, t = av?.touch || 0; if (av) av.touch = 0; if ((P.car || P.ride) && !G.entry?.mine || P.rag || G.dying) return;
    const up = P.y > (P.fy || 0) + .06; if (up) { this.air = true; return; } if (this.air) { this.air = false; this.step(0, 1, true); return; }
    const v = hypot(P.vx, P.vz), gain = min(1.35, .62 + v * .16);
    if (av && !av.feet && v > .3) { const b = av.phase < .5 ? 0 : 1; if (b !== this.beat) { this.beat = b; this.step(b, gain); } return; } // too far off for exact feet: by the clip's own clock
    for (const f of [0, 1]) if (t & 1 << f) this.step(f, gain); else if (t & 4 << f) this.step(f, .34);
  }
}
