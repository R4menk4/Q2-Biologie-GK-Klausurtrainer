"use strict";
const main=document.querySelector("main");
const storeKey="bio-gk-q2-oekologie-klausur-v1";
function storageNotice(show){
 const message=document.getElementById("storage-notice");
 message.hidden=!show;
 document.querySelector("footer").hidden=show;
}
function readProgress(){
 const raw=localStorage.getItem(storeKey);
 if(!raw)return {};
 try{return JSON.parse(raw)||{};}catch{return {};}
}
let saved={};
try{saved=readProgress();}catch{storageNotice(true);}
const state={work:saved.work||{},cases:saved.cases||{},ratings:saved.ratings||{}};
let previous=JSON.stringify(state);
// Apply this tab's edits to the latest answers. Other tabs can have their own drafts.
function mergeEdits(before,after,current){
 if(JSON.stringify(before)===JSON.stringify(after))return current;
 if(!after||typeof after!=="object"||Array.isArray(after))return after;
 const merged={...current};
 for(const key of Object.keys(before||{}))if(!Object.hasOwn(after,key))delete merged[key];
 for(const [key,value] of Object.entries(after)){
  const updated=mergeEdits(before?.[key],value,current?.[key]);
  if(updated!==undefined)merged[key]=updated;
 }
 return merged;
}
function save(){
 try{
  const latest=readProgress(),snapshot=JSON.stringify(state);
  const output=previous===JSON.stringify(latest)?snapshot:JSON.stringify(mergeEdits(JSON.parse(previous),state,latest));
  localStorage.setItem(storeKey,output);
  previous=snapshot;storageNotice(false);
 }catch{storageNotice(true);}
}
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const link=(route,title,cls="button")=>'<a class="'+cls+'" href="#'+route+'">'+esc(title)+'</a>';
const routeFor=(t,i)=>"thema/"+t.id+"/"+(i+1);
const record=(t,i)=>state.work["kompetenz/"+t.entries[i][0]]||={};
const done=(t,i)=>!!record(t,i).done;
const count=t=>t.tasks.filter((q,i)=>done(t,i)).length;
const next=t=>Math.max(0,t.tasks.findIndex((q,i)=>!done(t,i)));

const text=(id,content,locked=false)=>'<textarea id="'+id+'" '+(locked?'readonly':'')+'>'+esc(content)+'</textarea>';
const btn=(id,label,primary=false)=>'<button type="button" id="'+id+'" class="'+(primary?'primary':'')+'">'+esc(label)+'</button>';
const el=id=>document.getElementById(id);
const bind=(id,fn)=>el(id)?.addEventListener("click",fn);
function practiceLink(part){
 const match=competencies.find(c=>c[4]===part.id);
 if(match)return link("thema/"+match[1]+"/"+match[2],"Passende Übung");
 const topic=topics.find(t=>t.id===part.topic);
 return link(routeFor(topic,Math.max(0,(part.practice||1)-1)),"Passende Übung");
}
const progress=(n,total)=>'<div aria-hidden="true" class="progress"><span style="width:'+100*n/total+'%"></span></div>';
const habitatImages={
 beziehungen:["grundel","Grundel und Knallkrebs am gemeinsamen Bau"],
 population:["bohnenbeet","Marienkäfer neben einer Kolonie schwarzer Blattläuse am Bohnentrieb"],
 netz:["wiesenbewohner","Feldmaus zwischen Halmen und ein Grashüpfer auf einem Grasblatt"],
 abbau:["laubstreu","Eine Assel im Herbstlaub neben Pilzen an einem morschen Zweig"],
 energie:["wiese","Ein Turmfalke über einer Wiese"],
 kohlenstoff:["baum","Ein Baum als Kohlenstoffspeicher"],
 apfel:["ameise-am-apfel","Eine Ameise bei grünen Blattläusen an einem Apfeltrieb"]
};
const caseHabitats={apfel:"apfel",beet:"population",wiese:"netz",laub:"abbau"};
function habitatImage(key,layout){
 const art=habitatImages[key];
 if(!art)return "";
 const alt=layout==="card"?"":art[1];
 return '<img class="motif motif-'+layout+'" src="bilder/'+art[0]+'.webp" alt="'+esc(alt)+'" decoding="async" '+(layout==="card"?'loading="lazy"':'')+'>';
}
function dashboard(){
 const core=topics,total=core.reduce((n,t)=>n+t.tasks.length,0),completed=core.reduce((n,t)=>n+count(t),0);
 const current=core.find(t=>count(t)<t.tasks.length);
 main.innerHTML='<section class="hero"><div class="hero-copy"><h1>Klausurtraining<br>Ökologie</h1><p>Wer frisst wen auf der Wiese? Verfolge, wie Nahrung, Energie und Kohlenstoff durch ein Netz gelangen und wie sich die Bestände verändern.</p>'+link(current?routeFor(current,next(current)):"klausur",completed===0?"Mit dem Lernweg beginnen":current?"Lernweg fortsetzen":"Zum Klausurtraining")+'</div><figure><img src="bilder/wiese.webp" alt="Ein Turmfalke im Suchflug über der Wiese"></figure></section>'+
 '<div class="actions"><a class="button" href="#kompetenzen">Meine Selbst-Checkliste öffnen</a></div><div class="section-head"><h2>Dein Lernweg</h2><span class="muted">'+completed+' von '+total+' Aufgaben im Kernstoff bearbeitet</span></div>'+progress(completed,total)+
 '<div class="cards">'+topics.map(t=>'<a class="card" href="#'+routeFor(t,next(t))+'">'+habitatImage(t.id,"card")+'<h3>'+esc(t.name)+'</h3><p>'+esc(t.desc)+'</p><span class="end">'+count(t)+' / '+t.tasks.length+' bearbeitet →</span></a>').join("")+'</div>';
}
function exerciseHabitat(id){
 if(id==="population"||id==="abbau"||id==="energie"||id==="kohlenstoff")return habitatImage(id,"rail");
 return "";
}
// Keep a learner's display order stable while retaining the original answer IDs.
const answerSeed=(()=>{
 try{
  const key=storeKey+"/antwortreihenfolge";
  const saved=localStorage.getItem(key);
  if(saved)return saved;
  const seed=Math.random().toString(36).slice(2);
  localStorage.setItem(key,seed);
  return seed;
 }catch{return "offline";}
})();
function answerOrder(items,key,solutionRank){
 const order=items.map((_,i)=>i);
 let seed=2166136261;
 for(const ch of answerSeed+"/"+key)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
 for(let i=order.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const j=Math.floor((seed/4294967296)*(i+1));
  [order[i],order[j]]=[order[j],order[i]];
 }
 // Ignore distractors when checking if a matching deck still gives away the sequence.
 if(solutionRank){
  const ranked=order.filter(i=>solutionRank(i)>=0);
  if(ranked.length>1&&solutionRank(ranked[0])<solutionRank(ranked.at(-1))&&ranked.every((v,k)=>!k||solutionRank(ranked[k-1])<=solutionRank(v))){
   const a=order.indexOf(ranked[0]),b=order.indexOf(ranked.at(-1));
   [order[a],order[b]]=[order[b],order[a]];
  }
 }
 return order;
}
function drawExercise(t,i,focus=false){
 const q=t.tasks[i],a=record(t,i),key=routeFor(t,i);
 const answers=q.type==="match"?[...new Set(q.pairs.map(p=>p[1]))]:[];
 const opts=answerOrder(answers,key,j=>j).map(j=>answers[j]);
 let fields=q.type==="network"?networkFields(q,a):"";
 if(q.type==="choice")fields='<fieldset><legend>Wähle eine Antwort.</legend>'+answerOrder(q.options,key).map(k=>'<label class="option"><input name="answer" type="radio" value="'+k+'" '+(a.pick===k?'checked':'')+'>'+esc(q.options[k])+'</label>').join("")+'</fieldset>';
 if(q.type==="match")fields=q.pairs.map(([label],k)=>'<label class="input-row">'+esc(label)+'<select data-pair="'+k+'"><option value="">Bitte zuordnen</option>'+opts.map(s=>'<option '+(a.pairs?.[k]===s?'selected':'')+'>'+esc(s)+'</option>').join("")+'</select></label>').join("");
 if(q.type==="number")fields='<label class="input-row">Dein Ergebnis in '+q.unit+'<input type="text" inputmode="text" id="number" value="'+esc(a.value)+'"></label>';
 if(q.type==="written")fields='<label class="input-row">Dein Lösungsweg'+text("draft",a.value)+'</label><label><input id="paper" type="checkbox" '+(a.paper?'checked':'')+'> Auf Papier bearbeitet</label>';
 const feedback=()=>{if(!a.status)return "";
   if(a.status==="missing")return '<div class="feedback bad">Bearbeite zuerst die Aufgabe oder bestätige bei einer Schreibaufgabe die Papierbearbeitung.</div>';
   if(a.status==="wrong"){const missed=q.type==="match"?q.pairs.filter((p,k)=>a.pairs[k]!==p[1]).map(p=>p[0]):[];
     return '<div class="feedback bad"><strong>Prüfe deinen Ansatz.</strong><p>'+esc(q.explainOption?.[a.pick]||q.hint)+'</p>'+(missed.length?'<p>Prüfe diese Zuordnungen: '+missed.map(esc).join(" · ")+'</p>':'')+'</div>';}
   if(q.type==="written")return '<div class="feedback"><h3>Musterlösung zum Abgleich</h3><ul>'+q.criteria.map(s=>'<li>'+esc(s)+'</li>').join("")+'</ul>'+btn("review",a.done?"Erneut üben":"Eigenen Lösungsweg verglichen")+'</div>';
   return '<div class="feedback"><strong>Richtig.</strong><p>'+esc(q.why)+'</p></div>';};
 main.innerHTML=link("lernweg","← Lernweg","toplink")+'<h1>'+t.name+'</h1><p class="lede">'+t.desc+'</p><div class="tasks" aria-label="Aufgaben">'+t.tasks.map((_,k)=>'<a class="button '+(done(t,k)?'done':'')+'" aria-label="Aufgabe '+(k+1)+(done(t,k)?', bearbeitet':'')+'" '+(i===k?'aria-current="step"':'')+' href="#'+routeFor(t,k)+'">'+(k+1)+'</a>').join("")+'</div>'+
 '<div class="workspace"><section class="panel"><p class="eyebrow">'+t.group+' · Aufgabe '+(i+1)+' von '+t.tasks.length+'</p><h2>'+esc(q.title)+'</h2><p>'+esc(q.ask)+'</p>'+exerciseMaterial(t,i)+fields+'<div class="actions">'+btn("check",q.type==="written"?"Mit Musterlösung vergleichen":"Antwort prüfen",true)+btn("hint",a.hint?"Tipp schließen":"Tipp")+'</div><p class="hint" id="hint-text" '+(a.hint?'':'hidden')+'>'+esc(q.hint)+'</p><div id="feedback" aria-live="polite">'+feedback()+'</div>'+'<div class="actions">'+(i+1<t.tasks.length?link(routeFor(t,i+1),"Nächste Aufgabe →"):link("lernweg","Zur Themenwahl"))+'</div></section>'+
 '<aside class="panel rail">'+exerciseHabitat(t.id)+'<h3>Transfer in die Klausur</h3><p>Wende diese Kompetenz auf das Fallmaterial an.</p><div class="actions">'+examLink(t.entries[i][2])+'</div>'+relatedSkills(t.entries[i][0])+'</aside></div>';
 const update=()=>{a.done=false;delete a.status;el("feedback").innerHTML="";save();const currentStep=main.querySelector('[aria-current="step"]');currentStep.classList.remove("done");currentStep.setAttribute("aria-label","Aufgabe "+(i+1));};
 if(q.type==="network")startNetwork(q,a,update);
 main.querySelectorAll('input[name="answer"]').forEach(r=>r.onchange=()=>{a.pick=Number(r.value);update();});
 main.querySelectorAll("[data-pair]").forEach(s=>s.onchange=()=>{(a.pairs||=[])[Number(s.dataset.pair)]=s.value;update();});
 const entry=el("draft")||el("number");if(entry)entry.oninput=()=>{a.value=entry.value;update();};if(el("paper"))el("paper").onchange=()=>{a.paper=el("paper").checked;update();};
 bind("hint",()=>{a.hint=!a.hint;el("hint-text").hidden=!a.hint;el("hint").textContent=a.hint?"Tipp schließen":"Tipp";save();});
 bind("check",()=>{let complete,correct=false;
   if(q.type==="network"){complete=Boolean(a.edges?.length);correct=networkCorrect(q,a);}
   if(q.type==="match"){complete=q.pairs.every((_,j)=>a.pairs?.[j]);correct=complete&&q.pairs.every((p,j)=>a.pairs[j]===p[1]);}
   if(q.type==="choice"){complete=Number.isInteger(a.pick);correct=a.pick===q.right;}
   if(q.type==="number"){const raw=String(a.value||"").trim().replace("−","-").replace(",",".");complete=!!raw;correct=/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw)&&Number(raw)===q.right;}
   if(q.type==="written"){complete=a.value?.trim()||a.paper;correct=!!complete;}
   a.status=!complete?"missing":correct?"right":"wrong";if(q.type!=="written")a.done=correct;save();drawExercise(t,i,true);
 });
 bind("review",()=>{a.done=!a.done;if(!a.done)delete a.status;save();drawExercise(t,i,true);});
 if(focus){const target=el("feedback");target.tabIndex=-1;target.focus({preventScroll:true});}
}
function examHome(){
 main.innerHTML='<h1>Klausurtraining</h1><p class="lede">Werte das Material aus und formuliere deine Antworten. Nach der Abgabe eines Falls kannst du zu jeder Teilaufgabe den Erwartungshorizont öffnen und deinen Lösungsweg vergleichen.</p>'+
 '<div class="section-head"><h2>Materialgestützte Klausurfälle</h2></div><div class="cards">'+blocks.map(b=>'<a class="card" href="#fall/'+b.id+'">'+habitatImage(caseHabitats[b.id],"card")+'<h3>'+esc(b.title)+'</h3><p>'+b.tasks.length+' Teilaufgaben · '+points(b)+' BE</p><span class="end">Fall öffnen →</span></a>').join("")+'</div>'+operatorCards();
}
function examLink(target){
 const b=blocks.find(b=>b.tasks.some(p=>p.id===target));
 return link("fall/"+b.id+"/"+target,"Passende Teilaufgabe");
}
function points(b){return b.tasks.flatMap(t=>t.rubric).reduce((sum,[n])=>sum+n,0);}
function originalLink(b){
 return '<a class="button" href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">Original-PDF öffnen ↗</a>';
}
function casePage(b){
 const a=state.cases[b.id]||={answers:{}};
 const submitted=!!a.submitted;
 const photo=habitatImage(caseHabitats[b.id],"case");
 main.innerHTML=(b.url?link("abitur","← Abituraufgaben","toplink"):link("klausur","← Klausurtraining","toplink"))+'<div class="case-heading'+(photo?' illustrated':'')+'"><div><h1>'+esc(b.title)+'</h1><p class="lede">'+points(b)+' BE · '+(b.provisional?'Vorläufig':'Kernstoff')+'</p></div>'+photo+'</div>'+
 (b.url?'<p>'+esc(b.meta)+' · '+esc(b.part)+'</p><p>Digitale Übungsfassung mit eigenem Material und eigener Punkteverteilung.</p>'+originalLink(b):'')+
 '<section class="panel"><h2>Material 1</h2><p>'+esc(b.intro)+'</p>'+(b.chart?populationChart():'')+(b.unit?'<p>'+esc(b.unit)+'</p>':'')+'<div class="scroll"><table><caption class="muted">Material zu „'+esc(b.title)+'“</caption><thead><tr>'+b.data.heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+b.data.rows.map(row=>'<tr>'+row.map((v,k)=>k===0?'<th scope="row">'+esc(v)+'</th>':'<td>'+esc(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div></section>'+
 '<section class="panel"><h2>Teilaufgaben</h2>'+b.tasks.map((t,i)=>{const d=a.answers[t.id]||={};const split=t.ask.indexOf(" ");return '<article class="exam-task" id="teil-'+t.id+'" tabindex="-1"><p class="eyebrow">'+(i+1)+'. '+esc(t.title)+' · '+t.rubric.reduce((sum,[n])=>sum+n,0)+' BE</p><p><strong>'+esc(t.ask.slice(0,split))+'</strong>'+esc(t.ask.slice(split))+'</p><label class="input-row">Deine Antwort'+text(t.id,d.value,submitted)+'</label><label><input type="checkbox" id="paper-'+t.id+'" '+(d.paper?'checked':'')+' '+(submitted?'disabled':'')+'> Auf Papier bearbeitet</label>'+
 (submitted?'<details class="feedback"><summary>Musterlösung und Bewertungskriterien</summary>'+(t.model?'<p>'+esc(t.model)+'</p><h4>Bewertungskriterien</h4>':'')+'<ul>'+t.rubric.map(([p,s])=>'<li>'+esc(s)+' <strong>('+p+' BE)</strong></li>').join("")+'</ul>'+practiceLink(t)+'</details>':'')+'</article>';}).join("")+
 '<div class="actions">'+btn("submit",submitted?"Antworten weiterbearbeiten":"Fall abgeben und vergleichen",true)+'</div><p id="notice" role="status"></p></section>';
 if(!submitted)b.tasks.forEach(t=>{const d=a.answers[t.id];el(t.id).oninput=e=>{d.value=e.target.value;save();};el("paper-"+t.id).onchange=e=>{d.paper=e.target.checked;save();};});
 bind("submit",()=>{if(!submitted){const missing=b.tasks.find(t=>!a.answers[t.id].paper&&!a.answers[t.id].value?.trim());if(missing){el("notice").textContent="Zu „"+missing.title+"“ fehlt noch ein Ansatz oder die Bestätigung der Papierbearbeitung.";el(missing.id).focus();return;}}a.submitted=!submitted;save();casePage(b);(main.querySelector("details summary")||main.querySelector("textarea"))?.focus();});
}
function references(){
 main.innerHTML='<h1>Abituraufgaben</h1><p class="lede">Bearbeite die ausgewählten Teilaufgaben direkt im Trainer. Deine Eingabe wird in diesem Browser gespeichert. Nach der Abgabe kannst du sie mit der Musterlösung vergleichen.</p>'+sources.map(b=>{
  const answer=state.cases[b.id],started=Object.values(answer?.answers||{}).some(a=>a.paper||a.value?.trim());
  const label=answer?.submitted?"Antwort und Musterlösung öffnen":started?"Bearbeitung fortsetzen":"Aufgabe digital bearbeiten";
  return '<article class="panel"><p class="eyebrow">'+esc(b.meta)+' · '+(b.provisional?'Vorläufig':'Kernstoff')+'</p><h2>'+esc(b.title)+'</h2><p>'+esc(b.part)+'</p><div class="actions">'+link("abitur/"+b.id,label,"button primary")+originalLink(b)+'</div></article>';
 }).join("");
}
function checklist(){
 const groups=topics.map(t=>t.group);
 main.innerHTML='<h1>Meine Selbst-Checkliste</h1><p class="lede">Schätze dich ein und öffne die passende Übung oder Klausurteilaufgabe. Deine Einschätzung bleibt in diesem Browser gespeichert.</p>'+groups.map(group=>{
   const rows=competencies.filter(([,id])=>topics.find(t=>t.id===id).group===group);
   return '<section class="panel"><h2>'+group+'</h2>'+rows.map(([n,id,step,label,target])=>{
     const block=[...blocks,...sources].find(b=>b.tasks.some(t=>t.id===target)), part=block.tasks.find(t=>t.id===target);
     return '<article class="exam-task"><p class="eyebrow">Kompetenz '+n+'</p><p>'+esc(label)+'</p><div class="actions"><label>Selbsteinschätzung <select data-skill="'+n+'" aria-label="Selbsteinschätzung Kompetenz '+n+'">'+["Offen","Noch üben","Mit Hilfe","Sicher"].map(s=>'<option '+(state.ratings[n]===s?'selected':'')+'>'+s+'</option>').join("")+'</select></label>'+link("thema/"+id+"/"+step,"Übung öffnen")+link((block.url?"abitur/":"fall/")+block.id+"/"+target,"Klausur · "+part.title)+'</div></article>';
   }).join("")+'</section>';
 }).join("");
 main.querySelectorAll("[data-skill]").forEach(s=>s.onchange=()=>{state.ratings[s.dataset.skill]=s.value;save();});
}
function render(){
 const [section,id,step]=location.hash.slice(1).split("/");const t=topics.find(t=>t.id===id),b=blocks.find(b=>b.id===id);
 if(section==="thema"&&t){const k=Number(step)-1;drawExercise(t,Number.isInteger(k)&&k>=0&&k<t.tasks.length?k:next(t));}
 else if(section==="kompetenzen")checklist();else if(section==="fall"&&b)casePage(b);else if(section==="operator"){const op=operatorTasks.find(q=>q.id===id);if(op)drawOperator(op);else examHome();}else if(section==="klausur")examHome();else if(section==="abitur"){const source=sources.find(item=>item.id===id);if(source)casePage(source);else references();}else dashboard();
 const nav=section==="kompetenzen"?"kompetenzen":section==="abitur"?"abitur":["klausur","fall","operator"].includes(section)?"klausur":"lernweg";
 document.querySelectorAll("nav a").forEach(a=>{if(a.hash==="#"+nav)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
 document.title=(main.querySelector("h1")?.textContent||"Klausurtraining")+" · Biologie GK Q2";const target=["fall","abitur"].includes(section)&&step&&el("teil-"+step);if(target){target.focus({preventScroll:true});target.scrollIntoView({block:"start"});}else{window.scrollTo(0,0);main.focus({preventScroll:true});}
}
document.querySelector(".skip").onclick=e=>{e.preventDefault();main.focus();};
window.addEventListener("hashchange",render);render();

