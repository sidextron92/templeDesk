import { createBrowserClient } from "@supabase/ssr";

import { getSupabasePublicEnv } from "@/lib/env";

export function createClient() {
  const environment = getSupabasePublicEnv();
  return createBrowserClient(environment.url, environment.publishableKey);
}
