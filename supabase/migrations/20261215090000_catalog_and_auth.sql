create schema if not exists private;
revoke all on schema private from public;
create extension if not exists btree_gist with schema extensions;

create type public.app_role as enum ('customer', 'expert', 'admin');
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  created_at timestamptz not null default now()
);
create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'customer'
);

create function private.create_account() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.user_roles (user_id) values (new.id);
  return new;
end;
$$;
revoke all on function private.create_account() from public, anon, authenticated;
create trigger create_experthub_account after insert on auth.users
for each row execute function private.create_account();
insert into public.profiles (id) select id from auth.users on conflict do nothing;
insert into public.user_roles (user_id) select id from auth.users on conflict do nothing;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_vi text not null,
  name_en text not null,
  sort_order integer not null unique
);
create table public.experts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references auth.users(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_name text not null check (char_length(trim(display_name)) between 1 and 80),
  headline text not null check (char_length(trim(headline)) between 1 and 120),
  bio text not null check (char_length(trim(bio)) between 1 and 3000),
  experience_years integer not null check (experience_years between 0 and 60),
  category_id uuid not null references public.categories(id),
  skills text[] not null check (cardinality(skills) between 1 and 20),
  published boolean not null default false,
  is_demo boolean not null default false
);
create index experts_category_idx on public.experts(category_id);
create index experts_skills_idx on public.experts using gin(skills);
create table public.services (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null references public.experts(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text not null check (char_length(trim(description)) between 1 and 2000),
  duration_minutes integer not null check (duration_minutes in (30, 60)),
  price_vnd integer not null check (price_vnd >= 0),
  active boolean not null default true,
  unique (expert_id, title)
);
create table public.slots (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null references public.experts(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  active boolean not null default true,
  check (ends_at - starts_at in (interval '30 minutes', interval '60 minutes')),
  exclude using gist (expert_id with =, tstzrange(starts_at, ends_at, '[)') with &&) where (active)
);
create index slots_expert_starts_idx on public.slots(expert_id, starts_at);

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.experts enable row level security;
alter table public.services enable row level security;
alter table public.slots enable row level security;
revoke all on public.profiles, public.user_roles, public.categories, public.experts,
  public.services, public.slots from public, anon, authenticated;
grant select on public.profiles, public.user_roles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select on public.categories, public.services, public.slots to anon, authenticated;
grant select (id, slug, display_name, headline, bio, experience_years, category_id, skills, published, is_demo)
  on public.experts to anon, authenticated;
grant update (display_name, headline, bio, experience_years, skills) on public.experts to authenticated;
grant insert (expert_id, title, description, duration_minutes, price_vnd, active),
  update (title, description, duration_minutes, price_vnd, active) on public.services to authenticated;
grant insert (expert_id, starts_at, ends_at, active),
  update (starts_at, ends_at, active) on public.slots to authenticated;

create function private.owns_expert(expert uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.experts e
    join public.user_roles r on r.user_id = e.owner_id
    where e.id = expert and e.owner_id = (select auth.uid()) and r.role = 'expert'
  );
$$;
revoke all on function private.owns_expert(uuid) from public, anon, authenticated;
grant execute on function private.owns_expert(uuid) to authenticated;

create policy profiles_self_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_self_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy role_self_read on public.user_roles for select to authenticated using (user_id = (select auth.uid()));
create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy experts_public_read on public.experts for select to anon, authenticated using (published);
create policy experts_owner_read on public.experts for select to authenticated using (private.owns_expert(id));
create policy experts_owner_update on public.experts for update to authenticated
  using (private.owns_expert(id)) with check (private.owns_expert(id));
create policy services_public_read on public.services for select to anon, authenticated
  using (active and exists (select 1 from public.experts e where e.id = expert_id and e.published));
create policy services_owner_read on public.services for select to authenticated using (private.owns_expert(expert_id));
create policy services_owner_insert on public.services for insert to authenticated with check (private.owns_expert(expert_id));
create policy services_owner_update on public.services for update to authenticated
  using (private.owns_expert(expert_id)) with check (private.owns_expert(expert_id));
create policy slots_public_read on public.slots for select to anon, authenticated
  using (active and starts_at > now() and exists (select 1 from public.experts e where e.id = expert_id and e.published));
create policy slots_owner_read on public.slots for select to authenticated using (private.owns_expert(expert_id));
create policy slots_owner_insert on public.slots for insert to authenticated with check (private.owns_expert(expert_id));
create policy slots_owner_update on public.slots for update to authenticated
  using (private.owns_expert(expert_id)) with check (private.owns_expert(expert_id));

create view public.catalog_experts with (security_invoker = true) as
  select e.id, e.slug, e.display_name, e.headline, e.bio, e.experience_years, e.skills, e.is_demo,
    c.slug as category_slug
  from public.experts e join public.categories c on c.id = e.category_id where e.published;
revoke all on public.catalog_experts from public, anon, authenticated;
grant select on public.catalog_experts to anon, authenticated;
