import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

import { signInWithGoogle } from "./actions";

const errorMessages: Record<string, string> = {
  configuration:
    "Supabase configuration is required before sign-in can be used.",
  oauth: "Google sign-in could not be completed. Please try again.",
};

type SignInPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const isConfigured = hasSupabasePublicEnv();
  const { error } = await searchParams;

  if (isConfigured) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();

    if (data?.claims) {
      redirect("/");
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <section className="w-full max-w-sm border-y py-10 text-center">
        <span className="bg-foreground text-background mx-auto grid size-10 place-items-center rounded-md text-sm font-bold">
          MC
        </span>
        <h1 className="mt-5 text-2xl font-semibold">
          Sign in to Mission Control
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Use your approved Google account.
        </p>
        <form action={signInWithGoogle}>
          <Button
            className="mt-6 w-full"
            disabled={!isConfigured}
            type="submit"
          >
            Continue with Google
          </Button>
        </form>
        {error || !isConfigured ? (
          <p className="text-destructive mt-3 text-sm" role="alert">
            {errorMessages[error ?? "configuration"] ?? errorMessages.oauth}
          </p>
        ) : null}
      </section>
    </main>
  );
}
