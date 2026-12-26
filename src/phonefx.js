// Movement and sound of the phone. Only transform and opacity move, so it costs the game nothing.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPRING = 'linear(0, .009, .035 2.1%, .141, .281 6.7%, .723 12.9%, .938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, .991, .977 51%, .974 53.8%, .975 57.1%, .997 69.8%, 1.003 76.9%, 1.004 83.8%, 1)';

// Everything on a page rises in one after the other, pictures drive in from the side.
export function enter(root, first) {
  if (!root || calm()) return;
  const kids = [];
  for (const k of root.children) {
    if (/^(BUTTON|HEADER)$/.test(k.tagName) && k.classList.contains('bk') || k.matches('.ub-full,.wa,canvas,.map')) continue;
    if (k.children.length > 3 && k.matches('.bento,.grid,.sg-sale,.gr-list,.cell,.wa-list,.dd-list')) kids.push(...[...k.children].slice(0, 14)); else kids.push(k);
  }
  kids.slice(0, 22).forEach((k, i) => k.animate(
    [{ opacity: 0, transform: `translateY(${first ? 40 : 28}px) scale(.94)` }, { opacity: 1, offset: .3 }, { opacity: 1, transform: 'none' }],
    { duration: 620, delay: 24 + i * 26, easing: SPRING, fill: 'backwards' }));
  root.querySelectorAll('.sg-car:first-child .sg-pic img, .ub-hero-car, .lt-car-img img').forEach(m => m.animate(
    [{ transform: 'translateX(70%) scale(.8)' }, { transform: 'none' }], { duration: 900, delay: 90, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }));
  root.querySelectorAll('.ap i.med').forEach((m, i) => first && i < 12 && m.animate(
    [{ transform: 'scale(.3) rotate(-24deg)' }, { transform: 'none' }], { duration: 700, delay: 160 + i * 28, easing: SPRING, fill: 'backwards' }));
}

// The car in the middle of the rail is the big one; its small picture below lights up.
export function railLight(el) {
  const R = el.querySelector('.sg-rail'), P = el.querySelector('.sg-pick');
  if (!R) return;
  const W = [...R.children]; let was = -1, q = 0;
  const go = () => {
    q = 0;
    const mid = R.scrollLeft + R.clientWidth / 2;
    let at = 0, best = 1e9;
    W.forEach((c, i) => {
      if (c.hidden) return;
      const d = (c.offsetLeft - R.offsetLeft + c.offsetWidth / 2 - mid) / R.clientWidth, a = Math.abs(d);
      if (a < best) { best = a; at = i; }
      if (a < 1.3 && !calm()) c.querySelector('.sg-pic').style.transform = `translateX(${(d * 46).toFixed(1)}%) scale(${(1 - Math.min(.35, a * .35)).toFixed(3)}) rotate(${(d * -5).toFixed(2)}deg)`;
    });
    if (at !== was) { was = at; if (P) { [...P.children].forEach((b, i) => b.classList.toggle('on', i === at)); const b = P.children[at]; P.scrollLeft = b.offsetLeft - P.offsetLeft - (P.clientWidth - b.offsetWidth) / 2; } }
  };
  R.addEventListener('scroll', () => { q ||= requestAnimationFrame(go); }, { passive: true });
  go();
}

// A mouse can pull a strip sideways too; a pull is not a tap.
export function dragStrip(R) {
  let x = 0, from = 0, on = 0;
  const move = e => { const d = e.clientX - x; if (!on && Math.abs(d) < 5) return; if (!on) { on = 1; R.style.scrollSnapType = 'none'; } R.scrollLeft = from - d; };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); R.style.scrollSnapType = ''; if (on) { const no = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', no, { capture: true, once: true }); setTimeout(() => removeEventListener('click', no, true), 60); } on = 0; };
  R.addEventListener('dragstart', e => e.preventDefault());
  R.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; x = e.clientX; from = R.scrollLeft; addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); });
}

// Soft glassy taps, made on the spot. One short voice each.
const NOTE = { rise: [[523, 0], [784, .07], [1175, .14]], open: [[659, 0], [988, .06]], home: [[784, 0], [523, .06]], tap: [[1320, 0]] };
export function ping(G, kind) {
  const A = G?.audio, c = A?.ctx, to = A?.master?.input;
  if (!c || !to || c.state !== 'running') return;
  try {
    for (const [f, at] of NOTE[kind] || NOTE.tap) {
      const t = c.currentTime + .004 + at, g = c.createGain(), long = kind === 'tap' ? .09 : .34;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kind === 'tap' ? .035 : .06, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + long);
      g.connect(to);
      for (const [m, v] of [[1, 1], [2.76, .22]]) { const o = c.createOscillator(), k = c.createGain(); o.frequency.value = f * m; k.gain.value = v; o.connect(k); k.connect(g); o.start(t); o.stop(t + long + .02); if (m === 1) o.onended = () => g.disconnect(); }
    }
  } catch { /* sound is a nicety */ }
}
