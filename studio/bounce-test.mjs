// node studio/bounce-test.mjs: the field of bounced light in plain node, without a picture.
import assert from 'node:assert/strict';
import { bake, FACES, NY } from '../src/bouncework.js';

const size = 32, step = 2, scale = 16;
const scene = { size, step, scale, x: 0, z: 0, buildings: [], roads: [], sun: [8, 7, 6], sky: [.7, .9, 1.1], dir: [.8, .6, 0], snow: 1, grass: [.1, .2, .05], wet: 0 };
const box = (x, w, col, h = 14) => ({ p: [x, -60, x + w, -60, x + w, 60, x, 60], h, col }), brick = box(-14, 8, [.6, .12, .05]), dark = box(8, 8, [.1, .1, .1]);
// light and open sky on one face (0 +x, 1 -x, 2 +z, 3 -z, 4 up, 5 down) of the point nearest x, at height layer l
function at(opts, x, face, l = 1) {
  const px = bake({ ...scene, ...opts }), i = Math.round(x / step + (size - 1) / 2), o = ((l * size + 16) * size * FACES + face * size + i) * 4;
  return { r: (px[o] / 255) ** 2 * scale, g: (px[o + 1] / 255) ** 2 * scale, b: (px[o + 2] / 255) ** 2 * scale, sky: px[o + 3] / 255 };
}
const field = { up: at({}, 1, 4), side: at({}, 1, 0), down: at({}, 1, 5) };
assert.ok(field.up.sky > .98 && field.side.sky > .95 && field.up.r < .01, 'open field: all the sky, nothing from above');
assert.ok(field.down.r > 1.8 * field.side.r && field.side.r > 1, 'snow throws light up');
const lit = at({ buildings: [brick] }, 1, 1), street = at({ buildings: [brick, dark] }, 1, 1);
assert.ok(lit.r > 2 * lit.b, 'a sunlit brick wall colours what faces it');
assert.ok(street.r < lit.r / 2 && at({ buildings: [brick, dark] }, 1, 4).sky < .8, 'the far house shades it and hides sky');
assert.ok(at({ snow: 0 }, 1, 5).r < field.down.r / 3, 'bare ground gives less than snow');
assert.ok(at({ roads: [[-30, 0, 30, 0, 9]] }, 1, 5).r < field.down.r / 1.5, 'a ploughed road gives less');
const behind = at({ buildings: [brick] }, -11, 1), hid = at({ buildings: [brick, box(-30, 16, [0, 1, 0])] }, 1, 1);
assert.ok(Math.abs(hid.g - lit.g) < .05, 'no colour through the first wall'); assert.ok(behind.r >= 0);
const big = { ...scene, size: 104, buildings: [] }; for (let i = -9; i < 9; i++) for (let j = -9; j < 9; j++) big.buildings.push({ p: [i * 18, j * 18, i * 18 + 11, j * 18, i * 18 + 11, j * 18 + 12, i * 18, j * 18 + 12], h: 8, col: [.5, .4, .3] });
bake(big); const t = performance.now(); bake(big); console.log('BOUNCE OK', Math.round(performance.now() - t) + ' ms for a full field in the background', { field, lit, street });
assert.equal(bake(big).length, 104 * 104 * NY * FACES * 4);
