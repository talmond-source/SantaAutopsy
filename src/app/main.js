// The app: story pages, the examiner's notebook, the 3D exam, questions, and export.
import * as THREE from 'three';
import { setBake } from '../gfx/sdf.js';
import { decode } from '../bake/codec.js';
import { HEAD, BIN } from '../bake/baked.js';
import { buildAll } from '../models/all.js';
import { Stage } from './stage.js';
import { buildSets } from './sets.js';
import { CHAPTERS } from './content.js';
import { drawSlide } from './histo.js';

/* ------------------------------------------------------------------ state */
const KEY = 'np1218_autopsy3d_v2';
const fresh = () => ({ name: '', period: '', startedAt: Date.now(), finishedAt: null, cur: 0, visited: [0], seen: {}, views: {}, st: {}, ev: [], notes: [] });
let state = load();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.st) return Object.assign(fresh(), s); } catch (e) { } return fresh(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }
const ST = id => state.st[id] || (state.st[id] = { found: [], tools: [], ans: {}, matched: [], slides: [], runs: [] });
const $ = (q, el = document) => el.querySelector(q);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
const words = t => (t || '').trim().split(/\s+/).filter(Boolean).length;
const addEv = (sys, text) => { if (text && !state.ev.some(e => e.text === text)) state.ev.push({ sys, text, ch: state.cur }); };
const ROMAN = ['Prologue', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const chapLabel = i => i === 0 ? 'Prologue' : `Chapter ${ROMAN[i]}`;

/* ------------------------------------------------------------ completion */
const stationOf = i => CHAPTERS[i].station;
function examDone(s) {
  const st = ST(s.id);
  if (s.signIn) return !!(state.name.trim() && state.period.trim());
  if (s.items && s.items.some(it => !st.found.includes(it.id))) return false;
  if (s.tools && s.tools.some(t => !st.tools.includes(t.id))) return false;
  if (s.matches && s.matches.some(m => !st.matched.includes(m.organ))) return false;
  if (s.slides && st.slides.length < s.slides.length) return false;
  if (s.samples && st.runs.length < s.samples.length) return false;
  return true;
}
function qDone(s, q) {
  const a = ST(s.id).ans[q.id]; if (!a) return false;
  if (q.type === 'write') return words(a.val) >= q.minWords;
  if (q.type === 'mc' && q.record) return a.val != null;
  if (q.type === 'num') return a.ok || a.tries >= 3;
  return !!a.ok;
}
const chapterDone = i => { const s = stationOf(i); return examDone(s) && s.questions.every(q => qDone(s, q)); };
const canVisit = i => i === 0 || state.visited.includes(i) || chapterDone(i - 1);
const allDone = () => CHAPTERS.every((_, i) => chapterDone(i));

/* ------------------------------------------------------------- 3D setup */
let stage, sets, A;
const VIEW_NAMES = { room: 'The exam room', body: 'The body', open: 'Inside the body', xray: 'X-ray', tray: 'On the board', cookie: 'The cookie plate' };
const tmpV = new THREE.Vector3();
const dropCache = new Map();

function sceneFor(viewId) { const v = stage.views.get(viewId); return v && v.scene; }
function resolver(it, viewId) {
  const at = it.at || {}; const v = stage.views.get(viewId);
  if (at.p) { const p = new THREE.Vector3(...at.p); return () => p; }
  if (at.xray) return () => v.xreg[at.xray];
  if (at.node) {
    const off = new THREE.Vector3(...(at.off || [0, 0, 0]));
    return () => { const o = v.scene.getObjectByName(at.node); if (!o) return null; return o.getWorldPosition(new THREE.Vector3()).add(off); };
  }
  if (at.obj && at.spot) return () => { const o = v.reg[at.obj]; if (!o || !o.userData.spots) return null; return o.localToWorld(o.userData.spots[at.spot].clone()); };
  if (at.obj && at.drop) return () => { const o = v.reg[at.obj]; if (!o) return null; o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o); const c = b.getCenter(new THREE.Vector3()); return downHit(o, c.x, c.z, b.max.y + 0.2) || c; };
  if (at.mesh && at.drop) {
    const key = viewId + ':' + at.mesh + ':' + at.drop.join(',');
    return () => { if (dropCache.has(key)) return dropCache.get(key);
      let m = null; v.scene.traverse(o => { if (!m && o.isMesh && o.name === at.mesh) m = o; }); if (!m) return null;
      const p = downHit(m, at.drop[0], at.drop[1], 2); if (p) dropCache.set(key, p); return p; };
  }
  return () => null;
}
const rc = new THREE.Raycaster();
function downHit(obj, x, z, y0) {
  obj.updateMatrixWorld(true); rc.set(tmpV.set(x, y0, z), new THREE.Vector3(0, -1, 0));
  const h = rc.intersectObject(obj, true)[0]; return h ? h.point.clone().add(new THREE.Vector3(0, 0.002, 0)) : null;
}

function bodyStateFor(i) {
  const id = CHAPTERS[i].id;
  if (['prologue', 'external', 'tod', 'xray'].includes(id)) return 'closed';
  if (id === 'organs') { const t = ST('organs').tools; return t.includes('open') ? 'opened' : t.includes('incise') ? 'incised' : 'closed'; }
  return 'opened';
}

let busy = false;     // a tool animation is playing
let openFinding = null;
let selOrgan = null;
let curSlide = null;

function enterChapter(i, { keepView = false } = {}) {
  const ch = CHAPTERS[i], s = ch.station;
  state.cur = i; if (!state.visited.includes(i)) state.visited.push(i);
  closeFinding(); selOrgan = null; stage.mode = 'examine';
  sets.setTray(s.tray || null);
  sets.bodyState(bodyStateFor(i));
  sets.actions.showThermo(!!(s.props && s.props.includes('thermo')));
  const views = s.views || [s.view];
  let v = keepView ? state.views[ch.id] : null; if (!views.includes(v)) v = views[0];
  setView(v, true);
  renderAll();
  if (!state.seen[ch.id]) openStory(i);
  save();
}

function setView(v, quiet) {
  const ch = CHAPTERS[state.cur], s = ch.station;
  state.views[ch.id] = v;
  const dom = v === 'micro' || v === 'board';
  $('#gl-host').classList.toggle('domview', dom);
  $('#micro').classList.toggle('hidden', v !== 'micro');
  $('#board').classList.toggle('hidden', v !== 'board');
  stage.paused = dom;
  if (dom) { stage.clearLabels(); if (v === 'micro') drawMicro(); if (v === 'board') renderBoard(); $('#viewbar').innerHTML = ''; return; }
  if (v === 'tray') sets.setTray(s.tray);
  if (v === 'open' || (v === 'body' && bodyStateFor(state.cur) === 'opened')) sets.bodyState('opened');
  stage.show(v);
  const st = ST(s.id);
  stage.setItems((s.items || []).map(it => {
    const view = it.view || s.view;
    return { id: it.id, title: it.title, r: it.r, cam: it.cam, view, noOcc: it.noOcc, found: st.found.includes(it.id), world: view === v ? resolver(it, view) : () => null };
  }));
  renderViewbar();
  if (!quiet) save();
}

/* --------------------------------------------------------------- render */
function renderAll() { renderTop(); renderNotebook(); renderDrawers(); }

function renderTop() {
  let h = '';
  CHAPTERS.forEach((c, i) => {
    const cls = ['pip', chapterDone(i) ? 'done' : '', state.cur === i ? 'cur' : '', canVisit(i) ? '' : 'locked'].join(' ');
    h += `<button class="${cls}" data-go="${i}" title="${esc(chapLabel(i) + ': ' + c.title)}"><span>${i === 0 ? '✦' : i}</span></button>`;
  });
  h += `<button class="pip fin ${allDone() ? '' : 'locked'} ${state.cur >= CHAPTERS.length ? 'cur' : ''}" data-go="${CHAPTERS.length}" title="Close the case"><span>✉</span></button>`;
  $('#pips').innerHTML = h;
  $('#evbtn').innerHTML = `Evidence <b>${state.ev.length}</b>`;
  $('#notebtn').innerHTML = `Letters <b>${state.notes.length}</b>`;
  $('#who').textContent = state.name ? `Examiner ${state.name}` : '';
}

function renderViewbar() {
  const s = stationOf(state.cur); const views = s.views;
  if (!views || views.length < 2) { $('#viewbar').innerHTML = `<button class="vbtn home" data-home title="Put the camera back">⟲ Reset view</button>`; return; }
  const cur = state.views[CHAPTERS[state.cur].id];
  $('#viewbar').innerHTML = views.map(v => `<button class="vbtn ${v === cur ? 'on' : ''}" data-view="${v}">${VIEW_NAMES[v]}</button>`).join('') + `<button class="vbtn home" data-home title="Put the camera back">⟲</button>`;
}

function renderNotebook(keepScroll = true) {
  const nb = $('#notebook'); const y = nb.scrollTop;
  if (state.cur >= CHAPTERS.length) { nb.innerHTML = ''; return; }
  const i = state.cur, ch = CHAPTERS[i], s = ch.station, st = ST(s.id);
  let h = `<div class="nbhead"><div class="chap">${chapLabel(i)}</div><h2>${esc(ch.title)}</h2>
    <button class="linkbtn" data-story>Read this chapter’s story again</button></div>`;
  if (s.briefing) h += `<details class="guide"><summary>Field guide: words and ideas for this chapter</summary>${s.briefing.map(b => `<div class="gi"><b>${b.h}</b> ${b.html}</div>`).join('')}</details>`;
  if (s.guide) h += `<div class="guide open">${s.guide.map(b => `<div class="gi"><b>${b.h}</b> ${b.html}</div>`).join('')}</div>`;
  if (s.signIn) h += signInHTML();
  if (s.howto) h += `<div class="howto"><span class="quill">✒</span> ${esc(s.howto)}</div>`;
  if (s.items && s.items.length) {
    h += `<h3 class="sec">Things to examine <span class="count">${st.found.length} of ${s.items.length}</span></h3><div class="items">`;
    s.items.forEach(it => { const f = st.found.includes(it.id);
      h += `<button class="item ${f ? 'found' : ''}" data-item="${it.id}">${f ? '✓' : '⌕'} ${esc(it.title)}${s.views && it.view && it.view !== s.views[0] ? ` <i>(${VIEW_NAMES[it.view].toLowerCase()})</i>` : ''}</button>`; });
    h += `</div>`;
  }
  if (s.tools && s.tools.length) {
    h += `<h3 class="sec">Tools</h3><div class="tools">`;
    s.tools.forEach(t => { const used = st.tools.includes(t.id); const locked = t.needs && !st.tools.includes(t.needs);
      h += `<button class="tool ${used ? 'used' : ''}" data-tool="${t.id}" ${locked || busy ? 'disabled' : ''}>${used ? '✓' : '⚒'} ${esc(t.label)}</button>`;
      if (used && t.result) h += `<div class="result">${t.result}</div>`; });
    h += `</div>`;
  }
  if (s.matches) h += organHTML(s);
  if (s.slides) h += slidesHTML(s);
  if (s.samples) h += toxHTML(s);
  // questions
  h += `<h3 class="sec">${s.signIn ? 'Before you begin' : 'Questions'}</h3>`;
  if (!examDone(s)) h += `<div class="lockmsg">${s.signIn ? 'Write your name and class period above to unlock the questions.' : 'Examine everything above to unlock the questions.'}</div>`;
  else s.questions.forEach((q, qi) => { h += qHTML(s, q, qi); });
  const done = chapterDone(i);
  h += `<div class="turn">${i > 0 ? `<button class="btn ghost" data-go="${i - 1}">← Back</button>` : '<span></span>'}
    <button class="btn red" data-go="${i + 1}" ${done ? '' : 'disabled'}>${i === CHAPTERS.length - 1 ? 'Close the case ✉' : 'Turn the page →'}</button></div>`;
  if (!done && examDone(s)) h += `<p class="wc right">Answer every question to turn the page.</p>`;
  nb.innerHTML = h;
  if (keepScroll) nb.scrollTop = y; else nb.scrollTop = 0;
}

function signInHTML() {
  return `<div class="signin"><h3 class="sec">Medical examiner sign-in</h3>
    <label>Your first and last name<input type="text" id="nm" value="${esc(state.name)}" autocomplete="off"></label>
    <label>Class period<input type="text" id="pd" value="${esc(state.period)}" autocomplete="off" style="max-width:120px"></label></div>`;
}

function organHTML(s) {
  const st = ST(s.id); const opened = st.tools.includes('open');
  let h = `<h3 class="sec">Name the organs <span class="count">${s.matches.filter(m => st.matched.includes(m.organ)).length} of ${s.matches.length}</span></h3>`;
  if (!opened) return h + `<div class="lockmsg">Open the body with your tools first.</div>`;
  h += `<p class="small">Click a name, then click that organ inside Santa. Drag to turn the body if you need to.</p><div class="items">`;
  s.matches.forEach(m => { const ok = st.matched.includes(m.organ);
    h += ok ? `<div class="matched">✓ <b>${esc(m.name)}</b> <span class="sys">${esc(m.sys)} system</span><br>${esc(m.job)}</div>`
      : `<button class="item ${selOrgan === m.organ ? 'sel' : ''}" data-pick="${m.organ}">${esc(m.name)}</button>`; });
  return h + `</div><div id="orgmsg" class="small"></div>`;
}

function slidesHTML(s) {
  const st = ST(s.id);
  let h = `<h3 class="sec">Slide box <span class="count">${st.slides.length} of ${s.slides.length} viewed</span></h3><div class="items">`;
  s.slides.forEach(x => { const v = st.slides.includes(x.id); h += `<button class="item ${v ? 'found' : ''} ${curSlide === x.id ? 'sel' : ''}" data-slide="${x.id}">${v ? '✓' : '🔬'} ${esc(x.name)}</button>`; });
  h += `</div>`;
  const sl = s.slides.find(x => x.id === curSlide);
  if (sl) h += `<div class="finding"><b>${esc(sl.name)}:</b> ${sl.text}</div>`;
  return h;
}

function toxHTML(s) {
  const st = ST(s.id);
  let h = `<h3 class="sec">Lab results <span class="count">${st.runs.length} of ${s.samples.length} samples</span></h3><p class="small">Click <b>Run tests</b> for each sample.</p><div class="labwrap"><table class="lab"><tr><th>Sample</th>${s.tests.map(t => `<th>${esc(t)}</th>`).join('')}</tr>`;
  s.samples.forEach((sm, k) => { const ran = st.runs.includes(sm);
    h += `<tr><td><b>${esc(sm)}</b>${ran ? '' : `<br><button class="btn small" data-run="${k}">Run tests</button>`}</td>`;
    s.results[sm].forEach(r => { h += ran ? `<td class="${/POSITIVE/.test(r) ? 'pos' : 'neg'}">${esc(r)}</td>` : `<td class="pend">…</td>`; });
    h += `</tr>`; });
  h += `</table></div>`;
  if (st.runs.some(sm => /POSITIVE/.test(s.results[sm][3]))) h += `<div class="finding red">${s.compound}</div>`;
  return h;
}

/* ------------------------------------------------------------ questions */
function qHTML(s, q, qi) {
  const a = ST(s.id).ans[q.id] || {};
  let h = `<div class="q" data-q="${q.id}"><div class="qn">Question ${qi + 1}</div><div class="prompt">${q.prompt}</div>`;
  if (q.type === 'check' || q.type === 'mc') {
    const multi = q.type === 'check'; const val = a.val != null ? a.val : (multi ? [] : null);
    q.options.forEach((o, k) => { const sel = multi ? val.includes(k) : val === k;
      h += `<label class="opt ${sel ? 'sel' : ''}"><input type="${multi ? 'checkbox' : 'radio'}" name="${q.id}" value="${k}" ${sel ? 'checked' : ''} ${a.ok ? 'disabled' : ''}> <span>${esc(o)}</span></label>`; });
    if (!q.record) {
      if (!a.ok) h += `<button class="btn" data-checkq="${q.id}">Check my answer</button>`;
      if (a.ok) h += `<div class="fb ok">✓ Correct. Well reasoned, examiner.</div>`;
      else if (a.tries) h += `<div class="fb no">Not quite yet. Hint: ${esc(q.hint)}</div>`;
    } else if (a.val != null) h += `<div class="fb ok">✓ Recorded. Now explain your choice below.</div>`;
  } else if (q.type === 'num') {
    h += `<div class="row"><input type="number" step="0.1" id="num_${q.id}" value="${a.val != null ? esc(a.val) : ''}" ${a.ok ? 'disabled' : ''} style="width:120px"> <span>${esc(q.unit)}</span>${a.ok || a.tries >= 3 ? '' : `<button class="btn" data-checkq="${q.id}">Check</button>`}</div>`;
    if (a.ok) h += `<div class="fb ok">✓ Correct: about 14 hours.</div>`;
    else if (a.tries >= 3) h += `<div class="fb no">Hint: ${esc(q.hint)} You can move on, and fix your thinking in your written answers.</div>`;
    else if (a.tries) h += `<div class="fb no">Not quite. Hint: ${esc(q.hint)}</div>`;
  } else if (q.type === 'write') {
    h += `<div class="chiplabel">Sentence starters (click to add)</div><div class="chips">${q.starters.map(t => `<button class="chip starter" data-ins="${esc(t)}" data-target="${q.id}">${esc(t)}</button>`).join('')}</div>`;
    h += `<div class="chiplabel">Word bank</div><div class="chips">${q.words.map(t => `<button class="chip word" data-ins="${esc(t)}" data-target="${q.id}">${esc(t)}</button>`).join('')}</div>`;
    h += `<textarea id="ta_${q.id}" data-write="${q.id}" spellcheck="true" placeholder="Write your answer here in complete sentences.">${esc(a.val || '')}</textarea>`;
    const n = words(a.val);
    h += `<div class="wc" id="wc_${q.id}">${n} words${n < q.minWords ? ` (write at least ${q.minWords})` : ' ✓'}</div>`;
  }
  return h + `</div>`;
}
function checkQ(s, q) {
  const st = ST(s.id); const a = st.ans[q.id] || (st.ans[q.id] = { tries: 0 }); a.tries = a.tries || 0;
  if (q.type === 'num') { const v = parseFloat($('#num_' + q.id).value); if (isNaN(v)) return; a.val = v; a.tries++; a.ok = v >= q.min && v <= q.max; }
  else {
    const box = document.querySelector(`[data-q="${q.id}"]`);
    const checked = [...box.querySelectorAll('input:checked')].map(x => +x.value); if (!checked.length) return;
    a.tries++;
    if (q.type === 'check') { a.val = checked; a.ok = checked.length === q.correct.length && q.correct.every(c => checked.includes(c)); }
    else { a.val = checked[0]; a.ok = checked[0] === q.correct; }
  }
  if (a.first == null) a.first = !!a.ok;
  save(); renderNotebook(); renderTop();
}

/* -------------------------------------------------------------- findings */
function examineItem(id) {
  const s = stationOf(state.cur); const it = (s.items || []).find(x => x.id === id); if (!it) return;
  const view = it.view || s.view;
  if (view !== state.views[CHAPTERS[state.cur].id]) setView(view);
  const sit = stage.items.find(x => x.id === id); if (sit) stage.focusItem(sit);
  showFinding(it);
}
function showFinding(it) {
  const st = ST(stationOf(state.cur).id); const already = st.found.includes(it.id); openFinding = it.id;
  const f = $('#findcard');
  f.innerHTML = `<button class="x" data-closefind aria-label="Close">×</button><div class="tag">${esc(it.sys || '')}</div><h3>${esc(it.title)}</h3><div class="ftext">${it.text}</div>
    <div class="row end"><button class="btn ${already ? 'ghost' : 'red'}" data-writefind="${it.id}">${already ? 'Close' : '✒ Write it in my notebook'}</button></div>`;
  f.classList.remove('hidden'); f.classList.remove('pop'); void f.offsetWidth; f.classList.add('pop');
}
function closeFinding() { openFinding = null; $('#findcard').classList.add('hidden'); }
function writeFinding(id) {
  const s = stationOf(state.cur), st = ST(s.id); const it = s.items.find(x => x.id === id);
  if (!st.found.includes(id)) { st.found.push(id); addEv(it.sys, it.ev); const sit = stage.items.find(x => x.id === id); if (sit) sit.found = true; stage.dirty = true; flashEv(); }
  closeFinding(); save(); renderNotebook(); renderTop(); renderDrawers();
}
function flashEv() { const b = $('#evbtn'); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); }

/* ------------------------------------------------------------------ tools */
async function runTool(id) {
  if (busy) return;
  const s = stationOf(state.cur), st = ST(s.id); const t = s.tools.find(x => x.id === id); if (!t) return;
  if (t.needs && !st.tools.includes(t.needs)) return;
  busy = true; renderNotebook(); closeFinding();
  try {
    if (t.view && state.views[CHAPTERS[state.cur].id] !== t.view) setView(t.view);
    const [name, a1, a2] = (t.run || '').split(':');
    if (name && sets.actions[name]) await sets.actions[name](a1, a2);
    if (name === 'openBody') setView('body');
  } catch (e) { console.error(e); }
  busy = false;
  if (!st.tools.includes(t.id)) { st.tools.push(t.id); if (t.ev) { addEv(t.sys, t.ev); flashEv(); } }
  save(); renderNotebook(); renderTop(); renderDrawers();
}

/* ---------------------------------------------------------- organ match */
function pickOrgan(organ) { selOrgan = organ; stage.mode = organ ? 'organ' : 'examine'; renderNotebook(); if (organ) { const m = $('#orgmsg'); if (m) m.textContent = 'Now click that organ inside Santa.'; } }
function clickOrgan(keys) {
  const s = stationOf(state.cur), st = ST(s.id); const msg = $('#orgmsg');
  if (!selOrgan) return;
  if (!Array.isArray(keys)) keys = keys ? [keys] : [];
  const key = keys[0] || null;
  if (keys.includes(selOrgan)) {
    st.matched.push(selOrgan); const m = s.matches.find(x => x.organ === selOrgan); addEv(m.sys + ' system', `${m.name}: ${m.job}.`); flashEv();
    selOrgan = null; stage.mode = 'examine'; save(); renderNotebook(); renderTop(); renderDrawers();
  } else if (msg) msg.innerHTML = `<span class="warn">${key ? 'Not that one.' : 'That was not an organ.'} Look at its shape and where it sits in the body, and try again.</span>`;
}

/* ----------------------------------------------------------- microscope */
const slideCache = new Map();
let micro = { zoom: 1, x: 0.5, y: 0.5 };
function drawMicro() {
  const s = stationOf(state.cur); const cv = $('#eyepiece'); const host = $('#micro');
  if (!s.slides) return;
  const id = curSlide || null;
  const size = Math.max(200, Math.min(host.clientWidth - 40, host.clientHeight - 110));
  cv.width = cv.height = size * Math.min(window.devicePixelRatio || 1, 2); cv.style.width = cv.style.height = size + 'px';
  const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
  $('#micro .mcap').textContent = id ? `${s.slides.find(q => q.id === id).name}  ·  magnified ${Math.round(100 * micro.zoom)}×` : 'Choose a slide from the slide box in your notebook.';
  if (!id) { x.fillStyle = '#f4f1ea'; x.beginPath(); x.arc(cv.width / 2, cv.height / 2, cv.width / 2, 0, 7); x.fill(); return; }
  if (!slideCache.has(id)) { const c = document.createElement('canvas'); c.width = c.height = 1400; drawSlide(c, id); slideCache.set(id, c); }
  const src = slideCache.get(id); const view = src.width / (1.0 * micro.zoom) * 0.62;
  const cx = micro.x * src.width, cy = micro.y * src.height;
  x.save(); x.beginPath(); x.arc(cv.width / 2, cv.height / 2, cv.width / 2, 0, 7); x.clip();
  x.imageSmoothingQuality = 'high'; x.drawImage(src, cx - view / 2, cy - view / 2, view, view, 0, 0, cv.width, cv.height);
  const g = x.createRadialGradient(cv.width / 2, cv.height / 2, cv.width * 0.36, cv.width / 2, cv.height / 2, cv.width / 2);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,6,4,0.55)'); x.fillStyle = g; x.fillRect(0, 0, cv.width, cv.height); x.restore();
}
function bindMicro() {
  const cv = $('#eyepiece'); let d = null;
  cv.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, mx: micro.x, my: micro.y }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!d) return; const k = 0.62 / micro.zoom / cv.clientWidth;
    micro.x = Math.min(0.8, Math.max(0.2, d.mx - (e.clientX - d.x) * k)); micro.y = Math.min(0.8, Math.max(0.2, d.my - (e.clientY - d.y) * k)); drawMicro(); });
  cv.addEventListener('pointerup', () => { d = null; });
  $('#zoom').addEventListener('input', e => { micro.zoom = +e.target.value; drawMicro(); });
  cv.addEventListener('wheel', e => { e.preventDefault(); micro.zoom = Math.min(4, Math.max(1, micro.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); $('#zoom').value = micro.zoom; drawMicro(); }, { passive: false });
}

/* --------------------------------------------------------- evidence board */
function renderBoard() {
  const groups = {}; state.ev.forEach(e => (groups[e.sys] = groups[e.sys] || []).push(e.text));
  let h = `<div class="boardtitle">The Evidence Board</div><div class="boardgrid">`;
  Object.keys(groups).forEach((g, gi) => {
    h += `<div class="bcol"><div class="bhead">${esc(g)}</div>${groups[g].map((t, k) => `<div class="bcard" style="--r:${((gi * 7 + k * 13) % 9 - 4) * 0.5}deg"><span class="pin"></span>${esc(t)}</div>`).join('')}</div>`; });
  $('#board').innerHTML = h + `</div>`;
}

/* --------------------------------------------------------------- drawers */
function renderDrawers() {
  let h = `<button class="x" data-close-drawer aria-label="Close">×</button><h3>Evidence Log</h3>`;
  if (!state.ev.length) h += `<p class="small">Nothing yet. Examine the body and write your findings in your notebook.</p>`;
  const groups = {}; state.ev.forEach(e => (groups[e.sys] = groups[e.sys] || []).push(e.text));
  Object.keys(groups).forEach(g => { h += `<div class="evsys">${esc(g)}</div>` + groups[g].map(t => `<div class="ev">${esc(t)}</div>`).join(''); });
  $('#evdrawer').innerHTML = h;
  let n = `<button class="x" data-close-drawer aria-label="Close">×</button><h3>Letters and Notes</h3>`;
  if (!state.notes.length) n += `<p class="small">No letters yet.</p>`;
  state.notes.forEach(ci => { const c = CHAPTERS[ci]; if (c.pages[0].telegram) n += `<div class="telegram mini">${c.pages[0].telegram}</div>`; if (c.note) n += letterHTML(c.note, true); });
  $('#notedrawer').innerHTML = n;
}
function letterHTML(note, mini) {
  return `<div class="letter ${mini ? 'mini' : ''}"><div class="lhead">${esc(note.when)}</div><div class="lbody">${note.html}</div><div class="lsign">— ${esc(note.from)}</div></div>`;
}

/* ------------------------------------------------------------- story book */
let story = null;
function openStory(i) {
  const c = CHAPTERS[i]; const pages = c.pages.map(p => ({ kind: 'page', p }));
  if (c.note) pages.push({ kind: 'note' });
  story = { i, k: 0, pages }; drawStory(); $('#story').classList.remove('hidden');
  if ((c.note || c.pages[0].telegram) && !state.notes.includes(i)) { state.notes.push(i); save(); renderTop(); renderDrawers(); }
}
function drawStory() {
  const c = CHAPTERS[story.i]; const pg = story.pages[story.k]; const last = story.k === story.pages.length - 1;
  let body = '';
  if (pg.kind === 'page') { body = pg.p.html; if (pg.p.telegram) body += `<div class="telegram"><div class="tghead">NORTH POLE TELEGRAPH CO.</div>${pg.p.telegram}</div>`; }
  else body = `<p class="arrive">A letter has arrived for you.</p>` + letterHTML(c.note);
  $('#story .page').innerHTML = `<div class="chap">${chapLabel(story.i)}</div><h1>${esc(c.title)}</h1><div class="pbody">${body}</div>
    <div class="pnav">${story.k > 0 ? `<button class="btn ghost" data-spage="-1">← Back</button>` : '<span></span>'}
    <span class="pnum">${story.k + 1} / ${story.pages.length}</span>
    <button class="btn red" data-spage="1">${last ? (story.i === 0 ? 'Begin the case' : 'Begin') : 'Turn the page →'}</button></div>`;
}
function stepStory(d) {
  story.k += d;
  if (story.k >= story.pages.length) { state.seen[CHAPTERS[story.i].id] = true; save(); $('#story').classList.add('hidden'); story = null; return; }
  story.k = Math.max(0, story.k); drawStory();
}

/* ----------------------------------------------------------------- export */
function allRows() {
  const rows = [];
  CHAPTERS.forEach((c, i) => { const s = c.station; s.questions.forEach((q, qi) => { const a = ST(s.id).ans[q.id] || {};
    let resp = '';
    if (q.type === 'write' || q.type === 'num') resp = a.val == null ? '' : String(a.val);
    else if (q.type === 'check') resp = (a.val || []).map(k => q.options[k]).join('; ');
    else resp = a.val != null ? q.options[a.val] : '';
    const auto = (q.type === 'write' || q.record) ? '' : (a.first == null ? '' : (a.first ? 'Yes' : 'No'));
    rows.push({ station: `${chapLabel(i)}: ${c.title}`, num: qi + 1, prompt: strip(q.prompt), resp, first: auto, tries: (q.type === 'write' || q.record) ? '' : (a.tries || 0) }); }); });
  return rows;
}
const mins = () => Math.round(((state.finishedAt || Date.now()) - state.startedAt) / 60000);
function csv() {
  const q = v => `"${String(v).replace(/"/g, '""')}"`; const rows = allRows();
  let out = '\ufeff' + ['Student', 'Period', 'Chapter', 'Question #', 'Question', 'Response', 'Correct on first try', 'Attempts'].map(q).join(',') + '\n';
  rows.forEach(r => { out += [state.name, state.period, r.station, r.num, r.prompt, r.resp, r.first, r.tries].map(q).join(',') + '\n'; });
  const auto = rows.filter(r => r.first !== ''); const ok = auto.filter(r => r.first === 'Yes').length;
  out += [state.name, state.period, 'SUMMARY', '', 'Auto-checked questions correct on first try', `${ok} of ${auto.length}`, '', ''].map(q).join(',') + '\n';
  out += [state.name, state.period, 'SUMMARY', '', 'Evidence collected', state.ev.length, '', ''].map(q).join(',') + '\n';
  out += [state.name, state.period, 'SUMMARY', '', 'Minutes spent', mins(), '', ''].map(q).join(',') + '\n';
  return out;
}
function txt() {
  let t = `CASE NP-1218: THE AUTOPSY OF SANTA CLAUS\nMedical examiner: ${state.name}\nPeriod: ${state.period}\nCompleted: ${new Date(state.finishedAt || Date.now()).toLocaleString()}\nMinutes spent: ${mins()}\n`;
  let last = '';
  allRows().forEach(r => { if (r.station !== last) { t += `\n==== ${r.station} ====\n`; last = r.station; }
    t += `\nQ${r.num}. ${r.prompt}\n> ${r.resp || '(no answer)'}\n`; if (r.first !== '') t += `  (correct on first try: ${r.first})\n`; });
  t += `\n==== EVIDENCE LOG (${state.ev.length} items) ====\n` + state.ev.map(e => `- [${e.sys}] ${e.text}`).join('\n') + '\n';
  return t;
}
const fileBase = () => ('NP1218_Autopsy_' + (state.name || 'student') + '_P' + (state.period || '')).replace(/[^\w\-]+/g, '_');
function download(name, text, type) { const b = new Blob([text], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function openExport() {
  if (!state.finishedAt) state.finishedAt = Date.now();
  state.cur = CHAPTERS.length; save(); renderTop();
  const rows = allRows(); const auto = rows.filter(r => r.first !== ''); const ok = auto.filter(r => r.first === 'Yes').length;
  let h = `<div class="chap">Epilogue</div><h1>Case Closed</h1><div class="pbody">
    <p class="drop">Thank you, Examiner <b>${esc(state.name)}</b>. Because of your careful work, the North Pole knows the truth, and Mrs. Claus can finally rest.</p>
    <div class="stats"><div><b>${state.ev.length}</b>pieces of evidence</div><div><b>${ok}/${auto.length}</b>checked questions right on the first try</div><div><b>${mins()}</b>minutes</div></div>
    <p>Download your work and turn it in the way your teacher asks.</p>
    <div class="row center noprint"><button class="btn red" id="dlcsv">⬇ Download spreadsheet (.csv)</button><button class="btn" id="dltxt">⬇ Download report (.txt)</button>
    <button class="btn ghost" id="copy">Copy all answers</button><button class="btn ghost" id="print">Print or save as PDF</button></div>
    <div id="copymsg" class="small center"></div><h3 class="sec">Your answers</h3>`;
  let last = '';
  rows.forEach(r => { if (r.station !== last) { h += `<div class="evsys">${esc(r.station)}</div>`; last = r.station; }
    h += `<div class="ans"><b>Q${r.num}. ${esc(r.prompt)}</b><div>${esc(r.resp) || '<i>(no answer)</i>'}</div></div>`; });
  h += `</div><div class="pnav noprint"><button class="btn ghost" data-go="${CHAPTERS.length - 1}">← Back to the verdict</button><button class="btn ghost warnbtn" id="reset">Start a new case on this computer</button></div>`;
  $('#export .page').innerHTML = h; $('#export').classList.remove('hidden'); $('#export').scrollTop = 0;
}

/* ----------------------------------------------------------------- events */
function go(i) {
  if (i >= CHAPTERS.length) { if (allDone()) openExport(); return; }
  if (!canVisit(i)) return;
  $('#export').classList.add('hidden'); closeDrawers();
  enterChapter(i); renderNotebook(false);
}
function closeDrawers() { $('#evdrawer').classList.remove('open'); $('#notedrawer').classList.remove('open'); }
function bindEvents() {
  document.addEventListener('click', e => {
    const t = e.target;
    const term = t.closest('.term'); if (term) { term.classList.toggle('show'); return; }
    document.querySelectorAll('.term.show').forEach(x => x.classList.remove('show'));
    const g = t.closest('[data-go]'); if (g) { if (g.disabled || g.classList.contains('locked')) return; go(+g.dataset.go); return; }
    if (t.closest('#evbtn')) { $('#notedrawer').classList.remove('open'); $('#evdrawer').classList.toggle('open'); return; }
    if (t.closest('#notebtn')) { $('#evdrawer').classList.remove('open'); $('#notedrawer').classList.toggle('open'); return; }
    if (t.closest('[data-close-drawer]')) { closeDrawers(); return; }
    if (t.closest('#smooth')) { const low = stage.quality === 'high'; stage.setQuality(low ? 'low' : 'high'); t.closest('#smooth').classList.toggle('on', low); try { localStorage.setItem(KEY + '_q', low ? 'low' : 'high'); } catch (er) { } return; }
    const sp = t.closest('[data-spage]'); if (sp) { stepStory(+sp.dataset.spage); return; }
    if (t.closest('[data-story]')) { openStory(state.cur); return; }
    if (state.cur >= CHAPTERS.length) { exportClicks(t); return; }
    const s = stationOf(state.cur);
    const it = t.closest('[data-item]'); if (it) { examineItem(it.dataset.item); return; }
    const wf = t.closest('[data-writefind]'); if (wf) { writeFinding(wf.dataset.writefind); return; }
    if (t.closest('[data-closefind]')) { closeFinding(); return; }
    const tl = t.closest('[data-tool]'); if (tl) { runTool(tl.dataset.tool); return; }
    const vb = t.closest('[data-view]'); if (vb) { closeFinding(); setView(vb.dataset.view); return; }
    if (t.closest('[data-home]')) { stage.home(); return; }
    const pk = t.closest('[data-pick]'); if (pk) { pickOrgan(selOrgan === pk.dataset.pick ? null : pk.dataset.pick); return; }
    const sl = t.closest('[data-slide]'); if (sl) { const st = ST(s.id); curSlide = sl.dataset.slide; micro = { zoom: 1, x: 0.5, y: 0.5 }; $('#zoom').value = 1;
      if (!st.slides.includes(curSlide)) { st.slides.push(curSlide); addEv('Histology', s.slides.find(x => x.id === curSlide).ev); flashEv(); }
      save(); drawMicro(); renderNotebook(); renderTop(); renderDrawers(); return; }
    const rn = t.closest('[data-run]'); if (rn) { const st = ST(s.id); const sm = s.samples[+rn.dataset.run]; rn.disabled = true; rn.textContent = 'Running…';
      setTimeout(() => { if (!st.runs.includes(sm)) { st.runs.push(sm); const r = s.results[sm];
        addEv('Toxicology', `${sm}: alcohol ${r[0].toLowerCase()}; medicines ${r[1].toLowerCase()}; nerve-message blocker ${/POSITIVE/.test(r[3]) ? 'POSITIVE' : 'not found'}${/%/.test(r[2]) ? '; carbon monoxide normal' : ''}.`); flashEv(); }
        save(); renderNotebook(); renderTop(); renderDrawers(); }, 1100); return; }
    const cq = t.closest('[data-checkq]'); if (cq) { checkQ(s, s.questions.find(q => q.id === cq.dataset.checkq)); return; }
    const ins = t.closest('[data-ins]'); if (ins) { const ta = $('#ta_' + ins.dataset.target); const tv = ins.dataset.ins;
      const s0 = ta.selectionStart, en = ta.selectionEnd, v = ta.value; const pre = v.slice(0, s0); const spc = pre && !/\s$/.test(pre) ? ' ' : '';
      ta.value = pre + spc + tv + ' ' + v.slice(en); const pos = (pre + spc + tv + ' ').length; ta.focus(); ta.setSelectionRange(pos, pos); ta.dispatchEvent(new Event('input', { bubbles: true })); return; }
  });
  document.addEventListener('change', e => {
    const t = e.target; if (state.cur >= CHAPTERS.length) return; const s = stationOf(state.cur);
    const qbox = t.closest('[data-q]'); if (qbox && (t.type === 'radio' || t.type === 'checkbox')) {
      const q = s.questions.find(x => x.id === qbox.dataset.q); const a = ST(s.id).ans[q.id] || (ST(s.id).ans[q.id] = { tries: 0 });
      if (q.record) { a.val = +t.value; save(); renderNotebook(); renderTop(); return; }
      qbox.querySelectorAll('.opt').forEach(o => o.classList.toggle('sel', o.querySelector('input').checked));
    }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'nm' || t.id === 'pd') { state[t.id === 'nm' ? 'name' : 'period'] = t.value; save(); clearTimeout(window._it);
      window._it = setTimeout(() => { const f = document.activeElement && document.activeElement.id; const pos = document.activeElement.selectionStart; renderNotebook(); renderTop(); if (f) { const el = $('#' + f); if (el) { el.focus(); el.setSelectionRange(pos, pos); } } }, 700); return; }
    if (t.dataset.write) { const s = stationOf(state.cur); const q = s.questions.find(x => x.id === t.dataset.write);
      const a = ST(s.id).ans[q.id] || (ST(s.id).ans[q.id] = {}); a.val = t.value; save();
      const n = words(t.value); $('#wc_' + q.id).textContent = `${n} words` + (n < q.minWords ? ` (write at least ${q.minWords})` : ' ✓');
      clearTimeout(window._wt); window._wt = setTimeout(() => { const btn = document.querySelector(`#notebook .btn.red[data-go="${state.cur + 1}"]`); if (btn) btn.disabled = !chapterDone(state.cur); renderTop(); }, 300); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeFinding(); closeDrawers(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('term')) { e.preventDefault(); e.target.classList.toggle('show'); }
  });
  window.addEventListener('resize', () => { if (state.views[CHAPTERS[state.cur]?.id] === 'micro') drawMicro(); });
}
function exportClicks(t) {
  if (t.id === 'dlcsv') download(fileBase() + '.csv', csv(), 'text/csv');
  else if (t.id === 'dltxt') download(fileBase() + '.txt', txt(), 'text/plain');
  else if (t.id === 'print') window.print();
  else if (t.id === 'copy') { const tx = txt(); const done = () => { $('#copymsg').textContent = 'Copied! Paste it into your assignment.'; };
    (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(done).catch(() => { const ta = document.createElement('textarea'); ta.value = tx; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); }); }
  else if (t.id === 'reset') { if (confirm('This erases all of the work saved on this computer. Did you already download your work?')) { localStorage.removeItem(KEY); state = fresh(); $('#export').classList.add('hidden'); location.reload(); } }
}

/* ------------------------------------------------------------------ boot */
async function gunzip(b64) {
  const s = atob(b64); const bin = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bin[i] = s.charCodeAt(i);
  const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
const tick = () => new Promise(r => setTimeout(r, 30));
const setLoad = (msg, k) => { $('#loadmsg').textContent = msg; $('#loadbar i').style.width = Math.round(k * 100) + '%'; };
async function boot() {
  try {
    setLoad('Unpacking the exam room…', 0.1); await tick();
    if (typeof DecompressionStream !== 'undefined') { try { setBake(decode(HEAD, await gunzip(BIN))); } catch (e) { console.warn('bake failed, building live', e); } }
    setLoad('Laying out the instruments…', 0.45); await tick();
    A = buildAll();
    setLoad('Lighting the lamps…', 0.75); await tick();
    let q = 'high'; try { q = localStorage.getItem(KEY + '_q') || 'high'; } catch (e) { }
    stage = new Stage($('#gl-host'), { quality: q }); $('#smooth').classList.toggle('on', q === 'low');
    sets = buildSets(stage, A);
    stage.onItem = id => examineItem(id);
    stage.onMiss = () => {};
    stage.onOrgan = key => clickOrgan(key);
    bindEvents(); bindMicro();
    // warm up every view once so the first visit to each is smooth
    for (const id of ['xray', 'tray', 'cookie', 'room']) { stage.show(id); stage.renderer.compile(stage.views.get(id).scene, stage.cam); }
    setLoad('Ready.', 1); await tick();
    const cur = Math.min(state.cur, CHAPTERS.length - 1);
    enterChapter(cur, { keepView: true }); renderNotebook(false);
    $('#loader').classList.add('gone');
    if (state.cur >= CHAPTERS.length && allDone()) openExport();
    watchSpeed();
    window.__sim = { stage, sets, A, get state() { return state; }, CHAPTERS, go, examineItem, writeFinding, runTool, pickOrgan, clickOrgan, stepStory, openExport, chapterDone, examDone };
  } catch (e) {
    console.error(e); $('#loadmsg').innerHTML = `Something went wrong while setting up the 3D exam room. Try reloading the page.<br><small>${esc(e.message)}</small>`;
  }
}
// If the computer struggles, switch to smooth mode on its own and say so.
function watchSpeed() {
  if (stage.quality !== 'high') return;
  let frames = 0, t0 = 0, slow = 0;
  const f = (t) => { if (!stage.dirty && !stage.tweens.length && !stage.controls.enabled) { requestAnimationFrame(f); return; }
    if (!t0) t0 = t; frames++;
    if (t - t0 > 2000) { const fps = frames * 1000 / (t - t0); frames = 0; t0 = t; if (fps < 22) slow++; else slow = Math.max(0, slow - 1);
      if (slow >= 2) { stage.setQuality('low'); $('#smooth').classList.add('on'); toast('This computer was running the 3D slowly, so I switched on Smooth mode. You can switch it back at the top.'); return; } }
    requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 6500); }

boot();
