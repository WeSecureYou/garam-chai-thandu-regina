import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
// The public checkout has none. Only request files actually present in this game build.
const walkers = existsSync('public/characters') ? readdirSync('public/characters').filter(f => /^\d{2}\.glb$/.test(f)) : [];
// browsers keep people/ and scan/ for a day; the address carries a fingerprint of the files so new code never meets old files
const mark = d => { const h = createHash('md5'); for (const f of readdirSync(d, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`).sort()) h.update(f.slice(d.length)).update(readFileSync(f)); return JSON.stringify('?v=' + h.digest('hex').slice(0, 10)); };
// A shader that is needed for the first time takes 20 to 80 ms to build, and three.js holds the whole picture up for it. With
// this, a thing that has never been drawn waits a few frames off screen instead (only while playing: renderer.patient).
// patient = 2 is the rehearsal while loading: a picture that only orders its shaders (rehearse in src/main.js).
const patient = { name: 'patient-shaders', enforce: 'pre', transform(code, id) {
  if (!/three\/build\/three\.module\.js/.test(id)) return; const put = (a, b) => { if (code.split(a).length !== 2) throw new Error('three.js changed, look at patient-shaders in vite.config.js: ' + a); code = code.replace(a, () => b); };
  // Reuse Three's indexed multi-draw and counters without BatchedMesh transforms or a shader variant.
  put('renderer.render( drawStart, drawCount );', `const ranges = object.pieces ? object.pieces( camera ) : object.cityClusters && _this.blockRanges && drawStart === 0 && !material.wireframe
    && _this.blockRanges( object, camera, drawCount );
  if ( ranges ) renderer.renderMultiDraw( ranges.starts, ranges.counts, ranges.length );
  else renderer.render( drawStart, drawCount );`);
  put('const program = setProgram( camera, scene, geometry, material, object );', 'const program = setProgram( camera, scene, geometry, material, object );\nif ( program === null ) return;');
  put('let refreshProgram = false;', 'if ( program.drawn !== true ) { if ( _this.patient === 2 ? program.isReady() === false : _this.patient === true && object.parent !== null && ( object.drawn !== true || material.isMeshDepthMaterial === true ) && program.isReady() === false ) return null; program.drawn = true; } if ( material.isMeshDepthMaterial !== true ) object.drawn = true;\nlet refreshProgram = false;');
  // One material on plain and on instanced things needs two shaders, and three.js works out a long text key at every change between
  // them, only to find the shader it had a moment ago. Keep what it found, as long as nothing it was made from has changed.
  put('getProgramVariant( material, scene, object, colorSpace, toneMapping ) : getProgram( material, scene, object );', `getProgramVariant( material, scene, object, colorSpace, toneMapping ) : swapProgram( material, scene, object, envMap, fog, colorSpace, toneMapping, ( object.isInstancedMesh ? 1 : 0 ) | ( object.instanceColor ? 2 : 0 ) | ( object.morphTexture ? 4 : 0 ) | ( object.isSkinnedMesh ? 8 : 0 ) | ( object.isBatchedMesh ? 16 : 0 ) | ( object._colorsTexture ? 32 : 0 ) | ( vertexAlphas ? 64 : 0 ) | ( vertexTangents ? 128 : 0 ) | ( morphTargets ? 256 : 0 ) | ( morphNormals ? 512 : 0 ) | ( morphColors ? 1024 : 0 ) | ( object.isPoints ? 2048 : 0 ) | ( morphTargetsCount << 12 ) );`);
  put('function getProgramVariant( material, scene, object, colorSpace, toneMapping ) {', `function swapProgram( material, scene, object, envMap, fog, colorSpace, toneMapping, kind ) {
	const m = properties.get( material ), L = currentRenderState.state.lights.state, grids = countLightProbeGrids( currentRenderState.state.lightProbeGridArray );
	const kinds = m.kinds || ( m.kinds = new Map() ), k = kinds.get( kind );
	if ( k !== undefined && k.version === material.version && k.L === L && m.lastL === L && k.lights === L.version && m.lightsStateVersion === L.version && k.uniforms === m.uniforms && k.envMap === envMap && m.envMap === envMap && k.fog === fog && m.fog === fog && k.space === colorSpace && k.tone === toneMapping && k.grids === grids && m.numLightProbeGrids === grids && _clippingEnabled === false && _this.swaps !== false ) {
		updateCommonMaterialProperties( material, k );
		if ( m.currentProgram !== k.program ) { m.currentProgram = k.program; m.uniformsList = k.list || ( k.list = WebGLUniforms.seqWithValue( k.program.getUniforms().seq, m.uniforms ) ); }
		return k.program;
	}
	const program = getProgram( material, scene, object ); m.lastL = L;
	kinds.set( kind, { program, version: material.version, L, lights: L.version, uniforms: m.uniforms, envMap, fog, space: colorSpace, tone: toneMapping, grids, list: null, outputColorSpace: m.outputColorSpace, batching: m.batching, batchingColor: m.batchingColor, instancing: m.instancing, instancingColor: m.instancingColor, instancingMorph: m.instancingMorph, skinning: m.skinning, morphTargets: m.morphTargets, morphNormals: m.morphNormals, morphColors: m.morphColors, morphTargetsCount: m.morphTargetsCount, numClippingPlanes: m.numClippingPlanes, numClipIntersection: m.numIntersection, vertexAlphas: m.vertexAlphas, vertexTangents: m.vertexTangents, toneMapping: m.toneMapping } );
	return program;
}
function getProgramVariant( material, scene, object, colorSpace, toneMapping ) {`);
  // Whole cars, people and blocks outside a view are left out of its walk (src/husk.js).
  put('function projectObject( object, camera, groupOrder, sortObjects ) {', 'function projectObject( object, camera, groupOrder, sortObjects ) {\nif ( object.husk && object.visible === true && _this.unseen && camera.isArrayCamera !== true && _this.unseen( object, _frustum ) ) return;');
  put('function renderObject( object, camera, shadowCamera, light, layers, type ) {', 'function renderObject( object, camera, shadowCamera, light, layers, type ) {\nif ( object.husk && object.visible === true && scope.unseen && scope.unseen( object, _frustum ) ) return;');
  // The coarse levels of a thing can end up with no triangles left in a part: no shader, no numbers, no draw for those.
  put('const frontFaceCW = ( object.isMesh && object.matrixWorld.determinantAffine() < 0 );', 'if ( geometry.index !== null && geometry.index.count === 0 && object.drawn === true && _this.husks !== false ) return;\nconst frontFaceCW = ( object.isMesh && object.matrixWorld.determinantAffine() < 0 );');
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
