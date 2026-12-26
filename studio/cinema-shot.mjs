import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const timing = process.argv.includes('--timing');
const out = 'shots/studio/cinema' + (timing ? '-timing' : '');
mkdirSync(out,{recursive:true});
const server = await createServer({server:{host:'127.0.0.1',port:5194},logLevel:'error'});
let browser;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({headless:true,args:['--mute-audio','--ignore-gpu-blocklist','--use-angle=metal']});
  if (!timing && !process.argv.includes('--shots')) {
    const page = await browser.newPage();
    await page.goto(url+'src/audio.js');
    const states = await page.evaluate(async()=>['calm','chase','win',...Object.keys((await import('/src/score.js')).movements)]);
    const levels = {};
    for (const id of states) {
      const {data,peak,rms,clips} = await page.evaluate(async id=>{
        const {renderOffline} = await import('/src/audio.js');
        const b = await renderOffline('score',id,{seconds:12,sampleRate:24000});
        let sum=0,peak=0,clips=0,data='';
        const a = new Int16Array(b.length*2);
        for(let c=0;c<2;c++) b.getChannelData(c).forEach((x,i)=>{
          peak=Math.max(peak,Math.abs(x)); sum+=x*x; clips+=Math.abs(x)>=1;
          a[i*2+c]=32767*Math.min(1,Math.max(-1,x));
        });
        const bytes = new Uint8Array(a.buffer);
        for(let i=0;i<bytes.length;i+=16384) data+=String.fromCharCode(...bytes.subarray(i,i+16384));
        return {data:btoa(data),peak,rms:20*Math.log10(Math.sqrt(sum/a.length)),clips};
      },id);
      const pcm=Buffer.from(data,'base64'), h=Buffer.alloc(44);
      h.write('RIFF'); h.writeUInt32LE(36+pcm.length,4); h.write('WAVEfmt ',8);
      h.writeUInt32LE(16,16); h.writeUInt16LE(1,20); h.writeUInt16LE(2,22);
      h.writeUInt32LE(24000,24); h.writeUInt32LE(96000,28); h.writeUInt16LE(4,32);
      h.writeUInt16LE(16,34); h.write('data',36); h.writeUInt32LE(pcm.length,40);
      writeFileSync(out+'/'+id+'.wav',Buffer.concat([h,pcm]));
      console.log(id,levels[id]={peak,rms,clips});
      if (!peak || clips || rms < -60) throw Error(id);
    }
    writeFileSync(out+'/levels.json',JSON.stringify(levels,null,2)); await page.close();
  }
  if (!process.argv.includes("--audio")) { await capture("high",1280,720); await capture("low",844,390); }
} finally { await browser?.close(); await server.close(); }

async function capture(q,width,height) {
  const page=await browser.newPage({viewport:{width,height},isMobile:q==='low',hasTouch:q==='low'});
  const errors=[], report={};
  page.on('pageerror',e=>{ errors.push(e.stack); console.error(e.message); });
  page.on('console',m=>{ if (/^audio |Score instruments/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(()=>{
    let seed=711; Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
    Object.defineProperty(window,'speechSynthesis',{value:undefined});
  });
  const save=()=>writeFileSync(out+'/'+q+'.json',JSON.stringify({report,errors},null,2));
  try {
    await page.goto(server.resolvedUrls.local[0]+'?q='+q);
    await page.waitForSelector('.sheet.main',{timeout:180000});
    await page.click('.menu .go');
    await page.click('[data-a="play"]',{timeout:4000}).catch(()=>{});
    await page.waitForFunction(()=>G.playing && !G.demo && !G.paused,null,{timeout:60000});
    await page.waitForTimeout(2500);
    await page.evaluate(()=>{
      G.set.lang='both'; G.set.auto=false; G.dial.god=true; G.dial.stop=true;
      G.sky.time=14; G.sky.set('clear',true); G.save.cash=500000;
      G.hud.toast.hidden=true;
      window.stats={};
      const D=G.director, frame=G.frame;
      let dt=0,last=0;
      const gl=G.r.getContext();
      const builds={createProgram:0,createFramebuffer:0};
      for(const k of Object.keys(builds)) {
        const fn=gl[k].bind(gl);
        gl[k]=(...args)=>{ builds[k]++; return fn(...args); };
      }
      for(const key of ['play','apply','step','restore']) {
        const fn=D[key];
        D[key]=function(...args) {
          const t=performance.now(),v=fn.apply(this,args);
          dt+=performance.now()-t; return v;
        };
      }
      G.frame=function(...args) {
        const t=performance.now(),before=D.shot;
        frame.apply(this,args);
        const s=D.shot||before;
        if (s) {
          const m=stats[s.id] ||= {frame:0,raf:0,director:0,frames:0,programs:0,targets:0};
          m.programs+=builds.createProgram; m.targets+=builds.createFramebuffer;
          m.frame=Math.max(m.frame,performance.now()-t);
          m.director=Math.max(m.director,dt);
          if(last) m.raf=Math.max(m.raf,t-last);
          m.frames++;
        }
        last=t; dt=builds.createProgram=builds.createFramebuffer=0;
      };
    });
    const snap=async(id,trigger)=>{
      if(trigger) await page.evaluate(trigger);
      await page.waitForFunction(id=>G.director.shot?.id===id,id,{timeout:8500});
      if (!timing) for (const n of [1,2]) {
        await page.waitForFunction(n=>{
          const s=G.director.shot;
          return !s || performance.now()-s.start >= s.duration*(n===1?245:725);
        },n);
        await page.screenshot({path:out+'/'+q+'-'+id+n+'.jpg',type:'jpeg',quality:84});
      }
      await page.waitForFunction(id=>G.director.shot?.id!==id,id,{timeout:5500});
      report[id]=await page.evaluate(id=>stats[id],id);
      save(); console.log(q,id,report[id]);
    };
    // Exercise the real director in isolation so a failed invariant cannot
    // change a save or put the test browser in an actual multiplayer room.
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>G.director.motion.matches);
    await page.evaluate(()=>{
      G.director.play('wanted');
      if(G.director.shot) throw Error('reduced motion');
    });
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.waitForFunction(()=>!G.director.motion.matches);
    await page.evaluate(()=>{
      const D=G.director, C=G.cam;
      const assert=(ok,name)=>{if(!ok) throw Error(name);};
      try {
        for(const key of ['wheel','pointerdown','keydown']) {
          D.play('wanted');
          window.dispatchEvent(new Event(key));
          assert(!D.shot && D.el.hidden,key);
        }
        D.play('grid'); window.dispatchEvent(new Event('wheel'));
        assert(!D.pending,'queued cut');
        D.G=Object.assign(Object.create(G),{multi:{on:true}});
        D.play('win'); D.shot.start-=500;
        assert(D.step(.016)===.016,'multiplayer time');
        const pos=C.position.clone(),rot=C.quaternion.clone(),fov=C.fov;
        D.apply(); D.restore();
        assert(pos.equals(C.position)&&rot.equals(C.quaternion)&&fov===C.fov,'camera restore');
        D.G=Object.assign(Object.create(G),{player:{car:{vx:21,vz:0,y:0}}});
        D.play('finish'); D.shot.start-=500;
        assert(D.step(.016)===.016,'driving time');
        D.apply();
        assert(pos.equals(C.position)&&rot.equals(C.quaternion),'steering view');
      } finally { D.restore(); D.stop(); D.G=G; }
    });
    await page.waitForTimeout(6500);
    await snap('start',()=>G.missions.start({id:'cinema',gu:'શહેરની સફર',en:'City run',intro:[],outro:[],giver:'jigo',placeAt:'station',reward:500,steps:[{type:'goto',place:'warehouse'}]}));
    await snap('passed',()=>G.missions.pass());
    await snap('wanted',()=>G.police.set(1));
    await page.evaluate(()=>{G.police.clear(); const p=G.shops.find('Khajano Vault Co.'); G.player.x=p.x; G.player.z=p.z; G.city.update(p.x,p.z,4);});
    await page.waitForTimeout(1600);
    await snap('arrival',()=>G.crimes.joinPlan('loud'));
    await page.evaluate(()=>G.enterNow('vault',G.shops.find('Khajano Vault Co.')));
    await page.waitForTimeout(800);
    await snap('alarm',()=>{G.player.x=9005; G.player.z=8998.2; G.player.yaw=Math.PI/2; G.police.set(3);});
    await snap('vault',()=>{G.crimes.free=G.time+1; void G.crimes.vault(G.inside);});
    await snap('getaway',()=>{G.inside.lift(0); G.leaveNow(); G.getIn(G.deliverCar('m5'));});
    await snap('escaped',()=>G.police.clear());
    await snap('jump',()=>{
      const c=G.player.car;
      G.dial.jump=6; c.vx=20*Math.sin(c.yaw); c.vz=20*Math.cos(c.yaw);
      G.director.bank(c,'road',.01); G.director.bank(c,'snow',.01);
    });
    await snap('keys',()=>{ G.exit(true); G.dial.jump=1; G.showroom.completePurchase('m5','#e0e0e0',{net:50000}); });
    await snap('grid',()=>G.race.start('loop'));
    await snap('go');
    await snap('finish',()=>{const r=G.race.on;
      const c=r.me.c; c.vx=22*Math.sin(c.yaw); c.vz=22*Math.cos(c.yaw);
      r.me.i=r.L.o.length-3; r.me.d=r.L.len-5;});
    await snap('win',()=>{const r=G.race.on; G.race.finish(r.me); G.race.won();});
    await page.evaluate(()=>G.race.start('loop'));
    await page.waitForFunction(()=>G.race.on?.t>.5);
    await snap('lose',()=>{const r=G.race.on;G.race.finish(r.all.find(o=>o!==r.me));r.t+=.5;G.race.finish(r.me);G.race.won();});
    await snap('wasted',()=>{void G.whiteout({gu:'ખેલ ખતમ',en:'Wasted'},{gu:'',en:''},'station',0);});
    await page.waitForFunction(()=>!G.dying);
    await snap('busted',()=>G.busted(true));
  } catch(e) {
    console.error(await page.evaluate(()=>({shot:window.G?.director?.shot?.id,state:window.G?.audio?.musicStateName,body:document.body.innerText.slice(0,260)})).catch(()=>null));
    throw e;
  } finally { save(); await page.close(); }
}
