begin;

-- Recency and optimistic locking have different purposes. Activity alone must
-- not invalidate an open project metadata form.
alter table public.projects add column last_activity_at timestamptz;
alter table public.projects disable trigger projects_metadata;
update public.projects p set last_activity_at = greatest(p.updated_at,
  (select max(occurred_at) from public.activity_logs where project_id=p.id));
alter table public.projects enable trigger projects_metadata;
alter table public.projects alter column last_activity_at set default now(),
  alter column last_activity_at set not null;
create index projects_recent_activity on public.projects(last_activity_at desc,id);

create function private.project_metadata() returns trigger language plpgsql set search_path='' as $$
begin
  new.created_at:=old.created_at;
  new.last_activity_at:=greatest(old.last_activity_at,clock_timestamp());
  if (new.project_no,new.client_name,new.notes,new.archived_at)
     is distinct from (old.project_no,old.client_name,old.notes,old.archived_at) then
    new.row_version:=old.row_version+1;
    new.updated_at:=now();
  else
    new.row_version:=old.row_version;
    new.updated_at:=old.updated_at;
    new.updated_by:=old.updated_by;
  end if;
  return new;
end $$;
drop trigger projects_metadata on public.projects;
create trigger projects_metadata before update on public.projects
  for each row execute function private.project_metadata();

-- Exclusion is local to the row so the unique index remains the final guard.
alter table public.work_items add column project_archived boolean not null default false;
update public.work_items w set project_archived=true from public.projects p
  where w.project_id=p.id and p.archived_at is not null;
create function private.sync_archive() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.work_items set project_archived=(new.archived_at is not null) where project_id=new.id;
  return new;
end $$;
create trigger sync_archive after update of archived_at on public.projects
  for each row when (new.archived_at is distinct from old.archived_at) execute function private.sync_archive();
create function private.item_archive() returns trigger language plpgsql set search_path='' as $$
begin
  select archived_at is not null into new.project_archived from public.projects where id=new.project_id;
  return new;
end $$;
create trigger item_archive before insert or update of project_id,project_archived on public.work_items
  for each row execute function private.item_archive();
drop index public.work_items_active_queue_slot;
create unique index work_items_active_queue_slot on public.work_items(assignee_id,due_date,queue_position)
  where not project_archived and queue_position is not null
    and status in ('Waiting','In Progress','For Review','Revision Requested');

-- Compare archived items with active jobs AND other rows being restored together.
create function public.restore_workload(p_project_id uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'item',w.id,'version',w.row_version,'stream',w.workstream_type,'person',a.display_name,
    'date',w.due_date,'position',w.queue_position,'other',o.id,'other_version',o.row_version,
    'project',p.project_no,'client',p.client_name,'other_stream',o.workstream_type,
    'blocked',coalesce(w.queue_position=o.queue_position,false)) order by w.id,o.id),'[]'::jsonb)
  from public.work_items w join public.work_items o on w.assignee_id=o.assignee_id
    and w.due_date=o.due_date and w.id<>o.id
  join public.projects p on p.id=o.project_id join public.profiles a on a.id=w.assignee_id
  where w.project_id=p_project_id and w.project_archived and (not o.project_archived or o.project_id=w.project_id)
    and w.status in ('Waiting','In Progress','For Review','Revision Requested')
    and o.status in ('Waiting','In Progress','For Review','Revision Requested')
$$;
revoke all on function public.restore_workload(uuid) from public,anon;
grant execute on function public.restore_workload(uuid) to authenticated;
create function public.change_project_archive(p_project_id uuid, p_expected_row_version bigint, p_archived boolean, p_reviewed jsonb)
returns public.projects language plpgsql security definer set search_path = '' as $$
declare workload jsonb; previous public.projects; result public.projects;
begin
  if not private.is_employee() then raise exception using errcode = '42501', message = 'Active employee access required'; end if;
  if p_expected_row_version is null or p_expected_row_version < 1 or p_archived is null then
    raise exception using errcode = '22023', message = 'Invalid archive request';
  end if;
  perform pg_advisory_xact_lock(80408,1);
  select * into previous from public.projects where id = p_project_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'Project not found'; end if;
  if previous.row_version <> p_expected_row_version then raise exception using errcode = '40001', message = 'Project changed; reload before saving'; end if;
  if (previous.archived_at is not null) = p_archived then return previous; end if;
  if not p_archived then
    workload:=public.restore_workload(p_project_id);
    if exists(select 1 from jsonb_array_elements(workload) e where (e->>'blocked')::boolean)
       or (workload<>'[]'::jsonb and workload is distinct from p_reviewed) then
      raise exception using errcode='P0001',message='Review schedule before restoring',detail=workload::text;
    end if;
  end if;
  update public.projects set archived_at = case when p_archived then now() else null end,
    archived_by = case when p_archived then auth.uid() else null end
    where id = p_project_id returning * into result;
  insert into public.activity_logs (project_id, operation, changes)
    values (result.id, case when p_archived then 'project_archived' else 'project_unarchived' end,
      jsonb_build_object('archived_at', jsonb_build_object('old', previous.archived_at, 'new', result.archived_at),
                        'restore_workload',jsonb_build_object('old',null,'new',workload),
                        'archived_by', jsonb_build_object('old', previous.archived_by, 'new', result.archived_by)));
  return result;
end;
$$;


revoke all on function public.change_project_archive(uuid,bigint,boolean,jsonb) from public,anon;
grant execute on function public.change_project_archive(uuid,bigint,boolean,jsonb) to authenticated;
create or replace function public.set_project_archived(p_project_id uuid,p_expected_row_version bigint,p_archived boolean)
returns public.projects language sql security invoker set search_path='' as $$
  select * from public.change_project_archive(p_project_id,p_expected_row_version,p_archived,null)
$$;

create or replace function public.schedule_work_item(
  p_work_item_id uuid, p_expected_row_version bigint, p_status text,
  p_assignee_id uuid, p_required boolean, p_priority_level text,
  p_revision text, p_notes text, p_due_date date, p_queue_position integer,
  p_clear_schedule boolean default false, p_change_note text default null,
  p_workload_acknowledged boolean default false, p_workload_token text default null
) returns public.work_items language plpgsql security definer set search_path = '' as $$
declare
  parent_id uuid; previous public.work_items; result public.work_items;
  next_due_date date; next_queue_position integer; before_values jsonb; after_values jsonb;
  changes jsonb; change_note text := nullif(btrim(p_change_note), '');
  constraint_name text; conflict jsonb; workload jsonb := '[]'::jsonb;
  fingerprint text; schedule_changed boolean; active_drafting boolean;
begin
  if not private.is_employee() then raise exception using errcode = '42501', message = 'Active employee access required'; end if;
  if p_expected_row_version is null or p_expected_row_version < 1
    or length(coalesce(p_notes, '')) > 2000 or length(coalesce(change_note, '')) > 2000 then
    raise exception using errcode = '22023', message = 'Invalid workstream fields or version';
  end if;
  -- One transaction-scoped scheduling lock keeps workload snapshots coherent
  -- across application RPCs, including moves between employees/dates. Small-team
  -- writes are short; readers and independent notes do not acquire this lock.
  perform pg_advisory_xact_lock(80408, 1);
  select project_id into parent_id from public.work_items where id = p_work_item_id;
  if not found then raise exception using errcode = 'P0002', message = 'Workstream not found'; end if;
  -- Keep parent-before-child lock ordering for project metadata/archive operations.
  perform 1 from public.projects where id = parent_id for update;
  select * into previous from public.work_items where id = p_work_item_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'Workstream not found'; end if;
  if previous.project_id <> parent_id or previous.row_version <> p_expected_row_version then
    raise exception using errcode = '40001', message = 'Workstream changed; reload before saving';
  end if;
  if p_assignee_id is distinct from previous.assignee_id and p_assignee_id is not null
    and not exists(select 1 from public.profiles where id = p_assignee_id and is_active) then
    raise exception using errcode = '22023', message = 'Choose an active employee';
  end if;
  if private.transition_needs_reason(previous.workstream_type,previous.status,p_status) and change_note is null then
    raise exception using errcode = '22023', message = 'A reason is required to reopen work';
  end if;
  next_due_date := p_due_date;
  next_queue_position := p_queue_position;
  if next_queue_position is not null and next_queue_position < 1 then
    raise exception using errcode = '22023', message = 'Queue position must be a positive integer';
  end if;
  if next_queue_position is not null and (p_assignee_id is null or next_due_date is null)
    and (previous.queue_position is null or p_clear_schedule is distinct from true) then
    raise exception using errcode = '22023', message = 'A queue position requires an assignee and deadline';
  end if;
  if p_assignee_id is null then
    if next_due_date is not null then raise exception using errcode = '22023', message = 'Unassigned work cannot have a deadline'; end if;
    if (previous.due_date is not null or previous.queue_position is not null) and p_clear_schedule is distinct from true then
      raise exception using errcode = '22023', message = 'Confirm clearing the deadline and queue when unassigning';
    end if;
    next_queue_position := null;
  elsif next_due_date is null and previous.queue_position is not null then
    if p_clear_schedule is distinct from true then
      raise exception using errcode = '22023', message = 'Confirm clearing the queue when removing the deadline';
    end if;
    next_queue_position := null;
  end if;

  if next_queue_position is not null and (p_assignee_id is null or next_due_date is null) then
    raise exception using errcode = '22023', message = 'A queue position requires an assignee and deadline';
  end if;
  active_drafting := p_status in ('Waiting','In Progress','For Review','Revision Requested');
  schedule_changed := previous.assignee_id is distinct from p_assignee_id
    or previous.due_date is distinct from next_due_date
    or previous.queue_position is distinct from next_queue_position
    or previous.status not in ('Waiting','In Progress','For Review','Revision Requested');
  if not previous.project_archived and active_drafting and p_assignee_id is not null and next_due_date is not null then
    select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'row_version', w.row_version,
      'project_no', p.project_no, 'client_name', p.client_name, 'archived', p.archived_at is not null,
      'workstream_type', w.workstream_type, 'status', w.status, 'due_date', w.due_date,
      'assignee_name', a.display_name, 'queue_position', w.queue_position,
      'priority_level', w.priority_level) order by w.id), '[]'::jsonb)
      into workload from public.work_items w
      join public.projects p on p.id = w.project_id join public.profiles a on a.id = w.assignee_id
      where not w.project_archived and w.id <> previous.id and w.assignee_id = p_assignee_id and w.due_date = next_due_date
        and w.status in ('Waiting','In Progress','For Review','Revision Requested');
    -- Hard conflicts take precedence over a confirmable warning. The unique
    -- index remains the final protection, including for direct SQL writers.
    if next_queue_position is not null and exists(
      select 1 from jsonb_array_elements(workload) e where (e ->> 'queue_position')::integer = next_queue_position
    ) then
      raise exception using errcode = '23505', message = 'Queue position already reserved',
        constraint = 'work_items_active_queue_slot';
    end if;
    if schedule_changed and jsonb_array_length(workload) > 0 then
      fingerprint := md5(jsonb_build_object('item', previous.id, 'version', previous.row_version,
        'assignee', p_assignee_id, 'date', next_due_date, 'queue', next_queue_position,
        'status', p_status, 'items', workload)::text);
      if p_workload_acknowledged is distinct from true or p_workload_token is distinct from fingerprint then
        raise exception using errcode = 'P0001', message = 'Same-day workload acknowledgement required',
          detail = jsonb_build_object('kind','workload_warning','token',fingerprint,
            'due_date',next_due_date,'assignee_id',p_assignee_id,'items',workload)::text;
      end if;
    end if;
  end if;

  before_values := jsonb_build_object('status', previous.status, 'assignee_id', previous.assignee_id,
    'required', previous.required, 'priority_level', previous.priority_level, 'revision', previous.revision,
    'notes', previous.notes, 'due_date', previous.due_date, 'queue_position', previous.queue_position);
  after_values := jsonb_build_object('status', p_status, 'assignee_id', p_assignee_id,
    'required', p_required, 'priority_level', p_priority_level, 'revision', nullif(btrim(p_revision), ''),
    'notes', coalesce(p_notes, ''), 'due_date', next_due_date, 'queue_position', next_queue_position);
  select coalesce(jsonb_object_agg(e.key, jsonb_build_object('old', before_values -> e.key, 'new', e.value)), '{}'::jsonb)
    into changes from jsonb_each(after_values) e where before_values -> e.key is distinct from e.value;
  if changes = '{}'::jsonb then
    if change_note is not null then
      insert into public.activity_logs(project_id, work_item_id, operation, worknote)
        values(parent_id, previous.id, 'worknote', change_note);
    end if;
    return previous;
  end if;
  if fingerprint is not null then
    changes := changes || jsonb_build_object('workload_acknowledgement',
      jsonb_build_object('old',null,'new',jsonb_build_object('token',fingerprint,'items',workload)));
  end if;
  update public.work_items set status = p_status, assignee_id = p_assignee_id, required = p_required,
    priority_level = p_priority_level, revision = nullif(btrim(p_revision), ''), notes = coalesce(p_notes, ''),
    due_date = next_due_date, queue_position = next_queue_position
    where id = previous.id returning * into result;
  update public.projects set last_activity_at = now() where id = parent_id;
  insert into public.activity_logs(project_id, work_item_id, operation, changes, worknote)
    values(parent_id, result.id, 'work_item_updated', changes, change_note);
  return result;
exception when unique_violation then
  get stacked diagnostics constraint_name = CONSTRAINT_NAME;
  if constraint_name <> 'work_items_active_queue_slot' then raise; end if;
  select jsonb_build_object('project_no', p.project_no, 'client_name', p.client_name,
      'workstream_type', w.workstream_type, 'due_date', w.due_date,
      'assignee_name', a.display_name, 'queue_position', w.queue_position)
    into conflict from public.work_items w
    join public.projects p on p.id = w.project_id join public.profiles a on a.id = w.assignee_id
    where not w.project_archived and w.id <> p_work_item_id and w.assignee_id = p_assignee_id
      and w.due_date = next_due_date and w.queue_position = next_queue_position
      and w.status in ('Waiting','In Progress','For Review','Revision Requested') limit 1;
  raise exception using errcode = '23505', message = 'Queue position already reserved', detail = coalesce(conflict::text, '{}');
end;
$$;

-- A review decision is separate from the subsequent delivery.
alter table public.revision_history add unique(id,work_item_id);
alter table public.revision_impacts
  add column resolved_by_revision_id uuid,
  add column resolved_at timestamptz,
  add column resolved_by uuid references public.profiles(id),
  add foreign key(resolved_by_revision_id,target_work_item_id) references public.revision_history(id,work_item_id),
  add constraint impact_resolution_complete check (
    (resolved_by_revision_id is null and resolved_at is null and resolved_by is null)
    or (review_state='Changes Required' and resolved_by_revision_id is not null and resolved_at is not null and resolved_by is not null));
create index impact_followups on public.revision_impacts(target_work_item_id)
  where resolved_by_revision_id is null and review_state in ('Needs Review','Changes Required');

create function private.guard_resolution() returns trigger language plpgsql set search_path='' as $$
begin
  if old.resolved_by_revision_id is not null then
    raise exception using errcode='40001',message='Correction already delivered';
  end if;
  return new;
end $$;
create trigger guard_resolution before update on public.revision_impacts
  for each row execute function private.guard_resolution();

-- Preserve older impacts on exclusion. When work returns, check the latest
-- applicable BP again unless it already has an actual decision.
create function private.scope_review() returns trigger language plpgsql security definer set search_path='' as $$
declare impact public.revision_impacts;
begin
  if new.status='Not Needed' then
    new.bp_review_state:='Not Required';
  elsif old.status='Not Needed' then
    select i.* into impact from public.revision_impacts i join public.revision_history b on b.id=i.bp_revision_id
      where i.target_work_item_id=new.id order by b.issue_order desc limit 1 for update of i;
    if found then
      if impact.review_state='Not Required' then
        update public.revision_impacts set review_state='Needs Review',reviewed_by=null,reviewed_at=null,
          notes='Workstream returned to scope.' where id=impact.id returning * into impact;
      end if;
      new.bp_review_state:=impact.review_state;
    end if;
  end if;
  return new;
end $$;
create trigger scope_review before update of status on public.work_items
  for each row when (old.status is distinct from new.status and new.workstream_type in ('kitchen','takeoffs'))
  execute function private.scope_review();

create or replace function public.issue_work_item_revision(
  p_work_item_id uuid,p_expected_row_version bigint,p_revision_label text,
  p_based_on_bp_revision_id uuid,p_notes text
) returns public.revision_history language plpgsql security definer set search_path='' as $$
declare
  parent_id uuid; item public.work_items; target public.work_items; issued public.revision_history;
  label text:=nullif(btrim(p_revision_label),''); note text:=nullif(btrim(p_notes),'');
begin
  if not private.is_employee() then raise exception using errcode='42501',message='Active employee access required'; end if;
  if p_expected_row_version is null or p_expected_row_version<1 or label is null or length(label)>40
    or note is null or length(note)>2000 then raise exception using errcode='22023',message='Provide revision, issue note and expected version'; end if;
  select project_id into parent_id from public.work_items where id=p_work_item_id;
  if not found then raise exception using errcode='P0002',message='Workstream not found'; end if;
  perform 1 from public.projects where id=parent_id for update;
  select * into item from public.work_items where id=p_work_item_id for update;
  if item.project_id<>parent_id or item.row_version<>p_expected_row_version then raise exception using errcode='40001',message='Workstream changed; reload'; end if;
  if item.workstream_type not in ('bp','kitchen','takeoffs') then raise exception using errcode='22023',message='Issuing is available for BP, Kitchen and Takeoffs'; end if;
  if item.workstream_type='bp' and p_based_on_bp_revision_id is not null then raise exception using errcode='22023',message='BP cannot have a BP basis'; end if;
  if item.workstream_type='bp' and (select count(*) from public.work_items where project_id=parent_id and workstream_type in ('kitchen','takeoffs'))<>2 then
    raise exception using errcode='22023',message='Initialize both Kitchen and Takeoffs before issuing BP';
  end if;
  if p_based_on_bp_revision_id is not null and not exists(select 1 from public.revision_history
    where id=p_based_on_bp_revision_id and project_id=parent_id and workstream_type='bp') then
    raise exception using errcode='22023',message='Choose an issued BP revision from this project';
  end if;
  if item.workstream_type in ('kitchen','takeoffs') and p_based_on_bp_revision_id is null
    and exists(select 1 from public.revision_history where project_id=parent_id and workstream_type='bp') then
    raise exception using errcode='22023',message='Select the issued BP basis';
  end if;
  insert into public.revision_history(project_id,work_item_id,workstream_type,revision_label,based_on_bp_revision_id,notes)
    values(parent_id,item.id,item.workstream_type,label,p_based_on_bp_revision_id,note) returning * into issued;
  update public.work_items set revision=label,
    bp_reference_revision_id=case when workstream_type in ('kitchen','takeoffs') then p_based_on_bp_revision_id else bp_reference_revision_id end
    where id=item.id;
  insert into public.activity_logs(project_id,work_item_id,operation,changes,worknote)
    values(parent_id,item.id,'revision_issued',jsonb_build_object(
      'revision',jsonb_build_object('old',item.revision,'new',label),
      'issued_revision_label',jsonb_build_object('old',null,'new',label),
      'bp_reference_revision_id',jsonb_build_object('old',item.bp_reference_revision_id,'new',p_based_on_bp_revision_id)),note);
  if item.workstream_type='bp' then
    for target in select * from public.work_items where project_id=parent_id
      and workstream_type in ('kitchen','takeoffs') order by id for update loop
      insert into public.revision_impacts(project_id,bp_revision_id,target_work_item_id,target_workstream_type,notes)
        values(parent_id,issued.id,target.id,target.workstream_type,note);
      if target.status='Not Needed' then
        update public.revision_impacts set review_state='Not Required',reviewed_by=auth.uid(),
          reviewed_at=now(),notes='Automatically excluded because this workstream is Not Needed.'
          where bp_revision_id=issued.id and target_work_item_id=target.id;
        continue;
      end if;
      update public.work_items set bp_review_state='Needs Review' where id=target.id;
      insert into public.activity_logs(project_id,work_item_id,operation,changes,worknote)
        values(parent_id,target.id,'work_item_updated',jsonb_build_object(
          'bp_review_state',jsonb_build_object('old',target.bp_review_state,'new','Needs Review'),
          'bp_issue_label',jsonb_build_object('old',null,'new',label)),note);
    end loop;
  end if;
  update public.projects set updated_at=now() where id=parent_id;
  return issued;
end $$;


-- One atomic issue may address multiple explicitly selected, versioned checks.
create function public.issue_and_resolve(p_work_item_id uuid,p_expected_row_version bigint,p_revision_label text,
  p_based_on_bp_revision_id uuid,p_notes text,p_resolutions jsonb)
returns public.revision_history language plpgsql security definer set search_path='' as $$
declare issued public.revision_history; entry jsonb; impact public.revision_impacts; basis_order bigint;
begin
  if jsonb_typeof(p_resolutions) is distinct from 'array' or p_based_on_bp_revision_id is null then
    raise exception using errcode='22023',message='Select the BP basis and corrections';
  end if;
  issued:=public.issue_work_item_revision(p_work_item_id,p_expected_row_version,p_revision_label,p_based_on_bp_revision_id,p_notes);
  select issue_order into strict basis_order from public.revision_history where id=p_based_on_bp_revision_id;
  for entry in select value from jsonb_array_elements(p_resolutions) loop
    update public.revision_impacts i set resolved_by_revision_id=issued.id,resolved_at=now(),resolved_by=auth.uid()
      from public.revision_history b where i.id=(entry->>'id')::uuid and i.target_work_item_id=issued.work_item_id
        and i.review_state='Changes Required' and i.resolved_by_revision_id is null
        and i.row_version=(entry->>'version')::bigint and b.id=i.bp_revision_id and b.issue_order<=basis_order
      returning i.* into impact;
    if not found then raise exception using errcode='40001',message='Check the correction and BP basis'; end if;
    insert into public.activity_logs(project_id,work_item_id,operation,changes,worknote)
      values(issued.project_id,issued.work_item_id,'revision_reviewed',
        jsonb_build_object('resolved_by_revision_id',jsonb_build_object('old',null,'new',issued.id),
          'impact_id',jsonb_build_object('old',null,'new',impact.id)),
        'BP '||(select revision_label from public.revision_history where id=impact.bp_revision_id)||' changes addressed by '||issued.revision_label);
  end loop;
  return issued;
end $$;
revoke all on function public.issue_and_resolve(uuid,bigint,text,uuid,text,jsonb) from public,anon;
grant execute on function public.issue_and_resolve(uuid,bigint,text,uuid,text,jsonb) to authenticated;

-- This summary includes historical requests. Never infer delivery from a label.
create function private.followups(w public.work_items) returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'reviews',greatest(count(*) filter(where review_state='Needs Review'),
      case when w.status<>'Not Needed' and w.bp_review_state='Needs Review' then 1 else 0 end),
    'changes',count(*) filter(where review_state='Changes Required'))
  from public.revision_impacts i where i.target_work_item_id=w.id and w.status<>'Not Needed'
    and i.resolved_by_revision_id is null and i.review_state in ('Needs Review','Changes Required')
$$;
revoke all on function private.followups(public.work_items) from public,anon;
grant execute on function private.followups(public.work_items) to authenticated;

-- Computed field for the project detail query in PostgREST.
create function public.followups(public.work_items) returns jsonb
  language sql stable security invoker set search_path='' as $$select private.followups($1)$$;
revoke all on function public.followups(public.work_items) from public,anon;
grant execute on function public.followups(public.work_items) to authenticated;

create or replace function public.search_projects(
  p_query text default '',p_archive text default 'active',p_workstream text default null,
  p_status text default null,p_assignee_id uuid default null,p_unassigned boolean default false,
  p_priority text default null,p_due_from date default null,p_due_to date default null,
  p_needs_bp_review boolean default false,p_workflow text default null,
  p_page integer default 1,p_page_size integer default 20
) returns jsonb language plpgsql stable security invoker set search_path='' as $$
begin
  if not private.is_employee() then raise exception using errcode='42501',message='Active employee access required'; end if;
  if p_archive is null or p_archive not in ('active','archived','all') or length(coalesce(p_query,''))>120
    or (p_workstream is not null and p_workstream not in ('quotation','cp','bp','kitchen','takeoffs'))
    or (p_status is not null and p_status not in ('Waiting','In Progress','For Review','For Client Review','Revision Requested','Done','Not Needed'))
    or (p_priority is not null and p_priority not in ('High','Medium','Low'))
    or (p_workflow is not null and p_workflow not in ('awaiting_client','required_open','all_required_done','scope_unconfirmed'))
    or p_unassigned is null or p_needs_bp_review is null or (p_unassigned and p_assignee_id is not null)
    or (p_due_from is not null and p_due_from not between date '0001-01-01' and date '9999-12-31')
    or (p_due_to is not null and p_due_to not between date '0001-01-01' and date '9999-12-31')
    or p_due_from>p_due_to or p_page is null or p_page<1 or p_page>1000000
    or p_page_size is null or p_page_size<1 or p_page_size>50 then
    raise exception using errcode='22023',message='Invalid project filters or page';
  end if;
  return (
    with matched as materialized (
      select p.* from public.projects p
      cross join lateral (
        select count(*) as items,count(distinct w.workstream_type) as types,
          count(*) filter(where w.required is true and w.status<>'Not Needed') as required_count,
          count(*) filter(where w.required is true and w.status not in ('Done','Not Needed')) as open_count,
          count(*) filter(where w.required is null and w.status<>'Not Needed') as unknown_count,
          count(*) filter(where w.status='For Client Review') as client_count
        from public.work_items w where w.project_id=p.id
      ) s
      where (p_archive='all' or (p_archive='active' and p.archived_at is null) or (p_archive='archived' and p.archived_at is not null))
        and (coalesce(btrim(p_query),'')='' or strpos(lower(p.project_no),lower(btrim(p_query)))>0 or strpos(lower(p.client_name),lower(btrim(p_query)))>0)
        and (p_workflow is null
          or (p_workflow='awaiting_client' and s.client_count>0)
          or (p_workflow='required_open' and s.open_count>0)
          or (p_workflow='scope_unconfirmed' and (s.items<>5 or s.types<>5 or s.unknown_count>0))
          or (p_workflow='all_required_done' and s.items=5 and s.types=5 and s.unknown_count=0 and s.required_count>0 and s.open_count=0
            and not exists(select 1 from public.work_items f where f.project_id=p.id and f.required
              and private.followups(f)<>'{"reviews":0,"changes":0}'::jsonb)))
        and ((p_workstream is null and p_status is null and p_assignee_id is null and not p_unassigned
          and p_priority is null and p_due_from is null and p_due_to is null and not p_needs_bp_review)
          or exists(select 1 from public.work_items w where w.project_id=p.id
            and (p_workstream is null or w.workstream_type=p_workstream)
            and (p_status is null or w.status=p_status)
            and (p_assignee_id is null or w.assignee_id=p_assignee_id)
            and (not p_unassigned or w.assignee_id is null)
            and (p_priority is null or w.priority_level=p_priority)
            and (p_due_from is null or w.due_date>=p_due_from)
            and (p_due_to is null or w.due_date<=p_due_to)
            and (not p_needs_bp_review or (w.workstream_type in ('kitchen','takeoffs') and private.followups(w) <> '{"reviews":0,"changes":0}'::jsonb))))
    ), totals as (select count(*) as total from matched), paging as (
      select total,greatest(1,(total+p_page_size-1)/p_page_size) as page_count,
        least(p_page,greatest(1,(total+p_page_size-1)/p_page_size)) as page from totals
    )
    select jsonb_build_object('total',pg.total,'page',pg.page,'page_size',p_page_size,'page_count',pg.page_count,
      'projects',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('work_items',coalesce((
        select jsonb_agg(to_jsonb(w)||jsonb_build_object('followups',private.followups(w),
          'assignee',case when a.id is null then null else jsonb_build_object('id',a.id,'display_name',a.display_name) end,
          'bp_reference',case when b.id is null then null else jsonb_build_object('revision_label',b.revision_label) end,
          'bp_reviewed',case when r.id is null then null else jsonb_build_object('revision_label',r.revision_label) end) order by w.workstream_type)
        from public.work_items w left join public.profiles a on a.id=w.assignee_id
          left join public.revision_history b on b.id=w.bp_reference_revision_id
          left join public.revision_history r on r.id=w.bp_reviewed_revision_id where w.project_id=p.id),'[]'::jsonb)) order by p.last_activity_at desc,p.id)
        from (select * from matched order by last_activity_at desc,id limit p_page_size offset ((pg.page-1)*p_page_size)) p),'[]'::jsonb))
    from paging pg
  );
end $$;
revoke all on function public.search_projects(text,text,text,text,uuid,boolean,text,date,date,boolean,text,integer,integer) from public,anon,authenticated;
grant execute on function public.search_projects(text,text,text,text,uuid,boolean,text,date,date,boolean,text,integer,integer) to authenticated;
revoke all on function private.sync_archive(),private.item_archive(),
  private.scope_review(),private.project_metadata(),private.guard_resolution() from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
