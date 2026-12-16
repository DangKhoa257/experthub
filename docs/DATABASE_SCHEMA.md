# Database contract

Migrations implement accounts, catalog, availability, bookings, reviews, versioned embeddings and dashboard operations.

## v1.3 engagement

| Record | Access and invariants |
| --- | --- |
| `booking_threads` | One row per booking on first message. Stores the expert account assigned at that point. No direct client grants. |
| `booking_messages` | Booking participants read under RLS. An expert must still own the profile and match the account captured in the thread. A replacement expert cannot read that thread. Writes and acknowledgements use RPCs. |
| `engagement_notifications` | Recipient-only RLS. Booking and review triggers and the message RPC generate events. Uniqueness on recipient, event kind, and event ID makes retries safe. |
| `favorite_experts` | Owner-only RLS, unique user/expert pair. The mutation RPC permits saving published fictional profiles and caps each account at 100 favorites. |

The send RPC derives the sender from the authenticated session. It serializes retries, enforces a 1,000-character schema limit and allows at most 12 messages per rolling minute and 120 per rolling day per sender. No anonymous access or client-side write grants, and no message attachment storage. History indexes cover booking/time, sender/time and unread messages. Notification indexes cover recipient/time and unread state. The `realtime.messages` policy grants private Broadcast reception only on the caller's own topic. Payloads contain no data or booking identifiers.

The migration starts collecting events when installed. Existing bookings appear in the inbox, with messages enabled when an eligible assigned expert exists. Historical notifications are not backfilled.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : owns
    AUTH_USERS ||--|| USER_ROLES : receives
    AUTH_USERS o|--o| EXPERTS : may_manage
    AUTH_USERS ||--o{ BOOKINGS : reserves
    AUTH_USERS ||--o{ REVIEWS : writes
    CATEGORIES ||--o{ EXPERTS : groups
    EXPERTS ||--o{ SERVICES : offers
    EXPERTS ||--o{ SLOTS : opens
    EXPERTS ||--o{ BOOKINGS : serves
    EXPERTS ||--o{ REVIEWS : receives
    EXPERTS ||--o{ EXPERT_EMBEDDINGS : has_versions
    SERVICES ||--o{ BOOKINGS : snapshotted_in
    SLOTS ||--o{ BOOKINGS : reservation_history
    BOOKINGS ||--o| REVIEWS : eligible_for
```

- The private signup trigger creates one profile and a customer role per Auth user, including existing users at migration time. Client roles have no write grant on the roles table. Trusted database operators can provision a role by updating `public.user_roles` for the exact Auth user UUID. To enable expert content writes, that user must also be assigned to the relevant `experts.owner_id` by a trusted operator. Administrators get a server-gated account area and no blanket database bypass.
- `catalog_experts` is a security-invoker view with explicitly projected columns. Public clients have column-level read access and cannot read `owner_id`. Direct expert/service/slot edits require both the expert role and ownership. Owners can edit only granted content fields. Publication, ownership, relation reassignment, removals, and privileged role changes require trusted access.
- Anonymous service and slot visibility depends on a published expert. Public availability includes only active, future, unreserved slots. Services and slots use 30 or 60 minutes. Checkout validates the service's exact duration and expert against the selected slot.
- The seed is local and repeatable: 72 fictional experts with deterministic slugs and attributes, two services each, and three slots per expert. Slot times are anchored to the Vietnam calendar date when a local seed runs so that a fresh stack always has future sample availability.
UUID PKs unless noted; timestamps timestamptz; monetary values integer VND >=0; indexes on FKs and search fields. Migrations versioned and reviewable. All exposed tables RLS enabled, policies least privilege. Use explicit public projections to avoid leaking auth IDs/contact details.

- profiles: id -> auth.users, display_name, created_at; role/customer permissions via protected role table, never user-editable metadata.
- user_roles: user_id, role (customer/expert/admin); only trusted provisioning writes. One user may own expert profile.
- categories: id, slug unique, name_vi, name_en, sort_order.
- experts: id, owner_id nullable unique for fictional unclaimed profiles, slug unique, display_name, headline, bio, experience_years, category_id, skills text[], published, is_demo. Owner can edit permitted content only; publication/moderation protected.
- services: id, expert_id, title, description, duration_minutes (30/60 initially), price_vnd, active; expert ownership enforced.
- slots: id, expert_id, starts_at, ends_at, active; ends_at > starts_at; exclusion constraint on overlapping active expert time ranges (btree_gist), or equivalent transaction-safe design. Duration must match selected service. Do not expose customer details in public availability.
- bookings: id, customer_id, expert_id, service_id, slot_id, starts_at, ends_at, price_vnd snapshot, service_title snapshot, status confirmed/cancelled/completed, payment_status simulated_paid/simulated_refunded, idempotency_key, created_at. Partial unique index on slot_id where status IN (confirmed,completed); unique customer/idempotency_key. Verify slot/service/expert match. Atomic DB RPC locks slot, checks future/active, derives price server-side, inserts; retry same request idempotently. No public direct mutation; explicit RPC authorization and state guards. If security definer used, fixed search_path, schema-qualified refs, revoke PUBLIC execute and grant only intended roles. Cancel before start, release availability; never delete historical bookings. Completed cannot cancel. Only assigned expert can complete after end. Handle concurrent cancellation/rebooking correctly.
- reviews: id, booking_id unique, customer_id, expert_id, rating 1..5, body, published; insert via validated RPC after completed booking, enforce ownership; public sees published only.
- expert_embeddings: expert_id, model_version, content_hash, vector dimension set by selected model; no private text. Read only via authorized/public-safe search function. Do not mix versions.

## RLS matrix
Anonymous: published catalog, public services, availability view, published reviews only. Customer: own profile/bookings/reviews; no cross-user access. Expert: own profile/services/slots and bookings assigned to own expert; no other customer details. Admin: server-validated limited actions; no public admin provisioning. Block direct role/status/price-snapshot modifications. Test as anon and two independent users, not only service role. Ensure views honor RLS (security_invoker or tightly scoped RPC). Use transactional operations and database constraints, not UI checks alone.

Reservation locks the customer profile for idempotency, then the slot. Cancellation takes the same slot lock before changing the booking. A partial unique slot index and exclusion constraints prevent overlapping active bookings for both participants. Slot updates cannot invalidate confirmed or completed bookings. Receipts preserve expert name, service title and VND price snapshots. Booking list grants omit customer identifiers. Public review grants omit booking and customer identifiers.

## Management

- `my_expert_id()` resolves the authenticated user's assigned record only when the protected role is expert. Expert profile, service and slot writes still use existing constrained grants and RLS. An authenticated slot edit or insertion must use future times. The existing reservation guard and exclusion constraint protect reserved slots and active overlaps.
- `admin_dashboard(expert_page, review_page)` returns aggregate demo metrics and 20 entries per moderation queue. The stable RPC projects no customer IDs, emails or booking IDs. It counts role records as users, groups bookings by the expert's category and current status, and uses Vietnam calendar boundaries for booking creation trends. Stored prices and payment status produce the paid and refunded sums.
- `admin_set_expert_publication` and `admin_set_review_publication` change only the addressed publication flag. The database checks the protected admin role on each call. Public visibility follows existing RLS. Booking and review records retain their references and snapshots. Admin still has ordinary RLS for direct table reads.

## Release guards

The booking insert guard uses the customer profile lock to enforce up to three unended confirmed bookings and twelve created bookings per rolling 24 hours. Existing idempotency keys return before any insertion. Refreshing demo availability inserts only future, nonconflicting slots on published, unassigned fictional profiles. It uses an operator-only private function, an advisory lock, and the existing slot exclusion constraint. It preserves manually disabled slots and never alters booking rows.
