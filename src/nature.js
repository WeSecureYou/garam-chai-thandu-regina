// Trees, prairie grass, shrubs, flowers, and distant treeline silhouettes (elm, spruce, poplar across all seasons).
import { SZ, SEASONS, onSeason } from './season.js';
import { LEAN } from './lean.js';
import { LITE } from './power.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const LOW = LEAN || LITE > 0;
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

// Sprigs in the twig photo: centre x, tip y, base y, width (pixels of 1024)
const SPRIG = [[487, 412, 795, 345], [805, 458, 850, 340], [830, 40, 380, 300], [308, 40, 325, 245]];

export async function loadNature() {
  let tw, bk, as;
  try { [tw, bk, as] = await Promise.all([img('twig.webp'), img('bark.webp'), img('ash.webp')]); } catch { /* fallback below */ }
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const r = rng(77);

  if (tw && bk) {
    // 1. Spruce bough texture (winter snow-dusted & summer green)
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
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(26,48,34,.20)'; g.fillRect(0, 0, 512, 1024); g.globalCompositeOperation = 'source-over';
    const B = cv(512, 1024), bg = B.getContext('2d'); bg.drawImage(F, 0, 0);
    snow(F, g, 175, .66);
    const shade = g.createLinearGradient(0, 0, 0, F.height);
    shade.addColorStop(0, 'rgba(12,26,24,0)');
    shade.addColorStop(.55, 'rgba(12,26,24,.10)');
    shade.addColorStop(1, 'rgba(12,26,24,.34)');
    for (const q of [g, bg]) {
      q.globalCompositeOperation = 'source-atop';
      q.fillStyle = shade;
      q.fillRect(0, 0, F.width, F.height);
      q.globalCompositeOperation = 'source-over';
    }

    // 2. Bare twigs of a leafless tree with delicate hoarfrost/rime
    const E = cv(512, 512), e = E.getContext('2d'), TW = LOW ? 512 : 1024;
    E.width = E.height = TW; e.scale(TW / 512, TW / 512);
    const tips = [];
    // many fine crooked shoots rather than a few thick ones: that is what a bare elm looks like against the sky
    const grow = (x, y, a, l, w, n) => {
      const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l;
      e.strokeStyle = n > 3 ? '#37332f' : n > 1 ? '#4a4642' : '#625e59'; e.lineWidth = w; e.lineCap = 'round';
      e.beginPath(); e.moveTo(x, y); e.quadraticCurveTo((x + X) / 2 + (r() - .5) * l * .36, (y + Y) / 2 + (r() - .5) * l * .2, X, Y); e.stroke();
      if (w > 1.6 && r() < .3) { e.strokeStyle = 'rgba(214,220,228,.5)'; e.lineWidth = w * .3; e.beginPath(); e.moveTo(x, y - w * .3); e.lineTo(X, Y - w * .3); e.stroke(); }
      if (n <= 1) tips.push([X, Y]);
      if (n <= 0) return;
      for (let i = 0; i < 2; i++) if (!i || r() < .8) grow(x + (X - x) * (.35 + .6 * r()), y + (Y - y) * (.35 + .6 * r()), a + (i % 2 ? 1 : -1) * (.3 + r() * .55), l * (.58 + r() * .2), Math.max(1.05, w * .55), n - 1);
      grow(X, Y, a + (r() - .5) * .5, l * .72, Math.max(1.05, w * .62), n - 1);
    };
    grow(256, 512, 0, 142, 5.2, 5);
    const LF = cv(512, 512), lf = LF.getContext('2d'); lf.drawImage(E, 0, 0);
    if (as) {
      for (let i = 0; i < tips.length; i++) {
        const [tx, ty] = tips[i], s = 74 + r() * 44;
        lf.save(); lf.translate(tx, ty); lf.rotate((r() - .5) * 2.4);
        if (r() < .5) lf.scale(-1, 1);
        lf.globalAlpha = .86;
        lf.drawImage(as, -s * .45, -s * .85, s * .9, s);
        lf.restore();
      }
      lf.globalAlpha = 1;
    } else {
      for (let i = 0; i < 900; i++) {
        const [tx, ty] = tips[Math.floor(r() * tips.length)], a = r() * 6.28, q = Math.pow(r(), .7) * 42;
        const x = tx + Math.cos(a) * q, y = ty + Math.sin(a) * q * .9, l = 64 + r() * 26, L = 7 + r() * 8;
        lf.save(); lf.translate(x, y); lf.rotate(r() * 6.28); lf.fillStyle = `hsl(64,${14 + r() * 14}%,${Math.min(94, l)}%)`;
        lf.beginPath(); lf.moveTo(-L, 0); lf.quadraticCurveTo(0, -L * .62, L, 0); lf.quadraticCurveTo(0, L * .62, -L, 0); lf.fill(); lf.restore();
      }
    }

    // 3. Leaf crown spray atlas (2x2 on desktop: top row = airy lacy Elm sprays, bottom row = Poplar aspen sprays; 1x1 on LEAN/LITE)
    const Q = LOW ? 512 : 1024, CL = cv(Q, Q), lc = CL.getContext('2d');
    const drawElmSpray = (ox, oy, cw, ch) => {
      if (!as) return;
      // 8 airy botanical sprigs with internal sky gaps so overlapping cards read as leaves, not solid cardboard planes
      const layers = [
        { count: 4, sMin: .30, sMax: .38, spread: .12, shade: 'rgba(16,28,12,.16)' },
        { count: 5, sMin: .26, sMax: .35, spread: .17, shade: null },
      ];
      const cx = ox + cw * .5, cy = oy + ch * .54;
      lc.save();
      lc.strokeStyle = '#473c30'; lc.lineWidth = cw * .011; lc.lineCap = 'round';
      lc.beginPath(); lc.moveTo(cx, oy + ch * .82); lc.lineTo(cx, cy); lc.stroke();
      for (const a of [-.52, .48, -.14]) {
        lc.lineWidth = cw * .007;
        lc.beginPath(); lc.moveTo(cx, cy + ch * .05);
        lc.lineTo(cx + Math.sin(a) * cw * .17, cy - Math.cos(a) * ch * .17); lc.stroke();
      }
      lc.restore();
      for (const ly of layers) {
        for (let i = 0; i < ly.count; i++) {
          const t = (i / Math.max(1, ly.count - 1)) - .5;
          const a = t * 3.1 + (r() - .5) * .65;
          const dist = cw * (.04 + r() * ly.spread);
          const s = cw * (ly.sMin + r() * (ly.sMax - ly.sMin));
          lc.save();
          lc.translate(cx + Math.sin(a) * dist, cy - Math.cos(a) * dist * .82);
          lc.rotate(a * .82 + (r() - .5) * .5);
          if (r() < .5) lc.scale(-1, 1);
          lc.drawImage(as, -s * .38, -s * .78, s * .76, s);
          lc.restore();
        }
        if (ly.shade) {
          lc.save();
          lc.beginPath(); lc.rect(ox, oy, cw, ch); lc.clip();
          lc.globalCompositeOperation = 'source-atop';
          lc.fillStyle = ly.shade; lc.fillRect(ox, oy, cw, ch);
          lc.globalCompositeOperation = 'source-over';
          lc.restore();
        }
      }
    };
    const drawPoplarSpray = (ox, oy, cw, ch) => {
      // Trembling aspen / Regina poplar: fuller upright twigs + rich ovate-cordate leaves with natural spacing
      const cx = ox + cw * .5, cy = oy + ch * .84;
      const twigs = [];
      const growPop = (x, y, a, l, w, d) => {
        const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l;
        lc.strokeStyle = '#5c594c'; lc.lineWidth = w; lc.lineCap = 'round';
        lc.beginPath(); lc.moveTo(x, y); lc.quadraticCurveTo((x + X) / 2 + (r() - .5) * l * .10, (y + Y) / 2, X, Y); lc.stroke();
        twigs.push([x, y, X, Y]);
        if (d <= 0) return;
        for (const s of [-1, 1]) {
          if (r() < .88) growPop(x + (X - x) * (.42 + r() * .42), y + (Y - y) * (.42 + r() * .42), a + s * (.24 + r() * .26), l * (.62 + r() * .14), Math.max(1.4, w * .65), d - 1);
        }
        if (r() < .78) growPop(X, Y, a + (r() - .5) * .20, l * .68, Math.max(1.2, w * .65), d - 1);
      };
      growPop(cx, cy, (r() - .5) * .10, ch * .27, cw * .012, 3);
      for (const [x0, y0, x1, y1] of twigs) {
        const nL = 7 + Math.floor(r() * 3);
        for (let i = 0; i < nL; i++) {
          const t = .10 + .90 * (i / nL);
          const lx = Math.max(ox + cw * .15, Math.min(ox + cw * .85, x0 + (x1 - x0) * t + (r() - .5) * cw * .09));
          const ly = Math.max(oy + ch * .15, Math.min(oy + ch * .85, y0 + (y1 - y0) * t + (r() - .5) * ch * .09));
          const a = (r() - .5) * 6.28;
          const L = cw * (.044 + r() * .028), W = L * (.86 + r() * .20);
          const light = 38 + r() * 30;
          lc.save(); lc.translate(lx, ly); lc.rotate(a);
          lc.strokeStyle = 'rgba(104,106,78,.82)'; lc.lineWidth = Math.max(1.2, cw * .004);
          lc.beginPath(); lc.moveTo(0, L * .42); lc.lineTo(0, 0); lc.stroke();
          lc.fillStyle = `hsl(${70 + r() * 14},${26 + r() * 14}%,${Math.min(76, light)}%)`;
          lc.beginPath();
          lc.moveTo(0, -L * .95);
          lc.bezierCurveTo(W * .95, -L * .25, W * .98, L * .65, 0, L * .48);
          lc.bezierCurveTo(-W * .98, L * .65, -W * .95, -L * .25, 0, -L * .95);
          lc.fill();
          lc.strokeStyle = 'rgba(48,58,30,.44)'; lc.lineWidth = Math.max(1.0, cw * .003);
          lc.beginPath(); lc.moveTo(0, L * .42); lc.lineTo(0, -L * .78); lc.stroke();
          lc.restore();
        }
      }
    };

    if (LOW) {
      drawElmSpray(0, 0, Q, Q);
    } else {
      const H = Q / 2;
      drawElmSpray(0, 0, H, H);
      drawElmSpray(H, 0, H, H);
      drawPoplarSpray(0, H, H, H);
      drawPoplarSpray(H, H, H, H);
    }

    // Per-instance tree parameters computed early in vertex shader (before uv_vertex & beginnormal_vertex)
    const treeHashVS = isFir => `
      #ifdef USE_INSTANCING
      vec2 lp = instanceMatrix[3].xz;
      float lh = fract(sin(dot(floor(lp * 2.), vec2(12.99, 78.23))) * 43758.55);
      float lh2 = fract(sin(dot(floor(lp * 2.), vec2(93.98, 67.34))) * 24634.63);
      float lh3 = fract(sin(dot(floor(lp * 2.), vec2(41.13, 19.77))) * 61392.17);
      float sx = length(instanceMatrix[0].xyz), sy = length(instanceMatrix[1].xyz);
      float isPop = ${isFir || LOW ? '0.' : 'smoothstep(1.06, .99, sx / max(sy, .001))'};
      #else
      float lh = .5, lh2 = .5, lh3 = .5, isPop = 0.;
      vec2 lp = vec2(0.);
      #endif
    `;

    const card = (c, cut, kind) => {
      const isLeaf = kind === 'leaf', isTwig = kind === 'twig', isFir = kind === 'fir';
      const m = new THREE.MeshStandardMaterial({ map: mkTex(c), alphaTest: cut, side: THREE.DoubleSide, roughness: isFir ? .88 : .90, vertexColors: isLeaf });
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uLA: SZ.lA, uLB: SZ.lB, uSno: SZ.sno, uT: SZ.time });
        s.vertexShader = 'uniform vec3 uLA,uLB;uniform float uT;varying vec3 vLeaf;varying float vIsPop,vAO,vIsFall;\n'
          + (isLeaf && !LOW ? 'attribute float aCell;\n' : '')
          + (!isFir && !LOW ? 'attribute vec3 aPopPos,aPopNor;\n' : '')
          + s.vertexShader
          .replace('#include <uv_vertex>', `
            ${treeHashVS(isFir)}
            vIsPop = isPop;
            vAO = ${isLeaf ? 'color.r' : '1.'};
            vIsFall = smoothstep(.78, 1.05, uLA.r / max(uLA.g, .01));
            #include <uv_vertex>
            ${isLeaf && !LOW ? `
            #ifdef USE_MAP
            float colIdx = step(.5, aCell);
            float rowIdx = step(.5, isPop);
            vMapUv = vec2(vMapUv.x * .48 + .01 + colIdx * .5, vMapUv.y * .48 + .01 + (1. - rowIdx) * .5);
            #endif` : ''}`)
          .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
            ${!isFir && !LOW ? 'objectNormal = normalize(mix(objectNormal, aPopNor, isPop));' : ''}`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            ${!isFir && !LOW ? 'transformed = mix(transformed, aPopPos, isPop);' : ''}
            float tSize = mix(.87, 1.16, lh2);
            transformed *= tSize;
            vec2 lean = vec2(cos(lh3 * 6.2831), sin(lh3 * 6.2831)) * (.018 + lh2 * .042);
            transformed.xz += lean * max(0., transformed.y);
            float sw = max(0., transformed.y - 1.4);
            float freq = mix(1.25, 1.75, isPop);
            transformed.xz += vec2(sin(uT * freq + lp.x * .31 + transformed.y * .55), cos(uT * (freq * .88) + lp.y * .29 + transformed.x * .48)) * (.014 + .006 * isPop) * sw;
            ${isLeaf ? `
            float flt = sin(uT * mix(3.1, 5.2, isPop) + position.x * 3.1 + position.z * 2.7 + lh * 19.) * mix(.018, .034, isPop) * max(0., transformed.y - 2.2);
            transformed.y += flt * .5;
            transformed.xz += vec2(flt, -flt * .7);
            ` : ''}
            float isFall = smoothstep(.78, 1.05, uLA.r / max(uLA.g, .01));
            vec3 sumElm = mix(uLA * vec3(.70, .84, .66), uLB * vec3(.78, .88, .68), lh) * (.86 + .28 * fract(lh * 7.3));
            vec3 sumPop = mix(uLA, uLB, .35 + .65 * lh2) * vec3(.86, .98, .68);
            vec3 fallElm = mix(mix(vec3(.96, .52, .09), vec3(.80, .20, .06), fract(lh * 3.7)), vec3(.98, .72, .12), lh2 * .42);
            vec3 fallPop = mix(vec3(1.0, .78, .12), vec3(.92, .56, .08), lh2);
            vec3 elmCol = mix(sumElm, fallElm, isFall);
            vec3 popCol = mix(sumPop, fallPop, isFall);
            vec3 firCol = mix(vec3(.80, .92, .80), vec3(.72, .90, .94), lh2) * (.90 + .22 * lh);
            vLeaf = ${isFir ? 'firCol' : 'mix(elmCol, popCol, isPop)'};`);

        s.fragmentShader = 'uniform float uSno;varying vec3 vLeaf;varying float vIsPop,vAO,vIsFall;\n'
          + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
            ${isLeaf ? `
            float leafLum = dot(diffuseColor.rgb, vec3(.28, .62, .10));
            diffuseColor.rgb = mix(vec3(leafLum), diffuseColor.rgb, mix(.64, .12, vIsFall)) * mix(1.26, 1.38, vIsFall);
            diffuseColor.rgb *= vLeaf;
            ` : isTwig ? `
            float twLum = dot(diffuseColor.rgb, vec3(.28, .62, .10));
            float hasLf = step(.14, diffuseColor.g - diffuseColor.b * .7) * (1. - step(.5, uSno)); // frost on a winter twig is not a leaf
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(twLum) * 1.18, hasLf * vIsFall * .85);
            diffuseColor.rgb *= mix(vec3(1.), vLeaf * .98, hasLf);
            ` : `
            float isNeed = step(.04, diffuseColor.g - diffuseColor.b);
            diffuseColor.rgb *= mix(vec3(1.), vLeaf, isNeed * (1. - uSno * .75));
            `}`)
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
            {
              vec3 vDir = normalize(vViewPosition);
              vec3 lDir = directionalLights[0].direction;
              float backDot = max(0., dot(vDir, -lDir));
              float bk = pow(backDot, 3.6) * .42 + pow(backDot, 1.5) * .08;
              float rim = max(0., .50 - abs(dot(normal, lDir))) * .10;
              float sunPass = (1. - uSno * .85) * smoothstep(.45, .95, vAO);
              vec3 transCol = mix(vec3(1.06, 1.18, .34), vec3(1.25, .74, .18), step(.85, vLeaf.r / max(vLeaf.g, .01)));
              reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * transCol * (bk + rim) * sunPass * ${isFir ? '.32' : isTwig ? '.12' : '.62'};
            }
#endif`);

        s.fragmentShader = s.fragmentShader
          .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = 0.; material.specularColorBlended *= .18;')
          .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
          .replace('#include <alphatest_fragment>', (isLeaf ? 'diffuseColor.a*=smoothstep(.08,.28,abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition))));' : '') + 'diffuseColor.a*=1.+min(.32,.04*length(fwidth(vMapUv*vec2(512.)))); diffuseColor.a=min(1.,diffuseColor.a);\n#include <alphatest_fragment>');
      };
      m.customProgramCacheKey = () => 'tree5_' + kind + '_' + (LOW ? 'l' : 'h');
      return m;
    };

    const barkMat = (col, isWood) => {
      const m = new THREE.MeshStandardMaterial({ map: mkTex((() => { const c = cv(512, 512); c.getContext('2d').drawImage(bk, 0, 0); return c; })(), true), color: col, roughness: 1 });
      if (!LOW) { m.bumpMap = m.map; m.bumpScale = 5; }
      m.onBeforeCompile = s => {
        s.uniforms.uT = SZ.time;
        s.vertexShader = 'uniform float uT;varying float vIsPop,vLocY;\n'
          + (isWood && !LOW ? 'attribute vec3 aPopPos,aPopNor;\n' : '')
          + s.vertexShader
          .replace('#include <uv_vertex>', `
            ${treeHashVS(!isWood)}
            vIsPop = isPop;
            vLocY = position.y;
            #include <uv_vertex>`)
          .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
            ${isWood && !LOW ? 'objectNormal = normalize(mix(objectNormal, aPopNor, isPop));' : ''}`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            ${isWood && !LOW ? 'transformed = mix(transformed, aPopPos, isPop);' : ''}
            float tSize = mix(.87, 1.16, lh2);
            transformed *= tSize;
            vec2 lean = vec2(cos(lh3 * 6.2831), sin(lh3 * 6.2831)) * (.018 + lh2 * .042);
            transformed.xz += lean * max(0., transformed.y);
            float sw = max(0., transformed.y - 1.4);
            float freq = mix(1.25, 1.75, isPop);
            transformed.xz += vec2(sin(uT * freq + lp.x * .31 + transformed.y * .55), cos(uT * (freq * .88) + lp.y * .29 + transformed.x * .48)) * (.014 + .006 * isPop) * sw;`);
        s.fragmentShader = 'varying float vIsPop,vLocY;\n'
          + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
            float luma = dot(diffuseColor.rgb, vec3(.3, .59, .11));
            vec3 elmBark = mix(vec3(luma), diffuseColor.rgb, .45) * vec3(.92, .89, .84);
            float lent = smoothstep(.78, .95, sin(vLocY * 14. + vMapUv.x * 18.));
            vec3 popBark = mix(vec3(.46, .48, .41), vec3(.20, .19, .17), lent * .48) * (.72 + .52 * luma);
            popBark = mix(elmBark * .85, popBark, smoothstep(.4, 2.2, vLocY));
            diffuseColor.rgb = mix(elmBark, popBark, vIsPop);
            diffuseColor.rgb *= mix(.64, 1., smoothstep(0., .75, vLocY));`);
      };
      m.customProgramCacheKey = () => 'bark4_' + (isWood ? 'w' : 'b') + '_' + (LOW ? 'l' : 'h');
      return m;
    };

    tex = {
      fir: card(F, .38, 'fir'),
      twig: card(E, .34, 'twig'),
      far: card(E, .48, 'twig'),
      leaf: card(CL, .35, 'leaf'),
      leafFar: card(CL, .44, 'leaf'),
      bark: barkMat('#a29c97', false),
      wood: barkMat('#807b77', true),
    };
    const firM = [tex.fir.map, mkTex(B)], elmM = [tex.twig.map, mkTex(LF)];
    onSeason(({ snowy, id }) => {
      tex.fir.map = firM[snowy ? 0 : 1];
      tex.twig.map = tex.far.map = elmM[SEASONS[id].leaf];
      tex.leaf.visible = tex.leafFar.visible = !!SEASONS[id].leaf;
    });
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
      gg.strokeStyle = grad; gg.lineWidth = w; gg.lineCap = 'round';
      gg.beginPath(); gg.moveTo(x0, 256); gg.quadraticCurveTo(x0 + lean * .42, 256 - h * .58, x0 + lean, 256 - h); gg.stroke();
      if (rg() < .24) {
        gg.fillStyle = `rgb(${Math.round(cr * .8)},${Math.round(cg * .74)},${Math.round(cb * .62)})`;
        gg.beginPath(); gg.ellipse(x0 + lean, 256 - h, 4.5, 11, lean * .006, 0, Math.PI * 2); gg.fill();
      } else if (live && rg() < .16) {
        gg.fillStyle = rg() < .6 ? '#e8c21f' : '#c9b4e0'; gg.beginPath(); gg.arc(x0 + lean, 256 - h, 6.5, 0, Math.PI * 2); gg.fill();
      }
    }
    return mkTex(GC, false);
  };
  const grassM = [tuft(false), tuft(true)];
  const grassMat = new THREE.MeshStandardMaterial({ map: grassM[0], alphaTest: .36, side: THREE.DoubleSide, roughness: .95, metalness: 0 });
  grassMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vec3(0.,1.,0.)); vec3 nonPerturbedNormal=normal;'); };
  grassMat.customProgramCacheKey = () => 'pgrass';

  // Dormant winter shrub card
  const SC = cv(256, 256), sg = SC.getContext('2d'), rs = rng(513);
  const drawTwig = (x, y, a, l, w, depth) => {
    const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l;
    sg.strokeStyle = depth > 2 ? '#3f342a' : depth > 1 ? '#4f4236' : '#5e5042';
    sg.lineWidth = w; sg.lineCap = 'round';
    sg.beginPath(); sg.moveTo(x, y); sg.lineTo(X, Y); sg.stroke();
    if (rs() < .55) {
      sg.strokeStyle = 'rgba(218,228,240,.58)'; sg.lineWidth = Math.max(.8, w * .42);
      sg.beginPath(); sg.moveTo(x, y - w * .25); sg.lineTo(X, Y - w * .25); sg.stroke();
    }
    if (depth <= 0) return;
    const kids = 2 + (rs() < .4 ? 1 : 0);
    for (let i = 0; i < kids; i++) drawTwig(X, Y, a + (rs() - .5) * 1.15, l * (.62 + rs() * .18), Math.max(1.2, w * .68), depth - 1);
  };
  for (let i = 0; i < 7; i++) drawTwig(128 + (rs() - .5) * 56, 252, (rs() - .5) * 1.15, 64 + rs() * 24, 5.2, 3);
  const SL = cv(256, 256), sl = SL.getContext('2d'); sl.drawImage(SC, 0, 0);
  for (let i = 0; i < 620; i++) {
    const a = Math.PI * (1 + rs()), q = Math.sqrt(rs()) * 118, x = 128 + Math.cos(a) * q, y = 214 + Math.sin(a) * q * 1.35 + rs() * 34, k = 3 + rs() * 5;
    sl.fillStyle = `hsl(66,${16 + rs() * 16}%,${46 + rs() * 40}%)`; sl.beginPath(); sl.ellipse(x, y, k, k * .55, rs() * 6.28, 0, Math.PI * 2); sl.fill();
  }
  const shrubM = [mkTex(SC, false), mkTex(SL, false)];
  const shrubMat = new THREE.MeshStandardMaterial({ map: shrubM[0], alphaTest: .35, side: THREE.DoubleSide, roughness: .94 });

  // Distant winter treeline silhouette strip
  const TC = cv(512, 128), tg = TC.getContext('2d'), rt = rng(889);
  const bgG = tg.createLinearGradient(0, 72, 0, 128);
  bgG.addColorStop(0, 'rgba(64,74,82,0)'); bgG.addColorStop(.55, 'rgba(58,68,78,.88)'); bgG.addColorStop(1, 'rgba(52,62,72,1)');
  tg.fillStyle = bgG; tg.fillRect(0, 72, 512, 56);
  for (let i = 0; i < 190; i++) {
    const cx = (i / 190) * 512 + (rt() - .5) * 4, isSpruce = rt() < .42, h = isSpruce ? 28 + rt() * 44 : 18 + rt() * 34, w = isSpruce ? 4.5 + rt() * 5.5 : 7 + rt() * 11, sh = Math.round(44 + rt() * 30);
    if (isSpruce) {
      for (let t = 0; t < 7; t++) {
        const f = t / 6, y = 128 - h * (.12 + f * .85), rx = Math.max(1.2, w * (1 - f * .82) * (.75 + rt() * .4)), ry = Math.max(2, h * .14);
        tg.fillStyle = `rgba(${sh - 4},${sh + 6},${sh + 10},${.68 + rt() * .25})`;
        tg.beginPath(); tg.ellipse(cx + (rt() - .5) * 1.4, y, rx, ry, 0, 0, Math.PI * 2); tg.fill();
      }
      tg.fillStyle = 'rgba(202,216,232,.18)'; tg.beginPath(); tg.ellipse(cx, 128 - h * .86, w * .35, h * .12, 0, 0, Math.PI * 2); tg.fill();
    } else {
      const puffs = 3 + Math.floor(rt() * 3);
      for (let p = 0; p < puffs; p++) {
        const ox = (rt() - .5) * w * .8, oy = 128 - h * (.42 + rt() * .52), rx = w * (.32 + rt() * .32), ry = h * (.20 + rt() * .20);
        tg.fillStyle = `rgba(${sh + 10},${sh + 10},${sh + 14},${.52 + rt() * .26})`;
        tg.beginPath(); tg.ellipse(cx + ox, oy, rx, ry, 0, 0, Math.PI * 2); tg.fill();
      }
    }
  }
  const treeLineTex = mkTex(TC, true); treeLineTex.wrapT = THREE.ClampToEdgeWrapping;
  onSeason(({ id }) => {
    const s = SEASONS[id], live = id === 'spring' || id === 'summer';
    grassMat.map = grassM[live ? 1 : 0]; shrubMat.map = shrubM[s.leaf];
    shrubMat.color.set(s.leaf ? id === 'fall' ? '#c06a3a' : s.lA : '#ffffff');
  });

  // Flowers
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
function branch(P, N, UV, I, p, d, up, w, l, sag, seg = 1) {
  const side = new V().crossVectors(d, up).normalize(), cols = seg + 1;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, q = p.clone().addScaledVector(d, l * t);
    q.y -= sag * t * t * l;
    for (let j = 0; j < cols; j++) {
      const k = 2 * j / seg - 1, v = q.clone().addScaledVector(side, k * w / 2);
      v.y -= Math.abs(k) * w * (seg === 1 ? .10 : .18 * (1 - .45 * t));
      const n = new V(v.x, 0, v.z).normalize(); n.y = 1; n.normalize();
      const b = P.length / 3;
      P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); UV.push(j / seg, t);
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

function tube(a, b, r0, r1, n = 6, gnarl = 0) {
  const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, n, gnarl ? 3 : 1, true).translate(0, l / 2, 0);
  if (gnarl) { // no two sides of a limb alike, and a slight crook between the joints
    const p = g.attributes.position, q = a.x * 3.7 + a.z * 5.3 + a.y * 2.1;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / l, th = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + gnarl * (.55 * Math.sin(th * 3 + q + t * 5) + .45 * Math.sin(th * 5 - q * 2 + t * 11)), bend = Math.sin(t * Math.PI) * l * .055;
      p.setXYZ(i, p.getX(i) * k + Math.sin(q) * bend, p.getY(i), p.getZ(i) * k + Math.cos(q * 1.7) * bend);
    }
    g.computeVertexNormals();
  }
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r0 * 5)), uv.getY(i) * l / 1.4);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()));
  return g.translate(a.x, a.y, a.z);
}

function spruce(far) {
  const r = rng(far ? 31 : 29), H = LOW ? 8.6 : 9.8, P = [], N = [], U = [], I = [];
  const rings = far ? 9 : 21;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), y = 1.05 + t * (H - 1.95);
    const tierGap = .82 + .34 * Math.sin(i * 2.1) * .5 + r() * .24;
    const radius = (2.45 * Math.pow(1 - t, .84) + .24) * tierGap;
    const count = far ? 5 : Math.round(9 - t * 3.5);
    for (let k = 0; k < count; k++) {
      if (!far && r() < .08) continue;
      const a = (k + r() * .65) / count * Math.PI * 2 + i * 1.9;
      const el = -.16 + t * .80 + (r() - .5) * .34;
      const d = new V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
      const up = new V(0, 1, 0).applyAxisAngle(d, (r() - .5) * .78);
      const p = new V(0, y + (r() - .5) * .42, 0);
      const len = radius * (.76 + r() * .38);
      const sag = .14 + r() * .14;
      branch(P, N, U, I, p, d, up, radius * (far ? 1.35 : .78), len, sag, far ? 1 : 2);
      if (!far && (i + k) % 2) {
        const bud = p.clone().addScaledVector(d, len * .43);
        bud.y -= sag * len * .43 ** 2;
        const shoot = d.clone().addScaledVector(up, .55).normalize();
        branch(P, N, U, I, bud, shoot, new V(Math.sin(a), .25, -Math.cos(a)), radius * .36, len * .48, .18);
      }
    }
  }
  branch(P, N, U, I, new V(0, H - 1.25, 0), new V(0, 1, 0), new V(1, 0, 0), .56, 1.45, 0, 1);
  branch(P, N, U, I, new V(0, H - 1.25, 0), new V(0, 1, 0), new V(0, 0, 1), .56, 1.45, 0, 1);
  const trunk = LOW ? tube(new V(), new V(0, H - .6, 0), .17, .03, far ? 4 : 8) : mergeGeometries([
    tube(new V(0, -.05, 0), new V(0, .75, 0), .24, .16, far ? 4 : 7),
    tube(new V(0, .72, 0), new V(0, H - .55, 0), .16, .03, far ? 4 : 7),
  ]);
  return [{ geometry: geo(P, N, U, I), material: tex.fir }, { geometry: trunk, material: tex.bark }];
}

function crown(tips, far, r, cellBuf = null, isPoplar = false) {
  const P = [], N = [], U = [], I = [], C = [], mid = new V(), box = new THREE.Box3();
  for (const [b] of tips) box.expandByPoint(b);
  box.getCenter(mid);
  const half = box.getSize(new V()).multiplyScalar(.5).addScalar(.8);
  const n = new V(), d = new V(), a = new V(), b2 = new V(), dir = new V();
  const perTip = far ? 2 : (LOW ? 4 : 6);
  for (const [b, , bDir] of tips) {
    const lobeScale = .76 + r() * .52;
    for (let i = 0; i < perTip; i++) {
      const baseW = far ? 1.55 : (LOW ? 1.05 : (isPoplar ? .92 : .80));
      const w = baseW * (.74 + r() * .52) * lobeScale;
      const outBias = bDir ? bDir.clone().multiplyScalar((i === 0 ? .58 : .20) * lobeScale) : new V();
      n.set(r() - .5, (r() - .35) * .85, r() - .5).normalize();
      const c = b.clone().add(outBias).addScaledVector(n, isPoplar ? .18 : .26).add(new V((r() - .5) * (isPoplar ? .72 : 1.16), (r() - .34) * (isPoplar ? 1.08 : 1.12), (r() - .5) * (isPoplar ? .72 : 1.16)));
      a.crossVectors(n, new V(0, 1, .01)).normalize();
      b2.crossVectors(a, n).normalize();
      const k0 = P.length / 3, t = r() * 6.28, cs = Math.cos(t), sn = Math.sin(t);
      const cell = r();
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const u = (x * cs - y * sn) * w, v = (x * sn + y * cs) * w;
        const p = c.clone().addScaledVector(a, u).addScaledVector(b2, v);
        P.push(p.x, p.y, p.z);
        d.copy(p).sub(mid).divide(half);
        const q = Math.min(1, d.length());
        d.normalize(); d.y += .52; d.normalize();
        dir.copy(d).multiplyScalar(.72).addScaledVector(n, .28).normalize();
        N.push(dir.x, dir.y, dir.z);
        U.push((x + 1) / 2, (y + 1) / 2);
        const l = .60 + .38 * q + .12 * Math.max(-.5, (p.y - mid.y) / half.y);
        C.push(l, l, l * .96);
        if (cellBuf) cellBuf.push(cell);
      }
      I.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3);
    }
  }
  const g = geo(P, N, U, I);
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  if (cellBuf) g.setAttribute('aCell', new THREE.Float32BufferAttribute(cellBuf, 1));
  return g;
}

function buildDeciduous(far, isPoplar) {
  const r = rng(91), T = [], P = [], N = [], U = [], I = [], up = new V(0, 1, 0), tips = [], rl = rng(173);
  const grow = (a, d, l, w, n, isMain = false) => {
    const b = a.clone().addScaledVector(d, l);
    const segs = far ? 3 : n > 3 ? 8 : n > 1 ? 5 : 4;
    T.push(tube(a, b, w, w * .72, segs, far || LOW ? 0 : .13));
    if (n <= 2) tips.push([b, n, d.clone()]);
    if (n <= (far ? 2 : 1)) {
      const q = far ? 1 : 2;
      for (let i = 0; i < q; i++) {
        const rx = r() - .5, ry = r(), rz = r() - .5;
        const ux = r() - .5, uy = r() * .5, uz = r() - .5;
        const spread = isPoplar ? .58 : .95;
        const c = d.clone().add(new V(rx * spread, (isPoplar ? .36 : .14) + ry * .3, rz * spread)).normalize();
        const s = far ? (isPoplar ? 2.2 : 3.0) : (isPoplar ? 1.45 : 1.9);
        branch(P, N, U, I, b.clone().addScaledVector(d, -.15), c, new V(ux, uy, uz).normalize(), s, s, isPoplar ? .02 : .06, 1);
      }
      if (n <= (far ? 2 : 0)) return;
    }
    const m = n > 3 ? 4 : r() < .45 ? 3 : 2, ph = r() * 6.28;
    for (let i = 0; i < m; i++) {
      const rSp = r(), rLen = r();
      if (isPoplar) {
        const isLeader = i === 0 && (n >= 2 || isMain);
        const a2 = ph + i / m * 6.283;
        const sp = isLeader ? .06 : (n > 3 ? .34 : .38);
        const s = new V(Math.cos(a2), 0, Math.sin(a2));
        const c = d.clone().addScaledVector(s, sp * (.75 + rSp * .45));
        c.y += isLeader ? .95 : .52;
        const start = isLeader ? b : a.clone().lerp(b, .22 + .75 * i / m);
        grow(start, c.normalize(), l * (isLeader ? .88 : .56 + rLen * .16), w * (isLeader ? .78 : .64 - m * .04), n - 1, isLeader);
      } else {
        const a2 = ph + i / m * 6.283, sp = n > 3 ? .48 : .60, s = new V(Math.cos(a2), 0, Math.sin(a2));
        const c = d.clone().addScaledVector(s, sp * (.72 + rSp * .58));
        c.y += n > 3 ? .15 : .08;
        grow(b, c.normalize(), l * (n > 3 ? .86 : .72 + rLen * .18), w * (.72 - m * .045), n - 1, false);
      }
    }
  };
  if (isPoplar) {
    T.push(tube(new V(0, -.08, 0), new V(0, .55, 0), .24, .17, far ? 3 : 8));
    grow(new V(0, .52, 0), new V(.02, 1, -.01).normalize(), 2.65, .17, 4, true);
  } else {
    if (!LOW) T.push(tube(new V(0, -.08, 0), new V(0, .55, 0), .28, .20, far ? 3 : 8));
    grow(new V(0, LOW ? -.1 : .50, 0), up.clone(), LOW ? 2.3 : 1.85, .20, 4, false);
  }
  const g = mergeGeometries(T); T.forEach(t => t.dispose());
  const twigG = geo(P, N, U, I);
  const cellBuf = LOW ? null : [];
  const leafG = crown(tips, far, rl, cellBuf, isPoplar);
  return { wood: g, twig: twigG, leaf: leafG };
}

function elm(far) {
  const base = buildDeciduous(far, false);
  if (!LOW) {
    const pop = buildDeciduous(far, true);
    for (const k of ['wood', 'twig', 'leaf']) {
      base[k].setAttribute('aPopPos', new THREE.Float32BufferAttribute(pop[k].attributes.position.array, 3));
      base[k].setAttribute('aPopNor', new THREE.Float32BufferAttribute(pop[k].attributes.normal.array, 3));
      pop[k].dispose();
    }
  }
  return [
    { geometry: base.wood, material: tex.wood },
    { geometry: base.twig, material: far ? tex.far : tex.twig },
    { geometry: base.leaf, material: far ? tex.leafFar : tex.leaf },
  ];
}

export function treeParts(id, far) {
  if (!tex) return null;
  if (id === 'spruce') return spruce(far);
  if (id === 'elm') return elm(far);
  return null;
}
export function getNatureExtra() { return extraTex; }
