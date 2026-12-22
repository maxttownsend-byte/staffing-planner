import {manualPlan} from './forward-day';
import {engineerId,projectId,type Booking,type ProjectDay} from './planner-rules';
import type {Lists_ProjectsRead as Project} from '../../generated/models/Lists_ProjectsModel';
export const normal=(v:unknown)=>typeof v==='string'?v.normalize('NFKD').replace(/\p{M}/gu,'').trim().toLowerCase():'';
export const matchesProject=(p:Project,q:string)=>normal(q).split(/\s+/).every(w=>[p.Title,p.Site,p.Description].some(v=>normal(v).includes(w)));
// An intermediate state such as "Awaiting Complete" is NOT complete.
export function isLive(status:unknown){const s=normal(status).replace(/^\d+\s*[.\-:)–]\s*/, '').replace(/^(?:job|project|works?)\s*[:-]?\s+/,'');return !/^(?:complete(?:d)?|closed|cancelled|canceled|invoiced)$/.test(s);}
export const metricLabels={total:'All projects',active:'Busy this view',unplanned:'Planned, not in Protean',uncrewed:'Needs people'} as const;
export type Metric=keyof typeof metricLabels;
export type Activity=ReturnType<typeof indexActivity>;
export function indexActivity(dates:string[],bookings:Booking[],plans:ProjectDay[],bookingsComplete:boolean){
 const inView=new Set(dates),byDay=new Map<number,Map<string,{crew:boolean;plan:boolean;confirmed:boolean;imported:Set<number>;manual:Set<number>}>>();
 const cell=(id:number,date:string)=>{let project=byDay.get(id);if(!project){project=new Map();byDay.set(id,project);}let c=project.get(date);if(!c){c={crew:false,plan:false,confirmed:false,imported:new Set(),manual:new Set()};project.set(date,c);}return c;};
 for(const row of bookings){const id=projectId(row);if(id==null||!row.StartDate||normal(row.Status?.Value)==='cancelled')continue;const from=row.StartDate.slice(0,10),to=(row.EndDate||row.StartDate).slice(0,10);for(const d of dates)if(d>=from&&d<=to){const c=cell(id,d);const e=engineerId(row);if(e!=null){c.crew=true;if(row.Source?.Value==='Protean')c.imported.add(e);if(manualPlan(row))c.manual.add(e);}}}
 for(const row of plans){const id=row.Project?.Id??row['Project#Id'],d=row.Day?.slice(0,10);if(id==null||!d||!inView.has(d))continue;const c=cell(id,d),mark=normal(row.DayStatus?.Value);if(mark)c.plan=true;if(mark==='confirmed'||mark==='key date')c.confirmed=true;}
 const active=new Set(byDay.keys()),unplanned=new Set<number>(),uncrewed=new Set<number>();for(const [id,ds] of byDay)for(const c of ds.values()){if(bookingsComplete&&[...c.manual].some(e=>!c.imported.has(e)))unplanned.add(id);if(bookingsComplete&&c.confirmed&&!c.crew)uncrewed.add(id);}
 return {byDay,active,unplanned,uncrewed};
}
const prefKey='staffing-planner.allocation.activity-only.v1';
export function activityPreference(){try{return localStorage.getItem(prefKey)!=='off';}catch{return true;}}
export function rememberActivity(on:boolean){try{localStorage.setItem(prefKey,on?'on':'off');}catch{/* Storage is optional; the choice still applies for this visit. */}}
