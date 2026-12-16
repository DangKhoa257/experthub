# Expert matching

Homepage search opens the catalog's recommendation mode. Category, budget, duration and the live unreserved slot horizon are structured filters. A qualifying service must meet all constraints together. The default horizon is 30 days, with a seven-day option. Free text provides relevance only. The top five cards show actual matched tags (when present), service prices and the next open time for each matching duration. Ordinary catalog search remains available.

## Model and hosting decision

The [public ExpertHub preview](https://experthub-three.vercel.app) was verified to show ranked keyword recommendations with live booking constraints. Hosted semantic inference is disabled. The local E5 measurements and pgvector integration below describe loopback execution.

| Candidate | License and Vietnamese | Size and outcome |
| --- | --- | --- |
| [Multilingual E5 Small](https://huggingface.co/intfloat/multilingual-e5-small) | MIT. Multilingual model evaluated on Vietnamese here. | Selected [Xenova ONNX export](https://huggingface.co/Xenova/multilingual-e5-small/tree/761b726dd34fb83930e26aab4e9ac3899aa1fa78): 118,308,185-byte INT8 weights, 17,082,730-byte tokenizer, 384 dimensions. |
| [Paraphrase Multilingual MiniLM L12 v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) | Apache 2.0. Vietnamese supported. | [Pinned INT8 export](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2/tree/e8f8c211226b894fcb81acc59f3b34ba3efd5f42/onnx) is 118,412,398 bytes, with 384 dimensions. Desk review only. Similar weight size and no footprint advantage to justify a second runtime. |

The Linux CI process peaked at **606.82 MiB RSS** with one ONNX thread. Loading cached files took **911.74 ms**. This is below the [Vercel Hobby Node function memory limit](https://vercel.com/docs/functions/limitations) of 2 GB in isolation. The uncompressed function bundle budget is 250 MB. The model and tokenizer are already 135.39 MB before the Node bindings, platform binaries and Next.js bundle. CI did not test Vercel package tracing, cold starts, concurrent memory use or quota consumption. Keep hosted inference disabled and preserve the named keyword fallback. Local inference is opt-in through a loopback-only worker and loopback-only Supabase, with a combined 1.5-second timeout. No user query is sent to an external inference provider.

The [Supabase pgvector extension](https://supabase.com/docs/guides/database/extensions/pgvector) stores 72 vectors of 384 float32 elements, about 108 KiB of raw components before storage overhead. This is small relative to the [Supabase Free database quota](https://supabase.com/pricing) of 500 MB. The private table stores model version and source hash. Only a score projection for public fictional profiles is callable by the app. Missing, stale or mismatched candidates cause an all-keyword fallback. Exact cosine scoring is sufficient for this catalog size.

## Reproduce

Use Node 24.24.0. The model download is revision-pinned. The inference implementation uses E5 query/passage prefixes, mean pooling and L2 normalization. After download, the model loader disables remote access.

```sh
npm install --prefix .matching-local --no-audit --no-fund @huggingface/transformers@4.3.2
npm run matching:model
npm run matching:benchmark
```

For local semantic matching, start the existing local Supabase stack, generate the vector SQL, and import it into the disposable database:

```sh
npm run matching:embeddings
supabase db query --file .matching-local/embeddings.sql
EXPERTHUB_MATCHING_PORT=5318 npm run matching:local
```

Set the same `EXPERTHUB_MATCHING_PORT=5318` in the app's `.env.local` and restart Next.js. In PowerShell, set `$env:EXPERTHUB_MATCHING_PORT='5318'` before starting the worker. Regenerate and import vectors after seed profile edits. Keep the port unset for keyword recommendations.

## Measured results

The [versioned labels](../fixtures/matching/queries.json) cover 42 Vietnamese queries, including unaccented text, paraphrases, career goals, structured constraints and negatives. The 12-query tuning set chose 25% semantic weight and a 0.80 minimum cosine for semantic-only candidates by minimizing negative queries with results, then maximizing nDCG. The public UI never exposes these values as probabilities. The [raw report](../fixtures/matching/results.json) includes per-query results, tuning trials and runner metadata. Engine: Node 24.24.0, Linux x64 GitHub Actions, Xeon 6973P-C. [Benchmark run](https://github.com/DangKhoa257/experthub/actions/runs/49515582367).

| 30 held-out queries | Recall@5 | MRR@5 | nDCG@5 | Constraint violations | Negative queries with results | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original strict catalog keyword filter | 0.0133 | 0.0400 | 0.0188 | 0 | 0/5 | 0.474 | 0.542 |
| Ranked keyword fallback | 0.7467 | 0.6333 | 0.6132 | 0 | 2/5 | 1.832 | 1.943 |
| E5 cosine only | 0.7667 | 0.8633 | 0.7537 | 0 | 2/5 | 4.580 | 5.387 |
| E5 + keywords | 0.7467 | 0.8000 | 0.7127 | 0 | 2/5 | 4.570 | 5.370 |

Relevance metrics are macro-averaged over the 25 positive cases. Negative cases are reported separately. Latency is warm in-process work over all 30 queries. Semantic methods include encoding, filtering and ranking. Model load, DB, network and page rendering are measured separately or excluded. Benchmark slots reproduce the seed pattern, while application and integration tests use live PostgreSQL availability. The labels are a small synthetic evaluation written for this fixture corpus. E5-only achieved the highest nDCG on the held-out set and neither recommendation method rejected every irrelevant request. Treat this as prototype evidence and extend the independent negative and bilingual query set before enabling hosted inference.
## Phase 07 hosted inference assessment

The verified local E5 Small uses 135.39 MB of model and tokenizer assets, before runtime files. Phase 06 measured 606.82 MiB peak process RSS, 912 ms cached model load and 5.37 ms p95 warm hybrid ranking on the benchmark runner. These figures describe CI CPU inference. Hosted and browser latency, memory and compatibility remain unmeasured.

| Option | Deployment and privacy trade-offs | Decision |
| --- | --- | --- |
| Vercel Hobby Node with pinned E5 | 2 GB and 1 vCPU per function, 250 MB uncompressed bundle limit. The model leaves about 115 MB for the runtime, assets and traced app. Loading from external storage adds cold-start transfer and storage quotas. First-party inference allows keeping matching text inside the deployment. Measure traced size, cold cache and concurrent RSS before enabling. | Candidate only. [Function limits](https://vercel.com/docs/functions/limitations) |
| Browser E5 with Transformers.js and WASM or WebGPU | Same revision, quantization, text prefixes, pooling and normalization could reuse the existing 384-dimensional index after checking vector parity. The initial download is at least 135.39 MB plus browser runtime assets. Device inference keeps text away from external inference providers. The server would still receive any text used for lexical ranking and a query vector if this architecture is adopted. Mobile memory, download time, typing-to-results latency and unsupported devices need measurement. Serve revision-pinned public model assets and lazy-load with a worker if tested. | Preferred experiment after an explicit opt-in and mobile budget. [Transformers.js](https://huggingface.co/docs/transformers.js/index) · [WebGPU guide](https://huggingface.co/docs/transformers.js/en/guides/webgpu) |
| Cloudflare Workers AI BGE-M3 | Workers Free documents 10,000 neurons daily, then requests fail at quota. Remote inference leaves app bundle and model RAM with the provider. BGE-M3 is multilingual and produces 1,024-dimensional vectors, requiring a separate index version, benchmark and re-embedding. Requests disclose matching text to the provider and introduce network and quota variability. | Candidate only after reviewing data handling and measuring round trips and Vietnamese relevance. [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Model card](https://huggingface.co/BAAI/bge-m3) |
| Supabase Edge Functions | 256 MB of memory, 2 seconds CPU and 20 MB locally bundled function limit. Both the measured E5 process RSS and model assets exceed the respective limits. Moving inference to another service has the same provider privacy and latency trade-offs. | Keep Supabase as the vector store. [Edge Function limits](https://supabase.com/docs/guides/functions/limits) |
| Hugging Face Inference Providers | Current pricing documentation says free accounts must buy credits or upgrade for routed inference. Provider calls also add network latency and disclose matching text. | Exclude under the zero-cost constraint. [Pricing](https://huggingface.co/docs/inference-providers/main/pricing) |

No provider calls were made. Before adopting any path, repeat the frozen Phase 06 evaluation on the exact shipped model, record transfer size and cold/warm p50 and p95 on desktop and low-memory mobile, and verify automatic keyword fallback for timeout, unsupported runtime and quota exhaustion. Booking information stays outside the embedding input.

## Phase 08 release evaluation

Twenty additional Vietnamese queries were labeled against the same fictional corpus, with ten positive tasks and ten probes for irrelevant or impossible requests. These labels are separate from the frozen Phase 06 tuning and holdout queries. The comparison uses the Phase 06 ranking and the release ranking on the same candidates, labels and model. The release ranker requires stronger profile evidence for several-word requests and a higher cosine threshold when keyword evidence is weak. [Release queries](../fixtures/matching/release-queries.json) · [Release results](../fixtures/matching/release-results.json) · [E5 bench and integration run](https://github.com/DangKhoa257/experthub/actions/runs/49695952756)

| Ranker | Recall@5 | MRR@5 | nDCG@5 | Negative cases returning results | Constraint violations | Median / p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous keyword | 0.8500 | 0.7200 | 0.6929 | 8/10 | 0 | 0.40 / 1.99 |
| Release keyword | 0.6000 | 0.5833 | 0.5523 | 0/10 | 0 | 0.40 / 1.97 |
| Previous E5 hybrid | 1.0000 | 0.8750 | 0.8720 | 8/10 | 0 | 2.95 / 4.89 |
| Release E5 hybrid | 0.7500 | 0.7500 | 0.7193 | 0/10 | 0 | 2.94 / 4.87 |

The stricter threshold reduces irrelevant matches and also misses relevant alternatives. These figures describe this small labeled set and do not establish general Vietnamese relevance. Timings cover warm in-process ranking and model inference on Linux CI, without HTTP or database round trips. Keep the original [Phase 06 report](../fixtures/matching/results.json) as a historical record. `npm run matching:benchmark` writes the new run to `.matching-local/release-results.json` with timings and per-query rankings. The CI workflow additionally exercises a real local hybrid response through pgvector and verifies fallback after stopping the worker.
