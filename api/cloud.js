// Accounts, saved games and named servers. One address, one JSON body: { op, ... }.
// Players sign in with a name and a password (no email). Passwords and sign-in tokens are only ever kept as hashes.
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { sql, ready, count } from './_db.js';

const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', SLOTS = 6, SERVERS = 12, SEATS = 40;
const id = (n = 16) => randomBytes(n).toString('base64url'), sha = t => createHash('sha256').update(t).digest('base64url');
const word = n => [...randomBytes(n)].map(b => ABC[b % ABC.length]).join('');
const key = (p, salt) => new Promise((ok, no) => scrypt(String(p).normalize('NFKC'), salt, 32, (e, k) => e ? no(e) : ok(k)));
const lock = async p => { const s = randomBytes(16); return s.toString('base64url') + '.' + (await key(p, s)).toString('base64url'); };
const opens = async (p, h) => { const [s, k] = String(h || 'AAAAAAAAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA').split('.'), a = await key(p, Buffer.from(s, 'base64url')), b = Buffer.from(k, 'base64url'); return a.length === b.length && timingSafeEqual(a, b) && !!h; };
class Stop extends Error { constructor(code, s = 400) { super(code); this.s = s; } }
const no = (code, s) => { throw new Stop(code, s); };
const tidy = (v, n) => String(v ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const nick = v => { const t = tidy(v, 40); return /^[\p{L}\p{M}\p{N}_.-]{3,20}$/u.test(t) ? t : no('name'); };
const place = v => { const t = tidy(v, 40); return /^[\p{L}\p{M}\p{N}_.'! -]{3,24}$/u.test(t) ? t : no('sname'); };
const secret = v => { const t = String(v ?? ''); return t.length >= 6 && t.length <= 100 ? t : no('pass'); };
const obj = (v, max) => { if (!v || typeof v !== 'object' || Array.isArray(v)) no('data'); const t = JSON.stringify(v); return t.length <= max ? t : no('size', 413); };
const isId = v => typeof v === 'string' && /^[\w-]{8,40}$/.test(v) ? v : no('id');
const num = u => parseInt(createHash('sha256').update('n' + u).digest('hex').slice(0, 7), 16) + 1; // a stable number that says "same person" to friends, without giving the account away

async function limit(ip, what, max, secs) { if (await count(`${what}:${sha(ip + 'regina').slice(0, 16)}`, secs) > max) no('slow', 429); }
async function session(uid) { const t = id(32); await sql`insert into sessions (id, uid) values (${sha(t)}, ${uid})`; return t; }
const saves = uid => sql`select v.id, v.name, v.sum, v.rev, v.srv, (extract(epoch from v.seen) * 1000)::float8 as t from saves v where v.uid = ${uid} order by v.seen desc`;
const servers = uid => sql`select s.id, s.name, s.owner = ${uid} as mine, s.pass is not null as locked, (extract(epoch from s.seen) * 1000)::float8 as t, coalesce(s.host_at > now() - interval '75 seconds', false) as live, (select count(*)::int from members m where m.srv = s.id and m.seen > now() - interval '16 seconds') as online, (select count(*)::int from members m where m.srv = s.id) as n, (select coalesce(json_agg(q.nick), '[]') from (select nick from members m where m.srv = s.id and nick is not null and m.seen > now() - interval '16 seconds' order by m.seen desc limit 6) q) as who from members b join servers s on s.id = b.srv where b.uid = ${uid} order by s.seen desc`;
async function all(u) { const [S, V] = await Promise.all([saves(u.id), servers(u.id)]); return { me: { name: u.name, n: num(u.id), prefs: u.prefs || {}, ...(u.boss ? { own: 1 } : {}) }, saves: S, servers: V }; }
// trouble the owner may send, by name only; [lowest, highest, usual] where it takes a number
const TROUBLE = { kill: 0, starve: 0, freeze: 0, debt: [1, 1e6, 1000], nobank: 0, stars: 0, caught: 0, jail: [1, 72, 24], broke: 0, flat: 0, dry: 0, sky: 0, launch: 0, far: 0, rickshaw: 0, blizzard: 0, undo: 0 };
// what the server gives each of its players, until their saved game says it has been taken
async function owed(k, srv, d) {
  const L = d?.save?.life?.got, got = (Array.isArray(L) ? L : []).filter(q => typeof q === 'string').slice(-300), out = {};
  try {
    if (srv) { const [s] = await sql`select gift from servers where id = ${srv}`; if (s?.gift?.id && !got.includes(s.gift.id)) out.gift = s.gift; }
    if (k) { if (got.length) await sql`delete from gives where save = ${k} and id = any(${got})`; const [G, [v]] = await Promise.all([sql`select id, data, extract(epoch from now() - made)::int as age from gives where save = ${k} order by made limit 40`, sql`select pow from saves where id = ${k}`]); if (G.length) out.gives = G.map(g => ({ ...g.data, id: g.id, age: g.age })); out.pow = v?.pow || {}; }
  } catch (e) { console.log('owed', e?.message?.slice(0, 80)); } return out; // never in the way of saving
}
async function enter(u, s, by) { // everything a player needs to walk into a server
  await sql`insert into members (srv, uid, nick) values (${s.id}, ${u.id}, ${by}) on conflict (srv, uid) do update set seen = now(), nick = coalesce(excluded.nick, members.nick)`;
  const [v] = await sql`select id, name, sum, data, rev from saves where uid = ${u.id} and srv = ${s.id}`, who = await sql`select nick, uid, (extract(epoch from seen) * 1000)::float8 as t from members where srv = ${s.id} and uid <> ${u.id} and seen > now() - interval '16 seconds' order by seen desc limit 40`;
  return { srv: { id: s.id, name: s.name, mine: s.owner === u.id, world: s.world }, save: v || null, ...await owed(v?.id, s.id, v?.data), who: who.map(q => ({ nick: q.nick, n: num(q.uid), t: q.t, on: 1 })) };
}

const OPEN = { // no sign-in needed
  async guest(b, ip) { await limit(ip, 'guest', 30, 3600); const u = { id: id(), name: null, prefs: {} }; await sql`insert into users (id) values (${u.id})`; return { token: await session(u.id), ...await all(u) }; },
  async login(b, ip) {
    await limit(ip, 'login', 20, 900); const n = tidy(b.name, 40); if (await count(`try:${sha(n.toLowerCase()).slice(0, 16)}`, 900) > 30) no('slow', 429);
    const [u] = await sql`select * from users where lower(name) = lower(${n})`; if (!await opens(b.pass, u?.pass)) no('login', 401); await sql`update users set seen = now() where id = ${u.id}`; return { token: await session(u.id), ...await all(u) };
  },
  async recover(b, ip) {
    await limit(ip, 'recover', 10, 3600); const n = tidy(b.name, 40), p = secret(b.pass), [u] = await sql`select * from users where lower(name) = lower(${n})`, c = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!u?.rec || sha(c) !== u.rec) no('code', 401); const next = word(12); await sql`update users set pass = ${await lock(p)}, rec = ${sha(next)}, seen = now() where id = ${u.id}`; await sql`delete from sessions where uid = ${u.id}`; return { token: await session(u.id), code: next, ...await all(u) };
  },
};
const SIGNED = {
  me: (b, u) => all(u),
  // a guest becomes an account; everything saved so far stays with it
  async signup(b, u, ip) {
    await limit(ip, 'signup', 10, 3600); if (u.name) no('have'); const n = nick(b.name), p = await lock(secret(b.pass)), code = word(12);
    try { await sql`update users set name = ${n}, pass = ${p}, rec = ${sha(code)}, seen = now() where id = ${u.id}`; } catch (e) { if (e?.code === '23505') no('taken', 409); throw e; } return { code, ...await all({ ...u, name: n }) };
  },
  async logout(b, u) { await sql`delete from sessions where id = ${u.sid}`; return {}; },
  async prefs(b, u) { await sql`update users set prefs = coalesce(prefs, '{}'::jsonb) || ${obj(b.prefs, 15e4)}::jsonb, seen = now() where id = ${u.id}`; return {}; },
  async load(b, u) { const [v] = await sql`select id, name, sum, data, rev, srv from saves where id = ${isId(b.id)} and uid = ${u.id}`; return v ? { save: v } : no('gone', 404); },
  // rev is the version this device started from; a newer one means the same game was played somewhere else since
  async save(b, u) {
    const k = isId(b.id), d = obj(b.data, 25e4), s = obj(b.sum || {}, 2000), n = tidy(b.name, 30), srv = b.srv ? isId(b.srv) : null, rev = Math.max(0, Math.floor(+b.rev) || 0);
    const [old] = await sql`select rev, uid, srv from saves where id = ${k}`; if (old && old.uid !== u.id) no('id', 403); if (old?.srv && srv !== old.srv) no('srv', 409); // a server's game is never overwritten by a game played alone
    if (old) { if (old.rev > rev && !b.force) return { conflict: 1, rev: old.rev }; const [r] = await sql`update saves set data = ${d}::jsonb, sum = ${s}::jsonb, name = ${n}, rev = rev + 1, seen = now() where id = ${k} returning rev, srv`; return { rev: r.rev, ...await owed(k, r.srv, b.data) }; }
    if (b.rev) no('gone', 404); // deleted on another device
    if (srv) { const [m] = await sql`select 1 as y from members where srv = ${srv} and uid = ${u.id}`; if (!m) no('member', 403); }
    else { const [c] = await sql`select count(*)::int as n from saves where uid = ${u.id} and srv is null`; if (c.n >= SLOTS) no('full', 409); }
    const [r] = await sql`insert into saves (id, uid, srv, name, sum, data) values (${k}, ${u.id}, ${srv}, ${n}, ${s}::jsonb, ${d}::jsonb) on conflict do nothing returning rev`; return r ? { rev: r.rev, ...await owed(k, srv, b.data) } : { conflict: 1, rev: 0 };
  },
  // a text for somebody on the same server who is not there: it waits with their saved game
  async text(b, u, ip) {
    const k = isId(b.srv), to = Math.floor(+b.to) || 0, m = tidy(b.m, 300); if (!m || !to) no('data'); if (await count('text:' + u.id, 600) > 40) no('slow', 429);
    const L = await sql`select m.uid, v.id from members m left join saves v on v.srv = m.srv and v.uid = m.uid where m.srv = ${k}`; if (!L.some(q => q.uid === u.id)) no('member', 403); const T = L.find(q => q.uid !== u.id && num(q.uid) === to); if (!T?.id) no('gone', 404);
    const [c] = await sql`select count(*)::int as n from gives where save = ${T.id} and data ? 'msg'`; if (c.n >= 20) no('full', 409); await sql`insert into gives (id, save, data) values (${'t' + id(9)}, ${T.id}, ${JSON.stringify({ msg: { n: num(u.id), by: tidy(b.by, 14) || '?', m, k: tidy(b.k, 12) } })}::jsonb)`; return { ok: 1 };
  },
  // anything waiting for the game that is open right now
  async box(b, u) { const k = isId(b.id), [v] = await sql`select srv from saves where id = ${k} and uid = ${u.id}`; return v ? owed(k, v.srv, { save: { life: { got: b.got } } }) : {}; },
  // ----- the owner's own account only: see who plays and help them
  async people(b, u) { if (!u.boss) no('boss', 403); return { people: await sql`select v.id, m.nick, u.name, v.srv, s.name as server, (v.data->'save'->>'cash')::float8 as cash, coalesce(jsonb_array_length(case when jsonb_typeof(v.data->'save'->'life'->'cars') = 'array' then v.data->'save'->'life'->'cars' end), 0) as cars, coalesce(v.pow, '{}') as pow, v.seen > now() - interval '2 minutes' as "on" from saves v join users u on u.id = v.uid left join servers s on s.id = v.srv left join members m on m.srv = v.srv and m.uid = v.uid order by v.seen desc limit 60` }; },
  async give(b, u) {
    if (!u.boss) no('boss', 403); const a = b.act || {}, d = {}; if (Number.isFinite(a.cash) && a.cash) d.cash = Math.round(Math.max(-1e12, Math.min(1e9, a.cash))); if (Array.isArray(a.cars)) d.cars = a.cars.filter(c => /^\w{1,16}$/.test(c)).slice(0, 40); if (Array.isArray(a.tp) && a.tp.length === 2 && a.tp.every(Number.isFinite)) d.tp = a.tp; for (const k of ['heal', 'clear', 'free', 'fix', 'bills']) if (a[k]) d[k] = 1;
    if (a.bad !== undefined) { if (typeof a.bad !== 'string' || !Object.hasOwn(TROUBLE, a.bad)) no('data'); for (const k in d) delete d[k]; d.bad = a.bad; const R = TROUBLE[a.bad]; if (R) d.n = Math.round(Math.max(R[0], Math.min(R[1], Number.isFinite(a.n) ? a.n : R[2]))); }
    if (!Object.keys(d).length) no('data');
    // trouble for a whole server leaves out the owner's own game; undo reaches everyone and takes back what is still waiting
    const L = b.srv ? d.bad && d.bad !== 'undo' ? await sql`select id from saves where srv = ${isId(b.srv)} and uid <> ${u.id}` : await sql`select id from saves where srv = ${isId(b.srv)}` : await sql`select id from saves where id = ${isId(b.id)}`;
    if (d.bad === 'undo') for (const q of L) await sql`delete from gives where save = ${q.id} and data ? 'bad'`;
    for (const q of L) await sql`insert into gives (id, save, data) values (${'v' + id(9)}, ${q.id}, ${JSON.stringify(d)}::jsonb)`; return { n: L.length };
  },
  async power(b, u) { if (!u.boss) no('boss', 403); if (!['god', 'calm', 'fed'].includes(b.k)) no('data'); const p = JSON.stringify({ [b.k]: b.on ? 1 : 0 }), L = b.srv ? await sql`update saves set pow = coalesce(pow, '{}') || ${p}::jsonb where srv = ${isId(b.srv)} returning id` : await sql`update saves set pow = coalesce(pow, '{}') || ${p}::jsonb where id = ${isId(b.id)} returning id`; return { n: L.length }; },
  async drop(b, u) { await sql`delete from saves where id = ${isId(b.id)} and uid = ${u.id} and srv is null`; return {}; },
  // ----- named servers
  async make(b, u, ip) {
    await limit(ip, 'make', 12, 3600); const n = place(b.name), p = b.pass ? await lock(secret(b.pass)) : null, [c] = await sql`select count(*)::int as n from servers where owner = ${u.id}`; if (c.n >= SERVERS) no('many', 409);
    const s = { id: id(), name: n, owner: u.id, world: {} }; try { await sql`insert into servers (id, name, pass, owner) values (${s.id}, ${n}, ${p}, ${u.id})`; } catch (e) { if (e?.code === '23505') no('staken', 409); throw e; } return enter(u, s, tidy(b.nick, 20) || null);
  },
  async join(b, u, ip) {
    await limit(ip, 'join', 25, 900); const n = tidy(b.name, 40), [s] = await sql`select * from servers where lower(name) = lower(${n})`; if (!s) no('nosrv', 404);
    const [m] = await sql`select 1 as y from members where srv = ${s.id} and uid = ${u.id}`; if (!m) { if (s.pass && !await opens(b.pass, s.pass)) no(b.pass ? 'spass' : 'needpass', 401); const [c] = await sql`select count(*)::int as n from members where srv = ${s.id}`; if (c.n >= SEATS) no('sfull', 409); } return enter(u, s, tidy(b.nick, 20) || null);
  },
  async enter(b, u) { const [s] = await sql`select s.* from servers s join members m on m.srv = s.id and m.uid = ${u.id} where s.id = ${isId(b.id)}`; return s ? enter(u, s, tidy(b.nick, 20) || null) : no('nosrv', 404); },
  // Friends connect to each other directly; this only remembers whose browser runs the server right now. The first one in takes it,
  // the next one takes over when that browser goes quiet or someone reports it gone. The one running it also keeps the shared world up to date.
  async host(b, u) {
    const k = isId(b.id), me = isId(b.peer), dead = b.dead ? isId(b.dead) : '', w = b.world ? obj(b.world, 2e4) : null;
    const [r] = await sql`update servers s set host = ${me}, host_at = now(), seen = now(), world = coalesce(${w}::jsonb || jsonb_build_object('rule', s.world -> 'rule'), s.world) where s.id = ${k} and (s.host is null or s.host = ${me} or s.host = ${dead} or s.host_at < now() - interval '75 seconds') and exists (select 1 from members m where m.srv = s.id and m.uid = ${u.id}) returning s.host`; if (r) return { host: r.host };
    const [q] = await sql`select s.host from servers s join members m on m.srv = s.id and m.uid = ${u.id} where s.id = ${k}`; return q ? { host: q.host } : no('nosrv', 404);
  },
  // Every few seconds from everyone who is playing: who is here right now, and the weather, season and hour somebody last chose.
  // Friends also tell each other directly, which is faster; this is what still works when that link does not.
  async now(b, u) {
    const k = isId(b.srv); if (b.bye) { await sql`update members set seen = now() - interval '1 minute' where srv = ${k} and uid = ${u.id}`; return {}; }
    const t = Date.now(), o = b.wx || {}, W = {}; if (/^\w{1,16}$/.test(o.w || '')) W.w = { v: o.w, n: t }; if (/^\w{1,16}$/.test(o.s || '')) W.s = { v: o.s, n: t }; if (Number.isFinite(o.h) && o.h >= 0 && o.h < 24) W.h = { v: o.h, n: t };
    const [m] = await sql`update members set seen = now() where srv = ${k} and uid = ${u.id} returning 1 as y`; if (!m) no('member', 403);
    if (Object.keys(W).length) await sql`update servers set world = jsonb_set(coalesce(world, '{}'), '{rule}', case when jsonb_typeof(world -> 'rule') = 'object' then world -> 'rule' else '{}'::jsonb end || ${JSON.stringify(W)}::jsonb) where id = ${k}`;
    const [[s], who, [g]] = await Promise.all([sql`select world -> 'rule' as rule from servers where id = ${k}`, sql`select nick, uid, (extract(epoch from seen) * 1000)::float8 as t from members where srv = ${k} and nick is not null and uid <> ${u.id} and seen > now() - interval '16 seconds' order by seen desc limit 40`, sql`select count(*)::int as n from gives g join saves v on v.id = g.save where v.srv = ${k} and v.uid = ${u.id}`]);
    return { t, rule: s?.rule || {}, box: g?.n || 0, who: who.map(q => ({ nick: q.nick, n: num(q.uid), t: q.t, on: 1 })) };
  },
  async unhost(b, u) { const w = b.world ? obj(b.world, 2e4) : null; await sql`update servers s set host = null, host_at = null, world = coalesce(${w}::jsonb || jsonb_build_object('rule', s.world -> 'rule'), s.world) where s.id = ${isId(b.id)} and s.host = ${isId(b.peer)} and exists (select 1 from members m where m.srv = s.id and m.uid = ${u.id})`; return {}; },
  // the owner can change the password; everyone who is already a member stays one
  async lock(b, u) { const p = b.pass ? await lock(secret(b.pass)) : null; await sql`update servers set pass = ${p} where id = ${isId(b.id)} and owner = ${u.id}`; return {}; },
  async leave(b, u) { const k = isId(b.id); await sql`delete from servers where id = ${k} and owner = ${u.id}`; await sql`delete from saves where srv = ${k} and uid = ${u.id}`; await sql`delete from members where srv = ${k} and uid = ${u.id}`; return {}; },
  async forget(b, u) { await sql`delete from users where id = ${u.id}`; return {}; },
};

const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export async function POST(req) {
  if (!ready()) return out({ error: 'off' }, 503);
  const from = req.headers.get('origin'); try { if (!from || new URL(from).host !== req.headers.get('host')) return out({ error: 'origin' }, 403); } catch { return out({ error: 'origin' }, 403); }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'x'; let b;
  try { const raw = await req.text(); if (raw.length > 32e4) return out({ error: 'size' }, 413); b = JSON.parse(raw); } catch { return out({ error: 'json' }, 400); }
  try {
    if (Object.hasOwn(OPEN, b?.op)) return out(await OPEN[b.op](b, ip)); if (!Object.hasOwn(SIGNED, b?.op)) return out({ error: 'op' }, 400);
    const t = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), h = t.length > 20 && sha(t), [u] = h ? await sql`select u.*, s.id as sid, s.seen < now() - interval '1 day' as old from sessions s join users u on u.id = s.uid where s.id = ${h}` : []; if (!u) return out({ error: 'auth' }, 401);
    if (u.old) { await sql`update sessions set seen = now() where id = ${h}`; await sql`update users set seen = now() where id = ${u.id}`; } return out(await SIGNED[b.op](b, u, ip));
  } catch (e) { if (e instanceof Stop) return out({ error: e.message }, e.s); console.log('cloud', b.op, e?.code || '', e?.message?.slice(0, 160)); return out({ error: 'busy' }, 503); }
}
