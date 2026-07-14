"use client";

import {
  ArrowUpRight,
  Check,
  Clock3,
  Pencil,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";

import {
  acceptSuggestion,
  rejectSuggestion,
  snoozeSuggestion,
  undoSuggestionDecision,
} from "@/app/(authenticated)/suggestion-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { BoardProject } from "@/lib/tasks/types";
import type {
  SuggestionFields,
  TaskSuggestionView,
} from "@/lib/suggestions/types";

type PanelMode = "edit" | "source" | "snooze";
type LastDecision = {
  index: number;
  label: string;
  suggestion: TaskSuggestionView;
};

function sourceLabel(sourceType: string) {
  if (sourceType.startsWith("slack")) return "Slack summary";
  if (sourceType.startsWith("gmail")) return "Gmail summary";
  return sourceType.replaceAll("_", " ");
}

export function SuggestionReview({
  initialSuggestions,
  projects,
  briefing,
}: {
  briefing: string;
  initialSuggestions: TaskSuggestionView[];
  projects: BoardProject[];
}) {
  const [suggestions, setSuggestions] = useState(initialSuggestions);
  const [selected, setSelected] = useState<TaskSuggestionView | null>(null);
  const [panelMode, setPanelMode] = useState<PanelMode | null>(null);
  const [draft, setDraft] = useState<SuggestionFields | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastDecision, setLastDecision] = useState<LastDecision | null>(null);

  const availableProjects = projects.filter(
    (project) => project.spaceKind === draft?.spaceKind,
  );

  function openPanel(suggestion: TaskSuggestionView, mode: PanelMode) {
    setSelected(suggestion);
    setDraft({ ...suggestion.proposedFields });
    setPanelMode(mode);
    setError(null);
  }

  function closePanel() {
    if (busy) return;
    setPanelMode(null);
    setSelected(null);
    setDraft(null);
  }

  async function decide(
    suggestion: TaskSuggestionView,
    action: "accept" | "reject" | "snooze_tomorrow" | "snooze_next_week",
    fields = suggestion.proposedFields,
  ) {
    const index = suggestions.findIndex((item) => item.id === suggestion.id);
    setError(null);
    setBusy(true);
    setSuggestions((current) =>
      current.filter((item) => item.id !== suggestion.id),
    );
    setPanelMode(null);

    try {
      if (action === "accept") {
        await acceptSuggestion({ suggestionId: suggestion.id, fields });
      } else if (action === "reject") {
        await rejectSuggestion({ suggestionId: suggestion.id });
      } else {
        await snoozeSuggestion({
          suggestionId: suggestion.id,
          duration: action === "snooze_tomorrow" ? "tomorrow" : "next_week",
        });
      }
      setLastDecision({
        index,
        suggestion: { ...suggestion, proposedFields: fields },
        label:
          action === "accept"
            ? "Suggestion accepted"
            : action === "reject"
              ? "Suggestion rejected"
              : "Suggestion snoozed",
      });
      setSelected(null);
      setDraft(null);
    } catch {
      setSuggestions((current) => {
        const restored = [...current];
        restored.splice(Math.max(0, index), 0, suggestion);
        return restored;
      });
      setError("The suggestion decision could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function undoLastDecision() {
    if (!lastDecision || busy) return;
    const decision = lastDecision;
    setBusy(true);
    setError(null);
    setLastDecision(null);
    setSuggestions((current) => {
      const restored = [...current];
      restored.splice(
        Math.min(Math.max(0, decision.index), restored.length),
        0,
        decision.suggestion,
      );
      return restored;
    });

    try {
      await undoSuggestionDecision({
        suggestionId: decision.suggestion.id,
      });
    } catch {
      setSuggestions((current) =>
        current.filter((item) => item.id !== decision.suggestion.id),
      );
      setLastDecision(decision);
      setError("The suggestion decision could not be undone.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="bg-card border-l px-5 py-7 2xl:min-h-screen">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-amber-700 uppercase">
            Review rail
          </p>
          <h2 className="mt-1 text-base font-semibold">Suggested Actions</h2>
        </div>
        <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900 tabular-nums">
          {suggestions.length} new
        </span>
      </div>

      {lastDecision ? (
        <div className="bg-muted/55 mb-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs">
          <span className="min-w-0 flex-1 truncate">{lastDecision.label}</span>
          <Button
            disabled={busy}
            onClick={() => void undoLastDecision()}
            size="sm"
            type="button"
            variant="ghost"
          >
            <RotateCcw aria-hidden="true" />
            Undo
          </Button>
        </div>
      ) : null}

      {error ? (
        <p className="text-destructive mb-4 text-xs" role="alert">
          {error}
        </p>
      ) : null}

      <div className="space-y-3">
        {suggestions.map((suggestion) => (
          <article className="rounded-lg border p-4" key={suggestion.id}>
            <div className="text-muted-foreground mb-3 flex items-center gap-2 text-xs capitalize">
              {sourceLabel(suggestion.sourceType)}
              <span className="ml-auto tabular-nums">
                {Math.round(suggestion.confidence * 100)}%
              </span>
            </div>
            <h3 className="text-sm font-semibold">
              {suggestion.proposedFields.title}
            </h3>
            <p className="text-muted-foreground mt-2 text-xs leading-5">
              {suggestion.reason}
            </p>
            <div className="mt-4 flex items-center gap-1">
              <Button
                className="flex-1"
                disabled={busy}
                onClick={() => void decide(suggestion, "accept")}
                size="sm"
                type="button"
              >
                <Check aria-hidden="true" />
                Accept
              </Button>
              <Button
                aria-label={`Edit ${suggestion.proposedFields.title}`}
                disabled={busy}
                onClick={() => openPanel(suggestion, "edit")}
                size="icon-sm"
                title="Edit and accept"
                type="button"
                variant="outline"
              >
                <Pencil aria-hidden="true" />
              </Button>
              <Button
                aria-label={`Snooze ${suggestion.proposedFields.title}`}
                disabled={busy}
                onClick={() => openPanel(suggestion, "snooze")}
                size="icon-sm"
                title="Snooze"
                type="button"
                variant="outline"
              >
                <Clock3 aria-hidden="true" />
              </Button>
              <Button
                aria-label={`Open source for ${suggestion.proposedFields.title}`}
                disabled={busy}
                onClick={() => openPanel(suggestion, "source")}
                size="icon-sm"
                title="Open source context"
                type="button"
                variant="outline"
              >
                <ArrowUpRight aria-hidden="true" />
              </Button>
              <Button
                aria-label={`Reject ${suggestion.proposedFields.title}`}
                disabled={busy}
                onClick={() => void decide(suggestion, "reject")}
                size="icon-sm"
                title="Reject"
                type="button"
                variant="destructive"
              >
                <X aria-hidden="true" />
              </Button>
            </div>
          </article>
        ))}
        {suggestions.length === 0 ? (
          <p className="text-muted-foreground border-y py-6 text-sm">
            Suggestion queue is clear.
          </p>
        ) : null}
      </div>

      <section
        className="mt-6 border-t pt-5"
        aria-labelledby="briefing-heading"
      >
        <div className="mb-3 flex items-center gap-2">
          <Sparkles aria-hidden="true" className="text-primary size-4" />
          <h2 className="text-sm font-semibold" id="briefing-heading">
            Morning briefing
          </h2>
        </div>
        <p className="text-muted-foreground text-xs leading-5">{briefing}</p>
        <p className="text-muted-foreground mt-3 text-xs">
          Live task data · Asia/Kolkata
        </p>
      </section>

      <Sheet
        onOpenChange={(open) => {
          if (!open) closePanel();
        }}
        open={Boolean(panelMode && selected)}
      >
        <SheetContent className="data-[side=right]:w-full sm:max-w-md">
          <SheetHeader className="border-b pr-12">
            <SheetTitle>
              {panelMode === "edit"
                ? "Edit suggestion"
                : panelMode === "snooze"
                  ? "Snooze suggestion"
                  : "Source context"}
            </SheetTitle>
            <SheetDescription className="sr-only">
              Review and act on the selected task suggestion.
            </SheetDescription>
          </SheetHeader>

          {selected && panelMode === "source" ? (
            <div className="flex-1 space-y-5 overflow-y-auto px-4 pb-6">
              <div>
                <p className="text-muted-foreground text-xs font-medium uppercase">
                  {sourceLabel(selected.sourceType)}
                </p>
                <p className="mt-2 text-sm leading-6">
                  {String(
                    selected.sourceContext.summary ??
                      "No stored summary is available.",
                  )}
                </p>
              </div>
              <dl className="space-y-3 border-t pt-4 text-sm">
                {Object.entries(selected.sourceContext)
                  .filter(([key]) => key !== "summary")
                  .map(([key, value]) => (
                    <div key={key}>
                      <dt className="text-muted-foreground text-xs capitalize">
                        {key.replaceAll("_", " ")}
                      </dt>
                      <dd className="mt-1 break-words">{String(value)}</dd>
                    </div>
                  ))}
                <div>
                  <dt className="text-muted-foreground text-xs">Reference</dt>
                  <dd className="mt-1 font-mono text-xs break-all">
                    {selected.sourceReference}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          {selected && panelMode === "snooze" ? (
            <div className="flex-1 space-y-2 px-4 pb-6">
              <Button
                className="w-full justify-start"
                disabled={busy}
                onClick={() => void decide(selected, "snooze_tomorrow")}
                type="button"
                variant="outline"
              >
                <Clock3 aria-hidden="true" />
                Until tomorrow
              </Button>
              <Button
                className="w-full justify-start"
                disabled={busy}
                onClick={() => void decide(selected, "snooze_next_week")}
                type="button"
                variant="outline"
              >
                <Clock3 aria-hidden="true" />
                For one week
              </Button>
            </div>
          ) : null}

          {selected && draft && panelMode === "edit" ? (
            <form
              className="flex min-h-0 flex-1 flex-col"
              onSubmit={(event) => {
                event.preventDefault();
                void decide(selected, "accept", draft);
              }}
            >
              <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-6">
                <div className="space-y-2">
                  <Label htmlFor="suggestion-title">Title</Label>
                  <Input
                    id="suggestion-title"
                    maxLength={240}
                    onChange={(event) =>
                      setDraft({ ...draft, title: event.target.value })
                    }
                    required
                    value={draft.title}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="suggestion-description">Description</Label>
                  <Textarea
                    id="suggestion-description"
                    maxLength={10_000}
                    onChange={(event) =>
                      setDraft({ ...draft, description: event.target.value })
                    }
                    rows={5}
                    value={draft.description}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="suggestion-priority">Priority</Label>
                    <Select
                      onValueChange={(value) =>
                        setDraft({
                          ...draft,
                          priority: value as SuggestionFields["priority"],
                        })
                      }
                      value={draft.priority}
                    >
                      <SelectTrigger
                        className="w-full"
                        id="suggestion-priority"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="suggestion-space">Space</Label>
                    <Select
                      onValueChange={(value) =>
                        setDraft({
                          ...draft,
                          projectId: null,
                          spaceKind: value as SuggestionFields["spaceKind"],
                        })
                      }
                      value={draft.spaceKind}
                    >
                      <SelectTrigger className="w-full" id="suggestion-space">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="work">Work</SelectItem>
                        <SelectItem value="personal">Personal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="suggestion-project">Project</Label>
                  <Select
                    onValueChange={(value) =>
                      setDraft({
                        ...draft,
                        projectId: value === "none" ? null : value,
                      })
                    }
                    value={draft.projectId ?? "none"}
                  >
                    <SelectTrigger className="w-full" id="suggestion-project">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No project</SelectItem>
                      {availableProjects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="suggestion-due-date">Due date</Label>
                  <Input
                    id="suggestion-due-date"
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        dueDate: event.target.value || null,
                      })
                    }
                    type="date"
                    value={draft.dueDate ?? ""}
                  />
                </div>
              </div>
              <SheetFooter className="border-t">
                <Button disabled={busy || !draft.title.trim()} type="submit">
                  <Check aria-hidden="true" />
                  {busy ? "Accepting" : "Accept task"}
                </Button>
              </SheetFooter>
            </form>
          ) : null}
        </SheetContent>
      </Sheet>
    </aside>
  );
}
