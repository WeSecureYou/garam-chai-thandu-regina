// Facade texture arrays, painted on canvas. Every layer is 4x4 cells (cell = one window bay by one storey).
import * as THREE from 'three';
import { SCAN_GLSL, scanUniforms } from './scans.js';
const S = 512, C = S / 4;
export const L = { siding: 0, brick: 1, shop: 2, apt: 3, glass: 4, metal: 5, stone: 6, snow: 7, shingle: 8, plain: 9, stucco: 10, bluglass: 11, curtain: 12, ribbon: 13, lime: 14, arch: 15 };
let s = 7; const R = (a = 1, b = 0) => { s = (s * 16807) % 2147483647; return b + (s / 2147483647) * (a - b); };
const cv = size => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(size / S, size / S);
  return g;
};
const speck = (g, n, col, a, m = 3) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.globalAlpha = R(a); g.fillRect(R(S), R(S), R(m, 1), R(m, 1)); } g.globalAlpha = 1; };
// col = colour, h = height (grey), m = r:emissive g:roughness
function layer(draw) { return size => {
  const col = cv(size), h = cv(size), m = cv(size); h.fillStyle = '#808080'; h.fillRect(0, 0, S, S); m.fillStyle = 'rgb(0,225,255)'; m.fillRect(0, 0, S, S); draw(col, h, m); return [col, h, m];
}; }
const each = f => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) f(x * C, y * C, x, y); };
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function pane(col, h, m, x, y, w, ht, { frame = '#eceae4', fw = 5, bars = 1, sill = true, curtain = true, dark = '#26323c' } = {}) {
  box(col, frame, x - fw, y - fw, w + fw * 2, ht + fw * 2); box(h, '#b8b8b8', x - fw, y - fw, w + fw * 2, ht + fw * 2); box(m, 'rgb(0,150,0)', x - fw, y - fw, w + fw * 2, ht + fw * 2);
  const gr = col.createLinearGradient(x, y, x + w * .4, y + ht); gr.addColorStop(0, '#7f97a8'); gr.addColorStop(.35, dark); gr.addColorStop(1, '#1a2229'); col.fillStyle = gr; col.fillRect(x, y, w, ht);
  box(h, '#505050', x, y, w, ht); box(m, 'rgb(255,30,0)', x, y, w, ht);
  if (curtain) { const k = R(); col.globalAlpha = .55; col.fillStyle = ['#c9b79a', '#b9a0a0', '#9fb0a8', '#d8d2c4'][Math.floor(R(4))]; if (k < .35) { col.fillRect(x, y, w * .24, ht); col.fillRect(x + w * .76, y, w * .24, ht); } else if (k < .7) { const d = ht * R(.6, .2); col.fillRect(x, y, w, d); col.globalAlpha = .2; col.fillStyle = '#000'; for (let i = 4; i < d; i += 5) col.fillRect(x, y + i, w, 1); } col.globalAlpha = 1; }
  for (let i = 1; i <= bars; i++) { const bx = x + w * i / (bars + 1) - 2; box(col, frame, bx, y, 4, ht); box(h, '#a0a0a0', bx, y, 4, ht); box(m, 'rgb(0,150,0)', bx, y, 4, ht); }
  if (sill) { box(m, 'rgb(0,200,0)', x - fw - 3, y + ht + fw - 1, w + fw * 2 + 6, 7); box(col, '#f4f7fb', x - fw - 3, y + ht + fw - 1, w + fw * 2 + 6, 7); box(h, '#e8e8e8', x - fw - 3, y + ht + fw - 1, w + fw * 2 + 6, 7); }
}
const LAYERS = [
  layer((c, h, m) => { box(c, '#e9e6df', 0, 0, S, S); speck(c, 900, '#b8b2a5', .16, 12); for (let y = 0; y < S; y += 11) { box(c, 'rgba(40,40,50,.30)', 0, y, S, 2); box(c, 'rgba(255,255,255,.4)', 0, y + 2, S, 1); box(h, '#404040', 0, y, S, 2); box(h, '#969696', 0, y + 2, S, 5); } each((x, y, i, j) => { if ((i + j * 3) % 4 === 1 && R() < .5) return; pane(c, h, m, x + 32, y + 34, 64, 52, { bars: 1 }); }); }),
  layer((c, h, m) => { box(c, '#cfc3b8', 0, 0, S, S); speck(c, 400, '#8d7a6c', .10, 16); h.globalAlpha = 1; each((x, y) => { box(c, '#bfb5a8', x + 24, y + 20, 80, 8); box(m, 'rgb(0,220,0)', x + 24, y + 20, 80, 8); pane(c, h, m, x + 30, y + 32, 68, 66, { frame: '#4a4038', bars: 1 }); }); }),
  layer((c, h, m) => { box(c, '#3b3a3c', 0, 0, S, S); each((x, y, i) => { box(c, '#8d8a86', x, y + 112, C, 16); box(c, '#55585c', x, y, C, 20); if (i === 2) { pane(c, h, m, x + 14, y + 26, 100, 96, { frame: '#777d84', fw: 4, sill: false, curtain: false }); box(c, '#d9dde0', x + 58, y + 70, 4, 22); box(c, '#d9dde0', x + 67, y + 70, 4, 22); } else { pane(c, h, m, x + 6, y + 26, 116, 82, { frame: '#777d84', fw: 4, bars: 0, sill: false, curtain: false }); c.globalAlpha = .8; for (const sy of [62, 80, 98]) { box(c, '#6b6862', x + 10, y + sy + 8, 108, 1.5); for (let q = x + 11; q < x + 115;) { const w = R(7, 2.5), t = R(8, 4); box(c, `hsl(${R() < .6 ? R(48, 12) : R(230, 180)},${R(30, 6)}%,${R(58, 22)}%)`, q, y + sy + 8 - t, w, t); q += w + R(3, .4); } } c.globalAlpha = 1; if (R() < .35) { const px = x + 16 + R(56); box(c, '#e6e1d6', px, y + 34, 26, 34); box(c, `hsl(${R(360)},32%,38%)`, px + 2, y + 36, 22, 17); for (let q = 0; q < 4; q++) box(c, '#77726a', px + 3, y + 56 + q * 2.6, R(20, 9), 1); } } }); }),
  layer((c, h, m) => { box(c, '#ded5c8', 0, 0, S, S); speck(c, 2500, '#8f8577', .2, 3); each((x, y, i) => { box(c, '#b8afa2', x, y + 120, C, 8); box(h, '#b0b0b0', x, y + 120, C, 8); if (i % 2) { pane(c, h, m, x + 16, y + 26, 96, 92, { bars: 1, sill: false }); c.globalAlpha = .9; for (let k = 0; k < 13; k++) box(c, '#3c4044', x + 6 + k * 9.6, y + 84, 2, 36); box(c, '#3c4044', x + 4, y + 82, 120, 4); box(c, '#f3f6fa', x + 4, y + 78, 120, 5); c.globalAlpha = 1; } else pane(c, h, m, x + 36, y + 34, 56, 54, { bars: 1 }); }); }),
  layer((c, h, m) => { box(c, '#59646c', 0, 0, S, S); each((x, y) => { for (let k = 0; k < 2; k++) pane(c, h, m, x + 5 + k * 64, y + 30, 54, 92, { frame: '#8c979e', fw: 3, bars: 0, sill: false, curtain: R() < .4, dark: '#34505f' }); box(c, '#46525a', x, y, C, 24); box(m, 'rgb(0,90,0)', x, y, C, 24); }); }),
  layer((c, h, m) => { for (let x = 0; x < S; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, '#dcdfe0'); g.addColorStop(.5, '#e4e6e7'); g.addColorStop(1, '#d8dbdc'); c.fillStyle = g; c.fillRect(x, 0, 16, S); const q = h.createLinearGradient(x, 0, x + 16, 0); q.addColorStop(0, '#808080'); q.addColorStop(.5, '#868686'); q.addColorStop(1, '#808080'); h.fillStyle = q; h.fillRect(x, 0, 16, S); } box(m, 'rgb(0,120,255)', 0, 0, S, S); speck(c, 260, '#6b4a30', .22, 9); }),
  layer((c, h, m) => { box(c, '#ddd4c0', 0, 0, S, S); for (let y = 0, r = 0; y < S; y += 32, r++) for (let x = -64; x < S; x += 64) { const o = r % 2 ? 32 : 0, k = R(); c.fillStyle = `rgba(${150 + k * 60},${138 + k * 55},${115 + k * 50},.28)`; c.fillRect(x + o, y, 63, 31); box(c, 'rgba(70,60,45,.35)', x + o, y, 64, 1.5); box(c, 'rgba(70,60,45,.35)', x + o, y, 1.5, 32); box(h, '#444', x + o, y, 64, 2); box(h, '#444', x + o, y, 2, 32); } speck(c, 1500, '#9b8c70', .25, 4); each((x, y) => { box(c, '#c8bda5', x + 32, y + 14, 64, 8); box(h, '#d0d0d0', x + 32, y + 14, 64, 8); pane(c, h, m, x + 40, y + 26, 48, 82, { frame: '#5b5344', bars: 1 }); }); }),
  layer((c, h, m) => { box(c, '#f1f5fa', 0, 0, S, S); for (let i = 0; i < 240; i++) { const x = R(S), y = R(S), r = R(50, 12), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(196,212,232,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); if (i < 90) { const q = h.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? 'rgba(200,200,200,.35)' : 'rgba(80,80,80,.3)'); q.addColorStop(1, 'rgba(128,128,128,0)'); h.fillStyle = q; h.fillRect(0, 0, S, S); } } box(m, 'rgb(0,205,255)', 0, 0, S, S); }),
  layer((c, h) => { box(c, '#8d8f96', 0, 0, S, S); for (let y = 0, r = 0; y < S; y += 16, r++) for (let x = -24; x < S; x += 24) {  } for (let i = 0; i < 130; i++) { const x = R(S), y = R(S), r = R(70, 20), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(245,249,253,.95)'); g.addColorStop(.6, 'rgba(240,246,252,.6)'); g.addColorStop(1, 'rgba(240,246,252,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); } }),
  layer((c) => { box(c, '#f0efec', 0, 0, S, S); speck(c, 1800, '#777', .12, 5); }),
  layer((c, h, m) => { box(c, '#ece6da', 0, 0, S, S); speck(c, 5000, '#8a8374', .22, 2.5); speck(h, 5000, '#fff', .3, 2.5); each((x, y, i, j) => { if ((i * 3 + j) % 5 === 2) return; pane(c, h, m, x + 26, y + 34, 76, 48, { frame: '#5e4634', bars: 2 }); }); }),
  layer((c, h, m) => { box(c, '#2f3c44', 0, 0, S, S); each((x, y) => { const g = c.createLinearGradient(x, y, x + C, y + C); g.addColorStop(0, '#7d9aa6'); g.addColorStop(.5, '#465a64'); g.addColorStop(1, '#708a95'); c.fillStyle = g; c.fillRect(x + 2, y + 2, C - 4, C - 4); box(m, 'rgb(0,18,0)', x + 2, y + 2, C - 4, C - 4); box(m, 'rgb(225,24,0)', x + 6, y + 40, C - 12, 76); box(h, '#606060', x, y, 3, C); box(h, '#606060', x, y, C, 3); }); }),
  // curtain wall: tall panes, slim aluminium mullions, spandrel at each slab
  layer((c, h, m) => { box(c, '#3a4a54', 0, 0, S, S); each((x, y) => { for (let k = 0; k < 2; k++) { const X = x + k * 64, t = R(), g = c.createLinearGradient(X, y, X + 40, y + C); g.addColorStop(0, t < .5 ? '#9db8c4' : '#86a3b2'); g.addColorStop(.45, '#54707e'); g.addColorStop(1, '#3a505c'); c.fillStyle = g; c.fillRect(X + 2, y + 24, 60, 102); box(m, 'rgb(235,16,0)', X + 2, y + 24, 60, 102); box(c, '#5d727d', X + 2, y + 2, 60, 21); box(m, 'rgb(0,40,0)', X + 2, y + 2, 60, 21); box(c, '#c3ccd1', X, y, 3, C); box(h, '#e4e4e4', X, y, 3, C); box(m, 'rgb(0,80,0)', X, y, 3, C); } box(c, '#aeb9bf', x, y + 22, C, 3); box(h, '#d8d8d8', x, y + 22, C, 3); }); }),
  // ribbon windows between precast bands
  layer((c, h, m) => { box(c, '#dcd8cf', 0, 0, S, S); speck(c, 2600, '#8d877a', .18, 2.5); each((x, y) => { box(h, '#c8c8c8', x, y, C, 50); box(c, 'rgba(60,55,48,.35)', x, y + 48, C, 3); pane(c, h, m, x, y + 52, C, 62, { frame: '#5a636a', fw: 0, bars: 2, sill: false, dark: '#2e4450' }); box(c, 'rgba(0,0,0,.28)', x, y + 52, C, 7); box(c, '#f2efe8', x, y + 114, C, 4); box(h, '#e8e8e8', x, y + 114, C, 4); box(c, 'rgba(60,55,48,.4)', x + 126, y, 2, 50); }); }),
  // Tyndall limestone, mottled, no windows
  layer((c, h) => { box(c, '#efe7d6', 0, 0, S, S); speck(c, 3200, '#a4926f', .16, 6); for (let y = 0, r = 0; y < S; y += 32, r++) for (let x = -64; x < S; x += 64) { const o = r % 2 ? 32 : 0, k = R(); c.fillStyle = `rgba(${165 + k * 70},${150 + k * 65},${122 + k * 60},.25)`; c.fillRect(x + o, y, 63, 31); box(c, 'rgba(90,78,58,.30)', x + o, y, 64, 1.5); box(c, 'rgba(90,78,58,.30)', x + o, y, 1.5, 32); box(h, '#606060', x + o, y, 64, 2); box(h, '#606060', x + o, y, 2, 32); } }),
  // brick with round-headed windows and stone hoods
  layer((c, h, m) => { box(c, '#cfc3b8', 0, 0, S, S); speck(c, 400, '#8d7a6c', .10, 16); each((x, y) => { const cx = x + 64, top = y + 44, dome = (g, f, r) => { g.fillStyle = f; g.beginPath(); g.arc(cx, top, r, Math.PI, 0); g.lineTo(cx + r, y + 112); g.lineTo(cx - r, y + 112); g.fill(); }; dome(c, '#e9e0cd', 34); dome(m, 'rgb(0,220,0)', 34); dome(h, '#d6d6d6', 34); dome(c, '#3d342c', 26); dome(h, '#606060', 26); const g = c.createLinearGradient(cx - 22, top - 22, cx + 10, y + 108); g.addColorStop(0, '#8fa6b4'); g.addColorStop(.4, '#2d3b46'); g.addColorStop(1, '#1a2229'); dome(c, g, 22); dome(m, 'rgb(255,30,0)', 22); box(c, '#3d342c', cx - 2, top - 22, 4, 90); box(c, '#3d342c', cx - 22, top, 44, 4); box(c, '#f4f7fb', x + 26, y + 112, 76, 7); box(h, '#e8e8e8', x + 26, y + 112, 76, 7); }); }),
];
export function facadeArrays(aniso) {
  const n = LAYERS.length, OS = aniso > 2 ? 1024 : 512, A = new Uint8Array(OS * OS * 4 * n), M = new Uint8Array(OS * OS * 4 * n);
  // Rasterize linework, glass masks and relief at the target resolution, one layer at a time.
  s = 7;
  const grab = c => c.getImageData(0, 0, OS, OS).data;
  LAYERS.forEach((paint, k) => {
    const [c, h, m] = paint(OS);
    const cd = grab(c), hd = grab(h), md = grab(m), o = k * OS * OS * 4;
    for (let y = 0; y < OS; y++) for (let x = 0; x < OS; x++) { const d = ((OS - 1 - y) * OS + x) * 4 + o, i = (y * OS + x) * 4; A[d] = cd[i]; A[d + 1] = cd[i + 1]; A[d + 2] = cd[i + 2]; A[d + 3] = md[i + 2];
      const l = hd[(y * OS + (x + OS - 1) % OS) * 4], r = hd[(y * OS + (x + 1) % OS) * 4], u = hd[(((y + OS - 1) % OS) * OS + x) * 4], b = hd[(((y + 1) % OS) * OS + x) * 4];
      M[d] = md[i]; M[d + 1] = md[i + 1]; M[d + 2] = Math.max(0, Math.min(255, 128 + (l - r) * .6)); M[d + 3] = Math.max(1, Math.min(255, 128 + (b - u) * .6)); }
  });
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, OS, OS, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { color: mk(A, true), aux: mk(M, false) };
}
export function facadeMaterial(aniso, U) {
  const { color, aux } = facadeArrays(aniso); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 1.15 }); if (U.rooms) m.defines = { ...m.defines, ROOMS: 1 };
  m.onBeforeCompile = sh => {
    scanUniforms(sh); sh.uniforms.tCol = { value: color }; sh.uniforms.tAux = { value: aux }; sh.uniforms.uNight = U.night;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aT; varying vec3 vT; varying float vNy; varying vec3 vWp,vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT; vNy=normal.y; vWn=normal; vWp=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray tCol,tAux; uniform float uNight; varying vec3 vT; varying float vNy; varying vec3 vWp,vWn; ${SCAN_GLSL} vec4 gAux; vec2 gSN; float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`)
      .replace('#include <map_fragment>', `float lay=floor(vT.z+.5); diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.84); vec3 tc=vec3(vT.xy*.25,lay); gAux=texture(tAux,tc); vec4 tC=texture(tCol,tc); diffuseColor.rgb*=tC.rgb; gSN=vec2(0.);
        float roomShade=1.;
        float grain=0.;
        { int sc=-1; float ts=2.,am=1.,nm=1.; int li=int(lay);
          if(li==1||li==15){sc=5;ts=1.25;nm=1.25;} else if(li==5){sc=9;ts=1.7;nm=1.35;} else if(li==7){sc=0;ts=3.4;} else if(li==8){sc=8;ts=1.9;nm=1.2;} else if(li==0||li==9){sc=7;ts=1.8;am=.45;nm=.7;} else if(li==10){sc=7;ts=1.4;nm=1.1;} else if(li==2||li==3||li==13||li==6||li==14){sc=6;ts=2.7;nm=1.05;}
          if(sc>=0){ vec3 wn=normalize(vWn); float hz=max(1e-3,length(wn.xz)); vec2 tg=vec2(wn.z,-wn.x)/hz; vec2 p=abs(wn.y)>.97?vWp.xz:vec2(dot(vWp.xz,tg),vWp.y/max(.25,hz)); p/=ts; float fa=1.-smoothstep(65.,240.,distance(vWp,cameraPosition));
            float k=tC.a*am; if(li==8)k*=1.-smoothstep(.45,.8,tC.g); vec3 d=scD(p,sc); if(sc==0)d=clamp(mix(d,scD(p*.37+.4,0),.5),vec3(.7),vec3(1.18)); if(sc==5)d*=.86+.28*h21(floor(vWp.xz*.07)); diffuseColor.rgb*=mix(vec3(1.),d,k*mix(.45,1.,fa)); gSN=scN(p,sc)*k*nm*fa;
            grain = clamp(dot(d, vec3(.3,.59,.11)) - 1., -.7, .7) * k * fa;
            // rain and salt streaks, darker under the eaves
            float st=texture(tSC,vec3(vec2(p.x*ts/5.,vWp.y/26.),6.)).g/uMean[6].g; if(abs(vNy)<.5&&li!=7)diffuseColor.rgb*=mix(1.,clamp(st,.56,1.15),.48*tC.a);
          } }
        if(abs(vNy)<.5){
          float baseAO=mix(.52,1.,smoothstep(-.05,2.8,vWp.y));
          diffuseColor.rgb*=baseAO*(.93+.07*sin(vWp.x*.31+vWp.z*.27)); // ground contact AO and weathering
          #ifdef ROOMS
          if(gAux.r>.5){ // parallax furnished room behind each window pane
            vec3 wn=normalize(cross(dFdx(vWp),dFdy(vWp))); vec3 vd=normalize(vWp-cameraPosition); if(dot(wn,vd)>0.)wn=-wn; float ds=distance(vWp,cameraPosition);
            vec3 tg=normalize(vec3(-wn.z,0.,wn.x)); vec3 r=vec3(dot(vd,tg)*(dot(dFdx(vT.xy),vec2(1.,0.))*dot(dFdx(vWp),tg)+dFdy(vT.x)*dot(dFdy(vWp),tg)<0.?-1.:1.),vd.y,max(.05,-dot(vd,wn)));
            vec2 q=fract(vT.xy); vec3 rd=vec3(r.x/3.4,r.y/3.1,r.z/3.9); vec3 k=vec3((rd.x>0.?1.-q.x:q.x)/max(abs(rd.x),1e-4),(rd.y>0.?1.-q.y:q.y)/max(abs(rd.y),1e-4),1./rd.z); float t=min(k.x,min(k.y,k.z)); vec3 hp=vec3(q,0.)+rd*t;
            float id=h21(floor(vT.xy)+lay*3.7); vec3 wl=mix(vec3(.64,.50,.36),vec3(.38,.48,.58),id);
            float blind=step(.55,fract(id*13.1))*step(hp.y,.25)*step(.05,fract(hp.y*14.));
            vec3 ceilGlow=vec3(.92,.90,.86)*(.6+step(length(hp.xy-.5),.18)*.6);
            vec3 rc=k.y<=t+1e-4?(rd.y>0.?ceilGlow:vec3(.30,.22,.16)):k.z<=t+1e-4?wl*(.68+.32*step(.45,fract(hp.x*2.4+id*5.)))*(hp.y<.42?.58:1.):wl*.80;
            rc=mix(rc,vec3(.24,.26,.28),blind*.45);
            // The sill, blinds and furniture obscure light inside the window.
            float furniture = (1.-smoothstep(.28,.32,hp.y)) * step(.4,fract(id*7.3))
              * smoothstep(.12,.17,hp.x) * (1.-smoothstep(.71,.78,hp.x));
            float depthLight = .34 + .71 * hp.y + .12 * (1. - hp.z);
            roomShade = mix(1., depthLight * (1.-blind*.47) * (1.-.68*furniture), 1.-smoothstep(50.,150.,ds));
            rc*=mix(.82,.26,hp.z)*(.55+.45*q.y); float fr=.14+.86*pow(1.-clamp(r.z,0.,1.),3.4); float a=(1.-smoothstep(45.,145.,ds))*(1.-fr)*(lay==2.?.82:.68); diffuseColor.rgb=mix(diffuseColor.rgb,rc,a);
          }
          #endif
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=(gAux.r>.5)?clamp(gAux.g*.75,.04,.22):clamp(gAux.g-grain*.19,.13,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=(lay==11.||lay==4.||lay==12.||gAux.r>.5)?.42*(1.-gAux.g):0.;')
      .replace('#include <normal_fragment_maps>', 'if(abs(vNy)<.98){vec3 upv=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 T=normalize(cross(upv,normal));vec3 Bn=cross(normal,T);vec2 nn=(gAux.ba-.502)*2.15+vec2(gSN.x,gSN.y)*1.12;normal=normalize(normal+T*nn.x+Bn*nn.y);}')
      .replace('#include <emissivemap_fragment>', `vec2 cel=floor(vT.xy); float hh=h21(cel+lay*7.31); float shop=lay==2.?1.:0.; float occupancy=step(1.-(shop>.5?.87:.52),hh);
        float onTime=fract(hh*19.53)*.50;
        float lit=occupancy*smoothstep(onTime,onTime+.42,uNight);
        vec3 wc=mix(vec3(1.,.64,.30),vec3(.78,.90,1.),step(.78,fract(hh*17.3))); wc=mix(wc,vec3(.45,.72,1.),step(.93,fract(hh*31.1))); totalEmissiveRadiance+=gAux.r*lit*wc*roomShade*(.66+fract(hh*7.7)*1.16)*(tC.rgb*.83+.30)*(shop>.5?1.45:1.05);`);
  }; m.customProgramCacheKey = () => 'fac4';
  return m;
}
