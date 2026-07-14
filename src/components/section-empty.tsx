import type { LucideIcon } from "lucide-react";

export function SectionEmpty({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-8 sm:px-8">
      <div className="border-b pb-5">
        <Icon aria-hidden="true" className="text-primary mb-3 size-5" />
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{description}</p>
      </div>
      <div className="grid min-h-72 place-items-center border-b text-center">
        <div>
          <p className="text-sm font-medium">Nothing here yet</p>
          <p className="text-muted-foreground mt-1 text-xs">
            Your workspace will appear here.
          </p>
        </div>
      </div>
    </main>
  );
}
