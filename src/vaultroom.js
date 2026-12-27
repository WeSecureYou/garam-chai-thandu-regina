// Photoreal bank vault chamber, door, safe deposit boxes, gold bars, and stone floor.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function seeded(s) {
  let n = s | 0;
  return () => { n = (n * 1664525 + 1013904223) | 0; return (n >>> 0) / 4294967296; };
}

function makeCanvas(w, h, fn, srgb = true, rep) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep[0], rep[1]);
  }
  return t;
}

function makeBrushedSteelTex(size = 512) {
  const rnd = seeded(4109);
  return makeCanvas(size, size, (g, w, h) => {
    g.fillStyle = '#8d959e';
    g.fillRect(0, 0, w, h);
    // Fine straight horizontal brush lines
    for (let i = 0; i < 1600; i++) {
      const y = rnd() * h;
      const alpha = 0.03 + rnd() * 0.06;
      g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(20,26,34,${alpha})`;
      g.fillRect(0, y, w, 1);
    }
    // Small random scratches
    g.lineWidth = 0.8;
    for (let i = 0; i < 65; i++) {
      const x = rnd() * w, y = rnd() * h;
      const len = 10 + rnd() * 48;
      const ang = (rnd() - 0.5) * 0.5;
      g.strokeStyle = rnd() > 0.4 ? 'rgba(255,255,255,0.16)' : 'rgba(15,20,26,0.18)';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      g.stroke();
    }
    // Darker edges
    const grad = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.55);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(10,14,20,0.42)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }, true);
}

function makeRadialSteelTex(size = 512) {
  const rnd = seeded(9271);
  return makeCanvas(size, size, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#9aa3ac';
    g.fillRect(0, 0, w, h);
    // Fine circular brush lines
    for (let r = 8; r < w * 0.52; r += 0.9) {
      const v = rnd();
      g.strokeStyle = v > 0.5 ? `rgba(255,255,255,${0.03 + v * 0.05})` : `rgba(18,24,32,${0.03 + v * 0.06})`;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }
    // Small radial & tangential scratches
    for (let i = 0; i < 80; i++) {
      const a = rnd() * Math.PI * 2;
      const r0 = 24 + rnd() * (w * 0.42);
      const len = 8 + rnd() * 34;
      g.strokeStyle = rnd() > 0.45 ? 'rgba(255,255,255,0.18)' : 'rgba(12,18,24,0.22)';
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a + 0.06) * (r0 + len), cy + Math.sin(a + 0.06) * (r0 + len));
      g.stroke();
    }
    // Darker outer bevel rim
    const grad = g.createRadialGradient(cx, cy, w * 0.34, cx, cy, w * 0.5);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.84, 'rgba(12,18,26,0.22)');
    grad.addColorStop(1, 'rgba(8,12,18,0.68)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }, true);
}

function makeSteelRoughTex(size = 512) {
  const rnd = seeded(3301);
  return makeCanvas(size, size, (g, w, h) => {
    g.fillStyle = '#525252';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) {
      const y = rnd() * h;
      const v = 55 + Math.floor(rnd() * 65);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 50; i++) {
      const x = rnd() * w, y = rnd() * h;
      g.strokeStyle = 'rgb(145,145,145)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 14);
      g.stroke();
    }
  }, false);
}

// sixteen fronts in one atlas, so that no two neighbours carry the same number
function makeBoxFaceTex(size = 512) {
  const rnd = seeded(7712);
  return makeCanvas(size, size, (g) => { for (let n = 0; n < 16; n++) {
    const w = 256, h = 256;
    g.setTransform(size / 1024, 0, 0, size / 1024, (n % 4) * size / 4, Math.floor(n / 4) * size / 4);
    // Dark recessed frame gap around each safe deposit box
    g.fillStyle = '#181d24';
    g.fillRect(0, 0, w, h);
    const pad = 12;
    const bx = pad, by = pad, bw = w - pad * 2, bh = h - pad * 2;
    // Inner bevelled frame
    g.fillStyle = '#4e5660';
    g.fillRect(bx, by, bw, bh);
    const ip = 4;
    const ix = bx + ip, iy = by + ip, iw = bw - ip * 2, ih = bh - ip * 2;
    // Brushed satin door surface
    const grad = g.createLinearGradient(ix, iy, ix + iw, iy + ih);
    grad.addColorStop(0, '#c8cfd6');
    grad.addColorStop(0.5, '#adb5be');
    grad.addColorStop(1, '#8d969f');
    g.fillStyle = grad;
    g.fillRect(ix, iy, iw, ih);
    // Subtle horizontal brush grain
    for (let i = 0; i < 180; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      g.fillRect(ix, iy + rnd() * ih, iw, 1);
    }
    // Two keyholes (dual-custody bank lock)
    const drawKeyhole = (kx, ky) => {
      g.fillStyle = '#2a3038';
      g.beginPath(); g.arc(kx, ky, 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6f7882';
      g.beginPath(); g.arc(kx, ky, 11.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#101419';
      g.fillRect(kx - 2.2, ky - 7, 4.4, 14);
      g.beginPath(); g.arc(kx, ky - 3, 3.2, 0, Math.PI * 2); g.fill();
    };
    drawKeyhole(w * 0.34, h * 0.52);
    drawKeyhole(w * 0.66, h * 0.52);
    // Small number plate
    const pw = 66, ph = 24;
    const px = (w - pw) / 2, py = iy + 18;
    g.fillStyle = '#1f252d';
    g.fillRect(px, py, pw, ph);
    g.strokeStyle = '#9aa3ad';
    g.lineWidth = 1.5;
    g.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
    g.fillStyle = '#d9c48c';
    g.font = 'bold 14px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(101 + Math.floor(rnd() * 880)), w / 2, py + ph / 2 + 1);
    // Recessed hinge pins on left edge
    g.fillStyle = '#3a424c';
    g.fillRect(ix - 1, iy + 22, 5, 22);
    g.fillRect(ix - 1, iy + ih - 44, 5, 22);
  } }, true);
}

function makeGoldTex(size = 256) {
  const rnd = seeded(5519);
  return makeCanvas(size, size, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#e3be58');
    grad.addColorStop(0.5, '#d4a63a');
    grad.addColorStop(1, '#c49228');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // Slight scratches
    for (let i = 0; i < 120; i++) {
      const x = rnd() * w, y = rnd() * h;
      g.strokeStyle = rnd() > 0.5 ? 'rgba(255,244,196,0.22)' : 'rgba(90,62,8,0.18)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 44, y + (rnd() - 0.5) * 14);
      g.stroke();
    }
    // Faint stamp rectangle
    g.strokeStyle = 'rgba(110,74,10,0.35)';
    g.lineWidth = 2;
    g.strokeRect(48, 72, w - 96, h - 144);
    g.fillStyle = 'rgba(110,74,10,0.35)';
    g.font = 'bold 24px serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('999.9', w / 2, h / 2 - 12);
    g.font = 'bold 16px sans-serif';
    g.fillText('FINE GOLD', w / 2, h / 2 + 16);
  }, true);
}

function makeStoneFloorTex(size = 512, rep = [4, 4]) {
  const rnd = seeded(6113);
  return makeCanvas(size, size, (g, w, h) => {
    // Grout / joint background
    g.fillStyle = '#20242a';
    g.fillRect(0, 0, w, h);
    const n = 2, step = w / n, gap = 6;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = i * step + gap / 2, y = j * step + gap / 2;
        const tw = step - gap, th = step - gap;
        const shade = (i + j) % 2 ? 0 : 10;
        const base = 66 + shade;
        const grad = g.createLinearGradient(x, y, x + tw, y + th);
        grad.addColorStop(0, `rgb(${base + 8},${base + 10},${base + 14})`);
        grad.addColorStop(1, `rgb(${base - 6},${base - 4},${base})`);
        g.fillStyle = grad;
        g.fillRect(x, y, tw, th);
        // Subtle mineral veins
        g.strokeStyle = 'rgba(195,205,215,0.08)';
        g.lineWidth = 1.4;
        for (let v = 0; v < 4; v++) {
          let vx = x + rnd() * tw, vy = y + rnd() * th;
          g.beginPath();
          g.moveTo(vx, vy);
          for (let s = 0; s < 5; s++) {
            vx += (rnd() - 0.5) * 70;
            vy += (rnd() - 0.5) * 50;
            g.lineTo(Math.max(x, Math.min(x + tw, vx)), Math.max(y, Math.min(y + th, vy)));
          }
          g.stroke();
        }
        // Fine speckle
        for (let k = 0; k < 220; k++) {
          g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
          g.fillRect(x + rnd() * tw, y + rnd() * th, 2, 2);
        }
      }
    }
  }, true, rep);
}

function makeStoneRoughTex(size = 512, rep = [4, 4]) {
  const rnd = seeded(6119);
  return makeCanvas(size, size, (g, w, h) => {
    // Matte grout joints (high roughness)
    g.fillStyle = '#dcdcdc';
    g.fillRect(0, 0, w, h);
    const n = 2, step = w / n, gap = 6;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = i * step + gap / 2, y = j * step + gap / 2;
        const tw = step - gap, th = step - gap;
        // Polished tile face (low roughness for soft reflection)
        g.fillStyle = (i + j) % 2 ? '#2c2c2c' : '#363636';
        g.fillRect(x, y, tw, th);
        for (let k = 0; k < 180; k++) {
          const v = 30 + Math.floor(rnd() * 38);
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(x + rnd() * tw, y + rnd() * th, 6, 4);
        }
      }
    }
  }, false, rep);
}

function makeGoldBarGeometry() {
  // Trapezoid cross-section with bevelled edges
  const s = new THREE.Shape();
  s.moveTo(-0.045, 0);
  s.lineTo(0.045, 0);
  s.lineTo(0.033, 0.042);
  s.lineTo(-0.033, 0.042);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.19,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.center();
  return geo;
}

// a round opening with a flat sill at floor level: walls, frame and door are all cut from this
function dPath(p, r, half, bottom) {
  const a = Math.acos(half / r);
  p.moveTo(-half, bottom); p.lineTo(half, bottom);
  p.absarc(0, DOOR_Y, r, -a, Math.PI + a, false);
  p.lineTo(-half, bottom);
  return p;
}
const DOOR_Y = 1.16;
function dRing(r, half, bottom, depth, bevel = 0.02) {
  const s = dPath(new THREE.Shape(), r, half, bottom);
  return { shape: s, extrude: () => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 36 }) };
}

/**
 * Builds the bank vault door, frame, interior chamber, safe deposit boxes (1 InstancedMesh),
 * gold bar stack (1 InstancedMesh), stone floor with roughness map, skirting, and recessed ceiling lights.
 */
export function buildVaultRoom(I) {
  const { w, d } = I;
  const doorX = w / 2 - 0.12; // 6.38
  const doorZ = -1.8;
  const bevelGap = 0.002; // the frame starts just proud of the wall plane
  const doorY = DOOR_Y;

  // Replace the solid east wall plane in the lobby with 4 segments around the vault doorway
  for (let i = I.g.children.length - 1; i >= 0; i--) {
    const ch = I.g.children[i];
    if (
      ch.isMesh &&
      ch.geometry?.type === 'PlaneGeometry' &&
      Math.abs(ch.position.x - w / 2) < 0.005 &&
      Math.abs(ch.rotation.y + Math.PI / 2) < 0.02
    ) {
      I.g.remove(ch);
      break;
    }
  }
  // lobby side and chamber side of the east wall, each with the doorway cut out of it
  const wallMat = new THREE.MeshStandardMaterial({ color: '#eef0f1', roughness: 0.92 });
  const backMat = new THREE.MeshStandardMaterial({ color: '#2b323b', roughness: 0.82, metalness: 0.15 });
  I.junk.push(wallMat, backMat);
  const addEndWall = (z0, z1, h, x, face, mat) => { // face -1 looks into the lobby, +1 into the chamber
    const u = (z) => (z - doorZ) * -face;
    const s = new THREE.Shape();
    s.moveTo(u(z0), -0.02); s.lineTo(u(z1), -0.02); s.lineTo(u(z1), h); s.lineTo(u(z0), h);
    s.holes.push(dPath(new THREE.Path(), 1.15, 0.66, 0.004));
    const g = new THREE.ShapeGeometry(s, 36).rotateY(face * Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, 0, doorZ);
    m.receiveShadow = true;
    I.g.add(m);
    I.junk.push(g);
  };
  addEndWall(-d / 2, d / 2, I.h, w / 2, -1, wallMat);
  addEndWall(-4.4, 0.8, 3.5, w / 2 + 0.02, 1, backMat);

  // Textures (all <= 512px, created in code on canvas)
  const brushedTex = makeBrushedSteelTex(512);
  const radialTex = makeRadialSteelTex(512);
  const steelRough = makeSteelRoughTex(512);
  const boxTex = makeBoxFaceTex(512);
  const goldTex = makeGoldTex(256);
  const stoneTex = makeStoneFloorTex(512, [4, 4]);
  const stoneRough = makeStoneRoughTex(512, [4, 4]);
  I.junk.push(brushedTex, radialTex, steelRough, boxTex, goldTex, stoneTex, stoneRough);

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#b0b8c0',
    map: brushedTex,
    roughnessMap: steelRough,
    roughness: 0.34,
    metalness: 0.9,
  });
  const doorFaceMat = new THREE.MeshStandardMaterial({
    color: '#bfc7d0',
    map: radialTex,
    roughnessMap: steelRough,
    roughness: 0.3,
    metalness: 0.92,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: '#2c333b',
    roughness: 0.42,
    metalness: 0.85,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#dfb854',
    roughness: 0.24,
    metalness: 0.92,
  });
  I.junk.push(steelMat, doorFaceMat, darkSteelMat, brassMat);

  // Vault door frame: a thick steel surround that stands on the floor and lines the opening, with a collar inside
  const ring = (r, half, depth, bevel) => { const q = dRing(r, half, -0.1, depth, bevel); q.shape.holes.push(dPath(new THREE.Path(), 1.1, 0.6, 0.02)); return q.extrude(); };
  const frameGeos = [
    ring(1.38, 1.0, 0.18, 0.035).rotateY(-Math.PI / 2).translate(w / 2 - bevelGap, 0, doorZ),
    ring(1.24, 0.82, 0.06, 0.015).rotateY(Math.PI / 2).translate(w / 2 + 0.02, 0, doorZ),
  ];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.19, y = doorY + Math.sin(a) * 1.25;
    if (y < 0.2) continue;
    frameGeos.push(new THREE.CylinderGeometry(0.04, 0.045, 0.05, 10).rotateZ(Math.PI / 2).translate(w / 2 - 0.235, y, doorZ + Math.cos(a) * 1.25).toNonIndexed());
  }
  const frameMesh = new THREE.Mesh(mergeGeometries(frameGeos), steelMat);
  frameMesh.castShadow = frameMesh.receiveShadow = true;
  I.g.add(frameMesh);
  I.junk.push(frameMesh.geometry);

  // Door slab (hinged on the north edge, swings into the lobby)
  const hingeOffset = 1.2;
  const doorPivot = new THREE.Group();
  doorPivot.position.set(doorX - 0.24, 0, doorZ - hingeOffset);
  I.g.add(doorPivot);
  I.door = doorPivot;

  // Heavy hinge blocks, fixed to the frame
  const hingeGeos = [];
  for (const hy of [-0.52, 0.52]) {
    hingeGeos.push(new THREE.BoxGeometry(0.24, 0.22, 0.22).translate(0, hy, -0.04));
    hingeGeos.push(new THREE.CylinderGeometry(0.065, 0.065, 0.34, 14).translate(-0.1, hy, 0.02));
  }
  const hingeMesh = new THREE.Mesh(mergeGeometries(hingeGeos), darkSteelMat);
  hingeMesh.position.set(doorX - 0.14, doorY, doorZ - hingeOffset - 0.04);
  hingeMesh.castShadow = hingeMesh.receiveShadow = true;
  I.g.add(hingeMesh);
  I.junk.push(hingeMesh.geometry);

  const slabGeo = dRing(1.17, 0.66, 0.012, 0.2, 0.035).extrude().rotateY(-Math.PI / 2).translate(0.1, 0, hingeOffset);
  // extruded faces carry the outline in metres as their uv: fit the round brush marks to the face
  const uv = slabGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.34 + 0.5, (uv.getY(i) - doorY) / 2.34 + 0.5);
  const slabMesh = new THREE.Mesh(slabGeo, doorFaceMat);
  slabMesh.castShadow = slabMesh.receiveShadow = true;
  doorPivot.add(slabMesh);
  I.junk.push(slabGeo);

  // Both faces: raised rings, rivets, the locking bolts on the edge and the bar mechanism on the inside
  const trim = [], works = [];
  trim.push(new THREE.TorusGeometry(0.86, 0.028, 8, 56).rotateY(Math.PI / 2).translate(-0.14, doorY, hingeOffset));
  trim.push(new THREE.TorusGeometry(0.66, 0.018, 8, 48).rotateY(Math.PI / 2).translate(-0.14, doorY, hingeOffset));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    trim.push(new THREE.SphereGeometry(0.028, 8, 6).translate(-0.137, doorY + Math.sin(a) * 0.98, hingeOffset + Math.cos(a) * 0.98));
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    if (doorY + Math.sin(a) * 1.2 < 0.2) continue;
    works.push(new THREE.CylinderGeometry(0.038, 0.038, 0.12, 10).rotateX(Math.PI / 2 - a).translate(0, doorY + Math.sin(a) * 1.17, hingeOffset + Math.cos(a) * 1.17));
  }
  trim.push(new THREE.TorusGeometry(0.9, 0.03, 8, 56).rotateY(Math.PI / 2).translate(0.14, doorY, hingeOffset));
  works.push(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 32).rotateZ(Math.PI / 2).translate(0.155, doorY, hingeOffset));
  trim.push(new THREE.CylinderGeometry(0.09, 0.11, 0.1, 18).rotateZ(Math.PI / 2).translate(0.2, doorY, hingeOffset));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, at = (g, r) => g.rotateX(-a).translate(0.18, doorY + Math.sin(a) * r, hingeOffset + Math.cos(a) * r);
    trim.push(at(new THREE.BoxGeometry(0.04, 0.07, 0.72), 0.62));
    works.push(at(new THREE.BoxGeometry(0.09, 0.14, 0.12), 0.78));
  }
  for (const [list, mat] of [[trim, steelMat], [works, darkSteelMat]]) {
    const m = new THREE.Mesh(mergeGeometries(list), mat);
    m.castShadow = m.receiveShadow = true;
    doorPivot.add(m);
    I.junk.push(m.geometry);
  }

  // Outer brass spoked handwheel
  const wheelGeos = [
    new THREE.TorusGeometry(0.42, 0.034, 12, 40).rotateY(Math.PI / 2),
    new THREE.CylinderGeometry(0.11, 0.11, 0.18, 18).rotateZ(Math.PI / 2).translate(0.055, 0, 0),
  ];
  for (let i = 0; i < 4; i++) {
    wheelGeos.push(new THREE.CylinderGeometry(0.022, 0.022, 0.84, 8).rotateX(i * Math.PI / 4));
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    wheelGeos.push(new THREE.CylinderGeometry(0.026, 0.026, 0.09, 10).rotateZ(Math.PI / 2).translate(-0.04, Math.sin(a) * 0.42, Math.cos(a) * 0.42));
  }
  const wheelMesh = new THREE.Mesh(mergeGeometries(wheelGeos), brassMat);
  wheelMesh.position.set(-0.23, doorY, hingeOffset);
  wheelMesh.castShadow = true;
  doorPivot.add(wheelMesh);
  I.wheel = wheelMesh;
  I.junk.push(wheelMesh.geometry);

  // --- Vault Interior Chamber ---
  const vx0 = w / 2;         // 6.5 (doorway plane)
  const vx1 = vx0 + 5.2;     // 11.7 (back wall)
  const vw = vx1 - vx0;      // 5.2
  const vz0 = -4.4;          // north wall
  const vz1 = 0.8;           // south wall
  const vd = vz1 - vz0;      // 5.2
  const vcz = (vz0 + vz1) / 2; // -1.8
  const vcx = (vx0 + vx1) / 2; // 9.1
  const vh = 3.5;

  // Floor: polished stone tiles with joints and low roughness map
  const floorGeo = new THREE.PlaneGeometry(vw, vd).rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughnessMap: stoneRough,
    roughness: 0.95, // multiplied by roughnessMap (tiles ~0.18, joints ~0.86)
    metalness: 0.08,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(vcx, 0.005, vcz);
  floorMesh.receiveShadow = true;
  I.g.add(floorMesh);
  I.junk.push(floorGeo, floorMat);

  // Chamber walls (dark gunmetal concrete)
  const chWallMat = new THREE.MeshStandardMaterial({ color: '#2b323b', roughness: 0.82, metalness: 0.15 });
  const skirtMat = new THREE.MeshStandardMaterial({ color: '#1a2027', roughness: 0.48, metalness: 0.55 });
  I.junk.push(chWallMat, skirtMat);

  const addChamberWall = (pw, ph, x, y, z, ry) => {
    const g = new THREE.PlaneGeometry(pw, ph);
    const m = new THREE.Mesh(g, chWallMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    I.g.add(m);
    I.junk.push(g);
    // Skirting board at bottom
    const sg = new THREE.BoxGeometry(pw, 0.14, 0.04);
    const sm = new THREE.Mesh(sg, skirtMat);
    sm.position.set(x + Math.sin(ry) * 0.02, 0.07, z + Math.cos(ry) * 0.02);
    sm.rotation.y = ry;
    I.g.add(sm);
    I.junk.push(sg);
  };
  addChamberWall(vd, vh, vx1, vh / 2, vcz, -Math.PI / 2); // back (east)
  addChamberWall(vw, vh, vcx, vh / 2, vz0, 0);            // north
  addChamberWall(vw, vh, vcx, vh / 2, vz1, Math.PI);      // south

  // Ceiling with recessed lights
  const ceilGeo = new THREE.PlaneGeometry(vw, vd).rotateX(Math.PI / 2);
  const ceilMat = new THREE.MeshStandardMaterial({ color: '#232931', roughness: 0.9 });
  const ceilMesh = new THREE.Mesh(ceilGeo, ceilMat);
  ceilMesh.position.set(vcx, vh, vcz);
  I.g.add(ceilMesh);
  I.junk.push(ceilGeo, ceilMat);

  const panelMat = new THREE.MeshStandardMaterial({
    color: '#fff4dc',
    emissive: '#ffdf9e',
    emissiveIntensity: 1.5,
    roughness: 0.4,
  });
  I.junk.push(panelMat);
  const recGeos = [];
  const trimGeos = [];
  for (const lx of [vx0 + 1.4, vx0 + 3.6]) {
    for (const lz of [vcz - 1.2, vcz + 1.2]) {
      trimGeos.push(new THREE.BoxGeometry(1.18, 0.05, 0.54).translate(lx, vh - 0.02, lz));
      recGeos.push(new THREE.BoxGeometry(1.04, 0.03, 0.40).translate(lx, vh - 0.045, lz));
    }
  }
  const trimMesh = new THREE.Mesh(mergeGeometries(trimGeos), darkSteelMat);
  const recMesh = new THREE.Mesh(mergeGeometries(recGeos), panelMat);
  I.g.add(trimMesh, recMesh);
  I.junk.push(trimMesh.geometry, recMesh.geometry);

  // --- Safe deposit boxes: ONE InstancedMesh across all 3 interior walls ---
  const bSize = 0.36, bDepth = 0.08, bGap = 0.015;
  const step = bSize + bGap;
  const rows = 7;
  const cols = 12;
  const transforms = [];
  const colors = [];
  const rnd = seeded(2026);
  const palette = [
    new THREE.Color('#c8d0d8'),
    new THREE.Color('#b6bfc8'),
    new THREE.Color('#d2d6d8'),
    new THREE.Color('#c4bfb2'),
    new THREE.Color('#a9b3be'),
  ];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3(1, 1, 1);

  const pushBox = (x, y, z, ry) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
    m4.compose(new THREE.Vector3(x, y, z), q, sc);
    transforms.push(m4.clone());
    const base = palette[Math.floor(rnd() * palette.length)].clone();
    base.offsetHSL(0, 0, (rnd() - 0.5) * 0.07);
    colors.push(base);
  };

  for (let r = 0; r < rows; r++) {
    const y = 0.36 + r * step;
    for (let c = 0; c < cols; c++) {
      const off = (c - (cols - 1) / 2) * step;
      // Back wall
      pushBox(vx1 - bDepth / 2, y, vcz + off, -Math.PI / 2);
      // North wall
      pushBox(vcx + off, y, vz0 + bDepth / 2, 0);
      // South wall
      pushBox(vcx + off, y, vz1 - bDepth / 2, Math.PI);
    }
  }
  const sdbGeo = new THREE.BoxGeometry(bSize, bSize, bDepth);
  const sdbMat = new THREE.MeshStandardMaterial({
    map: boxTex,
    roughness: 0.38,
    metalness: 0.78,
  });
  const slots = new Float32Array(transforms.length * 2);
  for (let i = 0; i < transforms.length; i++) slots.set([Math.floor(rnd() * 4) / 4, Math.floor(rnd() * 4) / 4], i * 2);
  sdbGeo.setAttribute('aSlot', new THREE.InstancedBufferAttribute(slots, 2));
  sdbMat.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec2 aSlot;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vMapUv * .25 + aSlot;'); };
  sdbMat.customProgramCacheKey = () => 'vaultbox';
  const sdbInst = new THREE.InstancedMesh(sdbGeo, sdbMat, transforms.length);
  for (let i = 0; i < transforms.length; i++) {
    sdbInst.setMatrixAt(i, transforms[i]);
    sdbInst.setColorAt(i, colors[i]);
  }
  sdbInst.instanceMatrix.needsUpdate = true;
  if (sdbInst.instanceColor) sdbInst.instanceColor.needsUpdate = true;
  sdbInst.receiveShadow = true;
  I.g.add(sdbInst);
  I.junk.push(sdbGeo, sdbMat, sdbInst);

  // --- Gold bars: neat crossed stack on a brushed-steel-trimmed plinth ---
  const plinthGeos = [
    new THREE.BoxGeometry(1.44, 0.08, 0.94).translate(0, 0.04, 0),
    new THREE.BoxGeometry(1.5, 0.62, 1.0).translate(0, 0.39, 0),
    new THREE.BoxGeometry(1.58, 0.04, 1.08).translate(0, 0.72, 0),
  ];
  const plinthMesh = new THREE.Mesh(mergeGeometries(plinthGeos), darkSteelMat);
  plinthMesh.position.set(vcx + 0.55, 0, vcz);
  plinthMesh.castShadow = plinthMesh.receiveShadow = true;
  I.g.add(plinthMesh);
  I.junk.push(plinthMesh.geometry);

  const barGeo = makeGoldBarGeometry();
  const barMat = new THREE.MeshStandardMaterial({
    color: '#e5bf52',
    map: goldTex,
    roughness: 0.22,
    metalness: 0.96,
  });
  const barTransforms = [];
  const baseX = vcx + 0.55, baseZ = vcz, baseY = 0.74 + 0.027;
  // 4 neat crossed layers forming a sturdy pyramid stack
  const layers = [
    { nx: 5, nz: 3, ry: 0 },
    { nx: 4, nz: 3, ry: Math.PI / 2 },
    { nx: 3, nz: 2, ry: 0 },
    { nx: 2, nz: 2, ry: Math.PI / 2 },
  ];
  layers.forEach((L, li) => {
    const y = baseY + li * 0.052;
    const dx = L.ry === 0 ? 0.115 : 0.22;
    const dz = L.ry === 0 ? 0.22 : 0.115;
    for (let ix = 0; ix < L.nx; ix++) {
      for (let iz = 0; iz < L.nz; iz++) {
        const px = baseX + (ix - (L.nx - 1) / 2) * dx;
        const pz = baseZ + (iz - (L.nz - 1) / 2) * dz;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), L.ry + (rnd() - 0.5) * 0.02);
        m4.compose(new THREE.Vector3(px, y, pz), q, sc);
        barTransforms.push(m4.clone());
      }
    }
  });
  const barInst = new THREE.InstancedMesh(barGeo, barMat, barTransforms.length);
  for (let i = 0; i < barTransforms.length; i++) {
    barInst.setMatrixAt(i, barTransforms[i]);
  }
  barInst.instanceMatrix.needsUpdate = true;
  barInst.castShadow = barInst.receiveShadow = true;
  I.goldBars = barInst; I.g.add(barInst);
  I.junk.push(barGeo, barMat, barInst);

  // Change at most 2 existing lights in the room (no new shadow lights)
  if (I.lights.length >= 2) {
    // One warm light inside the vault above the gold bars
    I.lights[0] = [vcx + 0.3, vh - 0.45, vcz, '#ffdfb0', 22, 9];
    // One cool-neutral highlight just outside the vault door
    I.lights[1] = [doorX - 1.5, 2.7, doorZ + 0.15, '#e8f0ff', 18, 9];
  }
}
