# Foundation Architecture Decisions

## Application

- **Framework:** Next.js 16 App Router with React 19 and strict TypeScript.
- **UI:** Tailwind CSS 4, repository-owned shadcn/ui components, Radix primitives, and Lucide icons.
- **Routing:** One root layout with `(public)`, `(authenticated)`, and `(admin)` route groups. Authentication and role checks will be enforced at layouts and server-side service boundaries in M1.
- **Deployment:** Vercel using the framework preset. Runtime services must initialize lazily so production builds do not require database or provider connections.

## Data

- **Primary store:** Supabase Postgres. Runtime application queries use the Supavisor transaction pooler; Drizzle migrations use a direct or session-pooler connection.
- **ORM:** Drizzle ORM with Drizzle Kit migrations. It keeps schema ownership in TypeScript while producing reviewable SQL migrations.
- **Database naming:** Every Mission Control PostgreSQL table and database function uses the `td_` prefix. A schema test enforces table naming; database functions must be reviewed for the same convention when introduced.
- **Tenancy:** User-owned private records carry an immutable `ownerId`. Memberships attach users to a shared organization key for role-controlled metrics and future organization-wide operations.
- **Deletion:** Private child records cascade from users. Tasks restrict space deletion and detach from deleted projects to preserve user work.
- **Row security:** Supabase Row Level Security isolates user-owned rows, exposes shared metric snapshots through organization membership, and restricts operational records to admins. Trusted server queries still enforce ownership explicitly.
- **Seeds:** Conflict-safe inserts make the demo seed repeatable. The seed user ID must identify an existing Supabase Auth user because `td_users.id` references `auth.users.id`.

## Authentication

- **Identity:** Google OAuth through Supabase Auth, using `@supabase/ssr` for cookie-backed Next.js sessions.
- **Session handling:** Next.js Proxy refreshes auth cookies. Protected layouts validate signed claims and resolve the Auth user on the server before bootstrapping the application profile and default spaces.
- **Authorization:** Every protected read and write must validate the server session and owner or membership role. Route protection alone is not considered sufficient.
- **Access policy:** The schema supports domain or user allowlisting, but the final sign-in restriction remains a product decision.

## Operations

- **Environment validation:** Server-only requirements are parsed at point of use with Zod. This keeps static builds independent from runtime secrets.
- **Quality gate:** Typecheck, lint, Vitest, Prettier verification, and production build run locally and in GitHub Actions.
- **Sensitive data:** Logs store stable references and sanitized error metadata, never credentials, raw SQL, or unrelated personal content.
- **Edge Functions:** Core CRUD and authentication stay in Next.js and Postgres. Supabase Edge Functions are reserved for externally invoked or long-running integration boundaries such as communication ingestion, LLM processing, and morning brief generation. Recurrence generation belongs in an idempotent `td_` Postgres function scheduled with Supabase Cron.
