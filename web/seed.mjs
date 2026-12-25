import {replay,packet,dateLabel} from './seasons.mjs';
import {attachLens} from './cc-lens/lens.mjs';

const $=id=>document.getElementById(id);
const input=id=>$('seed-'+id);
const node=(tag,value,cls='')=>{
  const n=document.createElement(tag);n.textContent=value;n.className=cls;return n;
};
const month=input('month'),day=input('day');
let data;
for(let i=1;i<=12;i++)month.add(new Option(new Intl.DateTimeFormat('en-CA',{month:'long',timeZone:'UTC'}).format(Date.UTC(2000,i-1,1)),i));
function days(d=+day.value){
  const count=new Date(Date.UTC(2000,+month.value,0)).getUTCDate();
  day.replaceChildren(...Array.from({length:count},(_,i)=>new Option(i+1,i+1)));
  day.value=Math.min(d,count);
}
function move(delta){
  const d=new Date(Date.UTC(2000,+month.value-1,+day.value+delta));
  month.value=d.getUTCMonth()+1;days(d.getUTCDate());render();
}
function example(){
  input('basis').value='transplant';month.value=8;days(1);
  input('a').value=65;input('b').value=85;
  [input('left').value,input('right').value]=data.example;render();
}
function target(start,n) {
  // Years with a February 29 inside the interval have a different target day.
  const labels=new Set();
  for(let y=2000;y<=2004;y++){
    const d=new Date(Date.UTC(y,start[0]-1,start[1]));
    if(d.getUTCMonth()===start[0]-1)labels.add(dateLabel(+d+86400000*n));
  }
  return [...labels].join(' or ');
}
function display(side,station,result,a,b){
  const card=$(side+'-season');
  card.replaceChildren();
  const title=node('a',station.name+' · '+station.code);
  title.href=station.source;title.target='_blank';title.rel='noopener noreferrer';
  card.append(title);
  const yearCard=node('div','');
  yearCard.append(node('h3',station.label));
  const table=node('table','');
  const head=table.createTHead().insertRow();
  for(const label of ['Year','A','B','First ≤0 °C'])head.append(node('th',label));
  const body=table.createTBody();
  for(const item of result.rows){
    const row=body.insertRow();
    const year=node('th',item.year);year.scope='row';row.append(year);
    if(item.missing){
      const cell=row.insertCell();cell.colSpan=3;cell.className='no-data';cell.textContent=item.missing;
    }else{
      for(const key of ['a','b']){
        const cell=row.insertCell();cell.textContent=item[key]?'Fits':'Cold';
        cell.className=item[key]?'clear':'cold';
      }
      const note=row.insertCell();
      note.textContent=(item.frost||'None')+(item.estimated?' *':'');
      note.title='A '+item.aDate+' · B '+item.bDate+' · Lowest '+item.low+' °C on '+item.minDate;
    }
  }
  for(const [key,length] of [['a',a],['b',b]]){
    const line=node('div','','seed-tally');
    line.append(node('span',key.toUpperCase()+' · '+length+' days'),node('b',result.total?result[key]+' of '+result.total+' fit':'No complete years'));
    const chart=node('div','','seed-grid');
    chart.setAttribute('aria-hidden','true');
    chart.style.gridTemplateColumns='repeat('+result.rows.length+',1fr)';
    for(const row of [...result.rows].reverse()){
      const slot=node('span','',row.missing?'gap':row[key]?'clear':'cold');
      slot.title=row.year+' · '+(row.missing||(row[key]?'Fits':'First freeze '+row.frost));chart.append(slot);
    }
    card.append(line,chart);
  }
  const axis=node('div','','seed-axis');
  axis.append(node('span',data.first),node('span',(result.rows.length-result.total)+' excluded'),node('span',data.last));
  card.append(axis);
  yearCard.append(table,node('small','* Includes at least one estimated daily minimum.'));
  input('years').append(yearCard);
}
function render(){
  if(!data)return;
  const a=+input('a').value,b=+input('b').value,start=[+month.value,+day.value];
  const status=input('status'),results=input('results');
  results.hidden=true;input('print').disabled=true;input('years').replaceChildren();
  try{
    for(const side of ['left','right']){
      const station=data.stations.find(s=>s.code===input(side).value);
      display(side,station,replay(station,data.first,data.last,...start,a,b),a,b);
    }
    const basis=input('basis').value==='transplant'?'Transplant':'Sow outside';
    status.replaceChildren();
    for(const [label,date] of [[basis,dateLabel(Date.UTC(2000,start[0]-1,start[1]))],
        ['A · '+a+' days',target(start,a)],['B · '+b+' days',target(start,b)]]){
      const tile=node('div','');
      tile.append(node('span',label),node('strong',date));
      status.append(tile);
    }
    results.hidden=false;input('print').disabled=false;
    input('back').disabled=+month.value===1&&+day.value<=7;
    input('next').disabled=+month.value===12&&+day.value>24;
  }catch(err){status.textContent=err.message}
}
function advise(){
  const info=packet($('packet').value);
  $('packet-basis').value=info.basis;
  $('packet-note').textContent=info.a?
    'Check A at '+info.a+' days'+(info.b?' and B at '+info.b+' days.':' and keep your current B.')+' Confirm the outdoor start below.':
    'Look for “days to maturity” or enter the days in the planner below. Skip indoor germination time.';
  checkPacket();
}
function checkPacket(){
  $('packet-use').disabled=!data||!packet($('packet').value).a||!$('packet-basis').value;
}
const lens=attachLens(input('lens'),{label:'Read a seed packet',onText:text=>{
  $('packet-review').open=true;$('packet').value=text;advise();$('packet').focus();
}});
$('packet').oninput=advise;$('packet-basis').onchange=checkPacket;
$('packet-use').onclick=()=>{
  const info=packet($('packet').value);
  if(!info.a||!$('packet-basis').value)return;
  input('basis').value=$('packet-basis').value;
  input('a').value=info.a;if(info.b)input('b').value=info.b;
  render();$('packet-review').open=false;input('a').focus();
};
$('packet-clear').onclick=()=>{$('packet').value='';lens.reset();advise();$('packet').focus()};
month.onchange=()=>{days();render()};
for(const id of ['day','basis','left','right'])input(id).onchange=render;
for(const id of ['a','b'])input(id).oninput=render;
input('back').onclick=()=>move(-7);input('next').onclick=()=>move(7);
input('reset').onclick=example;
input('toggle').onclick=()=>{
  const years=input('years'),button=input('toggle');
  years.hidden=!years.hidden;button.setAttribute('aria-expanded',String(!years.hidden));
  button.textContent=years.hidden?'See every year ↓':'Hide years ↑';
};
input('print').onclick=()=>{
  document.body.classList.add('print-planner');
  window.print();
};
window.addEventListener('afterprint',()=>document.body.classList.remove('print-planner'));
fetch('./seasons-2006-2025.json').then(response=>response.json()).then(d=>{
  data=d;
  for(const side of ['left','right'])input(side).replaceChildren(...d.stations.map(s=>new Option(s.label,s.code)));
  const dates=[...new Set(d.stations.map(s=>s.collected.slice(0,10)))].sort();
  input('method').textContent=d.stations.length+' stations · '+d.first+'–'+d.last+' · ECCC retrieval '+dates.join(' to ')+'. Select a station name below its menu to open the federal JSON query. The station choice is independent of the hardiness map.';
  input('plan').disabled=false;example();checkPacket();
  import('./thaw.mjs').then(({mountThaw})=>mountThaw(d)).catch(()=>{
    if(location.hash==='#thaw')input('status').textContent='Could not load the comparison. The planner still works below.';
  });
}).catch(()=>{input('status').textContent='Station records could not load. Reload to try again.'});
