# Architecture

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

## Accounts, booking and management

Next.js Proxy refreshes Supabase sessions. Protected pages verify the user with Auth and fetch the caller's role under RLS. Account cookies are HttpOnly and SameSite=Lax and use Secure over HTTPS. Auth email permits a fixed site origin, accepted token types and an explicit confirmation POST. The optional return URL accepts only an internal checkout path with validated identifiers.

Booking RPCs derive the VND price, lock the slot, enforce quotas, preserve receipt snapshots and serialize retries. Roles and ownership constrain updates and state transitions. Customer history and expert assignments share layout components. Admin RPCs return aggregate charts and projected moderation queues and can toggle publication. Booking records and personal identifiers stay outside those queues. See the [database contract and ERD](DATABASE_SCHEMA.md).

## Verification and hosting

GitHub Actions verifies a dependency-locked Node.js build, then starts a disposable Supabase stack for migrations, RLS, local email, browser workflows, viewport screenshots and Lighthouse. The matching workflow runs independently with actual model weights and pgvector. Production uses Vercel Hobby with Node 24.x and a dedicated Supabase Free project in Singapore. The hosted app uses private reviewer accounts for booking and keyword ranking. See the [release runbook](RELEASE_CHECKLIST.md) and [live preview](https://experthub-three.vercel.app).
