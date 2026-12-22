import {useState} from 'react';
import type {List2_EngineersRead as Engineer} from '../../generated/models/List2_EngineersModel';
import {engineerId,type Booking} from '@/lib/planner-rules';
import {crewCount} from '@/lib/forward-day';
import {pretty} from '@/lib/manual-allocation';
import {TableCell,TableHead,TableRow} from './ui/table';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from './ui/dialog';
import {Button} from './ui/button';
import {ProjectColourBadge} from './project-colour-badge';

// A read-only exception section. These are visits, not synthetic project register rows.
export function UnlinkedVisits({visible,days,engineers,complete}:{visible:[string,Map<string,Booking[]>][],days:string[],engineers:Engineer[],complete:boolean}){
 const [pick,setPick]=useState<{job:string;d:string}|null>(null);
 if(!visible.length)return null;
 const rows=pick?visible.find(([job])=>job===pick.job)?.[1].get(pick.d)??[]:[];
 const person=(b:Booking)=>b.Engin?.Value||engineers.find(e=>e.ID===engineerId(b))?.Title||'Engineer not recorded';
 return <><TableRow className="sheet-section"><TableHead colSpan={days.length+1}><span className="sheet-stuck">Protean visits without a project link</span></TableHead></TableRow>
 {visible.map(([job,map])=><TableRow key={job}><TableHead scope="row" className="sheet-identity"><ProjectColourBadge number={job}/><small className="block font-normal text-muted-foreground">Unlinked Protean job</small></TableHead>{days.map(d=>{const items=map.get(d)??[];if(!items.length)return <TableCell key={d} className="sheet-cell"/>;
 const count=crewCount(items),desc=`Job ${job} · ${pretty(d)} · Imported from Protean, project link missing · ${items.map(b=>`${person(b)}: ${b.Hoursperday??8} hours`).join('; ')}${complete?'':' · Loaded visits only'}`;
 return <TableCell key={d} className="sheet-cell"><button type="button" className="allocation-cell unmarked" title={desc} aria-label={desc} onClick={()=>setPick({job,d})}>{count}{!complete&&'+'}</button></TableCell>;})}</TableRow>)}
 <Dialog open={!!pick} onOpenChange={v=>{if(!v)setPick(null);}}><DialogContent><DialogTitle>Protean visits · job {pick?.job}</DialogTitle><DialogDescription>{pick&&pretty(pick.d)}. These visits have a job number but no SharePoint project link. They count on the engineer’s schedule, not in the project register totals.</DialogDescription>
 <ul className="divide-y text-sm">{rows.map(b=><li className="py-2" key={b.ID}>{person(b)} · {b.Hoursperday??8} hours · Protean</li>)}</ul>{!complete&&<p className="text-xs">Only loaded visits are shown.</p>}<Button type="button" variant="outline" onClick={()=>setPick(null)}>Close</Button></DialogContent></Dialog></>;
}
