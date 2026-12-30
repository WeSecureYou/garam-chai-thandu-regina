// Every window of the city: where it sits in its wall, how deep, what frame it has, what stands behind it and what its
// glass mirrors. One description in metres, written twice: for the shader (GLAZE_GLSL) and for the ledges and hoods built
// as real shapes (winOf). A wall is a grid of cells, one window bay by one storey; vT counts them. A wall may carry a
// style 0 to 7 as a small fraction on its layer number (big counts would cost the shader its precision).

// kind: 0 a hole in the wall, 1 the same with a round head, 2 a band of glass, 3 a wall all of glass, 4 a pane in a real frame
export const styled = (layer, style) => layer + (style & 7) * .02;
const NOM = { 1: 3.4, 3: 3.4, 4: 3.5, 6: 4.2, 10: 3.4, 11: 3.5, 12: 3.5, 13: 3.5, 15: 3.4 };
// half width, foot, head, depth. cell: size of the cell; cx: which cell across (the count the shader sees)
export function winOf(l, style, cx, cell) {
  const v = style & 3, k = cell[1] / (NOM[l] || 3.4); let w;
  if (l === 1) w = v === 0 ? [1.02, .85, 2.50, .22] : v === 1 ? [.74, .75, 2.60, .24] : v === 2 ? [1.2, .90, 2.40, .20] : [.92, .80, 2.55, .24];
  else if (l === 15) w = [.62, .70, 2.70, .26];
  else if (l === 3) w = cx & 1 ? [1.15, .07, 2.25, .22] : [v < 2 ? .8 : 1.05, .95, 2.30, .21];
  else if (l === 6) w = v < 2 ? [.62, .90, 3.10, .34] : [.95, .90, 3.05, .30];
  else if (l === 10) w = [1.0, 1.05, 2.35, .20];
  else return null;
  return { hw: Math.min(w[0], cell[0] / 2 - .38), y0: w[1] * k, y1: w[2] * k, d: w[3] };
}
// how GB.wall cuts a wall into cells: [across, up]
export const grid = (le, h, cw, fh) => [Math.max(1, Math.round(le / cw)), Math.max(1, Math.round(h / fh))];

export const GLAZE_GLSL = /* glsl */`
  #ifndef USE_ENVMAP
  #define envMapIntensity 1.
  #endif
  vec2 gCs,gC,gF; vec3 gR,gTg; vec3 gFt=vec3(1.); float gFlip=1.,gG=0.,gF0=.04,gEnv=1.9,gF9=1.; vec3 gIn=vec3(0.);
  // metres instead of cells, worked out from how fast the counts change on screen
  void cellFrame(vec3 n,vec3 vd){
    vec3 tg0=vec3(n.z,0.,-n.x); gTg=normalize(dot(tg0,tg0)>1e-6?tg0:vec3(1.,0.,0.)); mat3 V=mat3(viewMatrix); vec3 tv=V*gTg, uv=V[1], dx=-dFdx(vViewPosition), dy=-dFdy(vViewPosition);
    vec2 a=vec2(dot(dx,tv),dot(dy,tv)), b=vec2(dot(dx,uv),dot(dy,uv)), ux=vec2(dFdx(vT.x),dFdy(vT.x)), uy=vec2(dFdx(vT.y),dFdy(vT.y));
    float su=dot(ux,a)/max(dot(a,a),1e-14), sv=dot(uy,b)/max(dot(b,b),1e-14); gFlip=su<0.?-1.:1.;
    gCs=clamp(1./max(abs(vec2(su,sv)),vec2(1e-4)),vec2(.15),vec2(14.));
    gC=vec2(fract(vT.x)-.5,fract(vT.y))*gCs; gF=max((abs(vec2(ux.x,uy.x))+abs(vec2(ux.y,uy.y)))*gCs,vec2(.002));
    gR=vec3(dot(vd,gTg)*gFlip,vd.y,max(.07,-dot(vd,n)));
  }
  struct Win{ float hw,y0,y1,d,np,rail; int kind; };
  Win winOf(int l,float st,float cx,vec2 cs){
    float v=mod(st,4.), odd=mod(cx,2.); Win w=Win(.9,.9,2.4,.2,2.,0.,0); float nom=3.4;
    if(l==16) return Win(cs.x*.5,0.,cs.y,.11,1.,0.,4);
    if(l==1){ if(v<.5) w=Win(1.02,.85,2.50,.22,2.,.5,0); else if(v<1.5) w=Win(.74,.75,2.60,.24,1.,.5,0); else if(v<2.5) w=Win(1.2,.90,2.40,.20,3.,0.,0); else w=Win(.92,.80,2.55,.24,2.,.70,0); }
    else if(l==15) w=Win(.62,.70,2.70,.26,1.,.48,1);
    else if(l==3){ if(odd>.5) w=Win(1.15,.07,2.25,.22,2.,0.,0); else w=Win(v<1.5?.8:1.05,.95,2.30,.21,v<1.5?2.:3.,0.,0); }
    else if(l==6){ nom=4.2; if(v<1.5) w=Win(.62,.90,3.10,.34,1.,.66,0); else w=Win(.95,.90,3.05,.30,2.,.70,0); }
    else if(l==10) w=Win(1.0,1.05,2.35,.20,2.,0.,0);
    else { nom=3.5; if(l==13) w=Win(9.,.95,2.72,.24,2.,0.,2); else if(l==4) w=Win(9.,.62,2.95,.14,2.,.78,2); else if(l==12) w=Win(9.,.70,3.02,.10,2.,0.,3); else w=Win(9.,.46,2.90,.07,2.,0.,3); }
    float k=cs.y/nom; w.y0*=k; w.y1*=k; w.hw=w.kind<2?min(w.hw,cs.x*.5-.38):cs.x*.5; return w;
  }
  // how much of a pixel lies below the edge
  float below(float edge,float x,float f){ return clamp((edge-x)/f+.5,0.,1.); }
  float bar(float half_,float x,float f){ return clamp((half_-abs(x))/f+.5,0.,1.)*min(1.,2.*half_/f+.25); }
  float opening(Win w,vec2 p,vec2 f,float in_){
    float Y=below(w.y1-in_,p.y,f.y)*below(-w.y0-in_,-p.y,f.y); if(w.kind==2||w.kind==3) return Y;
    float hw=w.hw; if(w.kind==1){ float k=max(0.,p.y-(w.y1-w.hw))/w.hw; hw*=sqrt(max(0.,1.-k*k)); }
    return Y*below(hw-in_,abs(p.x),f.x);
  }
  // what stands across the street, seen in the glass. rgb what it sends, a: 1 where only sky is left
  vec4 across(vec3 P,vec3 R,vec3 n,float home,float day,float soft){
    float rn=max(dot(R,n),.045), t=(home>.5?27.:23.)/rn, y=P.y+R.y*t, u=dot(P.xz+R.xz*t,gTg.xz)+n.x*71., px=t*soft+.05;
    float L=home>.5?14.:21., i=floor(u/L), x=fract(u/L), k=h21(vec2(i,floor(n.z*7.)+2.)), k2=h21(vec2(i,9.4));
    float H=home>.5?(x>.12&&x<.88?3.1+2.7*step(.6,k2)+3.4*(1.-abs(x*2.-1.)):0.):6.+24.*k*k+4.*k2;
    float sky=smoothstep(H-px,H+px,y);
    vec3 c=home>.5?mix(vec3(.42,.39,.34),vec3(.20,.25,.28),k):k<.34?vec3(.40,.34,.27):k<.62?vec3(.23,.12,.085):k<.84?vec3(.38,.37,.35):vec3(.10,.14,.17);
    if(home>.5) c=mix(c,mix(vec3(.13,.12,.115),vec3(.72,.76,.82),uSno),smoothstep(0.,.3,y-3.1-2.7*step(.6,k2)));
    float glow=0.; vec2 g=vec2(u/2.9,y/(home>.5?2.9:3.4)); vec2 gf=fract(g); float seen=1.-smoothstep(.6,2.4,px);
    float wn=step(.24,gf.x)*step(gf.x,.76)*step(.26,gf.y)*step(gf.y,.78)*seen; if(home>.5) wn*=step(.4,h21(floor(g)))*step(y,6.);
    glow=wn*step(.58,h21(floor(g)+i)); c*=mix(1.,.22,wn); if(y<3.4&&home<.5) c*=.5;
    // bare or leafy trees along the kerb break the line of roofs
    float tr=smoothstep(.40,.62,cn2(vec2(u*.33,y*.42))*.62+cn2(vec2(u*2.1,y*1.7))*.38)*smoothstep(1.2,3.2,y)*(1.-smoothstep(6.5,10.5,y+3.*cn2(vec2(u*.21,3.))))*(home>.5?.8:.45);
    c=mix(c,uSno>.5?vec3(.13,.115,.10):vec3(.075,.105,.04),tr); sky*=1.-tr;
    if(y<0.) { c=mix(vec3(.085,.085,.09),vec3(.42,.45,.50),uSno*.55); sky=0.; }
    float sun=max(0.,-dot(n,uSunDir))*(1.-.75*uCloud);
    vec3 e=c*(vec3(.24,.28,.36)+1.15*sun*vec3(1.,.86,.68))*day+c*vec3(.11,.085,.075)*uNight+glow*(1.-tr)*vec3(.10,.065,.032)*uNight;
    // very far along the street there is only haze
    float far=smoothstep(170.,420.,t); return vec4(e*(1.-far),mix(sky,1.,far));
  }
  #ifdef ROOMS
  // a furnished room behind the glass. p: from its left wall, above its floor, into it. S: its size
  vec3 room(vec3 p,vec3 r,vec3 S,float office,vec2 id,float lit,vec3 lc,float day,float fine){
    vec3 a=abs(r)+1e-4; float tx=(r.x>0.?S.x-p.x:p.x)/a.x, ty=(r.y>0.?S.y-p.y:p.y)/a.y, tz=S.z/a.z, t=min(tx,min(ty,tz)); vec3 h=p+r*t;
    float a1=h21(id+3.1), a2=h21(id*1.7+9.2), a3=h21(id*2.3+5.5), em=0.; vec3 c;
    vec3 wall=office>.5?mix(vec3(.62,.61,.58),vec3(.46,.50,.53),a1):a1<.25?vec3(.62,.55,.44):a1<.45?vec3(.50,.29,.20):a1<.62?vec3(.36,.44,.40):a1<.8?vec3(.60,.58,.55):vec3(.30,.36,.46);
    vec3 lp=vec3(S.x*(.25+.5*a2),office>.5?S.y-.2:S.y-.55,S.z*(.35+.25*a3));
    if(ty<=t){
      if(r.y>0.){ c=vec3(.74); if(office>.5){ vec2 g=abs(fract(h.xz/vec2(2.4,2.1)+vec2(a2,.35))-.5)*vec2(2.4,2.1); em=step(g.x,.62)*step(g.y,.17)*lit*2.4; vec2 q=abs(fract(h.xz/.6)-.5); c*=1.-.22*step(.47,max(q.x,q.y))*fine; } }
      else c=office>.5?vec3(.16,.17,.19):mix(vec3(.24,.13,.07),vec3(.30,.27,.23),step(.5,a3));
    } else {
      bool back=tz<=t; float u=back?h.x:h.z+a2*3.; c=wall*(back?1.:.82);
      float e=min(h.y,S.y-h.y); e=min(e,back?min(h.x,S.x-h.x):S.z-h.z); c*=.55+.45*smoothstep(0.,.55,e);
      if(back){
        float dx=S.x*(.12+.6*a3); // a door left open or shut
        float dr=step(abs(u-dx-.45),.45)*step(h.y,2.05); c=mix(c,a2<.5?vec3(.62,.60,.56):vec3(.045,.04,.04),dr);
        float bx=mod(dx+1.6,max(1.6,S.x-1.4));
        if(office>.5){ float wb=step(abs(u-bx-.8),.8)*step(abs(h.y-1.55),.5); c=mix(c,a1<.5?vec3(.80):vec3(.10,.16,.24),wb*(1.-dr)); }
        else if(a2<.45){ // shelves, books and boxes in every colour
          float sh=step(abs(u-bx-.7),.7)*step(h.y,2.0); float row=floor(h.y/.4), bk=h21(vec2(floor(u*13.),row)+id); vec3 b=mix(vec3(.10,.07,.05),mix(vec3(.42,.12,.08),mix(vec3(.12,.22,.34),vec3(.58,.50,.34),step(.6,bk)),step(.33,bk)),step(fract(h.y/.4),.45+.4*bk)*step(.12,fract(h.y/.4))*fine);
          c=mix(c,b,sh*(1.-dr)); }
        else { vec2 q=abs(vec2(u-bx-.6,h.y-1.62)); float fr=step(q.x,.52)*step(q.y,.36), pc=step(q.x,.45)*step(q.y,.29); c=mix(c,vec3(.05),fr*(1.-dr)); c=mix(c,mix(vec3(.55,.42,.24),vec3(.16,.30,.38),step(h.y,1.5+.2*sin(u*3.+a1*9.))),pc*(1.-dr)); }
      } else if(office<.5&&a3>.55){ // a kitchen: cupboards above and below
        float cb=max(step(h.y,.9),step(abs(h.y-1.85),.38))*step(1.,h.z); c=mix(c,vec3(.52,.50,.46)*(.75+.25*step(.05,fract(h.z/.6))),cb); }
    }
    // one row of furniture part of the way in
    float zf=S.z*(office>.5?.30:.42), tf=zf/a.z;
    if(tf<t){ vec3 q=p+r*tf; float m=0.; vec3 fc=vec3(.05);
      if(office>.5){ float w=2.1, x=abs(fract(q.x/w+a1)-.5)*w, on=step(.25,h21(vec2(floor(q.x/w+a1),a2)));
        float scr=step(x,.30)*step(abs(q.y-1.02),.19), dsk=step(x,.92)*step(abs(q.y-.72),.03), leg=step(abs(x-.86),.03)*step(q.y,.72), ch=step(abs(fract(q.x/w+a1)*w-.5),.23)*step(abs(q.y-.72),.32);
        m=max(max(scr,dsk),max(leg,ch))*on; fc=scr>.5?vec3(.035,.045,.06):dsk>.5?vec3(.42,.36,.28):vec3(.05,.05,.055); em+=scr*on*lit*.10*step(.4,a3); }
      else { float sx=S.x*(.3+.4*a1); vec2 s=vec2(q.x-sx,q.y); float w=.95;
        float seat=step(abs(s.x),w)*step(s.y,.42), bk=step(abs(s.x),w-.06)*step(s.y,.82-.06*smoothstep(w-.25,w,abs(s.x))), arm=step(abs(abs(s.x)-w),.12)*step(s.y,.60);
        m=max(max(seat,bk),arm); fc=a2<.3?vec3(.20,.21,.23):a2<.55?vec3(.30,.13,.09):a2<.8?vec3(.12,.18,.22):vec3(.38,.33,.26); fc*=.8+.2*step(.42,s.y);
        vec2 l=vec2(q.x-sx-(a3<.5?-1.45:1.45),q.y); float shd=step(abs(l.x),.19-.10*(l.y-1.3))*step(abs(l.y-1.45),.16), pole=step(abs(l.x),.02)*step(l.y,1.3); // a standing lamp
        m=max(m,max(shd,pole)); fc=mix(fc,vec3(.62,.52,.38),shd); em+=shd*lit*1.5; if(pole>.5||shd>.5){ lp.x=q.x; lp.y=1.5; } }
      if(m>.5){ c=fc; h=q; if(em>.0&&office<.5) c*=1.; } }
    vec3 dl=h-lp; vec3 L=lit*lc*(.13+.95/(1.+.55*dot(dl,dl)))+day*vec3(.86,.94,1.05)*(.115*exp(-h.z*.55)+.012);
    return c*L+em*lc;
  }
  #endif
  // draws the window of this cell over the wall colour a
  void glaze(int l,vec3 P,vec3 n,vec3 vd,float ds,inout vec3 a){
    float st=floor(fract(vT.z)*50.+.5), day=1.-uNight; vec2 cel=floor(vT.xy), C=gC, f=gF, cs=gCs; vec3 r=gR; Win w=winOf(l,st,cel.x,cs); vec2 sl=r.xy/r.z;
    float home=(l==16||l==1||l==3||l==10||l==15)?1.:0., near=1.-smoothstep(38.,70.,ds); vec3 up=vec3(0.,1.,0.), S=vec3(dot(uSunDir,gTg)*gFlip,uSunDir.y,dot(uSunDir,n));
    float fh=h21(vec2(st,4.7)); vec3 fc=home>.5?(fh<(l==1||l==15?.22:.5)?vec3(.66,.65,.62):fh<.78?vec3(.030,.032,.036):vec3(.055,.085,.075)):(fh<.4?vec3(.36,.38,.40):fh<.75?vec3(.045,.05,.055):vec3(.13,.095,.065));
    float W=2.*w.hw/w.np, O=1.,O2=1.,fr=0.,V=1.; vec2 c=C+sl*w.d; float lum=dot(a,vec3(.3,.59,.11));
    float px=(c.x+w.hw)/W, pi=floor(px); vec2 wid=cel;
    // joints and courses that give the bare wall its scale: grooves in plaster and precast, upright bricks at each floor
    if(near>.01&&w.kind!=3&&w.kind!=4){
      float fl=min(C.y,cs.y-C.y), jx=(cs.x*.5-abs(C.x)), od=mod(cel.x+step(0.,C.x),2.);
      if(l==3||l==10||l==13){ float hy=C.y-cs.y*.5, gv=max(max(bar(.013,fl,f.y),bar(.011,hy,f.y)*.8),bar(.013,jx,f.x)); a*=(1.-.66*gv*near)*(.93+.14*h21(vec2(cel.x+13.,cel.y*2.+step(0.,hy)))); a*=1.+.18*max(bar(.016,C.y-.032,f.y),bar(.016,hy-.03,f.y))*near; }
      else if(l==1||l==15){ float bnd=below(.215,C.y,f.y); a*=mix(1.,.80+.34*step(.12,fract(C.x/.075))*h21(vec2(floor(C.x/.075),cel.y+cel.x*9.)),bnd*near*(1.-smoothstep(.03,.09,f.x))); a*=1.-.40*bar(.012,C.y-.225,f.y)*near; } }
    if(w.kind!=3){
      O=opening(w,C,f,0.); O2=opening(w,c,f,0.);
      // stone sill and head, the shadow under them, and the dirt that runs down from the sill's ends
      if(w.kind<2){ float sx=below(w.hw+.10,abs(C.x),f.x), s0=sx*below(w.y0,C.y,f.y);
        float sill=s0*below(-w.y0+.11,-C.y,f.y), head=sx*below(w.y1+.20,C.y,f.y)*(1.-below(w.y1,C.y,f.y))*(w.kind==1||l==3?0.:1.);
        a*=1.-.45*s0*below(-w.y0+.20,-C.y,f.y); a=mix(a,mix(vec3(.46,.43,.38),vec3(.30),step(.6,fh)*.3),sill); a=mix(a,vec3(.40,.37,.32)*(.55+lum),head*.85); a*=1.-.35*head*below(w.y1+.035,C.y,f.y);
        float run=cn2(vec2((C.x+cel.x*3.)*5.,P.y*.7)); a*=1.-.42*smoothstep(.38,.75,run)*sx*smoothstep(w.hw*.45,w.hw,abs(C.x))*step(C.y,w.y0-.1)*smoothstep(w.y0-1.1,w.y0-.1,C.y); }
      else if(w.kind==2) { a*=1.-.40*below(w.y0,C.y,f.y)*below(-w.y0+.12,-C.y,f.y); }
      if(O<.004) return;
      // the wall turning in: lit or shaded by where the sun stands, darker the deeper
      bool side=w.kind!=2&&abs(c.x)>w.hw; float dp=side?(w.hw-abs(C.x))/max(abs(sl.x)*w.d,1e-3):c.y<w.y0?(C.y-w.y0)/max(-sl.y*w.d,1e-3):(w.y1-C.y)/max(sl.y*w.d,1e-3);
      vec3 rv=mix(vec3(.16,.13,.11),vColor.rgb*.5,.5)*(side?(S.x*c.x<0.&&S.z>-.05?.62:.27):.15); if(w.kind==4) rv*=.8; if(!side&&c.y<w.y0) rv=mix(vec3(.42,.39,.35),vec3(.80,.84,.90),uSno); rv*=mix(1.,.5,clamp(dp,0.,1.)); a=mix(a,rv,O); gSky=1.-O*.85; gSN*=1.-O; gLap*=1.-O; gRough*=1.-O; grain*=1.-O;
      float E=O2*(1.-opening(w,c,f,w.d>0.?.085:0.)); if(w.kind==4) E=0.;
      fr=max(E,O2*step(1.5,w.np)*bar(.045,(px-floor(px+.5))*W,f.x)); if(w.kind==2) fr=max(fr,O2*bar(.035,(px-floor(px+.5))*W,f.x));
      if(w.rail>0.) fr=max(fr,O2*bar(.04,c.y-mix(w.y0,w.y1,w.rail),f.y));
    } else {
      // all glass: slim metal fins stand proud of it, and from the side they hide it
      float xl=(C.x+w.hw)/W, x1=(xl-floor(xl+.5))*W, x2=(px-floor(px+.5))*W*sign(sl.x), ex=min(abs(sl.x)*w.d,W*.9); a=vec3(.0);
      float fin=bar(.032,x1,f.x), sd=below(ex,x2,f.x)*below(0.,-x2,f.x); V=below(w.y1,c.y,f.y)*below(-w.y0,-c.y,f.y);
      float hz=max(bar(.035,C.y-w.y0,f.y),bar(.035,C.y-w.y1,f.y)); fr=max(max(fin,sd),hz); fc*=mix(1.,.45,sd*(1.-fin)); if(l==11) fr=max(sd*.5,max(fin,hz)); }
    float G=O2*(1.-fr);
    // where the sun is kept off the frame and the curtains by the depth of the opening
    float sh=1.; if(w.kind!=3&&w.d>0.&&S.z>.04) sh=.30+.70*opening(w,c+S.xy/S.z*w.d,f,0.); if(w.kind!=3) sh*=.42+.58*smoothstep(-.02,.34,w.y1-c.y)*(.72+.28*smoothstep(0.,.22,w.hw-abs(c.x)));
    a=mix(a,fc*sh,fr); if(G<.004) return;
    // ----- the glass itself, no two panes hung quite alike
    vec2 pid=vec2(cel.x*4.+pi,cel.y+(w.rail>0.&&c.y>mix(w.y0,w.y1,w.rail)?.5:0.)+(w.kind==3?floor(V+.5)*.25:0.)); float big=w.kind>1&&w.kind<4?1.:0., keep=1.-smoothstep(.25,.7,max(f.x/W,f.y/1.6));
    vec2 tl=((vec2(h21(pid+3.1),h21(pid*1.3+8.7))-.5)*mix(.010,.017,big)+vec2(fract(px)-.5,(c.y-w.y0)/(w.y1-w.y0)-.5)*vec2(.016,.010))*keep;
    vec3 pn_=n+gTg*gFlip*tl.x+up*tl.y; vec3 pn=dot(pn_,pn_)>1e-6?normalize(pn_):n, R=reflect(vd,pn); vec4 ac=vec4(vec3(.030,.034,.040)*day,.55); if(near>.01||(big>.5&&ds<160.)) ac=mix(ac,across(P,R,n,home,day,max(f.y,f.x)/max(ds,1.)),big>.5?1.-smoothstep(110.,160.,ds):near);
    gF0=l==11?.30:w.kind==3?.12:w.kind==2?.075:.045; float fs=min(gF0+(1.-gF0)*pow(1.-clamp(r.z,0.,1.),5.),l==11?.78:w.kind==3?.6:.42); // 11 is mirror glass: no blind shows through it by day
    vec3 tint=w.kind<2||w.kind==4?vec3(.93,.97,.95):fh<.3?vec3(.62,.80,.86):fh<.6?vec3(.72,.80,.76):vec3(.86,.72,.56); if(l==11){ float mx=max(vColor.r,max(vColor.g,vColor.b)); tint=mx>1.5?vColor.rgb/mx:vec3(.55,.78,.90); gFt=tint; }
    // ----- curtains and blinds just behind it, then the room
    float office=1.-home, yn=(c.y-w.y0)/(w.y1-w.y0); vec2 bid=big>.5?vec2(cel.x*4.+pi,cel.y):cel; float b1=h21(bid*1.3+st+2.3), b2=h21(bid*2.1+7.9), b3=h21(bid*3.7+1.1);
    vec2 cc=c+sl*.09; float fo=1.-smoothstep(.03,.07,f.x), fs2=1.-smoothstep(.018,.045,f.y); float cn=(cc.y-w.y0)/(w.y1-w.y0), xe=w.hw-abs(cc.x), cu=0.,thin=.35; vec3 cl=vec3(.5);
    vec2 occ=office>.5?vec2(floor(cel.x/3.),cel.y):cel; float lit=step(office>.5?.62-.22*step(.5,h21(vec2(cel.y,st+.7))):.52,h21(occ*1.9+l_seed(l)));
    if(office<.5){
      float hue=fract(b2*7.13+b3*3.7); vec3 cloth=hue<.16?vec3(.50,.13,.09):hue<.34?vec3(.70,.58,.36):hue<.48?vec3(.16,.30,.30):hue<.62?vec3(.22,.27,.42):hue<.80?vec3(.74,.70,.62):vec3(.52,.50,.50);
      if(b1<.34){ float op=mix(.24,.66,b2)*w.hw*(b3<.22?1.6*step(0.,c.x)+.2:1.); float fold=.5+.5*sin(cc.x*41.+sin(cc.y*2.3+b3*9.)*.9); cu=below(op,xe,f.x+.01)*.96; cl=cloth*mix(.72,.38+.66*fold,fo); }
      else if(b1<.44){ cu=.62; thin=.6; cl=vec3(.78,.77,.73)*mix(.8,.72+.30*sin(cc.x*34.+sin(cc.y*1.7)*.8),fo); }
      else if(b1<.66){ float dn=1.-mix(.22,.80,b2); cu=below(-dn,-cn,f.y/1.5); cl=b3<.5?vec3(.74,.69,.58):vec3(.62,.65,.67); if(b3<.55) cl*=mix(.80,.50+.50*smoothstep(.1,.5,abs(fract(cc.y*20.)-.5)*2.),fs2); }
    } else if(b1<.46){ float dn=1.-(b2<.4?.16:b2<.7?.34:b2<.88?.60:.97); cu=below(-dn,-cn,f.y/1.8); thin=.25; cl=vec3(.52,.53,.52)*mix(.88,.62+.38*smoothstep(.1,.5,abs(fract(cc.y*26.)-.5)*2.),fs2); }
    cu*=l==11?0.:V; float warm=h21(occ*3.3+6.1); vec3 lc=office>.5?mix(vec3(.80,.92,1.),vec3(1.,.88,.68),step(.55,warm)):mix(vec3(1.,.60,.27),vec3(1.,.80,.55),warm);
    float onT=fract(h21(occ+.7)*19.53)*.5, on=lit*smoothstep(onT,onT+.42,uNight), dayOn=office*step(.45,h21(occ*2.7+3.3))*.28*day+home*step(.80,h21(occ*2.7+3.3))*.15*day; vec3 in_;
    float glow=(on+dayOn)*(.62+.5*fract(warm*7.7));
    in_=day*vec3(.013,.016,.020)*(.6+b3)+glow*lc*mix(.10,.36,smoothstep(.0,.9,yn))*(.72+.5*b2);
    #ifdef ROOMS
      // an unlit room is black by night, and by day nothing of it can be made out from across the street: neither is furnished
      float nr=glow>.004?near:day>.02?near*(1.-smoothstep(22.,34.,ds)):0.;
      if(nr>.01&&V>.01&&cu<.9&&fr<.95){ vec3 S3,p; vec2 rid;
        if(office>.5){ S3=vec3(cs.x*3.,cs.y-.42,6.4); p=vec3((mod(cel.x,3.)+.5)*cs.x+c.x,c.y,0.); rid=vec2(floor(cel.x/3.),cel.y)+l_seed(l); }
        else if(w.kind==4){ S3=vec3(max(cs.x+2.2,3.6),2.55,4.4); p=vec3((S3.x-cs.x)*(.25+.5*b2)+cs.x*.5+c.x,min(c.y+.95,2.5),0.); rid=cel; }
        else { S3=vec3(cs.x,cs.y-.32,4.6); p=vec3(cs.x*.5+c.x,c.y,0.); rid=cel+l_seed(l); }
        vec3 ro=room(p,r,S3,office,rid,glow,lc,day,1.-smoothstep(16.,34.,ds)); in_=mix(in_,ro,nr); }
    #endif
    if(w.kind==3) in_=mix(vec3(.018,.022,.027)*day*(.8+.4*vColor.rgb),in_,V); // the panel hiding each floor
    vec2 hot=vec2((cc.x-(b3-.5)*w.hw*1.2)/1.1,(cc.y-mix(w.y0,w.y1,.62))/.8); vec3 cg=cl*lc*glow*thin*(.30+1.9*exp(-dot(hot,hot)*1.3)); // lit from behind
    in_=mix(in_,cg,cu); a=mix(a,cl*cu*sh*(1.-fs)*mix(.66,.40,big)*tint,G);
    // dust and frost gather in the lower corners
    float edge=min(xe,(c.y-w.y0)); if(w.kind!=3) in_+=day*vec3(.03,.033,.037)*uSno*smoothstep(.22,.0,edge)*near*(.4+.6*cn2(c*9.));
    gEnv=big>.5?1.9:.62; gF9=big>.5?1.:.55; gG=G; gSky=mix(w.kind==3?1.:1.-O*.85,ac.a,G); gSN=mix(gSN,vec2(tl.x*gFlip,tl.y)*.95,G); gLap*=1.-G; gRough*=1.-G;
    gIn=G*(in_*tint*(1.-fs)+ac.rgb*fs*mix(vec3(1.),tint,l==11?1.:.35*big));
  }
`;
