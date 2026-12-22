import {sharePointRead} from '@/hooks/use-sharepoint-refresh';
import { useState } from 'react';
import { keepPreviousData,useQuery } from '@tanstack/react-query';
import { logConnectorFailure } from '@/lib/connector-safety';
import { Button } from '@/components/ui/button';
import { ConnectorErrorState } from '@/components/states';
import type { IGetAllOptions } from '../../generated/models/CommonModels';
export type Continuation<C>={kind:'none'}|{kind:'available',cursor:C}|{kind:'invalid'};
export type Page<R,C>={rows:R[],continuation:Continuation<C>};
export function useList<R>(label:string,operation:string,read:(o:IGetAllOptions)=>Promise<{success:boolean,data?:R[],error?:unknown,skipToken?:unknown}>, filter?:string, orderBy:string[]=['ID asc'],enabled=true){
 const [path,setPath]=useState<(string|undefined)[]>([undefined]); const [prior,setPrior]=useState<{page:Page<R,string>,path:(string|undefined)[]}|null>(null); const cursor=path.at(-1);
 const q=useQuery({...sharePointRead,queryKey:['Staffing Planner','SHJPowerApps',operation,filter||'',orderBy,250,{cursor}],enabled,placeholderData:keepPreviousData,retry:false,queryFn:async():Promise<Page<R,string>>=>{const r=await read({maxPageSize:250,skipToken:cursor,filter,orderBy});if(!r.success){logConnectorFailure(operation,'table',r.error);throw r.error;}if(!Array.isArray(r.data)||r.data.some(x=>!x||typeof x!=='object'))throw new Error('Invalid rows');const t=r.skipToken;return {rows:r.data,continuation:t==null||t===''?{kind:'none'}:typeof t==='string'&&/\S/.test(t)?{kind:'available',cursor:t}:{kind:'invalid'}};}});
 const fallback=!q.data&&prior?prior:null;const page=q.data??fallback?.page;const history=fallback?.path??path;const next=page?.continuation.kind==='available'?page.continuation.cursor:undefined; const invalid=page?.continuation.kind==='invalid'||(next!==undefined&&history.includes(next));
 function move(p:(string|undefined)[]){if(!page||q.isFetching)return;if(p.at(-1)===cursor){void q.refetch();return;}setPrior({page,path:history});setPath(p);}
 const small='whitespace-normal h-auto text-xs';
 return {rows:page?.rows,loading:q.isPending,error:q.isError,partial:next!==undefined||history.length>1||invalid,refresh:q.refetch,notice:q.isError?<ConnectorErrorState connector={label} error={q.error} className="py-4" action={<Button className={small} variant="outline" onClick={()=>void q.refetch()}>Retry {label.toLowerCase()}</Button>}/>:null,nav:page&&(history.length>1||next!==undefined||invalid)?<div className="flex flex-wrap items-center gap-2 px-4 py-2 text-xs"><b>{label}</b> · Page {history.length}<Button className={small} variant="outline" disabled={history.length<2||q.isFetching} onClick={()=>move(history.slice(0,-1))}>Previous page</Button>{next!==undefined&&!invalid&&<Button variant="outline" className={small} disabled={q.isFetching} onClick={()=>move([...history,next])}>Load more</Button>}{invalid&&<>Unable to prepare the next page.<Button variant="outline" className={small} onClick={()=>void q.refetch()}>Retry</Button></>}</div>:null};
}
