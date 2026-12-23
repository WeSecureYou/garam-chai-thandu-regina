// ગરમ ચા, ઠંડું રેજાઈના — an original open-world comedy on the real streets of Regina.
import { SZ, SEASONS, seasonOf } from './season.js';
import { KINDS as PARKED } from './parked.js';
import './game.css';
import './ios.css';
import './mobile.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { parseMap, City, Walls, RoadGrid, pip, hash } from './world.js';
import { Sky, WEATHER } from './sky.js';
import { TIMES } from './daylight.js';
import { Router, MapView } from './minimap.js';
import { createCharacter, randomPedLook, CAST } from './characters.js';
import { VEHICLES, createVehicle } from './vehicles.js';
import { STALLS, createStall } from './stalls.js';
import { createSetpiece } from './setpieces.js';
import { Car, Traffic, Peds, Police, RoadPath, angd, clamp, pick, rnd } from './actors.js';
import { Props, Stalls, Pieces, Fx } from './streets.js';
import { loadScans } from './scans.js';
import { loadNature } from './nature.js';
import { Occlusion } from './occlusion.js';
import { CinematicPass } from './postfx.js';
import { setLod } from './lod.js';
import { Hud } from './hud.js';
import { Missions, PN } from './missions.js';
import { GameAudio } from './audio.js';
import { Life } from './life.js';
import { LifeUI } from './lifeui.js';
import { Crimes } from './crimes.js';
import { Phone } from './phone.js';
import { Tube } from './radio.js';
import { Shops, FAKE, plantSigns } from './shops.js';
import { Inside, OX, OZ } from './inside.js';
import { Talk } from './talk.js';
import { Friends } from './friends.js';
import { Scenes } from './scenes.js';
import { Multi } from './multi.js';
import { Dials } from './dials.js';
import { Tune } from './tune.js';
import { Race } from './race.js';
import { Lobby, who } from './lobby.js';
import { Nav } from './nav.js';
import { Uber } from './uber.js';
import { Edge } from './edge.js';
import { Chat } from './chat.js';
import { Gearbox } from './exhaust.js';
import { Hacks } from './hacks.js';
import { Serve } from './serve.js';
import { Touch } from './touch.js';
import { YUM } from './orders.js';
import { Wreck } from './wreck.js';
import { knock, tumble } from './ragdoll.js';
import { UI, COLD_LINES, RADIO_DJ, DRIVER_RAGE, SIGNS } from './story.js';

const $ = id => document.getElementById(id), touch = matchMedia('(pointer:coarse)').matches, tick = () => new Promise(r => setTimeout(r, 0));
const load = async (p, gu, en) => { $('lb').style.width = p + '%'; $('lt').textContent = gu + ' · ' + en; await tick(); };
const QUAL = {
  low: { px: 1.6, shadow: 1024, range: 42, flakes: 1600, view: 480, traffic: 13, parked: 5, peds: 9, near: 85, props: .55, bloom: false, dancers: 6, samples: 0, ssr: 0, rays: 0, ssrSteps: 0, raySteps: 0 },
  med: { px: 1.4, shadow: 2048, range: 64, flakes: 3600, view: 750, traffic: 25, parked: 8, peds: 21, near: 95, props: .85, bloom: true, dancers: 10, samples: 2, ssr: .72, rays: .78, ssrSteps: 8, raySteps: 10 },
  high: { px: 2, shadow: 3072, range: 88, flakes: 7500, view: 1050, traffic: 34, parked: 10, peds: 34, near: 110, props: 1, bloom: true, dancers: 16, samples: 4, ssr: 1, rays: 1, ssrSteps: 14, raySteps: 14 } };
const GU = { 'Tim Hortons': 'ટિમ હોર્ટન્સ', 'Subway': 'સબવે', 'Dollarama': 'ડોલરામા', 'Safeway': 'સેફવે', 'Shoppers Drug Mart': 'શોપર્સ ડ્રગ માર્ટ', '7-Eleven': 'સેવન ઇલેવન', 'Starbucks': 'સ્ટારબક્સ', 'Cornwall Centre': 'કોર્નવોલ સેન્ટર', 'Brandt Centre': 'બ્રાન્ડ્ટ સેન્ટર', 'Regina City Hall': 'રેજાઈના સિટી હોલ', 'Casino Regina': 'કસિનો રેજાઈના', 'Regina Public Library Central Branch': 'રેજાઈના પબ્લિક લાઇબ્રેરી', 'Globe Theatre': 'ગ્લોબ થિયેટર', 'Royal Saskatchewan Museum': 'રોયલ સસ્કેચવન મ્યુઝિયમ', 'Conexus Arts Centre': 'કોનેક્સસ આર્ટ્સ સેન્ટર', 'Saskatchewan Science Centre': 'સાયન્સ સેન્ટર', 'Value Village': 'વેલ્યુ વિલેજ', 'Rasoi Indian Restaurant': 'રસોઈ', 'Caraway Grill': 'કેરાવે ગ્રિલ', 'Dawat India': 'દાવત ઇન્ડિયા', 'Royal Paan': 'રોયલ પાન', 'Spice Bazaar': 'સ્પાઇસ બજાર', 'Tandoori Kebab': 'તંદૂરી કબાબ', 'Canada Post': 'કેનેડા પોસ્ટ', 'Hotel Saskatchewan Radisson Plaza': 'હોટેલ સસ્કેચવન', 'Holy Rosary Cathedral': 'હોલી રોઝરી કેથેડ્રલ', 'Western Pizza': 'વેસ્ટર્ન પિઝા', 'Houston Pizza': 'હ્યુસ્ટન પિઝા', 'Italian Star Deli': 'ઇટાલિયન સ્ટાર ડેલી', 'A&W': 'એ એન્ડ ડબલ્યુ', "McDonald's": 'મેકડોનાલ્ડ્સ', 'Bushwakker Brewing': 'બુશવેકર', 'Esso': 'એસો', 'Petro-Canada': 'પેટ્રો કેનેડા', "Domino's": 'ડોમિનોઝ', 'Burger King': 'બર્ગર કિંગ', 'Smitty\'s': 'સ્મિટીઝ', '13th Ave Coffee House': '૧૩મી એવન્યુ કોફી હાઉસ', 'Saskatchewan Legislative Building': 'સસ્કેચવન લેજિસ્લેચર', 'Regina Police Service HQ': 'રેજાઈના પોલીસ', 'Regina Halal Market': 'રેજાઈના હલાલ માર્કેટ' };
const store = { get(k, d) { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return { ...d }; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const START = { cash: 60, done: [] };
const quiet = o => new Proxy(o, { get(t, k) { const v = t[k]; if (typeof v !== 'function') return v; return (...a) => { try { return v.apply(t, a); } catch (e) { if (!t['_w' + k]) { t['_w' + k] = 1; console.warn('audio', k, e.message); } } }; } });

class Game {
  async init() {
    this.demo = true; this.time = 0; this.pool = {}; this.zones = []; this.shake = 0; this.save = store.get('gctr-save', START); const mob = touch || (navigator.deviceMemory || 8) < 4; this.set = store.get('gctr-set', { q: mob ? 'low' : 'med', auto: true, lang: 'both', vol: .75 }); const params = new URLSearchParams(location.search);
    this.startHour = TIMES[params.get('time')]?.hour ?? 10.2;
    const dq = params.get('q'); if (Object.hasOwn(QUAL, dq)) { this.set.q = dq; this.set.auto = false; } this.q = { ...QUAL[this.set.q] };
    await load(8, 'ચા ઉકળે છે...', 'Boiling the chai'); await Promise.all([['600', 'Baloo Bhai 2'], ['800', 'Baloo Bhai 2'], ['400', 'Hind Vadodara'], ['600', 'Hind Vadodara'], ['700', 'Hind Vadodara']].flatMap(([w, f]) => [document.fonts.load(`${w} 30px "${f}"`, 'ગુજરાતી'), document.fonts.load(`${w} 30px "${f}"`, 'Regina')])).catch(() => {});
    await load(18, 'રેજાઈનાનો નકશો ખોલીએ છીએ', 'Unfolding the Regina map'); const raw = await (await fetch(import.meta.env.BASE_URL + 'map.json')).json(); this.M = parseMap(raw); plantSigns(this.M); for (const f of Object.values(FAKE)) GU[f.en] = f.gu; this.walls = new Walls(this.M); this.roads = new RoadGrid(this.M); await loadScans(this.set.q); await loadNature();
    const r = this.r = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !this.q.bloom, powerPreference: 'high-performance', stencil: false }); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.q.shadow = Math.min(this.q.shadow, r.capabilities.maxTextureSize || 4096);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, .12, 6000); this.U = { night: { value: 0 }, snow: { value: 0 }, wet: { value: .5 }, rooms: this.q.view > 600, time: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, carP: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, carC: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) } }; this.audio = quiet(new GameAudio()); this.audio.loadVoices(); document.addEventListener('visibilitychange', () => { if (document.hidden) this.audio.hush(); }); this.levels();
    await load(32, 'મકાનો પર બરફ પાથરીએ છીએ', 'Snowing on the rooftops'); this.city = new City(this.M, this.U, { aniso: Math.min(this.set.q === 'low' ? 2 : 8, r.capabilities.getMaxAnisotropy()), view: this.q.view, gu: GU, zones: this.zones }); this.scene.add(this.city.group); this.sky = new Sky(this.scene, r, this.U, this.q, this.startHour); Object.defineProperty(this.sky, 'info', { get() { return WEATHER[this.kind]; } });
    this.ices = this.M.areas.filter(a => a.k === 'w' && a.p.length > 20); this.resolvePlaces(); await load(48, 'લારીઓ ગોઠવીએ છીએ', 'Rolling out the food carts');
    this.player = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, yaw: 0, hp: 100, warm: 85, hurtT: 0, car: null, st: 'idle', punch: 0 }; this.focus = this.player; this.headPos = new THREE.Vector3(); this.traffic = new Traffic(this); this.fx = new Fx(this); this.stalls = new Stalls(this); this.pieces = new Pieces(this); this.props = new Props(this); this.peds = new Peds(this); this.police = new Police(this); this.router = new Router(this.M, this.roads); this.map = new MapView(this.M);
    await load(66, 'જીગો જેકેટ પહેરે છે', 'Jigo is finding his jacket'); this.me = createCharacter(who(this.set.char)[0], 1); this.scene.add(this.me.group); this.hud = new Hud(this); this.missions = new Missions(this); this.shops = new Shops(this); this.life = new Life(this); this.tune = new Tune(this); this.race = new Race(this); this.lifeui = new LifeUI(this); this.crimes = new Crimes(this); this.hacks = new Hacks(this); this.serve = new Serve(this); this.wreck = new Wreck(this); this.tube = new Tube(this); this.phone = new Phone(this); this.dial = { run: 1, car: 1, jump: 1 }; this.talks = new Talk(this); this.friends = new Friends(this); this.scenes = new Scenes(this); this.nav = new Nav(this); this.uber = new Uber(this); this.edge = new Edge(this); this.chat = new Chat(this); $('trip').onclick = () => this.phone.open('ride'); this.multi = new Multi(this); this.lobby = new Lobby(this); this.dials = new Dials(this); this.composer(); this.input(); addEventListener('resize', () => this.resize()); this.resize(); this.pickStart(); this.respawn('start', true); { const q = new URLSearchParams(location.search).get('season'); if (SEASONS[q]) this.set.season = q; this.seasons(true); this.sky.thunder = k => setTimeout(() => this.sfx('thunder'), 300 + k * 2200); } this.hud.money(); { const c = new URLSearchParams(location.search).get('room'); if (c) this.roomLink = c; this.heistLink = /^(quiet|loud)$/.exec(new URLSearchParams(location.search).get('heist') || '')?.[0]; }
    this.hl = new THREE.SpotLight('#ffe2b0', 0, 75, .5, .55, 1.3); this.hl.position.set(0, 1.1, 0); this.scene.add(this.hl, this.hl.target); this.pl = Array.from({ length: this.set.q === 'low' ? 2 : 5 }, () => { const l = new THREE.PointLight('#ffc069', 0, 17, 1.6); this.scene.add(l); return l; });
    await load(78, 'રિક્ષાનું એન્જિન ગરમ કરીએ છીએ', 'Plugging in the rickshaw'); let n = 0; while (this.city.update(this.player.x, this.player.z, 2) > 26 && n++ < 60) if (n % 6 === 0) await load(78 + n / 4, 'બસ, બે મિનિટ!', 'Just two minutes'); for (let i = 0; i < 16; i++) { this.traffic.spawnAI(20, 150, null, true); this.peds.spawn(12, 70); } this.props.update(this.player.x, this.player.z, 0);
    await load(93, 'ટ્રકો શણગારીએ છીએ', 'Decorating the trucks'); await this.prewarm(); this.demo = true; this.paused = true; this.demoA = 0; this.frame(1 / 60); await load(97, 'ચા તૈયાર છે!', 'Chai is ready'); this.r.compile(this.scene, this.cam); $('ui').hidden = false; $('ui').style.visibility = 'hidden'; !this.roomLink && this.lastRoom(); this.roomLink ? this.lobby.open() : this.hud.title(true); $('load').remove(); let last = performance.now(); const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); this.perf((t - last)); last = t; if (dt > 0 && !document.hidden) this.frame(dt); }; requestAnimationFrame(loop);
  }
  async prewarm() { // build every model, LOD level, texture and shader once so nothing hitches while playing
    const g = new THREE.Group(), cells = [.05, .11, .24], made = [], seen = []; for (const id of Object.keys(VEHICLES)) { const v = this.pool[id]?.pop() || createVehicle(id, { seed: 11 }); for (const l of [1, 2, 3, 0]) setLod(v.group, l, cells); v.setLights({ head: 1, brake: 1, indicator: 0, beacon: 0 }); g.add(v.group); made.push([id, v]); await tick(); }
    const st = Object.keys(STALLS).map(id => createStall(id, 5)); for (const s of st) g.add(s.group); await tick(); for (const c of (this.chars || []).concat(this.peds.list.map(p => p.c)).slice(0, 14)) { for (const l of [1, 2, 0]) setLod(c.group, l, [.028, .06]); } const sp = this.set.q === 'low' ? [] : this.pieces.list.map(p => createSetpiece(p.id, 7)); for (const s of sp) g.add(s.group);
    if (this.set.q !== 'low') for (const k of ['home', 'cafe']) { const I = new Inside(this, k, { home: this.life.home, name: 'Tim Hortons', seed: 3 }); this.cam.position.set(OX, 1.6, OZ + I.d / 2 - .4); this.cam.lookAt(OX, 1.2, OZ); this.cam.updateMatrixWorld(); this.r.compile(this.scene, this.cam); this.comp ? this.comp.render(.016) : this.r.render(this.scene, this.cam); I.dispose(); await tick(); }
    g.position.set(this.player.x, -40, this.player.z); g.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; seen.push(o); } }); this.scene.add(g); this.camera(.016); await tick(); this.r.compile(this.scene, this.cam); this.comp ? this.comp.render(.016) : this.r.render(this.scene, this.cam); this.scene.remove(g); for (const o of seen) o.frustumCulled = true; g.position.set(0, 0, 0); for (const [id, v] of made) { g.remove(v.group); (this.pool[id] ||= []).push(v); } for (const s of [...st, ...sp]) { g.remove(s.group); s.dispose(); } }
  // ----- a different corner of Regina every time
  pickStart() { const L = this.stalls.list.filter(s => s.id !== 'dhaba'), s = this.startStall = L[Math.floor(Math.random() * L.length)]; this.places.start = { x: s.cx + Math.sin(s.yaw) * 1.6, z: s.cz + Math.cos(s.yaw) * 1.6, yaw: s.yaw + Math.PI, dx: 1, dz: 0 }; }
  anywhere() { for (let i = 0; i < 200; i++) { const e = pick(this.M.edges); if (!e.main || e.len < 40) continue; const p = { x: e.p[0], z: e.p[1] }, q = this.roads.near(p.x, p.z, e => e.main); if (!q) continue; const x = q.x + e.w / 2 + 3, z = q.z + 2; if (this.clear(x, z, .8, .2)) return { x, z, rx: q.x, rz: q.z, yaw: rnd(6.28) }; } return this.places.victoriapark; }
  myName(l = this.set.lang) { const w = who(this.set.char); return this.set.name || (l === 'en' ? w[2] : w[1]); }
  // swaps the player's body for another character, keeping their place
  // true while a real person, here or in the room, is playing this character
  played(id) { if (this.playerId === id) return true; for (const o of this.multi.others.values()) if (who(o.d.c)[0] === id) return true; return false; }
  get playerId() { return who(this.set.char)[0]; }
  setChar(i) { if ((this.set.char || 0) === i) return; const a = this.me, g = a.group, b = createCharacter(who(i)[0], 1); this.set.char = i; g.parent?.add(b.group); b.group.position.copy(g.position); b.group.quaternion.copy(g.quaternion); g.parent?.remove(g); a.dispose(); this.me = b; this.persist(); }
  get me_() { return this.myName(); }
  friendBlips() { return [...this.friends.list.map(f => ({ x: f.x, z: f.z, kind: 'friend', color: f.c, edge: true, label: this.friends.name(f) })), ...[...this.multi.others.values()].map(o => ({ x: o.d.x, z: o.d.z, kind: 'friend', color: '#19c3b2', edge: true, label: o.d.n }))]; }
  // ----- world queries
  onIce(x, z) { for (const a of this.ices) if (pip(x, z, a.p)) return true; return false; }
  surface(x, z) { if (this.inside) return FLOORING; const q = this.roads.near(x, z, null); if (q && q.d < q.e.w / 2 + .6) return { grip: 1, speed: 1, drag: 0, k: 'road' }; if (this.iceC && Math.hypot(this.iceC.x - x, this.iceC.z - z) < 3) return this.iceC.v; const sno = SZ.sno.value, ice = this.onIce(x, z), v = ice ? sno > .5 ? { grip: .3, speed: .9, drag: 0, k: 'ice' } : { grip: .6, speed: .3, drag: 1.3, k: 'water' } : sno > .3 ? { grip: .72, speed: .62, drag: .3, k: 'snow' } : { grip: .88, speed: .8, drag: .2, k: 'grass' }; this.iceC = { x, z, v }; return v; }
  occupied(x, z, r) { if (this.props?.clutter?.carAt(x, z, r + 1.2)) return true; for (const q of this.zones) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return true; return false; }
  clear(x, z, r, road = .4) { if (this.occupied(x, z, r) || this.onIce(x, z)) return false; const p = { x, z }; if (this.walls.push(p, r)) return false; if (this.walls.inside(this.M, x, z)) return false; const n = Math.ceil(r / 5) + 1; for (let i = 0; i < 8; i++) { const a = i * .785, q = this.roads.near(x + Math.sin(a) * r * .9, z + Math.cos(a) * r * .9, e => e.c !== 4 || r > 5, 1); if (q && q.d < q.e.w / 2 + road) return false; } return true; }
  hitPost(p, r) { return this.props.hit(p, r); }
  resolvePlaces() { this.places = {}; for (const [k, p] of Object.entries(this.M.places)) { let best = null; for (let s = 0; s < 60 && !best; s++) for (const sd of [1, -1]) { const o = (s % 2 ? -1 : 1) * Math.ceil(s / 2) * 5, rx = p.x + p.dx * o, rz = p.z + p.dz * o, nx = -p.dz * sd, nz = p.dx * sd, d = p.w / 2 + 3.2, x = rx + nx * d, z = rz + nz * d; if (this.clear(x, z, 2.6, .3)) { best = { x, z, rx, rz, yaw: Math.atan2(-nx, -nz), dx: p.dx, dz: p.dz, road: p.road }; break; } } this.places[k] = best || { x: p.x - p.dz * (p.w / 2 + 2), z: p.z + p.dx * (p.w / 2 + 2), rx: p.x, rz: p.z, yaw: Math.atan2(p.dz, -p.dx), dx: p.dx, dz: p.dz }; } }
  // ----- character pool
  takeChar(who, seed = 1, want) { const P = this.chars ||= []; if (want) { for (let i = 0; i < 60 && !want(randomPedLook(seed)); i++) seed++; } else if (!who) { const c = P.find(c => !c.who); if (c && P.length > 14) { P.splice(P.indexOf(c), 1); c.group.visible = true; c.group.rotation.set(0, 0, 0); return c; } } else { const i = P.findIndex(c => c.who === who); if (i >= 0) return P.splice(i, 1)[0]; } const c = createCharacter(who || randomPedLook(seed), seed); c.who = who; return c; }
  giveChar(c) { c.talk = 0; setLod(c.group, 0, [.05, .1]); (this.chars ||= []).length < 40 ? this.chars.push(c) : c.dispose(); }
  // ----- sound and speech
  sfx(n, at) { if (this.demo) return; this.audio.sfx(n, at?.x !== undefined ? { x: at.x, z: at.z } : undefined); }
  horn(c, d = .5) { if (!this.demo) this.audio.horn(c.spec.horn, { x: c.x, z: c.z }, d); }
  // Speaks a line with its recording and returns how long it lasts (0 = subtitles only).
  voice(w, gu) { if (w === 'jigo' && who(this.set.char)[3]) return 0; if (this.demo || this.set.voice === false || this.set.vox === 0 || document.hidden) return 0; const rate = w === 'ped' ? rnd(1.04, .97) : 1, vol = this.set.vox ?? 1, d = this.audio.say(gu, { rate, volume: vol, speed: this.set.vspd ?? 1, pitch: this.set.vpit ?? 1, tone: this.set.vtone }); if (!d) this.audio.speak(gu, { rate, volume: this.set.vol * vol }); return d; }
  sample() { this.audio.unlock(); this.voice('jigo', pick(YUM).gu); }
  bark(a, l, who) { if (this.demo || this.talk || this.time < (this.barkT || 0)) return; this.barkT = this.time + 3.5; const d = this.voice(who || 'ped', l.gu); this.barkT += d; this.hud.say(who ? (this.set.lang === 'en' ? CAST[who].en : CAST[who].gu) : '', l, Math.max(3.6, d + .3)); }
  siren(on, c) { if (on !== this._si) { this._si = on; this.sfx(on ? 'siren_start' : 'siren_stop', c); } } audioMood(m) { if (this.mood !== m) { this.mood = m; this.audio.musicState(m); } }
  levels() { const S = this.set; this.audio.setMaster(S.vol); this.audio.setLevels(S.radio ?? .8, S.music ?? .7); this.tube?.vol(); }
  crime(v) { if (!this.demo && !this.dial.calm && !this.race.on) this.police.crime(v); }
  pay(d) { this.save.cash = Math.max(0, this.save.cash + Number(d)); this.hud.money(Math.round(d)); if (d > 0) this.sfx('coin'); this.persist(); }
  persist() { store.set('gctr-save', this.save); store.set('gctr-set', this.set); }
  reset() { this.uber.end(); this.race.end(); if (this.inside) this.leaveNow(true); this.tube.stop(); this.missions.fail(); this.save = { cash: 60, done: [] }; this.life.load(); this.friends.list.forEach(f => { f.join = 0; this.friends.drop(f); }); this.life.spots = null; this.viewing = null; this.waypoint = null; this.missions.pin = null; this.police.clear(); (this.pickStart(), this.respawn('start', true)); this.hud.money(); this.sky.time = this.startHour; this.sky.set('clear', true); this.persist(); }
  // ----- play state
  // a phone that ran out of memory reloads the page: offer the same room again
  lastRoom() { try { const [c, t] = (sessionStorage.gctrRoom || '').split(':'); if (c && Date.now() - t < 9e5) this.roomLink = c; } catch { /* private mode */ } }
  play() { this.playing = true; this.demo = false; this.paused = false; this.lockT = performance.now(); if (this.life.s.jail && !this.inside && !this.dying) this.enterNow('jail', {}); if (this.roomLink) { this.multi.join(this.roomLink, this.heistLink); this.roomLink = this.heistLink = null; } $('ui').style.visibility = 'visible'; if (!this.introd && !this.save.done.length) { this.introd = 1; this.hud.big({ gu: 'કેમ છો, રેજાઈના!', en: 'Kem cho, Regina!' }, this.hud.t(UI.subtitle, ' · ')); } this.audio.unlock()?.then?.(() => this.audioMood('calm')); $('c').focus(); if (!touch) $('c').requestPointerLock?.()?.catch?.(() => {}); }
  // ----- going indoors
  pos() { return this.inside?.from || this.player.car || this.player; }
  fade(fn) { if (this.busy) return; this.busy = 1; const f = $('fade'); f.classList.add('on'); setTimeout(() => { try { fn(); } finally { setTimeout(() => { f.classList.remove('on'); this.busy = 0; }, 60); } }, 330); }
  enter(kind, o = {}) { if (!this.dying) this.fade(() => this.enterNow(kind, o)); }
  enterNow(kind, o = {}) { const P = this.player; this.hud.put('sub', ''); if (P.car) this.exit(true); if (this.inside) this.leaveNow(true); const d = o.door || o, from = { x: P.x, z: P.z, yaw: d.yaw ?? P.yaw }; this.act = null; this.hud.hint(); for (const m of this.missions.marks) m.visible = false; const I = new Inside(this, kind, o); I.from = from; this.inside = I; const s = I.start || [0, I.d / 2 - 1.5, Math.PI]; const n = this.multi.on ? [this.multi.me, ...this.multi.others.keys()].sort().indexOf(this.multi.me) : 0; P.x = OX + s[0] + [0, .9, -.9, 1.8, -1.8, .5, -.5, 0][n % 8]; P.z = OZ + s[1] - (n > 4 ? .9 : 0); P.yaw = this.cy = s[2]; this.cp = .16; P.vx = P.vz = P.vy = P.y = 0; this.cr = undefined; this.sky.snow.visible = false; this.sky.setShadowSize(Math.max(I.w, I.d) * .62); this.hl.intensity = 0; document.body.classList.add('in'); this.siren(false); this.hud.put('street', kind === 'home' ? this.hud.t(this.life.home.type, ' · ') : kind === 'jail' ? this.hud.t(PNX, ' · ') : this.hud.t({ gu: GU[o.name] || o.name, en: o.name }, ' · ')); this.camera(.016); this.r.compile(this.scene, this.cam); if (kind !== 'jail') this.sfx('door'); }
  leave(now) { if (now) this.leaveNow(); else this.fade(() => this.leaveNow()); }
  leaveNow(quiet) { const I = this.inside, P = this.player; if (!I) return; I.end?.(); this.inside = null; I.dispose(); document.body.classList.remove('in'); P.x = I.from.x; P.z = I.from.z; P.yaw = this.cy = I.from.yaw; P.vx = P.vz = P.vy = P.y = 0; this.cr = undefined; this.sky.snow.visible = true; this.sky.setShadowSize(this.q.range); for (const m of this.missions.marks) m.visible = false; this.hud.objective(); this.hud.put('street', ''); this.routeT = 0; if (!quiet) { this.sfx('door'); I.after?.(); } }
  unlock() { this.paused = true; this.keys = {}; this.pad?.reset(); this.lockT = performance.now(); if (document.pointerLockElement) document.exitPointerLock(); }
  respawn(place, full) { const P = this.player; if (this.uber?.on) this.uber.end(); this.multi?.getOff(); if (P.car) this.exit(true); const p = this.places[place], s = place === 'chaistall' ? this.stalls.list[0] : null; P.x = s ? s.cx + Math.sin(s.yaw) * 1.6 : p.x; P.z = s ? s.cz + Math.cos(s.yaw) * 1.6 : p.z; P.yaw = s ? s.yaw + Math.PI : p.yaw; this.cy = P.yaw; this.cp = .16; P.vx = P.vz = P.vy = P.y = 0; P.hp = 100; P.warm = Math.max(P.warm, 85); if (full) { this.homeCar = this.deliverCar('rickshaw', true); this.homeCar.mine = 1; this.tune.fit(this.homeCar); } }
  async whiteout(o, sub, place, cost, then) { if (this.dying) return; this.dying = true; this.missions.cur && this.missions.fail(); this.hud.big(o, this.hud.t(sub, ' · '), true, 4); await new Promise(r => setTimeout(r, 1900)); $('fade').classList.add('on'); await new Promise(r => setTimeout(r, 600)); this.police.clear(); if (this.inside) this.leaveNow(true); this.respawn(place); if (cost) this.pay(-Math.min(this.save.cash, cost)); then?.(); $('fade').classList.remove('on'); this.dying = false; }
  busted() { const n = Math.max(1, this.police.stars); this.whiteout(UI.busted, { gu: 'હવે થોડા દિવસ કોટડીમાં. ચા નહીં મળે.', en: 'Off to the cells. There is no chai in there.' }, 'policehq', 0, () => { this.lifeui.jailed(n); this.enterNow('jail', {}); }); }
  deliverCar(id, home) { const P = this.player.car || this.player; let q = null; for (const R of [16, 30, 60, 100]) { for (let i = 0; i < 14 && !q; i++) { const a = rnd(6.28), n = this.roads.near(P.x + Math.sin(a) * R, P.z + Math.cos(a) * R, e => e.main); if (!n || n.s < 12 || n.s > n.e.len - 12) continue; const j = Math.max(1, n.e.cum.findIndex(c => c >= n.s)), dx = n.e.p[j * 2] - n.e.p[j * 2 - 2], dz = n.e.p[j * 2 + 1] - n.e.p[j * 2 - 1], l = Math.hypot(dx, dz) || 1, w = n.e.w / 2 - VEHICLES[id].width / 2 - .35, x = n.x - dz / l * w, z = n.z + dx / l * w; if (this.traffic.cars.some(c => Math.hypot(c.x - x, c.z - z) < c.rad + VEHICLES[id].length / 2 + .6)) continue; q = [x, z, Math.atan2(dx, dz)]; } if (q) break; } if (!q) q = [P.x + 4, P.z, 0]; return this.traffic.add(new Car(id, ...q, 'parked', this)); }
  nearCar() { const P = this.player; let b = null, bd = 4.2; for (const c of this.traffic.cars) { if (c.mode === 'flee') continue; const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), dx = P.x - c.x, dz = P.z - c.z, f = Math.abs(dx * sn + dz * cs) - c.spec.length / 2, l = Math.abs(dx * cs - dz * sn) - c.r, d = Math.hypot(Math.max(0, f), Math.max(0, l)); if (d < bd && Math.abs(c.speed) < 7) { bd = d; b = c; } } return b; }
  parkedCar() { const P = this.player; return this.inside || P.y > 1 ? null : this.props.clutter.carAt(P.x, P.z, 3); }
  takeParked(c) { this.props.clutter.take(c); const q = new Car(PARKED[c.id], c.x, c.z, c.ry, 'parked', this); this.traffic.add(q); this.getIn(q); if (Math.random() < .3) this.crime(1); }
  getIn(c) { const P = this.player; if (c.mode === 'ai' || c.mode === 'loose' || c.mode === 'police') { const pol = c.mode === 'police'; c.dropDriver(); const p = this.peds.spawn(1, 2) || null; if (p) { p.x = c.x + Math.cos(c.yaw) * (c.r + .8); p.z = c.z - Math.sin(c.yaw) * (c.r + .8); p.st = 'flee'; p.t = 6; } this.bark(c, pick(DRIVER_RAGE)); this.crime(pol ? 2 : 1); } c.dropDriver(); c.siren = false; c.brain = null; c.mode = 'player'; c.path = null; c.sp = undefined; P.car = c; this.focus = c; c.v.group.add(this.me.group); const d = c.spec.driver; this.me.group.position.set(d.x, d.y, d.z); this.me.group.rotation.set(0, 0, 0); this.sfx('door', c); this.tune.fit(c); this.tune.sound(c); this.cy = c.yaw; this.camBack = 0; this.routeT = 0; }
  exit(force) { const P = this.player, c = P.car; if (!c || (!force && Math.abs(c.speed) > 6)) return; P.car = null; this.focus = P; c.mode = 'parked'; c.keep = c === this.homeCar && false; c.t = 0; this.scene.add(this.me.group); const s = c.r + .55, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); let q = { x: c.x - cs * s, z: c.z + sn * s }; const t = { ...q }; if (this.walls.push(t, .4)) q = { x: c.x + cs * s, z: c.z - sn * s }; P.x = q.x; P.z = q.z; P.yaw = c.yaw; P.vx = P.vz = 0; P.y = 0; this.sfx('door', c); this.eng?.stop?.(); this.eng = null; if (this.audio.radio?.on && !this.buds) this.audio.radio.off(); this.cache = null; }
  heading() { return this.player.car ? this.player.car.yaw : this.player.yaw; }
  blips(full) { const o = []; if (this.race.on) { for (const r of this.race.on.all) if (!r.me) o.push({ x: r.c.x, z: r.c.z, kind: 'friend', color: '#ff5a3c', edge: true, label: full ? r.n[this.set.lang === 'en' ? 'en' : 'gu'] : '' }); for (const b of this.friendBlips()) o.push(b); return o; } for (const s of this.tune.shops()) if (full || Math.hypot(s.x - this.player.x, s.z - this.player.z) < 420) o.push({ x: s.x, z: s.z, kind: 'place', color: '#b06bff', label: full ? s.name : '', edge: false }); for (const s of this.stalls.list) if (full || s.d < 420) o.push({ x: s.x, z: s.z, kind: s.id === 'chai' ? 'chai' : 'food', label: full && s.main ? (s.id === 'chai' ? PN.chaistall[0] : PN.dhaba[0]) : '' }); for (const b of this.friendBlips()) if (full || Math.hypot(b.x - this.player.x, b.z - this.player.z) < 500) o.push({ ...b, edge: !!full }); if (this.scenes.cur) o.push({ x: this.scenes.cur.p.x, z: this.scenes.cur.p.z, kind: 'mission', color: '#7fe3ff', edge: true }); if (full) for (const [k, p] of Object.entries(this.places)) if (k !== 'chaistall' && k !== 'dhaba' && PN[k]) o.push({ x: p.x, z: p.z, kind: 'place', label: this.set.lang === 'en' ? PN[k][1] : PN[k][0], edge: true }); for (const c of this.traffic.cars) if (c.mode === 'police') o.push({ x: c.x, z: c.z, kind: 'police', edge: true }); if (this.uber.c) o.push({ x: this.uber.c.x, z: this.uber.c.z, kind: 'taxi', color: '#fff', edge: true }); if (this.homeCar && !this.homeCar.gone && this.homeCar !== this.player.car) o.push({ x: this.homeCar.x, z: this.homeCar.z, kind: 'taxi', edge: false }); const g = this.missions.goal(); if (g) o.push({ x: g.x, z: g.z, kind: this.missions.cur || this.missions.fare ? 'target' : 'mission', edge: true }); if (this.waypoint) o.push({ ...this.waypoint, kind: 'waypoint', edge: true }); return o; }
  navigate(dt, force) { this.nav.update(dt, force); }
  // ----- input
  input() {
    this.keys = {}; const c = $('c'); const press = k => { if (this.phone.bell && (k === 'KeyY' || k === 'KeyN')) return this.phone.answer(k === 'KeyY'); if (k === 'KeyT' && this.multi.on) return this.chat.show(); if (k === 'Backquote' && this.own) return this.paused ? null : this.dials.open(); if (this.paused) return; if (this.talk?.chat) return this.talks.key(k); if (this.talk && (k === 'KeyE' || k === 'Space' || k === 'Enter' || k === 'KeyF')) return this.talk.age > .25 && this.missions.advance(); this.keys[k] = 1; const P = this.player; if (this.dying || this.busy) return; if (k === 'KeyF') P.ride ? this.uber.on === 'ride' ? this.uber.out(1) : this.multi.getOff() : !P.car && this.lift ? this.lift === 'uber' ? this.uber.board() : this.multi.getOn(this.lift) : P.car ? this.race.on ? this.hud.note({ gu: 'રેસ ચાલુ છે! ફોનમાંથી છોડી શકાય.', en: 'You are racing! Quit from the phone.' }, 'warn') : this.exit() : (b => b ? this.getIn(b) : (b = this.parkedCar()) && this.takeParked(b))(this.nearCar()); else if (k === 'KeyE') this.act?.(); else if (k === 'KeyH') { if (P.car) { this.horn(P.car, .55); P.car.hornH = 1; this.missions.honked(); this.missions.hail(); for (const p of this.peds.list) if (p.dist < 13 && Math.random() < .3) this.bark(p, { gu: 'અરે ધીરે ભઈ, કાન ફૂટી જશે!', en: 'Easy, man, my ears!' }); } else this.audio.sfx('bell'); } else if (k === 'KeyR') { if (this.tube.on) return this.tube.next(); this.audio.radio?.next(); if (!P.car) this.buds = 1; const s = this.audio.radio?.nameGu; if (s) { this.djT = 6; this.hud.say(s, pick(RADIO_DJ), 4); } } else if (k === 'KeyM') this.hud.full(() => this.play()); else if (k === 'KeyP' || k === 'Tab') this.phone.open(); else if (k === 'Escape') this.hud.title(false); else if (k === 'KeyC') this.camMode = ((this.camMode || 0) + 1) % 3; else if (k === 'Space' && !P.car && P.y <= 0 && !P.punch) { P.vy = 4.3 * Math.sqrt(this.dial.jump); P.y = .01; } };
    addEventListener('pagehide', () => { try { this.multi?.leave(); } catch { /* closing */ } }); addEventListener('keydown', e => { if (e.repeat) { if (!this.paused) e.preventDefault(); return; } if (this.typing) return; if (this.paused) { if (e.target.tagName === 'INPUT') return; if (/^(Escape|KeyM|KeyP|Tab)$/.test(e.code)) { e.preventDefault(); this.hud.escape(e.code); } return; } if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.ctrlKey || e.metaKey) return; if (e.code === 'KeyT') e.preventDefault(); press(e.code); }); addEventListener('keyup', e => { this.keys[e.code] = 0; }); addEventListener('blur', () => { this.keys = {}; });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) { if (performance.now() - this.lockT > 700 && !this.paused && !this.demo && !this.dying) this.hud.title(false); } else if (this.paused) { this.lockT = performance.now(); document.exitPointerLock(); } }); const look = (dx, dy) => { this.cy -= dx; this.cp = clamp(this.cp + dy, -.5, 1.15); this.lookT = 1.6; }; addEventListener('mousemove', e => { if (document.pointerLockElement === c) look(e.movementX * .0024, e.movementY * .002); }); c.addEventListener('mousedown', () => { if (this.paused) return; if (this.talk) return this.missions.advance(); if (!touch && !document.pointerLockElement) { c.requestPointerLock?.()?.catch?.(() => {}); return; } this.punch(); });
    if (touch) { document.body.classList.add('touch'); let id = null, lx, ly; c.addEventListener('pointerdown', e => { if (this.talk) return this.missions.advance(); id = e.pointerId; lx = e.clientX; ly = e.clientY; }); addEventListener('pointermove', e => { if (e.pointerId === id) { look((e.clientX - lx) * .006, (e.clientY - ly) * .005); lx = e.clientX; ly = e.clientY; } }); const up = e => { if (e.pointerId === id) id = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); this.pad = new Touch(this, press); }
  }
  axes(dt = .016) { const k = this.keys, s = this.stick; if (this.pad && this.player.car && (this.pad.gas || this.pad.brake || this.pad.want || !(k.KeyW || k.KeyS || k.KeyA || k.KeyD || k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight))) return this.pad.axes(dt); if (s) return [Math.abs(s[0]) > .12 ? -s[0] : 0, Math.abs(s[1]) > .15 ? -s[1] : 0]; const g = navigator.getGamepads?.()[0]; let x = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); if (g) { if (Math.abs(g.axes[0]) > .15) x = -g.axes[0]; const t = g.buttons[7].value - g.buttons[6].value; if (this.player.car && Math.abs(t) > .05) y = t; else if (Math.abs(g.axes[1]) > .15) y = -g.axes[1]; if (Math.abs(g.axes[2]) > .12) this.cy -= g.axes[2] * .04; if (Math.abs(g.axes[3]) > .12) this.cp = clamp(this.cp + g.axes[3] * .025, -.5, 1.15); } return [x, y]; }
  punch() { const P = this.player; if (P.car || P.punch > 0 || this.dying) return; P.punch = .55; setTimeout(() => { for (const p of this.peds.list) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 1.7 && Math.abs(angd(P.yaw, Math.atan2(p.x - P.x, p.z - P.z))) < 1) { this.peds.hurt(p, Math.sin(P.yaw) * 3, Math.cos(P.yaw) * 3); this.crime(.7); this.bark(p, { gu: 'અરે ભાઈ, શું બગાડ્યું છે તારું મેં?!', en: 'Hey man, what did I ever do to you?!' }); break; } } }, 180); }
  // ----- on foot
  walk(dt) { const P = this.player; if (this.dial.fly && !this.inside) return this.flying(dt); if (P.rag) return this.fallen(dt); let [x, y] = this.talk || this.dying ? [0, 0] : this.axes(); const l = Math.min(1, Math.hypot(x, y)), run = this.keys.ShiftLeft || this.keys.ShiftRight || this.pad?.dash, sp = l * (run ? this.inside ? 4 : 6.2 * this.dial.run : 2.6) * (P.warm < 15 ? .7 : 1), ice = this.surface(P.x, P.z).k === 'ice', k = 1 - Math.exp(-dt * (P.y > 0 ? 1.5 : ice ? 2.2 : 10)); if (l > .05) { const a = this.cy + Math.atan2(x, y); P.yaw += angd(P.yaw, a) * (1 - Math.exp(-dt * 11)); P.vx += (Math.sin(a) * sp - P.vx) * k; P.vz += (Math.cos(a) * sp - P.vz) * k; } else { P.vx -= P.vx * k; P.vz -= P.vz * k; } P.punch = Math.max(0, P.punch - dt); if (P.y > 0 || P.vy) { P.vy -= 12 * dt; P.y += P.vy * dt; if (P.y <= 0) { P.y = 0; P.vy = 0; this.sfx('step_snow', P); } } P.x += P.vx * dt; P.z += P.vz * dt; this.walls.push(P, .34, P.y); this.hitPost(P, .3); for (const c of this.traffic.cars) { if (Math.abs(c.x - P.x) > 9 || Math.abs(c.z - P.z) > 9) continue; const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), dx = P.x - c.x, dz = P.z - c.z; let f = dx * sn + dz * cs, r = dx * cs - dz * sn; const H = c.spec.length / 2 + .28, W = c.r + .28; if (Math.abs(f) < H && Math.abs(r) < W) { const v = Math.hypot(c.vx, c.vz); if (v > 2.5 && !P.hitT) { P.hitT = 1.2; P.hp -= Math.max(0, v - 3) * 3.4; P.hurtT = 1; knock(P, c.vx, c.vz, c); this.jolt(v * .8, -c.vx / v, -c.vz / v); this.sfx('punch', P); return; } if (H - Math.abs(f) < W - Math.abs(r)) f = Math.sign(f) * H; else r = Math.sign(r) * W; P.x = c.x + sn * f + cs * r; P.z = c.z + cs * f - sn * r; } } P.hitT = Math.max(0, (P.hitT || 0) - dt);
    const v = Math.hypot(P.vx, P.vz); P.stepD = (P.stepD || 0) + v * dt; if (P.stepD > (v > 4 ? 1.25 : .72) && P.y <= 0) { P.stepD = 0; const wet = !this.inside && this.surface(P.x, P.z).k === 'water'; this.sfx(this.inside ? 'step_floor' : wet ? 'splash' : SZ.sno.value > .4 ? 'step_snow' : 'step_soft', P); if (wet || v > 4 && !this.inside && SZ.sno.value > .4) this.fx.emit(P.x, .05, P.z, rnd(.6, -.6), .6, rnd(.6, -.6), .22, .5, .3, 0, 2); } const g = this.me.group; g.position.set(P.x, P.y, P.z); g.rotation.set(0, P.yaw, 0); const T = this.talk, st = this.dying ? 'fall' : P.punch > 0 ? 'punch' : P.eat > 0 ? 'eat' : P.y > .02 ? 'jump' : v > 3.4 ? 'run' : v > .25 ? 'walk' : T?.who === 'jigo' ? 'talk' : this.keys.KeyG || this.dance > this.time ? 'garba' : 'idle'; this.anim = st; if (P.eat > 0) P.eat -= dt; if (T?.person) { const t = T.person; P.yaw += angd(P.yaw, Math.atan2(t.x - P.x, t.z - P.z)) * Math.min(1, dt * 6); } this.me.update(dt, { speed: v, state: st, talking: T?.who === 'jigo', prop: P.food, prog: 1 - Math.max(0, P.eat) / (P.eatT || 1) }); }
  // starts eating or drinking something you can see in the hand
  consume(food, secs) { const P = this.player; P.food = food; P.eat = P.eatT = secs || (food === 'bowl' ? 8.4 : food === 'chai' ? 8 : 6.8); const sip = /chai|glass|cup/.test(food); for (let i = 0; i < 3; i++) setTimeout(() => P.eat > 0 && this.sfx(sip ? 'slurp' : 'munch'), 900 + i * (sip ? 3400 : 2300)); }
  // the player on the ground after being hit
  fallen(dt) { const P = this.player, r = P.rag, rag = tumble(P, dt, this.walls, this.surface(P.x, P.z).grip); if (r.thud) { r.thud = 0; this.sfx('step_snow', P); this.jolt(5); } r.lie = Math.min(r.lie, 1.9); if (!rag) { P.vx = P.vz = P.vy = 0; P.y = 0; P.hitT = 1; } const g = this.me.group; g.position.set(P.x, P.y, P.z); g.rotation.set(0, P.yaw, 0); this.anim = 'fall'; this.me.update(dt, { speed: 0, state: rag ? 'tumble' : 'idle', rag }); }
  flying(dt) { const P = this.player, k = this.keys, [x, y] = this.talk ? [0, 0] : this.axes(), l = Math.min(1, Math.hypot(x, y)), sp = (k.ShiftLeft ? 95 : 32) * Math.max(1, this.dial.run * .6), e = 1 - Math.exp(-dt * 5), a = this.cy + Math.atan2(x, y), up = (k.Space ? 1 : 0) - (k.ControlLeft || k.KeyQ ? 1 : 0) - (y > 0 ? Math.sin(this.cp - .16) * l : 0); P.vx += (Math.sin(a) * sp * l - P.vx) * e; P.vz += (Math.cos(a) * sp * l - P.vz) * e; P.vy += (up * sp * .7 - P.vy) * e; P.x = clamp(P.x + P.vx * dt, -6500, 6500); P.z = clamp(P.z + P.vz * dt, -6500, 6500); P.y = clamp(P.y + P.vy * dt, 0, 420); if (l > .05) P.yaw += angd(P.yaw, a) * e; const g = this.me.group; g.position.set(P.x, P.y, P.z); g.rotation.set(Math.min(1.2, Math.hypot(P.vx, P.vz) / 45), P.yaw, 0, 'YXZ'); this.anim = 'jump'; this.me.update(dt, { speed: 0, state: P.y > .05 ? 'jump' : 'idle', talking: false }); }
  driveMe(dt) { const P = this.player, c = P.car, [x, y] = this.talk || this.dying ? [0, 0] : this.axes(dt), hb = !!this.keys.Space, was = c.speed; c.drive(dt, y, x, hb, (this.keys.ShiftLeft ? 1.18 : 1) * this.dial.car * this.tune.boost(c, dt, y)); c.ind = Math.abs(x) > .5 && c.speed > 2 ? (x > 0 ? -1 : 1) : 0; P.x = c.x; P.z = c.z; P.vx = c.vx; P.vz = c.vz; const f = Math.abs(c.speed); if (c.slip > 2.4 && f > 4) { if (this.time > (this.skT || 0)) { this.skT = this.time + .45; this.sfx('skid', c); } } const sf = this.surface(c.x, c.z).k; if (f > 5 && Math.random() < dt * f * (sf === 'snow' ? 5 : c.slip > 2 ? 5 : 1.1 + this.sky.w.cover * 2)) { const b = -c.spec.length / 2 * .8, s = (Math.random() < .5 ? 1 : -1) * c.r * .8; this.fx.emit(c.x + Math.sin(c.yaw) * b + Math.cos(c.yaw) * s, .15, c.z + Math.cos(c.yaw) * b - Math.sin(c.yaw) * s, c.vx * .25 + rnd(1, -1), rnd(1.6, .5), c.vz * .25 + rnd(1, -1), .6, 1, .3, 0, 2); } const B = this.box ||= new Gearbox(c), r = c.rpm = B.update(dt, c.speed, y, c.spec.topSpeed * (c.kit?.top || 1), hb); c.th = B.cut && y > 0 ? .2 : c.speed > .5 ? Math.max(0, y) : Math.abs(y); if (B.shift === 1 && y > .6 && f > 7) this.eng?.crack?.(); this.eng?.set({ rpm0to1: this.eng.D ? r : clamp(.13 + r * .8, 0, 1), throttle: c.th, x: c.x, z: c.z }); if (c.dmg >= 1 && !c.dead) { c.dead = 1; this.hud.say('', { gu: 'ગાડી ઠપ થઈ ગઈ! બીજી શોધ, બકા.', en: 'This one has had it. Find another ride.' }); } if (c.dead) { c.vx *= 1 - dt; c.vz *= 1 - dt; if (Math.random() < dt * 14) this.fx.emit(c.x + Math.sin(c.yaw) * c.spec.length * .35, 1, c.z + Math.cos(c.yaw) * c.spec.length * .35, rnd(.4, -.4), 1.6, rnd(.4, -.4), .7, 1.8, .4); } this.me.update(dt, { speed: f, state: c.spec.twoWheeler || c.id === 'chakdo' ? 'ride' : 'drive', talking: this.talk?.who === 'jigo' }); this.me.group.visible = c.spec.open || this.camMode !== 2; }
  onCrash(v) { if (v > 9) { this.player.hp -= (v - 9) * 2.2; this.player.hurtT = .7; } }
  // ----- camera
  camera(dt) { const P = this.player, C = this.cam, c = P.car || P.ride, T = this.talk; this.headPos.set(P.x, c ? c.spec.driver.y + .75 : P.y + this.me.headY, P.z); let fov = 62;
    if (this.demo) { this.demoA += dt; const s = this.startStall, a = s.yaw + .42 + Math.sin(this.demoA * .07) * .3, R = 7.6; C.position.set(s.x + Math.sin(a) * R, 1.75 + Math.sin(this.demoA * .11) * .25, s.z + Math.cos(a) * R); W3.set(s.x - Math.cos(a) * 2.1, 1.6, s.z + Math.sin(a) * 2.1); C.lookAt(W3); fov = 46; }
    else if (T?.person && !c && Math.hypot(T.person.x - P.x, T.person.z - P.z) < 9) this.talkShot(dt, T);
    else { const h = c ? c.spec.height : 1.55, m = this.camMode || 0; const I = this.inside; let R = I ? (m === 1 ? 3.4 : 2.45) : c ? c.spec.length * (m === 1 ? .95 : .72) + (m === 1 ? 5 : 3.1) + (C.aspect < .8 ? c.spec.length * .45 : 0) : m === 1 ? 5.4 : 3.3, ty = c ? h * .78 + .35 : P.y + 1.52, ox = 0; this.lookT = Math.max(0, (this.lookT || 0) - dt); if (c && !this.lookT) { const v = c.speed, t = v < -2 ? c.yaw + Math.PI : c.yaw; this.cy += angd(this.cy, t) * (1 - Math.exp(-dt * Math.min(5.5, .6 + Math.abs(v) * .42))); this.cp += (.17 - this.cp) * (1 - Math.exp(-dt * 1.4)); }
      if (c && m === 2) { const d = c.spec.driver, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); C.position.set(c.x + d.x * cs + (d.z + .12) * sn, d.y + .74, c.z - d.x * sn + (d.z + .12) * cs); W3.set(C.position.x + Math.sin(this.cy) * 10, C.position.y - (this.cp - .17) * 8 - .5, C.position.z + Math.cos(this.cy) * 10); C.lookAt(W3); fov = 74; } else { const sh = c ? 0 : .38, sx = -Math.cos(this.cy) * sh, sz = Math.sin(this.cy) * sh, fx = P.x + sx, fz = P.z + sz, cp = Math.cos(this.cp), dx = -Math.sin(this.cy), dz = -Math.cos(this.cy); const hit = this.walls.ray(fx, fz, dx, dz, R * cp + .4); const r = Math.min(R, Math.max(.7, (hit - .35) / cp)); this.cr = this.cr === undefined || r < this.cr ? r : this.cr + (r - this.cr) * (1 - Math.exp(-dt * 4)); this.cr = Math.min(this.cr, R); C.position.set(fx + dx * this.cr * cp, Math.min(I ? I.h - .22 : 1e4, Math.max(.3, ty + Math.sin(this.cp) * this.cr)), fz + dz * this.cr * cp); W3.set(fx, ty, fz); C.lookAt(W3); if (c) fov = 58 + Math.min(24, Math.abs(c.speed) * .6); } }
    for (const v of this.hidV || []) v.v.group.visible = true; this.hidV = null; if (c && !T) for (const v of this.traffic.cars) if (v !== c) { const x = C.position.x - v.x, z = C.position.z - v.z; if (Math.abs(x) + Math.abs(z) > 14) continue; const s = Math.sin(v.yaw), k = Math.cos(v.yaw), f = Math.abs(x * s + z * k), l = Math.abs(x * k - z * s); if (f < v.spec.length / 2 + .9 && l < v.spec.width / 2 + .7 && C.position.y < v.spec.height + .8) { v.v.group.visible = false; (this.hidV ||= []).push(v); } }
    if (!T && this.shotC) { for (const c of this.shotC) c.group.visible = true; this.shotC = null; } const S = this.shot; if (S && T !== S.T) { S.out = (S.out ?? .5) - dt; if (S.out <= 0) this.shot = null; else { const k = S.out / .5, e = k * k * (3 - 2 * k); C.position.lerp(S.p, e); C.quaternion.slerp(S.q, e); fov += (S.fov - fov) * e; C.fov = fov; } } else if (S) fov = S.fov;
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.7); const s = this.shake * this.shake, t = this.time * 34, J = this.jd || [0, 0]; C.position.x += (Math.sin(t) * .035 + J[0] * .16) * s; C.position.y += Math.sin(t * 1.31) * .045 * s; C.position.z += (Math.cos(t * .87) * .035 + J[1] * .16) * s; C.rotateZ(Math.sin(t * .7) * .014 * s); } if (Math.abs(C.fov - fov) > .05) { C.fov += (fov - C.fov) * (S ? 1 : 1 - Math.exp(-dt * 3)); C.updateProjectionMatrix(); } }
  jolt(v, nx = 0, nz = 0) { this.shake = Math.max(this.shake || 0, Math.min(.85, v / 17)); this.jd = [nx, nz]; }
  // One steady shot for the whole conversation: beside the player, both faces in frame. It eases in and out, never cuts,
  // picks the open side, and stays clear of walls and passers-by.
  talkShot(dt, T) {
    const P = this.player, C = this.cam, n = T.person, q = n.vendor ? { x: n.vendor.vx, z: n.vendor.vz } : n, ch = n.vendor?.v || n.ch || n.c, hp = P.y + (this.me.headY || 1.6), hn = (ch?.group?.position.y || 0) + (ch?.headY || 1.55); let dx = q.x - P.x, dz = q.z - P.z; const l = Math.hypot(dx, dz) || 1; if (l > .3) { dx /= l; dz /= l; } else { dx = Math.sin(P.yaw); dz = Math.cos(P.yaw); }
    let S = this.shot; if (!S || S.T !== T) { S = this.shot = { T, p: C.position.clone(), q: C.quaternion.clone(), t: 0, k: .5, d: null, fov: C.fov }; const free = sd => { const [ox, oz, R] = this.shotAt(P, dx, dz, l, sd); return Math.min(R, this.walls.ray(P.x, P.z, ox, oz, R + .4)) - (this.traffic.cars.some(c => !this.inside && Math.hypot(c.x - P.x - ox * R, c.z - P.z - oz * R) < c.r + .7) ? 1 : 0); }, a = free(1), b = free(-1); S.sd = a >= b - .15 ? 1 : -1; S.dx = dx; S.dz = dz; }
    S.t += dt; const e = 1 - Math.exp(-dt * 1.6); S.dx += (dx - S.dx) * e; S.dz += (dz - S.dz) * e; const [ox, oz, R] = this.shotAt(P, S.dx, S.dz, l, S.sd), hit = this.walls.ray(P.x, P.z, ox, oz, R + .35), r = Math.max(.75, Math.min(R, hit - .3)), tight = 1 - r / R, top = this.inside ? this.inside.h - .25 : 99; S.k += ((T.who === 'jigo' ? .34 : .66) - S.k) * (1 - Math.exp(-dt * 2.2));
    V.set(P.x + ox * r, Math.min(top, Math.max(hp, hn) * .97 + .06 + tight * .5), P.z + oz * r); W3.set(P.x + (q.x - P.x) * S.k, hp + (hn - hp) * S.k - .1, P.z + (q.z - P.z) * S.k); const m = 1 - Math.exp(-dt * Math.min(9, 3 + S.t * 5)); S.p.lerp(V, m); C.position.copy(S.p); C.lookAt(W3); S.q.slerp(C.quaternion, 1 - Math.exp(-dt * Math.min(12, 4 + S.t * 8))); C.quaternion.copy(S.q); S.fov += (44 - S.fov) * (1 - Math.exp(-dt * 3.5));
    if (!this.inside) for (const L of [this.peds.list, this.stalls.list.find(s => s.d < 9)?.cust || []]) for (const p of L) { const g = p.c?.group || p.group; if (g && p !== n && (g.position.x - S.p.x) ** 2 + (g.position.z - S.p.z) ** 2 < .8) g.visible = false; else if (g && p !== n && l > .6) { const a = g.position.x - P.x, b = g.position.z - P.z, f = a * dx + b * dz; if (f > .35 && f < l + .2 && Math.abs(a * dz - b * dx) < .62) g.visible = false; } }
    if (!this.inside && this.stalls.list) this.shotC = this.stalls.list.find(s => s.d < 9)?.cust;
  }
  // direction and distance of the camera from the player: behind the shoulder and well out to one side
  shotAt(P, dx, dz, l, sd) { const bx = -dx * .95 + -dz * sd * 1.45, bz = -dz * .95 + dx * sd * 1.45, R = Math.hypot(bx, bz); return [bx / R, bz / R, R + Math.min(.7, Math.max(0, l - 1.4) * .35)]; }
  // ----- survival, stalls, lights
  indoors(dt) { const P = this.player, s = this.life.s; P.warm = clamp(P.warm + dt * (this.inside.kind === 'home' && s.cut.gas ? -.25 : 3.2), 0, 100); if (P.hp < 100) P.hp = Math.min(100, P.hp + dt * (s.hunger > 0 ? 1.2 : 0)); P.hurtT = Math.max(0, P.hurtT - dt * 1.4); if (P.hp <= 0) this.whiteout(UI.wasted, UI.hospitalSub, 'chaistall', 40); }
  indoorLight() { const S = this.sky, I = this.inside, n = I.night; S.sun.target.position.set(OX, 0, OZ); S.sun.position.set(OX + 5, 16, OZ + 7); S.sun.color.set(n ? '#ffdcae' : '#fff3e2'); S.sun.intensity = n ? .55 : 1; S.hemi.color.set(n ? '#ffe4c2' : '#fdf6ec'); S.hemi.groundColor.set('#b59a7c'); S.hemi.intensity = n ? .5 : .72; this.scene.fog.density = 0; this.scene.environmentIntensity = n ? .22 : .34; }
  survive(dt) { const P = this.player, me = P.car || P, n = this.stalls.nearest(me.x, me.z), chill = this.sky.windchill > 4 ? -.5 : clamp((-this.sky.windchill - 8) / 45, .1, 1.3); let d = P.car || P.ride ? ((P.car || P.ride).spec.open ? .15 : .9) : -.42 * chill * (this.surface(P.x, P.z).k === 'ice' ? 1.2 : 1); if (Math.hypot(P.vx, P.vz) > 4 && !P.car) d *= .55; if (this.life.s.coat && d < 0) d *= .5; if (n.d < 5) d = 2.6; P.warm = clamp(P.warm + d * dt, 0, 100); if (P.warm <= 0) { P.hp -= dt * 5; } else if (P.warm > 55 && P.hp < 100) P.hp = Math.min(100, P.hp + dt * .7); P.hurtT = Math.max(0, P.hurtT - dt * 1.4); if (P.warm < 24 && (this.coldT = (this.coldT || 0) - dt) < 0) { this.coldT = 16; const l = pick(COLD_LINES); this.bark(null, l, 'jigo'); } if (P.hp <= 0) return this.whiteout(P.warm <= 0 ? UI.frozen : UI.wasted, UI.hospitalSub, 'chaistall', 40);
    if (!P.car && !P.ride && n.d < 3 && !this.act && !this.talk) { this.hud.hint('E', { gu: `${n.s.spec.gu} — ખરીદી`, en: 'Order something' }); this.act = () => this.serve.stall(n.s); }
    if (!this.act && !P.car && !P.ride && !this.lift && !this.talk) { const c = this.nearCar(); if (c) this.hud.hint('F', { gu: `${c.spec.gu}માં બેસો`, en: `Get in: ${c.spec.en}` }); else if (this.parkedCar()) this.hud.hint('F', { gu: 'ગાડીમાં બેસો', en: 'Get in the car' }); else { const p = this.peds.list.find(p => p.dist < 2.1 && p.st === 'walk'); if (p && !p.lead) { this.hud.hint('E', UI.talk); this.act = () => { p.st = 'talk'; p.t = 4.5; this.barkT = 0; this.talks.street(p); }; } } } }
  glow(dt) { const n = this.sky.U.night.value, P = this.player, c = P.car, F = this.focus; if (c && n > .25) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), f = c.spec.length / 2; this.hl.position.set(c.x + s * f, 1, c.z + k * f); this.hl.target.position.set(c.x + s * (f + 16), .1, c.z + k * (f + 16)); this.hl.intensity = 190 * n; } else this.hl.intensity = 0;
    const cp = this.U.carP.value, cc = this.U.carC.value;
    if (n > .04 && !this.inside) {
      const cand = [];
      for (const q of this.traffic.cars) {
        if (q.dist > 95) continue;
        const active = q === c || q.mode !== 'parked' || q.siren;
        if (!active) continue;
        cand.push(q);
      }
      cand.sort((a, b) => (a === c ? -1 : b === c ? 1 : a.dist - b.dist));
      for (let i = 0; i < 8; i++) {
        const q = cand[i];
        if (!q) { cc[i].set(0, 0, 0, 0); continue; }
        cp[i].set(q.x, q.z, Math.sin(q.yaw), Math.cos(q.yaw));
        const hd = n > .2 && q.mode !== 'parked' ? (q === c ? 1.25 : 0.9) : 0;
        const br = q.brake ? 1.35 : (n > .25 && q.mode !== 'parked' ? 0.48 : 0);
        const pol = q.siren ? ((Math.floor(this.time * 8) % 2 === 0) ? 2 : 1) : 0;
        cc[i].set(hd, br, pol, q.spec.length * .5);
      }
    } else for (let i = 0; i < 8; i++) cc[i].set(0, 0, 0, 0);
    this.gT = (this.gT || 0) - dt; if (this.gT <= 0) {
      this.gT = .25;
      const L = [];
      if (n > .02 && !this.inside) {
        for (const [x, z] of this.props.streetLights) {
          const dist = Math.hypot(x - F.x, z - F.z);
          if (dist < 25) L.push([dist, x, 6.23, z, 0xffd29a, 36 * (1 - THREE.MathUtils.smoothstep(dist, 14, 25))]);
        }
        const ad = (o, x, z, yaw) => { const cs = Math.cos(yaw), sn = Math.sin(yaw); for (const l of o.lights || []) { const p = Array.isArray(l.pos) ? l.pos : [l.pos.x, l.pos.y, l.pos.z], X = x + p[0] * cs + p[2] * sn, Z = z - p[0] * sn + p[2] * cs; L.push([Math.hypot(X - F.x, Z - F.z), X, p[1], Z, l.color]); } }; for (const s of this.stalls.list) if (s.o && s.d < 70) ad(s.o, s.x, s.z, s.yaw); for (const p of this.pieces.list) if (p.o && p.d < 90) ad(p.o, p.x, p.z, p.yaw); L.sort((a, b) => a[0] - b[0]);
      }
      this.pl.forEach((l, i) => { const q = L[i]; l.intensity = q ? (q[5] ?? 5.6) * n : 0; if (q) { l.position.set(q[1], q[2], q[3]); l.color.set(q[4] ?? '#ffc069'); } }); }
    if (!this.demo && this.sky.temp < -8 && Math.random() < dt * 3) { if (!c) { const y = P.yaw; this.fx.emit(P.x + Math.sin(y) * .28, this.headPos.y - .08, P.z + Math.cos(y) * .28, Math.sin(y) * .5, .25, Math.cos(y) * .5, .12, 1.3, .3); } } for (const q of this.traffic.cars) if (q.dist < 55 && q.mode !== 'parked' && Math.random() < dt * 5) { const b = -q.spec.length / 2; this.fx.emit(q.x + Math.sin(q.yaw) * b - Math.cos(q.yaw) * q.r * .5, .35, q.z + Math.cos(q.yaw) * b + Math.sin(q.yaw) * q.r * .5, q.vx * .3 + rnd(.3, -.3), .5, q.vz * .3 + rnd(.3, -.3), .35, 1.7, .26); } }
  // ----- rendering
  composer() {
    const q = this.q, r = this.r;
    if (this.comp) {
      for (const pass of this.comp.passes) pass.dispose();
      this.comp.dispose();
      this.comp = this.occ = this.cinematic = this.bloom = this.grade = null;
    }
    r.toneMapping = q.bloom ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = q.bloom ? 1 : .8;
    if (!q.bloom) return;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const c = this.comp = new EffectComposer(r, rt);
    this.occ = new Occlusion(this.scene, this.cam, q.samples, q.samples > 2 ? 14 : 10);
    c.addPass(this.occ);
    const depth = this.occ.capture.depthTexture;
    this.cinematic = new CinematicPass(this.cam, depth, { ssrSteps: q.ssrSteps, raySteps: q.raySteps });
    c.addPass(this.cinematic);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .02, .39, 1.20);
    c.addPass(this.bloom);
    c.addPass(new OutputPass());
    this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tD: { value: depth }, uT: { value: 0 }, uN: { value: 0 }, uDof: { value: 0 }, uFoc: { value: 4 }, uNear: { value: .12 }, uFar: { value: 6000 }, uPx: { value: new THREE.Vector2(1 / 1280, 1 / 720) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform highp sampler2D tDiffuse,tD;uniform float uT,uN,uDof,uFoc,uNear,uFar;uniform vec2 uPx;
    float linZ(vec2 u){float d=texture2D(tD,u).r;return uNear*uFar/(uFar-d*(uFar-uNear));}
    void main(){
      vec2 q=v-.5; float r2=dot(q,q);
      vec2 ca=q*r2*.0032;
      vec3 c=vec3(texture2D(tDiffuse,v+ca).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-ca).b);
      if(uDof>.01){
        float z=linZ(v); float coc=smoothstep(uFoc+1.6,uFoc+16.,z)*uDof;
        if(coc>.01){
          vec2 rad=uPx*coc*3.2;
          vec3 bk=(texture2D(tDiffuse,v+vec2(rad.x,rad.y*.5)).rgb+texture2D(tDiffuse,v+vec2(-rad.x,rad.y*.5)).rgb+texture2D(tDiffuse,v+vec2(rad.x*.5,-rad.y)).rgb+texture2D(tDiffuse,v+vec2(-rad.x*.5,-rad.y)).rgb)*.25;
          c=mix(c,bk,coc*.72);
        }
      }
      float l=dot(c,vec3(.299,.587,.114));
      c.b-=max(0.,c.b-max(c.r,c.g))*.48*(1.-smoothstep(.35,.8,l));
      c=mix(vec3(l),c,mix(1.10,1.03,uN));
      c=mix(c*vec3(.97,1.0,1.04),c*vec3(1.04,1.0,.94),smoothstep(.08,.76,l));
      c=mix(c,c*c*(3.-2.*c),mix(.36,.22,uN));
      c*=1.-r2*.40;
      c+=(fract(sin(dot(v+uT,vec2(12.9898,78.233)))*43758.5453)-.5)*.013;
      gl_FragColor=vec4(c,1.);
    }` }); this.grade.uniforms.tD.value = depth; c.addPass(this.grade); }
  resize() { const w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio || 1, this.q.px) * (this.scale || 1); this.r.setPixelRatio(p); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.comp) { this.comp.setPixelRatio(p); this.comp.setSize(w, h); } }
  // the season follows the calendar unless the player (or the friend hosting the city) picked one
  seasons(snap) {
    const id = this.multi?.season || (SEASONS[this.set.season] ? this.set.season : seasonOf(this.life.s.d)), was = this.sky.season;
    if (!this.sky.setSeason(id, snap) || this.demo) return; const s = SEASONS[id];
    if (was !== id) this.hud.note({ gu: `ઋતુ બદલાઈ: ${s.gu}`, en: `The season is changing: ${s.en}` }, 'ok');
  }
  setTime(hour) {
    // Moving the clock in Settings is a lighting preview, not time spent playing.
    this.sky.time = hour;
    this.life.last = hour;
    this.sky.envT = 0;
    this.gT = 0;
    if (this.paused && !this.demo && !this.inside) {
      this.sky.apply(0, this.focus);
      this.props.update(this.focus.x, this.focus.z, 0);
      this.city.night(this.U.night.value);
      this.nv = this.U.night.value;
      this.glow(0);
      this.idleF = 0;
    }
  }
  setQuality(k) {
    loadScans(k).catch(e => console.warn('Texture quality change failed', e));
    this.q = Object.assign(this.q, QUAL[k]); this.q.shadow = Math.min(this.q.shadow, this.r.capabilities.maxTextureSize || 4096); this.city.view = this.q.view; this.city.lx = null;
    this.city.update(this.focus.x, this.focus.z); this.sky.setShadowSize(this.q.range); const s = this.sky.sun.shadow; s.mapSize.set(this.q.shadow, this.q.shadow); s.map?.dispose(); s.map = null; this.scale = 1; this.composer(); this.resize(); }
  // Keeps the frame rate up by lowering resolution, but never far enough to look blurry. Phones in low-power mode are
  // locked to 30 fps by the system; dropping resolution cannot help there, so it is put straight back.
  perf(ms) {
    if (ms > 250 || document.hidden) return; this.ft = (this.ft || 16) * .97 + ms * .03; if (this.paused && !this.demo) return; this.pfT = (this.pfT || 0) + ms; if (this.pfT < 2600) return; this.pfT = 0;
    const lo = Math.max(.72, Math.min(1, 1.15 / Math.min(devicePixelRatio || 1, this.q.px))); let s = this.scale || 1; const D = this.drop;
    if (D && s < 1 && this.ft > D.ft * .93 && ++D.n > 1) { this.drop = null; this.held = this.ft * 1.3; s = 1; }
    else if (this.ft > (this.held || 21) && s > lo) { this.held = 0; this.drop ||= { ft: this.ft, n: 0 }; s = Math.max(lo, s - .1); }
    else if (this.ft < 17.4 && s < 1 && this.time > (this.upT || 0)) { s = Math.min(1, s + .05); this.upT = this.time + 8; this.drop = null; }
    else if (this.ft > 27 && s <= lo && this.set.auto && !this.held) { if (this.set.q !== 'low') { this.set.q = this.set.q === 'high' ? 'med' : 'low'; this.drop = null; this.setQuality(this.set.q); return; } if (!this.lite) { this.lite = 1; this.drop = null; Object.assign(this.q, { view: 340, traffic: 9, peds: 6, parked: 3, range: 34, flakes: 900 }); this.city.view = 340; this.city.lx = null; this.sky.setShadowSize(34); } }
    if (s !== (this.scale || 1)) { this.scale = s; this.resize(); }
  }
  cheats() { const A = this.dial, P = this.player, s = this.life.s; if (A.god) P.hp = 100; if (A.fed) { P.warm = s.hunger = s.energy = 100; } }
  social(dt) { if (this.demo) return; this.nudgeT = (this.nudgeT ?? 40) - dt; if (this.nudgeT < 0) { this.nudgeT = rnd(130, 70); if (!this.talk && !this.police.stars) Math.random() < .35 ? this.friends.ring() : this.friends.nudge(); } }
  pin() { const w = this.waypoint, k = this.missions.marks[7], P = this.player; if (!w || Math.hypot(w.x - P.x, w.z - P.z) > 160) return; k.visible = true; k.position.set(w.x, 0, w.z); k.scale.set(1, 2.6, 1); }
  hinting(fn) { const h = this.hud.hint.bind(this.hud); let n = 0; this.hud.hint = (...a) => { if (a.length) n = 1; h(...a); }; fn(); this.hud.hint = h; if (!n) h(); }
  indoorFrame(dt) { const I = this.inside; this.time += dt; this.sky.update(dt, this.player, this.cam, this.dial.stop); this.cheats(); this.act = null; this.walk(dt); this.hinting(() => I.update(dt)); this.crimes.tick(); this.multi.update(dt); if (this.talk) this.missions.talking(dt); if (this.inside) { this.indoorLight(); this.indoors(dt); if (this.life.s.jail) this.lifeui.jailHud(); } this.hud.tick(dt); this.sound(dt); if (!this.dying) this.life.tick(dt); this.fx.update(dt); this.camera(dt); }
  frame(dt) {
    this.serve.update(dt);
    const run = !this.paused || this.demo; if (run && this.inside) this.indoorFrame(dt); else if (run) { this.time += dt; const P = this.player; this.sky.update(this.demo ? dt * .25 : dt, this.focus, this.cam, this.dial.stop); this.cheats(); this.city.melt(); if ((this.seaT = (this.seaT || 0) - dt) < 0) { this.seaT = 1; this.seasons(); } this.act = null; if (!this.demo) { P.car ? this.driveMe(dt) : P.ride ? this.multi.riding(dt) : this.walk(dt); } else { this.me.group.position.set(P.x, 0, P.z); this.me.group.rotation.y = P.yaw; this.me.update(dt, { speed: 0, state: 'drinkchai' }); } this.traffic.update(dt); if (!this.demo) this.edge.update(dt); if (P.car) { P.x = P.car.x; P.z = P.car.z; } this.peds.update(dt); if (!this.demo) { this.police.update(dt); this.hinting(() => { this.missions.update(dt); this.shops.update(); this.multi.hints(); this.uber.update(dt); this.tune.update(dt); this.friends.update(dt); if (!this.race.on) { this.scenes.update(dt); this.social(dt); } this.survive(dt); this.pin(); this.navigate(dt); this.race.update(dt); }); this.hud.tick(dt); this.street(dt); this.sound(dt); if (!this.dying) this.life.tick(dt); } this.stalls.update(dt, this.time); this.pieces.update(dt, this.time, this.U.night.value); this.props.update(this.focus.x, this.focus.z, dt); this.glow(dt); this.fx.update(dt); this.wreck.update(dt); this.multi.update(dt); this.city.update(this.focus.x, this.focus.z, 1, this.player.vx, this.player.vz); const nv = this.U.night.value; if (Math.abs(nv - (this.nv ?? -1)) > .02) { this.nv = nv; this.city.night(nv); } this.camera(dt); this.lods(); if (!this.demo) { const m = P.car || P; this.hud.mc && this.map.drawMini(this.hud.mc, { x: m.x, z: m.z, yaw: this.cy, zoom: P.car ? 150 + Math.abs(P.car.speed) * 6 : 105, route: this.route?.pts, blips: this.blips(), wanted: this.police.stars, t: this.time }); } }
    this.U.time.value = this.time; this.U.sunDir.value.copy(this.sky.sunDir);
    this.r.info.reset(); if (this.paused && !this.demo && this.idleF++ % 6) return; if (this.comp) { const nb = this.inside ? 0 : this.U.night.value, sunVis = this.inside ? 0 : this.sky.sunVisibility; this.cam.updateMatrixWorld(); this.occ.setSun(this.sky.sunDir, sunVis); this.cinematic.setState({ sunWorldDir: this.sky.sunDir, sunCol: this.sky.sun.color, sunVis, wet: this.U.wet.value, night: nb, inside: !!this.inside, ssrStrength: this.q.ssr ?? .8, rayStrength: this.q.rays ?? .8 }); const dofT = (!this.inside && this.talk && !this.player.car) ? 1 : 0; this.dof = (this.dof || 0) + (dofT - (this.dof || 0)) * Math.min(1, dt * 5); this.grade.uniforms.uT.value = this.time % 7; this.grade.uniforms.uN.value = nb; this.grade.uniforms.uDof.value = this.dof; if (dofT) { const w = this.talk.person || this.player, c = this.cam.position; this.grade.uniforms.uFoc.value = Math.max(Math.hypot((w.x ?? this.player.x) - c.x, (w.z ?? this.player.z) - c.z), Math.hypot(this.player.x - c.x, this.player.z - c.z)); } this.grade.uniforms.uNear.value = this.cam.near; this.grade.uniforms.uFar.value = this.cam.far; this.grade.uniforms.uPx.value.set(1 / Math.max(1, this.r.domElement.width), 1 / Math.max(1, this.r.domElement.height)); this.bloom.strength = .012 + nb * .056; this.bloom.threshold = 1.65 - nb * .54; this.r.toneMappingExposure = this.inside ? .86 : this.sky.exposure; this.comp.render(dt); } else {
      this.r.toneMappingExposure = this.inside ? .8 : this.sky.exposure * .80;
      this.r.render(this.scene, this.cam);
    } }
  idleF = 0;
  lods() { const C = this.cam.position, hi = this.set.q === 'high' ? 1.25 : this.set.q === 'med' ? 1 : .62; for (const c of this.traffic.cars) { const d = Math.hypot(c.x - C.x, c.z - C.z) / hi; if (c.dmg > .02) { setLod(c.v.group, -1); c.v.group.userData.lod = -1; } else setLod(c.v.group, c === this.player.car || d < 20 ? 0 : d < 48 ? 1 : d < 105 ? 2 : 3, [.05, .11, .24]); } for (const p of this.peds.list) setLod(p.c.group, p.dist / hi < 13 ? 0 : p.dist / hi < 34 ? 1 : 2, [.028, .06]); }
  street(dt) { this.sT = (this.sT || 0) - dt; if (this.sT > 0) return; this.sT = .6; const m = this.player.car || this.player, q = this.roads.near(m.x, m.z, e => e.n >= 0); this.hud.put('street', q && q.d < 30 && !this.talk ? this.M.names[q.e.n] : ''); }
  sound(dt) { const sp = this.audio.speaking, tk = sp || this.talk || this.talks.o || this.phone.call; this.audio.bed(sp ? .1 : tk ? .22 : this.hud.subT > 0 ? .5 : 1); this.tube.hold(!!tk); const C = this.cam.position; this.audio.setListener(this.focus.x, this.focus.z, this.cy + Math.PI); this.auT = (this.auT || 0) - dt; if (this.auT < 0) { this.auT = .5; this.audio.ambience({ wind: .15 + this.sky.w.wind * .75, traffic: clamp(this.traffic.cars.length / 26, .1, .8), snow: this.sky.w.fall, rain: this.sky.w.rain, indoor: this.inside ? 1 : this.player.car && !this.player.car.spec.open ? .65 : 0 }); if (!this.talk && this.mood !== 'win') this.audioMood(this.police.stars ? 'chase' : 'calm'); } }
}
const FLOORING = { grip: 1, speed: 1, drag: 0, k: 'floor' }, PNX = { gu: 'રેજાઈનાની કોટડી', en: 'Regina holding cells' };
const V = new THREE.Vector3(), W3 = new THREE.Vector3(); $('c').addEventListener('webglcontextlost', () => location.reload()); const G = new Game(); if (/^(localhost|127\.)/.test(location.hostname)) window.G = G; Dials.mine().then(v => { G.own = v; G.phone?.refresh(); }); G.init().catch(e => { console.error(e); $('lt') && ($('lt').textContent = 'અરે! કંઈક ખોટું થયું · Something went wrong: ' + e.message); });
