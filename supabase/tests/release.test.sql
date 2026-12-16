begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;
select plan(12);

insert into auth.users (id, email) values
 ('80000000-0000-4000-8000-000000000001', 'release-bookings@example.test'),
 ('80000000-0000-4000-8000-000000000002', 'release-volume@example.test');

create temporary table qa_choices as
select row_number() over (order by t.starts_at) as n, t.id as slot, s.id as service
from public.slots t join public.experts e on e.id=t.expert_id
join public.services s on s.expert_id=e.id and t.ends_at-t.starts_at=make_interval(mins=>s.duration_minutes)
where e.slug='gia-huy';
grant select on qa_choices to authenticated;

insert into public.slots (id,expert_id,starts_at,ends_at)
select '80000000-0000-4000-8000-000000000003', id, now()+interval '10 days', now()+interval '10 days 30 minutes'
from public.experts where slug='gia-huy';
insert into qa_choices select 4,'80000000-0000-4000-8000-000000000003',service from qa_choices where n=1;

insert into public.bookings (customer_id,expert_id,service_id,slot_id,starts_at,ends_at,price_vnd,service_title,
 expert_name,expert_slug,status,payment_status,idempotency_key)
select '80000000-0000-4000-8000-000000000002', t.expert_id,c.service,t.id,t.starts_at,t.ends_at,
 1000,'Fictional booking','Fictional expert','gia-huy','cancelled','simulated_refunded',gen_random_uuid()
from qa_choices c join public.slots t on t.id=c.slot cross join generate_series(1,12)
where c.n=1;

select is(private.refresh_demo_availability(), 0, 'seed refresh rerun adds no duplicates');
update public.slots set active=false where id=(select slot from qa_choices where n=2);
select is(private.refresh_demo_availability(), 0, 'refresh preserves disabled slots');
select is((select active from public.slots where id=(select slot from qa_choices where n=2)), false, 'disabled slot stays disabled');
update public.slots set active=true where id=(select slot from qa_choices where n=2);
delete from public.slots where id=(select slot from qa_choices where n=3);
select is(private.refresh_demo_availability(), 1, 'refresh replaces a missing fixture slot');
update qa_choices set slot=(select id from public.slots where expert_id=(select id from public.experts where slug='gia-huy') order by starts_at offset 2 limit 1) where n=3;

set local role authenticated;
set local "request.jwt.claim.sub" to '80000000-0000-4000-8000-000000000001';
select throws_ok('select private.refresh_demo_availability()', '42501', null, 'authenticated callers cannot refresh the demo');
select lives_ok($$select public.reserve_booking(service,slot,'80000000-0000-4000-8000-000000000011') from qa_choices where n=1$$, 'first active reservation succeeds');
select lives_ok($$select public.reserve_booking(service,slot,'80000000-0000-4000-8000-000000000012') from qa_choices where n=2$$, 'second active reservation succeeds');
select lives_ok($$select public.reserve_booking(service,slot,'80000000-0000-4000-8000-000000000013') from qa_choices where n=3$$, 'third active reservation succeeds');
select throws_ok($$select public.reserve_booking(service,slot,gen_random_uuid()) from qa_choices where n=4$$,
 'P0001', 'demo_booking_limit', 'fourth active reservation is rejected');
select lives_ok($$select public.reserve_booking(service,slot,'80000000-0000-4000-8000-000000000011') from qa_choices where n=1$$, 'retry is allowed at the limit');
set local "request.jwt.claim.sub" to '80000000-0000-4000-8000-000000000002';
select throws_ok($$select public.reserve_booking(service,slot,gen_random_uuid()) from qa_choices where n=4$$,
 'P0001', 'demo_booking_limit', 'rolling attempt cap includes cancelled reservations');

reset role;
select is(private.refresh_demo_availability(), 0, 'refresh leaves booked slots and receipts intact');
select * from finish();
rollback;
