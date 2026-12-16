begin;
create extension if not exists pgtap with schema extensions;
set local search_path to public, extensions;
select plan(6);

insert into private.expert_embeddings (expert_id, model_version, content_hash, embedding)
select id, 'fixture', repeat('a', 64),
  (array[1::real] || array_fill(0::real, array[383]))::extensions.vector
from public.experts where slug in ('minh-anh', 'gia-huy');
update public.experts set published = false where slug = 'gia-huy';
select set_config('matching.ids', (select array_agg(id)::text from public.experts where slug in ('minh-anh', 'gia-huy')), true);

set local role anon;
select is((select count(*) from public.score_expert_embeddings(
  (array[1::real] || array_fill(0::real, array[383]))::extensions.vector, 'fixture', current_setting('matching.ids')::uuid[]
)), 1::bigint, 'returns only a published fixture in the requested candidates');
select is((select similarity from public.score_expert_embeddings(
  (array[1::real] || array_fill(0::real, array[383]))::extensions.vector, 'fixture', current_setting('matching.ids')::uuid[]
)), 1::double precision, 'pgvector cosine scoring');
select is((select count(*) from public.score_expert_embeddings('[1,0]', 'fixture', current_setting('matching.ids')::uuid[])), 0::bigint, 'rejects a wrong vector dimension');
select is((select count(*) from public.score_expert_embeddings(
  (array[1::real] || array_fill(0::real, array[383]))::extensions.vector, 'other', current_setting('matching.ids')::uuid[]
)), 0::bigint, 'does not mix model versions');
select is((select count(*) from public.score_expert_embeddings(
  (array[1::real] || array_fill(0::real, array[383]))::extensions.vector, 'fixture', '{}'::uuid[]
)), 0::bigint, 'empty candidate list exposes no scores');
select throws_ok('select * from private.expert_embeddings', '42501', null, 'anonymous cannot read raw vectors');
reset role;
select * from finish();
rollback;
