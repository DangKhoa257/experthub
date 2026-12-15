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
