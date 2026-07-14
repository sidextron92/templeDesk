import { loadEnvConfig } from "@next/env";

import { getDb } from "./index";
import {
  memberships,
  metricSnapshots,
  projects,
  spaces,
  taskSuggestions,
  tasks,
  users,
} from "./schema";

loadEnvConfig(process.cwd());

const ids = {
  membership: "00000000-0000-4000-8000-000000000002",
  workSpace: "00000000-0000-4000-8000-000000000003",
  personalSpace: "00000000-0000-4000-8000-000000000004",
  launchProject: "00000000-0000-4000-8000-000000000005",
  task: "00000000-0000-4000-8000-000000000006",
  suggestion: "00000000-0000-4000-8000-000000000007",
  metric: "00000000-0000-4000-8000-000000000008",
} as const;

function getSeedUser() {
  const id = process.env.SEED_USER_ID;
  const email = process.env.SEED_USER_EMAIL;
  const name = process.env.SEED_USER_NAME ?? "Temple Desk Admin";

  if (!id || !email) {
    throw new Error(
      "SEED_USER_ID and SEED_USER_EMAIL must identify an existing Supabase Auth user.",
    );
  }

  return { email, id, name };
}

async function seed() {
  const db = getDb();
  const seedUser = getSeedUser();

  await db
    .insert(users)
    .values({
      id: seedUser.id,
      email: seedUser.email,
      name: seedUser.name,
    })
    .onConflictDoNothing();

  await db
    .insert(memberships)
    .values({
      id: ids.membership,
      userId: seedUser.id,
      organizationKey: "temple-desk",
      role: "admin",
    })
    .onConflictDoNothing();

  await db
    .insert(spaces)
    .values([
      {
        id: ids.workSpace,
        ownerId: seedUser.id,
        name: "Work",
        kind: "work",
        color: "#159A8C",
      },
      {
        id: ids.personalSpace,
        ownerId: seedUser.id,
        name: "Personal",
        kind: "personal",
        color: "#C47B25",
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(projects)
    .values({
      id: ids.launchProject,
      ownerId: seedUser.id,
      spaceId: ids.workSpace,
      name: "MVP Launch",
      color: "#159A8C",
    })
    .onConflictDoNothing();

  await db
    .insert(tasks)
    .values({
      id: ids.task,
      ownerId: seedUser.id,
      spaceId: ids.workSpace,
      projectId: ids.launchProject,
      title: "Review the launch readiness checklist",
      status: "in_progress",
      priority: "high",
      tags: ["launch", "operations"],
      isFocus: true,
    })
    .onConflictDoNothing();

  await db
    .insert(taskSuggestions)
    .values({
      id: ids.suggestion,
      ownerId: seedUser.id,
      sourceType: "slack_summary",
      sourceReference: "seed:slack:launch-channel:1",
      sourceContext: { channel: "#launch", author: "Priya" },
      proposedFields: {
        title: "Confirm support coverage for launch day",
        priority: "high",
        spaceId: ids.workSpace,
      },
      reason: "A launch-day owner was requested in the team summary.",
      confidence: "0.920",
      fingerprint: "seed-support-coverage-launch-day",
    })
    .onConflictDoNothing();

  await db
    .insert(metricSnapshots)
    .values({
      id: ids.metric,
      organizationKey: "temple-desk",
      metricKey: "weekly_active_accounts",
      value: "1284",
      dimensions: {},
      periodStart: new Date("2026-07-06T00:00:00.000Z"),
      periodEnd: new Date("2026-07-12T23:59:59.999Z"),
      source: "seed",
    })
    .onConflictDoNothing();
}

seed()
  .then(() => {
    console.info("Seed completed.");
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error("Seed failed.", error);
    process.exit(1);
  });
