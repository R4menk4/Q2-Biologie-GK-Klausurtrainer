function operatorCards(){
 return '<section aria-labelledby="operatortitel"><div class="section-head"><h2 id="operatortitel">Operatorentraining</h2></div><p class="lede">Schreibe zuerst deine Antwort. Vergleiche anschließend, welcher Beleg sie trägt und wo die Aussagekraft des Materials endet.</p><div class="cards">'+operatorTasks.map(q=>{
  const a=state.work["operator/"+q.id];
  const started=a?.value||Object.values(a?.drafts||{}).some(v=>v.trim());
  return '<a class="card" href="#operator/'+q.id+'"><h3>'+esc(q.title)+'</h3><p>'+esc(q.subject)+'</p><span class="end">'+(a?.revealed?'Antwort vergleichen':started?'Entwurf fortsetzen':'Aufgabe öffnen')+' →</span></a>';
 }).join("")+'</div></section>';
}
function operatorTable(data){
 return '<div class="scroll"><table><caption>Materialdaten</caption><thead><tr>'+data.heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+data.rows.map(row=>'<tr><th scope="row">'+esc(row[0])+'</th>'+row.slice(1).map(v=>'<td>'+esc(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
}
function drawOperator(q){
 const a=state.work["operator/"+q.id]||={};
 const material=q.material;
 const pos=operatorTasks.indexOf(q),nextTask=operatorTasks[pos+1];
 const canCompare=a.revealed;
 const example=Array.isArray(q.model)
  ? q.model.map(([step,answer])=>'<h4>'+esc(step)+'</h4><p>'+esc(answer)+'</p>').join("")
  : '<p>'+esc(q.model)+'</p>';
 const prompts=q.steps||[{label:"Deine Antwort",ask:q.ask}];
 const inputs=prompts.map((step,i)=>{
  const firstSpace=step.ask.indexOf(" ");
  const heading=q.steps?'<h3>'+esc((i+1)+' · '+step.label)+'</h3>':'';
  const label=q.steps?'Deine Antwort für Schritt '+(i+1):step.label;
  const id=q.steps?'operator-answer-'+i:'operator-answer';
  return heading+'<p><strong>'+esc(step.ask.slice(0,firstSpace))+'</strong>'+esc(step.ask.slice(firstSpace))+'</p><label class="input-row">'+esc(label)+text(id,(q.steps?a.drafts?.[i]:a.value)||"")+'</label>';
 }).join("");
 main.innerHTML=link("klausur","← Klausurtraining","toplink")+'<p class="eyebrow">Operatorentraining · '+(pos+1)+' von '+operatorTasks.length+'</p><h1>'+esc(q.title)+'</h1><section class="panel"><h2>Was wird erwartet?</h2><p>'+esc(q.nrw)+'</p><p>'+esc(q.expectation)+'</p><p><a href="https://www.standardsicherung.schulministerium.nrw.de/system/files/media/document/file/bi_operatoren_ab_abitur2025.pdf" target="_blank" rel="noopener noreferrer">Operatorenübersicht Biologie NRW · ab Abitur 2025 (PDF)</a></p></section>'+
 '<section class="panel"><h2>'+esc(material.title)+'</h2><p>'+esc(material.intro)+'</p>'+(material.chart?material.chart(material):operatorTable(material.data))+(q.extra?'<h3>Zusatzbeobachtungen</h3><p>'+esc(q.extra)+'</p>':'')+'</section>'+
 '<section class="panel"><h2>Schreibauftrag</h2>'+inputs+
 '<div class="actions">'+btn("operator-compare","Mit Musterlösung vergleichen",true)+'</div><p id="operator-notice" role="status"></p>'+
 '<details class="feedback" id="operator-solution" '+(canCompare?'':'hidden')+'><summary>Musterlösung und Begründung</summary><h3>Musterlösung</h3>'+example+'<h3>Was wäre zu knapp?</h3><p>'+esc(q.short)+'</p><h3>Warum reicht die Musterlösung?</h3><p>'+esc(q.enough)+'</p><h3>Wo endet die Aussagekraft?</h3><p>'+esc(q.limit)+'</p></details></section>'+
 '<div class="actions">'+(nextTask?link("operator/"+nextTask.id,"Weiter: "+nextTask.title):link("klausur","Zurück zum Klausurtraining"))+'</div>';
 const fields=prompts.map((_,i)=>el(q.steps?'operator-answer-'+i:'operator-answer'));
 const solution=el("operator-solution"),notice=el("operator-notice");
 fields.forEach((field,i)=>field.oninput=()=>{
  if(q.steps)(a.drafts||={})[i]=field.value;else a.value=field.value;
  notice.textContent="";
  if(!field.value.trim()){a.revealed=false;solution.hidden=true;solution.open=false;}
  save();
 });
 bind("operator-compare",()=>{
  const missing=fields.findIndex(field=>!field.value.trim());
  if(missing>=0){notice.textContent=q.steps?'Ergänze zuerst deinen Antwortversuch für Schritt '+(missing+1)+'.':"Schreibe zuerst einen eigenen Antwortversuch.";fields[missing].focus();return;}
  a.revealed=true;save();solution.hidden=false;solution.open=true;solution.querySelector("summary").focus();
 });
}

