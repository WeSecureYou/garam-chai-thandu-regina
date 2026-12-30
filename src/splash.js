// Water thrown in the air: a torn sheet (the crown), falling drops drawn as short streaks, clumps of spray and a
// little mist. Everything flies on the graphics chip from where and when it was born; the processor only adds to it.
// Sideways-thrown spray wings, air-dragged ballistic clumps and fall-back landing rings ported in method from
// three-waterworks (src/spray-cloud.ts, src/wheel-spray.ts, MIT License).
import * as THREE from 'three';
import { LEVEL } from './lake.js';
import { LEAN } from './lean.js';

const G = 9.81;
const FALL_CAP = 64;
const FOG = `
  #ifdef USE_FOG
    float fk=1.-exp(-fogDensity*fogDensity*vD*vD); col=mix(col,fogColor,fk);
  #endif`;

export class Splash {
  constructor(scene, noise, thin = LEAN) {
    this.t = 0; this.until = 0; this.thin = thin;
    this.onLand = null;
    this._fall = new Float32Array(FALL_CAP * 5); // [x, z, rad, amp, tLeft] pre-allocated (zero GC)
    this._fallN = 0;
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
            // ragged water spray mist/clump from multi-scale soft blotches (no Voronoi Swiss-cheese holes)
            float n1=texture2D(tN,vU*(vK<1.5?1.15:.52)+vS*7.).a;
            float n2=texture2D(tN,vU*(vK<1.5?2.7:1.25)-vS*3.+vec2(.37,.19)).a;
            float n=n1*.62+n2*.38;
            a=(1.-smoothstep(.15,1.,r))*smoothstep(.26,.76,n)*(vK<1.5?.62:.16);
            col*=.92+.18*n;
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
          // more is thrown forward and aggressively out to the sides of the way it went in
          float fwd=dot(dir,cd.xy), side=1.-abs(fwd), k=1.+cd.z*(max(fwd,0.)*.72+side*1.05-max(-fwd,0.)*.38);
          float n1=texture2D(tN,vec2(position.x*3.+cc.w*.13,.21)).a, n2=texture2D(tN,vec2(position.x*11.+cc.w*.37,.63)).a;
          float up=cs.w*k*(.55+.9*n1+.35*n2);
          float h=up*age-.5*${G}*age*age; h=max(h,0.);
          float rad=cs.x+cs.z*k*(age*(.42+.72*v)*(1.+.28*side))+v*v*.28*n2;
          vec3 p=vec3(cc.x+dir.x*rad, ${LEVEL.toFixed(3)}+h*v*(2.-v)-.03, cc.z+dir.y*rad);
          vec4 mv=viewMatrix*vec4(p,1.); vD=-mv.z; vU=vec3(position.x*(cs.x*6.+4.),v,age/cd.w); vS=cc.w;
          vA=smoothstep(0.,.05,age)*(1.-smoothstep(.55,1.,age/cd.w))*smoothstep(.4,1.6,vD);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader: `uniform sampler2D tN; uniform vec3 uLight; uniform vec3 fogColor; uniform float fogDensity; varying vec3 vU; varying float vA, vD, vS;
        void main(){
          float n1=texture2D(tN,vec2(vU.x*.48+vS,vU.y*.52-vU.z*.55)).a;
          float n2=texture2D(tN,vec2(vU.x*1.55-vS,vU.y*1.75-vU.z*1.25)+vec2(.23,.41)).a;
          float big=texture2D(tN,vec2(vU.x*.21+vS*.3,vU.y*.28)).a;
          // whole near the water, torn into feathery liquid fingers at the top (no circular Voronoi holes)
          float hold=1.08-vU.y*.66-vU.z*.74, body=n1*.42+n2*.30+big*.28;
          float a=smoothstep(body-.26,body+.16,hold)*(.24+.48*n2)*vA;
          if(a<.012) discard;
          vec3 col=uLight*(.58+.44*smoothstep(.28,.92,n2)+.24*vU.y)*vec3(.94,.99,1.02);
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

  // schedule a secondary ripple + drifting foam bloom when thrown spray falls back onto the surface
  _planLand(x, z, r, amp, delay) {
    if (!this.onLand || this._fallN >= FALL_CAP) return;
    const o = this._fallN++ * 5;
    this._fall[o] = x; this._fall[o + 1] = z; this._fall[o + 2] = r; this._fall[o + 3] = amp; this._fall[o + 4] = delay;
  }

  // something of this mass hits the water going this fast (m/s along, m/s down), this wide and long
  impact(x, z, dx, dz, speed, down, mass, width = .5, length = .5) {
    const e = Math.min(2.6, Math.pow(mass / 1400, .35) * (.38 + speed * .072 + down * .13)), big = mass > 500;
    if (e < .08) return;
    const r = (width + length) * .25, bias = Math.min(1, speed / 8), sx = dz, sz = -dx;
    this.crown(x, z, r * .92, 1.35 + 1.85 * e, 2.3 + 2.75 * e, dx, dz, bias, .6 + .36 * e);
    if (big && e > .45) this.crown(x - dx * r * .35, z - dz * r * .35, r * .5, .85 + .95 * e, 3.6 + 2.6 * e, dx, dz, .45, .68 + .34 * e);
    const n = Math.round((this.thin ? .34 : 1) * (big ? 580 : 105) * Math.min(1.6, e));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, c = Math.cos(a), s = Math.sin(a), f = c * dx + s * dz, lat = 1 - Math.abs(f), q = Math.random();
      // Bias spray strongly outward to the sides (V-wings) as well as ahead
      const sideBoost = 1 + lat * (.65 + bias * .65) + Math.max(0, f) * bias * .5;
      const out = (.65 + q * 3.1) * e * sideBoost;
      const up = (1.15 + Math.random() ** 1.45 * 5.1) * Math.sqrt(e) * (.82 + .35 * lat);
      const rr = r * (.58 + Math.random() * .65), px = x + c * rr, pz = z + s * rr;
      const kind = i % 36 === 0 ? 2 : i % 4 === 0 ? 1 : 0;
      const vx = c * out + dx * speed * .18, vz = s * out + dz * speed * .18;
      this.drop(px, LEVEL + .05 + Math.random() * .24 * e, pz, vx, kind === 2 ? up * .45 : up, vz,
        kind === 0 ? .020 + Math.random() ** 3 * .072 : kind === 1 ? .14 + Math.random() * .32 * Math.min(1.5, e) : .34 + Math.random() * .42 * e,
        kind === 2 ? .9 + Math.random() * .65 : .65 + Math.random() * .82, kind);
    }
    // Schedule drifting-foam landing rings where the sideways thrown spray falls back into the lake
    if (this.onLand) {
      const pairs = big ? 4 : 3;
      for (let i = 0; i < pairs; i++) {
        const t = (i + .45) / pairs;
        const vy = (1.9 + 2.5 * Math.sqrt(e)) * (.68 + .42 * t);
        const delay = Math.min(1.35, Math.max(.32, 2 * vy / G * .88));
        const drag = 1.1, travel = (1 - Math.exp(-drag * delay)) / drag;
        const lat = (1.6 + 2.8 * e) * (.55 + .65 * t), fwd = (.2 + .9 * bias) * e * (1 - t * .5);
        for (const sd of [-1, 1]) {
          this._planLand(x + sx * sd * lat * travel + dx * fwd, z + sz * sd * lat * travel + dz * fwd,
            (big ? .85 : .42) + .45 * t * e, (big ? .78 : .46) * (1 - t * .32), delay);
        }
      }
      // Central fallback boil ring
      this._planLand(x + dx * r * .3, z + dz * r * .3, r * .95 + .4, Math.min(1, .55 * e), .42);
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
    if (this._fallN > 0 && this.onLand) {
      const F = this._fall;
      let w = 0;
      for (let i = 0; i < this._fallN; i++) {
        const o = i * 5, left = F[o + 4] - dt;
        if (left <= 0) this.onLand(F[o], F[o + 1], F[o + 2], F[o + 3]);
        else { const d = w++ * 5; if (d !== o) { F[d] = F[o]; F[d + 1] = F[o + 1]; F[d + 2] = F[o + 2]; F[d + 3] = F[o + 3]; } F[d + 4] = left; }
      }
      this._fallN = w;
    }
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
