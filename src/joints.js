// Where a joint is and which way it points. three.js works out every joint up to the street again each time it is asked;
// the walk asks some thirty times a frame for each person, mostly about joints that were worked out a line before.
// `?joints=old` puts the old way back, to time one against the other in the same build: the picture is the same.
import * as THREE from 'three';

const P = new THREE.Vector3(), S = new THREE.Vector3(), old = typeof location !== 'undefined' && new URLSearchParams(location.search).get('joints') === 'old';
export const joint = {
  old,
  fresh: old ? () => {} : (o) => o.updateWorldMatrix(true, false),
  // both only for a joint whose matrix is fresh: after updateWorldMatrix() with nothing above it moved since
  at: old ? (o, v) => o.getWorldPosition(v) : (o, v) => v.setFromMatrixPosition(o.matrixWorld),
  turn: old ? (o, q) => o.getWorldQuaternion(q) : (o, q) => { o.matrixWorld.decompose(P, q, S); return q; },
};
