// Viewer for src/characters.js. Screenshot hooks live on window.shot.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CAST, createCharacter, randomPedLook } from '../src/characters.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fadbd');
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
scene.add(new THREE.HemisphereLight('#cfe0ff', '#8a7a6a', 0.9));
const sun = new THREE.DirectionalLight('#ffe3bc', 2.4);
sun.position.set(2.5, 3, 3.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -3 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.015;
scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#dfe6ee', roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.05, 100);
const controls = new OrbitControls(camera, renderer.domElement);
await document.fonts.ready;

let live = [];
const clear = () => { live.forEach((c) => c.dispose()); live = []; scene.children.filter((o) => o.userData.tmp).forEach((o) => scene.remove(o)); };
const make = (idOrLook, x = 0, z = 0, ry = 0, seed) => {
  const c = createCharacter(idOrLook, seed);
  c.group.position.set(x, 0, z); c.group.rotation.y = ry;
  scene.add(c.group); live.push(c);
  return c;
};
const aim = (px, py, pz, tx, ty, tz, fov = 30) => { camera.fov = fov; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.position.set(px, py, pz); controls.target.set(tx, ty, tz); controls.update(); };
const sim = (c, seconds, args) => { for (let t = 0; t < seconds; t += 1 / 60) c.update(1 / 60, args); };
const draw = () => renderer.render(scene, camera);

window.shot = {
  ids: Object.keys(CAST),
  turn(id, state = 'idle') {
    clear();
    [0, 0.75, Math.PI / 2, Math.PI].forEach((a, i) => { const c = make(id, (i - 1.5) * 0.85, 0, a); sim(c, 0.6, { state }); });
    aim(0, 1.15, 6.4, 0, 0.9, 0); draw();
  },
  face(id, angle = 0, state = 'idle', time = 0.5) {
    clear();
    const c = make(id, 0, 0, angle);
    sim(c, time, { state });
    const h = c.headY - 0.02;
    aim(0, h + 0.02, 0.95, 0, h - 0.01, 0, 24); draw();
  },
  faces(ids, angle = 0) {
    clear();
    ids.forEach((id, i) => { const c = make(id, (i % 4 - 1.5) * 0.34, 0, angle); c.group.position.y = (1 - Math.floor(i / 4)) * 0.40 - 0.2 + 1.55 - c.headY; sim(c, 0.4, {}); });
    ground.visible = false;
    aim(0, 1.54, 3.3, 0, 1.54, 0, 16); draw(); ground.visible = true;
  },
  anim(id, state, speed, times, angle = Math.PI / 2, gap = 0.9) {
    clear();
    times.forEach((tm, i) => {
      const c = make(id, (i - (times.length - 1) / 2) * gap, 0, angle);
      c.t = 3; c.phase = 0;
      if (['drive', 'sit', 'ride'].includes(state)) { c.group.position.y = 0.55; const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.4), new THREE.MeshStandardMaterial({ color: '#555' })); box.position.copy(c.group.position).y -= 0.14; box.userData.tmp = true; scene.add(box); }
      // phase-based states advance by time, loco by speed
      sim(c, tm, { state, speed, talking: state === 'talk' });
    });
    aim(0, 1.2, 2.4 + times.length * gap * 1.05, 0, 0.9, 0); draw();
  },
  crowd(n = 16) {
    clear();
    for (let i = 0; i < n; i++) { const c = make(randomPedLook(i + 3), (i % 8 - 3.5) * 0.8, -Math.floor(i / 8) * 1.3, (Math.sin(i * 7) * 0.5), i + 3); sim(c, 0.4, {}); }
    aim(0, 2.0, 9.2, 0, 0.8, -0.5); draw();
  },
  stats() {
    clear();
    const out = {};
    for (const id of Object.keys(CAST)) {
      const t0 = performance.now(); const c = make(id); const t1 = performance.now();
      const c2 = make({ ...CAST[id], id, height: CAST[id].height + 0.001 }); const t2 = performance.now();
      out[id] = { tris: c.mesh.geometry.index.count / 3, groups: c.mesh.geometry.groups.length, first: +(t1 - t0).toFixed(1), rebuild: +(t2 - t1).toFixed(1) };
      clear();
    }
    let worst = 0, sum = 0, maxT = 0; const N = 60; let first = 0;
    for (let i = 0; i < N; i++) { const t0 = performance.now(); const c = make(randomPedLook(1000 + i), 0, 0, 0, i); const dt = performance.now() - t0; maxT = Math.max(maxT, c.mesh.geometry.index.count / 3); if (i === 0) first = dt; else { worst = Math.max(worst, dt); sum += dt; } }
    clear();
    make('jigo'); renderer.info.autoReset = false; renderer.info.reset(); renderer.shadowMap.enabled = false; draw();
    out.peds = { first: +first.toFixed(1), avg: +(sum / (N - 1)).toFixed(1), worst: +worst.toFixed(1), maxTris: maxT, drawCallsSceneWithGround: renderer.info.render.calls };
    renderer.info.autoReset = true; renderer.shadowMap.enabled = true;
    return out;
  },
};
window.ready = true;

if (!navigator.webdriver) {
  const sel = document.getElementById('id'), st = document.getElementById('state'), sp = document.getElementById('speed'), tk = document.getElementById('talk');
  Object.keys(CAST).forEach((k) => sel.add(new Option(k)));
  'idle walk run drive ride sit talk punch hit fall wave drinkchai garba cheer jump'.split(' ').forEach((k) => st.add(new Option(k)));
  let c;
  const load = () => { clear(); c = make(sel.value); const y = ['drive', 'sit', 'ride'].includes(st.value) ? 0.55 : 0; c.group.position.y = y; };
  sel.onchange = load; st.onchange = load; load();
  aim(1.5, 1.5, 3.5, 0, 1, 0);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const speed = st.value === 'walk' || st.value === 'run' ? +sp.value : 0;
    c.update(clock.getDelta(), { state: st.value, speed, talking: tk.checked });
    controls.update(); draw();
    document.getElementById('info').textContent = `${c.mesh.geometry.index.count / 3} tris, ${renderer.info.render.calls} calls`;
  });
} else document.getElementById('ui').remove();
