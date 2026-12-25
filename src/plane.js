// Aircraft, Regina airport (runways 08/26 and 13/31), flight physics, passenger flight and HUD.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clamp, angd } from './actors.js';
import { X } from './lifeui.js';
import { SZ } from './season.js';
import { LEAN, leanModel, leanLoad } from './lean.js';

// The real YQR runways, used when the map carries no aeroway data. Take-off and landing are on 08/26.
const REAL = { runways: [[-4971.9, 2101.2, -3087.7, 2100.7, 45.7], [-4265.4, 866.5, -2655.8, 2657.2, 45.7]], terminal: [-3110.2, 1610] };
const FIELD = { runways: [], taxi: [], aprons: [], terminal: REAL.terminal, x0: 0, x1: 0, z0: 0, z1: 0 };
export const RUNWAY = { x: 0, z: 0, len: 0, wid: 0, startX: 0, startZ: 0, yaw: 0, name: '08/26' };
export function useAero(M) {
  const A = M?.aero, row = r => Array.isArray(r) ? r : [...r.a, ...r.b, r.w];
  const rows = (A?.runways?.length ? A.runways : REAL.runways).map(row);
  FIELD.runways = rows.map(([ax, az, bx, bz, w]) => {
    const ew = Math.abs(bz - az) < Math.abs(bx - ax) * .25;
    if (bx < ax) [ax, az, bx, bz] = [bx, bz, ax, az];
    return { ax, az, bx, bz, w: w || 45, name: ew ? '08/26' : '13/31' };
  });
  FIELD.taxi = A?.taxi || []; FIELD.aprons = (A?.aprons || []).map(p => Array.isArray(p[0]) ? p.flat() : p); FIELD.terminal = A?.terminal || REAL.terminal;
  const r = FIELD.runways.reduce((p, q) => Math.abs(q.bz - q.az) / Math.hypot(q.bx - q.ax, q.bz - q.az) < Math.abs(p.bz - p.az) / Math.hypot(p.bx - p.ax, p.bz - p.az) ? q : p);
  const len = Math.hypot(r.bx - r.ax, r.bz - r.az), ux = (r.bx - r.ax) / len, uz = (r.bz - r.az) / len, inset = Math.min(60, len * .03);
  Object.assign(RUNWAY, { x: (r.ax + r.bx) / 2, z: (r.az + r.bz) / 2, len, wid: r.w, startX: r.ax + ux * inset, startZ: r.az + uz * inset, yaw: Math.atan2(ux, uz), name: r.name });
  const xs = [FIELD.terminal[0]], zs = [FIELD.terminal[1]]; for (const q of FIELD.runways) { xs.push(q.ax, q.bx); zs.push(q.az, q.bz); }
  Object.assign(FIELD, { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
}
useAero(null);
const nearSeg = (x, z, ax, az, bx, bz, r) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t) < r; };
// true where nothing may stand: runways with their run-off, taxiways and aprons
export function AIRFIELD(x, z) {
  if (x < FIELD.x0 - 400 || x > FIELD.x1 + 400 || z < FIELD.z0 - 400 || z > FIELD.z1 + 400) return false;
  for (const r of FIELD.runways) if (nearSeg(x, z, r.ax, r.az, r.bx, r.bz, r.w / 2 + 60)) return true;
  for (const p of FIELD.taxi) for (let i = 0; i + 3 < p.length; i += 2) if (nearSeg(x, z, p[i], p[i + 1], p[i + 2], p[i + 3], 16)) return true;
  for (const p of FIELD.aprons) { let inside = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside; if (inside) return true; }
  return false;
}
const CITY = { x: -900, z: -775, x0: -4300, x1: 4300, z0: -4800, z1: 5200, limitR: 10500, ceiling: 1200 };
const SIGHTS = [
  ['legislature', X('લેજિસ્લેચર', 'Legislature')],
  ['wascanalake', X('વસ્કાના તળાવ', 'Wascana Lake')],
  ['victoriapark', X('વિક્ટોરિયા પાર્ક', 'Victoria Park')],
  ['cornwall', X('કોર્નવોલ', 'Cornwall Centre')],
  ['university', X('યુનિવર્સિટી', 'University')],
  ['cathedral', X('કેથેડ્રલ', 'Cathedral')],
  ['brandt', X('બ્રાન્ડ્ટ સેન્ટર', 'Brandt Centre')],
  ['conexus', X('કોનેક્સસ', 'Conexus')],
];

export const AIRCRAFT = {
  prop: {
    id: 'prop', gu: 'નાનું વિમાન (C-GJGO)', en: 'Prop Plane (C-GJGO)',
    mass: 1100, wingArea: 18, sideArea: 5.5, thrust: 7200, thrustFalloff: 0.36,
    cd0: 0.032, k: 0.05, cl0: 0.28, clSlope: 4.3, flapLift: 0.085, flapDrag: 0.04, gearDrag: 0,
    stallClean: 24, vr: 30, maxSpeed: 92, maxLanding: 52, maxSink: 7.8,
    rollRate: 1.55, pitchRate: 1.05, wheelbase: 2.8, spool: 2.8, retractable: false,
    cockpit: [0.26, 1.38, 0.45], chase: [13.5, 3.4], wide: [22, 6.0], repairFee: 150, reward: 50,
  },
  jet: {
    id: 'jet', gu: 'ગરબા એર જેટ (C-GRBA)', en: 'Garba Air Jet (C-GRBA)',
    mass: 42000, wingArea: 125, sideArea: 42, thrust: 245000, thrustFalloff: 0.26,
    cd0: 0.04, k: 0.046, cl0: 0.26, clSlope: 4.5, flapLift: 0.095, flapDrag: 0.05, gearDrag: 0.028,
    stallClean: 56, vr: 68, maxSpeed: 174, maxLanding: 96, maxSink: 9.0,
    rollRate: 1.05, pitchRate: 0.8, wheelbase: 12.5, spool: 1.4, retractable: true,
    cockpit: [0.48, 3.36, 13.75], chase: [36, 9.2], wide: [58, 15.5], repairFee: 350, reward: 95,
    jet: true, reverse: 1.6,
  },
  b777: {
    id: 'b777', gu: 'બોઇંગ ૭૭૭-૨૦૦ER', en: 'Boeing 777-200ER',
    mass: 230000, wingArea: 428, sideArea: 260, thrust: 830000, thrustFalloff: 0.24,
    cd0: 0.026, k: 0.045, cl0: 0.2, clSlope: 4.6, flapLift: 0.11, flapDrag: 0.055, gearDrag: 0.022,
    stallClean: 70, vr: 75, maxSpeed: 250, maxLanding: 82, maxSink: 8.0,
    rollRate: 0.6, pitchRate: 0.55, wheelbase: 26, spool: 0.8, retractable: true,
    cockpit: [0.6, 6.5, 28.9], chase: [75, 17], wide: [130, 32], repairFee: 900, reward: 240,
    jet: true, reverse: 2.4, hit: 10, eye: 6,
  },
};

export const isOnRunway = (x, z) => {
  const dx = x - RUNWAY.x, dz = z - RUNWAY.z, sy = Math.sin(RUNWAY.yaw), cy = Math.cos(RUNWAY.yaw);
  return Math.abs(dx * sy + dz * cy) <= RUNWAY.len / 2 + 18 && Math.abs(dx * cy - dz * sy) <= RUNWAY.wid / 2 + 8;
};

export function createFlightState(kind = 'prop') {
  const spec = AIRCRAFT[kind] || AIRCRAFT.prop;
  return {
    kind: spec.id, spec,
    x: RUNWAY.startX, y: 0, z: RUNWAY.startZ, reverse: false,
    vx: 0, vy: 0, vz: 0,
    yaw: RUNWAY.yaw, pitch: 0, roll: 0,
    rollRate: 0, pitchRate: 0, steer: 0,
    throttle: 0, rpm: 0.1, flaps: 0, flapPos: 0, gear: true, gearPos: 1,
    onGround: true, brakes: false, stallAmt: 0, stallWarn: false,
    airspeed: 0, aoa: 0, lift: 0, drag: 0, thrust: 0,
    outOfBounds: false, atCeiling: false, touchdown: null,
  };
}

// Pure aerodynamic + ground-roll integrator (zero allocations; also tested directly in Node).
export function stepFlight(s, inp, env, dt) {
  s.touchdown = null;
  const sub = dt > 0.025 ? 2 : 1, h = dt / sub, spec = s.spec;
  for (let n = 0; n < sub; n++) {
    if (inp.throttleSet !== undefined) s.throttle = clamp(inp.throttleSet, 0, 1);
    else s.throttle = clamp(s.throttle + ((inp.throttleUp ? 1 : 0) - (inp.throttleDown ? 1 : 0)) * 0.55 * h, 0, 1);
    s.rpm += (Math.max(0.08, s.throttle) - s.rpm) * (1 - Math.exp(-h * spec.spool));
    s.flapPos += (s.flaps - s.flapPos) * (1 - Math.exp(-h * 3.5));
    const gTarget = spec.retractable ? (s.gear ? 1 : 0) : 1;
    s.gearPos += (gTarget - s.gearPos) * (1 - Math.exp(-h * 2.4));

    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
    const sp = Math.sin(s.pitch), cp = Math.cos(s.pitch);
    const sr = Math.sin(s.roll), cr = Math.cos(s.roll);
    const Fx = sy * cp, Fy = sp, Fz = cy * cp;
    const Ux = -sr * cy - cr * sp * sy, Uy = cr * cp, Uz = sr * sy - cr * sp * cy;
    const Lx = cr * cy - sr * sp * sy, Ly = sr * cp, Lz = -cr * sy - sr * sp * cy;

    const spd = Math.hypot(s.vx, s.vy, s.vz);
    const wScale = s.onGround ? clamp(spd / 12, 0.12, 1) : 1;
    const vrx = s.vx - (env.windX || 0) * wScale, vry = s.vy, vrz = s.vz - (env.windZ || 0) * wScale;
    const vAir = Math.hypot(vrx, vry, vrz);
    const vFwd = vrx * Fx + vry * Fy + vrz * Fz;
    const vUp = vrx * Ux + vry * Uy + vrz * Uz;
    const vLeft = vrx * Lx + vry * Ly + vrz * Lz;
    s.airspeed = vAir;

    const aoa = vFwd > 2 ? Math.atan2(-vUp, vFwd) : 0;
    s.aoa = aoa;
    const rho = 1.225 * Math.exp(-s.y / 8500);
    const q = 0.5 * rho * vAir * vAir;
    const vStall = spec.stallClean * (1 - 0.16 * s.flapPos);
    const aoaStall = 0.27 + 0.05 * s.flapPos;
    const stalled = !s.onGround && (vAir < vStall * 0.98 || Math.abs(aoa) > aoaStall);
    s.stallWarn = !s.onGround && (vAir < vStall * 1.12 || Math.abs(aoa) > aoaStall * 0.88);
    s.stallAmt = clamp(s.stallAmt + (stalled ? 2.4 : -2.2) * h, 0, 1);

    const aoaClamped = clamp(aoa, -0.45, 0.55);
    const aoaEff = aoaClamped + spec.cl0 + s.flapPos * spec.flapLift;
    let CL = spec.clSlope * aoaEff;
    if (Math.abs(aoa) > aoaStall) {
      const post = Math.sin(2 * aoaClamped) * 0.95;
      const k = clamp((Math.abs(aoa) - aoaStall) / 0.12, 0, 1);
      CL = CL * (1 - k) + post * k;
    }
    const lowSpd = !s.onGround && vAir < vStall ? clamp((vAir / vStall) ** 2, 0.15, 1) : 1;
    const ceilF = s.y > 1070 ? clamp((CITY.ceiling + 40 - s.y) / 170, 0.12, 1) : 1;
    const lift = q * spec.wingArea * CL * lowSpd * (1 - 0.5 * s.stallAmt) * ceilF;

    const cd0 = spec.cd0 + s.flapPos * spec.flapDrag + (spec.retractable ? s.gearPos * spec.gearDrag : 0) + s.stallAmt * 0.26;
    const drag = q * spec.wingArea * (cd0 + spec.k * CL * CL);
    const thrust = spec.thrust * s.rpm * (1 - spec.thrustFalloff * clamp(vFwd / spec.maxSpeed, 0, 1)) * (s.y > 1110 ? clamp((CITY.ceiling + 30 - s.y) / 120, 0.2, 1) : 1);
    s.lift = lift; s.drag = drag; s.thrust = thrust;

    const invV = vAir > 0.05 ? 1 / vAir : 0;
    const sideF = -q * spec.sideArea * (vLeft / Math.max(4, vAir));
    let ax = (thrust * Fx + lift * Ux - drag * vrx * invV + sideF * Lx) / spec.mass;
    let ay = (thrust * Fy + lift * Uy - drag * vry * invV + sideF * Ly) / spec.mass - 9.81;
    let az = (thrust * Fz + lift * Uz - drag * vrz * invV + sideF * Lz) / spec.mass;

    s.vx += ax * h; s.vy += ay * h; s.vz += az * h;

    if (s.onGround) {
      s.y = 0;
      if (s.vy < 0) s.vy = 0;
      const onRwy = env.onRunway;
      const fwdH = s.vx * sy + s.vz * cy;
      let sideH = s.vx * cy - s.vz * sy;
      const rollMu = onRwy ? 0.014 : 0.055;
      s.reverse = !!(inp.brake && spec.reverse && fwdH > 25); // thrust reversers help while still fast
      const brkDec = (inp.brake ? 6.2 : 0) + (s.reverse ? spec.reverse : 0) + rollMu * 9.81;
      const holdStop = s.throttle < 0.03 && Math.abs(fwdH) < 1.1 && !inp.brake;
      let newFwd = holdStop ? 0 : fwdH - Math.sign(fwdH) * Math.min(Math.abs(fwdH), brkDec * h);
      sideH *= Math.exp(-h * (onRwy ? 9 : 5.5));
      s.vx = sy * newFwd + cy * sideH;
      s.vz = cy * newFwd - sy * sideH;
      s.brakes = !!inp.brake;

      const steerTarget = -clamp(inp.roll || 0, -1, 1) * 0.42;
      s.steer += (steerTarget - s.steer) * (1 - Math.exp(-h * 10));
      s.yaw += (newFwd / spec.wheelbase) * Math.tan(s.steer) * 0.48 * h;
      s.roll += (0 - s.roll) * (1 - Math.exp(-h * 12));

      const rotAuth = clamp((vFwd - spec.vr * 0.55) / (spec.vr * 0.45), 0, 1);
      const wantPitch = (inp.pitch || 0) > 0.05 ? clamp((inp.pitch || 0) * 0.23 * rotAuth, 0, 0.23) : 0;
      s.pitch += (wantPitch - s.pitch) * (1 - Math.exp(-h * (rotAuth > 0.1 ? 3.5 : 8)));

      // Liftoff when upward lift exceeds weight and nose is pitched up near rotation speed
      if (lift * Uy > spec.mass * 9.81 * 1.015 && s.pitch > 0.025 && vFwd > spec.vr * 0.88) {
        s.onGround = false;
        s.vy = Math.max(s.vy, 1.2);
      }
    } else {
      s.brakes = false; s.reverse = false;
      s.steer += (0 - s.steer) * (1 - Math.exp(-h * 6));
      const auth = clamp(vAir / (vStall * 0.85), 0.25, 1.0);
      const rIn = clamp(inp.roll || 0, -1, 1);
      const softLim = Math.abs(s.roll) > 0.92 && rIn * s.roll > 0 ? clamp((1.08 - Math.abs(s.roll)) / 0.16, 0, 1) : 1;
      const wantRR = Math.abs(rIn) > 0.04 ? rIn * spec.rollRate * auth * softLim : clamp(-s.roll * 1.45, -spec.rollRate * 0.65, spec.rollRate * 0.65);
      s.rollRate += (wantRR - s.rollRate) * (1 - Math.exp(-h * 7.5));
      s.roll = clamp(s.roll + s.rollRate * h, -1.1, 1.1);

      const pIn = clamp(inp.pitch || 0, -1, 1);
      const stallDrop = -s.stallAmt * 0.55;
      const hSpd = Math.hypot(s.vx, s.vz);
      const fpa = Math.atan2(s.vy, Math.max(14, hSpd));
      const trimP = clamp(fpa * 0.55 + 0.022 * (1 - s.stallAmt), -0.35, 0.24);
      const wantPR = Math.abs(pIn) > 0.04 ? pIn * spec.pitchRate * auth + stallDrop : clamp((trimP - s.pitch) * 1.3 + stallDrop, -0.65, 0.65);
      s.pitchRate += (wantPR - s.pitchRate) * (1 - Math.exp(-h * 7.0));
      s.pitch = clamp(s.pitch + s.pitchRate * h, -0.92, 0.92);

      const load = clamp(lift / (spec.mass * 9.81), 0.25, 1.5);
      const bankTurn = -(9.81 * Math.sin(s.roll) / Math.max(20, vAir)) * load;
      s.yaw += bankTurn * h;
      if (Math.abs(s.roll) < 0.12 && hSpd > 15) {
        const trackYaw = Math.atan2(s.vx, s.vz);
        s.yaw += angd(s.yaw, trackYaw) * 0.4 * h;
      }
    }

    s.x += s.vx * h;
    s.z += s.vz * h;
    s.y += s.vy * h;

    // Ceiling at 1200 m
    s.atCeiling = s.y >= CITY.ceiling - 15;
    if (s.y > CITY.ceiling) {
      s.y = CITY.ceiling;
      if (s.vy > 0) s.vy *= 0.4;
      if (s.pitch > 0.04) s.pitch -= (s.pitch - 0.04) * (1 - Math.exp(-h * 4));
    }

    // Soft turn-back at 6 km from city centre
    const dxC = s.x - CITY.x, dzC = s.z - CITY.z, distC = Math.hypot(dxC, dzC);
    const limit = Math.max(CITY.limitR, Math.hypot(RUNWAY.x - CITY.x, RUNWAY.z - CITY.z) + 3000);
    s.outOfBounds = !s.onGround && distC > limit;
    if (s.outOfBounds) {
      const k = clamp((distC - limit) / 400, 0.1, 1);
      const inYaw = Math.atan2(-dxC, -dzC);
      const err = angd(s.yaw, inYaw);
      const wantBank = clamp(-err * 0.9, -0.52, 0.52) * k;
      s.roll += (wantBank - s.roll) * (1 - Math.exp(-h * 2.6));
      s.yaw += clamp(err, -0.55, 0.55) * 0.5 * k * h;
      const spdH = Math.hypot(s.vx, s.vz);
      if (distC > limit + 500) {
        const nx = dxC / distC, nz = dzC / distC;
        s.x = CITY.x + nx * (limit + 500); s.z = CITY.z + nz * (limit + 500);
        const outV = s.vx * nx + s.vz * nz;
        if (outV > 0) { s.vx -= nx * outV * 1.1; s.vz -= nz * outV * 1.1; }
      } else if (spdH > 10) {
        const ny = s.yaw;
        s.vx += (Math.sin(ny) * spdH - s.vx) * 0.4 * k * h;
        s.vz += (Math.cos(ny) * spdH - s.vz) * 0.4 * k * h;
      }
    }

    // Touchdown
    if (!s.onGround && s.y <= 0) {
      const sinkRate = Math.max(0, -s.vy);
      const fwdSpeed = s.vx * Math.sin(s.yaw) + s.vz * Math.cos(s.yaw);
      s.touchdown = {
        sinkRate, fwdSpeed, roll: s.roll, pitch: s.pitch,
        gearDown: !spec.retractable || s.gearPos > 0.85,
        onRunway: isOnRunway(s.x, s.z),
      };
      s.y = 0; s.vy = 0; s.onGround = true; s.roll = 0; s.rollRate = 0;
      s.pitch = clamp(s.pitch, 0, 0.12); s.pitchRate = 0;
    }
  }
  return s;
}

// ============================================================ Procedural Geometry & Materials
const _C = new THREE.Color();
const V0 = new THREE.Vector3(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
const Q0 = new THREE.Quaternion(), E0 = new THREE.Euler(), M0 = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0), SC = new THREE.Vector3();

const RM_PAINT = [0.24, 0.18], RM_MATTE = [0.85, 0.02], RM_METAL = [0.22, 0.88];
const RM_DARKM = [0.38, 0.82], RM_RUBBER = [0.9, 0.0], RM_TRIM = [0.68, 0.06];
const C_WHITE = 0xf4f6f9, C_CREAM = 0xf5f1e6, C_BELLY = 0xc9d0d8, C_SAFFRON = 0xf49619;
const C_MAROON = 0x7a192e, C_GOLD = 0xf0be3c, C_DARK = 0x1c2028, C_GREY = 0x3b424d;
const C_ALUM = 0xcbd3dc, C_STEEL = 0x626b76, C_TIRE = 0x15171a, C_SEAT = 0x2e3745;

// Multi-channel aircraft lights: 0 port red, 1 stbd green, 2 tail white, 3 strobe, 4 beacon, 5 landing
const L_PORT = 0, L_STBD = 1, L_TAIL = 2, L_STROBE = 3, L_BEACON = 4, L_LAND = 5;

function makePlaneMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.25, envMapIntensity: 1.25 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec2 rm;\nvarying vec2 vRm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm = rm;');
    sh.fragmentShader = 'varying vec2 vRm;\n' + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRm.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRm.y;');
  };
  m.customProgramCacheKey = () => 'plane-rm-v1';
  return m;
}

function makeLampMaterial(uL) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, envMapIntensity: 1.4 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uL = uL;
    sh.vertexShader = 'attribute float lamp;\nvarying float vL;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = lamp;');
    sh.fragmentShader = 'varying float vL;\nuniform float uL[6];\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\nint li=int(vL+.5);float lk=0.;for(int i=0;i<6;i++)if(i==li)lk=uL[i];totalEmissiveRadiance+=vColor.rgb*lk;');
  };
  m.customProgramCacheKey = () => 'plane-lamp-v1';
  return m;
}

class MeshBuild {
  constructor(atlasW = 1024, atlasH = 512) {
    this.b = {};
    this.cv = document.createElement('canvas');
    this.cv.width = atlasW; this.cv.height = atlasH;
    this.ctx = this.cv.getContext('2d');
    this.ax = 0; this.ay = 0; this.arow = 0;
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
  }
  push(bucket, geo, color, rm = RM_PAINT) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const n = g.attributes.position.count, p = g.attributes.position.array;
    const col = new Float32Array(n * 3), rm2 = new Float32Array(n * 2);
    if (typeof color !== 'function') _C.set(color);
    for (let i = 0; i < n; i++) {
      const ix = i * 3;
      if (typeof color === 'function' && i % 3 === 0) {
        _C.set(color((p[ix] + p[ix + 3] + p[ix + 6]) / 3, (p[ix + 1] + p[ix + 4] + p[ix + 7]) / 3, (p[ix + 2] + p[ix + 5] + p[ix + 8]) / 3));
      }
      const r = typeof rm === 'function' ? rm((p[ix] + p[ix + 3] + p[ix + 6]) / 3, (p[ix + 1] + p[ix + 4] + p[ix + 7]) / 3, (p[ix + 2] + p[ix + 5] + p[ix + 8]) / 3) : rm;
      col[ix] = _C.r; col[ix + 1] = _C.g; col[ix + 2] = _C.b;
      rm2[i * 2] = r[0]; rm2[i * 2 + 1] = r[1];
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', g.attributes.position);
    out.setAttribute('normal', g.attributes.normal);
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('rm', new THREE.BufferAttribute(rm2, 2));
    (this.b[bucket] ||= []).push(out);
  }
  glass(geo, color = 0x162432) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    _C.set(color);
    for (let i = 0; i < n; i++) { col[i * 3] = _C.r; col[i * 3 + 1] = _C.g; col[i * 3 + 2] = _C.b; }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', g.attributes.position);
    out.setAttribute('normal', g.attributes.normal);
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    (this.b.glass ||= []).push(out);
  }
  lamp(ch, color, x, y, z, r = 0.08, sx = 1, sy = 1, sz = 1, bucket = 'lamp') {
    const g = new THREE.SphereGeometry(r, 8, 6);
    g.scale(sx, sy, sz); g.translate(x, y, z);
    const ng = g.toNonIndexed(), n = ng.attributes.position.count, col = new Float32Array(n * 3);
    _C.set(color);
    for (let i = 0; i < n; i++) col.set([_C.r, _C.g, _C.b], i * 3);
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', ng.attributes.position);
    out.setAttribute('normal', ng.attributes.normal);
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('lamp', new THREE.BufferAttribute(new Float32Array(n).fill(ch), 1));
    (this.b[bucket] ||= []).push(out);
  }
  region(w, h, draw) {
    if (this.ax + w + 8 > this.cv.width) { this.ax = 0; this.ay += this.arow; this.arow = 0; }
    const px = this.ax + 4, py = this.ay + 4;
    this.ax += w + 8; this.arow = Math.max(this.arow, h + 8);
    const g = this.ctx; g.save(); g.translate(px, py); g.beginPath(); g.rect(0, 0, w, h); g.clip();
    draw(g, w, h); g.restore();
    this.tex.needsUpdate = true;
    return { u0: px / this.cv.width, u1: (px + w) / this.cv.width, v0: 1 - (py + h) / this.cv.height, v1: 1 - py / this.cv.height };
  }
  artQuad(pts, wPx, hPx, draw) {
    const r = this.region(wPx, hPx, draw);
    const g = new THREE.BufferGeometry();
    const [b, a, d, c] = pts; // BR, BL, TL, TR, seen from outside
    const pos = [...a, ...b, ...c, ...a, ...c, ...d];
    const uv = [r.u0, r.v0, r.u1, r.v0, r.u1, r.v1, r.u0, r.v0, r.u1, r.v1, r.u0, r.v1];
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    (this.b.art ||= []).push(g);
  }
  box(bucket, w, h, d, x, y, z, col, rm, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z); this.push(bucket, g, col, rm);
  }
  cyl(bucket, r1, r2, h, x, y, z, col, rm, o = {}) {
    const g = new THREE.CylinderGeometry(r1, r2, h, o.seg ?? 12, 1, !!o.open);
    if (o.axis === 'x') g.rotateZ(Math.PI / 2);
    if (o.axis === 'z') g.rotateX(Math.PI / 2);
    if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z); this.push(bucket, g, col, rm);
  }
  bar(bucket, a, b, r, col, rm, r2 = r, seg = 8) {
    V0.set(...a); V1.set(...b); V2.subVectors(V1, V0);
    const len = V2.length(); if (len < 1e-4) return;
    const g = new THREE.CylinderGeometry(r2, r, len, seg, 1);
    g.applyQuaternion(Q0.setFromUnitVectors(UP, V2.normalize()));
    g.translate((V0.x + V1.x) / 2, (V0.y + V1.y) / 2, (V0.z + V1.z) / 2);
    this.push(bucket, g, col, rm);
  }
  wheel(bucket, x, y, z, r, w) {
    const g = new THREE.CylinderGeometry(r, r, w, 18, 1);
    g.rotateZ(Math.PI / 2); g.translate(x, y, z);
    this.push(bucket, g, C_TIRE, RM_RUBBER);
    const hub = new THREE.CylinderGeometry(r * 0.52, r * 0.52, w * 1.04, 14, 1);
    hub.rotateZ(Math.PI / 2); hub.translate(x, y, z);
    this.push(bucket, hub, C_ALUM, RM_METAL);
  }
  merge(bucket) {
    const L = this.b[bucket];
    return L && L.length ? mergeGeometries(L, false) : null;
  }
}

// Smooth radial fuselage loft along z (z increasing tail -> nose), closed end caps
function buildLoftGeo(rings, closeEnds = true) {
  const m = rings[0].length, pos = [], idx = [];
  for (const r of rings) for (const v of r) pos.push(v[0], v[1], v[2]);
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < m; i++) {
      const a = j * m + i, b = j * m + ((i + 1) % m), c = a + m, d = b + m;
      idx.push(a, b, c, b, d, c);
    }
  }
  if (closeEnds) {
    for (const [R, front] of [[rings[0], false], [rings[rings.length - 1], true]]) {
      const cx = R.reduce((s, v) => s + v[0], 0) / m, cy = R.reduce((s, v) => s + v[1], 0) / m, cz = R[0][2];
      const ci = pos.length / 3; pos.push(cx, cy, cz);
      const base = front ? (rings.length - 1) * m : 0;
      for (let i = 0; i < m; i++) {
        const a = base + i, b = base + ((i + 1) % m);
        front ? idx.push(ci, a, b) : idx.push(ci, b, a);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Cambered NACA-style airfoil profile: N_pts around perimeter (t=0..1 top TE->LE, bottom LE->TE)
function airfoilProfile(chord, thick, camber = 0.025, cutoff = 1.0, nHalf = 9) {
  const pts = [];
  const yt = s => 5 * thick * (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s * s * s - 0.1015 * s * s * s * s);
  const yc = s => camber * 4 * s * (1 - s);
  const sMax = cutoff;
  for (let i = 0; i <= nHalf; i++) {
    const t = i / nHalf, s = sMax * (1 - Math.cos(t * Math.PI * 0.5));
    const u = sMax - s; // TE cutoff -> LE (u=0 is LE, u=1 is TE)
    pts.push([(1 - u) * chord, yc(u) + yt(u)]);
  }
  for (let i = 1; i < nHalf; i++) {
    const t = i / nHalf, s = sMax * (1 - Math.cos(t * Math.PI * 0.5));
    pts.push([(1 - s) * chord, yc(s) - yt(s)]);
  }
  return pts; // [z_from_TE, y] ordered TE-top -> LE -> TE-bot
}

// Build a smooth lofted wing/tail surface from spanwise stations: { x, y, zLE, chord, thick, twist, camber, cutoff }
function buildAirfoilLoft(side, stations, nHalf = 9) {
  const rings = stations.map(st => {
    const prof = airfoilProfile(st.chord, st.thick ?? 0.12, st.camber ?? 0.02, st.cutoff ?? 1.0, nHalf);
    const zTE = st.zLE - st.chord, ct = Math.cos(st.twist || 0), sn = Math.sin(st.twist || 0);
    return prof.map(([dz, dy]) => {
      const zc = dz - st.chord * 0.7;
      return [st.x, st.y + dy * ct - zc * sn, zTE + st.chord * 0.7 + dy * sn + zc * ct];
    });
  });
  const m = rings[0].length, pos = [], idx = [];
  for (const r of rings) for (const v of r) pos.push(v[0], v[1], v[2]);
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < m; i++) {
      const a = j * m + i, b = j * m + ((i + 1) % m), c = a + m, d = b + m;
      if (side > 0) idx.push(a, b, c, b, d, c);
      else idx.push(a, c, b, b, c, d);
    }
  }
  // Tip cap
  const tip = rings[rings.length - 1], base = (rings.length - 1) * m;
  const cx = tip.reduce((s, v) => s + v[0], 0) / m, cy = tip.reduce((s, v) => s + v[1], 0) / m, cz = tip.reduce((s, v) => s + v[2], 0) / m;
  const ci = pos.length / 3; pos.push(cx, cy, cz);
  for (let i = 0; i < m; i++) {
    const a = base + i, b = base + ((i + 1) % m);
    side > 0 ? idx.push(ci, b, a) : idx.push(ci, a, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Build a vertical fin / rudder airfoil loft along y
function buildFinLoft(stations, nHalf = 8) {
  const rings = stations.map(st => {
    const prof = airfoilProfile(st.chord, st.thick ?? 0.1, 0, st.cutoff ?? 1.0, nHalf);
    const zTE = st.zLE - st.chord;
    return prof.map(([dz, dx]) => [dx, st.y, zTE + dz]);
  });
  const m = rings[0].length, pos = [], idx = [];
  for (const r of rings) for (const v of r) pos.push(v[0], v[1], v[2]);
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < m; i++) {
      const a = j * m + i, b = j * m + ((i + 1) % m), c = a + m, d = b + m;
      idx.push(a, c, b, b, c, d);
    }
  }
  const tip = rings[rings.length - 1], base = (rings.length - 1) * m;
  const cx = 0, cy = tip[0][1], cz = tip.reduce((s, v) => s + v[2], 0) / m;
  const ci = pos.length / 3; pos.push(cx, cy, cz);
  for (let i = 0; i < m; i++) idx.push(ci, base + i, base + ((i + 1) % m));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Garba mandala + diya motif on canvas for Garba Air livery
function drawGarbaLogo(g, cx, cy, r) {
  g.save();
  g.fillStyle = '#7a192e';
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#f0be3c'; g.lineWidth = r * 0.1;
  g.beginPath(); g.arc(cx, cy, r * 0.88, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    g.save(); g.translate(cx, cy); g.rotate(a);
    g.fillStyle = i % 2 ? '#f49619' : '#f7e5b8';
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.35, -r * 0.2, r * 0.72, 0); g.quadraticCurveTo(r * 0.35, r * 0.2, 0, 0); g.fill();
    g.restore();
  }
  g.fillStyle = '#f49619'; g.beginPath(); g.arc(cx, cy, r * 0.22, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff6e2'; g.beginPath(); g.arc(cx, cy, r * 0.1, 0, Math.PI * 2); g.fill();
  g.restore();
}

function drawGarbaRibbon(g, w, h) {
  g.fillStyle = '#f49619'; g.fillRect(0, 0, w, h * 0.45);
  g.fillStyle = '#7a192e'; g.fillRect(0, h * 0.45, w, h * 0.55);
  g.fillStyle = '#f0be3c';
  const step = Math.max(8, h * 0.9);
  for (let x = step * 0.5; x < w; x += step) {
    g.beginPath(); g.moveTo(x, h * 0.45); g.lineTo(x + step * 0.25, h * 0.72); g.lineTo(x, h * 0.98); g.lineTo(x - step * 0.25, h * 0.72); g.closePath(); g.fill();
  }
}

// ============================================================ Prop Aircraft (C-GJGO)
function buildPropAircraft() {
  const b = new MeshBuild(1024, 512);
  const N = 22;
  // Fuselage loft from tail z = -4.35 to spinner backplate z = +3.1
  const fuseSpec = [
    [-4.35, 1.38, 0.06, 0.12, 0.10],
    [-3.6, 1.32, 0.18, 0.26, 0.22],
    [-2.4, 1.24, 0.36, 0.42, 0.38],
    [-1.1, 1.18, 0.58, 0.64, 0.58],
    [-0.2, 1.14, 0.68, 0.74, 0.64],
    [0.75, 1.14, 0.69, 0.74, 0.64],
    [1.35, 1.12, 0.64, 0.50, 0.54],
    [2.15, 1.09, 0.56, 0.39, 0.46],
    [2.9, 1.08, 0.42, 0.29, 0.36],
    [3.12, 1.08, 0.24, 0.22, 0.22],
  ];
  const rings = fuseSpec.map(([z, cy, rx, rt, rb]) => {
    const ring = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
      const ry = sn >= 0 ? rt : rb;
      const flat = sn < -0.55 ? 0.88 : 1;
      ring.push([cs * rx, cy + sn * ry * flat, z]);
    }
    return ring;
  });
  const propPaint = (x, y, z) => {
    if (z > 1.35 && y > 1.34 && Math.abs(x) < 0.34) return C_DARK; // anti-glare nose strip
    if (z > 2.95) return C_MAROON;
    if (y > 0.96 && y < 1.08 && z < 2.85) return C_SAFFRON;
    if (y > 0.86 && y <= 0.96 && z < 2.85) return C_MAROON;
    return C_CREAM;
  };
  b.push('airframe', buildLoftGeo(rings, true), propPaint, RM_PAINT);
  // Cabin roof & windscreen frame
  const cabRings = [
    [-1.1, 1.48, 0.52, 0.32, 0.08],
    [-0.2, 1.56, 0.62, 0.34, 0.08],
    [0.75, 1.56, 0.62, 0.34, 0.08],
    [1.35, 1.44, 0.50, 0.14, 0.08],
  ].map(([z, cy, rx, rt, rb]) => {
    const ring = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ring.push([Math.cos(a) * rx, cy + Math.sin(a) * (Math.sin(a) >= 0 ? rt : rb), z]);
    }
    return ring;
  });
  b.push('airframe', buildLoftGeo(cabRings, true), C_CREAM, RM_PAINT);

  // High wings (main wing section cutout for flaps & ailerons)
  for (const s of [-1, 1]) {
    const sts = [
      { x: s * 0.45, y: 1.76, zLE: 1.05, chord: 1.55, thick: 0.14, twist: 0.03, cutoff: 0.74 },
      { x: s * 2.9, y: 1.84, zLE: 1.05, chord: 1.50, thick: 0.13, twist: 0.02, cutoff: 0.74 },
      { x: s * 5.2, y: 1.92, zLE: 0.96, chord: 1.18, thick: 0.11, twist: 0.0, cutoff: 0.74 },
      { x: s * 5.65, y: 1.95, zLE: 0.85, chord: 0.82, thick: 0.09, twist: -0.01, cutoff: 0.95 },
    ];
    b.push('airframe', buildAirfoilLoft(s, sts, 8), (x, y, z) => (Math.abs(x) > 5.2 ? C_SAFFRON : C_CREAM), RM_PAINT);
    // Wing struts
    b.bar('airframe', [s * 0.62, 0.72, 0.35], [s * 2.85, 1.78, 0.45], 0.045, C_CREAM, RM_PAINT);
    b.bar('airframe', [s * 0.62, 0.72, 0.35], [s * 2.1, 1.80, 0.85], 0.024, C_STEEL, RM_METAL);
    // Fixed main gear legs + streamlined wheel spats + tires
    b.bar('airframe', [s * 0.45, 0.72, -0.05], [s * 1.18, 0.25, -0.08], 0.055, C_ALUM, RM_METAL);
    b.wheel('airframe', s * 1.24, 0.24, -0.08, 0.24, 0.16);
    b.cyl('airframe', 0.13, 0.04, 0.78, s * 1.24, 0.28, -0.14, C_SAFFRON, RM_PAINT, { axis: 'z', seg: 10 });
  }

  // Horizontal stabilizer (cutout for elevator) & vertical fin (cutout for rudder)
  for (const s of [-1, 1]) {
    b.push('airframe', buildAirfoilLoft(s, [
      { x: s * 0.1, y: 1.46, zLE: -3.25, chord: 1.05, thick: 0.09, camber: 0, cutoff: 0.64 },
      { x: s * 1.75, y: 1.46, zLE: -3.45, chord: 0.76, thick: 0.08, camber: 0, cutoff: 0.64 },
    ], 6), C_CREAM, RM_PAINT);
  }
  b.push('airframe', buildFinLoft([
    { y: 1.44, zLE: -2.4, chord: 1.85, thick: 0.09, cutoff: 0.62 },
    { y: 2.05, zLE: -3.15, chord: 1.2, thick: 0.09, cutoff: 0.62 },
    { y: 2.88, zLE: -3.45, chord: 0.85, thick: 0.08, cutoff: 0.62 },
  ], 6), (x, y) => (y > 2.6 ? C_SAFFRON : C_MAROON), RM_PAINT);

  // Interior cockpit seats, yokes & instrument panel bezel
  for (const s of [-1, 1]) {
    b.box('airframe', 0.42, 0.12, 0.44, s * 0.26, 0.92, 0.45, C_SEAT, RM_TRIM);
    b.box('airframe', 0.40, 0.52, 0.10, s * 0.26, 1.18, 0.25, C_SEAT, RM_TRIM, { rx: -0.15 });
    b.box('airframe', 0.42, 0.12, 0.42, s * 0.26, 0.92, -0.35, C_SEAT, RM_TRIM);
    b.bar('airframe', [s * 0.26, 1.25, 0.92], [s * 0.26, 1.25, 1.16], 0.022, C_DARK, RM_TRIM);
    b.box('airframe', 0.24, 0.08, 0.03, s * 0.26, 1.25, 0.91, C_DARK, RM_TRIM);
  }
  // Panel housing + glareshield
  b.box('airframe', 1.18, 0.34, 0.16, 0, 1.32, 1.12, C_DARK, RM_MATTE);
  b.box('airframe', 1.22, 0.05, 0.28, 0, 1.50, 1.16, C_DARK, RM_MATTE);
  // Twin exhaust stacks under cowling
  for (const s of [-1, 1]) b.cyl('airframe', 0.035, 0.035, 0.45, s * 0.18, 0.72, 2.35, C_DARK, RM_DARKM, { axis: 'z', rx: 0.25 });

  // Windshield & side windows (glass)
  const mkPane = (pts) => {
    const g = new THREE.BufferGeometry();
    const [a, c0, c1, d] = pts;
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c0, ...c1, ...a, ...c1, ...d], 3));
    b.glass(g, 0x1a2c3d);
  };
  mkPane([[-0.56, 1.48, 1.16], [0.56, 1.48, 1.16], [0.46, 1.80, 0.65], [-0.46, 1.80, 0.65]]); // windscreen
  for (const s of [-1, 1]) {
    mkPane([[s * 0.64, 1.36, -0.85], [s * 0.66, 1.36, 0.75], [s * 0.56, 1.78, 0.65], [s * 0.52, 1.74, -0.85]]);
    mkPane([[s * 0.58, 1.36, -1.65], [s * 0.64, 1.36, -0.92], [s * 0.52, 1.72, -0.92], [s * 0.46, 1.58, -1.65]]);
  }

  // Garba Air livery decals
  b.artQuad([[0.69, 0.94, -0.3], [0.66, 0.94, 0.85], [0.66, 1.18, 0.85], [0.69, 1.18, -0.3]], 256, 64, (g, w, h) => {
    g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, w, h);
    drawGarbaRibbon(g, w, h * 0.25);
    g.fillStyle = '#7a192e'; g.font = '800 26px "Baloo Bhai 2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ગરબા એર · C-GJGO', w / 2, h * 0.64);
  });
  b.artQuad([[-0.66, 0.94, 0.85], [-0.69, 0.94, -0.3], [-0.69, 1.18, -0.3], [-0.66, 1.18, 0.85]], 256, 64, (g, w, h) => {
    g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, w, h);
    drawGarbaRibbon(g, w, h * 0.25);
    g.fillStyle = '#7a192e'; g.font = '800 26px "Baloo Bhai 2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('GARBA AIR · C-GJGO', w / 2, h * 0.64);
  });

  // Navigation / Strobe / Beacon / Landing lights
  b.lamp(L_PORT, 0xff2222, 5.65, 1.97, 0.65, 0.08);
  b.lamp(L_STBD, 0x20ff66, -5.65, 1.97, 0.65, 0.08);
  b.lamp(L_TAIL, 0xfff8e0, 0, 1.62, -4.42, 0.06);
  b.lamp(L_STROBE, 0xffffff, 5.65, 1.97, 0.42, 0.08);
  b.lamp(L_STROBE, 0xffffff, -5.65, 1.97, 0.42, 0.08);
  b.lamp(L_BEACON, 0xff1e22, 0, 2.92, -3.95, 0.085);
  b.lamp(L_LAND, 0xfff3d0, 2.2, 1.76, 1.06, 0.11, 1, 1, 0.5);

  // Moving parts: ailerons, flaps, elevator, rudder, noseGear, prop
  for (const s of [-1, 1]) {
    const key = s > 0 ? 'lAil' : 'rAil';
    b.box(key, 2.05, 0.06, 0.34, 0, 0, -0.17, C_SAFFRON, RM_PAINT);
  }
  for (const s of [-1, 1]) b.box('flaps', 2.25, 0.065, 0.38, s * 1.68, 0, -0.19, C_CREAM, RM_PAINT);
  b.box('elev', 3.25, 0.055, 0.34, 0, 0, -0.17, C_CREAM, RM_PAINT);
  b.box('rud', 0.06, 1.32, 0.48, 0, 0.66, -0.24, C_MAROON, RM_PAINT);

  // Nose gear (steers at (0, 0.72, 2.25))
  b.bar('noseGear', [0, 0, 0], [0, -0.5, 0.04], 0.04, C_ALUM, RM_METAL);
  b.wheel('noseGear', 0, -0.52, 0.04, 0.2, 0.13);
  b.cyl('noseGear', 0.1, 0.04, 0.6, 0, -0.49, 0.0, C_SAFFRON, RM_PAINT, { axis: 'z', seg: 9 });

  // 3-blade propeller + spinner at (0, 1.08, 3.16)
  b.cyl('prop', 0.02, 0.21, 0.42, 0, 0, 0.21, C_ALUM, RM_METAL, { axis: 'z', seg: 16 });
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3);
    const blade = new THREE.BoxGeometry(0.14, 0.94, 0.028);
    blade.rotateY(0.32); blade.translate(0, 0.56, 0.14); blade.rotateZ(a);
    b.push('prop', blade, (x, y) => (Math.hypot(x, y) > 0.92 ? C_GOLD : C_DARK), RM_DARKM);
  }

  return buildModelFromBuilder(b, {
    cockpitPos: [0.26, 1.72, 0.08],
    lAilPos: [4.0, 1.87, -0.10],
    rAilPos: [-4.0, 1.87, -0.10],
    flapsPos: [0, 1.78, -0.12],
    elevPos: [0, 1.46, -3.95],
    rudPos: [0, 1.52, -3.65],
    noseGearPos: [0, 0.72, 2.25],
    propPos: [0, 1.08, 3.16],
    isJet: false,
  });
}

// ============================================================ Garba Air Jet (C-GRBA)
function buildJetAircraft(airline = 'ga') {
  const b = new MeshBuild(1024, 512), LV = LIV[airline] || LIV.ga, A1 = LV.a1, A2 = LV.a2;
  const N = 28;
  // Smooth airliner fuselage: z from -16.8 (APU tail) to +16.8 (radome nose)
  const fuseSpec = [
    [-16.8, 3.55, 0.16, 0.16, 0.16],
    [-15.4, 3.42, 0.42, 0.48, 0.40],
    [-12.6, 3.22, 0.96, 1.06, 0.88],
    [-9.2, 3.04, 1.48, 1.58, 1.36],
    [-5.0, 2.95, 1.74, 1.80, 1.60],
    [0.0, 2.95, 1.76, 1.82, 1.60],
    [6.5, 2.95, 1.76, 1.82, 1.60],
    [10.2, 2.92, 1.64, 1.72, 1.52],
    [12.8, 2.82, 1.34, 1.46, 1.28],
    [14.4, 2.66, 0.96, 1.06, 0.94],
    [15.7, 2.46, 0.56, 0.60, 0.54],
    [16.65, 2.34, 0.18, 0.18, 0.18],
  ];
  const rings = fuseSpec.map(([z, cy, rx, rt, rb]) => {
    const ring = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
      ring.push([cs * rx, cy + sn * (sn >= 0 ? rt : rb), z]);
    }
    return ring;
  });
  const jetPaint = (x, y, z) => {
    if (z < -16.1) return C_DARK; // APU exhaust cone
    if (y < 2.28 && Math.abs(x) < 1.15 && ((z > 12.2 && z < 14.3) || (z > -1.8 && z < 0.8))) return C_DARK; // wheel bay shadow
    if (y < 2.22) return C_BELLY;
    // Sweeping saffron & maroon cheatline rising into tail
    const bandY = 2.48 + Math.max(0, (-7 - z) * 0.14);
    if (y > bandY && y < bandY + 0.16) return A2;
    if (y >= bandY - 0.14 && y <= bandY) return A1;
    if (z < -10.5 && y > 3.2) return A1;
    return C_WHITE;
  };
  b.push('airframe', buildLoftGeo(rings, true), jetPaint, (x, y, z) => (z < -16.1 ? RM_DARKM : RM_PAINT));

  // Swept wings + blended winglets + flap track fairings + underwing nacelles
  for (const s of [-1, 1]) {
    const wingSts = [
      { x: s * 1.45, y: 2.02, zLE: 3.4, chord: 6.1, thick: 0.13, twist: 0.03, cutoff: 0.78 },
      { x: s * 5.2, y: 2.34, zLE: 1.5, chord: 4.3, thick: 0.115, twist: 0.02, cutoff: 0.78 },
      { x: s * 10.2, y: 2.78, zLE: -1.1, chord: 2.8, thick: 0.10, twist: 0.01, cutoff: 0.78 },
      { x: s * 14.8, y: 3.20, zLE: -3.55, chord: 1.55, thick: 0.085, twist: -0.01, cutoff: 0.94 },
      { x: s * 15.5, y: 4.55, zLE: -4.25, chord: 0.85, thick: 0.07, twist: -0.02, cutoff: 0.96 }, // blended winglet
    ];
    b.push('airframe', buildAirfoilLoft(s, wingSts, 9), (x, y, z) => {
      if (Math.abs(x) > 14.7) return y > 3.85 ? A2 : A1;
      return C_WHITE;
    }, RM_PAINT);

    // Flap track fairings under wing
    for (const [fx, fy, fz] of [[s * 4.2, 1.98, -1.6], [s * 7.6, 2.34, -2.5], [s * 11.2, 2.68, -3.2]]) {
      b.cyl('airframe', 0.14, 0.05, 1.75, fx, fy, fz, C_BELLY, RM_PAINT, { axis: 'z', seg: 9 });
    }

    // Underwing turbofan nacelle + pylon
    const nx = s * 5.2, ny = 1.46, nz = 1.75;
    b.box('airframe', 0.34, 0.95, 2.5, nx, 2.02, 1.45, C_BELLY, RM_PAINT, { rx: 0.06 }); // pylon
    const nacProf = [
      [0.62, -1.85], [0.84, -1.35], [1.06, -0.35], [1.09, 0.65], [1.02, 1.48],
      [0.92, 1.56], [0.83, 1.44], [0.82, 0.65], [0.80, -0.6], [0.62, -1.85],
    ];
    const cowl = new THREE.LatheGeometry(nacProf.map(([r, z]) => new THREE.Vector2(r, z)), 24);
    cowl.rotateX(Math.PI / 2); cowl.translate(nx, ny, nz);
    b.push('airframe', cowl, (x, y, z) => {
      const r = Math.hypot(x - nx, y - ny);
      if (z > nz + 1.38 && r > 0.8) return C_ALUM; // brushed intake lip
      if (z < nz - 1.3) return C_STEEL; // exhaust nozzle
      return y < ny - 0.1 ? C_BELLY : C_WHITE;
    }, (x, y, z) => (z > nz + 1.38 || z < nz - 1.3 ? RM_METAL : RM_PAINT));
    // Exhaust core plug
    b.cyl('airframe', 0.28, 0.06, 1.05, nx, ny, nz - 1.95, C_DARK, RM_DARKM, { axis: 'z', seg: 14 });
    // Saffron/Maroon engine band
    b.cyl('airframe', 1.095, 1.095, 0.22, nx, ny, nz + 0.15, A1, RM_PAINT, { axis: 'z', seg: 24, open: true });
    b.cyl('airframe', 1.098, 1.098, 0.11, nx, ny, nz + 0.34, A2, RM_PAINT, { axis: 'z', seg: 24, open: true });
  }

  // Swept vertical stabilizer (with Garba Air tail fin) & horizontal stabilizers
  b.push('airframe', buildFinLoft([
    { y: 4.15, zLE: -10.0, chord: 5.8, thick: 0.09, cutoff: 0.72 },
    { y: 6.8, zLE: -12.6, chord: 4.2, thick: 0.085, cutoff: 0.72 },
    { y: 9.6, zLE: -14.8, chord: 2.7, thick: 0.075, cutoff: 0.92 },
  ], 7), (x, y) => (y > 8.6 ? A2 : A1), RM_PAINT);
  for (const s of [-1, 1]) {
    b.push('airframe', buildAirfoilLoft(s, [
      { x: s * 0.45, y: 3.65, zLE: -12.5, chord: 3.2, thick: 0.09, camber: 0, cutoff: 0.7 },
      { x: s * 5.6, y: 4.15, zLE: -14.9, chord: 1.5, thick: 0.08, camber: 0, cutoff: 0.85 },
    ], 6), C_WHITE, RM_PAINT);
  }

  // Cockpit interior + glareshield + seats
  for (const s of [-1, 1]) {
    b.box('airframe', 0.50, 0.14, 0.48, s * 0.48, 2.72, 13.55, C_SEAT, RM_TRIM);
    b.box('airframe', 0.48, 0.62, 0.12, s * 0.48, 3.04, 13.32, C_SEAT, RM_TRIM, { rx: -0.14 });
  }
  b.box('airframe', 1.95, 0.48, 0.34, 0, 2.95, 14.35, C_DARK, RM_MATTE);
  b.box('airframe', 2.04, 0.06, 0.45, 0, 3.20, 14.42, C_DARK, RM_MATTE);
  // Passenger interior cabin window frame around seat 12A (port side x = +1.52, y = 3.08, z = -3.8)
  const wx = 1.62, wy = 3.08, wz = -3.8;
  b.box('airframe', 0.08, 0.22, 1.35, wx, wy + 0.34, wz, 0xe8e4da, RM_TRIM);
  b.box('airframe', 0.08, 0.28, 1.35, wx, wy - 0.36, wz, 0xe8e4da, RM_TRIM);
  b.box('airframe', 0.08, 0.52, 0.45, wx, wy, wz - 0.46, 0xe8e4da, RM_TRIM);
  b.box('airframe', 0.08, 0.52, 0.45, wx, wy, wz + 0.46, 0xe8e4da, RM_TRIM);

  // Cockpit wrap windows + row of cabin windows (glass)
  const cockPts = [
    [-0.98, 3.22, 14.65], [-0.42, 3.24, 14.95], [0.42, 3.24, 14.95], [0.98, 3.22, 14.65],
    [0.84, 3.68, 14.12], [0.36, 3.74, 14.28], [-0.36, 3.74, 14.28], [-0.84, 3.68, 14.12],
  ];
  for (let i = 0; i < 3; i++) {
    const a = cockPts[i], d = cockPts[i + 1], c = cockPts[6 - i], e = cockPts[7 - i];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...d, ...c, ...a, ...c, ...e], 3));
    b.glass(g, 0x101c28);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const z = -8.4 + i * 1.15;
      if (s > 0 && Math.abs(z - wz) < 0.3) continue; // leave window seat 12A open & crystal clear!
      const wg = new THREE.PlaneGeometry(0.30, 0.40);
      wg.rotateY(s * Math.PI / 2); wg.translate(s * 1.755, 3.10, z);
      b.glass(wg, 0x0e1822);
    }
  }

  // Garba Air livery & registration decals
  const brandDraw = (guFirst) => (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = LV.ink; g.font = '800 54px "Baloo Bhai 2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(airline !== 'ga' ? LV.title : guFirst ? 'ગરબા એર · GARBA AIR' : 'GARBA AIR · ગરબા એર', w / 2, h * 0.48);
    if (airline === 'ga') drawGarbaRibbon(g, w, h * 0.16);
  };
  b.artQuad([[1.76, 3.55, 2.2], [1.76, 3.55, 10.6], [1.56, 4.18, 10.6], [1.56, 4.18, 2.2]], 512, 64, brandDraw(true));
  b.artQuad([[-1.76, 3.55, 10.6], [-1.76, 3.55, 2.2], [-1.56, 4.18, 2.2], [-1.56, 4.18, 10.6]], 512, 64, brandDraw(false));
  // Tailfin Garba mandala on both sides
  const tailDraw = (g, w, h) => {
    g.clearRect(0, 0, w, h);
    drawEmblem(g, w * 0.5, h * 0.5, Math.min(w, h) * 0.44, airline);
  };
  b.artQuad([[0.28, 5.2, -15.4], [0.28, 5.2, -12.4], [0.20, 8.2, -13.6], [0.20, 8.2, -16.6]], 256, 256, tailDraw);
  b.artQuad([[-0.28, 5.2, -12.4], [-0.28, 5.2, -15.4], [-0.20, 8.2, -16.6], [-0.20, 8.2, -13.6]], 256, 256, tailDraw);
  // Registration C-GRBA
  const regDraw = (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = airline === 'ga' ? '#f49619' : LV.ink; g.font = '800 42px "Baloo Bhai 2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(LV.reg, w / 2, h / 2);
  };
  b.artQuad([[1.22, 2.95, -11.4], [1.46, 2.95, -9.2], [1.46, 3.45, -9.2], [1.22, 3.45, -11.4]], 256, 64, regDraw);
  b.artQuad([[-1.46, 2.95, -9.2], [-1.22, 2.95, -11.4], [-1.22, 3.45, -11.4], [-1.46, 3.45, -9.2]], 256, 64, regDraw);

  // Navigation, Strobe, Anti-collision Beacon & Landing Lights
  b.lamp(L_PORT, 0xff2222, 15.5, 4.58, -4.45, 0.14);
  b.lamp(L_STBD, 0x20ff66, -15.5, 4.58, -4.45, 0.14);
  b.lamp(L_TAIL, 0xfff8e0, 0, 3.68, -16.88, 0.11);
  b.lamp(L_STROBE, 0xffffff, 15.5, 4.58, -4.75, 0.15);
  b.lamp(L_STROBE, 0xffffff, -15.5, 4.58, -4.75, 0.15);
  b.lamp(L_BEACON, 0xff1e22, 0, 4.82, 2.0, 0.14);
  b.lamp(L_BEACON, 0xff1e22, 0, 1.32, -1.0, 0.13);
  b.lamp(L_LAND, 0xfff4d4, 2.1, 2.1, 3.2, 0.17, 1, 1, 0.6);
  b.lamp(L_LAND, 0xfff4d4, -2.1, 2.1, 3.2, 0.17, 1, 1, 0.6);

  // Control surfaces
  for (const s of [-1, 1]) {
    b.box(s > 0 ? 'lAil' : 'rAil', 3.4, 0.08, 0.52, 0, 0, -0.26, C_WHITE, RM_PAINT, { ry: -s * 0.36 });
    b.box('flaps', 6.4, 0.11, 0.92, s * 5.8, 0, -0.35, C_WHITE, RM_PAINT, { ry: -s * 0.36 });
  }
  b.box('elev', 9.6, 0.08, 0.56, 0, 0, -0.28, C_WHITE, RM_PAINT);
  b.box('rud', 0.12, 4.8, 1.05, 0, 2.4, -0.52, A2, RM_PAINT, { rx: -0.52 });

  // Retractable Tricycle Landing Gear (pivots around top attachment points)
  b.bar('noseGear', [0, 0, 0], [0, -1.35, 0.08], 0.1, C_ALUM, RM_METAL);
  b.wheel('noseGear', -0.14, -1.42, 0.08, 0.36, 0.16);
  b.wheel('noseGear', 0.14, -1.42, 0.08, 0.36, 0.16);
  b.lamp(L_LAND, 0xfff4d4, 0, -0.95, 0.16, 0.12, 1, 1, 0.5, 'noseGearLamp');

  for (const s of [-1, 1]) {
    const key = s > 0 ? 'lGear' : 'rGear';
    b.bar(key, [0, 0, 0], [0, -1.56, 0], 0.13, C_ALUM, RM_METAL);
    b.bar(key, [-s * 0.7, -0.2, 0], [0, -1.25, 0], 0.07, C_STEEL, RM_METAL);
    b.wheel(key, -0.24, -1.62, 0, 0.54, 0.24);
    b.wheel(key, 0.24, -1.62, 0, 0.54, 0.24);
  }

  // Twin spinning 18-blade turbofan assemblies
  for (const s of [-1, 1]) {
    const key = s > 0 ? 'lFan' : 'rFan';
    b.cyl(key, 0.02, 0.24, 0.44, 0, 0, 0.18, C_DARK, RM_DARKM, { axis: 'z', seg: 14 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const blade = new THREE.BoxGeometry(0.11, 0.62, 0.022);
      blade.rotateY(0.55); blade.translate(0, 0.47, 0); blade.rotateZ(a);
      b.push(key, blade, C_STEEL, RM_METAL);
    }
  }

  return buildModelFromBuilder(b, {
    cockpitPos: [0.48, 3.36, 13.75],
    windowPos: [1.38, 3.08, -3.8],
    lAilPos: [12.3, 2.98, -3.95],
    rAilPos: [-12.3, 2.98, -3.95],
    flapsPos: [0, 2.34, -2.15],
    elevPos: [0, 3.9, -15.95],
    rudPos: [0, 4.35, -14.8],
    noseGearPos: [0, 1.78, 13.8],
    lGearPos: [2.35, 2.16, -0.75],
    rGearPos: [-2.35, 2.16, -0.75],
    lFanPos: [5.2, 1.46, 2.75],
    rFanPos: [-5.2, 1.46, 2.75],
    isJet: true,
  });
}

function buildModelFromBuilder(b, meta) {
  const root = new THREE.Group();
  const bodyMat = makePlaneMaterial();
  const glassMat = new THREE.MeshStandardMaterial({
    vertexColors: true, transparent: true, opacity: 0.5, roughness: 0.06, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide,
  });
  const artMat = new THREE.MeshStandardMaterial({ map: b.tex, transparent: true, alphaTest: 0.08, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide });
  const uL = { value: [0.8, 0.8, 0.8, 0, 0, 0] };
  const lampMat = makeLampMaterial(uL);

  const mk = (bucket, mat, pos, cast = true) => {
    const geo = b.merge(bucket);
    if (!geo) return null;
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast; m.receiveShadow = true;
    if (pos) m.position.set(...pos);
    root.add(m);
    return m;
  };

  mk('airframe', bodyMat, null, true);
  mk('glass', glassMat, null, false);
  mk('art', artMat, null, false);
  mk('lamp', lampMat, null, false);

  // Live cockpit instrument panel texture
  const dashCv = document.createElement('canvas');
  dashCv.width = 256; dashCv.height = 128;
  const dashCtx = dashCv.getContext('2d');
  const dashTex = new THREE.CanvasTexture(dashCv);
  dashTex.colorSpace = THREE.SRGBColorSpace;
  const dashMat = new THREE.MeshBasicMaterial({ map: dashTex });
  const dashMesh = new THREE.Mesh(new THREE.PlaneGeometry(meta.isJet ? 1.55 : 0.96, meta.isJet ? 0.36 : 0.28), dashMat);
  dashMesh.position.set(meta.isJet ? 0 : 0, meta.isJet ? 2.98 : 1.32, meta.isJet ? 14.17 : 1.03);
  dashMesh.rotation.y = Math.PI;
  root.add(dashMesh);

  const parts = {
    lAil: mk('lAil', bodyMat, meta.lAilPos),
    rAil: mk('rAil', bodyMat, meta.rAilPos),
    flaps: mk('flaps', bodyMat, meta.flapsPos),
    elev: mk('elev', bodyMat, meta.elevPos),
    rud: mk('rud', bodyMat, meta.rudPos),
    noseGear: mk('noseGear', bodyMat, meta.noseGearPos),
    lGear: mk('lGear', bodyMat, meta.lGearPos),
    rGear: mk('rGear', bodyMat, meta.rGearPos),
    prop: mk('prop', bodyMat, meta.propPos),
    lFan: mk('lFan', bodyMat, meta.lFanPos),
    rFan: mk('rFan', bodyMat, meta.rFanPos),
  };

  // Optional nose gear landing light attached to nose gear
  const nglGeo = b.merge('noseGearLamp');
  if (nglGeo && parts.noseGear) parts.noseGear.add(new THREE.Mesh(nglGeo, lampMat));

  // Prop blur disc
  let blurMesh = null;
  if (!meta.isJet) {
    const bm = new THREE.MeshBasicMaterial({ color: 0xd0d6de, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    blurMesh = new THREE.Mesh(new THREE.CircleGeometry(1.06, 24), bm);
    blurMesh.position.set(meta.propPos[0], meta.propPos[1], meta.propPos[2] + 0.16);
    root.add(blurMesh);
  }

  let tris = 0;
  root.traverse(o => { if (o.isMesh && o.geometry) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });

  return {
    group: root, parts, glassMat, uL, blurMesh, dashCv, dashCtx, dashTex, meta, tris: Math.round(tris),
    dispose() {
      root.removeFromParent();
      root.traverse(o => { if (o.isMesh) o.geometry?.dispose(); });
      for (const m of [bodyMat, glassMat, artMat, lampMat, dashMat, blurMesh?.material]) m?.dispose();
      b.tex.dispose(); dashTex.dispose();
    },
  };
}

// ============================================================ Boeing 777-200ER (GLB) and airline liveries
export const LIV = {
  ga: { name: 'Garba Air', title: 'ગરબા એર · GARBA AIR', a1: 0x7a192e, a2: 0xf49619, ink: '#7a192e', engine: 0xffffff, reg: 'C-GRBA' },
  ac: { name: 'Air Canada', title: 'AIR CANADA', a1: 0x101216, a2: 0x101216, ink: '#101216', engine: 0x2b2f35, reg: 'C-FGJA' },
  ws: { name: 'WestJet', title: 'WESTJET', a1: 0x0b2b4c, a2: 0x00a9b5, ink: '#0b2b4c', engine: 0xffffff, reg: 'C-GWJG' },
};
const hex = v => '#' + v.toString(16).padStart(6, '0');
// an eleven-point maple leaf, drawn as straight segments
const LEAF = [[0, -1], [.18, -.62], [.38, -.72], [.3, -.22], [.62, -.5], [.68, -.33], [.95, -.38], [.82, -.02], [.95, .08], [.45, .42], [.52, .6], [.06, .52], [.08, 1]];
function mapleLeaf(g, cx, cy, r, col) {
  g.fillStyle = col; g.beginPath();
  const pts = [...LEAF, ...LEAF.slice(1).reverse().map(([x, y]) => [-x, y])];
  pts.forEach(([x, y], i) => i ? g.lineTo(cx + x * r, cy + y * r) : g.moveTo(cx + x * r, cy + y * r));
  g.closePath(); g.fill();
}
function drawEmblem(g, cx, cy, r, airline) {
  if (airline === 'ga') return drawGarbaLogo(g, cx, cy, r);
  if (airline === 'ac') {
    g.strokeStyle = '#d5142f'; g.lineWidth = r * .14; g.beginPath(); g.arc(cx, cy, r * .9, 0, Math.PI * 2); g.stroke();
    return mapleLeaf(g, cx, cy, r * .66, '#d5142f');
  }
  // angular leaf made of flat shards
  const tri = (col, a, b, c) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx + a[0] * r, cy + a[1] * r); g.lineTo(cx + b[0] * r, cy + b[1] * r); g.lineTo(cx + c[0] * r, cy + c[1] * r); g.closePath(); g.fill(); };
  tri('#00a9b5', [0, -1], [-.34, .1], [0, .35]); tri('#7fd8de', [0, -1], [.34, .1], [0, .35]);
  tri('#ffffff', [-.95, -.3], [-.3, .02], [-.08, .46]); tri('#00a9b5', [.95, -.3], [.3, .02], [.08, .46]);
  tri('#7fd8de', [-.75, .45], [-.1, .34], [-.05, .62]); tri('#ffffff', [.75, .45], [.1, .34], [.05, .62]);
  tri('#00a9b5', [-.06, .5], [.06, .5], [0, 1]);
}

const Z0 = -31.85, Z1 = 31.85, Y0 = 2.4, Y1 = 8.9, TZ0 = -31.1, TZ1 = -18.8, TY0 = 7.7, TY1 = 18.4;
// side-projected UVs: the left side of the atlas reads nose to tail, the right side tail to nose, so lettering is never mirrored
function sideUV(geo, z0, z1, y0, y1, stacked) {
  const P = geo.attributes.position, uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i += 3) {
    const left = P.getX(i) + P.getX(i + 1) + P.getX(i + 2) >= 0;
    for (let k = i; k < i + 3; k++) {
      const z = P.getZ(k), u = clamp(left ? (z1 - z) / (z1 - z0) : (z - z0) / (z1 - z0), 0, 1), v = clamp((P.getY(k) - y0) / (y1 - y0), 0, 1);
      uv[k * 2] = stacked ? u : u * .5 + (left ? 0 : .5);
      uv[k * 2 + 1] = stacked ? v * .5 + (left ? .5 : 0) : v;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function liveryTexture(w, h, draw) {
  const k = LEAN ? .5 : 1, cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k;
  const g = cv.getContext('2d'); g.scale(k, k); draw(g);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LEAN ? 4 : 8; return t;
}
function fuselageTexture(airline) {
  const L = LIV[airline];
  return liveryTexture(1024, 384, g => {
    for (const left of [true, false]) {
      g.save(); g.translate(0, left ? 0 : 192); g.beginPath(); g.rect(0, 0, 1024, 192); g.clip();
      const X_ = z => (left ? Z1 - z : z - Z0) / (Z1 - Z0) * 1024, Y_ = y => (Y1 - y) / (Y1 - Y0) * 192;
      const poly = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([z, y], i) => i ? g.lineTo(X_(z), Y_(y)) : g.moveTo(X_(z), Y_(y))); g.closePath(); g.fill(); };
      g.fillStyle = '#f2f4f7'; g.fillRect(0, 0, 1024, 192);
      if (airline === 'ac') {
        poly('#101216', [[-32, 2.4], [32, 2.4], [32, 3.9], [-18, 3.9], [-32, 6.2]]); // black belly sweeping into the tail
        poly('#101216', [[28.2, 6.0], [29.2, 6.95], [31, 6.85], [31.4, 6.1]]); // cockpit mask
      } else if (airline === 'ws') {
        poly('#0b2b4c', [[-32, 2.4], [-6, 2.4], [-20, 4.2], [-32, 8.9]]);
        poly('#00a9b5', [[-6, 2.4], [2, 2.4], [-22, 5.4], [-32, 9], [-32, 8], [-20, 4.2]]);
      } else {
        poly(hex(L.a2), [[31, 5.5], [-18, 5.5], [-32, 8.4], [-32, 7.6], [-18, 5.0], [31, 5.0]]);
        poly(hex(L.a1), [[31, 5.0], [-18, 5.0], [-32, 7.6], [-32, 6.8], [-18, 4.5], [31, 4.5]]);
      }
      // titles above the window row; squeezed because a metre is wider in pixels up than along
      g.save(); g.translate(X_(15), Y_(7.45)); g.scale((1024 / (Z1 - Z0)) / (192 / (Y1 - Y0)), 1);
      g.fillStyle = L.ink; g.font = `800 ${airline === 'ga' ? 34 : 44}px "Baloo Bhai 2",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(L.title, 0, 0, 500); g.restore();
      g.save(); g.translate(X_(-17), Y_(5.5)); g.scale(.55, 1); g.fillStyle = airline === 'ga' ? '#fff6e2' : '#4a5058'; g.font = '700 18px Arial,sans-serif'; g.textAlign = 'center'; g.fillText(L.reg, 0, 0); g.restore();
      // doors
      g.strokeStyle = 'rgba(70,80,95,.55)'; g.lineWidth = 1.5; for (const z of [24.5, 9, -8, -19.5]) g.strokeRect(X_(z) - 9, Y_(7), 18, Y_(4.9) - Y_(7));
      g.restore();
    }
  });
}
function tailTexture(airline) {
  const L = LIV[airline];
  return liveryTexture(512, 256, g => {
    for (const left of [true, false]) {
      g.save(); g.translate(left ? 0 : 256, 0); g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
      g.fillStyle = hex(L.a1); g.fillRect(0, 0, 256, 256);
      if (airline === 'ga') { g.fillStyle = hex(L.a2); g.fillRect(0, 0, 256, 56); }
      drawEmblem(g, left ? 140 : 116, 132, airline === 'ws' ? 100 : 66, airline);
      g.restore();
    }
  });
}

let b777Load = null;
export function loadB777() {
  return b777Load ||= new Promise((res, rej) => leanLoad(new GLTFLoader()).setMeshoptDecoder(MeshoptDecoder).load(import.meta.env.BASE_URL + 'models/plane/b777.glb', res, undefined, rej)).then(g => { leanModel(g.scene, 1024);
    const out = {}; g.scene.updateMatrixWorld(true);
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      // the file stores quantised integers; bake them to metres once and keep that copy
      const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, geo = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'color']) {
        const a = src.attributes[name]; if (!a) continue; const f = new Float32Array(a.count * 3);
        for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
        geo.setAttribute(name, new THREE.BufferAttribute(f, 3));
      }
      geo.applyMatrix4(o.matrixWorld); geo.normalizeNormals(); facesOut(geo);
      const key = o.name.split('_')[0] || o.parent?.name;
      out[key] = out[key] ? mergeGeometries([out[key], geo]) : geo;
      o.geometry.dispose(); o.material.dispose();
    });
    if (!out.fuselage || !out.tail) throw Error('b777.glb: expected fuselage and tail meshes');
    return out;
  }).catch(e => { b777Load = null; throw e; });
}

// some faces of the source model are wound inwards, which would show the far side through the near one
function facesOut(geo) {
  const P = geo.attributes.position.array, N = geo.attributes.normal?.array, C = geo.attributes.color?.array; if (!N) return; let c = 0;
  const swap = (a, i) => { for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } };
  for (let i = 0; i < P.length; i += 9) {
    const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2];
    const d = (ay * bz - az * by) * (N[i] + N[i + 3] + N[i + 6]) + (az * bx - ax * bz) * (N[i + 1] + N[i + 4] + N[i + 7]) + (ax * by - ay * bx) * (N[i + 2] + N[i + 5] + N[i + 8]);
    if (d < 0) { swap(P, i); swap(N, i); if (C) swap(C, i); c++; }
  }
  geo.userData.flipped = c / (P.length / 9);
}

function trailGeo(x, y, z0, len, w0, w1) { // two crossed ribbons that widen and fade
  const pos = [], col = [], N = 12;
  const at = (i, s, vert) => { const t = i / N, w = w0 + (w1 - w0) * t; pos.push(x + (vert ? 0 : s * w), y + (vert ? s * w : 0), z0 - len * t); col.push(1, 1, 1, i ? (1 - t) * .55 : 0); };
  for (const vert of [false, true]) for (let i = 0; i < N; i++) { at(i, -1, vert); at(i, 1, vert); at(i + 1, 1, vert); at(i, -1, vert); at(i + 1, 1, vert); at(i + 1, -1, vert); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); return g;
}

export function buildB777(src, airline = 'ga') {
  const L = LIV[airline] || LIV.ga, root = new THREE.Group(), mats = [], geos = [], texs = [];
  const std = o => { const m = new THREE.MeshStandardMaterial({ roughness: .34, metalness: .25, envMapIntensity: 1.2, ...o }); mats.push(m); return m; };
  const add = (geo, mat, parent = root, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = cast; geos.push(geo); parent.add(m); return m; };
  const fTex = fuselageTexture(airline), tTex = tailTexture(airline); texs.push(fTex, tTex);
  const glassMat = std({ color: 0x101b27, roughness: .08, metalness: .5 });
  let gear = null;
  for (const [key, g0] of Object.entries(src)) {
    const geo = g0.clone(); let mat;
    if (key === 'fuselage') { geo.deleteAttribute('color'); sideUV(geo, Z0, Z1, Y0, Y1, true); mat = std({ map: fTex }); }
    else if (key === 'tail') { geo.deleteAttribute('color'); sideUV(geo, TZ0, TZ1, TY0, TY1, false); mat = std({ map: tTex }); }
    else if (key === 'window') { geo.deleteAttribute('color'); mat = glassMat; }
    else mat = std({ vertexColors: !!geo.attributes.color, color: key === 'engine' ? L.engine : key === 'other' ? 0xd5dae0 : 0xffffff, roughness: key === 'gear' ? .7 : .36, metalness: key === 'engine' ? .5 : .25 });
    const m = add(geo, mat); if (key === 'gear') gear = m;
  }

  // flap panels along the trailing edge, hinged at their front
  const white = std({ color: 0xcdd3da });
  const flaps = [];
  for (const sd of [1, -1]) for (const [xa, ya, za, xb, yb, zb] of [[3.3, 4.15, -2.3, 8, 4.6, -2.7], [10.9, 5.1, -3.3, 17, 5.85, -4.9]]) {
    const dx = xb - xa, len = Math.hypot(dx, yb - ya, zb - za), geo = new THREE.BoxGeometry(len, .14, 1.9).translate(0, 0, -.95);
    geo.rotateZ(sd * Math.atan2(yb - ya, dx)); geo.rotateY(sd * -Math.atan2(zb - za, dx));
    const pivot = new THREE.Group(); pivot.position.set(sd * (xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2); root.add(pivot);
    add(geo, white, pivot, false); pivot.userData.z = pivot.position.z; flaps.push(pivot);
  }

  // fans, reverser gap and heat shimmer for both engines
  const fanMat = std({ color: 0x3c434d, metalness: .8, roughness: .3 }), darkMat = std({ color: 0x15171b, roughness: .8 }), fans = [], sleeves = [];
  const blades = []; for (let i = 0; i < 22; i++) blades.push(new THREE.BoxGeometry(.2, 1.05, .04).rotateY(.6).translate(0, .78, 0).rotateZ(i / 22 * Math.PI * 2));
  const spinner = new THREE.ConeGeometry(.42, .8, 16).rotateX(Math.PI / 2).translate(0, 0, .25).toNonIndexed();
  const fanGeo = mergeGeometries([...blades.map(b => b.toNonIndexed()), spinner]); for (const b of blades) b.dispose(); spinner.dispose(); geos.push(fanGeo);
  const haze = new THREE.MeshBasicMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); mats.push(haze);
  const hazes = [];
  for (const sd of [1, -1]) {
    const f = new THREE.Mesh(fanGeo, fanMat); f.position.set(sd * 9.46, 2.95, 10.35); root.add(f); fans.push(f);
    const sl = add(new THREE.CylinderGeometry(2, 2, .8, 24, 1, true).rotateX(Math.PI / 2), darkMat, root, false); sl.position.set(sd * 9.46, 2.95, 7.3); sl.visible = false; sleeves.push(sl);
    const h = add(new THREE.CylinderGeometry(1.1, 2.6, 16, 12, 1, true).rotateX(Math.PI / 2), haze, root, false); h.position.set(sd * 9.46, 2.95, -8); hazes.push(h);
  }

  const trailMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); mats.push(trailMat);
  const trails = [1, -1].map(sd => { const m = add(trailGeo(sd * 9.46, 2.95, -6, LEAN ? 220 : 420, .7, 6), trailMat, root, false); m.visible = false; return m; });

  // lights
  const uL = { value: [.8, .8, .8, 0, 0, 0] }, lampMat = makeLampMaterial(uL); mats.push(lampMat);
  const b = new MeshBuild(4, 4); b.tex.dispose();
  b.lamp(L_PORT, 0xff2222, 29.6, 7.55, -9, .2); b.lamp(L_STBD, 0x20ff66, -29.6, 7.55, -9, .2); b.lamp(L_TAIL, 0xfff8e0, 0, 6.8, -31.6, .18);
  for (const s of [1, -1]) { b.lamp(L_STROBE, 0xffffff, s * 29.5, 7.55, -9.9, .22); b.lamp(L_LAND, 0xfff4d4, s * 3.4, 3.9, 9.4, .24, 1, 1, .6); }
  b.lamp(L_BEACON, 0xff1e22, 0, 8.95, 3, .2); b.lamp(L_BEACON, 0xff1e22, 0, 2.35, -1, .2);
  add(b.merge('lamp'), lampMat, root, false);

  // flight deck panel
  add(new THREE.BoxGeometry(2.3, .1, .6), darkMat, root, false).position.set(0, 6.05, 30.15);
  const dashCv = document.createElement('canvas'); dashCv.width = 256; dashCv.height = 128;
  const dashTex = new THREE.CanvasTexture(dashCv); dashTex.colorSpace = THREE.SRGBColorSpace; texs.push(dashTex);
  const dashMat = new THREE.MeshBasicMaterial({ map: dashTex }); mats.push(dashMat);
  const dash = add(new THREE.PlaneGeometry(1.6, .38), dashMat, root, false); dash.position.set(0, 5.8, 29.85); dash.rotation.y = Math.PI;

  let tris = 0; root.traverse(o => { if (o.isMesh) tris += o.geometry.attributes.position.count / 3; });
  return {
    group: root, parts: {}, glassMat, uL, blurMesh: null, dashCv, dashCtx: dashCv.getContext('2d'), dashTex, tris: Math.round(tris),
    meta: { b777: true, cockpitPos: [.6, 6.5, 28.9], windowPos: [3.4, 6.9, 1] },
    animate(s, dt, time) {
      const spin = (5 + s.rpm * 40) * dt; for (let i = 0; i < 2; i++) fans[i].rotation.z = (fans[i].rotation.z + (i ? -spin : spin)) % 6.2832;
      if (gear) { gear.visible = s.gearPos > .12; gear.position.y = (1 - s.gearPos) * 3.4; }
      for (const f of flaps) { f.visible = s.flapPos > .03; f.rotation.x = -.62 * s.flapPos; f.position.z = f.userData.z - s.flapPos * .7; }
      for (const q of sleeves) q.visible = !!s.reverse;
      haze.opacity = clamp(s.rpm - .25, 0, 1) * (.05 + .015 * Math.sin(time * 23));
      for (let i = 0; i < 2; i++) hazes[i].scale.x = hazes[i].scale.y = 1 + .06 * Math.sin(time * 31 + i * 2);
      trailMat.opacity = clamp((s.y - 900) / 60, 0, 1); for (const t of trails) t.visible = trailMat.opacity > 0;
    },
    dispose() { root.removeFromParent(); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); for (const t of texs) t.dispose(); },
  };
}

// ============================================================ Airfield scenery, drawn from the real aeroway data
function runwayTexture(name) {
  const k = LEAN ? .25 : .5, cv = document.createElement('canvas'); cv.width = 2048 * k; cv.height = 256 * k;
  const g = cv.getContext('2d'); g.scale(k, k);
  g.fillStyle = '#25282e'; g.fillRect(0, 0, 2048, 256);
  for (let i = 0; i < 1600; i++) { g.fillStyle = i % 3 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)'; g.fillRect((i * 197) % 2048, (i * 89) % 256, 8, 3); }
  g.fillStyle = 'rgba(12,13,16,0.42)'; g.fillRect(140, 86, 260, 84); g.fillRect(1648, 86, 260, 84); // touchdown rubber
  g.fillStyle = '#eceef2'; g.fillRect(12, 10, 2024, 6); g.fillRect(12, 240, 2024, 6);
  for (const x0 of [20, 1986]) for (let i = 0; i < 10; i++) g.fillRect(x0, 24 + i * 21.5, 42, 12);
  g.font = '800 54px "Baloo Bhai 2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const [n0, n1] = name.split('/');
  for (const [x, rot, txt] of [[126, Math.PI / 2, n0], [1922, -Math.PI / 2, n1]]) { g.save(); g.translate(x, 128); g.rotate(rot); g.fillText(txt, 0, 0); g.restore(); }
  for (const x of [320, 1700]) { g.fillRect(x, 58, 44, 18); g.fillRect(x, 180, 44, 18); }
  for (let x = 200; x < 1850; x += 64) g.fillRect(x, 124, 34, 8);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// parked aircraft stand on the apron beside the terminal
function parkingSpots() {
  const [tx, tz] = FIELD.terminal;
  let best = null, bd = 450;
  for (const p of FIELD.aprons) {
    let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; }
    x /= p.length / 2; z /= p.length / 2; const d = Math.hypot(x - tx, z - tz); if (d < bd) { bd = d; best = [x, z]; }
  }
  const [cx, cz] = best || [tx - 40, tz + 100];
  return [[cx - 55, cz], [cx + 5, cz + 8], [cx + 62, cz]];
}

function buildAirportScenery() {
  const group = new THREE.Group(), mats = [], texs = [], geos = [], parked = [], lights = [];
  const track = (g, m, t) => { if (g) geos.push(g); if (m) mats.push(m); if (t) texs.push(t); };
  const paved = (color, off) => new THREE.MeshStandardMaterial({ color, roughness: .84, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off, side: THREE.DoubleSide });
  const addL = (x, y, z, col, s = 1) => lights.push([x, y, z, col, s]);

  for (const r of FIELD.runways) {
    const len = Math.hypot(r.bx - r.ax, r.bz - r.az), ux = (r.bx - r.ax) / len, uz = (r.bz - r.az) / len, main = r.name === RUNWAY.name;
    const tex = runwayTexture(r.name), mat = paved(0xffffff, main ? -4 : -3); mat.map = tex;
    const geo = new THREE.PlaneGeometry(len, r.w).rotateX(-Math.PI / 2), m = new THREE.Mesh(geo, mat);
    m.position.set((r.ax + r.bx) / 2, main ? .045 : .035, (r.az + r.bz) / 2); m.rotation.y = Math.atan2(-uz, ux); m.receiveShadow = true; group.add(m); track(geo, mat, tex);
    const at = (s, o, col, sz = 1) => addL(r.ax + ux * s - uz * o, .35, r.az + uz * s + ux * o, col, sz);
    for (let d = 10; d < len; d += LEAN ? 90 : 65) for (const o of [-r.w / 2 - 1.5, r.w / 2 + 1.5]) at(d, o, d > len - 600 ? 0xffaa22 : 0xfff5d8);
    for (let o = -r.w / 2; o <= r.w / 2; o += 5.5) { at(-2, o, 0x24ff6a); at(len + 2, o, 0xff2a2a); }
    if (main) for (let d = 60; d <= 340; d += 70) for (const o of [-9, 0, 9]) at(-d, o, 0xfff2c8, 1.3);
  }

  // taxiways as merged ribbons, aprons as merged polygons
  const flat = [];
  for (const p of FIELD.taxi) for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz); if (l < .5) continue;
    flat.push(new THREE.PlaneGeometry(l + 8, 18).rotateX(-Math.PI / 2).rotateY(Math.atan2(-dz, dx)).translate(p[i] + dx / 2, .02, p[i + 1] + dz / 2));
  }
  for (const p of FIELD.aprons) {
    if (p.length < 6) continue; const v = []; for (let i = 0; i < p.length; i += 2) v.push(new THREE.Vector2(p[i], -p[i + 1]));
    flat.push(new THREE.ShapeGeometry(new THREE.Shape(v)).rotateX(-Math.PI / 2).translate(0, .015, 0));
  }
  if (flat.length) {
    const geo = mergeGeometries(flat), mat = paved(0x363a41, -2); for (const q of flat) q.dispose();
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; group.add(m); track(geo, mat);
  }

  // parked airliners in the two Canadian liveries and ours
  const park = (model, x, z, yaw) => { model.group.position.set(x, 0, z); model.group.rotation.y = yaw; model.group.traverse(o => { o.castShadow = false; }); group.add(model.group); parked.push(model); };
  const spots = parkingSpots(), [tx, tz] = FIELD.terminal;
  spots.slice(0, LEAN ? 2 : 3).forEach(([x, z], i) => park(buildJetAircraft(['ac', 'ws', 'ga'][i]), x, z, Math.atan2(tx - x, tz - z)));

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x8b929b, roughness: .5, metalness: .6 }), wsMat = new THREE.MeshStandardMaterial({ color: 0xff6b1a, roughness: .6, side: THREE.DoubleSide });
  const wx = RUNWAY.startX, wz = RUNWAY.startZ - 45, pGeo = new THREE.CylinderGeometry(.08, .1, 6, 8), cGeo = new THREE.CylinderGeometry(.16, .42, 2.2, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, 1.1);
  const pole = new THREE.Mesh(pGeo, poleMat), windsock = new THREE.Mesh(cGeo, wsMat); pole.position.set(wx, 3, wz); windsock.position.set(wx, 5.8, wz); group.add(pole, windsock); track(pGeo, poleMat); track(cGeo, wsMat);

  const lGeo = new THREE.OctahedronGeometry(.42, 0), lMat = new THREE.MeshBasicMaterial({ toneMapped: false }), lMesh = new THREE.InstancedMesh(lGeo, lMat, lights.length), baseCols = [];
  lMesh.frustumCulled = false;
  lights.forEach(([x, y, z, col, s], i) => { M0.makeTranslation(x, y, z); M0.scale(SC.setScalar(s)); lMesh.setMatrixAt(i, M0); const c = new THREE.Color(col); baseCols.push(c); lMesh.setColorAt(i, c); });
  group.add(lMesh); track(lGeo, lMat);

  return {
    group, lastNight: -1,
    update(night, windX, windZ) {
      if (windX || windZ) windsock.rotation.y = Math.atan2(windX, windZ);
      const q = Math.round(night * 20) / 20; if (q === this.lastNight) return; this.lastNight = q;
      for (let i = 0; i < baseCols.length; i++) lMesh.setColorAt(i, _C.copy(baseCols[i]).multiplyScalar(.12 + q * 2.4));
      if (lMesh.instanceColor) lMesh.instanceColor.needsUpdate = true;
    },
    dispose() { group.removeFromParent(); for (const m of parked) m.dispose(); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); for (const t of texs) t.dispose(); },
  };
}

// Built when the player is near (or flying), freed once well away. airport.js and the flight both call this.
export function airfield(G) {
  const F = G.focus || G.player, flying = !!G.plane?.on;
  const dx = F ? Math.max(FIELD.x0 - F.x, 0, F.x - FIELD.x1) : 0, dz = F ? Math.max(FIELD.z0 - F.z, 0, F.z - FIELD.z1) : 0, d = Math.hypot(dx, dz);
  if (!G._field && G.scene && (flying || d < 250 && !G.inside)) { G._field = buildAirportScenery(); G.scene.add(G._field.group); }
  else if (G._field && !flying && d > 420) { G._field.dispose(); G._field = null; }
  G._field?.update(G.U?.night?.value ?? 0, G.sky?.wOff?.x || 0, G.sky?.wOff?.y || 0);
}

// ============================================================ Seat-back moving map (great-circle route from Regina)
const GEO = { yqr: [50.45, -104.6], vadodara: [22.33, 73.22], toronto: [43.68, -79.63], calgary: [51.13, -114.01], vancouver: [49.19, -123.18], montreal: [45.47, -73.74], saskatoon: [52.17, -106.7] };
const unit = ([la, lo]) => { const a = la * Math.PI / 180, o = lo * Math.PI / 180; return [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const slerp = (a, b, t) => { const w = Math.acos(clamp(dot(a, b), -1, 1)), s = Math.sin(w) || 1; return a.map((v, i) => (v * Math.sin((1 - t) * w) + b[i] * Math.sin(t * w)) / s); };
export function drawMovingMap(g, w, h, d, p) {
  p = clamp(p, 0, 1);
  g.fillStyle = '#0b2035'; g.fillRect(0, 0, w, h);
  g.lineWidth = 1; g.textAlign = 'center'; g.textBaseline = 'middle';
  const A = unit(GEO.yqr), B = unit(GEO[d.city] || GEO.yqr), far = Math.acos(clamp(dot(A, B), -1, 1));
  let at, km = 0;
  if (far < .001) { // scenic loop over the city
    at = t => [w / 2 + Math.sin(t * Math.PI * 2) * w * .3, h * .55 - (1 - Math.cos(t * Math.PI * 2)) * h * .15];
  } else {
    const C = slerp(A, B, .5), E = norm([-C[1], C[0], 0]), N = [C[1] * E[2] - C[2] * E[1], C[2] * E[0] - C[0] * E[2], C[0] * E[1] - C[1] * E[0]];
    const flat = v => { const c = Math.acos(clamp(dot(v, C), -1, 1)), k = c / (Math.sin(c) || 1); return [dot(v, E) * k, dot(v, N) * k, c]; };
    const a = flat(A), b = flat(B), sc = Math.min(w * .7 / (Math.abs(a[0] - b[0]) || 1e-3), h * .55 / (Math.abs(a[1] - b[1]) || 1e-3));
    const xy = v => { const q = flat(v); return [w / 2 + q[0] * sc, h * .54 - q[1] * sc, q[2]]; };
    g.strokeStyle = 'rgba(140,190,230,.18)';
    const line = f => { g.beginPath(); let pen = false; for (let i = 0; i <= 72; i++) { const q = xy(f(i / 72)); if (q[2] > 2.2) { pen = false; continue; } pen ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); pen = true; } g.stroke(); };
    for (let la = -60; la <= 75; la += 15) line(t => unit([la, t * 360 - 180]));
    for (let lo = -180; lo < 180; lo += 30) line(t => unit([t * 160 - 80, lo]));
    at = t => xy(slerp(A, B, t));
    km = Math.round(far * 6371 * (1 - p));
  }
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.setLineDash([4, 4]); g.beginPath();
  for (let i = 0; i <= 40; i++) { const [x, y] = at(i / 40); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.beginPath();
  for (let i = 0; i <= 40; i++) { const [x, y] = at(p * i / 40); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  const f = Math.round(h * .085);
  g.font = `700 ${f}px "Hind Vadodara",sans-serif`;
  for (const [t, name] of far < .001 ? [[0, 'YQR']] : [[0, 'YQR'], [1, d.code]]) { const [x, y] = at(t); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); g.fillText(name, x, y + f); }
  const [x, y] = at(p), [x2, y2] = at(Math.min(1, p + .01)), [x1, y1] = at(Math.max(0, p - .01));
  g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y1, x2 - x1));
  g.fillStyle = '#ffffff'; g.beginPath(); const r = h * .06;
  [[1, 0], [.1, -.16], [-.15, -.85], [-.35, -.85], [-.25, -.14], [-.65, -.1], [-.85, -.38], [-1, -.38], [-.9, 0], [-1, .38], [-.85, .38], [-.65, .1], [-.25, .14], [-.35, .85], [-.15, .85], [.1, .16]].forEach(([px, py], i) => i ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r));
  g.fill(); g.restore();
  g.fillStyle = '#cfe8f5'; g.fillText(far < .001 ? `YQR · ${Math.round(p * 100)}%` : `${d.en} · ${km.toLocaleString('en-CA')} km`, w / 2, f);
}

// ============================================================ HUD & Touch Styles
const CSS = `
#flhud{position:fixed;inset:0;pointer-events:none;z-index:2;font-family:var(--ui);color:var(--cream)}
#fltop{position:absolute;left:50%;top:18px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;background:rgba(11,20,32,.78);border-radius:16px;padding:9px 16px;max-width:min(540px,90vw);box-shadow:0 8px 26px rgba(5,12,20,.38)}
#flarr{width:28px;height:28px;flex:none;color:var(--saf);transition:transform .08s}
#fltop .tx{display:grid;gap:1px;min-width:0}
#fltop b{font:800 16px/1.2 var(--dis);color:var(--saf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#fltop span{font-size:13.5px;color:#dbe4ee;line-height:1.25}
#flinst{position:absolute;right:24px;bottom:24px;background:rgba(11,20,32,.8);border-radius:18px;padding:12px 16px;display:grid;gap:8px;min-width:236px;box-shadow:0 8px 26px rgba(5,12,20,.4)}
#flvals{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center}
#flvals div b{display:block;font:800 24px/1 var(--dis);font-variant-numeric:tabular-nums}
#flvals div small{font-size:11.5px;color:var(--mut)}
#flthr{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;font-size:12.5px;font-weight:700}
#flthr i{height:7px;border-radius:4px;background:rgba(255,244,224,.18);overflow:hidden;display:block}
#flthr b{display:block;height:100%;border-radius:4px;background:var(--saf);transform-origin:0 50%}
#fltags{display:flex;gap:6px;justify-content:space-between;font-size:12px;font-weight:700}
#fltags span{background:rgba(255,244,224,.11);border-radius:8px;padding:3px 8px}
#fltags span.on{background:var(--saf);color:var(--ink)}
#flwarn{position:absolute;left:50%;top:88px;transform:translateX(-50%);background:rgba(184,49,88,.92);color:#fff;font:800 16px/1.2 var(--dis);padding:8px 18px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.4)}
#flskip{pointer-events:auto;background:var(--saf);color:var(--ink);font:700 14px/1.1 var(--ui);padding:8px 14px;border-radius:11px;white-space:nowrap}
#flskip:hover{background:#ffc45f}
#fltouch{position:fixed;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));display:grid;gap:10px;justify-items:end;pointer-events:none;z-index:3}
#fltouch .row{display:flex;gap:10px;background:none;padding:0;width:auto}
#fltouch button{pointer-events:auto;touch-action:none;border-radius:18px;background:rgba(11,20,32,.74);color:var(--cream);font-weight:700;display:grid;place-items:center;padding:8px 12px;min-width:56px;min-height:46px;font-size:13px}
#fltouch button.big{width:76px;height:66px;border-radius:20px;font-size:15px}
#fltouch button.up{background:rgba(40,122,74,.86)}
#fltouch button.dn{background:rgba(150,38,32,.82)}
#fltouch button.on{background:var(--cream);color:var(--ink)}
body.touch #flinst{right:auto;left:50%;top:calc(74px + env(safe-area-inset-top,0px));bottom:auto;transform:translateX(-50%);min-width:210px;padding:7px 11px;gap:4px}
body.touch #flvals div b{font-size:18px}
body.touch #fltop{top:calc(12px + env(safe-area-inset-top,0px));padding:7px 12px;max-width:62vw}
body.touch:has(#fltouch) #mini,body.touch:has(#fltouch) :has(>#hp),body.touch:has(#fltouch) :has(>*>#hp):not(#ui):not(body){visibility:hidden}
body.touch #flwarn{top:calc(154px + env(safe-area-inset-top,0px))}
body:has(.sheet) #flhud,body:has(.sheet) #fltouch{visibility:hidden}
`;

// ============================================================ Main Plane Controller
export class Plane {
  constructor(G) {
    this.G = G;
    this.on = false;
    this.s = null;
    this.model = null;
    this.flightTime = 0;
    this.lowCityTime = 0;
    this.lowWarned = false;
    this.fineCooldown = 0;
    this.sights = new Set();
    this.hud = null;
    this.touchEl = null;
    this.tIn = { up: 0, dn: 0, brake: 0 };
    this._prevKeys = {};
    this._camMode = 0;
    this._passCam = 0;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._camReady = false;
    this._dashT = 0;
    this._stallBeep = 0;
    this._hudCache = {};
  }

  _t(o) { return this.G.hud?.t ? this.G.hud.t(o, ' · ') : o.en; }
  _short(o) { const l = this.G.set?.lang; return l === 'en' ? o.en : l === 'gu' ? o.gu : `${o.gu} · ${o.en}`; }

  _flightFogMul() {
    const f = Math.max(0.0004, this.G.sky?.w?.fog || 0.0005);
    return clamp(0.28 * (0.0005 / f), 0.14, 0.42);
  }

  _ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('fl-css')) return;
    const st = document.createElement('style');
    st.id = 'fl-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  _buildHUD(isPassenger, toLabel) {
    if (typeof document === 'undefined') return;
    this._ensureStyle();
    this._removeHUD();
    const ui = document.getElementById('ui') || document.body;
    const h = this.hud = document.createElement('div');
    h.id = 'flhud';
    h.innerHTML = isPassenger
      ? `<div id="fltop"><svg id="flarr" viewBox="0 0 24 24"><path d="M12 2L19 20L12 16L5 20Z" fill="currentColor" stroke="none"/></svg><div class="tx"><b id="fltitle"></b><span id="flsub"></span></div><button id="flskip"></button></div><div id="flinst"><div id="flvals"><div><b id="flspd">0</b><small>KTS</small></div><div><b id="flalt">0</b><small>FT</small></div><div><b id="flhdg">090°</b><small>HDG</small></div></div></div>`
      : `<div id="fltop"><svg id="flarr" viewBox="0 0 24 24"><path d="M12 2L19 20L12 16L5 20Z" fill="currentColor" stroke="none"/></svg><div class="tx"><b id="fltitle"></b><span id="flsub"></span></div></div><div id="flwarn" hidden></div><div id="flinst"><div id="flvals"><div><b id="flspd">0</b><small>KTS</small></div><div><b id="flalt">0</b><small>FT</small></div><div><b id="flhdg">090°</b><small>HDG</small></div></div><div id="flthr"><span id="flthrl">THR</span><i><b id="flthrb"></b></i><span id="flthrp">0%</span></div><div id="fltags"><span id="flgear">GEAR</span><span id="flflap">FLAPS</span></div></div>`;
    ui.appendChild(h);
    if (isPassenger) {
      const sk = h.querySelector('#flskip');
      sk.textContent = this._short(X('સ્કિપ', 'Skip'));
      sk.onclick = () => this._finishPassenger(true);
      h.querySelector('#fltitle').textContent = `${LIV[this._airline].name} → ${toLabel}`;
      const cv = this.mapCv = document.createElement('canvas'); cv.width = 320; cv.height = 196; this._mapT = 0;
      cv.style.cssText = 'position:fixed;right:calc(12px + env(safe-area-inset-right));top:calc(84px + env(safe-area-inset-top));width:min(200px,38vw);aspect-ratio:320/196;border-radius:12px;border:1px solid rgba(255,255,255,.35);pointer-events:none';
      h.appendChild(cv);
    }

    // Touch controls: throttle +/- and quick buttons only while flying on touch device
    const isTouch = document.body.classList.contains('touch') || matchMedia('(pointer:coarse)').matches;
    if (isTouch) {
      const btns = document.getElementById('btns');
      if (btns) btns.style.display = 'none';
      const camBtn = document.querySelector('#tm [data-k=KeyC]');
      if (camBtn) camBtn.style.display = 'grid';

      const tc = this.touchEl = document.createElement('div');
      tc.id = 'fltouch';
      if (isPassenger) {
        tc.innerHTML = `<div class="row"><button id="fl-cam">${this._short(X('કેમેરા', 'View'))}</button></div>`;
        tc.querySelector('#fl-cam').onpointerdown = e => { e.preventDefault(); this._toggleCam(); };
      } else {
        const showGear = this.s.spec.retractable;
        tc.innerHTML = `<div class="row">${showGear ? `<button id="fl-g">${this._short(X('ગિયર', 'Gear'))}</button>` : ''}<button id="fl-f">${this._short(X('ફ્લેપ', 'Flap'))}</button><button id="fl-b">${this._short(X('બ્રેક', 'Brake'))}</button><button id="fl-e" hidden>${this._short(X('ઉતરો', 'Exit'))}</button></div><div class="row"><button class="big dn" id="fl-dn">THR −</button><button class="big up" id="fl-up">THR +</button></div>`;
        const hold = (el, k) => {
          el.onpointerdown = e => { e.preventDefault(); this.tIn[k] = 1; el.classList.add('on'); };
          el.onpointerup = el.onpointercancel = () => { this.tIn[k] = 0; el.classList.remove('on'); };
        };
        hold(tc.querySelector('#fl-up'), 'up');
        hold(tc.querySelector('#fl-dn'), 'dn');
        hold(tc.querySelector('#fl-b'), 'brake');
        if (showGear) tc.querySelector('#fl-g').onpointerdown = e => { e.preventDefault(); this._toggleGear(); };
        tc.querySelector('#fl-f').onpointerdown = e => { e.preventDefault(); this._cycleFlaps(); };
        tc.querySelector('#fl-e').onpointerdown = e => { e.preventDefault(); if (this.s?.onGround && this.s.airspeed < 8) this.exit(); };
      }
      ui.appendChild(tc);
    }
    this._hudCache = {};
  }

  _removeHUD() {
    this.hud?.remove(); this.hud = null; this.mapCv = null;
    this.touchEl?.remove(); this.touchEl = null;
    this.tIn.up = this.tIn.dn = this.tIn.brake = 0;
    if (typeof document !== 'undefined') {
      const btns = document.getElementById('btns'); if (btns) btns.style.display = '';
      const camBtn = document.querySelector('#tm [data-k=KeyC]'); if (camBtn) camBtn.style.display = '';
    }
  }

  _setupFlight(mode, kind, passCfg) {
    const G = this.G, P = G.player;
    if (G.inside) G.leaveNow?.(true);
    if (P.car) G.exit?.(true);
    if (P.ride) G.multi?.getOff?.();
    G.hud?.close?.();
    if (this.on) this._cleanupFlight(false);

    if (!this._saved) {
      this._saved = {
        view: G.city?.view ?? 750,
        fogMul: G.sky?.fogMul ?? 1,
        near: G.cam?.near ?? 0.12,
        far: G.cam?.far ?? 6000,
        shadow: G.sky?.range ?? 64,
        snowVis: G.sky?.snow?.visible ?? true,
      };
    }

    if (G.city) {
      G.city.view = Math.max(G.city.view, LEAN ? 620 : G.set?.q === 'low' ? 1050 : G.set?.q === 'med' ? 1450 : 1850);
      G.city.lx = null;
    }
    if (G.sky) {
      G.sky.fogMul = this._flightFogMul();
      G.sky.setShadowSize?.(Math.max(G.q?.range || 64, 72));
      if (G.sky.snow) G.sky.snow.visible = false;
    }
    if (G.cam) {
      G.cam.near = 0.22; G.cam.far = 9000; G.cam.updateProjectionMatrix?.();
    }

    useAero(G.M);

    this.s = createFlightState(kind);
    if (G.scene) {
      this.model = kind === 'prop' ? buildPropAircraft() : buildJetAircraft(this._airline);
      G.scene.add(this.model.group);
      this._syncModel(0);
      if (kind === 'b777') this._load777();
    }

    this.on = mode;
    airfield(G);
    this.flightTime = 0;
    this.maxAlt = 0;
    this.lowCityTime = 0;
    this.lowWarned = false;
    this.fineCooldown = 0;
    this.sights.clear();
    this._camMode = 0;
    this._passCam = 0;
    this._lastGCam = G.camMode || 0;
    this._camReady = false;
    this._prevKeys = {};
    this._passCfg = passCfg || null;
    this._passElapsed = 0;
    this._passStage = 0;

    P.x = this.s.x; P.y = this.s.y; P.z = this.s.z;
    P.vx = P.vz = P.vy = 0; P.yaw = this.s.yaw;
    G.focus = P;
    G.cy = this.s.yaw; G.cp = 0.14;
    if (G.me?.group) G.me.group.visible = false;
    G.hud?.put?.('street', '');

    // Engine sound
    try {
      this.eng = kind === 'prop' ? G.audio?.propEngine?.() : G.audio?.jetEngine?.();
    } catch { this.eng = null; }

    const toLabel = passCfg?.to
      ? (typeof passCfg.to === 'string' ? passCfg.to : this._short(passCfg.to))
      : this._short(X('વડોદરા', 'Vadodara'));
    this._buildHUD(mode === 'passenger', toLabel);
    if (mode === 'pilot') {
      G.hud?.note?.(document.body.classList.contains('touch') ? X('ચાલો ઉડીએ! THR + દબાવી રાખ, પછી લાકડી નીચે ખેંચ', 'Ready! Hold THR +, then pull the stick down to climb') : X('ચાલો ઉડીએ! W થ્રોટલ, ↑↓ પિચ, A/D રોલ, G ગિયર, F ફ્લેપ', 'Ready! W throttle, ↑↓ pitch, A/D roll, G gear, F flaps'), 'ok');
    } else {
      G.sfx?.('bell');
      const air = LIV[this._airline].name;
      G.hud?.say?.(this._short(X('કેપ્ટન', 'Captain')), X(`${air} ફ્લાઇટ (${toLabel})માં સ્વાગત છે. સીટબેલ્ટ બાંધી લેજો!`, `Welcome aboard ${air} to ${toLabel}. Fasten your seatbelt!`), 5);
    }
    G.play?.();
  }

  _withFade(fn) {
    const G = this.G;
    if (G.fade && !G.busy) G.fade(fn);
    else fn();
  }

  // the jet stands in until the 777 file has arrived, and stays if it cannot be read
  _load777() {
    const flight = this._flight = (this._flight || 0) + 1;
    loadB777().then(src => {
      if (flight !== this._flight || !this.model || this.s?.kind !== 'b777') return;
      const next = buildB777(src, this._airline);
      this.model.dispose(); this.model = next; this.G.scene.add(next.group); this._syncModel(0);
    }).catch(e => console.warn('b777', e.message));
  }

  pilot(kind = 'prop', airline = 'ga') {
    const k = AIRCRAFT[kind] ? kind : 'prop';
    this._airline = LIV[airline] ? airline : 'ga';
    this._withFade(() => this._setupFlight('pilot', k, null));
  }

  passenger({ to, seat, done } = {}) {
    this._airline = LIV[to?.airline] ? to.airline : 'ga';
    this._withFade(() => this._setupFlight('passenger', to?.plane === 'b777' ? 'b777' : 'jet', { to, seat, done }));
  }

  _toggleGear() {
    const s = this.s; if (!s || !s.spec.retractable) return;
    if (s.onGround && s.gear) return;
    s.gear = !s.gear;
    this.G.sfx?.('door', this.G.player);
  }

  _cycleFlaps() {
    const s = this.s; if (!s) return;
    s.flaps = s.flaps === 0 ? 0.5 : s.flaps === 0.5 ? 1 : 0;
  }

  _toggleCam() {
    if (this.on === 'passenger') {
      this._passCam = 1 - this._passCam;
      this.G.hud?.note?.(this._passCam ? X('બહારનો નજારો', 'Outside view') : X('બારીનો નજારો', 'Window view'), 'msg');
    } else {
      this._camMode = (this._camMode + 1) % 3;
      this.G.camMode = this._camMode;
      this._lastGCam = this._camMode;
    }
  }

  _edgeKey(code) {
    const down = !!this.G.keys?.[code];
    const hit = down && !this._prevKeys[code];
    this._prevKeys[code] = down;
    return hit;
  }

  hints() {
    const G = this.G, s = this.s;
    if (!this.on || !s) return;
    if (this.on === 'passenger') {
      G.act = () => this._finishPassenger(true);
      G.hud?.hint?.('E', X('ફ્લાઇટ સ્કિપ કરો', 'Skip flight'));
    } else if (s.onGround && s.airspeed < 8) {
      G.act = () => this.exit();
      G.hud?.hint?.('E', X('વિમાનમાંથી ઉતરો', 'Exit aircraft'));
    } else {
      G.hud?.hint?.();
    }
  }

  _autopilot(dt) {
    const s = this.s, G = this.G;
    this._passElapsed += dt;
    // the 777 needs about 16 s more on the roll, so its script runs that much later; it keeps flaps until fast enough
    const e = this._passElapsed, heavy = s.kind === 'b777', t = heavy && e >= 4.5 ? Math.max(4.5, e - 16) : e, clean = !heavy || s.airspeed > 92;
    let thr = 1.0, wantPitch = 0, wantBank = 0;

    if (t < 4.5) {
      thr = clamp(t / 3.5, 0.15, 1.0);
      if (t < 1.5) s.flaps = 0.5;
    } else if (t < 19) {
      thr = 1.0;
      if (s.airspeed > s.spec.vr * 0.98) wantPitch = 0.18;
      if (!s.onGround && s.y > 24 && s.gear) s.gear = false;
      if (s.y > 90 && clean) s.flaps = 0;
    } else if (t < 44) {
      thr = 0.72;
      if (!s.onGround && s.y > 40) { s.gear = false; if (clean) s.flaps = 0; } // heavy jets may still be rolling
      const altErr = 285 - s.y;
      wantPitch = clamp(altErr * 0.004, -0.1, 0.18);
      // Curve gently over Wascana & Downtown Regina so window seat looks over the city
      const targetYaw = t < 29 ? Math.PI * 0.62 : t < 37 ? Math.PI * 0.95 : Math.PI * 0.55;
      const err = angd(s.yaw, targetYaw);
      wantBank = clamp(-err * 0.7, -0.34, 0.34);
      if (this._passStage === 0 && t > 22) {
        this._passStage = 1;
        G.sfx?.('bell');
        G.hud?.say?.(this._short(X('કેપ્ટન', 'Captain')), X('ડાબી બારીએ નીચે જુઓ — વસ્કાના તળાવ અને આખું રેજાઈના!', 'Look down out the left window — Wascana Lake and Regina!'), 5);
      }
    } else if (t < 60) {
      thr = 1.0;
      wantPitch = 0.24;
      wantBank = 0;
      if (this._passStage === 1) {
        this._passStage = 2;
        G.hud?.say?.(this._short(X('કેપ્ટન', 'Captain')), X('હવે વાદળોની પાર ઊંચે જઈએ છીએ. સફર શુભ રહે!', 'Climbing into the clouds now. Have a pleasant journey!'), 5);
      }
      if (G.sky) {
        const cl = clamp((t - 49) / 10, 0, 1);
        G.sky.fogMul = this._flightFogMul() + cl * 5.2;
      }
    } else {
      this._finishPassenger(false);
      return null;
    }

    const pitchIn = clamp((wantPitch - s.pitch) * 2.5, -1, 1);
    const rollIn = s.onGround ? 0 : clamp((wantBank - s.roll) * 2.2, -1, 1);
    return { throttleSet: thr, pitch: pitchIn, roll: rollIn, brake: false };
  }

  _finishPassenger(skipped) {
    if (this.on !== 'passenger' || this._finishing) return;
    this._finishing = true;
    const done = this._passCfg?.done;
    const run = () => {
      this._cleanupFlight(true);
      this._finishing = false;
      done?.(skipped);
    };
    this._withFade(run);
  }

  drive(dt) {
    if (!this.on || !this.s) return;
    const G = this.G, P = G.player, s = this.s;

    if ((G.camMode || 0) !== this._lastGCam) {
      this._lastGCam = G.camMode || 0;
      if (this.on === 'passenger') this._passCam = 1 - this._passCam;
      else this._camMode = this._lastGCam % 3;
    }

    let inp;
    if (this.on === 'passenger') {
      inp = this._autopilot(dt);
      if (!inp) return;
    } else {
      if (this._edgeKey('KeyG')) this._toggleGear();
      if (this._edgeKey('KeyF')) this._cycleFlaps();
      const k = G.keys || {}, st = G.stick;
      const rollK = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
      const pitchK = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0);
      const sx = st && Math.abs(st[0]) > 0.1 ? st[0] : 0;
      const sy = st && Math.abs(st[1]) > 0.12 ? st[1] : 0;
      inp = {
        throttleUp: !!(k.KeyW || this.tIn.up),
        throttleDown: !!(k.KeyS || this.tIn.dn),
        roll: clamp(rollK + sx, -1, 1),
        pitch: clamp(pitchK + sy, -1, 1),
        brake: !!(k.Space || this.tIn.brake),
      };
    }

    const wOff = G.sky?.wOff;
    stepFlight(s, inp, {
      windX: wOff ? wOff.x : 0,
      windZ: wOff ? wOff.y : 0,
      onRunway: isOnRunway(s.x, s.z),
    }, dt);

    if (!s.onGround) {
      this.flightTime += dt;
      if (s.y > this.maxAlt) this.maxAlt = s.y;
    }

    // Sync player & world focus so Regina tiles continue streaming below
    P.x = s.x; P.y = s.y; P.z = s.z;
    P.vx = s.vx; P.vz = s.vz; P.vy = s.vy; P.yaw = s.yaw;
    P.warm = Math.min(100, (P.warm ?? 85) + dt * 1.4);
    G.focus = P;
    G.hud?.put?.('street', '');
    if (G.sky?.snow) G.sky.snow.visible = false;

    // Seat character visibly in prop exterior view, hide in jet / cockpit view
    if (G.me?.group) {
      const showPilot = this.on === 'pilot' && s.kind === 'prop' && this._camMode !== 1;
      G.me.group.visible = showPilot;
      if (showPilot && this.model) {
        if (G.me.group.parent !== this.model.group) this.model.group.add(G.me.group);
        G.me.group.position.set(0.26, 0.96, 0.42);
        G.me.group.rotation.set(0, 0, 0);
        G.me.update?.(dt, { speed: 0, state: 'drive', talking: false });
      }
    }

    if (this.on === 'pilot') this._checkEvents(dt);

    // Update 3D aircraft, airport, audio & HUD
    this._syncModel(dt, inp);
    airfield(G);

    try {
      this.eng?.set?.({ rpm0to1: s.rpm, throttle: s.throttle, x: s.x, z: s.z });
      if (G.hl) {
        const night = G.U?.night?.value ?? 0;
        if (s.gearPos > 0.7 && s.y < 110 && night > 0.15) {
          const sn = Math.sin(s.yaw), cs = Math.cos(s.yaw);
          G.hl.position.set(s.x + sn * 5, s.y + 2, s.z + cs * 5);
          G.hl.target.position.set(s.x + sn * 55, 0, s.z + cs * 55);
          G.hl.intensity = 220 * night;
        } else G.hl.intensity = 0;
      }
    } catch { /* audio optional */ }

    this._updateHUD(dt);
    this.hints();
  }

  _checkEvents(dt) {
    const G = this.G, s = this.s;

    // Track scenic Regina landmarks overflown
    if (!s.onGround && G.places) {
      for (const [k] of SIGHTS) {
        const p = G.places[k];
        if (p && !this.sights.has(k) && Math.hypot(s.x - p.x, s.z - p.z) < 420) this.sights.add(k);
      }
    }

    // Touchdown & Crash checks
    if (s.touchdown) {
      const td = s.touchdown;
      const badTouch = !td.gearDown || td.sinkRate > s.spec.maxSink || Math.abs(td.roll) > 0.52 || td.pitch < -0.25 || td.fwdSpeed > s.spec.maxLanding * 1.18;
      if (badTouch) return this._crash();
      G.sfx?.('skid', this.G.player);
      this._wheelSmoke();

      if (this.flightTime > 12 && this.maxAlt > 22) {
        const smooth = td.onRunway && td.sinkRate < 3.4 && Math.abs(td.roll) < 0.16 && td.fwdSpeed < s.spec.maxLanding;
        if (smooth) {
          const pay = s.spec.reward;
          G.life?.earn?.(pay, X('સફળ લૅન્ડિંગ', 'Smooth landing'));
          G.hud?.note?.(X(`મસ્ત લૅન્ડિંગ! +$${pay}`, `Smooth runway landing! +$${pay}`), 'ok');
          G.sfx?.('mission_pass');
        } else if (!td.onRunway) {
          G.hud?.note?.(X('ઘાસ પર ઉતાર્યું — આગળથી રનવે પર ઉતારજે!', 'Off-runway landing — aim for the runway next time!'), 'warn');
        } else {
          G.hud?.note?.(X('થોડો ધબકો પડ્યો! રનવે પર બ્રેક મારો', 'Firm touchdown! Hold Space to brake'), 'warn');
        }
        if (this.sights.size >= 2 && this.flightTime > 20) {
          const n = this.sights.size;
          const grade = n >= 6 ? 'S' : n >= 4 ? 'A' : 'B';
          const bonus = n * 15;
          G.life?.earn?.(bonus, X(`રેજાઈના હવાઈ દર્શન (${grade})`, `Scenic flight (${grade})`));
          G.hud?.big?.(X(`હવાઈ દર્શન · ગ્રેડ ${grade}`, `Scenic Flight · Grade ${grade}`), this._t(X(`${n} સ્થળો જોયા · +$${bonus}`, `${n} landmarks visited · +$${bonus}`)));
        }
        this.flightTime = 0; this.maxAlt = 0; this.sights.clear();
      }
    }

    // Building & airport structure collision
    if (s.y < 95) {
      const rHit = s.spec.hit || (s.spec.jet ? 8.5 : 3.4);
      if (G.walls?.push) {
        const probe = { x: s.x, z: s.z };
        if (G.walls.push(probe, rHit, s.y + 1.1)) return this._crash();
        const b = G.walls.inside?.(G.M, s.x, s.z);
        if (b && s.y < b.h + 1.4) return this._crash();
      }
    }

    // Low-altitude over city warning then fine
    this.fineCooldown = Math.max(0, this.fineCooldown - dt);
    const overCity = !s.onGround && s.x > CITY.x0 && s.x < CITY.x1 && s.z > CITY.z0 && s.z < CITY.z1;
    if (overCity && s.y < 46 && s.airspeed > 15) {
      this.lowCityTime += dt;
      if (this.lowCityTime > 2.8 && !this.lowWarned) {
        this.lowWarned = true;
        G.hud?.note?.(X('શહેર પર બહુ નીચું ઉડે છે! ઊંચે જા, નહીંતર દંડ થશે!', 'Flying too low over Regina! Climb or face a fine!'), 'warn');
        G.sfx?.('mission_fail');
      }
      if (this.lowCityTime > 7.5 && this.fineCooldown <= 0) {
        this.fineCooldown = 14;
        this.lowCityTime = 3.0;
        const ok = G.life?.spend?.(75, X('નીચું ઉડવાનો દંડ', 'Low-altitude airspace fine'));
        if (ok !== false) G.hud?.note?.(X('નીચું ઉડવાનો $75 દંડ!', '$75 low-flying airspace fine!'), 'bad');
        G.sfx?.('mission_fail');
      }
    } else {
      this.lowCityTime = Math.max(0, this.lowCityTime - dt * 1.5);
      if (this.lowCityTime < 1) this.lowWarned = false;
    }

    // Stall beep
    if (s.stallWarn && (this._stallBeep -= dt) <= 0) {
      this._stallBeep = 0.9;
      G.sfx?.('bell');
    }
  }

  _wheelSmoke() {
    const G = this.G, s = this.s, sn = Math.sin(s.yaw), cs = Math.cos(s.yaw), side = s.kind === 'b777' ? 5.5 : s.spec.jet ? 2.4 : 0;
    for (const d of side ? [-side, side] : [0]) for (let i = 0; i < (side ? 4 : 1); i++) G.fx?.emit?.(s.x + cs * d - sn * i * 1.4, 0.15, s.z - sn * d - cs * i * 1.4, 0, 1.2, 0, 1.1, 1.0 + (side > 3 ? 0.9 : 0), 0.35, 0, 2);
  }

  _crash() {
    if (this._crashing || !this.s) return;
    this._crashing = true;
    const G = this.G, s = this.s, fee = s.spec.repairFee;
    G.fx?.burst?.(s.x, Math.max(0.5, s.y + 1), s.z, 22);
    G.wreck?.crash?.(s.x, Math.max(0.5, s.y), s.z, 18, 0, 1, s.vx, s.vz);
    G.jolt?.(16, 0, 1);
    G.sfx?.('crash', G.player);

    if (G.life?.spend) {
      if (!G.life.spend(fee, X('વિમાન રિપેર', 'Aircraft repair')) && G.save?.cash > 0) {
        G.pay?.(-Math.max(0, Math.min(G.save.cash, fee)));
      }
    }
    G.hud?.big?.(X('ધડાકો થયો!', 'Crash!'), this._t(X(`વિમાન રિપેર ($${fee}) — એરપોર્ટ પર પાછા`, `Aircraft repaired ($${fee}) — back at the airport`)), true, 3.2);

    const reset = () => {
      if (!this.on) { this._crashing = false; return; }
      const kind = this.s.kind;
      this.s = createFlightState(kind);
      this.flightTime = 0; this.maxAlt = 0; this.lowCityTime = 0; this.lowWarned = false;
      this.sights.clear();
      this._camReady = false;
      this._syncModel(0);
      this._crashing = false;
    };
    clearTimeout(this._crashTimer);
    this._crashTimer = setTimeout(() => this._withFade(reset), 750);
  }

  _syncModel(dt, inp = {}) {
    const m = this.model, s = this.s;
    if (!m || !s) return;
    m.group.position.set(s.x, s.y, s.z);
    m.group.rotation.set(-s.pitch, s.yaw, s.roll, 'YXZ');

    const p = m.parts;
    const ail = (inp.roll || 0) * 0.36;
    const elev = -(inp.pitch || 0) * 0.32;
    const rud = (inp.roll || 0) * 0.25;
    if (p.lAil) p.lAil.rotation.x = -ail;
    if (p.rAil) p.rAil.rotation.x = ail;
    if (p.elev) p.elev.rotation.x = elev;
    if (p.rud) p.rud.rotation.y = rud;
    if (p.flaps) {
      p.flaps.rotation.x = s.flapPos * 0.48;
      p.flaps.position.z = m.meta.flapsPos[2] - s.flapPos * (m.meta.isJet ? 0.35 : 0.08);
    }

    // Prop / Turbine spin
    const spinRate = (10 + s.rpm * 48) * dt;
    if (p.prop) {
      p.prop.rotation.z = (p.prop.rotation.z + spinRate) % 6.2832;
      if (m.blurMesh) m.blurMesh.material.opacity = clamp((s.rpm - 0.15) * 0.42, 0, 0.32);
    }
    if (p.lFan) p.lFan.rotation.z = (p.lFan.rotation.z + spinRate * 1.3) % 6.2832;
    if (p.rFan) p.rFan.rotation.z = (p.rFan.rotation.z - spinRate * 1.3) % 6.2832;

    // Retractable gear on jet, nose wheel steering on ground
    if (m.meta.isJet) {
      const fold = 1 - s.gearPos;
      if (p.noseGear) { p.noseGear.rotation.x = fold * 1.55; p.noseGear.rotation.y = s.gearPos > 0.9 ? s.steer : 0; }
      if (p.lGear) p.lGear.rotation.z = -fold * 1.52;
      if (p.rGear) p.rGear.rotation.z = fold * 1.52;
    } else if (p.noseGear) {
      p.noseGear.rotation.y = s.steer;
    }

    m.animate?.(s, dt, this.G.time || 0);
    if (s.reverse && dt && (this._revT = (this._revT || 0) - dt) <= 0) {
      this._revT = 0.06; const sn = Math.sin(s.yaw), cs = Math.cos(s.yaw), e = s.kind === 'b777' ? 9.5 : 5.2;
      for (const d of [-e, e]) this.G.fx?.emit?.(s.x + cs * d + sn * 8, 2.4, s.z - sn * d + cs * 8, sn * (s.airspeed + 6), 1.5, cs * (s.airspeed + 6), 0.5, 1.6, 0.25, 0, 2);
    }

    // Aircraft lights
    const night = this.G.U?.night?.value ?? 0;
    const t = this.G.time || 0;
    const strPhase = t % 1.4;
    const strobe = (strPhase < 0.06 || (strPhase > 0.16 && strPhase < 0.22)) ? 5.2 : 0.05;
    const beacon = 0.2 + Math.pow(Math.max(0, Math.sin(t * 3.8)), 4) * 3.4;
    const nav = 0.9 + night * 1.8;
    m.uL.value[L_PORT] = nav; m.uL.value[L_STBD] = nav; m.uL.value[L_TAIL] = nav;
    m.uL.value[L_STROBE] = strobe; m.uL.value[L_BEACON] = beacon;
    m.uL.value[L_LAND] = s.gearPos > 0.7 ? (1.2 + night * 3.2) : 0.05;

    // Cockpit glass transparency & live instrument panel
    const interiorCam = (this.on === 'pilot' && this._camMode === 1) || (this.on === 'passenger' && this._passCam === 0);
    m.glassMat.opacity = interiorCam ? 0.16 : 0.50;
    if (this.on === 'pilot' && this._camMode === 1) {
      this._dashT -= dt;
      if (this._dashT <= 0) {
        this._dashT = 0.08;
        this._drawCockpitPanel();
      }
    }
  }

  _drawCockpitPanel() {
    const m = this.model, s = this.s;
    if (!m || !s) return;
    const g = m.dashCtx, w = m.dashCv.width, h = m.dashCv.height;
    g.fillStyle = '#121822'; g.fillRect(0, 0, w, h);

    // Artificial horizon in left dial/PFD
    const hx = 68, hy = 64, hr = 44;
    g.save(); g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.clip();
    g.translate(hx, hy); g.rotate(-s.roll);
    const py = clamp(s.pitch * 90, -hr, hr);
    g.fillStyle = '#2d6ea8'; g.fillRect(-hr * 2, -hr * 2 + py, hr * 4, hr * 2);
    g.fillStyle = '#6e492c'; g.fillRect(-hr * 2, py, hr * 4, hr * 2);
    g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-hr, py); g.lineTo(hr, py); g.stroke();
    g.restore();
    g.strokeStyle = '#5a6678'; g.lineWidth = 3;
    g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#ffb02e'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(hx - 14, hy); g.lineTo(hx - 5, hy); g.lineTo(hx, hy + 5); g.lineTo(hx + 5, hy); g.lineTo(hx + 14, hy); g.stroke();

    // Digital readouts on right screen
    const kts = Math.round(s.airspeed * 1.94384), ft = Math.round(s.y * 3.28084);
    const hdg = ((Math.round(Math.atan2(Math.sin(s.yaw), -Math.cos(s.yaw)) * 180 / Math.PI) % 360) + 360) % 360;
    g.fillStyle = '#09111a'; g.fillRect(128, 16, 114, 96);
    g.fillStyle = s.stallWarn ? '#ff5470' : '#6fe09b'; g.font = '700 18px monospace'; g.textAlign = 'left';
    g.fillText(`${kts} KT`, 138, 42);
    g.fillStyle = '#a9d8f2'; g.fillText(`${ft} FT`, 138, 68);
    g.fillStyle = '#ffb02e'; g.fillText(`HDG ${String(hdg).padStart(3, '0')}`, 138, 94);
    m.dashTex.needsUpdate = true;
  }

  _putHud(id, val) {
    if (this._hudCache[id] === val || !this.hud) return;
    this._hudCache[id] = val;
    const el = this.hud.querySelector('#' + id);
    if (el) el.textContent = val;
  }

  _updateHUD() {
    if (!this.hud || !this.s) return;
    const s = this.s;
    const kts = Math.round(s.airspeed * 1.94384);
    const ft = Math.round(s.y * 3.28084);
    const hdg = ((Math.round(Math.atan2(Math.sin(s.yaw), -Math.cos(s.yaw)) * 180 / Math.PI) % 360) + 360) % 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const card = dirs[Math.round(hdg / 45) % 8];

    this._putHud('flspd', String(kts));
    this._putHud('flalt', String(ft));
    this._putHud('flhdg', `${String(hdg).padStart(3, '0')}° ${card}`);

    const dxR = RUNWAY.x - s.x, dzR = RUNWAY.z - s.z;
    const distR = Math.hypot(dxR, dzR);
    const brg = Math.atan2(dxR, dzR);
    const rel = angd(brg, s.yaw); // clockwise angle relative to plane nose for arrow
    const arr = this.hud.querySelector('#flarr');
    if (arr) arr.style.transform = `rotate(${(-rel).toFixed(2)}rad)`;

    if (this.on === 'passenger') {
      const dur = this.s.kind === 'b777' ? 76 : 60, rem = Math.max(0, Math.ceil(dur - this._passElapsed));
      const to = this._passCfg?.to, now = performance.now();
      if (this.mapCv && to?.city && now - this._mapT > 400) { this._mapT = now; drawMovingMap(this.mapCv.getContext('2d'), 320, 196, to, this._passElapsed / dur); }
      const msg = this._passCam ? X(`બહારનો નજારો · ${rem}s`, `Outside view · ${rem}s`) : X(`બારીનો નજારો · [C] બદલો · ${rem}s`, `Window view · [C] switch · ${rem}s`);
      this._putHud('flsub', this._short(msg));
      return;
    }

    const thrPct = Math.round(s.throttle * 100);
    this._putHud('flthrp', thrPct + '%');
    const tb = this.hud.querySelector('#flthrb');
    if (tb) tb.style.transform = `scaleX(${s.throttle.toFixed(2)})`;

    const gEl = this.hud.querySelector('#flgear');
    const fEl = this.hud.querySelector('#flflap');
    if (gEl) {
      const gTxt = !s.spec.retractable ? this._short(X('ગિયર સ્થિર', 'GEAR FIX')) : s.gear ? this._short(X('ગિયર નીચે', 'GEAR DN')) : this._short(X('ગિયર ઉપર', 'GEAR UP'));
      this._putHud('flgear', gTxt);
      gEl.classList.toggle('on', s.gear);
    }
    if (fEl) {
      const deg = s.flaps === 0 ? '0°' : s.flaps === 0.5 ? '15°' : '30°';
      this._putHud('flflap', `${this._short(X('ફ્લેપ', 'FLAP'))} ${deg}`);
      fEl.classList.toggle('on', s.flaps > 0);
    }

    const rwName = RUNWAY.name;
    const distStr = distR > 999 ? `${(distR / 1000).toFixed(1)} km` : `${Math.round(distR)} m`;
    if (s.onGround && s.airspeed < 8) {
      this._putHud('fltitle', this._short(X(`રનવે ${rwName.split('/')[0]} · તૈયાર`, `Runway ${rwName.split('/')[0]} · Ready`)));
      this._putHud('flsub', this._short(document.body.classList.contains('touch') ? X('THR + થી દોડ · લાકડી નીચે ખેંચ', 'Hold THR + · pull the stick down') : X('W થ્રોટલ · ↓ ઊડવું · E ઉતરો', 'W throttle · ↓ pull up · E exit')));
    } else if (s.onGround) {
      this._putHud('fltitle', this._short(X('રનવે રોલ', 'Runway roll')));
      this._putHud('flsub', `${kts} kts · ${this._short(X('રોટેશન માટે ↓ ખેંચો', 'Pull ↓ at rotation'))}`);
    } else if (distR < 2200 && s.y < 260) {
      this._putHud('fltitle', `${this._short(X(`રનવે ${rwName}`, `Runway ${rwName}`))} · ${distStr}`);
      this._putHud('flsub', this._short(X('ધીમા પડો, F ફ્લેપ, G ગિયર નીચે રાખો', 'Slow down, F flaps, keep G gear down')));
    } else {
      this._putHud('fltitle', `${this._short(X('રનવે તરફ', 'To Runway'))} · ${distStr}`);
      this._putHud('flsub', `${this.sights.size ? `${this._short(X('સ્થળો', 'Sights'))}: ${this.sights.size} · ` : ''}${this._short(X('C કેમેરા', 'C camera'))}`);
    }

    const warn = this.hud.querySelector('#flwarn');
    if (warn) {
      const wMsg = s.stallWarn ? this._short(X('ચેતવણી! ઝડપ ઓછી છે, નાક નીચું કરો!', 'STALL! Speed low, nose down!'))
        : s.outOfBounds ? this._short(X('હવાઈ સીમા! શહેર તરફ પાછા વળો', 'Airspace limit! Turning back to Regina'))
        : s.atCeiling ? this._short(X('મહત્તમ ઊંચાઈ ૧૨૦૦ મી', 'Ceiling 1,200 m')) : '';
      warn.hidden = !wMsg;
      if (wMsg) this._putHud('flwarn', wMsg);
    }

    const exitBtn = this.touchEl?.querySelector('#fl-e');
    if (exitBtn) exitBtn.hidden = !(s.onGround && s.airspeed < 8);
  }

  camera(dt) {
    if (!this.on || !this.s) return;
    const G = this.G, C = G.cam, s = this.s, m = this.model;
    if (m) m.group.updateMatrixWorld();
    let fov = 62;

    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
    const sp = Math.sin(s.pitch), cp = Math.cos(s.pitch);
    const sr = Math.sin(s.roll), cr = Math.cos(s.roll);
    const Fx = sy * cp, Fy = sp, Fz = cy * cp;
    const Ux = -sr * cy - cr * sp * sy, Uy = cr * cp, Uz = sr * sy - cr * sp * cy;
    const Lx = cr * cy - sr * sp * sy, Ly = sr * cp, Lz = -cr * sy - sr * sp * cy;

    if (this.on === 'passenger' && this._passCam === 0 && m) {
      // Cabin window seat view looking out port (+X) over wing & engine onto Regina
      const [wx, wy, wz] = m.meta.windowPos;
      V0.set(wx, wy, wz).applyMatrix4(m.group.matrixWorld);
      C.position.copy(V0);
      G.lookT = Math.max(0, (G.lookT || 0) - dt);
      const lookYaw = G.lookT > 0 ? clamp(angd(s.yaw, G.cy), -0.6, 0.6) : 0;
      const lookPitch = G.lookT > 0 ? clamp(G.cp - 0.14, -0.35, 0.35) : 0;
      V1.set(
        V0.x + Lx * 16 + Fx * (5.5 + lookYaw * 10) - Ux * (3.6 + lookPitch * 8),
        V0.y + Ly * 16 + Fy * (5.5 + lookYaw * 10) - Uy * (3.6 + lookPitch * 8),
        V0.z + Lz * 16 + Fz * (5.5 + lookYaw * 10) - Uz * (3.6 + lookPitch * 8)
      );
      C.up.set(Ux, Uy, Uz);
      C.lookAt(V1);
      C.up.set(0, 1, 0);
      fov = 66;
    } else if (this.on === 'pilot' && this._camMode === 1 && m) {
      // Cockpit view rotated with aircraft attitude
      const [cx, cy0, cz] = m.meta.cockpitPos;
      V0.set(cx, cy0, cz).applyMatrix4(m.group.matrixWorld);
      C.position.copy(V0);
      G.lookT = Math.max(0, (G.lookT || 0) - dt);
      const lookYaw = G.lookT > 0 ? clamp(angd(s.yaw, G.cy), -1.0, 1.0) : 0;
      const lookPitch = G.lookT > 0 ? clamp(G.cp - 0.14, -0.5, 0.5) : 0;
      V1.set(
        V0.x + Fx * 25 + Lx * (lookYaw * 18) - Ux * (1.2 + lookPitch * 14),
        V0.y + Fy * 25 + Ly * (lookYaw * 18) - Uy * (1.2 + lookPitch * 14),
        V0.z + Fz * 25 + Lz * (lookYaw * 18) - Uz * (1.2 + lookPitch * 14)
      );
      C.up.set(Ux, Uy, Uz);
      C.lookAt(V1);
      C.up.set(0, 1, 0);
      fov = 68;
    } else {
      // Chase / Outside view
      const wide = this.on === 'pilot' && this._camMode === 2;
      const [dist, height] = wide ? s.spec.wide : s.spec.chase;
      G.lookT = Math.max(0, (G.lookT || 0) - dt);
      if (!G.lookT) {
        G.cy += angd(G.cy, s.yaw) * (1 - Math.exp(-dt * 4.5));
        G.cp += (0.14 - G.cp) * (1 - Math.exp(-dt * 2.5));
      }
      const aimYaw = this.on === 'passenger' ? s.yaw + 0.55 : G.cy;
      const bx = -Math.sin(aimYaw), bz = -Math.cos(aimYaw);
      const pitchOff = Math.sin(clamp(G.cp, -0.35, 0.85)) * dist * 0.55;
      V0.set(s.x + bx * dist, Math.max(0.55, s.y + height + pitchOff - Fy * dist * 0.35), s.z + bz * dist);
      V1.set(s.x + Fx * 8, s.y + (s.spec.eye || (s.spec.jet ? 3.2 : 1.5)), s.z + Fz * 8);
      if (!this._camReady) {
        this._camReady = true;
        this._camPos.copy(V0); this._camLook.copy(V1);
      } else {
        const k = 1 - Math.exp(-dt * 8.5);
        this._camPos.lerp(V0, k);
        this._camLook.lerp(V1, k);
      }
      C.position.copy(this._camPos);
      if (C.position.y < 0.55) C.position.y = 0.55;
      C.up.set(0, 1, 0);
      C.lookAt(this._camLook);
      fov = 60 + clamp((s.airspeed / s.spec.maxSpeed) * 14, 0, 14);
    }

    G.headPos?.set?.(C.position.x, C.position.y, C.position.z);
    if (Math.abs(C.fov - fov) > 0.05) {
      C.fov += (fov - C.fov) * (1 - Math.exp(-dt * 4));
      C.updateProjectionMatrix?.();
    }
  }

  _cleanupFlight(movePlayer) {
    const G = this.G, P = G.player;
    clearTimeout(this._crashTimer);
    this._crashing = false;
    this.on = false;
    this._flight = (this._flight || 0) + 1;
    this._removeHUD();
    try { this.eng?.stop?.(); } catch { /* ignore */ }
    this.eng = null;
    if (G.hl) G.hl.intensity = 0;

    if (this.model) {
      if (G.me?.group && G.me.group.parent === this.model.group) G.scene?.add?.(G.me.group);
      this.model.dispose();
      this.model = null;
    }
    if (this._saved) {
      const sv = this._saved;
      if (G.city) { G.city.view = sv.view; G.city.lx = null; }
      if (G.sky) {
        G.sky.fogMul = sv.fogMul;
        G.sky.setShadowSize?.(sv.shadow);
        if (G.sky.snow) G.sky.snow.visible = sv.snowVis;
      }
      if (G.cam) {
        G.cam.near = sv.near; G.cam.far = sv.far; G.cam.fov = 62; G.cam.updateProjectionMatrix?.();
      }
      this._saved = null;
    }

    if (G.me?.group) {
      if (G.scene && G.me.group.parent !== G.scene) G.scene.add(G.me.group);
      G.me.group.visible = true;
      G.me.group.rotation.set(0, P.yaw, 0);
    }

    if (movePlayer) {
      const b = G.airport?.blip?.();
      if (b && Number.isFinite(b.x) && Number.isFinite(b.z)) {
        P.x = b.x; P.z = b.z; P.yaw = b.yaw ?? Math.PI / 2;
      } else {
        const q = G.roads?.near?.(this.s?.x ?? RUNWAY.x, this.s?.z ?? RUNWAY.z, e => e.main, 8)
          || G.roads?.near?.(-2467, 1461, e => e.main, 8)
          || G.places?.victoriapark;
        P.x = q ? q.x : 0; P.z = q ? q.z : 0; P.yaw = Math.PI / 2;
        G.edge?.clamp?.(P);
      }
      P.y = 0; P.vx = P.vz = P.vy = 0;
      G.cy = P.yaw; G.cp = 0.16; G.cr = undefined;
      G.focus = P;
      G.hud?.hint?.();
      G.hud?.put?.('street', '');
      G.sfx?.('door', P);
    }
    this.s = null;
  }

  exit() {
    if (!this.on && !this.model) return;
    this._cleanupFlight(true);
  }
}
