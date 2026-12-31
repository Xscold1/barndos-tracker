-- Optional cutover after migration 015. Verify any external import clients use
-- the versioned RPCs first. Staff retain cross-department rights via those RPCs.
begin;
do $$
begin
  if to_regprocedure('public.change_project_archive(uuid,bigint,boolean,jsonb)') is null then
    raise exception 'Apply the workflow migration first';
  end if;
end $$;
revoke insert,update on public.projects,public.work_items from authenticated;
revoke insert on public.activity_logs from authenticated;
-- To restore the previous grants, use GRANT INSERT, UPDATE on projects and
-- work_items and GRANT INSERT on activity_logs to authenticated with RLS enabled.
commit;
