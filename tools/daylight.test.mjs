import test from 'node:test';
import assert from 'node:assert/strict';
import { TIMES, daylight, periodAt } from '../src/daylight.js';
import { Sky } from '../src/sky.js';
import { createAtmosphere } from '../src/atmosphere.js';

test('four time selectors follow the same continuous winter clock', () => {
  const [day, pm, dusk, night] = Object.entries(TIMES).map(([name, { hour }]) => {
    assert.equal(periodAt(hour), name);
    return daylight(hour, .22);
  });
  assert.ok(day.x > 0 && pm.x < 0 && day.y > pm.y && pm.y > dusk.y);
  assert.ok(day.sun > pm.sun && pm.sun > dusk.sun && dusk.sun > 0);
  assert.ok(dusk.gold > pm.gold && pm.gold > day.gold);
  assert.ok(day.lamps === 0 && dusk.lamps > 0 && night.lamps === 1);
  assert.ok(night.sun === 0 && night.moon > 0);
  assert.ok(daylight(TIMES.evening.hour, 1).gold < dusk.gold);
});

test('no light jumps at midnight or the solar to lunar shadow handoff', () => {
  let last = daylight(24, .22);
  for (let minute = 0; minute < 1440; minute++) {
    const e = daylight(minute / 60, .22);
    assert.ok(Math.abs(Math.hypot(e.x, e.y, e.z) - 1) < 1e-6);
    assert.equal(e.moon * e.sun, 0);
    for (const k in e) assert.ok(Math.abs(e[k] - last[k]) < .1, k + ' at minute ' + minute);
    last = e;
  }
});

test('freeze holds the exact lighting hour and resuming crosses midnight', () => {
  const sky = { time: 23.99, w: {}, kind: 'clear', next: 50, apply() {} };
  Sky.prototype.update.call(sky, 1, null, null, true);
  assert.equal(sky.time, 23.99);
  Sky.prototype.update.call(sky, 1, null, null);
  assert.ok(sky.time > 0 && sky.time < .01);
});

test('winter sky extensions match the installed Three.js shader', () => {
  const dome = createAtmosphere();
  const { vertexShader, fragmentShader } = dome.material;
  assert.match(vertexShader, /mat3\(viewMatrix\) \* position/);
  assert.match(fragmentShader, /texColor = prairieSky/);
  assert.match(fragmentShader, /aerialCloud \+= nightCloud/);
  dome.dispose();
});
