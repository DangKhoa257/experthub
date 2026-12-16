begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;
select plan(33);

insert into auth.users (id, email) values
 ('90000000-0000-4000-8000-000000000001', 'engagement-customer@example.test'),
 ('90000000-0000-4000-8000-000000000002', 'engagement-expert@example.test'),
 ('90000000-0000-4000-8000-000000000003', 'engagement-other@example.test');
update public.user_roles set role = 'expert' where user_id = '90000000-0000-4000-8000-000000000002';
update public.experts set owner_id = '90000000-0000-4000-8000-000000000002' where slug = 'minh-anh';
insert into public.bookings (id,customer_id,expert_id,service_id,slot_id,starts_at,ends_at,
 price_vnd,service_title,expert_name,expert_slug,idempotency_key)
select '90000000-0000-4000-8000-000000000004','90000000-0000-4000-8000-000000000001',
 e.id,s.id,t.id,now()-interval '2 hours',now()-interval '90 minutes',1000,s.title,e.display_name,e.slug,gen_random_uuid()
from public.experts e join public.services s on s.expert_id=e.id join public.slots t on t.expert_id=e.id
where e.slug='minh-anh' limit 1;
insert into public.bookings (id,customer_id,expert_id,service_id,slot_id,starts_at,ends_at,
 price_vnd,service_title,expert_name,expert_slug,idempotency_key)
select '90000000-0000-4000-8000-000000000006','90000000-0000-4000-8000-000000000001',
 e.id,s.id,t.id,t.starts_at,t.ends_at,1000,s.title,e.display_name,e.slug,gen_random_uuid()
from public.experts e join public.services s on s.expert_id=e.id join public.slots t on t.expert_id=e.id
where e.slug='minh-anh' and t.starts_at > now() and not exists (
  select 1 from public.bookings b where b.slot_id = t.id and b.status in ('confirmed','completed')
) limit 1;

set local role anon;
select throws_ok('select count(*) from public.booking_messages', '42501', null, 'guests cannot read messages');
select throws_ok('select count(*) from public.engagement_notifications', '42501', null, 'guests cannot read notices');
select throws_ok('select public.engagement_inbox()', '42501', null, 'guests cannot list conversations');
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to '90000000-0000-4000-8000-000000000001';
select is((select count(*) from public.engagement_notifications where event_kind='booked'),2::bigint,'customer gets one event per booking');
select is((select count(*) from public.engagement_inbox()),2::bigint,'customer sees permitted bookings');
select lives_ok($$select public.cancel_booking('90000000-0000-4000-8000-000000000006')$$,'customer cancels the future booking');
select throws_ok($$select public.send_booking_message('90000000-0000-4000-8000-000000000004',gen_random_uuid(),repeat('a',1001))$$,
 '22023','message_invalid','message length is enforced by Postgres');
select throws_ok($$select public.send_booking_message('90000000-0000-4000-8000-000000000004',gen_random_uuid(),E'\t\n')$$,
 '22023','message_invalid','whitespace messages are rejected');
select lives_ok($$select public.send_booking_message('90000000-0000-4000-8000-000000000004',
 '90000000-0000-4000-8000-000000000005','Xin chào')$$,'customer sends message');
select lives_ok($$select public.send_booking_message('90000000-0000-4000-8000-000000000004',
 '90000000-0000-4000-8000-000000000005','Xin chào')$$,'a delivery retry is idempotent');
select is((select count(*) from public.booking_messages),1::bigint,'retry writes only one message');
select is((select sender_id from public.booking_messages),auth.uid(),'sender derives from authenticated identity');
select throws_ok($$update public.booking_messages set sender_id=gen_random_uuid()$$,'42501',null,'cannot edit sender directly');
select is(public.set_favorite_expert((select id from public.experts where slug='minh-anh'),true),true,'owner saves expert');
select is(public.set_favorite_expert((select id from public.experts where slug='minh-anh'),true),true,'save is idempotent');
select is((select count(*) from public.favorite_experts),1::bigint,'owner has one favorite');

set local "request.jwt.claim.sub" to '90000000-0000-4000-8000-000000000003';
select is((select count(*) from public.booking_messages),0::bigint,'unrelated customer sees no messages');
select is((select count(*) from public.engagement_notifications),0::bigint,'unrelated customer sees no notifications');
select is((select count(*) from public.favorite_experts),0::bigint,'unrelated customer sees no favorites');
select throws_ok($$select public.send_booking_message('90000000-0000-4000-8000-000000000004',gen_random_uuid(),'No')$$,
 '42501','message_forbidden','unrelated customer cannot send');

set local "request.jwt.claim.sub" to '90000000-0000-4000-8000-000000000002';
select is((select count(*) from public.engagement_notifications where event_kind='message'),1::bigint,'expert receives one message notification');
select is((select unread from public.engagement_inbox(p_booking => '90000000-0000-4000-8000-000000000004')),
 1::bigint,'expert has one unread message');
select lives_ok($$select public.read_booking_messages('90000000-0000-4000-8000-000000000004',
 '90000000-0000-4000-8000-000000000005')$$,'assigned expert can acknowledge delivery');
select is((select sum(unread)::bigint from public.engagement_inbox()),0::bigint,'read flag clears unread count');
select is((select count(*) from public.engagement_notifications where event_kind='cancelled'),1::bigint,'expert sees cancellation');
select lives_ok($$select public.complete_booking('90000000-0000-4000-8000-000000000004')$$, 'assigned expert completes an ended booking');
select lives_ok('select public.read_engagement_notifications()', 'expert marks own notices as read');
select is((select count(*) from public.engagement_notifications where read_at is null),0::bigint,'expert notifications marked read');

set local "request.jwt.claim.sub" to '90000000-0000-4000-8000-000000000001';
select is((select count(*) from public.engagement_notifications where event_kind='completed'),1::bigint,'customer sees completion');
select lives_ok($$select public.review_booking('90000000-0000-4000-8000-000000000004',5,'Đánh giá kiểm thử')$$,
 'customer reviews a completed booking');
select is((select count(*) from public.engagement_notifications where read_at is not null),0::bigint,'expert read-all leaves customer notices unread');
do $$
begin
  for n in 1..11 loop
    perform public.send_booking_message('90000000-0000-4000-8000-000000000004',gen_random_uuid(),'Fixture ' || n);
  end loop;
end
$$;
select throws_ok($$select public.send_booking_message('90000000-0000-4000-8000-000000000004',gen_random_uuid(),'Limit')$$,
 'P0001','message_limit','database enforces the rolling per-sender limit');
set local "request.jwt.claim.sub" to '90000000-0000-4000-8000-000000000002';
select is((select count(*) from public.engagement_notifications where event_kind='reviewed'),1::bigint,'expert sees one review notification');
reset role;
select * from finish();
rollback;
