import {Lists_ProjectsService as Projects} from '../../generated';
import {scheduleProjects} from './project-register';
export async function checkScheduleProjectRows(){
 const r=await Projects.getAll({maxPageSize:250,orderBy:['ID asc']});
 if(!r.success||!Array.isArray(r.data))return {success:false,error:r.error||'No page'};
 const list=scheduleProjects(r.data);
 return {success:true,data:{shown:list.length,allHaveIDs:list.every(p=>p.ID!=null&&p.Planner!==false),more:!!r.skipToken}};
}
// Read-only reconciliation of the same page and lookup functions used by the schedule.
export async function checkForwardRegister(depth:number,jobs:string[]){
 const {readRegisterPrefix,readExactJob}=await import('./forward-register');
 const pages=await readRegisterPrefix(Projects.getAll,depth);
 const out=[{check:'coverage',rows:pages.rows.length,complete:!pages.more&&!pages.invalid}];
 if(pages.invalid)return {success:false,error:'Unverified continuation'};
 for(const job of jobs){const found=await readExactJob(Projects.getAll,job);out.push({check:job,rows:found.length,complete:!pages.more&&found.length===pages.rows.filter(p=>p.Title===job).length});}
 return {success:true,data:out};
}
