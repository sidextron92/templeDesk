import { getTableName } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import {
  aiRuns,
  communicationSummaries,
  jobRuns,
  memberships,
  metricSnapshots,
  projects,
  recurrenceOccurrences,
  recurrenceRules,
  spaces,
  suggestionEvents,
  taskChecklistItems,
  taskEvents,
  taskSuggestions,
  tasks,
  users,
} from "./schema";

const tables = [
  users,
  memberships,
  spaces,
  projects,
  tasks,
  taskChecklistItems,
  taskEvents,
  recurrenceRules,
  recurrenceOccurrences,
  taskSuggestions,
  suggestionEvents,
  communicationSummaries,
  jobRuns,
  aiRuns,
  metricSnapshots,
];

describe("PostgreSQL naming conventions", () => {
  it("prefixes every application table with td_", () => {
    for (const table of tables) {
      expect(getTableName(table)).toMatch(/^td_/);
    }
  });

  it("prefixes every migration-defined function with td_", () => {
    const migrationDirectory = join(process.cwd(), "drizzle");
    const migrationSql = readdirSync(migrationDirectory)
      .filter((fileName) => fileName.endsWith(".sql"))
      .map((fileName) =>
        readFileSync(join(migrationDirectory, fileName), "utf8"),
      )
      .join("\n");
    const declarations = migrationSql.match(
      /create\s+(?:or\s+replace\s+)?function\s+[^\s(]+/gi,
    );

    for (const declaration of declarations ?? []) {
      const qualifiedName = declaration.split(/\s+/).at(-1) ?? "";
      const functionName = qualifiedName.split(".").at(-1)?.replaceAll('"', "");
      expect(functionName).toMatch(/^td_/);
    }
  });
});
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
