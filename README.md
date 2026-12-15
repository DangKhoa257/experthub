# ExpertHub

ExpertHub is a Vietnamese-first, non-commercial portfolio preview for discovering fictional experts. This first milestone includes a responsive landing page, searchable catalog, and profile previews. It does not connect to a database, offer real bookings, or accept payments.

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

The local preview needs no environment variables. `.env.example` lists public Supabase variable names reserved for a later milestone. Do not add real credentials to the repository.

## Project structure

- `src/app`: App Router pages and global styles
- `src/components`: reusable navigation, search, card and footer components
- `src/lib`: typed fictional fixtures and catalog filtering
- `tests`: filter behavior tests
- `references/index.html`: original supplied visual reference
- `docs`: product specifications, roadmap, decisions and status

All people, prices, and services in this preview are fictional. Search is lexical; semantic matching is not implemented.
