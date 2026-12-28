// Water thrown in the air: a torn sheet (the crown), falling drops drawn as short streaks, clumps of spray and a
// little mist. Everything flies on the graphics chip from where and when it was born; the processor only adds to it.
import * as THREE from 'three';
import { LEVEL } from './lake.js';
import { LEAN } from './lean.js';

const G = 9.81;
const FOG = `
  #ifdef USE_FOG
    float fk=1.-exp(-fogDensity*fogDensity*vD*vD); col=mix(col,fogColor,fk);
  #endif`;

export class Splash {
  constructor(scene, noise, thin = LEAN) {
    this.t = 0; this.until = 0; this.thin = thin;
    const uni = this.uni = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uLight: { value: new THREE.Color(1, 1, 1) } }]);
    uni.tN = { value: noise };
    // ---- drops, clumps, mist: one quad each
    const N = this.N = thin ? 500 : 1800;
    const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position);
    const attr = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.p0 = attr('p0', 3); this.v0 = attr('v0', 3); this.info = attr('info', 4); this.i = 0; this.lo = N; this.hi = 0;
    g.instanceCount = N;
    const m = new THREE.ShaderMaterial({
      uniforms: uni, fog: true, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 p0, v0; attribute vec4 info; uniform float uT; varying vec2 vU; varying float vA, vK, vD, vS;
        void main(){
          float age=uT-info.x, life=info.y, kind=info.w; vU=position.xy; vK=kind; vA=0.;
          if(age<0.||age>life||info.y<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
          // air holds back what is small
          float drag=kind<.5?.35:kind<1.5?1.4:3.2, e=(1.-exp(-drag*age))/drag, g=${G};
          vec3 p=p0+v0*e; p.y=p0.y+(v0.y+g/drag)*e-g/drag*age;
          if(kind>1.5) p.y=p0.y+v0.y*e-.25*age*age;
          vec3 v=v0*exp(-drag*age); v.y=(v0.y+g/drag)*exp(-drag*age)-g/drag;
          if(p.y<${LEVEL.toFixed(3)}-.06&&kind<1.5){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec4 mv=viewMatrix*vec4(p,1.); vec3 vv=(viewMatrix*vec4(v,0.)).xyz;
          float size=info.z*(kind>1.5?1.+age*2.2:kind>.5?1.+age*1.3:1.);
          vec2 q=position.xy*size;
          if(kind<.5){ // a streak along the way it flies, as a camera would smear it
            vec2 dir=vv.xy; float l=length(dir); dir=l>1e-3?dir/l:vec2(0.,1.);
            float stretch=size+min(l*.022,.35);
            q=dir*position.y*stretch+vec2(-dir.y,dir.x)*position.x*size*.55;
          }
          mv.xy+=q; vD=-mv.z; vS=fract(info.x*7.31+p0.x*3.7);
          vA=smoothstep(0.,.04,age)*(1.-smoothstep(life*.55,life,age))*smoothstep(.25,1.2,vD);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader: `uniform sampler2D tN; uniform vec3 uLight; uniform vec3 fogColor; uniform float fogDensity, uT; varying vec2 vU; varying float vA, vK, vD, vS;
        void main(){
          float r=length(vU)*2.; if(r>1.) discard;
          float a; vec3 col=uLight;
          if(vK<.5){ a=(1.-r*r)*.85; col*=1.05; }
          else {
            // a ragged clump: many small drops, not a ball
            float n=texture2D(tN,vU*(vK<1.5?1.3:.55)+vS*7.).b*.55+texture2D(tN,vU*(vK<1.5?3.1:1.4)-vS*3.).a*.55;
            a=(1.-smoothstep(.25,1.,r))*smoothstep(.34,.78,n)*(vK<1.5?.7:.13);
            col*=.9+.2*n;
          }
          a*=vA; if(a<.01) discard;
          ${FOG}
          gl_FragColor=vec4(col,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.drops = new THREE.Mesh(g, m); this.drops.name = 'splash-drops'; this.drops.frustumCulled = false; this.drops.renderOrder = 7; this.drops.visible = false;
    // ---- the crown: a sheet that rises out of the water and tears into holes and fingers
    const S = this.S = 4, SEG = thin ? 40 : 96, UP = thin ? 6 : 10;
    const c = new THREE.InstancedBufferGeometry(), pos = [], idx = [];
    for (let j = 0; j <= UP; j++) for (let i = 0; i <= SEG; i++) pos.push(i / SEG, j / UP, 0);
    for (let j = 0; j < UP; j++) for (let i = 0; i < SEG; i++) { const a = j * (SEG + 1) + i; idx.push(a, a + 1, a + SEG + 1, a + 1, a + SEG + 2, a + SEG + 1); }
    c.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); c.setIndex(idx);
    const sa = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(S * k), k); a.setUsage(THREE.DynamicDrawUsage); c.setAttribute(n, a); return a; };
    this.cc = sa('cc', 4); this.cs = sa('cs', 4); this.cd = sa('cd', 4); this.ci = 0; c.instanceCount = S;
    const cm = new THREE.ShaderMaterial({
      uniforms: uni, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 cc, cs, cd; uniform float uT; uniform sampler2D tN; varying vec3 vU; varying float vA, vD, vS;
        void main(){
          float age=uT-cc.w; float th=position.x*6.28318, v=position.y;
          if(age<0.||age>cd.w||cd.w<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec2 dir=vec2(cos(th),sin(th));
          // more is thrown forward and to the sides of the way it went in
          float fwd=dot(dir,cd.xy), side=1.-abs(fwd), k=1.+cd.z*(max(fwd,0.)*.8+side*.45-max(-fwd,0.)*.35);
          float n1=texture2D(tN,vec2(position.x*3.+cc.w*.13,.21)).a, n2=texture2D(tN,vec2(position.x*11.+cc.w*.37,.63)).a;
          float up=cs.w*k*(.55+.9*n1+.35*n2);
          float fly=age*v; // higher up the sheet left the water earlier in its flight
          float h=up*age-.5*${G}*age*age; h=max(h,0.);
          float rad=cs.x+cs.z*k*(age*(.35+.65*v))+v*v*.25*n2;
          vec3 p=vec3(cc.x+dir.x*rad, ${LEVEL.toFixed(3)}+h*v*(2.-v)-.03, cc.z+dir.y*rad);
          vec4 mv=viewMatrix*vec4(p,1.); vD=-mv.z; vU=vec3(position.x*(cs.x*6.+4.),v,age/cd.w); vS=cc.w;
          vA=smoothstep(0.,.05,age)*(1.-smoothstep(.55,1.,age/cd.w))*smoothstep(.4,1.6,vD);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader: `uniform sampler2D tN; uniform vec3 uLight; uniform vec3 fogColor; uniform float fogDensity; varying vec3 vU; varying float vA, vD, vS;
        void main(){
          float n=texture2D(tN,vec2(vU.x*.5+vS,vU.y*.55-vU.z*.6)).b, n2=texture2D(tN,vec2(vU.x*1.6-vS,vU.y*1.8-vU.z*1.3)).b, big=texture2D(tN,vec2(vU.x*.23+vS*.3,vU.y*.3)).a;
          // whole near the water, torn and stringy at the top, more torn as it ages
          float hold=1.02-vU.y*.62-vU.z*.75, body=n*.45+n2*.3+big*.35;
          float a=smoothstep(body-.22,body+.12,hold)*(.22+.45*n2)*vA;
          if(a<.012) discard;
          vec3 col=uLight*(.52+.48*smoothstep(.35,.95,n2)+.22*vU.y)*vec3(.93,.99,1.02);
          ${FOG}
          gl_FragColor=vec4(col,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.sheets = new THREE.Mesh(c, cm); this.sheets.name = 'splash-crown'; this.sheets.frustumCulled = false; this.sheets.renderOrder = 6.9; this.sheets.visible = false;
    scene.add(this.sheets, this.drops);
  }

  drop(x, y, z, vx, vy, vz, size, life, kind = 0) {
    const i = this.i = (this.i + 1) % this.N;
    this.p0.setXYZ(i, x, y, z); this.v0.setXYZ(i, vx, vy, vz); this.info.setXYZW(i, this.t + Math.random() * .03, life, size, kind);
    this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); this.until = Math.max(this.until, this.t + life + .1); this.drops.visible = true;
  }

  crown(x, z, r0, vr, vy, dx, dz, bias, life) {
    const i = this.ci = (this.ci + 1) % this.S;
    this.cc.setXYZW(i, x, 0, z, this.t); this.cs.setXYZW(i, r0, 0, vr, vy); this.cd.setXYZW(i, dx, dz, bias, life);
    for (const a of [this.cc, this.cs, this.cd]) a.needsUpdate = true;
    this.until = Math.max(this.until, this.t + life + .1); this.sheets.visible = true;
  }

  // something of this mass hits the water going this fast (m/s along, m/s down), this wide and long
  impact(x, z, dx, dz, speed, down, mass, width = .5, length = .5) {
    const e = Math.min(2.6, Math.pow(mass / 1400, .35) * (.35 + speed * .065 + down * .12)), big = mass > 500;
    if (e < .08) return;
    const r = (width + length) * .25;
    this.crown(x, z, r * .9, 1.1 + 1.5 * e, 2.2 + 2.6 * e, dx, dz, Math.min(1, speed / 9), .55 + .34 * e);
    if (big && e > .5) this.crown(x - dx * r * .4, z - dz * r * .4, r * .45, .5 + .6 * e, 3.5 + 2.6 * e, dx, dz, .25, .6 + .32 * e);
    const n = Math.round((this.thin ? .35 : 1) * (big ? 520 : 90) * Math.min(1.6, e));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, c = Math.cos(a), s = Math.sin(a), f = c * dx + s * dz, q = Math.random();
      const out = (.5 + q * 2.6) * e * (1 + Math.max(0, f) * Math.min(1, speed / 8)), up = (1 + Math.random() ** 1.6 * 5.2) * Math.sqrt(e);
      const rr = r * (.6 + Math.random() * .6), px = x + c * rr, pz = z + s * rr;
      const kind = i % 40 === 0 ? 2 : i % 5 === 0 ? 1 : 0;
      this.drop(px, LEVEL + .05 + Math.random() * .25 * e, pz, c * out + dx * speed * .2, kind === 2 ? up * .5 : up, s * out + dz * speed * .2,
        kind === 0 ? .018 + Math.random() ** 3 * .07 : kind === 1 ? .12 + Math.random() * .3 * Math.min(1.5, e) : .3 + Math.random() * .4 * e,
        kind === 2 ? .8 + Math.random() * .6 : .6 + Math.random() * .8, kind);
    }
  }

  // air coming out of a sinking car: the surface boils
  boil(x, z, rx, rz, strength = 1) {
    const burst = strength > 1, n = Math.round((this.thin ? 5 : 12) * strength);
    for (let i = 0; i < n; i++) {
      const px = x + (Math.random() - .5) * rx, pz = z + (Math.random() - .5) * rz;
      // small drops that hop; only the last great gulp throws water
      const big = burst && i % 4 === 0;
      this.drop(px, LEVEL + .02, pz, (Math.random() - .5) * .6, .4 + Math.random() * (burst ? 2.6 : .7), (Math.random() - .5) * .6,
        big ? .12 + Math.random() * .18 : .012 + Math.random() * .03, .3 + Math.random() * (burst ? .6 : .25), big ? 1 : 0);
    }
  }

  update(dt, sunColor, sunAmount, sky) {
    this.t += dt; this.uni.uT.value = this.t;
    if (!this.drops.visible && !this.sheets.visible) return;
    this.uni.uLight.value.copy(sky).multiplyScalar(.55).addScalar(.06);
    const k = .42 * sunAmount; this.uni.uLight.value.r += sunColor.r * k; this.uni.uLight.value.g += sunColor.g * k; this.uni.uLight.value.b += sunColor.b * k;
    if (this.hi >= this.lo) {
      for (const [a, s] of [[this.p0, 3], [this.v0, 3], [this.info, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * s, (this.hi - this.lo + 1) * s); a.needsUpdate = true; }
      this.lo = this.N; this.hi = 0;
    }
    if (this.t > this.until) this.drops.visible = this.sheets.visible = false;
  }
}
