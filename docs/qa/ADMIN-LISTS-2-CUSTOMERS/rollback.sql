-- Rollback for ADMIN-LISTS 2c: drops only the three paged readers this step added.
-- S8's jojo_customer_rhythm(), tables, grants and RLS are untouched. Restore the
-- previous app version first so nothing calls these functions.
begin;
drop function if exists public.jojo_customer_page(text,text[],text,integer,integer,text,text);
drop function if exists public.jojo_customer_rhythm_page(text,text[],text,integer,integer,text,text);
drop function if exists public.jojo_activity_page(jsonb,text,text[],text[],text,integer,integer);
notify pgrst,'reload schema';
commit;
