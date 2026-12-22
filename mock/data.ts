// DEMO-ONLY stand-in for @microsoft/managed-apps/data. Fictional engineers, jobs and bookings; used by `npm run demo`.
const C=(v:string,Id=0)=>({Id,Value:v});
const monday=(()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d;})();
const day=(n:number)=>{const d=new Date(monday);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
const at=(n:number)=>day(n)+'T08:00:00Z';
const engineers=[['Alex Carter','Installation Engineer','South'],['Bea Lawson','Installation Engineer','South'],['Chris Novak','Senior Engineer','South'],['Dana Price','Installation Engineer','North'],['Eli Shaw','Apprentice','North'],['Farah Khan','Installation Engineer','North'],['Gabe Ortiz','Subcontractor','South']]
 .map(([n,t,r],i)=>({ID:i+1,Title:n,Trade:C(t),Region:C(r),WeeklyHours:40,Active:true,ProteanEmployeeID:String(200+i)}));
const projects=[['10104','Example General Hospital – theatres','Example Health Trust','Medical gas pipeline extension','#2563eb'],
 ['10236','Northfield Clinic – new wing','Northfield Clinic Ltd','New medical gas installation','#0891b2'],
 ['10318','Riverside Labs – level 2','Riverside Science Park','Lab gas fit-out','#db2777'],
 ['10452','City Dental Centre','City Dental Group','Dental air & vacuum plant','#4f46e5'],
 ['10577','St Example Hospice','St Example Hospice','Outlet replacement','#0d9488']]
 .map(([t,s,c,d,col],i)=>({ID:i+1,Title:t,Site:s,Customer:c,Description:d,Status:'On Site',JobType:'Installation',StartDate:day(-14),EndDate:day(60),Colour:col,Area:i<3?'South':'North'}));
let id=1;const B:any[]=[];
const book=(eng:number,proj:number,from:number,to:number,src='Manual',status='Confirmed',hours=8)=>B.push({ID:id++,Title:'Booking',Engin:C(engineers[eng-1].Title,eng),'Engin#Id':eng,Project0:C(projects[proj-1].Title,proj),'Project0#Id':proj,StartDate:at(from),EndDate:at(to),Hoursperday:hours,Source:C(src),Status:C(status),ProteanKey:src==='Protean'?`${projects[proj-1].Title}-${id}`:undefined,ClashOK:false});
book(1,1,0,4);book(2,1,0,2);book(2,3,3,4,'Protean');book(3,2,0,1,'Protean');book(3,2,2,4);book(4,4,0,3);book(4,5,3,3,'Manual','Preliminary',4);
book(5,4,0,3);book(6,5,1,4,'Manual','Preliminary');book(7,3,7,11);book(1,1,7,11,'Manual','Preliminary');book(3,2,7,9);book(6,4,8,10);
const PD:any[]=[{ID:1,Project:C('10104',1),Day:day(2),DayStatus:C('Key date'),Note:'Pressure test'},{ID:2,Project:C('10236',2),Day:day(9),DayStatus:C('Confirmed')},{ID:3,Project:C('10318',3),Day:day(15),DayStatus:C('Preliminary')}];
const DATA:Record<string,any[]>={list2_engineers:engineers,lists_projects:projects,list3_bookings:B,projectdays:PD};
const ok=(data:any)=>({success:true,data});
export function getClient(_ds:any){return{
 async retrieveMultipleRecordsAsync(ds:string){return ok(DATA[ds]??[]);},
 async retrieveRecordAsync(ds:string,rid:string){return ok((DATA[ds]??[]).find(r=>String(r.ID)===String(rid))??null);},
 async createRecordAsync(ds:string,r:any){const row={ID:1000+Math.floor(Math.random()*9000),...r};(DATA[ds]??=[]).push(row);return ok(row);},
 async updateRecordAsync(ds:string,rid:string,r:any){const row=(DATA[ds]??[]).find(x=>String(x.ID)===String(rid));Object.assign(row??{},r);return ok(row);},
 async deleteRecordAsync(ds:string,rid:string){DATA[ds]=(DATA[ds]??[]).filter(x=>String(x.ID)!==String(rid));},
 async executeAsync(){return ok({value:[]});},
};}
export type IOperationResult<T>={success:boolean;data:T;error?:any};
