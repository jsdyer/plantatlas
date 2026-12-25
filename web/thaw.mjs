import {catalogue,selected,linked,dateText} from './thaw-model.mjs';
import {defaultMatch,examples} from './thaw-presets.mjs';
const get=id=>document.getElementById('thaw-'+id);
const gapText=n=>n+' day'+(n===1?'':'s');
const place=r=>r.station.label.split(' · ')[0].split(',')[0];
const name=r=>place(r)+' '+r.year;
const label=({a,b})=>a.station===b.station ? place(a)+' · '+a.year+' / '+b.year : name(a)+' / '+name(b);
const value=day=>!day?'No Feb 29':day.low+'°C'+(day.estimate?' (est.)':'');
function calendar(row,side,mode,choose){
  const cells=document.createDocumentFragment();
  for(const [key,day] of row.days){
    const cell=document.createElement('i');
    cell.style.gridColumn=Number(key.slice(0,2));
    cell.style.gridRow=Number(key.slice(2));
    cell.className=day.low<=0?'ice':mode==='span' && row.start<=key&&key<=row.stop?'run':'other';
    cell.dataset.date=key;
    cell.title=dateText(key)+' · '+value(day);
    cells.append(cell);
  }
  const grid=get(side+'-grid');
  grid.replaceChildren(cells);
  grid.onclick=e=>{if(e.target.dataset.date)choose(e.target.dataset.date);};
  get(side+'-place').textContent=row.station.label;
  get(side+'-year').textContent=row.year;
  get(side+'-number').textContent=gapText(mode==='count'?row.cold:row.longest);
  get(side+'-range').textContent=mode==='count'?'at or below 0°C':row.start?dateText(row.start)+' – '+dateText(row.stop):'No day above 0°C';
  const source=get(side+'-source');
  source.href=row.station.source;
  source.textContent=row.station.name+' · '+row.station.code;
  get(side+'-info').textContent=row.year+' · '+row.days.size+' daily lows. ECCC flagged '+row.estimates+' as estimated. Retrieved '+row.station.collected.slice(0,10)+'.';
}
export function mountThaw(data){
  const {pairs,total}=catalogue(data);
  let state=selected(pairs,new URLSearchParams(location.search));
  if(!state)return;
  const field=get('date'), menu=get('choice');
  for(const pair of pairs)menu.add(new Option(label(pair),pair.id));
  get('coverage').textContent=data.first+'–'+data.last+' · '+data.stations.length+' stations. '+total+' of '+data.stations.length*(data.last-data.first+1)+' station-years have every daily low. These give '+pairs.length+' pairs with equal cold-day counts.';
  const presets=examples.filter(([id])=>pairs.some(p=>p.id===id)).map(([id,label])=>{
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>{menu.value=id;menu.onchange();};
    get('presets').append(button);
    return {id,button};
  });
  function inspect(day){
    state.day=day;
    const {a,b}=state.match;
    for(const [side,row] of [['a',a],['b',b]]){
      const grid=get(side+'-grid');
      grid.querySelector('.pick')?.classList.remove('pick');
      grid.querySelector('[data-date="'+day+'"]')?.classList.add('pick');
      get(side+'-low').textContent=value(row.days.get(day));
    }
    field.value=state.days.indexOf(day);
    get('when').textContent=dateText(day);
    field.setAttribute('aria-valuetext',dateText(day)+'. '+name(a)+' '+value(a.days.get(day))+'. '+name(b)+' '+value(b.days.get(day)));
    get('link').href=linked(state);
  }
  function render(){
    const {a,b,gap,id}=state.match, count=state.mode==='count';
    const top=a.longest>b.longest?a:b;
    menu.value=id;
    for(const preset of presets)preset.button.setAttribute('aria-pressed',String(preset.id===id));
    const shorter=top===a?b:a;
    get('delta').textContent=gap?'The longer stretch runs from '+dateText(top.start)+' through '+dateText(top.stop)+' in '+name(top)+'. The other stretch lasted '+gapText(shorter.longest)+'.':'The two stretches have the same length.';

    get('warning').hidden=!state.missing;
    get('span').setAttribute('aria-pressed',String(!count));
    get('count').setAttribute('aria-pressed',String(count));
    get('story').textContent='Both years had '+gapText(a.cold)+' with lows at or below 0°C. How long did the air stay above zero without a break?';
    get('result').textContent=count?'A tie at '+gapText(a.cold)+'. Try the longest stretch.':gap?
      place(top)+'’s '+top.year+' stretch above zero lasted '+gapText(gap)+' longer.':'The longest stretches were equal too.';
    get('green').hidden=count;
    get('other').textContent=count?'Above 0°C':'Other days above 0°C';
    field.max=state.days.length-1;
    calendar(a,'a',state.mode,inspect);
    calendar(b,'b',state.mode,inspect);
    inspect(state.day);
  }
  menu.onchange=()=>{
    state=selected(pairs,new URLSearchParams({thaw:menu.value,show:state.mode}));
    render();
  };
  for(const mode of ['count','span'])get(mode).onclick=()=>{state.mode=mode;render();};
  field.oninput=()=>inspect(state.days[Number(field.value)]);
  render();
  document.getElementById('thaw').hidden=false;
  get('invite').hidden=false;
  const featured=pairs.find(p=>p.id===defaultMatch)||pairs[0];
  get('invite').textContent=label(featured)+' · '+gapText(featured.a.cold)+' at or below 0°C in each year. Which stretch above zero lasted longer? ↓';
  get('invite').onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    state=selected(pairs,new URLSearchParams({thaw:featured.id,show:'count'}));
    render();
  };
  if(location.hash==='#thaw')document.getElementById('thaw').scrollIntoView({block:'start'});
}
