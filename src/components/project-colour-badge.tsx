import {projectColour} from '@/lib/project-colour';
import type {Lists_ProjectsRead as Project} from '../../generated/models/Lists_ProjectsModel';

export function ProjectColourBadge({project,number,compact=false}:{project?:Project;number?:string;compact?:boolean}){
 const label=project?.Title?.trim()||number?.trim()||'No job number';
 const paint=projectColour(project?.Title?.trim()||number,project?.Colour);
 return <span className={'project-colour-badge inline-block rounded bg-secondary px-1.5 py-0.5 font-mono text-xs font-semibold text-secondary-foreground'+(compact?' compact-job':'')} style={paint?{backgroundColor:paint.background,color:paint.ink}:undefined} title={compact?undefined:paint?`${label} · ${paint.hint}`:label}>{label}</span>;
}
