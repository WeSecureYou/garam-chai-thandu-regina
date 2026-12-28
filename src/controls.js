// Controls customization page for keyboard/mouse (desktop) and touch controls (phone).
import './controls.css';
import {
  GROUPS, ACTIONS, keyName, codeLabel, getBinding, isChanged, changedCount,
  isValidCode, findOwner, setBinding, swapBinding, resetAction, resetAllKeys,
  setCapturing, getPad, setPad, resetPad,
} from './keys.js';

const X = (gu, en) => ({ gu, en });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ICON = {
  move: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>',
  drive: '<svg viewBox="0 0 24 24"><path d="M5 16l2-6h10l2 6M4 16h16v3H4zM7 19v2M17 19v2"/></svg>',
  world: '<svg viewBox="0 0 24 24"><path d="M4 5h16v10H10l-4 4v-4H4z"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2"/></svg>',
  plane: '<svg viewBox="0 0 24 24"><path d="M12 3v18M5 13l7-4 7 4M9 19l3-2 3 2"/></svg>',
  mouse: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="5"/><path d="M12 7v4"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.7M4 4v4.7h4.7"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12l4.5 4.5L19 7"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
};

function labelOf(hud, o) {
  const l = hud.lang();
  return l === 'en' ? esc(o.en) : l === 'gu' ? esc(o.gu) : `${esc(o.gu)}<small>${esc(o.en)}</small>`;
}
function shortOf(hud, o) {
  const l = hud.lang();
  return l === 'en' ? o.en : o.gu;
}
function inlineOf(hud, o) {
  const l = hud.lang();
  return l === 'en' ? o.en : l === 'gu' ? o.gu : `${o.gu} / ${o.en}`;
}

export function openControls(hud, back, mode = 'keys') {
  const G = hud.G;
  const isTouch = mode === 'pad';
  let listen = null;     // { defCode, slot }
  let swallowUp = '';    // prevent bound Space/Enter keyup from re-clicking focused keycap
  let conflict = null;   // { defCode, slot, newCode, owner }
  let notice = null;     // { gu, en, err? }
  let confirmAll = false;
  let group = G.player.car ? 'drive' : 'move';
  let pvTab = G.player.car ? 'car' : 'foot';    // 'foot' | 'car'
  let savedTimer = 0;

  let s = hud.open('<div class="ctl-wrap"></div>', () => {
    setCapturing(false);
    removeEventListener('keydown', onKey, true);
    removeEventListener('keyup', onKeyUp, true);
    clearTimeout(savedTimer);
  });
  s.classList.add('ctl-sheet');
  hud.back(s, () => {
    setCapturing(false);
    removeEventListener('keydown', onKey, true);
    removeEventListener('keyup', onKeyUp, true);
    clearTimeout(savedTimer);
    back?.();
  });
  const backBtn = s.querySelector('.back');

  const flashSaved = () => {
    const el = s.querySelector('.ctl-saved');
    if (!el) return;
    el.classList.add('on');
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => el.classList.remove('on'), 1800);
  };

  const stopListen = () => {
    listen = null;
    setCapturing(false);
  };

  const onKeyUp = e => {
    if (!s.isConnected) {
      removeEventListener('keyup', onKeyUp, true);
      return;
    }
    if (listen || (swallowUp && e.code === swallowUp)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code === swallowUp) swallowUp = '';
    }
  };

  const onKey = e => {
    if (!s.isConnected) {
      stopListen();
      removeEventListener('keydown', onKey, true);
      removeEventListener('keyup', onKeyUp, true);
      return;
    }
    if (!listen) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const { defCode, slot } = listen;
    const code = e.code;
    swallowUp = code;

    if (code === 'Escape') {
      stopListen();
      notice = null;
      draw();
      return;
    }
    if (code === 'Backspace' && slot === 1) {
      stopListen();
      setBinding(G, defCode, 1, '');
      notice = null;
      draw(true);
      return;
    }
    if (!isValidCode(code)) {
      notice = { ...X('આ કી વાપરી શકાતી નથી. બીજી કી દબાવો.', 'That key cannot be assigned. Try another key.'), err: 1 };
      draw();
      return;
    }
    const cur = getBinding(defCode);
    if (cur[slot] === code) {
      stopListen();
      notice = null;
      draw();
      return;
    }
    const owner = findOwner(code, defCode, slot);
    if (owner) {
      stopListen();
      conflict = { defCode, slot, newCode: code, owner };
      notice = null;
      draw();
      return;
    }
    stopListen();
    setBinding(G, defCode, slot, code);
    notice = null;
    draw(true);
  };
  addEventListener('keydown', onKey, true);
  addEventListener('keyup', onKeyUp, true);

  s._esc = () => {
    if (listen) { stopListen(); notice = null; draw(); return true; }
    if (conflict) { conflict = null; draw(); return true; }
    if (confirmAll) { confirmAll = false; draw(); return true; }
    return false;
  };

  const heading = (title, saved) => `<header class="ctl-head"><div class="ctl-foot-b"></div>
    <h2>${shortOf(hud, title)}</h2>${saved}
    <button type="button" class="ctl-btn" aria-label="${shortOf(hud, X('મૂળ કરો', 'Reset'))}" data-act="ask-reset">${ICON.reset}<span>${shortOf(hud, X('મૂળ કરો', 'Reset'))}</span></button></header>`;

  const renderKeyRow = a => {
    const b = getBinding(a.code);
    const chg = isChanged(a.code);
    const cap = i => {
      const active = listen && listen.defCode === a.code && listen.slot === i;
      const val = b[i];
      const cls = `kcap${active ? ' listen' : ''}${!val && !active ? ' empty' : ''}`;
      const txt = active ? shortOf(hud, X('કી દબાવો…', 'Press a key…')) : val ? codeLabel(val) : shortOf(hud, X('ખાલી', 'None'));
      const aria = `${a.en} ${i === 0 ? 'main' : 'second'} key: ${val ? codeLabel(val) : 'empty'}`;
      return `<button type="button" class="${cls}" data-kbind="${a.code}:${i}" aria-label="${esc(aria)}">${esc(txt)}</button>`;
    };
    const note = a.noteEn ? `<small>${shortOf(hud, X(a.noteGu, a.noteEn))}</small>` : '';
    const tag = chg ? `<span class="ctl-tag">${ICON.edit}<span>${shortOf(hud, X('બદલાયું', 'Changed'))}</span></span>` : '';
    const rst = chg
      ? `<button type="button" class="ctl-rst" data-krst="${a.code}" title="${esc(shortOf(hud, X('મૂળ કી પાછી લાવો', 'Reset to default')))}" aria-label="${esc('Reset ' + a.en)}">${ICON.reset}</button>`
      : '<span class="ctl-rst-ph" aria-hidden="true"></span>';
    return `<div class="ctl-row${chg ? ' chg' : ''}"><div class="ctl-name"><strong>${labelOf(hud, a)}</strong>${note}${tag}</div>${cap(0)}${cap(1)}${rst}</div>`;
  };

  const renderReadonly = (gu, en, chips) =>
    `<div class="ctl-row info"><div class="ctl-name"><strong>${labelOf(hud, X(gu, en))}</strong></div><div class="ctl-keys-ro">${chips}</div></div>`;

  const kchip = code => `<span class="kcap ro">${esc(code)}</span>`;

  const renderDesktop = () => {
    const chgN = changedCount();
    const p = getPad(G);
    const saved = `<span class="ctl-saved">${ICON.check}<span>${shortOf(hud, X('સેવ થયું', 'Saved'))}</span></span>`;
    let banner = '';
    if (conflict) {
      const { defCode, slot, newCode, owner } = conflict;
      const targetAct = ACTIONS.find(a => a.code === defCode);
      const kl = codeLabel(newCode);
      const oName = inlineOf(hud, owner.action);
      const tName = inlineOf(hud, targetAct);
      banner = `<div class="ctl-banner" role="alert"><div><p>${hud.lang() === 'en' ? `${esc(kl)} is already used for ${esc(oName)}` : `${esc(kl)} પહેલેથી "${esc(oName)}" માટે વપરાય છે`}</p><small>${hud.lang() === 'en' ? `Swap it with ${esc(tName)}? Neither action will lose its key.` : `"${esc(tName)}" સાથે અદલાબદલી કરવી છે? બન્ને પાસે કી રહેશે.`}</small></div><div class="acts"><button type="button" class="ctl-btn pri" data-act="swap" data-a="${defCode}:${slot}:${newCode}">${shortOf(hud, X('અદલાબદલી', 'Swap'))}</button><button type="button" class="ctl-btn" data-act="cancel-c">${shortOf(hud, X('રદ', 'Cancel'))}</button></div></div>`;
    } else if (confirmAll) {
      banner = `<div class="ctl-banner err" role="alert"><div><p>${shortOf(hud, X('બધી કી મૂળ જેવી કરી દેવી?', 'Reset all keys to default?'))}</p><small>${shortOf(hud, X('તમારા બધા બદલાવ ભૂંસાઈ જશે.', 'Your custom key choices will be cleared.'))}</small></div><div class="acts"><button type="button" class="ctl-btn danger" data-act="do-reset">${shortOf(hud, X('હા, બધી મૂળ કરો', 'Reset all'))}</button><button type="button" class="ctl-btn" data-act="cancel-r">${shortOf(hud, X('રદ', 'Cancel'))}</button></div></div>`;
    } else if (notice && notice.err) {
      banner = `<div class="ctl-banner err" role="alert"><p>${shortOf(hud, notice)}</p>${listen ? `<div class="acts"><button type="button" class="ctl-btn" data-act="cancel-l">${shortOf(hud, X('રદ', 'Cancel'))}</button></div>` : ''}</div>`;
    } else if (listen) {
      banner = `<div class="ctl-banner"><p>${hud.lang() === 'en' ? `Press a key to assign it${listen.slot === 1 ? ' (Backspace clears the second key, Esc cancels)' : ' (Esc cancels)'}` : `નવી કી દબાવો${listen.slot === 1 ? ' (બીજી કી ખાલી કરવા Backspace, રદ કરવા Esc)' : ' (રદ કરવા Esc)'}`}</p><div class="acts"><button type="button" class="ctl-btn" data-act="cancel-l">${shortOf(hud, X('રદ', 'Cancel'))}</button></div></div>`;
    } else if (notice) {
      banner = `<div class="ctl-banner" role="status"><p>${shortOf(hud, notice)}</p></div>`;
    }

    const secHtml = g => {
      const rows = ACTIONS.filter(a => a.group === g.id);
      let extra = '';
      if (g.id === 'world') {
        extra = `<div class="ctl-row fixed"><div class="ctl-name"><strong>${labelOf(hud, X('મુક્કો', 'Punch'))}</strong></div><div class="ctl-keys-ro">${kchip(shortOf(hud, X('માઉસ ક્લિક', 'Mouse click')))}</div></div>`
          + `<div class="ctl-row fixed"><div class="ctl-name"><strong>${labelOf(hud, X('આસપાસ જુઓ', 'Look around'))}</strong></div><div class="ctl-keys-ro">${kchip(shortOf(hud, X('માઉસ', 'Mouse')))}</div></div>`;
      }
      if (g.id === 'plane') {
        extra = renderReadonly('થ્રોટલ વધારો / ઘટાડો', 'Throttle up / down', `${kchip(keyName('KeyW'))}<span>/</span>${kchip(keyName('KeyS'))}`)
          + renderReadonly('નાક ઉપર / નીચે (પિચ)', 'Pitch up / down', `${kchip('↓')}<span>/</span>${kchip('↑')}`)
          + renderReadonly('રોલ ડાબે / જમણે', 'Roll left / right', `${kchip(keyName('KeyA'))}<span>/</span>${kchip(keyName('KeyD'))}`)
          + renderReadonly('ફ્લેપ્સ', 'Flaps', kchip(keyName('KeyF')))
          + renderReadonly('વ્હીલ બ્રેક', 'Wheel brake', kchip(keyName('Space')))
          + renderReadonly('જમીન પર ઉતરો', 'Exit on ground', kchip(keyName('KeyE')));
      }
      const hdr = `<div class="ctl-col-hdr"><span>${shortOf(hud, X('કામ', 'Action'))}</span><span>${shortOf(hud, X('મુખ્ય', 'Main'))}</span><span>${shortOf(hud, X('બીજી', 'Alt'))}</span><span></span></div>`;
      return `<section class="ctl-sec"><h3>${ICON[g.id]}<span>${shortOf(hud, g)}</span></h3>${hdr}<div class="ctl-rows">${rows.map(renderKeyRow).join('')}${extra}</div></section>`;
    };

    const mouseSec = `<section class="ctl-sec"><h3>${ICON.mouse}<span>${shortOf(hud, X('માઉસ', 'Mouse look'))}</span></h3><div class="ctl-rows">
      <label class="ctl-opt"><div class="ctl-opt-top"><strong>${labelOf(hud, X('માઉસ જોવાની ઝડપ', 'Look speed'))}</strong><b>${p.mlook}%</b></div><input type="range" min="50" max="200" step="5" value="${p.mlook}" data-pad="mlook"></label>
      <button type="button" class="ctl-tog-row" data-tog="invY" role="switch" aria-checked="${p.invY}"><span class="tx"><strong>${labelOf(hud, X('ઉપર-નીચે ઊલટું', 'Invert up / down'))}</strong><small>${shortOf(hud, X('માઉસ ઉપર ફેરવો તો નીચે જુએ', 'Push up to look down'))}</small></span><span class="tog${p.invY ? ' on' : ''}"></span></button>
    </div></section>`;

    const groups = [...GROUPS, { id: 'mouse', ...X('માઉસ', 'Mouse look') }];
    return `<div class="ctl-wrap">
      ${heading(X('કંટ્રોલ્સ', 'Controls'), saved)}
      ${banner}
      <div class="ctl-grid">
        <nav class="ctl-groups">${groups.map(g => `<button data-group="${g.id}" aria-pressed="${group === g.id}">${ICON[g.id]}${shortOf(hud, g)}</button>`).join('')}
        ${chgN ? `<p>${hud.lang() === 'en' ? `${chgN} changed` : `${chgN} બદલાઈ`}</p>` : ''}</nav>
        ${group === 'mouse' ? mouseSec : secHtml(GROUPS.find(g => g.id === group))}
      </div>
    </div>`;
  };

  const renderTouch = () => {
    const p = getPad(G);
    const saved = `<span class="ctl-saved">${ICON.check}<span>${shortOf(hud, X('સેવ થયું', 'Saved'))}</span></span>`;
    const sl = (k, gu, en, lo, hi) =>
      `<label class="ctl-opt"><div class="ctl-opt-top"><strong>${labelOf(hud, X(gu, en))}</strong><b>${p[k]}%</b></div><input type="range" min="${lo}" max="${hi}" step="5" value="${p[k]}" data-pad="${k}"></label>`;

    const stageInner = pvTab === 'foot'
      ? `<div class="pv-left-grp"><div class="pv-stick"><i></i></div></div>
         <div class="pv-right-grp"><div class="pv-btns"><span class="saf">${shortOf(hud, X('બેસો', 'In'))}</span><span class="saf">${shortOf(hud, X('વાત', 'Talk'))}</span><span>${shortOf(hud, X('કૂદો', 'Jump'))}</span><span>${shortOf(hud, X('દોડો', 'Run'))}</span></div></div>`
      : `
         <div class="pv-left-grp"><div class="pv-steer"><span>‹</span><i></i><span>›</span></div></div>
         <div class="pv-right-grp"><div class="pv-aux"><span>${shortOf(hud, X('ઉતરો', 'Out'))}</span><span>${shortOf(hud, X('ડ્રિફ્ટ', 'Drift'))}</span><span>${shortOf(hud, X('હોર્ન', 'Horn'))}</span></div><div class="pv-pedals"><span class="brk">${shortOf(hud, X('બ્રેક', 'Brk'))}</span><span class="gas">${shortOf(hud, X('ગેસ', 'Gas'))}</span></div></div>`;

    const banner = confirmAll
      ? `<div class="ctl-banner err" role="alert"><div><p>${shortOf(hud, X('ટચ સેટિંગ્સ મૂળ જેવા કરી દેવા?', 'Reset touch settings to default?'))}</p></div><div class="acts"><button type="button" class="ctl-btn danger" data-act="do-reset-pad">${shortOf(hud, X('હા, મૂળ કરો', 'Reset'))}</button><button type="button" class="ctl-btn" data-act="cancel-r">${shortOf(hud, X('રદ', 'Cancel'))}</button></div></div>`
      : '';

    return `<div class="pad-wrap">
      ${heading(X('ટચ કંટ્રોલ્સ', 'Touch controls'), saved)}
      ${banner}
      <div class="pad-demo"><div class="pad-tabs" role="tablist"><button type="button" role="tab" aria-selected="${pvTab === 'foot'}" class="${pvTab === 'foot' ? 'on' : ''}" data-pv="foot">${shortOf(hud, X('ચાલતી વખતે', 'On foot'))}</button><button type="button" role="tab" aria-selected="${pvTab === 'car'}" class="${pvTab === 'car' ? 'on' : ''}" data-pv="car">${shortOf(hud, X('ગાડીમાં', 'In a car'))}</button></div>
      
        <div class="pad-stage${p.left ? ' left' : ''}" style="--pad-scale:${(p.size / 100).toFixed(2)};--pad-op:${(p.opacity / 100).toFixed(2)}">

          ${stageInner}
        </div>
      </div>
      <div class="ctl-sec"><div class="ctl-rows">
        ${sl('size', 'બટનની સાઈઝ', 'Button size', 80, 130)}
        ${sl('opacity', 'બટન કેટલા ઘાટા દેખાય', 'Button opacity', 40, 100)}
        <button type="button" class="ctl-tog-row" data-tog="left" role="switch" aria-checked="${p.left}"><span class="tx"><strong>${labelOf(hud, X('ડાબા હાથ માટે', 'Left-handed'))}</strong><small>${shortOf(hud, X('સ્ટિક અને બટનની બાજુ બદલો', 'Mirror left and right sides'))}</small></span><span class="tog${p.left ? ' on' : ''}"></span></button>
        ${sl('steer', 'સ્ટીયરિંગ સંવેદનશીલતા', 'Steering sensitivity', 50, 180)}
        ${sl('look', 'આસપાસ જોવાની ઝડપ', 'Look sensitivity', 50, 180)}
        <button type="button" class="ctl-tog-row" data-tog="invY" role="switch" aria-checked="${p.invY}"><span class="tx"><strong>${labelOf(hud, X('ઉપર-નીચે ઊલટું', 'Invert look up / down'))}</strong><small>${shortOf(hud, X('ઉપર સરકાવો તો નીચે જુએ', 'Drag up to look down'))}</small></span><span class="tog${p.invY ? ' on' : ''}"></span></button>
      </div></div>

    </div>`;
  };

  const draw = saved => {
    const prev = s.querySelector('.ctl-sec');
    const sc = prev?.scrollTop || 0;
    const active = document.activeElement;
    const attr = ['data-kbind', 'data-group', 'data-pv', 'data-tog', 'data-act'].find(k => active?.hasAttribute(k));
    const holder = s.firstElementChild;
    holder.outerHTML = isTouch ? renderTouch() : renderDesktop();
    const slot = s.querySelector('.ctl-foot-b');
    if (slot && backBtn) slot.append(backBtn);
    const sec = s.querySelector('.ctl-sec');
    if (sec && !active?.hasAttribute('data-group')) sec.scrollTop = sc;
    const focus = s.querySelector('.ctl-banner button') || (attr && s.querySelector(`[${attr}="${active.getAttribute(attr)}"]`)) || s.querySelector('[data-group][aria-pressed=true], [data-pv].on');
    focus?.focus({ preventScroll: true });
    focus?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (saved) flashSaved();
  };

  s.addEventListener('click', e => {
    const tab = e.target.closest('[data-group]');
    if (tab) {
      stopListen(); conflict = notice = null; confirmAll = false;
      group = tab.dataset.group;
      draw();
      return;
    }
    const kb = e.target.closest('[data-kbind]');
    if (kb) {
      const [defCode, slot] = kb.dataset.kbind.split(':');
      conflict = null; confirmAll = false; notice = null;
      listen = { defCode, slot: +slot };
      setCapturing(true);
      draw();
      return;
    }
    const rst = e.target.closest('[data-krst]');
    if (rst) {
      stopListen(); conflict = null; confirmAll = false; notice = null;
      resetAction(G, rst.dataset.krst);
      draw(true);
      return;
    }
    const pv = e.target.closest('[data-pv]');
    if (pv) {
      pvTab = pv.dataset.pv;
      draw();
      return;
    }
    const tog = e.target.closest('[data-tog]');
    if (tog) {
      const k = tog.dataset.tog;
      const p = getPad(G);
      setPad(G, { [k]: !p[k] });
      draw(true);
      return;
    }
    const act = e.target.closest('[data-act]');
    if (!act) return;
    const a = act.dataset.act;
    if (a === 'swap') {
      const [defCode, slot, newCode] = act.dataset.a.split(':');
      conflict = null;
      swapBinding(G, defCode, +slot, newCode);
      draw(true);
    } else if (a === 'cancel-c') {
      conflict = null; draw();
    } else if (a === 'cancel-l') {
      stopListen(); notice = null; draw();
    } else if (a === 'ask-reset') {
      stopListen(); conflict = null; confirmAll = true; draw();
    } else if (a === 'cancel-r') {
      confirmAll = false; draw();
    } else if (a === 'do-reset') {
      confirmAll = false; resetAllKeys(G); draw(true);
    } else if (a === 'do-reset-pad') {
      confirmAll = false; resetPad(G); draw(true);
    }
  });

  s.addEventListener('input', e => {
    const k = e.target.dataset?.pad;
    if (!k) return;
    const v = +e.target.value;
    const p = setPad(G, { [k]: v });
    const b = e.target.previousElementSibling?.querySelector('b');
    if (b) b.textContent = p[k] + '%';
    const stage = s.querySelector('.pad-stage');
    if (stage) {
      stage.style.setProperty('--pad-scale', (p.size / 100).toFixed(2));
      stage.style.setProperty('--pad-op', (p.opacity / 100).toFixed(2));
    }
    flashSaved();
  });

  draw();
}
