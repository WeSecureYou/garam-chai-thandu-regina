import {writeFileSync} from 'fs';
const R='../../src/';
const T=await import(R+'talkdata.js'),S=await import(R+'story.js'),L=await import(R+'lifedata.js');
const out=new Map();const isL=o=>o&&typeof o.gu==='string'&&typeof o.en==='string';
const add=(p,sp,l)=>{if(!isL(l))return;const o=out.get(l.gu);if(!o||o.p>p)out.set(l.gu,{p,sp,gu:l.gu})};
const deep=(p,sp,o)=>{if(!o||typeof o!=='object')return;if(isL(o))add(p,sp,o);for(const k in o)deep(p,sp,o[k])};
const G={champakmasi:'f',hetal:'f'};const cast=l=>add(1,(G[l.who]||'m')+':'+l.who,l);
S.MISSIONS.forEach((m,i)=>{for(const l of [...m.intro,...(m.outro||[]),...m.steps.flatMap(s=>s.lines||[])]) {cast(l); if(i<4&&l.gu)out.get(l.gu).p=0;}});
const nodes=(p,sp,N)=>{for(const n of Object.values(N)){add(p,sp,n.say);for(const a of n.a){add(p+.5,sp,a.reply);add(5,'m:jigo',a.t)}}};
const GEN={hockey_mom:'f',caregiver:'f',baker:'f',nurse:'f',barista:'f',jogger:'f',realtor:'f'};
for(const c of T.CONVOS){const g=(GEN[c.id]||'m')+':'+c.id;for(const k of ['hi','liked','hated'])add(1,g,c[k]);nodes(2,g,c.nodes)}
for(const id in T.ROOMIE){const r=T.ROOMIE[id],g='m:'+id;for(const k of ['pickup','video','cold','bye'])deep(1,g,r[k]);deep(1.5,g,r.at);for(const t of r.talks)nodes(2,g,t.nodes)}
const SG={aunty_groceries:'f'};for(const s of T.SCENES){const g=(SG[s.id]||'m')+':sc';add(1.5,g,s.say);for(const a of s.a){add(2.5,g,a.reply);add(5,'m:jigo',a.t)}}
S.PED_LINES.forEach((l,i)=>add(1,(i%2?'f':'m')+':ped'+i%5,l));for(const k in S.VENDOR_LINES)S.VENDOR_LINES[k].forEach(l=>add(1,k==='chai'?'f:champakmasi':'m:v'+k,l));
for(const [n,p] of [['DRIVER_RAGE',1.2],['POLICE_LINES',1.2],['COLD_LINES',1.2],['PASSENGER_LINES',2]])S[n].forEach((l,i)=>add(p,'m:'+n+i%4,l));
for(const n of ['SHOP_LINES','ROBBED_LINES'])L[n].forEach((l,i)=>add(2,'m:'+n+i%3,l));deep(3,'m:crew',L.CREW);
for(const j of L.JOBS)for(const q of j.questions||[])add(3,'f:hr',q.q);
const A=[...out.values()].sort((a,b)=>a.p-b.p);const c={};for(const a of A)c[a.p]=[(c[a.p]?.[0]||0)+1,(c[a.p]?.[1]||0)+a.gu.length];console.log(c);
const J=A.map(a=>a.gu).join('\n');const cnt=r=>{const m={};for(const x of J.match(r)||[])m[x]=(m[x]||0)+1;return JSON.stringify(m)};console.log(cnt(/[\d૦-૯][\d૦-૯.,:]*[%]?/g));console.log(cnt(/[A-Za-z]+/g));console.log(cnt(/[^\p{L}\p{M}\p{N}\s.,!?]/gu));console.log((J.match(/.{0,14}[\d૦-૯].{0,12}/g)||[]).slice(0,400).join(' / '));
writeFileSync('work.json',JSON.stringify(A));
