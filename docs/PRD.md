# Product requirements — v0.1
Working name ExpertHub (not trademark-cleared; use configurable brand constants). Purpose: a demonstrable, non-commercial portfolio product, not a live marketplace. Primary audience: Vietnamese students, professionals, small-business operators seeking practical advice; fictional experts. Public UI Vietnamese first, English localization planned but not a release blocker. VND integer amounts; Asia/Ho_Chi_Minh display; UTC storage. Zero paid infrastructure target; do not assume quotas are guaranteed.

## v1.5 acceptance

- Vietnamese and English cover visitor, customer, expert, and admin experiences. Language choice persists, public routes retain stable localized URLs, and the simulator requires no account.
- Localize the fictional seed and product-controlled messages. Preserve names, user-generated text, the Vietnam time zone and VND amounts.
- Publish localized canonicals, alternates, social cards and a public-only sitemap. Use noindex on private content and the isolated review deployment.
- Keep keyword results available during semantic work and under resource limits. Validate both languages, report measured latency and retain the established Vietnamese benchmarks.

## P0 release scope
- Public landing, category navigation, searchable catalog, profile, service offerings and availability. Filters: category, skills, price, duration, upcoming availability; stable sorting; URL-backed filters; empty/loading/error states.
- Auth: Supabase email sign-in, profile, customer/expert roles provisioned by secure workflow; demo visitor may browse without sign-in. Role selection never grants admin. Offer documented local test accounts; never ship public admin credentials.
- Booking: choose service + available slot -> summary -> simulated payment confirm -> booking receipt -> My Bookings. A simulated checkout clearly labeled, no financial info. Cancel future confirmed bookings; complete only after session ends, by authorized expert or controlled test fixture. No video call required. Show honest demo status. One review per completed booking, by its customer only.
- Expert dashboard: manage own public profile, service prices, future slots, view own bookings; cannot edit other's rows. Admin minimal protected read-only overview and moderation, no elevated public demo account. Customer dashboard with history.
- AI matching: free-text Vietnamese request, optional budget/duration/date controls, candidate retrieval and ranked results with factual reasons. Use actual semantic retrieval if feasible; explicit lexical fallback; never claim fake AI. Evaluate on fixed labeled examples before release.
- 60–100 deterministic fictional experts initially, six categories, 1–3 services each, future slot generation. Scale to 300 only if useful. All personas, experience and reviews marked demo; use original initials/illustrations, not real headshots or employer claims. No public user PII seeded.
- Responsive UI, accessible keyboard interaction, demo disclaimer, onboarding for reviewers, tests and documentation, public non-commercial deployment after approval.

## P1 only after P0 passes
Full English locale, richer admin, and more seed data. No live payment, real medical/legal/investment advice, subscriptions, wallet, video hosting, user uploads or external calendar integration in MVP.

## Acceptance
A fresh user can discover, match, book, cancel and review a completed test booking; expert can manage own services/slots; unauthorized accesses are rejected; two simultaneous requests for same slot cannot both succeed. Demo checkout never asks card details. Every primary control works; fallback/error states honest. Test desktop/mobile, role boundaries and documented matching benchmark. Release only after actual build and tests recorded; unresolved blockers explicitly listed.

## v1.2 preview acceptance

- Email account forms provide labeled password visibility, Vietnamese validation and pending feedback. Verify recovery in the disposable mail stack. Keep hosted signup and recovery closed pending [email and abuse control verification](AUTH_PROVIDERS.md).
- Expert profiles show fictional experience, skills, service topics and Vietnam appointment dates. Experts can filter and edit their own service and schedule records under existing ownership and booking locks.
- Booking moves from service selection to actual availability and simulated checkout. The receipt shows status, confirms cancellation and offers a review when the existing authorization rules allow it. Transaction limits and RLS apply.
- Recruiters can try both roles in a browser-only session. It uses fixed fictional data, collects no personal information and supports one active simulated booking at a time. No demo actions reach the database. Reloading clears the session.
- Use a separate isolated Vercel Preview for owner review and disposable Supabase in CI for authenticated scenarios. Keep production on v1.1.0 until approval.

## v1.3 preview acceptance

- A booking customer and the assigned expert can exchange text, see delivery and read states, search conversations by participant label or service, and recover missed messages after reconnecting. An unassigned fictional expert cannot receive messages. No administrator inbox is available.
- Booking creation, cancellation, completion, reviews and messages create recipient-owned, deduplicated notifications. A reader can mark a single notification or the whole list as read.
- Signed-in users can add or remove their own saved experts and find published profiles in their saved list.
- The public portfolio simulator demonstrates messaging, notifications and favorites entirely in the browser. Reload clears the simulation.
- Exercise private channel authorization, independent browser sessions, retry idempotency, offline catch-up, mobile layouts and ownership in a disposable stack. Keep reviewer-only production on v1.2.0 before approval.

## v1.4 preview acceptance

- Run actual Vietnamese multilingual semantic inference for an explicit request without loading a model on the homepage or exposing confidence percentages.
- Show up to five ranked fictional profiles with factual service explanations. Category, budget, duration and availability must all hold. Show empty results for insufficient evidence and preserve a named keyword fallback for timeout, unsupported runtime or rate limits.
- Verify quality on separated tuning and independent bilingual, unaccented, unrelated and hard-constraint cases. Publish the baseline comparison, latency, memory, bundle and concurrency evidence without replacing historical results.
- Keep the Preview database-isolated and clearly label simulated availability. Keep production on v1.3.0 until approval.
