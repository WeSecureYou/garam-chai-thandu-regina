// Converts Microsoft Rocketbox FBX avatars + animations into compact GLBs in public/people/.
// Run: node tools/people.mjs --src "$TMPDIR/rocketbox"
// Requires Python 3 + Pillow (for TGA decode & WebP atlas packing) and meshoptimizer in <src>/tools.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { pathToFileURL } from 'url';

// Minimal DOM stubs for Three.js FBXLoader in Node
globalThis.window = globalThis;
globalThis.self = globalThis;
if (!globalThis.Image) globalThis.Image = class { constructor() { this.src = ''; } };
if (!globalThis.document) {
  globalThis.document = {
    createElement: () => ({ getContext: () => null, style: {} }),
    createElementNS: () => ({ style: {}, setAttribute() {} }),
  };
}
globalThis.URL.createObjectURL = () => 'blob:mock';
globalThis.URL.revokeObjectURL = () => {};

const args = process.argv.slice(2);
const srcArg = args.indexOf('--src');
const SRC = srcArg >= 0 ? args[srcArg + 1] : path.join(process.env.TMPDIR || '/tmp', 'rocketbox');
const OUT = path.resolve('public/people');
fs.mkdirSync(OUT, { recursive: true });

const THREE = await import(pathToFileURL(path.resolve('node_modules/three/build/three.module.js')).href);
const { FBXLoader } = await import(pathToFileURL(path.resolve('node_modules/three/examples/jsm/loaders/FBXLoader.js')).href);
THREE.TextureLoader.prototype.load = function (url) { const t = new THREE.Texture(); t.name = url; return t; };

const meshoptPath = path.join(SRC, 'tools/node_modules/meshoptimizer/meshopt_simplifier.js');
const { MeshoptSimplifier } = await import(pathToFileURL(meshoptPath).href);
await MeshoptSimplifier.ready;

const AVATARS = [
  { id: 'm_jigo',    src: 'Male_Adult_17',     gender: 'm', age: 'young', skin: 'brown',  cloth: 'jacket',  hasCap: true  },
  { id: 'm_dhruvil', src: 'Male_Adult_04',     gender: 'm', age: 'young', skin: 'brown',  cloth: 'jacket',  hasCap: true }, // big hair, no hat
  { id: 'm_kirti',   src: 'Business_Male_05',  gender: 'm', age: 'mid',   skin: 'brown',  cloth: 'suit',    hasCap: false },
  { id: 'm_bhupat',  src: 'Wood_Male_01',      gender: 'm', age: 'mid',   skin: 'brown',  cloth: 'shirt',   hasCap: true  },
  { id: 'm_vest',    src: 'Male_Adult_05',     gender: 'm', age: 'old',   skin: 'light',  cloth: 'vest',    hasCap: false },
  { id: 'm_elder',   src: 'Male_Adult_03',     gender: 'm', age: 'old',   skin: 'light',  cloth: 'tweed',   hasCap: false },
  { id: 'm_track',   src: 'Male_Adult_10',     gender: 'm', age: 'young', skin: 'light',  cloth: 'track',   hasCap: false },
  { id: 'm_hoodie',  src: 'Male_Adult_18',     gender: 'm', age: 'young', skin: 'dark',   cloth: 'hoodie',  hasCap: true  },
  { id: 'm_office',  src: 'Male_Adult_07',     gender: 'm', age: 'mid',   skin: 'light',  cloth: 'jacket',  hasCap: false },
  { id: 'm_police',  src: 'Police_Male_03',    gender: 'm', age: 'mid',   skin: 'light',  cloth: 'police',  hasCap: true, police: true },
  { id: 'f_hetal',   src: 'Female_Adult_07',   gender: 'f', age: 'young', skin: 'light',  cloth: 'jacket',  hasCap: false },
  { id: 'f_coat',    src: 'Female_Adult_09',   gender: 'f', age: 'mid',   skin: 'light',  cloth: 'coat',    hasCap: false },
  { id: 'f_auntie',  src: 'Business_Female_01',gender: 'f', age: 'mid',   skin: 'brown',  cloth: 'suit',    hasCap: false },
  { id: 'f_champa',  src: 'Business_Female_02',gender: 'f', age: 'old',   skin: 'light',  cloth: 'blazer',  hasCap: false },
  { id: 'm_denim',   src: 'Male_Adult_12',     gender: 'm', age: 'young', skin: 'dark',   cloth: 'denim',   hasCap: false },
  { id: 'm_tee',     src: 'Male_Adult_09',     gender: 'm', age: 'young', skin: 'light',  cloth: 'tee',     hasCap: false },
  { id: 'm_red',     src: 'Male_Adult_06',     gender: 'm', age: 'young', skin: 'brown',  cloth: 'jacket',  hasCap: false },
  { id: 'm_knit',    src: 'Male_Adult_13',     gender: 'm', age: 'young', skin: 'light',  cloth: 'knit',    hasCap: false },
  { id: 'm_shirt',   src: 'Male_Adult_08',     gender: 'm', age: 'mid',   skin: 'brown',  cloth: 'shirt',   hasCap: false },
  { id: 'm_kurta',   src: 'Male_Adult_15',     gender: 'm', age: 'mid',   skin: 'brown',  cloth: 'kurta',   hasCap: true  },
  { id: 'f_street',  src: 'Female_Adult_12',   gender: 'f', age: 'young', skin: 'light',  cloth: 'hoodie',  hasCap: true  },
  { id: 'f_party',   src: 'Female_Adult_03',   gender: 'f', age: 'young', skin: 'brown',  cloth: 'top',     hasCap: false },
  { id: 'f_tee',     src: 'Female_Adult_08',   gender: 'f', age: 'young', skin: 'light',  cloth: 'tee',     hasCap: false },
  { id: 'f_blue',    src: 'Female_Adult_15',   gender: 'f', age: 'mid',   skin: 'light',  cloth: 'jacket',  hasCap: false },
];

const CORE_BONES = [
  'Bip01', 'Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2',
  'Bip01_Neck', 'Bip01_Head',
  'Bip01_L_Clavicle', 'Bip01_L_UpperArm', 'Bip01_L_Forearm', 'Bip01_L_Hand',
  'Bip01_R_Clavicle', 'Bip01_R_UpperArm', 'Bip01_R_Forearm', 'Bip01_R_Hand',
  'Bip01_L_Thigh', 'Bip01_L_Calf', 'Bip01_L_Foot', 'Bip01_L_Toe0',
  'Bip01_R_Thigh', 'Bip01_R_Calf', 'Bip01_R_Foot', 'Bip01_R_Toe0',
];
for (const s of ['L', 'R']) for (let f = 0; f < 5; f++) for (const k of ['', '1', '2']) CORE_BONES.push(`Bip01_${s}_Finger${f}${k}`);
const CORE_SET = new Set(CORE_BONES);

/* ---------------------------------------------------------- GLB writer */
function align4(n) { return (n + 3) & ~3; }

function buildGLB(gltf, chunks) {
  const raw = Buffer.concat(chunks);
  const pad = align4(raw.length) - raw.length;
  const binBuf = pad ? Buffer.concat([raw, Buffer.alloc(pad)]) : raw;
  if (gltf.buffers?.length) gltf.buffers[0].byteLength = binBuf.length;

  let jsonBuf = Buffer.from(JSON.stringify(gltf));
  const jPad = align4(jsonBuf.length) - jsonBuf.length;
  if (jPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jPad, 0x20)]);

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // glTF
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jHead = Buffer.alloc(8);
  jHead.writeUInt32LE(jsonBuf.length, 0);
  jHead.writeUInt32LE(0x4e4f534a, 4); // JSON

  const bHead = Buffer.alloc(8);
  bHead.writeUInt32LE(binBuf.length, 0);
  bHead.writeUInt32LE(0x004e4942, 4); // BIN\0

  return Buffer.concat([header, jHead, jsonBuf, bHead, binBuf]);
}

function makePacker() {
  const chunks = [];
  const bufferViews = [];
  const accessors = [];
  let byteOffset = 0;

  function pushBytes(buf, target) {
    const pad = align4(byteOffset) - byteOffset;
    if (pad) { chunks.push(Buffer.alloc(pad)); byteOffset += pad; }
    const viewIdx = bufferViews.length;
    const bv = { buffer: 0, byteOffset, byteLength: buf.length };
    if (target) bv.target = target;
    bufferViews.push(bv);
    chunks.push(buf);
    byteOffset += buf.length;
    return viewIdx;
  }

  function pushAccessor(typedArr, componentType, type, target, computeMinMax = false) {
    const buf = Buffer.from(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
    const bufferView = pushBytes(buf, target);
    const numComp = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type];
    const count = typedArr.length / numComp;
    const acc = { bufferView, componentType, count, type };
    if (computeMinMax) {
      const mn = new Array(numComp).fill(Infinity);
      const mx = new Array(numComp).fill(-Infinity);
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < numComp; k++) {
          const v = typedArr[i * numComp + k];
          if (v < mn[k]) mn[k] = v;
          if (v > mx[k]) mx[k] = v;
        }
      }
      acc.min = mn.map(x => Math.fround(x));
      acc.max = mx.map(x => Math.fround(x));
    }
    const idx = accessors.length;
    accessors.push(acc);
    return idx;
  }

  return { chunks, bufferViews, accessors, pushBytes, pushAccessor };
}

/* ----------------------------------------------------- Texture packing */
const PY_PACK = `
import json, sys
from pathlib import Path
from PIL import Image

cfg = json.loads(sys.argv[1])
tdir = Path(cfg['texDir'])
out = Path(cfg['outDir'])
out.mkdir(parents=True, exist_ok=True)

def load_rgb(name):
    return Image.open(tdir / name).convert('RGB')

def load_rgba(name):
    return Image.open(tdir / name).convert('RGBA')

def make_rough_tile(spec_name, size, lo, hi):
    # Convert specular (bright=shiny) to roughness (bright=rough)
    im = Image.open(tdir / spec_name).convert('L').resize((size, size), Image.BILINEAR)
    px = im.load()
    for y in range(size):
        for x in range(size):
            s = px[x, y] / 255.0
            r = hi - s * (hi - lo)
            px[x, y] = int(max(0, min(255, round(r * 255))))
    # glTF metallicRoughness: R=0, G=roughness, B=metalness(0)
    out_im = Image.merge('RGB', (Image.new('L', (size, size), 0), im, Image.new('L', (size, size), 0)))
    return out_im

# Atlas color & normal & roughness
w, h = cfg['atlasSize']
cw, ch = w, h
col_atlas = Image.new('RGB', (cw, ch), (128, 128, 128))
nrm_w, nrm_h = cfg['normalSize']
nrm_atlas = Image.new('RGB', (nrm_w, nrm_h), (128, 128, 255))
rgh_w, rgh_h = cfg['roughSize']
rgh_atlas = Image.new('RGB', (rgh_w, rgh_h), (0, 220, 0))

for tile in cfg['tiles']:
    tx, ty, tw, th = tile['rect']
    c = load_rgb(tile['color']).resize((int(tw*cw), int(th*ch)), Image.LANCZOS)
    col_atlas.paste(c, (int(tx*cw), int(ty*ch)))
    if tile.get('normal') and (tdir / tile['normal']).exists():
        n = load_rgb(tile['normal']).resize((int(tw*nrm_w), int(th*nrm_h)), Image.LANCZOS)
        nrm_atlas.paste(n, (int(tx*nrm_w), int(ty*nrm_h)))
    if tile.get('spec') and (tdir / tile['spec']).exists():
        r = make_rough_tile(tile['spec'], int(tw*rgh_w), tile['rLo'], tile['rHi'])
        if r.size != (int(tw*rgh_w), int(th*rgh_h)):
            r = r.resize((int(tw*rgh_w), int(th*rgh_h)), Image.BILINEAR)
        rgh_atlas.paste(r, (int(tx*rgh_w), int(ty*rgh_h)))

res = {}
p_col = out / 'color.webp'
col_atlas.save(p_col, 'WEBP', quality=cfg.get('colQ', 80), method=4)
res['color'] = str(p_col)

p_nrm = out / 'normal.webp'
nrm_atlas.save(p_nrm, 'WEBP', quality=cfg.get('nrmQ', 76), method=4)
res['normal'] = str(p_nrm)

p_rgh = out / 'rough.webp'
rgh_atlas.save(p_rgh, 'WEBP', quality=75, method=4)
res['rough'] = str(p_rgh)

if cfg.get('alphaTiles'):
    aw, ah = cfg['alphaSize']
    a_atlas = Image.new('RGBA', (aw, ah), (0, 0, 0, 0))
    for tile in cfg['alphaTiles']:
        tx, ty, tw, th = tile['rect']
        im = load_rgba(tile['file']).resize((int(tw*aw), int(th*ah)), Image.LANCZOS)
        a_atlas.paste(im, (int(tx*aw), int(ty*ah)))
    p_a = out / 'alpha.webp'
    a_atlas.save(p_a, 'WEBP', quality=78, method=4)
    res['alpha'] = str(p_a)

print(json.dumps(res))
`;

function packTextures(cfg) {
  const out = execFileSync(process.env.PY || 'python3', ['-c', PY_PACK, JSON.stringify(cfg)], { encoding: 'utf8' });
  const lines = out.trim().split('\n');
  return JSON.parse(lines[lines.length - 1]);
}

/* --------------------------------------------------- Avatar conversion */
function findTex(files, prefix, kind) {
  // match exact or containing kind
  const low = kind.toLowerCase();
  return files.find(f => f.toLowerCase().includes(prefix.toLowerCase()) && f.toLowerCase().includes(low))
    || files.find(f => f.toLowerCase().includes(low));
}

function quantizeAndDedupe(verts) {
  // verts: array of { px,py,pz, nx,ny,nz, u,v, si:[4], sw:[4] }
  const map = new Map();
  const out = [];
  const idx = new Uint32Array(verts.length);
  const q = (x, s = 10000) => Math.round(x * s);
  for (let i = 0; i < verts.length; i++) {
    const vt = verts[i];
    const key = `${q(vt.px)},${q(vt.py)},${q(vt.pz)},${q(vt.nx,200)},${q(vt.ny,200)},${q(vt.nz,200)},${q(vt.u,2000)},${q(vt.v,2000)},${vt.si.join('.')},${vt.sw.map(w=>Math.round(w*255)).join('.')}`;
    let id = map.get(key);
    if (id === undefined) { id = out.length; map.set(key, id); out.push(vt); }
    idx[i] = id;
  }
  return { verts: out, indices: idx };
}

function simplifyIndices(verts, indices, targetTris) {
  if (indices.length / 3 <= targetTris) return indices;
  const pos = new Float32Array(verts.length * 3);
  for (let i = 0; i < verts.length; i++) {
    pos[i * 3] = verts[i].px;
    pos[i * 3 + 1] = verts[i].py;
    pos[i * 3 + 2] = verts[i].pz;
  }
  const [simplified] = MeshoptSimplifier.simplify(indices, pos, 3, targetTris * 3, 0.08, ['LockBorder']);
  return simplified.length >= 60 ? simplified : indices;
}

function packPrimData(packer, verts) {
  const n = verts.length;
  const pos = new Float32Array(n * 3);
  const nrm = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const jnt = new Uint8Array(n * 4);
  const wgt = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const vt = verts[i];
    pos[i * 3] = vt.px; pos[i * 3 + 1] = vt.py; pos[i * 3 + 2] = vt.pz;
    const nl = Math.hypot(vt.nx, vt.ny, vt.nz) || 1;
    nrm[i * 3] = vt.nx / nl; nrm[i * 3 + 1] = vt.ny / nl; nrm[i * 3 + 2] = vt.nz / nl;
    uv[i * 2] = vt.u; uv[i * 2 + 1] = vt.v;
    let ws = vt.sw[0] + vt.sw[1] + vt.sw[2] + vt.sw[3];
    if (ws <= 0) { jnt[i * 4] = 0; wgt[i * 4] = 1; }
    else {
      for (let k = 0; k < 4; k++) {
        jnt[i * 4 + k] = vt.si[k] & 255;
        wgt[i * 4 + k] = vt.sw[k] / ws;
      }
    }
  }
  return {
    POSITION: packer.pushAccessor(pos, 5126, 'VEC3', 34962, true),
    NORMAL: packer.pushAccessor(nrm, 5126, 'VEC3', 34962, false),
    TEXCOORD_0: packer.pushAccessor(uv, 5126, 'VEC2', 34962, false),
    JOINTS_0: packer.pushAccessor(jnt, 5121, 'VEC4', 34962, false),
    WEIGHTS_0: packer.pushAccessor(wgt, 5126, 'VEC4', 34962, false),
  };
}

function convertAvatar(av) {
  const adir = path.join(SRC, 'avatars', av.src);
  const fbxFile = fs.readdirSync(adir).find(f => f.endsWith('.fbx'));
  const tdir = path.join(adir, 'Textures');
  const texFiles = fs.readdirSync(tdir).sort();

  const buf = fs.readFileSync(path.join(adir, fbxFile));
  const loader = new FBXLoader();
  const root = loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  root.updateMatrixWorld(true);

  let mesh = null;
  root.traverse(o => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  if (!mesh) throw new Error('No SkinnedMesh in ' + av.src);

  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  // Extract prefix like m022 or m172 from material name
  const prefix = (mats[0].name.match(/^([mf]\d+)/i) || [])[1] || '';

  // Classify materials
  const matInfo = mats.map((m, idx) => {
    const nm = m.name.toLowerCase();
    if (nm.includes('pistol')) return { idx, role: 'drop' };
    if (nm.includes('glasses')) return { idx, role: 'glasses' };
    if (nm.includes('opacity') || nm.includes('hair')) return { idx, role: 'opacity' };
    if (nm.includes('head')) return { idx, role: 'head' };
    if (nm.includes('equip') || nm.includes('equpi')) return { idx, role: 'equip' };
    return { idx, role: 'body' };
  });

  const hasEquip = matInfo.some(m => m.role === 'equip');
  const hasOpacity = matInfo.some(m => m.role === 'opacity');
  const hasGlasses = matInfo.some(m => m.role === 'glasses');
  const hasAlpha = hasOpacity || hasGlasses;

  // Define UV atlas rects (top-left origin for glTF/PIL)
  const opaqueRects = hasEquip
    ? {
        body:  [0, 0, 0.5, 0.5],
        head:  [0.5, 0, 0.5, 0.5],
        equip: [0, 0.5, 0.5, 0.5],
      }
    : {
        body: [0, 0, 0.5, 1.0],
        head: [0.5, 0, 0.5, 1.0],
      };

  const alphaRects = hasGlasses
    ? { opacity: [0, 0, 1.0, 0.75], glasses: [0, 0.75, 1.0, 0.25] }
    : { opacity: [0, 0, 1.0, 1.0] };

  // Build texture packing config
  const tiles = [
    {
      rect: opaqueRects.body,
      color: findTex(texFiles, prefix, 'body_color'),
      normal: findTex(texFiles, prefix, 'body_normal'),
      spec: findTex(texFiles, prefix, 'body_specular'),
      rLo: 0.76, rHi: 0.94, // matte winter cloth
    },
    {
      rect: opaqueRects.head,
      color: findTex(texFiles, prefix, 'head_color'),
      normal: findTex(texFiles, prefix, 'head_normal'),
      spec: findTex(texFiles, prefix, 'head_specular'),
      rLo: 0.48, rHi: 0.72, // natural skin (~0.55)
    },
  ];
  if (hasEquip) {
    tiles.push({
      rect: opaqueRects.equip,
      color: findTex(texFiles, prefix, 'equipment_color'),
      normal: findTex(texFiles, prefix, 'equipment_normal'),
      spec: findTex(texFiles, prefix, 'equipment_specular'),
      rLo: 0.45, rHi: 0.85,
    });
  }
  const alphaTiles = [];
  if (hasOpacity) {
    const hairFile = texFiles.find(f => f.toLowerCase() === `${prefix.toLowerCase()}_opacity_color.tga`)
      || texFiles.find(f => f.toLowerCase().includes('opacity_color') && !f.toLowerCase().includes('glasses'));
    if (hairFile) alphaTiles.push({ rect: alphaRects.opacity, file: hairFile });
  }
  if (hasGlasses) {
    const glFile = texFiles.find(f => f.toLowerCase().includes('glasses_opacity'));
    if (glFile) alphaTiles.push({ rect: alphaRects.glasses, file: glFile });
  }

  const tmpTexDir = path.join(SRC, 'tex_tmp', av.id);
  const packedTex = packTextures({
    texDir: tdir,
    outDir: tmpTexDir,
    atlasSize: hasEquip ? [2048, 2048] : [2048, 1024],
    normalSize: hasEquip ? [1536, 1536] : [1536, 768],
    roughSize: hasEquip ? [512, 512] : [512, 256],
    alphaSize: [512, 512],
    tiles,
    alphaTiles,
    colQ: 80,
    nrmQ: 74,
  });

  // Collect vertices grouped into 'opaque' and 'alpha' primitives
  const geo = mesh.geometry;
  const posAttr = geo.attributes.position;
  const nrmAttr = geo.attributes.normal;
  const uvAttr = geo.attributes.uv;
  const siAttr = geo.attributes.skinIndex;
  const swAttr = geo.attributes.skinWeight;
  const idxAttr = geo.index;

  const SCALE = 0.01;
  const mWorld = mesh.matrixWorld;
  const nMat = new THREE.Matrix3().getNormalMatrix(mWorld);
  const vp = new THREE.Vector3(), vn = new THREE.Vector3();

  // Collect skeleton joints in hierarchy order starting from Bip01
  const bipRoot = root.getObjectByName('Bip01');
  if (!bipRoot) throw new Error('No Bip01 bone in ' + av.src);
  const jointNodes = [];
  const jointIdxByBone = new Map();
  function walkJoint(obj) {
    if (!obj.isBone) return;
    if (obj.name === 'Bip01_Footsteps' || obj.name === 'MotionExtractionHelper') return;
    jointIdxByBone.set(obj, jointNodes.length);
    jointNodes.push(obj);
    for (const c of obj.children) walkJoint(c);
  }
  walkJoint(bipRoot);

  // Remap FBX skeleton index -> our compact jointNodes index
  const skelRemap = mesh.skeleton.bones.map(b => jointIdxByBone.get(b) ?? 0);

  const groups = geo.groups.length ? geo.groups : [{ start: 0, count: (idxAttr ? idxAttr.count : posAttr.count), materialIndex: 0 }];
  const opaqueVerts = [];
  const alphaVerts = [];
  let minY = Infinity, maxY = -Infinity;

  for (const grp of groups) {
    const info = matInfo[grp.materialIndex];
    if (!info || info.role === 'drop') continue;
    const isAlpha = info.role === 'opacity' || info.role === 'glasses';
    const rect = isAlpha ? alphaRects[info.role] : opaqueRects[info.role];
    const target = isAlpha ? alphaVerts : opaqueVerts;
    const end = grp.start + grp.count;
    for (let k = grp.start; k < end; k++) {
      const i = idxAttr ? idxAttr.getX(k) : k;
      vp.fromBufferAttribute(posAttr, i).applyMatrix4(mWorld).multiplyScalar(SCALE);
      vn.fromBufferAttribute(nrmAttr, i).applyMatrix3(nMat).normalize();
      if (vp.y < minY) minY = vp.y;
      if (vp.y > maxY) maxY = vp.y;
      const uRaw = Math.min(0.997, Math.max(0.003, uvAttr.getX(i)));
      const vRaw = Math.min(0.997, Math.max(0.003, 1 - uvAttr.getY(i))); // top-left origin for glTF
      const u = rect[0] + uRaw * rect[2];
      const v = rect[1] + vRaw * rect[3];
      const si = [
        skelRemap[siAttr.getX(i)] ?? 0,
        skelRemap[siAttr.getY(i)] ?? 0,
        skelRemap[siAttr.getZ(i)] ?? 0,
        skelRemap[siAttr.getW(i)] ?? 0,
      ];
      const sw = [swAttr.getX(i), swAttr.getY(i), swAttr.getZ(i), swAttr.getW(i)];
      target.push({ px: vp.x, py: vp.y, pz: vp.z, nx: vn.x, ny: vn.y, nz: vn.z, u, v, si, sw });
    }
  }

  // Shift feet cleanly to y=0
  const yOff = -minY;
  for (const v of opaqueVerts) v.py += yOff;
  for (const v of alphaVerts) v.py += yOff;
  const rawHeight = maxY - minY;

  const opQ = quantizeAndDedupe(opaqueVerts);
  const alQ = hasAlpha && alphaVerts.length ? quantizeAndDedupe(alphaVerts) : null;

  // Police exceeds 9k with equipment -> simplify LOD0 gently to 8800 tris
  const opTrisRaw = opQ.indices.length / 3;
  const alTrisRaw = alQ ? alQ.indices.length / 3 : 0;
  const maxOpLod0 = Math.max(2000, 8950 - alTrisRaw);
  const opIdx0 = opTrisRaw > maxOpLod0 ? simplifyIndices(opQ.verts, opQ.indices, maxOpLod0) : opQ.indices;
  const alIdx0 = alQ ? alQ.indices : null;

  // Build LOD1 (~2000 tris total)
  const opTarget1 = Math.max(1200, Math.min(2000, Math.round(opIdx0.length / 3 * 0.28)));
  const opIdx1 = simplifyIndices(opQ.verts, opIdx0, opTarget1);
  const alIdx1 = alQ ? simplifyIndices(alQ.verts, alIdx0, Math.max(200, Math.round(alIdx0.length / 3 * 0.35))) : null;

  // Build clean bone hierarchy & inverseBindMatrices in metres (with yOff applied on root!)
  const boneWorldScaled = new Map();
  const nodes = [];
  const jointNodeIndices = [];
  // First push joint nodes
  for (let i = 0; i < jointNodes.length; i++) {
    const b = jointNodes[i];
    const p = b.position.clone().multiplyScalar(SCALE);
    if (i === 0) p.y += yOff; // shift Bip01 root by yOff (since parent is identity Y-up!)
    const q = b.quaternion.clone();
    const s = b.scale.clone();
    const localM = new THREE.Matrix4().compose(p, q, s);
    const parentIdx = jointIdxByBone.get(b.parent);
    const worldM = parentIdx !== undefined ? boneWorldScaled.get(parentIdx).clone().multiply(localM) : localM;
    boneWorldScaled.set(i, worldM);
    const node = {
      name: b.name,
      translation: [Math.fround(p.x), Math.fround(p.y), Math.fround(p.z)],
      rotation: [Math.fround(q.x), Math.fround(q.y), Math.fround(q.z), Math.fround(q.w)],
    };
    if (Math.abs(s.x - 1) > 1e-4 || Math.abs(s.y - 1) > 1e-4 || Math.abs(s.z - 1) > 1e-4) {
      node.scale = [Math.fround(s.x), Math.fround(s.y), Math.fround(s.z)];
    }
    const children = [];
    for (const c of b.children) {
      const ci = jointIdxByBone.get(c);
      if (ci !== undefined) children.push(ci);
    }
    if (children.length) node.children = children;
    jointNodeIndices.push(nodes.length);
    nodes.push(node);
  }

  // Inverse bind matrices
  const ibmArr = new Float32Array(jointNodes.length * 16);
  const invM = new THREE.Matrix4();
  for (let i = 0; i < jointNodes.length; i++) {
    invM.copy(boneWorldScaled.get(i)).invert();
    ibmArr.set(invM.elements, i * 16);
  }

  // Pack GLB buffers
  const packer = makePacker();
  const ibmAcc = packer.pushAccessor(ibmArr, 5126, 'MAT4', undefined, false);

  const opAttrs = packPrimData(packer, opQ.verts);
  const toIdxAcc = (arr) => {
    const use16 = arr.reduce((m, v) => (v > m ? v : m), 0) < 65535;
    return packer.pushAccessor(use16 ? new Uint16Array(arr) : new Uint32Array(arr), use16 ? 5123 : 5125, 'SCALAR', 34963, false);
  };
  const opIdxAcc0 = toIdxAcc(opIdx0);
  const opIdxAcc1 = toIdxAcc(opIdx1);

  let alAttrs = null, alIdxAcc0 = null, alIdxAcc1 = null;
  if (alQ) {
    alAttrs = packPrimData(packer, alQ.verts);
    alIdxAcc0 = toIdxAcc(alIdx0);
    alIdxAcc1 = toIdxAcc(alIdx1);
  }

  // Images & textures
  const imgBufCol = fs.readFileSync(packedTex.color);
  const imgBufNrm = fs.readFileSync(packedTex.normal);
  const imgBufRgh = fs.readFileSync(packedTex.rough);
  const images = [
    { bufferView: packer.pushBytes(imgBufCol), mimeType: 'image/webp' },
    { bufferView: packer.pushBytes(imgBufNrm), mimeType: 'image/webp' },
    { bufferView: packer.pushBytes(imgBufRgh), mimeType: 'image/webp' },
  ];
  const textures = [
    { sampler: 0, extensions: { EXT_texture_webp: { source: 0 } } },
    { sampler: 0, extensions: { EXT_texture_webp: { source: 1 } } },
    { sampler: 0, extensions: { EXT_texture_webp: { source: 2 } } },
  ];
  const materials = [
    {
      name: av.id + '_body',
      pbrMetallicRoughness: {
        baseColorTexture: { index: 0 },
        metallicRoughnessTexture: { index: 2 },
        metallicFactor: 0,
        roughnessFactor: 1,
      },
      normalTexture: { index: 1, scale: 0.9 },
    },
  ];

  if (alQ) {
    const imgBufAl = fs.readFileSync(packedTex.alpha);
    images.push({ bufferView: packer.pushBytes(imgBufAl), mimeType: 'image/webp' });
    textures.push({ sampler: 0, extensions: { EXT_texture_webp: { source: 3 } } });
    materials.push({
      name: av.id + '_hair',
      pbrMetallicRoughness: {
        baseColorTexture: { index: 3 },
        metallicFactor: 0,
        roughnessFactor: 0.85,
      },
      alphaMode: 'MASK',
      alphaCutoff: 0.42,
      doubleSided: true,
    });
  }

  const prims0 = [{ attributes: opAttrs, indices: opIdxAcc0, material: 0 }];
  const prims1 = [{ attributes: opAttrs, indices: opIdxAcc1, material: 0 }];
  if (alQ) {
    prims0.push({ attributes: alAttrs, indices: alIdxAcc0, material: 1 });
    prims1.push({ attributes: alAttrs, indices: alIdxAcc1, material: 1 });
  }

  const lod0NodeIdx = nodes.length;
  nodes.push({ name: 'lod0', mesh: 0, skin: 0 });
  const lod1NodeIdx = nodes.length;
  nodes.push({ name: 'lod1', mesh: 1, skin: 0 });

  const gltf = {
    asset: {
      version: '2.0',
      generator: 'gctr-tools-people',
      extras: { id: av.id, source: av.src, rawHeight: +rawHeight.toFixed(4), license: 'MIT (Microsoft Rocketbox)' },
    },
    extensionsUsed: ['EXT_texture_webp'],
    scene: 0,
    scenes: [{ nodes: [0, lod0NodeIdx, lod1NodeIdx] }],
    nodes,
    skins: [{ inverseBindMatrices: ibmAcc, skeleton: 0, joints: jointNodeIndices }],
    meshes: [
      { name: 'lod0', primitives: prims0 },
      { name: 'lod1', primitives: prims1 },
    ],
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }],
    images,
    textures,
    materials,
    bufferViews: packer.bufferViews,
    accessors: packer.accessors,
    buffers: [{ byteLength: 0 }],
  };

  const glb = buildGLB(gltf, packer.chunks);
  const outPath = path.join(OUT, `${av.id}.glb`);
  fs.writeFileSync(outPath, glb);

  const tris0 = (opIdx0.length + (alIdx0 ? alIdx0.length : 0)) / 3;
  const tris1 = (opIdx1.length + (alIdx1 ? alIdx1.length : 0)) / 3;
  console.log(`  ${av.id.padEnd(11)} ${Math.round(glb.length / 1024).toString().padStart(4)} KB  h=${rawHeight.toFixed(2)}m  lod0=${Math.round(tris0)}t  lod1=${Math.round(tris1)}t  calls=${prims0.length}`);
  return {
    id: av.id,
    file: `${av.id}.glb`,
    source: av.src,
    gender: av.gender,
    age: av.age,
    skin: av.skin,
    cloth: av.cloth,
    hasCap: av.hasCap,
    rawHeight: +rawHeight.toFixed(3),
    tris0: Math.round(tris0),
    tris1: Math.round(tris1),
    drawCalls: prims0.length,
    bytes: glb.length,
  };
}

/* ------------------------------------------------ Animation conversion */
function resampleTracks(clip, tStart, tEnd, fps, stripZ = false, name = '') {
  const dur = Math.max(0.1, tEnd - tStart);
  const steps = Math.max(2, Math.round(dur * fps));
  const times = new Float32Array(steps + 1);
  for (let i = 0; i <= steps; i++) times[i] = Math.fround((i / steps) * dur);

  // Build lookup of tracks by bone.prop
  const tracks = [];
  let nativeSpeed = 0;
  for (const tr of clip.tracks) {
    const dot = tr.name.indexOf('.');
    if (dot < 0) continue;
    const bone = tr.name.slice(0, dot);
    const prop = tr.name.slice(dot + 1);
    if (!CORE_SET.has(bone)) continue;
    if (prop === 'scale') continue;
    if (prop === 'position' && bone !== 'Bip01') continue; // only root Bip01 translates

    const isQuat = prop === 'quaternion';
    const stride = isQuat ? 4 : 3;
    const interp = tr.createInterpolant();
    const vals = new Float32Array((steps + 1) * stride);

    if (prop === 'position' && bone === 'Bip01') {
      const s0 = Array.from(interp.evaluate(tStart));
      const s1 = Array.from(interp.evaluate(tEnd));
      const dxTotal = (s1[0] - s0[0]) * 0.01;
      const dzTotal = (s1[2] - s0[2]) * 0.01;
      nativeSpeed = Math.hypot(dxTotal, dzTotal) / dur;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const t = tStart + u * dur;
        const v = interp.evaluate(t);
        const x = stripZ ? (v[0] - s0[0]) * 0.01 - dxTotal * u : (v[0] - s0[0]) * 0.01;
        const y = v[1] * 0.01;
        const z = stripZ ? (v[2] - s0[2]) * 0.01 - dzTotal * u : (v[2] - s0[2]) * 0.01;
        vals[i * 3] = Math.fround(x);
        vals[i * 3 + 1] = Math.fround(y);
        vals[i * 3 + 2] = Math.fround(z);
      }
      // Make last key match first key cleanly for looping clips
      if (stripZ) {
        vals[steps * 3] = vals[0];
        vals[steps * 3 + 1] = vals[1];
        vals[steps * 3 + 2] = vals[2];
      }
    } else if (isQuat) {
      const qPrev = new THREE.Quaternion();
      const qCur = new THREE.Quaternion();
      for (let i = 0; i <= steps; i++) {
        const t = tStart + (i / steps) * dur;
        const v = interp.evaluate(t);
        qCur.set(v[0], v[1], v[2], v[3]).normalize();
        if (i > 0 && qPrev.dot(qCur) < 0) qCur.set(-qCur.x, -qCur.y, -qCur.z, -qCur.w);
        qPrev.copy(qCur);
        vals[i * 4] = Math.fround(qCur.x);
        vals[i * 4 + 1] = Math.fround(qCur.y);
        vals[i * 4 + 2] = Math.fround(qCur.z);
        vals[i * 4 + 3] = Math.fround(qCur.w);
      }
      // Blend end smoothly to start for looping clips
      if (!/walk|cool|stroll|brisk|jog|run|sprint/.test(name)) {
        const q0 = new THREE.Quaternion(vals[0], vals[1], vals[2], vals[3]);
        const qLast = new THREE.Quaternion(vals[steps * 4], vals[steps * 4 + 1], vals[steps * 4 + 2], vals[steps * 4 + 3]);
        if (q0.dot(qLast) < 0) qLast.set(-qLast.x, -qLast.y, -qLast.z, -qLast.w);
        // Only softly close the loop over the final key (walk/run already loop natively)
        {
          const blendN = Math.min(Math.round(fps * .6), Math.floor(steps / 3));
          for (let b = 0; b < blendN; b++) {
            const idx = steps - blendN + 1 + b;
            const alpha = (b + 1) / blendN;
            const q = new THREE.Quaternion(vals[idx * 4], vals[idx * 4 + 1], vals[idx * 4 + 2], vals[idx * 4 + 3]);
            if (q.dot(q0) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
            q.slerp(q0, alpha * alpha);
            vals[idx * 4] = Math.fround(q.x);
            vals[idx * 4 + 1] = Math.fround(q.y);
            vals[idx * 4 + 2] = Math.fround(q.z);
            vals[idx * 4 + 3] = Math.fround(q.w);
          }
        }
      }
    }
    tracks.push({ bone, path: prop === 'quaternion' ? 'rotation' : 'translation', vals, isQuat });
  }
  return { name, dur, times, tracks, nativeSpeed: +nativeSpeed.toFixed(3) };
}

function buildAnimsGLB() {
  // m_ and f_ clips by name; gaits keep every key, the slower ones are thinned out
  const animSpecs = fs.readdirSync(path.join(SRC, 'anims')).filter((f) => f.endsWith('.fbx')).sort().map((f) => {
    const name = f.slice(0, -4), gait = /walk|cool|stroll|brisk|jog|run|sprint/.test(name);
    return { name, file: f, start: 0, end: gait ? -1 : /dance/.test(name) ? 8 : /talk|listen|call|text/.test(name) ? 6 : 5, fps: gait ? 24 : /cheer|clap|dance|laugh|wave/.test(name) ? 15 : 10, stripZ: gait };
  });

  // Minimal dummy nodes so glTF animation channels have valid target node indices by exact bone name
  const nodes = CORE_BONES.map(name => ({ name }));
  const nodeIdx = new Map(CORE_BONES.map((n, i) => [n, i]));

  const packer = makePacker();
  const animations = [];
  const meta = {};

  for (const sp of animSpecs) {
    const fpath = path.join(SRC, 'anims', sp.file);
    if (!fs.existsSync(fpath)) continue;
    const buf = fs.readFileSync(fpath);
    const loader = new FBXLoader();
    const g = loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
    const clip = g.animations[0];
    if (!clip) continue;
    const tEnd = sp.end > 0 ? Math.min(sp.end, clip.duration) : clip.duration;
    const rs = resampleTracks(clip, sp.start, tEnd, sp.fps, sp.stripZ, sp.name);
    const timeAcc = packer.pushAccessor(rs.times, 5126, 'SCALAR', undefined, true);
    const samplers = [];
    const channels = [];
    for (const tr of rs.tracks) {
      const targetNode = nodeIdx.get(tr.bone);
      if (targetNode === undefined) continue;
      const outAcc = tr.isQuat ? packer.pushAccessor(Int16Array.from(tr.vals, (v) => Math.round(v * 32767)), 5122, 'VEC4', undefined, false) : packer.pushAccessor(tr.vals, 5126, 'VEC3', undefined, false);
      if (tr.isQuat) packer.accessors[outAcc].normalized = true;
      const sIdx = samplers.length;
      samplers.push({ input: timeAcc, interpolation: 'LINEAR', output: outAcc });
      channels.push({ sampler: sIdx, target: { node: targetNode, path: tr.path } });
    }
    animations.push({ name: sp.name, samplers, channels });
    meta[sp.name] = { dur: +rs.dur.toFixed(3), nativeSpeed: rs.nativeSpeed, keys: rs.times.length };
    if (sp.stripZ) { // where in the cycle the left foot is furthest ahead, so every gait can step together
      const mx = new THREE.AnimationMixer(g), a = mx.clipAction(clip), L = new THREE.Vector3(), R = new THREE.Vector3(); a.play(); let best = -1e9, at = 0;
      const dir = (t) => { mx.setTime(t); g.updateMatrixWorld(true); g.getObjectByName('Bip01_L_Foot').getWorldPosition(L); g.getObjectByName('Bip01_R_Foot').getWorldPosition(R); return L.z - R.z; };
      for (let i = 0; i < 60; i++) { const d = dir(i / 60 * clip.duration * .9999); if (d > best) { best = d; at = i / 60; } }
      meta[sp.name].left = +at.toFixed(3);
    }
    console.log(`  anim ${sp.name.padEnd(6)} dur=${rs.dur.toFixed(2)}s  keys=${rs.times.length}  nativeSpeed=${rs.nativeSpeed.toFixed(2)} m/s  channels=${channels.length}`);
  }

  const gltf = {
    asset: { version: '2.0', generator: 'gctr-tools-people', extras: { anims: meta, license: 'MIT (Microsoft Rocketbox)' } },
    scene: 0,
    scenes: [{ nodes: CORE_BONES.map((_, i) => i) }],
    nodes,
    animations,
    bufferViews: packer.bufferViews,
    accessors: packer.accessors,
    buffers: [{ byteLength: 0 }],
  };
  const glb = buildGLB(gltf, packer.chunks);
  fs.writeFileSync(path.join(OUT, 'anims.glb'), glb);
  console.log(`  anims.glb   ${Math.round(glb.length / 1024).toString().padStart(4)} KB`);
  return { bytes: glb.length, clips: meta };
}

/* --------------------------------------------------------------- Run! */
console.log('Converting Rocketbox avatars from', SRC, '->', OUT);
const ONLY = args.includes('--anims');
const avatarsMeta = ONLY ? JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'))).avatars : [];
for (const av of ONLY ? [] : AVATARS) {
  avatarsMeta.push(convertAvatar(av));
}
console.log('Converting shared animations...');
const animsMeta = buildAnimsGLB();

const totalBytes = avatarsMeta.reduce((s, a) => s + a.bytes, 0) + animsMeta.bytes;
console.log(`\nTOTAL: ${(totalBytes / 1024 / 1024).toFixed(2)} MB (${avatarsMeta.length} avatars + anims.glb)`);

fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ avatars: avatarsMeta, anims: animsMeta.clips }, null, 2));
fs.writeFileSync(path.join(OUT, 'LICENSE.txt'), `MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`);
