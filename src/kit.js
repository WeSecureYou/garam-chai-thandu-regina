// Baked 3D street kit: Mangal Bazaar stalls, overhead lanterns & bunting, wall clutter, and downtown alley detail.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LEAN, leanGeo, leanTex, leanLoad } from './lean.js';
import { hash, sampleEdge, pip, TILE } from './world.js';
import { keyOf } from './landmarks.js';
import { inYard, yardsOn } from './freight.js';

const unpack = g => { for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; if (!a || a.array instanceof Float32Array) continue; const n = a.itemSize, f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, n)); } };
const CELL = 40, HI_R = 28, LO_R = LEAN ? 60 : 140, TRI_MAX = LEAN ? 25000 : 350000;
const CAPS = {
  food_cart: [16, 48], tea_stall: [16, 48], veg_stand: [16, 48], cloth_stall: [16, 48], handcart: [12, 40],
  menu_board: [20, 64], stools_table: [20, 64], crate_stack: [24, 96], box_pile: [24, 96], rubbish_bin: [24, 96],
  gas_cylinders: [20, 64], sacks: [20, 64], flower_pots: [20, 64], elec_box: [20, 80],
  awning_striped: [24, 96], awning_tarp: [24, 96], wall_ac: [36, 160], balcony: [28, 120],
  clothes_line: [24, 96], sat_dish: [32, 140], wall_pipes: [28, 120], water_tank: [24, 120],
  scaffold: [16, 48], lantern: [90, 240], lantern_o: [90, 240], lantern_y: [90, 240],
  cable: [700, 900], bulb: [320, 500], flags: [260, 420],
};
const VENDOR_AT = ['food_cart', 'tea_stall', 'veg_stand', 'cloth_stall', 'handcart'], VENDORS = LEAN ? 1 : 3;
const M4 = new THREE.Matrix4(), ID4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
const STALL_IDS = ['food_cart', 'tea_stall', 'veg_stand', 'cloth_stall', 'handcart', 'food_cart', 'veg_stand', 'cloth_stall'];
const ACC_IDS = ['menu_board', 'stools_table', 'crate_stack', 'sacks', 'gas_cylinders', 'rubbish_bin', 'flower_pots', 'box_pile'];
const DT_GROUND = ['elec_box', 'rubbish_bin', 'box_pile', 'crate_stack', 'sacks', 'flower_pots'];
const AVOID_PROPS = new Set(['elm', 'spruce', 'streetlight', 'bench', 'hydrant', 'garbagebin', 'busstop', 'cafe', 'planter', 'tub', 'aBoard', 'bikeRack', 'mailbox', 'newsbox', 'elecBox', 'barricade', 'utilPole', 'dumpster']);
const NO_SHADOW = new Set(['bulb', 'cable', 'flags', 'lantern', 'lantern_o', 'lantern_y', 'menu_board', 'flower_pots', 'elec_box', 'wall_ac', 'wall_pipes', 'sat_dish', 'clothes_line', 'gas_cylinders']);

export class Kit {
  constructor(G) {
    this.G = G;
    this.group = new THREE.Group();
    this.group.userData.still = true;
    G.scene.add(this.group);
    this.places = [];
    this.grid = new Map();
    this.lights = [];
    this.models = {};
    this.glowMats = [];
    this.vendors = new Map();
    this.checkedTiles = new Set();
    this.t = 0;
    this.dirty = false;
    this.ready = false;
    this.buildPlaces();
    setTimeout(() => this.load(), 0);
  }

  addPlace(id, x, y, z, ry, sx = 1, sy = 1, sz = 1, ground = false, wall = null) {
    const p = { id, x, y, z, ry, sx, sy, sz, ground, wall, blocked: false, tk: Math.floor(x / TILE) + ',' + Math.floor(z / TILE) };
    this.places.push(p);
    const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
    let a = this.grid.get(k);
    if (!a) this.grid.set(k, a = []);
    a.push(p);
    return p;
  }

  buildPlaces() {
    const G = this.G, M = G.M, cw = M.places.cornwall || { x: 74.4, z: -260.5 };
    // Gather crossings (intersections deg >= 3 + marked pedestrian crossings)
    const xings = [...(M.xing || [])];
    for (let i = 0; i < M.adj.length; i++) if (M.adj[i].length >= 3) xings.push([M.nodes[i * 2], M.nodes[i * 2 + 1]]);
    const nearXing = (x, z, r = 13) => { for (const q of xings) if (Math.hypot(x - q[0], z - q[1]) < r) return true; return false; };

    // Gather shop doors/signs near downtown for door-clearance and awning checks
    const doors = [];
    for (const s of M.signs) {
      const x = s[0] / 10, z = s[1] / 10;
      if (Math.hypot(x - cw.x, z - cw.z) > 820) continue;
      const a = s[2] / 1000;
      doors.push({ x, z, sx: Math.sin(a), cz: Math.cos(a), hw: s[3] / 20, y: s[4] / 10 });
    }
    const atDoor = (x, z) => {
      for (const d of doors) {
        const dx = x - d.x, dz = z - d.z;
        if (Math.abs(dx) > 10 || Math.abs(dz) > 10) continue;
        const out = dx * d.sx + dz * d.cz, along = Math.abs(dx * d.cz - dz * d.sx);
        if (out > -0.8 && out < 5.6 && along < Math.max(2.4, d.hw + 0.9)) return true;
      }
      return false;
    };

    const placedGround = [];
    const nearGround = (x, z, r) => { for (const p of placedGround) if (Math.hypot(p[0] - x, p[1] - z) < p[2] + r) return true; return false; };
    const freeGround = (x, z, r, minGap = 2.8) => {
      if (nearXing(x, z, 13) || atDoor(x, z) || nearGround(x, z, minGap)) return false;
      if (G.occupied(x, z, r + 0.5) || G.walls.push({ x, z }, r) || G.walls.inside(M, x, z)) return false;
      const n = G.roads.near(x, z, null);
      return !n || n.d > n.e.w / 2 + 0.45;
    };
    const addSolidBox = (x, z, ry, hw, hd, h = 1.85) => {
      const c = Math.cos(ry), s = Math.sin(ry), pt = (a, b) => [x + a * c + b * s, z - a * s + b * c];
      const P = [pt(-hw, -hd), pt(hw, -hd), pt(hw, hd), pt(-hw, hd)], out = [];
      for (let i = 0; i < 4; i++) out.push(G.walls.add(...P[i], ...P[(i + 1) % 4], h));
      return out;
    };

    const is11th = e => {
      const x0 = e.p[0], z0 = e.p[1], x1 = e.p[e.p.length - 2], z1 = e.p[e.p.length - 1];
      return e.c <= 3 && Math.abs(z0 + 260.5) < 14 && Math.abs(z1 + 260.5) < 14 && Math.max(x0, x1) > -92 && Math.min(x0, x1) < 302;
    };
    const isHam = e => {
      const x0 = e.p[0], z0 = e.p[1], x1 = e.p[e.p.length - 2], z1 = e.p[e.p.length - 1];
      return e.c <= 3 && Math.abs(x0 - 203.7) < 14 && Math.abs(x1 - 203.7) < 14 && Math.max(z0, z1) > -312 && Math.min(z0, z1) < -88;
    };
    const q = {};
    const roofAt = (x, z) => M.blds.find(b => Math.hypot(b.x - x, b.z - z) < b.r + 2 && pip(x, z, b.p))?.h || 0;

    // 1. MANGAL BAZAAR: 11th Ave (x -90..300) and Hamilton St (z -310..-90)
    for (const e of M.edges) {
      const a11 = is11th(e), ham = isHam(e);
      if (!a11 && !ham) continue;
      const hw = e.w / 2;

      // 1a. Stalls, carts, stands every 7-9 m on both sides, 0.7-2.4 m from kerb, facing building, >= 2 m walk free
      for (const sd of [-1, 1]) {
        let s = 7.5 + hash(e.id, sd, 1) * 3.0;
        while (s < e.len - 7.5) {
          sampleEdge(e, s, q);
          const nx = -q.dz * sd, nz = q.dx * sd;
          const inMarket = a11 ? (q.x >= -90 && q.x <= 300) : (q.z >= -310 && q.z <= -90);
          if (inMarket) {
            const wallD = G.walls.ray(q.x, q.z, nx, nz, 22);
            const h1 = hash(e.id * 3.7 + sd, s, 2), h2 = hash(s, e.id * 1.9 + sd, 3);
            const id = STALL_IDS[Math.floor(h1 * STALL_IDS.length) % STALL_IDS.length];
            const kerbOff = 0.85 + h2 * 1.15; // 0.85..2.0 m from kerb (within 0.7-2.4 m)
            const px = q.x + nx * (hw + kerbOff), pz = q.z + nz * (hw + kerbOff);
            // Leave >= 2.0 m free walking corridor between stall back/front (halfDepth ~0.55) and wall
            if (wallD >= hw + kerbOff + 2.55 && freeGround(px, pz, 1.05, 3.4)) {
              const ry = Math.atan2(nx, nz) + (h2 - 0.5) * 0.14;
              const cols = addSolidBox(px, pz, ry, 1.0, 0.48, 1.85);
              this.addPlace(id, px, 0, pz, ry, 1, 1, 1, true, cols);
              placedGround.push([px, pz, 1.3]);
              G.zones.push([px, pz, 1.85]); // keeps snowbanks shoveled & parked cars out
              if (id === 'food_cart' || id === 'tea_stall') {
                this.lights.push([px, 2.0, pz, [1.0, 0.72, 0.34], 5.6, 8.0, 0, 0, 0]);
              }
              // Companion prop beside stall (menu board, stools & table, crates, sacks, cylinders, bin)
              if (h1 < 0.68) {
                const sideDir = h2 < 0.5 ? 1 : -1;
                const ax = px + q.dx * sideDir * 1.75 + nx * ((h1 - 0.34) * 0.35);
                const az = pz + q.dz * sideDir * 1.75 + nz * ((h1 - 0.34) * 0.35);
                const aWall = G.walls.ray(q.x + q.dx * sideDir * 1.75, q.z + q.dz * sideDir * 1.75, nx, nz, 22);
                const aid = id === 'food_cart' || id === 'tea_stall'
                  ? (h2 < 0.42 ? 'stools_table' : h2 < 0.72 ? 'menu_board' : 'gas_cylinders')
                  : ACC_IDS[Math.floor(h2 * 13) % ACC_IDS.length];
                if (aWall >= hw + kerbOff + 2.4 && freeGround(ax, az, 0.55, 1.4)) {
                  const ary = Math.atan2(nx, nz) + (hash(ax, az, 9) - 0.5) * 0.45;
                  const aCols = aid === 'stools_table' || aid === 'crate_stack' ? addSolidBox(ax, az, ary, 0.48, 0.42, 1.1) : null;
                  this.addPlace(aid, ax, 0, az, ary, 1, 1, 1, true, aCols);
                  placedGround.push([ax, az, 0.75]);
                }
              }
            }
          }
          s += 7.2 + hash(e.id, s, 4) * 1.8;
        }
      }

      // 1b. Overhead strings of bunting, bulb strings, and paper lanterns every 12-16 m
      let os = 11 + hash(e.id, 7, 5) * 4;
      while (os < e.len - 11) {
        sampleEdge(e, os, q);
        const inMarket = a11 ? (q.x >= -88 && q.x <= 298) : (q.z >= -308 && q.z <= -92);
        if (inMarket && !nearXing(q.x, q.z, 11.5)) {
          const nx = -q.dz, nz = q.dx;
          const wL = G.walls.ray(q.x, q.z, -nx, -nz, 17);
          const wR = G.walls.ray(q.x, q.z, nx, nz, 17);
          const hL = wL < 15.5 ? roofAt(q.x - nx * (wL + 0.4), q.z - nz * (wL + 0.4)) : 0;
          const hR = wR < 15.5 ? roofAt(q.x + nx * (wR + 0.4), q.z + nz * (wR + 0.4)) : 0;
          if (Math.min(hL, hR) >= 5.2) {
            const span = wL + wR;
            const cx = q.x + nx * (wR - wL) * 0.5, cz = q.z + nz * (wR - wL) * 0.5;
            const hBase = Math.min(6.2 + hash(e.id, os, 6) * 2.1, Math.min(hL, hR) - 0.25); // tied below both roofs
            const ry = Math.atan2(-nz, nx); // rotates local +X to (nx, nz)
            const flags = hash(os, e.id, 7) < 0.52, sag = Math.min(0.85, 0.2 + span * 0.022);
            const yAt = t => hBase - 4 * sag * t * (1 - t);
            const at = (t, y, id, turn = ry, len = 1, pitch = 0) => { const off = (t - 0.5) * span; this.addPlace(id, cx + nx * off, y, cz + nz * off, turn, len).rz = pitch; };
            const pieces = Math.max(6, Math.round(span));
            for (let k = 0; k < pieces; k++) {
              const t0 = k / pieces, t1 = (k + 1) / pieces, run = span / pieces, rise = yAt(t1) - yAt(t0), pitch = Math.atan2(rise, run), len = Math.hypot(run, rise);
              at(t0, yAt(t0), 'cable', ry, len, pitch);
              if (flags) at(t0, yAt(t0) - 0.01, 'flags', ry, len, pitch);
              else if (!LEAN || k % 2) at((t0 + t1) / 2, yAt((t0 + t1) / 2), 'bulb');
            }
            // Paper lanterns in groups of three colours, and the warm light they throw on the street
            const lCount = flags ? 2 : 3;
            for (let k = 0; k < lCount; k++) {
              const t = (k + 1) / (lCount + 1);
              const off = (t - 0.5) * span;
              const lx = cx + nx * off, lz = cz + nz * off;
              if (flags || k === 1) for (let i = -1; i <= 1; i++) {
                const tt = t + i * 0.52 / span, id = ['lantern', 'lantern_o', 'lantern_y'][(i + 1 + k + Math.floor(os)) % 3];
                at(tt, yAt(tt) - (i ? 0.02 : 0.24) - (flags ? 0.02 : 0), id, hash(lx, lz, i) * 6.28);
                if (!i) at(tt, yAt(tt), 'cable', ry, 0.24, -Math.PI / 2);
              }
              const col = flags ? [1.0, 0.52, 0.22] : [1.0, 0.78, 0.42];
              this.lights.push([lx, hBase - Math.sin(t * Math.PI) * 0.43 - 0.25, lz, col, 6.2, 8.5, 0, 0, 0]);
            }
          }
        }
        os += 12.2 + hash(e.id, os, 8) * 3.6;
      }
    }

    // 2. WALL-MOUNTED PROPS (> 3.2 m), SCAFFOLDS (2-3 walls), ROOF TANKS, & DOWNTOWN ALLEYS (within 750 m of Cornwall)
    let scaffoldsPlaced = 0;
    const wallPlaced = [];
    const nearWallProp = (x, y, z, r = 2.4) => {
      for (const w of wallPlaced) if (Math.abs(w[1] - y) < 2.1 && Math.hypot(w[0] - x, w[2] - z) < r) return true;
      return false;
    };

    for (const b of M.blds) {
      const distCW = Math.hypot(b.x - cw.x, b.z - cw.z);
      if (distCW > 750 || b.h < 4.5 || keyOf(b)) continue;
      const inBazaar = (b.x > -115 && b.x < 325 && Math.abs(b.z + 260.5) < 55) || (Math.abs(b.x - 203.7) < 55 && b.z > -325 && b.z < -75);

      // Roof water tank on flat commercial/residential roofs (4.8..28 m)
      if (b.h >= 4.8 && b.h <= 28 && hash(b.x, b.z, 19) < (inBazaar ? 0.65 : 0.28)) {
        const par = Math.min(0.6, b.h * 0.08), roofY = b.h - par;
        const tx = b.x + (hash(b.x, b.z, 20) - 0.5) * Math.min(6, b.r * 0.35);
        const tz = b.z + (hash(b.z, b.x, 21) - 0.5) * Math.min(6, b.r * 0.35);
        if (pip(tx, tz, b.p)) this.addPlace('water_tank', tx, roofY, tz, hash(tx, tz, 22) * 6.28);
      }

      const p = b.p, n = p.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x0 = p[i * 2], z0 = p[i * 2 + 1], x1 = p[j * 2], z1 = p[j * 2 + 1];
        const le = Math.hypot(x1 - x0, z1 - z0);
        if (le < 4.8) continue;
        const tx = (x1 - x0) / le, tz = (z1 - z0) / le;
        let nx = tz, nz = -tx;
        const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
        if (G.walls.inside(M, mx + nx * 0.55, mz + nz * 0.55)) { nx = -nx; nz = -nz; }
        // Only place on exterior flat walls with open air in front
        if (G.walls.inside(M, mx + nx * 1.2, mz + nz * 1.2)) continue;
        if (G.walls.ray(mx + nx * 0.25, mz + nz * 0.25, nx, nz, 3.0) < 2.6) continue;

        const nr = G.roads.near(mx + nx * 2.5, mz + nz * 2.5, e => e.c <= 4, 1);
        const nearStreet = nr && nr.d < nr.e.w / 2 + 8.5;
        if (!inBazaar && !nearStreet) continue;
        if (!inBazaar && hash(mx, mz, 23) > 0.36) continue;

        const ry = Math.atan2(nx, nz);

        // Scaffold on 2-3 tall walls in Mangal Bazaar
        if (inBazaar && scaffoldsPlaced < 3 && b.h >= 7.2 && le >= 7.5 && hash(mx, mz, 24) < 0.45) {
          const sx = mx + nx * 0.04, sz = mz + nz * 0.04;
          const rn = G.roads.near(sx + nx * 1.3, sz + nz * 1.3, null);
          if (!rn || rn.d > rn.e.w / 2 + 2.4) {
            const floors = b.h >= 10.5 ? 3 : 2;
            const cols = addSolidBox(sx + nx * 0.7, sz + nz * 0.7, ry, 1.5, 0.65, 2.8);
            for (let f = 0; f < floors; f++) this.addPlace('scaffold', sx, f * 3.0, sz, ry, 1, 1, 1, f === 0, f === 0 ? cols : null);
            wallPlaced.push([sx, 3.5, sz], [sx, 6.5, sz]);
            scaffoldsPlaced++;
            continue;
          }
        }

        const slots = inBazaar ? Math.min(4, Math.max(1, Math.floor(le / 5.5))) : Math.min(2, Math.max(1, Math.floor(le / 11)));
        for (let sl = 0; sl < slots; sl++) {
          const frac = (sl + 0.5) / slots, sOff = (frac - 0.5) * (le - 3.0);
          const wx = mx + tx * sOff + nx * 0.02, wz = mz + tz * sOff + nz * 0.02;
          const rh = hash(wx, wz, 25 + sl), rh2 = hash(wz, wx, 31 + sl);

          // No kit awnings: the buildings bring their own over shop windows and doors, and these hung on bare wall

          // Balconies on upper storeys (> 3.6 m) where no storefront sign blocks
          if (b.h >= 6.8 && rh < (inBazaar ? 0.62 : 0.35)) {
            const by = b.h >= 10.5 && rh2 > 0.5 ? 7.0 : 3.85;
            if ((by > 5.5 || !atDoor(wx + nx * 0.8, wz + nz * 0.8)) && !nearWallProp(wx, by, wz, 3.2)) {
              this.addPlace('balcony', wx, by, wz, ry);
              wallPlaced.push([wx, by, wz]);
              continue;
            }
          }

          // Air conditioners, pipes, satellite dishes, clothes lines above 3.2 m
          const wy = Math.min(b.h - 1.3, 3.35 + rh2 * Math.min(5.0, b.h - 4.7));
          if (wy >= 3.25 && !nearWallProp(wx, wy, wz, 2.2)) {
            let wid = null;
            if (rh < 0.36) wid = 'wall_ac';
            else if (rh < 0.58) wid = 'sat_dish';
            else if (rh < 0.78 && b.h >= 6.0 && wy <= b.h - 2.8) wid = 'wall_pipes';
            else if (inBazaar && b.h >= 5.2) wid = 'clothes_line';
            else wid = 'wall_ac';
            this.addPlace(wid, wx, wy, wz, ry);
            wallPlaced.push([wx, wy, wz]);
          }
        }
      }
    }

    // 3. REST OF DOWNTOWN (within 750 m of Cornwall): side streets, service alleys & corners at lower density
    for (const e of M.edges) {
      if (e.c > 4 || e.len < 16 || is11th(e) || isHam(e)) continue;
      const mx = (e.p[0] + e.p[e.p.length - 2]) * 0.5, mz = (e.p[1] + e.p[e.p.length - 1]) * 0.5;
      if (Math.hypot(mx - cw.x, mz - cw.z) > 750) continue;
      const alley = e.c === 4, step = alley ? 16 : 26;
      for (let s = 10; s < e.len - 10; s += step) {
        const h = hash(e.id, s, 41);
        if (h > (alley ? 0.58 : 0.32)) continue;
        const sd = hash(s, e.id, 42) < 0.5 ? 1 : -1;
        sampleEdge(e, s, q);
        const nx = -q.dz * sd, nz = q.dx * sd, hw = e.w / 2;
        const wallD = G.walls.ray(q.x, q.z, nx, nz, 18);
        const off = alley ? hw + 0.75 : hw + 1.05;
        const px = q.x + nx * off, pz = q.z + nz * off;
        if (wallD < off + (alley ? 0.6 : 2.1)) continue;
        if (!freeGround(px, pz, 0.55, 4.5) || yardsOn(G) && inYard(M, px, pz)) continue;
        const pid = DT_GROUND[Math.floor(hash(px, pz, 43) * DT_GROUND.length) % DT_GROUND.length];
        const ry = Math.atan2(nx, nz) + (hash(pz, px, 44) - 0.5) * 0.5;
        const cols = pid === 'elec_box' || pid === 'rubbish_bin' || pid === 'crate_stack' ? addSolidBox(px, pz, ry, 0.45, 0.38, 1.3) : null;
        this.addPlace(pid, px, 0, pz, ry, 1, 1, 1, true, cols);
        placedGround.push([px, pz, 1.0]);
      }
    }
  }

  load() {
    const file = LEAN ? 'models/street/kit_s.glb' : 'models/street/kit.glb';
    leanLoad(new GLTFLoader()).setMeshoptDecoder(MeshoptDecoder).load(import.meta.env.BASE_URL + file, gltf => {
      gltf.scene.updateMatrixWorld(true);
      const matCache = new Map();
      const getMat = src => {
        const key = src.name || src.uuid;
        let m = matCache.get(key);
        if (m) return m;
        m = src;
        if (LEAN && m.map) leanTex(m.map);
        if (key.includes('sign')) m.color.multiplyScalar(0.78);
        if (key.includes('glow') || key.includes('sign')) {
          m.userData.shine = key.includes('sign') ? 0.55 : key.includes('soft') ? 1.15 : 2.6;
          m.emissive.set('#ffffff');
          m.emissiveMap = m.map;
          m.emissiveIntensity = 0;
          this.glowMats.push(m);
        } else if (key.includes('glass')) {
          m.transparent = true;
          m.opacity = 0.38;
          m.depthWrite = false;
        }
        matCache.set(key, m);
        return m;
      };

      const entries = new Map();
      for (const node of gltf.scene.children) {
        const isLo = node.name.endsWith('_lo');
        const id = isLo ? node.name.slice(0, -3) : node.name;
        const cap = CAPS[id] || [20, 80];
        const maxCount = isLo ? cap[1] : cap[0];
        const meshes = [];
        let tris = 0;
        node.traverse(c => {
          if (!c.isMesh) return;
          const g = c.geometry.clone(); // near and far copies can share one: the node matrix must go in once
          unpack(g);
          if (!c.matrixWorld.equals(ID4)) g.applyMatrix4(c.matrixWorld);
          if (LEAN) leanGeo(g);
          tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
          const im = new THREE.InstancedMesh(g, getMat(c.material), maxCount);
          im.frustumCulled = true;
          im.userData.cullInstances = true;
          im.matrixAutoUpdate = false;
          im.castShadow = !isLo && !NO_SHADOW.has(id);
          im.receiveShadow = !isLo;
          im.count = 0;
          im.visible = false;
          this.group.add(im);
          meshes.push(im);
        });
        let e = entries.get(id);
        if (!e) entries.set(id, e = { hi: null, lo: null, triHi: 0, triLo: 0, hiCap: cap[0], loCap: cap[1] });
        if (isLo) { e.lo = meshes; e.triLo = Math.round(tris); }
        else { e.hi = meshes; e.triHi = Math.round(tris); }
      }
      for (const [id, e] of entries) this.models[id] = e;
      this.ready = true;
      this.dirty = true;
    }, undefined, e => console.warn('kit load', e.message));
  }

  // A seller behind the nearest stalls, on the kerb side, facing over the counter
  staff(near) {
    const G = this.G, want = new Set();
    for (const [d, p] of near) {
      if (d > 38 || want.size >= VENDORS) break;
      if (VENDOR_AT.includes(p.id) && hash(p.x, p.z, 61) < 0.8) want.add(p);
    }
    for (const [p, v] of this.vendors) if (!want.has(p)) { G.scene.remove(v.group); v.group.rotation.set(0, 0, 0); G.giveChar(v); this.vendors.delete(p); }
    for (const p of want) {
      if (this.vendors.has(p)) continue;
      const v = G.takeChar(null, 300 + Math.floor(hash(p.z, p.x, 62) * 900), l => (l.age || 30) < 55);
      v.group.position.set(p.x - Math.sin(p.ry) * 0.78, 0, p.z - Math.cos(p.ry) * 0.78);
      v.group.rotation.set(0, p.ry, 0);
      G.scene.add(v.group);
      this.vendors.set(p, v);
    }
  }

  // Filter ground placements lazily once their Props & Clutter tiles are generated
  pruneAround(cx, cz) {
    const G = this.G, ti = Math.floor(cx / TILE), tj = Math.floor(cz / TILE);
    const props = G.props, clutter = props?.clutter;
    if (!props || !clutter) return;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const tk = (ti + i) + ',' + (tj + j);
      if (this.checkedTiles.has(tk)) continue;
      const pt = props.tiles.get(tk), ct = clutter.tiles.get(tk);
      if (!pt || !ct) continue;
      this.checkedTiles.add(tk);
      const blockPts = [];
      for (const p of pt) if (AVOID_PROPS.has(p.id)) blockPts.push([p.x, p.z, p.id === 'elm' || p.id === 'spruce' ? 1.8 : p.id === 'busstop' ? 2.2 : 1.1]);
      for (const [type, list] of Object.entries(ct.items || {})) {
        if (!AVOID_PROPS.has(type) && !type.startsWith('car_')) continue;
        const r = type.startsWith('car_') ? 2.6 : type === 'cafe' ? 2.4 : type === 'planter' || type === 'tub' ? 1.3 : 1.0;
        for (const p of list) blockPts.push([p.x, p.z, r]);
      }
      if (!blockPts.length) continue;
      const gi0 = Math.floor((ti + i) * TILE / CELL), gj0 = Math.floor((tj + j) * TILE / CELL);
      const gi1 = Math.floor(((ti + i + 1) * TILE) / CELL), gj1 = Math.floor(((tj + j + 1) * TILE) / CELL);
      for (let gx = gi0; gx <= gi1; gx++) for (let gz = gj0; gz <= gj1; gz++) {
        for (const p of this.grid.get(gx + ',' + gz) || []) {
          if (!p.ground || p.blocked || p.tk !== tk) continue;
          for (const [bx, bz, br] of blockPts) {
            if (Math.hypot(p.x - bx, p.z - bz) < br + 0.95) {
              p.blocked = true;
              if (p.wall) for (const w of p.wall) G.walls.remove(w);
              p.wall = null;
              break;
            }
          }
        }
      }
    }
  }

  update(x, z, dt) {
    const G = this.G;
    this.group.visible = !G.inside;
    if (G.inside || !this.ready) return;

    const night = G.U.night.value;
    if (night !== this._lastNight) { this._lastNight = night; for (const m of this.glowMats) m.emissiveIntensity = night * m.userData.shine; }
    this._vf = ((this._vf || 0) + 1) & 3;
    for (const [p, v] of this.vendors) {
      const vd = Math.hypot(p.x - x, p.z - z);
      const av = v._avatar, lv = vd < 13 ? 0 : vd < 32 ? 1 : 2; if (av && av.lodLevel !== lv) av.applyLod(lv);
      if (vd < 14 || (vd < 32 ? (this._vf & 1) === 0 : this._vf === 0)) {
        v.update(v._accDt ? v._accDt + dt : dt, { speed: 0, state: 'idle' }); v._accDt = 0;
        if (av) av.root.userData.skipBones = 0;
      } else { v._accDt = (v._accDt || 0) + dt; if (av) av.root.userData.skipBones = 1; }
    }

    this.t -= dt;
    if (this.t > 0 && !this.dirty) return;
    this.t = 0.4;
    this.dirty = false;

    this.pruneAround(x, z);

    // Gather nearby candidates from spatial grid within LO_R
    const R = Math.ceil(LO_R / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    const near = [];
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const list = this.grid.get((cx + i) + ',' + (cz + j));
      if (!list) continue;
      for (const p of list) {
        if (p.blocked) continue;
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < LO_R) near.push([d, p]);
      }
    }
    near.sort((a, b) => a[0] - b[0]);
    this.staff(near);

    const counts = {};
    for (const [id, m] of Object.entries(this.models)) {
      counts[id] = [0, 0];
      if (m.hi) for (const im of m.hi) im.count = 0;
      if (m.lo) for (const im of m.lo) im.count = 0;
    }

    let tris = 0;
    for (const [d, p] of near) {
      const m = this.models[p.id];
      if (!m) continue;
      const c = counts[p.id];
      let arr = null, idx = 0;
      if (!LEAN && m.hi && d < HI_R && c[0] < m.hiCap && tris + m.triHi <= TRI_MAX) {
        arr = m.hi;
        idx = c[0]++;
        tris += m.triHi;
      } else if (m.lo && (LEAN || d >= HI_R) && c[1] < m.loCap && tris + m.triLo <= TRI_MAX) {
        arr = m.lo;
        idx = c[1]++;
        tris += m.triLo;
      } else if (!LEAN && m.lo && c[1] < m.loCap && tris + m.triLo <= TRI_MAX) {
        arr = m.lo;
        idx = c[1]++;
        tris += m.triLo;
      }
      if (!arr) continue;
      Q.setFromEuler(E.set(0, p.ry, p.rz || 0, 'YXZ'));
      M4.compose(P.set(p.x, p.y, p.z), Q, S.set(p.sx, p.sy, p.sz));
      for (const im of arr) im.setMatrixAt(idx, M4);
    }

    for (const [id, m] of Object.entries(this.models)) {
      const c = counts[id];
      if (m.hi) for (const im of m.hi) {
        im.count = c[0];
        im.visible = c[0] > 0;
        if (c[0] > 0) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
      }
      if (m.lo) for (const im of m.lo) {
        im.count = c[1];
        im.visible = c[1] > 0;
        if (c[1] > 0) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
      }
    }
    this.lastTris = tris;
  }
}
