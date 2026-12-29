// Getting into and out of vehicles. The game moves the player in or out at once, as before; this is what is seen
// meanwhile. The driver's door is cut out of the car's own shape (a few ms a frame), given a solid inner panel,
// window frame, rubber seals and a painted door jamb, swung on its front hinge, then put back.
import * as THREE from 'three';
import { applyCharEuler } from './avatars.js';

const { min, max, abs, sin, cos, atan2, hypot, PI, sign, pow, round } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t, turn = (a, b, t) => a + atan2(sin(b - a), cos(b - a)) * t;
const OPEN = new Set(['rickshaw', 'chakdo', 'bike', 'scooter', 'f1']), TWO = new Set(['bike', 'scooter']), NODOOR = new Set(['bus', 'citybus']);
const INTERIOR_RE = /seat|dash|floor|carpet|interior|cabin|console|headliner|wheel|steer|pedal/i;
const MAX_OPEN = 62 * PI / 180; // ~62 degrees
const REBOUND = 2.5 * PI / 180; // ~2.5 degrees

// each car's front door: [rear shut line, front shut line] in metres from the driver's hips, read off a side view
const DOORS = { sedan: [-.02, 1.15], hatch: [-.12, .78], p911: [-.41, .62], suv: [-.1, 1], pickup: [-.13, .9], tempo: [-.5, .35] };

// ---- small caches so a model is only cut and dressed once
const cuts = new WeakMap(); // geometry -> Map(key -> {body, door})
const extrasCache = new WeakMap(); // paint geometry -> Map(key -> {innerGeo, chromeGeo, jambGeo, hingeX})

// ---- classify a car mesh: 'paint' | 'glass' | 'chrome' | 'trim' | 'skip'
function classify(m) {
  const k = m.userData?.k;
  if (k === 'paint') return 'paint';
  if (k === 'glass') return 'glass';
  if (k === 'chrome' || k === 'tips') return 'chrome';
  if (k === 'trim') return 'trim';
  if (k === 'head' || k === 'tail') return 'skip';
  const name = `${m.name || ''} ${m.material?.name || ''}`;
  if (INTERIOR_RE.test(name)) return 'skip';
  if (m.material?.transparent) return 'glass';
  if (m.material?.metalness > .7 && m.material?.roughness < .35) return 'chrome';
  return 'paint';
}

// ---- outer surface depth grid over the door opening (in side-positive car space)
function* sampleOuterSurface(entries, S) {
  const NY = 24, NZ = 24;
  const dy = (S.y1 - S.y0) / NY, dz = (S.z1 - S.z0) / NZ;
  const paintX = new Float32Array(NY * NZ).fill(-99);
  const glassX = new Float32Array(NY * NZ).fill(-99);
  const surfX = new Float32Array(NY * NZ).fill(-99);
  const minX = S.hw * .52, p = new THREE.Vector3(), p2 = new THREE.Vector3(), p3 = new THREE.Vector3();
  let maxX = S.hw * .88;

  const stamp = (kind, x, y, z) => {
    if (x < minX || y < S.y0 || y > S.y1 || z < S.z0 || z > S.z1) return;
    const iy = clamp(((y - S.y0) / dy) | 0, 0, NY - 1);
    const iz = clamp(((z - S.z0) / dz) | 0, 0, NZ - 1);
    const idx = iy * NZ + iz;
    if (kind === 'paint' && x > paintX[idx]) paintX[idx] = x;
    if (kind === 'glass' && x > glassX[idx]) glassX[idx] = x;
    if (x > surfX[idx]) surfX[idx] = x;
    if (kind === 'paint' && x > maxX) maxX = x;
  };

  for (const [m, mx, kind] of entries) {
    if (kind !== 'paint' && kind !== 'glass') continue;
    const pos = m.geometry.attributes.position, idx = m.geometry.index;
    const cnt = idx ? idx.count : pos.count;
    // Sample triangle vertices + edge midpoints + centroid so large flat door panels have no holes
    for (let f = 0; f < cnt; f += 3) {
      if (f % 15000 === 14997) yield;
      const i0 = idx ? idx.getX(f) : f, i1 = idx ? idx.getX(f + 1) : f + 1, i2 = idx ? idx.getX(f + 2) : f + 2;
      p.fromBufferAttribute(pos, i0).applyMatrix4(mx);
      p2.fromBufferAttribute(pos, i1).applyMatrix4(mx);
      p3.fromBufferAttribute(pos, i2).applyMatrix4(mx);
      const ax = p.x * S.side, ay = p.y, az = p.z;
      const bx = p2.x * S.side, by = p2.y, bz = p2.z;
      const cx = p3.x * S.side, cy = p3.y, cz = p3.z;
      // quick reject if wholly outside door box
      if (max(ax, bx, cx) < minX || max(ay, by, cy) < S.y0 || min(ay, by, cy) > S.y1 || max(az, bz, cz) < S.z0 || min(az, bz, cz) > S.z1) continue;
      stamp(kind, ax, ay, az);
      stamp(kind, bx, by, bz);
      stamp(kind, cx, cy, cz);
      stamp(kind, (ax + bx) * .5, (ay + by) * .5, (az + bz) * .5);
      stamp(kind, (bx + cx) * .5, (by + cy) * .5, (bz + cz) * .5);
      stamp(kind, (cx + ax) * .5, (cy + ay) * .5, (cz + az) * .5);
      stamp(kind, (ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3);
    }
  }

  // fill sparse gaps in surfX from neighboring cells (3 passes)
  const fillGrid = g => {
    const tmp = new Float32Array(NY * NZ);
    for (let pass = 0; pass < 3; pass++) {
      tmp.set(g);
      for (let iy = 0; iy < NY; iy++) {
        for (let iz = 0; iz < NZ; iz++) {
          const i = iy * NZ + iz;
          if (tmp[i] > -90) continue;
          let sum = 0, cnt = 0;
          for (let oy = -1; oy <= 1; oy++) {
            for (let oz = -1; oz <= 1; oz++) {
              const jy = iy + oy, jz = iz + oz;
              if (jy < 0 || jy >= NY || jz < 0 || jz >= NZ) continue;
              const v = tmp[jy * NZ + jz];
              if (v > -90) { sum += v; cnt++; }
            }
          }
          if (cnt) g[i] = sum / cnt;
        }
      }
    }
  };
  fillGrid(surfX);

  // Smooth surfX lightly so depth tests don't jump across cell boundaries
  const smoothGrid = (g, passes = 1) => {
    const tmp = new Float32Array(NY * NZ);
    for (let pass = 0; pass < passes; pass++) {
      tmp.set(g);
      for (let iy = 0; iy < NY; iy++) {
        for (let iz = 0; iz < NZ; iz++) {
          const i = iy * NZ + iz;
          if (tmp[i] < -90) continue;
          let sum = tmp[i] * 2, w = 2;
          for (const [oy, oz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const jy = iy + oy, jz = iz + oz;
            if (jy < 0 || jy >= NY || jz < 0 || jz >= NZ) continue;
            const v = tmp[jy * NZ + jz];
            if (v > -90) { sum += v; w++; }
          }
          g[i] = sum / w;
        }
      }
    }
  };
  smoothGrid(surfX, 2);

  // bilinear outer surface query
  const surfAt = (y, z) => {
    const fy = clamp((y - S.y0) / dy - .5, 0, NY - 1);
    const fz = clamp((z - S.z0) / dz - .5, 0, NZ - 1);
    const y0 = fy | 0, z0 = fz | 0, y1 = min(NY - 1, y0 + 1), z1 = min(NZ - 1, z0 + 1);
    const ty = fy - y0, tz = fz - z0;
    const vals = [surfX[y0 * NZ + z0], surfX[y0 * NZ + z1], surfX[y1 * NZ + z0], surfX[y1 * NZ + z1]];
    let num = 0, den = 0;
    const w = [(1 - ty) * (1 - tz), (1 - ty) * tz, ty * (1 - tz), ty * tz];
    for (let i = 0; i < 4; i++) if (vals[i] > -90) { num += vals[i] * w[i]; den += w[i]; }
    return den > 0 ? num / den : null;
  };

  // find outer skin X right at the front hinge edge (mid-door height)
  let hingeX = maxX * .94, hSum = 0, hCnt = 0;
  for (let iy = (NY * .18) | 0; iy < (NY * .62) | 0; iy++) {
    const v = paintX[iy * NZ + NZ - 1];
    const v2 = paintX[iy * NZ + NZ - 2];
    const best = v > -90 ? v : v2;
    if (best > -90) { hSum += best; hCnt++; }
  }
  if (hCnt) hingeX = hSum / hCnt;

  return { NY, NZ, dy, dz, paintX, glassX, surfX, surfAt, maxX, hingeX };
}

// ---- the door: triangles inside the box AND near the outer surface go to the door, the rest stay on the body
function* clip(geo, kind, matrix, box, two, surf) {
  const attrs = Object.entries(geo.attributes), pos = geo.attributes.position, idx = geo.index, n = idx ? idx.count : pos.count, p = new THREE.Vector3();
  const N = pos.count, P = new Float32Array(N * 3), out = [], door = [], extra = []; // extra: new corners as [i, j, t]
  for (let i = 0; i < N; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(matrix);
    P[i * 3] = p.x * box.side; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z;
    if (i % 30000 === 29999) yield;
  }
  const at = (v, k) => { if (v < N) return P[v * 3 + k]; const [i, j, t] = extra[v - N]; return lerp(at(i, k), at(j, k), t); };
  // well inside the opening, clear of the seat, everything belongs to the door: its inner skin, armrest and window channel
  const inside = (x, y, z) => box.all ? box.all(x, y, z) : x > box.seat && z > box.z0 + .05 && z < box.z1 - .16 && y > box.y0 + .035 && y < box.y1 - .1;
  const planes = [[0, box.x, 1], [1, box.y0, 1], [1, box.y1, -1], [2, box.z0, 1], [2, box.z1, -1]];
  const fan = (to, poly) => { for (let i = 1; i < poly.length - 1; i++) to.push(poly[0], poly[i], poly[i + 1]); };

  // depth threshold per material role (metres behind outermost body/glass surface)
  const maxDepth = kind === 'glass' ? .075 : kind === 'chrome' ? .072 : kind === 'paint' ? .062 : .045;
  const checkTri = (a, b, c) => {
    const ax = at(a, 0), ay = at(a, 1), az = at(a, 2);
    const bx = at(b, 0), by = at(b, 1), bz = at(b, 2);
    const cx = at(c, 0), cy = at(c, 1), cz = at(c, 2);
    const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3; if (inside(mx, my, mz)) return true;
    const sx = surf.surfAt(my, mz);
    if (sx === null) return false;
    const depth = sx - mx;
    if (depth > maxDepth) return false;
    // normal in side-positive coords
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = hypot(nx, ny, nz) || 1;
    const anx = abs(nx) / len, nyy = abs(ny) / len;
    // exclude windshield/rear window slivers whose normal faces mostly along Z
    if (kind === 'glass' && anx < .28) return false;
    // exclude flat horizontal sill / floor / roof-liner faces
    if ((kind === 'paint' || kind === 'trim') && nyy > .72 && my < box.y0 + .12) return false;
    if (kind === 'chrome' && nyy > .75 && my < box.y0 + .10) return false;
    if (kind === 'paint' && anx < .20) return false;
    return true;
  };

  for (let f = 0; f < n; f += 3) {
    if (f % 9000 === 8997) yield;
    const t = [0, 1, 2].map(k => idx ? idx.getX(f + k) : f + k);

    // quick reject: if wholly outside any box plane, leave untouched on car
    let poly = t, rest = [];
    for (const [k, c, s] of planes) {
      const d = poly.map(v => (at(v, k) - c) * s);
      if (d.every(x => x >= 0)) continue;
      if (d.every(x => x <= 0)) { poly = null; break; }
      const inn = [], outt = [];
      for (let i = 0; i < poly.length; i++) {
        const j = (i + 1) % poly.length, a = poly[i], b = poly[j];
        (d[i] >= 0 ? inn : outt).push(a);
        if ((d[i] >= 0) !== (d[j] >= 0)) { const v = N + extra.length; extra.push([a, b, d[i] / (d[i] - d[j])]); inn.push(v); outt.push(v); }
      }
      rest.push(outt); poly = inn;
    }
    if (!poly) { out.push(t[0], t[1], t[2]); continue; }

    // verify depth of the candidate door polygon; if it's interior (seat/dash/sill/floor), keep the whole original triangle on the car!
    let px = 0, py = 0, pz = 0;
    for (let i = 0; i < poly.length; i++) { px += at(poly[i], 0); py += at(poly[i], 1); pz += at(poly[i], 2); }
    const m = poly.length;
    const sx = surf.surfAt(py / m, pz / m);
    if ((sx === null || sx - px / m > maxDepth) && !inside(px / m, py / m, pz / m)) { out.push(t[0], t[1], t[2]); continue; }

    const cand = [];
    fan(cand, poly);
    let keptAny = false;
    for (let i = 0; i < cand.length; i += 3) {
      if (checkTri(cand[i], cand[i + 1], cand[i + 2])) { door.push(cand[i], cand[i + 1], cand[i + 2]); keptAny = true; }
      else out.push(cand[i], cand[i + 1], cand[i + 2]);
    }
    if (keptAny) { for (const r of rest) fan(out, r); }
    else { // undo nothing: just push whole original triangle instead of keeping split pieces
      out.length -= cand.length;
      out.push(t[0], t[1], t[2]);
    }
  }
  if (!door.length) return null;
  yield;
  const total = N + extra.length, made = {};
  for (const [name, a] of attrs) {
    const s = a.itemSize, Type = (a.isInterleavedBufferAttribute ? a.data.array : a.array).constructor, b = new THREE.BufferAttribute(new Type(total * s), s, a.normalized);
    if (!a.isInterleavedBufferAttribute) b.array.set(a.array.subarray(0, N * s)); else for (let i = 0; i < N; i++) for (let k = 0; k < s; k++) b.setComponent(i, k, a.getComponent(i, k));
    for (let e = 0; e < extra.length; e++) { const [i, j, t] = extra[e]; for (let k = 0; k < s; k++) b.setComponent(N + e, k, lerp(b.getComponent(i, k), b.getComponent(j, k), t)); }
    made[name] = b; yield;
  }
  if (two) for (let i = 0, m = door.length; i < m; i += 3) door.push(door[i], door[i + 2], door[i + 1]);
  const make = list => { const g = new THREE.BufferGeometry(); for (const k in made) g.setAttribute(k, made[k]); g.setIndex(total > 65535 ? new THREE.Uint32BufferAttribute(list, 1) : new THREE.Uint16BufferAttribute(list, 1)); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; return g; };
  const body = make(out); body.userData.from = geo; return { body, door: make(door) };
}

// ---- procedural geometry builder with per-vertex colour and automatic face normals
class Builder {
  constructor() { this.pos = []; this.nrm = []; this.col = []; }
  tri(a, b, c, ca, cb = ca, cc = ca) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.nrm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
  }
  quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca) {
    this.tri(a, b, c, ca, cb, cc);
    this.tri(a, c, d, ca, cc, cd);
  }
  strip(A, B, colA, colB) {
    const n = min(A.length, B.length);
    for (let i = 0; i < n - 1; i++) {
      const ca = Array.isArray(colA[0]) ? colA[i] : colA;
      const ca2 = Array.isArray(colA[0]) ? colA[i + 1] : colA;
      const cb = Array.isArray(colB[0]) ? colB[i] : colB;
      const cb2 = Array.isArray(colB[0]) ? colB[i + 1] : colB;
      this.quad(A[i], A[i + 1], B[i + 1], B[i], ca, ca2, cb2, cb);
    }
  }
  toGeo() {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}

const _col = new THREE.Color();
const rgb = hex => { _col.setHex(hex); return [_col.r, _col.g, _col.b]; };
const tint = (c, f, grain = 0) => [clamp(c[0] * f + grain, 0, 1), clamp(c[1] * f + grain, 0, 1), clamp(c[2] * f + grain, 0, 1)];
const noise = (y, z) => (sin(y * 83.1 + z * 67.3) * .5 + sin(y * 197.7 - z * 141.9) * .5) * .014;

// ---- build inner door panel, window frame with rubber seal, and painted body door jamb
function buildDoorExtras(cut, S, surf, paintColor) {
  const sd = S.side, z0 = S.z0, z1 = S.z1, NZ = 14, NY = 10;
  const dz = (z1 - z0) / (NZ - 1);

  // Measure the actual cut door paint & glass outline per Z column
  const botY = new Float32Array(NZ).fill(99);
  const beltY = new Float32Array(NZ).fill(-99);
  const topY = new Float32Array(NZ).fill(-99);
  const paintColX = new Float32Array(NZ * NY).fill(-99);
  const glassColX = new Float32Array(NZ).fill(-99);
  const p = new THREE.Vector3();

  for (const c of cut) {
    const kind = classify(c.m);
    if (kind !== 'paint' && kind !== 'glass') continue;
    const pos = c.door.attributes.position, idx = c.door.index;
    const cnt = idx ? idx.count : pos.count;
    for (let i = 0; i < cnt; i++) {
      const v = idx ? idx.getX(i) : i;
      p.fromBufferAttribute(pos, v).applyMatrix4(c.mx);
      const x = p.x * sd, y = p.y, z = p.z;
      if (z < z0 - .02 || z > z1 + .02) continue;
      const iz = clamp(round((z - z0) / dz), 0, NZ - 1);
      if (kind === 'paint') {
        if (y < botY[iz]) botY[iz] = y;
        if (y > beltY[iz]) beltY[iz] = y;
      } else {
        if (y > topY[iz]) topY[iz] = y;
        if (x > glassColX[iz]) glassColX[iz] = x;
      }
    }
  }

  // Fallback & outlier clamping so botY/beltY/topY never zigzag on sparse columns
  const validBot = [], validBelt = [], validTop = [];
  for (let i = 0; i < NZ; i++) {
    if (botY[i] < 90) validBot.push(botY[i]);
    if (beltY[i] > -90) validBelt.push(beltY[i]);
    if (topY[i] > -90) validTop.push(topY[i]);
  }
  validBot.sort((a, b) => a - b);
  validBelt.sort((a, b) => a - b);
  validTop.sort((a, b) => a - b);
  const fBot = validBot.length ? validBot[(validBot.length * .25) | 0] : S.y0;
  const fTop = validTop.length ? validTop[(validTop.length * .75) | 0] : S.y1;
  const rawBelt = validBelt.length ? validBelt[(validBelt.length * .6) | 0] : lerp(fBot, fTop, .62);
  const maxBelt = min(rawBelt, lerp(fBot, fTop, .66));
  const minBelt = max(fBot + .32, maxBelt - .12);
  for (let i = 0; i < NZ; i++) {
    // Keep bottom sill straight and level (never spike up into mid-door!)
    botY[i] = botY[i] > 90 ? fBot : clamp(botY[i], fBot - .04, fBot + .04);
    beltY[i] = beltY[i] < -90 ? maxBelt : clamp(beltY[i], minBelt, maxBelt + .05);
    topY[i] = topY[i] < -90 ? fTop : clamp(topY[i], beltY[i], fTop + .04);
    botY[i] = clamp(botY[i], S.y0, S.y1 - .28);
    beltY[i] = clamp(beltY[i], botY[i] + .28, S.y1 - .06);
    topY[i] = clamp(topY[i], beltY[i], S.y1);
  }

  // Smooth the profiles cleanly so every edge is straight/curved with zero zigzags
  const smooth = arr => {
    const out = new Float32Array(arr.length);
    for (let i = 0; i < arr.length; i++) {
      const a = arr[max(0, i - 1)], b = arr[i], c = arr[min(arr.length - 1, i + 1)];
      out[i] = a * .25 + b * .50 + c * .25;
    }
    return out;
  };
  const bY = smooth(smooth(smooth(botY))), wY = smooth(smooth(smooth(beltY))), tY = smooth(smooth(topY));

  // Sample exact outer X surface per (iz, iy) along the door body and smooth aggressively
  for (let iz = 0; iz < NZ; iz++) {
    for (let iy = 0; iy < NY; iy++) {
      const z = z0 + iz * dz;
      const y = lerp(bY[iz], wY[iz], iy / (NY - 1));
      const sx = surf.surfAt(y, z);
      paintColX[iz * NY + iy] = sx !== null && sx > S.hw * .62 ? sx : surf.maxX * .93;
    }
  }
  // Smooth paintColX (3 passes) and clamp any outlier dip below neighboring median
  const pTmp = new Float32Array(NZ * NY);
  for (let pass = 0; pass < 3; pass++) {
    pTmp.set(paintColX);
    for (let iz = 0; iz < NZ; iz++) {
      for (let iy = 0; iy < NY; iy++) {
        let sum = 0, cnt = 0;
        for (let oz = -1; oz <= 1; oz++) {
          for (let oy = -1; oy <= 1; oy++) {
            const jz = iz + oz, jy = iy + oy;
            if (jz < 0 || jz >= NZ || jy < 0 || jy >= NY) continue;
            const w = (oz === 0 && oy === 0) ? 2 : 1;
            sum += pTmp[jz * NY + jy] * w; cnt += w;
          }
        }
        paintColX[iz * NY + iy] = sum / cnt;
      }
    }
  }

  // Smooth window-top X per Z column (monotonically clamped so it never jumps wildly)
  const winTopX = new Float32Array(NZ);
  for (let iz = 0; iz < NZ; iz++) {
    const beltX = paintColX[iz * NY + NY - 1];
    const g = glassColX[iz];
    const s = surf.surfAt(tY[iz], z0 + iz * dz);
    let tx = g > S.hw * .55 ? g : (s !== null && s > S.hw * .55 ? s : beltX - .14);
    winTopX[iz] = clamp(tx, beltX - .30, beltX + .02);
  }
  const wtSmooth = smooth(smooth(winTopX));
  const winXAt = (iz, y) => {
    const t = clamp((y - wY[iz]) / max(.04, tY[iz] - wY[iz]), 0, 1);
    return lerp(paintColX[iz * NY + NY - 1], wtSmooth[iz], t);
  };

  // Find hinge X right on the outer skin at the front edge
  let hingeX = 0;
  for (let iy = 2; iy < NY - 2; iy++) hingeX += paintColX[(NZ - 1) * NY + iy];
  hingeX /= (NY - 4);
  if (!(hingeX > S.hw * .55)) hingeX = surf.hingeX;

  // Helpers converting car-space (side-positive x, y, z) to pivot-local space
  const toPivot = (x, y, z) => [sd * (x - hingeX), y, z - z1];
  const toCar = (x, y, z) => [sd * x, y, z];

  // Palette (linear RGB)
  const cUpper = rgb(0x1b1e24);     // dark soft-touch upper bolster
  const cMid = rgb(0x2e333e);       // textured mid door card
  const cLower = rgb(0x1a1d23);     // lower door trim
  const cArmrest = rgb(0x14171d);   // padded armrest
  const cPocket = rgb(0x0d0f13);    // recessed map pocket shadow
  const cRubber = rgb(0x0c0d10);    // weatherstrip / rubber seal
  const cFrame = rgb(0x15171b);     // satin black window frame
  const cSpeaker = rgb(0x464d5a);   // speaker bezel ring
  const cSpeakerIn = rgb(0x0f1115); // speaker grille dark core
  const cChrome = rgb(0xc8cfd8);    // brushed metal trim & pull handle
  const cPaint = paintColor ? [paintColor.r, paintColor.g, paintColor.b] : rgb(0x2b323c);
  const cLatch = rgb(0x3a404a);     // metallic latch plate on rear edge

  const doorB = new Builder();
  const chromeB = new Builder();
  const jambB = new Builder();

  // Base door thickness (metres behind outer skin)
  const THICK = .080;

  // ---- 1. Inner door card surface (follows curve of outer skin, 8.0 cm behind it, smooth normals)
  const innerGrid = [];
  const innerCol = [];
  const outerRim = []; // tucked 4 mm inside the painted outer skin
  for (let iz = 0; iz < NZ; iz++) {
    const u = iz / (NZ - 1); // 0 = rear latch edge (z0), 1 = front hinge edge (z1)
    const z = z0 + iz * dz;
    const rowIn = [], rowCol = [], rowOut = [];
    for (let iy = 0; iy < NY; iy++) {
      const v = iy / (NY - 1); // 0 = bottom edge, 1 = beltline (top of panel)
      const y = lerp(bY[iz], wY[iz], v);
      const sx = paintColX[iz * NY + iy];

      // Subtle contoured depth for armrest, upper bolster, and recessed map pocket
      let d = THICK;
      let col = cMid;
      const edgeU = min(u, 1 - u);
      const edgeV = min(v, 1 - v);
      const ao = sm(0, .15, min(edgeU, edgeV)) * .22 + .78;

      if (v > .76) {
        d += .008 * sin(PI * (v - .76) / .24);
        col = cUpper;
      } else if (v > .42 && v < .62 && u > .14 && u < .82) {
        const au = sm(.14, .28, u) * (1 - sm(.68, .82, u));
        const av = sm(.42, .50, v) * (1 - sm(.54, .62, v));
        d += .040 * au * av;
        col = au * av > .22 ? cArmrest : cMid;
      } else if (v > .08 && v < .30 && u > .10 && u < .78) {
        const pu = sm(.10, .18, u) * (1 - sm(.70, .78, u));
        const pv = sm(.08, .16, v) * (1 - sm(.22, .30, v));
        d -= .016 * pu * pv;
        col = pu * pv > .22 ? cPocket : cLower;
      } else if (v <= .34) {
        col = cLower;
      }

      if (iy === NY - 1) d = .052;
      if (iy === 0) d = .064;
      if (iz === 0 || iz === NZ - 1) d = min(d, .064);

      const g = noise(y, z);
      rowIn.push(toPivot(sx - d, y, z));
      rowCol.push(tint(col, ao, g));
      rowOut.push(toPivot(sx - .004, y, z));
    }
    innerGrid.push(rowIn);
    innerCol.push(rowCol);
    outerRim.push(rowOut);
  }

  // Emit smooth-shaded inner panel quads (averaged vertex normals so it looks molded, not faceted)
  const smoothPos = [], smoothNrm = [], smoothCol = [], smoothIdx = [];
  const accN = new Float32Array(NZ * NY * 3);
  for (let iz = 0; iz < NZ; iz++) {
    for (let iy = 0; iy < NY; iy++) {
      const p = innerGrid[iz][iy], c = innerCol[iz][iy];
      smoothPos.push(p[0], p[1], p[2]);
      smoothCol.push(c[0], c[1], c[2]);
    }
  }
  const addQuadIdx = (i0, i1, i2, i3) => {
    smoothIdx.push(i0, i1, i2, i0, i2, i3);
    const tris = [[i0, i1, i2], [i0, i2, i3]];
    for (const [a, b, c] of tris) {
      const ax = smoothPos[a * 3], ay = smoothPos[a * 3 + 1], az = smoothPos[a * 3 + 2];
      const ux = smoothPos[b * 3] - ax, uy = smoothPos[b * 3 + 1] - ay, uz = smoothPos[b * 3 + 2] - az;
      const vx = smoothPos[c * 3] - ax, vy = smoothPos[c * 3 + 1] - ay, vz = smoothPos[c * 3 + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const v of [a, b, c]) { accN[v * 3] += nx; accN[v * 3 + 1] += ny; accN[v * 3 + 2] += nz; }
    }
  };
  for (let iz = 0; iz < NZ - 1; iz++) {
    for (let iy = 0; iy < NY - 1; iy++) {
      const i00 = iz * NY + iy, i10 = (iz + 1) * NY + iy, i11 = (iz + 1) * NY + iy + 1, i01 = iz * NY + iy + 1;
      if (sd > 0) addQuadIdx(i00, i01, i11, i10);
      else addQuadIdx(i00, i10, i11, i01);
    }
  }
  for (let i = 0; i < NZ * NY; i++) {
    const nx = accN[i * 3], ny = accN[i * 3 + 1], nz = accN[i * 3 + 2];
    const l = hypot(nx, ny, nz) || 1;
    smoothNrm.push(nx / l, ny / l, nz / l);
  }
  for (let i = 0; i < smoothIdx.length; i += 3) {
    const a = smoothIdx[i], b = smoothIdx[i + 1], c = smoothIdx[i + 2];
    doorB.pos.push(
      smoothPos[a * 3], smoothPos[a * 3 + 1], smoothPos[a * 3 + 2],
      smoothPos[b * 3], smoothPos[b * 3 + 1], smoothPos[b * 3 + 2],
      smoothPos[c * 3], smoothPos[c * 3 + 1], smoothPos[c * 3 + 2]
    );
    doorB.nrm.push(
      smoothNrm[a * 3], smoothNrm[a * 3 + 1], smoothNrm[a * 3 + 2],
      smoothNrm[b * 3], smoothNrm[b * 3 + 1], smoothNrm[b * 3 + 2],
      smoothNrm[c * 3], smoothNrm[c * 3 + 1], smoothNrm[c * 3 + 2]
    );
    doorB.col.push(
      smoothCol[a * 3], smoothCol[a * 3 + 1], smoothCol[a * 3 + 2],
      smoothCol[b * 3], smoothCol[b * 3 + 1], smoothCol[b * 3 + 2],
      smoothCol[c * 3], smoothCol[c * 3 + 1], smoothCol[c * 3 + 2]
    );
  }

  // ---- 2. Closed perimeter edge joining outer skin to inner panel
  const edgePaintDark = tint(cPaint, .72);
  const edgePaintIn = tint(cPaint, .42);
  // Bottom edge (rubber sill strip)
  const bOut = outerRim.map(r => r[0]), bIn = innerGrid.map(r => r[0]);
  if (sd > 0) doorB.strip(bOut, bIn, cRubber, cLower); else doorB.strip(bIn, bOut, cLower, cRubber);
  // Top beltline edge (black rubber scraper seal)
  const tOut = outerRim.map(r => r[NY - 1]), tIn = innerGrid.map(r => r[NY - 1]);
  if (sd > 0) doorB.strip(tIn, tOut, cRubber, cRubber); else doorB.strip(tOut, tIn, cRubber, cRubber);
  // Rear latch edge (painted body color darkening inward)
  const rOut = outerRim[0], rIn = innerGrid[0];
  if (sd > 0) doorB.strip(rIn, rOut, edgePaintIn, edgePaintDark); else doorB.strip(rOut, rIn, edgePaintDark, edgePaintIn);
  // Front hinge edge (painted body color darkening inward)
  const fOut = outerRim[NZ - 1], fIn = innerGrid[NZ - 1];
  if (sd > 0) doorB.strip(fOut, fIn, edgePaintDark, edgePaintIn); else doorB.strip(fIn, fOut, edgePaintIn, edgePaintDark);

  // Small metallic door latch striker block on rear edge (mid-height)
  const ly0 = lerp(bY[0], wY[0], .42), ly1 = lerp(bY[0], wY[0], .52);
  const lxOut = paintColX[4] - .015, lxIn = paintColX[4] - .052;
  const lz = z0 - .002;
  const lA = toPivot(lxOut, ly0, lz), lB = toPivot(lxIn, ly0, lz), lC = toPivot(lxIn, ly1, lz), lD = toPivot(lxOut, ly1, lz);
  if (sd > 0) chromeB.quad(lB, lA, lD, lC, cLatch, cLatch, cLatch, cLatch);
  else chromeB.quad(lA, lB, lC, lD, cLatch, cLatch, cLatch, cLatch);

  // ---- 3. Thin metal trim line + interior door pull handle (using car's chrome material)
  for (let iz = 1; iz < NZ - 2; iz++) {
    const zA = z0 + iz * dz, zB = z0 + (iz + 1) * dz;
    const yA = lerp(bY[iz], wY[iz], .75), yB = lerp(bY[iz + 1], wY[iz + 1], .75);
    const sxA = paintColX[iz * NY + 7], sxB = paintColX[(iz + 1) * NY + 7];
    const dOff = THICK + .009;
    const h = .012;
    const p1 = toPivot(sxA - dOff, yA - h * .5, zA), p2 = toPivot(sxB - dOff, yB - h * .5, zB);
    const p3 = toPivot(sxB - dOff, yB + h * .5, zB), p4 = toPivot(sxA - dOff, yA + h * .5, zA);
    if (sd > 0) chromeB.quad(p1, p4, p3, p2, cChrome); else chromeB.quad(p1, p2, p3, p4, cChrome);
  }
  // Interior pull handle near front-upper area
  {
    const ih0 = round((NZ - 1) * .68), ih1 = min(NZ - 2, ih0 + 2);
    const yA = lerp(bY[ih0], wY[ih0], .68), yB = yA + .022;
    const sx = paintColX[ih0 * NY + 6] - (THICK + .018);
    const zA = z0 + ih0 * dz, zB = z0 + ih1 * dz;
    const q1 = toPivot(sx, yA, zA), q2 = toPivot(sx, yA, zB), q3 = toPivot(sx, yB, zB), q4 = toPivot(sx, yB, zA);
    if (sd > 0) chromeB.quad(q1, q4, q3, q2, cChrome); else chromeB.quad(q1, q2, q3, q4, cChrome);
  }

  // ---- 4. Speaker circle grille on lower-front door card
  {
    const sz = lerp(z0, z1, .76), iz = clamp(round((sz - z0) / dz), 1, NZ - 2);
    const sy = lerp(bY[iz], wY[iz], .23);
    const sx = paintColX[iz * NY + 2] - (THICK + .004);
    const R_OUT = .072, R_IN = .058, SEG = 14;
    const center = toPivot(sx - .002, sy, sz);
    for (let s = 0; s < SEG; s++) {
      const a0 = s / SEG * PI * 2, a1 = (s + 1) / SEG * PI * 2;
      const o0 = toPivot(sx - .004, sy + sin(a0) * R_OUT, sz + cos(a0) * R_OUT);
      const o1 = toPivot(sx - .004, sy + sin(a1) * R_OUT, sz + cos(a1) * R_OUT);
      const i0 = toPivot(sx + .004, sy + sin(a0) * R_IN, sz + cos(a0) * R_IN);
      const i1 = toPivot(sx + .004, sy + sin(a1) * R_IN, sz + cos(a1) * R_IN);
      if (sd > 0) {
        doorB.quad(o0, o1, i1, i0, cSpeaker, cSpeaker, cSpeakerIn, cSpeakerIn);
        doorB.tri(center, i0, i1, cSpeakerIn);
      } else {
        doorB.quad(o0, i0, i1, o1, cSpeaker, cSpeakerIn, cSpeakerIn, cSpeaker);
        doorB.tri(center, i1, i0, cSpeakerIn);
      }
    }
  }

  // ---- 5. Window frame around the glass with black rubber seal
  const winHeight = tY[NZ >> 1] - wY[NZ >> 1];
  if (winHeight > .08) {
    const winX = (iz, y) => winXAt(iz, y);
    const emitBar = (pA, pB, dirY, dirZ, w, th) => {
      const outA = toPivot(pA[0] - .003, pA[1], pA[2]);
      const outB = toPivot(pB[0] - .003, pB[1], pB[2]);
      const inA = toPivot(pA[0] - th, pA[1], pA[2]);
      const inB = toPivot(pB[0] - th, pB[1], pB[2]);
      const outA2 = toPivot(pA[0] - .003, pA[1] + dirY * w, pA[2] + dirZ * w);
      const outB2 = toPivot(pB[0] - .003, pB[1] + dirY * w, pB[2] + dirZ * w);
      const inA2 = toPivot(pA[0] - th, pA[1] + dirY * w, pA[2] + dirZ * w);
      const inB2 = toPivot(pB[0] - th, pB[1] + dirY * w, pB[2] + dirZ * w);
      // outer trim face, inner face, inner rubber seal channel
      if (sd > 0) {
        doorB.quad(inA, outA, outB, inB, cRubber, cFrame, cFrame, cRubber);
        doorB.quad(inA2, inA, inB, inB2, cFrame, cRubber, cRubber, cFrame);
        doorB.quad(outA2, inA2, inB2, outB2, cFrame, cFrame, cFrame, cFrame);
      } else {
        doorB.quad(inA, inB, outB, outA, cRubber, cRubber, cFrame, cFrame);
        doorB.quad(inA2, inB2, inB, inA, cFrame, cFrame, cRubber, cRubber);
        doorB.quad(outA2, outB2, inB2, inA2, cFrame, cFrame, cFrame, cFrame);
      }
    };
    const FW = .034, FT = .032;
    // Top arch
    for (let iz = 0; iz < NZ - 1; iz++) {
      const zA = z0 + iz * dz, zB = z0 + (iz + 1) * dz;
      const xA = winX(iz, tY[iz]), xB = winX(iz + 1, tY[iz + 1]);
      emitBar([xA, tY[iz], zA], [xB, tY[iz + 1], zB], -1, 0, FW, FT);
    }
    // Rear window frame pillar (B-pillar edge)
    const rSteps = 5;
    for (let i = 0; i < rSteps; i++) {
      const yA = lerp(wY[0], tY[0], i / rSteps), yB = lerp(wY[0], tY[0], (i + 1) / rSteps);
      emitBar([winX(0, yA), yA, z0], [winX(0, yB), yB, z0], 0, 1, FW * 1.15, FT);
    }
    // Front window frame corner (A-pillar edge)
    for (let i = 0; i < rSteps; i++) {
      const yA = lerp(wY[NZ - 1], tY[NZ - 1], i / rSteps), yB = lerp(wY[NZ - 1], tY[NZ - 1], (i + 1) / rSteps);
      emitBar([winX(NZ - 1, yA), yA, z1], [winX(NZ - 1, yB), yB, z1], 0, -1, FW, FT);
    }
  }

  // ---- 6. Painted door jamb inside the body opening + black rubber seal
  const jOuter = tint(cPaint, .86);
  const jInner = tint(cPaint, .30);
  const J_DEPTH = .105;

  // Sill jamb (bottom)
  {
    const sO = [], sI = [], seal = [];
    for (let iz = 0; iz < NZ; iz++) {
      const z = z0 + iz * dz, y = bY[iz] - .002, sx = paintColX[iz * NY];
      sO.push(toCar(sx - .004, y, z));
      sI.push(toCar(sx - J_DEPTH, y + .004, z));
      seal.push(toCar(sx - J_DEPTH + .006, y + .018, z));
    }
    if (sd > 0) {
      jambB.strip(sI, sO, jInner, jOuter);
      jambB.strip(seal, sI, cRubber, cRubber);
    } else {
      jambB.strip(sO, sI, jOuter, jInner);
      jambB.strip(sI, seal, cRubber, cRubber);
    }
  }

  // Rear pillar (B-pillar) jamb at z0 (uses smooth paintColX / winXAt so there are no zigzags)
  {
    const pO = [], pI = [], seal = [];
    const steps = 10;
    const edgeX = y => y <= wY[0]
      ? paintColX[clamp(round((y - bY[0]) / max(.04, wY[0] - bY[0]) * (NY - 1)), 0, NY - 1)]
      : winXAt(0, y);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, y = lerp(bY[0], tY[0], t);
      const sx = edgeX(y);
      pO.push(toCar(sx - .004, y, z0 - .002));
      pI.push(toCar(sx - J_DEPTH, y, z0 - .002));
      seal.push(toCar(sx - J_DEPTH + .008, y, z0 + .014));
    }
    if (sd > 0) {
      jambB.strip(pO, pI, jOuter, jInner);
      jambB.strip(pI, seal, cRubber, cRubber);
    } else {
      jambB.strip(pI, pO, jInner, jOuter);
      jambB.strip(seal, pI, cRubber, cRubber);
    }
  }

  // Front pillar (A-pillar / hinge) jamb at z1
  {
    const pO = [], pI = [], seal = [];
    const steps = 10;
    const edgeX = y => y <= wY[NZ - 1]
      ? paintColX[(NZ - 1) * NY + clamp(round((y - bY[NZ - 1]) / max(.04, wY[NZ - 1] - bY[NZ - 1]) * (NY - 1)), 0, NY - 1)]
      : winXAt(NZ - 1, y);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, y = lerp(bY[NZ - 1], tY[NZ - 1], t);
      const sx = edgeX(y);
      pO.push(toCar(sx - .004, y, z1 + .002));
      pI.push(toCar(sx - J_DEPTH * .92, y, z1 + .002));
      seal.push(toCar(sx - J_DEPTH * .92 + .008, y, z1 - .014));
    }
    if (sd > 0) {
      jambB.strip(pI, pO, jInner, jOuter);
      jambB.strip(seal, pI, cRubber, cRubber);
    } else {
      jambB.strip(pO, pI, jOuter, jInner);
      jambB.strip(pI, seal, cRubber, cRubber);
    }
  }

  // Top roof-rail jamb along tY(z)
  if (winHeight > .08) {
    const rO = [], rI = [], seal = [];
    for (let iz = 0; iz < NZ; iz++) {
      const z = z0 + iz * dz, y = tY[iz] + .002;
      const sx = wtSmooth[iz];
      rO.push(toCar(sx - .004, y, z));
      rI.push(toCar(sx - J_DEPTH * .85, y, z));
      seal.push(toCar(sx - J_DEPTH * .85 + .008, y - .015, z));
    }
    if (sd > 0) {
      jambB.strip(rO, rI, jOuter, jInner);
      jambB.strip(rI, seal, cRubber, cRubber);
    } else {
      jambB.strip(rI, rO, jInner, jOuter);
      jambB.strip(seal, rI, cRubber, cRubber);
    }
  }

  return {
    innerGeo: doorB.toGeo(),
    chromeGeo: chromeB.toGeo(),
    jambGeo: jambB.toGeo(),
    hingeX,
  };
}

function shape(spec, id, model) {
  const d = spec.driver, side = sign(d.x) || 1, hw = spec.width / 2, tall = spec.height > 2.4;
  const truck = model === 'pickup' || model === 'suv' || spec.height > 1.72;
  const y0 = tall ? max(.55, d.y - .55) : truck ? max(.46, d.y - .18) : max(.34, d.y - .13);
  return {
    side, hw,
    x: hw * .62, seat: max(abs(d.x) + .26, hw * .68),
    y0,
    y1: tall ? d.y + 1.2 : min(spec.height - .08, d.y + .93),
    z0: d.z + (DOORS[model]?.[0] ?? -.14),
    z1: d.z + (DOORS[model]?.[1] ?? .9),
    open: OPEN.has(id),
    two: TWO.has(id),
    door: !OPEN.has(id) && !NODOOR.has(id),
  };
}

// is this mesh drawn with `geo`, or with what a second door left of it?
const rests = (m, geo) => { for (let g = m.geometry; g; g = g.userData.from) if (g === geo) return true; return false; };

function meshes(group, skip) {
  const L = [], inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const walk = o => {
    if (skip.has(o) || !o.visible || o.userData.swung) return;
    if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.renderOrder < 3) {
      L.push([o, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)]);
    }
    for (const c of o.children) walk(c);
  };
  group.updateWorldMatrix(true, true); walk(group); return L;
}

function* cutAll(group, skip, S) {
  const list = meshes(group, skip);
  const candidates = [], box = new THREE.Box3();
  const mats = { trim: null, chrome: null, paint: null };
  let maxPaintVerts = 0;

  for (const [m, mx] of list) {
    const kind = classify(m);
    if (kind === 'trim' && !mats.trim) mats.trim = m.material;
    if (kind === 'chrome' && !mats.chrome) mats.chrome = m.material;
    // Pick the real body paint material from the largest tagged 'paint' mesh (not brake calipers or small badges)
    if (kind === 'paint') {
      const vCnt = m.geometry?.attributes?.position?.count || 0;
      if (m.userData?.k === 'paint' && vCnt > maxPaintVerts) { maxPaintVerts = vCnt; mats.paint = m.material; }
      else if (!mats.paint && vCnt > 500) mats.paint = m.material;
    }
    if (kind === 'skip') continue;
    const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
    box.copy(g.boundingBox).applyMatrix4(mx);
    if ((S.side > 0 ? box.max.x : -box.min.x) < S.x || box.max.y < S.y0 || box.min.y > S.y1 || box.max.z < S.z0 || box.min.z > S.z1) continue;
    candidates.push([m, mx, kind]);
  }
  if (!candidates.length) return { cut: [], mats, extras: null };

  // Sample outer body/glass surface before clipping so interior triangles are never sliced onto the door
  const surf = yield* sampleOuterSurface(candidates, S);

  const found = [];
  for (const [m, mx, kind] of candidates) {
    const g = m.geometry;
    // one shape can be used twice in a car (left and right), so its place is part of the key
    const key = `v4 ${S.side} ${S.y0.toFixed(3)} ${S.z0.toFixed(3)} ${kind} ${mx.elements.map(v => v.toFixed(3))}`;
    let M = cuts.get(g); if (!M) cuts.set(g, M = new Map());
    let c = M.get(key);
    if (!c) M.set(key, c = (yield* clip(g, kind, mx, S, m.material.side === THREE.FrontSide, surf)) || {});
    if (c.door) found.push({ m, mx, whole: g, body: c.body, door: c.door });
  }
  if (!found.length) return { cut: [], mats, extras: null };

  yield;
  // Build (or reuse cached) inner door card, window frame, rubber seals, and painted body jamb
  const paintEntry = found.find(f => classify(f.m) === 'paint') || found[0];
  const paintColor = mats.paint?.color || null;
  const hexKey = paintColor ? paintColor.getHexString() : 'def';
  const eKey = `${hexKey}|${S.side}|${S.y0.toFixed(2)}|${S.z0.toFixed(2)}|${S.z1.toFixed(2)}`;
  let EM = extrasCache.get(paintEntry.whole); if (!EM) extrasCache.set(paintEntry.whole, EM = new Map());
  let extras = EM.get(eKey);
  if (!extras) { extras = buildDoorExtras(found, S, surf, paintColor); EM.set(eKey, extras); }

  return { cut: found, mats, extras };
}

// ---- the same door seen from a seat in first person, where the car's own shape is hidden and a cabin model stands in its place:
// the door card, from beside the seat out and up to the window line, and the mirror on it. Pillars and roof stay
const ALL = { surfAt: () => null };
function* cutCabin(cab, group, skip, S) {
  group.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), box = new THREE.Box3(), list = [], p = new THREE.Vector3(), dx = [], top = [], cut = [], mz = (S.z0 + S.z1) / 2;
  const walk = o => { if (skip.has(o) || !o.visible) return; const t = o.material; if (o.isMesh && !Array.isArray(t) && !t.isShaderMaterial && !t.transparent && o.renderOrder < 3) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const mx = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); box.copy(o.geometry.boundingBox).applyMatrix4(mx); if ((S.side > 0 ? box.max.x : -box.min.x) > S.hw * .6 && box.max.y > S.y0 && box.min.y < S.y1 && box.max.z > S.z0 && box.min.z < S.z1) list.push([o, mx]); } for (const c of o.children) walk(c); }; walk(cab);
  for (const [m, mx] of list) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { if (i % 9000 === 8999) yield; p.fromBufferAttribute(P, i).applyMatrix4(mx); const x = p.x * S.side; if (x > S.hw * .6 && abs(p.z - mz) < .3 && p.y > S.y0 + .2 && p.y < S.y0 + .5) dx.push(x); } }
  if (dx.length < 12) return { cut }; const at = (L, q) => L.sort((a, b) => a - b)[L.length * q | 0], skin = at(dx, .95), x0 = skin - .15;
  // the window line: going up the card, the first height with nothing for 9 cm above it, at three places along the door
  const H = .015, rows = [-.2, 0, .2].map(() => new Uint8Array(80));
  for (const [m, mx] of list) { const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count; for (let f = 0; f < n; f += 3) {
    if (f % 9000 === 8997) yield; let y0 = 9, y1 = -9, z0 = 9, z1 = -9, x = 9; for (let k = 0; k < 3; k++) { p.fromBufferAttribute(P, I ? I.getX(f + k) : f + k).applyMatrix4(mx); y0 = min(y0, p.y); y1 = max(y1, p.y); z0 = min(z0, p.z); z1 = max(z1, p.z); x = min(x, p.x * S.side); }
    if (x > x0) for (let r = 0; r < 3; r++) { const z = mz + (r - 1) * .2; if (z1 > z - .02 && z0 < z + .02) for (let k = max(0, (y0 - S.y0) / H | 0); k <= min(79, (y1 - S.y0) / H | 0); k++) rows[r][k] = 1; } } }
  for (const r of rows) for (let k = 18; k < 74; k++) if (!r.subarray(k, k + 6).some(v => v)) { top.push(S.y0 + k * H); break; }
  const belt = (top.length ? at(top, .5) : S.y0 + .5) + .004, low = { ...S, all: (x, y, z) => x > skin - .11 || z > S.z0 + .5 /* the seat stands there */, x: x0, y1: belt }, high = { ...S, all: () => true, x: skin + .07, y0: belt - .1, y1: belt + .5, z0: S.z1 - .5, z1: S.z1 + .25 };
  for (const [m, mx] of list) {
    const g = m.geometry, key = `cab ${S.side} ${S.y0.toFixed(3)} ${S.z0.toFixed(3)} ${mx.elements.map(v => v.toFixed(3))}`; let M = cuts.get(g), c; if (!M) cuts.set(g, M = new Map());
    if (!(c = M.get(key))) { const a = yield* clip(g, 'paint', mx, low, false, ALL), b = yield* clip(a?.body || g, 'paint', mx, high, false, ALL); M.set(key, c = { body: b?.body || a?.body, doors: [a?.door, b?.door].filter(Boolean) }); }
    c.doors.forEach((door, i) => cut.push({ m, mx, whole: g, body: i ? null : c.body, door }));
  }
  if (!cut.length) return { cut };
  // the card is only a skin with nothing behind it: a dark core fills it, and the posts and the sill frame the opening
  const own = list.filter(([m]) => m.material.vertexColors && !m.material.map && m.geometry.attributes.color), ref = (own.find(([m]) => !m.material.metalness) || own[0])?.[0], mats = { trim: ref?.material }, K = `cab ${S.side} ${S.y0.toFixed(3)} ${S.z0.toFixed(3)}`; let EM = extrasCache.get(cut[0].whole); if (!EM) extrasCache.set(cut[0].whole, EM = new Map()); if (EM.has(K)) return { cut, mats, extras: EM.get(K) };
  const sd = S.side, hx = S.hw * .93, X = dx[dx.length * .99 | 0] + .008, dark = [.012, .012, .014], door = new Builder(), jamb = new Builder(), Y0 = S.y0 + .01, Y1 = belt - .012, box8 = (B, x, X, y, Y, z, Z) => { const q = (a, b, c, d) => sd > 0 ? B.quad(a, b, c, d, dark) : B.quad(d, c, b, a, dark), P = (i, j, k) => [sd * (i ? X : x), j ? Y : y, k ? Z : z];
    q(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0)); q(P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)); q(P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), P(1, 0, 0)); q(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)); q(P(0, 1, 0), P(0, 1, 1), P(1, 1, 1), P(1, 1, 0)); q(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)); };
  box8(door, X - hx, X + .04 - hx, Y0, Y1, S.z0 + .01 - S.z1, -.01); box8(jamb, x0, hx, Y0, Y1, S.z1 + .004, S.z1 + .03); box8(jamb, x0 + .06, hx, Y0, Y1, S.z0 - .03, S.z0 - .004); box8(jamb, x0, hx, S.y0 - .03, S.y0, S.z0, S.z1);
  // colours in as many parts as the cabin's own have: any other number is a new shader, built while the picture waits
  const geo = B => { const g = B.toGeo(), n = g.attributes.position.count, s = ref?.geometry.attributes.color.itemSize || 3, c = new Float32Array(n * s).fill(1); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * s + k] = dark[k]; g.setAttribute('color', new THREE.BufferAttribute(c, s)); return g; };
  const extras = { innerGeo: geo(door), jambGeo: geo(jamb), hingeX: hx }; EM.set(K, extras); return { cut, mats, extras };
}

// ---- door swing angle (radians). Getting in: a slow start (it weighs something), a soft stop with a small rebound, drawn
// half shut by the hand while its owner sits down, then pulled to with a quick last part. Getting out is the same turned round.
const HALF = 40 * PI / 180;
function doorSwingAngle(a, p) {
  if (!a.S.door) return 0;
  const half = MAX_OPEN - (MAX_OPEN - HALF) * sm(.68, .8, p);
  if (p > .8) { const v = clamp((p - .8) / .155, 0, 1); return HALF * (a.out ? 1 - sm(0, 1, v) : 1 - pow(v, 2.2)); }
  if (p >= .36 || a.keep || a.held) return half;
  const u = clamp((p - .1) / .26, 0, 1);
  if (a.out) return MAX_OPEN * (1 - pow(1 - u, 2.2)); // pushed shut from outside
  return MAX_OPEN * sm(0, 1, pow(u, 1.15)) + (u > .8 ? sin((u - .8) / .2 * PI) * REBOUND : 0);
}

// ---- the person
const W = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector3()), Q = [new THREE.Quaternion(), new THREE.Quaternion()];

// laid over the clips while the avatar's state is 'car': duck, then hands and feet onto real places
export function carPose(av, c) {
  const B = av.bones, R = av.root;
  if (c.duck > .01) { applyCharEuler(B.get('Bip01_Spine1'), R, .42 * c.duck, 0, 0); applyCharEuler(B.get('Bip01_Spine2'), R, .25 * c.duck, 0, 0); applyCharEuler(B.get('Bip01_Head'), R, .1 * c.duck, 0, 0); }
  if (c.wheel > .01) { const w = c.wheel; for (const [s, k] of [['L', 1], ['R', -1]]) { applyCharEuler(B.get(`Bip01_${s}_UpperArm`), R, -.52 * w, .14 * k * w, .12 * k * w); applyCharEuler(B.get(`Bip01_${s}_Forearm`), R, -.45 * w, -.25 * k * w, 0); } }
  if (c.roll) { applyCharEuler(B.get('Bip01_Spine'), R, 0, 0, c.roll * .5); applyCharEuler(B.get('Bip01_Spine1'), R, 0, 0, c.roll * .5); applyCharEuler(B.get('Bip01_Head'), R, 0, 0, -c.roll * .4); }
  if (c.back) { applyCharEuler(B.get('Bip01_Spine1'), R, -c.back, 0, 0); }
  if (c.look) { applyCharEuler(B.get('Bip01_Neck'), R, 0, c.look * .4, 0); applyCharEuler(B.get('Bip01_Head'), R, 0, c.look * .5, 0); }
  R.updateWorldMatrix(true, true); R.getWorldQuaternion(Q[0]);
  for (const [s, i, k] of [['L', 0, 1], ['R', 1, -1]]) {
    const h = B.get(`Bip01_${s}_Hand`), f = B.get(`Bip01_${s}_Foot`);
    if (h && c.hw[i] > .01) { h.getWorldPosition(W[0]).lerp(c.hand[i], c.hw[i]); av.ik(s, W[0], W[1].set(k * .7, -1, -.4).applyQuaternion(Q[0])); }
    if (f && c.fw[i] > .01) { f.getWorldQuaternion(Q[1]); f.getWorldPosition(W[2]).lerp(c.foot[i], c.fw[i]); av.ik(s, W[2], W[3].set(k * .15, c.knee || .2, 1).applyQuaternion(Q[0]), 1); const inv = f.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); f.quaternion.copy(inv.multiply(Q[1])); }
  }
}

export class CarEntry {
  constructor(G) { this.G = G; this.late = []; this.list = []; this.job = null; this.ready = null; this.nearT = 0; }
  has(person) { return this.list.some(a => a.person === person); }
  get mine() { const G = this.G; return this.list.find(a => a.person === G.me) || null; }

  // person: the createCharacter object; its group is already a child of car.v.group, and stays one meanwhile
  start(car, person, out, from, fromYaw) {
    const old = this.list.find(a => a.person === person), was = { x: person.group.position.x, z: person.group.position.z, yaw: person.group.rotation.y }; this.stop(person);
    const spec = car.spec || car.v.spec, S = shape(spec, car.id || car.v.spec.id, car.v.real?.name || car.id || car.v.spec.id), g = person.group, d = car.place || spec.driver, group = car.v.group;
    const a = { car, person, group, g, S, d, out, p: out ? 1 : 0, walk: 0, walkT: 0, t: 0, age: 0, hold: 0, quick: false, cut: null, mats: null, extras: null, gen: null, pivot: null, jamb: null, need: 0, tries: 0, pose: { sit: 0, duck: 0, wheel: 0, look: 0, speed: 0, hw: [0, 0], fw: [0, 0], hand: [new THREE.Vector3(), new THREE.Vector3()], foot: [new THREE.Vector3(), new THREE.Vector3()] } };
    a.stand = { x: S.side * (S.hw + (S.door ? .46 : .36)), z: S.two ? d.z : S.z0 - .05, yaw: S.two ? 0 : -S.side * (S.door ? 1.1 : .75) };
    const G = this.G, me = person === G.me, P = G.player; a.time = S.door ? 2.4 : 1.7; a.rush = me ? !!(G.keys.ShiftLeft || G.keys.ShiftRight || G.pad?.dash || hypot(P.vx, P.vz) > 4.2 || G.police?.stars > 0) : false;
    if (!out) {
      group.updateWorldMatrix(true, false); const l = group.worldToLocal(new THREE.Vector3(from.x, group.position.y, from.z));
      a.from = { x: l.x, z: l.z, yaw: fromYaw - group.rotation.y }; a.way = [[l.x, l.z]];
      if (l.x * S.side < S.hw * .5) { const e = spec.length / 2 + .4, w = S.side * (S.hw + .45), len = k => abs(l.z - k * e) + abs(a.stand.z - k * e), k = len(1) < len(-1) ? 1 : -1; if (abs(l.z) < e) a.way.push([min(-S.hw - .4, l.x * S.side) * S.side, k * e]); a.way.push([w, k * e]); } // round the end, not through the car
      a.way.push([a.stand.x, a.stand.z]); a.len = 0; for (let i = 1; i < a.way.length; i++) a.len += hypot(a.way[i][0] - a.way[i - 1][0], a.way[i][1] - a.way[i - 1][1]); a.walkT = clamp(a.len / clamp(a.len / 1.3, a.rush ? 4 : 1.9, 4.6), .15, 2.4);
    } else {
      a.walkT = .45;
      if (old && !old.out) { // changed their mind half way: back out from where they are
        a.p = old.walk < 1 ? 0 : old.p; if (old.walk < 1) a.stand = was;
      }
    }
    if (S.door) a.need = 2; // the next frame: by then the first-person cabin has given the car its own body back
    this.list.push(a); this.place(a, 0);
    return a;
  }

  stop(person) { const i = this.list.findIndex(a => a.person === person); if (i < 0) return; const [a] = this.list.splice(i, 1); this.end(a); }
  end(a) { this.restore(a); if (a.out) this.stepOut(a); else if (a.g.parent === a.group) { a.g.position.set(a.d.x, a.d.y, a.d.z); a.g.rotation.set(0, 0, 0); } }

  restore(a) {
    if (a.pivot && this.under(a)) { a.pivot.rotation.y = 0; this.late.push({ pivot: a.pivot, jamb: a.jamb, cut: a.cut }); a.pivot = a.jamb = null; } // the door across the car was cut after this one and is still open: this one stays, shut, until then
    if (a.pivot) {
      for (const c of a.cut) { if (!c.body) continue; if (c.m.geometry === c.body) c.m.geometry = c.whole; c.m.userData.whole = c.whole.userData.from || null; }
      a.pivot.removeFromParent(); a.pivot = null;
    }
    if (a.jamb) { a.jamb.removeFromParent(); a.jamb = null; }
    a.gen = null; a.cut = null; a.extras = null; a.mats = null; const i = this.late.findIndex(l => !this.under(l)); if (i >= 0) this.restore(this.late.splice(i, 1)[0]);
  }
  under(a) { return a.cut.some(c => c.body && c.m.geometry !== c.body && rests(c.m, c.body)); }
  stepOut(a) {
    const G = this.G, to = a.person === G.me ? (!G.player.car && G.player) : a.to; if (!to) return;
    G.scene.add(a.g); a.g.position.set(to.x, to.y || 0, to.z); a.g.rotation.set(0, to.yaw, 0);
  }
  // the car may change its shape meanwhile (a sharper model loads, a dent): then the cut no longer fits
  fits(a) { return a.cut.every(c => { if (!c.body) return true; if (a.pivot ? !rests(c.m, c.body) : c.m.geometry !== c.whole) return false; let o = c.m; while (o && o !== a.group) o = o.parent; return !!o; }); }
  // the cabin model the player looks out of, if it stands in for this very car; false: one whose doors cannot be cut
  cabin(group) { const k = this.G.cockpit, it = k?._on && !k._parked && k._car?.v?.group === group && k._int; return it ? it.kind === 'cab' && !it.rear?.visible && it.group : null; }
  cutting(a) {
    const cab = a.S.door ? this.cabin(a.group) : null; if (a.cab !== cab) { if (a.cab !== undefined && !a.after) { this.restore(a); a.need = 1; } a.cab = cab; } // the player changed the view meanwhile
    if (a.cut && !this.fits(a)) { this.restore(a); a.need = a.tries++ < 3 ? 1 : 0; }
    // one cut at a time at one door: a second one would take the hole of the first for the car's real shape. The door across
    // the car is cut from what the first has left, once that one swings
    if (a.need && !this.list.some(b => b !== a && b.group === a.group && (b === a.after || (b.S.side === a.S.side ? b.pivot || b.gen : b.gen || (b.need || b.cut) && !b.pivot && b.p > .1 && b.p < .99))) && !--a.need) { const skip = new Set(this.list.map(b => b.g)); a.gen = cab ? cutCabin(cab, a.group, skip, a.S) : cab === null ? cutAll(a.group, skip, a.S) : null; }
    if (a.gen) {
      const r = this.work(a.gen, 3);
      if (r.done) {
        a.gen = null;
        const res = r.value;
        a.cut = res?.cut?.length ? res.cut : null;
        a.mats = res?.mats || null;
        a.extras = res?.extras || null;
        this.ready = null;
        if (a.cut && !this.fits(a)) { a.cut = null; a.extras = null; a.mats = null; a.need = a.tries++ < 3 ? 1 : 0; }
      }
    }
  }
  // somebody is pulled out: they climb out first and leave the door open, then the player gets in
  pull(car, ped, mine) {
    const a = this.start(car, ped.c, true); a.to = ped; a.keep = true; mine.after = a;
    mine.stand.x = mine.S.side * (mine.S.hw + .5); mine.stand.z = mine.S.z0 - .5; a.stand.x = a.S.side * (a.S.hw + 1.3); a.stand.z = a.d.z - .02; a.stand.yaw = a.S.side * 1.3;
    mine.way[mine.way.length - 1] = [mine.stand.x, mine.stand.z];
  }

  swing(a) {
    const hingeX = a.extras?.hingeX ?? (a.S.hw * .93);
    a.pivot = new THREE.Group(); a.pivot.name = 'door'; a.pivot.userData.swung = 1; a.pivot.position.set(a.S.side * hingeX, 0, a.S.z1); a.group.add(a.pivot);
    for (const c of a.cut) {
      const m = new THREE.Mesh(c.door, c.m.material); m.castShadow = c.m.castShadow; m.receiveShadow = c.m.receiveShadow; m.renderOrder = c.m.renderOrder; m.customDepthMaterial = c.m.customDepthMaterial;
      m.matrixAutoUpdate = false; m.matrix.copy(c.mx).premultiply(Q4.makeTranslation(-a.pivot.position.x, 0, -a.pivot.position.z));
      m.userData.real = 1; a.pivot.add(m); if (c.body) c.m.userData.whole = c.whole.userData.from || c.whole; if (c.body) c.m.geometry = c.body;
    }
    // Add solid inner door card, window frame, rubber seals (reusing car's existing materials -> zero new shaders)
    const ex = a.extras;
    if (ex) {
      const trimMat = a.mats?.trim || FALLBACK_TRIM;
      const chromeMat = a.mats?.chrome || trimMat;
      if (ex.innerGeo) {
        const im = new THREE.Mesh(ex.innerGeo, trimMat);
        im.castShadow = true; im.receiveShadow = true; im.userData.real = 1;
        a.pivot.add(im);
      }
      if (ex.chromeGeo) {
        const cm = new THREE.Mesh(ex.chromeGeo, chromeMat);
        cm.castShadow = false; cm.receiveShadow = true; cm.userData.real = 1;
        a.pivot.add(cm);
      }
      if (ex.jambGeo) {
        const jm = new THREE.Mesh(ex.jambGeo, trimMat);
        jm.name = 'door-jamb'; jm.userData.swung = 1; jm.castShadow = false; jm.receiveShadow = true; jm.userData.real = 1;
        a.jamb = jm; a.group.add(jm);
      }
    }
  }

  // somebody else's door and body need room: whoever stands in the way is moved aside, never swept through
  room(a, dt) {
    const G = this.G, P = G.player, S = a.S; if (P.car || P.ride || P.rag || G.inside || P.y > .6 || !S.door) return; const l = a.group.worldToLocal(W[6].set(P.x, a.group.position.y, P.z)), x0 = l.x, z0 = l.z; if (abs(x0) > S.hw + 2.4 || abs(z0 - S.z0) > 3) return;
    const R = .5, away = (x, z, d) => { const q = hypot(l.x - x, l.z - z) || 1e-3; if (q < d) { l.x += (l.x - x) / q * (d - q); l.z += (l.z - z) / q * (d - q); } };
    if (a.pivot) { const hx = S.side * (a.extras?.hingeX ?? S.hw * .93), L = S.z1 - S.z0, now = abs(a.pivot.rotation.y), th = now > .02 ? min(MAX_OPEN, now + (a.p < .4 && !a.out || a.p > .75 && a.out ? .35 : 0)) : 0, u = (l.x - hx) * S.side, w = S.z1 - l.z, r = hypot(u, w), f = atan2(u, w);
      if (th > 0) { if (f > -.2 && f < th && r < L + R) { const over = r * sin(th - f) + R; if (over < L + R - r) { l.x += S.side * cos(th) * over; l.z += sin(th) * over; } else { l.x += S.side * u / r * (L + R - r); l.z -= w / r * (L + R - r); } } else { const k = clamp(u * sin(th) + w * cos(th), 0, L); away(hx + S.side * sin(th) * k, S.z1 - cos(th) * k, R); } } }
    if (abs(a.g.position.x) > S.hw - .1) away(a.g.position.x, a.g.position.z, .6);
    const dx = l.x - x0, dz = l.z - z0, d = hypot(dx, dz); if (d < 1e-4) return; const k = min(1, 3 * dt / d); a.group.localToWorld(l.set(x0 + dx * k, 0, z0 + dz * k)); P.x = l.x; P.z = l.z; G.walls?.push(P, .3);
  }

  // a car close enough to get into has its door cut ahead of time, a little each frame
  prepare(car) {
    if (!car || this.ready === car || this.job?.car === car) return;
    const spec = car.spec, S = shape(spec, car.id, car.v.real?.name || car.id); this.job = S.door ? { car, gen: cutAll(car.v.group, new Set([this.G.me.group]), S) } : null; this.ready = car;
  }
  work(gen, ms) { const t = performance.now(); for (;;) { const r = gen.next(); if (r.done) return r; if (performance.now() - t > ms) return r; } }

  update(dt) {
    const G = this.G, P = G.player;
    if (!this.list.length) {
      if (this.job) { if (this.work(this.job.gen, 2).done) this.job = null; }
      else if ((this.nearT -= dt) < 0) { this.nearT = .3; if (!P.car && !G.inside) { const c = G.nearCar(); if (c) this.prepare(c); else this.ready = null; } }
      return;
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i], me = a.person === G.me;
      // anything that takes the player elsewhere ends it at once
      if (a.g.parent !== a.group) { this.restore(a); this.list.splice(i, 1); continue; }
      if (me && (G.inside || P.rag || G.dying || (a.out ? P.car || P.ride || hypot(P.x - a.px, P.z - a.pz) > .6 : a.ride ? P.ride !== a.ride || P.seat : P.car !== a.car))
        || a.rider && abs(a.car.speed || 0) > (a.out ? 1.5 : 6)) { // or the driver sets off
        this.end(a); this.list.splice(i, 1); continue; }
      if (me && !a.quick) { const k = G.keys, [x, y] = G.axes(0); if (k.ShiftLeft || k.ShiftRight || G.pad?.dash || 0) a.rush = true; a.push = abs(x) > .3 || abs(y) > .3 ? (a.push || 0) + dt : 0; if (a.push > .5) a.quick = true; }
      this.cutting(a); if ((a.age += dt) > 12) a.done = true; // whatever happens, nobody is stuck in a doorway
      this.advance(a, dt * ((me || a.rider) && a.car.speed > 3 ? 2.4 : a.rush || a.keep || a.after ? 1.7 : a.quick ? 1.3 : 1));
      if (a.done) {
        const next = this.list.find(b => b.after === a);
        if (next) {
          next.after = null;
          if (a.pivot) {
            next.pivot = a.pivot; next.jamb = a.jamb; next.cut = a.cut; next.mats = a.mats; next.extras = a.extras;
            next.gen = null; next.need = 0; next.p = .12; next.held = true; next.walk = 1;
            a.pivot = null; a.jamb = null; a.cut = null; a.mats = null; a.extras = null;
          }
        }
        this.end(a); this.list.splice(i, 1); continue;
      }
      this.place(a, dt); if (!me && !this.mine) this.room(a, dt);
    }
  }

  advance(a, dt) {
    a.t += dt; if (a.done) return;
    // the door does not move before it is cut out
    if (a.S.door && !a.cut && (a.need || a.gen) && a.hold < .5 && (a.out ? a.p > .97 : a.p >= .1 && !a.after)) { a.hold += dt; return; }
    // a driver who is thrown out is on their own feet at once, where the car is now: it may still be rolling
    if (a.to && a.keep && a.p <= 0) { const w = a.group.localToWorld(W[4].set(a.stand.x, 0, a.stand.z)); a.to.x = w.x; a.to.z = w.z; a.to.yaw = a.group.rotation.y + a.stand.yaw; a.done = true; return; }
    if (!a.out) { if (a.walk < 1) a.walk = min(1, a.walk + dt / a.walkT); else if (!(a.after && this.list.includes(a.after))) a.p = min(1, a.p + dt / a.time); a.done = a.p >= 1; }
    else { if (a.p > 0) a.p = max(0, a.p - dt / (a.time * .94)); else a.walk = min(1, a.walk + dt / a.walkT); a.done = a.walk >= 1; }
  }

  // the walk up to the door, round the end of the car if need be: where, facing which way, how fast
  stroll(a) {
    const f = a.from, s0 = a.stand, w = a.way, u = lerp(a.walk, sm(0, 1, a.walk), .7) * a.len; let l = 0, i = 1; while (i < w.length - 1 && l + hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]) < u) { l += hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); i++; }
    const dx = w[i][0] - w[i - 1][0], dz = w[i][1] - w[i - 1][1], L = hypot(dx, dz) || 1, k = clamp((u - l) / L, 0, 1), head = a.len > .3 ? atan2(dx, dz) : s0.yaw; a.head = a.head === undefined ? f.yaw : turn(a.head, head, .16);
    return [w[i - 1][0] + dx * k, w[i - 1][1] + dz * k, turn(a.head, s0.yaw, sm(.7, 1, a.walk)), a.len / a.walkT * (.3 + .7 * min(1.5, 6 * a.walk * (1 - a.walk)))];
  }

  // A car with a door, step by step: hand to the handle, a step back as the door comes, round its edge, the inner leg over
  // the sill, hips in and down under the roof, the outer leg after them, and the hand on the door brings it shut.
  // While they stand and step, the feet are held to the ground as in any walk; from the sill on, each foot has its own path.
  steps(a, dt, ang) {
    const { S, d, g, pose: c, stand: s0 } = a, p = a.p, sd = S.side, dx = abs(d.x), I = sd > 0 ? 1 : 0, O = 1 - I, G = this.G;
    const back = { x: s0.x + sd * .06, z: s0.z - .12, yaw: -sd * .75 }, gap = { x: sd * (S.hw + .22), z: min(d.z + .1, S.z1 - (S.z1 - S.z0) * cos(MAX_OPEN) - .24), yaw: sd * .1 }, b = sm(.12, .3, p), r = sm(.3, .47, p), h = sm(.5, .76, p), sit = sm(.52, .78, p);
    let x = lerp(lerp(s0.x, back.x, b), gap.x, r), z = lerp(lerp(s0.z, back.z, b), gap.z, r), yaw = turn(turn(s0.yaw, back.yaw, b), gap.yaw, r), walk = false;
    if (a.walk < 1 && !a.out) { [x, z, yaw] = this.stroll(a); walk = true; }
    else if (a.out && p <= 0) { // the step away, to where the game has put the player
      const P = a.person === G.me ? G.player : a.to;
      if (P) { const w = a.group.worldToLocal(W[4].set(P.x, a.group.position.y, P.z)), u = sm(0, 1, a.walk); if (!a.timed) { a.timed = 1; a.walkT = clamp(hypot(w.x - s0.x, w.z - s0.z) / 1.4, a.walkT, 1.4); } x = lerp(s0.x, w.x, u); z = lerp(s0.z, w.z, u); yaw = turn(s0.yaw, P.yaw - a.group.rotation.y, u); }
    }
    x = lerp(x, d.x, h); z = lerp(z, d.z, h); yaw = turn(yaw, 0, h); const lift = sin(PI * sm(.5, .8, p)), y = d.y * sit; z += .05 * lift; // the hips clear the sill and the pillar behind the door
    if (dt > 0 && a.lx !== undefined) { const v = hypot(x - a.lx, z - a.lz) / dt; a.v = lerp(a.v || 0, v, min(1, dt * 14)); } a.lx = x; a.lz = z;
    const feet = p < .45; c.plant = feet; c.sit = sit; c.two = false; c.speed = feet ? a.v || 0 : 0;
    g.position.set(x, y, z); g.rotation.set(0, yaw, 0); g.updateWorldMatrix(true, false);
    const under = sm(.5, .64, p) * (1 - sm(.74, .88, p)); c.duck = under * (S.y1 - d.y < 1.05 ? 1 : .6); c.roll = -sd * .42 * under; c.back = .14 * sm(.1, .2, p) * (1 - sm(.24, .34, p)) - .1 * sm(0, .08, p) * (1 - sm(.1, .16, p));
    c.wheel = a.rider ? 0 : sm(.92, 1, p); c.look = a.out ? sin(PI * 2 * sm(0, .5, 1 - p)) * (p > .5 ? .9 : 0) : 0; c.knee = lerp(.2, 1.1, sm(.45, .6, p));

    // hands: the near one on the outer handle, the far one on the door's edge and then its pull, both moving with the door
    const px = sd * (a.extras?.hingeX ?? (S.hw * .93)), th = -sd * ang, on = (q, X, Y, Z) => { const rx = X - px, rz = Z - S.z1; a.group.localToWorld(q.set(px + rx * cos(th) + rz * sin(th), Y, S.z1 - rx * sin(th) + rz * cos(th))); };
    c.hw[0] = c.hw[1] = 0; if (!walk && !(a.out && p <= 0)) {
      on(c.hand[I], sd * (S.hw + .05), min(d.y + .42, 1.5), S.z0 + .14); c.hw[I] = a.held || a.keep ? 0 : sm(0, .09, p) * (1 - sm(.27, .36, p));
      const pull = sm(.6, .78, p); on(c.hand[O], sd * (S.hw - lerp(.02, .13, pull)), lerp(min(d.y + .56, 1.3), d.y + .3, pull), lerp(S.z0 + .16, S.z0 + .36, pull)); c.hw[O] = sm(.36, .46, p) * (1 - sm(.94, .99, p));
    }
    // feet: from where they stood, up and over the sill, down to the floor in front of the seat
    c.fw[0] = c.fw[1] = 0; if (feet) { if (a.out && a.stood) for (const i of [0, 1]) { c.foot[i].set(...a.stood[i]); a.group.localToWorld(c.foot[i]); c.fw[i] = 1; } a.stood = null; } // one frame more: the walk takes the feet over where they stand
    else {
      const sole = max(.27, d.y - .04) + .125, top = max(S.y0 + .26, sole + .03);
      if (!a.stood) { a.stood = [0, 1].map(i => [gap.x + (i ? -.1 : .1), .09, gap.z]); if (!a.out && a.person._avatar) for (const [i, s] of [[0, 'L'], [1, 'R']]) { const f = a.person._avatar.bones.get(`Bip01_${s}_Foot`); if (f) { a.group.worldToLocal(f.getWorldPosition(W[5])); a.stood[i] = [W[5].x, W[5].y, W[5].z]; } } }
      for (const [i, t0, t1] of [[I, .45, .61], [O, .61, .77]]) {
        const u = clamp((p - t0) / (t1 - t0), 0, 1), q = a.stood[i], deep = sm(.62, .9, p), fx = sd * (i === I ? lerp(dx + .1, dx - .12, deep) : dx + .12), fz = d.z + (i === I ? lerp(.4, .7, deep) : lerp(.45, .7, deep)), over = sm(.2, .85, u);
        c.foot[i].set(lerp(q[0], fx, over), u < .45 ? lerp(q[1], top, sm(0, .45, u)) : lerp(top, sole, sm(.6, 1, u)), lerp(q[2], fz, sm(.1, .95, u))); a.group.localToWorld(c.foot[i]); c.fw[i] = 1;
      }
    }
    a.person.update(dt || .016, { speed: c.speed, state: 'car', car: c }, a.g);
  }

  place(a, dt) {
    const { S, d, g, pose: c, stand: s0 } = a, p = a.p, sd = S.side;
    if (a.cut && !a.pivot && p > (a.keep ? 0 : .1) && p < .955) this.swing(a);
    const doorAng = doorSwingAngle(a, p);
    const doorNorm = doorAng / MAX_OPEN;
    if (a.pivot) a.pivot.rotation.y = -sd * doorAng;
    if (doorNorm > .05 && !a.opened) { a.opened = 1; this.G.sfx('door', a.car); }
    if (!a.keep && doorNorm < .03 && a.opened === 1 && (a.out ? p < .2 : p > .93)) { a.opened = 2; this.G.sfx('door', a.car); }

    // where the hips are: beside the door, in the gap by the sill, then on the seat
    if (S.door) return this.steps(a, dt, doorAng);
    const in1 = sm(.36, .62, p), sit = sm(.52, .84, p), x1 = sd * max(abs(d.x) + .34, S.hw - (S.two ? .25 : .06));
    let x = lerp(s0.x, x1, in1), z = lerp(s0.z, d.z + .14, in1), yaw = turn(s0.yaw, 0, sm(.32, .58, p));
    x = lerp(x, d.x, sit); z = lerp(z, d.z, sit);
    let y = lerp(0, d.y, sit), speed = 0;
    if (a.walk < 1 && !a.out) { // the walk up to the door
      [x, z, yaw, speed] = this.stroll(a);
    } else if (a.out && a.p <= 0) { // the step away, to where the game has put the player
      const G = this.G, P = a.person === G.me ? G.player : a.to;
      if (P) {
        const w = a.group.worldToLocal(W[4].set(P.x, a.group.position.y, P.z)), u = sm(0, 1, a.walk), end = P.yaw - a.group.rotation.y;
        if (!a.timed) { a.timed = 1; a.walkT = clamp(hypot(w.x - s0.x, w.z - s0.z) / 1.5, a.walkT, 1.4); } x = lerp(s0.x, w.x, u); z = lerp(s0.z, w.z, u); yaw = turn(s0.yaw, end, u); speed = hypot(w.x - s0.x, w.z - s0.z) / a.walkT;
      }
    }
    g.position.set(x, y, z); g.rotation.set(0, yaw, 0); g.updateWorldMatrix(true, false);
    c.sit = sit; c.two = S.two || S.open; c.speed = speed; c.duck = sin(PI * sm(.34, .86, p)) * (S.open ? .35 : 1); c.wheel = a.rider ? 0 : sm(.86, 1, p); c.look = a.out ? sin(PI * 2 * sm(0, .5, 1 - p)) * (p > .5 ? .9 : 0) : 0;

    // hands: to the handle and with the door as it moves (uses exact same doorAng & hingeX as pivot)
    const near = sd > 0 ? 1 : 0, far = 1 - near, hx = sd * (S.hw + .04), hy = min(d.y + .42, 1.5), hz = S.z0 + .14;
    c.hw[0] = c.hw[1] = c.fw[0] = c.fw[1] = 0;
    if (S.door) {
      const reach = sm(.0, .12, p) * (1 - sm(.36, .46, p)), shut = sm(.72, .82, p) * (1 - sm(.92, .99, p)), h = c.hand[near];
      const ang = -sd * doorAng, px = sd * (a.extras?.hingeX ?? (S.hw * .93)), rx = hx - px - (shut > 0 ? sd * .14 : 0), rz = hz - S.z1;
      h.set(px + rx * cos(ang) + rz * sin(ang), hy, S.z1 - rx * sin(ang) + rz * cos(ang));
      a.group.localToWorld(h); c.hw[near] = max(reach, shut);
    } else if (!S.two) { const h = c.hand[near].set(sd * (S.hw - .05), d.y + .7, d.z + .3); a.group.localToWorld(h); c.hw[near] = sm(.2, .36, p) * (1 - sm(.62, .78, p)); }
    else { for (const [i, k] of [[0, 1], [1, -1]]) { const bars = a.group.userData.bars; const h = c.hand[i].set(bars ? bars[0] * k : .3 * k, bars ? bars[1] : 1.05, bars ? bars[2] : d.z + .55); a.group.localToWorld(h); c.hw[i] = sm(.1, .3, p) * (1 - sm(.92, 1, p)); } }
    // the leg that goes in first; on two wheels, the far leg swings over the saddle
    const u = sm(.36, .66, p), lift = sin(PI * u);
    if (S.two) { const over = sd > 0 ? 1 : 0; const t = c.foot[over].set(lerp(x, -sd * .26, u), lerp(.1, .35, u) + lift * .95, d.z - .45 * lift + .25 * u); a.group.localToWorld(t); c.fw[over] = sm(.3, .4, p) * (1 - sm(.7, .85, p)); }
    else {
      const t = c.foot[near].set(lerp(sd * (S.hw + .2), d.x + sd * .06, u), lerp(.09, max(.3, d.y - .22), u) + lift * .24, lerp(d.z, d.z + .34, u));
      a.group.localToWorld(t); c.fw[near] = sm(.36, .46, p) * (1 - sm(.74, .86, p));
      const t2 = c.foot[far].set(lerp(sd * (S.hw + .24), d.x - sd * .12, sm(.66, .86, p)), lerp(.09, max(.3, d.y - .22), sm(.66, .82, p)) + sin(PI * sm(.66, .86, p)) * .2, d.z + lerp(-.05, .32, sm(.66, .86, p)));
      a.group.localToWorld(t2); c.fw[far] = sm(.5, .62, p) * (1 - sm(.84, .94, p));
    }
    if (a.walk < 1 && !a.out) c.hw[0] = c.hw[1] = c.fw[0] = c.fw[1] = 0;
    if (a.out && a.p <= 0) c.hw[0] = c.hw[1] = c.fw[0] = c.fw[1] = 0;
    a.person.update(dt || .016, { speed, state: 'car', car: c }, a.g);
  }
}

const Q4 = new THREE.Matrix4();
const FALLBACK_TRIM = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .08, roughness: .6, side: THREE.DoubleSide });
