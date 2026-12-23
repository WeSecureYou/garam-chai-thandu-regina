# -*- coding: utf-8 -*-
import json,urllib.request,time,sys,numpy as np,torch
from snac import SNAC
from concurrent.futures import ThreadPoolExecutor
U='http://127.0.0.1:8099'
def post(p,d):
    return json.load(urllib.request.urlopen(urllib.request.Request(U+p,json.dumps(d).encode(),{'Content-Type':'application/json'}),timeout=7200))
snac=SNAC.from_pretrained('hubertsiuzdak/snac_24khz').eval()
def gen(text,voice='Gujarati (Female)',temp=.6,seed=1):
    ids=post('/tokenize',{'content':f'{voice}: {text}','add_special':False})['tokens']
    r=post('/completion',{'prompt':[128259,128000]+ids+[128009,128260,128261,128257],'n_predict':min(1500,300+len(text)*14),'temperature':temp,'top_p':.9,'top_k':40,'repeat_penalty':1.1,'repeat_last_n':64,'seed':seed,'stop':[],'return_tokens':True,'cache_prompt':False})
    t=r['tokens']; ended=128258 in t
    if ended:t=t[:t.index(128258)]
    t=[x-128266 for x in t if x>=128266]; n=len(t)//7
    c=[[],[],[]]
    for i in range(n):
        f=[t[i*7+k]-k*4096 for k in range(7)]
        if any(v<0 or v>=4096 for v in f):continue
        c[0]+=[f[0]];c[1]+=[f[1],f[4]];c[2]+=[f[2],f[3],f[5],f[6]]
    if not c[0]:return None,r,ended
    with torch.inference_mode(): a=snac.decode([torch.tensor(x)[None] for x in c])[0,0].numpy()
    return a,r,ended
