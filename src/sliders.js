// Sliders under a finger. Phone browsers want the small knob itself to be grabbed and often take a sideways drag for a scroll,
// so the whole bar listens to the finger here: touch it anywhere and it follows.
const EDGE = 14;
export function sliders() {
  let i = null, id = 0;
  const set = x => {
    const r = i.getBoundingClientRect(), a = +i.min || 0, b = i.max === '' ? 100 : +i.max, s = +i.step || 1, t = Math.max(0, Math.min(1, (x - r.left - EDGE) / Math.max(1, r.width - EDGE * 2)));
    const v = String(+(a + Math.round(t * (b - a) / s) * s).toFixed(4)); if (v === i.value) return; i.value = v; i.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const find = e => { for (const t of e.changedTouches) if (t.identifier === id) return t; };
  document.addEventListener('touchstart', e => { const q = e.target.closest?.('input[type=range]'); if (!q || i) return; i = q; id = e.changedTouches[0].identifier; e.preventDefault(); set(e.changedTouches[0].clientX); }, { passive: false, capture: true });
  document.addEventListener('touchmove', e => { const t = i && find(e); if (!t) return; e.preventDefault(); if (i.isConnected) set(t.clientX); }, { passive: false, capture: true });
  const end = e => { if (!i || !find(e)) return; const q = i; i = null; q.dispatchEvent(new Event('change', { bubbles: true })); };
  document.addEventListener('touchend', end, true); document.addEventListener('touchcancel', end, true);
}
