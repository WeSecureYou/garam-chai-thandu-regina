// Hands new shapes to the graphics chip a little at a time. A shape's numbers normally all go over in the frame it first
// appears in, which is a hitch; this invisible mesh carries them across beforehand and draws nothing.
import * as THREE from 'three';
const none = new THREE.BufferAttribute(new Float32Array(9), 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', none); geo.setDrawRange(0, 0);
const list = [];
export const Feed = {
  mesh: new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false })),
  add(a) { list.push(a); },
  get busy() { return list.length > 0; },
  frame() {
    for (const k in geo.attributes) if (k !== 'position') geo.deleteAttribute(k); let i = 0, ix = null;
    while (list.length && i < 6) { const a = list[0]; if (a.itemSize === 1) { if (ix) break; ix = a; } else geo.setAttribute('q' + i++, a); list.shift(); }
    geo.setIndex(ix); this.mesh.visible = i > 0 || !!ix;
  },
};
Feed.mesh.frustumCulled = false; Feed.mesh.castShadow = false;
