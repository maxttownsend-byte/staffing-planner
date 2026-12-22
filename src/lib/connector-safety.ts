export function diagnosticHttpStatus(v: unknown) { return typeof v === 'number' && Number.isInteger(v) && v >= 100 && v <= 599 ? v : undefined; }
export function logConnectorFailure(operation: string, bindingScope: 'table'|'action', e: unknown) { console.error('connector operation failed',{operation,bindingScope,status:diagnosticHttpStatus(e && typeof e==='object' && 'status' in e ? e.status : undefined)}); }
export function displayValue(v: unknown): string { if(v==null)return 'Not set'; if(typeof v==='string')return v.trim()||'Not set'; if(typeof v==='number'||typeof v==='boolean')return String(v); return 'Unavailable'; }
export function optionalProtocolString(v: unknown, field:string) { if(v==null||v==='')return undefined; if(typeof v!=='string')throw new Error(`Invalid ${field}`); return v.trim()?v:undefined; }
export function escapeODataStringLiteral(v:string){return v.replaceAll("'","''");}
