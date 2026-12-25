// These are local calendar dates. UTC is used only for arithmetic with whole days.
const DAY=86400000;
import {defaultMatch} from './thaw-presets.mjs';
const shortDate=new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',timeZone:'UTC'});
export function dateText(mmdd) {
  return shortDate.format(Date.UTC(2000, Number(mmdd.slice(0,2))-1, Number(mmdd.slice(2))));
}
export function summarize(station,year,first){
  const start=Date.UTC(year,0,1), offset=(start-Date.UTC(first,0,1))/DAY;
  const length=(Date.UTC(year+1,0,1)-start)/DAY;
  if(offset<0||station.minimum.length<offset+length)return null;
  const days=new Map(),estimated=new Set(station.estimated);
  let cold=0, estimates=0, streak=0, longest=0, end=-1;
  for(let i=0;i<length;i++){
    const low=station.minimum[offset+i];
    if(!Number.isFinite(low))return null;
    const estimate=estimated.has(offset+i);
    if(estimate)estimates++;
    if(low<=0){cold++;streak=0;}
    else if(++streak>longest){longest=streak;end=i;}
    const key=new Date(start+i*DAY).toISOString().slice(5,10).replace('-','');
    days.set(key,{i,low,estimate});
  }
  const dates=[...days.keys()];
  return {station,year,id:station.code+'.'+year,days,cold,estimates,longest,
    start:longest?dates[end-longest+1]:null,stop:longest?dates[end]:null};
}

export function catalogue(data){
  const groups=new Map(),pairs=[];
  let total=0;
  for(const station of data.stations){
    for(let year=data.first;year<=data.last;year++){
      const row=summarize(station,year,data.first);
      if(!row)continue;
      total++;
      if(!groups.has(row.cold))groups.set(row.cold,[]);
      const matches=groups.get(row.cold);
      for(const prev of matches){
        const [a,b]=[prev,row].sort((x,y)=>x.id.localeCompare(y.id));
        pairs.push({a,b,id:a.id+'-'+b.id,gap:Math.abs(a.longest-b.longest)});
      }
      matches.push(row);
    }
  }
  pairs.sort((x,y)=>Number(y.a.station===y.b.station)-Number(x.a.station===x.b.station)||y.gap-x.gap||x.id.localeCompare(y.id));
  return {total,pairs};
}
export function selected(pairs,params){
  const requested=params.get('thaw');
  const match=pairs.find(p=>p.id===requested) || pairs.find(p=>p.id===defaultMatch) || pairs[0];
  if(!match)return null;
  const {a,b}=match;
  const days=[...(a.days.size>=b.days.size?a:b).days.keys()];
  const boundary=days.find((key,i)=>days[i+1]===a.start && b.days.get(key)?.low>0 && a.days.get(key)?.low<=0);
  const day=days.includes(params.get('day')) ? params.get('day') : boundary ||
    days.find(key=>a.days.get(key)?.low<=0 && b.days.get(key)?.low>0) || days[0];
  return {match,days,day,mode:params.get('show')==='count'?'count':'span',
    missing:requested!==null && requested!==match.id};
}
export function linked({match,mode,day}){
  const query=new URLSearchParams({thaw:match.id});
  if(mode==='count')query.set('show','count');
  query.set('day',day);
  return '?'+query+'#thaw';
}
