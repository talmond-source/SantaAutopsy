// The North Pole exam room and everything in it besides Santa: walls, window, instruments, scale, cookie plate.
import * as THREE from 'three';
import { V, sdEllipsoid as E, smin, smax, meshFromSDF, fbm3 } from '../gfx/sdf.js';
import { procMaterial } from '../gfx/material.js';
import { makeDisc } from './organs.js';

const HAS_DOM = typeof document !== 'undefined';
export function canvasTex(w, h, draw) {
  if (!HAS_DOM && globalThis.__mkCanvas) { // test renders in node
    const c = globalThis.__mkCanvas(w, h); const x = c.getContext('2d'); draw(x, w, h);
    const mk = () => { const d = x.getImageData(0, 0, w, h).data; const flip = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) flip.set(d.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); return flip; };
    const t = new THREE.DataTexture(mk(), w, h); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    t.userData.redraw = (fn) => { x.clearRect(0, 0, w, h); fn(x, w, h); t.image.data = mk(); t.needsUpdate = true; }; return t; }
  if (!HAS_DOM) { const t = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); t.needsUpdate = true; t.userData.redraw = () => {}; return t; }
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData.redraw = (fn) => { x.clearRect(0, 0, w, h); fn(x, w, h); t.needsUpdate = true; };
  return t;
}
const steel = (r = 0.3) => new THREE.MeshStandardMaterial({ color: 0xc9ced4, metalness: 0.75, roughness: r, envMapIntensity: 1.5 });
const FLOOR = -0.9;

/* ------------------------------ room ------------------------------ */
export function buildRoom() {
  const g = new THREE.Group(); g.name = 'room';
  const wood = canvasTex(1024, 1024, (x, w, h) => {
    for (let i = 0; i < 8; i++) { const y = i * h / 8; x.fillStyle = `hsl(24, 38%, ${22 + (i * 37 % 9)}%)`; x.fillRect(0, y, w, h / 8);
      for (let k = 0; k < 60; k++) { x.strokeStyle = `rgba(30,15,5,${0.05 + Math.random() * 0.08})`; x.beginPath(); const yy = y + Math.random() * h / 8; x.moveTo(0, yy); x.bezierCurveTo(w / 3, yy + 6 * Math.random(), 2 * w / 3, yy - 6 * Math.random(), w, yy); x.stroke(); }
      x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, y, w, 3); }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; g.add(floor);
  const wallTex = canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = '#2f4a3f'; x.fillRect(0, 0, w, h);                     // deep evergreen plaster
    for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    x.fillStyle = '#5a3620'; x.fillRect(0, h * 0.62, w, h * 0.38);          // wooden wainscot
    for (let i = 0; i < 8; i++) { x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 3; x.strokeRect(i * w / 8 + 10, h * 0.66, w / 8 - 20, h * 0.3); }
    x.fillStyle = '#c9a24a'; x.fillRect(0, h * 0.615, w, 6);                // gold rail
  });
  wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(2.2, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
  const H = 3;
  for (const [x, z, ry, w] of [[0, -2.4, 0, 7], [-3.2, 0, Math.PI / 2, 6], [3.2, 0, -Math.PI / 2, 6], [0, 2.6, Math.PI, 7]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat); m.position.set(x, FLOOR + H / 2, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m);
  }
  // frosty window on the back wall
  const winTex = canvasTex(512, 640, (x, w, h) => {
    const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0c1a3a'); sky.addColorStop(1, '#4a6a9a'); x.fillStyle = sky; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.6})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h * 0.6, Math.random() * 1.8, 0, 7); x.fill(); }
    x.fillStyle = '#e9f1fb'; x.beginPath(); x.moveTo(0, h * 0.8); for (let i = 0; i <= 10; i++) x.lineTo(i * w / 10, h * (0.78 + 0.04 * Math.sin(i * 1.7))); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    // frost creeping in from the edges
    for (let i = 0; i < 260; i++) { const e = Math.random(); const px = e < 0.5 ? (Math.random() < 0.5 ? Math.random() * 90 : w - Math.random() * 90) : Math.random() * w; const py = e < 0.5 ? Math.random() * h : (Math.random() < 0.5 ? Math.random() * 90 : h - Math.random() * 120);
      x.strokeStyle = `rgba(235,245,255,${0.25 + Math.random() * 0.4})`; x.lineWidth = 1; for (let b = 0; b < 4; b++) { const a = Math.random() * 6.28, l = 8 + Math.random() * 26; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } }
    const fr = x.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.75); fr.addColorStop(0, 'rgba(230,240,255,0)'); fr.addColorStop(1, 'rgba(230,240,255,0.75)'); x.fillStyle = fr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#4a2e1b'; x.fillRect(w / 2 - 7, 0, 14, h); x.fillRect(0, h / 2 - 7, w, 14);
  });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.12), new THREE.MeshBasicMaterial({ map: winTex }));
  win.position.set(-0.6, FLOOR + 1.75, -2.39); win.name = 'window'; g.add(win);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.24, 0.05), new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.7 }));
  frame.position.set(-0.6, FLOOR + 1.75, -2.43); g.add(frame);
  // wall thermometer: a dial on a wooden plaque
  const dial = canvasTex(256, 384, (x, w, h) => {
    x.fillStyle = '#6b4226'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9a24a'; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = '#f6eedb'; x.beginPath(); x.arc(w / 2, 150, 96, 0, 7); x.fill(); x.strokeStyle = '#333'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#222'; x.font = 'bold 18px serif'; x.textAlign = 'center';
    for (let t = 0; t <= 100; t += 20) { const a = Math.PI * 0.75 + (t / 100) * Math.PI * 1.5; x.fillText(t, w / 2 + Math.cos(a) * 72, 156 + Math.sin(a) * 72);
      x.beginPath(); x.moveTo(w / 2 + Math.cos(a) * 86, 150 + Math.sin(a) * 86); x.lineTo(w / 2 + Math.cos(a) * 94, 150 + Math.sin(a) * 94); x.stroke(); }
    const a = Math.PI * 0.75 + 0.36 * Math.PI * 1.5; x.strokeStyle = '#a3161a'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, 150); x.lineTo(w / 2 + Math.cos(a) * 80, 150 + Math.sin(a) * 80); x.stroke();
    x.fillStyle = '#a3161a'; x.beginPath(); x.arc(w / 2, 150, 8, 0, 7); x.fill();
    x.fillStyle = '#222'; x.font = 'italic 20px serif'; x.fillText('°F', w / 2, 200);
    x.fillStyle = '#f3e6c4'; x.font = 'bold 26px serif'; x.fillText('WORKSHOP', w / 2, 300); x.font = '20px serif'; x.fillText('air temperature', w / 2, 330);
  });
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.39, 0.025), [0, 0, 0, 0, new THREE.MeshStandardMaterial({ map: dial, roughness: 0.6 }), 0].map(m => m || new THREE.MeshStandardMaterial({ color: 0x5a3620 })));
  plaque.position.set(0.45, FLOOR + 1.6, -2.385); plaque.name = 'wallThermo'; g.add(plaque);
  // garland along the top of the back wall
  const gar = new THREE.Group();
  const needle = new THREE.MeshStandardMaterial({ color: 0x1f5a35, roughness: 0.8 }), berry = new THREE.MeshStandardMaterial({ color: 0xb3121b, roughness: 0.35 });
  for (let i = 0; i < 70; i++) { const t = i / 69, x = -3 + 6 * t, y = FLOOR + 2.7 - 0.18 * Math.sin(t * Math.PI * 4) ** 2;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), needle); m.position.set(x, y, -2.33); m.rotation.set(i, i * 2, i * 3); gar.add(m);
    if (i % 5 === 2) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), berry); b.position.set(x, y - 0.03, -2.27); gar.add(b); } }
  g.add(gar);
  return g;
}

/* ------------------------------ instruments ------------------------------ */
export function buildScale() {
  const g = new THREE.Group(); g.name = 'scale';
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.26), new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.5 })); base.position.y = 0.025; g.add(base);
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.012, 48), steel(0.25)); pan.position.y = 0.058; pan.name = 'pan'; g.add(pan);
  const screen = canvasTex(256, 96, (x, w, h) => drawLCD(x, w, h, '0 g'));
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.045), new THREE.MeshBasicMaterial({ map: screen }));
  disp.position.set(0, 0.03, 0.1305); g.add(disp);
  g.userData.setReading = (txt) => screen.userData.redraw((x, w, h) => drawLCD(x, w, h, txt));
  g.userData.panTop = 0.065;
  return g;
}
function drawLCD(x, w, h, txt) {
  x.fillStyle = '#1d2b22'; x.fillRect(0, 0, w, h); x.fillStyle = '#9ff0b0'; x.font = 'bold 54px monospace'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(txt, w - 14, h / 2 + 2);
}
export function buildRuler(lenMM = 150) {
  const tex = canvasTex(1024, 96, (x, w, h) => {
    x.fillStyle = '#e8e3d3'; x.fillRect(0, 0, w, h); x.strokeStyle = '#222'; x.fillStyle = '#222'; x.font = '18px sans-serif'; x.textAlign = 'center';
    for (let mm = 0; mm <= lenMM; mm++) { const px = 12 + mm * (w - 24) / lenMM; const L = mm % 10 === 0 ? 40 : mm % 5 === 0 ? 28 : 16; x.lineWidth = mm % 10 === 0 ? 2 : 1; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, L); x.stroke(); if (mm % 10 === 0) x.fillText(mm / 10, px, 64); }
    x.font = 'italic 16px serif'; x.fillText('cm', w - 40, 86);
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(lenMM / 1000 + 0.012, 0.002, 0.028), [0, 0, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), 0, 0, 0].map(a => a || new THREE.MeshStandardMaterial({ color: 0xd8d2bf })));
  m.name = 'ruler'; return m;
}
export function buildProbe() {
  const g = new THREE.Group(); g.name = 'probe';
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.2, 16), steel(0.15)); rod.rotation.z = Math.PI / 2; g.add(rod);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 16, 12), steel(0.15)); tip.position.x = -0.1; g.add(tip);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.09, 16), new THREE.MeshStandardMaterial({ color: 0x24303c, roughness: 0.5 })); handle.rotation.z = Math.PI / 2; handle.position.x = 0.14; g.add(handle);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function buildScalpel() {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.006, 0.012), steel(0.35)); h.position.x = 0.06; g.add(h);
  const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(-0.04, 0.0); shape.quadraticCurveTo(-0.045, 0.012, -0.01, 0.012); shape.lineTo(0, 0.008);
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.0008, bevelEnabled: false }), steel(0.1)); b.rotation.x = -Math.PI / 2; b.position.y = 0.002; g.add(b);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// the probe thermometer used for body temperature
export function buildThermometer() {
  const g = new THREE.Group(); g.name = 'bodyThermo';
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.06), new THREE.MeshStandardMaterial({ color: 0xa3161a, roughness: 0.45 })); box.position.y = 0.015; g.add(box);
  const screen = canvasTex(256, 96, (x, w, h) => drawLCD(x, w, h, '- - -'));
  const d = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.03), new THREE.MeshBasicMaterial({ map: screen })); d.rotation.x = -Math.PI / 2; d.position.set(0, 0.0305, -0.004); g.add(d);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.05, 0.01, 0), V(-0.12, 0.005, -0.03), V(-0.2, 0.02, -0.06), V(-0.24, 0.12, -0.09)].map(p => new THREE.Vector3(p.x, p.y, p.z))), 40, 0.0025, 8), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 }));
  g.add(cable);
  g.userData.setReading = (txt) => screen.userData.redraw((x, w, h) => drawLCD(x, w, h, txt));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

/* ------------------------------ dissection counter ------------------------------ */
export function buildCounter() {
  const g = new THREE.Group(); g.name = 'counter';
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.8), steel(0.32)); top.position.y = -0.02; top.receiveShadow = true; g.add(top);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.86, 0.76), new THREE.MeshStandardMaterial({ color: 0x3b4a44, roughness: 0.7 })); cab.position.y = -0.47; g.add(cab);
  // a cutting board (dissection tray)
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.44), new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.55 })); tray.position.set(-0.12, 0.006, 0); tray.receiveShadow = true; tray.name = 'board'; g.add(tray);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.008, 0.46), steel(0.3)); rim.position.set(-0.12, 0.002, 0); g.add(rim);
  const scale = buildScale(); scale.position.set(0.42, 0, -0.1); g.add(scale);
  const ruler = buildRuler(); ruler.position.set(-0.12, 0.013, 0.17); g.add(ruler);
  const scalpel = buildScalpel(); scalpel.position.set(0.3, 0.004, 0.25); scalpel.rotation.y = 0.3; g.add(scalpel);
  const probe = buildProbe(); probe.position.set(0.36, 0.006, 0.17); probe.rotation.y = -0.2; g.add(probe);
  g.traverse(o => { if (o.isMesh) { o.receiveShadow = true; } });
  g.userData = { scale, ruler, scalpel, probe, boardY: 0.012 };
  return g;
}

/* ------------------------------ the plate of cookies ------------------------------ */
function cookieSDF(p) {
  let d = E(p, V(0, 0.006, 0), V(0.042, 0.009, 0.042));
  d += fbm3(p.x * 140, p.y * 140, p.z * 140, 3) * 0.0016 + fbm3(p.x * 40, 0, p.z * 40, 2) * 0.002;
  d = smax(d, -E(p, V(0.034, 0.008, 0.012), V(0.022, 0.02, 0.03)), 0.004);   // a bite out of one side
  d = Math.max(d, -p.y);
  for (const [x, z] of [[-0.012, -0.015], [0.016, 0.022], [-0.022, 0.018]]) d = smin(d, E(p, V(x, 0.0135, z), V(0.006, 0.003, 0.006)), 0.003); // bumps of dough
  return d;
}
export function buildCookiePlate() {
  const g = new THREE.Group(); g.name = 'cookiePlate';
  const plateProfile = [[0, 0], [0.11, 0], [0.118, 0.004], [0.13, 0.014], [0.132, 0.016], [0.128, 0.017], [0.115, 0.008], [0.1, 0.004], [0, 0.004]].map(([r, y]) => new THREE.Vector2(r, y));
  const plate = new THREE.Mesh(new THREE.LatheGeometry(plateProfile, 64), new THREE.MeshPhysicalMaterial({ color: 0xf4f1ea, roughness: 0.15, clearcoat: 0.6 }));
  g.add(plate);
  const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.124, 0.002, 6, 64), new THREE.MeshStandardMaterial({ color: 0xa3161a, roughness: 0.4 })); rimBand.rotation.x = Math.PI / 2; rimBand.position.y = 0.0125; g.add(rimBand);
  const cookieMat = procMaterial({ roughness: 0.85, surface: /* glsl */`
void surf(vec3 p, inout vec3 col, inout float rough, inout float h){
  float n = fbm(p*180.0); float b = fbm(p*40.0);
  col = mix(vec3(0.62,0.4,0.2), vec3(0.8,0.58,0.32), 0.5+0.5*b);
  col = mix(col, vec3(0.5,0.3,0.14), smoothstep(0.004,0.0,p.y)*0.6);         // browner edges underneath
  float sug = step(0.82, cellRand(p*900.0))*(1.0-smoothstep(0.0,0.2,cellDist(p*900.0,0.8)));
  col = mix(col, vec3(0.95,0.9,0.8), sug*0.5);
  h = n; rough = 0.85; }`, bump: 0.0005 });
  const geo = meshFromSDF(cookieSDF, { min: V(-0.05, -0.002, -0.05), max: V(0.05, 0.022, 0.05) }, 80);
  const cookie = new THREE.Mesh(geo, cookieMat); cookie.position.set(-0.03, 0.005, 0.01); cookie.name = 'cookie'; g.add(cookie);
  // a whole second cookie, partly under the first
  const c2 = new THREE.Mesh(geo, cookieMat); c2.position.set(0.045, 0.004, -0.035); c2.rotation.y = 2.3; g.add(c2);
  // dark discs where the chocolate chips should be
  const one = makeDisc(); one.position.set(-0.03 - 0.01, 0.019, 0.01 + 0.004); one.rotation.x = 0.15; cookie.parent.add(one); one.name = 'cookieDisc';
  const pairA = makeDisc(), pairB = makeDisc();
  pairA.position.set(-0.03 + 0.012, 0.016, 0.01 - 0.014); pairA.rotation.z = Math.PI / 2 - 0.2; pairB.position.set(-0.03 + 0.0152, 0.0166, 0.01 - 0.014); pairB.rotation.z = Math.PI / 2 - 0.2;
  pairA.name = pairB.name = 'cookiePair'; g.add(pairA, pairB);
  const d3 = makeDisc(); d3.position.set(0.05, 0.017, -0.028); d3.rotation.x = -0.1; g.add(d3);
  // crumbs
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.002 + rnd() * 0.003, 0), cookieMat); c.position.set(-0.09 + rnd() * 0.16, 0.006, -0.08 + rnd() * 0.15); g.add(c); }
  // glass of milk, half full
  const glassProfile = [[0.0, 0], [0.032, 0], [0.034, 0.003], [0.036, 0.11], [0.0335, 0.11], [0.0315, 0.006], [0.0, 0.006]].map(([r, y]) => new THREE.Vector2(r, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(glassProfile, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.28, depthWrite: false }));
  glass.position.set(0.2, -0.002, -0.06); g.add(glass);
  const milk = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.0305, 0.05, 40), new THREE.MeshStandardMaterial({ color: 0xf7f4ec, roughness: 0.35 })); milk.position.set(0.2, 0.031, -0.06); milk.name = 'milk'; g.add(milk);
  // the unsigned card
  const cardTex = canvasTex(512, 360, (x, w, h) => {
    x.fillStyle = '#fbf6e6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a3161a'; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, h - 28);
    x.strokeStyle = '#1f5a35'; x.lineWidth = 3; x.strokeRect(30, 30, w - 60, h - 60);
    x.fillStyle = '#2b1d12'; x.textAlign = 'center'; x.font = 'italic 34px Georgia, serif';
    x.fillText('Enjoy these', w / 2, 120); x.fillText('extra-special cookies!', w / 2, 165); x.font = 'italic 28px Georgia, serif'; x.fillText('From,', w / 2, 230); x.fillText('a Secret Admirer', w / 2, 270);
  });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.0015, 0.077), [0, 0, new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.8 }), 0, 0, 0].map(m => m || new THREE.MeshStandardMaterial({ color: 0xfbf6e6 })));
  card.position.set(0.02, 0.001, 0.17); card.rotation.y = 0.18; card.name = 'card'; g.add(card);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { cookie, glass, milk, card };
  return g;
}
export { FLOOR };
