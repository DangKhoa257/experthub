# Changelog

## v2.0.0 – 2026-12-16

- Added original category covers, more consistent surfaces across public and account pages, and a direct path from the landing page to Demo Mode.
- Expanded the bilingual, browser-only walkthrough with customer and expert dashboards, discovery, favorites, simulated checkout, messaging, alerts, availability, completion and reviews.
- Compared six matching policies and retained the verified v1.5 ranking and explicit keyword fallback after independent confirmation.
- Added the bilingual case study, system maps, recorded walkthrough, responsive screenshots and release evidence.
- Released the approved revision `0241330` on Vercel Hobby with live E5 and the existing reviewer-only Supabase Free project. v1.5.0 remains the immediate application rollback. [Production verification](docs/PROJECT_STATUS.md#status--v200-production)

## v1.5.0 – 2026-12-16

- Stabilized expert profiles on mobile by rendering the completed profile and footer together. Profile links still announce pending navigation.
- Added Vietnamese and English navigation, catalog content, booking, reviewer access, dashboards, messaging, notifications and Demo Mode. The language switch preserves the current route and filters.
- Added localized titles, alternates, canonical links, structured data, and branded social cards. Private routes and isolated deployments use search indexing controls.
- Added an English E5 index for the translated seed and retained the Vietnamese benchmark and model. The catalog keeps keyword recommendations visible during semantic inference.
- Released the approved build `8fa803b` with both languages and live E5. Reviewer-only access and the v1.4.0 rollback target use the same Supabase schema. [Production verification](docs/PROJECT_STATUS.md#status--v150-production)

## v1.4.0 – 2026-12-16

- Added bounded on-demand semantic inference with the pinned multilingual E5 model, first-party CPU execution and a transparent keyword fallback.
- Added ranked cards with qualifying services and a separate simulated catalog and schedule for the isolated review deployment.
- Added a 64-query Vietnamese and bilingual benchmark and reproducible HTTP performance and rate-limit probes.
- Enabled E5 in the approved production build `42eb171` with live Supabase constraints and reviewer-only access. The existing database is compatible with the v1.3.0 rollback. [Release verification](docs/PROJECT_STATUS.md#status--v140-production)

## v1.3.0 – 2026-12-16

- Added booking conversations with private Realtime updates, search, message history, read receipts and retry.
- Added a notification bell and center for booking, cancellation, completion, review and message events.
- Added saved experts with animated hearts and a private favorites page.
- Extended the offline-capable portfolio simulator with fictional chat, notifications and favorites.
- Linked expert profiles to Demo Mode when booking cannot be completed directly. Released the owner-approved engagement build with this follow-up on Vercel Hobby and reviewer-only Supabase Free.

## v1.2.0 – 2026-12-16

- Improved Vietnamese account forms with password visibility, validation feedback, and pending states. Hosted email signup and recovery remain gated.
- Added service, time, and confirmation steps to booking. Receipts show status and ask for confirmation before cancelling.
- Grouped profile expertise and availability by Vietnam date. Added expert service and schedule filters and customer booking summaries from permitted records.
- Added a browser-only portfolio demo for fictional customer and expert actions. Sessions reset on reload and cannot access hosted accounts or bookings.
- Released the owner-approved revision `ccf87fd` on Vercel Hobby with reviewer-only Supabase Free. See the [production verification and rollback record](docs/PROJECT_STATUS.md#status--v120-production).

## v1.1.0 – 2026-12-16

- Redrew the ExpertHub logo from the owner's reference with a tie, a pen, and a teal bridge. Added horizontal and monochrome SVGs, favicon variants, and an Apple Touch Icon.
- Adopted self-hosted Inter with Vietnamese support and introduced motion that respects reduced-motion preferences.
- Activated all four footer social profiles with keyboard focus and external-link labels.
- Added profile navigation feedback, scoped prefetching, and a loading skeleton. Consolidated the public catalog lookup and placed Vercel functions in Singapore alongside Supabase.
- Promoted the approved Vercel build from `c1a91dc58d13f1ac51b9b2224895a2d82a512ed7`. The release retains reviewer-only bookings, keyword recommendations, and the existing Supabase deployment. The [operations runbook](docs/RELEASE_CHECKLIST.md) covers rollback.
