// Numbers about the game. POST: a player's browser reports how long it played, how smoothly, and what was used (no names, no texts,
// no addresses). GET: the summary for the owner's page (stats.html), opened with the owner's key.
import { createHash } from 'node:crypto';
import { sql, ready, count, tally } from './_db.js';
const OWNER = '8545620df9c22e01ae07141fc8052e337c0b1d60c8327dca6b2926a4d4e28c4d', MONTH = 9e5, ROOM = 3e8;
const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const sha = (t, e = 'base64url') => createHash('sha256').update(t).digest(e), num = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
const word = (v, n) => String(v ?? '').replace(/[^\p{L}\p{M}\p{N} ._:'’&/()-]/gu, '').trim().slice(0, n);
const ipOf = req => sha('regina' + (req.headers.get('x-forwarded-for') || '').split(',')[0]).slice(0, 16);

export async function POST(req) {
  if (!ready()) return out({}, 503); const from = req.headers.get('origin'); try { if (!from || new URL(from).host !== req.headers.get('host')) return out({}, 403); } catch { return out({}, 403); }
  let b; try { const raw = await req.text(); if (raw.length > 6000) return out({}, 413); b = JSON.parse(raw); } catch { return out({}, 400); }
  if (typeof b?.id !== 'string' || !/^[\w-]{10,40}$/.test(b.id)) return out({}, 400);
  try {
    if (await count('pulse:' + ipOf(req), 3600) > 240) return out({}, 429);
    const who = sha('visit' + b.id).slice(0, 16), d = b.d || {}, dev = ['phone', 'laptop'].includes(d.dev) ? d.dev : 'laptop', land = /^[A-Z]{2}$/.test(req.headers.get('x-vercel-ip-country') || '') ? req.headers.get('x-vercel-ip-country') : null;
    const secs = Math.round(num(b.s, 0, 900)), start = b.first ? 1 : 0, crash = b.crash ? 1 : 0, fps = num(b.fps, 0, 240) || null, low = num(b.low, 0, 240) || null, q = word(d.q, 8), os = word(d.os, 14), app = word(d.app, 14);
    const jobs = [sql`insert into visits (day, who, dev, os, app, land, q, starts, secs, fps, low, crashes) values ((now() at time zone 'America/Regina')::date, ${who}, ${dev}, ${os}, ${app}, ${land}, ${q}, ${start}, ${secs}, ${fps}, ${low}, ${crash})
      on conflict (day, who) do update set dev = excluded.dev, os = excluded.os, app = excluded.app, land = excluded.land, q = excluded.q, starts = visits.starts + excluded.starts, crashes = visits.crashes + excluded.crashes, seen = now(),
      fps = case when excluded.fps is null then visits.fps when visits.fps is null then excluded.fps else (visits.fps * visits.secs + excluded.fps * excluded.secs) / greatest(1, visits.secs + excluded.secs) end,
      low = case when excluded.low is null then visits.low when visits.low is null then excluded.low else (visits.low * visits.secs + excluded.low * excluded.secs) / greatest(1, visits.secs + excluded.secs) end, secs = visits.secs + excluded.secs`];
    const c = {}; for (const [k, n] of Object.entries(b.c || {}).slice(0, 40)) { const w = word(k, 48); if (/^(in|car|app|do|mission|v):/.test(w)) c[w] = num(n, 0, 500); } if (Object.keys(c).length) jobs.push(tally(c));
    for (const e of (Array.isArray(b.e) ? b.e : []).slice(0, 4)) { const m = String(e?.m || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').slice(0, 180), at = String(e?.w || '').replace(/^.*\//, '').slice(0, 60); if (m) jobs.push(sql`insert into errs (id, msg, at, dev, n) values (${sha(m).slice(0, 20)}, ${m}, ${at}, ${`${dev} ${os} ${app}`}, ${num(e.n, 1, 99)}) on conflict (id) do update set n = errs.n + excluded.n, at = excluded.at, dev = excluded.dev, seen = now()`); }
    await Promise.all(jobs); return out({ ok: 1 });
  } catch (e) { console.log('pulse', e?.message?.slice(0, 120)); return out({}, 503); }
}

export async function GET(req) {
  if (!ready()) return out({ error: 'off' }, 503); const k = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  try {
    const mine = sha(k, 'hex') === OWNER || k.length > 20 && (await sql`select 1 from sessions s join users u on u.id = s.uid where s.id = ${sha(k)} and u.boss`).length > 0;
    if (!mine) { if (await count('look:' + ipOf(req), 900) > 20) return out({ error: 'slow' }, 429); return out({ error: 'key' }, 401); }
    const today = sql`select (now() at time zone 'America/Regina')::date::text as d`;
    const [[t], days, news, [now], live, [tot], stats, dev, land, errs, [clip], lines, [size], [spent]] = await Promise.all([today,
      sql`select day::text as d, count(*)::int as players, sum(secs)::int as secs, sum(starts)::int as starts, sum(crashes)::int as crashes from visits where day > (now() at time zone 'America/Regina')::date - 30 group by day order by day`,
      sql`select d::text, count(*)::int as n from (select min(day) as d from visits group by who) q where d > (now() at time zone 'America/Regina')::date - 30 group by d`,
      sql`select count(*)::int as n from visits where seen > now() - interval '4 minutes'`,
      sql`select name, coalesce((world ->> 'on')::int, 1) as on from servers where host_at > now() - interval '75 seconds' order by 2 desc limit 20`,
      sql`select (select count(*) from users)::int as users, (select count(*) from users where name is not null)::int as named, (select count(*) from users where name is not null and made > now() - interval '7 days')::int as named7, (select count(*) from saves)::int as saves, (select count(*) from servers)::int as servers, (select count(*) from members)::int as members, (select count(distinct who) from visits)::int as ever, (select coalesce(sum(secs), 0) from visits)::float8 as secs`,
      sql`select day::text as d, k, n from stats where day > (now() at time zone 'America/Regina')::date - 30`,
      sql`select dev, os, app, q, count(distinct who)::int as players, sum(secs)::int as secs, (sum(fps * secs) / nullif(sum(secs) filter (where fps is not null), 0))::float8 as fps, (sum(low * secs) / nullif(sum(secs) filter (where low is not null), 0))::float8 as low, sum(crashes)::int as crashes from visits where day > (now() at time zone 'America/Regina')::date - 30 group by 1, 2, 3, 4 order by secs desc limit 24`,
      sql`select coalesce(land, '?') as land, count(distinct who)::int as players from visits where day > (now() at time zone 'America/Regina')::date - 30 group by 1 order by 2 desc limit 8`,
      sql`select msg, at, dev, n, (extract(epoch from seen) * 1000)::float8 as t from errs where seen > now() - interval '14 days' order by seen desc limit 20`,
      sql`select count(*)::int as n, coalesce(sum(bytes), 0)::float8 as bytes, coalesce(sum(letters), 0)::float8 as letters, coalesce(sum(uses), 0)::int as uses, coalesce(sum(uses * letters), 0)::float8 as saved from clips`,
      sql`select line, voice, uses, letters from clips where line is not null and uses > 0 order by uses desc, used desc limit 10`,
      sql`select pg_database_size(current_database())::float8 as n`,
      sql`select coalesce(max(n), 0)::float8 as n from counts where id = ${'tts:' + new Date().toISOString().slice(0, 7)}`]);
    if (Math.random() < .1) await sql`delete from errs where seen < now() - interval '60 days'`;
    return out({ today: t.d, days, news, now: now.n, live, tot, stats, dev, land, errs, clip, lines, size: size.n, google: { letters: spent.n, stop: MONTH, free: 1e6, room: ROOM } });
  } catch (e) { console.log('numbers', e?.message?.slice(0, 160)); return out({ error: 'busy' }, 503); }
}
