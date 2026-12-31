-- Local disposable database only, after migrations and fictional seed.
begin;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
do $$
declare a projects; b projects; r projects; x work_items; y work_items; k work_items; imp revision_impacts; e revision_history;
begin
a:=create_project('CHECK-ARCHIVE','Example One','',array['quotation']);
b:=create_project('CHECK-SECOND','Example Two','',array['quotation']);
select * into x from work_items where project_id=a.id and workstream_type='cp';
select * into y from work_items where project_id=b.id and workstream_type='bp';
x:=schedule_work_item(x.id,x.row_version,'In Progress',auth.uid(),true,'Medium',null,'','2099-06-12',1);
select * into a from projects where id=a.id;
if a.row_version<>1 then raise exception 'CP invalidated metadata'; end if;
a:=update_project(a.id,a.row_version,a.project_no,a.client_name,'Updated remarks');
a:=set_project_archived(a.id,a.row_version,true);
y:=schedule_work_item(y.id,y.row_version,'Waiting',auth.uid(),true,'Medium',null,'','2099-06-12',1);
if not (restore_workload(a.id)->0->>'blocked')::boolean then raise exception 'Missing restore collision'; end if;
begin
  perform change_project_archive(a.id,a.row_version,false,restore_workload(a.id));
  raise exception using errcode='22023',message='Overbooking allowed';
exception when sqlstate 'P0001' then null; end;
select * into x from work_items where id=x.id;
x:=schedule_work_item(x.id,x.row_version,x.status,auth.uid(),true,'Medium',null,'','2099-06-12',2);
if jsonb_array_length(restore_workload(a.id))<>1 then raise exception 'Missing workload'; end if;
begin
  perform set_project_archived(a.id,a.row_version,false);
  raise exception using errcode='22023',message='Missing restore acknowledgement';
exception when sqlstate 'P0001' then null; end;
a:=change_project_archive(a.id,a.row_version,false,restore_workload(a.id));
if a.archived_at is not null then raise exception 'Failed restore'; end if;
r:=create_project('CHECK-REVIEW','Example Three','',array['quotation','takeoffs']);
for x in select * from work_items where project_id=r.id and required loop
perform schedule_work_item(x.id,x.row_version,'Done',auth.uid(),true,'Medium',null,'',null,null);
end loop;
select * into x from work_items where project_id=r.id and workstream_type='bp';
e:=issue_work_item_revision(x.id,x.row_version,'B',null,'Example note');

if (search_projects(p_query=>'CHECK-REVIEW',p_workflow=>'all_required_done')->>'total')::int<>0
  then raise exception 'Unexpected closeout'; end if;
select * into y from work_items where project_id=r.id and workstream_type='takeoffs';
if y.bp_review_state<>'Not Required' or exists(select 1 from revision_impacts where target_work_item_id=y.id and review_state='Needs Review')
  then raise exception 'Excluded work flagged'; end if;
y:=schedule_work_item(y.id,y.row_version,'Waiting',null,false,'Medium',null,'',null,null,false,'Return to scope');
if y.bp_review_state<>'Needs Review' then raise exception 'Reactivation missing check'; end if;
select * into k from work_items where project_id=r.id and workstream_type='kitchen';
select * into imp from revision_impacts where target_work_item_id=k.id;
imp:=review_bp_impact(imp.id,imp.row_version,k.row_version,'Changes Required','Update dimensions');
select * into k from work_items where id=k.id;
if k.status<>'Done' or (followups(k)->>'changes')::int<>1 or
  (search_projects(p_query=>'CHECK-REVIEW',p_workstream=>'kitchen',p_needs_bp_review=>true)->>'total')::int<>1
  then raise exception 'Changes not visible'; end if;
select * into x from work_items where id=x.id;
perform issue_work_item_revision(x.id,x.row_version,'C',null,'Newer BP');
select * into k from work_items where id=k.id;
if followups(k)<>'{"changes":1,"reviews":1}'::jsonb then raise exception 'Earlier correction hidden'; end if;
begin
  perform issue_and_resolve(k.id,k.row_version,'K3',e.id,'Updated',jsonb_build_array(jsonb_build_object('id',imp.id,'version',1)));
  raise exception 'Stale resolution allowed';
exception when sqlstate '40001' then null; end;
perform issue_and_resolve(k.id,k.row_version,'K3',e.id,'Updated',jsonb_build_array(jsonb_build_object('id',imp.id,'version',imp.row_version)));
select * into k from work_items where id=k.id;
if followups(k)<>'{"changes":0,"reviews":1}'::jsonb or not exists(select 1 from revision_impacts where id=imp.id
  and resolved_by=auth.uid() and resolved_by_revision_id is not null and review_state='Changes Required')
  then raise exception 'Wrong correction resolution'; end if;
select * into imp from revision_impacts where target_work_item_id=k.id and review_state='Needs Review';
perform review_bp_impact(imp.id,imp.row_version,k.row_version,'No Changes Needed','Already covered');
if (search_projects(p_query=>'CHECK-REVIEW',p_workflow=>'all_required_done')->>'total')::int<>1
  then raise exception 'Optional review blocked required completion'; end if;
end $$;
rollback;
