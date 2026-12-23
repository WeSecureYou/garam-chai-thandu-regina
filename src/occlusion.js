// Screen-space contact shadows from depth alone: half resolution, blurred along edges, multiplied over the frame.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = 'uniform highp sampler2D tD;uniform float n,f;uniform vec2 px,pj;float Z(vec2 u){float d=texture2D(tD,u).r;return n*f/(f-d*(f-n));}vec3 P(vec2 u){float z=Z(u);return vec3((u*2.-1.)*pj*z,z);}';
export class Occlusion extends Pass {
  constructor(cam, taps = 10) {
    super(); this.cam = cam; const u = () => ({ tD: { value: null }, tA: { value: null }, tC: { value: null }, n: { value: .1 }, f: { value: 1 }, px: { value: new THREE.Vector2() }, pj: { value: new THREE.Vector2() }, dir: { value: new THREE.Vector2() } }); const m = (fs, D) => new THREE.ShaderMaterial({ uniforms: u(), vertexShader: VS, fragmentShader: fs, defines: D, depthTest: false, depthWrite: false, toneMapped: false });
    this.ao = m(`varying vec2 v;${DEPTH}
      void main(){ vec3 p=P(v); if(p.z>150.){gl_FragColor=vec4(1.);return;} vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y)); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)); if(N.z>0.)N=-N;
        float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,o=0.; for(int i=0;i<TAPS;i++){float t=(float(i)+.5)/float(TAPS),R=mix(.12,1.5,t*t),an=ph+float(i)*2.39996; vec2 q=v+vec2(cos(an),sin(an))*R/(pj*p.z*2.); vec3 w=P(q)-p; float l2=dot(w,w); o+=max(0.,dot(w,N)-.02-.0015*p.z)/(l2+.06)*step(l2,R*R*3.)*(.35+R*.65); }
        float k=clamp(1.-o*1.25/float(TAPS)*2.,0.,1.); gl_FragColor=vec4(mix(k,1.,smoothstep(90.,150.,p.z)));}`, { TAPS: taps });
    this.bl = m(`varying vec2 v;uniform sampler2D tA;uniform vec2 dir;${DEPTH} void main(){float z=Z(v),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=v+dir*float(i);float k=exp(-float(i*i)*.12)*exp(-abs(Z(u)-z)*6./(.4+z*.06));s+=texture2D(tA,u).r*k;w+=k;}gl_FragColor=vec4(s/w);}`);
    this.mx = m('varying vec2 v;uniform sampler2D tC,tA;void main(){vec4 c=texture2D(tC,v);float a=texture2D(tA,v).r;float l=dot(c.rgb,vec3(.3,.59,.11));gl_FragColor=vec4(c.rgb*mix(vec3(1.),mix(vec3(.10,.13,.20),vec3(1.),a),.9-.35*smoothstep(1.2,3.,l)),c.a);}');
    const T = () => new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: false }); this.a = T(); this.b = T(); this.q = new FullScreenQuad();
  }
  setSize(w, h) { this.w = Math.max(2, w >> 1); this.h = Math.max(2, h >> 1); this.a.setSize(this.w, this.h); this.b.setSize(this.w, this.h); }
  render(r, out, inp) {
    const c = this.cam, d = inp.depthTexture, th = Math.tan(c.fov * Math.PI / 360); for (const m of [this.ao, this.bl]) { const u = m.uniforms; u.tD.value = d; u.n.value = c.near; u.f.value = c.far; u.px.value.set(1 / this.w, 1 / this.h); u.pj.value.set(th * c.aspect, th); }
    const go = (m, t) => { this.q.material = m; r.setRenderTarget(t); this.q.render(r); }; go(this.ao, this.a); this.bl.uniforms.tA.value = this.a.texture; this.bl.uniforms.dir.value.set(1 / this.w, 0); go(this.bl, this.b); this.bl.uniforms.tA.value = this.b.texture; this.bl.uniforms.dir.value.set(0, 1 / this.h); go(this.bl, this.a); this.mx.uniforms.tC.value = inp.texture; this.mx.uniforms.tA.value = this.a.texture; go(this.mx, this.renderToScreen ? null : out);
  }
  dispose() { for (const o of [this.a, this.b, this.ao, this.bl, this.mx, this.q]) o.dispose(); }
}
