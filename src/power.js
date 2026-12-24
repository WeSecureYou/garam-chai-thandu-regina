// What this device can take: which graphics chip it has, the settings for each quality level, and what to do after a crash.
import { LEAN } from './lean.js';

const DESK = {
  low: { px: 1.5, shadow: 1024, range: 42, flakes: 1600, view: 480, traffic: 13, parked: 5, peds: 9, near: 85, props: .55, bloom: false, dancers: 6, samples: 0, ssr: 0, rays: 0, ssrSteps: 0, raySteps: 0 },
  med: { px: 1.3, shadow: 2048, range: 64, flakes: 3600, view: 750, traffic: 25, parked: 8, peds: 21, near: 95, props: .85, bloom: true, dancers: 10, samples: 2, ssr: .72, rays: .78, ssrSteps: 16, raySteps: 10 },
  high: { px: 1.5, shadow: 2560, range: 88, flakes: 7500, view: 1050, traffic: 34, parked: 10, peds: 34, near: 110, props: 1, bloom: true, dancers: 16, samples: 2, ssr: 1, rays: 1, ssrSteps: 22, raySteps: 14 } };
// A phone browser closes a page that takes too much memory, so phones never get the film effects or the big textures.
// Their Mid and High are sharper, with a longer view and busier streets.
const HAND = { low: { ...DESK.low, px: 1.5 }, med: { ...DESK.low, px: 1.75, shadow: 1536, range: 48, view: 540, traffic: 15, peds: 11, props: .7 }, high: { ...DESK.low, px: 2, shadow: 2048, range: 54, view: 600, flakes: 2400, traffic: 17, parked: 6, peds: 13, props: .8, dancers: 8 } };
export const QUAL = LEAN ? HAND : DESK;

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
export const mark = o => { if (!lost) try { sessionStorage[KEY] = JSON.stringify({ ...o, t: Date.now() }); } catch { /* private mode */ } };
addEventListener('pagehide', e => { const o = get(); if (o && !lost && !e.persisted) { o.ok = 1; try { sessionStorage[KEY] = JSON.stringify(o); } catch { /* private mode */ } } });
export const gaveUp = () => { lost = true; const o = get(); if (o) try { sessionStorage[KEY] = JSON.stringify({ ...o, ok: 0, t: Date.now() }); } catch { /* private mode */ } location.reload(); };
