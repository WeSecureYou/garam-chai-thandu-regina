// Cut one outfit at a time, using the same generator as startup and phones.
import * as THREE from 'three';
import { make } from './winter.js';

function mesh({ attributes, index, bind, names, parents, inverses }) {
  const bones = names.map(name => ({ name, isBone: true }));
  bones.forEach((b, i) => b.parent = bones[parents[i]]);
  const skeleton = { bones, boneInverses: inverses.map(m => new THREE.Matrix4().fromArray(m)) };
  const geometry = new THREE.BufferGeometry();
  for (const [key, array, size, normalized] of attributes) geometry.setAttribute(key, new THREE.BufferAttribute(array, size, normalized));
  if (index) geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return { geometry, skeleton, bindMatrix: new THREE.Matrix4().fromArray(bind) };
}

self.onmessage = ({ data }) => {
  const group = data.meshes.map(mesh), it = make(group, data.style, data.detail);
  let result;
  do result = it.next(); while (!result.done);
  if (!result.value) return self.postMessage(null);
  const { shell, trims } = result.value;
  const buffers = [];
  const send = attr => { buffers.push(attr.array.buffer); return attr.array; };
  const attributes = Object.entries(shell.attributes).map(([key, a]) => [key, send(a), a.itemSize]);
  const body = trims.map((g, i) => ({
    index: send(g.index),
    position: g.attributes.position !== group[i].geometry.attributes.position ? send(g.attributes.position) : null,
  }));
  self.postMessage({ attributes, index: send(shell.index), body }, buffers);
};
