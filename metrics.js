'use strict';
const fields = ['date','players','hours','peak','tps','mspt'];
function parseDaily(text) {
  const lines = text.trim().split(/\r?\n/);
  const keys = lines.shift().split(',').map(s=>s.trim().toLowerCase());
  if (![4,6].includes(keys.length) || keys.some((key,i)=>key!==fields[i]))
    throw Error('Use date,players,hours,peak with optional ,tps,mspt columns.');
  const dates = new Set();
  const data = lines.map((line,i)=>{
    const parts = line.split(',').map(s=>s.trim());
    const row = {date:parts[0]};
    const fail = msg=>{throw Error('Row '+(i+2)+': '+msg)};
    if(parts.length!==keys.length) fail('wrong column count.');
    if(!/^\d{4}-\d\d-\d\d$/.test(row.date) || !Number.isFinite(Date.parse(row.date)) ||
       new Date(row.date).toISOString().slice(0,10)!==row.date) fail('use a valid YYYY-MM-DD date.');
    if(dates.has(row.date)) fail('duplicate date.');
    dates.add(row.date);
    for(let j=1;j<keys.length;j++) {
      const key=keys[j], n=Number(parts[j]);
      if(!/^\d+(\.\d+)?$/.test(parts[j]) || n>Number.MAX_SAFE_INTEGER ||
        (['players','peak'].includes(key) && !Number.isInteger(n))) fail('invalid '+key+'.');
      row[key]=n;
    }
    if(row.peak>row.players || row.hours>24*row.peak) fail('check player counts, peak and hours.');
    return row;
  });
  if(!data.length) throw Error('Include at least one daily record.');
  return data.sort((a,b)=>a.date.localeCompare(b.date));
}
function windowRows(data, days) {
  const end=Date.parse(data.at(-1).date);
  return data.filter(r=>end-Date.parse(r.date)<days*86400000);
}
function summarize(rows) {
  const sum=k=>rows.reduce((n,r)=>n+r[k],0);
  const best=k=>rows.reduce((a,b)=>a[k]>=b[k]?a:b);
  return {hours:sum('hours'),players:sum('players')/rows.length,peak:best('peak'),
    busiest:best('hours'),tps:rows[0].tps===undefined?null:sum('tps')/rows.length};
}
function sample() {
  let seed=783;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  return Array.from({length:30},(_,i)=>{
    const date=new Date(Date.UTC(2026,10,1+i));
    const players=Math.round(28+rand()*22+i*.7+([0,6].includes(date.getUTCDay())?25:0));
    const peak=Math.round(players*(.27+.12*rand()));
    const mspt=+(10+peak*1.1+rand()*12).toFixed(1);
    return {date:date.toISOString().slice(0,10),players,hours:+(players*(2+rand())).toFixed(1),
      peak,tps:+Math.min(20,1000/mspt).toFixed(2),mspt};
  });
}
function csv(rows) {
  const keys=fields.slice(0,rows[0].tps===undefined?4:6);
  return [keys.join(','),...rows.map(r=>keys.map(k=>r[k]).join(','))].join('\n')+'\n';
}
if(typeof module!=='undefined') module.exports={parseDaily,windowRows,summarize,sample,csv};
