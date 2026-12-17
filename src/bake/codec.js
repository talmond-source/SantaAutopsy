// Compact mesh codec: welded vertices, 16-bit positions, 8-bit normals, varint index deltas.
import * as THREE from 'three';

function weld(g) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3;
  const map = new Map(), pos = [], nor = [], idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const k = Math.round(P[i*3] * 1e5) + ',' + Math.round(P[i*3+1] * 1e5) + ',' + Math.round(P[i*3+2] * 1e5);
    let j = map.get(k);
    if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(P[i*3], P[i*3+1], P[i*3+2]); nor.push(N[i*3], N[i*3+1], N[i*3+2]); }
    else { nor[j*3] += N[i*3]; nor[j*3+1] += N[i*3+1]; nor[j*3+2] += N[i*3+2]; }
    idx[i] = j;
  }
  return { pos, nor, idx };
}

export function encode(entries) { // entries: [key, geometry][]
  const head = [], chunks = []; let off = 0;
  for (const [key, g] of entries) {
    const { pos, nor, idx } = weld(g); const nv = pos.length / 3;
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < nv; i++) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], pos[i*3+a]); mx[a] = Math.max(mx[a], pos[i*3+a]); }
    const q = new Uint16Array(nv * 3);
    for (let i = 0; i < nv; i++) for (let a = 0; a < 3; a++) q[i*3+a] = Math.round((pos[i*3+a] - mn[a]) / ((mx[a] - mn[a]) || 1) * 65535);
    const nn = new Int8Array(nv * 3 + ((4 - (nv * 3) % 4) % 4));
    for (let i = 0; i < nv; i++) { const l = Math.hypot(nor[i*3], nor[i*3+1], nor[i*3+2]) || 1; for (let a = 0; a < 3; a++) nn[i*3+a] = Math.round(nor[i*3+a] / l * 127); }
    const vb = []; let hi = 0;
    for (let i = 0; i < idx.length; i++) { let d = hi - idx[i]; if (idx[i] === hi) hi++; do { let b = d & 127; d >>>= 7; if (d) b |= 128; vb.push(b); } while (d); }
    while (vb.length % 4) vb.push(0);
    const ib = new Uint8Array(vb);
    head.push({ key, nv, ni: idx.length, mn, mx, off, ib: ib.length });
    chunks.push(new Uint8Array(q.buffer), new Uint8Array(nn.buffer), ib);
    off += q.byteLength + nn.byteLength + ib.length;
  }
  const bin = new Uint8Array(off); let o = 0; for (const c of chunks) { bin.set(c, o); o += c.length; }
  return { head, bin };
}

export function decode(head, bin) {
  const map = new Map();
  for (const h of head) {
    let o = h.off; const nv = h.nv;
    const q = new Uint16Array(bin.buffer, bin.byteOffset + o, nv * 3); o += nv * 6;
    const nb = nv * 3 + ((4 - (nv * 3) % 4) % 4);
    const nn = new Int8Array(bin.buffer, bin.byteOffset + o, nv * 3); o += nb;
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3);
    for (let i = 0; i < nv * 3; i++) { const a = i % 3; P[i] = h.mn[a] + q[i] / 65535 * (h.mx[a] - h.mn[a]); N[i] = nn[i] / 127; }
    const idx = nv > 65535 ? new Uint32Array(h.ni) : new Uint16Array(h.ni);
    let hi = 0, p = o;
    for (let i = 0; i < h.ni; i++) { let d = 0, s = 0, b; do { b = bin[p++]; d |= (b & 127) << s; s += 7; } while (b & 128); const v = hi - d; idx[i] = v; if (v === hi) hi++; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    map.set(h.key, g);
  }
  return map;
}
