create extension if not exists vector with schema extensions;

create table private.expert_embeddings (
  expert_id uuid not null references public.experts(id) on delete cascade,
  model_version text not null check (length(model_version) between 1 and 200),
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  embedding extensions.vector(384) not null,
  primary key (expert_id, model_version)
);
alter table private.expert_embeddings enable row level security;
revoke all on private.expert_embeddings from public, anon, authenticated;

create function public.score_expert_embeddings(
  p_query extensions.vector, p_model text, p_experts uuid[]
) returns table (expert_id uuid, content_hash text, similarity double precision)
language sql stable security definer set search_path = ''
as $$
  select v.expert_id, v.content_hash, 1 - (v.embedding operator(extensions.<=>) p_query)
  from private.expert_embeddings v
  join public.experts e on e.id = v.expert_id
  where cardinality(p_experts) between 1 and 200
    and extensions.vector_dims(p_query) = 384
    and e.published and e.is_demo
    and v.model_version = p_model and v.expert_id = any(p_experts);
$$;
revoke all on function public.score_expert_embeddings(extensions.vector, text, uuid[]) from public, anon, authenticated;
grant execute on function public.score_expert_embeddings(extensions.vector, text, uuid[]) to anon, authenticated;
