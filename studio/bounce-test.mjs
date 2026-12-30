// node studio/bounce-test.mjs — deterministic street probes without a renderer.
import assert from 'node:assert/strict';
import { bake } from '../src/bouncework.js';

const size = 16, step = 1.5;
const scene = { size, step, x: 0, z: 0, buildings: [], roads: [], sun: [8, 7, 6], sky: [.35, .45, .55],
  dir: [.8, .6, 0], snow: 1, grass: [.1, .2, .05], wet: 0 };
const box = (x, w, col) => ({ p: [x, -32, x + w, -32, x + w, 32, x, 32], h: 14, col });
const brick = box(-6, 4, [.6, .12, .05]), shade = box(7, 3, [.1, .1, .1]);
function sample(opts = {}, i = 8) {
  const pixels = bake({ ...scene, ...opts }), a = (8 * size * 2 + i) * 4, b = a + size * 4;
  return { floor: [...pixels.slice(a, a + 4)], wall: [...pixels.slice(b, b + 4)] };
}
const field = sample(), west = sample({ buildings: [brick] }), alley = sample({ buildings: [brick, shade] });
assert.equal(field.floor[3], 255);
assert.deepEqual(field.wall, [0, 0, 0, 0]);
assert.ok(west.wall[0] > 4 * west.wall[1] && west.wall[3] > 0, 'sunlit brick colours the street');
assert.ok(alley.floor[0] < west.floor[0] / 3 && alley.wall[0] < west.wall[0] / 3, 'shadow reaches snow and opposite wall');
assert.ok(sample({ snow: 0 }).floor[0] < field.floor[0] / 3, 'snowmelt');
assert.ok(sample({ roads: [[-20, 0, 20, 0, 8]] }).floor[0] < field.floor[0] / 2, 'ploughed road');
assert.deepEqual(sample({ buildings: [brick] }, 5), { floor: [0,0,0,0], wall: [0,0,0,0] }, 'solid probes are invalid');
assert.deepEqual(west, sample({ buildings: [brick, box(-9, 2, [0,1,0])] }), 'no colour behind the first hit');
assert.deepEqual(west, sample({ buildings: [brick], x: 3 * step }, 5), 'recentring preserves world-space samples');
console.log({ field, west, alley });
