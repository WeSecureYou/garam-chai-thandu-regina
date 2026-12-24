// The database (Neon Postgres). DATABASE_URL is set by Vercel and never leaves the server.
import { neon } from '@neondatabase/serverless';
let q = null;
export const sql = (s, ...v) => (q ||= globalThis.testSql || neon(process.env.DATABASE_URL))(s, ...v);
export const ready = () => !!(globalThis.testSql || process.env.DATABASE_URL);
export const SCHEMA = [
  `create table if not exists users (id text primary key, name text, pass text, rec text, prefs jsonb not null default '{}', made timestamptz not null default now(), seen timestamptz not null default now())`,
  // boss: the owner's own account, set by hand in the database
  `alter table users add column if not exists boss boolean not null default false`,
  `create unique index if not exists users_name on users (lower(name))`,
  `create table if not exists sessions (id text primary key, uid text not null references users on delete cascade, seen timestamptz not null default now())`,
  `create index if not exists sessions_uid on sessions (uid)`,
  `create table if not exists servers (id text primary key, name text not null, pass text, owner text not null references users on delete cascade, host text, host_at timestamptz, world jsonb not null default '{}', made timestamptz not null default now(), seen timestamptz not null default now())`,
  `create unique index if not exists servers_name on servers (lower(name))`,
  // gift: { id, cash, cars } set by hand in the database; every player's game on that server takes it once
  `alter table servers add column if not exists gift jsonb`,
  `create table if not exists members (srv text not null references servers on delete cascade, uid text not null references users on delete cascade, nick text, made timestamptz not null default now(), seen timestamptz not null default now(), primary key (srv, uid))`,
  `create index if not exists members_uid on members (uid)`,
  `create table if not exists saves (id text primary key, uid text not null references users on delete cascade, srv text references servers on delete cascade, name text not null default '', sum jsonb not null default '{}', data jsonb not null, rev int not null default 1, seen timestamptz not null default now())`,
  `create index if not exists saves_uid on saves (uid)`,
  `create unique index if not exists saves_srv on saves (uid, srv) where srv is not null`,
  // pow: lasting powers the owner gave this player. gives: things on their way to a saved game; the row goes once it says it has them
  `alter table saves add column if not exists pow jsonb`,
  `create table if not exists gives (id text primary key, save text not null references saves on delete cascade, data jsonb not null, made timestamptz not null default now())`,
  `create index if not exists gives_save on gives (save)`,
  `create table if not exists counts (id text primary key, n bigint not null default 0, till timestamptz not null)`,
  // every line Google has spoken for the game, so nothing is bought twice
  `create table if not exists clips (id text primary key, voice text, line text, audio bytea not null, bytes int not null, letters int not null, uses int not null default 0, made timestamptz not null default now(), used timestamptz not null default now())`,
  `create index if not exists clips_used on clips (used)`,
  // what the numbers page (stats.html) is made of: daily totals, one row per device per day, and errors
  `create table if not exists stats (day date not null, k text not null, n float8 not null default 0, primary key (day, k))`,
  `create table if not exists visits (day date not null, who text not null, dev text, os text, app text, land text, q text, starts int not null default 0, secs int not null default 0, fps float8, low float8, crashes int not null default 0, made timestamptz not null default now(), seen timestamptz not null default now(), primary key (day, who))`,
  `create index if not exists visits_seen on visits (seen)`,
  `create table if not exists errs (id text primary key, msg text not null, at text, dev text, n int not null default 1, made timestamptz not null default now(), seen timestamptz not null default now())`,
  // answers from the YouTube search in the game's Music app, kept for a week so a query is bought once
  `create table if not exists yt (id text primary key, data jsonb not null, made timestamptz not null default now())`,
];
// adds n to a counter that starts again after `secs`, and gives the new total
export async function count(id, secs, n = 1) {
  const [r] = await sql`insert into counts (id, n, till) values (${id}, ${n}, now() + make_interval(secs => ${secs})) on conflict (id) do update set n = case when counts.till < now() then ${n} else counts.n + ${n} end, till = case when counts.till < now() then now() + make_interval(secs => ${secs}) else counts.till end returning n`;
  return Number(r.n);
}
// adds to today's totals (Regina time). Never gets in the way: a failed count is only a missing number.
export async function tally(o) {
  const k = Object.keys(o), n = Object.values(o); if (!k.length || !ready()) return;
  try { await sql`insert into stats (day, k, n) select (now() at time zone 'America/Regina')::date, k, n from unnest(${k}::text[], ${n}::float8[]) as t(k, n) on conflict (day, k) do update set n = stats.n + excluded.n`; } catch (e) { console.log('tally', e?.message?.slice(0, 80)); }
}
