import { CatmullRomCurve3, Vector3, Quaternion, MathUtils } from 'three';
import { OX, OZ } from './inside.js';
import './cinema.css';

// Camera rails in subject space, metres right, up and forward. Built at boot.
const rail = (...points) => new CatmullRomCurve3(points.map(p => new Vector3(...p)));
const orbit = rail([-4.6,1.9,5.6],[-1,1.05,6.4],[2.8,.88,5.9],[5.5,1.25,3.6]);
const track = rail([5.8,.8,3],[6,1,-1],[4.8,1.6,-4],[1,2,-6]);
const shots = {
  arrival:[2.65,'ખજાનો વૉલ્ટ','Khajano Vault',rail([-6,5.25,10],[-3,4.2,9],[1,3.45,8])],
  vault:[2.1,'તિજોરી ખૂલી','Vault open',rail([-2.3,1.15,2.4],[-2.6,1.45,2.1],[-2.9,1.8,1.7])],
  alarm:[1.25,'એલાર્મ વાગ્યું','Alarm tripped'],
  getaway:[1.85,'ભાગો!','Getaway',track],
  escaped:[3.2,'ખજાનો આપણો!','The haul is ours!',orbit,.47],
  grid:[1.25,'રેસ માટે તૈયાર','On the grid',rail([-3,6.8,-13],[0,4.9,-10],[2,2.2,-6.5])],
  go:[1.2], finish:[1.5,null,null,null,.62],
  win:[2.8,'પહેલો નંબર!','Victory',orbit,.58],
  lose:[2.6,'અંતિમ ક્રમ','Finished',orbit,.65],
  wanted:[1.3,'પોલીસ પાછળ છે','Wanted'],
  busted:[1.85,'પકડાઈ ગયો','Busted',rail([3,1,3],[2,2,3],[.4,5,2]),.54],
  wasted:[1.85,'ખેલ ખતમ','Wasted',rail([-2,1,2],[-1,3,2],[1,6,1]),.45],
  jump:[1.65,null,null,rail([2,1,-6],[4,.6,-4],[4,1,-4],[2,1.7,-6]),.56],
  keys:[3.5,'નવી ગાડી','Keys in hand',orbit],
  start:[2.4,'મિશન શરૂ','Mission started'], passed:[2.6,'મિશન પૂરું','Mission passed']
};
const smooth = MathUtils.smoothstep;
const moving = G => {
  const c = G.player.car || G.player.ride;
  return c && Math.hypot(c.vx,c.vz)>12;
};
const money = new Intl.NumberFormat('en-CA');
const heading = new Vector3(0,1,0);
export class Director {
  constructor(G) {
    this.G = G;
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.pos = new Vector3(); this.rot = new Quaternion();
    this.offset = new Vector3(); this.target = new Vector3();
    const el = this.el = document.createElement('div');
    el.className = 'film'; el.hidden = true; el.setAttribute('aria-hidden','true');
    el.innerHTML = '<i></i><i></i><div></div><section><strong class="u-xl"></strong><span class="u-md"></span><b class="u-lg u-num"></b></section>';
    document.body.append(el);
    [this.top,this.bottom,this.pulse,this.card] = el.children;
    [this.title,this.sub,this.amount] = this.card.children;
    const skip = () => this.stop();
    for (const event of ['keydown','keyup','pointerdown','wheel'])
      addEventListener(event,skip,{capture:true,passive:true});
    addEventListener('pointermove',e=>{
      if (e.buttons || document.pointerLockElement) skip();
    },true);
    this.motion.addEventListener('change',skip);
  }
  stop() {
    this.pending = null;
    if (!this.shot) return;
    if (this.shot.id==='vault') this.unlock(this.shot.room,2);
    this.G.sky.holdReflections = false;
    this.shot = null; this.el.hidden = true;
    document.body.classList.remove('filming','rolling','on-grid');
  }
  unlock(room,t) {
    if (!room?.wheel) return;
    room.wheel.rotation.x = -Math.PI*1.5*smooth(t,0,.7);
    room.door.rotation.y = -1.37*smooth(t,.64,1.86);
  }
  play(id, detail) {
    const G = this.G, shot = shots[id];
    if (!shot || G.dying && id!=='busted' && id!=='wasted') return;
    this.stop();
    if (id==='vault') this.unlock(G.inside,2);
    if (this.motion.matches || G.set.cinema === 'off' || G.demo) return;
    // The dealership and grid relocate the player under a fade. Allow the
    // destination to render before cutting to it. Input cancels the cut too.
    if (id==='keys' || id==='grid' || id==='getaway') {
      const delay = id==='grid' ? 320 : 180;
      this.pending = {id,detail,room:G.inside,at:performance.now()+delay};
      return;
    }
    this.begin(id,detail);
  }
  begin(id,detail) {
    const G=this.G, [duration,gu,en] = shots[id], lang = G.hud.lang();
    this.shot = {id, detail, duration, start:performance.now(), room:G.inside, rolling:!!moving(G)};
    this.title.textContent = (lang==='en' ? en : gu) || '';
    if (id==='passed' && detail?.reward) this.title.textContent += '  +$'+money.format(detail.reward);
    this.sub.textContent = lang==='both' && en ? en : '';
    this.amount.textContent = id==='lose' ? '#'+detail : id==='start' || id==='passed' ? detail?.[lang==='en'?'en':'gu'] || '' : '';
    // Keep the current environment map through this cut. A scheduled
    // reflection refresh would allocate another cube target during playback.
    G.sky.holdReflections = true;
    this.el.hidden = false;
    if (gu) document.body.classList.add(this.shot.rolling ? 'rolling' : 'filming');
    if (id==='grid') document.body.classList.add('on-grid');
    this.pulse.style.background = id==='alarm' ? 'var(--bad)' : 'var(--t0)';
    this.paint(0);
  }
  paint(t) {
    const {duration,id,detail} = this.shot;
    if (id==='vault') this.unlock(this.shot.room,t);
    const a = smooth(Math.min(t,duration-t),0,.18);
    const bars = this.shot.rolling || id==='go' || id==='finish' ? 0 : a;
    this.top.style.transform = 'translateY('+((bars-1)*100)+'%)';
    this.bottom.style.transform = 'translateY('+((1-bars)*100)+'%)';
    this.card.style.opacity = a;
    this.card.style.transform = 'translateY('+((1-a)*16)+'px)';
    this.pulse.style.opacity = id==='alarm' ? .32*Math.exp(-3*t)*(1+Math.sin(17*t)) : id==='vault' ? .24*Math.exp(-10*t) : 0;
    if (id==='escaped') {
      const value = Math.round(detail*smooth(t,0,1.85));
      if (value!==this.value) this.amount.textContent = '+$'+money.format(value);
      this.value = value;
    } else this.value = null;
  }
  // The road model is planar. In jump-height cheat mode, animate the body
  // over snowbanks locally without changing collision, traction or network poses.
  bank(car, surface, dt) {
    const G = this.G;
    if (this.motion.matches || G.set.cinema==='off' || G.multi.on) {
      if (this.hop) this.hop.car.hopHeight=0;
      this.road=this.hop=null;
      return;
    }
    if (surface==='snow' && this.road===car && car.speed>19 && G.dial.jump>1 &&
        !this.hop && !G.fp && !G.race.on && !G.missions.cur && !G.life.s.heist) {
      this.hop = { car, t:0, v:Math.min(7,3*Math.sqrt(G.dial.jump)) };
    }
    this.road = surface==='road' ? car : null;
    if (!this.hop) return;
    const h = this.hop;
    h.t += dt;
    car.hopHeight = Math.max(0,h.t*(h.v-4.905*h.t));
    if (!car.hopHeight) this.hop = null;
  }
  // Run before simulation. Real time drives the shot and only shrinks the existing bounded dt.
  step(dt) {
    const G = this.G, car = G.player.car;
    if (this.hop && this.hop.car!==car) { this.hop.car.hopHeight=0; this.hop=null; }
    const air = car && car.y+(car.hopHeight||0)>1;
    if (air && !this.air && !G.paused && !this.shot && !this.pending) this.play('jump');
    this.air = air;
    const pending=this.pending;
    // The showroom polls proximity every 400 ms. Keep the real facade
    // in frame from the first cut, with a deadline if delivery moved away.
    const loading = pending?.id==='keys' && !G.showroom.front && performance.now()<pending.at+400;
    if (pending && !loading && performance.now()>=pending.at) {
      this.pending=null;
      if (pending.room===G.inside && !G.paused && !G.demo && G.set.cinema!=='off' &&
          (pending.id!=='grid' || G.race.on?.hold) && (pending.id!=='keys' || !pending.detail.gone))
        this.begin(pending.id,pending.detail);
    }
    if (!this.shot) return dt;
    const {id,start,duration,room} = this.shot, t = (performance.now()-start)/1000;
    if ((!this.shot.rolling && moving(G)) || t>=duration || G.set.cinema==='off' || G.demo || room!==G.inside || G.paused && !G.crimes.busy) {
      this.stop(); return dt;
    }
    this.paint(t);
    const blend = smooth(Math.min(t,duration-t),0,.23);
    return this.shot.rolling || G.multi.on || G.race.on?.mates ? dt : dt*(1- blend*(1-(shots[id][4] || 1)));
  }
  // Modify the live camera for this render only. No feedback into follow springs or controls.
  apply() {
    if (!this.shot) return;
    const G = this.G, C = G.cam, {id,duration,detail} = this.shot;
    const car = G.player.car || G.player.ride;
    if (G.fp || G.plane.on || G.rail?.riding) return;
    const t = (performance.now()-this.shot.start)/1000, u = smooth(t,0,duration);
    const a = smooth(Math.min(t,duration-t),0,.21);
    this.pos.copy(C.position); this.rot.copy(C.quaternion); this.fov = C.fov;
    let zoom = -6, shake = 0;
    const path = shots[id][3];
    if (this.shot.rolling || moving(G)) {
      // Keep the road, controls and race clock live through the line.
      zoom = id==='finish' ? -7 : id==='jump' ? 6 : -3;
    } else if (path && (!G.inside || id==='vault')) {
      const p = id==='keys' ? detail : car || G.player;
      const height = (p.y||0)+(p.hopHeight||0);
      const q = this.target.set(p.x,height+(p.spec ? .82 : 1.14),p.z);
      let yaw = p.yaw;
      if (id==='vault') { q.set(OX+6.1-.48*u,1.35,OZ-1.8); yaw=0; }
      if (id==='arrival' && detail) {
        yaw = detail.yaw;
        q.set(detail.x,Math.max(2,detail.sy*.8),detail.z);
      }
      const off = path.getPoint(u,this.offset).applyAxisAngle(heading,yaw);
      const r = Math.hypot(off.x,off.z);
      if (!G.inside && r>.1) {
        const d = G.walls.ray(q.x,q.z,off.x/r,off.z/r,r+.4);
        if (d<r+.35) { const k = Math.max(.12,(d-.35)/r); off.x*=k; off.z*=k; off.y+=2*(1-k); }
      }
      off.x+=q.x; off.z+=q.z; off.y+=id==='arrival' ? 0 : height;
      if (p.spec && (id==='wasted' || id==='busted')) {
        off.y+=2;
        off.x+=1.6*Math.sin(yaw); off.z+=1.6*Math.cos(yaw);
      }
      C.position.copy(off); C.lookAt(q);
      C.rotateY(.105);
      zoom = id==='grid' ? 6 : id==='vault' ? -4 : -7*u;
    } else if (id==='wanted') { C.rotateY(.22*Math.sin(t*6)*Math.exp(-2*t)*a); zoom=-11; }
    else if (id==='alarm' || id==='go') { zoom = (id==='alarm' ? -25 : 18)*Math.exp(-2*t); shake=.018*Math.exp(-2*t); }
    C.rotateZ(shake*Math.sin(35*t)*a);
    C.fov = MathUtils.clamp(C.fov+zoom*a,32,95); C.updateProjectionMatrix(); C.updateMatrixWorld();
  }
  restore() {
    if (this.fov===undefined) return;
    const C = this.G.cam;
    C.position.copy(this.pos); C.quaternion.copy(this.rot); C.fov=this.fov;
    C.updateProjectionMatrix(); C.updateMatrixWorld(); this.fov=undefined;
  }
}
