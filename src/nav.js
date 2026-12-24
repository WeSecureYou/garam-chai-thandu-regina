// Turn-by-turn directions: what to do next, how far, which street, minutes left, and a new route when you leave the old one.
import { X } from './lifeui.js';
import { esc } from './hud.js';
import { angd } from './actors.js';
const PACE = [13, 11.5, 10, 7.5, 6], K = { l: ['ડાબે વળો', 'Turn left', -90], r: ['જમણે વળો', 'Turn right', 90], sl: ['સહેજ ડાબે', 'Bear left', -40], sr: ['સહેજ જમણે', 'Bear right', 40], u: ['યુ-ટર્ન લો', 'Make a U-turn', 180], end: ['પહોંચી ગયા', 'Your stop', 0] };
const ARROW = a => `<svg viewBox="0 0 48 48" aria-hidden="true">${a === 'end' ? '<path d="M24 5a13 13 0 0 0-13 13c0 9.500 13 24 13 24s13-14.500 13-24A13 13 0 0 0 24 5zm0 18.500a5.500 5.500 0 1 1 0-11 5.500 5.500 0 0 1 0 11z" fill="currentColor"/>' : a === 'u' ? '<path d="M14 42V20a9 9 0 0 1 18 0v14m-8-7 8 8 8-8" fill="none" stroke="currentColor" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>' : a === 'go' ? '<path d="M24 42V8M12 19 24 7l12 12" fill="none" stroke="currentColor" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>' : `<g transform="${a[a.length - 1] === 'l' ? 'translate(48 0) scale(-1 1)' : ''}">${a.length > 1 ? '<path d="M18 42V28l14-15M19 11h14v14" fill="none" stroke="currentColor" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M14 42V24q0-7 7-7h17M28 6l11 11-11 11" fill="none" stroke="currentColor" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>'}</g>`}</svg>`;
export const dist = m => m < 950 ? { gu: `${Math.max(10, Math.round(m / 10) * 10)} મી`, en: `${Math.max(10, Math.round(m / 10) * 10)} m` } : { gu: `${(m / 1000).toFixed(1)} કિમી`, en: `${(m / 1000).toFixed(1)} km` };
export const mins = s => { const n = Math.max(1, Math.round(s / 60)); return X(`${n} મિનિટ`, `${n} min`); };
// adds running distance and the list of turns to a route from the router
export function guide(M, R) {
  const p = R.pts, n = p.length / 2, D = R.d = new Float32Array(n); for (let i = 1; i < n; i++) D[i] = D[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); R.len = D[n - 1] || 0; R.i = 0; R.steps = []; const at = d => { let i = 1; while (i < n - 1 && D[i] < d) i++; const t = Math.max(0, Math.min(1, (d - D[i - 1]) / (D[i] - D[i - 1] || 1))); return [p[i * 2 - 2] + (p[i * 2] - p[i * 2 - 2]) * t, p[i * 2 - 1] + (p[i * 2 + 1] - p[i * 2 - 1]) * t]; }, head = (a, b) => { const q = at(Math.max(0, a)), r = at(Math.min(R.len, b)); return Math.atan2(r[0] - q[0], r[1] - q[1]); };
  let d = 0, time = 0; const L = R.legs || [], name = i => { for (let k = i, s = 0; k < L.length && s < 90; s += Math.abs(L[k].b - L[k].a), k++) if (L[k].e.n >= 0) return M.names[L[k].e.n]; return ''; }; R.start = name(0);
  for (let i = 0; i < L.length; i++) { const l = Math.abs(L[i].b - L[i].a); d += l; time += l / PACE[Math.min(4, L[i].e.c)] + 2.2; if (i === L.length - 1) break; const node = L[i].dir > 0 ? L[i].e.b : L[i].e.a; if (M.adj[node].length < 3) continue; const a = angd(head(d - 17, d - 3), head(d + 3, d + 17)), m = Math.abs(a); if (m < .5) continue; const k = m > 2.5 ? 'u' : m < .95 ? (a > 0 ? 'sl' : 'sr') : a > 0 ? 'l' : 'r', q = R.steps.at(-1); if (q && d - q.d < 26 && q.k === k && (k === 'l' || k === 'r')) { q.k = 'u'; q.n = name(i + 1); continue; } R.steps.push({ d, k, n: name(i + 1) }); }
  R.steps.push({ d: R.len, k: 'end', n: '' }); R.time = time; return R;
}
// nearest place on the route, looking mostly ahead of where we were
export function track(R, x, z) { const p = R.pts, n = p.length / 2; let b = 1e9, bi = R.i, bt = 0; for (let i = Math.max(0, R.i - 3); i < Math.min(n - 1, R.i + 60); i++) { const ax = p[i * 2], az = p[i * 2 + 1], dx = p[i * 2 + 2] - ax, dz = p[i * 2 + 3] - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), q = Math.hypot(ax + dx * t - x, az + dz * t - z) + (i - R.i) * .02; if (q < b) { b = q; bi = i; bt = t; } } R.i = bi; R.at = R.d[bi] + (R.d[bi + 1] - R.d[bi] || 0) * bt; R.off = b; const o = R.pts.slice(bi * 2); if (o.length > 3) { o[0] += (o[2] - o[0]) * bt; o[1] += (o[3] - o[1]) * bt; } R.left = o; return R; }
export class Nav {
  constructor(G) { this.G = G; this.R = null; this.t = 0; this.re = 0; }
  update(dt, force) {
    const G = this.G, P = G.player, U = G.uber; this.t -= dt; this.re = Math.max(0, this.re - dt); if (this.t > 0 && !force && G.routeT > 0) return; const fresh = !(G.routeT > 0); this.t = .25; G.routeT = 1; const c = P.car || P.ride, me = c || G.pos(); if (G.race.on) return this.card('');
    if (U?.on) { const R = U.R; if (R) { track(R, U.c.x, U.c.z); G.route = { pts: R.left, len: R.len - R.at }; } else G.route = null; return this.card(U.on === 'ride' && R ? this.html(R, U.c) : ''); }
    const g = G.waypoint || G.missions.goal(); if (G.waypoint && Math.hypot(g.x - me.x, g.z - me.z) < (G.waypoint.r || 18)) { if (c) G.hud.note(X('પહોંચી ગયા!', 'You have arrived!'), 'ok'); G.waypoint = null; g.gone = 1; } if (!g || g.gone || Math.hypot(g.x - me.x, g.z - me.z) < 30) { this.R = G.route = null; return this.card(''); }
    let R = this.R; if (R) track(R, me.x, me.z); const moved = !R || fresh || Math.hypot(R.gx - g.x, R.gz - g.z) > 22, lost = R && R.off > (c ? 24 : 34); this.lost = lost ? (this.lost || 0) + 1 : 0;
    if (moved || this.lost > 3) { if (this.lost > 3 && !moved && c) { this.re = 1.6; } const q = G.router.route(me.x, me.z, g.x, g.z, !c, c && Math.abs(c.speed) > 1 ? c.yaw : undefined); this.lost = 0; if (!q) { this.R = G.route = null; return this.card(''); } R = this.R = guide(G.M, q); R.gx = g.x; R.gz = g.z; R.i = 0; track(R, me.x, me.z); }
    G.route = { pts: R.left, len: R.len - R.at }; this.card(P.car ? this.html(R, me) : '');
  }
  html(R, c) { const G = this.G, en = G.hud.lang() === 'en', b = o => esc(en ? o.en : o.gu); if (this.re) return `<i>${ARROW('u')}</i><div><b>${b(X('નવો રસ્તો શોધાય છે…', 'Rerouting…'))}</b><span>${b(X('વાંધો નહીં, ચલાવ્યે રાખો', 'No problem, keep driving'))}</span></div>`;
    const s = R.steps.find(s => s.d > R.at + 4) || R.steps.at(-1), d = s.d - R.at, k = K[s.k], left = R.len - R.at, t = R.time * left / Math.max(1, R.len), next = R.steps[R.steps.indexOf(s) + 1], far = d > 450 && s.k !== 'end', name = s.n || '', v = far && R.start; const say = s.k === 'end' ? X('સ્ટોપ આગળ છે', 'Your stop is ahead') : X(k[0], k[1]);
    return `<i>${ARROW(far ? 'go' : s.k)}</i><div><b>${b(dist(d))}</b><strong>${b(say)}</strong>${name ? `<span>${esc(name)}</span>` : ''}${!far && next && next.d - s.d < 90 && next.k !== 'end' ? `<span>${b(X(`પછી તરત ${K[next.k][0]}`, `Then ${K[next.k][1].toLowerCase()}`))}</span>` : ''}<em>${b(mins(t))} · ${b(dist(left))}</em></div>`; }
  // the same instruction as plain numbers and words, for the screen inside the car
  now() {
    const G = this.G, R = G.uber?.on ? G.uber.on === 'ride' ? G.uber.R : null : this.R; if (!R?.steps || !G.route || G.race.on) return null;
    const s = R.steps.find(s => s.d > R.at + 4) || R.steps.at(-1), k = K[s.k], d = s.d - R.at, far = d > 450 && s.k !== 'end', left = R.len - R.at;
    return { ang: far ? 0 : k[2], d: dist(d), say: far ? X('સીધા જાવ', 'Go straight') : X(k[0], k[1]), name: s.n || '', mins: mins(R.time * left / Math.max(1, R.len)), left: dist(left) };
  }
  card(h) { const G = this.G; if (h !== G.hud.cache.nav) { G.hud.put('nav', h); document.body.classList.toggle('nav', !!h); } }
}
