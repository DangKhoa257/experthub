# Release readiness checklist

The target is a personal non-commercial portfolio preview. This phase verifies implementation and prepares release procedures. Hosted setup and publication require separate owner approval.

## P0 acceptance matrix

| Requirement | Evidence and release gate |
| --- | --- |
| Visitor discovery and six filters | `filter.test.ts`, `matching.spec.mjs`, and `release.spec.mjs` cover category, keyword, skill, price, duration, upcoming slots, sort, empty recovery and mobile navigation. Profile, calendar and detail queries load only relevant records. |
| Authentication and least privilege | `auth.spec.mjs` covers Mailpit verification and recovery, HttpOnly cookies, login, logout, account edits and role denial. `authorization.test.sql` checks role and ownership boundaries. Hosted SMTP, TLS cookies and provider site URL still require a preview smoke test. |
| Booking and reviews | `booking.spec.mjs` and `booking.test.sql` cover concurrent reservation, idempotency, ignored client price, isolated customer records, cancellation, release, eligible completion and review, snapshot and transition guards. The checkout collects no financial information. |
| Management | `management.spec.mjs` and `management.test.sql` cover assigned expert edits, completed earnings, protected admin analytics, hide/restore, cross-account access and responsive dashboards. |
| Recommendation quality | [Phase 06 and release holdouts](AI_MATCHING.md) measure lexical and real E5 hybrid results with hard constraints. Fallback states disclose keyword search. Local worker and vectors have a separate integration. Hosted semantic inference stays off. |
| Fictional data and safe availability | Initial seed creates 72 fictional profiles, six categories, two offerings per profile and 216 sample slots. `release.test.sql` tests operator-only refresh, idempotency, disabled slots, booking preservation and per-customer abuse limits. |
| UI and privacy | Chromium checks major routes at 360, 768, 1024 and 1440 CSS px, including no horizontal overflow, keyboard controls, Vietnamese typography, accessible empty and not-found states, and screenshots. Axe covers the sampled visitor routes. Confirm keyboard and assistive technology on representative real devices in the approved preview. |

## Security and privacy

- [ ] Use a dedicated Supabase preview project. Keep signup disabled at Supabase for a reviewer-only preview and set `EXPERTHUB_REVIEWER_ONLY=true` in Next.js to replace registration and recovery forms with instructions. Only the Supabase setting blocks direct signup requests. Retain Auth rate limits and confirm they work for the intended review flow.
- [ ] Confirm the hosted application serves `HttpOnly`, `SameSite=Lax`, `Secure` session cookies and no-store responses on sensitive routes. The app sends same-origin form and base restrictions, denies frames and objects, disables MIME sniffing, and limits referrers to origin. This CSP permits Next.js inline scripts by omission of a script policy. Browser views also rely on React escaping and never render DB text as HTML.
- [ ] Keep the publishable key in the web app and all database passwords, elevated API keys, SMTP credentials and access tokens in the operator or provider secret store. Check both Git and built client JS before release. Never record Auth URLs with query tokens in screenshots or analytics. Booking and review public projections omit contact information and customer IDs. Reviews are public when visible. Guide reviewers to submit fictional content only.
- [ ] Validate password recovery and email verification on the approved hosted origin if enabling an email-enabled preview. Supabase's built-in SMTP sends only to team members and has a low project-wide limit. Custom SMTP or an approved Send Email Hook is a separate prerequisite for public self-service email flows. Disable link tracking in the sender. Keep the checked-in confirmation and recovery templates paired with the redirect URL. [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Auth redirects](https://supabase.com/docs/guides/auth/redirect-urls)
- [ ] Confirm booking caps, moderation operations and quota recovery. Demo customers may hold at most three unended confirmed appointments and create up to twelve reservations per rolling 24 hours, including subsequently cancelled ones. Safe replay of a reservation does not consume a new attempt. These caps apply per customer. Public registration still requires a bot or rate-limit strategy and a verified mail configuration. [Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod)

## Environment and compatibility

| Variable | Hosted preview setting |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Exact HTTPS API origin of the dedicated preview project. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key for that project, or legacy anon key. Set both public variables together. |
| `EXPERTHUB_SITE_URL` | Exact HTTPS app origin, without a path. Set Supabase Auth Site URL to the same origin and allow that origin's `/auth/confirm`. Use a separate exact URL and database for any additional preview. |
| `EXPERTHUB_REVIEWER_ONLY` | `true` for the initial reviewer-only release. Match the project Auth signup settings. |
| `EXPERTHUB_MATCHING_PORT` | Unset on Vercel. E5 and its vector query require local loopback. |

Vercel Hobby permits personal, non-commercial projects. Select Node.js `24.x` to match `package.json`. Vercel selects its patch version and CI uses 24.24.0. Published Hobby limits include a 250 MB uncompressed function bundle and 2 GB function memory. Local build measurements are not an audit of Vercel's assembled functions. Supabase Free currently provides 500 MB database space and can pause inactive projects after about a week. Verify current limits, permitted PostgreSQL extensions (`btree_gist`, `vector`), quota and project status in the approved environment. [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Node support](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) · [Function limits](https://vercel.com/docs/functions/limitations) · [Supabase Free](https://supabase.com/pricing)

## Apply, seed and refresh after approval

1. Rehearse on the disposable local stack first. Run migrations, `supabase test db`, and browser acceptance tests as described in the [README](../README.md). Record the exact release SHA and CI run. Use the same SQL on the preview project.
2. Sign in to the Supabase CLI privately and link only the dedicated project. Check `supabase migration list --linked` and `supabase db push --dry-run --linked` with the pinned CLI. Verify the project reference and take a protected logical backup before changes to any existing preview. After approval, use `supabase db push --linked --include-seed` for the first release. For later releases, omit `--include-seed` unless fixture creation is intended. Never run a reset against hosted data. [Supabase CLI](https://supabase.com/docs/reference/cli/introduction)
3. Refresh stale sample availability from a trusted SQL editor on the verified project with `select private.refresh_demo_availability();`. It inserts missing future slots for published, unassigned fictional profiles with active services of the corresponding duration. It skips disabled or conflicting windows and retains bookings, receipts and older slots. Repeat safely on the same day. Experts manage their own assigned profiles and slots. Keep dates and seed content fictional.
4. Prepare a Vercel project from the verified SHA using `npm ci` and the default Next.js build. Apply only the environment settings above. Deploy only when the owner authorizes the action. Smoke-test the hosted browse and auth paths, exercise booking and cancellation on designated fictional records, verify security headers and controls, and rerun Lighthouse on the exact hosted preview before publishing it.

## Reviewer onboarding

- Local reviewers create a unique `@example.test` account and verify it in Mailpit. The owner can create a private expert walkthrough by changing the exact Auth UUID's `user_roles.role` to `expert` and assigning that UUID to one fictional `experts.owner_id`. Prefer an unused demo profile. A trusted operator can create an ended appointment in a disposable stack using the [booking test fixture](../tests/integration/booking.spec.mjs).
- For an approved hosted reviewer-only demo, provision unique confirmed customer accounts through trusted Supabase Auth administration for invited reviewers. Send a per-reviewer temporary password privately and have the reviewer change it after login. Public visitors browse anonymously. Do not seed credentials or send a privileged account outside the owner's trusted team. Use a recorded walkthrough or the isolated local stack for privileged demos. Revoke temporary access after review under the owner's retention policy. Booking history restricts deletion of referenced accounts, so revoke access through Auth before considering retention work.

## Rollback and stop conditions

- Stop the release if migrations, role boundaries, recorded auth smoke, abuse controls or production performance fail. For an application regression, roll Vercel back to the previous known-good build and verify the older app against the forward-compatible schema. Inspect pending migration state before retrying. Correct database changes with a reviewed forward migration. Restore a protected backup only with separate authorization, a tested restore path and an explicit plan for writes since backup.
- For suspected exposure, disable affected sign-ins or the hosted preview, rotate impacted credentials in provider controls, then verify sessions, grants and logs. Disable public signup and review publication if moderation or email controls are unavailable. A paused Free project may need a manual restore, and Free does not provide the same downloadable backup features as paid plans. [Project pausing](https://supabase.com/docs/guides/platform/free-project-pausing) · [Backup and production limits](https://supabase.com/docs/guides/deployment/going-into-prod)
