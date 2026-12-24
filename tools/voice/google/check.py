# -*- coding: utf-8 -*-
# listens to every clip with whisper; prints those it cannot match to the script
import json,os,re,sys,difflib,unicodedata,mlx_whisper,soundfile as sf
from norm import *
M='mlx-community/whisper-large-v3-turbo';
MAP=str.maketrans({'ી':'િ','ૂ':'ુ','ળ':'ડ','ઠ':'થ','શ':'સ','ષ':'સ','ઢ':'ડ','ઘ':'ગ','ઝ':'જ','ં':'','ઁ':'','ઊ':'ઉ','ઈ':'ઇ'})
def fold(t):return re.sub(r'[^\u0a80-\u0aff]','',norm2(t)).translate(MAP).replace('્','')
def norm2(t):
    try:return norm(t)
    except Exception:return re.sub(r'[0-9A-Za-z૦-૯]','',t)
def sc(f,t):
    o=mlx_whisper.transcribe(f,path_or_hf_repo=M,language='gu',temperature=0,condition_on_previous_text=False)['text'];return difflib.SequenceMatcher(None,fold(o),fold(t),autojunk=False).ratio(),o
A=json.load(open('work.json'));v=[]
for a in A:
    r,o=sc(f"{sys.argv[1]}/{key(a['gu'])}.mp3",a['gu']);v.append(r)
    if r<.6:print(round(r,2),a['sp'],a['gu'],'=>',o[:90],flush=True)
v.sort();print('median',v[len(v)//2],'below .5:',sum(x<.5 for x in v),'of',len(v))
