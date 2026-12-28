// Pick who you play as, then play alone or bring real friends in with a link: free roam, a heist or a race together.
import * as THREE from 'three';
import { createCharacter, CAST } from './characters.js';
import { X } from './lifeui.js';
import { esc } from './hud.js';
import { COURSES } from './race.js';
import './friends.js';
import { icon } from './menu.js';
import './lobby.css';
import { why } from './cloud.js';
const J = CAST.jigo;
Object.assign(CAST, {
  dev: { ...J, id: undefined, avatar: 'm_hoodie', dye: ['#123f4d', '#23283a'], gu: 'દેવ', en: 'Dev', age: 23, height: 1.77, hat: undefined, muffler: undefined, moustache: undefined, top: { type: 'hoodie', color: '#123f4d' } },
  montu: { ...CAST.office, id: undefined, avatar: 'm_bhupat', dye: ['#8a4a20', '#2f3a4c'], gu: 'મોન્ટુ', en: 'Montu' },
});
export const WHO = [['jigo', 'જીગો', 'Jigo'], ['dev', 'દેવ', 'Dev'], ['brother', 'પાર્થ', 'Parth'], ['planner', 'ક્રિશ સોલંકી', 'Krish Solanki'], ['coder', 'ક્રિશ પરમાર', 'Krish Parmar'], ['gym', 'મિલિંદ', 'Milind'], ['montu', 'મોન્ટુ', 'Montu'], ['uncle_a', 'દાદા', 'Dada'], ['hetal', 'કિંજલ', 'Kinjal', 1], ['student_f', 'રિયા', 'Riya', 1], ['auntie_a', 'ભાવના માસી', 'Bhavna Masi', 1], ['champakmasi', 'હસુમતી બા', 'Hasumati Ba', 1], ['sevpuri', 'લાલાકાકા', 'Lala Kaka']];
export const who = i => WHO[i] || WHO[0];
const shots = [];
export const faceCanvas = k => { const i = WHO.findIndex(w => w[0] === k); return i >= 0 ? shots[i] || null : null; };
export class Lobby {
  constructor(G) { this.G = G; }
  b(o) { return this.G.hud.lang() === 'en' ? esc(o.en) : esc(o.gu); }
  // who in the room already has this character, if anyone
  owner(i) { for (const o of this.G.multi.others.values()) if (o.d.c === i) return o.d.n; return null; }
  get up() { return !!this.el?.isConnected; }
  // One character portrait by WHO index or key, cached in shots[]. The pictures are made ahead by studio/carpics.mjs: drawing them
  // here switched the shadows of the whole game off and on, and every shader of the city was built again.
  async faceOne(k) {
    const i = typeof k === 'number' ? k : WHO.findIndex(w => w[0] === k);
    if (i < 0) return null; if (shots[i]) return shots[i];
    const im = new Image(); im.src = `faces/${WHO[i][0]}.webp`; try { await im.decode(); } catch { return null; }
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0); return shots[i] ||= cv;
  }
  who(i) { return WHO[i]?.[0]; }
  async drawFace(k) {
    const i = typeof k === 'number' ? k : WHO.findIndex(w => w[0] === k);
    if (i < 0) return null;
    if (shots[i]) return shots[i];
    if (this.busy?.has(i)) return null;
    const G = this.G, W = 132, H = 150;
    (this.busy ||= new Set()).add(i);
    try {
      const s = new THREE.Scene(), c = createCharacter(WHO[i][0], 1), cam = new THREE.PerspectiveCamera(24, W / H, .05, 20);
      s.add(new THREE.HemisphereLight('#fff6ea', '#7a6a60', 2.1));
      const key = new THREE.DirectionalLight('#fff0dc', 2.4); key.position.set(1.3, 2.6, 2.6); s.add(key, c.group);
      await Promise.race([c._avatarReady, new Promise(r => setTimeout(r, 6000))]);
      c.update(.016, { speed: 0, state: 'idle' });
      const y = c.headY || 1.6; cam.position.set(.22, y - .02, 1.72); cam.lookAt(0, y - .13, 0);
      const rt = new THREE.WebGLRenderTarget(W * 2, H * 2, { samples: 4 }), r = G.r, sh = r.shadowMap.enabled;
      r.shadowMap.enabled = false;
      if (i < 3) { r.setRenderTarget(rt); r.render(s, cam); r.setRenderTarget(null); await new Promise(q => setTimeout(q, 500)); c.update(.016, { speed: 0, state: 'idle' }); }
      const ca = r.getClearAlpha(); r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.setClearAlpha(ca);
      const px = new Uint8Array(W * H * 16); r.readRenderTargetPixels(rt, 0, 0, W * 2, H * 2, px); r.setRenderTarget(null); r.shadowMap.enabled = sh;
      const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2;
      const g = cv.getContext('2d'), d = g.createImageData(W * 2, H * 2);
      for (let j = 0; j < H * 2; j++) for (let q = 0; q < W * 8; q++) { const o = j * W * 8 + q, al = px[o - q % 4 + 3]; d.data[(H * 2 - 1 - j) * W * 8 + q] = q % 4 === 3 ? al : al ? 255 * Math.pow(Math.min(1, px[o] / al), .4545) : 0; }
      g.putImageData(d, 0, 0); shots[i] = cv; rt.dispose(); s.remove(c.group); c.dispose();
    } finally { this.busy.delete(i); }
    return shots[i] || null;
  }
  // a small portrait of each character, drawn once with the game's own renderer
  async faces() {
    for (let i = 0; i < WHO.length; i++) {
      await this.faceOne(i);
      const t = this.el?.querySelector(`[data-w="${i}"] canvas`); if (t && shots[i]) t.getContext('2d').clearRect(0, 0, t.width, t.height), t.getContext('2d').drawImage(shots[i], 0, 0, t.width, t.height);
      await new Promise(r => setTimeout(r, 0));
    }
  }
  open(mode = 'mp') {
    const G = this.G;
    if (!G.hud.requireAccount()) return;
    this.mode = mode === 'host' ? 'mp' : mode;
    this.codeDraft = '';
    this.joining = false;
    G.demo = G.demo || !G.playing;
    this.draw();
    if (mode === 'host') return G.multi.host();
    this.el.querySelector('#lcode')?.focus({ preventScroll: true });
    if (G.roomLink && mode === 'mp') this.invite = G.roomLink;
  }
  draw() {
    const G = this.G, M = G.multi, h = G.hud, C = G.cloud, S = M.srv, sl = G.serverLink, link = G.roomLink;
    const me = G.set.char || 0, solo = this.mode === 'solo', keep = this.up ? this.el.querySelector('.lob-main')?.scrollTop : 0, keepX = this.up ? this.el.querySelector('.picks')?.scrollLeft : null;
    const t = (gu, en) => this.b(X(gu, en)), own = i => i === me ? null : this.owner(i);
    const issue = M.err && !solo ? `<p role="alert" id="room-error" class="bad">${this.b(M.err)}</p>` : '';
    const [title, main] = solo ? [this.b(X(...who(me).slice(1, 3))), `<button class="go" data-a="play">${icon('play')}${t('આ પાત્રથી રમો', 'Play')}</button>`]
      : M.state === 'wait' ? [t('કનેક્ટ થાય છે…', 'Connecting…'), this.joining ? `<p class="say">${t('રૂમ','Room')} ${esc(this.codeDraft)}</p>` : '']
      : M.on ? [esc(S ? S.name : M.code), this.room()]
      : link ? [t('મિત્ર બોલાવે છે', 'You’re invited'), `<p class="say">${t(`રૂમ ${link} તારી રાહ જુએ છે.`, `Room ${link} is waiting for you.`)}</p><button class="go" data-a="join">${icon('mp')}${t('જોડાઓ', 'Join them')}</button>`]
      : [t('મિત્રો સાથે', 'With friends'), this.servers(sl)];
    const s = h.open(`<header class="lob-head">${solo || !M.on ? '' : `<button class="quiet" data-a="chat">${t('ચેટ', 'Chat')}</button><button class="quiet" data-a="share">${icon('add')}${t('મિત્રોને લિંક મોકલો', 'Send friends the link')}</button>`}</header>
      <main class="lob-main${solo ? ' solo' : ''}"><h1 class="${S || solo || !M.on ? '' : 'code'}">${title}</h1>${issue}${main}</main>
      ${M.on && !solo ? this.party() : ''}
      <footer class="lob-you"><label class="nm"><span>${t('તારું નામ', 'Your name')}</span><input id="lname" maxlength="14" autocomplete="off" spellcheck="false" value="${esc(G.set.name || '').replace(/"/g, '&quot;')}" placeholder="${this.b(X(who(me)[1], who(me)[2]))}"></label>
      <div class="picks" role="group" aria-label="${t('પાત્ર', 'Character')}">${WHO.map((w, i) => `<button data-w="${i}" class="${i === me ? 'on' : ''}" aria-pressed="${i === me}" ${own(i) ? 'disabled' : ''}><canvas width="132" height="150"></canvas><span>${own(i) ? esc(own(i)) : this.b(X(w[1], w[2]))}</span></button>`).join('')}</div></footer>`);
    s.classList.add('main', 'lob'); this.el = s;
    // Replies change without a lobby redraw. Update only the labels, keeping focus and scroll.
    const roles = s.querySelectorAll('.lob-party [data-char]');
    const ids = [M.me, ...M.others.keys()];
    const pending = () => M.lobby || [...(M.sentInv?.values() || [])].some(t => performance.now() - t < 22000);
    const updateRoles = () => {
      if (!s.isConnected) return;
      for (const [i, el] of roles.entries()) {
        const role = this.role(ids[i], +el.dataset.char);
        if (el.textContent !== role) el.textContent = role;
      }
      if (pending()) setTimeout(updateRoles, 500);
    };
    if (roles.length && pending()) setTimeout(updateRoles, 500);
    h.back(s, () => { if (M.on && !G.playing && !S) M.bye(); G.playing ? G.play() : h.title(true); }); s.querySelector('.lob-head').prepend(h.bk); if (!matchMedia('(pointer:coarse)').matches) s.querySelector('.lob-main .go')?.focus({ preventScroll: true });
    s.querySelector('.lob-main').scrollTop = keep || 0; const pk = s.querySelector('.picks'), on = pk.querySelector('.on'); pk.scrollLeft = keepX ?? (on ? on.offsetLeft - pk.clientWidth / 2 + 40 : 0);
    this.faces().then(() => { for (const i of s.querySelectorAll('[data-f]')) { const q = shots[i.dataset.f] || shots[0]; if (q) i.firstChild.getContext('2d').drawImage(q, 44, 20, 176, 176, 0, 0, 66, 66); } });
    const mk = s.querySelector('.mk'); if (mk) mk.onsubmit = e => { e.preventDefault(); const v = Object.fromEntries(new FormData(mk)), op = e.submitter?.value || 'join'; G.audio.unlock(); if (!v.pass) delete v.pass; this.goServer(op, v, e.submitter); }; if (solo === false && C.tok && !C.seenT) { C.seenT = 1; C.refresh(); }
    const jn = s.querySelector('.jn');
    if (jn) {
      const code = jn.querySelector('#lcode');
      code.value = this.codeDraft || '';
      let alert = s.querySelector('#room-error');
      const showIssue = message => {
        if (!alert) {
          alert = document.createElement('p');
          alert.id = 'room-error';
          alert.className = 'bad';
          alert.setAttribute('role', 'alert');
          s.querySelector('h1').after(alert);
        }
        alert.textContent = message;
        code.setAttribute('aria-describedby', alert.id);
        code.setAttribute('aria-invalid', 'true');
        code.focus({ preventScroll: true });
        alert.scrollIntoView({ block: 'nearest' });
      };
      if (issue) {
        code.setAttribute('aria-describedby', 'room-error');
        code.setAttribute('aria-invalid', 'true');
        // A full room reports a connection failure and then the specific reason
        // in the same turn. Focusing the first draw would block the second one.
        if (this.joining) queueMicrotask(() => {
          if (!code.isConnected) return;
          code.focus({ preventScroll: true });
          code.select();
          alert.scrollIntoView({ block: 'nearest' });
        });
      }
      code.oninput = () => {
        this.codeDraft = code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        code.removeAttribute('aria-invalid');
        code.removeAttribute('aria-describedby');
        alert?.remove();
        alert = null;
      };
      code.onpaste = e => {
        const raw = e.clipboardData?.getData('text')?.trim();
        if (!raw) return;
        const value = /[?&]room=([a-z0-9]{5})(?:[&#\s]|$)/i.exec(raw)?.[1] || raw.replace(/[\s-]/g, '');
        e.preventDefault();
        if (!/^[a-z0-9]{5}$/i.test(value)) {
          showIssue(t('રૂમનો પાંચ અક્ષરનો કોડ નાખો', 'Paste the five-character code or the room link.'));
          return;
        }
        code.value = value;
        code.oninput();
      };
      jn.onsubmit = e => {
        e.preventDefault();
        if (!navigator.onLine) {
          showIssue(t('ઑફલાઇન છો. ફરી જોડાઈને પ્રયાસ કરો.', 'You’re offline. Reconnect and try again.'));
          return;
        }
        this.joining = true;
        code.blur();
        M.join(code.value);
      };
    }
    const name = s.querySelector('#lname');
    if (solo) name.onkeydown = e => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); s.querySelector('[data-a=play]').click(); }
    };
    name.oninput = e => { G.set.name = e.target.value.slice(0, 14); G.persist(); };
    s.onclick = e => { const w = e.target.closest('[data-w]'), b = e.target.closest('[data-a]'); G.audio.unlock(); if (w && w.disabled) return; if (w) { G.setChar(+w.dataset.w); G.sfx('bell'); for (const q of s.querySelectorAll('[data-w]')) q.classList.toggle('on', q === w), q.setAttribute('aria-pressed', q === w); s.querySelector('#lname').placeholder = this.b(X(...who(+w.dataset.w).slice(1, 3))); if (this.mode === 'solo') s.querySelector('h1').innerHTML = this.b(X(...who(+w.dataset.w).slice(1, 3))); M.on && M.send(); return; } if (!b || b.disabled) return; const [f, a] = b.dataset.a.split(':'); if (f === 'host') M.host(); else if (f === 'tab') { this.tab = a; this.draw(); } else if (f === 'join') { const c = link || s.querySelector('#lcode').value; G.roomLink = null; M.join(c); } else if (f === 'srv') this.goServer('enter', { id: a }, b); else if (f === 'drop') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = G.hud.lang() === 'en' ? 'Sure?' : 'પાક્કું?'; return; } b.disabled = true; C.call('leave', { id: a }).then(() => C.refresh()).then(() => this.draw()); } else if (f === 'off') { b.disabled = true; C.home().then(() => { G.demo = true; G.playing = false; this.draw(); }); } else if (f === 'acct') C.account(); else if (f === 'share') this.share(); else if (f === 'chat') G.chat.show(); else if (f === 'play') { h.close(); G.play(); } else if (f === 'go') this.start(a); };
  }
  // inside a room or on a server: what to do together
  room() {
    const M = this.G.multi, S = M.srv, t = (gu, en) => this.b(X(gu, en)), alone = !M.others.size;
    const job = (a, ic, gu, en, gu2, en2, off) => `<button data-a="go:${a}" ${off ? 'disabled' : ''}>${icon(ic)}<b>${t(gu, en)}</b><span>${t(gu2, en2)}</span></button>`;
    if (!M.hosting && !S) return `<p class="say">${t('સાથે શરૂ કરવા હોસ્ટની રાહ જુઓ.', 'Wait here for the host to start everyone together.')}</p><button class="go" data-a="play">${icon('play')}${t('હમણાં એકલા જાવ', 'Go ahead on your own')}</button>`;
    return `<button class="go" data-a="${S ? 'play' : 'go:free'}">${icon('play')}${S ? t('રમવા જાવ', 'Play') : t('સાથે શરૂ કરો', 'Start together')}</button>
      <div class="jobs">${S ? job('free', 'map', 'ભેગા થાવ', 'Meet up', 'બધા એક જગ્યાએથી શરૂ', 'Everyone starts in one place') : ''}${job('loud', 'heist', 'ધમાકેદાર લૂંટ', 'Loud heist', 'તાળું તોડો, થેલા ભરો, ભાગો', 'Crack it, bag it, run')}${job('quiet', 'moon', 'શાંત લૂંટ', 'Quiet heist', 'રાત્રે, ત્રણ તાળાં', 'At night, three locks')}${job('race', 'flag', 'રેસ', 'Race', alone ? 'એક મિત્ર તો જોઈએ' : 'ડાઉનટાઉન ચક્કર', alone ? 'Needs one friend' : 'Downtown loop', alone)}</div>
      ${S ? `<p class="fine">${t('તારી પ્રગતિ અને પૈસા આ સર્વર પર સેવ રહે છે.', 'Your progress and money stay on this server.')} <button class="lk" data-a="off">${t('સર્વરમાંથી નીકળો', 'Leave for now')}</button></p>` : ''}`;
  }
  role(id, char) {
    const M = this.G.multi, tags = [];
    const add = (gu, en) => tags.push(this.G.hud.lang() === 'en' ? en : gu);
    if (id === M.me) add('તું', 'You');
    if (id === 'host') add('હોસ્ટ', 'Host');
    if (M.lobby) {
      if (M.lobby.in.has(id)) add('રેસ માટે તૈયાર', 'Race accepted');
      else if (M.lobby.wait.has(id)) add('જવાબ બાકી', 'Waiting');
      else if (id !== M.me && M.lobby.got.has(id)) add('રેસમાં નથી', 'Sitting out');
    } else if (M.crew.has(id)) add('લૂંટની ટીમ', 'Heist crew');
    else if (performance.now() - M.sentInv?.get(id) < 22000) add('આમંત્રણ મોકલ્યું', 'Invited');
    if (!tags.length) add(...who(char).slice(1, 3));
    return tags.join(' · ');
  }
  // The server can see a member before their game connects. Count only actual peers.
  party() {
    const G = this.G, M = G.multi;
    const people = [[M.me, G.myName(), G.set.char || 0], ...[...M.others].map(([id, o]) => [id, o.d.n, o.d.c])];
    const rows = people.map(([id, name, char]) =>
      `<li><i data-f="${char}"><canvas width="66" height="66"></canvas></i><span>${esc(name)}<small data-char="${char}">${esc(this.role(id, char))}</small></span></li>`);
    const waiting = M.srv ? G.calls.list.filter(p => !p.key).map(p => p.en) : [];
    if (waiting.length) rows.push(`<li><span>${waiting.map(esc).join(', ')}<small>${this.b(X('જોડાણ બાકી', 'Not connected yet'))}</small></span></li>`);
    return `<aside class="lob-party"><h2>${this.b(X(`${people.length} અહીં`, `${people.length} here`))}</h2><ul>${rows.join('')}</ul>
      ${people.length > 1 || waiting.length ? '' : `<p>${this.b(X('મિત્રને કોડ અથવા લિંક મોકલો.', 'Share the code or link, then start together.'))}</p>`}</aside>`;
  }
  // servers you belong to, a form to make or join one, or a room for one evening
  servers(sl) {
    const C = this.G.cloud, L = C.servers, t = (gu, en) => this.b(X(gu, en)), tab = sl ? 'new' : this.tab || (L.length ? 'mine' : 'room');
    const tabs = sl ? '' : `<div class="lob-tabs">${[['room', t('રૂમ કોડ', 'Room code')], ['mine', t('મારાં સર્વર', 'My servers')], ['new', t('સર્વર', 'Join server')]].map(([k, n]) => `<button data-a="tab:${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div>`;
    const top = L.findIndex(q => q.live), first = top < 0 ? 0 : top;
    if (tab === 'mine') return tabs + (L.length ? `<ul class="srvs">${L.map((q, i) => `<li><div><b>${esc(q.name)}</b><span>${q.live ? `<em>${t(`હમણાં ${q.online || 1} રમે છે`, `${q.online || 1} playing now`)}</em>` : t(`${q.n} સભ્ય`, `${q.n} member${q.n === 1 ? '' : 's'}`)}${q.who?.length ? `<br>${esc(q.who.slice(0, 3).join(', '))}` : ''}</span></div><button class="lk" data-a="drop:${q.id}">${q.mine ? t('કાઢો', 'Delete') : t('છોડો', 'Leave')}</button><button class="${i === first ? 'go' : 'quiet'}" data-a="srv:${q.id}">${t('અંદર', 'Enter')}</button></li>`).join('')}</ul>` : `<p class="say">${t('હજી કોઈ સર્વર નથી. નવું બનાવ કે મિત્રના સર્વરમાં જોડા.', 'No servers yet. Make one, or join a friend’s.')}</p>`) + (this.serr ? `<p class="bad">${this.b(this.serr)}</p>` : '');
    if (tab === 'room') return tabs + `
      <form class="jn"><label><span>${t('રૂમ કોડ અથવા લિંક પેસ્ટ કરો', 'Room code or invite link')}</span>
        <input id="lcode" placeholder="ABCDE" maxlength="5" minlength="5" required autocapitalize="characters" autocomplete="off" spellcheck="false" enterkeyhint="go"></label>
        <button class="go">${t('જોડાઓ', 'Join')}</button></form>
      <button class="quiet" data-a="host">${icon('add')}${t('નવો રૂમ ખોલો', 'Host a room')}</button>`;
    return tabs + `<p class="say">${sl ? t('મિત્રના સર્વરનો પાસવર્ડ નાખ.', 'Type the password your friend gave you.') : t('સર્વર એટલે મિત્રોની કાયમી દુનિયા. પાછા આવો ત્યારે બધું ત્યાંથી જ.', 'A server is a world that stays. Come back and carry on where you left off.')}</p>
      <form class="mk"><label><span>${t('સર્વરનું નામ', 'Server name')}</span><input name="name" maxlength="24" autocomplete="off" spellcheck="false" value="${esc(sl || '').replace(/"/g, '&quot;')}"></label><label><span>${t('પાસવર્ડ', 'Password')}</span><input name="pass" type="password" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="two"><button class="go" name="do" value="join">${t('જોડાઓ', 'Join')}</button>${sl ? '' : `<button class="quiet" name="do" value="make">${t('નવું બનાવો', 'Make a new one')}</button>`}</div></form><p class="bad" ${this.serr ? '' : 'hidden'}>${this.serr ? this.b(this.serr) : ''}</p>${C.named ? '' : `<p class="fine"><button class="lk" data-a="acct">${t('બીજા ડિવાઇસ માટે એકાઉન્ટ બનાવ', 'Make an account to use other devices')}</button></p>`}`;
  }
  async goServer(op, o, b) {
    const G = this.G; if (b) { b.disabled = true; b.textContent = '…'; } this.serr = null; const r = await G.cloud.server(op, o); if (r.error) { this.serr = why(r); this.draw(); const f = this.el.querySelector('.mk'); if (f && o.name) { f.elements.name.value = o.name; f.elements.pass.value = o.pass || ''; if (r.error === 'needpass' || r.error === 'spass') f.elements.pass.focus(); } return; } G.serverLink = null; if (this.up) this.draw();
  }
  refresh() { if (this.up && document.activeElement?.tagName !== 'INPUT') this.draw(); else if (this.up) { clearTimeout(this.rt); this.rt = setTimeout(() => this.refresh(), 600); } }
  async share(h) { const G = this.G, M = G.multi, u = `${location.origin}${location.pathname}?${M.srv ? `server=${encodeURIComponent(M.srv.name)}` : `room=${M.code}${h ? `&heist=${h}` : ''}`}`; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'ગરમ ચા, ઠંડું રેજાઈના', text: this.G.hud.lang() === 'en' ? 'Come play with me in Regina' : 'ચાલ, રેજાઈનામાં સાથે રમીએ', url: u }); else { await navigator.clipboard.writeText(u); G.hud.note(X('લિંક કૉપિ થઈ. મિત્રને મોકલ!', 'Link copied. Send it to a friend!'), 'ok'); } } catch (e) { if (e?.name !== 'AbortError') G.hud.note(X(`રૂમ કોડ: ${M.code}`, `Room code: ${M.code}`), 'ok'); } }
  // the host starts something for everyone in the room
  start(m) { const G = this.G, M = G.multi, v = m === 'loud' || m === 'quiet' ? G.shops.find('Khajano Vault Co.') : null, p = v ? this.near(v) : G.pos(); if (m === 'quiet') { G.sky.time = 22; G.life.last = 22; } M.tell('start', { m, x: p.x, z: p.z, h: G.sky.time }); this.begin(m, p, 0); if (m === 'race') setTimeout(() => { const ids = [...M.others.keys()]; const ai = G.race.aiCount(ids.length + 1), seed = 1 + Math.floor(Math.random() * 999999), all = [M.me, ...ids]; M.sendGo(COURSES[0].id, all, ai, seed); M.grid(COURSES[0].id, all, ai, seed); }, 900); }
  // a clear spot on the street a short walk from the vault
  near(v) { const G = this.G, q = G.roads.near(v.x + Math.sin(v.yaw) * 14, v.z + Math.cos(v.yaw) * 14, e => e.main) || v; return { x: v.x + (q.x - v.x) * .35, z: v.z + (q.z - v.z) * .35 }; }
  begin(m, p, n) {
    const G = this.G, P = G.player, M = G.multi, s = G.life.s; if (this.up) G.hud.close(); if (s.jail) { s.jail = null; G.hud.note(X('મિત્રોએ જામીન કરાવી દીધા!', 'Your friends posted bail!'), 'ok'); } G.race.end(); if (G.missions.cur) G.missions.fail(); if (G.inside) G.leaveNow(true); M.getOff(); if (P.car) G.exit(true); G.police.clear(); G.play();
    if (m !== 'race') { const a = n * 2.4 + .6; let q = { x: p.x + Math.sin(a) * 1.6 * Math.min(1, n), z: p.z + Math.cos(a) * 1.6 * Math.min(1, n) }; G.walls.push(q, .5); P.x = q.x; P.z = q.z; P.vx = P.vz = P.vy = P.y = 0; for (let i = 0; i < 20 && G.city.update(P.x, P.z, 2) > 20; i++); }
    if (m === 'loud' || m === 'quiet') { for (const id of M.others.keys()) M.crew.add(id); G.crimes.joinPlan(m); const old = G.homeCar; if (old && !old.gone && old !== P.car) old.quit = 1, old.mode = 'ai', old.path = null; const c = G.deliverCar(G.race.best()); c.mine = 1; G.homeCar = c; G.tune.fit(c); G.hud.big(m === 'loud' ? X('ધમાકેદાર લૂંટ', 'The loud job') : X('શાંત લૂંટ', 'The quiet job'), G.hud.t(X('બધા સાથે વૉલ્ટમાં જાવ', 'Go into the vault together'), ' · '), false, 5); }
  }
}
