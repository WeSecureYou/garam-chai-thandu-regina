// Sending things ahead of getting into a car (src/ahead.js), in plain node with a pretend graphics chip that counts bytes:
// what goes out per frame, that all of it is there before the view turns, and that a passer-by starts nothing.
globalThis.location = { search: process.env.SEARCH || '' }; globalThis.self = globalThis;
const THREE = await import('three'), { Ahead } = await import('../../../src/ahead.js');
let frame = { shapes: 0, bytes: 0, pics: 0, draws: 0 };
const NUM = { MAX_TEXTURE_IMAGE_UNITS: 16, MAX_VERTEX_TEXTURE_IMAGE_UNITS: 16, MAX_TEXTURE_SIZE: 8192, MAX_CUBE_MAP_TEXTURE_SIZE: 8192, MAX_VERTEX_ATTRIBS: 16, MAX_VERTEX_UNIFORM_VECTORS: 1024, MAX_VARYING_VECTORS: 30, MAX_FRAGMENT_UNIFORM_VECTORS: 1024, MAX_SAMPLES: 4, MAX_COMBINED_TEXTURE_IMAGE_UNITS: 32 }, ids = {}; let nid = 1;
const gl = new Proxy({}, { get: (o, k) => {
  if (k in o) return o[k]; if (typeof k !== 'string') return undefined; if (/^[A-Z][A-Z0-9_]*$/.test(k)) return ids[k] ||= 5e4 + nid++;
  if (k === 'getParameter') return p => { const n = Object.keys(ids).find(q => ids[q] === p); return n in NUM ? NUM[n] : /VERSION/.test(n) ? 'WebGL 2.0' : /VIEWPORT|SCISSOR_BOX/.test(n) ? [0, 0, 8, 8] : 0; };
  if (k === 'getContextAttributes') return () => ({ alpha: true }); if (k === 'getShaderPrecisionFormat') return () => ({ precision: 23 }); if (k === 'getExtension') return () => null; if (k === 'getSupportedExtensions') return () => [];
  if (k === 'getProgramParameter') return (p, q) => q === ids.ACTIVE_ATTRIBUTES ? 1 : q === ids.ACTIVE_UNIFORMS ? 0 : true; if (k === 'getActiveAttrib') return () => ({ name: 'position', type: 1, size: 1 }); if (k === 'getAttribLocation') return () => 0; if (/InfoLog|ShaderSource/.test(k)) return () => '';
  if (k === 'checkFramebufferStatus') return () => ids.FRAMEBUFFER_COMPLETE; if (/^create/.test(k)) return () => ({}); if (k === 'bufferData') return (t, a) => { frame.shapes++; frame.bytes += a.byteLength; };
  if (/^texSubImage2D|^texImage2D/.test(k)) return () => { frame.pics++; }; if (/^draw/.test(k) && k !== 'drawBuffers') return () => { frame.draws++; }; return () => null; } });
const cv = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl }; globalThis.document = { createElementNS: () => cv, createElement: () => cv };
const r = new THREE.WebGLRenderer({ canvas: cv, context: gl }); r.info.autoReset = false; r.debug.checkShaderErrors = false;
function town() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1.7, .1, 700), mats = Array.from({ length: 40 }, (_, i) => { const t = new THREE.DataTexture(new Uint8Array(64 * 64 * 4), 64, 64); t.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: t, name: 'm' + i }); });
  for (let i = 0; i < 400; i++) { const a = i / 400 * Math.PI * 2, d = 15 + i % 9 * 12, tile = new THREE.Group(), n = i % 40 ? 8 + i % 5 * 12 : 220, m = new THREE.Mesh(new THREE.SphereGeometry(1, n, n), mats[i % 40]); /* now and then a wall of 2.6 MB */ m.position.set(Math.sin(a) * d, 1, Math.cos(a) * d); tile.add(m); scene.add(tile); }
  const P = { x: 0, z: 0, vx: 0, vz: 0 }, c = { x: 2.5, z: 0, yaw: Math.PI / 2, speed: 0, mode: 'parked', v: {}, spec: { length: 4.7, height: 1.4, driver: { x: .4 } } };
  cam.position.set(0, 1.6, 0); cam.lookAt(0, 1.5, -10); const G = { r, scene, cam, player: P, traffic: { cars: [c] }, entry: {}, plane: {} }; G.ahead = new Ahead(G); return { G, P, c, scene, cam };
}
const draw = ({ scene, cam }) => { frame = { shapes: 0, bytes: 0, pics: 0, draws: 0 }; scene.updateMatrixWorld(); r.render(scene, cam); return { ...frame }; };
const turn = ({ cam, c }) => { cam.position.set(c.x - 6.5 * Math.sin(c.yaw), 2, c.z - 6.5 * Math.cos(c.yaw)); cam.lookAt(c.x, 1, c.z); }, say = f => `${f.shapes} buffers ${(f.bytes / 1024).toFixed(0)} KB, ${f.pics} pictures`;
let bad = 0; const must = (ok, t) => { if (!ok) { bad++; console.log('FAILED:', t); } };
{ const T = town(); draw(T); turn(T); console.log('without: first frame after getting in sends', say(draw(T))); }
{ const T = town(); draw(T); let top = { shapes: 0, bytes: 0, pics: 0 }, slow = 0, n = 0, last = 0;
  for (let i = 0; i < 240; i++) { frame = { shapes: 0, bytes: 0, pics: 0, draws: 0 }; const t = performance.now(); T.G.ahead.update(1 / 60); const ms = performance.now() - t, own = { ...frame }; if (i > 20) slow = Math.max(slow, ms); const f = draw(T); for (const k in own) f[k] += own[k]; if (f.shapes + f.pics) { n++; last = i; } for (const k in top) top[k] = Math.max(top[k], f[k]); }
  console.log(`with: ${n} frames, the last at ${(last / 60).toFixed(1)} s, at most`, say(top), `| looking takes at most ${slow.toFixed(1)} ms`);
  T.P.car = T.c; turn(T); T.G.ahead.update(1 / 60); const f = draw(T); console.log('with: first frame after getting in sends', say(f)); must(process.env.SEARCH || !f.shapes && !f.pics, 'something was left for the first frame');
  must(top.pics <= 1 && top.bytes < 1.7e6, 'too much in one frame'); let off = 0; T.scene.traverse(o => { if (o.isMesh && (!o.frustumCulled || o.geometry.drawRange.count !== Infinity)) off++; }); must(!off, 'a shape stays drawn out of sight'); must(!T.G.ahead.car && !T.G.ahead.shapes.length && !T.G.ahead.pics.length, 'the list is kept'); }
for (const [name, v, z, cv] of [['running past', 6.5, 6, 0], ['a car driving by', 0, 0, 12]]) { const T = town(); T.P.z = -z; T.P.vz = v; T.c.speed = cv; draw(T); let sent = 0; for (let i = 0; i < 100; i++) { frame = { shapes: 0, bytes: 0, pics: 0, draws: 0 }; T.P.z += v / 60; T.G.ahead.update(1 / 60); const p = frame.pics + frame.shapes; sent += p + draw(T).shapes; } console.log(name + ':', sent, 'sent'); must(!sent, name + ' starts it'); }
console.log(bad ? bad + ' failed' : 'all limits met'); process.exit(bad ? 1 : 0);
