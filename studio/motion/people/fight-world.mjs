// Two bodies and the game's own Fights in plain node, for the fight tests.
import { THREE, person } from './still.mjs';
const { Fights } = await import('../../../src/fight.js'), { tumble } = await import('../../../src/ragdoll.js'), DT = +(process.env.DT || 1 / 60);
export const world = async (gap, id = 'm_office', seed = +(process.env.SEED || 4), look = {}) => {
  const a = await person('m_dhruvil', { id: 'jigo', player: true, height: 1.78 }), b = await person(id, { age: 30, height: 1.76, ...look }, 6), log = [];
  const G = { player: { x: 0, z: 0, y: 0, vx: 0, vz: 0, yaw: 0, hp: 100 }, me: { _avatar: a.av }, cy: 0, time: 0, peds: { list: [], hurt() {} }, traffic: { cars: [] }, walls: { push() {} }, hitPost() {}, sfx: (n, at) => log.push([n, G.time]), audio: { sfx: n => log.push([n, G.time]) }, jolt() {}, crime() {}, bark() {}, keys: {} };
  const p = { x: 0, z: gap, yaw: Math.PI, vx: 0, vz: 0, y: 0, st: 'walk', dist: gap, seed, c: { _avatar: b.av, look: b.av.look, group: b.group } }; G.peds.list.push(p); G.fight = new Fights(G);
  const scene = new THREE.Group(); scene.add(a.group, b.group);
  const step = (dt = DT) => {
    G.time += dt; const P = G.player; let F = null;
    if (P.rag) { const rag = tumble(P, dt, G.walls); a.group.position.set(P.x, P.y, P.z); a.group.rotation.y = P.yaw; a.av.update(dt, { state: rag ? 'tumble' : 'idle', rag }, a.group); }
    else { F = G.fight.walk(dt, 0, 0, false, false); P.x += P.vx * dt; P.z += P.vz * dt; if (!F) { P.vx = P.vz = 0; } a.group.position.set(P.x, 0, P.z); a.group.rotation.y = P.yaw; a.av.update(dt, { speed: Math.hypot(P.vx, P.vz), state: F ? 'fight' : 'idle', fight: F }, a.group); }
    let rag = null, st = 'idle', sp = 0; if (p.st === 'fall') { rag = p.rag && tumble(p, dt, G.walls); st = rag ? 'tumble' : 'idle'; if (!rag) { p.st = 'flee'; G.fight.risen(p); } } else if (p.st === 'fight') { sp = G.fight.mind(p, dt); st = 'fight'; }
    b.group.position.set(p.x, p.y, p.z); b.group.rotation.y = p.yaw; b.av.update(dt, { speed: sp, state: st, rag, fight: p.fi }, b.group); scene.updateMatrixWorld(true);
  };
  return { G, p, a, b, log, step, scene };
};
