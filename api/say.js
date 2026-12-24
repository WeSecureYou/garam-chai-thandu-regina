// Speaks one Gujarati line with a natural voice (Google Chirp 3 HD, key kept on Vercel) and keeps every result in the database
// (and in the CDN on top), so a line that was spoken before costs nothing. A counter in the database stops it well before the free monthly amount runs out.
import { createHash } from 'node:crypto';
import { count, ready, sql, tally } from './_db.js';
import { sign } from './_say.js';

const VOICES = new Set('Achernar Achird Algenib Algieba Alnilam Aoede Autonoe Callirrhoe Charon Despina Enceladus Erinome Fenrir Gacrux Iapetus Kore Laomedeia Leda Orus Puck Pulcherrima Rasalgethi Sadachbia Sadaltager Schedar Sulafat Umbriel Vindemiatrix Zephyr Zubenelgenubi'.split(' '));
const MONTH = 9e5; // letters; the first million each month are free
const ROOM = 3e8; // bytes of sound to keep; the ones nobody asked for lately go first
const sound = b => new Response(b, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=31536000, s-maxage=31536000, immutable' } });
const no = (why, s) => new Response(JSON.stringify({ error: why }), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function GET(req) {
  const key = process.env.GOOGLE_TTS_KEY; if (!key || !ready()) return no('off', 503);
  const q = new URL(req.url).searchParams, t = (q.get('t') || '').replace(/\s+/g, ' ').trim(), v = q.get('v'), ours = q.get('k') && q.get('k') === sign(q.get('t'));
  if (!t || t.length > (ours ? 320 : 170) || !/[a-z\u0a80-\u0aff]/i.test(t) || !VOICES.has(v)) return no('line', 400);
  if (req.headers.get('sec-fetch-site') !== 'same-origin') return no('origin', 403);
  const ip = createHash('sha256').update('regina' + (req.headers.get('x-forwarded-for') || '').split(',')[0]).digest('base64url').slice(0, 16);
  const id = createHash('sha256').update(v + '|' + t).digest('base64url').slice(0, 27);
  try {
    const [old] = await sql`update clips set uses = uses + 1, used = now() where id = ${id} returning encode(audio, 'base64') as a, letters`;
    if (old) { await tally({ 'say.again': 1, 'say.saved': old.letters }); return sound(Buffer.from(old.a, 'base64')); }
    if (await count(`say:${ours ? 'o' : 'x'}:${ip}`, 86400) > (ours ? 900 : 120)) return no('slow', 429);
    if (await count('tts:' + new Date().toISOString().slice(0, 7), 40 * 86400, t.length) > MONTH) { await tally({ 'say.stop': 1 }); return no('month', 503); }
    const t0 = Date.now(), r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', { method: 'POST', signal: AbortSignal.timeout(9000), headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ input: { text: t }, voice: { languageCode: 'gu-IN', name: 'gu-IN-Chirp3-HD-' + v }, audioConfig: { audioEncoding: 'MP3', speakingRate: 1.06 } }) });
    if (!r.ok) { console.log('say', r.status); await tally({ 'say.fail': 1 }); return no('busy', 503); }
    const a = (await r.json()).audioContent, b = Buffer.from(a, 'base64');
    // what a player typed is kept only as sound, without its text
    await Promise.all([sql`insert into clips (id, voice, line, audio, bytes, letters) values (${id}, ${v}, ${ours ? t : null}, decode(${a}, 'base64'), ${b.length}, ${t.length}) on conflict (id) do nothing`.catch(e => console.log('keep', e?.message?.slice(0, 80))), tally({ 'say.new': 1, 'say.letters': t.length, 'say.ms': Date.now() - t0 }), Math.random() < .02 && sql`delete from clips where id in (select id from (select id, sum(bytes) over (order by used desc, id) as s from clips) q where s > ${ROOM})`.catch(() => {})]);
    return sound(b);
  } catch (e) { console.log('say', e?.name); return no('busy', 503); }
}
