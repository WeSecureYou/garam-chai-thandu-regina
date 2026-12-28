// Player-customizable keyboard bindings and touch/look settings.
// Imported first in main.js so capture-phase translation runs before every other listener.
const LS_KEY = 'gctr-set';
const SYNTH = new WeakSet();
const FORBIDDEN = new Set(['Escape', 'Backquote', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight', 'ContextMenu', 'CapsLock', 'NumLock', 'ScrollLock', 'Fn', 'PrintScreen', 'Pause']);
const VALID_CODE = /^(?:Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-2])|Arrow(?:Up|Down|Left|Right)|Space|Shift(?:Left|Right)|Control(?:Left|Right)|Alt(?:Left|Right)|Enter|Backspace|Minus|Equal|Bracket(?:Left|Right)|Backslash|Semicolon|Quote|Comma|Period|Slash|IntlBackslash|Numpad(?:[0-9]|Add|Subtract|Multiply|Divide|Decimal|Enter)|Insert|Delete|Home|End|PageUp|PageDown)$/;

export const GROUPS = [
  { id: 'move', gu: 'ચાલવું અને ગાડી ચલાવવી', en: 'Moving & driving' },
  { id: 'drive', gu: 'ગાડી', en: 'Driving' },
  { id: 'world', gu: 'લોકો અને જગ્યા', en: 'People & places' },
  { id: 'phone', gu: 'ફોન અને નકશો', en: 'Phone & map' },
  { id: 'plane', gu: 'વિમાન ઉડાવવું', en: 'Flying a plane' },
];

export const ACTIONS = [
  { code: 'KeyW', group: 'move', def: ['KeyW', 'ArrowUp'], gu: 'આગળ / ગેસ', en: 'Forward / gas' },
  { code: 'KeyS', group: 'move', def: ['KeyS', 'ArrowDown'], gu: 'પાછળ / બ્રેક અને રિવર્સ', en: 'Back / brake & reverse' },
  { code: 'KeyA', group: 'move', def: ['KeyA', 'ArrowLeft'], gu: 'ડાબે / ડાબે વાળો', en: 'Left / steer left' },
  { code: 'KeyD', group: 'move', def: ['KeyD', 'ArrowRight'], gu: 'જમણે / જમણે વાળો', en: 'Right / steer right' },
  { code: 'ShiftLeft', group: 'move', def: ['ShiftLeft', 'ShiftRight'], gu: 'દોડવું', en: 'Sprint' },
  { code: 'Space', group: 'move', def: ['Space', ''], gu: 'કૂદકો / હેન્ડબ્રેક / ડ્રિફ્ટ', en: 'Jump / handbrake / drift' },

  { code: 'KeyH', group: 'drive', def: ['KeyH', ''], gu: 'હોર્ન / મુસાફર બોલાવો', en: 'Horn / hail fare' },
  { code: 'KeyN', group: 'drive', def: ['KeyN', ''], gu: 'ન્યુટ્રલ ગિયર / કોલ કાપો', en: 'Neutral gear / decline call', noteGu: 'આવતો ફોન કાપવા પણ આ જ કી છે', noteEn: 'Also declines an incoming call' },
  { code: 'KeyO', group: 'drive', def: ['KeyO', ''], gu: 'દરવાજા લૉક કરો અથવા ખોલો', en: 'Lock or unlock doors' },
  { code: 'KeyX', group: 'drive', def: ['KeyX', ''], gu: 'નાઇટ્રો (દબાવી રાખો)', en: 'Nitrous (hold)', noteGu: 'ટ્યુન કરેલી ગાડીમાં', noteEn: 'In a tuned car' },
  { code: 'KeyC', group: 'drive', def: ['KeyC', ''], gu: 'કેમેરા બદલો', en: 'Camera view' },
  { code: 'KeyF', group: 'drive', def: ['KeyF', ''], gu: 'ગાડીમાં બેસો / ઉતરો', en: 'Get in / out', noteGu: 'વિમાનમાં ફ્લેપ બદલવા પણ', noteEn: 'Also cycles plane flaps' },

  { code: 'KeyE', group: 'world', def: ['KeyE', ''], gu: 'વાત / વાપરો / સ્કિપ', en: 'Talk / use / skip' },
  { code: 'KeyB', group: 'world', def: ['KeyB', ''], gu: 'પટ્ટી વાપરો', en: 'Use bandage' },

  { code: 'KeyP', group: 'phone', def: ['KeyP', ''], gu: 'ફોન', en: 'Phone' },
  { code: 'KeyM', group: 'phone', def: ['KeyM', ''], gu: 'નકશો', en: 'Map' },
  { code: 'KeyR', group: 'phone', def: ['KeyR', ''], gu: 'રેડિયો / આગલું ગીત', en: 'Radio / next station' },
  { code: 'KeyY', group: 'phone', def: ['KeyY', ''], gu: 'કોલ ઉપાડો', en: 'Answer call' },
  { code: 'KeyT', group: 'phone', def: ['KeyT', ''], gu: 'રૂમ ચેટ / પોતાનો જવાબ', en: 'Room chat / own reply' },
  { code: 'KeyJ', group: 'phone', def: ['KeyJ', ''], gu: 'પાછલું ગીત', en: 'Previous song' },
  { code: 'KeyK', group: 'phone', def: ['KeyK', ''], gu: 'ગીત ચાલુ / બંધ', en: 'Play / pause song' },
  { code: 'KeyL', group: 'phone', def: ['KeyL', ''], gu: 'આગલું ગીત', en: 'Next song' },
  { code: 'KeyU', group: 'phone', def: ['KeyU', ''], gu: 'CarPlay પેનલ ખોલો / બંધ કરો', en: 'Open / close CarPlay panel', noteGu: 'ગાડીમાં જ', noteEn: 'In a car' },

  { code: 'KeyG', group: 'plane', def: ['KeyG', ''], gu: 'લેન્ડિંગ ગિયર', en: 'Landing gear' },
];

export const DEFAULTS = Object.fromEntries(ACTIONS.map(a => [a.code, [...a.def]]));
export const ACTION_BY_CODE = Object.fromEntries(ACTIONS.map(a => [a.code, a]));

export const PAD_DEFAULTS = { size: 100, opacity: 100, left: false, steer: 100, look: 100, mlook: 100, invY: false };

const SHORT_CODE = {
  E: 'KeyE', F: 'KeyF', H: 'KeyH', M: 'KeyM', P: 'KeyP', R: 'KeyR', N: 'KeyN',
  X: 'KeyX', C: 'KeyC', B: 'KeyB', Y: 'KeyY', T: 'KeyT', G: 'KeyG', J: 'KeyJ', K: 'KeyK', L: 'KeyL', U: 'KeyU',
  W: 'KeyW', A: 'KeyA', S: 'KeyS', D: 'KeyD', Space: 'Space', Shift: 'ShiftLeft',
};

const NAMES = {
  Space: 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  ShiftLeft: 'Shift', ShiftRight: 'R-Shift', ControlLeft: 'Ctrl', ControlRight: 'R-Ctrl',
  AltLeft: 'Alt', AltRight: 'R-Alt', Enter: 'Enter', NumpadEnter: 'Num Enter',
  Backspace: 'Backspace', Minus: '−', Equal: '=', BracketLeft: '[', BracketRight: ']',
  Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
  IntlBackslash: '\\', Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End',
  PageUp: 'PgUp', PageDown: 'PgDn', NumpadAdd: 'Num +', NumpadSubtract: 'Num −',
  NumpadMultiply: 'Num ×', NumpadDivide: 'Num /', NumpadDecimal: 'Num .',
};

let bindings = Object.fromEntries(ACTIONS.map(a => [a.code, [...a.def]]));
let physMap = new Map();       // physicalCode -> defCode (only entries that translate)
let nativePass = new Set();    // physicalCodes bound to a defCode that owns them by default
let blockedDefs = new Set();   // default codes moved away with no action bound to them
let customActive = false;
let capturing = false;
let layoutMap = null;
const held = new Map();        // physicalCode -> dispatchedCode (or null if passed through)

// Try keyboard layout map so AZERTY / QWERTZ keyboards show the printed letter.
function loadLayout() {
  if (!navigator.keyboard?.getLayoutMap) return;
  navigator.keyboard.getLayoutMap().then(m => { layoutMap = m; }).catch(() => {});
}

export function isValidCode(c) {
  return typeof c === 'string' && VALID_CODE.test(c) && !FORBIDDEN.has(c);
}

export function codeFromShort(k) {
  if (!k) return '';
  if (ACTION_BY_CODE[k]) return k;
  return SHORT_CODE[k] || (/^[A-Z]$/.test(k) ? 'Key' + k : '');
}

export function codeLabel(c) {
  if (!c) return '';
  if (NAMES[c]) return NAMES[c];
  const mapped = layoutMap?.get?.(c);
  if (mapped && mapped.length === 1) return mapped.toUpperCase();
  if (/^Key[A-Z]$/.test(c)) return c.slice(3);
  if (/^Digit[0-9]$/.test(c)) return c.slice(5);
  if (/^Numpad[0-9]$/.test(c)) return 'Num ' + c.slice(6);
  return c;
}

export function keyName(defCode) {
  const dc = codeFromShort(defCode) || defCode;
  const b = bindings[dc];
  const code = b ? (b[0] || b[1] || dc) : dc;
  return codeLabel(code);
}

export function getBinding(defCode) {
  const b = bindings[defCode] || DEFAULTS[defCode];
  return b ? [b[0] || '', b[1] || ''] : ['', ''];
}

export function isChanged(defCode) {
  const b = bindings[defCode] || DEFAULTS[defCode];
  const d = DEFAULTS[defCode];
  return !!d && (b[0] !== d[0] || b[1] !== d[1]);
}

export function changedCount() {
  let n = 0;
  for (const a of ACTIONS) if (isChanged(a.code)) n++;
  return n;
}

export function setCapturing(on) {
  capturing = !!on;
  if (capturing) releaseAll();
}

export function findOwner(code, excludeDef, excludeSlot) {
  if (!code) return null;
  for (const a of ACTIONS) {
    const b = bindings[a.code];
    for (let i = 0; i < 2; i++) {
      if (a.code === excludeDef && i === excludeSlot) continue;
      if (b[i] === code) return { defCode: a.code, slot: i, action: a };
    }
  }
  return null;
}

function sameArr(a, b) {
  return a[0] === b[0] && a[1] === b[1];
}

// Validate untrusted key overrides (from localStorage or database) against known codes and uniqueness.
export function sanitizeKeys(raw) {
  const out = Object.fromEntries(ACTIONS.map(a => [a.code, [...a.def]]));
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const claimed = new Set();

  // First pass: apply valid explicit custom entries.
  const touched = new Set();
  for (const a of ACTIONS) {
    const v = src[a.code];
    if (!Array.isArray(v)) continue;
    let m = isValidCode(v[0]) ? v[0] : '';
    let s = isValidCode(v[1]) ? v[1] : '';
    if (m && claimed.has(m)) m = '';
    if (s && (s === m || claimed.has(s))) s = '';
    if (!m && s) { m = s; s = ''; }
    if (!m) continue; // never leave an action without a key
    out[a.code] = [m, s];
    claimed.add(m);
    if (s) claimed.add(s);
    touched.add(a.code);
  }

  // Second pass: resolve collisions on untouched defaults.
  for (const a of ACTIONS) {
    if (touched.has(a.code)) continue;
    let [m, s] = out[a.code];
    if (m && claimed.has(m)) m = '';
    if (s && (s === m || claimed.has(s))) s = '';
    if (!m && s) { m = s; s = ''; }
    if (!m) {
      // An older save may already use a newly introduced default (e.g. O for the horn).
      // Prefer a key freed by that save. Never steal another action's primary or alternate.
      const reserved = new Set(Object.values(out).flat());
      const freed = ACTIONS.flatMap(action => action.def);
      const extra = Array.from({ length: 12 }, (_, i) => 'F' + (i + 1));
      m = [...freed, ...extra].find(code => code && !claimed.has(code) && !reserved.has(code));
    }
    out[a.code] = [m, s];
    claimed.add(m);
    if (s) claimed.add(s);
  }

  // Build minimal diff object to persist.
  const diff = {};
  for (const a of ACTIONS) {
    if (!sameArr(out[a.code], a.def)) diff[a.code] = [...out[a.code]];
  }
  return { full: out, diff };
}

function rebuildMaps() {
  physMap = new Map();
  nativePass = new Set();
  blockedDefs = new Set();
  const hasDiff = ACTIONS.some(a => !sameArr(bindings[a.code], a.def));
  customActive = hasDiff;
  if (!hasDiff) return;

  const assigned = new Set();
  for (const a of ACTIONS) {
    const b = bindings[a.code];
    for (const code of b) {
      if (!code) continue;
      assigned.add(code);
      if (a.def.includes(code)) {
        // Keep physical key native when it still belongs to its own default action
        // (so ArrowUp still pitches the plane when only other keys are changed).
        nativePass.add(code);
      } else {
        physMap.set(code, a.code);
      }
    }
  }
  for (const a of ACTIONS) {
    for (const defKey of a.def) {
      if (defKey && !assigned.has(defKey)) blockedDefs.add(defKey);
    }
  }
}

export function sanitizePad(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const num = (v, lo, hi, d) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d;
  };
  return {
    size: num(s.size, 80, 130, PAD_DEFAULTS.size),
    opacity: num(s.opacity, 40, 100, PAD_DEFAULTS.opacity),
    left: !!s.left,
    steer: num(s.steer, 50, 180, PAD_DEFAULTS.steer),
    look: num(s.look, 50, 180, PAD_DEFAULTS.look),
    mlook: num(s.mlook, 50, 200, PAD_DEFAULTS.mlook),
    invY: !!s.invY,
  };
}

export function applyPad(G) {
  const p = sanitizePad(G?.set?.pad);
  if (G?.set) {
    const isDef = p.size === 100 && p.opacity === 100 && !p.left && p.steer === 100 && p.look === 100 && p.mlook === 100 && !p.invY;
    if (!isDef || G.set.pad) G.set.pad = p;
  }
  const root = document.documentElement?.style;
  if (root) {
    root.setProperty('--pad-scale', (p.size / 100).toFixed(2));
    root.setProperty('--pad-op', (p.opacity / 100).toFixed(2));
  }
  document.body?.classList.toggle('pad-left', !!p.left);
  return p;
}

export function getPad(G) {
  return sanitizePad(G?.set?.pad);
}

export function setPad(G, patch) {
  const next = sanitizePad({ ...getPad(G), ...patch });
  G.set.pad = next;
  applyPad(G);
  G.persist?.();
  G.cloud?.own?.();
  return next;
}

export function resetPad(G) {
  const next = { ...PAD_DEFAULTS };
  G.set.pad = next;
  applyPad(G);
  G.persist?.();
  G.cloud?.own?.();
  return next;
}

export function lookMul(G, isTouch) {
  const p = G?.set?.pad;
  if (!p) return { x: 1, y: 1 };
  const s = (isTouch ? (p.look ?? 100) : (p.mlook ?? 100)) / 100;
  return { x: s, y: p.invY ? -s : s };
}

export function applyKeys(G) {
  if (G) G.applyKeys = () => applyKeys(G);
  const raw = G?.set?.keys;
  const { full, diff } = sanitizeKeys(raw);
  bindings = full;
  rebuildMaps();
  if (G?.set) {
    if (Object.keys(diff).length) G.set.keys = diff;
    else delete G.set.keys;
  }
  applyPad(G);
  loadLayout();
}

function commitKeys(G) {
  const diff = {};
  for (const a of ACTIONS) {
    if (!sameArr(bindings[a.code], a.def)) diff[a.code] = [...bindings[a.code]];
  }
  if (Object.keys(diff).length) G.set.keys = diff;
  else delete G.set.keys;
  rebuildMaps();
  G.persist?.();
  G.cloud?.own?.();
}

export function setBinding(G, defCode, slot, newCode) {
  const b = [...getBinding(defCode)];
  if (!newCode) {
    if (slot === 1) {
      b[1] = '';
      bindings[defCode] = b;
      commitKeys(G);
      return true;
    }
    return false; // main key cannot be empty
  }
  if (!isValidCode(newCode)) return false;
  // If same key already in the other slot of this action, just swap slots
  const otherSlot = 1 - slot;
  if (b[otherSlot] === newCode) {
    b[otherSlot] = b[slot];
    b[slot] = newCode;
    if (!b[0] && b[1]) { b[0] = b[1]; b[1] = ''; }
    bindings[defCode] = b;
    commitKeys(G);
    return true;
  }
  if (findOwner(newCode, defCode, slot)) return false;
  b[slot] = newCode;
  if (!b[0] && b[1]) { b[0] = b[1]; b[1] = ''; }
  bindings[defCode] = b;
  commitKeys(G);
  return true;
}

// Atomically move or swap `newCode` from its current owner into (defCode, slot) without leaving any action keyless.
export function swapBinding(G, defCode, slot, newCode) {
  const owner = findOwner(newCode, defCode, slot);
  if (!owner) return setBinding(G, defCode, slot, newCode);
  const mine = [...getBinding(defCode)];
  const theirs = [...getBinding(owner.defCode)];
  const displaced = mine[slot] || '';

  if (owner.defCode === defCode) {
    mine[owner.slot] = displaced;
    mine[slot] = newCode;
    if (!mine[0] && mine[1]) { mine[0] = mine[1]; mine[1] = ''; }
    bindings[defCode] = mine;
    commitKeys(G);
    return true;
  }

  // Put newCode into target slot.
  mine[slot] = newCode;
  if (displaced) {
    theirs[owner.slot] = displaced;
  } else if (owner.slot === 1 && theirs[0]) {
    // Owner still has its main key; safe to just clear its second slot.
    theirs[1] = '';
  } else if (mine[0] && mine[0] !== newCode) {
    // Target slot was an empty second slot and owner needs a key; swap with target's main key.
    theirs[owner.slot] = mine[0];
    mine[0] = newCode;
    mine[1] = '';
  } else {
    return false;
  }
  if (!mine[0] && mine[1]) { mine[0] = mine[1]; mine[1] = ''; }
  if (!theirs[0] && theirs[1]) { theirs[0] = theirs[1]; theirs[1] = ''; }
  bindings[defCode] = mine;
  bindings[owner.defCode] = theirs;
  commitKeys(G);
  return true;
}

export function resetAction(G, defCode) {
  const d = DEFAULTS[defCode];
  if (!d) return;
  // Release any conflicting owners safely by swapping them back to their defaults if needed.
  const want = [...d];
  const cur = [...getBinding(defCode)];
  for (let i = 0; i < 2; i++) {
    const code = want[i];
    if (!code) { cur[i] = ''; continue; }
    const owner = findOwner(code, defCode, i);
    if (owner && owner.defCode !== defCode) {
      const ob = [...getBinding(owner.defCode)];
      const give = cur[i] && cur[i] !== code && !want.includes(cur[i]) ? cur[i] : '';
      if (give) ob[owner.slot] = give;
      else if (owner.slot === 1 && ob[0]) ob[1] = '';
      else if (owner.defCode && ob[1 - owner.slot]) { ob[owner.slot] = ob[1 - owner.slot]; ob[1 - owner.slot] = ''; }
      else {
        // Put the owner back to its own default if free, otherwise keep swap clean.
        const od = DEFAULTS[owner.defCode]?.[0];
        if (od && !findOwner(od, owner.defCode, owner.slot) && od !== code) ob[owner.slot] = od;
        else continue;
      }
      bindings[owner.defCode] = ob;
    }
    cur[i] = code;
  }
  if (!cur[0] && cur[1]) { cur[0] = cur[1]; cur[1] = ''; }
  bindings[defCode] = cur;
  commitKeys(G);
}

export function resetAllKeys(G) {
  bindings = Object.fromEntries(ACTIONS.map(a => [a.code, [...a.def]]));
  commitKeys(G);
}

function syntheticKeyValue(code) {
  if (code === 'Space') return ' ';
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Shift/.test(code)) return 'Shift';
  if (/^Control/.test(code)) return 'Control';
  if (/^Alt/.test(code)) return 'Alt';
  if (code === 'Enter' || code === 'NumpadEnter') return 'Enter';
  if (code === 'Backspace') return 'Backspace';
  return code;
}

function isEditable(el) {
  if (!el || typeof el !== 'object') return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable;
}

function dispatchSynth(type, src, code, target) {
  const tgt = target && typeof target.dispatchEvent === 'function' ? target : window;
  const ev = new KeyboardEvent(type, {
    code,
    key: syntheticKeyValue(code),
    bubbles: true,
    cancelable: true,
    repeat: !!src?.repeat,
    ctrlKey: !!src?.ctrlKey,
    metaKey: !!src?.metaKey,
    shiftKey: !!src?.shiftKey,
    altKey: !!src?.altKey,
    location: src?.location || 0,
  });
  SYNTH.add(ev);
  tgt.dispatchEvent(ev);
}

function releaseAll() {
  if (!held.size) return;
  const entries = [...held.entries()];
  held.clear();
  for (const [, mapped] of entries) {
    if (mapped) dispatchSynth('keyup', null, mapped, window);
  }
}

function onKeyDown(e) {
  if (SYNTH.has(e) || capturing) return;
  const phys = e.code;
  if (!phys || phys === 'Escape' || phys === 'Backquote') return;
  if (e.ctrlKey || e.metaKey || isEditable(e.target)) return;
  if (!customActive) return;

  const mapped = physMap.get(phys);
  if (mapped) {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) held.set(phys, mapped);
    dispatchSynth('keydown', e, mapped, e.target);
    return;
  }
  if (nativePass.has(phys)) return;
  if (blockedDefs.has(phys)) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}

function onKeyUp(e) {
  if (SYNTH.has(e) || capturing) return;
  const phys = e.code;
  if (!phys || phys === 'Escape' || phys === 'Backquote') return;
  // Always release the exact default code that keydown pressed, even if bindings changed mid-hold.
  if (held.has(phys)) {
    const mapped = held.get(phys);
    held.delete(phys);
    if (mapped) {
      e.preventDefault();
      e.stopImmediatePropagation();
      dispatchSynth('keyup', e, mapped, e.target);
    }
    return;
  }
  if (!customActive) return;
  if (isEditable(e.target)) return;
  const mapped = physMap.get(phys);
  if (mapped) {
    e.preventDefault();
    e.stopImmediatePropagation();
    dispatchSynth('keyup', e, mapped, e.target);
    return;
  }
  if (nativePass.has(phys)) return;
  if (blockedDefs.has(phys)) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}

// Install capture-phase listeners immediately on module import (before main.js and other modules).
let installed = false;
function install() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  try {
    const saved = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
    if (saved && typeof saved === 'object') {
      const { full } = sanitizeKeys(saved.keys);
      bindings = full;
      rebuildMaps();
    }
  } catch { /* ignore private mode or corrupt storage */ }
  loadLayout();
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('blur', releaseAll, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
}
install();
