import {List3_BookingsService as B} from '../../generated';
import type {List3_BookingsWrite as Write} from '../../generated/models/List3_BookingsModel';
import {accepted,completePage,sameRecord,verified} from './planner-writes';
import {covers,delta,PlannerIssue,type Booking} from './planner-rules';
export const pretty=(date:string)=>new Date(date+'T12:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
export const dateOf=(s:string)=>s.slice(0,10);
export const moveDay=(s:string,n:number)=>new Date(Date.parse(dateOf(s)+'T12:00Z')+n*86400000).toISOString().slice(0,10);
export const lookup=(Id:number,Value:string)=>({Id,Value,'@odata.type':'#Microsoft.Azure.Connectors.SharePoint.SPListExpandedReference'});
export const manual=(b:Booking)=>!!b.ID&&b.Source?.Value==='Manual'&&!b.ProteanKey&&(b['Source#Id']==null||b['Source#Id']===b.Source.Id);
export async function freshManual(b:Booking){if(!manual(b))throw new PlannerIssue('Only a manual booking can be changed.');const now=accepted('List3_BookingsService.get',await B.get(String(b.ID)));if(!now||now.ID!==b.ID||!manual(now))throw new PlannerIssue('This booking is no longer a manual booking. Refresh the planner.');sameRecord(b,now);if(b.ClashOK!==now.ClashOK)throw new PlannerIssue('The approval changed. Review the booking again.');return now;}
export async function createManual(data:Write){if(data.Source?.Value!=='Manual'||data.ProteanKey)throw new PlannerIssue('Only manual bookings can be added here.');return verified('List3_BookingsService.create',await B.create(data),data,B.get);}
export async function changeManual(old:Booking,fields:Pick<Partial<Write>,'Engin'|'Project0'|'StartDate'|'EndDate'|'Hoursperday'|'Notes'|'Title'|'ClashOK'|'AllocationType'>){const now=await freshManual(old),patch=delta(fields,now);if(!Object.keys(patch).length)return now;return verified('List3_BookingsService.update',await B.update(String(now.ID),patch),patch,B.get,now.ID);}
async function erase(row:Booking){const b=await freshManual(row);await B.delete(String(b.ID));try{if(completePage('List3_BookingsService.getAll',await B.getAll({filter:`ID eq ${Number(b.ID)}`,maxPageSize:2})).length)throw Error();}catch{throw new PlannerIssue('Removal was requested but could not be confirmed. Refresh before trying again.');}}
// Rebuild only business fields. Never replay a list ID, version, author, or imported metadata.
function copy(b:Booking):Write{if(b['{HasAttachments}'])throw new PlannerIssue('This booking has attachments that cannot be restored here. No changes were made.');const w:Write={StartDate:b.StartDate,Source:{Value:'Manual'}};
 for(const k of ['Title','EndDate','Notes','PlannertaskID','Eng','OData__ColorTag','ComplianceAssetId'] as const)if(b[k]!=null)w[k]=b[k];
 for(const k of ['Clash','ClashOK','OData__x0030__x002f_0'] as const)if(b[k]!=null)w[k]=b[k];if(b.Hoursperday!=null)w.Hoursperday=b.Hoursperday;
 for(const k of ['Project0','Engin','Engineer'] as const){const v=b[k],id=v?.Id??b[`${k}#Id`];if(id!=null)w[k]=lookup(id,v?.Value??'');}
 for(const k of ['Status','Tasktype','AllocationType'] as const)if(b[k]?.Value)w[k]={Value:b[k].Value};return w;}
export async function removeManual(old:Booking,date:string,whole:boolean):Promise<()=>Promise<void>>{const b=await freshManual(old);if(!covers(b,date))throw new PlannerIssue('The booking no longer covers this day.');const data=copy(b),first=dateOf(b.StartDate),last=dateOf(b.EndDate||b.StartDate);
 if(whole||first===last){await erase(b);return async()=>{await createManual(data);};}
 let right:Booking|undefined;if(first<date&&date<last)right=await createManual({...data,StartDate:moveDay(date,1)});
 let left:Booking;try{left=await changeManual(b,date===first?{StartDate:moveDay(date,1)}:{EndDate:moveDay(date,-1)});}catch(err){if(right)throw new PlannerIssue('The later dates were copied, but the original change was not confirmed. Check both bookings before continuing.');throw err;}
 return async()=>{if(right)await freshManual(right);await changeManual(left,{StartDate:data.StartDate,EndDate:data.EndDate});if(right)await erase(right);};}
export async function flagManualDay(old:Booking,date:string,yes:boolean){const b=await freshManual(old);if(!covers(b,date))throw new PlannerIssue('This booking moved to another day.');const data=copy(b);if(dateOf(data.StartDate)<date)await createManual({...data,EndDate:moveDay(date,-1)});if(dateOf(data.EndDate||data.StartDate)>date)await createManual({...data,StartDate:moveDay(date,1)});await changeManual(b,{StartDate:date,EndDate:date,ClashOK:yes});}
export function bookingStatus(b:Booking){return b.Source?.Value==='Manual'&&b.Status?.Value==='Preliminary'?'Planned':b.Status?.Value;}
export const periodOf=(row?:Booking)=>row?.Notes?.startsWith('Afternoon (4 hours)')?'Afternoon':row?.Hoursperday===4?'Morning':'Full day';
export const periodNote=(old:string|undefined,period:string)=>[period==='Full day'?'':`${period} (4 hours)`,(old??'').replace(/^(Morning|Afternoon) \(4 hours\)(?:\n|$)/,'')].filter(Boolean).join('\n');
