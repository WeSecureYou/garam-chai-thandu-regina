# -*- coding: utf-8 -*-
import json,os,sys,time,threading,soundfile as sf
from tts import *; from norm import *
lo=float(sys.argv[1]);hi=float(sys.argv[2]);A=[a for a in json.load(open('work.json')) if lo<=a['p']<=hi];lock=threading.Lock();t0=time.time();st=[0,0.]
def do(a):
    k=key(a['gu']);f=f'raw/{k}.wav'
    if os.path.exists(f):return
    t=norm(a['gu']);v='Gujarati (Female)' if a['sp'][0]=='f' else 'Gujarati (Male)';best=None
    for s in range(3):
        try:w,r,e=gen(t,v,.6 if s<2 else .4,11+s*7)
        except Exception as x:print('err',k,x,flush=True);time.sleep(2);continue
        if w is None:continue
        sec=len(w)/24000;c=sec/len(t)
        if best is None or (e and not best[1]):best=(w,e)
        if e and .06<c<.34 or len(t)<14 and e and sec<4:best=(w,e);break
    if best is None:return
    with lock:
        sf.write(f,best[0],24000);st[0]+=1;st[1]+=len(best[0])/24000
        if st[0]%20==0:print(st[0],'/',len(A),round(st[1]),'s audio',round(time.time()-t0),'s',flush=True)
with ThreadPoolExecutor(8) as ex:list(ex.map(do,A))
print('DONE',flush=True)
