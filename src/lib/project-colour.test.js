import {test,expect} from 'bun:test';
import {projectColour} from './project-colour';

test('original job colours are keyed by the exact displayed number, including leading zeroes',()=>{
 for(const [job,hex] of [['10104','#2563eb'],['10236','#0891b2'],['10318','#db2777'],['10452','#4f46e5']]){
  expect(projectColour(` ${job} `).background).toBe(hex);expect(projectColour(job).hint).toBe('Original planner colour');
 }
 expect(projectColour('010104').hint).toBe('Automatic project colour');
});
test('an explicitly saved valid colour wins, invalid colour text cannot affect styles',()=>{
 expect(projectColour('10104',' #FAFA00 ').background).toBe('#FAFA00');expect(projectColour('10104','url(example)')).toEqual(projectColour('10104'));
 expect(projectColour('95420')).toEqual(projectColour('95420',' '));expect(projectColour('Leave')).toBeNull();expect(projectColour(undefined)).toBeNull();
});
test('all job badges have at least 4.5:1 text contrast across original and automatic colours',()=>{
 const shades=new Set();for(let x=1000;x<1160;x++)shades.add(projectColour(String(x)).background);
 expect(shades.size).toBe(20);
 for(const fill of [...shades,'#ffffff','#000000','#777777','#747474','#757575']){
  const {ink}=projectColour(undefined,fill);const [r,g,b]=fill.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);const L=.2126*r+.7152*g+.0722*b;
  expect(ink==='#ffffff'?1.05/(L+.05):(L+.05)/.05).toBeGreaterThanOrEqual(4.5);
 }
});
