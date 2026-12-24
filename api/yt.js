// Searches YouTube for music (official Data API v3, key kept on Vercel) and keeps every answer in the
// database for a week, so the same words are not bought twice. One search costs 101 quota units, so new
// searches are capped per address and per day; repeats from the cache are free.
import { createHash } from 'node:crypto';
import { count, ready, sql, tally } from './_db.js';

const WEEK = 7 * 86400e3;
const no = (why, s) => new Response(JSON.stringify({ error: why }), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const found = items => new Response(JSON.stringify({ items }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
// the search answers with HTML entities in titles; the app escapes text itself, so give it plain text
const plain = s => String(s || '').replace(/&(#x?[\da-f]+|amp|lt|gt|quot|apos);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(Math.min(0x10ffff, +('0' + e.slice(1)) || 0)) : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[e.toLowerCase()]);
// "PT1H2M3S" -> 3723 seconds
const secs = s => { const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(s || ''); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0; };

export async function GET(req) {
  const key = process.env.YOUTUBE_KEY; if (!key || !ready()) return no('off', 503);
  const sf = req.headers.get('sec-fetch-site'); if (sf && sf !== 'same-origin') return no('origin', 403);
  const q = (new URL(req.url).searchParams.get('q') || '').replace(/\s+/g, ' ').trim();
  if (q.length < 2 || q.length > 80) return no('q', 400);
  const id = createHash('sha256').update(q.toLowerCase()).digest('hex');
  const ip = createHash('sha256').update('regina' + (req.headers.get('x-forwarded-for') || '').split(',')[0]).digest('base64url').slice(0, 16);
  try {
    const [old] = await sql`select data, made from yt where id = ${id}`;
    if (old && Date.now() - new Date(old.made).getTime() < WEEK) { await tally({ 'yt.again': 1 }); return found(old.data?.items || []); }
    if (await count(`yt:${ip}`, 86400) > 30) return no('limit', 429);
    if (await count('yt:all', 86400) > 90) return no('limit', 429);
    const hdr = { 'X-Goog-Api-Key': key }, t0 = Date.now();
    const r = await fetch('https://www.googleapis.com/youtube/v3/search?' + new URLSearchParams({ part: 'snippet', type: 'video', videoEmbeddable: 'true', videoCategoryId: '10', maxResults: '20', safeSearch: 'moderate', regionCode: 'CA', q }), { headers: hdr, signal: AbortSignal.timeout(9000) });
    if (!r.ok) { const b = await r.json().catch(() => ({})); console.log('yt', r.status); await tally({ 'yt.fail': 1 }); const full = r.status === 403 && b?.error?.errors?.[0]?.reason === 'quotaExceeded'; return no(full ? 'limit' : 'busy', full ? 429 : 503); }
    const list = (await r.json()).items?.filter(x => x.id?.videoId) || [];
    const lens = new Map();
    if (list.length) {
      const v = await fetch('https://www.googleapis.com/youtube/v3/videos?' + new URLSearchParams({ part: 'contentDetails,status', id: list.map(x => x.id.videoId).join(',') }), { headers: hdr, signal: AbortSignal.timeout(9000) });
      if (!v.ok) { console.log('yt', v.status); await tally({ 'yt.fail': 1 }); return no('busy', 503); }
      for (const x of (await v.json()).items || []) if (x.status?.embeddable !== false) lens.set(x.id, secs(x.contentDetails?.duration));
    }
    const items = list.filter(x => lens.has(x.id.videoId)).map(x => ({ id: x.id.videoId, t: plain(x.snippet?.title), by: plain(x.snippet?.channelTitle), len: lens.get(x.id.videoId), pic: x.snippet?.thumbnails?.medium?.url || x.snippet?.thumbnails?.default?.url || '' }));
    await Promise.all([sql`insert into yt (id, data) values (${id}, ${JSON.stringify({ items })}) on conflict (id) do update set data = excluded.data, made = now()`.catch(e => console.log('keep', e?.message?.slice(0, 80))), tally({ 'yt.new': 1, 'yt.ms': Date.now() - t0 })]);
    return found(items);
  } catch (e) { console.log('yt', e?.name); return no('busy', 503); }
}
