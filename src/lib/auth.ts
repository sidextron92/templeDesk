import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";

import { getDb } from "@/db";
import { memberships, spaces, users } from "@/db/schema";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const organizationKey = "temple-desk";

export type AuthenticatedProfile = {
  id: string;
  email: string;
  name: string;
  imageUrl: string | null;
  role: "member" | "admin";
};

async function bootstrapProfile(profile: Omit<AuthenticatedProfile, "role">) {
  const db = getDb();

  await db.transaction(async (transaction) => {
    await transaction
      .insert(users)
      .values(profile)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: profile.email,
          name: profile.name,
          imageUrl: profile.imageUrl,
          updatedAt: new Date(),
        },
      });

    await transaction
      .insert(memberships)
      .values({
        userId: profile.id,
        organizationKey,
        role: "member",
      })
      .onConflictDoNothing();

    await transaction
      .insert(spaces)
      .values([
        {
          ownerId: profile.id,
          name: "Work",
          kind: "work",
          color: "#159A8C",
        },
        {
          ownerId: profile.id,
          name: "Personal",
          kind: "personal",
          color: "#C47B25",
        },
      ])
      .onConflictDoNothing();
  });

  const [membership] = await db
    .select({ role: memberships.role })
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, profile.id),
        eq(memberships.organizationKey, organizationKey),
      ),
    )
    .limit(1);

  return { ...profile, role: membership?.role ?? "member" };
}

export const requireProfile = cache(async (): Promise<AuthenticatedProfile> => {
  if (!hasSupabasePublicEnv()) redirect("/sign-in?error=configuration");

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims?.sub) redirect("/sign-in");

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user?.email) redirect("/sign-in");

  const metadata = user.user_metadata as Record<string, unknown>;
  const name =
    (typeof metadata.full_name === "string" && metadata.full_name) ||
    (typeof metadata.name === "string" && metadata.name) ||
    user.email.split("@")[0];
  const imageUrl =
    typeof metadata.avatar_url === "string" ? metadata.avatar_url : null;

  return bootstrapProfile({
    id: user.id,
    email: user.email,
    name,
    imageUrl,
  });
});

export async function requireAdmin() {
  const profile = await requireProfile();
  if (profile.role !== "admin") redirect("/");
  return profile;
}
