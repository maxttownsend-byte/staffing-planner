import {flagManualDay,manual} from './manual-allocation';
import {List3_BookingsService as Bookings} from '../../generated';
import {covers,engineerId,PlannerIssue,type Booking} from './planner-rules';
import {accepted,sameRecord,verified} from './planner-writes';

export const dayHours=(rows:Booking[])=>rows.reduce((total,row)=>total+(row.Hoursperday??8),0);
export function canEditDayHours(b:Booking, engineer:number, day:string){
  return Number.isSafeInteger(b.ID)&&Number(b.ID)>0&&b.Source?.Value==='Manual'&&!b.ProteanKey&&
    engineerId(b)===engineer&&(b['Engin#Id']==null||b['Engin#Id']===engineer)&&
    (b['Source#Id']==null||b.Source?.Id===b['Source#Id'])&&b.Status?.Value!=='Cancelled'&&
    b.StartDate?.slice(0,10)===day&&(b.EndDate||b.StartDate).slice(0,10)===day;
}
export function rowsForDay(rows:Booking[],engineer:number,date:string){
  return rows.filter(b=>engineerId(b)===engineer&&!!b.StartDate&&covers(b,date));
}
export async function saveDayHours(before:Booking, engineer:number, day:string, hours:number){
  if(!Number.isFinite(hours)||hours<0.01||hours>24)throw new PlannerIssue('Enter hours from 0.01 to 24.');
  if(!canEditDayHours(before,engineer,day))throw new PlannerIssue('Only a single-day Manual booking can be edited here.');
  const id=String(before.ID);const now=accepted('List3_BookingsService.get',await Bookings.get(id));
  if(!now||now.ID!==before.ID||!canEditDayHours(now,engineer,day))throw new PlannerIssue('The booking changed. Refresh and review it again.');
  sameRecord(before,now);if((now.Hoursperday??8)===hours)return false;
  const patch={Hoursperday:hours};
  await verified('List3_BookingsService.update',await Bookings.update(id,patch),patch,Bookings.get,before.ID);
  return true;
}

export const dayClash=(rows:Booking[],complete:boolean) => {
  if(dayHours(rows)<=8)return 'clear';
  if(rows.some(r=>r.ClashOK!==true))return 'flagged';
  return complete?'accepted':'unverified';
};
export const singleDay=(row:Booking,day:string)=>row.StartDate?.slice(0,10)===day&&(row.EndDate||row.StartDate)?.slice(0,10)===day;
function reviewedRow(old:Booking,fresh:Booking){sameRecord(old,fresh);if((old.ClashOK===true)!==(fresh.ClashOK===true))throw new PlannerIssue('Clash acceptance changed. Review the refreshed day.');}
export function scopedTarget(row:Booking,engineer:number,day:string){
 return !!row.ID&&Number.isSafeInteger(row.ID)&&row.ID>0&&engineerId(row)===engineer&&(row['Engin#Id']==null||row['Engin#Id']===engineer)&&!!row.StartDate&&covers(row,day);
}
export async function changeDayApproval(reviewed:Booking[],engineer:number,date:string,yes:boolean,readDay:()=>Promise<Booking[]>,progress:(n:number)=>void){
  const current=await readDay();const byId=new Map(current.map(r=>[r.ID,r]));
  if(!reviewed.length||current.length!==reviewed.length||byId.size!==current.length||new Set(reviewed.map(r=>r.ID)).size!==reviewed.length)throw new PlannerIssue('The day’s bookings changed. Review the refreshed day.');
  for(const old of reviewed){const fresh=byId.get(old.ID);if(!fresh||!scopedTarget(fresh,engineer,date))throw new PlannerIssue('A booking moved or changed. Review the refreshed day.');reviewedRow(old,fresh);}
  if(yes&&dayHours(current)<=8)throw new PlannerIssue('The day is no longer over eight hours.');
  const changes=current.filter(r=>(r.ClashOK===true)!==yes);
  if(changes.some(r=>!singleDay(r,date)&&!manual(r)))throw new PlannerIssue('This action would also change another date on a multi-day booking. No flags were changed.');
  let done=0;
  for(const row of changes){
    const id=String(row.ID),fresh=accepted('List3_BookingsService.get',await Bookings.get(id));
    if(!fresh||fresh.ID!==row.ID||!scopedTarget(fresh,engineer,date)||(!singleDay(fresh,date)&&!manual(fresh)))throw new PlannerIssue('A booking moved or changed. Review the refreshed day.');
    reviewedRow(row,fresh);
    if(!singleDay(fresh,date)){await flagManualDay(fresh,date,yes);progress(++done);continue;}
    // Imported bookings only receive the local acknowledgement field.
    const patch={ClashOK:yes};await verified('List3_BookingsService.update',await Bookings.update(id,patch),patch,Bookings.get,row.ID);
    progress(++done);
  }
  return done;
}
