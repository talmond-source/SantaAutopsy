import * as THREE from 'three';
import { V, sdEllipsoid as E, sdCapsule as C, sdSphere as S, smin, smax, meshFromSDF, fbm3 } from '../gfx/sdf.js';
import { procMaterial } from '../gfx/material.js';
import { varTube, onSurface } from '../gfx/geo.js';

const SEG = /* glsl */`float segDist(vec3 p, vec3 a, vec3 b){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}`;
const v3 = (a) => `vec3(${a.x.toFixed(4)},${a.y.toFixed(4)},${a.z.toFixed(4)})`;
const wet = (o = {}) => Object.assign({ roughness: 0.32, envMapIntensity: 1.25 }, o);

/* =============================== HEART =============================== */
// Local frame: base toward -x, apex toward +x, front (anterior) toward +y.
const LAD_A = V(-0.042, 0.05, 0.006), LAD_B = V(0.062, 0.022, -0.012);
function heartSDF(p) {
  let d = E(p, V(0, 0, 0), V(0.062, 0.048, 0.05));
  d = smin(d, E(p, V(0.046, -0.004, -0.008), V(0.04, 0.032, 0.032)), 0.04);       // apex
  d = smin(d, E(p, V(-0.006, 0.013, 0.024), V(0.05, 0.04, 0.035)), 0.03);         // right ventricle
  d = smin(d, E(p, V(-0.058, 0.0, 0.036), V(0.03, 0.032, 0.03)), 0.025);          // right atrium
  d = smin(d, E(p, V(-0.06, -0.016, -0.026), V(0.028, 0.028, 0.03)), 0.025);      // left atrium
  d = smin(d, E(p, V(-0.05, 0.03, -0.045), V(0.016, 0.01, 0.018)), 0.01);         // left auricle
  d = smax(d, -C(p, LAD_A, LAD_B, 0.0048), 0.006);                                 // groove for the artery
  return d + fbm3(p.x * 70, p.y * 70, p.z * 70, 2) * 0.0012;
}
const HEART_GLSL = SEG + /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float f = fbm(p*38.0);
  float fib = snoise(vec3(p.x*26.0, p.y*240.0+p.x*40.0, p.z*240.0));
  col = mix(vec3(0.30,0.06,0.06), vec3(0.44,0.11,0.09), 0.5+0.5*f);
  col *= 0.94 + 0.08*fib;
  float g = segDist(p, ${v3(LAD_A)}, ${v3(LAD_B)});
  float fat = smoothstep(0.017, 0.006, g);
  fat = max(fat, smoothstep(-0.028, -0.05, p.x) * smoothstep(-0.07, -0.05, p.x));  // fat in the groove around the base
  fat *= smoothstep(-0.35, 0.25, fbm(p*70.0) + 0.25);
  float lob = cellDist(p*520.0, 1.0);
  col = mix(col, mix(vec3(0.93,0.78,0.42), vec3(0.82,0.62,0.3), lob), fat);
  rough = mix(0.26, 0.42, fat);
  h = fib*0.25 + fat*(1.0-lob)*0.8;
}`;
function vesselMat(colA, colB, plaque = false) {
  return procMaterial(wet({ surface: /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float n = fbm(p*60.0);
  col = mix(${colA}, ${colB}, 0.5+0.5*n);
  ${plaque ? 'float pl = smoothstep(0.0,0.6, fbm(p*70.0+3.0)); col = mix(col, vec3(0.86,0.7,0.42), pl*0.45); h = pl*0.3;' : 'h = n*0.3;'}
  rough = 0.3;
}`, bump: 0.0008 }));
}
export function buildHeart() {
  const g = new THREE.Group(); g.name = 'heart';
  const body = new THREE.Mesh(meshFromSDF(heartSDF, { min: V(-0.1, -0.06, -0.075), max: V(0.095, 0.06, 0.075) }, 80), procMaterial(wet({ surface: HEART_GLSL, bump: 0.0006 })));
  body.name = 'heartMuscle'; g.add(body);
  const tube = (pts, r, mat, segs = 40) => { const c = new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))); const m = new THREE.Mesh(new THREE.TubeGeometry(c, segs, r, 16, false), mat); g.add(m); return m; };
  const art = vesselMat('vec3(0.88,0.7,0.62)', 'vec3(0.82,0.6,0.54)');
  const vein = vesselMat('vec3(0.42,0.3,0.45)', 'vec3(0.5,0.36,0.52)');
  const aorta = tube([[-0.045, 0.012, 0.0], [-0.085, 0.03, 0.004], [-0.118, 0.022, -0.008], [-0.128, 0.0, -0.034], [-0.11, -0.03, -0.046]], 0.0165, art); aorta.name = 'aorta';
  // the three branches off the top of the arch
  for (const [z, l] of [[0.004, 0.035], [-0.012, 0.033], [-0.026, 0.03]]) tube([[-0.118, 0.024, z], [-0.15, 0.03, z * 1.4], [-0.118 - l - 0.02, 0.03, z * 1.6]], 0.006, art, 12);
  const pulm = tube([[-0.035, 0.034, -0.012], [-0.07, 0.044, -0.022], [-0.095, 0.036, -0.03]], 0.0145, art); pulm.name = 'pulmonary';
  tube([[-0.095, 0.036, -0.03], [-0.11, 0.025, 0.02], [-0.105, 0.02, 0.06]], 0.0085, art, 16);
  tube([[-0.095, 0.036, -0.03], [-0.1, 0.03, -0.07]], 0.0085, art, 10);
  tube([[-0.07, 0.008, 0.046], [-0.11, 0.012, 0.048], [-0.15, 0.014, 0.046]], 0.0115, vein, 16);   // superior vena cava
  // coronary arteries on the surface, with yellow plaque showing through
  const cor = vesselMat('vec3(0.62,0.22,0.2)', 'vec3(0.55,0.18,0.17)', true);
  const path = (pts) => pts.map(a => onSurface(heartSDF, { x: a[0], y: a[1], z: a[2] }, 0.0028));
  const lad = path([[-0.04, 0.05, 0.006], [-0.01, 0.052, 0.0], [0.02, 0.045, -0.004], [0.05, 0.032, -0.01], [0.075, 0.015, -0.014]]);
  const m1 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lad), 60, 0.0036, 12), cor); m1.name = 'lad'; g.add(m1);
  const rca = path([[-0.045, 0.03, 0.04], [-0.035, 0.0, 0.06], [-0.03, -0.035, 0.05], [-0.02, -0.05, 0.02]]);
  const m2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rca), 50, 0.0028, 10), cor); g.add(m2);
  const cx = path([[-0.04, 0.035, -0.03], [-0.035, 0.0, -0.06], [-0.03, -0.035, -0.05]]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cx), 40, 0.0026, 10), cor));
  // small branches off the LAD
  for (const t of [0.3, 0.55, 0.78]) {
    const a = new THREE.CatmullRomCurve3(lad).getPointAt(t);
    const b = onSurface(heartSDF, { x: a.x + 0.016, y: a.y - 0.01, z: a.z - 0.03 }, 0.002);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 8, 0.0016, 6), cor));
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.organ = 'heart'; } });
  // findings, in heart-local coordinates
  g.userData.spots = { coronary: lad[2].clone(), muscle: new THREE.Vector3(0.03, -0.01, -0.045), aorta: new THREE.Vector3(-0.12, 0.04, -0.01) };
  return g;
}
// cross-section of a coronary artery: wall, yellow plaque, open channel (about 40% narrowed)
export function buildArterySlice() {
  const g = new THREE.Group(); g.name = 'arterySlice';
  const sh = new THREE.Shape(); sh.absarc(0, 0, 0.02, 0, Math.PI * 2);
  const hole = new THREE.Path(); hole.absarc(0.0035, 0.002, 0.0098, 0, Math.PI * 2, true); sh.holes.push(hole);
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, curveSegments: 48 }), procMaterial(wet({ surface: `void surf(vec3 p, inout vec3 col, inout float rough, inout float h){ float r=length(p.xy); col = mix(vec3(0.62,0.22,0.2), vec3(0.85,0.55,0.5), smoothstep(0.012,0.02,r)); h=snoise(p*800.0)*0.2; rough=0.35;}`, bump: 0.0004 })));
  // plaque crescent filling one side of the channel
  const pl = new THREE.Shape(); pl.absarc(0, 0, 0.0128, 0, Math.PI * 2);
  const ch = new THREE.Path(); ch.absarc(0.0035, 0.002, 0.0098, 0, Math.PI * 2, true);
  const inner = new THREE.Shape(); inner.absarc(0, 0, 0.0128, 0, Math.PI * 2);
  const open = new THREE.Path(); open.absarc(0.0052, 0.003, 0.0078, 0, Math.PI * 2, true); inner.holes.push(open);
  const plaque = new THREE.Mesh(new THREE.ExtrudeGeometry(inner, { depth: 0.0125, bevelEnabled: false, curveSegments: 48 }), procMaterial({ roughness: 0.5, surface: `void surf(vec3 p, inout vec3 col, inout float rough, inout float h){ col = mix(vec3(0.96,0.86,0.5), vec3(0.88,0.72,0.36), fbm(p*500.0)*0.5+0.5); h = fbm(p*900.0); rough=0.5;}`, bump: 0.0003 }));
  plaque.position.z = 0.0003;
  g.add(wall, plaque);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

/* =============================== LUNGS =============================== */
function lungSDF(side) { // side +1 = Santa's right (+z), -1 = left
  return (p) => {
    const q = V(p.x, p.y, p.z * side);  // mirror so the formula is written for the right lung
    let d = E(q, V(0.0, 0.0, 0.0), V(0.145, 0.085, 0.072));
    d = smin(d, E(q, V(-0.085, 0.0, 0.006), V(0.075, 0.06, 0.05)), 0.05);          // apex
    d = smin(d, E(q, V(0.07, -0.01, 0.01), V(0.07, 0.08, 0.075)), 0.05);            // broad base
    d = smax(d, -S(q, V(0.25, 0.0, 0.0), 0.12), 0.03);                               // dome of the diaphragm
    d = smax(d, -E(q, V(0.02, 0.06, -0.095), V(0.1, 0.07, 0.05)), 0.03);            // hollow where the heart sits
    if (side < 0) d = smax(d, -E(q, V(0.07, 0.07, -0.06), V(0.06, 0.05, 0.04)), 0.03); // cardiac notch on the left lung
    // fissures between the lobes
    const fis = Math.abs((q.x - 0.01) * 0.7 - (q.y + 0.02) * 0.7) - 0.0018;
    d = smax(d, -fis, 0.004);
    if (side > 0) { const f2 = Math.abs(q.x + 0.035 - q.y * 0.15) - 0.0015; if (q.y > -0.01 && q.x < 0.02) d = smax(d, -f2, 0.004); }
    return d + fbm3(q.x * 45, q.y * 45, q.z * 45, 2) * 0.0018;
  };
}
const LUNG_GLSL = /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float m = fbm(p*22.0);
  float m2 = fbm(p*70.0+5.0);
  col = mix(vec3(0.32,0.1,0.15), vec3(0.52,0.22,0.28), smoothstep(-0.35,0.45,m));   // heavy, dusky lung
  col = mix(col, vec3(0.30,0.10,0.15), smoothstep(0.2,0.6,-m2)*0.5);                  // dark congested patches
  // fine lobule pattern (polygon outlines)
  float lob = abs(snoise(p*160.0));
  col *= 0.9 + 0.12*smoothstep(0.0,0.25,lob);
  // small grey-black soot specks
  float sp = cellDist(p*150.0, 1.0);
  float soot = (1.0-smoothstep(0.1,0.2,sp)) * step(0.55, cellRand(p*150.0));
  col = mix(col, vec3(0.12,0.11,0.12), soot*0.85);
  // petechiae (tiny red dots)
  float pd = cellDist(p*700.0, 0.9);
  float pet = (1.0-smoothstep(0.1,0.2,pd)) * step(0.55, cellRand(p*700.0+2.0));
  col = mix(col, vec3(0.55,0.03,0.05), pet*0.9);
  rough = 0.3 + 0.1*m2;
  h = lob*0.4 + m2*0.5;
}`;
export function buildLungs() {
  const g = new THREE.Group(); g.name = 'lungs';
  const mat = procMaterial(wet({ surface: LUNG_GLSL, bump: 0.0007, roughness: 0.25 }));
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(meshFromSDF(lungSDF(s), { min: V(-0.18, -0.1, -0.1), max: V(0.16, 0.1, 0.1) }, 84), mat);
    m.position.set(0, 0, 0.105 * s); m.name = s > 0 ? 'lungR' : 'lungL';
    g.add(m);
  }
  // windpipe with cartilage rings, and the two airway branches
  const ringMat = procMaterial(wet({ surface: /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float r = smoothstep(0.2,0.8, sin(p.x*720.0)*0.5+0.5);
  col = mix(vec3(0.82,0.66,0.62), vec3(0.95,0.88,0.82), r); h = r; rough=0.35; }`, bump: 0.0012 }));
  const tr = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.26, 0.03, 0), new THREE.Vector3(-0.19, 0.03, 0), new THREE.Vector3(-0.13, 0.025, 0)]);
  const trachea = new THREE.Mesh(new THREE.TubeGeometry(tr, 40, 0.0115, 16), ringMat); trachea.name = 'trachea'; g.add(trachea);
  for (const s of [1, -1]) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.13, 0.025, 0), new THREE.Vector3(-0.11, 0.02, 0.035 * s), new THREE.Vector3(-0.08, 0.012, 0.065 * s)]), 20, 0.0085, 12), ringMat));
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.organ = 'lungs'; } });
  g.userData.spots = { trachea: new THREE.Vector3(-0.21, 0.042, 0), bronchi: new THREE.Vector3(-0.12, 0.032, 0.03),
    tissue: new THREE.Vector3(0.04, 0.07, 0.13), surface: new THREE.Vector3(-0.06, 0.08, -0.12), soot: new THREE.Vector3(-0.1, 0.075, 0.12) };
  return g;
}

/* =============================== LIVER =============================== */
function liverSDF(p) {
  let d = E(p, V(0.0, 0.0, 0.05), V(0.09, 0.068, 0.1));                     // big right lobe
  d = smin(d, E(p, V(-0.02, 0.01, -0.095), V(0.05, 0.024, 0.075)), 0.05);   // thin, tapering left lobe
  d = smax(d, -E(p, V(0.05, -0.1, 0.0), V(0.13, 0.075, 0.22)), 0.02);        // hollow underside
  d = smax(d, (p.x * 0.8 + p.y * 0.6) - 0.05, 0.02);                          // sharp lower front edge
  d = smax(d, -C(p, V(-0.06, 0.06, -0.012), V(0.06, 0.03, -0.022), 0.0035), 0.006); // ligament groove
  return d + fbm3(p.x * 40, p.y * 40, p.z * 40, 2) * 0.0012;
}
const LIVER_GLSL = /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float m = fbm(p*25.0);
  float lob = cellDist(p*420.0, 1.0);
  col = mix(vec3(0.62,0.44,0.27), vec3(0.74,0.56,0.34), smoothstep(-0.4,0.5,m));   // yellow, greasy (fatty) liver
  col *= 0.92 + 0.1*lob;
  // gallbladder peeking below the edge
  float gb = 1.0 - smoothstep(0.012, 0.02, length((p - vec3(0.055,-0.025,0.05))/vec3(1.0,1.0,1.6)));
  col = mix(col, vec3(0.3,0.42,0.25), gb);
  rough = 0.22 + 0.08*m;
  h = lob*0.5 + m*0.3;
}`;
export function buildLiver() {
  const g = new THREE.Group(); g.name = 'liver';
  const m = new THREE.Mesh(meshFromSDF((p) => smin(liverSDF(p), E(p, V(0.06, -0.03, 0.05), V(0.03, 0.016, 0.018)), 0.01), { min: V(-0.1, -0.08, -0.18), max: V(0.1, 0.08, 0.14) }, 84),
    procMaterial(wet({ surface: LIVER_GLSL, bump: 0.0005 })));
  m.name = 'liverMesh'; g.add(m);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.organ = 'liver'; } });
  g.userData.spots = { liver: new THREE.Vector3(-0.01, 0.06, 0.03) };
  return g;
}

/* =============================== STOMACH =============================== */
const STOMACH_PTS = [[-0.075, -0.03, -0.035, 0.012], [-0.06, 0.0, -0.03, 0.04], [-0.02, 0.012, -0.03, 0.05], [0.035, 0.016, -0.01, 0.043], [0.065, 0.012, 0.035, 0.031], [0.055, 0.0, 0.08, 0.017]];
function stomachSDF(p) {
  let d = 1;
  for (let i = 0; i < STOMACH_PTS.length - 1; i++) {
    const a = STOMACH_PTS[i], b = STOMACH_PTS[i + 1];
    d = smin(d, C(p, V(a[0], a[1], a[2]), V(b[0], b[1], b[2]), a[3], b[3]), 0.03);
  }
  d = smin(d, S(p, V(-0.06, 0.008, -0.055), 0.04), 0.03);   // rounded top (fundus)
  return d + fbm3(p.x * 50, p.y * 50, p.z * 50, 2) * 0.0015;
}
const STOMACH_GLSL = /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float m = fbm(p*30.0);
  col = mix(vec3(0.8,0.52,0.47), vec3(0.88,0.62,0.55), 0.5+0.5*m);
  float vs = 1.0 - smoothstep(0.0, 0.025, abs(snoise(vec3(p.x*30.0, p.y*14.0, p.z*30.0))));
  col = mix(col, vec3(0.7,0.32,0.32), vs*0.4);
  rough = 0.3; h = m*0.4 + vs*0.3;
}`;
export function buildStomach() {
  const g = new THREE.Group(); g.name = 'stomach';
  const m = new THREE.Mesh(meshFromSDF(stomachSDF, { min: V(-0.12, -0.06, -0.11), max: V(0.11, 0.07, 0.1) }, 72), procMaterial(wet({ surface: STOMACH_GLSL, bump: 0.0006 })));
  m.name = 'stomachMesh'; g.add(m);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.organ = 'stomach'; } });
  g.userData.spots = { stomach: new THREE.Vector3(0.0, 0.06, -0.02) };
  return g;
}
// The stomach opened along its length, showing its folds, cookie and milk, and the stack of dark discs.
export function buildOpenStomach() {
  const g = new THREE.Group(); g.name = 'openStomach';
  const shell = (p) => smax(smax(stomachSDF(p), -(stomachSDF(p) + 0.006), 0.002), p.y - 0.006, 0.003);
  const m = new THREE.Mesh(meshFromSDF(shell, { min: V(-0.12, -0.06, -0.11), max: V(0.11, 0.02, 0.1) }, 96), procMaterial(wet({ side: THREE.DoubleSide, surface: /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  // inner lining with folds (rugae)
  float r = sin(p.x*260.0 + snoise(p*60.0)*3.0);
  col = mix(vec3(0.86,0.5,0.48), vec3(0.95,0.64,0.6), r*0.5+0.5);
  if (p.y > 0.0) col = vec3(0.82,0.58,0.52);
  h = r*0.6; rough = 0.22; }`, bump: 0.0012 })));
  g.add(m);
  // milky fluid
  const milk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.002, 48), new THREE.MeshPhysicalMaterial({ color: 0xece6d8, roughness: 0.1, transparent: true, opacity: 0.6, depthWrite: false }));
  milk.scale.set(0.045, 1, 0.03); milk.position.set(-0.01, -0.016, -0.025); g.add(milk);
  // chunks of partly digested cookie
  const crumbMat = procMaterial({ roughness: 0.85, surface: `void surf(vec3 p, inout vec3 col, inout float rough, inout float h){ float n=fbm(p*300.0); col=mix(vec3(0.36,0.22,0.11),vec3(0.58,0.38,0.2),n*0.5+0.5); h=n; rough=0.85;}`, bump: 0.0006 });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.006 + rnd() * 0.008, 1), crumbMat);
    const pa = c.geometry.attributes.position; for (let k = 0; k < pa.count; k++) { const s = 1 + (rnd() - 0.5) * 0.5; pa.setXYZ(k, pa.getX(k) * s, pa.getY(k) * s * 0.6, pa.getZ(k) * s); }
    c.geometry.computeVertexNormals();
    c.position.set(-0.05 + rnd() * 0.1, -0.01 + rnd() * 0.006, -0.05 + rnd() * 0.07); c.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); g.add(c);
  }
  // six discs stuck together in a row
  const discs = new THREE.Group(); discs.name = 'stomachDiscs';
  for (let i = 0; i < 6; i++) { const d = makeDisc(); d.position.set(-0.012 + i * 0.0032, -0.004, 0.0); d.rotation.z = Math.PI / 2; discs.add(d); }
  discs.position.set(0.02, 0.0, 0.025); discs.rotation.y = 0.4; g.add(discs);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  g.userData.discs = discs;
  return g;
}
// one small dark disc: shiny grey metal under a thin dark coating
export function makeDisc() {
  const geo = new THREE.CylinderGeometry(0.005, 0.005, 0.003, 32, 1);
  const mat = procMaterial({ metalness: 0.75, roughness: 0.28, envMapIntensity: 1.6, surface: `void surf(vec3 p, inout vec3 col, inout float rough, inout float h){ float n=fbm(p*2500.0); float chip = smoothstep(0.25,0.45,n); col = mix(vec3(0.16,0.14,0.13), vec3(0.62,0.63,0.66), chip); rough = mix(0.4,0.18,chip); h=n;}`, bump: 0.00005 });
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.name = 'disc';
  return m;
}

/* =============================== INTESTINES =============================== */
// Small intestine: two layers of tight loops filling the middle of the belly.
function smallIntCurve() {
  const pts = []; const rows = [-0.07, -0.038, -0.006, 0.026, 0.058, 0.09, 0.118];
  let dir = 1;
  for (let layer = 0; layer < 2; layer++) {
    const y = 0.2 + layer * 0.032;
    const R = layer === 0 ? rows : rows.slice().reverse();
    R.forEach((x, ri) => {
      const zs = dir > 0 ? [-0.115, -0.06, 0, 0.06, 0.115] : [0.115, 0.06, 0, -0.06, -0.115];
      zs.forEach((z, k) => pts.push(new THREE.Vector3(x + 0.009 * Math.sin(k * 2.1 + ri * 1.3 + layer * 2) + 0.004 * Math.sin(k * 5.3 + ri), y + 0.007 * Math.sin(k * 1.7 + ri * 2), z + (k % 4 ? 0.012 * Math.sin(ri * 3.1 + k) : 0))));
      dir = -dir;
    });
  }
  return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
}
// two places where loops in neighbouring rows press together (top layer, visible)
export const PERF = [V(-0.0226, 0.236, 0.045), V(0.0738, 0.236, -0.055)];
const SMALL_GLSL = /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float m = fbm(p*40.0);
  col = mix(vec3(0.84,0.5,0.44), vec3(0.93,0.62,0.54), 0.5+0.5*m);
  float vs = 1.0 - smoothstep(0.0, 0.04, abs(snoise(vec3(p.x*70.0, p.y*70.0, p.z*18.0))));
  col = mix(col, vec3(0.66,0.2,0.24), vs*0.55);
  float hole = 1.0;
  PERFCODE
  rough = 0.28; h = m*0.4 + vs*0.3;
}`;
function perfCode(sites) {
  return sites.map(s => `{ float dd = length(p - ${v3(s)}); float n2 = fbm(p*220.0)*0.004;
    float nec = 1.0 - smoothstep(0.014, 0.024, dd + n2);
    col = mix(col, mix(vec3(0.3,0.1,0.14), vec3(0.18,0.06,0.09), smoothstep(0.012,0.0,dd)), nec);
    float rim = smoothstep(0.0062,0.0046,dd) - smoothstep(0.0046,0.003,dd);
    col = mix(col, vec3(0.04,0.01,0.02), smoothstep(0.0052, 0.0035, dd + n2*0.3));
    h += rim*0.8 - smoothstep(0.005,0.0,dd); }`).join('\n');
}
const LARGE_PTS = [[0.13, 0.17, 0.165], [0.06, 0.2, 0.17], [-0.03, 0.22, 0.165], [-0.1, 0.235, 0.13], [-0.12, 0.25, 0.04], [-0.12, 0.25, -0.05], [-0.1, 0.235, -0.13], [-0.03, 0.22, -0.165], [0.06, 0.2, -0.17], [0.13, 0.18, -0.15], [0.16, 0.17, -0.08], [0.17, 0.15, -0.02]];
export function buildIntestines() {
  const g = new THREE.Group(); g.name = 'intestines';
  const sc = smallIntCurve();
  const small = new THREE.Mesh(varTube(sc, 1000, 14, (t, a) => 0.0152 + 0.0008 * Math.sin(t * 900)), procMaterial(wet({ surface: SMALL_GLSL.replace('PERFCODE', perfCode(PERF)), bump: 0.0007 })));
  small.name = 'smallInt'; small.userData.organ = 'smallInt'; g.add(small);
  const lc = new THREE.CatmullRomCurve3(LARGE_PTS.map(a => new THREE.Vector3(...a)));
  const L = lc.getLength();
  const large = new THREE.Mesh(varTube(lc, 500, 18, (t, a) => {
    const pouch = Math.pow(Math.abs(Math.sin(t * L / 0.03 * Math.PI)), 0.6);
    const band = Math.min(1, Math.abs(Math.sin(a * 1.5)) * 4); // three flat bands along the colon
    return 0.021 * (0.88 + 0.16 * pouch * band) * (t > 0.92 ? 1 - (t - 0.92) * 3 : 1);
  }), procMaterial(wet({ surface: /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float m = fbm(p*35.0);
  col = mix(vec3(0.74,0.52,0.45), vec3(0.84,0.62,0.53), 0.5+0.5*m);
  // little fat tags
  float tg = 1.0 - smoothstep(0.1,0.25, cellDist(p*140.0, 0.8));
  col = mix(col, vec3(0.92,0.8,0.48), tg*step(0.7, cellRand(p*140.0)));
  rough = 0.32; h = m*0.4 + tg*0.6; }`, bump: 0.0009 })));
  large.name = 'largeInt'; large.userData.organ = 'largeInt'; g.add(large);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  g.userData.spots = { touch: new THREE.Vector3(PERF[0].x, PERF[0].y + 0.012, PERF[0].z), hole: new THREE.Vector3(PERF[1].x, PERF[1].y + 0.012, PERF[1].z) };
  return g;
}
// cloudy fluid lying in the belly
export function buildFluid() {
  const g = new THREE.Group(); g.name = 'fluid';
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xd9c98e, roughness: 0.06, transparent: true, opacity: 0.62, envMapIntensity: 1.4, depthWrite: false });
  for (const [x, z, sx, sz] of [[0.0, 0.15, 0.12, 0.03], [0.0, -0.15, 0.12, 0.03], [0.12, 0.0, 0.03, 0.12]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16), mat); m.scale.set(sx, 0.012, sz); m.position.set(x, 0.16, z); g.add(m);
  }
  return g;
}

/* =============================== BRAIN =============================== */
function brainSDF(p) {
  // hemispheres (x = front-back, y = up, z = side)
  let d = 1;
  for (const sd of [-1, 1]) d = Math.min(d, E(p, V(0, 0.008, 0.035 * sd), V(0.086, 0.058, 0.052)));
  d = smax(d, -(Math.abs(p.z) - 0.0018), 0.003);                                         // groove between the halves
  // folds: narrow grooves along the zero lines of a warped noise field
  const w = fbm3(p.x * 20 + 3, p.y * 20, p.z * 20, 2) * 0.7;
  const n = fbm3(p.x * 58 + w, p.y * 58 + w, p.z * 58 - w, 2);
  d += 0.0042 * Math.exp(-(n * n) / 0.0016) - 0.0014;
  d = smax(d, -(p.y + 0.028), 0.01);                                                     // flatter underside
  const cb = E(p, V(0.062, -0.034, 0), V(0.034, 0.024, 0.056)) + Math.sin(p.y * 700 + p.x * 200) * 0.0008; // cerebellum
  const stem = C(p, V(0.035, -0.03, 0), V(0.045, -0.075, 0), 0.014, 0.011);              // brainstem
  return smin(Math.min(d, cb), stem, 0.008);
}
export function buildBrain() {
  const g = new THREE.Group(); g.name = 'brain';
  const m = new THREE.Mesh(meshFromSDF(brainSDF, { min: V(-0.1, -0.085, -0.095), max: V(0.1, 0.08, 0.095) }, 136, 400000), procMaterial(wet({ surface: /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float m = fbm(p*40.0);
  col = mix(vec3(0.84,0.7,0.66), vec3(0.9,0.78,0.72), 0.5+0.5*m);
  // fine blood vessels on the surface
  float vs = 1.0 - smoothstep(0.0, 0.04, abs(snoise(p*70.0)));
  col = mix(col, vec3(0.7,0.3,0.32), vs*0.5);
  if (p.x > 0.03 && p.y < -0.012) col = mix(col, vec3(0.8,0.62,0.6), 0.5);
  rough = 0.3; h = m*0.3 + vs*0.2; }`, bump: 0.0005 })));
  m.name = 'brainMesh'; g.add(m);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.organ = 'brain'; } });
  g.userData.spots = { surface: new THREE.Vector3(-0.03, 0.06, 0.04), cerebellum: new THREE.Vector3(0.075, -0.03, 0.04), stem: new THREE.Vector3(0.042, -0.07, 0.01) };
  return g;
}
// one slice through the brain: grey outer layer, white inner core
export function buildBrainSlice() {
  const sh = new THREE.Shape(); const N = 90;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; const r = 1 + 0.06 * Math.sin(a * 23) * (Math.sin(a) > -0.6 ? 1 : 0.3); const x = Math.cos(a) * 0.07 * r, y = Math.sin(a) * 0.052 * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001 }), procMaterial(wet({ surface: /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  vec2 q = p.xy/vec2(0.07,0.052); float r = length(q);
  float a = atan(q.y,q.x);
  float edge = 0.78 + 0.08*sin(a*23.0);
  float white = 1.0 - smoothstep(edge-0.06, edge, r);
  col = mix(vec3(0.66,0.56,0.55), vec3(0.95,0.92,0.86), white);
  // midline gap and the two small fluid spaces
  float vent = 1.0 - smoothstep(0.0,0.03, abs(q.x) - 0.02 + abs(q.y-0.12)*0.1);
  col = mix(col, vec3(0.75,0.6,0.6), vent*step(abs(q.y-0.12),0.18)*0.6);
  rough = 0.35; h = snoise(p*700.0)*0.2; }`, bump: 0.0002 })));
  m.name = 'brainSlice';
  return m;
}

/* =============================== DIAPHRAGM =============================== */
// a dome of muscle under the lungs, with a pale central tendon
export function buildDiaphragm() {
  const geo = new THREE.SphereGeometry(0.3, 64, 32, 0, Math.PI * 2, 0, 0.75);
  const m = new THREE.Mesh(geo, procMaterial(wet({ side: THREE.DoubleSide, surface: /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float r = length(p.xz);
  float fib = snoise(vec3(atan(p.z,p.x)*40.0, r*30.0, 0.0));
  col = mix(vec3(0.52,0.16,0.14), vec3(0.62,0.22,0.19), fib*0.5+0.5);
  col = mix(vec3(0.88,0.8,0.74), col, smoothstep(0.08,0.12,r));
  h = fib; rough = 0.3; }`, bump: 0.0006 })));
  m.rotation.z = Math.PI / 2; m.scale.set(0.42, 0.55, 0.62); m.position.set(-0.155, 0.12, 0);
  m.name = 'diaphragm'; m.receiveShadow = true;
  return m;
}
