import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
// The public checkout has none. Only request files actually present in this game build.
const walkers = existsSync('public/characters') ? readdirSync('public/characters').filter(f => /^\d{2}\.glb$/.test(f)) : [];
// browsers keep people/ and scan/ for a day; the address carries a fingerprint of the files so new code never meets old files
const mark = d => { const h = createHash('md5'); for (const f of readdirSync(d, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`).sort()) h.update(f.slice(d.length)).update(readFileSync(f)); return JSON.stringify('?v=' + h.digest('hex').slice(0, 10)); };
// A shader that is needed for the first time takes 20 to 80 ms to build, and three.js holds the whole picture up for it. With
// this, a thing that has never been drawn waits a few frames off screen instead (only while playing: renderer.patient).
const patient = { name: 'patient-shaders', enforce: 'pre', transform(code, id) {
  if (!/three\/build\/three\.module\.js/.test(id)) return; const put = (a, b) => { if (code.split(a).length !== 2) throw new Error('three.js changed, look at patient-shaders in vite.config.js: ' + a); code = code.replace(a, () => b); };
  // Reuse Three's indexed multi-draw and counters without BatchedMesh transforms or a shader variant.
  put('renderer.render( drawStart, drawCount );', `const ranges = object.cityClusters && _this.blockRanges && drawStart === 0 && !material.wireframe
    && _this.blockRanges( object, camera, drawCount );
  if ( ranges ) renderer.renderMultiDraw( ranges.starts, ranges.counts, ranges.length );
  else renderer.render( drawStart, drawCount );`);
  put('const program = setProgram( camera, scene, geometry, material, object );', 'const program = setProgram( camera, scene, geometry, material, object );\nif ( program === null ) return;');
  put('let refreshProgram = false;', 'if ( program.drawn !== true ) { if ( _this.patient === true && object.parent !== null && ( object.drawn !== true || material.isMeshDepthMaterial === true ) && program.isReady() === false ) return null; program.drawn = true; } if ( material.isMeshDepthMaterial !== true ) object.drawn = true;\nlet refreshProgram = false;');
  // Shadow pictures draw only the instances inside their light's box (src/shortlist.js).
  put('object.modelViewMatrix.multiplyMatrices( shadowCamera.matrixWorldInverse, object.matrixWorld );', `if ( object.isInstancedMesh && scope.sift ) { objects.update( object ); object = scope.sift( object, _frustum, light ); }
				object.modelViewMatrix.multiplyMatrices( shadowCamera.matrixWorldInverse, object.matrixWorld );`);
  // Filter only this camera's colour list, before sorting. Shadows walk the scene separately.
  put('currentRenderList.finish();', 'currentRenderList.finish();\nif ( camera.cityView ) camera.cityView.filter( scene, camera, currentRenderList, _frustum );\nif ( _this.shortlist ) _this.shortlist.view( camera, currentRenderList, _frustum, objects );');
  return { code, map: null };
} };
export default defineConfig({ base: './', plugins: [patient], define: { __WALKERS__: JSON.stringify(walkers), __PEOPLE__: mark('public/people'), __SCAN__: mark('public/scan') }, build: { target: 'es2022', chunkSizeWarningLimit: 3000 },
  // The dev server prebundles Three before normal transforms run.
  optimizeDeps: { rolldownOptions: { plugins: [{ name: patient.name, transform: patient.transform }] } },
  // the background builder takes only the few functions it uses out of the shared files
  worker: { format: 'es', rolldownOptions: { treeshake: { moduleSideEffects: id => /blockwork|workenv|facadework/.test(id) } } } });
