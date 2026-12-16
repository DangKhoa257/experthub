# ExpertHub

ExpertHub is a Vietnamese-first, non-commercial portfolio preview with fictional experts, a searchable catalog, recommendations, simulated booking and role-specific management dashboards on local Supabase.

## Local preview

Use Node.js 24.24.0 LTS (pinned in .nvmrc) and npm. Run:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. The catalog is at `/experts`; selecting a card opens `/experts/[slug]`. `/demo` explains the current booking limitation.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run format:check
```

Without Supabase settings, the public preview uses the original 12 fictional fixtures. With Supabase, open a fictional expert, select a service and a time in GMT+7, then sign in to confirm the simulated checkout. `/bookings` shows the receipt and appointment history. Customers can cancel before the start and review once after the assigned expert marks an ended appointment complete.

## Local Supabase and accounts

1. Start Docker or Podman, then run `npx supabase@3.6.0 start`. This applies the local migrations and seed.
2. Copy `.env.example` to `.env.local`. Use the API URL and the publishable or anon key from `npx supabase@3.6.0 status`. Keep `EXPERTHUB_SITE_URL=http://localhost:3000`. Credentials with elevated database access have no place in app configuration.
3. Run `npm run dev` and open `http://localhost:3000/auth/register`. Use an address at `example.test` and open the local mail UI at `http://127.0.0.1:54324` to verify it or recover a password. The checked-in confirmation and recovery templates contain the OTP hash and a redirect to the app confirmation page.
4. To regenerate fictional seed SQL, run `npm run db:seed:generate`. A fresh isolated stack loads the regenerated seed.

Set the same email templates and explicitly allow the application’s `/auth/confirm` URL in any future hosted Supabase project. Use an HTTPS application origin outside local development.

### Management dashboards

- Customers use `/account` for settings and the next booking, then `/bookings` for all appointment statuses and eligible cancellation or review actions.
- A trusted local database operator may grant `expert` or `admin` in `public.user_roles` to an existing verified account. Expert accounts must be linked to a fictional profile through `experts.owner_id`. See the [database contract](docs/DATABASE_SCHEMA.md) for the ownership and moderation rules. Always use exact Auth UUIDs from your local instance.
- `/account/expert` manages profile content, services, future Vietnam-time slots and assigned appointments. `/account/admin` shows demo-only aggregates and supports hiding/restoring public profile and review content. Registration always starts with a customer role. CI creates disposable privileged fixtures for browser checks.

### Integration checks

```bash
npx supabase@3.6.0 test db
npx playwright install chromium
npm run test:auth
npm run test:integration
```

Keep the app running on localhost:3000 and export the same two `NEXT_PUBLIC_SUPABASE_*` settings into the test shell. The full integration suite requires Supabase CLI 3.6.0 on PATH and a disposable local stack. The booking browser test uses the local CLI to provision an expert and an ended appointment. CI applies migrations and executes the SQL and browser/API suites on a fresh runner. To regenerate database types, run `supabase gen types typescript --schema public > src/lib/supabase/database.types.ts` and format the result with Prettier.

## Project structure

- `src/app`: App Router pages and global styles
- `src/components`: reusable navigation, search, card and footer components
- `src/lib`: typed fictional fixtures and catalog filtering
- `tests`: filter behavior tests
- `references/index.html`: original supplied visual reference
- `docs`: product specifications, roadmap, decisions and status

All people, prices, and services in this preview are fictional.

## Matching

Homepage search opens recommendations ranked by keywords by default. Pick budget, category, duration and an availability horizon in the catalog to constrain the five results. Without a database, open ordinary catalog search to browse the demo fixtures. For optional loopback E5/pgvector setup, the labeled Vietnamese benchmark and raw results, see [AI matching](docs/AI_MATCHING.md).
