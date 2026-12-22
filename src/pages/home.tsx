import {importJobNumber} from '@/lib/forward-day';
import {RefreshControl} from '@/components/refresh-control';
import {useSharePointRefresh} from '@/hooks/use-sharepoint-refresh';
import {ProjectFinder} from '@/components/project-finder';
import {useForwardRegister,useJobNumber,JobNumberStatus} from '@/components/forward-register';
import {unionProjects} from '@/lib/forward-register';
import {activityPreference,rememberActivity,matchesProject,isLive,indexActivity,metricLabels,type Metric} from '@/lib/allocation-view';
import {scheduleProjects} from '@/lib/project-register';
import { Fragment, useState,useRef,useMemo } from 'react';
import {AllocationPanel} from '@/components/allocation-panel';
import {AllocationGrid,type Target} from '@/components/allocation-grid';
import {weekOf} from '@/lib/planner-rules';
import {LiveStatus} from '@/components/live-status';
import { CalendarDays, ChevronLeft, ChevronRight, SlidersHorizontal, CalendarRange, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { safeUrl } from '@/lib/safe-url';
import { List2_EngineersService as E,List3_BookingsService as B,ProjectDaysService as D } from '../../generated';
import type { List3_BookingsRead } from '../../generated/models/List3_BookingsModel';
import {useScheduleRows} from '@/components/schedule-rows';
import { displayValue as val } from '@/lib/connector-safety';
const add=(d:string,n:number)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
const fmt=(d:string,opts:Intl.DateTimeFormatOptions)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{...opts,timeZone:'UTC'});
const monday=weekOf;
const bookingsListUrl='https://contoso.sharepoint.com/sites/PowerApps/Lists/List%203%20%20Bookings';
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Europe/London'});
const btn='h-auto whitespace-normal'; const field='rounded-md border border-control-border bg-background px-3 py-2 text-sm';
export function HomePage(){
 const reload=useSharePointRefresh();
 const [start,setStart]=useState(()=>monday(today())),[weeks,setWeeks]=useState(6),[search,setSearch]=useState(''),[active,applyActive]=useState(activityPreference),[mode,setMode]=useState<'Projects'|'Engineers'|'Both'>('Both');
 const [status,setStatus]=useState<'Live'|'All'>('Live'),[metric,setMetric]=useState<Metric|null>(null);
 function setActive(on:boolean){applyActive(on);rememberActivity(on);setMetric(null);}
 function changeSearch(value:string){setPickedId(undefined);setMetric(null);setSearch(value);}
 const projects=useForwardRegister();const [pickedId,setPickedId]=useState<number|undefined>();const scheduleStart=useRef<HTMLHeadingElement>(null);
 const end=add(start,weeks*7-1);
 return <div className="space-y-5 p-4 sm:p-8"><div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-semibold tracking-tight">Staffing schedule</h1><p className="mt-1 text-sm text-muted-foreground">{fmt(start,{day:'numeric',month:'long',year:'numeric'})} – {fmt(end,{day:'numeric',month:'long',year:'numeric'})}</p></div><div className="flex flex-wrap items-center gap-2"><Button className={btn} variant="outline" aria-label="Previous week" onClick={()=>setStart(add(start,-7))}><ChevronLeft/></Button><Button className={btn} variant="outline" onClick={()=>setStart(monday(today()))}>Today</Button><Button className={btn} variant="outline" aria-label="Next week" onClick={()=>setStart(add(start,7))}><ChevronRight/></Button><select className={field} aria-label="Weeks displayed" value={weeks} onChange={e=>setWeeks(Number(e.target.value))}>{[2,4,6,8,12].map(n=><option key={n} value={n}>{n} weeks</option>)}</select></div></div>
 <ProjectFinder register={projects} searchValue={search} onQueryChange={changeSearch} action="Show on schedule" onPick={p=>{setPickedId(p.ID);setSearch(p.Title?.trim()||'');setMode('Projects');if(!isLive(p.Status))setStatus('All');setMetric(null);requestAnimationFrame(()=>scheduleStart.current?.focus());}}/>
 <div className="flex flex-wrap items-end gap-x-6 gap-y-4 rounded-lg border bg-card p-4"><label className="grid gap-1.5 text-xs font-semibold">Week starting<input type="date" className={field} value={start} onChange={e=>{if(/^\d{4}-\d{2}-\d{2}$/.test(e.target.value))setStart(monday(e.target.value));}}/></label><fieldset><legend className="mb-1 text-xs font-semibold">Schedule rows</legend><div className="flex flex-wrap gap-1">{(['Projects','Engineers','Both'] as const).map(v=><Button type="button" size="sm" variant={mode===v?'default':'outline'} key={v} aria-pressed={mode===v} onClick={()=>setMode(v)}>{v}</Button>)}</div></fieldset>{mode!=='Engineers'&&<label className="grid gap-1 text-xs font-semibold">Project status<select className={field} value={status} onChange={e=>setStatus(e.target.value as 'Live'|'All')}><option>Live</option><option>All</option></select></label>}</div>
 <Schedule reload={reload} pickedId={pickedId} scheduleStart={scheduleStart} clearPick={()=>{setPickedId(undefined);setSearch('');}} projects={projects} resetFilters={()=>{setStatus('All');setMetric(null);setMode('Projects');}} key={JSON.stringify([start,weeks])} {...{start,end,weeks,search,active,setActive,mode,status,metric,setMetric}}/></div>;
}
function Schedule({reload,status,metric,setMetric,pickedId,clearPick,scheduleStart,start,end,weeks,search,active,setActive,mode,projects,resetFilters}:{reload:ReturnType<typeof useSharePointRefresh>,status:'Live'|'All',metric:Metric|null,setMetric:(v:Metric|null)=>void,pickedId?:number,clearPick:()=>void,scheduleStart:React.RefObject<HTMLHeadingElement|null>,projects:ReturnType<typeof useForwardRegister>,resetFilters:()=>void,mode:'Projects'|'Engineers'|'Both',start:string,end:string,weeks:number,search:string,active:boolean,setActive:(v:boolean)=>void}){
 const engineers=useScheduleRows('Engineers','List2_EngineersService.getAll',E.getAll,'Active eq 1');const exact=useJobNumber(search);const hits=exact.result.isSuccess?exact.result.data:[];const projectChoices=unionProjects(projects.rows??[],hits);const until=add(end,1)+'T00:00:00Z',since=start+'T00:00:00Z';
 const bookings=useScheduleRows('Bookings','List3_BookingsService.getAll',B.getAll,`StartDate lt '${until}' and (EndDate ge '${since}' or (EndDate eq null and StartDate ge '${since}'))`);const plan=useScheduleRows('Project days','ProjectDaysService.getAll',D.getAll,`Day ge '${since}' and Day lt '${until}'`);
 const sources=[engineers,projects,bookings,plan];const loadMore=()=>sources.forEach(s=>s.extend());const more=sources.some(s=>s.canExtend);const ready=sources.every(s=>s.rows!==undefined);const partial=sources.some(s=>s.partial||s.error);const failed=sources.some(s=>s.error);const refresh=()=>sources.forEach(s=>void s.refresh());const days=useMemo(()=>Array.from({length:weeks*7},(_,i)=>add(start,i)),[start,weeks]);const needle=search.trim().toLowerCase();const match=(v:unknown)=>val(v).toLowerCase().includes(needle);
 const bs=(bookings.rows??[]).filter(b=>b.Status?.Value!=='Cancelled');const eid=(b:List3_BookingsRead)=>b.Engin?.Id??b['Engin#Id'];
 const es=(engineers.rows??[]).filter(e=>e.ID!=null&&e.Active&&(match(e.Title)||bs.some(b=>eid(b)===e.ID&&match(b.Project0?.Value||importJobNumber(b))))).sort((a,b)=>val(a.Title).localeCompare(val(b.Title)));
 const index=useMemo(()=>indexActivity(days,bookings.rows??[],plan.rows??[],!bookings.partial),[days,bookings.rows,plan.rows,bookings.partial]);
 const query=search;const searching=!!query.trim()||pickedId!=null;
 const base=scheduleProjects(projectChoices).filter(p=>(status==='All'||isLive(p.Status))&&(pickedId!=null?p.ID===pickedId:matchesProject(p,query)));
 const current=metric??(active&&!searching?'active':'total');
 const counts={total:base.length,active:0,unplanned:0,uncrewed:0};for(const p of base)for(const k of ['active','unplanned','uncrewed'] as const)if(index[k].has(p.ID!))counts[k]++;
 const ps=base.filter(p=>current==='total'||index[current].has(p.ID!));
 const summaryPartial=projects.partial||bookings.partial||plan.partial;
 function number(k:Metric){if(!projects.rows||(k!=='total'&&(!bookings.rows||!plan.rows))||(k==='unplanned'&&bookings.partial)||(k==='uncrewed'&&bookings.partial))return '—';return String(counts[k])+((k==='total'?projects.partial:summaryPartial)?'+':'');}
 const [selection,setSelection]=useState<Target|null>(null),[receipt,setReceipt]=useState({count:0,seq:0});const opener=useRef<HTMLElement|null>(null);function select(target:Target|null){if(!selection&&target&&document.activeElement instanceof HTMLElement)opener.current=document.activeElement;setSelection(target);if(!target)requestAnimationFrame(()=>{(opener.current?.isConnected?opener.current:scheduleStart.current)?.focus();});}
 return <section className="min-w-0 rounded-lg border bg-card"><div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"><h2 ref={scheduleStart} tabIndex={-1} className="flex items-center gap-2 text-lg font-semibold"><CalendarRange size={20}/>Allocation planner</h2>{pickedId!=null&&<Button type="button" variant="outline" size="sm" onClick={clearPick}>Clear project selection</Button>}<div className="ml-auto flex flex-wrap gap-2">
 <Button className={btn} disabled={!ready||failed} onClick={()=>select({kind:'booking',from:start,to:start,engineers:[]})}>Book a job</Button>
 <Button asChild variant="outline" className={btn}>
   <a href={safeUrl(bookingsListUrl)} target="_blank" rel="noopener noreferrer">
     Open bookings in SharePoint<ExternalLink aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span>
   </a>
 </Button>
 <RefreshControl {...reload}/></div></div><LiveStatus className="not-sr-only px-4 text-sm">{receipt.seq?`Saved ${receipt.count} ${receipt.count===1?'change':'changes'}. Save ${receipt.seq}.`:''}</LiveStatus>
 <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2 text-xs"><span className="flex items-center gap-2"><CalendarDays size={15}/>Monday–Sunday</span>{mode!=='Engineers'&&<label className="flex items-center gap-2"><input type="checkbox" checked={metric?metric!=='total':active} onChange={e=>{setActive(e.target.checked);loadMore();}}/>Only projects with activity in view</label>}</div>
 {mode!=='Engineers'&&<><div className="px-4"><JobNumberStatus lookup={exact} excluded={!!hits[0]&&!ps.some(p=>p.ID===hits[0].ID)} onReset={resetFilters}/></div>
 <section aria-label="Projects summary" title="Distinct projects matching the status and search. Staffing gaps are checked one date at a time." className="border-b px-4 py-3"><div className="flex flex-wrap items-center gap-2"><h3 className="mr-2 text-sm font-semibold">Projects</h3>{(Object.keys(metricLabels) as Metric[]).map(k=><Button type="button" size="sm" variant={current===k?'default':'outline'} aria-pressed={current===k} key={k} onClick={()=>{setMetric(metric===k?null:k);loadMore();}}><strong className="tabular-nums">{number(k)}</strong> {metricLabels[k]}</Button>)}</div><p className="mt-1 text-xs text-muted-foreground">{searching&&!metric?'Search includes projects without activity.':metric?'Summary filter: '+metricLabels[metric]+'.':''}{summaryPartial?' Counts are partial until the remaining records are loaded.':''}</p></section></>}
 {partial&&ready&&<div className="flex flex-wrap items-center gap-2 px-4 py-2 text-xs" role="status">{failed?'A list could not be refreshed.':'More records may be available. Load more to check the full view.'}{more&&<Button size="sm" variant="outline" onClick={loadMore}>Load more into this view</Button>}</div>}
 <AllocationGrid marksComplete={!plan.partial&&!plan.error} unlinkedFilter={pickedId==null&&(current==='total'||current==='active')?search:null} loadMore={loadMore} key={JSON.stringify([mode,status,search,pickedId,current])} days={days} today={today()} engineers={es} projects={ps} catalog={projectChoices} bookings={bs} planned={plan.rows??[]} mode={mode} ready={ready} failed={failed} partial={partial} complete={!bookings.partial&&!bookings.error} open={select}/>
 {sources.map((s,i)=><Fragment key={i}>{s.notice}</Fragment>)}<div className="flex items-center gap-2 border-t px-4 py-3 text-xs text-muted-foreground"><SlidersHorizontal size={14}/>Refreshes every 10 minutes and when you return to this tab</div>{selection&&<AllocationPanel expandSearch={projects.expandForSearch} onBooked={b=>bookings.reconcile(b,b.StartDate.slice(0,10)<=end&&(b.EndDate||b.StartDate).slice(0,10)>=start)} registerControls={projects.nav} key={selection.kind+String(selection.old?.ID??'')} target={selection} engineers={engineers.rows??[]} moreEngineers={engineers.canExtend} loadEngineers={engineers.extend} projects={projectChoices} close={()=>select(null)} open={select} refresh={refresh} saved={count=>setReceipt(r=>({count,seq:r.seq+1}))}/>}</section>;
}
