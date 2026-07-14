import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { getDatabaseUrl } from "@/lib/env";

import * as schema from "./schema";

let client: ReturnType<typeof postgres> | undefined;
let database: ReturnType<typeof drizzle<typeof schema>> | undefined;

export function getDb() {
  if (!client) {
    client = postgres(getDatabaseUrl(), { max: 10, prepare: false });
  }

  if (!database) {
    database = drizzle(client, { schema });
  }

  return database;
}
