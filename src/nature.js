// Winter trees: photographed fir twigs and bark on grown skeletons, drawn as instances.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
let tex = null;
const img = u => fetch(import.meta.env.BASE_URL + 'scan/' + u).then(r => r.blob()).then(createImageBitmap);
const mkTex = (c, w) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (w) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// sprigs in the twig photo: centre x, tip y, base y, width (pixels of 1024)
const SPRIG = [[487, 412, 795, 345], [805, 458, 850, 340], [830, 40, 380, 300], [308, 40, 325, 245]];
export async function loadNature() {
  let tw, bk; try { [tw, bk] = await Promise.all([img('twig.webp'), img('bark.webp')]); } catch { return; }
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, r = rng(77);
  // one fir branch, seen from above: a stem carrying many real sprigs, with snow along the top
  const F = cv(512, 1024), g = F.getContext('2d'); const put = (k, x, y, a, s) => { const [cx, t, b, w] = SPRIG[k]; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.drawImage(tw, cx - w / 2, t, w, b - t, -w / 2, -(b - t), w, b - t); g.restore(); };
  g.strokeStyle = '#3a2c20'; g.lineWidth = 9; g.beginPath(); g.moveTo(256, 1024); g.lineTo(256, 120); g.stroke();
  for (let y = 1000; y > 130; y -= 27) { const t = 1 - y / 1024, s = (.62 - t * .28) * (.85 + r() * .3); for (const d of [-1, 1]) put(Math.floor(r() * 4), 256, y, d * (.95 + r() * .35 - t * .25), s); if (r() < .7) put(0, 256, y, (r() - .5) * .5, s * .7); } put(0, 256, 210, 0, .5);
  const snow = (c, G, n, a) => { G.globalCompositeOperation = 'source-atop'; for (let i = 0; i < n; i++) { const x = r() * c.width, y = r() * c.height, q = 8 + r() * 34, k = G.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, `rgba(238,243,250,${a})`); k.addColorStop(1, 'rgba(238,243,250,0)'); G.fillStyle = k; G.fillRect(x - q, y - q, q * 2, q * 2); } G.globalCompositeOperation = 'source-over'; };
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(16,30,22,.34)'; g.fillRect(0, 0, 512, 1024); g.globalCompositeOperation = 'source-over'; snow(F, g, 150, .62);
  // Needles near the stem receive less skylight than the exposed tips.
  const shade = g.createLinearGradient(0, 0, 0, F.height);
  shade.addColorStop(0, 'rgba(9,20,23,0)');
  shade.addColorStop(.55, 'rgba(9,20,23,.13)');
  shade.addColorStop(1, 'rgba(9,20,23,.52)');
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = shade;
  g.fillRect(0, 0, F.width, F.height);
  g.globalCompositeOperation = 'source-over';
  // bare twigs of a leafless elm with rime on them
  const E = cv(512, 512), e = E.getContext('2d'); const grow = (x, y, a, l, w, n) => { const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l; e.strokeStyle = n > 3 ? '#3d342c' : '#52473d'; e.lineWidth = w; e.lineCap = 'round'; e.beginPath(); e.moveTo(x, y); e.quadraticCurveTo((x + X) / 2 + (r() - .5) * l * .2, (y + Y) / 2, X, Y); e.stroke(); if (n <= 0) return; const m = 2; for (let i = 0; i < m; i++) grow(x + (X - x) * (.55 + .45 * i / m), y + (Y - y) * (.55 + .45 * i / m), a + (i % 2 ? 1 : -1) * (.24 + r() * .42), l * (.66 + r() * .16), Math.max(1.1, w * .62), n - 1); grow(X, Y, a + (r() - .5) * .3, l * .74, Math.max(1.1, w * .66), n - 1); };
  grow(256, 512, 0, 150, 5, 4); snow(E, e, 70, .4);
  const card = (c, cut) => { const m = new THREE.MeshStandardMaterial({ map: mkTex(c), alphaTest: cut, side: THREE.DoubleSide, roughness: .92 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <alphatest_fragment>', 'diffuseColor.a*=1.+min(1.2,.10*length(fwidth(vMapUv*vec2(512.)))); diffuseColor.a=min(1.,diffuseColor.a);\n#include <alphatest_fragment>'); }; m.customProgramCacheKey = () => 'card' + cut; return m; };
  const bark = mkTex((() => { const c = cv(512, 512); c.getContext('2d').drawImage(bk, 0, 0); return c; })(), true);
  tex = { fir: card(F, .42), twig: card(E, .34), far: card(E, .5), bark: new THREE.MeshStandardMaterial({ map: bark, color: '#b9aea6', roughness: 1 }), wood: new THREE.MeshStandardMaterial({ map: bark, color: '#8f857d', roughness: 1 }) };
}
const V = THREE.Vector3;
// Fold nearby boughs along their stems. Distant foliage and fine twigs use one quad.
function branch(P, N, UV, I, p, d, up, w, l, sag, seg = 1) {
  const side = new V().crossVectors(d, up).normalize(), cols = seg + 1;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, q = p.clone().addScaledVector(d, l * t);
    q.y -= sag * t * t * l;
    for (let j = 0; j < cols; j++) {
      const k = 2 * j / seg - 1, v = q.clone().addScaledVector(side, k * w / 2);
      v.y -= Math.abs(k) * w * (seg === 1 ? .10 : .18 * (1 - .45 * t));
      const n = new V(v.x, 0, v.z).normalize();
      n.y = 1;
      n.normalize();
      const b = P.length / 3;
      P.push(v.x, v.y, v.z);
      N.push(n.x, n.y, n.z);
      UV.push(j / seg, t);
      if (i && j) I.push(b - cols - 1, b - cols, b - 1, b - 1, b - cols, b);
    }
  }
}
const geo = (P, N, UV, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); return g; };
function tube(a, b, r0, r1, n = 6) { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, n, 1, true).translate(0, l / 2, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r0 * 5)), uv.getY(i) * l / 1.4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize())); return g.translate(a.x, a.y, a.z); }
function spruce(far) {
  const r = rng(far ? 31 : 29), H = 8.6, P = [], N = [], U = [], I = [];
  const rings = far ? 9 : 21;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), y = 1.14 + t * (H - 2.05);
    const radius = (2.35 * Math.pow(1 - t, .82) + .28) * (.93 + r() * .14);
    const count = far ? 5 : Math.round(9 - t * 3.5);
    for (let k = 0; k < count; k++) {
      const a = (k + r() * .55) / count * Math.PI * 2 + i * 1.9;
      const el = -.13 + t * .76 + (r() - .5) * .32;
      const d = new V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
      const up = new V(0, 1, 0).applyAxisAngle(d, (r() - .5) * .76);
      const p = new V(0, y + (r() - .5) * .39, 0);
      const len = radius * (.81 + r() * .29);
      const sag = .12 + r() * .13;
      branch(P, N, U, I, p, d, up, radius * (far ? 1.35 : .81), len, sag, far ? 1 : 2);
      // Smaller upright shoots break up the outline from the side.
      if (!far && (i + k) % 2) {
        const bud = p.clone().addScaledVector(d, len * .43);
        bud.y -= sag * len * .43 ** 2;
        const shoot = d.clone().addScaledVector(up, .55).normalize();
        branch(P, N, U, I, bud, shoot, new V(Math.sin(a), .25, -Math.cos(a)), radius * .36, len * .48, .18);
      }
    }
  }
  branch(P, N, U, I, new V(0, H - 1.1, 0), new V(0, 1, 0), new V(1, 0, 0), .6, 1.3, 0, 1); branch(P, N, U, I, new V(0, H - 1.1, 0), new V(0, 1, 0), new V(0, 0, 1), .6, 1.3, 0, 1);
  return [{ geometry: geo(P, N, U, I), material: tex.fir }, { geometry: tube(new V(), new V(0, H - .6, 0), .17, .03, far ? 4 : 8), material: tex.bark }];
}
function elm(far) {
  const r = rng(91), T = [], P = [], N = [], U = [], I = [], up = new V(0, 1, 0); const grow = (a, d, l, w, n) => { const b = a.clone().addScaledVector(d, l); T.push(tube(a, b, w, w * .72, far ? 3 : n > 3 ? 9 : n > 1 ? 6 : 4)); if (n <= (far ? 2 : 1)) { const q = far ? 1 : 2; for (let i = 0; i < q; i++) { const c = d.clone().add(new V((r() - .5) * .9, .15 + r() * .3, (r() - .5) * .9)).normalize(), s = far ? 3.1 : 1.9; branch(P, N, U, I, b.clone().addScaledVector(d, -.15), c, new V(r() - .5, r() * .5, r() - .5).normalize(), s, s, .05, 1); } if (n <= (far ? 2 : 0)) return; }
    const m = n > 3 ? 4 : r() < .45 ? 3 : 2, ph = r() * 6.28; for (let i = 0; i < m; i++) { const a2 = ph + i / m * 6.283, sp = n > 3 ? .42 : .55, s = new V(Math.cos(a2), 0, Math.sin(a2)), c = d.clone().addScaledVector(s, sp * (.7 + r() * .6)); c.y += .12; grow(b, c.normalize(), l * (n > 3 ? .86 : .74 + r() * .14), w * (.72 - m * .045), n - 1); } };
  grow(new V(0, -.1, 0), up.clone(), 2.3, .2, 4); const g = mergeGeometries(T); T.forEach(t => t.dispose()); return [{ geometry: g, material: tex.wood }, { geometry: geo(P, N, U, I), material: far ? tex.far : tex.twig }];
}
export function treeParts(id, far) {
  if (!tex) return null;
  if (id === 'spruce') return spruce(far);
  if (id === 'elm') return elm(far);
  return null;
}
