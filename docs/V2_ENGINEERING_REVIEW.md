# v2.0 engineering review

| Area | Boundary reviewed | Verification |
| --- | --- | --- |
| Account and administration | The server checks Supabase Auth and the protected role table. Customer signup remains reviewer-only in hosted production. No privileged role is carried through editable profile metadata. | Disposable authorization, management and mail tests. |
| Catalog and booking | Public reads use projected catalog and available-slot views. Reservations derive price and duration in a locked PostgreSQL transaction. Booking, completion, cancellation and review stay on their current RPCs. | pgTAP and independent browser sessions against the disposable database. |
| Messaging and favorites | Invalidation broadcasts are private and carry no message bodies. The token endpoint checks origin and Auth identity. The tables and mutations check participant or owner scope. | Existing engagement integration, RLS suite and connection retry flow. |
| Demo workspace | Fictional records and updates live in component state. Only the customer and expert demo roles are offered. Closing or reloading the document clears the session. No Supabase client, shared reviewer credential, real payment field or mutation endpoint is used by the component. | English and Vietnamese browser lifecycle tests, including offline actions. |
| Matching | The route limits body/query size, request volume per instance and inference concurrency. Canonical public content hashes guard the vector index. Catalog eligibility stays ahead of ranking. | Pinned native E5, lexical fallback, and independent benchmark in matching CI. |
| Web presentation | Public routes retain language URLs and metadata. Account routes keep noindex. Shared styles use the approved identity and honor reduced motion. | Responsive, axe and Lighthouse checks, plus fixture-only Vercel Preview. |

The diff introduces no migration, new provider or npm dependency. The reviewer-only production workspace and its Supabase data are unchanged. The audit reviewed the relevant authorization and request paths and used the existing test evidence. Deployment-specific traffic behavior, public email delivery and a formal third-party security review are outside this milestone. Per-instance API limits cap a single process and do not constitute a distributed quota.
