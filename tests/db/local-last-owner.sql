-- Disposable loopback DB only, executed by local-db-sql.mjs. No schema changes.
begin;
do $probe$
declare keep_id uuid; blocked boolean;
begin
  select id into strict keep_id from public.admin_profiles where role = 'owner' and active order by id limit 1;
  update public.admin_profiles set active = false where role = 'owner' and active and id <> keep_id;
  blocked := false;
  begin
    update public.admin_profiles set role = 'manager' where id = keep_id;
  exception when restrict_violation then blocked := true;
  end;
  if not blocked then raise exception 'last Owner demotion succeeded'; end if;
  blocked := false;
  begin
    update public.admin_profiles set active = false where id = keep_id;
  exception when restrict_violation then blocked := true;
  end;
  if not blocked then raise exception 'last Owner deactivation succeeded'; end if;
  blocked := false;
  begin
    delete from public.admin_profiles where id = keep_id;
  exception when restrict_violation then blocked := true;
  end;
  if not blocked then raise exception 'last Owner deletion succeeded'; end if;
end
$probe$;
rollback;
