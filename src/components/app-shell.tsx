"use client";

import {
  Activity,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  CirclePlus,
  House,
  Library,
  LogOut,
  Menu,
  NotebookText,
  Settings,
  SquareCheckBig,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { signOut } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DesktopNavigationItem = {
  label: string;
  href: string;
  icon: typeof House;
  marker?: string;
};

type MobileNavigationItem = {
  label: string;
  href: string;
  icon: typeof House;
  prominent?: boolean;
};

const desktopNavigation: readonly DesktopNavigationItem[] = [
  { label: "Command Center", href: "/", icon: House },
  {
    label: "Work",
    href: "/work",
    icon: BriefcaseBusiness,
    marker: "bg-teal-500",
  },
  {
    label: "Personal",
    href: "/personal",
    icon: UserRound,
    marker: "bg-amber-500",
  },
  { label: "Logbook", href: "/logbook", icon: NotebookText },
  { label: "Research Vault", href: "/research", icon: Library },
  { label: "Business Pulse", href: "/pulse", icon: ChartNoAxesCombined },
  { label: "Settings", href: "/settings", icon: Settings },
];

const mobileNavigation: readonly MobileNavigationItem[] = [
  { label: "Home", href: "/", icon: House },
  { label: "Tasks", href: "/work", icon: SquareCheckBig },
  {
    label: "Capture",
    href: "/work#quick-capture",
    icon: CirclePlus,
    prominent: true,
  },
  { label: "Pulse", href: "/pulse", icon: Activity },
  { label: "More", href: "/settings", icon: Menu },
];

export function AppShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: { email: string; name: string };
}) {
  const pathname = usePathname();
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="bg-background min-h-screen lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="border-sidebar-border bg-sidebar text-sidebar-foreground hidden min-h-screen border-r lg:flex lg:flex-col">
        <Link
          className="border-sidebar-border flex h-20 items-center gap-3 border-b px-5"
          href="/"
        >
          <span className="bg-sidebar-primary text-sidebar-primary-foreground grid size-9 place-items-center rounded-md text-sm font-bold">
            MC
          </span>
          <span>
            <span className="block text-sm font-semibold text-white">
              Mission Control
            </span>
            <span className="text-sidebar-foreground/55 block text-xs">
              Focus desk
            </span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="flex-1 space-y-1 p-3">
          {desktopNavigation.map(({ label, href, icon: Icon, marker }) => {
            const isActive =
              href === "/" ? pathname === "/" : pathname.startsWith(href);

            return (
              <Link
                className={cn(
                  "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors",
                  isActive &&
                    "bg-sidebar-accent text-sidebar-accent-foreground font-medium",
                )}
                aria-current={isActive ? "page" : undefined}
                href={href}
                key={label}
              >
                <Icon aria-hidden="true" className="size-4" />
                <span className="flex-1">{label}</span>
                {marker ? (
                  <span
                    aria-hidden="true"
                    className={cn("size-1.5 rounded-full", marker)}
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-sidebar-border border-t p-3">
          <Button asChild className="w-full justify-start" size="sm">
            <Link href="/work#quick-capture">
              <CirclePlus aria-hidden="true" />
              Quick capture
            </Link>
          </Button>
          <div className="mt-3 flex items-center gap-3 px-2 py-2">
            <span className="bg-sidebar-accent grid size-8 place-items-center rounded-full text-xs font-semibold">
              {initials || "U"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium text-white">
                {user.name}
              </span>
              <span className="text-sidebar-foreground/50 block truncate text-xs">
                {user.email}
              </span>
            </span>
            <form action={signOut}>
              <Button
                aria-label="Sign out"
                className="text-sidebar-foreground/60 hover:text-white"
                size="icon-sm"
                title="Sign out"
                type="submit"
                variant="ghost"
              >
                <LogOut aria-hidden="true" />
              </Button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0 pb-20 lg:pb-0">{children}</div>

      <nav
        aria-label="Mobile navigation"
        className="bg-card fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-5 border-t px-1 shadow-sm lg:hidden"
      >
        {mobileNavigation.map(({ label, href, icon: Icon, prominent }) => {
          const baseHref = href.split(/[?#]/)[0];
          const isActive =
            baseHref === "/" ? pathname === "/" : pathname.startsWith(baseHref);

          return (
            <Link
              className={cn(
                "text-muted-foreground flex min-w-0 flex-col items-center justify-center gap-1 text-[11px]",
                prominent && "text-primary",
                isActive && !prominent && "text-foreground",
              )}
              aria-current={isActive ? "page" : undefined}
              href={href}
              key={label}
            >
              <Icon
                aria-hidden="true"
                className={cn("size-5", prominent && "size-6")}
              />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
