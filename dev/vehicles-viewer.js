import '@fontsource/baloo-bhai-2/500.css';
import '@fontsource/baloo-bhai-2/700.css';
import '@fontsource/baloo-bhai-2/800.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VEHICLES, createVehicle } from '../src/vehicles.js';

await Promise.all([500, 700, 800].map((w) => document.fonts.load(`${w} 40px "Baloo Bhai 2"`, 'અ A')));
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xaebccb);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;
const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x8a8078, 1.0);
const sun = new THREE.DirectionalLight(0xffe2bd, 2.6);
sun.position.set(8, 9, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(hemi, sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0xc4ccd4, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 200);
const controls = new OrbitControls(camera, renderer.domElement);
let cur;
const VIEWS = { front: [0.72, 0.36, 1], rear: [-0.72, 0.36, -1], side: [1, 0.12, 0.0001], head: [0.0001, 0.12, 1], back: [0.0001, 0.12, -1], left: [-1, 0.2, 0.4] };
const $ = (i) => document.getElementById(i);
function show(id, view = 'front', zoom = 1, seed = 0, color) {
  if (cur) cur.dispose();
  cur = createVehicle(id, { seed, color });
  scene.add(cur.group);
  const s = cur.spec, box = new THREE.Box3().setFromObject(cur.group);
  const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const rad = sz.length() / 2;
  const dist = rad / Math.sin((camera.fov * Math.PI) / 360) * 0.93 / zoom;
  camera.position.copy(c).add(new THREE.Vector3(...VIEWS[view]).normalize().multiplyScalar(dist));
  controls.target.copy(c); controls.update();
  $('pick').value = id;
  apply();
  return s;
}
function apply() {
  cur.setLights({ head: $('head').checked, brake: $('brake').checked, indicator: $('ind').checked ? 2 : 0, beacon: $('beacon').checked });
  cur.setDamage(+$('dmg').value);
  const n = $('night').checked;
  sun.intensity = n ? 0.15 : 2.6; hemi.intensity = n ? 0.12 : 1; scene.environmentIntensity = n ? 0.06 : 0.5;
  scene.background.set(n ? 0x0b1020 : 0xaebccb);
}
for (const id in VEHICLES) $('pick').add(new Option(id, id));
$('pick').onchange = () => show($('pick').value);
for (const i of ['head', 'brake', 'ind', 'beacon', 'night', 'dmg']) $(i).oninput = apply;
renderer.setAnimationLoop(() => renderer.render(scene, camera));

// test hooks: draw calls / triangles of the vehicle alone (no shadow pass), wheel contact, facing
window.stats = (id) => {
  show(id);
  const s = new THREE.Scene(); s.add(cur.group);
  const cam = new THREE.PerspectiveCamera(90, 1, 0.1, 500); cam.position.set(14, 8, 12); cam.lookAt(0, 1, 0);
  renderer.shadowMap.enabled = false; renderer.render(s, cam);
  const calls = renderer.info.render.calls, tris = renderer.info.render.triangles;
  renderer.shadowMap.enabled = true;
  cur.group.updateMatrixWorld(true);
  const wheelMin = cur.wheels.map((w) => +new THREE.Box3().setFromObject(w.obj, true).min.y.toFixed(3));
  const box = new THREE.Box3().setFromObject(cur.group, true);
  scene.add(cur.group);
  return { id, calls, tris, wheelMin, size: box.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)), minY: +box.min.y.toFixed(3), maxZ: +box.max.z.toFixed(2), minZ: +box.min.z.toFixed(2), frontZ: cur.wheels.filter((w) => w.front).map((w) => w.obj.getWorldPosition(new THREE.Vector3()).z) };
};
window.show = show;
window.set = (o) => { for (const [k, v] of Object.entries(o)) { const e = $(k); if (e.type === 'checkbox') e.checked = v; else e.value = v; } apply(); };
window.poke = (steer, dist) => { cur.setSteer(steer); cur.spin(dist); };
show('rickshaw');
window.ready = true;
