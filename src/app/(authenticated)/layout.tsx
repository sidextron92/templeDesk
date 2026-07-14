import { AppShell } from "@/components/app-shell";
import { requireProfile } from "@/lib/auth";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireProfile();

  return (
    <AppShell user={{ email: profile.email, name: profile.name }}>
      {children}
    </AppShell>
  );
}
