import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
// ---- signed distance primitives (p, centres, radii are plain arrays/objects for speed) ----
export const V = (x, y, z) => ({ x, y, z });
export function sdEllipsoid(p, c, r) { // approximate (Inigo Quilez)
  const x = (p.x - c.x) / r.x, y = (p.y - c.y) / r.y, z = (p.z - c.z) / r.z;
  const k0 = Math.sqrt(x * x + y * y + z * z);
  const x2 = x / r.x, y2 = y / r.y, z2 = z / r.z;
  const k1 = Math.sqrt(x2 * x2 + y2 * y2 + z2 * z2);
  return k1 === 0 ? -Math.min(r.x, r.y, r.z) : k0 * (k0 - 1) / k1;
}
export function sdCapsule(p, a, b, ra, rb = ra) { // round cone between a and b
  const bax = b.x - a.x, bay = b.y - a.y, baz = b.z - a.z;
  const pax = p.x - a.x, pay = p.y - a.y, paz = p.z - a.z;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz)));
  const dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
}
export function sdSphere(p, c, r) { const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z; return Math.sqrt(dx * dx + dy * dy + dz * dz) - r; }
export function smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
export function smax(a, b, k) { return -smin(-a, -b, k); }
// cheap 3D value noise for displacing fields
function hash(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
export function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(c(0,0,0), c(1,0,0), u), l(c(0,1,0), c(1,1,0), u), v), l(l(c(0,0,1), c(1,0,1), u), l(c(0,1,1), c(1,1,1), u), v), w) * 2 - 1;
}
export function fbm3(x, y, z, oct = 3) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, z * f); f *= 2.03; a *= 0.5; } return s; }

// Build a smooth mesh from a signed distance function inside a box.
// box: {min:V, max:V}; res = cells along the longest side.
/* ---- baked meshes: build-time marching cubes, shipped compressed ---- */
let BAKE = null, RECORD = null;
export function setBake(map) { BAKE = map; }
export function startRecording() { RECORD = new Map(); return RECORD; }
export function sdfKey(sdf, box, res) {
  const p = V(0, 0, 0); let h = `${res}|${box.min.x.toFixed(4)},${box.min.y.toFixed(4)},${box.min.z.toFixed(4)},${box.max.x.toFixed(4)},${box.max.y.toFixed(4)},${box.max.z.toFixed(4)}`;
  let r = 12345;
  for (let i = 0; i < 10; i++) {
    r = (r * 16807) % 2147483647; const a = r / 2147483647; r = (r * 16807) % 2147483647; const b = r / 2147483647; r = (r * 16807) % 2147483647; const c = r / 2147483647;
    p.x = box.min.x + a * (box.max.x - box.min.x); p.y = box.min.y + b * (box.max.y - box.min.y); p.z = box.min.z + c * (box.max.z - box.min.z);
    h += '|' + sdf(p).toFixed(5);
  }
  return h;
}
export function meshFromSDF(sdf, box, res = 64, maxPoly = 120000) {
  const key = (BAKE || RECORD) ? sdfKey(sdf, box, res) : null;
  if (BAKE && BAKE.has(key)) return BAKE.get(key);
  const g = rawMeshFromSDF(sdf, box, res, maxPoly);
  if (RECORD) RECORD.set(key, g);
  if (BAKE) BAKE.set(key, g);
  return g;
}
function rawMeshFromSDF(sdf, box, res, maxPoly) {
  const sx = box.max.x - box.min.x, sy = box.max.y - box.min.y, sz = box.max.z - box.min.z;
  const half = Math.max(sx, sy, sz) / 2 * 1.08;
  const c = V((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, (box.min.z + box.max.z) / 2);
  const mc = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, maxPoly);
  mc.isolation = 0;
  const n = mc.size, hs = mc.halfsize, f = mc.field, p = V(0, 0, 0);
  const lim = { x: sx / 2 / half * 1.04, y: sy / 2 / half * 1.04, z: sz / 2 / half * 1.04 };
  for (let z = 0; z < n; z++) { const fz = (z - hs) / hs; p.z = c.z + fz * half;
    for (let y = 0; y < n; y++) { const fy = (y - hs) / hs; p.y = c.y + fy * half;
      const outYZ = Math.abs(fz) > lim.z || Math.abs(fy) > lim.y;
      for (let x = 0; x < n; x++) { const fx = (x - hs) / hs; const i = z * n * n + y * n + x;
        if (outYZ || Math.abs(fx) > lim.x) { f[i] = -1; continue; }
        p.x = c.x + fx * half; f[i] = -sdf(p) / half * 40; } } }
  mc.update();
  const cnt = mc.count;
  const pos = mc.geometry.attributes.position.array, nor = mc.geometry.attributes.normal.array;
  const P = new Float32Array(cnt * 3), N = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++) {
    P[i*3] = c.x + pos[i*3] * half; P[i*3+1] = c.y + pos[i*3+1] * half; P[i*3+2] = c.z + pos[i*3+2] * half;
    let nx = nor[i*3], ny = nor[i*3+1], nz = nor[i*3+2]; const l = Math.hypot(nx, ny, nz) || 1;
    N[i*3] = nx / l; N[i*3+1] = ny / l; N[i*3+2] = nz / l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.computeBoundingSphere(); g.computeBoundingBox();
  mc.geometry.dispose();
  return g;
}
