import * as THREE from 'three';
// Tube along a curve whose radius varies along its length: rFn(t, angle) -> radius
export function varTube(curve, segs, radial, rFn, closed = false) {
  const frames = curve.computeFrenetFrames(segs, closed);
  const pos = [], nor = [], uv = [], idx = [], along = [];
  const P = new THREE.Vector3(), N = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; curve.getPointAt(t, P);
    const n = frames.normals[i], b = frames.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2; const r = rFn(t, a);
      N.set(0, 0, 0).addScaledVector(n, Math.cos(a)).addScaledVector(b, Math.sin(a)).normalize();
      pos.push(P.x + N.x * r, P.y + N.y * r, P.z + N.z * r); nor.push(N.x, N.y, N.z); uv.push(t, j / radial); along.push(t);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = (i + 1) * (radial + 1) + j, c = b + 1, d = a + 1;
    idx.push(a, b, d, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 1));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Snap a point onto the zero set of an SDF and push it out by `off` along the normal.
export function onSurface(sdf, p, off = 0) {
  const q = { x: p.x, y: p.y, z: p.z }, e = 0.0008;
  for (let k = 0; k < 8; k++) {
    const d = sdf(q);
    const gx = sdf({ x: q.x + e, y: q.y, z: q.z }) - sdf({ x: q.x - e, y: q.y, z: q.z });
    const gy = sdf({ x: q.x, y: q.y + e, z: q.z }) - sdf({ x: q.x, y: q.y - e, z: q.z });
    const gz = sdf({ x: q.x, y: q.y, z: q.z + e }) - sdf({ x: q.x, y: q.y, z: q.z - e });
    const l = Math.hypot(gx, gy, gz) || 1;
    const s = k === 7 ? d - off : d;
    q.x -= gx / l * s; q.y -= gy / l * s; q.z -= gz / l * s;
  }
  return new THREE.Vector3(q.x, q.y, q.z);
}
// add a per-vertex float attribute computed from position
export function addAttr(g, name, fn) {
  const p = g.attributes.position, a = new Float32Array(p.count), v = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < p.count; i++) { v.x = p.getX(i); v.y = p.getY(i); v.z = p.getZ(i); a[i] = fn(v); }
  g.setAttribute(name, new THREE.BufferAttribute(a, 1));
  return g;
}
