// Builds every scene the sim uses and the animated tools that act on them.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildRoom, buildCounter, buildThermometer, buildCookiePlate, FLOOR } from '../models/props.js';
import { discLayout } from '../models/xray.js';
import { makeDisc } from '../models/organs.js';

function lights(sc, pmrem, { key = [-0.6, 2.2, 1.1], center = [0, 0, 0] } = {}) {
  sc.environment = pmrem; sc.environmentIntensity = 0.55;
  sc.add(new THREE.HemisphereLight(0xfff1e0, 0x3a2e2a, 0.6));
  const k = new THREE.DirectionalLight(0xfff4e6, 2.2); k.position.set(key[0] + center[0], key[1], key[2] + center[2]); k.target.position.set(...center); sc.add(k.target);
  k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -1.3, right: 1.3, top: 1.3, bottom: -1.3 }); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.02; sc.add(k);
  const rim = new THREE.DirectionalLight(0xbcd4ff, 0.7); rim.position.set(1.5 + center[0], 1, -1.5 + center[2]); sc.add(rim);
  // a warm lamp glow over the work surface
  const lamp = new THREE.PointLight(0xffe2b0, 0.6, 4, 2); lamp.position.set(center[0], 1.4, center[2]); sc.add(lamp);
}
const restOn = (o, y) => { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); o.position.y += y - b.min.y; };
const tag = (o, key) => { o.userData.organKey = key; return o; };

export function buildSets(stage, A) {
  const pm = new THREE.PMREMGenerator(stage.renderer); const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const bg = new THREE.Color(0x1d1915);

  /* ================= the exam table ================= */
  const body = new THREE.Scene(); body.background = bg; lights(body, env);
  body.add(buildRoom()); body.add(A.body);
  const { open, flap, incision } = A.opened; const situ = A.situ;
  open.visible = flap.visible = incision.visible = situ.visible = false; body.add(open, flap, incision, situ);
  const P = situ.userData.parts;
  tag(P.lungs, 'lungs'); tag(P.heart, 'heart'); tag(P.liver, 'liver'); tag(P.stomach, 'stomach');
  P.lungs.traverse(o => { if (o.name === 'trachea') tag(o, 'trachea'); });
  P.intestines.traverse(o => { if (o.name === 'smallInt') tag(o, 'smallint'); if (o.name === 'largeInt') tag(o, 'largeint'); });
  situ.traverse(o => { if (o.name === 'diaphragm') o.userData.organKey = null; });
  const thermo = buildThermometer(); thermo.position.set(0.32, 0.0, 0.33); thermo.rotation.y = -0.4; thermo.visible = false; body.add(thermo);
  const bodyState = (s) => {
    const opened = s === 'opened';
    A.body.userData.torso.visible = !opened; open.visible = situ.visible = opened; flap.visible = false;
    incision.visible = s === 'incised';
    if (s === 'incised') incision.children.forEach(m => m.geometry.setDrawRange(0, Infinity));
    stage.dirty = true;
  };
  const bodyReg = { liver: P.liver, intestines: P.intestines, heart: P.heart, lungs: P.lungs, stomach: P.stomach };
  stage.addView('room', { scene: body, home: { pos: [1.4, 0.9, 1.9], target: [-0.1, 0.05, 0] }, minDist: 0.3, maxDist: 4.2, reg: bodyReg });
  stage.addView('body', { scene: body, home: { pos: [0.35, 1.15, 1.25], target: [-0.25, 0.12, 0] }, minDist: 0.12, maxDist: 3.6, reg: bodyReg });
  stage.addView('open', { scene: body, home: { pos: [-0.12, 1.05, 0.62], target: [-0.2, 0.18, 0] }, minDist: 0.1, maxDist: 3, reg: bodyReg, onEnter: () => bodyState('opened') });

  /* ================= X-ray ================= */
  const xs = new THREE.Scene(); xs.background = new THREE.Color(0x03060a); xs.add(A.xray);
  const L = discLayout();
  const mid = (...ps) => ps.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / ps.length);
  const xReg = { stack: mid(...L.stack.map(d => d.p)), pair0: mid(L.pairSites[0], L.pairSites[3]).add(new THREE.Vector3(0, -0.012, 0)), pair1: mid(L.pairSites[1], L.pairSites[2]).add(new THREE.Vector3(0, -0.012, 0)) };
  stage.addView('xray', { scene: xs, home: { pos: [-0.16, 1.55, 0.02], target: [-0.16, 0.15, 0] }, minDist: 0.15, maxDist: 2.6, occlude: false, xreg: xReg });

  /* ================= dissection counter ================= */
  const tray = new THREE.Scene(); tray.background = bg; const C = [0, 0, 0];
  lights(tray, env, { center: C });
  const room2 = buildRoom(); room2.position.set(0, -0.0, 0.4); tray.add(room2);
  const counter = buildCounter(); tray.add(counter);
  const boardY = counter.userData.boardY;
  const T = {
    heart: (() => { const g = new THREE.Group(); const h = A.heart; h.rotation.set(0, -0.4, 0); h.position.set(-0.17, 0, 0); g.add(h); restOn(h, boardY);
      const a = A.artery; a.name = 'artery'; a.position.set(0.0, 0, 0.1); g.add(a); restOn(a, boardY); return g; })(),
    lungs: (() => { const g = new THREE.Group(); const l = A.lungs; l.rotation.set(0, 0, 0); l.position.set(-0.12, 0, 0); g.add(l); restOn(l, boardY); return g; })(),
    digest: (() => { const g = new THREE.Group(); const s = A.stomachOpen; s.name = 'stomachOpen'; s.position.set(-0.2, 0, 0.02); g.add(s); restOn(s, boardY);
      const lv = A.liver; lv.position.set(0.02, 0, -0.06); lv.rotation.set(0, 0.3, 0); g.add(lv); restOn(lv, boardY);
      s.userData.discs.name = 'stomachDiscs'; return g; })(),
    brain: (() => { const g = new THREE.Group(); const b = A.brain; b.position.set(-0.19, 0, 0); b.rotation.set(0, 0.5, 0); g.add(b); restOn(b, boardY);
      const sl = A.brainSlice; sl.name = 'brainSlice'; sl.position.set(0.0, 0, 0.08); g.add(sl); restOn(sl, boardY); return g; })(),
  };
  Object.values(T).forEach(g => { g.visible = false; tray.add(g); });
  const trayReg = { heart: A.heart, lungs: A.lungs, liver: A.liver, brain: A.brain };
  let trayKey = null;
  const setTray = (k) => { trayKey = k; for (const [kk, g] of Object.entries(T)) g.visible = kk === k; stage.dirty = true; };
  stage.addView('tray', { scene: tray, home: { pos: [-0.05, 0.62, 0.55], target: [-0.1, 0.02, 0] }, minDist: 0.08, maxDist: 2.2, reg: trayReg });

  /* ================= cookie plate on the counter ================= */
  const ck = new THREE.Scene(); ck.background = bg; lights(ck, env);
  const room3 = buildRoom(); room3.position.set(0, 0, 0.4); ck.add(room3);
  const counter2 = buildCounter(); counter2.userData.scale.visible = false; counter2.userData.ruler.visible = false; ck.add(counter2);
  const plate = A.cookiePlate; plate.position.set(-0.12, boardY, 0); ck.add(plate);
  stage.addView('cookie', { scene: ck, home: { pos: [-0.1, 0.42, 0.38], target: [-0.1, 0.02, 0] }, minDist: 0.06, maxDist: 1.8, reg: {} });

  /* ================= tools ================= */
  const scale = counter.userData.scale;
  const panWorld = () => { const v = new THREE.Vector3(0, scale.userData.panTop, 0); return scale.localToWorld(v); };
  const moveTo = (obj, target, ms = 1400, lift = 0.12) => { const p0 = obj.position.clone(); const p1 = obj.parent.worldToLocal(target.clone());
    return stage.tween(ms, k => { const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; obj.position.lerpVectors(p0, p1, e); obj.position.y += Math.sin(Math.PI * e) * lift; }); };
  const weighObj = { heart: A.heart, lungs: A.lungs, liver: A.liver };
  const homes = new Map();
  const actions = {
    async weigh(what, reading) {
      const o = weighObj[what]; if (!homes.has(o)) homes.set(o, o.position.clone());
      scale.userData.setReading('0 g');
      const b = new THREE.Box3().setFromObject(o); const c = b.getCenter(new THREE.Vector3()); const pan = panWorld();
      const target = o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(pan.x - c.x, pan.y - b.min.y, pan.z - c.z));
      stage.fly(new THREE.Vector3(pan.x + 0.1, pan.y + 0.42, pan.z + 0.42), pan.clone().add(new THREE.Vector3(0, 0.05, 0)), 900);
      await moveTo(o, target);
      let n = 0; const num = parseInt(reading.replace(/\D/g, ''), 10);
      await stage.tween(900, k => { const v = Math.round(num * Math.min(1, k * 1.15)); if (v !== n) { n = v; scale.userData.setReading(v.toLocaleString('en-US') + ' g'); } });
      scale.userData.setReading(reading);
    },
    async probe() {
      const discs = tray.getObjectByName('stomachDiscs'); const probe = counter.userData.probe;
      const dw = discs.getWorldPosition(new THREE.Vector3());
      stage.fly(dw.clone().add(new THREE.Vector3(0.05, 0.2, 0.2)), dw.clone(), 900);
      const p0 = probe.position.clone(), r0 = probe.rotation.clone();
      const tipTarget = probe.parent.worldToLocal(dw.clone().add(new THREE.Vector3(0.11, 0.03, 0.0)));
      await stage.tween(1300, k => { const e = k * k * (3 - 2 * k); probe.position.lerpVectors(p0, tipTarget, e); probe.rotation.y = r0.y * (1 - e); probe.position.y += Math.sin(Math.PI * e) * 0.06; });
      // the discs leap across and snap onto the steel tip, pulling each other along
      const tip = probe.localToWorld(new THREE.Vector3(-0.1, 0, 0));
      const list = [...discs.children];
      await Promise.all(list.map((d, i) => { const w0 = d.getWorldPosition(new THREE.Vector3()); tray.attach(d);
        const end = tip.clone().add(new THREE.Vector3(-0.0042 - i * 0.0031, 0, 0)); const q0 = d.quaternion.clone(); const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
        return new Promise(res => setTimeout(() => stage.tween(380, k => { const e = k * k * k; d.position.lerpVectors(w0, end, e); d.quaternion.slerpQuaternions(q0, q1, Math.min(1, k * 2)); }).then(res), 250 + i * 70)); }));
    },
    async measure() {
      const ruler = counter.userData.ruler;
      const d = makeDisc(); d.scale.setScalar(1); tray.add(d); d.name = 'measureDisc';
      const r0 = ruler.localToWorld(new THREE.Vector3(-0.075 + 0.005, 0.0045, -0.006));
      d.position.copy(r0).add(new THREE.Vector3(0, 0.08, 0)); d.rotation.set(0, 0, 0);
      stage.fly(r0.clone().add(new THREE.Vector3(0.01, 0.09, 0.06)), r0.clone(), 1000);
      await stage.tween(900, k => { d.position.y = r0.y + 0.08 * (1 - k * k); });
      const side = makeDisc(); tray.add(side); side.position.copy(r0).add(new THREE.Vector3(0.016, -0.0005, 0)); side.rotation.set(Math.PI / 2, 0, 0);
    },
    async countDiscs() {
      const g = A.xray.userData.discs; stage.fly(new THREE.Vector3(-0.1, 0.75, 0.05), new THREE.Vector3(-0.1, 0.2, 0), 900);
      const mats = new Set(); g.children.forEach(m => mats.add(m.material));
      await stage.tween(1800, k => { mats.forEach(m => { m.uniforms.k.value = 4 * (1 + 0.8 * Math.sin(k * Math.PI * 6)); }); });
      mats.forEach(m => { m.uniforms.k.value = 4; });
    },
    async incise() {
      bodyState('closed'); incision.visible = true; const kids = incision.children;
      kids.forEach(m => m.geometry.setDrawRange(0, 0));
      stage.fly(new THREE.Vector3(-0.05, 1.05, 0.7), new THREE.Vector3(-0.22, 0.25, 0), 900);
      for (const m of kids) { const n = m.geometry.index.count; await stage.tween(m === kids[2] ? 1500 : 800, k => { m.geometry.setDrawRange(0, Math.floor(n * k / 3) * 3); }); }
    },
    async openBody() {
      A.body.userData.torso.visible = false; incision.visible = false; open.visible = situ.visible = true; flap.visible = true;
      const mats = [].concat(flap.material); mats.forEach(m => { m.transparent = true; m.opacity = 1; });
      stage.fly(new THREE.Vector3(-0.12, 1.05, 0.62), new THREE.Vector3(-0.2, 0.18, 0), 1200);
      await stage.tween(1600, k => { flap.position.y = 0.25 * k * k; flap.position.z = -0.2 * k; flap.rotation.x = -0.6 * k; mats.forEach(m => { m.opacity = 1 - Math.max(0, (k - 0.3) / 0.7); }); });
      flap.visible = false; flap.position.set(0, 0, 0); flap.rotation.set(0, 0, 0);
    },
    showThermo(on) { thermo.visible = on; if (on) thermo.userData.setReading('77.6°F'); stage.dirty = true; },
    reset(stationId) { // put movable things back where they started for a fresh visit
      for (const [o, p] of homes) o.position.copy(p); homes.clear(); scale.userData.setReading('0 g');
    },
  };
  return { setTray, bodyState, actions, xReg };
}
export { FLOOR };
