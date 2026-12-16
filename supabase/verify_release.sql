-- Run as an operator after applying migrations and seed. This script makes no changes.
begin read only;

do $$
begin
  if not exists (select 1 from pg_extension where extname = 'btree_gist')
    or not exists (select 1 from pg_extension where extname = 'vector') then
    raise exception 'ExpertHub requires btree_gist and vector';
  end if;

  if (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relrowsecurity and c.relname in
        ('profiles', 'user_roles', 'categories', 'experts', 'services', 'slots', 'bookings', 'reviews')) <> 8 then
    raise exception 'Missing ExpertHub table or row-level security';
  end if;

  if has_column_privilege('anon', 'public.experts', 'owner_id', 'select')
    or has_column_privilege('authenticated', 'public.bookings', 'customer_id', 'select')
    or has_column_privilege('anon', 'public.reviews', 'customer_id', 'select')
    or has_column_privilege('authenticated', 'public.user_roles', 'role', 'update')
    or has_function_privilege('anon', 'public.admin_dashboard(integer, integer)', 'execute')
    or has_function_privilege('anon', 'public.reserve_booking(uuid, uuid, uuid)', 'execute')
    or has_function_privilege('authenticated', 'private.refresh_demo_availability()', 'execute') then
    raise exception 'Unexpected ExpertHub grant on private data or writes';
  end if;
end $$;

select
  current_setting('server_version') as postgres_version,
  (select count(*) from public.categories) as categories,
  (select count(*) from public.catalog_experts where is_demo) as published_demo_experts,
  (select count(*) from public.services s join public.catalog_experts e on e.id = s.expert_id
    where e.is_demo and s.active) as active_demo_services,
  (select count(*) from public.available_slots s join public.catalog_experts e on e.id = s.expert_id
    where e.is_demo and s.starts_at <= now() + interval '30 days') as bookable_demo_slots_next_30_days;

commit;
