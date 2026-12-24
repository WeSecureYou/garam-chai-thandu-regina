// Creates the tables. Run once: DATABASE_URL=... node tools/db.mjs
import { sql, SCHEMA } from '../api/_db.js';
for (const s of SCHEMA) await sql(Object.assign([s], { raw: [s] }));
console.log('tables ready:', (await sql`select table_name from information_schema.tables where table_schema = 'public' order by 1`).map(r => r.table_name).join(', '));
