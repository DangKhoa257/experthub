# Security branch review

The security branch pins workflow actions, limits runner credential handling and tightens matching request admission. Both suites passed on `c5f8b83` with 18 unit tests, 128 database checks, 17 Chromium tests and zero observed benchmark constraint violations. Production remains at v2.0.0. No deployment, database change or credential rotation was performed. The report documents scan coverage and open assurance work. [Security review](SECURITY_AUDIT.md) · [Reporting procedure](../SECURITY.md)

# Status — v2.0.0 production

The owner approved `02413301fb0dc17f919cc16243145af322b6ed0b`, which fast-forwarded into `main`. Vercel built the approved source as a staged Production deployment using Node 24.x, the existing Production environment, and the existing multilingual E5 configuration. After the staged reviewer gate and Demo Mode were verified, the domain was promoted to `dpl_36TP9ksBPuKuHozs7UVPCHHXHzzx`. The existing reviewer-only Supabase Free project received no migrations, seeds, configuration changes or test writes. Vercel stayed on Hobby and no paid services were activated. The immediately previous v1.5.0 deployment was Ready before promotion and can be restored without changing the database. [Production VI](https://experthub-three.vercel.app) · [Production EN](https://experthub-three.vercel.app/en) · [Deployment](https://vercel.com/khoa-nox/experthub/36TP9ksBPuKuHozs7UVPCHHXHzzx) · [Rollback runbook](RELEASE_CHECKLIST.md#rollback-and-stop-conditions)

Chromium passed 32 combinations across landing, catalog, profile and Demo Mode in both languages at 360, 768, 1024 and 1440 CSS px. It also checked language preference, the Vietnam-time slot calendar, sign-in at checkout, guest redirects from the inbox and notification center, reviewer-only registration and recovery, and the offline demo's customer/expert booking, messaging and review loop. The SEO smoke confirmed reciprocal language alternates, canonical URLs, structured data, both Open Graph assets, public robots directives, a sitemap with 150 public URLs, and noindex on private routes. [Production landing](screenshots/v20-production-landing-en.png) · [Production mobile demo](screenshots/v20-production-demo-vi-mobile.png) · [Walkthrough](CASE_STUDY.md#walkthrough)

Production checks verified HTTPS and HSTS, `frame-ancestors 'none'`, frame denial, MIME sniffing prevention, private route gates, and the Supabase Auth public signup setting. A read-only PostgreSQL inspection found RLS on all 12 sampled application tables, a policy on the Realtime messages relation, denied anonymous booking RPC execution and denied self-editing of roles. Production acceptance reached the authenticated checkout boundary without modifying booking or message records. Two-account booking writes, Realtime delivery, session cookies and cross-account access were exercised by the product suite on disposable Supabase. [Product CI](https://github.com/DangKhoa257/experthub/actions/runs/49766989885)

Eight production requests verified E5 on the live Supabase catalog for Vietnamese SQL and English analytics and design, including price, category, duration and actual future slots. An unrelated prompt and impossible budget returned zero cards. Two cold-model samples took 5,294.2 and 5,566.8 ms end to end. Four eligible warm samples measured median 348.0 ms and p95 552.2 ms by nearest rank. Chromium verified the visible keyword fallback by intercepting HTTP 429 and 503 on the production origin. The latency samples describe the smoke run and exclude sustained load. [Benchmark and decision](AI_MATCHING.md#v20-ranking-experiments) · [Matching CI](https://github.com/DangKhoa257/experthub/actions/runs/49766616524)

| Lighthouse 13.8.0 mobile, production domain | Performance VI / EN | Accessibility VI / EN | LCP VI / EN (ms) | CLS VI / EN |
| --- | ---: | ---: | ---: | ---: |
| Landing | 98 / 99 | 100 / 100 | 1,616 / 937 | 0 / 0 |
| Catalog | 99 / 100 | 100 / 100 | 1,506 / 1,151 | 0 / 0 |
| Expert profile | 100 / 100 | 100 / 100 | 929 / 924 | 0 / 0 |
| Demo | 100 / 100 | 100 / 100 | 989 / 986 | 0 / 0 |

Product CI reported 15 unit tests, 128 pgTAP checks and 17 Chromium tests, along with lint, formatting, type checking and production build. It ran on `1b3c7ac`, the last product-code revision. Matching CI ran on `16e5ede`. The approved `0241330` and the post-release records only change portfolio materials and documentation. The production Lighthouse measurements are single mobile lab runs per localized route. Field Core Web Vitals and confirmed search indexing remain unmeasured. [Product CI](https://github.com/DangKhoa257/experthub/actions/runs/49766989885) · [Matching CI](https://github.com/DangKhoa257/experthub/actions/runs/49766616524)

## Post-release authenticated verification

On December 16, 2026, two independently authenticated Chromium contexts on the production domain used a temporary customer and assigned expert, one clearly marked fictional profile and one future slot. The customer booked at the server-set price, received a receipt, cancelled, received a simulated refund, and saw the same slot reopen. The assigned expert could view the booking and was denied customer cancellation. The customer was denied expert completion and expert dashboard access. Both accounts were denied admin access. The authenticated cookies were Secure, HttpOnly and SameSite=Lax.

Two private messages arrived in opposite directions without a reload, with a matching Supabase WebSocket event and read confirmation for each. The two accounts received six notifications in total, one per recipient for each booking and cancellation, plus one for each received message. Individual and bulk mark-as-read worked. The customer saved and removed an expert across navigation and reload. The expert could read neither the customer's favorite nor the customer's notifications. Checkout took 11.2 seconds from submission to the receipt in the successful run. An earlier five-second assertion expired while checkout was still pending. These observations are QA samples.

Each attempt deleted only its recorded QA accounts and fixture rows. Counts and content fingerprints of 14 tables matched before and after each attempt. A separate read-only query confirmed zero remaining QA accounts, identities, sessions, refresh tokens, expert profiles or bookings across all attempts. The completed run also confirmed zero QA slots, services, messages, notifications, favorites and private broadcast rows. Supabase Auth public signup remained disabled. The release kept its existing deployment, schema, plans and zero incremental cost.

---

# Status — v2.0 flagship

Work started from the v1.5.0 release and its production notes. Phase A has an original category-based cover system and a shared surface pass for public pages, booking, and account tools. The landing page links directly to the browser-only demo. [Design rationale](DESIGN_SYSTEM.md#v20-flagship)

Phase B extends the browser-only simulator into a bilingual workspace with a role switch, session-derived counts, three discoverable expert profiles, saved-expert filtering, individual schedule controls, and appointment history. The existing lifecycle, inbox, notifications and review actions continue to use component state.

Phase C compared six policies on 12 tuning, 34 independent bilingual and 16 confirmation queries. No alternative met the full release gate after language-level and confirmation review. Hosted E5 and the labeled keyword fallback retain the v1.5 policy. The tracked raw report preserves the alternative results and remaining false positives. [Benchmark and reproduction](AI_MATCHING.md#v20-ranking-experiments)

Phase D adds an isolated English discovery-to-review browser test and records the architecture, data access, access control, realtime and abuse-control review. Database and authentication paths are unchanged. [Engineering review](V2_ENGINEERING_REVIEW.md)

Phase E documents the product for English- and Vietnamese-speaking recruiters, including the system map, relational diagram, evidence-backed resume bullets and AI-assisted development. The 9.12-second recording captures the discovery, checkout, messaging, completion and review loop with browser networking disabled during the demo interactions. Chromium decoded the recording at 1280 × 800. [Portfolio case study](CASE_STUDY.md) · [System maps](V2_SYSTEM_MAPS.md) · [English landing](screenshots/flagship-landing-en.png) · [English workspace](screenshots/flagship-demo-en.png) · [Vietnamese mobile workspace](screenshots/flagship-demo-vi-mobile.png) · [Video](screenshots/flagship-walkthrough.webm)

Phase F verified the protected Vercel Hobby Preview at `1b3c7ac628875faaf3e6391cc109366d3ecda54d`. The deployment was Ready. A signed-in browser checked both demo roles and received a semantic recommendation against fictional catalog and availability fixtures. The Preview requires Vercel access, disables indexing, and has no production Supabase connection. v1.5.0 remained in production during review. [Review Preview](https://experthub-gp0q3aat0-khoa-nox.vercel.app/en) · [Deployment](https://vercel.com/khoa-nox/experthub/EVoMPkdBAQ7wdKBGC6pyzf7D8aHd)

Product CI at `1b3c7ac` passed lint, formatting, type checking, production build, dependency audits, 15 unit tests, 128 pgTAP checks and 17 Chromium tests against disposable Supabase. The latter cover reviewer workflows and the offline Demo Mode. Matching CI at `16e5ede` verified 72 English fingerprints and vectors, reproduced the v2.0 results and checked zero observed hard-constraint violations. Matching code, index and workflow inputs are unchanged at `1b3c7ac`. [Product CI](https://github.com/DangKhoa257/experthub/actions/runs/49766989885) · [Matching CI](https://github.com/DangKhoa257/experthub/actions/runs/49766616524) · [Raw matching CI report](https://github.com/DangKhoa257/experthub/actions/runs/49766616524/artifacts/16983631601) · [Dashboard screenshots](https://github.com/DangKhoa257/experthub/actions/runs/49766989885/artifacts/16984870528)

| Mobile Lighthouse in CI | Performance VI / EN | Accessibility VI / EN | LCP VI / EN (ms) | CLS VI / EN |
| --- | ---: | ---: | ---: | ---: |
| Landing | 98 / 100 | 100 / 100 | 731 / 680 | 0 / 0 |
| Catalog | 100 / 100 | 100 / 100 | 947 / 958 | 0 / 0 |
| Expert profile | 100 / 100 | 100 / 100 | 721 / 703 | 0 / 0 |
| Demo | 100 / 100 | 100 / 100 | 760 / 758 | 0 / 0 |

Responsive checks covered those routes in both languages at 360, 768, 1024 and 1440 CSS pixels. Four targeted axe scans reported zero violations. The Lighthouse results are lab measurements against CI production output. Production traffic performance, sustained inference capacity and real-user relevance remain unmeasured for v2.0. [Lighthouse reports](https://github.com/DangKhoa257/experthub/actions/runs/49766989885/artifacts/16984186725) · [Responsive evidence](https://github.com/DangKhoa257/experthub/actions/runs/49766989885/artifacts/16984640214)

---

# Status — v1.5.0 production

The owner approved the profile stability fix `25f4b87`, test follow-up `eafe10b` and documentation revision `8fa803b`. The last of these fast-forwarded into `main` and was built and promoted on Vercel Hobby. The existing reviewer-only Supabase Free project remained in place without migration, database writes or paid resources. v1.4.0 is the immediate rollback target. [Production in Vietnamese](https://experthub-three.vercel.app) · [Production in English](https://experthub-three.vercel.app/en) · [Deployment](https://vercel.com/khoa-nox/experthub/BV3VKnej3RhqyntpqTiaFEDWez63) · [Rollback runbook](RELEASE_CHECKLIST.md#rollback-and-stop-conditions)

Chromium verified both languages, preference persistence, profiles at 360, 768 and 1440 CSS px, and reviewer-only registration, recovery and guest account gates. Production exposed 150 public sitemap URLs, reciprocal `hreflang`, canonicals, structured data and both Open Graph images. A crawler user agent received the metadata in the document head. Private account and auth pages returned noindex. Actual search indexing and third-party caching were outside the smoke test.

| Lighthouse 13.8.0 mobile lab run on the production domain | Performance VI / EN | Accessibility VI / EN | LCP VI / EN | CLS VI / EN |
| --- | ---: | ---: | ---: | ---: |
| Landing | 100 / 100 | 100 / 100 | 1,416 / 953 ms | 0 / 0 |
| Catalog | 100 / 100 | 100 / 100 | 1,219 / 1,171 ms | 0 / 0 |
| Bảo Ngọc profile | 100 / 100 | 100 / 100 | 993 / 896 ms | 0 / 0 |

Semantic quality smoke tests ran against live Supabase data in both languages. The production cold-model sample was 5.25 seconds end to end and five eligible warm requests had p50 473 ms and p95 550 ms. Chromium confirmed the keyword fallback with intercepted 429 and 503 responses on the production origin. These are lab and operator measurements. User field performance and sustained inference throughput remain unmeasured. [Matching measurements](AI_MATCHING.md#v150-production-verification)

Application CI passed lint, formatting, type checking, build, 15 unit tests, 128 pgTAP checks and 16 Chromium tests at `eafe10b`. The E5 workflow passed at `34642b9`. Its API, model, ranking, index and workflow inputs are unchanged in the deployed revision. The final approved commit contains documentation only. [Application CI](https://github.com/DangKhoa257/experthub/actions/runs/49756562905) · [E5 CI](https://github.com/DangKhoa257/experthub/actions/runs/49751912260)

---

# Status — v1.5 review

The review build `25f4b87` included the localized v1.5 application and the profile stability fix described below. Its isolated Preview uses fictional fixtures and requires Vercel authentication. [Review Preview](https://experthub-i8f5wj0bz-khoa-nox.vercel.app/en) · [Deployment](https://vercel.com/khoa-nox/experthub/D6GZ53RiWFDhFceoGVNqjyXmC5nw) · [Localized architecture](ARCHITECTURE.md#locales-and-discovery)

## Mobile profile regression

At 412 × 823 CSS px, a Chromium trace with 650 ms delays on the availability and reviews reads reproduced CLS 0.304 in all six baseline navigations (three per locale). The streamed route rendered a short skeleton above a visible footer. When the completed profile replaced it, the footer's top moved from 573 px to 2,406 px in the same frame as the layout shift. The fix renders the full profile above the footer in one pass and retains link-level pending feedback while navigating. This waits for the profile reads before first paint, so initial response time still depends on those reads. The profile, availability and footer also render with JavaScript disabled. [Reproduction](TESTING.md#mobile-expert-profile-layout-stability) · [Next.js loading behavior](https://nextjs.org/docs/app/api-reference/file-conventions/loading)

| Lighthouse 13.8.0 mobile, 3 independent runs per cell | Performance | Accessibility | LCP median | CLS across runs |
| --- | ---: | ---: | ---: | ---: |
| EN before | 77 each | 100 each | 3,384 ms | 0.304 each |
| EN after | 100 each | 100 each | 677 ms | 0 each |
| VI before | 85 each | 100 each | 653 ms | 0.304 each |
| VI after | 100 each | 100 each | 687 ms | 0 each |

These controlled runs used local production builds and the same delayed, read-only dataset. The full CI run on `eafe10b` passed lint, format, type checks, the production build, 15 unit tests, 128 pgTAP checks and 16 Chromium tests. The follow-up revision adjusts only the test selector for the recommendation status. In CI with disposable Supabase, both localized profiles had Performance 100, Accessibility 100 and CLS 0, with LCP 693 ms in Vietnamese and 775 ms in English. Both localized landing pages and catalogs also scored 100 in Performance and Accessibility. Field performance on production remains unmeasured. [CI](https://github.com/DangKhoa257/experthub/actions/runs/49756562905) · [Lighthouse artifact](https://github.com/DangKhoa257/experthub/actions/runs/49756562905/artifacts/16978866380)

### Earlier v1.5 localization and AI evidence

The final Preview showed the English catalog title, the semantic recommendation label, and Bảo Ngọc with a qualifying service. Vercel recorded 1,704 ms and 649 MB peak memory for the cold function invocation. On the same API implementation in an earlier isolated deployment, two cold-model requests took 2,600.6–3,155.9 ms end to end and five warm calls measured p50 541.4 ms and p95 1,119.7 ms, with 660 MB maximum Vercel memory. The Preview runs without the live database. Chromium verified that keyword cards remain visible while inference runs and after HTTP 429 and 503. [Methods and sample limits](AI_MATCHING.md#v15-localized-inference)

Both GitHub Actions workflows passed on `34642b9`. Product CI passed lint, formatting, type checking, production build, 15 unit tests, 128 pgTAP checks and 14 Chromium tests against disposable Supabase, including authentication, booking and private realtime messaging. Matching CI checked both languages, 72 English index fingerprints and vectors, local pgvector and bounded fallback. [Product CI](https://github.com/DangKhoa257/experthub/actions/runs/49751912271) · [Matching CI](https://github.com/DangKhoa257/experthub/actions/runs/49751912260) · [Responsive screenshots](https://github.com/DangKhoa257/experthub/actions/runs/49751912271/artifacts/16978020011)

| Mobile Lighthouse 13.8.0, exact review revision | Performance VI / EN | Accessibility VI / EN | LCP VI / EN | CLS VI / EN |
| --- | ---: | ---: | ---: | ---: |
| Landing | 100 / 100 | 100 / 100 | 676 / 616 ms | 0 / 0 |
| Catalog | 100 / 100 | 100 / 100 | 903 / 902 ms | 0 / 0 |
| Bảo Ngọc profile | 100 / 77 | 100 / 100 | 694 / 3,317 ms | 0 / 0.304 |

The English profile had previously reached 100 Performance with CLS 0. The intermittent regression in the table was traced to the streaming transition described above. [Baseline Lighthouse artifact](https://github.com/DangKhoa257/experthub/actions/runs/49751912271/artifacts/16976049214) · [Preceding run](https://github.com/DangKhoa257/experthub/actions/runs/49751458084)

---

# Status — v1.4.0 production

The owner approved `42eb171`, which fast-forwarded into `main` and serves the public domain. E5 INT8 runs on Vercel Hobby and uses the existing Supabase Free project for published profiles, services and unreserved slots. The release made no database changes. Registration and recovery remain reviewer-only, and the production Supabase Auth settings reported `disable_signup=true`. [Production](https://experthub-three.vercel.app) · [Deployment](https://vercel.com/khoa-nox/experthub/8Vefv75TAMxDXeRCf4um5xaQwR5C)

The product and AI workflows checked out the approved SHA explicitly. CI passed lint, format, type checks, unit tests, production build, 128 pgTAP assertions and 12 Chromium tests. The benchmark workflow passed the E5 and pgvector integration, keyword fallback and isolated hosted CPU probe. A first benchmark attempt hit a Docker port conflict on the disposable runner. Its retry passed. [Product CI](https://github.com/DangKhoa257/experthub/actions/runs/49743730267) · [AI verification, attempt 2](https://github.com/DangKhoa257/experthub/actions/runs/49743730255/attempts/2)

The live smoke test covered semantic results from Supabase, all four hard constraints, empty results, API bounds, and the keyword fallback. Chromium verified the reviewer gates, protected route redirects, expert profile, booking steps and guest checkout redirect. Signed-in booking, realtime and account mutations were exercised in disposable CI. A single cold-model production HTTP sample took 6.19 seconds. Four warm requests had a 437 ms median, and the cold sample used 715 MB peak Vercel memory. The 52-query holdout measured Recall@5 0.2542, MRR@5 0.3625, nDCG@5 0.2841, one false positive in 12 negative cases, and zero hard-constraint violations. [Detailed measurements](AI_MATCHING.md#v140-production-verification)

The Hobby workspace usage snapshot showed 3 minutes 5 seconds of active CPU out of 4 hours, 0.26 of 360 GB-hours of memory, 52.2 MB of 100 GB data transfer and about 5,300 of 1 million invocations. No paid service was added. The immediate v1.3.0 deployment is the application rollback target and uses the same database schema. [Hobby limits](https://vercel.com/docs/plans/hobby) · [Rollback deployment](https://vercel.com/khoa-nox/experthub/3FcrfRcwgBQa2nxiHK4hGmj8afec) · [Runbook](RELEASE_CHECKLIST.md#rollback-and-stop-conditions)

---

# Status — v1.3.0 production

The owner approved engagement revision `c95e905` and requested a Demo Mode link on expert profiles. The follow-up `d9285bf` passed CI, fast-forwarded into `main`, and was deployed with the existing Production settings. Production continues on Supabase Free and Vercel Hobby. Public signup remains disabled. [Production](https://experthub-three.vercel.app) · [Deployment](https://vercel.com/khoa-nox/experthub/3FcrfRcwgBQa2nxiHK4hGmj8afec)

Before applying the single pending migration `20261216100000_engagement.sql`, PostgreSQL 17.12 created an encrypted logical snapshot of application, managed Auth and Storage database schemas, and migration history. The archive was decrypted and decoded through `pg_restore` on the operator workstation for validation. It has 613 table-of-contents entries and stays outside Git. No restoration was performed. Post-migration counts matched the snapshot for 72 expert profiles, 144 services, 216 slots, two bookings, zero reviews and four account profiles. All four engagement tables had RLS enabled, the private Realtime channel policy was present, and the subsequent migration dry-run was clean.

Two Chromium walkthroughs verified the browser-only demo with Supabase disabled, including offline messaging, notifications and favorites. At 360, 768, 1024 and 1440 px, the demo had no horizontal overflow. An axe WCAG 2.1 AA scan returned zero violations. A local Lighthouse 13.8.0 mobile lab run of the production build on `/demo` measured 100 Performance, 100 Accessibility, 762 ms LCP, and 0.001 CLS.

Hosted Chromium verification used separate fictional customer and expert accounts in independent browser sessions. Checks passed for bidirectional WebSocket delivery, unread counts, read receipts, five notification event types, individual and bulk mark-read, persistent and account-isolated favorites, anonymous account redirects and the profile link to Demo Mode. Release-only fixtures and accounts were removed after the run.

CI on `main` passed lint, formatting, type checking, build, nine unit tests, 128 pgTAP assertions and twelve Chromium tests. The v1.2.0 deployment continued serving catalog, profile, booking entry and reviewer-only routes against the migrated schema before v1.3.0 took over the domain. No database rollback is required to restore that application deployment. [Release CI](https://github.com/DangKhoa257/experthub/actions/runs/49727505329) · [v1.2.0 rollback target](https://vercel.com/khoa-nox/experthub/8QvB5p1EA1sWsdyXTS7Rcg8XZgNv) · [Rollback procedure](RELEASE_CHECKLIST.md#rollback-and-stop-conditions)

---

# Status — v1.2.0 production

The owner approved `ccf87fddff589283f1ecee183410436e766211ed`. The release fast-forwarded `main` to that revision, built it with the existing Production environment, verified the staged build, and promoted it on December 16, 2026. The release preserves reviewer-only accounts, Supabase Free, and Vercel Hobby. No database migration, seed, or billing change was performed. [Production](https://experthub-three.vercel.app) · [v1.2.0 deployment](https://vercel.com/khoa-nox/experthub/8QvB5p1EA1sWsdyXTS7Rcg8XZgNv)

Production Chromium smoke tests covered both roles in the simulator, slot controls, booking, completion, review, cancellation, independent browser sessions, and reload reset. The interactions completed with networking disabled after the page loaded. The test also blocked external browser requests and non-GET requests and observed no attempts. Layouts passed at 360, 768, 1024, and 1440 px. One Lighthouse 13.8.0 mobile lab run on the hosted simulator measured 100 Performance, 100 Accessibility, 990 ms LCP, and 0 CLS. [Live simulator](https://experthub-three.vercel.app/demo)

Production read-only checks passed for reviewer-only registration and recovery, guest redirects from account areas and checkout, catalog filtering, expert profiles, service selection, and the Vietnam-time calendar. Authenticated mutations and authorization were exercised in disposable CI. The approved revision passed lint, formatting, type checking, build, nine unit tests, 95 pgTAP tests, and ten browser integration tests. Public signup, hosted email delivery, and Google OAuth remain behind their [approval gates](AUTH_PROVIDERS.md). [Approved revision CI](https://github.com/DangKhoa257/experthub/actions/runs/49713599893)

The v1.1.0 deployment remains available as the rollback target. An application rollback only needs the Vercel domain assignment because v1.2 introduces no schema changes. [v1.1.0 rollback target](https://vercel.com/khoa-nox/experthub/HRj5ekur5mxwP5m6L1JSgPgJB281) · [Rollback procedure](RELEASE_CHECKLIST.md#rollback-and-stop-conditions)

---

# Status — v1.1.0 production

The owner approved `c1a91dc58d13f1ac51b9b2224895a2d82a512ed7`, which was fast-forwarded to `main` and promoted from the tested Vercel deployment. The production release redraws the owner's reference as SVG, with a tie, a pen, and a teal bridge. The same mark supplies the navigation, footer, tab and Apple icons. [Live demo](https://experthub-three.vercel.app) · [v1.1.0 deployment](https://vercel.com/khoa-nox/experthub/HRj5ekur5mxwP5m6L1JSgPgJB281)

The release adds Vietnamese Inter typography, CSS motion, four working social links, and profile navigation feedback. The catalog folds the active-services lookup into its existing public PostgREST request. It uses the same RLS policies and booking, authentication and matching paths. See [the design system](DESIGN_SYSTEM.md).

The review deployment uses one Vercel region in Singapore alongside Supabase. On the same workstation, Chrome measured Quang Nam profile navigation from the home card over five fresh contexts per condition. Median click-to-heading for first and repeat visits was 3,888 / 3,896 ms on v1.0 and 831 / 34 ms on the v1.1 Singapore build. With 150 ms simulated network latency it was 3,899 / 3,869 ms on v1.0 and 819 / 34 ms on v1.1. Median DOM feedback appeared in 1 ms on the v1.1 build. These are lab measurements from different Vercel deployments and include server, network, and browser rendering time. Reproduce with `node scripts/measure-navigation.mjs URL OUTPUT_DIR`.

Lighthouse 13.8.0 mobile measured Performance / Accessibility of 100 / 100 on the landing page, catalog, and Bảo Ngọc profile on the v1.1 Singapore build. The recorded v1.0 production baseline was 97 / 100, 99 / 100, and 95 / 100 respectively. v1.1 LCP was 937, 1,083, and 859 ms, with CLS 0 on each page. An initial Lighthouse run found that scroll reveal opacity reduced contrast on mobile, so scroll reveals now use movement alone.

After promotion, Chromium verified the logo at 360, 768 and 1440 px, tab and Apple icons, Inter, reduced motion, the four social destinations, catalog filtering, expert profiles, keyword recommendations, the calendar, the guest checkout redirect, and reviewer-only access gates. Hosted verification used public and read-only paths. Authenticated booking, cancellation and other database writes were exercised in the disposable CI stack. [Approved revision CI](https://github.com/DangKhoa257/experthub/actions/runs/49710008466)

Production continues on Vercel Hobby and Supabase Free. The previous v1.0 deployment remains ready for Vercel rollback. [v1.0 rollback target](https://vercel.com/khoa-nox/experthub/eVhb3t7QN4gjrUdPnackKCjQnY19) · [Rollback procedure](RELEASE_CHECKLIST.md#rollback-and-stop-conditions)

---

# Status — Phase 09 portfolio release

The [public portfolio preview](https://experthub-three.vercel.app) runs on the dedicated ExpertHub Supabase project in Singapore and `khoa-nox/experthub` on Vercel Hobby. Vercel uses Next.js, Node 24.x and the GitHub `main` branch. Git-triggered deployments are disabled. The first production build was deployed manually from `77356cf5095cd0c3801531fddaa48f85193286e0`. [Production deployment](https://vercel.com/khoa-nox/experthub/eVhb3t7QN4gjrUdPnackKCjQnY19)

The hosted verification query confirmed PostgreSQL 17.12, `btree_gist`, `vector`, RLS on eight public tables, selected restricted grants, and all five committed migrations. The initial seed yielded 6 categories, 72 published fictional profiles, 144 active services and 216 available slots. Supabase disables public signup and allowlists the production `/auth/confirm` URL. The app uses reviewer-only mode, a publishable key, and keyword ranking. Reviewers receive accounts privately. Hosted email delivery was outside this release configuration.

Chromium verified public HTTPS, selected response headers, signup and recovery restrictions, Vietnamese layouts at 360, 768 and 1440 CSS px, public catalog filters, and keyword recommendations. Two privately provisioned fictional customer accounts exercised sign-in, Secure/HttpOnly/SameSite=Lax cookies, role denial, simulated booking, receipt and cancellation. Access to another customer's receipt returned 404. The same customer could neither read the booking through the data API nor cancel it through the RPC. QA accounts were blocked from further sign-in after verification. The test left two cancelled reservations in booking history.

Lighthouse 13.8.0 mobile on production measured performance and accessibility scores of 97/100 for landing, 99/100 for catalog and 95/100 for the Bảo Ngọc profile. LCP was 950, 1084 and 926 ms respectively. All three had CLS 0. These lab measurements were taken from the same workstation. [Mobile landing](screenshots/hosted-landing-360.png) · [Desktop catalog](screenshots/hosted-catalog-1440.png)

The release uses the authorized free plans and Vercel's plan-default build machine. No paid add-ons were provisioned. See [operational limits and reviewer onboarding](RELEASE_CHECKLIST.md).

---

# Status — Phase 08 quality assurance and release readiness

The [release checklist](RELEASE_CHECKLIST.md) maps the P0 acceptance criteria to evidence and covers the Vercel Hobby/Supabase Free target, environment settings, reviewer onboarding, safe fixture refresh, email limitations and rollback. Architecture and database diagrams describe the implemented system. Hosted setup remains gated by owner approval and a real preview smoke test.

Release changes add database booking caps, an operator-only insert-only fixture refresh, security response headers, a reviewer-only option, a keyboard skip link, Vietnamese not-found and empty-state recovery, and scoped queries for landing, detail and booking pages. The dependency audit found three affected entries in the original dev toolchain. Upgraded Vitest and Node types resolve the current npm advisories. Automated access checks caught low contrast on the landing price captions. The v0.3 palette remains, with darker caption text.

The [release verification run](https://github.com/DangKhoa257/experthub/actions/runs/49695952826) passed lint, formatting, typecheck, nine unit tests, production build, 95 pgTAP checks, seven browser/API integration tests, the reviewer-only smoke check and generated-type verification. The npm audit reported zero known vulnerabilities. Chromium verified widths of 360, 768, 1024 and 1440 CSS px. The run includes 14 public and booking screenshots and six dashboard screenshots at 360 and 1440 px. [Public and booking screenshots](https://github.com/DangKhoa257/experthub/actions/runs/49695952826/artifacts/16953145704) · [Dashboard screenshots](https://github.com/DangKhoa257/experthub/actions/runs/49695952826/artifacts/16953170524)

Lighthouse 13.8.0 mobile simulation measured Performance and Accessibility 100/100 on the landing, catalog and expert profile in the seeded production build. LCP was 689, 877 and 670 ms respectively, TBT was 7, 11 and 7 ms, and CLS was 0 on all three routes. The entire emitted client JS/CSS set totaled 641,071 bytes raw and 199,206 bytes gzip. These lab results use a loopback CI server. Hosted transfer sizes, latency and function packaging remain unverified. [Lighthouse JSON and bundle summary](https://github.com/DangKhoa257/experthub/actions/runs/49695952826/artifacts/16952008157)

The [independent matching run](https://github.com/DangKhoa257/experthub/actions/runs/49695952756) used 20 extra queries and verified local E5 through pgvector. On this set, cases returning results for a negative request fell from 8/10 to 0/10 for both rankers, with lower positive recall and zero hard-constraint violations. Release p95 measured 1.97 ms for keywords and 4.87 ms for hybrid ranking in-process. [Matching evidence](AI_MATCHING.md#phase-08-release-evaluation)

---

# Status — Phase 07 management and polish

The customer account previews the next appointment and links to status-grouped history and the existing receipt actions. The assigned expert can edit public profile content, manage services and future availability, inspect appointments and complete eligible sessions. The overview sums only completed booking prices as simulated expert earnings. Administrators see database-derived demo totals and charts and can hide or restore expert profiles and reviews. No privileged account is seeded.

Dashboard verification uses the local-stack `management.test.sql` and `management.spec.mjs`. The latter verifies responsive layouts at 360, 768, 1024 and 1440 CSS px and uploads customer, expert and admin screenshots at 360 and 1440. See [TESTING.md](TESTING.md) for reproduction. The workstation lacks Docker/Podman, so the disposable GitHub Actions database is the integration gate.

Phase 07 keeps the local E5 worker and hosted keyword fallback. The [inference release assessment](AI_MATCHING.md#phase-07-hosted-inference-assessment) records the next verification gate. Phase 08 covers formal QA and release readiness.

---

# Status — Phase 06 matching (2026-12-16)

Homepage and catalog recommendations reuse the v0.3 layout and live booking availability. Recommendations filter category, budget, duration and free slots before ranking and show at most five profiles. Explanations use actual skills, service prices and open times in Vietnam. The default is explicitly ranked keyword search. The optional E5 worker and pgvector database are restricted to loopback.

The reproducible benchmark ran on 72 fictional profiles with 12 tuning and 30 held-out queries. The keyword fallback scored Recall@5 0.7467, MRR@5 0.6333 and nDCG@5 0.6132. The hybrid scored 0.7467, 0.8000 and 0.7127. Both had zero constraint violations and returned results for two of five negative cases. Raw results, model evaluation and reproduction steps are in [AI_MATCHING.md](AI_MATCHING.md).

Local verification passed lint, formatting, typecheck, nine unit tests and production build. The Windows runner could not reach the model CDN. [GitHub Actions](https://github.com/DangKhoa257/experthub/actions/runs/49515582367) successfully ran the benchmark with revision-pinned files and CPU inference. The workstation has no Docker/Podman, so database and browser integration use a disposable CI stack.

[Matching benchmark integration](https://github.com/DangKhoa257/experthub/actions/runs/49687506421) generated and imported all 72 E5 embeddings, served a real hybrid result through pgvector, then stopped the worker and verified the keyword fallback. The first full CI run passed all 59 pgTAP checks. The matching browser test now targets Bảo Ngọc so the booking test's reservation of Minh Anh cannot remove its qualifying slot from the seven-day window.

Next gate: verify Vercel packaging, cold starts and concurrency before enabling semantic inference on hosted infrastructure. Broaden the held-out negatives and paraphrases before drawing broader relevance conclusions.

---

# Status — Booking milestone (2026-12-15)

Implemented service selection, Vietnam-time availability and a simulated checkout, receipt, appointment dashboard, cancellation, assigned-expert completion, published reviews from completed bookings, and the combined P0 catalog filters. PostgreSQL checks slot reservation, overlap, ownership, status and review eligibility. Existing email-auth flows run in the same CI suite.

Run `npm run test:integration` with the local stack and production preview configured as in the README. This workstation lacks Docker/Podman. Integration evidence is collected from GitHub Actions.

Node 24.24.0 passed lint, formatting, typecheck, 7 unit tests and production build. Local HTTP smoke verified the landing page, catalog search, the original expert slug and the disconnected booking entry. On [CI run 49513235493](https://github.com/DangKhoa257/experthub/actions/runs/49513235493), both migrations and all 53 pgTAP assertions passed, as did the 4 browser/API integration tests (including both existing auth tests). The initial run detected the expected difference between the bootstrap type definitions and generated output. The generated artifact from the migrated schema is now tracked.

Next milestone: evaluate matching as specified in the roadmap. Expert completion in the booking preview requires a trusted assignment to a fictional profile. The local seed creates no privileged accounts.

---


# Status — Phase 03 database and authentication (2026-12-15)

Implemented versioned PostgreSQL catalog/account migrations, RLS and constrained grants, a local 72-expert fictional seed (144 services, 216 availability samples), a typed Supabase client, and email signup, confirmation, login, logout and recovery. Account/profile pages enforce verified sessions and database roles. Public app routes retain fixture browsing without Supabase. Booking mutations, payment and matching are deferred.

On Node 24.24.0, lint, format checking, typecheck, four unit tests and production build passed locally and in GitHub Actions. Local HTTP smoke verified home, search, the original profile slug, sign-in availability messaging, and an unauthenticated account redirect.

[GitHub Actions run 49509992052](https://github.com/DangKhoa257/experthub/actions/runs/49509992052) passed on implementation commit `f081ee24271d53365a5bf6e1bb72bf436787ecf6`. CI applied the migration and seed, passed 28 pgTAP assertions, and regenerated the committed TypeScript types without drift. Both Auth integration tests passed on the local Supabase stack with Mailpit. The API test verifies email confirmation, password recovery and customer role provisioning despite supplied admin metadata. The Chromium test verifies signup, confirmation, cookie flags, profile update after reload, denial of expert/admin areas, logout, password recovery and login with the new password. It also checks the configured catalog count and original profile slug.

The email confirmation page sends only the origin in referrer metadata. Native POSTs preserve the application origin, allowing Next.js to enforce its Server Action origin check. Customers who open a privileged route are redirected to their account with a Vietnamese access message.

Local Supabase execution is **BLOCKED** because neither Docker nor Podman is installed. CLI 3.6.0 loaded the project configuration and stopped at the container health check. To reproduce on a container-enabled workstation, run `npx supabase@3.6.0 start` and `npx supabase@3.6.0 test db`, then use the README's browser integration steps. The database browser test uses only local email. No cloud project is required.

---


# Status — UI v0.3 (2026-12-15)

The approved HTML was copied byte for byte to `references/index.html`. The existing Next.js landing page, catalog, and profile pages share the v0.3 colors, Vietnamese typography, illustrations, and footer. The footer uses the supplied email and GitHub profile, with informational icons for the other networks. Its dialogs describe the preview's current behavior. The catalog still uses the same 12 fictional records and URL-based search and filters.

## Verification

- Node 24.24.0 LTS: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` (4 passed), and `npm run build` all exited 0. Build used Turbopack's default runtime without the previous worker-thread warning.
- Playwright with Edge against `npm run start -- --hostname 127.0.0.1`: landing, catalog, and profile returned 200 and had no horizontal overflow at 360, 768, 1024, and 1440 CSS px. Verified Vietnamese headings and font, footer columns and destinations, keyboard dialog open/close and focus return, mobile navigation, search, price/category filters, sort, and profile navigation.
- Captured full-page screenshots at all four landing widths and at 1440 px for the catalog and profile. Evidence is attached to the integration report.
- GitHub Actions runs the five quality checks after a clean npm install on pushes and pull requests. The workflow uses the same Node version as local verification.

Local production preview: http://127.0.0.1:3000. The next milestone remains database/auth and booking as specified in the roadmap.

---

# Status — 2026-12-15

Milestone 02/03 first preview implemented locally. The starter documents were extracted into the repository and the supplied landing page was archived at `references/index.html`. The app uses Next.js 16.5.1 App Router, React 19.3.1, strict TypeScript, Tailwind CSS 4.3.3, ESLint, Prettier and a committed npm lockfile.

Implemented: responsive Vietnamese landing page, six category links, URL-backed lexical search and catalog filters (keyword, category, maximum price, sort), meaningful empty state, 12 deterministic fictional expert profiles, detail pages with illustrative service cards, shared header/footer, and an explicit booking-unavailable demo page. All visible people and prices are fictional. No Supabase, authentication, semantic AI, real booking, or payment integration exists.

## Verification evidence

- `npm run lint`: passed (exit 0).
- `npm run typecheck`: passed (exit 0).
- `npm test`: passed, 4 filter tests (exit 0).
- `npm run format:check`: passed (exit 0).
- `npm run build`: passed after clearing stale `.next` output (exit 0); generated landing, demo and 12 profile pages, plus dynamic catalog.
- Browser: local production preview opened in Edge and ChatGPT in-app browser. Landing, catalog, category filter (Data & AI yielded 2 experts), and expert detail were verified. Catalog was visually inspected at 360, 768 and 1440 CSS-pixel viewports. At 768 px a wrapped navigation issue was found and fixed; final check reported mobile menu visible, desktop navigation hidden, and no horizontal overflow (`body.scrollWidth` 753 at viewport width 768). HTTP smoke returned 200 for `/`, `/experts?q=AI`, and `/experts/minh-anh`.

## Constraints and next gate

The first npm install was interrupted and left a truncated Windows SWC binary. It was replaced from the official npm package; build then passed. Node 26.7.0 plus this sandbox blocks Turbopack child-process loopback connections, so `next.config.ts` uses worker threads. Next.js warns of a potential Node worker-thread teardown issue on recent Node releases; no crash was observed in the completed build or browser checks. Verify with the deployment target runtime before release.

Next milestone: review the first preview, then implement the database/auth and secure booking design from the specifications. Deployment, real users and real payments remain outside this milestone.
