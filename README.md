# Mission Control

Mission Control is a responsive focus desk for tasks, daily planning, communication suggestions, structured notes, research, and approved business metrics.

## Local Development

Requirements:

- Node.js 22
- A Supabase project with Google authentication enabled

Setup:

```bash
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```

Use the Supavisor transaction-pooler URL for `DATABASE_URL` and a direct or
session-pooler URL for `MIGRATION_DATABASE_URL`. Configure the Supabase project
URL and publishable key using an ignored `.env.local` based on `.env.example`.
The Next.js, Drizzle, and seed commands all load this file. To load demo records,
first create or sign in an Auth user, set the `SEED_USER_*` variables to that
user, then run `npm run db:seed`.

The application is available at `http://localhost:3000` by default.

## Commands

| Command                | Purpose                                          |
| ---------------------- | ------------------------------------------------ |
| `npm run dev`          | Start the Next.js development server             |
| `npm run typecheck`    | Check TypeScript without emitting files          |
| `npm run lint`         | Run ESLint with zero warnings allowed            |
| `npm test`             | Run the Vitest suite once                        |
| `npm run format:check` | Verify Prettier formatting                       |
| `npm run build`        | Create a production build                        |
| `npm run check`        | Run the complete local CI sequence               |
| `npm run db:generate`  | Generate a Drizzle SQL migration from the schema |
| `npm run db:migrate`   | Apply pending migrations                         |
| `npm run db:seed`      | Seed data for an existing Supabase Auth user     |

## Project Structure

- `src/app/(public)` contains routes that do not require a session.
- `src/app/(authenticated)` contains the member product experience.
- `src/app/(admin)` contains administrator surfaces.
- `src/db` owns the PostgreSQL schema, lazy client initialization, and seed workflow.
- `src/components/ui` contains shadcn/ui primitives owned by this repository.
- `docs/architecture-decisions.md` records foundation decisions and boundaries.

## Conventions

- Server Components are the default; add client boundaries only around interactive behavior.
- Validate authorization in server-side services for every protected query and mutation.
- Keep database and provider clients behind lazy getter functions so builds do not require runtime secrets.
- Store immutable `ownerId` values on user-owned records and scope database access by that value.
- Generate migrations from `src/db/schema.ts`; do not edit an applied migration.
- Prefix every project-owned PostgreSQL table and function with `td_`.
- Use design tokens from `globals.css` instead of one-off colors in shared components.
- Add focused tests alongside behavior and broaden coverage for shared authorization or mutation paths.
