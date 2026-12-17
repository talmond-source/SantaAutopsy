/* ---------- Engine ---------- */
const KEY = 'np1218_autopsy_v1';
let state = load();
let animateProbe = false;
function fresh(){ return {name:'',period:'',startedAt:Date.now(),finishedAt:null,cur:0,visited:[0],st:{},ev:[]}; }
function load(){ try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&s.st) return s; }catch(e){} return fresh(); }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} }
function S(id){ return state.st[id] || (state.st[id]={found:[],tools:[],ans:{},matched:[],slides:[],runs:[],done:false}); }
const $ = (q,el=document)=>el.querySelector(q);
const esc = s => String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const strip = h => { const d=document.createElement('div'); d.innerHTML=h; return d.textContent.replace(/\s+/g,' ').trim(); };
const words = t => (t||'').trim().split(/\s+/).filter(Boolean).length;

function addEv(sys, text){ if(!state.ev.some(e=>e.text===text)) state.ev.push({sys,text}); }

/* ----- completion checks ----- */
function examDone(s){
  const st=S(s.id);
  if(s.custom==='intro') return !!(state.name.trim() && state.period.trim());
  if(s.hotspots && st.found.length < s.hotspots.length) return false;
  if(s.tools && s.tools.some(t=>!st.tools.includes(t.id))) return false;
  if(s.custom==='organmap' && st.matched.length < s.matches.length) return false;
  if(s.custom==='histo' && st.slides.length < s.slides.length) return false;
  if(s.custom==='tox' && st.runs.length < s.samples.length) return false;
  return true;
}
function qDone(s,q){
  const a=S(s.id).ans[q.id]; if(!a) return false;
  if(q.type==='write') return words(a.val) >= q.minWords;
  if(q.type==='mc' && q.record) return a.val!=null;
  if(q.type==='num') return a.ok || a.tries>=3;
  return !!a.ok;
}
function stationDone(i){ const s=STATIONS[i]; return examDone(s) && s.questions.every(q=>qDone(s,q)); }
function canVisit(i){ return i===0 || state.visited.includes(i) || stationDone(i-1); }

/* ----- top-level render ----- */
function render(keepScroll){
  const y = window.scrollY;
  renderNav(); renderTop();
  const i = state.cur;
  $('#main').innerHTML = i>=STATIONS.length ? exportHTML() : stationHTML(i);
  afterRender(i);
  if(keepScroll) window.scrollTo(0,y); else window.scrollTo(0,0);
  save();
}
function renderTop(){
  const done = STATIONS.filter((_,i)=>stationDone(i)).length;
  $('#progressbar div').style.width = (100*done/STATIONS.length)+'%';
  $('#evbtn').textContent = `Evidence Log (${state.ev.length})`;
  $('#who').innerHTML = state.name ? `${esc(state.name)}<br><span style="opacity:.7">Period ${esc(state.period)}</span>` : '';
  renderDrawer();
}
function renderNav(){
  let h='<div class="navhead">Autopsy stations</div>';
  STATIONS.forEach((s,i)=>{
    const cls = ['navitem', stationDone(i)?'done':'', state.cur===i?'current':'', canVisit(i)?'':'locked'].join(' ');
    h+=`<button class="${cls}" data-go="${i}"><span class="num">${stationDone(i)?'✓':i}</span>${esc(s.nav)}</button>`;
  });
  const allDone = STATIONS.every((_,i)=>stationDone(i));
  h+=`<div class="navhead" style="margin-top:8px">Finish</div><button class="navitem ${state.cur>=STATIONS.length?'current':''} ${allDone?'':'locked'}" data-go="${STATIONS.length}"><span class="num">⬇</span>Export my work</button>`;
  $('#nav').innerHTML=h;
}
function renderDrawer(){
  let h='<h3>Evidence Log</h3>';
  if(!state.ev.length) h+='<p style="color:var(--muted)">Nothing yet. Examine the body to collect evidence.</p>';
  const groups={}; state.ev.forEach(e=>(groups[e.sys]=groups[e.sys]||[]).push(e.text));
  Object.keys(groups).forEach(g=>{ h+=`<div class="evsys">${esc(g)}</div>`+groups[g].map(t=>`<div class="ev">${esc(t)}</div>`).join(''); });
  $('#drawer').innerHTML=h+'<p><button class="btn ghost" data-close-drawer>Close</button></p>';
}

/* ----- station page ----- */
function stationHTML(i){
  const s=STATIONS[i], st=S(s.id);
  let h=`<div class="card"><div class="kicker">${esc(s.kicker)}</div><h2>${esc(s.title)}</h2>`;
  if(s.briefing) h+=`<div class="brief">${s.briefing.map(b=>`<div><b>${b.h}</b>${b.html}</div>`).join('')}</div>`;
  h+=`</div>`;
  if(s.custom==='intro') h+=introHTML();
  if(s.custom==='organmap') h+=organHTML(s);
  if(s.art) h+=examHTML(s);
  if(s.custom==='histo') h+=histoHTML(s);
  if(s.custom==='tox') h+=toxHTML(s);
  if(s.custom==='final') h+=boardHTML();
  // questions
  h+=`<div class="card"><h3>${s.custom==='intro'?'Before you begin':'Questions'}</h3>`;
  if(!examDone(s)) h+=`<div class="lockmsg">${s.custom==='intro'?'Type your name and class period above to unlock.':'Finish examining everything above to unlock the questions.'}</div>`;
  else s.questions.forEach((q,qi)=>{ h+=qHTML(s,q,qi); });
  h+=`</div>`;
  const done=stationDone(i);
  h+=`<div class="row noprint" style="justify-content:space-between">
    ${i>0?`<button class="btn ghost" data-go="${i-1}">← Back</button>`:'<span></span>'}
    <button class="btn red" data-go="${i+1}" ${done?'':'disabled'}>${i===STATIONS.length-1?'Close the case →':'Next station →'}</button></div>`;
  if(!done && examDone(s)) h+=`<p class="wc" style="text-align:right">Answer every question to move on.</p>`;
  return h;
}

function examHTML(s){
  const st=S(s.id);
  let h=`<div class="exam"><div class="stage"><div class="hint">${esc(s.hint)}</div>${ART[s.art]()}</div><div class="side">`;
  h+=`<div class="card" style="margin:0;padding:12px 14px"><span class="findcount">Findings: ${st.found.length} / ${s.hotspots.length}</span></div>`;
  if(s.tools){
    h+=`<div class="toolbox"><h4>Tools</h4>`;
    s.tools.forEach(t=>{ const used=st.tools.includes(t.id);
      h+=`<button class="tool ${used?'used':''}" data-tool="${t.id}">${used?'✓ ':'🔧 '}${esc(t.label)}</button>`;
      if(used) h+=`<div style="font-size:14px;margin:-2px 0 8px">${t.result}</div>`; });
    h+=`</div>`;
  }
  [...st.found].reverse().forEach(k=>{ const hs=s.hotspots[k]; h+=`<div class="finding"><b>${esc(hs.title)}:</b> ${esc(hs.ev)}</div>`; });
  return h+`</div></div>`;
}

function introHTML(){
  return `<div class="card"><div class="hero">
   <div>
    <div class="casefile"><span class="stamp">CONFIDENTIAL</span>
     <p style="margin-top:0"><b>To:</b> The North Pole’s best ${T('medical examiner','a doctor who investigates deaths to find out why and how a person died')}: <b>YOU</b><br>
     <b>Case:</b> NP-1218<br><b>Name:</b> Santa Claus (also known as Kris Kringle)<br><b>Age:</b> Very, very old</p>
     <p>Santa has died under suspicious circumstances, just one week before his big night. The elves found him slumped over his workshop desk. Mrs. Claus is certain this was no ordinary death. The whole North Pole is counting on you to find out what happened.</p>
     <p><b>At the scene:</b> a plate with two cookies left on it, half a glass of milk, and an unsigned card that reads: <i>“Enjoy these extra-special cookies! From, a Secret Admirer.”</i> All three were bagged as evidence.</p>
     <p style="margin-bottom:0"><b>Your mission:</b> perform a complete ${T('autopsy','a careful exam of a body after death to find out why the person died')}, from the outside of the body to the lab, and report the cause, mechanism, manner and time of death.</p>
    </div>
   </div>
   <div>
    <h3>Witness timeline (from the elves)</h3>
    <div class="timeline">
     <div><b>Dec 15:</b> A tin of homemade cookies arrives at the workshop. No return address.</div>
     <div><b>Dec 15–17:</b> Santa snacks on the cookies every evening.</div>
     <div><b>Dec 16:</b> Santa has a bad stomach ache and skips dinner. “Just too many cookies,” he jokes.</div>
     <div><b>Dec 17, 6 PM:</b> Santa says his hands feel tingly and numb. The elves notice his words sound slurred.</div>
     <div><b>Dec 17, 9 PM:</b> Last seen alive, at his desk eating cookies and milk, short of breath.</div>
     <div><b>Dec 17, 9:30 PM:</b> The elves turn off the workshop heaters for the night, as usual.</div>
     <div><b>Dec 18, 7 AM:</b> Head elf Pepper finds Santa at his desk.</div>
    </div>
    <h3 style="margin-top:16px">Medical examiner sign-in</h3>
    <div class="row"><input type="text" id="nm" placeholder="First and last name" value="${esc(state.name)}" style="flex:1;min-width:180px">
    <input type="text" id="pd" placeholder="Class period" value="${esc(state.period)}" style="width:130px"></div>
   </div>
  </div>
  <p style="margin:14px 0 0;font-size:15px;color:var(--ink2)"><b>Words you will need all day:</b> the ${T('cause of death','the injury or disease that started the chain of events leading to death')}, the ${T('mechanism of death','what went wrong inside the body, step by step, that made the person die')}, and the ${T('manner of death','one of five categories: natural, accident, suicide, homicide or undetermined')}. Hover over or tap any underlined word to see what it means.</p>
  </div>`;
}

function organHTML(s){
  const st=S(s.id);
  let h=`<div class="exam"><div class="stage"><div class="hint">Click a name on the right, then click that organ on the diagram.</div>${ART.organs()}</div><div class="side"><div class="toolbox"><h4>Organ names (${st.matched.length}/${s.matches.length})</h4>`;
  s.matches.forEach(m=>{ const ok=st.matched.includes(m.organ);
    h+= ok ? `<div class="finding" style="border-left-color:var(--green)"><b>✓ ${esc(m.name)}</b> <span style="color:var(--muted)">(${m.sys} system)</span><br>${esc(m.job)}</div>`
           : `<button class="tool ${window._sel===m.organ?'used':''}" data-pick="${m.organ}">${esc(m.name)}</button>`; });
  h+=`<div id="orgmsg" style="font-size:14px;min-height:20px"></div></div></div></div>`;
  return h;
}

function histoHTML(s){
  const st=S(s.id); const cur = window._slide || s.slides[0].id; const sl=s.slides.find(x=>x.id===cur);
  let h=`<div class="exam"><div class="stage" style="background:#0f1720"><div class="hint" style="color:#9fb3c8">Slide: ${esc(sl.name)}  ·  magnified 400×</div>${ART.slide(cur)}</div><div class="side"><div class="toolbox"><h4>Slide box (${st.slides.length}/${s.slides.length} viewed)</h4>`;
  s.slides.forEach(x=>{ h+=`<button class="tool ${st.slides.includes(x.id)?'used':''}" data-slide="${x.id}">${st.slides.includes(x.id)?'✓ ':'🔬 '}${esc(x.name)}</button>`; });
  h+=`</div><div class="finding"><b>${esc(sl.name)}:</b> ${sl.text}</div></div></div>`;
  return h;
}

function toxHTML(s){
  const st=S(s.id);
  let h=`<div class="card"><h3>Lab results</h3><p style="margin-top:0;color:var(--ink2)">Click <b>Run tests</b> for each sample.</p><div style="overflow:auto"><table class="lab"><tr><th>Sample</th>${s.tests.map(t=>`<th>${esc(t)}</th>`).join('')}<th></th></tr>`;
  s.samples.forEach((sm,k)=>{ const ran=st.runs.includes(sm);
    h+=`<tr><td><b>${esc(sm)}</b></td>`;
    s.results[sm].forEach(r=>{ h+= ran ? `<td class="${/POSITIVE/.test(r)?'pos':'neg'}">${esc(r)}</td>` : `<td class="pend">waiting</td>`; });
    h+=`<td>${ran?'✓':`<button class="btn" style="padding:6px 12px;font-size:14px" data-run="${k}">Run tests</button>`}</td></tr>`; });
  h+=`</table></div>`;
  if(st.runs.some(sm=>/POSITIVE/.test(s.results[sm][3]))) h+=`<div class="finding" style="margin-top:10px;border-left-color:var(--red)">${s.compound}</div>`;
  return h+`</div>`;
}

function boardHTML(){
  return `<div class="card"><h3>Evidence board</h3><p style="margin-top:0;color:var(--ink2)">Everything you collected. Use it to write your report.</p><div class="board">${
    state.ev.map(e=>`<div class="bcard"><b>${esc(e.sys)}</b>${esc(e.text)}</div>`).join('')}</div></div>`;
}

/* ----- questions ----- */
function qHTML(s,q,qi){
  const a=S(s.id).ans[q.id]||{};
  let h=`<div class="q" data-q="${q.id}"><div class="qn">Question ${qi+1}</div><div class="prompt">${q.prompt}</div>`;
  if(q.type==='check'||q.type==='mc'){
    const multi=q.type==='check'; const val=a.val!=null?a.val:(multi?[]:null);
    q.options.forEach((o,k)=>{ const sel= multi? val.includes(k) : val===k;
      h+=`<label class="opt ${sel?'sel':''}"><input type="${multi?'checkbox':'radio'}" name="${q.id}" value="${k}" ${sel?'checked':''} ${a.ok?'disabled':''}> <span>${esc(o)}</span></label>`; });
    if(!q.record){
      if(!a.ok) h+=`<button class="btn" data-checkq="${q.id}">Check my answer</button>`;
      if(a.ok) h+=`<div class="fb ok">✓ Correct. Nice work, examiner.</div>`;
      else if(a.tries) h+=`<div class="fb no">Not quite yet. Hint: ${esc(q.hint)}</div>`;
    } else if(a.val!=null) h+=`<div class="fb ok">✓ Recorded. Now explain your choice below.</div>`;
  } else if(q.type==='num'){
    h+=`<div class="row"><input type="number" step="0.1" id="num_${q.id}" value="${a.val!=null?esc(a.val):''}" ${a.ok?'disabled':''} style="width:140px"> <span>${esc(q.unit)}</span>${a.ok||a.tries>=3?'':`<button class="btn" data-checkq="${q.id}">Check</button>`}</div>`;
    if(a.ok) h+=`<div class="fb ok">✓ Correct: about 14 hours.</div>`;
    else if(a.tries>=3) h+=`<div class="fb no">Hint: ${esc(q.hint)} You can move on, and fix your thinking in your written answers.</div>`;
    else if(a.tries) h+=`<div class="fb no">Not quite. Hint: ${esc(q.hint)}</div>`;
  } else if(q.type==='write'){
    h+=`<div class="chiplabel">Sentence starters (click to add)</div><div class="chips">${q.starters.map(t=>`<button class="chip starter" data-ins="${esc(t)}" data-target="${q.id}">${esc(t)}</button>`).join('')}</div>`;
    h+=`<div class="chiplabel">Word bank</div><div class="chips">${q.words.map(t=>`<button class="chip word" data-ins="${esc(t)}" data-target="${q.id}">${esc(t)}</button>`).join('')}</div>`;
    h+=`<textarea id="ta_${q.id}" data-write="${q.id}" spellcheck="true" placeholder="Write your answer here in complete sentences.">${esc(a.val||'')}</textarea>`;
    const n=words(a.val);
    h+=`<div class="wc" id="wc_${q.id}">${n} words${n<q.minWords?` (write at least ${q.minWords})`:' ✓'}</div>`;
  }
  return h+`</div>`;
}

function checkQ(s,q){
  const st=S(s.id); const a=st.ans[q.id]||(st.ans[q.id]={tries:0});
  if(q.type==='num'){
    const v=parseFloat($('#num_'+q.id).value); if(isNaN(v)) return;
    a.val=v; a.tries++; a.ok = v>=q.min && v<=q.max;
  } else {
    const box=document.querySelector(`[data-q="${q.id}"]`);
    const checked=[...box.querySelectorAll('input:checked')].map(x=>+x.value);
    if(!checked.length) return;
    a.tries++;
    if(q.type==='check'){ a.val=checked; a.ok = checked.length===q.correct.length && q.correct.every(c=>checked.includes(c)); }
    else { a.val=checked[0]; a.ok = checked[0]===q.correct; }
  }
  if(a.first==null) a.first=!!a.ok;
  render(true);
}

/* ----- after render: hotspots, animations ----- */
function afterRender(i){
  if(i>=STATIONS.length) return;
  const s=STATIONS[i], st=S(s.id);
  if(s.hotspots){
    const layer=$('.stage .hslayer');
    if(layer) layer.innerHTML = s.hotspots.map((h,k)=>`<g class="hs ${st.found.includes(k)?'found':''}" data-hs="${k}"><circle class="ring" cx="${h.x}" cy="${h.y}" r="${h.r}"/><circle class="dot" cx="${h.x}" cy="${h.y}" r="5"/></g>`).join('');
    st.found.forEach(k=>{ const h=s.hotspots[k]; if(h.onFind) h.onFind(); });
  }
  if(s.id==='digest' && st.tools.includes('probe')){
    const pr=$('#probe'); if(pr) pr.style.opacity=1;
    const orig=[[232,206],[246,212],[260,218],[274,224],[288,230],[302,236]];
    const place=()=>orig.forEach((o,k)=>{ const d=$('#d'+(k+1)); if(d) d.setAttribute('style',`transform:translate(${376+k*10-o[0]}px,${241-o[1]}px);transition:transform 1s cubic-bezier(.5,-.2,.3,1.3) ${k*60}ms`); });
    if(animateProbe){ animateProbe=false; setTimeout(place,350); } else { orig.forEach((o,k)=>{ const d=$('#d'+(k+1)); if(d) d.style.transform=`translate(${376+k*10-o[0]}px,${241-o[1]}px)`; }); }
  }
}

/* ----- modal ----- */
function openHotspot(s,k){
  const h=s.hotspots[k], st=S(s.id), already=st.found.includes(k);
  $('#modal').innerHTML=`<div class="box"><span class="tag">${esc(h.sys)}</span><h3>${esc(h.title)}</h3><div style="font-size:16px">${h.text}</div>
   <div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn" id="mok">${already?'Close':'Add to Evidence Log'}</button></div></div>`;
  $('#modal').classList.remove('hidden');
  $('#mok').onclick=()=>{ $('#modal').classList.add('hidden'); if(!already){ st.found.push(k); addEv(h.sys,h.ev); render(true); } };
}

/* ----- export ----- */
function allRows(){
  const rows=[];
  STATIONS.forEach(s=>{ s.questions.forEach((q,qi)=>{ const a=S(s.id).ans[q.id]||{};
    let resp='';
    if(q.type==='write'||q.type==='num') resp = a.val==null?'':String(a.val);
    else if(q.type==='check') resp=(a.val||[]).map(k=>q.options[k]).join('; ');
    else resp = a.val!=null ? q.options[a.val] : '';
    const auto = (q.type==='write'||q.record) ? '' : (a.first==null?'':(a.first?'Yes':'No'));
    rows.push({station:s.title, qid:q.id, num:qi+1, prompt:strip(q.prompt), resp, first:auto, tries:(q.type==='write'||q.record)?'':(a.tries||0)}); }); });
  return rows;
}
function mins(){ return Math.round(((state.finishedAt||Date.now())-state.startedAt)/60000); }
function csv(){
  const q=v=>`"${String(v).replace(/"/g,'""')}"`;
  const rows=allRows();
  let out='\ufeff'+['Student','Period','Station','Question #','Question','Response','Correct on first try','Attempts'].map(q).join(',')+'\n';
  rows.forEach(r=>{ out+=[state.name,state.period,r.station,r.num,r.prompt,r.resp,r.first,r.tries].map(q).join(',')+'\n'; });
  const auto=rows.filter(r=>r.first!==''); const ok=auto.filter(r=>r.first==='Yes').length;
  out+=[state.name,state.period,'SUMMARY','','Auto-checked questions correct on first try',`${ok} of ${auto.length}`,'',''].map(q).join(',')+'\n';
  out+=[state.name,state.period,'SUMMARY','','Evidence collected',state.ev.length,'',''].map(q).join(',')+'\n';
  out+=[state.name,state.period,'SUMMARY','','Minutes spent',mins(),'',''].map(q).join(',')+'\n';
  return out;
}
function txt(){
  let t=`CASE NP-1218: THE AUTOPSY OF SANTA CLAUS\nMedical examiner: ${state.name}\nPeriod: ${state.period}\nCompleted: ${new Date(state.finishedAt||Date.now()).toLocaleString()}\nMinutes spent: ${mins()}\n`;
  let last='';
  allRows().forEach(r=>{ if(r.station!==last){ t+=`\n==== ${r.station} ====\n`; last=r.station; }
    t+=`\nQ${r.num}. ${r.prompt}\n> ${r.resp||'(no answer)'}\n`; if(r.first!=='') t+=`  (correct on first try: ${r.first})\n`; });
  t+=`\n==== EVIDENCE LOG (${state.ev.length} items) ====\n`+state.ev.map(e=>`- [${e.sys}] ${e.text}`).join('\n')+'\n';
  return t;
}
function fileBase(){ return ('NP1218_Autopsy_'+(state.name||'student')+'_P'+(state.period||'')).replace(/[^\w\-]+/g,'_'); }
function download(name,text,type){ const b=new Blob([text],{type}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500); }

function exportHTML(){
  if(!state.finishedAt){ state.finishedAt=Date.now(); }
  const rows=allRows(); const auto=rows.filter(r=>r.first!==''); const ok=auto.filter(r=>r.first==='Yes').length;
  let h=`<div class="card" style="text-align:center"><div class="kicker">Case closed</div><h2 style="font-size:28px">Case NP-1218 report complete</h2>
   <p style="font-size:17px">Thank you, Examiner <b>${esc(state.name)}</b>. The North Pole has its answers.</p>
   <div class="row" style="justify-content:center;gap:24px;margin:10px 0 6px;font-size:15px">
    <div><b style="font-size:26px;color:var(--navy)">${state.ev.length}</b><br>pieces of evidence</div>
    <div><b style="font-size:26px;color:var(--navy)">${ok}/${auto.length}</b><br>checked questions right on first try</div>
    <div><b style="font-size:26px;color:var(--navy)">${mins()}</b><br>minutes</div></div>
   <p style="color:var(--ink2)">Download your work and turn it in the way your teacher asks.</p>
   <div class="row noprint" style="justify-content:center">
    <button class="btn red" id="dlcsv">⬇ Download spreadsheet (.csv)</button>
    <button class="btn" id="dltxt">⬇ Download report (.txt)</button>
    <button class="btn ghost" id="copy">Copy all answers</button>
    <button class="btn ghost" onclick="window.print()">Print / Save as PDF</button></div>
   <div id="copymsg" style="font-size:14px;color:var(--green);min-height:20px;margin-top:6px"></div></div>`;
  h+=`<div class="card"><h3>Your answers</h3>`; let last='';
  rows.forEach(r=>{ if(r.station!==last){ h+=`<div class="evsys" style="margin-top:16px">${esc(r.station)}</div>`; last=r.station; }
    h+=`<div style="margin:6px 0 10px"><b>Q${r.num}. ${esc(r.prompt)}</b><div style="white-space:pre-wrap;background:#f6f9fc;border-radius:8px;padding:8px 10px;margin-top:4px">${esc(r.resp)||'<i>(no answer)</i>'}</div></div>`; });
  h+=`</div><div class="row noprint" style="justify-content:space-between"><button class="btn ghost" data-go="${STATIONS.length-1}">← Back to the report</button><button class="btn ghost" id="reset" style="color:var(--red)">Start a new case on this computer</button></div>`;
  return h;
}

/* ----- events ----- */
document.addEventListener('click', e=>{
  const t=e.target;
  const term=t.closest('.term'); if(term){ term.classList.toggle('show'); return; }
  document.querySelectorAll('.term.show').forEach(x=>x.classList.remove('show'));
  const go=t.closest('[data-go]'); if(go){ const i=+go.dataset.go; if(go.disabled||go.classList.contains('locked')) return;
    if(i>=STATIONS.length && !STATIONS.every((_,k)=>stationDone(k))) return;
    if(i<STATIONS.length && !canVisit(i)) return;
    state.cur=i; if(!state.visited.includes(i)) state.visited.push(i); $('#drawer').classList.remove('open'); render(); return; }
  if(t.closest('#evbtn')){ $('#drawer').classList.toggle('open'); return; }
  if(t.closest('[data-close-drawer]')){ $('#drawer').classList.remove('open'); return; }
  const s=STATIONS[state.cur];
  const hs=t.closest('[data-hs]'); if(hs){ openHotspot(s,+hs.dataset.hs); return; }
  const tool=t.closest('[data-tool]'); if(tool){ const st=S(s.id); const td=s.tools.find(x=>x.id===tool.dataset.tool);
    if(!st.tools.includes(td.id)){ st.tools.push(td.id); addEv(td.sys,td.ev); if(td.anim==='probe') animateProbe=true; render(true); } return; }
  const cq=t.closest('[data-checkq]'); if(cq){ checkQ(s, s.questions.find(q=>q.id===cq.dataset.checkq)); return; }
  const ins=t.closest('[data-ins]'); if(ins){ const ta=$('#ta_'+ins.dataset.target); const txtv=ins.dataset.ins;
    const st0=ta.selectionStart, en=ta.selectionEnd, v=ta.value; const pre=v.slice(0,st0); const sp = pre && !/\s$/.test(pre) ? ' ' : '';
    ta.value = pre+sp+txtv+' '+v.slice(en); const pos=(pre+sp+txtv+' ').length; ta.focus(); ta.setSelectionRange(pos,pos); ta.dispatchEvent(new Event('input',{bubbles:true})); return; }
  const pick=t.closest('[data-pick]'); if(pick){ window._sel=pick.dataset.pick; render(true); return; }
  const org=t.closest('.organ'); if(org && s.custom==='organmap'){ const st=S(s.id); const msg=$('#orgmsg');
    if(!window._sel){ msg.textContent='First click an organ name on the right.'; return; }
    if(org.dataset.organ===window._sel){ st.matched.push(window._sel); const m=s.matches.find(x=>x.organ===window._sel); addEv(m.sys+' system', `${m.name}: ${m.job}.`); window._sel=null; render(true); }
    else { msg.innerHTML='<span style="color:var(--warn)">Not that one. Look at the shape and where it sits in the body, and try again.</span>'; }
    return; }
  const sl=t.closest('[data-slide]'); if(sl){ const st=S(s.id); const id=sl.dataset.slide; window._slide=id;
    if(!st.slides.includes(id)){ st.slides.push(id); addEv('Histology', s.slides.find(x=>x.id===id).ev); } render(true); return; }
  const run=t.closest('[data-run]'); if(run){ const st=S(s.id); const sm=s.samples[+run.dataset.run];
    run.disabled=true; run.textContent='Running…';
    setTimeout(()=>{ if(!st.runs.includes(sm)){ st.runs.push(sm); const r=s.results[sm];
      addEv('Toxicology', `${sm}: alcohol ${r[0].toLowerCase()}; medicines ${r[1].toLowerCase()}; nerve-message blocker ${/POSITIVE/.test(r[3])?'POSITIVE':'not found'}${/%/.test(r[2])?'; carbon monoxide normal':''}.`); }
      render(true); }, 1100); return; }
  if(t.id==='dlcsv'){ download(fileBase()+'.csv', csv(), 'text/csv'); return; }
  if(t.id==='dltxt'){ download(fileBase()+'.txt', txt(), 'text/plain'); return; }
  if(t.id==='copy'){ const tx=txt(); (navigator.clipboard?navigator.clipboard.writeText(tx):Promise.reject()).then(()=>{$('#copymsg').textContent='Copied! Paste it into your assignment.';}).catch(()=>{ const ta=document.createElement('textarea'); ta.value=tx; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); $('#copymsg').textContent='Copied! Paste it into your assignment.'; }); return; }
  if(t.id==='reset'){ if(confirm('This erases all of the work saved on this computer. Did you already download your work?')){ localStorage.removeItem(KEY); state=fresh(); render(); } return; }
});
document.addEventListener('change', e=>{
  const t=e.target; const s=STATIONS[state.cur]; if(!s) return;
  const qbox=t.closest('[data-q]'); if(qbox && (t.type==='radio'||t.type==='checkbox')){
    const q=s.questions.find(x=>x.id===qbox.dataset.q); const a=S(s.id).ans[q.id]||(S(s.id).ans[q.id]={tries:0});
    if(q.record){ a.val=+t.value; render(true); return; }
    qbox.querySelectorAll('.opt').forEach(o=>o.classList.toggle('sel', o.querySelector('input').checked));
  }
});
document.addEventListener('input', e=>{
  const t=e.target;
  if(t.id==='nm'||t.id==='pd'){ state[t.id==='nm'?'name':'period']=t.value; save(); clearTimeout(window._it); window._it=setTimeout(()=>{ const f=document.activeElement&&document.activeElement.id; const pos=document.activeElement.selectionStart; render(true); if(f){ const el=$('#'+f); el.focus(); el.setSelectionRange(pos,pos);} },700); return; }
  if(t.dataset.write){ const s=STATIONS[state.cur]; const q=s.questions.find(x=>x.id===t.dataset.write);
    const a=S(s.id).ans[q.id]||(S(s.id).ans[q.id]={}); a.val=t.value; save();
    const n=words(t.value); $('#wc_'+q.id).textContent = `${n} words`+(n<q.minWords?` (write at least ${q.minWords})`:' ✓');
    const wasDone=stationDone(state.cur); clearTimeout(window._wt); window._wt=setTimeout(()=>{ const btn=document.querySelector(`#main .btn.red[data-go="${state.cur+1}"]`); if(btn) btn.disabled=!stationDone(state.cur); renderNav(); renderTop(); },300);
  }
});
document.addEventListener('keydown', e=>{ if(e.key==='Escape') $('#modal').classList.add('hidden');
  if((e.key==='Enter'||e.key===' ') && e.target.classList && e.target.classList.contains('term')){ e.preventDefault(); e.target.classList.toggle('show'); } });
$('#modal').addEventListener('click', e=>{ if(e.target.id==='modal') $('#modal').classList.add('hidden'); });

/* reset interactive state that shouldn't persist */
window._sel=null; window._slide=null;
render();
