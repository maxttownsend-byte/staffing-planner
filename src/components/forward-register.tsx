import {sharePointRead} from '@/hooks/use-sharepoint-refresh';
import {useState} from 'react';
import {keepPreviousData,useQuery} from '@tanstack/react-query';
import {Lists_ProjectsService as Projects} from '../../generated';
import {Button} from '@/components/ui/button';
import {ConnectorErrorState} from '@/components/states';
import {exactNumber,readExactJob,readRegisterPrefix} from '@/lib/forward-register';
import {Link} from 'react-router-dom';
const root=['Staffing Planner','SHJPowerApps','Lists_ProjectsService.getAll'];
export function useForwardRegister(){
 const [path,setPath]=useState<string[]>([]);const [previous,setPrevious]=useState<Awaited<ReturnType<typeof readRegisterPrefix>>>();
 const [searchDepth,setSearchDepth]=useState(1);
 const q=useQuery({...sharePointRead,queryKey:[...root,'forward register','ID asc',100,path,searchDepth],queryFn:()=>readRegisterPrefix(Projects.getAll,path.length+searchDepth),retry:false,placeholderData:keepPreviousData});
 const page=q.data??previous;const next=page?.more;const locked=q.isFetching||q.isPlaceholderData;const partial=!page||!!next||!!page.invalid||q.isError;
 const nav=<div className="flex flex-wrap items-center gap-2 px-4 py-2 text-xs"><b>SharePoint register:</b><span>{page?`${page.rows.length} project${page.rows.length===1?'':'s'} ${partial?'loaded · incomplete':'loaded · complete'}`:'Loading…'}</span>{next&&!q.isError&&<Button type="button" variant="outline" size="sm" disabled={locked} onClick={()=>{if(locked)return;setPrevious(page);setPath(x=>[...x,next]);}}>Load more register projects</Button>}{page?.invalid&&<span role="alert">Paging changed or could not be verified. Refresh before relying on this count.</span>}{(page?.invalid||q.isError)&&<Button type="button" variant="outline" size="sm" onClick={()=>void q.refetch()}>Retry register</Button>}</div>;
 // Reuse the same validated, cumulative register reader as the schedule's Load more control.
 const expandForSearch=()=>{if(!page||next)setSearchDepth(100);};
 return {canExtend:!!next&&!locked&&!q.isError,extend:()=>{if(next&&!locked&&!q.isError){setPrevious(page);setPath(x=>x.length===path.length?[...x,next]:x);}},expandForSearch,searchBusy:q.isFetching||q.isPlaceholderData,rows:page?.rows,loading:!page&&q.isPending,refresh:q.refetch,error:q.isError,partial,nav,notice:q.isError?<ConnectorErrorState connector="Project register" error={q.error}/>:null};
}
export function useJobNumber(text:string){const job=exactNumber(text);const result=useQuery({...sharePointRead,queryKey:[...root,'exact job',job],enabled:!!job,queryFn:()=>readExactJob(Projects.getAll,job),retry:false,staleTime:15000});return {job,result};}
export function JobNumberStatus({lookup,excluded,onReset}:{lookup:ReturnType<typeof useJobNumber>;excluded?:boolean;onReset?:()=>void}){const {job,result:q}=lookup;if(!job)return null;const row=q.data?.[0];return <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">{q.isError?<><span role="alert">The full register could not be checked for {job}. No missing-job conclusion is available.</span> <Button type="button" size="sm" variant="outline" onClick={()=>void q.refetch()}>Retry lookup</Button></>:q.isPending?<span role="status">Checking job {job} in the project register…</span>:row?<><b>{job}</b> · In SharePoint{row.Planner===false?' · Hidden from the planner.':excluded?' · Excluded by the current schedule filters.':''} {excluded&&row.Planner!==false&&onReset&&<Button type="button" size="sm" variant="outline" onClick={onReset}>Show job on schedule</Button>}</>:<><b>{job}</b> · Not in the SharePoint register. <Link className="underline font-semibold" to="/directory" state={{newJob:job}}>Review adding this job</Link></>}</div>;}
