# Lab 5 - Database Persistence and Security

Student: Ihsan Meah
Course: CIS 3610
Team: E Echo
Branch: feature/database
Completed individually under updated instructor guidance.

## Database architecture

Supabase PostgreSQL using a separate development project.
All seed records are fictional.

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : has
    AUTH_USERS ||--o{ PROPERTIES : owns
    AUTH_USERS ||--o{ SPONSORS : owns
    AUTH_USERS ||--o{ INQUIRIES : submits
    PROPERTIES ||--o{ INQUIRIES : receives
    PROPERTIES ||--o{ PROPERTY_SPONSORS : has
    SPONSORS ||--o{ PROPERTY_SPONSORS : supports

    PROFILES {
        uuid id PK
        text display_name
        timestamptz created_at
    }
    PROPERTIES {
        uuid id PK
        uuid owner_id FK
        text title
        text description
        text city
        numeric rent
        text status
    }
    SPONSORS {
        uuid id PK
        uuid owner_id FK
        text name
        text description
        text status
    }
    PROPERTY_SPONSORS {
        uuid property_id PK,FK
        uuid sponsor_id PK,FK
    }
    INQUIRIES {
        uuid id PK
        uuid property_id FK
        uuid user_id FK
        text message
    }
```

## Reproduction

1. Create a separate Supabase development project.
2. Execute the versioned SQL migration in supabase/migrations.
3. Create confirmed fictional authentication users:
   lab5-owner@example.com and lab5-other@example.com.
4. Execute supabase/seed.sql.
5. Copy .env.example to .env.local and configure the project
   URL and publishable key locally.
6. Run npm ci, npm run lint, npm run build and npm run start.

The migration and seed were applied successfully to the
development project. A second clean-project replay was not
performed.

## Security architecture

- RLS enabled on all five application tables.
- Explicit grants and default-deny policy behavior.
- Anonymous users can read approved properties and active sponsors.
- Authenticated owners can manage eligible records they own.
- Owners cannot approve their own listings.
- Unrelated users cannot read or modify another owner's drafts.
- Profiles and inquiries are restricted to their corresponding users.
- Sponsor relationships require public eligibility.
- Service role is privileged and bypasses RLS.
- Administrative changes are performed through trusted database access.
- No elevated service-role key is used by the application.
- Environment values remain in ignored local configuration.

Exact policies and constraints are defined in the SQL migration.

## Application endpoints

GET /api/properties

Returns approved listings using explicitly selected columns.

POST /api/properties

Requires a bearer token verified through Supabase Auth.
AJV validates the input and rejects unexpected fields.
The server derives ownership from the authenticated user
and assigns draft status. Structured JSON is sent to PostgREST;
user input is not interpolated into SQL.

The interface includes loading, empty, error and successful
listing states, plus a labeled search input.

## Verification on December 12, 2026

| Test | Observed result |
|---|---|
| RLS enabled on five tables | PASS |
| Anonymous approved listing read | PASS |
| Anonymous draft read denied | PASS |
| Anonymous insert denied | PASS |
| Owner reads own draft | PASS |
| Owner updates own draft | PASS |
| Owner self-approval denied | PASS |
| Other user draft read denied | PASS |
| Other user draft update denied | Zero rows affected |
| Service role approval | PASS, rolled back |
| Public application GET | HTTP 200 |
| Missing authorization on POST | HTTP 401 |
| Invalid POST payload | HTTP 400 |
| ESLint | PASS |
| TypeScript and production build | PASS |
| Production dependency audit | 0 vulnerabilities |

The SQL authorization tests simulated database roles and JWT
subject claims. The public HTTP connection was also verified.
Full authenticated HTTP testing and successful application
POST execution remain outstanding.

The dependency installation reported development-inclusive
audit findings. The subsequent production-only audit found
zero vulnerabilities; this does not establish that all
development dependencies are vulnerability-free.

## Evidence

See route-test-results.txt for actual HTTP responses.
The local UI displayed Maple Court Apartments at $1,800/month.
Oak Street Draft was not publicly displayed.

## Security hardening

Apply both migrations in chronological order. The second migration incorporates selected Gemini security recommendations. See ai-log.md and hardening-test-results.txt.
