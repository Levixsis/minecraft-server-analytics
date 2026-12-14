'use strict';
const $=s=>document.querySelector(s);
const short=d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const fmt=n=>n==null?'—':n.toLocaleString('en-US',{maximumFractionDigits:2});
let data=sample(),days=14,demo=true;
function plot(id,rows,key){
  const box=$(id);
  if(rows[0][key]==null){
    box.innerHTML='<p class="empty">Add tps and mspt columns to see server performance.</p>';
    return;
  }
  const max=Math.max(1,...rows.map(r=>r[key]));
  const unit={hours:' h',mspt:' ms',tps:' TPS',players:' players',peak:' online'}[key];
  box.innerHTML='<div class="readout" aria-live="polite"></div><div class="bars"></div><div class="axis"></div>';
  const bars=box.querySelector('.bars');
  const end=Date.parse(rows.at(-1).date);
  const byDay=new Map(rows.map(r=>[Date.parse(r.date),r]));
  const count=Math.min(days,1+(end-Date.parse(data[0].date))/86400000);
  const first=end-(count-1)*86400000;
  for(let i=0;i<count;i++){
    const t=first+i*86400000,r=byDay.get(t);
    const b=document.createElement('button');
    const label=short(t)+' · '+(r?fmt(r[key])+unit:'No record');
    b.setAttribute('aria-label',label);
    b.style.setProperty('--height',r?(r[key]/max*100)+'%':'0%');
    b.className=r?'bar':'bar missing';
    const show=()=>{
      bars.querySelector('.selected')?.classList.remove('selected');
      b.classList.add('selected');
      box.querySelector('.readout').textContent=label;
    };
    b.onmouseenter=b.onfocus=b.onclick=show;
    bars.append(b);
    if(i===count-1)show();
  }
  box.querySelector('.axis').innerHTML='<span>'+short(first)+'</span><span>'+(count===1?'':short(end))+'</span>';
}
function draw(){
  const rows=windowRows(data,days),s=summarize(rows);
  $('#source').textContent=demo?'●  Demo data':'●  Local CSV';
  $('#dates').textContent=rows[0].date+' — '+rows.at(-1).date+'   ·   '+rows.length+' recorded day'+(rows.length===1?'':'s');
  document.querySelectorAll('[data-days]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.days===days));
  const stats=[['Daily players',fmt(+s.players.toFixed(1)),'Average per recorded day'],
    ['Hours played',fmt(+s.hours.toFixed(1)),'Busiest day · '+short(s.busiest.date)],
    ['Peak online',fmt(s.peak.peak),'Concurrent · '+short(s.peak.date)],
    ['Average TPS',fmt(s.tps),s.tps===null?'No performance data':'Mean of daily averages']];
  $('#cards').innerHTML=stats.map(([name,value,note])=>'<article>'+name+'<strong>'+value+'</strong><small>'+note+'</small></article>').join('');
  plot('#chart',rows,$('#activity').value);
  plot('#perf',rows,$('#metric').value);
  $('tbody').innerHTML=rows.reverse().map(r=>'<tr>'+fields.map(k=>'<td>'+(k==='date'?r.date:fmt(r[k]))+'</td>').join('')+'</tr>').join('');
}
$('#range').onclick=e=>{if(e.target.dataset.days){days=+e.target.dataset.days;draw()}};
$('#activity').onchange=$('#metric').onchange=draw;
$('#reset').onclick=()=>{data=sample();demo=true;$('#error').textContent='';draw()};
$('#import').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  e.target.value='';
  try{
    if(file.size>2000000)throw Error('Choose a CSV smaller than 2 MB.');
    data=parseDaily(await file.text());
    demo=false;$('#error').textContent='';draw();
  }catch(err){$('#error').textContent=err.message+' Previous data retained.'}
};
$('#export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv(windowRows(data,days))],{type:'text/csv'}));
  a.download=demo?'demo.csv':'server-daily.csv';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
draw();
