begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;
select plan(25);

insert into auth.users (id, email) values
 ('20000000-0000-4000-8000-000000000001', 'booking-customer@example.test'),
 ('20000000-0000-4000-8000-000000000002', 'booking-expert@example.test'),
 ('20000000-0000-4000-8000-000000000003', 'other-expert@example.test');
update public.user_roles set role = 'expert'
where user_id in ('20000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003');
update public.experts set owner_id = '20000000-0000-4000-8000-000000000002' where slug = 'minh-anh';
update public.experts set owner_id = '20000000-0000-4000-8000-000000000003' where slug = 'gia-huy';
insert into public.slots (id, expert_id, starts_at, ends_at)
select '20000000-0000-4000-8000-000000000010', id, now() - interval '2 hours', now() - interval '90 minutes'
from public.experts where slug = 'minh-anh';
insert into public.bookings (id, customer_id, expert_id, service_id, slot_id, starts_at, ends_at, price_vnd, service_title, expert_name, expert_slug, idempotency_key)
select '20000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000001',
  e.id, s.id, t.id, t.starts_at, t.ends_at, s.price_vnd, s.title, e.display_name, e.slug, gen_random_uuid()
from public.experts e join public.services s on s.expert_id = e.id join public.slots t on t.expert_id = e.id
where t.id = '20000000-0000-4000-8000-000000000010' and s.duration_minutes = 30;

select set_config('booking_test.future_slot', (select a.id::text from public.available_slots a join public.experts e on e.id = a.expert_id where e.slug = 'minh-anh' and a.duration_minutes = 30 order by a.starts_at limit 1), true);
select set_config('booking_test.service', (select s.id::text from public.services s join public.experts e on e.id = s.expert_id where e.slug = 'minh-anh' and s.duration_minutes = 30), true);
select set_config('booking_test.long_service', (select s.id::text from public.services s join public.experts e on e.id = s.expert_id where e.slug = 'minh-anh' and s.duration_minutes = 60), true);

set local role anon;
select throws_ok('select id from public.bookings', '42501', null, 'anonymous cannot read receipts');
select throws_ok('select booking_id from public.reviews', '42501', null, 'public reviews cannot expose booking identifiers');
select throws_ok('select public.reserve_booking(null,null,null)', '42501', null, 'anonymous cannot call checkout');
select is((select count(*) from public.available_slots where id = '20000000-0000-4000-8000-000000000010'), 0::bigint, 'historical slot is not available publicly');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to '20000000-0000-4000-8000-000000000001';
select throws_ok($$select public.reserve_booking(current_setting('booking_test.service')::uuid, '20000000-0000-4000-8000-000000000010', gen_random_uuid())$$, 'P0001', 'slot_unavailable', 'cannot book a past slot');
select throws_ok($$select public.reserve_booking(current_setting('booking_test.long_service')::uuid, current_setting('booking_test.future_slot')::uuid, gen_random_uuid())$$, '22023', 'service_slot_mismatch', 'duration must match the slot');
select set_config('booking_test.future_booking', public.reserve_booking(current_setting('booking_test.service')::uuid, current_setting('booking_test.future_slot')::uuid, gen_random_uuid())::text, true);
select is((select status::text from public.bookings where id = current_setting('booking_test.future_booking')::uuid), 'confirmed', 'customer can reserve a future slot');
select throws_ok($$update public.bookings set price_vnd = 1$$, '42501', null, 'customer cannot tamper with stored price');
select throws_ok($$delete from public.bookings$$, '42501', null, 'customer cannot delete history');
select throws_ok($$select public.complete_booking('20000000-0000-4000-8000-000000000011')$$, '42501', 'booking_forbidden', 'customer cannot complete their booking');
select throws_ok($$select public.cancel_booking('20000000-0000-4000-8000-000000000011')$$, 'P0001', 'invalid_booking_transition', 'past booking cannot be cancelled');
select throws_ok($$select public.review_booking('20000000-0000-4000-8000-000000000011', 5, '')$$, 'P0001', 'review_ineligible', 'confirmed booking cannot be reviewed');
select is((select count(*) from public.available_slots where id = current_setting('booking_test.future_slot')::uuid), 0::bigint, 'reserved slot hidden from availability');

set local "request.jwt.claim.sub" to '20000000-0000-4000-8000-000000000003';
select is((select count(id) from public.bookings), 0::bigint, 'unassigned expert cannot see bookings');
select throws_ok($$select public.complete_booking('20000000-0000-4000-8000-000000000011')$$, '42501', 'booking_forbidden', 'unassigned expert cannot complete booking');
set local "request.jwt.claim.sub" to '20000000-0000-4000-8000-000000000002';
select is((select count(id) from public.bookings), 2::bigint, 'assigned expert sees their schedule');
select throws_ok('select customer_id from public.bookings', '42501', null, 'expert cannot read customer identifiers');
select throws_ok($$update public.slots set active = false where id = current_setting('booking_test.future_slot')::uuid$$, '23514', 'slot_has_booking', 'expert cannot invalidate a reserved slot');
select throws_ok($$select public.complete_booking(current_setting('booking_test.future_booking')::uuid)$$, 'P0001', 'invalid_booking_transition', 'expert cannot finish a future booking');
select lives_ok($$select public.complete_booking('20000000-0000-4000-8000-000000000011')$$, 'assigned expert completes ended booking');
select throws_ok($$update public.slots set starts_at = starts_at + interval '1 day', ends_at = ends_at + interval '1 day' where id = '20000000-0000-4000-8000-000000000010'$$, '23514', 'slot_has_booking', 'completed slot is immutable');
select throws_ok($$select public.review_booking('20000000-0000-4000-8000-000000000011', 5, '')$$, '42501', 'booking_forbidden', 'expert cannot review a customer booking');
set local "request.jwt.claim.sub" to '20000000-0000-4000-8000-000000000001';
select lives_ok($$select public.review_booking('20000000-0000-4000-8000-000000000011', 5, 'Sample')$$, 'customer can review completed booking');
select throws_ok($$select public.review_booking('20000000-0000-4000-8000-000000000011', 3, '')$$, '23505', null, 'only one review per booking');
select throws_ok($$select public.cancel_booking('20000000-0000-4000-8000-000000000011')$$, 'P0001', 'invalid_booking_transition', 'completed booking cannot be cancelled');
reset role;
select * from finish();
rollback;
