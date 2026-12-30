// Run after a Vite production build. One frozen player camera, both paths, same shadows.
import { chromium } from 'playwright';
import { preview } from 'vite';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { ready, place } from '../game.mjs';

const quality = process.argv[2] || 'high';
const studio = JSON.parse(readFileSync('studio/shots.json'));
const out = 'shots/studio/clusters';
mkdirSync(out, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--mute-audio', '--disable-audio-output', '--ignore-gpu-blocklist', '--use-angle=metal'] });
const errors = new Set();
try {
  const phone = quality === 'low';
  const page = await browser.newPage({ viewport: phone ? { width: 844, height: 390 } : { width: studio.viewport[0], height: studio.viewport[1] }, hasTouch: phone, isMobile: phone });
  page.on('response', res => {
    const path = new URL(res.url()).pathname;
    if (res.status() >= 400 && !path.startsWith('/api/')) errors.add(res.status() + ' ' + path);
  });
  page.on('pageerror', e => errors.add(e.stack));
  page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.add(m.text().slice(0, 600)); });
  await page.addInitScript(seed => {
    Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...args) {
      return dest instanceof AudioDestinationNode ? dest : connect.call(this, dest, ...args);
    };
    HTMLMediaElement.prototype.play = async () => {};
  }, studio.seed);
  await page.goto(server.resolvedUrls.local[0] + '?q=' + quality + '&shaders');
  await ready(page);
  console.log(quality, await page.evaluate(() => {
    G.set.auto = false; G.scale = 1; G.resize();
    return { quality: G.set.q, inner: G.r.inner, multi: G.r.extensions.has('WEBGL_multi_draw'), comp: !!G.comp };
  }));
  await place(page, studio.shots.find(s => s.id === 'shops'));
  const pair = await page.evaluate(() => {
    const { r, scene, cam, comp, dial } = G, gl = r.getContext();
    r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false;
    const draw = () => {
      r.info.reset();
      if (comp) comp.render(0); else r.render(scene, cam);
    };
    dial.clusters = false;
    draw();
    const before = r.info.programs.length;
    const result = [];
    for (const clusters of [false, true]) {
      dial.clusters = clusters;
      draw();
      result.push({ clusters, triangles: r.info.render.triangles, calls: r.info.render.calls,
        programsAdded: r.info.programs.length - before, glError: gl.getError(), image: r.domElement.toDataURL() });
    }
    return result;
  });
  for (const { image, ...stat } of pair) {
    const file = `${out}/shops-${quality}-${stat.clusters ? 'on' : 'off'}.png`;
    writeFileSync(file, Buffer.from(image.split(',')[1], 'base64'));
    console.log(file, stat);
    if (stat.glError || stat.programsAdded) process.exitCode = 1;
  }
  console.log('errors', [...errors]);
  if (errors.size) process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
