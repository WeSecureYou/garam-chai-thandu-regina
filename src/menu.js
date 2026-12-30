// Title camera and shell. The actor and the street are the actual loaded save.
import { Color } from 'three';
import { esc } from './hud.js';
import { UI } from './story.js';
import './menu.css';

const paths = {
  chai: 'M3 9h15l-2 10H5L3 9Zm15 1h3v3l-4 2M7 6l2-3m3 3 2-3M3 22h15',
  play: 'M6 3v18l14-9Z',
  mp: 'M2 20v-2c0-3 2-5 6-5s6 2 6 5v2M8 3a4 4 0 1 0 .01 8A4 4 0 0 0 8 3Zm7 1a3 3 0 0 1 0 6m2 3q5 1 5 7',
  solo: 'M4 21v-2q0-6 8-6t8 6v2M12 2a4 4 0 1 0 .01 8A4 4 0 0 0 12 2Z',
  heist: 'M3 3h18v18H3zM7 7h10v10H7zM12 10v4m-2-2h4M3 8h2M3 16h2',
  saves: 'M3 5h7l2 3h9v12H3zM3 11h18',
  phone: 'M6 2h12v20H6zM11 18h2',
  set: 'M3 6h4m4 0h10M7 4h4v4H7zM3 12h10m4 0h4m-8-2h4v4h-4zM3 18h4m4 0h10M7 16h4v4H7z',
  keys: 'M2 5h20v14H2zM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M9 15h6',
  acct: 'M3 4h18v16H3zM7 16q0-3 3-3t3 3m-3-9a2 2 0 1 0 .01 4A2 2 0 0 0 10 7Zm6 2h2m-2 4h2',
  dials: 'M12 2l9 4v6q0 5-9 10-9-5-9-10V6zM9 12l2 2 4-5',
  back: 'M20 12H4l7-7m-7 7 7 7',
  add: 'M4 12h16M12 4v16',
  more: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14M5 19 19 5',
  server: 'M3 4h18v6H3zM3 14h18v6H3zM7 7h1m-1 10h1',
  check: 'M4 12l5 5L20 6',
  copy: 'M4 16V4h12M8 8h12v12H8z',
  clock: 'M12 3a9 9 0 1 0 .01 18A9 9 0 0 0 12 3Zm0 4v5l4 2',
  map: 'M9 3 3 6v15l6-3 6 3 6-3V3l-6 3-6-3Zm0 0v15m6-12v15',
  moon: 'M20 14A9 9 0 1 1 10 4a7 7 0 0 0 10 10Z',
  flag: 'M5 22V3h14l-3 5 3 5H5',
  mission: 'M12 2 22 12 12 22 2 12ZM10 12h4',
  snow: 'M12 2v20M3 7l18 10m0-10L3 17M9 4l3 3 3-3m0 16-3-3-3 3',
  sun: 'M12 7a5 5 0 1 0 .01 10A5 5 0 0 0 12 7ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1m0-14-1 1M6 18l-1 1',
  cloud: 'M6 18a4 4 0 0 1 0-8 6 6 0 0 1 12 0 4 4 0 0 1 0 8Z',
};
export const icon = k => `<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
export function brand(h) {
  const title = h.lang() === 'en' ? UI.title.en : UI.title.gu;
  return `<div class="chai">${icon('chai')}<span>${title.replace(', ', ',<br>')}</span></div>`;
}

// Borrow two street lights during the title shot. glow() owns them again on the first play frame.
export function portrait(G) {
  const { player: P, me, cam: C } = G, tall = C.aspect < 1, car = P.car;
  if (car) {
    const L = car.spec.length, a = car.yaw + .62, R = L * (tall ? 1.75 : 1.2) + .6, side = tall ? 0 : L * .34;
    const sn = Math.sin(a), cs = Math.cos(a), y = car.y || 0;
    C.position.set(car.x + sn * R, y + 1.12, car.z + cs * R);
    C.lookAt(car.x - cs * side, y + (tall ? .1 : .62), car.z + sn * side);
    return 38;
  }
  let rig = G.hud.rig;
  if (!rig || rig.x !== P.x || rig.z !== P.z || rig.actor !== me) {
    const css = getComputedStyle(document.documentElement);
    const tone = k => new Color(css.getPropertyValue(k).trim());
    // Pick an open side of the player, including when resuming next to a wall or parked car.
    let best = -Infinity, a = P.yaw;
    for (let i = 0; i < 12; i++) {
      const y = P.yaw + Math.PI + .72 + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 6;
      const x = Math.sin(y), z = Math.cos(y);
      let score = Math.min(3.5, G.walls.ray(P.x, P.z, x, z, 3.5)) - i * .12;
      for (let j = 1; j <= 3; j++) if (G.props.clutter?.inCar(P.x + x * j, P.z + z * j, .45)) score -= 4;
      if (score > best) { best = score; a = y; }
    }
    rig = G.hud.rig = { x: P.x, z: P.z, a, sn: Math.sin(a), cs: Math.cos(a), actor: me,
      key: tone('--t0'), rim: new Color('#cfd9e6') };
  }
  const { x, z, a, sn, cs } = rig, R = tall ? 3.5 : 2.72;
  const side = tall ? .035 : Math.min(.56, C.aspect * .235);
  const y = (me.look?.height || 1.76) - (tall ? 1 : .61);
  me.group.rotation.y = a - .34;
  C.position.set(x + sn * R, y - .17, z + cs * R);
  C.lookAt(x - cs * side, y, z + sn * side);
  // Traffic and pedestrians restore visibility before each camera update.
  // Keep the short sightline to the actor clear while the street moves behind them.
  for (const v of G.traffic.cars) {
    const dx = v.x - x, dz = v.z - z;
    if (Math.abs(dx) + Math.abs(dz) > 2 * (R + v.spec.length)) continue;
    const sin = Math.sin(v.yaw), cos = Math.cos(v.yaw);
    for (const offset of v.cs) {
      const u = dx + sin * offset, w = dz + cos * offset;
      const t = Math.max(0, Math.min(R, u * sn + w * cs));
      if ((u - sn*t)**2 + (w - cs*t)**2 < (v.r + .28)**2) { v.v.group.visible = false; break; }
    }
  }
  for (const p of G.peds.list) {
    const dx = p.x - x, dz = p.z - z, t = dx * sn + dz * cs;
    if (t > 0 && t < R + .3 && Math.abs(dx * cs - dz * sn) < .5) p.c.group.visible = false;
  }
  const [key, rim] = G.pl;
  key.position.set(x + sn * 1.4 - cs, 2.2, z + cs * 1.4 + sn);
  key.color.copy(rig.key); key.intensity = 2.65;
  rim.position.set(x - sn * 1.0 + cs * 1.2, 2.25, z - cs * 1.0 - sn * 1.2);
  rim.color.copy(rig.rim); rim.intensity = 1.45;
  return 36;
}

function squad(G, srv) {
  const h = G.hud, en = h.lang() === 'en', M = G.multi;
  const mine = G.myName('en').slice(0, 14).toLowerCase();
  // The server summary's "who" is filtered to live members by the API. Never use the story cast.
  const names = M.on || M.srv ? G.calls.list.map(p => p.en)
    : (srv?.who || []).filter(n => n && n.toLowerCase() !== mine);
  const host = !M.on && !M.srv && !srv && M.state !== 'wait';
  return `<button class="squad" data-a="${host ? 'host' : 'mp'}">${icon('mp')}<span>${en ? 'Squad' : 'ટીમ'}
    <small>${names.length ? names.slice(0, 3).map(esc).join(', ') + (names.length > 3 ? ` +${names.length - 3}` : '') : host ? (en ? 'Host a room' : 'રૂમ ખોલો') : en ? 'Invite friends' : 'મિત્રોને બોલાવો'}</small></span>${icon('add')}</button>`;
}

export function home(h, first) {
  const G = h.G, C = G.cloud, M = G.multi, L = G.life, en = h.lang() === 'en';
  const t = (gu, english) => en ? english : gu, b = (a, text) => `<button type="button" data-a="${a}">${text}</button>`;
  const tool = (a, text) => `<button type="button" data-a="${a}" title="${text}" aria-label="${text}">${icon(a)}<span>${text}</span></button>`;
  const S = M.srv || C.slot.srv, server = S && C.servers.find(v => v.id === S.id), room = M.on && !S;
  const existing = !!(S || room || G.playing || C.slot.name || C.slot.rev || !C.fresh());
  const count = M.on ? G.calls.list.length + 1 : server?.online;
  const mode = S ? t('સર્વર','Server') : room ? t('રૂમ','Room') : t('એકલા','Solo');
  const name = S ? t('સર્વર પર', 'On the server') : room ? M.code : C.slot.name;
  const state = S || room ? (Number.isInteger(count) ? S ? t(`મિત્રોનું સર્વર, ${count} ઑનલાઇન`, `Server with friends, ${count} online`) : t(`${count} ઑનલાઇન`, `${count} online`) : t('હાજરી તપાસાય છે…','Checking players…'))
    : `${t('દિવસ','Day')} ${L.s.d + 1} <span>$${Math.round(L.worth).toLocaleString('en-CA')}</span>`;
  const resumed = !first && G.playing;
  const heading = resumed ? (M.on ? t('મેનુ','Menu') : t('વિરામ','Paused')) : S ? esc(S.name) : mode;
  const choose = !existing && G.set.char === undefined;
  const title = choose ? t('પાત્ર પસંદ કરો','Choose character') : resumed ? t('પાછા રમો','Resume') : existing ? t('ચાલુ રાખો','Continue') : t('રમવાનું શરૂ કરો','Start game');
  const s = h.open(`<div class="home">
    <header class="mast">${brand(h)}
      <nav>${b('play-tab', t('રમો','Play'))}${b('who',t('પાત્ર','Character'))}${b('garage',t('ગેરેજ','Garage'))}${b('missions',t('મિશન','Missions'))}${b('map',t('નકશો','Map'))}</nav>
      <div class="tools">${G.own ? tool('dials', t('નિયંત્રણ','Control')) : ''}${tool('phone',t('ફોન','Phone'))}${tool('keys',t('કંટ્રોલ','Controls'))}${tool('set',t('સેટિંગ્સ','Settings'))}</div>
      <button type="button" class="identity" data-a="acct">${icon('acct')}<span>${esc(C.me?.name || G.myName())}</span></button>
      <button type="button" class="toggle" data-a="more" aria-expanded="false" aria-label="${t('મેનુ','Menu')}">${icon('more')}</button>
    </header>
    <div class="menu">
      <h1>${heading}</h1>
      <div class="destination">${resumed && M.on ? `<strong>${t('રમત ચાલુ છે', 'Session live')}</strong>` : ''}<span class="${S ? 'onlineCount' : ''}">${state}</span></div>
      <p class="connectivity" role="status"></p>
      <button type="button" class="go" data-a="go">${icon('play')}<span>${title}${name ? `<em>${esc(name)}</em>` : ''}</span><kbd>Enter</kbd></button>
      <nav class="routes">${b('mp',icon('mp') + t('મિત્રો સાથે રમો','Play with friends'))}
        ${b('saves',icon('saves') + t('એકલાની ગેમ','Solo games'))}
        ${b('heist',icon('heist') + t('લૂંટ','Heist'))}</nav>
    </div>
    <aside class="party">${squad(G,server)}</aside>
    <footer class="credit">© OpenStreetMap contributors <a href="models/CREDITS.md" target="_blank" rel="noopener">${t('મોડેલ શ્રેય','Model credits')}</a></footer>
  </div>`);
  s.classList.add('main','landing'); if (first) s.classList.add('first');
  const go = s.querySelector('.menu .go'), toggle = s.querySelector('.toggle');
  h.bk = first ? null : go;
  const back = () => h.title(first);
  const expand = on => {
    s.classList.toggle('expanded', on);
    toggle.setAttribute('aria-expanded', String(on));
    toggle.innerHTML = icon(on ? 'close' : 'more');
    (on ? s.querySelector('.mast nav button') : toggle).focus();
  };
  s._esc = () => { if (s.classList.contains('expanded')) { expand(false); return true; } };
  s.onclick = e => {
    const a = e.target.closest('button')?.dataset.a;
    if (!a) return;
    G.audio.unlock();
    switch (a) {
      case 'more': return expand(!s.classList.contains('expanded'));
      case 'play-tab': expand(false); go.focus(); return;
      case 'go':
        if (choose) { G.set.char = 0; return G.lobby.open('solo'); }
        h.close(); return G.play();
      case 'saves': return C.list();
      case 'acct': return C.account();
      case 'host': return G.lobby.open('host');
      case 'mp': return G.lobby.open();
      case 'who': return G.lobby.open('solo');
      case 'heist': return G.lobby.open('heist');
      case 'phone': case 'garage': case 'dials':
        h.close(); G.play(); if (!G.playing || G.paused) return;
        if (a === 'dials' && !G.phone.touch) return G.dials.open();
        return G.phone.open(a === 'phone' ? null : a);
      case 'missions': return h.missions(back);
      case 'map': return h.full(back);
      case 'set': return h.settings(back);
      case 'keys': return h.keys(back);
    }
  };
  go.focus({ preventScroll:true });
}
