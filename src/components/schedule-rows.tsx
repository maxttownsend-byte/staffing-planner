import {sharePointRead} from '@/hooks/use-sharepoint-refresh';
import {useState} from 'react';
import {keepPreviousData,useQuery,useQueryClient} from '@tanstack/react-query';
import {ConnectorErrorState} from './states';
import {Button} from './ui/button';
import {logConnectorFailure} from '@/lib/connector-safety';
import type {IGetAllOptions} from '../../generated/models/CommonModels';
type Read<R>=(o:IGetAllOptions)=>Promise<{data?:R[];success:boolean;error?:unknown;skipToken?:unknown}>;
// The mounted schedule is keyed by its date window. Keep previously requested rows together;
// refresh always starts from scratch rather than following an old cursor into a new snapshot.
export function useScheduleRows<R extends {ID?:number}>(label:string,op:string,read:Read<R>,filter:string){
 const [path,setPath]=useState<string[]>([]);const [previous,setPrevious]=useState<{rows:R[];invalid:boolean;next?:string}>();
 const key=['Staffing Planner','SHJPowerApps',op,'allocation prefix',filter,100,path];const client=useQueryClient();
 function reconcile(row:R,visible:boolean){client.setQueryData<{rows:R[];invalid:boolean;next?:string}>(key,prev=>{if(!prev)return prev;const rows=prev.rows.filter(r=>r.ID!==row.ID);if(visible)rows.push(row);return {...prev,rows};});}
 const q=useQuery({...sharePointRead,queryKey:key,retry:false,placeholderData:keepPreviousData,queryFn:async()=>{
  const rows:R[]=[],seen=new Set<string>(),ids=new Set<number>();let cursor:string|undefined;
  for(let i=0;i<=path.length;i++){
   const r=await read({orderBy:['ID asc'],maxPageSize:100,filter,skipToken:cursor});if(!r.success){logConnectorFailure(op,'table',r.error);throw r.error;}if(!Array.isArray(r.data))throw Error('Invalid list response');
   let invalid=false;for(const item of r.data){if(!item||!Number.isSafeInteger(item.ID)||item.ID!<1)throw Error('Invalid list record');if(ids.has(item.ID!))invalid=true;else{ids.add(item.ID!);rows.push(item);}}
   const next=r.skipToken;if(invalid||(next!=null&&next!==''&&(typeof next!=='string'||!next.trim()||seen.has(next))))return {rows,invalid:true,next:undefined};
   if(typeof next!=='string'||!next)return {rows,invalid:false,next:undefined};if(i===path.length)return {rows,invalid:false,next};cursor=next;seen.add(next);
  }throw Error('Invalid list range');
 }});
 const page=q.data??previous;const next=page?.next,canExtend=!!next&&!q.isFetching&&!q.isPlaceholderData&&!q.isError;
 return {reconcile,rows:page?.rows,error:q.isError,partial:!page||!!next||!!page.invalid||q.isError,canExtend,extend:()=>{if(canExtend){setPrevious(page);setPath(v=>v.length===path.length?[...v,next!]:v);}},refresh:q.refetch,notice:q.isError?<ConnectorErrorState connector={label} error={q.error} action={<Button onClick={()=>void q.refetch()}>Retry {label.toLowerCase()}</Button>}/>:q.data?.invalid?<p role="alert" className="p-2 text-sm">{label}: the list changed during loading. Refresh to check the full view.</p>:null};
}
