begin;
drop function public.jojo_order_page(boolean,jsonb,text,integer,integer,text,text);
notify pgrst,'reload schema';
commit;
