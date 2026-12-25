// Raw car -> interior triangles in eye space, used by build_trio.mjs for the GT-R.
import { NodeIO, ALL_EXTENSIONS, sharp } from './cab_kit.mjs';
const S=process.env.CAB_SCRATCH||'/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad';
const CF={gtr:{len:4.71,eye:[.41,1.15,-.17],drop:/lambert1|bottomBumpers|chrome_light|aluminium_engine|stop_red|wheel|tire|RedLights|WhiteLight|Redight|side_light|Default_Material|symbol|Material_246/},
 c7:{len:4.493,eye:[.36,.97,-.22],drop:/License|Shadow|Headlight|Blinker|Tail_|Daylight|TireMaterial|Lug|Brake|Exhaust|Undercarriage|Spoiler|Side_Ref|Emblem|^material$|Windows/},
 ghost:{len:5.546,eye:[.41,1.27,.06],drop:/wheel|rim_|brake|light|tail|headlight/i}};
// triangles of the raw car in eye space (metres, +x left, +z nose)
export async function load(id){const c=CF[id];const d=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(`${S}/gt/raw/${id}.glb`);
 const prims=[];const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(const n of d.getRoot().listNodes()){const me=n.getMesh();if(!me)continue;const M=n.getWorldMatrix();
  for(const p of me.listPrimitives()){const P=p.getAttribute('POSITION'),I=p.getIndices(),U=p.getAttribute('TEXCOORD_0'),m=p.getMaterial(),mn=m?.getName()||'';if(/License|Shadow/.test(mn))continue;
   const pos=[],e=[];for(let i=0;i<P.getCount();i++){P.getElement(i,e);const v=[0,1,2].map(a=>M[a]*e[0]+M[4+a]*e[1]+M[8+a]*e[2]+M[12+a]);pos.push(v);for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],v[a]);hi[a]=Math.max(hi[a],v[a]);}}
   prims.push({mn,m,pos,uv:U?Array.from({length:U.getCount()},(_,i)=>U.getElement(i,[])):null,ix:I?Array.from(I.getArray()):pos.map((_,i)=>i),node:n.getName()});}}
 const s=c.len/(hi[2]-lo[2]),cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2;
 for(const q of prims)for(const v of q.pos){v[0]=(v[0]-cx)*s-c.eye[0];v[1]=(v[1]-lo[1])*s-c.eye[1];v[2]=(v[2]-cz)*s-c.eye[2];}
 const out=[];for(const q of prims){if(c.drop.test(q.mn))continue;
  let col=q.m.getBaseColorFactor().slice(0,3);const t=q.m.getBaseColorTexture();
  if(t){const st=await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({resolveWithObject:true});q.img=st;
   const acc=[0,0,0];let n=0;for(let i=0;i<q.uv.length;i+=Math.max(1,q.uv.length>>8)){const u=q.uv[i],w=st.info.width,h=st.info.height;const x=(((u[0]%1)+1)%1*w)|0,y=(((u[1]%1)+1)%1*h)|0,o=(y*w+x)*st.info.channels;for(let a=0;a<3;a++)acc[a]+=st.data[o+a];n++;}
   col=acc.map((v,a)=>(v/n/255)**2.2*col[a]);}
  const ix=[];for(let i=0;i<q.ix.length;i+=3){const t3=[q.ix[i],q.ix[i+1],q.ix[i+2]];const g=[0,1,2].map(a=>(q.pos[t3[0]][a]+q.pos[t3[1]][a]+q.pos[t3[2]][a])/3);
   if(g[0]<-1.25||g[0]>.52||g[1]<-1.1||g[1]>.42||g[2]<-.9||g[2]>1.25)continue;ix.push(...t3);}
  if(ix.length)out.push({...q,ix,col});}
 return out;}
