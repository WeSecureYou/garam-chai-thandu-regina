import { LEAN } from './lean.js';
import { LITE } from './power.js';
import { boxOf, TILE } from './world.js';
// GPS routing (A* on the real street graph) and the round radar plus full city map.
const pt = (e, s) => { let i = 1; while (i < e.cum.length - 1 && e.cum[i] < s) i++; const t = (s - e.cum[i - 1]) / (e.cum[i] - e.cum[i - 1] || 1); return [e.p[i * 2 - 2] + (e.p[i * 2] - e.p[i * 2 - 2]) * t, e.p[i * 2 - 1] + (e.p[i * 2 + 1] - e.p[i * 2 - 1]) * t]; };
export class Router {
  constructor(M, roads) { this.M = M; this.roads = roads; const n = M.adj.length; this.g = new Float64Array(n); this.from = new Int32Array(n); this.via = new Array(n); this.stamp = new Int32Array(n); this.done = new Int32Array(n); this.run = 0; }
  near(x, z) { for (const R of [1, 3, 7]) { const q = this.roads.near(x, z, e => e.main, R); if (q) return q; } return null; }
  slice(e, a, b, out) { const f = b >= a, n = e.cum.length; out.push(...pt(e, a)); if (f) { for (let i = 0; i < n; i++) if (e.cum[i] > a && e.cum[i] < b) out.push(e.p[i * 2], e.p[i * 2 + 1]); } else for (let i = n - 1; i >= 0; i--) if (e.cum[i] < a && e.cum[i] > b) out.push(e.p[i * 2], e.p[i * 2 + 1]); out.push(...pt(e, b)); }
  route(x0, z0, x1, z1, free, yaw, shun) {
    const A = this.near(x0, z0), B = this.near(x1, z1); if (!A || !B) return null; const M = this.M, N = M.nodes; if (A.e === B.e && (free || !A.e.one || B.s >= A.s)) { const o = []; this.slice(A.e, A.s, B.s, o); return { pts: new Float32Array(o), len: Math.abs(B.s - A.s), legs: [{ e: A.e, dir: B.s >= A.s ? 1 : -1, a: A.s, b: B.s }] }; }
    const run = ++this.run, h = i => Math.hypot(N[i * 2] - B.x, N[i * 2 + 1] - B.z) * .82, heap = []; const push = (f, i) => { let k = heap.length; heap.push([f, i]); while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= f) break; heap[k] = heap[p]; k = p; } heap[k] = [f, i]; }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { let k = 0; const n = heap.length; for (;;) { let c = k * 2 + 1; if (c >= n) break; if (c + 1 < n && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[k] = heap[c]; k = c; } heap[k] = l; } return t; };
    const cost = [.84, .86, .93, 1.12], open = (i, g, f, e) => { if (this.stamp[i] === run && this.g[i] <= g) return; this.stamp[i] = run; this.g[i] = g; this.from[i] = f; this.via[i] = e; push(g + h(i), i); }; const ea = A.e, eb = B.e; let pf = 0, pb = 0; if (yaw !== undefined) { const u = pt(ea, Math.max(0, A.s - 2)), v = pt(ea, Math.min(ea.len, A.s + 2)), k = Math.sin(yaw) * (v[0] - u[0]) + Math.cos(yaw) * (v[1] - u[1]); if (k > .8) pb = 260; else if (k < -.8) pf = 260; } open(ea.b, (ea.len - A.s) * cost[ea.c] + pf, -1, null); if (free || !ea.one) open(ea.a, A.s * cost[ea.c] + pb, -1, null); let best = 1e18, end = -1;
    while (heap.length) { const [f, i] = pop(); if (f >= best) break; if (this.done[i] === run) continue; this.done[i] = run; const g = this.g[i]; if (i === eb.a) { const t = g + B.s * cost[eb.c]; if (t < best) { best = t; end = i; } } if (i === eb.b && (free || !eb.one)) { const t = g + (eb.len - B.s) * cost[eb.c]; if (t < best) { best = t; end = i; } } for (const e of M.adj[i]) { if (!e.main) continue; const more = shun && shun.includes(e) ? 700 : 4; if (e.a === i) open(e.b, g + e.len * cost[e.c] + more, i, e); if (e.b === i && (free || !e.one)) open(e.a, g + e.len * cost[e.c] + more, i, e); } }
    if (end < 0) return null; const ch = []; let i = end; while (this.via[i]) { ch.push([this.via[i], i]); i = this.from[i]; } const out = [], legs = [{ e: ea, dir: i === ea.b ? 1 : -1, a: A.s, b: i === ea.b ? ea.len : 0 }]; this.slice(ea, A.s, i === ea.b ? ea.len : 0, out); for (let k = ch.length - 1; k >= 0; k--) { const [e, to] = ch[k]; legs.push(e.b === to ? { e, dir: 1, a: 0, b: e.len } : { e, dir: -1, a: e.len, b: 0 }); e.b === to ? this.slice(e, 0, e.len, out) : this.slice(e, e.len, 0, out); } this.slice(eb, end === eb.a ? 0 : eb.len, B.s, out); legs.push({ e: eb, dir: end === eb.a ? 1 : -1, a: end === eb.a ? 0 : eb.len, b: B.s }); let len = 0; for (let k = 2; k < out.length; k += 2) len += Math.hypot(out[k] - out[k - 2], out[k + 1] - out[k - 1]); return { pts: new Float32Array(out), len, legs };
  }
}
// The same ink in the atlas, the dashboard and the radar. Resolve once, off the frame path.
export const ink = {};
function palette() {
  const css = getComputedStyle(document.documentElement);
  for (const k of ['g0','g1','g2','g3','t0','t1','t2','flare','cold','good','warn','bad','smoke','smoke-2','veil','veil-2','f'])
    ink[k] = css.getPropertyValue('--' + k).trim();
  return { bg: ink.g1, park: ink.g3, ice: ink.cold, b: ink.g3, r: [ink.t1, ink.t2, ink.t2, ink.t2, ink.g3] };
}
let COL;
const arrow = new Path2D('M0 -12 L9 9 L0 5 L-9 9 Z');
const pins = {
  mission: new Path2D('M0 -10 L10 0 L0 10 L-10 0Z M0 -3 L3 0 L0 3 L-3 0Z'),
  friend: new Path2D('M-4 -4a4 4 0 1 1 8 0a4 4 0 1 1 -8 0 M-7 8Q-7 1 0 1T7 8Z'),
  police: new Path2D('M-8 -6L0 -9L8 -6Q9 5 0 10Q-9 5 -8 -6Z M-4 -1L0 -3L4 -1V2L0 0L-4 2Z'),
  waypoint: new Path2D('M0 10Q-8 2 -8 -3A8 8 0 1 1 8 -3Q8 2 0 10Z M-3 -3a3 3 0 1 1 6 0a3 3 0 1 1 -6 0'),
  taxi: new Path2D('M-9 6V-1L-6 -7H6L9 -1V6H6V4H-6V6Z M-5 -5L-6 -2H6L5 -5Z'),
  chai: new Path2D('M-7 -4H5V-3H9V3H5L3 7H-5Z M5 -1V1H7V-1Z M-4 -6V-10H-2V-6Z M0 -6V-10H2V-6Z'),
  place: new Path2D('M-5 -5H5V5H-5Z'),
};
pins.food = pins.chai;
pins.target = pins.mission;
const pointer = new Path2D('M-4 0L0 -4L4 0Z');
const colorOf = k => k === 'friend' ? ink.good : k === 'police' ? ink.cold : k === 'mission' || k === 'target' ? ink.warn : k === 'waypoint' ? ink.flare : ink.t0;
export function icon(g, kind, x, y, size) {
  const mark = pins[kind] || pins.place;
  g.save(); g.translate(x, y); g.scale(size / 10, size / 10);
  g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = ink.g0; g.fillStyle = colorOf(kind);
  g.stroke(mark); g.fill(mark, 'evenodd'); g.restore();
}
export function playerMark(g, x, y, angle, scale) {
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(scale, scale);
  g.lineJoin = 'round'; g.strokeStyle = ink.g0; g.lineWidth = 5; g.stroke(arrow);
  g.strokeStyle = ink.t0; g.lineWidth = 2; g.stroke(arrow);
  g.fillStyle = ink.flare; g.fill(arrow); g.restore();
}
export class MapView {
  constructor(M) { COL ||= palette(); this.M = M; const [x0, z0, x1, z1] = M.bounds; this.b = [x0 - 150, z0 - 150, x1 + 150, z1 + 150]; this.base = this.paint(LITE ? .07 : LEAN ? .12 : .19); this.LS = LITE ? .3 : LEAN ? .42 : .62; }
  // sharp picture of the 2.4 km around you for the round radar; redrawn when you get near its edge
  local(x, z) { let L = this.loc; const N = 2400; if (L && Math.abs(x - L.x) < 480 && Math.abs(z - L.z) < 480) return L; const s = this.LS; if (!L) { L = this.loc = { c: document.createElement('canvas'), s }; L.c.width = L.c.height = Math.round(N * s); } L.x = x; L.z = z; L.x0 = x - N / 2; L.z0 = z - N / 2; const g = L.c.getContext('2d'); this.draw(g, -L.x0 * s, -L.z0 * s, s, [L.c.width, L.c.height]); return L; }
  // the next picture is drawn a little per frame while the old one is still in use
  ahead(x, z) { const N = 2400, L = this.loc, s = this.LS; if (!L) return; if (!this.nx) { if (Math.abs(x - L.x) < 300 && Math.abs(z - L.z) < 300) return; const c = this.spare || document.createElement('canvas'); c.width = c.height = Math.round(N * s); const n = this.nx = { c, s, x, z, x0: x - N / 2, z0: z - N / 2 }; n.it = this.steps(c.getContext('2d'), -n.x0 * s, -n.z0 * s, s, [c.width, c.height]); } const end = performance.now() + 1; let r; do r = this.nx.it.next(); while (!r.done && performance.now() < end); if (r.done) { this.spare = L.c; this.loc = this.nx; this.nx = null; } }
  paint(s) { const [x0, z0, x1, z1] = this.b, c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * s); c.height = Math.ceil((z1 - z0) * s); const g = c.getContext('2d'); this.draw(g, -x0 * s, -z0 * s, s, null); return { c, s }; }
  draw(...a) { for (const _ of this.steps(...a)); }
  *steps(g, ox, oy, s, clip) { const M = this.M, X = v => v * s + ox, Y = v => v * s + oy, vis = (x, z, r) => !clip || (X(x + r) > 0 && X(x - r) < clip[0] && Y(z + r) > 0 && Y(z - r) < clip[1]); g.fillStyle = COL.bg; g.fillRect(0, 0, clip ? clip[0] : g.canvas.width, clip ? clip[1] : g.canvas.height); const P = p => { g.moveTo(X(p[0]), Y(p[1])); for (let i = 2; i < p.length; i += 2) g.lineTo(X(p[i]), Y(p[i + 1])); };
    const see = o => { if (!clip) return true; const q = boxOf(o); return X(q[2]) > -20 && X(q[0]) < clip[0] + 20 && Y(q[3]) > -20 && Y(q[1]) < clip[1] + 20; };
    for (const [k, col] of [['p', COL.park], ['w', COL.ice]]) { g.globalAlpha = k === 'w' ? .34 : .9; g.fillStyle = col; g.beginPath(); for (const a of M.areas) if (a.k === k && see(a)) { P(a.p); g.closePath(); } g.fill(); } g.globalAlpha = 1; g.fillStyle = COL.b; g.beginPath(); let n = 0; if (clip && s > .3) yield* this.outer(X, Y, clip, P, g); if (clip || s > .3) for (const b of M.blds) if (b.k !== 1 || s > 1.2) if (vis(b.x, b.z, b.r)) { P(b.p); g.closePath(); if (++n % 120 === 0) { g.fill(); g.beginPath(); yield; } } g.fill(); g.lineCap = g.lineJoin = 'round'; for (const c of s < .3 ? [3, 2, 1, 0] : [4, 3, 2, 1, 0]) { g.globalAlpha = c > 2 ? .44 : c === 2 ? .63 : .92; g.strokeStyle = COL.r[c]; g.lineWidth = Math.max((s < .3 ? [2, 1.5, 1, .55, 0] : [2.6, 2.2, 1.7, 1.2, .5])[c], [13, 11, 8, 6.5, 3][c] * s * .8); g.beginPath(); for (const e of M.edges) if ((e.c === 5 ? 4 : e.c) === c && see(e)) { P(e.p); if (++n % 200 === 0) { g.stroke(); g.beginPath(); yield; } } g.stroke(); yield; } g.globalAlpha = 1; }
  // buildings of parts of town nobody has been to yet, straight from the packed list
  *outer(X, Y, clip, P, g) { let n = 0; const O = this.M.outer.b; for (const k in O) { const [i, j] = k.split(',').map(Number); if (X((i + 1) * TILE) < 0 || X(i * TILE) > clip[0] || Y((j + 1) * TILE) < 0 || Y(j * TILE) > clip[1]) continue; for (const b of O[k]) { if (b[0] === 1) continue; const a = b[4], p = []; let x = 0, z = 0; for (let n = 0; n < a.length; n += 2) { x += a[n]; z += a[n + 1]; p.push(x / 10, z / 10); } P(p); g.closePath(); if (++n % 120 === 0) { g.fill(); g.beginPath(); yield; } } } }
  line(g, pts, X, w) { g.lineCap = g.lineJoin = 'round'; for (const [c, k] of [[ink.g0, w + 3], [ink.flare, w]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); for (let i = 0; i < pts.length; i += 2) { const [a, b] = X(pts[i], pts[i + 1]); i ? g.lineTo(a, b) : g.moveTo(a, b); } g.stroke(); } }
  size(cv) { const d = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return d; }
  // The main loop samples nearby places at 16 Hz. Move the cached picture and markers
  // between samples from the HUD tick, without running another spatial query.
  drawMini(cv, sample) {
    this.sample = sample;
    if (!this.mini) this.attach(cv);
    if (!this.live) this.moveMini(sample, sample.yaw, sample.zoom, 0, 'en');
  }
  attach(cv) {
    this.mini = cv;
    this.xy = new Float32Array(128);
    this.observer = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      if (!w) return;
      this.d = Math.min(devicePixelRatio || 1, 2);
      const n = cv.width = cv.height = Math.round(w * this.d);
      const mask = this.mask ||= document.createElement('canvas');
      mask.width = mask.height = n;
      const g = mask.getContext('2d'), r = n / 2;
      const fade = g.createRadialGradient(r, r, 0, r, r, r);
      fade.addColorStop(0, ink.g0); fade.addColorStop(.48, ink.g0);
      fade.addColorStop(.68, ink['smoke-2']); fade.addColorStop(.88, ink['veil-2']);
      fade.addColorStop(1, 'transparent');
      g.fillStyle = fade; g.fillRect(0, 0, n, n);
      this.lastSample = this.northFont = null;
    });
    this.observer.observe(cv);
  }
  follow(G, dt, brake, reduce) {
    this.live = true;
    const q = this.sample;
    if (!q || !this.mask || G.inside) return;
    const car = G.player.car || (G.player.ride?.net && G.player.ride);
    const p = car || G.player, yaw = G.cy ?? q.yaw;
    const speed = car ? Math.min(1, Math.abs(car.speed) / 38) : 0;
    const zoom = car ? (168 + speed * 218) * (1 - .24 * brake) : 121;
    const lead = car ? (.08 + speed * .3) * (1 - .8 * brake) : 0;
    const snap = reduce || this.angle == null || Math.abs(p.x - this.px) + Math.abs(p.z - this.pz) > 120;
    const turn = yaw - (this.angle ?? yaw);
    const delta = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.angle = snap || !car || Math.abs(delta) > 1.4 ? yaw : this.angle + delta * (1 - Math.exp(-dt * 12));
    const k = snap ? 1 : 1 - Math.exp(-dt * (brake ? 13 : 7));
    this.zoom = (this.zoom ?? zoom) * (1 - k) + zoom * k;
    this.lead = (this.lead || 0) * (1 - k) + lead * k;
    // At driving zoom a metre can be less than half a canvas pixel. Accumulate
    // movement from the last paint, but always draw new markers and turns.
    const dx = p.x - this.px, dz = p.z - this.pz;
    const step = 1.5 * this.zoom / this.mini.width;
    const still = car ? dx*dx + dz*dz < step*step : Math.abs(dx) + Math.abs(dz) < .15;
    if (q === this.lastSample && still &&
      Math.abs(this.angle - this.lastAngle) < .002 && Math.abs(this.zoom - this.lastZoom) < .5 && Math.abs(this.lead - this.lastLead) < .002) {
      if (this.nx) this.ahead(p.x, p.z);
      return;
    }
    this.px = p.x; this.pz = p.z; this.lastSample = q;
    this.moveMini(p, this.lastAngle = this.angle, this.lastZoom = this.zoom, this.lastLead = this.lead, G.set.lang);
  }
  moveMini(p, yaw, zoom, lead, lang) {
    if (!this.mask) return;
    const { x, z } = p, { route, blips } = this.sample;
    const cv = this.mini, g = cv.getContext('2d'), n = cv.width, d = this.d;
    const r = n / 2, cy = r * (1 + lead), k = r / zoom, B = this.local(x, z);
    this.ahead(x, z);
    const a = yaw + Math.PI, cs = Math.cos(a), sn = Math.sin(a);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = ink.g1; g.fillRect(0, 0, n, n);
    g.setTransform(cs*k, sn*k, -sn*k, cs*k, r, cy);
    g.drawImage(B.c, B.x0-x, B.z0-z, B.c.width/B.s, B.c.height/B.s);
    if (route) {
      if (route !== this.routePts) {
        this.routePts = route;
        const path = this.routePath = new Path2D();
        for (let i = 0; i < route.length; i += 2) path.lineTo(route[i], route[i+1]);
      }
      g.translate(-x, -z); g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = ink.g0; g.lineWidth = 7*d/k; g.stroke(this.routePath);
      g.strokeStyle = ink.flare; g.lineWidth = 4*d/k; g.stroke(this.routePath);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(this.mask, 0, 0);
    g.globalCompositeOperation = 'source-over';
    const small = r/d < 90, u = d*(small ? .81 : 1), limit = r*.72;
    const xy = this.xy;
    xy[0] = r; xy[1] = cy;
    let used = 2;
    // Route, mission and emergency vehicles have first claim on space. Move
    // stacked bearings sideways along the perimeter, never onto the player.
    for (let pass = 0; pass < 3; pass++) for (let i = blips.length - 1; i >= 0; i--) {
      const b = blips[i], kind = b.kind;
      if ((kind === 'waypoint' || kind === 'target' || kind === 'mission' ? 0 : b.edge || kind === 'friend' ? 1 : 2) !== pass) continue;
      const dx = b.x - x, dz = b.z - z;
      const tx = (dx * cs - dz * sn) * k, ty = (dx * sn + dz * cs) * k + cy - r;
      const edge = tx*tx + ty*ty > limit*limit;
      if (edge && !b.edge && kind !== 'friend') continue;
      const bearing = edge ? Math.atan2(ty, tx) : 0;
      const sep = u * (pass === 2 ? 21 : 19);
      for (let j = 0; j < (edge ? 5 : 1); j++) {
        const theta = bearing + (j % 2 ? (j+1)/2 : -j/2) * sep * 1.08 / limit;
        const bx = r + (edge ? Math.cos(theta)*limit : tx), by = r + (edge ? Math.sin(theta)*limit : ty);
        let collision = false;
        for (let m = 0; m < used; m += 2) if ((bx-xy[m])**2 + (by-xy[m+1])**2 < sep*sep) { collision = true; break; }
        if (collision || used === xy.length) continue;
        xy[used++] = bx; xy[used++] = by;
        if (edge) {
          g.save(); g.translate(bx,by); g.rotate(theta + Math.PI/2); g.scale(u,u); g.translate(0,-11);
          g.lineWidth = 2; g.strokeStyle = ink.g0; g.stroke(pointer); g.fillStyle = colorOf(kind); g.fill(pointer); g.restore();
        }
        if (b.cv) g.drawImage(b.cv, bx-10*u, by-10*u, 20*u, 20*u);
        else icon(g, kind, bx, by, (pass ? 9 : 11)*u);
        break;
      }
    }
    const nx = r + sn*r*.89, ny = r - cs*r*.89;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = this.northFont ||= `800 ${14*u}px ${ink.f}`;
    const north = lang === 'gu' ? 'ઉ' : 'N';
    g.lineWidth = 3*d; g.strokeStyle = ink.g0; g.strokeText(north,nx,ny); g.fillStyle = ink.t0; g.fillText(north,nx,ny);
    playerMark(g, r, cy, yaw - (this.sample.yaw ?? yaw), u);
  }
  // The car's dashboard screen: a rectangle of the very same map, same turn, zoom, route and pins as the round one
  drawNav(g, ox, oy, W, H, { x, z, yaw, zoom, route, blips }) {
    const u = Math.min(H / 256, W / 380) * 1.25, cx = W / 2, cy = H * .64, k = H * .62 / zoom, big = zoom > 700, B = big ? this.base : this.local(x, z), bx = big ? this.b[0] : B.x0, bz = big ? this.b[1] : B.z0, cs = Math.cos(yaw + Math.PI), sn = Math.sin(yaw + Math.PI), X = (a, b) => { const dx = a - x, dz = b - z; return [cx + (dx * cs - dz * sn) * k, cy + (dx * sn + dz * cs) * k]; };
    g.save(); g.translate(cx, cy); g.rotate(yaw + Math.PI); g.scale(k / B.s, k / B.s); g.drawImage(B.c, -(x - bx) * B.s, -(z - bz) * B.s); g.restore(); if (route) this.line(g, route, X, 6 * u);
    const m = 12 * u; for (const b of blips) { let [a, c] = X(b.x, b.z); if (a < m || c < m || a > W - m || c > H - m) { if (!b.edge) continue; a = Math.max(m, Math.min(W - m, a)); c = Math.max(m, Math.min(H - m, c)); } if (b.cv) { const r = 10 * u; g.drawImage(b.cv, a - r, c - r, r * 2, r * 2); } else icon(g, b.kind, a, c, (b.kind === 'chai' || b.kind === 'food' ? 7.5 : 10) * u, b.color); }
    playerMark(g, cx, cy, 0, u*1.3);
  }
  // While a finger or mouse moves, the last sharp picture is slid and scaled over a ready-made map of the whole city; it is redrawn sharply once things settle.
  drawFull(cv, { cx, cz, scale, route, blips, player, labels, fast, own, baseOnly }) { const d = this.size(cv), g = cv.getContext('2d'), W = cv.width, H = cv.height, s = scale * d, ox = W / 2 - cx * s, oy = H / 2 - cz * s, B = this.base, C = this.keep; g.setTransform(1, 0, 0, 1, 0, 0); const under = q => { q.fillStyle = COL.bg; q.fillRect(0, 0, W, H); q.drawImage(B.c, this.b[0] * s + ox, this.b[1] * s + oy, B.c.width / B.s * s, B.c.height / B.s * s); };
    if (fast && C && C.c.width === W) { under(g); const k = s / C.s; g.drawImage(C.c, ox - C.ox * k, oy - C.oy * k, W * k, H * k); }
    else if (own) this.sharp(g, under, ox, oy, s, W, H, d, scale); else { const q = C && C.c.width === W && C.c.height === H ? C : this.keep = { c: Object.assign(document.createElement('canvas'), { width: W, height: H }) }; q.s = s; q.ox = ox; q.oy = oy; this.sharp(q.c.getContext('2d'), under, ox, oy, s, W, H, d, scale); g.drawImage(q.c, 0, 0); } const X = (a, b) => [a * s + ox, b * s + oy]; if (route) this.line(g, route, X, 6 * d); if (baseOnly) { this.v = { s, ox, oy, d }; return; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const text = this.text(g, d), put = []; // names that would lie over each other wait until you zoom in
    const show = blips.filter(b => { const [a, c] = X(b.x, b.z); b.a = a; b.c = c; return a > -40 && c > -40 && a < W + 40 && c < H + 40 && (scale > .11 || b.kind !== 'food' && b.kind !== 'chai'); });
    for (const b of show) icon(g, b.kind, b.a, b.c, (b.kind === 'food' || b.kind === 'chai' ? 7 : scale > .11 ? 11 : 8) * d, b.color);
    for (const b of show) if (b.label && (labels || b.edge)) { const w = (b.label.length * 4.4 + 6) * d, y = b.c + 20 * d; if (put.some(q => Math.abs(q[0] - b.a) < q[2] + w && Math.abs(q[1] - y) < 17 * d)) continue; put.push([b.a, y, w]); text(b.label, b.a, y, 15, ink.t0); }
    const [a, c] = X(player.x, player.z); playerMark(g, a, c, Math.PI - player.yaw, d*1.2); this.v = { s, ox, oy, d }; }
  text(g, d) { return (t, x, y, sz, col, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.font = `600 ${sz * d}px ${ink.f}`; g.lineWidth = 4 * d; g.strokeStyle = ink.g0; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); }; }
  // zoomed out, the ready-made picture is already sharp enough; close up, everything is drawn fresh
  sharp(g, under, ox, oy, s, W, H, d, scale) {
    g.setTransform(1, 0, 0, 1, 0, 0); if (s < this.base.s * 1.35) under(g); else this.draw(g, ox, oy, s, [W, H]); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const seen = [], text = this.text(g, d), X = (a, b) => [a * s + ox, b * s + oy];
    this.byLen ||= this.M.edges.filter(e => e.n >= 0 && e.c <= 3 && e.len > 40).sort((a, b) => b.len - a.len);
    for (const e of this.byLen) { if (e.c > (scale > .55 ? 3 : 1)) continue; const [mx, mz] = pt(e, e.len / 2), [a, b] = X(mx, mz); if (a < 0 || b < 0 || a > W || b > H) continue; if (seen.some(q => Math.hypot(q[0] - a, q[1] - b) < (q[2] === e.n ? 330 : 74) * d)) continue; seen.push([a, b, e.n]); const [x0, z0] = pt(e, e.len * .4), [x1, z1] = pt(e, e.len * .6); let an = Math.atan2(z1 - z0, x1 - x0); if (an > 1.5708) an -= Math.PI; if (an <= -1.5708) an += Math.PI; text(this.M.names[e.n], a, b, 13, ink.t0, an); }
  }
  screenToWorld(px, py) { const v = this.v; return [(px * v.d - v.ox) / v.s, (py * v.d - v.oy) / v.s]; }
}
