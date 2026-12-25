/* v2 preview shares its address with the live game, so every name in this browser is kept apart. Runs before all game code. */
(() => {
  if (/\/v2$/.test(location.pathname)) return location.replace(location.pathname + '/' + location.search + location.hash);
  const P = 'v2:';
  for (const name of ['localStorage', 'sessionStorage']) {
    let real; try { real = window[name]; real.length; } catch { continue; } // no storage at all: nothing to protect
    const mine = () => { const a = []; for (let i = 0; i < real.length; i++) { const k = real.key(i); if (k.startsWith(P)) a.push(k.slice(P.length)); } return a; };
    const api = { getItem: k => real.getItem(P + k), setItem: (k, v) => real.setItem(P + k, v), removeItem: k => real.removeItem(P + k), clear: () => mine().forEach(k => real.removeItem(P + k)), key: i => mine()[i] ?? null };
    const box = new Proxy(Object.create(null), {
      get: (_, k) => typeof k !== 'string' ? undefined : k === 'length' ? mine().length : k in api ? api[k] : real.getItem(P + k) ?? undefined,
      set: (_, k, v) => (real.setItem(P + k, v), true), deleteProperty: (_, k) => (real.removeItem(P + k), true), has: (_, k) => real.getItem(P + k) !== null, ownKeys: () => mine(),
      getOwnPropertyDescriptor: (_, k) => { const v = real.getItem(P + k); return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true }; } });
    Object.defineProperty(window, name, { get: () => box, configurable: true });
    if (window[name] !== box) { window.stop(); throw Error('v2: cannot keep storage apart'); }
  }
  const F = window.IDBFactory?.prototype;
  if (F) for (const m of ['open', 'deleteDatabase']) { const f = F[m]; F[m] = function (n, ...a) { return f.call(this, P + n, ...a); }; }
  const B = window.BroadcastChannel; if (B) window.BroadcastChannel = class extends B { constructor(n) { super(P + n); } };
})();
