import {engineerId,projectId,covers,type Booking} from './planner-rules';

// A display reference, not a SharePoint project ID and never a write target.
// Require two agreeing source fields; never group on site, engineer, or a guessed name.
export function importJobNumber(b:Booking){
 if(b.Source?.Value!=='Protean'||b.AllocationType?.Value)return undefined;
 const key=/^(\d{5,15})-\d+$/.exec(b.ProteanKey?.trim()??'')?.[1];
 const title=/(?:^|\s[-–—]\s+)(\d{5,15})$/.exec(b.Title?.trim()??'')?.[1];
 const link=b.Project0?.Value?.trim();
 return key&&key===title&&(!link||link===key)?key:undefined;
}
export function unlinkedDays(books:Booking[],days:string[]){
 const groups=new Map<string,Map<string,Booking[]>>();
 for(const row of books){if(projectId(row)!=null||!row.StartDate)continue;const job=importJobNumber(row);if(!job)continue;
  for(const d of days)if(covers(row,d)){let map=groups.get(job);if(!map){map=new Map();groups.set(job,map);}const found=map.get(d);if(found)found.push(row);else map.set(d,[row]);}
 }return [...groups.entries()].sort(([a],[b])=>a.localeCompare(b,'en-GB',{numeric:true}));
}
export const manualPlan=(b:Booking)=>b.Source?.Value==='Manual'&&['Preliminary','Planned'].includes(b.Status?.Value??'');
export const crewCount=(rows:Booking[])=>new Set(rows.map(engineerId).filter(x=>x!=null)).size;
export function planDay(marks:string[],count:number,crewComplete:boolean,marksComplete:boolean){
 const label=marks.length===1?marks[0]:'';
 const tone=label==='Preliminary'?'preliminary':label==='Confirmed'?'confirmed':label==='Key date'?'key-date':'';
 const ambiguous=marks.length>1||(!tone&&marks.some(Boolean));
 const needs=crewComplete&&count===0&&(tone==='confirmed'||tone==='key-date');
 if(ambiguous)return {tone:'uncertain',word:'Check project day marks',needs:false,display:count?`${count}${crewComplete?'':'+'}`:'?'};
 const word=tone?label:!marksComplete?'Project day mark not yet verified':count?'Engineers booked, no project day mark':'Not marked';
 return {tone:tone||(count?(marksComplete?'unmarked':'uncertain'):'blank'),word,needs,display:count?`${count}${crewComplete?'':'+'}`:needs?'0 !':tone?(crewComplete?'0':'?'):''};
}
