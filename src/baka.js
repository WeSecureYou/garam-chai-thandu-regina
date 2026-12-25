// Tiny in-game training simulation. One run is the existing 9,500 compute units.
// Keep the game's launch economy and use its clock (including shifts and sleep).
const PRE = 760, END = 1000;
const step = u => Math.floor(u.p * 10);
const lr = i => i <= PRE ? .0003 * (1 - .9 * i / PRE) : .00002;
const round = v => +v.toFixed(4);
export function trainHour(u, raw, units) {
  const start = step(u);
  // Old saves continue at their original percentage. Never fabricate a history.
  const run = u.run ||= { loss: [], reward: [], kwh: 0, start, value: 1.1 + 4.9 * Math.exp(-start / 185), policy: .08 };
  const hours = Math.min(1, (100 - u.p) * 95 / raw);
  u.p = Math.min(100, u.p + raw / 95);
  const kw = u.g * units.g.kw + u.h * units.h.kw + u.r * units.r.kw;
  const util = .98 - .06 * (step(u) / END) - (start >= PRE ? .11 : 0);
  run.use = Math.round(util * 100);
  run.heat = Math.round(26 + (u.site === 'bed' ? 57 : u.r ? 36 : 47) * util);
  run.kwh += kw * hours * util;
  for (let i = start + 1; i <= step(u); i++) {
    // One stochastic update per step. Subsample loss to bound save size, keep every RL episode.
    const noise = Math.random() + Math.random() - 1;
    if (i <= PRE) {
      run.value -= (run.value - 1.1) * 34 * lr(i);
      if (i % 4 === 0 || i === start + 1 && !run.loss.length) run.loss.push([i, round(run.value + noise * .17)]);
    } else {
      const reward = Math.min(1, Math.max(0, run.policy + noise * .24));
      run.policy += (1 - run.policy) * (.007 + reward * .012);
      run.reward.push([i - PRE, round(reward)]);
    }
  }
}

const X = (gu, en) => ({ gu, en });
const levels = [
  [0, X('નવો સાથી', 'Rookie'), X('રમતની સલાહ', 'Game tips')],
  [25, X('હિસાબી', 'Analyst'), X('બિલ પછીનું બજેટ', 'Budget after bills')],
  [76, X('એન્જિનિયર', 'Engineer'), X('તાલીમનો અંદાજ', 'Training forecast')],
  [100, X('આયોજક', 'Strategist'), X('કમાણીનો પ્લાન', 'Earnings plan')],
];
const rank = u => levels.findLastIndex(([threshold]) => u.p >= threshold);
const questions = {
  now: X('હવે શું કરું?', 'What next?'), rent: X('બિલ કેટલાં છે?', 'Bills due?'), job: X('કામ ક્યાં મળે?', 'Find work?'),
  mission: X('મારું મિશન?', 'My mission?'), gpu: X('સર્વર કેવું ચાલે છે?', 'Server status?'), cold: X('હવામાન કેવું છે?', 'Weather?'),
  invest: X('રોકાણ ક્યાં કરું?', 'Invest?'), crime: X('ટૂંકો રસ્તો?', 'Shortcuts?'), idle: X('જોક સંભળાવ', 'Tell a joke'),
  budget: X('કેટલા બચશે?', 'My budget?'), eta: X('કેટલો સમય લાગશે?', 'Training ETA?'), plan: X('કમાણીનો પ્લાન?', 'Earnings plan?'),
};
const source = {
  off: X('Groq બંધ છે. સ્થાનિક જવાબ', 'Groq off. Local answer'),
  busy: X('Groq વ્યસ્ત છે. સ્થાનિક જવાબ', 'Groq busy. Local answer'),
  offline: X('નેટ નથી. સ્થાનિક જવાબ', 'Offline. Local answer'),
  unavailable: X('Groq મળ્યું નહીં. સ્થાનિક જવાબ', 'Groq unavailable. Local answer'),
};
const topics = {
  plan: /earnings plan|કમાણીનો પ્લાન/, eta: /eta|how long|કેટલો સમય/, budget: /budget|બજેટ|બચશે/,
  rent: /bill|rent|owe|બિલ|ભાડ|બાકી/, gpu: /server|gpu|train|rl\b|સર્વર|તાલીમ|ટ્રેન/,
  job: /work|job|નોકરી|કામ/, car: /car|ride|drive|ગાડી/, mission: /mission|quest|મિશન/,
  money: /money|cash|bank|balance|પૈસા|રોકડ/, place: /where|street|location|ક્યાં/,
  cold: /weather|warm|cold|snow|ઠંડ|હવામાન/, idle: /joke|જોક/, invest: /invest|stock|રોકાણ/, crime: /shortcut|ટૂંકો/,
};
const count = s => s.gpu.g + s.gpu.h + s.gpu.r;
const outage = s => s.cut.power || s.cut.wifi || s.cut.colo;
const pending = ph => ph.bakaRequest?.game === ph.s;
export const voiceMark = `<svg class="voice-mark" viewBox="0 0 60 40" aria-hidden="true"><path d="M6 17v6 M14 11v18 M22 4v32 M30 14v12 M38 7v26 M46 12v16 M54 18v4" stroke-width="5"/></svg>`;
export function clearBaka(ph) {
  if (pending(ph)) ph.bakaRequest.abort();
  ph.bakaRequest = null;
  ph.s.baka = [];
  ph.G.persist();
  ph.render();
}

export async function askBaka(ph, text, topic) {
  const game = ph.s, G = ph.G, question = questions[topic];
  const q = (question ? G.hud.lang() === 'en' ? question.en : question.gu : text).trim().slice(0, 300);
  if (!q || pending(ph)) return;
  const log = game.baka ||= [], request = ph.bakaRequest = new AbortController();
  request.game = game;
  const save = message => {
    log.push(message);
    if (log.length > 20) log.splice(0, log.length - 20);
    G.persist();
    const pane = ph.el?.querySelector('.baka-chat');
    if (!pane) return;
    updateChat(ph, pane);
  };
  const pane = ph.el?.querySelector('.baka-chat');
  if (pane) pane.querySelector('input').value = '';
  save({ me: q });
  const { now, local } = ph.bakaFacts(rank(game.gpu));
  const talk = log.slice(-10).map(m => m.me ? { me: m.me } : { you: m.say.en });
  let say, reason = ph.L.online ? 'unavailable' : 'offline';
  const timeout = setTimeout(() => request.abort(), 18000);
  const start = performance.now();
  try {
    if (ph.L.online) {
      const r = await fetch('/api/baka', { method: 'POST', signal: request.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ now, talk }) });
      const data = await r.json();
      if (r.ok && typeof data.say?.gu === 'string' && typeof data.say.en === 'string') say = data.say;
      else if (data.error === 'off') reason = 'off';
      else if ([429,503].includes(r.status)) reason = 'busy';
    }
  } catch { /* local answer below */ }
  finally { clearTimeout(timeout); }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise(done => setTimeout(done, Math.max(0, 520 - (performance.now() - start))));
  if (ph.bakaRequest !== request || ph.s !== game) return;
  ph.bakaRequest = null;
  const key = topic || Object.keys(topics).find(k => topics[k].test(q.toLowerCase()));
  save(say ? { say } : { say: local[key] || local.now, reason });
}

export function bakaView(ph) {
  const b = o => ph.b(o), training = ph.arg === 'training';
  return `<div class="baka-tabs">
    <button data-a="baka:chat" aria-pressed="${!training}">${b(X('વાત', 'Chat'))}</button>
    <button data-a="baka:training" aria-pressed="${training}">${b(X('તાલીમ', 'Training'))}</button>
    ${training ? `<button data-a="app:compute">NVIDIA</button>` : `<button data-a="baka:clear">${b(X('સાફ કરો', 'Clear'))}</button>`}
  </div>` + (training ? trainingView(ph) : `<div class="baka-chat">
    <div class="baka-log" tabindex="0" role="log" aria-live="polite"></div>
    <div class="suggest"></div>
    <form class="query"><input maxlength="300" autocomplete="off" enterkeyhint="send" aria-label="${b(X('બકાને પૂછ', 'Ask Baka'))}" placeholder="${b(X('બકાને પૂછ…', 'Ask Baka…'))}"><button aria-label="${b(X('મોકલો', 'Send'))}"><svg viewBox="0 0 24 24"><path d="M12 20V4m-7 7 7-7 7 7"/></svg></button></form>
  </div>`);
}
function updateChat(ph, pane) {
  const b = o => ph.b(o), log = ph.s.baka || [], waiting = pending(ph), level = rank(ph.s.gpu);
  const body = pane.querySelector('.baka-log'), last = log.at(-1);
  const greeting = `<div class="hello">${voiceMark}<strong>${b(X('બોલ, બકા!', 'Kem cho?'))}</strong>
    <p>${ph.t(X('મિશન, બિલ કે ચાની વાત કરીએ?', 'Missions, bills, or a chai break?'))}</p>
    <small>${b(levels[level][1])} / ${b(levels[level][2])}</small></div>`;
  body.innerHTML = log.length ? log.map(m => m.me ? `<p class="question">${b(X(m.me, m.me))}</p>` :
    `<div class="reply"><small>${voiceMark}${m.reason ? b(source[m.reason]) : 'Groq'}</small><p>${ph.t(m.say)}</p></div>`).join('') : greeting;
  if (waiting) body.insertAdjacentHTML('beforeend', `<div class="reply"><small>${voiceMark}${b(X('વિચારું છું…', 'Thinking…'))}</small></div>`);
  const items = [...['budget','eta','plan'].slice(0, level).reverse(), ...Object.keys(questions).slice(0, 9)];
  const offset = Math.floor(log.length / 2) * 3 % items.length;
  pane.querySelector('.suggest').innerHTML = [...items.slice(offset), ...items.slice(0,offset)].slice(0,3)
    .map(k => `<button data-a="ask:${k}" ${waiting ? 'disabled' : ''}>${b(questions[k])}</button>`).join('');
  pane.querySelector('form button').disabled = waiting;
  ph.el.querySelector('[data-a="baka:clear"]').disabled = !last;
  body.scrollTop = body.scrollHeight;
}

function trainingView(ph) {
  const s = ph.s, u = s.gpu, run = u.run, i = step(u), b = o => ph.b(o);
  const has = count(s), blocked = outage(s), active = has && !blocked && u.mode === 'train' && i < END;
  const level = rank(u), next = levels[level + 1];
  const metric = (gu, en, value) => `<div><dt>${b(X(gu,en))}</dt><dd>${value}</dd></div>`;
  const state = !has ? X('પહેલાં GPU ખરીદ.', 'Buy a GPU to start.') : blocked ? X('બિલ બાકી છે. સર્વર બંધ છે.', 'Server offline. Check bills.') :
    i >= END ? u.live ? X('ચાGPT ચાલુ છે', 'ChaiGPT is live') : X('લોન્ચ માટે તૈયાર', 'Ready to launch') :
    active ? X('રમતના દર કલાકે તાલીમ થાય છે.', 'Training each game hour.') : X('GPU ભાડે આપ્યાં છે.', 'GPUs rented out.');
  const rl = i >= PRE && ph.chart !== 'loss', values = run?.[rl ? 'reward' : 'loss'] || [];
  const cost = run ? '$' + (run.kwh * .15).toFixed(2) : '—';
  return `<div class="training" tabindex="0"><div class="run-head"><strong>${b(levels[level][1])}</strong><b>${Math.floor(u.p)}%</b></div>
    <p>${b(state)}</p>
    <div class="plot">
    <div class="phase"><button data-a="plot:loss" aria-pressed="${!rl}">${b(X('પ્રી-ટ્રેનિંગ લૉસ', 'Pre-training loss'))}</button>
    <button data-a="plot:reward" aria-pressed="${rl}" ${i < PRE ? 'disabled' : ''}>${b(X('RL રિવૉર્ડ', 'RL reward'))}</button></div>
    ${values.length ? `<output></output><canvas data-series="${rl ? 'reward' : 'loss'}" tabindex="0" role="slider" aria-label="${b(rl ? X('એપિસોડ','Episode') : X('સ્ટેપ','Step'))}"></canvas>` :
      `<p class="no-samples">${b(i >= END ? X('જૂની સેવમાં આંકડા નથી.', 'No samples for this older save.') : rl ? X('પહેલા એપિસોડની રાહ છે.', 'Waiting for the first RL episode.') : X('તાલીમ પછી અહીં લૉસ દેખાશે. ૭૬% પર RL શરૂ થશે.', 'Loss appears after your first training hour. RL starts at 76%.'))}</p>`}
    </div>
    <div class="run-action">${!has || blocked ? ph.btn(blocked ? 'બિલ જુઓ' : 'GPU ખરીદો', blocked ? 'View bills' : 'Buy a GPU', blocked ? 'app:bills' : 'app:compute') :
      i >= END ? u.live ? ph.btn('ગ્રાહકો જુઓ', 'View subscribers', 'app:compute') : ph.btn('ચાGPT લોન્ચ કરો', 'Launch ChaiGPT', 'launch') :
      active ? ph.btn('રોકો અને ભાડે આપો', 'Pause and rent GPUs', 'mode:rent', {k:'cta alt'}) : ph.btn(i ? 'તાલીમ ચાલુ રાખો' : 'તાલીમ શરૂ કરો', i ? 'Resume training' : 'Start training', 'mode:train')}</div>
    <dl>${metric('સ્ટેપ','Steps', Math.min(PRE,i) + ' / ' + PRE)}${metric('એપિસોડ','Episodes',Math.max(0,i-PRE)+' / 240')}
    ${metric('લર્નિંગ રેટ','Learning rate',lr(i).toExponential(2))}${metric('ટોકન','Tokens',(Math.min(PRE,i)*32768).toLocaleString('en-CA'))}
    ${metric('GPU વપરાશ','GPU use', active ? run ? run.use+'%' : '—' : '0%')}${metric('તાપમાન','Last heat', run ? run.heat+'°C' : '—')}
    ${metric('વીજળી','Energy',run ? run.kwh.toFixed(1)+' kWh' : '—')}${metric('અંદાજિત ખર્ચ','Est. power cost',cost)}</dl>
    <p>${b(levels[level][2])}${next ? ' / '+next[0]+'% '+b(next[2]) : ''}</p>
    <p class="fine">${ph.t(X('રમતની તાલીમ. વીજળીનો અંદાજ $0.15/kWh છે. ચેટ માટે Groq વપરાય છે.', 'In-game simulation. Power estimated at $0.15/kWh. Chat uses Groq.'))}</p></div>`;
}

export function mountBaka(ph) {
  const chat = ph.el.querySelector('.baka-chat');
  if (chat) {
    updateChat(ph, chat);
    chat.querySelector('form').onsubmit = e => { e.preventDefault(); askBaka(ph, chat.querySelector('input').value); };
    return;
  }
  const cv = ph.el.querySelector('.plot canvas');
  if (!cv) return;
  const g = cv.getContext('2d'), samples = ph.s.gpu.run[cv.dataset.series], last = samples.length - 1;
  const reward = cv.dataset.series === 'reward', label = ph.b(reward ? X('એપિસોડ', 'Episode') : X('સ્ટેપ', 'Step'));
  const css = getComputedStyle(cv), token = k => css.getPropertyValue('--'+k).trim();
  const ink = token('t0'), muted = token('t1'), line = token('veil-2'), accent = token('flare'), font = token('f');
  let cursor = last;
  function draw(idx) {
    cursor = Math.min(last, Math.max(0, idx));
    const [n,val] = samples[cursor], d = Math.min(devicePixelRatio, 2), w = cv.clientWidth, h = cv.clientHeight;
    const note = label + ' ' + n + ' / ' + val.toFixed(3);
    cv.previousElementSibling.textContent = note;
    cv.setAttribute('aria-valuemin', samples[0][0]);
    cv.setAttribute('aria-valuemax', samples[last][0]);
    cv.setAttribute('aria-valuenow', n);
    cv.setAttribute('aria-valuetext', note);
    cv.width = w*d; cv.height = h*d; g.scale(d,d);
    const x = i => 30 + (w-40)*(samples[i][0]-samples[0][0])/Math.max(1,samples[last][0]-samples[0][0]);
    const y = v => h-24-(h-36)*v/(reward ? 1 : 6);
    g.font = '500 13px '+font; g.fillStyle = muted; g.strokeStyle = line;
    for (let j = 0; j <= 4; j++) {
      const v = j * (reward ? .25 : 1.5);
      g.fillText(v,0,y(v)+4); g.beginPath(); g.moveTo(30,y(v)); g.lineTo(w-8,y(v)); g.stroke();
    }
    g.fillText(samples[0][0],28,h-4);
    if (last) { g.textAlign='right'; g.fillText(samples[last][0],w-6,h-4); }
    g.strokeStyle = ink; g.lineWidth = 1.7; g.lineJoin = 'round'; g.beginPath();
    samples.forEach(([,v],i) => g.lineTo(x(i),y(v))); g.stroke();
    g.strokeStyle = muted; g.lineWidth=1; g.beginPath(); g.moveTo(x(cursor),10); g.lineTo(x(cursor),h-22); g.stroke();
    g.fillStyle = accent; g.beginPath(); g.arc(x(cursor),y(val),5,0,Math.PI*2); g.fill();
  }
  cv.onpointermove = cv.onpointerdown = e => {
    const rect = cv.getBoundingClientRect(), target = samples[0][0] + (e.clientX-rect.left-30)/(rect.width-40)*(samples[last][0]-samples[0][0]);
    const i = samples.findIndex(([n])=>n>=target);
    const next = i < 0 ? last : i && target - samples[i-1][0] < samples[i][0] - target ? i-1 : i;
    if (cursor !== next) draw(next);
  };
  cv.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    e.preventDefault();
    draw(e.key === 'Home' ? 0 : e.key === 'End' ? last : cursor + (e.key === 'ArrowLeft' ? -1 : 1));
  };
  draw(last);
  const ro = new ResizeObserver(() => { if (cv.isConnected) draw(cursor); else ro.disconnect(); });
  ro.observe(cv);
}
