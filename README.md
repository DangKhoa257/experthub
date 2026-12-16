# ExpertHub

ExpertHub is a Vietnamese-first portfolio project that demonstrates how visitors can find a fictional expert and book a simulated consultation. It uses Next.js App Router, TypeScript and Supabase with a responsive interface, an original SVG identity and Vietnamese Inter typography.

| Experience | What is implemented |
| --- | --- |
| Visitor | Six categories, 72 fictional profiles on Supabase, URL-backed catalog filters, public availability and up to five recommendations supported by profile and service facts. The disconnected preview includes 12 profiles. |
| Customer | Email verification, password recovery, account settings, Vietnam-time booking, simulated checkout, receipts, cancellation, and one review per completed appointment. |
| Expert | Assigned appointments, eligible completion, profile and expertise editing, services, time slots, and simulated earnings. |
| Administrator | Protected aggregate charts and moderation of expert and review publication. Privileged accounts are provisioned privately by a database operator. |

Production runs on Vercel Hobby and Supabase Free. Visitors can browse anonymously, and the owner provides booking accounts privately to reviewers. Experts, consultations, prices, earnings and payment status are simulated. The self-service email flows were verified with local Supabase and Mailpit. Production recommendations use multilingual E5 on demand with current Supabase services and available slots. Keyword recommendations remain visible when semantic matching is unavailable. See the [production measurements and benchmark](docs/AI_MATCHING.md#v140-production-verification).

## Demo and screenshots

The v1.5 branch adds English alongside Vietnamese. Existing URLs serve Vietnamese and their `/en` equivalents serve English. The language switch remembers your choice and keeps the current filters. Dates retain Vietnam time, and prices retain VND. The protected [v1.5 review build](https://experthub-oo6yxok8y-khoa-nox.vercel.app/en) uses fictional fixtures. See [release evidence](docs/PROJECT_STATUS.md#status--v15-review) and [matching measurements](docs/AI_MATCHING.md).

Open [ExpertHub v1.4.0](https://experthub-three.vercel.app) or try both roles in the [browser-only portfolio simulator](https://experthub-three.vercel.app/demo). The simulator uses fictional data and clears its session on reload. Reviewers with privately issued accounts can use booking conversations, notifications and saved experts. Expert profiles link to Demo Mode when direct booking is unavailable.

The [mobile landing page](docs/screenshots/hosted-landing-360.png) and [desktop catalog](docs/screenshots/hosted-catalog-1440.png) are archived v1.0 production captures. The [v1.3 dashboard and messaging screenshots](https://github.com/DangKhoa257/experthub/actions/runs/49724749143/artifacts/16964499232) use the disposable CI stack. See the [changelog](CHANGELOG.md), [production verification](docs/PROJECT_STATUS.md#status--v140-production), and the [operations runbook](docs/RELEASE_CHECKLIST.md).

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
