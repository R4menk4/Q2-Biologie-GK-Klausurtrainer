"use strict";
function populationChart(){
 const x=w=>52+w*52, y=n=>212-n*2;
 const grid=[0,20,40,60,80].map(n=>'<path d="M52 '+y(n)+'H468" stroke="#cad8d1"/><text x="44" y="'+(y(n)+5)+'" text-anchor="end">'+n+'</text>').join("");
 const ticks=series.rows.map(([w])=>'<text x="'+x(w)+'" y="233" text-anchor="middle">'+w+'</text>').join("");
 const lines=[1,2].map((col,i)=>{
  const color=i?"#9c481a":"#075d50";
  const points=series.rows.map(row=>x(row[0])+','+y(row[col])).join(" ");
  const marks=series.rows.map(row=>i?'<rect x="'+(x(row[0])-3.5)+'" y="'+(y(row[col])-3.5)+'" width="7" height="7" fill="'+color+'"/>':'<circle cx="'+x(row[0])+'" cy="'+y(row[col])+'" r="4" fill="'+color+'"/>').join("");
  return '<polyline points="'+points+'" fill="none" stroke="'+color+'" stroke-width="2.8" '+(i?'stroke-dasharray="7 3"':'')+'/>'+marks;
 }).join("");
 return '<figure class="operator-chart"><figcaption>Populationen im Modellbeet</figcaption><div class="operator-key"><span>● Blattläuse</span><span>■ Marienkäfer</span></div><svg viewBox="0 0 510 262" role="img" aria-label="Liniendiagramm der Bestände. Die Werte sind auch als Tabelle verfügbar."><text x="9" y="22">Individuen je Beet</text>'+grid+ticks+lines+'<path d="M52 49V212H470" stroke="#294740" fill="none"/><text x="257" y="257" text-anchor="middle">Zeit (Wochen)</text></svg></figure>';
}
function energyChart(){
 return '<figure class="operator-chart"><figcaption>Energie in neu gebildeter Biomasse</figcaption>'+[["Gras",20],["Pflanzenfresser",4],["Räuber",1]].map(([label,n])=>'<div class="energy-row"><span>'+label+'</span><span class="energy-track"><span style="width:'+5*n+'%"></span></span><b>'+n+'</b></div>').join("")+'<small>Energieeinheiten je Modellfläche und Sommer</small></figure>';
}
function exerciseMaterial(t,i){
 if(t.id==="population"&&i<4)return populationChart()+'<details><summary>Diagrammwerte als Tabelle</summary>'+operatorTable(series)+'</details>';
 if(t.id==="beziehungen"&&i===0)return '<figure class="habitat"><img src="bilder/grundel.webp" alt="Grundel und Knallkrebs am gemeinsamen Bau im Meeresboden"><figcaption>Grundel und Knallkrebs am Bau · Unterrichtsillustration</figcaption></figure>';
 if(t.id==="energie"&&i===2){
  const wiese=blocks.find(b=>b.id==="wiese");
  return energyChart()+operatorTable(wiese.data);
 }
 return "";
}
const organismImages={Gras:"wiesengras",Feldmaus:"feldmaus",Grashüpfer:"grashuepfer",Turmfalke:"turmfalke"};
function networkLayout(q){
 const positions=q.nodes.length===3?[[120,64],[470,64],[295,196]]:[[130,64],[460,64],[130,196],[460,196]];
 const trophicLevel={Gras:0,Feldmaus:1,Grashüpfer:1,Turmfalke:2};
 const order=answerOrder(q.nodes,q.title,i=>trophicLevel[q.nodes[i]]);
 const coords=[];
 order.forEach((id,slot)=>{coords[id]=positions[slot];});
 return {order,coords};
}
function networkFields(q){
 const {order,coords}=networkLayout(q);
 return '<fieldset><legend>Nahrungspfeile legen</legend><p>Wähle zuerst die Nahrung und dann das Tier, das sie frisst. Ein weiterer Klick auf die Nahrung hebt die Auswahl auf.</p><div class="net-board"><svg viewBox="0 0 590 260" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#11604e"/></marker></defs><g id="edge-lines"></g></svg>'+order.map(i=>{
  const name=q.nodes[i],img=organismImages[name],[x,y]=coords[i];
  return '<button class="species" type="button" data-node="'+i+'" aria-pressed="false" style="left:'+100*x/590+'%;top:'+100*y/260+'%"><img alt="" src="bilder/'+img+'.webp"><span>'+esc(name)+'</span></button>';
 }).join("")+'</div><p id="edge-notice" role="status">Wähle die Nahrung.</p><ul id="edge-list"></ul></fieldset>';
}
function startNetwork(q,a,update){
 const edges=a.edges||=[];
 const {coords}=networkLayout(q);
 let start=null;
 const nodes=[...main.querySelectorAll("[data-node]")];
 function display(){
  const list=el("edge-list");
  list.innerHTML=edges.map(([from,to],i)=>'<li>'+esc(q.nodes[from])+' → '+esc(q.nodes[to])+' <button type="button" data-remove="'+i+'" aria-label="Pfeil '+esc(q.nodes[from])+' zu '+esc(q.nodes[to])+' entfernen">Entfernen</button></li>').join("");
  el("edge-lines").innerHTML=edges.map(([from,to])=>{
   const [x,y]=coords[from], [tx,ty]=coords[to],dx=tx-x,dy=ty-y;
   const inset=Math.min(56/Math.abs(dx),48/Math.abs(dy));
   return '<line x1="'+(x+inset*dx)+'" y1="'+(y+inset*dy)+'" x2="'+(tx-inset*dx)+'" y2="'+(ty-inset*dy)+'" stroke="#11604e" stroke-width="3" marker-end="url(#arrow)"/>';
  }).join("");
  for(const button of list.querySelectorAll("button"))button.onclick=()=>{edges.splice(Number(button.dataset.remove),1);start=null;update();display();el("edge-notice").textContent="Pfeil entfernt. Wähle die Nahrung.";nodes[0].focus();};
  nodes.forEach(b=>b.setAttribute("aria-pressed",String(start===Number(b.dataset.node))));
 }
 nodes.forEach(button=>button.onclick=()=>{
  const i=Number(button.dataset.node);
  const msg=el("edge-notice");
  if(start===null){start=i;msg.textContent=q.nodes[i]+" ausgewählt. Wer frisst diese Nahrung?";}
  else if(start===i){start=null;msg.textContent="Auswahl aufgehoben. Wähle die Nahrung.";}
  else {
   if(edges.some(e=>e[0]===start&&e[1]===i))msg.textContent="Dieser Pfeil ist bereits gesetzt.";
   else{edges.push([start,i]);update();msg.textContent=q.nodes[start]+" → "+q.nodes[i]+" ergänzt.";}
   start=null;
  }
  display();
 });
 display();
}
function networkCorrect(q,a){
 const edges=a.edges||[];
 return edges.length===q.edges.length&&q.edges.every(([f,t])=>edges.some(e=>e[0]===f&&e[1]===t));
}

function relatedSkills(n){
 const connections={5:[7,21],6:[13,21],7:[6,21],8:[21],9:[6,14],10:[13,21],12:[19,22],13:[14,21],14:[6,20],15:[18,23],16:[17,23],17:[18,23],18:[17,24],19:[12,22],20:[18,21],21:[6,8,13],22:[19,24],23:[17,25],24:[18,25],25:[19,23]};
 const related=connections[n]||[];
 if(!related.length)return "";
 return '<h3 class="related-title">Damit verknüpfen</h3>'+related.map(num=>{
  const [,id,step]=competencies.find(c=>c[0]===num);
  const title=topics.find(t=>t.id===id).tasks[step-1].title;
  return '<p>'+link("thema/"+id+"/"+step,"K"+num+" · "+title,"course-link")+'</p>';
 }).join("");
}
