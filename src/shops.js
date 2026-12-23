// Doors: every real shop, cafe, bank and workplace sign on the map can be walked into.
import { BANKS } from './life.js';
import { JOBS } from './lifedata.js';
import { hash } from './world.js';
import { tuner } from './tune.js';
import { brandFor, isOpen } from './brands.js';
const RX = [['bank', /credit union|^(RBC|TD|ScotiaBank|BMO|CIBC|Canadian Western Bank|Tangerine)$/i], ['cafe', /tim hortons|starbucks|cafe|café|coffee|donut|bakery|bubble|tea/i], ['pharm', /drug|pharm|medicine shoppe|medical shoppe|remedy/i], ['tech', /best buy|\bPC\b|computer|wireless|telus|rogers|^bell$|sasktel|audio/i], ['wear', /value village|h&m|lululemon|ardene|reitmans|clothing|boutique|jd sports|thrift|footwear|norwood|dynamite|west 49|rw&co|sports|hockey/i], ['mart', /safeway|co-op|mart\b|market|foods|bazaar|7-eleven|confection|convenience|grocer|store|dollarama|c-store|meats|7 market/i]];
export const FAKE = { mart: { en: "Kirti Seth's Mini Mart", gu: 'કીર્તિ શેઠનું મિની માર્ટ' }, vault: { en: 'Khajano Vault Co.', gu: 'ખજાનો વૉલ્ટ કંપની' } };
// Fictional businesses get a real empty storefront, and their signs go into the map before the city is built.
export function plantSigns(M) {
  const near = (x, z, r) => M.signs.some(s => Math.hypot(s[0] / 10 - x, s[1] / 10 - z) < r), used = new Set();
  for (const [name, at, h0] of [[FAKE.mart.en, 'broadway', 3], [FAKE.mart.en, 'cathedral', 3], [FAKE.mart.en, 'warehouse', 3], [FAKE.mart.en, 'victoriapark', 3], [FAKE.vault.en, 'cityhall', 7]]) {
    const p = M.places[at]; let best = null; for (const b of M.blds) { if (used.has(b.i) || !(b.k === 2 || b.k === 3 || b.k === 4) || b.h < h0) continue; const d = Math.hypot(b.x - p.x, b.z - p.z); if (d > 700 || best && d > best.d) continue; const q = b.p, n = q.length / 2, j = (b.f + 1) % n, dx = q[j * 2] - q[b.f * 2], dz = q[j * 2 + 1] - q[b.f * 2 + 1], l = Math.hypot(dx, dz); if (l < 8) continue; const x = q[b.f * 2] + dx / 2, z = q[b.f * 2 + 1] + dz / 2; if (near(x, z, 9)) continue; best = { d, b, x, z, a: Math.atan2(dz / l, -dx / l) }; }
    if (!best) continue; used.add(best.b.i); let i = M.names.indexOf(name); if (i < 0) i = M.names.push(name) - 1; M.signs.push([Math.round(best.x * 10), Math.round(best.z * 10), Math.round(best.a * 1000), 78, Math.round(Math.min(best.b.h - .6, 3.8) * 10), i, name === FAKE.vault.en ? 6 : 5]);
  }
  // Queen City Performance, the speed shop on Lorne Street just off Dewdney: real, but missing from OpenStreetMap
  const px = -103, pz = -755; let q = null; for (const b of M.blds) { if (used.has(b.i) || b.h < 3) continue; const p = b.p, n = p.length / 2; if (Math.hypot(b.x - px, b.z - pz) > 90) continue; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 9) continue; const x = p[i * 2] + dx / 2, z = p[i * 2 + 1] + dz / 2, nx = dz / l, nz = -dx / l, d = Math.hypot(x - px, z - pz) + (nx * (px - x) > 0 ? 0 : 60); if (near(x, z, 6) || q && d > q.d) continue; q = { d, x, z, a: Math.atan2(nx, nz), h: b.h }; } }
  if (q) M.signs.push([Math.round(q.x * 10), Math.round(q.z * 10), Math.round(q.a * 1000), 82, Math.round(Math.min(q.h - .6, 3.6) * 10), M.names.push('Queen City Performance') - 1, 1]);
}
export class Shops {
  constructor(G) {
    this.G = G; this.list = []; const ties = new Set(JOBS.map(j => j.tie)), M = G.M;
    for (const s of M.signs) { const name = M.names[s[5]], t = s[6], fake = name === FAKE.mart.en; let kind = t === 6 ? 'vault' : fake ? 'mart' : RX.find(([, r]) => r.test(name))?.[0]; if (/theatre|school|church|apartments/i.test(name)) kind = null; if (tuner(name)) kind = 'tune'; if (name === 'Cornwall Centre') kind = 'mall'; if (!kind) kind = t === 2 ? 'food' : t === 1 ? 'mart' : t === 3 ? 'bank' : t === 4 ? 'pharm' : t === 5 ? 'mart' : null; const chain = brandFor(name, t).chain; if (t === 0 && !BANKS.some(b => b.sign === name) && !ties.has(name) && !chain) continue; if (ties.has(name) && t === 0 && kind !== 'bank') kind = /compute|research/i.test(name) ? 'dc' : 'office'; else if (t === 0 && !kind) kind = 'mart';
      if (!kind) continue; const a = s[2] / 1000, x = s[0] / 10 + Math.sin(a) * 1.7, z = s[1] / 10 + Math.cos(a) * 1.7; // the brand decides the front and the room; the kind still decides items and jobs
      const brand = fake || ['vault', 'office', 'dc', 'tune'].includes(kind) ? null : brandFor(name, kind === 'bank' ? 3 : t || 1), theme = !brand || kind === 'bank' ? undefined : kind === 'pharm' ? 'pharmacy' : brand.theme === 'bank' ? undefined : brand.theme;
      this.list.push({ name, kind, brand, theme, sy: s[4] / 10, sw: s[3] / 10, x, z, yaw: a, fake, seed: Math.floor(hash(s[0], s[1]) * 9999), id: name + s[0] }); }
    this.grid = new Map(); for (const s of this.list) { const k = Math.floor(s.x / 20) + ',' + Math.floor(s.z / 20); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(s); }
  }
  near(x, z, r) { let b = null, d = r; const cx = Math.floor(x / 20), cz = Math.floor(z / 20); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of this.grid.get((cx + i) + ',' + (cz + j)) || []) { const q = Math.hypot(s.x - x, s.z - z); if (q < d) { d = q; b = s; } } return b; }
  find(...names) { const P = this.G.player.car || this.G.player, o = this.G.inside?.from || P; for (const n of names) { const l = this.list.filter(s => s.name === n); if (l.length) return l.sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]; } return null; }
  open(s) { const t = this.G.sky.time; return s.kind === 'bank' ? t >= 8 && t < 20 : s.kind === 'vault' ? true : isOpen(s.brand?.hours || [5, 24], t); }
  update() { const G = this.G, P = G.player; if (P.car || P.ride || G.act || G.talk) return; const L = G.life, h = L.spot(L.home.id); if (Math.hypot(h.x - P.x, h.z - P.z) < 2.6) { G.hud.hint('E', { gu: 'ઘરમાં જાવ', en: 'Go home' }); G.act = () => G.enter('home', { home: L.home, door: h }); return; }
    if (G.viewing) { const v = L.spot(G.viewing.id); if (Math.hypot(v.x - P.x, v.z - P.z) < 2.8) { G.hud.hint('E', { gu: 'ઘર જુઓ', en: 'View this home' }); G.act = () => G.enter('home', { home: G.viewing, door: v, viewing: true }); return; } }
    const s = this.near(P.x, P.z, 2.7); if (!s || s.kind === 'tune') return; const ok = this.open(s); G.hud.hint('E', ok ? { gu: `${s.fake ? FAKE.mart.gu : s.kind === 'vault' ? FAKE.vault.gu : s.name}માં જાવ`, en: 'Enter ' + s.name } : { gu: `${s.name} બંધ છે`, en: `${s.name} is closed` }); G.act = () => ok ? G.enter(s.kind, s) : G.sfx('mission_fail'); }
}
