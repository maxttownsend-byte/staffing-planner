import {colourMark} from './project-register';

// Identity colours only. Four exact job/colour pairs are visible in the supplied
// planner screenshot. These entries never create projects or schedule rows.
const original = new Map<string,string>([
  ['10104','#2563eb'], ['10236','#0891b2'], ['10318','#db2777'], ['10452','#4f46e5'],
]);
// Original planner palette. Without the old job's letter/colour, use a stable
// pick rather than claiming the original assignment. Keep job numbers as text.
const palette = ['#2563eb','#0891b2','#7c3aed','#db2777','#0d9488','#ca8a04','#9333ea','#16a34a','#ea580c','#4f46e5','#be123c','#0369a1','#65a30d','#c2410c','#7e22ce','#0f766e','#a16207','#1d4ed8','#b91c1c','#15803d'];
function textOn(hex:string){
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  const light=0.2126*r+0.7152*g+0.0722*b;
  return (light+0.05)/0.05>=1.05/(light+0.05)?'#000000':'#ffffff';
}
export function projectColour(job:string|undefined,stored?:unknown){
  const key=job?.trim()??'',saved=colourMark(stored),known=original.get(key);
  if(!saved&&!/^\d+$/.test(key))return null;
  let hash=2166136261;for(const c of key)hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
  const background=saved??known??palette[hash%palette.length];
  return {background,ink:textOn(background),hint:saved?'Project register colour':known?'Original planner colour':'Automatic project colour'};
}
