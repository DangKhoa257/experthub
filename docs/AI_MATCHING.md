# Expert matching

Homepage search opens the catalog's recommendation mode. Category, budget, duration and the live unreserved slot horizon are structured filters. A qualifying service must meet all constraints together. The default horizon is 30 days, with a seven-day option. Free text provides relevance only. The top five cards show actual matched tags (when present), service prices and the next open time for each matching duration. Ordinary catalog search remains available.

## Model and hosting decision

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
