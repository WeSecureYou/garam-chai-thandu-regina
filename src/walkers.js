// Optional street models. Each owns one Mixamo rig and can be out on the street only once.
// Keep the regular avatar as the motion source, including its foot planting, turns and falls.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LEAN, leanLoad } from './lean.js';
import { matte } from './avatars.js';

const files = typeof __WALKERS__ === 'undefined' ? [] : __WALKERS__;
const heights = { '01': 1.66, '02': 1.78, '03': 1.83, '04': 1.71, '05': 1.75, '06': 1.73, '08': 1.88, '09': 1.62, '11': 1.8, '12': 1.7 };
const names = { Hips: 'Pelvis', Spine: 'Spine', Spine1: 'Spine1', Spine2: 'Spine2', Neck: 'Neck', Head: 'Head' };
for (const side of ['Left', 'Right']) {
  const pairs = { Shoulder: 'Clavicle', Arm: 'UpperArm', ForeArm: 'Forearm', Hand: 'Hand', UpLeg: 'Thigh', Leg: 'Calf', Foot: 'Foot', ToeBase: 'Toe0' };
  for (const [to, from] of Object.entries(pairs)) names[side + to] = side[0] + '_' + from;
}
const q = new T.Quaternion(), v = new T.Vector3(), axis = new T.Vector3();
const rest = () => new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 8)));

function finish(m) {
  m.onBeforeCompile = matte;
  m.customProgramCacheKey = () => 'matte2';
  m.envMapIntensity = .55;
  return m;
}

// Nobody changes body in plain sight: only behind the camera or far down the street.
function unseen(p, cam) {
  const e = cam.matrixWorld.elements;
  return p.dist > 45 || p.dist > 8 && (p.x - e[12]) * e[8] + (p.z - e[14]) * e[10] > 3;
}

class Walker {
  constructor(root, id) {
    this.root = root;
    this.id = id;
    this.gender = ['01', '04', '06', '09'].includes(id) ? 'f' : 'm';
    this.elder = id === '02' || id === '03';
    this.lods = [];
    this.joints = [];
    root.updateMatrixWorld(true);
    const parents = new Map();
    root.traverse(o => {
      if (o.isSkinnedMesh) {
        this.lods[+o.name.at(-1)] = o;
        o.userData.real = true; // already simplified, never snap to the generic LOD grid
        o.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 1.9);
        o.receiveShadow = true;
        finish(o.material);
      }
      if (!o.isBone) return;
      const key = o.name.replace(/^mixamorig:?/, '');
      if (/Hand(Index|Middle|Ring|Pinky)/.test(key)) o.rotateX(.32);
      if (!names[key]) return;
      const j = { bone: o, name: 'Bip01_' + names[key], parent: parents.get(o.parent),
        bind: o.getWorldQuaternion(new T.Quaternion()), target: new T.Quaternion(), offset: new T.Quaternion() };
      parents.set(o, j);
      this.joints.push(j);
      if (key === 'Hips') {
        this.hip = o.getWorldPosition(v).y;
        this.armature = o.parent.getWorldQuaternion(new T.Quaternion());
        this.inverse = o.parent.matrixWorld.clone().invert();
      }
    });
    if (this.joints.length !== Object.keys(names).length || !this.lods[0] || !this.lods[1] || !this.lods[2]) throw Error('Incomplete walker');
    root.scale.setScalar(heights[id] / this.lods[0].geometry.boundingBox.max.y);
  }

  // Submit each level once below the world, so the vertex buffers and bone texture
  // already exist when it first passes the camera. No extra scene render.
  async upload(G) {
    const textures = new Set(this.lods.flatMap(o => [o.material.map, o.material.normalMap]));
    for (const t of textures) if (t) { await rest(); G.r.initTexture(t); }
    this.root.position.y = -10000;
    G.scene.add(this.root);
    try {
      for (const mesh of this.lods) {
        for (const o of this.lods) o.visible = o === mesh;
        mesh.frustumCulled = false;
        await new Promise(done => { mesh.onAfterRender = () => done(); });
        delete mesh.onAfterRender;
        mesh.frustumCulled = true;
      }
    } finally {
      this.root.removeFromParent();
      this.root.position.y = 0;
    }
  }

  wear(c) {
    const av = c._avatar, bip = av.bones.get('Bip01'), sk = av.lod0[0].skeleton;
    const base = sk.boneInverses[sk.bones.indexOf(bip)];
    if (!base || this.joints.some(j => !av.restWorldQ.has(j.name))) return;
    this.ratio = this.hip / v.setFromMatrixPosition(base.clone().invert()).y;
    // Match the long axis of each limb in the two bind poses. The elbows and knees
    // then follow the game's actual bend, even when the two rest poses differ.
    for (const j of this.joints) {
      j.driver = av.bones.get(j.name);
      const bind = av.restWorldQ.get(j.name);
      j.offset.copy(bind).invert();
      if (/UpperArm|Forearm|Thigh|Calf|Hand/.test(j.name)) {
        axis.set(0, 1, 0).applyQuaternion(j.bind);
        v.set(1, 0, 0).applyQuaternion(bind);
        j.offset.multiply(q.setFromUnitVectors(axis, v));
      }
      j.offset.multiply(j.bind);
    }
    c.passer = this;
    av.root.visible = false;
    c.group.add(this.root);
  }

  release(c) {
    this.root.removeFromParent();
    c._avatar.root.visible = true;
    c.passer = null;
  }

  pose(av) {
    const R = this.root, bip = av.bones.get('Bip01');
    R.position.copy(av.root.position);
    R.quaternion.copy(av.root.quaternion); // includes the roll, landing and rise
    this.joints[0].bone.position.copy(bip.position).multiplyScalar(this.ratio).applyMatrix4(this.inverse);
    for (const j of this.joints) {
      // The rigs parent the thighs and shoulders differently. Transfer rotations in
      // body space, then express each one in its new parent's frame.
      j.target.copy(j.offset);
      for (let b = j.driver; b.isBone; b = b.parent) j.target.premultiply(b.quaternion);
      j.bone.quaternion.copy(j.parent?.target || this.armature).invert().multiply(j.target);
    }
    for (let i = 0; i < 3; i++) {
      this.lods[i].visible = i === av.lodLevel;
      this.lods[i].castShadow = i < 2;
    }
  }
}

export class Walkers {
  ready = [];

  warm(group, av, quality) {
    if (!files.length || quality === 'low' || !av) return;
    // Hold the exact skin, map and normal-map program in the startup shadow and colour passes.
    const sample = av.lod0[0].clone(false), map = sample.material.map;
    this.material = sample.material = finish(new T.MeshStandardMaterial({ map, normalMap: LEAN ? null : map }));
    sample.visible = true;
    group.add(sample);
  }

  async load(G) {
    if (!this.material) return;
    const loader = leanLoad(new GLTFLoader());
    for (const file of files) {
      if (G.set.q === 'low') break;
      const id = file.slice(0, 2);
      if (!heights[id]) continue;
      await rest();
      try {
        let response = await fetch(import.meta.env.BASE_URL + 'characters/' + file, { priority: 'low' });
        if (!response.ok) response = await fetch('/v2/characters/' + file, { priority: 'low' }); // the live game borrows them from its preview: these files are never in git
        if (!response.ok) continue;
        const data = await response.arrayBuffer();
        await rest();
        const { scene } = await loader.parseAsync(data, '');
        const model = new Walker(scene, id);
        if (LEAN) model.lods[0].material = model.lods[1].material;
        await model.upload(G);
        this.ready.push(model);
      } catch { /* Optional local pack: keep the ordinary people. */ }
    }
  }

  update(p, G) {
    const c = p.c, av = c._avatar;
    if (G.set.q === 'low') { c.passer?.release(c); return; }
    if (!av || av.root.userData.skipBones) return;
    if (!c.passer && this.ready.length && unseen(p, G.cam) && !p.ch && !p.phone && !['bag', 'call'].includes(c.walk?.arms) && (p.st === 'walk' || p.st === 'wait')) {
      const model = this.ready.find(m => !m.root.parent && m.gender === c.look.gender && m.elder === (m.gender === 'm' && c.look.age >= 54));
      model?.wear(c);
    }
    c.passer?.pose(av);
  }
}
