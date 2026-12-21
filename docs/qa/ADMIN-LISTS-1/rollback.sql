begin;
drop function public.jojo_stock_forecast_page(text,text[],text,integer,integer,text,text,boolean);
notify pgrst,'reload schema';
commit;
