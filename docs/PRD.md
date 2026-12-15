# Product requirements — v0.1
Working name ExpertHub (not trademark-cleared; use configurable brand constants). Purpose: a demonstrable, non-commercial portfolio product, not a live marketplace. Primary audience: Vietnamese students, professionals, small-business operators seeking practical advice; fictional experts. Public UI Vietnamese first, English localization planned but not a release blocker. VND integer amounts; Asia/Ho_Chi_Minh display; UTC storage. Zero paid infrastructure target; do not assume quotas are guaranteed.

## P0 release scope
- Public landing, category navigation, searchable catalog, profile, service offerings and availability. Filters: category, skills, price, duration, upcoming availability; stable sorting; URL-backed filters; empty/loading/error states.
- Auth: Supabase email sign-in, profile, customer/expert roles provisioned by secure workflow; demo visitor may browse without sign-in. Role selection never grants admin. Offer documented local test accounts; never ship public admin credentials.
- Booking: choose service + available slot -> summary -> simulated payment confirm -> booking receipt -> My Bookings. A simulated checkout clearly labeled, no financial info. Cancel future confirmed bookings; complete only after session ends, by authorized expert or controlled test fixture. No video call required. Show honest demo status. One review per completed booking, by its customer only.
- Expert dashboard: manage own public profile, service prices, future slots, view own bookings; cannot edit other's rows. Admin minimal protected read-only overview and moderation, no elevated public demo account. Customer dashboard with history.
- AI matching: free-text Vietnamese request, optional budget/duration/date controls, candidate retrieval and ranked results with factual reasons. Use actual semantic retrieval if feasible; explicit lexical fallback; never claim fake AI. Evaluate on fixed labeled examples before release.
- 60–100 deterministic fictional experts initially, six categories, 1–3 services each, future slot generation. Scale to 300 only if useful. All personas, experience and reviews marked demo; use original initials/illustrations, not real headshots or employer claims. No public user PII seeded.
- Responsive UI, accessible keyboard interaction, demo disclaimer, onboarding for reviewers, tests and documentation, public non-commercial deployment after approval.

## P1 only after P0 passes
Realtime booking-related chat, notifications, analytics (demo labeled), full English locale, richer admin, more seed data. No live payment, real medical/legal/investment advice, subscriptions, wallet, video hosting, user uploads or external calendar integration in MVP.

## Acceptance
A fresh user can discover, match, book, cancel and review a completed test booking; expert can manage own services/slots; unauthorized accesses are rejected; two simultaneous requests for same slot cannot both succeed. Demo checkout never asks card details. Every primary control works; fallback/error states honest. Test desktop/mobile, role boundaries and documented matching benchmark. Release only after actual build and tests recorded; unresolved blockers explicitly listed.
