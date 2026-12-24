# -*- coding: utf-8 -*-
# raw wav -> even loudness, no silence at the ends, mono mp3 + index.json (length in tenths of a second)
import json,os,sys,subprocess,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from norm import key
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
def do(a):
    k=key(a['gu']);f=f'raw/{k}.wav'
    if a.get('her'):f=f'rawf/{k}.wav';k='f_'+k
    o=f'{OUT}/{k}.mp3'
    if not os.path.exists(f):return None
    x,sr=sf.read(f)
    if x.ndim>1:x=x.mean(1)
    h=sr//100;n=len(x)//h;r=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1));m=np.percentile(r,95)
    if m<.003:print('silent',k,a['gu']);return None
    on=np.where(r>m*.03)[0];s=max(0,on[0]-3);e=min(n,on[-1]+9);y=x[s*h:e*h];r2=np.sqrt((y**2).mean());y=y*(.115/r2);pk=abs(y).max()
    if pk>.95:y=np.tanh(y)*.95/np.tanh(pk) if pk<1.6 else y*.95/pk
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','40k','-map_metadata','-1',o],input=y.astype('<f4').tobytes(),check=True)
    return k,round(len(y)/sr*10)
A=json.load(open('work.json'));A+=[{**a,'her':1} for a in A if a['sp'].endswith(':jigo')]
with ThreadPoolExecutor(4) as ex:R=dict(x for x in ex.map(do,A) if x)
json.dump(R,open(f'{OUT}/index.json','w'),separators=(',',':'));print(len(R),'clips',round(sum(R.values())/600),'min',sum(os.path.getsize(f'{OUT}/{k}.mp3') for k in R)//1024,'KB of',len({key(a['gu']) for a in A}))
