// The database (Neon Postgres). DATABASE_URL is set by Vercel and never leaves the server.
import { neon } from '@neondatabase/serverless';
let q = null;
export const sql = (s, ...v) => (q ||= globalThis.testSql || neon(process.env.DATABASE_URL))(s, ...v);
export const ready = () => !!(globalThis.testSql || process.env.DATABASE_URL);
export const SCHEMA = [
  `create table if not exists users (id text primary key, name text, pass text, rec text, prefs jsonb not null default '{}', made timestamptz not null default now(), seen timestamptz not null default now())`,
  `create unique index if not exists users_name on users (lower(name))`,
  `create table if not exists sessions (id text primary key, uid text not null references users on delete cascade, seen timestamptz not null default now())`,
  `create index if not exists sessions_uid on sessions (uid)`,
  `create table if not exists servers (id text primary key, name text not null, pass text, owner text not null references users on delete cascade, host text, host_at timestamptz, world jsonb not null default '{}', made timestamptz not null default now(), seen timestamptz not null default now())`,
  `create unique index if not exists servers_name on servers (lower(name))`,
  `create table if not exists members (srv text not null references servers on delete cascade, uid text not null references users on delete cascade, nick text, made timestamptz not null default now(), seen timestamptz not null default now(), primary key (srv, uid))`,
  `create index if not exists members_uid on members (uid)`,
  `create table if not exists saves (id text primary key, uid text not null references users on delete cascade, srv text references servers on delete cascade, name text not null default '', sum jsonb not null default '{}', data jsonb not null, rev int not null default 1, seen timestamptz not null default now())`,
  `create index if not exists saves_uid on saves (uid)`,
  `create unique index if not exists saves_srv on saves (uid, srv) where srv is not null`,
  `create table if not exists counts (id text primary key, n bigint not null default 0, till timestamptz not null)`,
];
// adds n to a counter that starts again after `secs`, and gives the new total
export async function count(id, secs, n = 1) {
  const [r] = await sql`insert into counts (id, n, till) values (${id}, ${n}, now() + make_interval(secs => ${secs})) on conflict (id) do update set n = case when counts.till < now() then ${n} else counts.n + ${n} end, till = case when counts.till < now() then now() + make_interval(secs => ${secs}) else counts.till end returning n`;
  return Number(r.n);
}
