// What this device can take: which graphics chip it has, the settings for each quality level, and what to do after a crash.
import { LEAN, CAP } from './lean.js';

const DESK = {
  low: { px: 1.5, shadow: 1024, range: 42, sunNear: 0, sunNearMap: 0, flakes: 1600, view: 480, traffic: 13, parked: 5, peds: 9, near: 85, props: .55, bloom: false, dancers: 6, samples: 0, ssr: 0, rays: 0, ssrSteps: 0, raySteps: 0 },
  med: { px: 1.3, shadow: 2048, range: 64, sunNear: 16, sunNearMap: 2048, flakes: 3600, view: 750, traffic: 25, parked: 8, peds: 21, near: 95, props: .85, bloom: true, dancers: 10, samples: 2, ssr: .72, rays: .78, ssrSteps: 16, raySteps: 10 },
  high: { px: 1.5, shadow: 2560, range: 88, sunNear: 18, sunNearMap: 2048, flakes: 7500, view: 1050, traffic: 34, parked: 10, peds: 34, near: 110, props: 1, bloom: true, dancers: 16, samples: 2, ssr: 1, rays: 1, ssrSteps: 16, raySteps: 14 } };
// A phone browser closes a page that takes too much memory, so phones never get the film effects or the big textures.
// Their Mid and High are sharper, with a longer view and busier streets.
const HAND = { low: { ...DESK.low, px: 1.5 }, med: { ...DESK.low, px: 1.75, shadow: 1536, range: 48, view: 540, traffic: 15, peds: 11, props: .7 }, high: { ...DESK.low, px: 2, shadow: 2048, range: 54, view: 600, flakes: 2400, traffic: 17, parked: 6, peds: 13, props: .8, dancers: 8 } };
export const QUAL = LEAN ? HAND : DESK;

// How far this device has to be spared, 0 to 3. A tablet starts at 1: a phone's memory behind a screen three times as big.
// Each time the graphics chip gives up, or the page is killed while opening, it goes one step further, so the same
// failure never comes round twice. px is the most pixels drawn (millions), tex the largest picture kept on the chip.
const LKEY = 'gctrLite', keep = o => { try { localStorage[LKEY] = JSON.stringify(o); } catch { /* private mode */ } }, held = () => { try { const o = JSON.parse(localStorage[LKEY] || 'null'); return o && Date.now() - o.t < 5 * 864e5 ? o : {}; } catch { return {}; } };
const tablet = LEAN && Math.min(screen.width, screen.height) > 600, floor = tablet ? 1 : 0;
export const spent = !!held().why; // the last page ended because the graphics chip gave up
export let fell = ''; // what went wrong last time, for the owner's numbers page
{ const o = held(); if (o.open && Date.now() - o.open < 18e4) { fell = 'page killed while opening'; keep({ n: Math.min(3, Math.max(floor, o.n || 0) + 1), t: Date.now(), bad: (o.bad || 0) + 1 }); } else if (o.why) { fell = o.why; keep({ ...o, why: '' }); } }
const ask = +new URLSearchParams(location.search).get('lite'); // ?lite=1 to 3 asks for a lighter game by hand
export const LITE = ask >= 1 && ask <= 3 ? Math.floor(ask) : LEAN ? Math.max(floor, held().n || 0) : Math.max(0, (held().n || 0) - 1); // a computer gets a second chance first
export const SPARE = [{ px: LEAN ? 1.6 : 99, tex: 0 }, { px: 1.05, tex: 512 }, { px: .75, tex: 512 }, { px: .5, tex: 512 }][LITE];
if (LITE) CAP.model = [0, 384, 256, 256][LITE];
if (LITE) for (const k in QUAL) { const q = QUAL[k], m = [0, 1, .75, .55][LITE]; if (LITE > 1 || k === 'low') Object.assign(q, { ...DESK.low, px: Math.min(q.px, 1.5), shadow: [0, 1024, 512, 256][LITE], range: [0, 38, 32, 26][LITE], view: [0, 400, 240, 200][LITE], traffic: Math.round(9 * m), peds: Math.round(7 * m), parked: 3, flakes: 900, props: .4, dancers: 4 }); }
// called when loading starts, and again once the game has been on screen for a while
export const opening = on => { const o = held(); keep({ n: o.n || 0, t: o.t || Date.now(), bad: on ? o.bad || 0 : 0, why: o.why || '', open: on ? Date.now() : 0 }); };
export const sharp = (w, h, q) => Math.min(devicePixelRatio || 1, q, Math.sqrt(SPARE.px * 1e6 / (w * h)));

export const chip = (() => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return ''; const e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } })();
// the browser is drawing on the processor: hardware acceleration is off
export const noChip = /swiftshader|llvmpipe|software|basic render/i.test(chip);
export const weak = noChip || LEAN || (navigator.hardwareConcurrency || 8) < 4 || (navigator.deviceMemory || 8) < 4 || /mali|adreno|powervr|videocore/i.test(chip) || /intel/i.test(chip) && !/\barc\b/i.test(chip) || /radeon(\(tm\))?( rx)? (vega|graphics|r[2-7]\b|hd)/i.test(chip) || /geforce (mx|gt |8|9)/i.test(chip);
if (!weak && (devicePixelRatio || 1) < 1.5) DESK.med.samples = DESK.high.samples = 4; // cleaner edges: the fine gaps between body panels stay lines instead of dots

// While you play, a small note says where you are. If the page dies (phones do that when memory runs out) the note is
// still there on the next load: the game comes back lighter, in the same spot and the same room.
const KEY = 'gctrLive', get = () => { try { return JSON.parse(sessionStorage[KEY] || 'null'); } catch { return null; } };
let lost = false;
export const died = (() => { const o = get(); try { delete sessionStorage[KEY]; } catch { /* private mode */ } return o && !o.ok && Date.now() - o.t < 18e4 ? o : null; })();
// another graphics level asked for in play: the page opens again on it, in the same spot, behind the loading picture
export const again = o => { const was = get(); lost = true; opening(0); try { if (o || was) sessionStorage[KEY] = JSON.stringify({ ...was, ...o, ok: 0, chosen: 1, t: Date.now() }); } catch { /* private mode */ } const u = new URL(location.href); u.searchParams.delete('q'); if (u.href === location.href) location.reload(); else location.replace(u.href); };
export const mark = o => { if (!lost) try { sessionStorage[KEY] = JSON.stringify({ ...o, t: Date.now() }); } catch { /* private mode */ } };
addEventListener('pagehide', e => { const o = get(); if (o && !lost && !e.persisted) { o.ok = 1; try { sessionStorage[KEY] = JSON.stringify(o); } catch { /* private mode */ } } });
// leaving on purpose is not a failure, unless it took so long to open that somebody gave up waiting
document.addEventListener('visibilitychange', () => { if (document.hidden && !lost && held().open) opening(0); });
addEventListener('pagehide', () => { const o = held(); if (o.open && !lost && Date.now() - o.open < 7e4) opening(0); });
export const gaveUp = (low, words) => {
  if (lost) return; if (document.hidden) { addEventListener('visibilitychange', () => location.reload(), { once: true }); lost = true; return; } // put away in the background: nothing is wrong
  lost = true; const o = get() || {}, l = held(), bad = (l.bad || 0) + 1; keep({ n: low ? Math.min(LEAN ? 3 : 4, Math.max(floor, l.n || 0) + 1) : l.n || 0, t: Date.now(), bad, why: 'graphics chip gave up at step ' + LITE + (l.open ? ' while opening' : '') });
  try { sessionStorage[KEY] = JSON.stringify({ ...o, ok: 0, t: Date.now() }); } catch { /* private mode */ }
  for (const c of document.querySelectorAll('canvas')) if (c.id !== 'c') c.width = c.height = 1; dispatchEvent(new Event('gctr-stop'));
  if (bad < 5) return void setTimeout(() => location.reload(), 1400); // a moment for the old page's memory to be handed back
  // still failing after every step: say so instead of going round and round
  keep({ n: 3, t: Date.now(), bad: 0 }); const d = document.createElement('div'); d.id = 'load'; d.innerHTML = `<div class="logo"><b>ગરમ ચા,</b><b class="ic">ઠંડું રેજાઈના</b></div><p>${words}</p><button>ફરી ખોલ · Try again</button>`; document.getElementById('load')?.remove(); document.body.append(d); d.querySelector('button').onclick = () => location.reload();
};
