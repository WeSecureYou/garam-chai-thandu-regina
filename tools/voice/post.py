# -*- coding: utf-8 -*-
# raw wav -> tidy mono mp3 + index; pitch per speaker keeps people apart
import json,os,sys,subprocess,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from norm import key
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);bad=set(json.load(open('bad.json'))) if os.path.exists('bad.json') else set()
P={'champakmasi':.96,'hetal':1.05,'bhupatkaka':.88,'kirtiseth':.94,'dhruvil':1.07,'constable':.91,'jigo':1.0,'brother':1.05,'planner':.97,'gym':.9,'coder':1.09,'student':1.07,'farmer':.88,'uncle':.92,'trucker':.89,'shoveler':1.08,'chess_senior':.87,'baker':.94,'barista':1.06,'jogger':1.05,'hockey_mom':1,'caregiver':.98,'crew':.92,'sc':.98}
def pitch(sp):
    n=sp.split(':')[1]
    if n in P:return P[n]
    return 1+((sum(map(ord,n))*7)%13-6)/75
def do(a):
    k=key(a['gu']);f=f'raw/{k}.wav';o=f'{OUT}/{k}.mp3'
    if k in bad or not os.path.exists(f):return None
    x,sr=sf.read(f);n=len(x)//240;r=np.sqrt((x[:n*240].reshape(n,240)**2).mean(1));m=np.percentile(r,95)
    if m<.005:return None
    q=r<m*.045;keep=np.ones(n,bool);i=0
    while i<n:
        if q[i]:
            j=i
            while j<n and q[j]:j+=1
            cap=4 if i==0 or j==n else 20
            if j-i>cap:
                h=cap//2; keep[i+h:j-(cap-h)]=False
                if i==0:keep[:j-cap]=False
                if j==n:keep[i+cap:]=False
            i=j
        else:i+=1
    y=x[:n*240].reshape(n,240)[keep].ravel();r2=np.sqrt((y**2).mean());y=y*(.115/r2);pk=abs(y).max()
    if pk>.95:y=np.tanh(y*1.0)*.95/np.tanh(pk) if pk<1.6 else y*.95/pk
    p=pitch(a['sp']);tempo=1.17/p
    c=['ffmpeg','-y','-v','error','-f','f32le','-ar','24000','-ac','1','-i','-','-af',f'asetrate={int(24000*p)},aresample=24000,atempo={tempo:.4f}','-c:a','libmp3lame','-b:a','40k','-map_metadata','-1',o]
    subprocess.run(c,input=y.astype('<f4').tobytes(),check=True)
    return k,round(len(y)/24000/1.17*10)
A=json.load(open('work.json'))
with ThreadPoolExecutor(6) as ex:R=dict(x for x in ex.map(do,A) if x)
json.dump(R,open(f'{OUT}/index.json','w'),separators=(',',':'));print(len(R),'clips',round(sum(R.values())/600),'min',sum(os.path.getsize(f'{OUT}/{k}.mp3') for k in R)//1024,'KB')
