# ExpertHub

ExpertHub is a Vietnamese-first portfolio project that demonstrates how visitors can find a fictional expert and book a simulated consultation. It uses Next.js App Router, TypeScript and Supabase with a responsive interface, an original SVG identity and Vietnamese Inter typography.

[Live v1.5 in Vietnamese](https://experthub-three.vercel.app) · [Live v1.5 in English](https://experthub-three.vercel.app/en) · [Protected v2.0 review](https://experthub-gp0q3aat0-khoa-nox.vercel.app/en) · [Flagship case study](docs/CASE_STUDY.md) · [Architecture and ERD](docs/V2_SYSTEM_MAPS.md)

![ExpertHub v2.0 English landing and search](docs/screenshots/flagship-landing-en.png)

The v2.0 Preview requires Vercel access. Demo Mode inside the preview requires no ExpertHub account. The walkthrough follows a customer who discovers and saves a fictional expert, books a consultation, and sends a message. It then switches to the expert view for completion and back to the customer for a review. This in-browser session can run offline after loading and clears when the page reloads. [Recorded walkthrough](docs/screenshots/flagship-walkthrough.webm) · [Desktop demo](docs/screenshots/flagship-demo-en.png) · [Vietnamese mobile demo](docs/screenshots/flagship-demo-vi-mobile.png)

| Experience | What is implemented |
| --- | --- |
| Visitor | Six categories, 72 fictional profiles on Supabase, URL-backed catalog filters, public availability and up to five recommendations supported by profile and service facts. The protected v2.0 Preview uses a separate 72-profile fixture catalog. The default offline catalog has 12 profiles. |
| Customer | Email verification, password recovery, account settings, Vietnam-time booking, simulated checkout, receipts, cancellation, and one review per completed appointment. |
| Expert | Assigned appointments, eligible completion, profile and expertise editing, services, time slots, and simulated earnings. |
| Administrator | Protected aggregate charts and moderation of expert and review publication. Privileged accounts are provisioned privately by a database operator. |

| Layer | Stack |
| --- | --- |
| Application | Next.js App Router, React, TypeScript, Tailwind CSS and self-hosted Inter |
| Data and access | Supabase Auth, PostgreSQL, row-level security, atomic booking RPCs and private Realtime |
| Matching | Multilingual E5 Small INT8, ONNX Runtime CPU, public-content fingerprints and explicit keyword fallback |
| Verification | Vitest, pgTAP, Playwright, axe, Lighthouse, GitHub Actions and a disposable Supabase stack |

The flagship benchmark compares policies on an independent bilingual cohort and a separate Vietnamese confirmation set. The candidate did not pass confirmation, so the verified v1.5 policy remains active. See [results and raw judgments](docs/AI_MATCHING.md#v20-ranking-experiments), [engineering boundaries](docs/V2_ENGINEERING_REVIEW.md), and [AI-assisted development](docs/CASE_STUDY.md#ai-assisted-development).

Production runs on Vercel Hobby and Supabase Free. Visitors can browse anonymously, and the owner provides booking accounts privately to reviewers. Experts, consultations, prices, earnings and payment status are simulated. The self-service email flows were verified with local Supabase and Mailpit. Production recommendations use multilingual E5 on demand with current Supabase services and available slots. Keyword recommendations remain visible when semantic matching is unavailable. See the [production measurements and benchmark](docs/AI_MATCHING.md#v150-production-verification).

## Demo and screenshots

Open ExpertHub v1.5.0 in [Vietnamese](https://experthub-three.vercel.app) or [English](https://experthub-three.vercel.app/en). The language switch remembers your choice and keeps the current filters. Dates retain Vietnam time and prices retain VND.

Try both roles in the [browser-only portfolio simulator](https://experthub-three.vercel.app/demo). The simulator uses fictional data and clears its session on reload. Reviewers with privately issued accounts can use booking conversations, notifications and saved experts. Expert profiles link to Demo Mode when direct booking is unavailable.

The [mobile landing page](docs/screenshots/hosted-landing-360.png) and [desktop catalog](docs/screenshots/hosted-catalog-1440.png) are archived v1.0 production captures. The [v1.3 dashboard and messaging screenshots](https://github.com/DangKhoa257/experthub/actions/runs/49724749143/artifacts/16964499232) use the disposable CI stack. See the [changelog](CHANGELOG.md), [production verification](docs/PROJECT_STATUS.md#status--v150-production), and the [operations runbook](docs/RELEASE_CHECKLIST.md).

## Run locally

Use Node.js **24.24.0** from `.nvmrc` and run `npm ci` followed by `npm run dev`. Open [localhost:3000](http://localhost:3000) to browse the fixture catalog.

For the full app, start a supported container runtime and run `npx supabase@3.6.0 start`. Copy `.env.example` to `.env.local`, set the API origin and the publishable or legacy anon key printed by `npx supabase@3.6.0 status`, and keep `EXPERTHUB_SITE_URL=http://localhost:3000`. Restart Next.js. Register a fresh fictional address such as `reviewer@example.test`, choose a private test password, and open [Mailpit](http://127.0.0.1:54324) to verify it. The seed contains zero accounts. Use [secure onboarding](docs/RELEASE_CHECKLIST.md#reviewer-onboarding) for privileged flows and hosted previews.

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npm audit --audit-level=high
```

With the local database and app running at port 3000, export `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` into the test shell, place Supabase CLI 3.6.0 on `PATH`, then run `supabase test db`, `npx playwright install chromium`, and `npm run test:integration`. Tests assign temporary roles to isolated fictional accounts. CI verifies generated database types, captures representative screenshots and runs Lighthouse against production output with seeded data. See [testing and evidence](docs/TESTING.md).

## Design and operations

- [Architecture and request flow](docs/ARCHITECTURE.md)
- [Database ERD, invariants and authorization](docs/DATABASE_SCHEMA.md)
- [UI v0.3 design system](docs/DESIGN_SYSTEM.md) and [approved HTML reference](references/index.html)
- [Release checklist, environment configuration and rollback](docs/RELEASE_CHECKLIST.md)
- [Project status](docs/PROJECT_STATUS.md) and [technical decisions](docs/DECISIONS.md)

AI-assisted development used OpenAI Codex to help implement features, write tests and document the project. The project owner supplied the approved visual reference and product scope. Reported test and benchmark results come from recorded runs. AI-assisted development is distinct from the optional in-product E5 model.
