import type {Lists_ProjectsRead as Project} from '../../generated/models/Lists_ProjectsModel';
import type {IGetAllOptions} from '../../generated/models/CommonModels';
import {escapeODataStringLiteral,logConnectorFailure} from './connector-safety';
type Read=(options:IGetAllOptions)=>Promise<{success:boolean;data?:Project[];skipToken?:unknown;error?:unknown}>;
export const exactNumber=(text:string)=>/^\d{5,15}$/.test(text.trim())?text.trim():'';
export const unionProjects=(...groups:Project[][])=>Array.from(new Map(groups.flat().filter(p=>p.ID!=null).map(p=>[p.ID!,p])).values());
export async function readRegisterPage(read:Read,cursor?:string,filter?:string){
 const r=await read({orderBy:['ID asc'],maxPageSize:100,skipToken:cursor,filter,select:['ID','Title','Site','Description','Planner','Colour','Status']});
 if(!r.success){logConnectorFailure('Lists_ProjectsService.getAll','table',r.error);throw r.error??Error('Register read failed');}
 if(!Array.isArray(r.data)||r.data.some(p=>!p||!Number.isSafeInteger(p.ID)||p.ID!<1))throw Error('Invalid project rows');
 const t=r.skipToken;return {rows:r.data,next:t==null||t===''?undefined:typeof t==='string'&&/\S/.test(t)?t:undefined,invalid:t!=null&&t!==''&&!(typeof t==='string'&&/\S/.test(t))};
}
// Rebuild only the prefix the planner explicitly opened, from the first page on refresh.
// Never reuse a continuation from an old snapshot, and never mistake a repeated cursor for completion.
export async function readRegisterPrefix(read:Read,depth:number){
 if(!Number.isSafeInteger(depth)||depth<1)throw Error('Invalid page count');
 let rows:Project[]=[];let cursor:string|undefined;const seen=new Set<string>();
 for(let i=0;i<depth;i++){
  const page=await readRegisterPage(read,cursor);const joined=unionProjects(rows,page.rows);const overlap=joined.length!==rows.length+page.rows.length;rows=joined;
  if(page.invalid||overlap||(page.next!==undefined&&seen.has(page.next)))return {rows,more:undefined,invalid:true};
  if(!page.next||i===depth-1)return {rows,more:page.next,invalid:false};
  seen.add(page.next);cursor=page.next;
 }throw Error('Invalid page range');
}
export async function readExactJob(read:Read,job:string){
 if(exactNumber(job)!==job||!job)throw Error('Invalid job number');
 const p=await readRegisterPage(read,undefined,`Title eq '${escapeODataStringLiteral(job)}'`);
 if(p.invalid||p.next||p.rows.some(r=>r.Title?.trim()!==job))throw Error('Exact job result could not be verified');
 if(p.rows.length>1)throw Error('More than one register record has that job number');
 return p.rows;
}
