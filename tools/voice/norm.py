# -*- coding: utf-8 -*-
import re
N='''શૂન્ય એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ દસ અગિયાર બાર તેર ચૌદ પંદર સોળ સત્તર અઢાર ઓગણીસ વીસ એકવીસ બાવીસ ત્રેવીસ ચોવીસ પચ્ચીસ છવ્વીસ સત્તાવીસ અઠ્ઠાવીસ ઓગણત્રીસ ત્રીસ એકત્રીસ બત્રીસ તેત્રીસ ચોત્રીસ પાંત્રીસ છત્રીસ સાડત્રીસ આડત્રીસ ઓગણચાલીસ ચાલીસ એકતાલીસ બેતાલીસ તેતાલીસ ચુમ્માલીસ પિસ્તાલીસ છેતાલીસ સુડતાલીસ અડતાલીસ ઓગણપચાસ પચાસ'''.split()
assert len(N)==51
X={60:'સાઈઠ',70:'સિત્તેર',80:'એંસી',90:'નેવું',92:'બાણું',100:'સો',200:'બસો',400:'ચારસો',500:'પાંચસો',2019:'બે હજાર ઓગણીસ'}
W={'VIP':'વીઆઈપી','Ctrl':'કંટ્રોલ','S':'એસ','ID':'આઈડી','ATM':'એટીએમ','TFSA':'ટીએફએસએ','GPU':'જીપીયુ','C':'','ESD':'ઈએસડી','HD':'એચડી'}
def word(m):
    v=int(m.group(0)); return N[v] if v<51 else X[v]
def norm(t):
    t=t.translate({0x0AE6+i:str(i) for i in range(10)}).replace('2.0','બે પોઇન્ટ ઓ').replace('4x4','ફોર બાય ફોર')
    t=re.sub(r'\$(\d+)',r'\1 ડોલર',t).replace('°C',' ડિગ્રી').replace('%',' ટકા').replace('Ctrl+S','કંટ્રોલ એસ')
    t=re.sub(r'(^|[\s—"])-(\d)',r'\1માઇનસ \2',t); t=re.sub(r'\+(\d)',r'પ્લસ \1',t)
    t=re.sub(r'\d+',word,t); t=re.sub('[A-Za-z]+',lambda m:W[m.group(0)],t)
    t=re.sub('[—;:/]',' ',t); t=re.sub('[-+]',' ',t); t=re.sub('["()’]','',t).replace('!','.' )
    t=re.sub(r'\.{2,}','.',t); t=t.replace(',',''); t=re.sub(r'\?\.|\.\?','?',t); return re.sub(r'\s+',' ',t).strip()
def key(t):
    h=0x811c9dc5
    for c in t: h=((h^ord(c))*0x01000193)&0xffffffff
    s=''
    while h: h,r=divmod(h,36); s='0123456789abcdefghijklmnopqrstuvwxyz'[r]+s
    return s
