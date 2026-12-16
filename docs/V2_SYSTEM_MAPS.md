# ExpertHub system maps

## Request and data boundaries

```mermaid
flowchart LR
  Visitor["Anonymous visitor or reviewer"] --> App["Next.js App Router · VI / EN"]
  App --> Demo["Demo workspace · browser state"]
  App --> Public["Published catalog and availability"]
  App --> Reviewer["Server-authorized account routes"]
  App --> Match["Matching API · bounded E5 CPU"]
  Match --> Index["Versioned fictional profile vectors"]
  Match --> Public
  Reviewer --> Auth["Supabase Auth"]
  Reviewer --> Postgres["PostgreSQL · RLS and atomic RPCs"]
  Public --> Postgres
  Postgres --> Broadcast["Private Realtime invalidation"]
  Broadcast --> Reviewer
```

Demo updates stay in the tab. The managed booking path validates a server-derived price and locks the slot in PostgreSQL. Realtime invalidates views under the existing session and row-level policies. The matching API works with public profile, service and slot data.

## Managed records

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : owns
  AUTH_USERS ||--|| USER_ROLES : receives
  AUTH_USERS o|--o| EXPERTS : manages
  AUTH_USERS ||--o{ BOOKINGS : reserves
  CATEGORIES ||--o{ EXPERTS : groups
  EXPERTS ||--o{ SERVICES : offers
  EXPERTS ||--o{ SLOTS : publishes
  EXPERTS ||--o{ BOOKINGS : fulfills
  EXPERTS ||--o{ EXPERT_EMBEDDINGS : encodes
  SERVICES ||--o{ BOOKINGS : snapshots
  SLOTS ||--o{ BOOKINGS : allocates
  BOOKINGS ||--o| REVIEWS : permits
  BOOKINGS ||--o| BOOKING_THREADS : opens
  BOOKING_THREADS ||--o{ BOOKING_MESSAGES : contains
  BOOKINGS ||--o{ ENGAGEMENT_NOTIFICATIONS : generates
  AUTH_USERS ||--o{ ENGAGEMENT_NOTIFICATIONS : receives
  AUTH_USERS ||--o{ FAVORITE_EXPERTS : saves
  EXPERTS ||--o{ FAVORITE_EXPERTS : appears_in
```

The hosted E5 route uses a static bilingual index of fictional profiles and checks content fingerprints. The local pgvector path remains available for experiments. [Architecture](ARCHITECTURE.md) · [Complete database contract](DATABASE_SCHEMA.md)
