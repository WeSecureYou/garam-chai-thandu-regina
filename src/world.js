// Regina from OpenStreetMap: ground, roads, buildings, storefront signs, snow, streamed in tiles.
import { buildLandmark } from './landmarks.js';
import * as THREE from 'three';
import { L, facadeMaterial } from './citytex.js';
import { SCAN_GLSL, scanUniforms } from './scans.js';
import { addIcicleRow, addWindowRelief, addFireEscape, addDownpipe, addRoofClutter, addHouseDetails } from './facade.js';
export const TILE = 250;
export const hash = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const undelta = a => { const n = a.length / 2, o = new Float32Array(a.length); let x = 0, z = 0; for (let i = 0; i < n; i++) { x += a[i * 2]; z += a[i * 2 + 1]; o[i * 2] = x / 10; o[i * 2 + 1] = z / 10; } return o; };
export function parseMap(m) {
  const M = { names: m.names, bounds: m.bounds, places: m.places, landmarks: m.landmarks, nodes: undelta(m.nodes), signs: m.signs, rails: m.rails.map(undelta), signals: new Set(m.signals) };
  M.edges = m.edges.map((e, id) => { const p = undelta(e[8]), n = p.length / 2, cum = new Float32Array(n); for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); return { id, a: e[0], b: e[1], c: e[2], w: e[3] / 10, one: e[4], lanes: e[5], n: e[6], main: e[7], p, cum, len: cum[n - 1] }; }).filter(e => e.len > .5);
  M.adj = Array.from({ length: M.nodes.length / 2 }, () => []); M.edges.forEach((e, i) => { e.id = i; if (e.a >= 0 && e.c < 4) { M.adj[e.a].push(e); M.adj[e.b].push(e); } });
  M.areas = m.areas.map(a => ({ k: a[0], n: a[1], p: undelta(a[2]) }));
  M.blds = m.buildings.map((b, i) => { const p = undelta(b[4]); let x = 0, z = 0, r = 0; const n = p.length / 2; for (let k = 0; k < n; k++) { x += p[k * 2] / n; z += p[k * 2 + 1] / n; } for (let k = 0; k < n; k++) r = Math.max(r, Math.hypot(p[k * 2] - x, p[k * 2 + 1] - z)); return { i, k: b[0], h: b[1] / 10, f: b[2], n: b[3], p, x, z, r }; });
  // node radius
  M.nr = new Float32Array(M.adj.length); M.adj.forEach((k, i) => { let r = 0; for (const e of k) r = Math.max(r, e.w / 2); M.nr[i] = k.length >= 3 ? r + .5 : 0; });
  return M;
}
export function sampleEdge(e, s, out = {}) { // position + tangent at distance s
  s = Math.max(0, Math.min(e.len, s)); let i = 1; while (i < e.cum.length - 1 && e.cum[i] < s) i++; const t = (s - e.cum[i - 1]) / (e.cum[i] - e.cum[i - 1] || 1), p = e.p, x0 = p[i * 2 - 2], z0 = p[i * 2 - 1], dx = p[i * 2] - x0, dz = p[i * 2 + 1] - z0, l = Math.hypot(dx, dz) || 1; out.x = x0 + dx * t; out.z = z0 + dz * t; out.dx = dx / l; out.dz = dz / l; return out;
}
// ---------- spatial hash of wall segments
export class Walls {
  constructor(M) { this.C = 16; this.g = new Map(); this.box = []; for (const b of M.blds) { const n = b.p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.add(b.p[i * 2], b.p[i * 2 + 1], b.p[j * 2], b.p[j * 2 + 1], b.h, b); } } }
  key(i, j) { return (i + 4096) * 8192 + j + 4096; }
  add(x0, z0, x1, z1, h, b) { const C = this.C, s = [x0, z0, x1, z1, h, b], a = Math.floor(Math.min(x0, x1) / C), c = Math.floor(Math.max(x0, x1) / C), d = Math.floor(Math.min(z0, z1) / C), e = Math.floor(Math.max(z0, z1) / C); for (let i = a; i <= c; i++) for (let j = d; j <= e; j++) { const k = this.key(i, j); let q = this.g.get(k); if (!q) this.g.set(k, q = []); q.push(s); } return s; }
  remove(s) { for (const q of this.g.values()) { const i = q.indexOf(s); if (i >= 0) q.splice(i, 1); } }
  // push a circle out of walls; returns summed normal or null
  push(p, r, y = 0) { const C = this.C; let hit = null; for (let i = Math.floor((p.x - r) / C); i <= Math.floor((p.x + r) / C); i++) for (let j = Math.floor((p.z - r) / C); j <= Math.floor((p.z + r) / C); j++) { const q = this.g.get(this.key(i, j)); if (!q) continue; for (const s of q) { if (y > s[4]) continue; const dx = s[2] - s[0], dz = s[3] - s[1], l = dx * dx + dz * dz || 1; let t = ((p.x - s[0]) * dx + (p.z - s[1]) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = p.x - s[0] - dx * t, ez = p.z - s[1] - dz * t, d = Math.hypot(ex, ez); if (d < r && d > 1e-5) { p.x += ex / d * (r - d); p.z += ez / d * (r - d); hit = hit || { x: 0, z: 0 }; hit.x += ex / d; hit.z += ez / d; } } } if (hit) { const l = Math.hypot(hit.x, hit.z) || 1; hit.x /= l; hit.z /= l; } return hit; }
  ray(x, z, dx, dz, max) { const C = this.C; let best = max; const n = Math.ceil(max / C) * 2 + 2, seen = new Set(); for (let k = 0; k <= n; k++) { const t = max * k / n, key = this.key(Math.floor((x + dx * t) / C), Math.floor((z + dz * t) / C)); if (seen.has(key)) continue; seen.add(key); const q = this.g.get(key); if (!q) continue; for (const s of q) { if (s[4] < 2) continue; const sx = s[2] - s[0], sz = s[3] - s[1], d = dx * sz - dz * sx; if (Math.abs(d) < 1e-9) continue; const a = ((s[0] - x) * sz - (s[1] - z) * sx) / d, b = ((s[0] - x) * dz - (s[1] - z) * dx) / d; if (a > 0 && a < best && b >= 0 && b <= 1) best = a; } } return best; }
  inside(M, x, z) { const q = this.g.get(this.key(Math.floor(x / this.C), Math.floor(z / this.C))); const seen = new Set(); if (q) for (const s of q) if (s[5]) seen.add(s[5]); for (const b of seen) if (pip(x, z, b.p)) return b; return null; }
}
export const pip = (x, z, p) => { let c = false; const n = p.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const zi = p[i * 2 + 1], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (p[j * 2] - p[i * 2]) * (z - zi) / (zj - zi) + p[i * 2]) c = !c; } return c; };
// ---------- road lookup
export class RoadGrid {
  constructor(M) { this.C = 60; this.g = new Map(); for (const e of M.edges) for (let i = 1; i < e.cum.length; i++) { const x0 = e.p[i * 2 - 2], z0 = e.p[i * 2 - 1], x1 = e.p[i * 2], z1 = e.p[i * 2 + 1], n = Math.ceil((e.cum[i] - e.cum[i - 1]) / this.C) + 1; const seen = new Set(); for (let k = 0; k <= n; k++) { const q = Math.floor((x0 + (x1 - x0) * k / n) / this.C) + ',' + Math.floor((z0 + (z1 - z0) * k / n) / this.C); if (seen.has(q)) continue; seen.add(q); let a = this.g.get(q); if (!a) this.g.set(q, a = []); a.push([e, i]); } } }
  near(x, z, f, R = 1) { let bd = 1e9, b = null; const cx = Math.floor(x / this.C), cz = Math.floor(z / this.C); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const [e, k] of this.g.get((cx + i) + ',' + (cz + j)) || []) { if (f && !f(e)) continue; const x0 = e.p[k * 2 - 2], z0 = e.p[k * 2 - 1], dx = e.p[k * 2] - x0, dz = e.p[k * 2 + 1] - z0, l = dx * dx + dz * dz || 1; let t = ((x - x0) * dx + (z - z0) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t); if (d < bd) { bd = d; b = { e, d, s: e.cum[k - 1] + Math.sqrt(l) * t, x: x0 + dx * t, z: z0 + dz * t }; } } return b; }
}
// ---------- ground
const GL = { park: 0, pitch: 1, parking: 2, ice: 3, rail: 4, walk: 5, service: 6, minor: 7, major: 8, joint: 9, ped: 10 };
function groundMesh(M, U) {
  const pos = [], a1 = [], a2 = [], idx = []; const v = (x, z, l, u, s, w, ln, one, r0, r1, len) => { pos.push(x, 0, z); a1.push(l, u, s, w); a2.push(ln + (one ? 100 : 0), r0, r1, len); return pos.length / 3 - 1; };
  const ribbon = (p, cum, hw, l, w, ln, one, r0, r1, len) => { const n = p.length / 2; let pl = -1, pr = -1; for (let i = 0; i < n; i++) { let ax = 0, az = 0, bx = 0, bz = 0; if (i > 0) { ax = p[i * 2] - p[i * 2 - 2]; az = p[i * 2 + 1] - p[i * 2 - 1]; const q = Math.hypot(ax, az) || 1; ax /= q; az /= q; } if (i < n - 1) { bx = p[i * 2 + 2] - p[i * 2]; bz = p[i * 2 + 3] - p[i * 2 + 1]; const q = Math.hypot(bx, bz) || 1; bx /= q; bz /= q; } let tx = ax + bx, tz = az + bz; const q = Math.hypot(tx, tz) || 1; tx /= q; tz /= q; const c = i > 0 && i < n - 1 ? Math.max(.6, tx * bx + tz * bz) : 1, h = hw / c, nx = -tz * h, nz = tx * h; const a = v(p[i * 2] + nx, p[i * 2 + 1] + nz, l, hw, cum[i], w, ln, one, r0, r1, len), b = v(p[i * 2] - nx, p[i * 2 + 1] - nz, l, -hw, cum[i], w, ln, one, r0, r1, len); if (i) idx.push(pl, a, pr, a, b, pr); pl = a; pr = b; } };
  const poly = (p, l) => { const c = []; for (let i = 0; i < p.length; i += 2) c.push(new THREE.Vector2(p[i], p[i + 1])); let t; try { t = THREE.ShapeUtils.triangulateShape(c, []); } catch { return; } const o = pos.length / 3; c.forEach(q => v(q.x, q.y, l, q.x, q.y, 0, 0, 0, 0, 0, 0)); const cw = THREE.ShapeUtils.area(c) > 0; t.forEach(f => cw ? idx.push(o + f[0], o + f[2], o + f[1]) : idx.push(o + f[0], o + f[1], o + f[2])); };
  const disc = (x, z, r, l) => { const o = v(x, z, l, x, z, 0, 0, 0, 0, 0, 0); for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.2832; v(x + Math.cos(a) * r, z + Math.sin(a) * r, l, x, z, 0, 0, 0, 0, 0, 0); if (i) idx.push(o, o + i + 1, o + i); } };
  const ord = { p: 0, f: 1, k: 2, w: 3 }; [...M.areas].sort((a, b) => ord[a.k] - ord[b.k]).forEach(a => poly(a.p, [GL.park, GL.pitch, GL.parking, GL.ice][ord[a.k]]));
  for (const r of M.rails) { const n = r.length / 2, c = new Float32Array(n); for (let i = 1; i < n; i++) c[i] = c[i - 1] + Math.hypot(r[i * 2] - r[i * 2 - 2], r[i * 2 + 1] - r[i * 2 - 1]); ribbon(r, c, 1.9, GL.rail, 3.8, 0, 0, 0, 0, c[n - 1]); }
  for (const e of M.edges) if (e.c <= 3) ribbon(e.p, e.cum, e.w / 2 + 2.6, GL.walk, e.w + 5.2, 0, 0, 0, 0, e.len);
  M.nr.forEach((r, i) => { if (r) disc(M.nodes[i * 2], M.nodes[i * 2 + 1], r + 2.6, GL.walk); });
  for (const c of [5, 4, 3, 2, 1, 0]) for (const e of M.edges) if (e.c === c) { const f = i => i < 0 ? 0 : M.nr[i] * (M.signals.has(i) ? 1 : -1); ribbon(e.p, e.cum, e.w / 2, c === 5 ? GL.ped : c === 4 ? GL.service : c === 3 ? GL.minor : GL.major, e.w, e.lanes, e.one, f(e.a), f(e.b), e.len); }
  M.nr.forEach((r, i) => { if (r) disc(M.nodes[i * 2], M.nodes[i * 2 + 1], r - .3, GL.joint); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('a1', new THREE.Float32BufferAttribute(a1, 4)); g.setAttribute('a2', new THREE.Float32BufferAttribute(a2, 4)); g.setIndex(idx);
  const noise = noiseTex(); const m = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  U.uCloudT ||= { value: 0 };
  U.uCloud ||= { value: 0.28 };
  U.sunDir ||= { value: new THREE.Vector3(0.3, 0.4, -0.8).normalize() };
  U.uSunCol ||= { value: new THREE.Color('#ffd9a0') };
  U.uHorCol ||= { value: new THREE.Color('#b4d8f5') };
  const hiSparkle = U.rooms ? 1 : 0;
  const inject = base => sh => {
    scanUniforms(sh);
    Object.assign(sh.uniforms, {
      tN: { value: noise },
      uSnow: U.snow,
      uWet: U.wet,
      uCloudT: U.uCloudT,
      uCloud: U.uCloud,
      uSunDir: U.sunDir,
      uGlowCol: U.uSunCol,
      uFogCol: U.uHorCol,
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${base ? '' : 'attribute vec4 a1,a2; varying vec4 v1,v2;'} varying vec2 vW;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${base ? '' : 'v1=a1;v2=a2;'} vW=(modelMatrix*vec4(position,1.)).xz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        ${base ? 'vec4 v1=vec4(-1.);vec4 v2=vec4(0.);' : 'varying vec4 v1,v2;'}
        varying vec2 vW;
        uniform sampler2D tN;
        uniform float uSnow,uWet,uCloud,uCloudT;
        uniform vec3 uSunDir,uGlowCol,uFogCol;
        ${SCAN_GLSL}
        float gR,gH; vec2 gN;
        vec2 sN(vec2 p,int k){vec2 n=scN(p,k);return vec2(n.x,-n.y);}
        vec2 sNr(vec2 p,int k){vec2 n=sN(p,k);return vec2(-n.y,n.x);}
        float bnd(float x,float c,float w){float f=fwidth(x)+.012;return smoothstep(w+f,w,abs(x-c));}
        float gh2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float gn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh2(i),gh2(i+vec2(1.,0.)),f.x),mix(gh2(i+vec2(0.,1.)),gh2(i+vec2(1.,1.)),f.x),f.y);}
      `)
      .replace('#include <map_fragment>', `
        float uDay=smoothstep(-.1,.12,uSunDir.y);
        vec2 uCloudOff=vec2(uCloudT*.8,uCloudT*.4);
        vec4 n1=texture2D(tN,vW*.013),n2=texture2D(tN,vW*.11),n3=texture2D(tN,vW*.9);
        float l=floor(v1.x+.5),u=v1.y,s=v1.z,w=v1.w;
        float big=n1.r*.6+n2.g*.4; gH=n2.r+n3.r*.4;
        float distC=distance(vW,cameraPosition.xz);
        float far=smoothstep(40.,160.,distC); vec2 pr=vec2(vW.y,-vW.x);
        vec3 sd=mix(scD(vW/3.4,0),scD(pr/8.3+.37,0),.5);
        vec3 crust=mix(scD(vW/2.3,1),scD(pr/6.1+.2,1),.45);
        float cl=dot(crust,vec3(.33));
        // Wind-sculpted sastrugi snow drift ridges (prevailing NW prairie wind)
        vec2 wRot=vec2(vW.x*.88+vW.y*.47,-vW.x*.47+vW.y*.88);
        float sas1=sin(wRot.y*.22+n1.g*5.2)*.5+.5;
        float sas2=texture2D(tN,vec2(wRot.x*.018,wRot.y*.065)).r;
        float sastrugi=mix(.91,1.06,sas1*.55+sas2*.45);
        vec3 snow=mix(vec3(.65,.70,.79),vec3(.86,.885,.92),clamp(big+n3.g*.18,0.,1.))*mix(clamp(sd,vec3(.55),vec3(1.2)),vec3(1.),far*.55)*mix(1.,.9+.1*cl,.6*(1.-far))*mix(1.,sastrugi,smoothstep(.5,2.5,distC)*.85);
        vec2 snN=(sN(vW/3.4,0)+sNr(pr/8.3+.37,0)*1.3+sN(vW/2.3,1)*.26)*(1.-far*.78);
        // Sastrugi slope normal
        vec2 sasSlope=vec2(-0.47,0.88)*cos(wRot.y*.22+n1.g*5.2)*.22*(1.-far*.65);
        gN=snN*.72+sasSlope;
        vec3 c=snow; gR=.79;
        // Snow cover micro-glint / ice sparkle (med/high only)
        ${hiSparkle ? `
        { vec2 sg=floor(vW*9.5); float spk=gh2(sg);
          if(spk>.962){
            vec3 vd3=normalize(vec3(cameraPosition.x-vW.x,cameraPosition.y,cameraPosition.z-vW.y));
            float gl=pow(max(0.,dot(reflect(-uSunDir,normalize(vec3((spk-.98)*6.,1.,(fract(spk*17.)-.5)*6.))),vd3)),22.);
            float nearF=(1.-smoothstep(4.,42.,distC))*uDay;
            c+=vec3(1.,.97,.92)*gl*nearF*2.4;
          }
        }` : ''}
        if(l==0.){
          // Park snow with trodden footpaths & dry golden prairie grass tufts peeking through
          float g=smoothstep(.56,.70,n2.r*.68+n3.b*.36);
          c=mix(snow,vec3(.58,.49,.33),g*.38*(1.-uSnow*.75));
          float path=smoothstep(.045,.008,abs(sin(vW.x*.04+n1.r*1.8)-.15+cos(vW.y*.035)*.45));
          c=mix(c,mix(vec3(.42,.40,.38),snow,.48),path*.55*(1.-uSnow*.65));
        }
        else if(l==1.){c=mix(snow,vec3(.86,.9,.93),.5);}
        else if(l<0.){
          // Open prairie base ground: subtle sastrugi wind streaks + sparse dry grass wisps
          float gr=smoothstep(.68,.80,n1.b*.45+n2.r*.35+n3.g*.22);
          c=mix(snow,vec3(.56,.47,.31),gr*.28*(1.-uSnow*.8));
        }
        else if(l>=2.){
          vec3 ad=mix(scD(vW/3.1,2),scD(pr/7.7+.6,2),.45);
          vec3 asp=mix(vec3(.062,.064,.068),vec3(.108,.110,.116),n2.b)*mix(ad,vec3(1.),far*.5);
          // Procedural frost cracks crisscrossing cold asphalt
          float crack=smoothstep(.018,.002,abs(n2.r-.5)+abs(n3.b-.5)*.28);
          asp=mix(asp,asp*.45,crack*.65*(1.-far));
          vec2 aN=sN(vW/3.1,2)*.55*(1.-far);
          float al=dot(ad,vec3(.33)); float cover=0.; gR=.86;
          if(l==2.){
            // Parking lot: painted stalls, oil drip dark centers, packed wheel lanes
            cover=smoothstep(.34,.60,big+n3.r*.15-.03);
            vec2 q=vec2(fract(vW.x/2.8)*2.8-1.4,mod(vW.y,17.));
            float oil=smoothstep(1.1,.25,length(vec2(q.x,q.y-4.2)))+smoothstep(1.1,.25,length(vec2(q.x,q.y-12.8)));
            asp*=(1.-oil*.26);
            float stallLine=bnd(q.x,0.,.065)*step(5.5,abs(q.y-8.5))*(.55+.45*n2.g);
            asp=mix(asp,vec3(.78,.76,.72),stallLine*.72);
            float aisleLine=bnd(abs(q.y-8.5),2.8,.07)*step(.3,fract(vW.x/3.));
            asp=mix(asp,vec3(.78,.68,.24),aisleLine*.35);
          }
          else if(l==3.){
            vec3 ice=mix(vec3(.44,.60,.72),vec3(.74,.84,.9),n1.g);
            float cr=smoothstep(.022,.0,abs(texture2D(tN,vW*.035).b-.5))*.6+smoothstep(.02,.0,abs(n2.b-.5))*.25;
            asp=mix(ice,vec3(.95),cr);cover=smoothstep(.42,.6,big)*.92;gR=mix(.10,.8,cover);
          }
          else if(l==4.){
            asp=mix(vec3(.2,.18,.17),vec3(.33,.3,.28),n3.r);
            asp=mix(asp,vec3(.2,.13,.09),step(abs(u),1.3)*step(fract(s/.62),.38));
            asp=mix(asp,vec3(.55,.5,.47),bnd(abs(u),.72,.05));
            cover=smoothstep(.45,.7,big)*.75;
          }
          else if(l==5.){
            // Sidewalk with expansion joints + kerb edge lip darkening + dirty salt edge
            float e=step(.965,fract(s/1.6));
            asp=mix(vec3(.26,.255,.245),vec3(.36,.355,.345),n2.g)*scD(vW/2.6,4)-e*.12;
            aN=sN(vW/2.6,4)*.5;
            cover=smoothstep(.36,.62,big+.06)*.86;
          }
          else if(l==6.){
            cover=.34+.5*smoothstep(.4,.6,big);
            float tr=bnd(abs(u),.85,.35);
            cover*=1.-tr*.64;
          }
          else if(l==10.){
            asp=vec3(.24,.15,.12)*scD(vec2(s,u)/1.2,5); aN=vec2(0.); cover=smoothstep(.5,.75,big)*.6;
          }
          else {
            bool jt=l==9.;
            float ln=max(1.,mod(v2.x,100.)),one=step(100.,v2.x);
            float d0=jt?0.:s-abs(v2.y),d1=jt?0.:v2.w-s-abs(v2.z); float inn=min(d0,d1);
            float lw=w/max(ln,2.);
            float x=l==7.?u:(fract((u+w*.5)/lw)-.5)*lw;
            float tr=jt?.45:bnd(abs(x),.78,.34);
            cover=(l==7.?.72:.32)*(1.-tr*.76)+(big-.5)*.72;
            // Kerb snow/slush pile-up right along road shoulders
            if(!jt){
              cover+=smoothstep(w*.5-1.25,w*.5,abs(u))*.82;
              // Crisp dark kerb gutter band
              float gutter=smoothstep(w*.5-.55,w*.5-.02,abs(u));
              asp*=mix(1.,.58,gutter);
            }
            cover=smoothstep(.22,.72,cover);
            if(!jt&&inn>0.){
              float worn=.42+.58*n2.g;
              vec3 yel=vec3(.86,.6,.1),wh=vec3(.86);
              if(l==8.){
                float dash=step(fract(s/9.),.36);
                if(one<.5){float yy=bnd(abs(u),.16,.055);asp=mix(asp,yel,yy*worn);cover*=1.-yy*.5;}
                for(float i=1.;i<8.;i++){if(i>=ln)break;float o=-w*.5+i*w/ln;if(one<.5&&abs(o)<.4)continue;asp=mix(asp,wh,bnd(u,o,.06)*dash*worn);}
              }
              bool sg=d0<d1?v2.y>0.:v2.z>0.;
              if(sg&&w>5.){
                float cw=step(1.,inn)*step(inn,3.6);
                float st=cw*step(fract(u/1.1),.5);
                asp=mix(asp,wh,st*worn);
                cover*=1.-cw*.48;
                float sl=bnd(inn,4.9,.2)*(one>.5?1.:step(d0<d1?0.:-99.,d0<d1?-u:99.));
                asp=mix(asp,wh,sl*worn);
              }
              // Procedural cast-iron manhole covers in right/center lanes
              if(abs(x-0.35)<.5&&fract(s/28.)<.04){
                float mh=smoothstep(.42,.36,length(vec2(x-.35,(fract(s/28.)-.02)*28.)));
                asp=mix(asp,vec3(.13,.11,.10),mh);
              }
              // Storm drain grates near kerb
              float kerbDist=w*.5-abs(u);
              if(kerbDist<.65&&fract(s/34.)<.035){
                float gr=step(fract(s*7.),.5)*step(.12,kerbDist);
                asp=mix(asp,vec3(.07,.07,.08),gr*.9);
              }
            }
            // Tyre-packed glossy ruts + puddled icy slush in depressions
            float puddle=smoothstep(.34,.60,n2.r)*uWet*(1.-cover);
            gR=mix(.84,.16,clamp(puddle+tr*.32*uWet,0.,1.));
            aN*=mix(1.,.28,1.-gR);
          }
          cover=clamp(cover+uSnow*(l==3.?.3:.75)*(.6+n2.r*.6),0.,1.);
          float brk=clamp((cl-.95)*1.1+(1.-al)*.35,-.45,.45);
          float cv=smoothstep(.32,.68,cover+brk*(1.-abs(cover*2.-1.))*1.3);
          float road=l>=7.&&l<10.?1.:0.;
          // Dirtier grey-brown ploughed slush near road kerbs
          float kerbDirt=road*(smoothstep(w*.5-1.5,w*.5,abs(u))*.75+(1.-smoothstep(.45,.92,cover))*.35);
          vec3 slush=mix(vec3(.29,.275,.255)*mix(crust,vec3(1.),.32),snow,road>.5?.22+.58*smoothstep(.55,.95,cover)+uSnow*.38-kerbDirt*.32:.84);
          vec3 salt=asp+vec3(.06)*scD(vW/1.9,3)*road;
          c=mix(mix(asp,salt,.62*smoothstep(.02,.4,cover)),slush,cv);
          gR=mix(gR,.78,cv);
          gN=mix(aN,snN*.9+sN(vW/1.7,1)*.5*road*(1.-far),cv);
        }
        // Moving cloud shadows cast across snow & roads
        {
          float csh=gn2(vW*.0019+uCloudOff*.52)*.65+gn2(vW*.0048+uCloudOff*.52+3.7)*.35;
          float shMask=smoothstep(.46,.76,csh)*clamp(uCloud*1.1,0.,1.)*uDay;
          c*=1.-shMask*.24;
        }
        // Subtle sun-tinted aerial perspective haze at long distance
        if(distC>180.){
          vec3 vd2=normalize(vec3(vW.x-cameraPosition.x,0.,vW.y-cameraPosition.z));
          float sunM=pow(max(dot(vd2,normalize(vec3(uSunDir.x,0.,uSunDir.z)+vec3(.001))),0.),4.);
          float hA=smoothstep(180.,1400.,distC)*.36;
          c=mix(c,mix(uFogCol,uGlowCol*1.08,sunM*.48*uDay),hA);
        }
        diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>', `{vec2 e=vec2(.09,0.);float a=texture2D(tN,vW*.11).r+texture2D(tN,vW*.9).r*.25,bx=texture2D(tN,(vW+e)*.11).r+texture2D(tN,(vW+e)*.9).r*.25,bz=texture2D(tN,(vW+e.yx)*.11).r+texture2D(tN,(vW+e.yx)*.9).r*.25;float k=v1.x<-.5||v1.x<1.5?1.:.35;vec3 wn=normalize(vec3((a-bx)*k*1.4+gN.x,1.,(a-bz)*k*1.4+gN.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`);
  };
  m.onBeforeCompile = inject(false); m.customProgramCacheKey = () => hiSparkle ? 'gr1sp' : 'gr1s';
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = -5; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
  const bm = new THREE.MeshStandardMaterial({ roughness: 1 }); bm.onBeforeCompile = inject(true); bm.customProgramCacheKey = () => hiSparkle ? 'gr0sp' : 'gr0s';
  const base = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000).rotateX(-Math.PI / 2), bm); base.position.y = -.03; base.receiveShadow = true; base.renderOrder = -6; const G = new THREE.Group(); G.add(base, mesh); return G;
}
function noiseTex() { const N = 256, d = new Uint8Array(N * N * 4); const oct = (f, seed) => { const g = new Float32Array(f * f).map((_, i) => hash(i % f, Math.floor(i / f), seed)); return (x, y) => { const u = x / N * f, v = y / N * f, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (m, n) => g[((n + f) % f) * f + (m + f) % f]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  for (let c = 0; c < 4; c++) { const o = [8, 16, 32, 64].map((f, i) => oct(f, c * 9 + i)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0, a = .5; for (const q of o) { v += q(x, y) * a; a *= .5; } d[(y * N + x) * 4 + c] = Math.min(255, v / .9375 * 255); } }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
// ---------- mesh builder for facades
class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.i = []; }
  v(x, y, z, nx, ny, nz, col, u, v, l) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); this.t.push(u, v, l); return this.p.length / 3 - 1; }
  wall(x0, z0, x1, z1, y0, y1, col, l, cw, fh, ou = 0, ov = 0, vf) { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < .02) return; const nx = dz / L, nz = -dx / L, nu = Math.max(1, Math.round(L / cw)), v1 = vf ?? Math.max(1, Math.round((y1 - y0) / fh)); const a = this.v(x1, y0, z1, nx, 0, nz, col, ou, ov, l), b = this.v(x0, y0, z0, nx, 0, nz, col, ou + nu, ov, l), c = this.v(x0, y1, z0, nx, 0, nz, col, ou + nu, ov + v1, l), d = this.v(x1, y1, z1, nx, 0, nz, col, ou, ov + v1, l); this.i.push(a, b, c, a, c, d); }
  quad(pts, col, l, sc = 4) { const [a, b, c] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q; const ul = Math.hypot(ux, uy, uz) || 1; const id = pts.map(p => { const wx = p[0] - a[0], wy = p[1] - a[1], wz = p[2] - a[2], u = (wx * ux + wy * uy + wz * uz) / ul, d2 = Math.sqrt(Math.max(0, wx * wx + wy * wy + wz * wz - u * u)); return this.v(p[0], p[1], p[2], nx, ny, nz, col, u / sc, d2 / sc, l); }); for (let k = 2; k < id.length; k++) this.i.push(id[0], id[k - 1], id[k]); }
  box(cx, cz, w, d, y0, y1, ry, col, l = L.plain, top = col, tl = l) { const c = Math.cos(ry), s = Math.sin(ry), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * w / 2 * c + b * d / 2 * s, cz - a * w / 2 * s + b * d / 2 * c]); for (let i = 0; i < 4; i++) { const q = P[(i + 1) % 4]; this.wall(P[i][0], P[i][1], q[0], q[1], y0, y1, col, l, 3, 3); } this.quad([P[3], P[2], P[1], P[0]].map(q => [q[0], y1, q[1]]), top, tl); }
  flat(p, y, col, l) { const c = []; for (let i = 0; i < p.length; i += 2) c.push(new THREE.Vector2(p[i], p[i + 1])); let t; try { t = THREE.ShapeUtils.triangulateShape(c, []); } catch { return; } const o = this.p.length / 3; c.forEach(q => this.v(q.x, y, q.y, 0, 1, 0, col, q.x / 4, q.y / 4, l)); t.forEach(f => { const [a, b, d] = f, A = c[a], B = c[b], D = c[d]; ((B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x)) > 0 ? this.i.push(o + a, o + d, o + b) : this.i.push(o + a, o + b, o + d); }); }
  cyl(cx, cz, r0, r1, y0, y1, col, l, n = 20, uv = 1) { for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319; const f = (t, r, y) => [cx + Math.cos(t) * r, y, cz + Math.sin(t) * r]; const A = f(a, r0, y0), B = f(b, r0, y0), C = f(b, r1, y1), D = f(a, r1, y1); const sl = (r0 - r1) / (y1 - y0 || 1), q = Math.hypot(1, sl); const id = [[A, a, 0], [B, b, 0], [C, b, 1], [D, a, 1]].map(([p, t, v]) => this.v(p[0], p[1], p[2], Math.cos(t) / q, sl / q, Math.sin(t) / q, col, t * uv, v * uv, l)); this.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(this.t, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const HC = ['#e8e2d4', '#c9d3d6', '#b8c4b1', '#d9c9a8', '#a9b7c4', '#f1efe8', '#c7a78a', '#9fb09b', '#d8d8d4', '#b98f77', '#e6d9b8', '#8fa3b0', '#cfa99a', '#7d8a7a'].map(lin), BC = ['#a5583f', '#8d4a38', '#b97a5a', '#9c6a50', '#c2a184', '#7c4638', '#d2c0a4'].map(lin), WHITE = lin('#ffffff'), SNOW = lin('#f7faff'), SLUSH_SNOW = lin('#aeb5be'), TRIM = lin('#f3f1ec'), DARK = lin('#4d5156'), STONE = lin('#f3e9d2');
const DOOR = ['#8b2f2a', '#2f5d50', '#2c4a6e', '#6a4a2f', '#e0a526', '#5b2f55'].map(lin);
function obb(p) { const n = p.length / 2; let best = null; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 1) continue; const ux = dx / l, uz = dz / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let k = 0; k < n; k++) { const a = p[k * 2] * ux + p[k * 2 + 1] * uz, b = -p[k * 2] * uz + p[k * 2 + 1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); } const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A) best = { A, ux, uz, a0, a1, b0, b1 }; } return best; }
function house(g, b, r, r2, meta) {
  const p = b.p, n = p.length / 2, st = Math.max(1, Math.round(b.h / 2.9)), y = b.h, stucco = r2 < .3, col = HC[Math.floor(r * HC.length)], l = stucco ? L.stucco : L.siding, ou = Math.floor(r * 31), ov = Math.floor(r2 * 17);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.wall(p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1], 0, .45, DARK, L.plain, 3, 3); g.wall(p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1], .45, y, col, l, 3.3, 2.9, ou + i * 3, ov, st); }
  const o = obb(p); if (!o) return; let { ux, uz, a0, a1, b0, b1 } = o; if (a1 - a0 < b1 - b0) { [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; [ux, uz] = [-uz, ux]; }
  const e = .45, P = (a, h, q) => [a * ux - q * uz, h, a * uz + q * ux], bm = (b0 + b1) / 2, H = Math.min(3.4, (b1 - b0) * (.24 + r2 * .14)), hip = r < .35 ? (b1 - b0) * .35 : 0, y1 = y + H, k = L.shingle, rc = r > .45 ? SNOW : lin('#cfd4db'), th = .16;
  const A = P(a0 - e, y - .1, b0 - e), B = P(a1 + e, y - .1, b0 - e), C = P(a1 + e, y - .1, b1 + e), D = P(a0 - e, y - .1, b1 + e), R0 = P(a0 - e + hip, y1, bm), R1 = P(a1 + e - hip, y1, bm), up = q => [q[0], q[1] + th, q[2]];
  g.quad([up(D), up(C), up(R1), up(R0)], rc, r2 > .35 ? L.snow : k); g.quad([up(B), up(A), up(R0), up(R1)], rc, r2 > .55 ? L.snow : k);
  if (hip) { g.quad([up(A), up(D), up(R0)], rc, L.snow); g.quad([up(C), up(B), up(R1)], rc, L.snow); } else { const E0 = P(a0, y, b0), E1 = P(a0, y, b1), E2 = P(a0, y1 - .05, bm), F0 = P(a1, y, b0), F1 = P(a1, y, b1), F2 = P(a1, y1 - .05, bm); g.quad([E0, E1, E2], col, L.plain); g.quad([F1, F0, F2], col, L.plain); }
  for (const [q, w] of [[A, B], [B, C], [C, D], [D, A]]) { g.quad([[w[0], w[1] - .12, w[2]], [q[0], q[1] - .12, q[2]], up(q), up(w)], TRIM, L.plain); }
  if (!hip) for (const [q, w] of [[D, R0], [R0, A], [B, R1], [R1, C]]) g.quad([w, q, up(q), up(w)].map(v => [v[0], v[1], v[2]]), TRIM, L.plain);
  if (r > .28) { const c = P(a0 + (a1 - a0) * (.3 + r2 * .4), 0, bm + (b1 - b0) * .12); g.box(c[0], c[2], .78, .64, y, y1 + .75, 0, lin('#8a5240'), L.brick, SNOW, L.snow); g.box(c[0], c[2], .9, .76, y1 + .65, y1 + .8, 0, lin('#4c5055'), L.plain, SNOW, L.snow); }
  const f = b.f, j = (f + 1) % n, x0 = p[f * 2], z0 = p[f * 2 + 1], dx = p[j * 2] - x0, dz = p[j * 2 + 1] - z0, le = Math.hypot(dx, dz) || 1, nx = dz / le, nz = -dx / le, t = .3 + r2 * .4, dx0 = x0 + dx * t, dz0 = z0 + dz * t, ry = Math.atan2(nx, nz);
  porch(g, { x0, z0, dx: dx / le, dz: dz / le, le, nx, nz, ry, r, r2, y, dt: t * le, col });
  if (le > 3) { g.box(dx0 + nx * .04, dz0 + nz * .04, 1.25, .16, .45, 2.75, ry, TRIM); g.box(dx0 + nx * .1, dz0 + nz * .1, .95, .14, .5, 2.6, ry, DOOR[Math.floor(r * 97) % DOOR.length]); g.box(dx0 + nx * .7, dz0 + nz * .7, 1.8, 1.3, 0, .42, ry, lin('#9a968e'), L.plain, SNOW, L.snow); g.box(dx0 + nx * 1.6, dz0 + nz * 1.6, 1.4, .5, 0, .2, ry, lin('#9a968e'), L.plain, SNOW, L.snow); if (r2 > .4) { g.box(dx0 + nx * .75, dz0 + nz * .75, 2.2, 1.5, 2.9, 3.05, ry, TRIM, L.plain, SNOW, L.snow); for (const s of [-1, 1]) g.box(dx0 + nx * 1.35 + nz * s * .95, dz0 + nz * 1.35 - nx * s * .95, .11, .11, .4, 2.9, ry, TRIM); } }
  if (meta) addHouseDetails(g, { x0, z0, dx: dx / le, dz: dz / le, le, nx, nz, ry, y, r, r2, dt: t * le, col, y1, bm, o: { a0, a1, b0, b1, ux, uz }, bulbs: meta.bulbs, plumes: meta.plumes });
}
function porch(g, { x0, z0, dx, dz, le, nx, nz, ry, r, r2, y, dt, col }) {
  if (le < 7) return; const at = (s, d) => [x0 + dx * s + nx * d, z0 + dz * s + nz * d], far = dt > le / 2 ? dt / 2 - .4 : dt + (le - dt) / 2 + .4, room = Math.abs(dt > le / 2 ? dt : le - dt) - 1.4, k = hash(r * 91, r2 * 47);
  if (k < .3 && room > 4) { const q = at(far, .05); g.box(q[0], q[1], 3.3, .16, 0, 2.5, ry, TRIM); const d = at(far, .1); g.box(d[0], d[1], 2.9, .14, .02, 2.3, ry, k < .15 ? lin('#dfe3e4') : lin('#6d7a80'), L.siding); }
  else if (k < .72 && room > 3.2) { const q = at(far, .35); g.box(q[0], q[1], 2.6, .8, .9, 2.55, ry, TRIM, L.plain, SNOW, L.snow); const w = at(far, .77), h = 1.05; g.wall(w[0] - dx * h, w[1] - dz * h, w[0] + dx * h, w[1] + dz * h, 1.1, 2.4, WHITE, L.curtain, 1.05, 1.3, 0, 0, 1); g.box(q[0], q[1], 2.3, .7, .45, .9, ry, col); }
  if (k > .5) { for (const s of [-1, 1]) { const q = at(dt + s * 1.05, 1.1); g.box(q[0], q[1], .08, 1.5, .95, 1.05, ry, TRIM); for (let i = 0; i < 4; i++) { const e = at(dt + s * 1.05, .45 + i * .43); g.box(e[0], e[1], .06, .06, .42, .95, ry, TRIM); } } }
}
function block(g, b, r, r2, name, meta) {
  const p = b.p, n = p.length / 2, k = b.k; const mc = /McCallum Hill Centre - Tower/.test(name), ley = k === 2 ? (r2 > .72 ? L.arch : L.brick) : k === 3 ? (r < .5 ? L.apt : r < .62 ? L.ribbon : L.brick) : k === 4 ? (mc || r < .2 ? L.bluglass : r < .45 ? L.curtain : r < .62 ? L.glass : r < .85 ? L.ribbon : L.apt) : k === 5 ? L.metal : L.stone, col = k === 2 ? BC[Math.floor(r * BC.length)] : k === 3 ? (ley === L.apt ? HC[Math.floor(r2 * HC.length)] : BC[Math.floor(r2 * BC.length)]) : k === 5 ? lin(['#c8d0d4', '#9fb3c4', '#d8cdb8', '#a8b8a6'][Math.floor(r * 4)]) : k === 6 ? STONE : mc ? lin('#9fc4d4') : WHITE;
  const fh = k === 4 ? 3.5 : k === 6 ? 4.2 : k === 5 ? 4 : 3.4, cw = k === 4 ? 3.2 : k === 6 ? 3.8 : k === 5 ? 6 : 3.6, sh = k === 2 || (k === 4 && b.h > 14) ? Math.min(3.6, b.h - .7) : 0, ov = Math.floor(r2 * 13), H = b.h, par = Math.min(.6, H * .08);
  let fireDone = false;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]]; const le = Math.hypot(a[2] - a[0], a[3] - a[1]), front = i === b.f || k === 4;
    const nx = le > 0.01 ? (a[3] - a[1]) / le : 0, nz = le > 0.01 ? -(a[2] - a[0]) / le : 0;
    if (sh && front && le > 3) { g.wall(...a, 0, sh, WHITE, L.shop, 3.6, 3.6, i, ov, 1); if (H - sh > 2.4) g.wall(...a, sh, H, col, ley, cw, fh, i * 3, ov); else g.wall(...a, sh, H, col, L.plain, cw, fh); g.box((a[0] + a[2]) / 2 + nx * .12, (a[1] + a[3]) / 2 + nz * .12, le, .3, sh, sh + .25, Math.atan2(nx, nz), DARK, L.plain, SNOW, L.snow); }
    else if (k === 2 && H < 6 && front && le > 5) { g.wall(...a, 0, H, col, L.brick, cw, 40, 0, 0, .05); g.wall(a[0] + (a[2] - a[0]) * .06 + nx * .06, a[1] + (a[3] - a[1]) * .06 + nz * .06, a[2] - (a[2] - a[0]) * .06 + nx * .06, a[3] - (a[3] - a[1]) * .06 + nz * .06, 0, Math.min(3.1, H - .9), WHITE, L.shop, 3.4, 3.3, i, ov, 1); }
    else if (k === 2 && H < 6) { g.wall(...a, 0, H, col, r2 < .5 ? L.plain : L.metal, cw, fh); if (meta && le > 6) { const ry = Math.atan2(nx, nz), tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d], bn = Math.min(6, Math.max(1, Math.floor(le / 8))); for (let q = 0; q <= bn; q++) { const p2 = at(.35 + (le - .7) * q / bn, .09); g.box(p2[0], p2[1], .34, .2, 0, H - .1, ry, col.map(v => v * .76), L.plain); } const pm = at(le * .5, .05); g.box(pm[0], pm[1], le, .12, 0, Math.min(.55, H * .18), ry, lin('#4c5258'), L.plain); if (le > 8 && H > 3.2) { const ds = le * (.25 + r2 * .45), pd = at(ds, .06); g.box(pd[0], pd[1], 1.25, .12, 0, 2.28, ry, DARK, L.plain); g.box(pd[0], pd[1], .96, .15, .02, 2.15, ry, lin('#3d4349'), L.plain); const pc = at(ds, .46); g.box(pc[0], pc[1], 1.65, .92, 2.38, 2.52, ry, DARK, L.plain, SNOW, L.snow); const pe = at(ds + 1.35, .12); g.box(pe[0], pe[1], .54, .22, 1.15, 1.85, ry, lin('#8c949c'), L.plain, SNOW, L.snow); const pv = at(le * .78, .08); g.box(pv[0], pv[1], 1.3, .16, H - 1.9, H - 1.2, ry, lin('#363c42'), L.metal, SNOW, L.snow); } } }
    else g.wall(...a, 0, H, col, ley, cw, fh, i * 3, ov);
    if (le > 1) { g.box((a[0] + a[2]) / 2, (a[1] + a[3]) / 2, le + .22, .36, H - .05, H + .18, Math.atan2(nx, nz), k === 6 ? STONE : DARK, L.plain, SNOW, L.snow);
      if (le > 5) {
        trims(g, a, le, nx, nz, { k, H, sh, front: i === b.f, col, r, r2, ley, i });
        if (meta && k !== 5 && !(k === 2 && H < 6) && ley !== L.bluglass && ley !== L.curtain && (front || (k === 2 && r > .45) || k === 6)) {
          addWindowRelief(g, a, le, nx, nz, { y0: sh && front ? sh + .25 : 0, y1: H - .6, cw, fh, k, col, r });
        }
        if (meta && i === b.f && H < 14 && r > .45) {
          addIcicleRow(g, a[0] + nx * .18, a[1] + nz * .18, a[2] + nx * .18, a[3] + nz * .18, H - .12, nx, nz, b.x + i * 7.3, .45, 2.2);
        }
        if (meta && (k === 2 || k === 3) && i % 2 === 0 && H < 28) addDownpipe(g, a[0], a[1], nx, nz, 0, H - .2);
        if (meta && !fireDone && k === 2 && i !== b.f && H >= 7 && H < 24 && le > 6 && r < .45) {
          fireDone = true;
          addFireEscape(g, a, le, nx, nz, H, le * (.35 + r2 * .3));
        }
      }
    }
  }
  g.flat(p, H - par, SNOW, L.snow);
  const o = obb(p);
  if (meta && o) addRoofClutter(g, b, o, par, r, r2, hash, pip, meta.plumes);
}
// what makes a wall read as a building: cornices, piers, awnings, canopies, balconies
const AWN = ['#a3262c', '#1f5c46', '#1d3f6e', '#c98414', '#3a3d42', '#6b2447'].map(lin), RAIL = lin('#3a4046');
function trims(g, a, le, nx, nz, { k, H, sh, front, col, r, r2, ley, i }) {
  const ry = Math.atan2(nx, nz), tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d], mid = at(le / 2, .14), dim = col.map(v => v * .8);
  if ((k === 2 || k === 6 || (k === 3 && ley === L.brick)) && H > 5) { const c = k === 6 ? STONE : r2 < .5 ? TRIM : dim; g.box(mid[0], mid[1], le + .3, .55, H - .55, H - .2, ry, c, L.plain, SNOW, L.snow); g.box(mid[0], mid[1], le + .1, .3, H - .95, H - .55, ry, dim); if (front && le < 45) for (let s = .5; s < le; s += 1.5) { const q = at(s, .3); g.box(q[0], q[1], .22, .3, H - .85, H - .55, ry, c); } }
  if ((k === 2 || k === 3) && H > 6 && le > 9) { const n = Math.min(9, Math.round(le / 7)); for (let q = 0; q <= n; q++) { const w = at(.35 + (le - .7) * q / n, .1); g.box(w[0], w[1], .6, .24, sh && front ? sh + .25 : 0, H - .95, ry, dim, ley === L.brick || ley === L.arch ? L.plain : L.plain); } }
  if (k === 2 && front) { const c = AWN[Math.floor(r * 53) % AWN.length], n = Math.max(1, Math.round(le / 7.2)), y = Math.min(3, H - 1), w = le / n; for (let q = 0; q < n; q++) { if (hash(q, r * 99) < .25) continue; const A = at(w * q + .5, .12), B = at(w * (q + 1) - .5, .12), C = at(w * (q + 1) - .5, 1.35), D = at(w * q + .5, 1.35), y1 = y - .15, y0 = y - .85; g.quad([[D[0], y0, D[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y0, C[1]]].reverse(), c, L.plain); g.quad([[D[0], y0, D[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y0, C[1]]], c.map(v => v * .5), L.plain); g.quad([[D[0], y0 - .25, D[1]], [D[0], y0, D[1]], [C[0], y0, C[1]], [C[0], y0 - .25, C[1]]].reverse(), c.map(v => v * .85), L.plain); g.quad([[D[0], y0 - .25, D[1]], [D[0], y0, D[1]], [C[0], y0, C[1]], [C[0], y0 - .25, C[1]]], c.map(v => v * .6), L.plain); } }
  if (k === 3 && H > 6 && H < 45 && le > 12 && ley === L.apt) { const n = Math.min(4, Math.floor(le / 9)), fl = Math.floor(H / 3.4); for (let q = 0; q < n; q++) for (let f = 1; f < fl; f++) { const w = at(le * (q + .5) / n, .75), y = f * H / fl, o = at(le * (q + .5) / n, 1.42); g.box(w[0], w[1], 3.4, 1.5, y - .1, y + .08, ry, TRIM, L.plain, SNOW, L.snow); g.box(o[0], o[1], 3.4, .06, y + .2, y + 1.05, ry, r2 < .5 ? lin('#9fb6c0') : RAIL, r2 < .5 ? L.plain : L.metal); } }
  if ((k === 3 || k === 4 || k === 6) && front) { const w = at(le / 2, 1.3), W = Math.min(6, le * .5); g.box(w[0], w[1], W, 2.6, 3, 3.3, ry, k === 6 ? STONE : DARK, L.plain, SNOW, L.snow); for (const s of [-1, 1]) { const q = at(le / 2 + s * (W / 2 - .3), 2.3); g.box(q[0], q[1], .2, .2, 0, 3, ry, k === 6 ? STONE : DARK); } const d = at(le / 2, .06); g.wall(d[0] - tx * 1.5, d[1] - tz * 1.5, d[0] + tx * 1.5, d[1] + tz * 1.5, 0, 2.9, WHITE, L.shop, 3, 2.9, 2, 0, 1); }
  if (k === 5) { const n = Math.min(5, Math.floor(le / 12)); for (let q = 0; q < n; q++) { const w = at(le * (q + .5) / n, .08); g.box(w[0], w[1], 3.8, .2, 0, Math.min(3.8, H - .7), ry, q % 2 ? lin('#e6e8ea') : lin('#8fa0ab'), L.siding); g.box(w[0] + nx * .4, w[1] + nz * .4, 4.2, .9, Math.min(3.8, H - .7), Math.min(4, H - .5), ry, DARK, L.plain, SNOW, L.snow); } }
}
function dome(g, x, z, r, y, h, col, l, n = 10) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI / 2, b = (i + 1) / n * Math.PI / 2; g.cyl(x, z, r * Math.cos(a), Math.max(.01, r * Math.cos(b)), y + h * Math.sin(a), y + h * Math.sin(b), col, l, 28, 1); } }
function landmark(g, b, name) { const o = obb(b.p); if (!o) return; const am = (o.a0 + o.a1) / 2, bm = (o.b0 + o.b1) / 2, cx = am * o.ux - bm * o.uz, cz = am * o.uz + bm * o.ux, stone = STONE, cop = lin('#8a7f6c');
  if (/Legislative/.test(name)) { g.box(cx, cz, 19, 19, b.h - 1, b.h + 7, 0, stone, L.stone, SNOW, L.snow); g.cyl(cx, cz, 8.6, 8.6, b.h + 7, b.h + 15, stone, L.stone, 28, 1.3); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.cyl(cx + Math.cos(a) * 9.4, cz + Math.sin(a) * 9.4, .5, .45, b.h + 7, b.h + 14.4, stone, L.plain, 8); } g.cyl(cx, cz, 10.2, 10, b.h + 14.4, b.h + 15.6, stone, L.plain, 28); dome(g, cx, cz, 8.9, b.h + 15.6, 11, cop, L.plain); g.cyl(cx, cz, 1.7, 1.7, b.h + 26, b.h + 30, stone, L.plain, 12); dome(g, cx, cz, 1.9, b.h + 30, 2.4, cop, L.plain, 5); g.cyl(cx, cz, .12, .05, b.h + 32, b.h + 38, DARK, L.plain, 6);
    let zf = -1e9, zz = 1e9; for (let i = 0; i < b.p.length; i += 2) if (Math.abs(b.p[i] - cx) < 14) { zz = Math.min(zz, b.p[i + 1]); } const dk = lin('#a89f8a'); g.box(cx, zz - .1, 28, .3, 3.5, b.h - 1, 0, dk, L.stone); for (let i = -4; i <= 4; i++) g.cyl(cx + i * 3.2, zz - 3.9, .72, .6, 3.5, b.h - 1, stone, L.plain, 16); g.box(cx, zz - 2.2, 29, 5, b.h - 1, b.h + 1.6, 0, dk, L.plain, SNOW, L.snow); for (let i = 0; i < 8; i++) g.box(cx, zz - 2.6 - i * .45, 29.5 + i * .5, 5 + i * .9, 0, 3.6 - i * .45, 0, stone, L.plain, i ? stone : SNOW, L.snow); g.quad([[cx + 14.5, b.h + 1.6, zz - 4.75], [cx - 14.5, b.h + 1.6, zz - 4.75], [cx, b.h + 5.6, zz - 4.75]], dk, L.stone, 9); g.quad([[cx + 14.5, b.h + 1.6, zz - 4.75], [cx, b.h + 5.6, zz - 4.75], [cx, b.h + 5.6, zz + 1], [cx + 14.5, b.h + 1.6, zz + 1]], SNOW, L.snow); g.quad([[cx, b.h + 5.6, zz - 4.75], [cx - 14.5, b.h + 1.6, zz - 4.75], [cx - 14.5, b.h + 1.6, zz + 1], [cx, b.h + 5.6, zz + 1]], SNOW, L.snow); }
  else if (/Brandt/.test(name)) { const N = 14, w = o.b1 - o.b0; for (let i = 0; i < N; i++) { const t = i / N, u = (i + 1) / N, f = s => b.h - .6 + Math.sin(s * Math.PI) * 6, P = (a, y, c) => [a * o.ux - c * o.uz, y, a * o.uz + c * o.ux]; g.quad([P(o.a0, f(t), o.b0 + w * t), P(o.a0, f(u), o.b0 + w * u), P(o.a1, f(u), o.b0 + w * u), P(o.a1, f(t), o.b0 + w * t)], SNOW, L.snow); } }
  else if (/Rosary/.test(name)) { for (const s of [-1, 1]) { const l = (o.a1 - o.a0) > (o.b1 - o.b0), a = l ? o.a0 + 4 : am + s * (o.a1 - o.a0) * .33, c = l ? bm + s * (o.b1 - o.b0) * .33 : o.b0 + 4, x = a * o.ux - c * o.uz, z = a * o.uz + c * o.ux; g.box(x, z, 6.5, 6.5, 0, 27, Math.atan2(-o.uz, o.ux), lin('#b98a68'), L.brick, SNOW, L.snow); g.cyl(x, z, 4.2, .1, 27, 40, lin('#5f7f78'), L.plain, 8); } }
}
// ---------- signs
const PAL = [['#b3202a', '#fff'], ['#14532d', '#fff8e1'], ['#0f3d73', '#fff'], ['#f3c614', '#1c1a12'], ['#fbf7ee', '#a3221f'], ['#22252b', '#ffd76a'], ['#7a1f4b', '#ffe9c9'], ['#0d6e6e', '#fff'], ['#e4571e', '#fff'], ['#f6f3ea', '#173a5e']];
const CTX = { L, lin, SNOW, WHITE, DARK, STONE, dome, pip, hash }, named = (g, b) => { const o = obb(b.p); if (!o) return false; const n = [g.p.length, g.n.length, g.c.length, g.t.length, g.i.length]; try { return buildLandmark(g, b, o, CTX); } catch (e) { console.warn('landmark', b.name, e); g.p.length = n[0]; g.n.length = n[1]; g.c.length = n[2]; g.t.length = n[3]; g.i.length = n[4]; return false; } };
export class City {
  constructor(M, U, opt) {
    this.M = M; this.U = U; this.group = new THREE.Group(); this.group.add(groundMesh(M, U)); this.mat = facadeMaterial(opt.aniso, U); this.mat.shadowSide = THREE.FrontSide;
    this.detail = (opt.view || 900) > 850 ? 2 : (opt.view || 900) > 600 ? 1 : 0;
    this.tiles = new Map(); this.queue = []; const T = new Map(); const tk = (x, z) => Math.floor(x / TILE) + ',' + Math.floor(z / TILE); const at = k => { let t = T.get(k); if (!t) T.set(k, t = { b: [], e: [], s: [] }); return t; }; this.T = T; const far = new GB();
    for (const b of M.blds) { b.name = b.n >= 0 ? M.names[b.n] : ''; if (b.h > 26 || /Legislative/.test(b.name)) { const r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3); if (named(far, b)) continue; block(far, b, r, r2, b.name, null); if (/Legislative|Brandt|Rosary/.test(b.name)) { const big = M.blds.filter(q => q.n === b.n).every(q => q.r <= b.r); if (big) landmark(far, b, b.name); } } else at(tk(b.x, b.z)).b.push(b); }
    const fm = new THREE.Mesh(far.geo(), this.mat); fm.castShadow = fm.receiveShadow = true; this.group.add(fm);
    for (const e of M.edges) if (e.c <= 3) for (let s = 0; s < e.len; s += 4) { const q = sampleEdge(e, s + .01); at(tk(q.x, q.z)).e.push([e, s]); }
    for (const s of M.signs) at(tk(s[0] / 10, s[1] / 10)).s.push(s);
    this.signMat = []; this.view = opt.view || 900; this.gu = opt.gu || {}; this.jobs = []; this.tileMeta = new Map();
  }
  build(k) {
    const d = this.T.get(k), G = new THREE.Group(); if (!d) return G; const g = new GB(), meta = this.detail >= 2 ? { plumes: [], bulbs: [] } : null;
    for (const b of d.b) { const r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3); if (b.k === 0) house(g, b, r, r2, this.detail >= 1 ? (meta || { plumes: [], bulbs: [] }) : null); else if (b.k === 1) { const p = b.p, n = p.length / 2, c = HC[Math.floor(r * HC.length)]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.wall(p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1], 0, b.h, c, L.plain, 3, 3); } const o = obb(p); if (o) { const P = (a, h, q) => [a * o.ux - q * o.uz, h, a * o.uz + q * o.ux], m = (o.b0 + o.b1) / 2, e = .25, H = b.h + .9; g.quad([P(o.a0 - e, b.h, o.b1 + e), P(o.a1 + e, b.h, o.b1 + e), P(o.a1 + e, H, m), P(o.a0 - e, H, m)], SNOW, L.snow); g.quad([P(o.a1 + e, b.h, o.b0 - e), P(o.a0 - e, b.h, o.b0 - e), P(o.a0 - e, H, m), P(o.a1 + e, H, m)], SNOW, L.snow); g.quad([P(o.a0, b.h, o.b0), P(o.a0, b.h, o.b1), P(o.a0, H, m)], c, L.plain); g.quad([P(o.a1, b.h, o.b1), P(o.a1, b.h, o.b0), P(o.a1, H, m)], c, L.plain); } } else if (!named(g, b)) { block(g, b, r, r2, b.name, this.detail >= 2 ? meta : null); landmark(g, b, b.name); } }
    // Ploughed roadside snow windrows with dirty grey-brown kerb skirts and snowier crests
    const A = {}, B = {}; for (const [e, s] of d.e) { const r0 = Math.max(6, this.M.nr[e.a] + 6), r1 = Math.max(6, this.M.nr[e.b] + 6), s1 = Math.min(e.len, s + 4); if (s < r0 || s1 > e.len - r1) continue; sampleEdge(e, s, A); sampleEdge(e, s1, B); for (const sd of [-1, 1]) { const f = t => { const q = Math.round(t / 4), v = hash(e.id * 1.7 + sd, q); return v < .20 ? 0 : .18 + v * .62; }; const h0 = f(s), h1 = f(s + 4); if (!h0 && !h1) continue; const o = [e.w / 2 - .12, e.w / 2 + .32, e.w / 2 + .82, e.w / 2 + 1.32], k0 = [0, h0 * .88, h0, 0], k1 = [0, h1 * .88, h1, 0]; const bankCols = [SLUSH_SNOW, SLUSH_SNOW.map(v => v * 1.12), SNOW, SNOW]; const ids = []; for (let i = 0; i < 4; i++) for (const [Q, kk] of [[A, k0], [B, k1]]) { const px = -Q.dz * sd, pz = Q.dx * sd, sl = [-.9, -.4, .4, .9][i], l = Math.hypot(sl, 1); ids.push(g.v(Q.x + px * o[i], kk[i] - .02, Q.z + pz * o[i], px * sl / l, 1 / l, pz * sl / l, bankCols[i], i * .15, (Q === A ? s : s1) / 4, L.snow)); } for (let i = 0; i < 3; i++) { const a = ids[i * 2], b = ids[i * 2 + 1], c = ids[i * 2 + 2], e2 = ids[i * 2 + 3]; sd > 0 ? g.i.push(a, b, c, b, e2, c) : g.i.push(a, c, b, b, c, e2); } } }
    if (g.i.length) { const m = new THREE.Mesh(g.geo(), this.mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); }
    if (d.s.length) G.add(this.signs(d.s));
    this.tileMeta.set(k, meta);
    return G;
  }
  signs(list) { // one canvas atlas per tile
    const cols = list.length > 12 ? 2 : 1, rows = Math.ceil(list.length / cols), W = 512 * cols, rh = 80, H = rows * rh, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), p = [], n = [], uv = [], ix = [];
    list.forEach((s, i) => { const nm = this.M.names[s[5]], gu = this.gu[nm], w = s[3] / 10, h = gu ? .95 : .74, X = (i % cols) * 512, Y = Math.floor(i / cols) * rh, q = Math.floor(hash(s[0], s[1]) * PAL.length), [bg, fg] = PAL[q]; const pw = Math.min(508, w / h * rh); x.fillStyle = bg; x.fillRect(X, Y, 512, rh); x.strokeStyle = fg; x.globalAlpha = .5; x.lineWidth = 2; x.strokeRect(X + 5, Y + 5, 502, rh - 10); x.globalAlpha = 1; x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; const sx = 508 / pw; const put = (t, y, sz, wt) => { x.save(); x.translate(X + 256, y); x.scale(sx, 1); x.font = `${wt} ${sz}px "Baloo Bhai 2",sans-serif`; const m = x.measureText(t).width; if (m > pw - 26) x.scale((pw - 26) / m, 1); x.fillText(t, 0, 0); x.restore(); }; if (gu) { put(gu, Y + 28, 40, 700); put(nm, Y + 61, 23, 600); } else put(nm, Y + 43, 42, 700);
      const a = s[2] / 1000, nx = Math.sin(a), nz = Math.cos(a), rx = nz, rz = -nx, cx = s[0] / 10 + nx * .32, cz = s[1] / 10 + nz * .32, y = s[4] / 10 + .15; const o = p.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(cx + rx * u * w / 2, y + v * h, cz + rz * u * w / 2); n.push(nx, 0, nz); uv.push((X + 256 + u * 256) / W, 1 - (Y + (1 - v) * rh) / H); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, roughness: .5 }); m.emissiveIntensity = .08 + this.U.night.value * 1.1; this.signMat.push(m); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const M = new THREE.Mesh(g, m); M.userData.sign = m; return M; }
  update(x, z, budget = 1) { const cx = Math.floor(x / TILE), cz = Math.floor(z / TILE), R = Math.ceil(this.view / TILE); if (this.lx !== cx || this.lz !== cz || this.lv !== this.view) { this.lx = cx; this.lz = cz; this.lv = this.view; this.queue = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const k = (cx + i) + ',' + (cz + j), d = Math.hypot(i, j); if (d <= R + .3 && !this.tiles.has(k) && this.T.has(k)) this.queue.push([d, k]); } this.queue.sort((a, b) => a[0] - b[0]);
      for (const [k, t] of this.tiles) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i - cx, j - cz) > R + 1.6) { this.group.remove(t); t.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.sign) { o.material.map.dispose(); o.material.dispose(); this.signMat.splice(this.signMat.indexOf(o.material), 1); } }); this.tiles.delete(k); this.tileMeta.delete(k); } } }
    while (budget-- > 0 && this.queue.length) { const [, k] = this.queue.shift(); const t = this.build(k); this.tiles.set(k, t); this.group.add(t); } return this.queue.length; }
  night(v) { for (const m of this.signMat) m.emissiveIntensity = .08 + v * 1.1; }
}
