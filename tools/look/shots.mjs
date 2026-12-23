import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';mkdirSync('shots',{recursive:true});
const b=await chromium.launch({args:['--mute-audio','--use-angle=metal','--ignore-gpu-blocklist']});
const cx=await b.newContext({viewport:{width:1280,height:720}});const p=await cx.newPage();const er=new Set();
p.on('console',m=>{if(['error','warning'].includes(m.type()))er.add(m.type()+': '+m.text().slice(0,900))});p.on('pageerror',e=>er.add('PE '+e.stack?.slice(0,600)));
await p.addInitScript(()=>{Object.defineProperty(window,'speechSynthesis',{value:undefined})});
await p.goto((process.env.U||'http://localhost:5302')+'/?q='+(process.env.Q||'high'));await p.waitForSelector('.sheet.main',{timeout:120000});await p.waitForTimeout(500);await p.click('.menu .go');await p.waitForTimeout(1500);
const T=process.argv[2]||'a',only=process.argv[3]?.split(',');await p.evaluate(()=>{G.adm.god=true;G.adm.stop=true;document.body.insertAdjacentHTML('beforeend','<style>#ui>*,#ui{opacity:0!important}</style>')});
const S=[['stall',0,10.6,'clear'],['down',[0,0,.12],14,'clear'],['house',[-1500,900,.35],15.6,'clear'],['shops',[-700,300,.5],12,'flurries'],['golden',[300,-1200,.15],16.6,'clear'],['night',[0,0,.12],20.5,'clear']];
for(const [n,at,t,w] of S){if(only&&!only.includes(n))continue;await p.evaluate(([at,t,w])=>{G.adm.stop=true;G.stopT=t;G.sky.time=t;G.sky.set(w,true);G.sky.envT=0;G.sky.apply(0,G.player,true);const P=G.player;if(at){const q=G.roads.near(at[0],at[1],e=>e.c<=3,4),dx=q.e.p[2]-q.e.p[0],dz=q.e.p[3]-q.e.p[1],l=Math.hypot(dx,dz);P.x=q.x+dz/l*(q.e.w/2+1.4);P.z=q.z-dx/l*(q.e.w/2+1.4);P.y=0;P.yaw=G.cy=Math.atan2(dx,dz)+at[2];}else{P.yaw+=.5;G.cy=P.yaw}G.cp=.03;P.vx=P.vz=0},[at,t,w]);await p.waitForTimeout(3500);await p.screenshot({path:`shots/r_${T}_${n}.jpg`,quality:88,type:'jpeg'})}
console.log(await p.evaluate(async()=>{let n=0,t0=performance.now();await new Promise(r=>{const f=()=>{n++;performance.now()-t0<2500?requestAnimationFrame(f):r()};f()});return Math.round(n/2.5)+' fps '+G.r.info.render.triangles+' tris '+G.r.info.render.calls+' calls'}));console.log([...er].slice(0,8).join('\n'));await b.close();
