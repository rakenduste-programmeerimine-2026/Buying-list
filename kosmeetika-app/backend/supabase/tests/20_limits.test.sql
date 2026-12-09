-- Ülempiiride testid (03_limits.sql). Käivita: supabase/tests/run.sh

\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null

create or replace function pg_temp.assert(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FAIL: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;

insert into auth.users values ('cccccccc-0000-4000-8000-000000000003');

set role authenticated;
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-000000000003', false);

-- 200 poodi õnnestub
insert into public.stores (name) select 'Pood ' || g from generate_series(1, 200) g;
select pg_temp.assert(
  (select count(*) from public.stores where user_id = 'cccccccc-0000-4000-8000-000000000003') = 200,
  'kasutaja saab lisada 200 poodi');

-- 201. pood ei õnnestu
do $$ begin
  insert into public.stores (name) values ('Liiga palju');
  raise exception 'FAIL: 201. pood läks läbi';
exception when program_limit_exceeded then raise notice 'ok - 201. poodi ei saa lisada (54000)';
end $$;

-- 500 toodet ühte poodi õnnestub, 501. mitte
insert into public.products (store_id, name)
  select (select id from public.stores where name = 'Pood 1'), 'Toode ' || g from generate_series(1, 500) g;
select pg_temp.assert(
  (select count(*) from public.products p join public.stores s on s.id = p.store_id where s.name = 'Pood 1') = 500,
  'poodi saab lisada 500 toodet');

do $$ begin
  insert into public.products (store_id, name) values ((select id from public.stores where name = 'Pood 1'), 'Liiga palju');
  raise exception 'FAIL: 501. toode läks läbi';
exception when program_limit_exceeded then raise notice 'ok - 501. toodet ei saa lisada (54000)';
end $$;

-- teise poodi saab tooteid edasi lisada
insert into public.products (store_id, name) values ((select id from public.stores where name = 'Pood 2'), 'Toode');
select pg_temp.assert(true, 'piir on poe kohta: teise poodi saab lisada');

-- kustutamine vabastab koha
delete from public.stores where name = 'Pood 200';
insert into public.stores (name) values ('Uus pood');
select pg_temp.assert(true, 'pärast kustutamist saab uue poe lisada');

-- kasutaja ei saa piirangufunktsiooni otse kutsuda
do $$ begin
  perform public.enforce_store_limit();
  raise exception 'FAIL: funktsiooni sai otse kutsuda';
exception when insufficient_privilege or feature_not_supported then
  raise notice 'ok - piirangufunktsiooni ei saa otse kutsuda';
end $$;

reset role;
\o
\echo 'Kõik ülempiiride testid läbitud.'
