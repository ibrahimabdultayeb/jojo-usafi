-- TZS-LABEL: READ-ONLY search for "TSh" text the database could put on a screen.
-- Changes nothing (SELECTs only). Run against the LOCAL stack, e.g.
--   Get-Content docs/qa/TZS/db-tsh-scan.sql | docker exec -i supabase_db_jojo-usafi psql -U postgres -d postgres
-- The same file can be run read-only on the hosted project by someone with access.
-- Pattern: the word TSh / Tsh / TSH / TShs, any capitalisation (\m \M = word edges).

\pset footer off
\echo '1. Functions whose source contains TSh (app schemas only):'
select n.nspname as schema, p.proname as function
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname not in ('pg_catalog', 'information_schema', 'extensions', 'graphql', 'graphql_public',
                        'pgsodium', 'pgsodium_masks', 'vault', 'realtime', 'storage', 'auth',
                        'supabase_functions', 'supabase_migrations', 'net', 'pgbouncer', 'cron', '_realtime', '_analytics')
  and p.prosrc ~* '\mtshs?\M';

\echo '2. Views whose definition contains TSh:'
select schemaname, viewname from pg_views
where schemaname = 'public' and definition ~* '\mtshs?\M';

\echo '3. Column defaults containing TSh:'
select table_name, column_name, column_default from information_schema.columns
where table_schema = 'public' and column_default ~* '\mtshs?\M';

\echo '4. Stored rows (public tables, every text/json/array column):'
do $$
declare
  r record;
  n bigint;
  total bigint := 0;
  scanned int := 0;
begin
  for r in
    select c.table_schema, c.table_name, c.column_name
    from information_schema.columns c
    join information_schema.tables t
      on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
    where c.table_schema = 'public'
      and c.data_type in ('text', 'character varying', 'character', 'jsonb', 'json', 'ARRAY')
  loop
    execute format('select count(*) from %I.%I where %I::text ~* %L',
                   r.table_schema, r.table_name, r.column_name, '\mtshs?\M') into n;
    scanned := scanned + 1;
    if n > 0 then
      total := total + n;
      raise notice 'FOUND %.% : % row(s)', r.table_name, r.column_name, n;
    end if;
  end loop;
  raise notice 'scanned % columns; % row(s) contain TSh', scanned, total;
end $$;
