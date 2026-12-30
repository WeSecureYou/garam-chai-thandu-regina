import { keyName } from './keys.js';
import * as THREE from 'three';
import { MISSIONS, UI } from './story.js';
import { TO } from './lines.js';
import { CAST } from './characters.js';
import { Car, RoadPath, angd, pick, rnd, clamp, steerTo } from './actors.js';
import { VEHICLES } from './vehicles.js';
const PN = { chaistall: ['ચંપામાસીની લારી', "Champakmasi's stall"], legislature: ['લેજિસ્લેચર', 'Legislature'], cornwall: ['કોર્નવોલ સેન્ટર', 'Cornwall Centre'], victoriapark: ['વિક્ટોરિયા પાર્ક', 'Victoria Park'], station: ['જૂનું સ્ટેશન', 'Old Union Station'], brandt: ['બ્રાન્ડ્ટ સેન્ટર', 'Brandt Centre'], museum: ['મ્યુઝિયમ', 'Museum'], dhaba: ['કાકાનો ઢાબો', "Kaka's dhaba"], conexus: ['કોનેક્સસ', 'Conexus Arts Centre'], sciencecentre: ['સાયન્સ સેન્ટર', 'Science Centre'], wascanalake: ['વસ્કાના લેક', 'Wascana Lake'], cathedral: ['કેથેડ્રલ', 'Cathedral'], broadway: ['બ્રોડવે', 'Broadway'], university: ['યુનિવર્સિટી', 'University'], warehouse: ['વેરહાઉસ', 'Warehouse District'], policehq: ['પોલીસ હેડક્વાર્ટર', 'Police HQ'], library: ['લાઇબ્રેરી', 'Library'], cityhall: ['સિટી હોલ', 'City Hall'] };
export const placeName = k => ({ gu: PN[k][0], en: PN[k][1] });
const fmt = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
export class Missions {
  constructor(G) { this.G = G; this.npcs = {}; this.cur = null; this.marks = []; const g = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, .5, 0); this.beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending, uniforms: { c: { value: new THREE.Color('#ffab1a') }, t: { value: 0 }, uFogD: { value: 0 }, uNight: { value: 0 } }, vertexShader: 'varying vec2 u;varying vec3 vN,vV;varying float vZ;void main(){u=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vZ=-mv.z;gl_Position=projectionMatrix*mv;}', fragmentShader: 'varying vec2 u;varying vec3 vN,vV;varying float vZ;uniform vec3 c;uniform float t,uFogD,uNight;void main(){float face=abs(dot(normalize(vN),normalize(vV)));float edge=smoothstep(0.,.22,face);float ring=smoothstep(0.,.045,u.y)*exp(-u.y*9.5)*edge;float baseSh=smoothstep(0.,.012,u.y)*(1.-smoothstep(.042,.092,u.y))*edge;float orangeBand=smoothstep(.024,.052,u.y)*exp(-max(0.,u.y-.042)*7.5)*edge;float topRim=smoothstep(.105,.132,u.y)*(1.-smoothstep(.142,.180,u.y))*edge;float glow=pow(max(0.,1.-u.y),3.0)*smoothstep(0.,.08,u.y)*pow(face,2.4);float pulse=.88+.12*sin(t*2.1);float fogF=exp(-vZ*vZ*uFogD*uFogD);float darkM=clamp(max(baseSh*.95,topRim*.52),0.,1.);vec3 dayC=mix(vec3(.88,.18,.008),vec3(.07,.035,.012),clamp(darkM/(orangeBand+darkM+1e-4),0.,1.));vec3 nightC=c*1.45;vec3 col=mix(dayC,nightC,uNight);float dayA=clamp(orangeBand*.92+baseSh*.80+topRim*.42+glow*.24,0.,1.);float nightA=clamp(ring*.78+glow*.28,0.,1.);float a=clamp(mix(dayA,nightA,uNight)*pulse*fogF,0.,1.);gl_FragColor=vec4(col,a);\n#include <colorspace_fragment>\n}' }); for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(g, this.beam); m.visible = false; m.renderOrder = 10; G.scene.add(m); this.marks.push(m); } this.box = new THREE.Mesh(new THREE.BoxGeometry(.55, .45, .55), new THREE.MeshStandardMaterial({ color: '#c98a45', roughness: .8, emissive: '#5a2c00', emissiveIntensity: .5 })); this.boxes = []; }
  next() { return MISSIONS.find(m => !this.G.save.done.includes(m.id)); }
  target() { return this.pin || this.next(); }
  meeting(m) {
    const G = this.G;
    if (m === MISSIONS[0] && !G.waypoint) {
      return G.hud.objective({ gu: 'હેતલને મળો', en: 'Meet Hetal' },
        { gu: 'વિક્ટોરિયા પાર્ક · નકશામાં પીળું ◆ જુઓ', en: 'Victoria Park · Find the yellow ◆ on the map' });
    }
    G.hud.objective(m, { gu: `${CAST[m.giver].gu}ને મળો — ${PN[m.placeAt][0]}`, en: `Meet ${CAST[m.giver].en} at ${PN[m.placeAt][1]}` });
  }
  goTo(m) { this.pin = m; this.G.waypoint = null; this.G.routeT = 0; this.this.meeting(m); }
  npc(id, p) { let n = this.npcs[id]; if (!n) n = this.npcs[id] = { id, talk: 0 }; if (p) { n.x = p.x; n.z = p.z; n.yaw = p.yaw; } return n; }
  person(id, place) { const G = this.G; if (id === 'champakmasi' && place === 'chaistall') { const s = G.stalls.list[0]; return { x: s.cx, z: s.cz, yaw: s.yaw, vendor: s }; } const p = G.places[place]; return this.npc(id, { x: p.x + Math.cos(p.yaw) * 1.6, z: p.z - Math.sin(p.yaw) * 1.6, yaw: p.yaw }); }
  mark(list, r = 2.2) { this.pts = list; this.r = r; }
  // ----- conversations
  talk(lines, person, done) { const G = this.G; if (!lines?.length) return done?.(); G.talk = { lines, i: -1, person, done, t: 0 }; G.player.vx = G.player.vz = 0; G.hud.hint(); G.audio.preload(lines.map(l => l.gu)); this.advance(); }
  advance() { const T = this.G.talk, G = this.G; if (!T) return; if (T.chat) return G.talks.key('KeyE'); T.i++; if (T.i >= T.lines.length) { G.talk = null; G.hud.put('sub', ''); T.done?.(); return; } const l = T.lines[T.i], c = CAST[l.who]; T.who = l.who; T.t = 1.6 + Math.max(l.gu.length * .062, l.en.length * .048); T.age = 0; G.hud.sub_(l.who === 'jigo' ? G.myName() : c ? (G.set.lang === 'en' ? c.en : c.gu) : '', l, true); const d = G.voice(l.who, l.gu); if (d) T.t = d + .5; }
  // ----- lifecycle
  gig(m) { const G = this.G; if (this.cur) this.fail(); if (this.fare) this.fare = null; this.pin = null; this.cur = { m, i: -1 }; G.hud.big(m, '', false, 2.2); this.step(); }
  start(m) { const G = this.G; this.pin = null; const n = this.person(m.giver, m.placeAt); G.audioMood('calm'); this.talk(m.intro, n, () => { this.cur = { m, i: -1 }; G.hud.big(m, '', false, 2.6); G.moment('start', G.hud.me(m)); this.step(); if (G.multi.others.size) setTimeout(() => this.cur?.m === m && !m.job && G.inv.offer('mission'), 3500); }); }
  // a friend's mission, picked up where they are
  join(m, i) { if (this.fare) this.fare = null; this.pin = null; this.cur = { m, i: i - 1 }; this.G.waypoint = null; this.G.hud.big(m, '', false, 2.6); this.G.sfx('bell'); this.step(); }
  step() { const c = this.cur, G = this.G; if (!c) return; this.clean(); c.i++; G.multi.stepped(c); if (c.i >= c.m.steps.length) return this.pass(); const s = c.s = { ...c.m.steps[c.i], n: 0, el: 0 }; const pl = s.place && G.places[s.place]; const road = p => ({ x: p.rx, z: p.rz }); this.pts = [];
    if (s.lines?.length) { const l = s.lines[0]; setTimeout(() => { const k = CAST[l.who]; G.hud.say(k ? k.gu : '', l, Math.max(6, G.voice(l.who, l.gu) + .4)); }, 900); }
    const need = (d, base) => Math.max(base || 0, Math.round(d / 9.5 + 25)); const me = G.player.car || G.player;
    if (s.type === 'goto' || s.type === 'honk') this.mark([road(pl)], s.type === 'honk' ? 16 : Math.min(s.radius || 10, 7));
    else if (s.type === 'talk') { s.p = this.person(s.who, s.place); this.mark([s.p], 1.7); }
    else if (s.type === 'drive') { s.at = road(pl); if (G.player.car?.id !== s.vehicle) { s.car = G.deliverCar(s.vehicle); if (s.car) s.car.keep = true; } }
    else if (s.type === 'deliver') { s.list = this.scatter(pl, s.count, 30, 130, true); let d = G.router.route(me.x, me.z, pl.rx, pl.rz)?.len || 900; for (let i = 1; i < s.list.length; i++) d += Math.hypot(s.list[i].x - s.list[i - 1].x, s.list[i].z - s.list[i - 1].z) * 1.5; s.left = need(d, s.time) + s.count * 7; }
    else if (s.type === 'collect') { s.list = this.scatter(G.places[s.near], s.count, 12, 60); s.list.forEach(p => { const b = this.box.clone(); b.position.set(p.x, .7, p.z); b.castShadow = true; G.scene.add(b); this.boxes.push(b); p.b = b; }); }
    else if (s.type === 'race') { s.list = s.places.map(k => road(G.places[k])); let d = 0, a = me; for (const p of s.list) { d += G.router.route(a.x, a.z, p.x, p.z)?.len || 600; a = p; } s.left = need(d, s.time) + 12; }
    else if (s.type === 'escape') G.police.set(s.stars); else if (s.type === 'chase') { const p = G.places[s.route[0]]; s.ri = 0; s.bar = 0; const id = VEHICLES[s.vehicle] ? s.vehicle : 'sedan', q = new Car(id, p.rx, p.rz, Math.atan2(p.dx, p.dz), 'flee', G); q.keep = true; q.brain = dt => this.flee(q, s, dt); if (q.spec.open) q.addDriver(null, 77); s.car = G.traffic.add(q); }
    G.routeT = 0; }
  scatter(p, n, r0, r1, road) { const G = this.G, o = []; for (let k = 0; k < 400 && o.length < n; k++) { const a = rnd(6.28), r = rnd(r1, r0), q = G.roads.near(p.rx + Math.sin(a) * r, p.rz + Math.cos(a) * r, e => e.c <= 3 && (!road || e.main)); if (!q) continue; const side = road ? 0 : q.e.w / 2 + .6, x = q.x + rnd(1, -1) * side, z = q.z + rnd(1, -1) * side; if (G.occupied(x, z, 1) || G.walls.inside(G.M, x, z) || o.some(b => Math.hypot(b.x - x, b.z - z) < 14 - k * .03)) continue; o.push({ x, z }); } while (o.length < n) o.push({ x: p.rx + o.length, z: p.rz }); return o; }
  flee(c, s, dt) { const G = this.G, T = G.player.car || G.player, d = Math.hypot(T.x - c.x, T.z - c.z); if (!s.go) { if (d < 45) s.go = 1; else { c.vx = c.vz = 0; return; } } const p = G.places[s.route[(s.ri + 1) % s.route.length]]; if (Math.hypot(p.rx - c.x, p.rz - c.z) < 20) { s.ri++; c.route = null; } if (!c.route) { c.route = G.router.route(c.x, c.z, p.rx, p.rz)?.pts || new Float32Array([c.x, c.z, p.rx, p.rz]); c.ri = 1; } const r = c.route; while (c.ri < r.length / 2 - 1 && Math.hypot(r[c.ri * 2] - c.x, r[c.ri * 2 + 1] - c.z) < 9 + Math.abs(c.speed) * .35) c.ri++; steerTo(c, dt, r[c.ri * 2], r[c.ri * 2 + 1], clamp(d < 25 ? 14.5 : d < 60 ? 12.5 : 9, 0, c.spec.topSpeed * .8)); }
  clean() { const s = this.cur?.s; for (const b of this.boxes) this.G.scene.remove(b); this.boxes = []; this.pts = []; if (s?.car) { s.car.keep = false; if (s.type === 'chase') { s.car.mode = 'parked'; } } }
  pass() { const G = this.G, m = this.cur.m; if (m.job) { const l = this.cur.s?.left || 0; this.clean(); this.cur = null; G.hud.objective(); G.routeT = 0; return m.done(l); } this.clean(); this.cur = null; const fin = () => { if (!G.save.done.includes(m.id)) G.save.done.push(m.id); G.pay(m.reward); G.brain.did(`the player finished a job called "${m.en}"`); const title = G.hud.me(m); G.moment('passed', title); G.audioMood('win'); setTimeout(() => G.audioMood('calm'), 9000); if (G.director?.shot?.id !== 'passed') G.hud.big(UI.missionPassed, `+$${m.reward} · ${G.hud.lang() === 'en' ? title.en : title.gu}`); G.hud.objective(); G.persist(); G.routeT = 0; }; const p = m.outro.map(l => l.who).find(w => w !== 'jigo'); let pr = null; const s = m.steps.at(-1); if (s.type === 'talk') pr = this.person(s.who, s.place); this.talk(m.outro, pr, fin); }
  fail(o = UI.tryAgain) { if (!this.cur) return; const G = this.G, m = this.cur.m; this.clean(); this.cur = null; G.talk = null; G.hud.put('sub', ''); if (m.job) { G.hud.objective(); G.hud.note(o, 'bad'); G.routeT = 0; return m.lost?.(); } G.sfx('mission_fail'); G.hud.big(UI.missionFailed, G.hud.t(o, ' · '), true); G.hud.objective(); G.audioMood('calm'); this.pin = m; G.routeT = 0; }
  // the player chose something else: no failure, the mission waits on the map
  leave(note) { const c = this.cur, G = this.G; if (!c) return; this.clean(); this.cur = null; G.talk = null; G.hud.put('sub', ''); G.hud.objective(); G.audioMood('calm'); G.multi.team.clear(); if (!c.m.job) this.pin = c.m; else if (c.m.id !== 'prep') c.m.lost?.(); if (note) G.hud.note(note, 'ok'); G.routeT = 0; }
  honked() { const s = this.cur?.s, G = this.G, me = G.player.car || G.player; if (s?.type === 'honk' && Math.hypot(me.x - G.places[s.place].rx, me.z - G.places[s.place].rz) < 45) { if (++s.n >= s.count) this.step(); } }
  goal() { const c = this.cur, s = c?.s, G = this.G; if (!s) { if (this.fare?.to) return this.fare.to; const m = this.target(); return m && !G.waypoint ? this.person(m.giver, m.placeAt) : null; } if (s.type === 'drive') return G.player.car?.id === s.vehicle ? s.at : s.car && !s.car.gone ? s.car : s.at; if (s.type === 'chase') return s.car; if (s.list) return s.list[s.type === 'collect' ? 0 : s.n]; if (s.type === 'warm') return s.w; return this.pts[0]; }
  talking(dt) { const G = this.G, T = G.talk; if (T.chat) return G.talks.tick(dt); T.t -= dt; T.age += dt; if (T.t < 0) this.advance(); if (T.person?.vendor?.v) T.person.vendor.v.talk = G.talk?.who === 'champakmasi' ? .2 : 0; }
  update(dt) {
    if (this.G.race.on) { for (const k of this.marks) k.visible = false; return; }
    const G = this.G, P = G.player, me = P.car || P, c = this.cur, s = c?.s; this.beam.uniforms.t.value += dt; this.beam.uniforms.uFogD.value = G.scene.fog?.density || 0; this.beam.uniforms.uNight.value = G.U.night.value; const near = (p, r) => p && Math.hypot(p.x - me.x, p.z - me.z) < r; let title = c?.m, hud = s, n = '';
    // cast standing around
    const m = !c && this.target(); if (m && !G.talk) { const p = this.person(m.giver, m.placeAt); this.pts = [p]; this.r = 1.5; if (near(p, 3.4)) { if (P.car) G.hud.hint('F', UI.exitVehicle); else { G.hud.hint('E', { gu: `${CAST[m.giver].gu} સાથે વાત કરો`, en: `Talk to ${CAST[m.giver].en}` }); G.act = () => this.start(m); } } } else if (!c && !G.talk) this.pts = [];
    for (const k in this.npcs) { const q = this.npcs[k], d = Math.hypot(q.x - G.focus.x, q.z - G.focus.z), use = (m && m.giver === k) || (s && s.p === q) || G.talk?.person === q; if ((use || q.ch) && d < 120 && (use || d < 60)) { if (!q.ch) { q.ch = G.takeChar(k, 1); G.scene.add(q.ch.group); } const g = q.ch.group; g.position.set(q.x, 0, q.z); const ty = d < 9 ? Math.atan2(me.x - q.x, me.z - q.z) : q.yaw; g.rotation.y += angd(g.rotation.y, ty) * Math.min(1, dt * 5); const tk = G.talk?.who === k; q.ch.update(dt, { speed: 0, state: tk ? 'talk' : d < 26 && d > 9 && use ? 'wave' : 'idle', talking: tk, look: d < 9 ? G.headPos : undefined }); } else if (q.ch) { G.scene.remove(q.ch.group); G.giveChar(q.ch); q.ch = null; } }
    if (G.talk) this.talking(dt); else if (s) {
      s.el += dt; if (s.left !== undefined) { s.left -= dt; n = fmt(s.left); if (s.left < 0) return this.fail({ gu: 'સમય પૂરો થઈ ગયો', en: 'Out of time' }); }
      if (s.type === 'goto') { if (near(this.pts[0], (s.radius || 10))) return this.step(); } else if (s.type === 'honk') n = `${s.n} / ${s.count}`;
      else if (s.type === 'talk') { if (near(s.p, 3.2)) { if (P.car) G.hud.hint('F', UI.exitVehicle); else { G.hud.hint('E', UI.talk); G.act = () => { const cs = CAST[s.who]; this.talk([{ who: 'jigo', gu: 'કામ થઈ ગયું!', en: 'Job done!' }, { who: s.who, gu: s.who === 'constable' ? 'સરસ. હવે ધ્યાનથી આગળ વધો.' : 'વાહ બકા, મસ્ત! ચાલ હવે આગળનું કામ.', en: s.who === 'constable' ? 'Good. Carry on, and carefully.' : 'Nicely done! Now for the next bit.' }], s.p, () => this.step()); }; } } }
      else if (s.type === 'drive') { if (P.car?.id === s.vehicle) { this.pts = [s.at]; this.r = 6; if (near(s.at, 11)) return this.step(); } else { if (s.car?.gone || (s.car && s.car.dmg > .97)) s.car = G.deliverCar(s.vehicle); if (s.car) s.car.keep = true; this.pts = s.car ? [s.car] : []; this.r = 3; hud = { gu: `${VEHICLES[s.vehicle].gu}માં બેસો`, en: `Get in the ${VEHICLES[s.vehicle].en}` }; } }
      else if (s.type === 'deliver' || s.type === 'race') { const p = s.list[s.n]; this.pts = [p]; this.r = 5; n += ` · ${s.n} / ${s.list.length}`; if (near(p, s.type === 'race' ? 13 : 8)) { s.n++; G.sfx('coin'); G.routeT = 0; if (s.n >= s.list.length) return this.step(); } }
      else if (s.type === 'collect') { for (const p of s.list) { p.b.rotation.y += dt * 1.5; p.b.position.y = .75 + Math.sin(this.beam.uniforms.t.value * 2.4) * .12; } const i = s.list.findIndex(p => near(p, P.car ? 3.2 : 1.7)); if (i >= 0) { G.scene.remove(s.list[i].b); s.list.splice(i, 1); s.n++; G.sfx('coin'); G.routeT = 0; } n = `${s.n} / ${s.count}`; this.pts = s.list; this.r = .9; if (!s.list.length) return this.step(); }
      else if (s.type === 'escape') { if (!G.police.stars) return this.step(); } else if (s.type === 'warm') { const q = G.stalls.nearest(me.x, me.z); s.w = q.s; this.pts = [q.s]; this.r = 3.2; if (q.d < 6) { s.n += dt; G.player.warm = Math.min(100, P.warm + dt * 4); } if (s.n >= s.seconds) return this.step();
        if (c.m === MISSIONS[0]) {
          const left = Math.ceil(s.seconds - s.n);
          title = q.d < 6 ? { gu: `અહીં રહો · ${left} સે`, en: `Stay here · ${left}s` }
            : { gu: 'લારી પાસે જાઓ', en: 'Go to the food stall' };
          hud = q.d < 6 ? { gu: 'કંઈ ખરીદવાની જરૂર નથી', en: 'No purchase needed' }
            : { gu: `ત્યાં ${left} સેકન્ડ ઊભા રહો`, en: `Stay nearby for ${left}s` };
        } else n = `${Math.min(s.seconds, Math.floor(s.n))} / ${s.seconds}`;
      }
      else if (s.type === 'chase') { const d = Math.hypot(s.car.x - me.x, s.car.z - me.z); this.pts = [s.car]; this.r = 2.8; if (s.go) { s.bar = clamp(s.bar + (d < 13 ? dt / 6 : -dt / 30), 0, 1); if (s.car.dmg > .35) s.bar = 1; s.far = d > 330 ? (s.far || 0) + dt : 0; if (s.far > 14) return this.fail({ gu: 'ગાડી ભાગી ગઈ', en: 'They got away' }); n = `${Math.round(s.bar * 100)}%`; hud = { gu: 'પાછળ ચોંટી રહો અને ગાડી રોકો!', en: 'Stay on their tail to stop them!' }; if (s.bar >= 1) return this.step(); } else hud = s; }
    }
    // Keep the pickup instructions above the map, including the count and the real horn control.
    if (c?.m === MISSIONS[0] && !G.talk) {
      if (s.type === 'drive') {
        title = { gu: 'ધ્રુવિલને લેવા જાઓ', en: 'Pick up Dhruvil' };
        if (P.car?.id === s.vehicle) hud = { gu: 'કોર્નવોલ સેન્ટર જાઓ', en: 'Drive to Cornwall Centre' };
      } else if (s.type === 'honk') {
        const key = keyName('KeyH');
        title = { gu: `હોર્ન · ${n}`, en: `Horn · ${n}` };
        hud = !P.car ? { gu: 'ગાડીમાં બેસો', en: 'Get in a vehicle' }
          : !near(this.pts[0], 45) ? { gu: 'કોર્નવોલ સેન્ટર પાછા જાઓ', en: 'Return to Cornwall Centre' }
          : G.pad ? { gu: 'ધ્રુવિલને બોલાવવા હોર્ન દબાવો', en: 'Tap Horn to call Dhruvil' }
          : { gu: `ધ્રુવિલને બોલાવવા ${key} દબાવો`, en: `Press ${key} to call Dhruvil` };
        n = '';
      } else if (s.type === 'goto') {
        title = { gu: 'ધ્રુવિલને ઉતારો', en: 'Drop off Dhruvil' };
        hud = { gu: 'યુનિવર્સિટી કેમ્પસ જાઓ', en: 'Drive to the University campus' };
      }
    }
    this.marks.forEach((k, i) => { const p = this.pts?.[i]; k.visible = !!p && !G.talk; if (p) { k.position.set(p.x, 0, p.z); k.scale.set(this.r, 1.05 + this.r * .45, this.r); } }); if (c && !G.talk) G.hud.objective(title, hud, n); else if (!c && G.life.s.heist && G.multi.crew.size) G.hud.objective({ gu: 'મિત્રો સાથે લૂંટ', en: 'Heist with friends' }, { gu: 'ખજાનો વૉલ્ટમાં અંદર જાવ', en: 'Go into the Khajano Vault' }); else if (!c && !this.fare && m && !G.talk) this.meeting(m); this.taxi(dt);
  }
  // ----- rickshaw fares
  taxi(dt) { const G = this.G, P = G.player, c = P.car, f = this.fare; if (this.cur || G.talk) { this.fare = null; return; } if (!f) { if (c?.id !== 'rickshaw') return; const p = G.peds.list.find(p => p.near && (p.st === 'walk') && Math.hypot(p.x - c.x, p.z - c.z) < 9); if (p && Math.abs(c.speed) < 3) { G.hud.hint('H', UI.pickupFare); this.cand = p; } else this.cand = null; return; }
    if (c?.id !== 'rickshaw') { f.out = (f.out || 0) + dt; if (f.out > 15) { this.fare = null; G.hud.objective(); } } f.left -= dt; f.say -= dt; if (f.say < 0) { f.say = rnd(34, 15); const l = f.said ? G.lines.pick('ride') : Math.random() < .6 && TO[f.k] || G.lines.pick('board'); f.said = 1; if (l) { const d = G.voice('ped', l.gu, { by: f }); G.hud.say('', l, Math.max(4.5, d + .3)); } } this.pts = [f.to]; this.r = 5; G.hud.objective(null, { gu: `મુસાફરને ${f.nm.gu} ઉતારો`, en: `Take your fare to ${f.nm.en}` }, fmt(f.left)); if (c && Math.hypot(f.to.x - c.x, f.to.z - c.z) < 11 && Math.abs(c.speed) < 4) { const tip = Math.round(f.base + Math.max(0, f.left) * .35); G.pay(tip); G.sfx('coin'); G.hud.big({ gu: `ભાડું $${tip}`, en: `Fare $${tip}` }, '', false, 2.2); this.fare = null; G.hud.objective(); G.routeT = 0; const l = G.lines.pick('arrive'); if (l) { G.voice('ped', l.gu, { by: f }); G.hud.say('', l, 4.5); } G.brain.did(`the player drove a passenger to ${f.nm.en}`); } else if (f.left < 0 && !f.late) { f.late = 1; G.hud.say('', { gu: 'અરે મોડું થઈ ગયું ભાઈ! ટિપ નહીં મળે.', en: 'We are late, brother! No tip.' }); } }
  hail() { const G = this.G, p = this.cand; if (!p || this.fare || this.cur) return; const c = G.player.car, k = pick(Object.keys(PN).filter(k => { const d = Math.hypot(G.places[k].rx - c.x, G.places[k].rz - c.z); return d > 350 && d < 1900; })) || 'station', t = G.places[k], len = G.router.route(c.x, c.z, t.rx, t.rz)?.len || 900; const i = G.peds.list.indexOf(p); if (i >= 0) { G.peds.list.splice(i, 1); G.scene.remove(p.c.group); G.giveChar(p.c); } this.fare = { to: { x: t.rx, z: t.rz }, nm: placeName(k), k, base: 6 + Math.round(len / 90), left: len / 8.5 + 20, say: rnd(3, .8) }; this.cand = null; G.sfx('door'); G.routeT = 0; }
}
export { PN };
