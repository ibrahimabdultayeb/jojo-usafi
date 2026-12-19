-- No caller-supplied identity or timestamp. The conditional update also
-- serializes simultaneous requests from multiple tabs and server instances.
create function public.jojo_touch_staff()
returns void
language sql security definer
set search_path = ''
as $$
  update public.admin_profiles
  set last_seen_at = now()
  where auth_user_id = auth.uid() and active
    and (last_seen_at is null or last_seen_at <= now() - interval '5 minutes');
$$;

revoke all on function public.jojo_touch_staff() from public, anon, service_role;
grant execute on function public.jojo_touch_staff() to authenticated;
