import type {Lists_ProjectsRead} from '../../generated/models/Lists_ProjectsModel';
export function plannerLabel(p:Pick<Lists_ProjectsRead,'Planner'>){return p.Planner===false?'Hidden':'Shown';}
export function colourMark(value:unknown){return typeof value==='string'&&/^#[\da-f]{6}$/i.test(value.trim())?value.trim():null;}
const cmp=new Intl.Collator('en-GB',{numeric:true,sensitivity:'base'});
export function compareProjects(a:Lists_ProjectsRead,b:Lists_ProjectsRead){
 return cmp.compare(a.Site?.trim()??'',b.Site?.trim()??'')||cmp.compare(a.Title??'',b.Title??'')||(a.ID??0)-(b.ID??0);
}
export function scheduleProjects(rows:Lists_ProjectsRead[]){
 return rows.filter(p=>p.ID!=null&&p.Planner!==false).sort(compareProjects);
}
