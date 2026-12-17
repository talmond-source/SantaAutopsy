import * as THREE from 'three';
import { V, sdEllipsoid as E, sdCapsule as C, sdSphere as S, smin, smax, meshFromSDF, fbm3 } from '../gfx/sdf.js';
import { procMaterial } from '../gfx/material.js';

// Body lies along x (head at -x), front faces +y, z is across the table.
// Table top is y = 0.

const SKIN_GLSL = /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float n = fbm(p*38.0);
  float m = fbm(p*7.0+4.0);
  vec3 base = vec3(0.94,0.82,0.76);           // pale skin after death
  vec3 warm = vec3(0.93,0.76,0.7);
  vec3 cool = vec3(0.88,0.83,0.83);
  col = mix(base, warm, smoothstep(-0.3,0.5,m)*0.55);
  col = mix(col, cool, smoothstep(0.1,0.7,-m)*0.35);
  col *= 0.97 + 0.06*n;
  // fine pores / wrinkles for the bump
  h = 0.35*snoise(p*420.0) + 0.6*fbm2(p*120.0);
  rough = 0.62 + 0.08*n;
  REGIONS
}`;

function skin(regions = '', bump = 0.00035, extraUniforms = {}) {
  return procMaterial({ color: 0xffffff, roughness: 0.6, surface: SKIN_GLSL.replace('REGIONS', regions), bump,
    uniforms: Object.assign({ uPete: { value: 0 } }, extraUniforms) });
}

// ---------------- torso + arms ----------------
function torsoSDF(p) {
  let d = E(p, V(-0.42, 0.125, 0), V(0.21, 0.125, 0.205));               // chest
  d = smin(d, E(p, V(-0.22, 0.15, 0), V(0.21, 0.15, 0.215)), 0.10);       // lower ribs
  d = smin(d, E(p, V(-0.04, 0.168, 0), V(0.24, 0.168, 0.225)), 0.12);     // round belly
  for (const s of [-1, 1]) d = smin(d, C(p, V(-0.6, 0.175, 0.03 * s), V(-0.57, 0.16, 0.17 * s), 0.016, 0.02), 0.04); // collarbones
  d = smax(d, -C(p, V(-0.56, 0.265, 0), V(-0.3, 0.3, 0), 0.012), 0.03);   // breastbone groove
  d = smin(d, E(p, V(0.2, 0.115, 0), V(0.17, 0.115, 0.21)), 0.08);        // hips
  for (const s of [-1, 1]) {
    d = smin(d, E(p, V(-0.55, 0.095, 0.19 * s), V(0.09, 0.09, 0.095)), 0.06);   // shoulder
    d = smin(d, E(p, V(-0.45, 0.205, 0.085 * s), V(0.10, 0.05, 0.085)), 0.06);  // chest muscle
    d = smin(d, C(p, V(-0.54, 0.085, 0.265 * s), V(-0.29, 0.07, 0.305 * s), 0.056, 0.047), 0.05); // upper arm
    d = smin(d, C(p, V(-0.29, 0.07, 0.305 * s), V(-0.05, 0.05, 0.318 * s), 0.047, 0.035), 0.03); // forearm
  }
  d = smin(d, C(p, V(-0.6, 0.11, 0), V(-0.7, 0.115, 0), 0.068), 0.05);   // neck
  d = smax(d, -S(p, V(-0.02, 0.372, 0), 0.011), 0.008);                   // belly button
  d = Math.max(d, -p.y + 0.004);                                           // flat where it rests on the table
  return d + fbm3(p.x * 22, p.y * 22, p.z * 22, 2) * 0.0015;
}

// ---------------- hand (built at origin, palm down, fingers toward +x) -------------
function handSDF(p) {
  let d = E(p, V(0, 0.022, 0), V(0.055, 0.022, 0.043));
  const fingers = [[-0.03, 0.062, 0.0085], [-0.011, 0.07, 0.009], [0.008, 0.066, 0.0088], [0.026, 0.055, 0.008]];
  for (const [z, len, r] of fingers) d = smin(d, C(p, V(0.045, 0.024, z), V(0.045 + len, 0.017, z * 1.05), r, r * 0.88), 0.012);
  d = smin(d, C(p, V(0.0, 0.02, -0.04), V(0.05, 0.016, -0.062), 0.011, 0.0095), 0.015);     // thumb
  d = smin(d, C(p, V(-0.075, 0.03, 0.0), V(-0.03, 0.024, 0.0), 0.03, 0.036), 0.025);           // wrist
  return Math.max(d, -p.y + 0.002);
}
const HAND_REGIONS = /* glsl */`
  // bluish nails at the finger tips
  vec2 tips[5]; tips[0]=vec2(0.101,-0.0315); tips[1]=vec2(0.109,-0.0116); tips[2]=vec2(0.105,0.0084); tips[3]=vec2(0.094,0.0273); tips[4]=vec2(0.056,-0.063);
  for(int i=0;i<5;i++){ vec2 q = (p.xz - tips[i])/vec2(0.011,0.0075); float nd = length(q);
    if(nd<1.0 && p.y>0.018){ col = mix(vec3(0.68,0.7,0.8), vec3(0.76,0.76,0.84), snoise(p*900.0)*0.5+0.5); rough=0.3; h = 0.1*nd; } }
  // knuckle creases
  h += 0.4*smoothstep(0.7,1.0,sin(p.x*900.0))*smoothstep(0.03,0.05,p.x);
  col = mix(col, col*vec3(0.9,0.92,1.02), smoothstep(0.05,0.11,p.x)*0.6); // dusky fingers`;

// ---------------- head (face up) ----------------
const HEAD = V(-0.8, 0.115, 0);
function headSDF(p) {
  const q = V(p.x - HEAD.x, p.y - HEAD.y, p.z - HEAD.z); // head local
  let d = E(q, V(-0.035, -0.005, 0), V(0.118, 0.103, 0.095));                // skull
  d = smin(d, E(q, V(0.05, 0.005, 0), V(0.085, 0.088, 0.078)), 0.05);         // face and jaw
  d = smin(d, E(q, V(0.0, 0.082, 0), V(0.022, 0.026, 0.072)), 0.03);          // brow
  for (const s of [-1, 1]) {
    d = smax(d, -E(q, V(0.018, 0.095, 0.036 * s), V(0.02, 0.016, 0.022)), 0.012);  // eye socket
    d = smin(d, E(q, V(0.019, 0.083, 0.036 * s), V(0.0155, 0.0115, 0.0185)), 0.006); // closed eyelid
    d = smin(d, E(q, V(0.052, 0.066, 0.052 * s), V(0.035, 0.026, 0.03)), 0.03);   // cheek
    d = smin(d, E(q, V(0.0, -0.01, 0.098 * s), V(0.03, 0.034, 0.011)), 0.01);     // ear
  }
  d = smin(d, C(q, V(0.025, 0.095, 0), V(0.05, 0.116, 0), 0.011, 0.016), 0.012);  // nose bridge
  d = smin(d, S(q, V(0.058, 0.118, 0), 0.0215), 0.012);                         // round nose tip
  for (const s of [-1, 1]) d = smin(d, S(q, V(0.06, 0.105, 0.017 * s), 0.012), 0.008); // nostril wings
  d = smin(d, E(q, V(0.098, 0.076, 0), V(0.008, 0.009, 0.024)), 0.008);           // lower lip
  return d + fbm3(q.x * 60, q.y * 60, q.z * 60, 2) * 0.0008;
}
const HEAD_REGIONS = /* glsl */`
  vec3 q = p - vec3(${HEAD.x}, ${HEAD.y}, ${HEAD.z});
  // round, rosy nose (a little faded)
  float nose = 1.0 - smoothstep(0.012, 0.03, length(q - vec3(0.058,0.118,0.0)));
  col = mix(col, vec3(0.92,0.66,0.64), nose*0.55);
  // bluish lower lip
  float lip = 1.0 - smoothstep(0.6,1.0, length((q - vec3(0.098,0.078,0.0))/vec3(0.011,0.012,0.026)));
  col = mix(col, vec3(0.62,0.56,0.72), lip);
  if(lip>0.2) rough = 0.4;
  // closed eyelids with a lash line, and petechiae revealed when examined
  for(int i=0;i<2;i++){ float s = i==0? -1.0: 1.0;
    vec3 e = (q - vec3(0.019,0.083,0.036*s))/vec3(0.0175,0.016,0.021);
    float lid = 1.0 - smoothstep(0.85,1.05,length(e));
    col = mix(col, col*vec3(0.93,0.86,0.86), lid*0.6);
    float lash = smoothstep(0.004,0.0,abs(q.x-0.026 - 0.02*(q.z-0.036*s)*(q.z-0.036*s)*40.0))*lid;
    col = mix(col, vec3(0.75,0.73,0.72), lash);
    float dots = 1.0 - smoothstep(0.08,0.16, cellDist(q*900.0, 0.9));
    float pick = step(0.45, cellRand(q*900.0));
    col = mix(col, vec3(0.62,0.08,0.08), dots*pick*lid*uPete);
  }`;

// ---------------- beard, moustache, hair, brows ----------------
function beardSDF(p) {
  const q = V(p.x - HEAD.x, p.y - HEAD.y, p.z - HEAD.z);
  let d = E(q, V(0.125, 0.05, 0), V(0.085, 0.05, 0.085));          // chin beard
  d = smin(d, E(q, V(0.2, 0.06, 0), V(0.09, 0.055, 0.12)), 0.05);  // beard spilling onto chest
  for (const s of [-1, 1]) d = smin(d, E(q, V(0.06, 0.035, 0.078 * s), V(0.07, 0.04, 0.03)), 0.03); // side whiskers
  d = smax(d, -E(q, V(0.095, 0.08, 0), V(0.016, 0.02, 0.032)), 0.01); // keep the lower lip clear
  const n = fbm3(q.x * 26, q.y * 26, q.z * 26, 2);
  const curls = (Math.sin(q.x * 95 + n * 5) * Math.sin(q.z * 70 + n * 4)) * 0.0035;
  return d + n * 0.008 + curls;
}
function stacheSDF(p) {
  const q = V(p.x - HEAD.x, p.y - HEAD.y, p.z - HEAD.z);
  let d = 1;
  for (const s of [-1, 1]) {
    d = smin(d, C(q, V(0.074, 0.11, 0.006 * s), V(0.09, 0.1, 0.038 * s), 0.016, 0.014), 0.02);
    d = smin(d, C(q, V(0.09, 0.1, 0.038 * s), V(0.1, 0.082, 0.066 * s), 0.014, 0.006), 0.02);
  }
  return d + fbm3(q.x * 40, q.y * 40, q.z * 40, 2) * 0.002;
}
function hairSDF(p) {
  const q = V(p.x - HEAD.x, p.y - HEAD.y, p.z - HEAD.z);
  let d = E(q, V(-0.05, -0.012, 0), V(0.125, 0.09, 0.104));
  d = smax(d, -(E(q, V(0.0, 0.03, 0), V(0.1, 0.085, 0.09))), 0.01);    // leave the face uncovered
  d = smax(d, q.x + 0.02 - 0.06 * (1 - Math.min(1, Math.abs(q.z) / 0.1)), 0.02); // hairline
  for (const s of [-1, 1]) d = Math.min(d, C(q, V(0.004, 0.103, 0.018 * s), V(-0.004, 0.097, 0.055 * s), 0.011, 0.007) + fbm3(q.x * 60, q.y * 60, q.z * 60, 2) * 0.002); // eyebrows
  return d + fbm3(q.x * 30, q.y * 30, q.z * 30, 2) * 0.006 + Math.sin(q.x * 120 + q.z * 40) * 0.0015;
}
const HAIR_GLSL = /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float strands = snoise(vec3(p.x*90.0, p.y*350.0, p.z*350.0));
  float clump = fbm(p*45.0);
  col = mix(vec3(0.83,0.82,0.80), vec3(0.98,0.97,0.95), smoothstep(-0.5,0.6,clump));
  col *= 0.96 + 0.05*strands;
  h = strands*0.25 + clump;
  rough = 0.82;
}`;

// ---------------- sheet over the legs ----------------
function sheetGeometry() {
  const g = new THREE.PlaneGeometry(1.1, 1.1, 170, 170);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 0.69, z = p.getZ(i);          // sheet spans x 0.14..1.24
    // legs under the sheet
    let leg = 0;
    for (const s of [-1, 1]) {
      const lz = 0.11 * s - 0.02 * s * (x - 0.1);
      const r = 0.1 - 0.035 * Math.min(1, Math.max(0, (x - 0.1) / 0.9));
      const dz = (z - lz) / r; leg = Math.max(leg, dz * dz < 1 ? Math.sqrt(1 - dz * dz) * r * 1.05 : 0);
    }
    const feet = Math.exp(-((x - 1.08) ** 2) / 0.002) * 0.08 * Math.max(Math.exp(-((z - 0.1) ** 2) / 0.004), Math.exp(-((z + 0.1) ** 2) / 0.004));
    // over the hips the sheet rides up on the belly
    const hip = Math.exp(-((x - 0.14) ** 2) / 0.02) * 0.15 * Math.exp(-(z * z) / 0.06);
    let y = Math.max(leg + feet, hip) + 0.016;
    // tent between the legs, draping to the table and then over the edge
    const az = Math.abs(z);
    if (az > 0.38) y = Math.min(y, 0.012) - (az - 0.38) * 3.2;   // hangs over the table edge
    const fold = 0.005 * Math.sin(x * 38 + Math.sin(z * 14) * 2) * Math.min(1, az * 6) + 0.003 * Math.sin(z * 55 + x * 9);
    y += fold; y = Math.max(y, az > 0.38 ? -0.5 : 0.014);
    p.setY(i, y);
    p.setX(i, x);
  }
  g.computeVertexNormals();
  return g;
}

// ---------------- table, hat ----------------
function steel(r = 0.32) { return new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 0.7, roughness: r, envMapIntensity: 1.6 }); }
function tableGroup() {
  const g = new THREE.Group();
  const shape = new THREE.Shape(); const w = 1.0, h = 0.4, rr = 0.06;
  shape.moveTo(-w + rr, -h); shape.lineTo(w - rr, -h); shape.quadraticCurveTo(w, -h, w, -h + rr); shape.lineTo(w, h - rr);
  shape.quadraticCurveTo(w, h, w - rr, h); shape.lineTo(-w + rr, h); shape.quadraticCurveTo(-w, h, -w, h - rr); shape.lineTo(-w, -h + rr); shape.quadraticCurveTo(-w, -h, -w + rr, -h);
  const top = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3, curveSegments: 10 }), steel(0.28));
  top.rotation.x = -Math.PI / 2; top.position.set(0.15, -0.035, 0); top.receiveShadow = true; g.add(top);
  // raised lip
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 64), steel(0.3)); lip.scale.set(1.0, 0.4, 1); lip.rotation.x = -Math.PI / 2; lip.position.set(0.15, 0.002, 0); g.add(lip);
  // pedestal
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.85, 32), steel(0.4)); ped.position.set(0.15, -0.47, 0); g.add(ped);
  // head block
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.16, 4, 2, 4), new THREE.MeshStandardMaterial({ color: 0x47515c, roughness: 0.6 }));
  block.position.set(-0.83, 0.0, 0); g.add(block);
  return g;
}
function hatGroup() {
  const g = new THREE.Group();
  const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector2(0.1 * (1 - t) ** 1.2 + 0.004, t * 0.3)); }
  const cone = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshStandardMaterial({ color: 0xa3121b, roughness: 0.85 }));
  cone.geometry.translate(0, 0.02, 0);
  // floppy bend: bend the tip over
  const pa = cone.geometry.attributes.position;
  for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), t = Math.max(0, y - 0.12) / 0.2; pa.setX(i, pa.getX(i) + t * t * 0.17); pa.setY(i, y - t * t * 0.09); }
  cone.geometry.computeVertexNormals();
  const fur = procMaterial({ color: 0xffffff, roughness: 0.9, surface: HAIR_GLSL, bump: 0.0009 });
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 16, 48), fur); trim.rotation.x = Math.PI / 2; trim.position.y = 0.02;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.038, 24, 16), fur); pom.position.set(0.17, 0.21, 0);
  g.add(cone, trim, pom);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function buildBody() {
  const root = new THREE.Group();
  const torso = new THREE.Mesh(meshFromSDF(torsoSDF, { min: V(-0.74, 0, -0.38), max: V(0.4, 0.4, 0.38) }, 112), skin());
  torso.name = 'torso';
  const head = new THREE.Mesh(meshFromSDF(headSDF, { min: V(-0.94, 0.0, -0.12), max: V(-0.68, 0.25, 0.12) }, 88), skin(HEAD_REGIONS, 0.00025));
  head.name = 'head';
  const hairMat = procMaterial({ color: 0xffffff, roughness: 0.8, surface: HAIR_GLSL, bump: 0.0012 });
  const beard = new THREE.Mesh(meshFromSDF(beardSDF, { min: V(-0.78, 0.04, -0.15), max: V(-0.47, 0.25, 0.15) }, 72), hairMat);
  const stache = new THREE.Mesh(meshFromSDF(stacheSDF, { min: V(-0.74, 0.18, -0.1), max: V(-0.7, 0.24, 0.1) }, 64), hairMat);
  const hair = new THREE.Mesh(meshFromSDF(hairSDF, { min: V(-0.98, -0.0, -0.14), max: V(-0.74, 0.24, 0.14) }, 72), hairMat);
  beard.name = 'beard'; hair.name = 'hair'; stache.name = 'stache';
  const handG = meshFromSDF(handSDF, { min: V(-0.08, 0, -0.08), max: V(0.13, 0.05, 0.05) }, 72);
  const handMat = skin(HAND_REGIONS, 0.0003);
  const handR = new THREE.Mesh(handG, handMat); handR.position.set(0.02, 0.012, 0.322); handR.rotation.y = -0.08;
  const handL = new THREE.Mesh(handG, handMat); handL.position.set(0.02, 0.012, -0.322); handL.scale.z = -1; handL.rotation.y = 0.08;
  handR.name = 'handR'; handL.name = 'handL';
  const sheet = new THREE.Mesh(sheetGeometry(), new THREE.MeshStandardMaterial({ color: 0xeef0f2, roughness: 0.92, side: THREE.DoubleSide }));
  sheet.name = 'sheet';
  // a red-and-white trim stripe along the folded top edge of the sheet
  const table = tableGroup();
  const hat = hatGroup(); hat.rotation.set(0, -0.6, 0); hat.position.set(-0.97, 0.002, -0.29); hat.scale.setScalar(0.85);
  root.add(table, torso, head, beard, stache, hair, handR, handL, sheet, hat);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  sheet.castShadow = false;
  root.userData = { torso, head, beard, hair, stache, handR, handL, sheet, hat, table };
  return root;
}

/* ================= opened body (after the Y-incision) ================= */
import { onSurface, addAttr } from '../gfx/geo.js';
const CUT_C = V(-0.22, 0.36, 0), CUT_R = V(0.44, 0.29, 0.22);
const cutSDF = (p) => E(p, CUT_C, CUT_R);
const OPEN_GLSL = /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float n = fbm(p*38.0);
  vec3 skinC = mix(vec3(0.94,0.82,0.76), vec3(0.93,0.76,0.7), smoothstep(-0.3,0.5,fbm(p*7.0+4.0))*0.55) * (0.97+0.06*n);
  float d = v_aDepth;
  h = 0.35*snoise(p*420.0) + 0.6*fbm2(p*120.0);
  rough = 0.62;
  col = skinC;
  if (d > 0.0025) {
    // cut edge: a thin skin layer, a thick layer of yellow fat, red muscle, then the shiny lining of the body cavity
    float lob = cellDist(p*300.0, 1.0);
    vec3 fat = mix(vec3(0.97,0.88,0.6), vec3(0.9,0.76,0.46), lob);
    vec3 mus = mix(vec3(0.5,0.13,0.12), vec3(0.62,0.2,0.17), n*0.5+0.5);
    vec3 lin = mix(vec3(0.78,0.42,0.42), vec3(0.88,0.55,0.52), fbm(p*20.0)*0.5+0.5);
    col = mix(vec3(0.9,0.66,0.6), fat, smoothstep(0.004, 0.008, d));
    col = mix(col, mus, smoothstep(0.042, 0.048, d));
    col = mix(col, lin, smoothstep(0.058, 0.066, d));
    // ribs cut across, in the chest
    float rib = step(fract(p.x/0.03 + 0.2), 0.42) * smoothstep(-0.28,-0.32,p.x) * smoothstep(0.03,0.034,d) * smoothstep(0.056,0.052,d);
    col = mix(col, vec3(0.95,0.9,0.8), rib);
    rough = mix(0.45, 0.25, smoothstep(0.04,0.07,d));
    h = mix(lob*0.6, n*0.5, smoothstep(0.04,0.06,d));
  }
}`;
export function buildOpenTorso() {
  const box = { min: V(-0.74, 0, -0.38), max: V(0.4, 0.4, 0.38) };
  const openSDF = (p) => smax(torsoSDF(p), -cutSDF(p), 0.006);
  const g = addAttr(meshFromSDF(openSDF, box, 120, 200000), 'aDepth', (p) => -torsoSDF(p));
  const open = new THREE.Mesh(g, procMaterial({ attrs: ['aDepth'], surface: OPEN_GLSL, bump: 0.0004, roughness: 0.6 }));
  open.name = 'openTorso'; open.castShadow = open.receiveShadow = true;
  // the piece that lifts away
  const flapSDF = (p) => smax(torsoSDF(p), cutSDF(p), 0.006);
  const fg = addAttr(meshFromSDF(flapSDF, { min: V(-0.68, 0.05, -0.3), max: V(0.26, 0.4, 0.3) }, 96, 120000), 'aDepth', (p) => -torsoSDF(p));
  const flap = new THREE.Mesh(fg, procMaterial({ attrs: ['aDepth'], surface: OPEN_GLSL, bump: 0.0004, roughness: 0.6, transparent: true }));
  flap.name = 'flap'; flap.castShadow = true;
  // Y-shaped incision: two shoulder arms meeting at the breastbone, then down the middle
  // drop straight down onto the skin so the line never slides sideways into grooves
  const P = (x, z) => { let lo = 0.1, hi = 0.5; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (torsoSDF({ x, y: m, z }) > 0) hi = m; else lo = m; } return new THREE.Vector3(x, hi + 0.0012, z); };
  const smooth = (pts) => { for (let k = 0; k < 3; k++) for (let i = 1; i < pts.length - 1; i++) pts[i].y = Math.max(pts[i].y, (pts[i - 1].y + pts[i].y * 2 + pts[i + 1].y) / 4); return pts; };
  const arm = (s) => { const a = []; for (let i = 0; i <= 14; i++) { const t = i / 14; a.push(P(-0.575 + 0.155 * t, 0.17 * s * (1 - t) + 0.015 * s * Math.sin(t * Math.PI))); } return smooth(a); };
  const mid = []; for (let i = 0; i <= 34; i++) { const t = i / 34; const x = -0.42 + 0.56 * t; const u = (x + 0.02) / 0.04; mid.push(P(x, Math.abs(u) < 1 ? 0.022 * Math.pow(Math.cos(u * Math.PI / 2), 2) : 0)); }
  smooth(mid);
  const incision = new THREE.Group(); incision.name = 'incision';
  const lineMat = new THREE.MeshStandardMaterial({ color: 0x7a1717, roughness: 0.35 });
  for (const pts of [arm(-1), arm(1), mid]) {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const g = new THREE.TubeGeometry(curve, pts.length * 12, 0.0017, 6); g.setDrawRange(0, 0);
    const m = new THREE.Mesh(g, lineMat); m.userData.curve = curve; incision.add(m);
  }
  return { open, flap, incision };
}
export { torsoSDF };
