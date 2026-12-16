create function public.my_expert_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select e.id from public.experts e where e.owner_id = (select auth.uid()) and private.owns_expert(e.id);
$$;

create function private.require_admin() returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin') then
    raise exception 'admin_required' using errcode = '42501';
  end if;
end;
$$;

create function public.admin_dashboard(p_expert_page integer, p_review_page integer) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_admin();
  if p_expert_page is null or p_review_page is null or p_expert_page not between 1 and 1000000
      or p_review_page not between 1 and 1000000 then
    raise exception 'invalid_page' using errcode = '22023';
  end if;
  return jsonb_build_object(
    'counts', (select jsonb_build_object(
      'users', (select count(*) from public.user_roles),
      'experts', (select count(*) from public.experts),
      'reviews', (select count(*) from public.reviews),
      'bookings', count(*),
      'paid', coalesce(sum(price_vnd) filter (where payment_status = 'simulated_paid'), 0),
      'refunded', coalesce(sum(price_vnd) filter (where payment_status = 'simulated_refunded'), 0)
    ) from public.bookings),
    'trends', (select jsonb_agg(jsonb_build_object('label', local_day::text, 'value', amount) order by local_day)
      from (
        select d.tick::date as local_day, count(b.id) as amount
        from generate_series(((now() at time zone 'Asia/Ho_Chi_Minh')::date - 6)::timestamp,
          date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh'), interval '1 day') d(tick)
        left join public.bookings b on b.created_at >= (d.tick at time zone 'Asia/Ho_Chi_Minh')
          and b.created_at < ((d.tick + interval '1 day') at time zone 'Asia/Ho_Chi_Minh')
        group by d.tick
      ) daily),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('label', name_vi, 'value', amount) order by sort_order)
      from (select c.name_vi, c.sort_order, count(b.id) amount from public.categories c
        left join public.experts e on e.category_id = c.id
        left join public.bookings b on b.expert_id = e.id group by c.id) grouped), '[]'::jsonb),
    'statuses', (select jsonb_agg(jsonb_build_object('label', s.status, 'value',
      (select count(*) from public.bookings b where b.status = s.status)) order by s.status)
      from unnest(enum_range(null::public.booking_status)) s(status)),
    'experts', coalesce((select jsonb_agg(to_jsonb(e) order by e.display_name, e.id) from (
      select id, display_name, slug, published from public.experts
      order by display_name, id limit 20 offset (p_expert_page - 1) * 20
    ) e), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc, r.id) from (
      select r.id, e.display_name, r.rating, r.body, r.published, r.created_at
      from public.reviews r join public.experts e on e.id = r.expert_id
      order by r.created_at desc, r.id limit 20 offset (p_review_page - 1) * 20
    ) r), '[]'::jsonb)
  );
end;
$$;

create function public.admin_set_expert_publication(p_id uuid, p_published boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_admin();
  if p_published is null then raise exception 'invalid_publication' using errcode = '22023'; end if;
  update public.experts set published = p_published where id = p_id;
  if not found then raise exception 'expert_missing' using errcode = 'P0002'; end if;
end;
$$;

create function public.admin_set_review_publication(p_id uuid, p_published boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_admin();
  if p_published is null then raise exception 'invalid_publication' using errcode = '22023'; end if;
  update public.reviews set published = p_published where id = p_id;
  if not found then raise exception 'review_missing' using errcode = 'P0002'; end if;
end;
$$;

revoke all on function private.require_admin() from public, anon, authenticated;
revoke all on function public.my_expert_id(), public.admin_dashboard(integer, integer),
  public.admin_set_expert_publication(uuid, boolean), public.admin_set_review_publication(uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.my_expert_id(), public.admin_dashboard(integer, integer),
  public.admin_set_expert_publication(uuid, boolean), public.admin_set_review_publication(uuid, boolean)
  to authenticated;

create index bookings_created_at_idx on public.bookings(created_at);
create index reviews_moderation_order_idx on public.reviews(created_at desc, id);

create function private.require_future_slot() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if current_user = 'authenticated' and (new.starts_at <= statement_timestamp()
      or (tg_op = 'UPDATE' and old.starts_at <= statement_timestamp())) then
    raise exception 'slot_must_be_future' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.require_future_slot() from public, anon, authenticated;
create trigger require_future_slot before insert or update on public.slots
for each row execute function private.require_future_slot();
