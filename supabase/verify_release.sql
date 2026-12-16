-- Run as an operator after applying migrations and seed. This statement makes no changes.
select
  current_setting('server_version') as postgres_version,
  (select count(*) = 2 from pg_extension where extname in ('btree_gist', 'vector')) as required_extensions,
  (select count(*) = 8 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relrowsecurity and c.relname in
      ('profiles', 'user_roles', 'categories', 'experts', 'services', 'slots', 'bookings', 'reviews')) as rls_enabled,
  not (
    has_column_privilege('anon', 'public.experts', 'owner_id', 'select')
    or has_column_privilege('authenticated', 'public.bookings', 'customer_id', 'select')
    or has_column_privilege('anon', 'public.reviews', 'customer_id', 'select')
    or has_column_privilege('authenticated', 'public.user_roles', 'role', 'update')
    or has_function_privilege('anon', 'public.admin_dashboard(integer, integer)', 'execute')
    or has_function_privilege('anon', 'public.reserve_booking(uuid, uuid, uuid)', 'execute')
    or has_function_privilege('authenticated', 'private.refresh_demo_availability()', 'execute')
  ) as restricted_grants,
  (select count(*) from public.categories) as categories,
  (select count(*) from public.catalog_experts where is_demo) as published_demo_experts,
  (select count(*) from public.services s join public.catalog_experts e on e.id = s.expert_id
    where e.is_demo and s.active) as active_demo_services,
  (select count(*) from public.available_slots s join public.catalog_experts e on e.id = s.expert_id
    where e.is_demo and s.starts_at <= now() + interval '30 days') as bookable_demo_slots_next_30_days;
