# Expert matching

## v2.0 ranking experiments

The frozen v1.4 and v1.5 records remain intact. This cohort contains 12 tuning queries, 34 independent bilingual evaluation queries (24 positive and 10 negative), and a second 16-query Vietnamese confirmation set. Labels rank fictional profile relevance from 1 to 3. Service price, duration, category and the seeded availability window must agree before any method can score candidates. English uses the existing English index and Vietnamese uses the original index. Reproduce with the pinned Node and model, then run `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/evaluate-matching-v20.mjs`. [Inputs](../fixtures/matching/v20-queries.json) · [Confirmation cases](../fixtures/matching/v20-confirm-vi.json) · [Raw per-query results](../fixtures/matching/v20-results.json)

| 34-query held-out cohort | Recall@5 | MRR@5 | nDCG@5 | Negative queries with results | Constraint violations |
| --- | ---: | ---: | ---: | ---: | ---: |
| Existing keyword | 0.1667 | 0.2292 | 0.1804 | 0/10 | 0 |
| Existing v1.5 hosted E5 | 0.3958 | 0.4583 | 0.3973 | 1/10 | 0 |
| Domain synonyms with existing fusion | 0.5069 | 0.5972 | 0.5040 | 1/10 | 0 |
| Synonyms with higher cosine weight | 0.4167 | 0.5639 | 0.4196 | 1/10 | 0 |
| Synonyms with gated reciprocal-rank fusion | 0.4167 | 0.5313 | 0.3978 | 1/10 | 0 |
| Conservative reciprocal-rank gate | 0.3194 | 0.4063 | 0.3174 | 0/10 | 0 |

The tuning rule selected gated reciprocal-rank fusion based on nDCG with no additional negative matches. The aggregate gain was small, English nDCG decreased from 0.3758 to 0.3581, and Vietnamese confirmation recall fell from 0.5667 to 0.3833 with nDCG from 0.5318 to 0.3984. The fusion candidate reduced negative matches on the Vietnamese confirmation set from two to one at the expense of missed relevant experts. Synonyms alone led the initial holdout and tied the baseline on confirmation. Adopting that policy based on the initial holdout would turn that split into tuning data. The v2.0 app therefore keeps the verified v1.5 hosted ranking and keyword fallback.

One failure mode is vocabulary mismatch between a natural-language goal and the short skill tags. Phrase aliases like keyboard navigation to accessibility can improve lexical evidence. Another is abstention on relevant candidates with weak lexical hits. A stronger gate can reject irrelevant requests but also remove credible paraphrases. Domain aliases cover only the documented phrases, synthetic labels are small, and the benchmark excludes enterprise traffic and human relevance judgments.

Existing live telemetry puts v1.5 cold initialization at 3.68 seconds within 5.25 seconds end to end. The first recommendation request still uses the same model, payload deadline and instance limits. Rankings and ordinary landing visits do not download model weights in the browser. Keep warm-up traffic disabled. The local v2.0 script measures model initialization and latency separately from Supabase and Vercel.

A local v2.0 production build measured 649.2 ms on one cold HTTP request, including 581.6 ms of model initialization. Six warm requests measured p50 8.1 ms and p95 9.2 ms. A four-request cold burst admitted one semantic request and returned a keyword fallback with HTTP 503 to the other three. The same probe verified HTTP 429 at the rate limit, 400 for an overlong query and 403 for a cross-site request. The protected v2.0 Preview also returned a genuine E5 recommendation against fictional fixtures. Local measurements exclude Supabase and Vercel overhead. This release does not sample cold latency or load on production. [Review evidence](PROJECT_STATUS.md#status--v20-flagship)

## v1.5.0 production verification

The approved build `8fa803b` serves both E5 indexes on the production domain. The API returned real Supabase catalog IDs and unreserved slots. English analytics and Vietnamese SQL requests ranked Bảo Ngọc first, and an English prototype request included Đức Phúc. Returned services met the requested category, maximum price, duration and seven-day availability horizon. An unrelated baking request and impossible constraints returned no cards. Browser tests on the production domain injected HTTP 429 and 503 to verify the visible keyword fallback. [Live matching](https://experthub-three.vercel.app/en/experts?mode=match)

| Production observation | Result |
| --- | --- |
| First cold-model request (one sample) | 5,246.5 ms end to end, 3,676.2 ms model initialization, 117.9 ms inference |
| Five eligible warm requests (VI and EN) | 473.0 ms p50, 549.9 ms p95 by nearest rank, 271.3–549.9 ms range |
| Vercel cold-model invocation | Singapore, 4,886 ms function execution, 1,220 ms CPU and 647 MB peak memory, platform start type prewarmed |

The v1.4 live cold sample was 6,187.9 ms. These are individual cold observations with different queries and small warm samples. They do not establish a population speedup or capacity limit. Vercel can prewarm the runtime independently of the model. The endpoint retains the same instance-level resource limits, and no scheduled warm-up traffic was added.

## v1.5 localized inference

English requests use an E5 index built from the English seed translation. Its source fingerprints cover both the original fields and their English translations. The Vietnamese index, labeled holdouts, thresholds and historical metrics remain unchanged. If either set of source text is stale, the endpoint falls back to keyword results. Recreate the English index with `npm run matching:snapshot -- --english` after preparing the pinned model, then compare generated vector parity with `node scripts/verify-matching-index.mjs fixtures/matching/v15-index-en.json`.

The hosted endpoint now requests only the selected category from Supabase, retains live availability reads, and decodes each versioned profile vector once per process. Native session initialization and tokenizer setup overlap. Profile results and open slots are kept out of persistent caches. There is still one active inference per instance. The page renders keyword results immediately and names the fallback when inference is unavailable or abstains.

Run `node scripts/probe-matching-v15.mjs http://localhost:3015 test-results/v15-matching.json` against a fresh isolated app with E5 and matching fixtures enabled. The bounded probe reports raw cold and warm observations, p50 and p95, parallel requests, input guards and 429/503 behavior. The four-configuration workstation startup experiment found a median of 207 ms with the existing ONNX graph optimization, versus 202 ms extended, 381 ms basic and 161 ms disabled. These numbers exclude tokenizer setup. The default graph settings are retained for compatibility with the measured model behavior.

| Environment | Cold HTTP | Warm HTTP p50 / p95 | Peak memory |
| --- | ---: | ---: | ---: |
| v1.5 Windows fixture, Node 24.24.0 | 747.3 ms (1 sample) | 8.7 / 10.6 ms (6 samples) | 579.3 MiB server peak working set |
| v1.5 Singapore Vercel fixture | 2,600.6 / 3,155.9 ms (2 samples) | 541.4 / 1,119.7 ms (5 samples) | 660 MB Vercel peak memory |

The hosted samples distinguish a cold model from warm instances using Server-Timing. Model initialization took 1,398.9–1,652.0 ms and the Vercel functions handling those requests ran for 1,762–1,984 ms. Warm Vercel function observations ranged from 15 to 32 ms. p95 uses the nearest rank and is the largest observation in these small samples. The v1.4 production cold sample was 6,187.9 ms with live Supabase. The v1.5 hosted run used the fixture catalog and a different HTTP client. This comparison cannot isolate production improvement.

The local four-request cold burst returned one semantic response and three bounded HTTP 503 keyword responses. Subsequent requests reached the HTTP 429 limit. The hosted warm four-request burst returned four semantic responses in 535–819 ms. Chromium retained keyword results during inference and after injected 429 and 503 responses. The English SQL and Figma examples returned intended eligible profiles, and the unrelated baking request returned zero. A broader English ranking benchmark and sustained hosted capacity remain unmeasured.

## v1.4.0 production verification

The approved deployment `42eb171` enables on-demand E5 with the existing Production Supabase environment. Read-only verification found 72 published fictional profiles and 216 active future slots. All 72 profile content hashes matched the published vector index. The SQL and unaccented Figma requests ranked Bảo Ngọc and Đức Phúc respectively. Returned services met the requested category, budget, 30-minute duration and seven-day unreserved slot limit. An unrelated baking request and a request with impossible filters returned no profiles. [Live matching](https://experthub-three.vercel.app/experts?mode=match) · [Deployment](https://vercel.com/khoa-nox/experthub/8Vefv75TAMxDXeRCf4um5xaQwR5C)

| Production sample | Result |
| --- | --- |
| First request with cold model | 6,187.9 ms HTTP round trip, 3,853.8 ms model initialization, 110.4 ms inference |
| Same request with warm model (4 sequential) | 437.0 ms median HTTP round trip, 311.7–558.6 ms range, 13.4–16.6 ms inference |
| Vercel function telemetry for the first request | Singapore (`sin1`), platform start reported as prewarmed, 5,114 ms execution, 2,180 ms CPU, 715 MB peak memory |
| Four parallel requests after the sequential probe | Two HTTP 200 semantic responses and two HTTP 429 keyword responses |

Chromium verified the keyword label and retained results with injected 429 and 503 responses. Live requests received HTTP 400 for oversized queries or bodies and HTTP 403 for a cross-site request. Per-process limits apply to one function instance at a time. These small smoke samples leave sustained capacity and tail latency under production load unmeasured. The six-second application deadline covers model work and excludes HTTP transit and catalog reads. [Runtime evidence and rollback](PROJECT_STATUS.md#status--v140-production)

## v1.4 hosted semantic preview

The v1.4 candidate runs the same revision-pinned, MIT-licensed multilingual E5 Small INT8 model in an isolated Vercel Node function. The build verifies SHA-256 before packaging the weights and tokenizer. Runtime uses the JavaScript tokenizer and a CPU-only ONNX Runtime session with one thread. Normal landing and catalog requests do not invoke the model. At runtime no model download or external inference endpoint is needed.

The query endpoint embeds text alone, caps it at 300 characters and rejects cross-site browser requests. There is one inference in flight per process. Per-instance limits are 12 requests per minute for a hashed IP bucket and 30 overall. These are local guardrails, so they are not distributed quota or abuse counters. The model has a six-second application deadline. The page renders keyword results first and retains that fallback if inference times out, returns unavailable, or is rate-limited. The interface labels semantic results and reports empty sets plainly.

The model vectors come from a versioned index of the 72 fictional profiles. Each record stores a content hash that must match the exact public title, skills and biography used for encoding. A stale or missing candidate triggers keyword fallback. Production reads current service, price, profile publication and unreserved slot data before ranking. Only services satisfying all constraints are returned. The isolated preview uses synthetic dates and a seeded catalog, visibly marked as unbookable. The existing local E5 and pgvector path remains supported. Deployment requires no production database migration or vector writes.

### Architecture comparison

| Option | Evidence and trade-offs |
| --- | --- |
| Vercel Node CPU E5 | Selected. The model and tokenizers total 135.39 MB; locally traced function files totaled 195.30 MiB on Windows x64. The package is built from pinned files, avoiding Hobby's 100 MB CLI source upload cap. Hobby specifies a 250 MB uncompressed function limit, default 2 GB / 1 vCPU, and monthly inclusions of 4 CPU hours, 360 GB-hours memory, 1M invocations and 100 GB fast data transfer. Exact independent process limits are not an organization-wide spending cap. [Function limits](https://vercel.com/docs/functions/limitations) · [Hobby](https://vercel.com/docs/plans/hobby) · [Usage limits](https://vercel.com/docs/limits) |
| Browser Transformers.js WASM / WebGPU | The same model can encode queries on-device. Desktop Chromium WASM transferred 162.90 MB on localhost and took 1,232.5 ms cold and 18.4 ms median warm. The JS heap sample was 209.28 MB, which excludes native and GPU memory. WebGPU availability was detected but GPU inference and mobile memory were not measured. The transfer cost and measured desktop cold start favored the server endpoint. [Raw WASM probe](../fixtures/matching/v14-browser-wasm.json) · [Transformers.js](https://huggingface.co/docs/transformers.js/index) · [WebGPU](https://huggingface.co/docs/transformers.js/en/guides/webgpu) |
| Cloudflare Workers AI BGE-M3 | Workers Free allows 10,000 neurons daily and fails once quota is reached. The MIT-licensed multilingual model has 1,024 dimensions, so the existing 384-dimensional E5 vectors are incompatible. Cloudflare would receive query text and add provider-network latency. Its published inference terms describe no training and default zero retention, with stated exceptions. No Workers account, calls or observed hosted latency were needed for this comparison. [Model](https://developers.cloudflare.com/workers-ai/models/bge-m3/) · [License](https://huggingface.co/BAAI/bge-m3) · [Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Data use](https://developers.cloudflare.com/workers-ai/platform/data-usage/) |

### New Vietnamese and bilingual benchmark

The 64 new cases comprise 12 tuning and 52 independent held-out queries (40 positive and 12 negative). Labels were written against the fictional seed catalog before scoring. The tuning grid minimizes false positives, then maximizes recall and nDCG. It selected 60% cosine weight, a 0.82 floor with lexical evidence and 0.83 otherwise. A false positive is a negative query with any returned profile. The scores are ranking signals, never displayed as probabilities.

| Held-out method | Recall@5 | MRR@5 | nDCG@5 | False positives | Violations | Warm median / p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Keyword | 0.1208 | 0.1688 | 0.1222 | 2/12 (16.7%) | 0 | 0.40 / 2.00 ms |
| Existing E5 hybrid | 0.2875 | 0.3800 | 0.2984 | 2/12 (16.7%) | 0 | 5.23 / 7.71 ms |
| E5 cosine baseline | 0.6125 | 0.6187 | 0.5366 | 6/12 (50.0%) | 0 | 5.23 / 7.73 ms |
| v1.4 conservative hybrid | 0.2542 | 0.3625 | 0.2841 | 1/12 (8.3%) | 0 | 4.14 / 5.85 ms |

The selected policy cuts negative matches in this small test at the expense of relevance versus the previous E5 hybrid. It still matched one irrelevant request. The benchmark does not establish general Vietnamese relevance. Exact inputs and ranks are in the [new labels](../fixtures/matching/v14-queries.json) and [raw results](../fixtures/matching/v14-results.json). The [historical](../fixtures/matching/results.json) and [release](../fixtures/matching/release-results.json) benchmark records are unchanged.

On Node 24.24.0 and Windows x64, cold native model initialization took 604 ms and peak process RSS was 591.18 MiB before loading the comparison engine. Query-vector cosine parity against the legacy E5 engine was 1.0000 at four decimal places. In a separate localhost HTTP run, first request round trip was 999.5 ms and five warm observations had median 12.1 ms and max 15.2 ms. A four-request burst yielded two semantic responses and two 503 fallbacks with one inference slot. The per-IP limit returned 429. These are workstation measurements and exclude live Supabase and Vercel network round trips. [HTTP measurements](../fixtures/matching/v14-http.json)

The isolated Singapore Preview returned semantic recommendations for an accented Vietnamese SQL case and an unaccented Figma case, and zero profiles for an unrelated baking request. Vercel telemetry recorded a 2,089 ms cold function duration and 17, 20 and 39 ms hot durations. Four tab navigations were submitted over 440 ms. Telemetry captured two overlapping cold invocations that started 32 ms apart, both HTTP 200, with 2,084/2,071 ms durations and 715/769 MB peak memory. The other tab outcomes were not correlated with invocations. This is a smoke sample, with no hosted throughput or public-quota estimate. Browser navigation, TLS, and client rendering are excluded from these Vercel function timings. A localhost browser check separately kept keyword results visible and correctly labeled after synthetic 429 and 503 responses. [Vercel Preview](https://experthub-7k0j3qbq5-khoa-nox.vercel.app/experts?mode=match) · [Hosted telemetry](../fixtures/matching/v14-vercel.json)

Reproduce using Node 24.24.0 with `npm ci` (set `ONNXRUNTIME_NODE_INSTALL=skip`), the legacy comparison dependency from the instructions below, and `npm run matching:model`. Run `npm run matching:snapshot` to regenerate the index and `npm run matching:v14` to record a new comparison without rewriting the published report. For the HTTP probe, build and start with `EXPERTHUB_HOSTED_SEMANTIC=true EXPERTHUB_ISOLATED_PREVIEW=true EXPERTHUB_MATCHING_FIXTURES=true`, then run `node scripts/probe-matching-v14.mjs http://localhost:3014` on a fresh instance.

Run the independent browser comparison with `npx playwright install chromium` and `node scripts/probe-matching-browser.mjs`. For hosted telemetry, sign in to the existing Vercel Preview, submit a matching request, and query recent invocations filtered to `/api/matching` with `vercel logs function-invocations`. Hobby provides this telemetry for a recent window only. No inference provider was called, no paid service was added, and no production database was updated. Search terms remain in the catalog URL for navigation and may appear in browser history.

---

Homepage search opens the catalog's recommendation mode. Category, budget, duration and the live unreserved slot horizon are structured filters. A qualifying service must meet all constraints together. The default horizon is 30 days, with a seven-day option. Free text provides relevance only. The top five cards show actual matched tags (when present), service prices and the next open time for each matching duration. Ordinary catalog search remains available.

## Model and hosting decision

The v1.3 production deployment served ranked keyword recommendations with live booking constraints. The historical E5 measurements and pgvector integration below describe loopback execution. The v1.4 production measurements appear above.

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
