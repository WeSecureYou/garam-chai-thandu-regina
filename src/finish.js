// The last step of the picture. Ambient shading, tone mapping and the colour grade used to be three full-screen passes;
// here they are one, which is what laptops with built-in graphics need.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { MOOD } from './daylight.js';

// At night the eye tells few colours, and what is blue looks brighter; what a lamp lights or a sign shows keeps its colour.
// Method ported from DeerRT (src/main.ts, MIT). c: the light as exposed; n: how dark it is outside, 0 to 1.
const EYE = `
vec3 nightEye( const in vec3 c, const in float n ) {
  float l = dot( c, vec3( .2126, .7152, .0722 ) ), m = max( c.r, max( c.g, c.b ) );
  return mix( c, l * vec3( .80, .97, 1.24 ), n * ( 1. - smoothstep( .02, .20, m ) ) );
}`;
const dark = new Float32Array(2); // shared by every material: three copies vectors, not plain arrays
for (const l of Object.values(THREE.ShaderLib)) if (l.uniforms.fogDensity) l.uniforms.uEye = { value: dark };
export const setEye = n => { dark[0] = .62 * n; };

// Phones draw everything in one pass, so the same film look sits in their tone mapping.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `uniform vec2 uEye;${EYE}
vec3 CustomToneMapping( vec3 color ) {
  if ( uEye.x > .01 ) color = nightEye( color * toneMappingExposure, uEye.x ) / toneMappingExposure;
  vec3 c=sqrt(max(AgXToneMapping(color*1.22),0.)); c=pow(c,vec3(.93)); float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,1.02-clamp(max(0.,c.g-max(c.r,c.b))*1.1+max(0.,c.b-c.r)*.20,0.,.30));
  c*=mix(vec3(.985,1.0,1.02),vec3(1.022,1.002,.966),smoothstep(.1,.62,l)); c=clamp(c,0.,1.); c=mix(c,c*c*(3.-2.*c),.35); c=c*.988+.012; // the deepest tones stay readable on a small screen
  return c*c; }`);

export class Finish extends Pass {
  constructor(occ) {
    super(); this.occ = occ; this.needsSwap = false;
    this.uniforms = { tDiffuse: { value: null }, tA: { value: null }, tD: { value: occ.capture.depthTexture }, uAO: { value: 0 }, uSunVis: { value: 0 }, uEye: { value: dark }, toneMappingExposure: { value: 1 }, uT: { value: 0 }, uN: { value: 0 }, uDof: { value: 0 }, uFoc: { value: 4 }, uG: MOOD.gold, uB: MOOD.dusk, uNear: { value: .12 }, uFar: { value: 6000 }, uPx: { value: new THREE.Vector2(1 / 1280, 1 / 720) } };
    this.material = new THREE.RawShaderMaterial({
      uniforms: this.uniforms, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'precision highp float;attribute vec3 position;attribute vec2 uv;varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp float; varying vec2 v; uniform highp sampler2D tDiffuse,tD; uniform sampler2D tA; uniform float uG,uB,uT,uN,uDof,uFoc,uNear,uFar,uAO,uSunVis; uniform vec2 uPx;
#include <tonemapping_pars_fragment>
#include <colorspace_pars_fragment>
float linZ(vec2 u){float d=texture2D(tD,u).r;return uNear*uFar/(uFar-d*(uFar-uNear));}
void main(){
  vec2 q=v-.5; float r2=dot(q,q);
  // no lens colour fringe: even 0.3 px splits a one-pixel twig into red and blue edges, which reads as a purple crown
  vec3 c=texture2D(tDiffuse,v).rgb;
  if(uDof>.01){
    float z=linZ(v), coc=smoothstep(uFoc+1.6,uFoc+16.,z)*uDof;
    if(coc>.01){
      vec2 rad=uPx*coc*3.2;
      vec3 bk=(min(texture2D(tDiffuse,v+vec2(rad.x,rad.y*.5)).rgb,4.)+min(texture2D(tDiffuse,v+vec2(-rad.x,rad.y*.5)).rgb,4.)+min(texture2D(tDiffuse,v+vec2(rad.x*.5,-rad.y)).rgb,4.)+min(texture2D(tDiffuse,v+vec2(-rad.x*.5,-rad.y)).rgb,4.))*.25;
      c=mix(c,bk,coc*.72);
    }
  }
  if(uAO>.5){
    vec2 oc=texture2D(tA,v).rg; float l=dot(c,vec3(.3,.59,.11));
    c*=mix(vec3(1.),mix(mix(vec3(.17,.155,.15),vec3(.11,.15,.23),uN),vec3(1.),oc.r),.92-.36*smoothstep(1.2,3.2,l))*mix(1.,oc.g,.56*uSunVis);
  }
  { vec2 e=uPx*.9; vec3 b=(texture2D(tDiffuse,v+vec2(e.x,0.)).rgb+texture2D(tDiffuse,v-vec2(e.x,0.)).rgb+texture2D(tDiffuse,v+vec2(0.,e.y)).rgb+texture2D(tDiffuse,v-vec2(0.,e.y)).rgb)*.25; vec3 m=texture2D(tDiffuse,v).rgb; c*=clamp(1.+(dot(m-b,vec3(.3,.59,.11)))/(dot(m+b,vec3(.3,.59,.11))+.02)*.13,.94,1.06); } // a touch crisper edges, no halos
  c*=1.+.4*(1.-uN)*(1.-smoothstep(1.2,2.4,linZ(v))); // the eye opens up for what is within arm's reach (a car's cabin)
  if(uEye.x>.01) c=nightEye(c*toneMappingExposure,uEye.x)/toneMappingExposure;
  c=sRGBTransferOETF(vec4(AgXToneMapping(c),1.)).rgb;
  c=pow(c,vec3(mix(.93,1.,uN))); // open shade by day without washing out contrast
  float l=dot(c,vec3(.299,.587,.114));
  // Film grade: calm neon greens, keep whites neutral and crisp, cool clean shade and natural contrast.
  float grn=max(0.,c.g-max(c.r,c.b)), blu=max(0.,c.b-c.r);
  c=mix(vec3(l),c,mix(1.02,1.04,uN)-clamp(grn*1.1+blu*.20,0.,.30)*(1.-uN));
  // cool in the shade, a touch warm where light falls: snow reads white, not blue
  c*=mix(mix(vec3(.985,1.0,1.02),vec3(.97,.99,1.035),uN),mix(vec3(1.022,1.002,.966),vec3(1.012,1.0,.985),uN),smoothstep(.1,.62,l));
  // golden hour: gold where the sun falls, blue between, and a little more colour in both
  c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.+.16*uG);
  c*=mix(vec3(1.),mix(vec3(.972,.992,1.04),vec3(1.075,1.005,.90),smoothstep(.2,.68,l)),uG);
  // blue hour: the open shade goes blue, what the lamps and windows light stays warm
  c*=mix(vec3(1.),mix(vec3(.86,.95,1.14),vec3(1.02,1.0,.98),smoothstep(.3,.75,l)),uB);
  c=clamp(c,0.,1.);
  c=mix(c,c*c*(3.-2.*c),mix(.34,.22,uN));
  c=c*(1.-.012)+vec3(.012)*(1.-.5*uN);
  c*=1.-r2*mix(.46,.40,uN);
  // a screen has 256 steps and a smooth sky shows each as a line: noise of one step hides them, more would only be grain (after DeerRT, src/main.ts, MIT)
  c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(uT*24.)*5.588,vec2(.06711056,.00583715))))-.5)/255.;
  gl_FragColor=vec4(c,1.);
}` });
    this.quad = new FullScreenQuad(this.material);
  }
  render(r, out, inp) {
    const u = this.uniforms, o = this.occ; u.toneMappingExposure.value = r.toneMappingExposure;
    // nothing ran in between: read the captured scene itself and shade it here
    u.uAO.value = o.direct ? 1 : 0; u.tA.value = o.a.texture; u.uSunVis.value = o.shade ?? o.sunVis; u.tDiffuse.value = o.direct ? o.capture.texture : inp.texture;
    r.setRenderTarget(this.renderToScreen ? null : out); this.quad.render(r);
  }
  dispose() { this.material.dispose(); this.quad.dispose(); }
}
