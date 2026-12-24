# -*- coding: utf-8 -*-
# records every line of work.json (from lines.mjs) into raw/ with Google Chirp 3 HD, one voice per character; "her" adds the
# player's lines again in a woman's voice into rawf/. Google gives a million letters a month free: all of it is about 110,000
import sys,json,urllib.request,time,base64,os,threading,re
from concurrent.futures import ThreadPoolExecutor
from norm import key
K=os.environ['GOOGLE_TTS_KEY']
N={'jigo':'Puck','gym':'Fenrir','brother':'Achird','planner':'Iapetus','coder':'Zubenelgenubi','sc':'Umbriel','hr':'Kore','champakmasi':'Gacrux','hetal':'Leda','crew':'Orus','constable':'Alnilam','bhupatkaka':'Algenib','kirtiseth':'Charon','dhruvil':'Sadachbia','counter':'Sadaltager','uber':'Schedar','farmer':'Algenib','uncle':'Rasalgethi','chess_senior':'Algieba','trucker':'Enceladus','bus_driver':'Schedar','student':'Umbriel','shoveler':'Achird','artist':'Sadaltager','tourist':'Zubenelgenubi','hockey_mom':'Autonoe','realtor':'Despina','jogger':'Zephyr','caregiver':'Sulafat','baker':'Vindemiatrix','barista':'Laomedeia','nurse':'Aoede'}
M=['Umbriel','Schedar','Algieba','Enceladus','Rasalgethi','Orus','Sadaltager','Alnilam','Charon'];F=['Achernar','Callirrhoe','Erinome','Pulcherrima','Autonoe','Despina']
def voice(sp):
    g,n=sp.split(':'); 
    if sp=='f:sc':return 'Sulafat'
    return N.get(n) or (F if g=='f' else M)[sum(map(ord,n))%(6 if g=='f' else 9)]
RATE={'anger':1.1,'fear':1.14,'happy':1.06,'sad':.94}
def text(t):return re.sub(r'\s+',' ',t.replace('—',', ').replace('–',', ').replace('…','... ')).strip()
L=threading.Lock();nx=[time.time()];chars=[0]
def call(b):
    with L:
        w=max(0,nx[0]-time.time());nx[0]=max(time.time(),nx[0])+.36
    time.sleep(w);r=urllib.request.Request('https://texttospeech.googleapis.com/v1/text:synthesize',data=json.dumps(b).encode(),headers={'x-goog-api-key':K,'content-type':'application/json'})
    return json.load(urllib.request.urlopen(r,timeout=40))
HER=len(sys.argv)>1
if HER:N['jigo']='Despina'
D='rawf' if HER else 'raw';os.makedirs(D,exist_ok=True)
def do(a):
    f=f"{D}/{key(a['gu'])}.wav"
    if os.path.exists(f):return
    for i in range(5):
        try:
            r=call({'input':{'text':text(a['gu'])},'voice':{'languageCode':'gu-IN','name':'gu-IN-Chirp3-HD-'+voice(a['sp'])},'audioConfig':{'audioEncoding':'LINEAR16','sampleRateHertz':24000,'speakingRate':RATE.get(a.get('e'),1.02)}});open(f+'.t','wb').write(base64.b64decode(r['audioContent']));os.rename(f+'.t',f);chars[0]+=len(a['gu']);return
        except urllib.error.HTTPError as e:
            m=e.read().decode()[:200].replace(K,'*')
            if e.code!=429:print(e.code,m,flush=True)
            time.sleep(8+i*8)
        except Exception as e:print(type(e).__name__,flush=True);time.sleep(3)
if __name__=='__main__':
    A=[a for a in json.load(open('work.json')) if not HER or a['sp'].endswith(':jigo')];t=time.time()
    with ThreadPoolExecutor(14) as ex:list(ex.map(do,A))
    print('done',len([f for f in os.listdir(D) if f.endswith('.wav')]),'of',len({key(a['gu']) for a in A}),'chars',chars[0],round(time.time()-t),'s')
