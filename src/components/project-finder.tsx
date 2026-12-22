import {ProjectColourBadge} from './project-colour-badge';
import {useId, useRef, useState} from 'react';
import {Search} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import type {useForwardRegister} from '@/components/forward-register';
import {matchesProject,normal as normalized} from '@/lib/allocation-view';
import type {Lists_ProjectsRead as Project} from '../../generated/models/Lists_ProjectsModel';

const pageSize=8;
export function ProjectFinder({register,action,onPick,onQueryChange,searchValue}:{onQueryChange?:(value:string)=>void;searchValue?:string;register:ReturnType<typeof useForwardRegister>;action:'Show on schedule'|'Edit project';onPick:(p:Project)=>void}){
 const [localQuery,setQuery]=useState(''),[page,setPage]=useState(0);
 const id=useId(),input=useRef<HTMLInputElement>(null);
 const query=searchValue??localQuery,term=normalized(query);
 const matches=term?(register.rows??[]).filter(p=>matchesProject(p,query)).sort((a,b)=>Number(normalized(b.Title)===term)-Number(normalized(a.Title)===term)||normalized(a.Site).localeCompare(normalized(b.Site),'en-GB')||normalized(a.Title).localeCompare(normalized(b.Title),'en-GB',{numeric:true})||(a.ID??0)-(b.ID??0)):[];
 const last=Math.max(0,Math.ceil(matches.length/pageSize)-1),index=Math.min(page,last),start=index*pageSize;
 function change(value:string){setQuery(value);onQueryChange?.(value);setPage(0);if(value.trim())register.expandForSearch();}
 return <section role="search" aria-labelledby={id+'-label'} className="min-w-0 rounded-lg border bg-card p-4">
  <label id={id+'-label'} htmlFor={id} className="font-semibold">Search projects</label>
  <div className="mt-2 flex items-center gap-2"><div className="relative min-w-0 flex-1"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-2.5 size-4"/><Input ref={input} id={id} type="search" autoComplete="off" placeholder={onQueryChange?"Job number, project name, site or engineer":"Job number, site or project description"} className="pl-9" value={query} onChange={e=>change(e.target.value)}/></div>{query&&<Button variant="outline" type="button" onClick={()=>{change('');input.current?.focus();}}>Clear search</Button>}</div>
  {term&&<div className="mt-3"><p role="status" className="text-sm">{register.partial?(register.searchBusy?'Searching the project register…':register.error?'Search incomplete. The register could not be read.':'Search incomplete. Not all register pages have been checked.'):(matches.length?`${matches.length} matching project${matches.length===1?'':'s'}`:'No matching projects in the register.')}{register.partial&&matches.length>0?` ${matches.length} found so far.`:''}</p>
  {register.partial&&!register.searchBusy&&register.nav}
  {!!matches.length&&<ul className="mt-2 divide-y border-y" aria-label="Project search results">{matches.slice(start,start+pageSize).map(p=>{const hidden=p.Planner===false;return <li key={p.ID} className="flex flex-wrap items-center justify-between gap-2 py-2"><div className="min-w-0 flex-1 text-sm"><ProjectColourBadge project={p}/>{p.Site&&<span> · {p.Site}</span>}<div className="text-xs text-muted-foreground">{[p.Description,hidden?'Hidden from planner':''].filter(Boolean).join(' · ')}</div></div>{action==='Edit project'||!hidden?<Button type="button" size="sm" variant="outline" aria-label={`${action}: ${p.Title||'project'} · ${p.Site||'No site'}`} onClick={()=>{if(action==='Show on schedule')change('');onPick(p);}}>{action}</Button>:null}</li>;})}</ul>}
  {last>0&&<div className="mt-2 flex flex-wrap items-center gap-2 text-xs"><span>{start+1}–{Math.min(start+pageSize,matches.length)} of {matches.length}</span><Button variant="outline" size="sm" disabled={!index} onClick={()=>setPage(index-1)}>Previous matches</Button><Button variant="outline" size="sm" disabled={index>=last} onClick={()=>setPage(index+1)}>Next matches</Button></div>}
  </div>}
 </section>;
}
