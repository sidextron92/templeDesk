import { cn } from "@/lib/utils";

function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("loading-shimmer bg-muted block rounded-sm", className)}
    />
  );
}

function LoadingRegion({ children }: { children: React.ReactNode }) {
  return (
    <div aria-busy="true" role="status">
      <span className="sr-only">Loading page</span>
      {children}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <LoadingRegion>
      <main className="min-h-screen px-4 py-5 sm:px-7 sm:py-7 xl:px-10">
        <header className="mb-7 space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-full max-w-sm" />
        </header>

        <section className="mb-8 space-y-3">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-6 w-44" />
            </div>
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="divide-y rounded-lg border">
            {[0, 1, 2].map((item) => (
              <div className="flex min-h-16 items-center gap-3 px-4" key={item}>
                <Skeleton className="size-5 shrink-0 rounded-full" />
                <Skeleton className="h-3 w-5 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
          {[0, 1].map((section) => (
            <section className="space-y-3" key={section}>
              <Skeleton className="h-5 w-32" />
              {[0, 1, 2].map((row) => (
                <div className="flex h-14 items-center gap-3" key={row}>
                  <Skeleton className="size-2 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-2/5" />
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      </main>
    </LoadingRegion>
  );
}

export function TaskBoardSkeleton() {
  return (
    <LoadingRegion>
      <main className="min-h-screen min-w-0 px-4 py-5 sm:px-7 sm:py-7 xl:px-8">
        <header className="mb-6 flex items-end justify-between gap-4">
          <div className="space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-4 w-56" />
          </div>
          <div className="hidden gap-2 sm:flex">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-32" />
          </div>
        </header>

        <Skeleton className="mb-4 h-14 w-full rounded-lg" />
        <div className="mb-5 flex gap-2 border-b pb-4">
          <Skeleton className="h-9 min-w-52 flex-1 sm:max-w-sm" />
          <Skeleton className="hidden h-9 w-36 sm:block" />
          <Skeleton className="hidden h-9 w-32 md:block" />
          <Skeleton className="hidden h-9 w-32 lg:block" />
        </div>

        <div className="grid min-w-0 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((lane) => (
            <section
              className={cn("min-w-0", lane > 0 && "hidden md:block")}
              key={lane}
            >
              <div className="mb-3 flex h-8 items-center gap-2 px-1">
                <Skeleton className="size-2 rounded-full" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="ml-auto h-3 w-4" />
              </div>
              <div className="bg-muted/35 min-h-[420px] space-y-2 rounded-lg p-2">
                {[0, 1].map((card) => (
                  <div
                    className="bg-card min-h-32 space-y-4 rounded-lg border p-3"
                    key={card}
                  >
                    <Skeleton className="h-4 w-4/5" />
                    <div className="flex gap-2">
                      <Skeleton className="h-5 w-20" />
                      <Skeleton className="h-5 w-14" />
                    </div>
                    <Skeleton className="h-3 w-24" />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </LoadingRegion>
  );
}
