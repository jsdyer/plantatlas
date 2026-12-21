// UTC arithmetic is used for calendar labels only. The observations retain local dates.
const DAY = 86400000;
const fmt = new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',timeZone:'UTC'});
export const dateLabel = date => fmt.format(date);
export function replay(station,first,last,month,day,a,b){
  if (![a,b].every(n=>Number.isInteger(n)&&n>=1&&n<=365)) throw Error('Use 1–365 whole days for each maturity period.');
  const end=Math.max(a,b),rows=[],base=Date.UTC(first,0,1),est=new Set(station.estimated);
  for(let year=last;year>=first;year--){
    const date=new Date(Date.UTC(year,month-1,day));
    if(date.getUTCMonth()!==month-1){rows.push({year,missing:'No such date'});continue}
    const start=(date-base)/DAY;
    if(start+end>=station.minimum.length){rows.push({year,missing:'Outside archive'});continue}
    const values=station.minimum.slice(start,start+end+1);
    const missing=values.filter(v=>v===null).length;
    if(missing){rows.push({year,missing:missing+' missing day'+(missing===1?'':'s')});continue}
    const index=values.findIndex(v=>v<=0);
    const low=Math.min(...values);
    const minDay=values.indexOf(low);
    rows.push({year,low,minDate:dateLabel(+date+minDay*DAY),estimated:values.filter((v,i)=>est.has(start+i)).length,
      frost:index<0?null:dateLabel(+date+index*DAY),offset:index,
      a:index<0||index>a,b:index<0||index>b,
      aDate:dateLabel(+date+a*DAY),bDate:dateLabel(+date+b*DAY)});
  }
  const complete=rows.filter(r=>!r.missing);
  return {rows,total:complete.length,a:complete.filter(r=>r.a).length,b:complete.filter(r=>r.b).length};
}

// Propose a maturity interval, never treat germination days as maturity.
export function packet(text){
  const raw=text.toLowerCase().replace(/\s+/g,' ');
  const range='(\\d{1,3})(?:\\s*(?:[-–—]|to|à)\\s*(\\d{1,3}))?';
  const match=raw.match(new RegExp('(?:days? to (?:maturity|harvest)|maturity|matures? in|maturité|récolte)\\s*[:=-]?\\s*'+range+'(?!\\d)'))||
    raw.match(new RegExp('\\b'+range+'\\s*(?:days?|jours?)\\s+(?:to (?:maturity|harvest)|(?:from|after) (?:transplant|sow)|avant (?:la )?(?:maturité|récolte))'));
  const sow=/sowing|direct sow|from seed|semis/.test(raw);
  const transplant=/transplant|repiquage/.test(raw);
  const basis=transplant===sow?'':sow?'sow':'transplant';
  if(!match||+match[1]<1||+match[1]>365||(match[2]&&(+match[2]<+match[1]||+match[2]>365)))return {basis};
  return {basis,a:+match[1],b:match[2]?+match[2]:null};
}
