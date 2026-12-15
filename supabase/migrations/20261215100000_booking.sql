create type public.booking_status as enum ('confirmed', 'cancelled', 'completed');
create type public.simulated_payment_status as enum ('simulated_paid', 'simulated_refunded');

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete restrict,
  expert_id uuid not null references public.experts(id) on delete restrict,
  service_id uuid not null references public.services(id) on delete restrict,
  slot_id uuid not null references public.slots(id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  price_vnd integer not null check (price_vnd >= 0),
  service_title text not null,
  expert_name text not null,
  expert_slug text not null,
  status public.booking_status not null default 'confirmed',
  payment_status public.simulated_payment_status not null default 'simulated_paid',
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  unique (customer_id, idempotency_key),
  check ((status = 'cancelled') = (payment_status = 'simulated_refunded')),
  exclude using gist (customer_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
    where (status in ('confirmed', 'completed')),
  exclude using gist (expert_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
    where (status in ('confirmed', 'completed'))
);
create unique index bookings_reserved_slot_idx on public.bookings(slot_id)
  where status in ('confirmed', 'completed');
create index bookings_slot_history_idx on public.bookings(slot_id);
create index bookings_expert_start_idx on public.bookings(expert_id, starts_at);
create index bookings_customer_start_idx on public.bookings(customer_id, starts_at);
create index bookings_service_idx on public.bookings(service_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete restrict,
  customer_id uuid not null references auth.users(id) on delete restrict,
  expert_id uuid not null references public.experts(id) on delete restrict,
  rating smallint not null check (rating between 1 and 5),
  body text not null default '' check (char_length(body) <= 500),
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create index reviews_expert_idx on public.reviews(expert_id);
create index reviews_customer_idx on public.reviews(customer_id);

alter table public.bookings enable row level security;
alter table public.reviews enable row level security;
revoke all on public.bookings, public.reviews from public, anon, authenticated;
grant select (id, expert_id, service_id, slot_id, starts_at, ends_at, price_vnd, service_title,
  expert_name, expert_slug, status, payment_status, created_at) on public.bookings to authenticated;
grant select (id, expert_id, rating, body, published, created_at) on public.reviews to anon, authenticated;
create policy bookings_customer_read on public.bookings for select to authenticated
  using (customer_id = (select auth.uid()));
create policy bookings_expert_read on public.bookings for select to authenticated
  using (private.owns_expert(expert_id));
create policy reviews_public_read on public.reviews for select to anon, authenticated using (published);
create policy reviews_customer_read on public.reviews for select to authenticated
  using (customer_id = (select auth.uid()));

create function private.slot_is_unreserved(p_slot uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.bookings b
    where b.slot_id = p_slot and b.status in ('confirmed', 'completed')
  );
$$;
revoke all on function private.slot_is_unreserved(uuid) from public, anon, authenticated;
grant execute on function private.slot_is_unreserved(uuid) to anon, authenticated;

drop policy slots_public_read on public.slots;
create policy slots_public_read on public.slots for select to anon, authenticated
  using (active and starts_at > now() and private.slot_is_unreserved(id)
    and exists (select 1 from public.experts e where e.id = expert_id and e.published));
create view public.available_slots with (security_invoker = true) as
  select s.id, s.expert_id, s.starts_at, s.ends_at,
    (extract(epoch from (s.ends_at - s.starts_at)) / 60)::integer as duration_minutes
  from public.slots s join public.experts e on e.id = s.expert_id
  where e.published and s.active and s.starts_at > now() and private.slot_is_unreserved(s.id);
revoke all on public.available_slots from public, anon, authenticated;
grant select on public.available_slots to anon, authenticated;
create view public.catalog_open_durations with (security_invoker = true) as
  select expert_id, duration_minutes, min(starts_at) as first_open
  from public.available_slots group by expert_id, duration_minutes;
revoke all on public.catalog_open_durations from public, anon, authenticated;
grant select on public.catalog_open_durations to anon, authenticated;

create function private.protect_booked_slot() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (new.starts_at, new.ends_at, new.active) is distinct from
     (old.starts_at, old.ends_at, old.active) and exists (
       select 1 from public.bookings b where b.slot_id = old.id and b.status in ('confirmed', 'completed')
     ) then
    raise exception 'slot_has_booking' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.protect_booked_slot() from public, anon, authenticated;
create trigger protect_booked_slot before update on public.slots
for each row execute function private.protect_booked_slot();

create function public.reserve_booking(p_service uuid, p_slot uuid, p_key uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  existing public.bookings%rowtype;
  chosen_slot public.slots%rowtype;
  chosen_service public.services%rowtype;
  chosen_expert public.experts%rowtype;
  receipt uuid;
begin
  if caller is null or not exists (
    select 1 from public.user_roles r where r.user_id = caller and r.role = 'customer'
  ) then
    raise exception 'booking_forbidden' using errcode = '42501';
  end if;
  if p_service is null or p_slot is null or p_key is null then
    raise exception 'booking.invalid' using errcode = '22023';
  end if;
  -- Serializes retries and concurrent bookings by the same customer, even across different slots.
  perform 1 from public.profiles p where p.id = caller for update;
  select * into existing from public.bookings b
    where b.customer_id = caller and b.idempotency_key = p_key;
  if found then
    if (existing.service_id, existing.slot_id) is distinct from (p_service, p_slot) then
      raise exception 'idempotency_mismatch' using errcode = '22023';
    end if;
    return existing.id;
  end if;

  select * into chosen_slot from public.slots s where s.id = p_slot for update;
  if not found or not chosen_slot.active or chosen_slot.starts_at <= clock_timestamp() then
    raise exception 'slot_unavailable' using errcode = 'P0001';
  end if;
  select * into chosen_service from public.services s where s.id = p_service for share;
  if not found or not chosen_service.active or chosen_service.expert_id <> chosen_slot.expert_id
    or chosen_slot.ends_at - chosen_slot.starts_at <> make_interval(mins => chosen_service.duration_minutes) then
    raise exception 'service_slot_mismatch' using errcode = '22023';
  end if;
  select * into chosen_expert from public.experts e where e.id = chosen_slot.expert_id for share;
  if not chosen_expert.published or not chosen_expert.is_demo
    or chosen_slot.starts_at <= clock_timestamp() or not private.slot_is_unreserved(p_slot) then
    raise exception 'slot_unavailable' using errcode = 'P0001';
  end if;
  insert into public.bookings (
    customer_id, expert_id, service_id, slot_id, starts_at, ends_at, price_vnd,
    service_title, expert_name, expert_slug, idempotency_key
  ) values (
    caller, chosen_expert.id, p_service, p_slot, chosen_slot.starts_at, chosen_slot.ends_at,
    chosen_service.price_vnd, chosen_service.title, chosen_expert.display_name, chosen_expert.slug, p_key
  ) returning id into receipt;
  return receipt;
exception when exclusion_violation then
  raise exception 'booking_overlap' using errcode = '23P01';
end;
$$;

create function public.cancel_booking(p_booking uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  booking_slot uuid;
  caller uuid := auth.uid();
  booking public.bookings%rowtype;
begin
  select b.slot_id into booking_slot from public.bookings b where b.id = p_booking and b.customer_id = caller;
  if not found then raise exception 'booking_forbidden' using errcode = '42501'; end if;
  perform 1 from public.slots s where s.id = booking_slot for update;
  select * into booking from public.bookings b where b.id = p_booking for update;
  if booking.status = 'cancelled' then return; end if;
  if booking.status <> 'confirmed' or booking.starts_at <= clock_timestamp() then
    raise exception 'invalid_booking_transition' using errcode = 'P0001';
  end if;
  update public.bookings set status = 'cancelled', payment_status = 'simulated_refunded' where id = p_booking;
end;
$$;

create function public.complete_booking(p_booking uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare booking public.bookings%rowtype;
begin
  select * into booking from public.bookings b
    where b.id = p_booking and private.owns_expert(b.expert_id) for update;
  if not found then
    raise exception 'booking_forbidden' using errcode = '42501';
  end if;
  if booking.status = 'completed' then return; end if;
  if booking.status <> 'confirmed' or booking.ends_at > clock_timestamp() then
    raise exception 'invalid_booking_transition' using errcode = 'P0001';
  end if;
  update public.bookings set status = 'completed' where id = p_booking;
end;
$$;

create function public.review_booking(p_booking uuid, p_rating integer, p_body text) returns void
language plpgsql security definer set search_path = ''
as $$
declare booking public.bookings%rowtype;
begin
  select * into booking from public.bookings b where b.id = p_booking and b.customer_id = auth.uid() for update;
  if not found then raise exception 'booking_forbidden' using errcode = '42501'; end if;
  if booking.status <> 'completed' then raise exception 'review_ineligible' using errcode = 'P0001'; end if;
  if p_rating is null or p_rating not between 1 and 5 or char_length(coalesce(p_body, '')) > 500 then
    raise exception 'invalid_review' using errcode = '22023';
  end if;
  insert into public.reviews (booking_id, customer_id, expert_id, rating, body)
    values (booking.id, booking.customer_id, booking.expert_id, p_rating, trim(coalesce(p_body, '')));
end;
$$;

create function public.booking_actions(p_booking uuid) returns text[]
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select array_remove(array[
      case when b.customer_id = auth.uid() and b.status = 'confirmed' and b.starts_at > now() then 'cancel' end,
      case when b.status = 'confirmed' and b.ends_at <= now() and private.owns_expert(b.expert_id) then 'complete' end,
      case when b.customer_id = auth.uid() and b.status = 'completed' then
        case when exists (select 1 from public.reviews r where r.booking_id = b.id) then 'reviewed' else 'review' end
      end
    ]::text[], null)
    from public.bookings b where b.id = p_booking
  ), '{}'::text[]);
$$;

revoke all on function public.reserve_booking(uuid, uuid, uuid), public.cancel_booking(uuid),
  public.complete_booking(uuid), public.review_booking(uuid, integer, text), public.booking_actions(uuid)
  from public, anon, authenticated;
grant execute on function public.reserve_booking(uuid, uuid, uuid), public.cancel_booking(uuid),
  public.complete_booking(uuid), public.review_booking(uuid, integer, text), public.booking_actions(uuid)
  to authenticated;
