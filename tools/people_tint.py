# Recolours the skin and hair of the paler scans inside the packed GLB files (needs numpy and Pillow).
# usage: python3 tools/people_tint.py ORIGINALS_FOLDER OUTPUT_FOLDER
import json,struct,io,sys
def load(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[20+n+8:];return j,B
def view(j,B,i):
    v=j['bufferViews'][i];o=v.get('byteOffset',0);return B[o:o+v['byteLength']]
def save(p,j,B,rep):
    out=bytearray()
    for i,v in enumerate(j['bufferViews']):
        d=rep.get(i,view(j,B,i))
        while len(out)%16:out.append(0)
        v['byteOffset']=len(out);v['byteLength']=len(d);out+=d
    while len(out)%4:out.append(0)
    j['buffers'][0]['byteLength']=len(out);J=json.dumps(j,separators=(',',':')).encode();J+=b' '*(-len(J)%4)
    open(p,'wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(J)+8+len(out))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(out),b'BIN\0')+bytes(out))
import numpy as np
from PIL import Image
P=sys.argv[2]+'/'
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
CFG={'f_hetal':((.77,.68,.57),'top'),'f_champa':((.69,.64,.54),'top'),'m_elder':((.66,.68,.58),'bot'),'m_vest':((.69,.65,.56),'bot'),'m_office':((.72,.66,.57),'bot'),'m_hoodie':((1.42,1.42,1.4),'bot'),'m_dhruvil':((1,1,1),'bot'),'f_auntie':((1,1,1),'top'),'m_track':((.84,.77,.80),'bot')}
def enc(a,mode,q):
    o=io.BytesIO();Image.fromarray(np.clip(a*255+.5,0,255).astype('uint8'),mode).save(o,'WEBP',quality=q,method=6,exact=True);return o.getvalue()
for n,(k,hands) in CFG.items():
    j,B=load(sys.argv[1]+'/'+n+'.glb');k=np.array(k);rep={}
    i0=j['images'][0]['bufferView'];im=np.asarray(Image.open(io.BytesIO(view(j,B,i0))).convert('RGB'))/255.
    h,w,_=im.shape;y,x=np.mgrid[0:h,0:w];y=y/h;x=x/w;r,g,b=im[...,0],im[...,1],im[...,2];ratio=r/(g+.01)
    head=(x>=.5)&~((y>.592+(x-.5)*.62)&(x<.685));u=x*2
    box=(((y<.28) if hands=='top' else (y>.82))&((u<.24)|((u>.76)&(u<1))))|((u>.42)&(u<.58)&(y>.43)&(y<.57)&(hands=='top'))
    m=np.where(head,1.,box*st(1.12,1.22,ratio)*st(.35,.5,r))
    if n=='m_hoodie':m=st(1.18,1.34,ratio)*st(.05,.14,r)*np.where((x>=.5)&(y>.58)&(x<.7),0,1)
    if n=='f_hetal':m=np.where((~head)&box&(u>.4)&(u<.6),m*st(.35,.5,g),m)
    out=im*(1-m[...,None]*(1-k))
    if n=='f_champa':
        hair=head*(1-st(1.17,1.27,ratio)*st(.45,.62,r)); face=((u-1.5)/.2)**2+((y-.45)/.2)**2<1; hair=np.where(face&(ratio>1.12),0,hair)
        hair=np.asarray(Image.fromarray((hair*255).astype('uint8')).filter(__import__('PIL.ImageFilter',fromlist=['x']).GaussianBlur(1.5)))/255.
        l=im.mean(2,keepdims=True);out=out*(1-hair[...,None])+(l**1.3*np.array([.42,.38,.36]))*hair[...,None]
    if n=='f_hetal':out=np.where((head&(r<.42))[...,None],out*.75,out)
    if k.min()<1 or k.max()>1:rep[i0]=enc(out,'RGB',86)
    if n in('f_champa','f_hetal','m_dhruvil','f_auntie','m_track'):
        i3=j['images'][3]['bufferView'];a=np.asarray(Image.open(io.BytesIO(view(j,B,i3))).convert('RGBA'))/255.;l=a[...,:3].mean(2,keepdims=True)
        c=l**1.3*np.array([.42,.38,.36]) if n=='f_champa' else a[...,:3]*.7
        l=c.mean(2,keepdims=True);c=c*np.minimum(1,.2/(l+1e-3)) # pale fringe between strands
        rep[i3]=enc(np.concatenate([c,a[...,3:]],2),'RGBA',82)
    save(P+n+'.glb',j,B,rep);print(n,len(B),{k:len(v) for k,v in rep.items()})
