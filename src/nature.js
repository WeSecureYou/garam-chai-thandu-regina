// Winter trees, dead prairie grass, dormant shrubs, and distant treeline silhouettes (procedural + photographed twig/bark).
import { SZ, SEASONS, onSeason } from './season.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
let tex = null;
let extraTex = null;

const img = u => fetch(import.meta.env.BASE_URL + 'scan/' + u + __SCAN__).then(r => r.blob()).then(createImageBitmap);
const mkTex = (c, w, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (w) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// sprigs in the twig photo: centre x, tip y, base y, width (pixels of 1024)
const SPRIG = [[487, 412, 795, 345], [805, 458, 850, 340], [830, 40, 380, 300], [308, 40, 325, 245]];

export async function loadNature() {
  let tw, bk, as;
  try { [tw, bk, as] = await Promise.all([img('twig.webp'), img('bark.webp'), img('ash.webp')]); } catch { /* fallback below */ }
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const r = rng(77);

  if (tw && bk) {
    // one fir branch, seen from above: a stem carrying many real sprigs, with heavy snow along the top
    const F = cv(512, 1024), g = F.getContext('2d');
    const put = (k, x, y, a, s) => {
      const [cx, t, b, w] = SPRIG[k];
      g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
      g.drawImage(tw, cx - w / 2, t, w, b - t, -w / 2, -(b - t), w, b - t);
      g.restore();
    };
    g.strokeStyle = '#3a2c20'; g.lineWidth = 9; g.beginPath(); g.moveTo(256, 1024); g.lineTo(256, 120); g.stroke();
    for (let y = 1000; y > 130; y -= 26) {
      const t = 1 - y / 1024, s = (.64 - t * .28) * (.85 + r() * .3);
      for (const d of [-1, 1]) put(Math.floor(r() * 4), 256, y, d * (.95 + r() * .35 - t * .25), s);
      if (r() < .72) put(0, 256, y, (r() - .5) * .5, s * .72);
    }
    put(0, 256, 210, 0, .52);
    const snow = (c, G, n, a) => {
      G.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < n; i++) {
        const x = r() * c.width, y = r() * c.height, q = 8 + r() * 34;
        const k = G.createRadialGradient(x, y, 0, x, y, q);
        k.addColorStop(0, `rgba(238,243,250,${a})`);
        k.addColorStop(1, 'rgba(238,243,250,0)');
        G.fillStyle = k; G.fillRect(x - q, y - q, q * 2, q * 2);
      }
      G.globalCompositeOperation = 'source-over';
    };
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(16,30,22,.32)'; g.fillRect(0, 0, 512, 1024); g.globalCompositeOperation = 'source-over';
    const B = cv(512, 1024), bg = B.getContext('2d'); bg.drawImage(F, 0, 0);
    snow(F, g, 175, .66);
  // Needles near the stem receive less skylight than the exposed tips.
  const shade = g.createLinearGradient(0, 0, 0, F.height);
  shade.addColorStop(0, 'rgba(9,20,23,0)');
  shade.addColorStop(.55, 'rgba(9,20,23,.13)');
  shade.addColorStop(1, 'rgba(9,20,23,.52)');
  for (const q of [g, bg]) {
    q.globalCompositeOperation = 'source-atop';
    q.fillStyle = shade;
    q.fillRect(0, 0, F.width, F.height);
    q.globalCompositeOperation = 'source-over';
  }

    // bare twigs of a leafless elm with delicate hoarfrost/rime on them
    const E = cv(512, 512), e = E.getContext('2d');
    const grow = (x, y, a, l, w, n) => {
      const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l;
      e.strokeStyle = n > 3 ? '#3b322a' : '#53483f'; e.lineWidth = w; e.lineCap = 'round';
      e.beginPath(); e.moveTo(x, y); e.quadraticCurveTo((x + X) / 2 + (r() - .5) * l * .2, (y + Y) / 2, X, Y); e.stroke();
      if (n <= 1) tips.push([X, Y]);
      if (n <= 0) return;
      for (let i = 0; i < 2; i++) grow(x + (X - x) * (.55 + .45 * i / 2), y + (Y - y) * (.55 + .45 * i / 2), a + (i % 2 ? 1 : -1) * (.24 + r() * .42), l * (.66 + r() * .16), Math.max(1.1, w * .62), n - 1);
      grow(X, Y, a + (r() - .5) * .3, l * .74, Math.max(1.1, w * .66), n - 1);
    };
    const tips = [];
    grow(256, 512, 0, 150, 5.2, 4);
    // the same twigs in leaf: pale leaves here, the season tints them in the shader
    const LF = cv(512, 512), lf = LF.getContext('2d'); lf.drawImage(E, 0, 0);
    for (let i = 0; i < 1500; i++) {
      const [tx, ty] = tips[Math.floor(r() * tips.length)], a = r() * 6.28, q = Math.pow(r(), .7) * 46;
      const x = tx + Math.cos(a) * q, y = ty + Math.sin(a) * q * .9, l = 58 + r() * 30 + (512 - y) * .03, L = 8 + r() * 9;
      lf.save(); lf.translate(x, y); lf.rotate(r() * 6.28); lf.fillStyle = `hsl(62,${10 + r() * 14}%,${Math.min(96, l)}%)`;
      lf.beginPath(); lf.moveTo(-L, 0); lf.quadraticCurveTo(0, -L * .62, L, 0); lf.quadraticCurveTo(0, L * .62, -L, 0); lf.fill();
      lf.strokeStyle = 'rgba(70,70,40,.35)'; lf.lineWidth = 1; lf.beginPath(); lf.moveTo(-L, 0); lf.lineTo(L, 0); lf.stroke(); lf.restore();
    }
    snow(E, e, 90, .46);
    // a thick clump for the crown, laid from photographed ash sprigs: the ones behind sit in the shade of the ones in front
    const Q = matchMedia('(pointer: coarse)').matches ? 512 : 1024, CL = cv(Q, Q), lc = CL.getContext('2d');
    if (as) for (let k = 0; k < 3; k++) {
      const m = [16, 15, 12][k];
      for (let i = 0; i < m; i++) { const a = (i + r() * .8) / m * 6.283, s = Q * (.40 - k * .035) * (.85 + r() * .3), q = Q * (.05 + r() * .07) * (k ? 1 : 1.5); lc.save(); lc.translate(Q / 2 + Math.sin(a) * q, Q / 2 - Math.cos(a) * q); lc.rotate(a + (r() - .5) * .5); if (r() < .5) lc.scale(-1, 1); lc.drawImage(as, -s * .37, -s, s * .74, s); lc.restore(); }
      if (k < 2) { lc.globalCompositeOperation = 'source-atop'; lc.fillStyle = k ? 'rgba(10,16,8,.26)' : 'rgba(8,13,8,.5)'; lc.fillRect(0, 0, Q, Q); lc.globalCompositeOperation = 'source-over'; }
    }

    const card = (c, cut, leafy, vc) => {
      const m = new THREE.MeshStandardMaterial({ map: mkTex(c), alphaTest: cut, side: THREE.DoubleSide, roughness: .92, vertexColors: !!vc });
      m.onBeforeCompile = s => {
        if (leafy) { // each tree picks its own shade, and the crown moves a little in the wind
          Object.assign(s.uniforms, { uLA: SZ.lA, uLB: SZ.lB, uSno: SZ.sno, uT: SZ.time });
          s.vertexShader = 'uniform vec3 uLA,uLB;uniform float uT;varying vec3 vLeaf;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            #ifdef USE_INSTANCING
            vec2 lp=instanceMatrix[3].xz; float lh=fract(sin(dot(floor(lp*2.),vec2(12.99,78.23)))*43758.55);
            transformed.xz+=vec2(sin(uT*1.3+lp.x+position.y*.6),cos(uT*1.1+lp.y+position.x*.5))*.012*max(0.,position.y-2.);
            #else
            float lh=.5;
            #endif
            vLeaf=mix(uLA,uLB,lh)*(.82+.36*fract(lh*7.3));`);
          s.fragmentShader = 'uniform float uSno;varying vec3 vLeaf;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 ${vc ? 'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.25,.65,.1))),diffuseColor.rgb,.42)*4.5;' : ''} diffuseColor.rgb*=vLeaf;`)
            // sunlight that comes through the leaves when the sun is behind the tree
            .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
 { float bk = pow(max(0., dot(normalize(vViewPosition), -directionalLights[0].direction)), 2.5), wr = max(0., .45 - dot(normal, directionalLights[0].direction)) * .5; reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.05, 1.12, .45) * (bk * .13 + wr * .06); }
#endif`);
        }
        s.fragmentShader = s.fragmentShader
          // leaves have no mirror edge: without this the rounded crown reflects the sky like a pale haze
          .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = 0.; material.specularColorBlended *= .25;')
          .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
          .replace('#include <alphatest_fragment>', (vc ? 'diffuseColor.a*=smoothstep(.16,.46,abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition))));' : '') + 'diffuseColor.a*=1.+min(1.2,.10*length(fwidth(vMapUv*vec2(512.)))); diffuseColor.a=min(1.,diffuseColor.a);\n#include <alphatest_fragment>');
      };
      m.customProgramCacheKey = () => 'card3' + cut + (leafy ? 'l' : '') + (vc ? 'v' : '');
      return m;
    };
    const bark = mkTex((() => { const c = cv(512, 512); c.getContext('2d').drawImage(bk, 0, 0); return c; })(), true);
    tex = {
      fir: card(F, .42),
      twig: card(E, .34, true),
      far: card(E, .5, true),
      leaf: card(CL, .40, true, true), leafFar: card(CL, .46, true, true),
      bark: new THREE.MeshStandardMaterial({ map: bark, color: '#b9aea6', roughness: 1 }),
      wood: new THREE.MeshStandardMaterial({ map: bark, color: '#8f857d', roughness: 1 }),
    };
    const firM = [tex.fir.map, mkTex(B)], elmM = [tex.twig.map, mkTex(LF)];
    onSeason(({ snowy, id }) => { tex.fir.map = firM[snowy ? 0 : 1]; tex.twig.map = tex.far.map = elmM[SEASONS[id].leaf]; tex.leaf.visible = tex.leafFar.visible = !!SEASONS[id].leaf; });
  }

  // Build procedural prairie dead-grass tuft texture (straw/tan blades dusted with frost)
  const tuft = live => {
  const GC = cv(256, 256), gg = GC.getContext('2d'), rg = rng(311);
  for (let i = 0; i < 48; i++) {
    const x0 = 128 + (rg() - .5) * 140;
    const h = 75 + rg() * 155;
    const lean = (rg() - .5) * 95;
    const w = 3.2 + rg() * 4.5;
    const tone = rg();
    const cr = Math.round((live ? 44 : 115) + tone * 65), cg = Math.round((live ? 96 : 92) + tone * 52), cb = Math.round((live ? 34 : 52) + tone * 34);
    const grad = gg.createLinearGradient(x0, 256, x0 + lean, 256 - h);
    grad.addColorStop(0, `rgb(${Math.round(cr * .5)},${Math.round(cg * .48)},${Math.round(cb * .46)})`);
    grad.addColorStop(.55, `rgb(${cr},${cg},${cb})`);
    grad.addColorStop(1, rg() > .62 ? live ? `rgb(128,160,66)` : `rgb(218,224,232)` : `rgb(${Math.min(255, cr + 25)},${Math.min(255, cg + 22)},${Math.min(255, cb + 16)})`);
    gg.strokeStyle = grad;
    gg.lineWidth = w;
    gg.lineCap = 'round';
    gg.beginPath();
    gg.moveTo(x0, 256);
    gg.quadraticCurveTo(x0 + lean * .42, 256 - h * .58, x0 + lean, 256 - h);
    gg.stroke();
    // Occasional dried seed head at tip
    if (rg() < .24) {
      gg.fillStyle = `rgb(${Math.round(cr * .8)},${Math.round(cg * .74)},${Math.round(cb * .62)})`;
      gg.beginPath();
      gg.ellipse(x0 + lean, 256 - h, 4.5, 11, lean * .006, 0, Math.PI * 2);
      gg.fill();
    } else if (live && rg() < .16) { // dandelions and prairie asters
      gg.fillStyle = rg() < .6 ? '#e8c21f' : '#c9b4e0'; gg.beginPath(); gg.arc(x0 + lean, 256 - h, 6.5, 0, Math.PI * 2); gg.fill();
    }
  }
  return mkTex(GC, false); };
  const grassM = [tuft(false), tuft(true)];
  const grassMat = new THREE.MeshStandardMaterial({
    map: grassM[0],
    alphaTest: .36,
    side: THREE.DoubleSide,
    roughness: .95,
    metalness: 0,
  });
  grassMat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vec3(0.,1.,0.)); vec3 nonPerturbedNormal=normal;');
  };
  grassMat.customProgramCacheKey = () => 'pgrass';

  // Dormant winter shrub card (tangled dark twigs with delicate rime frost dusting along branches)
  const SC = cv(256, 256), sg = SC.getContext('2d'), rs = rng(513);
  const drawTwig = (x, y, a, l, w, depth) => {
    const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l;
    sg.strokeStyle = depth > 2 ? '#3f342a' : depth > 1 ? '#4f4236' : '#5e5042';
    sg.lineWidth = w; sg.lineCap = 'round';
    sg.beginPath(); sg.moveTo(x, y); sg.lineTo(X, Y); sg.stroke();
    // Delicate thin frost edge along top-facing twigs instead of big white dots
    if (rs() < .55) {
      sg.strokeStyle = 'rgba(218,228,240,.58)';
      sg.lineWidth = Math.max(0.8, w * 0.42);
      sg.beginPath(); sg.moveTo(x, y - w * 0.25); sg.lineTo(X, Y - w * 0.25); sg.stroke();
    }
    if (depth <= 0) return;
    const kids = 2 + (rs() < .4 ? 1 : 0);
    for (let i = 0; i < kids; i++) {
      drawTwig(X, Y, a + (rs() - .5) * 1.15, l * (.62 + rs() * .18), Math.max(1.2, w * .68), depth - 1);
    }
  };
  for (let i = 0; i < 7; i++) drawTwig(128 + (rs() - .5) * 56, 252, (rs() - .5) * 1.15, 64 + rs() * 24, 5.2, 3);
  const SL = cv(256, 256), sl = SL.getContext('2d'); sl.drawImage(SC, 0, 0);
  for (let i = 0; i < 620; i++) {
    const a = Math.PI * (1 + rs()), q = Math.sqrt(rs()) * 118, x = 128 + Math.cos(a) * q, y = 214 + Math.sin(a) * q * 1.35 + rs() * 34, k = 3 + rs() * 5;
    sl.fillStyle = `hsl(66,${16 + rs() * 16}%,${46 + rs() * 40}%)`; sl.beginPath(); sl.ellipse(x, y, k, k * .55, rs() * 6.28, 0, Math.PI * 2); sl.fill();
  }
  const shrubM = [mkTex(SC, false), mkTex(SL, false)];
  const shrubMat = new THREE.MeshStandardMaterial({
    map: shrubM[0], alphaTest: .35, side: THREE.DoubleSide, roughness: .94,
  });

  // Distant winter treeline silhouette strip (soft organic shelterbelt of snow-dusted spruce & low poplar crowns)
  const TC = cv(512, 128), tg = TC.getContext('2d'), rt = rng(889);
  // Continuous soft hedgerow base fading up from horizon
  const bgG = tg.createLinearGradient(0, 72, 0, 128);
  bgG.addColorStop(0, 'rgba(64,74,82,0)');
  bgG.addColorStop(0.55, 'rgba(58,68,78,0.88)');
  bgG.addColorStop(1, 'rgba(52,62,72,1)');
  tg.fillStyle = bgG;
  tg.fillRect(0, 72, 512, 56);
  // Organic clustered conifer & poplar domes (NO sharp cartoon pyramids or diagonal sticks!)
  for (let i = 0; i < 190; i++) {
    const cx = (i / 190) * 512 + (rt() - .5) * 4;
    const isSpruce = rt() < .42;
    const h = isSpruce ? 28 + rt() * 44 : 18 + rt() * 34;
    const w = isSpruce ? 4.5 + rt() * 5.5 : 7 + rt() * 11;
    const sh = Math.round(44 + rt() * 30);
    if (isSpruce) {
      // Narrow organic stippled evergreen spire (soft layered puffs)
      for (let t = 0; t < 7; t++) {
        const f = t / 6;
        const y = 128 - h * (0.12 + f * 0.85);
        const rx = Math.max(1.2, w * (1 - f * 0.82) * (0.75 + rt() * 0.4));
        const ry = Math.max(2, h * 0.14);
        tg.fillStyle = `rgba(${sh - 4},${sh + 6},${sh + 10},${0.68 + rt() * 0.25})`;
        tg.beginPath();
        tg.ellipse(cx + (rt() - .5) * 1.4, y, rx, ry, 0, 0, Math.PI * 2);
        tg.fill();
      }
      // Subtle frost highlight near crest
      tg.fillStyle = 'rgba(202,216,232,0.18)';
      tg.beginPath();
      tg.ellipse(cx, 128 - h * 0.86, w * 0.35, h * 0.12, 0, 0, Math.PI * 2);
      tg.fill();
    } else {
      // Soft misty bare poplar/willow crown cluster
      const puffs = 3 + Math.floor(rt() * 3);
      for (let p = 0; p < puffs; p++) {
        const ox = (rt() - .5) * w * 0.8;
        const oy = 128 - h * (0.42 + rt() * 0.52);
        const rx = w * (0.32 + rt() * 0.32);
        const ry = h * (0.20 + rt() * 0.20);
        tg.fillStyle = `rgba(${sh + 10},${sh + 10},${sh + 14},${0.52 + rt() * 0.26})`;
        tg.beginPath();
        tg.ellipse(cx + ox, oy, rx, ry, 0, 0, Math.PI * 2);
        tg.fill();
      }
    }
  }
  const treeLineTex = mkTex(TC, true);
  treeLineTex.wrapT = THREE.ClampToEdgeWrapping;
  onSeason(({ id }) => {
    const s = SEASONS[id], live = id === 'spring' || id === 'summer';
    grassMat.map = grassM[live ? 1 : 0]; shrubMat.map = shrubM[s.leaf]; shrubMat.color.set(s.leaf ? id === 'fall' ? '#c06a3a' : s.lA : '#ffffff');
  });
  // Flowers for the beds: the petals are painted grey and take the colour of their row, the leaves stay green.
  const FC = cv(256, 192), fc = FC.getContext('2d'), rf = rng(4021);
  for (let i = 0; i < 150; i++) { const x = 14 + rf() * 228, h = 40 + rf() * 95; fc.strokeStyle = `hsl(${92 + rf() * 28},${42 + rf() * 18}%,${15 + rf() * 20}%)`; fc.lineWidth = 3 + rf() * 5; fc.lineCap = 'round'; fc.beginPath(); fc.moveTo(x, 192); fc.quadraticCurveTo(x + (rf() - .5) * 18, 192 - h * .6, x + (rf() - .5) * 44, 192 - h); fc.stroke(); }
  for (let i = 0; i < 46; i++) {
    const x = 18 + rf() * 220, y = 22 + Math.pow(rf(), .8) * 108, R = 9 + rf() * 6, n = 6, o = rf() * 6;
    for (let k = 0; k < n; k++) { const a = o + k / n * 6.283, v = Math.round(178 + rf() * 77); fc.fillStyle = `rgb(${v},${v},${v})`; fc.beginPath(); fc.ellipse(x + Math.cos(a) * R * .56, y + Math.sin(a) * R * .5, R * .58, R * .42, a, 0, 6.283); fc.fill(); }
    fc.fillStyle = '#e8b21c'; fc.beginPath(); fc.arc(x, y, R * .27, 0, 6.283); fc.fill();
  }
  const flowerMat = new THREE.MeshStandardMaterial({ map: mkTex(FC, false), alphaTest: .4, side: THREE.DoubleSide, roughness: .9 });
  flowerMat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); vec3 nonPerturbedNormal=normal;')
      .replace('#include <color_fragment>', '#if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)||defined(USE_COLOR_ALPHA)\n float fq=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)); diffuseColor.rgb*=mix(vec3(1.),vColor.rgb,1.-smoothstep(.02,.07,fq));\n#endif');
  };
  flowerMat.customProgramCacheKey = () => 'flower';
  extraTex = { grassMat, shrubMat, treeLineTex, flowerMat };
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

const geo = (P, N, UV, I) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  return g;
};

function tube(a, b, r0, r1, n = 6) {
  const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, n, 1, true).translate(0, l / 2, 0);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r0 * 5)), uv.getY(i) * l / 1.4);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()));
  return g.translate(a.x, a.y, a.z);
}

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

// The leaves of the crown: clumps around the branch ends, lit as one soft round shape and darker towards the inside.
function crown(tips, far, r) {
  const P = [], N = [], U = [], I = [], C = [], mid = new V(), box = new THREE.Box3(); for (const [b] of tips) box.expandByPoint(b); box.getCenter(mid); const half = box.getSize(new V()).multiplyScalar(.5).addScalar(1), n = new V(), d = new V(), a = new V(), b2 = new V();
  for (const [b] of tips) for (let i = 0, m = far ? 1 : 4; i < m; i++) {
    const w = (far ? 1.75 : 1.12) * (.8 + r() * .5), c = b.clone().add(new V((r() - .5) * .9, (r() - .35) * .8, (r() - .5) * .9)); n.set(r() - .5, (r() - .5) * .9, r() - .5).normalize(); a.crossVectors(n, new V(0, 1, .01)).normalize(); b2.crossVectors(a, n).normalize(); const k0 = P.length / 3, t = r() * 6.28, cs = Math.cos(t), sn = Math.sin(t);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const u = (x * cs - y * sn) * w, v = (x * sn + y * cs) * w, p = c.clone().addScaledVector(a, u).addScaledVector(b2, v); P.push(p.x, p.y, p.z); d.copy(p).sub(mid).divide(half); const q = Math.min(1, d.length()); d.normalize(); d.y += .55; d.normalize(); N.push(d.x, d.y, d.z); U.push((x + 1) / 2, (y + 1) / 2); const l = .42 + .54 * q + .16 * Math.max(-.6, (p.y - mid.y) / half.y); C.push(l, l, l * .94);
    }
    I.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3);
  }
  const g = geo(P, N, U, I); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}

function elm(far) {
  const r = rng(91), T = [], P = [], N = [], U = [], I = [], up = new V(0, 1, 0), tips = [], rl = rng(173);
  const grow = (a, d, l, w, n) => {
    const b = a.clone().addScaledVector(d, l);
    T.push(tube(a, b, w, w * .72, far ? 3 : n > 3 ? 9 : n > 1 ? 6 : 4));
    if (n <= 2) tips.push([b, n]);
    if (n <= (far ? 2 : 1)) {
      const q = far ? 1 : 2;
      for (let i = 0; i < q; i++) {
        const c = d.clone().add(new V((r() - .5) * .9, .15 + r() * .3, (r() - .5) * .9)).normalize(), s = far ? 3.1 : 1.95;
        branch(P, N, U, I, b.clone().addScaledVector(d, -.15), c, new V(r() - .5, r() * .5, r() - .5).normalize(), s, s, .05, 1);
      }
      if (n <= (far ? 2 : 0)) return;
    }
    const m = n > 3 ? 4 : r() < .45 ? 3 : 2, ph = r() * 6.28;
    for (let i = 0; i < m; i++) {
      const a2 = ph + i / m * 6.283, sp = n > 3 ? .42 : .55, s = new V(Math.cos(a2), 0, Math.sin(a2)), c = d.clone().addScaledVector(s, sp * (.7 + r() * .6));
      c.y += .12;
      grow(b, c.normalize(), l * (n > 3 ? .86 : .74 + r() * .14), w * (.72 - m * .045), n - 1);
    }
  };
  grow(new V(0, -.1, 0), up.clone(), 2.3, .2, 4);
  const g = mergeGeometries(T); T.forEach(t => t.dispose());
  return [{ geometry: g, material: tex.wood }, { geometry: geo(P, N, U, I), material: far ? tex.far : tex.twig }, { geometry: crown(tips, far, rl), material: far ? tex.leafFar : tex.leaf }];
}
export function treeParts(id, far) {
  if (!tex) return null;
  if (id === 'spruce') return spruce(far);
  if (id === 'elm') return elm(far);
  return null;
}
export function getNatureExtra() { return extraTex; }
