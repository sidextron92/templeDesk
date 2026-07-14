# Mission Control Roadmap

**Source:** `mission-control-prd.md` v0.2, dated 14 July 2026  
**Roadmap status:** In progress - M1 through M3 complete; M4 underway  
**Product target:** Vercel-hosted responsive web app and mobile PWA

## 1. Roadmap Intent

This roadmap converts the PRD into a build sequence for Mission Control. It prioritizes the first usable release around the workflows the PRD identifies as most important:

- Capturing and moving tasks quickly.
- Composing a useful Daily Command Center.
- Reviewing, approving, editing, rejecting, and snoozing task suggestions.
- Preserving a secure multi-user foundation before connecting AI and analytics integrations.

The first release should include Phase 1 and Phase 2 from the PRD, with seeded suggestions and seeded business metrics to validate the full interaction model before external Gmail, Slack, LLM, and MySQL integrations are connected.

## 2. Working Assumptions

These assumptions let development start while remaining product decisions are resolved:

- The application will use Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Radix primitives, Lucide icons, and Vercel hosting.
- PostgreSQL will hold Mission Control application data.
- Supabase Postgres is the primary store, with Drizzle owning typed schema and migrations.
- Google OAuth will be required for every nonpublic route.
- The initial tenant model will support a shared organization plus user-owned private records, because the PRD requires shared business metrics with role-controlled access.
- Phase 1 and Phase 2 will use seeded communication suggestions and seeded business metrics.
- External LLM extraction, external communication-summary ingestion, and read-only MySQL analytics will be integrated after the core task and Command Center workflows are proven.
- The UI will follow the Focus Desk direction: calm, information-dense, responsive, opaque surfaces, restrained motion, and no decorative dashboard chrome.

## 3. Clarifications To Resolve

These do not block Phase 1 and Phase 2, but they should be answered before integration-heavy work begins:

1. What are the first five Business Pulse questions and metrics?
2. What exact normalized schema will the Gmail and Slack summary scripts write?
3. Should sign-in be limited by allowlisted users, company domain, or open Google accounts?
4. Is the tenancy model one shared organization with private user records, or independent personal accounts with selectively shared metrics?
5. Which external LLM provider and model policy should be used for structured extraction and daily planning?
6. What retention periods should apply to communication summaries, AI inputs, AI outputs, and operational logs?
7. Should users receive notifications when morning briefings are ready or scheduled reports fail? If yes, which channels are in scope for MVP?

## 4. Milestone Overview

| Milestone                         | Outcome                                                                                                        | Dependency |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------- |
| M0: Project Foundation            | A deployable app shell with conventions, CI checks, design tokens, and data/auth decisions captured            | None       |
| M1: Focus Desk Shell              | Authenticated users land on a responsive seeded Daily Command Center                                           | M0         |
| M2: Core Task System              | Users can manage Work and Personal tasks, projects, Kanban lanes, details, checklists, recurrence, and Today   | M1         |
| M3: Suggestion Review Prototype   | Seeded suggestions support accept, edit and accept, reject, snooze, undo, and source context                   | M2         |
| M4: Communication + AI Pipeline   | Stored Gmail and Slack summaries become deduplicated structured suggestions through server-side LLM processing | M3         |
| M5: Logbook + Research Vault      | Users can keep structured notes, research evidence, findings, decisions, links, and task conversions           | M2         |
| M6: Business Pulse                | Approved metrics are refreshed, cached, viewed, filtered, and summarized safely                                | M1         |
| M7: Admin + Operational Hardening | Admins can monitor jobs, AI runs, data sources, users, roles, retention, and failures                          | M4, M6     |
| M8: MVP Stabilization             | MVP acceptance criteria pass across desktop and mobile with performance, security, and regression coverage     | M5, M7     |

## 5. Detailed Delivery Plan

### M0: Project Foundation

**Goal:** Establish the technical base so product work can proceed without rework.

**Scope:**

- [x] Create the Next.js App Router project with TypeScript.
- [x] Add Tailwind CSS, shadcn/ui, Radix primitives, Lucide icons, and base linting/formatting.
- [x] Define app route groups for public, authenticated, and admin areas.
- [x] Choose and configure PostgreSQL plus ORM.
- [x] Add migration workflow and seed-data workflow.
- [x] Define initial entities for users, memberships, spaces, projects, tasks, suggestions, job runs, AI runs, and metric snapshots.
- [x] Add environment variable validation.
- [x] Add baseline CI commands for typecheck, lint, tests, and build.
- [x] Add deployment-ready Vercel configuration.

**Exit criteria:**

- [x] The app builds locally.
- [ ] The app builds on Vercel.
- [x] Database migrations apply cleanly to the provisioned Supabase project.
- [ ] The database seed completes for an existing Supabase Auth user.
- [x] Core coding conventions are documented.
- [x] Auth, data, and deployment decisions are captured.

### M1: Focus Desk Shell

**Goal:** Deliver the first authenticated experience with the intended navigation and visual language.

**Scope:**

- [x] Implement Google OAuth and protected route handling, verified against Supabase Auth.
- [x] Create and remotely verify default Work and Personal spaces for new users.
- [x] Implement desktop navigation: Command Center, Work, Personal, Logbook, Research Vault, Business Pulse, Settings.
- [x] Implement mobile navigation: Home, Tasks, Capture, Pulse, More.
- [x] Build the Daily Command Center layout:
  - [x] Today header.
  - [x] Focus Three.
  - [x] Suggested Actions.
  - [x] Today Queue.
  - [x] Space Pulse.
- [x] Add seeded realistic tasks, suggestions, briefings, and space pulse data.
- [x] Add Focus Desk design tokens, status colors, space markers, typography, panel styles, and responsive breakpoints.
- [x] Add shared motion tokens and `prefers-reduced-motion` behavior.

**Exit criteria:**

- [x] A signed-in user lands on the Command Center by default.
- [x] Desktop and phone layouts are usable.
- [x] Seeded data communicates the intended product experience.
- [x] Navigation and primary panels remain stable across loading and empty states.

### M2: Core Task System

**Goal:** Make Mission Control useful for daily task management before live integrations exist.

**Scope:**

- [x] Implement title-only task creation from the Work board with authenticated PostgreSQL persistence.
- [x] Extend title-only task creation to the Personal board.
- [x] Implement task detail editing for title, status, priority, tags, description, due date, space, project, and creation source.
- [x] Implement distinct Work and Personal boards with nested projects.
- [x] Implement project creation within Work and Personal spaces.
- [x] Implement project rename, archive, and move between spaces.
- [x] Implement Kanban lanes: Inbox, Next, In Progress, Waiting, Done.
- [x] Add lane drag-and-drop with `dnd-kit`, optimistic PostgreSQL persistence, and rollback.
- [x] Add project, priority, tag, and text filtering.
- [x] Add status, due-date, and owner filtering.
- [x] Add ordered checklist items with completion tracking.
- [x] Record user task creation, status, and detail changes in task activity history.
- [x] Surface recent task activity history in the task detail view.
- [x] Implement recurring rules for daily, weekday, weekly, monthly, and simple custom intervals.
- [x] Add idempotent recurring task instance generation.
- [x] Implement Today composition from Focus Three, overdue tasks, due-today tasks, recurring tasks, and labeled recommendations.
- [x] Add mobile status menu alternative to drag-and-drop.

**Exit criteria:**

- [x] A user can create, edit, move, complete, and filter tasks.
- [x] Work and Personal spaces remain distinct.
- [x] Projects are nested inside spaces.
- [x] Recurring personal tasks generate safely and idempotently.
- [ ] A board with 100 tasks remains responsive on supported desktop and mobile browsers.

### M3: Suggestion Review Prototype

**Goal:** Prove the communication-to-task review workflow with seeded data before AI extraction is connected.

**Scope:**

- [x] Build the task suggestion review queue.
- [x] Store suggestion source, proposed fields, reason, confidence score, state, and audit metadata.
- [x] Support Accept, Edit and accept, Reject, Snooze, Open source, and Undo.
- [x] Ensure accepted suggestions create tasks exactly once.
- [x] Ensure rejected suggestions leave the active queue but retain minimal audit records.
- [x] Add optimistic UI with rollback.
- [x] Add side sheet or bottom sheet suggestion editor.
- [x] Add source-context view for stored summary content.
- [x] Add stable extraction fingerprint field and duplicate-state placeholders for future AI integration.

**Exit criteria:**

- [x] Users can review seeded suggestions end to end.
- [x] Accepted suggestions become tasks and retain source references.
- [x] Reject, snooze, and undo behave predictably.
- [x] The UI clearly explains why each suggestion exists.

### M4: Communication + AI Pipeline

**Goal:** Connect stored Gmail and Slack summaries to structured, deduplicated task suggestions.

**Scope:**

- [x] Finalize the normalized summary-record contract for external Gmail and Slack scripts.
- [x] Add ingestion tables and validation for `communication_summaries`.
- [ ] Implement scheduled processing through Vercel Cron endpoints.
- [ ] Add server-side LLM provider abstraction.
- [ ] Add schema-constrained structured outputs for task proposals.
- [ ] Validate LLM outputs against application rules before display.
- [ ] Store AI run metadata: provider, model, prompt version, input references, latency, token usage, validation status, and cost.
- [ ] Implement deduplication using source identifiers, fingerprints, similarity checks, active suggestions, recent tasks, and decision history.
- [ ] Implement morning planning draft generation.
- [ ] Add failure behavior for delayed processing and stale briefing timestamps.

**Exit criteria:**

- [ ] New summary records can produce validated task suggestions.
- [ ] LLM failures do not block task management or Business Pulse.
- [ ] Duplicate and previously rejected suggestions do not reappear unless materially new source information exists.
- [ ] Morning planning drafts are generated asynchronously and are editable before approval.

### M5: Logbook + Research Vault

**Goal:** Add structured writing and durable research without disrupting task workflows.

**Scope:**

- Implement Logbook entry templates:
  - Daily reflection.
  - Meeting notes.
  - Decision record.
  - Weekly review.
  - Blank entry.
- Add autosave, title, date, template, tags, visibility, search, and chronological browsing.
- Add links from Logbook entries to tasks, projects, research items, and metrics.
- Add create-task-from-selected-text flow.
- Implement Research Vault problem statements with category and status.
- Support research items for URLs, files, notes, quotations, datasets, references, evidence, analysis, findings, open questions, and decisions.
- Add filters for category, project, tag, lifecycle stage, and owner.
- Add convert-finding-to-task flow.

**Exit criteria:**

- Users can create and search all five Logbook templates.
- Users can create research problems and save evidence and findings.
- Findings and selected Logbook text can become linked tasks.

### M6: Business Pulse

**Goal:** Provide safe, fast, curated business metrics from approved sources.

**Scope:**

- Define first five Business Pulse questions and metrics.
- Define metric metadata, definitions, dimensions, comparison periods, and access policy.
- Implement metric snapshot cache in PostgreSQL.
- Implement read-only MySQL analytics gateway using approved parameterized server-owned queries.
- Add query timeouts, row limits, concurrency limits, and error handling.
- Build Business Pulse overview with current value, comparison, trend, filters, and refresh timestamp.
- Build metric detail views with trend charts and definition notes.
- Add scheduled metric refresh and scheduled business report summaries.
- Clearly separate measured values from optional AI-generated commentary.

**Exit criteria:**

- Authorized users can view approved metrics only.
- Dashboards are served from cached snapshots where possible.
- MySQL credentials and raw SQL never reach the browser or LLM.
- Metric source and refresh timestamps are visible.

### M7: Admin + Operational Hardening

**Goal:** Give admins visibility and control over users, schedules, integrations, AI, and failures.

**Scope:**

- Add Admin role enforcement.
- Add user and role management basics.
- Add Settings sections for profile, notification preferences, integration status, AI preferences, data-source health, schedules, and admin controls.
- Add scheduled job definitions and run history.
- Show last success, next run, duration, and failure reason.
- Add AI run logs with prompt version, model, status, and validation result.
- Add retention controls for summaries, AI runs, and operational logs.
- Add cost and rate limits for AI processing.
- Add operational alerts or admin-visible failure states.

**Exit criteria:**

- Admins can inspect job, source, and AI-processing health.
- Users cannot access admin-only data or controls.
- Failures are visible without exposing sensitive payloads.

### M8: MVP Stabilization

**Goal:** Complete the MVP acceptance criteria with test coverage, security review, and performance tuning.

**Scope:**

- Add authorization tests for every tenant-scoped read and write.
- Add role tests for Business Pulse and admin controls.
- Add mutation tests for task creation, movement, recurring generation, suggestion approval, suggestion rejection, and deduplication.
- Add UI regression checks for desktop and mobile primary flows.
- Verify reduced-motion behavior.
- Verify offline capture behavior for the PWA.
- Tune Command Center LCP, warm navigation, task mutation latency, board drag performance, and chart loading.
- Add seed/demo data for evaluation environments.
- Prepare release checklist and rollback notes.

**Exit criteria:**

- All MVP acceptance criteria from the PRD are demonstrably covered.
- Core views work comfortably at desktop and phone widths.
- A 100-task board remains responsive.
- Security-sensitive data paths have tests.
- Deployment and rollback procedures are documented.

## 6. Suggested Build Order

1. Scaffold the app, database, design system, auth, and deployment pipeline.
2. Build the Command Center shell with seeded data.
3. Build core task CRUD, spaces, projects, Kanban, checklists, and recurrence.
4. Build seeded suggestion review and approval.
5. Add Logbook and Research Vault basics.
6. Connect communication summaries and LLM extraction.
7. Connect Business Pulse metrics and MySQL snapshot refresh.
8. Add admin health, retention, and operational controls.
9. Stabilize for MVP acceptance.

This order deliberately validates the product's daily interaction loop before adding the more failure-prone integration layers.

## 7. Data Model Implementation Order

### Foundation

- `users`
- `memberships`
- `spaces`
- `projects`

### Tasks

- `tasks`
- `task_checklist_items`
- `task_events`
- `recurrence_rules`

### Suggestions and Planning

- `communication_summaries`
- `task_suggestions`
- `daily_briefings`
- `ai_runs`

### Writing and Research

- `logbook_entries`
- `problem_statements`
- `research_items`

### Metrics and Operations

- `metric_definitions`
- `metric_snapshots`
- `scheduled_jobs`
- `job_runs`

## 8. Cross-Cutting Requirements

These requirements must be designed into every milestone rather than deferred:

- Server-side authorization for every protected read and write.
- Immutable user or tenant identifiers on all user-owned records.
- Optimistic UI with rollback for common task and suggestion mutations.
- Idempotent scheduled jobs.
- Structured operational logging without secrets or unnecessary raw personal data.
- Strict schema validation for all LLM outputs.
- No browser or LLM access to MySQL credentials, raw SQL, or mutation endpoints.
- Stable loading skeletons and dimensions to avoid layout shifts.
- Motion based on transform and opacity, with reduced-motion support.
- Route-level lazy loading for rich editors, charts, and heavy research previews.
- Prefix every project-owned PostgreSQL table and database function with `td_`.

## 9. Testing Strategy

### Unit and Integration Tests

- Data ownership and role enforcement.
- Task service behavior.
- Recurring task generation idempotency.
- Suggestion acceptance, rejection, snooze, undo, and duplicate prevention.
- LLM output validation and failure handling.
- Metric query allowlist and snapshot refresh behavior.

### End-to-End Tests

- Google-authenticated happy path using a test auth strategy or mocked session.
- Command Center loads as default route.
- Create a task from Quick Capture.
- Move a task across Kanban lanes.
- Create and complete checklist items.
- Accept, edit and accept, reject, snooze, and undo suggestions.
- Create Logbook entries and convert selected text to a task.
- Create research findings and convert a finding to a task.
- View authorized Business Pulse metrics.

### Performance and Accessibility Checks

- Command Center LCP target below 2.5 seconds at p75 on supported mobile connections.
- Common task interactions respond visibly within 100ms.
- Kanban drag remains smooth with 100 visible tasks.
- Keyboard and screen-reader flows for task capture, task details, suggestions, and navigation.
- Reduced-motion mode remains coherent.

## 10. Key Risks

| Risk                                      | Roadmap Response                                                                                     |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Core app becomes blocked by integrations  | Build seeded Command Center, tasks, and suggestions first                                            |
| Multi-user data leakage                   | Implement tenant-scoped data access and tests from M0 onward                                         |
| Suggestion quality is noisy               | Prototype review UI first, then add confidence thresholds, feedback, prompt versions, and evaluation |
| Duplicate communication tasks             | Add fingerprint and source metadata in M3 before live processing in M4                               |
| Business metrics stress MySQL             | Use approved queries, read-only credentials, limits, and cached snapshots                            |
| Scheduled jobs exceed Vercel limits       | Keep jobs idempotent and batchable; introduce durable workflow provider when needed                  |
| UI becomes visually crowded               | Enforce Command Center hierarchy and collapsible secondary content                                   |
| Motion hurts performance or accessibility | Use shared motion tokens, avoid layout animation, and support reduced motion                         |

## 11. MVP Release Checklist

- Google sign-in works and protected routes reject anonymous access.
- Users can access only authorized records.
- Command Center is the default post-login route.
- Work and Personal spaces exist for every user.
- Projects can be created inside either space.
- Tasks support all required MVP fields.
- Tasks support ordered checklists and recurring rules.
- Today combines manual focus, due tasks, recurring tasks, and labeled recommendations.
- Gmail and Slack summary records can be processed into structured suggestions.
- Suggestions support accept, edit and accept, reject, snooze, and undo.
- Accepted suggestions create tasks once and retain source references.
- Rejected suggestions do not reappear without materially new information.
- Morning planning drafts are generated asynchronously and remain editable.
- Logbook supports all five MVP templates and search.
- Research Vault supports problems, evidence, findings, and task conversion.
- Business Pulse shows approved metrics with source and refresh timestamps.
- Admins can see schedule, source, and AI-processing health.
- Desktop and phone layouts are usable.
- Reduced-motion mode is usable.
- A 100-task board remains responsive.

## 12. Immediate Next Steps

1. Answer the clarification questions that affect auth, tenancy, LLM provider, summaries, metrics, retention, and notifications.
2. [ ] Choose the ORM and managed PostgreSQL provider. (Drizzle is selected; managed provider selection is pending.)
3. [x] Scaffold the Next.js application and base UI system.
4. Implement authentication, protected routing, user bootstrap, and default spaces.
5. Build the seeded Daily Command Center and task foundation as the first usable prototype.
