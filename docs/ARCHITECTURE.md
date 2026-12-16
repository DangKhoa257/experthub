# Architecture

## Expert matching

Recommendation mode loads public fictional profiles, qualifying services and the first unreserved time per duration. It filters candidates before ranking and passes only their IDs into the optional pgvector score RPC. The default runtime ranks Vietnamese keywords. The optional local ONNX worker runs on loopback, and pgvector scoring is enabled only for a loopback database. Timeouts, missing rows and changed profile fingerprints all use the named keyword fallback. See [the benchmark and local setup](AI_MATCHING.md).

## Booking

Server-rendered calendar and catalog pages read public availability through invoker views. Server Actions use the existing cookie-backed Supabase client and call typed booking RPCs. PostgreSQL enforces price, availability, role, state transitions and review eligibility. Authentication accepts a strictly validated relative checkout URL to resume after sign-in.

## Phase 03

Public reads use an anonymous Supabase client with a publishable or legacy anon key. The published catalog view excludes owner identifiers. The app reuses its existing lexical filters and baseline profile slugs. Without local settings, it uses the original fixture preview.

Authentication runs through App Router server actions and a cookie-backed Supabase SSR client. Next.js Proxy refreshes sessions. Server account routes verify the user with Auth and read the caller's role under RLS. Cookies use HttpOnly and SameSite=Lax, plus Secure with an HTTPS app origin. Verification and recovery email links open a confirmation page and require an explicit POST. The server validates the OTP type and uses fixed redirect destinations. Account data operations run as the signed-in user.

The CI database job starts an isolated Supabase stack, applies migrations and seed, runs SQL authorization tests, regenerates public TypeScript database types and runs browser auth integration tests against local email. The standard job continues to validate the preview without a database connection.
Next.js App Router + TypeScript strict, Tailwind, shadcn/ui selectively, Supabase PostgreSQL/Auth, Vercel Hobby personal/non-commercial. Use current compatible stable versions verified in environment; lockfile and Node version committed. Prefer server components for public read paths, client components for interaction; Route Handlers/server actions for validated mutations. Supabase SSR session cookies using supported helpers. DB access under user JWT/RLS; avoid service role in normal requests. Keep secret variables server-only. Use Zod or equivalent for input validation. No separate Python server in P0. No paid provider or automatic billing.

Suggested layout: src/app/(public), (auth), (dashboard), api; src/components/{ui,marketplace,booking}; src/lib/{supabase,auth,validation,matching}; supabase/migrations, supabase/seed; tests/{unit,e2e}; docs. Keep domain logic testable outside React. Separate presentation from DB access; avoid a single giant component. Generate typed DB interfaces after migrations.

Sources: https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/guides/ai ; https://supabase.com/docs/guides/deployment/going-into-prod ; https://vercel.com/docs/plans/hobby . Free projects can pause on inactivity; verify actual limits before deploying. Don't circumvent quotas. Use local Supabase CLI if available, otherwise report missing Docker/credentials and defer real DB verification.
## Management routes (Phase 07)

`/account` shows customer booking and account controls plus role-appropriate links. `/bookings` and the expert workspace render the same grouped schedule component. `/account/expert` resolves the caller's assigned profile behind a verified session and uses existing RLS for edits. `/account/admin` uses narrowly scoped database operations for read-only aggregate charts and publication toggles. Every write requires a fresh verified account and the relevant server-side role. Postgres independently enforces the same ownership or moderation boundary. The dashboards use the SSR session client and responsive HTML and CSS components. The charts include visible values independent of their bar graphics.
