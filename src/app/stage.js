// The 3D stage: one renderer and camera, several scenes ("views"), click-to-examine, margin labels.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export class Stage {
  constructor(host, { quality = 'high' } = {}) {
    this.host = host; this.views = new Map(); this.view = null; this.items = []; this.tweens = []; this.dirty = true; this.mode = 'examine';
    this.quality = quality;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.95;
    r.shadowMap.enabled = quality === 'high'; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.5 : 1));
    host.appendChild(r.domElement); r.domElement.className = 'gl';
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.01, 30);
    this.controls = new OrbitControls(this.cam, r.domElement);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.12; this.controls.zoomSpeed = 0.9; this.controls.rotateSpeed = 0.7;
    this.controls.addEventListener('change', () => { this.dirty = true; });
    // overlay for leader lines + labels
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.svg.setAttribute('class', 'leaders'); host.appendChild(this.svg);
    this.labelLayer = document.createElement('div'); this.labelLayer.className = 'labels'; host.appendChild(this.labelLayer);
    this.tip = document.createElement('div'); this.tip.className = 'tip hidden'; host.appendChild(this.tip);
    this.ray = new THREE.Raycaster(); this.v2 = new THREE.Vector2();
    this.glint = makeGlint(); this.glintUntil = 0;
    this.resize(); new ResizeObserver(() => this.resize()).observe(host);
    this.bindPointer();
    const loop = (t) => { requestAnimationFrame(loop); this.frame(t); };
    requestAnimationFrame(loop);
  }
  resize() { const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; this.renderer.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`); this.dirty = true; }
  setQuality(q) { this.quality = q; this.renderer.shadowMap.enabled = q === 'high'; this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 1.5 : 0.85));
    for (const v of this.views.values()) v.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); this.resize(); }
  addView(id, v) { this.views.set(id, Object.assign({ occlude: true, minDist: 0.08, maxDist: 4 }, v)); }
  show(id, { cam } = {}) {
    const v = this.views.get(id); if (!v) return;
    if (this.view && this.view.scene !== v.scene && this.glint.parent) this.glint.parent.remove(this.glint);
    this.viewId = id; this.view = v; v.onEnter && v.onEnter();
    const home = cam || v.home;
    this.cam.position.set(...home.pos); this.controls.target.set(...home.target); this.cam.up.set(0, 1, 0);
    this.controls.minDistance = v.minDist; this.controls.maxDistance = v.maxDist; this.controls.update();
    this.dirty = true;
  }
  home() { const h = this.view.home; this.fly(new THREE.Vector3(...h.pos), new THREE.Vector3(...h.target)); }
  tween(ms, fn, done) { const tw = { t0: performance.now(), ms, fn, done }; this.tweens.push(tw); this.dirty = true; return new Promise(res => { tw.res = res; }); }
  fly(pos, target, ms = 900) {
    const p0 = this.cam.position.clone(), t0 = this.controls.target.clone();
    this.controls.enabled = false;
    return this.tween(ms, (k) => { const e = ease(k); this.cam.position.lerpVectors(p0, pos, e); this.controls.target.lerpVectors(t0, target, e); this.cam.lookAt(this.controls.target); },
      () => { this.controls.enabled = true; this.controls.update(); });
  }
  focusItem(it) {
    const p = it.world(); if (!p) return;
    const c = it.cam || {}; let pos, target;
    if (c.pos) { pos = new THREE.Vector3(...c.pos); target = new THREE.Vector3(...c.target); }
    else { const dir = c.dir ? new THREE.Vector3(...c.dir).normalize() : this.cam.position.clone().sub(this.controls.target).normalize(); pos = p.clone().addScaledVector(dir, c.dist || 0.35); target = p.clone(); }
    this.fly(pos, target).then(() => this.showGlint(p));
  }
  showGlint(p) { this.glint.position.copy(p); this.view.scene.add(this.glint); this.glintUntil = performance.now() + 3600; this.dirty = true; }
  frame(t) {
    if (this.tweens.length) { const now = performance.now();
      this.tweens = this.tweens.filter(tw => { const k = Math.min(1, (now - tw.t0) / tw.ms); tw.fn(k); if (k >= 1) { tw.done && tw.done(); tw.res && tw.res(); return false; } return true; });
      this.dirty = true; }
    if (this.controls.enabled && this.controls.update()) this.dirty = true;
    if (this.glint.parent) { const left = this.glintUntil - performance.now();
      if (left <= 0) { this.glint.parent.remove(this.glint); }
      else { const d = this.cam.position.distanceTo(this.glint.position); const pulse = 0.75 + 0.25 * Math.sin(t / 140); this.glint.scale.setScalar(d * 0.09 * pulse); this.glint.material.opacity = Math.min(1, left / 600); this.glint.material.rotation = t / 900; }
      this.dirty = true; }
    if (!this.dirty || !this.view || this.paused) return;
    this.dirty = false;
    this.renderer.render(this.view.scene, this.cam);
    this.drawLabels();
  }
  // ---------- items ----------
  setItems(items) { this.items = items; this.dirty = true; }
  screenOf(p) { const v = p.clone().project(this.cam); const w = this.host.clientWidth, h = this.host.clientHeight;
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, behind: v.z > 1 || v.z < -1 }; }
  pixelRadius(p, r) { const d = this.cam.position.distanceTo(p); return r / (d * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2))) * this.host.clientHeight / 2; }
  hitAt(x, y) { return this.hitsAt(x, y)[0] || null; }
  hitsAt(x, y) {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    this.v2.set(x / w * 2 - 1, -(y / h) * 2 + 1); this.ray.setFromCamera(this.v2, this.cam);
    const roots = this.view.pick ? [].concat(this.view.pick()) : [this.view.scene];
    const hits = this.ray.intersectObjects(roots, true).filter(h => h.object.visible && visibleChain(h.object) && !h.object.userData.noPick && (!h.object.material || h.object.material.opacity === undefined || h.object.material.opacity > 0.2));
    return hits;
  }
  itemAt(x, y) {
    const cands = [];
    for (const it of this.items) {
      if (it.view && it.view !== this.viewId) continue;
      const p = it.world(); if (!p) continue;
      const s = this.screenOf(p); if (s.behind) continue;
      const d = Math.hypot(s.x - x, s.y - y), R = Math.max(20, this.pixelRadius(p, it.r || 0.03));
      if (d <= R) cands.push({ it, p, k: d / R });
    }
    if (!cands.length) return null;
    cands.sort((a, b) => a.k - b.k);
    if (!this.view.occlude || cands[0].it.noOcc) return cands[0].it;
    const hit = this.hitAt(x, y); if (!hit) return null;
    for (const c of cands) { const r = c.it.r || 0.03; if (c.it.noOcc) return c.it;
      if (hit.point.distanceTo(c.p) <= r * 1.6 || hit.distance >= this.cam.position.distanceTo(c.p) - r) return c.it; }
    return null;
  }
  bindPointer() {
    const el = this.renderer.domElement; let down = null;
    el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
    el.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
      down = null; const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (this.mode === 'organ') { const ks = []; for (const h of this.hitsAt(x, y)) { const k = organOf(h.object); if (k && !ks.includes(k)) ks.push(k); } this.onOrgan && this.onOrgan(ks); return; }
      const it = this.itemAt(x, y);
      if (it) this.onItem && this.onItem(it.id); else this.onMiss && this.onMiss(x, y);
    });
    let pend = false;
    el.addEventListener('pointermove', e => {
      if (e.buttons || pend) return; pend = true; const t0 = performance.now();
      setTimeout(() => requestAnimationFrame(() => { pend = false; if (!this.view) return;
        const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        let label = null;
        if (this.mode === 'organ') { label = this.hitsAt(x, y).some(h => organOf(h.object)) ? 'Click to choose this organ' : null; }
        else { const it = this.itemAt(x, y); if (it) label = it.found ? it.title : 'Examine here'; }
        el.style.cursor = label ? 'zoom-in' : 'grab';
        if (label) { this.tip.textContent = label; this.tip.style.left = (x + 16) + 'px'; this.tip.style.top = (y + 12) + 'px'; this.tip.classList.remove('hidden'); }
        else this.tip.classList.add('hidden');
      }), 60);
    });
    el.addEventListener('pointerleave', () => this.tip.classList.add('hidden'));
  }
  // ---------- margin labels with thin leader lines ----------
  drawLabels() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    const shown = this.items.filter(it => it.found && (!it.view || it.view === this.viewId)).map(it => { const p = it.world(); if (!p) return null; const s = this.screenOf(p); if (s.behind || s.x < 0 || s.x > w || s.y < 0 || s.y > h) return null; return { it, s }; }).filter(Boolean);
    const cols = { L: [], R: [] }; shown.forEach(o => (o.s.x < w / 2 ? cols.L : cols.R).push(o));
    let svg = '', html = '';
    const gap = 34, top = 56;
    for (const side of ['L', 'R']) {
      const list = cols[side].sort((a, b) => a.s.y - b.s.y);
      let y = top; list.forEach(o => { o.ly = Math.max(y, Math.min(h - 30, o.s.y)); y = o.ly + gap; });
      for (let i = list.length - 1, lim = h - 30; i >= 0; i--) { list[i].ly = Math.min(list[i].ly, lim); lim = list[i].ly - gap; }
      list.forEach(o => {
        const lx = side === 'L' ? 14 : w - 14, ax = side === 'L' ? 170 : w - 170;
        svg += `<path d="M${ax},${o.ly} L${(ax + o.s.x) / 2},${o.ly} L${o.s.x},${o.s.y}" /><circle cx="${o.s.x}" cy="${o.s.y}" r="3.2"/>`;
        html += `<div class="mlabel ${side}" style="top:${o.ly}px;${side === 'L' ? 'left' : 'right'}:${14}px">${o.it.title}</div>`;
      });
    }
    this.svg.innerHTML = svg; this.labelLayer.innerHTML = html;
  }
  clearLabels() { this.svg.innerHTML = ''; this.labelLayer.innerHTML = ''; }
}
function visibleChain(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
export function organOf(o) { while (o) { if (o.userData && o.userData.organKey) return o.userData.organKey; o = o.parent; } return null; }
function makeGlint() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.18, 'rgba(255,230,150,0.8)'); g.addColorStop(1, 'rgba(255,210,120,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.fillStyle = 'rgba(255,250,230,0.95)'; for (const a of [0, Math.PI / 2]) { x.save(); x.translate(64, 64); x.rotate(a); x.beginPath(); x.moveTo(-60, 0); x.quadraticCurveTo(0, 4, 60, 0); x.quadraticCurveTo(0, -4, -60, 0); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, blending: THREE.AdditiveBlending }));
  s.renderOrder = 999; s.userData.noPick = true; return s;
}
