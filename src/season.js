// Spring, summer, fall and winter. One set of uniforms is shared by the ground, roofs, trees, cars and props,
// so the snow melts and comes back in front of you without rebuilding anything.
import * as THREE from 'three';
const X = (gu, en) => ({ gu, en }), C = h => new THREE.Color(h);

export const SZ = {
  sno: { value: 1 }, // lying snow, 0..1
  gA: { value: C('#6b5c3c') }, gB: { value: C('#8f7d52') }, // grass, dark and light
  lit: { value: 0 }, // fallen leaves on the ground
  lA: { value: C('#ffffff') }, lB: { value: C('#ffffff') }, // tree leaves
  time: { value: 0 },
};

// wx: weather to draw from. t: temperature for shared weather. dec: how high the sun climbs.
export const SEASONS = {
  winter: { ...X('શિયાળો', 'Winter'), sno: 1, dec: -.27, leaf: 0, lit: 0, wx: ['clear', 'clear', 'flurries', 'snow', 'blizzard', 'icefog'], gA: '#6b5c3c', gB: '#8f7d52', lA: '#ffffff', lB: '#ffffff', far: 1, ridge: '#cfd9e6', bounce: '#dce8fa' },
  spring: { ...X('વસંત', 'Spring'), sno: 0, dec: .13, leaf: 1, lit: 0, wx: ['mild', 'mild', 'cloudy', 'rain', 'rain', 'storm', 'mist'], t: { cloudy: 9, rain: 7, storm: 12, mist: 5 }, gA: '#335c1c', gB: '#688a30', lA: '#8ab53a', lB: '#aebf52', far: '#7f9670', ridge: '#6f8350', bounce: '#9eb892' },
  summer: { ...X('ઉનાળો', 'Summer'), sno: 0, dec: .39, leaf: 1, lit: 0, wx: ['sunny', 'sunny', 'sunny', 'hot', 'cloudy', 'storm', 'rain', 'smoke'], t: { cloudy: 22, rain: 19, storm: 23 }, gA: '#33451a', gB: '#647a37', lA: '#66863a', lB: '#93a94f', far: '#5d8450', ridge: '#8b8f4c', bounce: '#9fb092' },
  fall: { ...X('પાનખર', 'Fall'), sno: 0, dec: -.04, leaf: 1, lit: 1, wx: ['crisp', 'crisp', 'windy', 'cloudy', 'drizzle', 'drizzle', 'rain', 'firstsnow'], t: { cloudy: 7, drizzle: 6, rain: 5 }, gA: '#565a24', gB: '#8f7636', lA: '#e09a14', lB: '#b83c12', far: '#9c8259', ridge: '#a58a52', bounce: '#c49d6e' },
};
export const YEAR = ['winter', 'spring', 'summer', 'fall'];
export const SEASON_DAYS = 4;
export const seasonOf = day => YEAR[Math.floor(day / SEASON_DAYS) % 4];
// A game year is sixteen days long. The calendar starts in the middle of December.
const LEN = [31, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30];
export function calendar(day) {
  let n = 14 + Math.floor((day % (SEASON_DAYS * 4)) / (SEASON_DAYS * 4) * 365), m = 0;
  while (n >= LEN[m % 12]) n -= LEN[m++ % 12];
  return { month: (m + 11) % 12, dom: n + 1 };
}

const subs = [];
export const now = { snowy: true, id: 'winter' };
// Things that swap a texture or hide a mesh listen here. They hear the current state straight away.
export function onSeason(f) { subs.push(f); f(now); }
export function tell(id, snowy) { if (now.id === id && now.snowy === snowy) return; now.id = id; now.snowy = snowy; for (const f of subs) f(now); }

// Vertex-coloured parts tagged with blue + 2 are snow or ice: they vanish when it melts.
export const MELT = 2, ICY = new Set([0xcbe0f5, 0xc8daf0, 0xe6f0fa, 0xd9f1ff, 0xbfe0f5]);
export function melty(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uSno = SZ.sno;
    s.vertexShader = 'uniform float uSno;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif(color.b>1.9){vColor.b-=2.;if(uSno<.5)transformed=vec3(0.,-60.,0.);}');
  };
  m.customProgramCacheKey = () => 'melt1';
  return m;
}
// Snow-coloured caps that double as the lid of the prop: they turn into bare tin instead.
const CAP = C('#eef3fa');
export const MOSSY = [.835, CAP.g, CAP.b]; // the snow on a field stone: moss once it melts
export function bareCaps(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uSno = SZ.sno;
    s.vertexShader = 'uniform float uSno;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nif(uSno<.5&&distance(color.rgb,vec3(${CAP.r.toFixed(4)},${CAP.g.toFixed(4)},${CAP.b.toFixed(4)}))<.003)vColor.rgb=vec3(.150,.146,.140);
if(uSno<.5&&distance(color.rgb,vec3(${MOSSY.map(v => v.toFixed(4))}))<.003){float h=fract(sin(dot(position,vec3(12.9,78.2,37.7)))*43758.5);vColor.rgb=mix(vec3(.040,.060,.016),vec3(.11,.125,.045),h);}`);
  };
  m.customProgramCacheKey = () => 'caps2';
  return m;
}
// Patches of lying snow, the same on the ground and on the roofs. Needs a 0..1 noise value.
export const SNOW_GLSL = 'float snowAt(float n,float s){float a=mix(1.2,-.2,s);return smoothstep(a-.14,a+.14,n);}';
