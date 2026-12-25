// Rich visual art, cached 3D wallpaper & vehicle studio renders, portraits, and food photos for the phone.
import * as THREE from 'three';
import { createVehicle, VEHICLES } from './vehicles.js';
import { REAL } from './carmodels.js';
import { LOGO } from './logos.js';
import { faceCanvas, WHO } from './lobby.js';

// Harmonious studio grounds for vehicles (never plain grey boxes)
const VEH_GROUND = {
  huracan: 'linear-gradient(145deg,#3b1d12,#8c3416 62%,#e06b33)',
  p911: 'linear-gradient(145deg,#2a210c,#735812 64%,#d9a92a)',
  r8: 'linear-gradient(145deg,#1d242e,#404e61 65%,#7a8fa6)',
  gtr: 'linear-gradient(145deg,#1b1e24,#3f4654 64%,#838d9e)',
  c7: 'linear-gradient(145deg,#381116,#7d1f28 64%,#c9404b)',
  urus: 'linear-gradient(145deg,#2e250b,#7d6412 64%,#dbad23)',
  ghost: 'linear-gradient(145deg,#1a171c,#3a3240 65%,#6c6175)',
  m5: 'linear-gradient(145deg,#0d2b1c,#185e3c 64%,#319c68)',
  x5m: 'linear-gradient(145deg,#10203a,#1f3f70 64%,#406eb5)',
  m3c: 'linear-gradient(145deg,#0e2242,#1b427d 64%,#3a72c4)',
  m4c: 'linear-gradient(145deg,#0f2f4d,#1f629c 64%,#4797db)',
  m2c: 'linear-gradient(145deg,#1f2830,#425566 64%,#7d97ad)',
  m3: 'linear-gradient(145deg,#2e161c,#6b2c3b 64%,#ad4e62)',
  gt63: 'linear-gradient(145deg,#1e2226,#434a52 64%,#7e8791)',
  gt634: 'linear-gradient(145deg,#1e2226,#434a52 64%,#7e8791)',
  rs6: 'linear-gradient(145deg,#331117,#752130 64%,#ba4156)',
  g63: 'linear-gradient(145deg,#171a1c,#343a3e 65%,#636c73)',
  sedan: 'linear-gradient(145deg,#1c2a36,#365269 65%,#678ba6)',
  hatch: 'linear-gradient(145deg,#0b3254,#1561a3 64%,#3d95db)',
  suv: 'linear-gradient(145deg,#122f24,#215e46 64%,#419977)',
  pickup: 'linear-gradient(145deg,#2e1f16,#6b422a 64%,#ab6e49)',
  rickshaw: 'linear-gradient(145deg,#0e3322,#1a6b44 62%,#f0b429)',
  bike: 'linear-gradient(145deg,#361317,#7a222d 64%,#c44957)',
  scooter: 'linear-gradient(145deg,#1e3610,#467a1e 64%,#7dbf3b)',
  tempo: 'linear-gradient(145deg,#30260c,#735814 64%,#cca02b)',
  chakdo: 'linear-gradient(145deg,#112647,#214c8a 64%,#477fd1)',
  truck: 'linear-gradient(145deg,#381d0f,#803e1c 64%,#c96a36)',
  bus: 'linear-gradient(145deg,#381316,#7a242c 64%,#bd4651)',
  f1: 'linear-gradient(145deg,#2e0d12,#7d1925 62%,#d93245)',
};
export const vehicleGround = id => VEH_GROUND[id] || 'linear-gradient(145deg,#1c2228,#36424d 64%,#617382)';

export const DEF_CAR_COL = {
  c7: '#a31219', gtr: '#78808a', r8: '#e9ecee', urus: '#f0c312', ghost: '#232028',
  huracan: '#e5580e', p911: '#f0c312', m5: '#147a46', gt63: '#737a82', gt634: '#5b6066',
  m3c: '#1e52a3', m4c: '#2980d1', m2c: '#e9ecee', x5m: '#285296', rs6: '#b01e2b', g63: '#26292e',
  sedan: '#d8e0e8', hatch: '#0f82e6', suv: '#187549', pickup: '#9c4e24', bike: '#b8212e',
  scooter: '#73c223', tempo: '#f0c312', chakdo: '#22529e', truck: '#e5580e', bus: '#b52432',
  rickshaw: '#198754', f1: '#d92638',
};

// Real CC-BY DoorDash food photos (credited in public/models/CREDITS.md)
export const FOOD_PHOTOS = {
  'Punjabi thali': '/food/thali.jpg',
  'Masala dosa': '/food/dosa.jpg',
  'Donair': '/food/donair.jpg',
  'Pizza': '/food/pizza.jpg',
  'Pho': '/food/pho.jpg',
};

// Character portrait cache (dataURL cropped head-and-shoulders from lobby.js shots)
const faceUrls = new Map();
const faceWait = new Map();

function cropFaceToUrl(src) {
  const cv = document.createElement('canvas');
  cv.width = 144; cv.height = 144;
  const g = cv.getContext('2d');
  // lobby portrait is 264x300; focus cleanly on head and upper shoulders
  const sw = src.width, sh = src.height;
  const side = Math.round(Math.min(sw * 0.78, sh * 0.68));
  const sx = Math.round((sw - side) / 2);
  const sy = Math.round(sh * 0.03);
  g.drawImage(src, sx, sy, side, side, 0, 0, 144, 144);
  return cv.toDataURL('image/webp', 0.88);
}

export function getFaceUrl(key) {
  if (!key) return null;
  if (faceUrls.has(key)) return faceUrls.get(key);
  const cv = faceCanvas(key);
  if (cv) {
    const url = cropFaceToUrl(cv);
    faceUrls.set(key, url);
    return url;
  }
  return null;
}

export function requestFace(G, key, onReady) {
  if (!key) return;
  const cached = getFaceUrl(key);
  if (cached) { onReady?.(cached); return; }
  if (!G.lobby?.faceOne) return;
  if (!WHO.some(w => w[0] === key)) return;
  let p = faceWait.get(key);
  if (!p) {
    p = G.lobby.faceOne(key).then(cv => {
      faceWait.delete(key);
      if (!cv) return null;
      const url = cropFaceToUrl(cv);
      faceUrls.set(key, url);
      return url;
    }).catch(() => { faceWait.delete(key); return null; });
    faceWait.set(key, p);
  }
  p.then(url => { if (url) onReady?.(url); });
}

// Wallpaper cache: ONE extra frame rendered from a curated portrait camera near the player
const wallCache = new Map();
let lastWallKey = '';

export function wallpaperKey(G) {
  const p = G.pos();
  const gx = Math.round(p.x / 35), gz = Math.round(p.z / 35);
  const hr = Math.round((G.sky?.time || 12) * 2) / 2;
  const wk = G.sky?.kind || 'clear';
  const sz = G.sky?.season || 'winter';
  const ind = G.inside?.kind || 'out';
  return `${ind}|${gx},${gz}|${hr}|${wk}|${sz}`;
}

export function captureWallpaper(G) {
  if (!G?.r || !G?.scene || !G?.cam) return null;
  const key = wallpaperKey(G);
  if (wallCache.has(key)) {
    lastWallKey = key;
    return wallCache.get(key);
  }
  const r = G.r, dom = r.domElement;
  if (!dom || dom.width < 4 || dom.height < 4) return wallCache.get(lastWallKey) || null;

  const W = 390, H = 844;
  const pr = r.getPixelRatio();
  const cssW = dom.width / pr, cssH = dom.height / pr;
  const ph = Math.max(120, Math.floor(cssH));
  const pw = Math.max(80, Math.min(Math.floor(cssW), Math.floor(ph * (W / H))));

  const p = G.pos();
  const yaw = typeof G.heading === 'function' ? G.heading() : (G.cy || 0);
  const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
  const sideX = Math.cos(yaw), sideZ = -Math.sin(yaw);

  const cam = new THREE.PerspectiveCamera(58, W / H, 0.25, 950);
  if (G.inside) {
    cam.position.set(p.x - fwdX * 1.8 + sideX * 0.6, (p.y || 0) + 1.9, p.z - fwdZ * 1.8 + sideZ * 0.6);
    cam.lookAt(p.x + fwdX * 6, (p.y || 0) + 1.65, p.z + fwdZ * 6);
  } else if (G.player?.car) {
    cam.position.set(p.x - fwdX * 6.4 + sideX * 2.4, (p.y || 0) + 2.8, p.z - fwdZ * 6.4 + sideZ * 2.4);
    cam.lookAt(p.x + fwdX * 20, (p.y || 0) + 2.8, p.z + fwdZ * 20);
  } else {
    // Sweeping elevated portrait street vista aimed down the avenue (avoids flat building backs)
    const ang = yaw + 0.42;
    const vx = Math.sin(ang), vz = Math.cos(ang);
    cam.position.set(p.x - vx * 5.2, (p.y || 0) + 4.1, p.z - vz * 5.2);
    cam.lookAt(p.x + vx * 28, (p.y || 0) + 5.6, p.z + vz * 28);
  }
  cam.updateMatrixWorld(true);

  const prevRT = r.getRenderTarget();
  const prevVP = new THREE.Vector4(); r.getViewport(prevVP);
  const prevSC = new THREE.Vector4(); r.getScissor(prevSC);
  const prevSCT = r.getScissorTest();
  const prevExp = r.toneMappingExposure;

  let dataUrl = null;
  try {
    // Render one portrait strip directly with the game's real AgX/exposure/fog/sky (no readRenderTargetPixels stall)
    r.setRenderTarget(null);
    r.toneMappingExposure = G.inside ? 0.86 : (G.sky?.exposure || 1);
    r.setViewport(0, 0, pw, ph);
    r.setScissor(0, 0, pw, ph);
    r.setScissorTest(true);
    r.render(G.scene, cam);

    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const g = out.getContext('2d');
    const sx = 0, sw = Math.round(pw * pr), sh = Math.round(ph * pr), sy = Math.max(0, dom.height - sh);
    g.drawImage(dom, sx, sy, sw, sh, 0, 0, W, H);
    dataUrl = out.toDataURL('image/jpeg', 0.82);
  } catch (e) {
    console.warn('phone wallpaper capture:', e?.message || e);
  } finally {
    r.setScissorTest(prevSCT);
    r.setScissor(prevSC);
    r.setViewport(prevVP);
    r.setRenderTarget(prevRT);
    r.toneMappingExposure = prevExp;
    // Immediately restore the live game frame so nothing flashes
    try {
      if (G.comp) G.comp.render(0);
      else r.render(G.scene, G.cam);
    } catch {}
  }

  if (dataUrl) {
    wallCache.set(key, dataUrl);
    lastWallKey = key;
    if (wallCache.size > 10) {
      const oldest = wallCache.keys().next().value;
      wallCache.delete(oldest);
    }
  }
  return dataUrl || wallCache.get(lastWallKey) || null;
}

export function clearWallpaperCache() { wallCache.clear(); lastWallKey = ''; }

// Cached studio renders of vehicles from the game's own 3D models (one at a time while idle)
const vehCache = new Map();
const vehQueue = [];
let vehBusy = false;

function waitFrame(ms = 16) { return new Promise(r => setTimeout(r, ms)); }
function waitIdle() {
  return new Promise(r => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => r(), { timeout: 180 });
    else setTimeout(r, 40);
  });
}

// Loaded models carry hidden parts that inflate the bounding box, so frame by the pixels that were really drawn.
function cropToCar(cv, d) {
  const W = cv.width, H = cv.height;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (d[(y * W + x) * 4 + 3] < 150) continue; // skips the soft shadow
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 - x0 < 8 || y1 - y0 < 8) return cv;
  const m = Math.round((x1 - x0) * .05);
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(W - 1, x1 + m); y1 = Math.min(H - 1, y1 + m);
  const o = document.createElement('canvas');
  o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}

async function renderOneVehicle(G, id, col) {
  const key = `${id}:${col}`;
  if (vehCache.has(key)) return vehCache.get(key);
  if (!G?.r || !VEHICLES[id]) return null;
  const W = 960, H = 570; // drawn large, then cropped to the car
  let v = null, rt = null, scene = null;
  try {
    scene = new THREE.Scene();
    // Clean warm-neutral studio rig that brings out clearcoat, chrome, and body curves
    const hemi = new THREE.HemisphereLight('#f4f7fc', '#57524c', 2.0);
    const keyL = new THREE.DirectionalLight('#fff2df', 2.9);
    keyL.position.set(6, 7.5, 8);
    const fillL = new THREE.DirectionalLight('#b9d6ff', 1.25);
    fillL.position.set(-7, 3.2, 4);
    const rimL = new THREE.DirectionalLight('#ffe8c7', 1.8);
    rimL.position.set(-2, 4.5, -8);
    scene.add(hemi, keyL, fillL, rimL);

    v = createVehicle(id, { color: col, seed: 7 });
    scene.add(v.group);
    v.setLights?.({ head: 1 });

    // If this vehicle loads a real GLB model asynchronously, wait briefly so we draw the real car!
    if (REAL[id]) {
      const t0 = performance.now();
      while (!v.fresh && performance.now() - t0 < 4500) await waitFrame(60);
      await waitFrame(30);
    }

    v.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(v.group);
    const size = new THREE.Vector3(), center = new THREE.Vector3();
    box.getSize(size); box.getCenter(center);
    if (!Number.isFinite(size.x) || size.lengthSq() < 0.01) return null;

    // Soft grounded studio shadow oval under the car (not a hard box)
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 128; shCanvas.height = 128;
    const sg = shCanvas.getContext('2d');
    const gr = sg.createRadialGradient(64, 64, 12, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,0.48)');
    gr.addColorStop(0.55, 'rgba(0,0,0,0.20)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
    const shTex = new THREE.CanvasTexture(shCanvas);
    const shMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size.x * 1.42, size.z * 1.24),
      new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })
    );
    shMesh.rotation.x = -Math.PI / 2;
    shMesh.position.set(center.x, box.min.y + 0.02, center.z);
    scene.add(shMesh);

    // Classic hero 3/4 front angle — generous framing so tall wheels, rickshaws, and spoilers never clip
    const cam = new THREE.PerspectiveCamera(28, W / H, 0.1, 100);
    const maxDim = Math.max(size.z * 0.96, size.x * 1.24, size.y * 1.68);
    const dist = (maxDim / 2) / Math.tan(THREE.MathUtils.degToRad(14)) * 1.38;
    const az = 0.62, el = 0.22;
    cam.position.set(
      center.x + Math.sin(az) * Math.cos(el) * dist,
      center.y + Math.sin(el) * dist + size.y * 0.04,
      center.z + Math.cos(az) * Math.cos(el) * dist
    );
    cam.lookAt(center.x, center.y - size.y * 0.06, center.z);
    cam.updateMatrixWorld(true);

    const r = G.r;
    const prevRT = r.getRenderTarget();
    const prevSh = r.shadowMap.enabled;
    const prevCA = r.getClearAlpha();
    const prevFog = scene.fog;
    const prevEnv = scene.environment;
    scene.environment = G.scene?.environment || null;
    scene.fog = null;
    r.shadowMap.enabled = false;

    try {
      rt = new THREE.WebGLRenderTarget(W, H, { samples: 2 });
    } catch {
      rt = new THREE.WebGLRenderTarget(W, H);
    }

    r.setClearAlpha(0);
    r.setRenderTarget(rt);
    r.clear();
    r.render(scene, cam);
    const px = new Uint8Array(W * H * 4);
    r.readRenderTargetPixels(rt, 0, 0, W, H, px);

    r.setRenderTarget(prevRT);
    r.setClearAlpha(prevCA);
    r.shadowMap.enabled = prevSh;
    scene.environment = prevEnv;
    scene.fog = prevFog;

    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(W, H);
    // Flip Y + gentle tone curve / sRGB encode for rich paint highlights
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const sIdx = (y * W + x) * 4;
        const dIdx = ((H - 1 - y) * W + x) * 4;
        const a = px[sIdx + 3] / 255;
        if (a < 0.01) { img.data[dIdx + 3] = 0; continue; }
        for (let ch = 0; ch < 3; ch++) {
          let c = (px[sIdx + ch] / 255) / a;
          c = (c * 1.18) / (1 + c * 0.24); // subtle filmic lift
          img.data[dIdx + ch] = Math.min(255, Math.max(0, Math.round(Math.pow(c, 0.4545) * 255)));
        }
        img.data[dIdx + 3] = px[sIdx + 3];
      }
    }
    ctx.putImageData(img, 0, 0);
    shTex.dispose(); shMesh.geometry.dispose(); shMesh.material.dispose();
    const url = cropToCar(cv, img.data).toDataURL('image/webp', 0.86);
    vehCache.set(key, url);
    return url;
  } catch (e) {
    console.warn('veh thumb', id, e?.message || e);
    return null;
  } finally {
    rt?.dispose();
    if (v) { scene?.remove(v.group); v.dispose?.(); }
  }
}

export function getVehicleThumb(id, col) {
  const c = col || DEF_CAR_COL[id] || '#e9ecee';
  return vehCache.get(`${id}:${c}`) || null;
}

export function requestVehicleThumb(G, id, col, cb) {
  const c = col || DEF_CAR_COL[id] || '#e9ecee';
  const key = `${id}:${c}`;
  if (vehCache.has(key)) { cb?.(vehCache.get(key)); return; }
  if (vehQueue.some(q => q.key === key)) {
    const existing = vehQueue.find(q => q.key === key);
    if (cb) existing.cbs.push(cb);
    return;
  }
  vehQueue.push({ key, id, col: c, cbs: cb ? [cb] : [] });
  pumpVehQueue(G);
}

async function pumpVehQueue(G) {
  if (vehBusy) return;
  vehBusy = true;
  while (vehQueue.length) {
    const job = vehQueue.shift();
    if (!vehCache.has(job.key)) {
      await waitIdle();
      const url = await renderOneVehicle(G, job.id, job.col);
      if (url) job.cbs.forEach(fn => { try { fn(url); } catch {} });
    } else {
      const url = vehCache.get(job.key);
      job.cbs.forEach(fn => { try { fn(url); } catch {} });
    }
  }
  vehBusy = false;
}

export function queueVehicleThumbs(G, rootEl) {
  if (!rootEl) return;
  const imgs = rootEl.querySelectorAll('img[data-veh]');
  imgs.forEach(img => {
    const id = img.dataset.veh;
    const col = img.dataset.col || DEF_CAR_COL[id] || '#e9ecee';
    const hit = getVehicleThumb(id, col);
    if (hit) {
      img.src = hit;
      img.classList.add('ready');
      return;
    }
    requestVehicleThumb(G, id, col, url => {
      if (!img.isConnected) return;
      img.src = url;
      img.classList.add('ready');
    });
  });
}

// Home live map tile with real friends' portrait faces stamped onto the map
export function drawFriendsTileMap(G, cv) {
  if (!cv || !G?.map || !cv.isConnected) return;
  const P = G.pos();
  const S = G.calls?.real ? (G.calls.spots || []) : (G.friends?.list || []);
  const pts = [P, ...S.slice(0, 6)];
  const xs = pts.map(q => q.x), zs = pts.map(q => q.z);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const w = Math.max(80, cv.clientWidth || 164);
  const h = Math.max(80, cv.clientHeight || 164);
  const span = Math.max(420, (Math.max(...xs) - Math.min(...xs)) * 1.65, (Math.max(...zs) - Math.min(...zs)) * 1.65);
  const scale = w / span;

  G.map.drawFull(cv, { cx, cz, scale, blips: [], player: { x: P.x, z: P.z, yaw: G.heading() }, labels: false });

  // Draw portrait face pins over the real map coordinates
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const g = cv.getContext('2d');
  if (!g) return;
  const toScreen = (x, z) => [cv.width / 2 + (x - cx) * scale * dpr, cv.height / 2 + (z - cz) * scale * dpr];
  const pr = 12 * dpr;

  for (const f of S.slice(0, 4)) {
    const [sx, sy] = toScreen(f.x, f.z);
    if (sx < pr || sx > cv.width - pr || sy < pr || sy > cv.height - pr) continue;
    const face = getFaceUrl(f.look || f.id);
    g.save();
    g.beginPath();
    g.arc(sx, sy, pr + 2 * dpr, 0, Math.PI * 2);
    g.fillStyle = '#fff';
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowBlur = 6 * dpr;
    g.fill();
    g.restore();

    g.save();
    g.beginPath();
    g.arc(sx, sy, pr, 0, Math.PI * 2);
    g.clip();
    if (face) {
      const im = new Image();
      im.src = face;
      if (im.complete) g.drawImage(im, sx - pr, sy - pr, pr * 2, pr * 2);
      else {
        g.fillStyle = f.c || '#2f9e6e';
        g.fillRect(sx - pr, sy - pr, pr * 2, pr * 2);
        im.onload = () => { if (cv.isConnected) drawFriendsTileMap(G, cv); };
      }
    } else {
      g.fillStyle = f.c || '#2f9e6e';
      g.fillRect(sx - pr, sy - pr, pr * 2, pr * 2);
      g.fillStyle = '#fff';
      g.font = `700 ${Math.round(pr * 1.1)}px "Anek",sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText((f.en || f.gu || '?')[0], sx, sy + dpr * 0.5);
      if (!G.calls?.real) requestFace(G, f.look || f.id, () => { if (cv.isConnected) drawFriendsTileMap(G, cv); });
    }
    g.restore();
  }
}

// Rich, full-colour, multi-layer 2026 app icons (real brand marks + illustrated game apps)
const svg = (inner, vb = '0 0 48 48') => `<svg viewBox="${vb}" class="ico" aria-hidden="true">${inner}</svg>`;
const logo = (k, fill = '#fff', size = 26) => `<svg viewBox="0 0 24 24" class="lg" style="width:${size}px;height:${size}px;fill:${fill}"><path d="${LOGO[k].d}"/></svg>`;

// Bank emblem marks (RBC lion-shield motif, TD green box, Scotiabank ribbon, etc.)
export function bankIcon(bank) {
  if (!bank) return rbcIcon();
  if (bank.id === 'rbc') return rbcIcon();
  const short = (bank.short || bank.name || '$').slice(0, bank.short?.length > 5 ? 4 : 6);
  const bg = bank.c || '#0051A5';
  const fs = short.length > 4 ? 11.5 : short.length > 2 ? 15 : 20;
  return {
    bg: `linear-gradient(155deg,${bg},${bg}dd)`,
    fg: '#fff',
    art: `<b class="wm" style="font-size:${fs}px;letter-spacing:-.04em">${short}</b>`,
    label: bank.short || bank.name,
  };
}

function rbcIcon() {
  return {
    bg: 'radial-gradient(circle at 30% 22%,#1f7ae0,#0051a5 58%,#003573)',
    fg: '#fedf01',
    art: svg(`
      <path d="M12 8h24v16.5C36 33.2 29.8 39 24 41.5 18.2 39 12 33.2 12 24.5V8z" fill="#003d82" stroke="#fedf01" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M24 13.5c2.6 0 4.6 1.6 5.2 3.9-1.1-.4-2.2-.2-3 .5 1.9.8 3.2 2.4 3.4 4.7-.9-.3-1.7-.2-2.4.2 1.2 1.1 1.6 2.8 1.1 4.6-.7 2.4-2.6 4.2-4.3 4.8-1.7-.6-3.6-2.4-4.3-4.8-.5-1.8-.1-3.5 1.1-4.6-.7-.4-1.5-.5-2.4-.2.2-2.3 1.5-3.9 3.4-4.7-.8-.7-1.9-.9-3-.5.6-2.3 2.6-3.9 5.2-3.9z" fill="#fedf01"/>
      <circle cx="24" cy="24.5" r="2.2" fill="#003d82"/>
    `),
    label: 'RBC',
  };
}

// Multi-colour Google Maps pin icon
const MAPS_PIN = svg(`
  <path d="M24 6c-7.7 0-14 6.2-14 13.8 0 10.2 14 23.2 14 23.2s14-13 14-23.2C38 12.2 31.7 6 24 6z" fill="#fff" opacity=".0"/>
  <path d="M16.2 8.4A13.7 13.7 0 0 1 32.8 9l-5.6 6.6a5.4 5.4 0 0 0-8.1-.1z" fill="#ea4335"/>
  <path d="M10.2 19.6c0-4.3 2-8.2 5.2-10.7l5.8 6.8a5.4 5.4 0 0 0-1.6 4.1 5.4 5.4 0 0 0 1.4 3.6l-6.4 7.5c-2.8-3.4-4.4-7.4-4.4-11.3z" fill="#fbbc04"/>
  <path d="M24 43s-5.7-5.5-9.8-11.6l6.7-7.8a5.4 5.4 0 0 0 3.1 1.1 5.4 5.4 0 0 0 4.6-2.4l6.3-7.4c2 2.4 3.1 5.4 3.1 8.8 0 6.5-6.6 13.5-14 19.3z" fill="#34a853"/>
  <path d="M32.8 9a13.7 13.7 0 0 1 5.1 10.6l-9.3 3.1a5.4 5.4 0 0 0-1.4-7.1z" fill="#4285f4"/>
  <circle cx="24" cy="19.6" r="5.3" fill="#fff"/>
  <circle cx="24" cy="19.6" r="2.2" fill="#4285f4"/>
`);

// Rich illustrated game app icons with depth, highlights, and layered colour
const ART = {
  tune: () => ({
    bg: 'radial-gradient(circle at 28% 20%,#ffb347,#f26d1d 55%,#a83208)',
    art: svg(`
      <circle cx="24" cy="24" r="15" fill="rgba(255,255,255,.16)"/>
      <path d="M29.5 11.5a7.5 7.5 0 0 0-9.2 9.4L11.2 30a3.1 3.1 0 0 0 4.4 4.4l9.1-9.1a7.5 7.5 0 0 0 9.4-9.2l-4.2 4.2-3.6-.8-.8-3.6z" fill="#fff4e6"/>
      <circle cx="13.8" cy="31.8" r="1.7" fill="#c94b10"/>
      <circle cx="33" cy="33" r="6" fill="#1d2228"/>
      <path d="M30 33h6M33 30v6" stroke="#ffcb66" stroke-width="2" stroke-linecap="round"/>
    `),
  }),
  race: () => ({
    bg: 'radial-gradient(circle at 30% 18%,#3d4452,#1c2029 65%,#0e1014)',
    art: svg(`
      <path d="M9 36c6-7 13-11 30-13" fill="none" stroke="#ff5a26" stroke-width="4" stroke-linecap="round"/>
      <rect x="13" y="10" width="3.2" height="27" rx="1.6" fill="#e6edf2"/>
      <g transform="translate(15 11)">
        <rect x="0" y="0" width="21" height="14" rx="2.5" fill="#fff"/>
        <rect x="0" y="0" width="5.2" height="4.6" fill="#111"/>
        <rect x="10.4" y="0" width="5.2" height="4.6" fill="#111"/>
        <rect x="5.2" y="4.6" width="5.2" height="4.6" fill="#111"/>
        <rect x="15.6" y="4.6" width="5.4" height="4.6" fill="#111"/>
        <rect x="0" y="9.2" width="5.2" height="4.8" fill="#111"/>
        <rect x="10.4" y="9.2" width="5.2" height="4.8" fill="#111"/>
      </g>
    `),
  }),
  street: () => ({
    bg: 'radial-gradient(circle at 30% 18%,#35d083,#13804e 58%,#093d26)',
    art: svg(`
      <rect x="9" y="16" width="30" height="17" rx="8.5" fill="#0d231a"/>
      <path d="M13 24c1.5-2.8 4.2-4 7.4-3.2L19 26.2c-2.6.2-4.8-.6-6-2.2z" fill="#7df2b2"/>
      <path d="M35 24c-1.5-2.8-4.2-4-7.4-3.2l1.4 5.4c2.6.2 4.8-.6 6-2.2z" fill="#7df2b2"/>
      <path d="M18 11.5l6-3 6 3" fill="none" stroke="#ffd257" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="24" cy="37" r="2.6" fill="#ffd257"/>
    `),
  }),
  showroom: () => ({
    bg: 'radial-gradient(circle at 28% 18%,#ffe066,#f09819 52%,#b54809)',
    art: svg(`
      <ellipse cx="24" cy="35" rx="16" ry="3.5" fill="rgba(72,22,0,.35)"/>
      <path d="M8 28l3.5-8.5C12.7 16.5 15.2 15 18.6 15h10.8c3.4 0 5.9 1.5 7.1 4.5L40 28v4a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-4z" fill="#fffaf0"/>
      <path d="M14.5 22l2.2-4.5h14.6l2.2 4.5z" fill="#3a2a1e"/>
      <circle cx="14.2" cy="27.5" r="2.4" fill="#ffbe3b"/>
      <circle cx="33.8" cy="27.5" r="2.4" fill="#ffbe3b"/>
      <rect x="11" y="32" width="6" height="4" rx="1.8" fill="#1e1812"/>
      <rect x="31" y="32" width="6" height="4" rx="1.8" fill="#1e1812"/>
    `),
  }),
  air: () => ({
    bg: 'radial-gradient(circle at 25% 15%,#6fd6ff,#198fc9 58%,#0d4d73)',
    art: svg(`
      <path d="M10 35c1.8-2.8 5.2-3.4 8-1.6 2-2.6 6.2-2.8 8.6-.4 2.4-1.5 6-.8 7.8 2z" fill="rgba(255,255,255,.45)"/>
      <path d="M36.5 14.5c1.2 1.2.8 3.2-.6 4.1l-6.3 4.2 3.4 10.6-3.1 2-5.7-8.7-5.6 3.5 1 3.7-2.2 1.4-2.8-4.5-4.4-2.8 1.5-2.2 3.7.9 3.6-5.5-8.7-5.6 2-3.1 10.6 3.3 4.3-6.2c.9-1.4 3-1.8 4.2-.6z" fill="#fff"/>
    `),
  }),
  crew: () => ({
    bg: 'radial-gradient(circle at 30% 18%,#ff7a59,#c92a2a 60%,#631317)',
    art: svg(`
      <circle cx="24" cy="24" r="13.5" fill="#2b1214" stroke="#ffd257" stroke-width="2.4"/>
      <circle cx="24" cy="24" r="6.5" fill="#4f1c1e" stroke="#ffeed1" stroke-width="2"/>
      <path d="M24 10.5v5M24 32.5v5M10.5 24h5M32.5 24h5M14.5 14.5l3.5 3.5M30 30l3.5 3.5M33.5 14.5L30 18M18 30l-3.5 3.5" stroke="#ffd257" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="24" cy="24" r="2.2" fill="#ffd257"/>
    `),
  }),
  ai: () => ({
    bg: 'radial-gradient(circle at 28% 20%,#ffd966,#ff8c1a 52%,#bf3c0b)',
    art: svg(`
      <circle cx="24" cy="24" r="14" fill="rgba(255,248,214,.2)"/>
      <path d="M24 8l3.6 10.4L38 22l-10.4 3.6L24 36l-3.6-10.4L10 22l10.4-3.6z" fill="#fff8e6"/>
      <path d="M35.5 10l1.1 3.3 3.4 1.2-3.4 1.1-1.1 3.4-1.2-3.4-3.3-1.1 3.3-1.2z" fill="#fff"/>
      <circle cx="24" cy="22" r="2.6" fill="#e8620c"/>
    `),
  }),
  missions: () => ({
    bg: 'radial-gradient(circle at 28% 18%,#ff5c8a,#c2185b 60%,#6a0d32)',
    art: svg(`
      <circle cx="24" cy="26" r="12" fill="rgba(255,255,255,.16)"/>
      <rect x="13" y="10" width="3.2" height="28" rx="1.6" fill="#fff"/>
      <path d="M16 11.5h19l-4.5 6.8L35 25H16z" fill="#ffe169"/>
      <circle cx="23.5" cy="18.2" r="2.6" fill="#c2185b"/>
    `),
  }),
  find: () => ({
    bg: 'radial-gradient(circle at 28% 18%,#7ef296,#1fab4b 58%,#0f6e2f)',
    art: svg(`
      <circle cx="24" cy="24" r="13.5" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2.2"/>
      <circle cx="24" cy="24" r="8" fill="rgba(255,255,255,.22)"/>
      <circle cx="24" cy="24" r="4.6" fill="#0a84ff" stroke="#fff" stroke-width="2.4"/>
      <circle cx="32.5" cy="14.5" r="3" fill="#ffe169" stroke="#0f6e2f" stroke-width="1.2"/>
    `),
  }),
  multi: () => ({
    bg: 'radial-gradient(circle at 30% 20%,#ffffff,#eef1f6 80%)',
    art: svg(`
      <circle cx="17.5" cy="17.5" r="8.2" fill="#ff4d7e"/>
      <circle cx="31.5" cy="17" r="6.4" fill="#2fb7ff"/>
      <circle cx="29" cy="30.5" r="8.6" fill="#ffb82e"/>
      <circle cx="16" cy="31" r="5.6" fill="#32c967"/>
      <circle cx="15" cy="15" r="2.3" fill="rgba(255,255,255,.65)"/>
      <circle cx="27" cy="27.5" r="2.3" fill="rgba(255,255,255,.55)"/>
    `),
  }),
  bills: () => ({
    bg: 'radial-gradient(circle at 28% 18%,#333238,#18171c 65%,#0a090c)',
    art: svg(`
      <rect x="9" y="10" width="30" height="10" rx="3" fill="#3b9cff"/>
      <rect x="9" y="15" width="30" height="10" rx="3" fill="#ffb02e"/>
      <rect x="9" y="20" width="30" height="10" rx="3" fill="#36c766"/>
      <path d="M9 24h9.5c1.1 2.7 3.2 4 5.5 4s4.4-1.3 5.5-4H39v10a3.5 3.5 0 0 1-3.5 3.5h-23A3.5 3.5 0 0 1 9 34z" fill="#e9e4db"/>
    `),
  }),
  me: () => ({
    bg: 'radial-gradient(circle at 30% 20%,#fff,#f7edf0 80%)',
    art: svg(`
      <path d="M24 37.5C15.5 32 9.5 26 9.5 18.6c0-4.9 3.6-8.6 8.3-8.6 2.8 0 5.1 1.4 6.2 3.5 1.1-2.1 3.4-3.5 6.2-3.5 4.7 0 8.3 3.7 8.3 8.6 0 7.4-6 13.4-14.5 18.9z" fill="#ff2d55"/>
      <path d="M14 23h5.2l2.4-5.2 3.4 9.2 2.4-4H34" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    `),
  }),
  set: () => ({
    bg: 'radial-gradient(circle at 30% 18%,#d6d9df,#7e8490 60%,#484d57)',
    art: svg(`
      <circle cx="24" cy="24" r="11.5" fill="none" stroke="#f5f7fa" stroke-width="4.2" stroke-dasharray="4.2 3.2"/>
      <circle cx="24" cy="24" r="8.2" fill="#2c3038"/>
      <circle cx="24" cy="24" r="3.4" fill="#ffb02e"/>
      <path d="M24 15.8v4.8M31 28l-4.2-2.4M17 28l4.2-2.4" stroke="#f5f7fa" stroke-width="2" stroke-linecap="round"/>
    `),
  }),
  calls: () => ({
    bg: 'radial-gradient(circle at 28% 18%,#6df085,#1fb84a 60%,#0f782d)',
    art: svg(`
      <path d="M15.2 10.6c1.2-.8 2.8-.6 3.7.7l3 4.3c.8 1.1.6 2.6-.4 3.5l-2.1 2c1.4 3.2 4.3 6.2 7.6 7.8l2.1-2.1c.9-.9 2.4-1.1 3.5-.3l4.3 3c1.2.9 1.5 2.5.7 3.7-2 3-4.5 4.7-7.6 4.2-8.7-1.4-16.6-9.5-18.1-19.2-.4-3 1.2-5.4 3.3-7.6z" fill="#fff"/>
    `),
  }),
  face: () => ({
    bg: 'radial-gradient(circle at 28% 18%,#5ee6b3,#12a677 60%,#0a6146)',
    art: svg(`
      <rect x="8" y="14" width="21" height="20" rx="5.5" fill="#fff"/>
      <path d="M30.5 20.5l7.4-5.2c1.1-.8 2.6 0 2.6 1.3v14.8c0 1.3-1.5 2.1-2.6 1.3l-7.4-5.2z" fill="#fff"/>
      <circle cx="16.5" cy="24" r="3.4" fill="#12a677"/>
    `),
  }),
  dials: () => ({
    bg: 'radial-gradient(circle at 28% 18%,#636875,#2d313a 64%,#14161c)',
    art: svg(`
      <path d="M14 11v26M24 11v26M34 11v26" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linecap="round"/>
      <circle cx="14" cy="19" r="4.4" fill="#ff7a33"/>
      <circle cx="24" cy="29" r="4.4" fill="#32d77b"/>
      <circle cx="34" cy="15" r="4.4" fill="#52b8ff"/>
    `),
  }),
};

// Unified icon spec lookup for Home screen & Dock
export function appIconSpec(key, bank) {
  switch (key) {
    case 'bank': return bankIcon(bank);
    case 'msgs': return { bg: 'radial-gradient(circle at 28% 18%,#65f07d,#1ec453 58%,#0d7d34)', fg: '#fff', art: logo('whatsapp', '#fff', 29) };
    case 'jobs': return { bg: 'radial-gradient(circle at 28% 18%,#2c6ee0,#003a9b 62%,#00215e)', fg: '#fff', art: logo('indeed', '#fff', 27) };
    case 'homes': return {
      bg: 'radial-gradient(circle at 28% 18%,#5b55a8,#373373 62%,#201d47)', fg: '#fff',
      art: `<span class="kj-mark"><b>k</b><i class="d1"></i><i class="d2"></i><i class="d3"></i><i class="d4"></i></span>`,
    };
    case 'invest': return { bg: 'radial-gradient(circle at 30% 20%,#faf7f1,#e6e0d5 85%)', fg: '#1d1c1b', art: `<b class="wm" style="font-family:Georgia,serif;font-size:29px;font-weight:700">W</b>` };
    case 'compute': return { bg: 'radial-gradient(circle at 30% 18%,#20261c,#0b0d09 70%)', fg: '#76b900', art: logo('nvidia', '#76b900', 29) };
    case 'eats': return { bg: 'radial-gradient(circle at 28% 18%,#ff5733,#ff3008 58%,#b31d00)', fg: '#fff', art: logo('doordash', '#fff', 29) };
    case 'ride': return { bg: 'radial-gradient(circle at 28% 18%,#2a2a2e,#09090b 68%)', fg: '#fff', art: `<b class="wm" style="font-size:15.5px;font-weight:600;letter-spacing:-.04em">Uber</b>` };
    case 'garage': return { bg: 'radial-gradient(circle at 28% 18%,#24c493,#00795c 62%,#004535)', fg: '#fff', art: `<b class="wm" style="font-size:16.5px;font-weight:800;letter-spacing:-.03em">SGI</b><span class="sgi-bar"></span>` };
    case 'mapp': return { bg: 'radial-gradient(circle at 30% 20%,#fff,#e9eef3 85%)', fg: '#1a73e8', art: MAPS_PIN };
    case 'radio':
    case 'radio2': return { bg: 'radial-gradient(circle at 28% 18%,#ff3352,#e60023 62%,#910016)', fg: '#fff', art: logo('ytm', '#fff', 31) };
    case 'news': return { bg: 'radial-gradient(circle at 30% 20%,#fff,#f3ecec 85%)', fg: '#e60505', art: logo('cbc', '#e60505', 30) };
    case 'learn': return { bg: 'radial-gradient(circle at 28% 18%,#9c3da3,#5e1f63 62%,#340f38)', fg: '#fff', art: `<b class="wm" style="font-size:19px;font-weight:800;letter-spacing:-.04em">SP</b>` };
    default: return ART[key]?.() || { bg: '#2c3138', fg: '#fff', art: '' };
  }
}

// Inline crisp SVG icons for UI chrome (zero emoji)
export const UI_IC = {
  house: '<svg viewBox="0 0 20 20" class="ui-ic" aria-hidden="true"><path d="M10 2.4l7.6 6.5a.9.9 0 0 1-.6 1.6h-.9v5.3a1.7 1.7 0 0 1-1.7 1.7h-2.6v-4.6H8.2v4.6H5.6a1.7 1.7 0 0 1-1.7-1.7v-5.3H3a.9.9 0 0 1-.6-1.6z" fill="currentColor"/></svg>',
  star: '<svg viewBox="0 0 16 16" class="ui-ic" aria-hidden="true"><path d="M8 1.2l2.1 4.2 4.6.7-3.3 3.2.8 4.6L8 11.7l-4.2 2.2.8-4.6L1.3 6.1l4.6-.7z" fill="currentColor"/></svg>',
  check: '<svg viewBox="0 0 16 16" class="ui-ic" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  checks: '<svg viewBox="0 0 20 14" class="ui-ic" aria-hidden="true"><path d="M1.5 7.2l3 3L11 3.5M7 7.2l3 3L17.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chip: '<svg viewBox="0 0 42 30" class="card-chip" aria-hidden="true"><rect x="1" y="1" width="40" height="28" rx="6" fill="url(#cg)" stroke="rgba(255,255,255,.35)" stroke-width="1"/><path d="M13 1v28M29 1v28M1 11h12M29 11h12M1 19h12M29 19h12M13 15h16" stroke="rgba(80,55,0,.45)" stroke-width="1.2" fill="none"/><defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f7e3a1"/><stop offset=".5" stop-color="#d4af37"/><stop offset="1" stop-color="#a88118"/></linearGradient></defs></svg>',
  nfc: '<svg viewBox="0 0 20 20" class="card-nfc" aria-hidden="true"><path d="M6 14.5a7 7 0 0 0 0-9M9.5 16.5a10 10 0 0 0 0-13M13 18a13 13 0 0 0 0-16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  sun: '<svg viewBox="0 0 24 24" class="wx-ic" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="#ffd257"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7" stroke="#ffd257" stroke-width="2" stroke-linecap="round"/></svg>',
  moon: '<svg viewBox="0 0 24 24" class="wx-ic" aria-hidden="true"><path d="M15.8 3.6a8.2 8.2 0 1 0 4.6 14.3A7 7 0 0 1 15.8 3.6z" fill="#ffd966"/><circle cx="18.2" cy="6.4" r="1.2" fill="#fff2bf"/><circle cx="20.2" cy="10.2" r=".9" fill="#fff2bf"/></svg>',
  snow: '<svg viewBox="0 0 24 24" class="wx-ic" aria-hidden="true"><path d="M6.5 15.5a4 4 0 0 1-.4-7.9A5.5 5.5 0 0 1 16.7 6a4 4 0 0 1 1 7.9" fill="#e6f3fa"/><circle cx="8" cy="19" r="1.5" fill="#b7e1f7"/><circle cx="13" cy="20.5" r="1.5" fill="#b7e1f7"/><circle cx="17" cy="18.5" r="1.5" fill="#b7e1f7"/></svg>',
  rain: '<svg viewBox="0 0 24 24" class="wx-ic" aria-hidden="true"><path d="M6.5 14.5a4 4 0 0 1-.4-7.9A5.5 5.5 0 0 1 16.7 5a4 4 0 0 1 1 7.9" fill="#d9e8f5"/><path d="M8.5 17.5l-1.4 3.5M13 17.5l-1.4 3.5M17.5 17.5l-1.4 3.5" stroke="#62b6ff" stroke-width="2" stroke-linecap="round"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" class="wx-ic" aria-hidden="true"><path d="M7 18h10.5a4 4 0 0 0 .5-7.9A5.8 5.8 0 0 0 7 8.4 3.8 3.8 0 0 0 7 18z" fill="#e4eaf0"/></svg>',
  wind: '<svg viewBox="0 0 24 24" class="wx-ic" aria-hidden="true"><path d="M3 9h12.5a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 17h8" fill="none" stroke="#dcebf5" stroke-width="2" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 16 16" class="ui-ic" aria-hidden="true"><path d="M4.2 2.6l8.6 5.4-8.6 5.4z" fill="currentColor"/></svg>',
  car: '<svg viewBox="0 0 24 24" class="ui-ic" aria-hidden="true"><path d="M4 15l2.2-5.4A2.5 2.5 0 0 1 8.5 8h7a2.5 2.5 0 0 1 2.3 1.6L20 15v4h-2.5v-1.6h-11V19H4z" fill="currentColor"/></svg>',
  fuel: '<svg viewBox="0 0 16 16" class="ui-ic" aria-hidden="true"><rect x="2.5" y="2.5" width="7.5" height="11" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4.5 5.2h3.5M10 6l2.5 2v4a1.2 1.2 0 0 1-2.4 0V9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  clock: '<svg viewBox="0 0 16 16" class="ui-ic" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4.8V8l2.3 1.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 16 16" class="ui-ic" aria-hidden="true"><path d="M8 14.2s4.5-4.4 4.5-7.8a4.5 4.5 0 1 0-9 0c0 3.4 4.5 7.8 4.5 7.8z" fill="currentColor"/><circle cx="8" cy="6.4" r="1.7" fill="#fff"/></svg>',
  route: '<svg viewBox="0 0 16 16" class="ui-ic" aria-hidden="true"><circle cx="4" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="4" r="2" fill="currentColor"/><path d="M5.5 10.5C7 8 9 8 10.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  wallet: '<svg viewBox="0 0 16 16" class="ui-ic" aria-hidden="true"><rect x="1.8" y="3.2" width="12.4" height="9.6" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9.5 8h4.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
};

export const weatherGlyph = (kind, isNight = false) => UI_IC[
  kind === 'snow' || kind === 'blizzard' || kind === 'flurries' || kind === 'icefog' ? 'snow'
  : kind === 'rain' || kind === 'drizzle' ? 'rain'
  : kind === 'cloudy' ? 'cloud'
  : kind === 'windy' ? 'wind'
  : isNight ? 'moon' : 'sun'
];
