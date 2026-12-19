-- Existing row policies and table grants apply to the new localized fields.
alter table public.product_content
  add column benefits text,
  add column directions text,
  add column safety text;

alter table public.shop_settings
  add column instagram_url text check (
    length(instagram_url) <= 500 and instagram_url ~* '^https://(www[.])?instagram[.]com(/[^[:space:][:cntrl:]]*)?$'
  ),
  add column facebook_url text check (
    length(facebook_url) <= 500 and facebook_url ~* '^https://(www[.])?facebook[.]com(/[^[:space:][:cntrl:]]*)?$'
  ),
  add column tiktok_url text check (
    length(tiktok_url) <= 500 and tiktok_url ~* '^https://(www[.])?tiktok[.]com(/[^[:space:][:cntrl:]]*)?$'
  );

-- Managers must not inherit the Owner's table-wide settings permission.
create function public.jojo_save_social_links(
  p_version timestamptz, p_instagram text, p_facebook text, p_tiktok text
) returns timestamptz language plpgsql security definer set search_path = '' as $$
declare stamp timestamptz;
begin
  if not coalesce(public.jojo_admin_role() in ('owner','manager'),false) then
    raise insufficient_privilege;
  end if;
  update public.shop_settings set instagram_url=p_instagram,
    facebook_url=p_facebook, tiktok_url=p_tiktok
    where id and updated_at=p_version returning updated_at into stamp;
  return stamp;
end;
$$;
revoke execute on function public.jojo_save_social_links(timestamptz,text,text,text) from public, anon, service_role;
grant execute on function public.jojo_save_social_links(timestamptz,text,text,text) to authenticated;

create type public.order_issue_kind as enum ('damaged','wrong_item','missing_item','other');
create table public.order_issues (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  kind public.order_issue_kind not null,
  message text not null check (length(btrim(message)) between 1 and 1000),
  created_at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open','resolved')),
  resolved_by uuid references auth.users(id),
  resolved_at timestamptz,
  check ((status='open' and resolved_by is null and resolved_at is null)
      or (status='resolved' and resolved_by is not null and resolved_at is not null))
);
create index order_issues_order on public.order_issues(order_id,created_at desc);
create index order_issues_open on public.order_issues(created_at) where status='open';
alter table public.order_issues enable row level security;
revoke all on public.order_issues from public, anon, authenticated;
grant select, update(status) on public.order_issues to authenticated;
grant select on public.order_issues to service_role;
create policy issues_read on public.order_issues for select to authenticated
  using ((select public.jojo_is_staff()));
create policy issues_resolve on public.order_issues for update to authenticated
  using (status='open' and (select public.jojo_is_staff()))
  with check (status='resolved' and resolved_by=(select auth.uid()));

create function public.jojo_stamp_issue() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.resolved_by := auth.uid();
  new.resolved_at := now();
  return new;
end;
$$;
revoke execute on function public.jojo_stamp_issue() from public,anon,authenticated;
create trigger stamp_issue before update of status on public.order_issues
  for each row execute function public.jojo_stamp_issue();

-- One bounded counter, including failed matches. No submitted phone, IP or
-- order number is retained for rejected attempts. UPSERT serializes callers.
create table jojo_private.issue_attempts (
  singleton boolean primary key default true check (singleton),
  bucket timestamptz not null,
  attempts integer not null
);
revoke all on jojo_private.issue_attempts from public, anon, authenticated;

create function public.jojo_report_order_issue(
  p_order_number text, p_phone text, p_kind public.order_issue_kind, p_message text
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  digits text;
  target uuid;
  hits integer;
  today timestamptz := date_trunc('day', now(), 'Africa/Dar_es_Salaam');
begin
  insert into jojo_private.issue_attempts as a (bucket,attempts)
    values (date_trunc('minute',clock_timestamp()),1)
    on conflict (singleton) do update set bucket=excluded.bucket,
      attempts=case when a.bucket=excluded.bucket then least(301,a.attempts+1) else 1 end
    returning attempts into hits;
  if hits > 300 or p_kind is null or length(p_order_number)>64 or length(p_phone)>64
    or p_message is null or length(p_message)>1000 or p_message !~ '[^[:space:]]' then
    return true;
  end if;

  digits := regexp_replace(replace(p_phone,'(0)',''),'[[:space:]().-]','','g');
  if digits is null or digits !~ '^[+]?[0-9]+$' then return true; end if;
  digits := regexp_replace(digits,'^[+]','');
  digits := regexp_replace(digits,'^00','');
  digits := regexp_replace(digits,'^255','');
  if length(digits)=10 then digits := regexp_replace(digits,'^0',''); end if;
  if digits !~ '^[67][0-9]{8}$' then return true; end if;

  select id into target from public.orders
    where order_number=upper(btrim(p_order_number))
      and customer_phone_e164='+255'||digits
      and placed_at >= now()-interval '14 days';
  if target is not null and (select count(*) from public.order_issues
    where order_id=target and created_at>=today and created_at<today+interval '1 day') < 3 then
    insert into public.order_issues(order_id,kind,message) values(target,p_kind,btrim(p_message));
  end if;
  return true;
end;
$$;
revoke execute on function public.jojo_report_order_issue(text,text,public.order_issue_kind,text) from public;
grant execute on function public.jojo_report_order_issue(text,text,public.order_issue_kind,text) to anon, authenticated;
