-- Ülempiirid kasutaja kohta (käivita pärast 02_rls_auth.sql).
--
-- Miks: anonüümsed kasutajad tekivad automaatselt. Backendi päringupiirang
-- (60 muudatust minutis) aeglustab skripti, aga ei piira kogumahtu. Need piirid
-- kehtivad ka siis, kui keegi kutsub Supabase'i API-t otse, backendist mööda.
--
--   * kuni 200 poodi kasutaja kohta
--   * kuni 500 toodet poe kohta
--
-- Viga: SQLSTATE 54000 (program_limit_exceeded); backend näitab eestikeelset teadet.
-- Funktsioonid töötavad kutsuja õigustega (security invoker), RLS kehtib edasi.

create or replace function public.enforce_store_limit() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is null then
    return new;
  end if;
  -- Lukk kasutaja kohta: kaks samaaegset lisamist ei saa piiri ületada.
  perform pg_advisory_xact_lock(hashtextextended('stores:' || new.user_id::text, 0));
  if (select count(*) from public.stores s where s.user_id = new.user_id) >= 200 then
    raise exception 'Poodide arv on piiratud (kuni 200).' using errcode = '54000';
  end if;
  return new;
end;
$$;

create or replace function public.enforce_product_limit() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('products:' || new.store_id::text, 0));
  if (select count(*) from public.products p where p.store_id = new.store_id) >= 500 then
    raise exception 'Poes on liiga palju tooteid (kuni 500).' using errcode = '54000';
  end if;
  return new;
end;
$$;

-- Ainult triggerid tohivad neid kutsuda.
revoke execute on function public.enforce_store_limit() from public, anon, authenticated;
revoke execute on function public.enforce_product_limit() from public, anon, authenticated;

drop trigger if exists stores_limit on public.stores;
create trigger stores_limit before insert on public.stores
  for each row execute function public.enforce_store_limit();

drop trigger if exists products_limit on public.products;
create trigger products_limit before insert on public.products
  for each row execute function public.enforce_product_limit();
