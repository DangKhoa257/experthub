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
