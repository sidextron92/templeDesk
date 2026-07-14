import { describe, expect, it } from "vitest";

import {
  getCommunicationIngestionSecret,
  getDatabaseUrl,
  getMigrationDatabaseUrl,
} from "./env";

describe("getDatabaseUrl", () => {
  it("accepts a PostgreSQL URL", () => {
    expect(
      getDatabaseUrl({
        DATABASE_URL:
          "postgresql://user:password@localhost:5432/mission_control",
      }),
    ).toBe("postgresql://user:password@localhost:5432/mission_control");
  });

  it("rejects missing or non-PostgreSQL URLs", () => {
    expect(() => getDatabaseUrl({})).toThrow("Invalid server environment");
    expect(() =>
      getDatabaseUrl({ DATABASE_URL: "mysql://localhost/mission_control" }),
    ).toThrow("Invalid server environment");
  });

  it("keeps the direct migration URL separate from runtime pooling", () => {
    expect(
      getMigrationDatabaseUrl({
        MIGRATION_DATABASE_URL:
          "postgresql://postgres:password@db.project.supabase.co:5432/postgres",
      }),
    ).toContain("db.project.supabase.co");

    expect(() => getMigrationDatabaseUrl({})).toThrow(
      "Invalid migration environment",
    );
  });
});

describe("getCommunicationIngestionSecret", () => {
  it("requires a server-only secret with at least 32 characters", () => {
    const secret = "a".repeat(32);
    expect(
      getCommunicationIngestionSecret({
        COMMUNICATION_INGESTION_SECRET: secret,
      }),
    ).toBe(secret);
    expect(() =>
      getCommunicationIngestionSecret({
        COMMUNICATION_INGESTION_SECRET: "too-short",
      }),
    ).toThrow("Invalid communication ingestion environment");
  });
});
