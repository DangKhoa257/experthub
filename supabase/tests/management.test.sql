begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;
select plan(24);

insert into auth.users (id, email) values
 ('70000000-0000-4000-8000-000000000001', 'management-customer@example.test'),
 ('70000000-0000-4000-8000-000000000002', 'management-expert@example.test'),
 ('70000000-0000-4000-8000-000000000003', 'management-admin@example.test');
update public.user_roles set role = 'expert' where user_id = '70000000-0000-4000-8000-000000000002';
update public.user_roles set role = 'admin' where user_id = '70000000-0000-4000-8000-000000000003';
update public.experts set owner_id = '70000000-0000-4000-8000-000000000002' where slug = 'minh-anh';

insert into public.bookings (id,customer_id,expert_id,service_id,slot_id,starts_at,ends_at,
 price_vnd,service_title,expert_name,expert_slug,status,idempotency_key)
select '70000000-0000-4000-8000-000000000005', '70000000-0000-4000-8000-000000000001', e.id,s.id,t.id,
 now() - interval '2 hours', now() - interval '90 minutes', 123000,s.title,e.display_name,e.slug,'completed',
 '70000000-0000-4000-8000-000000000006'
from public.experts e join public.services s on s.expert_id=e.id join public.slots t on t.expert_id=e.id
where e.slug='minh-anh' limit 1;
insert into public.reviews (id,booking_id,customer_id,expert_id,rating,body)
select '70000000-0000-4000-8000-000000000007',id,customer_id,expert_id,5,'Fictional management review'
from public.bookings where id='70000000-0000-4000-8000-000000000005';

set local role anon;
select throws_ok('select public.admin_dashboard(1,1)', '42501', null, 'anonymous cannot load admin data');
select throws_ok('select public.my_expert_id()', '42501', null, 'anonymous cannot resolve assignment');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to '70000000-0000-4000-8000-000000000001';
select is(public.my_expert_id(), null::uuid, 'customer cannot resolve an expert assignment');
select throws_ok('select public.admin_dashboard(1,1)', '42501', 'admin_required', 'customer cannot load analytics');
select throws_ok($$select public.admin_set_review_publication('70000000-0000-4000-8000-000000000007', false)$$,
 '42501', 'admin_required', 'customer cannot moderate even their own review');

set local "request.jwt.claim.sub" to '70000000-0000-4000-8000-000000000002';
select is(public.my_expert_id(), (select id from public.experts where slug='minh-anh'), 'expert resolves only own assignment');
select throws_ok('select public.admin_dashboard(1,1)', '42501', 'admin_required', 'expert cannot load analytics');
select throws_ok($$select public.admin_set_expert_publication((select id from public.experts where slug='minh-anh'), false)$$,
 '42501', 'admin_required', 'expert cannot moderate their own publication');
select throws_ok($$insert into public.slots (expert_id,starts_at,ends_at) values
 (public.my_expert_id(), now() - interval '1 day', now() - interval '1 day' + interval '30 minutes')$$,
 '23514', 'slot_must_be_future', 'expert cannot create slots in the past');
select is((select count(id) from public.bookings where id='70000000-0000-4000-8000-000000000005'), 1::bigint,
 'assigned expert can see booking');

set local "request.jwt.claim.sub" to '70000000-0000-4000-8000-000000000003';
select is(public.my_expert_id(), null::uuid, 'admin cannot act as an expert');
select is((select count(id) from public.bookings), 0::bigint, 'admin receives no unrestricted booking reads');
select is((select count(*) from public.profiles), 1::bigint, 'admin cannot read other profiles directly');
select is(public.admin_dashboard(1,1)#>>'{counts,paid}', '123000', 'simulated payments reflect stored price');
select is(public.admin_dashboard(1,1)#>>'{counts,users}', '3', 'user count is derived from account roles');
select is(jsonb_array_length(public.admin_dashboard(1,1)->'trends'), 7, 'trend includes seven calendar days');
select is(jsonb_array_length(public.admin_dashboard(1,1)->'experts'), 20, 'expert queue is bounded');
select ok(not (public.admin_dashboard(1,1)->'reviews'->0 ?| array['customer_id','booking_id','email']), 'moderation projects no private identifiers');
select lives_ok($$select public.admin_set_expert_publication((select id from public.experts where slug='minh-anh'), false)$$, 'admin can hide an expert');
select lives_ok($$select public.admin_set_review_publication('70000000-0000-4000-8000-000000000007', false)$$, 'admin can hide a review');

set local "request.jwt.claim.sub" to '70000000-0000-4000-8000-000000000001';
select is((select count(id) from public.bookings), 1::bigint, 'publication changes preserve the customer booking');
select is((select count(id) from public.reviews), 1::bigint, 'customer retains own hidden review');
reset role;
set local role anon;
select is((select count(*) from public.catalog_experts where slug='minh-anh'), 0::bigint, 'hidden expert leaves public catalog');
select is((select count(id) from public.reviews), 0::bigint, 'hidden review leaves public reads');
reset role;
select * from finish();
rollback;
