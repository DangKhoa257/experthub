create table public.booking_threads (
  booking_id uuid primary key references public.bookings(id) on delete restrict,
  expert_user_id uuid not null references auth.users(id) on delete restrict
);

create table public.booking_messages (
  id uuid primary key,
  booking_id uuid not null references public.booking_threads(booking_id) on delete restrict,
  sender_id uuid not null references auth.users(id) on delete restrict,
  body text not null check (char_length(body) between 1 and 1000 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default clock_timestamp(),
  read_at timestamptz
);
create index booking_messages_history_idx on public.booking_messages(booking_id, created_at desc, id desc);
create index booking_messages_sender_idx on public.booking_messages(sender_id, created_at desc);
create index booking_messages_unread_idx on public.booking_messages(booking_id) where read_at is null;

create table public.engagement_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  event_kind text not null check (event_kind in ('booked','cancelled','completed','reviewed','message')),
  event_id uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  read_at timestamptz,
  unique(recipient_id, event_kind, event_id)
);
create index engagement_notifications_history_idx on public.engagement_notifications(recipient_id, created_at desc, id desc);
create index engagement_notifications_unread_idx on public.engagement_notifications(recipient_id) where read_at is null;

create table public.favorite_experts (
  user_id uuid not null references auth.users(id) on delete cascade,
  expert_id uuid not null references public.experts(id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key(user_id, expert_id)
);
create index favorite_experts_expert_idx on public.favorite_experts(expert_id);

alter table public.booking_threads enable row level security;
alter table public.booking_messages enable row level security;
alter table public.engagement_notifications enable row level security;
alter table public.favorite_experts enable row level security;
revoke all on public.booking_threads, public.booking_messages, public.engagement_notifications,
  public.favorite_experts from public, anon, authenticated;
grant select on public.booking_messages, public.engagement_notifications, public.favorite_experts to authenticated;

create function private.can_read_booking_thread(p_booking uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.bookings b
    join public.booking_threads t on t.booking_id = b.id
    where b.id = p_booking and (
      b.customer_id = (select auth.uid()) or
      (t.expert_user_id = (select auth.uid()) and private.owns_expert(b.expert_id))
    )
  )
$$;
revoke all on function private.can_read_booking_thread(uuid) from public, anon, authenticated;
grant execute on function private.can_read_booking_thread(uuid) to authenticated;
create policy booking_messages_member_read on public.booking_messages for select to authenticated
  using (private.can_read_booking_thread(booking_id));
create policy engagement_notifications_owner_read on public.engagement_notifications for select to authenticated
  using (recipient_id = (select auth.uid()));
create policy favorite_experts_owner_read on public.favorite_experts for select to authenticated
  using (user_id = (select auth.uid()));

-- Broadcast carries a wake-up signal only. Durable content always returns through RLS.
create policy engagement_owner_broadcast on realtime.messages for select to authenticated
  using (extension = 'broadcast' and (select realtime.topic()) = 'engagement:' || (select auth.uid())::text);

create function private.signal_engagement(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  select realtime.send('{}'::jsonb, 'changed', 'engagement:' || p_user::text, true)
$$;
revoke all on function private.signal_engagement(uuid) from public, anon, authenticated;

create function private.engagement_notice(p_recipient uuid, p_booking uuid, p_kind text, p_event uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_recipient is null then return; end if;
  insert into public.engagement_notifications(recipient_id, booking_id, event_kind, event_id)
    values (p_recipient, p_booking, p_kind, p_event)
    on conflict (recipient_id, event_kind, event_id) do nothing;
  if found then perform private.signal_engagement(p_recipient); end if;
end
$$;
revoke all on function private.engagement_notice(uuid, uuid, text, uuid) from public, anon, authenticated;

create function private.notify_booking_event() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  expert_user uuid;
  kind text;
begin
  select e.owner_id into expert_user from public.experts e
    join public.user_roles r on r.user_id = e.owner_id and r.role = 'expert'
    where e.id = new.expert_id;
  if tg_op = 'INSERT' then
    if new.status <> 'confirmed' then return new; end if;
    kind := 'booked';
  elsif old.status = new.status then
    return new;
  elsif new.status in ('cancelled', 'completed') then
    kind := new.status::text;
  else
    return new;
  end if;
  perform private.engagement_notice(new.customer_id, new.id, kind, new.id);
  if expert_user is distinct from new.customer_id then
    perform private.engagement_notice(expert_user, new.id, kind, new.id);
  end if;
  return new;
end
$$;
revoke all on function private.notify_booking_event() from public, anon, authenticated;
create trigger engagement_booking_event after insert or update of status on public.bookings
  for each row execute function private.notify_booking_event();

create function private.notify_review_event() returns trigger
language plpgsql security definer set search_path = '' as $$
declare expert_user uuid;
begin
  select e.owner_id into expert_user from public.experts e
    join public.user_roles r on r.user_id = e.owner_id and r.role = 'expert'
    where e.id = new.expert_id;
  perform private.engagement_notice(expert_user, new.booking_id, 'reviewed', new.id);
  return new;
end
$$;
revoke all on function private.notify_review_event() from public, anon, authenticated;
create trigger engagement_review_event after insert on public.reviews
  for each row execute function private.notify_review_event();

create function public.send_booking_message(p_booking uuid, p_id uuid, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  expert_user uuid;
  booked public.bookings%rowtype;
  prior public.booking_messages%rowtype;
  recorded_expert uuid;
  clean_body text := btrim(p_body);
begin
  if actor is null or p_id is null or clean_body is null or
    char_length(clean_body) not between 1 and 1000 or clean_body !~ '[^[:space:]]'
    then raise exception 'message_invalid' using errcode = '22023'; end if;

  select b.* into booked from public.bookings b
    where b.id = p_booking and (b.customer_id = actor or private.owns_expert(b.expert_id))
    for update;
  if not found then raise exception 'message_forbidden' using errcode = '42501'; end if;
  select e.owner_id into expert_user from public.experts e
    join public.user_roles r on r.user_id = e.owner_id and r.role = 'expert'
    where e.id = booked.expert_id for share of e, r;
  select expert_user_id into recorded_expert from public.booking_threads where booking_id = p_booking;
  if expert_user is null or expert_user = booked.customer_id or
    (recorded_expert is not null and recorded_expert <> expert_user) then
    raise exception 'message_unavailable' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('engagement:message:' || actor::text, 0));
  select m.* into prior from public.booking_messages m where m.id = p_id;
  if found then
    if prior.sender_id = actor and prior.booking_id = p_booking and prior.body = clean_body then return p_id; end if;
    raise exception 'message_invalid' using errcode = '22023';
  end if;
  if (select count(*) from public.booking_messages
      where sender_id = actor and created_at > now() - interval '1 minute') >= 12 or
     (select count(*) from public.booking_messages
      where sender_id = actor and created_at > now() - interval '24 hours') >= 120 then
    raise exception 'message_limit' using errcode = 'P0001';
  end if;

  insert into public.booking_threads(booking_id, expert_user_id) values (p_booking, expert_user)
    on conflict (booking_id) do nothing;
  insert into public.booking_messages(id, booking_id, sender_id, body) values (p_id, p_booking, actor, clean_body);
  perform private.signal_engagement(actor);
  perform private.engagement_notice(
    case when actor = booked.customer_id then expert_user else booked.customer_id end,
    p_booking, 'message', p_id
  );
  return p_id;
end
$$;

create function public.read_booking_messages(p_booking uuid, p_through uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  through_time timestamptz;
  other_user uuid;
begin
  if not private.can_read_booking_thread(p_booking) then
    raise exception 'message_forbidden' using errcode = '42501';
  end if;
  select created_at into through_time from public.booking_messages
    where id = p_through and booking_id = p_booking;
  if not found then return; end if;
  update public.booking_messages set read_at = clock_timestamp()
    where booking_id = p_booking and sender_id <> actor and read_at is null and
      (created_at, id) <= (through_time, p_through);
  if found then
    select case when b.customer_id = actor then t.expert_user_id else b.customer_id end into other_user
      from public.bookings b join public.booking_threads t on t.booking_id = b.id where b.id = p_booking;
    perform private.signal_engagement(actor);
    perform private.signal_engagement(other_user);
  end if;
end
$$;

create function public.engagement_inbox(p_search text default '', p_offset integer default 0,
  p_booking uuid default null)
returns table (
  booking_id uuid, title text, service_title text, starts_at timestamptz, can_message boolean,
  preview text, last_at timestamptz, unread bigint
)
language sql stable security definer set search_path = '' as $$
  with participant_bookings as (
    select b.*, t.expert_user_id as prior_expert, e.owner_id as assigned_expert,
      case when b.customer_id = (select auth.uid()) then b.expert_name else 'Khách hàng' end as party
    from public.bookings b
    join public.experts e on e.id = b.expert_id
    left join public.booking_threads t on t.booking_id = b.id
    where (p_booking is null or b.id = p_booking) and (b.customer_id = (select auth.uid()) or
      (private.owns_expert(b.expert_id) and
        (t.expert_user_id is null or t.expert_user_id = (select auth.uid()))))
  )
  select
    b.id, b.party, b.service_title, b.starts_at,
    coalesce(r.role = 'expert' and b.assigned_expert <> b.customer_id and
       (b.prior_expert is null or b.prior_expert = b.assigned_expert), false),
    latest.body, coalesce(latest.created_at, b.created_at),
    (select count(*) from public.booking_messages m where m.booking_id = b.id
      and m.read_at is null and m.sender_id <> (select auth.uid()))
  from participant_bookings b
  left join public.user_roles r on r.user_id = b.assigned_expert
  left join lateral (
    select left(m.body, 100) as body, m.created_at from public.booking_messages m
      where m.booking_id = b.id order by m.created_at desc, m.id desc limit 1
  ) latest on true
  where strpos(lower(b.party || ' ' || b.service_title), lower(left(btrim(coalesce(p_search, '')), 100))) > 0
  order by coalesce(latest.created_at, b.created_at) desc, b.id desc
  limit 30 offset greatest(0, least(coalesce(p_offset, 0), 10000))
$$;

create function public.read_engagement_notifications(p_id uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'notification_forbidden' using errcode = '42501'; end if;
  update public.engagement_notifications set read_at = clock_timestamp()
    where recipient_id = (select auth.uid()) and read_at is null and (p_id is null or id = p_id);
  if found then perform private.signal_engagement(auth.uid()); end if;
end
$$;

create function public.set_favorite_expert(p_expert uuid, p_saved boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid();
begin
  if actor is null or p_expert is null or p_saved is null then
    raise exception 'favorite_forbidden' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('engagement:favorite:' || actor::text, 0));
  if not p_saved then
    delete from public.favorite_experts where user_id = actor and expert_id = p_expert;
    return false;
  end if;
  if exists(select 1 from public.favorite_experts where user_id = actor and expert_id = p_expert) then
    return true;
  end if;
  if not exists(select 1 from public.experts where id = p_expert and published and is_demo) then
    raise exception 'favorite_unavailable' using errcode = '42501';
  end if;
  if (select count(*) from public.favorite_experts where user_id = actor) >= 100 then
    raise exception 'favorite_limit' using errcode = 'P0001';
  end if;
  insert into public.favorite_experts(user_id, expert_id) values (actor, p_expert);
  return true;
end
$$;

revoke all on function public.send_booking_message(uuid, uuid, text),
  public.read_booking_messages(uuid, uuid), public.engagement_inbox(text, integer, uuid),
  public.read_engagement_notifications(uuid), public.set_favorite_expert(uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.send_booking_message(uuid, uuid, text),
  public.read_booking_messages(uuid, uuid), public.engagement_inbox(text, integer, uuid),
  public.read_engagement_notifications(uuid), public.set_favorite_expert(uuid, boolean)
  to authenticated;
