begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;
select plan(28);

insert into auth.users (id, email, raw_user_meta_data) values
 ('10000000-0000-4000-8000-000000000001', 'one@example.test', '{"role":"admin"}'),
 ('10000000-0000-4000-8000-000000000002', 'two@example.test', '{}'),
 ('10000000-0000-4000-8000-000000000003', 'expert-one@example.test', '{}'),
 ('10000000-0000-4000-8000-000000000004', 'expert-two@example.test', '{}');
update public.user_roles set role = 'expert' where user_id in (
  '10000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004'
);
update public.experts set owner_id = '10000000-0000-4000-8000-000000000003', published = false where slug = 'minh-anh';
update public.experts set owner_id = '10000000-0000-4000-8000-000000000004' where slug = 'gia-huy';

select is((select count(*) from public.experts where is_demo), 72::bigint, '72 fictional experts');
select is((select count(*) from public.services), 144::bigint, 'two services per expert');
select is((select count(*) from public.slots), 216::bigint, 'three sample slots per expert');
select is((select count(*) from public.categories), 6::bigint, 'six categories');
select throws_ok($$insert into public.slots (expert_id,starts_at,ends_at)
  select expert_id, starts_at, ends_at from public.slots limit 1$$,
  '23P01', null, 'active slots cannot overlap');
select throws_ok($$insert into public.services (expert_id,title,description,duration_minutes,price_vnd)
  select id, 'invalid', 'invalid', 45, -1 from public.experts limit 1$$,
  '23514', null, 'service constraints reject invalid duration and price');

set local role anon;
select is((select count(*) from public.catalog_experts), 71::bigint, 'anonymous sees published experts only');
select is((select count(*) from public.services), 142::bigint, 'anonymous sees services for published experts');
select is((select count(*) from public.slots), 213::bigint, 'anonymous sees public future availability');
select throws_ok('select owner_id from public.experts', '42501', null, 'anonymous cannot read owner identifiers');
select throws_ok('select * from public.profiles', '42501', null, 'anonymous cannot read profiles');
select throws_ok('update public.services set price_vnd = 0', '42501', null, 'anonymous cannot edit services');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to '10000000-0000-4000-8000-000000000001';
select is((select role::text from public.user_roles), 'customer', 'registration ignores supplied admin metadata');
select is((select count(*) from public.profiles), 1::bigint, 'customer only sees own profile');
with changed as (update public.profiles set display_name = 'Sample' returning id) select is((select count(*) from changed), 1::bigint, 'customer may edit their own name');
with changed as (update public.profiles set display_name = 'Other' where id = '10000000-0000-4000-8000-000000000002' returning id) select is((select count(*) from changed), 0::bigint, 'customer cannot edit another account');
select throws_ok($$update public.user_roles set role = 'admin'$$, '42501', null, 'customer cannot self-promote');
select throws_ok($$insert into public.user_roles (user_id, role) values ('10000000-0000-4000-8000-000000000001', 'expert')$$, '42501', null, 'customer cannot insert a privileged role');
with changed as (update public.experts set headline = 'Changed' returning id) select is((select count(*) from changed), 0::bigint, 'customer cannot edit expert profiles');
select throws_ok($$insert into public.services (expert_id,title,description,duration_minutes,price_vnd)
  select id, 'forbidden', 'test', 30, 0 from public.catalog_experts limit 1$$,
  '42501', null, 'customer cannot insert services');
set local "request.jwt.claim.sub" to '10000000-0000-4000-8000-000000000002';
select is((select id::text from public.profiles), '10000000-0000-4000-8000-000000000002', 'second customer sees only own profile');

set local "request.jwt.claim.sub" to '10000000-0000-4000-8000-000000000003';
select is((select count(id) from public.experts where slug = 'minh-anh'), 1::bigint, 'expert sees their unpublished record');
with changed as (update public.experts set headline = 'Updated' where slug = 'minh-anh' returning id) select is((select count(*) from changed), 1::bigint, 'expert edits own allowed fields');
with changed as (update public.experts set headline = 'Changed' where slug = 'gia-huy' returning id) select is((select count(*) from changed), 0::bigint, 'expert cannot edit another expert');
select throws_ok('update public.experts set published = true', '42501', null, 'owner cannot publish themselves');
select throws_ok('update public.experts set owner_id = auth.uid()', '42501', null, 'expert cannot claim a listing');
with changed as (update public.services set price_vnd = 10000 where expert_id in (select id from public.experts where slug = 'minh-anh') returning id) select is((select count(*) from changed), 2::bigint, 'expert can update their own services');
with changed as (update public.slots set active = false where expert_id in (select id from public.experts where slug = 'gia-huy') returning id) select is((select count(*) from changed), 0::bigint, 'expert cannot change another expert’s availability');
reset role;
select * from finish();
rollback;
