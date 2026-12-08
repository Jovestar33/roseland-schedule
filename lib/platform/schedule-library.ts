import type { SupabaseClient } from '@supabase/supabase-js';
import { parseInvitationId } from './contracts.ts';
import { ScheduleRepositoryError } from './schedule-repository.ts';
export interface LibraryRecord {
 id:string;organization_id:string;production_id:string;production_day_id:string|null;phase_id:string|null;effective_phase_id:string|null;
 display_name:string;slug:string;status:'draft'|'published'|'archived';deleted_at:string|null;document_version:number;updated_at:string;library_position:number;
 schedule_date:string|null;town:string|null;production_name:string;phase_name:string|null;day_number:number|null;calendar_date:string|null;
 can_edit:boolean;can_organize:boolean;can_trash:boolean;can_transfer:boolean;can_copy:boolean;
}
export interface ProductionDestination {id:string;name:string;create:boolean;organize:boolean;position?:number;version?:number;phases:{id:string;name:string;position?:number;version?:number}[];days:{id:string;phase:string|null;date:string|null;number:number|null;position:number}[]}
export type LibraryFilter='active'|'archived'|'all'|'trash';
export type LibrarySort='manual'|'name'|'date'|'date-desc'|'updated';
function isPhaseDestination(value:unknown):value is ProductionDestination['phases'][number]{
 if(!value||typeof value!=='object')return false;
 const phase=value as Record<string,unknown>;
 return typeof phase.id==='string'&&typeof phase.name==='string'
  &&(phase.position===undefined||typeof phase.position==='number'&&Number.isSafeInteger(phase.position))
  &&(phase.version===undefined||typeof phase.version==='number'&&Number.isSafeInteger(phase.version)&&phase.version>=1);
}
export function libraryPhase(row:LibraryRecord){return row.effective_phase_id??row.phase_id??null;}
export function libraryGroup(row:LibraryRecord){return row.production_id+':'+(libraryPhase(row)??'no-phase');}
export function filterLibrary(rows:LibraryRecord[],query:string,status:LibraryFilter,production:string,dateFrom:string,dateTo:string,sort:LibrarySort){
 const term=query.trim().toLocaleLowerCase();return rows.filter(r=>(status==='trash'?!!r.deleted_at:!r.deleted_at&&(status==='all'||(status==='archived'?r.status==='archived':r.status!=='archived')))&&(!production||r.production_id===production)&&(!dateFrom||!!r.schedule_date&&r.schedule_date>=dateFrom)&&(!dateTo||!!r.schedule_date&&r.schedule_date<=dateTo)&&(!term||[r.display_name,r.production_name,r.phase_name,r.town].some(v=>v?.toLocaleLowerCase().includes(term))))
 .sort((a,b)=>sort==='name'?a.display_name.localeCompare(b.display_name)||a.id.localeCompare(b.id):sort==='date'||sort==='date-desc'?(!a.schedule_date?(!b.schedule_date?0:1):!b.schedule_date?-1:(sort==='date'?1:-1)*a.schedule_date.localeCompare(b.schedule_date))||a.id.localeCompare(b.id):sort==='updated'?b.updated_at.localeCompare(a.updated_at)||a.id.localeCompare(b.id):a.library_position-b.library_position||(a.day_number??Infinity)-(b.day_number??Infinity)||b.updated_at.localeCompare(a.updated_at)||a.id.localeCompare(b.id));
}
/** Only complete, editable sibling groups can be reordered. A cancelled/no-op drop never writes. */
export function reorderLibraryItems(items:LibraryRecord[],id:string,from:number,to:number):LibraryRecord[]|null {
 if(!Number.isInteger(from)||!Number.isInteger(to)||from===to||from<0||to<0||from>=items.length||to>=items.length||items[from]?.id!==id)return null;
 if(new Set(items.map(r=>r.id)).size!==items.length||items.some(r=>!r.can_organize||r.deleted_at||r.status==='archived'||libraryGroup(r)!==libraryGroup(items[0])))return null;
 const next=[...items];const [moved]=next.splice(from,1);next.splice(to,0,moved);return next;
}
export function createScheduleLibraryRepository(client:SupabaseClient){
 async function rpc(actor:string,name:string,args:Record<string,unknown>){const session=await client.auth.getSession();if(session.error||session.data.session?.user.id!==actor)throw new ScheduleRepositoryError('unauthenticated');const r=await client.rpc(name,args).setHeader('Authorization',`Bearer ${session.data.session.access_token}`);if(r.error)throw new ScheduleRepositoryError(r.status===401||r.error.code==='PT401'?'unauthenticated':r.error.code==='PT400'?'invalid':r.error.code==='PT409'?'conflict':r.error.code==='PT404'?'unavailable':'failed');return r.data;}
 return {rpc,
  async inventory(actor:string,organization:string){const rows:LibraryRecord[]=[];let after:string|null=null;
   for(;;){const page=await rpc(actor,'list_schedule_library',{target_organization_id:parseInvitationId(organization),after_id:after});if(!Array.isArray(page)||page.length>100)throw new ScheduleRepositoryError('failed');
    for(const value of page){if(!value||value.organization_id!==organization||typeof value.display_name!=='string'||typeof value.production_name!=='string'||!Number.isSafeInteger(value.document_version)||value.document_version<1||!Number.isSafeInteger(value.library_position)||!['draft','published','archived'].includes(value.status))throw new ScheduleRepositoryError('failed');parseInvitationId(value.production_id);const id=parseInvitationId(value.id);if(after&&id<=after)throw new ScheduleRepositoryError('failed');after=id;rows.push(value);}
    if(rows.length>10000)throw Error('This library exceeds 10,000 schedules. No partial search results were shown.');if(page.length<100)return rows;
   }
  },
  async destinations(actor:string,organization:string):Promise<ProductionDestination[]>{const r=await rpc(actor,'schedule_creation_destinations',{target_organization_id:parseInvitationId(organization)});if(!r||!Array.isArray(r.productions))throw new ScheduleRepositoryError('failed');for(const p of r.productions){parseInvitationId(p.id);if(typeof p.name!=='string'||!Array.isArray(p.days)||!Array.isArray(p.phases)||typeof p.create!=='boolean'||typeof p.organize!=='boolean'||(p.position!==undefined&&!Number.isSafeInteger(p.position))||(p.version!==undefined&&(!Number.isSafeInteger(p.version)||p.version<1))||p.phases.some((f:unknown)=>!isPhaseDestination(f)))throw new ScheduleRepositoryError('failed');}return r.productions;},
  async moveGroup(actor:string,production:string|null,path:{id:string;version?:number}[]){
   return rpc(actor,'reorder_library_group',{production,ids:path.map(item=>item.id),versions:path.map(item=>item.version)});
  },
  async moveHubs(actor:string,target:ProductionDestination,adjacent:ProductionDestination){if(target.id===adjacent.id||!target.organize||!adjacent.organize||!Number.isSafeInteger(target.version)||!Number.isSafeInteger(adjacent.version))throw new ScheduleRepositoryError('invalid');return rpc(actor,'move_production_hub',{target_production_id:parseInvitationId(target.id),adjacent_production_id:parseInvitationId(adjacent.id),expected_target_version:target.version,expected_adjacent_version:adjacent.version});},
  async movePhases(actor:string,production:ProductionDestination,target:ProductionDestination['phases'][number],adjacent:ProductionDestination['phases'][number]){if(target.id===adjacent.id||!production.organize||!Number.isSafeInteger(target.version)||!Number.isSafeInteger(adjacent.version))throw new ScheduleRepositoryError('invalid');return rpc(actor,'move_library_phase',{target_production_id:parseInvitationId(production.id),target_phase_id:parseInvitationId(target.id),adjacent_phase_id:parseInvitationId(adjacent.id),expected_target_version:target.version,expected_adjacent_version:adjacent.version});},
  async order(actor:string,rows:LibraryRecord[]){if(!rows.length||rows.some(r=>libraryGroup(r)!==libraryGroup(rows[0])))throw new ScheduleRepositoryError('invalid');return rpc(actor,'order_schedule_phase_group',{target_production_id:rows[0].production_id,target_phase_id:libraryPhase(rows[0]),ordered_ids:rows.map(r=>r.id),expected_versions:rows.map(r=>r.document_version)});},
  async savePhase(actor:string,production:string,id:string,name:string,version:number|null){if(!name.trim()||name.trim().length>120||version!==null&&(!Number.isSafeInteger(version)||version<1))throw new ScheduleRepositoryError('invalid');return rpc(actor,'save_library_phase',{target_production_id:parseInvitationId(production),target_phase_id:parseInvitationId(id),next_name:name.trim(),expected_version:version});},
  async place(actor:string,row:LibraryRecord,day:string|null,phase:string|null){return rpc(actor,'place_schedule',{target_schedule_id:row.id,expected_version:row.document_version,target_day_id:day,target_phase_id:phase});}
 };
}
