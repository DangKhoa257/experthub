# Architecture

## Locales and discovery

Unprefixed routes render Vietnamese and `/en` routes render English through the same App Router handlers. The proxy sets a trusted request locale, while a first-party preference cookie remembers explicit navigation choices. Links and post-action redirects preserve locale. Supabase uses the existing confirmation callback, where the browser preference controls the page copy. Database amounts remain VND and stored times remain UTC.

Translation of public fictional seed content happens at the presentation and English ranking boundaries. User-generated messages, reviews and edited profile content retain the original language. Public metadata uses production canonical URLs and reciprocal language alternates. Only production public pages enter the sitemap. Private routes and isolated previews carry indexing restrictions. Social cards use the existing ExpertHub SVG identity.

ExpertHub is a Next.js App Router application backed by Supabase Auth and PostgreSQL. Public reads and protected layouts render on the server. Client components handle interactive search, dialogs and pending forms. The server uses a publishable key and an authenticated session when required. PostgreSQL verifies authorization even when a caller reaches the data API directly.

```mermaid
flowchart LR
    B[Visitor or signed-in browser] --> N[Next.js pages and actions]
    N <--> A[Supabase Auth]
    A --> M[Mailpit in local and CI]
    N --> R[Catalog and availability views]
    N --> P[Booking and moderation RPCs]
    R --> D[(PostgreSQL with RLS)]
    P --> D
    N --> K[In-process keyword ranker]
    N -. Optional loopback query .-> E[Local E5 ONNX worker]
    E -. Query vector .-> N
    N -. Scores for public candidates .-> D
```

## Public reads and recommendations

The catalog reads fictional published profiles and active services. The landing page and detail flows request only the displayed profiles and their services. The calendar availability projection omits customer data and excludes reserved slots. Without Supabase configuration, public browsing works with 12 checked-in fictional profiles.

Recommendations filter by category, available duration, budget and time horizon before ranking. A qualifying service must satisfy all constraints together. Keyword ranking is always available for a configured catalog. The optional local E5 ONNX worker accepts only matching queries over loopback. The database uses pgvector with a model version and a hash of public expert content. Missing vectors, stale fingerprints and timeout trigger the keyword fallback. See [reproduction and evaluation](AI_MATCHING.md).

The v1.4 preview adds a separate Node route for CPU inference. The catalog renders keyword matches while the route loads independently. The endpoint rechecks constraints and hashes current public profile content before scoring against the versioned E5 index. The tokenizer and ONNX model are verified during the build and are absent from browser payloads. Bookings and other private data stay outside inference. The isolated deployment uses simulated availability only; enabling production requires owner approval.

## Accounts, booking and management

Next.js Proxy refreshes Supabase sessions. Protected pages verify the user with Auth and fetch the caller's role under RLS. Account cookies are HttpOnly and SameSite=Lax and use Secure over HTTPS. Auth email permits a fixed site origin, accepted token types and an explicit confirmation POST. The optional return URL accepts only an internal checkout path with validated identifiers.

Booking RPCs derive the VND price, lock the slot, enforce quotas, preserve receipt snapshots and serialize retries. Roles and ownership constrain updates and state transitions. Customer history and expert assignments share layout components. Admin RPCs return aggregate charts and projected moderation queues and can toggle publication. Booking records and personal identifiers stay outside those queues. See the [database contract and ERD](DATABASE_SCHEMA.md).

## Realtime engagement

PostgreSQL is the durable source of messages, read receipts, notifications and favorites. Server actions use the existing verified session and database RPCs; RLS also applies to direct reads. Booking and review triggers write notifications in the same transaction. A private Realtime Broadcast channel per signed-in tab carries an empty change signal. Each subscriber obtains its own data again through the server, including after reconnect or tab focus. A visible tab also checks every 30 seconds when the connection is unavailable.

The same-origin, no-store session endpoint checks the caller and returns the short-lived user access token for the socket. The token is kept in memory. Refresh credentials stay in HttpOnly cookies. Anonymous visitors open no engagement socket. The portfolio simulator has its own transient state and can run offline once the page has loaded.

Supabase documents 200 concurrent connections, 100 events per second and two million monthly Realtime messages on Free. These limits apply to the reviewer preview and are shared across the organization where applicable. Per-user channels, bounded reads and message rate limits fit a small reviewer cohort. A Free-plan load test has not been run. Monitor peak connections and event usage during any hosted pilot. [Realtime limits](https://supabase.com/docs/guides/realtime/limits) · [Realtime usage](https://supabase.com/docs/guides/realtime/pricing)

## Verification and hosting

GitHub Actions verifies a dependency-locked Node.js build, then starts a disposable Supabase stack for migrations, RLS, local email, browser workflows, viewport screenshots and bilingual Lighthouse runs. The matching workflow runs independently with actual model weights and pgvector. Production uses Vercel Hobby with Node 24.x and a dedicated Supabase Free project in Singapore. Production uses private reviewer accounts for booking and on-demand E5 with keyword fallback. See the [release runbook](RELEASE_CHECKLIST.md) and [live app](https://experthub-three.vercel.app).
