# Lab 5 AI Collaboration Log

Date: December 12, 2026

## ChatGPT

Tasks requested (summarized):
- Design the five-table relational database and constraints.
- Create default-deny RLS and ownership policies.
- Develop authorization tests for anonymous, owner,
  unrelated authenticated and service roles.
- Implement database-backed GET and authenticated POST.
- Diagnose authentication, dependency and build errors.

Accepted:
- Foreign keys, explicit grants, RLS and fictional seed data.
- Separate development database.
- Server-side token verification and AJV validation.
- Explicit response columns and structured JSON requests.
- Loading, empty and error UI states.

Rejected or revised:
- Elevated service credentials in the application.
- Incompatible Next.js force-dynamic route configuration.
- Initial AJV generic typing that failed compilation.

Verification:
Executed migration and seed, SQL role tests, HTTP route
tests, ESLint and the production build. Corrected an invalid
publishable key and upgraded Next.js to 16.5.1.

Limitations:
Authenticated HTTP tests have not been completed.
Gemini and AI Studio reviews have not yet been recorded.

## Gemini via Google AI Studio

Prompt:
Review this CIS 3610 Lab 5 PostgreSQL database design.
Propose DDL improvements and audit RLS policies, foreign keys,
ownership checks, privilege escalation, and unauthorized
reads and writes. Recommend fixes and verification tests.

Accepted and implemented:
- Database-level property and sponsor input constraints.
- Column-level UPDATE privileges.
- Restricted anonymous access to owner identifiers.
- Draft-only owner update policies.

Revised or deferred:
- Used column permissions instead of public views.
- Deferred audit timestamps, additional indexes,
  inquiry access expansion and delete-policy changes.

Verification:
The follow-up security migration executed successfully.
Post-migration HTTP results are recorded separately.
