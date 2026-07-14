import { z } from "zod";

const runtimeDatabaseEnvironmentSchema = z.object({
  DATABASE_URL: z.string().url().startsWith("postgresql://"),
});

const migrationDatabaseEnvironmentSchema = z.object({
  MIGRATION_DATABASE_URL: z.string().url().startsWith("postgresql://"),
});

const supabasePublicEnvironmentSchema = z.object({
  url: z.string().url().startsWith("https://"),
  publishableKey: z.string().min(1),
  siteUrl: z.string().url(),
});

const communicationIngestionEnvironmentSchema = z.object({
  COMMUNICATION_INGESTION_SECRET: z.string().min(32),
});

export function getDatabaseUrl(
  environment: Record<string, string | undefined> = process.env,
): string {
  const result = runtimeDatabaseEnvironmentSchema.safeParse(environment);

  if (!result.success) {
    throw new Error(
      `Invalid server environment: ${z.prettifyError(result.error)}`,
    );
  }

  return result.data.DATABASE_URL;
}

export function getMigrationDatabaseUrl(
  environment: Record<string, string | undefined> = process.env,
): string {
  const result = migrationDatabaseEnvironmentSchema.safeParse(environment);

  if (!result.success) {
    throw new Error(
      `Invalid migration environment: ${z.prettifyError(result.error)}`,
    );
  }

  return result.data.MIGRATION_DATABASE_URL;
}

export function getSupabasePublicEnv() {
  const result = supabasePublicEnvironmentSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  });

  if (!result.success) {
    throw new Error(
      `Invalid Supabase environment: ${z.prettifyError(result.error)}`,
    );
  }

  return result.data;
}

export function hasSupabasePublicEnv() {
  return supabasePublicEnvironmentSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  }).success;
}

export function getCommunicationIngestionSecret(
  environment: Record<string, string | undefined> = process.env,
) {
  const result = communicationIngestionEnvironmentSchema.safeParse(environment);
  if (!result.success) {
    throw new Error(
      `Invalid communication ingestion environment: ${z.prettifyError(result.error)}`,
    );
  }
  return result.data.COMMUNICATION_INGESTION_SECRET;
}
