import * as THREE from 'three';
import * as O from './organs.js';
// Where each organ sits inside the body (body coordinates: head -x, front +y, Santa's left -z)
export const PLACE = {
  lungs:   { pos: [-0.43, 0.15, 0], rot: [0, 0, 0], scale: 0.92 },
  heart:   { pos: [-0.37, 0.215, -0.03], rot: [0, 0.55, -0.12] },
  liver:   { pos: [-0.21, 0.205, 0.075], rot: [0, 0.25, 0.25], scale: [0.95, 0.8, 0.9] },
  stomach: { pos: [-0.18, 0.225, -0.085], rot: [0, 0, 0] },
  intestines: { pos: [0, 0, 0], rot: [0, 0, 0] },
  fluid:   { pos: [0, 0, 0], rot: [0, 0, 0] },
};
export function buildInSitu() {
  const g = new THREE.Group(); g.name = 'inSitu';
  const parts = { lungs: O.buildLungs(), heart: O.buildHeart(), liver: O.buildLiver(), stomach: O.buildStomach(), intestines: O.buildIntestines(), fluid: O.buildFluid() };
  for (const [k, o] of Object.entries(parts)) { const P = PLACE[k]; o.position.set(...P.pos); o.rotation.set(...P.rot);
    if (P.scale) Array.isArray(P.scale) ? o.scale.set(...P.scale) : o.scale.setScalar(P.scale); g.add(o); }
  g.add(O.buildDiaphragm());
  g.userData.parts = parts;
  return g;
}
