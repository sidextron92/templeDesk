import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Circle,
  Inbox,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { SuggestionReview } from "@/components/suggestions/suggestion-review";
import { requireProfile } from "@/lib/auth";
import { getSuggestionReviewData } from "@/lib/suggestions/queries";
import { generateRecurringTasks } from "@/lib/tasks/recurrence-service";
import type { TodayQueueReason } from "@/lib/tasks/today";
import { getTodayData } from "@/lib/tasks/today-query";
import { cn } from "@/lib/utils";

const queueMarkers: Record<TodayQueueReason, string> = {
  overdue: "bg-red-500",
  due_today: "bg-amber-500",
  recurring: "bg-cyan-500",
  recommended: "bg-teal-500",
};

function formatToday(value: Date) {
  return new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(value);
}

function buildBriefing(overdueCount: number, dueTodayCount: number) {
  if (overdueCount > 0) {
    return `${overdueCount} overdue ${overdueCount === 1 ? "task needs" : "tasks need"} attention before new work.`;
  }
  if (dueTodayCount > 0) {
    return `${dueTodayCount} ${dueTodayCount === 1 ? "task is" : "tasks are"} due today. Protect time for the Focus Three first.`;
  }
  return "No deadlines need immediate attention. Use the Focus Three to direct the day.";
}

export default async function CommandCenterPage() {
  const profile = await requireProfile();
  await Promise.all([
    generateRecurringTasks(profile.id, "work"),
    generateRecurringTasks(profile.id, "personal"),
  ]);

  const now = new Date();
  const [today, suggestionReview] = await Promise.all([
    getTodayData(profile.id, now),
    getSuggestionReviewData(profile.id, now),
  ]);
  const completedFocus = today.focusTasks.filter(
    (task) => task.status === "done",
  ).length;
  const overdueCount = today.queue.filter(
    (task) => task.reason === "overdue" || task.label.includes("Overdue"),
  ).length;
  const dueTodayCount = today.queue.filter(
    (task) => task.reason === "due_today" || task.label.includes("Due today"),
  ).length;

  return (
    <div className="min-h-screen 2xl:grid 2xl:grid-cols-[minmax(0,1fr)_340px]">
      <main className="min-w-0 px-4 py-5 sm:px-7 sm:py-7 xl:px-10">
        <header className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-muted-foreground mb-1 flex items-center gap-2 text-xs font-medium">
              <CalendarDays aria-hidden="true" className="size-3.5" />
              {formatToday(now)}
            </p>
            <h1 className="text-2xl font-semibold sm:text-3xl">Today</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              {today.focusTasks.length} focus priorities and{" "}
              {today.queue.length} queued items.
            </p>
          </div>
          <Button asChild className="hidden sm:inline-flex" variant="outline">
            <Link href="/work">
              <Inbox aria-hidden="true" />
              Review inbox
            </Link>
          </Button>
        </header>

        <section aria-labelledby="focus-heading" className="mb-8">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-primary text-xs font-semibold uppercase">
                Focus Three
              </p>
              <h2 className="mt-1 text-lg font-semibold" id="focus-heading">
                Make today count
              </h2>
            </div>
            <span className="text-muted-foreground text-xs tabular-nums">
              {completedFocus} of {today.focusTasks.length} complete
            </span>
          </div>
          <div className="bg-card divide-y rounded-lg border">
            {today.focusTasks.map((task, index) => (
              <Link
                className="hover:bg-muted/45 flex min-h-16 items-center gap-3 px-3 py-3 transition-colors sm:px-4"
                href={`/${task.spaceKind}`}
                key={task.id}
              >
                {task.status === "done" ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="text-primary size-5 shrink-0"
                  />
                ) : (
                  <Circle
                    aria-hidden="true"
                    className="text-muted-foreground size-5 shrink-0"
                  />
                )}
                <span className="text-muted-foreground w-5 shrink-0 text-xs font-medium tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate text-sm font-medium",
                      task.status === "done" &&
                        "text-muted-foreground line-through",
                    )}
                  >
                    {task.title}
                  </span>
                  <span className="text-muted-foreground block truncate text-xs capitalize">
                    {task.spaceKind} · {task.project}
                  </span>
                </span>
                <span className="text-muted-foreground hidden text-xs capitalize sm:block">
                  {task.priority}
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="text-muted-foreground/60 size-4"
                />
              </Link>
            ))}
            {today.focusTasks.length === 0 ? (
              <p className="text-muted-foreground px-4 py-6 text-sm">
                No focus tasks selected.
              </p>
            ) : null}
          </div>
        </section>

        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
          <section aria-labelledby="queue-heading">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold" id="queue-heading">
                Today Queue
              </h2>
              <Button asChild size="sm" variant="ghost">
                <Link href="/work">
                  View all <ChevronRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <div className="divide-y border-y">
              {today.queue.map((task) => (
                <Link
                  className="hover:bg-muted/35 flex min-h-16 items-center gap-3 py-3 transition-colors"
                  href={`/${task.spaceKind}`}
                  key={task.id}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      queueMarkers[task.reason],
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {task.title}
                    </span>
                    <span className="text-muted-foreground block truncate text-xs">
                      {task.label} · {task.project}
                    </span>
                  </span>
                  <span className="text-muted-foreground text-xs capitalize">
                    {task.priority}
                  </span>
                </Link>
              ))}
              {today.queue.length === 0 ? (
                <p className="text-muted-foreground py-6 text-sm">
                  No queued items for today.
                </p>
              ) : null}
            </div>
          </section>

          <section aria-labelledby="space-pulse-heading">
            <div className="mb-3">
              <h2 className="text-base font-semibold" id="space-pulse-heading">
                Space Pulse
              </h2>
            </div>
            {(["work", "personal"] as const).map((spaceKind) => (
              <div
                className="flex items-center justify-between border-y py-3 text-sm not-first:border-t-0"
                key={spaceKind}
              >
                <span className="capitalize">
                  <span
                    className={cn(
                      "mr-2 inline-block size-2 rounded-full",
                      spaceKind === "work" ? "bg-teal-500" : "bg-amber-500",
                    )}
                  />
                  {spaceKind} pulse
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {today.pulse[spaceKind].open} open ·{" "}
                  {today.pulse[spaceKind].done} done
                </span>
              </div>
            ))}
          </section>
        </div>
      </main>

      <SuggestionReview
        briefing={buildBriefing(overdueCount, dueTodayCount)}
        initialSuggestions={suggestionReview.suggestions}
        projects={suggestionReview.projects}
      />
    </div>
  );
}
