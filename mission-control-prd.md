# Product Requirements Document: Mission Control

**Version:** 0.2  
**Status:** Refined MVP draft  
**Date:** 14 July 2026  
**Product type:** Multi-user productivity and business intelligence web application  
**Primary platform:** Vercel-hosted responsive web app and mobile PWA

## 1. Product Summary

Mission Control is a focused workspace for managing tasks, projects, daily priorities, structured work notes, research, communication-derived action items, and business metrics.

The default opening screen is a Daily Command Center. It combines the user's manually selected focus tasks, due and recurring tasks, suggested priorities, a compact space pulse, and task suggestions extracted from Gmail and Slack summaries. Business metrics remain in the separate Business Pulse area.

External scripts will continue to collect and summarize Gmail and Slack activity and save those summaries in a connected database. Mission Control will process new summaries with an external LLM API, identify actionable items, and present them as task suggestions. The user can accept, edit, or reject each suggestion. Accepted suggestions become tasks; rejected suggestions leave the active review queue.

The MVP will be deployed on Vercel, support multiple users through Google OAuth, and use a separate read-only connection to the company's MySQL database for approved business analytics.

## 2. Product Vision

Mission Control should answer four questions each day:

1. What deserves my attention today?
2. What actions emerged from my communications?
3. What is moving, blocked, or being neglected?
4. What is happening in the business?

It should feel quiet, responsive, and satisfying enough to use repeatedly. Its visual character will come from strong information hierarchy, tactile interactions, and restrained motion rather than video backgrounds, glass blur, or decorative effects.

## 3. Confirmed Product Decisions

| Area                    | Decision                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| Default screen          | Daily Command Center                                                                      |
| Most frequent actions   | Capture or update tasks; move tasks; review business metrics                              |
| Task organization       | Separate Work and Personal spaces, with projects nested inside either space               |
| Task fields             | Title, status, priority, tags, description, checklist, and recurring rules                |
| Today experience        | Combination of manual focus, due or recurring tasks, and system suggestions               |
| Visual direction        | Minimal Focus Desk style                                                                  |
| AI runtime              | External LLM APIs, not `codex exec`                                                       |
| AI authority            | Propose changes; create tasks or update records only after approval                       |
| Initial AI workflow     | Daily planning and communication-to-task suggestions                                      |
| Webhooks                | Out of MVP scope                                                                          |
| Initial schedules       | Recurring personal tasks, morning planning, communication summaries, and business reports |
| Structured writing area | Logbook with daily reflection, meeting notes, decisions, and weekly review templates      |
| Research scope          | Business, technical, and personal research                                                |
| Company database        | MySQL with read-only application credentials                                              |
| Communication sources   | Gmail and Slack summaries produced by external scripts                                    |
| Authentication          | Multi-user with Google OAuth                                                              |
| Deployment              | Vercel                                                                                    |

## 4. Goals

- Make task capture, editing, and movement feel immediate.
- Give every user a clear, useful Daily Command Center.
- Keep Work and Personal contexts separate while supporting nested projects.
- Turn communication summaries into reviewable task suggestions.
- Require approval before AI-generated changes affect user records.
- Support recurring work and scheduled planning routines.
- Preserve reflections, meeting notes, decisions, and reviews in a structured Logbook.
- Preserve reusable research around business, technical, and personal problem statements.
- Present approved business metrics from a read-only MySQL connection.
- Work comfortably on desktop and mobile.
- Maintain smooth performance as task and analytics data grows.

## 5. Non-Goals for MVP

- Direct Gmail or Slack API integration; existing scripts provide summaries.
- Webhook ingestion.
- `codex exec`, OpenAI Agents SDK, or Workspace Agents integration.
- Fully autonomous task creation or record updates without approval.
- Arbitrary user-generated SQL against the company database.
- Company database writes.
- A general-purpose business intelligence builder.
- Real-time team chat or collaborative document editing.
- Native iOS or Android applications.
- Video backgrounds, extensive glass blur, 3D scenes, or ambient particle effects.

## 6. Users and Tenancy

Mission Control is a multi-user application. Each authenticated user has private tasks, projects, Logbook entries, research, suggestions, preferences, and recurring schedules.

Business metrics may be shared across authorized users, but access must be controlled by role. The MVP should support at least:

- **Member:** manages their own tasks and content and views permitted business metrics.
- **Admin:** manages users, metric access, scheduled jobs, AI configuration, and data-source health.

All user-owned records must include an immutable tenant or user identifier. Server-side authorization must be enforced for every read and write; UI filtering alone is insufficient.

## 7. Product Principles

### Calm by default

The interface should surface the next meaningful action without becoming a wall of alerts, cards, or charts.

### Capture first, organize second

Creating a task should require only a title. Additional fields can be added immediately or later.

### Context without fragmentation

Work and Personal remain distinct. Projects provide detail inside those spaces without becoming separate top-level systems.

### AI proposes, people decide

The LLM may identify, summarize, prioritize, and draft changes. A user approval creates or updates an application record.

### Explain every suggestion

Each task suggestion should show its source, reason, and proposed values so the user can make a quick decision.

### Fast before decorative

Motion should confirm actions and preserve spatial understanding. It should never delay work.

## 8. Information Architecture

### Command Center

The default route after sign-in. It contains Today, task suggestions, and a compact overview of work across spaces. Business metrics are intentionally excluded.

### Spaces

Two primary spaces exist for each user:

- Work
- Personal

Projects live inside one of these spaces. Each space provides an All Tasks view and project-specific Kanban boards.

### Logbook

A structured writing area for daily reflections, meeting notes, decisions, weekly reviews, and custom entries. Entries can link to tasks, projects, research, and business metrics.

### Research Vault

A durable collection organized around problem statements across business, technical, and personal topics.

### Business Pulse

A read-only analytics area built from approved MySQL views or queries. It supports metric summaries, trends, filters, refresh timestamps, and scheduled business reports.

### Settings

Contains profile, notification preferences, integrations status, AI preferences, data-source health, schedules, and admin controls. Detailed AI run logs belong here rather than in primary navigation.

## 9. Navigation

### Desktop

- Command Center
- Work
- Personal
- Logbook
- Research Vault
- Business Pulse
- Settings

Projects expand beneath Work and Personal in the navigation rail.

### Mobile

- Home
- Tasks
- Capture
- Pulse
- More

The central Capture action opens a bottom sheet for creating a task, Logbook entry, research note, or quick Inbox item.

## 10. Daily Command Center

The Command Center is a composed daily workspace, not a dashboard of unrelated widgets.

### 10.1 Page hierarchy

1. **Today header:** date, greeting, planning status, and Quick Capture.
2. **Focus Three:** up to three tasks explicitly selected by the user.
3. **Suggested Actions:** task suggestions derived from communications and daily planning.
4. **Today Queue:** overdue, due today, recurring, and system-recommended tasks.
5. **Space Pulse:** active, waiting, and blocked work summarized by Work and Personal.

### 10.2 Today composition

Today combines four sources:

- **Manual focus:** tasks deliberately pinned by the user.
- **Calendar and due logic:** overdue and due-today tasks.
- **Recurring rules:** task instances generated for the current period.
- **AI recommendations:** existing tasks suggested for focus based on urgency, priority, workload, and recent communications.

The system must clearly label why each item appears. AI recommendations must not silently replace the user's selected Focus Three.

### 10.3 Morning planning

A scheduled morning job prepares a daily planning draft for each active user. It may:

- Summarize overdue and due work.
- Identify schedule conflicts or overloaded days.
- Recommend existing tasks for Today.
- Group new communication-derived suggestions.

The result appears as an editable morning briefing. It does not create or update tasks until approved.

## 11. Communication-to-Task Suggestions

### 11.1 Data flow

```text
Gmail and Slack
      |
      v
External summary scripts
      |
      v
Normalized summary records in database
      |
      v
Scheduled Vercel processing job
      |
      v
External LLM structured extraction
      |
      v
Task suggestion review queue
      |
      +--> Accept or Edit + Accept --> Task created
      |
      +--> Reject -----------------> Removed from active queue
```

### 11.2 Suggestion content

Every suggestion should include:

- Proposed task title.
- Short description or relevant context.
- Proposed Work or Personal space.
- Proposed project when confidence is sufficient.
- Proposed priority, tags, and due date when supported by evidence.
- Source channel: Gmail or Slack.
- Source summary title, timestamp, and reference identifier.
- Plain-language reason it was identified as actionable.
- Confidence score stored for evaluation, though it need not dominate the UI.

### 11.3 Review actions

- **Accept:** creates the task with the proposed values.
- **Edit and accept:** opens a compact editor and creates the revised task.
- **Reject:** removes the suggestion from the active queue while retaining a minimal audit record.
- **Snooze:** defers review until a selected date.
- **Open source:** shows the stored summary context; linking to the original Gmail or Slack item is optional when the scripts provide a valid reference.

Acceptance and rejection should use optimistic UI. Undo should remain available briefly after either action.

### 11.4 Duplicate prevention

The system must avoid repeatedly suggesting the same action. Deduplication should use:

- Source record and message identifiers.
- A stable extraction fingerprint.
- Similarity against active suggestions and recently created tasks.
- User-specific decision history.

Rejected suggestions must not reappear unless materially new source information is received.

### 11.5 Approval contract

The LLM returns structured proposals only. The application validates the output against a schema and business rules before displaying it. Database writes occur through ordinary authenticated application services only after a user approves the action.

The LLM receives no database credentials and cannot execute SQL or call internal mutation endpoints directly.

## 12. Tasks, Spaces, and Projects

### 12.1 Hierarchy

```text
User
|-- Work
|   |-- Project A
|   |-- Project B
|   `-- Unassigned work tasks
`-- Personal
    |-- Project C
    `-- Unassigned personal tasks
```

Work and Personal are permanent primary spaces. Projects can be created, renamed, archived, and moved between spaces by their owner.

### 12.2 Task fields

Required in the MVP:

- Title.
- Status.
- Priority.
- Tags.
- Description.
- Checklist.
- Recurring rule.

System fields also include owner, space, optional project, creation source, due date, created time, updated time, and completion time.

### 12.3 Task states

Default Kanban lanes:

- Inbox
- Next
- In Progress
- Waiting
- Done

Custom statuses are deferred until after the core workflow is stable.

### 12.4 Task behavior

- Create a task from any primary view.
- Edit task fields without leaving the board.
- Drag tasks between Kanban lanes with optimistic persistence.
- Move a task between projects or spaces.
- Reorder checklist items and track completion.
- Filter by project, status, priority, tag, due date, owner, and text.
- Link a task to a Logbook entry, research item, communication summary, or metric.
- Preserve an activity history for AI-generated and user-approved changes.

### 12.5 Recurring tasks

- Support daily, weekday, weekly, monthly, and simple custom intervals.
- Create task instances idempotently.
- Allow completion behavior to generate the next occurrence or use a fixed schedule.
- Allow pause, skip, and end-date controls.
- Show the originating recurrence rule on generated tasks.

## 13. Logbook

Logbook replaces the term Journal. It represents structured personal and professional records rather than only diary entries.

### 13.1 Templates

- Daily reflection.
- Meeting notes.
- Decision record.
- Weekly review.
- Blank entry.

### 13.2 Entry behavior

- Autosave rich text or Markdown content.
- Add title, date, template, tags, and visibility.
- Link attendees or participants as plain text in MVP.
- Link tasks, projects, research, and metrics.
- Search titles and content.
- Create tasks from selected text.
- Browse chronologically or filter by template.

## 14. Research Vault

Research supports business analysis, technical investigation, and personal learning.

### 14.1 Research lifecycle

**Problem -> Evidence -> Analysis -> Finding -> Decision -> Follow-up**

### 14.2 Requirements

- Create a problem statement with category and status.
- Save URLs, files, notes, quotations, datasets, and references.
- Separate evidence from interpretation.
- Record findings, open questions, and decisions.
- Convert findings into linked tasks.
- Search across all permitted research content.
- Filter by category, project, tag, lifecycle stage, and owner.

## 15. Business Pulse

Business Pulse is one of the user's most frequent destinations and must be optimized for quick scanning rather than exploratory BI.

### 15.1 MVP behavior

- Display a curated set of approved metrics.
- Show current value, comparison period, trend, and last refresh time.
- Support approved date, business-unit, and category filters where available.
- Surface exceptions and significant changes on Command Center.
- Provide a deeper metric view with trend charts and definition notes.
- Produce scheduled business report summaries using deterministic metric data and an optional LLM narrative.
- Clearly separate measured values from AI-generated commentary.

The initial five business questions and metrics remain to be defined.

### 15.2 MySQL access pattern

- Use a dedicated read-only MySQL account.
- Allow access only to approved tables or, preferably, curated views.
- Execute parameterized, server-owned queries.
- Apply statement timeouts, row limits, and concurrency limits.
- Cache normalized metric snapshots in the application database.
- Serve dashboards from cached snapshots where possible.
- Never expose database credentials or raw SQL capability to the browser or LLM.

## 16. Scheduling and Background Work

Vercel Cron will invoke authenticated server endpoints for scheduled work. Long-running or retry-sensitive processing should be delegated to a durable background-job provider if Vercel function limits become restrictive.

Initial schedules:

- Generate recurring task instances.
- Prepare morning planning drafts.
- Process new Gmail and Slack summary records.
- Refresh approved business metric snapshots.
- Generate scheduled business reports.

Every scheduled operation must be idempotent, observable, and safe to retry. Admins need a compact run history under Settings showing last success, next run, duration, and failure reason.

## 17. AI Service Architecture

The application will use an external LLM API through a server-side provider abstraction. The product should not depend on a single model-specific response format outside this boundary.

### 17.1 Initial AI jobs

- Extract proposed tasks from Gmail and Slack summaries.
- Prepare a daily planning briefing.
- Recommend existing tasks for Today.
- Draft narrative commentary for deterministic business reports.

### 17.2 Requirements

- Use schema-constrained structured outputs for all record proposals.
- Store prompt version, model identifier, input references, latency, token usage, and validation status.
- Minimize personal and company data sent to the provider.
- Exclude secrets, credentials, and unrelated source content.
- Apply per-user and system-wide cost limits.
- Retry only transient failures and prevent duplicate records.
- Allow provider and model configuration to change without data-model changes.
- Retain enough trace data to explain a suggestion without storing unnecessary raw content.

### 17.3 Failure behavior

If the LLM is unavailable, task management and Business Pulse must continue to work. New summaries remain pending for later processing, and the Command Center displays the most recent successful briefing with a visible timestamp.

## 18. UI Direction: Focus Desk

The UI should resemble a well-organized digital desk: quiet, purposeful, warm, and information-dense without feeling corporate or sterile.

### 18.1 Visual language

- Warm-white primary work surface with a dark neutral navigation rail.
- Opaque panels and hairline borders instead of stacked transparency.
- Restrained green or cyan accent for active and completed states.
- Amber for attention and review states; red only for destructive or critical states.
- Small space-color markers for Work, Personal, and projects.
- Crisp typography with tabular numerals for dates and metrics.
- Subtle static paper grain may be used as a single background asset.
- Cards use an 8px or smaller corner radius.
- Avoid decorative cards around entire page sections.

### 18.2 Desktop layout

```text
+-------------+-------------------------------------------+------------------+
| Navigation  | Daily Command Center                      | Review Rail      |
|             |                                           |                  |
| Work        | Focus Three                               | Task suggestions |
|  Projects   | Today Queue                               | Morning briefing |
| Personal    | Space Pulse                               |                  |
|  Projects   |                                           |                  |
+-------------+-------------------------------------------+------------------+
```

- Left rail: 216-240px and collapsible.
- Main workspace: fluid with a readable maximum content width where appropriate.
- Review rail: 320-360px and collapsible.
- Task and suggestion details open in side sheets to preserve context.
- Business Pulse uses a full-width data layout instead of the review rail.

### 18.3 Mobile behavior

- Stack Command Center sections in priority order.
- Show one Kanban lane at a time with a lane selector.
- Offer a status menu as the primary mobile alternative to dragging.
- Use bottom sheets for task details, suggestion review, and Logbook capture.
- Keep Quick Capture reachable with one thumb.
- Make PWA installation and offline task capture available.

## 19. Animation Specification

Most transitions should last 120-220ms and use transform and opacity.

- **Task pickup:** lift 3px with a slight shadow and scale to 1.015.
- **Lane target:** brighten the destination border during drag.
- **Task drop:** settle with a short spring without changing lane dimensions.
- **Task complete:** resolve the checkbox, soften the title, and collapse the card smoothly.
- **Suggestion accept:** move the suggestion toward Today or its selected project, then confirm creation.
- **Suggestion reject:** fade and contract the item with a temporary Undo action.
- **Morning briefing:** reveal sections progressively once, without typing animations.
- **Quick Capture:** slide from the bottom on mobile and fade in on desktop.
- **Metric refresh:** crossfade values while preserving chart dimensions.
- **View transition:** crossfade content while keeping navigation fixed.

Motion rules:

- Respect `prefers-reduced-motion` and provide a manual motion toggle.
- Avoid animated blur, gradients, layout widths, and large shadows.
- Stop nonessential motion when the tab is hidden.
- Use no infinite animation except a small processing status indicator.
- Keep board, card, metric, and button dimensions stable across states.

## 20. Performance Requirements

- Warm navigation to a primary route should feel immediate.
- Common task interactions should visibly respond within 100ms.
- Kanban dragging should maintain approximately 60 frames per second under normal board size.
- Initial authenticated Command Center should target Largest Contentful Paint below 2.5 seconds at the 75th percentile on supported mobile connections.
- Lazy-load charting, rich editors, and research previews by route or interaction.
- Virtualize boards or lists above 100 visible cards.
- Cache communication processing state and Business Pulse snapshots.
- Use optimistic task and suggestion mutations with rollback.
- Keep AI processing asynchronous and outside the request path for normal page loads.
- Use stable skeleton geometry to prevent layout shifts.
- Do not use video backgrounds or backdrop blur on repeated or scrolling elements.

## 21. Recommended MVP Technology Stack

### Application and hosting

- Next.js App Router with TypeScript.
- Vercel hosting and preview deployments.
- Tailwind CSS with shadcn/ui and Radix primitives.
- Lucide icons.
- `dnd-kit` for Kanban interaction.
- TanStack Virtual for large task lists.
- TanStack Query or SWR for optimistic client updates.
- PWA manifest and service worker for installation and offline capture.

### Authentication

- Google OAuth through a mature authentication library or managed identity provider.
- Server-side session validation on every protected route and mutation.
- Domain allowlist support if access should later be limited to company accounts.

### Data

- Managed PostgreSQL for Mission Control application data.
- Drizzle ORM or Prisma for typed application queries and migrations.
- Separate read-only MySQL connection for approved company analytics.
- Cached metric snapshots in PostgreSQL to protect MySQL and accelerate dashboards.

### AI and scheduled processing

- Server-side external LLM API adapter with structured outputs.
- Vercel Cron for scheduled triggers.
- A durable job or workflow service when tasks require retries, fan-out, or execution beyond ordinary function limits.
- Apache ECharts, loaded only for Business Pulse views.

## 22. Core Data Model

| Entity                    | Purpose                                                                 |
| ------------------------- | ----------------------------------------------------------------------- |
| `users`                   | Authenticated user identity and preferences                             |
| `memberships`             | Roles and future organization membership                                |
| `spaces`                  | Permanent Work and Personal contexts                                    |
| `projects`                | User projects nested inside a space                                     |
| `tasks`                   | Task fields, ownership, status, project, and schedule linkage           |
| `task_checklist_items`    | Ordered checklist entries                                               |
| `task_events`             | Auditable user and AI-approved task changes                             |
| `recurrence_rules`        | Recurring task definitions                                              |
| `logbook_entries`         | Reflections, meetings, decisions, reviews, and custom entries           |
| `problem_statements`      | Research questions, categories, and lifecycle state                     |
| `research_items`          | Sources, evidence, analysis, findings, and decisions                    |
| `communication_summaries` | Normalized Gmail and Slack summaries from external scripts              |
| `task_suggestions`        | LLM proposals and accept, reject, snooze, or expiry state               |
| `daily_briefings`         | Generated planning drafts and approval state                            |
| `metric_definitions`      | Approved metric metadata and access policy                              |
| `metric_snapshots`        | Cached values by period and approved dimensions                         |
| `scheduled_jobs`          | Schedule definitions and enabled state                                  |
| `job_runs`                | Background execution status, timing, and error metadata                 |
| `ai_runs`                 | Provider, model, prompt version, input references, cost, and validation |

## 23. Security and Privacy Requirements

- Require Google authentication for every nonpublic route.
- Enforce record ownership and roles server-side.
- Protect state-changing requests against cross-site request forgery and replay.
- Store provider and database credentials only in protected server-side environment variables.
- Use a dedicated read-only MySQL account and approved views or queries.
- Never expose MySQL or LLM credentials to client code.
- Do not give the LLM direct database or mutation-tool access.
- Validate every LLM result against a strict schema and application rules.
- Record the approving user for every AI-proposed mutation.
- Redact secrets and unnecessary personal data from logs.
- Encrypt traffic in transit and follow provider-supported encryption at rest.
- Provide admin-visible integration and schedule health without exposing sensitive payloads.
- Define retention controls for summaries, AI inputs, outputs, and operational logs.

## 24. MVP Acceptance Criteria

The MVP is complete when:

1. A user can sign in with Google and access only their authorized records.
2. The default post-login route is the Daily Command Center.
3. A user has separate Work and Personal spaces and can create projects inside either.
4. A user can create, edit, prioritize, tag, describe, move, and complete tasks.
5. A task supports an ordered checklist and a recurring rule.
6. Today combines Focus Three, due tasks, recurring tasks, and clearly labeled recommendations.
7. New Gmail and Slack summary records can be processed into structured task suggestions.
8. A user can accept, edit and accept, reject, snooze, and undo a task-suggestion decision.
9. Accepted suggestions become tasks only once and retain their source reference.
10. A rejected suggestion does not reappear without materially new source information.
11. The morning planning schedule produces an editable daily briefing without blocking page load.
12. A user can create and search Logbook entries from all five MVP templates.
13. A user can create a research problem, save evidence and findings, and convert a finding into a task.
14. Business Pulse can display seeded or approved MySQL-backed metrics with source and refresh timestamps.
15. Recurring personal tasks generate idempotently.
16. Admins can see schedule, data-source, and AI-processing health.
17. Core views work comfortably at desktop and phone widths.
18. Reduced-motion mode remains coherent and usable.
19. A board containing 100 tasks remains responsive on the target browsers.

## 25. Delivery Phases

### Phase 1: Focus Desk shell

- Google OAuth and multi-user foundation.
- Responsive navigation and Daily Command Center.
- Seeded Focus Three, suggestions, Today Queue, and Space Pulse.
- Design tokens, core animation system, and performance baseline.

### Phase 2: Task system

- Work and Personal spaces, nested projects, Inbox, Kanban, task details, and filters.
- Checklists, recurring rules, Today composition, and optimistic updates.

### Phase 3: Communication suggestions

- Summary-record contract for external Gmail and Slack scripts.
- Scheduled processing and external LLM adapter.
- Suggestion review, approval, rejection, snooze, undo, and deduplication.
- Morning planning briefing.

### Phase 4: Logbook and Research Vault

- Logbook templates, search, and cross-linking.
- Research lifecycle, evidence, findings, decisions, and task conversion.

### Phase 5: Business Pulse

- Read-only MySQL analytics gateway.
- Metric definitions, cached snapshots, filters, and detail views.
- Scheduled reports and Command Center exceptions.

## 26. Product Metrics

- Weekly active users and active days per user.
- Time from app open to first meaningful action.
- Daily task capture and completion count.
- Focus Three completion rate.
- Inbox aging and organization rate.
- Suggestion acceptance, edit, rejection, snooze, and duplicate rates.
- Percentage of accepted suggestions later completed.
- Morning briefing engagement rate.
- Recurring-task completion rate.
- Business Pulse visits and metric-detail opens.
- P95 task-mutation and Command Center response time.
- AI processing success, latency, and cost per processed summary.

## 27. Risks and Mitigations

| Risk                                         | Mitigation                                                                          |
| -------------------------------------------- | ----------------------------------------------------------------------------------- |
| LLM creates noisy suggestions                | Clear evidence, confidence thresholds, user feedback, and prompt-version evaluation |
| Duplicate communication tasks                | Stable source identifiers, fingerprints, similarity checks, and decision history    |
| Sensitive communication reaches the model    | Data minimization, server-side redaction, retention policy, and provider controls   |
| MySQL analytics affects production           | Read-only views, query allowlist, timeouts, row limits, and cached snapshots        |
| Vercel scheduled work exceeds runtime limits | Small idempotent batches and durable background workflow escalation                 |
| Multi-user data leaks                        | Server-side ownership checks, role tests, and tenant-scoped queries                 |
| Command Center becomes crowded               | Strict hierarchy, collapsible secondary content, and configurable sections          |
| Visual effects reintroduce lag               | Shared motion tokens, transform and opacity animations, and performance budgets     |

## 28. Remaining Product Decisions

- Define the first five Business Pulse questions and metrics.
- Define the normalized database schema written by the Gmail and Slack summary scripts.
- Decide whether users belong to one shared organization or independent personal accounts with shared metric access.
- Decide whether Google sign-in is open to all accounts or restricted to approved email addresses or domains.
- Choose the external LLM provider and model-selection policy.
- Define retention periods for communication summaries and AI run data.
- Decide which notification channels, if any, should announce a ready morning briefing or failed scheduled report.

## 29. Recommended First Build

Build Phase 1 and Phase 2 as the first usable release. The initial Command Center should use realistic seeded communication suggestions and task data so the daily interaction model can be evaluated before connecting the external scripts and LLM provider. Seeded business metrics should be evaluated in Business Pulse, not the Command Center.

The first prototype should prove three things exceptionally well: capturing and moving tasks, composing a useful Today view, and approving or rejecting task suggestions. Once those interactions feel effortless, the data integrations can be connected without redesigning the core product.
