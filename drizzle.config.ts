import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

import { getMigrationDatabaseUrl } from "./src/lib/env";

loadEnvConfig(process.cwd());

export default defineConfig({
  dialect: "postgresql",
  out: "./drizzle",
  schema: "./src/db/schema.ts",
  dbCredentials: {
    url: getMigrationDatabaseUrl(),
  },
  strict: true,
  verbose: true,
});
