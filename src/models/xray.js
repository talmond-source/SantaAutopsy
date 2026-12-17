// A see-through X-ray of Santa: bone, soft tissue, gas and the dense discs, drawn like film.
import * as THREE from 'three';
import { V, sdEllipsoid as E, sdCapsule as C, smin, smax, meshFromSDF } from '../gfx/sdf.js';
import { torsoSDF } from './body.js';
import { PLACE } from './anatomy.js';
import { PERF } from './organs.js';

// ---- film shader: dense things add light, gas takes it away ----
function xmat({ k = 0.2, edge = 0.0, tint = [1, 1, 1], sub = false }) {
  return new THREE.ShaderMaterial({
    uniforms: { k: { value: k }, edge: { value: edge }, tint: { value: new THREE.Vector3(...tint) }, uOn: { value: 1 } },
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = -mv.xyz; vW=(modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`
      uniform float k; uniform float edge; uniform vec3 tint; uniform float uOn;
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){
        float f = abs(dot(normalize(vN), normalize(vV)));
        float a = mix(f, 0.35 + 0.65*pow(1.0-f, 1.6), edge);
        a *= 0.94 + 0.12*hash(floor(vW*900.0));
        gl_FragColor = vec4(tint*a*k*uOn, 1.0);
      }`,
    blending: sub ? THREE.SubtractiveBlending : THREE.AdditiveBlending,
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  });
}

// ---- bones ----
function insetPoint(x, ang, inset) {   // walk out from the middle of the chest until just inside the skin
  const c = V(x, 0.19, 0), d = V(0, Math.sin(ang), Math.cos(ang));
  let r = 0.02, p = V(0, 0, 0);
  for (; r < 0.45; r += 0.002) { p.x = x; p.y = c.y + d.y * r; p.z = d.z * r; if (torsoSDF(p) > -inset) break; }
  return new THREE.Vector3(x, c.y + d.y * (r - 0.002), d.z * (r - 0.002));
}
function ribs(mat, cart) {
  const g = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const xb = -0.6 + i * 0.03, slope = 0.06 + i * 0.006;
    const endAng = i < 7 ? 1.36 : i < 10 ? 0.95 - (i - 7) * 0.12 : 0.1 - (i - 10) * 0.25;   // how far round to the front it reaches
    for (const s of [-1, 1]) {
      const pts = [];
      for (let t = 0; t <= 1.0001; t += 1 / 16) {
        const ang = -1.25 + (endAng + 1.25) * t;                       // from beside the spine round to the front
        const p = insetPoint(xb + slope * t * t, ang, 0.028); p.z *= s; pts.push(p);
      }
      pts[0].set(xb - 0.004, 0.075, 0.03 * s);
      const c = new THREE.CatmullRomCurve3(pts);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.0055 - i * 0.0001, 8), mat));
      if (i < 7) {   // faint cartilage to the breastbone
        const a = pts[pts.length - 1], b = new THREE.Vector3(-0.56 + i * 0.03, a.y + 0.012, 0.016 * s);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 6, 0.0045, 6), cart));
      }
    }
  }
  return g;
}
function spine(mat) {
  const g = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const x = -0.67 + i * 0.039, w = 0.012 + Math.min(i, 17) * 0.0009, y = 0.07;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(w, w, 0.03, 18), mat); body.rotation.z = Math.PI / 2; body.position.set(x, y, 0); g.add(body);
    const proc = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, w * 3.4), mat); proc.position.set(x, y - 0.008, 0); g.add(proc);
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.03, 0.007), mat); sp.position.set(x + 0.004, y - 0.026, 0); g.add(sp);
  }
  return g;
}
function pelvisSDF(p) {
  let d = 1;
  for (const s of [-1, 1]) {
    // iliac wing: a broad fan that flares out from the sacrum, thin like a shell
    const fan = E(p, V(0.27, 0.1, 0.085 * s), V(0.058, 0.06, 0.09));
    const shell = Math.abs(p.y - 0.1 + (Math.abs(p.z) - 0.1) * 0.35) - 0.006;
    d = Math.min(d, smax(fan, shell, 0.004));
    d = smin(d, C(p, V(0.29, 0.1, 0.14 * s), V(0.38, 0.1, 0.1 * s), 0.014), 0.02);          // down to the hip socket
    d = smin(d, E(p, V(0.385, 0.1, 0.1 * s), V(0.018, 0.018, 0.018)), 0.01);                 // the socket rim
    d = smin(d, C(p, V(0.39, 0.1, 0.095 * s), V(0.425, 0.13, 0.012 * s), 0.009), 0.012);    // pubic bone, meeting in the middle
    d = smin(d, C(p, V(0.395, 0.09, 0.1 * s), V(0.445, 0.075, 0.055 * s), 0.01), 0.012);    // seat bone
    d = smin(d, C(p, V(0.445, 0.075, 0.055 * s), V(0.43, 0.12, 0.02 * s), 0.007), 0.01);    // closes the ring
  }
  d = smin(d, E(p, V(0.3, 0.07, 0), V(0.065, 0.03, 0.04)), 0.02);                            // sacrum
  return d;
}
function scapulaSDF(p) {
  return smax(E(p, V(-0.53, 0.05, 0.16), V(0.09, 0.02, 0.06)), Math.abs(p.y - 0.05 - (p.z - 0.16) * 0.3) - 0.004, 0.003);
}
const long = (a, b, r, mat) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 8, r, 10), mat));
  for (const e of [a, b]) { const k = new THREE.Mesh(new THREE.SphereGeometry(r * 1.7, 14, 10), mat); k.position.copy(e); g.add(k); } return g; };

// ---- the dense discs (6 stacked in the stomach, 8 in pairs in the gut) ----
export function discLayout() {
  const st = PLACE.stomach.pos;
  const stack = [];
  for (let i = 0; i < 6; i++) stack.push({ p: new THREE.Vector3(st[0] + 0.01 + i * 0.0045, st[1] - 0.03, st[2] - 0.005), axis: 'x' });
  const pairSites = [PERF[0], PERF[1], V(0.042, 0.204, -0.03), V(-0.054, 0.204, 0.08)];
  const pairs = [];
  pairSites.forEach((c, k) => { for (const s of [-1, 1]) pairs.push({ p: new THREE.Vector3(c.x + s * 0.0035, c.y - 0.012, c.z), axis: 'x', site: k }); });
  return { stack, pairs, pairSites };
}

export function buildXray(body, situ) {
  const g = new THREE.Group(); g.name = 'xray';
  const bone = xmat({ k: 0.5, edge: 1, tint: [0.95, 0.98, 1.0] });
  const cart = xmat({ k: 0.12, edge: 1 });
  const soft = xmat({ k: 0.11, tint: [0.85, 0.92, 1.0] });
  const organ = xmat({ k: 0.05, tint: [0.85, 0.92, 1.0] });
  const metal = xmat({ k: 4.0, edge: 0.2, tint: [1, 1, 1] });
  const flat = xmat({ k: 0.22, edge: 1, tint: [0.95, 0.98, 1.0] });
  const gas = xmat({ k: 0.16, sub: true });
  const lungGas = xmat({ k: 0.07, sub: true });

  // soft tissue: reuse Santa's own shape
  for (const key of ['torso', 'head', 'handR', 'handL']) { const src = body.userData[key]; const m = new THREE.Mesh(src.geometry, soft); m.position.copy(src.position); m.rotation.copy(src.rotation); m.scale.copy(src.scale); g.add(m); }
  // organs, faint
  for (const k of ['liver', 'heart', 'stomach', 'lungs']) {
    const src = situ.userData.parts[k]; const c = src.clone(true);
    c.traverse(o => { if (o.isMesh) o.material = k === 'lungs' ? lungGas : organ; });
    c.position.copy(src.position); c.rotation.copy(src.rotation); c.scale.copy(src.scale); g.add(c);
  }
  // bones
  const bones = new THREE.Group(); bones.name = 'bones';
  bones.add(spine(bone), ribs(bone, cart));
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.008, 0.03), bone); st.position.set(-0.5, 0.29, 0); st.rotation.z = -0.12; bones.add(st);   // breastbone
  bones.add(new THREE.Mesh(meshFromSDF(pelvisSDF, { min: V(0.17, 0.02, -0.2), max: V(0.47, 0.19, 0.2) }, 72), bone));
  const scapG = meshFromSDF(scapulaSDF, { min: V(-0.64, 0.01, 0.09), max: V(-0.42, 0.09, 0.23) }, 48);
  bones.add(new THREE.Mesh(scapG, flat)); const sl = new THREE.Mesh(scapG, flat); sl.scale.z = -1; bones.add(sl);
  for (const s of [-1, 1]) {
    bones.add(long(V(-0.6, 0.21, 0.025 * s), V(-0.58, 0.17, 0.19 * s), 0.006, bone));            // collarbone
    bones.add(long(V(-0.54, 0.095, 0.255 * s), V(-0.3, 0.07, 0.3 * s), 0.009, bone));             // upper arm
    bones.add(long(V(-0.29, 0.075, 0.298 * s), V(-0.06, 0.055, 0.31 * s), 0.0055, bone));         // forearm bones
    bones.add(long(V(-0.29, 0.062, 0.312 * s), V(-0.06, 0.045, 0.325 * s), 0.0048, bone));
    bones.add(long(V(0.39, 0.1, 0.105 * s), V(0.72, 0.09, 0.115 * s), 0.011, bone));                  // thigh bone
  }
  const skull = new THREE.Mesh(body.userData.head.geometry, bone); bones.add(skull);
  g.add(bones);

  // gas in the bowel (dark), and the free air under the diaphragm
  const gasG = new THREE.Group(); gasG.name = 'bowelGas';
  [[0.06, 0.2, 0.15, 0.03], [-0.05, 0.215, -0.14, 0.025], [0.12, 0.18, -0.06, 0.028], [0.1, 0.19, 0.08, 0.02], [-0.16, 0.24, -0.1, 0.035]].forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), gas); m.position.set(x, y, z); m.scale.y = 0.6; gasG.add(m); });
  g.add(gasG);
  const free = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.009, 10, 40, 1.9), xmat({ k: 0.3, sub: true }));
  free.rotation.set(Math.PI / 2, 0, -0.5); free.position.set(-0.24, 0.27, 0.05); free.scale.set(1, 1, 0.5); free.name = 'freeAir';
  g.add(free);

  // discs
  const { stack, pairs } = discLayout();
  const discGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.003, 24);
  const discs = new THREE.Group(); discs.name = 'xdiscs';
  [...stack, ...pairs].forEach(d => { const m = new THREE.Mesh(discGeo, metal); m.position.copy(d.p); m.rotation.z = Math.PI / 2; discs.add(m); });
  g.add(discs);
  g.userData = { bones, discs, free };
  return g;
}
export { pelvisSDF, scapulaSDF };
