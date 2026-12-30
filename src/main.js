import { inZone } from './streetgrid.js';
import { carReflections, warmStreet } from './carreflection.js';
import { warmCars, cargo } from './carmodels.js';
// ગરમ ચા, ઠંડું રેજાઈના — an original open-world comedy on the real streets of Regina.
import { gate } from './gate.js';
import { Invites } from './invites.js';
import { applyKeys, lookMul } from './keys.js';
import { SZ, SEASONS, seasonOf } from './season.js';
import { KINDS as PARKED } from './parked.js';
import { glass } from './carmodels.js';
import './game.css';
import './ios.css';
import './mobile.css';
import './ui.css';
import './phone.css';
import { portrait } from './menu.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js'; import { Crisp, CRISP, outRatio } from './crisp.js'; import { Gather, SHARE } from './gather.js';
import { Finish, setEye } from './finish.js';
import { LEAN } from './lean.js';
import { QUAL, weak, noChip, died, mark, gaveUp, LITE, SPARE, opening, sharp, spent } from './power.js';
import { parseMap, City, Walls, RoadGrid, pip, boxOf, hash, TILE } from './world.js';
import { CityView } from './cityview.js';
import { Sky, WEATHER } from './sky.js';
import { SkyLife } from './skylife.js';
import { TIMES } from './daylight.js';
import { Router, MapView } from './minimap.js';
import { nearbyShopBlips } from './bigmap.js';
import { createCharacter, randomPedLook, CAST } from './characters.js';
import { warmPeople, peopleAhead } from './avatars.js';
import { steer, steerEyes, hop, motion, jump, RUN, RUN_IN } from './moves.js';
import { setKerb } from './feet.js';
import { CarEntry } from './carentry.js';
import { clothes } from './winter.js';
import { facadePics } from './facadeload.js';
import { VEHICLES, createVehicle } from './vehicles.js';
import { STALLS, createStall } from './stalls.js';
import { createSetpiece } from './setpieces.js';
import { Car, COLORS, Traffic, Peds, Police, RoadPath, angd, clamp, pick, rnd, kerbDist } from './actors.js';
import { ChaseSpring } from './chasecam.js';
import { Tyres } from './tyres.js';
import { SnowTracks } from './snowtracks.js';
import { Nights } from './nights.js';
import { Street } from './street.js';
import { Track, onTrack, offLine } from './track.js';
import { Neon } from './neon.js'; import { Kit } from './kit.js';
import { Glow } from './glow.js';
import { Mist } from './mist.js';
import { Bounce } from './bounce.js';
import { matrices } from './fast.js';
import { installBlockClusters } from './blocklod.js';
import { Feed } from './feed.js';
import { Props, Stalls, Pieces, Fx } from './streets.js';
import { loadScans } from './scans.js';
import { loadNature } from './nature.js';
import { Occlusion } from './occlusion.js';
import { NightLights, lampUniforms, GLASS } from './lights.js';
import { CinematicPass, MotionBlurPass } from './postfx.js';
import { setLod } from './lod.js';
import { Storefronts } from './storefront.js';
import { DriveThru } from './drivethru.js';
import { Rail } from './rail.js';
import { Downtown } from './cornwall.js';
import { Cockpit } from './cockpit.js';
import { Hud } from './hud.js';
import { Director } from './cinema.js';
import { Soundtrack } from './soundtrack.js';
import { Missions, PN } from './missions.js';
import { GameAudio, RADIO_STATIONS } from './audio.js';
import { Life } from './life.js';
import { LifeUI } from './lifeui.js';
import { Crimes } from './crimes.js';
import { Phone } from './phone.js';
import { Tube } from './radio.js';
import { Shops, FAKE, plantSigns } from './shops.js';
import { keepClear, startAt } from './roomair.js';
import { Inside, inStages, OX, OZ } from './inside.js';
import { Talk, X } from './talk.js';
import { Friends } from './friends.js';
import { Scenes } from './scenes.js';
import { Multi } from './multi.js';
import { Pulse } from './pulse.js';
import { Dials } from './dials.js';
import { Tune } from './tune.js';
import { Race } from './race.js';
import { Lobby, who } from './lobby.js';
import { Nav } from './nav.js';
import { Uber } from './uber.js';
import { Airport } from './airport.js';
import { Plane } from './plane.js';
import { Showroom } from './showroom.js';
import { Hospitals, hospitals } from './hospital.js';
import { Edge } from './edge.js';
import { Chat } from './chat.js';
import { Gearbox } from './exhaust.js';
import { Hacks } from './hacks.js';
import { Serve } from './serve.js';
import { Touch } from './touch.js';
import { Fights } from './fight.js';
import { Footsteps } from './footsteps.js';
import { Ahead } from './ahead.js';
import { YUM } from './orders.js';
import { Wreck } from './wreck.js';
import { crashed, struck, dazed, climbOut, pace } from './daze.js';
import { limpOf } from './limp.js';
import { knock, tumble } from './ragdoll.js';
import { UI, COLD_LINES, RADIO_DJ, SIGNS } from './story.js';
import { Lines, fitGu } from './lines.js';
import { sliders } from './sliders.js';
import { Brain } from './ai.js';
import { voiceOf } from './voices.js';
import { Meadow } from './meadow.js';
import { Water } from './water.js';
import { Cloud } from './cloud.js';
import { Calls } from './calls.js';

const $ = id => document.getElementById(id), touch = matchMedia('(pointer:coarse)').matches, tick = () => new Promise(r => setTimeout(r, LITE ? 90 : 0));
const load = async (p, gu, en) => { $('lb').style.width = p + '%'; $('lt').textContent = gu + ' · ' + en; await tick(); };
const GU = { 'Tim Hortons': 'ટિમ હોર્ટન્સ', 'Subway': 'સબવે', 'Dollarama': 'ડોલરામા', 'Safeway': 'સેફવે', 'Shoppers Drug Mart': 'શોપર્સ ડ્રગ માર્ટ', '7-Eleven': 'સેવન ઇલેવન', 'Starbucks': 'સ્ટારબક્સ', 'Cornwall Centre': 'કોર્નવોલ સેન્ટર', 'Brandt Centre': 'બ્રાન્ડ્ટ સેન્ટર', 'Regina City Hall': 'રેજાઈના સિટી હોલ', 'Casino Regina': 'કસિનો રેજાઈના', 'Regina Public Library Central Branch': 'રેજાઈના પબ્લિક લાઇબ્રેરી', 'Globe Theatre': 'ગ્લોબ થિયેટર', 'Royal Saskatchewan Museum': 'રોયલ સસ્કેચવન મ્યુઝિયમ', 'Conexus Arts Centre': 'કોનેક્સસ આર્ટ્સ સેન્ટર', 'Saskatchewan Science Centre': 'સાયન્સ સેન્ટર', 'Value Village': 'વેલ્યુ વિલેજ', 'Rasoi Indian Restaurant': 'રસોઈ', 'Caraway Grill': 'કેરાવે ગ્રિલ', 'Dawat India': 'દાવત ઇન્ડિયા', 'Royal Paan': 'રોયલ પાન', 'Spice Bazaar': 'સ્પાઇસ બજાર', 'Tandoori Kebab': 'તંદૂરી કબાબ', 'Canada Post': 'કેનેડા પોસ્ટ', 'Hotel Saskatchewan Radisson Plaza': 'હોટેલ સસ્કેચવન', 'Holy Rosary Cathedral': 'હોલી રોઝરી કેથેડ્રલ', 'Western Pizza': 'વેસ્ટર્ન પિઝા', 'Houston Pizza': 'હ્યુસ્ટન પિઝા', 'Italian Star Deli': 'ઇટાલિયન સ્ટાર ડેલી', 'A&W': 'એ એન્ડ ડબલ્યુ', "McDonald's": 'મેકડોનાલ્ડ્સ', 'Bushwakker Brewing': 'બુશવેકર', 'Esso': 'એસો', 'Petro-Canada': 'પેટ્રો કેનેડા', "Domino's": 'ડોમિનોઝ', 'Burger King': 'બર્ગર કિંગ', 'Smitty\'s': 'સ્મિટીઝ', '13th Ave Coffee House': '૧૩મી એવન્યુ કોફી હાઉસ', 'Saskatchewan Legislative Building': 'સસ્કેચવન લેજિસ્લેચર', 'Regina Police Service HQ': 'રેજાઈના પોલીસ', 'Regina Halal Market': 'રેજાઈના હલાલ માર્કેટ', 'Regina General Hospital': 'રેજાઈના જનરલ હોસ્પિટલ', 'Pasqua Hospital': 'પાસક્વા હોસ્પિટલ' };
const store = { get(k, d) { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return { ...d }; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const START = { cash: 60, done: [] };
const quiet = o => new Proxy(o, { get(t, k) { const v = t[k]; if (typeof v !== 'function') return v; return (...a) => { try { return v.apply(t, a); } catch (e) { if (!t['_w' + k]) { t['_w' + k] = 1; console.warn('audio', k, e.message); } } }; } });

const DOOR = id => /truck|plow|tempo/.test(id) ? 'door_truck' : /bus/.test(id) ? 'door_bus' : /rickshaw|chakdo/.test(id) ? 'door_rick' : /suv|g63|police|pickup/.test(id) ? 'door_heavy' : 'door';
class Game {
  async init() {
    opening(1); this.demo = true; this.time = 0; this.pool = {}; this.zones = []; this.shake = 0; this.save = store.get('gctr-save', START); this.set = store.get('gctr-set', { q: weak ? 'low' : 'med', auto: true, lang: 'both', vol: .75 }); applyKeys(this); if (weak && this.set.auto || died && (LEAN || spent)) this.set.q = 'low'; else if (this.set.auto) this.set.q = 'med'; /* the automatic setting starts afresh on every visit: one slow evening, or a page that froze, must not leave a good computer on Low for ever */ if (died && (LEAN || spent)) this.set.auto = true; const params = new URLSearchParams(location.search);
    this.startHour = TIMES[params.get('time')]?.hour ?? 10.2;
    const dq = params.get('q'); if (Object.hasOwn(QUAL, dq)) { this.set.q = dq; this.set.auto = false; } this.q = { ...QUAL[this.set.q] }; this.thin = LEAN || this.set.q === 'low';
    const pics = this.thin || LITE ? null : facadePics(); // unpacked in the background while the map loads
    await load(8, 'ચા ઉકળે છે...', 'Boiling the chai'); const fonts = Promise.all([['600', 'Baloo Bhai 2'], ['800', 'Baloo Bhai 2'], ['400', 'Hind Vadodara'], ['600', 'Hind Vadodara'], ['700', 'Hind Vadodara']].flatMap(([w, f]) => [document.fonts.load(`${w} 30px "${f}"`, 'ગુજરાતી'), document.fonts.load(`${w} 30px "${f}"`, 'Regina')])).catch(() => {});
    await load(18, 'રેજાઈનાનો નકશો ખોલીએ છીએ', 'Unfolding the Regina map');
    // These downloads are independent. Keep fonts ready before painting signs.
    const maps = Promise.all(['map.json', 'map-outer.json'].map(f => fetch(import.meta.env.BASE_URL + f + '?v=2').then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return r.json(); }))).catch(cause => { throw new Error('map-load', { cause }); });
    const [[raw, outer]] = await Promise.all([maps, fonts, loadScans(LEAN ? 'low' : this.set.q), loadNature()]);
    if (!LITE && !LEAN) peopleAhead();
    this.M = parseMap(raw, outer); plantSigns(this.M); for (const f of Object.values(FAKE)) GU[f.en] = f.gu; this.walls = new Walls(this.M); this.roads = new RoadGrid(this.M);
    const r = this.r = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !this.q.bloom && !LITE, powerPreference: 'high-performance', stencil: false }); r.debug.checkShaderErrors = /shaders/.test(location.search); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false; if (SPARE.tex) r.capabilities.maxTextureSize = SPARE.tex; // larger pictures are shrunk as they are handed over
    if (!LEAN && !LITE && this.set.q === 'high') this.bounce = new Bounce();
    this.q.shadow = Math.min(this.q.shadow, 4096);
    this.scene = new THREE.Scene(); this.bounce?.watch(this.scene); this.cam = new THREE.PerspectiveCamera(62, 1, .12, 6000); this.U = { night: { value: 0 }, snow: { value: 0 }, wet: { value: .5 }, pool: { value: 0 }, rooms: this.q.view > 600, time: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, wake: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, carP: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, carC: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, ...lampUniforms() }; sliders(); try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older phones */ } this.audio = quiet(new GameAudio()); // ambient: your own music app keeps playing
    if (!LEAN && !LITE) this.audio.early();
    this.audio.loadVoices(); document.addEventListener('visibilitychange', () => this.audio.rest('hidden', document.hidden));
    try { const one = this.tabs = new BroadcastChannel('gctr-sound'); one.onmessage = () => { this.audio.rest('tab', true); this.tube?.stop(); }; } catch { /* old browser */ } // two tabs open: only the one being played is heard
    this.loud = () => { this.audio.rest('tab', false); this.tabs?.postMessage(1); }; addEventListener('focus', () => { if (this.playing) this.loud(); }); this.levels();
    await load(32, 'મકાનો પર બરફ પાથરીએ છીએ', 'Snowing on the rooftops'); this.city = new City(this.M, this.U, { clusters: installBlockClusters(this), pics: await pics, aniso: Math.min(this.thin ? 2 : 8, r.capabilities.getMaxAnisotropy()), view: this.q.view, gu: GU, zones: this.zones, walls: this.walls }); this.city.ground.share(r); if (!LITE && !LEAN) this.city.crew(Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2))); this.scene.add(this.city.group, Feed.mesh); this.sky = new Sky(this.scene, r, this.U, this.q, this.startHour); Object.defineProperty(this.sky, 'info', { get() { return WEATHER[this.kind]; } });
    this.ices = this.M.areas.filter(a => a.k === 'w' && a.p.length > 20); this.resolvePlaces(); this.skylife = new SkyLife(this); await load(48, 'લારીઓ ગોઠવીએ છીએ', 'Rolling out the food carts');
    this.player = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, yaw: 0, hp: 100, warm: 85, hurtT: 0, car: null, st: 'idle', punch: 0 }; this.focus = this.player; this.headPos = new THREE.Vector3(); this.traffic = new Traffic(this); this.fx = new Fx(this); this.water = new Water(this); this.tyres = new Tyres(this); this.snowTracks = new SnowTracks(this); this.nights = new Nights(this); this.hustle = new Street(this); this.gp = new Track(this); this.stalls = new Stalls(this); this.pieces = new Pieces(this); this.props = new Props(this); this.neon = new Neon(this); this.kit = new Kit(this);  this.glowf = new Glow(this); this.mist = new Mist(this); this.glowf.kit = this.kit; this.meadow?.drop(); this.meadow = new Meadow(this); this.lights = new NightLights(this); this.entry = new CarEntry(this); this.peds = new Peds(this); this.fight = new Fights(this); this.steps = new Footsteps(this); this.ahead = new Ahead(this); this.police = new Police(this); this.router = new Router(this.M, this.roads); this.map = new MapView(this.M);
    await load(52, 'જીગો જેકેટ પહેરે છે', 'Jigo is finding his jacket'); if (!LITE && !LEAN) clothes.ahead = true; /* outfits are cut in the background from the start */ this.me = createCharacter(who(this.set.char)[0], 1); this.scene.add(this.me.group); this.hud = new Hud(this); this.director = new Director(this); this.lines = new Lines(this); this.brain = new Brain(this); this.missions = new Missions(this); this.shops = new Shops(this); this.fronts = new Storefronts(this); this.thru = new DriveThru(this); this.cockpit = new Cockpit(this); this.life = new Life(this); this.tune = new Tune(this); this.race = new Race(this); this.lifeui = new LifeUI(this); this.crimes = new Crimes(this); this.hacks = new Hacks(this); this.serve = new Serve(this); this.wreck = new Wreck(this); this.tube = new Tube(this); this.phone = new Phone(this); this.calls = new Calls(this); this.dial = { run: 1, car: 1, jump: 1 }; this.talks = new Talk(this); this.friends = new Friends(this); this.scenes = new Scenes(this); this.nav = new Nav(this); this.uber = new Uber(this); this.edge = new Edge(this); this.airport = new Airport(this); this.rail = new Rail(this); this.downtown = new Downtown(this); this.showroom = new Showroom(this); this.hosp = new Hospitals(this); this.hospitals = () => hospitals(this); this.plane = new Plane(this); this.chat = new Chat(this); $('trip').onclick = () => this.phone.open('ride'); this.inv = new Invites(this); this.multi = new Multi(this); this.lobby = new Lobby(this); this.dials = new Dials(this); this.cloud = new Cloud(this); this.composer(); this.input(); addEventListener('resize', () => this.resize()); try { const [q, a, v] = JSON.parse(localStorage.gctrScale || '[]'); if (this.set.auto && q === this.set.q && a === Math.round(innerWidth * innerHeight / 1e5) && v > .4) this.scale = Math.min(1, this.gather ? Math.max(.8, v) : v); /* a low value kept from before the gathered picture would be cut twice */ } catch { /* first visit */ } this.resize(); this.pickStart(); this.respawn('start', true); { const q = new URLSearchParams(location.search).get('season'); if (SEASONS[q]) this.set.season = q; this.seasons(true); this.sky.thunder = k => setTimeout(() => this.sfx('thunder'), 300 + k * 2200); } this.cloud.begin(); this.hud.money(); { const c = new URLSearchParams(location.search).get('room'); if (c) this.roomLink = c; this.heistLink = /^(quiet|loud)$/.exec(new URLSearchParams(location.search).get('heist') || '')?.[0]; const v = new URLSearchParams(location.search).get('server'); if (v) this.serverLink = v.slice(0, 24); }
    this.hl = new THREE.SpotLight('#ffe2b0', 0, 75, .5, .55, 1.3); this.hl.position.set(0, 1.1, 0); this.scene.add(this.hl, this.hl.target); this.pl = Array.from({ length: this.thin ? 2 : 5 }, () => { const l = new THREE.PointLight('#ffc069', 0, 17, 1.6); this.scene.add(l); return l; });
    await load(58, 'રિક્ષાનું એન્જિન ગરમ કરીએ છીએ', 'Plugging in the rickshaw'); this.rehearse(); const crew = !!this.city.hands?.length; this.raised = this.city.raise(this.player.x, this.player.z, 26); if (!crew) await this.streets(); for (let i = 0; i < (LITE ? 4 : 16); i++) { this.traffic.spawnAI(20, 150, null, true); this.peds.spawn(12, 70); if (LITE) await tick(); } this.props.update(this.player.x, this.player.z, 0);
    // The menu comes first. What only driving and walking need is built behind it, in small steps, and Play waits for the rest (see play).
    await load(65, 'ગાડીઓ તૈયાર કરીએ છીએ', 'Preparing vehicles'); this.demo = true; this.paused = true; this.demoA = 0;
    if (LITE) { this.frame(1 / 60); await load(97, 'ચા તૈયાર છે!', 'Chai is ready'); this.r.compile(this.scene, this.cam); this.menu(); this.r.husks = true; } else { this.menu(); await tick(); await this.prewarm(); await load(97, 'ચા તૈયાર છે!', 'Chai is ready'); this.frame(1 / 60); await this.shaders(); }
    if (new URLSearchParams(location.search).get('cull') !== 'off') this.cam.cityView = new CityView(this.city.group);
    { const w = $('load'); if (this.demo && !LITE) { w.classList.add('off'); setTimeout(() => w.remove(), 600); } else w.remove(); } this.pulse = new Pulse(this); setTimeout(() => opening(0), 25000); gate(this); let last = performance.now(); const loop = t => { requestAnimationFrame(loop); if (t - last < (this.cap60 || this.set.hz === '60' ? 10.6 : 6.2)) return; // up to 120 a second on a fast screen, phones too (144 Hz draws 144, 240 Hz every second one)
      const dt = Math.min(.05, (t - last) / 1000); this.now = t; this.perf(t - last); this.pulse.frame(t - last); last = t; if (dt > 0 && !document.hidden) { const c = performance.now(); this.frame(dt); this.cpu = (this.cpu || 5) * .95 + (performance.now() - c) * .05; } }; requestAnimationFrame(loop); this.live = cargo.live = 1; this.r.patient = true; clothes.ahead = true; warmPeople(this.r).catch(() => {}); this.peds.walkers.load(this);
  }
  // the squares near by stand: from the builders' hands, or built here one by one where there are none
  async streets() { const x = this.player.x, z = this.player.z, C = this.city; await Promise.race([this.raised, new Promise(ok => setTimeout(ok, 10000))]); if (C.raise_) C.strike('no answer'); let n = 0; while (C.queue.length > 26 && C.update(x, z, 2) > 26 && n++ < 60) if (n % 6 === 0) await load(58 + n / 10, 'રસ્તા તૈયાર કરીએ છીએ', 'Getting the streets ready'); C.beyond.n = 0; C.around(x, z, true); }
  menu() { $('load').className = 'under'; $('ui').hidden = false; $('ui').style.visibility = 'hidden'; !this.roomLink && this.lastRoom(); this.roomLink || this.serverLink ? this.lobby.open() : this.hud.title(true); this.fresh(); this.cloud.boot().then(() => { this.cloud.checked = true; this.hud.connection(); }); this.back_(); }
  // Builds the shaders of all that is in the scene without stopping the page. They must be built for the picture the game really draws
  // into: built for the canvas they are different shaders, and 137 of 324 were never used.
  aimed(fn) { const r = this.r, was = r.getRenderTarget(); if (this.comp) r.setRenderTarget(this.speck ||= new THREE.WebGLRenderTarget(1, 1)); try { return fn(); } finally { r.setRenderTarget(was); } }
  // A rehearsal: the picture is drawn once with every shader that is not there yet left out, but ordered. The browser builds them
  // side by side while the page makes the next cars; one at a time they stop it for 10 s when they are new to a computer (a first
  // visit, or the first one after an update). `built` waits for them. False where the browser cannot build on the side.
  rehearse() {
    const r = this.r; if (LITE || LEAN || !this.comp || !r.extensions.has('KHR_parallel_shader_compile')) return false;
    r.patient = 2; r.shadowMap.needsUpdate = true; try { this.unhidden(() => this.comp.render(.016)); } finally { r.patient = false; r.shadowMap.needsUpdate = true; if (this.gather) this.gather.warm = 0; } return true;
  }
  async built() { const end = performance.now() + 20000; while (performance.now() < end && !this.r.info.programs.every(p => p.isReady())) await new Promise(ok => setTimeout(ok, 10)); }
  async shaders() { await Promise.race([this.aimed(() => this.r.compileAsync(this.scene, this.cam)), new Promise(ok => setTimeout(ok, 4000))]); }
  async prewarm() { // build every model, LOD level, texture and shader once so nothing hitches while playing
    // the player and the people on the street, not the spare ones: a spare one's file may stand behind all the cars
    const people = () => Promise.race([Promise.all([this.me, ...this.peds.list.map(p => p.c)].map(c => c._avatarReady)), new Promise(r => setTimeout(r, 6000))]);
    if (!LITE && !LEAN) { const h = cargo.hold = Promise.race([Promise.allSettled([this.me, ...this.peds.list.map(p => p.c)].map(c => c._avatarFile)), new Promise(r => setTimeout(r, 6000))]).finally(() => { if (cargo.hold === h) cargo.hold = null; }); } // the cars on the street are already on their way, the spare ones come after the people's files
    // Start rail downloads while building the road vehicles. The hidden pass still waits for them.
    if (this.rail?.main) { this.rail.make('freight', 1); this.rail.make('pass', 1); }
    const ids = Object.keys(VEHICLES), bar = $('lb');
    const g = new THREE.Group(), cells = [.05, .11, .24], made = [], seen = []; for (const id of ids) { const v = this.pool[id]?.pop() || createVehicle(id, { seed: 11 }); for (const l of [1, 2, 3, 0]) setLod(v.group, l, cells); v.setLights({ head: 1, brake: 1, indicator: 0, beacon: 0 }); g.add(v.group); made.push([id, v]); bar.style.width = (65 + 13 * made.length / ids.length) + '%'; await tick(); }
    // a few more looks of what drives about most, so the traffic never needs a new one built in the middle of a drive
    if (!this.thin) for (const id of new Set(this.traffic.bag)) for (let k = 0; k < 2; k++) { const v = createVehicle(id, { color: COLORS[(k * 5 + id.length * 3) % COLORS.length], seed: 11 + k * 7 + id.length }); v.col = COLORS.indexOf(v.color); for (const l of [1, 2, 3, 0]) setLod(v.group, l, cells); g.add(v.group); made.push([id, v]); if (k) await tick(); }
    const st = Object.keys(STALLS).map(id => createStall(id, 5)); for (const s of st) g.add(s.group); await load(81, 'શહેર સજાવીએ છીએ', 'Setting up the city'); for (const c of (this.chars || []).concat(this.peds.list.map(p => p.c)).slice(0, 14)) { for (const l of [1, 2, 0]) setLod(c.group, l, [.028, .06]); } const sp = this.thin ? [] : this.pieces.list.map(p => createSetpiece(p.id, 7)); for (const s of sp) g.add(s.group);
    await this.streets();
    const rooms = this.thin ? [] : ['home', 'cafe'].map(k => new Inside(this, k, { home: this.life.home, name: 'Tim Hortons', seed: 3, warm: 1 }));
    await people(); // the winter cloth compiles with the hero, not at the first passer-by
    this.peds.walkers.warm(g, this.me._avatar, this.set.q);
    warmStreet(this); const looks = await warmCars(); looks.push(new THREE.Mesh(looks[0].geometry, this.cockpit.mirrorMaterial())); g.add(...looks);
    g.position.set(this.player.x, -40, this.player.z); g.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; seen.push(o); } }); const dim = []; g.traverse(o => { if (o.isMesh && !o.castShadow && o.userData.k !== 'glare') { o.castShadow = true; dim.push(o); } }); /* a car's parts cast only when near: their shadow shaders are built here too */ this.r.shadowMap.needsUpdate = true; this.scene.add(g); this.camera(.016); await load(88, 'લાઇટો ચાલુ કરીએ છીએ', 'Switching on the lights'); this.snowTracks?.prewarm(); await this.trains();
    const ready = this.rehearse(); this.multi.ready(); if (ready) await this.built(); this.scene.remove(g); for (const I of rooms) I.g.visible = false;
    for (const I of rooms) { I.g.visible = true; this.cam.position.set(OX, 1.6, OZ + I.d / 2 - .4); this.cam.lookAt(OX, 1.2, OZ); this.cam.updateMatrixWorld(); if (!ready) await this.shaders(); this.comp ? this.comp.render(.016) : this.r.render(this.scene, this.cam); I.dispose(); await tick(); }
    this.scene.add(g); this.camera(.016); this.r.shadowMap.needsUpdate = true; if (!ready) await this.shaders(); this.comp ? this.comp.render(.016) : this.r.render(this.scene, this.cam); this.scene.remove(g); for (const o of seen) o.frustumCulled = true; for (const o of dim) o.castShadow = false; g.position.set(0, 0, 0); await this.prewarmHidden(); for (const [id, v] of made) { g.remove(v.group); (this.pool[id] ||= []).push(v); } for (const s of [...st, ...sp]) { g.remove(s.group); s.dispose(); } g.remove(...looks); }
  // what the first frames never show: the trains (their models load on demand) and everything culled, empty or hidden while loading.
  // Each is drawn once through the real render target and shadow pass, so no program is first built in the middle of a drive.
  async prewarmHidden() {
    await this.trains(); this.r.shadowMap.needsUpdate = true; this.unhidden(() => this.comp ? this.comp.render(.016) : this.r.render(this.scene, this.cam)); this.r.shadowMap.needsUpdate = true; this.r.husks = true;
  }
  async trains() {
    const R = this.rail; if (R?.main && !this.railed) { this.railed = 1; await load(94, 'ટ્રેનો તૈયાર કરીએ છીએ', 'Preparing trains'); for (let i = 0; i < 80 && Object.values(R.models).some(m => !m); i++) await new Promise(r => setTimeout(r, 100)); for (const id of [...Object.keys(R.models), 'wap']) R.type(id); }
  }
  // draws with everything shown that is culled, empty or hidden; lamps stay as they are, their number is part of every shader
  unhidden(draw) {
    const was = [], lit = o => { let l = false; o.traverse(c => { l ||= !!c.isLight; }); return l; };
    this.scene.traverse(o => { const drawn = o.isMesh || o.isPoints || o.isLine || o.isSprite; if (drawn || !o.visible && !lit(o)) { was.push([o, o.visible, o.frustumCulled, o.castShadow]); o.visible = true; if (drawn) o.frustumCulled = false; if (o.isMesh && o.userData.k !== 'glare') o.castShadow = true; } });
    try { draw(); } finally { for (const [o, v, c, sh] of was) { o.visible = v; o.frustumCulled = c; o.castShadow = sh; } }
  }
  // ----- a different corner of Regina every time
  pickStart() { const L = this.stalls.list.filter(s => s.id !== 'dhaba'), s = this.startStall = L[Math.floor(Math.random() * L.length)]; this.places.start = { x: s.cx + Math.sin(s.yaw) * 1.6, z: s.cz + Math.cos(s.yaw) * 1.6, yaw: s.yaw + Math.PI, dx: 1, dz: 0 }; }
  anywhere() { for (let i = 0; i < 200; i++) { const e = pick(this.M.edges); if (!e.main || e.len < 40) continue; const p = { x: e.p[0], z: e.p[1] }, q = this.roads.near(p.x, p.z, e => e.main); if (!q) continue; const x = q.x + e.w / 2 + 3, z = q.z + 2; if (this.clear(x, z, .8, .2)) return { x, z, rx: q.x, rz: q.z, yaw: rnd(6.28) }; } return this.places.victoriapark; }
  myName(l = this.set.lang) { const w = who(this.set.char); return this.set.name || (l === 'en' ? w[2] : w[1]); }
  // swaps the player's body for another character, keeping their place
  // true while a real person, here or in the room, is playing this character
  played(id) { if (this.playerId === id) return true; for (const o of this.multi.others.values()) if (who(o.d.c)[0] === id) return true; return false; }
  get playerId() { return who(this.set.char)[0]; }
  setChar(i) { if ((this.set.char || 0) === i) return; const a = this.me, g = a.group, b = createCharacter(who(i)[0], 1); this.set.char = i; g.parent?.add(b.group); b.group.position.copy(g.position); b.group.quaternion.copy(g.quaternion); g.parent?.remove(g); a.dispose(); this.me = b; this.persist(); }
  get her() { return !!who(this.set.char)[3]; }
  get me_() { return this.myName(); }
  friendBlips() { return [...this.friends.list.filter(f => f.join || !this.calls.real).map(f => ({ x: f.x, z: f.z, kind: 'friend', color: f.c, edge: true, label: this.friends.name(f) })), ...[...this.multi.others.values()].map(o => ({ x: o.d.x, z: o.d.z, kind: 'friend', color: '#19c3b2', edge: true, label: o.d.n }))]; }
  // ----- world queries
  onIce(x, z) { for (const a of this.ices) { const b = boxOf(a); if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && pip(x, z, a.p)) return true; } return false; }
  surface(x, z) { if (this.inside) return FLOORING; if (onTrack(x, z)) return { grip: 1, speed: 1, drag: 0, k: 'road' }; const q = this.roads.near(x, z, null); if (q && q.d < q.e.w / 2 + .6) return { grip: 1, speed: 1, drag: 0, k: 'road' }; if (this.iceC && Math.hypot(this.iceC.x - x, this.iceC.z - z) < 3) return this.iceC.v; const sno = SZ.sno.value, ice = this.onIce(x, z), v = ice ? sno > .5 ? { grip: .3, speed: .9, drag: 0, k: 'ice' } : { grip: .6, speed: .3, drag: 1.3, k: 'water' } : sno > .3 ? { grip: .72, speed: .62, drag: .3, k: 'snow' } : { grip: .88, speed: .8, drag: .2, k: 'grass' }; this.iceC = { x, z, v }; return v; }
  occupied(x, z, r) { if (this.props?.clutter?.carAt(x, z, r + 1.2)) return true; return inZone(this.zones, x, z, r); }
  clear(x, z, r, road = .4) { if (this.occupied(x, z, r) || this.onIce(x, z)) return false; const p = { x, z }; if (this.walls.push(p, r)) return false; if (this.walls.inside(this.M, x, z)) return false; const n = Math.ceil(r / 5) + 1; for (let i = 0; i < 8; i++) { const a = i * .785, q = this.roads.near(x + Math.sin(a) * r * .9, z + Math.cos(a) * r * .9, e => e.c !== 4 || r > 5, 1); if (q && q.d < q.e.w / 2 + road) return false; } return true; }
  hitPost(p, r) { return this.props.hit(p, r); }
  resolvePlaces() { this.places = {}; for (const [k, p] of Object.entries(this.M.places)) { let best = null; for (let s = 0; s < 60 && !best; s++) for (const sd of [1, -1]) { const o = (s % 2 ? -1 : 1) * Math.ceil(s / 2) * 5, rx = p.x + p.dx * o, rz = p.z + p.dz * o, nx = -p.dz * sd, nz = p.dx * sd, d = p.w / 2 + 3.2, x = rx + nx * d, z = rz + nz * d; if (this.clear(x, z, 2.6, .3)) { best = { x, z, rx, rz, yaw: Math.atan2(-nx, -nz), dx: p.dx, dz: p.dz, road: p.road }; break; } } this.places[k] = best || { x: p.x - p.dz * (p.w / 2 + 2), z: p.z + p.dx * (p.w / 2 + 2), rx: p.x, rz: p.z, yaw: Math.atan2(p.dz, -p.dx), dx: p.dx, dz: p.dz }; } }
  // ----- character pool
  takeChar(who, seed = 1, want) { const P = this.chars ||= []; if (want) { for (let i = 0; i < 60 && !want(randomPedLook(seed)); i++) seed++; } else if (!who) { const c = P.find(c => !c.who); if (c && (P.length > 14 || this.live && Math.hypot(this.focus.vx || 0, this.focus.vz || 0) > 6)) { P.splice(P.indexOf(c), 1); c.group.visible = true; c.group.rotation.set(0, 0, 0); return c; } } else { const i = P.findIndex(c => c.who === who); if (i >= 0) return P.splice(i, 1)[0]; } const c = createCharacter(who || randomPedLook(seed), seed, this.live && !who); c.who = who; return c; }
  giveChar(c) { c.passer?.release(c); c.talk = 0; setLod(c.group, 0, [.05, .1]); (this.chars ||= []).length < 40 ? this.chars.push(c) : c.dispose(); }
  // ----- sound and speech
  sfx(n, at) { if (this.demo) return; this.audio.sfx(n, at?.x !== undefined ? { x: at.x, z: at.z, vx: at.vx, vz: at.vz, rag: at.rag } : undefined); }
  horn(c, d = .5, held) { if (!this.demo) return this.audio.horn(c.id, { x: c.x, z: c.z, vx: c.vx, vz: c.vz, seed: c.uid, held }, d); }
  // Speaks a line with its recording and returns how long it lasts (0 = subtitles only).
  // by: the person speaking, who keeps the same pitch every time. live: made up just now, so read by the phone or laptop itself.
  // say one line out loud: the recording if there is one, else spoken live, else read by the device
  voice(w, gu, { by, live, sig } = {}) {
    gu = fitGu(gu, this); const S = this.set, me = w === 'jigo', her = me && this.her, v = S.vox ?? 1; if (this.demo || S.voice === false || v === 0 || S.vol === 0 || document.hidden) return 0;
    const own = !!this.audio.clipTime(gu, her), rate = me ? rnd(1.03, .98) : own ? rnd(1.07, .95) : rnd(1.05, .97), vary = me ? 1 : by ? 1 + (by.vp ??= rnd(1, -1)) * (own ? .085 : .04) : 1, o = { rate, volume: v, speed: (S.vspd ?? .8) / (own && this.audio.quick(gu, her) ? 1 : .9), pitch: (S.vpit ?? 1) * vary, tone: S.vtone }, A = this.audio;
    if (own) return A.say(gu, { ...o, her }); const read = () => A.tts(gu, { rate: rate * (S.vspd ?? .8), pitch: S.vpit ?? 1, volume: S.vol * v, female: me ? her : by?.c?.look?.gender === 'f' }), clip = A.live(gu, voiceOf(w, by, her), sig);
    return clip ? A.say(gu, { ...o, clip, miss: live ? read : null }) : live ? read() : 0;
  }
  sample() { this.audio.unlock(); this.voice('jigo', pick(YUM).gu); }
  bark(a, l, who) { if (!l || this.demo || this.talk || this.time < (this.barkT || 0)) return; this.barkT = this.time + rnd(8, 3); const d = this.voice(who || 'ped', l.gu, { by: a || undefined }); this.barkT += d; this.hud.say(who ? (this.set.lang === 'en' ? CAST[who].en : CAST[who].gu) : '', l, Math.max(3.6, d + .3)); }
  siren(on, c) { if (on !== this._si) { this._si = on; this.sfx(on ? 'siren_start' : 'siren_stop', c); } } audioMood(m) { if (this.mood !== m) { this.mood = m; this.track?.update(); } }
  levels() { const S = this.set; this.audio.setMaster(S.vol * S.vol / .75); const q = (v, d) => v * v / d; this.audio.setLevels(q(S.radio ?? .8, .8), q(S.music ?? .7, .7), q(S.fx ?? .8, 1)); this.audio.setBass(S.bass ?? .6); this.tube?.vol(); }
  // the controls belong to the owner: a device that was given the private key, or any device signed in to the owner's account
  owns() { const v = !!(this.key || this.cloud?.me?.own); if (v === !!this.own) return; this.own = v; this.phone?.refresh(); const m = document.querySelector('.home .menu'); if (m) { m.querySelector('[data-a="dials"]')?.remove(); if (v) m.insertAdjacentHTML('beforeend', this.hud.ownBtn()); } }
  // a power switched on here, or given to this player by the owner
  can(k) { return !!(this.dial?.[k] || this.cloud?.slot?.pow?.[k]); }
  crime(v) { if (!this.demo && !this.can('calm') && !this.race.on) this.police.crime(v); if (!this.demo && !this.race.on) this.hustle?.add(.1 * v); }
  pay(d) { const had = this.save.cash; this.save.cash = Math.max(Math.min(0, had), had + Number(d)); this.hud.money(Math.round(d)); if (d > 0) { this.sfx('coin'); if (Math.floor(Math.log10(Math.max(999, had))) < Math.floor(Math.log10(this.save.cash))) this.audio.cue('money'); } this.persist(); }
  persist() {
    const C = this.cloud;
    if (C?.slot.stop !== 2) this.localWrite('game', store.set('gctr-save', C ? { ...this.save, own: C.mark() } : this.save));
    this.localWrite('settings', store.set('gctr-set', this.set));
  }
  localWrite(key, ok) {
    if (!this.hud) return;
    const failed = this.failedWrites ||= new Set();
    if (ok) { failed.delete(key); return; }
    if (!failed.size) this.hud.note({ gu: 'આ ઉપકરણ પર સેવ ન થયું. સાઇટને ડેટા સાચવવાની મંજૂરી આપો અથવા જગ્યા ખાલી કરો.', en: 'Couldn’t save on this device. Allow site data or free up storage.' }, 'warn');
    failed.add(key);
  }
  // start over, or carry on from a saved game
  adopt(save) {
    this.uber.end(); this.thru.clear(); this.race.end(); this.water?.reset(); if (this.inside) this.leaveNow(true); if (this.plane.on) this.plane.exit(); this.tube.stop(); if (this.missions.cur) { this.missions.clean(); this.missions.cur = null; } this.hud.objective(); this.save = save && Array.isArray(save.done) ? { ...START, ...save } : { cash: 60, done: [] }; this.life.load(); this.friends.list.forEach(f => { f.join = 0; this.friends.drop(f); });
    this.life.spots = null; this.viewing = null; this.waypoint = null; this.missions.pin = null; this.police.clear(); this.pickStart(); this.respawn('start', true); this.hud.money(); this.sky.time = this.startHour; this.sky.set('clear', true); this.introd = 0;
  }
  // build the streets around a new spot before showing them
  settle() { for (let i = 0; i < 24 && this.city.update(this.player.x, this.player.z, 3) > 26; i++); this.props.update(this.player.x, this.player.z, 0); }
  // ----- play state
  // a phone that ran out of memory reloads the page: offer the same room again
  lastRoom() { try { const [c, t, h] = (sessionStorage.gctrRoom || '').split(':'); if (c && Date.now() - t < 9e5) { this.roomLink = c; if (h) this.multi.mineBefore = c; } } catch { /* private mode */ } }
  // a note of where we are, for the next load if the browser closes the page on us
  note(dt) { if (this.demo || (this.markT = (this.markT ?? 3) - dt) > 0) return; this.markT = 4; const P = this.player; if (this.inside || this.plane.on) return; mark({ x: Math.round(P.x), z: Math.round(P.z), yaw: P.yaw }); if (this.multi.on) this.multi.keep(); }
  // a tab left open since before an update keeps running the old game: say so
  // A new version of the game installs itself: its files are fetched while you play, and when you are standing about with nothing
  // going on the page opens again at the same spot, on the same server. Nothing is lost and nobody has to press anything.
  fresh() {
    const mine = document.querySelector('script[src*="assets/index-"]')?.getAttribute('src').match(/index-[\w-]+\.js/)?.[0]; if (!mine) return; let at = 0, next = '', calm = 0, busy = 0;
    const look = async () => { if (busy || next || Date.now() - at < 45000) return; at = Date.now(); busy = 1; try { const t = await (await fetch('./?v=' + at, { cache: 'no-store' })).text(), n = t.match(/assets\/(index-[\w-]+\.js)/)?.[1]; if (n && n !== mine) { const F = [...new Set(t.match(/assets\/[\w.-]+\.(?:js|css)/g))]; await Promise.all(F.map(f => fetch('./' + f, { priority: 'low' }).then(r => r.blob()))); next = n; if (this.playing) this.hud.note({ gu: 'ગેમનું નવું વર્ઝન તૈયાર છે. તું ઊભો રહીશ એટલે જાતે લાગી જશે, જગ્યા એ જ.', en: 'A game update is ready. It goes in by itself when you stand still, and you keep your place.' }, 'ok'); } } catch { /* offline: next time */ } busy = 0; };
    addEventListener('vite:preloadError', () => { at = 0; look(); }); // a file of this version is gone from the server
    setInterval(() => { look(); if (!next) return; calm = this.idle() ? calm + 1 : 0; if (calm > 5) { calm = -1e9; this.renew(); } }, 1000);
  }
  // nothing going on that a short break would spoil
  idle() { const P = this.player, M = this.multi; if (!this.playing) return !this.hud.sheet?.querySelector('input:focus') && !M.on; return !(P.car || P.ride || P.rag || P.y > (P.fy || 0) || Math.hypot(P.vx, P.vz) > .2 || this.dying || this.talk || this.typing || this.inside || this.race.on || this.missions.cur || this.life.s.heist || this.crimes.shared || M.crew.size || M.team.size || this.police.stars || this.calls.c || this.phone.bell || this.phone.call || this.phone.el?.isConnected || this.inv.cur || this.hud.sheet?.isConnected || this.uber.on || this.plane.on || this.rail?.riding || this.life.s.jail || this.cloud.busy); }
  async renew(quiet) { const c = this.player.car, seat = quiet && this.playing ? { ...this.cloud.where(), car: c?.id || 0, own: !!c && c === this.homeCar } : null; try { if (this.playing) { this.cloud.stash(); await Promise.race([this.cloud.push(), new Promise(r => setTimeout(r, 4000))]); const M = this.multi; sessionStorage.gctrBack = JSON.stringify({ t: Date.now(), room: M.on && !M.srv ? M.code : '', host: M.hosting ? 1 : 0, q: quiet ? 1 : 0, seat }); } } catch { /* private mode */ } const u = new URL(location.href); if (quiet && u.searchParams.has('q')) { u.searchParams.delete('q'); location.replace(u.href); } else location.reload(); }
  // the page just opened itself again: straight back in, no title screen
  back_() { let b; try { b = JSON.parse(sessionStorage.gctrBack || 'null'); delete sessionStorage.gctrBack; } catch { /* private mode */ } if (!b || !(Date.now() - b.t < 12e4)) return false; if (b.room) { this.roomLink = b.room; if (b.host) this.multi.mineBefore = b.room; } this.hud.close(); const s = b.seat, P = this.player; if (s && Number.isFinite(s.x + s.z) && Math.hypot(P.x - s.x, P.z - s.z) > 3) { P.x = s.x; P.z = s.z; P.yaw = this.cy = s.yaw; this.city.update(P.x, P.z, 4); this.props.update(P.x, P.z, 0); } this.play(); if (s?.car && VEHICLES[s.car] && !P.car) try { const mine = s.own && this.homeCar?.id === s.car ? this.homeCar : null, c = mine || this.bringCar(s.car, 0, s); c.x = s.x; c.z = s.z; c.yaw = s.yaw; this.getIn(c); } catch (e) { console.warn('The car did not come back', e); } if (!b.q) setTimeout(() => this.hud.note({ gu: 'ગેમ અપડેટ થઈ ગઈ. ચાલુ રાખ!', en: 'Updated. Carry on!' }, 'ok'), 1500); return true; }
  comeBack() { if (!died || this.came) return; this.came = 1; const P = this.player, p = { x: died.x, z: died.z }; if (Number.isFinite(p.x + p.z) && !this.life.s.jail) { this.walls.push(p, .5); P.x = p.x; P.z = p.z; P.yaw = died.yaw || 0; this.city.update(P.x, P.z, 4); this.props.update(P.x, P.z, 0); } setTimeout(() => this.hud.note({ gu: 'મેમરી ખૂટી એટલે ગેમ ફરી ખૂલી. હવે હળવા ગ્રાફિક્સ, જગ્યા એ જ!', en: 'The browser ran out of memory and reopened the game. Lighter graphics now, same spot!' }, 'warn'), 1500); }
  play() { if (!this.hud.requireAccount() || this.demo && !this.cloud.ready()) return; this.playing = true; const wait = $('load'); if (wait && !this.live) wait.className = ''; this.loud(); if (this.demo) this.gT = 0; this.demo = false; this.paused = false; this.lockT = performance.now(); this.comeBack(); this.cloud.resume(); this.cloud.box(); if (noChip && !this.told) { this.told = 1; setTimeout(() => this.hud.note({ gu: 'બ્રાઉઝરમાં ગ્રાફિક્સ ચિપ બંધ છે. સેટિંગ્સમાં "Hardware acceleration" ચાલુ કરો, ગેમ ઘણી ઝડપી થશે.', en: 'Your browser is not using the graphics chip. Turn on "Hardware acceleration" in its settings and the game will run much faster.' }, 'warn'), 5000); } if (this.life.s.jail && !this.inside && !this.dying) this.enterNow('jail', {}); if (this.roomLink) { this.multi.join(this.roomLink, this.heistLink); this.roomLink = this.heistLink = null; } $('ui').style.visibility = 'visible'; if (!this.introd && !this.save.done.length) { this.introd = 1; this.hud.learn = true; } this.audio.unlock()?.then?.(ok => {
      if (ok) { this.soundWarned = false; this.audioMood('calm'); }
      else if (!this.soundWarned && this.set.vol !== 0) {
        this.soundWarned = true;
        this.hud.note(X('અવાજ શરૂ થયો નથી. બ્રાઉઝરમાં અવાજની મંજૂરી આપીને ફરી રમો.', 'Sound didn’t start. Allow sound in your browser, then pause and resume.'), 'warn');
      }
    }); $('c').focus(); if (!touch) $('c').requestPointerLock?.()?.catch?.(() => {}); }
  // ----- going indoors
  pos() { return this.inside?.from || this.player.car || this.player; }
  fade(fn) { if (this.busy) return; this.busy = 1; const f = $('fade'); f.classList.add('on'); setTimeout(async () => { try { await fn(); } finally { setTimeout(() => { f.classList.remove('on'); this.busy = 0; }, 60); } }, 330); }
  enter(kind, o = {}) { if (!this.dying) this.fade(async () => { const I = await inStages(this, kind, o); if (this.dying) I?.dispose(); else { this.enterNow(kind, o, I); await I?.finish(); } }); }
  enterNow(kind, o = {}, built) { const P = this.player; if (this.plane.on) this.plane.exit(); this.water?.reset(); this.hud.put('sub', ''); if (P.car) this.exit(true); if (this.inside) this.leaveNow(true); const d = o.door || o, from = { x: P.x, z: P.z, yaw: d.yaw ?? P.yaw }; this.act = null; this.hud.hint(); for (const m of this.missions.marks) m.visible = false; const I = built || new Inside(this, kind, o); I.from = from; this.inside = I; const n = this.multi.on ? [this.multi.me, ...this.multi.others.keys()].sort().indexOf(this.multi.me) : 0; const s = startAt(I, n); P.x = OX + s[0]; P.z = OZ + s[1]; P.yaw = this.cy = s[2]; this.cp = .16; P.vx = P.vz = P.vy = 0; P.y = I.floorY || 0; this.cr = undefined; this.sky.snow.visible = false; this.sky.setShadowSize(Math.max(I.w, I.d) * .62); this.hl.intensity = 0; document.body.classList.add('in'); this.siren(false); const stName = kind === 'home' ? this.hud.t(this.life.home.type, ' · ') : kind === 'jail' ? this.hud.t(PNX, ' · ') : o.name ? this.hud.t({ gu: GU[o.name] || o.name, en: o.name }, ' · ') : HALLS[kind] ? this.hud.t(HALLS[kind], ' · ') : ''; this.hud.put('street', stName || ''); this.camera(.016); this.aimed(() => this.r.compile(this.scene, this.cam)); if (kind !== 'jail') this.sfx('door'); }
  leave(now) { if (now) this.leaveNow(); else this.fade(() => this.leaveNow()); }
  leaveNow(quiet) { const I = this.inside, P = this.player; if (!I) return; I.end?.(); this.inside = null; I.dispose(); document.body.classList.remove('in'); P.x = I.from.x; P.z = I.from.z; P.yaw = this.cy = I.from.yaw; P.vx = P.vz = P.vy = P.y = 0; this.cr = undefined; this.sky.snow.visible = true; this.sky.setShadowSize(this.q.range); for (const m of this.missions.marks) m.visible = false; this.hud.objective(); this.hud.put('street', ''); this.routeT = 0; if (!quiet) { this.sfx('door'); I.after?.(); } }
  unlock() { this.paused = true; this.keys = {}; this.pad?.reset(); this.lockT = performance.now(); if (document.pointerLockElement) document.exitPointerLock(); }
  respawn(place, full) { const P = this.player; if (this.uber?.on) this.uber.end(); this.multi?.getOff(); this.water?.reset(); if (P.car) this.exit(true); const p = this.places[place], s = place === 'chaistall' ? this.stalls.list[0] : null; P.x = s ? s.cx + Math.sin(s.yaw) * 1.6 : p.x; P.z = s ? s.cz + Math.cos(s.yaw) * 1.6 : p.z; P.yaw = s ? s.yaw + Math.PI : p.yaw; this.cy = P.yaw; this.cp = .16; P.vx = P.vz = P.vy = P.y = 0; P.hp = 100; P.warm = Math.max(P.warm, 85); this.cloud?.trouble.revived(); if (full) { this.homeCar = this.deliverCar('rickshaw', true); this.homeCar.mine = 1; this.tune.fit(this.homeCar); } this.shDirty = true; }
  async whiteout(o, sub, place, cost, then) { if (this.dying) return; this.dying = true; if (o.wet) this.audio.cue('wasted'); else this.moment(o === UI.busted ? 'busted' : 'wasted'); this.missions.cur && this.missions.fail(); this.hud.big(o, this.hud.t(sub, ' '), true, o === UI.busted ? 2.4 : 4); await new Promise(r => setTimeout(r, 1900)); $('fade').classList.add('on'); await new Promise(r => setTimeout(r, 600)); this.police.clear(); if (this.inside) this.leaveNow(true); this.respawn(place); if (cost) this.pay(-Math.max(0, Math.min(this.save.cash, cost))); then?.(); $('fade').classList.remove('on'); this.dying = false; }
  busted(sent) { if (!sent && this.can('calm')) return this.police.clear(); this.brain.did('the police caught the player and put him in a cell'); const n = Math.max(1, this.police.stars); this.whiteout(UI.busted, { gu: 'જામીન માટે કોન્સ્ટેબલ સાથે વાત કરો.', en: 'Speak to the constable about bail.' }, 'policehq', 0, () => { this.lifeui.jailed(n); this.enterNow('jail', {}); }); }
  deliverCar(id, home, at) { const c = this.bringCar(id, home, at); if (c) this.cockpit._soon = c; return c; } // its cabin is made ready on the way
  bringCar(id, home, at) { const P = this.player.car || this.player; let q = at ? [at.x, at.z, at.yaw ?? this.player.yaw] : null; if (!q) for (const R of [16, 30, 60, 100]) { for (let i = 0; i < 14 && !q; i++) { const a = rnd(6.28), n = this.roads.near(P.x + Math.sin(a) * R, P.z + Math.cos(a) * R, e => e.main); if (!n || n.s < 12 || n.s > n.e.len - 12) continue; const j = Math.max(1, n.e.cum.findIndex(c => c >= n.s)), dx = n.e.p[j * 2] - n.e.p[j * 2 - 2], dz = n.e.p[j * 2 + 1] - n.e.p[j * 2 - 1], l = Math.hypot(dx, dz) || 1, w = n.e.w / 2 - VEHICLES[id].width / 2 - .35, x = n.x - dz / l * w, z = n.z + dx / l * w; if (this.traffic.cars.some(c => Math.hypot(c.x - x, c.z - z) < c.rad + VEHICLES[id].length / 2 + .6) || this.props?.clutter?.carAt(x, z, VEHICLES[id].length / 2 + 3)) continue; q = [x, z, Math.atan2(dx, dz)]; } if (q) break; } if (!q) q = [P.x + 4, P.z, 0]; return this.traffic.add(new Car(id, ...q, 'parked', this)); }
  nearCar() { const P = this.player; let b = null, bd = 4.2; for (const c of this.traffic.cars) { if (c.mode === 'flee' || c.mode === 'net' || c.wet) continue; const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), dx = P.x - c.x, dz = P.z - c.z, f = Math.abs(dx * sn + dz * cs) - c.spec.length / 2, l = Math.abs(dx * cs - dz * sn) - c.r, d = Math.hypot(Math.max(0, f), Math.max(0, l)); if (d < bd && Math.abs(c.speed) < 7) { bd = d; b = c; } } return b; }
  parkedCar() { const P = this.player; return this.inside || P.y > 1 ? null : this.props.clutter.carAt(P.x, P.z, 3); }
  takeParked(c) { this.props.clutter.take(c); const q = new Car(PARKED[c.id], c.x, c.z, c.ry, 'parked', this, { color: c.col, seed: 0 }); this.traffic.add(q); this.getIn(q); if (Math.random() < .3) this.crime(1); }
  getIn(c) { const P = this.player; let pulled = null; if (c.mode === 'ai' || c.mode === 'loose' || c.mode === 'police') { const pol = c.mode === 'police'; c.dropDriver(); const p = this.peds.spawn(1, 2) || null; if (p) { pulled = p; p.x = c.x + Math.cos(c.yaw) * (c.r + .8); p.z = c.z - Math.sin(c.yaw) * (c.r + .8); p.st = 'flee'; p.t = 6; } this.barkT = 0; if (!pol) this.bark(c, this.lines.pick('stolen')); this.crime(pol ? 2 : 1); this.brain.did(`the player took somebody’s ${c.spec.en || 'car'}`); } c.dropDriver(); c.siren = false; c.brain = null; c.mode = 'player'; c.path = null; c.sp = undefined; const from = { x: P.x, z: P.z, yaw: P.yaw }, onFoot = !this.inside && Math.hypot(P.x - c.x, P.z - c.z) < 7; P.car = c; this.focus = c; c.v.group.add(this.me.group); const d = c.spec.driver; this.me.group.position.set(d.x, d.y, d.z); this.me.group.rotation.set(0, 0, 0); if (onFoot) { const mine = this.entry.start(c, this.me, false, from, from.yaw); if (pulled && !c.spec.twoWheeler) { const s = (Math.sign(c.spec.driver.x) || 1) * (c.spec.width / 2 + 2); pulled.x = c.x + Math.cos(c.yaw) * s + Math.sin(c.yaw) * .9; pulled.z = c.z - Math.sin(c.yaw) * s + Math.cos(c.yaw) * .9; pulled.yaw = c.yaw + Math.sign(s) * 1.4; pulled.t = 8; c.v.group.add(pulled.c.group); this.entry.pull(c, pulled, mine); } } else this.entry.stop(this.me); if (!this.entry.mine?.S.door) this.sfx(DOOR(c.id), c); this.tune.fit(c); this.tune.sound(c); this.cy = c.yaw; this.camBack = 0; this.routeT = 0; }
  exit(force) { const P = this.player, c = P.car; if (!c || (!force && (Math.abs(c.speed) > 6 || this.water?.holds(c)))) return; c.doorsLocked = false; P.car = null; this.focus = P; c.mode = 'parked'; this.tune.last = c; c.keep = c === this.homeCar && false; c.t = 0; const s = c.r + .55, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), sd = Math.sign(c.spec.driver.x) || 1; let q = { x: c.x + cs * s * sd, z: c.z - sn * s * sd }; const t = { ...q }; if (this.walls.push(t, .4)) q = { x: c.x - cs * s * sd, z: c.z + sn * s * sd }; P.x = q.x; P.z = q.z; P.yaw = c.yaw; P.vx = P.vz = 0; P.y = 0; P.jumpT = P.landT = 0; const show = !force && (q.x - c.x) * cs * (Math.sign(c.spec.driver.x) || 1) - (q.z - c.z) * sn * (Math.sign(c.spec.driver.x) || 1) > 0 && Math.abs(c.speed) < 3; if (show) { const a = this.entry.start(c, this.me, true); a.px = q.x; a.pz = q.z; } else { this.entry.stop(this.me); this.scene.add(this.me.group); } if (!this.entry.mine?.S.door) this.sfx(DOOR(c.id), c); this.eng?.stop?.(); this.eng = null; if (this.audio.radio?.on && !this.buds) this.audio.radio.off(); this.cache = null; }
  heading() { return this.player.car ? this.player.car.yaw : this.player.yaw; }
  blips(full) { const o = []; if (!full) for (const b of nearbyShopBlips(this, this.player.x, this.player.z, 250, 14)) o.push(b); if (this.rail) o.push(...this.rail.blips()); for (const [a, color, gu, en] of [[this.airport.blip(), '#0f5c6e', 'એરપોર્ટ', 'Airport'], [this.showroom.blip(), '#ffb02e', 'રાજા મોટર્સ', 'Raja Motors'], [this.gp.blip(), '#e0303c', 'F1 રેસ ટ્રેક', 'Grand Prix circuit']]) if (a) o.push({ x: a.x, z: a.z, kind: 'place', color, label: full ? this.hud.t({ gu, en }, ' · ') : '', edge: !!full }); if (this.race.on) { for (const r of this.race.on.all) if (!r.me) o.push({ x: r.c.x, z: r.c.z, kind: 'friend', color: '#ff5a3c', edge: true, label: full ? r.n[this.set.lang === 'en' ? 'en' : 'gu'] : '' }); for (const b of this.friendBlips()) o.push(b); return o; } for (const s of this.tune.shops()) if (full || Math.hypot(s.x - this.player.x, s.z - this.player.z) < 420) o.push({ x: s.x, z: s.z, kind: 'place', color: '#b06bff', label: full ? s.name : '', edge: false }); for (const s of this.stalls.list) if (full || s.d < 420) o.push({ x: s.x, z: s.z, kind: s.id === 'chai' ? 'chai' : 'food', label: full && s.main ? (s.id === 'chai' ? PN.chaistall[0] : PN.dhaba[0]) : '' }); for (const b of this.friendBlips()) if (full || Math.hypot(b.x - this.player.x, b.z - this.player.z) < 500) o.push({ ...b, edge: !!full }); o.push(...this.hustle.blips(full)); if (this.scenes.cur) o.push({ x: this.scenes.cur.p.x, z: this.scenes.cur.p.z, kind: 'mission', color: '#7fe3ff', edge: true }); if (full) for (const [k, p] of Object.entries(this.places)) if (k !== 'chaistall' && k !== 'dhaba' && PN[k]) o.push({ x: p.x, z: p.z, kind: 'place', label: this.set.lang === 'en' ? PN[k][1] : PN[k][0], edge: true }); for (const c of this.traffic.cars) if (c.mode === 'police') o.push({ x: c.x, z: c.z, kind: 'police', edge: true }); if (this.uber.c) o.push({ x: this.uber.c.x, z: this.uber.c.z, kind: 'taxi', color: '#fff', edge: true }); if (this.homeCar && !this.homeCar.gone && this.homeCar !== this.player.car) o.push({ x: this.homeCar.x, z: this.homeCar.z, kind: 'taxi', edge: false }); const g = this.missions.goal(); if (g) o.push({ x: g.x, z: g.z, kind: this.missions.cur || this.missions.fare ? 'target' : 'mission', edge: true }); if (this.waypoint) o.push({ ...this.waypoint, kind: 'waypoint', edge: true }); return o; }
  navigate(dt, force) { this.nav.update(dt, force); }
  // ----- input
  input() {
    this.keys = {}; const c = $('c'); const press = k => { if (this.inv.key(k)) return; if (this.phone.bell && (k === 'KeyY' || k === 'KeyN')) return this.phone.answer(k === 'KeyY'); if (k === 'KeyT' && this.multi.on && !this.talks.o?.ai) return this.chat.show(); if (k === 'Backquote' && this.own) return this.paused ? null : this.dials.open(); if (this.paused) return; if (this.talk?.chat) return this.talks.key(k); if (this.talk && (k === 'KeyE' || k === 'Space' || k === 'Enter' || k === 'KeyF')) return this.talk.age > .25 && this.missions.advance(); this.keys[k] = 1; if (/^(Key[WS]|Arrow(Up|Down))$/.test(k)) this.lastGo = /[SU]$|wn$/.test(k) && !/Up$/.test(k) ? -1 : 1; const P = this.player; if (this.dying || this.busy) return; if (P.ride && P.rideId && (k === 'KeyH' || k === 'KeyN')) return this.hud.passenger.action(k === 'KeyH' ? 'stop' : 'seat'); if (k === 'KeyF') P.ride ? this.uber.on === 'ride' ? this.uber.out(1) : this.multi.getOff(0, 1) : !P.car && this.lift ? this.lift === 'uber' ? this.uber.board() : this.multi.getOn(this.lift) : P.car ? this.race.on ? this.hud.note({ gu: 'રેસ ચાલુ છે! ફોનમાંથી છોડી શકાય.', en: 'You are racing! Quit from the phone.' }, 'warn') : this.exit() : (b => b ? this.getIn(b) : (b = this.parkedCar()) && this.takeParked(b))(this.nearCar()); else if (k === 'KeyE') this.act?.(); else if (k === 'Hit') this.punch(); else if (k === 'KeyH') { if (P.car) { this.horn(P.car, .55, true); P.car.hornH = 1; this.missions.honked(); this.missions.hail(); for (const p of this.peds.list) if (p.dist < 13 && Math.random() < .3) this.bark(p, { gu: 'અરે ધીરે ભઈ, કાન ફૂટી જશે!', en: 'Easy, man, my ears!' }); } else this.audio.sfx('bell'); } else if (k === 'KeyR') { if (this.tube.on) return this.tube.next(); this.audio.radio?.next(); if (!P.car) this.buds = 1; const s = this.audio.radio?.nameGu; if (s) { this.djT = 6; const i = Math.max(0, RADIO_STATIONS.findIndex(q => q.nameGu === s)), l = this.lines.pick(RADIO_DJ.slice(i % 4 * 7, i % 4 * 7 + 7)); if (l) this.hud.say(s, l, 4); } } else if (k === 'KeyU') this.tube.toggleCarPlay(); else if (/^Key[JKL]$/.test(k)) this.tube.keyControl(k); else if (k === 'KeyM') this.hud.full(() => this.play()); else if (k === 'KeyP' || k === 'Tab') this.phone.open(); else if (k === 'Escape') this.hud.title(false); else if (k === 'KeyC') this.camMode = ((this.camMode || 0) + 1) % 3; else if (k === 'KeyO') this.hud.toggleDoors(); else if (k === 'KeyN' && P.car) { (this.box ||= new Gearbox(P.car)).toggleNeutral(); } else if (k === 'KeyB') this.hosp.useBandage(); else if (k === 'Space' && !P.car) jump(P, 1); };
    addEventListener('pagehide', () => { try { this.multi?.leave(); } catch { /* closing */ } }); addEventListener('keydown', e => { if (this.playing && !this.live) return; if (e.repeat) { if (!this.paused && !this.hud.sheet && !this.typing) e.preventDefault(); return; } if (this.typing) return; const ph = this.phone.el?.isConnected, text = e.target.closest?.('input:not([type=range]),textarea'); if (ph && !text && !e.metaKey && !e.ctrlKey && (this.phone.bell || this.inv.cur) && (e.code === 'KeyY' || e.code === 'KeyN')) { e.preventDefault(); return press(e.code); } if (ph && !this.paused && !text && /^(Key[WASD]|Arrow\w+|Shift(Left|Right)|Space)$/.test(e.code)) { this.keys[e.code] = 1; if (/^(Key[WS]|Arrow(Up|Down))$/.test(e.code)) this.lastGo = /S$|Down$/.test(e.code) ? -1 : 1; e.preventDefault(); return; } if (this.paused || ph) { if (e.defaultPrevented || (text && e.code !== 'Escape')) return; if (/^(Escape|KeyM|KeyP)$/.test(e.code)) { e.preventDefault(); this.hud.escape(e.code); } return; } if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.ctrlKey || e.metaKey) return; if (e.code === 'KeyT') e.preventDefault(); press(e.code); }); addEventListener('keyup', e => { this.keys[e.code] = 0; }); addEventListener('blur', () => { this.keys = {}; });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) { if (performance.now() - this.lockT > 700 && !this.paused && !this.demo && !this.dying) this.hud.title(false); } else if (this.paused) { this.lockT = performance.now(); document.exitPointerLock(); } }); const look = (dx, dy, t) => { const m = lookMul(this, t); this.cy -= dx * m.x; this.cp = clamp(this.cp + dy * m.y, -.5, 1.15); this.lookT = 1.6; }; addEventListener('mousemove', e => { if (document.pointerLockElement === c) look(e.movementX * .0024, e.movementY * .002); }); c.addEventListener('mousedown', () => { if (this.paused) return; if (this.talk) return this.missions.advance(); if (!touch && !document.pointerLockElement) { c.requestPointerLock?.()?.catch?.(() => {}); return; } this.punch(); });
    if (touch) { document.body.classList.add('touch'); let id = null, lx, ly; c.addEventListener('pointerdown', e => { if (this.talk) return this.missions.advance(); id = e.pointerId; lx = e.clientX; ly = e.clientY; }); addEventListener('pointermove', e => { if (e.pointerId === id) { look((e.clientX - lx) * .006, (e.clientY - ly) * .005, 1); lx = e.clientX; ly = e.clientY; } }); const up = e => { if (e.pointerId === id) id = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); this.pad = new Touch(this, press); }
  }
  axes(dt = .016) { const k = this.keys, s = this.stick; if (this.pad && this.player.car && (this.pad.gas || this.pad.brake || this.pad.want || !(k.KeyW || k.KeyS || k.KeyA || k.KeyD || k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight))) return this.pad.axes(dt); if (s) return [Math.abs(s[0]) > .12 ? -s[0] : 0, Math.abs(s[1]) > .15 ? -s[1] : 0]; const g = navigator.getGamepads?.()[0]; let x = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); if (!y && (k.KeyW || k.ArrowUp) && this.player.car) y = this.lastGo || 0; /* both held: the last one pressed counts */ if (g) { if (Math.abs(g.axes[0]) > .15) x = -g.axes[0]; const t = g.buttons[7].value - g.buttons[6].value; if (this.player.car && Math.abs(t) > .05) y = t; else if (Math.abs(g.axes[1]) > .15) y = -g.axes[1]; if (Math.abs(g.axes[2]) > .12) this.cy -= g.axes[2] * .04; if (Math.abs(g.axes[3]) > .12) this.cp = clamp(this.cp + g.axes[3] * .025, -.5, 1.15); } return [x, y]; }
  punch() { this.fight.press(); }
  // ----- on foot
  walk(dt) { const P = this.player, fY = this.inside?.floorY || 0; P.fy = fY; if (this.dial.fly && !this.inside) return this.flying(dt); if (P.rag) return this.fallen(dt); if (this.water?.swimming && !this.inside) return this.water.swim(dt, this.talk || this.dying ? [0, 0] : this.axes()); let [x, y] = this.talk || this.dying ? [0, 0] : this.axes(); const l = Math.min(1, Math.hypot(x, y)), run = this.keys.ShiftLeft || this.keys.ShiftRight || this.pad?.dash, sp = l * (run ? this.inside ? RUN_IN : RUN * this.dial.run : 2.6) * (P.warm < 15 ? .7 : 1) * pace(P), ice = this.surface(P.x, P.z).k === 'ice'; dazed(this, dt); if (this.entry.mine) { P.vx = P.vz = 0; return; } const fi = this.dying ? null : this.fight.walk(dt, x, y, run, ice); if (!fi) this.fp ? steerEyes(P, dt, this.cy, x, y, l, this.water?.pace(sp) ?? sp, ice) : steer(P, dt, this.cy + Math.atan2(x, y), l, this.water?.pace(sp) ?? sp, ice); if (!fi) P.punch = Math.max(0, P.punch - dt); const landed = hop(P, dt, this.dial.jump); if (landed) this.cloud.trouble.landed(landed); P.x += P.vx * dt; P.z += P.vz * dt; this.walls.push(P, .34, P.y); this.hitPost(P, .3); for (const c of this.traffic.cars) { if (Math.abs(c.x - P.x) > 9 || Math.abs(c.z - P.z) > 9) continue; const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), dx = P.x - c.x, dz = P.z - c.z; let f = dx * sn + dz * cs, r = dx * cs - dz * sn; const H = c.spec.length / 2 + .28, W = c.r + .28; if (Math.abs(f) < H && Math.abs(r) < W) { const v = Math.hypot(c.vx, c.vz); if (v > 2.5 && !P.hitT) { P.hitT = 1.2; struck(this, v); P.hurtT = 1; knock(P, c.vx, c.vz, c); this.jolt(v * .8, -c.vx / v, -c.vz / v); this.sfx('punch', P); return; } if (H - Math.abs(f) < W - Math.abs(r)) f = Math.sign(f) * H; else r = Math.sign(r) * W; P.x = c.x + sn * f + cs * r; P.z = c.z + cs * f - sn * r; } } P.hitT = Math.max(0, (P.hitT || 0) - dt);
    const v = Math.hypot(P.vx, P.vz); const g = this.me.group; g.position.set(P.x, P.y, P.z); g.rotation.set(0, P.yaw, 0); const T = this.talk, sw = this.water?.swimming, st = sw ? 'idle' : this.dying ? 'fall' : fi ? 'fight' : P.eat > 0 ? 'eat' : P.y > fY + .02 && (!this.inside?.onRamp || P.vy > .1) ? 'jump' : v > 3.4 ? 'run' : v > .25 ? 'walk' : T?.who === 'jigo' ? 'talk' : this.keys.KeyG || this.dance > this.time ? 'garba' : 'idle'; this.anim = st; if (P.eat > 0) P.eat -= dt; if (T?.person) { const t = T.person; P.yaw += angd(P.yaw, Math.atan2(t.x - P.x, t.z - P.z)) * Math.min(1, dt * 6); } this.me.update(dt, { speed: sw ? 0 : v, state: st, talking: T?.who === 'jigo', prop: P.food, prog: 1 - Math.max(0, P.eat) / (P.eatT || 1), fight: fi, hurt: fi || sw ? 0 : limpOf(P), motion: st === 'jump' || st === 'run' || st === 'walk' || st === 'idle' ? motion(P, ice) : null }); }
  // starts eating or drinking something you can see in the hand
  consume(food, secs) { this.brain.did(/chai|glass|cup/.test(food) ? 'the player had a drink' : 'the player ate something'); const P = this.player; P.food = food; P.eat = P.eatT = secs || (food === 'bowl' ? 8.4 : food === 'chai' ? 8 : 6.8); const sip = /chai|glass|cup/.test(food); for (let i = 0; i < 3; i++) setTimeout(() => P.eat > 0 && this.sfx(sip ? 'slurp' : 'munch'), 900 + i * (sip ? 3400 : 2300)); }
  // the player on the ground after being hit
  fallen(dt) { const P = this.player, r = P.rag, rag = tumble(P, dt, this.walls, this.surface(P.x, P.z).grip); if (r.thud) { r.thud = 0; this.sfx(this.steps.ground(P.x, P.z), P); this.jolt(5); } r.lie = Math.min(r.lie, 1.9); if (!rag) { P.vx = P.vz = P.vy = 0; P.y = 0; P.hitT = 1; } const g = this.me.group; g.position.set(P.x, P.y, P.z); g.rotation.set(0, P.yaw, 0); this.anim = 'fall'; this.me.update(dt, { speed: 0, state: rag ? 'tumble' : 'idle', rag }); }
  flying(dt) { const P = this.player, k = this.keys, [x, y] = this.talk ? [0, 0] : this.axes(), l = Math.min(1, Math.hypot(x, y)), sp = (k.ShiftLeft ? 95 : 32) * Math.max(1, this.dial.run * .6), e = 1 - Math.exp(-dt * 5), a = this.cy + Math.atan2(x, y), up = (k.Space ? 1 : 0) - (k.ControlLeft || k.KeyQ ? 1 : 0) - (y > 0 ? Math.sin(this.cp - .16) * l : 0); P.vx += (Math.sin(a) * sp * l - P.vx) * e; P.vz += (Math.cos(a) * sp * l - P.vz) * e; P.vy += (up * sp * .7 - P.vy) * e; P.x = clamp(P.x + P.vx * dt, -6500, 6500); P.z = clamp(P.z + P.vz * dt, -6500, 6500); P.y = clamp(P.y + P.vy * dt, 0, 420); if (l > .05) P.yaw += angd(P.yaw, a) * e; const g = this.me.group; g.position.set(P.x, P.y, P.z); g.rotation.set(Math.min(1.2, Math.hypot(P.vx, P.vz) / 45), P.yaw, 0, 'YXZ'); this.anim = 'jump'; this.me.update(dt, { speed: 0, state: P.y > .05 ? 'jump' : 'idle', talking: false }); }
  paved(x, z) { return onTrack(x, z) || (this.M.areasIn?.(Math.floor(x / TILE) + ',' + Math.floor(z / TILE)) || []).some(a => a.k === 'k' && pip(x, z, a.p)); }
  driveMe(dt) { const P = this.player, c = P.car, [x, y] = this.entry.mine ? [0, c.speed > .4 ? -1 : 0] : this.talk || this.dying || dazed(this, dt) ? [0, 0] : this.axes(dt), hold = c.speed < 5 && (this.keys.KeyW || this.keys.ArrowUp) && (this.keys.KeyS || this.keys.ArrowDown) && this.lastGo > 0, hb = !!this.keys.Space || !!hold, B = this.box ||= new Gearbox(c), go = B.neutral && (y >= 0 || c.speed > .5 || !(B.neutral = false)) ? (y < 0 && c.speed > .3 ? y : 0) : hold ? 1 : y; c.drive(dt, go, x, hb, (this.keys.ShiftLeft ? 1.06 : 1) * this.dial.car * this.tune.boost(c, dt, B.neutral ? 0 : y)); this.audio.drive({ speed: c.speed, slip: c.slip, burn: c.burn || 0, id: c.id, inCar: 1, cabin: this.camMode === 2, surface: this.surface(c.x, c.z).k, wet: this.sky.w.rain, snow: SZ.sno.value, brake: c.brake, ind: c.ind, bump: Math.abs(c.bp || 0) > .06 }); c.ind = c._indMan || (Math.abs(x) > .5 && c.speed > 2 ? (x > 0 ? -1 : 1) : 0); P.x = c.x; P.z = c.z; P.vx = c.vx; P.vz = c.vz; const f = Math.abs(c.speed), sf = this.surface(c.x, c.z).k; this.director.bank(c, sf, dt); const rain = this.sky.w.rain, sno = SZ.sno.value, slide = c.slip > 2.5 && f > 5, kick = sf === 'snow' ? [0, 4, .3, .55] : sf === 'water' ? [4, 4, .3, .5] : rain > .15 && sf !== 'ice' ? [4, 2.2, .13, .45] : sno > .3 ? [0, slide ? 4 : 1.1, .16, .5] : sf === 'grass' && !this.paved(c.x, c.z) ? [2, 1.6, .15, .5] : 0; if (kick && f > 5 && Math.random() < dt * Math.min(f, 26) * kick[1]) { const b = -c.spec.length / 2 * .8, s = (Math.random() < .5 ? 1 : -1) * c.r * .8; this.fx.emit(c.x + Math.sin(c.yaw) * b + Math.cos(c.yaw) * s, .15, c.z + Math.cos(c.yaw) * b - Math.sin(c.yaw) * s, c.vx * .35 + rnd(.8, -.8), rnd(.9, .25), c.vz * .35 + rnd(.8, -.8), kick[3], kick[0] === 3 ? 1.3 : .75, kick[2], kick[0], kick[0] === 3 ? -.2 : 1.2); } const r = c.rpm = c.burn > .3 ? (this.brn = Math.min(1, (this.brn || .3) + dt * 1.6)) * (.86 + .09 * Math.sin(this.time * 23)) : (this.brn = .3) && c.ds ? Math.max(B.r || 0, .62 + .22 * Math.min(1, Math.abs(c.ds) * 1.6) + .05 * Math.sin(this.time * 17)) : B.update(dt, c.burn ? 0 : c.speed, y, c.spec.topSpeed * (c.kit?.top || 1), hb); c.th = B.neutral ? Math.max(0, y) : B.cut && y > 0 ? .2 : c.speed > .5 ? Math.max(0, y) : Math.abs(y); if (B.shift === 1 && y > .45 && f > 5 || B.shift === -1 && f > 6) this.eng?.crack?.(B.shift > 0 ? 1 : .78); this.eng?.set({ rpm0to1: this.eng.D ? r : clamp(.13 + r * .8, 0, 1), throttle: c.th, speed: c.speed, neutral: B.neutral, shift: B.shift, cut: B.cut && B.limiter, x: c.x, z: c.z }); if (c.dmg >= 1 && !c.dead) { c.dead = 1; if (!(this.player.daze > 0)) this.player.out = 6; } climbOut(this, dt); if (c.dead) { c.vx *= 1 - dt; c.vz *= 1 - dt; if (!c.wet && Math.random() < dt * 14) this.fx.emit(c.x + Math.sin(c.yaw) * c.spec.length * .35, 1, c.z + Math.cos(c.yaw) * c.spec.length * .35, rnd(.4, -.4), 1.6, rnd(.4, -.4), .6, 1.8, .4, 3); } if (!this.entry.mine) this.me.update(dt, { speed: f, state: c.spec.twoWheeler || c.id === 'chakdo' ? 'ride' : 'drive', talking: this.talk?.who === 'jigo' }); this.me.group.visible = c.spec.open || this.camMode !== 2; }
  onCrash(v) { crashed(this, v); }
  // ----- camera
  camera(dt) { if (this.rail?.riding) return this.rail.camera(dt); if (this.plane.on) return this.plane.camera(dt); if (this.cockpit.active() && !this.talk && !this.entry.mine) { this.fp = 1; if (this.cockpit.camera(dt)) return; if (!this.cockpit._on) this.fp = 0; } else { if (this.fp) { this.fp = 0; this.cockpit.leave(); } if (!this.entry.mine) this.cockpit.ready(dt); } const P = this.player, C = this.cam, c = P.car || P.ride, T = this.talk; this.headPos.set(P.x, c ? c.spec.driver.y + .75 : P.y + this.me.headY, P.z); let fov = 62;
    if (this.demo) fov = portrait(this);
    else if (T?.person && !c && Math.hypot(T.person.x - P.x, T.person.z - P.z) < 9) this.talkShot(dt, T);
    else { const h = c ? c.spec.height : 1.55, m = this.camMode || 0; const I = this.inside; let R = I ? (m === 1 ? 3.4 : 2.45) : c ? c.spec.length * (m === 1 ? .95 : .72) + (m === 1 ? 5 : 3.1) + (C.aspect < .8 ? c.spec.length * .45 : 0) : m === 1 ? 5.4 : 3.3, wy = this.water?.camY || 0, ty = c ? h * .78 + .35 + wy : this.water?.eyeY ?? P.y + 1.52, ox = 0; this.lookT = Math.max(0, (this.lookT || 0) - dt); const E = this.entry.mine, sp = c ? 0 : THREE.MathUtils.smoothstep(Math.hypot(P.vx, P.vz), 3, 7.2); this.wide = (this.wide || 0) + (sp - (this.wide || 0)) * (1 - Math.exp(-dt * 2.5)); R *= 1 + .1 * this.wide; if (E && c && !this.lookT) { this.cy += angd(this.cy, c.yaw - E.S.side * 1.15 * (1 - THREE.MathUtils.smoothstep(E.p, .82, 1))) * (1 - Math.exp(-dt * 5)); } else if (c && !this.lookT) { const v = c.speed, t = v < -2 ? c.yaw + Math.PI : c.yaw - (c.ds || 0) * .55; this.cy += angd(this.cy, t) * (1 - Math.exp(-dt * Math.min(5.5, .6 + Math.abs(v) * .42))); this.cp += (.17 - this.cp) * (1 - Math.exp(-dt * 1.4)); }
      if (c && m === 2) { const d = c.spec.driver, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); C.position.set(c.x + d.x * cs + (d.z + .12) * sn, d.y + .74, c.z - d.x * sn + (d.z + .12) * cs); W3.set(C.position.x + Math.sin(this.cy) * 10, C.position.y - (this.cp - .17) * 8 - .5, C.position.z + Math.cos(this.cy) * 10); C.lookAt(W3); fov = 74 + 8 * THREE.MathUtils.smoothstep(Math.abs(c.speed) * 3.6, 100, 220); } else { const fY = I?.floorY || 0, sh = c ? 0 : .38, sx = -Math.cos(this.cy) * sh, sz = Math.sin(this.cy) * sh, fx = P.x + sx, fz = P.z + sz, cp = Math.cos(this.cp), dx = -Math.sin(this.cy), dz = -Math.cos(this.cy); const hit = Math.min(this.walls.ray(fx, fz, dx, dz, R * cp + .4), I?.camClip ? I.camClip(fx, fz, dx, dz, R * cp + .4, ty) : 1e4); const r = Math.min(R, Math.max(.7, (hit - .35) / cp)); this.cr = this.cr === undefined || r < this.cr ? r : this.cr + (r - this.cr) * (1 - Math.exp(-dt * 4)); this.cr = Math.min(this.cr, R); C.position.set(fx + dx * this.cr * cp, Math.min(I ? I.h - .22 : 1e4, Math.max(fY + .3 + wy * 1.35, ty + Math.sin(this.cp) * this.cr)), fz + dz * this.cr * cp); W3.set(fx, ty, fz); C.lookAt(W3); if (c) fov = 58 + 8 * THREE.MathUtils.smoothstep(Math.abs(c.speed) * 3.6, 100, 220); if (c && P.car === c && !E && !I) (this.chase ||= new ChaseSpring()).apply(C, c, dt, this.cr > R - .05 ? .55 : 0, this.time); } }
    if (this.inside?.air || this.tight) keepClear(this, dt);
    for (const v of this.hidV || []) v.v.group.visible = true; this.hidV = null; if (c && !T) for (const v of this.traffic.cars) if (v !== c) { const x = C.position.x - v.x, z = C.position.z - v.z; if (Math.abs(x) + Math.abs(z) > 14) continue; const s = Math.sin(v.yaw), k = Math.cos(v.yaw), f = Math.abs(x * s + z * k), l = Math.abs(x * k - z * s); if (f < v.spec.length / 2 + .9 && l < v.spec.width / 2 + .7 && C.position.y < v.spec.height + .8) { v.v.group.visible = false; (this.hidV ||= []).push(v); } }
    // never start inside a parked car: step out of its side, towards where the player stands; if that is inside too, come in to the player
    if (!T && !this.inside && !this.demo && !this.plane.on && !(c && this.camMode === 2)) { const K = this.props?.clutter, x = C.position.x, z = C.position.z, pad = .35; let tx = x, tz = z; const k = K && C.position.y < P.y + 2.3 ? K.inCar(x, z, pad) : null; if (k) { const sn = Math.sin(k.ry), cs = Math.cos(k.ry), l = (x - k.x) * cs - (z - k.z) * sn, side = (P.x - k.x) * cs - (P.z - k.z) * sn, d = (side < 0 ? -1.36 : 1.36) - l; tx = x + cs * d; tz = z - sn * d; for (let q = 0; q <= .8 && K.inCar(tx, tz, pad - .1); q += .1) { tx = x + (P.x - x) * q; tz = z + (P.z - z) * q; } } const e = 1 - Math.exp(-dt * 9), Q = this.camPull ||= { x: 0, z: 0 }; Q.x = k && !Q.on ? tx - x : Q.x + (tx - x - Q.x) * e; Q.z = k && !Q.on ? tz - z : Q.z + (tz - z - Q.z) * e; Q.on = !!k; C.position.x += Q.x; C.position.z += Q.z; }
    if (!T && this.shotC) { for (const c of this.shotC) c.group.visible = true; this.shotC = null; } const S = this.shot; if (S && T !== S.T) { S.out = (S.out ?? .5) - dt; if (S.out <= 0) this.shot = null; else { const k = S.out / .5, e = k * k * (3 - 2 * k); C.position.lerp(S.p, e); C.quaternion.slerp(S.q, e); fov += (S.fov - fov) * e; C.fov = fov; } } else if (S) fov = S.fov;
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.7); const s = this.shake * this.shake, t = this.time * 34, J = this.jd || [0, 0]; C.position.x += (Math.sin(t) * .035 + J[0] * .16) * s; C.position.y += Math.sin(t * 1.31) * .045 * s; C.position.z += (Math.cos(t * .87) * .035 + J[1] * .16) * s; C.rotateZ(Math.sin(t * .7) * .014 * s); } if (Math.abs(C.fov - fov) > .05) { C.fov += (fov - C.fov) * (S ? 1 : 1 - Math.exp(-dt * 3)); C.updateProjectionMatrix(); } this.water?.clampCam(C); }
  jolt(v, nx = 0, nz = 0) { this.shake = Math.max(this.shake || 0, Math.min(.85, v / 17)); this.jd = [nx, nz]; }
  // One steady shot for the whole conversation: beside the player, both faces in frame. It eases in and out, never cuts,
  // picks the open side, and stays clear of walls and passers-by.
  talkShot(dt, T) {
    const P = this.player, C = this.cam, n = T.person, q = n.vendor ? { x: n.vendor.vx, z: n.vendor.vz } : n, ch = n.vendor?.v || n.ch || n.c, hp = P.y + (this.me.headY || 1.6), hn = (ch?.group?.position.y || 0) + (ch?.headY || 1.55); let dx = q.x - P.x, dz = q.z - P.z; const l = Math.hypot(dx, dz) || 1; if (l > .3) { dx /= l; dz /= l; } else { dx = Math.sin(P.yaw); dz = Math.cos(P.yaw); }
    let S = this.shot; if (!S || S.T !== T) { S = this.shot = { T, p: C.position.clone(), q: C.quaternion.clone(), t: 0, k: .5, d: null, fov: C.fov }; const free = sd => { const [ox, oz, R] = this.shotAt(P, dx, dz, l, sd); return Math.min(R, this.walls.ray(P.x, P.z, ox, oz, R + .4)) - (this.traffic.cars.some(c => !this.inside && Math.hypot(c.x - P.x - ox * R, c.z - P.z - oz * R) < c.r + .7) ? 1 : 0); }, a = free(1), b = free(-1); S.sd = a >= b - .15 ? 1 : -1; S.dx = dx; S.dz = dz; }
    S.t += dt; const e = 1 - Math.exp(-dt * 1.6); S.dx += (dx - S.dx) * e; S.dz += (dz - S.dz) * e; const [ox, oz, R] = this.shotAt(P, S.dx, S.dz, l, S.sd), hit = this.walls.ray(P.x, P.z, ox, oz, R + .35), r = Math.max(.75, Math.min(R, hit - .3)), tight = 1 - r / R, top = this.inside ? this.inside.h - .25 : 99; S.k += ((T.who === 'jigo' ? .34 : .66) - S.k) * (1 - Math.exp(-dt * 2.2));
    V.set(P.x + ox * r, Math.min(top, Math.max(P.y + 1.45, Math.max(hp, hn) * .97 + .06) + tight * .5), P.z + oz * r); W3.set(P.x + (q.x - P.x) * S.k, hp + (hn - hp) * S.k - .1, P.z + (q.z - P.z) * S.k); const m = 1 - Math.exp(-dt * Math.min(9, 3 + S.t * 5)); S.p.lerp(V, m); C.position.copy(S.p); C.lookAt(W3); S.q.slerp(C.quaternion, 1 - Math.exp(-dt * Math.min(12, 4 + S.t * 8))); C.quaternion.copy(S.q); S.fov += (44 - S.fov) * (1 - Math.exp(-dt * 3.5));
    if (!this.inside) for (const L of [this.peds.list, this.stalls.list.find(s => s.d < 9)?.cust || []]) for (const p of L) { const g = p.c?.group || p.group; if (g && p !== n && (g.position.x - S.p.x) ** 2 + (g.position.z - S.p.z) ** 2 < .8) g.visible = false; else if (g && p !== n && l > .6) { const a = g.position.x - P.x, b = g.position.z - P.z, f = a * dx + b * dz; if (f > .35 && f < l + .2 && Math.abs(a * dz - b * dx) < .62) g.visible = false; } }
    if (!this.inside && this.stalls.list) this.shotC = this.stalls.list.find(s => s.d < 9)?.cust;
  }
  // direction and distance of the camera from the player: behind the shoulder and well out to one side
  shotAt(P, dx, dz, l, sd) { const bx = -dx * .95 + -dz * sd * 1.45, bz = -dz * .95 + dx * sd * 1.45, R = Math.hypot(bx, bz); return [bx / R, bz / R, R + Math.min(.7, Math.max(0, l - 1.4) * .35)]; }
  // ----- survival, stalls, lights
  indoors(dt) { const P = this.player, s = this.life.s; P.warm = clamp(P.warm + dt * (this.inside.kind === 'home' && s.cut.gas ? -.25 : 3.2), 0, 100); if (P.hp < 100) P.hp = Math.min(100, P.hp + dt * (s.hunger > 0 ? 1.2 : 0)); P.hurtT = Math.max(0, P.hurtT - dt * 1.4); if (P.hp <= 0) this.hosp.whiteout(UI.wasted, UI.hospitalSub); }
  indoorLight() { const S = this.sky, I = this.inside, n = I.night; if (I.light) { I.light(S, this.scene); return; } S.cascade.rest(); S.sun.target.position.set(OX, 0, OZ); S.sun.position.set(OX + 5, 16, OZ + 7); S.sun.color.set(n ? '#ffdcae' : '#fff3e2'); S.sun.intensity = n ? .55 : 1; S.hemi.color.set(n ? '#ffe4c2' : '#fdf6ec'); S.hemi.groundColor.set('#b59a7c'); S.hemi.intensity = n ? .5 : .72; this.scene.fog.density = 0; this.scene.environmentIntensity = n ? .22 : .34; }
  survive(dt) { const P = this.player, me = P.car || P, n = this.stalls.nearest(me.x, me.z), chill = this.sky.windchill > 4 ? -.5 : clamp((-this.sky.windchill - 8) / 45, .1, 1.3); let d = P.car || P.ride ? ((P.car || P.ride).spec.open ? .15 : .9) : -.42 * chill * (this.surface(P.x, P.z).k === 'ice' ? 1.2 : 1); if (Math.hypot(P.vx, P.vz) > 4 && !P.car) d *= .55; if (this.life.s.coat && d < 0) d *= .5; if (this.life.s.fluT > 0 && d < 0) d *= .5; if (n.d < 5) d = 2.6; P.warm = clamp(P.warm + d * dt, 0, 100); if (P.warm <= 0) { P.hp -= dt * 5; } else if (P.warm > 55 && P.hp < 100) P.hp = Math.min(100, P.hp + dt * .7); P.hurtT = Math.max(0, P.hurtT - dt * 1.4); if (P.warm < 24 && (this.coldT = (this.coldT || 0) - dt) < 0) { this.coldT = rnd(42, 18); this.bark(null, this.lines.pick(COLD_LINES), 'jigo'); } if (P.hp <= 0) return this.hosp.whiteout(P.warm <= 0 ? UI.frozen : UI.wasted, UI.hospitalSub);
    if (!P.car && !P.ride && n.d < 3 && !this.act && !this.talk) { this.hud.hint('E', { optional: true, gu: `${n.s.spec.gu} — ખરીદી`, en: 'Order something' }); this.act = () => this.serve.stall(n.s); }
    if (!this.act && !P.car && !P.ride && !this.lift && !this.talk && !this.entry.mine) { const c = this.nearCar(); if (c?.dead) this.hud.hint('P', { gu: 'ગાડી બગડી · ફોન > ગેરેજમાં રિપેર કરો', en: 'Broken down · Repair: Phone > Workshop' }); else if (c) this.hud.hint('F', { gu: `${c.spec.gu}માં બેસો`, en: `Get in: ${c.spec.en}` }); else if (this.parkedCar()) this.hud.hint('F', { gu: 'ગાડીમાં બેસો', en: 'Get in the car' }); else { const p = this.peds.list.find(p => p.dist < 2.1 && p.st === 'walk'); if (p && !p.lead) { this.hud.hint('E', UI.talk); this.act = () => { p.st = 'talk'; p.t = 4.5; this.barkT = 0; this.talks.street(p); }; } } } }
  glow(dt) { const n = this.sky.U.night.value, P = this.player, c = P.car, F = this.focus; if (c && n > .25) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), f = c.spec.length / 2; this.hl.position.set(c.x + s * f, 1, c.z + k * f); this.hl.target.position.set(c.x + s * (f + 16), .1, c.z + k * (f + 16)); this.hl.intensity = 125 * n; } else this.hl.intensity = 0;
    const cp = this.U.carP.value, cc = this.U.carC.value;
    if (n > .04 && !this.inside) {
      const cand = this._gcand ||= []; cand.length = 0;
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
        cc[i].set(hd, br, pol, q.spec.length * .5); { const L = this.lights.at(q.id, q.spec); this.U.carW.value[i].set(L.h[1], L.h[0]); }
      }
    } else for (let i = 0; i < 8; i++) cc[i].set(0, 0, 0, 0);
    this.gT = (this.gT || 0) - dt; if (this.gT <= 0) {
      this.gT = .25;
      const L = [];
      if (n > .02 && !this.inside) {
        for (const [x, z] of this.props.streetLights) {
          const dist = Math.hypot(x - F.x, z - F.z);
          if (dist < 25) L.push([dist, x, 6.23, z, 0xffb768, 42 * (1 - THREE.MathUtils.smoothstep(dist, 14, 25))]);
        }
        const ad = (o, x, z, yaw) => { const cs = Math.cos(yaw), sn = Math.sin(yaw); for (const l of o.lights || []) { const p = Array.isArray(l.pos) ? l.pos : [l.pos.x, l.pos.y, l.pos.z], X = x + p[0] * cs + p[2] * sn, Z = z - p[0] * sn + p[2] * cs; L.push([Math.hypot(X - F.x, Z - F.z), X, p[1], Z, l.color]); } }; for (const s of this.stalls.list) if (s.o && s.d < 70) ad(s.o, s.x, s.z, s.yaw); for (const p of this.pieces.list) if (p.o && p.d < 90) ad(p.o, p.x, p.z, p.yaw); L.sort((a, b) => a[0] - b[0]);
      }
      this.pl.forEach((l, i) => { const q = L[i]; l.intensity = q ? (q[5] ?? 5.6) * n : 0; if (q) { l.position.set(q[1], q[2], q[3]); l.color.set(q[4] ?? '#ffc069'); } }); }
    if (!this.demo && this.sky.temp < -8 && Math.random() < dt * 3) { if (!c) { const y = P.yaw; this.fx.emit(P.x + Math.sin(y) * .28, this.headPos.y - .08, P.z + Math.cos(y) * .28, Math.sin(y) * .5, .25, Math.cos(y) * .5, .12, 1.3, .3); } } for (const q of this.traffic.cars) if (this.sky.temp < 1 && q.dist < 45 && q.mode !== 'parked' && Math.abs(q.speed ?? q.sp ?? 0) < 9 && Math.random() < dt * 4) { const b = -q.spec.length / 2; this.fx.emit(q.x + Math.sin(q.yaw) * b - Math.cos(q.yaw) * q.r * .5, .35, q.z + Math.cos(q.yaw) * b + Math.sin(q.yaw) * q.r * .5, q.vx * .3 + rnd(.3, -.3), .25, q.vz * .3 + rnd(.3, -.3), .16, 1.1, .16); } }
  // ----- rendering
  composer() {
    const q = this.q, r = this.r;
    if (this.comp) {
      for (const pass of this.comp.passes) pass.dispose();
      this.comp.dispose();
      this.comp = this.gather = this.occ = this.cinematic = this.bloom = this.grade = this.blur = null;
    }
    r.toneMapping = q.bloom ? THREE.AgXToneMapping : THREE.CustomToneMapping;
    r.toneMappingExposure = q.bloom ? 1 : .8;
    if (!q.bloom) return;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const c = this.comp = new EffectComposer(r, rt);
    const aa = new URLSearchParams(location.search).get('aa'), post = aa ? aa === 'post' : (devicePixelRatio || 1) >= 1.5; // on fine screens edges are smoothed afterwards instead of by multisampling: the sharpness then stays near full while driving. ?aa=msaa or ?aa=post to compare
    this.occ = new Occlusion(this.scene, this.cam, post ? 0 : q.samples, q.samples > 2 ? 10 : 8); this.occ.onScene = on => { this.city.ground.front(on); this.gather?.shake(on); };
    c.addPass(this.occ);
    const depth = this.occ.capture.depthTexture;
    this.cinematic = new CinematicPass(this.cam, depth, { ssrSteps: q.ssrSteps, raySteps: q.raySteps });
    c.addPass(this.cinematic);
    this.blur = new MotionBlurPass(this.cam, depth, LEAN ? 5 : 12);
    c.addPass(this.blur);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .02, .39, 1.20);
    c.addPass(this.bloom);
    c.addPass(this.grade = new Finish(this.occ));
    this.crisp = post && CRISP; if (post) { this.grade.needsSwap = true; c.addPass(CRISP > 1 && (this.share ??= SHARE) ? this.gather = new Gather(this) : CRISP ? new Crisp() : new FXAAPass()); } }
  resize() { const w = innerWidth, h = innerHeight, P = sharp(w, h, this.q.px), p = P * (this.scale || 1) * (this.gather ? this.share : 1), c = this.comp ? this.crisp ? outRatio(w, h, P) : P : p, k = w + ' ' + h + ' ' + c; if (k !== this.canvasK) { this.canvasK = k; this.r.setDrawingBufferSize(w, h, c); } /* the page's own picture keeps its size (changing it stops the game for 70 ms): only the drawing inside gets smaller, and the last step stretches it */ this.r.inner = Math.round(h * p); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.comp) { this.comp._pixelRatio = p; this.comp.setSize(w, h); if (this.bloom) this.bloom.setSize(Math.max(2, (w * p) >> 1), Math.max(2, (h * p) >> 1)); } }
  // the season follows the calendar unless the player (or the friend hosting the city) picked one
  seasons(snap) {
    const id = this.multi?.season || (SEASONS[this.set.season] ? this.set.season : seasonOf(this.life.s.d)), was = this.sky.season;
    if (!this.sky.setSeason(id, snap) || this.demo) return; const s = SEASONS[id];
    if (was !== id) this.hud.note({ gu: `ઋતુ બદલાઈ: ${s.gu}`, en: `The season is changing: ${s.en}` }, 'ok');
  }
  setTime(hour) {
    // Moving the clock in Settings is a lighting preview, not time spent playing.
    this.sky.time = hour; this.multi?.wish({ h: hour });
    this.life.last = hour;
    this.sky.envT = 0;
    this.gT = 0; this.shDirty = true;
    if (this.paused && !this.demo && !this.inside) {
      this.sky.apply(0, this.focus);
      this.props.update(this.focus.x, this.focus.z, 0);
      this.city.night(this.U.night.value);
      this.nv = this.U.night.value;
      this.glow(0);
      this.idleF = 0;
    }
  }
  // Low draws straight to the page with one shadow light; Medium and High draw through the film effects with two. Changing
  // between them makes three.js build every shader in the city again, all at once: the page stood still and looked dead.
  // So a level the player picks opens the page again, on that level, in the same spot. On a phone all levels are of one kind.
  pickQuality(k) {
    this.set.q = k; if (LEAN) return this.setQuality(k);
    this.persist(); const d = document.createElement('div'); d.id = 'load'; d.innerHTML = `<div class="logo"><b>ગરમ ચા,</b><b class="ic">ઠંડું રેજાઈના</b></div><p>ગ્રાફિક્સ બદલાય છે, જગ્યા એ જ · Changing the graphics, same spot</p>`; document.body.append(d);
    setTimeout(() => this.renew(1), 60);
  }
  setQuality(k) {
    this.eased = this.slowS = 0;
    loadScans(LEAN ? 'low' : k).catch(e => console.warn('Texture quality change failed', e));
    this.q = Object.assign(this.q, QUAL[k]); this.q.shadow = Math.min(this.q.shadow, 4096); this.city.view = this.q.view; this.city.lx = null;
    this.city.update(this.focus.x, this.focus.z); this.sky.setShadowSize(this.q.range); this.sky.cascade.size(this.q.sunNear, this.q.sunNearMap); const s = this.sky.sun.shadow; s.mapSize.set(this.q.shadow, this.q.shadow); s.map?.dispose(); s.map = null; this.shDirty = true; this.scale = 1; this.composer(); this.resize(); }
  // The player chose the quality, but this machine is too busy or too warm for it right now: give up what is missed least,
  // one step at a time. Only numbers change, no shader is built and no texture made. Choosing a quality starts afresh.
  ease() {
    const n = this.eased = Math.min(4, (this.eased || 0) + 1), q = this.q; this.slowS = 0; if (n > 3 || this.set.q === 'low') return;
    if (n === 1) q.ssr = q.rays = 0;
    if (n === 2) { q.view = Math.min(q.view, 700); q.traffic = Math.round(q.traffic * .65); q.peds = Math.round(q.peds * .65); this.city.view = q.view; this.city.lx = null; }
  }
  // Keeps the frame rate up. Once a second it looks at the typical frame: too slow and the picture gets as much less sharp as
  // needed, straight away; at the floor, it goes down a quality level. If sharpness turns out not to matter, the processor is
  // the limit (go down a level) or the phone is holding 30 fps to save power (leave the picture alone).
  perf(ms) {
    if (ms > 250 || document.hidden || this.paused && !this.demo) { this.pf = null; return; }
    const pr = this.r.info.programs; if (pr.length !== this.prN && pr.length < 420) { this.prN = pr.length; for (const p of pr) if (!p.kept) { p.kept = 1; p.usedTimes++; } } // a shader once built is kept, or it would be built again for the next shop sign
    const F = this.pf ||= { n: [], t: 0, skip: 400 }; if (F.skip > 0) { F.skip -= ms; return; } F.n.push(ms); F.t += ms; if (F.t < 1000) return;
    const L = F.n.sort((a, b) => a - b), k = Math.max(1, Math.floor(L.length * .9)), ft = this.ft = L.slice(0, k).reduce((a, b) => a + b, 0) / k; F.n = []; F.t = 0; const fast = !this.cap60 && this.set.hz !== '60' && (this.hz = Math.min(this.hz || 99, L[Math.floor(L.length * .1)])) < 9.5, goal = fast ? 9.4 : 17.6;
    const at = sharp(innerWidth, innerHeight, this.q.px) * (this.gather ? this.share * 1.25 : 1), lo = Math.min(1, (this.set.q === 'low' ? LEAN ? .95 : .7 : this.eased > 2 ? .8 : 1) / at), D = this.drop; let s = this.scale || 1;
    const down = () => { this.drop = null; this.held = 0; if (!this.set.auto || !LEAN && this.set.q !== 'low') return this.ease(); /* on a computer never down to Low during play: that builds every shader again */ if (this.set.q !== 'low') { this.set.q = this.set.q === 'high' ? 'med' : 'low'; this.setQuality(this.set.q); } else if (!this.lite) { this.lite = 1; Object.assign(this.q, { view: 340, traffic: 9, peds: 6, parked: 3, range: 34, flakes: 900 }); this.city.view = 340; this.city.lx = null; this.sky.setShadowSize(34); } };
    if (ft > (this.held || 18.4)) {
      if (D && s <= D.s * .85 && ft > D.ft * .93 && ++D.n > 1) { if (this.cpu > 13) return down(); this.held = ft * 1.25; this.drop = null; s = 1; }
      else if (s > lo + .01) { this.drop ||= { ft, s, n: 0 }; if (this.upT && this.time - this.upT < 5) this.upW = Math.min(240, (this.upW || 12) * 2); s = Math.max(lo, s * Math.min(.94, Math.max(.7, Math.sqrt(17 / ft)))); }
      else if (ft > 24) return down();
      else if (ft > 19.5 && (this.slowS = (this.slowS || 0) + 1) > 2) { this.slowS = 0; this.ease(); }
    } else if (fast && LEAN && ft > 11.5 && s <= Math.max(lo, .72) + .01 && (this.lag = (this.lag || 0) + 1) > 5) { this.cap60 = 1; s = 1; this.held = 0; } // a phone that cannot keep 120 gets a steady 60 instead
    else if (fast && ft > 10.6 && s > Math.max(lo, .72)) { s = Math.max(lo, .72, s * .93); this.upT = this.time; }
    else if (ft < goal && s < 1 && this.time - (this.upT || 0) > (this.upW || 9)) { s = Math.min(1, s + .16); this.upT = this.time; this.drop = null; }
    // a new size means new memory for the whole picture: on the move only now and then (never upwards where the page's own picture has to change with it)
    if (s !== (this.scale || 1)) { const go = Math.hypot(this.focus?.vx || 0, this.focus?.vz || 0) > 7 && !this.demo; if (go && (s > (this.scale || 1) ? !this.comp || this.time - (this.resT ?? -99) < 15 : ft < 24 && this.time - (this.resT ?? -99) < (this.comp ? 4 : 12))) return; this.resT = this.time; this.scale = s; this.resize(); F.skip = 300; try { localStorage.gctrScale = JSON.stringify([this.set.q, Math.round(innerWidth * innerHeight / 1e5), +s.toFixed(2)]); } catch { /* private mode */ } }
  }
  cheats() { const A = this.dial, P = this.player, s = this.life.s; if (this.can('god')) P.hp = 100; if (this.can('fed')) { P.warm = s.hunger = s.energy = 100; } }
  social(dt) { if (this.demo || this.calls.real) return; this.nudgeT = (this.nudgeT ?? 40) - dt; if (this.nudgeT < 0) { this.nudgeT = rnd(130, 70); if (!this.talk && !this.police.stars) Math.random() < .35 ? this.friends.ring() : this.friends.nudge(); } }
  pin() { const w = this.waypoint, k = this.missions.marks[7], P = this.player; if (!w || Math.hypot(w.x - P.x, w.z - P.z) > 160) return; k.visible = true; k.position.set(w.x, 0, w.z); k.scale.set(1, 2.6, 1); }
  hinting(fn) { const H = this.hud, h = H.hint; let n = 0; H.hint = (...a) => { if (a.length) n = 1; h.apply(H, a); }; try { fn(); } finally { H.hint = h; } if (!n) H.hint(); } // the same function goes back every frame: wrapping it anew each time overflowed after a few minutes indoors
  indoorFrame(dt) { const I = this.inside; this.time += dt; this.sky.update(dt, this.player, this.cam, this.dial.stop); this.cheats(); this.act = null; this.walk(dt); this.hinting(() => I.update(dt)); this.crimes.tick(); this.multi.update(dt); if (this.talk) this.missions.talking(dt); if (this.inside) { this.indoorLight(); this.indoors(dt); if (this.life.s.jail) this.lifeui.jailHud(); } this.hud.tick(dt); this.sound(dt); if (!this.dying) this.life.tick(dt); this.fx.update(dt); this.steps.update(); this.camera(dt); }
  moment(id, detail) { this.audio.cue(id); this.director?.play(id, detail); }
  frame(dt) {
    dt = this.director.step(dt); if (this.phone?.el?.isConnected && !this.paused && (this.dying || this.talk && !this.phone.call)) this.phone.close();
    if (this.playing && !this.demo) (this.track ||= new Soundtrack(this)).update();
    { const rd = this.player.ride, c = this.player.car || rd, on = !!c && !!this.cockpit._on && !c.spec.open && !c.spec.twoWheeler && !this.demo && this.set.surr !== 'off'; this.audio.seat(on, c?.yaw, this.cockpit.head || 0, on && rd ? this.cockpit.rx : 0, on && rd ? this.cockpit.rz : 0); if (on && !this.surTold) { this.surTold = 1; this.hud.note({ gu: 'ગાડીનું 3D સરાઉન્ડ ચાલુ. હેડફોનમાં સૌથી સરસ લાગશે.', en: 'In-car 3D surround is on. Headphones give the full effect.' }); } }
    this.serve.update(dt); this.note(dt); this.cloud.tick(dt);
    // Menu input stays local. Keep receiving movement, including the driver's position for passengers.
    if (this.paused && !this.demo && this.multi.on && !this.tune.bay.on) this.multi.update(dt);
    this.calls.update(dt); const run = !this.paused || this.demo; if (run && this.inside) this.indoorFrame(dt); else if (run) { this.time += dt; const P = this.player; this.sky.update(this.demo ? dt * .25 : dt, this.focus, this.cam, this.dial.stop); this.skylife?.update(this.demo ? dt * .25 : dt); this.cheats(); this.city.melt(); if ((this.seaT = (this.seaT || 0) - dt) < 0) { this.seaT = 1; this.seasons(); } this.act = null; if (!this.demo) { this.rail.riding ? this.rail.drive(dt) : this.plane.on ? this.plane.drive(dt) : P.car ? this.driveMe(dt) : P.ride ? this.multi.riding(dt) : this.walk(dt); } else { this.me.group.position.set(P.x, 0, P.z); this.me.group.rotation.y = P.yaw; this.me.update(dt, { speed: 0, state: 'idle' }); } this.water?.update(dt); this.traffic.update(dt); if (!this.demo && !this.plane.on) this.edge.update(dt); if (P.car) { P.x = P.car.x; P.z = P.car.z; } this.peds.update(dt); this.fronts.update(dt); if (!this.demo) { this.police.update(dt); this.hinting(() => { if (this.plane.on) return this.plane.hints(); this.missions.update(dt); this.shops.update(); this.multi.hints(); this.uber.update(dt); this.tune.update(dt); this.thru.update(dt); this.airport.update(dt); this.showroom.update(dt); this.hosp.update(dt); this.rail.update(dt); this.downtown.update(); this.friends.update(dt); if (!this.race.on) { this.scenes.update(dt); this.social(dt); } this.survive(dt); this.pin(); this.navigate(dt); this.race.update(dt); }); this.hud.tick(dt); this.street(dt); this.sound(dt); if (!this.dying) this.life.tick(dt); } this.stalls.update(dt, this.time); this.pieces.update(dt, this.time, this.U.night.value); this.props.update(this.focus.x, this.focus.z, dt); this.glow(dt); this.tyres.update(dt); this.nights.update(dt); this.hustle.update(dt); this.gp.update(dt); this.neon.update(dt); this.kit.update(this.focus.x, this.focus.z, dt); this.glowf.update(dt); this.mist.update(dt, this.cam); this.meadow.update(this.focus.x, this.focus.z); this.fx.update(dt); this.wreck.update(dt); this.multi.update(dt); this.inv.update(dt); this.city.update(this.focus.x, this.focus.z, 1, this.player.vx, this.player.vz); const nv = this.U.night.value; if (Math.abs(nv - (this.nv ?? -1)) > .02) { this.nv = nv; this.city.night(nv); } this.entry.update(dt); this.steps.update(); this.snowTracks?.update(dt); this.camera(dt); this.lods(); this.ahead.update(dt); if (!this.demo) { const m = P.car || P, zm = P.car ? 150 + Math.abs(P.car.speed) * 6 : 105; this.miniT = (this.miniT || 0) - dt; const mv = Math.abs(m.x - (this._mx ?? 1e9)) + Math.abs(m.z - (this._mz ?? 1e9)), my = Math.abs(angd(this._my ?? 0, this.cy || 0)); if (this.miniT <= 0 || mv > 4 || my > .18 || this._mw !== this.police.stars || !this.miniArgs) { this.miniT = .06; this._mx = m.x; this._mz = m.z; this._my = this.cy || 0; this._mw = this.police.stars; const q = this.miniArgs = { x: m.x, z: m.z, yaw: this.cy, zoom: zm, route: this.route?.pts, blips: this.blips(), wanted: this.police.stars, t: this.time }; this.hud.mc && this.map.drawMini(this.hud.mc, q); } } }
    this.U.time.value = this.time; this.U.sunDir.value.copy(this.sky.sunDir);
    if (this.water && this.U.wake) {
      const wk = this.U.wake.value; let wi = 0;
      if (this.water.inWater && wi < 4) wk[wi++].set(this.player.x, this.player.z, this.water.swimming ? 0.9 : 0.65, 5.2);
      for (const c of this.water.cars.keys()) { if (wi >= 4) break; wk[wi++].set(c.x, c.z, 1.0, 4.4); }
      while (wi < 4) wk[wi++].set(0, 0, 0, 0);
    }
    this.bounce?.update(this, dt);
    if (this.tune.bay.on) return this.tune.bay.frame(dt);
    this.r.info.reset(); glass.depthWrite = !this.cockpit?._on; if (this.paused && !this.demo && this.idleF++ % 6) return; this.cam.updateMatrixWorld(); if (!this.inside) this.props.clutter?.showCars(); this.lights.update(dt); { const car = !this.demo && !this.inside ? this.player.car || this.player.ride : null, kmh = car ? Math.hypot(car.vx, car.vz) * 3.6 : 0, bSet = Math.min(1, Math.max(0, this.set.mblur ?? (LEAN ? .35 : .6))), d2 = Math.min(Math.max(dt || 0, 0), .05) || .016;
      // in the dark and in the rain the lights and the wet road stream past from town speed on
      const nk = this._bNight = this.inside ? 0 : Math.max(this.U.night.value, this.sky.w.rain * .75);
      this.blurAmt = (this.blurAmt || 0) + (((car && !this.talk) ? Math.pow(THREE.MathUtils.smoothstep(kmh, mixN(100, 35, nk), mixN(220, 135, nk)), 1.25) * bSet * (1 + 1.6 * nk) : 0) - (this.blurAmt || 0)) * (1 - Math.exp(-d2 * 3.5)); if (this.blurAmt < .003) this.blurAmt = 0;
      const tg = (car && !this.talk) ? 8 * THREE.MathUtils.smoothstep(kmh, 100, 220) : 0; this._fb = (this._fb || 0) + (tg - (this._fb || 0)) * (1 - Math.exp(-d2 * 3));
      if (this.fp && car) { this.cam.fov = Math.min(92, this.cam.fov + (this._fb - (this._lFB || 0)) + (1 - Math.exp(-d2 * 4)) * (this._lFB || 0)); this._lFB = this._fb; this.cam.updateProjectionMatrix(); } else this._lFB = 0;
      if (car && kmh > 200 && !this.talk && !this.fp) { const sk = THREE.MathUtils.smoothstep(kmh, 200, 260), t = this.time * 31; this.cam.position.y += Math.sin(t * 1.13) * .004 * sk; this.cam.position.x += Math.sin(t * .83) * .003 * sk; this.cam.rotateZ(Math.sin(t * .57) * .0006 * sk); }
      this._bCar = car; this._bOn = !!car && this.blurAmt > .012; }
    this.director.apply();
    Feed.frame(); matrices(this.scene, this.city.group, this.cam.position); { const sm = this.r.shadowMap, mvSp = this.player.car ? Math.abs(this.player.car.speed) : Math.hypot(this.player.vx || 0, this.player.vz || 0), step = this.U.night.value >= .6 || mvSp < 5 ? 3 : 2; const all = this.inside || this.demo || this.shDirty, wide = (this.shN = (this.shN || 0) + 1) % step === 0, K = this.sky.cascade; if (K.half) K.schedule(this.sky.sun, wide, all, mvSp); else this.sky.sun.shadow.autoUpdate = true; sm.autoUpdate = !!K.half || all || wide; this.shDirty = false; } // shadows: every 2nd frame (3rd at night or slow/on foot)
    carReflections(this);
    setEye(this.inside ? 0 : this.sky.u.uDark.value); if (this.inside) this.mist.none();
    if (this.comp) { const nb = this.inside ? 0 : this.U.night.value, sunVis = this.inside || this.water?.under ? 0 : this.sky.sunVisibility; this.cam.updateMatrixWorld(); { const sl = this.lights.shade; this.occ.setSun(this.sky.sunDir, sunVis, sl, sl && nb > .1 ? nb * sl.k * (1 - sunVis) : 0); } this.cinematic.setState({ air: .0009 + .0009 * this.sky.w.rain + Math.min(.004, this.sky.w.fog * .3) + .0008 * (this.sky.w.fall || 0), sunWorldDir: this.sky.sunDir, sunCol: this.sky.sun.color, sunVis, wet: this.U.wet.value, night: nb, inside: !!this.inside, ssrStrength: this.q.ssr ?? .8, rayStrength: this.q.rays ?? .8, rain: this.sky.w.rain, time: this.time, sky: this.scene.fog.color, skyK: this.scene.environmentIntensity * (.34 + .66 * this.U.snow.value) }); const dofT = (!this.inside && this.talk && !this.player.car) ? 1 : 0; this.dof = (this.dof || 0) + (dofT - (this.dof || 0)) * Math.min(1, dt * 5); this.grade.uniforms.uT.value = this.time % 7; this.grade.uniforms.uN.value = nb; this.grade.uniforms.uDof.value = this.dof; if (dofT) { const w = this.talk.person || this.player, c = this.cam.position; this.grade.uniforms.uFoc.value = Math.max(Math.hypot((w.x ?? this.player.x) - c.x, (w.z ?? this.player.z) - c.z), Math.hypot(this.player.x - c.x, this.player.z - c.z)); } this.grade.uniforms.uNear.value = this.cam.near; this.grade.uniforms.uFar.value = this.cam.far; this.grade.uniforms.uPx.value.set(1 / Math.max(1, this.r.inner * this.cam.aspect), 1 / Math.max(1, this.r.inner)); this.bloom.strength = .012 + nb * .056; this.bloom.threshold = 1.65 - nb * .54; // effects that would not show are left out: reflections need wet ground or night, sun rays need the sun in view, glow needs lights
      const cine = this.cinematic, sun = cine.sunFacing > .01 && sunVis > .02; cine.enabled = !this.inside && (this.U.wet.value > .08 || this.U.pool.value > .05 || nb > .1 || sun || !!this.water?.lake.seen); this.bloom.enabled = !!this.inside || nb > .06; this.bloom.strength = .02 + (this.inside ? 0 : nb * (.06 + .06 * this.sky.w.rain)); const bp = this.blur; this._lk = (this._lk ?? 1) + ((this.lookT > 1.2 ? .15 : 1) - (this._lk ?? 1)) * Math.min(1, dt * 10); bp.setBlur(this.blurAmt, this._bCar, !!this.fp, this.time, this._bNight || 0, dt, this._lk, this._bOn && this.set.q === 'high' && this.multi.driven(this.traffic.cars)); bp.enabled = this._bOn && bp.moves; this.occ.direct = !cine.enabled && !this.bloom.enabled && !bp.enabled; this.occ.needsSwap = !this.occ.direct;
      this.r.toneMappingExposure = this.inside ? .86 : this.sky.exposure; this.occ.night = nb; this.comp.render(dt); } else {
      this.r.toneMappingExposure = this.inside ? .8 : this.sky.exposure * .80;
      this.r.render(this.scene, this.cam); this.dropsCopy();
    } this.director.restore(); this.scene.matrixWorldAutoUpdate = true; }
  idleF = 0;
  // phones have no spare copy of the picture for the drops on the windscreen to bend, so one is taken straight off the screen
  dropsCopy() {
    if (!GLASS.want || LITE) return; GLASS.want = 0; const r = this.r, w = r.domElement.width, h = r.domElement.height; let t = this.dropT; if (t && (t.image.width !== w || t.image.height !== h)) { t.dispose(); t = null; }
    if (!t) { t = this.dropT = new THREE.FramebufferTexture(w, h); t.minFilter = t.magFilter = THREE.LinearFilter; this.dropN = 0; } if (this.dropN++ % 2 === 0) r.copyFramebufferToTexture(t); GLASS.uS.value = t; GLASS.uHas.value = 2; GLASS.uRes.value.set(w, h);
  }
  lods() { const C = this.cam.position, hi = this.set.q === 'high' ? 1.25 : this.set.q === 'med' ? 1 : .62; for (const c of this.traffic.cars) { const d = Math.hypot(c.x - C.x, c.z - C.z) / hi; if (c.dmg > .02) { if (c.v.group.userData.lod !== -1) { setLod(c.v.group, -1); c.v.group.userData.lod = -1; } } else setLod(c.v.group, c === this.player.car || d < 20 ? 0 : d < 48 ? 1 : d < 105 ? 2 : 3, [.05, .11, .24]); const sh = c === this.player.car || d < 52; if (c._sh !== sh) { c._sh = sh; const tr = c.v.group.traverse; if (tr) tr.call(c.v.group, o => { if (o.isMesh && o.userData.real && o.userData.k !== 'glass' && o.userData.k !== 'head' && o.userData.k !== 'tail' && o.userData.k !== 'chrome' && o.userData.k !== 'glare' && o.userData.k !== 'tips') o.castShadow = sh; }); } } for (const p of this.peds.list) setLod(p.c.group, p.dist / hi < 13 ? 0 : p.dist / hi < 34 ? 1 : 2, [.028, .06]); }
  street(dt) { this.sT = (this.sT || 0) - dt; if (this.sT > 0) return; this.sT = .6; const m = this.player.car || this.player, q = this.roads.near(m.x, m.z, e => e.n >= 0); this.hud.put('street', q && q.d < 30 && !this.talk ? this.M.names[q.e.n] : ''); }
  sound(dt) { const sp = this.audio.speaking, tk = sp || this.talk || this.talks.o || this.phone.call, ln = this.calls.c?.st === 'on'; this.audio.bed(sp ? .1 : tk ? .22 : ln ? .38 : this.hud.subT > 0 ? .5 : 1); this.tube.hold(!!tk || ln); const C = this.cam.position; this.audio.setListener(this.focus.x, this.focus.z, this.cy + Math.PI); this.auT = (this.auT || 0) - dt; if (this.auT < 0) { this.auT = .5; this.audio.ambience({ wind: .15 + this.sky.w.wind * .75, traffic: clamp(this.traffic.cars.length / 26, .1, .8), snow: this.sky.w.fall, rain: this.sky.w.rain, indoor: this.inside ? 1 : (c => c && !c.spec.open && !c.spec.twoWheeler ? .65 : 0)(this.player.car || this.player.ride) }); if (!this.talk && this.mood !== 'win') this.audioMood(this.police.stars ? 'chase' : 'calm'); } }
}
const HALLS = { mall: { gu: 'કોર્નવોલ સેન્ટર', en: 'Cornwall Centre' }, sasktel: { gu: 'SaskTel લોબી', en: 'SaskTel Lobby' }, airport: { gu: 'રેજાઈના એરપોર્ટ', en: 'Regina Airport' }, cabin: { gu: 'ગરબા એર', en: 'Garba Air' }, arrivals: { gu: 'આગમન', en: 'Arrivals' }, showroom: { gu: 'રાજા મોટર્સ', en: 'Raja Motors' }, hospital: { gu: 'હોસ્પિટલ', en: 'Hospital' } };
const FLOORING = { grip: 1, speed: 1, drag: 0, k: 'floor' }, PNX = { gu: 'રેજાઈનાની કોટડી', en: 'Regina holding cells' };
const mixN = THREE.MathUtils.lerp, V = new THREE.Vector3(), W3 = new THREE.Vector3(); $('c').addEventListener('webglcontextlost', () => gaveUp((G.set?.q || 'low') === 'low', 'આ ડિવાઇસમાં મેમરી ઓછી પડે છે. બીજી ઍપ અને ટૅબ બંધ કરીને ફરી ખોલ. · This device is short of memory. Close other apps and tabs, then try again.')); const G = new Game(); if (/^(localhost|127\.)/.test(location.hostname)) window.G = G; const askKey = () => Dials.mine().then(v => { const link = Dials.link; Dials.link = false; if (v) G.key = true; G.owns(); if (v && link) G.hud?.note(X('આ ડિવાઇસ હવે તારું. મેનૂમાં કંટ્રોલ ખૂલે છે.', 'This device is yours now. Open Control in the menu.'), 'ok'); }); askKey(); addEventListener('hashchange', askKey); addEventListener('gctr-stop', () => { G.frame = () => {}; G.audio?.rest('stop', true); }); G.init().catch(e => {
  console.error(e);
  const label = $('lt');
  if (!label) return;
  $('load').className = ''; // in front of the menu, if that is already up
  label.setAttribute('role', 'alert');
  label.textContent = e.message === 'map-load'
    ? 'નકશો લોડ થયો નથી. ઇન્ટરનેટ તપાસીને ફરી પ્રયાસ કરો. · The map didn’t load. Check your connection and try again.'
    : 'ગેમ શરૂ થઈ નથી. ફરી પ્રયાસ કરો. · The game couldn’t start. Try again.';
  const retry = document.createElement('button');
  retry.textContent = 'ફરી પ્રયાસ કરો · Try again';
  retry.onclick = () => location.reload();
  label.after(retry);
  retry.focus();
});
