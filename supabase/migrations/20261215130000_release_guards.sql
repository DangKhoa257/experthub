-- Called only by a database operator. Seed refresh makes no updates or deletions.
create function private.refresh_demo_availability() returns integer
language plpgsql security invoker set search_path = ''
as $$
declare inserted integer;
begin
  perform pg_advisory_xact_lock(261215, 8);
  with eligible as (
    select id from public.experts where is_demo and published and owner_id is null for share
  ), schedule as (
    select e.id, ((now() at time zone 'Asia/Ho_Chi_Minh')::date + d.day_offset + time '09:00')
      at time zone 'Asia/Ho_Chi_Minh' as starts_at, d.duration
    from eligible e cross join (values (2, 30), (4, 60), (7, 30)) d(day_offset, duration)
    where exists (select 1 from public.services sv where sv.expert_id = e.id and sv.active
      and sv.duration_minutes = d.duration)
  )
  insert into public.slots (expert_id, starts_at, ends_at)
  select s.id, s.starts_at, s.starts_at + make_interval(mins => s.duration)
  from schedule s
  where not exists (select 1 from public.slots t where t.expert_id = s.id and t.starts_at = s.starts_at)
  on conflict do nothing;
  get diagnostics inserted = row_count;
  return inserted;
end;
$$;
revoke all on function private.refresh_demo_availability() from public, anon, authenticated, service_role;

create index bookings_customer_created_idx on public.bookings(customer_id, created_at);
create function private.limit_demo_bookings() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- The reservation RPC already locks this profile before checking idempotency.
  if (select auth.uid()) = new.customer_id then
    perform 1 from public.profiles where id = new.customer_id for update;
    if (select count(*) from public.bookings b where b.customer_id = new.customer_id
        and b.status = 'confirmed' and b.ends_at > statement_timestamp()) >= 3
      or (select count(*) from public.bookings b where b.customer_id = new.customer_id
        and b.created_at >= statement_timestamp() - interval '24 hours') >= 12 then
      raise exception 'demo_booking_limit' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.limit_demo_bookings() from public, anon, authenticated;
create trigger limit_demo_bookings before insert on public.bookings
for each row execute function private.limit_demo_bookings();
