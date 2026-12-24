// Speaks one Gujarati line with a natural voice (Google Chirp 3 HD, key kept on Vercel) and lets the CDN keep the result, so a
// line that was spoken before costs nothing. A counter in the database stops it well before the free monthly amount runs out.
import { createHash } from 'node:crypto';
import { count, ready } from './_db.js';
import { sign } from './_say.js';

const VOICES = new Set('Achernar Achird Algenib Algieba Alnilam Aoede Autonoe Callirrhoe Charon Despina Enceladus Erinome Fenrir Gacrux Iapetus Kore Laomedeia Leda Orus Puck Pulcherrima Rasalgethi Sadachbia Sadaltager Schedar Sulafat Umbriel Vindemiatrix Zephyr Zubenelgenubi'.split(' '));
const MONTH = 9e5; // letters; the first million each month are free
const no = (why, s) => new Response(JSON.stringify({ error: why }), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function GET(req) {
  const key = process.env.GOOGLE_TTS_KEY; if (!key || !ready()) return no('off', 503);
  const q = new URL(req.url).searchParams, t = (q.get('t') || '').replace(/\s+/g, ' ').trim(), v = q.get('v'), ours = q.get('k') && q.get('k') === sign(q.get('t'));
  if (!t || t.length > (ours ? 320 : 170) || !/[a-z\u0a80-\u0aff]/i.test(t) || !VOICES.has(v)) return no('line', 400);
  if (req.headers.get('sec-fetch-site') !== 'same-origin') return no('origin', 403);
  const ip = createHash('sha256').update('regina' + (req.headers.get('x-forwarded-for') || '').split(',')[0]).digest('base64url').slice(0, 16);
  try {
    if (await count(`say:${ours ? 'o' : 'x'}:${ip}`, 86400) > (ours ? 900 : 120)) return no('slow', 429);
    if (await count('tts:' + new Date().toISOString().slice(0, 7), 40 * 86400, t.length) > MONTH) return no('month', 503);
    const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', { method: 'POST', signal: AbortSignal.timeout(9000), headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ input: { text: t }, voice: { languageCode: 'gu-IN', name: 'gu-IN-Chirp3-HD-' + v }, audioConfig: { audioEncoding: 'MP3', speakingRate: 1.06 } }) });
    if (!r.ok) { console.log('say', r.status); return no('busy', 503); }
    return new Response(Buffer.from((await r.json()).audioContent, 'base64'), { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=31536000, s-maxage=31536000, immutable' } });
  } catch (e) { console.log('say', e?.name); return no('busy', 503); }
}
