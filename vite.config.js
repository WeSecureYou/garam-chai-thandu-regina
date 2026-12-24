import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
// browsers keep people/ and scan/ for a day; the address carries a fingerprint of the files so new code never meets old files
const mark = d => { const h = createHash('md5'); for (const f of readdirSync(d, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`).sort()) h.update(f.slice(d.length)).update(readFileSync(f)); return JSON.stringify('?v=' + h.digest('hex').slice(0, 10)); };
export default defineConfig({ base: './', define: { __PEOPLE__: mark('public/people'), __SCAN__: mark('public/scan') }, build: { target: 'es2022', chunkSizeWarningLimit: 3000 } });
