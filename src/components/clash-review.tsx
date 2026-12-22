import {useRef,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {List3_BookingsService as B,Lists_ProjectsService as P} from '../../generated';
import type {Lists_ProjectsRead as Project} from '../../generated/models/Lists_ProjectsModel';
import {sharePointRead} from '@/hooks/use-sharepoint-refresh';
import {absenceLabel,projectId,PlannerIssue,type Booking} from '@/lib/planner-rules';
import {accepted} from '@/lib/planner-writes';
import {canEditDayHours,changeDayApproval,dayClash,dayHours,rowsForDay,saveDayHours,singleDay} from '@/lib/clash-review';
import {useScheduleRows} from './schedule-rows';
import {Dialog,DialogContent,DialogDescription,DialogTitle} from './ui/dialog';
import {Button} from './ui/button';
import {LiveStatus} from './live-status';
import {ConnectorErrorState} from './states';

export type ReviewDay={engineer:number,name:string,date:string};
function JobLabel({row,known}:{row:Booking;known?:Project}){
 const id=projectId(row);const q=useQuery({...sharePointRead,queryKey:['Staffing Planner','SHJPowerApps','clash project',id],enabled:!!id&&!known,retry:false,queryFn:async()=>{
   const job=accepted('Lists_ProjectsService.get',await P.get(String(id)));if(job?.ID!==id||!job)throw Error('Project could not be verified');return job;
 }});const job=known??q.data;
 return <div><strong>{job?.Title||row.Project0?.Value||row.Title||absenceLabel(row.AllocationType?.Value||'No job')}</strong>{job?.Description&&<span> · {job.Description}</span>}
 <div className="text-xs text-muted-foreground">Site: {job?.Site||(!id?'Not applicable':job?'Not recorded':q.isError?'Unavailable':'Loading…')}</div></div>;
}
export function ClashReview({target,catalog,close,refresh}:{target:ReviewDay;catalog:Project[];close:()=>void;refresh:()=>void}){
 const {engineer,name,date}=target;const start=date+'T00:00:00Z';const end=new Date(Date.parse(start)+86400000).toISOString();
 const read=useScheduleRows('Day bookings','List3_BookingsService.getAll',B.getAll,`StartDate lt '${end}' and (EndDate ge '${start}' or (EndDate eq null and StartDate ge '${start}'))`);
 const rows=rowsForDay(read.rows??[],engineer,date),ready=!!read.rows&&!read.partial&&!read.error;
 const [draft,setDraft]=useState<{row:Booking,text:string}|null>(null),[busy,setBusy]=useState(false),[issue,setIssue]=useState(''),[error,setError]=useState<{value:unknown}|null>(null),[receipt,setReceipt]=useState({seq:0,text:''});
 const lock=useRef(false),heading=useRef<HTMLHeadingElement>(null);
 const amount=Number(draft?.text);const valid=!!draft&&!!draft.text.trim()&&amount>=0.01&&amount<=24&&amount!==(draft.row.Hoursperday??8)&&ready&&rows.some(r=>r.ID===draft.row.ID&&canEditDayHours(r,engineer,date));
 async function save(){if(!draft||!valid||lock.current)return;lock.current=true;heading.current?.focus();setBusy(true);setIssue('');setError(null);
  try{const changed=await saveDayHours(draft.row,engineer,date,amount);if(changed)setReceipt(x=>({seq:x.seq+1,text:'Manual booking hours saved'}));setDraft(null);}
  catch(e){setIssue(e instanceof PlannerIssue?e.message:'Save not confirmed. Refresh and check this booking before retrying.');if(!(e instanceof PlannerIssue))setError({value:e});setDraft(null);}
  finally{await read.refresh({cancelRefetch:false});refresh();lock.current=false;setBusy(false);}}
 const over=dayHours(rows)>8,anyAccepted=rows.some(r=>r.ClashOK===true),canMark=ready&&over&&rows.some(r=>r.ClashOK!==true),canUndo=ready&&anyAccepted;
 const unsafe=(yes:boolean)=>rows.some(r=>(r.ClashOK===true)!==yes&&!singleDay(r,date));
 async function approve(yes:boolean){
  if(lock.current||draft||!(yes?canMark:canUndo)||unsafe(yes))return;
  lock.current=true;heading.current?.focus();setBusy(true);setIssue('');setError(null);
  let done=0;
  try{const count=await changeDayApproval(rows,engineer,date,yes,async()=>{
    const q=await read.refresh({cancelRefetch:false});if(!q.isSuccess||q.fetchStatus!=='idle'||!q.data||q.data.invalid||q.data.next)throw new PlannerIssue('The full day could not be verified. Reload the day before continuing.');return rowsForDay(q.data.rows,engineer,date);
   },n=>{done=n;});
   if(count)setReceipt(x=>({seq:x.seq+1,text:`${yes?'Marked as OK':'Undid acceptance'} on ${count} booking${count===1?'':'s'}`}));
  }catch(e){setIssue(`${done} flag changes confirmed. ${e instanceof PlannerIssue?e.message:'Stopped at the first unconfirmed change. Inspect the refreshed bookings before retrying.'}`);if(!(e instanceof PlannerIssue))setError({value:e});}
  finally{await read.refresh({cancelRefetch:false});refresh();lock.current=false;setBusy(false);}
 }
 return <Dialog open onOpenChange={open=>{if(!open&&!lock.current)close();}}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg"><DialogTitle tabIndex={-1} ref={heading}>Review day bookings</DialogTitle>
 <DialogDescription>{name} · {new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(start))}</DialogDescription>
 {read.rows&&<p className="text-sm font-semibold">{dayHours(rows)} h {ready?'total':'loaded so far'}{ready&&over?(dayClash(rows,true)==='accepted'?' · Accepted':' · Over 8 hours'):''}</p>}
 {!read.rows&&!read.error&&<p role="status">Loading bookings…</p>}{read.notice}
 {!ready&&read.rows&&<p className="text-sm">The full day has not yet been verified. {read.canExtend&&<Button size="sm" variant="outline" onClick={read.extend}>Load more day bookings</Button>}</p>}
 {ready&&!rows.length&&<p>No current bookings for this engineer on this date.</p>}
 <ul aria-label="Bookings for this engineer and day" className="divide-y text-sm">{rows.map(row=>{const editable=canEditDayHours(row,engineer,date),editing=draft?.row.ID===row.ID;return <li key={row.ID} className="grid gap-2 py-2"><JobLabel row={row} known={catalog.find(p=>p.ID===projectId(row))}/>
 <div className="flex flex-wrap items-center justify-between gap-2"><span>Source: {row.Source?.Value||'Not recorded'} · {row.Hoursperday??8} h{row.Hoursperday==null?' (planner default)':''}{row.ClashOK===true?' · Marked OK':''}</span>
 {editable&&!editing&&<Button type="button" size="sm" variant="outline" disabled={!ready||busy||draft!==null} aria-label={`Edit hours for booking ${row.ID}`} onClick={()=>{setIssue('');setError(null);setDraft({row,text:String(row.Hoursperday??8)});}}>Edit hours</Button>}</div>
 {editing&&draft&&<form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();void save();}}><label>Hours per day<input autoFocus type="number" min="0.01" max="24" step="any" className="block w-24 rounded border bg-background px-2 py-1" value={draft.text} disabled={busy} onChange={e=>setDraft({...draft,text:e.target.value})}/></label><Button type="submit" size="sm" disabled={!valid||busy}>Save hours</Button><Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>setDraft(null)}>Cancel</Button></form>}
 {row.Source?.Value==='Manual'&&!editable&&<small>Hours cannot be changed here: this booking spans other dates or its ownership could not be verified.</small>}</li>;})}</ul>
 <div className="flex flex-wrap gap-2"><Button type="button" disabled={!canMark||unsafe(true)||busy||!!draft} onClick={()=>void approve(true)}>Mark as OK</Button><Button type="button" variant="outline" disabled={!canUndo||unsafe(false)||busy||!!draft} onClick={()=>void approve(false)}>Undo</Button></div>
 {((canMark&&unsafe(true))||(canUndo&&unsafe(false)))&&<p className="text-xs">A booking spans more than one day. An action that would change another date is unavailable.</p>}
 <LiveStatus className="not-sr-only">{receipt.seq?`${receipt.text} · change ${receipt.seq}.`:''}</LiveStatus>{issue&&<p role="alert">{issue}</p>}{error&&<ConnectorErrorState error={error.value} connector="Bookings"/>}
 <Button type="button" variant="outline" disabled={busy} onClick={close}>Close</Button></DialogContent></Dialog>;
}
