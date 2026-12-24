# -*- coding: utf-8 -*-
# listens to every clip with whisper; clips it cannot match to the script are redone once with another seed, then dropped
import json,os,re,sys,difflib,unicodedata,mlx_whisper,soundfile as sf
from tts import gen; from norm import *
M='mlx-community/whisper-large-v3-mlx';S=json.load(open('score.json')) if os.path.exists('score.json') else {}
MAP=str.maketrans({'ી':'િ','ૂ':'ુ','ળ':'ડ','ઠ':'થ','શ':'સ','ષ':'સ','ઢ':'ડ','ઘ':'ગ','ઝ':'જ','ં':'','ઁ':'','ઊ':'ઉ','ઈ':'ઇ'})
def fold(t):return re.sub(r'[^\u0a80-\u0aff]','',norm2(t)).translate(MAP).replace('્','')
def norm2(t):
    try:return norm(t)
    except Exception:return re.sub(r'[0-9A-Za-z૦-૯]','',t)
def sc(f,t):
    o=mlx_whisper.transcribe(f,path_or_hf_repo=M,language='gu',temperature=0,condition_on_previous_text=False)['text'];return difflib.SequenceMatcher(None,fold(o),fold(t),autojunk=False).ratio(),o
A=json.load(open('work.json'));n=0
for a in A:
    k=key(a['gu']);f=f'raw/{k}.wav'
    if not os.path.exists(f) or k in S:continue
    r,o=sc(f,a['gu'])
    if r<.62:
        b=r
        w,_,e=gen(norm(a['gu']),'Gujarati (Female)' if a['sp'][0]=='f' else 'Gujarati (Male)',.5,77)
        if w is not None and e:
            sf.write('tmp.wav',w,24000);r2,o2=sc('tmp.wav',a['gu'])
            if r2>r:os.replace('tmp.wav',f);r,o=r2,o2
        print(round(b,2),'->',round(r,2),a['gu'],'=>',o,flush=True)
    S[k]=round(r,3);n+=1
    if n%20==0:json.dump(S,open('score.json','w'))
json.dump(S,open('score.json','w'));json.dump([k for k,v in S.items() if v<.5],open('bad.json','w'))
v=sorted(S.values());print('checked',len(v),'median',v[len(v)//2],'10th pct',v[len(v)//10],'dropped',sum(x<.5 for x in v))
