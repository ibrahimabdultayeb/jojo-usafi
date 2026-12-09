-- BE-09 / UNAPPLIED. DEVELOPMENT ONLY. Never place in migrations or production.
-- Lead must independently verify the Dashboard project before setting DB markers.
begin;
do $$
begin
  if current_setting('app.settings.jojo_qa_environment', true) is distinct from 'development'
     or current_setting('app.settings.jojo_qa_project_ref', true) is distinct from 'dyjhacbbedytcstxxjzl' then
    raise exception 'BLOCKED: qa.development-installation-required';
  end if;
end;
$$;

create schema jojo_qa;
revoke all on schema jojo_qa from public, anon, authenticated, service_role;

create table jojo_qa.installation (
  singleton boolean primary key check (singleton),
  project_ref text not null check (project_ref = 'dyjhacbbedytcstxxjzl'),
  environment text not null check (environment = 'development')
);
insert into jojo_qa.installation values (true, 'dyjhacbbedytcstxxjzl', 'development');

create table jojo_qa.runs (
  run_id uuid primary key,
  owner uuid not null unique,
  marker text not null unique,
  object_id uuid not null unique,
  object_version text not null,
  lease_metadata jsonb not null,
  active boolean not null default true
);
create unique index qa_one_active_run on jojo_qa.runs(active) where active;

create table jojo_qa.receipts (
  run_id uuid not null references jojo_qa.runs(run_id),
  table_name text not null check (table_name in ('products','customers','delivery_zones','orders')),
  row_id uuid not null,
  marker text not null,
  snapshot jsonb not null,
  attempt_key uuid,
  deleted boolean not null default false,
  primary key (table_name, row_id),
  check ((table_name = 'orders') = (attempt_key is not null))
);
alter table jojo_qa.installation enable row level security;
alter table jojo_qa.runs enable row level security;
alter table jojo_qa.receipts enable row level security;
revoke all on all tables in schema jojo_qa from public, anon, authenticated, service_role;

create function jojo_qa.assert_dev() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if current_setting('app.settings.jojo_qa_environment', true) is distinct from 'development'
     or current_setting('app.settings.jojo_qa_project_ref', true) is distinct from 'dyjhacbbedytcstxxjzl'
     or not exists (select 1 from jojo_qa.installation where singleton
       and project_ref = 'dyjhacbbedytcstxxjzl' and environment = 'development') then
    raise exception 'BLOCKED: qa.development-installation-required';
  end if;
end;
$$;

create function jojo_qa.valid_uuid(p text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', false);
$$;

-- SQL cannot read Storage object bodies. QA must upload identical binding metadata
-- AND body, insert-only. This immutable object id/version is bound once per run.
create function public.qa_bind_lease(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o storage.objects; r jojo_qa.runs; meta jsonb;
begin
  perform jojo_qa.assert_dev();
  if not jojo_qa.valid_uuid(p->>'owner') or not jojo_qa.valid_uuid(p->>'runId')
     or p->>'projectRef' is distinct from 'dyjhacbbedytcstxxjzl'
     or p->>'marker' is distinct from 'QA-RUN:' || (p->>'runId') then
    raise exception 'BLOCKED: lease.binding';
  end if;
  select * into strict o from storage.objects
    where bucket_id = 'qa-mutation-leases' and name = 'project.json' for update;
  meta := to_jsonb(o)->'user_metadata';
  if meta->>'owner' is distinct from p->>'owner'
     or meta->>'runId' is distinct from p->>'runId'
     or meta->>'marker' is distinct from p->>'marker'
     or meta->>'projectRef' is distinct from p->>'projectRef'
     or nullif(to_jsonb(o)->>'version','') is null
     or not exists (select 1 from storage.buckets where id = 'qa-mutation-leases' and public = false) then
    raise exception 'BLOCKED: lease.storage-binding';
  end if;
  -- Plain INSERT: no takeover, adoption, replay or resurrection.
  insert into jojo_qa.runs(run_id, owner, marker, object_id, object_version, lease_metadata)
    values ((p->>'runId')::uuid, (p->>'owner')::uuid, p->>'marker',
      o.id, to_jsonb(o)->>'version', meta) returning * into r;
  return jsonb_build_object('runId',r.run_id,'bound',true);
end;
$$;

create function jojo_qa.assert_lease(p jsonb) returns jojo_qa.runs
language plpgsql security definer set search_path = '' as $$
declare r jojo_qa.runs; o storage.objects;
begin
  perform jojo_qa.assert_dev();
  if not jojo_qa.valid_uuid(p->>'owner') or not jojo_qa.valid_uuid(p->>'runId')
     or p->>'projectRef' is distinct from 'dyjhacbbedytcstxxjzl'
     or p->>'marker' is distinct from 'QA-RUN:' || (p->>'runId') then
    raise exception 'BLOCKED: lease.binding';
  end if;
  select * into strict r from jojo_qa.runs
    where active and run_id = (p->>'runId')::uuid and owner = (p->>'owner')::uuid
      and marker = p->>'marker' for update;
  select * into strict o from storage.objects
    where bucket_id = 'qa-mutation-leases' and name = 'project.json' for update;
  if o.id <> r.object_id or to_jsonb(o)->>'version' is distinct from r.object_version
     or to_jsonb(o)->'user_metadata' is distinct from r.lease_metadata
     or not exists (select 1 from storage.buckets where id = 'qa-mutation-leases' and public = false) then
    raise exception 'BLOCKED: lease.changed';
  end if;
  return r;
end;
$$;

-- Insertion provenance is captured transactionally, never adopted by a reread.
create function jojo_qa.capture_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s jsonb; m text; r jojo_qa.runs; t text; a uuid;
begin
  t := tg_table_name;
  if tg_table_schema = 'jojo_private' and t = 'checkout_attempts' then
    select to_jsonb(o) into strict s from public.orders o where id = new.order_id;
    t := 'orders'; m := s->>'customer_note'; a := new.attempt_key;
  elsif tg_table_schema = 'public' and t in ('customers','delivery_zones','products') then
    s := to_jsonb(new);
    m := case when t = 'products' then s->>'sku' else s->>'notes' end;
  else
    raise exception 'BLOCKED: receipt.trigger-target';
  end if;
  if (t = 'products' and coalesce(m,'') !~ '^ZZ[0-9A-F]{32}-')
     or (t <> 'products' and left(coalesce(m,''),7) <> 'QA-RUN:') then
    return new;
  end if;
  perform jojo_qa.assert_dev();
  select * into strict r from jojo_qa.runs where active
    and (case when t = 'products'
      then m = 'ZZ' || upper(replace(run_id::text,'-','')) || '-P1'
      else m = marker end);
  perform jojo_qa.assert_lease(jsonb_build_object('owner',r.owner,'runId',r.run_id,
    'marker',r.marker,'projectRef','dyjhacbbedytcstxxjzl'));
  insert into jojo_qa.receipts(run_id,table_name,row_id,marker,snapshot,attempt_key)
    values (r.run_id,t,(s->>'id')::uuid,m,s,a);
  return new;
end;
$$;

create trigger qa_capture_customer after insert on public.customers
  for each row execute function jojo_qa.capture_insert();
create trigger qa_capture_zone after insert on public.delivery_zones
  for each row execute function jojo_qa.capture_insert();
create trigger qa_capture_product after insert on public.products
  for each row execute function jojo_qa.capture_insert();
create trigger qa_capture_attempt after insert on jojo_private.checkout_attempts
  for each row execute function jojo_qa.capture_insert();

create function public.qa_owned_cleanup(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r jojo_qa.runs; j jsonb; rec jojo_qa.receipts;
  t regclass; col text; current_row jsonb; dep record;
  child record; n integer; output jsonb := '[]'::jsonb;
begin
  r := jojo_qa.assert_lease(p);
  if jsonb_typeof(p->'receipts') is distinct from 'array' then
    raise exception 'BLOCKED: cleanup.receipts';
  end if;
  n := jsonb_array_length(p->'receipts');
  if n < 1 or n > 1000
     or n <> (select count(*) from jojo_qa.receipts where run_id = r.run_id and not deleted)
     or n <> (select count(distinct (value->>'table',value->>'id')) from jsonb_array_elements(p->'receipts')) then
    raise exception 'BLOCKED: cleanup.incomplete-or-duplicate';
  end if;
  -- Lock all allowed parent tables in fixed order to freeze both rows and DDL.
  -- Conservative dev-only operation: lock_timeout/deadlocks abort, never bypass.
  lock table public.customers, public.delivery_zones, public.orders, public.products
    in share row exclusive mode;
  for j in select value from jsonb_array_elements(p->'receipts') order by value->>'table',value->>'id' loop
    if not jojo_qa.valid_uuid(j->>'id') or j->'confirmed' is distinct from 'true'::jsonb then
      raise exception 'BLOCKED: cleanup.unconfirmed';
    end if;
    -- No caller-supplied SQL identifier reaches EXECUTE.
    case j->>'table'
      when 'products' then t := 'public.products'::regclass; col := 'sku';
      when 'customers' then t := 'public.customers'::regclass; col := 'notes';
      when 'delivery_zones' then t := 'public.delivery_zones'::regclass; col := 'notes';
      when 'orders' then t := 'public.orders'::regclass; col := 'customer_note';
      else raise exception 'BLOCKED: cleanup.table';
    end case;
    if j->>'column' is distinct from col then raise exception 'BLOCKED: cleanup.column'; end if;
    select * into strict rec from jojo_qa.receipts where run_id = r.run_id
      and table_name = j->>'table' and row_id = (j->>'id')::uuid and not deleted for update;
    if j->>'marker' is distinct from rec.marker
       or rec.marker is distinct from (case when col = 'sku'
         then 'ZZ' || upper(replace(r.run_id::text,'-','')) || '-P1' else r.marker end) then
      raise exception 'BLOCKED: cleanup.marker';
    end if;
    execute format('select to_jsonb(x) from %s x where id = $1 for update',t)
      into current_row using rec.row_id;
    if current_row is distinct from rec.snapshot or current_row->>col is distinct from rec.marker then
      raise exception 'BLOCKED: cleanup.row-changed';
    end if;
    if j->>'table' = 'orders' then
      perform 1 from jojo_private.checkout_attempts
        where attempt_key = rec.attempt_key and order_id = rec.row_id for update;
      if not found or j->>'attemptKey' is distinct from rec.attempt_key::text then
        raise exception 'BLOCKED: cleanup.creation-binding';
      end if;
      -- A binding proves order creation, not ownership of subsequent events.
      -- No deletion exception is introduced for append-only history.
      raise exception 'BLOCKED: cleanup.order-ledger-treatment-required';
    end if;
    for dep in
      select c.conkey,c.confkey,ns.nspname,cl.relname,
        ca.attname as child_column,pa.attname as parent_column
      from pg_catalog.pg_constraint c
      join pg_catalog.pg_class cl on cl.oid = c.conrelid
      join pg_catalog.pg_namespace ns on ns.oid = cl.relnamespace
      join pg_catalog.pg_attribute ca on ca.attrelid=c.conrelid and ca.attnum=c.conkey[1]
      join pg_catalog.pg_attribute pa on pa.attrelid=c.confrelid and pa.attnum=c.confkey[1]
      where c.contype='f' and c.confrelid=t
      order by c.conrelid,c.oid
    loop
      if cardinality(dep.conkey) <> 1 or cardinality(dep.confkey) <> 1 or dep.parent_column <> 'id' then
        raise exception 'BLOCKED: cleanup.unsupported-dependency';
      end if;
      -- Identifiers here come only from the trusted PostgreSQL catalogue.
      execute format('lock table %I.%I in share row exclusive mode',dep.nspname,dep.relname);
      for child in execute format('select 1 from %I.%I where %I=$1 for update',
        dep.nspname,dep.relname,dep.child_column) using rec.row_id loop
        raise exception 'BLOCKED: cleanup.dependency-remains';
      end loop;
    end loop;
  end loop;
  -- Validate the entire journal before deleting anything; exceptions roll back all.
  for j in select value from jsonb_array_elements(p->'receipts') order by value->>'table',value->>'id' loop
    case j->>'table'
      when 'products' then t := 'public.products'::regclass; col := 'sku';
      when 'customers' then t := 'public.customers'::regclass; col := 'notes';
      when 'delivery_zones' then t := 'public.delivery_zones'::regclass; col := 'notes';
      else raise exception 'BLOCKED: cleanup.table';
    end case;
    execute format('delete from %s where id=$1 and %I=$2',t,col)
      using (j->>'id')::uuid,j->>'marker';
    get diagnostics n = row_count;
    if n <> 1 then raise exception 'BLOCKED: cleanup.count'; end if;
    update jojo_qa.receipts set deleted=true where run_id=r.run_id
      and table_name=j->>'table' and row_id=(j->>'id')::uuid;
    output := output || jsonb_build_array(jsonb_build_object('table',j->>'table','id',j->>'id','count',n));
  end loop;
  return jsonb_build_object('projectRef','dyjhacbbedytcstxxjzl','runId',r.run_id,
    'deleted',output,'count',jsonb_array_length(output));
end;
$$;

create function public.qa_end_lease(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jojo_qa.runs;
begin
  r := jojo_qa.assert_lease(p);
  if exists (select 1 from jojo_qa.receipts where run_id=r.run_id and not deleted) then
    raise exception 'BLOCKED: lease.receipts-remain';
  end if;
  update jojo_qa.runs set active=false where run_id=r.run_id;
  return jsonb_build_object('runId',r.run_id,'ended',true);
end;
$$;

revoke all on all functions in schema jojo_qa from public, anon, authenticated, service_role;
revoke all on function public.qa_bind_lease(jsonb), public.qa_owned_cleanup(jsonb),
  public.qa_end_lease(jsonb) from public, anon, authenticated;
grant execute on function public.qa_bind_lease(jsonb), public.qa_owned_cleanup(jsonb),
  public.qa_end_lease(jsonb) to service_role;
commit;
