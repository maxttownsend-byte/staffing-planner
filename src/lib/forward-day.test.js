import {test,expect} from 'bun:test';
import {importJobNumber,crewCount,manualPlan,unlinkedDays,planDay} from './forward-day';
const d='2026-12-02', example={ID:1,Title:'Example - 01234',StartDate:d,EndDate:d,Engin:{Id:1},Source:{Value:'Protean'},Status:{Value:'Planned'},ProteanKey:'01234-5',Hoursperday:8};
test('corroborated unlinked job numbers remain text; names are not identity keys',()=>{
 expect(importJobNumber(example)).toBe('01234');expect(importJobNumber({...example,Title:'Another engineer – 01234'})).toBe('01234');
 for(const row of [{...example,Title:'Example - 99999'},{...example,ProteanKey:''},{...example,AllocationType:{Value:'Holiday'}},{...example,Project0:{Value:'99999'}},{...example,Source:{Value:'Manual'}}])expect(importJobNumber(row)).toBeUndefined();
});
test('unlinked visits are read-only groups, distinct from linked rows; cancelled and out-of-view visits are excluded',()=>{
 const groups=unlinkedDays([example,{...example,ID:2},{...example,ID:3,Engin:{Id:2}},{...example,ID:4,Project0:{Id:19,Value:'01234'}},{...example,ID:5,Status:{Value:'Cancelled'}},{...example,ID:6,StartDate:'2027-01-01',EndDate:'2027-01-01'}],[d]);
 expect(groups.length).toBe(1);const [job,byDay]=groups[0];expect(job).toBe('01234');expect(byDay.get(d).map(b=>b.ID)).toEqual([1,2,3]);expect(crewCount(byDay.get(d))).toBe(2); expect(example.Project0).toBeUndefined();
});
test('a project-day mark drives the colour, with or without a visit; imports are not manual plans',()=>{
 expect(manualPlan(example)).toBe(false);expect(manualPlan({...example,Source:{Value:'Manual'}})).toBe(true);
 for(const [mark,tone] of [['Preliminary','preliminary'],['Confirmed','confirmed'],['Key date','key-date']]){expect(planDay([mark],2,true,true).tone).toBe(tone);expect(planDay([mark],0,true,true).tone).toBe(tone);}
 expect(planDay([],1,true,true).tone).toBe('unmarked');expect(planDay([],0,true,true).tone).toBe('blank');expect(planDay(['Confirmed'],0,true,true).display).toBe('0 !');expect(planDay(['Key date'],0,true,true).needs).toBe(true);
});
test('partial data and duplicate marks cannot silently turn into confirmation or no crew',()=>{
 expect(planDay([],1,true,false).tone).toBe('uncertain');expect(planDay(['Confirmed'],0,false,true).needs).toBe(false);expect(planDay(['Confirmed'],2,false,true).display).toBe('2+');expect(planDay(['Key date','Preliminary'],1,true,true).tone).toBe('uncertain');
});
