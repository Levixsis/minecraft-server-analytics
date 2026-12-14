'use strict';
const $=s=>document.querySelector(s);
const demo=document.documentElement.dataset.mode==='demo';
const specs={
 players:['Players','#bbec8b','','M2 21v-2a6 6 0 0 1 12 0v2 M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4q6 3 0 6 M17 14q5 1 5 7'],
 tps:['TPS','#61e3c2','','M2 12h5l3-9 4 18 3-9h5'],
 mspt:['Tick time','#f9b37e','ms','M12 7v6l4 2 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0'],
 cpu:['CPU','#a9a0ff','%','M5 5h14v14H5Z M9 9h6v6H9Z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3'],
 ram:['Memory','#70caff','%','M2 6h20v12H2Z M6 10v3m4-3v3m4-3v3m4-3v3 M6 18v2m6-2v2m6-2v2'],
 disk:['Disk','#f297b6','%','M2 14l4-9h12l4 9v5H2Z M2 14h20 M6 16.5h2']
};
let historyRows=[],minutes=15,paused=false,failed=false,busy=false;
const stamp=t=>new Date(t).toTimeString().slice(0,8);
const value=(key,n)=>n==null?'—':(key==='tps'?n.toFixed(1):String(Math.round(n*10)/10));
function fake(t){
  const n=t/5000, wave=(x)=>Math.sin(n*x),noise=x=>Math.abs(Math.sin(Math.floor(n/x)*538.1));
  const players=Math.round(14+5*wave(.045)+2*wave(.14)+noise(5)*3);
  const cpu=9+players*.9+9*noise(1)+4*wave(.19);
  const mspt=cpu*.72+5*noise(2);
  return {time:t,players,capacity:40,online:true,tps:Math.min(20,20.35-noise(3)*.51),
    mspt,cpu,ram:55+players*.7+5*wave(.09)+noise(3),disk:48.6,latency:18};
}
const keys=Object.keys(specs);
const graphs=['players','mspt','cpu','ram','tps','disk'];
$('#name').textContent=demo?'Evergreen Valley':'Local server';
$('#mode').textContent=demo?'MINECRAFT JAVA   /   SIMULATED DEMO':'MINECRAFT JAVA   /   LOCAL MONITOR';
$('#info').textContent=demo?'Simulated data · Refreshes every 5 seconds':'Host resources · Last hour in memory · 5-second samples';
$('#tiles').innerHTML=keys.map(k=>{
  const [name,color,,icon]=specs[k];
  return '<article style="--ink:'+color+'"><div class="metric"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icon+'"/></svg>'+name+'</div><div class="value" id="v'+k+'"></div><div class="strip"><div id="s'+k+'"></div></div></article>';
}).join('');
$('#plots').innerHTML=graphs.map(k=>'<article style="--ink:'+specs[k][1]+'"><div class="legend">'+specs[k][0]+'<output id="o'+k+'"></output></div><div class="graph"><canvas id="c'+k+'" tabindex="0" aria-label="'+specs[k][0]+' history. Use arrow keys for samples."></canvas><span hidden></span></div></article>').join('');
function graph(k,hover){
  const c=$('#c'+k),ctx=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight,d=window.devicePixelRatio||1;
  c.width=w*d;c.height=h*d;ctx.scale(d,d);
  const last=historyRows.at(-1),end=last.time,start=end-minutes*60000;
  const rows=historyRows.filter(r=>r.time>=start);
  const good=rows.filter(r=>r[k]!=null);
  const msg=c.nextElementSibling;
  msg.hidden=good.length>0;
  msg.textContent=['tps','mspt'].includes(k)?'Waiting for tick data':'No samples available';
  const [name,color,unit]=specs[k];
  const max=k==='players'?Math.max(4,Math.ceil(Math.max(...good.map(r=>r[k]))/4)*4):
    Math.max(k==='tps'?20:k==='mspt'?50:100,Math.ceil(Math.max(...good.map(r=>r[k]))));
  const left=34,right=w-15,bottom=h-27;
  const x=t=>left+(right-left)*(t-start)/(end-start),y=n=>bottom-(bottom-10)*n/max;
  ctx.font='11px system-ui';ctx.fillStyle='#9daabf';ctx.strokeStyle='#303744';ctx.textAlign='right';
  for(let i=0;i<=4;i++){
    const v=max*i/4,yy=y(v);
    ctx.fillText(String(+v.toFixed(1)),left-9,yy+4);
    ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();
  }
  for(let i=0;i<=4;i++){
    const t=start+i*(end-start)/4;
    ctx.textAlign=i===0?'left':i===4?'right':'center';
    ctx.fillText(stamp(t).slice(0,5),x(t),h-4);
  }
  const fade=ctx.createLinearGradient(0,0,0,bottom);
  fade.addColorStop(0,color+'59');fade.addColorStop(1,color+'02');
  let previous=null;
  for(const r of rows){
    if(r[k]==null){previous=null;continue}
    const px=x(r.time),py=y(r[k]);
    if(previous && r.time-previous.time<9000){
      const ax=x(previous.time),ay=y(previous[k]);
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(px,py);
      ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.stroke();
      ctx.lineTo(px,bottom);ctx.lineTo(ax,bottom);ctx.closePath();ctx.fillStyle=fade;ctx.fill();
    }else{ctx.fillStyle=color;ctx.beginPath();ctx.arc(px,py,2.4,0,7);ctx.fill()}
    previous=r;
  }
  const target=hover??right;
  const r=rows.reduce((a,b)=>Math.abs(x(a.time)-target)<Math.abs(x(b.time)-target)?a:b);
  c.dataset.index=rows.indexOf(r);
  $('#o'+k).textContent=stamp(r.time)+'  ·  '+value(k,r[k])+(r[k]==null?'':' '+unit);
  if(r[k]!=null){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(r.time),y(r[k]),4,0,7);ctx.fill();
  }
  c.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    graph(k,x(rows[Math.max(0,Math.min(rows.length-1,+c.dataset.index+(e.key==='ArrowLeft'?-1:1)))].time));
  };
}
function draw(){
  const r=historyRows.at(-1);
  $('#status').textContent=failed?'Monitor unreachable · last sample retained':!r?'Waiting for first sample':
    r.online?'Online   /   '+r.latency+' ms ping':'Java status unavailable';
  $('#status').style.setProperty('--signal',!failed&&r?.online?'#b7ed87':'#ffb380');
  $('#clock').textContent=(paused?'Paused':'Sample')+(r?' · '+stamp(r.time):'');
  document.querySelectorAll('[data-min]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.min===minutes));
  for(const k of keys){
    const n=r?.[k],cap=k==='players'?r?.capacity:k==='tps'?20:k==='mspt'?50:100;
    const suffix=n==null?'':k==='players'&&cap?' / '+cap:specs[k][2];
    $('#v'+k).innerHTML=value(k,n)+' <span>'+suffix+'</span>';
    $('#s'+k).style.width=(n==null||!cap?0:Math.min(100,n*100/cap))+'%';
    if(r)graph(k);
  }
}
async function refresh(){
  if(paused||busy)return;
  busy=true;
  try{
    if(demo){
      const end=Math.floor(Date.now()/5000)*5000;
      historyRows=Array.from({length:721},(_,i)=>fake(end-(720-i)*5000));
    }else{
      const response=await fetch('samples',{cache:'no-store',signal:AbortSignal.timeout(4000)});
      if(!response.ok)throw Error();
      const rows=await response.json();
      if(!paused)historyRows=rows;
    }
    failed=historyRows.length>0&&Date.now()-historyRows.at(-1).time>20000;
  }catch{failed=true}
  busy=false;draw();
}
for(const k of graphs){
  const c=$('#c'+k);
  c.onpointermove=e=>{if(historyRows.length)graph(k,e.offsetX)};
  c.onpointerleave=()=>{if(historyRows.length)graph(k)};
}
$('#ranges').onclick=e=>{if(e.target.dataset.min){minutes=+e.target.dataset.min;draw()}};
$('#pause').onclick=()=>{paused=!paused;$('#pause').textContent=paused?'Resume':'Pause';draw();if(!paused)refresh()};
window.addEventListener('resize',draw);
refresh();setInterval(refresh,5000);
