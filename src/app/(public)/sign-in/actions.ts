"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function signInWithGoogle() {
  const environment = getSupabasePublicEnv();
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin") ?? environment.siteUrl;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback`,
    },
  });

  if (error || !data.url) redirect("/sign-in?error=oauth");
  redirect(data.url);
}
